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

  // ../tmp/pf-build-phaser-shim-I5lNPe/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-I5lNPe/phaser-global-shim.cjs"(exports, module) {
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
  var TRACKS = {
    bgm: "assets/audio/bgm_micro_battle.mp3",
    launch: "assets/audio/sfx_launch.wav",
    special: "assets/audio/sfx_special.wav",
    coat: "assets/audio/sfx_coat.wav",
    neutralize: "assets/audio/sfx_neutralize.wav",
    glue: "assets/audio/sfx_glue.wav",
    deflect: "assets/audio/sfx_deflect.wav",
    waste: "assets/audio/sfx_waste_hit.wav",
    bounce: "assets/audio/sfx_bounce.wav",
    macrophage: "assets/audio/sfx_macrophage.wav",
    shockwave: "assets/audio/sfx_shockwave.wav",
    hostHit: "assets/audio/sfx_host_hit.wav",
    waveClear: "assets/audio/sfx_wave_clear.wav",
    uiClick: "assets/audio/sfx_ui_click.wav"
  };
  var GameAudio = class {
    mgr;
    loaded = false;
    bgmWanted = false;
    constructor() {
      this.mgr = createAudio({
        bgmVolume: 0.34,
        sfxVolume: 0.72,
        muteStorageKey: "antibody_artillery_muted",
        defaultSfxMinGapMs: 35
      });
    }
    async preload() {
      if (this.loaded) return;
      this.loaded = true;
      await this.mgr.load(TRACKS);
    }
    unlockAndStartBgm() {
      this.mgr.unlock();
      this.bgmWanted = true;
      if (this.loaded) {
        this.mgr.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 300 });
      } else {
        void this.preload().then(() => {
          if (this.bgmWanted) {
            this.mgr.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 300 });
          }
        });
      }
    }
    toggleMute() {
      this.mgr.unlock();
      return this.mgr.toggleMute();
    }
    isMuted() {
      return this.mgr.isMuted();
    }
    playLaunch() {
      this.mgr.playSfx("launch", { volume: 0.65, jitter: 0.08, minGapMs: 50 });
    }
    playSpecial() {
      this.mgr.playSfx("special", { volume: 0.85, minGapMs: 120 });
    }
    playCoat() {
      this.mgr.playSfx("coat", { volume: 0.65, jitter: 0.1, minGapMs: 35 });
    }
    playNeutralize() {
      this.mgr.playSfx("neutralize", { volume: 0.78, jitter: 0.06, minGapMs: 45 });
    }
    playGlue() {
      this.mgr.playSfx("glue", { volume: 0.72, jitter: 0.08, minGapMs: 50 });
    }
    playDeflect() {
      this.mgr.playSfx("deflect", { volume: 0.7, jitter: 0.08, minGapMs: 45 });
    }
    playWasteHit() {
      this.mgr.playSfx("waste", { volume: 0.55, jitter: 0.1, minGapMs: 50 });
    }
    playBounce() {
      this.mgr.playSfx("bounce", { volume: 0.45, jitter: 0.08, minGapMs: 40 });
    }
    playMacrophage() {
      this.mgr.playSfx("macrophage", { volume: 0.78, minGapMs: 80 });
    }
    playShockwave() {
      this.mgr.playSfx("shockwave", { volume: 0.92, minGapMs: 140 });
    }
    playHostHit() {
      this.mgr.playSfx("hostHit", { volume: 0.85, minGapMs: 120 });
    }
    playWaveClear() {
      this.mgr.playSfx("waveClear", { volume: 0.8, minGapMs: 200 });
    }
    playUiClick() {
      this.mgr.unlock();
      this.mgr.playSfx("uiClick", { volume: 0.65, minGapMs: 40 });
    }
    dispose() {
      this.mgr.dispose();
    }
  };

  // src/scenes/BattleScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());

  // ../home/sandbox/node_modules/eventemitter3/index.mjs
  var import_index = __toESM(require_eventemitter3(), 1);
  var eventemitter3_default = import_index.default;

  // src/waves.ts
  var PRESET_WAVES = [
    {
      wave: 1,
      title: "WAVE 1 \u2014 FIRST RESPONSE",
      subtitle: "Coat viral spikes & glue 3+ bacteria for a Macrophage Shockwave!",
      viruses: 6,
      mutantViruses: 0,
      bacteria: 6,
      wasteCount: 1,
      spawnInterval: 1.55,
      virusSpeed: 42
    },
    {
      wave: 2,
      title: "WAVE 2 \u2014 MUTATED SPIKES",
      subtitle: "Golden shields deflect front shots \u2014 bank off walls or arc over top!",
      viruses: 7,
      mutantViruses: 2,
      bacteria: 7,
      wasteCount: 2,
      spawnInterval: 1.4,
      virusSpeed: 48
    },
    {
      wave: 3,
      title: "WAVE 3 \u2014 BACTERIAL SWARM",
      subtitle: "Chain giant bacterial clumps to unleash Shockwaves & refill Plasma Wave!",
      viruses: 8,
      mutantViruses: 3,
      bacteria: 9,
      wasteCount: 2,
      spawnInterval: 1.3,
      virusSpeed: 53
    },
    {
      wave: 4,
      title: "WAVE 4 \u2014 CELLULAR DEBRIS",
      subtitle: "Floating waste blocks direct fire \u2014 use ricochets & Plasma Waves!",
      viruses: 9,
      mutantViruses: 4,
      bacteria: 9,
      wasteCount: 3,
      spawnInterval: 1.2,
      virusSpeed: 58
    },
    {
      wave: 5,
      title: "WAVE 5 \u2014 CYTOKINE SURGE",
      subtitle: "Heavy viral incursion! Keep Macrophages feeding on clumps!",
      viruses: 11,
      mutantViruses: 5,
      bacteria: 11,
      wasteCount: 3,
      spawnInterval: 1.1,
      virusSpeed: 64
    }
  ];
  function getWaveDefinition(waveNumber) {
    if (waveNumber <= PRESET_WAVES.length) {
      return PRESET_WAVES[waveNumber - 1];
    }
    const extra = waveNumber - PRESET_WAVES.length;
    return {
      wave: waveNumber,
      title: `WAVE ${waveNumber} \u2014 HYPER INFECTION`,
      subtitle: "Escalating viral mutation \u2014 chain shockwaves to survive!",
      viruses: 11 + extra * 2,
      mutantViruses: 5 + Math.floor(extra * 1.5),
      bacteria: 11 + extra * 2,
      wasteCount: Math.min(4, 3 + Math.floor(extra / 2)),
      spawnInterval: Math.max(0.72, 1.05 - extra * 0.06),
      virusSpeed: Math.min(92, 66 + extra * 5)
    };
  }

  // src/physics.ts
  var PROJECTILE_GRAVITY = 380;
  var STANDARD_LAUNCH_SPEED = 760;
  var SPECIAL_LAUNCH_SPEED = 940;
  var MAX_WALL_BOUNCES = 2;
  function computeArenaBounds(viewWidth, viewHeight) {
    const sideMargin = Math.max(24, Math.min(viewWidth * 0.085, 110));
    const topMargin = Math.max(58, Math.min(viewHeight * 0.1, 78));
    const bottomMargin = Math.max(24, Math.min(viewHeight * 0.05, 42));
    const left = sideMargin;
    const right = viewWidth - sideMargin;
    const top = topMargin;
    const bottom = viewHeight - bottomMargin;
    const cannonX = viewWidth * 0.5;
    const cannonY = bottom - Math.max(26, Math.min(viewHeight * 0.06, 44));
    return {
      left,
      right,
      top,
      bottom,
      width: Math.max(200, right - left),
      height: Math.max(200, bottom - top),
      cannonX,
      cannonY
    };
  }
  function clampAimAngle(angleRad) {
    const minAngle = -Math.PI + 0.18;
    const maxAngle = -0.18;
    return Math.max(minAngle, Math.min(maxAngle, angleRad));
  }
  function simulateTrajectory(startX, startY, angleRad, speed, bounds, wastes, maxSteps = 44, stepDt = 0.025) {
    const points = [];
    let x = startX;
    let y = startY;
    let vx = Math.cos(angleRad) * speed;
    let vy = Math.sin(angleRad) * speed;
    let bounces = 0;
    for (let i = 0; i < maxSteps; i++) {
      vy += PROJECTILE_GRAVITY * stepDt;
      x += vx * stepDt;
      y += vy * stepDt;
      let bounced = false;
      if (x < bounds.left + 10) {
        x = bounds.left + 10;
        vx = Math.abs(vx) * 0.94;
        bounces++;
        bounced = true;
      } else if (x > bounds.right - 10) {
        x = bounds.right - 10;
        vx = -Math.abs(vx) * 0.94;
        bounces++;
        bounced = true;
      }
      if (y < bounds.top + 10) {
        y = bounds.top + 10;
        vy = Math.abs(vy) * 0.92;
        bounces++;
        bounced = true;
      }
      points.push({ x, y, bounced });
      if (bounces > MAX_WALL_BOUNCES || y > bounds.bottom + 10) {
        break;
      }
      let hitWaste = false;
      for (const w of wastes) {
        const dx = x - w.x;
        const dy = y - w.y;
        if (dx * dx + dy * dy <= (w.radius + 6) * (w.radius + 6)) {
          hitWaste = true;
          break;
        }
      }
      if (hitWaste) break;
    }
    return points;
  }
  function isMutantShieldDeflect(projX, projY, virusX, virusY) {
    const angleFromVirus = Math.atan2(projY - virusY, projX - virusX);
    return angleFromVirus > 0.35 && angleFromVirus < Math.PI - 0.35;
  }

  // src/scenes/BattleScene.ts
  var BattleScene = class extends import_phaser.default.Scene {
    bus = new eventemitter3_default();
    audio;
    bestScore = 0;
    screen = "title";
    bounds;
    unitScale = 1;
    bgImage;
    fxGraphics;
    aimGraphics;
    cannonBaseGlow;
    cannonSprite;
    hostCells = [];
    shots = [];
    viruses = [];
    bacteria = [];
    clumps = [];
    macrophages = [];
    wastes = [];
    shockwaves = [];
    particles = [];
    bubbles = [];
    nextEntityId = 1;
    nextClumpId = 1;
    // Player & combat state
    aimAngle = -Math.PI / 2;
    aimPower = 1;
    fireCooldown = 0;
    cannonRecoil = 0;
    shotsFiredCount = 0;
    isPointerDown = false;
    touchAimActive = false;
    // Score & progression
    score = 0;
    wave = 1;
    combo = 1;
    comboTimer = 0;
    hostIntegrity = 100;
    maxIntegrity = 100;
    specialAmmo = 1;
    maxSpecialAmmo = 3;
    virusesNeutralized = 0;
    shockwavesTriggered = 0;
    isNewRecord = false;
    // Wave spawning
    currentWaveDef;
    spawnQueue = [];
    spawnTimer = 0;
    waveClearDelay = 0;
    waveBannerTimer = 0;
    // Keyboard & gamepad
    cursors;
    keyA;
    keyD;
    keyW;
    keyS;
    keySpace;
    keyEnter;
    keyF;
    keyE;
    keyP;
    keyEsc;
    gamepadPrevFire = false;
    gamepadPrevSpecial = false;
    onResizeBound;
    simTime = 0;
    isSceneReady = false;
    pendingStart = false;
    constructor() {
      super({ key: "BattleScene" });
    }
    configure(audio, bestScore) {
      this.audio = audio;
      this.bestScore = bestScore;
    }
    setBestScore(bestScore) {
      this.bestScore = Math.max(this.bestScore, bestScore);
      this.emitHud();
    }
    preload() {
      this.load.image("bg_micro", "assets/backgrounds/micro_battlefield.png");
      this.load.image("plasma_cannon", "assets/sprites/plasma_cannon.png");
      this.load.image("antibody_y", "assets/sprites/antibody_y.png");
      this.load.image("virus", "assets/sprites/virus.png");
      this.load.image("mutant_virus", "assets/sprites/mutant_virus.png");
      this.load.image("bacteria", "assets/sprites/bacteria.png");
      this.load.image("macrophage", "assets/sprites/macrophage.png");
      this.load.image("host_cell", "assets/sprites/host_cell.png");
      this.load.image("cellular_waste", "assets/sprites/cellular_waste.png");
    }
    create() {
      this.clearAllEntities();
      this.screen = "title";
      this.simTime = 0;
      this.nextEntityId = 1;
      this.nextClumpId = 1;
      this.score = 0;
      this.wave = 1;
      this.combo = 1;
      this.comboTimer = 0;
      this.hostIntegrity = this.maxIntegrity;
      this.specialAmmo = 1;
      this.virusesNeutralized = 0;
      this.shockwavesTriggered = 0;
      this.isNewRecord = false;
      this.waveBannerTimer = 0;
      this.aimAngle = -Math.PI / 2;
      this.aimPower = 1;
      this.fireCooldown = 0;
      this.cannonRecoil = 0;
      this.shotsFiredCount = 0;
      this.isPointerDown = false;
      this.touchAimActive = false;
      const w = this.scale.width;
      const h = this.scale.height;
      this.bounds = computeArenaBounds(w, h);
      this.unitScale = this.computeUnitScale(w, h);
      this.bgImage = this.add.image(w * 0.5, h * 0.5, "bg_micro").setDepth(0);
      this.fxGraphics = this.add.graphics().setDepth(5);
      this.aimGraphics = this.add.graphics().setDepth(12);
      this.bubbles = [];
      for (let i = 0; i < 26; i++) {
        this.bubbles.push({
          x: Math.random() * w,
          y: Math.random() * h,
          radius: 3 + Math.random() * 9,
          speed: 12 + Math.random() * 24,
          drift: Math.random() * Math.PI * 2,
          alpha: 0.08 + Math.random() * 0.16
        });
      }
      this.createHostCells();
      this.cannonBaseGlow = this.add.circle(this.bounds.cannonX, this.bounds.cannonY, 44 * this.unitScale, 2291199, 0.22).setDepth(13);
      this.cannonSprite = this.add.image(this.bounds.cannonX, this.bounds.cannonY, "plasma_cannon").setOrigin(0.5, 0.72).setDepth(15);
      this.createMacrophages();
      this.handleResize(w, h);
      this.onResizeBound = (gameSize) => {
        this.handleResize(gameSize.width, gameSize.height);
      };
      this.scale.on("resize", this.onResizeBound);
      this.events.once("shutdown", () => {
        this.isSceneReady = false;
        if (this.onResizeBound) {
          this.scale.off("resize", this.onResizeBound);
        }
        this.clearAllEntities();
      });
      this.setupInputs();
      this.isSceneReady = true;
      this.emitHud();
      this.bus.emit("ready");
      if (this.pendingStart) {
        this.pendingStart = false;
        this.startNewGame();
      }
    }
    computeUnitScale(w, h) {
      return import_phaser.default.Math.Clamp(Math.min(w / 1280, h / 720), 0.58, 1.15);
    }
    handleResize(w, h) {
      if (!this.bgImage || !this.cannonSprite) return;
      this.bounds = computeArenaBounds(w, h);
      this.unitScale = this.computeUnitScale(w, h);
      this.bgImage.setPosition(w * 0.5, h * 0.5);
      const scaleX = w / this.bgImage.width;
      const scaleY = h / this.bgImage.height;
      this.bgImage.setScale(Math.max(scaleX, scaleY));
      this.cannonSprite.setPosition(this.bounds.cannonX, this.bounds.cannonY);
      this.cannonSprite.setScale(0.36 * this.unitScale);
      this.cannonBaseGlow.setPosition(this.bounds.cannonX, this.bounds.cannonY);
      this.cannonBaseGlow.setRadius(44 * this.unitScale);
      const offsets = [-0.36, -0.2, 0.2, 0.36];
      for (let i = 0; i < this.hostCells.length; i++) {
        const hc = this.hostCells[i];
        const frac = offsets[i] ?? 0;
        hc.x = this.bounds.cannonX + frac * this.bounds.width;
        hc.baseY = this.bounds.bottom - 18 * this.unitScale - Math.abs(frac) * 30 * this.unitScale;
        hc.y = hc.baseY;
        hc.sprite.setPosition(hc.x, hc.y);
        hc.sprite.setScale(0.27 * this.unitScale);
      }
      if (this.macrophages.length >= 2) {
        this.macrophages[0].homeX = this.bounds.left + 64 * this.unitScale;
        this.macrophages[0].homeY = this.bounds.top + this.bounds.height * 0.34;
        this.macrophages[1].homeX = this.bounds.right - 64 * this.unitScale;
        this.macrophages[1].homeY = this.bounds.top + this.bounds.height * 0.34;
        for (const m of this.macrophages) {
          m.sprite.setScale(0.31 * this.unitScale);
        }
      }
    }
    createHostCells() {
      this.hostCells = [];
      for (let i = 0; i < 4; i++) {
        const sprite = this.add.image(0, 0, "host_cell").setDepth(8);
        this.hostCells.push({
          sprite,
          x: 0,
          y: 0,
          baseY: 0,
          phase: i * 1.4,
          damageFlash: 0
        });
      }
    }
    createMacrophages() {
      this.macrophages = [];
      for (let i = 0; i < 2; i++) {
        const homeX = i === 0 ? this.bounds.left + 64 : this.bounds.right - 64;
        const homeY = this.bounds.top + this.bounds.height * 0.34;
        const sprite = this.add.image(homeX, homeY, "macrophage").setDepth(11);
        this.macrophages.push({
          id: this.nextEntityId++,
          sprite,
          x: homeX,
          y: homeY,
          vx: 0,
          vy: 0,
          homeX,
          homeY,
          patrolPhase: i * Math.PI,
          targetClumpId: null,
          eatPulse: 0
        });
      }
    }
    setupInputs() {
      this.input.mouse?.disableContextMenu();
      this.input.on("pointermove", (pointer) => {
        if (this.screen !== "playing") return;
        this.updateAimFromPoint(pointer.x, pointer.y);
      });
      this.input.on("pointerdown", (pointer) => {
        if (this.screen !== "playing") return;
        this.updateAimFromPoint(pointer.x, pointer.y);
        this.isPointerDown = true;
        if (pointer.rightButtonDown()) {
          this.fireSpecial();
          return;
        }
        if (pointer.wasTouch) {
          this.touchAimActive = true;
        } else {
          this.fireStandard();
        }
      });
      this.input.on("pointerup", (pointer) => {
        if (this.screen !== "playing") return;
        if (this.touchAimActive && pointer.wasTouch) {
          this.updateAimFromPoint(pointer.x, pointer.y);
          this.fireStandard();
        }
        this.isPointerDown = false;
        this.touchAimActive = false;
      });
      if (this.input.keyboard) {
        this.cursors = this.input.keyboard.createCursorKeys();
        this.keyA = this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.A);
        this.keyD = this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.D);
        this.keyW = this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.W);
        this.keyS = this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.S);
        this.keySpace = this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.SPACE);
        this.keyEnter = this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.ENTER);
        this.keyF = this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.F);
        this.keyE = this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.E);
        this.keyP = this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.P);
        this.keyEsc = this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.ESC);
      }
    }
    updateAimFromPoint(px, py) {
      const dx = px - this.bounds.cannonX;
      const dy = py - this.bounds.cannonY;
      const rawAngle = Math.atan2(dy, dx);
      this.aimAngle = clampAimAngle(rawAngle);
      const dist = Math.hypot(dx, dy);
      const maxDist = Math.max(260, this.bounds.height * 0.72);
      this.aimPower = import_phaser.default.Math.Clamp(0.62 + dist / maxDist * 0.52, 0.65, 1.15);
    }
    // --- Public Controls ---
    startNewGame() {
      if (!this.isSceneReady || !this.bounds) {
        this.pendingStart = true;
        return;
      }
      this.audio?.unlockAndStartBgm();
      this.audio?.playUiClick();
      this.clearCombatEntities();
      this.screen = "playing";
      this.score = 0;
      this.wave = 1;
      this.combo = 1;
      this.comboTimer = 0;
      this.hostIntegrity = this.maxIntegrity;
      this.specialAmmo = 1;
      this.virusesNeutralized = 0;
      this.shockwavesTriggered = 0;
      this.isNewRecord = false;
      this.shotsFiredCount = 0;
      this.aimAngle = -Math.PI / 2;
      this.aimPower = 1;
      this.fireCooldown = 0;
      this.waveClearDelay = 0;
      for (const m of this.macrophages) {
        m.targetClumpId = null;
        m.x = m.homeX;
        m.y = m.homeY;
        m.sprite.setPosition(m.x, m.y);
      }
      this.startWave(1);
      this.emitHud();
    }
    pauseGame() {
      if (this.screen !== "playing") return;
      this.audio?.playUiClick();
      this.screen = "paused";
      this.emitHud();
    }
    resumeGame() {
      if (this.screen !== "paused") return;
      this.audio?.playUiClick();
      this.screen = "playing";
      this.emitHud();
    }
    fireStandard(angleOverride, powerOverride) {
      if (this.screen !== "playing") return;
      if (this.fireCooldown > 0) return;
      const angle = angleOverride !== void 0 ? clampAimAngle(angleOverride) : this.aimAngle;
      const power = powerOverride !== void 0 ? import_phaser.default.Math.Clamp(powerOverride, 0.65, 1.15) : this.aimPower;
      this.aimAngle = angle;
      this.fireCooldown = 0.24;
      this.cannonRecoil = 1;
      this.shotsFiredCount++;
      if (this.shotsFiredCount === 4) {
        this.bus.emit("fadeHint");
      }
      const barrelLen = 46 * this.unitScale;
      const muzzleX = this.bounds.cannonX + Math.cos(angle) * barrelLen;
      const muzzleY = this.bounds.cannonY + Math.sin(angle) * barrelLen;
      const speed = STANDARD_LAUNCH_SPEED * power * Math.max(0.82, this.unitScale);
      const spreads = [-0.055, 0, 0.055];
      for (const delta of spreads) {
        this.spawnAntibody(muzzleX, muzzleY, angle + delta, speed, false);
      }
      this.spawnParticles(muzzleX, muzzleY, 2291199, 6, 130);
      this.audio?.playLaunch();
      try {
        navigator.vibrate?.(10);
      } catch {
      }
    }
    fireSpecial(angleOverride) {
      if (this.screen !== "playing") return;
      if (this.specialAmmo <= 0) return;
      const angle = angleOverride !== void 0 ? clampAimAngle(angleOverride) : this.aimAngle;
      this.aimAngle = angle;
      this.specialAmmo--;
      this.fireCooldown = 0.35;
      this.cannonRecoil = 1.4;
      const barrelLen = 46 * this.unitScale;
      const muzzleX = this.bounds.cannonX + Math.cos(angle) * barrelLen;
      const muzzleY = this.bounds.cannonY + Math.sin(angle) * barrelLen;
      const speed = SPECIAL_LAUNCH_SPEED * Math.max(0.85, this.unitScale);
      const count = 12;
      const fanHalf = 0.56;
      for (let i = 0; i < count; i++) {
        const t = i / (count - 1);
        const a = angle - fanHalf + t * fanHalf * 2;
        this.spawnAntibody(muzzleX, muzzleY, a, speed * (0.94 + i % 2 * 0.08), true);
      }
      this.shockwaves.push({
        x: muzzleX,
        y: muzzleY,
        radius: 14,
        maxRadius: 115 * this.unitScale,
        alpha: 0.9,
        color: 16707722
      });
      this.spawnParticles(muzzleX, muzzleY, 16707722, 18, 240);
      this.cameras.main.shake(140, 6e-3);
      this.audio?.playSpecial();
      try {
        navigator.vibrate?.(25);
      } catch {
      }
      this.emitHud();
    }
    spawnAntibody(x, y, angle, speed, isSpecial) {
      const sprite = this.add.image(x, y, "antibody_y").setDepth(14);
      const scale = (isSpecial ? 0.145 : 0.115) * this.unitScale;
      sprite.setScale(scale);
      sprite.setRotation(angle + Math.PI / 2);
      this.shots.push({
        sprite,
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        isSpecial,
        bounces: 0,
        life: isSpecial ? 3.2 : 2.8,
        trail: [{ x, y }],
        hitIds: /* @__PURE__ */ new Set()
      });
    }
    // --- Wave Setup & Spawning ---
    startWave(waveNum) {
      this.wave = waveNum;
      this.currentWaveDef = getWaveDefinition(waveNum);
      this.spawnQueue = [];
      this.spawnTimer = 0.45;
      this.waveClearDelay = 0;
      const totalV = this.currentWaveDef.viruses;
      const totalM = this.currentWaveDef.mutantViruses;
      const totalB = this.currentWaveDef.bacteria;
      let vLeft = totalV;
      let mLeft = totalM;
      let bLeft = totalB;
      while (vLeft > 0 || mLeft > 0 || bLeft > 0) {
        if (bLeft > 0) {
          this.spawnQueue.push({ kind: "bacteria" });
          bLeft--;
        }
        if (vLeft > 0) {
          this.spawnQueue.push({ kind: "virus" });
          vLeft--;
        }
        if (mLeft > 0) {
          this.spawnQueue.push({ kind: "mutant" });
          mLeft--;
        }
        if (bLeft > 0) {
          this.spawnQueue.push({ kind: "bacteria" });
          bLeft--;
        }
      }
      for (let i = 0; i < 4 && this.spawnQueue.length > 0; i++) {
        const next = this.spawnQueue.shift();
        this.spawnTarget(next.kind, true);
      }
      this.setupWasteObstacles(this.currentWaveDef.wasteCount);
      this.waveBannerTimer = 2;
      this.bus.emit("waveBanner", this.currentWaveDef.title, this.currentWaveDef.subtitle);
      this.emitHud();
    }
    setupWasteObstacles(count) {
      for (const w of this.wastes) {
        w.sprite.destroy();
      }
      this.wastes = [];
      for (let i = 0; i < count; i++) {
        const frac = (i + 1) / (count + 1);
        const x = this.bounds.left + this.bounds.width * frac;
        const y = this.bounds.top + this.bounds.height * (0.44 + i % 2 * 0.14);
        const sprite = this.add.image(x, y, "cellular_waste").setDepth(7);
        const radius = 32 * this.unitScale;
        sprite.setScale(radius * 2.15 / 256);
        const dir = i % 2 === 0 ? 1 : -1;
        this.wastes.push({
          sprite,
          x,
          y,
          vx: dir * (24 + i * 7) * this.unitScale,
          vy: Math.sin(i * 2.1) * 8 * this.unitScale,
          radius,
          rotSpeed: dir * (0.28 + i * 0.08)
        });
      }
    }
    spawnTarget(kind, initial = false) {
      const padX = 56 * this.unitScale;
      const x = import_phaser.default.Math.Between(Math.round(this.bounds.left + padX), Math.round(this.bounds.right - padX));
      if (kind === "bacteria") {
        const y2 = initial ? this.bounds.top + import_phaser.default.Math.Between(Math.round(52 * this.unitScale), Math.round(this.bounds.height * 0.36)) : this.bounds.top + 38 * this.unitScale;
        const sprite2 = this.add.image(x, y2, "bacteria").setDepth(9);
        const scale = 0.24 * this.unitScale;
        sprite2.setScale(scale);
        const dir = Math.random() < 0.5 ? -1 : 1;
        sprite2.setFlipX(dir < 0);
        this.bacteria.push({
          id: this.nextEntityId++,
          sprite: sprite2,
          x,
          y: y2,
          vx: dir * (58 + Math.random() * 34) * this.unitScale,
          vy: (10 + Math.random() * 14) * this.unitScale,
          radius: 22 * this.unitScale,
          sticky: false,
          clumpId: null,
          swimPhase: Math.random() * Math.PI * 2,
          attachedAntibody: null
        });
        return;
      }
      const isMutant = kind === "mutant";
      const y = initial ? this.bounds.top + 42 * this.unitScale : this.bounds.top + 22 * this.unitScale;
      const texture = isMutant ? "mutant_virus" : "virus";
      const sprite = this.add.image(x, y, texture).setDepth(10);
      const radius = (isMutant ? 30 : 25) * this.unitScale;
      sprite.setScale(radius * 2.35 / 256);
      const targetHostIndex = Math.floor(Math.random() * this.hostCells.length);
      this.viruses.push({
        id: this.nextEntityId++,
        sprite,
        mutant: isMutant,
        x,
        y,
        vx: (Math.random() - 0.5) * 28,
        vy: this.currentWaveDef.virusSpeed * 0.45,
        radius,
        coat: 0,
        maxCoat: isMutant ? 3 : 2,
        targetHostIndex,
        wobblePhase: Math.random() * Math.PI * 2,
        flashTimer: 0,
        attachedAntibodies: []
      });
    }
    // --- Main Update Loop & Deterministic Step ---
    update(_time, delta) {
      const dt = Math.min(delta / 1e3, 0.05);
      this.stepSimulation(dt);
    }
    stepSimulation(dt) {
      this.simTime += dt;
      this.updateAmbientBubbles(dt);
      this.updateHostCells(dt);
      if (this.screen === "title") {
        this.updateMacrophages(dt);
        this.cannonSprite.setRotation(Math.sin(this.simTime * 0.9) * 0.35);
        this.renderEffects();
        this.aimGraphics.clear();
        return;
      }
      if (this.screen !== "playing") {
        this.renderEffects();
        return;
      }
      this.pollKeyboardAndGamepad(dt);
      if (this.waveBannerTimer > 0) {
        this.waveBannerTimer -= dt;
        if (this.waveBannerTimer <= 0) {
          this.bus.emit("hideWaveBanner");
        }
      }
      if (this.fireCooldown > 0) {
        this.fireCooldown = Math.max(0, this.fireCooldown - dt);
      }
      if (this.cannonRecoil > 0) {
        this.cannonRecoil = Math.max(0, this.cannonRecoil - dt * 5.2);
      }
      if (this.comboTimer > 0) {
        this.comboTimer -= dt;
        if (this.comboTimer <= 0 && this.combo > 1) {
          this.combo = 1;
          this.emitHud();
        }
      }
      const recoilOffset = this.cannonRecoil * 9 * this.unitScale;
      this.cannonSprite.setPosition(
        this.bounds.cannonX - Math.cos(this.aimAngle) * recoilOffset,
        this.bounds.cannonY - Math.sin(this.aimAngle) * recoilOffset
      );
      this.cannonSprite.setRotation(this.aimAngle + Math.PI / 2);
      const stretch = 1 - this.cannonRecoil * 0.1;
      this.cannonSprite.setScale(0.36 * this.unitScale * (1 + this.cannonRecoil * 0.08), 0.36 * this.unitScale * stretch);
      const glowAlpha = this.specialAmmo > 0 ? 0.28 + Math.sin(this.simTime * 6) * 0.12 : 0.12;
      this.cannonBaseGlow.setFillStyle(this.specialAmmo > 0 ? 6812671 : 959977, glowAlpha);
      if (this.spawnQueue.length > 0) {
        this.spawnTimer -= dt;
        if (this.spawnTimer <= 0) {
          const next = this.spawnQueue.shift();
          this.spawnTarget(next.kind);
          this.spawnTimer = this.currentWaveDef.spawnInterval;
        }
      } else if (this.viruses.length === 0) {
        this.waveClearDelay += dt;
        if (this.waveClearDelay >= 1.1) {
          this.audio?.playWaveClear();
          this.addScore(250 * this.wave, this.bounds.cannonX, this.bounds.top + 110, `WAVE ${this.wave} CLEAR!`);
          this.startWave(this.wave + 1);
        }
      }
      this.updateWastes(dt);
      this.updateAntibodyShots(dt);
      this.updateViruses(dt);
      this.updateBacteriaAndClumps(dt);
      this.updateMacrophages(dt);
      this.updateShockwaves(dt);
      this.updateParticles(dt);
      this.renderEffects();
      this.renderTrajectoryPreview();
    }
    pollKeyboardAndGamepad(dt) {
      const turnSpeed = 2;
      if (this.cursors?.left.isDown || this.keyA?.isDown) {
        this.aimAngle = clampAimAngle(this.aimAngle - turnSpeed * dt);
      }
      if (this.cursors?.right.isDown || this.keyD?.isDown) {
        this.aimAngle = clampAimAngle(this.aimAngle + turnSpeed * dt);
      }
      if (this.cursors?.up.isDown || this.keyW?.isDown) {
        this.aimPower = import_phaser.default.Math.Clamp(this.aimPower + 0.65 * dt, 0.65, 1.15);
      }
      if (this.cursors?.down.isDown || this.keyS?.isDown) {
        this.aimPower = import_phaser.default.Math.Clamp(this.aimPower - 0.65 * dt, 0.65, 1.15);
      }
      if (this.keyEnter && import_phaser.default.Input.Keyboard.JustDown(this.keyEnter) || this.keyF && import_phaser.default.Input.Keyboard.JustDown(this.keyF)) {
        this.fireStandard();
      }
      if (this.keySpace && import_phaser.default.Input.Keyboard.JustDown(this.keySpace) || this.keyE && import_phaser.default.Input.Keyboard.JustDown(this.keyE)) {
        this.fireSpecial();
      }
      if (this.keyP && import_phaser.default.Input.Keyboard.JustDown(this.keyP) || this.keyEsc && import_phaser.default.Input.Keyboard.JustDown(this.keyEsc)) {
        this.pauseGame();
      }
      const pads = navigator.getGamepads?.();
      if (pads) {
        for (const pad of pads) {
          if (!pad) continue;
          const ax = pad.axes[0] ?? 0;
          const ay = pad.axes[1] ?? 0;
          if (Math.abs(ax) > 0.2) {
            this.aimAngle = clampAimAngle(this.aimAngle + ax * turnSpeed * dt);
          }
          if (Math.abs(ay) > 0.2) {
            this.aimPower = import_phaser.default.Math.Clamp(this.aimPower - ay * 0.65 * dt, 0.65, 1.15);
          }
          const firePressed = Boolean(pad.buttons[0]?.pressed || pad.buttons[7]?.pressed);
          const specialPressed = Boolean(pad.buttons[1]?.pressed || pad.buttons[2]?.pressed || pad.buttons[6]?.pressed);
          if (firePressed && !this.gamepadPrevFire) {
            this.fireStandard();
          }
          if (specialPressed && !this.gamepadPrevSpecial) {
            this.fireSpecial();
          }
          this.gamepadPrevFire = firePressed;
          this.gamepadPrevSpecial = specialPressed;
          break;
        }
      }
    }
    updateAmbientBubbles(dt) {
      const w = this.scale.width;
      const h = this.scale.height;
      for (const b of this.bubbles) {
        b.y -= b.speed * dt;
        b.x += Math.sin(this.simTime * 0.8 + b.drift) * 8 * dt;
        if (b.y < -20) {
          b.y = h + 20;
          b.x = Math.random() * w;
        }
      }
    }
    updateHostCells(dt) {
      for (const hc of this.hostCells) {
        hc.phase += dt * 2.1;
        hc.y = hc.baseY + Math.sin(hc.phase) * 3.5 * this.unitScale;
        hc.sprite.setPosition(hc.x, hc.y);
        if (hc.damageFlash > 0) {
          hc.damageFlash = Math.max(0, hc.damageFlash - dt);
          if (hc.damageFlash > 0) {
            hc.sprite.setTint(16724838).setTintMode(import_phaser.default.TintModes.FILL);
          } else {
            hc.sprite.clearTint().setTintMode(import_phaser.default.TintModes.MULTIPLY);
          }
        }
      }
    }
    updateWastes(dt) {
      for (const w of this.wastes) {
        w.x += w.vx * dt;
        w.y += w.vy * dt;
        if (w.x < this.bounds.left + w.radius + 14) {
          w.x = this.bounds.left + w.radius + 14;
          w.vx = Math.abs(w.vx);
        } else if (w.x > this.bounds.right - w.radius - 14) {
          w.x = this.bounds.right - w.radius - 14;
          w.vx = -Math.abs(w.vx);
        }
        const minY = this.bounds.top + this.bounds.height * 0.28;
        const maxY = this.bounds.top + this.bounds.height * 0.64;
        if (w.y < minY) {
          w.y = minY;
          w.vy = Math.abs(w.vy);
        } else if (w.y > maxY) {
          w.y = maxY;
          w.vy = -Math.abs(w.vy);
        }
        w.sprite.setPosition(w.x, w.y);
        w.sprite.rotation += w.rotSpeed * dt;
      }
    }
    updateAntibodyShots(dt) {
      for (let i = this.shots.length - 1; i >= 0; i--) {
        const s = this.shots[i];
        s.life -= dt;
        s.vy += PROJECTILE_GRAVITY * dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        let bounced = false;
        if (s.x < this.bounds.left + 10) {
          s.x = this.bounds.left + 10;
          s.vx = Math.abs(s.vx) * 0.94;
          s.bounces++;
          bounced = true;
        } else if (s.x > this.bounds.right - 10) {
          s.x = this.bounds.right - 10;
          s.vx = -Math.abs(s.vx) * 0.94;
          s.bounces++;
          bounced = true;
        }
        if (s.y < this.bounds.top + 10) {
          s.y = this.bounds.top + 10;
          s.vy = Math.abs(s.vy) * 0.92;
          s.bounces++;
          bounced = true;
        }
        if (bounced) {
          this.spawnParticles(s.x, s.y, 6812671, 4, 90);
          this.audio?.playBounce();
        }
        s.sprite.setPosition(s.x, s.y);
        s.sprite.setRotation(Math.atan2(s.vy, s.vx) + Math.PI / 2);
        s.trail.push({ x: s.x, y: s.y });
        if (s.trail.length > (s.isSpecial ? 10 : 7)) {
          s.trail.shift();
        }
        if (s.life <= 0 || s.bounces > MAX_WALL_BOUNCES || s.y > this.bounds.bottom + 40) {
          s.sprite.destroy();
          this.shots.splice(i, 1);
          continue;
        }
        let consumed = false;
        if (!s.isSpecial) {
          for (const w of this.wastes) {
            const dx = s.x - w.x;
            const dy = s.y - w.y;
            const hitR = w.radius + 7 * this.unitScale;
            if (dx * dx + dy * dy <= hitR * hitR) {
              this.spawnParticles(s.x, s.y, 9741240, 6, 110);
              this.audio?.playWasteHit();
              consumed = true;
              break;
            }
          }
        }
        if (consumed) {
          s.sprite.destroy();
          this.shots.splice(i, 1);
          continue;
        }
        for (let vIdx = this.viruses.length - 1; vIdx >= 0; vIdx--) {
          const v = this.viruses[vIdx];
          if (s.hitIds.has(v.id)) continue;
          const dx = s.x - v.x;
          const dy = s.y - v.y;
          const hitR = v.radius + 10 * this.unitScale;
          if (dx * dx + dy * dy <= hitR * hitR) {
            s.hitIds.add(v.id);
            if (v.mutant && !s.isSpecial && isMutantShieldDeflect(s.x, s.y, v.x, v.y)) {
              const nx = dx / Math.max(1, Math.hypot(dx, dy));
              const ny = dy / Math.max(1, Math.hypot(dx, dy));
              const dot = s.vx * nx + s.vy * ny;
              s.vx = (s.vx - 2 * dot * nx) * 0.72;
              s.vy = (s.vy - 2 * dot * ny) * 0.72;
              s.bounces++;
              this.spawnParticles(s.x, s.y, 16498468, 7, 150);
              this.showFloatingText(v.x, v.y + v.radius * 0.8, "DEFLECTED!", "#fbbf24", 13);
              this.audio?.playDeflect();
              break;
            }
            this.coatVirus(v, vIdx, s.x, s.y, s.isSpecial ? 2 : 1);
            if (!s.isSpecial) {
              consumed = true;
            }
            break;
          }
        }
        if (consumed) {
          s.sprite.destroy();
          this.shots.splice(i, 1);
          continue;
        }
        for (const b of this.bacteria) {
          if (s.hitIds.has(b.id)) continue;
          const dx = s.x - b.x;
          const dy = s.y - b.y;
          const hitR = b.radius + 11 * this.unitScale;
          if (dx * dx + dy * dy <= hitR * hitR) {
            s.hitIds.add(b.id);
            this.tagBacterium(b);
            if (!s.isSpecial) {
              consumed = true;
            }
            break;
          }
        }
        if (consumed) {
          s.sprite.destroy();
          this.shots.splice(i, 1);
        }
      }
    }
    coatVirus(v, vIdx, hitX, hitY, amount) {
      v.coat += amount;
      v.flashTimer = 0.12;
      this.spawnParticles(hitX, hitY, 2291199, 8, 130);
      const angle = Math.atan2(hitY - v.y, hitX - v.x);
      const ax = v.x + Math.cos(angle) * (v.radius * 0.88);
      const ay = v.y + Math.sin(angle) * (v.radius * 0.88);
      const latched = this.add.image(ax, ay, "antibody_y").setScale(0.085 * this.unitScale).setRotation(angle - Math.PI / 2).setDepth(11);
      latched.setData("offsetAngle", angle);
      v.attachedAntibodies.push(latched);
      if (v.coat >= v.maxCoat) {
        this.neutralizeVirus(vIdx);
      } else {
        this.audio?.playCoat();
      }
    }
    neutralizeVirus(vIdx) {
      const v = this.viruses[vIdx];
      this.virusesNeutralized++;
      this.bumpCombo();
      const basePts = v.mutant ? 250 : 120;
      const pts = basePts * this.combo;
      this.addScore(pts, v.x, v.y, v.mutant ? `SHATTERED +${pts}` : `NEUTRALIZED +${pts}`);
      this.spawnParticles(v.x, v.y, 2291199, 16, 190);
      this.spawnParticles(v.x, v.y, v.mutant ? 16498468 : 16007006, 10, 150);
      this.audio?.playNeutralize();
      for (const ab of v.attachedAntibodies) {
        ab.destroy();
      }
      v.sprite.destroy();
      this.viruses.splice(vIdx, 1);
    }
    updateViruses(dt) {
      const speed = this.currentWaveDef.virusSpeed * Math.max(0.8, this.unitScale);
      for (let i = this.viruses.length - 1; i >= 0; i--) {
        const v = this.viruses[i];
        v.wobblePhase += dt * 2.6;
        const host = this.hostCells[v.targetHostIndex] ?? this.hostCells[0];
        const dx = host.x - v.x;
        const dy = host.y - v.y;
        const dist = Math.max(1, Math.hypot(dx, dy));
        const slowFactor = Math.max(0.45, 1 - v.coat * 0.22);
        const desiredVx = dx / dist * speed * slowFactor + Math.sin(v.wobblePhase) * 26 * this.unitScale;
        const desiredVy = dy / dist * speed * slowFactor;
        v.vx = import_phaser.default.Math.Linear(v.vx, desiredVx, dt * 2.2);
        v.vy = import_phaser.default.Math.Linear(v.vy, desiredVy, dt * 2.2);
        v.x += v.vx * dt;
        v.y += v.vy * dt;
        v.x = import_phaser.default.Math.Clamp(v.x, this.bounds.left + v.radius, this.bounds.right - v.radius);
        v.sprite.setPosition(v.x, v.y);
        v.sprite.setRotation(Math.sin(v.wobblePhase * 0.7) * 0.14);
        if (v.flashTimer > 0) {
          v.flashTimer -= dt;
          if (v.flashTimer > 0) {
            v.sprite.setTint(6812671).setTintMode(import_phaser.default.TintModes.FILL);
          } else {
            v.sprite.clearTint().setTintMode(import_phaser.default.TintModes.MULTIPLY);
          }
        }
        for (const ab of v.attachedAntibodies) {
          const ang = ab.getData("offsetAngle") ?? 0;
          ab.setPosition(v.x + Math.cos(ang) * (v.radius * 0.88), v.y + Math.sin(ang) * (v.radius * 0.88));
        }
        if (dist <= v.radius + 26 * this.unitScale) {
          this.onVirusDocked(i, host);
        }
      }
    }
    onVirusDocked(vIdx, host) {
      const v = this.viruses[vIdx];
      host.damageFlash = 0.45;
      this.hostIntegrity = Math.max(0, this.hostIntegrity - (v.mutant ? 25 : 20));
      this.combo = 1;
      this.comboTimer = 0;
      this.spawnParticles(host.x, host.y, 16724838, 18, 200);
      this.showFloatingText(host.x, host.y - 26, "HOST DOCKED!", "#ff5c7c", 16);
      this.cameras.main.shake(220, 0.011);
      this.audio?.playHostHit();
      try {
        navigator.vibrate?.([35, 30, 35]);
      } catch {
      }
      for (const ab of v.attachedAntibodies) {
        ab.destroy();
      }
      v.sprite.destroy();
      this.viruses.splice(vIdx, 1);
      if (this.hostIntegrity <= 0) {
        this.triggerGameOver();
      } else {
        this.emitHud();
      }
    }
    // --- Bacteria & Agglutination Clumping ---
    tagBacterium(b) {
      const wasSticky = b.sticky;
      b.sticky = true;
      b.vx *= 0.25;
      b.vy *= 0.25;
      if (!b.attachedAntibody) {
        b.attachedAntibody = this.add.image(b.x, b.y - 12 * this.unitScale, "antibody_y").setScale(0.08 * this.unitScale).setDepth(10);
      }
      this.spawnParticles(b.x, b.y, 2291199, 8, 120);
      this.audio?.playGlue();
      const mergeRadius = 158 * this.unitScale;
      let joinedClump = null;
      for (const other of this.bacteria) {
        if (other.id === b.id || !other.sticky) continue;
        const dist = Math.hypot(other.x - b.x, other.y - b.y);
        if (dist <= mergeRadius) {
          if (other.clumpId !== null) {
            joinedClump = this.clumps.find((c) => c.id === other.clumpId) ?? null;
            if (joinedClump) break;
          } else {
            joinedClump = this.createClump([other, b]);
            break;
          }
        }
      }
      if (joinedClump && b.clumpId !== joinedClump.id) {
        this.addMemberToClump(joinedClump, b);
      } else if (wasSticky && b.clumpId === null) {
        this.createClump([b]);
      }
    }
    createClump(members) {
      const id = this.nextClumpId++;
      const label = this.add.text(0, 0, "", {
        fontFamily: "LilitaOne, ChakraPetch, sans-serif",
        fontSize: `${Math.round(14 * this.unitScale)}px`,
        color: "#fef08a",
        stroke: "#032038",
        strokeThickness: 4
      }).setOrigin(0.5).setDepth(16);
      const clump = {
        id,
        memberIds: [],
        x: 0,
        y: 0,
        label,
        targetedByMacrophage: null,
        pulsePhase: 0
      };
      this.clumps.push(clump);
      for (const m of members) {
        this.addMemberToClump(clump, m);
      }
      return clump;
    }
    addMemberToClump(clump, b) {
      if (b.clumpId === clump.id) return;
      if (b.clumpId !== null) {
        const oldIdx = this.clumps.findIndex((c) => c.id === b.clumpId);
        if (oldIdx !== -1) {
          const old = this.clumps[oldIdx];
          for (const mid of old.memberIds) {
            const mb = this.bacteria.find((item) => item.id === mid);
            if (mb) {
              mb.clumpId = clump.id;
              if (!clump.memberIds.includes(mid)) clump.memberIds.push(mid);
            }
          }
          old.label.destroy();
          this.clumps.splice(oldIdx, 1);
        }
      } else {
        b.clumpId = clump.id;
        if (!clump.memberIds.includes(b.id)) {
          clump.memberIds.push(b.id);
        }
      }
      b.vx = 0;
      b.vy = 0;
      this.recomputeClumpCenter(clump);
      if (clump.memberIds.length === 3) {
        this.showFloatingText(clump.x, clump.y - 26, "GIANT CLUMP \xD73!", "#67f3ff", 17);
      }
    }
    recomputeClumpCenter(clump) {
      let sx = 0;
      let sy = 0;
      let count = 0;
      for (const id of clump.memberIds) {
        const b = this.bacteria.find((item) => item.id === id);
        if (b) {
          sx += b.x;
          sy += b.y;
          count++;
        }
      }
      if (count > 0) {
        clump.x = sx / count;
        clump.y = sy / count;
        clump.label.setPosition(clump.x, clump.y - 30 * this.unitScale);
        clump.label.setText(count >= 3 ? `GIANT \xD7${count}!` : `CLUMP \xD7${count}`);
        clump.label.setColor(count >= 3 ? "#fef08a" : "#67f3ff");
      }
    }
    updateBacteriaAndClumps(dt) {
      const pullRadius = 175 * this.unitScale;
      const snapDist = 56 * this.unitScale;
      const clumpMergeDist = 155 * this.unitScale;
      for (let i = 0; i < this.clumps.length; i++) {
        for (let j = i + 1; j < this.clumps.length; j++) {
          const c1 = this.clumps[i];
          const c2 = this.clumps[j];
          if (Math.hypot(c1.x - c2.x, c1.y - c2.y) <= clumpMergeDist) {
            const memberId = c2.memberIds[0];
            const member = this.bacteria.find((b) => b.id === memberId);
            if (member) {
              this.addMemberToClump(c1, member);
              j--;
            }
          }
        }
      }
      for (const b of this.bacteria) {
        b.swimPhase += dt * 4.5;
        if (b.clumpId !== null) {
          const clump = this.clumps.find((c) => c.id === b.clumpId);
          if (clump) {
            const dx = clump.x - b.x;
            const dy = clump.y - b.y;
            const d = Math.hypot(dx, dy);
            if (d > 24 * this.unitScale) {
              b.x += dx / d * 90 * dt;
              b.y += dy / d * 90 * dt;
            }
          }
        } else {
          if (b.sticky) {
            for (const other of this.bacteria) {
              if (other.id === b.id || !other.sticky) continue;
              const dx = other.x - b.x;
              const dy = other.y - b.y;
              const d = Math.hypot(dx, dy);
              if (d < pullRadius && d > 1) {
                b.x += dx / d * 75 * dt;
                b.y += dy / d * 75 * dt;
                if (d <= snapDist) {
                  if (other.clumpId !== null) {
                    const clump = this.clumps.find((c) => c.id === other.clumpId);
                    if (clump) this.addMemberToClump(clump, b);
                  } else {
                    this.createClump([other, b]);
                  }
                  break;
                }
              }
            }
          }
          b.x += b.vx * dt;
          b.y += (b.vy + Math.sin(b.swimPhase) * (b.sticky ? 6 : 24) * this.unitScale) * dt;
          if (b.x < this.bounds.left + 26 * this.unitScale) {
            b.x = this.bounds.left + 26 * this.unitScale;
            b.vx = Math.abs(b.vx);
            b.sprite.setFlipX(false);
          } else if (b.x > this.bounds.right - 26 * this.unitScale) {
            b.x = this.bounds.right - 26 * this.unitScale;
            b.vx = -Math.abs(b.vx);
            b.sprite.setFlipX(true);
          }
          const minY = this.bounds.top + 30 * this.unitScale;
          const maxY = this.bounds.top + this.bounds.height * 0.68;
          if (b.y < minY) {
            b.y = minY;
            b.vy = Math.abs(b.vy);
          } else if (b.y > maxY) {
            b.y = maxY;
            b.vy = -Math.abs(b.vy);
          }
        }
        b.sprite.setPosition(b.x, b.y);
        b.sprite.setRotation(Math.sin(b.swimPhase) * (b.clumpId !== null ? 0.05 : 0.14));
        if (b.attachedAntibody) {
          b.attachedAntibody.setPosition(b.x, b.y - 14 * this.unitScale);
        }
      }
      for (const c of this.clumps) {
        c.pulsePhase += dt * 4.2;
        this.recomputeClumpCenter(c);
      }
    }
    // --- Friendly Macrophages & Giant Cluster Shockwaves ---
    updateMacrophages(dt) {
      for (const m of this.macrophages) {
        m.patrolPhase += dt * 1.4;
        if (m.eatPulse > 0) {
          m.eatPulse = Math.max(0, m.eatPulse - dt * 3);
        }
        let targetX = m.homeX + Math.sin(m.patrolPhase) * 28 * this.unitScale;
        let targetY = m.homeY + Math.cos(m.patrolPhase * 0.8) * 46 * this.unitScale;
        let speed = 95 * this.unitScale;
        if (this.screen === "playing") {
          let targetClump = m.targetClumpId !== null ? this.clumps.find((c) => c.id === m.targetClumpId) ?? null : null;
          if (!targetClump) {
            m.targetClumpId = null;
            let bestClump = null;
            for (const c of this.clumps) {
              if (c.targetedByMacrophage !== null && c.targetedByMacrophage !== m.id) continue;
              if (!bestClump || c.memberIds.length > bestClump.memberIds.length) {
                bestClump = c;
              }
            }
            if (bestClump) {
              targetClump = bestClump;
              m.targetClumpId = bestClump.id;
              bestClump.targetedByMacrophage = m.id;
            }
          }
          if (targetClump) {
            targetX = targetClump.x;
            targetY = targetClump.y;
            speed = (targetClump.memberIds.length >= 3 ? 255 : 195) * this.unitScale;
            const dist2 = Math.hypot(targetX - m.x, targetY - m.y);
            if (dist2 <= 30 * this.unitScale) {
              this.engulfClump(m, targetClump);
              m.targetClumpId = null;
            }
          }
        }
        const dx = targetX - m.x;
        const dy = targetY - m.y;
        const dist = Math.max(1, Math.hypot(dx, dy));
        const step = Math.min(dist, speed * dt);
        m.x += dx / dist * step;
        m.y += dy / dist * step;
        m.sprite.setPosition(m.x, m.y);
        const baseScale = 0.31 * this.unitScale;
        const wobble = 1 + Math.sin(m.patrolPhase * 2.2) * 0.04 + m.eatPulse * 0.22;
        m.sprite.setScale(baseScale * wobble, baseScale * (2 - wobble));
      }
    }
    engulfClump(m, clump) {
      const count = clump.memberIds.length;
      const cx = clump.x;
      const cy = clump.y;
      m.eatPulse = 1;
      this.bumpCombo();
      for (const id of clump.memberIds) {
        const idx = this.bacteria.findIndex((b) => b.id === id);
        if (idx !== -1) {
          const b = this.bacteria[idx];
          b.attachedAntibody?.destroy();
          b.sprite.destroy();
          this.bacteria.splice(idx, 1);
        }
      }
      const cIdx = this.clumps.findIndex((c) => c.id === clump.id);
      if (cIdx !== -1) {
        this.clumps[cIdx].label.destroy();
        this.clumps.splice(cIdx, 1);
      }
      const pts = 140 * count * this.combo;
      this.addScore(pts, cx, cy, `CLEANUP \xD7${count} +${pts}`);
      this.spawnParticles(cx, cy, 10741301, 12 + count * 3, 175);
      this.audio?.playMacrophage();
      if (count >= 3) {
        this.triggerClusterShockwave(cx, cy, count);
      }
    }
    triggerClusterShockwave(x, y, clumpSize) {
      this.shockwavesTriggered++;
      const maxRadius = (210 + (clumpSize - 3) * 35) * this.unitScale;
      this.shockwaves.push({
        x,
        y,
        radius: 16,
        maxRadius,
        alpha: 1,
        color: 2291199
      });
      this.shockwaves.push({
        x,
        y,
        radius: 8,
        maxRadius: maxRadius * 0.82,
        alpha: 0.95,
        color: 16707722
      });
      if (this.specialAmmo < this.maxSpecialAmmo) {
        this.specialAmmo++;
      }
      this.showFloatingText(x, y - 34, "SHOCKWAVE! +1 PLASMA WAVE", "#fef08a", 20);
      this.spawnParticles(x, y, 2291199, 26, 280);
      this.spawnParticles(x, y, 16707722, 16, 240);
      this.cameras.main.shake(200, 9e-3);
      this.audio?.playShockwave();
      try {
        navigator.vibrate?.(35);
      } catch {
      }
      for (let i = this.viruses.length - 1; i >= 0; i--) {
        const v = this.viruses[i];
        if (Math.hypot(v.x - x, v.y - y) <= maxRadius) {
          this.neutralizeVirus(i);
        }
      }
      for (const b of this.bacteria) {
        if (!b.sticky && Math.hypot(b.x - x, b.y - y) <= maxRadius) {
          this.tagBacterium(b);
        }
      }
      this.emitHud();
    }
    updateShockwaves(dt) {
      for (let i = this.shockwaves.length - 1; i >= 0; i--) {
        const sw = this.shockwaves[i];
        sw.radius += (sw.maxRadius - sw.radius) * Math.min(1, dt * 8.5) + 140 * dt;
        sw.alpha -= dt * 1.65;
        if (sw.alpha <= 0 || sw.radius >= sw.maxRadius) {
          this.shockwaves.splice(i, 1);
        }
      }
    }
    spawnParticles(x, y, color, count, maxSpeed) {
      for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = (0.3 + Math.random() * 0.7) * maxSpeed;
        const life = 0.28 + Math.random() * 0.34;
        this.particles.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          radius: (2.5 + Math.random() * 4.5) * this.unitScale,
          color,
          life,
          maxLife: life
        });
      }
    }
    updateParticles(dt) {
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.life -= dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= 0.94;
        p.vy *= 0.94;
        if (p.life <= 0) {
          this.particles.splice(i, 1);
        }
      }
    }
    // --- Rendering Vector Effects & Physics Trajectory Arc ---
    renderEffects() {
      const g = this.fxGraphics;
      g.clear();
      for (const b of this.bubbles) {
        g.fillStyle(8317178, b.alpha);
        g.fillCircle(b.x, b.y, b.radius);
        g.lineStyle(1, 14744319, b.alpha * 0.9);
        g.strokeCircle(b.x, b.y, b.radius);
      }
      g.lineStyle(3, 2291199, 0.24);
      g.beginPath();
      g.moveTo(this.bounds.left, this.bounds.top + 12);
      g.lineTo(this.bounds.left, this.bounds.bottom - 18);
      g.moveTo(this.bounds.right, this.bounds.top + 12);
      g.lineTo(this.bounds.right, this.bounds.bottom - 18);
      g.strokePath();
      for (const b of this.bacteria) {
        if (b.sticky) {
          g.fillStyle(2291199, 0.2);
          g.fillCircle(b.x, b.y, b.radius * 1.28);
          g.lineStyle(2, 6812671, 0.55);
          g.strokeCircle(b.x, b.y, b.radius * 1.28);
        }
      }
      for (const c of this.clumps) {
        const members = c.memberIds.map((id) => this.bacteria.find((b) => b.id === id)).filter((b) => Boolean(b));
        const isGiant = members.length >= 3;
        const pulse = 1 + Math.sin(c.pulsePhase) * 0.08;
        g.fillStyle(isGiant ? 16707722 : 2291199, isGiant ? 0.16 : 0.12);
        g.fillCircle(c.x, c.y, (30 + members.length * 9) * this.unitScale * pulse);
        g.lineStyle(2.5, isGiant ? 16707722 : 6812671, 0.65);
        g.strokeCircle(c.x, c.y, (30 + members.length * 9) * this.unitScale * pulse);
        g.lineStyle(3, 6812671, 0.85);
        for (let i = 0; i < members.length; i++) {
          for (let j = i + 1; j < members.length; j++) {
            g.beginPath();
            g.moveTo(members[i].x, members[i].y);
            g.lineTo(members[j].x, members[j].y);
            g.strokePath();
          }
        }
      }
      for (const v of this.viruses) {
        if (v.mutant) {
          g.lineStyle(4, 16498468, 0.72);
          g.beginPath();
          g.arc(v.x, v.y, v.radius + 5 * this.unitScale, 0.35, Math.PI - 0.35, false);
          g.strokePath();
        }
      }
      for (const s of this.shots) {
        if (s.isSpecial) {
          g.fillStyle(16707722, 0.22);
          g.fillCircle(s.x, s.y, 18 * this.unitScale);
          g.lineStyle(2, 16707722, 0.72);
          g.strokeCircle(s.x, s.y, 18 * this.unitScale);
        }
        if (s.trail.length < 2) continue;
        const color = s.isSpecial ? 16707722 : 2291199;
        for (let i = 1; i < s.trail.length; i++) {
          const alpha = i / s.trail.length * 0.65;
          g.lineStyle((s.isSpecial ? 5 : 3) * this.unitScale, color, alpha);
          g.beginPath();
          g.moveTo(s.trail[i - 1].x, s.trail[i - 1].y);
          g.lineTo(s.trail[i].x, s.trail[i].y);
          g.strokePath();
        }
      }
      for (const sw of this.shockwaves) {
        g.lineStyle(6 * this.unitScale, sw.color, Math.max(0, sw.alpha));
        g.strokeCircle(sw.x, sw.y, sw.radius);
        g.fillStyle(sw.color, Math.max(0, sw.alpha * 0.12));
        g.fillCircle(sw.x, sw.y, sw.radius);
      }
      for (const p of this.particles) {
        const a = Math.max(0, p.life / p.maxLife);
        g.fillStyle(p.color, a);
        g.fillCircle(p.x, p.y, p.radius * a);
      }
    }
    renderTrajectoryPreview() {
      const g = this.aimGraphics;
      g.clear();
      const barrelLen = 46 * this.unitScale;
      const startX = this.bounds.cannonX + Math.cos(this.aimAngle) * barrelLen;
      const startY = this.bounds.cannonY + Math.sin(this.aimAngle) * barrelLen;
      const speed = STANDARD_LAUNCH_SPEED * this.aimPower * Math.max(0.82, this.unitScale);
      const pts = simulateTrajectory(
        startX,
        startY,
        this.aimAngle,
        speed,
        this.bounds,
        this.wastes,
        40,
        0.025
      );
      for (let i = 0; i < pts.length; i++) {
        const p = pts[i];
        const frac = 1 - i / pts.length;
        if (p.bounced) {
          g.lineStyle(2.5, 16707722, 0.9);
          g.strokeCircle(p.x, p.y, 9 * this.unitScale);
        }
        if (i % 2 === 0) {
          g.fillStyle(6812671, 0.25 + frac * 0.65);
          g.fillCircle(p.x, p.y, (2.4 + frac * 3.2) * this.unitScale);
        }
      }
    }
    // --- Scoring, Floating Text & Game Over ---
    bumpCombo() {
      this.combo = Math.min(12, this.combo + 1);
      this.comboTimer = 4;
    }
    addScore(points, x, y, label) {
      this.score += points;
      if (this.score > this.bestScore) {
        this.bestScore = this.score;
        this.isNewRecord = true;
        this.bus.emit("newBest", this.bestScore, this.wave);
      }
      this.showFloatingText(x, y, label, "#67f3ff", 16);
      this.emitHud();
    }
    showFloatingText(x, y, text, color, sizePx) {
      const txt = this.add.text(x, y, text, {
        fontFamily: "LilitaOne, ChakraPetch, sans-serif",
        fontSize: `${Math.round(sizePx * this.unitScale)}px`,
        color,
        stroke: "#03172b",
        strokeThickness: 4
      }).setOrigin(0.5).setDepth(20);
      this.tweens.add({
        targets: txt,
        y: y - 42 * this.unitScale,
        alpha: 0,
        duration: 850,
        ease: "Cubic.easeOut",
        onComplete: () => txt.destroy()
      });
    }
    triggerGameOver() {
      this.screen = "gameover";
      this.bus.emit("gameover", this.score, this.wave);
      this.emitHud();
    }
    clearCombatEntities() {
      for (const s of this.shots) s.sprite.destroy();
      this.shots = [];
      for (const v of this.viruses) {
        for (const ab of v.attachedAntibodies) ab.destroy();
        v.sprite.destroy();
      }
      this.viruses = [];
      for (const b of this.bacteria) {
        b.attachedAntibody?.destroy();
        b.sprite.destroy();
      }
      this.bacteria = [];
      for (const c of this.clumps) c.label.destroy();
      this.clumps = [];
      for (const w of this.wastes) w.sprite.destroy();
      this.wastes = [];
      this.shockwaves = [];
      this.particles = [];
    }
    clearAllEntities() {
      this.clearCombatEntities();
      for (const hc of this.hostCells) hc.sprite.destroy();
      this.hostCells = [];
      for (const m of this.macrophages) m.sprite.destroy();
      this.macrophages = [];
    }
    getHudSnapshot() {
      return {
        screen: this.screen,
        score: this.score,
        bestScore: this.bestScore,
        wave: this.wave,
        combo: this.combo,
        hostIntegrity: this.hostIntegrity,
        maxIntegrity: this.maxIntegrity,
        specialAmmo: this.specialAmmo,
        maxSpecialAmmo: this.maxSpecialAmmo,
        virusesNeutralized: this.virusesNeutralized,
        shockwavesTriggered: this.shockwavesTriggered,
        isNewRecord: this.isNewRecord
      };
    }
    getDebugState() {
      return {
        screen: this.screen,
        score: this.score,
        bestScore: this.bestScore,
        wave: this.wave,
        combo: this.combo,
        lives: Math.ceil(this.hostIntegrity / 20),
        hostIntegrity: this.hostIntegrity,
        specialAmmo: this.specialAmmo,
        virusesActive: this.viruses.length,
        bacteriaActive: this.bacteria.length,
        clumpsActive: this.clumps.length,
        shockwavesTriggered: this.shockwavesTriggered,
        player: {
          x: Math.round(this.bounds?.cannonX ?? 0),
          y: Math.round(this.bounds?.cannonY ?? 0),
          aimAngle: Number(this.aimAngle.toFixed(3))
        }
      };
    }
    emitHud() {
      this.bus.emit("hud", this.getHudSnapshot());
    }
  };

  // src/ui.ts
  var UIController = class {
    hudTop;
    hudBottom;
    hudWave;
    hudScore;
    hudComboPill;
    hudCombo;
    hudIntegrityVal;
    hudIntegrityFill;
    btnMute;
    btnPause;
    btnSpecial;
    specialPips;
    specialKeyHint;
    controlHint;
    waveBanner;
    waveBannerTitle;
    waveBannerSub;
    overlayTitle;
    titleBestBadge;
    btnStart;
    overlayPause;
    btnResume;
    btnRestartPause;
    overlayGameOver;
    gameoverRecordBadge;
    goScore;
    goBest;
    goWave;
    goShockwaves;
    btnRetry;
    bannerTimer = null;
    lastCombo = 1;
    isTouch = false;
    constructor(actions) {
      this.hudTop = document.getElementById("hud-top");
      this.hudBottom = document.getElementById("hud-bottom");
      this.hudWave = document.getElementById("hud-wave");
      this.hudScore = document.getElementById("hud-score");
      this.hudComboPill = document.getElementById("hud-combo-pill");
      this.hudCombo = document.getElementById("hud-combo");
      this.hudIntegrityVal = document.getElementById("hud-integrity-val");
      this.hudIntegrityFill = document.getElementById("hud-integrity-fill");
      this.btnMute = document.getElementById("btn-mute");
      this.btnPause = document.getElementById("btn-pause");
      this.btnSpecial = document.getElementById("btn-special");
      this.specialPips = document.getElementById("special-pips");
      this.specialKeyHint = document.getElementById("special-key-hint");
      this.controlHint = document.getElementById("control-hint");
      this.waveBanner = document.getElementById("wave-banner");
      this.waveBannerTitle = document.getElementById("wave-banner-title");
      this.waveBannerSub = document.getElementById("wave-banner-sub");
      this.overlayTitle = document.getElementById("overlay-title");
      this.titleBestBadge = document.getElementById("title-best-badge");
      this.btnStart = document.getElementById("btn-start");
      this.overlayPause = document.getElementById("overlay-pause");
      this.btnResume = document.getElementById("btn-resume");
      this.btnRestartPause = document.getElementById("btn-restart-pause");
      this.overlayGameOver = document.getElementById("overlay-gameover");
      this.gameoverRecordBadge = document.getElementById("gameover-record-badge");
      this.goScore = document.getElementById("go-score");
      this.goBest = document.getElementById("go-best");
      this.goWave = document.getElementById("go-wave");
      this.goShockwaves = document.getElementById("go-shockwaves");
      this.btnRetry = document.getElementById("btn-retry");
      this.isTouch = window.matchMedia?.("(pointer: coarse)").matches ?? false;
      this.updateDeviceCopy();
      window.addEventListener("touchstart", () => {
        if (!this.isTouch) {
          this.isTouch = true;
          this.updateDeviceCopy();
        }
      }, { passive: true, once: true });
      this.btnStart.addEventListener("click", (e) => {
        e.stopPropagation();
        actions.onStart();
      });
      this.btnRetry.addEventListener("click", (e) => {
        e.stopPropagation();
        actions.onRetry();
      });
      this.btnPause.addEventListener("click", (e) => {
        e.stopPropagation();
        actions.onPause();
      });
      this.btnResume.addEventListener("click", (e) => {
        e.stopPropagation();
        actions.onResume();
      });
      this.btnRestartPause.addEventListener("click", (e) => {
        e.stopPropagation();
        actions.onRetry();
      });
      this.btnMute.addEventListener("click", (e) => {
        e.stopPropagation();
        const muted = actions.onToggleMute();
        this.setMutedState(muted);
      });
      this.btnSpecial.addEventListener("click", (e) => {
        e.stopPropagation();
        actions.onFireSpecial();
      });
    }
    updateDeviceCopy() {
      if (this.isTouch) {
        this.controlHint.textContent = "Drag to Aim & Release to Fire \u2022 Tap Plasma Wave";
        this.specialKeyHint.textContent = "TAP";
      } else {
        this.controlHint.textContent = "Aim & Click to Fire \u2022 Space / Right-Click: Plasma Wave";
        this.specialKeyHint.textContent = "SPACE";
      }
    }
    setMutedState(muted) {
      this.btnMute.textContent = muted ? "SFX OFF" : "SFX ON";
    }
    fadeControlHint() {
      this.controlHint.classList.add("faded");
    }
    showWaveBanner(title, subtitle) {
      this.waveBannerTitle.textContent = title;
      this.waveBannerSub.textContent = subtitle;
      this.waveBanner.classList.add("show");
      if (this.bannerTimer !== null) {
        window.clearTimeout(this.bannerTimer);
        this.bannerTimer = null;
      }
    }
    hideWaveBanner() {
      this.waveBanner.classList.remove("show");
      if (this.bannerTimer !== null) {
        window.clearTimeout(this.bannerTimer);
        this.bannerTimer = null;
      }
    }
    update(snapshot) {
      const isPlaying = snapshot.screen === "playing";
      const isPaused = snapshot.screen === "paused";
      const isTitle = snapshot.screen === "title";
      const isGameOver = snapshot.screen === "gameover";
      this.overlayTitle.classList.toggle("visible", isTitle);
      this.overlayPause.classList.toggle("visible", isPaused);
      this.overlayGameOver.classList.toggle("visible", isGameOver);
      this.hudTop.classList.toggle("visible", isPlaying || isPaused);
      this.hudBottom.classList.toggle("visible", isPlaying || isPaused);
      if (snapshot.bestScore > 0) {
        this.titleBestBadge.textContent = `BEST SCORE: ${snapshot.bestScore.toLocaleString()}`;
        this.titleBestBadge.classList.remove("hidden");
      } else {
        this.titleBestBadge.classList.add("hidden");
      }
      this.hudWave.textContent = String(snapshot.wave);
      this.hudScore.textContent = snapshot.score.toLocaleString();
      if (snapshot.combo > 1) {
        this.hudComboPill.classList.remove("hidden");
        this.hudCombo.textContent = `x${snapshot.combo}`;
        if (snapshot.combo !== this.lastCombo) {
          this.hudComboPill.classList.add("pop");
          window.setTimeout(() => this.hudComboPill.classList.remove("pop"), 150);
        }
      } else {
        this.hudComboPill.classList.add("hidden");
      }
      this.lastCombo = snapshot.combo;
      const pct = Math.max(0, Math.min(100, Math.round(snapshot.hostIntegrity / snapshot.maxIntegrity * 100)));
      this.hudIntegrityVal.textContent = `${pct}%`;
      this.hudIntegrityFill.style.width = `${pct}%`;
      this.hudIntegrityFill.classList.toggle("low", pct <= 40);
      const pips = this.specialPips.children;
      for (let i = 0; i < pips.length; i++) {
        pips[i].classList.toggle("filled", i < snapshot.specialAmmo);
      }
      const hasSpecial = snapshot.specialAmmo > 0;
      this.btnSpecial.disabled = !hasSpecial;
      this.btnSpecial.classList.toggle("ready", hasSpecial);
      if (isGameOver) {
        this.goScore.textContent = snapshot.score.toLocaleString();
        this.goBest.textContent = snapshot.bestScore.toLocaleString();
        this.goWave.textContent = String(snapshot.wave);
        this.goShockwaves.textContent = String(snapshot.shockwavesTriggered);
        this.gameoverRecordBadge.classList.toggle("hidden", !snapshot.isNewRecord);
      }
    }
  };

  // src/main.ts
  var DEFAULT_RECORDS = {
    highScore: 0,
    bestWave: 1
  };
  async function bootstrap() {
    if (document.fonts?.ready) {
      await Promise.race([
        document.fonts.ready,
        new Promise((resolve) => window.setTimeout(resolve, 1200))
      ]);
    }
    const audio = new GameAudio();
    void audio.preload();
    const saved = await loadState("records_v1", DEFAULT_RECORDS);
    let records = {
      highScore: Number.isFinite(saved?.highScore) ? saved.highScore : 0,
      bestWave: Number.isFinite(saved?.bestWave) ? saved.bestWave : 1
    };
    const scene = new BattleScene();
    scene.configure(audio, records.highScore);
    const ui = new UIController({
      onStart: () => scene.startNewGame(),
      onRetry: () => scene.startNewGame(),
      onPause: () => scene.pauseGame(),
      onResume: () => scene.resumeGame(),
      onToggleMute: () => audio.toggleMute(),
      onFireSpecial: () => scene.fireSpecial()
    });
    ui.setMutedState(audio.isMuted());
    scene.bus.on("hud", (snapshot) => {
      ui.update(snapshot);
    });
    scene.bus.on("waveBanner", (title, subtitle) => {
      ui.showWaveBanner(title, subtitle);
    });
    scene.bus.on("hideWaveBanner", () => {
      ui.hideWaveBanner();
    });
    scene.bus.on("fadeHint", () => {
      ui.fadeControlHint();
    });
    scene.bus.on("newBest", (highScore, wave) => {
      records = {
        highScore: Math.max(records.highScore, highScore),
        bestWave: Math.max(records.bestWave, wave)
      };
      void saveState("records_v1", records);
    });
    scene.bus.on("gameover", (score, wave) => {
      if (score > records.highScore || wave > records.bestWave) {
        records = {
          highScore: Math.max(records.highScore, score),
          bestWave: Math.max(records.bestWave, wave)
        };
        void saveState("records_v1", records);
      }
    });
    registerAutoSave(() => ({ records_v1: records }), { intervalMs: 15e3 });
    window.addEventListener("keydown", (e) => {
      const state = scene.getDebugState();
      if (state.screen === "title" && (e.code === "Enter" || e.code === "Space")) {
        e.preventDefault();
        scene.startNewGame();
      } else if (state.screen === "gameover" && (e.code === "Enter" || e.code === "Space")) {
        e.preventDefault();
        scene.startNewGame();
      } else if (state.screen === "paused" && (e.code === "Escape" || e.code === "KeyP")) {
        e.preventDefault();
        scene.resumeGame();
      }
    });
    const game = new import_phaser2.default.Game({
      type: import_phaser2.default.AUTO,
      parent: "game-container",
      backgroundColor: "#07192c",
      scale: {
        mode: import_phaser2.default.Scale.RESIZE,
        width: window.innerWidth,
        height: window.innerHeight
      },
      render: {
        antialias: true,
        mipmapFilter: "LINEAR_MIPMAP_LINEAR"
      },
      scene: [scene]
    });
    game.canvas?.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
    });
    window.game = {
      get state() {
        return scene.getDebugState();
      },
      sim(seconds) {
        const steps = Math.max(1, Math.round(seconds * 60));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          scene.stepSimulation(dt);
        }
      },
      start() {
        scene.startNewGame();
      },
      fire(angleRad, power) {
        scene.fireStandard(angleRad, power);
      },
      fireSpecial(angleRad) {
        scene.fireSpecial(angleRad);
      },
      pause() {
        scene.pauseGame();
      },
      resume() {
        scene.resumeGame();
      }
    };
  }
  void bootstrap();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLUk1bE5QZS9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uLy4uL2hvbWUvc2FuZGJveC9ub2RlX21vZHVsZXMvZXZlbnRlbWl0dGVyMy9pbmRleC5qcyIsICIuLi9zcmMvbWFpbi50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvYXVkaW8udHMiLCAiLi4vc3JjL2F1ZGlvLnRzIiwgIi4uL3NyYy9zY2VuZXMvQmF0dGxlU2NlbmUudHMiLCAiLi4vLi4vaG9tZS9zYW5kYm94L25vZGVfbW9kdWxlcy9ldmVudGVtaXR0ZXIzL2luZGV4Lm1qcyIsICIuLi9zcmMvd2F2ZXMudHMiLCAiLi4vc3JjL3BoeXNpY3MudHMiLCAiLi4vc3JjL3VpLnRzIl0sCiAgInNvdXJjZXNDb250ZW50IjogWyJtb2R1bGUuZXhwb3J0cyA9IGdsb2JhbFRoaXMuUGhhc2VyO1xuIiwgIid1c2Ugc3RyaWN0JztcblxudmFyIGhhcyA9IE9iamVjdC5wcm90b3R5cGUuaGFzT3duUHJvcGVydHlcbiAgLCBwcmVmaXggPSAnfic7XG5cbi8qKlxuICogQ29uc3RydWN0b3IgdG8gY3JlYXRlIGEgc3RvcmFnZSBmb3Igb3VyIGBFRWAgb2JqZWN0cy5cbiAqIEFuIGBFdmVudHNgIGluc3RhbmNlIGlzIGEgcGxhaW4gb2JqZWN0IHdob3NlIHByb3BlcnRpZXMgYXJlIGV2ZW50IG5hbWVzLlxuICpcbiAqIEBjb25zdHJ1Y3RvclxuICogQHByaXZhdGVcbiAqL1xuZnVuY3Rpb24gRXZlbnRzKCkge31cblxuLy9cbi8vIFdlIHRyeSB0byBub3QgaW5oZXJpdCBmcm9tIGBPYmplY3QucHJvdG90eXBlYC4gSW4gc29tZSBlbmdpbmVzIGNyZWF0aW5nIGFuXG4vLyBpbnN0YW5jZSBpbiB0aGlzIHdheSBpcyBmYXN0ZXIgdGhhbiBjYWxsaW5nIGBPYmplY3QuY3JlYXRlKG51bGwpYCBkaXJlY3RseS5cbi8vIElmIGBPYmplY3QuY3JlYXRlKG51bGwpYCBpcyBub3Qgc3VwcG9ydGVkIHdlIHByZWZpeCB0aGUgZXZlbnQgbmFtZXMgd2l0aCBhXG4vLyBjaGFyYWN0ZXIgdG8gbWFrZSBzdXJlIHRoYXQgdGhlIGJ1aWx0LWluIG9iamVjdCBwcm9wZXJ0aWVzIGFyZSBub3Rcbi8vIG92ZXJyaWRkZW4gb3IgdXNlZCBhcyBhbiBhdHRhY2sgdmVjdG9yLlxuLy9cbmlmIChPYmplY3QuY3JlYXRlKSB7XG4gIEV2ZW50cy5wcm90b3R5cGUgPSBPYmplY3QuY3JlYXRlKG51bGwpO1xuXG4gIC8vXG4gIC8vIFRoaXMgaGFjayBpcyBuZWVkZWQgYmVjYXVzZSB0aGUgYF9fcHJvdG9fX2AgcHJvcGVydHkgaXMgc3RpbGwgaW5oZXJpdGVkIGluXG4gIC8vIHNvbWUgb2xkIGJyb3dzZXJzIGxpa2UgQW5kcm9pZCA0LCBpUGhvbmUgNS4xLCBPcGVyYSAxMSBhbmQgU2FmYXJpIDUuXG4gIC8vXG4gIGlmICghbmV3IEV2ZW50cygpLl9fcHJvdG9fXykgcHJlZml4ID0gZmFsc2U7XG59XG5cbi8qKlxuICogUmVwcmVzZW50YXRpb24gb2YgYSBzaW5nbGUgZXZlbnQgbGlzdGVuZXIuXG4gKlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gVGhlIGxpc3RlbmVyIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBjb250ZXh0IFRoZSBjb250ZXh0IHRvIGludm9rZSB0aGUgbGlzdGVuZXIgd2l0aC5cbiAqIEBwYXJhbSB7Qm9vbGVhbn0gW29uY2U9ZmFsc2VdIFNwZWNpZnkgaWYgdGhlIGxpc3RlbmVyIGlzIGEgb25lLXRpbWUgbGlzdGVuZXIuXG4gKiBAY29uc3RydWN0b3JcbiAqIEBwcml2YXRlXG4gKi9cbmZ1bmN0aW9uIEVFKGZuLCBjb250ZXh0LCBvbmNlKSB7XG4gIHRoaXMuZm4gPSBmbjtcbiAgdGhpcy5jb250ZXh0ID0gY29udGV4dDtcbiAgdGhpcy5vbmNlID0gb25jZSB8fCBmYWxzZTtcbn1cblxuLyoqXG4gKiBBZGQgYSBsaXN0ZW5lciBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0ge0V2ZW50RW1pdHRlcn0gZW1pdHRlciBSZWZlcmVuY2UgdG8gdGhlIGBFdmVudEVtaXR0ZXJgIGluc3RhbmNlLlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gVGhlIGxpc3RlbmVyIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBjb250ZXh0IFRoZSBjb250ZXh0IHRvIGludm9rZSB0aGUgbGlzdGVuZXIgd2l0aC5cbiAqIEBwYXJhbSB7Qm9vbGVhbn0gb25jZSBTcGVjaWZ5IGlmIHRoZSBsaXN0ZW5lciBpcyBhIG9uZS10aW1lIGxpc3RlbmVyLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn1cbiAqIEBwcml2YXRlXG4gKi9cbmZ1bmN0aW9uIGFkZExpc3RlbmVyKGVtaXR0ZXIsIGV2ZW50LCBmbiwgY29udGV4dCwgb25jZSkge1xuICBpZiAodHlwZW9mIGZuICE9PSAnZnVuY3Rpb24nKSB7XG4gICAgdGhyb3cgbmV3IFR5cGVFcnJvcignVGhlIGxpc3RlbmVyIG11c3QgYmUgYSBmdW5jdGlvbicpO1xuICB9XG5cbiAgdmFyIGxpc3RlbmVyID0gbmV3IEVFKGZuLCBjb250ZXh0IHx8IGVtaXR0ZXIsIG9uY2UpXG4gICAgLCBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50O1xuXG4gIGlmICghZW1pdHRlci5fZXZlbnRzW2V2dF0pIGVtaXR0ZXIuX2V2ZW50c1tldnRdID0gbGlzdGVuZXIsIGVtaXR0ZXIuX2V2ZW50c0NvdW50Kys7XG4gIGVsc2UgaWYgKCFlbWl0dGVyLl9ldmVudHNbZXZ0XS5mbikgZW1pdHRlci5fZXZlbnRzW2V2dF0ucHVzaChsaXN0ZW5lcik7XG4gIGVsc2UgZW1pdHRlci5fZXZlbnRzW2V2dF0gPSBbZW1pdHRlci5fZXZlbnRzW2V2dF0sIGxpc3RlbmVyXTtcblxuICByZXR1cm4gZW1pdHRlcjtcbn1cblxuLyoqXG4gKiBDbGVhciBldmVudCBieSBuYW1lLlxuICpcbiAqIEBwYXJhbSB7RXZlbnRFbWl0dGVyfSBlbWl0dGVyIFJlZmVyZW5jZSB0byB0aGUgYEV2ZW50RW1pdHRlcmAgaW5zdGFuY2UuXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZ0IFRoZSBFdmVudCBuYW1lLlxuICogQHByaXZhdGVcbiAqL1xuZnVuY3Rpb24gY2xlYXJFdmVudChlbWl0dGVyLCBldnQpIHtcbiAgaWYgKC0tZW1pdHRlci5fZXZlbnRzQ291bnQgPT09IDApIGVtaXR0ZXIuX2V2ZW50cyA9IG5ldyBFdmVudHMoKTtcbiAgZWxzZSBkZWxldGUgZW1pdHRlci5fZXZlbnRzW2V2dF07XG59XG5cbi8qKlxuICogTWluaW1hbCBgRXZlbnRFbWl0dGVyYCBpbnRlcmZhY2UgdGhhdCBpcyBtb2xkZWQgYWdhaW5zdCB0aGUgTm9kZS5qc1xuICogYEV2ZW50RW1pdHRlcmAgaW50ZXJmYWNlLlxuICpcbiAqIEBjb25zdHJ1Y3RvclxuICogQHB1YmxpY1xuICovXG5mdW5jdGlvbiBFdmVudEVtaXR0ZXIoKSB7XG4gIHRoaXMuX2V2ZW50cyA9IG5ldyBFdmVudHMoKTtcbiAgdGhpcy5fZXZlbnRzQ291bnQgPSAwO1xufVxuXG4vKipcbiAqIFJldHVybiBhbiBhcnJheSBsaXN0aW5nIHRoZSBldmVudHMgZm9yIHdoaWNoIHRoZSBlbWl0dGVyIGhhcyByZWdpc3RlcmVkXG4gKiBsaXN0ZW5lcnMuXG4gKlxuICogQHJldHVybnMge0FycmF5fVxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmV2ZW50TmFtZXMgPSBmdW5jdGlvbiBldmVudE5hbWVzKCkge1xuICB2YXIgbmFtZXMgPSBbXVxuICAgICwgZXZlbnRzXG4gICAgLCBuYW1lO1xuXG4gIGlmICh0aGlzLl9ldmVudHNDb3VudCA9PT0gMCkgcmV0dXJuIG5hbWVzO1xuXG4gIGZvciAobmFtZSBpbiAoZXZlbnRzID0gdGhpcy5fZXZlbnRzKSkge1xuICAgIGlmIChoYXMuY2FsbChldmVudHMsIG5hbWUpKSBuYW1lcy5wdXNoKHByZWZpeCA/IG5hbWUuc2xpY2UoMSkgOiBuYW1lKTtcbiAgfVxuXG4gIGlmIChPYmplY3QuZ2V0T3duUHJvcGVydHlTeW1ib2xzKSB7XG4gICAgcmV0dXJuIG5hbWVzLmNvbmNhdChPYmplY3QuZ2V0T3duUHJvcGVydHlTeW1ib2xzKGV2ZW50cykpO1xuICB9XG5cbiAgcmV0dXJuIG5hbWVzO1xufTtcblxuLyoqXG4gKiBSZXR1cm4gdGhlIGxpc3RlbmVycyByZWdpc3RlcmVkIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEByZXR1cm5zIHtBcnJheX0gVGhlIHJlZ2lzdGVyZWQgbGlzdGVuZXJzLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmxpc3RlbmVycyA9IGZ1bmN0aW9uIGxpc3RlbmVycyhldmVudCkge1xuICB2YXIgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudFxuICAgICwgaGFuZGxlcnMgPSB0aGlzLl9ldmVudHNbZXZ0XTtcblxuICBpZiAoIWhhbmRsZXJzKSByZXR1cm4gW107XG4gIGlmIChoYW5kbGVycy5mbikgcmV0dXJuIFtoYW5kbGVycy5mbl07XG5cbiAgZm9yICh2YXIgaSA9IDAsIGwgPSBoYW5kbGVycy5sZW5ndGgsIGVlID0gbmV3IEFycmF5KGwpOyBpIDwgbDsgaSsrKSB7XG4gICAgZWVbaV0gPSBoYW5kbGVyc1tpXS5mbjtcbiAgfVxuXG4gIHJldHVybiBlZTtcbn07XG5cbi8qKlxuICogUmV0dXJuIHRoZSBudW1iZXIgb2YgbGlzdGVuZXJzIGxpc3RlbmluZyB0byBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEByZXR1cm5zIHtOdW1iZXJ9IFRoZSBudW1iZXIgb2YgbGlzdGVuZXJzLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmxpc3RlbmVyQ291bnQgPSBmdW5jdGlvbiBsaXN0ZW5lckNvdW50KGV2ZW50KSB7XG4gIHZhciBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50XG4gICAgLCBsaXN0ZW5lcnMgPSB0aGlzLl9ldmVudHNbZXZ0XTtcblxuICBpZiAoIWxpc3RlbmVycykgcmV0dXJuIDA7XG4gIGlmIChsaXN0ZW5lcnMuZm4pIHJldHVybiAxO1xuICByZXR1cm4gbGlzdGVuZXJzLmxlbmd0aDtcbn07XG5cbi8qKlxuICogQ2FsbHMgZWFjaCBvZiB0aGUgbGlzdGVuZXJzIHJlZ2lzdGVyZWQgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHJldHVybnMge0Jvb2xlYW59IGB0cnVlYCBpZiB0aGUgZXZlbnQgaGFkIGxpc3RlbmVycywgZWxzZSBgZmFsc2VgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmVtaXQgPSBmdW5jdGlvbiBlbWl0KGV2ZW50LCBhMSwgYTIsIGEzLCBhNCwgYTUpIHtcbiAgdmFyIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnQ7XG5cbiAgaWYgKCF0aGlzLl9ldmVudHNbZXZ0XSkgcmV0dXJuIGZhbHNlO1xuXG4gIHZhciBsaXN0ZW5lcnMgPSB0aGlzLl9ldmVudHNbZXZ0XVxuICAgICwgbGVuID0gYXJndW1lbnRzLmxlbmd0aFxuICAgICwgYXJnc1xuICAgICwgaTtcblxuICBpZiAobGlzdGVuZXJzLmZuKSB7XG4gICAgaWYgKGxpc3RlbmVycy5vbmNlKSB0aGlzLnJlbW92ZUxpc3RlbmVyKGV2ZW50LCBsaXN0ZW5lcnMuZm4sIHVuZGVmaW5lZCwgdHJ1ZSk7XG5cbiAgICBzd2l0Y2ggKGxlbikge1xuICAgICAgY2FzZSAxOiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQpLCB0cnVlO1xuICAgICAgY2FzZSAyOiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExKSwgdHJ1ZTtcbiAgICAgIGNhc2UgMzogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSwgYTIpLCB0cnVlO1xuICAgICAgY2FzZSA0OiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExLCBhMiwgYTMpLCB0cnVlO1xuICAgICAgY2FzZSA1OiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExLCBhMiwgYTMsIGE0KSwgdHJ1ZTtcbiAgICAgIGNhc2UgNjogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSwgYTIsIGEzLCBhNCwgYTUpLCB0cnVlO1xuICAgIH1cblxuICAgIGZvciAoaSA9IDEsIGFyZ3MgPSBuZXcgQXJyYXkobGVuIC0xKTsgaSA8IGxlbjsgaSsrKSB7XG4gICAgICBhcmdzW2kgLSAxXSA9IGFyZ3VtZW50c1tpXTtcbiAgICB9XG5cbiAgICBsaXN0ZW5lcnMuZm4uYXBwbHkobGlzdGVuZXJzLmNvbnRleHQsIGFyZ3MpO1xuICB9IGVsc2Uge1xuICAgIHZhciBsZW5ndGggPSBsaXN0ZW5lcnMubGVuZ3RoXG4gICAgICAsIGo7XG5cbiAgICBmb3IgKGkgPSAwOyBpIDwgbGVuZ3RoOyBpKyspIHtcbiAgICAgIGlmIChsaXN0ZW5lcnNbaV0ub25jZSkgdGhpcy5yZW1vdmVMaXN0ZW5lcihldmVudCwgbGlzdGVuZXJzW2ldLmZuLCB1bmRlZmluZWQsIHRydWUpO1xuXG4gICAgICBzd2l0Y2ggKGxlbikge1xuICAgICAgICBjYXNlIDE6IGxpc3RlbmVyc1tpXS5mbi5jYWxsKGxpc3RlbmVyc1tpXS5jb250ZXh0KTsgYnJlYWs7XG4gICAgICAgIGNhc2UgMjogbGlzdGVuZXJzW2ldLmZuLmNhbGwobGlzdGVuZXJzW2ldLmNvbnRleHQsIGExKTsgYnJlYWs7XG4gICAgICAgIGNhc2UgMzogbGlzdGVuZXJzW2ldLmZuLmNhbGwobGlzdGVuZXJzW2ldLmNvbnRleHQsIGExLCBhMik7IGJyZWFrO1xuICAgICAgICBjYXNlIDQ6IGxpc3RlbmVyc1tpXS5mbi5jYWxsKGxpc3RlbmVyc1tpXS5jb250ZXh0LCBhMSwgYTIsIGEzKTsgYnJlYWs7XG4gICAgICAgIGRlZmF1bHQ6XG4gICAgICAgICAgaWYgKCFhcmdzKSBmb3IgKGogPSAxLCBhcmdzID0gbmV3IEFycmF5KGxlbiAtMSk7IGogPCBsZW47IGorKykge1xuICAgICAgICAgICAgYXJnc1tqIC0gMV0gPSBhcmd1bWVudHNbal07XG4gICAgICAgICAgfVxuXG4gICAgICAgICAgbGlzdGVuZXJzW2ldLmZuLmFwcGx5KGxpc3RlbmVyc1tpXS5jb250ZXh0LCBhcmdzKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICByZXR1cm4gdHJ1ZTtcbn07XG5cbi8qKlxuICogQWRkIGEgbGlzdGVuZXIgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gVGhlIGxpc3RlbmVyIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBbY29udGV4dD10aGlzXSBUaGUgY29udGV4dCB0byBpbnZva2UgdGhlIGxpc3RlbmVyIHdpdGguXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfSBgdGhpc2AuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUub24gPSBmdW5jdGlvbiBvbihldmVudCwgZm4sIGNvbnRleHQpIHtcbiAgcmV0dXJuIGFkZExpc3RlbmVyKHRoaXMsIGV2ZW50LCBmbiwgY29udGV4dCwgZmFsc2UpO1xufTtcblxuLyoqXG4gKiBBZGQgYSBvbmUtdGltZSBsaXN0ZW5lciBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcGFyYW0ge0Z1bmN0aW9ufSBmbiBUaGUgbGlzdGVuZXIgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IFtjb250ZXh0PXRoaXNdIFRoZSBjb250ZXh0IHRvIGludm9rZSB0aGUgbGlzdGVuZXIgd2l0aC5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9IGB0aGlzYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5vbmNlID0gZnVuY3Rpb24gb25jZShldmVudCwgZm4sIGNvbnRleHQpIHtcbiAgcmV0dXJuIGFkZExpc3RlbmVyKHRoaXMsIGV2ZW50LCBmbiwgY29udGV4dCwgdHJ1ZSk7XG59O1xuXG4vKipcbiAqIFJlbW92ZSB0aGUgbGlzdGVuZXJzIG9mIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gT25seSByZW1vdmUgdGhlIGxpc3RlbmVycyB0aGF0IG1hdGNoIHRoaXMgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IGNvbnRleHQgT25seSByZW1vdmUgdGhlIGxpc3RlbmVycyB0aGF0IGhhdmUgdGhpcyBjb250ZXh0LlxuICogQHBhcmFtIHtCb29sZWFufSBvbmNlIE9ubHkgcmVtb3ZlIG9uZS10aW1lIGxpc3RlbmVycy5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9IGB0aGlzYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5yZW1vdmVMaXN0ZW5lciA9IGZ1bmN0aW9uIHJlbW92ZUxpc3RlbmVyKGV2ZW50LCBmbiwgY29udGV4dCwgb25jZSkge1xuICB2YXIgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudDtcblxuICBpZiAoIXRoaXMuX2V2ZW50c1tldnRdKSByZXR1cm4gdGhpcztcbiAgaWYgKCFmbikge1xuICAgIGNsZWFyRXZlbnQodGhpcywgZXZ0KTtcbiAgICByZXR1cm4gdGhpcztcbiAgfVxuXG4gIHZhciBsaXN0ZW5lcnMgPSB0aGlzLl9ldmVudHNbZXZ0XTtcblxuICBpZiAobGlzdGVuZXJzLmZuKSB7XG4gICAgaWYgKFxuICAgICAgbGlzdGVuZXJzLmZuID09PSBmbiAmJlxuICAgICAgKCFvbmNlIHx8IGxpc3RlbmVycy5vbmNlKSAmJlxuICAgICAgKCFjb250ZXh0IHx8IGxpc3RlbmVycy5jb250ZXh0ID09PSBjb250ZXh0KVxuICAgICkge1xuICAgICAgY2xlYXJFdmVudCh0aGlzLCBldnQpO1xuICAgIH1cbiAgfSBlbHNlIHtcbiAgICBmb3IgKHZhciBpID0gMCwgZXZlbnRzID0gW10sIGxlbmd0aCA9IGxpc3RlbmVycy5sZW5ndGg7IGkgPCBsZW5ndGg7IGkrKykge1xuICAgICAgaWYgKFxuICAgICAgICBsaXN0ZW5lcnNbaV0uZm4gIT09IGZuIHx8XG4gICAgICAgIChvbmNlICYmICFsaXN0ZW5lcnNbaV0ub25jZSkgfHxcbiAgICAgICAgKGNvbnRleHQgJiYgbGlzdGVuZXJzW2ldLmNvbnRleHQgIT09IGNvbnRleHQpXG4gICAgICApIHtcbiAgICAgICAgZXZlbnRzLnB1c2gobGlzdGVuZXJzW2ldKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvL1xuICAgIC8vIFJlc2V0IHRoZSBhcnJheSwgb3IgcmVtb3ZlIGl0IGNvbXBsZXRlbHkgaWYgd2UgaGF2ZSBubyBtb3JlIGxpc3RlbmVycy5cbiAgICAvL1xuICAgIGlmIChldmVudHMubGVuZ3RoKSB0aGlzLl9ldmVudHNbZXZ0XSA9IGV2ZW50cy5sZW5ndGggPT09IDEgPyBldmVudHNbMF0gOiBldmVudHM7XG4gICAgZWxzZSBjbGVhckV2ZW50KHRoaXMsIGV2dCk7XG4gIH1cblxuICByZXR1cm4gdGhpcztcbn07XG5cbi8qKlxuICogUmVtb3ZlIGFsbCBsaXN0ZW5lcnMsIG9yIHRob3NlIG9mIHRoZSBzcGVjaWZpZWQgZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IFtldmVudF0gVGhlIGV2ZW50IG5hbWUuXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfSBgdGhpc2AuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUucmVtb3ZlQWxsTGlzdGVuZXJzID0gZnVuY3Rpb24gcmVtb3ZlQWxsTGlzdGVuZXJzKGV2ZW50KSB7XG4gIHZhciBldnQ7XG5cbiAgaWYgKGV2ZW50KSB7XG4gICAgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudDtcbiAgICBpZiAodGhpcy5fZXZlbnRzW2V2dF0pIGNsZWFyRXZlbnQodGhpcywgZXZ0KTtcbiAgfSBlbHNlIHtcbiAgICB0aGlzLl9ldmVudHMgPSBuZXcgRXZlbnRzKCk7XG4gICAgdGhpcy5fZXZlbnRzQ291bnQgPSAwO1xuICB9XG5cbiAgcmV0dXJuIHRoaXM7XG59O1xuXG4vL1xuLy8gQWxpYXMgbWV0aG9kcyBuYW1lcyBiZWNhdXNlIHBlb3BsZSByb2xsIGxpa2UgdGhhdC5cbi8vXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLm9mZiA9IEV2ZW50RW1pdHRlci5wcm90b3R5cGUucmVtb3ZlTGlzdGVuZXI7XG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmFkZExpc3RlbmVyID0gRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5vbjtcblxuLy9cbi8vIEV4cG9zZSB0aGUgcHJlZml4LlxuLy9cbkV2ZW50RW1pdHRlci5wcmVmaXhlZCA9IHByZWZpeDtcblxuLy9cbi8vIEFsbG93IGBFdmVudEVtaXR0ZXJgIHRvIGJlIGltcG9ydGVkIGFzIG1vZHVsZSBuYW1lc3BhY2UuXG4vL1xuRXZlbnRFbWl0dGVyLkV2ZW50RW1pdHRlciA9IEV2ZW50RW1pdHRlcjtcblxuLy9cbi8vIEV4cG9zZSB0aGUgbW9kdWxlLlxuLy9cbmlmICgndW5kZWZpbmVkJyAhPT0gdHlwZW9mIG1vZHVsZSkge1xuICBtb2R1bGUuZXhwb3J0cyA9IEV2ZW50RW1pdHRlcjtcbn1cbiIsICJpbXBvcnQgUGhhc2VyIGZyb20gJ3BoYXNlcic7XG5pbXBvcnQgeyBsb2FkU3RhdGUsIHNhdmVTdGF0ZSwgcmVnaXN0ZXJBdXRvU2F2ZSB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuaW1wb3J0IHsgR2FtZUF1ZGlvIH0gZnJvbSAnLi9hdWRpbyc7XG5pbXBvcnQgeyBCYXR0bGVTY2VuZSB9IGZyb20gJy4vc2NlbmVzL0JhdHRsZVNjZW5lJztcbmltcG9ydCB7IFVJQ29udHJvbGxlciB9IGZyb20gJy4vdWknO1xuaW1wb3J0IHR5cGUgeyBIdWRTbmFwc2hvdCwgUGVyc2lzdGVkUmVjb3JkcyB9IGZyb20gJy4vdHlwZXMnO1xuXG5jb25zdCBERUZBVUxUX1JFQ09SRFM6IFBlcnNpc3RlZFJlY29yZHMgPSB7XG4gIGhpZ2hTY29yZTogMCxcbiAgYmVzdFdhdmU6IDEsXG59O1xuXG5hc3luYyBmdW5jdGlvbiBib290c3RyYXAoKTogUHJvbWlzZTx2b2lkPiB7XG4gIC8vIFdhaXQgYnJpZWZseSBmb3Igb2ZmbGluZSBAZm9udC1mYWNlIGZvbnRzIHRvIGJlIHJlYWR5IGJlZm9yZSByZW5kZXJpbmcgY2FudmFzIHRleHRcbiAgaWYgKGRvY3VtZW50LmZvbnRzPy5yZWFkeSkge1xuICAgIGF3YWl0IFByb21pc2UucmFjZShbXG4gICAgICBkb2N1bWVudC5mb250cy5yZWFkeSxcbiAgICAgIG5ldyBQcm9taXNlPHZvaWQ+KChyZXNvbHZlKSA9PiB3aW5kb3cuc2V0VGltZW91dChyZXNvbHZlLCAxMjAwKSksXG4gICAgXSk7XG4gIH1cblxuICBjb25zdCBhdWRpbyA9IG5ldyBHYW1lQXVkaW8oKTtcbiAgdm9pZCBhdWRpby5wcmVsb2FkKCk7XG5cbiAgY29uc3Qgc2F2ZWQgPSBhd2FpdCBsb2FkU3RhdGU8UGVyc2lzdGVkUmVjb3Jkcz4oJ3JlY29yZHNfdjEnLCBERUZBVUxUX1JFQ09SRFMpO1xuICBsZXQgcmVjb3JkczogUGVyc2lzdGVkUmVjb3JkcyA9IHtcbiAgICBoaWdoU2NvcmU6IE51bWJlci5pc0Zpbml0ZShzYXZlZD8uaGlnaFNjb3JlKSA/IHNhdmVkLmhpZ2hTY29yZSA6IDAsXG4gICAgYmVzdFdhdmU6IE51bWJlci5pc0Zpbml0ZShzYXZlZD8uYmVzdFdhdmUpID8gc2F2ZWQuYmVzdFdhdmUgOiAxLFxuICB9O1xuXG4gIGNvbnN0IHNjZW5lID0gbmV3IEJhdHRsZVNjZW5lKCk7XG4gIHNjZW5lLmNvbmZpZ3VyZShhdWRpbywgcmVjb3Jkcy5oaWdoU2NvcmUpO1xuXG4gIGNvbnN0IHVpID0gbmV3IFVJQ29udHJvbGxlcih7XG4gICAgb25TdGFydDogKCkgPT4gc2NlbmUuc3RhcnROZXdHYW1lKCksXG4gICAgb25SZXRyeTogKCkgPT4gc2NlbmUuc3RhcnROZXdHYW1lKCksXG4gICAgb25QYXVzZTogKCkgPT4gc2NlbmUucGF1c2VHYW1lKCksXG4gICAgb25SZXN1bWU6ICgpID0+IHNjZW5lLnJlc3VtZUdhbWUoKSxcbiAgICBvblRvZ2dsZU11dGU6ICgpID0+IGF1ZGlvLnRvZ2dsZU11dGUoKSxcbiAgICBvbkZpcmVTcGVjaWFsOiAoKSA9PiBzY2VuZS5maXJlU3BlY2lhbCgpLFxuICB9KTtcbiAgdWkuc2V0TXV0ZWRTdGF0ZShhdWRpby5pc011dGVkKCkpO1xuXG4gIHNjZW5lLmJ1cy5vbignaHVkJywgKHNuYXBzaG90OiBIdWRTbmFwc2hvdCkgPT4ge1xuICAgIHVpLnVwZGF0ZShzbmFwc2hvdCk7XG4gIH0pO1xuXG4gIHNjZW5lLmJ1cy5vbignd2F2ZUJhbm5lcicsICh0aXRsZTogc3RyaW5nLCBzdWJ0aXRsZTogc3RyaW5nKSA9PiB7XG4gICAgdWkuc2hvd1dhdmVCYW5uZXIodGl0bGUsIHN1YnRpdGxlKTtcbiAgfSk7XG5cbiAgc2NlbmUuYnVzLm9uKCdoaWRlV2F2ZUJhbm5lcicsICgpID0+IHtcbiAgICB1aS5oaWRlV2F2ZUJhbm5lcigpO1xuICB9KTtcblxuICBzY2VuZS5idXMub24oJ2ZhZGVIaW50JywgKCkgPT4ge1xuICAgIHVpLmZhZGVDb250cm9sSGludCgpO1xuICB9KTtcblxuICBzY2VuZS5idXMub24oJ25ld0Jlc3QnLCAoaGlnaFNjb3JlOiBudW1iZXIsIHdhdmU6IG51bWJlcikgPT4ge1xuICAgIHJlY29yZHMgPSB7XG4gICAgICBoaWdoU2NvcmU6IE1hdGgubWF4KHJlY29yZHMuaGlnaFNjb3JlLCBoaWdoU2NvcmUpLFxuICAgICAgYmVzdFdhdmU6IE1hdGgubWF4KHJlY29yZHMuYmVzdFdhdmUsIHdhdmUpLFxuICAgIH07XG4gICAgdm9pZCBzYXZlU3RhdGUoJ3JlY29yZHNfdjEnLCByZWNvcmRzKTtcbiAgfSk7XG5cbiAgc2NlbmUuYnVzLm9uKCdnYW1lb3ZlcicsIChzY29yZTogbnVtYmVyLCB3YXZlOiBudW1iZXIpID0+IHtcbiAgICBpZiAoc2NvcmUgPiByZWNvcmRzLmhpZ2hTY29yZSB8fCB3YXZlID4gcmVjb3Jkcy5iZXN0V2F2ZSkge1xuICAgICAgcmVjb3JkcyA9IHtcbiAgICAgICAgaGlnaFNjb3JlOiBNYXRoLm1heChyZWNvcmRzLmhpZ2hTY29yZSwgc2NvcmUpLFxuICAgICAgICBiZXN0V2F2ZTogTWF0aC5tYXgocmVjb3Jkcy5iZXN0V2F2ZSwgd2F2ZSksXG4gICAgICB9O1xuICAgICAgdm9pZCBzYXZlU3RhdGUoJ3JlY29yZHNfdjEnLCByZWNvcmRzKTtcbiAgICB9XG4gIH0pO1xuXG4gIHJlZ2lzdGVyQXV0b1NhdmUoKCkgPT4gKHsgcmVjb3Jkc192MTogcmVjb3JkcyB9KSwgeyBpbnRlcnZhbE1zOiAxNTAwMCB9KTtcblxuICAvLyBLZXlib2FyZCBzaG9ydGN1dHMgb24gVGl0bGUgLyBHYW1lT3ZlciBzY3JlZW5zXG4gIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgKGUpID0+IHtcbiAgICBjb25zdCBzdGF0ZSA9IHNjZW5lLmdldERlYnVnU3RhdGUoKTtcbiAgICBpZiAoc3RhdGUuc2NyZWVuID09PSAndGl0bGUnICYmIChlLmNvZGUgPT09ICdFbnRlcicgfHwgZS5jb2RlID09PSAnU3BhY2UnKSkge1xuICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgc2NlbmUuc3RhcnROZXdHYW1lKCk7XG4gICAgfSBlbHNlIGlmIChzdGF0ZS5zY3JlZW4gPT09ICdnYW1lb3ZlcicgJiYgKGUuY29kZSA9PT0gJ0VudGVyJyB8fCBlLmNvZGUgPT09ICdTcGFjZScpKSB7XG4gICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICBzY2VuZS5zdGFydE5ld0dhbWUoKTtcbiAgICB9IGVsc2UgaWYgKHN0YXRlLnNjcmVlbiA9PT0gJ3BhdXNlZCcgJiYgKGUuY29kZSA9PT0gJ0VzY2FwZScgfHwgZS5jb2RlID09PSAnS2V5UCcpKSB7XG4gICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICBzY2VuZS5yZXN1bWVHYW1lKCk7XG4gICAgfVxuICB9KTtcblxuICBjb25zdCBnYW1lID0gbmV3IFBoYXNlci5HYW1lKHtcbiAgICB0eXBlOiBQaGFzZXIuQVVUTyxcbiAgICBwYXJlbnQ6ICdnYW1lLWNvbnRhaW5lcicsXG4gICAgYmFja2dyb3VuZENvbG9yOiAnIzA3MTkyYycsXG4gICAgc2NhbGU6IHtcbiAgICAgIG1vZGU6IFBoYXNlci5TY2FsZS5SRVNJWkUsXG4gICAgICB3aWR0aDogd2luZG93LmlubmVyV2lkdGgsXG4gICAgICBoZWlnaHQ6IHdpbmRvdy5pbm5lckhlaWdodCxcbiAgICB9LFxuICAgIHJlbmRlcjoge1xuICAgICAgYW50aWFsaWFzOiB0cnVlLFxuICAgICAgbWlwbWFwRmlsdGVyOiAnTElORUFSX01JUE1BUF9MSU5FQVInLFxuICAgIH0sXG4gICAgc2NlbmU6IFtzY2VuZV0sXG4gIH0pO1xuXG4gIC8vIEhhbmRsZSBXZWJHTCBjb250ZXh0IGxvc3MgZ3JhY2VmdWxseVxuICBnYW1lLmNhbnZhcz8uYWRkRXZlbnRMaXN0ZW5lcignd2ViZ2xjb250ZXh0bG9zdCcsIChlKSA9PiB7XG4gICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICB9KTtcblxuICAvLyBFeHBvc2UgZGV0ZXJtaW5pc3RpYyBkZWJ1ZyAmIHBsYXl0ZXN0IGhhbmRsZVxuICB3aW5kb3cuZ2FtZSA9IHtcbiAgICBnZXQgc3RhdGUoKSB7XG4gICAgICByZXR1cm4gc2NlbmUuZ2V0RGVidWdTdGF0ZSgpO1xuICAgIH0sXG4gICAgc2ltKHNlY29uZHM6IG51bWJlcikge1xuICAgICAgY29uc3Qgc3RlcHMgPSBNYXRoLm1heCgxLCBNYXRoLnJvdW5kKHNlY29uZHMgKiA2MCkpO1xuICAgICAgY29uc3QgZHQgPSBzZWNvbmRzIC8gc3RlcHM7XG4gICAgICBmb3IgKGxldCBpID0gMDsgaSA8IHN0ZXBzOyBpKyspIHtcbiAgICAgICAgc2NlbmUuc3RlcFNpbXVsYXRpb24oZHQpO1xuICAgICAgfVxuICAgIH0sXG4gICAgc3RhcnQoKSB7XG4gICAgICBzY2VuZS5zdGFydE5ld0dhbWUoKTtcbiAgICB9LFxuICAgIGZpcmUoYW5nbGVSYWQ/OiBudW1iZXIsIHBvd2VyPzogbnVtYmVyKSB7XG4gICAgICBzY2VuZS5maXJlU3RhbmRhcmQoYW5nbGVSYWQsIHBvd2VyKTtcbiAgICB9LFxuICAgIGZpcmVTcGVjaWFsKGFuZ2xlUmFkPzogbnVtYmVyKSB7XG4gICAgICBzY2VuZS5maXJlU3BlY2lhbChhbmdsZVJhZCk7XG4gICAgfSxcbiAgICBwYXVzZSgpIHtcbiAgICAgIHNjZW5lLnBhdXNlR2FtZSgpO1xuICAgIH0sXG4gICAgcmVzdW1lKCkge1xuICAgICAgc2NlbmUucmVzdW1lR2FtZSgpO1xuICAgIH0sXG4gIH07XG59XG5cbnZvaWQgYm9vdHN0cmFwKCk7XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IFBsYXRmb3JtIHN0b3JhZ2UsIGF1dG8tc2F2ZSwgYW5kIHRvdWNoLWdhbWVwYWQgaGVscGVycyBmb3JcbiAqIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIFdyYXBzIGB3aW5kb3cucGlsbG93Zm9ydD8uc3RvcmFnZWAgKHdpdGggYSBzYWZlIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrIGZvclxuICogbG9jYWwgcGxheXRlc3RzIGFuZCBzdGFuZGFsb25lIHByZXZpZXdzKSBhbmQgYHdpbmRvdy5waWxsb3dmb3J0Py5nYW1lcGFkYFxuICogc28gZ2FtZXMgZG8gbm90IG5lZWQgdG8gcmUtaW1wbGVtZW50IHBlcnNpc3RlbmNlIHBsdW1iaW5nIG9yIHJlYWQgU0RLIGAuZC50c2BcbiAqIGZpbGVzIG9uIGV2ZXJ5IGJ1aWxkLlxuICovXG5cbi8qKiBBIHRvdWNoLWdhbWVwYWQgYnV0dG9uIHNwZWMgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCB0eXBlIEdhbWVwYWRCdXR0b24gPSB0cnVlIHwgc3RyaW5nIHwge2xhYmVsOiBzdHJpbmc7IGtleTogc3RyaW5nfTtcblxuLyoqIFRvdWNoLWdhbWVwYWQgY29udHJvbCBsYXlvdXQgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgR2FtZXBhZENvbnRyb2xzIHtcbiAgZHBhZD86IHRydWUgfCAnYXJyb3dzJyB8ICd3YXNkJztcbiAgYT86IEdhbWVwYWRCdXR0b247XG4gIGI/OiBHYW1lcGFkQnV0dG9uO1xuICB4PzogR2FtZXBhZEJ1dHRvbjtcbiAgeT86IEdhbWVwYWRCdXR0b247XG4gIGxvb2s/OiAoZHg6IG51bWJlciwgZHk6IG51bWJlcikgPT4gdm9pZDtcbiAgem9vbT86IHRydWU7XG59XG5cbi8qKiBPcHRpb25zIGZvciByZWdpc3RlckF1dG9TYXZlKCksIG1hdGNoaW5nIGBwaWxsb3dmb3J0L3N0b3JhZ2UuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1dG9TYXZlT3B0aW9ucyB7XG4gIC8qKiBQZXJpb2RpYyBzYXZlIGludGVydmFsIGluIG1zIChkZWZhdWx0IDEwMDAwLCBtaW4gMTAwMDsgMCBkaXNhYmxlcykuICovXG4gIGludGVydmFsTXM/OiBudW1iZXI7XG4gIC8qKiBXaGVuIHNldCwgcGVyc2lzdHMgdGhlIGNhbGxiYWNrJ3MgcmV0dXJuIHZhbHVlIHVuZGVyIHRoaXMgc2luZ2xlIGtleS4gKi9cbiAga2V5Pzogc3RyaW5nO1xufVxuXG4vKiogQ2FsbGJhY2sgcGFzc2VkIHRvIHJlZ2lzdGVyQXV0b1NhdmUoKS4gKi9cbmV4cG9ydCB0eXBlIEF1dG9TYXZlQ2FsbGJhY2sgPSAoXG4gIHJlYXNvbjogc3RyaW5nLFxuKSA9PlxuICB8IFJlY29yZDxzdHJpbmcsIHVua25vd24+XG4gIHwgdW5rbm93blxuICB8IHZvaWRcbiAgfCBQcm9taXNlPFJlY29yZDxzdHJpbmcsIHVua25vd24+IHwgdW5rbm93biB8IHZvaWQ+O1xuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydFN0b3JhZ2Uge1xuICBnZXQ8VCA9IHVua25vd24+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU/OiBUKTogUHJvbWlzZTxUIHwgbnVsbD47XG4gIHNldDxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+O1xuICBkZWxldGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+O1xuICBvbkF1dG9TYXZlKGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLCBvcHRpb25zPzogQXV0b1NhdmVPcHRpb25zKTogKCkgPT4gdm9pZDtcbn1cblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRHbG9iYWwge1xuICBzdG9yYWdlPzogUGlsbG93Zm9ydFN0b3JhZ2U7XG4gIGdhbWVwYWQ/OiB7XG4gICAgc2V0Q29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkO1xuICB9O1xufVxuXG4vKipcbiAqIE1heCB0aW1lIChtcykgdG8gd2FpdCBmb3IgdGhlIHBhcmVudC1mcmFtZSBzdG9yYWdlIGJyaWRnZSBiZWZvcmUgZmFsbGluZyBiYWNrXG4gKiB0byBgbG9jYWxTdG9yYWdlYC4gUHJldmVudHMgMTVzIGZyZWV6ZXMgd2hlbiBhIGdhbWUgaXMgZW1iZWRkZWQgaW4gYW4gaWZyYW1lXG4gKiB3aXRob3V0IFBpbGxvd2ZvcnQncyBzdG9yYWdlIGhvc3QgKGUuZy4gWmlwbGluZSBTeFMgb3IgQ3Jvd2RQaXgpLlxuICovXG5jb25zdCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyA9IDIwMDA7XG5cbi8qKiBTdG9yYWdlIGluc3RhbmNlcyB0aGF0IHRpbWVkIG91dCB3aXRoIG5vIGhvc3QgcmVzcG9uZGVyIChjaXJjdWl0IGJyZWFrZXIpLiAqL1xuY29uc3QgdGltZWRPdXRTdG9yYWdlcyA9IG5ldyBXZWFrU2V0PFBpbGxvd2ZvcnRTdG9yYWdlPigpO1xuXG5mdW5jdGlvbiBnZXRQaWxsb3dmb3J0KCk6IFBpbGxvd2ZvcnRHbG9iYWwgfCB1bmRlZmluZWQge1xuICByZXR1cm4gKGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfSkucGlsbG93Zm9ydDtcbn1cblxuZnVuY3Rpb24gY2FsbEhvc3RTdG9yYWdlPFQ+KFxuICBzdG9yYWdlOiBQaWxsb3dmb3J0U3RvcmFnZSxcbiAgZm46ICgpID0+IFByb21pc2U8VD4sXG4pOiBQcm9taXNlPFQ+IHtcbiAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIFByb21pc2UucmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgfVxuICByZXR1cm4gbmV3IFByb21pc2U8VD4oKHJlc29sdmUsIHJlamVjdCkgPT4ge1xuICAgIGxldCBzZXR0bGVkID0gZmFsc2U7XG4gICAgY29uc3QgdGltZXIgPSBzZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgIGlmIChzZXR0bGVkKSByZXR1cm47XG4gICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgIHRpbWVkT3V0U3RvcmFnZXMuYWRkKHN0b3JhZ2UpO1xuICAgICAgY29uc29sZS53YXJuKFxuICAgICAgICAnW3dlYi1raXRdIGhvc3Qgc3RvcmFnZSB0aW1lZCBvdXQ7IGZhbGxpbmcgYmFjayB0byBsb2NhbFN0b3JhZ2UgZm9yIHRoaXMgc2Vzc2lvbi4nLFxuICAgICAgKTtcbiAgICAgIHJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gICAgfSwgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMpO1xuXG4gICAgUHJvbWlzZS5yZXNvbHZlKClcbiAgICAgIC50aGVuKGZuKVxuICAgICAgLnRoZW4oXG4gICAgICAgICh2YWx1ZSkgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlc29sdmUodmFsdWUpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICAgKGVycikgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlamVjdChlcnIpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICk7XG4gIH0pO1xufVxuXG5mdW5jdGlvbiByZWFkTG9jYWxTdG9yYWdlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBUIHtcbiAgdHJ5IHtcbiAgICBjb25zdCByYXcgPSBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uZ2V0SXRlbShrZXkpO1xuICAgIGlmIChyYXcgPT09IG51bGwgfHwgcmF3ID09PSB1bmRlZmluZWQpIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gICAgcmV0dXJuIEpTT04ucGFyc2UocmF3KSBhcyBUO1xuICB9IGNhdGNoIHtcbiAgICByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICB9XG59XG5cbmZ1bmN0aW9uIHdyaXRlTG9jYWxTdG9yYWdlKGtleTogc3RyaW5nLCB2YWx1ZTogdW5rbm93bik6IHZvaWQge1xuICB0cnkge1xuICAgIGlmICh2YWx1ZSA9PT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCBzZXJpYWxpemVkID0gSlNPTi5zdHJpbmdpZnkodmFsdWUpO1xuICAgIGlmIChzZXJpYWxpemVkICE9PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5zZXRJdGVtKGtleSwgc2VyaWFsaXplZCk7XG4gICAgfVxuICB9IGNhdGNoIHtcbiAgICAvLyBPcGFxdWUgYmxvYjogaWZyYW1lcyBhbmQgcXVvdGEgZXJyb3JzIHRocm93OyBpZ25vcmUgc2FmZWx5LlxuICB9XG59XG5cbi8qKlxuICogUmVhZHMgcGVyc2lzdGVkIEpTT04gZm9yIGBrZXlgLCBmYWxsaW5nIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAgYW5kIHRoZW5cbiAqIGBkZWZhdWx0VmFsdWVgIHdoZW4gbWlzc2luZyBvciB1bnJlYWRhYmxlLlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gbG9hZFN0YXRlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmdldCkge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCB2YWx1ZSA9IGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PlxuICAgICAgICBzdG9yYWdlLmdldDxUPihrZXksIGRlZmF1bHRWYWx1ZSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHZhbHVlID09PSBudWxsIHx8IHZhbHVlID09PSB1bmRlZmluZWQgPyBkZWZhdWx0VmFsdWUgOiB2YWx1ZTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHJldHVybiByZWFkTG9jYWxTdG9yYWdlKGtleSwgZGVmYXVsdFZhbHVlKTtcbn1cblxuLyoqXG4gKiBQZXJzaXN0cyBKU09OLXNlcmlhbGl6YWJsZSBgdmFsdWVgIHVuZGVyIGBrZXlgIHZpYSBwbGF0Zm9ybSBzdG9yYWdlLCBmYWxsaW5nXG4gKiBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgLiBOZXZlciB0aHJvd3Mgb24gc3RvcmFnZSB1bmF2YWlsYWJpbGl0eS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHNhdmVTdGF0ZTxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LnNldCkge1xuICAgIHRyeSB7XG4gICAgICByZXR1cm4gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2Uuc2V0KGtleSwgdmFsdWUpKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHdyaXRlTG9jYWxTdG9yYWdlKGtleSwgdmFsdWUpO1xuICByZXR1cm4gdmFsdWU7XG59XG5cbi8qKiBEZWxldGVzIGBrZXlgIGZyb20gcGxhdGZvcm0gc3RvcmFnZSAob3IgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2spLiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGRlbGV0ZVN0YXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5kZWxldGUpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2UuZGVsZXRlKGtleSkpO1xuICAgICAgcmV0dXJuO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgdHJ5IHtcbiAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaW4gb3BhcXVlIGlmcmFtZXMuXG4gIH1cbn1cblxuZnVuY3Rpb24gbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogdm9pZCB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICB3cml0ZUxvY2FsU3RvcmFnZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgZm9yIChjb25zdCBbaywgdl0gb2YgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPikpIHtcbiAgICAgIGlmICh2ICE9PSB1bmRlZmluZWQpIHdyaXRlTG9jYWxTdG9yYWdlKGssIHYpO1xuICAgIH1cbiAgfVxufVxuXG5hc3luYyBmdW5jdGlvbiBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IFByb21pc2U8dm9pZD4ge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgYXdhaXQgc2F2ZVN0YXRlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pXG4gICAgICAgIC5maWx0ZXIoKFssIHZdKSA9PiB2ICE9PSB1bmRlZmluZWQpXG4gICAgICAgIC5tYXAoKFtrLCB2XSkgPT4gc2F2ZVN0YXRlKGssIHYpKSxcbiAgICApO1xuICB9XG59XG5cbi8qKlxuICogUmVnaXN0ZXJzIGFuIGF1dG8tc2F2ZSBjYWxsYmFjayB1c2luZyBgcGlsbG93Zm9ydC5zdG9yYWdlLm9uQXV0b1NhdmVgIHdoZW5cbiAqIGF2YWlsYWJsZSwgb3IgZmFsbHMgYmFjayB0byBgdmlzaWJpbGl0eWNoYW5nZWAsIGBwYWdlaGlkZWAsIGFuZCBhIHBlcmlvZGljXG4gKiB0aW1lciB3cml0aW5nIHRocm91Z2ggYHNhdmVTdGF0ZWAuIFJldHVybnMgYHVuc3Vic2NyaWJlKClgLlxuICovXG5leHBvcnQgZnVuY3Rpb24gcmVnaXN0ZXJBdXRvU2F2ZShcbiAgY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyA9IHt9LFxuKTogKCkgPT4gdm9pZCB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5vbkF1dG9TYXZlICYmICF0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBzdG9yYWdlLm9uQXV0b1NhdmUoYXN5bmMgKHJlYXNvbikgPT4ge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgICAgICByZXR1cm4gdW5kZWZpbmVkO1xuICAgICAgfVxuICAgICAgLy8gTWlycm9yIHRvIGxvY2FsU3RvcmFnZSAoY2F1Z2h0IG5vLW9wIGluIHJlYWwgUGlsbG93Zm9ydCBnYW1lIGlmcmFtZXMpXG4gICAgICAvLyBzbyBob3N0bGVzcyBpZnJhbWVzIHN0aWxsIHBlcnNpc3QgaWYgbm8gZWFybGllciByZWFkIHRpbWVkIG91dCwgd2hpbGVcbiAgICAgIC8vIHJldHVybmluZyBgZGF0YWAgcHJlc2VydmVzIHN0b3JhZ2UuanMncyBzZXRCYXRjaCArIGZsdXNoSW1tZWRpYXRlLlxuICAgICAgbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShkYXRhLCBvcHRpb25zKTtcbiAgICAgIHJldHVybiBkYXRhO1xuICAgIH0sIG9wdGlvbnMpO1xuICB9XG5cbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGNvbnN0IHJ1biA9IGFzeW5jIChyZWFzb246IHN0cmluZykgPT4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIHRyeSB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICB9IGNhdGNoIChlcnJvcikge1xuICAgICAgY29uc29sZS5lcnJvcignW3dlYi1raXRdIGF1dG8tc2F2ZTonLCBlcnJvcik7XG4gICAgfVxuICB9O1xuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCBsaXN0ZW5lck9wdHMgPSB7c2lnbmFsOiBhYm9ydC5zaWduYWx9O1xuICBjb25zdCBkb2MgPSAoZ2xvYmFsVGhpcyBhcyB7ZG9jdW1lbnQ/OiBEb2N1bWVudH0pLmRvY3VtZW50O1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBkb2M/LmFkZEV2ZW50TGlzdGVuZXIoXG4gICAgJ3Zpc2liaWxpdHljaGFuZ2UnLFxuICAgICgpID0+IHtcbiAgICAgIGlmIChkb2M/LnZpc2liaWxpdHlTdGF0ZSA9PT0gJ2hpZGRlbicpIHZvaWQgcnVuKCd2aXNpYmlsaXR5Y2hhbmdlJyk7XG4gICAgfSxcbiAgICBsaXN0ZW5lck9wdHMsXG4gICk7XG4gIHdpbj8uYWRkRXZlbnRMaXN0ZW5lcigncGFnZWhpZGUnLCAoKSA9PiB2b2lkIHJ1bigncGFnZWhpZGUnKSwgbGlzdGVuZXJPcHRzKTtcblxuICBjb25zdCByYXdJbnRlcnZhbCA9IG9wdGlvbnMuaW50ZXJ2YWxNcyA/PyAxMDAwMDtcbiAgbGV0IHRpbWVyOiBSZXR1cm5UeXBlPHR5cGVvZiBzZXRJbnRlcnZhbD4gfCBudWxsID0gbnVsbDtcbiAgaWYgKE51bWJlci5pc0Zpbml0ZShyYXdJbnRlcnZhbCkgJiYgcmF3SW50ZXJ2YWwgPiAwKSB7XG4gICAgY29uc3QgY2xhbXBlZE1zID0gTWF0aC5tYXgoMTAwMCwgcmF3SW50ZXJ2YWwpO1xuICAgIHRpbWVyID0gc2V0SW50ZXJ2YWwoKCkgPT4gdm9pZCBydW4oJ2ludGVydmFsJyksIGNsYW1wZWRNcyk7XG4gIH1cblxuICByZXR1cm4gKCkgPT4ge1xuICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICBhYm9ydC5hYm9ydCgpO1xuICAgIGlmICh0aW1lciAhPT0gbnVsbCkgY2xlYXJJbnRlcnZhbCh0aW1lcik7XG4gIH07XG59XG5cbi8qKlxuICogU2hvd3Mgb3IgdXBkYXRlcyB0b3VjaCBjb250cm9scyBvbiBwaG9uZXMsIG9yIGhpZGVzIHRoZW0gd2hlbiBgbnVsbGAuXG4gKiBTYWZlIG5vLW9wIHdoZW4gdGhlIHRvdWNoLWdhbWVwYWQgc2NyaXB0IGlzIG5vdCBsb2FkZWQuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBzZXRUb3VjaENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgKFxuICAgICAgZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9XG4gICAgKS5waWxsb3dmb3J0Py5nYW1lcGFkPy5zZXRDb250cm9scyhjb250cm9scyk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpZiB0b3VjaC1nYW1lcGFkIGhvc3Qgc2NyaXB0IGlzIHVuYXZhaWxhYmxlLlxuICB9XG59XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IEVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gcGx1bWJpbmcgZm9yIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIEhhbmRsZXMgZmlyc3QtZ2VzdHVyZSBBdWRpb0NvbnRleHQgdW5sb2NrLCBpZnJhbWUtc2FmZSBgZmV0Y2goc3RyaW5nKWAgYXVkaW9cbiAqIGxvYWRpbmcsIGxvb3BpbmcgQkdNIHdpdGggY3Jvc3NmYWRlL3N0b3AsIHJhdGUtbGltaXRlZCBvbmUtc2hvdCBTRlgsIHZvbHVtZVxuICogYnVzZXMsIGFuZCBvcHRpb25hbCBtdXRlIHBlcnNpc3RlbmNlLiBDb250YWlucyBubyBwcmVzZXQgc291bmRzOyBleHBvc2VzXG4gKiBgY29udGV4dGAgYW5kIGBzZnhHYWluYC9gYmdtR2FpbmAgc28gZ2FtZXMgd2l0aCBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocyBjYW5cbiAqIGNvbm5lY3QgaW50byB0aGUgc2FtZSB1bmxvY2tlZCwgbXV0ZS1hd2FyZSBidXMuXG4gKi9cblxuaW1wb3J0IHtsb2FkU3RhdGUsIHNhdmVTdGF0ZX0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5cbi8qKiBPcHRpb25zIGZvciBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb09wdGlvbnMge1xuICAvKiogSW5pdGlhbCBCR00gYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuNS4gKi9cbiAgYmdtVm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBTRlggYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuOC4gKi9cbiAgc2Z4Vm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBtdXRlIHN0YXRlIChvdmVycmlkZGVuIGlmIGBtdXRlU3RvcmFnZUtleWAgaGFzIGEgc2F2ZWQgdmFsdWUpLiAqL1xuICBtdXRlZD86IGJvb2xlYW47XG4gIC8qKiBXaGVuIHNldCwgbG9hZHMgYW5kIHBlcnNpc3RzIHRoZSBtdXRlIGJvb2xlYW4gdW5kZXIgdGhpcyBzdG9yYWdlIGtleS4gKi9cbiAgbXV0ZVN0b3JhZ2VLZXk/OiBzdHJpbmc7XG4gIC8qKiBEZWZhdWx0IG1pbmltdW0gbXMgYmV0d2VlbiBpZGVudGljYWwgU0ZYIHBsYXlzLiBEZWZhdWx0IDQwLiAqL1xuICBkZWZhdWx0U2Z4TWluR2FwTXM/OiBudW1iZXI7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHN1cHBseWluZyBhIGZha2UgQXVkaW9Db250ZXh0LiAqL1xuICBjcmVhdGVDb250ZXh0PzogKCkgPT4gQXVkaW9Db250ZXh0O1xuICAvKiogVGVzdCBob29rIGZvciB0aGUgbW9ub3RvbmljIGNsb2NrIChtcykuIERlZmF1bHRzIHRvIGBwZXJmb3JtYW5jZS5ub3dgLiAqL1xuICBub3c/OiAoKSA9PiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5QmdtKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEJnbVBsYXlPcHRpb25zIHtcbiAgbG9vcD86IGJvb2xlYW47XG4gIC8qKiBQZXItdHJhY2sgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBPcHRpb25hbCBmYWRlLWluL291dCBkdXJhdGlvbiBpbiBtcy4gRGVmYXVsdCAwLiAqL1xuICBmYWRlTXM/OiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5U2Z4KCkuICovXG5leHBvcnQgaW50ZXJmYWNlIFNmeFBsYXlPcHRpb25zIHtcbiAgLyoqIFBlci1wbGF5IGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogQmFzZSBwbGF5YmFjayByYXRlLiBEZWZhdWx0IDEuICovXG4gIHJhdGU/OiBudW1iZXI7XG4gIC8qKiBSYW5kb20gXHUwMEIxIHBsYXliYWNrIHJhdGUgc3ByZWFkIChlLmcuIDAuMDggXHUyMTkyIFtyYXRlLTAuMDgsIHJhdGUrMC4wOF0pLiAqL1xuICBqaXR0ZXI/OiBudW1iZXI7XG4gIC8qKiBNaW5pbXVtIG1zIGJldHdlZW4gcGxheXMgb2YgdGhlIHNhbWUga2V5LiBEZWZhdWx0cyB0byBgZGVmYXVsdFNmeE1pbkdhcE1zYC4gKi9cbiAgbWluR2FwTXM/OiBudW1iZXI7XG59XG5cbi8qKiBIYW5kbGUgcmV0dXJuZWQgYnkgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9NYW5hZ2VyIHtcbiAgLyoqIFVubG9ja2VkIEF1ZGlvQ29udGV4dCAobnVsbCBiZWZvcmUgZmlyc3QgdW5sb2NrIG9yIHdoZW4gdW5zdXBwb3J0ZWQpLiAqL1xuICByZWFkb25seSBjb250ZXh0OiBBdWRpb0NvbnRleHQgfCBudWxsO1xuICAvKiogQkdNIGdhaW4gYnVzIGZvciBjdXN0b20gcm91dGluZy4gKi9cbiAgcmVhZG9ubHkgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogU0ZYIGdhaW4gYnVzIGZvciBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocy4gKi9cbiAgcmVhZG9ubHkgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogTGF6aWx5IGNyZWF0ZXMgYW5kIHJlc3VtZXMgdGhlIEF1ZGlvQ29udGV4dDsgc2FmZSB0byBjYWxsIHJlcGVhdGVkbHkuICovXG4gIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+O1xuICAvKiogUHJlbG9hZHMgbmFtZWQgYXVkaW8gVVJMcyBpbiBwYXJhbGxlbDsgbmV2ZXIgcmVqZWN0cyBvbiBtaXNzaW5nIGZpbGVzLiAqL1xuICBsb2FkKFxuICAgIHRyYWNrczogUmVjb3JkPHN0cmluZywgc3RyaW5nIHwgVVJMPixcbiAgKTogUHJvbWlzZTx7bG9hZGVkOiBzdHJpbmdbXTsgZmFpbGVkOiBzdHJpbmdbXX0+O1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBsb29waW5nIEJHTS4gKi9cbiAgcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogQmdtUGxheU9wdGlvbnMpOiB2b2lkO1xuICAvKiogU3RvcHMgYWN0aXZlIEJHTSAod2l0aCBvcHRpb25hbCBmYWRlLW91dCBpbiBtcykuICovXG4gIHN0b3BCZ20oZmFkZU1zPzogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgYSBvbmUtc2hvdCBTRlguICovXG4gIHBsYXlTZngoa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IFNmeFBsYXlPcHRpb25zKTogdm9pZDtcbiAgc2V0TXV0ZWQobXV0ZWQ6IGJvb2xlYW4pOiB2b2lkO1xuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW47XG4gIGlzTXV0ZWQoKTogYm9vbGVhbjtcbiAgc2V0QmdtVm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgc2V0U2Z4Vm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFN0b3BzIGF1ZGlvLCByZW1vdmVzIGdlc3R1cmUgbGlzdGVuZXJzLCBhbmQgY2xvc2VzIHRoZSBBdWRpb0NvbnRleHQuICovXG4gIGRpc3Bvc2UoKTogdm9pZDtcbn1cblxuZnVuY3Rpb24gY2xhbXAwMSh2OiBudW1iZXIpOiBudW1iZXIge1xuICByZXR1cm4gTnVtYmVyLmlzRmluaXRlKHYpID8gTWF0aC5taW4oMSwgTWF0aC5tYXgoMCwgdikpIDogMDtcbn1cblxuYXN5bmMgZnVuY3Rpb24gcmVhZFNhdmVkTXV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8Ym9vbGVhbiB8IG51bGw+IHtcbiAgY29uc3QgdmFsID0gYXdhaXQgbG9hZFN0YXRlPGJvb2xlYW4gfCBudWxsPihrZXksIG51bGwpO1xuICByZXR1cm4gdHlwZW9mIHZhbCA9PT0gJ2Jvb2xlYW4nID8gdmFsIDogbnVsbDtcbn1cblxuZnVuY3Rpb24gd3JpdGVTYXZlZE11dGUoa2V5OiBzdHJpbmcsIG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gIHZvaWQgc2F2ZVN0YXRlKGtleSwgbXV0ZWQpO1xufVxuXG4vKiogQ3JlYXRlcyBhbiBlbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIG1hbmFnZXIgd2l0aCBhdXRvbWF0aWMgZ2VzdHVyZSB1bmxvY2suICovXG5leHBvcnQgZnVuY3Rpb24gY3JlYXRlQXVkaW8ob3B0aW9uczogQXVkaW9PcHRpb25zID0ge30pOiBBdWRpb01hbmFnZXIge1xuICBsZXQgYmdtVm9sdW1lID0gY2xhbXAwMShvcHRpb25zLmJnbVZvbHVtZSA/PyAwLjUpO1xuICBsZXQgc2Z4Vm9sdW1lID0gY2xhbXAwMShvcHRpb25zLnNmeFZvbHVtZSA/PyAwLjgpO1xuICBsZXQgbXV0ZWQgPSBCb29sZWFuKG9wdGlvbnMubXV0ZWQgPz8gZmFsc2UpO1xuICBjb25zdCBtdXRlU3RvcmFnZUtleSA9IG9wdGlvbnMubXV0ZVN0b3JhZ2VLZXk7XG4gIGNvbnN0IGRlZmF1bHRTZnhNaW5HYXBNcyA9IE1hdGgubWF4KDAsIG9wdGlvbnMuZGVmYXVsdFNmeE1pbkdhcE1zID8/IDQwKTtcbiAgY29uc3Qgbm93ID0gb3B0aW9ucy5ub3cgPz8gKCgpID0+IHBlcmZvcm1hbmNlLm5vdygpKTtcblxuICBsZXQgY3R4OiBBdWRpb0NvbnRleHQgfCBudWxsID0gbnVsbDtcbiAgbGV0IG1hc3RlckdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGxldCBtdXRlRXhwbGljaXRseVNldCA9IGZhbHNlO1xuXG4gIGNvbnN0IHJhd0J5dGVzID0gbmV3IE1hcDxzdHJpbmcsIEFycmF5QnVmZmVyPigpO1xuICBjb25zdCBkZWNvZGVkID0gbmV3IE1hcDxzdHJpbmcsIEF1ZGlvQnVmZmVyPigpO1xuICBjb25zdCBwZW5kaW5nTG9hZHMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTx2b2lkPj4oKTtcbiAgY29uc3QgcmVnaXN0ZXJlZEtleXMgPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgY29uc3QgcGVuZGluZ0RlY29kZXMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+PigpO1xuICBjb25zdCBsYXN0U2Z4QXQgPSBuZXcgTWFwPHN0cmluZywgbnVtYmVyPigpO1xuXG4gIGxldCBjdXJyZW50QmdtOiB7XG4gICAga2V5OiBzdHJpbmc7XG4gICAgc291cmNlOiBBdWRpb0J1ZmZlclNvdXJjZU5vZGU7XG4gICAgZ2FpbjogR2Fpbk5vZGU7XG4gIH0gfCBudWxsID0gbnVsbDtcbiAgbGV0IHBlbmRpbmdCZ206IHtrZXk6IHN0cmluZzsgb3B0czogQmdtUGxheU9wdGlvbnN9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBsb2FkaW5nQmdtS2V5OiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdlbmVyYXRpb24gPSAwO1xuXG4gIGlmIChtdXRlU3RvcmFnZUtleSkge1xuICAgIHZvaWQgcmVhZFNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSkudGhlbigoc2F2ZWQpID0+IHtcbiAgICAgIGlmICghZGlzcG9zZWQgJiYgIW11dGVFeHBsaWNpdGx5U2V0ICYmIHNhdmVkICE9PSBudWxsKSB7XG4gICAgICAgIG11dGVkID0gc2F2ZWQ7XG4gICAgICAgIHN5bmNHYWlucygpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gc3luY0dhaW5zKCk6IHZvaWQge1xuICAgIGlmIChtYXN0ZXJHYWluKSBtYXN0ZXJHYWluLmdhaW4udmFsdWUgPSBtdXRlZCA/IDAgOiAxO1xuICAgIGlmIChiZ21HYWluKSBiZ21HYWluLmdhaW4udmFsdWUgPSBiZ21Wb2x1bWU7XG4gICAgaWYgKHNmeEdhaW4pIHNmeEdhaW4uZ2Fpbi52YWx1ZSA9IHNmeFZvbHVtZTtcbiAgfVxuXG4gIGZ1bmN0aW9uIGVuc3VyZUNvbnRleHQoKTogQXVkaW9Db250ZXh0IHwgbnVsbCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBpZiAoY3R4KSByZXR1cm4gY3R4O1xuICAgIGNvbnN0IGN0b3IgPVxuICAgICAgb3B0aW9ucy5jcmVhdGVDb250ZXh0ID8/XG4gICAgICAoKCkgPT4ge1xuICAgICAgICBjb25zdCBBdWRpb0N0eCA9XG4gICAgICAgICAgZ2xvYmFsVGhpcy5BdWRpb0NvbnRleHQgPz9cbiAgICAgICAgICAoZ2xvYmFsVGhpcyBhcyB7d2Via2l0QXVkaW9Db250ZXh0PzogdHlwZW9mIEF1ZGlvQ29udGV4dH0pXG4gICAgICAgICAgICAud2Via2l0QXVkaW9Db250ZXh0O1xuICAgICAgICBpZiAoIUF1ZGlvQ3R4KSB0aHJvdyBuZXcgRXJyb3IoJ0F1ZGlvQ29udGV4dCB1bmF2YWlsYWJsZScpO1xuICAgICAgICByZXR1cm4gbmV3IEF1ZGlvQ3R4KCk7XG4gICAgICB9KTtcbiAgICB0cnkge1xuICAgICAgY3R4ID0gY3RvcigpO1xuICAgICAgbWFzdGVyR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIHNmeEdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgc2Z4R2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgbWFzdGVyR2Fpbi5jb25uZWN0KGN0eC5kZXN0aW5hdGlvbik7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSBjYXRjaCB7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gZmV0Y2hCeXRlcyh1cmw6IHN0cmluZyB8IFVSTCk6IFByb21pc2U8QXJyYXlCdWZmZXIgfCBudWxsPiB7XG4gICAgdHJ5IHtcbiAgICAgIC8vIFBsYWluIHN0cmluZyBmZXRjaCgpIHdvcmtzIGluc2lkZSB0aGUgYmxvYjogcHJldmlldyBpZnJhbWUgYnJpZGdlLlxuICAgICAgY29uc3QgcmVzID0gYXdhaXQgZmV0Y2goU3RyaW5nKHVybCkpO1xuICAgICAgaWYgKCFyZXMub2spIHJldHVybiBudWxsO1xuICAgICAgcmV0dXJuIGF3YWl0IHJlcy5hcnJheUJ1ZmZlcigpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gcmVzb2x2ZUJ1ZmZlcihrZXlPclVybDogc3RyaW5nKTogUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGNvbnN0IGNhY2hlZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoY2FjaGVkKSByZXR1cm4gY2FjaGVkO1xuICAgIGNvbnN0IGluZmxpZ2h0ID0gcGVuZGluZ0RlY29kZXMuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoaW5mbGlnaHQpIHJldHVybiBpbmZsaWdodDtcblxuICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgdHJ5IHtcbiAgICAgICAgY29uc3QgcGVuZGluZ0xvYWQgPSBwZW5kaW5nTG9hZHMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKHBlbmRpbmdMb2FkKSB7XG4gICAgICAgICAgYXdhaXQgcGVuZGluZ0xvYWQ7XG4gICAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBhZnRlckxvYWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgICAgICAgaWYgKGFmdGVyTG9hZCkgcmV0dXJuIGFmdGVyTG9hZDtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuIG51bGw7XG4gICAgICAgIGxldCBieXRlcyA9IHJhd0J5dGVzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmICghYnl0ZXMpIHtcbiAgICAgICAgICBpZiAocmVnaXN0ZXJlZEtleXMuaGFzKGtleU9yVXJsKSkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgZmV0Y2hlZCA9IGF3YWl0IGZldGNoQnl0ZXMoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmICghZmV0Y2hlZCB8fCBkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgYnl0ZXMgPSBmZXRjaGVkO1xuICAgICAgICB9XG4gICAgICAgIC8vIFNsaWNlIHNvIGRlY29kZUF1ZGlvRGF0YSBkZXRhY2hpbmcgdGhlIGJ1ZmZlciBkb2VzIG5vdCBjb3JydXB0IGNhY2hlLlxuICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBhdWRpb0N0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICBkZWNvZGVkLnNldChrZXlPclVybCwgYnVmKTtcbiAgICAgICAgcmV0dXJuIGJ1ZjtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgIH0gZmluYWxseSB7XG4gICAgICAgIHBlbmRpbmdEZWNvZGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICB9XG4gICAgfSkoKTtcbiAgICBwZW5kaW5nRGVjb2Rlcy5zZXQoa2V5T3JVcmwsIHRhc2spO1xuICAgIHJldHVybiB0YXNrO1xuICB9XG5cbiAgZnVuY3Rpb24gc3RvcEJnbShmYWRlTXMgPSAwKTogdm9pZCB7XG4gICAgYmdtR2VuZXJhdGlvbisrO1xuICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgIGlmICghY3VycmVudEJnbSkgcmV0dXJuO1xuICAgIGNvbnN0IGFjdGl2ZSA9IGN1cnJlbnRCZ207XG4gICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgdHJ5IHtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGN0eCAmJiBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uY2FuY2VsU2NoZWR1bGVkVmFsdWVzPy4odCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LihhY3RpdmUuZ2Fpbi5nYWluLnZhbHVlLCB0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCh0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AoKTtcbiAgICAgIH1cbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIFNvdXJjZSBtYXkgYWxyZWFkeSBoYXZlIGVuZGVkLlxuICAgIH1cbiAgfVxuXG4gIGZ1bmN0aW9uIHN0YXJ0QmdtTm93KGtleTogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucywgZ2VuOiBudW1iZXIpOiB2b2lkIHtcbiAgICBsb2FkaW5nQmdtS2V5ID0ga2V5O1xuICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXkpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgaWYgKGdlbiA9PT0gYmdtR2VuZXJhdGlvbiAmJiBsb2FkaW5nQmdtS2V5ID09PSBrZXkpIHtcbiAgICAgICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgICB9XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgZ2VuICE9PSBiZ21HZW5lcmF0aW9uIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhYmdtR2Fpbikge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAoY3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgICBwZW5kaW5nQmdtID0ge2tleSwgb3B0c307XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgY29uc3QgdGFyZ2V0Vm9sID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICBzb3VyY2UubG9vcCA9IG9wdHMubG9vcCA/PyB0cnVlO1xuICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3QoYmdtR2Fpbik7XG4gICAgICBjb25zdCBmYWRlTXMgPSBNYXRoLm1heCgwLCBvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LigwLCB0KTtcbiAgICAgICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKHRhcmdldFZvbCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gdGFyZ2V0Vm9sO1xuICAgICAgfVxuICAgICAgc291cmNlLm9uZW5kZWQgPSAoKSA9PiB7XG4gICAgICAgIGlmIChjdXJyZW50QmdtPy5zb3VyY2UgPT09IHNvdXJjZSkge1xuICAgICAgICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgICAgICB9XG4gICAgICB9O1xuICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICBjdXJyZW50QmdtID0ge2tleSwgc291cmNlLCBnYWlufTtcbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMgPSB7fSk6IHZvaWQge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGlmIChjdXJyZW50QmdtPy5rZXkgPT09IGtleU9yVXJsIHx8IGxvYWRpbmdCZ21LZXkgPT09IGtleU9yVXJsKSByZXR1cm47XG4gICAgc3RvcEJnbShvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICBjb25zdCBnZW4gPSArK2JnbUdlbmVyYXRpb247XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHBlbmRpbmdCZ20gPSB7a2V5OiBrZXlPclVybCwgb3B0c307XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHN0YXJ0QmdtTm93KGtleU9yVXJsLCBvcHRzLCBnZW4pO1xuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gdW5sb2NrKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHgpIHJldHVybjtcbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICB0cnkge1xuICAgICAgICBhd2FpdCBhdWRpb0N0eC5yZXN1bWUoKTtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgfVxuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3J1bm5pbmcnKSB7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgaWYgKHBlbmRpbmdCZ20gJiYgIWRpc3Bvc2VkKSB7XG4gICAgICAgIGNvbnN0IHtrZXksIG9wdHN9ID0gcGVuZGluZ0JnbTtcbiAgICAgICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgICAgIHN0YXJ0QmdtTm93KGtleSwgb3B0cywgYmdtR2VuZXJhdGlvbik7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGlmICh3aW4/LmFkZEV2ZW50TGlzdGVuZXIpIHtcbiAgICBjb25zdCBvbkdlc3R1cmUgPSAoKSA9PiB7XG4gICAgICB2b2lkIHVubG9jaygpO1xuICAgIH07XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gIH1cblxuICByZXR1cm4ge1xuICAgIGdldCBjb250ZXh0KCkge1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9LFxuICAgIGdldCBiZ21HYWluKCkge1xuICAgICAgcmV0dXJuIGJnbUdhaW47XG4gICAgfSxcbiAgICBnZXQgc2Z4R2FpbigpIHtcbiAgICAgIHJldHVybiBzZnhHYWluO1xuICAgIH0sXG4gICAgdW5sb2NrLFxuICAgIGFzeW5jIGxvYWQodHJhY2tzKSB7XG4gICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiB7bG9hZGVkOiBbXSwgZmFpbGVkOiBPYmplY3Qua2V5cyh0cmFja3MpfTtcbiAgICAgIGNvbnN0IGxvYWRlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGNvbnN0IGZhaWxlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgICBPYmplY3QuZW50cmllcyh0cmFja3MpLm1hcCgoW2tleSwgdXJsXSkgPT4ge1xuICAgICAgICAgIHJlZ2lzdGVyZWRLZXlzLmFkZChrZXkpO1xuICAgICAgICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgICAgICAgY29uc3QgYnl0ZXMgPSBhd2FpdCBmZXRjaEJ5dGVzKHVybCk7XG4gICAgICAgICAgICBpZiAoIWJ5dGVzIHx8IGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGlmIChjdHgpIHtcbiAgICAgICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBjdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgICAgICAgICBpZiAoZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIGRlY29kZWQuc2V0KGtleSwgYnVmKTtcbiAgICAgICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfSBjYXRjaCB7XG4gICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHJhd0J5dGVzLnNldChrZXksIGJ5dGVzKTtcbiAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgfSkoKTtcbiAgICAgICAgICBjb25zdCB0cmFja2VkID0gdGFzay5maW5hbGx5KCgpID0+IHtcbiAgICAgICAgICAgIGlmIChwZW5kaW5nTG9hZHMuZ2V0KGtleSkgPT09IHRyYWNrZWQpIHtcbiAgICAgICAgICAgICAgcGVuZGluZ0xvYWRzLmRlbGV0ZShrZXkpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH0pO1xuICAgICAgICAgIHBlbmRpbmdMb2Fkcy5zZXQoa2V5LCB0cmFja2VkKTtcbiAgICAgICAgICByZXR1cm4gdHJhY2tlZDtcbiAgICAgICAgfSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHtsb2FkZWQsIGZhaWxlZH07XG4gICAgfSxcbiAgICBwbGF5QmdtLFxuICAgIHN0b3BCZ20sXG4gICAgcGxheVNmeChrZXlPclVybCwgb3B0cyA9IHt9KSB7XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQpIHJldHVybjtcbiAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcgfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgIGNvbnN0IG1pbkdhcCA9IG9wdHMubWluR2FwTXMgPz8gZGVmYXVsdFNmeE1pbkdhcE1zO1xuICAgICAgY29uc3QgdCA9IG5vdygpO1xuICAgICAgY29uc3QgcHJldiA9IGxhc3RTZnhBdC5nZXQoa2V5T3JVcmwpO1xuICAgICAgaWYgKG1pbkdhcCA+IDAgJiYgcHJldiAhPT0gdW5kZWZpbmVkICYmIHQgLSBwcmV2IDwgbWluR2FwKSByZXR1cm47XG4gICAgICBsYXN0U2Z4QXQuc2V0KGtleU9yVXJsLCB0KTtcblxuICAgICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleU9yVXJsKS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgICBjb25zdCBiYXNlUmF0ZSA9IG9wdHMucmF0ZSA/PyAxO1xuICAgICAgICBjb25zdCBqaXR0ZXIgPSBvcHRzLmppdHRlciA/PyAwO1xuICAgICAgICBpZiAoc291cmNlLnBsYXliYWNrUmF0ZSkge1xuICAgICAgICAgIHNvdXJjZS5wbGF5YmFja1JhdGUudmFsdWUgPVxuICAgICAgICAgICAgaml0dGVyID4gMFxuICAgICAgICAgICAgICA/IE1hdGgubWF4KDAuMjUsIGJhc2VSYXRlICsgKE1hdGgucmFuZG9tKCkgKiAyIC0gMSkgKiBqaXR0ZXIpXG4gICAgICAgICAgICAgIDogYmFzZVJhdGU7XG4gICAgICAgIH1cbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICAgIGdhaW4uY29ubmVjdChzZnhHYWluKTtcbiAgICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICB9KTtcbiAgICB9LFxuICAgIHNldE11dGVkKG5leHQpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gQm9vbGVhbihuZXh0KTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgIH0sXG4gICAgdG9nZ2xlTXV0ZSgpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gIW11dGVkO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgICByZXR1cm4gbXV0ZWQ7XG4gICAgfSxcbiAgICBpc011dGVkOiAoKSA9PiBtdXRlZCxcbiAgICBzZXRCZ21Wb2x1bWUodm9sdW1lKSB7XG4gICAgICBiZ21Wb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIHNldFNmeFZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIHNmeFZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgZGlzcG9zZSgpIHtcbiAgICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICAgIHN0b3BCZ20oKTtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBjb25zdCB0b0Nsb3NlID0gY3R4O1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIG1hc3RlckdhaW4gPSBudWxsO1xuICAgICAgYmdtR2FpbiA9IG51bGw7XG4gICAgICBzZnhHYWluID0gbnVsbDtcbiAgICAgIHZvaWQgdG9DbG9zZT8uY2xvc2U/LigpLmNhdGNoKCgpID0+IHt9KTtcbiAgICB9LFxuICB9O1xufVxuIiwgImltcG9ydCB7IGNyZWF0ZUF1ZGlvLCB0eXBlIEF1ZGlvTWFuYWdlciB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvYXVkaW8nO1xuXG5jb25zdCBUUkFDS1M6IFJlY29yZDxzdHJpbmcsIHN0cmluZz4gPSB7XG4gIGJnbTogJ2Fzc2V0cy9hdWRpby9iZ21fbWljcm9fYmF0dGxlLm1wMycsXG4gIGxhdW5jaDogJ2Fzc2V0cy9hdWRpby9zZnhfbGF1bmNoLndhdicsXG4gIHNwZWNpYWw6ICdhc3NldHMvYXVkaW8vc2Z4X3NwZWNpYWwud2F2JyxcbiAgY29hdDogJ2Fzc2V0cy9hdWRpby9zZnhfY29hdC53YXYnLFxuICBuZXV0cmFsaXplOiAnYXNzZXRzL2F1ZGlvL3NmeF9uZXV0cmFsaXplLndhdicsXG4gIGdsdWU6ICdhc3NldHMvYXVkaW8vc2Z4X2dsdWUud2F2JyxcbiAgZGVmbGVjdDogJ2Fzc2V0cy9hdWRpby9zZnhfZGVmbGVjdC53YXYnLFxuICB3YXN0ZTogJ2Fzc2V0cy9hdWRpby9zZnhfd2FzdGVfaGl0LndhdicsXG4gIGJvdW5jZTogJ2Fzc2V0cy9hdWRpby9zZnhfYm91bmNlLndhdicsXG4gIG1hY3JvcGhhZ2U6ICdhc3NldHMvYXVkaW8vc2Z4X21hY3JvcGhhZ2Uud2F2JyxcbiAgc2hvY2t3YXZlOiAnYXNzZXRzL2F1ZGlvL3NmeF9zaG9ja3dhdmUud2F2JyxcbiAgaG9zdEhpdDogJ2Fzc2V0cy9hdWRpby9zZnhfaG9zdF9oaXQud2F2JyxcbiAgd2F2ZUNsZWFyOiAnYXNzZXRzL2F1ZGlvL3NmeF93YXZlX2NsZWFyLndhdicsXG4gIHVpQ2xpY2s6ICdhc3NldHMvYXVkaW8vc2Z4X3VpX2NsaWNrLndhdicsXG59O1xuXG5leHBvcnQgY2xhc3MgR2FtZUF1ZGlvIHtcbiAgcHJpdmF0ZSBtZ3I6IEF1ZGlvTWFuYWdlcjtcbiAgcHJpdmF0ZSBsb2FkZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBiZ21XYW50ZWQgPSBmYWxzZTtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICB0aGlzLm1nciA9IGNyZWF0ZUF1ZGlvKHtcbiAgICAgIGJnbVZvbHVtZTogMC4zNCxcbiAgICAgIHNmeFZvbHVtZTogMC43MixcbiAgICAgIG11dGVTdG9yYWdlS2V5OiAnYW50aWJvZHlfYXJ0aWxsZXJ5X211dGVkJyxcbiAgICAgIGRlZmF1bHRTZnhNaW5HYXBNczogMzUsXG4gICAgfSk7XG4gIH1cblxuICBhc3luYyBwcmVsb2FkKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmICh0aGlzLmxvYWRlZCkgcmV0dXJuO1xuICAgIHRoaXMubG9hZGVkID0gdHJ1ZTtcbiAgICBhd2FpdCB0aGlzLm1nci5sb2FkKFRSQUNLUyk7XG4gIH1cblxuICB1bmxvY2tBbmRTdGFydEJnbSgpOiB2b2lkIHtcbiAgICB0aGlzLm1nci51bmxvY2soKTtcbiAgICB0aGlzLmJnbVdhbnRlZCA9IHRydWU7XG4gICAgaWYgKHRoaXMubG9hZGVkKSB7XG4gICAgICB0aGlzLm1nci5wbGF5QmdtKCdiZ20nLCB7IGxvb3A6IHRydWUsIHZvbHVtZTogMC4zNCwgZmFkZU1zOiAzMDAgfSk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHZvaWQgdGhpcy5wcmVsb2FkKCkudGhlbigoKSA9PiB7XG4gICAgICAgIGlmICh0aGlzLmJnbVdhbnRlZCkge1xuICAgICAgICAgIHRoaXMubWdyLnBsYXlCZ20oJ2JnbScsIHsgbG9vcDogdHJ1ZSwgdm9sdW1lOiAwLjM0LCBmYWRlTXM6IDMwMCB9KTtcbiAgICAgICAgfVxuICAgICAgfSk7XG4gICAgfVxuICB9XG5cbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuIHtcbiAgICB0aGlzLm1nci51bmxvY2soKTtcbiAgICByZXR1cm4gdGhpcy5tZ3IudG9nZ2xlTXV0ZSgpO1xuICB9XG5cbiAgaXNNdXRlZCgpOiBib29sZWFuIHtcbiAgICByZXR1cm4gdGhpcy5tZ3IuaXNNdXRlZCgpO1xuICB9XG5cbiAgcGxheUxhdW5jaCgpOiB2b2lkIHtcbiAgICB0aGlzLm1nci5wbGF5U2Z4KCdsYXVuY2gnLCB7IHZvbHVtZTogMC42NSwgaml0dGVyOiAwLjA4LCBtaW5HYXBNczogNTAgfSk7XG4gIH1cblxuICBwbGF5U3BlY2lhbCgpOiB2b2lkIHtcbiAgICB0aGlzLm1nci5wbGF5U2Z4KCdzcGVjaWFsJywgeyB2b2x1bWU6IDAuODUsIG1pbkdhcE1zOiAxMjAgfSk7XG4gIH1cblxuICBwbGF5Q29hdCgpOiB2b2lkIHtcbiAgICB0aGlzLm1nci5wbGF5U2Z4KCdjb2F0JywgeyB2b2x1bWU6IDAuNjUsIGppdHRlcjogMC4xLCBtaW5HYXBNczogMzUgfSk7XG4gIH1cblxuICBwbGF5TmV1dHJhbGl6ZSgpOiB2b2lkIHtcbiAgICB0aGlzLm1nci5wbGF5U2Z4KCduZXV0cmFsaXplJywgeyB2b2x1bWU6IDAuNzgsIGppdHRlcjogMC4wNiwgbWluR2FwTXM6IDQ1IH0pO1xuICB9XG5cbiAgcGxheUdsdWUoKTogdm9pZCB7XG4gICAgdGhpcy5tZ3IucGxheVNmeCgnZ2x1ZScsIHsgdm9sdW1lOiAwLjcyLCBqaXR0ZXI6IDAuMDgsIG1pbkdhcE1zOiA1MCB9KTtcbiAgfVxuXG4gIHBsYXlEZWZsZWN0KCk6IHZvaWQge1xuICAgIHRoaXMubWdyLnBsYXlTZngoJ2RlZmxlY3QnLCB7IHZvbHVtZTogMC43LCBqaXR0ZXI6IDAuMDgsIG1pbkdhcE1zOiA0NSB9KTtcbiAgfVxuXG4gIHBsYXlXYXN0ZUhpdCgpOiB2b2lkIHtcbiAgICB0aGlzLm1nci5wbGF5U2Z4KCd3YXN0ZScsIHsgdm9sdW1lOiAwLjU1LCBqaXR0ZXI6IDAuMSwgbWluR2FwTXM6IDUwIH0pO1xuICB9XG5cbiAgcGxheUJvdW5jZSgpOiB2b2lkIHtcbiAgICB0aGlzLm1nci5wbGF5U2Z4KCdib3VuY2UnLCB7IHZvbHVtZTogMC40NSwgaml0dGVyOiAwLjA4LCBtaW5HYXBNczogNDAgfSk7XG4gIH1cblxuICBwbGF5TWFjcm9waGFnZSgpOiB2b2lkIHtcbiAgICB0aGlzLm1nci5wbGF5U2Z4KCdtYWNyb3BoYWdlJywgeyB2b2x1bWU6IDAuNzgsIG1pbkdhcE1zOiA4MCB9KTtcbiAgfVxuXG4gIHBsYXlTaG9ja3dhdmUoKTogdm9pZCB7XG4gICAgdGhpcy5tZ3IucGxheVNmeCgnc2hvY2t3YXZlJywgeyB2b2x1bWU6IDAuOTIsIG1pbkdhcE1zOiAxNDAgfSk7XG4gIH1cblxuICBwbGF5SG9zdEhpdCgpOiB2b2lkIHtcbiAgICB0aGlzLm1nci5wbGF5U2Z4KCdob3N0SGl0JywgeyB2b2x1bWU6IDAuODUsIG1pbkdhcE1zOiAxMjAgfSk7XG4gIH1cblxuICBwbGF5V2F2ZUNsZWFyKCk6IHZvaWQge1xuICAgIHRoaXMubWdyLnBsYXlTZngoJ3dhdmVDbGVhcicsIHsgdm9sdW1lOiAwLjgsIG1pbkdhcE1zOiAyMDAgfSk7XG4gIH1cblxuICBwbGF5VWlDbGljaygpOiB2b2lkIHtcbiAgICB0aGlzLm1nci51bmxvY2soKTtcbiAgICB0aGlzLm1nci5wbGF5U2Z4KCd1aUNsaWNrJywgeyB2b2x1bWU6IDAuNjUsIG1pbkdhcE1zOiA0MCB9KTtcbiAgfVxuXG4gIGRpc3Bvc2UoKTogdm9pZCB7XG4gICAgdGhpcy5tZ3IuZGlzcG9zZSgpO1xuICB9XG59XG4iLCAiaW1wb3J0IFBoYXNlciBmcm9tICdwaGFzZXInO1xuaW1wb3J0IEV2ZW50RW1pdHRlciBmcm9tICdldmVudGVtaXR0ZXIzJztcbmltcG9ydCB0eXBlIHsgQXJlbmFCb3VuZHMsIEdhbWVTY3JlZW4sIEh1ZFNuYXBzaG90LCBXYXZlRGVmaW5pdGlvbiB9IGZyb20gJy4uL3R5cGVzJztcbmltcG9ydCB0eXBlIHsgR2FtZUF1ZGlvIH0gZnJvbSAnLi4vYXVkaW8nO1xuaW1wb3J0IHsgZ2V0V2F2ZURlZmluaXRpb24gfSBmcm9tICcuLi93YXZlcyc7XG5pbXBvcnQge1xuICBjbGFtcEFpbUFuZ2xlLFxuICBjb21wdXRlQXJlbmFCb3VuZHMsXG4gIGlzTXV0YW50U2hpZWxkRGVmbGVjdCxcbiAgTUFYX1dBTExfQk9VTkNFUyxcbiAgUFJPSkVDVElMRV9HUkFWSVRZLFxuICBzaW11bGF0ZVRyYWplY3RvcnksXG4gIFNQRUNJQUxfTEFVTkNIX1NQRUVELFxuICBTVEFOREFSRF9MQVVOQ0hfU1BFRUQsXG59IGZyb20gJy4uL3BoeXNpY3MnO1xuXG5pbnRlcmZhY2UgSG9zdENlbGwge1xuICBzcHJpdGU6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgeDogbnVtYmVyO1xuICB5OiBudW1iZXI7XG4gIGJhc2VZOiBudW1iZXI7XG4gIHBoYXNlOiBudW1iZXI7XG4gIGRhbWFnZUZsYXNoOiBudW1iZXI7XG59XG5cbmludGVyZmFjZSBBbnRpYm9keVNob3Qge1xuICBzcHJpdGU6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgeDogbnVtYmVyO1xuICB5OiBudW1iZXI7XG4gIHZ4OiBudW1iZXI7XG4gIHZ5OiBudW1iZXI7XG4gIGlzU3BlY2lhbDogYm9vbGVhbjtcbiAgYm91bmNlczogbnVtYmVyO1xuICBsaWZlOiBudW1iZXI7XG4gIHRyYWlsOiBBcnJheTx7IHg6IG51bWJlcjsgeTogbnVtYmVyIH0+O1xuICBoaXRJZHM6IFNldDxudW1iZXI+O1xufVxuXG5pbnRlcmZhY2UgVmlydXNFbnRpdHkge1xuICBpZDogbnVtYmVyO1xuICBzcHJpdGU6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgbXV0YW50OiBib29sZWFuO1xuICB4OiBudW1iZXI7XG4gIHk6IG51bWJlcjtcbiAgdng6IG51bWJlcjtcbiAgdnk6IG51bWJlcjtcbiAgcmFkaXVzOiBudW1iZXI7XG4gIGNvYXQ6IG51bWJlcjtcbiAgbWF4Q29hdDogbnVtYmVyO1xuICB0YXJnZXRIb3N0SW5kZXg6IG51bWJlcjtcbiAgd29iYmxlUGhhc2U6IG51bWJlcjtcbiAgZmxhc2hUaW1lcjogbnVtYmVyO1xuICBhdHRhY2hlZEFudGlib2RpZXM6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZVtdO1xufVxuXG5pbnRlcmZhY2UgQmFjdGVyaXVtRW50aXR5IHtcbiAgaWQ6IG51bWJlcjtcbiAgc3ByaXRlOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHg6IG51bWJlcjtcbiAgeTogbnVtYmVyO1xuICB2eDogbnVtYmVyO1xuICB2eTogbnVtYmVyO1xuICByYWRpdXM6IG51bWJlcjtcbiAgc3RpY2t5OiBib29sZWFuO1xuICBjbHVtcElkOiBudW1iZXIgfCBudWxsO1xuICBzd2ltUGhhc2U6IG51bWJlcjtcbiAgYXR0YWNoZWRBbnRpYm9keTogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlIHwgbnVsbDtcbn1cblxuaW50ZXJmYWNlIENsdW1wRW50aXR5IHtcbiAgaWQ6IG51bWJlcjtcbiAgbWVtYmVySWRzOiBudW1iZXJbXTtcbiAgeDogbnVtYmVyO1xuICB5OiBudW1iZXI7XG4gIGxhYmVsOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgdGFyZ2V0ZWRCeU1hY3JvcGhhZ2U6IG51bWJlciB8IG51bGw7XG4gIHB1bHNlUGhhc2U6IG51bWJlcjtcbn1cblxuaW50ZXJmYWNlIE1hY3JvcGhhZ2VFbnRpdHkge1xuICBpZDogbnVtYmVyO1xuICBzcHJpdGU6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgeDogbnVtYmVyO1xuICB5OiBudW1iZXI7XG4gIHZ4OiBudW1iZXI7XG4gIHZ5OiBudW1iZXI7XG4gIGhvbWVYOiBudW1iZXI7XG4gIGhvbWVZOiBudW1iZXI7XG4gIHBhdHJvbFBoYXNlOiBudW1iZXI7XG4gIHRhcmdldENsdW1wSWQ6IG51bWJlciB8IG51bGw7XG4gIGVhdFB1bHNlOiBudW1iZXI7XG59XG5cbmludGVyZmFjZSBXYXN0ZUVudGl0eSB7XG4gIHNwcml0ZTogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICB4OiBudW1iZXI7XG4gIHk6IG51bWJlcjtcbiAgdng6IG51bWJlcjtcbiAgdnk6IG51bWJlcjtcbiAgcmFkaXVzOiBudW1iZXI7XG4gIHJvdFNwZWVkOiBudW1iZXI7XG59XG5cbmludGVyZmFjZSBTaG9ja3dhdmVSaW5nIHtcbiAgeDogbnVtYmVyO1xuICB5OiBudW1iZXI7XG4gIHJhZGl1czogbnVtYmVyO1xuICBtYXhSYWRpdXM6IG51bWJlcjtcbiAgYWxwaGE6IG51bWJlcjtcbiAgY29sb3I6IG51bWJlcjtcbn1cblxuaW50ZXJmYWNlIFBhcnRpY2xlRG90IHtcbiAgeDogbnVtYmVyO1xuICB5OiBudW1iZXI7XG4gIHZ4OiBudW1iZXI7XG4gIHZ5OiBudW1iZXI7XG4gIHJhZGl1czogbnVtYmVyO1xuICBjb2xvcjogbnVtYmVyO1xuICBsaWZlOiBudW1iZXI7XG4gIG1heExpZmU6IG51bWJlcjtcbn1cblxuaW50ZXJmYWNlIEFtYmllbnRCdWJibGUge1xuICB4OiBudW1iZXI7XG4gIHk6IG51bWJlcjtcbiAgcmFkaXVzOiBudW1iZXI7XG4gIHNwZWVkOiBudW1iZXI7XG4gIGRyaWZ0OiBudW1iZXI7XG4gIGFscGhhOiBudW1iZXI7XG59XG5cbmludGVyZmFjZSBQZW5kaW5nU3Bhd24ge1xuICBraW5kOiAndmlydXMnIHwgJ211dGFudCcgfCAnYmFjdGVyaWEnO1xufVxuXG5leHBvcnQgY2xhc3MgQmF0dGxlU2NlbmUgZXh0ZW5kcyBQaGFzZXIuU2NlbmUge1xuICBwdWJsaWMgcmVhZG9ubHkgYnVzID0gbmV3IEV2ZW50RW1pdHRlcigpO1xuXG4gIHByaXZhdGUgYXVkaW8hOiBHYW1lQXVkaW87XG4gIHByaXZhdGUgYmVzdFNjb3JlID0gMDtcblxuICBwcml2YXRlIHNjcmVlbjogR2FtZVNjcmVlbiA9ICd0aXRsZSc7XG4gIHByaXZhdGUgYm91bmRzITogQXJlbmFCb3VuZHM7XG4gIHByaXZhdGUgdW5pdFNjYWxlID0gMTtcblxuICBwcml2YXRlIGJnSW1hZ2UhOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHByaXZhdGUgZnhHcmFwaGljcyE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBhaW1HcmFwaGljcyE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBjYW5ub25CYXNlR2xvdyE6IFBoYXNlci5HYW1lT2JqZWN0cy5BcmM7XG4gIHByaXZhdGUgY2Fubm9uU3ByaXRlITogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuXG4gIHByaXZhdGUgaG9zdENlbGxzOiBIb3N0Q2VsbFtdID0gW107XG4gIHByaXZhdGUgc2hvdHM6IEFudGlib2R5U2hvdFtdID0gW107XG4gIHByaXZhdGUgdmlydXNlczogVmlydXNFbnRpdHlbXSA9IFtdO1xuICBwcml2YXRlIGJhY3RlcmlhOiBCYWN0ZXJpdW1FbnRpdHlbXSA9IFtdO1xuICBwcml2YXRlIGNsdW1wczogQ2x1bXBFbnRpdHlbXSA9IFtdO1xuICBwcml2YXRlIG1hY3JvcGhhZ2VzOiBNYWNyb3BoYWdlRW50aXR5W10gPSBbXTtcbiAgcHJpdmF0ZSB3YXN0ZXM6IFdhc3RlRW50aXR5W10gPSBbXTtcbiAgcHJpdmF0ZSBzaG9ja3dhdmVzOiBTaG9ja3dhdmVSaW5nW10gPSBbXTtcbiAgcHJpdmF0ZSBwYXJ0aWNsZXM6IFBhcnRpY2xlRG90W10gPSBbXTtcbiAgcHJpdmF0ZSBidWJibGVzOiBBbWJpZW50QnViYmxlW10gPSBbXTtcblxuICBwcml2YXRlIG5leHRFbnRpdHlJZCA9IDE7XG4gIHByaXZhdGUgbmV4dENsdW1wSWQgPSAxO1xuXG4gIC8vIFBsYXllciAmIGNvbWJhdCBzdGF0ZVxuICBwcml2YXRlIGFpbUFuZ2xlID0gLU1hdGguUEkgLyAyO1xuICBwcml2YXRlIGFpbVBvd2VyID0gMS4wO1xuICBwcml2YXRlIGZpcmVDb29sZG93biA9IDA7XG4gIHByaXZhdGUgY2Fubm9uUmVjb2lsID0gMDtcbiAgcHJpdmF0ZSBzaG90c0ZpcmVkQ291bnQgPSAwO1xuICBwcml2YXRlIGlzUG9pbnRlckRvd24gPSBmYWxzZTtcbiAgcHJpdmF0ZSB0b3VjaEFpbUFjdGl2ZSA9IGZhbHNlO1xuXG4gIC8vIFNjb3JlICYgcHJvZ3Jlc3Npb25cbiAgcHJpdmF0ZSBzY29yZSA9IDA7XG4gIHByaXZhdGUgd2F2ZSA9IDE7XG4gIHByaXZhdGUgY29tYm8gPSAxO1xuICBwcml2YXRlIGNvbWJvVGltZXIgPSAwO1xuICBwcml2YXRlIGhvc3RJbnRlZ3JpdHkgPSAxMDA7XG4gIHByaXZhdGUgcmVhZG9ubHkgbWF4SW50ZWdyaXR5ID0gMTAwO1xuICBwcml2YXRlIHNwZWNpYWxBbW1vID0gMTtcbiAgcHJpdmF0ZSByZWFkb25seSBtYXhTcGVjaWFsQW1tbyA9IDM7XG4gIHByaXZhdGUgdmlydXNlc05ldXRyYWxpemVkID0gMDtcbiAgcHJpdmF0ZSBzaG9ja3dhdmVzVHJpZ2dlcmVkID0gMDtcbiAgcHJpdmF0ZSBpc05ld1JlY29yZCA9IGZhbHNlO1xuXG4gIC8vIFdhdmUgc3Bhd25pbmdcbiAgcHJpdmF0ZSBjdXJyZW50V2F2ZURlZiE6IFdhdmVEZWZpbml0aW9uO1xuICBwcml2YXRlIHNwYXduUXVldWU6IFBlbmRpbmdTcGF3bltdID0gW107XG4gIHByaXZhdGUgc3Bhd25UaW1lciA9IDA7XG4gIHByaXZhdGUgd2F2ZUNsZWFyRGVsYXkgPSAwO1xuICBwcml2YXRlIHdhdmVCYW5uZXJUaW1lciA9IDA7XG5cbiAgLy8gS2V5Ym9hcmQgJiBnYW1lcGFkXG4gIHByaXZhdGUgY3Vyc29ycz86IFBoYXNlci5UeXBlcy5JbnB1dC5LZXlib2FyZC5DdXJzb3JLZXlzO1xuICBwcml2YXRlIGtleUE/OiBQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuS2V5O1xuICBwcml2YXRlIGtleUQ/OiBQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuS2V5O1xuICBwcml2YXRlIGtleVc/OiBQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuS2V5O1xuICBwcml2YXRlIGtleVM/OiBQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuS2V5O1xuICBwcml2YXRlIGtleVNwYWNlPzogUGhhc2VyLklucHV0LktleWJvYXJkLktleTtcbiAgcHJpdmF0ZSBrZXlFbnRlcj86IFBoYXNlci5JbnB1dC5LZXlib2FyZC5LZXk7XG4gIHByaXZhdGUga2V5Rj86IFBoYXNlci5JbnB1dC5LZXlib2FyZC5LZXk7XG4gIHByaXZhdGUga2V5RT86IFBoYXNlci5JbnB1dC5LZXlib2FyZC5LZXk7XG4gIHByaXZhdGUga2V5UD86IFBoYXNlci5JbnB1dC5LZXlib2FyZC5LZXk7XG4gIHByaXZhdGUga2V5RXNjPzogUGhhc2VyLklucHV0LktleWJvYXJkLktleTtcbiAgcHJpdmF0ZSBnYW1lcGFkUHJldkZpcmUgPSBmYWxzZTtcbiAgcHJpdmF0ZSBnYW1lcGFkUHJldlNwZWNpYWwgPSBmYWxzZTtcblxuICBwcml2YXRlIG9uUmVzaXplQm91bmQ/OiAoZ2FtZVNpemU6IFBoYXNlci5TdHJ1Y3RzLlNpemUpID0+IHZvaWQ7XG4gIHByaXZhdGUgc2ltVGltZSA9IDA7XG4gIHByaXZhdGUgaXNTY2VuZVJlYWR5ID0gZmFsc2U7XG4gIHByaXZhdGUgcGVuZGluZ1N0YXJ0ID0gZmFsc2U7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgc3VwZXIoeyBrZXk6ICdCYXR0bGVTY2VuZScgfSk7XG4gIH1cblxuICBwdWJsaWMgY29uZmlndXJlKGF1ZGlvOiBHYW1lQXVkaW8sIGJlc3RTY29yZTogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpbyA9IGF1ZGlvO1xuICAgIHRoaXMuYmVzdFNjb3JlID0gYmVzdFNjb3JlO1xuICB9XG5cbiAgcHVibGljIHNldEJlc3RTY29yZShiZXN0U2NvcmU6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMuYmVzdFNjb3JlID0gTWF0aC5tYXgodGhpcy5iZXN0U2NvcmUsIGJlc3RTY29yZSk7XG4gICAgdGhpcy5lbWl0SHVkKCk7XG4gIH1cblxuICBwcmVsb2FkKCk6IHZvaWQge1xuICAgIHRoaXMubG9hZC5pbWFnZSgnYmdfbWljcm8nLCAnYXNzZXRzL2JhY2tncm91bmRzL21pY3JvX2JhdHRsZWZpZWxkLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgncGxhc21hX2Nhbm5vbicsICdhc3NldHMvc3ByaXRlcy9wbGFzbWFfY2Fubm9uLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnYW50aWJvZHlfeScsICdhc3NldHMvc3ByaXRlcy9hbnRpYm9keV95LnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgndmlydXMnLCAnYXNzZXRzL3Nwcml0ZXMvdmlydXMucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdtdXRhbnRfdmlydXMnLCAnYXNzZXRzL3Nwcml0ZXMvbXV0YW50X3ZpcnVzLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnYmFjdGVyaWEnLCAnYXNzZXRzL3Nwcml0ZXMvYmFjdGVyaWEucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdtYWNyb3BoYWdlJywgJ2Fzc2V0cy9zcHJpdGVzL21hY3JvcGhhZ2UucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdob3N0X2NlbGwnLCAnYXNzZXRzL3Nwcml0ZXMvaG9zdF9jZWxsLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnY2VsbHVsYXJfd2FzdGUnLCAnYXNzZXRzL3Nwcml0ZXMvY2VsbHVsYXJfd2FzdGUucG5nJyk7XG4gIH1cblxuICBjcmVhdGUoKTogdm9pZCB7XG4gICAgLy8gUmVzZXQgYWxsIHJ1bnRpbWUgY29sbGVjdGlvbnMgY2xlYW5seSBmb3Igc2luZ2xldG9uIHNjZW5lIHJlc3RhcnRzXG4gICAgdGhpcy5jbGVhckFsbEVudGl0aWVzKCk7XG4gICAgdGhpcy5zY3JlZW4gPSAndGl0bGUnO1xuICAgIHRoaXMuc2ltVGltZSA9IDA7XG4gICAgdGhpcy5uZXh0RW50aXR5SWQgPSAxO1xuICAgIHRoaXMubmV4dENsdW1wSWQgPSAxO1xuICAgIHRoaXMuc2NvcmUgPSAwO1xuICAgIHRoaXMud2F2ZSA9IDE7XG4gICAgdGhpcy5jb21ibyA9IDE7XG4gICAgdGhpcy5jb21ib1RpbWVyID0gMDtcbiAgICB0aGlzLmhvc3RJbnRlZ3JpdHkgPSB0aGlzLm1heEludGVncml0eTtcbiAgICB0aGlzLnNwZWNpYWxBbW1vID0gMTtcbiAgICB0aGlzLnZpcnVzZXNOZXV0cmFsaXplZCA9IDA7XG4gICAgdGhpcy5zaG9ja3dhdmVzVHJpZ2dlcmVkID0gMDtcbiAgICB0aGlzLmlzTmV3UmVjb3JkID0gZmFsc2U7XG4gICAgdGhpcy53YXZlQmFubmVyVGltZXIgPSAwO1xuICAgIHRoaXMuYWltQW5nbGUgPSAtTWF0aC5QSSAvIDI7XG4gICAgdGhpcy5haW1Qb3dlciA9IDEuMDtcbiAgICB0aGlzLmZpcmVDb29sZG93biA9IDA7XG4gICAgdGhpcy5jYW5ub25SZWNvaWwgPSAwO1xuICAgIHRoaXMuc2hvdHNGaXJlZENvdW50ID0gMDtcbiAgICB0aGlzLmlzUG9pbnRlckRvd24gPSBmYWxzZTtcbiAgICB0aGlzLnRvdWNoQWltQWN0aXZlID0gZmFsc2U7XG5cbiAgICBjb25zdCB3ID0gdGhpcy5zY2FsZS53aWR0aDtcbiAgICBjb25zdCBoID0gdGhpcy5zY2FsZS5oZWlnaHQ7XG4gICAgdGhpcy5ib3VuZHMgPSBjb21wdXRlQXJlbmFCb3VuZHModywgaCk7XG4gICAgdGhpcy51bml0U2NhbGUgPSB0aGlzLmNvbXB1dGVVbml0U2NhbGUodywgaCk7XG5cbiAgICAvLyBCYWNrZ3JvdW5kXG4gICAgdGhpcy5iZ0ltYWdlID0gdGhpcy5hZGQuaW1hZ2UodyAqIDAuNSwgaCAqIDAuNSwgJ2JnX21pY3JvJykuc2V0RGVwdGgoMCk7XG5cbiAgICAvLyBHcmFwaGljcyBsYXllcnNcbiAgICB0aGlzLmZ4R3JhcGhpY3MgPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDUpO1xuICAgIHRoaXMuYWltR3JhcGhpY3MgPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDEyKTtcblxuICAgIC8vIEFtYmllbnQgcGxhc21hIGJ1YmJsZXNcbiAgICB0aGlzLmJ1YmJsZXMgPSBbXTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDI2OyBpKyspIHtcbiAgICAgIHRoaXMuYnViYmxlcy5wdXNoKHtcbiAgICAgICAgeDogTWF0aC5yYW5kb20oKSAqIHcsXG4gICAgICAgIHk6IE1hdGgucmFuZG9tKCkgKiBoLFxuICAgICAgICByYWRpdXM6IDMgKyBNYXRoLnJhbmRvbSgpICogOSxcbiAgICAgICAgc3BlZWQ6IDEyICsgTWF0aC5yYW5kb20oKSAqIDI0LFxuICAgICAgICBkcmlmdDogTWF0aC5yYW5kb20oKSAqIE1hdGguUEkgKiAyLFxuICAgICAgICBhbHBoYTogMC4wOCArIE1hdGgucmFuZG9tKCkgKiAwLjE2LFxuICAgICAgfSk7XG4gICAgfVxuXG4gICAgLy8gSG9zdCBjZWxscyBhbG9uZyB0aGUgYm90dG9tIG1lbWJyYW5lXG4gICAgdGhpcy5jcmVhdGVIb3N0Q2VsbHMoKTtcblxuICAgIC8vIFBsYXNtYS1DZWxsIEFydGlsbGVyeSBDYW5ub25cbiAgICB0aGlzLmNhbm5vbkJhc2VHbG93ID0gdGhpcy5hZGRcbiAgICAgIC5jaXJjbGUodGhpcy5ib3VuZHMuY2Fubm9uWCwgdGhpcy5ib3VuZHMuY2Fubm9uWSwgNDQgKiB0aGlzLnVuaXRTY2FsZSwgMHgyMmY1ZmYsIDAuMjIpXG4gICAgICAuc2V0RGVwdGgoMTMpO1xuXG4gICAgdGhpcy5jYW5ub25TcHJpdGUgPSB0aGlzLmFkZFxuICAgICAgLmltYWdlKHRoaXMuYm91bmRzLmNhbm5vblgsIHRoaXMuYm91bmRzLmNhbm5vblksICdwbGFzbWFfY2Fubm9uJylcbiAgICAgIC5zZXRPcmlnaW4oMC41LCAwLjcyKVxuICAgICAgLnNldERlcHRoKDE1KTtcblxuICAgIC8vIEZyaWVuZGx5IE1hY3JvcGhhZ2VzXG4gICAgdGhpcy5jcmVhdGVNYWNyb3BoYWdlcygpO1xuXG4gICAgLy8gQXBwbHkgaW5pdGlhbCByZXNwb25zaXZlIGxheW91dFxuICAgIHRoaXMuaGFuZGxlUmVzaXplKHcsIGgpO1xuXG4gICAgdGhpcy5vblJlc2l6ZUJvdW5kID0gKGdhbWVTaXplOiBQaGFzZXIuU3RydWN0cy5TaXplKSA9PiB7XG4gICAgICB0aGlzLmhhbmRsZVJlc2l6ZShnYW1lU2l6ZS53aWR0aCwgZ2FtZVNpemUuaGVpZ2h0KTtcbiAgICB9O1xuICAgIHRoaXMuc2NhbGUub24oJ3Jlc2l6ZScsIHRoaXMub25SZXNpemVCb3VuZCk7XG5cbiAgICB0aGlzLmV2ZW50cy5vbmNlKCdzaHV0ZG93bicsICgpID0+IHtcbiAgICAgIHRoaXMuaXNTY2VuZVJlYWR5ID0gZmFsc2U7XG4gICAgICBpZiAodGhpcy5vblJlc2l6ZUJvdW5kKSB7XG4gICAgICAgIHRoaXMuc2NhbGUub2ZmKCdyZXNpemUnLCB0aGlzLm9uUmVzaXplQm91bmQpO1xuICAgICAgfVxuICAgICAgdGhpcy5jbGVhckFsbEVudGl0aWVzKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLnNldHVwSW5wdXRzKCk7XG4gICAgdGhpcy5pc1NjZW5lUmVhZHkgPSB0cnVlO1xuICAgIHRoaXMuZW1pdEh1ZCgpO1xuICAgIHRoaXMuYnVzLmVtaXQoJ3JlYWR5Jyk7XG5cbiAgICBpZiAodGhpcy5wZW5kaW5nU3RhcnQpIHtcbiAgICAgIHRoaXMucGVuZGluZ1N0YXJ0ID0gZmFsc2U7XG4gICAgICB0aGlzLnN0YXJ0TmV3R2FtZSgpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgY29tcHV0ZVVuaXRTY2FsZSh3OiBudW1iZXIsIGg6IG51bWJlcik6IG51bWJlciB7XG4gICAgcmV0dXJuIFBoYXNlci5NYXRoLkNsYW1wKE1hdGgubWluKHcgLyAxMjgwLCBoIC8gNzIwKSwgMC41OCwgMS4xNSk7XG4gIH1cblxuICBwcml2YXRlIGhhbmRsZVJlc2l6ZSh3OiBudW1iZXIsIGg6IG51bWJlcik6IHZvaWQge1xuICAgIGlmICghdGhpcy5iZ0ltYWdlIHx8ICF0aGlzLmNhbm5vblNwcml0ZSkgcmV0dXJuO1xuXG4gICAgdGhpcy5ib3VuZHMgPSBjb21wdXRlQXJlbmFCb3VuZHModywgaCk7XG4gICAgdGhpcy51bml0U2NhbGUgPSB0aGlzLmNvbXB1dGVVbml0U2NhbGUodywgaCk7XG5cbiAgICAvLyBDb3ZlciBiYWNrZ3JvdW5kIGNsZWFubHlcbiAgICB0aGlzLmJnSW1hZ2Uuc2V0UG9zaXRpb24odyAqIDAuNSwgaCAqIDAuNSk7XG4gICAgY29uc3Qgc2NhbGVYID0gdyAvIHRoaXMuYmdJbWFnZS53aWR0aDtcbiAgICBjb25zdCBzY2FsZVkgPSBoIC8gdGhpcy5iZ0ltYWdlLmhlaWdodDtcbiAgICB0aGlzLmJnSW1hZ2Uuc2V0U2NhbGUoTWF0aC5tYXgoc2NhbGVYLCBzY2FsZVkpKTtcblxuICAgIC8vIFBvc2l0aW9uIGNhbm5vblxuICAgIHRoaXMuY2Fubm9uU3ByaXRlLnNldFBvc2l0aW9uKHRoaXMuYm91bmRzLmNhbm5vblgsIHRoaXMuYm91bmRzLmNhbm5vblkpO1xuICAgIHRoaXMuY2Fubm9uU3ByaXRlLnNldFNjYWxlKDAuMzYgKiB0aGlzLnVuaXRTY2FsZSk7XG4gICAgdGhpcy5jYW5ub25CYXNlR2xvdy5zZXRQb3NpdGlvbih0aGlzLmJvdW5kcy5jYW5ub25YLCB0aGlzLmJvdW5kcy5jYW5ub25ZKTtcbiAgICB0aGlzLmNhbm5vbkJhc2VHbG93LnNldFJhZGl1cyg0NCAqIHRoaXMudW5pdFNjYWxlKTtcblxuICAgIC8vIFJlcG9zaXRpb24gaG9zdCBjZWxscyBhbG9uZyBib3R0b20gbWVtYnJhbmUgZmxhbmtpbmcgY2Fubm9uXG4gICAgY29uc3Qgb2Zmc2V0cyA9IFstMC4zNiwgLTAuMjAsIDAuMjAsIDAuMzZdO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgdGhpcy5ob3N0Q2VsbHMubGVuZ3RoOyBpKyspIHtcbiAgICAgIGNvbnN0IGhjID0gdGhpcy5ob3N0Q2VsbHNbaV07XG4gICAgICBjb25zdCBmcmFjID0gb2Zmc2V0c1tpXSA/PyAwO1xuICAgICAgaGMueCA9IHRoaXMuYm91bmRzLmNhbm5vblggKyBmcmFjICogdGhpcy5ib3VuZHMud2lkdGg7XG4gICAgICBoYy5iYXNlWSA9IHRoaXMuYm91bmRzLmJvdHRvbSAtIDE4ICogdGhpcy51bml0U2NhbGUgLSBNYXRoLmFicyhmcmFjKSAqIDMwICogdGhpcy51bml0U2NhbGU7XG4gICAgICBoYy55ID0gaGMuYmFzZVk7XG4gICAgICBoYy5zcHJpdGUuc2V0UG9zaXRpb24oaGMueCwgaGMueSk7XG4gICAgICBoYy5zcHJpdGUuc2V0U2NhbGUoMC4yNyAqIHRoaXMudW5pdFNjYWxlKTtcbiAgICB9XG5cbiAgICAvLyBVcGRhdGUgTWFjcm9waGFnZSBwYXRyb2wgaG9tZXNcbiAgICBpZiAodGhpcy5tYWNyb3BoYWdlcy5sZW5ndGggPj0gMikge1xuICAgICAgdGhpcy5tYWNyb3BoYWdlc1swXS5ob21lWCA9IHRoaXMuYm91bmRzLmxlZnQgKyA2NCAqIHRoaXMudW5pdFNjYWxlO1xuICAgICAgdGhpcy5tYWNyb3BoYWdlc1swXS5ob21lWSA9IHRoaXMuYm91bmRzLnRvcCArIHRoaXMuYm91bmRzLmhlaWdodCAqIDAuMzQ7XG4gICAgICB0aGlzLm1hY3JvcGhhZ2VzWzFdLmhvbWVYID0gdGhpcy5ib3VuZHMucmlnaHQgLSA2NCAqIHRoaXMudW5pdFNjYWxlO1xuICAgICAgdGhpcy5tYWNyb3BoYWdlc1sxXS5ob21lWSA9IHRoaXMuYm91bmRzLnRvcCArIHRoaXMuYm91bmRzLmhlaWdodCAqIDAuMzQ7XG4gICAgICBmb3IgKGNvbnN0IG0gb2YgdGhpcy5tYWNyb3BoYWdlcykge1xuICAgICAgICBtLnNwcml0ZS5zZXRTY2FsZSgwLjMxICogdGhpcy51bml0U2NhbGUpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgY3JlYXRlSG9zdENlbGxzKCk6IHZvaWQge1xuICAgIHRoaXMuaG9zdENlbGxzID0gW107XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCA0OyBpKyspIHtcbiAgICAgIGNvbnN0IHNwcml0ZSA9IHRoaXMuYWRkLmltYWdlKDAsIDAsICdob3N0X2NlbGwnKS5zZXREZXB0aCg4KTtcbiAgICAgIHRoaXMuaG9zdENlbGxzLnB1c2goe1xuICAgICAgICBzcHJpdGUsXG4gICAgICAgIHg6IDAsXG4gICAgICAgIHk6IDAsXG4gICAgICAgIGJhc2VZOiAwLFxuICAgICAgICBwaGFzZTogaSAqIDEuNCxcbiAgICAgICAgZGFtYWdlRmxhc2g6IDAsXG4gICAgICB9KTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGNyZWF0ZU1hY3JvcGhhZ2VzKCk6IHZvaWQge1xuICAgIHRoaXMubWFjcm9waGFnZXMgPSBbXTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDI7IGkrKykge1xuICAgICAgY29uc3QgaG9tZVggPSBpID09PSAwID8gdGhpcy5ib3VuZHMubGVmdCArIDY0IDogdGhpcy5ib3VuZHMucmlnaHQgLSA2NDtcbiAgICAgIGNvbnN0IGhvbWVZID0gdGhpcy5ib3VuZHMudG9wICsgdGhpcy5ib3VuZHMuaGVpZ2h0ICogMC4zNDtcbiAgICAgIGNvbnN0IHNwcml0ZSA9IHRoaXMuYWRkLmltYWdlKGhvbWVYLCBob21lWSwgJ21hY3JvcGhhZ2UnKS5zZXREZXB0aCgxMSk7XG4gICAgICB0aGlzLm1hY3JvcGhhZ2VzLnB1c2goe1xuICAgICAgICBpZDogdGhpcy5uZXh0RW50aXR5SWQrKyxcbiAgICAgICAgc3ByaXRlLFxuICAgICAgICB4OiBob21lWCxcbiAgICAgICAgeTogaG9tZVksXG4gICAgICAgIHZ4OiAwLFxuICAgICAgICB2eTogMCxcbiAgICAgICAgaG9tZVgsXG4gICAgICAgIGhvbWVZLFxuICAgICAgICBwYXRyb2xQaGFzZTogaSAqIE1hdGguUEksXG4gICAgICAgIHRhcmdldENsdW1wSWQ6IG51bGwsXG4gICAgICAgIGVhdFB1bHNlOiAwLFxuICAgICAgfSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBzZXR1cElucHV0cygpOiB2b2lkIHtcbiAgICB0aGlzLmlucHV0Lm1vdXNlPy5kaXNhYmxlQ29udGV4dE1lbnUoKTtcblxuICAgIHRoaXMuaW5wdXQub24oJ3BvaW50ZXJtb3ZlJywgKHBvaW50ZXI6IFBoYXNlci5JbnB1dC5Qb2ludGVyKSA9PiB7XG4gICAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuICAgICAgdGhpcy51cGRhdGVBaW1Gcm9tUG9pbnQocG9pbnRlci54LCBwb2ludGVyLnkpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5pbnB1dC5vbigncG9pbnRlcmRvd24nLCAocG9pbnRlcjogUGhhc2VyLklucHV0LlBvaW50ZXIpID0+IHtcbiAgICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG4gICAgICB0aGlzLnVwZGF0ZUFpbUZyb21Qb2ludChwb2ludGVyLngsIHBvaW50ZXIueSk7XG4gICAgICB0aGlzLmlzUG9pbnRlckRvd24gPSB0cnVlO1xuXG4gICAgICBpZiAocG9pbnRlci5yaWdodEJ1dHRvbkRvd24oKSkge1xuICAgICAgICB0aGlzLmZpcmVTcGVjaWFsKCk7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cblxuICAgICAgaWYgKHBvaW50ZXIud2FzVG91Y2gpIHtcbiAgICAgICAgdGhpcy50b3VjaEFpbUFjdGl2ZSA9IHRydWU7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLmZpcmVTdGFuZGFyZCgpO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgdGhpcy5pbnB1dC5vbigncG9pbnRlcnVwJywgKHBvaW50ZXI6IFBoYXNlci5JbnB1dC5Qb2ludGVyKSA9PiB7XG4gICAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuICAgICAgaWYgKHRoaXMudG91Y2hBaW1BY3RpdmUgJiYgcG9pbnRlci53YXNUb3VjaCkge1xuICAgICAgICB0aGlzLnVwZGF0ZUFpbUZyb21Qb2ludChwb2ludGVyLngsIHBvaW50ZXIueSk7XG4gICAgICAgIHRoaXMuZmlyZVN0YW5kYXJkKCk7XG4gICAgICB9XG4gICAgICB0aGlzLmlzUG9pbnRlckRvd24gPSBmYWxzZTtcbiAgICAgIHRoaXMudG91Y2hBaW1BY3RpdmUgPSBmYWxzZTtcbiAgICB9KTtcblxuICAgIGlmICh0aGlzLmlucHV0LmtleWJvYXJkKSB7XG4gICAgICB0aGlzLmN1cnNvcnMgPSB0aGlzLmlucHV0LmtleWJvYXJkLmNyZWF0ZUN1cnNvcktleXMoKTtcbiAgICAgIHRoaXMua2V5QSA9IHRoaXMuaW5wdXQua2V5Ym9hcmQuYWRkS2V5KFBoYXNlci5JbnB1dC5LZXlib2FyZC5LZXlDb2Rlcy5BKTtcbiAgICAgIHRoaXMua2V5RCA9IHRoaXMuaW5wdXQua2V5Ym9hcmQuYWRkS2V5KFBoYXNlci5JbnB1dC5LZXlib2FyZC5LZXlDb2Rlcy5EKTtcbiAgICAgIHRoaXMua2V5VyA9IHRoaXMuaW5wdXQua2V5Ym9hcmQuYWRkS2V5KFBoYXNlci5JbnB1dC5LZXlib2FyZC5LZXlDb2Rlcy5XKTtcbiAgICAgIHRoaXMua2V5UyA9IHRoaXMuaW5wdXQua2V5Ym9hcmQuYWRkS2V5KFBoYXNlci5JbnB1dC5LZXlib2FyZC5LZXlDb2Rlcy5TKTtcbiAgICAgIHRoaXMua2V5U3BhY2UgPSB0aGlzLmlucHV0LmtleWJvYXJkLmFkZEtleShQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuS2V5Q29kZXMuU1BBQ0UpO1xuICAgICAgdGhpcy5rZXlFbnRlciA9IHRoaXMuaW5wdXQua2V5Ym9hcmQuYWRkS2V5KFBoYXNlci5JbnB1dC5LZXlib2FyZC5LZXlDb2Rlcy5FTlRFUik7XG4gICAgICB0aGlzLmtleUYgPSB0aGlzLmlucHV0LmtleWJvYXJkLmFkZEtleShQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuS2V5Q29kZXMuRik7XG4gICAgICB0aGlzLmtleUUgPSB0aGlzLmlucHV0LmtleWJvYXJkLmFkZEtleShQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuS2V5Q29kZXMuRSk7XG4gICAgICB0aGlzLmtleVAgPSB0aGlzLmlucHV0LmtleWJvYXJkLmFkZEtleShQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuS2V5Q29kZXMuUCk7XG4gICAgICB0aGlzLmtleUVzYyA9IHRoaXMuaW5wdXQua2V5Ym9hcmQuYWRkS2V5KFBoYXNlci5JbnB1dC5LZXlib2FyZC5LZXlDb2Rlcy5FU0MpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlQWltRnJvbVBvaW50KHB4OiBudW1iZXIsIHB5OiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBkeCA9IHB4IC0gdGhpcy5ib3VuZHMuY2Fubm9uWDtcbiAgICBjb25zdCBkeSA9IHB5IC0gdGhpcy5ib3VuZHMuY2Fubm9uWTtcbiAgICBjb25zdCByYXdBbmdsZSA9IE1hdGguYXRhbjIoZHksIGR4KTtcbiAgICB0aGlzLmFpbUFuZ2xlID0gY2xhbXBBaW1BbmdsZShyYXdBbmdsZSk7XG4gICAgY29uc3QgZGlzdCA9IE1hdGguaHlwb3QoZHgsIGR5KTtcbiAgICBjb25zdCBtYXhEaXN0ID0gTWF0aC5tYXgoMjYwLCB0aGlzLmJvdW5kcy5oZWlnaHQgKiAwLjcyKTtcbiAgICB0aGlzLmFpbVBvd2VyID0gUGhhc2VyLk1hdGguQ2xhbXAoMC42MiArIChkaXN0IC8gbWF4RGlzdCkgKiAwLjUyLCAwLjY1LCAxLjE1KTtcbiAgfVxuXG4gIC8vIC0tLSBQdWJsaWMgQ29udHJvbHMgLS0tXG5cbiAgcHVibGljIHN0YXJ0TmV3R2FtZSgpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMuaXNTY2VuZVJlYWR5IHx8ICF0aGlzLmJvdW5kcykge1xuICAgICAgdGhpcy5wZW5kaW5nU3RhcnQgPSB0cnVlO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICB0aGlzLmF1ZGlvPy51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgIHRoaXMuYXVkaW8/LnBsYXlVaUNsaWNrKCk7XG5cbiAgICB0aGlzLmNsZWFyQ29tYmF0RW50aXRpZXMoKTtcbiAgICB0aGlzLnNjcmVlbiA9ICdwbGF5aW5nJztcbiAgICB0aGlzLnNjb3JlID0gMDtcbiAgICB0aGlzLndhdmUgPSAxO1xuICAgIHRoaXMuY29tYm8gPSAxO1xuICAgIHRoaXMuY29tYm9UaW1lciA9IDA7XG4gICAgdGhpcy5ob3N0SW50ZWdyaXR5ID0gdGhpcy5tYXhJbnRlZ3JpdHk7XG4gICAgdGhpcy5zcGVjaWFsQW1tbyA9IDE7XG4gICAgdGhpcy52aXJ1c2VzTmV1dHJhbGl6ZWQgPSAwO1xuICAgIHRoaXMuc2hvY2t3YXZlc1RyaWdnZXJlZCA9IDA7XG4gICAgdGhpcy5pc05ld1JlY29yZCA9IGZhbHNlO1xuICAgIHRoaXMuc2hvdHNGaXJlZENvdW50ID0gMDtcbiAgICB0aGlzLmFpbUFuZ2xlID0gLU1hdGguUEkgLyAyO1xuICAgIHRoaXMuYWltUG93ZXIgPSAxLjA7XG4gICAgdGhpcy5maXJlQ29vbGRvd24gPSAwO1xuICAgIHRoaXMud2F2ZUNsZWFyRGVsYXkgPSAwO1xuXG4gICAgZm9yIChjb25zdCBtIG9mIHRoaXMubWFjcm9waGFnZXMpIHtcbiAgICAgIG0udGFyZ2V0Q2x1bXBJZCA9IG51bGw7XG4gICAgICBtLnggPSBtLmhvbWVYO1xuICAgICAgbS55ID0gbS5ob21lWTtcbiAgICAgIG0uc3ByaXRlLnNldFBvc2l0aW9uKG0ueCwgbS55KTtcbiAgICB9XG5cbiAgICB0aGlzLnN0YXJ0V2F2ZSgxKTtcbiAgICB0aGlzLmVtaXRIdWQoKTtcbiAgfVxuXG4gIHB1YmxpYyBwYXVzZUdhbWUoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcbiAgICB0aGlzLmF1ZGlvPy5wbGF5VWlDbGljaygpO1xuICAgIHRoaXMuc2NyZWVuID0gJ3BhdXNlZCc7XG4gICAgdGhpcy5lbWl0SHVkKCk7XG4gIH1cblxuICBwdWJsaWMgcmVzdW1lR2FtZSgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwYXVzZWQnKSByZXR1cm47XG4gICAgdGhpcy5hdWRpbz8ucGxheVVpQ2xpY2soKTtcbiAgICB0aGlzLnNjcmVlbiA9ICdwbGF5aW5nJztcbiAgICB0aGlzLmVtaXRIdWQoKTtcbiAgfVxuXG4gIHB1YmxpYyBmaXJlU3RhbmRhcmQoYW5nbGVPdmVycmlkZT86IG51bWJlciwgcG93ZXJPdmVycmlkZT86IG51bWJlcik6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG4gICAgaWYgKHRoaXMuZmlyZUNvb2xkb3duID4gMCkgcmV0dXJuO1xuXG4gICAgY29uc3QgYW5nbGUgPSBhbmdsZU92ZXJyaWRlICE9PSB1bmRlZmluZWQgPyBjbGFtcEFpbUFuZ2xlKGFuZ2xlT3ZlcnJpZGUpIDogdGhpcy5haW1BbmdsZTtcbiAgICBjb25zdCBwb3dlciA9IHBvd2VyT3ZlcnJpZGUgIT09IHVuZGVmaW5lZCA/IFBoYXNlci5NYXRoLkNsYW1wKHBvd2VyT3ZlcnJpZGUsIDAuNjUsIDEuMTUpIDogdGhpcy5haW1Qb3dlcjtcblxuICAgIHRoaXMuYWltQW5nbGUgPSBhbmdsZTtcbiAgICB0aGlzLmZpcmVDb29sZG93biA9IDAuMjQ7XG4gICAgdGhpcy5jYW5ub25SZWNvaWwgPSAxLjA7XG4gICAgdGhpcy5zaG90c0ZpcmVkQ291bnQrKztcbiAgICBpZiAodGhpcy5zaG90c0ZpcmVkQ291bnQgPT09IDQpIHtcbiAgICAgIHRoaXMuYnVzLmVtaXQoJ2ZhZGVIaW50Jyk7XG4gICAgfVxuXG4gICAgY29uc3QgYmFycmVsTGVuID0gNDYgKiB0aGlzLnVuaXRTY2FsZTtcbiAgICBjb25zdCBtdXp6bGVYID0gdGhpcy5ib3VuZHMuY2Fubm9uWCArIE1hdGguY29zKGFuZ2xlKSAqIGJhcnJlbExlbjtcbiAgICBjb25zdCBtdXp6bGVZID0gdGhpcy5ib3VuZHMuY2Fubm9uWSArIE1hdGguc2luKGFuZ2xlKSAqIGJhcnJlbExlbjtcbiAgICBjb25zdCBzcGVlZCA9IFNUQU5EQVJEX0xBVU5DSF9TUEVFRCAqIHBvd2VyICogTWF0aC5tYXgoMC44MiwgdGhpcy51bml0U2NhbGUpO1xuXG4gICAgLy8gTGF1bmNoIGEgdGlnaHQgMy1hbnRpYm9keSB2b2xsZXlcbiAgICBjb25zdCBzcHJlYWRzID0gWy0wLjA1NSwgMCwgMC4wNTVdO1xuICAgIGZvciAoY29uc3QgZGVsdGEgb2Ygc3ByZWFkcykge1xuICAgICAgdGhpcy5zcGF3bkFudGlib2R5KG11enpsZVgsIG11enpsZVksIGFuZ2xlICsgZGVsdGEsIHNwZWVkLCBmYWxzZSk7XG4gICAgfVxuXG4gICAgdGhpcy5zcGF3blBhcnRpY2xlcyhtdXp6bGVYLCBtdXp6bGVZLCAweDIyZjVmZiwgNiwgMTMwKTtcbiAgICB0aGlzLmF1ZGlvPy5wbGF5TGF1bmNoKCk7XG4gICAgdHJ5IHtcbiAgICAgIG5hdmlnYXRvci52aWJyYXRlPy4oMTApO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gaWdub3JlIG9uIHVuc3VwcG9ydGVkIGRldmljZXNcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgZmlyZVNwZWNpYWwoYW5nbGVPdmVycmlkZT86IG51bWJlcik6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG4gICAgaWYgKHRoaXMuc3BlY2lhbEFtbW8gPD0gMCkgcmV0dXJuO1xuXG4gICAgY29uc3QgYW5nbGUgPSBhbmdsZU92ZXJyaWRlICE9PSB1bmRlZmluZWQgPyBjbGFtcEFpbUFuZ2xlKGFuZ2xlT3ZlcnJpZGUpIDogdGhpcy5haW1BbmdsZTtcbiAgICB0aGlzLmFpbUFuZ2xlID0gYW5nbGU7XG4gICAgdGhpcy5zcGVjaWFsQW1tby0tO1xuICAgIHRoaXMuZmlyZUNvb2xkb3duID0gMC4zNTtcbiAgICB0aGlzLmNhbm5vblJlY29pbCA9IDEuNDtcblxuICAgIGNvbnN0IGJhcnJlbExlbiA9IDQ2ICogdGhpcy51bml0U2NhbGU7XG4gICAgY29uc3QgbXV6emxlWCA9IHRoaXMuYm91bmRzLmNhbm5vblggKyBNYXRoLmNvcyhhbmdsZSkgKiBiYXJyZWxMZW47XG4gICAgY29uc3QgbXV6emxlWSA9IHRoaXMuYm91bmRzLmNhbm5vblkgKyBNYXRoLnNpbihhbmdsZSkgKiBiYXJyZWxMZW47XG4gICAgY29uc3Qgc3BlZWQgPSBTUEVDSUFMX0xBVU5DSF9TUEVFRCAqIE1hdGgubWF4KDAuODUsIHRoaXMudW5pdFNjYWxlKTtcblxuICAgIC8vIE1hc3NpdmUgMTItYW50aWJvZHkgUGxhc21hIFdhdmUgZmFuIHRoYXQgcGllcmNlcyB3YXN0ZSAmIHNoYXR0ZXJzIG11dGF0ZWQgYXJtb3JcbiAgICBjb25zdCBjb3VudCA9IDEyO1xuICAgIGNvbnN0IGZhbkhhbGYgPSAwLjU2O1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgY291bnQ7IGkrKykge1xuICAgICAgY29uc3QgdCA9IGkgLyAoY291bnQgLSAxKTtcbiAgICAgIGNvbnN0IGEgPSBhbmdsZSAtIGZhbkhhbGYgKyB0ICogZmFuSGFsZiAqIDI7XG4gICAgICB0aGlzLnNwYXduQW50aWJvZHkobXV6emxlWCwgbXV6emxlWSwgYSwgc3BlZWQgKiAoMC45NCArIChpICUgMikgKiAwLjA4KSwgdHJ1ZSk7XG4gICAgfVxuXG4gICAgdGhpcy5zaG9ja3dhdmVzLnB1c2goe1xuICAgICAgeDogbXV6emxlWCxcbiAgICAgIHk6IG11enpsZVksXG4gICAgICByYWRpdXM6IDE0LFxuICAgICAgbWF4UmFkaXVzOiAxMTUgKiB0aGlzLnVuaXRTY2FsZSxcbiAgICAgIGFscGhhOiAwLjksXG4gICAgICBjb2xvcjogMHhmZWYwOGEsXG4gICAgfSk7XG4gICAgdGhpcy5zcGF3blBhcnRpY2xlcyhtdXp6bGVYLCBtdXp6bGVZLCAweGZlZjA4YSwgMTgsIDI0MCk7XG4gICAgdGhpcy5jYW1lcmFzLm1haW4uc2hha2UoMTQwLCAwLjAwNik7XG4gICAgdGhpcy5hdWRpbz8ucGxheVNwZWNpYWwoKTtcbiAgICB0cnkge1xuICAgICAgbmF2aWdhdG9yLnZpYnJhdGU/LigyNSk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBpZ25vcmVcbiAgICB9XG4gICAgdGhpcy5lbWl0SHVkKCk7XG4gIH1cblxuICBwcml2YXRlIHNwYXduQW50aWJvZHkoeDogbnVtYmVyLCB5OiBudW1iZXIsIGFuZ2xlOiBudW1iZXIsIHNwZWVkOiBudW1iZXIsIGlzU3BlY2lhbDogYm9vbGVhbik6IHZvaWQge1xuICAgIGNvbnN0IHNwcml0ZSA9IHRoaXMuYWRkLmltYWdlKHgsIHksICdhbnRpYm9keV95Jykuc2V0RGVwdGgoMTQpO1xuICAgIGNvbnN0IHNjYWxlID0gKGlzU3BlY2lhbCA/IDAuMTQ1IDogMC4xMTUpICogdGhpcy51bml0U2NhbGU7XG4gICAgc3ByaXRlLnNldFNjYWxlKHNjYWxlKTtcbiAgICBzcHJpdGUuc2V0Um90YXRpb24oYW5nbGUgKyBNYXRoLlBJIC8gMik7XG5cbiAgICB0aGlzLnNob3RzLnB1c2goe1xuICAgICAgc3ByaXRlLFxuICAgICAgeCxcbiAgICAgIHksXG4gICAgICB2eDogTWF0aC5jb3MoYW5nbGUpICogc3BlZWQsXG4gICAgICB2eTogTWF0aC5zaW4oYW5nbGUpICogc3BlZWQsXG4gICAgICBpc1NwZWNpYWwsXG4gICAgICBib3VuY2VzOiAwLFxuICAgICAgbGlmZTogaXNTcGVjaWFsID8gMy4yIDogMi44LFxuICAgICAgdHJhaWw6IFt7IHgsIHkgfV0sXG4gICAgICBoaXRJZHM6IG5ldyBTZXQ8bnVtYmVyPigpLFxuICAgIH0pO1xuICB9XG5cbiAgLy8gLS0tIFdhdmUgU2V0dXAgJiBTcGF3bmluZyAtLS1cblxuICBwcml2YXRlIHN0YXJ0V2F2ZSh3YXZlTnVtOiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLndhdmUgPSB3YXZlTnVtO1xuICAgIHRoaXMuY3VycmVudFdhdmVEZWYgPSBnZXRXYXZlRGVmaW5pdGlvbih3YXZlTnVtKTtcbiAgICB0aGlzLnNwYXduUXVldWUgPSBbXTtcbiAgICB0aGlzLnNwYXduVGltZXIgPSAwLjQ1O1xuICAgIHRoaXMud2F2ZUNsZWFyRGVsYXkgPSAwO1xuXG4gICAgLy8gQnVpbGQgaW50ZXJsZWF2ZWQgc3Bhd24gcXVldWUgZm9yIGxpdmVseSB2YXJpZXR5XG4gICAgY29uc3QgdG90YWxWID0gdGhpcy5jdXJyZW50V2F2ZURlZi52aXJ1c2VzO1xuICAgIGNvbnN0IHRvdGFsTSA9IHRoaXMuY3VycmVudFdhdmVEZWYubXV0YW50VmlydXNlcztcbiAgICBjb25zdCB0b3RhbEIgPSB0aGlzLmN1cnJlbnRXYXZlRGVmLmJhY3RlcmlhO1xuXG4gICAgLy8gU3RhcnQgZWFjaCB3YXZlIHdpdGggMiBiYWN0ZXJpYSArIDEgdmlydXMgaW1tZWRpYXRlbHkgc28gdGhlIGJhdHRsZWZpZWxkIGlzIGFjdGl2ZSByaWdodCBhd2F5XG4gICAgbGV0IHZMZWZ0ID0gdG90YWxWO1xuICAgIGxldCBtTGVmdCA9IHRvdGFsTTtcbiAgICBsZXQgYkxlZnQgPSB0b3RhbEI7XG5cbiAgICB3aGlsZSAodkxlZnQgPiAwIHx8IG1MZWZ0ID4gMCB8fCBiTGVmdCA+IDApIHtcbiAgICAgIGlmIChiTGVmdCA+IDApIHtcbiAgICAgICAgdGhpcy5zcGF3blF1ZXVlLnB1c2goeyBraW5kOiAnYmFjdGVyaWEnIH0pO1xuICAgICAgICBiTGVmdC0tO1xuICAgICAgfVxuICAgICAgaWYgKHZMZWZ0ID4gMCkge1xuICAgICAgICB0aGlzLnNwYXduUXVldWUucHVzaCh7IGtpbmQ6ICd2aXJ1cycgfSk7XG4gICAgICAgIHZMZWZ0LS07XG4gICAgICB9XG4gICAgICBpZiAobUxlZnQgPiAwKSB7XG4gICAgICAgIHRoaXMuc3Bhd25RdWV1ZS5wdXNoKHsga2luZDogJ211dGFudCcgfSk7XG4gICAgICAgIG1MZWZ0LS07XG4gICAgICB9XG4gICAgICBpZiAoYkxlZnQgPiAwKSB7XG4gICAgICAgIHRoaXMuc3Bhd25RdWV1ZS5wdXNoKHsga2luZDogJ2JhY3RlcmlhJyB9KTtcbiAgICAgICAgYkxlZnQtLTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBTcGF3biBpbml0aWFsIDMgYmFjdGVyaWEgKyAxIHZpcnVzIGltbWVkaWF0ZWx5IHNvIHRoZSBzY3JlZW4gaXMgcG9wdWxhdGVkIG9uIGZyYW1lIDEgb2YgZ2FtZXBsYXlcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDQgJiYgdGhpcy5zcGF3blF1ZXVlLmxlbmd0aCA+IDA7IGkrKykge1xuICAgICAgY29uc3QgbmV4dCA9IHRoaXMuc3Bhd25RdWV1ZS5zaGlmdCgpITtcbiAgICAgIHRoaXMuc3Bhd25UYXJnZXQobmV4dC5raW5kLCB0cnVlKTtcbiAgICB9XG5cbiAgICAvLyBTZXR1cCBmbG9hdGluZyBjZWxsdWxhciB3YXN0ZSBvYnN0YWNsZXMgZm9yIHRoaXMgd2F2ZVxuICAgIHRoaXMuc2V0dXBXYXN0ZU9ic3RhY2xlcyh0aGlzLmN1cnJlbnRXYXZlRGVmLndhc3RlQ291bnQpO1xuXG4gICAgdGhpcy53YXZlQmFubmVyVGltZXIgPSAyLjA7XG4gICAgdGhpcy5idXMuZW1pdCgnd2F2ZUJhbm5lcicsIHRoaXMuY3VycmVudFdhdmVEZWYudGl0bGUsIHRoaXMuY3VycmVudFdhdmVEZWYuc3VidGl0bGUpO1xuICAgIHRoaXMuZW1pdEh1ZCgpO1xuICB9XG5cbiAgcHJpdmF0ZSBzZXR1cFdhc3RlT2JzdGFjbGVzKGNvdW50OiBudW1iZXIpOiB2b2lkIHtcbiAgICBmb3IgKGNvbnN0IHcgb2YgdGhpcy53YXN0ZXMpIHtcbiAgICAgIHcuc3ByaXRlLmRlc3Ryb3koKTtcbiAgICB9XG4gICAgdGhpcy53YXN0ZXMgPSBbXTtcblxuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgY291bnQ7IGkrKykge1xuICAgICAgY29uc3QgZnJhYyA9IChpICsgMSkgLyAoY291bnQgKyAxKTtcbiAgICAgIGNvbnN0IHggPSB0aGlzLmJvdW5kcy5sZWZ0ICsgdGhpcy5ib3VuZHMud2lkdGggKiBmcmFjO1xuICAgICAgY29uc3QgeSA9IHRoaXMuYm91bmRzLnRvcCArIHRoaXMuYm91bmRzLmhlaWdodCAqICgwLjQ0ICsgKGkgJSAyKSAqIDAuMTQpO1xuICAgICAgY29uc3Qgc3ByaXRlID0gdGhpcy5hZGQuaW1hZ2UoeCwgeSwgJ2NlbGx1bGFyX3dhc3RlJykuc2V0RGVwdGgoNyk7XG4gICAgICBjb25zdCByYWRpdXMgPSAzMiAqIHRoaXMudW5pdFNjYWxlO1xuICAgICAgc3ByaXRlLnNldFNjYWxlKChyYWRpdXMgKiAyLjE1KSAvIDI1Nik7XG5cbiAgICAgIGNvbnN0IGRpciA9IGkgJSAyID09PSAwID8gMSA6IC0xO1xuICAgICAgdGhpcy53YXN0ZXMucHVzaCh7XG4gICAgICAgIHNwcml0ZSxcbiAgICAgICAgeCxcbiAgICAgICAgeSxcbiAgICAgICAgdng6IGRpciAqICgyNCArIGkgKiA3KSAqIHRoaXMudW5pdFNjYWxlLFxuICAgICAgICB2eTogTWF0aC5zaW4oaSAqIDIuMSkgKiA4ICogdGhpcy51bml0U2NhbGUsXG4gICAgICAgIHJhZGl1cyxcbiAgICAgICAgcm90U3BlZWQ6IGRpciAqICgwLjI4ICsgaSAqIDAuMDgpLFxuICAgICAgfSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBzcGF3blRhcmdldChraW5kOiAndmlydXMnIHwgJ211dGFudCcgfCAnYmFjdGVyaWEnLCBpbml0aWFsID0gZmFsc2UpOiB2b2lkIHtcbiAgICBjb25zdCBwYWRYID0gNTYgKiB0aGlzLnVuaXRTY2FsZTtcbiAgICBjb25zdCB4ID0gUGhhc2VyLk1hdGguQmV0d2VlbihNYXRoLnJvdW5kKHRoaXMuYm91bmRzLmxlZnQgKyBwYWRYKSwgTWF0aC5yb3VuZCh0aGlzLmJvdW5kcy5yaWdodCAtIHBhZFgpKTtcblxuICAgIGlmIChraW5kID09PSAnYmFjdGVyaWEnKSB7XG4gICAgICBjb25zdCB5ID0gaW5pdGlhbFxuICAgICAgICA/IHRoaXMuYm91bmRzLnRvcCArIFBoYXNlci5NYXRoLkJldHdlZW4oTWF0aC5yb3VuZCg1MiAqIHRoaXMudW5pdFNjYWxlKSwgTWF0aC5yb3VuZCh0aGlzLmJvdW5kcy5oZWlnaHQgKiAwLjM2KSlcbiAgICAgICAgOiB0aGlzLmJvdW5kcy50b3AgKyAzOCAqIHRoaXMudW5pdFNjYWxlO1xuICAgICAgY29uc3Qgc3ByaXRlID0gdGhpcy5hZGQuaW1hZ2UoeCwgeSwgJ2JhY3RlcmlhJykuc2V0RGVwdGgoOSk7XG4gICAgICBjb25zdCBzY2FsZSA9IDAuMjQgKiB0aGlzLnVuaXRTY2FsZTtcbiAgICAgIHNwcml0ZS5zZXRTY2FsZShzY2FsZSk7XG4gICAgICBjb25zdCBkaXIgPSBNYXRoLnJhbmRvbSgpIDwgMC41ID8gLTEgOiAxO1xuICAgICAgc3ByaXRlLnNldEZsaXBYKGRpciA8IDApO1xuXG4gICAgICB0aGlzLmJhY3RlcmlhLnB1c2goe1xuICAgICAgICBpZDogdGhpcy5uZXh0RW50aXR5SWQrKyxcbiAgICAgICAgc3ByaXRlLFxuICAgICAgICB4LFxuICAgICAgICB5LFxuICAgICAgICB2eDogZGlyICogKDU4ICsgTWF0aC5yYW5kb20oKSAqIDM0KSAqIHRoaXMudW5pdFNjYWxlLFxuICAgICAgICB2eTogKDEwICsgTWF0aC5yYW5kb20oKSAqIDE0KSAqIHRoaXMudW5pdFNjYWxlLFxuICAgICAgICByYWRpdXM6IDIyICogdGhpcy51bml0U2NhbGUsXG4gICAgICAgIHN0aWNreTogZmFsc2UsXG4gICAgICAgIGNsdW1wSWQ6IG51bGwsXG4gICAgICAgIHN3aW1QaGFzZTogTWF0aC5yYW5kb20oKSAqIE1hdGguUEkgKiAyLFxuICAgICAgICBhdHRhY2hlZEFudGlib2R5OiBudWxsLFxuICAgICAgfSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgY29uc3QgaXNNdXRhbnQgPSBraW5kID09PSAnbXV0YW50JztcbiAgICBjb25zdCB5ID0gaW5pdGlhbFxuICAgICAgPyB0aGlzLmJvdW5kcy50b3AgKyA0MiAqIHRoaXMudW5pdFNjYWxlXG4gICAgICA6IHRoaXMuYm91bmRzLnRvcCArIDIyICogdGhpcy51bml0U2NhbGU7XG4gICAgY29uc3QgdGV4dHVyZSA9IGlzTXV0YW50ID8gJ211dGFudF92aXJ1cycgOiAndmlydXMnO1xuICAgIGNvbnN0IHNwcml0ZSA9IHRoaXMuYWRkLmltYWdlKHgsIHksIHRleHR1cmUpLnNldERlcHRoKDEwKTtcbiAgICBjb25zdCByYWRpdXMgPSAoaXNNdXRhbnQgPyAzMCA6IDI1KSAqIHRoaXMudW5pdFNjYWxlO1xuICAgIHNwcml0ZS5zZXRTY2FsZSgocmFkaXVzICogMi4zNSkgLyAyNTYpO1xuXG4gICAgY29uc3QgdGFyZ2V0SG9zdEluZGV4ID0gTWF0aC5mbG9vcihNYXRoLnJhbmRvbSgpICogdGhpcy5ob3N0Q2VsbHMubGVuZ3RoKTtcbiAgICB0aGlzLnZpcnVzZXMucHVzaCh7XG4gICAgICBpZDogdGhpcy5uZXh0RW50aXR5SWQrKyxcbiAgICAgIHNwcml0ZSxcbiAgICAgIG11dGFudDogaXNNdXRhbnQsXG4gICAgICB4LFxuICAgICAgeSxcbiAgICAgIHZ4OiAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiAyOCxcbiAgICAgIHZ5OiB0aGlzLmN1cnJlbnRXYXZlRGVmLnZpcnVzU3BlZWQgKiAwLjQ1LFxuICAgICAgcmFkaXVzLFxuICAgICAgY29hdDogMCxcbiAgICAgIG1heENvYXQ6IGlzTXV0YW50ID8gMyA6IDIsXG4gICAgICB0YXJnZXRIb3N0SW5kZXgsXG4gICAgICB3b2JibGVQaGFzZTogTWF0aC5yYW5kb20oKSAqIE1hdGguUEkgKiAyLFxuICAgICAgZmxhc2hUaW1lcjogMCxcbiAgICAgIGF0dGFjaGVkQW50aWJvZGllczogW10sXG4gICAgfSk7XG4gIH1cblxuICAvLyAtLS0gTWFpbiBVcGRhdGUgTG9vcCAmIERldGVybWluaXN0aWMgU3RlcCAtLS1cblxuICB1cGRhdGUoX3RpbWU6IG51bWJlciwgZGVsdGE6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGR0ID0gTWF0aC5taW4oZGVsdGEgLyAxMDAwLCAwLjA1KTtcbiAgICB0aGlzLnN0ZXBTaW11bGF0aW9uKGR0KTtcbiAgfVxuXG4gIHB1YmxpYyBzdGVwU2ltdWxhdGlvbihkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5zaW1UaW1lICs9IGR0O1xuICAgIHRoaXMudXBkYXRlQW1iaWVudEJ1YmJsZXMoZHQpO1xuICAgIHRoaXMudXBkYXRlSG9zdENlbGxzKGR0KTtcblxuICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3RpdGxlJykge1xuICAgICAgdGhpcy51cGRhdGVNYWNyb3BoYWdlcyhkdCk7XG4gICAgICB0aGlzLmNhbm5vblNwcml0ZS5zZXRSb3RhdGlvbihNYXRoLnNpbih0aGlzLnNpbVRpbWUgKiAwLjkpICogMC4zNSk7XG4gICAgICB0aGlzLnJlbmRlckVmZmVjdHMoKTtcbiAgICAgIHRoaXMuYWltR3JhcGhpY3MuY2xlYXIoKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJykge1xuICAgICAgdGhpcy5yZW5kZXJFZmZlY3RzKCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgdGhpcy5wb2xsS2V5Ym9hcmRBbmRHYW1lcGFkKGR0KTtcblxuICAgIGlmICh0aGlzLndhdmVCYW5uZXJUaW1lciA+IDApIHtcbiAgICAgIHRoaXMud2F2ZUJhbm5lclRpbWVyIC09IGR0O1xuICAgICAgaWYgKHRoaXMud2F2ZUJhbm5lclRpbWVyIDw9IDApIHtcbiAgICAgICAgdGhpcy5idXMuZW1pdCgnaGlkZVdhdmVCYW5uZXInKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICBpZiAodGhpcy5maXJlQ29vbGRvd24gPiAwKSB7XG4gICAgICB0aGlzLmZpcmVDb29sZG93biA9IE1hdGgubWF4KDAsIHRoaXMuZmlyZUNvb2xkb3duIC0gZHQpO1xuICAgIH1cblxuICAgIGlmICh0aGlzLmNhbm5vblJlY29pbCA+IDApIHtcbiAgICAgIHRoaXMuY2Fubm9uUmVjb2lsID0gTWF0aC5tYXgoMCwgdGhpcy5jYW5ub25SZWNvaWwgLSBkdCAqIDUuMik7XG4gICAgfVxuXG4gICAgaWYgKHRoaXMuY29tYm9UaW1lciA+IDApIHtcbiAgICAgIHRoaXMuY29tYm9UaW1lciAtPSBkdDtcbiAgICAgIGlmICh0aGlzLmNvbWJvVGltZXIgPD0gMCAmJiB0aGlzLmNvbWJvID4gMSkge1xuICAgICAgICB0aGlzLmNvbWJvID0gMTtcbiAgICAgICAgdGhpcy5lbWl0SHVkKCk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gQ2Fubm9uIHRyYW5zZm9ybSArIHJlY29pbCBqdWljZVxuICAgIGNvbnN0IHJlY29pbE9mZnNldCA9IHRoaXMuY2Fubm9uUmVjb2lsICogOSAqIHRoaXMudW5pdFNjYWxlO1xuICAgIHRoaXMuY2Fubm9uU3ByaXRlLnNldFBvc2l0aW9uKFxuICAgICAgdGhpcy5ib3VuZHMuY2Fubm9uWCAtIE1hdGguY29zKHRoaXMuYWltQW5nbGUpICogcmVjb2lsT2Zmc2V0LFxuICAgICAgdGhpcy5ib3VuZHMuY2Fubm9uWSAtIE1hdGguc2luKHRoaXMuYWltQW5nbGUpICogcmVjb2lsT2Zmc2V0LFxuICAgICk7XG4gICAgdGhpcy5jYW5ub25TcHJpdGUuc2V0Um90YXRpb24odGhpcy5haW1BbmdsZSArIE1hdGguUEkgLyAyKTtcbiAgICBjb25zdCBzdHJldGNoID0gMSAtIHRoaXMuY2Fubm9uUmVjb2lsICogMC4xO1xuICAgIHRoaXMuY2Fubm9uU3ByaXRlLnNldFNjYWxlKDAuMzYgKiB0aGlzLnVuaXRTY2FsZSAqICgxICsgdGhpcy5jYW5ub25SZWNvaWwgKiAwLjA4KSwgMC4zNiAqIHRoaXMudW5pdFNjYWxlICogc3RyZXRjaCk7XG5cbiAgICAvLyBHbG93IHJpbmcgcHVsc2VzIGJyaWdodGVyIHdoZW4gc3BlY2lhbCBhbW1vIGlzIHJlYWR5XG4gICAgY29uc3QgZ2xvd0FscGhhID0gdGhpcy5zcGVjaWFsQW1tbyA+IDAgPyAwLjI4ICsgTWF0aC5zaW4odGhpcy5zaW1UaW1lICogNikgKiAwLjEyIDogMC4xMjtcbiAgICB0aGlzLmNhbm5vbkJhc2VHbG93LnNldEZpbGxTdHlsZSh0aGlzLnNwZWNpYWxBbW1vID4gMCA/IDB4NjdmM2ZmIDogMHgwZWE1ZTksIGdsb3dBbHBoYSk7XG5cbiAgICAvLyBXYXZlIHNwYXduaW5nXG4gICAgaWYgKHRoaXMuc3Bhd25RdWV1ZS5sZW5ndGggPiAwKSB7XG4gICAgICB0aGlzLnNwYXduVGltZXIgLT0gZHQ7XG4gICAgICBpZiAodGhpcy5zcGF3blRpbWVyIDw9IDApIHtcbiAgICAgICAgY29uc3QgbmV4dCA9IHRoaXMuc3Bhd25RdWV1ZS5zaGlmdCgpITtcbiAgICAgICAgdGhpcy5zcGF3blRhcmdldChuZXh0LmtpbmQpO1xuICAgICAgICB0aGlzLnNwYXduVGltZXIgPSB0aGlzLmN1cnJlbnRXYXZlRGVmLnNwYXduSW50ZXJ2YWw7XG4gICAgICB9XG4gICAgfSBlbHNlIGlmICh0aGlzLnZpcnVzZXMubGVuZ3RoID09PSAwKSB7XG4gICAgICAvLyBXYXZlIGNsZWFyIG9uY2UgYWxsIHZpcnVzZXMgYXJlIG5ldXRyYWxpemVkIChyZW1haW5pbmcgYmFjdGVyaWEgZ2V0IGF1dG8tYm9udXMgb3IgY2xlYW5lZCB1cClcbiAgICAgIHRoaXMud2F2ZUNsZWFyRGVsYXkgKz0gZHQ7XG4gICAgICBpZiAodGhpcy53YXZlQ2xlYXJEZWxheSA+PSAxLjEpIHtcbiAgICAgICAgdGhpcy5hdWRpbz8ucGxheVdhdmVDbGVhcigpO1xuICAgICAgICB0aGlzLmFkZFNjb3JlKDI1MCAqIHRoaXMud2F2ZSwgdGhpcy5ib3VuZHMuY2Fubm9uWCwgdGhpcy5ib3VuZHMudG9wICsgMTEwLCBgV0FWRSAke3RoaXMud2F2ZX0gQ0xFQVIhYCk7XG4gICAgICAgIHRoaXMuc3RhcnRXYXZlKHRoaXMud2F2ZSArIDEpO1xuICAgICAgfVxuICAgIH1cblxuICAgIHRoaXMudXBkYXRlV2FzdGVzKGR0KTtcbiAgICB0aGlzLnVwZGF0ZUFudGlib2R5U2hvdHMoZHQpO1xuICAgIHRoaXMudXBkYXRlVmlydXNlcyhkdCk7XG4gICAgdGhpcy51cGRhdGVCYWN0ZXJpYUFuZENsdW1wcyhkdCk7XG4gICAgdGhpcy51cGRhdGVNYWNyb3BoYWdlcyhkdCk7XG4gICAgdGhpcy51cGRhdGVTaG9ja3dhdmVzKGR0KTtcbiAgICB0aGlzLnVwZGF0ZVBhcnRpY2xlcyhkdCk7XG5cbiAgICB0aGlzLnJlbmRlckVmZmVjdHMoKTtcbiAgICB0aGlzLnJlbmRlclRyYWplY3RvcnlQcmV2aWV3KCk7XG4gIH1cblxuICBwcml2YXRlIHBvbGxLZXlib2FyZEFuZEdhbWVwYWQoZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IHR1cm5TcGVlZCA9IDIuMDtcbiAgICBpZiAodGhpcy5jdXJzb3JzPy5sZWZ0LmlzRG93biB8fCB0aGlzLmtleUE/LmlzRG93bikge1xuICAgICAgdGhpcy5haW1BbmdsZSA9IGNsYW1wQWltQW5nbGUodGhpcy5haW1BbmdsZSAtIHR1cm5TcGVlZCAqIGR0KTtcbiAgICB9XG4gICAgaWYgKHRoaXMuY3Vyc29ycz8ucmlnaHQuaXNEb3duIHx8IHRoaXMua2V5RD8uaXNEb3duKSB7XG4gICAgICB0aGlzLmFpbUFuZ2xlID0gY2xhbXBBaW1BbmdsZSh0aGlzLmFpbUFuZ2xlICsgdHVyblNwZWVkICogZHQpO1xuICAgIH1cbiAgICBpZiAodGhpcy5jdXJzb3JzPy51cC5pc0Rvd24gfHwgdGhpcy5rZXlXPy5pc0Rvd24pIHtcbiAgICAgIHRoaXMuYWltUG93ZXIgPSBQaGFzZXIuTWF0aC5DbGFtcCh0aGlzLmFpbVBvd2VyICsgMC42NSAqIGR0LCAwLjY1LCAxLjE1KTtcbiAgICB9XG4gICAgaWYgKHRoaXMuY3Vyc29ycz8uZG93bi5pc0Rvd24gfHwgdGhpcy5rZXlTPy5pc0Rvd24pIHtcbiAgICAgIHRoaXMuYWltUG93ZXIgPSBQaGFzZXIuTWF0aC5DbGFtcCh0aGlzLmFpbVBvd2VyIC0gMC42NSAqIGR0LCAwLjY1LCAxLjE1KTtcbiAgICB9XG5cbiAgICBpZiAoXG4gICAgICAodGhpcy5rZXlFbnRlciAmJiBQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuSnVzdERvd24odGhpcy5rZXlFbnRlcikpIHx8XG4gICAgICAodGhpcy5rZXlGICYmIFBoYXNlci5JbnB1dC5LZXlib2FyZC5KdXN0RG93bih0aGlzLmtleUYpKVxuICAgICkge1xuICAgICAgdGhpcy5maXJlU3RhbmRhcmQoKTtcbiAgICB9XG4gICAgaWYgKFxuICAgICAgKHRoaXMua2V5U3BhY2UgJiYgUGhhc2VyLklucHV0LktleWJvYXJkLkp1c3REb3duKHRoaXMua2V5U3BhY2UpKSB8fFxuICAgICAgKHRoaXMua2V5RSAmJiBQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuSnVzdERvd24odGhpcy5rZXlFKSlcbiAgICApIHtcbiAgICAgIHRoaXMuZmlyZVNwZWNpYWwoKTtcbiAgICB9XG4gICAgaWYgKFxuICAgICAgKHRoaXMua2V5UCAmJiBQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuSnVzdERvd24odGhpcy5rZXlQKSkgfHxcbiAgICAgICh0aGlzLmtleUVzYyAmJiBQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuSnVzdERvd24odGhpcy5rZXlFc2MpKVxuICAgICkge1xuICAgICAgdGhpcy5wYXVzZUdhbWUoKTtcbiAgICB9XG5cbiAgICAvLyBIYXJkd2FyZSBHYW1lcGFkIHN1cHBvcnRcbiAgICBjb25zdCBwYWRzID0gbmF2aWdhdG9yLmdldEdhbWVwYWRzPy4oKTtcbiAgICBpZiAocGFkcykge1xuICAgICAgZm9yIChjb25zdCBwYWQgb2YgcGFkcykge1xuICAgICAgICBpZiAoIXBhZCkgY29udGludWU7XG4gICAgICAgIGNvbnN0IGF4ID0gcGFkLmF4ZXNbMF0gPz8gMDtcbiAgICAgICAgY29uc3QgYXkgPSBwYWQuYXhlc1sxXSA/PyAwO1xuICAgICAgICBpZiAoTWF0aC5hYnMoYXgpID4gMC4yKSB7XG4gICAgICAgICAgdGhpcy5haW1BbmdsZSA9IGNsYW1wQWltQW5nbGUodGhpcy5haW1BbmdsZSArIGF4ICogdHVyblNwZWVkICogZHQpO1xuICAgICAgICB9XG4gICAgICAgIGlmIChNYXRoLmFicyhheSkgPiAwLjIpIHtcbiAgICAgICAgICB0aGlzLmFpbVBvd2VyID0gUGhhc2VyLk1hdGguQ2xhbXAodGhpcy5haW1Qb3dlciAtIGF5ICogMC42NSAqIGR0LCAwLjY1LCAxLjE1KTtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBmaXJlUHJlc3NlZCA9IEJvb2xlYW4ocGFkLmJ1dHRvbnNbMF0/LnByZXNzZWQgfHwgcGFkLmJ1dHRvbnNbN10/LnByZXNzZWQpO1xuICAgICAgICBjb25zdCBzcGVjaWFsUHJlc3NlZCA9IEJvb2xlYW4ocGFkLmJ1dHRvbnNbMV0/LnByZXNzZWQgfHwgcGFkLmJ1dHRvbnNbMl0/LnByZXNzZWQgfHwgcGFkLmJ1dHRvbnNbNl0/LnByZXNzZWQpO1xuICAgICAgICBpZiAoZmlyZVByZXNzZWQgJiYgIXRoaXMuZ2FtZXBhZFByZXZGaXJlKSB7XG4gICAgICAgICAgdGhpcy5maXJlU3RhbmRhcmQoKTtcbiAgICAgICAgfVxuICAgICAgICBpZiAoc3BlY2lhbFByZXNzZWQgJiYgIXRoaXMuZ2FtZXBhZFByZXZTcGVjaWFsKSB7XG4gICAgICAgICAgdGhpcy5maXJlU3BlY2lhbCgpO1xuICAgICAgICB9XG4gICAgICAgIHRoaXMuZ2FtZXBhZFByZXZGaXJlID0gZmlyZVByZXNzZWQ7XG4gICAgICAgIHRoaXMuZ2FtZXBhZFByZXZTcGVjaWFsID0gc3BlY2lhbFByZXNzZWQ7XG4gICAgICAgIGJyZWFrO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlQW1iaWVudEJ1YmJsZXMoZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IHcgPSB0aGlzLnNjYWxlLndpZHRoO1xuICAgIGNvbnN0IGggPSB0aGlzLnNjYWxlLmhlaWdodDtcbiAgICBmb3IgKGNvbnN0IGIgb2YgdGhpcy5idWJibGVzKSB7XG4gICAgICBiLnkgLT0gYi5zcGVlZCAqIGR0O1xuICAgICAgYi54ICs9IE1hdGguc2luKHRoaXMuc2ltVGltZSAqIDAuOCArIGIuZHJpZnQpICogOCAqIGR0O1xuICAgICAgaWYgKGIueSA8IC0yMCkge1xuICAgICAgICBiLnkgPSBoICsgMjA7XG4gICAgICAgIGIueCA9IE1hdGgucmFuZG9tKCkgKiB3O1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlSG9zdENlbGxzKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBmb3IgKGNvbnN0IGhjIG9mIHRoaXMuaG9zdENlbGxzKSB7XG4gICAgICBoYy5waGFzZSArPSBkdCAqIDIuMTtcbiAgICAgIGhjLnkgPSBoYy5iYXNlWSArIE1hdGguc2luKGhjLnBoYXNlKSAqIDMuNSAqIHRoaXMudW5pdFNjYWxlO1xuICAgICAgaGMuc3ByaXRlLnNldFBvc2l0aW9uKGhjLngsIGhjLnkpO1xuXG4gICAgICBpZiAoaGMuZGFtYWdlRmxhc2ggPiAwKSB7XG4gICAgICAgIGhjLmRhbWFnZUZsYXNoID0gTWF0aC5tYXgoMCwgaGMuZGFtYWdlRmxhc2ggLSBkdCk7XG4gICAgICAgIGlmIChoYy5kYW1hZ2VGbGFzaCA+IDApIHtcbiAgICAgICAgICBoYy5zcHJpdGUuc2V0VGludCgweGZmMzM2Nikuc2V0VGludE1vZGUoUGhhc2VyLlRpbnRNb2Rlcy5GSUxMKTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICBoYy5zcHJpdGUuY2xlYXJUaW50KCkuc2V0VGludE1vZGUoUGhhc2VyLlRpbnRNb2Rlcy5NVUxUSVBMWSk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZVdhc3RlcyhkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgZm9yIChjb25zdCB3IG9mIHRoaXMud2FzdGVzKSB7XG4gICAgICB3LnggKz0gdy52eCAqIGR0O1xuICAgICAgdy55ICs9IHcudnkgKiBkdDtcbiAgICAgIGlmICh3LnggPCB0aGlzLmJvdW5kcy5sZWZ0ICsgdy5yYWRpdXMgKyAxNCkge1xuICAgICAgICB3LnggPSB0aGlzLmJvdW5kcy5sZWZ0ICsgdy5yYWRpdXMgKyAxNDtcbiAgICAgICAgdy52eCA9IE1hdGguYWJzKHcudngpO1xuICAgICAgfSBlbHNlIGlmICh3LnggPiB0aGlzLmJvdW5kcy5yaWdodCAtIHcucmFkaXVzIC0gMTQpIHtcbiAgICAgICAgdy54ID0gdGhpcy5ib3VuZHMucmlnaHQgLSB3LnJhZGl1cyAtIDE0O1xuICAgICAgICB3LnZ4ID0gLU1hdGguYWJzKHcudngpO1xuICAgICAgfVxuICAgICAgY29uc3QgbWluWSA9IHRoaXMuYm91bmRzLnRvcCArIHRoaXMuYm91bmRzLmhlaWdodCAqIDAuMjg7XG4gICAgICBjb25zdCBtYXhZID0gdGhpcy5ib3VuZHMudG9wICsgdGhpcy5ib3VuZHMuaGVpZ2h0ICogMC42NDtcbiAgICAgIGlmICh3LnkgPCBtaW5ZKSB7XG4gICAgICAgIHcueSA9IG1pblk7XG4gICAgICAgIHcudnkgPSBNYXRoLmFicyh3LnZ5KTtcbiAgICAgIH0gZWxzZSBpZiAody55ID4gbWF4WSkge1xuICAgICAgICB3LnkgPSBtYXhZO1xuICAgICAgICB3LnZ5ID0gLU1hdGguYWJzKHcudnkpO1xuICAgICAgfVxuICAgICAgdy5zcHJpdGUuc2V0UG9zaXRpb24ody54LCB3LnkpO1xuICAgICAgdy5zcHJpdGUucm90YXRpb24gKz0gdy5yb3RTcGVlZCAqIGR0O1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlQW50aWJvZHlTaG90cyhkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgZm9yIChsZXQgaSA9IHRoaXMuc2hvdHMubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IHMgPSB0aGlzLnNob3RzW2ldO1xuICAgICAgcy5saWZlIC09IGR0O1xuICAgICAgcy52eSArPSBQUk9KRUNUSUxFX0dSQVZJVFkgKiBkdDtcbiAgICAgIHMueCArPSBzLnZ4ICogZHQ7XG4gICAgICBzLnkgKz0gcy52eSAqIGR0O1xuXG4gICAgICAvLyBNZW1icmFuZSB3YWxsIHJpY29jaGV0c1xuICAgICAgbGV0IGJvdW5jZWQgPSBmYWxzZTtcbiAgICAgIGlmIChzLnggPCB0aGlzLmJvdW5kcy5sZWZ0ICsgMTApIHtcbiAgICAgICAgcy54ID0gdGhpcy5ib3VuZHMubGVmdCArIDEwO1xuICAgICAgICBzLnZ4ID0gTWF0aC5hYnMocy52eCkgKiAwLjk0O1xuICAgICAgICBzLmJvdW5jZXMrKztcbiAgICAgICAgYm91bmNlZCA9IHRydWU7XG4gICAgICB9IGVsc2UgaWYgKHMueCA+IHRoaXMuYm91bmRzLnJpZ2h0IC0gMTApIHtcbiAgICAgICAgcy54ID0gdGhpcy5ib3VuZHMucmlnaHQgLSAxMDtcbiAgICAgICAgcy52eCA9IC1NYXRoLmFicyhzLnZ4KSAqIDAuOTQ7XG4gICAgICAgIHMuYm91bmNlcysrO1xuICAgICAgICBib3VuY2VkID0gdHJ1ZTtcbiAgICAgIH1cbiAgICAgIGlmIChzLnkgPCB0aGlzLmJvdW5kcy50b3AgKyAxMCkge1xuICAgICAgICBzLnkgPSB0aGlzLmJvdW5kcy50b3AgKyAxMDtcbiAgICAgICAgcy52eSA9IE1hdGguYWJzKHMudnkpICogMC45MjtcbiAgICAgICAgcy5ib3VuY2VzKys7XG4gICAgICAgIGJvdW5jZWQgPSB0cnVlO1xuICAgICAgfVxuICAgICAgaWYgKGJvdW5jZWQpIHtcbiAgICAgICAgdGhpcy5zcGF3blBhcnRpY2xlcyhzLngsIHMueSwgMHg2N2YzZmYsIDQsIDkwKTtcbiAgICAgICAgdGhpcy5hdWRpbz8ucGxheUJvdW5jZSgpO1xuICAgICAgfVxuXG4gICAgICBzLnNwcml0ZS5zZXRQb3NpdGlvbihzLngsIHMueSk7XG4gICAgICBzLnNwcml0ZS5zZXRSb3RhdGlvbihNYXRoLmF0YW4yKHMudnksIHMudngpICsgTWF0aC5QSSAvIDIpO1xuXG4gICAgICBzLnRyYWlsLnB1c2goeyB4OiBzLngsIHk6IHMueSB9KTtcbiAgICAgIGlmIChzLnRyYWlsLmxlbmd0aCA+IChzLmlzU3BlY2lhbCA/IDEwIDogNykpIHtcbiAgICAgICAgcy50cmFpbC5zaGlmdCgpO1xuICAgICAgfVxuXG4gICAgICBpZiAocy5saWZlIDw9IDAgfHwgcy5ib3VuY2VzID4gTUFYX1dBTExfQk9VTkNFUyB8fCBzLnkgPiB0aGlzLmJvdW5kcy5ib3R0b20gKyA0MCkge1xuICAgICAgICBzLnNwcml0ZS5kZXN0cm95KCk7XG4gICAgICAgIHRoaXMuc2hvdHMuc3BsaWNlKGksIDEpO1xuICAgICAgICBjb250aW51ZTtcbiAgICAgIH1cblxuICAgICAgLy8gQ2hlY2sgQ2VsbHVsYXIgV2FzdGUgY29sbGlzaW9uIChibG9ja3Mgc3RhbmRhcmQgc2hvdHMsIHNwZWNpYWwgUGxhc21hIFdhdmUgcGllcmNlcyEpXG4gICAgICBsZXQgY29uc3VtZWQgPSBmYWxzZTtcbiAgICAgIGlmICghcy5pc1NwZWNpYWwpIHtcbiAgICAgICAgZm9yIChjb25zdCB3IG9mIHRoaXMud2FzdGVzKSB7XG4gICAgICAgICAgY29uc3QgZHggPSBzLnggLSB3Lng7XG4gICAgICAgICAgY29uc3QgZHkgPSBzLnkgLSB3Lnk7XG4gICAgICAgICAgY29uc3QgaGl0UiA9IHcucmFkaXVzICsgNyAqIHRoaXMudW5pdFNjYWxlO1xuICAgICAgICAgIGlmIChkeCAqIGR4ICsgZHkgKiBkeSA8PSBoaXRSICogaGl0Uikge1xuICAgICAgICAgICAgdGhpcy5zcGF3blBhcnRpY2xlcyhzLngsIHMueSwgMHg5NGEzYjgsIDYsIDExMCk7XG4gICAgICAgICAgICB0aGlzLmF1ZGlvPy5wbGF5V2FzdGVIaXQoKTtcbiAgICAgICAgICAgIGNvbnN1bWVkID0gdHJ1ZTtcbiAgICAgICAgICAgIGJyZWFrO1xuICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgfVxuICAgICAgaWYgKGNvbnN1bWVkKSB7XG4gICAgICAgIHMuc3ByaXRlLmRlc3Ryb3koKTtcbiAgICAgICAgdGhpcy5zaG90cy5zcGxpY2UoaSwgMSk7XG4gICAgICAgIGNvbnRpbnVlO1xuICAgICAgfVxuXG4gICAgICAvLyBDaGVjayBWaXJ1cyBjb2xsaXNpb25zXG4gICAgICBmb3IgKGxldCB2SWR4ID0gdGhpcy52aXJ1c2VzLmxlbmd0aCAtIDE7IHZJZHggPj0gMDsgdklkeC0tKSB7XG4gICAgICAgIGNvbnN0IHYgPSB0aGlzLnZpcnVzZXNbdklkeF07XG4gICAgICAgIGlmIChzLmhpdElkcy5oYXModi5pZCkpIGNvbnRpbnVlO1xuICAgICAgICBjb25zdCBkeCA9IHMueCAtIHYueDtcbiAgICAgICAgY29uc3QgZHkgPSBzLnkgLSB2Lnk7XG4gICAgICAgIGNvbnN0IGhpdFIgPSB2LnJhZGl1cyArIDEwICogdGhpcy51bml0U2NhbGU7XG4gICAgICAgIGlmIChkeCAqIGR4ICsgZHkgKiBkeSA8PSBoaXRSICogaGl0Uikge1xuICAgICAgICAgIHMuaGl0SWRzLmFkZCh2LmlkKTtcblxuICAgICAgICAgIC8vIE11dGF0ZWQgbG93ZXIgc3Bpa2Ugc2hpZWxkIGRlZmxlY3RzIHN0YW5kYXJkIGJ1cnN0cyFcbiAgICAgICAgICBpZiAodi5tdXRhbnQgJiYgIXMuaXNTcGVjaWFsICYmIGlzTXV0YW50U2hpZWxkRGVmbGVjdChzLngsIHMueSwgdi54LCB2LnkpKSB7XG4gICAgICAgICAgICBjb25zdCBueCA9IGR4IC8gTWF0aC5tYXgoMSwgTWF0aC5oeXBvdChkeCwgZHkpKTtcbiAgICAgICAgICAgIGNvbnN0IG55ID0gZHkgLyBNYXRoLm1heCgxLCBNYXRoLmh5cG90KGR4LCBkeSkpO1xuICAgICAgICAgICAgY29uc3QgZG90ID0gcy52eCAqIG54ICsgcy52eSAqIG55O1xuICAgICAgICAgICAgcy52eCA9IChzLnZ4IC0gMiAqIGRvdCAqIG54KSAqIDAuNzI7XG4gICAgICAgICAgICBzLnZ5ID0gKHMudnkgLSAyICogZG90ICogbnkpICogMC43MjtcbiAgICAgICAgICAgIHMuYm91bmNlcysrO1xuICAgICAgICAgICAgdGhpcy5zcGF3blBhcnRpY2xlcyhzLngsIHMueSwgMHhmYmJmMjQsIDcsIDE1MCk7XG4gICAgICAgICAgICB0aGlzLnNob3dGbG9hdGluZ1RleHQodi54LCB2LnkgKyB2LnJhZGl1cyAqIDAuOCwgJ0RFRkxFQ1RFRCEnLCAnI2ZiYmYyNCcsIDEzKTtcbiAgICAgICAgICAgIHRoaXMuYXVkaW8/LnBsYXlEZWZsZWN0KCk7XG4gICAgICAgICAgICBicmVhaztcbiAgICAgICAgICB9XG5cbiAgICAgICAgICAvLyBDb2F0IHRoZSB2aXJhbCBzcGlrZSFcbiAgICAgICAgICB0aGlzLmNvYXRWaXJ1cyh2LCB2SWR4LCBzLngsIHMueSwgcy5pc1NwZWNpYWwgPyAyIDogMSk7XG4gICAgICAgICAgaWYgKCFzLmlzU3BlY2lhbCkge1xuICAgICAgICAgICAgY29uc3VtZWQgPSB0cnVlO1xuICAgICAgICAgIH1cbiAgICAgICAgICBicmVhaztcbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICBpZiAoY29uc3VtZWQpIHtcbiAgICAgICAgcy5zcHJpdGUuZGVzdHJveSgpO1xuICAgICAgICB0aGlzLnNob3RzLnNwbGljZShpLCAxKTtcbiAgICAgICAgY29udGludWU7XG4gICAgICB9XG5cbiAgICAgIC8vIENoZWNrIEJhY3RlcmlhIGNvbGxpc2lvbnMgKEFnZ2x1dGluYXRpb24gR2x1ZSEpXG4gICAgICBmb3IgKGNvbnN0IGIgb2YgdGhpcy5iYWN0ZXJpYSkge1xuICAgICAgICBpZiAocy5oaXRJZHMuaGFzKGIuaWQpKSBjb250aW51ZTtcbiAgICAgICAgY29uc3QgZHggPSBzLnggLSBiLng7XG4gICAgICAgIGNvbnN0IGR5ID0gcy55IC0gYi55O1xuICAgICAgICBjb25zdCBoaXRSID0gYi5yYWRpdXMgKyAxMSAqIHRoaXMudW5pdFNjYWxlO1xuICAgICAgICBpZiAoZHggKiBkeCArIGR5ICogZHkgPD0gaGl0UiAqIGhpdFIpIHtcbiAgICAgICAgICBzLmhpdElkcy5hZGQoYi5pZCk7XG4gICAgICAgICAgdGhpcy50YWdCYWN0ZXJpdW0oYik7XG4gICAgICAgICAgaWYgKCFzLmlzU3BlY2lhbCkge1xuICAgICAgICAgICAgY29uc3VtZWQgPSB0cnVlO1xuICAgICAgICAgIH1cbiAgICAgICAgICBicmVhaztcbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICBpZiAoY29uc3VtZWQpIHtcbiAgICAgICAgcy5zcHJpdGUuZGVzdHJveSgpO1xuICAgICAgICB0aGlzLnNob3RzLnNwbGljZShpLCAxKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGNvYXRWaXJ1cyh2OiBWaXJ1c0VudGl0eSwgdklkeDogbnVtYmVyLCBoaXRYOiBudW1iZXIsIGhpdFk6IG51bWJlciwgYW1vdW50OiBudW1iZXIpOiB2b2lkIHtcbiAgICB2LmNvYXQgKz0gYW1vdW50O1xuICAgIHYuZmxhc2hUaW1lciA9IDAuMTI7XG4gICAgdGhpcy5zcGF3blBhcnRpY2xlcyhoaXRYLCBoaXRZLCAweDIyZjVmZiwgOCwgMTMwKTtcblxuICAgIC8vIFZpc3VhbGx5IGxhdGNoIGEgbWluaWF0dXJlIGdsb3dpbmcgY3lhbiBZLWFudGlib2R5IG9udG8gdGhlIHZpcnVzIHJpbVxuICAgIGNvbnN0IGFuZ2xlID0gTWF0aC5hdGFuMihoaXRZIC0gdi55LCBoaXRYIC0gdi54KTtcbiAgICBjb25zdCBheCA9IHYueCArIE1hdGguY29zKGFuZ2xlKSAqICh2LnJhZGl1cyAqIDAuODgpO1xuICAgIGNvbnN0IGF5ID0gdi55ICsgTWF0aC5zaW4oYW5nbGUpICogKHYucmFkaXVzICogMC44OCk7XG4gICAgY29uc3QgbGF0Y2hlZCA9IHRoaXMuYWRkXG4gICAgICAuaW1hZ2UoYXgsIGF5LCAnYW50aWJvZHlfeScpXG4gICAgICAuc2V0U2NhbGUoMC4wODUgKiB0aGlzLnVuaXRTY2FsZSlcbiAgICAgIC5zZXRSb3RhdGlvbihhbmdsZSAtIE1hdGguUEkgLyAyKVxuICAgICAgLnNldERlcHRoKDExKTtcbiAgICBsYXRjaGVkLnNldERhdGEoJ29mZnNldEFuZ2xlJywgYW5nbGUpO1xuICAgIHYuYXR0YWNoZWRBbnRpYm9kaWVzLnB1c2gobGF0Y2hlZCk7XG5cbiAgICBpZiAodi5jb2F0ID49IHYubWF4Q29hdCkge1xuICAgICAgdGhpcy5uZXV0cmFsaXplVmlydXModklkeCk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuYXVkaW8/LnBsYXlDb2F0KCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBuZXV0cmFsaXplVmlydXModklkeDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgdiA9IHRoaXMudmlydXNlc1t2SWR4XTtcbiAgICB0aGlzLnZpcnVzZXNOZXV0cmFsaXplZCsrO1xuICAgIHRoaXMuYnVtcENvbWJvKCk7XG5cbiAgICBjb25zdCBiYXNlUHRzID0gdi5tdXRhbnQgPyAyNTAgOiAxMjA7XG4gICAgY29uc3QgcHRzID0gYmFzZVB0cyAqIHRoaXMuY29tYm87XG4gICAgdGhpcy5hZGRTY29yZShwdHMsIHYueCwgdi55LCB2Lm11dGFudCA/IGBTSEFUVEVSRUQgKyR7cHRzfWAgOiBgTkVVVFJBTElaRUQgKyR7cHRzfWApO1xuXG4gICAgdGhpcy5zcGF3blBhcnRpY2xlcyh2LngsIHYueSwgMHgyMmY1ZmYsIDE2LCAxOTApO1xuICAgIHRoaXMuc3Bhd25QYXJ0aWNsZXModi54LCB2LnksIHYubXV0YW50ID8gMHhmYmJmMjQgOiAweGY0M2Y1ZSwgMTAsIDE1MCk7XG4gICAgdGhpcy5hdWRpbz8ucGxheU5ldXRyYWxpemUoKTtcblxuICAgIGZvciAoY29uc3QgYWIgb2Ygdi5hdHRhY2hlZEFudGlib2RpZXMpIHtcbiAgICAgIGFiLmRlc3Ryb3koKTtcbiAgICB9XG4gICAgdi5zcHJpdGUuZGVzdHJveSgpO1xuICAgIHRoaXMudmlydXNlcy5zcGxpY2UodklkeCwgMSk7XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZVZpcnVzZXMoZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IHNwZWVkID0gdGhpcy5jdXJyZW50V2F2ZURlZi52aXJ1c1NwZWVkICogTWF0aC5tYXgoMC44LCB0aGlzLnVuaXRTY2FsZSk7XG5cbiAgICBmb3IgKGxldCBpID0gdGhpcy52aXJ1c2VzLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCB2ID0gdGhpcy52aXJ1c2VzW2ldO1xuICAgICAgdi53b2JibGVQaGFzZSArPSBkdCAqIDIuNjtcblxuICAgICAgY29uc3QgaG9zdCA9IHRoaXMuaG9zdENlbGxzW3YudGFyZ2V0SG9zdEluZGV4XSA/PyB0aGlzLmhvc3RDZWxsc1swXTtcbiAgICAgIGNvbnN0IGR4ID0gaG9zdC54IC0gdi54O1xuICAgICAgY29uc3QgZHkgPSBob3N0LnkgLSB2Lnk7XG4gICAgICBjb25zdCBkaXN0ID0gTWF0aC5tYXgoMSwgTWF0aC5oeXBvdChkeCwgZHkpKTtcblxuICAgICAgLy8gQ29hdGVkIHZpcnVzZXMgc2xvdyBkb3duIGFzIHRoZWlyIHNwaWtlcyBhcmUgYmxvY2tlZFxuICAgICAgY29uc3Qgc2xvd0ZhY3RvciA9IE1hdGgubWF4KDAuNDUsIDEgLSB2LmNvYXQgKiAwLjIyKTtcbiAgICAgIGNvbnN0IGRlc2lyZWRWeCA9IChkeCAvIGRpc3QpICogc3BlZWQgKiBzbG93RmFjdG9yICsgTWF0aC5zaW4odi53b2JibGVQaGFzZSkgKiAyNiAqIHRoaXMudW5pdFNjYWxlO1xuICAgICAgY29uc3QgZGVzaXJlZFZ5ID0gKGR5IC8gZGlzdCkgKiBzcGVlZCAqIHNsb3dGYWN0b3I7XG5cbiAgICAgIHYudnggPSBQaGFzZXIuTWF0aC5MaW5lYXIodi52eCwgZGVzaXJlZFZ4LCBkdCAqIDIuMik7XG4gICAgICB2LnZ5ID0gUGhhc2VyLk1hdGguTGluZWFyKHYudnksIGRlc2lyZWRWeSwgZHQgKiAyLjIpO1xuICAgICAgdi54ICs9IHYudnggKiBkdDtcbiAgICAgIHYueSArPSB2LnZ5ICogZHQ7XG5cbiAgICAgIHYueCA9IFBoYXNlci5NYXRoLkNsYW1wKHYueCwgdGhpcy5ib3VuZHMubGVmdCArIHYucmFkaXVzLCB0aGlzLmJvdW5kcy5yaWdodCAtIHYucmFkaXVzKTtcbiAgICAgIHYuc3ByaXRlLnNldFBvc2l0aW9uKHYueCwgdi55KTtcbiAgICAgIHYuc3ByaXRlLnNldFJvdGF0aW9uKE1hdGguc2luKHYud29iYmxlUGhhc2UgKiAwLjcpICogMC4xNCk7XG5cbiAgICAgIGlmICh2LmZsYXNoVGltZXIgPiAwKSB7XG4gICAgICAgIHYuZmxhc2hUaW1lciAtPSBkdDtcbiAgICAgICAgaWYgKHYuZmxhc2hUaW1lciA+IDApIHtcbiAgICAgICAgICB2LnNwcml0ZS5zZXRUaW50KDB4NjdmM2ZmKS5zZXRUaW50TW9kZShQaGFzZXIuVGludE1vZGVzLkZJTEwpO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIHYuc3ByaXRlLmNsZWFyVGludCgpLnNldFRpbnRNb2RlKFBoYXNlci5UaW50TW9kZXMuTVVMVElQTFkpO1xuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIC8vIEtlZXAgbGF0Y2hlZCBZLWFudGlib2RpZXMgc3luY2VkIHRvIHZpcnVzIHJpbVxuICAgICAgZm9yIChjb25zdCBhYiBvZiB2LmF0dGFjaGVkQW50aWJvZGllcykge1xuICAgICAgICBjb25zdCBhbmcgPSAoYWIuZ2V0RGF0YSgnb2Zmc2V0QW5nbGUnKSBhcyBudW1iZXIpID8/IDA7XG4gICAgICAgIGFiLnNldFBvc2l0aW9uKHYueCArIE1hdGguY29zKGFuZykgKiAodi5yYWRpdXMgKiAwLjg4KSwgdi55ICsgTWF0aC5zaW4oYW5nKSAqICh2LnJhZGl1cyAqIDAuODgpKTtcbiAgICAgIH1cblxuICAgICAgLy8gQ2hlY2sgZG9ja2luZyB3aXRoIGhvc3QgY2VsbCFcbiAgICAgIGlmIChkaXN0IDw9IHYucmFkaXVzICsgMjYgKiB0aGlzLnVuaXRTY2FsZSkge1xuICAgICAgICB0aGlzLm9uVmlydXNEb2NrZWQoaSwgaG9zdCk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBvblZpcnVzRG9ja2VkKHZJZHg6IG51bWJlciwgaG9zdDogSG9zdENlbGwpOiB2b2lkIHtcbiAgICBjb25zdCB2ID0gdGhpcy52aXJ1c2VzW3ZJZHhdO1xuICAgIGhvc3QuZGFtYWdlRmxhc2ggPSAwLjQ1O1xuICAgIHRoaXMuaG9zdEludGVncml0eSA9IE1hdGgubWF4KDAsIHRoaXMuaG9zdEludGVncml0eSAtICh2Lm11dGFudCA/IDI1IDogMjApKTtcbiAgICB0aGlzLmNvbWJvID0gMTtcbiAgICB0aGlzLmNvbWJvVGltZXIgPSAwO1xuXG4gICAgdGhpcy5zcGF3blBhcnRpY2xlcyhob3N0LngsIGhvc3QueSwgMHhmZjMzNjYsIDE4LCAyMDApO1xuICAgIHRoaXMuc2hvd0Zsb2F0aW5nVGV4dChob3N0LngsIGhvc3QueSAtIDI2LCAnSE9TVCBET0NLRUQhJywgJyNmZjVjN2MnLCAxNik7XG4gICAgdGhpcy5jYW1lcmFzLm1haW4uc2hha2UoMjIwLCAwLjAxMSk7XG4gICAgdGhpcy5hdWRpbz8ucGxheUhvc3RIaXQoKTtcbiAgICB0cnkge1xuICAgICAgbmF2aWdhdG9yLnZpYnJhdGU/LihbMzUsIDMwLCAzNV0pO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gaWdub3JlXG4gICAgfVxuXG4gICAgZm9yIChjb25zdCBhYiBvZiB2LmF0dGFjaGVkQW50aWJvZGllcykge1xuICAgICAgYWIuZGVzdHJveSgpO1xuICAgIH1cbiAgICB2LnNwcml0ZS5kZXN0cm95KCk7XG4gICAgdGhpcy52aXJ1c2VzLnNwbGljZSh2SWR4LCAxKTtcblxuICAgIGlmICh0aGlzLmhvc3RJbnRlZ3JpdHkgPD0gMCkge1xuICAgICAgdGhpcy50cmlnZ2VyR2FtZU92ZXIoKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5lbWl0SHVkKCk7XG4gICAgfVxuICB9XG5cbiAgLy8gLS0tIEJhY3RlcmlhICYgQWdnbHV0aW5hdGlvbiBDbHVtcGluZyAtLS1cblxuICBwcml2YXRlIHRhZ0JhY3Rlcml1bShiOiBCYWN0ZXJpdW1FbnRpdHkpOiB2b2lkIHtcbiAgICBjb25zdCB3YXNTdGlja3kgPSBiLnN0aWNreTtcbiAgICBiLnN0aWNreSA9IHRydWU7XG4gICAgYi52eCAqPSAwLjI1O1xuICAgIGIudnkgKj0gMC4yNTtcblxuICAgIGlmICghYi5hdHRhY2hlZEFudGlib2R5KSB7XG4gICAgICBiLmF0dGFjaGVkQW50aWJvZHkgPSB0aGlzLmFkZFxuICAgICAgICAuaW1hZ2UoYi54LCBiLnkgLSAxMiAqIHRoaXMudW5pdFNjYWxlLCAnYW50aWJvZHlfeScpXG4gICAgICAgIC5zZXRTY2FsZSgwLjA4ICogdGhpcy51bml0U2NhbGUpXG4gICAgICAgIC5zZXREZXB0aCgxMCk7XG4gICAgfVxuXG4gICAgdGhpcy5zcGF3blBhcnRpY2xlcyhiLngsIGIueSwgMHgyMmY1ZmYsIDgsIDEyMCk7XG4gICAgdGhpcy5hdWRpbz8ucGxheUdsdWUoKTtcblxuICAgIC8vIEltbWVkaWF0ZWx5IGNoZWNrIGlmIHdlIGNhbiBnbHVlIGludG8gYSBuZWFyYnkgc3RpY2t5IGJhY3Rlcml1bSBvciBjbHVtcFxuICAgIGNvbnN0IG1lcmdlUmFkaXVzID0gMTU4ICogdGhpcy51bml0U2NhbGU7XG4gICAgbGV0IGpvaW5lZENsdW1wOiBDbHVtcEVudGl0eSB8IG51bGwgPSBudWxsO1xuXG4gICAgZm9yIChjb25zdCBvdGhlciBvZiB0aGlzLmJhY3RlcmlhKSB7XG4gICAgICBpZiAob3RoZXIuaWQgPT09IGIuaWQgfHwgIW90aGVyLnN0aWNreSkgY29udGludWU7XG4gICAgICBjb25zdCBkaXN0ID0gTWF0aC5oeXBvdChvdGhlci54IC0gYi54LCBvdGhlci55IC0gYi55KTtcbiAgICAgIGlmIChkaXN0IDw9IG1lcmdlUmFkaXVzKSB7XG4gICAgICAgIGlmIChvdGhlci5jbHVtcElkICE9PSBudWxsKSB7XG4gICAgICAgICAgam9pbmVkQ2x1bXAgPSB0aGlzLmNsdW1wcy5maW5kKChjKSA9PiBjLmlkID09PSBvdGhlci5jbHVtcElkKSA/PyBudWxsO1xuICAgICAgICAgIGlmIChqb2luZWRDbHVtcCkgYnJlYWs7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgLy8gQ3JlYXRlIGEgYnJhbmQgbmV3IGNsdW1wIGNvbnRhaW5pbmcgYm90aCFcbiAgICAgICAgICBqb2luZWRDbHVtcCA9IHRoaXMuY3JlYXRlQ2x1bXAoW290aGVyLCBiXSk7XG4gICAgICAgICAgYnJlYWs7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG5cbiAgICBpZiAoam9pbmVkQ2x1bXAgJiYgYi5jbHVtcElkICE9PSBqb2luZWRDbHVtcC5pZCkge1xuICAgICAgdGhpcy5hZGRNZW1iZXJUb0NsdW1wKGpvaW5lZENsdW1wLCBiKTtcbiAgICB9IGVsc2UgaWYgKHdhc1N0aWNreSAmJiBiLmNsdW1wSWQgPT09IG51bGwpIHtcbiAgICAgIC8vIEhpdHRpbmcgYW4gYWxyZWFkeS1zdGlja3kgbG9uZSBiYWN0ZXJpdW0gaW1tb2JpbGl6ZXMgaXQgaW50byBhIHNpemUtMSBjbHVtcFxuICAgICAgdGhpcy5jcmVhdGVDbHVtcChbYl0pO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgY3JlYXRlQ2x1bXAobWVtYmVyczogQmFjdGVyaXVtRW50aXR5W10pOiBDbHVtcEVudGl0eSB7XG4gICAgY29uc3QgaWQgPSB0aGlzLm5leHRDbHVtcElkKys7XG4gICAgY29uc3QgbGFiZWwgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoMCwgMCwgJycsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ0xpbGl0YU9uZSwgQ2hha3JhUGV0Y2gsIHNhbnMtc2VyaWYnLFxuICAgICAgICBmb250U2l6ZTogYCR7TWF0aC5yb3VuZCgxNCAqIHRoaXMudW5pdFNjYWxlKX1weGAsXG4gICAgICAgIGNvbG9yOiAnI2ZlZjA4YScsXG4gICAgICAgIHN0cm9rZTogJyMwMzIwMzgnLFxuICAgICAgICBzdHJva2VUaGlja25lc3M6IDQsXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUpXG4gICAgICAuc2V0RGVwdGgoMTYpO1xuXG4gICAgY29uc3QgY2x1bXA6IENsdW1wRW50aXR5ID0ge1xuICAgICAgaWQsXG4gICAgICBtZW1iZXJJZHM6IFtdLFxuICAgICAgeDogMCxcbiAgICAgIHk6IDAsXG4gICAgICBsYWJlbCxcbiAgICAgIHRhcmdldGVkQnlNYWNyb3BoYWdlOiBudWxsLFxuICAgICAgcHVsc2VQaGFzZTogMCxcbiAgICB9O1xuICAgIHRoaXMuY2x1bXBzLnB1c2goY2x1bXApO1xuXG4gICAgZm9yIChjb25zdCBtIG9mIG1lbWJlcnMpIHtcbiAgICAgIHRoaXMuYWRkTWVtYmVyVG9DbHVtcChjbHVtcCwgbSk7XG4gICAgfVxuICAgIHJldHVybiBjbHVtcDtcbiAgfVxuXG4gIHByaXZhdGUgYWRkTWVtYmVyVG9DbHVtcChjbHVtcDogQ2x1bXBFbnRpdHksIGI6IEJhY3Rlcml1bUVudGl0eSk6IHZvaWQge1xuICAgIGlmIChiLmNsdW1wSWQgPT09IGNsdW1wLmlkKSByZXR1cm47XG5cbiAgICAvLyBJZiBiIGJlbG9uZ2VkIHRvIGFub3RoZXIgY2x1bXAsIG1lcmdlIHRoYXQgY2x1bXAgaW50byB0aGlzIG9uZVxuICAgIGlmIChiLmNsdW1wSWQgIT09IG51bGwpIHtcbiAgICAgIGNvbnN0IG9sZElkeCA9IHRoaXMuY2x1bXBzLmZpbmRJbmRleCgoYykgPT4gYy5pZCA9PT0gYi5jbHVtcElkKTtcbiAgICAgIGlmIChvbGRJZHggIT09IC0xKSB7XG4gICAgICAgIGNvbnN0IG9sZCA9IHRoaXMuY2x1bXBzW29sZElkeF07XG4gICAgICAgIGZvciAoY29uc3QgbWlkIG9mIG9sZC5tZW1iZXJJZHMpIHtcbiAgICAgICAgICBjb25zdCBtYiA9IHRoaXMuYmFjdGVyaWEuZmluZCgoaXRlbSkgPT4gaXRlbS5pZCA9PT0gbWlkKTtcbiAgICAgICAgICBpZiAobWIpIHtcbiAgICAgICAgICAgIG1iLmNsdW1wSWQgPSBjbHVtcC5pZDtcbiAgICAgICAgICAgIGlmICghY2x1bXAubWVtYmVySWRzLmluY2x1ZGVzKG1pZCkpIGNsdW1wLm1lbWJlcklkcy5wdXNoKG1pZCk7XG4gICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICAgIG9sZC5sYWJlbC5kZXN0cm95KCk7XG4gICAgICAgIHRoaXMuY2x1bXBzLnNwbGljZShvbGRJZHgsIDEpO1xuICAgICAgfVxuICAgIH0gZWxzZSB7XG4gICAgICBiLmNsdW1wSWQgPSBjbHVtcC5pZDtcbiAgICAgIGlmICghY2x1bXAubWVtYmVySWRzLmluY2x1ZGVzKGIuaWQpKSB7XG4gICAgICAgIGNsdW1wLm1lbWJlcklkcy5wdXNoKGIuaWQpO1xuICAgICAgfVxuICAgIH1cblxuICAgIGIudnggPSAwO1xuICAgIGIudnkgPSAwO1xuICAgIHRoaXMucmVjb21wdXRlQ2x1bXBDZW50ZXIoY2x1bXApO1xuXG4gICAgaWYgKGNsdW1wLm1lbWJlcklkcy5sZW5ndGggPT09IDMpIHtcbiAgICAgIHRoaXMuc2hvd0Zsb2F0aW5nVGV4dChjbHVtcC54LCBjbHVtcC55IC0gMjYsICdHSUFOVCBDTFVNUCBcdTAwRDczIScsICcjNjdmM2ZmJywgMTcpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgcmVjb21wdXRlQ2x1bXBDZW50ZXIoY2x1bXA6IENsdW1wRW50aXR5KTogdm9pZCB7XG4gICAgbGV0IHN4ID0gMDtcbiAgICBsZXQgc3kgPSAwO1xuICAgIGxldCBjb3VudCA9IDA7XG4gICAgZm9yIChjb25zdCBpZCBvZiBjbHVtcC5tZW1iZXJJZHMpIHtcbiAgICAgIGNvbnN0IGIgPSB0aGlzLmJhY3RlcmlhLmZpbmQoKGl0ZW0pID0+IGl0ZW0uaWQgPT09IGlkKTtcbiAgICAgIGlmIChiKSB7XG4gICAgICAgIHN4ICs9IGIueDtcbiAgICAgICAgc3kgKz0gYi55O1xuICAgICAgICBjb3VudCsrO1xuICAgICAgfVxuICAgIH1cbiAgICBpZiAoY291bnQgPiAwKSB7XG4gICAgICBjbHVtcC54ID0gc3ggLyBjb3VudDtcbiAgICAgIGNsdW1wLnkgPSBzeSAvIGNvdW50O1xuICAgICAgY2x1bXAubGFiZWwuc2V0UG9zaXRpb24oY2x1bXAueCwgY2x1bXAueSAtIDMwICogdGhpcy51bml0U2NhbGUpO1xuICAgICAgY2x1bXAubGFiZWwuc2V0VGV4dChjb3VudCA+PSAzID8gYEdJQU5UIFx1MDBENyR7Y291bnR9IWAgOiBgQ0xVTVAgXHUwMEQ3JHtjb3VudH1gKTtcbiAgICAgIGNsdW1wLmxhYmVsLnNldENvbG9yKGNvdW50ID49IDMgPyAnI2ZlZjA4YScgOiAnIzY3ZjNmZicpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlQmFjdGVyaWFBbmRDbHVtcHMoZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IHB1bGxSYWRpdXMgPSAxNzUgKiB0aGlzLnVuaXRTY2FsZTtcbiAgICBjb25zdCBzbmFwRGlzdCA9IDU2ICogdGhpcy51bml0U2NhbGU7XG5cbiAgICAvLyBNZXJnZSBuZWFyYnkgY2x1bXBzIHRvZ2V0aGVyIHNvIHBsYXllcnMgZm9ybSBHaWFudCBDbHVzdGVycyAoMyspIGZsdWlkbHlcbiAgICBjb25zdCBjbHVtcE1lcmdlRGlzdCA9IDE1NSAqIHRoaXMudW5pdFNjYWxlO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgdGhpcy5jbHVtcHMubGVuZ3RoOyBpKyspIHtcbiAgICAgIGZvciAobGV0IGogPSBpICsgMTsgaiA8IHRoaXMuY2x1bXBzLmxlbmd0aDsgaisrKSB7XG4gICAgICAgIGNvbnN0IGMxID0gdGhpcy5jbHVtcHNbaV07XG4gICAgICAgIGNvbnN0IGMyID0gdGhpcy5jbHVtcHNbal07XG4gICAgICAgIGlmIChNYXRoLmh5cG90KGMxLnggLSBjMi54LCBjMS55IC0gYzIueSkgPD0gY2x1bXBNZXJnZURpc3QpIHtcbiAgICAgICAgICBjb25zdCBtZW1iZXJJZCA9IGMyLm1lbWJlcklkc1swXTtcbiAgICAgICAgICBjb25zdCBtZW1iZXIgPSB0aGlzLmJhY3RlcmlhLmZpbmQoKGIpID0+IGIuaWQgPT09IG1lbWJlcklkKTtcbiAgICAgICAgICBpZiAobWVtYmVyKSB7XG4gICAgICAgICAgICB0aGlzLmFkZE1lbWJlclRvQ2x1bXAoYzEsIG1lbWJlcik7XG4gICAgICAgICAgICBqLS07XG4gICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuXG4gICAgZm9yIChjb25zdCBiIG9mIHRoaXMuYmFjdGVyaWEpIHtcbiAgICAgIGIuc3dpbVBoYXNlICs9IGR0ICogNC41O1xuXG4gICAgICBpZiAoYi5jbHVtcElkICE9PSBudWxsKSB7XG4gICAgICAgIC8vIFB1bGwgZ2VudGx5IHRvd2FyZCBjbHVtcCBjZW50ZXIgc28gbWVtYmVycyBzaXQgc251Z2x5IGdsdWVkIHRvZ2V0aGVyXG4gICAgICAgIGNvbnN0IGNsdW1wID0gdGhpcy5jbHVtcHMuZmluZCgoYykgPT4gYy5pZCA9PT0gYi5jbHVtcElkKTtcbiAgICAgICAgaWYgKGNsdW1wKSB7XG4gICAgICAgICAgY29uc3QgZHggPSBjbHVtcC54IC0gYi54O1xuICAgICAgICAgIGNvbnN0IGR5ID0gY2x1bXAueSAtIGIueTtcbiAgICAgICAgICBjb25zdCBkID0gTWF0aC5oeXBvdChkeCwgZHkpO1xuICAgICAgICAgIGlmIChkID4gMjQgKiB0aGlzLnVuaXRTY2FsZSkge1xuICAgICAgICAgICAgYi54ICs9IChkeCAvIGQpICogOTAgKiBkdDtcbiAgICAgICAgICAgIGIueSArPSAoZHkgLyBkKSAqIDkwICogZHQ7XG4gICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICB9IGVsc2Uge1xuICAgICAgICAvLyBGcmVlLXN3aW1taW5nIG9yIHN0aWNreS1kcmlmdGluZyBiYWN0ZXJpdW1cbiAgICAgICAgaWYgKGIuc3RpY2t5KSB7XG4gICAgICAgICAgLy8gR2VudGx5IGF0dHJhY3QgdG93YXJkIG5lYXJlc3Qgc3RpY2t5IGJhY3Rlcml1bSBvciBjbHVtcFxuICAgICAgICAgIGZvciAoY29uc3Qgb3RoZXIgb2YgdGhpcy5iYWN0ZXJpYSkge1xuICAgICAgICAgICAgaWYgKG90aGVyLmlkID09PSBiLmlkIHx8ICFvdGhlci5zdGlja3kpIGNvbnRpbnVlO1xuICAgICAgICAgICAgY29uc3QgZHggPSBvdGhlci54IC0gYi54O1xuICAgICAgICAgICAgY29uc3QgZHkgPSBvdGhlci55IC0gYi55O1xuICAgICAgICAgICAgY29uc3QgZCA9IE1hdGguaHlwb3QoZHgsIGR5KTtcbiAgICAgICAgICAgIGlmIChkIDwgcHVsbFJhZGl1cyAmJiBkID4gMSkge1xuICAgICAgICAgICAgICBiLnggKz0gKGR4IC8gZCkgKiA3NSAqIGR0O1xuICAgICAgICAgICAgICBiLnkgKz0gKGR5IC8gZCkgKiA3NSAqIGR0O1xuICAgICAgICAgICAgICBpZiAoZCA8PSBzbmFwRGlzdCkge1xuICAgICAgICAgICAgICAgIGlmIChvdGhlci5jbHVtcElkICE9PSBudWxsKSB7XG4gICAgICAgICAgICAgICAgICBjb25zdCBjbHVtcCA9IHRoaXMuY2x1bXBzLmZpbmQoKGMpID0+IGMuaWQgPT09IG90aGVyLmNsdW1wSWQpO1xuICAgICAgICAgICAgICAgICAgaWYgKGNsdW1wKSB0aGlzLmFkZE1lbWJlclRvQ2x1bXAoY2x1bXAsIGIpO1xuICAgICAgICAgICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICAgICAgICB0aGlzLmNyZWF0ZUNsdW1wKFtvdGhlciwgYl0pO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICBicmVhaztcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICAgIH1cbiAgICAgICAgfVxuXG4gICAgICAgIGIueCArPSBiLnZ4ICogZHQ7XG4gICAgICAgIGIueSArPSAoYi52eSArIE1hdGguc2luKGIuc3dpbVBoYXNlKSAqIChiLnN0aWNreSA/IDYgOiAyNCkgKiB0aGlzLnVuaXRTY2FsZSkgKiBkdDtcblxuICAgICAgICAvLyBCb3VuY2UgY2xlYW5seSBpbnNpZGUgdXBwZXItbWlkIGFyZW5hXG4gICAgICAgIGlmIChiLnggPCB0aGlzLmJvdW5kcy5sZWZ0ICsgMjYgKiB0aGlzLnVuaXRTY2FsZSkge1xuICAgICAgICAgIGIueCA9IHRoaXMuYm91bmRzLmxlZnQgKyAyNiAqIHRoaXMudW5pdFNjYWxlO1xuICAgICAgICAgIGIudnggPSBNYXRoLmFicyhiLnZ4KTtcbiAgICAgICAgICBiLnNwcml0ZS5zZXRGbGlwWChmYWxzZSk7XG4gICAgICAgIH0gZWxzZSBpZiAoYi54ID4gdGhpcy5ib3VuZHMucmlnaHQgLSAyNiAqIHRoaXMudW5pdFNjYWxlKSB7XG4gICAgICAgICAgYi54ID0gdGhpcy5ib3VuZHMucmlnaHQgLSAyNiAqIHRoaXMudW5pdFNjYWxlO1xuICAgICAgICAgIGIudnggPSAtTWF0aC5hYnMoYi52eCk7XG4gICAgICAgICAgYi5zcHJpdGUuc2V0RmxpcFgodHJ1ZSk7XG4gICAgICAgIH1cblxuICAgICAgICBjb25zdCBtaW5ZID0gdGhpcy5ib3VuZHMudG9wICsgMzAgKiB0aGlzLnVuaXRTY2FsZTtcbiAgICAgICAgY29uc3QgbWF4WSA9IHRoaXMuYm91bmRzLnRvcCArIHRoaXMuYm91bmRzLmhlaWdodCAqIDAuNjg7XG4gICAgICAgIGlmIChiLnkgPCBtaW5ZKSB7XG4gICAgICAgICAgYi55ID0gbWluWTtcbiAgICAgICAgICBiLnZ5ID0gTWF0aC5hYnMoYi52eSk7XG4gICAgICAgIH0gZWxzZSBpZiAoYi55ID4gbWF4WSkge1xuICAgICAgICAgIGIueSA9IG1heFk7XG4gICAgICAgICAgYi52eSA9IC1NYXRoLmFicyhiLnZ5KTtcbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICBiLnNwcml0ZS5zZXRQb3NpdGlvbihiLngsIGIueSk7XG4gICAgICBiLnNwcml0ZS5zZXRSb3RhdGlvbihNYXRoLnNpbihiLnN3aW1QaGFzZSkgKiAoYi5jbHVtcElkICE9PSBudWxsID8gMC4wNSA6IDAuMTQpKTtcbiAgICAgIGlmIChiLmF0dGFjaGVkQW50aWJvZHkpIHtcbiAgICAgICAgYi5hdHRhY2hlZEFudGlib2R5LnNldFBvc2l0aW9uKGIueCwgYi55IC0gMTQgKiB0aGlzLnVuaXRTY2FsZSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgZm9yIChjb25zdCBjIG9mIHRoaXMuY2x1bXBzKSB7XG4gICAgICBjLnB1bHNlUGhhc2UgKz0gZHQgKiA0LjI7XG4gICAgICB0aGlzLnJlY29tcHV0ZUNsdW1wQ2VudGVyKGMpO1xuICAgIH1cbiAgfVxuXG4gIC8vIC0tLSBGcmllbmRseSBNYWNyb3BoYWdlcyAmIEdpYW50IENsdXN0ZXIgU2hvY2t3YXZlcyAtLS1cblxuICBwcml2YXRlIHVwZGF0ZU1hY3JvcGhhZ2VzKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBmb3IgKGNvbnN0IG0gb2YgdGhpcy5tYWNyb3BoYWdlcykge1xuICAgICAgbS5wYXRyb2xQaGFzZSArPSBkdCAqIDEuNDtcbiAgICAgIGlmIChtLmVhdFB1bHNlID4gMCkge1xuICAgICAgICBtLmVhdFB1bHNlID0gTWF0aC5tYXgoMCwgbS5lYXRQdWxzZSAtIGR0ICogMyk7XG4gICAgICB9XG5cbiAgICAgIGxldCB0YXJnZXRYID0gbS5ob21lWCArIE1hdGguc2luKG0ucGF0cm9sUGhhc2UpICogMjggKiB0aGlzLnVuaXRTY2FsZTtcbiAgICAgIGxldCB0YXJnZXRZID0gbS5ob21lWSArIE1hdGguY29zKG0ucGF0cm9sUGhhc2UgKiAwLjgpICogNDYgKiB0aGlzLnVuaXRTY2FsZTtcbiAgICAgIGxldCBzcGVlZCA9IDk1ICogdGhpcy51bml0U2NhbGU7XG5cbiAgICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnKSB7XG4gICAgICAgIC8vIFZhbGlkYXRlIGV4aXN0aW5nIHRhcmdldCBjbHVtcFxuICAgICAgICBsZXQgdGFyZ2V0Q2x1bXAgPSBtLnRhcmdldENsdW1wSWQgIT09IG51bGxcbiAgICAgICAgICA/IHRoaXMuY2x1bXBzLmZpbmQoKGMpID0+IGMuaWQgPT09IG0udGFyZ2V0Q2x1bXBJZCkgPz8gbnVsbFxuICAgICAgICAgIDogbnVsbDtcblxuICAgICAgICBpZiAoIXRhcmdldENsdW1wKSB7XG4gICAgICAgICAgbS50YXJnZXRDbHVtcElkID0gbnVsbDtcbiAgICAgICAgICAvLyBQaWNrIHRoZSBsYXJnZXN0IHVuY2xhaW1lZCBjbHVtcCAocHJlZmVyIEdpYW50IENsdXN0ZXJzISlcbiAgICAgICAgICBsZXQgYmVzdENsdW1wOiBDbHVtcEVudGl0eSB8IG51bGwgPSBudWxsO1xuICAgICAgICAgIGZvciAoY29uc3QgYyBvZiB0aGlzLmNsdW1wcykge1xuICAgICAgICAgICAgaWYgKGMudGFyZ2V0ZWRCeU1hY3JvcGhhZ2UgIT09IG51bGwgJiYgYy50YXJnZXRlZEJ5TWFjcm9waGFnZSAhPT0gbS5pZCkgY29udGludWU7XG4gICAgICAgICAgICBpZiAoIWJlc3RDbHVtcCB8fCBjLm1lbWJlcklkcy5sZW5ndGggPiBiZXN0Q2x1bXAubWVtYmVySWRzLmxlbmd0aCkge1xuICAgICAgICAgICAgICBiZXN0Q2x1bXAgPSBjO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH1cbiAgICAgICAgICBpZiAoYmVzdENsdW1wKSB7XG4gICAgICAgICAgICB0YXJnZXRDbHVtcCA9IGJlc3RDbHVtcDtcbiAgICAgICAgICAgIG0udGFyZ2V0Q2x1bXBJZCA9IGJlc3RDbHVtcC5pZDtcbiAgICAgICAgICAgIGJlc3RDbHVtcC50YXJnZXRlZEJ5TWFjcm9waGFnZSA9IG0uaWQ7XG4gICAgICAgICAgfVxuICAgICAgICB9XG5cbiAgICAgICAgaWYgKHRhcmdldENsdW1wKSB7XG4gICAgICAgICAgdGFyZ2V0WCA9IHRhcmdldENsdW1wLng7XG4gICAgICAgICAgdGFyZ2V0WSA9IHRhcmdldENsdW1wLnk7XG4gICAgICAgICAgc3BlZWQgPSAodGFyZ2V0Q2x1bXAubWVtYmVySWRzLmxlbmd0aCA+PSAzID8gMjU1IDogMTk1KSAqIHRoaXMudW5pdFNjYWxlO1xuXG4gICAgICAgICAgY29uc3QgZGlzdCA9IE1hdGguaHlwb3QodGFyZ2V0WCAtIG0ueCwgdGFyZ2V0WSAtIG0ueSk7XG4gICAgICAgICAgaWYgKGRpc3QgPD0gMzAgKiB0aGlzLnVuaXRTY2FsZSkge1xuICAgICAgICAgICAgdGhpcy5lbmd1bGZDbHVtcChtLCB0YXJnZXRDbHVtcCk7XG4gICAgICAgICAgICBtLnRhcmdldENsdW1wSWQgPSBudWxsO1xuICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICBjb25zdCBkeCA9IHRhcmdldFggLSBtLng7XG4gICAgICBjb25zdCBkeSA9IHRhcmdldFkgLSBtLnk7XG4gICAgICBjb25zdCBkaXN0ID0gTWF0aC5tYXgoMSwgTWF0aC5oeXBvdChkeCwgZHkpKTtcbiAgICAgIGNvbnN0IHN0ZXAgPSBNYXRoLm1pbihkaXN0LCBzcGVlZCAqIGR0KTtcbiAgICAgIG0ueCArPSAoZHggLyBkaXN0KSAqIHN0ZXA7XG4gICAgICBtLnkgKz0gKGR5IC8gZGlzdCkgKiBzdGVwO1xuXG4gICAgICBtLnNwcml0ZS5zZXRQb3NpdGlvbihtLngsIG0ueSk7XG4gICAgICBjb25zdCBiYXNlU2NhbGUgPSAwLjMxICogdGhpcy51bml0U2NhbGU7XG4gICAgICBjb25zdCB3b2JibGUgPSAxICsgTWF0aC5zaW4obS5wYXRyb2xQaGFzZSAqIDIuMikgKiAwLjA0ICsgbS5lYXRQdWxzZSAqIDAuMjI7XG4gICAgICBtLnNwcml0ZS5zZXRTY2FsZShiYXNlU2NhbGUgKiB3b2JibGUsIGJhc2VTY2FsZSAqICgyIC0gd29iYmxlKSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBlbmd1bGZDbHVtcChtOiBNYWNyb3BoYWdlRW50aXR5LCBjbHVtcDogQ2x1bXBFbnRpdHkpOiB2b2lkIHtcbiAgICBjb25zdCBjb3VudCA9IGNsdW1wLm1lbWJlcklkcy5sZW5ndGg7XG4gICAgY29uc3QgY3ggPSBjbHVtcC54O1xuICAgIGNvbnN0IGN5ID0gY2x1bXAueTtcblxuICAgIG0uZWF0UHVsc2UgPSAxLjA7XG4gICAgdGhpcy5idW1wQ29tYm8oKTtcblxuICAgIC8vIFJlbW92ZSBjbHVtcGVkIGJhY3RlcmlhXG4gICAgZm9yIChjb25zdCBpZCBvZiBjbHVtcC5tZW1iZXJJZHMpIHtcbiAgICAgIGNvbnN0IGlkeCA9IHRoaXMuYmFjdGVyaWEuZmluZEluZGV4KChiKSA9PiBiLmlkID09PSBpZCk7XG4gICAgICBpZiAoaWR4ICE9PSAtMSkge1xuICAgICAgICBjb25zdCBiID0gdGhpcy5iYWN0ZXJpYVtpZHhdO1xuICAgICAgICBiLmF0dGFjaGVkQW50aWJvZHk/LmRlc3Ryb3koKTtcbiAgICAgICAgYi5zcHJpdGUuZGVzdHJveSgpO1xuICAgICAgICB0aGlzLmJhY3RlcmlhLnNwbGljZShpZHgsIDEpO1xuICAgICAgfVxuICAgIH1cblxuICAgIGNvbnN0IGNJZHggPSB0aGlzLmNsdW1wcy5maW5kSW5kZXgoKGMpID0+IGMuaWQgPT09IGNsdW1wLmlkKTtcbiAgICBpZiAoY0lkeCAhPT0gLTEpIHtcbiAgICAgIHRoaXMuY2x1bXBzW2NJZHhdLmxhYmVsLmRlc3Ryb3koKTtcbiAgICAgIHRoaXMuY2x1bXBzLnNwbGljZShjSWR4LCAxKTtcbiAgICB9XG5cbiAgICBjb25zdCBwdHMgPSAxNDAgKiBjb3VudCAqIHRoaXMuY29tYm87XG4gICAgdGhpcy5hZGRTY29yZShwdHMsIGN4LCBjeSwgYENMRUFOVVAgXHUwMEQ3JHtjb3VudH0gKyR7cHRzfWApO1xuICAgIHRoaXMuc3Bhd25QYXJ0aWNsZXMoY3gsIGN5LCAweGEzZTYzNSwgMTIgKyBjb3VudCAqIDMsIDE3NSk7XG4gICAgdGhpcy5hdWRpbz8ucGxheU1hY3JvcGhhZ2UoKTtcblxuICAgIC8vIEdpYW50IENsdXN0ZXIgKDMrIGJhY3RlcmlhKSB0cmlnZ2VycyBBR0dMVVRJTkFUSU9OIFNIT0NLV0FWRSArIHJlZmlsbHMgU3BlY2lhbCBBbW1vIVxuICAgIGlmIChjb3VudCA+PSAzKSB7XG4gICAgICB0aGlzLnRyaWdnZXJDbHVzdGVyU2hvY2t3YXZlKGN4LCBjeSwgY291bnQpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgdHJpZ2dlckNsdXN0ZXJTaG9ja3dhdmUoeDogbnVtYmVyLCB5OiBudW1iZXIsIGNsdW1wU2l6ZTogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5zaG9ja3dhdmVzVHJpZ2dlcmVkKys7XG4gICAgY29uc3QgbWF4UmFkaXVzID0gKDIxMCArIChjbHVtcFNpemUgLSAzKSAqIDM1KSAqIHRoaXMudW5pdFNjYWxlO1xuXG4gICAgdGhpcy5zaG9ja3dhdmVzLnB1c2goe1xuICAgICAgeCxcbiAgICAgIHksXG4gICAgICByYWRpdXM6IDE2LFxuICAgICAgbWF4UmFkaXVzLFxuICAgICAgYWxwaGE6IDEsXG4gICAgICBjb2xvcjogMHgyMmY1ZmYsXG4gICAgfSk7XG4gICAgdGhpcy5zaG9ja3dhdmVzLnB1c2goe1xuICAgICAgeCxcbiAgICAgIHksXG4gICAgICByYWRpdXM6IDgsXG4gICAgICBtYXhSYWRpdXM6IG1heFJhZGl1cyAqIDAuODIsXG4gICAgICBhbHBoYTogMC45NSxcbiAgICAgIGNvbG9yOiAweGZlZjA4YSxcbiAgICB9KTtcblxuICAgIC8vIFJlZmlsbCBTcGVjaWFsIFBsYXNtYSBXYXZlIGFtbW8hXG4gICAgaWYgKHRoaXMuc3BlY2lhbEFtbW8gPCB0aGlzLm1heFNwZWNpYWxBbW1vKSB7XG4gICAgICB0aGlzLnNwZWNpYWxBbW1vKys7XG4gICAgfVxuXG4gICAgdGhpcy5zaG93RmxvYXRpbmdUZXh0KHgsIHkgLSAzNCwgJ1NIT0NLV0FWRSEgKzEgUExBU01BIFdBVkUnLCAnI2ZlZjA4YScsIDIwKTtcbiAgICB0aGlzLnNwYXduUGFydGljbGVzKHgsIHksIDB4MjJmNWZmLCAyNiwgMjgwKTtcbiAgICB0aGlzLnNwYXduUGFydGljbGVzKHgsIHksIDB4ZmVmMDhhLCAxNiwgMjQwKTtcbiAgICB0aGlzLmNhbWVyYXMubWFpbi5zaGFrZSgyMDAsIDAuMDA5KTtcbiAgICB0aGlzLmF1ZGlvPy5wbGF5U2hvY2t3YXZlKCk7XG4gICAgdHJ5IHtcbiAgICAgIG5hdmlnYXRvci52aWJyYXRlPy4oMzUpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gaWdub3JlXG4gICAgfVxuXG4gICAgLy8gUG9wIG5lYXJieSB2aXJ1c2VzIChldmVuIE11dGF0ZWQgVmlydXNlcyEpIGFuZCBnbHVlIG5lYXJieSBiYWN0ZXJpYVxuICAgIGZvciAobGV0IGkgPSB0aGlzLnZpcnVzZXMubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IHYgPSB0aGlzLnZpcnVzZXNbaV07XG4gICAgICBpZiAoTWF0aC5oeXBvdCh2LnggLSB4LCB2LnkgLSB5KSA8PSBtYXhSYWRpdXMpIHtcbiAgICAgICAgdGhpcy5uZXV0cmFsaXplVmlydXMoaSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgZm9yIChjb25zdCBiIG9mIHRoaXMuYmFjdGVyaWEpIHtcbiAgICAgIGlmICghYi5zdGlja3kgJiYgTWF0aC5oeXBvdChiLnggLSB4LCBiLnkgLSB5KSA8PSBtYXhSYWRpdXMpIHtcbiAgICAgICAgdGhpcy50YWdCYWN0ZXJpdW0oYik7XG4gICAgICB9XG4gICAgfVxuXG4gICAgdGhpcy5lbWl0SHVkKCk7XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZVNob2Nrd2F2ZXMoZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGZvciAobGV0IGkgPSB0aGlzLnNob2Nrd2F2ZXMubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IHN3ID0gdGhpcy5zaG9ja3dhdmVzW2ldO1xuICAgICAgc3cucmFkaXVzICs9IChzdy5tYXhSYWRpdXMgLSBzdy5yYWRpdXMpICogTWF0aC5taW4oMSwgZHQgKiA4LjUpICsgMTQwICogZHQ7XG4gICAgICBzdy5hbHBoYSAtPSBkdCAqIDEuNjU7XG4gICAgICBpZiAoc3cuYWxwaGEgPD0gMCB8fCBzdy5yYWRpdXMgPj0gc3cubWF4UmFkaXVzKSB7XG4gICAgICAgIHRoaXMuc2hvY2t3YXZlcy5zcGxpY2UoaSwgMSk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBzcGF3blBhcnRpY2xlcyh4OiBudW1iZXIsIHk6IG51bWJlciwgY29sb3I6IG51bWJlciwgY291bnQ6IG51bWJlciwgbWF4U3BlZWQ6IG51bWJlcik6IHZvaWQge1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgY291bnQ7IGkrKykge1xuICAgICAgY29uc3QgYW5nID0gTWF0aC5yYW5kb20oKSAqIE1hdGguUEkgKiAyO1xuICAgICAgY29uc3Qgc3BkID0gKDAuMyArIE1hdGgucmFuZG9tKCkgKiAwLjcpICogbWF4U3BlZWQ7XG4gICAgICBjb25zdCBsaWZlID0gMC4yOCArIE1hdGgucmFuZG9tKCkgKiAwLjM0O1xuICAgICAgdGhpcy5wYXJ0aWNsZXMucHVzaCh7XG4gICAgICAgIHgsXG4gICAgICAgIHksXG4gICAgICAgIHZ4OiBNYXRoLmNvcyhhbmcpICogc3BkLFxuICAgICAgICB2eTogTWF0aC5zaW4oYW5nKSAqIHNwZCxcbiAgICAgICAgcmFkaXVzOiAoMi41ICsgTWF0aC5yYW5kb20oKSAqIDQuNSkgKiB0aGlzLnVuaXRTY2FsZSxcbiAgICAgICAgY29sb3IsXG4gICAgICAgIGxpZmUsXG4gICAgICAgIG1heExpZmU6IGxpZmUsXG4gICAgICB9KTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZVBhcnRpY2xlcyhkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgZm9yIChsZXQgaSA9IHRoaXMucGFydGljbGVzLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCBwID0gdGhpcy5wYXJ0aWNsZXNbaV07XG4gICAgICBwLmxpZmUgLT0gZHQ7XG4gICAgICBwLnggKz0gcC52eCAqIGR0O1xuICAgICAgcC55ICs9IHAudnkgKiBkdDtcbiAgICAgIHAudnggKj0gMC45NDtcbiAgICAgIHAudnkgKj0gMC45NDtcbiAgICAgIGlmIChwLmxpZmUgPD0gMCkge1xuICAgICAgICB0aGlzLnBhcnRpY2xlcy5zcGxpY2UoaSwgMSk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgLy8gLS0tIFJlbmRlcmluZyBWZWN0b3IgRWZmZWN0cyAmIFBoeXNpY3MgVHJhamVjdG9yeSBBcmMgLS0tXG5cbiAgcHJpdmF0ZSByZW5kZXJFZmZlY3RzKCk6IHZvaWQge1xuICAgIGNvbnN0IGcgPSB0aGlzLmZ4R3JhcGhpY3M7XG4gICAgZy5jbGVhcigpO1xuXG4gICAgLy8gQW1iaWVudCBidWJibGVzXG4gICAgZm9yIChjb25zdCBiIG9mIHRoaXMuYnViYmxlcykge1xuICAgICAgZy5maWxsU3R5bGUoMHg3ZWU4ZmEsIGIuYWxwaGEpO1xuICAgICAgZy5maWxsQ2lyY2xlKGIueCwgYi55LCBiLnJhZGl1cyk7XG4gICAgICBnLmxpbmVTdHlsZSgxLCAweGUwZmFmZiwgYi5hbHBoYSAqIDAuOSk7XG4gICAgICBnLnN0cm9rZUNpcmNsZShiLngsIGIueSwgYi5yYWRpdXMpO1xuICAgIH1cblxuICAgIC8vIFN1YnRsZSBnbG93aW5nIHJpY29jaGV0IHdhbGwgcmFpbHMgYWxvbmcgbGVmdCAmIHJpZ2h0IGFyZW5hIGJvdW5kYXJpZXNcbiAgICBnLmxpbmVTdHlsZSgzLCAweDIyZjVmZiwgMC4yNCk7XG4gICAgZy5iZWdpblBhdGgoKTtcbiAgICBnLm1vdmVUbyh0aGlzLmJvdW5kcy5sZWZ0LCB0aGlzLmJvdW5kcy50b3AgKyAxMik7XG4gICAgZy5saW5lVG8odGhpcy5ib3VuZHMubGVmdCwgdGhpcy5ib3VuZHMuYm90dG9tIC0gMTgpO1xuICAgIGcubW92ZVRvKHRoaXMuYm91bmRzLnJpZ2h0LCB0aGlzLmJvdW5kcy50b3AgKyAxMik7XG4gICAgZy5saW5lVG8odGhpcy5ib3VuZHMucmlnaHQsIHRoaXMuYm91bmRzLmJvdHRvbSAtIDE4KTtcbiAgICBnLnN0cm9rZVBhdGgoKTtcblxuICAgIC8vIFN0aWNreSBiYWN0ZXJpYSBhdXJhcyAmIEFnZ2x1dGluYXRpb24gQ2x1bXAgZ2x1ZSBicmlkZ2VzXG4gICAgZm9yIChjb25zdCBiIG9mIHRoaXMuYmFjdGVyaWEpIHtcbiAgICAgIGlmIChiLnN0aWNreSkge1xuICAgICAgICBnLmZpbGxTdHlsZSgweDIyZjVmZiwgMC4yKTtcbiAgICAgICAgZy5maWxsQ2lyY2xlKGIueCwgYi55LCBiLnJhZGl1cyAqIDEuMjgpO1xuICAgICAgICBnLmxpbmVTdHlsZSgyLCAweDY3ZjNmZiwgMC41NSk7XG4gICAgICAgIGcuc3Ryb2tlQ2lyY2xlKGIueCwgYi55LCBiLnJhZGl1cyAqIDEuMjgpO1xuICAgICAgfVxuICAgIH1cblxuICAgIGZvciAoY29uc3QgYyBvZiB0aGlzLmNsdW1wcykge1xuICAgICAgY29uc3QgbWVtYmVycyA9IGMubWVtYmVySWRzXG4gICAgICAgIC5tYXAoKGlkKSA9PiB0aGlzLmJhY3RlcmlhLmZpbmQoKGIpID0+IGIuaWQgPT09IGlkKSlcbiAgICAgICAgLmZpbHRlcigoYik6IGIgaXMgQmFjdGVyaXVtRW50aXR5ID0+IEJvb2xlYW4oYikpO1xuXG4gICAgICBjb25zdCBpc0dpYW50ID0gbWVtYmVycy5sZW5ndGggPj0gMztcbiAgICAgIGNvbnN0IHB1bHNlID0gMSArIE1hdGguc2luKGMucHVsc2VQaGFzZSkgKiAwLjA4O1xuICAgICAgZy5maWxsU3R5bGUoaXNHaWFudCA/IDB4ZmVmMDhhIDogMHgyMmY1ZmYsIGlzR2lhbnQgPyAwLjE2IDogMC4xMik7XG4gICAgICBnLmZpbGxDaXJjbGUoYy54LCBjLnksICgzMCArIG1lbWJlcnMubGVuZ3RoICogOSkgKiB0aGlzLnVuaXRTY2FsZSAqIHB1bHNlKTtcbiAgICAgIGcubGluZVN0eWxlKDIuNSwgaXNHaWFudCA/IDB4ZmVmMDhhIDogMHg2N2YzZmYsIDAuNjUpO1xuICAgICAgZy5zdHJva2VDaXJjbGUoYy54LCBjLnksICgzMCArIG1lbWJlcnMubGVuZ3RoICogOSkgKiB0aGlzLnVuaXRTY2FsZSAqIHB1bHNlKTtcblxuICAgICAgLy8gRHJhdyBnbG93aW5nIGN5YW4gYW50aWJvZHkgZ2x1ZSB0ZXRoZXJzIGJldHdlZW4gY2x1bXBlZCBiYWN0ZXJpYVxuICAgICAgZy5saW5lU3R5bGUoMywgMHg2N2YzZmYsIDAuODUpO1xuICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBtZW1iZXJzLmxlbmd0aDsgaSsrKSB7XG4gICAgICAgIGZvciAobGV0IGogPSBpICsgMTsgaiA8IG1lbWJlcnMubGVuZ3RoOyBqKyspIHtcbiAgICAgICAgICBnLmJlZ2luUGF0aCgpO1xuICAgICAgICAgIGcubW92ZVRvKG1lbWJlcnNbaV0ueCwgbWVtYmVyc1tpXS55KTtcbiAgICAgICAgICBnLmxpbmVUbyhtZW1iZXJzW2pdLngsIG1lbWJlcnNbal0ueSk7XG4gICAgICAgICAgZy5zdHJva2VQYXRoKCk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBNdXRhdGVkIHZpcnVzIGdvbGRlbiBzaGllbGQgYXJjIHZpc3VhbCBjdWVcbiAgICBmb3IgKGNvbnN0IHYgb2YgdGhpcy52aXJ1c2VzKSB7XG4gICAgICBpZiAodi5tdXRhbnQpIHtcbiAgICAgICAgZy5saW5lU3R5bGUoNCwgMHhmYmJmMjQsIDAuNzIpO1xuICAgICAgICBnLmJlZ2luUGF0aCgpO1xuICAgICAgICBnLmFyYyh2LngsIHYueSwgdi5yYWRpdXMgKyA1ICogdGhpcy51bml0U2NhbGUsIDAuMzUsIE1hdGguUEkgLSAwLjM1LCBmYWxzZSk7XG4gICAgICAgIGcuc3Ryb2tlUGF0aCgpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIEFudGlib2R5IHNob3QgZ2xvd2luZyB0cmFpbHNcbiAgICBmb3IgKGNvbnN0IHMgb2YgdGhpcy5zaG90cykge1xuICAgICAgaWYgKHMuaXNTcGVjaWFsKSB7XG4gICAgICAgIGcuZmlsbFN0eWxlKDB4ZmVmMDhhLCAwLjIyKTtcbiAgICAgICAgZy5maWxsQ2lyY2xlKHMueCwgcy55LCAxOCAqIHRoaXMudW5pdFNjYWxlKTtcbiAgICAgICAgZy5saW5lU3R5bGUoMiwgMHhmZWYwOGEsIDAuNzIpO1xuICAgICAgICBnLnN0cm9rZUNpcmNsZShzLngsIHMueSwgMTggKiB0aGlzLnVuaXRTY2FsZSk7XG4gICAgICB9XG4gICAgICBpZiAocy50cmFpbC5sZW5ndGggPCAyKSBjb250aW51ZTtcbiAgICAgIGNvbnN0IGNvbG9yID0gcy5pc1NwZWNpYWwgPyAweGZlZjA4YSA6IDB4MjJmNWZmO1xuICAgICAgZm9yIChsZXQgaSA9IDE7IGkgPCBzLnRyYWlsLmxlbmd0aDsgaSsrKSB7XG4gICAgICAgIGNvbnN0IGFscGhhID0gKGkgLyBzLnRyYWlsLmxlbmd0aCkgKiAwLjY1O1xuICAgICAgICBnLmxpbmVTdHlsZSgocy5pc1NwZWNpYWwgPyA1IDogMykgKiB0aGlzLnVuaXRTY2FsZSwgY29sb3IsIGFscGhhKTtcbiAgICAgICAgZy5iZWdpblBhdGgoKTtcbiAgICAgICAgZy5tb3ZlVG8ocy50cmFpbFtpIC0gMV0ueCwgcy50cmFpbFtpIC0gMV0ueSk7XG4gICAgICAgIGcubGluZVRvKHMudHJhaWxbaV0ueCwgcy50cmFpbFtpXS55KTtcbiAgICAgICAgZy5zdHJva2VQYXRoKCk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gU2hvY2t3YXZlIHJpbmdzXG4gICAgZm9yIChjb25zdCBzdyBvZiB0aGlzLnNob2Nrd2F2ZXMpIHtcbiAgICAgIGcubGluZVN0eWxlKDYgKiB0aGlzLnVuaXRTY2FsZSwgc3cuY29sb3IsIE1hdGgubWF4KDAsIHN3LmFscGhhKSk7XG4gICAgICBnLnN0cm9rZUNpcmNsZShzdy54LCBzdy55LCBzdy5yYWRpdXMpO1xuICAgICAgZy5maWxsU3R5bGUoc3cuY29sb3IsIE1hdGgubWF4KDAsIHN3LmFscGhhICogMC4xMikpO1xuICAgICAgZy5maWxsQ2lyY2xlKHN3LngsIHN3LnksIHN3LnJhZGl1cyk7XG4gICAgfVxuXG4gICAgLy8gSnVpY2UgcGFydGljbGVzXG4gICAgZm9yIChjb25zdCBwIG9mIHRoaXMucGFydGljbGVzKSB7XG4gICAgICBjb25zdCBhID0gTWF0aC5tYXgoMCwgcC5saWZlIC8gcC5tYXhMaWZlKTtcbiAgICAgIGcuZmlsbFN0eWxlKHAuY29sb3IsIGEpO1xuICAgICAgZy5maWxsQ2lyY2xlKHAueCwgcC55LCBwLnJhZGl1cyAqIGEpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyVHJhamVjdG9yeVByZXZpZXcoKTogdm9pZCB7XG4gICAgY29uc3QgZyA9IHRoaXMuYWltR3JhcGhpY3M7XG4gICAgZy5jbGVhcigpO1xuXG4gICAgY29uc3QgYmFycmVsTGVuID0gNDYgKiB0aGlzLnVuaXRTY2FsZTtcbiAgICBjb25zdCBzdGFydFggPSB0aGlzLmJvdW5kcy5jYW5ub25YICsgTWF0aC5jb3ModGhpcy5haW1BbmdsZSkgKiBiYXJyZWxMZW47XG4gICAgY29uc3Qgc3RhcnRZID0gdGhpcy5ib3VuZHMuY2Fubm9uWSArIE1hdGguc2luKHRoaXMuYWltQW5nbGUpICogYmFycmVsTGVuO1xuICAgIGNvbnN0IHNwZWVkID0gU1RBTkRBUkRfTEFVTkNIX1NQRUVEICogdGhpcy5haW1Qb3dlciAqIE1hdGgubWF4KDAuODIsIHRoaXMudW5pdFNjYWxlKTtcblxuICAgIGNvbnN0IHB0cyA9IHNpbXVsYXRlVHJhamVjdG9yeShcbiAgICAgIHN0YXJ0WCxcbiAgICAgIHN0YXJ0WSxcbiAgICAgIHRoaXMuYWltQW5nbGUsXG4gICAgICBzcGVlZCxcbiAgICAgIHRoaXMuYm91bmRzLFxuICAgICAgdGhpcy53YXN0ZXMsXG4gICAgICA0MCxcbiAgICAgIDAuMDI1LFxuICAgICk7XG5cbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IHB0cy5sZW5ndGg7IGkrKykge1xuICAgICAgY29uc3QgcCA9IHB0c1tpXTtcbiAgICAgIGNvbnN0IGZyYWMgPSAxIC0gaSAvIHB0cy5sZW5ndGg7XG4gICAgICBpZiAocC5ib3VuY2VkKSB7XG4gICAgICAgIGcubGluZVN0eWxlKDIuNSwgMHhmZWYwOGEsIDAuOSk7XG4gICAgICAgIGcuc3Ryb2tlQ2lyY2xlKHAueCwgcC55LCA5ICogdGhpcy51bml0U2NhbGUpO1xuICAgICAgfVxuICAgICAgaWYgKGkgJSAyID09PSAwKSB7XG4gICAgICAgIGcuZmlsbFN0eWxlKDB4NjdmM2ZmLCAwLjI1ICsgZnJhYyAqIDAuNjUpO1xuICAgICAgICBnLmZpbGxDaXJjbGUocC54LCBwLnksICgyLjQgKyBmcmFjICogMy4yKSAqIHRoaXMudW5pdFNjYWxlKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICAvLyAtLS0gU2NvcmluZywgRmxvYXRpbmcgVGV4dCAmIEdhbWUgT3ZlciAtLS1cblxuICBwcml2YXRlIGJ1bXBDb21ibygpOiB2b2lkIHtcbiAgICB0aGlzLmNvbWJvID0gTWF0aC5taW4oMTIsIHRoaXMuY29tYm8gKyAxKTtcbiAgICB0aGlzLmNvbWJvVGltZXIgPSA0LjA7XG4gIH1cblxuICBwcml2YXRlIGFkZFNjb3JlKHBvaW50czogbnVtYmVyLCB4OiBudW1iZXIsIHk6IG51bWJlciwgbGFiZWw6IHN0cmluZyk6IHZvaWQge1xuICAgIHRoaXMuc2NvcmUgKz0gcG9pbnRzO1xuICAgIGlmICh0aGlzLnNjb3JlID4gdGhpcy5iZXN0U2NvcmUpIHtcbiAgICAgIHRoaXMuYmVzdFNjb3JlID0gdGhpcy5zY29yZTtcbiAgICAgIHRoaXMuaXNOZXdSZWNvcmQgPSB0cnVlO1xuICAgICAgdGhpcy5idXMuZW1pdCgnbmV3QmVzdCcsIHRoaXMuYmVzdFNjb3JlLCB0aGlzLndhdmUpO1xuICAgIH1cbiAgICB0aGlzLnNob3dGbG9hdGluZ1RleHQoeCwgeSwgbGFiZWwsICcjNjdmM2ZmJywgMTYpO1xuICAgIHRoaXMuZW1pdEh1ZCgpO1xuICB9XG5cbiAgcHJpdmF0ZSBzaG93RmxvYXRpbmdUZXh0KHg6IG51bWJlciwgeTogbnVtYmVyLCB0ZXh0OiBzdHJpbmcsIGNvbG9yOiBzdHJpbmcsIHNpemVQeDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgdHh0ID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KHgsIHksIHRleHQsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ0xpbGl0YU9uZSwgQ2hha3JhUGV0Y2gsIHNhbnMtc2VyaWYnLFxuICAgICAgICBmb250U2l6ZTogYCR7TWF0aC5yb3VuZChzaXplUHggKiB0aGlzLnVuaXRTY2FsZSl9cHhgLFxuICAgICAgICBjb2xvcixcbiAgICAgICAgc3Ryb2tlOiAnIzAzMTcyYicsXG4gICAgICAgIHN0cm9rZVRoaWNrbmVzczogNCxcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAuNSlcbiAgICAgIC5zZXREZXB0aCgyMCk7XG5cbiAgICB0aGlzLnR3ZWVucy5hZGQoe1xuICAgICAgdGFyZ2V0czogdHh0LFxuICAgICAgeTogeSAtIDQyICogdGhpcy51bml0U2NhbGUsXG4gICAgICBhbHBoYTogMCxcbiAgICAgIGR1cmF0aW9uOiA4NTAsXG4gICAgICBlYXNlOiAnQ3ViaWMuZWFzZU91dCcsXG4gICAgICBvbkNvbXBsZXRlOiAoKSA9PiB0eHQuZGVzdHJveSgpLFxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSB0cmlnZ2VyR2FtZU92ZXIoKTogdm9pZCB7XG4gICAgdGhpcy5zY3JlZW4gPSAnZ2FtZW92ZXInO1xuICAgIHRoaXMuYnVzLmVtaXQoJ2dhbWVvdmVyJywgdGhpcy5zY29yZSwgdGhpcy53YXZlKTtcbiAgICB0aGlzLmVtaXRIdWQoKTtcbiAgfVxuXG4gIHByaXZhdGUgY2xlYXJDb21iYXRFbnRpdGllcygpOiB2b2lkIHtcbiAgICBmb3IgKGNvbnN0IHMgb2YgdGhpcy5zaG90cykgcy5zcHJpdGUuZGVzdHJveSgpO1xuICAgIHRoaXMuc2hvdHMgPSBbXTtcblxuICAgIGZvciAoY29uc3QgdiBvZiB0aGlzLnZpcnVzZXMpIHtcbiAgICAgIGZvciAoY29uc3QgYWIgb2Ygdi5hdHRhY2hlZEFudGlib2RpZXMpIGFiLmRlc3Ryb3koKTtcbiAgICAgIHYuc3ByaXRlLmRlc3Ryb3koKTtcbiAgICB9XG4gICAgdGhpcy52aXJ1c2VzID0gW107XG5cbiAgICBmb3IgKGNvbnN0IGIgb2YgdGhpcy5iYWN0ZXJpYSkge1xuICAgICAgYi5hdHRhY2hlZEFudGlib2R5Py5kZXN0cm95KCk7XG4gICAgICBiLnNwcml0ZS5kZXN0cm95KCk7XG4gICAgfVxuICAgIHRoaXMuYmFjdGVyaWEgPSBbXTtcblxuICAgIGZvciAoY29uc3QgYyBvZiB0aGlzLmNsdW1wcykgYy5sYWJlbC5kZXN0cm95KCk7XG4gICAgdGhpcy5jbHVtcHMgPSBbXTtcblxuICAgIGZvciAoY29uc3QgdyBvZiB0aGlzLndhc3Rlcykgdy5zcHJpdGUuZGVzdHJveSgpO1xuICAgIHRoaXMud2FzdGVzID0gW107XG5cbiAgICB0aGlzLnNob2Nrd2F2ZXMgPSBbXTtcbiAgICB0aGlzLnBhcnRpY2xlcyA9IFtdO1xuICB9XG5cbiAgcHJpdmF0ZSBjbGVhckFsbEVudGl0aWVzKCk6IHZvaWQge1xuICAgIHRoaXMuY2xlYXJDb21iYXRFbnRpdGllcygpO1xuICAgIGZvciAoY29uc3QgaGMgb2YgdGhpcy5ob3N0Q2VsbHMpIGhjLnNwcml0ZS5kZXN0cm95KCk7XG4gICAgdGhpcy5ob3N0Q2VsbHMgPSBbXTtcbiAgICBmb3IgKGNvbnN0IG0gb2YgdGhpcy5tYWNyb3BoYWdlcykgbS5zcHJpdGUuZGVzdHJveSgpO1xuICAgIHRoaXMubWFjcm9waGFnZXMgPSBbXTtcbiAgfVxuXG4gIHB1YmxpYyBnZXRIdWRTbmFwc2hvdCgpOiBIdWRTbmFwc2hvdCB7XG4gICAgcmV0dXJuIHtcbiAgICAgIHNjcmVlbjogdGhpcy5zY3JlZW4sXG4gICAgICBzY29yZTogdGhpcy5zY29yZSxcbiAgICAgIGJlc3RTY29yZTogdGhpcy5iZXN0U2NvcmUsXG4gICAgICB3YXZlOiB0aGlzLndhdmUsXG4gICAgICBjb21ibzogdGhpcy5jb21ibyxcbiAgICAgIGhvc3RJbnRlZ3JpdHk6IHRoaXMuaG9zdEludGVncml0eSxcbiAgICAgIG1heEludGVncml0eTogdGhpcy5tYXhJbnRlZ3JpdHksXG4gICAgICBzcGVjaWFsQW1tbzogdGhpcy5zcGVjaWFsQW1tbyxcbiAgICAgIG1heFNwZWNpYWxBbW1vOiB0aGlzLm1heFNwZWNpYWxBbW1vLFxuICAgICAgdmlydXNlc05ldXRyYWxpemVkOiB0aGlzLnZpcnVzZXNOZXV0cmFsaXplZCxcbiAgICAgIHNob2Nrd2F2ZXNUcmlnZ2VyZWQ6IHRoaXMuc2hvY2t3YXZlc1RyaWdnZXJlZCxcbiAgICAgIGlzTmV3UmVjb3JkOiB0aGlzLmlzTmV3UmVjb3JkLFxuICAgIH07XG4gIH1cblxuICBwdWJsaWMgZ2V0RGVidWdTdGF0ZSgpIHtcbiAgICByZXR1cm4ge1xuICAgICAgc2NyZWVuOiB0aGlzLnNjcmVlbixcbiAgICAgIHNjb3JlOiB0aGlzLnNjb3JlLFxuICAgICAgYmVzdFNjb3JlOiB0aGlzLmJlc3RTY29yZSxcbiAgICAgIHdhdmU6IHRoaXMud2F2ZSxcbiAgICAgIGNvbWJvOiB0aGlzLmNvbWJvLFxuICAgICAgbGl2ZXM6IE1hdGguY2VpbCh0aGlzLmhvc3RJbnRlZ3JpdHkgLyAyMCksXG4gICAgICBob3N0SW50ZWdyaXR5OiB0aGlzLmhvc3RJbnRlZ3JpdHksXG4gICAgICBzcGVjaWFsQW1tbzogdGhpcy5zcGVjaWFsQW1tbyxcbiAgICAgIHZpcnVzZXNBY3RpdmU6IHRoaXMudmlydXNlcy5sZW5ndGgsXG4gICAgICBiYWN0ZXJpYUFjdGl2ZTogdGhpcy5iYWN0ZXJpYS5sZW5ndGgsXG4gICAgICBjbHVtcHNBY3RpdmU6IHRoaXMuY2x1bXBzLmxlbmd0aCxcbiAgICAgIHNob2Nrd2F2ZXNUcmlnZ2VyZWQ6IHRoaXMuc2hvY2t3YXZlc1RyaWdnZXJlZCxcbiAgICAgIHBsYXllcjoge1xuICAgICAgICB4OiBNYXRoLnJvdW5kKHRoaXMuYm91bmRzPy5jYW5ub25YID8/IDApLFxuICAgICAgICB5OiBNYXRoLnJvdW5kKHRoaXMuYm91bmRzPy5jYW5ub25ZID8/IDApLFxuICAgICAgICBhaW1BbmdsZTogTnVtYmVyKHRoaXMuYWltQW5nbGUudG9GaXhlZCgzKSksXG4gICAgICB9LFxuICAgIH07XG4gIH1cblxuICBwcml2YXRlIGVtaXRIdWQoKTogdm9pZCB7XG4gICAgdGhpcy5idXMuZW1pdCgnaHVkJywgdGhpcy5nZXRIdWRTbmFwc2hvdCgpKTtcbiAgfVxufVxuIiwgImltcG9ydCBFdmVudEVtaXR0ZXIgZnJvbSAnLi9pbmRleC5qcydcblxuZXhwb3J0IHsgRXZlbnRFbWl0dGVyIH1cbmV4cG9ydCBkZWZhdWx0IEV2ZW50RW1pdHRlclxuIiwgImltcG9ydCB0eXBlIHsgV2F2ZURlZmluaXRpb24gfSBmcm9tICcuL3R5cGVzJztcblxuY29uc3QgUFJFU0VUX1dBVkVTOiBXYXZlRGVmaW5pdGlvbltdID0gW1xuICB7XG4gICAgd2F2ZTogMSxcbiAgICB0aXRsZTogJ1dBVkUgMSBcdTIwMTQgRklSU1QgUkVTUE9OU0UnLFxuICAgIHN1YnRpdGxlOiAnQ29hdCB2aXJhbCBzcGlrZXMgJiBnbHVlIDMrIGJhY3RlcmlhIGZvciBhIE1hY3JvcGhhZ2UgU2hvY2t3YXZlIScsXG4gICAgdmlydXNlczogNixcbiAgICBtdXRhbnRWaXJ1c2VzOiAwLFxuICAgIGJhY3RlcmlhOiA2LFxuICAgIHdhc3RlQ291bnQ6IDEsXG4gICAgc3Bhd25JbnRlcnZhbDogMS41NSxcbiAgICB2aXJ1c1NwZWVkOiA0MixcbiAgfSxcbiAge1xuICAgIHdhdmU6IDIsXG4gICAgdGl0bGU6ICdXQVZFIDIgXHUyMDE0IE1VVEFURUQgU1BJS0VTJyxcbiAgICBzdWJ0aXRsZTogJ0dvbGRlbiBzaGllbGRzIGRlZmxlY3QgZnJvbnQgc2hvdHMgXHUyMDE0IGJhbmsgb2ZmIHdhbGxzIG9yIGFyYyBvdmVyIHRvcCEnLFxuICAgIHZpcnVzZXM6IDcsXG4gICAgbXV0YW50VmlydXNlczogMixcbiAgICBiYWN0ZXJpYTogNyxcbiAgICB3YXN0ZUNvdW50OiAyLFxuICAgIHNwYXduSW50ZXJ2YWw6IDEuNCxcbiAgICB2aXJ1c1NwZWVkOiA0OCxcbiAgfSxcbiAge1xuICAgIHdhdmU6IDMsXG4gICAgdGl0bGU6ICdXQVZFIDMgXHUyMDE0IEJBQ1RFUklBTCBTV0FSTScsXG4gICAgc3VidGl0bGU6ICdDaGFpbiBnaWFudCBiYWN0ZXJpYWwgY2x1bXBzIHRvIHVubGVhc2ggU2hvY2t3YXZlcyAmIHJlZmlsbCBQbGFzbWEgV2F2ZSEnLFxuICAgIHZpcnVzZXM6IDgsXG4gICAgbXV0YW50VmlydXNlczogMyxcbiAgICBiYWN0ZXJpYTogOSxcbiAgICB3YXN0ZUNvdW50OiAyLFxuICAgIHNwYXduSW50ZXJ2YWw6IDEuMyxcbiAgICB2aXJ1c1NwZWVkOiA1MyxcbiAgfSxcbiAge1xuICAgIHdhdmU6IDQsXG4gICAgdGl0bGU6ICdXQVZFIDQgXHUyMDE0IENFTExVTEFSIERFQlJJUycsXG4gICAgc3VidGl0bGU6ICdGbG9hdGluZyB3YXN0ZSBibG9ja3MgZGlyZWN0IGZpcmUgXHUyMDE0IHVzZSByaWNvY2hldHMgJiBQbGFzbWEgV2F2ZXMhJyxcbiAgICB2aXJ1c2VzOiA5LFxuICAgIG11dGFudFZpcnVzZXM6IDQsXG4gICAgYmFjdGVyaWE6IDksXG4gICAgd2FzdGVDb3VudDogMyxcbiAgICBzcGF3bkludGVydmFsOiAxLjIsXG4gICAgdmlydXNTcGVlZDogNTgsXG4gIH0sXG4gIHtcbiAgICB3YXZlOiA1LFxuICAgIHRpdGxlOiAnV0FWRSA1IFx1MjAxNCBDWVRPS0lORSBTVVJHRScsXG4gICAgc3VidGl0bGU6ICdIZWF2eSB2aXJhbCBpbmN1cnNpb24hIEtlZXAgTWFjcm9waGFnZXMgZmVlZGluZyBvbiBjbHVtcHMhJyxcbiAgICB2aXJ1c2VzOiAxMSxcbiAgICBtdXRhbnRWaXJ1c2VzOiA1LFxuICAgIGJhY3RlcmlhOiAxMSxcbiAgICB3YXN0ZUNvdW50OiAzLFxuICAgIHNwYXduSW50ZXJ2YWw6IDEuMSxcbiAgICB2aXJ1c1NwZWVkOiA2NCxcbiAgfSxcbl07XG5cbmV4cG9ydCBmdW5jdGlvbiBnZXRXYXZlRGVmaW5pdGlvbih3YXZlTnVtYmVyOiBudW1iZXIpOiBXYXZlRGVmaW5pdGlvbiB7XG4gIGlmICh3YXZlTnVtYmVyIDw9IFBSRVNFVF9XQVZFUy5sZW5ndGgpIHtcbiAgICByZXR1cm4gUFJFU0VUX1dBVkVTW3dhdmVOdW1iZXIgLSAxXTtcbiAgfVxuICBjb25zdCBleHRyYSA9IHdhdmVOdW1iZXIgLSBQUkVTRVRfV0FWRVMubGVuZ3RoO1xuICByZXR1cm4ge1xuICAgIHdhdmU6IHdhdmVOdW1iZXIsXG4gICAgdGl0bGU6IGBXQVZFICR7d2F2ZU51bWJlcn0gXHUyMDE0IEhZUEVSIElORkVDVElPTmAsXG4gICAgc3VidGl0bGU6ICdFc2NhbGF0aW5nIHZpcmFsIG11dGF0aW9uIFx1MjAxNCBjaGFpbiBzaG9ja3dhdmVzIHRvIHN1cnZpdmUhJyxcbiAgICB2aXJ1c2VzOiAxMSArIGV4dHJhICogMixcbiAgICBtdXRhbnRWaXJ1c2VzOiA1ICsgTWF0aC5mbG9vcihleHRyYSAqIDEuNSksXG4gICAgYmFjdGVyaWE6IDExICsgZXh0cmEgKiAyLFxuICAgIHdhc3RlQ291bnQ6IE1hdGgubWluKDQsIDMgKyBNYXRoLmZsb29yKGV4dHJhIC8gMikpLFxuICAgIHNwYXduSW50ZXJ2YWw6IE1hdGgubWF4KDAuNzIsIDEuMDUgLSBleHRyYSAqIDAuMDYpLFxuICAgIHZpcnVzU3BlZWQ6IE1hdGgubWluKDkyLCA2NiArIGV4dHJhICogNSksXG4gIH07XG59XG4iLCAiaW1wb3J0IHR5cGUgeyBBcmVuYUJvdW5kcyB9IGZyb20gJy4vdHlwZXMnO1xuXG5leHBvcnQgY29uc3QgUFJPSkVDVElMRV9HUkFWSVRZID0gMzgwO1xuZXhwb3J0IGNvbnN0IFNUQU5EQVJEX0xBVU5DSF9TUEVFRCA9IDc2MDtcbmV4cG9ydCBjb25zdCBTUEVDSUFMX0xBVU5DSF9TUEVFRCA9IDk0MDtcbmV4cG9ydCBjb25zdCBNQVhfV0FMTF9CT1VOQ0VTID0gMjtcblxuZXhwb3J0IGludGVyZmFjZSBUcmFqZWN0b3J5UG9pbnQge1xuICB4OiBudW1iZXI7XG4gIHk6IG51bWJlcjtcbiAgYm91bmNlZDogYm9vbGVhbjtcbn1cblxuZXhwb3J0IGludGVyZmFjZSBXYXN0ZU9ic3RhY2xlQ2lyY2xlIHtcbiAgeDogbnVtYmVyO1xuICB5OiBudW1iZXI7XG4gIHJhZGl1czogbnVtYmVyO1xufVxuXG4vKipcbiAqIENvbXB1dGVzIHBsYXlhYmxlIGFyZW5hIGJvdW5kcyBpbnNpZGUgdGhlIHZpZXdwb3J0IHNvIHRoZSBtaWNyb3Njb3BlIG1lbWJyYW5lXG4gKiB3YWxscyBmcmFtZSB0aGUgcmljb2NoZXQgcGxheWZpZWxkIGNsZWFubHkgYWNyb3NzIGRlc2t0b3AsIGVkaXRvciBwYW5lLCBhbmQgbW9iaWxlLlxuICovXG5leHBvcnQgZnVuY3Rpb24gY29tcHV0ZUFyZW5hQm91bmRzKHZpZXdXaWR0aDogbnVtYmVyLCB2aWV3SGVpZ2h0OiBudW1iZXIpOiBBcmVuYUJvdW5kcyB7XG4gIGNvbnN0IHNpZGVNYXJnaW4gPSBNYXRoLm1heCgyNCwgTWF0aC5taW4odmlld1dpZHRoICogMC4wODUsIDExMCkpO1xuICBjb25zdCB0b3BNYXJnaW4gPSBNYXRoLm1heCg1OCwgTWF0aC5taW4odmlld0hlaWdodCAqIDAuMSwgNzgpKTtcbiAgY29uc3QgYm90dG9tTWFyZ2luID0gTWF0aC5tYXgoMjQsIE1hdGgubWluKHZpZXdIZWlnaHQgKiAwLjA1LCA0MikpO1xuXG4gIGNvbnN0IGxlZnQgPSBzaWRlTWFyZ2luO1xuICBjb25zdCByaWdodCA9IHZpZXdXaWR0aCAtIHNpZGVNYXJnaW47XG4gIGNvbnN0IHRvcCA9IHRvcE1hcmdpbjtcbiAgY29uc3QgYm90dG9tID0gdmlld0hlaWdodCAtIGJvdHRvbU1hcmdpbjtcbiAgY29uc3QgY2Fubm9uWCA9IHZpZXdXaWR0aCAqIDAuNTtcbiAgY29uc3QgY2Fubm9uWSA9IGJvdHRvbSAtIE1hdGgubWF4KDI2LCBNYXRoLm1pbih2aWV3SGVpZ2h0ICogMC4wNiwgNDQpKTtcblxuICByZXR1cm4ge1xuICAgIGxlZnQsXG4gICAgcmlnaHQsXG4gICAgdG9wLFxuICAgIGJvdHRvbSxcbiAgICB3aWR0aDogTWF0aC5tYXgoMjAwLCByaWdodCAtIGxlZnQpLFxuICAgIGhlaWdodDogTWF0aC5tYXgoMjAwLCBib3R0b20gLSB0b3ApLFxuICAgIGNhbm5vblgsXG4gICAgY2Fubm9uWSxcbiAgfTtcbn1cblxuLyoqXG4gKiBDbGFtcHMgdGhlIGNhbm5vbiBhaW0gYW5nbGUgdG8gYW4gdXBwZXIgaGVtaXNwaGVyZSBhcmMgc28gc2hvdHMgYWx3YXlzXG4gKiBsYXVuY2ggdXB3YXJkIGludG8gdGhlIG1pY3JvLWJhdHRsZWZpZWxkLlxuICovXG5leHBvcnQgZnVuY3Rpb24gY2xhbXBBaW1BbmdsZShhbmdsZVJhZDogbnVtYmVyKTogbnVtYmVyIHtcbiAgY29uc3QgbWluQW5nbGUgPSAtTWF0aC5QSSArIDAuMTg7IC8vIG5lYXJseSBsZWZ0LWhvcml6b250YWxcbiAgY29uc3QgbWF4QW5nbGUgPSAtMC4xODsgICAgICAgICAgIC8vIG5lYXJseSByaWdodC1ob3Jpem9udGFsXG4gIHJldHVybiBNYXRoLm1heChtaW5BbmdsZSwgTWF0aC5taW4obWF4QW5nbGUsIGFuZ2xlUmFkKSk7XG59XG5cbi8qKlxuICogU2ltdWxhdGVzIHRoZSBleGFjdCBzYW1lIHBoeXNpY3MgdHJhamVjdG9yeSAoZ3Jhdml0eSArIGVsYXN0aWMgbWVtYnJhbmUgd2FsbCBib3VuY2VzKVxuICogdXNlZCBieSBsaXZlIGFudGlib2R5IHByb2plY3RpbGVzLCBzdG9wcGluZyBpZiBpdCBoaXRzIGNlbGx1bGFyIHdhc3RlIG9yIGV4Y2VlZHMgc3RlcHMuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBzaW11bGF0ZVRyYWplY3RvcnkoXG4gIHN0YXJ0WDogbnVtYmVyLFxuICBzdGFydFk6IG51bWJlcixcbiAgYW5nbGVSYWQ6IG51bWJlcixcbiAgc3BlZWQ6IG51bWJlcixcbiAgYm91bmRzOiBBcmVuYUJvdW5kcyxcbiAgd2FzdGVzOiBXYXN0ZU9ic3RhY2xlQ2lyY2xlW10sXG4gIG1heFN0ZXBzID0gNDQsXG4gIHN0ZXBEdCA9IDAuMDI1LFxuKTogVHJhamVjdG9yeVBvaW50W10ge1xuICBjb25zdCBwb2ludHM6IFRyYWplY3RvcnlQb2ludFtdID0gW107XG4gIGxldCB4ID0gc3RhcnRYO1xuICBsZXQgeSA9IHN0YXJ0WTtcbiAgbGV0IHZ4ID0gTWF0aC5jb3MoYW5nbGVSYWQpICogc3BlZWQ7XG4gIGxldCB2eSA9IE1hdGguc2luKGFuZ2xlUmFkKSAqIHNwZWVkO1xuICBsZXQgYm91bmNlcyA9IDA7XG5cbiAgZm9yIChsZXQgaSA9IDA7IGkgPCBtYXhTdGVwczsgaSsrKSB7XG4gICAgdnkgKz0gUFJPSkVDVElMRV9HUkFWSVRZICogc3RlcER0O1xuICAgIHggKz0gdnggKiBzdGVwRHQ7XG4gICAgeSArPSB2eSAqIHN0ZXBEdDtcblxuICAgIGxldCBib3VuY2VkID0gZmFsc2U7XG4gICAgaWYgKHggPCBib3VuZHMubGVmdCArIDEwKSB7XG4gICAgICB4ID0gYm91bmRzLmxlZnQgKyAxMDtcbiAgICAgIHZ4ID0gTWF0aC5hYnModngpICogMC45NDtcbiAgICAgIGJvdW5jZXMrKztcbiAgICAgIGJvdW5jZWQgPSB0cnVlO1xuICAgIH0gZWxzZSBpZiAoeCA+IGJvdW5kcy5yaWdodCAtIDEwKSB7XG4gICAgICB4ID0gYm91bmRzLnJpZ2h0IC0gMTA7XG4gICAgICB2eCA9IC1NYXRoLmFicyh2eCkgKiAwLjk0O1xuICAgICAgYm91bmNlcysrO1xuICAgICAgYm91bmNlZCA9IHRydWU7XG4gICAgfVxuXG4gICAgaWYgKHkgPCBib3VuZHMudG9wICsgMTApIHtcbiAgICAgIHkgPSBib3VuZHMudG9wICsgMTA7XG4gICAgICB2eSA9IE1hdGguYWJzKHZ5KSAqIDAuOTI7XG4gICAgICBib3VuY2VzKys7XG4gICAgICBib3VuY2VkID0gdHJ1ZTtcbiAgICB9XG5cbiAgICBwb2ludHMucHVzaCh7IHgsIHksIGJvdW5jZWQgfSk7XG5cbiAgICBpZiAoYm91bmNlcyA+IE1BWF9XQUxMX0JPVU5DRVMgfHwgeSA+IGJvdW5kcy5ib3R0b20gKyAxMCkge1xuICAgICAgYnJlYWs7XG4gICAgfVxuXG4gICAgLy8gU3RvcCBwcmV2aWV3IGlmIGl0IHN0cmlrZXMgYSBmbG9hdGluZyBjZWxsdWxhciB3YXN0ZSBibG9iXG4gICAgbGV0IGhpdFdhc3RlID0gZmFsc2U7XG4gICAgZm9yIChjb25zdCB3IG9mIHdhc3Rlcykge1xuICAgICAgY29uc3QgZHggPSB4IC0gdy54O1xuICAgICAgY29uc3QgZHkgPSB5IC0gdy55O1xuICAgICAgaWYgKGR4ICogZHggKyBkeSAqIGR5IDw9ICh3LnJhZGl1cyArIDYpICogKHcucmFkaXVzICsgNikpIHtcbiAgICAgICAgaGl0V2FzdGUgPSB0cnVlO1xuICAgICAgICBicmVhaztcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKGhpdFdhc3RlKSBicmVhaztcbiAgfVxuXG4gIHJldHVybiBwb2ludHM7XG59XG5cbi8qKlxuICogUmV0dXJucyB0cnVlIGlmIGEgc3RhbmRhcmQgYW50aWJvZHkgaGl0cyB0aGUgbG93ZXIgZ29sZGVuIG11dGF0ZWQtc3Bpa2UgYXJtb3IgYXJjXG4gKiBvZiBhIG11dGF0ZWQgdmlydXMuIFNob3RzIGFycml2aW5nIGZyb20gYWJvdmUvc2lkZXMgYnlwYXNzIHRoZSBzaGllbGQuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBpc011dGFudFNoaWVsZERlZmxlY3QoXG4gIHByb2pYOiBudW1iZXIsXG4gIHByb2pZOiBudW1iZXIsXG4gIHZpcnVzWDogbnVtYmVyLFxuICB2aXJ1c1k6IG51bWJlcixcbik6IGJvb2xlYW4ge1xuICBjb25zdCBhbmdsZUZyb21WaXJ1cyA9IE1hdGguYXRhbjIocHJvalkgLSB2aXJ1c1ksIHByb2pYIC0gdmlydXNYKTtcbiAgLy8gTG93ZXIgaGVtaXNwaGVyZSBpbiBzY3JlZW4gY29vcmRpbmF0ZXMgaXMgK1BJLzIgKGRvd253YXJkKS5cbiAgLy8gU2hpZWxkIGNvdmVycyByb3VnaGx5IFswLjM1IHJhZCAuLiBQSSAtIDAuMzUgcmFkXSAofjE0MCBkZWdyZWUgbG93ZXIgYXJjKS5cbiAgcmV0dXJuIGFuZ2xlRnJvbVZpcnVzID4gMC4zNSAmJiBhbmdsZUZyb21WaXJ1cyA8IE1hdGguUEkgLSAwLjM1O1xufVxuIiwgImltcG9ydCB0eXBlIHsgSHVkU25hcHNob3QgfSBmcm9tICcuL3R5cGVzJztcblxuZXhwb3J0IGludGVyZmFjZSBVSUFjdGlvbnMge1xuICBvblN0YXJ0OiAoKSA9PiB2b2lkO1xuICBvblJldHJ5OiAoKSA9PiB2b2lkO1xuICBvblBhdXNlOiAoKSA9PiB2b2lkO1xuICBvblJlc3VtZTogKCkgPT4gdm9pZDtcbiAgb25Ub2dnbGVNdXRlOiAoKSA9PiBib29sZWFuO1xuICBvbkZpcmVTcGVjaWFsOiAoKSA9PiB2b2lkO1xufVxuXG5leHBvcnQgY2xhc3MgVUlDb250cm9sbGVyIHtcbiAgcHJpdmF0ZSBodWRUb3A6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGh1ZEJvdHRvbTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgaHVkV2F2ZTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgaHVkU2NvcmU6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGh1ZENvbWJvUGlsbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgaHVkQ29tYm86IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGh1ZEludGVncml0eVZhbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgaHVkSW50ZWdyaXR5RmlsbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuTXV0ZTogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuUGF1c2U6IEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGJ0blNwZWNpYWw6IEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIHNwZWNpYWxQaXBzOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBzcGVjaWFsS2V5SGludDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgY29udHJvbEhpbnQ6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHdhdmVCYW5uZXI6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHdhdmVCYW5uZXJUaXRsZTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgd2F2ZUJhbm5lclN1YjogSFRNTEVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBvdmVybGF5VGl0bGU6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHRpdGxlQmVzdEJhZGdlOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5TdGFydDogSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBvdmVybGF5UGF1c2U6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGJ0blJlc3VtZTogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuUmVzdGFydFBhdXNlOiBIVE1MQnV0dG9uRWxlbWVudDtcblxuICBwcml2YXRlIG92ZXJsYXlHYW1lT3ZlcjogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZ2FtZW92ZXJSZWNvcmRCYWRnZTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZ29TY29yZTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZ29CZXN0OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBnb1dhdmU6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGdvU2hvY2t3YXZlczogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuUmV0cnk6IEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIHByaXZhdGUgYmFubmVyVGltZXI6IG51bWJlciB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGxhc3RDb21ibyA9IDE7XG4gIHByaXZhdGUgaXNUb3VjaCA9IGZhbHNlO1xuXG4gIGNvbnN0cnVjdG9yKGFjdGlvbnM6IFVJQWN0aW9ucykge1xuICAgIHRoaXMuaHVkVG9wID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC10b3AnKSE7XG4gICAgdGhpcy5odWRCb3R0b20gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWJvdHRvbScpITtcbiAgICB0aGlzLmh1ZFdhdmUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXdhdmUnKSE7XG4gICAgdGhpcy5odWRTY29yZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtc2NvcmUnKSE7XG4gICAgdGhpcy5odWRDb21ib1BpbGwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWNvbWJvLXBpbGwnKSE7XG4gICAgdGhpcy5odWRDb21ibyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtY29tYm8nKSE7XG4gICAgdGhpcy5odWRJbnRlZ3JpdHlWYWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWludGVncml0eS12YWwnKSE7XG4gICAgdGhpcy5odWRJbnRlZ3JpdHlGaWxsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1pbnRlZ3JpdHktZmlsbCcpITtcbiAgICB0aGlzLmJ0bk11dGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLW11dGUnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgICB0aGlzLmJ0blBhdXNlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1wYXVzZScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICAgIHRoaXMuYnRuU3BlY2lhbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tc3BlY2lhbCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICAgIHRoaXMuc3BlY2lhbFBpcHMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3BlY2lhbC1waXBzJykhO1xuICAgIHRoaXMuc3BlY2lhbEtleUhpbnQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3BlY2lhbC1rZXktaGludCcpITtcbiAgICB0aGlzLmNvbnRyb2xIaW50ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NvbnRyb2wtaGludCcpITtcbiAgICB0aGlzLndhdmVCYW5uZXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnd2F2ZS1iYW5uZXInKSE7XG4gICAgdGhpcy53YXZlQmFubmVyVGl0bGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnd2F2ZS1iYW5uZXItdGl0bGUnKSE7XG4gICAgdGhpcy53YXZlQmFubmVyU3ViID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3dhdmUtYmFubmVyLXN1YicpITtcblxuICAgIHRoaXMub3ZlcmxheVRpdGxlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ292ZXJsYXktdGl0bGUnKSE7XG4gICAgdGhpcy50aXRsZUJlc3RCYWRnZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0aXRsZS1iZXN0LWJhZGdlJykhO1xuICAgIHRoaXMuYnRuU3RhcnQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXN0YXJ0JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgICB0aGlzLm92ZXJsYXlQYXVzZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdvdmVybGF5LXBhdXNlJykhO1xuICAgIHRoaXMuYnRuUmVzdW1lID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1yZXN1bWUnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgICB0aGlzLmJ0blJlc3RhcnRQYXVzZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tcmVzdGFydC1wYXVzZScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gICAgdGhpcy5vdmVybGF5R2FtZU92ZXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnb3ZlcmxheS1nYW1lb3ZlcicpITtcbiAgICB0aGlzLmdhbWVvdmVyUmVjb3JkQmFkZ2UgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZ2FtZW92ZXItcmVjb3JkLWJhZGdlJykhO1xuICAgIHRoaXMuZ29TY29yZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdnby1zY29yZScpITtcbiAgICB0aGlzLmdvQmVzdCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdnby1iZXN0JykhO1xuICAgIHRoaXMuZ29XYXZlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2dvLXdhdmUnKSE7XG4gICAgdGhpcy5nb1Nob2Nrd2F2ZXMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZ28tc2hvY2t3YXZlcycpITtcbiAgICB0aGlzLmJ0blJldHJ5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1yZXRyeScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gICAgdGhpcy5pc1RvdWNoID0gd2luZG93Lm1hdGNoTWVkaWE/LignKHBvaW50ZXI6IGNvYXJzZSknKS5tYXRjaGVzID8/IGZhbHNlO1xuICAgIHRoaXMudXBkYXRlRGV2aWNlQ29weSgpO1xuXG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ3RvdWNoc3RhcnQnLCAoKSA9PiB7XG4gICAgICBpZiAoIXRoaXMuaXNUb3VjaCkge1xuICAgICAgICB0aGlzLmlzVG91Y2ggPSB0cnVlO1xuICAgICAgICB0aGlzLnVwZGF0ZURldmljZUNvcHkoKTtcbiAgICAgIH1cbiAgICB9LCB7IHBhc3NpdmU6IHRydWUsIG9uY2U6IHRydWUgfSk7XG5cbiAgICB0aGlzLmJ0blN0YXJ0LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKGUpID0+IHtcbiAgICAgIGUuc3RvcFByb3BhZ2F0aW9uKCk7XG4gICAgICBhY3Rpb25zLm9uU3RhcnQoKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuUmV0cnkuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoZSkgPT4ge1xuICAgICAgZS5zdG9wUHJvcGFnYXRpb24oKTtcbiAgICAgIGFjdGlvbnMub25SZXRyeSgpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5QYXVzZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsIChlKSA9PiB7XG4gICAgICBlLnN0b3BQcm9wYWdhdGlvbigpO1xuICAgICAgYWN0aW9ucy5vblBhdXNlKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0blJlc3VtZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsIChlKSA9PiB7XG4gICAgICBlLnN0b3BQcm9wYWdhdGlvbigpO1xuICAgICAgYWN0aW9ucy5vblJlc3VtZSgpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5SZXN0YXJ0UGF1c2UuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoZSkgPT4ge1xuICAgICAgZS5zdG9wUHJvcGFnYXRpb24oKTtcbiAgICAgIGFjdGlvbnMub25SZXRyeSgpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5NdXRlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKGUpID0+IHtcbiAgICAgIGUuc3RvcFByb3BhZ2F0aW9uKCk7XG4gICAgICBjb25zdCBtdXRlZCA9IGFjdGlvbnMub25Ub2dnbGVNdXRlKCk7XG4gICAgICB0aGlzLnNldE11dGVkU3RhdGUobXV0ZWQpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5TcGVjaWFsLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKGUpID0+IHtcbiAgICAgIGUuc3RvcFByb3BhZ2F0aW9uKCk7XG4gICAgICBhY3Rpb25zLm9uRmlyZVNwZWNpYWwoKTtcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlRGV2aWNlQ29weSgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5pc1RvdWNoKSB7XG4gICAgICB0aGlzLmNvbnRyb2xIaW50LnRleHRDb250ZW50ID0gJ0RyYWcgdG8gQWltICYgUmVsZWFzZSB0byBGaXJlIFx1MjAyMiBUYXAgUGxhc21hIFdhdmUnO1xuICAgICAgdGhpcy5zcGVjaWFsS2V5SGludC50ZXh0Q29udGVudCA9ICdUQVAnO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmNvbnRyb2xIaW50LnRleHRDb250ZW50ID0gJ0FpbSAmIENsaWNrIHRvIEZpcmUgXHUyMDIyIFNwYWNlIC8gUmlnaHQtQ2xpY2s6IFBsYXNtYSBXYXZlJztcbiAgICAgIHRoaXMuc3BlY2lhbEtleUhpbnQudGV4dENvbnRlbnQgPSAnU1BBQ0UnO1xuICAgIH1cbiAgfVxuXG4gIHNldE11dGVkU3RhdGUobXV0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLmJ0bk11dGUudGV4dENvbnRlbnQgPSBtdXRlZCA/ICdTRlggT0ZGJyA6ICdTRlggT04nO1xuICB9XG5cbiAgZmFkZUNvbnRyb2xIaW50KCk6IHZvaWQge1xuICAgIHRoaXMuY29udHJvbEhpbnQuY2xhc3NMaXN0LmFkZCgnZmFkZWQnKTtcbiAgfVxuXG4gIHNob3dXYXZlQmFubmVyKHRpdGxlOiBzdHJpbmcsIHN1YnRpdGxlOiBzdHJpbmcpOiB2b2lkIHtcbiAgICB0aGlzLndhdmVCYW5uZXJUaXRsZS50ZXh0Q29udGVudCA9IHRpdGxlO1xuICAgIHRoaXMud2F2ZUJhbm5lclN1Yi50ZXh0Q29udGVudCA9IHN1YnRpdGxlO1xuICAgIHRoaXMud2F2ZUJhbm5lci5jbGFzc0xpc3QuYWRkKCdzaG93Jyk7XG4gICAgaWYgKHRoaXMuYmFubmVyVGltZXIgIT09IG51bGwpIHtcbiAgICAgIHdpbmRvdy5jbGVhclRpbWVvdXQodGhpcy5iYW5uZXJUaW1lcik7XG4gICAgICB0aGlzLmJhbm5lclRpbWVyID0gbnVsbDtcbiAgICB9XG4gIH1cblxuICBoaWRlV2F2ZUJhbm5lcigpOiB2b2lkIHtcbiAgICB0aGlzLndhdmVCYW5uZXIuY2xhc3NMaXN0LnJlbW92ZSgnc2hvdycpO1xuICAgIGlmICh0aGlzLmJhbm5lclRpbWVyICE9PSBudWxsKSB7XG4gICAgICB3aW5kb3cuY2xlYXJUaW1lb3V0KHRoaXMuYmFubmVyVGltZXIpO1xuICAgICAgdGhpcy5iYW5uZXJUaW1lciA9IG51bGw7XG4gICAgfVxuICB9XG5cbiAgdXBkYXRlKHNuYXBzaG90OiBIdWRTbmFwc2hvdCk6IHZvaWQge1xuICAgIGNvbnN0IGlzUGxheWluZyA9IHNuYXBzaG90LnNjcmVlbiA9PT0gJ3BsYXlpbmcnO1xuICAgIGNvbnN0IGlzUGF1c2VkID0gc25hcHNob3Quc2NyZWVuID09PSAncGF1c2VkJztcbiAgICBjb25zdCBpc1RpdGxlID0gc25hcHNob3Quc2NyZWVuID09PSAndGl0bGUnO1xuICAgIGNvbnN0IGlzR2FtZU92ZXIgPSBzbmFwc2hvdC5zY3JlZW4gPT09ICdnYW1lb3Zlcic7XG5cbiAgICB0aGlzLm92ZXJsYXlUaXRsZS5jbGFzc0xpc3QudG9nZ2xlKCd2aXNpYmxlJywgaXNUaXRsZSk7XG4gICAgdGhpcy5vdmVybGF5UGF1c2UuY2xhc3NMaXN0LnRvZ2dsZSgndmlzaWJsZScsIGlzUGF1c2VkKTtcbiAgICB0aGlzLm92ZXJsYXlHYW1lT3Zlci5jbGFzc0xpc3QudG9nZ2xlKCd2aXNpYmxlJywgaXNHYW1lT3Zlcik7XG4gICAgdGhpcy5odWRUb3AuY2xhc3NMaXN0LnRvZ2dsZSgndmlzaWJsZScsIGlzUGxheWluZyB8fCBpc1BhdXNlZCk7XG4gICAgdGhpcy5odWRCb3R0b20uY2xhc3NMaXN0LnRvZ2dsZSgndmlzaWJsZScsIGlzUGxheWluZyB8fCBpc1BhdXNlZCk7XG5cbiAgICBpZiAoc25hcHNob3QuYmVzdFNjb3JlID4gMCkge1xuICAgICAgdGhpcy50aXRsZUJlc3RCYWRnZS50ZXh0Q29udGVudCA9IGBCRVNUIFNDT1JFOiAke3NuYXBzaG90LmJlc3RTY29yZS50b0xvY2FsZVN0cmluZygpfWA7XG4gICAgICB0aGlzLnRpdGxlQmVzdEJhZGdlLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnRpdGxlQmVzdEJhZGdlLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIH1cblxuICAgIHRoaXMuaHVkV2F2ZS50ZXh0Q29udGVudCA9IFN0cmluZyhzbmFwc2hvdC53YXZlKTtcbiAgICB0aGlzLmh1ZFNjb3JlLnRleHRDb250ZW50ID0gc25hcHNob3Quc2NvcmUudG9Mb2NhbGVTdHJpbmcoKTtcblxuICAgIGlmIChzbmFwc2hvdC5jb21ibyA+IDEpIHtcbiAgICAgIHRoaXMuaHVkQ29tYm9QaWxsLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgICAgdGhpcy5odWRDb21iby50ZXh0Q29udGVudCA9IGB4JHtzbmFwc2hvdC5jb21ib31gO1xuICAgICAgaWYgKHNuYXBzaG90LmNvbWJvICE9PSB0aGlzLmxhc3RDb21ibykge1xuICAgICAgICB0aGlzLmh1ZENvbWJvUGlsbC5jbGFzc0xpc3QuYWRkKCdwb3AnKTtcbiAgICAgICAgd2luZG93LnNldFRpbWVvdXQoKCkgPT4gdGhpcy5odWRDb21ib1BpbGwuY2xhc3NMaXN0LnJlbW92ZSgncG9wJyksIDE1MCk7XG4gICAgICB9XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuaHVkQ29tYm9QaWxsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIH1cbiAgICB0aGlzLmxhc3RDb21ibyA9IHNuYXBzaG90LmNvbWJvO1xuXG4gICAgY29uc3QgcGN0ID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oMTAwLCBNYXRoLnJvdW5kKChzbmFwc2hvdC5ob3N0SW50ZWdyaXR5IC8gc25hcHNob3QubWF4SW50ZWdyaXR5KSAqIDEwMCkpKTtcbiAgICB0aGlzLmh1ZEludGVncml0eVZhbC50ZXh0Q29udGVudCA9IGAke3BjdH0lYDtcbiAgICB0aGlzLmh1ZEludGVncml0eUZpbGwuc3R5bGUud2lkdGggPSBgJHtwY3R9JWA7XG4gICAgdGhpcy5odWRJbnRlZ3JpdHlGaWxsLmNsYXNzTGlzdC50b2dnbGUoJ2xvdycsIHBjdCA8PSA0MCk7XG5cbiAgICAvLyBTcGVjaWFsIGFtbW8gcGlwc1xuICAgIGNvbnN0IHBpcHMgPSB0aGlzLnNwZWNpYWxQaXBzLmNoaWxkcmVuO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgcGlwcy5sZW5ndGg7IGkrKykge1xuICAgICAgcGlwc1tpXS5jbGFzc0xpc3QudG9nZ2xlKCdmaWxsZWQnLCBpIDwgc25hcHNob3Quc3BlY2lhbEFtbW8pO1xuICAgIH1cbiAgICBjb25zdCBoYXNTcGVjaWFsID0gc25hcHNob3Quc3BlY2lhbEFtbW8gPiAwO1xuICAgIHRoaXMuYnRuU3BlY2lhbC5kaXNhYmxlZCA9ICFoYXNTcGVjaWFsO1xuICAgIHRoaXMuYnRuU3BlY2lhbC5jbGFzc0xpc3QudG9nZ2xlKCdyZWFkeScsIGhhc1NwZWNpYWwpO1xuXG4gICAgaWYgKGlzR2FtZU92ZXIpIHtcbiAgICAgIHRoaXMuZ29TY29yZS50ZXh0Q29udGVudCA9IHNuYXBzaG90LnNjb3JlLnRvTG9jYWxlU3RyaW5nKCk7XG4gICAgICB0aGlzLmdvQmVzdC50ZXh0Q29udGVudCA9IHNuYXBzaG90LmJlc3RTY29yZS50b0xvY2FsZVN0cmluZygpO1xuICAgICAgdGhpcy5nb1dhdmUudGV4dENvbnRlbnQgPSBTdHJpbmcoc25hcHNob3Qud2F2ZSk7XG4gICAgICB0aGlzLmdvU2hvY2t3YXZlcy50ZXh0Q29udGVudCA9IFN0cmluZyhzbmFwc2hvdC5zaG9ja3dhdmVzVHJpZ2dlcmVkKTtcbiAgICAgIHRoaXMuZ2FtZW92ZXJSZWNvcmRCYWRnZS5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCAhc25hcHNob3QuaXNOZXdSZWNvcmQpO1xuICAgIH1cbiAgfVxufVxuIl0sCiAgIm1hcHBpbmdzIjogIjs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7QUFBQTtBQUFBO0FBQUEsYUFBTyxVQUFVLFdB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QUFBLFFBQ0wsTUFBTSxlQUFBQSxRQUFPLE1BQU07QUFBQSxRQUNuQixPQUFPLE9BQU87QUFBQSxRQUNkLFFBQVEsT0FBTztBQUFBLE1BQ2pCO0FBQUEsTUFDQSxRQUFRO0FBQUEsUUFDTixXQUFXO0FBQUEsUUFDWCxjQUFjO0FBQUEsTUFDaEI7QUFBQSxNQUNBLE9BQU8sQ0FBQyxLQUFLO0FBQUEsSUFDZixDQUFDO0FBR0QsU0FBSyxRQUFRLGlCQUFpQixvQkFBb0IsQ0FBQyxNQUFNO0FBQ3ZELFFBQUUsZUFBZTtBQUFBLElBQ25CLENBQUM7QUFHRCxXQUFPLE9BQU87QUFBQSxNQUNaLElBQUksUUFBUTtBQUNWLGVBQU8sTUFBTSxjQUFjO0FBQUEsTUFDN0I7QUFBQSxNQUNBLElBQUksU0FBaUI7QUFDbkIsY0FBTSxRQUFRLEtBQUssSUFBSSxHQUFHLEtBQUssTUFBTSxVQUFVLEVBQUUsQ0FBQztBQUNsRCxjQUFNLEtBQUssVUFBVTtBQUNyQixpQkFBUyxJQUFJLEdBQUcsSUFBSSxPQUFPLEtBQUs7QUFDOUIsZ0JBQU0sZUFBZSxFQUFFO0FBQUEsUUFDekI7QUFBQSxNQUNGO0FBQUEsTUFDQSxRQUFRO0FBQ04sY0FBTSxhQUFhO0FBQUEsTUFDckI7QUFBQSxNQUNBLEtBQUssVUFBbUIsT0FBZ0I7QUFDdEMsY0FBTSxhQUFhLFVBQVUsS0FBSztBQUFBLE1BQ3BDO0FBQUEsTUFDQSxZQUFZLFVBQW1CO0FBQzdCLGNBQU0sWUFBWSxRQUFRO0FBQUEsTUFDNUI7QUFBQSxNQUNBLFFBQVE7QUFDTixjQUFNLFVBQVU7QUFBQSxNQUNsQjtBQUFBLE1BQ0EsU0FBUztBQUNQLGNBQU0sV0FBVztBQUFBLE1BQ25CO0FBQUEsSUFDRjtBQUFBLEVBQ0Y7QUFFQSxPQUFLLFVBQVU7IiwKICAibmFtZXMiOiBbIkV2ZW50RW1pdHRlciIsICJpbXBvcnRfcGhhc2VyIiwgIkV2ZW50RW1pdHRlciIsICJQaGFzZXIiLCAieSIsICJzcHJpdGUiLCAiZGlzdCIsICJQaGFzZXIiXQp9Cg==
