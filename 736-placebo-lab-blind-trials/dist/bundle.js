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

  // ../tmp/pf-build-phaser-shim-ypASed/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-ypASed/phaser-global-shim.cjs"(exports, module) {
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

  // src/audio/LabAudio.ts
  var LabAudio = class {
    audio;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.audio = createAudio({
        bgmVolume: 0.34,
        sfxVolume: 0.72,
        muteStorageKey: "placebo_lab_muted",
        defaultSfxMinGapMs: 45
      });
    }
    async preload() {
      if (this.loaded) return;
      this.loaded = true;
      await this.audio.load({
        bgm: "assets/audio/bgm_lab.mp3",
        click: "assets/audio/sfx_click.wav",
        vial: "assets/audio/sfx_vial.wav",
        chime: "assets/audio/sfx_chime.wav",
        breakthrough: "assets/audio/sfx_breakthrough.wav",
        alert: "assets/audio/sfx_alert.wav",
        success: "assets/audio/sfx_success.wav",
        error: "assets/audio/sfx_error.wav"
      });
    }
    unlockAndStartBgm() {
      this.audio.unlock();
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.audio.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 600 });
      }
    }
    toggleMute() {
      this.audio.unlock();
      const muted = this.audio.toggleMute();
      if (!muted && !this.bgmStarted) {
        this.bgmStarted = true;
        this.audio.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 300 });
      }
      return muted;
    }
    isMuted() {
      return this.audio.isMuted();
    }
    playClick() {
      this.audio.playSfx("click", { volume: 0.55, jitter: 0.04 });
    }
    playVial() {
      this.audio.playSfx("vial", { volume: 0.75, jitter: 0.05 });
    }
    playChime() {
      this.audio.playSfx("chime", { volume: 0.8 });
    }
    playBreakthrough() {
      this.audio.playSfx("breakthrough", { volume: 0.82 });
    }
    playAlert() {
      this.audio.playSfx("alert", { volume: 0.75 });
    }
    playSuccess() {
      this.audio.playSfx("success", { volume: 0.85 });
    }
    playError() {
      this.audio.playSfx("error", { volume: 0.75 });
    }
    dispose() {
      this.audio.dispose();
    }
  };

  // src/scenes/LabScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());
  var LabScene = class extends import_phaser.default.Scene {
    engine;
    snapshot;
    bg;
    tracesGfx;
    metersGfx;
    vialLeft;
    vialRight;
    vialLeftLabel;
    vialRightLabel;
    vialTitleText;
    brainSprite;
    brainLabel;
    brainValueText;
    podSprites = [];
    podLabels = [];
    rowAlphaLabel;
    rowBetaLabel;
    particles = [];
    animTime = 0;
    pulseFlash = 0;
    doseSpawnAccum = 0;
    onResizeBound;
    onEngineChangeBound;
    onEnginePulseBound;
    constructor(engine) {
      super({ key: "LabScene" });
      this.engine = engine;
    }
    init() {
      this.snapshot = this.engine.getSnapshot();
      this.particles = [];
      this.animTime = 0;
      this.pulseFlash = 0;
      this.doseSpawnAccum = 0;
    }
    preload() {
      this.load.image("lab_bench", "assets/backgrounds/lab_bench.png");
      this.load.image("vial_active", "assets/sprites/vial_active.png");
      this.load.image("vial_placebo", "assets/sprites/vial_placebo.png");
      this.load.image("vial_blinded", "assets/sprites/vial_blinded.png");
      this.load.image("brain_meter", "assets/sprites/brain_meter.png");
      this.load.image("patient_pod", "assets/sprites/patient_pod.png");
    }
    create() {
      this.bg = this.add.image(0, 0, "lab_bench").setOrigin(0.5, 0.5).setDepth(0);
      this.tracesGfx = this.add.graphics().setDepth(2);
      this.metersGfx = this.add.graphics().setDepth(6);
      this.vialLeft = this.add.image(0, 0, "vial_active").setDepth(4).setInteractive({ useHandCursor: true });
      this.vialRight = this.add.image(0, 0, "vial_placebo").setDepth(4).setInteractive({ useHandCursor: true });
      const onVialTap = () => {
        if (this.snapshot.phase === "setup" && !this.snapshot.isSealed) {
          this.engine.sealAndRandomize();
        }
      };
      this.vialLeft.on("pointerdown", onVialTap);
      this.vialRight.on("pointerdown", onVialTap);
      this.vialTitleText = this.add.text(0, 0, "TWIN COMPARISON VIALS", {
        fontFamily: "SpaceMono, monospace",
        fontSize: "12px",
        color: "#94a3b8",
        fontStyle: "bold"
      }).setOrigin(0.5).setDepth(7);
      this.vialLeftLabel = this.add.text(0, 0, "ACTIVE", {
        fontFamily: "SpaceMono, monospace",
        fontSize: "12px",
        color: "#2dd4bf",
        backgroundColor: "rgba(11,19,34,0.8)",
        padding: { x: 6, y: 2 }
      }).setOrigin(0.5).setDepth(7);
      this.vialRightLabel = this.add.text(0, 0, "PLACEBO", {
        fontFamily: "SpaceMono, monospace",
        fontSize: "12px",
        color: "#c4b5fd",
        backgroundColor: "rgba(11,19,34,0.8)",
        padding: { x: 6, y: 2 }
      }).setOrigin(0.5).setDepth(7);
      this.brainSprite = this.add.image(0, 0, "brain_meter").setDepth(5);
      this.brainLabel = this.add.text(0, 0, "NEURAL ENDORPHINS", {
        fontFamily: "SpaceMono, monospace",
        fontSize: "11px",
        color: "#c4b5fd",
        fontStyle: "bold"
      }).setOrigin(0.5).setDepth(7);
      this.brainValueText = this.add.text(0, 0, "12%", {
        fontFamily: "SpaceMono, monospace",
        fontSize: "15px",
        color: "#f8fafc",
        fontStyle: "bold",
        backgroundColor: "rgba(15,23,42,0.85)",
        padding: { x: 8, y: 3 }
      }).setOrigin(0.5).setDepth(7);
      this.podSprites = [];
      this.podLabels = [];
      for (let i = 0; i < 8; i++) {
        const pod = this.add.image(0, 0, "patient_pod").setDepth(4).setInteractive({ useHandCursor: true });
        const idx = i;
        pod.on("pointerdown", () => {
          if (this.snapshot.phase === "running" && this.snapshot.activeEvent) {
            this.engine.resolveEvent(idx);
          }
        });
        this.podSprites.push(pod);
        const lbl = this.add.text(0, 0, `P${i + 1}`, {
          fontFamily: "SpaceMono, monospace",
          fontSize: "11px",
          color: "#e2e8f0",
          backgroundColor: "rgba(11,19,34,0.75)",
          padding: { x: 4, y: 1 }
        }).setOrigin(0.5).setDepth(7);
        this.podLabels.push(lbl);
      }
      this.rowAlphaLabel = this.add.text(0, 0, "COHORT \u03B1", {
        fontFamily: "SpaceMono, monospace",
        fontSize: "12px",
        color: "#38bdf8",
        fontStyle: "bold"
      }).setOrigin(0, 0.5).setDepth(7);
      this.rowBetaLabel = this.add.text(0, 0, "COHORT \u03B2", {
        fontFamily: "SpaceMono, monospace",
        fontSize: "12px",
        color: "#a78bfa",
        fontStyle: "bold"
      }).setOrigin(0, 0.5).setDepth(7);
      this.onEngineChangeBound = (snap) => {
        this.snapshot = snap;
        this.syncVisualStates();
      };
      this.onEnginePulseBound = (kind) => {
        this.pulseFlash = 1;
        if (kind === "seal" || kind === "unblind") {
          this.tweens.add({
            targets: [this.vialLeft, this.vialRight],
            scaleY: "*=1.12",
            duration: 130,
            yoyo: true,
            ease: "Sine.easeOut"
          });
        }
      };
      this.engine.on("change", this.onEngineChangeBound);
      this.engine.on("pulse", this.onEnginePulseBound);
      this.onResizeBound = (gameSize) => {
        this.layout(gameSize.width, gameSize.height);
      };
      this.scale.on("resize", this.onResizeBound);
      this.events.once("shutdown", () => {
        this.scale.off("resize", this.onResizeBound);
        this.engine.off("change", this.onEngineChangeBound);
        this.engine.off("pulse", this.onEnginePulseBound);
      });
      this.layout(this.scale.width, this.scale.height);
      this.syncVisualStates();
    }
    layout(w, h) {
      const safeW = Math.max(320, w);
      const safeH = Math.max(260, h);
      const bgScale = Math.max(safeW / 2048, safeH / 1024);
      this.bg.setPosition(safeW / 2, safeH / 2).setScale(bgScale);
      const compactH = safeH < 480;
      const topPad = compactH ? 76 : 138;
      const bottomPad = compactH ? 72 : 96;
      const usableH = Math.max(140, safeH - topPad - bottomPad);
      const midY = topPad + usableH * 0.52;
      const unit = Math.min(safeW / 1180, usableH / 460);
      const clampedUnit = import_phaser.default.Math.Clamp(unit, 0.45, 1.15);
      const vialsCenterX = safeW * 0.19;
      const vialGap = Math.max(46, 86 * clampedUnit);
      const vialScale = 0.62 * clampedUnit;
      this.vialLeft.setPosition(vialsCenterX - vialGap * 0.5, midY).setScale(vialScale);
      this.vialRight.setPosition(vialsCenterX + vialGap * 0.5, midY).setScale(vialScale);
      const vialHalfH = 128 * vialScale;
      this.vialTitleText.setPosition(vialsCenterX, midY - vialHalfH - 22 * clampedUnit);
      this.vialLeftLabel.setPosition(this.vialLeft.x, midY + vialHalfH + 16 * clampedUnit);
      this.vialRightLabel.setPosition(this.vialRight.x, midY + vialHalfH + 16 * clampedUnit);
      const brainX = safeW * 0.41;
      const brainScale = 0.52 * clampedUnit;
      this.brainSprite.setPosition(brainX, midY).setScale(brainScale);
      const brainHalfH = 128 * brainScale;
      this.brainLabel.setPosition(brainX, midY - brainHalfH - 18 * clampedUnit);
      this.brainValueText.setPosition(brainX, midY + brainHalfH + 18 * clampedUnit);
      const cohortLeftX = safeW * 0.57;
      const cohortRightX = safeW * 0.91;
      const colSpacing = (cohortRightX - cohortLeftX) / 3;
      const rowOffset = Math.min(usableH * 0.27, 112 * clampedUnit);
      const podScale = 0.34 * clampedUnit;
      const podHalfH = 128 * podScale;
      this.rowAlphaLabel.setPosition(cohortLeftX - podHalfH, midY - rowOffset - podHalfH - 18 * clampedUnit);
      this.rowBetaLabel.setPosition(cohortLeftX - podHalfH, midY + rowOffset - podHalfH - 18 * clampedUnit);
      for (let i = 0; i < 8; i++) {
        const row = i < 4 ? 0 : 1;
        const col = i % 4;
        const px = cohortLeftX + col * colSpacing;
        const py = row === 0 ? midY - rowOffset : midY + rowOffset;
        this.podSprites[i].setPosition(px, py).setScale(podScale);
        this.podLabels[i].setPosition(px, py + podHalfH + 13 * clampedUnit);
      }
    }
    syncVisualStates() {
      const s = this.snapshot;
      const showBlinded = s.isSealed && s.phase !== "verdict" && s.phase !== "feedback" && s.phase !== "summary";
      if (showBlinded) {
        this.vialLeft.setTexture("vial_blinded");
        this.vialRight.setTexture("vial_blinded");
        this.vialLeftLabel.setText("CODE \u03B1").setColor("#38bdf8");
        this.vialRightLabel.setText("CODE \u03B2").setColor("#a78bfa");
      } else if (s.phase === "verdict" || s.phase === "feedback" || s.phase === "summary") {
        this.vialLeft.setTexture(s.alphaIsActive ? "vial_active" : "vial_placebo");
        this.vialRight.setTexture(s.alphaIsActive ? "vial_placebo" : "vial_active");
        this.vialLeftLabel.setText(s.alphaIsActive ? "\u03B1: ACTIVE" : "\u03B1: PLACEBO").setColor(s.alphaIsActive ? "#2dd4bf" : "#c4b5fd");
        this.vialRightLabel.setText(s.alphaIsActive ? "\u03B2: PLACEBO" : "\u03B2: ACTIVE").setColor(s.alphaIsActive ? "#c4b5fd" : "#2dd4bf");
      } else {
        this.vialLeft.setTexture("vial_active");
        this.vialRight.setTexture("vial_placebo");
        this.vialLeftLabel.setText("ACTIVE").setColor("#2dd4bf");
        this.vialRightLabel.setText("PLACEBO").setColor("#c4b5fd");
      }
      const revealed = s.phase === "verdict" || s.phase === "feedback" || s.phase === "summary";
      if (revealed) {
        this.rowAlphaLabel.setText(s.alphaIsActive ? "COHORT \u03B1 (ACTIVE DRUG)" : "COHORT \u03B1 (PLACEBO)").setColor(s.alphaIsActive ? "#2dd4bf" : "#c4b5fd");
        this.rowBetaLabel.setText(s.alphaIsActive ? "COHORT \u03B2 (PLACEBO)" : "COHORT \u03B2 (ACTIVE DRUG)").setColor(s.alphaIsActive ? "#c4b5fd" : "#2dd4bf");
      } else {
        this.rowAlphaLabel.setText("COHORT \u03B1 (4 PATIENTS)").setColor("#38bdf8");
        this.rowBetaLabel.setText("COHORT \u03B2 (4 PATIENTS)").setColor("#a78bfa");
      }
      this.brainValueText.setText(`${s.endorphinAverage}%`);
    }
    update(_time, delta) {
      const dt = Math.min(delta / 1e3, 0.05);
      this.animTime += dt;
      this.pulseFlash = Math.max(0, this.pulseFlash - dt * 2.2);
      if (this.snapshot.phase === "running" && !this.snapshot.paused) {
        this.engine.step(dt);
        this.doseSpawnAccum += dt;
        if (this.doseSpawnAccum >= 0.22) {
          this.doseSpawnAccum = 0;
          const targetIdx = Math.floor(Math.random() * 8);
          const pod = this.podSprites[targetIdx];
          const fromVial = targetIdx < 4 ? this.vialLeft : this.vialRight;
          this.particles.push({
            t: 0,
            speed: 1.45,
            fromX: fromVial.x,
            fromY: fromVial.y,
            toX: pod.x,
            toY: pod.y,
            color: targetIdx < 4 ? 3718648 : 10980346
          });
        }
      }
      for (let i = this.particles.length - 1; i >= 0; i--) {
        this.particles[i].t += dt * this.particles[i].speed;
        if (this.particles[i].t >= 1) {
          this.particles.splice(i, 1);
        }
      }
      this.drawLabOverlay();
    }
    drawLabOverlay() {
      const s = this.snapshot;
      this.tracesGfx.clear();
      this.metersGfx.clear();
      const traceAlpha = s.phase === "running" ? 0.36 : 0.18;
      this.tracesGfx.lineStyle(2, 3718648, traceAlpha);
      this.tracesGfx.lineBetween(this.vialLeft.x, this.vialLeft.y, this.brainSprite.x, this.brainSprite.y);
      this.tracesGfx.lineStyle(2, 10980346, traceAlpha);
      this.tracesGfx.lineBetween(this.vialRight.x, this.vialRight.y, this.brainSprite.x, this.brainSprite.y);
      for (let i = 0; i < this.podSprites.length; i++) {
        const pod = this.podSprites[i];
        const color = i < 4 ? 3718648 : 10980346;
        this.tracesGfx.lineStyle(1.5, color, traceAlpha * 0.85);
        this.tracesGfx.lineBetween(this.brainSprite.x, this.brainSprite.y, pod.x, pod.y);
      }
      const endorphinNorm = s.endorphinAverage / 100;
      const pulse = 0.5 + 0.5 * Math.sin(this.animTime * (2.5 + endorphinNorm * 4));
      const brainRadius = this.brainSprite.displayWidth * 0.54;
      this.metersGfx.lineStyle(3, 10980346, 0.25 + endorphinNorm * 0.55);
      this.metersGfx.strokeCircle(this.brainSprite.x, this.brainSprite.y, brainRadius + pulse * 8);
      this.metersGfx.lineStyle(2, 2282478, 0.18 + endorphinNorm * 0.4);
      this.metersGfx.strokeCircle(this.brainSprite.x, this.brainSprite.y, brainRadius * 1.16 + (1 - pulse) * 6);
      for (let i = 0; i < this.podSprites.length; i++) {
        const pod = this.podSprites[i];
        const p = s.patients[i];
        if (!p) continue;
        const rOuter = pod.displayWidth * 0.58;
        const rInner = pod.displayWidth * 0.48;
        const startAngle = -Math.PI / 2;
        this.metersGfx.lineStyle(4, 988970, 0.75);
        this.metersGfx.strokeCircle(pod.x, pod.y, rOuter);
        if (p.subjectiveRelief > 1) {
          const endSubj = startAngle + Math.PI * 2 * p.subjectiveRelief / 100;
          this.metersGfx.lineStyle(4, 10980346, 0.95);
          this.metersGfx.beginPath();
          this.metersGfx.arc(pod.x, pod.y, rOuter, startAngle, endSubj, false);
          this.metersGfx.strokePath();
        }
        if (p.objectiveImprovement > 1) {
          const endObj = startAngle + Math.PI * 2 * p.objectiveImprovement / 100;
          this.metersGfx.lineStyle(3.5, 3003583, 0.95);
          this.metersGfx.beginPath();
          this.metersGfx.arc(pod.x, pod.y, rInner, startAngle, endObj, false);
          this.metersGfx.strokePath();
        }
        if (p.highlighted && s.activeEvent) {
          const evColor = s.activeEvent.type === "breakthrough" ? 12616956 : s.activeEvent.type === "nocebo" ? 16478597 : 16096779;
          const alertPulse = 1 + 0.22 * Math.sin(this.animTime * 11);
          this.metersGfx.lineStyle(4, evColor, 0.95);
          this.metersGfx.strokeCircle(pod.x, pod.y, rOuter * 1.15 * alertPulse);
        }
      }
      for (const pt of this.particles) {
        const mx = (pt.fromX + pt.toX) * 0.5;
        const my = Math.min(pt.fromY, pt.toY) - 42;
        const u = 1 - pt.t;
        const x = u * u * pt.fromX + 2 * u * pt.t * mx + pt.t * pt.t * pt.toX;
        const y = u * u * pt.fromY + 2 * u * pt.t * my + pt.t * pt.t * pt.toY;
        this.metersGfx.fillStyle(pt.color, 0.95);
        this.metersGfx.fillCircle(x, y, 4.5);
        this.metersGfx.fillStyle(16777215, 0.7);
        this.metersGfx.fillCircle(x, y, 2);
      }
      if (this.pulseFlash > 0.01) {
        this.metersGfx.lineStyle(3, 3003583, this.pulseFlash * 0.7);
        this.metersGfx.strokeCircle(this.vialLeft.x, this.vialLeft.y, this.vialLeft.displayWidth * (0.9 + (1 - this.pulseFlash) * 0.4));
        this.metersGfx.strokeCircle(this.vialRight.x, this.vialRight.y, this.vialRight.displayWidth * (0.9 + (1 - this.pulseFlash) * 0.4));
      }
    }
  };

  // ../home/sandbox/node_modules/eventemitter3/index.mjs
  var import_index = __toESM(require_eventemitter3(), 1);
  var eventemitter3_default = import_index.default;

  // src/data/trials.ts
  var CAMPAIGN_TRIALS = [
    {
      id: "migraine_active",
      compoundCode: "NEURO-X",
      condition: "Chronic Migraine",
      biomarkerName: "CGRP Neuro-Inflammation",
      brief: "Evaluate whether NEURO-X reduces migraine CGRP inflammation beyond endorphin-driven pain relief.",
      hasTrueEfficacy: true,
      trueBiomarkerGain: 66,
      trueSubjectiveGain: 34,
      placeboSensitivity: 0.85,
      scienceNote: "Expectation triggers real brain endorphins that ease migraine pain in the placebo arm\u2014yet NEURO-X also slashed objective CGRP inflammation by over 60%, proving true pharmacological efficacy."
    },
    {
      id: "headache_placebo",
      compoundCode: "CALM-09",
      condition: "Tension Headache",
      biomarkerName: "EMG Tension & Cortisol",
      brief: "Test whether CALM-09 lowers objective muscle-tension biomarkers or acts purely through expectation.",
      hasTrueEfficacy: false,
      trueBiomarkerGain: 3,
      trueSubjectiveGain: 2,
      placeboSensitivity: 0.98,
      scienceNote: "Classic Placebo Breakthrough: Strong trust and clinical ritual triggered measurable internal endorphin pain relief in BOTH arms, but CALM-09 showed zero advantage over sugar pills on objective biomarkers."
    },
    {
      id: "strep_antibiotic",
      compoundCode: "BACTO-CLEAN",
      condition: "Strep Pharyngitis (Bacterial)",
      biomarkerName: "Bacterial Load (CFU Clearance)",
      brief: "Measure bacterial clearance vs. throat comfort in a randomized antibiotic clinical trial.",
      hasTrueEfficacy: true,
      trueBiomarkerGain: 84,
      trueSubjectiveGain: 28,
      placeboSensitivity: 0.55,
      scienceNote: "Placebos can dull throat pain slightly via internal endorphins, but only the active antibiotic cleared the bacterial load. Expectation can never replace real antibiotics."
    },
    {
      id: "bronchitis_inert",
      compoundCode: "HERBA-MIST",
      condition: "Bacterial Bronchitis",
      biomarkerName: "Pathogen Colony Clearance",
      brief: "Determine whether HERBA-MIST eliminates airway bacteria or merely soothes perceived discomfort.",
      hasTrueEfficacy: false,
      trueBiomarkerGain: 4,
      trueSubjectiveGain: 4,
      placeboSensitivity: 0.65,
      scienceNote: "Patients reported mild soothing comfort from the clinical ritual, yet objective pathogen load stayed unchanged in both cohorts. Approving inert remedies leaves infections untreated."
    },
    {
      id: "glioma_oncology",
      compoundCode: "ONCO-7",
      condition: "Low-Grade Glioma (Oncology)",
      biomarkerName: "MRI Tumor Volume Reduction",
      brief: "Assess MRI tumor shrinkage alongside subjective pain and mood scores in an oncology trial.",
      hasTrueEfficacy: false,
      trueBiomarkerGain: 2,
      trueSubjectiveGain: 3,
      placeboSensitivity: 0.72,
      scienceNote: "Compassionate care and expectation genuinely improve pain and quality of life via brain chemistry\u2014but placebos cannot shrink tumors. Objective MRI biomarkers caught the lack of efficacy."
    }
  ];
  var RANDOM_TEMPLATES = [
    {
      compoundCode: "ALGO-4",
      condition: "Post-Op Pain Study",
      biomarkerName: "Prostaglandin Inflammation",
      brief: "Separate analgesic pharmacology from endogenous endorphin pain relief.",
      placeboSensitivity: 0.9,
      scienceNote: "Pain perception is highly responsive to brain endorphins; double-blind biomarker tracking isolates true drug action."
    },
    {
      compoundCode: "CEPH-12",
      condition: "Bacterial Sinusitis",
      biomarkerName: "Microbial Clearance Assay",
      brief: "Compare sinus comfort scores against objective bacterial clearance.",
      placeboSensitivity: 0.58,
      scienceNote: "Only pharmacologically active antimicrobials eliminate bacteria\u2014subjective relief alone is not a cure."
    },
    {
      compoundCode: "CYTO-V",
      condition: "Solid Tumor Study",
      biomarkerName: "CT Tumor Regression",
      brief: "Verify whether CYTO-V shrinks tumor mass beyond supportive expectation care.",
      placeboSensitivity: 0.65,
      scienceNote: "Supportive care boosts mood and pain control, while objective oncology imaging proves whether a drug actually shrinks tumors."
    },
    {
      compoundCode: "VASC-8",
      condition: "Hypertension Trial",
      biomarkerName: "Systolic Arterial Drop",
      brief: "Compare perceived calm against objective arterial pressure reduction.",
      placeboSensitivity: 0.7,
      scienceNote: "Feeling relaxed does not guarantee arterial pressure fell; blinded objective measurements keep clinical science honest."
    },
    {
      compoundCode: "MYCO-3",
      condition: "Acute Pneumonia",
      biomarkerName: "Pathogen Load Clearance",
      brief: "Test whether MYCO-3 clears lung pathogens compared to saline placebo.",
      placeboSensitivity: 0.5,
      scienceNote: "In serious bacterial infections, objective pathogen clearance is decisive."
    }
  ];
  function generateRandomizedTrials() {
    return RANDOM_TEMPLATES.map((tpl, idx) => {
      const hasTrueEfficacy = Math.random() < 0.5;
      return {
        ...tpl,
        id: `rand_${idx}_${Date.now()}`,
        hasTrueEfficacy,
        trueBiomarkerGain: hasTrueEfficacy ? 58 + Math.round(Math.random() * 26) : 2 + Math.round(Math.random() * 5),
        trueSubjectiveGain: hasTrueEfficacy ? 22 + Math.round(Math.random() * 18) : 1 + Math.round(Math.random() * 4)
      };
    });
  }

  // src/simulation/TrialEngine.ts
  var TRIAL_DURATION_SEC = 9.5;
  var TrialEngine = class extends eventemitter3_default {
    screen = "title";
    phase = "title";
    trials = [...CAMPAIGN_TRIALS];
    caseIndex = 0;
    randomizedMode = false;
    score = 0;
    bestScore = 0;
    correctVerdicts = 0;
    verdictsSubmitted = 0;
    placeboInsights = 0;
    context = {
      bedsideTrust: "standard",
      clinicalRitual: "capsule",
      blindProtocol: "strict"
    };
    isSealed = false;
    alphaIsActive = true;
    progress = 0;
    elapsedInTrial = 0;
    patients = [];
    activeEvent = null;
    scheduledEvents = [];
    results = null;
    lastFeedback = null;
    noceboPenalty = 0;
    breakthroughBoost = 0;
    paused = false;
    constructor(initialBestScore = 0) {
      super();
      this.bestScore = Number.isFinite(initialBestScore) ? initialBestScore : 0;
      this.initCohort();
    }
    setBestScore(best) {
      if (Number.isFinite(best) && best > this.bestScore) {
        this.bestScore = best;
        this.emitChange();
      }
    }
    getBestScore() {
      return this.bestScore;
    }
    getCurrentCase() {
      return this.trials[Math.min(this.caseIndex, this.trials.length - 1)] || CAMPAIGN_TRIALS[0];
    }
    initCohort() {
      this.patients = [];
      for (let i = 0; i < 8; i++) {
        const arm = i < 4 ? "alpha" : "beta";
        const isActive = arm === "alpha" ? this.alphaIsActive : !this.alphaIsActive;
        this.patients.push({
          id: i,
          arm,
          isActive,
          subjectiveRelief: 0,
          objectiveImprovement: 0,
          endorphinLevel: 12,
          anxietyLevel: 8,
          highlighted: false
        });
      }
    }
    startCampaign() {
      this.randomizedMode = false;
      this.trials = [...CAMPAIGN_TRIALS];
      this.beginNewRun();
    }
    startRandomizedMode() {
      this.randomizedMode = true;
      this.trials = generateRandomizedTrials();
      this.beginNewRun();
    }
    beginNewRun() {
      this.screen = "playing";
      this.caseIndex = 0;
      this.score = 0;
      this.correctVerdicts = 0;
      this.verdictsSubmitted = 0;
      this.placeboInsights = 0;
      this.setupCurrentCase();
      this.emit("sfx", "chime");
      this.emitChange();
    }
    setupCurrentCase() {
      this.phase = "setup";
      this.isSealed = false;
      this.alphaIsActive = Math.random() < 0.5;
      this.progress = 0;
      this.elapsedInTrial = 0;
      this.activeEvent = null;
      this.results = null;
      this.lastFeedback = null;
      this.noceboPenalty = 0;
      this.breakthroughBoost = 0;
      this.initCohort();
    }
    setBedsideTrust(trust) {
      if (this.phase !== "setup") return;
      this.context.bedsideTrust = trust;
      this.emit("sfx", "click");
      this.emitChange();
    }
    setClinicalRitual(ritual) {
      if (this.phase !== "setup") return;
      this.context.clinicalRitual = ritual;
      this.emit("sfx", "click");
      this.emitChange();
    }
    setBlindProtocol(protocol) {
      if (this.phase !== "setup") return;
      this.context.blindProtocol = protocol;
      this.emit("sfx", "click");
      this.emitChange();
    }
    sealAndRandomize() {
      if (this.phase !== "setup") return;
      this.isSealed = true;
      this.alphaIsActive = Math.random() < 0.5;
      this.initCohort();
      this.emit("sfx", "vial");
      this.emit("pulse", "seal");
      this.emitChange();
    }
    runTrial() {
      if (this.phase !== "setup") return;
      if (!this.isSealed) {
        this.sealAndRandomize();
      }
      this.phase = "running";
      this.progress = 0;
      this.elapsedInTrial = 0;
      this.activeEvent = null;
      this.noceboPenalty = 0;
      this.breakthroughBoost = 0;
      this.buildEventSchedule();
      this.emit("sfx", "vial");
      this.emit("pulse", "dose");
      this.emitChange();
    }
    buildEventSchedule() {
      const c = this.getCurrentCase();
      const events = [];
      const unblindLikely = this.context.blindProtocol === "loose" || this.caseIndex === 2 || this.caseIndex === 4;
      if (this.caseIndex === 0) {
        events.push({ atProgress: 0.36, type: "breakthrough", triggered: false });
        if (this.context.blindProtocol === "loose") {
          events.push({ atProgress: 0.68, type: "unblinding", triggered: false });
        }
      } else if (this.caseIndex === 1) {
        events.push({ atProgress: 0.3, type: "breakthrough", triggered: false });
        events.push({ atProgress: 0.66, type: "nocebo", triggered: false });
      } else if (this.caseIndex === 2) {
        events.push({ atProgress: 0.34, type: "unblinding", triggered: false });
        events.push({ atProgress: 0.68, type: "nocebo", triggered: false });
      } else if (this.caseIndex === 3) {
        events.push({ atProgress: 0.32, type: "nocebo", triggered: false });
        if (this.context.blindProtocol === "loose") {
          events.push({ atProgress: 0.66, type: "unblinding", triggered: false });
        } else {
          events.push({ atProgress: 0.66, type: "breakthrough", triggered: false });
        }
      } else {
        events.push({ atProgress: 0.3, type: unblindLikely ? "unblinding" : "nocebo", triggered: false });
        events.push({ atProgress: 0.65, type: c.placeboSensitivity > 0.6 ? "breakthrough" : "nocebo", triggered: false });
      }
      this.scheduledEvents = events;
    }
    spawnEvent(type) {
      const placeboPods = this.patients.filter((p) => !p.isActive);
      const targetPod = type === "breakthrough" && placeboPods.length > 0 ? placeboPods[Math.floor(Math.random() * placeboPods.length)].id : Math.floor(Math.random() * this.patients.length);
      this.patients.forEach((p) => {
        p.highlighted = p.id === targetPod;
      });
      if (type === "unblinding") {
        this.activeEvent = {
          type,
          title: "ACTIVE UNBLINDING ALERT",
          description: `Label smudge on Pod #${targetPod + 1} \u2014 staff spotted vial color! Re-seal before bias skews results.`,
          actionLabel: "Re-Seal Blind",
          targetPodId: targetPod,
          timeRemaining: 5.5,
          duration: 5.5
        };
        this.emit("sfx", "alert");
      } else if (type === "breakthrough") {
        this.breakthroughBoost = 16;
        this.activeEvent = {
          type,
          title: "PLACEBO BREAKTHROUGH",
          description: `Pod #${targetPod + 1} triggered an internal endorphin surge on a sugar pill! Log this finding.`,
          actionLabel: "Log Surge (+50)",
          targetPodId: targetPod,
          timeRemaining: 5.2,
          duration: 5.2
        };
        this.emit("sfx", "breakthrough");
      } else {
        this.noceboPenalty = 18;
        this.activeEvent = {
          type,
          title: "NOCEBO PANIC DETECTED",
          description: `Anxiety spreading from Pod #${targetPod + 1} \u2014 mild side effects amplifying across cohort!`,
          actionLabel: "Reassure Cohort",
          targetPodId: targetPod,
          timeRemaining: 5.2,
          duration: 5.2
        };
        this.emit("sfx", "alert");
      }
      this.emitChange();
    }
    resolveEvent(podId) {
      if (this.phase !== "running" || !this.activeEvent) return;
      if (podId !== void 0 && podId !== this.activeEvent.targetPodId) {
      }
      const ev = this.activeEvent;
      this.activeEvent = null;
      this.patients.forEach((p) => p.highlighted = false);
      if (ev.type === "unblinding") {
        this.score += 35;
        this.emit("sfx", "vial");
      } else if (ev.type === "breakthrough") {
        this.score += 50;
        this.placeboInsights += 1;
        this.emit("sfx", "chime");
      } else if (ev.type === "nocebo") {
        this.noceboPenalty = Math.max(0, this.noceboPenalty - 14);
        this.score += 35;
        this.emit("sfx", "chime");
      }
      if (this.score > this.bestScore) this.bestScore = this.score;
      this.emit("pulse", "event_ok", ev.targetPodId);
      this.emitChange();
    }
    step(dt) {
      if (this.paused || this.phase !== "running") return;
      const clampedDt = Math.min(Math.max(dt, 0), 0.1);
      this.elapsedInTrial += clampedDt;
      this.progress = Math.min(1, this.elapsedInTrial / TRIAL_DURATION_SEC);
      if (!this.activeEvent) {
        const nextEv = this.scheduledEvents.find((e) => !e.triggered && this.progress >= e.atProgress);
        if (nextEv) {
          nextEv.triggered = true;
          this.spawnEvent(nextEv.type);
        }
      } else {
        this.activeEvent.timeRemaining -= clampedDt;
        if (this.activeEvent.timeRemaining <= 0) {
          const expired = this.activeEvent;
          this.activeEvent = null;
          this.patients.forEach((p) => p.highlighted = false);
          if (expired.type === "unblinding") {
            this.triggerCompromisedStudy();
            return;
          } else if (expired.type === "nocebo") {
            this.noceboPenalty = 24;
          }
        }
      }
      this.updatePatientMetrics();
      if (this.progress >= 1) {
        if (this.activeEvent?.type === "unblinding") {
          this.activeEvent = null;
          this.triggerCompromisedStudy();
          return;
        }
        this.activeEvent = null;
        this.patients.forEach((p) => p.highlighted = false);
        this.finalizeTrialResults();
        this.phase = "ready_to_unblind";
        this.emit("sfx", "chime");
        this.emitChange();
        return;
      }
      this.emitChange();
    }
    getExpectationStrength() {
      let base = 24;
      if (this.context.bedsideTrust === "warm") base += 22;
      if (this.context.clinicalRitual === "branded_iv") base += 18;
      return base;
    }
    updatePatientMetrics() {
      const c = this.getCurrentCase();
      const expectation = this.getExpectationStrength();
      const ease = 1 - Math.pow(1 - this.progress, 2.1);
      for (let i = 0; i < this.patients.length; i++) {
        const p = this.patients[i];
        const jitter = (i * 17 + this.caseIndex * 7) % 11 - 5;
        const endorphinTarget = Math.min(
          96,
          Math.max(
            15,
            expectation * c.placeboSensitivity + (p.isActive ? 4 : this.breakthroughBoost * 0.5) + jitter
          )
        );
        const subjPlacebo = Math.max(
          6,
          expectation * c.placeboSensitivity * 0.92 + (p.isActive ? 0 : this.breakthroughBoost * 0.45) - this.noceboPenalty * 0.55 + jitter
        );
        const subjTarget = Math.min(
          96,
          Math.max(5, subjPlacebo + (p.isActive ? c.trueSubjectiveGain : 0))
        );
        const objTarget = Math.min(
          96,
          Math.max(
            2,
            (p.isActive ? c.trueBiomarkerGain : 4) + jitter * 0.65
          )
        );
        p.endorphinLevel = Math.round(12 + (endorphinTarget - 12) * ease);
        p.subjectiveRelief = Math.round(subjTarget * ease);
        p.objectiveImprovement = Math.round(objTarget * ease);
        p.anxietyLevel = Math.round(
          Math.min(95, Math.max(6, (this.noceboPenalty > 0 ? 45 + this.noceboPenalty : 14) + jitter))
        );
      }
    }
    triggerCompromisedStudy() {
      this.phase = "compromised";
      this.lastFeedback = {
        correct: false,
        compromised: true,
        pointsAwarded: 0,
        headline: "Study Compromised: Active Unblinding!",
        explanation: "Unblinded staff and patients altered their expectations asymmetrically, skewing subjective relief and invalidating the clinical trial.",
        scienceNote: "In double-blind trials, even subtle cues about vial identity introduce observer and expectation bias. You must re-seal and rerun the trial."
      };
      this.emit("sfx", "error");
      this.emitChange();
    }
    finalizeTrialResults() {
      const activePatients = this.patients.filter((p) => p.isActive);
      const placeboPatients = this.patients.filter((p) => !p.isActive);
      const avg = (arr, key) => Math.round(arr.reduce((s, p) => s + p[key], 0) / Math.max(1, arr.length));
      this.results = {
        active: {
          code: this.alphaIsActive ? "\u03B1" : "\u03B2",
          subjectiveRelief: avg(activePatients, "subjectiveRelief"),
          objectiveImprovement: avg(activePatients, "objectiveImprovement"),
          endorphinIndex: avg(activePatients, "endorphinLevel")
        },
        placebo: {
          code: this.alphaIsActive ? "\u03B2" : "\u03B1",
          subjectiveRelief: avg(placeboPatients, "subjectiveRelief"),
          objectiveImprovement: avg(placeboPatients, "objectiveImprovement"),
          endorphinIndex: avg(placeboPatients, "endorphinLevel")
        },
        unblindedByPlayer: false,
        compromised: false
      };
    }
    unblind() {
      if (this.phase !== "ready_to_unblind" || !this.results) return;
      this.results.unblindedByPlayer = true;
      this.phase = "verdict";
      this.emit("sfx", "vial");
      this.emit("pulse", "unblind");
      this.emitChange();
    }
    submitVerdict(approve) {
      if (this.phase !== "verdict" || !this.results) return;
      const c = this.getCurrentCase();
      const correct = approve === c.hasTrueEfficacy;
      this.verdictsSubmitted += 1;
      let points = 0;
      if (correct) {
        this.correctVerdicts += 1;
        points = 200 + (this.context.blindProtocol === "strict" ? 25 : 0);
        this.score += points;
        if (this.score > this.bestScore) this.bestScore = this.score;
        this.emit("sfx", "success");
      } else {
        this.emit("sfx", "error");
      }
      const diffObj = this.results.active.objectiveImprovement - this.results.placebo.objectiveImprovement;
      this.lastFeedback = {
        correct,
        compromised: false,
        pointsAwarded: points,
        headline: correct ? "Accurate Clinical Verdict!" : "Diagnostic Misclassification",
        explanation: correct ? approve ? `Correct! ${c.compoundCode} outperformed placebo by +${diffObj}% on ${c.biomarkerName}, proving genuine pharmacological efficacy.` : `Correct! Despite ${this.results.placebo.subjectiveRelief}% subjective placebo relief, ${c.compoundCode} showed no meaningful advantage on ${c.biomarkerName}.` : approve ? `Watch out for expectation noise! ${c.compoundCode} only produced +${diffObj}% difference on ${c.biomarkerName} \u2014 subjective relief came from internal endorphins, not active pharmacology.` : `Missed real efficacy! ${c.compoundCode} outperformed placebo by +${diffObj}% on objective ${c.biomarkerName}.`,
        scienceNote: c.scienceNote
      };
      this.phase = "feedback";
      this.emitChange();
    }
    rerunTrial() {
      this.setupCurrentCase();
      this.emit("sfx", "click");
      this.emitChange();
    }
    nextTrial() {
      if (this.phase !== "feedback") return;
      if (this.caseIndex + 1 >= this.trials.length) {
        this.phase = "summary";
        this.screen = "gameover";
        this.emit("sfx", "success");
        this.emitChange();
        return;
      }
      this.caseIndex += 1;
      this.setupCurrentCase();
      this.emit("sfx", "click");
      this.emitChange();
    }
    pause() {
      this.paused = true;
      this.emitChange();
    }
    resume() {
      this.paused = false;
      this.emitChange();
    }
    sim(seconds) {
      const steps = Math.max(1, Math.ceil(seconds / (1 / 60)));
      const stepDt = seconds / steps;
      for (let i = 0; i < steps; i++) {
        this.step(stepDt);
      }
    }
    getSnapshot() {
      const endorphinAverage = Math.round(
        this.patients.reduce((s, p) => s + p.endorphinLevel, 0) / Math.max(1, this.patients.length)
      );
      return {
        screen: this.screen,
        phase: this.phase,
        score: this.score,
        bestScore: this.bestScore,
        caseIndex: this.caseIndex,
        totalCases: this.trials.length,
        correctVerdicts: this.correctVerdicts,
        verdictsSubmitted: this.verdictsSubmitted,
        placeboInsights: this.placeboInsights,
        randomizedMode: this.randomizedMode,
        currentCase: this.getCurrentCase(),
        context: { ...this.context },
        isSealed: this.isSealed,
        alphaIsActive: this.alphaIsActive,
        progress: this.progress,
        patients: this.patients.map((p) => ({ ...p })),
        activeEvent: this.activeEvent ? { ...this.activeEvent } : null,
        results: this.results ? {
          active: { ...this.results.active },
          placebo: { ...this.results.placebo },
          unblindedByPlayer: this.results.unblindedByPlayer,
          compromised: this.results.compromised
        } : null,
        lastFeedback: this.lastFeedback ? { ...this.lastFeedback } : null,
        endorphinAverage,
        paused: this.paused
      };
    }
    emitChange() {
      this.emit("change", this.getSnapshot());
    }
  };

  // src/ui/LabUI.ts
  function el(id) {
    const node = document.getElementById(id);
    if (!node) throw new Error(`Missing DOM element #${id}`);
    return node;
  }
  var LabUI = class {
    engine;
    audio;
    // Top HUD
    valCase = el("val-case");
    valScore = el("val-score");
    valAccuracy = el("val-accuracy");
    btnMute = el("btn-mute");
    btnHelp = el("btn-help");
    // Case Banner
    caseBanner = el("case-banner");
    bannerCode = el("banner-code");
    bannerTitle = el("banner-title");
    bannerMarker = el("banner-marker");
    // Title Overlay
    titleOverlay = el("title-overlay");
    btnStart = el("btn-start");
    // Setup Dock
    setupDock = el("setup-dock");
    optTrustStd = el("opt-trust-std");
    optTrustWarm = el("opt-trust-warm");
    optRitualCap = el("opt-ritual-cap");
    optRitualBrand = el("opt-ritual-brand");
    optBlindStrict = el("opt-blind-strict");
    optBlindLoose = el("opt-blind-loose");
    btnSeal = el("btn-seal");
    btnRun = el("btn-run");
    // Running Dock
    runningDock = el("running-dock");
    valProgress = el("val-progress");
    barProgress = el("bar-progress");
    liveASubj = el("live-a-subj");
    liveAObj = el("live-a-obj");
    liveBSubj = el("live-b-subj");
    liveBObj = el("live-b-obj");
    // Event Banner
    eventBanner = el("event-banner");
    eventTitle = el("event-title");
    eventDesc = el("event-desc");
    eventTimerFill = el("event-timer-fill");
    btnEventAction = el("btn-event-action");
    // Verdict Modal
    verdictModal = el("verdict-modal");
    verdictHeading = el("verdict-heading");
    unblindGate = el("unblind-gate");
    btnUnblind = el("btn-unblind");
    verdictDataWrap = el("verdict-data-wrap");
    resActiveCode = el("res-active-code");
    resActiveSubj = el("res-active-subj");
    barActiveSubj = el("bar-active-subj");
    lblActiveObj = el("lbl-active-obj");
    resActiveObj = el("res-active-obj");
    barActiveObj = el("bar-active-obj");
    resPlaceboCode = el("res-placebo-code");
    resPlaceboSubj = el("res-placebo-subj");
    barPlaceboSubj = el("bar-placebo-subj");
    lblPlaceboObj = el("lbl-placebo-obj");
    resPlaceboObj = el("res-placebo-obj");
    barPlaceboObj = el("bar-placebo-obj");
    btnApprove = el("btn-approve");
    btnReject = el("btn-reject");
    // Feedback Modal
    feedbackModal = el("feedback-modal");
    feedbackTitle = el("feedback-title");
    feedbackPoints = el("feedback-points");
    feedbackBody = el("feedback-body");
    feedbackScience = el("feedback-science");
    btnRerun = el("btn-rerun");
    btnNextTrial = el("btn-next-trial");
    // Summary Modal
    summaryModal = el("summary-modal");
    summaryRank = el("summary-rank");
    sumScore = el("sum-score");
    sumBest = el("sum-best");
    sumAccuracy = el("sum-accuracy");
    sumInsights = el("sum-insights");
    btnReplayCampaign = el("btn-replay-campaign");
    btnRandomStudy = el("btn-random-study");
    // Help Modal
    helpModal = el("help-modal");
    btnCloseHelp = el("btn-close-help");
    constructor(engine, audio) {
      this.engine = engine;
      this.audio = audio;
      this.bindEvents();
      this.render(this.engine.getSnapshot());
      this.engine.on("change", (snap) => this.render(snap));
    }
    bindEvents() {
      const unlock = () => this.audio.unlockAndStartBgm();
      this.btnStart.addEventListener("click", () => {
        unlock();
        this.engine.startCampaign();
      });
      this.btnMute.addEventListener("click", () => {
        const muted = this.audio.toggleMute();
        this.btnMute.textContent = muted ? "SFX OFF" : "SFX ON";
      });
      this.btnHelp.addEventListener("click", () => {
        unlock();
        this.audio.playClick();
        this.helpModal.classList.toggle("hidden");
      });
      this.btnCloseHelp.addEventListener("click", () => {
        this.audio.playClick();
        this.helpModal.classList.add("hidden");
      });
      this.optTrustStd.addEventListener("click", () => {
        unlock();
        this.engine.setBedsideTrust("standard");
      });
      this.optTrustWarm.addEventListener("click", () => {
        unlock();
        this.engine.setBedsideTrust("warm");
      });
      this.optRitualCap.addEventListener("click", () => {
        unlock();
        this.engine.setClinicalRitual("capsule");
      });
      this.optRitualBrand.addEventListener("click", () => {
        unlock();
        this.engine.setClinicalRitual("branded_iv");
      });
      this.optBlindStrict.addEventListener("click", () => {
        unlock();
        this.engine.setBlindProtocol("strict");
      });
      this.optBlindLoose.addEventListener("click", () => {
        unlock();
        this.engine.setBlindProtocol("loose");
      });
      this.btnSeal.addEventListener("click", () => {
        unlock();
        this.engine.sealAndRandomize();
      });
      this.btnRun.addEventListener("click", () => {
        unlock();
        this.engine.runTrial();
      });
      this.btnEventAction.addEventListener("click", () => {
        unlock();
        this.engine.resolveEvent();
      });
      this.btnUnblind.addEventListener("click", () => {
        unlock();
        this.engine.unblind();
      });
      this.btnApprove.addEventListener("click", () => {
        unlock();
        this.engine.submitVerdict(true);
      });
      this.btnReject.addEventListener("click", () => {
        unlock();
        this.engine.submitVerdict(false);
      });
      this.btnRerun.addEventListener("click", () => {
        unlock();
        this.engine.rerunTrial();
      });
      this.btnNextTrial.addEventListener("click", () => {
        unlock();
        this.engine.nextTrial();
      });
      this.btnReplayCampaign.addEventListener("click", () => {
        unlock();
        this.engine.startCampaign();
      });
      this.btnRandomStudy.addEventListener("click", () => {
        unlock();
        this.engine.startRandomizedMode();
      });
      window.addEventListener("keydown", (e) => {
        if (e.key === "m" || e.key === "M") {
          const muted = this.audio.toggleMute();
          this.btnMute.textContent = muted ? "SFX OFF" : "SFX ON";
          return;
        }
        if (e.key === "Escape") {
          this.helpModal.classList.add("hidden");
          return;
        }
        const snap = this.engine.getSnapshot();
        if (e.key === "Enter" || e.key === " ") {
          if (snap.phase === "title") {
            e.preventDefault();
            unlock();
            this.engine.startCampaign();
          } else if (snap.phase === "running" && snap.activeEvent) {
            e.preventDefault();
            this.engine.resolveEvent();
          } else if (snap.phase === "ready_to_unblind") {
            e.preventDefault();
            this.engine.unblind();
          } else if (snap.phase === "feedback") {
            e.preventDefault();
            this.engine.nextTrial();
          } else if (snap.phase === "compromised") {
            e.preventDefault();
            this.engine.rerunTrial();
          }
        }
      });
    }
    render(s) {
      this.valCase.textContent = `${s.caseIndex + 1} / ${s.totalCases}`;
      this.valScore.textContent = String(s.score);
      this.valAccuracy.textContent = s.verdictsSubmitted > 0 ? `${Math.round(s.correctVerdicts / s.verdictsSubmitted * 100)}%` : "--";
      this.btnMute.textContent = this.audio.isMuted() ? "SFX OFF" : "SFX ON";
      const showBanner = s.phase !== "title" && s.phase !== "summary";
      this.caseBanner.classList.toggle("hidden", !showBanner);
      if (showBanner) {
        this.bannerCode.textContent = s.currentCase.compoundCode;
        this.bannerTitle.textContent = s.currentCase.condition;
        this.bannerMarker.textContent = `Biomarker: ${s.currentCase.biomarkerName}`;
      }
      this.titleOverlay.classList.toggle("hidden", s.phase !== "title");
      this.setupDock.classList.toggle("hidden", s.phase !== "setup");
      this.runningDock.classList.toggle("hidden", s.phase !== "running");
      this.verdictModal.classList.toggle("hidden", s.phase !== "ready_to_unblind" && s.phase !== "verdict");
      this.feedbackModal.classList.toggle("hidden", s.phase !== "feedback" && s.phase !== "compromised");
      this.summaryModal.classList.toggle("hidden", s.phase !== "summary");
      if (s.phase === "setup") {
        this.optTrustStd.className = `seg-btn${s.context.bedsideTrust === "standard" ? " active" : ""}`;
        this.optTrustWarm.className = `seg-btn${s.context.bedsideTrust === "warm" ? " active violet" : ""}`;
        this.optRitualCap.className = `seg-btn${s.context.clinicalRitual === "capsule" ? " active" : ""}`;
        this.optRitualBrand.className = `seg-btn${s.context.clinicalRitual === "branded_iv" ? " active violet" : ""}`;
        this.optBlindStrict.className = `seg-btn${s.context.blindProtocol === "strict" ? " active" : ""}`;
        this.optBlindLoose.className = `seg-btn${s.context.blindProtocol === "loose" ? " active amber" : ""}`;
        this.btnSeal.textContent = s.isSealed ? "\u2713 Blind Sealed (Reshuffle)" : "1. Seal & Randomize";
        this.btnRun.disabled = !s.isSealed;
      }
      if (s.phase === "running") {
        const pct = Math.round(s.progress * 100);
        this.valProgress.textContent = `${pct}%`;
        this.barProgress.style.width = `${pct}%`;
        const alpha = s.patients.filter((p) => p.arm === "alpha");
        const beta = s.patients.filter((p) => p.arm === "beta");
        const avg = (arr, k) => Math.round(arr.reduce((sum, p) => sum + p[k], 0) / Math.max(1, arr.length));
        this.liveASubj.textContent = `${avg(alpha, "subjectiveRelief")}%`;
        this.liveAObj.textContent = `${avg(alpha, "objectiveImprovement")}%`;
        this.liveBSubj.textContent = `${avg(beta, "subjectiveRelief")}%`;
        this.liveBObj.textContent = `${avg(beta, "objectiveImprovement")}%`;
      }
      if (s.phase === "running" && s.activeEvent) {
        const ev = s.activeEvent;
        this.eventBanner.classList.remove("hidden", "breakthrough", "nocebo");
        if (ev.type === "breakthrough") this.eventBanner.classList.add("breakthrough");
        if (ev.type === "nocebo") this.eventBanner.classList.add("nocebo");
        this.eventTitle.textContent = ev.title;
        this.eventDesc.textContent = ev.description;
        this.btnEventAction.textContent = ev.actionLabel;
        this.btnEventAction.className = ev.type === "breakthrough" ? "btn btn-violet" : ev.type === "nocebo" ? "btn btn-coral" : "btn btn-amber";
        const pctLeft = Math.max(0, Math.min(100, ev.timeRemaining / ev.duration * 100));
        this.eventTimerFill.style.width = `${pctLeft}%`;
      } else {
        this.eventBanner.classList.add("hidden");
      }
      if ((s.phase === "ready_to_unblind" || s.phase === "verdict") && s.results) {
        const revealed = s.phase === "verdict";
        this.verdictHeading.textContent = revealed ? `Unblinded Analysis: ${s.currentCase.compoundCode}` : `Data Complete: ${s.currentCase.compoundCode}`;
        this.unblindGate.classList.toggle("hidden", revealed);
        this.verdictDataWrap.classList.toggle("hidden", !revealed);
        if (revealed) {
          this.resActiveCode.textContent = `ARM ${s.results.active.code}`;
          this.resActiveSubj.textContent = `${s.results.active.subjectiveRelief}%`;
          this.barActiveSubj.style.width = `${s.results.active.subjectiveRelief}%`;
          this.lblActiveObj.textContent = s.currentCase.biomarkerName;
          this.resActiveObj.textContent = `${s.results.active.objectiveImprovement}%`;
          this.barActiveObj.style.width = `${s.results.active.objectiveImprovement}%`;
          this.resPlaceboCode.textContent = `ARM ${s.results.placebo.code}`;
          this.resPlaceboSubj.textContent = `${s.results.placebo.subjectiveRelief}%`;
          this.barPlaceboSubj.style.width = `${s.results.placebo.subjectiveRelief}%`;
          this.lblPlaceboObj.textContent = s.currentCase.biomarkerName;
          this.resPlaceboObj.textContent = `${s.results.placebo.objectiveImprovement}%`;
          this.barPlaceboObj.style.width = `${s.results.placebo.objectiveImprovement}%`;
        }
      }
      if ((s.phase === "feedback" || s.phase === "compromised") && s.lastFeedback) {
        const fb = s.lastFeedback;
        this.feedbackTitle.textContent = fb.headline;
        this.feedbackPoints.textContent = fb.compromised ? "RERUN REQUIRED" : fb.pointsAwarded > 0 ? `+${fb.pointsAwarded} PTS` : "+0 PTS";
        this.feedbackPoints.className = `mini-badge ${fb.compromised ? "amber" : fb.correct ? "teal" : "violet"}`;
        this.feedbackBody.textContent = fb.explanation;
        this.feedbackBody.className = `feedback-box${fb.compromised ? " compromised" : fb.correct ? "" : " wrong"}`;
        this.feedbackScience.textContent = fb.scienceNote;
        this.btnRerun.classList.toggle("hidden", !fb.compromised);
        this.btnNextTrial.classList.toggle("hidden", fb.compromised);
        this.btnNextTrial.textContent = s.caseIndex + 1 >= s.totalCases ? "View Final Report" : "Next Trial Case";
      }
      if (s.phase === "summary") {
        const acc = s.verdictsSubmitted > 0 ? Math.round(s.correctVerdicts / s.verdictsSubmitted * 100) : 0;
        this.sumScore.textContent = String(s.score);
        this.sumBest.textContent = `Best Score: ${s.bestScore}`;
        this.sumAccuracy.textContent = `${acc}%`;
        this.sumInsights.textContent = `Placebo Breakthroughs Logged: ${s.placeboInsights}`;
        this.summaryRank.textContent = acc >= 80 ? "CHIEF INVESTIGATOR" : acc >= 60 ? "SENIOR RESEARCHER" : "LAB FELLOW";
      }
    }
  };

  // src/main.ts
  var DEFAULT_SAVE = {
    schemaVersion: 1,
    bestScore: 0,
    trialsCompleted: 0,
    placeboInsights: 0
  };
  async function boot() {
    if (document.fonts && document.fonts.ready) {
      await document.fonts.ready;
    }
    const savedRaw = await loadState("placebo_lab_save", DEFAULT_SAVE);
    const bestScore = Number.isFinite(savedRaw?.bestScore) ? savedRaw.bestScore : 0;
    const engine = new TrialEngine(bestScore);
    const audio = new LabAudio();
    void audio.preload();
    engine.on("sfx", (name) => {
      switch (name) {
        case "click":
          audio.playClick();
          break;
        case "vial":
          audio.playVial();
          break;
        case "chime":
          audio.playChime();
          break;
        case "breakthrough":
          audio.playBreakthrough();
          break;
        case "alert":
          audio.playAlert();
          break;
        case "success":
          audio.playSuccess();
          break;
        case "error":
          audio.playError();
          break;
      }
    });
    engine.on("change", (snap) => {
      if (snap.phase === "feedback" || snap.phase === "summary") {
        void saveState("placebo_lab_save", {
          schemaVersion: 1,
          bestScore: snap.bestScore,
          trialsCompleted: snap.verdictsSubmitted,
          placeboInsights: snap.placeboInsights
        });
      }
    });
    registerAutoSave(
      () => {
        const snap = engine.getSnapshot();
        return {
          placebo_lab_save: {
            schemaVersion: 1,
            bestScore: snap.bestScore,
            trialsCompleted: snap.verdictsSubmitted,
            placeboInsights: snap.placeboInsights
          }
        };
      },
      { intervalMs: 12e3 }
    );
    const phaserGame = new import_phaser2.default.Game({
      type: import_phaser2.default.AUTO,
      parent: "game-container",
      backgroundColor: "#0b1320",
      scale: {
        mode: import_phaser2.default.Scale.RESIZE,
        width: window.innerWidth,
        height: window.innerHeight
      },
      render: {
        antialias: true,
        mipmapFilter: "LINEAR_MIPMAP_LINEAR"
      },
      scene: [new LabScene(engine)]
    });
    phaserGame.events.once(import_phaser2.default.Core.Events.READY, () => {
      const canvas = phaserGame.canvas;
      if (canvas) {
        canvas.addEventListener("webglcontextlost", (e) => {
          e.preventDefault();
        });
      }
    });
    new LabUI(engine, audio);
    const handle = {
      state: {
        screen: "title",
        phase: "title",
        score: 0,
        lives: 3,
        caseIndex: 0,
        isSealed: false,
        progress: 0,
        player: { x: 0, y: 0 }
      },
      sim(seconds) {
        engine.sim(seconds);
      },
      pause() {
        engine.pause();
      },
      resume() {
        engine.resume();
      },
      startCampaign() {
        engine.startCampaign();
      },
      sealAndRandomize() {
        engine.sealAndRandomize();
      },
      runTrial() {
        engine.runTrial();
      },
      resolveEvent() {
        engine.resolveEvent();
      },
      unblind() {
        engine.unblind();
      },
      submitVerdict(approve) {
        engine.submitVerdict(approve);
      },
      nextTrial() {
        engine.nextTrial();
      },
      rerunTrial() {
        engine.rerunTrial();
      }
    };
    const syncHandleState = () => {
      const snap = engine.getSnapshot();
      handle.state.screen = snap.screen;
      handle.state.phase = snap.phase;
      handle.state.score = snap.score;
      handle.state.caseIndex = snap.caseIndex;
      handle.state.isSealed = snap.isSealed;
      handle.state.progress = snap.progress;
    };
    syncHandleState();
    engine.on("change", syncHandleState);
    window.game = handle;
  }
  void boot();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLXlwQVNlZC9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uLy4uL2hvbWUvc2FuZGJveC9ub2RlX21vZHVsZXMvZXZlbnRlbWl0dGVyMy9pbmRleC5qcyIsICIuLi9zcmMvbWFpbi50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvYXVkaW8udHMiLCAiLi4vc3JjL2F1ZGlvL0xhYkF1ZGlvLnRzIiwgIi4uL3NyYy9zY2VuZXMvTGFiU2NlbmUudHMiLCAiLi4vLi4vaG9tZS9zYW5kYm94L25vZGVfbW9kdWxlcy9ldmVudGVtaXR0ZXIzL2luZGV4Lm1qcyIsICIuLi9zcmMvZGF0YS90cmlhbHMudHMiLCAiLi4vc3JjL3NpbXVsYXRpb24vVHJpYWxFbmdpbmUudHMiLCAiLi4vc3JjL3VpL0xhYlVJLnRzIl0sCiAgInNvdXJjZXNDb250ZW50IjogWyJtb2R1bGUuZXhwb3J0cyA9IGdsb2JhbFRoaXMuUGhhc2VyO1xuIiwgIid1c2Ugc3RyaWN0JztcblxudmFyIGhhcyA9IE9iamVjdC5wcm90b3R5cGUuaGFzT3duUHJvcGVydHlcbiAgLCBwcmVmaXggPSAnfic7XG5cbi8qKlxuICogQ29uc3RydWN0b3IgdG8gY3JlYXRlIGEgc3RvcmFnZSBmb3Igb3VyIGBFRWAgb2JqZWN0cy5cbiAqIEFuIGBFdmVudHNgIGluc3RhbmNlIGlzIGEgcGxhaW4gb2JqZWN0IHdob3NlIHByb3BlcnRpZXMgYXJlIGV2ZW50IG5hbWVzLlxuICpcbiAqIEBjb25zdHJ1Y3RvclxuICogQHByaXZhdGVcbiAqL1xuZnVuY3Rpb24gRXZlbnRzKCkge31cblxuLy9cbi8vIFdlIHRyeSB0byBub3QgaW5oZXJpdCBmcm9tIGBPYmplY3QucHJvdG90eXBlYC4gSW4gc29tZSBlbmdpbmVzIGNyZWF0aW5nIGFuXG4vLyBpbnN0YW5jZSBpbiB0aGlzIHdheSBpcyBmYXN0ZXIgdGhhbiBjYWxsaW5nIGBPYmplY3QuY3JlYXRlKG51bGwpYCBkaXJlY3RseS5cbi8vIElmIGBPYmplY3QuY3JlYXRlKG51bGwpYCBpcyBub3Qgc3VwcG9ydGVkIHdlIHByZWZpeCB0aGUgZXZlbnQgbmFtZXMgd2l0aCBhXG4vLyBjaGFyYWN0ZXIgdG8gbWFrZSBzdXJlIHRoYXQgdGhlIGJ1aWx0LWluIG9iamVjdCBwcm9wZXJ0aWVzIGFyZSBub3Rcbi8vIG92ZXJyaWRkZW4gb3IgdXNlZCBhcyBhbiBhdHRhY2sgdmVjdG9yLlxuLy9cbmlmIChPYmplY3QuY3JlYXRlKSB7XG4gIEV2ZW50cy5wcm90b3R5cGUgPSBPYmplY3QuY3JlYXRlKG51bGwpO1xuXG4gIC8vXG4gIC8vIFRoaXMgaGFjayBpcyBuZWVkZWQgYmVjYXVzZSB0aGUgYF9fcHJvdG9fX2AgcHJvcGVydHkgaXMgc3RpbGwgaW5oZXJpdGVkIGluXG4gIC8vIHNvbWUgb2xkIGJyb3dzZXJzIGxpa2UgQW5kcm9pZCA0LCBpUGhvbmUgNS4xLCBPcGVyYSAxMSBhbmQgU2FmYXJpIDUuXG4gIC8vXG4gIGlmICghbmV3IEV2ZW50cygpLl9fcHJvdG9fXykgcHJlZml4ID0gZmFsc2U7XG59XG5cbi8qKlxuICogUmVwcmVzZW50YXRpb24gb2YgYSBzaW5nbGUgZXZlbnQgbGlzdGVuZXIuXG4gKlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gVGhlIGxpc3RlbmVyIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBjb250ZXh0IFRoZSBjb250ZXh0IHRvIGludm9rZSB0aGUgbGlzdGVuZXIgd2l0aC5cbiAqIEBwYXJhbSB7Qm9vbGVhbn0gW29uY2U9ZmFsc2VdIFNwZWNpZnkgaWYgdGhlIGxpc3RlbmVyIGlzIGEgb25lLXRpbWUgbGlzdGVuZXIuXG4gKiBAY29uc3RydWN0b3JcbiAqIEBwcml2YXRlXG4gKi9cbmZ1bmN0aW9uIEVFKGZuLCBjb250ZXh0LCBvbmNlKSB7XG4gIHRoaXMuZm4gPSBmbjtcbiAgdGhpcy5jb250ZXh0ID0gY29udGV4dDtcbiAgdGhpcy5vbmNlID0gb25jZSB8fCBmYWxzZTtcbn1cblxuLyoqXG4gKiBBZGQgYSBsaXN0ZW5lciBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0ge0V2ZW50RW1pdHRlcn0gZW1pdHRlciBSZWZlcmVuY2UgdG8gdGhlIGBFdmVudEVtaXR0ZXJgIGluc3RhbmNlLlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gVGhlIGxpc3RlbmVyIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBjb250ZXh0IFRoZSBjb250ZXh0IHRvIGludm9rZSB0aGUgbGlzdGVuZXIgd2l0aC5cbiAqIEBwYXJhbSB7Qm9vbGVhbn0gb25jZSBTcGVjaWZ5IGlmIHRoZSBsaXN0ZW5lciBpcyBhIG9uZS10aW1lIGxpc3RlbmVyLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn1cbiAqIEBwcml2YXRlXG4gKi9cbmZ1bmN0aW9uIGFkZExpc3RlbmVyKGVtaXR0ZXIsIGV2ZW50LCBmbiwgY29udGV4dCwgb25jZSkge1xuICBpZiAodHlwZW9mIGZuICE9PSAnZnVuY3Rpb24nKSB7XG4gICAgdGhyb3cgbmV3IFR5cGVFcnJvcignVGhlIGxpc3RlbmVyIG11c3QgYmUgYSBmdW5jdGlvbicpO1xuICB9XG5cbiAgdmFyIGxpc3RlbmVyID0gbmV3IEVFKGZuLCBjb250ZXh0IHx8IGVtaXR0ZXIsIG9uY2UpXG4gICAgLCBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50O1xuXG4gIGlmICghZW1pdHRlci5fZXZlbnRzW2V2dF0pIGVtaXR0ZXIuX2V2ZW50c1tldnRdID0gbGlzdGVuZXIsIGVtaXR0ZXIuX2V2ZW50c0NvdW50Kys7XG4gIGVsc2UgaWYgKCFlbWl0dGVyLl9ldmVudHNbZXZ0XS5mbikgZW1pdHRlci5fZXZlbnRzW2V2dF0ucHVzaChsaXN0ZW5lcik7XG4gIGVsc2UgZW1pdHRlci5fZXZlbnRzW2V2dF0gPSBbZW1pdHRlci5fZXZlbnRzW2V2dF0sIGxpc3RlbmVyXTtcblxuICByZXR1cm4gZW1pdHRlcjtcbn1cblxuLyoqXG4gKiBDbGVhciBldmVudCBieSBuYW1lLlxuICpcbiAqIEBwYXJhbSB7RXZlbnRFbWl0dGVyfSBlbWl0dGVyIFJlZmVyZW5jZSB0byB0aGUgYEV2ZW50RW1pdHRlcmAgaW5zdGFuY2UuXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZ0IFRoZSBFdmVudCBuYW1lLlxuICogQHByaXZhdGVcbiAqL1xuZnVuY3Rpb24gY2xlYXJFdmVudChlbWl0dGVyLCBldnQpIHtcbiAgaWYgKC0tZW1pdHRlci5fZXZlbnRzQ291bnQgPT09IDApIGVtaXR0ZXIuX2V2ZW50cyA9IG5ldyBFdmVudHMoKTtcbiAgZWxzZSBkZWxldGUgZW1pdHRlci5fZXZlbnRzW2V2dF07XG59XG5cbi8qKlxuICogTWluaW1hbCBgRXZlbnRFbWl0dGVyYCBpbnRlcmZhY2UgdGhhdCBpcyBtb2xkZWQgYWdhaW5zdCB0aGUgTm9kZS5qc1xuICogYEV2ZW50RW1pdHRlcmAgaW50ZXJmYWNlLlxuICpcbiAqIEBjb25zdHJ1Y3RvclxuICogQHB1YmxpY1xuICovXG5mdW5jdGlvbiBFdmVudEVtaXR0ZXIoKSB7XG4gIHRoaXMuX2V2ZW50cyA9IG5ldyBFdmVudHMoKTtcbiAgdGhpcy5fZXZlbnRzQ291bnQgPSAwO1xufVxuXG4vKipcbiAqIFJldHVybiBhbiBhcnJheSBsaXN0aW5nIHRoZSBldmVudHMgZm9yIHdoaWNoIHRoZSBlbWl0dGVyIGhhcyByZWdpc3RlcmVkXG4gKiBsaXN0ZW5lcnMuXG4gKlxuICogQHJldHVybnMge0FycmF5fVxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmV2ZW50TmFtZXMgPSBmdW5jdGlvbiBldmVudE5hbWVzKCkge1xuICB2YXIgbmFtZXMgPSBbXVxuICAgICwgZXZlbnRzXG4gICAgLCBuYW1lO1xuXG4gIGlmICh0aGlzLl9ldmVudHNDb3VudCA9PT0gMCkgcmV0dXJuIG5hbWVzO1xuXG4gIGZvciAobmFtZSBpbiAoZXZlbnRzID0gdGhpcy5fZXZlbnRzKSkge1xuICAgIGlmIChoYXMuY2FsbChldmVudHMsIG5hbWUpKSBuYW1lcy5wdXNoKHByZWZpeCA/IG5hbWUuc2xpY2UoMSkgOiBuYW1lKTtcbiAgfVxuXG4gIGlmIChPYmplY3QuZ2V0T3duUHJvcGVydHlTeW1ib2xzKSB7XG4gICAgcmV0dXJuIG5hbWVzLmNvbmNhdChPYmplY3QuZ2V0T3duUHJvcGVydHlTeW1ib2xzKGV2ZW50cykpO1xuICB9XG5cbiAgcmV0dXJuIG5hbWVzO1xufTtcblxuLyoqXG4gKiBSZXR1cm4gdGhlIGxpc3RlbmVycyByZWdpc3RlcmVkIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEByZXR1cm5zIHtBcnJheX0gVGhlIHJlZ2lzdGVyZWQgbGlzdGVuZXJzLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmxpc3RlbmVycyA9IGZ1bmN0aW9uIGxpc3RlbmVycyhldmVudCkge1xuICB2YXIgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudFxuICAgICwgaGFuZGxlcnMgPSB0aGlzLl9ldmVudHNbZXZ0XTtcblxuICBpZiAoIWhhbmRsZXJzKSByZXR1cm4gW107XG4gIGlmIChoYW5kbGVycy5mbikgcmV0dXJuIFtoYW5kbGVycy5mbl07XG5cbiAgZm9yICh2YXIgaSA9IDAsIGwgPSBoYW5kbGVycy5sZW5ndGgsIGVlID0gbmV3IEFycmF5KGwpOyBpIDwgbDsgaSsrKSB7XG4gICAgZWVbaV0gPSBoYW5kbGVyc1tpXS5mbjtcbiAgfVxuXG4gIHJldHVybiBlZTtcbn07XG5cbi8qKlxuICogUmV0dXJuIHRoZSBudW1iZXIgb2YgbGlzdGVuZXJzIGxpc3RlbmluZyB0byBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEByZXR1cm5zIHtOdW1iZXJ9IFRoZSBudW1iZXIgb2YgbGlzdGVuZXJzLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmxpc3RlbmVyQ291bnQgPSBmdW5jdGlvbiBsaXN0ZW5lckNvdW50KGV2ZW50KSB7XG4gIHZhciBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50XG4gICAgLCBsaXN0ZW5lcnMgPSB0aGlzLl9ldmVudHNbZXZ0XTtcblxuICBpZiAoIWxpc3RlbmVycykgcmV0dXJuIDA7XG4gIGlmIChsaXN0ZW5lcnMuZm4pIHJldHVybiAxO1xuICByZXR1cm4gbGlzdGVuZXJzLmxlbmd0aDtcbn07XG5cbi8qKlxuICogQ2FsbHMgZWFjaCBvZiB0aGUgbGlzdGVuZXJzIHJlZ2lzdGVyZWQgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHJldHVybnMge0Jvb2xlYW59IGB0cnVlYCBpZiB0aGUgZXZlbnQgaGFkIGxpc3RlbmVycywgZWxzZSBgZmFsc2VgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmVtaXQgPSBmdW5jdGlvbiBlbWl0KGV2ZW50LCBhMSwgYTIsIGEzLCBhNCwgYTUpIHtcbiAgdmFyIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnQ7XG5cbiAgaWYgKCF0aGlzLl9ldmVudHNbZXZ0XSkgcmV0dXJuIGZhbHNlO1xuXG4gIHZhciBsaXN0ZW5lcnMgPSB0aGlzLl9ldmVudHNbZXZ0XVxuICAgICwgbGVuID0gYXJndW1lbnRzLmxlbmd0aFxuICAgICwgYXJnc1xuICAgICwgaTtcblxuICBpZiAobGlzdGVuZXJzLmZuKSB7XG4gICAgaWYgKGxpc3RlbmVycy5vbmNlKSB0aGlzLnJlbW92ZUxpc3RlbmVyKGV2ZW50LCBsaXN0ZW5lcnMuZm4sIHVuZGVmaW5lZCwgdHJ1ZSk7XG5cbiAgICBzd2l0Y2ggKGxlbikge1xuICAgICAgY2FzZSAxOiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQpLCB0cnVlO1xuICAgICAgY2FzZSAyOiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExKSwgdHJ1ZTtcbiAgICAgIGNhc2UgMzogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSwgYTIpLCB0cnVlO1xuICAgICAgY2FzZSA0OiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExLCBhMiwgYTMpLCB0cnVlO1xuICAgICAgY2FzZSA1OiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExLCBhMiwgYTMsIGE0KSwgdHJ1ZTtcbiAgICAgIGNhc2UgNjogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSwgYTIsIGEzLCBhNCwgYTUpLCB0cnVlO1xuICAgIH1cblxuICAgIGZvciAoaSA9IDEsIGFyZ3MgPSBuZXcgQXJyYXkobGVuIC0xKTsgaSA8IGxlbjsgaSsrKSB7XG4gICAgICBhcmdzW2kgLSAxXSA9IGFyZ3VtZW50c1tpXTtcbiAgICB9XG5cbiAgICBsaXN0ZW5lcnMuZm4uYXBwbHkobGlzdGVuZXJzLmNvbnRleHQsIGFyZ3MpO1xuICB9IGVsc2Uge1xuICAgIHZhciBsZW5ndGggPSBsaXN0ZW5lcnMubGVuZ3RoXG4gICAgICAsIGo7XG5cbiAgICBmb3IgKGkgPSAwOyBpIDwgbGVuZ3RoOyBpKyspIHtcbiAgICAgIGlmIChsaXN0ZW5lcnNbaV0ub25jZSkgdGhpcy5yZW1vdmVMaXN0ZW5lcihldmVudCwgbGlzdGVuZXJzW2ldLmZuLCB1bmRlZmluZWQsIHRydWUpO1xuXG4gICAgICBzd2l0Y2ggKGxlbikge1xuICAgICAgICBjYXNlIDE6IGxpc3RlbmVyc1tpXS5mbi5jYWxsKGxpc3RlbmVyc1tpXS5jb250ZXh0KTsgYnJlYWs7XG4gICAgICAgIGNhc2UgMjogbGlzdGVuZXJzW2ldLmZuLmNhbGwobGlzdGVuZXJzW2ldLmNvbnRleHQsIGExKTsgYnJlYWs7XG4gICAgICAgIGNhc2UgMzogbGlzdGVuZXJzW2ldLmZuLmNhbGwobGlzdGVuZXJzW2ldLmNvbnRleHQsIGExLCBhMik7IGJyZWFrO1xuICAgICAgICBjYXNlIDQ6IGxpc3RlbmVyc1tpXS5mbi5jYWxsKGxpc3RlbmVyc1tpXS5jb250ZXh0LCBhMSwgYTIsIGEzKTsgYnJlYWs7XG4gICAgICAgIGRlZmF1bHQ6XG4gICAgICAgICAgaWYgKCFhcmdzKSBmb3IgKGogPSAxLCBhcmdzID0gbmV3IEFycmF5KGxlbiAtMSk7IGogPCBsZW47IGorKykge1xuICAgICAgICAgICAgYXJnc1tqIC0gMV0gPSBhcmd1bWVudHNbal07XG4gICAgICAgICAgfVxuXG4gICAgICAgICAgbGlzdGVuZXJzW2ldLmZuLmFwcGx5KGxpc3RlbmVyc1tpXS5jb250ZXh0LCBhcmdzKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICByZXR1cm4gdHJ1ZTtcbn07XG5cbi8qKlxuICogQWRkIGEgbGlzdGVuZXIgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gVGhlIGxpc3RlbmVyIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBbY29udGV4dD10aGlzXSBUaGUgY29udGV4dCB0byBpbnZva2UgdGhlIGxpc3RlbmVyIHdpdGguXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfSBgdGhpc2AuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUub24gPSBmdW5jdGlvbiBvbihldmVudCwgZm4sIGNvbnRleHQpIHtcbiAgcmV0dXJuIGFkZExpc3RlbmVyKHRoaXMsIGV2ZW50LCBmbiwgY29udGV4dCwgZmFsc2UpO1xufTtcblxuLyoqXG4gKiBBZGQgYSBvbmUtdGltZSBsaXN0ZW5lciBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcGFyYW0ge0Z1bmN0aW9ufSBmbiBUaGUgbGlzdGVuZXIgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IFtjb250ZXh0PXRoaXNdIFRoZSBjb250ZXh0IHRvIGludm9rZSB0aGUgbGlzdGVuZXIgd2l0aC5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9IGB0aGlzYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5vbmNlID0gZnVuY3Rpb24gb25jZShldmVudCwgZm4sIGNvbnRleHQpIHtcbiAgcmV0dXJuIGFkZExpc3RlbmVyKHRoaXMsIGV2ZW50LCBmbiwgY29udGV4dCwgdHJ1ZSk7XG59O1xuXG4vKipcbiAqIFJlbW92ZSB0aGUgbGlzdGVuZXJzIG9mIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gT25seSByZW1vdmUgdGhlIGxpc3RlbmVycyB0aGF0IG1hdGNoIHRoaXMgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IGNvbnRleHQgT25seSByZW1vdmUgdGhlIGxpc3RlbmVycyB0aGF0IGhhdmUgdGhpcyBjb250ZXh0LlxuICogQHBhcmFtIHtCb29sZWFufSBvbmNlIE9ubHkgcmVtb3ZlIG9uZS10aW1lIGxpc3RlbmVycy5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9IGB0aGlzYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5yZW1vdmVMaXN0ZW5lciA9IGZ1bmN0aW9uIHJlbW92ZUxpc3RlbmVyKGV2ZW50LCBmbiwgY29udGV4dCwgb25jZSkge1xuICB2YXIgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudDtcblxuICBpZiAoIXRoaXMuX2V2ZW50c1tldnRdKSByZXR1cm4gdGhpcztcbiAgaWYgKCFmbikge1xuICAgIGNsZWFyRXZlbnQodGhpcywgZXZ0KTtcbiAgICByZXR1cm4gdGhpcztcbiAgfVxuXG4gIHZhciBsaXN0ZW5lcnMgPSB0aGlzLl9ldmVudHNbZXZ0XTtcblxuICBpZiAobGlzdGVuZXJzLmZuKSB7XG4gICAgaWYgKFxuICAgICAgbGlzdGVuZXJzLmZuID09PSBmbiAmJlxuICAgICAgKCFvbmNlIHx8IGxpc3RlbmVycy5vbmNlKSAmJlxuICAgICAgKCFjb250ZXh0IHx8IGxpc3RlbmVycy5jb250ZXh0ID09PSBjb250ZXh0KVxuICAgICkge1xuICAgICAgY2xlYXJFdmVudCh0aGlzLCBldnQpO1xuICAgIH1cbiAgfSBlbHNlIHtcbiAgICBmb3IgKHZhciBpID0gMCwgZXZlbnRzID0gW10sIGxlbmd0aCA9IGxpc3RlbmVycy5sZW5ndGg7IGkgPCBsZW5ndGg7IGkrKykge1xuICAgICAgaWYgKFxuICAgICAgICBsaXN0ZW5lcnNbaV0uZm4gIT09IGZuIHx8XG4gICAgICAgIChvbmNlICYmICFsaXN0ZW5lcnNbaV0ub25jZSkgfHxcbiAgICAgICAgKGNvbnRleHQgJiYgbGlzdGVuZXJzW2ldLmNvbnRleHQgIT09IGNvbnRleHQpXG4gICAgICApIHtcbiAgICAgICAgZXZlbnRzLnB1c2gobGlzdGVuZXJzW2ldKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvL1xuICAgIC8vIFJlc2V0IHRoZSBhcnJheSwgb3IgcmVtb3ZlIGl0IGNvbXBsZXRlbHkgaWYgd2UgaGF2ZSBubyBtb3JlIGxpc3RlbmVycy5cbiAgICAvL1xuICAgIGlmIChldmVudHMubGVuZ3RoKSB0aGlzLl9ldmVudHNbZXZ0XSA9IGV2ZW50cy5sZW5ndGggPT09IDEgPyBldmVudHNbMF0gOiBldmVudHM7XG4gICAgZWxzZSBjbGVhckV2ZW50KHRoaXMsIGV2dCk7XG4gIH1cblxuICByZXR1cm4gdGhpcztcbn07XG5cbi8qKlxuICogUmVtb3ZlIGFsbCBsaXN0ZW5lcnMsIG9yIHRob3NlIG9mIHRoZSBzcGVjaWZpZWQgZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IFtldmVudF0gVGhlIGV2ZW50IG5hbWUuXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfSBgdGhpc2AuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUucmVtb3ZlQWxsTGlzdGVuZXJzID0gZnVuY3Rpb24gcmVtb3ZlQWxsTGlzdGVuZXJzKGV2ZW50KSB7XG4gIHZhciBldnQ7XG5cbiAgaWYgKGV2ZW50KSB7XG4gICAgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudDtcbiAgICBpZiAodGhpcy5fZXZlbnRzW2V2dF0pIGNsZWFyRXZlbnQodGhpcywgZXZ0KTtcbiAgfSBlbHNlIHtcbiAgICB0aGlzLl9ldmVudHMgPSBuZXcgRXZlbnRzKCk7XG4gICAgdGhpcy5fZXZlbnRzQ291bnQgPSAwO1xuICB9XG5cbiAgcmV0dXJuIHRoaXM7XG59O1xuXG4vL1xuLy8gQWxpYXMgbWV0aG9kcyBuYW1lcyBiZWNhdXNlIHBlb3BsZSByb2xsIGxpa2UgdGhhdC5cbi8vXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLm9mZiA9IEV2ZW50RW1pdHRlci5wcm90b3R5cGUucmVtb3ZlTGlzdGVuZXI7XG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmFkZExpc3RlbmVyID0gRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5vbjtcblxuLy9cbi8vIEV4cG9zZSB0aGUgcHJlZml4LlxuLy9cbkV2ZW50RW1pdHRlci5wcmVmaXhlZCA9IHByZWZpeDtcblxuLy9cbi8vIEFsbG93IGBFdmVudEVtaXR0ZXJgIHRvIGJlIGltcG9ydGVkIGFzIG1vZHVsZSBuYW1lc3BhY2UuXG4vL1xuRXZlbnRFbWl0dGVyLkV2ZW50RW1pdHRlciA9IEV2ZW50RW1pdHRlcjtcblxuLy9cbi8vIEV4cG9zZSB0aGUgbW9kdWxlLlxuLy9cbmlmICgndW5kZWZpbmVkJyAhPT0gdHlwZW9mIG1vZHVsZSkge1xuICBtb2R1bGUuZXhwb3J0cyA9IEV2ZW50RW1pdHRlcjtcbn1cbiIsICJpbXBvcnQgUGhhc2VyIGZyb20gJ3BoYXNlcic7XG5pbXBvcnQgeyBsb2FkU3RhdGUsIHJlZ2lzdGVyQXV0b1NhdmUsIHNhdmVTdGF0ZSB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuaW1wb3J0IHsgTGFiQXVkaW8gfSBmcm9tICcuL2F1ZGlvL0xhYkF1ZGlvJztcbmltcG9ydCB7IExhYlNjZW5lIH0gZnJvbSAnLi9zY2VuZXMvTGFiU2NlbmUnO1xuaW1wb3J0IHsgVHJpYWxFbmdpbmUgfSBmcm9tICcuL3NpbXVsYXRpb24vVHJpYWxFbmdpbmUnO1xuaW1wb3J0IHR5cGUgeyBHYW1lSGFuZGxlLCBTYXZlRGF0YSB9IGZyb20gJy4vdHlwZXMnO1xuaW1wb3J0IHsgTGFiVUkgfSBmcm9tICcuL3VpL0xhYlVJJztcblxuY29uc3QgREVGQVVMVF9TQVZFOiBTYXZlRGF0YSA9IHtcbiAgc2NoZW1hVmVyc2lvbjogMSxcbiAgYmVzdFNjb3JlOiAwLFxuICB0cmlhbHNDb21wbGV0ZWQ6IDAsXG4gIHBsYWNlYm9JbnNpZ2h0czogMCxcbn07XG5cbmFzeW5jIGZ1bmN0aW9uIGJvb3QoKTogUHJvbWlzZTx2b2lkPiB7XG4gIC8vIFdhaXQgZm9yIG9mZmxpbmUgT0ZMIGZvbnRzIHNvIENhbnZhcy9ET00gdHlwb2dyYXBoeSByZW5kZXJzIGNyaXNwbHlcbiAgaWYgKGRvY3VtZW50LmZvbnRzICYmIGRvY3VtZW50LmZvbnRzLnJlYWR5KSB7XG4gICAgYXdhaXQgZG9jdW1lbnQuZm9udHMucmVhZHk7XG4gIH1cblxuICBjb25zdCBzYXZlZFJhdyA9IGF3YWl0IGxvYWRTdGF0ZTxTYXZlRGF0YT4oJ3BsYWNlYm9fbGFiX3NhdmUnLCBERUZBVUxUX1NBVkUpO1xuICBjb25zdCBiZXN0U2NvcmUgPSBOdW1iZXIuaXNGaW5pdGUoc2F2ZWRSYXc/LmJlc3RTY29yZSkgPyBzYXZlZFJhdy5iZXN0U2NvcmUgOiAwO1xuXG4gIGNvbnN0IGVuZ2luZSA9IG5ldyBUcmlhbEVuZ2luZShiZXN0U2NvcmUpO1xuICBjb25zdCBhdWRpbyA9IG5ldyBMYWJBdWRpbygpO1xuICB2b2lkIGF1ZGlvLnByZWxvYWQoKTtcblxuICBlbmdpbmUub24oJ3NmeCcsIChuYW1lKSA9PiB7XG4gICAgc3dpdGNoIChuYW1lKSB7XG4gICAgICBjYXNlICdjbGljayc6XG4gICAgICAgIGF1ZGlvLnBsYXlDbGljaygpO1xuICAgICAgICBicmVhaztcbiAgICAgIGNhc2UgJ3ZpYWwnOlxuICAgICAgICBhdWRpby5wbGF5VmlhbCgpO1xuICAgICAgICBicmVhaztcbiAgICAgIGNhc2UgJ2NoaW1lJzpcbiAgICAgICAgYXVkaW8ucGxheUNoaW1lKCk7XG4gICAgICAgIGJyZWFrO1xuICAgICAgY2FzZSAnYnJlYWt0aHJvdWdoJzpcbiAgICAgICAgYXVkaW8ucGxheUJyZWFrdGhyb3VnaCgpO1xuICAgICAgICBicmVhaztcbiAgICAgIGNhc2UgJ2FsZXJ0JzpcbiAgICAgICAgYXVkaW8ucGxheUFsZXJ0KCk7XG4gICAgICAgIGJyZWFrO1xuICAgICAgY2FzZSAnc3VjY2Vzcyc6XG4gICAgICAgIGF1ZGlvLnBsYXlTdWNjZXNzKCk7XG4gICAgICAgIGJyZWFrO1xuICAgICAgY2FzZSAnZXJyb3InOlxuICAgICAgICBhdWRpby5wbGF5RXJyb3IoKTtcbiAgICAgICAgYnJlYWs7XG4gICAgfVxuICB9KTtcblxuICAvLyBQZXJzaXN0IGhpZ2ggc2NvcmUgb24gdmVyZGljdCAvIHN1bW1hcnkgbWlsZXN0b25lc1xuICBlbmdpbmUub24oJ2NoYW5nZScsIChzbmFwKSA9PiB7XG4gICAgaWYgKHNuYXAucGhhc2UgPT09ICdmZWVkYmFjaycgfHwgc25hcC5waGFzZSA9PT0gJ3N1bW1hcnknKSB7XG4gICAgICB2b2lkIHNhdmVTdGF0ZTxTYXZlRGF0YT4oJ3BsYWNlYm9fbGFiX3NhdmUnLCB7XG4gICAgICAgIHNjaGVtYVZlcnNpb246IDEsXG4gICAgICAgIGJlc3RTY29yZTogc25hcC5iZXN0U2NvcmUsXG4gICAgICAgIHRyaWFsc0NvbXBsZXRlZDogc25hcC52ZXJkaWN0c1N1Ym1pdHRlZCxcbiAgICAgICAgcGxhY2Vib0luc2lnaHRzOiBzbmFwLnBsYWNlYm9JbnNpZ2h0cyxcbiAgICAgIH0pO1xuICAgIH1cbiAgfSk7XG5cbiAgcmVnaXN0ZXJBdXRvU2F2ZShcbiAgICAoKSA9PiB7XG4gICAgICBjb25zdCBzbmFwID0gZW5naW5lLmdldFNuYXBzaG90KCk7XG4gICAgICByZXR1cm4ge1xuICAgICAgICBwbGFjZWJvX2xhYl9zYXZlOiB7XG4gICAgICAgICAgc2NoZW1hVmVyc2lvbjogMSxcbiAgICAgICAgICBiZXN0U2NvcmU6IHNuYXAuYmVzdFNjb3JlLFxuICAgICAgICAgIHRyaWFsc0NvbXBsZXRlZDogc25hcC52ZXJkaWN0c1N1Ym1pdHRlZCxcbiAgICAgICAgICBwbGFjZWJvSW5zaWdodHM6IHNuYXAucGxhY2Vib0luc2lnaHRzLFxuICAgICAgICB9LFxuICAgICAgfTtcbiAgICB9LFxuICAgIHsgaW50ZXJ2YWxNczogMTIwMDAgfVxuICApO1xuXG4gIC8vIEJvb3QgUGhhc2VyIDQgbGl2ZSBsYWIgYmVuY2ggY2FudmFzXG4gIGNvbnN0IHBoYXNlckdhbWUgPSBuZXcgUGhhc2VyLkdhbWUoe1xuICAgIHR5cGU6IFBoYXNlci5BVVRPLFxuICAgIHBhcmVudDogJ2dhbWUtY29udGFpbmVyJyxcbiAgICBiYWNrZ3JvdW5kQ29sb3I6ICcjMGIxMzIwJyxcbiAgICBzY2FsZToge1xuICAgICAgbW9kZTogUGhhc2VyLlNjYWxlLlJFU0laRSxcbiAgICAgIHdpZHRoOiB3aW5kb3cuaW5uZXJXaWR0aCxcbiAgICAgIGhlaWdodDogd2luZG93LmlubmVySGVpZ2h0LFxuICAgIH0sXG4gICAgcmVuZGVyOiB7XG4gICAgICBhbnRpYWxpYXM6IHRydWUsXG4gICAgICBtaXBtYXBGaWx0ZXI6ICdMSU5FQVJfTUlQTUFQX0xJTkVBUicsXG4gICAgfSxcbiAgICBzY2VuZTogW25ldyBMYWJTY2VuZShlbmdpbmUpXSxcbiAgfSk7XG5cbiAgcGhhc2VyR2FtZS5ldmVudHMub25jZShQaGFzZXIuQ29yZS5FdmVudHMuUkVBRFksICgpID0+IHtcbiAgICBjb25zdCBjYW52YXMgPSBwaGFzZXJHYW1lLmNhbnZhcztcbiAgICBpZiAoY2FudmFzKSB7XG4gICAgICBjYW52YXMuYWRkRXZlbnRMaXN0ZW5lcignd2ViZ2xjb250ZXh0bG9zdCcsIChlKSA9PiB7XG4gICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgIH0pO1xuICAgIH1cbiAgfSk7XG5cbiAgLy8gTW91bnQgRE9NIFVJIGNvbnRyb2xsZXJcbiAgbmV3IExhYlVJKGVuZ2luZSwgYXVkaW8pO1xuXG4gIC8vIEV4cG9zZSBkZXRlcm1pbmlzdGljIHdpbmRvdy5nYW1lIGhhbmRsZVxuICBjb25zdCBoYW5kbGU6IEdhbWVIYW5kbGUgPSB7XG4gICAgc3RhdGU6IHtcbiAgICAgIHNjcmVlbjogJ3RpdGxlJyxcbiAgICAgIHBoYXNlOiAndGl0bGUnLFxuICAgICAgc2NvcmU6IDAsXG4gICAgICBsaXZlczogMyxcbiAgICAgIGNhc2VJbmRleDogMCxcbiAgICAgIGlzU2VhbGVkOiBmYWxzZSxcbiAgICAgIHByb2dyZXNzOiAwLFxuICAgICAgcGxheWVyOiB7IHg6IDAsIHk6IDAgfSxcbiAgICB9LFxuICAgIHNpbShzZWNvbmRzOiBudW1iZXIpIHtcbiAgICAgIGVuZ2luZS5zaW0oc2Vjb25kcyk7XG4gICAgfSxcbiAgICBwYXVzZSgpIHtcbiAgICAgIGVuZ2luZS5wYXVzZSgpO1xuICAgIH0sXG4gICAgcmVzdW1lKCkge1xuICAgICAgZW5naW5lLnJlc3VtZSgpO1xuICAgIH0sXG4gICAgc3RhcnRDYW1wYWlnbigpIHtcbiAgICAgIGVuZ2luZS5zdGFydENhbXBhaWduKCk7XG4gICAgfSxcbiAgICBzZWFsQW5kUmFuZG9taXplKCkge1xuICAgICAgZW5naW5lLnNlYWxBbmRSYW5kb21pemUoKTtcbiAgICB9LFxuICAgIHJ1blRyaWFsKCkge1xuICAgICAgZW5naW5lLnJ1blRyaWFsKCk7XG4gICAgfSxcbiAgICByZXNvbHZlRXZlbnQoKSB7XG4gICAgICBlbmdpbmUucmVzb2x2ZUV2ZW50KCk7XG4gICAgfSxcbiAgICB1bmJsaW5kKCkge1xuICAgICAgZW5naW5lLnVuYmxpbmQoKTtcbiAgICB9LFxuICAgIHN1Ym1pdFZlcmRpY3QoYXBwcm92ZTogYm9vbGVhbikge1xuICAgICAgZW5naW5lLnN1Ym1pdFZlcmRpY3QoYXBwcm92ZSk7XG4gICAgfSxcbiAgICBuZXh0VHJpYWwoKSB7XG4gICAgICBlbmdpbmUubmV4dFRyaWFsKCk7XG4gICAgfSxcbiAgICByZXJ1blRyaWFsKCkge1xuICAgICAgZW5naW5lLnJlcnVuVHJpYWwoKTtcbiAgICB9LFxuICB9O1xuXG4gIGNvbnN0IHN5bmNIYW5kbGVTdGF0ZSA9ICgpID0+IHtcbiAgICBjb25zdCBzbmFwID0gZW5naW5lLmdldFNuYXBzaG90KCk7XG4gICAgaGFuZGxlLnN0YXRlLnNjcmVlbiA9IHNuYXAuc2NyZWVuO1xuICAgIGhhbmRsZS5zdGF0ZS5waGFzZSA9IHNuYXAucGhhc2U7XG4gICAgaGFuZGxlLnN0YXRlLnNjb3JlID0gc25hcC5zY29yZTtcbiAgICBoYW5kbGUuc3RhdGUuY2FzZUluZGV4ID0gc25hcC5jYXNlSW5kZXg7XG4gICAgaGFuZGxlLnN0YXRlLmlzU2VhbGVkID0gc25hcC5pc1NlYWxlZDtcbiAgICBoYW5kbGUuc3RhdGUucHJvZ3Jlc3MgPSBzbmFwLnByb2dyZXNzO1xuICB9O1xuICBzeW5jSGFuZGxlU3RhdGUoKTtcbiAgZW5naW5lLm9uKCdjaGFuZ2UnLCBzeW5jSGFuZGxlU3RhdGUpO1xuXG4gIHdpbmRvdy5nYW1lID0gaGFuZGxlO1xufVxuXG52b2lkIGJvb3QoKTtcbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgUGxhdGZvcm0gc3RvcmFnZSwgYXV0by1zYXZlLCBhbmQgdG91Y2gtZ2FtZXBhZCBoZWxwZXJzIGZvclxuICogUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogV3JhcHMgYHdpbmRvdy5waWxsb3dmb3J0Py5zdG9yYWdlYCAod2l0aCBhIHNhZmUgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2sgZm9yXG4gKiBsb2NhbCBwbGF5dGVzdHMgYW5kIHN0YW5kYWxvbmUgcHJldmlld3MpIGFuZCBgd2luZG93LnBpbGxvd2ZvcnQ/LmdhbWVwYWRgXG4gKiBzbyBnYW1lcyBkbyBub3QgbmVlZCB0byByZS1pbXBsZW1lbnQgcGVyc2lzdGVuY2UgcGx1bWJpbmcgb3IgcmVhZCBTREsgYC5kLnRzYFxuICogZmlsZXMgb24gZXZlcnkgYnVpbGQuXG4gKi9cblxuLyoqIEEgdG91Y2gtZ2FtZXBhZCBidXR0b24gc3BlYyBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IHR5cGUgR2FtZXBhZEJ1dHRvbiA9IHRydWUgfCBzdHJpbmcgfCB7bGFiZWw6IHN0cmluZzsga2V5OiBzdHJpbmd9O1xuXG4vKiogVG91Y2gtZ2FtZXBhZCBjb250cm9sIGxheW91dCBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBHYW1lcGFkQ29udHJvbHMge1xuICBkcGFkPzogdHJ1ZSB8ICdhcnJvd3MnIHwgJ3dhc2QnO1xuICBhPzogR2FtZXBhZEJ1dHRvbjtcbiAgYj86IEdhbWVwYWRCdXR0b247XG4gIHg/OiBHYW1lcGFkQnV0dG9uO1xuICB5PzogR2FtZXBhZEJ1dHRvbjtcbiAgbG9vaz86IChkeDogbnVtYmVyLCBkeTogbnVtYmVyKSA9PiB2b2lkO1xuICB6b29tPzogdHJ1ZTtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHJlZ2lzdGVyQXV0b1NhdmUoKSwgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvc3RvcmFnZS5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXV0b1NhdmVPcHRpb25zIHtcbiAgLyoqIFBlcmlvZGljIHNhdmUgaW50ZXJ2YWwgaW4gbXMgKGRlZmF1bHQgMTAwMDAsIG1pbiAxMDAwOyAwIGRpc2FibGVzKS4gKi9cbiAgaW50ZXJ2YWxNcz86IG51bWJlcjtcbiAgLyoqIFdoZW4gc2V0LCBwZXJzaXN0cyB0aGUgY2FsbGJhY2sncyByZXR1cm4gdmFsdWUgdW5kZXIgdGhpcyBzaW5nbGUga2V5LiAqL1xuICBrZXk/OiBzdHJpbmc7XG59XG5cbi8qKiBDYWxsYmFjayBwYXNzZWQgdG8gcmVnaXN0ZXJBdXRvU2F2ZSgpLiAqL1xuZXhwb3J0IHR5cGUgQXV0b1NhdmVDYWxsYmFjayA9IChcbiAgcmVhc29uOiBzdHJpbmcsXG4pID0+XG4gIHwgUmVjb3JkPHN0cmluZywgdW5rbm93bj5cbiAgfCB1bmtub3duXG4gIHwgdm9pZFxuICB8IFByb21pc2U8UmVjb3JkPHN0cmluZywgdW5rbm93bj4gfCB1bmtub3duIHwgdm9pZD47XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0U3RvcmFnZSB7XG4gIGdldDxUID0gdW5rbm93bj4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZT86IFQpOiBQcm9taXNlPFQgfCBudWxsPjtcbiAgc2V0PFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD47XG4gIGRlbGV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD47XG4gIG9uQXV0b1NhdmUoY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssIG9wdGlvbnM/OiBBdXRvU2F2ZU9wdGlvbnMpOiAoKSA9PiB2b2lkO1xufVxuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydEdsb2JhbCB7XG4gIHN0b3JhZ2U/OiBQaWxsb3dmb3J0U3RvcmFnZTtcbiAgZ2FtZXBhZD86IHtcbiAgICBzZXRDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQ7XG4gIH07XG59XG5cbi8qKlxuICogTWF4IHRpbWUgKG1zKSB0byB3YWl0IGZvciB0aGUgcGFyZW50LWZyYW1lIHN0b3JhZ2UgYnJpZGdlIGJlZm9yZSBmYWxsaW5nIGJhY2tcbiAqIHRvIGBsb2NhbFN0b3JhZ2VgLiBQcmV2ZW50cyAxNXMgZnJlZXplcyB3aGVuIGEgZ2FtZSBpcyBlbWJlZGRlZCBpbiBhbiBpZnJhbWVcbiAqIHdpdGhvdXQgUGlsbG93Zm9ydCdzIHN0b3JhZ2UgaG9zdCAoZS5nLiBaaXBsaW5lIFN4UyBvciBDcm93ZFBpeCkuXG4gKi9cbmNvbnN0IEhPU1RfU1RPUkFHRV9USU1FT1VUX01TID0gMjAwMDtcblxuLyoqIFN0b3JhZ2UgaW5zdGFuY2VzIHRoYXQgdGltZWQgb3V0IHdpdGggbm8gaG9zdCByZXNwb25kZXIgKGNpcmN1aXQgYnJlYWtlcikuICovXG5jb25zdCB0aW1lZE91dFN0b3JhZ2VzID0gbmV3IFdlYWtTZXQ8UGlsbG93Zm9ydFN0b3JhZ2U+KCk7XG5cbmZ1bmN0aW9uIGdldFBpbGxvd2ZvcnQoKTogUGlsbG93Zm9ydEdsb2JhbCB8IHVuZGVmaW5lZCB7XG4gIHJldHVybiAoZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9KS5waWxsb3dmb3J0O1xufVxuXG5mdW5jdGlvbiBjYWxsSG9zdFN0b3JhZ2U8VD4oXG4gIHN0b3JhZ2U6IFBpbGxvd2ZvcnRTdG9yYWdlLFxuICBmbjogKCkgPT4gUHJvbWlzZTxUPixcbik6IFByb21pc2U8VD4ge1xuICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gUHJvbWlzZS5yZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICB9XG4gIHJldHVybiBuZXcgUHJvbWlzZTxUPigocmVzb2x2ZSwgcmVqZWN0KSA9PiB7XG4gICAgbGV0IHNldHRsZWQgPSBmYWxzZTtcbiAgICBjb25zdCB0aW1lciA9IHNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgaWYgKHNldHRsZWQpIHJldHVybjtcbiAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgdGltZWRPdXRTdG9yYWdlcy5hZGQoc3RvcmFnZSk7XG4gICAgICBjb25zb2xlLndhcm4oXG4gICAgICAgICdbd2ViLWtpdF0gaG9zdCBzdG9yYWdlIHRpbWVkIG91dDsgZmFsbGluZyBiYWNrIHRvIGxvY2FsU3RvcmFnZSBmb3IgdGhpcyBzZXNzaW9uLicsXG4gICAgICApO1xuICAgICAgcmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgICB9LCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyk7XG5cbiAgICBQcm9taXNlLnJlc29sdmUoKVxuICAgICAgLnRoZW4oZm4pXG4gICAgICAudGhlbihcbiAgICAgICAgKHZhbHVlKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVzb2x2ZSh2YWx1ZSk7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgICAoZXJyKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVqZWN0KGVycik7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgKTtcbiAgfSk7XG59XG5cbmZ1bmN0aW9uIHJlYWRMb2NhbFN0b3JhZ2U8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFQge1xuICB0cnkge1xuICAgIGNvbnN0IHJhdyA9IGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5nZXRJdGVtKGtleSk7XG4gICAgaWYgKHJhdyA9PT0gbnVsbCB8fCByYXcgPT09IHVuZGVmaW5lZCkgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgICByZXR1cm4gSlNPTi5wYXJzZShyYXcpIGFzIFQ7XG4gIH0gY2F0Y2gge1xuICAgIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gIH1cbn1cblxuZnVuY3Rpb24gd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5OiBzdHJpbmcsIHZhbHVlOiB1bmtub3duKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgaWYgKHZhbHVlID09PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGNvbnN0IHNlcmlhbGl6ZWQgPSBKU09OLnN0cmluZ2lmeSh2YWx1ZSk7XG4gICAgaWYgKHNlcmlhbGl6ZWQgIT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnNldEl0ZW0oa2V5LCBzZXJpYWxpemVkKTtcbiAgICB9XG4gIH0gY2F0Y2gge1xuICAgIC8vIE9wYXF1ZSBibG9iOiBpZnJhbWVzIGFuZCBxdW90YSBlcnJvcnMgdGhyb3c7IGlnbm9yZSBzYWZlbHkuXG4gIH1cbn1cblxuLyoqXG4gKiBSZWFkcyBwZXJzaXN0ZWQgSlNPTiBmb3IgYGtleWAsIGZhbGxpbmcgYmFjayB0byBgbG9jYWxTdG9yYWdlYCBhbmQgdGhlblxuICogYGRlZmF1bHRWYWx1ZWAgd2hlbiBtaXNzaW5nIG9yIHVucmVhZGFibGUuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBsb2FkU3RhdGU8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZ2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IHZhbHVlID0gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+XG4gICAgICAgIHN0b3JhZ2UuZ2V0PFQ+KGtleSwgZGVmYXVsdFZhbHVlKSxcbiAgICAgICk7XG4gICAgICByZXR1cm4gdmFsdWUgPT09IG51bGwgfHwgdmFsdWUgPT09IHVuZGVmaW5lZCA/IGRlZmF1bHRWYWx1ZSA6IHZhbHVlO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgcmV0dXJuIHJlYWRMb2NhbFN0b3JhZ2Uoa2V5LCBkZWZhdWx0VmFsdWUpO1xufVxuXG4vKipcbiAqIFBlcnNpc3RzIEpTT04tc2VyaWFsaXphYmxlIGB2YWx1ZWAgdW5kZXIgYGtleWAgdmlhIHBsYXRmb3JtIHN0b3JhZ2UsIGZhbGxpbmdcbiAqIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAuIE5ldmVyIHRocm93cyBvbiBzdG9yYWdlIHVuYXZhaWxhYmlsaXR5LlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gc2F2ZVN0YXRlPFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uc2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIHJldHVybiBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5zZXQoa2V5LCB2YWx1ZSkpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5LCB2YWx1ZSk7XG4gIHJldHVybiB2YWx1ZTtcbn1cblxuLyoqIERlbGV0ZXMgYGtleWAgZnJvbSBwbGF0Zm9ybSBzdG9yYWdlIChvciBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjaykuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gZGVsZXRlU3RhdGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmRlbGV0ZSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5kZWxldGUoa2V5KSk7XG4gICAgICByZXR1cm47XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB0cnkge1xuICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpbiBvcGFxdWUgaWZyYW1lcy5cbiAgfVxufVxuXG5mdW5jdGlvbiBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiB2b2lkIHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIHdyaXRlTG9jYWxTdG9yYWdlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBmb3IgKGNvbnN0IFtrLCB2XSBvZiBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KSkge1xuICAgICAgaWYgKHYgIT09IHVuZGVmaW5lZCkgd3JpdGVMb2NhbFN0b3JhZ2Uoaywgdik7XG4gICAgfVxuICB9XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogUHJvbWlzZTx2b2lkPiB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICBhd2FpdCBzYXZlU3RhdGUob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPilcbiAgICAgICAgLmZpbHRlcigoWywgdl0pID0+IHYgIT09IHVuZGVmaW5lZClcbiAgICAgICAgLm1hcCgoW2ssIHZdKSA9PiBzYXZlU3RhdGUoaywgdikpLFxuICAgICk7XG4gIH1cbn1cblxuLyoqXG4gKiBSZWdpc3RlcnMgYW4gYXV0by1zYXZlIGNhbGxiYWNrIHVzaW5nIGBwaWxsb3dmb3J0LnN0b3JhZ2Uub25BdXRvU2F2ZWAgd2hlblxuICogYXZhaWxhYmxlLCBvciBmYWxscyBiYWNrIHRvIGB2aXNpYmlsaXR5Y2hhbmdlYCwgYHBhZ2VoaWRlYCwgYW5kIGEgcGVyaW9kaWNcbiAqIHRpbWVyIHdyaXRpbmcgdGhyb3VnaCBgc2F2ZVN0YXRlYC4gUmV0dXJucyBgdW5zdWJzY3JpYmUoKWAuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiByZWdpc3RlckF1dG9TYXZlKFxuICBjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjayxcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zID0ge30sXG4pOiAoKSA9PiB2b2lkIHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/Lm9uQXV0b1NhdmUgJiYgIXRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIHN0b3JhZ2Uub25BdXRvU2F2ZShhc3luYyAocmVhc29uKSA9PiB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgICAgIHJldHVybiB1bmRlZmluZWQ7XG4gICAgICB9XG4gICAgICAvLyBNaXJyb3IgdG8gbG9jYWxTdG9yYWdlIChjYXVnaHQgbm8tb3AgaW4gcmVhbCBQaWxsb3dmb3J0IGdhbWUgaWZyYW1lcylcbiAgICAgIC8vIHNvIGhvc3RsZXNzIGlmcmFtZXMgc3RpbGwgcGVyc2lzdCBpZiBubyBlYXJsaWVyIHJlYWQgdGltZWQgb3V0LCB3aGlsZVxuICAgICAgLy8gcmV0dXJuaW5nIGBkYXRhYCBwcmVzZXJ2ZXMgc3RvcmFnZS5qcydzIHNldEJhdGNoICsgZmx1c2hJbW1lZGlhdGUuXG4gICAgICBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKGRhdGEsIG9wdGlvbnMpO1xuICAgICAgcmV0dXJuIGRhdGE7XG4gICAgfSwgb3B0aW9ucyk7XG4gIH1cblxuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgY29uc3QgcnVuID0gYXN5bmMgKHJlYXNvbjogc3RyaW5nKSA9PiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgIH0gY2F0Y2ggKGVycm9yKSB7XG4gICAgICBjb25zb2xlLmVycm9yKCdbd2ViLWtpdF0gYXV0by1zYXZlOicsIGVycm9yKTtcbiAgICB9XG4gIH07XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IGxpc3RlbmVyT3B0cyA9IHtzaWduYWw6IGFib3J0LnNpZ25hbH07XG4gIGNvbnN0IGRvYyA9IChnbG9iYWxUaGlzIGFzIHtkb2N1bWVudD86IERvY3VtZW50fSkuZG9jdW1lbnQ7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGRvYz8uYWRkRXZlbnRMaXN0ZW5lcihcbiAgICAndmlzaWJpbGl0eWNoYW5nZScsXG4gICAgKCkgPT4ge1xuICAgICAgaWYgKGRvYz8udmlzaWJpbGl0eVN0YXRlID09PSAnaGlkZGVuJykgdm9pZCBydW4oJ3Zpc2liaWxpdHljaGFuZ2UnKTtcbiAgICB9LFxuICAgIGxpc3RlbmVyT3B0cyxcbiAgKTtcbiAgd2luPy5hZGRFdmVudExpc3RlbmVyKCdwYWdlaGlkZScsICgpID0+IHZvaWQgcnVuKCdwYWdlaGlkZScpLCBsaXN0ZW5lck9wdHMpO1xuXG4gIGNvbnN0IHJhd0ludGVydmFsID0gb3B0aW9ucy5pbnRlcnZhbE1zID8/IDEwMDAwO1xuICBsZXQgdGltZXI6IFJldHVyblR5cGU8dHlwZW9mIHNldEludGVydmFsPiB8IG51bGwgPSBudWxsO1xuICBpZiAoTnVtYmVyLmlzRmluaXRlKHJhd0ludGVydmFsKSAmJiByYXdJbnRlcnZhbCA+IDApIHtcbiAgICBjb25zdCBjbGFtcGVkTXMgPSBNYXRoLm1heCgxMDAwLCByYXdJbnRlcnZhbCk7XG4gICAgdGltZXIgPSBzZXRJbnRlcnZhbCgoKSA9PiB2b2lkIHJ1bignaW50ZXJ2YWwnKSwgY2xhbXBlZE1zKTtcbiAgfVxuXG4gIHJldHVybiAoKSA9PiB7XG4gICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgIGFib3J0LmFib3J0KCk7XG4gICAgaWYgKHRpbWVyICE9PSBudWxsKSBjbGVhckludGVydmFsKHRpbWVyKTtcbiAgfTtcbn1cblxuLyoqXG4gKiBTaG93cyBvciB1cGRhdGVzIHRvdWNoIGNvbnRyb2xzIG9uIHBob25lcywgb3IgaGlkZXMgdGhlbSB3aGVuIGBudWxsYC5cbiAqIFNhZmUgbm8tb3Agd2hlbiB0aGUgdG91Y2gtZ2FtZXBhZCBzY3JpcHQgaXMgbm90IGxvYWRlZC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHNldFRvdWNoQ29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICAoXG4gICAgICBnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH1cbiAgICApLnBpbGxvd2ZvcnQ/LmdhbWVwYWQ/LnNldENvbnRyb2xzKGNvbnRyb2xzKTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGlmIHRvdWNoLWdhbWVwYWQgaG9zdCBzY3JpcHQgaXMgdW5hdmFpbGFibGUuXG4gIH1cbn1cbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgRW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBwbHVtYmluZyBmb3IgUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogSGFuZGxlcyBmaXJzdC1nZXN0dXJlIEF1ZGlvQ29udGV4dCB1bmxvY2ssIGlmcmFtZS1zYWZlIGBmZXRjaChzdHJpbmcpYCBhdWRpb1xuICogbG9hZGluZywgbG9vcGluZyBCR00gd2l0aCBjcm9zc2ZhZGUvc3RvcCwgcmF0ZS1saW1pdGVkIG9uZS1zaG90IFNGWCwgdm9sdW1lXG4gKiBidXNlcywgYW5kIG9wdGlvbmFsIG11dGUgcGVyc2lzdGVuY2UuIENvbnRhaW5zIG5vIHByZXNldCBzb3VuZHM7IGV4cG9zZXNcbiAqIGBjb250ZXh0YCBhbmQgYHNmeEdhaW5gL2BiZ21HYWluYCBzbyBnYW1lcyB3aXRoIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzIGNhblxuICogY29ubmVjdCBpbnRvIHRoZSBzYW1lIHVubG9ja2VkLCBtdXRlLWF3YXJlIGJ1cy5cbiAqL1xuXG5pbXBvcnQge2xvYWRTdGF0ZSwgc2F2ZVN0YXRlfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcblxuLyoqIE9wdGlvbnMgZm9yIGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvT3B0aW9ucyB7XG4gIC8qKiBJbml0aWFsIEJHTSBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC41LiAqL1xuICBiZ21Wb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIFNGWCBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC44LiAqL1xuICBzZnhWb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIG11dGUgc3RhdGUgKG92ZXJyaWRkZW4gaWYgYG11dGVTdG9yYWdlS2V5YCBoYXMgYSBzYXZlZCB2YWx1ZSkuICovXG4gIG11dGVkPzogYm9vbGVhbjtcbiAgLyoqIFdoZW4gc2V0LCBsb2FkcyBhbmQgcGVyc2lzdHMgdGhlIG11dGUgYm9vbGVhbiB1bmRlciB0aGlzIHN0b3JhZ2Uga2V5LiAqL1xuICBtdXRlU3RvcmFnZUtleT86IHN0cmluZztcbiAgLyoqIERlZmF1bHQgbWluaW11bSBtcyBiZXR3ZWVuIGlkZW50aWNhbCBTRlggcGxheXMuIERlZmF1bHQgNDAuICovXG4gIGRlZmF1bHRTZnhNaW5HYXBNcz86IG51bWJlcjtcbiAgLyoqIFRlc3QgaG9vayBmb3Igc3VwcGx5aW5nIGEgZmFrZSBBdWRpb0NvbnRleHQuICovXG4gIGNyZWF0ZUNvbnRleHQ/OiAoKSA9PiBBdWRpb0NvbnRleHQ7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHRoZSBtb25vdG9uaWMgY2xvY2sgKG1zKS4gRGVmYXVsdHMgdG8gYHBlcmZvcm1hbmNlLm5vd2AuICovXG4gIG5vdz86ICgpID0+IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlCZ20oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQmdtUGxheU9wdGlvbnMge1xuICBsb29wPzogYm9vbGVhbjtcbiAgLyoqIFBlci10cmFjayBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIE9wdGlvbmFsIGZhZGUtaW4vb3V0IGR1cmF0aW9uIGluIG1zLiBEZWZhdWx0IDAuICovXG4gIGZhZGVNcz86IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlTZngoKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgU2Z4UGxheU9wdGlvbnMge1xuICAvKiogUGVyLXBsYXkgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBCYXNlIHBsYXliYWNrIHJhdGUuIERlZmF1bHQgMS4gKi9cbiAgcmF0ZT86IG51bWJlcjtcbiAgLyoqIFJhbmRvbSBcdTAwQjEgcGxheWJhY2sgcmF0ZSBzcHJlYWQgKGUuZy4gMC4wOCBcdTIxOTIgW3JhdGUtMC4wOCwgcmF0ZSswLjA4XSkuICovXG4gIGppdHRlcj86IG51bWJlcjtcbiAgLyoqIE1pbmltdW0gbXMgYmV0d2VlbiBwbGF5cyBvZiB0aGUgc2FtZSBrZXkuIERlZmF1bHRzIHRvIGBkZWZhdWx0U2Z4TWluR2FwTXNgLiAqL1xuICBtaW5HYXBNcz86IG51bWJlcjtcbn1cblxuLyoqIEhhbmRsZSByZXR1cm5lZCBieSBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb01hbmFnZXIge1xuICAvKiogVW5sb2NrZWQgQXVkaW9Db250ZXh0IChudWxsIGJlZm9yZSBmaXJzdCB1bmxvY2sgb3Igd2hlbiB1bnN1cHBvcnRlZCkuICovXG4gIHJlYWRvbmx5IGNvbnRleHQ6IEF1ZGlvQ29udGV4dCB8IG51bGw7XG4gIC8qKiBCR00gZ2FpbiBidXMgZm9yIGN1c3RvbSByb3V0aW5nLiAqL1xuICByZWFkb25seSBiZ21HYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBTRlggZ2FpbiBidXMgZm9yIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzLiAqL1xuICByZWFkb25seSBzZnhHYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBMYXppbHkgY3JlYXRlcyBhbmQgcmVzdW1lcyB0aGUgQXVkaW9Db250ZXh0OyBzYWZlIHRvIGNhbGwgcmVwZWF0ZWRseS4gKi9cbiAgdW5sb2NrKCk6IFByb21pc2U8dm9pZD47XG4gIC8qKiBQcmVsb2FkcyBuYW1lZCBhdWRpbyBVUkxzIGluIHBhcmFsbGVsOyBuZXZlciByZWplY3RzIG9uIG1pc3NpbmcgZmlsZXMuICovXG4gIGxvYWQoXG4gICAgdHJhY2tzOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmcgfCBVUkw+LFxuICApOiBQcm9taXNlPHtsb2FkZWQ6IHN0cmluZ1tdOyBmYWlsZWQ6IHN0cmluZ1tdfT47XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGxvb3BpbmcgQkdNLiAqL1xuICBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBCZ21QbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhY3RpdmUgQkdNICh3aXRoIG9wdGlvbmFsIGZhZGUtb3V0IGluIG1zKS4gKi9cbiAgc3RvcEJnbShmYWRlTXM/OiBudW1iZXIpOiB2b2lkO1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBhIG9uZS1zaG90IFNGWC4gKi9cbiAgcGxheVNmeChrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogU2Z4UGxheU9wdGlvbnMpOiB2b2lkO1xuICBzZXRNdXRlZChtdXRlZDogYm9vbGVhbik6IHZvaWQ7XG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbjtcbiAgaXNNdXRlZCgpOiBib29sZWFuO1xuICBzZXRCZ21Wb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICBzZXRTZnhWb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICAvKiogU3RvcHMgYXVkaW8sIHJlbW92ZXMgZ2VzdHVyZSBsaXN0ZW5lcnMsIGFuZCBjbG9zZXMgdGhlIEF1ZGlvQ29udGV4dC4gKi9cbiAgZGlzcG9zZSgpOiB2b2lkO1xufVxuXG5mdW5jdGlvbiBjbGFtcDAxKHY6IG51bWJlcik6IG51bWJlciB7XG4gIHJldHVybiBOdW1iZXIuaXNGaW5pdGUodikgPyBNYXRoLm1pbigxLCBNYXRoLm1heCgwLCB2KSkgOiAwO1xufVxuXG5hc3luYyBmdW5jdGlvbiByZWFkU2F2ZWRNdXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTxib29sZWFuIHwgbnVsbD4ge1xuICBjb25zdCB2YWwgPSBhd2FpdCBsb2FkU3RhdGU8Ym9vbGVhbiB8IG51bGw+KGtleSwgbnVsbCk7XG4gIHJldHVybiB0eXBlb2YgdmFsID09PSAnYm9vbGVhbicgPyB2YWwgOiBudWxsO1xufVxuXG5mdW5jdGlvbiB3cml0ZVNhdmVkTXV0ZShrZXk6IHN0cmluZywgbXV0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgdm9pZCBzYXZlU3RhdGUoa2V5LCBtdXRlZCk7XG59XG5cbi8qKiBDcmVhdGVzIGFuIGVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gbWFuYWdlciB3aXRoIGF1dG9tYXRpYyBnZXN0dXJlIHVubG9jay4gKi9cbmV4cG9ydCBmdW5jdGlvbiBjcmVhdGVBdWRpbyhvcHRpb25zOiBBdWRpb09wdGlvbnMgPSB7fSk6IEF1ZGlvTWFuYWdlciB7XG4gIGxldCBiZ21Wb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuYmdtVm9sdW1lID8/IDAuNSk7XG4gIGxldCBzZnhWb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuc2Z4Vm9sdW1lID8/IDAuOCk7XG4gIGxldCBtdXRlZCA9IEJvb2xlYW4ob3B0aW9ucy5tdXRlZCA/PyBmYWxzZSk7XG4gIGNvbnN0IG11dGVTdG9yYWdlS2V5ID0gb3B0aW9ucy5tdXRlU3RvcmFnZUtleTtcbiAgY29uc3QgZGVmYXVsdFNmeE1pbkdhcE1zID0gTWF0aC5tYXgoMCwgb3B0aW9ucy5kZWZhdWx0U2Z4TWluR2FwTXMgPz8gNDApO1xuICBjb25zdCBub3cgPSBvcHRpb25zLm5vdyA/PyAoKCkgPT4gcGVyZm9ybWFuY2Uubm93KCkpO1xuXG4gIGxldCBjdHg6IEF1ZGlvQ29udGV4dCB8IG51bGwgPSBudWxsO1xuICBsZXQgbWFzdGVyR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBzZnhHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgbGV0IG11dGVFeHBsaWNpdGx5U2V0ID0gZmFsc2U7XG5cbiAgY29uc3QgcmF3Qnl0ZXMgPSBuZXcgTWFwPHN0cmluZywgQXJyYXlCdWZmZXI+KCk7XG4gIGNvbnN0IGRlY29kZWQgPSBuZXcgTWFwPHN0cmluZywgQXVkaW9CdWZmZXI+KCk7XG4gIGNvbnN0IHBlbmRpbmdMb2FkcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPHZvaWQ+PigpO1xuICBjb25zdCByZWdpc3RlcmVkS2V5cyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICBjb25zdCBwZW5kaW5nRGVjb2RlcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4+KCk7XG4gIGNvbnN0IGxhc3RTZnhBdCA9IG5ldyBNYXA8c3RyaW5nLCBudW1iZXI+KCk7XG5cbiAgbGV0IGN1cnJlbnRCZ206IHtcbiAgICBrZXk6IHN0cmluZztcbiAgICBzb3VyY2U6IEF1ZGlvQnVmZmVyU291cmNlTm9kZTtcbiAgICBnYWluOiBHYWluTm9kZTtcbiAgfSB8IG51bGwgPSBudWxsO1xuICBsZXQgcGVuZGluZ0JnbToge2tleTogc3RyaW5nOyBvcHRzOiBCZ21QbGF5T3B0aW9uc30gfCBudWxsID0gbnVsbDtcbiAgbGV0IGxvYWRpbmdCZ21LZXk6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2VuZXJhdGlvbiA9IDA7XG5cbiAgaWYgKG11dGVTdG9yYWdlS2V5KSB7XG4gICAgdm9pZCByZWFkU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5KS50aGVuKChzYXZlZCkgPT4ge1xuICAgICAgaWYgKCFkaXNwb3NlZCAmJiAhbXV0ZUV4cGxpY2l0bHlTZXQgJiYgc2F2ZWQgIT09IG51bGwpIHtcbiAgICAgICAgbXV0ZWQgPSBzYXZlZDtcbiAgICAgICAgc3luY0dhaW5zKCk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBzeW5jR2FpbnMoKTogdm9pZCB7XG4gICAgaWYgKG1hc3RlckdhaW4pIG1hc3RlckdhaW4uZ2Fpbi52YWx1ZSA9IG11dGVkID8gMCA6IDE7XG4gICAgaWYgKGJnbUdhaW4pIGJnbUdhaW4uZ2Fpbi52YWx1ZSA9IGJnbVZvbHVtZTtcbiAgICBpZiAoc2Z4R2Fpbikgc2Z4R2Fpbi5nYWluLnZhbHVlID0gc2Z4Vm9sdW1lO1xuICB9XG5cbiAgZnVuY3Rpb24gZW5zdXJlQ29udGV4dCgpOiBBdWRpb0NvbnRleHQgfCBudWxsIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGlmIChjdHgpIHJldHVybiBjdHg7XG4gICAgY29uc3QgY3RvciA9XG4gICAgICBvcHRpb25zLmNyZWF0ZUNvbnRleHQgPz9cbiAgICAgICgoKSA9PiB7XG4gICAgICAgIGNvbnN0IEF1ZGlvQ3R4ID1cbiAgICAgICAgICBnbG9iYWxUaGlzLkF1ZGlvQ29udGV4dCA/P1xuICAgICAgICAgIChnbG9iYWxUaGlzIGFzIHt3ZWJraXRBdWRpb0NvbnRleHQ/OiB0eXBlb2YgQXVkaW9Db250ZXh0fSlcbiAgICAgICAgICAgIC53ZWJraXRBdWRpb0NvbnRleHQ7XG4gICAgICAgIGlmICghQXVkaW9DdHgpIHRocm93IG5ldyBFcnJvcignQXVkaW9Db250ZXh0IHVuYXZhaWxhYmxlJyk7XG4gICAgICAgIHJldHVybiBuZXcgQXVkaW9DdHgoKTtcbiAgICAgIH0pO1xuICAgIHRyeSB7XG4gICAgICBjdHggPSBjdG9yKCk7XG4gICAgICBtYXN0ZXJHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgc2Z4R2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBzZnhHYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBtYXN0ZXJHYWluLmNvbm5lY3QoY3R4LmRlc3RpbmF0aW9uKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9IGNhdGNoIHtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiBmZXRjaEJ5dGVzKHVybDogc3RyaW5nIHwgVVJMKTogUHJvbWlzZTxBcnJheUJ1ZmZlciB8IG51bGw+IHtcbiAgICB0cnkge1xuICAgICAgLy8gUGxhaW4gc3RyaW5nIGZldGNoKCkgd29ya3MgaW5zaWRlIHRoZSBibG9iOiBwcmV2aWV3IGlmcmFtZSBicmlkZ2UuXG4gICAgICBjb25zdCByZXMgPSBhd2FpdCBmZXRjaChTdHJpbmcodXJsKSk7XG4gICAgICBpZiAoIXJlcy5vaykgcmV0dXJuIG51bGw7XG4gICAgICByZXR1cm4gYXdhaXQgcmVzLmFycmF5QnVmZmVyKCk7XG4gICAgfSBjYXRjaCB7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiByZXNvbHZlQnVmZmVyKGtleU9yVXJsOiBzdHJpbmcpOiBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgY29uc3QgY2FjaGVkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChjYWNoZWQpIHJldHVybiBjYWNoZWQ7XG4gICAgY29uc3QgaW5mbGlnaHQgPSBwZW5kaW5nRGVjb2Rlcy5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChpbmZsaWdodCkgcmV0dXJuIGluZmxpZ2h0O1xuXG4gICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICB0cnkge1xuICAgICAgICBjb25zdCBwZW5kaW5nTG9hZCA9IHBlbmRpbmdMb2Fkcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAocGVuZGluZ0xvYWQpIHtcbiAgICAgICAgICBhd2FpdCBwZW5kaW5nTG9hZDtcbiAgICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGFmdGVyTG9hZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoYWZ0ZXJMb2FkKSByZXR1cm4gYWZ0ZXJMb2FkO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm4gbnVsbDtcbiAgICAgICAgbGV0IGJ5dGVzID0gcmF3Qnl0ZXMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKCFieXRlcykge1xuICAgICAgICAgIGlmIChyZWdpc3RlcmVkS2V5cy5oYXMoa2V5T3JVcmwpKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBmZXRjaGVkID0gYXdhaXQgZmV0Y2hCeXRlcyhrZXlPclVybCk7XG4gICAgICAgICAgaWYgKCFmZXRjaGVkIHx8IGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBieXRlcyA9IGZldGNoZWQ7XG4gICAgICAgIH1cbiAgICAgICAgLy8gU2xpY2Ugc28gZGVjb2RlQXVkaW9EYXRhIGRldGFjaGluZyB0aGUgYnVmZmVyIGRvZXMgbm90IGNvcnJ1cHQgY2FjaGUuXG4gICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGF1ZGlvQ3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIGRlY29kZWQuc2V0KGtleU9yVXJsLCBidWYpO1xuICAgICAgICByZXR1cm4gYnVmO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIHJldHVybiBudWxsO1xuICAgICAgfSBmaW5hbGx5IHtcbiAgICAgICAgcGVuZGluZ0RlY29kZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgIH1cbiAgICB9KSgpO1xuICAgIHBlbmRpbmdEZWNvZGVzLnNldChrZXlPclVybCwgdGFzayk7XG4gICAgcmV0dXJuIHRhc2s7XG4gIH1cblxuICBmdW5jdGlvbiBzdG9wQmdtKGZhZGVNcyA9IDApOiB2b2lkIHtcbiAgICBiZ21HZW5lcmF0aW9uKys7XG4gICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgaWYgKCFjdXJyZW50QmdtKSByZXR1cm47XG4gICAgY29uc3QgYWN0aXZlID0gY3VycmVudEJnbTtcbiAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICB0cnkge1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgY3R4ICYmIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5jYW5jZWxTY2hlZHVsZWRWYWx1ZXM/Lih0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKGFjdGl2ZS5nYWluLmdhaW4udmFsdWUsIHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCgpO1xuICAgICAgfVxuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gU291cmNlIG1heSBhbHJlYWR5IGhhdmUgZW5kZWQuXG4gICAgfVxuICB9XG5cbiAgZnVuY3Rpb24gc3RhcnRCZ21Ob3coa2V5OiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zLCBnZW46IG51bWJlcik6IHZvaWQge1xuICAgIGxvYWRpbmdCZ21LZXkgPSBrZXk7XG4gICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleSkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICBpZiAoZ2VuID09PSBiZ21HZW5lcmF0aW9uICYmIGxvYWRpbmdCZ21LZXkgPT09IGtleSkge1xuICAgICAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICAgIH1cbiAgICAgIGlmIChkaXNwb3NlZCB8fCBnZW4gIT09IGJnbUdlbmVyYXRpb24gfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFiZ21HYWluKSB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmIChjdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICAgIHBlbmRpbmdCZ20gPSB7a2V5LCBvcHRzfTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBjb25zdCB0YXJnZXRWb2wgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgIHNvdXJjZS5sb29wID0gb3B0cy5sb29wID8/IHRydWU7XG4gICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChiZ21HYWluKTtcbiAgICAgIGNvbnN0IGZhZGVNcyA9IE1hdGgubWF4KDAsIG9wdHMuZmFkZU1zID8/IDApO1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKDAsIHQpO1xuICAgICAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUodGFyZ2V0Vm9sLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSB0YXJnZXRWb2w7XG4gICAgICB9XG4gICAgICBzb3VyY2Uub25lbmRlZCA9ICgpID0+IHtcbiAgICAgICAgaWYgKGN1cnJlbnRCZ20/LnNvdXJjZSA9PT0gc291cmNlKSB7XG4gICAgICAgICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgICAgIH1cbiAgICAgIH07XG4gICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIGN1cnJlbnRCZ20gPSB7a2V5LCBzb3VyY2UsIGdhaW59O1xuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucyA9IHt9KTogdm9pZCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgaWYgKGN1cnJlbnRCZ20/LmtleSA9PT0ga2V5T3JVcmwgfHwgbG9hZGluZ0JnbUtleSA9PT0ga2V5T3JVcmwpIHJldHVybjtcbiAgICBzdG9wQmdtKG9wdHMuZmFkZU1zID8/IDApO1xuICAgIGNvbnN0IGdlbiA9ICsrYmdtR2VuZXJhdGlvbjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgcGVuZGluZ0JnbSA9IHtrZXk6IGtleU9yVXJsLCBvcHRzfTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgc3RhcnRCZ21Ob3coa2V5T3JVcmwsIG9wdHMsIGdlbik7XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiB1bmxvY2soKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuO1xuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGF3YWl0IGF1ZGlvQ3R4LnJlc3VtZSgpO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAncnVubmluZycpIHtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBpZiAocGVuZGluZ0JnbSAmJiAhZGlzcG9zZWQpIHtcbiAgICAgICAgY29uc3Qge2tleSwgb3B0c30gPSBwZW5kaW5nQmdtO1xuICAgICAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICAgICAgc3RhcnRCZ21Ob3coa2V5LCBvcHRzLCBiZ21HZW5lcmF0aW9uKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgaWYgKHdpbj8uYWRkRXZlbnRMaXN0ZW5lcikge1xuICAgIGNvbnN0IG9uR2VzdHVyZSA9ICgpID0+IHtcbiAgICAgIHZvaWQgdW5sb2NrKCk7XG4gICAgfTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgfVxuXG4gIHJldHVybiB7XG4gICAgZ2V0IGNvbnRleHQoKSB7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0sXG4gICAgZ2V0IGJnbUdhaW4oKSB7XG4gICAgICByZXR1cm4gYmdtR2FpbjtcbiAgICB9LFxuICAgIGdldCBzZnhHYWluKCkge1xuICAgICAgcmV0dXJuIHNmeEdhaW47XG4gICAgfSxcbiAgICB1bmxvY2ssXG4gICAgYXN5bmMgbG9hZCh0cmFja3MpIHtcbiAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIHtsb2FkZWQ6IFtdLCBmYWlsZWQ6IE9iamVjdC5rZXlzKHRyYWNrcyl9O1xuICAgICAgY29uc3QgbG9hZGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgY29uc3QgZmFpbGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICAgIE9iamVjdC5lbnRyaWVzKHRyYWNrcykubWFwKChba2V5LCB1cmxdKSA9PiB7XG4gICAgICAgICAgcmVnaXN0ZXJlZEtleXMuYWRkKGtleSk7XG4gICAgICAgICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICAgICAgICBjb25zdCBieXRlcyA9IGF3YWl0IGZldGNoQnl0ZXModXJsKTtcbiAgICAgICAgICAgIGlmICghYnl0ZXMgfHwgZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgaWYgKGN0eCkge1xuICAgICAgICAgICAgICB0cnkge1xuICAgICAgICAgICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGN0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICAgICAgICAgIGlmIChkaXNwb3NlZCkge1xuICAgICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgZGVjb2RlZC5zZXQoa2V5LCBidWYpO1xuICAgICAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9IGNhdGNoIHtcbiAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICAgICAgcmF3Qnl0ZXMuc2V0KGtleSwgYnl0ZXMpO1xuICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICB9KSgpO1xuICAgICAgICAgIGNvbnN0IHRyYWNrZWQgPSB0YXNrLmZpbmFsbHkoKCkgPT4ge1xuICAgICAgICAgICAgaWYgKHBlbmRpbmdMb2Fkcy5nZXQoa2V5KSA9PT0gdHJhY2tlZCkge1xuICAgICAgICAgICAgICBwZW5kaW5nTG9hZHMuZGVsZXRlKGtleSk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfSk7XG4gICAgICAgICAgcGVuZGluZ0xvYWRzLnNldChrZXksIHRyYWNrZWQpO1xuICAgICAgICAgIHJldHVybiB0cmFja2VkO1xuICAgICAgICB9KSxcbiAgICAgICk7XG4gICAgICByZXR1cm4ge2xvYWRlZCwgZmFpbGVkfTtcbiAgICB9LFxuICAgIHBsYXlCZ20sXG4gICAgc3RvcEJnbSxcbiAgICBwbGF5U2Z4KGtleU9yVXJsLCBvcHRzID0ge30pIHtcbiAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCkgcmV0dXJuO1xuICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJyB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgY29uc3QgbWluR2FwID0gb3B0cy5taW5HYXBNcyA/PyBkZWZhdWx0U2Z4TWluR2FwTXM7XG4gICAgICBjb25zdCB0ID0gbm93KCk7XG4gICAgICBjb25zdCBwcmV2ID0gbGFzdFNmeEF0LmdldChrZXlPclVybCk7XG4gICAgICBpZiAobWluR2FwID4gMCAmJiBwcmV2ICE9PSB1bmRlZmluZWQgJiYgdCAtIHByZXYgPCBtaW5HYXApIHJldHVybjtcbiAgICAgIGxhc3RTZnhBdC5zZXQoa2V5T3JVcmwsIHQpO1xuXG4gICAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5T3JVcmwpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQgfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICAgIGNvbnN0IGJhc2VSYXRlID0gb3B0cy5yYXRlID8/IDE7XG4gICAgICAgIGNvbnN0IGppdHRlciA9IG9wdHMuaml0dGVyID8/IDA7XG4gICAgICAgIGlmIChzb3VyY2UucGxheWJhY2tSYXRlKSB7XG4gICAgICAgICAgc291cmNlLnBsYXliYWNrUmF0ZS52YWx1ZSA9XG4gICAgICAgICAgICBqaXR0ZXIgPiAwXG4gICAgICAgICAgICAgID8gTWF0aC5tYXgoMC4yNSwgYmFzZVJhdGUgKyAoTWF0aC5yYW5kb20oKSAqIDIgLSAxKSAqIGppdHRlcilcbiAgICAgICAgICAgICAgOiBiYXNlUmF0ZTtcbiAgICAgICAgfVxuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgICAgZ2Fpbi5jb25uZWN0KHNmeEdhaW4pO1xuICAgICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIH0pO1xuICAgIH0sXG4gICAgc2V0TXV0ZWQobmV4dCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSBCb29sZWFuKG5leHQpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgfSxcbiAgICB0b2dnbGVNdXRlKCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSAhbXV0ZWQ7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICAgIHJldHVybiBtdXRlZDtcbiAgICB9LFxuICAgIGlzTXV0ZWQ6ICgpID0+IG11dGVkLFxuICAgIHNldEJnbVZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIGJnbVZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgc2V0U2Z4Vm9sdW1lKHZvbHVtZSkge1xuICAgICAgc2Z4Vm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBkaXNwb3NlKCkge1xuICAgICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgICAgc3RvcEJnbSgpO1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGNvbnN0IHRvQ2xvc2UgPSBjdHg7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgbWFzdGVyR2FpbiA9IG51bGw7XG4gICAgICBiZ21HYWluID0gbnVsbDtcbiAgICAgIHNmeEdhaW4gPSBudWxsO1xuICAgICAgdm9pZCB0b0Nsb3NlPy5jbG9zZT8uKCkuY2F0Y2goKCkgPT4ge30pO1xuICAgIH0sXG4gIH07XG59XG4iLCAiaW1wb3J0IHsgY3JlYXRlQXVkaW8sIHR5cGUgQXVkaW9NYW5hZ2VyIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpbyc7XG5cbmV4cG9ydCBjbGFzcyBMYWJBdWRpbyB7XG4gIHByaXZhdGUgYXVkaW86IEF1ZGlvTWFuYWdlcjtcbiAgcHJpdmF0ZSBsb2FkZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBiZ21TdGFydGVkID0gZmFsc2U7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgdGhpcy5hdWRpbyA9IGNyZWF0ZUF1ZGlvKHtcbiAgICAgIGJnbVZvbHVtZTogMC4zNCxcbiAgICAgIHNmeFZvbHVtZTogMC43MixcbiAgICAgIG11dGVTdG9yYWdlS2V5OiAncGxhY2Vib19sYWJfbXV0ZWQnLFxuICAgICAgZGVmYXVsdFNmeE1pbkdhcE1zOiA0NSxcbiAgICB9KTtcbiAgfVxuXG4gIGFzeW5jIHByZWxvYWQoKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKHRoaXMubG9hZGVkKSByZXR1cm47XG4gICAgdGhpcy5sb2FkZWQgPSB0cnVlO1xuICAgIGF3YWl0IHRoaXMuYXVkaW8ubG9hZCh7XG4gICAgICBiZ206ICdhc3NldHMvYXVkaW8vYmdtX2xhYi5tcDMnLFxuICAgICAgY2xpY2s6ICdhc3NldHMvYXVkaW8vc2Z4X2NsaWNrLndhdicsXG4gICAgICB2aWFsOiAnYXNzZXRzL2F1ZGlvL3NmeF92aWFsLndhdicsXG4gICAgICBjaGltZTogJ2Fzc2V0cy9hdWRpby9zZnhfY2hpbWUud2F2JyxcbiAgICAgIGJyZWFrdGhyb3VnaDogJ2Fzc2V0cy9hdWRpby9zZnhfYnJlYWt0aHJvdWdoLndhdicsXG4gICAgICBhbGVydDogJ2Fzc2V0cy9hdWRpby9zZnhfYWxlcnQud2F2JyxcbiAgICAgIHN1Y2Nlc3M6ICdhc3NldHMvYXVkaW8vc2Z4X3N1Y2Nlc3Mud2F2JyxcbiAgICAgIGVycm9yOiAnYXNzZXRzL2F1ZGlvL3NmeF9lcnJvci53YXYnLFxuICAgIH0pO1xuICB9XG5cbiAgdW5sb2NrQW5kU3RhcnRCZ20oKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby51bmxvY2soKTtcbiAgICBpZiAoIXRoaXMuYmdtU3RhcnRlZCkge1xuICAgICAgdGhpcy5iZ21TdGFydGVkID0gdHJ1ZTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUJnbSgnYmdtJywgeyBsb29wOiB0cnVlLCB2b2x1bWU6IDAuMzQsIGZhZGVNczogNjAwIH0pO1xuICAgIH1cbiAgfVxuXG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbiB7XG4gICAgdGhpcy5hdWRpby51bmxvY2soKTtcbiAgICBjb25zdCBtdXRlZCA9IHRoaXMuYXVkaW8udG9nZ2xlTXV0ZSgpO1xuICAgIGlmICghbXV0ZWQgJiYgIXRoaXMuYmdtU3RhcnRlZCkge1xuICAgICAgdGhpcy5iZ21TdGFydGVkID0gdHJ1ZTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUJnbSgnYmdtJywgeyBsb29wOiB0cnVlLCB2b2x1bWU6IDAuMzQsIGZhZGVNczogMzAwIH0pO1xuICAgIH1cbiAgICByZXR1cm4gbXV0ZWQ7XG4gIH1cblxuICBpc011dGVkKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiB0aGlzLmF1ZGlvLmlzTXV0ZWQoKTtcbiAgfVxuXG4gIHBsYXlDbGljaygpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ2NsaWNrJywgeyB2b2x1bWU6IDAuNTUsIGppdHRlcjogMC4wNCB9KTtcbiAgfVxuXG4gIHBsYXlWaWFsKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8ucGxheVNmeCgndmlhbCcsIHsgdm9sdW1lOiAwLjc1LCBqaXR0ZXI6IDAuMDUgfSk7XG4gIH1cblxuICBwbGF5Q2hpbWUoKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdjaGltZScsIHsgdm9sdW1lOiAwLjggfSk7XG4gIH1cblxuICBwbGF5QnJlYWt0aHJvdWdoKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnYnJlYWt0aHJvdWdoJywgeyB2b2x1bWU6IDAuODIgfSk7XG4gIH1cblxuICBwbGF5QWxlcnQoKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdhbGVydCcsIHsgdm9sdW1lOiAwLjc1IH0pO1xuICB9XG5cbiAgcGxheVN1Y2Nlc3MoKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdzdWNjZXNzJywgeyB2b2x1bWU6IDAuODUgfSk7XG4gIH1cblxuICBwbGF5RXJyb3IoKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdlcnJvcicsIHsgdm9sdW1lOiAwLjc1IH0pO1xuICB9XG5cbiAgZGlzcG9zZSgpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLmRpc3Bvc2UoKTtcbiAgfVxufVxuIiwgImltcG9ydCBQaGFzZXIgZnJvbSAncGhhc2VyJztcbmltcG9ydCB0eXBlIHsgVHJpYWxFbmdpbmUgfSBmcm9tICcuLi9zaW11bGF0aW9uL1RyaWFsRW5naW5lJztcbmltcG9ydCB0eXBlIHsgRW5naW5lU25hcHNob3QgfSBmcm9tICcuLi90eXBlcyc7XG5cbmludGVyZmFjZSBEb3NlUGFydGljbGUge1xuICB0OiBudW1iZXI7XG4gIHNwZWVkOiBudW1iZXI7XG4gIGZyb21YOiBudW1iZXI7XG4gIGZyb21ZOiBudW1iZXI7XG4gIHRvWDogbnVtYmVyO1xuICB0b1k6IG51bWJlcjtcbiAgY29sb3I6IG51bWJlcjtcbn1cblxuZXhwb3J0IGNsYXNzIExhYlNjZW5lIGV4dGVuZHMgUGhhc2VyLlNjZW5lIHtcbiAgcHJpdmF0ZSBlbmdpbmUhOiBUcmlhbEVuZ2luZTtcbiAgcHJpdmF0ZSBzbmFwc2hvdCE6IEVuZ2luZVNuYXBzaG90O1xuXG4gIHByaXZhdGUgYmchOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHByaXZhdGUgdHJhY2VzR2Z4ITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIG1ldGVyc0dmeCE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcblxuICBwcml2YXRlIHZpYWxMZWZ0ITogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcml2YXRlIHZpYWxSaWdodCE6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSB2aWFsTGVmdExhYmVsITogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHByaXZhdGUgdmlhbFJpZ2h0TGFiZWwhOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgcHJpdmF0ZSB2aWFsVGl0bGVUZXh0ITogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG5cbiAgcHJpdmF0ZSBicmFpblNwcml0ZSE6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSBicmFpbkxhYmVsITogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHByaXZhdGUgYnJhaW5WYWx1ZVRleHQhOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcblxuICBwcml2YXRlIHBvZFNwcml0ZXM6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZVtdID0gW107XG4gIHByaXZhdGUgcG9kTGFiZWxzOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dFtdID0gW107XG4gIHByaXZhdGUgcm93QWxwaGFMYWJlbCE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBwcml2YXRlIHJvd0JldGFMYWJlbCE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuXG4gIHByaXZhdGUgcGFydGljbGVzOiBEb3NlUGFydGljbGVbXSA9IFtdO1xuICBwcml2YXRlIGFuaW1UaW1lID0gMDtcbiAgcHJpdmF0ZSBwdWxzZUZsYXNoID0gMDtcbiAgcHJpdmF0ZSBkb3NlU3Bhd25BY2N1bSA9IDA7XG5cbiAgcHJpdmF0ZSBvblJlc2l6ZUJvdW5kITogKGdhbWVTaXplOiBQaGFzZXIuU3RydWN0cy5TaXplKSA9PiB2b2lkO1xuICBwcml2YXRlIG9uRW5naW5lQ2hhbmdlQm91bmQhOiAoc25hcDogRW5naW5lU25hcHNob3QpID0+IHZvaWQ7XG4gIHByaXZhdGUgb25FbmdpbmVQdWxzZUJvdW5kITogKGtpbmQ6ICdzZWFsJyB8ICdkb3NlJyB8ICdldmVudF9vaycgfCAndW5ibGluZCcsIHBvZElkPzogbnVtYmVyKSA9PiB2b2lkO1xuXG4gIGNvbnN0cnVjdG9yKGVuZ2luZTogVHJpYWxFbmdpbmUpIHtcbiAgICBzdXBlcih7IGtleTogJ0xhYlNjZW5lJyB9KTtcbiAgICB0aGlzLmVuZ2luZSA9IGVuZ2luZTtcbiAgfVxuXG4gIGluaXQoKTogdm9pZCB7XG4gICAgdGhpcy5zbmFwc2hvdCA9IHRoaXMuZW5naW5lLmdldFNuYXBzaG90KCk7XG4gICAgdGhpcy5wYXJ0aWNsZXMgPSBbXTtcbiAgICB0aGlzLmFuaW1UaW1lID0gMDtcbiAgICB0aGlzLnB1bHNlRmxhc2ggPSAwO1xuICAgIHRoaXMuZG9zZVNwYXduQWNjdW0gPSAwO1xuICB9XG5cbiAgcHJlbG9hZCgpOiB2b2lkIHtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2xhYl9iZW5jaCcsICdhc3NldHMvYmFja2dyb3VuZHMvbGFiX2JlbmNoLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgndmlhbF9hY3RpdmUnLCAnYXNzZXRzL3Nwcml0ZXMvdmlhbF9hY3RpdmUucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCd2aWFsX3BsYWNlYm8nLCAnYXNzZXRzL3Nwcml0ZXMvdmlhbF9wbGFjZWJvLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgndmlhbF9ibGluZGVkJywgJ2Fzc2V0cy9zcHJpdGVzL3ZpYWxfYmxpbmRlZC5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2JyYWluX21ldGVyJywgJ2Fzc2V0cy9zcHJpdGVzL2JyYWluX21ldGVyLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgncGF0aWVudF9wb2QnLCAnYXNzZXRzL3Nwcml0ZXMvcGF0aWVudF9wb2QucG5nJyk7XG4gIH1cblxuICBjcmVhdGUoKTogdm9pZCB7XG4gICAgdGhpcy5iZyA9IHRoaXMuYWRkLmltYWdlKDAsIDAsICdsYWJfYmVuY2gnKS5zZXRPcmlnaW4oMC41LCAwLjUpLnNldERlcHRoKDApO1xuICAgIHRoaXMudHJhY2VzR2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCgyKTtcbiAgICB0aGlzLm1ldGVyc0dmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoNik7XG5cbiAgICAvLyBUd2luIENvbXBhcmlzb24gVmlhbHNcbiAgICB0aGlzLnZpYWxMZWZ0ID0gdGhpcy5hZGQuaW1hZ2UoMCwgMCwgJ3ZpYWxfYWN0aXZlJykuc2V0RGVwdGgoNCkuc2V0SW50ZXJhY3RpdmUoeyB1c2VIYW5kQ3Vyc29yOiB0cnVlIH0pO1xuICAgIHRoaXMudmlhbFJpZ2h0ID0gdGhpcy5hZGQuaW1hZ2UoMCwgMCwgJ3ZpYWxfcGxhY2VibycpLnNldERlcHRoKDQpLnNldEludGVyYWN0aXZlKHsgdXNlSGFuZEN1cnNvcjogdHJ1ZSB9KTtcblxuICAgIGNvbnN0IG9uVmlhbFRhcCA9ICgpID0+IHtcbiAgICAgIGlmICh0aGlzLnNuYXBzaG90LnBoYXNlID09PSAnc2V0dXAnICYmICF0aGlzLnNuYXBzaG90LmlzU2VhbGVkKSB7XG4gICAgICAgIHRoaXMuZW5naW5lLnNlYWxBbmRSYW5kb21pemUoKTtcbiAgICAgIH1cbiAgICB9O1xuICAgIHRoaXMudmlhbExlZnQub24oJ3BvaW50ZXJkb3duJywgb25WaWFsVGFwKTtcbiAgICB0aGlzLnZpYWxSaWdodC5vbigncG9pbnRlcmRvd24nLCBvblZpYWxUYXApO1xuXG4gICAgdGhpcy52aWFsVGl0bGVUZXh0ID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KDAsIDAsICdUV0lOIENPTVBBUklTT04gVklBTFMnLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdTcGFjZU1vbm8sIG1vbm9zcGFjZScsXG4gICAgICAgIGZvbnRTaXplOiAnMTJweCcsXG4gICAgICAgIGNvbG9yOiAnIzk0YTNiOCcsXG4gICAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41KVxuICAgICAgLnNldERlcHRoKDcpO1xuXG4gICAgdGhpcy52aWFsTGVmdExhYmVsID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KDAsIDAsICdBQ1RJVkUnLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdTcGFjZU1vbm8sIG1vbm9zcGFjZScsXG4gICAgICAgIGZvbnRTaXplOiAnMTJweCcsXG4gICAgICAgIGNvbG9yOiAnIzJkZDRiZicsXG4gICAgICAgIGJhY2tncm91bmRDb2xvcjogJ3JnYmEoMTEsMTksMzQsMC44KScsXG4gICAgICAgIHBhZGRpbmc6IHsgeDogNiwgeTogMiB9LFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41KVxuICAgICAgLnNldERlcHRoKDcpO1xuXG4gICAgdGhpcy52aWFsUmlnaHRMYWJlbCA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgwLCAwLCAnUExBQ0VCTycsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ1NwYWNlTW9ubywgbW9ub3NwYWNlJyxcbiAgICAgICAgZm9udFNpemU6ICcxMnB4JyxcbiAgICAgICAgY29sb3I6ICcjYzRiNWZkJyxcbiAgICAgICAgYmFja2dyb3VuZENvbG9yOiAncmdiYSgxMSwxOSwzNCwwLjgpJyxcbiAgICAgICAgcGFkZGluZzogeyB4OiA2LCB5OiAyIH0sXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUpXG4gICAgICAuc2V0RGVwdGgoNyk7XG5cbiAgICAvLyBOZXVyYWwgRW5kb3JwaGluIEJyYWluIE1vbml0b3JcbiAgICB0aGlzLmJyYWluU3ByaXRlID0gdGhpcy5hZGQuaW1hZ2UoMCwgMCwgJ2JyYWluX21ldGVyJykuc2V0RGVwdGgoNSk7XG4gICAgdGhpcy5icmFpbkxhYmVsID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KDAsIDAsICdORVVSQUwgRU5ET1JQSElOUycsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ1NwYWNlTW9ubywgbW9ub3NwYWNlJyxcbiAgICAgICAgZm9udFNpemU6ICcxMXB4JyxcbiAgICAgICAgY29sb3I6ICcjYzRiNWZkJyxcbiAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUpXG4gICAgICAuc2V0RGVwdGgoNyk7XG5cbiAgICB0aGlzLmJyYWluVmFsdWVUZXh0ID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KDAsIDAsICcxMiUnLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdTcGFjZU1vbm8sIG1vbm9zcGFjZScsXG4gICAgICAgIGZvbnRTaXplOiAnMTVweCcsXG4gICAgICAgIGNvbG9yOiAnI2Y4ZmFmYycsXG4gICAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgICBiYWNrZ3JvdW5kQ29sb3I6ICdyZ2JhKDE1LDIzLDQyLDAuODUpJyxcbiAgICAgICAgcGFkZGluZzogeyB4OiA4LCB5OiAzIH0sXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUpXG4gICAgICAuc2V0RGVwdGgoNyk7XG5cbiAgICAvLyA4IFRvcC1Eb3duIFBhdGllbnQgUG9kc1xuICAgIHRoaXMucG9kU3ByaXRlcyA9IFtdO1xuICAgIHRoaXMucG9kTGFiZWxzID0gW107XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCA4OyBpKyspIHtcbiAgICAgIGNvbnN0IHBvZCA9IHRoaXMuYWRkLmltYWdlKDAsIDAsICdwYXRpZW50X3BvZCcpLnNldERlcHRoKDQpLnNldEludGVyYWN0aXZlKHsgdXNlSGFuZEN1cnNvcjogdHJ1ZSB9KTtcbiAgICAgIGNvbnN0IGlkeCA9IGk7XG4gICAgICBwb2Qub24oJ3BvaW50ZXJkb3duJywgKCkgPT4ge1xuICAgICAgICBpZiAodGhpcy5zbmFwc2hvdC5waGFzZSA9PT0gJ3J1bm5pbmcnICYmIHRoaXMuc25hcHNob3QuYWN0aXZlRXZlbnQpIHtcbiAgICAgICAgICB0aGlzLmVuZ2luZS5yZXNvbHZlRXZlbnQoaWR4KTtcbiAgICAgICAgfVxuICAgICAgfSk7XG4gICAgICB0aGlzLnBvZFNwcml0ZXMucHVzaChwb2QpO1xuXG4gICAgICBjb25zdCBsYmwgPSB0aGlzLmFkZFxuICAgICAgICAudGV4dCgwLCAwLCBgUCR7aSArIDF9YCwge1xuICAgICAgICAgIGZvbnRGYW1pbHk6ICdTcGFjZU1vbm8sIG1vbm9zcGFjZScsXG4gICAgICAgICAgZm9udFNpemU6ICcxMXB4JyxcbiAgICAgICAgICBjb2xvcjogJyNlMmU4ZjAnLFxuICAgICAgICAgIGJhY2tncm91bmRDb2xvcjogJ3JnYmEoMTEsMTksMzQsMC43NSknLFxuICAgICAgICAgIHBhZGRpbmc6IHsgeDogNCwgeTogMSB9LFxuICAgICAgICB9KVxuICAgICAgICAuc2V0T3JpZ2luKDAuNSlcbiAgICAgICAgLnNldERlcHRoKDcpO1xuICAgICAgdGhpcy5wb2RMYWJlbHMucHVzaChsYmwpO1xuICAgIH1cblxuICAgIHRoaXMucm93QWxwaGFMYWJlbCA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgwLCAwLCAnQ09IT1JUIFx1MDNCMScsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ1NwYWNlTW9ubywgbW9ub3NwYWNlJyxcbiAgICAgICAgZm9udFNpemU6ICcxMnB4JyxcbiAgICAgICAgY29sb3I6ICcjMzhiZGY4JyxcbiAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLCAwLjUpXG4gICAgICAuc2V0RGVwdGgoNyk7XG5cbiAgICB0aGlzLnJvd0JldGFMYWJlbCA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgwLCAwLCAnQ09IT1JUIFx1MDNCMicsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ1NwYWNlTW9ubywgbW9ub3NwYWNlJyxcbiAgICAgICAgZm9udFNpemU6ICcxMnB4JyxcbiAgICAgICAgY29sb3I6ICcjYTc4YmZhJyxcbiAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLCAwLjUpXG4gICAgICAuc2V0RGVwdGgoNyk7XG5cbiAgICAvLyBTdWJzY3JpYmUgdG8gZW5naW5lICYgcmVzaXplXG4gICAgdGhpcy5vbkVuZ2luZUNoYW5nZUJvdW5kID0gKHNuYXA6IEVuZ2luZVNuYXBzaG90KSA9PiB7XG4gICAgICB0aGlzLnNuYXBzaG90ID0gc25hcDtcbiAgICAgIHRoaXMuc3luY1Zpc3VhbFN0YXRlcygpO1xuICAgIH07XG4gICAgdGhpcy5vbkVuZ2luZVB1bHNlQm91bmQgPSAoa2luZCkgPT4ge1xuICAgICAgdGhpcy5wdWxzZUZsYXNoID0gMS4wO1xuICAgICAgaWYgKGtpbmQgPT09ICdzZWFsJyB8fCBraW5kID09PSAndW5ibGluZCcpIHtcbiAgICAgICAgdGhpcy50d2VlbnMuYWRkKHtcbiAgICAgICAgICB0YXJnZXRzOiBbdGhpcy52aWFsTGVmdCwgdGhpcy52aWFsUmlnaHRdLFxuICAgICAgICAgIHNjYWxlWTogJyo9MS4xMicsXG4gICAgICAgICAgZHVyYXRpb246IDEzMCxcbiAgICAgICAgICB5b3lvOiB0cnVlLFxuICAgICAgICAgIGVhc2U6ICdTaW5lLmVhc2VPdXQnLFxuICAgICAgICB9KTtcbiAgICAgIH1cbiAgICB9O1xuICAgIHRoaXMuZW5naW5lLm9uKCdjaGFuZ2UnLCB0aGlzLm9uRW5naW5lQ2hhbmdlQm91bmQpO1xuICAgIHRoaXMuZW5naW5lLm9uKCdwdWxzZScsIHRoaXMub25FbmdpbmVQdWxzZUJvdW5kKTtcblxuICAgIHRoaXMub25SZXNpemVCb3VuZCA9IChnYW1lU2l6ZTogUGhhc2VyLlN0cnVjdHMuU2l6ZSkgPT4ge1xuICAgICAgdGhpcy5sYXlvdXQoZ2FtZVNpemUud2lkdGgsIGdhbWVTaXplLmhlaWdodCk7XG4gICAgfTtcbiAgICB0aGlzLnNjYWxlLm9uKCdyZXNpemUnLCB0aGlzLm9uUmVzaXplQm91bmQpO1xuXG4gICAgdGhpcy5ldmVudHMub25jZSgnc2h1dGRvd24nLCAoKSA9PiB7XG4gICAgICB0aGlzLnNjYWxlLm9mZigncmVzaXplJywgdGhpcy5vblJlc2l6ZUJvdW5kKTtcbiAgICAgIHRoaXMuZW5naW5lLm9mZignY2hhbmdlJywgdGhpcy5vbkVuZ2luZUNoYW5nZUJvdW5kKTtcbiAgICAgIHRoaXMuZW5naW5lLm9mZigncHVsc2UnLCB0aGlzLm9uRW5naW5lUHVsc2VCb3VuZCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmxheW91dCh0aGlzLnNjYWxlLndpZHRoLCB0aGlzLnNjYWxlLmhlaWdodCk7XG4gICAgdGhpcy5zeW5jVmlzdWFsU3RhdGVzKCk7XG4gIH1cblxuICBwcml2YXRlIGxheW91dCh3OiBudW1iZXIsIGg6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IHNhZmVXID0gTWF0aC5tYXgoMzIwLCB3KTtcbiAgICBjb25zdCBzYWZlSCA9IE1hdGgubWF4KDI2MCwgaCk7XG5cbiAgICAvLyBDb3Zlci1zY2FsZSBiYWNrZ3JvdW5kXG4gICAgY29uc3QgYmdTY2FsZSA9IE1hdGgubWF4KHNhZmVXIC8gMjA0OCwgc2FmZUggLyAxMDI0KTtcbiAgICB0aGlzLmJnLnNldFBvc2l0aW9uKHNhZmVXIC8gMiwgc2FmZUggLyAyKS5zZXRTY2FsZShiZ1NjYWxlKTtcblxuICAgIC8vIENvbXB1dGUgdXNhYmxlIHBsYXlmaWVsZCBjZW50ZXIgKGxlYXZpbmcgcm9vbSBmb3IgdG9wIGJhciArIGV2ZW50IGxhbmUgKyBib3R0b20gZG9jaylcbiAgICBjb25zdCBjb21wYWN0SCA9IHNhZmVIIDwgNDgwO1xuICAgIGNvbnN0IHRvcFBhZCA9IGNvbXBhY3RIID8gNzYgOiAxMzg7XG4gICAgY29uc3QgYm90dG9tUGFkID0gY29tcGFjdEggPyA3MiA6IDk2O1xuICAgIGNvbnN0IHVzYWJsZUggPSBNYXRoLm1heCgxNDAsIHNhZmVIIC0gdG9wUGFkIC0gYm90dG9tUGFkKTtcbiAgICBjb25zdCBtaWRZID0gdG9wUGFkICsgdXNhYmxlSCAqIDAuNTI7XG5cbiAgICAvLyBSZXNwb25zaXZlIHNjYWxlIGZhY3RvclxuICAgIGNvbnN0IHVuaXQgPSBNYXRoLm1pbihzYWZlVyAvIDExODAsIHVzYWJsZUggLyA0NjApO1xuICAgIGNvbnN0IGNsYW1wZWRVbml0ID0gUGhhc2VyLk1hdGguQ2xhbXAodW5pdCwgMC40NSwgMS4xNSk7XG5cbiAgICAvLyBMZWZ0IHN0YXRpb246IFR3aW4gQ29tcGFyaXNvbiBWaWFsc1xuICAgIGNvbnN0IHZpYWxzQ2VudGVyWCA9IHNhZmVXICogMC4xOTtcbiAgICBjb25zdCB2aWFsR2FwID0gTWF0aC5tYXgoNDYsIDg2ICogY2xhbXBlZFVuaXQpO1xuICAgIGNvbnN0IHZpYWxTY2FsZSA9IDAuNjIgKiBjbGFtcGVkVW5pdDtcblxuICAgIHRoaXMudmlhbExlZnQuc2V0UG9zaXRpb24odmlhbHNDZW50ZXJYIC0gdmlhbEdhcCAqIDAuNSwgbWlkWSkuc2V0U2NhbGUodmlhbFNjYWxlKTtcbiAgICB0aGlzLnZpYWxSaWdodC5zZXRQb3NpdGlvbih2aWFsc0NlbnRlclggKyB2aWFsR2FwICogMC41LCBtaWRZKS5zZXRTY2FsZSh2aWFsU2NhbGUpO1xuXG4gICAgY29uc3QgdmlhbEhhbGZIID0gMTI4ICogdmlhbFNjYWxlO1xuICAgIHRoaXMudmlhbFRpdGxlVGV4dC5zZXRQb3NpdGlvbih2aWFsc0NlbnRlclgsIG1pZFkgLSB2aWFsSGFsZkggLSAyMiAqIGNsYW1wZWRVbml0KTtcbiAgICB0aGlzLnZpYWxMZWZ0TGFiZWwuc2V0UG9zaXRpb24odGhpcy52aWFsTGVmdC54LCBtaWRZICsgdmlhbEhhbGZIICsgMTYgKiBjbGFtcGVkVW5pdCk7XG4gICAgdGhpcy52aWFsUmlnaHRMYWJlbC5zZXRQb3NpdGlvbih0aGlzLnZpYWxSaWdodC54LCBtaWRZICsgdmlhbEhhbGZIICsgMTYgKiBjbGFtcGVkVW5pdCk7XG5cbiAgICAvLyBDZW50ZXItbGVmdCBzdGF0aW9uOiBOZXVyYWwgRW5kb3JwaGluIEJyYWluIE1vbml0b3JcbiAgICBjb25zdCBicmFpblggPSBzYWZlVyAqIDAuNDE7XG4gICAgY29uc3QgYnJhaW5TY2FsZSA9IDAuNTIgKiBjbGFtcGVkVW5pdDtcbiAgICB0aGlzLmJyYWluU3ByaXRlLnNldFBvc2l0aW9uKGJyYWluWCwgbWlkWSkuc2V0U2NhbGUoYnJhaW5TY2FsZSk7XG4gICAgY29uc3QgYnJhaW5IYWxmSCA9IDEyOCAqIGJyYWluU2NhbGU7XG4gICAgdGhpcy5icmFpbkxhYmVsLnNldFBvc2l0aW9uKGJyYWluWCwgbWlkWSAtIGJyYWluSGFsZkggLSAxOCAqIGNsYW1wZWRVbml0KTtcbiAgICB0aGlzLmJyYWluVmFsdWVUZXh0LnNldFBvc2l0aW9uKGJyYWluWCwgbWlkWSArIGJyYWluSGFsZkggKyAxOCAqIGNsYW1wZWRVbml0KTtcblxuICAgIC8vIFJpZ2h0IHN0YXRpb246IDJ4NCBUb3AtRG93biBQYXRpZW50IENvaG9ydCBQb2RzXG4gICAgY29uc3QgY29ob3J0TGVmdFggPSBzYWZlVyAqIDAuNTc7XG4gICAgY29uc3QgY29ob3J0UmlnaHRYID0gc2FmZVcgKiAwLjkxO1xuICAgIGNvbnN0IGNvbFNwYWNpbmcgPSAoY29ob3J0UmlnaHRYIC0gY29ob3J0TGVmdFgpIC8gMztcbiAgICBjb25zdCByb3dPZmZzZXQgPSBNYXRoLm1pbih1c2FibGVIICogMC4yNywgMTEyICogY2xhbXBlZFVuaXQpO1xuICAgIGNvbnN0IHBvZFNjYWxlID0gMC4zNCAqIGNsYW1wZWRVbml0O1xuICAgIGNvbnN0IHBvZEhhbGZIID0gMTI4ICogcG9kU2NhbGU7XG5cbiAgICB0aGlzLnJvd0FscGhhTGFiZWwuc2V0UG9zaXRpb24oY29ob3J0TGVmdFggLSBwb2RIYWxmSCwgbWlkWSAtIHJvd09mZnNldCAtIHBvZEhhbGZIIC0gMTggKiBjbGFtcGVkVW5pdCk7XG4gICAgdGhpcy5yb3dCZXRhTGFiZWwuc2V0UG9zaXRpb24oY29ob3J0TGVmdFggLSBwb2RIYWxmSCwgbWlkWSArIHJvd09mZnNldCAtIHBvZEhhbGZIIC0gMTggKiBjbGFtcGVkVW5pdCk7XG5cbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDg7IGkrKykge1xuICAgICAgY29uc3Qgcm93ID0gaSA8IDQgPyAwIDogMTtcbiAgICAgIGNvbnN0IGNvbCA9IGkgJSA0O1xuICAgICAgY29uc3QgcHggPSBjb2hvcnRMZWZ0WCArIGNvbCAqIGNvbFNwYWNpbmc7XG4gICAgICBjb25zdCBweSA9IHJvdyA9PT0gMCA/IG1pZFkgLSByb3dPZmZzZXQgOiBtaWRZICsgcm93T2Zmc2V0O1xuICAgICAgdGhpcy5wb2RTcHJpdGVzW2ldLnNldFBvc2l0aW9uKHB4LCBweSkuc2V0U2NhbGUocG9kU2NhbGUpO1xuICAgICAgdGhpcy5wb2RMYWJlbHNbaV0uc2V0UG9zaXRpb24ocHgsIHB5ICsgcG9kSGFsZkggKyAxMyAqIGNsYW1wZWRVbml0KTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHN5bmNWaXN1YWxTdGF0ZXMoKTogdm9pZCB7XG4gICAgY29uc3QgcyA9IHRoaXMuc25hcHNob3Q7XG4gICAgY29uc3Qgc2hvd0JsaW5kZWQgPSBzLmlzU2VhbGVkICYmIHMucGhhc2UgIT09ICd2ZXJkaWN0JyAmJiBzLnBoYXNlICE9PSAnZmVlZGJhY2snICYmIHMucGhhc2UgIT09ICdzdW1tYXJ5JztcblxuICAgIGlmIChzaG93QmxpbmRlZCkge1xuICAgICAgdGhpcy52aWFsTGVmdC5zZXRUZXh0dXJlKCd2aWFsX2JsaW5kZWQnKTtcbiAgICAgIHRoaXMudmlhbFJpZ2h0LnNldFRleHR1cmUoJ3ZpYWxfYmxpbmRlZCcpO1xuICAgICAgdGhpcy52aWFsTGVmdExhYmVsLnNldFRleHQoJ0NPREUgXHUwM0IxJykuc2V0Q29sb3IoJyMzOGJkZjgnKTtcbiAgICAgIHRoaXMudmlhbFJpZ2h0TGFiZWwuc2V0VGV4dCgnQ09ERSBcdTAzQjInKS5zZXRDb2xvcignI2E3OGJmYScpO1xuICAgIH0gZWxzZSBpZiAocy5waGFzZSA9PT0gJ3ZlcmRpY3QnIHx8IHMucGhhc2UgPT09ICdmZWVkYmFjaycgfHwgcy5waGFzZSA9PT0gJ3N1bW1hcnknKSB7XG4gICAgICB0aGlzLnZpYWxMZWZ0LnNldFRleHR1cmUocy5hbHBoYUlzQWN0aXZlID8gJ3ZpYWxfYWN0aXZlJyA6ICd2aWFsX3BsYWNlYm8nKTtcbiAgICAgIHRoaXMudmlhbFJpZ2h0LnNldFRleHR1cmUocy5hbHBoYUlzQWN0aXZlID8gJ3ZpYWxfcGxhY2VibycgOiAndmlhbF9hY3RpdmUnKTtcbiAgICAgIHRoaXMudmlhbExlZnRMYWJlbFxuICAgICAgICAuc2V0VGV4dChzLmFscGhhSXNBY3RpdmUgPyAnXHUwM0IxOiBBQ1RJVkUnIDogJ1x1MDNCMTogUExBQ0VCTycpXG4gICAgICAgIC5zZXRDb2xvcihzLmFscGhhSXNBY3RpdmUgPyAnIzJkZDRiZicgOiAnI2M0YjVmZCcpO1xuICAgICAgdGhpcy52aWFsUmlnaHRMYWJlbFxuICAgICAgICAuc2V0VGV4dChzLmFscGhhSXNBY3RpdmUgPyAnXHUwM0IyOiBQTEFDRUJPJyA6ICdcdTAzQjI6IEFDVElWRScpXG4gICAgICAgIC5zZXRDb2xvcihzLmFscGhhSXNBY3RpdmUgPyAnI2M0YjVmZCcgOiAnIzJkZDRiZicpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnZpYWxMZWZ0LnNldFRleHR1cmUoJ3ZpYWxfYWN0aXZlJyk7XG4gICAgICB0aGlzLnZpYWxSaWdodC5zZXRUZXh0dXJlKCd2aWFsX3BsYWNlYm8nKTtcbiAgICAgIHRoaXMudmlhbExlZnRMYWJlbC5zZXRUZXh0KCdBQ1RJVkUnKS5zZXRDb2xvcignIzJkZDRiZicpO1xuICAgICAgdGhpcy52aWFsUmlnaHRMYWJlbC5zZXRUZXh0KCdQTEFDRUJPJykuc2V0Q29sb3IoJyNjNGI1ZmQnKTtcbiAgICB9XG5cbiAgICBjb25zdCByZXZlYWxlZCA9IHMucGhhc2UgPT09ICd2ZXJkaWN0JyB8fCBzLnBoYXNlID09PSAnZmVlZGJhY2snIHx8IHMucGhhc2UgPT09ICdzdW1tYXJ5JztcbiAgICBpZiAocmV2ZWFsZWQpIHtcbiAgICAgIHRoaXMucm93QWxwaGFMYWJlbFxuICAgICAgICAuc2V0VGV4dChzLmFscGhhSXNBY3RpdmUgPyAnQ09IT1JUIFx1MDNCMSAoQUNUSVZFIERSVUcpJyA6ICdDT0hPUlQgXHUwM0IxIChQTEFDRUJPKScpXG4gICAgICAgIC5zZXRDb2xvcihzLmFscGhhSXNBY3RpdmUgPyAnIzJkZDRiZicgOiAnI2M0YjVmZCcpO1xuICAgICAgdGhpcy5yb3dCZXRhTGFiZWxcbiAgICAgICAgLnNldFRleHQocy5hbHBoYUlzQWN0aXZlID8gJ0NPSE9SVCBcdTAzQjIgKFBMQUNFQk8pJyA6ICdDT0hPUlQgXHUwM0IyIChBQ1RJVkUgRFJVRyknKVxuICAgICAgICAuc2V0Q29sb3Iocy5hbHBoYUlzQWN0aXZlID8gJyNjNGI1ZmQnIDogJyMyZGQ0YmYnKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5yb3dBbHBoYUxhYmVsLnNldFRleHQoJ0NPSE9SVCBcdTAzQjEgKDQgUEFUSUVOVFMpJykuc2V0Q29sb3IoJyMzOGJkZjgnKTtcbiAgICAgIHRoaXMucm93QmV0YUxhYmVsLnNldFRleHQoJ0NPSE9SVCBcdTAzQjIgKDQgUEFUSUVOVFMpJykuc2V0Q29sb3IoJyNhNzhiZmEnKTtcbiAgICB9XG5cbiAgICB0aGlzLmJyYWluVmFsdWVUZXh0LnNldFRleHQoYCR7cy5lbmRvcnBoaW5BdmVyYWdlfSVgKTtcbiAgfVxuXG4gIHVwZGF0ZShfdGltZTogbnVtYmVyLCBkZWx0YTogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgZHQgPSBNYXRoLm1pbihkZWx0YSAvIDEwMDAsIDAuMDUpO1xuICAgIHRoaXMuYW5pbVRpbWUgKz0gZHQ7XG4gICAgdGhpcy5wdWxzZUZsYXNoID0gTWF0aC5tYXgoMCwgdGhpcy5wdWxzZUZsYXNoIC0gZHQgKiAyLjIpO1xuXG4gICAgLy8gU3RlcCBzaW11bGF0aW9uIGVuZ2luZSB3aGVuIHJ1bm5pbmdcbiAgICBpZiAodGhpcy5zbmFwc2hvdC5waGFzZSA9PT0gJ3J1bm5pbmcnICYmICF0aGlzLnNuYXBzaG90LnBhdXNlZCkge1xuICAgICAgdGhpcy5lbmdpbmUuc3RlcChkdCk7XG4gICAgICB0aGlzLmRvc2VTcGF3bkFjY3VtICs9IGR0O1xuICAgICAgaWYgKHRoaXMuZG9zZVNwYXduQWNjdW0gPj0gMC4yMikge1xuICAgICAgICB0aGlzLmRvc2VTcGF3bkFjY3VtID0gMDtcbiAgICAgICAgY29uc3QgdGFyZ2V0SWR4ID0gTWF0aC5mbG9vcihNYXRoLnJhbmRvbSgpICogOCk7XG4gICAgICAgIGNvbnN0IHBvZCA9IHRoaXMucG9kU3ByaXRlc1t0YXJnZXRJZHhdO1xuICAgICAgICBjb25zdCBmcm9tVmlhbCA9IHRhcmdldElkeCA8IDQgPyB0aGlzLnZpYWxMZWZ0IDogdGhpcy52aWFsUmlnaHQ7XG4gICAgICAgIHRoaXMucGFydGljbGVzLnB1c2goe1xuICAgICAgICAgIHQ6IDAsXG4gICAgICAgICAgc3BlZWQ6IDEuNDUsXG4gICAgICAgICAgZnJvbVg6IGZyb21WaWFsLngsXG4gICAgICAgICAgZnJvbVk6IGZyb21WaWFsLnksXG4gICAgICAgICAgdG9YOiBwb2QueCxcbiAgICAgICAgICB0b1k6IHBvZC55LFxuICAgICAgICAgIGNvbG9yOiB0YXJnZXRJZHggPCA0ID8gMHgzOGJkZjggOiAweGE3OGJmYSxcbiAgICAgICAgfSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gVXBkYXRlIGRvc2luZyBwYXJ0aWNsZXNcbiAgICBmb3IgKGxldCBpID0gdGhpcy5wYXJ0aWNsZXMubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIHRoaXMucGFydGljbGVzW2ldLnQgKz0gZHQgKiB0aGlzLnBhcnRpY2xlc1tpXS5zcGVlZDtcbiAgICAgIGlmICh0aGlzLnBhcnRpY2xlc1tpXS50ID49IDEpIHtcbiAgICAgICAgdGhpcy5wYXJ0aWNsZXMuc3BsaWNlKGksIDEpO1xuICAgICAgfVxuICAgIH1cblxuICAgIHRoaXMuZHJhd0xhYk92ZXJsYXkoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd0xhYk92ZXJsYXkoKTogdm9pZCB7XG4gICAgY29uc3QgcyA9IHRoaXMuc25hcHNob3Q7XG4gICAgdGhpcy50cmFjZXNHZnguY2xlYXIoKTtcbiAgICB0aGlzLm1ldGVyc0dmeC5jbGVhcigpO1xuXG4gICAgLy8gMS4gU3VidGxlIGxhYiBiZW5jaCBjaXJjdWl0IHRyYWNlcyBsaW5raW5nIHZpYWxzIC0+IGJyYWluIC0+IHBvZHNcbiAgICBjb25zdCB0cmFjZUFscGhhID0gcy5waGFzZSA9PT0gJ3J1bm5pbmcnID8gMC4zNiA6IDAuMTg7XG4gICAgdGhpcy50cmFjZXNHZngubGluZVN0eWxlKDIsIDB4MzhiZGY4LCB0cmFjZUFscGhhKTtcbiAgICB0aGlzLnRyYWNlc0dmeC5saW5lQmV0d2Vlbih0aGlzLnZpYWxMZWZ0LngsIHRoaXMudmlhbExlZnQueSwgdGhpcy5icmFpblNwcml0ZS54LCB0aGlzLmJyYWluU3ByaXRlLnkpO1xuICAgIHRoaXMudHJhY2VzR2Z4LmxpbmVTdHlsZSgyLCAweGE3OGJmYSwgdHJhY2VBbHBoYSk7XG4gICAgdGhpcy50cmFjZXNHZngubGluZUJldHdlZW4odGhpcy52aWFsUmlnaHQueCwgdGhpcy52aWFsUmlnaHQueSwgdGhpcy5icmFpblNwcml0ZS54LCB0aGlzLmJyYWluU3ByaXRlLnkpO1xuXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCB0aGlzLnBvZFNwcml0ZXMubGVuZ3RoOyBpKyspIHtcbiAgICAgIGNvbnN0IHBvZCA9IHRoaXMucG9kU3ByaXRlc1tpXTtcbiAgICAgIGNvbnN0IGNvbG9yID0gaSA8IDQgPyAweDM4YmRmOCA6IDB4YTc4YmZhO1xuICAgICAgdGhpcy50cmFjZXNHZngubGluZVN0eWxlKDEuNSwgY29sb3IsIHRyYWNlQWxwaGEgKiAwLjg1KTtcbiAgICAgIHRoaXMudHJhY2VzR2Z4LmxpbmVCZXR3ZWVuKHRoaXMuYnJhaW5TcHJpdGUueCwgdGhpcy5icmFpblNwcml0ZS55LCBwb2QueCwgcG9kLnkpO1xuICAgIH1cblxuICAgIC8vIDIuIE5ldXJhbCBFbmRvcnBoaW4gcHVsc2luZyBoYWxvIGFyb3VuZCBCcmFpbiBNb25pdG9yXG4gICAgY29uc3QgZW5kb3JwaGluTm9ybSA9IHMuZW5kb3JwaGluQXZlcmFnZSAvIDEwMDtcbiAgICBjb25zdCBwdWxzZSA9IDAuNSArIDAuNSAqIE1hdGguc2luKHRoaXMuYW5pbVRpbWUgKiAoMi41ICsgZW5kb3JwaGluTm9ybSAqIDQpKTtcbiAgICBjb25zdCBicmFpblJhZGl1cyA9IHRoaXMuYnJhaW5TcHJpdGUuZGlzcGxheVdpZHRoICogMC41NDtcbiAgICB0aGlzLm1ldGVyc0dmeC5saW5lU3R5bGUoMywgMHhhNzhiZmEsIDAuMjUgKyBlbmRvcnBoaW5Ob3JtICogMC41NSk7XG4gICAgdGhpcy5tZXRlcnNHZnguc3Ryb2tlQ2lyY2xlKHRoaXMuYnJhaW5TcHJpdGUueCwgdGhpcy5icmFpblNwcml0ZS55LCBicmFpblJhZGl1cyArIHB1bHNlICogOCk7XG4gICAgdGhpcy5tZXRlcnNHZngubGluZVN0eWxlKDIsIDB4MjJkM2VlLCAwLjE4ICsgZW5kb3JwaGluTm9ybSAqIDAuNCk7XG4gICAgdGhpcy5tZXRlcnNHZnguc3Ryb2tlQ2lyY2xlKHRoaXMuYnJhaW5TcHJpdGUueCwgdGhpcy5icmFpblNwcml0ZS55LCBicmFpblJhZGl1cyAqIDEuMTYgKyAoMSAtIHB1bHNlKSAqIDYpO1xuXG4gICAgLy8gMy4gUGVyLXBvZCBsaXZlIHJhZGlhbCBtZXRlcnMgKFZpb2xldCA9IFN1YmplY3RpdmUgUmVsaWVmLCBUZWFsID0gT2JqZWN0aXZlIEJpb21hcmtlcilcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IHRoaXMucG9kU3ByaXRlcy5sZW5ndGg7IGkrKykge1xuICAgICAgY29uc3QgcG9kID0gdGhpcy5wb2RTcHJpdGVzW2ldO1xuICAgICAgY29uc3QgcCA9IHMucGF0aWVudHNbaV07XG4gICAgICBpZiAoIXApIGNvbnRpbnVlO1xuXG4gICAgICBjb25zdCByT3V0ZXIgPSBwb2QuZGlzcGxheVdpZHRoICogMC41ODtcbiAgICAgIGNvbnN0IHJJbm5lciA9IHBvZC5kaXNwbGF5V2lkdGggKiAwLjQ4O1xuICAgICAgY29uc3Qgc3RhcnRBbmdsZSA9IC1NYXRoLlBJIC8gMjtcblxuICAgICAgLy8gVHJhY2sgcmluZ3NcbiAgICAgIHRoaXMubWV0ZXJzR2Z4LmxpbmVTdHlsZSg0LCAweDBmMTcyYSwgMC43NSk7XG4gICAgICB0aGlzLm1ldGVyc0dmeC5zdHJva2VDaXJjbGUocG9kLngsIHBvZC55LCByT3V0ZXIpO1xuXG4gICAgICAvLyBTdWJqZWN0aXZlIHJlbGllZiBhcmMgKFZpb2xldClcbiAgICAgIGlmIChwLnN1YmplY3RpdmVSZWxpZWYgPiAxKSB7XG4gICAgICAgIGNvbnN0IGVuZFN1YmogPSBzdGFydEFuZ2xlICsgKE1hdGguUEkgKiAyICogcC5zdWJqZWN0aXZlUmVsaWVmKSAvIDEwMDtcbiAgICAgICAgdGhpcy5tZXRlcnNHZngubGluZVN0eWxlKDQsIDB4YTc4YmZhLCAwLjk1KTtcbiAgICAgICAgdGhpcy5tZXRlcnNHZnguYmVnaW5QYXRoKCk7XG4gICAgICAgIHRoaXMubWV0ZXJzR2Z4LmFyYyhwb2QueCwgcG9kLnksIHJPdXRlciwgc3RhcnRBbmdsZSwgZW5kU3ViaiwgZmFsc2UpO1xuICAgICAgICB0aGlzLm1ldGVyc0dmeC5zdHJva2VQYXRoKCk7XG4gICAgICB9XG5cbiAgICAgIC8vIE9iamVjdGl2ZSBiaW9tYXJrZXIgYXJjIChUZWFsL0VtZXJhbGQpXG4gICAgICBpZiAocC5vYmplY3RpdmVJbXByb3ZlbWVudCA+IDEpIHtcbiAgICAgICAgY29uc3QgZW5kT2JqID0gc3RhcnRBbmdsZSArIChNYXRoLlBJICogMiAqIHAub2JqZWN0aXZlSW1wcm92ZW1lbnQpIC8gMTAwO1xuICAgICAgICB0aGlzLm1ldGVyc0dmeC5saW5lU3R5bGUoMy41LCAweDJkZDRiZiwgMC45NSk7XG4gICAgICAgIHRoaXMubWV0ZXJzR2Z4LmJlZ2luUGF0aCgpO1xuICAgICAgICB0aGlzLm1ldGVyc0dmeC5hcmMocG9kLngsIHBvZC55LCBySW5uZXIsIHN0YXJ0QW5nbGUsIGVuZE9iaiwgZmFsc2UpO1xuICAgICAgICB0aGlzLm1ldGVyc0dmeC5zdHJva2VQYXRoKCk7XG4gICAgICB9XG5cbiAgICAgIC8vIEV2ZW50IGhpZ2hsaWdodCByaW5nIG9uIHRhcmdldCBwb2RcbiAgICAgIGlmIChwLmhpZ2hsaWdodGVkICYmIHMuYWN0aXZlRXZlbnQpIHtcbiAgICAgICAgY29uc3QgZXZDb2xvciA9XG4gICAgICAgICAgcy5hY3RpdmVFdmVudC50eXBlID09PSAnYnJlYWt0aHJvdWdoJ1xuICAgICAgICAgICAgPyAweGMwODRmY1xuICAgICAgICAgICAgOiBzLmFjdGl2ZUV2ZW50LnR5cGUgPT09ICdub2NlYm8nXG4gICAgICAgICAgICAgID8gMHhmYjcxODVcbiAgICAgICAgICAgICAgOiAweGY1OWUwYjtcbiAgICAgICAgY29uc3QgYWxlcnRQdWxzZSA9IDEgKyAwLjIyICogTWF0aC5zaW4odGhpcy5hbmltVGltZSAqIDExKTtcbiAgICAgICAgdGhpcy5tZXRlcnNHZngubGluZVN0eWxlKDQsIGV2Q29sb3IsIDAuOTUpO1xuICAgICAgICB0aGlzLm1ldGVyc0dmeC5zdHJva2VDaXJjbGUocG9kLngsIHBvZC55LCByT3V0ZXIgKiAxLjE1ICogYWxlcnRQdWxzZSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gNC4gRG9zaW5nIGRyb3BsZXRzIHRyYXZlbGluZyBmcm9tIHZpYWxzIHRvIHBvZHNcbiAgICBmb3IgKGNvbnN0IHB0IG9mIHRoaXMucGFydGljbGVzKSB7XG4gICAgICBjb25zdCBteCA9IChwdC5mcm9tWCArIHB0LnRvWCkgKiAwLjU7XG4gICAgICBjb25zdCBteSA9IE1hdGgubWluKHB0LmZyb21ZLCBwdC50b1kpIC0gNDI7XG4gICAgICBjb25zdCB1ID0gMSAtIHB0LnQ7XG4gICAgICBjb25zdCB4ID0gdSAqIHUgKiBwdC5mcm9tWCArIDIgKiB1ICogcHQudCAqIG14ICsgcHQudCAqIHB0LnQgKiBwdC50b1g7XG4gICAgICBjb25zdCB5ID0gdSAqIHUgKiBwdC5mcm9tWSArIDIgKiB1ICogcHQudCAqIG15ICsgcHQudCAqIHB0LnQgKiBwdC50b1k7XG4gICAgICB0aGlzLm1ldGVyc0dmeC5maWxsU3R5bGUocHQuY29sb3IsIDAuOTUpO1xuICAgICAgdGhpcy5tZXRlcnNHZnguZmlsbENpcmNsZSh4LCB5LCA0LjUpO1xuICAgICAgdGhpcy5tZXRlcnNHZnguZmlsbFN0eWxlKDB4ZmZmZmZmLCAwLjcpO1xuICAgICAgdGhpcy5tZXRlcnNHZnguZmlsbENpcmNsZSh4LCB5LCAyKTtcbiAgICB9XG5cbiAgICAvLyA1LiBTdWJ0bGUgZmxhc2ggb24gc2VhbCAvIHVuYmxpbmRcbiAgICBpZiAodGhpcy5wdWxzZUZsYXNoID4gMC4wMSkge1xuICAgICAgdGhpcy5tZXRlcnNHZngubGluZVN0eWxlKDMsIDB4MmRkNGJmLCB0aGlzLnB1bHNlRmxhc2ggKiAwLjcpO1xuICAgICAgdGhpcy5tZXRlcnNHZnguc3Ryb2tlQ2lyY2xlKHRoaXMudmlhbExlZnQueCwgdGhpcy52aWFsTGVmdC55LCB0aGlzLnZpYWxMZWZ0LmRpc3BsYXlXaWR0aCAqICgwLjkgKyAoMSAtIHRoaXMucHVsc2VGbGFzaCkgKiAwLjQpKTtcbiAgICAgIHRoaXMubWV0ZXJzR2Z4LnN0cm9rZUNpcmNsZSh0aGlzLnZpYWxSaWdodC54LCB0aGlzLnZpYWxSaWdodC55LCB0aGlzLnZpYWxSaWdodC5kaXNwbGF5V2lkdGggKiAoMC45ICsgKDEgLSB0aGlzLnB1bHNlRmxhc2gpICogMC40KSk7XG4gICAgfVxuICB9XG59XG4iLCAiaW1wb3J0IEV2ZW50RW1pdHRlciBmcm9tICcuL2luZGV4LmpzJ1xuXG5leHBvcnQgeyBFdmVudEVtaXR0ZXIgfVxuZXhwb3J0IGRlZmF1bHQgRXZlbnRFbWl0dGVyXG4iLCAiaW1wb3J0IHR5cGUgeyBUcmlhbENhc2UgfSBmcm9tICcuLi90eXBlcyc7XG5cbmV4cG9ydCBjb25zdCBDQU1QQUlHTl9UUklBTFM6IFRyaWFsQ2FzZVtdID0gW1xuICB7XG4gICAgaWQ6ICdtaWdyYWluZV9hY3RpdmUnLFxuICAgIGNvbXBvdW5kQ29kZTogJ05FVVJPLVgnLFxuICAgIGNvbmRpdGlvbjogJ0Nocm9uaWMgTWlncmFpbmUnLFxuICAgIGJpb21hcmtlck5hbWU6ICdDR1JQIE5ldXJvLUluZmxhbW1hdGlvbicsXG4gICAgYnJpZWY6ICdFdmFsdWF0ZSB3aGV0aGVyIE5FVVJPLVggcmVkdWNlcyBtaWdyYWluZSBDR1JQIGluZmxhbW1hdGlvbiBiZXlvbmQgZW5kb3JwaGluLWRyaXZlbiBwYWluIHJlbGllZi4nLFxuICAgIGhhc1RydWVFZmZpY2FjeTogdHJ1ZSxcbiAgICB0cnVlQmlvbWFya2VyR2FpbjogNjYsXG4gICAgdHJ1ZVN1YmplY3RpdmVHYWluOiAzNCxcbiAgICBwbGFjZWJvU2Vuc2l0aXZpdHk6IDAuODUsXG4gICAgc2NpZW5jZU5vdGU6XG4gICAgICAnRXhwZWN0YXRpb24gdHJpZ2dlcnMgcmVhbCBicmFpbiBlbmRvcnBoaW5zIHRoYXQgZWFzZSBtaWdyYWluZSBwYWluIGluIHRoZSBwbGFjZWJvIGFybVx1MjAxNHlldCBORVVSTy1YIGFsc28gc2xhc2hlZCBvYmplY3RpdmUgQ0dSUCBpbmZsYW1tYXRpb24gYnkgb3ZlciA2MCUsIHByb3ZpbmcgdHJ1ZSBwaGFybWFjb2xvZ2ljYWwgZWZmaWNhY3kuJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnaGVhZGFjaGVfcGxhY2VibycsXG4gICAgY29tcG91bmRDb2RlOiAnQ0FMTS0wOScsXG4gICAgY29uZGl0aW9uOiAnVGVuc2lvbiBIZWFkYWNoZScsXG4gICAgYmlvbWFya2VyTmFtZTogJ0VNRyBUZW5zaW9uICYgQ29ydGlzb2wnLFxuICAgIGJyaWVmOiAnVGVzdCB3aGV0aGVyIENBTE0tMDkgbG93ZXJzIG9iamVjdGl2ZSBtdXNjbGUtdGVuc2lvbiBiaW9tYXJrZXJzIG9yIGFjdHMgcHVyZWx5IHRocm91Z2ggZXhwZWN0YXRpb24uJyxcbiAgICBoYXNUcnVlRWZmaWNhY3k6IGZhbHNlLFxuICAgIHRydWVCaW9tYXJrZXJHYWluOiAzLFxuICAgIHRydWVTdWJqZWN0aXZlR2FpbjogMixcbiAgICBwbGFjZWJvU2Vuc2l0aXZpdHk6IDAuOTgsXG4gICAgc2NpZW5jZU5vdGU6XG4gICAgICAnQ2xhc3NpYyBQbGFjZWJvIEJyZWFrdGhyb3VnaDogU3Ryb25nIHRydXN0IGFuZCBjbGluaWNhbCByaXR1YWwgdHJpZ2dlcmVkIG1lYXN1cmFibGUgaW50ZXJuYWwgZW5kb3JwaGluIHBhaW4gcmVsaWVmIGluIEJPVEggYXJtcywgYnV0IENBTE0tMDkgc2hvd2VkIHplcm8gYWR2YW50YWdlIG92ZXIgc3VnYXIgcGlsbHMgb24gb2JqZWN0aXZlIGJpb21hcmtlcnMuJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnc3RyZXBfYW50aWJpb3RpYycsXG4gICAgY29tcG91bmRDb2RlOiAnQkFDVE8tQ0xFQU4nLFxuICAgIGNvbmRpdGlvbjogJ1N0cmVwIFBoYXJ5bmdpdGlzIChCYWN0ZXJpYWwpJyxcbiAgICBiaW9tYXJrZXJOYW1lOiAnQmFjdGVyaWFsIExvYWQgKENGVSBDbGVhcmFuY2UpJyxcbiAgICBicmllZjogJ01lYXN1cmUgYmFjdGVyaWFsIGNsZWFyYW5jZSB2cy4gdGhyb2F0IGNvbWZvcnQgaW4gYSByYW5kb21pemVkIGFudGliaW90aWMgY2xpbmljYWwgdHJpYWwuJyxcbiAgICBoYXNUcnVlRWZmaWNhY3k6IHRydWUsXG4gICAgdHJ1ZUJpb21hcmtlckdhaW46IDg0LFxuICAgIHRydWVTdWJqZWN0aXZlR2FpbjogMjgsXG4gICAgcGxhY2Vib1NlbnNpdGl2aXR5OiAwLjU1LFxuICAgIHNjaWVuY2VOb3RlOlxuICAgICAgJ1BsYWNlYm9zIGNhbiBkdWxsIHRocm9hdCBwYWluIHNsaWdodGx5IHZpYSBpbnRlcm5hbCBlbmRvcnBoaW5zLCBidXQgb25seSB0aGUgYWN0aXZlIGFudGliaW90aWMgY2xlYXJlZCB0aGUgYmFjdGVyaWFsIGxvYWQuIEV4cGVjdGF0aW9uIGNhbiBuZXZlciByZXBsYWNlIHJlYWwgYW50aWJpb3RpY3MuJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnYnJvbmNoaXRpc19pbmVydCcsXG4gICAgY29tcG91bmRDb2RlOiAnSEVSQkEtTUlTVCcsXG4gICAgY29uZGl0aW9uOiAnQmFjdGVyaWFsIEJyb25jaGl0aXMnLFxuICAgIGJpb21hcmtlck5hbWU6ICdQYXRob2dlbiBDb2xvbnkgQ2xlYXJhbmNlJyxcbiAgICBicmllZjogJ0RldGVybWluZSB3aGV0aGVyIEhFUkJBLU1JU1QgZWxpbWluYXRlcyBhaXJ3YXkgYmFjdGVyaWEgb3IgbWVyZWx5IHNvb3RoZXMgcGVyY2VpdmVkIGRpc2NvbWZvcnQuJyxcbiAgICBoYXNUcnVlRWZmaWNhY3k6IGZhbHNlLFxuICAgIHRydWVCaW9tYXJrZXJHYWluOiA0LFxuICAgIHRydWVTdWJqZWN0aXZlR2FpbjogNCxcbiAgICBwbGFjZWJvU2Vuc2l0aXZpdHk6IDAuNjUsXG4gICAgc2NpZW5jZU5vdGU6XG4gICAgICAnUGF0aWVudHMgcmVwb3J0ZWQgbWlsZCBzb290aGluZyBjb21mb3J0IGZyb20gdGhlIGNsaW5pY2FsIHJpdHVhbCwgeWV0IG9iamVjdGl2ZSBwYXRob2dlbiBsb2FkIHN0YXllZCB1bmNoYW5nZWQgaW4gYm90aCBjb2hvcnRzLiBBcHByb3ZpbmcgaW5lcnQgcmVtZWRpZXMgbGVhdmVzIGluZmVjdGlvbnMgdW50cmVhdGVkLicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2dsaW9tYV9vbmNvbG9neScsXG4gICAgY29tcG91bmRDb2RlOiAnT05DTy03JyxcbiAgICBjb25kaXRpb246ICdMb3ctR3JhZGUgR2xpb21hIChPbmNvbG9neSknLFxuICAgIGJpb21hcmtlck5hbWU6ICdNUkkgVHVtb3IgVm9sdW1lIFJlZHVjdGlvbicsXG4gICAgYnJpZWY6ICdBc3Nlc3MgTVJJIHR1bW9yIHNocmlua2FnZSBhbG9uZ3NpZGUgc3ViamVjdGl2ZSBwYWluIGFuZCBtb29kIHNjb3JlcyBpbiBhbiBvbmNvbG9neSB0cmlhbC4nLFxuICAgIGhhc1RydWVFZmZpY2FjeTogZmFsc2UsXG4gICAgdHJ1ZUJpb21hcmtlckdhaW46IDIsXG4gICAgdHJ1ZVN1YmplY3RpdmVHYWluOiAzLFxuICAgIHBsYWNlYm9TZW5zaXRpdml0eTogMC43MixcbiAgICBzY2llbmNlTm90ZTpcbiAgICAgICdDb21wYXNzaW9uYXRlIGNhcmUgYW5kIGV4cGVjdGF0aW9uIGdlbnVpbmVseSBpbXByb3ZlIHBhaW4gYW5kIHF1YWxpdHkgb2YgbGlmZSB2aWEgYnJhaW4gY2hlbWlzdHJ5XHUyMDE0YnV0IHBsYWNlYm9zIGNhbm5vdCBzaHJpbmsgdHVtb3JzLiBPYmplY3RpdmUgTVJJIGJpb21hcmtlcnMgY2F1Z2h0IHRoZSBsYWNrIG9mIGVmZmljYWN5LicsXG4gIH0sXG5dO1xuXG5jb25zdCBSQU5ET01fVEVNUExBVEVTOiBPbWl0PFRyaWFsQ2FzZSwgJ2lkJyB8ICdoYXNUcnVlRWZmaWNhY3knIHwgJ3RydWVCaW9tYXJrZXJHYWluJyB8ICd0cnVlU3ViamVjdGl2ZUdhaW4nPltdID0gW1xuICB7XG4gICAgY29tcG91bmRDb2RlOiAnQUxHTy00JyxcbiAgICBjb25kaXRpb246ICdQb3N0LU9wIFBhaW4gU3R1ZHknLFxuICAgIGJpb21hcmtlck5hbWU6ICdQcm9zdGFnbGFuZGluIEluZmxhbW1hdGlvbicsXG4gICAgYnJpZWY6ICdTZXBhcmF0ZSBhbmFsZ2VzaWMgcGhhcm1hY29sb2d5IGZyb20gZW5kb2dlbm91cyBlbmRvcnBoaW4gcGFpbiByZWxpZWYuJyxcbiAgICBwbGFjZWJvU2Vuc2l0aXZpdHk6IDAuOSxcbiAgICBzY2llbmNlTm90ZTpcbiAgICAgICdQYWluIHBlcmNlcHRpb24gaXMgaGlnaGx5IHJlc3BvbnNpdmUgdG8gYnJhaW4gZW5kb3JwaGluczsgZG91YmxlLWJsaW5kIGJpb21hcmtlciB0cmFja2luZyBpc29sYXRlcyB0cnVlIGRydWcgYWN0aW9uLicsXG4gIH0sXG4gIHtcbiAgICBjb21wb3VuZENvZGU6ICdDRVBILTEyJyxcbiAgICBjb25kaXRpb246ICdCYWN0ZXJpYWwgU2ludXNpdGlzJyxcbiAgICBiaW9tYXJrZXJOYW1lOiAnTWljcm9iaWFsIENsZWFyYW5jZSBBc3NheScsXG4gICAgYnJpZWY6ICdDb21wYXJlIHNpbnVzIGNvbWZvcnQgc2NvcmVzIGFnYWluc3Qgb2JqZWN0aXZlIGJhY3RlcmlhbCBjbGVhcmFuY2UuJyxcbiAgICBwbGFjZWJvU2Vuc2l0aXZpdHk6IDAuNTgsXG4gICAgc2NpZW5jZU5vdGU6XG4gICAgICAnT25seSBwaGFybWFjb2xvZ2ljYWxseSBhY3RpdmUgYW50aW1pY3JvYmlhbHMgZWxpbWluYXRlIGJhY3RlcmlhXHUyMDE0c3ViamVjdGl2ZSByZWxpZWYgYWxvbmUgaXMgbm90IGEgY3VyZS4nLFxuICB9LFxuICB7XG4gICAgY29tcG91bmRDb2RlOiAnQ1lUTy1WJyxcbiAgICBjb25kaXRpb246ICdTb2xpZCBUdW1vciBTdHVkeScsXG4gICAgYmlvbWFya2VyTmFtZTogJ0NUIFR1bW9yIFJlZ3Jlc3Npb24nLFxuICAgIGJyaWVmOiAnVmVyaWZ5IHdoZXRoZXIgQ1lUTy1WIHNocmlua3MgdHVtb3IgbWFzcyBiZXlvbmQgc3VwcG9ydGl2ZSBleHBlY3RhdGlvbiBjYXJlLicsXG4gICAgcGxhY2Vib1NlbnNpdGl2aXR5OiAwLjY1LFxuICAgIHNjaWVuY2VOb3RlOlxuICAgICAgJ1N1cHBvcnRpdmUgY2FyZSBib29zdHMgbW9vZCBhbmQgcGFpbiBjb250cm9sLCB3aGlsZSBvYmplY3RpdmUgb25jb2xvZ3kgaW1hZ2luZyBwcm92ZXMgd2hldGhlciBhIGRydWcgYWN0dWFsbHkgc2hyaW5rcyB0dW1vcnMuJyxcbiAgfSxcbiAge1xuICAgIGNvbXBvdW5kQ29kZTogJ1ZBU0MtOCcsXG4gICAgY29uZGl0aW9uOiAnSHlwZXJ0ZW5zaW9uIFRyaWFsJyxcbiAgICBiaW9tYXJrZXJOYW1lOiAnU3lzdG9saWMgQXJ0ZXJpYWwgRHJvcCcsXG4gICAgYnJpZWY6ICdDb21wYXJlIHBlcmNlaXZlZCBjYWxtIGFnYWluc3Qgb2JqZWN0aXZlIGFydGVyaWFsIHByZXNzdXJlIHJlZHVjdGlvbi4nLFxuICAgIHBsYWNlYm9TZW5zaXRpdml0eTogMC43LFxuICAgIHNjaWVuY2VOb3RlOlxuICAgICAgJ0ZlZWxpbmcgcmVsYXhlZCBkb2VzIG5vdCBndWFyYW50ZWUgYXJ0ZXJpYWwgcHJlc3N1cmUgZmVsbDsgYmxpbmRlZCBvYmplY3RpdmUgbWVhc3VyZW1lbnRzIGtlZXAgY2xpbmljYWwgc2NpZW5jZSBob25lc3QuJyxcbiAgfSxcbiAge1xuICAgIGNvbXBvdW5kQ29kZTogJ01ZQ08tMycsXG4gICAgY29uZGl0aW9uOiAnQWN1dGUgUG5ldW1vbmlhJyxcbiAgICBiaW9tYXJrZXJOYW1lOiAnUGF0aG9nZW4gTG9hZCBDbGVhcmFuY2UnLFxuICAgIGJyaWVmOiAnVGVzdCB3aGV0aGVyIE1ZQ08tMyBjbGVhcnMgbHVuZyBwYXRob2dlbnMgY29tcGFyZWQgdG8gc2FsaW5lIHBsYWNlYm8uJyxcbiAgICBwbGFjZWJvU2Vuc2l0aXZpdHk6IDAuNSxcbiAgICBzY2llbmNlTm90ZTpcbiAgICAgICdJbiBzZXJpb3VzIGJhY3RlcmlhbCBpbmZlY3Rpb25zLCBvYmplY3RpdmUgcGF0aG9nZW4gY2xlYXJhbmNlIGlzIGRlY2lzaXZlLicsXG4gIH0sXG5dO1xuXG5leHBvcnQgZnVuY3Rpb24gZ2VuZXJhdGVSYW5kb21pemVkVHJpYWxzKCk6IFRyaWFsQ2FzZVtdIHtcbiAgcmV0dXJuIFJBTkRPTV9URU1QTEFURVMubWFwKCh0cGwsIGlkeCkgPT4ge1xuICAgIGNvbnN0IGhhc1RydWVFZmZpY2FjeSA9IE1hdGgucmFuZG9tKCkgPCAwLjU7XG4gICAgcmV0dXJuIHtcbiAgICAgIC4uLnRwbCxcbiAgICAgIGlkOiBgcmFuZF8ke2lkeH1fJHtEYXRlLm5vdygpfWAsXG4gICAgICBoYXNUcnVlRWZmaWNhY3ksXG4gICAgICB0cnVlQmlvbWFya2VyR2FpbjogaGFzVHJ1ZUVmZmljYWN5ID8gNTggKyBNYXRoLnJvdW5kKE1hdGgucmFuZG9tKCkgKiAyNikgOiAyICsgTWF0aC5yb3VuZChNYXRoLnJhbmRvbSgpICogNSksXG4gICAgICB0cnVlU3ViamVjdGl2ZUdhaW46IGhhc1RydWVFZmZpY2FjeSA/IDIyICsgTWF0aC5yb3VuZChNYXRoLnJhbmRvbSgpICogMTgpIDogMSArIE1hdGgucm91bmQoTWF0aC5yYW5kb20oKSAqIDQpLFxuICAgIH07XG4gIH0pO1xufVxuIiwgImltcG9ydCBFdmVudEVtaXR0ZXIgZnJvbSAnZXZlbnRlbWl0dGVyMyc7XG5pbXBvcnQgeyBDQU1QQUlHTl9UUklBTFMsIGdlbmVyYXRlUmFuZG9taXplZFRyaWFscyB9IGZyb20gJy4uL2RhdGEvdHJpYWxzJztcbmltcG9ydCB0eXBlIHtcbiAgQWN0aXZlTGFiRXZlbnQsXG4gIEJlZHNpZGVUcnVzdCxcbiAgQmxpbmRQcm90b2NvbCxcbiAgQ2xpbmljYWxSaXR1YWwsXG4gIENvaG9ydFBhdGllbnQsXG4gIENvbnRleHRTZXR0aW5ncyxcbiAgRW5naW5lU25hcHNob3QsXG4gIEZlZWRiYWNrRGF0YSxcbiAgR2FtZVNjcmVlbixcbiAgTGFiRXZlbnRUeXBlLFxuICBUcmlhbENhc2UsXG4gIFRyaWFsUGhhc2UsXG4gIFRyaWFsUmVzdWx0cyxcbn0gZnJvbSAnLi4vdHlwZXMnO1xuXG5leHBvcnQgaW50ZXJmYWNlIEVuZ2luZUV2ZW50cyB7XG4gIGNoYW5nZTogKHNuYXBzaG90OiBFbmdpbmVTbmFwc2hvdCkgPT4gdm9pZDtcbiAgc2Z4OiAobmFtZTogJ2NsaWNrJyB8ICd2aWFsJyB8ICdjaGltZScgfCAnYnJlYWt0aHJvdWdoJyB8ICdhbGVydCcgfCAnc3VjY2VzcycgfCAnZXJyb3InKSA9PiB2b2lkO1xuICBwdWxzZTogKGtpbmQ6ICdzZWFsJyB8ICdkb3NlJyB8ICdldmVudF9vaycgfCAndW5ibGluZCcsIHBvZElkPzogbnVtYmVyKSA9PiB2b2lkO1xufVxuXG5jb25zdCBUUklBTF9EVVJBVElPTl9TRUMgPSA5LjU7XG5cbmV4cG9ydCBjbGFzcyBUcmlhbEVuZ2luZSBleHRlbmRzIEV2ZW50RW1pdHRlcjxFbmdpbmVFdmVudHM+IHtcbiAgcHJpdmF0ZSBzY3JlZW46IEdhbWVTY3JlZW4gPSAndGl0bGUnO1xuICBwcml2YXRlIHBoYXNlOiBUcmlhbFBoYXNlID0gJ3RpdGxlJztcbiAgcHJpdmF0ZSB0cmlhbHM6IFRyaWFsQ2FzZVtdID0gWy4uLkNBTVBBSUdOX1RSSUFMU107XG4gIHByaXZhdGUgY2FzZUluZGV4ID0gMDtcbiAgcHJpdmF0ZSByYW5kb21pemVkTW9kZSA9IGZhbHNlO1xuXG4gIHByaXZhdGUgc2NvcmUgPSAwO1xuICBwcml2YXRlIGJlc3RTY29yZSA9IDA7XG4gIHByaXZhdGUgY29ycmVjdFZlcmRpY3RzID0gMDtcbiAgcHJpdmF0ZSB2ZXJkaWN0c1N1Ym1pdHRlZCA9IDA7XG4gIHByaXZhdGUgcGxhY2Vib0luc2lnaHRzID0gMDtcblxuICBwcml2YXRlIGNvbnRleHQ6IENvbnRleHRTZXR0aW5ncyA9IHtcbiAgICBiZWRzaWRlVHJ1c3Q6ICdzdGFuZGFyZCcsXG4gICAgY2xpbmljYWxSaXR1YWw6ICdjYXBzdWxlJyxcbiAgICBibGluZFByb3RvY29sOiAnc3RyaWN0JyxcbiAgfTtcblxuICBwcml2YXRlIGlzU2VhbGVkID0gZmFsc2U7XG4gIHByaXZhdGUgYWxwaGFJc0FjdGl2ZSA9IHRydWU7XG4gIHByaXZhdGUgcHJvZ3Jlc3MgPSAwO1xuICBwcml2YXRlIGVsYXBzZWRJblRyaWFsID0gMDtcbiAgcHJpdmF0ZSBwYXRpZW50czogQ29ob3J0UGF0aWVudFtdID0gW107XG4gIHByaXZhdGUgYWN0aXZlRXZlbnQ6IEFjdGl2ZUxhYkV2ZW50IHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgc2NoZWR1bGVkRXZlbnRzOiB7IGF0UHJvZ3Jlc3M6IG51bWJlcjsgdHlwZTogTGFiRXZlbnRUeXBlOyB0cmlnZ2VyZWQ6IGJvb2xlYW4gfVtdID0gW107XG4gIHByaXZhdGUgcmVzdWx0czogVHJpYWxSZXN1bHRzIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgbGFzdEZlZWRiYWNrOiBGZWVkYmFja0RhdGEgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBub2NlYm9QZW5hbHR5ID0gMDtcbiAgcHJpdmF0ZSBicmVha3Rocm91Z2hCb29zdCA9IDA7XG4gIHByaXZhdGUgcGF1c2VkID0gZmFsc2U7XG5cbiAgY29uc3RydWN0b3IoaW5pdGlhbEJlc3RTY29yZSA9IDApIHtcbiAgICBzdXBlcigpO1xuICAgIHRoaXMuYmVzdFNjb3JlID0gTnVtYmVyLmlzRmluaXRlKGluaXRpYWxCZXN0U2NvcmUpID8gaW5pdGlhbEJlc3RTY29yZSA6IDA7XG4gICAgdGhpcy5pbml0Q29ob3J0KCk7XG4gIH1cblxuICBzZXRCZXN0U2NvcmUoYmVzdDogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKE51bWJlci5pc0Zpbml0ZShiZXN0KSAmJiBiZXN0ID4gdGhpcy5iZXN0U2NvcmUpIHtcbiAgICAgIHRoaXMuYmVzdFNjb3JlID0gYmVzdDtcbiAgICAgIHRoaXMuZW1pdENoYW5nZSgpO1xuICAgIH1cbiAgfVxuXG4gIGdldEJlc3RTY29yZSgpOiBudW1iZXIge1xuICAgIHJldHVybiB0aGlzLmJlc3RTY29yZTtcbiAgfVxuXG4gIHByaXZhdGUgZ2V0Q3VycmVudENhc2UoKTogVHJpYWxDYXNlIHtcbiAgICByZXR1cm4gdGhpcy50cmlhbHNbTWF0aC5taW4odGhpcy5jYXNlSW5kZXgsIHRoaXMudHJpYWxzLmxlbmd0aCAtIDEpXSB8fCBDQU1QQUlHTl9UUklBTFNbMF07XG4gIH1cblxuICBwcml2YXRlIGluaXRDb2hvcnQoKTogdm9pZCB7XG4gICAgdGhpcy5wYXRpZW50cyA9IFtdO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgODsgaSsrKSB7XG4gICAgICBjb25zdCBhcm06ICdhbHBoYScgfCAnYmV0YScgPSBpIDwgNCA/ICdhbHBoYScgOiAnYmV0YSc7XG4gICAgICBjb25zdCBpc0FjdGl2ZSA9IGFybSA9PT0gJ2FscGhhJyA/IHRoaXMuYWxwaGFJc0FjdGl2ZSA6ICF0aGlzLmFscGhhSXNBY3RpdmU7XG4gICAgICB0aGlzLnBhdGllbnRzLnB1c2goe1xuICAgICAgICBpZDogaSxcbiAgICAgICAgYXJtLFxuICAgICAgICBpc0FjdGl2ZSxcbiAgICAgICAgc3ViamVjdGl2ZVJlbGllZjogMCxcbiAgICAgICAgb2JqZWN0aXZlSW1wcm92ZW1lbnQ6IDAsXG4gICAgICAgIGVuZG9ycGhpbkxldmVsOiAxMixcbiAgICAgICAgYW54aWV0eUxldmVsOiA4LFxuICAgICAgICBoaWdobGlnaHRlZDogZmFsc2UsXG4gICAgICB9KTtcbiAgICB9XG4gIH1cblxuICBzdGFydENhbXBhaWduKCk6IHZvaWQge1xuICAgIHRoaXMucmFuZG9taXplZE1vZGUgPSBmYWxzZTtcbiAgICB0aGlzLnRyaWFscyA9IFsuLi5DQU1QQUlHTl9UUklBTFNdO1xuICAgIHRoaXMuYmVnaW5OZXdSdW4oKTtcbiAgfVxuXG4gIHN0YXJ0UmFuZG9taXplZE1vZGUoKTogdm9pZCB7XG4gICAgdGhpcy5yYW5kb21pemVkTW9kZSA9IHRydWU7XG4gICAgdGhpcy50cmlhbHMgPSBnZW5lcmF0ZVJhbmRvbWl6ZWRUcmlhbHMoKTtcbiAgICB0aGlzLmJlZ2luTmV3UnVuKCk7XG4gIH1cblxuICBwcml2YXRlIGJlZ2luTmV3UnVuKCk6IHZvaWQge1xuICAgIHRoaXMuc2NyZWVuID0gJ3BsYXlpbmcnO1xuICAgIHRoaXMuY2FzZUluZGV4ID0gMDtcbiAgICB0aGlzLnNjb3JlID0gMDtcbiAgICB0aGlzLmNvcnJlY3RWZXJkaWN0cyA9IDA7XG4gICAgdGhpcy52ZXJkaWN0c1N1Ym1pdHRlZCA9IDA7XG4gICAgdGhpcy5wbGFjZWJvSW5zaWdodHMgPSAwO1xuICAgIHRoaXMuc2V0dXBDdXJyZW50Q2FzZSgpO1xuICAgIHRoaXMuZW1pdCgnc2Z4JywgJ2NoaW1lJyk7XG4gICAgdGhpcy5lbWl0Q2hhbmdlKCk7XG4gIH1cblxuICBwcml2YXRlIHNldHVwQ3VycmVudENhc2UoKTogdm9pZCB7XG4gICAgdGhpcy5waGFzZSA9ICdzZXR1cCc7XG4gICAgdGhpcy5pc1NlYWxlZCA9IGZhbHNlO1xuICAgIHRoaXMuYWxwaGFJc0FjdGl2ZSA9IE1hdGgucmFuZG9tKCkgPCAwLjU7XG4gICAgdGhpcy5wcm9ncmVzcyA9IDA7XG4gICAgdGhpcy5lbGFwc2VkSW5UcmlhbCA9IDA7XG4gICAgdGhpcy5hY3RpdmVFdmVudCA9IG51bGw7XG4gICAgdGhpcy5yZXN1bHRzID0gbnVsbDtcbiAgICB0aGlzLmxhc3RGZWVkYmFjayA9IG51bGw7XG4gICAgdGhpcy5ub2NlYm9QZW5hbHR5ID0gMDtcbiAgICB0aGlzLmJyZWFrdGhyb3VnaEJvb3N0ID0gMDtcbiAgICB0aGlzLmluaXRDb2hvcnQoKTtcbiAgfVxuXG4gIHNldEJlZHNpZGVUcnVzdCh0cnVzdDogQmVkc2lkZVRydXN0KTogdm9pZCB7XG4gICAgaWYgKHRoaXMucGhhc2UgIT09ICdzZXR1cCcpIHJldHVybjtcbiAgICB0aGlzLmNvbnRleHQuYmVkc2lkZVRydXN0ID0gdHJ1c3Q7XG4gICAgdGhpcy5lbWl0KCdzZngnLCAnY2xpY2snKTtcbiAgICB0aGlzLmVtaXRDaGFuZ2UoKTtcbiAgfVxuXG4gIHNldENsaW5pY2FsUml0dWFsKHJpdHVhbDogQ2xpbmljYWxSaXR1YWwpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5waGFzZSAhPT0gJ3NldHVwJykgcmV0dXJuO1xuICAgIHRoaXMuY29udGV4dC5jbGluaWNhbFJpdHVhbCA9IHJpdHVhbDtcbiAgICB0aGlzLmVtaXQoJ3NmeCcsICdjbGljaycpO1xuICAgIHRoaXMuZW1pdENoYW5nZSgpO1xuICB9XG5cbiAgc2V0QmxpbmRQcm90b2NvbChwcm90b2NvbDogQmxpbmRQcm90b2NvbCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnBoYXNlICE9PSAnc2V0dXAnKSByZXR1cm47XG4gICAgdGhpcy5jb250ZXh0LmJsaW5kUHJvdG9jb2wgPSBwcm90b2NvbDtcbiAgICB0aGlzLmVtaXQoJ3NmeCcsICdjbGljaycpO1xuICAgIHRoaXMuZW1pdENoYW5nZSgpO1xuICB9XG5cbiAgc2VhbEFuZFJhbmRvbWl6ZSgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5waGFzZSAhPT0gJ3NldHVwJykgcmV0dXJuO1xuICAgIHRoaXMuaXNTZWFsZWQgPSB0cnVlO1xuICAgIHRoaXMuYWxwaGFJc0FjdGl2ZSA9IE1hdGgucmFuZG9tKCkgPCAwLjU7XG4gICAgdGhpcy5pbml0Q29ob3J0KCk7XG4gICAgdGhpcy5lbWl0KCdzZngnLCAndmlhbCcpO1xuICAgIHRoaXMuZW1pdCgncHVsc2UnLCAnc2VhbCcpO1xuICAgIHRoaXMuZW1pdENoYW5nZSgpO1xuICB9XG5cbiAgcnVuVHJpYWwoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMucGhhc2UgIT09ICdzZXR1cCcpIHJldHVybjtcbiAgICBpZiAoIXRoaXMuaXNTZWFsZWQpIHtcbiAgICAgIHRoaXMuc2VhbEFuZFJhbmRvbWl6ZSgpO1xuICAgIH1cbiAgICB0aGlzLnBoYXNlID0gJ3J1bm5pbmcnO1xuICAgIHRoaXMucHJvZ3Jlc3MgPSAwO1xuICAgIHRoaXMuZWxhcHNlZEluVHJpYWwgPSAwO1xuICAgIHRoaXMuYWN0aXZlRXZlbnQgPSBudWxsO1xuICAgIHRoaXMubm9jZWJvUGVuYWx0eSA9IDA7XG4gICAgdGhpcy5icmVha3Rocm91Z2hCb29zdCA9IDA7XG4gICAgdGhpcy5idWlsZEV2ZW50U2NoZWR1bGUoKTtcbiAgICB0aGlzLmVtaXQoJ3NmeCcsICd2aWFsJyk7XG4gICAgdGhpcy5lbWl0KCdwdWxzZScsICdkb3NlJyk7XG4gICAgdGhpcy5lbWl0Q2hhbmdlKCk7XG4gIH1cblxuICBwcml2YXRlIGJ1aWxkRXZlbnRTY2hlZHVsZSgpOiB2b2lkIHtcbiAgICBjb25zdCBjID0gdGhpcy5nZXRDdXJyZW50Q2FzZSgpO1xuICAgIGNvbnN0IGV2ZW50czogeyBhdFByb2dyZXNzOiBudW1iZXI7IHR5cGU6IExhYkV2ZW50VHlwZTsgdHJpZ2dlcmVkOiBib29sZWFuIH1bXSA9IFtdO1xuXG4gICAgLy8gTG9vc2UgYmxpbmRpbmcgYWxtb3N0IGFsd2F5cyB0cmlnZ2VycyBhbiBhY3RpdmUgdW5ibGluZGluZyBpbmNpZGVudDsgc3RyaWN0IG1vZGUgdHJpZ2dlcnMgb24gbGF0ZXIgdHJpYWxzIHRvb1xuICAgIGNvbnN0IHVuYmxpbmRMaWtlbHkgPVxuICAgICAgdGhpcy5jb250ZXh0LmJsaW5kUHJvdG9jb2wgPT09ICdsb29zZScgfHwgdGhpcy5jYXNlSW5kZXggPT09IDIgfHwgdGhpcy5jYXNlSW5kZXggPT09IDQ7XG5cbiAgICBpZiAodGhpcy5jYXNlSW5kZXggPT09IDApIHtcbiAgICAgIGV2ZW50cy5wdXNoKHsgYXRQcm9ncmVzczogMC4zNiwgdHlwZTogJ2JyZWFrdGhyb3VnaCcsIHRyaWdnZXJlZDogZmFsc2UgfSk7XG4gICAgICBpZiAodGhpcy5jb250ZXh0LmJsaW5kUHJvdG9jb2wgPT09ICdsb29zZScpIHtcbiAgICAgICAgZXZlbnRzLnB1c2goeyBhdFByb2dyZXNzOiAwLjY4LCB0eXBlOiAndW5ibGluZGluZycsIHRyaWdnZXJlZDogZmFsc2UgfSk7XG4gICAgICB9XG4gICAgfSBlbHNlIGlmICh0aGlzLmNhc2VJbmRleCA9PT0gMSkge1xuICAgICAgZXZlbnRzLnB1c2goeyBhdFByb2dyZXNzOiAwLjMsIHR5cGU6ICdicmVha3Rocm91Z2gnLCB0cmlnZ2VyZWQ6IGZhbHNlIH0pO1xuICAgICAgZXZlbnRzLnB1c2goeyBhdFByb2dyZXNzOiAwLjY2LCB0eXBlOiAnbm9jZWJvJywgdHJpZ2dlcmVkOiBmYWxzZSB9KTtcbiAgICB9IGVsc2UgaWYgKHRoaXMuY2FzZUluZGV4ID09PSAyKSB7XG4gICAgICBldmVudHMucHVzaCh7IGF0UHJvZ3Jlc3M6IDAuMzQsIHR5cGU6ICd1bmJsaW5kaW5nJywgdHJpZ2dlcmVkOiBmYWxzZSB9KTtcbiAgICAgIGV2ZW50cy5wdXNoKHsgYXRQcm9ncmVzczogMC42OCwgdHlwZTogJ25vY2VibycsIHRyaWdnZXJlZDogZmFsc2UgfSk7XG4gICAgfSBlbHNlIGlmICh0aGlzLmNhc2VJbmRleCA9PT0gMykge1xuICAgICAgZXZlbnRzLnB1c2goeyBhdFByb2dyZXNzOiAwLjMyLCB0eXBlOiAnbm9jZWJvJywgdHJpZ2dlcmVkOiBmYWxzZSB9KTtcbiAgICAgIGlmICh0aGlzLmNvbnRleHQuYmxpbmRQcm90b2NvbCA9PT0gJ2xvb3NlJykge1xuICAgICAgICBldmVudHMucHVzaCh7IGF0UHJvZ3Jlc3M6IDAuNjYsIHR5cGU6ICd1bmJsaW5kaW5nJywgdHJpZ2dlcmVkOiBmYWxzZSB9KTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGV2ZW50cy5wdXNoKHsgYXRQcm9ncmVzczogMC42NiwgdHlwZTogJ2JyZWFrdGhyb3VnaCcsIHRyaWdnZXJlZDogZmFsc2UgfSk7XG4gICAgICB9XG4gICAgfSBlbHNlIHtcbiAgICAgIGV2ZW50cy5wdXNoKHsgYXRQcm9ncmVzczogMC4zLCB0eXBlOiB1bmJsaW5kTGlrZWx5ID8gJ3VuYmxpbmRpbmcnIDogJ25vY2VibycsIHRyaWdnZXJlZDogZmFsc2UgfSk7XG4gICAgICBldmVudHMucHVzaCh7IGF0UHJvZ3Jlc3M6IDAuNjUsIHR5cGU6IGMucGxhY2Vib1NlbnNpdGl2aXR5ID4gMC42ID8gJ2JyZWFrdGhyb3VnaCcgOiAnbm9jZWJvJywgdHJpZ2dlcmVkOiBmYWxzZSB9KTtcbiAgICB9XG5cbiAgICB0aGlzLnNjaGVkdWxlZEV2ZW50cyA9IGV2ZW50cztcbiAgfVxuXG4gIHByaXZhdGUgc3Bhd25FdmVudCh0eXBlOiBMYWJFdmVudFR5cGUpOiB2b2lkIHtcbiAgICBjb25zdCBwbGFjZWJvUG9kcyA9IHRoaXMucGF0aWVudHMuZmlsdGVyKChwKSA9PiAhcC5pc0FjdGl2ZSk7XG4gICAgY29uc3QgdGFyZ2V0UG9kID1cbiAgICAgIHR5cGUgPT09ICdicmVha3Rocm91Z2gnICYmIHBsYWNlYm9Qb2RzLmxlbmd0aCA+IDBcbiAgICAgICAgPyBwbGFjZWJvUG9kc1tNYXRoLmZsb29yKE1hdGgucmFuZG9tKCkgKiBwbGFjZWJvUG9kcy5sZW5ndGgpXS5pZFxuICAgICAgICA6IE1hdGguZmxvb3IoTWF0aC5yYW5kb20oKSAqIHRoaXMucGF0aWVudHMubGVuZ3RoKTtcblxuICAgIHRoaXMucGF0aWVudHMuZm9yRWFjaCgocCkgPT4ge1xuICAgICAgcC5oaWdobGlnaHRlZCA9IHAuaWQgPT09IHRhcmdldFBvZDtcbiAgICB9KTtcblxuICAgIGlmICh0eXBlID09PSAndW5ibGluZGluZycpIHtcbiAgICAgIHRoaXMuYWN0aXZlRXZlbnQgPSB7XG4gICAgICAgIHR5cGUsXG4gICAgICAgIHRpdGxlOiAnQUNUSVZFIFVOQkxJTkRJTkcgQUxFUlQnLFxuICAgICAgICBkZXNjcmlwdGlvbjogYExhYmVsIHNtdWRnZSBvbiBQb2QgIyR7dGFyZ2V0UG9kICsgMX0gXHUyMDE0IHN0YWZmIHNwb3R0ZWQgdmlhbCBjb2xvciEgUmUtc2VhbCBiZWZvcmUgYmlhcyBza2V3cyByZXN1bHRzLmAsXG4gICAgICAgIGFjdGlvbkxhYmVsOiAnUmUtU2VhbCBCbGluZCcsXG4gICAgICAgIHRhcmdldFBvZElkOiB0YXJnZXRQb2QsXG4gICAgICAgIHRpbWVSZW1haW5pbmc6IDUuNSxcbiAgICAgICAgZHVyYXRpb246IDUuNSxcbiAgICAgIH07XG4gICAgICB0aGlzLmVtaXQoJ3NmeCcsICdhbGVydCcpO1xuICAgIH0gZWxzZSBpZiAodHlwZSA9PT0gJ2JyZWFrdGhyb3VnaCcpIHtcbiAgICAgIHRoaXMuYnJlYWt0aHJvdWdoQm9vc3QgPSAxNjtcbiAgICAgIHRoaXMuYWN0aXZlRXZlbnQgPSB7XG4gICAgICAgIHR5cGUsXG4gICAgICAgIHRpdGxlOiAnUExBQ0VCTyBCUkVBS1RIUk9VR0gnLFxuICAgICAgICBkZXNjcmlwdGlvbjogYFBvZCAjJHt0YXJnZXRQb2QgKyAxfSB0cmlnZ2VyZWQgYW4gaW50ZXJuYWwgZW5kb3JwaGluIHN1cmdlIG9uIGEgc3VnYXIgcGlsbCEgTG9nIHRoaXMgZmluZGluZy5gLFxuICAgICAgICBhY3Rpb25MYWJlbDogJ0xvZyBTdXJnZSAoKzUwKScsXG4gICAgICAgIHRhcmdldFBvZElkOiB0YXJnZXRQb2QsXG4gICAgICAgIHRpbWVSZW1haW5pbmc6IDUuMixcbiAgICAgICAgZHVyYXRpb246IDUuMixcbiAgICAgIH07XG4gICAgICB0aGlzLmVtaXQoJ3NmeCcsICdicmVha3Rocm91Z2gnKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5ub2NlYm9QZW5hbHR5ID0gMTg7XG4gICAgICB0aGlzLmFjdGl2ZUV2ZW50ID0ge1xuICAgICAgICB0eXBlLFxuICAgICAgICB0aXRsZTogJ05PQ0VCTyBQQU5JQyBERVRFQ1RFRCcsXG4gICAgICAgIGRlc2NyaXB0aW9uOiBgQW54aWV0eSBzcHJlYWRpbmcgZnJvbSBQb2QgIyR7dGFyZ2V0UG9kICsgMX0gXHUyMDE0IG1pbGQgc2lkZSBlZmZlY3RzIGFtcGxpZnlpbmcgYWNyb3NzIGNvaG9ydCFgLFxuICAgICAgICBhY3Rpb25MYWJlbDogJ1JlYXNzdXJlIENvaG9ydCcsXG4gICAgICAgIHRhcmdldFBvZElkOiB0YXJnZXRQb2QsXG4gICAgICAgIHRpbWVSZW1haW5pbmc6IDUuMixcbiAgICAgICAgZHVyYXRpb246IDUuMixcbiAgICAgIH07XG4gICAgICB0aGlzLmVtaXQoJ3NmeCcsICdhbGVydCcpO1xuICAgIH1cbiAgICB0aGlzLmVtaXRDaGFuZ2UoKTtcbiAgfVxuXG4gIHJlc29sdmVFdmVudChwb2RJZD86IG51bWJlcik6IHZvaWQge1xuICAgIGlmICh0aGlzLnBoYXNlICE9PSAncnVubmluZycgfHwgIXRoaXMuYWN0aXZlRXZlbnQpIHJldHVybjtcbiAgICBpZiAocG9kSWQgIT09IHVuZGVmaW5lZCAmJiBwb2RJZCAhPT0gdGhpcy5hY3RpdmVFdmVudC50YXJnZXRQb2RJZCkge1xuICAgICAgLy8gQWxsb3cgY2xpY2tpbmcgYW55IHBvZCBvciB0aGUgYWN0aW9uIGJ1dHRvbiB0byByZXNvbHZlIGdyYWNlZnVsbHlcbiAgICB9XG4gICAgY29uc3QgZXYgPSB0aGlzLmFjdGl2ZUV2ZW50O1xuICAgIHRoaXMuYWN0aXZlRXZlbnQgPSBudWxsO1xuICAgIHRoaXMucGF0aWVudHMuZm9yRWFjaCgocCkgPT4gKHAuaGlnaGxpZ2h0ZWQgPSBmYWxzZSkpO1xuXG4gICAgaWYgKGV2LnR5cGUgPT09ICd1bmJsaW5kaW5nJykge1xuICAgICAgdGhpcy5zY29yZSArPSAzNTtcbiAgICAgIHRoaXMuZW1pdCgnc2Z4JywgJ3ZpYWwnKTtcbiAgICB9IGVsc2UgaWYgKGV2LnR5cGUgPT09ICdicmVha3Rocm91Z2gnKSB7XG4gICAgICB0aGlzLnNjb3JlICs9IDUwO1xuICAgICAgdGhpcy5wbGFjZWJvSW5zaWdodHMgKz0gMTtcbiAgICAgIHRoaXMuZW1pdCgnc2Z4JywgJ2NoaW1lJyk7XG4gICAgfSBlbHNlIGlmIChldi50eXBlID09PSAnbm9jZWJvJykge1xuICAgICAgdGhpcy5ub2NlYm9QZW5hbHR5ID0gTWF0aC5tYXgoMCwgdGhpcy5ub2NlYm9QZW5hbHR5IC0gMTQpO1xuICAgICAgdGhpcy5zY29yZSArPSAzNTtcbiAgICAgIHRoaXMuZW1pdCgnc2Z4JywgJ2NoaW1lJyk7XG4gICAgfVxuXG4gICAgaWYgKHRoaXMuc2NvcmUgPiB0aGlzLmJlc3RTY29yZSkgdGhpcy5iZXN0U2NvcmUgPSB0aGlzLnNjb3JlO1xuICAgIHRoaXMuZW1pdCgncHVsc2UnLCAnZXZlbnRfb2snLCBldi50YXJnZXRQb2RJZCk7XG4gICAgdGhpcy5lbWl0Q2hhbmdlKCk7XG4gIH1cblxuICBzdGVwKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5wYXVzZWQgfHwgdGhpcy5waGFzZSAhPT0gJ3J1bm5pbmcnKSByZXR1cm47XG4gICAgY29uc3QgY2xhbXBlZER0ID0gTWF0aC5taW4oTWF0aC5tYXgoZHQsIDApLCAwLjEpO1xuICAgIHRoaXMuZWxhcHNlZEluVHJpYWwgKz0gY2xhbXBlZER0O1xuICAgIHRoaXMucHJvZ3Jlc3MgPSBNYXRoLm1pbigxLCB0aGlzLmVsYXBzZWRJblRyaWFsIC8gVFJJQUxfRFVSQVRJT05fU0VDKTtcblxuICAgIC8vIENoZWNrIHNjaGVkdWxlZCBldmVudHNcbiAgICBpZiAoIXRoaXMuYWN0aXZlRXZlbnQpIHtcbiAgICAgIGNvbnN0IG5leHRFdiA9IHRoaXMuc2NoZWR1bGVkRXZlbnRzLmZpbmQoKGUpID0+ICFlLnRyaWdnZXJlZCAmJiB0aGlzLnByb2dyZXNzID49IGUuYXRQcm9ncmVzcyk7XG4gICAgICBpZiAobmV4dEV2KSB7XG4gICAgICAgIG5leHRFdi50cmlnZ2VyZWQgPSB0cnVlO1xuICAgICAgICB0aGlzLnNwYXduRXZlbnQobmV4dEV2LnR5cGUpO1xuICAgICAgfVxuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmFjdGl2ZUV2ZW50LnRpbWVSZW1haW5pbmcgLT0gY2xhbXBlZER0O1xuICAgICAgaWYgKHRoaXMuYWN0aXZlRXZlbnQudGltZVJlbWFpbmluZyA8PSAwKSB7XG4gICAgICAgIGNvbnN0IGV4cGlyZWQgPSB0aGlzLmFjdGl2ZUV2ZW50O1xuICAgICAgICB0aGlzLmFjdGl2ZUV2ZW50ID0gbnVsbDtcbiAgICAgICAgdGhpcy5wYXRpZW50cy5mb3JFYWNoKChwKSA9PiAocC5oaWdobGlnaHRlZCA9IGZhbHNlKSk7XG5cbiAgICAgICAgaWYgKGV4cGlyZWQudHlwZSA9PT0gJ3VuYmxpbmRpbmcnKSB7XG4gICAgICAgICAgLy8gU3R1ZHkgY29tcHJvbWlzZWQhIEZvcmNlIHJlcnVuIVxuICAgICAgICAgIHRoaXMudHJpZ2dlckNvbXByb21pc2VkU3R1ZHkoKTtcbiAgICAgICAgICByZXR1cm47XG4gICAgICAgIH0gZWxzZSBpZiAoZXhwaXJlZC50eXBlID09PSAnbm9jZWJvJykge1xuICAgICAgICAgIHRoaXMubm9jZWJvUGVuYWx0eSA9IDI0O1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuXG4gICAgdGhpcy51cGRhdGVQYXRpZW50TWV0cmljcygpO1xuXG4gICAgaWYgKHRoaXMucHJvZ3Jlc3MgPj0gMSkge1xuICAgICAgLy8gQ2xlYXIgYW55IGxpbmdlcmluZyBub24tdW5ibGluZGluZyBldmVudFxuICAgICAgaWYgKHRoaXMuYWN0aXZlRXZlbnQ/LnR5cGUgPT09ICd1bmJsaW5kaW5nJykge1xuICAgICAgICB0aGlzLmFjdGl2ZUV2ZW50ID0gbnVsbDtcbiAgICAgICAgdGhpcy50cmlnZ2VyQ29tcHJvbWlzZWRTdHVkeSgpO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICB0aGlzLmFjdGl2ZUV2ZW50ID0gbnVsbDtcbiAgICAgIHRoaXMucGF0aWVudHMuZm9yRWFjaCgocCkgPT4gKHAuaGlnaGxpZ2h0ZWQgPSBmYWxzZSkpO1xuICAgICAgdGhpcy5maW5hbGl6ZVRyaWFsUmVzdWx0cygpO1xuICAgICAgdGhpcy5waGFzZSA9ICdyZWFkeV90b191bmJsaW5kJztcbiAgICAgIHRoaXMuZW1pdCgnc2Z4JywgJ2NoaW1lJyk7XG4gICAgICB0aGlzLmVtaXRDaGFuZ2UoKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICB0aGlzLmVtaXRDaGFuZ2UoKTtcbiAgfVxuXG4gIHByaXZhdGUgZ2V0RXhwZWN0YXRpb25TdHJlbmd0aCgpOiBudW1iZXIge1xuICAgIGxldCBiYXNlID0gMjQ7XG4gICAgaWYgKHRoaXMuY29udGV4dC5iZWRzaWRlVHJ1c3QgPT09ICd3YXJtJykgYmFzZSArPSAyMjtcbiAgICBpZiAodGhpcy5jb250ZXh0LmNsaW5pY2FsUml0dWFsID09PSAnYnJhbmRlZF9pdicpIGJhc2UgKz0gMTg7XG4gICAgcmV0dXJuIGJhc2U7XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZVBhdGllbnRNZXRyaWNzKCk6IHZvaWQge1xuICAgIGNvbnN0IGMgPSB0aGlzLmdldEN1cnJlbnRDYXNlKCk7XG4gICAgY29uc3QgZXhwZWN0YXRpb24gPSB0aGlzLmdldEV4cGVjdGF0aW9uU3RyZW5ndGgoKTtcbiAgICBjb25zdCBlYXNlID0gMSAtIE1hdGgucG93KDEgLSB0aGlzLnByb2dyZXNzLCAyLjEpO1xuXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCB0aGlzLnBhdGllbnRzLmxlbmd0aDsgaSsrKSB7XG4gICAgICBjb25zdCBwID0gdGhpcy5wYXRpZW50c1tpXTtcbiAgICAgIC8vIERldGVybWluaXN0aWMgcGVyLXBhdGllbnQgbmF0dXJhbCB2YXJpYW5jZVxuICAgICAgY29uc3Qgaml0dGVyID0gKChpICogMTcgKyB0aGlzLmNhc2VJbmRleCAqIDcpICUgMTEpIC0gNTsgLy8gLTUuLis1XG5cbiAgICAgIGNvbnN0IGVuZG9ycGhpblRhcmdldCA9IE1hdGgubWluKFxuICAgICAgICA5NixcbiAgICAgICAgTWF0aC5tYXgoXG4gICAgICAgICAgMTUsXG4gICAgICAgICAgZXhwZWN0YXRpb24gKiBjLnBsYWNlYm9TZW5zaXRpdml0eSArIChwLmlzQWN0aXZlID8gNCA6IHRoaXMuYnJlYWt0aHJvdWdoQm9vc3QgKiAwLjUpICsgaml0dGVyXG4gICAgICAgIClcbiAgICAgICk7XG4gICAgICBjb25zdCBzdWJqUGxhY2VibyA9IE1hdGgubWF4KFxuICAgICAgICA2LFxuICAgICAgICBleHBlY3RhdGlvbiAqIGMucGxhY2Vib1NlbnNpdGl2aXR5ICogMC45MiArIChwLmlzQWN0aXZlID8gMCA6IHRoaXMuYnJlYWt0aHJvdWdoQm9vc3QgKiAwLjQ1KSAtIHRoaXMubm9jZWJvUGVuYWx0eSAqIDAuNTUgKyBqaXR0ZXJcbiAgICAgICk7XG4gICAgICBjb25zdCBzdWJqVGFyZ2V0ID0gTWF0aC5taW4oXG4gICAgICAgIDk2LFxuICAgICAgICBNYXRoLm1heCg1LCBzdWJqUGxhY2VibyArIChwLmlzQWN0aXZlID8gYy50cnVlU3ViamVjdGl2ZUdhaW4gOiAwKSlcbiAgICAgICk7XG5cbiAgICAgIGNvbnN0IG9ialRhcmdldCA9IE1hdGgubWluKFxuICAgICAgICA5NixcbiAgICAgICAgTWF0aC5tYXgoXG4gICAgICAgICAgMixcbiAgICAgICAgICAocC5pc0FjdGl2ZSA/IGMudHJ1ZUJpb21hcmtlckdhaW4gOiA0KSArIGppdHRlciAqIDAuNjVcbiAgICAgICAgKVxuICAgICAgKTtcblxuICAgICAgcC5lbmRvcnBoaW5MZXZlbCA9IE1hdGgucm91bmQoMTIgKyAoZW5kb3JwaGluVGFyZ2V0IC0gMTIpICogZWFzZSk7XG4gICAgICBwLnN1YmplY3RpdmVSZWxpZWYgPSBNYXRoLnJvdW5kKHN1YmpUYXJnZXQgKiBlYXNlKTtcbiAgICAgIHAub2JqZWN0aXZlSW1wcm92ZW1lbnQgPSBNYXRoLnJvdW5kKG9ialRhcmdldCAqIGVhc2UpO1xuICAgICAgcC5hbnhpZXR5TGV2ZWwgPSBNYXRoLnJvdW5kKFxuICAgICAgICBNYXRoLm1pbig5NSwgTWF0aC5tYXgoNiwgKHRoaXMubm9jZWJvUGVuYWx0eSA+IDAgPyA0NSArIHRoaXMubm9jZWJvUGVuYWx0eSA6IDE0KSArIGppdHRlcikpXG4gICAgICApO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgdHJpZ2dlckNvbXByb21pc2VkU3R1ZHkoKTogdm9pZCB7XG4gICAgdGhpcy5waGFzZSA9ICdjb21wcm9taXNlZCc7XG4gICAgdGhpcy5sYXN0RmVlZGJhY2sgPSB7XG4gICAgICBjb3JyZWN0OiBmYWxzZSxcbiAgICAgIGNvbXByb21pc2VkOiB0cnVlLFxuICAgICAgcG9pbnRzQXdhcmRlZDogMCxcbiAgICAgIGhlYWRsaW5lOiAnU3R1ZHkgQ29tcHJvbWlzZWQ6IEFjdGl2ZSBVbmJsaW5kaW5nIScsXG4gICAgICBleHBsYW5hdGlvbjpcbiAgICAgICAgJ1VuYmxpbmRlZCBzdGFmZiBhbmQgcGF0aWVudHMgYWx0ZXJlZCB0aGVpciBleHBlY3RhdGlvbnMgYXN5bW1ldHJpY2FsbHksIHNrZXdpbmcgc3ViamVjdGl2ZSByZWxpZWYgYW5kIGludmFsaWRhdGluZyB0aGUgY2xpbmljYWwgdHJpYWwuJyxcbiAgICAgIHNjaWVuY2VOb3RlOlxuICAgICAgICAnSW4gZG91YmxlLWJsaW5kIHRyaWFscywgZXZlbiBzdWJ0bGUgY3VlcyBhYm91dCB2aWFsIGlkZW50aXR5IGludHJvZHVjZSBvYnNlcnZlciBhbmQgZXhwZWN0YXRpb24gYmlhcy4gWW91IG11c3QgcmUtc2VhbCBhbmQgcmVydW4gdGhlIHRyaWFsLicsXG4gICAgfTtcbiAgICB0aGlzLmVtaXQoJ3NmeCcsICdlcnJvcicpO1xuICAgIHRoaXMuZW1pdENoYW5nZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBmaW5hbGl6ZVRyaWFsUmVzdWx0cygpOiB2b2lkIHtcbiAgICBjb25zdCBhY3RpdmVQYXRpZW50cyA9IHRoaXMucGF0aWVudHMuZmlsdGVyKChwKSA9PiBwLmlzQWN0aXZlKTtcbiAgICBjb25zdCBwbGFjZWJvUGF0aWVudHMgPSB0aGlzLnBhdGllbnRzLmZpbHRlcigocCkgPT4gIXAuaXNBY3RpdmUpO1xuXG4gICAgY29uc3QgYXZnID0gKGFycjogQ29ob3J0UGF0aWVudFtdLCBrZXk6ICdzdWJqZWN0aXZlUmVsaWVmJyB8ICdvYmplY3RpdmVJbXByb3ZlbWVudCcgfCAnZW5kb3JwaGluTGV2ZWwnKSA9PlxuICAgICAgTWF0aC5yb3VuZChhcnIucmVkdWNlKChzLCBwKSA9PiBzICsgcFtrZXldLCAwKSAvIE1hdGgubWF4KDEsIGFyci5sZW5ndGgpKTtcblxuICAgIHRoaXMucmVzdWx0cyA9IHtcbiAgICAgIGFjdGl2ZToge1xuICAgICAgICBjb2RlOiB0aGlzLmFscGhhSXNBY3RpdmUgPyAnXHUwM0IxJyA6ICdcdTAzQjInLFxuICAgICAgICBzdWJqZWN0aXZlUmVsaWVmOiBhdmcoYWN0aXZlUGF0aWVudHMsICdzdWJqZWN0aXZlUmVsaWVmJyksXG4gICAgICAgIG9iamVjdGl2ZUltcHJvdmVtZW50OiBhdmcoYWN0aXZlUGF0aWVudHMsICdvYmplY3RpdmVJbXByb3ZlbWVudCcpLFxuICAgICAgICBlbmRvcnBoaW5JbmRleDogYXZnKGFjdGl2ZVBhdGllbnRzLCAnZW5kb3JwaGluTGV2ZWwnKSxcbiAgICAgIH0sXG4gICAgICBwbGFjZWJvOiB7XG4gICAgICAgIGNvZGU6IHRoaXMuYWxwaGFJc0FjdGl2ZSA/ICdcdTAzQjInIDogJ1x1MDNCMScsXG4gICAgICAgIHN1YmplY3RpdmVSZWxpZWY6IGF2ZyhwbGFjZWJvUGF0aWVudHMsICdzdWJqZWN0aXZlUmVsaWVmJyksXG4gICAgICAgIG9iamVjdGl2ZUltcHJvdmVtZW50OiBhdmcocGxhY2Vib1BhdGllbnRzLCAnb2JqZWN0aXZlSW1wcm92ZW1lbnQnKSxcbiAgICAgICAgZW5kb3JwaGluSW5kZXg6IGF2ZyhwbGFjZWJvUGF0aWVudHMsICdlbmRvcnBoaW5MZXZlbCcpLFxuICAgICAgfSxcbiAgICAgIHVuYmxpbmRlZEJ5UGxheWVyOiBmYWxzZSxcbiAgICAgIGNvbXByb21pc2VkOiBmYWxzZSxcbiAgICB9O1xuICB9XG5cbiAgdW5ibGluZCgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5waGFzZSAhPT0gJ3JlYWR5X3RvX3VuYmxpbmQnIHx8ICF0aGlzLnJlc3VsdHMpIHJldHVybjtcbiAgICB0aGlzLnJlc3VsdHMudW5ibGluZGVkQnlQbGF5ZXIgPSB0cnVlO1xuICAgIHRoaXMucGhhc2UgPSAndmVyZGljdCc7XG4gICAgdGhpcy5lbWl0KCdzZngnLCAndmlhbCcpO1xuICAgIHRoaXMuZW1pdCgncHVsc2UnLCAndW5ibGluZCcpO1xuICAgIHRoaXMuZW1pdENoYW5nZSgpO1xuICB9XG5cbiAgc3VibWl0VmVyZGljdChhcHByb3ZlOiBib29sZWFuKTogdm9pZCB7XG4gICAgaWYgKHRoaXMucGhhc2UgIT09ICd2ZXJkaWN0JyB8fCAhdGhpcy5yZXN1bHRzKSByZXR1cm47XG4gICAgY29uc3QgYyA9IHRoaXMuZ2V0Q3VycmVudENhc2UoKTtcbiAgICBjb25zdCBjb3JyZWN0ID0gYXBwcm92ZSA9PT0gYy5oYXNUcnVlRWZmaWNhY3k7XG4gICAgdGhpcy52ZXJkaWN0c1N1Ym1pdHRlZCArPSAxO1xuXG4gICAgbGV0IHBvaW50cyA9IDA7XG4gICAgaWYgKGNvcnJlY3QpIHtcbiAgICAgIHRoaXMuY29ycmVjdFZlcmRpY3RzICs9IDE7XG4gICAgICBwb2ludHMgPSAyMDAgKyAodGhpcy5jb250ZXh0LmJsaW5kUHJvdG9jb2wgPT09ICdzdHJpY3QnID8gMjUgOiAwKTtcbiAgICAgIHRoaXMuc2NvcmUgKz0gcG9pbnRzO1xuICAgICAgaWYgKHRoaXMuc2NvcmUgPiB0aGlzLmJlc3RTY29yZSkgdGhpcy5iZXN0U2NvcmUgPSB0aGlzLnNjb3JlO1xuICAgICAgdGhpcy5lbWl0KCdzZngnLCAnc3VjY2VzcycpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmVtaXQoJ3NmeCcsICdlcnJvcicpO1xuICAgIH1cblxuICAgIGNvbnN0IGRpZmZPYmogPSB0aGlzLnJlc3VsdHMuYWN0aXZlLm9iamVjdGl2ZUltcHJvdmVtZW50IC0gdGhpcy5yZXN1bHRzLnBsYWNlYm8ub2JqZWN0aXZlSW1wcm92ZW1lbnQ7XG4gICAgdGhpcy5sYXN0RmVlZGJhY2sgPSB7XG4gICAgICBjb3JyZWN0LFxuICAgICAgY29tcHJvbWlzZWQ6IGZhbHNlLFxuICAgICAgcG9pbnRzQXdhcmRlZDogcG9pbnRzLFxuICAgICAgaGVhZGxpbmU6IGNvcnJlY3QgPyAnQWNjdXJhdGUgQ2xpbmljYWwgVmVyZGljdCEnIDogJ0RpYWdub3N0aWMgTWlzY2xhc3NpZmljYXRpb24nLFxuICAgICAgZXhwbGFuYXRpb246IGNvcnJlY3RcbiAgICAgICAgPyBhcHByb3ZlXG4gICAgICAgICAgPyBgQ29ycmVjdCEgJHtjLmNvbXBvdW5kQ29kZX0gb3V0cGVyZm9ybWVkIHBsYWNlYm8gYnkgKyR7ZGlmZk9ian0lIG9uICR7Yy5iaW9tYXJrZXJOYW1lfSwgcHJvdmluZyBnZW51aW5lIHBoYXJtYWNvbG9naWNhbCBlZmZpY2FjeS5gXG4gICAgICAgICAgOiBgQ29ycmVjdCEgRGVzcGl0ZSAke3RoaXMucmVzdWx0cy5wbGFjZWJvLnN1YmplY3RpdmVSZWxpZWZ9JSBzdWJqZWN0aXZlIHBsYWNlYm8gcmVsaWVmLCAke2MuY29tcG91bmRDb2RlfSBzaG93ZWQgbm8gbWVhbmluZ2Z1bCBhZHZhbnRhZ2Ugb24gJHtjLmJpb21hcmtlck5hbWV9LmBcbiAgICAgICAgOiBhcHByb3ZlXG4gICAgICAgICAgPyBgV2F0Y2ggb3V0IGZvciBleHBlY3RhdGlvbiBub2lzZSEgJHtjLmNvbXBvdW5kQ29kZX0gb25seSBwcm9kdWNlZCArJHtkaWZmT2JqfSUgZGlmZmVyZW5jZSBvbiAke2MuYmlvbWFya2VyTmFtZX0gXHUyMDE0IHN1YmplY3RpdmUgcmVsaWVmIGNhbWUgZnJvbSBpbnRlcm5hbCBlbmRvcnBoaW5zLCBub3QgYWN0aXZlIHBoYXJtYWNvbG9neS5gXG4gICAgICAgICAgOiBgTWlzc2VkIHJlYWwgZWZmaWNhY3khICR7Yy5jb21wb3VuZENvZGV9IG91dHBlcmZvcm1lZCBwbGFjZWJvIGJ5ICske2RpZmZPYmp9JSBvbiBvYmplY3RpdmUgJHtjLmJpb21hcmtlck5hbWV9LmAsXG4gICAgICBzY2llbmNlTm90ZTogYy5zY2llbmNlTm90ZSxcbiAgICB9O1xuXG4gICAgdGhpcy5waGFzZSA9ICdmZWVkYmFjayc7XG4gICAgdGhpcy5lbWl0Q2hhbmdlKCk7XG4gIH1cblxuICByZXJ1blRyaWFsKCk6IHZvaWQge1xuICAgIHRoaXMuc2V0dXBDdXJyZW50Q2FzZSgpO1xuICAgIHRoaXMuZW1pdCgnc2Z4JywgJ2NsaWNrJyk7XG4gICAgdGhpcy5lbWl0Q2hhbmdlKCk7XG4gIH1cblxuICBuZXh0VHJpYWwoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMucGhhc2UgIT09ICdmZWVkYmFjaycpIHJldHVybjtcbiAgICBpZiAodGhpcy5jYXNlSW5kZXggKyAxID49IHRoaXMudHJpYWxzLmxlbmd0aCkge1xuICAgICAgdGhpcy5waGFzZSA9ICdzdW1tYXJ5JztcbiAgICAgIHRoaXMuc2NyZWVuID0gJ2dhbWVvdmVyJztcbiAgICAgIHRoaXMuZW1pdCgnc2Z4JywgJ3N1Y2Nlc3MnKTtcbiAgICAgIHRoaXMuZW1pdENoYW5nZSgpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICB0aGlzLmNhc2VJbmRleCArPSAxO1xuICAgIHRoaXMuc2V0dXBDdXJyZW50Q2FzZSgpO1xuICAgIHRoaXMuZW1pdCgnc2Z4JywgJ2NsaWNrJyk7XG4gICAgdGhpcy5lbWl0Q2hhbmdlKCk7XG4gIH1cblxuICBwYXVzZSgpOiB2b2lkIHtcbiAgICB0aGlzLnBhdXNlZCA9IHRydWU7XG4gICAgdGhpcy5lbWl0Q2hhbmdlKCk7XG4gIH1cblxuICByZXN1bWUoKTogdm9pZCB7XG4gICAgdGhpcy5wYXVzZWQgPSBmYWxzZTtcbiAgICB0aGlzLmVtaXRDaGFuZ2UoKTtcbiAgfVxuXG4gIHNpbShzZWNvbmRzOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBzdGVwcyA9IE1hdGgubWF4KDEsIE1hdGguY2VpbChzZWNvbmRzIC8gKDEgLyA2MCkpKTtcbiAgICBjb25zdCBzdGVwRHQgPSBzZWNvbmRzIC8gc3RlcHM7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBzdGVwczsgaSsrKSB7XG4gICAgICB0aGlzLnN0ZXAoc3RlcER0KTtcbiAgICB9XG4gIH1cblxuICBnZXRTbmFwc2hvdCgpOiBFbmdpbmVTbmFwc2hvdCB7XG4gICAgY29uc3QgZW5kb3JwaGluQXZlcmFnZSA9IE1hdGgucm91bmQoXG4gICAgICB0aGlzLnBhdGllbnRzLnJlZHVjZSgocywgcCkgPT4gcyArIHAuZW5kb3JwaGluTGV2ZWwsIDApIC8gTWF0aC5tYXgoMSwgdGhpcy5wYXRpZW50cy5sZW5ndGgpXG4gICAgKTtcbiAgICByZXR1cm4ge1xuICAgICAgc2NyZWVuOiB0aGlzLnNjcmVlbixcbiAgICAgIHBoYXNlOiB0aGlzLnBoYXNlLFxuICAgICAgc2NvcmU6IHRoaXMuc2NvcmUsXG4gICAgICBiZXN0U2NvcmU6IHRoaXMuYmVzdFNjb3JlLFxuICAgICAgY2FzZUluZGV4OiB0aGlzLmNhc2VJbmRleCxcbiAgICAgIHRvdGFsQ2FzZXM6IHRoaXMudHJpYWxzLmxlbmd0aCxcbiAgICAgIGNvcnJlY3RWZXJkaWN0czogdGhpcy5jb3JyZWN0VmVyZGljdHMsXG4gICAgICB2ZXJkaWN0c1N1Ym1pdHRlZDogdGhpcy52ZXJkaWN0c1N1Ym1pdHRlZCxcbiAgICAgIHBsYWNlYm9JbnNpZ2h0czogdGhpcy5wbGFjZWJvSW5zaWdodHMsXG4gICAgICByYW5kb21pemVkTW9kZTogdGhpcy5yYW5kb21pemVkTW9kZSxcbiAgICAgIGN1cnJlbnRDYXNlOiB0aGlzLmdldEN1cnJlbnRDYXNlKCksXG4gICAgICBjb250ZXh0OiB7IC4uLnRoaXMuY29udGV4dCB9LFxuICAgICAgaXNTZWFsZWQ6IHRoaXMuaXNTZWFsZWQsXG4gICAgICBhbHBoYUlzQWN0aXZlOiB0aGlzLmFscGhhSXNBY3RpdmUsXG4gICAgICBwcm9ncmVzczogdGhpcy5wcm9ncmVzcyxcbiAgICAgIHBhdGllbnRzOiB0aGlzLnBhdGllbnRzLm1hcCgocCkgPT4gKHsgLi4ucCB9KSksXG4gICAgICBhY3RpdmVFdmVudDogdGhpcy5hY3RpdmVFdmVudCA/IHsgLi4udGhpcy5hY3RpdmVFdmVudCB9IDogbnVsbCxcbiAgICAgIHJlc3VsdHM6IHRoaXMucmVzdWx0c1xuICAgICAgICA/IHtcbiAgICAgICAgICAgIGFjdGl2ZTogeyAuLi50aGlzLnJlc3VsdHMuYWN0aXZlIH0sXG4gICAgICAgICAgICBwbGFjZWJvOiB7IC4uLnRoaXMucmVzdWx0cy5wbGFjZWJvIH0sXG4gICAgICAgICAgICB1bmJsaW5kZWRCeVBsYXllcjogdGhpcy5yZXN1bHRzLnVuYmxpbmRlZEJ5UGxheWVyLFxuICAgICAgICAgICAgY29tcHJvbWlzZWQ6IHRoaXMucmVzdWx0cy5jb21wcm9taXNlZCxcbiAgICAgICAgICB9XG4gICAgICAgIDogbnVsbCxcbiAgICAgIGxhc3RGZWVkYmFjazogdGhpcy5sYXN0RmVlZGJhY2sgPyB7IC4uLnRoaXMubGFzdEZlZWRiYWNrIH0gOiBudWxsLFxuICAgICAgZW5kb3JwaGluQXZlcmFnZSxcbiAgICAgIHBhdXNlZDogdGhpcy5wYXVzZWQsXG4gICAgfTtcbiAgfVxuXG4gIHByaXZhdGUgZW1pdENoYW5nZSgpOiB2b2lkIHtcbiAgICB0aGlzLmVtaXQoJ2NoYW5nZScsIHRoaXMuZ2V0U25hcHNob3QoKSk7XG4gIH1cbn1cbiIsICJpbXBvcnQgdHlwZSB7IExhYkF1ZGlvIH0gZnJvbSAnLi4vYXVkaW8vTGFiQXVkaW8nO1xuaW1wb3J0IHR5cGUgeyBUcmlhbEVuZ2luZSB9IGZyb20gJy4uL3NpbXVsYXRpb24vVHJpYWxFbmdpbmUnO1xuaW1wb3J0IHR5cGUgeyBFbmdpbmVTbmFwc2hvdCB9IGZyb20gJy4uL3R5cGVzJztcblxuZnVuY3Rpb24gZWw8VCBleHRlbmRzIEhUTUxFbGVtZW50PihpZDogc3RyaW5nKTogVCB7XG4gIGNvbnN0IG5vZGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZChpZCk7XG4gIGlmICghbm9kZSkgdGhyb3cgbmV3IEVycm9yKGBNaXNzaW5nIERPTSBlbGVtZW50ICMke2lkfWApO1xuICByZXR1cm4gbm9kZSBhcyBUO1xufVxuXG5leHBvcnQgY2xhc3MgTGFiVUkge1xuICBwcml2YXRlIGVuZ2luZTogVHJpYWxFbmdpbmU7XG4gIHByaXZhdGUgYXVkaW86IExhYkF1ZGlvO1xuXG4gIC8vIFRvcCBIVURcbiAgcHJpdmF0ZSB2YWxDYXNlID0gZWw8SFRNTFNwYW5FbGVtZW50PigndmFsLWNhc2UnKTtcbiAgcHJpdmF0ZSB2YWxTY29yZSA9IGVsPEhUTUxTcGFuRWxlbWVudD4oJ3ZhbC1zY29yZScpO1xuICBwcml2YXRlIHZhbEFjY3VyYWN5ID0gZWw8SFRNTFNwYW5FbGVtZW50PigndmFsLWFjY3VyYWN5Jyk7XG4gIHByaXZhdGUgYnRuTXV0ZSA9IGVsPEhUTUxCdXR0b25FbGVtZW50PignYnRuLW11dGUnKTtcbiAgcHJpdmF0ZSBidG5IZWxwID0gZWw8SFRNTEJ1dHRvbkVsZW1lbnQ+KCdidG4taGVscCcpO1xuXG4gIC8vIENhc2UgQmFubmVyXG4gIHByaXZhdGUgY2FzZUJhbm5lciA9IGVsPEhUTUxEaXZFbGVtZW50PignY2FzZS1iYW5uZXInKTtcbiAgcHJpdmF0ZSBiYW5uZXJDb2RlID0gZWw8SFRNTFNwYW5FbGVtZW50PignYmFubmVyLWNvZGUnKTtcbiAgcHJpdmF0ZSBiYW5uZXJUaXRsZSA9IGVsPEhUTUxTcGFuRWxlbWVudD4oJ2Jhbm5lci10aXRsZScpO1xuICBwcml2YXRlIGJhbm5lck1hcmtlciA9IGVsPEhUTUxTcGFuRWxlbWVudD4oJ2Jhbm5lci1tYXJrZXInKTtcblxuICAvLyBUaXRsZSBPdmVybGF5XG4gIHByaXZhdGUgdGl0bGVPdmVybGF5ID0gZWw8SFRNTERpdkVsZW1lbnQ+KCd0aXRsZS1vdmVybGF5Jyk7XG4gIHByaXZhdGUgYnRuU3RhcnQgPSBlbDxIVE1MQnV0dG9uRWxlbWVudD4oJ2J0bi1zdGFydCcpO1xuXG4gIC8vIFNldHVwIERvY2tcbiAgcHJpdmF0ZSBzZXR1cERvY2sgPSBlbDxIVE1MRGl2RWxlbWVudD4oJ3NldHVwLWRvY2snKTtcbiAgcHJpdmF0ZSBvcHRUcnVzdFN0ZCA9IGVsPEhUTUxCdXR0b25FbGVtZW50Pignb3B0LXRydXN0LXN0ZCcpO1xuICBwcml2YXRlIG9wdFRydXN0V2FybSA9IGVsPEhUTUxCdXR0b25FbGVtZW50Pignb3B0LXRydXN0LXdhcm0nKTtcbiAgcHJpdmF0ZSBvcHRSaXR1YWxDYXAgPSBlbDxIVE1MQnV0dG9uRWxlbWVudD4oJ29wdC1yaXR1YWwtY2FwJyk7XG4gIHByaXZhdGUgb3B0Uml0dWFsQnJhbmQgPSBlbDxIVE1MQnV0dG9uRWxlbWVudD4oJ29wdC1yaXR1YWwtYnJhbmQnKTtcbiAgcHJpdmF0ZSBvcHRCbGluZFN0cmljdCA9IGVsPEhUTUxCdXR0b25FbGVtZW50Pignb3B0LWJsaW5kLXN0cmljdCcpO1xuICBwcml2YXRlIG9wdEJsaW5kTG9vc2UgPSBlbDxIVE1MQnV0dG9uRWxlbWVudD4oJ29wdC1ibGluZC1sb29zZScpO1xuICBwcml2YXRlIGJ0blNlYWwgPSBlbDxIVE1MQnV0dG9uRWxlbWVudD4oJ2J0bi1zZWFsJyk7XG4gIHByaXZhdGUgYnRuUnVuID0gZWw8SFRNTEJ1dHRvbkVsZW1lbnQ+KCdidG4tcnVuJyk7XG5cbiAgLy8gUnVubmluZyBEb2NrXG4gIHByaXZhdGUgcnVubmluZ0RvY2sgPSBlbDxIVE1MRGl2RWxlbWVudD4oJ3J1bm5pbmctZG9jaycpO1xuICBwcml2YXRlIHZhbFByb2dyZXNzID0gZWw8SFRNTFNwYW5FbGVtZW50PigndmFsLXByb2dyZXNzJyk7XG4gIHByaXZhdGUgYmFyUHJvZ3Jlc3MgPSBlbDxIVE1MRGl2RWxlbWVudD4oJ2Jhci1wcm9ncmVzcycpO1xuICBwcml2YXRlIGxpdmVBU3ViaiA9IGVsPEhUTUxTcGFuRWxlbWVudD4oJ2xpdmUtYS1zdWJqJyk7XG4gIHByaXZhdGUgbGl2ZUFPYmogPSBlbDxIVE1MU3BhbkVsZW1lbnQ+KCdsaXZlLWEtb2JqJyk7XG4gIHByaXZhdGUgbGl2ZUJTdWJqID0gZWw8SFRNTFNwYW5FbGVtZW50PignbGl2ZS1iLXN1YmonKTtcbiAgcHJpdmF0ZSBsaXZlQk9iaiA9IGVsPEhUTUxTcGFuRWxlbWVudD4oJ2xpdmUtYi1vYmonKTtcblxuICAvLyBFdmVudCBCYW5uZXJcbiAgcHJpdmF0ZSBldmVudEJhbm5lciA9IGVsPEhUTUxEaXZFbGVtZW50PignZXZlbnQtYmFubmVyJyk7XG4gIHByaXZhdGUgZXZlbnRUaXRsZSA9IGVsPEhUTUxEaXZFbGVtZW50PignZXZlbnQtdGl0bGUnKTtcbiAgcHJpdmF0ZSBldmVudERlc2MgPSBlbDxIVE1MRGl2RWxlbWVudD4oJ2V2ZW50LWRlc2MnKTtcbiAgcHJpdmF0ZSBldmVudFRpbWVyRmlsbCA9IGVsPEhUTUxEaXZFbGVtZW50PignZXZlbnQtdGltZXItZmlsbCcpO1xuICBwcml2YXRlIGJ0bkV2ZW50QWN0aW9uID0gZWw8SFRNTEJ1dHRvbkVsZW1lbnQ+KCdidG4tZXZlbnQtYWN0aW9uJyk7XG5cbiAgLy8gVmVyZGljdCBNb2RhbFxuICBwcml2YXRlIHZlcmRpY3RNb2RhbCA9IGVsPEhUTUxEaXZFbGVtZW50PigndmVyZGljdC1tb2RhbCcpO1xuICBwcml2YXRlIHZlcmRpY3RIZWFkaW5nID0gZWw8SFRNTEhlYWRpbmdFbGVtZW50PigndmVyZGljdC1oZWFkaW5nJyk7XG4gIHByaXZhdGUgdW5ibGluZEdhdGUgPSBlbDxIVE1MRGl2RWxlbWVudD4oJ3VuYmxpbmQtZ2F0ZScpO1xuICBwcml2YXRlIGJ0blVuYmxpbmQgPSBlbDxIVE1MQnV0dG9uRWxlbWVudD4oJ2J0bi11bmJsaW5kJyk7XG4gIHByaXZhdGUgdmVyZGljdERhdGFXcmFwID0gZWw8SFRNTERpdkVsZW1lbnQ+KCd2ZXJkaWN0LWRhdGEtd3JhcCcpO1xuICBwcml2YXRlIHJlc0FjdGl2ZUNvZGUgPSBlbDxIVE1MU3BhbkVsZW1lbnQ+KCdyZXMtYWN0aXZlLWNvZGUnKTtcbiAgcHJpdmF0ZSByZXNBY3RpdmVTdWJqID0gZWw8SFRNTFNwYW5FbGVtZW50PigncmVzLWFjdGl2ZS1zdWJqJyk7XG4gIHByaXZhdGUgYmFyQWN0aXZlU3ViaiA9IGVsPEhUTUxEaXZFbGVtZW50PignYmFyLWFjdGl2ZS1zdWJqJyk7XG4gIHByaXZhdGUgbGJsQWN0aXZlT2JqID0gZWw8SFRNTFNwYW5FbGVtZW50PignbGJsLWFjdGl2ZS1vYmonKTtcbiAgcHJpdmF0ZSByZXNBY3RpdmVPYmogPSBlbDxIVE1MU3BhbkVsZW1lbnQ+KCdyZXMtYWN0aXZlLW9iaicpO1xuICBwcml2YXRlIGJhckFjdGl2ZU9iaiA9IGVsPEhUTUxEaXZFbGVtZW50PignYmFyLWFjdGl2ZS1vYmonKTtcbiAgcHJpdmF0ZSByZXNQbGFjZWJvQ29kZSA9IGVsPEhUTUxTcGFuRWxlbWVudD4oJ3Jlcy1wbGFjZWJvLWNvZGUnKTtcbiAgcHJpdmF0ZSByZXNQbGFjZWJvU3ViaiA9IGVsPEhUTUxTcGFuRWxlbWVudD4oJ3Jlcy1wbGFjZWJvLXN1YmonKTtcbiAgcHJpdmF0ZSBiYXJQbGFjZWJvU3ViaiA9IGVsPEhUTUxEaXZFbGVtZW50PignYmFyLXBsYWNlYm8tc3ViaicpO1xuICBwcml2YXRlIGxibFBsYWNlYm9PYmogPSBlbDxIVE1MU3BhbkVsZW1lbnQ+KCdsYmwtcGxhY2Viby1vYmonKTtcbiAgcHJpdmF0ZSByZXNQbGFjZWJvT2JqID0gZWw8SFRNTFNwYW5FbGVtZW50PigncmVzLXBsYWNlYm8tb2JqJyk7XG4gIHByaXZhdGUgYmFyUGxhY2Vib09iaiA9IGVsPEhUTUxEaXZFbGVtZW50PignYmFyLXBsYWNlYm8tb2JqJyk7XG4gIHByaXZhdGUgYnRuQXBwcm92ZSA9IGVsPEhUTUxCdXR0b25FbGVtZW50PignYnRuLWFwcHJvdmUnKTtcbiAgcHJpdmF0ZSBidG5SZWplY3QgPSBlbDxIVE1MQnV0dG9uRWxlbWVudD4oJ2J0bi1yZWplY3QnKTtcblxuICAvLyBGZWVkYmFjayBNb2RhbFxuICBwcml2YXRlIGZlZWRiYWNrTW9kYWwgPSBlbDxIVE1MRGl2RWxlbWVudD4oJ2ZlZWRiYWNrLW1vZGFsJyk7XG4gIHByaXZhdGUgZmVlZGJhY2tUaXRsZSA9IGVsPEhUTUxIZWFkaW5nRWxlbWVudD4oJ2ZlZWRiYWNrLXRpdGxlJyk7XG4gIHByaXZhdGUgZmVlZGJhY2tQb2ludHMgPSBlbDxIVE1MU3BhbkVsZW1lbnQ+KCdmZWVkYmFjay1wb2ludHMnKTtcbiAgcHJpdmF0ZSBmZWVkYmFja0JvZHkgPSBlbDxIVE1MRGl2RWxlbWVudD4oJ2ZlZWRiYWNrLWJvZHknKTtcbiAgcHJpdmF0ZSBmZWVkYmFja1NjaWVuY2UgPSBlbDxIVE1MRGl2RWxlbWVudD4oJ2ZlZWRiYWNrLXNjaWVuY2UnKTtcbiAgcHJpdmF0ZSBidG5SZXJ1biA9IGVsPEhUTUxCdXR0b25FbGVtZW50PignYnRuLXJlcnVuJyk7XG4gIHByaXZhdGUgYnRuTmV4dFRyaWFsID0gZWw8SFRNTEJ1dHRvbkVsZW1lbnQ+KCdidG4tbmV4dC10cmlhbCcpO1xuXG4gIC8vIFN1bW1hcnkgTW9kYWxcbiAgcHJpdmF0ZSBzdW1tYXJ5TW9kYWwgPSBlbDxIVE1MRGl2RWxlbWVudD4oJ3N1bW1hcnktbW9kYWwnKTtcbiAgcHJpdmF0ZSBzdW1tYXJ5UmFuayA9IGVsPEhUTUxTcGFuRWxlbWVudD4oJ3N1bW1hcnktcmFuaycpO1xuICBwcml2YXRlIHN1bVNjb3JlID0gZWw8SFRNTERpdkVsZW1lbnQ+KCdzdW0tc2NvcmUnKTtcbiAgcHJpdmF0ZSBzdW1CZXN0ID0gZWw8SFRNTERpdkVsZW1lbnQ+KCdzdW0tYmVzdCcpO1xuICBwcml2YXRlIHN1bUFjY3VyYWN5ID0gZWw8SFRNTERpdkVsZW1lbnQ+KCdzdW0tYWNjdXJhY3knKTtcbiAgcHJpdmF0ZSBzdW1JbnNpZ2h0cyA9IGVsPEhUTUxEaXZFbGVtZW50Pignc3VtLWluc2lnaHRzJyk7XG4gIHByaXZhdGUgYnRuUmVwbGF5Q2FtcGFpZ24gPSBlbDxIVE1MQnV0dG9uRWxlbWVudD4oJ2J0bi1yZXBsYXktY2FtcGFpZ24nKTtcbiAgcHJpdmF0ZSBidG5SYW5kb21TdHVkeSA9IGVsPEhUTUxCdXR0b25FbGVtZW50PignYnRuLXJhbmRvbS1zdHVkeScpO1xuXG4gIC8vIEhlbHAgTW9kYWxcbiAgcHJpdmF0ZSBoZWxwTW9kYWwgPSBlbDxIVE1MRGl2RWxlbWVudD4oJ2hlbHAtbW9kYWwnKTtcbiAgcHJpdmF0ZSBidG5DbG9zZUhlbHAgPSBlbDxIVE1MQnV0dG9uRWxlbWVudD4oJ2J0bi1jbG9zZS1oZWxwJyk7XG5cbiAgY29uc3RydWN0b3IoZW5naW5lOiBUcmlhbEVuZ2luZSwgYXVkaW86IExhYkF1ZGlvKSB7XG4gICAgdGhpcy5lbmdpbmUgPSBlbmdpbmU7XG4gICAgdGhpcy5hdWRpbyA9IGF1ZGlvO1xuICAgIHRoaXMuYmluZEV2ZW50cygpO1xuICAgIHRoaXMucmVuZGVyKHRoaXMuZW5naW5lLmdldFNuYXBzaG90KCkpO1xuICAgIHRoaXMuZW5naW5lLm9uKCdjaGFuZ2UnLCAoc25hcCkgPT4gdGhpcy5yZW5kZXIoc25hcCkpO1xuICB9XG5cbiAgcHJpdmF0ZSBiaW5kRXZlbnRzKCk6IHZvaWQge1xuICAgIGNvbnN0IHVubG9jayA9ICgpID0+IHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcblxuICAgIHRoaXMuYnRuU3RhcnQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB1bmxvY2soKTtcbiAgICAgIHRoaXMuZW5naW5lLnN0YXJ0Q2FtcGFpZ24oKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuTXV0ZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIGNvbnN0IG11dGVkID0gdGhpcy5hdWRpby50b2dnbGVNdXRlKCk7XG4gICAgICB0aGlzLmJ0bk11dGUudGV4dENvbnRlbnQgPSBtdXRlZCA/ICdTRlggT0ZGJyA6ICdTRlggT04nO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5IZWxwLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdW5sb2NrKCk7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlDbGljaygpO1xuICAgICAgdGhpcy5oZWxwTW9kYWwuY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJyk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0bkNsb3NlSGVscC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUNsaWNrKCk7XG4gICAgICB0aGlzLmhlbHBNb2RhbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB9KTtcblxuICAgIC8vIENvbnRleHQgdG9nZ2xlc1xuICAgIHRoaXMub3B0VHJ1c3RTdGQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB1bmxvY2soKTtcbiAgICAgIHRoaXMuZW5naW5lLnNldEJlZHNpZGVUcnVzdCgnc3RhbmRhcmQnKTtcbiAgICB9KTtcbiAgICB0aGlzLm9wdFRydXN0V2FybS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHVubG9jaygpO1xuICAgICAgdGhpcy5lbmdpbmUuc2V0QmVkc2lkZVRydXN0KCd3YXJtJyk7XG4gICAgfSk7XG4gICAgdGhpcy5vcHRSaXR1YWxDYXAuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB1bmxvY2soKTtcbiAgICAgIHRoaXMuZW5naW5lLnNldENsaW5pY2FsUml0dWFsKCdjYXBzdWxlJyk7XG4gICAgfSk7XG4gICAgdGhpcy5vcHRSaXR1YWxCcmFuZC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHVubG9jaygpO1xuICAgICAgdGhpcy5lbmdpbmUuc2V0Q2xpbmljYWxSaXR1YWwoJ2JyYW5kZWRfaXYnKTtcbiAgICB9KTtcbiAgICB0aGlzLm9wdEJsaW5kU3RyaWN0LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdW5sb2NrKCk7XG4gICAgICB0aGlzLmVuZ2luZS5zZXRCbGluZFByb3RvY29sKCdzdHJpY3QnKTtcbiAgICB9KTtcbiAgICB0aGlzLm9wdEJsaW5kTG9vc2UuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB1bmxvY2soKTtcbiAgICAgIHRoaXMuZW5naW5lLnNldEJsaW5kUHJvdG9jb2woJ2xvb3NlJyk7XG4gICAgfSk7XG5cbiAgICAvLyBUcmlhbCBhY3Rpb25zXG4gICAgdGhpcy5idG5TZWFsLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdW5sb2NrKCk7XG4gICAgICB0aGlzLmVuZ2luZS5zZWFsQW5kUmFuZG9taXplKCk7XG4gICAgfSk7XG4gICAgdGhpcy5idG5SdW4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB1bmxvY2soKTtcbiAgICAgIHRoaXMuZW5naW5lLnJ1blRyaWFsKCk7XG4gICAgfSk7XG4gICAgdGhpcy5idG5FdmVudEFjdGlvbi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHVubG9jaygpO1xuICAgICAgdGhpcy5lbmdpbmUucmVzb2x2ZUV2ZW50KCk7XG4gICAgfSk7XG4gICAgdGhpcy5idG5VbmJsaW5kLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdW5sb2NrKCk7XG4gICAgICB0aGlzLmVuZ2luZS51bmJsaW5kKCk7XG4gICAgfSk7XG4gICAgdGhpcy5idG5BcHByb3ZlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdW5sb2NrKCk7XG4gICAgICB0aGlzLmVuZ2luZS5zdWJtaXRWZXJkaWN0KHRydWUpO1xuICAgIH0pO1xuICAgIHRoaXMuYnRuUmVqZWN0LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdW5sb2NrKCk7XG4gICAgICB0aGlzLmVuZ2luZS5zdWJtaXRWZXJkaWN0KGZhbHNlKTtcbiAgICB9KTtcbiAgICB0aGlzLmJ0blJlcnVuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdW5sb2NrKCk7XG4gICAgICB0aGlzLmVuZ2luZS5yZXJ1blRyaWFsKCk7XG4gICAgfSk7XG4gICAgdGhpcy5idG5OZXh0VHJpYWwuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB1bmxvY2soKTtcbiAgICAgIHRoaXMuZW5naW5lLm5leHRUcmlhbCgpO1xuICAgIH0pO1xuICAgIHRoaXMuYnRuUmVwbGF5Q2FtcGFpZ24uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB1bmxvY2soKTtcbiAgICAgIHRoaXMuZW5naW5lLnN0YXJ0Q2FtcGFpZ24oKTtcbiAgICB9KTtcbiAgICB0aGlzLmJ0blJhbmRvbVN0dWR5LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdW5sb2NrKCk7XG4gICAgICB0aGlzLmVuZ2luZS5zdGFydFJhbmRvbWl6ZWRNb2RlKCk7XG4gICAgfSk7XG5cbiAgICAvLyBLZXlib2FyZCBzaG9ydGN1dHNcbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIChlKSA9PiB7XG4gICAgICBpZiAoZS5rZXkgPT09ICdtJyB8fCBlLmtleSA9PT0gJ00nKSB7XG4gICAgICAgIGNvbnN0IG11dGVkID0gdGhpcy5hdWRpby50b2dnbGVNdXRlKCk7XG4gICAgICAgIHRoaXMuYnRuTXV0ZS50ZXh0Q29udGVudCA9IG11dGVkID8gJ1NGWCBPRkYnIDogJ1NGWCBPTic7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmIChlLmtleSA9PT0gJ0VzY2FwZScpIHtcbiAgICAgICAgdGhpcy5oZWxwTW9kYWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGNvbnN0IHNuYXAgPSB0aGlzLmVuZ2luZS5nZXRTbmFwc2hvdCgpO1xuICAgICAgaWYgKGUua2V5ID09PSAnRW50ZXInIHx8IGUua2V5ID09PSAnICcpIHtcbiAgICAgICAgaWYgKHNuYXAucGhhc2UgPT09ICd0aXRsZScpIHtcbiAgICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgICAgdW5sb2NrKCk7XG4gICAgICAgICAgdGhpcy5lbmdpbmUuc3RhcnRDYW1wYWlnbigpO1xuICAgICAgICB9IGVsc2UgaWYgKHNuYXAucGhhc2UgPT09ICdydW5uaW5nJyAmJiBzbmFwLmFjdGl2ZUV2ZW50KSB7XG4gICAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICAgIHRoaXMuZW5naW5lLnJlc29sdmVFdmVudCgpO1xuICAgICAgICB9IGVsc2UgaWYgKHNuYXAucGhhc2UgPT09ICdyZWFkeV90b191bmJsaW5kJykge1xuICAgICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgICB0aGlzLmVuZ2luZS51bmJsaW5kKCk7XG4gICAgICAgIH0gZWxzZSBpZiAoc25hcC5waGFzZSA9PT0gJ2ZlZWRiYWNrJykge1xuICAgICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgICB0aGlzLmVuZ2luZS5uZXh0VHJpYWwoKTtcbiAgICAgICAgfSBlbHNlIGlmIChzbmFwLnBoYXNlID09PSAnY29tcHJvbWlzZWQnKSB7XG4gICAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICAgIHRoaXMuZW5naW5lLnJlcnVuVHJpYWwoKTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXIoczogRW5naW5lU25hcHNob3QpOiB2b2lkIHtcbiAgICAvLyBUb3AgSFVEXG4gICAgdGhpcy52YWxDYXNlLnRleHRDb250ZW50ID0gYCR7cy5jYXNlSW5kZXggKyAxfSAvICR7cy50b3RhbENhc2VzfWA7XG4gICAgdGhpcy52YWxTY29yZS50ZXh0Q29udGVudCA9IFN0cmluZyhzLnNjb3JlKTtcbiAgICB0aGlzLnZhbEFjY3VyYWN5LnRleHRDb250ZW50ID1cbiAgICAgIHMudmVyZGljdHNTdWJtaXR0ZWQgPiAwID8gYCR7TWF0aC5yb3VuZCgocy5jb3JyZWN0VmVyZGljdHMgLyBzLnZlcmRpY3RzU3VibWl0dGVkKSAqIDEwMCl9JWAgOiAnLS0nO1xuICAgIHRoaXMuYnRuTXV0ZS50ZXh0Q29udGVudCA9IHRoaXMuYXVkaW8uaXNNdXRlZCgpID8gJ1NGWCBPRkYnIDogJ1NGWCBPTic7XG5cbiAgICAvLyBDYXNlIEJhbm5lclxuICAgIGNvbnN0IHNob3dCYW5uZXIgPSBzLnBoYXNlICE9PSAndGl0bGUnICYmIHMucGhhc2UgIT09ICdzdW1tYXJ5JztcbiAgICB0aGlzLmNhc2VCYW5uZXIuY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgIXNob3dCYW5uZXIpO1xuICAgIGlmIChzaG93QmFubmVyKSB7XG4gICAgICB0aGlzLmJhbm5lckNvZGUudGV4dENvbnRlbnQgPSBzLmN1cnJlbnRDYXNlLmNvbXBvdW5kQ29kZTtcbiAgICAgIHRoaXMuYmFubmVyVGl0bGUudGV4dENvbnRlbnQgPSBzLmN1cnJlbnRDYXNlLmNvbmRpdGlvbjtcbiAgICAgIHRoaXMuYmFubmVyTWFya2VyLnRleHRDb250ZW50ID0gYEJpb21hcmtlcjogJHtzLmN1cnJlbnRDYXNlLmJpb21hcmtlck5hbWV9YDtcbiAgICB9XG5cbiAgICAvLyBPdmVybGF5cyB2aXNpYmlsaXR5XG4gICAgdGhpcy50aXRsZU92ZXJsYXkuY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgcy5waGFzZSAhPT0gJ3RpdGxlJyk7XG4gICAgdGhpcy5zZXR1cERvY2suY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgcy5waGFzZSAhPT0gJ3NldHVwJyk7XG4gICAgdGhpcy5ydW5uaW5nRG9jay5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCBzLnBoYXNlICE9PSAncnVubmluZycpO1xuICAgIHRoaXMudmVyZGljdE1vZGFsLmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsIHMucGhhc2UgIT09ICdyZWFkeV90b191bmJsaW5kJyAmJiBzLnBoYXNlICE9PSAndmVyZGljdCcpO1xuICAgIHRoaXMuZmVlZGJhY2tNb2RhbC5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCBzLnBoYXNlICE9PSAnZmVlZGJhY2snICYmIHMucGhhc2UgIT09ICdjb21wcm9taXNlZCcpO1xuICAgIHRoaXMuc3VtbWFyeU1vZGFsLmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsIHMucGhhc2UgIT09ICdzdW1tYXJ5Jyk7XG5cbiAgICAvLyBTZXR1cCBjb250cm9scyBzdGF0ZVxuICAgIGlmIChzLnBoYXNlID09PSAnc2V0dXAnKSB7XG4gICAgICB0aGlzLm9wdFRydXN0U3RkLmNsYXNzTmFtZSA9IGBzZWctYnRuJHtzLmNvbnRleHQuYmVkc2lkZVRydXN0ID09PSAnc3RhbmRhcmQnID8gJyBhY3RpdmUnIDogJyd9YDtcbiAgICAgIHRoaXMub3B0VHJ1c3RXYXJtLmNsYXNzTmFtZSA9IGBzZWctYnRuJHtzLmNvbnRleHQuYmVkc2lkZVRydXN0ID09PSAnd2FybScgPyAnIGFjdGl2ZSB2aW9sZXQnIDogJyd9YDtcbiAgICAgIHRoaXMub3B0Uml0dWFsQ2FwLmNsYXNzTmFtZSA9IGBzZWctYnRuJHtzLmNvbnRleHQuY2xpbmljYWxSaXR1YWwgPT09ICdjYXBzdWxlJyA/ICcgYWN0aXZlJyA6ICcnfWA7XG4gICAgICB0aGlzLm9wdFJpdHVhbEJyYW5kLmNsYXNzTmFtZSA9IGBzZWctYnRuJHtzLmNvbnRleHQuY2xpbmljYWxSaXR1YWwgPT09ICdicmFuZGVkX2l2JyA/ICcgYWN0aXZlIHZpb2xldCcgOiAnJ31gO1xuICAgICAgdGhpcy5vcHRCbGluZFN0cmljdC5jbGFzc05hbWUgPSBgc2VnLWJ0biR7cy5jb250ZXh0LmJsaW5kUHJvdG9jb2wgPT09ICdzdHJpY3QnID8gJyBhY3RpdmUnIDogJyd9YDtcbiAgICAgIHRoaXMub3B0QmxpbmRMb29zZS5jbGFzc05hbWUgPSBgc2VnLWJ0biR7cy5jb250ZXh0LmJsaW5kUHJvdG9jb2wgPT09ICdsb29zZScgPyAnIGFjdGl2ZSBhbWJlcicgOiAnJ31gO1xuXG4gICAgICB0aGlzLmJ0blNlYWwudGV4dENvbnRlbnQgPSBzLmlzU2VhbGVkID8gJ1x1MjcxMyBCbGluZCBTZWFsZWQgKFJlc2h1ZmZsZSknIDogJzEuIFNlYWwgJiBSYW5kb21pemUnO1xuICAgICAgdGhpcy5idG5SdW4uZGlzYWJsZWQgPSAhcy5pc1NlYWxlZDtcbiAgICB9XG5cbiAgICAvLyBSdW5uaW5nIFRlbGVtZXRyeVxuICAgIGlmIChzLnBoYXNlID09PSAncnVubmluZycpIHtcbiAgICAgIGNvbnN0IHBjdCA9IE1hdGgucm91bmQocy5wcm9ncmVzcyAqIDEwMCk7XG4gICAgICB0aGlzLnZhbFByb2dyZXNzLnRleHRDb250ZW50ID0gYCR7cGN0fSVgO1xuICAgICAgdGhpcy5iYXJQcm9ncmVzcy5zdHlsZS53aWR0aCA9IGAke3BjdH0lYDtcblxuICAgICAgY29uc3QgYWxwaGEgPSBzLnBhdGllbnRzLmZpbHRlcigocCkgPT4gcC5hcm0gPT09ICdhbHBoYScpO1xuICAgICAgY29uc3QgYmV0YSA9IHMucGF0aWVudHMuZmlsdGVyKChwKSA9PiBwLmFybSA9PT0gJ2JldGEnKTtcbiAgICAgIGNvbnN0IGF2ZyA9IChhcnI6IHR5cGVvZiBhbHBoYSwgazogJ3N1YmplY3RpdmVSZWxpZWYnIHwgJ29iamVjdGl2ZUltcHJvdmVtZW50JykgPT5cbiAgICAgICAgTWF0aC5yb3VuZChhcnIucmVkdWNlKChzdW0sIHApID0+IHN1bSArIHBba10sIDApIC8gTWF0aC5tYXgoMSwgYXJyLmxlbmd0aCkpO1xuXG4gICAgICB0aGlzLmxpdmVBU3Viai50ZXh0Q29udGVudCA9IGAke2F2ZyhhbHBoYSwgJ3N1YmplY3RpdmVSZWxpZWYnKX0lYDtcbiAgICAgIHRoaXMubGl2ZUFPYmoudGV4dENvbnRlbnQgPSBgJHthdmcoYWxwaGEsICdvYmplY3RpdmVJbXByb3ZlbWVudCcpfSVgO1xuICAgICAgdGhpcy5saXZlQlN1YmoudGV4dENvbnRlbnQgPSBgJHthdmcoYmV0YSwgJ3N1YmplY3RpdmVSZWxpZWYnKX0lYDtcbiAgICAgIHRoaXMubGl2ZUJPYmoudGV4dENvbnRlbnQgPSBgJHthdmcoYmV0YSwgJ29iamVjdGl2ZUltcHJvdmVtZW50Jyl9JWA7XG4gICAgfVxuXG4gICAgLy8gRHluYW1pYyBFdmVudCBCYW5uZXJcbiAgICBpZiAocy5waGFzZSA9PT0gJ3J1bm5pbmcnICYmIHMuYWN0aXZlRXZlbnQpIHtcbiAgICAgIGNvbnN0IGV2ID0gcy5hY3RpdmVFdmVudDtcbiAgICAgIHRoaXMuZXZlbnRCYW5uZXIuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJywgJ2JyZWFrdGhyb3VnaCcsICdub2NlYm8nKTtcbiAgICAgIGlmIChldi50eXBlID09PSAnYnJlYWt0aHJvdWdoJykgdGhpcy5ldmVudEJhbm5lci5jbGFzc0xpc3QuYWRkKCdicmVha3Rocm91Z2gnKTtcbiAgICAgIGlmIChldi50eXBlID09PSAnbm9jZWJvJykgdGhpcy5ldmVudEJhbm5lci5jbGFzc0xpc3QuYWRkKCdub2NlYm8nKTtcbiAgICAgIHRoaXMuZXZlbnRUaXRsZS50ZXh0Q29udGVudCA9IGV2LnRpdGxlO1xuICAgICAgdGhpcy5ldmVudERlc2MudGV4dENvbnRlbnQgPSBldi5kZXNjcmlwdGlvbjtcbiAgICAgIHRoaXMuYnRuRXZlbnRBY3Rpb24udGV4dENvbnRlbnQgPSBldi5hY3Rpb25MYWJlbDtcbiAgICAgIHRoaXMuYnRuRXZlbnRBY3Rpb24uY2xhc3NOYW1lID1cbiAgICAgICAgZXYudHlwZSA9PT0gJ2JyZWFrdGhyb3VnaCdcbiAgICAgICAgICA/ICdidG4gYnRuLXZpb2xldCdcbiAgICAgICAgICA6IGV2LnR5cGUgPT09ICdub2NlYm8nXG4gICAgICAgICAgICA/ICdidG4gYnRuLWNvcmFsJ1xuICAgICAgICAgICAgOiAnYnRuIGJ0bi1hbWJlcic7XG4gICAgICBjb25zdCBwY3RMZWZ0ID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oMTAwLCAoZXYudGltZVJlbWFpbmluZyAvIGV2LmR1cmF0aW9uKSAqIDEwMCkpO1xuICAgICAgdGhpcy5ldmVudFRpbWVyRmlsbC5zdHlsZS53aWR0aCA9IGAke3BjdExlZnR9JWA7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuZXZlbnRCYW5uZXIuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgfVxuXG4gICAgLy8gVmVyZGljdCBNb2RhbFxuICAgIGlmICgocy5waGFzZSA9PT0gJ3JlYWR5X3RvX3VuYmxpbmQnIHx8IHMucGhhc2UgPT09ICd2ZXJkaWN0JykgJiYgcy5yZXN1bHRzKSB7XG4gICAgICBjb25zdCByZXZlYWxlZCA9IHMucGhhc2UgPT09ICd2ZXJkaWN0JztcbiAgICAgIHRoaXMudmVyZGljdEhlYWRpbmcudGV4dENvbnRlbnQgPSByZXZlYWxlZFxuICAgICAgICA/IGBVbmJsaW5kZWQgQW5hbHlzaXM6ICR7cy5jdXJyZW50Q2FzZS5jb21wb3VuZENvZGV9YFxuICAgICAgICA6IGBEYXRhIENvbXBsZXRlOiAke3MuY3VycmVudENhc2UuY29tcG91bmRDb2RlfWA7XG4gICAgICB0aGlzLnVuYmxpbmRHYXRlLmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsIHJldmVhbGVkKTtcbiAgICAgIHRoaXMudmVyZGljdERhdGFXcmFwLmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsICFyZXZlYWxlZCk7XG5cbiAgICAgIGlmIChyZXZlYWxlZCkge1xuICAgICAgICB0aGlzLnJlc0FjdGl2ZUNvZGUudGV4dENvbnRlbnQgPSBgQVJNICR7cy5yZXN1bHRzLmFjdGl2ZS5jb2RlfWA7XG4gICAgICAgIHRoaXMucmVzQWN0aXZlU3Viai50ZXh0Q29udGVudCA9IGAke3MucmVzdWx0cy5hY3RpdmUuc3ViamVjdGl2ZVJlbGllZn0lYDtcbiAgICAgICAgdGhpcy5iYXJBY3RpdmVTdWJqLnN0eWxlLndpZHRoID0gYCR7cy5yZXN1bHRzLmFjdGl2ZS5zdWJqZWN0aXZlUmVsaWVmfSVgO1xuICAgICAgICB0aGlzLmxibEFjdGl2ZU9iai50ZXh0Q29udGVudCA9IHMuY3VycmVudENhc2UuYmlvbWFya2VyTmFtZTtcbiAgICAgICAgdGhpcy5yZXNBY3RpdmVPYmoudGV4dENvbnRlbnQgPSBgJHtzLnJlc3VsdHMuYWN0aXZlLm9iamVjdGl2ZUltcHJvdmVtZW50fSVgO1xuICAgICAgICB0aGlzLmJhckFjdGl2ZU9iai5zdHlsZS53aWR0aCA9IGAke3MucmVzdWx0cy5hY3RpdmUub2JqZWN0aXZlSW1wcm92ZW1lbnR9JWA7XG5cbiAgICAgICAgdGhpcy5yZXNQbGFjZWJvQ29kZS50ZXh0Q29udGVudCA9IGBBUk0gJHtzLnJlc3VsdHMucGxhY2Viby5jb2RlfWA7XG4gICAgICAgIHRoaXMucmVzUGxhY2Vib1N1YmoudGV4dENvbnRlbnQgPSBgJHtzLnJlc3VsdHMucGxhY2Viby5zdWJqZWN0aXZlUmVsaWVmfSVgO1xuICAgICAgICB0aGlzLmJhclBsYWNlYm9TdWJqLnN0eWxlLndpZHRoID0gYCR7cy5yZXN1bHRzLnBsYWNlYm8uc3ViamVjdGl2ZVJlbGllZn0lYDtcbiAgICAgICAgdGhpcy5sYmxQbGFjZWJvT2JqLnRleHRDb250ZW50ID0gcy5jdXJyZW50Q2FzZS5iaW9tYXJrZXJOYW1lO1xuICAgICAgICB0aGlzLnJlc1BsYWNlYm9PYmoudGV4dENvbnRlbnQgPSBgJHtzLnJlc3VsdHMucGxhY2Viby5vYmplY3RpdmVJbXByb3ZlbWVudH0lYDtcbiAgICAgICAgdGhpcy5iYXJQbGFjZWJvT2JqLnN0eWxlLndpZHRoID0gYCR7cy5yZXN1bHRzLnBsYWNlYm8ub2JqZWN0aXZlSW1wcm92ZW1lbnR9JWA7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gRmVlZGJhY2sgLyBDb21wcm9taXNlZCBNb2RhbFxuICAgIGlmICgocy5waGFzZSA9PT0gJ2ZlZWRiYWNrJyB8fCBzLnBoYXNlID09PSAnY29tcHJvbWlzZWQnKSAmJiBzLmxhc3RGZWVkYmFjaykge1xuICAgICAgY29uc3QgZmIgPSBzLmxhc3RGZWVkYmFjaztcbiAgICAgIHRoaXMuZmVlZGJhY2tUaXRsZS50ZXh0Q29udGVudCA9IGZiLmhlYWRsaW5lO1xuICAgICAgdGhpcy5mZWVkYmFja1BvaW50cy50ZXh0Q29udGVudCA9IGZiLmNvbXByb21pc2VkXG4gICAgICAgID8gJ1JFUlVOIFJFUVVJUkVEJ1xuICAgICAgICA6IGZiLnBvaW50c0F3YXJkZWQgPiAwXG4gICAgICAgICAgPyBgKyR7ZmIucG9pbnRzQXdhcmRlZH0gUFRTYFxuICAgICAgICAgIDogJyswIFBUUyc7XG4gICAgICB0aGlzLmZlZWRiYWNrUG9pbnRzLmNsYXNzTmFtZSA9IGBtaW5pLWJhZGdlICR7ZmIuY29tcHJvbWlzZWQgPyAnYW1iZXInIDogZmIuY29ycmVjdCA/ICd0ZWFsJyA6ICd2aW9sZXQnfWA7XG4gICAgICB0aGlzLmZlZWRiYWNrQm9keS50ZXh0Q29udGVudCA9IGZiLmV4cGxhbmF0aW9uO1xuICAgICAgdGhpcy5mZWVkYmFja0JvZHkuY2xhc3NOYW1lID0gYGZlZWRiYWNrLWJveCR7ZmIuY29tcHJvbWlzZWQgPyAnIGNvbXByb21pc2VkJyA6IGZiLmNvcnJlY3QgPyAnJyA6ICcgd3JvbmcnfWA7XG4gICAgICB0aGlzLmZlZWRiYWNrU2NpZW5jZS50ZXh0Q29udGVudCA9IGZiLnNjaWVuY2VOb3RlO1xuXG4gICAgICB0aGlzLmJ0blJlcnVuLmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsICFmYi5jb21wcm9taXNlZCk7XG4gICAgICB0aGlzLmJ0bk5leHRUcmlhbC5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCBmYi5jb21wcm9taXNlZCk7XG4gICAgICB0aGlzLmJ0bk5leHRUcmlhbC50ZXh0Q29udGVudCA9XG4gICAgICAgIHMuY2FzZUluZGV4ICsgMSA+PSBzLnRvdGFsQ2FzZXMgPyAnVmlldyBGaW5hbCBSZXBvcnQnIDogJ05leHQgVHJpYWwgQ2FzZSc7XG4gICAgfVxuXG4gICAgLy8gU3VtbWFyeSBNb2RhbFxuICAgIGlmIChzLnBoYXNlID09PSAnc3VtbWFyeScpIHtcbiAgICAgIGNvbnN0IGFjYyA9XG4gICAgICAgIHMudmVyZGljdHNTdWJtaXR0ZWQgPiAwID8gTWF0aC5yb3VuZCgocy5jb3JyZWN0VmVyZGljdHMgLyBzLnZlcmRpY3RzU3VibWl0dGVkKSAqIDEwMCkgOiAwO1xuICAgICAgdGhpcy5zdW1TY29yZS50ZXh0Q29udGVudCA9IFN0cmluZyhzLnNjb3JlKTtcbiAgICAgIHRoaXMuc3VtQmVzdC50ZXh0Q29udGVudCA9IGBCZXN0IFNjb3JlOiAke3MuYmVzdFNjb3JlfWA7XG4gICAgICB0aGlzLnN1bUFjY3VyYWN5LnRleHRDb250ZW50ID0gYCR7YWNjfSVgO1xuICAgICAgdGhpcy5zdW1JbnNpZ2h0cy50ZXh0Q29udGVudCA9IGBQbGFjZWJvIEJyZWFrdGhyb3VnaHMgTG9nZ2VkOiAke3MucGxhY2Vib0luc2lnaHRzfWA7XG4gICAgICB0aGlzLnN1bW1hcnlSYW5rLnRleHRDb250ZW50ID1cbiAgICAgICAgYWNjID49IDgwID8gJ0NISUVGIElOVkVTVElHQVRPUicgOiBhY2MgPj0gNjAgPyAnU0VOSU9SIFJFU0VBUkNIRVInIDogJ0xBQiBGRUxMT1cnO1xuICAgIH1cbiAgfVxufVxuIl0sCiAgIm1hcHBpbmdzIjogIjs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7QUFBQTtBQUFBO0FBQUEsYUFBTyxVQUFVLFdBQVc7QUFBQTtBQUFBOzs7QUNBNUI7QUFBQTtBQUFBO0FBRUEsVUFBSSxNQUFNLE9BQU8sVUFBVTtBQUEzQixVQUNJLFNBQVM7QUFTYixlQUFTLFNBQVM7QUFBQSxNQUFDO0FBU25CLFVBQUksT0FBTyxRQUFRO0FBQ2pCLGVBQU8sWUFBWSx1QkFBTyxPQUFPLElBQUk7QUFNckMsWUFBSSxDQUFDLElBQUksT0FBTyxFQUFFLFVBQVcsVUFBUztBQUFBLE1BQ3hDO0FBV0EsZUFBUyxHQUFHLElBQUksU0FBUyxNQUFNO0FBQzdCLGFBQUssS0FBSztBQUNWLGFBQUssVUFBVTtBQUNmLGFBQUssT0FBTyxRQUFRO0FBQUEsTUFDdEI7QUFhQSxlQUFTLFlBQVksU0FBUyxPQUFPLElBQUksU0FBUyxNQUFNO0FBQ3RELFlBQUksT0FBTyxPQUFPLFlBQVk7QUFDNUIsZ0JBQU0sSUFBSSxVQUFVLGlDQUFpQztBQUFBLFFBQ3ZEO0FBRUEsWUFBSSxXQUFXLElBQUksR0FBRyxJQUFJLFdBQVcsU0FBUyxJQUFJLEdBQzlDLE1BQU0sU0FBUyxTQUFTLFFBQVE7QUFFcEMsWUFBSSxDQUFDLFFBQVEsUUFBUSxHQUFHLEVBQUcsU0FBUSxRQUFRLEdBQUcsSUFBSSxVQUFVLFFBQVE7QUFBQSxpQkFDM0QsQ0FBQyxRQUFRLFFBQVEsR0FBRyxFQUFFLEdBQUksU0FBUSxRQUFRLEdBQUcsRUFBRSxLQUFLLFFBQVE7QUFBQSxZQUNoRSxTQUFRLFFBQVEsR0FBRyxJQUFJLENBQUMsUUFBUSxRQUFRLEdBQUcsR0FBRyxRQUFRO0FBRTNELGVBQU87QUFBQSxNQUNUO0FBU0EsZUFBUyxXQUFXLFNBQVMsS0FBSztBQUNoQyxZQUFJLEVBQUUsUUFBUSxpQkFBaUIsRUFBRyxTQUFRLFVBQVUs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QUFBQSxNQUN0QjtBQUFBLE1BQ0EsVUFBVTtBQUNSLGVBQU8sUUFBUTtBQUFBLE1BQ2pCO0FBQUEsTUFDQSxjQUFjLFNBQWtCO0FBQzlCLGVBQU8sY0FBYyxPQUFPO0FBQUEsTUFDOUI7QUFBQSxNQUNBLFlBQVk7QUFDVixlQUFPLFVBQVU7QUFBQSxNQUNuQjtBQUFBLE1BQ0EsYUFBYTtBQUNYLGVBQU8sV0FBVztBQUFBLE1BQ3BCO0FBQUEsSUFDRjtBQUVBLFVBQU0sa0JBQWtCLE1BQU07QUFDNUIsWUFBTSxPQUFPLE9BQU8sWUFBWTtBQUNoQyxhQUFPLE1BQU0sU0FBUyxLQUFLO0FBQzNCLGFBQU8sTUFBTSxRQUFRLEtBQUs7QUFDMUIsYUFBTyxNQUFNLFFBQVEsS0FBSztBQUMxQixhQUFPLE1BQU0sWUFBWSxLQUFLO0FBQzlCLGFBQU8sTUFBTSxXQUFXLEtBQUs7QUFDN0IsYUFBTyxNQUFNLFdBQVcsS0FBSztBQUFBLElBQy9CO0FBQ0Esb0JBQWdCO0FBQ2hCLFdBQU8sR0FBRyxVQUFVLGVBQWU7QUFFbkMsV0FBTyxPQUFPO0FBQUEsRUFDaEI7QUFFQSxPQUFLLEtBQUs7IiwKICAibmFtZXMiOiBbIkV2ZW50RW1pdHRlciIsICJpbXBvcnRfcGhhc2VyIiwgIlBoYXNlciIsICJFdmVudEVtaXR0ZXIiLCAiUGhhc2VyIl0KfQo=
