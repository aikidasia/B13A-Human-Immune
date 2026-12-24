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

  // ../tmp/pf-build-phaser-shim-Di3D5h/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-Di3D5h/phaser-global-shim.cjs"(exports, module) {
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
  var BoneAudio = class {
    mgr;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.mgr = createAudio({
        bgmVolume: 0.34,
        sfxVolume: 0.72,
        muteStorageKey: "living_bone_truss_muted",
        defaultSfxMinGapMs: 40
      });
    }
    async initAndUnlock() {
      await this.mgr.unlock();
      if (!this.loaded) {
        this.loaded = true;
        await this.mgr.load({ bgm: "assets/audio/bgm_biotech.mp3" });
      }
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.mgr.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 600 });
      }
    }
    toggleMute() {
      return this.mgr.toggleMute();
    }
    isMuted() {
      return this.mgr.isMuted();
    }
    getBus() {
      if (this.mgr.isMuted() || !this.mgr.context || !this.mgr.sfxGain) return null;
      if (this.mgr.context.state === "suspended") {
        void this.mgr.context.resume();
      }
      return { ctx: this.mgr.context, out: this.mgr.sfxGain };
    }
    playBuild(aligned, level) {
      const bus = this.getBus();
      if (!bus) return;
      const { ctx, out } = bus;
      const now = ctx.currentTime;
      const baseFreq = aligned ? 520 + level * 90 : 390 + level * 60;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(baseFreq * 0.85, now);
      osc.frequency.exponentialRampToValueAtTime(baseFreq, now + 0.05);
      gain.gain.setValueAtTime(1e-3, now);
      gain.gain.linearRampToValueAtTime(0.24, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(1e-3, now + 0.19);
      osc.connect(gain);
      gain.connect(out);
      osc.start(now);
      osc.stop(now + 0.2);
      if (aligned) {
        const shimmer = ctx.createOscillator();
        const sGain = ctx.createGain();
        shimmer.type = "sine";
        shimmer.frequency.setValueAtTime(baseFreq * 1.5, now + 0.03);
        shimmer.frequency.exponentialRampToValueAtTime(baseFreq * 2, now + 0.22);
        sGain.gain.setValueAtTime(1e-3, now + 0.03);
        sGain.gain.linearRampToValueAtTime(0.14, now + 0.06);
        sGain.gain.exponentialRampToValueAtTime(1e-3, now + 0.28);
        shimmer.connect(sGain);
        sGain.connect(out);
        shimmer.start(now + 0.03);
        shimmer.stop(now + 0.3);
      }
    }
    playDissolve() {
      const bus = this.getBus();
      if (!bus) return;
      const { ctx, out } = bus;
      const now = ctx.currentTime;
      const bufferSize = Math.floor(ctx.sampleRate * 0.16);
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;
      const filter = ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(1900, now);
      filter.frequency.exponentialRampToValueAtTime(620, now + 0.15);
      filter.Q.value = 2.2;
      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(0.22, now);
      nGain.gain.exponentialRampToValueAtTime(1e-3, now + 0.16);
      noise.connect(filter);
      filter.connect(nGain);
      nGain.connect(out);
      noise.start(now);
      const chime = ctx.createOscillator();
      const cGain = ctx.createGain();
      chime.type = "sine";
      chime.frequency.setValueAtTime(660, now + 0.04);
      chime.frequency.exponentialRampToValueAtTime(495, now + 0.18);
      cGain.gain.setValueAtTime(1e-3, now + 0.04);
      cGain.gain.linearRampToValueAtTime(0.12, now + 0.06);
      cGain.gain.exponentialRampToValueAtTime(1e-3, now + 0.2);
      chime.connect(cGain);
      cGain.connect(out);
      chime.start(now + 0.04);
      chime.stop(now + 0.21);
    }
    playWorkout(kind) {
      const bus = this.getBus();
      if (!bus) return;
      const { ctx, out } = bus;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = kind === "vitd" ? "sine" : "triangle";
      if (kind === "primary") {
        osc.frequency.setValueAtTime(140, now);
        osc.frequency.exponentialRampToValueAtTime(280, now + 0.22);
      } else if (kind === "secondary") {
        osc.frequency.setValueAtTime(110, now);
        osc.frequency.exponentialRampToValueAtTime(420, now + 0.3);
      } else {
        osc.frequency.setValueAtTime(440, now);
        osc.frequency.exponentialRampToValueAtTime(880, now + 0.32);
      }
      gain.gain.setValueAtTime(1e-3, now);
      gain.gain.linearRampToValueAtTime(0.26, now + 0.03);
      gain.gain.exponentialRampToValueAtTime(1e-3, now + 0.35);
      osc.connect(gain);
      gain.connect(out);
      osc.start(now);
      osc.stop(now + 0.36);
    }
    playIntercept() {
      const bus = this.getBus();
      if (!bus) return;
      const { ctx, out } = bus;
      const now = ctx.currentTime;
      const notes = [587.33, 880, 1174.66];
      notes.forEach((freq, idx) => {
        const t = now + idx * 0.045;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(1e-3, t);
        gain.gain.linearRampToValueAtTime(0.16, t + 0.015);
        gain.gain.exponentialRampToValueAtTime(1e-3, t + 0.2);
        osc.connect(gain);
        gain.connect(out);
        osc.start(t);
        osc.stop(t + 0.22);
      });
    }
    playWarning() {
      const bus = this.getBus();
      if (!bus) return;
      const { ctx, out } = bus;
      const now = ctx.currentTime;
      [0, 0.14].forEach((offset) => {
        const t = now + offset;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(420, t);
        const filter = ctx.createBiquadFilter();
        filter.type = "lowpass";
        filter.frequency.value = 1100;
        gain.gain.setValueAtTime(1e-3, t);
        gain.gain.linearRampToValueAtTime(0.11, t + 0.01);
        gain.gain.exponentialRampToValueAtTime(1e-3, t + 0.11);
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(out);
        osc.start(t);
        osc.stop(t + 0.12);
      });
    }
    playCycleComplete() {
      const bus = this.getBus();
      if (!bus) return;
      const { ctx, out } = bus;
      const now = ctx.currentTime;
      const chord = [293.66, 440, 587.33, 739.99];
      chord.forEach((freq, i) => {
        const t = now + i * 0.06;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(1e-3, t);
        gain.gain.linearRampToValueAtTime(0.14, t + 0.03);
        gain.gain.exponentialRampToValueAtTime(1e-3, t + 0.45);
        osc.connect(gain);
        gain.connect(out);
        osc.start(t);
        osc.stop(t + 0.48);
      });
    }
    playError() {
      const bus = this.getBus();
      if (!bus) return;
      const { ctx, out } = bus;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(190, now);
      osc.frequency.exponentialRampToValueAtTime(125, now + 0.12);
      gain.gain.setValueAtTime(0.16, now);
      gain.gain.exponentialRampToValueAtTime(1e-3, now + 0.13);
      osc.connect(gain);
      gain.connect(out);
      osc.start(now);
      osc.stop(now + 0.14);
    }
    playClick() {
      const bus = this.getBus();
      if (!bus) return;
      const { ctx, out } = bus;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(720, now);
      gain.gain.setValueAtTime(0.09, now);
      gain.gain.exponentialRampToValueAtTime(1e-3, now + 0.05);
      osc.connect(gain);
      gain.connect(out);
      osc.start(now);
      osc.stop(now + 0.055);
    }
  };

  // src/config.ts
  var PALETTE = {
    ivory: 16117990,
    ivoryWarm: 15590611,
    ivoryMuted: 10134686,
    tealDeep: 867142,
    tealMid: 1333862,
    cyan: 2287090,
    amber: 16752412,
    red: 16734815,
    emerald: 7136676
  };
  var ECONOMY = {
    criticalDensity: 25,
    startDensity: 80,
    startCalcium: 54,
    startVitD: 26,
    maxCalcium: 140,
    maxVitD: 100,
    baseStrutCost: 12,
    baseReinforceCost: 10,
    vitDDiscountFactor: 0.75,
    reclaimRatio: 0.7,
    vitDBoostCost: 15,
    vitDBoostDuration: 10,
    secondaryCostVitD: 6,
    primaryCooldownEarth: 6,
    primaryCooldownSpace: 7,
    secondaryCooldown: 11,
    vitDCooldown: 14,
    resistStabilizeSec: 4.5
  };
  function buildTrussNodes() {
    const nodes = [];
    const cols = 5;
    const rows = 4;
    let id = 0;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const t = c / (cols - 1);
        const arch = Math.sin(t * Math.PI);
        const stagger = r === 1 || r === 2 ? r === 1 ? 0.025 : -0.025 : 0;
        const nx = 0.1 + t * 0.8 + stagger * (c > 0 && c < cols - 1 ? 1 : 0);
        let ny;
        if (r === 0) {
          ny = 0.14 - arch * 0.04;
        } else if (r === 1) {
          ny = 0.38 - arch * 0.03;
        } else if (r === 2) {
          ny = 0.62 + arch * 0.03;
        } else {
          ny = 0.86 + arch * 0.04;
        }
        nodes.push({
          id,
          row: r,
          col: c,
          nx,
          ny,
          cortical: r === 0 || r === rows - 1
        });
        id++;
      }
    }
    return nodes;
  }
  function edgeKey(a, b) {
    return a < b ? `${a}-${b}` : `${b}-${a}`;
  }
  function buildValidEdges(nodes) {
    const edges = [];
    const seen = /* @__PURE__ */ new Set();
    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        const a = nodes[i];
        const b = nodes[j];
        const dr = Math.abs(a.row - b.row);
        const dc = Math.abs(a.col - b.col);
        const valid = dr === 0 && dc === 1 || dr === 1 && dc === 0 || dr === 1 && dc === 1;
        if (valid) {
          const k = edgeKey(a.id, b.id);
          if (!seen.has(k)) {
            seen.add(k);
            edges.push([a.id, b.id]);
          }
        }
      }
    }
    return edges;
  }
  var STARTER_STRUTS = [
    [1, 6],
    [6, 11],
    [3, 8],
    [8, 13],
    [6, 7],
    [7, 8],
    [11, 12]
  ];
  var CYCLES = [
    {
      index: 0,
      title: "Walking Gait",
      environment: "earth",
      gravityLabel: "EARTH 1G",
      durationSec: 28,
      paths: [
        { id: "walk-left", nodes: [1, 6, 11, 16], loadWeight: 1 },
        { id: "walk-right", nodes: [3, 8, 13, 18], loadWeight: 1 },
        { id: "walk-arch", nodes: [6, 7, 8], loadWeight: 0.85 }
      ],
      droughtStartSec: null,
      droughtDurationSec: 0,
      meteorIntervalSec: 0,
      baseDensityDecay: 0.35,
      calciumTrickle: 2.8,
      vitDTrickle: 1.8
    },
    {
      index: 1,
      title: "Plyometric Jump",
      environment: "earth",
      gravityLabel: "EARTH 1G",
      durationSec: 30,
      paths: [
        { id: "jump-diag-l", nodes: [0, 6, 12, 18], loadWeight: 1.15 },
        { id: "jump-diag-r", nodes: [4, 8, 12, 16], loadWeight: 1.15 },
        { id: "jump-core", nodes: [2, 7, 12, 17], loadWeight: 1 }
      ],
      droughtStartSec: 12,
      droughtDurationSec: 12,
      meteorIntervalSec: 0,
      baseDensityDecay: 0.55,
      calciumTrickle: 2.5,
      vitDTrickle: 1.6
    },
    {
      index: 2,
      title: "Orbital Microgravity",
      environment: "space",
      gravityLabel: "ORBITAL 0G",
      durationSec: 32,
      paths: [
        { id: "orb-left", nodes: [1, 7, 11, 17], loadWeight: 1.1 },
        { id: "orb-right", nodes: [3, 7, 13, 17], loadWeight: 1.1 },
        { id: "orb-brace", nodes: [10, 11, 12, 13, 14], loadWeight: 0.9 }
      ],
      droughtStartSec: null,
      droughtDurationSec: 0,
      meteorIntervalSec: 4.8,
      baseDensityDecay: 1.65,
      calciumTrickle: 1.2,
      vitDTrickle: 0.9
    },
    {
      index: 3,
      title: "Deep Space Drought",
      environment: "space",
      gravityLabel: "ORBITAL 0G",
      durationSec: 32,
      paths: [
        { id: "deep-l", nodes: [0, 5, 11, 16], loadWeight: 1.25 },
        { id: "deep-r", nodes: [4, 9, 13, 18], loadWeight: 1.25 },
        { id: "deep-cross", nodes: [5, 6, 7, 8, 9], loadWeight: 1.05 }
      ],
      droughtStartSec: 10,
      droughtDurationSec: 14,
      meteorIntervalSec: 3.9,
      baseDensityDecay: 1.9,
      calciumTrickle: 1,
      vitDTrickle: 0.8
    },
    {
      index: 4,
      title: "Re-Entry Landing",
      environment: "earth",
      gravityLabel: "EARTH 1G",
      durationSec: 34,
      paths: [
        { id: "land-l", nodes: [0, 6, 12, 16], loadWeight: 1.35 },
        { id: "land-c", nodes: [2, 7, 12, 17], loadWeight: 1.35 },
        { id: "land-r", nodes: [4, 8, 12, 18], loadWeight: 1.35 },
        { id: "land-tie", nodes: [6, 7, 8], loadWeight: 1 }
      ],
      droughtStartSec: 15,
      droughtDurationSec: 10,
      meteorIntervalSec: 0,
      baseDensityDecay: 0.85,
      calciumTrickle: 2.6,
      vitDTrickle: 1.7
    }
  ];

  // src/hud.ts
  var HudController = class {
    constructor(sim, audio, onStart, onRestart) {
      this.sim = sim;
      this.audio = audio;
      this.onStart = onStart;
      this.onRestart = onRestart;
      this.bindEvents();
      this.syncMuteButton();
    }
    sim;
    audio;
    onStart;
    onRestart;
    uiRoot = document.getElementById("ui-root");
    overlayTitle = document.getElementById("overlay-title");
    overlayEnd = document.getElementById("overlay-end");
    btnStart = document.getElementById("btn-start");
    btnRestart = document.getElementById("btn-restart");
    btnMute = document.getElementById("btn-mute");
    pillDensity = document.getElementById("pill-density");
    valDensity = document.getElementById("val-density");
    barDensity = document.getElementById("bar-density");
    pillCalcium = document.getElementById("pill-calcium");
    valCalcium = document.getElementById("val-calcium");
    valVitD = document.getElementById("val-vitd");
    valCycle = document.getElementById("val-cycle");
    badgeEnv = document.getElementById("badge-env");
    barCycle = document.getElementById("bar-cycle");
    valScore = document.getElementById("val-score");
    alertBanner = document.getElementById("alert-banner");
    toolBlast = document.getElementById("tool-osteoblast");
    toolClast = document.getElementById("tool-osteoclast");
    subBlast = document.getElementById("sub-blast");
    hintStrip = document.getElementById("hint-strip");
    actPrimary = document.getElementById("act-primary");
    lblPrimary = document.getElementById("lbl-primary");
    subPrimary = document.getElementById("sub-primary");
    cdPrimary = document.getElementById("cd-primary");
    actSecondary = document.getElementById("act-secondary");
    lblSecondary = document.getElementById("lbl-secondary");
    subSecondary = document.getElementById("sub-secondary");
    cdSecondary = document.getElementById("cd-secondary");
    actVitD = document.getElementById("act-vitd");
    subVitD = document.getElementById("sub-vitd");
    cdVitD = document.getElementById("cd-vitd");
    endEyebrow = document.getElementById("end-eyebrow");
    endTitle = document.getElementById("end-title");
    endSubtitle = document.getElementById("end-subtitle");
    endScore = document.getElementById("end-score");
    endDensity = document.getElementById("end-density");
    endCycles = document.getElementById("end-cycles");
    isTouch = window.matchMedia("(pointer: coarse)").matches;
    markReady() {
      this.btnStart.disabled = false;
      this.btnStart.textContent = "START REMODELING";
    }
    bindEvents() {
      this.btnStart.addEventListener("click", () => {
        void this.audio.initAndUnlock();
        this.audio.playClick();
        this.onStart();
      });
      this.btnRestart.addEventListener("click", () => {
        void this.audio.initAndUnlock();
        this.audio.playClick();
        this.onRestart();
      });
      this.btnMute.addEventListener("click", () => {
        void this.audio.initAndUnlock();
        this.audio.toggleMute();
        this.syncMuteButton();
      });
      this.toolBlast.addEventListener("click", () => {
        void this.audio.initAndUnlock();
        this.audio.playClick();
        this.sim.setTool("osteoblast");
        this.render(this.sim.getHudSnapshot());
      });
      this.toolClast.addEventListener("click", () => {
        void this.audio.initAndUnlock();
        this.audio.playClick();
        this.sim.setTool("osteoclast");
        this.render(this.sim.getHudSnapshot());
      });
      this.actPrimary.addEventListener("click", () => {
        void this.audio.initAndUnlock();
        if (!this.sim.triggerPrimaryWorkout()) {
          this.audio.playError();
        }
      });
      this.actSecondary.addEventListener("click", () => {
        void this.audio.initAndUnlock();
        if (!this.sim.triggerSecondaryWorkout()) {
          this.audio.playError();
        }
      });
      this.actVitD.addEventListener("click", () => {
        void this.audio.initAndUnlock();
        if (!this.sim.triggerVitDBoost()) {
          this.audio.playError();
        }
      });
    }
    syncMuteButton() {
      const muted = this.audio.isMuted();
      this.btnMute.textContent = muted ? "MUTED" : "SFX ON";
    }
    render(snap) {
      const playing = snap.screen === "playing";
      this.uiRoot.classList.toggle("hud-hidden", !playing);
      this.overlayTitle.classList.toggle("hud-hidden", snap.screen !== "title");
      this.overlayEnd.classList.toggle(
        "hud-hidden",
        snap.screen !== "gameover" && snap.screen !== "victory"
      );
      if (snap.screen === "gameover" || snap.screen === "victory") {
        const won = snap.screen === "victory";
        this.endEyebrow.textContent = won ? "Mission Accomplished \u2022 Grade " + (snap.density >= 80 ? "S" : snap.density >= 60 ? "A" : "B") : "Structural Failure";
        this.endTitle.textContent = won ? "SCAFFOLD MASTERED" : "BONE FRACTURE";
        this.endSubtitle.textContent = won ? `You guided living bone remodeling through Earth 1G workouts, nutrient droughts, and orbital microgravity! (${snap.strutsBuilt} built, ${snap.meteorsIntercepted} pods intercepted)` : `Bone density fell below the 25% fracture threshold during Cycle ${snap.cycleIndex + 1} (${snap.cycleTitle}).`;
        this.endScore.textContent = String(snap.score);
        this.endDensity.textContent = `${snap.peakDensity}%`;
        this.endCycles.textContent = `${won ? snap.totalCycles : snap.cycleIndex} / ${snap.totalCycles}`;
        return;
      }
      if (!playing) return;
      this.valDensity.textContent = `${snap.density}%`;
      this.barDensity.style.width = `${Math.max(0, Math.min(100, snap.density))}%`;
      this.pillDensity.classList.toggle("crit", snap.density < 38);
      this.pillDensity.classList.toggle("warn", snap.density >= 38 && snap.density < 55);
      this.valDensity.className = "stat-val " + (snap.density < 38 ? "red" : snap.density < 55 ? "amber" : "cyan");
      this.barDensity.style.background = snap.density < 38 ? "linear-gradient(90deg, #FF5A5F, #FF9F1C)" : snap.density < 55 ? "linear-gradient(90deg, #FF9F1C, #F5F0E6)" : "linear-gradient(90deg, #EDE4D3, #22E5F2)";
      this.valCalcium.textContent = String(snap.calcium);
      this.pillCalcium.classList.toggle("warn", snap.droughtActive || snap.calcium < snap.strutCost);
      this.valVitD.textContent = String(snap.vitD);
      this.valScore.textContent = String(snap.score);
      this.valCycle.textContent = `CYCLE ${snap.cycleIndex + 1}/${snap.totalCycles} \u2022 ${snap.cycleTitle.toUpperCase()}`;
      this.badgeEnv.textContent = snap.gravityLabel;
      this.badgeEnv.classList.toggle("space", snap.environment === "space");
      this.barCycle.style.width = `${Math.round(snap.cycleProgress * 100)}%`;
      if (snap.alertText) {
        this.alertBanner.textContent = snap.alertText;
        this.alertBanner.className = `visible ${snap.alertKind}`;
      } else if (snap.droughtActive) {
        this.alertBanner.textContent = "ACUTE NUTRIENT DROUGHT \u2014 RECYCLE IDLE STRUTS!";
        this.alertBanner.className = "visible drought";
      } else {
        this.alertBanner.className = "";
      }
      this.toolBlast.classList.toggle("active-blast", snap.tool === "osteoblast");
      this.toolClast.classList.toggle("active-clast", snap.tool === "osteoclast");
      this.subBlast.textContent = `Build ${snap.strutCost} Ca`;
      if (snap.environment === "space") {
        this.hintStrip.textContent = this.isTouch ? "0G Active: Tap drifting micrometeorites for Ca/Vit-D and reinforce glowing vectors." : "0G Active: Click drifting micrometeorites for Ca/Vit-D \u2022 Keys [1/2] Tools \u2022 [Q/W/E] Actions";
      } else if (snap.tool === "osteoclast") {
        this.hintStrip.textContent = this.isTouch ? "Osteoclast Sweep: Drag across weak or idle struts to dissolve & reclaim Calcium." : "Osteoclast Sweep: Click or drag across idle struts to reclaim Calcium \u2022 [1] Osteoblast";
      } else {
        this.hintStrip.textContent = this.isTouch ? "Drag nodes or tap glowing force vectors to build & reinforce ivory struts." : "Drag nodes or click glowing vectors to build \u2022 Aligned +50% \u2022 [1/2] Tools [Q/W/E] Workouts";
      }
      const isSpace = snap.environment === "space";
      this.lblPrimary.innerHTML = `<span class="dot cyan"></span>${isSpace ? "Harness" : "Walk Load"}`;
      this.subPrimary.textContent = snap.cooldowns.primary > 0 ? `Ready ${snap.cooldowns.primary.toFixed(1)}s` : isSpace ? "Halt 0G +Ca" : "+Ca & Density";
      this.actPrimary.disabled = snap.cooldowns.primary > 0;
      this.actPrimary.classList.toggle("ready-glow", snap.cooldowns.primary <= 0);
      this.cdPrimary.style.width = `${snap.cooldowns.primary / snap.cooldowns.primaryMax * 100}%`;
      this.lblSecondary.innerHTML = `<span class="dot amber"></span>${isSpace ? "Centrifuge" : "Jump Pulse"}`;
      this.subSecondary.textContent = snap.cooldowns.secondary > 0 ? `Ready ${snap.cooldowns.secondary.toFixed(1)}s` : `${ECONOMY.secondaryCostVitD} Vit-D \u2022 Burst`;
      this.actSecondary.disabled = snap.cooldowns.secondary > 0 || snap.vitD < ECONOMY.secondaryCostVitD;
      this.actSecondary.classList.toggle(
        "ready-glow",
        snap.cooldowns.secondary <= 0 && snap.vitD >= ECONOMY.secondaryCostVitD
      );
      this.cdSecondary.style.width = `${snap.cooldowns.secondary / snap.cooldowns.secondaryMax * 100}%`;
      this.subVitD.textContent = snap.vitDBoostRemaining > 0 ? `Active ${snap.vitDBoostRemaining.toFixed(0)}s` : snap.cooldowns.vitd > 0 ? `Ready ${snap.cooldowns.vitd.toFixed(1)}s` : `${ECONOMY.vitDBoostCost} Vit-D \u2022 -25% Ca`;
      this.actVitD.disabled = snap.cooldowns.vitd > 0 || snap.vitD < ECONOMY.vitDBoostCost;
      this.actVitD.classList.toggle(
        "ready-glow",
        snap.cooldowns.vitd <= 0 && snap.vitD >= ECONOMY.vitDBoostCost
      );
      this.cdVitD.style.width = `${snap.cooldowns.vitd / snap.cooldowns.vitdMax * 100}%`;
    }
  };

  // src/scenes/TrussScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());
  var TrussScene = class extends import_phaser.default.Scene {
    sim;
    audio;
    onReady;
    onHudFrame;
    bgEarth;
    bgSpace;
    spaceBlend = 0;
    gLattice;
    gVectors;
    gStruts;
    gNodes;
    gOverlay;
    meteorSprites = /* @__PURE__ */ new Map();
    workers = [];
    sparks = [];
    rings = [];
    beams = [];
    // Chamber layout rect in viewport pixels
    chamber = { x: 100, y: 100, w: 800, h: 400 };
    // Pointer interaction state
    dragStartNode = null;
    dragCurrentX = 0;
    dragCurrentY = 0;
    hoveredNode = null;
    hoveredEdge = null;
    sweepActive = false;
    sweepTrail = [];
    resizeHandler;
    constructor() {
      super({ key: "TrussScene" });
    }
    configure(sim, audio, onReady, onHudFrame) {
      this.sim = sim;
      this.audio = audio;
      this.onReady = onReady;
      this.onHudFrame = onHudFrame;
    }
    preload() {
      this.load.image("bg_earth", "assets/backgrounds/bg_earth.png");
      this.load.image("bg_space", "assets/backgrounds/bg_space.png");
      this.load.image("osteoblast", "assets/sprites/osteoblast.png");
      this.load.image("osteoclast", "assets/sprites/osteoclast.png");
      this.load.image("micrometeorite", "assets/sprites/micrometeorite.png");
    }
    create() {
      this.dragStartNode = null;
      this.hoveredNode = null;
      this.hoveredEdge = null;
      this.sweepActive = false;
      this.sweepTrail = [];
      this.workers = [];
      this.sparks = [];
      this.rings = [];
      this.beams = [];
      this.meteorSprites.clear();
      this.bgEarth = this.add.image(0, 0, "bg_earth").setOrigin(0.5, 0.5).setDepth(0);
      this.bgSpace = this.add.image(0, 0, "bg_space").setOrigin(0.5, 0.5).setDepth(1).setAlpha(0);
      this.gLattice = this.add.graphics().setDepth(3);
      this.gVectors = this.add.graphics().setDepth(4);
      this.gStruts = this.add.graphics().setDepth(5);
      this.gNodes = this.add.graphics().setDepth(6);
      this.gOverlay = this.add.graphics().setDepth(9);
      this.updateLayout(this.scale.width, this.scale.height);
      this.resizeHandler = (gameSize) => {
        this.updateLayout(gameSize.width, gameSize.height);
      };
      this.scale.on("resize", this.resizeHandler);
      this.bindInput();
      this.bindSimEvents();
      this.events.once("shutdown", () => {
        if (this.resizeHandler) {
          this.scale.off("resize", this.resizeHandler);
        }
        this.unbindSimEvents();
      });
      this.onReady?.();
    }
    onStrutBuilt = (payload) => {
      this.audio.playBuild(payload.aligned, payload.level);
      const pA = this.nodePos(payload.a);
      const pB = this.nodePos(payload.b);
      const mx = (pA.x + pB.x) * 0.5;
      const my = (pA.y + pB.y) * 0.5;
      const sprite = this.add.image(pA.x, pA.y, "osteoblast").setDepth(8).setScale(0.18);
      this.workers.push({
        sprite,
        ax: pA.x,
        ay: pA.y,
        bx: pB.x,
        by: pB.y,
        t: 0,
        duration: 0.42
      });
      this.emitSparks(mx, my, payload.aligned ? PALETTE.cyan : PALETTE.ivory, 12);
      if (payload.aligned) {
        this.spawnCallout(mx, my - 12, "+50% ALIGNED", "#22E5F2");
      } else if (payload.level > 1) {
        this.spawnCallout(mx, my - 12, `TIER ${payload.level}`, "#F5F0E6");
      }
    };
    onStrutDissolved = (payload) => {
      this.audio.playDissolve();
      const pA = this.nodePos(payload.a);
      const pB = this.nodePos(payload.b);
      const mx = (pA.x + pB.x) * 0.5;
      const my = (pA.y + pB.y) * 0.5;
      const sprite = this.add.image(mx, my, "osteoclast").setDepth(8).setScale(0.2);
      this.workers.push({
        sprite,
        ax: pA.x,
        ay: pA.y,
        bx: pB.x,
        by: pB.y,
        t: 0,
        duration: 0.38
      });
      this.emitSparks(mx, my, PALETTE.amber, 14);
      this.spawnCallout(mx, my - 10, `+${payload.reclaimed} Ca`, "#FF9F1C");
    };
    onWorkoutPulse = (payload) => {
      this.audio.playWorkout(payload.kind);
      const cx = this.chamber.x + this.chamber.w * 0.5;
      const cy = this.chamber.y + this.chamber.h * 0.5;
      const color = payload.kind === "vitd" ? PALETTE.emerald : payload.kind === "secondary" ? PALETTE.amber : PALETTE.cyan;
      this.rings.push({
        x: cx,
        y: cy,
        radius: 28,
        maxRadius: Math.max(this.chamber.w, this.chamber.h) * 0.65,
        color,
        life: 0,
        maxLife: 0.72
      });
      if (payload.bonusCalcium > 0) {
        this.spawnCallout(cx, cy - 26, `+${payload.bonusCalcium} Ca`, "#22E5F2");
      }
      if (payload.bonusDensity > 0) {
        this.spawnCallout(
          cx,
          cy + 4,
          `DENSITY +${payload.bonusDensity.toFixed(1)}%`,
          "#6CE5A4"
        );
      }
    };
    onMeteorIntercepted = (payload) => {
      this.audio.playIntercept();
      const x = this.chamber.x + payload.nx * this.chamber.w;
      const y = this.chamber.y + payload.ny * this.chamber.h;
      this.beams.push({
        x1: this.scale.width * 0.5,
        y1: this.chamber.y + this.chamber.h + 18,
        x2: x,
        y2: y,
        life: 0,
        maxLife: 0.32
      });
      this.emitSparks(x, y, PALETTE.cyan, 16);
      this.emitSparks(x, y, PALETTE.ivory, 8);
      this.spawnCallout(x, y - 14, `+${payload.calcium} Ca  +${payload.vitD} Vit-D`, "#6CE5A4");
    };
    onCycleChanged = () => {
      this.audio.playCycleComplete();
      const cx = this.chamber.x + this.chamber.w * 0.5;
      const cy = this.chamber.y + this.chamber.h * 0.5;
      this.rings.push({
        x: cx,
        y: cy,
        radius: 40,
        maxRadius: this.chamber.w * 0.72,
        color: PALETTE.ivory,
        life: 0,
        maxLife: 0.9
      });
    };
    onWarning = (reason) => {
      if (reason === "low-density" || reason === "drought") {
        this.audio.playWarning();
      } else {
        this.audio.playError();
      }
    };
    bindSimEvents() {
      this.sim.on("strut-built", this.onStrutBuilt);
      this.sim.on("strut-dissolved", this.onStrutDissolved);
      this.sim.on("workout-pulse", this.onWorkoutPulse);
      this.sim.on("meteor-intercepted", this.onMeteorIntercepted);
      this.sim.on("cycle-changed", this.onCycleChanged);
      this.sim.on("warning", this.onWarning);
    }
    unbindSimEvents() {
      this.sim.off("strut-built", this.onStrutBuilt);
      this.sim.off("strut-dissolved", this.onStrutDissolved);
      this.sim.off("workout-pulse", this.onWorkoutPulse);
      this.sim.off("meteor-intercepted", this.onMeteorIntercepted);
      this.sim.off("cycle-changed", this.onCycleChanged);
      this.sim.off("warning", this.onWarning);
    }
    updateLayout(width, height) {
      const w = Math.max(320, width);
      const h = Math.max(240, height);
      const coverScale = Math.max(w / 2048, h / 1024);
      this.bgEarth.setPosition(w * 0.5, h * 0.5).setScale(coverScale);
      this.bgSpace.setPosition(w * 0.5, h * 0.5).setScale(coverScale);
      const topSafe = Math.max(76, h * 0.145);
      const bottomSafe = Math.max(82, h * 0.165);
      const sidePad = Math.max(28, w * 0.065);
      const availW = w - sidePad * 2;
      const availH = Math.max(160, h - topSafe - bottomSafe);
      const targetW = Math.min(availW, availH * 2.15);
      const targetH = Math.min(availH, targetW * 0.62);
      this.chamber = {
        x: (w - targetW) * 0.5,
        y: topSafe + (availH - targetH) * 0.5,
        w: targetW,
        h: targetH
      };
    }
    nodePos(id) {
      const n = this.sim.nodes[id];
      return {
        x: this.chamber.x + n.nx * this.chamber.w,
        y: this.chamber.y + n.ny * this.chamber.h
      };
    }
    findNearestNode(x, y, maxDist) {
      let bestId = null;
      let bestD2 = maxDist * maxDist;
      for (const n of this.sim.nodes) {
        const p = this.nodePos(n.id);
        const dx = p.x - x;
        const dy = p.y - y;
        const d2 = dx * dx + dy * dy;
        if (d2 < bestD2) {
          bestD2 = d2;
          bestId = n.id;
        }
      }
      return bestId;
    }
    findNearestEdge(x, y, maxDist, existingOnly) {
      let bestEdge = null;
      let bestDist = maxDist;
      for (const [a, b] of this.sim.validEdges) {
        const k = edgeKey(a, b);
        if (existingOnly && !this.sim.struts.has(k)) continue;
        const pA = this.nodePos(a);
        const pB = this.nodePos(b);
        const d = pointToSegmentDist(x, y, pA.x, pA.y, pB.x, pB.y);
        if (d < bestDist) {
          bestDist = d;
          bestEdge = [a, b];
        }
      }
      return bestEdge;
    }
    tryInterceptMeteorAt(x, y) {
      const hitRadius = Math.max(38, Math.min(this.chamber.w, this.chamber.h) * 0.11);
      for (const m of this.sim.meteorites) {
        const mx = this.chamber.x + m.nx * this.chamber.w;
        const my = this.chamber.y + m.ny * this.chamber.h;
        const d = Math.hypot(mx - x, my - y);
        if (d <= hitRadius) {
          return this.sim.interceptMeteorite(m.id);
        }
      }
      return false;
    }
    bindInput() {
      this.input.on("pointerdown", (ptr) => {
        void this.audio.initAndUnlock();
        if (this.sim.screen !== "playing") return;
        if (this.tryInterceptMeteorAt(ptr.x, ptr.y)) {
          return;
        }
        this.dragCurrentX = ptr.x;
        this.dragCurrentY = ptr.y;
        if (this.sim.tool === "osteoclast") {
          this.sweepActive = true;
          this.sweepTrail = [{ x: ptr.x, y: ptr.y }];
          const edge2 = this.findNearestEdge(ptr.x, ptr.y, 26, true);
          if (edge2) {
            this.sim.dissolveStrut(edge2[0], edge2[1]);
          }
          return;
        }
        const nodeId = this.findNearestNode(ptr.x, ptr.y, 30);
        if (nodeId !== null) {
          this.dragStartNode = nodeId;
          return;
        }
        const edge = this.findNearestEdge(ptr.x, ptr.y, 24, false);
        if (edge) {
          this.sim.buildOrReinforceStrut(edge[0], edge[1]);
        }
      });
      this.input.on("pointermove", (ptr) => {
        this.dragCurrentX = ptr.x;
        this.dragCurrentY = ptr.y;
        if (this.sim.screen !== "playing") return;
        if (this.sweepActive && ptr.isDown && this.sim.tool === "osteoclast") {
          this.sweepTrail.push({ x: ptr.x, y: ptr.y });
          if (this.sweepTrail.length > 14) this.sweepTrail.shift();
          const edge = this.findNearestEdge(ptr.x, ptr.y, 24, true);
          if (edge) {
            this.sim.dissolveStrut(edge[0], edge[1]);
          }
          return;
        }
        this.hoveredNode = this.findNearestNode(ptr.x, ptr.y, 28);
        this.hoveredEdge = this.hoveredNode === null ? this.findNearestEdge(ptr.x, ptr.y, 22, this.sim.tool === "osteoclast") : null;
      });
      this.input.on("pointerup", (ptr) => {
        if (this.sweepActive) {
          this.sweepActive = false;
          this.sweepTrail = [];
        }
        if (this.dragStartNode !== null && this.sim.screen === "playing") {
          const endNode = this.findNearestNode(ptr.x, ptr.y, 34);
          if (endNode !== null && endNode !== this.dragStartNode) {
            this.sim.buildOrReinforceStrut(this.dragStartNode, endNode);
          }
          this.dragStartNode = null;
        }
      });
    }
    emitSparks(x, y, color, count) {
      for (let i = 0; i < count; i++) {
        const ang = Math.PI * 2 * i / count + Math.random() * 0.4;
        const spd = 35 + Math.random() * 95;
        this.sparks.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          life: 0,
          maxLife: 0.35 + Math.random() * 0.25,
          color,
          size: 2 + Math.random() * 2.5
        });
      }
    }
    spawnCallout(x, y, label, colorHex) {
      const txt = this.add.text(x, y, label, {
        fontFamily: "ChakraPetch, sans-serif",
        fontSize: "14px",
        fontStyle: "bold",
        color: colorHex,
        stroke: "#07222B",
        strokeThickness: 4
      }).setOrigin(0.5, 0.5).setDepth(12);
      this.tweens.add({
        targets: txt,
        y: y - 34,
        alpha: 0,
        duration: 850,
        ease: "Cubic.easeOut",
        onComplete: () => txt.destroy()
      });
    }
    update(_time, deltaMs) {
      const dt = Math.min(deltaMs / 1e3, 0.05);
      this.sim.step(dt);
      const targetSpace = this.sim.currentCycle.environment === "space" ? 1 : 0;
      this.spaceBlend += (targetSpace - this.spaceBlend) * Math.min(1, dt * 3.2);
      this.bgSpace.setAlpha(this.spaceBlend);
      this.updateWorkersAndVfx(dt);
      this.syncMeteorSprites(dt);
      this.renderLattice();
      this.renderForceVectors();
      this.renderStruts();
      this.renderNodes();
      this.renderOverlay();
      this.onHudFrame?.();
    }
    updateWorkersAndVfx(dt) {
      for (let i = this.workers.length - 1; i >= 0; i--) {
        const w = this.workers[i];
        w.t += dt / w.duration;
        if (w.t >= 1) {
          w.sprite.destroy();
          this.workers.splice(i, 1);
          continue;
        }
        const ease = 1 - Math.pow(1 - w.t, 2);
        w.sprite.setPosition(
          import_phaser.default.Math.Linear(w.ax, w.bx, ease),
          import_phaser.default.Math.Linear(w.ay, w.by, ease)
        );
        w.sprite.setAlpha(w.t > 0.72 ? (1 - w.t) / 0.28 : 1);
        w.sprite.setRotation(w.t * Math.PI * 1.4);
      }
      for (let i = this.sparks.length - 1; i >= 0; i--) {
        const s = this.sparks[i];
        s.life += dt;
        if (s.life >= s.maxLife) {
          this.sparks.splice(i, 1);
          continue;
        }
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.vx *= 0.94;
        s.vy *= 0.94;
      }
      for (let i = this.rings.length - 1; i >= 0; i--) {
        const r = this.rings[i];
        r.life += dt;
        if (r.life >= r.maxLife) {
          this.rings.splice(i, 1);
          continue;
        }
        const p = r.life / r.maxLife;
        r.radius = import_phaser.default.Math.Linear(24, r.maxRadius, 1 - Math.pow(1 - p, 2));
      }
      for (let i = this.beams.length - 1; i >= 0; i--) {
        const b = this.beams[i];
        b.life += dt;
        if (b.life >= b.maxLife) {
          this.beams.splice(i, 1);
        }
      }
    }
    syncMeteorSprites(dt) {
      const aliveIds = /* @__PURE__ */ new Set();
      const baseScale = Math.max(0.18, Math.min(0.28, this.chamber.h / 1450));
      for (const m of this.sim.meteorites) {
        aliveIds.add(m.id);
        const x = this.chamber.x + m.nx * this.chamber.w;
        const y = this.chamber.y + m.ny * this.chamber.h;
        let spr = this.meteorSprites.get(m.id);
        if (!spr) {
          spr = this.add.image(x, y, "micrometeorite").setDepth(8).setScale(baseScale);
          this.meteorSprites.set(m.id, spr);
        }
        spr.setPosition(x, y);
        spr.setScale(baseScale * (1 + 0.06 * Math.sin(this.sim.elapsedTotal * 5 + m.id)));
        spr.rotation += m.rotSpeed * dt;
      }
      for (const [id, spr] of this.meteorSprites.entries()) {
        if (!aliveIds.has(id)) {
          spr.destroy();
          this.meteorSprites.delete(id);
        }
      }
    }
    renderLattice() {
      const g = this.gLattice;
      g.clear();
      g.lineStyle(1, PALETTE.cyan, 0.11);
      for (const [a, b] of this.sim.validEdges) {
        const pA = this.nodePos(a);
        const pB = this.nodePos(b);
        g.lineBetween(pA.x, pA.y, pB.x, pB.y);
      }
      g.lineStyle(2.5, PALETTE.ivoryWarm, 0.32);
      for (let c = 0; c < 4; c++) {
        const t1 = this.nodePos(c);
        const t2 = this.nodePos(c + 1);
        g.lineBetween(t1.x, t1.y, t2.x, t2.y);
        const b1 = this.nodePos(15 + c);
        const b2 = this.nodePos(16 + c);
        g.lineBetween(b1.x, b1.y, b2.x, b2.y);
      }
    }
    renderForceVectors() {
      const g = this.gVectors;
      g.clear();
      const t = this.sim.elapsedTotal;
      for (const seg of this.sim.activeSegments.values()) {
        const pA = this.nodePos(seg.a);
        const pB = this.nodePos(seg.b);
        const unsupported = seg.supportRatio < 0.35;
        const stressed = seg.supportRatio >= 0.35 && seg.supportRatio < 0.75;
        const pulse = 0.55 + 0.45 * Math.sin(t * (unsupported ? 7.5 : 3.6));
        const color = unsupported ? PALETTE.red : stressed ? PALETTE.amber : PALETTE.cyan;
        g.lineStyle(unsupported ? 18 : 13, color, (unsupported ? 0.28 : 0.18) * pulse);
        g.lineBetween(pA.x, pA.y, pB.x, pB.y);
        g.lineStyle(unsupported ? 4 : 3, color, unsupported ? 0.92 : 0.68);
        g.lineBetween(pA.x, pA.y, pB.x, pB.y);
        const dx = pB.x - pA.x;
        const dy = pB.y - pA.y;
        const len = Math.hypot(dx, dy);
        if (len > 1) {
          const ux = dx / len;
          const uy = dy / len;
          const px = -uy;
          const py = ux;
          for (let k = 0; k < 2; k++) {
            const frac = (t * 0.65 + k * 0.5) % 1;
            const cx = pA.x + dx * frac;
            const cy = pA.y + dy * frac;
            const sz = unsupported ? 7 : 5.5;
            g.lineStyle(2, color, 0.9);
            g.beginPath();
            g.moveTo(cx - ux * sz + px * sz * 0.65, cy - uy * sz + py * sz * 0.65);
            g.lineTo(cx + ux * 2, cy + uy * 2);
            g.lineTo(cx - ux * sz - px * sz * 0.65, cy - uy * sz - py * sz * 0.65);
            g.strokePath();
          }
        }
        if (unsupported && this.sim.screen === "playing") {
          const mx = (pA.x + pB.x) * 0.5;
          const my = (pA.y + pB.y) * 0.5;
          g.lineStyle(2, PALETTE.amber, 0.45 + 0.45 * pulse);
          g.strokeCircle(mx, my, 9 + pulse * 5);
        }
      }
    }
    renderStruts() {
      const g = this.gStruts;
      g.clear();
      for (const strut of this.sim.struts.values()) {
        const pA = this.nodePos(strut.a);
        const pB = this.nodePos(strut.b);
        const baseWidth = 5.5 + (strut.level - 1) * 3.2;
        const integrityScale = 0.55 + strut.integrity / 100 * 0.45;
        const w = baseWidth * integrityScale;
        const isWeak = strut.integrity < 45;
        const isIdle = !strut.aligned;
        g.lineStyle(w + 4, 334884, 0.68);
        g.lineBetween(pA.x, pA.y, pB.x, pB.y);
        const bodyColor = isWeak ? PALETTE.amber : isIdle ? PALETTE.ivoryMuted : strut.flashTimer > 0 ? 16777215 : PALETTE.ivory;
        g.lineStyle(w, bodyColor, isIdle ? 0.66 : 0.96);
        g.lineBetween(pA.x, pA.y, pB.x, pB.y);
        if (strut.aligned) {
          g.lineStyle(Math.max(1.5, w * 0.3), PALETTE.cyan, 0.78);
          g.lineBetween(pA.x, pA.y, pB.x, pB.y);
        }
        if (strut.level >= 2) {
          const mx = (pA.x + pB.x) * 0.5;
          const my = (pA.y + pB.y) * 0.5;
          const dx = pB.x - pA.x;
          const dy = pB.y - pA.y;
          const len = Math.max(1, Math.hypot(dx, dy));
          const px = -dy / len * (w * 0.65);
          const py = dx / len * (w * 0.65);
          g.lineStyle(2, strut.aligned ? PALETTE.cyan : PALETTE.ivoryWarm, 0.85);
          g.lineBetween(mx - px, my - py, mx + px, my + py);
          if (strut.level === 3) {
            const ux = dx / len * 8;
            const uy = dy / len * 8;
            g.lineBetween(mx + ux - px, my + uy - py, mx + ux + px, my + uy + py);
            g.lineBetween(mx - ux - px, my - uy - py, mx - ux + px, my - uy + py);
          }
        }
      }
    }
    renderNodes() {
      const g = this.gNodes;
      g.clear();
      for (const n of this.sim.nodes) {
        const p = this.nodePos(n.id);
        const isStart = this.dragStartNode === n.id;
        const isHover = this.hoveredNode === n.id;
        const isValidTarget = this.dragStartNode !== null && this.sim.isValidEdge(this.dragStartNode, n.id);
        const radius = n.cortical ? 8.5 : 7;
        if (isValidTarget) {
          const aligned = this.sim.activeSegments.has(edgeKey(this.dragStartNode, n.id));
          g.lineStyle(2.5, aligned ? PALETTE.cyan : PALETTE.ivoryWarm, 0.85);
          g.strokeCircle(p.x, p.y, radius + 6);
        }
        g.fillStyle(467756, 0.95);
        g.fillCircle(p.x, p.y, radius + 2.5);
        g.fillStyle(isStart || isHover ? PALETTE.cyan : PALETTE.ivory, 1);
        g.fillCircle(p.x, p.y, radius);
        g.fillStyle(n.cortical ? PALETTE.tealMid : PALETTE.tealDeep, 1);
        g.fillCircle(p.x, p.y, radius * 0.45);
      }
    }
    renderOverlay() {
      const g = this.gOverlay;
      g.clear();
      if (this.dragStartNode !== null && this.sim.tool === "osteoblast") {
        const pStart = this.nodePos(this.dragStartNode);
        const snapTarget = this.findNearestNode(this.dragCurrentX, this.dragCurrentY, 34);
        const valid = snapTarget !== null && this.sim.isValidEdge(this.dragStartNode, snapTarget);
        const pEnd = valid ? this.nodePos(snapTarget) : { x: this.dragCurrentX, y: this.dragCurrentY };
        const aligned = valid && this.sim.activeSegments.has(edgeKey(this.dragStartNode, snapTarget));
        g.lineStyle(
          valid ? 6 : 3,
          aligned ? PALETTE.cyan : valid ? PALETTE.ivory : PALETTE.amber,
          valid ? 0.85 : 0.45
        );
        g.lineBetween(pStart.x, pStart.y, pEnd.x, pEnd.y);
      }
      if (this.hoveredEdge && this.dragStartNode === null && this.sim.screen === "playing") {
        const pA = this.nodePos(this.hoveredEdge[0]);
        const pB = this.nodePos(this.hoveredEdge[1]);
        const color = this.sim.tool === "osteoclast" ? PALETTE.amber : PALETTE.cyan;
        g.lineStyle(3, color, 0.72);
        g.lineBetween(pA.x, pA.y, pB.x, pB.y);
      }
      if (this.sweepTrail.length > 1) {
        g.lineStyle(5, PALETTE.amber, 0.8);
        g.beginPath();
        g.moveTo(this.sweepTrail[0].x, this.sweepTrail[0].y);
        for (let i = 1; i < this.sweepTrail.length; i++) {
          g.lineTo(this.sweepTrail[i].x, this.sweepTrail[i].y);
        }
        g.strokePath();
      }
      for (const m of this.sim.meteorites) {
        const x = this.chamber.x + m.nx * this.chamber.w;
        const y = this.chamber.y + m.ny * this.chamber.h;
        const pulse = 0.5 + 0.5 * Math.sin(this.sim.elapsedTotal * 6 + m.id);
        g.lineStyle(2, PALETTE.cyan, 0.45 + 0.45 * pulse);
        g.strokeCircle(x, y, 28 + pulse * 6);
      }
      for (const b of this.beams) {
        const alpha = 1 - b.life / b.maxLife;
        g.lineStyle(7, PALETTE.cyan, alpha * 0.35);
        g.lineBetween(b.x1, b.y1, b.x2, b.y2);
        g.lineStyle(2.5, PALETTE.ivory, alpha * 0.95);
        g.lineBetween(b.x1, b.y1, b.x2, b.y2);
      }
      for (const r of this.rings) {
        const alpha = 1 - r.life / r.maxLife;
        g.lineStyle(4 * alpha + 1, r.color, alpha * 0.65);
        g.strokeCircle(r.x, r.y, r.radius);
      }
      for (const s of this.sparks) {
        const alpha = 1 - s.life / s.maxLife;
        g.fillStyle(s.color, alpha);
        g.fillCircle(s.x, s.y, s.size * alpha);
      }
    }
  };
  function pointToSegmentDist(px, py, x1, y1, x2, y2) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const l2 = dx * dx + dy * dy;
    if (l2 === 0) return Math.hypot(px - x1, py - y1);
    let t = ((px - x1) * dx + (py - y1) * dy) / l2;
    t = Math.max(0, Math.min(1, t));
    const projX = x1 + t * dx;
    const projY = y1 + t * dy;
    return Math.hypot(px - projX, py - projY);
  }

  // ../home/sandbox/node_modules/eventemitter3/index.mjs
  var import_index = __toESM(require_eventemitter3(), 1);
  var eventemitter3_default = import_index.default;

  // src/simulation.ts
  var BoneTrussSim = class extends eventemitter3_default {
    nodes;
    validEdges;
    validEdgeSet;
    struts = /* @__PURE__ */ new Map();
    activeSegments = /* @__PURE__ */ new Map();
    meteorites = [];
    screen = "title";
    tool = "osteoblast";
    paused = false;
    density = ECONOMY.startDensity;
    peakDensity = ECONOMY.startDensity;
    calcium = ECONOMY.startCalcium;
    vitD = ECONOMY.startVitD;
    score = 0;
    highScore = 0;
    cycleIndex = 0;
    cycleElapsed = 0;
    droughtActive = false;
    vitDBoostRemaining = 0;
    resistStabilizeRemaining = 0;
    cdPrimary = 0;
    cdSecondary = 0;
    cdVitD = 0;
    strutsBuilt = 0;
    strutsDissolved = 0;
    meteorsIntercepted = 0;
    alertText = "";
    alertKind = "info";
    alertTimer = 0;
    meteorSpawnTimer = 0;
    nextMeteorId = 1;
    lowDensityWarnTimer = 0;
    rngState = 133742;
    elapsedTotal = 0;
    constructor() {
      super();
      this.nodes = buildTrussNodes();
      this.validEdges = buildValidEdges(this.nodes);
      this.validEdgeSet = new Set(this.validEdges.map(([a, b]) => edgeKey(a, b)));
      this.resetWorld("title");
    }
    rand() {
      let t = this.rngState += 1831565813;
      t = Math.imul(t ^ t >>> 15, t | 1);
      t ^= t + Math.imul(t ^ t >>> 7, t | 61);
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    }
    get currentCycle() {
      return CYCLES[Math.min(this.cycleIndex, CYCLES.length - 1)];
    }
    get currentStrutCost() {
      const mult = this.vitDBoostRemaining > 0 ? ECONOMY.vitDDiscountFactor : 1;
      return Math.round(ECONOMY.baseStrutCost * mult);
    }
    get currentReinforceCost() {
      const mult = this.vitDBoostRemaining > 0 ? ECONOMY.vitDDiscountFactor : 1;
      return Math.round(ECONOMY.baseReinforceCost * mult);
    }
    setHighScore(val) {
      if (val > this.highScore) this.highScore = Math.floor(val);
    }
    resetWorld(targetScreen) {
      this.struts.clear();
      this.meteorites = [];
      this.screen = targetScreen;
      this.tool = "osteoblast";
      this.paused = false;
      this.density = ECONOMY.startDensity;
      this.peakDensity = ECONOMY.startDensity;
      this.calcium = ECONOMY.startCalcium;
      this.vitD = ECONOMY.startVitD;
      this.score = 0;
      this.cycleIndex = 0;
      this.cycleElapsed = 0;
      this.droughtActive = false;
      this.vitDBoostRemaining = 0;
      this.resistStabilizeRemaining = 0;
      this.cdPrimary = 0;
      this.cdSecondary = 0;
      this.cdVitD = 0;
      this.strutsBuilt = 0;
      this.strutsDissolved = 0;
      this.meteorsIntercepted = 0;
      this.meteorSpawnTimer = 2;
      this.lowDensityWarnTimer = 0;
      this.rngState = 133742;
      for (const [a, b] of STARTER_STRUTS) {
        const k = edgeKey(a, b);
        this.struts.set(k, {
          key: k,
          a: Math.min(a, b),
          b: Math.max(a, b),
          level: 1,
          integrity: 92,
          stress: 0.15,
          aligned: false,
          flashTimer: 0
        });
      }
      this.rebuildActiveSegments();
      if (targetScreen === "playing") {
        this.showAlert("CYCLE 1 \u2022 EARTH 1G \u2014 REINFORCE GLOWING FORCE VECTORS", "info", 4.5);
      } else {
        this.alertText = "";
        this.alertTimer = 0;
      }
      this.emit("screen-changed", this.screen);
    }
    startGame() {
      this.resetWorld("playing");
    }
    setTool(tool) {
      this.tool = tool;
    }
    showAlert(text, kind, duration = 3.5) {
      this.alertText = text;
      this.alertKind = kind;
      this.alertTimer = duration;
    }
    rebuildActiveSegments() {
      this.activeSegments.clear();
      const cycle = this.currentCycle;
      for (const path of cycle.paths) {
        for (let i = 0; i < path.nodes.length - 1; i++) {
          const a = path.nodes[i];
          const b = path.nodes[i + 1];
          const k = edgeKey(a, b);
          const existing = this.activeSegments.get(k);
          if (existing) {
            existing.loadWeight = Math.min(1.6, existing.loadWeight + path.loadWeight * 0.35);
          } else {
            this.activeSegments.set(k, {
              key: k,
              a: Math.min(a, b),
              b: Math.max(a, b),
              loadWeight: path.loadWeight,
              supportRatio: 0
            });
          }
        }
      }
      for (const strut of this.struts.values()) {
        strut.aligned = this.activeSegments.has(strut.key);
      }
    }
    isValidEdge(a, b) {
      if (a === b) return false;
      return this.validEdgeSet.has(edgeKey(a, b));
    }
    buildOrReinforceStrut(a, b) {
      if (this.screen !== "playing" || !this.isValidEdge(a, b)) return false;
      const k = edgeKey(a, b);
      const existing = this.struts.get(k);
      const aligned = this.activeSegments.has(k);
      if (existing) {
        if (existing.level >= 3 && existing.integrity >= 96) {
          return false;
        }
        const cost2 = this.currentReinforceCost;
        if (this.calcium < cost2) {
          this.emit("warning", "no-calcium");
          this.showAlert("LOW CALCIUM \u2014 DISSOLVE IDLE STRUTS OR TRIGGER WORKOUT", "drought", 2.4);
          return false;
        }
        this.calcium -= cost2;
        existing.level = Math.min(3, existing.level + 1);
        existing.integrity = 100;
        existing.aligned = aligned;
        existing.flashTimer = 0.55;
        this.strutsBuilt++;
        this.score += aligned ? 45 : 20;
        this.density = Math.min(100, this.density + (aligned ? 1.8 : 0.6));
        this.emit("strut-built", {
          a: existing.a,
          b: existing.b,
          level: existing.level,
          aligned,
          cost: cost2
        });
        return true;
      }
      const cost = this.currentStrutCost;
      if (this.calcium < cost) {
        this.emit("warning", "no-calcium");
        this.showAlert("LOW CALCIUM \u2014 USE OSTEOCLAST SWEEP TO RECLAIM Ca", "drought", 2.4);
        return false;
      }
      this.calcium -= cost;
      const nA = Math.min(a, b);
      const nB = Math.max(a, b);
      this.struts.set(k, {
        key: k,
        a: nA,
        b: nB,
        level: 1,
        integrity: 100,
        stress: 0,
        aligned,
        flashTimer: 0.65
      });
      this.strutsBuilt++;
      this.score += aligned ? 50 : 20;
      this.density = Math.min(100, this.density + (aligned ? 2.2 : 0.8));
      this.emit("strut-built", { a: nA, b: nB, level: 1, aligned, cost });
      return true;
    }
    dissolveStrut(a, b) {
      if (this.screen !== "playing") return false;
      const k = edgeKey(a, b);
      const existing = this.struts.get(k);
      if (!existing) return false;
      this.struts.delete(k);
      const invested = ECONOMY.baseStrutCost + (existing.level - 1) * ECONOMY.baseReinforceCost;
      const reclaimed = Math.max(6, Math.round(invested * ECONOMY.reclaimRatio));
      this.calcium = Math.min(ECONOMY.maxCalcium, this.calcium + reclaimed);
      this.strutsDissolved++;
      if (!existing.aligned) {
        this.score += 18;
      }
      this.emit("strut-dissolved", { a: existing.a, b: existing.b, reclaimed });
      return true;
    }
    getSupportedRatio() {
      if (this.activeSegments.size === 0) return 1;
      let total = 0;
      for (const seg of this.activeSegments.values()) {
        total += seg.supportRatio;
      }
      return total / this.activeSegments.size;
    }
    triggerPrimaryWorkout() {
      if (this.screen !== "playing" || this.cdPrimary > 0) return false;
      const cycle = this.currentCycle;
      const supported = this.getSupportedRatio();
      const isSpace = cycle.environment === "space";
      this.cdPrimary = isSpace ? ECONOMY.primaryCooldownSpace : ECONOMY.primaryCooldownEarth;
      const bonusCa = Math.round((isSpace ? 10 : 12) + supported * 12);
      const bonusDensity = Number((1.5 + supported * 3.8).toFixed(1));
      this.calcium = Math.min(ECONOMY.maxCalcium, this.calcium + bonusCa);
      this.vitD = Math.min(ECONOMY.maxVitD, this.vitD + (isSpace ? 4 : 7));
      this.density = Math.min(100, this.density + bonusDensity);
      this.score += Math.round(25 + supported * 40);
      if (isSpace) {
        this.resistStabilizeRemaining = ECONOMY.resistStabilizeSec;
        this.showAlert(`RESISTANCE HARNESS ACTIVE \u2022 0G DECAY HALTED (+${bonusCa} Ca)`, "info", 2.6);
      } else {
        this.showAlert(`WALK LOAD PULSE \u2022 WOLFF'S LAW (+${bonusCa} Ca, +${bonusDensity.toFixed(1)}% DENSITY)`, "info", 2.4);
      }
      for (const strut of this.struts.values()) {
        if (strut.aligned) {
          strut.integrity = Math.min(100, strut.integrity + 12);
          strut.flashTimer = 0.45;
        }
      }
      this.emit("workout-pulse", {
        kind: "primary",
        environment: cycle.environment,
        bonusCalcium: bonusCa,
        bonusDensity,
        supportedPct: Math.round(supported * 100)
      });
      return true;
    }
    triggerSecondaryWorkout() {
      if (this.screen !== "playing" || this.cdSecondary > 0) return false;
      if (this.vitD < ECONOMY.secondaryCostVitD) {
        this.emit("warning", "no-vitd");
        this.showAlert("NEED 6 VITAMIN-D FOR IMPACT PULSE", "drought", 2.2);
        return false;
      }
      const cycle = this.currentCycle;
      const supported = this.getSupportedRatio();
      const isSpace = cycle.environment === "space";
      this.vitD -= ECONOMY.secondaryCostVitD;
      this.cdSecondary = ECONOMY.secondaryCooldown;
      const bonusCa = Math.round(14 + supported * 18);
      const bonusDensity = supported >= 0.45 ? 3.2 + supported * 4.5 : -1.5;
      this.calcium = Math.min(ECONOMY.maxCalcium, this.calcium + bonusCa);
      this.density = Math.max(0, Math.min(100, this.density + bonusDensity));
      this.score += Math.round(40 + supported * 75);
      if (isSpace) {
        this.resistStabilizeRemaining = Math.max(this.resistStabilizeRemaining, 5.5);
        this.showAlert(`CENTRIFUGE SPIN \u2022 ARTIFICIAL 1G (+${bonusCa} Ca)`, "info", 2.8);
      } else if (supported >= 0.45) {
        this.showAlert(`PLYOMETRIC IMPACT \u2022 STRONG TRUSS (+${bonusCa} Ca, +${bonusDensity.toFixed(1)}%)`, "info", 2.8);
      } else {
        this.showAlert("UNDER-SUPPORTED IMPACT \u2014 REINFORCE AMBER VECTORS!", "drought", 2.8);
      }
      for (const strut of this.struts.values()) {
        if (strut.aligned) {
          strut.integrity = Math.min(100, strut.integrity + 18);
          strut.flashTimer = 0.55;
        }
      }
      this.emit("workout-pulse", {
        kind: "secondary",
        environment: cycle.environment,
        bonusCalcium: bonusCa,
        bonusDensity,
        supportedPct: Math.round(supported * 100)
      });
      return true;
    }
    triggerVitDBoost() {
      if (this.screen !== "playing" || this.cdVitD > 0) return false;
      if (this.vitD < ECONOMY.vitDBoostCost) {
        this.emit("warning", "no-vitd");
        this.showAlert("NEED 15 VITAMIN-D FOR MINERALIZATION SURGE", "drought", 2.2);
        return false;
      }
      this.vitD -= ECONOMY.vitDBoostCost;
      this.cdVitD = ECONOMY.vitDCooldown;
      this.vitDBoostRemaining = ECONOMY.vitDBoostDuration;
      this.density = Math.min(100, this.density + 3);
      this.score += 35;
      this.showAlert("VITAMIN-D SURGE \u2022 -25% CALCIUM COST & AUTO-REPAIR (10s)", "info", 3);
      this.emit("workout-pulse", {
        kind: "vitd",
        environment: this.currentCycle.environment,
        bonusCalcium: 0,
        bonusDensity: 3,
        supportedPct: Math.round(this.getSupportedRatio() * 100)
      });
      return true;
    }
    interceptMeteorite(id) {
      if (this.screen !== "playing") return false;
      const idx = this.meteorites.findIndex((m2) => m2.id === id);
      if (idx === -1) return false;
      const m = this.meteorites[idx];
      this.meteorites.splice(idx, 1);
      this.calcium = Math.min(ECONOMY.maxCalcium, this.calcium + m.calciumReward);
      this.vitD = Math.min(ECONOMY.maxVitD, this.vitD + m.vitDReward);
      this.density = Math.min(100, this.density + 1.6);
      this.meteorsIntercepted++;
      this.score += 65;
      this.emit("meteor-intercepted", {
        id: m.id,
        nx: m.nx,
        ny: m.ny,
        calcium: m.calciumReward,
        vitD: m.vitDReward
      });
      return true;
    }
    spawnMeteorite() {
      const fromLeft = this.rand() < 0.5;
      const nx = fromLeft ? -0.05 : 1.05;
      const ny = 0.14 + this.rand() * 0.72;
      const speed = 0.085 + this.rand() * 0.045;
      const vx = fromLeft ? speed : -speed;
      const vy = (this.rand() - 0.5) * 0.028;
      this.meteorites.push({
        id: this.nextMeteorId++,
        nx,
        ny,
        vx,
        vy,
        calciumReward: 18,
        vitDReward: 14,
        life: 0,
        maxLife: 13.5,
        rotSpeed: (this.rand() < 0.5 ? -1 : 1) * (0.4 + this.rand() * 0.5)
      });
    }
    step(dt) {
      const clampedDt = Math.min(Math.max(dt, 0), 0.1);
      this.elapsedTotal += clampedDt;
      if (this.paused) return;
      if (this.screen !== "playing") {
        for (const strut of this.struts.values()) {
          strut.aligned = this.activeSegments.has(strut.key);
          strut.stress = strut.aligned ? 0.25 + 0.15 * Math.sin(this.elapsedTotal * 2.5) : 0.08;
        }
        for (const seg of this.activeSegments.values()) {
          const st = this.struts.get(seg.key);
          seg.supportRatio = st ? 0.85 : 0;
        }
        return;
      }
      const cycle = this.currentCycle;
      this.cycleElapsed += clampedDt;
      this.cdPrimary = Math.max(0, this.cdPrimary - clampedDt);
      this.cdSecondary = Math.max(0, this.cdSecondary - clampedDt);
      this.cdVitD = Math.max(0, this.cdVitD - clampedDt);
      this.vitDBoostRemaining = Math.max(0, this.vitDBoostRemaining - clampedDt);
      this.resistStabilizeRemaining = Math.max(0, this.resistStabilizeRemaining - clampedDt);
      if (this.alertTimer > 0) {
        this.alertTimer -= clampedDt;
        if (this.alertTimer <= 0 && !this.droughtActive) {
          this.alertText = "";
        }
      }
      const shouldDrought = cycle.droughtStartSec !== null && this.cycleElapsed >= cycle.droughtStartSec && this.cycleElapsed < cycle.droughtStartSec + cycle.droughtDurationSec;
      if (shouldDrought !== this.droughtActive) {
        this.droughtActive = shouldDrought;
        this.emit("drought-changed", this.droughtActive);
        if (this.droughtActive) {
          this.emit("warning", "drought");
          this.showAlert("ACUTE NUTRIENT DROUGHT \u2014 RECYCLE IDLE STRUTS WITH OSTEOCLASTS!", "drought", 5);
        } else {
          this.showAlert("NUTRIENT SUPPLY RESTORED", "info", 2.4);
        }
      }
      if (!this.droughtActive) {
        this.calcium = Math.min(ECONOMY.maxCalcium, this.calcium + cycle.calciumTrickle * clampedDt);
        this.vitD = Math.min(ECONOMY.maxVitD, this.vitD + cycle.vitDTrickle * clampedDt);
      }
      let unsupportedLoad = 0;
      let supportedLoad = 0;
      let totalWeight = 0;
      for (const seg of this.activeSegments.values()) {
        totalWeight += seg.loadWeight;
        const strut = this.struts.get(seg.key);
        if (!strut) {
          seg.supportRatio = 0;
          unsupportedLoad += seg.loadWeight;
        } else {
          const levelMult = 1 + (strut.level - 1) * 0.45;
          const capacity = strut.integrity / 100 * levelMult * 1.5;
          seg.supportRatio = Math.min(1, capacity / seg.loadWeight);
          supportedLoad += seg.loadWeight * seg.supportRatio;
          unsupportedLoad += seg.loadWeight * (1 - seg.supportRatio);
          strut.aligned = true;
          strut.stress = Math.max(0.1, Math.min(1, seg.loadWeight / Math.max(0.4, capacity)));
          const microgravityErosion = cycle.environment === "space" && this.resistStabilizeRemaining <= 0 ? 1.8 : 0.35;
          const repair = this.vitDBoostRemaining > 0 ? 4.5 : 0;
          strut.integrity = Math.max(
            15,
            Math.min(100, strut.integrity + (repair - microgravityErosion * strut.stress) * clampedDt)
          );
        }
      }
      let idleCount = 0;
      for (const strut of this.struts.values()) {
        if (strut.flashTimer > 0) strut.flashTimer = Math.max(0, strut.flashTimer - clampedDt);
        if (!this.activeSegments.has(strut.key)) {
          strut.aligned = false;
          strut.stress = 0.05;
          idleCount++;
          const atrophyRate = cycle.environment === "space" ? 3.2 : 1.1;
          strut.integrity = Math.max(12, strut.integrity - atrophyRate * clampedDt);
        }
      }
      const coverage = totalWeight > 0 ? supportedLoad / totalWeight : 1;
      const gapPenalty = totalWeight > 0 ? unsupportedLoad / totalWeight * 2.45 : 0;
      const envDecay = cycle.environment === "space" && this.resistStabilizeRemaining > 0 ? cycle.baseDensityDecay * 0.15 : cycle.baseDensityDecay;
      const vitDSupport = this.vitDBoostRemaining > 0 ? 1.25 : 0;
      const alignmentGain = coverage * (cycle.environment === "space" ? 1.35 : 1.75);
      const clutterDrag = Math.max(0, idleCount - 5) * 0.12;
      const densityDelta = (alignmentGain + vitDSupport - envDecay - gapPenalty - clutterDrag) * clampedDt;
      this.density = Math.max(0, Math.min(100, this.density + densityDelta));
      if (this.density > this.peakDensity) this.peakDensity = this.density;
      if (this.density >= 50) {
        this.score += Math.round((coverage * 12 + this.density / 100 * 6) * clampedDt * 2);
      }
      if (this.density < 42) {
        this.lowDensityWarnTimer -= clampedDt;
        if (this.lowDensityWarnTimer <= 0) {
          this.lowDensityWarnTimer = 3.2;
          this.emit("warning", "low-density");
          if (!this.droughtActive) {
            this.showAlert("WARNING: CRITICAL BONE DENSITY \u2014 REINFORCE NOW!", "crit", 2.4);
          }
        }
      }
      if (cycle.meteorIntervalSec > 0) {
        this.meteorSpawnTimer -= clampedDt;
        if (this.meteorSpawnTimer <= 0 && this.meteorites.length < 3) {
          this.spawnMeteorite();
          this.meteorSpawnTimer = cycle.meteorIntervalSec * (0.8 + this.rand() * 0.4);
        }
      }
      for (let i = this.meteorites.length - 1; i >= 0; i--) {
        const m = this.meteorites[i];
        m.life += clampedDt;
        m.nx += m.vx * clampedDt;
        m.ny += m.vy * clampedDt;
        if (m.ny < 0.12 || m.ny > 0.88) m.vy *= -1;
        if (m.life >= m.maxLife || m.nx < -0.12 || m.nx > 1.12) {
          this.meteorites.splice(i, 1);
        }
      }
      if (this.density < ECONOMY.criticalDensity) {
        this.screen = "gameover";
        if (this.score > this.highScore) this.highScore = Math.floor(this.score);
        this.emit("screen-changed", "gameover");
        return;
      }
      if (this.cycleElapsed >= cycle.durationSec) {
        this.cycleElapsed = 0;
        this.droughtActive = false;
        this.score += Math.round(180 + this.density * 2.5);
        if (this.cycleIndex + 1 >= CYCLES.length) {
          this.screen = "victory";
          if (this.score > this.highScore) this.highScore = Math.floor(this.score);
          this.emit("screen-changed", "victory");
          return;
        }
        this.cycleIndex++;
        const next = this.currentCycle;
        this.meteorites = [];
        this.meteorSpawnTimer = next.meteorIntervalSec > 0 ? 1.6 : 0;
        this.calcium = Math.min(ECONOMY.maxCalcium, this.calcium + 16);
        this.vitD = Math.min(ECONOMY.maxVitD, this.vitD + 10);
        this.rebuildActiveSegments();
        this.emit("cycle-changed", next);
        if (next.environment === "space") {
          this.showAlert(
            `CYCLE ${next.index + 1} \u2022 ORBITAL 0G \u2014 TAP MICROMETEORITES & USE HARNESS!`,
            "drought",
            5
          );
        } else {
          this.showAlert(
            `CYCLE ${next.index + 1} \u2022 ${next.title.toUpperCase()} \u2014 FORCE VECTORS SHIFTED!`,
            "info",
            4.5
          );
        }
      }
    }
    getHudSnapshot() {
      const cycle = this.currentCycle;
      const primaryMax = cycle.environment === "space" ? ECONOMY.primaryCooldownSpace : ECONOMY.primaryCooldownEarth;
      return {
        screen: this.screen,
        density: Math.round(this.density),
        peakDensity: Math.round(this.peakDensity),
        calcium: Math.floor(this.calcium),
        vitD: Math.floor(this.vitD),
        score: Math.floor(this.score),
        highScore: Math.floor(this.highScore),
        cycleIndex: this.cycleIndex,
        totalCycles: CYCLES.length,
        cycleTitle: cycle.title,
        cycleProgress: Math.min(1, this.cycleElapsed / cycle.durationSec),
        environment: cycle.environment,
        gravityLabel: cycle.gravityLabel,
        tool: this.tool,
        droughtActive: this.droughtActive,
        vitDBoostRemaining: this.vitDBoostRemaining,
        resistStabilizeRemaining: this.resistStabilizeRemaining,
        strutCost: this.currentStrutCost,
        reinforceCost: this.currentReinforceCost,
        cooldowns: {
          primary: this.cdPrimary,
          primaryMax,
          secondary: this.cdSecondary,
          secondaryMax: ECONOMY.secondaryCooldown,
          vitd: this.cdVitD,
          vitdMax: ECONOMY.vitDCooldown
        },
        alertText: this.alertText,
        alertKind: this.alertKind,
        strutsBuilt: this.strutsBuilt,
        strutsDissolved: this.strutsDissolved,
        meteorsIntercepted: this.meteorsIntercepted
      };
    }
  };

  // src/main.ts
  var SAVE_KEY = "living_bone_truss_save_v1";
  async function bootstrap() {
    if (document.fonts && document.fonts.ready) {
      try {
        await document.fonts.ready;
      } catch {
      }
    }
    const audio = new BoneAudio();
    const sim = new BoneTrussSim();
    const saved = await loadState(SAVE_KEY, { highScore: 0 });
    sim.setHighScore(saved.highScore || 0);
    let hud;
    const persistHighScore = () => {
      if (sim.highScore > (saved.highScore || 0)) {
        saved.highScore = sim.highScore;
        void saveState(SAVE_KEY, saved);
      }
    };
    sim.on("screen-changed", (screen) => {
      if (screen === "gameover" || screen === "victory") {
        persistHighScore();
      }
      hud.render(sim.getHudSnapshot());
    });
    const startGame = () => {
      sim.startGame();
      hud.render(sim.getHudSnapshot());
    };
    const restartGame = () => {
      sim.startGame();
      hud.render(sim.getHudSnapshot());
    };
    hud = new HudController(sim, audio, startGame, restartGame);
    const scene = new TrussScene();
    scene.configure(
      sim,
      audio,
      () => {
        hud.markReady();
        hud.render(sim.getHudSnapshot());
      },
      () => {
        hud.render(sim.getHudSnapshot());
      }
    );
    const game = new import_phaser2.default.Game({
      type: import_phaser2.default.AUTO,
      parent: "game-container",
      width: window.innerWidth || 1280,
      height: window.innerHeight || 720,
      backgroundColor: "#08262E",
      scale: {
        mode: import_phaser2.default.Scale.RESIZE,
        autoCenter: import_phaser2.default.Scale.NO_CENTER
      },
      render: {
        antialias: true,
        mipmapFilter: "LINEAR_MIPMAP_LINEAR",
        pixelArt: false
      },
      scene: [scene]
    });
    game.events.once("ready", () => {
      const canvas = game.canvas;
      if (canvas) {
        canvas.addEventListener("webglcontextlost", (e) => {
          e.preventDefault();
          sim.paused = true;
        });
        canvas.addEventListener("webglcontextrestored", () => {
          sim.paused = false;
        });
      }
    });
    window.addEventListener("keydown", (e) => {
      if (e.repeat) return;
      const key = e.key.toLowerCase();
      if (sim.screen === "title" && (key === "enter" || key === " ")) {
        e.preventDefault();
        void audio.initAndUnlock();
        startGame();
        return;
      }
      if ((sim.screen === "gameover" || sim.screen === "victory") && (key === "enter" || key === "r")) {
        e.preventDefault();
        void audio.initAndUnlock();
        restartGame();
        return;
      }
      if (sim.screen !== "playing") return;
      if (key === "1") {
        sim.setTool("osteoblast");
        audio.playClick();
      } else if (key === "2") {
        sim.setTool("osteoclast");
        audio.playClick();
      } else if (key === "q") {
        if (!sim.triggerPrimaryWorkout()) audio.playError();
      } else if (key === "w") {
        if (!sim.triggerSecondaryWorkout()) audio.playError();
      } else if (key === "e") {
        if (!sim.triggerVitDBoost()) audio.playError();
      } else if (key === "m") {
        audio.toggleMute();
      }
      hud.render(sim.getHudSnapshot());
    });
    const handle = {
      get state() {
        return {
          screen: sim.screen,
          score: Math.floor(sim.score),
          lives: sim.density >= 25 ? 1 : 0,
          density: Math.round(sim.density),
          calcium: Math.floor(sim.calcium),
          vitD: Math.floor(sim.vitD),
          cycle: sim.cycleIndex + 1,
          environment: sim.currentCycle.environment,
          tool: sim.tool,
          droughtActive: sim.droughtActive,
          player: { x: 0.5, y: 0.5, tool: sim.tool }
        };
      },
      sim(seconds) {
        const steps = Math.max(1, Math.ceil(seconds * 60));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          sim.step(dt);
        }
        hud.render(sim.getHudSnapshot());
      },
      pause() {
        sim.paused = true;
      },
      resume() {
        sim.paused = false;
      },
      start() {
        startGame();
      },
      restart() {
        restartGame();
      }
    };
    window.game = handle;
  }
  void bootstrap();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLURpM0Q1aC9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uLy4uL2hvbWUvc2FuZGJveC9ub2RlX21vZHVsZXMvZXZlbnRlbWl0dGVyMy9pbmRleC5qcyIsICIuLi9zcmMvbWFpbi50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvYXVkaW8udHMiLCAiLi4vc3JjL2F1ZGlvLnRzIiwgIi4uL3NyYy9jb25maWcudHMiLCAiLi4vc3JjL2h1ZC50cyIsICIuLi9zcmMvc2NlbmVzL1RydXNzU2NlbmUudHMiLCAiLi4vLi4vaG9tZS9zYW5kYm94L25vZGVfbW9kdWxlcy9ldmVudGVtaXR0ZXIzL2luZGV4Lm1qcyIsICIuLi9zcmMvc2ltdWxhdGlvbi50cyJdLAogICJzb3VyY2VzQ29udGVudCI6IFsibW9kdWxlLmV4cG9ydHMgPSBnbG9iYWxUaGlzLlBoYXNlcjtcbiIsICIndXNlIHN0cmljdCc7XG5cbnZhciBoYXMgPSBPYmplY3QucHJvdG90eXBlLmhhc093blByb3BlcnR5XG4gICwgcHJlZml4ID0gJ34nO1xuXG4vKipcbiAqIENvbnN0cnVjdG9yIHRvIGNyZWF0ZSBhIHN0b3JhZ2UgZm9yIG91ciBgRUVgIG9iamVjdHMuXG4gKiBBbiBgRXZlbnRzYCBpbnN0YW5jZSBpcyBhIHBsYWluIG9iamVjdCB3aG9zZSBwcm9wZXJ0aWVzIGFyZSBldmVudCBuYW1lcy5cbiAqXG4gKiBAY29uc3RydWN0b3JcbiAqIEBwcml2YXRlXG4gKi9cbmZ1bmN0aW9uIEV2ZW50cygpIHt9XG5cbi8vXG4vLyBXZSB0cnkgdG8gbm90IGluaGVyaXQgZnJvbSBgT2JqZWN0LnByb3RvdHlwZWAuIEluIHNvbWUgZW5naW5lcyBjcmVhdGluZyBhblxuLy8gaW5zdGFuY2UgaW4gdGhpcyB3YXkgaXMgZmFzdGVyIHRoYW4gY2FsbGluZyBgT2JqZWN0LmNyZWF0ZShudWxsKWAgZGlyZWN0bHkuXG4vLyBJZiBgT2JqZWN0LmNyZWF0ZShudWxsKWAgaXMgbm90IHN1cHBvcnRlZCB3ZSBwcmVmaXggdGhlIGV2ZW50IG5hbWVzIHdpdGggYVxuLy8gY2hhcmFjdGVyIHRvIG1ha2Ugc3VyZSB0aGF0IHRoZSBidWlsdC1pbiBvYmplY3QgcHJvcGVydGllcyBhcmUgbm90XG4vLyBvdmVycmlkZGVuIG9yIHVzZWQgYXMgYW4gYXR0YWNrIHZlY3Rvci5cbi8vXG5pZiAoT2JqZWN0LmNyZWF0ZSkge1xuICBFdmVudHMucHJvdG90eXBlID0gT2JqZWN0LmNyZWF0ZShudWxsKTtcblxuICAvL1xuICAvLyBUaGlzIGhhY2sgaXMgbmVlZGVkIGJlY2F1c2UgdGhlIGBfX3Byb3RvX19gIHByb3BlcnR5IGlzIHN0aWxsIGluaGVyaXRlZCBpblxuICAvLyBzb21lIG9sZCBicm93c2VycyBsaWtlIEFuZHJvaWQgNCwgaVBob25lIDUuMSwgT3BlcmEgMTEgYW5kIFNhZmFyaSA1LlxuICAvL1xuICBpZiAoIW5ldyBFdmVudHMoKS5fX3Byb3RvX18pIHByZWZpeCA9IGZhbHNlO1xufVxuXG4vKipcbiAqIFJlcHJlc2VudGF0aW9uIG9mIGEgc2luZ2xlIGV2ZW50IGxpc3RlbmVyLlxuICpcbiAqIEBwYXJhbSB7RnVuY3Rpb259IGZuIFRoZSBsaXN0ZW5lciBmdW5jdGlvbi5cbiAqIEBwYXJhbSB7Kn0gY29udGV4dCBUaGUgY29udGV4dCB0byBpbnZva2UgdGhlIGxpc3RlbmVyIHdpdGguXG4gKiBAcGFyYW0ge0Jvb2xlYW59IFtvbmNlPWZhbHNlXSBTcGVjaWZ5IGlmIHRoZSBsaXN0ZW5lciBpcyBhIG9uZS10aW1lIGxpc3RlbmVyLlxuICogQGNvbnN0cnVjdG9yXG4gKiBAcHJpdmF0ZVxuICovXG5mdW5jdGlvbiBFRShmbiwgY29udGV4dCwgb25jZSkge1xuICB0aGlzLmZuID0gZm47XG4gIHRoaXMuY29udGV4dCA9IGNvbnRleHQ7XG4gIHRoaXMub25jZSA9IG9uY2UgfHwgZmFsc2U7XG59XG5cbi8qKlxuICogQWRkIGEgbGlzdGVuZXIgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHtFdmVudEVtaXR0ZXJ9IGVtaXR0ZXIgUmVmZXJlbmNlIHRvIHRoZSBgRXZlbnRFbWl0dGVyYCBpbnN0YW5jZS5cbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEBwYXJhbSB7RnVuY3Rpb259IGZuIFRoZSBsaXN0ZW5lciBmdW5jdGlvbi5cbiAqIEBwYXJhbSB7Kn0gY29udGV4dCBUaGUgY29udGV4dCB0byBpbnZva2UgdGhlIGxpc3RlbmVyIHdpdGguXG4gKiBAcGFyYW0ge0Jvb2xlYW59IG9uY2UgU3BlY2lmeSBpZiB0aGUgbGlzdGVuZXIgaXMgYSBvbmUtdGltZSBsaXN0ZW5lci5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9XG4gKiBAcHJpdmF0ZVxuICovXG5mdW5jdGlvbiBhZGRMaXN0ZW5lcihlbWl0dGVyLCBldmVudCwgZm4sIGNvbnRleHQsIG9uY2UpIHtcbiAgaWYgKHR5cGVvZiBmbiAhPT0gJ2Z1bmN0aW9uJykge1xuICAgIHRocm93IG5ldyBUeXBlRXJyb3IoJ1RoZSBsaXN0ZW5lciBtdXN0IGJlIGEgZnVuY3Rpb24nKTtcbiAgfVxuXG4gIHZhciBsaXN0ZW5lciA9IG5ldyBFRShmbiwgY29udGV4dCB8fCBlbWl0dGVyLCBvbmNlKVxuICAgICwgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudDtcblxuICBpZiAoIWVtaXR0ZXIuX2V2ZW50c1tldnRdKSBlbWl0dGVyLl9ldmVudHNbZXZ0XSA9IGxpc3RlbmVyLCBlbWl0dGVyLl9ldmVudHNDb3VudCsrO1xuICBlbHNlIGlmICghZW1pdHRlci5fZXZlbnRzW2V2dF0uZm4pIGVtaXR0ZXIuX2V2ZW50c1tldnRdLnB1c2gobGlzdGVuZXIpO1xuICBlbHNlIGVtaXR0ZXIuX2V2ZW50c1tldnRdID0gW2VtaXR0ZXIuX2V2ZW50c1tldnRdLCBsaXN0ZW5lcl07XG5cbiAgcmV0dXJuIGVtaXR0ZXI7XG59XG5cbi8qKlxuICogQ2xlYXIgZXZlbnQgYnkgbmFtZS5cbiAqXG4gKiBAcGFyYW0ge0V2ZW50RW1pdHRlcn0gZW1pdHRlciBSZWZlcmVuY2UgdG8gdGhlIGBFdmVudEVtaXR0ZXJgIGluc3RhbmNlLlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2dCBUaGUgRXZlbnQgbmFtZS5cbiAqIEBwcml2YXRlXG4gKi9cbmZ1bmN0aW9uIGNsZWFyRXZlbnQoZW1pdHRlciwgZXZ0KSB7XG4gIGlmICgtLWVtaXR0ZXIuX2V2ZW50c0NvdW50ID09PSAwKSBlbWl0dGVyLl9ldmVudHMgPSBuZXcgRXZlbnRzKCk7XG4gIGVsc2UgZGVsZXRlIGVtaXR0ZXIuX2V2ZW50c1tldnRdO1xufVxuXG4vKipcbiAqIE1pbmltYWwgYEV2ZW50RW1pdHRlcmAgaW50ZXJmYWNlIHRoYXQgaXMgbW9sZGVkIGFnYWluc3QgdGhlIE5vZGUuanNcbiAqIGBFdmVudEVtaXR0ZXJgIGludGVyZmFjZS5cbiAqXG4gKiBAY29uc3RydWN0b3JcbiAqIEBwdWJsaWNcbiAqL1xuZnVuY3Rpb24gRXZlbnRFbWl0dGVyKCkge1xuICB0aGlzLl9ldmVudHMgPSBuZXcgRXZlbnRzKCk7XG4gIHRoaXMuX2V2ZW50c0NvdW50ID0gMDtcbn1cblxuLyoqXG4gKiBSZXR1cm4gYW4gYXJyYXkgbGlzdGluZyB0aGUgZXZlbnRzIGZvciB3aGljaCB0aGUgZW1pdHRlciBoYXMgcmVnaXN0ZXJlZFxuICogbGlzdGVuZXJzLlxuICpcbiAqIEByZXR1cm5zIHtBcnJheX1cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5ldmVudE5hbWVzID0gZnVuY3Rpb24gZXZlbnROYW1lcygpIHtcbiAgdmFyIG5hbWVzID0gW11cbiAgICAsIGV2ZW50c1xuICAgICwgbmFtZTtcblxuICBpZiAodGhpcy5fZXZlbnRzQ291bnQgPT09IDApIHJldHVybiBuYW1lcztcblxuICBmb3IgKG5hbWUgaW4gKGV2ZW50cyA9IHRoaXMuX2V2ZW50cykpIHtcbiAgICBpZiAoaGFzLmNhbGwoZXZlbnRzLCBuYW1lKSkgbmFtZXMucHVzaChwcmVmaXggPyBuYW1lLnNsaWNlKDEpIDogbmFtZSk7XG4gIH1cblxuICBpZiAoT2JqZWN0LmdldE93blByb3BlcnR5U3ltYm9scykge1xuICAgIHJldHVybiBuYW1lcy5jb25jYXQoT2JqZWN0LmdldE93blByb3BlcnR5U3ltYm9scyhldmVudHMpKTtcbiAgfVxuXG4gIHJldHVybiBuYW1lcztcbn07XG5cbi8qKlxuICogUmV0dXJuIHRoZSBsaXN0ZW5lcnMgcmVnaXN0ZXJlZCBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcmV0dXJucyB7QXJyYXl9IFRoZSByZWdpc3RlcmVkIGxpc3RlbmVycy5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5saXN0ZW5lcnMgPSBmdW5jdGlvbiBsaXN0ZW5lcnMoZXZlbnQpIHtcbiAgdmFyIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnRcbiAgICAsIGhhbmRsZXJzID0gdGhpcy5fZXZlbnRzW2V2dF07XG5cbiAgaWYgKCFoYW5kbGVycykgcmV0dXJuIFtdO1xuICBpZiAoaGFuZGxlcnMuZm4pIHJldHVybiBbaGFuZGxlcnMuZm5dO1xuXG4gIGZvciAodmFyIGkgPSAwLCBsID0gaGFuZGxlcnMubGVuZ3RoLCBlZSA9IG5ldyBBcnJheShsKTsgaSA8IGw7IGkrKykge1xuICAgIGVlW2ldID0gaGFuZGxlcnNbaV0uZm47XG4gIH1cblxuICByZXR1cm4gZWU7XG59O1xuXG4vKipcbiAqIFJldHVybiB0aGUgbnVtYmVyIG9mIGxpc3RlbmVycyBsaXN0ZW5pbmcgdG8gYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcmV0dXJucyB7TnVtYmVyfSBUaGUgbnVtYmVyIG9mIGxpc3RlbmVycy5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5saXN0ZW5lckNvdW50ID0gZnVuY3Rpb24gbGlzdGVuZXJDb3VudChldmVudCkge1xuICB2YXIgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudFxuICAgICwgbGlzdGVuZXJzID0gdGhpcy5fZXZlbnRzW2V2dF07XG5cbiAgaWYgKCFsaXN0ZW5lcnMpIHJldHVybiAwO1xuICBpZiAobGlzdGVuZXJzLmZuKSByZXR1cm4gMTtcbiAgcmV0dXJuIGxpc3RlbmVycy5sZW5ndGg7XG59O1xuXG4vKipcbiAqIENhbGxzIGVhY2ggb2YgdGhlIGxpc3RlbmVycyByZWdpc3RlcmVkIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEByZXR1cm5zIHtCb29sZWFufSBgdHJ1ZWAgaWYgdGhlIGV2ZW50IGhhZCBsaXN0ZW5lcnMsIGVsc2UgYGZhbHNlYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5lbWl0ID0gZnVuY3Rpb24gZW1pdChldmVudCwgYTEsIGEyLCBhMywgYTQsIGE1KSB7XG4gIHZhciBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50O1xuXG4gIGlmICghdGhpcy5fZXZlbnRzW2V2dF0pIHJldHVybiBmYWxzZTtcblxuICB2YXIgbGlzdGVuZXJzID0gdGhpcy5fZXZlbnRzW2V2dF1cbiAgICAsIGxlbiA9IGFyZ3VtZW50cy5sZW5ndGhcbiAgICAsIGFyZ3NcbiAgICAsIGk7XG5cbiAgaWYgKGxpc3RlbmVycy5mbikge1xuICAgIGlmIChsaXN0ZW5lcnMub25jZSkgdGhpcy5yZW1vdmVMaXN0ZW5lcihldmVudCwgbGlzdGVuZXJzLmZuLCB1bmRlZmluZWQsIHRydWUpO1xuXG4gICAgc3dpdGNoIChsZW4pIHtcbiAgICAgIGNhc2UgMTogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0KSwgdHJ1ZTtcbiAgICAgIGNhc2UgMjogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSksIHRydWU7XG4gICAgICBjYXNlIDM6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCwgYTEsIGEyKSwgdHJ1ZTtcbiAgICAgIGNhc2UgNDogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSwgYTIsIGEzKSwgdHJ1ZTtcbiAgICAgIGNhc2UgNTogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSwgYTIsIGEzLCBhNCksIHRydWU7XG4gICAgICBjYXNlIDY6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCwgYTEsIGEyLCBhMywgYTQsIGE1KSwgdHJ1ZTtcbiAgICB9XG5cbiAgICBmb3IgKGkgPSAxLCBhcmdzID0gbmV3IEFycmF5KGxlbiAtMSk7IGkgPCBsZW47IGkrKykge1xuICAgICAgYXJnc1tpIC0gMV0gPSBhcmd1bWVudHNbaV07XG4gICAgfVxuXG4gICAgbGlzdGVuZXJzLmZuLmFwcGx5KGxpc3RlbmVycy5jb250ZXh0LCBhcmdzKTtcbiAgfSBlbHNlIHtcbiAgICB2YXIgbGVuZ3RoID0gbGlzdGVuZXJzLmxlbmd0aFxuICAgICAgLCBqO1xuXG4gICAgZm9yIChpID0gMDsgaSA8IGxlbmd0aDsgaSsrKSB7XG4gICAgICBpZiAobGlzdGVuZXJzW2ldLm9uY2UpIHRoaXMucmVtb3ZlTGlzdGVuZXIoZXZlbnQsIGxpc3RlbmVyc1tpXS5mbiwgdW5kZWZpbmVkLCB0cnVlKTtcblxuICAgICAgc3dpdGNoIChsZW4pIHtcbiAgICAgICAgY2FzZSAxOiBsaXN0ZW5lcnNbaV0uZm4uY2FsbChsaXN0ZW5lcnNbaV0uY29udGV4dCk7IGJyZWFrO1xuICAgICAgICBjYXNlIDI6IGxpc3RlbmVyc1tpXS5mbi5jYWxsKGxpc3RlbmVyc1tpXS5jb250ZXh0LCBhMSk7IGJyZWFrO1xuICAgICAgICBjYXNlIDM6IGxpc3RlbmVyc1tpXS5mbi5jYWxsKGxpc3RlbmVyc1tpXS5jb250ZXh0LCBhMSwgYTIpOyBicmVhaztcbiAgICAgICAgY2FzZSA0OiBsaXN0ZW5lcnNbaV0uZm4uY2FsbChsaXN0ZW5lcnNbaV0uY29udGV4dCwgYTEsIGEyLCBhMyk7IGJyZWFrO1xuICAgICAgICBkZWZhdWx0OlxuICAgICAgICAgIGlmICghYXJncykgZm9yIChqID0gMSwgYXJncyA9IG5ldyBBcnJheShsZW4gLTEpOyBqIDwgbGVuOyBqKyspIHtcbiAgICAgICAgICAgIGFyZ3NbaiAtIDFdID0gYXJndW1lbnRzW2pdO1xuICAgICAgICAgIH1cblxuICAgICAgICAgIGxpc3RlbmVyc1tpXS5mbi5hcHBseShsaXN0ZW5lcnNbaV0uY29udGV4dCwgYXJncyk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcmV0dXJuIHRydWU7XG59O1xuXG4vKipcbiAqIEFkZCBhIGxpc3RlbmVyIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEBwYXJhbSB7RnVuY3Rpb259IGZuIFRoZSBsaXN0ZW5lciBmdW5jdGlvbi5cbiAqIEBwYXJhbSB7Kn0gW2NvbnRleHQ9dGhpc10gVGhlIGNvbnRleHQgdG8gaW52b2tlIHRoZSBsaXN0ZW5lciB3aXRoLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn0gYHRoaXNgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLm9uID0gZnVuY3Rpb24gb24oZXZlbnQsIGZuLCBjb250ZXh0KSB7XG4gIHJldHVybiBhZGRMaXN0ZW5lcih0aGlzLCBldmVudCwgZm4sIGNvbnRleHQsIGZhbHNlKTtcbn07XG5cbi8qKlxuICogQWRkIGEgb25lLXRpbWUgbGlzdGVuZXIgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gVGhlIGxpc3RlbmVyIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBbY29udGV4dD10aGlzXSBUaGUgY29udGV4dCB0byBpbnZva2UgdGhlIGxpc3RlbmVyIHdpdGguXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfSBgdGhpc2AuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUub25jZSA9IGZ1bmN0aW9uIG9uY2UoZXZlbnQsIGZuLCBjb250ZXh0KSB7XG4gIHJldHVybiBhZGRMaXN0ZW5lcih0aGlzLCBldmVudCwgZm4sIGNvbnRleHQsIHRydWUpO1xufTtcblxuLyoqXG4gKiBSZW1vdmUgdGhlIGxpc3RlbmVycyBvZiBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEBwYXJhbSB7RnVuY3Rpb259IGZuIE9ubHkgcmVtb3ZlIHRoZSBsaXN0ZW5lcnMgdGhhdCBtYXRjaCB0aGlzIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBjb250ZXh0IE9ubHkgcmVtb3ZlIHRoZSBsaXN0ZW5lcnMgdGhhdCBoYXZlIHRoaXMgY29udGV4dC5cbiAqIEBwYXJhbSB7Qm9vbGVhbn0gb25jZSBPbmx5IHJlbW92ZSBvbmUtdGltZSBsaXN0ZW5lcnMuXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfSBgdGhpc2AuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUucmVtb3ZlTGlzdGVuZXIgPSBmdW5jdGlvbiByZW1vdmVMaXN0ZW5lcihldmVudCwgZm4sIGNvbnRleHQsIG9uY2UpIHtcbiAgdmFyIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnQ7XG5cbiAgaWYgKCF0aGlzLl9ldmVudHNbZXZ0XSkgcmV0dXJuIHRoaXM7XG4gIGlmICghZm4pIHtcbiAgICBjbGVhckV2ZW50KHRoaXMsIGV2dCk7XG4gICAgcmV0dXJuIHRoaXM7XG4gIH1cblxuICB2YXIgbGlzdGVuZXJzID0gdGhpcy5fZXZlbnRzW2V2dF07XG5cbiAgaWYgKGxpc3RlbmVycy5mbikge1xuICAgIGlmIChcbiAgICAgIGxpc3RlbmVycy5mbiA9PT0gZm4gJiZcbiAgICAgICghb25jZSB8fCBsaXN0ZW5lcnMub25jZSkgJiZcbiAgICAgICghY29udGV4dCB8fCBsaXN0ZW5lcnMuY29udGV4dCA9PT0gY29udGV4dClcbiAgICApIHtcbiAgICAgIGNsZWFyRXZlbnQodGhpcywgZXZ0KTtcbiAgICB9XG4gIH0gZWxzZSB7XG4gICAgZm9yICh2YXIgaSA9IDAsIGV2ZW50cyA9IFtdLCBsZW5ndGggPSBsaXN0ZW5lcnMubGVuZ3RoOyBpIDwgbGVuZ3RoOyBpKyspIHtcbiAgICAgIGlmIChcbiAgICAgICAgbGlzdGVuZXJzW2ldLmZuICE9PSBmbiB8fFxuICAgICAgICAob25jZSAmJiAhbGlzdGVuZXJzW2ldLm9uY2UpIHx8XG4gICAgICAgIChjb250ZXh0ICYmIGxpc3RlbmVyc1tpXS5jb250ZXh0ICE9PSBjb250ZXh0KVxuICAgICAgKSB7XG4gICAgICAgIGV2ZW50cy5wdXNoKGxpc3RlbmVyc1tpXSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy9cbiAgICAvLyBSZXNldCB0aGUgYXJyYXksIG9yIHJlbW92ZSBpdCBjb21wbGV0ZWx5IGlmIHdlIGhhdmUgbm8gbW9yZSBsaXN0ZW5lcnMuXG4gICAgLy9cbiAgICBpZiAoZXZlbnRzLmxlbmd0aCkgdGhpcy5fZXZlbnRzW2V2dF0gPSBldmVudHMubGVuZ3RoID09PSAxID8gZXZlbnRzWzBdIDogZXZlbnRzO1xuICAgIGVsc2UgY2xlYXJFdmVudCh0aGlzLCBldnQpO1xuICB9XG5cbiAgcmV0dXJuIHRoaXM7XG59O1xuXG4vKipcbiAqIFJlbW92ZSBhbGwgbGlzdGVuZXJzLCBvciB0aG9zZSBvZiB0aGUgc3BlY2lmaWVkIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBbZXZlbnRdIFRoZSBldmVudCBuYW1lLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn0gYHRoaXNgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLnJlbW92ZUFsbExpc3RlbmVycyA9IGZ1bmN0aW9uIHJlbW92ZUFsbExpc3RlbmVycyhldmVudCkge1xuICB2YXIgZXZ0O1xuXG4gIGlmIChldmVudCkge1xuICAgIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnQ7XG4gICAgaWYgKHRoaXMuX2V2ZW50c1tldnRdKSBjbGVhckV2ZW50KHRoaXMsIGV2dCk7XG4gIH0gZWxzZSB7XG4gICAgdGhpcy5fZXZlbnRzID0gbmV3IEV2ZW50cygpO1xuICAgIHRoaXMuX2V2ZW50c0NvdW50ID0gMDtcbiAgfVxuXG4gIHJldHVybiB0aGlzO1xufTtcblxuLy9cbi8vIEFsaWFzIG1ldGhvZHMgbmFtZXMgYmVjYXVzZSBwZW9wbGUgcm9sbCBsaWtlIHRoYXQuXG4vL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5vZmYgPSBFdmVudEVtaXR0ZXIucHJvdG90eXBlLnJlbW92ZUxpc3RlbmVyO1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5hZGRMaXN0ZW5lciA9IEV2ZW50RW1pdHRlci5wcm90b3R5cGUub247XG5cbi8vXG4vLyBFeHBvc2UgdGhlIHByZWZpeC5cbi8vXG5FdmVudEVtaXR0ZXIucHJlZml4ZWQgPSBwcmVmaXg7XG5cbi8vXG4vLyBBbGxvdyBgRXZlbnRFbWl0dGVyYCB0byBiZSBpbXBvcnRlZCBhcyBtb2R1bGUgbmFtZXNwYWNlLlxuLy9cbkV2ZW50RW1pdHRlci5FdmVudEVtaXR0ZXIgPSBFdmVudEVtaXR0ZXI7XG5cbi8vXG4vLyBFeHBvc2UgdGhlIG1vZHVsZS5cbi8vXG5pZiAoJ3VuZGVmaW5lZCcgIT09IHR5cGVvZiBtb2R1bGUpIHtcbiAgbW9kdWxlLmV4cG9ydHMgPSBFdmVudEVtaXR0ZXI7XG59XG4iLCAiaW1wb3J0IFBoYXNlciBmcm9tICdwaGFzZXInO1xuaW1wb3J0IHsgbG9hZFN0YXRlLCBzYXZlU3RhdGUgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcbmltcG9ydCB7IEJvbmVBdWRpbyB9IGZyb20gJy4vYXVkaW8nO1xuaW1wb3J0IHsgSHVkQ29udHJvbGxlciB9IGZyb20gJy4vaHVkJztcbmltcG9ydCB7IFRydXNzU2NlbmUgfSBmcm9tICcuL3NjZW5lcy9UcnVzc1NjZW5lJztcbmltcG9ydCB7IEJvbmVUcnVzc1NpbSB9IGZyb20gJy4vc2ltdWxhdGlvbic7XG5pbXBvcnQgdHlwZSB7IEdhbWVIYW5kbGUgfSBmcm9tICcuL3R5cGVzJztcblxuY29uc3QgU0FWRV9LRVkgPSAnbGl2aW5nX2JvbmVfdHJ1c3Nfc2F2ZV92MSc7XG5cbmludGVyZmFjZSBTYXZlRGF0YSB7XG4gIGhpZ2hTY29yZTogbnVtYmVyO1xufVxuXG5hc3luYyBmdW5jdGlvbiBib290c3RyYXAoKTogUHJvbWlzZTx2b2lkPiB7XG4gIGlmIChkb2N1bWVudC5mb250cyAmJiBkb2N1bWVudC5mb250cy5yZWFkeSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBkb2N1bWVudC5mb250cy5yZWFkeTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIFByb2NlZWQgZXZlbiBpZiBmb250IHJlYWRpbmVzcyByZWplY3RzXG4gICAgfVxuICB9XG5cbiAgY29uc3QgYXVkaW8gPSBuZXcgQm9uZUF1ZGlvKCk7XG4gIGNvbnN0IHNpbSA9IG5ldyBCb25lVHJ1c3NTaW0oKTtcblxuICBjb25zdCBzYXZlZCA9IGF3YWl0IGxvYWRTdGF0ZTxTYXZlRGF0YT4oU0FWRV9LRVksIHsgaGlnaFNjb3JlOiAwIH0pO1xuICBzaW0uc2V0SGlnaFNjb3JlKHNhdmVkLmhpZ2hTY29yZSB8fCAwKTtcblxuICBsZXQgaHVkOiBIdWRDb250cm9sbGVyO1xuICBjb25zdCBwZXJzaXN0SGlnaFNjb3JlID0gKCk6IHZvaWQgPT4ge1xuICAgIGlmIChzaW0uaGlnaFNjb3JlID4gKHNhdmVkLmhpZ2hTY29yZSB8fCAwKSkge1xuICAgICAgc2F2ZWQuaGlnaFNjb3JlID0gc2ltLmhpZ2hTY29yZTtcbiAgICAgIHZvaWQgc2F2ZVN0YXRlKFNBVkVfS0VZLCBzYXZlZCk7XG4gICAgfVxuICB9O1xuXG4gIHNpbS5vbignc2NyZWVuLWNoYW5nZWQnLCAoc2NyZWVuKSA9PiB7XG4gICAgaWYgKHNjcmVlbiA9PT0gJ2dhbWVvdmVyJyB8fCBzY3JlZW4gPT09ICd2aWN0b3J5Jykge1xuICAgICAgcGVyc2lzdEhpZ2hTY29yZSgpO1xuICAgIH1cbiAgICBodWQucmVuZGVyKHNpbS5nZXRIdWRTbmFwc2hvdCgpKTtcbiAgfSk7XG5cbiAgY29uc3Qgc3RhcnRHYW1lID0gKCk6IHZvaWQgPT4ge1xuICAgIHNpbS5zdGFydEdhbWUoKTtcbiAgICBodWQucmVuZGVyKHNpbS5nZXRIdWRTbmFwc2hvdCgpKTtcbiAgfTtcblxuICBjb25zdCByZXN0YXJ0R2FtZSA9ICgpOiB2b2lkID0+IHtcbiAgICBzaW0uc3RhcnRHYW1lKCk7XG4gICAgaHVkLnJlbmRlcihzaW0uZ2V0SHVkU25hcHNob3QoKSk7XG4gIH07XG5cbiAgaHVkID0gbmV3IEh1ZENvbnRyb2xsZXIoc2ltLCBhdWRpbywgc3RhcnRHYW1lLCByZXN0YXJ0R2FtZSk7XG5cbiAgY29uc3Qgc2NlbmUgPSBuZXcgVHJ1c3NTY2VuZSgpO1xuICBzY2VuZS5jb25maWd1cmUoXG4gICAgc2ltLFxuICAgIGF1ZGlvLFxuICAgICgpID0+IHtcbiAgICAgIGh1ZC5tYXJrUmVhZHkoKTtcbiAgICAgIGh1ZC5yZW5kZXIoc2ltLmdldEh1ZFNuYXBzaG90KCkpO1xuICAgIH0sXG4gICAgKCkgPT4ge1xuICAgICAgaHVkLnJlbmRlcihzaW0uZ2V0SHVkU25hcHNob3QoKSk7XG4gICAgfVxuICApO1xuXG4gIGNvbnN0IGdhbWUgPSBuZXcgUGhhc2VyLkdhbWUoe1xuICAgIHR5cGU6IFBoYXNlci5BVVRPLFxuICAgIHBhcmVudDogJ2dhbWUtY29udGFpbmVyJyxcbiAgICB3aWR0aDogd2luZG93LmlubmVyV2lkdGggfHwgMTI4MCxcbiAgICBoZWlnaHQ6IHdpbmRvdy5pbm5lckhlaWdodCB8fCA3MjAsXG4gICAgYmFja2dyb3VuZENvbG9yOiAnIzA4MjYyRScsXG4gICAgc2NhbGU6IHtcbiAgICAgIG1vZGU6IFBoYXNlci5TY2FsZS5SRVNJWkUsXG4gICAgICBhdXRvQ2VudGVyOiBQaGFzZXIuU2NhbGUuTk9fQ0VOVEVSLFxuICAgIH0sXG4gICAgcmVuZGVyOiB7XG4gICAgICBhbnRpYWxpYXM6IHRydWUsXG4gICAgICBtaXBtYXBGaWx0ZXI6ICdMSU5FQVJfTUlQTUFQX0xJTkVBUicsXG4gICAgICBwaXhlbEFydDogZmFsc2UsXG4gICAgfSxcbiAgICBzY2VuZTogW3NjZW5lXSxcbiAgfSk7XG5cbiAgLy8gV2ViR0wgY29udGV4dCBsb3NzIHJlc2lsaWVuY2VcbiAgZ2FtZS5ldmVudHMub25jZSgncmVhZHknLCAoKSA9PiB7XG4gICAgY29uc3QgY2FudmFzID0gZ2FtZS5jYW52YXM7XG4gICAgaWYgKGNhbnZhcykge1xuICAgICAgY2FudmFzLmFkZEV2ZW50TGlzdGVuZXIoJ3dlYmdsY29udGV4dGxvc3QnLCAoZSkgPT4ge1xuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIHNpbS5wYXVzZWQgPSB0cnVlO1xuICAgICAgfSk7XG4gICAgICBjYW52YXMuYWRkRXZlbnRMaXN0ZW5lcignd2ViZ2xjb250ZXh0cmVzdG9yZWQnLCAoKSA9PiB7XG4gICAgICAgIHNpbS5wYXVzZWQgPSBmYWxzZTtcbiAgICAgIH0pO1xuICAgIH1cbiAgfSk7XG5cbiAgLy8gRGVza3RvcCBrZXlib2FyZCBzaG9ydGN1dHNcbiAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCAoZSkgPT4ge1xuICAgIGlmIChlLnJlcGVhdCkgcmV0dXJuO1xuICAgIGNvbnN0IGtleSA9IGUua2V5LnRvTG93ZXJDYXNlKCk7XG5cbiAgICBpZiAoc2ltLnNjcmVlbiA9PT0gJ3RpdGxlJyAmJiAoa2V5ID09PSAnZW50ZXInIHx8IGtleSA9PT0gJyAnKSkge1xuICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgdm9pZCBhdWRpby5pbml0QW5kVW5sb2NrKCk7XG4gICAgICBzdGFydEdhbWUoKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBpZiAoKHNpbS5zY3JlZW4gPT09ICdnYW1lb3ZlcicgfHwgc2ltLnNjcmVlbiA9PT0gJ3ZpY3RvcnknKSAmJiAoa2V5ID09PSAnZW50ZXInIHx8IGtleSA9PT0gJ3InKSkge1xuICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgdm9pZCBhdWRpby5pbml0QW5kVW5sb2NrKCk7XG4gICAgICByZXN0YXJ0R2FtZSgpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGlmIChzaW0uc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcblxuICAgIGlmIChrZXkgPT09ICcxJykge1xuICAgICAgc2ltLnNldFRvb2woJ29zdGVvYmxhc3QnKTtcbiAgICAgIGF1ZGlvLnBsYXlDbGljaygpO1xuICAgIH0gZWxzZSBpZiAoa2V5ID09PSAnMicpIHtcbiAgICAgIHNpbS5zZXRUb29sKCdvc3Rlb2NsYXN0Jyk7XG4gICAgICBhdWRpby5wbGF5Q2xpY2soKTtcbiAgICB9IGVsc2UgaWYgKGtleSA9PT0gJ3EnKSB7XG4gICAgICBpZiAoIXNpbS50cmlnZ2VyUHJpbWFyeVdvcmtvdXQoKSkgYXVkaW8ucGxheUVycm9yKCk7XG4gICAgfSBlbHNlIGlmIChrZXkgPT09ICd3Jykge1xuICAgICAgaWYgKCFzaW0udHJpZ2dlclNlY29uZGFyeVdvcmtvdXQoKSkgYXVkaW8ucGxheUVycm9yKCk7XG4gICAgfSBlbHNlIGlmIChrZXkgPT09ICdlJykge1xuICAgICAgaWYgKCFzaW0udHJpZ2dlclZpdERCb29zdCgpKSBhdWRpby5wbGF5RXJyb3IoKTtcbiAgICB9IGVsc2UgaWYgKGtleSA9PT0gJ20nKSB7XG4gICAgICBhdWRpby50b2dnbGVNdXRlKCk7XG4gICAgfVxuICAgIGh1ZC5yZW5kZXIoc2ltLmdldEh1ZFNuYXBzaG90KCkpO1xuICB9KTtcblxuICAvLyBFeHBvc2UgdHlwZWQgd2luZG93LmdhbWUgaGFuZGxlIGZvciBkZXRlcm1pbmlzdGljIHBsYXl0ZXN0aW5nXG4gIGNvbnN0IGhhbmRsZTogR2FtZUhhbmRsZSA9IHtcbiAgICBnZXQgc3RhdGUoKSB7XG4gICAgICByZXR1cm4ge1xuICAgICAgICBzY3JlZW46IHNpbS5zY3JlZW4sXG4gICAgICAgIHNjb3JlOiBNYXRoLmZsb29yKHNpbS5zY29yZSksXG4gICAgICAgIGxpdmVzOiBzaW0uZGVuc2l0eSA+PSAyNSA/IDEgOiAwLFxuICAgICAgICBkZW5zaXR5OiBNYXRoLnJvdW5kKHNpbS5kZW5zaXR5KSxcbiAgICAgICAgY2FsY2l1bTogTWF0aC5mbG9vcihzaW0uY2FsY2l1bSksXG4gICAgICAgIHZpdEQ6IE1hdGguZmxvb3Ioc2ltLnZpdEQpLFxuICAgICAgICBjeWNsZTogc2ltLmN5Y2xlSW5kZXggKyAxLFxuICAgICAgICBlbnZpcm9ubWVudDogc2ltLmN1cnJlbnRDeWNsZS5lbnZpcm9ubWVudCxcbiAgICAgICAgdG9vbDogc2ltLnRvb2wsXG4gICAgICAgIGRyb3VnaHRBY3RpdmU6IHNpbS5kcm91Z2h0QWN0aXZlLFxuICAgICAgICBwbGF5ZXI6IHsgeDogMC41LCB5OiAwLjUsIHRvb2w6IHNpbS50b29sIH0sXG4gICAgICB9O1xuICAgIH0sXG4gICAgc2ltKHNlY29uZHM6IG51bWJlcikge1xuICAgICAgY29uc3Qgc3RlcHMgPSBNYXRoLm1heCgxLCBNYXRoLmNlaWwoc2Vjb25kcyAqIDYwKSk7XG4gICAgICBjb25zdCBkdCA9IHNlY29uZHMgLyBzdGVwcztcbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgc3RlcHM7IGkrKykge1xuICAgICAgICBzaW0uc3RlcChkdCk7XG4gICAgICB9XG4gICAgICBodWQucmVuZGVyKHNpbS5nZXRIdWRTbmFwc2hvdCgpKTtcbiAgICB9LFxuICAgIHBhdXNlKCkge1xuICAgICAgc2ltLnBhdXNlZCA9IHRydWU7XG4gICAgfSxcbiAgICByZXN1bWUoKSB7XG4gICAgICBzaW0ucGF1c2VkID0gZmFsc2U7XG4gICAgfSxcbiAgICBzdGFydCgpIHtcbiAgICAgIHN0YXJ0R2FtZSgpO1xuICAgIH0sXG4gICAgcmVzdGFydCgpIHtcbiAgICAgIHJlc3RhcnRHYW1lKCk7XG4gICAgfSxcbiAgfTtcblxuICB3aW5kb3cuZ2FtZSA9IGhhbmRsZTtcbn1cblxudm9pZCBib290c3RyYXAoKTtcbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgUGxhdGZvcm0gc3RvcmFnZSwgYXV0by1zYXZlLCBhbmQgdG91Y2gtZ2FtZXBhZCBoZWxwZXJzIGZvclxuICogUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogV3JhcHMgYHdpbmRvdy5waWxsb3dmb3J0Py5zdG9yYWdlYCAod2l0aCBhIHNhZmUgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2sgZm9yXG4gKiBsb2NhbCBwbGF5dGVzdHMgYW5kIHN0YW5kYWxvbmUgcHJldmlld3MpIGFuZCBgd2luZG93LnBpbGxvd2ZvcnQ/LmdhbWVwYWRgXG4gKiBzbyBnYW1lcyBkbyBub3QgbmVlZCB0byByZS1pbXBsZW1lbnQgcGVyc2lzdGVuY2UgcGx1bWJpbmcgb3IgcmVhZCBTREsgYC5kLnRzYFxuICogZmlsZXMgb24gZXZlcnkgYnVpbGQuXG4gKi9cblxuLyoqIEEgdG91Y2gtZ2FtZXBhZCBidXR0b24gc3BlYyBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IHR5cGUgR2FtZXBhZEJ1dHRvbiA9IHRydWUgfCBzdHJpbmcgfCB7bGFiZWw6IHN0cmluZzsga2V5OiBzdHJpbmd9O1xuXG4vKiogVG91Y2gtZ2FtZXBhZCBjb250cm9sIGxheW91dCBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBHYW1lcGFkQ29udHJvbHMge1xuICBkcGFkPzogdHJ1ZSB8ICdhcnJvd3MnIHwgJ3dhc2QnO1xuICBhPzogR2FtZXBhZEJ1dHRvbjtcbiAgYj86IEdhbWVwYWRCdXR0b247XG4gIHg/OiBHYW1lcGFkQnV0dG9uO1xuICB5PzogR2FtZXBhZEJ1dHRvbjtcbiAgbG9vaz86IChkeDogbnVtYmVyLCBkeTogbnVtYmVyKSA9PiB2b2lkO1xuICB6b29tPzogdHJ1ZTtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHJlZ2lzdGVyQXV0b1NhdmUoKSwgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvc3RvcmFnZS5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXV0b1NhdmVPcHRpb25zIHtcbiAgLyoqIFBlcmlvZGljIHNhdmUgaW50ZXJ2YWwgaW4gbXMgKGRlZmF1bHQgMTAwMDAsIG1pbiAxMDAwOyAwIGRpc2FibGVzKS4gKi9cbiAgaW50ZXJ2YWxNcz86IG51bWJlcjtcbiAgLyoqIFdoZW4gc2V0LCBwZXJzaXN0cyB0aGUgY2FsbGJhY2sncyByZXR1cm4gdmFsdWUgdW5kZXIgdGhpcyBzaW5nbGUga2V5LiAqL1xuICBrZXk/OiBzdHJpbmc7XG59XG5cbi8qKiBDYWxsYmFjayBwYXNzZWQgdG8gcmVnaXN0ZXJBdXRvU2F2ZSgpLiAqL1xuZXhwb3J0IHR5cGUgQXV0b1NhdmVDYWxsYmFjayA9IChcbiAgcmVhc29uOiBzdHJpbmcsXG4pID0+XG4gIHwgUmVjb3JkPHN0cmluZywgdW5rbm93bj5cbiAgfCB1bmtub3duXG4gIHwgdm9pZFxuICB8IFByb21pc2U8UmVjb3JkPHN0cmluZywgdW5rbm93bj4gfCB1bmtub3duIHwgdm9pZD47XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0U3RvcmFnZSB7XG4gIGdldDxUID0gdW5rbm93bj4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZT86IFQpOiBQcm9taXNlPFQgfCBudWxsPjtcbiAgc2V0PFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD47XG4gIGRlbGV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD47XG4gIG9uQXV0b1NhdmUoY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssIG9wdGlvbnM/OiBBdXRvU2F2ZU9wdGlvbnMpOiAoKSA9PiB2b2lkO1xufVxuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydEdsb2JhbCB7XG4gIHN0b3JhZ2U/OiBQaWxsb3dmb3J0U3RvcmFnZTtcbiAgZ2FtZXBhZD86IHtcbiAgICBzZXRDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQ7XG4gIH07XG59XG5cbi8qKlxuICogTWF4IHRpbWUgKG1zKSB0byB3YWl0IGZvciB0aGUgcGFyZW50LWZyYW1lIHN0b3JhZ2UgYnJpZGdlIGJlZm9yZSBmYWxsaW5nIGJhY2tcbiAqIHRvIGBsb2NhbFN0b3JhZ2VgLiBQcmV2ZW50cyAxNXMgZnJlZXplcyB3aGVuIGEgZ2FtZSBpcyBlbWJlZGRlZCBpbiBhbiBpZnJhbWVcbiAqIHdpdGhvdXQgUGlsbG93Zm9ydCdzIHN0b3JhZ2UgaG9zdCAoZS5nLiBaaXBsaW5lIFN4UyBvciBDcm93ZFBpeCkuXG4gKi9cbmNvbnN0IEhPU1RfU1RPUkFHRV9USU1FT1VUX01TID0gMjAwMDtcblxuLyoqIFN0b3JhZ2UgaW5zdGFuY2VzIHRoYXQgdGltZWQgb3V0IHdpdGggbm8gaG9zdCByZXNwb25kZXIgKGNpcmN1aXQgYnJlYWtlcikuICovXG5jb25zdCB0aW1lZE91dFN0b3JhZ2VzID0gbmV3IFdlYWtTZXQ8UGlsbG93Zm9ydFN0b3JhZ2U+KCk7XG5cbmZ1bmN0aW9uIGdldFBpbGxvd2ZvcnQoKTogUGlsbG93Zm9ydEdsb2JhbCB8IHVuZGVmaW5lZCB7XG4gIHJldHVybiAoZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9KS5waWxsb3dmb3J0O1xufVxuXG5mdW5jdGlvbiBjYWxsSG9zdFN0b3JhZ2U8VD4oXG4gIHN0b3JhZ2U6IFBpbGxvd2ZvcnRTdG9yYWdlLFxuICBmbjogKCkgPT4gUHJvbWlzZTxUPixcbik6IFByb21pc2U8VD4ge1xuICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gUHJvbWlzZS5yZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICB9XG4gIHJldHVybiBuZXcgUHJvbWlzZTxUPigocmVzb2x2ZSwgcmVqZWN0KSA9PiB7XG4gICAgbGV0IHNldHRsZWQgPSBmYWxzZTtcbiAgICBjb25zdCB0aW1lciA9IHNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgaWYgKHNldHRsZWQpIHJldHVybjtcbiAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgdGltZWRPdXRTdG9yYWdlcy5hZGQoc3RvcmFnZSk7XG4gICAgICBjb25zb2xlLndhcm4oXG4gICAgICAgICdbd2ViLWtpdF0gaG9zdCBzdG9yYWdlIHRpbWVkIG91dDsgZmFsbGluZyBiYWNrIHRvIGxvY2FsU3RvcmFnZSBmb3IgdGhpcyBzZXNzaW9uLicsXG4gICAgICApO1xuICAgICAgcmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgICB9LCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyk7XG5cbiAgICBQcm9taXNlLnJlc29sdmUoKVxuICAgICAgLnRoZW4oZm4pXG4gICAgICAudGhlbihcbiAgICAgICAgKHZhbHVlKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVzb2x2ZSh2YWx1ZSk7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgICAoZXJyKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVqZWN0KGVycik7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgKTtcbiAgfSk7XG59XG5cbmZ1bmN0aW9uIHJlYWRMb2NhbFN0b3JhZ2U8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFQge1xuICB0cnkge1xuICAgIGNvbnN0IHJhdyA9IGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5nZXRJdGVtKGtleSk7XG4gICAgaWYgKHJhdyA9PT0gbnVsbCB8fCByYXcgPT09IHVuZGVmaW5lZCkgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgICByZXR1cm4gSlNPTi5wYXJzZShyYXcpIGFzIFQ7XG4gIH0gY2F0Y2gge1xuICAgIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gIH1cbn1cblxuZnVuY3Rpb24gd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5OiBzdHJpbmcsIHZhbHVlOiB1bmtub3duKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgaWYgKHZhbHVlID09PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGNvbnN0IHNlcmlhbGl6ZWQgPSBKU09OLnN0cmluZ2lmeSh2YWx1ZSk7XG4gICAgaWYgKHNlcmlhbGl6ZWQgIT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnNldEl0ZW0oa2V5LCBzZXJpYWxpemVkKTtcbiAgICB9XG4gIH0gY2F0Y2gge1xuICAgIC8vIE9wYXF1ZSBibG9iOiBpZnJhbWVzIGFuZCBxdW90YSBlcnJvcnMgdGhyb3c7IGlnbm9yZSBzYWZlbHkuXG4gIH1cbn1cblxuLyoqXG4gKiBSZWFkcyBwZXJzaXN0ZWQgSlNPTiBmb3IgYGtleWAsIGZhbGxpbmcgYmFjayB0byBgbG9jYWxTdG9yYWdlYCBhbmQgdGhlblxuICogYGRlZmF1bHRWYWx1ZWAgd2hlbiBtaXNzaW5nIG9yIHVucmVhZGFibGUuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBsb2FkU3RhdGU8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZ2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IHZhbHVlID0gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+XG4gICAgICAgIHN0b3JhZ2UuZ2V0PFQ+KGtleSwgZGVmYXVsdFZhbHVlKSxcbiAgICAgICk7XG4gICAgICByZXR1cm4gdmFsdWUgPT09IG51bGwgfHwgdmFsdWUgPT09IHVuZGVmaW5lZCA/IGRlZmF1bHRWYWx1ZSA6IHZhbHVlO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgcmV0dXJuIHJlYWRMb2NhbFN0b3JhZ2Uoa2V5LCBkZWZhdWx0VmFsdWUpO1xufVxuXG4vKipcbiAqIFBlcnNpc3RzIEpTT04tc2VyaWFsaXphYmxlIGB2YWx1ZWAgdW5kZXIgYGtleWAgdmlhIHBsYXRmb3JtIHN0b3JhZ2UsIGZhbGxpbmdcbiAqIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAuIE5ldmVyIHRocm93cyBvbiBzdG9yYWdlIHVuYXZhaWxhYmlsaXR5LlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gc2F2ZVN0YXRlPFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uc2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIHJldHVybiBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5zZXQoa2V5LCB2YWx1ZSkpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5LCB2YWx1ZSk7XG4gIHJldHVybiB2YWx1ZTtcbn1cblxuLyoqIERlbGV0ZXMgYGtleWAgZnJvbSBwbGF0Zm9ybSBzdG9yYWdlIChvciBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjaykuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gZGVsZXRlU3RhdGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmRlbGV0ZSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5kZWxldGUoa2V5KSk7XG4gICAgICByZXR1cm47XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB0cnkge1xuICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpbiBvcGFxdWUgaWZyYW1lcy5cbiAgfVxufVxuXG5mdW5jdGlvbiBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiB2b2lkIHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIHdyaXRlTG9jYWxTdG9yYWdlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBmb3IgKGNvbnN0IFtrLCB2XSBvZiBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KSkge1xuICAgICAgaWYgKHYgIT09IHVuZGVmaW5lZCkgd3JpdGVMb2NhbFN0b3JhZ2Uoaywgdik7XG4gICAgfVxuICB9XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogUHJvbWlzZTx2b2lkPiB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICBhd2FpdCBzYXZlU3RhdGUob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPilcbiAgICAgICAgLmZpbHRlcigoWywgdl0pID0+IHYgIT09IHVuZGVmaW5lZClcbiAgICAgICAgLm1hcCgoW2ssIHZdKSA9PiBzYXZlU3RhdGUoaywgdikpLFxuICAgICk7XG4gIH1cbn1cblxuLyoqXG4gKiBSZWdpc3RlcnMgYW4gYXV0by1zYXZlIGNhbGxiYWNrIHVzaW5nIGBwaWxsb3dmb3J0LnN0b3JhZ2Uub25BdXRvU2F2ZWAgd2hlblxuICogYXZhaWxhYmxlLCBvciBmYWxscyBiYWNrIHRvIGB2aXNpYmlsaXR5Y2hhbmdlYCwgYHBhZ2VoaWRlYCwgYW5kIGEgcGVyaW9kaWNcbiAqIHRpbWVyIHdyaXRpbmcgdGhyb3VnaCBgc2F2ZVN0YXRlYC4gUmV0dXJucyBgdW5zdWJzY3JpYmUoKWAuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiByZWdpc3RlckF1dG9TYXZlKFxuICBjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjayxcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zID0ge30sXG4pOiAoKSA9PiB2b2lkIHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/Lm9uQXV0b1NhdmUgJiYgIXRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIHN0b3JhZ2Uub25BdXRvU2F2ZShhc3luYyAocmVhc29uKSA9PiB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgICAgIHJldHVybiB1bmRlZmluZWQ7XG4gICAgICB9XG4gICAgICAvLyBNaXJyb3IgdG8gbG9jYWxTdG9yYWdlIChjYXVnaHQgbm8tb3AgaW4gcmVhbCBQaWxsb3dmb3J0IGdhbWUgaWZyYW1lcylcbiAgICAgIC8vIHNvIGhvc3RsZXNzIGlmcmFtZXMgc3RpbGwgcGVyc2lzdCBpZiBubyBlYXJsaWVyIHJlYWQgdGltZWQgb3V0LCB3aGlsZVxuICAgICAgLy8gcmV0dXJuaW5nIGBkYXRhYCBwcmVzZXJ2ZXMgc3RvcmFnZS5qcydzIHNldEJhdGNoICsgZmx1c2hJbW1lZGlhdGUuXG4gICAgICBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKGRhdGEsIG9wdGlvbnMpO1xuICAgICAgcmV0dXJuIGRhdGE7XG4gICAgfSwgb3B0aW9ucyk7XG4gIH1cblxuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgY29uc3QgcnVuID0gYXN5bmMgKHJlYXNvbjogc3RyaW5nKSA9PiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgIH0gY2F0Y2ggKGVycm9yKSB7XG4gICAgICBjb25zb2xlLmVycm9yKCdbd2ViLWtpdF0gYXV0by1zYXZlOicsIGVycm9yKTtcbiAgICB9XG4gIH07XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IGxpc3RlbmVyT3B0cyA9IHtzaWduYWw6IGFib3J0LnNpZ25hbH07XG4gIGNvbnN0IGRvYyA9IChnbG9iYWxUaGlzIGFzIHtkb2N1bWVudD86IERvY3VtZW50fSkuZG9jdW1lbnQ7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGRvYz8uYWRkRXZlbnRMaXN0ZW5lcihcbiAgICAndmlzaWJpbGl0eWNoYW5nZScsXG4gICAgKCkgPT4ge1xuICAgICAgaWYgKGRvYz8udmlzaWJpbGl0eVN0YXRlID09PSAnaGlkZGVuJykgdm9pZCBydW4oJ3Zpc2liaWxpdHljaGFuZ2UnKTtcbiAgICB9LFxuICAgIGxpc3RlbmVyT3B0cyxcbiAgKTtcbiAgd2luPy5hZGRFdmVudExpc3RlbmVyKCdwYWdlaGlkZScsICgpID0+IHZvaWQgcnVuKCdwYWdlaGlkZScpLCBsaXN0ZW5lck9wdHMpO1xuXG4gIGNvbnN0IHJhd0ludGVydmFsID0gb3B0aW9ucy5pbnRlcnZhbE1zID8/IDEwMDAwO1xuICBsZXQgdGltZXI6IFJldHVyblR5cGU8dHlwZW9mIHNldEludGVydmFsPiB8IG51bGwgPSBudWxsO1xuICBpZiAoTnVtYmVyLmlzRmluaXRlKHJhd0ludGVydmFsKSAmJiByYXdJbnRlcnZhbCA+IDApIHtcbiAgICBjb25zdCBjbGFtcGVkTXMgPSBNYXRoLm1heCgxMDAwLCByYXdJbnRlcnZhbCk7XG4gICAgdGltZXIgPSBzZXRJbnRlcnZhbCgoKSA9PiB2b2lkIHJ1bignaW50ZXJ2YWwnKSwgY2xhbXBlZE1zKTtcbiAgfVxuXG4gIHJldHVybiAoKSA9PiB7XG4gICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgIGFib3J0LmFib3J0KCk7XG4gICAgaWYgKHRpbWVyICE9PSBudWxsKSBjbGVhckludGVydmFsKHRpbWVyKTtcbiAgfTtcbn1cblxuLyoqXG4gKiBTaG93cyBvciB1cGRhdGVzIHRvdWNoIGNvbnRyb2xzIG9uIHBob25lcywgb3IgaGlkZXMgdGhlbSB3aGVuIGBudWxsYC5cbiAqIFNhZmUgbm8tb3Agd2hlbiB0aGUgdG91Y2gtZ2FtZXBhZCBzY3JpcHQgaXMgbm90IGxvYWRlZC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHNldFRvdWNoQ29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICAoXG4gICAgICBnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH1cbiAgICApLnBpbGxvd2ZvcnQ/LmdhbWVwYWQ/LnNldENvbnRyb2xzKGNvbnRyb2xzKTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGlmIHRvdWNoLWdhbWVwYWQgaG9zdCBzY3JpcHQgaXMgdW5hdmFpbGFibGUuXG4gIH1cbn1cbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgRW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBwbHVtYmluZyBmb3IgUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogSGFuZGxlcyBmaXJzdC1nZXN0dXJlIEF1ZGlvQ29udGV4dCB1bmxvY2ssIGlmcmFtZS1zYWZlIGBmZXRjaChzdHJpbmcpYCBhdWRpb1xuICogbG9hZGluZywgbG9vcGluZyBCR00gd2l0aCBjcm9zc2ZhZGUvc3RvcCwgcmF0ZS1saW1pdGVkIG9uZS1zaG90IFNGWCwgdm9sdW1lXG4gKiBidXNlcywgYW5kIG9wdGlvbmFsIG11dGUgcGVyc2lzdGVuY2UuIENvbnRhaW5zIG5vIHByZXNldCBzb3VuZHM7IGV4cG9zZXNcbiAqIGBjb250ZXh0YCBhbmQgYHNmeEdhaW5gL2BiZ21HYWluYCBzbyBnYW1lcyB3aXRoIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzIGNhblxuICogY29ubmVjdCBpbnRvIHRoZSBzYW1lIHVubG9ja2VkLCBtdXRlLWF3YXJlIGJ1cy5cbiAqL1xuXG5pbXBvcnQge2xvYWRTdGF0ZSwgc2F2ZVN0YXRlfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcblxuLyoqIE9wdGlvbnMgZm9yIGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvT3B0aW9ucyB7XG4gIC8qKiBJbml0aWFsIEJHTSBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC41LiAqL1xuICBiZ21Wb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIFNGWCBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC44LiAqL1xuICBzZnhWb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIG11dGUgc3RhdGUgKG92ZXJyaWRkZW4gaWYgYG11dGVTdG9yYWdlS2V5YCBoYXMgYSBzYXZlZCB2YWx1ZSkuICovXG4gIG11dGVkPzogYm9vbGVhbjtcbiAgLyoqIFdoZW4gc2V0LCBsb2FkcyBhbmQgcGVyc2lzdHMgdGhlIG11dGUgYm9vbGVhbiB1bmRlciB0aGlzIHN0b3JhZ2Uga2V5LiAqL1xuICBtdXRlU3RvcmFnZUtleT86IHN0cmluZztcbiAgLyoqIERlZmF1bHQgbWluaW11bSBtcyBiZXR3ZWVuIGlkZW50aWNhbCBTRlggcGxheXMuIERlZmF1bHQgNDAuICovXG4gIGRlZmF1bHRTZnhNaW5HYXBNcz86IG51bWJlcjtcbiAgLyoqIFRlc3QgaG9vayBmb3Igc3VwcGx5aW5nIGEgZmFrZSBBdWRpb0NvbnRleHQuICovXG4gIGNyZWF0ZUNvbnRleHQ/OiAoKSA9PiBBdWRpb0NvbnRleHQ7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHRoZSBtb25vdG9uaWMgY2xvY2sgKG1zKS4gRGVmYXVsdHMgdG8gYHBlcmZvcm1hbmNlLm5vd2AuICovXG4gIG5vdz86ICgpID0+IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlCZ20oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQmdtUGxheU9wdGlvbnMge1xuICBsb29wPzogYm9vbGVhbjtcbiAgLyoqIFBlci10cmFjayBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIE9wdGlvbmFsIGZhZGUtaW4vb3V0IGR1cmF0aW9uIGluIG1zLiBEZWZhdWx0IDAuICovXG4gIGZhZGVNcz86IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlTZngoKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgU2Z4UGxheU9wdGlvbnMge1xuICAvKiogUGVyLXBsYXkgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBCYXNlIHBsYXliYWNrIHJhdGUuIERlZmF1bHQgMS4gKi9cbiAgcmF0ZT86IG51bWJlcjtcbiAgLyoqIFJhbmRvbSBcdTAwQjEgcGxheWJhY2sgcmF0ZSBzcHJlYWQgKGUuZy4gMC4wOCBcdTIxOTIgW3JhdGUtMC4wOCwgcmF0ZSswLjA4XSkuICovXG4gIGppdHRlcj86IG51bWJlcjtcbiAgLyoqIE1pbmltdW0gbXMgYmV0d2VlbiBwbGF5cyBvZiB0aGUgc2FtZSBrZXkuIERlZmF1bHRzIHRvIGBkZWZhdWx0U2Z4TWluR2FwTXNgLiAqL1xuICBtaW5HYXBNcz86IG51bWJlcjtcbn1cblxuLyoqIEhhbmRsZSByZXR1cm5lZCBieSBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb01hbmFnZXIge1xuICAvKiogVW5sb2NrZWQgQXVkaW9Db250ZXh0IChudWxsIGJlZm9yZSBmaXJzdCB1bmxvY2sgb3Igd2hlbiB1bnN1cHBvcnRlZCkuICovXG4gIHJlYWRvbmx5IGNvbnRleHQ6IEF1ZGlvQ29udGV4dCB8IG51bGw7XG4gIC8qKiBCR00gZ2FpbiBidXMgZm9yIGN1c3RvbSByb3V0aW5nLiAqL1xuICByZWFkb25seSBiZ21HYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBTRlggZ2FpbiBidXMgZm9yIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzLiAqL1xuICByZWFkb25seSBzZnhHYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBMYXppbHkgY3JlYXRlcyBhbmQgcmVzdW1lcyB0aGUgQXVkaW9Db250ZXh0OyBzYWZlIHRvIGNhbGwgcmVwZWF0ZWRseS4gKi9cbiAgdW5sb2NrKCk6IFByb21pc2U8dm9pZD47XG4gIC8qKiBQcmVsb2FkcyBuYW1lZCBhdWRpbyBVUkxzIGluIHBhcmFsbGVsOyBuZXZlciByZWplY3RzIG9uIG1pc3NpbmcgZmlsZXMuICovXG4gIGxvYWQoXG4gICAgdHJhY2tzOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmcgfCBVUkw+LFxuICApOiBQcm9taXNlPHtsb2FkZWQ6IHN0cmluZ1tdOyBmYWlsZWQ6IHN0cmluZ1tdfT47XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGxvb3BpbmcgQkdNLiAqL1xuICBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBCZ21QbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhY3RpdmUgQkdNICh3aXRoIG9wdGlvbmFsIGZhZGUtb3V0IGluIG1zKS4gKi9cbiAgc3RvcEJnbShmYWRlTXM/OiBudW1iZXIpOiB2b2lkO1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBhIG9uZS1zaG90IFNGWC4gKi9cbiAgcGxheVNmeChrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogU2Z4UGxheU9wdGlvbnMpOiB2b2lkO1xuICBzZXRNdXRlZChtdXRlZDogYm9vbGVhbik6IHZvaWQ7XG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbjtcbiAgaXNNdXRlZCgpOiBib29sZWFuO1xuICBzZXRCZ21Wb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICBzZXRTZnhWb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICAvKiogU3RvcHMgYXVkaW8sIHJlbW92ZXMgZ2VzdHVyZSBsaXN0ZW5lcnMsIGFuZCBjbG9zZXMgdGhlIEF1ZGlvQ29udGV4dC4gKi9cbiAgZGlzcG9zZSgpOiB2b2lkO1xufVxuXG5mdW5jdGlvbiBjbGFtcDAxKHY6IG51bWJlcik6IG51bWJlciB7XG4gIHJldHVybiBOdW1iZXIuaXNGaW5pdGUodikgPyBNYXRoLm1pbigxLCBNYXRoLm1heCgwLCB2KSkgOiAwO1xufVxuXG5hc3luYyBmdW5jdGlvbiByZWFkU2F2ZWRNdXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTxib29sZWFuIHwgbnVsbD4ge1xuICBjb25zdCB2YWwgPSBhd2FpdCBsb2FkU3RhdGU8Ym9vbGVhbiB8IG51bGw+KGtleSwgbnVsbCk7XG4gIHJldHVybiB0eXBlb2YgdmFsID09PSAnYm9vbGVhbicgPyB2YWwgOiBudWxsO1xufVxuXG5mdW5jdGlvbiB3cml0ZVNhdmVkTXV0ZShrZXk6IHN0cmluZywgbXV0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgdm9pZCBzYXZlU3RhdGUoa2V5LCBtdXRlZCk7XG59XG5cbi8qKiBDcmVhdGVzIGFuIGVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gbWFuYWdlciB3aXRoIGF1dG9tYXRpYyBnZXN0dXJlIHVubG9jay4gKi9cbmV4cG9ydCBmdW5jdGlvbiBjcmVhdGVBdWRpbyhvcHRpb25zOiBBdWRpb09wdGlvbnMgPSB7fSk6IEF1ZGlvTWFuYWdlciB7XG4gIGxldCBiZ21Wb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuYmdtVm9sdW1lID8/IDAuNSk7XG4gIGxldCBzZnhWb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuc2Z4Vm9sdW1lID8/IDAuOCk7XG4gIGxldCBtdXRlZCA9IEJvb2xlYW4ob3B0aW9ucy5tdXRlZCA/PyBmYWxzZSk7XG4gIGNvbnN0IG11dGVTdG9yYWdlS2V5ID0gb3B0aW9ucy5tdXRlU3RvcmFnZUtleTtcbiAgY29uc3QgZGVmYXVsdFNmeE1pbkdhcE1zID0gTWF0aC5tYXgoMCwgb3B0aW9ucy5kZWZhdWx0U2Z4TWluR2FwTXMgPz8gNDApO1xuICBjb25zdCBub3cgPSBvcHRpb25zLm5vdyA/PyAoKCkgPT4gcGVyZm9ybWFuY2Uubm93KCkpO1xuXG4gIGxldCBjdHg6IEF1ZGlvQ29udGV4dCB8IG51bGwgPSBudWxsO1xuICBsZXQgbWFzdGVyR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBzZnhHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgbGV0IG11dGVFeHBsaWNpdGx5U2V0ID0gZmFsc2U7XG5cbiAgY29uc3QgcmF3Qnl0ZXMgPSBuZXcgTWFwPHN0cmluZywgQXJyYXlCdWZmZXI+KCk7XG4gIGNvbnN0IGRlY29kZWQgPSBuZXcgTWFwPHN0cmluZywgQXVkaW9CdWZmZXI+KCk7XG4gIGNvbnN0IHBlbmRpbmdMb2FkcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPHZvaWQ+PigpO1xuICBjb25zdCByZWdpc3RlcmVkS2V5cyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICBjb25zdCBwZW5kaW5nRGVjb2RlcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4+KCk7XG4gIGNvbnN0IGxhc3RTZnhBdCA9IG5ldyBNYXA8c3RyaW5nLCBudW1iZXI+KCk7XG5cbiAgbGV0IGN1cnJlbnRCZ206IHtcbiAgICBrZXk6IHN0cmluZztcbiAgICBzb3VyY2U6IEF1ZGlvQnVmZmVyU291cmNlTm9kZTtcbiAgICBnYWluOiBHYWluTm9kZTtcbiAgfSB8IG51bGwgPSBudWxsO1xuICBsZXQgcGVuZGluZ0JnbToge2tleTogc3RyaW5nOyBvcHRzOiBCZ21QbGF5T3B0aW9uc30gfCBudWxsID0gbnVsbDtcbiAgbGV0IGxvYWRpbmdCZ21LZXk6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2VuZXJhdGlvbiA9IDA7XG5cbiAgaWYgKG11dGVTdG9yYWdlS2V5KSB7XG4gICAgdm9pZCByZWFkU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5KS50aGVuKChzYXZlZCkgPT4ge1xuICAgICAgaWYgKCFkaXNwb3NlZCAmJiAhbXV0ZUV4cGxpY2l0bHlTZXQgJiYgc2F2ZWQgIT09IG51bGwpIHtcbiAgICAgICAgbXV0ZWQgPSBzYXZlZDtcbiAgICAgICAgc3luY0dhaW5zKCk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBzeW5jR2FpbnMoKTogdm9pZCB7XG4gICAgaWYgKG1hc3RlckdhaW4pIG1hc3RlckdhaW4uZ2Fpbi52YWx1ZSA9IG11dGVkID8gMCA6IDE7XG4gICAgaWYgKGJnbUdhaW4pIGJnbUdhaW4uZ2Fpbi52YWx1ZSA9IGJnbVZvbHVtZTtcbiAgICBpZiAoc2Z4R2Fpbikgc2Z4R2Fpbi5nYWluLnZhbHVlID0gc2Z4Vm9sdW1lO1xuICB9XG5cbiAgZnVuY3Rpb24gZW5zdXJlQ29udGV4dCgpOiBBdWRpb0NvbnRleHQgfCBudWxsIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGlmIChjdHgpIHJldHVybiBjdHg7XG4gICAgY29uc3QgY3RvciA9XG4gICAgICBvcHRpb25zLmNyZWF0ZUNvbnRleHQgPz9cbiAgICAgICgoKSA9PiB7XG4gICAgICAgIGNvbnN0IEF1ZGlvQ3R4ID1cbiAgICAgICAgICBnbG9iYWxUaGlzLkF1ZGlvQ29udGV4dCA/P1xuICAgICAgICAgIChnbG9iYWxUaGlzIGFzIHt3ZWJraXRBdWRpb0NvbnRleHQ/OiB0eXBlb2YgQXVkaW9Db250ZXh0fSlcbiAgICAgICAgICAgIC53ZWJraXRBdWRpb0NvbnRleHQ7XG4gICAgICAgIGlmICghQXVkaW9DdHgpIHRocm93IG5ldyBFcnJvcignQXVkaW9Db250ZXh0IHVuYXZhaWxhYmxlJyk7XG4gICAgICAgIHJldHVybiBuZXcgQXVkaW9DdHgoKTtcbiAgICAgIH0pO1xuICAgIHRyeSB7XG4gICAgICBjdHggPSBjdG9yKCk7XG4gICAgICBtYXN0ZXJHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgc2Z4R2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBzZnhHYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBtYXN0ZXJHYWluLmNvbm5lY3QoY3R4LmRlc3RpbmF0aW9uKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9IGNhdGNoIHtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiBmZXRjaEJ5dGVzKHVybDogc3RyaW5nIHwgVVJMKTogUHJvbWlzZTxBcnJheUJ1ZmZlciB8IG51bGw+IHtcbiAgICB0cnkge1xuICAgICAgLy8gUGxhaW4gc3RyaW5nIGZldGNoKCkgd29ya3MgaW5zaWRlIHRoZSBibG9iOiBwcmV2aWV3IGlmcmFtZSBicmlkZ2UuXG4gICAgICBjb25zdCByZXMgPSBhd2FpdCBmZXRjaChTdHJpbmcodXJsKSk7XG4gICAgICBpZiAoIXJlcy5vaykgcmV0dXJuIG51bGw7XG4gICAgICByZXR1cm4gYXdhaXQgcmVzLmFycmF5QnVmZmVyKCk7XG4gICAgfSBjYXRjaCB7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiByZXNvbHZlQnVmZmVyKGtleU9yVXJsOiBzdHJpbmcpOiBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgY29uc3QgY2FjaGVkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChjYWNoZWQpIHJldHVybiBjYWNoZWQ7XG4gICAgY29uc3QgaW5mbGlnaHQgPSBwZW5kaW5nRGVjb2Rlcy5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChpbmZsaWdodCkgcmV0dXJuIGluZmxpZ2h0O1xuXG4gICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICB0cnkge1xuICAgICAgICBjb25zdCBwZW5kaW5nTG9hZCA9IHBlbmRpbmdMb2Fkcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAocGVuZGluZ0xvYWQpIHtcbiAgICAgICAgICBhd2FpdCBwZW5kaW5nTG9hZDtcbiAgICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGFmdGVyTG9hZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoYWZ0ZXJMb2FkKSByZXR1cm4gYWZ0ZXJMb2FkO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm4gbnVsbDtcbiAgICAgICAgbGV0IGJ5dGVzID0gcmF3Qnl0ZXMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKCFieXRlcykge1xuICAgICAgICAgIGlmIChyZWdpc3RlcmVkS2V5cy5oYXMoa2V5T3JVcmwpKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBmZXRjaGVkID0gYXdhaXQgZmV0Y2hCeXRlcyhrZXlPclVybCk7XG4gICAgICAgICAgaWYgKCFmZXRjaGVkIHx8IGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBieXRlcyA9IGZldGNoZWQ7XG4gICAgICAgIH1cbiAgICAgICAgLy8gU2xpY2Ugc28gZGVjb2RlQXVkaW9EYXRhIGRldGFjaGluZyB0aGUgYnVmZmVyIGRvZXMgbm90IGNvcnJ1cHQgY2FjaGUuXG4gICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGF1ZGlvQ3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIGRlY29kZWQuc2V0KGtleU9yVXJsLCBidWYpO1xuICAgICAgICByZXR1cm4gYnVmO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIHJldHVybiBudWxsO1xuICAgICAgfSBmaW5hbGx5IHtcbiAgICAgICAgcGVuZGluZ0RlY29kZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgIH1cbiAgICB9KSgpO1xuICAgIHBlbmRpbmdEZWNvZGVzLnNldChrZXlPclVybCwgdGFzayk7XG4gICAgcmV0dXJuIHRhc2s7XG4gIH1cblxuICBmdW5jdGlvbiBzdG9wQmdtKGZhZGVNcyA9IDApOiB2b2lkIHtcbiAgICBiZ21HZW5lcmF0aW9uKys7XG4gICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgaWYgKCFjdXJyZW50QmdtKSByZXR1cm47XG4gICAgY29uc3QgYWN0aXZlID0gY3VycmVudEJnbTtcbiAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICB0cnkge1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgY3R4ICYmIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5jYW5jZWxTY2hlZHVsZWRWYWx1ZXM/Lih0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKGFjdGl2ZS5nYWluLmdhaW4udmFsdWUsIHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCgpO1xuICAgICAgfVxuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gU291cmNlIG1heSBhbHJlYWR5IGhhdmUgZW5kZWQuXG4gICAgfVxuICB9XG5cbiAgZnVuY3Rpb24gc3RhcnRCZ21Ob3coa2V5OiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zLCBnZW46IG51bWJlcik6IHZvaWQge1xuICAgIGxvYWRpbmdCZ21LZXkgPSBrZXk7XG4gICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleSkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICBpZiAoZ2VuID09PSBiZ21HZW5lcmF0aW9uICYmIGxvYWRpbmdCZ21LZXkgPT09IGtleSkge1xuICAgICAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICAgIH1cbiAgICAgIGlmIChkaXNwb3NlZCB8fCBnZW4gIT09IGJnbUdlbmVyYXRpb24gfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFiZ21HYWluKSB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmIChjdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICAgIHBlbmRpbmdCZ20gPSB7a2V5LCBvcHRzfTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBjb25zdCB0YXJnZXRWb2wgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgIHNvdXJjZS5sb29wID0gb3B0cy5sb29wID8/IHRydWU7XG4gICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChiZ21HYWluKTtcbiAgICAgIGNvbnN0IGZhZGVNcyA9IE1hdGgubWF4KDAsIG9wdHMuZmFkZU1zID8/IDApO1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKDAsIHQpO1xuICAgICAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUodGFyZ2V0Vm9sLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSB0YXJnZXRWb2w7XG4gICAgICB9XG4gICAgICBzb3VyY2Uub25lbmRlZCA9ICgpID0+IHtcbiAgICAgICAgaWYgKGN1cnJlbnRCZ20/LnNvdXJjZSA9PT0gc291cmNlKSB7XG4gICAgICAgICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgICAgIH1cbiAgICAgIH07XG4gICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIGN1cnJlbnRCZ20gPSB7a2V5LCBzb3VyY2UsIGdhaW59O1xuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucyA9IHt9KTogdm9pZCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgaWYgKGN1cnJlbnRCZ20/LmtleSA9PT0ga2V5T3JVcmwgfHwgbG9hZGluZ0JnbUtleSA9PT0ga2V5T3JVcmwpIHJldHVybjtcbiAgICBzdG9wQmdtKG9wdHMuZmFkZU1zID8/IDApO1xuICAgIGNvbnN0IGdlbiA9ICsrYmdtR2VuZXJhdGlvbjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgcGVuZGluZ0JnbSA9IHtrZXk6IGtleU9yVXJsLCBvcHRzfTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgc3RhcnRCZ21Ob3coa2V5T3JVcmwsIG9wdHMsIGdlbik7XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiB1bmxvY2soKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuO1xuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGF3YWl0IGF1ZGlvQ3R4LnJlc3VtZSgpO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAncnVubmluZycpIHtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBpZiAocGVuZGluZ0JnbSAmJiAhZGlzcG9zZWQpIHtcbiAgICAgICAgY29uc3Qge2tleSwgb3B0c30gPSBwZW5kaW5nQmdtO1xuICAgICAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICAgICAgc3RhcnRCZ21Ob3coa2V5LCBvcHRzLCBiZ21HZW5lcmF0aW9uKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgaWYgKHdpbj8uYWRkRXZlbnRMaXN0ZW5lcikge1xuICAgIGNvbnN0IG9uR2VzdHVyZSA9ICgpID0+IHtcbiAgICAgIHZvaWQgdW5sb2NrKCk7XG4gICAgfTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgfVxuXG4gIHJldHVybiB7XG4gICAgZ2V0IGNvbnRleHQoKSB7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0sXG4gICAgZ2V0IGJnbUdhaW4oKSB7XG4gICAgICByZXR1cm4gYmdtR2FpbjtcbiAgICB9LFxuICAgIGdldCBzZnhHYWluKCkge1xuICAgICAgcmV0dXJuIHNmeEdhaW47XG4gICAgfSxcbiAgICB1bmxvY2ssXG4gICAgYXN5bmMgbG9hZCh0cmFja3MpIHtcbiAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIHtsb2FkZWQ6IFtdLCBmYWlsZWQ6IE9iamVjdC5rZXlzKHRyYWNrcyl9O1xuICAgICAgY29uc3QgbG9hZGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgY29uc3QgZmFpbGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICAgIE9iamVjdC5lbnRyaWVzKHRyYWNrcykubWFwKChba2V5LCB1cmxdKSA9PiB7XG4gICAgICAgICAgcmVnaXN0ZXJlZEtleXMuYWRkKGtleSk7XG4gICAgICAgICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICAgICAgICBjb25zdCBieXRlcyA9IGF3YWl0IGZldGNoQnl0ZXModXJsKTtcbiAgICAgICAgICAgIGlmICghYnl0ZXMgfHwgZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgaWYgKGN0eCkge1xuICAgICAgICAgICAgICB0cnkge1xuICAgICAgICAgICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGN0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICAgICAgICAgIGlmIChkaXNwb3NlZCkge1xuICAgICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgZGVjb2RlZC5zZXQoa2V5LCBidWYpO1xuICAgICAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9IGNhdGNoIHtcbiAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICAgICAgcmF3Qnl0ZXMuc2V0KGtleSwgYnl0ZXMpO1xuICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICB9KSgpO1xuICAgICAgICAgIGNvbnN0IHRyYWNrZWQgPSB0YXNrLmZpbmFsbHkoKCkgPT4ge1xuICAgICAgICAgICAgaWYgKHBlbmRpbmdMb2Fkcy5nZXQoa2V5KSA9PT0gdHJhY2tlZCkge1xuICAgICAgICAgICAgICBwZW5kaW5nTG9hZHMuZGVsZXRlKGtleSk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfSk7XG4gICAgICAgICAgcGVuZGluZ0xvYWRzLnNldChrZXksIHRyYWNrZWQpO1xuICAgICAgICAgIHJldHVybiB0cmFja2VkO1xuICAgICAgICB9KSxcbiAgICAgICk7XG4gICAgICByZXR1cm4ge2xvYWRlZCwgZmFpbGVkfTtcbiAgICB9LFxuICAgIHBsYXlCZ20sXG4gICAgc3RvcEJnbSxcbiAgICBwbGF5U2Z4KGtleU9yVXJsLCBvcHRzID0ge30pIHtcbiAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCkgcmV0dXJuO1xuICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJyB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgY29uc3QgbWluR2FwID0gb3B0cy5taW5HYXBNcyA/PyBkZWZhdWx0U2Z4TWluR2FwTXM7XG4gICAgICBjb25zdCB0ID0gbm93KCk7XG4gICAgICBjb25zdCBwcmV2ID0gbGFzdFNmeEF0LmdldChrZXlPclVybCk7XG4gICAgICBpZiAobWluR2FwID4gMCAmJiBwcmV2ICE9PSB1bmRlZmluZWQgJiYgdCAtIHByZXYgPCBtaW5HYXApIHJldHVybjtcbiAgICAgIGxhc3RTZnhBdC5zZXQoa2V5T3JVcmwsIHQpO1xuXG4gICAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5T3JVcmwpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQgfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICAgIGNvbnN0IGJhc2VSYXRlID0gb3B0cy5yYXRlID8/IDE7XG4gICAgICAgIGNvbnN0IGppdHRlciA9IG9wdHMuaml0dGVyID8/IDA7XG4gICAgICAgIGlmIChzb3VyY2UucGxheWJhY2tSYXRlKSB7XG4gICAgICAgICAgc291cmNlLnBsYXliYWNrUmF0ZS52YWx1ZSA9XG4gICAgICAgICAgICBqaXR0ZXIgPiAwXG4gICAgICAgICAgICAgID8gTWF0aC5tYXgoMC4yNSwgYmFzZVJhdGUgKyAoTWF0aC5yYW5kb20oKSAqIDIgLSAxKSAqIGppdHRlcilcbiAgICAgICAgICAgICAgOiBiYXNlUmF0ZTtcbiAgICAgICAgfVxuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgICAgZ2Fpbi5jb25uZWN0KHNmeEdhaW4pO1xuICAgICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIH0pO1xuICAgIH0sXG4gICAgc2V0TXV0ZWQobmV4dCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSBCb29sZWFuKG5leHQpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgfSxcbiAgICB0b2dnbGVNdXRlKCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSAhbXV0ZWQ7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICAgIHJldHVybiBtdXRlZDtcbiAgICB9LFxuICAgIGlzTXV0ZWQ6ICgpID0+IG11dGVkLFxuICAgIHNldEJnbVZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIGJnbVZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgc2V0U2Z4Vm9sdW1lKHZvbHVtZSkge1xuICAgICAgc2Z4Vm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBkaXNwb3NlKCkge1xuICAgICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgICAgc3RvcEJnbSgpO1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGNvbnN0IHRvQ2xvc2UgPSBjdHg7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgbWFzdGVyR2FpbiA9IG51bGw7XG4gICAgICBiZ21HYWluID0gbnVsbDtcbiAgICAgIHNmeEdhaW4gPSBudWxsO1xuICAgICAgdm9pZCB0b0Nsb3NlPy5jbG9zZT8uKCkuY2F0Y2goKCkgPT4ge30pO1xuICAgIH0sXG4gIH07XG59XG4iLCAiaW1wb3J0IHsgY3JlYXRlQXVkaW8sIHR5cGUgQXVkaW9NYW5hZ2VyIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpbyc7XG5cbmV4cG9ydCBjbGFzcyBCb25lQXVkaW8ge1xuICBwcml2YXRlIG1ncjogQXVkaW9NYW5hZ2VyO1xuICBwcml2YXRlIGxvYWRlZCA9IGZhbHNlO1xuICBwcml2YXRlIGJnbVN0YXJ0ZWQgPSBmYWxzZTtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICB0aGlzLm1nciA9IGNyZWF0ZUF1ZGlvKHtcbiAgICAgIGJnbVZvbHVtZTogMC4zNCxcbiAgICAgIHNmeFZvbHVtZTogMC43MixcbiAgICAgIG11dGVTdG9yYWdlS2V5OiAnbGl2aW5nX2JvbmVfdHJ1c3NfbXV0ZWQnLFxuICAgICAgZGVmYXVsdFNmeE1pbkdhcE1zOiA0MCxcbiAgICB9KTtcbiAgfVxuXG4gIGFzeW5jIGluaXRBbmRVbmxvY2soKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgYXdhaXQgdGhpcy5tZ3IudW5sb2NrKCk7XG4gICAgaWYgKCF0aGlzLmxvYWRlZCkge1xuICAgICAgdGhpcy5sb2FkZWQgPSB0cnVlO1xuICAgICAgYXdhaXQgdGhpcy5tZ3IubG9hZCh7IGJnbTogJ2Fzc2V0cy9hdWRpby9iZ21fYmlvdGVjaC5tcDMnIH0pO1xuICAgIH1cbiAgICBpZiAoIXRoaXMuYmdtU3RhcnRlZCkge1xuICAgICAgdGhpcy5iZ21TdGFydGVkID0gdHJ1ZTtcbiAgICAgIHRoaXMubWdyLnBsYXlCZ20oJ2JnbScsIHsgbG9vcDogdHJ1ZSwgdm9sdW1lOiAwLjM0LCBmYWRlTXM6IDYwMCB9KTtcbiAgICB9XG4gIH1cblxuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiB0aGlzLm1nci50b2dnbGVNdXRlKCk7XG4gIH1cblxuICBpc011dGVkKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiB0aGlzLm1nci5pc011dGVkKCk7XG4gIH1cblxuICBwcml2YXRlIGdldEJ1cygpOiB7IGN0eDogQXVkaW9Db250ZXh0OyBvdXQ6IEdhaW5Ob2RlIH0gfCBudWxsIHtcbiAgICBpZiAodGhpcy5tZ3IuaXNNdXRlZCgpIHx8ICF0aGlzLm1nci5jb250ZXh0IHx8ICF0aGlzLm1nci5zZnhHYWluKSByZXR1cm4gbnVsbDtcbiAgICBpZiAodGhpcy5tZ3IuY29udGV4dC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHZvaWQgdGhpcy5tZ3IuY29udGV4dC5yZXN1bWUoKTtcbiAgICB9XG4gICAgcmV0dXJuIHsgY3R4OiB0aGlzLm1nci5jb250ZXh0LCBvdXQ6IHRoaXMubWdyLnNmeEdhaW4gfTtcbiAgfVxuXG4gIHBsYXlCdWlsZChhbGlnbmVkOiBib29sZWFuLCBsZXZlbDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgYnVzID0gdGhpcy5nZXRCdXMoKTtcbiAgICBpZiAoIWJ1cykgcmV0dXJuO1xuICAgIGNvbnN0IHsgY3R4LCBvdXQgfSA9IGJ1cztcbiAgICBjb25zdCBub3cgPSBjdHguY3VycmVudFRpbWU7XG5cbiAgICAvLyBDcmlzcCBpdm9yeSBtaW5lcmFsIGNsaWNrXG4gICAgY29uc3QgYmFzZUZyZXEgPSBhbGlnbmVkID8gNTIwICsgbGV2ZWwgKiA5MCA6IDM5MCArIGxldmVsICogNjA7XG4gICAgY29uc3Qgb3NjID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICBvc2MudHlwZSA9ICd0cmlhbmdsZSc7XG4gICAgb3NjLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZShiYXNlRnJlcSAqIDAuODUsIG5vdyk7XG4gICAgb3NjLmZyZXF1ZW5jeS5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKGJhc2VGcmVxLCBub3cgKyAwLjA1KTtcbiAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWUoMC4wMDEsIG5vdyk7XG4gICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAuMjQsIG5vdyArIDAuMDEyKTtcbiAgICBnYWluLmdhaW4uZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgwLjAwMSwgbm93ICsgMC4xOSk7XG4gICAgb3NjLmNvbm5lY3QoZ2Fpbik7XG4gICAgZ2Fpbi5jb25uZWN0KG91dCk7XG4gICAgb3NjLnN0YXJ0KG5vdyk7XG4gICAgb3NjLnN0b3Aobm93ICsgMC4yKTtcblxuICAgIC8vIEV4dHJhIGhhcm1vbmljIGZpZnRoIHNoaW1tZXIgd2hlbiBhbGlnbmVkIHdpdGggYSBnbG93aW5nIGZvcmNlIHZlY3RvclxuICAgIGlmIChhbGlnbmVkKSB7XG4gICAgICBjb25zdCBzaGltbWVyID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICAgIGNvbnN0IHNHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIHNoaW1tZXIudHlwZSA9ICdzaW5lJztcbiAgICAgIHNoaW1tZXIuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKGJhc2VGcmVxICogMS41LCBub3cgKyAwLjAzKTtcbiAgICAgIHNoaW1tZXIuZnJlcXVlbmN5LmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoYmFzZUZyZXEgKiAyLjAsIG5vdyArIDAuMjIpO1xuICAgICAgc0dhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZSgwLjAwMSwgbm93ICsgMC4wMyk7XG4gICAgICBzR2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAuMTQsIG5vdyArIDAuMDYpO1xuICAgICAgc0dhaW4uZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAxLCBub3cgKyAwLjI4KTtcbiAgICAgIHNoaW1tZXIuY29ubmVjdChzR2Fpbik7XG4gICAgICBzR2Fpbi5jb25uZWN0KG91dCk7XG4gICAgICBzaGltbWVyLnN0YXJ0KG5vdyArIDAuMDMpO1xuICAgICAgc2hpbW1lci5zdG9wKG5vdyArIDAuMyk7XG4gICAgfVxuICB9XG5cbiAgcGxheURpc3NvbHZlKCk6IHZvaWQge1xuICAgIGNvbnN0IGJ1cyA9IHRoaXMuZ2V0QnVzKCk7XG4gICAgaWYgKCFidXMpIHJldHVybjtcbiAgICBjb25zdCB7IGN0eCwgb3V0IH0gPSBidXM7XG4gICAgY29uc3Qgbm93ID0gY3R4LmN1cnJlbnRUaW1lO1xuXG4gICAgLy8gRW56eW1hdGljIGZpenogKHNob3J0IGZpbHRlcmVkIG5vaXNlIGJ1cnN0KVxuICAgIGNvbnN0IGJ1ZmZlclNpemUgPSBNYXRoLmZsb29yKGN0eC5zYW1wbGVSYXRlICogMC4xNik7XG4gICAgY29uc3QgYnVmZmVyID0gY3R4LmNyZWF0ZUJ1ZmZlcigxLCBidWZmZXJTaXplLCBjdHguc2FtcGxlUmF0ZSk7XG4gICAgY29uc3QgZGF0YSA9IGJ1ZmZlci5nZXRDaGFubmVsRGF0YSgwKTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IGJ1ZmZlclNpemU7IGkrKykge1xuICAgICAgZGF0YVtpXSA9IChNYXRoLnJhbmRvbSgpICogMiAtIDEpICogKDEgLSBpIC8gYnVmZmVyU2l6ZSk7XG4gICAgfVxuICAgIGNvbnN0IG5vaXNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgIG5vaXNlLmJ1ZmZlciA9IGJ1ZmZlcjtcblxuICAgIGNvbnN0IGZpbHRlciA9IGN0eC5jcmVhdGVCaXF1YWRGaWx0ZXIoKTtcbiAgICBmaWx0ZXIudHlwZSA9ICdiYW5kcGFzcyc7XG4gICAgZmlsdGVyLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZSgxOTAwLCBub3cpO1xuICAgIGZpbHRlci5mcmVxdWVuY3kuZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSg2MjAsIG5vdyArIDAuMTUpO1xuICAgIGZpbHRlci5RLnZhbHVlID0gMi4yO1xuXG4gICAgY29uc3QgbkdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgIG5HYWluLmdhaW4uc2V0VmFsdWVBdFRpbWUoMC4yMiwgbm93KTtcbiAgICBuR2Fpbi5nYWluLmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMC4wMDEsIG5vdyArIDAuMTYpO1xuXG4gICAgbm9pc2UuY29ubmVjdChmaWx0ZXIpO1xuICAgIGZpbHRlci5jb25uZWN0KG5HYWluKTtcbiAgICBuR2Fpbi5jb25uZWN0KG91dCk7XG4gICAgbm9pc2Uuc3RhcnQobm93KTtcblxuICAgIC8vIENhbGNpdW0gcmVjbGFpbSBjaGltZVxuICAgIGNvbnN0IGNoaW1lID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICBjb25zdCBjR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgY2hpbWUudHlwZSA9ICdzaW5lJztcbiAgICBjaGltZS5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoNjYwLCBub3cgKyAwLjA0KTtcbiAgICBjaGltZS5mcmVxdWVuY3kuZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSg0OTUsIG5vdyArIDAuMTgpO1xuICAgIGNHYWluLmdhaW4uc2V0VmFsdWVBdFRpbWUoMC4wMDEsIG5vdyArIDAuMDQpO1xuICAgIGNHYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMC4xMiwgbm93ICsgMC4wNik7XG4gICAgY0dhaW4uZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAxLCBub3cgKyAwLjIpO1xuICAgIGNoaW1lLmNvbm5lY3QoY0dhaW4pO1xuICAgIGNHYWluLmNvbm5lY3Qob3V0KTtcbiAgICBjaGltZS5zdGFydChub3cgKyAwLjA0KTtcbiAgICBjaGltZS5zdG9wKG5vdyArIDAuMjEpO1xuICB9XG5cbiAgcGxheVdvcmtvdXQoa2luZDogJ3ByaW1hcnknIHwgJ3NlY29uZGFyeScgfCAndml0ZCcpOiB2b2lkIHtcbiAgICBjb25zdCBidXMgPSB0aGlzLmdldEJ1cygpO1xuICAgIGlmICghYnVzKSByZXR1cm47XG4gICAgY29uc3QgeyBjdHgsIG91dCB9ID0gYnVzO1xuICAgIGNvbnN0IG5vdyA9IGN0eC5jdXJyZW50VGltZTtcblxuICAgIC8vIERlZXAgYmlvbWVjaGFuaWNhbCBwdWxzZVxuICAgIGNvbnN0IG9zYyA9IGN0eC5jcmVhdGVPc2NpbGxhdG9yKCk7XG4gICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgb3NjLnR5cGUgPSBraW5kID09PSAndml0ZCcgPyAnc2luZScgOiAndHJpYW5nbGUnO1xuXG4gICAgaWYgKGtpbmQgPT09ICdwcmltYXJ5Jykge1xuICAgICAgb3NjLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZSgxNDAsIG5vdyk7XG4gICAgICBvc2MuZnJlcXVlbmN5LmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMjgwLCBub3cgKyAwLjIyKTtcbiAgICB9IGVsc2UgaWYgKGtpbmQgPT09ICdzZWNvbmRhcnknKSB7XG4gICAgICBvc2MuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKDExMCwgbm93KTtcbiAgICAgIG9zYy5mcmVxdWVuY3kuZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSg0MjAsIG5vdyArIDAuMyk7XG4gICAgfSBlbHNlIHtcbiAgICAgIG9zYy5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoNDQwLCBub3cpO1xuICAgICAgb3NjLmZyZXF1ZW5jeS5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDg4MCwgbm93ICsgMC4zMik7XG4gICAgfVxuXG4gICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lKDAuMDAxLCBub3cpO1xuICAgIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLjI2LCBub3cgKyAwLjAzKTtcbiAgICBnYWluLmdhaW4uZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgwLjAwMSwgbm93ICsgMC4zNSk7XG5cbiAgICBvc2MuY29ubmVjdChnYWluKTtcbiAgICBnYWluLmNvbm5lY3Qob3V0KTtcbiAgICBvc2Muc3RhcnQobm93KTtcbiAgICBvc2Muc3RvcChub3cgKyAwLjM2KTtcbiAgfVxuXG4gIHBsYXlJbnRlcmNlcHQoKTogdm9pZCB7XG4gICAgY29uc3QgYnVzID0gdGhpcy5nZXRCdXMoKTtcbiAgICBpZiAoIWJ1cykgcmV0dXJuO1xuICAgIGNvbnN0IHsgY3R4LCBvdXQgfSA9IGJ1cztcbiAgICBjb25zdCBub3cgPSBjdHguY3VycmVudFRpbWU7XG5cbiAgICBjb25zdCBub3RlcyA9IFs1ODcuMzMsIDg4MCwgMTE3NC42Nl07XG4gICAgbm90ZXMuZm9yRWFjaCgoZnJlcSwgaWR4KSA9PiB7XG4gICAgICBjb25zdCB0ID0gbm93ICsgaWR4ICogMC4wNDU7XG4gICAgICBjb25zdCBvc2MgPSBjdHguY3JlYXRlT3NjaWxsYXRvcigpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBvc2MudHlwZSA9ICdzaW5lJztcbiAgICAgIG9zYy5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoZnJlcSwgdCk7XG4gICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWUoMC4wMDEsIHQpO1xuICAgICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAuMTYsIHQgKyAwLjAxNSk7XG4gICAgICBnYWluLmdhaW4uZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgwLjAwMSwgdCArIDAuMik7XG4gICAgICBvc2MuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChvdXQpO1xuICAgICAgb3NjLnN0YXJ0KHQpO1xuICAgICAgb3NjLnN0b3AodCArIDAuMjIpO1xuICAgIH0pO1xuICB9XG5cbiAgcGxheVdhcm5pbmcoKTogdm9pZCB7XG4gICAgY29uc3QgYnVzID0gdGhpcy5nZXRCdXMoKTtcbiAgICBpZiAoIWJ1cykgcmV0dXJuO1xuICAgIGNvbnN0IHsgY3R4LCBvdXQgfSA9IGJ1cztcbiAgICBjb25zdCBub3cgPSBjdHguY3VycmVudFRpbWU7XG5cbiAgICBbMCwgMC4xNF0uZm9yRWFjaCgob2Zmc2V0KSA9PiB7XG4gICAgICBjb25zdCB0ID0gbm93ICsgb2Zmc2V0O1xuICAgICAgY29uc3Qgb3NjID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgb3NjLnR5cGUgPSAnc2F3dG9vdGgnO1xuICAgICAgb3NjLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZSg0MjAsIHQpO1xuICAgICAgY29uc3QgZmlsdGVyID0gY3R4LmNyZWF0ZUJpcXVhZEZpbHRlcigpO1xuICAgICAgZmlsdGVyLnR5cGUgPSAnbG93cGFzcyc7XG4gICAgICBmaWx0ZXIuZnJlcXVlbmN5LnZhbHVlID0gMTEwMDtcbiAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZSgwLjAwMSwgdCk7XG4gICAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMC4xMSwgdCArIDAuMDEpO1xuICAgICAgZ2Fpbi5nYWluLmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMC4wMDEsIHQgKyAwLjExKTtcbiAgICAgIG9zYy5jb25uZWN0KGZpbHRlcik7XG4gICAgICBmaWx0ZXIuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChvdXQpO1xuICAgICAgb3NjLnN0YXJ0KHQpO1xuICAgICAgb3NjLnN0b3AodCArIDAuMTIpO1xuICAgIH0pO1xuICB9XG5cbiAgcGxheUN5Y2xlQ29tcGxldGUoKTogdm9pZCB7XG4gICAgY29uc3QgYnVzID0gdGhpcy5nZXRCdXMoKTtcbiAgICBpZiAoIWJ1cykgcmV0dXJuO1xuICAgIGNvbnN0IHsgY3R4LCBvdXQgfSA9IGJ1cztcbiAgICBjb25zdCBub3cgPSBjdHguY3VycmVudFRpbWU7XG5cbiAgICBjb25zdCBjaG9yZCA9IFsyOTMuNjYsIDQ0MCwgNTg3LjMzLCA3MzkuOTldO1xuICAgIGNob3JkLmZvckVhY2goKGZyZXEsIGkpID0+IHtcbiAgICAgIGNvbnN0IHQgPSBub3cgKyBpICogMC4wNjtcbiAgICAgIGNvbnN0IG9zYyA9IGN0eC5jcmVhdGVPc2NpbGxhdG9yKCk7XG4gICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIG9zYy50eXBlID0gJ3RyaWFuZ2xlJztcbiAgICAgIG9zYy5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoZnJlcSwgdCk7XG4gICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWUoMC4wMDEsIHQpO1xuICAgICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAuMTQsIHQgKyAwLjAzKTtcbiAgICAgIGdhaW4uZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAxLCB0ICsgMC40NSk7XG4gICAgICBvc2MuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChvdXQpO1xuICAgICAgb3NjLnN0YXJ0KHQpO1xuICAgICAgb3NjLnN0b3AodCArIDAuNDgpO1xuICAgIH0pO1xuICB9XG5cbiAgcGxheUVycm9yKCk6IHZvaWQge1xuICAgIGNvbnN0IGJ1cyA9IHRoaXMuZ2V0QnVzKCk7XG4gICAgaWYgKCFidXMpIHJldHVybjtcbiAgICBjb25zdCB7IGN0eCwgb3V0IH0gPSBidXM7XG4gICAgY29uc3Qgbm93ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgIGNvbnN0IG9zYyA9IGN0eC5jcmVhdGVPc2NpbGxhdG9yKCk7XG4gICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgb3NjLnR5cGUgPSAndHJpYW5nbGUnO1xuICAgIG9zYy5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoMTkwLCBub3cpO1xuICAgIG9zYy5mcmVxdWVuY3kuZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgxMjUsIG5vdyArIDAuMTIpO1xuICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZSgwLjE2LCBub3cpO1xuICAgIGdhaW4uZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAxLCBub3cgKyAwLjEzKTtcbiAgICBvc2MuY29ubmVjdChnYWluKTtcbiAgICBnYWluLmNvbm5lY3Qob3V0KTtcbiAgICBvc2Muc3RhcnQobm93KTtcbiAgICBvc2Muc3RvcChub3cgKyAwLjE0KTtcbiAgfVxuXG4gIHBsYXlDbGljaygpOiB2b2lkIHtcbiAgICBjb25zdCBidXMgPSB0aGlzLmdldEJ1cygpO1xuICAgIGlmICghYnVzKSByZXR1cm47XG4gICAgY29uc3QgeyBjdHgsIG91dCB9ID0gYnVzO1xuICAgIGNvbnN0IG5vdyA9IGN0eC5jdXJyZW50VGltZTtcbiAgICBjb25zdCBvc2MgPSBjdHguY3JlYXRlT3NjaWxsYXRvcigpO1xuICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgIG9zYy50eXBlID0gJ3NpbmUnO1xuICAgIG9zYy5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoNzIwLCBub3cpO1xuICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZSgwLjA5LCBub3cpO1xuICAgIGdhaW4uZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAxLCBub3cgKyAwLjA1KTtcbiAgICBvc2MuY29ubmVjdChnYWluKTtcbiAgICBnYWluLmNvbm5lY3Qob3V0KTtcbiAgICBvc2Muc3RhcnQobm93KTtcbiAgICBvc2Muc3RvcChub3cgKyAwLjA1NSk7XG4gIH1cbn1cbiIsICJpbXBvcnQgdHlwZSB7IEN5Y2xlQ29uZmlnLCBUcnVzc05vZGUgfSBmcm9tICcuL3R5cGVzJztcblxuZXhwb3J0IGNvbnN0IFBBTEVUVEUgPSB7XG4gIGl2b3J5OiAweGY1ZjBlNixcbiAgaXZvcnlXYXJtOiAweGVkZTRkMyxcbiAgaXZvcnlNdXRlZDogMHg5YWE0OWUsXG4gIHRlYWxEZWVwOiAweDBkM2I0NixcbiAgdGVhbE1pZDogMHgxNDVhNjYsXG4gIGN5YW46IDB4MjJlNWYyLFxuICBhbWJlcjogMHhmZjlmMWMsXG4gIHJlZDogMHhmZjVhNWYsXG4gIGVtZXJhbGQ6IDB4NmNlNWE0LFxufTtcblxuZXhwb3J0IGNvbnN0IEVDT05PTVkgPSB7XG4gIGNyaXRpY2FsRGVuc2l0eTogMjUsXG4gIHN0YXJ0RGVuc2l0eTogODAsXG4gIHN0YXJ0Q2FsY2l1bTogNTQsXG4gIHN0YXJ0Vml0RDogMjYsXG4gIG1heENhbGNpdW06IDE0MCxcbiAgbWF4Vml0RDogMTAwLFxuICBiYXNlU3RydXRDb3N0OiAxMixcbiAgYmFzZVJlaW5mb3JjZUNvc3Q6IDEwLFxuICB2aXRERGlzY291bnRGYWN0b3I6IDAuNzUsXG4gIHJlY2xhaW1SYXRpbzogMC43LFxuICB2aXREQm9vc3RDb3N0OiAxNSxcbiAgdml0REJvb3N0RHVyYXRpb246IDEwLFxuICBzZWNvbmRhcnlDb3N0Vml0RDogNixcbiAgcHJpbWFyeUNvb2xkb3duRWFydGg6IDYsXG4gIHByaW1hcnlDb29sZG93blNwYWNlOiA3LFxuICBzZWNvbmRhcnlDb29sZG93bjogMTEsXG4gIHZpdERDb29sZG93bjogMTQsXG4gIHJlc2lzdFN0YWJpbGl6ZVNlYzogNC41LFxufTtcblxuLyoqXG4gKiBHZW5lcmF0ZXMgYW4gb3JnYW5pYyBhcmNoZWQgNC1yb3cgXHUwMEQ3IDUtY29sdW1uIHRyYWJlY3VsYXIgYm9uZSBub2RlIGxhdHRpY2UgKDIwIG5vZGVzKS5cbiAqIFJvdyAwID0gVG9wIENvcnRpY2FsIExvYWQgUGxhdGVcbiAqIFJvdyAxID0gVXBwZXIgVHJhYmVjdWxhciBBcmNoXG4gKiBSb3cgMiA9IExvd2VyIFRyYWJlY3VsYXIgQXJjaFxuICogUm93IDMgPSBCb3R0b20gQ29ydGljYWwgQW5jaG9yIFBsYXRlXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBidWlsZFRydXNzTm9kZXMoKTogVHJ1c3NOb2RlW10ge1xuICBjb25zdCBub2RlczogVHJ1c3NOb2RlW10gPSBbXTtcbiAgY29uc3QgY29scyA9IDU7XG4gIGNvbnN0IHJvd3MgPSA0O1xuICBsZXQgaWQgPSAwO1xuXG4gIGZvciAobGV0IHIgPSAwOyByIDwgcm93czsgcisrKSB7XG4gICAgZm9yIChsZXQgYyA9IDA7IGMgPCBjb2xzOyBjKyspIHtcbiAgICAgIGNvbnN0IHQgPSBjIC8gKGNvbHMgLSAxKTsgLy8gMC4uMVxuICAgICAgY29uc3QgYXJjaCA9IE1hdGguc2luKHQgKiBNYXRoLlBJKTsgLy8gMCBhdCBlZGdlcywgMSBhdCBjZW50ZXJcbiAgICAgIGNvbnN0IHN0YWdnZXIgPSByID09PSAxIHx8IHIgPT09IDIgPyAociA9PT0gMSA/IDAuMDI1IDogLTAuMDI1KSA6IDA7XG4gICAgICBjb25zdCBueCA9IDAuMSArIHQgKiAwLjggKyBzdGFnZ2VyICogKGMgPiAwICYmIGMgPCBjb2xzIC0gMSA/IDEgOiAwKTtcblxuICAgICAgbGV0IG55OiBudW1iZXI7XG4gICAgICBpZiAociA9PT0gMCkge1xuICAgICAgICBueSA9IDAuMTQgLSBhcmNoICogMC4wNDtcbiAgICAgIH0gZWxzZSBpZiAociA9PT0gMSkge1xuICAgICAgICBueSA9IDAuMzggLSBhcmNoICogMC4wMztcbiAgICAgIH0gZWxzZSBpZiAociA9PT0gMikge1xuICAgICAgICBueSA9IDAuNjIgKyBhcmNoICogMC4wMztcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIG55ID0gMC44NiArIGFyY2ggKiAwLjA0O1xuICAgICAgfVxuXG4gICAgICBub2Rlcy5wdXNoKHtcbiAgICAgICAgaWQsXG4gICAgICAgIHJvdzogcixcbiAgICAgICAgY29sOiBjLFxuICAgICAgICBueCxcbiAgICAgICAgbnksXG4gICAgICAgIGNvcnRpY2FsOiByID09PSAwIHx8IHIgPT09IHJvd3MgLSAxLFxuICAgICAgfSk7XG4gICAgICBpZCsrO1xuICAgIH1cbiAgfVxuICByZXR1cm4gbm9kZXM7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBlZGdlS2V5KGE6IG51bWJlciwgYjogbnVtYmVyKTogc3RyaW5nIHtcbiAgcmV0dXJuIGEgPCBiID8gYCR7YX0tJHtifWAgOiBgJHtifS0ke2F9YDtcbn1cblxuLyoqXG4gKiBWYWxpZCBzdHJ1Y3R1cmFsIG5laWdoYm9ycyBmb3IgYnVpbGRpbmcgdHJhYmVjdWxhciBzdHJ1dHMuXG4gKiBBbGxvd3MgaG9yaXpvbnRhbCBsaW5rcyB3aXRoaW4gYSByb3csIHZlcnRpY2FsIGxpbmtzIGJldHdlZW4gYWRqYWNlbnQgcm93cyxcbiAqIGFuZCBkaWFnb25hbCB0cmlhbmd1bGF0aW9uIGxpbmtzIGJldHdlZW4gYWRqYWNlbnQgcm93cyAmIGFkamFjZW50IGNvbHVtbnMuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBidWlsZFZhbGlkRWRnZXMobm9kZXM6IFRydXNzTm9kZVtdKTogQXJyYXk8W251bWJlciwgbnVtYmVyXT4ge1xuICBjb25zdCBlZGdlczogQXJyYXk8W251bWJlciwgbnVtYmVyXT4gPSBbXTtcbiAgY29uc3Qgc2VlbiA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuXG4gIGZvciAobGV0IGkgPSAwOyBpIDwgbm9kZXMubGVuZ3RoOyBpKyspIHtcbiAgICBmb3IgKGxldCBqID0gaSArIDE7IGogPCBub2Rlcy5sZW5ndGg7IGorKykge1xuICAgICAgY29uc3QgYSA9IG5vZGVzW2ldO1xuICAgICAgY29uc3QgYiA9IG5vZGVzW2pdO1xuICAgICAgY29uc3QgZHIgPSBNYXRoLmFicyhhLnJvdyAtIGIucm93KTtcbiAgICAgIGNvbnN0IGRjID0gTWF0aC5hYnMoYS5jb2wgLSBiLmNvbCk7XG4gICAgICBjb25zdCB2YWxpZCA9XG4gICAgICAgIChkciA9PT0gMCAmJiBkYyA9PT0gMSkgfHxcbiAgICAgICAgKGRyID09PSAxICYmIGRjID09PSAwKSB8fFxuICAgICAgICAoZHIgPT09IDEgJiYgZGMgPT09IDEpO1xuICAgICAgaWYgKHZhbGlkKSB7XG4gICAgICAgIGNvbnN0IGsgPSBlZGdlS2V5KGEuaWQsIGIuaWQpO1xuICAgICAgICBpZiAoIXNlZW4uaGFzKGspKSB7XG4gICAgICAgICAgc2Vlbi5hZGQoayk7XG4gICAgICAgICAgZWRnZXMucHVzaChbYS5pZCwgYi5pZF0pO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuICB9XG4gIHJldHVybiBlZGdlcztcbn1cblxuLyoqXG4gKiBTdGFydGVyIHNjYWZmb2xkIHN0cnV0cyBzbyB0aGUgcGxheWVyIGJlZ2lucyB3aXRoIGEgbGl2aW5nIGJvbmUgY3Jvc3Mtc2VjdGlvblxuICogdGhhdCBhbHJlYWR5IGhhcyBwYXJ0aWFsIHN0cnVjdHVyZSBhbmQgY2xlYXIgZ2xvd2luZyBnYXBzIHRvIHJlaW5mb3JjZS5cbiAqL1xuZXhwb3J0IGNvbnN0IFNUQVJURVJfU1RSVVRTOiBBcnJheTxbbnVtYmVyLCBudW1iZXJdPiA9IFtcbiAgWzEsIDZdLFxuICBbNiwgMTFdLFxuICBbMywgOF0sXG4gIFs4LCAxM10sXG4gIFs2LCA3XSxcbiAgWzcsIDhdLFxuICBbMTEsIDEyXSxcbl07XG5cbi8qKlxuICogNSBzdHJ1Y3R1cmVkIGJpb21lY2hhbmljYWwgY3ljbGVzIGJhbGFuY2luZyBFYXJ0aCAxRyB3b3Jrb3V0cyxcbiAqIGFjdXRlIG51dHJpZW50IGRyb3VnaHRzLCBhbmQgU3BhY2UgU3RhdGlvbiAwRyBtaWNyb2dyYXZpdHkgYm9uZSBsb3NzLlxuICovXG5leHBvcnQgY29uc3QgQ1lDTEVTOiBDeWNsZUNvbmZpZ1tdID0gW1xuICB7XG4gICAgaW5kZXg6IDAsXG4gICAgdGl0bGU6ICdXYWxraW5nIEdhaXQnLFxuICAgIGVudmlyb25tZW50OiAnZWFydGgnLFxuICAgIGdyYXZpdHlMYWJlbDogJ0VBUlRIIDFHJyxcbiAgICBkdXJhdGlvblNlYzogMjgsXG4gICAgcGF0aHM6IFtcbiAgICAgIHsgaWQ6ICd3YWxrLWxlZnQnLCBub2RlczogWzEsIDYsIDExLCAxNl0sIGxvYWRXZWlnaHQ6IDEuMCB9LFxuICAgICAgeyBpZDogJ3dhbGstcmlnaHQnLCBub2RlczogWzMsIDgsIDEzLCAxOF0sIGxvYWRXZWlnaHQ6IDEuMCB9LFxuICAgICAgeyBpZDogJ3dhbGstYXJjaCcsIG5vZGVzOiBbNiwgNywgOF0sIGxvYWRXZWlnaHQ6IDAuODUgfSxcbiAgICBdLFxuICAgIGRyb3VnaHRTdGFydFNlYzogbnVsbCxcbiAgICBkcm91Z2h0RHVyYXRpb25TZWM6IDAsXG4gICAgbWV0ZW9ySW50ZXJ2YWxTZWM6IDAsXG4gICAgYmFzZURlbnNpdHlEZWNheTogMC4zNSxcbiAgICBjYWxjaXVtVHJpY2tsZTogMi44LFxuICAgIHZpdERUcmlja2xlOiAxLjgsXG4gIH0sXG4gIHtcbiAgICBpbmRleDogMSxcbiAgICB0aXRsZTogJ1BseW9tZXRyaWMgSnVtcCcsXG4gICAgZW52aXJvbm1lbnQ6ICdlYXJ0aCcsXG4gICAgZ3Jhdml0eUxhYmVsOiAnRUFSVEggMUcnLFxuICAgIGR1cmF0aW9uU2VjOiAzMCxcbiAgICBwYXRoczogW1xuICAgICAgeyBpZDogJ2p1bXAtZGlhZy1sJywgbm9kZXM6IFswLCA2LCAxMiwgMThdLCBsb2FkV2VpZ2h0OiAxLjE1IH0sXG4gICAgICB7IGlkOiAnanVtcC1kaWFnLXInLCBub2RlczogWzQsIDgsIDEyLCAxNl0sIGxvYWRXZWlnaHQ6IDEuMTUgfSxcbiAgICAgIHsgaWQ6ICdqdW1wLWNvcmUnLCBub2RlczogWzIsIDcsIDEyLCAxN10sIGxvYWRXZWlnaHQ6IDEuMCB9LFxuICAgIF0sXG4gICAgZHJvdWdodFN0YXJ0U2VjOiAxMixcbiAgICBkcm91Z2h0RHVyYXRpb25TZWM6IDEyLFxuICAgIG1ldGVvckludGVydmFsU2VjOiAwLFxuICAgIGJhc2VEZW5zaXR5RGVjYXk6IDAuNTUsXG4gICAgY2FsY2l1bVRyaWNrbGU6IDIuNSxcbiAgICB2aXREVHJpY2tsZTogMS42LFxuICB9LFxuICB7XG4gICAgaW5kZXg6IDIsXG4gICAgdGl0bGU6ICdPcmJpdGFsIE1pY3JvZ3Jhdml0eScsXG4gICAgZW52aXJvbm1lbnQ6ICdzcGFjZScsXG4gICAgZ3Jhdml0eUxhYmVsOiAnT1JCSVRBTCAwRycsXG4gICAgZHVyYXRpb25TZWM6IDMyLFxuICAgIHBhdGhzOiBbXG4gICAgICB7IGlkOiAnb3JiLWxlZnQnLCBub2RlczogWzEsIDcsIDExLCAxN10sIGxvYWRXZWlnaHQ6IDEuMSB9LFxuICAgICAgeyBpZDogJ29yYi1yaWdodCcsIG5vZGVzOiBbMywgNywgMTMsIDE3XSwgbG9hZFdlaWdodDogMS4xIH0sXG4gICAgICB7IGlkOiAnb3JiLWJyYWNlJywgbm9kZXM6IFsxMCwgMTEsIDEyLCAxMywgMTRdLCBsb2FkV2VpZ2h0OiAwLjkgfSxcbiAgICBdLFxuICAgIGRyb3VnaHRTdGFydFNlYzogbnVsbCxcbiAgICBkcm91Z2h0RHVyYXRpb25TZWM6IDAsXG4gICAgbWV0ZW9ySW50ZXJ2YWxTZWM6IDQuOCxcbiAgICBiYXNlRGVuc2l0eURlY2F5OiAxLjY1LFxuICAgIGNhbGNpdW1Ucmlja2xlOiAxLjIsXG4gICAgdml0RFRyaWNrbGU6IDAuOSxcbiAgfSxcbiAge1xuICAgIGluZGV4OiAzLFxuICAgIHRpdGxlOiAnRGVlcCBTcGFjZSBEcm91Z2h0JyxcbiAgICBlbnZpcm9ubWVudDogJ3NwYWNlJyxcbiAgICBncmF2aXR5TGFiZWw6ICdPUkJJVEFMIDBHJyxcbiAgICBkdXJhdGlvblNlYzogMzIsXG4gICAgcGF0aHM6IFtcbiAgICAgIHsgaWQ6ICdkZWVwLWwnLCBub2RlczogWzAsIDUsIDExLCAxNl0sIGxvYWRXZWlnaHQ6IDEuMjUgfSxcbiAgICAgIHsgaWQ6ICdkZWVwLXInLCBub2RlczogWzQsIDksIDEzLCAxOF0sIGxvYWRXZWlnaHQ6IDEuMjUgfSxcbiAgICAgIHsgaWQ6ICdkZWVwLWNyb3NzJywgbm9kZXM6IFs1LCA2LCA3LCA4LCA5XSwgbG9hZFdlaWdodDogMS4wNSB9LFxuICAgIF0sXG4gICAgZHJvdWdodFN0YXJ0U2VjOiAxMCxcbiAgICBkcm91Z2h0RHVyYXRpb25TZWM6IDE0LFxuICAgIG1ldGVvckludGVydmFsU2VjOiAzLjksXG4gICAgYmFzZURlbnNpdHlEZWNheTogMS45LFxuICAgIGNhbGNpdW1Ucmlja2xlOiAxLjAsXG4gICAgdml0RFRyaWNrbGU6IDAuOCxcbiAgfSxcbiAge1xuICAgIGluZGV4OiA0LFxuICAgIHRpdGxlOiAnUmUtRW50cnkgTGFuZGluZycsXG4gICAgZW52aXJvbm1lbnQ6ICdlYXJ0aCcsXG4gICAgZ3Jhdml0eUxhYmVsOiAnRUFSVEggMUcnLFxuICAgIGR1cmF0aW9uU2VjOiAzNCxcbiAgICBwYXRoczogW1xuICAgICAgeyBpZDogJ2xhbmQtbCcsIG5vZGVzOiBbMCwgNiwgMTIsIDE2XSwgbG9hZFdlaWdodDogMS4zNSB9LFxuICAgICAgeyBpZDogJ2xhbmQtYycsIG5vZGVzOiBbMiwgNywgMTIsIDE3XSwgbG9hZFdlaWdodDogMS4zNSB9LFxuICAgICAgeyBpZDogJ2xhbmQtcicsIG5vZGVzOiBbNCwgOCwgMTIsIDE4XSwgbG9hZFdlaWdodDogMS4zNSB9LFxuICAgICAgeyBpZDogJ2xhbmQtdGllJywgbm9kZXM6IFs2LCA3LCA4XSwgbG9hZFdlaWdodDogMS4wIH0sXG4gICAgXSxcbiAgICBkcm91Z2h0U3RhcnRTZWM6IDE1LFxuICAgIGRyb3VnaHREdXJhdGlvblNlYzogMTAsXG4gICAgbWV0ZW9ySW50ZXJ2YWxTZWM6IDAsXG4gICAgYmFzZURlbnNpdHlEZWNheTogMC44NSxcbiAgICBjYWxjaXVtVHJpY2tsZTogMi42LFxuICAgIHZpdERUcmlja2xlOiAxLjcsXG4gIH0sXG5dO1xuIiwgImltcG9ydCB0eXBlIHsgQm9uZUF1ZGlvIH0gZnJvbSAnLi9hdWRpbyc7XG5pbXBvcnQgeyBFQ09OT01ZIH0gZnJvbSAnLi9jb25maWcnO1xuaW1wb3J0IHR5cGUgeyBCb25lVHJ1c3NTaW0gfSBmcm9tICcuL3NpbXVsYXRpb24nO1xuaW1wb3J0IHR5cGUgeyBIdWRTbmFwc2hvdCB9IGZyb20gJy4vdHlwZXMnO1xuXG5leHBvcnQgY2xhc3MgSHVkQ29udHJvbGxlciB7XG4gIHByaXZhdGUgdWlSb290ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3VpLXJvb3QnKSE7XG4gIHByaXZhdGUgb3ZlcmxheVRpdGxlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ292ZXJsYXktdGl0bGUnKSE7XG4gIHByaXZhdGUgb3ZlcmxheUVuZCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdvdmVybGF5LWVuZCcpITtcbiAgcHJpdmF0ZSBidG5TdGFydCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tc3RhcnQnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5SZXN0YXJ0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1yZXN0YXJ0JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuTXV0ZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tbXV0ZScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIHByaXZhdGUgcGlsbERlbnNpdHkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncGlsbC1kZW5zaXR5JykhO1xuICBwcml2YXRlIHZhbERlbnNpdHkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndmFsLWRlbnNpdHknKSE7XG4gIHByaXZhdGUgYmFyRGVuc2l0eSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdiYXItZGVuc2l0eScpITtcbiAgcHJpdmF0ZSBwaWxsQ2FsY2l1bSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdwaWxsLWNhbGNpdW0nKSE7XG4gIHByaXZhdGUgdmFsQ2FsY2l1bSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd2YWwtY2FsY2l1bScpITtcbiAgcHJpdmF0ZSB2YWxWaXREID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3ZhbC12aXRkJykhO1xuICBwcml2YXRlIHZhbEN5Y2xlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3ZhbC1jeWNsZScpITtcbiAgcHJpdmF0ZSBiYWRnZUVudiA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdiYWRnZS1lbnYnKSE7XG4gIHByaXZhdGUgYmFyQ3ljbGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYmFyLWN5Y2xlJykhO1xuICBwcml2YXRlIHZhbFNjb3JlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3ZhbC1zY29yZScpITtcbiAgcHJpdmF0ZSBhbGVydEJhbm5lciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdhbGVydC1iYW5uZXInKSE7XG5cbiAgcHJpdmF0ZSB0b29sQmxhc3QgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndG9vbC1vc3Rlb2JsYXN0JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgdG9vbENsYXN0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3Rvb2wtb3N0ZW9jbGFzdCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIHN1YkJsYXN0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N1Yi1ibGFzdCcpITtcbiAgcHJpdmF0ZSBoaW50U3RyaXAgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaGludC1zdHJpcCcpITtcblxuICBwcml2YXRlIGFjdFByaW1hcnkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYWN0LXByaW1hcnknKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBsYmxQcmltYXJ5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2xibC1wcmltYXJ5JykhO1xuICBwcml2YXRlIHN1YlByaW1hcnkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3ViLXByaW1hcnknKSE7XG4gIHByaXZhdGUgY2RQcmltYXJ5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NkLXByaW1hcnknKSE7XG5cbiAgcHJpdmF0ZSBhY3RTZWNvbmRhcnkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYWN0LXNlY29uZGFyeScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGxibFNlY29uZGFyeSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdsYmwtc2Vjb25kYXJ5JykhO1xuICBwcml2YXRlIHN1YlNlY29uZGFyeSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdWItc2Vjb25kYXJ5JykhO1xuICBwcml2YXRlIGNkU2Vjb25kYXJ5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NkLXNlY29uZGFyeScpITtcblxuICBwcml2YXRlIGFjdFZpdEQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYWN0LXZpdGQnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBzdWJWaXREID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N1Yi12aXRkJykhO1xuICBwcml2YXRlIGNkVml0RCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjZC12aXRkJykhO1xuXG4gIHByaXZhdGUgZW5kRXllYnJvdyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdlbmQtZXllYnJvdycpITtcbiAgcHJpdmF0ZSBlbmRUaXRsZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdlbmQtdGl0bGUnKSE7XG4gIHByaXZhdGUgZW5kU3VidGl0bGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZW5kLXN1YnRpdGxlJykhO1xuICBwcml2YXRlIGVuZFNjb3JlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2VuZC1zY29yZScpITtcbiAgcHJpdmF0ZSBlbmREZW5zaXR5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2VuZC1kZW5zaXR5JykhO1xuICBwcml2YXRlIGVuZEN5Y2xlcyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdlbmQtY3ljbGVzJykhO1xuXG4gIHByaXZhdGUgaXNUb3VjaCA9IHdpbmRvdy5tYXRjaE1lZGlhKCcocG9pbnRlcjogY29hcnNlKScpLm1hdGNoZXM7XG5cbiAgY29uc3RydWN0b3IoXG4gICAgcHJpdmF0ZSBzaW06IEJvbmVUcnVzc1NpbSxcbiAgICBwcml2YXRlIGF1ZGlvOiBCb25lQXVkaW8sXG4gICAgcHJpdmF0ZSBvblN0YXJ0OiAoKSA9PiB2b2lkLFxuICAgIHByaXZhdGUgb25SZXN0YXJ0OiAoKSA9PiB2b2lkXG4gICkge1xuICAgIHRoaXMuYmluZEV2ZW50cygpO1xuICAgIHRoaXMuc3luY011dGVCdXR0b24oKTtcbiAgfVxuXG4gIG1hcmtSZWFkeSgpOiB2b2lkIHtcbiAgICB0aGlzLmJ0blN0YXJ0LmRpc2FibGVkID0gZmFsc2U7XG4gICAgdGhpcy5idG5TdGFydC50ZXh0Q29udGVudCA9ICdTVEFSVCBSRU1PREVMSU5HJztcbiAgfVxuXG4gIHByaXZhdGUgYmluZEV2ZW50cygpOiB2b2lkIHtcbiAgICB0aGlzLmJ0blN0YXJ0LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdm9pZCB0aGlzLmF1ZGlvLmluaXRBbmRVbmxvY2soKTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUNsaWNrKCk7XG4gICAgICB0aGlzLm9uU3RhcnQoKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuUmVzdGFydC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHZvaWQgdGhpcy5hdWRpby5pbml0QW5kVW5sb2NrKCk7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlDbGljaygpO1xuICAgICAgdGhpcy5vblJlc3RhcnQoKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuTXV0ZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHZvaWQgdGhpcy5hdWRpby5pbml0QW5kVW5sb2NrKCk7XG4gICAgICB0aGlzLmF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgICAgIHRoaXMuc3luY011dGVCdXR0b24oKTtcbiAgICB9KTtcblxuICAgIHRoaXMudG9vbEJsYXN0LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdm9pZCB0aGlzLmF1ZGlvLmluaXRBbmRVbmxvY2soKTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUNsaWNrKCk7XG4gICAgICB0aGlzLnNpbS5zZXRUb29sKCdvc3Rlb2JsYXN0Jyk7XG4gICAgICB0aGlzLnJlbmRlcih0aGlzLnNpbS5nZXRIdWRTbmFwc2hvdCgpKTtcbiAgICB9KTtcblxuICAgIHRoaXMudG9vbENsYXN0LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdm9pZCB0aGlzLmF1ZGlvLmluaXRBbmRVbmxvY2soKTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUNsaWNrKCk7XG4gICAgICB0aGlzLnNpbS5zZXRUb29sKCdvc3Rlb2NsYXN0Jyk7XG4gICAgICB0aGlzLnJlbmRlcih0aGlzLnNpbS5nZXRIdWRTbmFwc2hvdCgpKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYWN0UHJpbWFyeS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHZvaWQgdGhpcy5hdWRpby5pbml0QW5kVW5sb2NrKCk7XG4gICAgICBpZiAoIXRoaXMuc2ltLnRyaWdnZXJQcmltYXJ5V29ya291dCgpKSB7XG4gICAgICAgIHRoaXMuYXVkaW8ucGxheUVycm9yKCk7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICB0aGlzLmFjdFNlY29uZGFyeS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHZvaWQgdGhpcy5hdWRpby5pbml0QW5kVW5sb2NrKCk7XG4gICAgICBpZiAoIXRoaXMuc2ltLnRyaWdnZXJTZWNvbmRhcnlXb3Jrb3V0KCkpIHtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5RXJyb3IoKTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIHRoaXMuYWN0Vml0RC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHZvaWQgdGhpcy5hdWRpby5pbml0QW5kVW5sb2NrKCk7XG4gICAgICBpZiAoIXRoaXMuc2ltLnRyaWdnZXJWaXREQm9vc3QoKSkge1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXlFcnJvcigpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBzeW5jTXV0ZUJ1dHRvbigpOiB2b2lkIHtcbiAgICBjb25zdCBtdXRlZCA9IHRoaXMuYXVkaW8uaXNNdXRlZCgpO1xuICAgIHRoaXMuYnRuTXV0ZS50ZXh0Q29udGVudCA9IG11dGVkID8gJ01VVEVEJyA6ICdTRlggT04nO1xuICB9XG5cbiAgcmVuZGVyKHNuYXA6IEh1ZFNuYXBzaG90KTogdm9pZCB7XG4gICAgLy8gU2NyZWVuIHZpc2liaWxpdHlcbiAgICBjb25zdCBwbGF5aW5nID0gc25hcC5zY3JlZW4gPT09ICdwbGF5aW5nJztcbiAgICB0aGlzLnVpUm9vdC5jbGFzc0xpc3QudG9nZ2xlKCdodWQtaGlkZGVuJywgIXBsYXlpbmcpO1xuICAgIHRoaXMub3ZlcmxheVRpdGxlLmNsYXNzTGlzdC50b2dnbGUoJ2h1ZC1oaWRkZW4nLCBzbmFwLnNjcmVlbiAhPT0gJ3RpdGxlJyk7XG4gICAgdGhpcy5vdmVybGF5RW5kLmNsYXNzTGlzdC50b2dnbGUoXG4gICAgICAnaHVkLWhpZGRlbicsXG4gICAgICBzbmFwLnNjcmVlbiAhPT0gJ2dhbWVvdmVyJyAmJiBzbmFwLnNjcmVlbiAhPT0gJ3ZpY3RvcnknXG4gICAgKTtcblxuICAgIGlmIChzbmFwLnNjcmVlbiA9PT0gJ2dhbWVvdmVyJyB8fCBzbmFwLnNjcmVlbiA9PT0gJ3ZpY3RvcnknKSB7XG4gICAgICBjb25zdCB3b24gPSBzbmFwLnNjcmVlbiA9PT0gJ3ZpY3RvcnknO1xuICAgICAgdGhpcy5lbmRFeWVicm93LnRleHRDb250ZW50ID0gd29uXG4gICAgICAgID8gJ01pc3Npb24gQWNjb21wbGlzaGVkIFx1MjAyMiBHcmFkZSAnICsgKHNuYXAuZGVuc2l0eSA+PSA4MCA/ICdTJyA6IHNuYXAuZGVuc2l0eSA+PSA2MCA/ICdBJyA6ICdCJylcbiAgICAgICAgOiAnU3RydWN0dXJhbCBGYWlsdXJlJztcbiAgICAgIHRoaXMuZW5kVGl0bGUudGV4dENvbnRlbnQgPSB3b24gPyAnU0NBRkZPTEQgTUFTVEVSRUQnIDogJ0JPTkUgRlJBQ1RVUkUnO1xuICAgICAgdGhpcy5lbmRTdWJ0aXRsZS50ZXh0Q29udGVudCA9IHdvblxuICAgICAgICA/IGBZb3UgZ3VpZGVkIGxpdmluZyBib25lIHJlbW9kZWxpbmcgdGhyb3VnaCBFYXJ0aCAxRyB3b3Jrb3V0cywgbnV0cmllbnQgZHJvdWdodHMsIGFuZCBvcmJpdGFsIG1pY3JvZ3Jhdml0eSEgKCR7c25hcC5zdHJ1dHNCdWlsdH0gYnVpbHQsICR7c25hcC5tZXRlb3JzSW50ZXJjZXB0ZWR9IHBvZHMgaW50ZXJjZXB0ZWQpYFxuICAgICAgICA6IGBCb25lIGRlbnNpdHkgZmVsbCBiZWxvdyB0aGUgMjUlIGZyYWN0dXJlIHRocmVzaG9sZCBkdXJpbmcgQ3ljbGUgJHtzbmFwLmN5Y2xlSW5kZXggKyAxfSAoJHtzbmFwLmN5Y2xlVGl0bGV9KS5gO1xuICAgICAgdGhpcy5lbmRTY29yZS50ZXh0Q29udGVudCA9IFN0cmluZyhzbmFwLnNjb3JlKTtcbiAgICAgIHRoaXMuZW5kRGVuc2l0eS50ZXh0Q29udGVudCA9IGAke3NuYXAucGVha0RlbnNpdHl9JWA7XG4gICAgICB0aGlzLmVuZEN5Y2xlcy50ZXh0Q29udGVudCA9IGAke3dvbiA/IHNuYXAudG90YWxDeWNsZXMgOiBzbmFwLmN5Y2xlSW5kZXh9IC8gJHtzbmFwLnRvdGFsQ3ljbGVzfWA7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgaWYgKCFwbGF5aW5nKSByZXR1cm47XG5cbiAgICAvLyBEZW5zaXR5IG1ldGVyXG4gICAgdGhpcy52YWxEZW5zaXR5LnRleHRDb250ZW50ID0gYCR7c25hcC5kZW5zaXR5fSVgO1xuICAgIHRoaXMuYmFyRGVuc2l0eS5zdHlsZS53aWR0aCA9IGAke01hdGgubWF4KDAsIE1hdGgubWluKDEwMCwgc25hcC5kZW5zaXR5KSl9JWA7XG4gICAgdGhpcy5waWxsRGVuc2l0eS5jbGFzc0xpc3QudG9nZ2xlKCdjcml0Jywgc25hcC5kZW5zaXR5IDwgMzgpO1xuICAgIHRoaXMucGlsbERlbnNpdHkuY2xhc3NMaXN0LnRvZ2dsZSgnd2FybicsIHNuYXAuZGVuc2l0eSA+PSAzOCAmJiBzbmFwLmRlbnNpdHkgPCA1NSk7XG4gICAgdGhpcy52YWxEZW5zaXR5LmNsYXNzTmFtZSA9XG4gICAgICAnc3RhdC12YWwgJyArIChzbmFwLmRlbnNpdHkgPCAzOCA/ICdyZWQnIDogc25hcC5kZW5zaXR5IDwgNTUgPyAnYW1iZXInIDogJ2N5YW4nKTtcbiAgICB0aGlzLmJhckRlbnNpdHkuc3R5bGUuYmFja2dyb3VuZCA9XG4gICAgICBzbmFwLmRlbnNpdHkgPCAzOFxuICAgICAgICA/ICdsaW5lYXItZ3JhZGllbnQoOTBkZWcsICNGRjVBNUYsICNGRjlGMUMpJ1xuICAgICAgICA6IHNuYXAuZGVuc2l0eSA8IDU1XG4gICAgICAgICAgPyAnbGluZWFyLWdyYWRpZW50KDkwZGVnLCAjRkY5RjFDLCAjRjVGMEU2KSdcbiAgICAgICAgICA6ICdsaW5lYXItZ3JhZGllbnQoOTBkZWcsICNFREU0RDMsICMyMkU1RjIpJztcblxuICAgIC8vIFJlc291cmNlc1xuICAgIHRoaXMudmFsQ2FsY2l1bS50ZXh0Q29udGVudCA9IFN0cmluZyhzbmFwLmNhbGNpdW0pO1xuICAgIHRoaXMucGlsbENhbGNpdW0uY2xhc3NMaXN0LnRvZ2dsZSgnd2FybicsIHNuYXAuZHJvdWdodEFjdGl2ZSB8fCBzbmFwLmNhbGNpdW0gPCBzbmFwLnN0cnV0Q29zdCk7XG4gICAgdGhpcy52YWxWaXRELnRleHRDb250ZW50ID0gU3RyaW5nKHNuYXAudml0RCk7XG4gICAgdGhpcy52YWxTY29yZS50ZXh0Q29udGVudCA9IFN0cmluZyhzbmFwLnNjb3JlKTtcblxuICAgIC8vIEN5Y2xlICYgRW52aXJvbm1lbnRcbiAgICB0aGlzLnZhbEN5Y2xlLnRleHRDb250ZW50ID0gYENZQ0xFICR7c25hcC5jeWNsZUluZGV4ICsgMX0vJHtzbmFwLnRvdGFsQ3ljbGVzfSBcdTIwMjIgJHtzbmFwLmN5Y2xlVGl0bGUudG9VcHBlckNhc2UoKX1gO1xuICAgIHRoaXMuYmFkZ2VFbnYudGV4dENvbnRlbnQgPSBzbmFwLmdyYXZpdHlMYWJlbDtcbiAgICB0aGlzLmJhZGdlRW52LmNsYXNzTGlzdC50b2dnbGUoJ3NwYWNlJywgc25hcC5lbnZpcm9ubWVudCA9PT0gJ3NwYWNlJyk7XG4gICAgdGhpcy5iYXJDeWNsZS5zdHlsZS53aWR0aCA9IGAke01hdGgucm91bmQoc25hcC5jeWNsZVByb2dyZXNzICogMTAwKX0lYDtcblxuICAgIC8vIEFsZXJ0IGJhbm5lclxuICAgIGlmIChzbmFwLmFsZXJ0VGV4dCkge1xuICAgICAgdGhpcy5hbGVydEJhbm5lci50ZXh0Q29udGVudCA9IHNuYXAuYWxlcnRUZXh0O1xuICAgICAgdGhpcy5hbGVydEJhbm5lci5jbGFzc05hbWUgPSBgdmlzaWJsZSAke3NuYXAuYWxlcnRLaW5kfWA7XG4gICAgfSBlbHNlIGlmIChzbmFwLmRyb3VnaHRBY3RpdmUpIHtcbiAgICAgIHRoaXMuYWxlcnRCYW5uZXIudGV4dENvbnRlbnQgPSAnQUNVVEUgTlVUUklFTlQgRFJPVUdIVCBcdTIwMTQgUkVDWUNMRSBJRExFIFNUUlVUUyEnO1xuICAgICAgdGhpcy5hbGVydEJhbm5lci5jbGFzc05hbWUgPSAndmlzaWJsZSBkcm91Z2h0JztcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5hbGVydEJhbm5lci5jbGFzc05hbWUgPSAnJztcbiAgICB9XG5cbiAgICAvLyBUb29sIGJ1dHRvbnNcbiAgICB0aGlzLnRvb2xCbGFzdC5jbGFzc0xpc3QudG9nZ2xlKCdhY3RpdmUtYmxhc3QnLCBzbmFwLnRvb2wgPT09ICdvc3Rlb2JsYXN0Jyk7XG4gICAgdGhpcy50b29sQ2xhc3QuY2xhc3NMaXN0LnRvZ2dsZSgnYWN0aXZlLWNsYXN0Jywgc25hcC50b29sID09PSAnb3N0ZW9jbGFzdCcpO1xuICAgIHRoaXMuc3ViQmxhc3QudGV4dENvbnRlbnQgPSBgQnVpbGQgJHtzbmFwLnN0cnV0Q29zdH0gQ2FgO1xuXG4gICAgLy8gQ29udGV4dHVhbCBoaW50XG4gICAgaWYgKHNuYXAuZW52aXJvbm1lbnQgPT09ICdzcGFjZScpIHtcbiAgICAgIHRoaXMuaGludFN0cmlwLnRleHRDb250ZW50ID0gdGhpcy5pc1RvdWNoXG4gICAgICAgID8gJzBHIEFjdGl2ZTogVGFwIGRyaWZ0aW5nIG1pY3JvbWV0ZW9yaXRlcyBmb3IgQ2EvVml0LUQgYW5kIHJlaW5mb3JjZSBnbG93aW5nIHZlY3RvcnMuJ1xuICAgICAgICA6ICcwRyBBY3RpdmU6IENsaWNrIGRyaWZ0aW5nIG1pY3JvbWV0ZW9yaXRlcyBmb3IgQ2EvVml0LUQgXHUyMDIyIEtleXMgWzEvMl0gVG9vbHMgXHUyMDIyIFtRL1cvRV0gQWN0aW9ucyc7XG4gICAgfSBlbHNlIGlmIChzbmFwLnRvb2wgPT09ICdvc3Rlb2NsYXN0Jykge1xuICAgICAgdGhpcy5oaW50U3RyaXAudGV4dENvbnRlbnQgPSB0aGlzLmlzVG91Y2hcbiAgICAgICAgPyAnT3N0ZW9jbGFzdCBTd2VlcDogRHJhZyBhY3Jvc3Mgd2VhayBvciBpZGxlIHN0cnV0cyB0byBkaXNzb2x2ZSAmIHJlY2xhaW0gQ2FsY2l1bS4nXG4gICAgICAgIDogJ09zdGVvY2xhc3QgU3dlZXA6IENsaWNrIG9yIGRyYWcgYWNyb3NzIGlkbGUgc3RydXRzIHRvIHJlY2xhaW0gQ2FsY2l1bSBcdTIwMjIgWzFdIE9zdGVvYmxhc3QnO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmhpbnRTdHJpcC50ZXh0Q29udGVudCA9IHRoaXMuaXNUb3VjaFxuICAgICAgICA/ICdEcmFnIG5vZGVzIG9yIHRhcCBnbG93aW5nIGZvcmNlIHZlY3RvcnMgdG8gYnVpbGQgJiByZWluZm9yY2UgaXZvcnkgc3RydXRzLidcbiAgICAgICAgOiAnRHJhZyBub2RlcyBvciBjbGljayBnbG93aW5nIHZlY3RvcnMgdG8gYnVpbGQgXHUyMDIyIEFsaWduZWQgKzUwJSBcdTIwMjIgWzEvMl0gVG9vbHMgW1EvVy9FXSBXb3Jrb3V0cyc7XG4gICAgfVxuXG4gICAgLy8gV29ya291dCBhY3Rpb24gYnV0dG9uc1xuICAgIGNvbnN0IGlzU3BhY2UgPSBzbmFwLmVudmlyb25tZW50ID09PSAnc3BhY2UnO1xuICAgIHRoaXMubGJsUHJpbWFyeS5pbm5lckhUTUwgPSBgPHNwYW4gY2xhc3M9XCJkb3QgY3lhblwiPjwvc3Bhbj4ke2lzU3BhY2UgPyAnSGFybmVzcycgOiAnV2FsayBMb2FkJ31gO1xuICAgIHRoaXMuc3ViUHJpbWFyeS50ZXh0Q29udGVudCA9XG4gICAgICBzbmFwLmNvb2xkb3ducy5wcmltYXJ5ID4gMFxuICAgICAgICA/IGBSZWFkeSAke3NuYXAuY29vbGRvd25zLnByaW1hcnkudG9GaXhlZCgxKX1zYFxuICAgICAgICA6IGlzU3BhY2VcbiAgICAgICAgICA/ICdIYWx0IDBHICtDYSdcbiAgICAgICAgICA6ICcrQ2EgJiBEZW5zaXR5JztcbiAgICB0aGlzLmFjdFByaW1hcnkuZGlzYWJsZWQgPSBzbmFwLmNvb2xkb3ducy5wcmltYXJ5ID4gMDtcbiAgICB0aGlzLmFjdFByaW1hcnkuY2xhc3NMaXN0LnRvZ2dsZSgncmVhZHktZ2xvdycsIHNuYXAuY29vbGRvd25zLnByaW1hcnkgPD0gMCk7XG4gICAgdGhpcy5jZFByaW1hcnkuc3R5bGUud2lkdGggPSBgJHsoc25hcC5jb29sZG93bnMucHJpbWFyeSAvIHNuYXAuY29vbGRvd25zLnByaW1hcnlNYXgpICogMTAwfSVgO1xuXG4gICAgdGhpcy5sYmxTZWNvbmRhcnkuaW5uZXJIVE1MID0gYDxzcGFuIGNsYXNzPVwiZG90IGFtYmVyXCI+PC9zcGFuPiR7aXNTcGFjZSA/ICdDZW50cmlmdWdlJyA6ICdKdW1wIFB1bHNlJ31gO1xuICAgIHRoaXMuc3ViU2Vjb25kYXJ5LnRleHRDb250ZW50ID1cbiAgICAgIHNuYXAuY29vbGRvd25zLnNlY29uZGFyeSA+IDBcbiAgICAgICAgPyBgUmVhZHkgJHtzbmFwLmNvb2xkb3ducy5zZWNvbmRhcnkudG9GaXhlZCgxKX1zYFxuICAgICAgICA6IGAke0VDT05PTVkuc2Vjb25kYXJ5Q29zdFZpdER9IFZpdC1EIFx1MjAyMiBCdXJzdGA7XG4gICAgdGhpcy5hY3RTZWNvbmRhcnkuZGlzYWJsZWQgPVxuICAgICAgc25hcC5jb29sZG93bnMuc2Vjb25kYXJ5ID4gMCB8fCBzbmFwLnZpdEQgPCBFQ09OT01ZLnNlY29uZGFyeUNvc3RWaXREO1xuICAgIHRoaXMuYWN0U2Vjb25kYXJ5LmNsYXNzTGlzdC50b2dnbGUoXG4gICAgICAncmVhZHktZ2xvdycsXG4gICAgICBzbmFwLmNvb2xkb3ducy5zZWNvbmRhcnkgPD0gMCAmJiBzbmFwLnZpdEQgPj0gRUNPTk9NWS5zZWNvbmRhcnlDb3N0Vml0RFxuICAgICk7XG4gICAgdGhpcy5jZFNlY29uZGFyeS5zdHlsZS53aWR0aCA9IGAkeyhzbmFwLmNvb2xkb3ducy5zZWNvbmRhcnkgLyBzbmFwLmNvb2xkb3ducy5zZWNvbmRhcnlNYXgpICogMTAwfSVgO1xuXG4gICAgdGhpcy5zdWJWaXRELnRleHRDb250ZW50ID1cbiAgICAgIHNuYXAudml0REJvb3N0UmVtYWluaW5nID4gMFxuICAgICAgICA/IGBBY3RpdmUgJHtzbmFwLnZpdERCb29zdFJlbWFpbmluZy50b0ZpeGVkKDApfXNgXG4gICAgICAgIDogc25hcC5jb29sZG93bnMudml0ZCA+IDBcbiAgICAgICAgICA/IGBSZWFkeSAke3NuYXAuY29vbGRvd25zLnZpdGQudG9GaXhlZCgxKX1zYFxuICAgICAgICAgIDogYCR7RUNPTk9NWS52aXREQm9vc3RDb3N0fSBWaXQtRCBcdTIwMjIgLTI1JSBDYWA7XG4gICAgdGhpcy5hY3RWaXRELmRpc2FibGVkID1cbiAgICAgIHNuYXAuY29vbGRvd25zLnZpdGQgPiAwIHx8IHNuYXAudml0RCA8IEVDT05PTVkudml0REJvb3N0Q29zdDtcbiAgICB0aGlzLmFjdFZpdEQuY2xhc3NMaXN0LnRvZ2dsZShcbiAgICAgICdyZWFkeS1nbG93JyxcbiAgICAgIHNuYXAuY29vbGRvd25zLnZpdGQgPD0gMCAmJiBzbmFwLnZpdEQgPj0gRUNPTk9NWS52aXREQm9vc3RDb3N0XG4gICAgKTtcbiAgICB0aGlzLmNkVml0RC5zdHlsZS53aWR0aCA9IGAkeyhzbmFwLmNvb2xkb3ducy52aXRkIC8gc25hcC5jb29sZG93bnMudml0ZE1heCkgKiAxMDB9JWA7XG4gIH1cbn1cbiIsICJpbXBvcnQgUGhhc2VyIGZyb20gJ3BoYXNlcic7XG5pbXBvcnQgdHlwZSB7IEJvbmVBdWRpbyB9IGZyb20gJy4uL2F1ZGlvJztcbmltcG9ydCB7IFBBTEVUVEUsIGVkZ2VLZXkgfSBmcm9tICcuLi9jb25maWcnO1xuaW1wb3J0IHR5cGUgeyBCb25lVHJ1c3NTaW0gfSBmcm9tICcuLi9zaW11bGF0aW9uJztcbmltcG9ydCB0eXBlIHsgRW52aXJvbm1lbnRNb2RlIH0gZnJvbSAnLi4vdHlwZXMnO1xuXG5pbnRlcmZhY2UgV29ya2VyVmZ4IHtcbiAgc3ByaXRlOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIGF4OiBudW1iZXI7XG4gIGF5OiBudW1iZXI7XG4gIGJ4OiBudW1iZXI7XG4gIGJ5OiBudW1iZXI7XG4gIHQ6IG51bWJlcjtcbiAgZHVyYXRpb246IG51bWJlcjtcbn1cblxuaW50ZXJmYWNlIFNwYXJrUGFydGljbGUge1xuICB4OiBudW1iZXI7XG4gIHk6IG51bWJlcjtcbiAgdng6IG51bWJlcjtcbiAgdnk6IG51bWJlcjtcbiAgbGlmZTogbnVtYmVyO1xuICBtYXhMaWZlOiBudW1iZXI7XG4gIGNvbG9yOiBudW1iZXI7XG4gIHNpemU6IG51bWJlcjtcbn1cblxuaW50ZXJmYWNlIFNob2Nrd2F2ZVJpbmcge1xuICB4OiBudW1iZXI7XG4gIHk6IG51bWJlcjtcbiAgcmFkaXVzOiBudW1iZXI7XG4gIG1heFJhZGl1czogbnVtYmVyO1xuICBjb2xvcjogbnVtYmVyO1xuICBsaWZlOiBudW1iZXI7XG4gIG1heExpZmU6IG51bWJlcjtcbn1cblxuaW50ZXJmYWNlIFRyYWN0b3JCZWFtIHtcbiAgeDE6IG51bWJlcjtcbiAgeTE6IG51bWJlcjtcbiAgeDI6IG51bWJlcjtcbiAgeTI6IG51bWJlcjtcbiAgbGlmZTogbnVtYmVyO1xuICBtYXhMaWZlOiBudW1iZXI7XG59XG5cbmV4cG9ydCBjbGFzcyBUcnVzc1NjZW5lIGV4dGVuZHMgUGhhc2VyLlNjZW5lIHtcbiAgcHJpdmF0ZSBzaW0hOiBCb25lVHJ1c3NTaW07XG4gIHByaXZhdGUgYXVkaW8hOiBCb25lQXVkaW87XG4gIHByaXZhdGUgb25SZWFkeT86ICgpID0+IHZvaWQ7XG4gIHByaXZhdGUgb25IdWRGcmFtZT86ICgpID0+IHZvaWQ7XG5cbiAgcHJpdmF0ZSBiZ0VhcnRoITogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcml2YXRlIGJnU3BhY2UhOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHByaXZhdGUgc3BhY2VCbGVuZCA9IDA7XG5cbiAgcHJpdmF0ZSBnTGF0dGljZSE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBnVmVjdG9ycyE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBnU3RydXRzITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIGdOb2RlcyE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBnT3ZlcmxheSE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcblxuICBwcml2YXRlIG1ldGVvclNwcml0ZXMgPSBuZXcgTWFwPG51bWJlciwgUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlPigpO1xuICBwcml2YXRlIHdvcmtlcnM6IFdvcmtlclZmeFtdID0gW107XG4gIHByaXZhdGUgc3BhcmtzOiBTcGFya1BhcnRpY2xlW10gPSBbXTtcbiAgcHJpdmF0ZSByaW5nczogU2hvY2t3YXZlUmluZ1tdID0gW107XG4gIHByaXZhdGUgYmVhbXM6IFRyYWN0b3JCZWFtW10gPSBbXTtcblxuICAvLyBDaGFtYmVyIGxheW91dCByZWN0IGluIHZpZXdwb3J0IHBpeGVsc1xuICBwcml2YXRlIGNoYW1iZXIgPSB7IHg6IDEwMCwgeTogMTAwLCB3OiA4MDAsIGg6IDQwMCB9O1xuXG4gIC8vIFBvaW50ZXIgaW50ZXJhY3Rpb24gc3RhdGVcbiAgcHJpdmF0ZSBkcmFnU3RhcnROb2RlOiBudW1iZXIgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBkcmFnQ3VycmVudFggPSAwO1xuICBwcml2YXRlIGRyYWdDdXJyZW50WSA9IDA7XG4gIHByaXZhdGUgaG92ZXJlZE5vZGU6IG51bWJlciB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGhvdmVyZWRFZGdlOiBbbnVtYmVyLCBudW1iZXJdIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgc3dlZXBBY3RpdmUgPSBmYWxzZTtcbiAgcHJpdmF0ZSBzd2VlcFRyYWlsOiBBcnJheTx7IHg6IG51bWJlcjsgeTogbnVtYmVyIH0+ID0gW107XG5cbiAgcHJpdmF0ZSByZXNpemVIYW5kbGVyPzogKGdhbWVTaXplOiBQaGFzZXIuU3RydWN0cy5TaXplKSA9PiB2b2lkO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHN1cGVyKHsga2V5OiAnVHJ1c3NTY2VuZScgfSk7XG4gIH1cblxuICBjb25maWd1cmUoXG4gICAgc2ltOiBCb25lVHJ1c3NTaW0sXG4gICAgYXVkaW86IEJvbmVBdWRpbyxcbiAgICBvblJlYWR5OiAoKSA9PiB2b2lkLFxuICAgIG9uSHVkRnJhbWU6ICgpID0+IHZvaWRcbiAgKTogdm9pZCB7XG4gICAgdGhpcy5zaW0gPSBzaW07XG4gICAgdGhpcy5hdWRpbyA9IGF1ZGlvO1xuICAgIHRoaXMub25SZWFkeSA9IG9uUmVhZHk7XG4gICAgdGhpcy5vbkh1ZEZyYW1lID0gb25IdWRGcmFtZTtcbiAgfVxuXG4gIHByZWxvYWQoKTogdm9pZCB7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdiZ19lYXJ0aCcsICdhc3NldHMvYmFja2dyb3VuZHMvYmdfZWFydGgucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdiZ19zcGFjZScsICdhc3NldHMvYmFja2dyb3VuZHMvYmdfc3BhY2UucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdvc3Rlb2JsYXN0JywgJ2Fzc2V0cy9zcHJpdGVzL29zdGVvYmxhc3QucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdvc3Rlb2NsYXN0JywgJ2Fzc2V0cy9zcHJpdGVzL29zdGVvY2xhc3QucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdtaWNyb21ldGVvcml0ZScsICdhc3NldHMvc3ByaXRlcy9taWNyb21ldGVvcml0ZS5wbmcnKTtcbiAgfVxuXG4gIGNyZWF0ZSgpOiB2b2lkIHtcbiAgICB0aGlzLmRyYWdTdGFydE5vZGUgPSBudWxsO1xuICAgIHRoaXMuaG92ZXJlZE5vZGUgPSBudWxsO1xuICAgIHRoaXMuaG92ZXJlZEVkZ2UgPSBudWxsO1xuICAgIHRoaXMuc3dlZXBBY3RpdmUgPSBmYWxzZTtcbiAgICB0aGlzLnN3ZWVwVHJhaWwgPSBbXTtcbiAgICB0aGlzLndvcmtlcnMgPSBbXTtcbiAgICB0aGlzLnNwYXJrcyA9IFtdO1xuICAgIHRoaXMucmluZ3MgPSBbXTtcbiAgICB0aGlzLmJlYW1zID0gW107XG4gICAgdGhpcy5tZXRlb3JTcHJpdGVzLmNsZWFyKCk7XG5cbiAgICB0aGlzLmJnRWFydGggPSB0aGlzLmFkZC5pbWFnZSgwLCAwLCAnYmdfZWFydGgnKS5zZXRPcmlnaW4oMC41LCAwLjUpLnNldERlcHRoKDApO1xuICAgIHRoaXMuYmdTcGFjZSA9IHRoaXMuYWRkXG4gICAgICAuaW1hZ2UoMCwgMCwgJ2JnX3NwYWNlJylcbiAgICAgIC5zZXRPcmlnaW4oMC41LCAwLjUpXG4gICAgICAuc2V0RGVwdGgoMSlcbiAgICAgIC5zZXRBbHBoYSgwKTtcblxuICAgIHRoaXMuZ0xhdHRpY2UgPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDMpO1xuICAgIHRoaXMuZ1ZlY3RvcnMgPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDQpO1xuICAgIHRoaXMuZ1N0cnV0cyA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoNSk7XG4gICAgdGhpcy5nTm9kZXMgPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDYpO1xuICAgIHRoaXMuZ092ZXJsYXkgPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDkpO1xuXG4gICAgdGhpcy51cGRhdGVMYXlvdXQodGhpcy5zY2FsZS53aWR0aCwgdGhpcy5zY2FsZS5oZWlnaHQpO1xuXG4gICAgdGhpcy5yZXNpemVIYW5kbGVyID0gKGdhbWVTaXplOiBQaGFzZXIuU3RydWN0cy5TaXplKSA9PiB7XG4gICAgICB0aGlzLnVwZGF0ZUxheW91dChnYW1lU2l6ZS53aWR0aCwgZ2FtZVNpemUuaGVpZ2h0KTtcbiAgICB9O1xuICAgIHRoaXMuc2NhbGUub24oJ3Jlc2l6ZScsIHRoaXMucmVzaXplSGFuZGxlcik7XG5cbiAgICB0aGlzLmJpbmRJbnB1dCgpO1xuICAgIHRoaXMuYmluZFNpbUV2ZW50cygpO1xuXG4gICAgdGhpcy5ldmVudHMub25jZSgnc2h1dGRvd24nLCAoKSA9PiB7XG4gICAgICBpZiAodGhpcy5yZXNpemVIYW5kbGVyKSB7XG4gICAgICAgIHRoaXMuc2NhbGUub2ZmKCdyZXNpemUnLCB0aGlzLnJlc2l6ZUhhbmRsZXIpO1xuICAgICAgfVxuICAgICAgdGhpcy51bmJpbmRTaW1FdmVudHMoKTtcbiAgICB9KTtcblxuICAgIHRoaXMub25SZWFkeT8uKCk7XG4gIH1cblxuICBwcml2YXRlIG9uU3RydXRCdWlsdCA9IChwYXlsb2FkOiB7XG4gICAgYTogbnVtYmVyO1xuICAgIGI6IG51bWJlcjtcbiAgICBsZXZlbDogbnVtYmVyO1xuICAgIGFsaWduZWQ6IGJvb2xlYW47XG4gICAgY29zdDogbnVtYmVyO1xuICB9KTogdm9pZCA9PiB7XG4gICAgdGhpcy5hdWRpby5wbGF5QnVpbGQocGF5bG9hZC5hbGlnbmVkLCBwYXlsb2FkLmxldmVsKTtcbiAgICBjb25zdCBwQSA9IHRoaXMubm9kZVBvcyhwYXlsb2FkLmEpO1xuICAgIGNvbnN0IHBCID0gdGhpcy5ub2RlUG9zKHBheWxvYWQuYik7XG4gICAgY29uc3QgbXggPSAocEEueCArIHBCLngpICogMC41O1xuICAgIGNvbnN0IG15ID0gKHBBLnkgKyBwQi55KSAqIDAuNTtcblxuICAgIC8vIFNwYXduIGFuIE9zdGVvYmxhc3Qgd29ya2VyIGNlbGwgemlwcGluZyBhbG9uZyB0aGUgc3RydXRcbiAgICBjb25zdCBzcHJpdGUgPSB0aGlzLmFkZFxuICAgICAgLmltYWdlKHBBLngsIHBBLnksICdvc3Rlb2JsYXN0JylcbiAgICAgIC5zZXREZXB0aCg4KVxuICAgICAgLnNldFNjYWxlKDAuMTgpO1xuICAgIHRoaXMud29ya2Vycy5wdXNoKHtcbiAgICAgIHNwcml0ZSxcbiAgICAgIGF4OiBwQS54LFxuICAgICAgYXk6IHBBLnksXG4gICAgICBieDogcEIueCxcbiAgICAgIGJ5OiBwQi55LFxuICAgICAgdDogMCxcbiAgICAgIGR1cmF0aW9uOiAwLjQyLFxuICAgIH0pO1xuXG4gICAgdGhpcy5lbWl0U3BhcmtzKG14LCBteSwgcGF5bG9hZC5hbGlnbmVkID8gUEFMRVRURS5jeWFuIDogUEFMRVRURS5pdm9yeSwgMTIpO1xuICAgIGlmIChwYXlsb2FkLmFsaWduZWQpIHtcbiAgICAgIHRoaXMuc3Bhd25DYWxsb3V0KG14LCBteSAtIDEyLCAnKzUwJSBBTElHTkVEJywgJyMyMkU1RjInKTtcbiAgICB9IGVsc2UgaWYgKHBheWxvYWQubGV2ZWwgPiAxKSB7XG4gICAgICB0aGlzLnNwYXduQ2FsbG91dChteCwgbXkgLSAxMiwgYFRJRVIgJHtwYXlsb2FkLmxldmVsfWAsICcjRjVGMEU2Jyk7XG4gICAgfVxuICB9O1xuXG4gIHByaXZhdGUgb25TdHJ1dERpc3NvbHZlZCA9IChwYXlsb2FkOiB7XG4gICAgYTogbnVtYmVyO1xuICAgIGI6IG51bWJlcjtcbiAgICByZWNsYWltZWQ6IG51bWJlcjtcbiAgfSk6IHZvaWQgPT4ge1xuICAgIHRoaXMuYXVkaW8ucGxheURpc3NvbHZlKCk7XG4gICAgY29uc3QgcEEgPSB0aGlzLm5vZGVQb3MocGF5bG9hZC5hKTtcbiAgICBjb25zdCBwQiA9IHRoaXMubm9kZVBvcyhwYXlsb2FkLmIpO1xuICAgIGNvbnN0IG14ID0gKHBBLnggKyBwQi54KSAqIDAuNTtcbiAgICBjb25zdCBteSA9IChwQS55ICsgcEIueSkgKiAwLjU7XG5cbiAgICBjb25zdCBzcHJpdGUgPSB0aGlzLmFkZFxuICAgICAgLmltYWdlKG14LCBteSwgJ29zdGVvY2xhc3QnKVxuICAgICAgLnNldERlcHRoKDgpXG4gICAgICAuc2V0U2NhbGUoMC4yKTtcbiAgICB0aGlzLndvcmtlcnMucHVzaCh7XG4gICAgICBzcHJpdGUsXG4gICAgICBheDogcEEueCxcbiAgICAgIGF5OiBwQS55LFxuICAgICAgYng6IHBCLngsXG4gICAgICBieTogcEIueSxcbiAgICAgIHQ6IDAsXG4gICAgICBkdXJhdGlvbjogMC4zOCxcbiAgICB9KTtcblxuICAgIHRoaXMuZW1pdFNwYXJrcyhteCwgbXksIFBBTEVUVEUuYW1iZXIsIDE0KTtcbiAgICB0aGlzLnNwYXduQ2FsbG91dChteCwgbXkgLSAxMCwgYCske3BheWxvYWQucmVjbGFpbWVkfSBDYWAsICcjRkY5RjFDJyk7XG4gIH07XG5cbiAgcHJpdmF0ZSBvbldvcmtvdXRQdWxzZSA9IChwYXlsb2FkOiB7XG4gICAga2luZDogJ3ByaW1hcnknIHwgJ3NlY29uZGFyeScgfCAndml0ZCc7XG4gICAgZW52aXJvbm1lbnQ6IEVudmlyb25tZW50TW9kZTtcbiAgICBib251c0NhbGNpdW06IG51bWJlcjtcbiAgICBib251c0RlbnNpdHk6IG51bWJlcjtcbiAgfSk6IHZvaWQgPT4ge1xuICAgIHRoaXMuYXVkaW8ucGxheVdvcmtvdXQocGF5bG9hZC5raW5kKTtcbiAgICBjb25zdCBjeCA9IHRoaXMuY2hhbWJlci54ICsgdGhpcy5jaGFtYmVyLncgKiAwLjU7XG4gICAgY29uc3QgY3kgPSB0aGlzLmNoYW1iZXIueSArIHRoaXMuY2hhbWJlci5oICogMC41O1xuICAgIGNvbnN0IGNvbG9yID1cbiAgICAgIHBheWxvYWQua2luZCA9PT0gJ3ZpdGQnXG4gICAgICAgID8gUEFMRVRURS5lbWVyYWxkXG4gICAgICAgIDogcGF5bG9hZC5raW5kID09PSAnc2Vjb25kYXJ5J1xuICAgICAgICAgID8gUEFMRVRURS5hbWJlclxuICAgICAgICAgIDogUEFMRVRURS5jeWFuO1xuXG4gICAgdGhpcy5yaW5ncy5wdXNoKHtcbiAgICAgIHg6IGN4LFxuICAgICAgeTogY3ksXG4gICAgICByYWRpdXM6IDI4LFxuICAgICAgbWF4UmFkaXVzOiBNYXRoLm1heCh0aGlzLmNoYW1iZXIudywgdGhpcy5jaGFtYmVyLmgpICogMC42NSxcbiAgICAgIGNvbG9yLFxuICAgICAgbGlmZTogMCxcbiAgICAgIG1heExpZmU6IDAuNzIsXG4gICAgfSk7XG5cbiAgICBpZiAocGF5bG9hZC5ib251c0NhbGNpdW0gPiAwKSB7XG4gICAgICB0aGlzLnNwYXduQ2FsbG91dChjeCwgY3kgLSAyNiwgYCske3BheWxvYWQuYm9udXNDYWxjaXVtfSBDYWAsICcjMjJFNUYyJyk7XG4gICAgfVxuICAgIGlmIChwYXlsb2FkLmJvbnVzRGVuc2l0eSA+IDApIHtcbiAgICAgIHRoaXMuc3Bhd25DYWxsb3V0KFxuICAgICAgICBjeCxcbiAgICAgICAgY3kgKyA0LFxuICAgICAgICBgREVOU0lUWSArJHtwYXlsb2FkLmJvbnVzRGVuc2l0eS50b0ZpeGVkKDEpfSVgLFxuICAgICAgICAnIzZDRTVBNCdcbiAgICAgICk7XG4gICAgfVxuICB9O1xuXG4gIHByaXZhdGUgb25NZXRlb3JJbnRlcmNlcHRlZCA9IChwYXlsb2FkOiB7XG4gICAgaWQ6IG51bWJlcjtcbiAgICBueDogbnVtYmVyO1xuICAgIG55OiBudW1iZXI7XG4gICAgY2FsY2l1bTogbnVtYmVyO1xuICAgIHZpdEQ6IG51bWJlcjtcbiAgfSk6IHZvaWQgPT4ge1xuICAgIHRoaXMuYXVkaW8ucGxheUludGVyY2VwdCgpO1xuICAgIGNvbnN0IHggPSB0aGlzLmNoYW1iZXIueCArIHBheWxvYWQubnggKiB0aGlzLmNoYW1iZXIudztcbiAgICBjb25zdCB5ID0gdGhpcy5jaGFtYmVyLnkgKyBwYXlsb2FkLm55ICogdGhpcy5jaGFtYmVyLmg7XG5cbiAgICB0aGlzLmJlYW1zLnB1c2goe1xuICAgICAgeDE6IHRoaXMuc2NhbGUud2lkdGggKiAwLjUsXG4gICAgICB5MTogdGhpcy5jaGFtYmVyLnkgKyB0aGlzLmNoYW1iZXIuaCArIDE4LFxuICAgICAgeDI6IHgsXG4gICAgICB5MjogeSxcbiAgICAgIGxpZmU6IDAsXG4gICAgICBtYXhMaWZlOiAwLjMyLFxuICAgIH0pO1xuICAgIHRoaXMuZW1pdFNwYXJrcyh4LCB5LCBQQUxFVFRFLmN5YW4sIDE2KTtcbiAgICB0aGlzLmVtaXRTcGFya3MoeCwgeSwgUEFMRVRURS5pdm9yeSwgOCk7XG4gICAgdGhpcy5zcGF3bkNhbGxvdXQoeCwgeSAtIDE0LCBgKyR7cGF5bG9hZC5jYWxjaXVtfSBDYSAgKyR7cGF5bG9hZC52aXREfSBWaXQtRGAsICcjNkNFNUE0Jyk7XG4gIH07XG5cbiAgcHJpdmF0ZSBvbkN5Y2xlQ2hhbmdlZCA9ICgpOiB2b2lkID0+IHtcbiAgICB0aGlzLmF1ZGlvLnBsYXlDeWNsZUNvbXBsZXRlKCk7XG4gICAgY29uc3QgY3ggPSB0aGlzLmNoYW1iZXIueCArIHRoaXMuY2hhbWJlci53ICogMC41O1xuICAgIGNvbnN0IGN5ID0gdGhpcy5jaGFtYmVyLnkgKyB0aGlzLmNoYW1iZXIuaCAqIDAuNTtcbiAgICB0aGlzLnJpbmdzLnB1c2goe1xuICAgICAgeDogY3gsXG4gICAgICB5OiBjeSxcbiAgICAgIHJhZGl1czogNDAsXG4gICAgICBtYXhSYWRpdXM6IHRoaXMuY2hhbWJlci53ICogMC43MixcbiAgICAgIGNvbG9yOiBQQUxFVFRFLml2b3J5LFxuICAgICAgbGlmZTogMCxcbiAgICAgIG1heExpZmU6IDAuOSxcbiAgICB9KTtcbiAgfTtcblxuICBwcml2YXRlIG9uV2FybmluZyA9IChyZWFzb246ICdsb3ctZGVuc2l0eScgfCAnZHJvdWdodCcgfCAnbm8tY2FsY2l1bScgfCAnbm8tdml0ZCcpOiB2b2lkID0+IHtcbiAgICBpZiAocmVhc29uID09PSAnbG93LWRlbnNpdHknIHx8IHJlYXNvbiA9PT0gJ2Ryb3VnaHQnKSB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlXYXJuaW5nKCk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUVycm9yKCk7XG4gICAgfVxuICB9O1xuXG4gIHByaXZhdGUgYmluZFNpbUV2ZW50cygpOiB2b2lkIHtcbiAgICB0aGlzLnNpbS5vbignc3RydXQtYnVpbHQnLCB0aGlzLm9uU3RydXRCdWlsdCk7XG4gICAgdGhpcy5zaW0ub24oJ3N0cnV0LWRpc3NvbHZlZCcsIHRoaXMub25TdHJ1dERpc3NvbHZlZCk7XG4gICAgdGhpcy5zaW0ub24oJ3dvcmtvdXQtcHVsc2UnLCB0aGlzLm9uV29ya291dFB1bHNlKTtcbiAgICB0aGlzLnNpbS5vbignbWV0ZW9yLWludGVyY2VwdGVkJywgdGhpcy5vbk1ldGVvckludGVyY2VwdGVkKTtcbiAgICB0aGlzLnNpbS5vbignY3ljbGUtY2hhbmdlZCcsIHRoaXMub25DeWNsZUNoYW5nZWQpO1xuICAgIHRoaXMuc2ltLm9uKCd3YXJuaW5nJywgdGhpcy5vbldhcm5pbmcpO1xuICB9XG5cbiAgcHJpdmF0ZSB1bmJpbmRTaW1FdmVudHMoKTogdm9pZCB7XG4gICAgdGhpcy5zaW0ub2ZmKCdzdHJ1dC1idWlsdCcsIHRoaXMub25TdHJ1dEJ1aWx0KTtcbiAgICB0aGlzLnNpbS5vZmYoJ3N0cnV0LWRpc3NvbHZlZCcsIHRoaXMub25TdHJ1dERpc3NvbHZlZCk7XG4gICAgdGhpcy5zaW0ub2ZmKCd3b3Jrb3V0LXB1bHNlJywgdGhpcy5vbldvcmtvdXRQdWxzZSk7XG4gICAgdGhpcy5zaW0ub2ZmKCdtZXRlb3ItaW50ZXJjZXB0ZWQnLCB0aGlzLm9uTWV0ZW9ySW50ZXJjZXB0ZWQpO1xuICAgIHRoaXMuc2ltLm9mZignY3ljbGUtY2hhbmdlZCcsIHRoaXMub25DeWNsZUNoYW5nZWQpO1xuICAgIHRoaXMuc2ltLm9mZignd2FybmluZycsIHRoaXMub25XYXJuaW5nKTtcbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlTGF5b3V0KHdpZHRoOiBudW1iZXIsIGhlaWdodDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgdyA9IE1hdGgubWF4KDMyMCwgd2lkdGgpO1xuICAgIGNvbnN0IGggPSBNYXRoLm1heCgyNDAsIGhlaWdodCk7XG5cbiAgICAvLyBDb3ZlciBiYWNrZ3JvdW5kIGNsZWFubHlcbiAgICBjb25zdCBjb3ZlclNjYWxlID0gTWF0aC5tYXgodyAvIDIwNDgsIGggLyAxMDI0KTtcbiAgICB0aGlzLmJnRWFydGguc2V0UG9zaXRpb24odyAqIDAuNSwgaCAqIDAuNSkuc2V0U2NhbGUoY292ZXJTY2FsZSk7XG4gICAgdGhpcy5iZ1NwYWNlLnNldFBvc2l0aW9uKHcgKiAwLjUsIGggKiAwLjUpLnNldFNjYWxlKGNvdmVyU2NhbGUpO1xuXG4gICAgLy8gU2FmZSBjZW50cmFsIHRyYWJlY3VsYXIgY2hhbWJlciBhdm9pZGluZyB0b3AgSFVEICYgYm90dG9tIGFjdGlvbiBkb2NrXG4gICAgY29uc3QgdG9wU2FmZSA9IE1hdGgubWF4KDc2LCBoICogMC4xNDUpO1xuICAgIGNvbnN0IGJvdHRvbVNhZmUgPSBNYXRoLm1heCg4MiwgaCAqIDAuMTY1KTtcbiAgICBjb25zdCBzaWRlUGFkID0gTWF0aC5tYXgoMjgsIHcgKiAwLjA2NSk7XG4gICAgY29uc3QgYXZhaWxXID0gdyAtIHNpZGVQYWQgKiAyO1xuICAgIGNvbnN0IGF2YWlsSCA9IE1hdGgubWF4KDE2MCwgaCAtIHRvcFNhZmUgLSBib3R0b21TYWZlKTtcblxuICAgIC8vIEtlZXAgYmFsYW5jZWQgY2hhbWJlciBhc3BlY3QgcmF0aW8gc28gdHJ1c3NlcyBuZXZlciBsb29rIHNxdWFzaGVkXG4gICAgY29uc3QgdGFyZ2V0VyA9IE1hdGgubWluKGF2YWlsVywgYXZhaWxIICogMi4xNSk7XG4gICAgY29uc3QgdGFyZ2V0SCA9IE1hdGgubWluKGF2YWlsSCwgdGFyZ2V0VyAqIDAuNjIpO1xuXG4gICAgdGhpcy5jaGFtYmVyID0ge1xuICAgICAgeDogKHcgLSB0YXJnZXRXKSAqIDAuNSxcbiAgICAgIHk6IHRvcFNhZmUgKyAoYXZhaWxIIC0gdGFyZ2V0SCkgKiAwLjUsXG4gICAgICB3OiB0YXJnZXRXLFxuICAgICAgaDogdGFyZ2V0SCxcbiAgICB9O1xuICB9XG5cbiAgcHJpdmF0ZSBub2RlUG9zKGlkOiBudW1iZXIpOiB7IHg6IG51bWJlcjsgeTogbnVtYmVyIH0ge1xuICAgIGNvbnN0IG4gPSB0aGlzLnNpbS5ub2Rlc1tpZF07XG4gICAgcmV0dXJuIHtcbiAgICAgIHg6IHRoaXMuY2hhbWJlci54ICsgbi5ueCAqIHRoaXMuY2hhbWJlci53LFxuICAgICAgeTogdGhpcy5jaGFtYmVyLnkgKyBuLm55ICogdGhpcy5jaGFtYmVyLmgsXG4gICAgfTtcbiAgfVxuXG4gIHByaXZhdGUgZmluZE5lYXJlc3ROb2RlKHg6IG51bWJlciwgeTogbnVtYmVyLCBtYXhEaXN0OiBudW1iZXIpOiBudW1iZXIgfCBudWxsIHtcbiAgICBsZXQgYmVzdElkOiBudW1iZXIgfCBudWxsID0gbnVsbDtcbiAgICBsZXQgYmVzdEQyID0gbWF4RGlzdCAqIG1heERpc3Q7XG4gICAgZm9yIChjb25zdCBuIG9mIHRoaXMuc2ltLm5vZGVzKSB7XG4gICAgICBjb25zdCBwID0gdGhpcy5ub2RlUG9zKG4uaWQpO1xuICAgICAgY29uc3QgZHggPSBwLnggLSB4O1xuICAgICAgY29uc3QgZHkgPSBwLnkgLSB5O1xuICAgICAgY29uc3QgZDIgPSBkeCAqIGR4ICsgZHkgKiBkeTtcbiAgICAgIGlmIChkMiA8IGJlc3REMikge1xuICAgICAgICBiZXN0RDIgPSBkMjtcbiAgICAgICAgYmVzdElkID0gbi5pZDtcbiAgICAgIH1cbiAgICB9XG4gICAgcmV0dXJuIGJlc3RJZDtcbiAgfVxuXG4gIHByaXZhdGUgZmluZE5lYXJlc3RFZGdlKFxuICAgIHg6IG51bWJlcixcbiAgICB5OiBudW1iZXIsXG4gICAgbWF4RGlzdDogbnVtYmVyLFxuICAgIGV4aXN0aW5nT25seTogYm9vbGVhblxuICApOiBbbnVtYmVyLCBudW1iZXJdIHwgbnVsbCB7XG4gICAgbGV0IGJlc3RFZGdlOiBbbnVtYmVyLCBudW1iZXJdIHwgbnVsbCA9IG51bGw7XG4gICAgbGV0IGJlc3REaXN0ID0gbWF4RGlzdDtcblxuICAgIGZvciAoY29uc3QgW2EsIGJdIG9mIHRoaXMuc2ltLnZhbGlkRWRnZXMpIHtcbiAgICAgIGNvbnN0IGsgPSBlZGdlS2V5KGEsIGIpO1xuICAgICAgaWYgKGV4aXN0aW5nT25seSAmJiAhdGhpcy5zaW0uc3RydXRzLmhhcyhrKSkgY29udGludWU7XG4gICAgICBjb25zdCBwQSA9IHRoaXMubm9kZVBvcyhhKTtcbiAgICAgIGNvbnN0IHBCID0gdGhpcy5ub2RlUG9zKGIpO1xuICAgICAgY29uc3QgZCA9IHBvaW50VG9TZWdtZW50RGlzdCh4LCB5LCBwQS54LCBwQS55LCBwQi54LCBwQi55KTtcbiAgICAgIGlmIChkIDwgYmVzdERpc3QpIHtcbiAgICAgICAgYmVzdERpc3QgPSBkO1xuICAgICAgICBiZXN0RWRnZSA9IFthLCBiXTtcbiAgICAgIH1cbiAgICB9XG4gICAgcmV0dXJuIGJlc3RFZGdlO1xuICB9XG5cbiAgcHJpdmF0ZSB0cnlJbnRlcmNlcHRNZXRlb3JBdCh4OiBudW1iZXIsIHk6IG51bWJlcik6IGJvb2xlYW4ge1xuICAgIGNvbnN0IGhpdFJhZGl1cyA9IE1hdGgubWF4KDM4LCBNYXRoLm1pbih0aGlzLmNoYW1iZXIudywgdGhpcy5jaGFtYmVyLmgpICogMC4xMSk7XG4gICAgZm9yIChjb25zdCBtIG9mIHRoaXMuc2ltLm1ldGVvcml0ZXMpIHtcbiAgICAgIGNvbnN0IG14ID0gdGhpcy5jaGFtYmVyLnggKyBtLm54ICogdGhpcy5jaGFtYmVyLnc7XG4gICAgICBjb25zdCBteSA9IHRoaXMuY2hhbWJlci55ICsgbS5ueSAqIHRoaXMuY2hhbWJlci5oO1xuICAgICAgY29uc3QgZCA9IE1hdGguaHlwb3QobXggLSB4LCBteSAtIHkpO1xuICAgICAgaWYgKGQgPD0gaGl0UmFkaXVzKSB7XG4gICAgICAgIHJldHVybiB0aGlzLnNpbS5pbnRlcmNlcHRNZXRlb3JpdGUobS5pZCk7XG4gICAgICB9XG4gICAgfVxuICAgIHJldHVybiBmYWxzZTtcbiAgfVxuXG4gIHByaXZhdGUgYmluZElucHV0KCk6IHZvaWQge1xuICAgIHRoaXMuaW5wdXQub24oJ3BvaW50ZXJkb3duJywgKHB0cjogUGhhc2VyLklucHV0LlBvaW50ZXIpID0+IHtcbiAgICAgIHZvaWQgdGhpcy5hdWRpby5pbml0QW5kVW5sb2NrKCk7XG4gICAgICBpZiAodGhpcy5zaW0uc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcblxuICAgICAgLy8gUHJpb3JpdHkgMTogSW50ZXJjZXB0IGRyaWZ0aW5nIG9yYml0YWwgbWljcm9tZXRlb3JpdGVcbiAgICAgIGlmICh0aGlzLnRyeUludGVyY2VwdE1ldGVvckF0KHB0ci54LCBwdHIueSkpIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuXG4gICAgICB0aGlzLmRyYWdDdXJyZW50WCA9IHB0ci54O1xuICAgICAgdGhpcy5kcmFnQ3VycmVudFkgPSBwdHIueTtcblxuICAgICAgaWYgKHRoaXMuc2ltLnRvb2wgPT09ICdvc3Rlb2NsYXN0Jykge1xuICAgICAgICB0aGlzLnN3ZWVwQWN0aXZlID0gdHJ1ZTtcbiAgICAgICAgdGhpcy5zd2VlcFRyYWlsID0gW3sgeDogcHRyLngsIHk6IHB0ci55IH1dO1xuICAgICAgICBjb25zdCBlZGdlID0gdGhpcy5maW5kTmVhcmVzdEVkZ2UocHRyLngsIHB0ci55LCAyNiwgdHJ1ZSk7XG4gICAgICAgIGlmIChlZGdlKSB7XG4gICAgICAgICAgdGhpcy5zaW0uZGlzc29sdmVTdHJ1dChlZGdlWzBdLCBlZGdlWzFdKTtcbiAgICAgICAgfVxuICAgICAgICByZXR1cm47XG4gICAgICB9XG5cbiAgICAgIC8vIE9zdGVvYmxhc3QgbW9kZTogY2hlY2sgaWYgY2xpY2tpbmcgYSBub2RlIHRvIHN0YXJ0IGRyYWctYnVpbGRcbiAgICAgIGNvbnN0IG5vZGVJZCA9IHRoaXMuZmluZE5lYXJlc3ROb2RlKHB0ci54LCBwdHIueSwgMzApO1xuICAgICAgaWYgKG5vZGVJZCAhPT0gbnVsbCkge1xuICAgICAgICB0aGlzLmRyYWdTdGFydE5vZGUgPSBub2RlSWQ7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cblxuICAgICAgLy8gT3Igc2luZ2xlLWNsaWNrIGRpcmVjdGx5IG9uIGEgZ2xvd2luZyBmb3JjZSB2ZWN0b3IgLyBleGlzdGluZyBzdHJ1dCB0byBxdWljay1idWlsZC9yZWluZm9yY2VcbiAgICAgIGNvbnN0IGVkZ2UgPSB0aGlzLmZpbmROZWFyZXN0RWRnZShwdHIueCwgcHRyLnksIDI0LCBmYWxzZSk7XG4gICAgICBpZiAoZWRnZSkge1xuICAgICAgICB0aGlzLnNpbS5idWlsZE9yUmVpbmZvcmNlU3RydXQoZWRnZVswXSwgZWRnZVsxXSk7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICB0aGlzLmlucHV0Lm9uKCdwb2ludGVybW92ZScsIChwdHI6IFBoYXNlci5JbnB1dC5Qb2ludGVyKSA9PiB7XG4gICAgICB0aGlzLmRyYWdDdXJyZW50WCA9IHB0ci54O1xuICAgICAgdGhpcy5kcmFnQ3VycmVudFkgPSBwdHIueTtcblxuICAgICAgaWYgKHRoaXMuc2ltLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG5cbiAgICAgIGlmICh0aGlzLnN3ZWVwQWN0aXZlICYmIHB0ci5pc0Rvd24gJiYgdGhpcy5zaW0udG9vbCA9PT0gJ29zdGVvY2xhc3QnKSB7XG4gICAgICAgIHRoaXMuc3dlZXBUcmFpbC5wdXNoKHsgeDogcHRyLngsIHk6IHB0ci55IH0pO1xuICAgICAgICBpZiAodGhpcy5zd2VlcFRyYWlsLmxlbmd0aCA+IDE0KSB0aGlzLnN3ZWVwVHJhaWwuc2hpZnQoKTtcbiAgICAgICAgY29uc3QgZWRnZSA9IHRoaXMuZmluZE5lYXJlc3RFZGdlKHB0ci54LCBwdHIueSwgMjQsIHRydWUpO1xuICAgICAgICBpZiAoZWRnZSkge1xuICAgICAgICAgIHRoaXMuc2ltLmRpc3NvbHZlU3RydXQoZWRnZVswXSwgZWRnZVsxXSk7XG4gICAgICAgIH1cbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuXG4gICAgICB0aGlzLmhvdmVyZWROb2RlID0gdGhpcy5maW5kTmVhcmVzdE5vZGUocHRyLngsIHB0ci55LCAyOCk7XG4gICAgICB0aGlzLmhvdmVyZWRFZGdlID1cbiAgICAgICAgdGhpcy5ob3ZlcmVkTm9kZSA9PT0gbnVsbFxuICAgICAgICAgID8gdGhpcy5maW5kTmVhcmVzdEVkZ2UocHRyLngsIHB0ci55LCAyMiwgdGhpcy5zaW0udG9vbCA9PT0gJ29zdGVvY2xhc3QnKVxuICAgICAgICAgIDogbnVsbDtcbiAgICB9KTtcblxuICAgIHRoaXMuaW5wdXQub24oJ3BvaW50ZXJ1cCcsIChwdHI6IFBoYXNlci5JbnB1dC5Qb2ludGVyKSA9PiB7XG4gICAgICBpZiAodGhpcy5zd2VlcEFjdGl2ZSkge1xuICAgICAgICB0aGlzLnN3ZWVwQWN0aXZlID0gZmFsc2U7XG4gICAgICAgIHRoaXMuc3dlZXBUcmFpbCA9IFtdO1xuICAgICAgfVxuXG4gICAgICBpZiAodGhpcy5kcmFnU3RhcnROb2RlICE9PSBudWxsICYmIHRoaXMuc2ltLnNjcmVlbiA9PT0gJ3BsYXlpbmcnKSB7XG4gICAgICAgIGNvbnN0IGVuZE5vZGUgPSB0aGlzLmZpbmROZWFyZXN0Tm9kZShwdHIueCwgcHRyLnksIDM0KTtcbiAgICAgICAgaWYgKGVuZE5vZGUgIT09IG51bGwgJiYgZW5kTm9kZSAhPT0gdGhpcy5kcmFnU3RhcnROb2RlKSB7XG4gICAgICAgICAgdGhpcy5zaW0uYnVpbGRPclJlaW5mb3JjZVN0cnV0KHRoaXMuZHJhZ1N0YXJ0Tm9kZSwgZW5kTm9kZSk7XG4gICAgICAgIH1cbiAgICAgICAgdGhpcy5kcmFnU3RhcnROb2RlID0gbnVsbDtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgZW1pdFNwYXJrcyh4OiBudW1iZXIsIHk6IG51bWJlciwgY29sb3I6IG51bWJlciwgY291bnQ6IG51bWJlcik6IHZvaWQge1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgY291bnQ7IGkrKykge1xuICAgICAgY29uc3QgYW5nID0gKE1hdGguUEkgKiAyICogaSkgLyBjb3VudCArIE1hdGgucmFuZG9tKCkgKiAwLjQ7XG4gICAgICBjb25zdCBzcGQgPSAzNSArIE1hdGgucmFuZG9tKCkgKiA5NTtcbiAgICAgIHRoaXMuc3BhcmtzLnB1c2goe1xuICAgICAgICB4LFxuICAgICAgICB5LFxuICAgICAgICB2eDogTWF0aC5jb3MoYW5nKSAqIHNwZCxcbiAgICAgICAgdnk6IE1hdGguc2luKGFuZykgKiBzcGQsXG4gICAgICAgIGxpZmU6IDAsXG4gICAgICAgIG1heExpZmU6IDAuMzUgKyBNYXRoLnJhbmRvbSgpICogMC4yNSxcbiAgICAgICAgY29sb3IsXG4gICAgICAgIHNpemU6IDIgKyBNYXRoLnJhbmRvbSgpICogMi41LFxuICAgICAgfSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBzcGF3bkNhbGxvdXQoeDogbnVtYmVyLCB5OiBudW1iZXIsIGxhYmVsOiBzdHJpbmcsIGNvbG9ySGV4OiBzdHJpbmcpOiB2b2lkIHtcbiAgICBjb25zdCB0eHQgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoeCwgeSwgbGFiZWwsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ0NoYWtyYVBldGNoLCBzYW5zLXNlcmlmJyxcbiAgICAgICAgZm9udFNpemU6ICcxNHB4JyxcbiAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICAgIGNvbG9yOiBjb2xvckhleCxcbiAgICAgICAgc3Ryb2tlOiAnIzA3MjIyQicsXG4gICAgICAgIHN0cm9rZVRoaWNrbmVzczogNCxcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAuNSwgMC41KVxuICAgICAgLnNldERlcHRoKDEyKTtcblxuICAgIHRoaXMudHdlZW5zLmFkZCh7XG4gICAgICB0YXJnZXRzOiB0eHQsXG4gICAgICB5OiB5IC0gMzQsXG4gICAgICBhbHBoYTogMCxcbiAgICAgIGR1cmF0aW9uOiA4NTAsXG4gICAgICBlYXNlOiAnQ3ViaWMuZWFzZU91dCcsXG4gICAgICBvbkNvbXBsZXRlOiAoKSA9PiB0eHQuZGVzdHJveSgpLFxuICAgIH0pO1xuICB9XG5cbiAgb3ZlcnJpZGUgdXBkYXRlKF90aW1lOiBudW1iZXIsIGRlbHRhTXM6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGR0ID0gTWF0aC5taW4oZGVsdGFNcyAvIDEwMDAsIDAuMDUpO1xuICAgIHRoaXMuc2ltLnN0ZXAoZHQpO1xuXG4gICAgLy8gU21vb3RoIEVhcnRoIDwtPiBTcGFjZSBiYWNrZHJvcCBjcm9zc2ZhZGVcbiAgICBjb25zdCB0YXJnZXRTcGFjZSA9IHRoaXMuc2ltLmN1cnJlbnRDeWNsZS5lbnZpcm9ubWVudCA9PT0gJ3NwYWNlJyA/IDEgOiAwO1xuICAgIHRoaXMuc3BhY2VCbGVuZCArPSAodGFyZ2V0U3BhY2UgLSB0aGlzLnNwYWNlQmxlbmQpICogTWF0aC5taW4oMSwgZHQgKiAzLjIpO1xuICAgIHRoaXMuYmdTcGFjZS5zZXRBbHBoYSh0aGlzLnNwYWNlQmxlbmQpO1xuXG4gICAgdGhpcy51cGRhdGVXb3JrZXJzQW5kVmZ4KGR0KTtcbiAgICB0aGlzLnN5bmNNZXRlb3JTcHJpdGVzKGR0KTtcbiAgICB0aGlzLnJlbmRlckxhdHRpY2UoKTtcbiAgICB0aGlzLnJlbmRlckZvcmNlVmVjdG9ycygpO1xuICAgIHRoaXMucmVuZGVyU3RydXRzKCk7XG4gICAgdGhpcy5yZW5kZXJOb2RlcygpO1xuICAgIHRoaXMucmVuZGVyT3ZlcmxheSgpO1xuXG4gICAgdGhpcy5vbkh1ZEZyYW1lPy4oKTtcbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlV29ya2Vyc0FuZFZmeChkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgZm9yIChsZXQgaSA9IHRoaXMud29ya2Vycy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3QgdyA9IHRoaXMud29ya2Vyc1tpXTtcbiAgICAgIHcudCArPSBkdCAvIHcuZHVyYXRpb247XG4gICAgICBpZiAody50ID49IDEpIHtcbiAgICAgICAgdy5zcHJpdGUuZGVzdHJveSgpO1xuICAgICAgICB0aGlzLndvcmtlcnMuc3BsaWNlKGksIDEpO1xuICAgICAgICBjb250aW51ZTtcbiAgICAgIH1cbiAgICAgIGNvbnN0IGVhc2UgPSAxIC0gTWF0aC5wb3coMSAtIHcudCwgMik7XG4gICAgICB3LnNwcml0ZS5zZXRQb3NpdGlvbihcbiAgICAgICAgUGhhc2VyLk1hdGguTGluZWFyKHcuYXgsIHcuYngsIGVhc2UpLFxuICAgICAgICBQaGFzZXIuTWF0aC5MaW5lYXIody5heSwgdy5ieSwgZWFzZSlcbiAgICAgICk7XG4gICAgICB3LnNwcml0ZS5zZXRBbHBoYSh3LnQgPiAwLjcyID8gKDEgLSB3LnQpIC8gMC4yOCA6IDEpO1xuICAgICAgdy5zcHJpdGUuc2V0Um90YXRpb24ody50ICogTWF0aC5QSSAqIDEuNCk7XG4gICAgfVxuXG4gICAgZm9yIChsZXQgaSA9IHRoaXMuc3BhcmtzLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCBzID0gdGhpcy5zcGFya3NbaV07XG4gICAgICBzLmxpZmUgKz0gZHQ7XG4gICAgICBpZiAocy5saWZlID49IHMubWF4TGlmZSkge1xuICAgICAgICB0aGlzLnNwYXJrcy5zcGxpY2UoaSwgMSk7XG4gICAgICAgIGNvbnRpbnVlO1xuICAgICAgfVxuICAgICAgcy54ICs9IHMudnggKiBkdDtcbiAgICAgIHMueSArPSBzLnZ5ICogZHQ7XG4gICAgICBzLnZ4ICo9IDAuOTQ7XG4gICAgICBzLnZ5ICo9IDAuOTQ7XG4gICAgfVxuXG4gICAgZm9yIChsZXQgaSA9IHRoaXMucmluZ3MubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IHIgPSB0aGlzLnJpbmdzW2ldO1xuICAgICAgci5saWZlICs9IGR0O1xuICAgICAgaWYgKHIubGlmZSA+PSByLm1heExpZmUpIHtcbiAgICAgICAgdGhpcy5yaW5ncy5zcGxpY2UoaSwgMSk7XG4gICAgICAgIGNvbnRpbnVlO1xuICAgICAgfVxuICAgICAgY29uc3QgcCA9IHIubGlmZSAvIHIubWF4TGlmZTtcbiAgICAgIHIucmFkaXVzID0gUGhhc2VyLk1hdGguTGluZWFyKDI0LCByLm1heFJhZGl1cywgMSAtIE1hdGgucG93KDEgLSBwLCAyKSk7XG4gICAgfVxuXG4gICAgZm9yIChsZXQgaSA9IHRoaXMuYmVhbXMubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IGIgPSB0aGlzLmJlYW1zW2ldO1xuICAgICAgYi5saWZlICs9IGR0O1xuICAgICAgaWYgKGIubGlmZSA+PSBiLm1heExpZmUpIHtcbiAgICAgICAgdGhpcy5iZWFtcy5zcGxpY2UoaSwgMSk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBzeW5jTWV0ZW9yU3ByaXRlcyhkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgYWxpdmVJZHMgPSBuZXcgU2V0PG51bWJlcj4oKTtcbiAgICBjb25zdCBiYXNlU2NhbGUgPSBNYXRoLm1heCgwLjE4LCBNYXRoLm1pbigwLjI4LCB0aGlzLmNoYW1iZXIuaCAvIDE0NTApKTtcblxuICAgIGZvciAoY29uc3QgbSBvZiB0aGlzLnNpbS5tZXRlb3JpdGVzKSB7XG4gICAgICBhbGl2ZUlkcy5hZGQobS5pZCk7XG4gICAgICBjb25zdCB4ID0gdGhpcy5jaGFtYmVyLnggKyBtLm54ICogdGhpcy5jaGFtYmVyLnc7XG4gICAgICBjb25zdCB5ID0gdGhpcy5jaGFtYmVyLnkgKyBtLm55ICogdGhpcy5jaGFtYmVyLmg7XG4gICAgICBsZXQgc3ByID0gdGhpcy5tZXRlb3JTcHJpdGVzLmdldChtLmlkKTtcbiAgICAgIGlmICghc3ByKSB7XG4gICAgICAgIHNwciA9IHRoaXMuYWRkLmltYWdlKHgsIHksICdtaWNyb21ldGVvcml0ZScpLnNldERlcHRoKDgpLnNldFNjYWxlKGJhc2VTY2FsZSk7XG4gICAgICAgIHRoaXMubWV0ZW9yU3ByaXRlcy5zZXQobS5pZCwgc3ByKTtcbiAgICAgIH1cbiAgICAgIHNwci5zZXRQb3NpdGlvbih4LCB5KTtcbiAgICAgIHNwci5zZXRTY2FsZShiYXNlU2NhbGUgKiAoMSArIDAuMDYgKiBNYXRoLnNpbih0aGlzLnNpbS5lbGFwc2VkVG90YWwgKiA1ICsgbS5pZCkpKTtcbiAgICAgIHNwci5yb3RhdGlvbiArPSBtLnJvdFNwZWVkICogZHQ7XG4gICAgfVxuXG4gICAgZm9yIChjb25zdCBbaWQsIHNwcl0gb2YgdGhpcy5tZXRlb3JTcHJpdGVzLmVudHJpZXMoKSkge1xuICAgICAgaWYgKCFhbGl2ZUlkcy5oYXMoaWQpKSB7XG4gICAgICAgIHNwci5kZXN0cm95KCk7XG4gICAgICAgIHRoaXMubWV0ZW9yU3ByaXRlcy5kZWxldGUoaWQpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyTGF0dGljZSgpOiB2b2lkIHtcbiAgICBjb25zdCBnID0gdGhpcy5nTGF0dGljZTtcbiAgICBnLmNsZWFyKCk7XG5cbiAgICAvLyBTdWJ0bGUgc3RydWN0dXJhbCBibHVlcHJpbnQgZ3VpZGVsaW5lcyBmb3IgYWxsIHZhbGlkIG5vZGUgcGFpcnNcbiAgICBnLmxpbmVTdHlsZSgxLCBQQUxFVFRFLmN5YW4sIDAuMTEpO1xuICAgIGZvciAoY29uc3QgW2EsIGJdIG9mIHRoaXMuc2ltLnZhbGlkRWRnZXMpIHtcbiAgICAgIGNvbnN0IHBBID0gdGhpcy5ub2RlUG9zKGEpO1xuICAgICAgY29uc3QgcEIgPSB0aGlzLm5vZGVQb3MoYik7XG4gICAgICBnLmxpbmVCZXR3ZWVuKHBBLngsIHBBLnksIHBCLngsIHBCLnkpO1xuICAgIH1cblxuICAgIC8vIENvcnRpY2FsIGFuY2hvciBhcmNzIGFsb25nIHRvcCBhbmQgYm90dG9tIHJvd3NcbiAgICBnLmxpbmVTdHlsZSgyLjUsIFBBTEVUVEUuaXZvcnlXYXJtLCAwLjMyKTtcbiAgICBmb3IgKGxldCBjID0gMDsgYyA8IDQ7IGMrKykge1xuICAgICAgY29uc3QgdDEgPSB0aGlzLm5vZGVQb3MoYyk7XG4gICAgICBjb25zdCB0MiA9IHRoaXMubm9kZVBvcyhjICsgMSk7XG4gICAgICBnLmxpbmVCZXR3ZWVuKHQxLngsIHQxLnksIHQyLngsIHQyLnkpO1xuXG4gICAgICBjb25zdCBiMSA9IHRoaXMubm9kZVBvcygxNSArIGMpO1xuICAgICAgY29uc3QgYjIgPSB0aGlzLm5vZGVQb3MoMTYgKyBjKTtcbiAgICAgIGcubGluZUJldHdlZW4oYjEueCwgYjEueSwgYjIueCwgYjIueSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJGb3JjZVZlY3RvcnMoKTogdm9pZCB7XG4gICAgY29uc3QgZyA9IHRoaXMuZ1ZlY3RvcnM7XG4gICAgZy5jbGVhcigpO1xuICAgIGNvbnN0IHQgPSB0aGlzLnNpbS5lbGFwc2VkVG90YWw7XG5cbiAgICBmb3IgKGNvbnN0IHNlZyBvZiB0aGlzLnNpbS5hY3RpdmVTZWdtZW50cy52YWx1ZXMoKSkge1xuICAgICAgY29uc3QgcEEgPSB0aGlzLm5vZGVQb3Moc2VnLmEpO1xuICAgICAgY29uc3QgcEIgPSB0aGlzLm5vZGVQb3Moc2VnLmIpO1xuICAgICAgY29uc3QgdW5zdXBwb3J0ZWQgPSBzZWcuc3VwcG9ydFJhdGlvIDwgMC4zNTtcbiAgICAgIGNvbnN0IHN0cmVzc2VkID0gc2VnLnN1cHBvcnRSYXRpbyA+PSAwLjM1ICYmIHNlZy5zdXBwb3J0UmF0aW8gPCAwLjc1O1xuXG4gICAgICBjb25zdCBwdWxzZSA9IDAuNTUgKyAwLjQ1ICogTWF0aC5zaW4odCAqICh1bnN1cHBvcnRlZCA/IDcuNSA6IDMuNikpO1xuICAgICAgY29uc3QgY29sb3IgPSB1bnN1cHBvcnRlZFxuICAgICAgICA/IFBBTEVUVEUucmVkXG4gICAgICAgIDogc3RyZXNzZWRcbiAgICAgICAgICA/IFBBTEVUVEUuYW1iZXJcbiAgICAgICAgICA6IFBBTEVUVEUuY3lhbjtcblxuICAgICAgLy8gT3V0ZXIgbHVtaW5vdXMgYXVyYVxuICAgICAgZy5saW5lU3R5bGUodW5zdXBwb3J0ZWQgPyAxOCA6IDEzLCBjb2xvciwgKHVuc3VwcG9ydGVkID8gMC4yOCA6IDAuMTgpICogcHVsc2UpO1xuICAgICAgZy5saW5lQmV0d2VlbihwQS54LCBwQS55LCBwQi54LCBwQi55KTtcblxuICAgICAgLy8gQ29yZSBnbG93aW5nIHZlY3RvciBzdHJlYW1cbiAgICAgIGcubGluZVN0eWxlKHVuc3VwcG9ydGVkID8gNCA6IDMsIGNvbG9yLCB1bnN1cHBvcnRlZCA/IDAuOTIgOiAwLjY4KTtcbiAgICAgIGcubGluZUJldHdlZW4ocEEueCwgcEEueSwgcEIueCwgcEIueSk7XG5cbiAgICAgIC8vIEFuaW1hdGVkIGZsb3dpbmcgZm9yY2UtdmVjdG9yIGNoZXZyb25zIGFsb25nIHRoZSBzZWdtZW50XG4gICAgICBjb25zdCBkeCA9IHBCLnggLSBwQS54O1xuICAgICAgY29uc3QgZHkgPSBwQi55IC0gcEEueTtcbiAgICAgIGNvbnN0IGxlbiA9IE1hdGguaHlwb3QoZHgsIGR5KTtcbiAgICAgIGlmIChsZW4gPiAxKSB7XG4gICAgICAgIGNvbnN0IHV4ID0gZHggLyBsZW47XG4gICAgICAgIGNvbnN0IHV5ID0gZHkgLyBsZW47XG4gICAgICAgIGNvbnN0IHB4ID0gLXV5O1xuICAgICAgICBjb25zdCBweSA9IHV4O1xuXG4gICAgICAgIGZvciAobGV0IGsgPSAwOyBrIDwgMjsgaysrKSB7XG4gICAgICAgICAgY29uc3QgZnJhYyA9ICgodCAqIDAuNjUgKyBrICogMC41KSAlIDEpO1xuICAgICAgICAgIGNvbnN0IGN4ID0gcEEueCArIGR4ICogZnJhYztcbiAgICAgICAgICBjb25zdCBjeSA9IHBBLnkgKyBkeSAqIGZyYWM7XG4gICAgICAgICAgY29uc3Qgc3ogPSB1bnN1cHBvcnRlZCA/IDcgOiA1LjU7XG4gICAgICAgICAgZy5saW5lU3R5bGUoMiwgY29sb3IsIDAuOSk7XG4gICAgICAgICAgZy5iZWdpblBhdGgoKTtcbiAgICAgICAgICBnLm1vdmVUbyhjeCAtIHV4ICogc3ogKyBweCAqIHN6ICogMC42NSwgY3kgLSB1eSAqIHN6ICsgcHkgKiBzeiAqIDAuNjUpO1xuICAgICAgICAgIGcubGluZVRvKGN4ICsgdXggKiAyLCBjeSArIHV5ICogMik7XG4gICAgICAgICAgZy5saW5lVG8oY3ggLSB1eCAqIHN6IC0gcHggKiBzeiAqIDAuNjUsIGN5IC0gdXkgKiBzeiAtIHB5ICogc3ogKiAwLjY1KTtcbiAgICAgICAgICBnLnN0cm9rZVBhdGgoKTtcbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICAvLyBQdWxzaW5nIHRhcmdldCByaW5nIGF0IG1pZHBvaW50IG9mIHVuc3VwcG9ydGVkIGdhcHMgc28gcGxheWVycyBzcG90IHRoZW0gaW1tZWRpYXRlbHlcbiAgICAgIGlmICh1bnN1cHBvcnRlZCAmJiB0aGlzLnNpbS5zY3JlZW4gPT09ICdwbGF5aW5nJykge1xuICAgICAgICBjb25zdCBteCA9IChwQS54ICsgcEIueCkgKiAwLjU7XG4gICAgICAgIGNvbnN0IG15ID0gKHBBLnkgKyBwQi55KSAqIDAuNTtcbiAgICAgICAgZy5saW5lU3R5bGUoMiwgUEFMRVRURS5hbWJlciwgMC40NSArIDAuNDUgKiBwdWxzZSk7XG4gICAgICAgIGcuc3Ryb2tlQ2lyY2xlKG14LCBteSwgOSArIHB1bHNlICogNSk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJTdHJ1dHMoKTogdm9pZCB7XG4gICAgY29uc3QgZyA9IHRoaXMuZ1N0cnV0cztcbiAgICBnLmNsZWFyKCk7XG5cbiAgICBmb3IgKGNvbnN0IHN0cnV0IG9mIHRoaXMuc2ltLnN0cnV0cy52YWx1ZXMoKSkge1xuICAgICAgY29uc3QgcEEgPSB0aGlzLm5vZGVQb3Moc3RydXQuYSk7XG4gICAgICBjb25zdCBwQiA9IHRoaXMubm9kZVBvcyhzdHJ1dC5iKTtcbiAgICAgIGNvbnN0IGJhc2VXaWR0aCA9IDUuNSArIChzdHJ1dC5sZXZlbCAtIDEpICogMy4yO1xuICAgICAgY29uc3QgaW50ZWdyaXR5U2NhbGUgPSAwLjU1ICsgKHN0cnV0LmludGVncml0eSAvIDEwMCkgKiAwLjQ1O1xuICAgICAgY29uc3QgdyA9IGJhc2VXaWR0aCAqIGludGVncml0eVNjYWxlO1xuXG4gICAgICBjb25zdCBpc1dlYWsgPSBzdHJ1dC5pbnRlZ3JpdHkgPCA0NTtcbiAgICAgIGNvbnN0IGlzSWRsZSA9ICFzdHJ1dC5hbGlnbmVkO1xuXG4gICAgICAvLyBTdWJ0bGUgZGFyayB0ZWFsIGRyb3Atb3V0bGluZSBmb3IgY3Jpc3AgYmlvbWVjaGFuaWNhbCBkZXB0aFxuICAgICAgZy5saW5lU3R5bGUodyArIDQsIDB4MDUxYzI0LCAwLjY4KTtcbiAgICAgIGcubGluZUJldHdlZW4ocEEueCwgcEEueSwgcEIueCwgcEIueSk7XG5cbiAgICAgIC8vIE1haW4gd2FybS1pdm9yeSB0cmFiZWN1bGFyIGJvbmUgYmVhbVxuICAgICAgY29uc3QgYm9keUNvbG9yID0gaXNXZWFrXG4gICAgICAgID8gUEFMRVRURS5hbWJlclxuICAgICAgICA6IGlzSWRsZVxuICAgICAgICAgID8gUEFMRVRURS5pdm9yeU11dGVkXG4gICAgICAgICAgOiBzdHJ1dC5mbGFzaFRpbWVyID4gMFxuICAgICAgICAgICAgPyAweGZmZmZmZlxuICAgICAgICAgICAgOiBQQUxFVFRFLml2b3J5O1xuICAgICAgZy5saW5lU3R5bGUodywgYm9keUNvbG9yLCBpc0lkbGUgPyAwLjY2IDogMC45Nik7XG4gICAgICBnLmxpbmVCZXR3ZWVuKHBBLngsIHBBLnksIHBCLngsIHBCLnkpO1xuXG4gICAgICAvLyBJbm5lciBsdW1pbm91cyBtaW5lcmFsaXphdGlvbiB2ZWluIG9uIGFsaWduZWQgc3RydXRzXG4gICAgICBpZiAoc3RydXQuYWxpZ25lZCkge1xuICAgICAgICBnLmxpbmVTdHlsZShNYXRoLm1heCgxLjUsIHcgKiAwLjMpLCBQQUxFVFRFLmN5YW4sIDAuNzgpO1xuICAgICAgICBnLmxpbmVCZXR3ZWVuKHBBLngsIHBBLnksIHBCLngsIHBCLnkpO1xuICAgICAgfVxuXG4gICAgICAvLyBMZXZlbCAyICYgMyB0cmFiZWN1bGFyIGNyb3NzLWJhbmRzIGF0IG1pZHBvaW50XG4gICAgICBpZiAoc3RydXQubGV2ZWwgPj0gMikge1xuICAgICAgICBjb25zdCBteCA9IChwQS54ICsgcEIueCkgKiAwLjU7XG4gICAgICAgIGNvbnN0IG15ID0gKHBBLnkgKyBwQi55KSAqIDAuNTtcbiAgICAgICAgY29uc3QgZHggPSBwQi54IC0gcEEueDtcbiAgICAgICAgY29uc3QgZHkgPSBwQi55IC0gcEEueTtcbiAgICAgICAgY29uc3QgbGVuID0gTWF0aC5tYXgoMSwgTWF0aC5oeXBvdChkeCwgZHkpKTtcbiAgICAgICAgY29uc3QgcHggPSAoLWR5IC8gbGVuKSAqICh3ICogMC42NSk7XG4gICAgICAgIGNvbnN0IHB5ID0gKGR4IC8gbGVuKSAqICh3ICogMC42NSk7XG4gICAgICAgIGcubGluZVN0eWxlKDIsIHN0cnV0LmFsaWduZWQgPyBQQUxFVFRFLmN5YW4gOiBQQUxFVFRFLml2b3J5V2FybSwgMC44NSk7XG4gICAgICAgIGcubGluZUJldHdlZW4obXggLSBweCwgbXkgLSBweSwgbXggKyBweCwgbXkgKyBweSk7XG4gICAgICAgIGlmIChzdHJ1dC5sZXZlbCA9PT0gMykge1xuICAgICAgICAgIGNvbnN0IHV4ID0gKGR4IC8gbGVuKSAqIDg7XG4gICAgICAgICAgY29uc3QgdXkgPSAoZHkgLyBsZW4pICogODtcbiAgICAgICAgICBnLmxpbmVCZXR3ZWVuKG14ICsgdXggLSBweCwgbXkgKyB1eSAtIHB5LCBteCArIHV4ICsgcHgsIG15ICsgdXkgKyBweSk7XG4gICAgICAgICAgZy5saW5lQmV0d2VlbihteCAtIHV4IC0gcHgsIG15IC0gdXkgLSBweSwgbXggLSB1eCArIHB4LCBteSAtIHV5ICsgcHkpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJOb2RlcygpOiB2b2lkIHtcbiAgICBjb25zdCBnID0gdGhpcy5nTm9kZXM7XG4gICAgZy5jbGVhcigpO1xuXG4gICAgZm9yIChjb25zdCBuIG9mIHRoaXMuc2ltLm5vZGVzKSB7XG4gICAgICBjb25zdCBwID0gdGhpcy5ub2RlUG9zKG4uaWQpO1xuICAgICAgY29uc3QgaXNTdGFydCA9IHRoaXMuZHJhZ1N0YXJ0Tm9kZSA9PT0gbi5pZDtcbiAgICAgIGNvbnN0IGlzSG92ZXIgPSB0aGlzLmhvdmVyZWROb2RlID09PSBuLmlkO1xuICAgICAgY29uc3QgaXNWYWxpZFRhcmdldCA9XG4gICAgICAgIHRoaXMuZHJhZ1N0YXJ0Tm9kZSAhPT0gbnVsbCAmJiB0aGlzLnNpbS5pc1ZhbGlkRWRnZSh0aGlzLmRyYWdTdGFydE5vZGUsIG4uaWQpO1xuXG4gICAgICBjb25zdCByYWRpdXMgPSBuLmNvcnRpY2FsID8gOC41IDogNztcblxuICAgICAgLy8gSGlnaGxpZ2h0IHZhbGlkIGRyYWcgdGFyZ2V0c1xuICAgICAgaWYgKGlzVmFsaWRUYXJnZXQpIHtcbiAgICAgICAgY29uc3QgYWxpZ25lZCA9IHRoaXMuc2ltLmFjdGl2ZVNlZ21lbnRzLmhhcyhlZGdlS2V5KHRoaXMuZHJhZ1N0YXJ0Tm9kZSEsIG4uaWQpKTtcbiAgICAgICAgZy5saW5lU3R5bGUoMi41LCBhbGlnbmVkID8gUEFMRVRURS5jeWFuIDogUEFMRVRURS5pdm9yeVdhcm0sIDAuODUpO1xuICAgICAgICBnLnN0cm9rZUNpcmNsZShwLngsIHAueSwgcmFkaXVzICsgNik7XG4gICAgICB9XG5cbiAgICAgIC8vIE91dGVyIG9zdGVvbiByaW5nXG4gICAgICBnLmZpbGxTdHlsZSgweDA3MjMyYywgMC45NSk7XG4gICAgICBnLmZpbGxDaXJjbGUocC54LCBwLnksIHJhZGl1cyArIDIuNSk7XG5cbiAgICAgIGcuZmlsbFN0eWxlKGlzU3RhcnQgfHwgaXNIb3ZlciA/IFBBTEVUVEUuY3lhbiA6IFBBTEVUVEUuaXZvcnksIDEpO1xuICAgICAgZy5maWxsQ2lyY2xlKHAueCwgcC55LCByYWRpdXMpO1xuXG4gICAgICBnLmZpbGxTdHlsZShuLmNvcnRpY2FsID8gUEFMRVRURS50ZWFsTWlkIDogUEFMRVRURS50ZWFsRGVlcCwgMSk7XG4gICAgICBnLmZpbGxDaXJjbGUocC54LCBwLnksIHJhZGl1cyAqIDAuNDUpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyT3ZlcmxheSgpOiB2b2lkIHtcbiAgICBjb25zdCBnID0gdGhpcy5nT3ZlcmxheTtcbiAgICBnLmNsZWFyKCk7XG5cbiAgICAvLyBEcmFnLXRvLWJ1aWxkIHByZXZpZXcgbGluZVxuICAgIGlmICh0aGlzLmRyYWdTdGFydE5vZGUgIT09IG51bGwgJiYgdGhpcy5zaW0udG9vbCA9PT0gJ29zdGVvYmxhc3QnKSB7XG4gICAgICBjb25zdCBwU3RhcnQgPSB0aGlzLm5vZGVQb3ModGhpcy5kcmFnU3RhcnROb2RlKTtcbiAgICAgIGNvbnN0IHNuYXBUYXJnZXQgPSB0aGlzLmZpbmROZWFyZXN0Tm9kZSh0aGlzLmRyYWdDdXJyZW50WCwgdGhpcy5kcmFnQ3VycmVudFksIDM0KTtcbiAgICAgIGNvbnN0IHZhbGlkID1cbiAgICAgICAgc25hcFRhcmdldCAhPT0gbnVsbCAmJiB0aGlzLnNpbS5pc1ZhbGlkRWRnZSh0aGlzLmRyYWdTdGFydE5vZGUsIHNuYXBUYXJnZXQpO1xuICAgICAgY29uc3QgcEVuZCA9IHZhbGlkID8gdGhpcy5ub2RlUG9zKHNuYXBUYXJnZXQhKSA6IHsgeDogdGhpcy5kcmFnQ3VycmVudFgsIHk6IHRoaXMuZHJhZ0N1cnJlbnRZIH07XG4gICAgICBjb25zdCBhbGlnbmVkID1cbiAgICAgICAgdmFsaWQgJiYgdGhpcy5zaW0uYWN0aXZlU2VnbWVudHMuaGFzKGVkZ2VLZXkodGhpcy5kcmFnU3RhcnROb2RlLCBzbmFwVGFyZ2V0ISkpO1xuXG4gICAgICBnLmxpbmVTdHlsZShcbiAgICAgICAgdmFsaWQgPyA2IDogMyxcbiAgICAgICAgYWxpZ25lZCA/IFBBTEVUVEUuY3lhbiA6IHZhbGlkID8gUEFMRVRURS5pdm9yeSA6IFBBTEVUVEUuYW1iZXIsXG4gICAgICAgIHZhbGlkID8gMC44NSA6IDAuNDVcbiAgICAgICk7XG4gICAgICBnLmxpbmVCZXR3ZWVuKHBTdGFydC54LCBwU3RhcnQueSwgcEVuZC54LCBwRW5kLnkpO1xuICAgIH1cblxuICAgIC8vIEhvdmVyIGVkZ2UgaGlnaGxpZ2h0IChxdWljay1idWlsZCBvciBvc3Rlb2NsYXN0IHRhcmdldClcbiAgICBpZiAodGhpcy5ob3ZlcmVkRWRnZSAmJiB0aGlzLmRyYWdTdGFydE5vZGUgPT09IG51bGwgJiYgdGhpcy5zaW0uc2NyZWVuID09PSAncGxheWluZycpIHtcbiAgICAgIGNvbnN0IHBBID0gdGhpcy5ub2RlUG9zKHRoaXMuaG92ZXJlZEVkZ2VbMF0pO1xuICAgICAgY29uc3QgcEIgPSB0aGlzLm5vZGVQb3ModGhpcy5ob3ZlcmVkRWRnZVsxXSk7XG4gICAgICBjb25zdCBjb2xvciA9IHRoaXMuc2ltLnRvb2wgPT09ICdvc3Rlb2NsYXN0JyA/IFBBTEVUVEUuYW1iZXIgOiBQQUxFVFRFLmN5YW47XG4gICAgICBnLmxpbmVTdHlsZSgzLCBjb2xvciwgMC43Mik7XG4gICAgICBnLmxpbmVCZXR3ZWVuKHBBLngsIHBBLnksIHBCLngsIHBCLnkpO1xuICAgIH1cblxuICAgIC8vIE9zdGVvY2xhc3QgZGlzc29sdXRpb24gc3dlZXAgdHJhaWxcbiAgICBpZiAodGhpcy5zd2VlcFRyYWlsLmxlbmd0aCA+IDEpIHtcbiAgICAgIGcubGluZVN0eWxlKDUsIFBBTEVUVEUuYW1iZXIsIDAuOCk7XG4gICAgICBnLmJlZ2luUGF0aCgpO1xuICAgICAgZy5tb3ZlVG8odGhpcy5zd2VlcFRyYWlsWzBdLngsIHRoaXMuc3dlZXBUcmFpbFswXS55KTtcbiAgICAgIGZvciAobGV0IGkgPSAxOyBpIDwgdGhpcy5zd2VlcFRyYWlsLmxlbmd0aDsgaSsrKSB7XG4gICAgICAgIGcubGluZVRvKHRoaXMuc3dlZXBUcmFpbFtpXS54LCB0aGlzLnN3ZWVwVHJhaWxbaV0ueSk7XG4gICAgICB9XG4gICAgICBnLnN0cm9rZVBhdGgoKTtcbiAgICB9XG5cbiAgICAvLyBPcmJpdGFsIG1pY3JvbWV0ZW9yaXRlIGNhcHR1cmUgcmV0aWNsZXNcbiAgICBmb3IgKGNvbnN0IG0gb2YgdGhpcy5zaW0ubWV0ZW9yaXRlcykge1xuICAgICAgY29uc3QgeCA9IHRoaXMuY2hhbWJlci54ICsgbS5ueCAqIHRoaXMuY2hhbWJlci53O1xuICAgICAgY29uc3QgeSA9IHRoaXMuY2hhbWJlci55ICsgbS5ueSAqIHRoaXMuY2hhbWJlci5oO1xuICAgICAgY29uc3QgcHVsc2UgPSAwLjUgKyAwLjUgKiBNYXRoLnNpbih0aGlzLnNpbS5lbGFwc2VkVG90YWwgKiA2ICsgbS5pZCk7XG4gICAgICBnLmxpbmVTdHlsZSgyLCBQQUxFVFRFLmN5YW4sIDAuNDUgKyAwLjQ1ICogcHVsc2UpO1xuICAgICAgZy5zdHJva2VDaXJjbGUoeCwgeSwgMjggKyBwdWxzZSAqIDYpO1xuICAgIH1cblxuICAgIC8vIFRyYWN0b3IgY2FwdHVyZSBiZWFtc1xuICAgIGZvciAoY29uc3QgYiBvZiB0aGlzLmJlYW1zKSB7XG4gICAgICBjb25zdCBhbHBoYSA9IDEgLSBiLmxpZmUgLyBiLm1heExpZmU7XG4gICAgICBnLmxpbmVTdHlsZSg3LCBQQUxFVFRFLmN5YW4sIGFscGhhICogMC4zNSk7XG4gICAgICBnLmxpbmVCZXR3ZWVuKGIueDEsIGIueTEsIGIueDIsIGIueTIpO1xuICAgICAgZy5saW5lU3R5bGUoMi41LCBQQUxFVFRFLml2b3J5LCBhbHBoYSAqIDAuOTUpO1xuICAgICAgZy5saW5lQmV0d2VlbihiLngxLCBiLnkxLCBiLngyLCBiLnkyKTtcbiAgICB9XG5cbiAgICAvLyBXb3Jrb3V0IHNob2Nrd2F2ZSByaW5nc1xuICAgIGZvciAoY29uc3QgciBvZiB0aGlzLnJpbmdzKSB7XG4gICAgICBjb25zdCBhbHBoYSA9IDEgLSByLmxpZmUgLyByLm1heExpZmU7XG4gICAgICBnLmxpbmVTdHlsZSg0ICogYWxwaGEgKyAxLCByLmNvbG9yLCBhbHBoYSAqIDAuNjUpO1xuICAgICAgZy5zdHJva2VDaXJjbGUoci54LCByLnksIHIucmFkaXVzKTtcbiAgICB9XG5cbiAgICAvLyBNaW5lcmFsaXphdGlvbiAvIGRpc3NvbHV0aW9uIHNwYXJrc1xuICAgIGZvciAoY29uc3QgcyBvZiB0aGlzLnNwYXJrcykge1xuICAgICAgY29uc3QgYWxwaGEgPSAxIC0gcy5saWZlIC8gcy5tYXhMaWZlO1xuICAgICAgZy5maWxsU3R5bGUocy5jb2xvciwgYWxwaGEpO1xuICAgICAgZy5maWxsQ2lyY2xlKHMueCwgcy55LCBzLnNpemUgKiBhbHBoYSk7XG4gICAgfVxuICB9XG59XG5cbmZ1bmN0aW9uIHBvaW50VG9TZWdtZW50RGlzdChcbiAgcHg6IG51bWJlcixcbiAgcHk6IG51bWJlcixcbiAgeDE6IG51bWJlcixcbiAgeTE6IG51bWJlcixcbiAgeDI6IG51bWJlcixcbiAgeTI6IG51bWJlclxuKTogbnVtYmVyIHtcbiAgY29uc3QgZHggPSB4MiAtIHgxO1xuICBjb25zdCBkeSA9IHkyIC0geTE7XG4gIGNvbnN0IGwyID0gZHggKiBkeCArIGR5ICogZHk7XG4gIGlmIChsMiA9PT0gMCkgcmV0dXJuIE1hdGguaHlwb3QocHggLSB4MSwgcHkgLSB5MSk7XG4gIGxldCB0ID0gKChweCAtIHgxKSAqIGR4ICsgKHB5IC0geTEpICogZHkpIC8gbDI7XG4gIHQgPSBNYXRoLm1heCgwLCBNYXRoLm1pbigxLCB0KSk7XG4gIGNvbnN0IHByb2pYID0geDEgKyB0ICogZHg7XG4gIGNvbnN0IHByb2pZID0geTEgKyB0ICogZHk7XG4gIHJldHVybiBNYXRoLmh5cG90KHB4IC0gcHJvalgsIHB5IC0gcHJvalkpO1xufVxuIiwgImltcG9ydCBFdmVudEVtaXR0ZXIgZnJvbSAnLi9pbmRleC5qcydcblxuZXhwb3J0IHsgRXZlbnRFbWl0dGVyIH1cbmV4cG9ydCBkZWZhdWx0IEV2ZW50RW1pdHRlclxuIiwgImltcG9ydCBFdmVudEVtaXR0ZXIgZnJvbSAnZXZlbnRlbWl0dGVyMyc7XG5pbXBvcnQge1xuICBDWUNMRVMsXG4gIEVDT05PTVksXG4gIFNUQVJURVJfU1RSVVRTLFxuICBidWlsZFRydXNzTm9kZXMsXG4gIGJ1aWxkVmFsaWRFZGdlcyxcbiAgZWRnZUtleSxcbn0gZnJvbSAnLi9jb25maWcnO1xuaW1wb3J0IHR5cGUge1xuICBDeWNsZUNvbmZpZyxcbiAgRm9yY2VTZWdtZW50LFxuICBHYW1lU2NyZWVuLFxuICBIdWRTbmFwc2hvdCxcbiAgTWljcm9tZXRlb3JpdGUsXG4gIFRvb2xNb2RlLFxuICBUcnVzc05vZGUsXG4gIFRydXNzU3RydXQsXG59IGZyb20gJy4vdHlwZXMnO1xuXG5leHBvcnQgaW50ZXJmYWNlIFNpbUV2ZW50cyB7XG4gICdzdHJ1dC1idWlsdCc6IChwYXlsb2FkOiB7XG4gICAgYTogbnVtYmVyO1xuICAgIGI6IG51bWJlcjtcbiAgICBsZXZlbDogbnVtYmVyO1xuICAgIGFsaWduZWQ6IGJvb2xlYW47XG4gICAgY29zdDogbnVtYmVyO1xuICB9KSA9PiB2b2lkO1xuICAnc3RydXQtZGlzc29sdmVkJzogKHBheWxvYWQ6IHtcbiAgICBhOiBudW1iZXI7XG4gICAgYjogbnVtYmVyO1xuICAgIHJlY2xhaW1lZDogbnVtYmVyO1xuICB9KSA9PiB2b2lkO1xuICAnd29ya291dC1wdWxzZSc6IChwYXlsb2FkOiB7XG4gICAga2luZDogJ3ByaW1hcnknIHwgJ3NlY29uZGFyeScgfCAndml0ZCc7XG4gICAgZW52aXJvbm1lbnQ6ICdlYXJ0aCcgfCAnc3BhY2UnO1xuICAgIGJvbnVzQ2FsY2l1bTogbnVtYmVyO1xuICAgIGJvbnVzRGVuc2l0eTogbnVtYmVyO1xuICAgIHN1cHBvcnRlZFBjdDogbnVtYmVyO1xuICB9KSA9PiB2b2lkO1xuICAnbWV0ZW9yLWludGVyY2VwdGVkJzogKHBheWxvYWQ6IHtcbiAgICBpZDogbnVtYmVyO1xuICAgIG54OiBudW1iZXI7XG4gICAgbnk6IG51bWJlcjtcbiAgICBjYWxjaXVtOiBudW1iZXI7XG4gICAgdml0RDogbnVtYmVyO1xuICB9KSA9PiB2b2lkO1xuICAnY3ljbGUtY2hhbmdlZCc6IChjeWNsZTogQ3ljbGVDb25maWcpID0+IHZvaWQ7XG4gICdkcm91Z2h0LWNoYW5nZWQnOiAoYWN0aXZlOiBib29sZWFuKSA9PiB2b2lkO1xuICB3YXJuaW5nOiAocmVhc29uOiAnbG93LWRlbnNpdHknIHwgJ2Ryb3VnaHQnIHwgJ25vLWNhbGNpdW0nIHwgJ25vLXZpdGQnKSA9PiB2b2lkO1xuICAnc2NyZWVuLWNoYW5nZWQnOiAoc2NyZWVuOiBHYW1lU2NyZWVuKSA9PiB2b2lkO1xufVxuXG5leHBvcnQgY2xhc3MgQm9uZVRydXNzU2ltIGV4dGVuZHMgRXZlbnRFbWl0dGVyPFNpbUV2ZW50cz4ge1xuICByZWFkb25seSBub2RlczogVHJ1c3NOb2RlW107XG4gIHJlYWRvbmx5IHZhbGlkRWRnZXM6IEFycmF5PFtudW1iZXIsIG51bWJlcl0+O1xuICByZWFkb25seSB2YWxpZEVkZ2VTZXQ6IFNldDxzdHJpbmc+O1xuXG4gIHN0cnV0cyA9IG5ldyBNYXA8c3RyaW5nLCBUcnVzc1N0cnV0PigpO1xuICBhY3RpdmVTZWdtZW50cyA9IG5ldyBNYXA8c3RyaW5nLCBGb3JjZVNlZ21lbnQ+KCk7XG4gIG1ldGVvcml0ZXM6IE1pY3JvbWV0ZW9yaXRlW10gPSBbXTtcblxuICBzY3JlZW46IEdhbWVTY3JlZW4gPSAndGl0bGUnO1xuICB0b29sOiBUb29sTW9kZSA9ICdvc3Rlb2JsYXN0JztcbiAgcGF1c2VkID0gZmFsc2U7XG5cbiAgZGVuc2l0eTogbnVtYmVyID0gRUNPTk9NWS5zdGFydERlbnNpdHk7XG4gIHBlYWtEZW5zaXR5OiBudW1iZXIgPSBFQ09OT01ZLnN0YXJ0RGVuc2l0eTtcbiAgY2FsY2l1bTogbnVtYmVyID0gRUNPTk9NWS5zdGFydENhbGNpdW07XG4gIHZpdEQ6IG51bWJlciA9IEVDT05PTVkuc3RhcnRWaXREO1xuICBzY29yZSA9IDA7XG4gIGhpZ2hTY29yZSA9IDA7XG5cbiAgY3ljbGVJbmRleCA9IDA7XG4gIGN5Y2xlRWxhcHNlZCA9IDA7XG4gIGRyb3VnaHRBY3RpdmUgPSBmYWxzZTtcbiAgdml0REJvb3N0UmVtYWluaW5nID0gMDtcbiAgcmVzaXN0U3RhYmlsaXplUmVtYWluaW5nID0gMDtcblxuICBjZFByaW1hcnkgPSAwO1xuICBjZFNlY29uZGFyeSA9IDA7XG4gIGNkVml0RCA9IDA7XG5cbiAgc3RydXRzQnVpbHQgPSAwO1xuICBzdHJ1dHNEaXNzb2x2ZWQgPSAwO1xuICBtZXRlb3JzSW50ZXJjZXB0ZWQgPSAwO1xuXG4gIGFsZXJ0VGV4dCA9ICcnO1xuICBhbGVydEtpbmQ6ICdpbmZvJyB8ICdkcm91Z2h0JyB8ICdjcml0JyA9ICdpbmZvJztcbiAgcHJpdmF0ZSBhbGVydFRpbWVyID0gMDtcblxuICBwcml2YXRlIG1ldGVvclNwYXduVGltZXIgPSAwO1xuICBwcml2YXRlIG5leHRNZXRlb3JJZCA9IDE7XG4gIHByaXZhdGUgbG93RGVuc2l0eVdhcm5UaW1lciA9IDA7XG4gIHByaXZhdGUgcm5nU3RhdGUgPSAxMzM3NDI7XG4gIGVsYXBzZWRUb3RhbCA9IDA7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgc3VwZXIoKTtcbiAgICB0aGlzLm5vZGVzID0gYnVpbGRUcnVzc05vZGVzKCk7XG4gICAgdGhpcy52YWxpZEVkZ2VzID0gYnVpbGRWYWxpZEVkZ2VzKHRoaXMubm9kZXMpO1xuICAgIHRoaXMudmFsaWRFZGdlU2V0ID0gbmV3IFNldCh0aGlzLnZhbGlkRWRnZXMubWFwKChbYSwgYl0pID0+IGVkZ2VLZXkoYSwgYikpKTtcbiAgICB0aGlzLnJlc2V0V29ybGQoJ3RpdGxlJyk7XG4gIH1cblxuICBwcml2YXRlIHJhbmQoKTogbnVtYmVyIHtcbiAgICAvLyBEZXRlcm1pbmlzdGljIE11bGJlcnJ5MzIgc3RlcCBmb3IgcmVwcm9kdWNpYmxlIHNpbSgpIHJ1bnNcbiAgICBsZXQgdCA9ICh0aGlzLnJuZ1N0YXRlICs9IDB4NmQyYjc5ZjUpO1xuICAgIHQgPSBNYXRoLmltdWwodCBeICh0ID4+PiAxNSksIHQgfCAxKTtcbiAgICB0IF49IHQgKyBNYXRoLmltdWwodCBeICh0ID4+PiA3KSwgdCB8IDYxKTtcbiAgICByZXR1cm4gKCh0IF4gKHQgPj4+IDE0KSkgPj4+IDApIC8gNDI5NDk2NzI5NjtcbiAgfVxuXG4gIGdldCBjdXJyZW50Q3ljbGUoKTogQ3ljbGVDb25maWcge1xuICAgIHJldHVybiBDWUNMRVNbTWF0aC5taW4odGhpcy5jeWNsZUluZGV4LCBDWUNMRVMubGVuZ3RoIC0gMSldO1xuICB9XG5cbiAgZ2V0IGN1cnJlbnRTdHJ1dENvc3QoKTogbnVtYmVyIHtcbiAgICBjb25zdCBtdWx0ID0gdGhpcy52aXREQm9vc3RSZW1haW5pbmcgPiAwID8gRUNPTk9NWS52aXRERGlzY291bnRGYWN0b3IgOiAxO1xuICAgIHJldHVybiBNYXRoLnJvdW5kKEVDT05PTVkuYmFzZVN0cnV0Q29zdCAqIG11bHQpO1xuICB9XG5cbiAgZ2V0IGN1cnJlbnRSZWluZm9yY2VDb3N0KCk6IG51bWJlciB7XG4gICAgY29uc3QgbXVsdCA9IHRoaXMudml0REJvb3N0UmVtYWluaW5nID4gMCA/IEVDT05PTVkudml0RERpc2NvdW50RmFjdG9yIDogMTtcbiAgICByZXR1cm4gTWF0aC5yb3VuZChFQ09OT01ZLmJhc2VSZWluZm9yY2VDb3N0ICogbXVsdCk7XG4gIH1cblxuICBzZXRIaWdoU2NvcmUodmFsOiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAodmFsID4gdGhpcy5oaWdoU2NvcmUpIHRoaXMuaGlnaFNjb3JlID0gTWF0aC5mbG9vcih2YWwpO1xuICB9XG5cbiAgcmVzZXRXb3JsZCh0YXJnZXRTY3JlZW46IEdhbWVTY3JlZW4pOiB2b2lkIHtcbiAgICB0aGlzLnN0cnV0cy5jbGVhcigpO1xuICAgIHRoaXMubWV0ZW9yaXRlcyA9IFtdO1xuICAgIHRoaXMuc2NyZWVuID0gdGFyZ2V0U2NyZWVuO1xuICAgIHRoaXMudG9vbCA9ICdvc3Rlb2JsYXN0JztcbiAgICB0aGlzLnBhdXNlZCA9IGZhbHNlO1xuXG4gICAgdGhpcy5kZW5zaXR5ID0gRUNPTk9NWS5zdGFydERlbnNpdHk7XG4gICAgdGhpcy5wZWFrRGVuc2l0eSA9IEVDT05PTVkuc3RhcnREZW5zaXR5O1xuICAgIHRoaXMuY2FsY2l1bSA9IEVDT05PTVkuc3RhcnRDYWxjaXVtO1xuICAgIHRoaXMudml0RCA9IEVDT05PTVkuc3RhcnRWaXREO1xuICAgIHRoaXMuc2NvcmUgPSAwO1xuXG4gICAgdGhpcy5jeWNsZUluZGV4ID0gMDtcbiAgICB0aGlzLmN5Y2xlRWxhcHNlZCA9IDA7XG4gICAgdGhpcy5kcm91Z2h0QWN0aXZlID0gZmFsc2U7XG4gICAgdGhpcy52aXREQm9vc3RSZW1haW5pbmcgPSAwO1xuICAgIHRoaXMucmVzaXN0U3RhYmlsaXplUmVtYWluaW5nID0gMDtcblxuICAgIHRoaXMuY2RQcmltYXJ5ID0gMDtcbiAgICB0aGlzLmNkU2Vjb25kYXJ5ID0gMDtcbiAgICB0aGlzLmNkVml0RCA9IDA7XG5cbiAgICB0aGlzLnN0cnV0c0J1aWx0ID0gMDtcbiAgICB0aGlzLnN0cnV0c0Rpc3NvbHZlZCA9IDA7XG4gICAgdGhpcy5tZXRlb3JzSW50ZXJjZXB0ZWQgPSAwO1xuXG4gICAgdGhpcy5tZXRlb3JTcGF3blRpbWVyID0gMi4wO1xuICAgIHRoaXMubG93RGVuc2l0eVdhcm5UaW1lciA9IDA7XG4gICAgdGhpcy5ybmdTdGF0ZSA9IDEzMzc0MjtcblxuICAgIGZvciAoY29uc3QgW2EsIGJdIG9mIFNUQVJURVJfU1RSVVRTKSB7XG4gICAgICBjb25zdCBrID0gZWRnZUtleShhLCBiKTtcbiAgICAgIHRoaXMuc3RydXRzLnNldChrLCB7XG4gICAgICAgIGtleTogayxcbiAgICAgICAgYTogTWF0aC5taW4oYSwgYiksXG4gICAgICAgIGI6IE1hdGgubWF4KGEsIGIpLFxuICAgICAgICBsZXZlbDogMSxcbiAgICAgICAgaW50ZWdyaXR5OiA5MixcbiAgICAgICAgc3RyZXNzOiAwLjE1LFxuICAgICAgICBhbGlnbmVkOiBmYWxzZSxcbiAgICAgICAgZmxhc2hUaW1lcjogMCxcbiAgICAgIH0pO1xuICAgIH1cblxuICAgIHRoaXMucmVidWlsZEFjdGl2ZVNlZ21lbnRzKCk7XG4gICAgaWYgKHRhcmdldFNjcmVlbiA9PT0gJ3BsYXlpbmcnKSB7XG4gICAgICB0aGlzLnNob3dBbGVydCgnQ1lDTEUgMSBcdTIwMjIgRUFSVEggMUcgXHUyMDE0IFJFSU5GT1JDRSBHTE9XSU5HIEZPUkNFIFZFQ1RPUlMnLCAnaW5mbycsIDQuNSk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuYWxlcnRUZXh0ID0gJyc7XG4gICAgICB0aGlzLmFsZXJ0VGltZXIgPSAwO1xuICAgIH1cbiAgICB0aGlzLmVtaXQoJ3NjcmVlbi1jaGFuZ2VkJywgdGhpcy5zY3JlZW4pO1xuICB9XG5cbiAgc3RhcnRHYW1lKCk6IHZvaWQge1xuICAgIHRoaXMucmVzZXRXb3JsZCgncGxheWluZycpO1xuICB9XG5cbiAgc2V0VG9vbCh0b29sOiBUb29sTW9kZSk6IHZvaWQge1xuICAgIHRoaXMudG9vbCA9IHRvb2w7XG4gIH1cblxuICBzaG93QWxlcnQodGV4dDogc3RyaW5nLCBraW5kOiAnaW5mbycgfCAnZHJvdWdodCcgfCAnY3JpdCcsIGR1cmF0aW9uID0gMy41KTogdm9pZCB7XG4gICAgdGhpcy5hbGVydFRleHQgPSB0ZXh0O1xuICAgIHRoaXMuYWxlcnRLaW5kID0ga2luZDtcbiAgICB0aGlzLmFsZXJ0VGltZXIgPSBkdXJhdGlvbjtcbiAgfVxuXG4gIHByaXZhdGUgcmVidWlsZEFjdGl2ZVNlZ21lbnRzKCk6IHZvaWQge1xuICAgIHRoaXMuYWN0aXZlU2VnbWVudHMuY2xlYXIoKTtcbiAgICBjb25zdCBjeWNsZSA9IHRoaXMuY3VycmVudEN5Y2xlO1xuICAgIGZvciAoY29uc3QgcGF0aCBvZiBjeWNsZS5wYXRocykge1xuICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBwYXRoLm5vZGVzLmxlbmd0aCAtIDE7IGkrKykge1xuICAgICAgICBjb25zdCBhID0gcGF0aC5ub2Rlc1tpXTtcbiAgICAgICAgY29uc3QgYiA9IHBhdGgubm9kZXNbaSArIDFdO1xuICAgICAgICBjb25zdCBrID0gZWRnZUtleShhLCBiKTtcbiAgICAgICAgY29uc3QgZXhpc3RpbmcgPSB0aGlzLmFjdGl2ZVNlZ21lbnRzLmdldChrKTtcbiAgICAgICAgaWYgKGV4aXN0aW5nKSB7XG4gICAgICAgICAgZXhpc3RpbmcubG9hZFdlaWdodCA9IE1hdGgubWluKDEuNiwgZXhpc3RpbmcubG9hZFdlaWdodCArIHBhdGgubG9hZFdlaWdodCAqIDAuMzUpO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIHRoaXMuYWN0aXZlU2VnbWVudHMuc2V0KGssIHtcbiAgICAgICAgICAgIGtleTogayxcbiAgICAgICAgICAgIGE6IE1hdGgubWluKGEsIGIpLFxuICAgICAgICAgICAgYjogTWF0aC5tYXgoYSwgYiksXG4gICAgICAgICAgICBsb2FkV2VpZ2h0OiBwYXRoLmxvYWRXZWlnaHQsXG4gICAgICAgICAgICBzdXBwb3J0UmF0aW86IDAsXG4gICAgICAgICAgfSk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG5cbiAgICBmb3IgKGNvbnN0IHN0cnV0IG9mIHRoaXMuc3RydXRzLnZhbHVlcygpKSB7XG4gICAgICBzdHJ1dC5hbGlnbmVkID0gdGhpcy5hY3RpdmVTZWdtZW50cy5oYXMoc3RydXQua2V5KTtcbiAgICB9XG4gIH1cblxuICBpc1ZhbGlkRWRnZShhOiBudW1iZXIsIGI6IG51bWJlcik6IGJvb2xlYW4ge1xuICAgIGlmIChhID09PSBiKSByZXR1cm4gZmFsc2U7XG4gICAgcmV0dXJuIHRoaXMudmFsaWRFZGdlU2V0LmhhcyhlZGdlS2V5KGEsIGIpKTtcbiAgfVxuXG4gIGJ1aWxkT3JSZWluZm9yY2VTdHJ1dChhOiBudW1iZXIsIGI6IG51bWJlcik6IGJvb2xlYW4ge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8ICF0aGlzLmlzVmFsaWRFZGdlKGEsIGIpKSByZXR1cm4gZmFsc2U7XG4gICAgY29uc3QgayA9IGVkZ2VLZXkoYSwgYik7XG4gICAgY29uc3QgZXhpc3RpbmcgPSB0aGlzLnN0cnV0cy5nZXQoayk7XG4gICAgY29uc3QgYWxpZ25lZCA9IHRoaXMuYWN0aXZlU2VnbWVudHMuaGFzKGspO1xuXG4gICAgaWYgKGV4aXN0aW5nKSB7XG4gICAgICBpZiAoZXhpc3RpbmcubGV2ZWwgPj0gMyAmJiBleGlzdGluZy5pbnRlZ3JpdHkgPj0gOTYpIHtcbiAgICAgICAgcmV0dXJuIGZhbHNlO1xuICAgICAgfVxuICAgICAgY29uc3QgY29zdCA9IHRoaXMuY3VycmVudFJlaW5mb3JjZUNvc3Q7XG4gICAgICBpZiAodGhpcy5jYWxjaXVtIDwgY29zdCkge1xuICAgICAgICB0aGlzLmVtaXQoJ3dhcm5pbmcnLCAnbm8tY2FsY2l1bScpO1xuICAgICAgICB0aGlzLnNob3dBbGVydCgnTE9XIENBTENJVU0gXHUyMDE0IERJU1NPTFZFIElETEUgU1RSVVRTIE9SIFRSSUdHRVIgV09SS09VVCcsICdkcm91Z2h0JywgMi40KTtcbiAgICAgICAgcmV0dXJuIGZhbHNlO1xuICAgICAgfVxuICAgICAgdGhpcy5jYWxjaXVtIC09IGNvc3Q7XG4gICAgICBleGlzdGluZy5sZXZlbCA9IE1hdGgubWluKDMsIGV4aXN0aW5nLmxldmVsICsgMSk7XG4gICAgICBleGlzdGluZy5pbnRlZ3JpdHkgPSAxMDA7XG4gICAgICBleGlzdGluZy5hbGlnbmVkID0gYWxpZ25lZDtcbiAgICAgIGV4aXN0aW5nLmZsYXNoVGltZXIgPSAwLjU1O1xuICAgICAgdGhpcy5zdHJ1dHNCdWlsdCsrO1xuICAgICAgdGhpcy5zY29yZSArPSBhbGlnbmVkID8gNDUgOiAyMDtcbiAgICAgIHRoaXMuZGVuc2l0eSA9IE1hdGgubWluKDEwMCwgdGhpcy5kZW5zaXR5ICsgKGFsaWduZWQgPyAxLjggOiAwLjYpKTtcbiAgICAgIHRoaXMuZW1pdCgnc3RydXQtYnVpbHQnLCB7XG4gICAgICAgIGE6IGV4aXN0aW5nLmEsXG4gICAgICAgIGI6IGV4aXN0aW5nLmIsXG4gICAgICAgIGxldmVsOiBleGlzdGluZy5sZXZlbCxcbiAgICAgICAgYWxpZ25lZCxcbiAgICAgICAgY29zdCxcbiAgICAgIH0pO1xuICAgICAgcmV0dXJuIHRydWU7XG4gICAgfVxuXG4gICAgY29uc3QgY29zdCA9IHRoaXMuY3VycmVudFN0cnV0Q29zdDtcbiAgICBpZiAodGhpcy5jYWxjaXVtIDwgY29zdCkge1xuICAgICAgdGhpcy5lbWl0KCd3YXJuaW5nJywgJ25vLWNhbGNpdW0nKTtcbiAgICAgIHRoaXMuc2hvd0FsZXJ0KCdMT1cgQ0FMQ0lVTSBcdTIwMTQgVVNFIE9TVEVPQ0xBU1QgU1dFRVAgVE8gUkVDTEFJTSBDYScsICdkcm91Z2h0JywgMi40KTtcbiAgICAgIHJldHVybiBmYWxzZTtcbiAgICB9XG5cbiAgICB0aGlzLmNhbGNpdW0gLT0gY29zdDtcbiAgICBjb25zdCBuQSA9IE1hdGgubWluKGEsIGIpO1xuICAgIGNvbnN0IG5CID0gTWF0aC5tYXgoYSwgYik7XG4gICAgdGhpcy5zdHJ1dHMuc2V0KGssIHtcbiAgICAgIGtleTogayxcbiAgICAgIGE6IG5BLFxuICAgICAgYjogbkIsXG4gICAgICBsZXZlbDogMSxcbiAgICAgIGludGVncml0eTogMTAwLFxuICAgICAgc3RyZXNzOiAwLFxuICAgICAgYWxpZ25lZCxcbiAgICAgIGZsYXNoVGltZXI6IDAuNjUsXG4gICAgfSk7XG4gICAgdGhpcy5zdHJ1dHNCdWlsdCsrO1xuICAgIHRoaXMuc2NvcmUgKz0gYWxpZ25lZCA/IDUwIDogMjA7XG4gICAgdGhpcy5kZW5zaXR5ID0gTWF0aC5taW4oMTAwLCB0aGlzLmRlbnNpdHkgKyAoYWxpZ25lZCA/IDIuMiA6IDAuOCkpO1xuICAgIHRoaXMuZW1pdCgnc3RydXQtYnVpbHQnLCB7IGE6IG5BLCBiOiBuQiwgbGV2ZWw6IDEsIGFsaWduZWQsIGNvc3QgfSk7XG4gICAgcmV0dXJuIHRydWU7XG4gIH1cblxuICBkaXNzb2x2ZVN0cnV0KGE6IG51bWJlciwgYjogbnVtYmVyKTogYm9vbGVhbiB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybiBmYWxzZTtcbiAgICBjb25zdCBrID0gZWRnZUtleShhLCBiKTtcbiAgICBjb25zdCBleGlzdGluZyA9IHRoaXMuc3RydXRzLmdldChrKTtcbiAgICBpZiAoIWV4aXN0aW5nKSByZXR1cm4gZmFsc2U7XG5cbiAgICB0aGlzLnN0cnV0cy5kZWxldGUoayk7XG4gICAgY29uc3QgaW52ZXN0ZWQgPSBFQ09OT01ZLmJhc2VTdHJ1dENvc3QgKyAoZXhpc3RpbmcubGV2ZWwgLSAxKSAqIEVDT05PTVkuYmFzZVJlaW5mb3JjZUNvc3Q7XG4gICAgY29uc3QgcmVjbGFpbWVkID0gTWF0aC5tYXgoNiwgTWF0aC5yb3VuZChpbnZlc3RlZCAqIEVDT05PTVkucmVjbGFpbVJhdGlvKSk7XG4gICAgdGhpcy5jYWxjaXVtID0gTWF0aC5taW4oRUNPTk9NWS5tYXhDYWxjaXVtLCB0aGlzLmNhbGNpdW0gKyByZWNsYWltZWQpO1xuICAgIHRoaXMuc3RydXRzRGlzc29sdmVkKys7XG4gICAgaWYgKCFleGlzdGluZy5hbGlnbmVkKSB7XG4gICAgICB0aGlzLnNjb3JlICs9IDE4O1xuICAgIH1cbiAgICB0aGlzLmVtaXQoJ3N0cnV0LWRpc3NvbHZlZCcsIHsgYTogZXhpc3RpbmcuYSwgYjogZXhpc3RpbmcuYiwgcmVjbGFpbWVkIH0pO1xuICAgIHJldHVybiB0cnVlO1xuICB9XG5cbiAgZ2V0U3VwcG9ydGVkUmF0aW8oKTogbnVtYmVyIHtcbiAgICBpZiAodGhpcy5hY3RpdmVTZWdtZW50cy5zaXplID09PSAwKSByZXR1cm4gMTtcbiAgICBsZXQgdG90YWwgPSAwO1xuICAgIGZvciAoY29uc3Qgc2VnIG9mIHRoaXMuYWN0aXZlU2VnbWVudHMudmFsdWVzKCkpIHtcbiAgICAgIHRvdGFsICs9IHNlZy5zdXBwb3J0UmF0aW87XG4gICAgfVxuICAgIHJldHVybiB0b3RhbCAvIHRoaXMuYWN0aXZlU2VnbWVudHMuc2l6ZTtcbiAgfVxuXG4gIHRyaWdnZXJQcmltYXJ5V29ya291dCgpOiBib29sZWFuIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLmNkUHJpbWFyeSA+IDApIHJldHVybiBmYWxzZTtcbiAgICBjb25zdCBjeWNsZSA9IHRoaXMuY3VycmVudEN5Y2xlO1xuICAgIGNvbnN0IHN1cHBvcnRlZCA9IHRoaXMuZ2V0U3VwcG9ydGVkUmF0aW8oKTtcbiAgICBjb25zdCBpc1NwYWNlID0gY3ljbGUuZW52aXJvbm1lbnQgPT09ICdzcGFjZSc7XG5cbiAgICB0aGlzLmNkUHJpbWFyeSA9IGlzU3BhY2UgPyBFQ09OT01ZLnByaW1hcnlDb29sZG93blNwYWNlIDogRUNPTk9NWS5wcmltYXJ5Q29vbGRvd25FYXJ0aDtcblxuICAgIC8vIFdvbGZmJ3MgbGF3OiBtZWNoYW5pY2FsIGxvYWRpbmcgb24gc3VwcG9ydGVkIHZlY3RvcnMgcmV3YXJkcyBDYWxjaXVtICYgRGVuc2l0eVxuICAgIGNvbnN0IGJvbnVzQ2EgPSBNYXRoLnJvdW5kKChpc1NwYWNlID8gMTAgOiAxMikgKyBzdXBwb3J0ZWQgKiAxMik7XG4gICAgY29uc3QgYm9udXNEZW5zaXR5ID0gTnVtYmVyKCgxLjUgKyBzdXBwb3J0ZWQgKiAzLjgpLnRvRml4ZWQoMSkpO1xuICAgIHRoaXMuY2FsY2l1bSA9IE1hdGgubWluKEVDT05PTVkubWF4Q2FsY2l1bSwgdGhpcy5jYWxjaXVtICsgYm9udXNDYSk7XG4gICAgdGhpcy52aXREID0gTWF0aC5taW4oRUNPTk9NWS5tYXhWaXRELCB0aGlzLnZpdEQgKyAoaXNTcGFjZSA/IDQgOiA3KSk7XG4gICAgdGhpcy5kZW5zaXR5ID0gTWF0aC5taW4oMTAwLCB0aGlzLmRlbnNpdHkgKyBib251c0RlbnNpdHkpO1xuICAgIHRoaXMuc2NvcmUgKz0gTWF0aC5yb3VuZCgyNSArIHN1cHBvcnRlZCAqIDQwKTtcblxuICAgIGlmIChpc1NwYWNlKSB7XG4gICAgICB0aGlzLnJlc2lzdFN0YWJpbGl6ZVJlbWFpbmluZyA9IEVDT05PTVkucmVzaXN0U3RhYmlsaXplU2VjO1xuICAgICAgdGhpcy5zaG93QWxlcnQoYFJFU0lTVEFOQ0UgSEFSTkVTUyBBQ1RJVkUgXHUyMDIyIDBHIERFQ0FZIEhBTFRFRCAoKyR7Ym9udXNDYX0gQ2EpYCwgJ2luZm8nLCAyLjYpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnNob3dBbGVydChgV0FMSyBMT0FEIFBVTFNFIFx1MjAyMiBXT0xGRidTIExBVyAoKyR7Ym9udXNDYX0gQ2EsICske2JvbnVzRGVuc2l0eS50b0ZpeGVkKDEpfSUgREVOU0lUWSlgLCAnaW5mbycsIDIuNCk7XG4gICAgfVxuXG4gICAgLy8gSGVhbCBhbGlnbmVkIHN0cnV0cyBzbGlnaHRseVxuICAgIGZvciAoY29uc3Qgc3RydXQgb2YgdGhpcy5zdHJ1dHMudmFsdWVzKCkpIHtcbiAgICAgIGlmIChzdHJ1dC5hbGlnbmVkKSB7XG4gICAgICAgIHN0cnV0LmludGVncml0eSA9IE1hdGgubWluKDEwMCwgc3RydXQuaW50ZWdyaXR5ICsgMTIpO1xuICAgICAgICBzdHJ1dC5mbGFzaFRpbWVyID0gMC40NTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICB0aGlzLmVtaXQoJ3dvcmtvdXQtcHVsc2UnLCB7XG4gICAgICBraW5kOiAncHJpbWFyeScsXG4gICAgICBlbnZpcm9ubWVudDogY3ljbGUuZW52aXJvbm1lbnQsXG4gICAgICBib251c0NhbGNpdW06IGJvbnVzQ2EsXG4gICAgICBib251c0RlbnNpdHksXG4gICAgICBzdXBwb3J0ZWRQY3Q6IE1hdGgucm91bmQoc3VwcG9ydGVkICogMTAwKSxcbiAgICB9KTtcbiAgICByZXR1cm4gdHJ1ZTtcbiAgfVxuXG4gIHRyaWdnZXJTZWNvbmRhcnlXb3Jrb3V0KCk6IGJvb2xlYW4ge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMuY2RTZWNvbmRhcnkgPiAwKSByZXR1cm4gZmFsc2U7XG4gICAgaWYgKHRoaXMudml0RCA8IEVDT05PTVkuc2Vjb25kYXJ5Q29zdFZpdEQpIHtcbiAgICAgIHRoaXMuZW1pdCgnd2FybmluZycsICduby12aXRkJyk7XG4gICAgICB0aGlzLnNob3dBbGVydCgnTkVFRCA2IFZJVEFNSU4tRCBGT1IgSU1QQUNUIFBVTFNFJywgJ2Ryb3VnaHQnLCAyLjIpO1xuICAgICAgcmV0dXJuIGZhbHNlO1xuICAgIH1cblxuICAgIGNvbnN0IGN5Y2xlID0gdGhpcy5jdXJyZW50Q3ljbGU7XG4gICAgY29uc3Qgc3VwcG9ydGVkID0gdGhpcy5nZXRTdXBwb3J0ZWRSYXRpbygpO1xuICAgIGNvbnN0IGlzU3BhY2UgPSBjeWNsZS5lbnZpcm9ubWVudCA9PT0gJ3NwYWNlJztcblxuICAgIHRoaXMudml0RCAtPSBFQ09OT01ZLnNlY29uZGFyeUNvc3RWaXREO1xuICAgIHRoaXMuY2RTZWNvbmRhcnkgPSBFQ09OT01ZLnNlY29uZGFyeUNvb2xkb3duO1xuXG4gICAgY29uc3QgYm9udXNDYSA9IE1hdGgucm91bmQoMTQgKyBzdXBwb3J0ZWQgKiAxOCk7XG4gICAgY29uc3QgYm9udXNEZW5zaXR5ID0gc3VwcG9ydGVkID49IDAuNDUgPyAzLjIgKyBzdXBwb3J0ZWQgKiA0LjUgOiAtMS41O1xuICAgIHRoaXMuY2FsY2l1bSA9IE1hdGgubWluKEVDT05PTVkubWF4Q2FsY2l1bSwgdGhpcy5jYWxjaXVtICsgYm9udXNDYSk7XG4gICAgdGhpcy5kZW5zaXR5ID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oMTAwLCB0aGlzLmRlbnNpdHkgKyBib251c0RlbnNpdHkpKTtcbiAgICB0aGlzLnNjb3JlICs9IE1hdGgucm91bmQoNDAgKyBzdXBwb3J0ZWQgKiA3NSk7XG5cbiAgICBpZiAoaXNTcGFjZSkge1xuICAgICAgdGhpcy5yZXNpc3RTdGFiaWxpemVSZW1haW5pbmcgPSBNYXRoLm1heCh0aGlzLnJlc2lzdFN0YWJpbGl6ZVJlbWFpbmluZywgNS41KTtcbiAgICAgIHRoaXMuc2hvd0FsZXJ0KGBDRU5UUklGVUdFIFNQSU4gXHUyMDIyIEFSVElGSUNJQUwgMUcgKCske2JvbnVzQ2F9IENhKWAsICdpbmZvJywgMi44KTtcbiAgICB9IGVsc2UgaWYgKHN1cHBvcnRlZCA+PSAwLjQ1KSB7XG4gICAgICB0aGlzLnNob3dBbGVydChgUExZT01FVFJJQyBJTVBBQ1QgXHUyMDIyIFNUUk9ORyBUUlVTUyAoKyR7Ym9udXNDYX0gQ2EsICske2JvbnVzRGVuc2l0eS50b0ZpeGVkKDEpfSUpYCwgJ2luZm8nLCAyLjgpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnNob3dBbGVydCgnVU5ERVItU1VQUE9SVEVEIElNUEFDVCBcdTIwMTQgUkVJTkZPUkNFIEFNQkVSIFZFQ1RPUlMhJywgJ2Ryb3VnaHQnLCAyLjgpO1xuICAgIH1cblxuICAgIGZvciAoY29uc3Qgc3RydXQgb2YgdGhpcy5zdHJ1dHMudmFsdWVzKCkpIHtcbiAgICAgIGlmIChzdHJ1dC5hbGlnbmVkKSB7XG4gICAgICAgIHN0cnV0LmludGVncml0eSA9IE1hdGgubWluKDEwMCwgc3RydXQuaW50ZWdyaXR5ICsgMTgpO1xuICAgICAgICBzdHJ1dC5mbGFzaFRpbWVyID0gMC41NTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICB0aGlzLmVtaXQoJ3dvcmtvdXQtcHVsc2UnLCB7XG4gICAgICBraW5kOiAnc2Vjb25kYXJ5JyxcbiAgICAgIGVudmlyb25tZW50OiBjeWNsZS5lbnZpcm9ubWVudCxcbiAgICAgIGJvbnVzQ2FsY2l1bTogYm9udXNDYSxcbiAgICAgIGJvbnVzRGVuc2l0eSxcbiAgICAgIHN1cHBvcnRlZFBjdDogTWF0aC5yb3VuZChzdXBwb3J0ZWQgKiAxMDApLFxuICAgIH0pO1xuICAgIHJldHVybiB0cnVlO1xuICB9XG5cbiAgdHJpZ2dlclZpdERCb29zdCgpOiBib29sZWFuIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLmNkVml0RCA+IDApIHJldHVybiBmYWxzZTtcbiAgICBpZiAodGhpcy52aXREIDwgRUNPTk9NWS52aXREQm9vc3RDb3N0KSB7XG4gICAgICB0aGlzLmVtaXQoJ3dhcm5pbmcnLCAnbm8tdml0ZCcpO1xuICAgICAgdGhpcy5zaG93QWxlcnQoJ05FRUQgMTUgVklUQU1JTi1EIEZPUiBNSU5FUkFMSVpBVElPTiBTVVJHRScsICdkcm91Z2h0JywgMi4yKTtcbiAgICAgIHJldHVybiBmYWxzZTtcbiAgICB9XG4gICAgdGhpcy52aXREIC09IEVDT05PTVkudml0REJvb3N0Q29zdDtcbiAgICB0aGlzLmNkVml0RCA9IEVDT05PTVkudml0RENvb2xkb3duO1xuICAgIHRoaXMudml0REJvb3N0UmVtYWluaW5nID0gRUNPTk9NWS52aXREQm9vc3REdXJhdGlvbjtcbiAgICB0aGlzLmRlbnNpdHkgPSBNYXRoLm1pbigxMDAsIHRoaXMuZGVuc2l0eSArIDMuMCk7XG4gICAgdGhpcy5zY29yZSArPSAzNTtcblxuICAgIHRoaXMuc2hvd0FsZXJ0KCdWSVRBTUlOLUQgU1VSR0UgXHUyMDIyIC0yNSUgQ0FMQ0lVTSBDT1NUICYgQVVUTy1SRVBBSVIgKDEwcyknLCAnaW5mbycsIDMuMCk7XG4gICAgdGhpcy5lbWl0KCd3b3Jrb3V0LXB1bHNlJywge1xuICAgICAga2luZDogJ3ZpdGQnLFxuICAgICAgZW52aXJvbm1lbnQ6IHRoaXMuY3VycmVudEN5Y2xlLmVudmlyb25tZW50LFxuICAgICAgYm9udXNDYWxjaXVtOiAwLFxuICAgICAgYm9udXNEZW5zaXR5OiAzLjAsXG4gICAgICBzdXBwb3J0ZWRQY3Q6IE1hdGgucm91bmQodGhpcy5nZXRTdXBwb3J0ZWRSYXRpbygpICogMTAwKSxcbiAgICB9KTtcbiAgICByZXR1cm4gdHJ1ZTtcbiAgfVxuXG4gIGludGVyY2VwdE1ldGVvcml0ZShpZDogbnVtYmVyKTogYm9vbGVhbiB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybiBmYWxzZTtcbiAgICBjb25zdCBpZHggPSB0aGlzLm1ldGVvcml0ZXMuZmluZEluZGV4KChtKSA9PiBtLmlkID09PSBpZCk7XG4gICAgaWYgKGlkeCA9PT0gLTEpIHJldHVybiBmYWxzZTtcbiAgICBjb25zdCBtID0gdGhpcy5tZXRlb3JpdGVzW2lkeF07XG4gICAgdGhpcy5tZXRlb3JpdGVzLnNwbGljZShpZHgsIDEpO1xuXG4gICAgdGhpcy5jYWxjaXVtID0gTWF0aC5taW4oRUNPTk9NWS5tYXhDYWxjaXVtLCB0aGlzLmNhbGNpdW0gKyBtLmNhbGNpdW1SZXdhcmQpO1xuICAgIHRoaXMudml0RCA9IE1hdGgubWluKEVDT05PTVkubWF4Vml0RCwgdGhpcy52aXREICsgbS52aXREUmV3YXJkKTtcbiAgICB0aGlzLmRlbnNpdHkgPSBNYXRoLm1pbigxMDAsIHRoaXMuZGVuc2l0eSArIDEuNik7XG4gICAgdGhpcy5tZXRlb3JzSW50ZXJjZXB0ZWQrKztcbiAgICB0aGlzLnNjb3JlICs9IDY1O1xuXG4gICAgdGhpcy5lbWl0KCdtZXRlb3ItaW50ZXJjZXB0ZWQnLCB7XG4gICAgICBpZDogbS5pZCxcbiAgICAgIG54OiBtLm54LFxuICAgICAgbnk6IG0ubnksXG4gICAgICBjYWxjaXVtOiBtLmNhbGNpdW1SZXdhcmQsXG4gICAgICB2aXREOiBtLnZpdERSZXdhcmQsXG4gICAgfSk7XG4gICAgcmV0dXJuIHRydWU7XG4gIH1cblxuICBwcml2YXRlIHNwYXduTWV0ZW9yaXRlKCk6IHZvaWQge1xuICAgIGNvbnN0IGZyb21MZWZ0ID0gdGhpcy5yYW5kKCkgPCAwLjU7XG4gICAgY29uc3QgbnggPSBmcm9tTGVmdCA/IC0wLjA1IDogMS4wNTtcbiAgICBjb25zdCBueSA9IDAuMTQgKyB0aGlzLnJhbmQoKSAqIDAuNzI7XG4gICAgY29uc3Qgc3BlZWQgPSAwLjA4NSArIHRoaXMucmFuZCgpICogMC4wNDU7XG4gICAgY29uc3QgdnggPSBmcm9tTGVmdCA/IHNwZWVkIDogLXNwZWVkO1xuICAgIGNvbnN0IHZ5ID0gKHRoaXMucmFuZCgpIC0gMC41KSAqIDAuMDI4O1xuXG4gICAgdGhpcy5tZXRlb3JpdGVzLnB1c2goe1xuICAgICAgaWQ6IHRoaXMubmV4dE1ldGVvcklkKyssXG4gICAgICBueCxcbiAgICAgIG55LFxuICAgICAgdngsXG4gICAgICB2eSxcbiAgICAgIGNhbGNpdW1SZXdhcmQ6IDE4LFxuICAgICAgdml0RFJld2FyZDogMTQsXG4gICAgICBsaWZlOiAwLFxuICAgICAgbWF4TGlmZTogMTMuNSxcbiAgICAgIHJvdFNwZWVkOiAodGhpcy5yYW5kKCkgPCAwLjUgPyAtMSA6IDEpICogKDAuNCArIHRoaXMucmFuZCgpICogMC41KSxcbiAgICB9KTtcbiAgfVxuXG4gIHN0ZXAoZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGNsYW1wZWREdCA9IE1hdGgubWluKE1hdGgubWF4KGR0LCAwKSwgMC4xKTtcbiAgICB0aGlzLmVsYXBzZWRUb3RhbCArPSBjbGFtcGVkRHQ7XG5cbiAgICBpZiAodGhpcy5wYXVzZWQpIHJldHVybjtcblxuICAgIC8vIEdlbnRsZSBsaXZlIHByZXZpZXcgYW5pbWF0aW9uIG9uIFRpdGxlIHNjcmVlblxuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSB7XG4gICAgICBmb3IgKGNvbnN0IHN0cnV0IG9mIHRoaXMuc3RydXRzLnZhbHVlcygpKSB7XG4gICAgICAgIHN0cnV0LmFsaWduZWQgPSB0aGlzLmFjdGl2ZVNlZ21lbnRzLmhhcyhzdHJ1dC5rZXkpO1xuICAgICAgICBzdHJ1dC5zdHJlc3MgPSBzdHJ1dC5hbGlnbmVkID8gMC4yNSArIDAuMTUgKiBNYXRoLnNpbih0aGlzLmVsYXBzZWRUb3RhbCAqIDIuNSkgOiAwLjA4O1xuICAgICAgfVxuICAgICAgZm9yIChjb25zdCBzZWcgb2YgdGhpcy5hY3RpdmVTZWdtZW50cy52YWx1ZXMoKSkge1xuICAgICAgICBjb25zdCBzdCA9IHRoaXMuc3RydXRzLmdldChzZWcua2V5KTtcbiAgICAgICAgc2VnLnN1cHBvcnRSYXRpbyA9IHN0ID8gMC44NSA6IDAuMDtcbiAgICAgIH1cbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBjb25zdCBjeWNsZSA9IHRoaXMuY3VycmVudEN5Y2xlO1xuICAgIHRoaXMuY3ljbGVFbGFwc2VkICs9IGNsYW1wZWREdDtcblxuICAgIC8vIENvb2xkb3ducyAmIGJ1ZmZzXG4gICAgdGhpcy5jZFByaW1hcnkgPSBNYXRoLm1heCgwLCB0aGlzLmNkUHJpbWFyeSAtIGNsYW1wZWREdCk7XG4gICAgdGhpcy5jZFNlY29uZGFyeSA9IE1hdGgubWF4KDAsIHRoaXMuY2RTZWNvbmRhcnkgLSBjbGFtcGVkRHQpO1xuICAgIHRoaXMuY2RWaXREID0gTWF0aC5tYXgoMCwgdGhpcy5jZFZpdEQgLSBjbGFtcGVkRHQpO1xuICAgIHRoaXMudml0REJvb3N0UmVtYWluaW5nID0gTWF0aC5tYXgoMCwgdGhpcy52aXREQm9vc3RSZW1haW5pbmcgLSBjbGFtcGVkRHQpO1xuICAgIHRoaXMucmVzaXN0U3RhYmlsaXplUmVtYWluaW5nID0gTWF0aC5tYXgoMCwgdGhpcy5yZXNpc3RTdGFiaWxpemVSZW1haW5pbmcgLSBjbGFtcGVkRHQpO1xuXG4gICAgaWYgKHRoaXMuYWxlcnRUaW1lciA+IDApIHtcbiAgICAgIHRoaXMuYWxlcnRUaW1lciAtPSBjbGFtcGVkRHQ7XG4gICAgICBpZiAodGhpcy5hbGVydFRpbWVyIDw9IDAgJiYgIXRoaXMuZHJvdWdodEFjdGl2ZSkge1xuICAgICAgICB0aGlzLmFsZXJ0VGV4dCA9ICcnO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIEFjdXRlIE51dHJpZW50IERyb3VnaHQgY2hlY2tcbiAgICBjb25zdCBzaG91bGREcm91Z2h0ID1cbiAgICAgIGN5Y2xlLmRyb3VnaHRTdGFydFNlYyAhPT0gbnVsbCAmJlxuICAgICAgdGhpcy5jeWNsZUVsYXBzZWQgPj0gY3ljbGUuZHJvdWdodFN0YXJ0U2VjICYmXG4gICAgICB0aGlzLmN5Y2xlRWxhcHNlZCA8IGN5Y2xlLmRyb3VnaHRTdGFydFNlYyArIGN5Y2xlLmRyb3VnaHREdXJhdGlvblNlYztcbiAgICBpZiAoc2hvdWxkRHJvdWdodCAhPT0gdGhpcy5kcm91Z2h0QWN0aXZlKSB7XG4gICAgICB0aGlzLmRyb3VnaHRBY3RpdmUgPSBzaG91bGREcm91Z2h0O1xuICAgICAgdGhpcy5lbWl0KCdkcm91Z2h0LWNoYW5nZWQnLCB0aGlzLmRyb3VnaHRBY3RpdmUpO1xuICAgICAgaWYgKHRoaXMuZHJvdWdodEFjdGl2ZSkge1xuICAgICAgICB0aGlzLmVtaXQoJ3dhcm5pbmcnLCAnZHJvdWdodCcpO1xuICAgICAgICB0aGlzLnNob3dBbGVydCgnQUNVVEUgTlVUUklFTlQgRFJPVUdIVCBcdTIwMTQgUkVDWUNMRSBJRExFIFNUUlVUUyBXSVRIIE9TVEVPQ0xBU1RTIScsICdkcm91Z2h0JywgNS4wKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMuc2hvd0FsZXJ0KCdOVVRSSUVOVCBTVVBQTFkgUkVTVE9SRUQnLCAnaW5mbycsIDIuNCk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gUGFzc2l2ZSByZXNvdXJjZSB0cmlja2xlIChwYXVzZWQgZHVyaW5nIGFjdXRlIGRyb3VnaHQpXG4gICAgaWYgKCF0aGlzLmRyb3VnaHRBY3RpdmUpIHtcbiAgICAgIHRoaXMuY2FsY2l1bSA9IE1hdGgubWluKEVDT05PTVkubWF4Q2FsY2l1bSwgdGhpcy5jYWxjaXVtICsgY3ljbGUuY2FsY2l1bVRyaWNrbGUgKiBjbGFtcGVkRHQpO1xuICAgICAgdGhpcy52aXREID0gTWF0aC5taW4oRUNPTk9NWS5tYXhWaXRELCB0aGlzLnZpdEQgKyBjeWNsZS52aXREVHJpY2tsZSAqIGNsYW1wZWREdCk7XG4gICAgfVxuXG4gICAgLy8gRXZhbHVhdGUgRm9yY2UtVmVjdG9yIHNlZ21lbnQgc3VwcG9ydCAmIHN0cmVzc1xuICAgIGxldCB1bnN1cHBvcnRlZExvYWQgPSAwO1xuICAgIGxldCBzdXBwb3J0ZWRMb2FkID0gMDtcbiAgICBsZXQgdG90YWxXZWlnaHQgPSAwO1xuXG4gICAgZm9yIChjb25zdCBzZWcgb2YgdGhpcy5hY3RpdmVTZWdtZW50cy52YWx1ZXMoKSkge1xuICAgICAgdG90YWxXZWlnaHQgKz0gc2VnLmxvYWRXZWlnaHQ7XG4gICAgICBjb25zdCBzdHJ1dCA9IHRoaXMuc3RydXRzLmdldChzZWcua2V5KTtcbiAgICAgIGlmICghc3RydXQpIHtcbiAgICAgICAgc2VnLnN1cHBvcnRSYXRpbyA9IDA7XG4gICAgICAgIHVuc3VwcG9ydGVkTG9hZCArPSBzZWcubG9hZFdlaWdodDtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIC8vIEFsaWduZWQgc3RydXRzIGdldCArNTAlIGVmZmVjdGl2ZSBsb2FkIGNhcGFjaXR5IVxuICAgICAgICBjb25zdCBsZXZlbE11bHQgPSAxICsgKHN0cnV0LmxldmVsIC0gMSkgKiAwLjQ1O1xuICAgICAgICBjb25zdCBjYXBhY2l0eSA9IChzdHJ1dC5pbnRlZ3JpdHkgLyAxMDApICogbGV2ZWxNdWx0ICogMS41O1xuICAgICAgICBzZWcuc3VwcG9ydFJhdGlvID0gTWF0aC5taW4oMSwgY2FwYWNpdHkgLyBzZWcubG9hZFdlaWdodCk7XG4gICAgICAgIHN1cHBvcnRlZExvYWQgKz0gc2VnLmxvYWRXZWlnaHQgKiBzZWcuc3VwcG9ydFJhdGlvO1xuICAgICAgICB1bnN1cHBvcnRlZExvYWQgKz0gc2VnLmxvYWRXZWlnaHQgKiAoMSAtIHNlZy5zdXBwb3J0UmF0aW8pO1xuXG4gICAgICAgIC8vIFN0cmVzcyAmIGVyb3Npb24gb24gYWxpZ25lZCBzdHJ1dHNcbiAgICAgICAgc3RydXQuYWxpZ25lZCA9IHRydWU7XG4gICAgICAgIHN0cnV0LnN0cmVzcyA9IE1hdGgubWF4KDAuMSwgTWF0aC5taW4oMSwgc2VnLmxvYWRXZWlnaHQgLyBNYXRoLm1heCgwLjQsIGNhcGFjaXR5KSkpO1xuICAgICAgICBjb25zdCBtaWNyb2dyYXZpdHlFcm9zaW9uID1cbiAgICAgICAgICBjeWNsZS5lbnZpcm9ubWVudCA9PT0gJ3NwYWNlJyAmJiB0aGlzLnJlc2lzdFN0YWJpbGl6ZVJlbWFpbmluZyA8PSAwID8gMS44IDogMC4zNTtcbiAgICAgICAgY29uc3QgcmVwYWlyID0gdGhpcy52aXREQm9vc3RSZW1haW5pbmcgPiAwID8gNC41IDogMDtcbiAgICAgICAgc3RydXQuaW50ZWdyaXR5ID0gTWF0aC5tYXgoXG4gICAgICAgICAgMTUsXG4gICAgICAgICAgTWF0aC5taW4oMTAwLCBzdHJ1dC5pbnRlZ3JpdHkgKyAocmVwYWlyIC0gbWljcm9ncmF2aXR5RXJvc2lvbiAqIHN0cnV0LnN0cmVzcykgKiBjbGFtcGVkRHQpXG4gICAgICAgICk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gSWRsZSAvIG1pc2FsaWduZWQgc3RydXRzIHNsb3dseSBhdHJvcGh5IChlc3BlY2lhbGx5IGluIDBHKVxuICAgIGxldCBpZGxlQ291bnQgPSAwO1xuICAgIGZvciAoY29uc3Qgc3RydXQgb2YgdGhpcy5zdHJ1dHMudmFsdWVzKCkpIHtcbiAgICAgIGlmIChzdHJ1dC5mbGFzaFRpbWVyID4gMCkgc3RydXQuZmxhc2hUaW1lciA9IE1hdGgubWF4KDAsIHN0cnV0LmZsYXNoVGltZXIgLSBjbGFtcGVkRHQpO1xuICAgICAgaWYgKCF0aGlzLmFjdGl2ZVNlZ21lbnRzLmhhcyhzdHJ1dC5rZXkpKSB7XG4gICAgICAgIHN0cnV0LmFsaWduZWQgPSBmYWxzZTtcbiAgICAgICAgc3RydXQuc3RyZXNzID0gMC4wNTtcbiAgICAgICAgaWRsZUNvdW50Kys7XG4gICAgICAgIGNvbnN0IGF0cm9waHlSYXRlID0gY3ljbGUuZW52aXJvbm1lbnQgPT09ICdzcGFjZScgPyAzLjIgOiAxLjE7XG4gICAgICAgIHN0cnV0LmludGVncml0eSA9IE1hdGgubWF4KDEyLCBzdHJ1dC5pbnRlZ3JpdHkgLSBhdHJvcGh5UmF0ZSAqIGNsYW1wZWREdCk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gQm9uZSBEZW5zaXR5IGR5bmFtaWNzXG4gICAgY29uc3QgY292ZXJhZ2UgPSB0b3RhbFdlaWdodCA+IDAgPyBzdXBwb3J0ZWRMb2FkIC8gdG90YWxXZWlnaHQgOiAxO1xuICAgIGNvbnN0IGdhcFBlbmFsdHkgPSB0b3RhbFdlaWdodCA+IDAgPyAodW5zdXBwb3J0ZWRMb2FkIC8gdG90YWxXZWlnaHQpICogMi40NSA6IDA7XG4gICAgY29uc3QgZW52RGVjYXkgPVxuICAgICAgY3ljbGUuZW52aXJvbm1lbnQgPT09ICdzcGFjZScgJiYgdGhpcy5yZXNpc3RTdGFiaWxpemVSZW1haW5pbmcgPiAwXG4gICAgICAgID8gY3ljbGUuYmFzZURlbnNpdHlEZWNheSAqIDAuMTVcbiAgICAgICAgOiBjeWNsZS5iYXNlRGVuc2l0eURlY2F5O1xuICAgIGNvbnN0IHZpdERTdXBwb3J0ID0gdGhpcy52aXREQm9vc3RSZW1haW5pbmcgPiAwID8gMS4yNSA6IDA7XG4gICAgY29uc3QgYWxpZ25tZW50R2FpbiA9IGNvdmVyYWdlICogKGN5Y2xlLmVudmlyb25tZW50ID09PSAnc3BhY2UnID8gMS4zNSA6IDEuNzUpO1xuICAgIGNvbnN0IGNsdXR0ZXJEcmFnID0gTWF0aC5tYXgoMCwgaWRsZUNvdW50IC0gNSkgKiAwLjEyO1xuXG4gICAgY29uc3QgZGVuc2l0eURlbHRhID0gKGFsaWdubWVudEdhaW4gKyB2aXREU3VwcG9ydCAtIGVudkRlY2F5IC0gZ2FwUGVuYWx0eSAtIGNsdXR0ZXJEcmFnKSAqIGNsYW1wZWREdDtcbiAgICB0aGlzLmRlbnNpdHkgPSBNYXRoLm1heCgwLCBNYXRoLm1pbigxMDAsIHRoaXMuZGVuc2l0eSArIGRlbnNpdHlEZWx0YSkpO1xuICAgIGlmICh0aGlzLmRlbnNpdHkgPiB0aGlzLnBlYWtEZW5zaXR5KSB0aGlzLnBlYWtEZW5zaXR5ID0gdGhpcy5kZW5zaXR5O1xuXG4gICAgLy8gU2NvcmUgdGlja3MgdXAgc3RlYWRpbHkgd2hlbiBtYWludGFpbmluZyBoZWFsdGh5IGJvbmUgZGVuc2l0eVxuICAgIGlmICh0aGlzLmRlbnNpdHkgPj0gNTApIHtcbiAgICAgIHRoaXMuc2NvcmUgKz0gTWF0aC5yb3VuZCgoY292ZXJhZ2UgKiAxMiArICh0aGlzLmRlbnNpdHkgLyAxMDApICogNikgKiBjbGFtcGVkRHQgKiAyKTtcbiAgICB9XG5cbiAgICAvLyBMb3ctZGVuc2l0eSB0ZWxlbWV0cnkgd2FybmluZ1xuICAgIGlmICh0aGlzLmRlbnNpdHkgPCA0Mikge1xuICAgICAgdGhpcy5sb3dEZW5zaXR5V2FyblRpbWVyIC09IGNsYW1wZWREdDtcbiAgICAgIGlmICh0aGlzLmxvd0RlbnNpdHlXYXJuVGltZXIgPD0gMCkge1xuICAgICAgICB0aGlzLmxvd0RlbnNpdHlXYXJuVGltZXIgPSAzLjI7XG4gICAgICAgIHRoaXMuZW1pdCgnd2FybmluZycsICdsb3ctZGVuc2l0eScpO1xuICAgICAgICBpZiAoIXRoaXMuZHJvdWdodEFjdGl2ZSkge1xuICAgICAgICAgIHRoaXMuc2hvd0FsZXJ0KCdXQVJOSU5HOiBDUklUSUNBTCBCT05FIERFTlNJVFkgXHUyMDE0IFJFSU5GT1JDRSBOT1chJywgJ2NyaXQnLCAyLjQpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gT3JiaXRhbCBNaWNyb21ldGVvcml0ZSBzcGF3bmluZyAmIGRyaWZ0XG4gICAgaWYgKGN5Y2xlLm1ldGVvckludGVydmFsU2VjID4gMCkge1xuICAgICAgdGhpcy5tZXRlb3JTcGF3blRpbWVyIC09IGNsYW1wZWREdDtcbiAgICAgIGlmICh0aGlzLm1ldGVvclNwYXduVGltZXIgPD0gMCAmJiB0aGlzLm1ldGVvcml0ZXMubGVuZ3RoIDwgMykge1xuICAgICAgICB0aGlzLnNwYXduTWV0ZW9yaXRlKCk7XG4gICAgICAgIHRoaXMubWV0ZW9yU3Bhd25UaW1lciA9IGN5Y2xlLm1ldGVvckludGVydmFsU2VjICogKDAuOCArIHRoaXMucmFuZCgpICogMC40KTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICBmb3IgKGxldCBpID0gdGhpcy5tZXRlb3JpdGVzLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCBtID0gdGhpcy5tZXRlb3JpdGVzW2ldO1xuICAgICAgbS5saWZlICs9IGNsYW1wZWREdDtcbiAgICAgIG0ubnggKz0gbS52eCAqIGNsYW1wZWREdDtcbiAgICAgIG0ubnkgKz0gbS52eSAqIGNsYW1wZWREdDtcbiAgICAgIGlmIChtLm55IDwgMC4xMiB8fCBtLm55ID4gMC44OCkgbS52eSAqPSAtMTtcbiAgICAgIGlmIChtLmxpZmUgPj0gbS5tYXhMaWZlIHx8IG0ubnggPCAtMC4xMiB8fCBtLm54ID4gMS4xMikge1xuICAgICAgICB0aGlzLm1ldGVvcml0ZXMuc3BsaWNlKGksIDEpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIEZyYWN0dXJlIGNoZWNrXG4gICAgaWYgKHRoaXMuZGVuc2l0eSA8IEVDT05PTVkuY3JpdGljYWxEZW5zaXR5KSB7XG4gICAgICB0aGlzLnNjcmVlbiA9ICdnYW1lb3Zlcic7XG4gICAgICBpZiAodGhpcy5zY29yZSA+IHRoaXMuaGlnaFNjb3JlKSB0aGlzLmhpZ2hTY29yZSA9IE1hdGguZmxvb3IodGhpcy5zY29yZSk7XG4gICAgICB0aGlzLmVtaXQoJ3NjcmVlbi1jaGFuZ2VkJywgJ2dhbWVvdmVyJyk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgLy8gQ3ljbGUgcHJvZ3Jlc3Npb24gY2hlY2tcbiAgICBpZiAodGhpcy5jeWNsZUVsYXBzZWQgPj0gY3ljbGUuZHVyYXRpb25TZWMpIHtcbiAgICAgIHRoaXMuY3ljbGVFbGFwc2VkID0gMDtcbiAgICAgIHRoaXMuZHJvdWdodEFjdGl2ZSA9IGZhbHNlO1xuICAgICAgdGhpcy5zY29yZSArPSBNYXRoLnJvdW5kKDE4MCArIHRoaXMuZGVuc2l0eSAqIDIuNSk7XG5cbiAgICAgIGlmICh0aGlzLmN5Y2xlSW5kZXggKyAxID49IENZQ0xFUy5sZW5ndGgpIHtcbiAgICAgICAgdGhpcy5zY3JlZW4gPSAndmljdG9yeSc7XG4gICAgICAgIGlmICh0aGlzLnNjb3JlID4gdGhpcy5oaWdoU2NvcmUpIHRoaXMuaGlnaFNjb3JlID0gTWF0aC5mbG9vcih0aGlzLnNjb3JlKTtcbiAgICAgICAgdGhpcy5lbWl0KCdzY3JlZW4tY2hhbmdlZCcsICd2aWN0b3J5Jyk7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cblxuICAgICAgdGhpcy5jeWNsZUluZGV4Kys7XG4gICAgICBjb25zdCBuZXh0ID0gdGhpcy5jdXJyZW50Q3ljbGU7XG4gICAgICB0aGlzLm1ldGVvcml0ZXMgPSBbXTtcbiAgICAgIHRoaXMubWV0ZW9yU3Bhd25UaW1lciA9IG5leHQubWV0ZW9ySW50ZXJ2YWxTZWMgPiAwID8gMS42IDogMDtcbiAgICAgIHRoaXMuY2FsY2l1bSA9IE1hdGgubWluKEVDT05PTVkubWF4Q2FsY2l1bSwgdGhpcy5jYWxjaXVtICsgMTYpO1xuICAgICAgdGhpcy52aXREID0gTWF0aC5taW4oRUNPTk9NWS5tYXhWaXRELCB0aGlzLnZpdEQgKyAxMCk7XG4gICAgICB0aGlzLnJlYnVpbGRBY3RpdmVTZWdtZW50cygpO1xuICAgICAgdGhpcy5lbWl0KCdjeWNsZS1jaGFuZ2VkJywgbmV4dCk7XG5cbiAgICAgIGlmIChuZXh0LmVudmlyb25tZW50ID09PSAnc3BhY2UnKSB7XG4gICAgICAgIHRoaXMuc2hvd0FsZXJ0KFxuICAgICAgICAgIGBDWUNMRSAke25leHQuaW5kZXggKyAxfSBcdTIwMjIgT1JCSVRBTCAwRyBcdTIwMTQgVEFQIE1JQ1JPTUVURU9SSVRFUyAmIFVTRSBIQVJORVNTIWAsXG4gICAgICAgICAgJ2Ryb3VnaHQnLFxuICAgICAgICAgIDUuMFxuICAgICAgICApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy5zaG93QWxlcnQoXG4gICAgICAgICAgYENZQ0xFICR7bmV4dC5pbmRleCArIDF9IFx1MjAyMiAke25leHQudGl0bGUudG9VcHBlckNhc2UoKX0gXHUyMDE0IEZPUkNFIFZFQ1RPUlMgU0hJRlRFRCFgLFxuICAgICAgICAgICdpbmZvJyxcbiAgICAgICAgICA0LjVcbiAgICAgICAgKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBnZXRIdWRTbmFwc2hvdCgpOiBIdWRTbmFwc2hvdCB7XG4gICAgY29uc3QgY3ljbGUgPSB0aGlzLmN1cnJlbnRDeWNsZTtcbiAgICBjb25zdCBwcmltYXJ5TWF4ID1cbiAgICAgIGN5Y2xlLmVudmlyb25tZW50ID09PSAnc3BhY2UnXG4gICAgICAgID8gRUNPTk9NWS5wcmltYXJ5Q29vbGRvd25TcGFjZVxuICAgICAgICA6IEVDT05PTVkucHJpbWFyeUNvb2xkb3duRWFydGg7XG5cbiAgICByZXR1cm4ge1xuICAgICAgc2NyZWVuOiB0aGlzLnNjcmVlbixcbiAgICAgIGRlbnNpdHk6IE1hdGgucm91bmQodGhpcy5kZW5zaXR5KSxcbiAgICAgIHBlYWtEZW5zaXR5OiBNYXRoLnJvdW5kKHRoaXMucGVha0RlbnNpdHkpLFxuICAgICAgY2FsY2l1bTogTWF0aC5mbG9vcih0aGlzLmNhbGNpdW0pLFxuICAgICAgdml0RDogTWF0aC5mbG9vcih0aGlzLnZpdEQpLFxuICAgICAgc2NvcmU6IE1hdGguZmxvb3IodGhpcy5zY29yZSksXG4gICAgICBoaWdoU2NvcmU6IE1hdGguZmxvb3IodGhpcy5oaWdoU2NvcmUpLFxuICAgICAgY3ljbGVJbmRleDogdGhpcy5jeWNsZUluZGV4LFxuICAgICAgdG90YWxDeWNsZXM6IENZQ0xFUy5sZW5ndGgsXG4gICAgICBjeWNsZVRpdGxlOiBjeWNsZS50aXRsZSxcbiAgICAgIGN5Y2xlUHJvZ3Jlc3M6IE1hdGgubWluKDEsIHRoaXMuY3ljbGVFbGFwc2VkIC8gY3ljbGUuZHVyYXRpb25TZWMpLFxuICAgICAgZW52aXJvbm1lbnQ6IGN5Y2xlLmVudmlyb25tZW50LFxuICAgICAgZ3Jhdml0eUxhYmVsOiBjeWNsZS5ncmF2aXR5TGFiZWwsXG4gICAgICB0b29sOiB0aGlzLnRvb2wsXG4gICAgICBkcm91Z2h0QWN0aXZlOiB0aGlzLmRyb3VnaHRBY3RpdmUsXG4gICAgICB2aXREQm9vc3RSZW1haW5pbmc6IHRoaXMudml0REJvb3N0UmVtYWluaW5nLFxuICAgICAgcmVzaXN0U3RhYmlsaXplUmVtYWluaW5nOiB0aGlzLnJlc2lzdFN0YWJpbGl6ZVJlbWFpbmluZyxcbiAgICAgIHN0cnV0Q29zdDogdGhpcy5jdXJyZW50U3RydXRDb3N0LFxuICAgICAgcmVpbmZvcmNlQ29zdDogdGhpcy5jdXJyZW50UmVpbmZvcmNlQ29zdCxcbiAgICAgIGNvb2xkb3duczoge1xuICAgICAgICBwcmltYXJ5OiB0aGlzLmNkUHJpbWFyeSxcbiAgICAgICAgcHJpbWFyeU1heCxcbiAgICAgICAgc2Vjb25kYXJ5OiB0aGlzLmNkU2Vjb25kYXJ5LFxuICAgICAgICBzZWNvbmRhcnlNYXg6IEVDT05PTVkuc2Vjb25kYXJ5Q29vbGRvd24sXG4gICAgICAgIHZpdGQ6IHRoaXMuY2RWaXRELFxuICAgICAgICB2aXRkTWF4OiBFQ09OT01ZLnZpdERDb29sZG93bixcbiAgICAgIH0sXG4gICAgICBhbGVydFRleHQ6IHRoaXMuYWxlcnRUZXh0LFxuICAgICAgYWxlcnRLaW5kOiB0aGlzLmFsZXJ0S2luZCxcbiAgICAgIHN0cnV0c0J1aWx0OiB0aGlzLnN0cnV0c0J1aWx0LFxuICAgICAgc3RydXRzRGlzc29sdmVkOiB0aGlzLnN0cnV0c0Rpc3NvbHZlZCxcbiAgICAgIG1ldGVvcnNJbnRlcmNlcHRlZDogdGhpcy5tZXRlb3JzSW50ZXJjZXB0ZWQsXG4gICAgfTtcbiAgfVxufVxuIl0sCiAgIm1hcHBpbmdzIjogIjs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7QUFBQTtBQUFBO0FBQUEsYUFBTyxVQUFVLFdBQVc7QUFBQTtBQUFBOzs7QUNBNUI7QUFBQTtBQUFBO0FBRUEsVUFBSSxNQUFNLE9BQU8sVUFBVTtBQUEzQixVQUNJLFNBQVM7QUFTYixlQUFTLFNBQVM7QUFBQSxNQUFDO0FBU25CLFVBQUksT0FBTyxRQUFRO0FBQ2pCLGVBQU8sWUFBWSx1QkFBTyxPQUFPLElBQUk7QUFNckMsWUFBSSxDQUFDLElBQUksT0FBTyxFQUFFLFVBQVcsVUFBUztBQUFBLE1BQ3hDO0FBV0EsZUFBUyxHQUFHLElBQUksU0FBUyxNQUFNO0FBQzdCLGFBQUssS0FBSztBQUNWLGFBQUssVUFBVTtBQUNmLGFBQUssT0FBTyxRQUFRO0FBQUEsTUFDdEI7QUFhQSxlQUFTLFlBQVksU0FBUyxPQUFPLElBQUksU0FBUyxNQUFNO0FBQ3RELFlBQUksT0FBTyxPQUFPLFlBQVk7QUFDNUIsZ0JBQU0sSUFBSSxVQUFVLGlDQUFpQztBQUFBLFFBQ3ZEO0FBRUEsWUFBSSxXQUFXLElBQUksR0FBRyxJQUFJLFdBQVcsU0FBUyxJQUFJLEdBQzlDLE1BQU0sU0FBUyxTQUFTLFFBQVE7QUFFcEMsWUFBSSxDQUFDLFFBQVEsUUFBUSxHQUFHLEVBQUcsU0FBUSxRQUFRLEdBQUcsSUFBSSxVQUFVLFFBQVE7QUFBQSxpQkFDM0QsQ0FBQyxRQUFRLFFBQVEsR0FBRyxFQUFFLEdBQUksU0FBUSxRQUFRLEdBQUcsRUFBRSxLQUFLLFFBQVE7QUFBQSxZQUNoRSxTQUFRLFFBQVEsR0FBRyxJQUFJLENBQUMsUUFBUSxRQUFRLEdBQUcsR0FBRyxRQUFRO0FBRTNELGVBQU87QUFBQSxNQUNUO0FBU0EsZUFBUyxXQUFXLFNBQVMsS0FBSztBQUNoQyxZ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QWEsSUFBSSxhQUFhO0FBQUEsVUFDOUIsTUFBTSxJQUFJO0FBQUEsVUFDVixlQUFlLElBQUk7QUFBQSxVQUNuQixRQUFRLEVBQUUsR0FBRyxLQUFLLEdBQUcsS0FBSyxNQUFNLElBQUksS0FBSztBQUFBLFFBQzNDO0FBQUEsTUFDRjtBQUFBLE1BQ0EsSUFBSSxTQUFpQjtBQUNuQixjQUFNLFFBQVEsS0FBSyxJQUFJLEdBQUcsS0FBSyxLQUFLLFVBQVUsRUFBRSxDQUFDO0FBQ2pELGNBQU0sS0FBSyxVQUFVO0FBQ3JCLGlCQUFTLElBQUksR0FBRyxJQUFJLE9BQU8sS0FBSztBQUM5QixjQUFJLEtBQUssRUFBRTtBQUFBLFFBQ2I7QUFDQSxZQUFJLE9BQU8sSUFBSSxlQUFlLENBQUM7QUFBQSxNQUNqQztBQUFBLE1BQ0EsUUFBUTtBQUNOLFlBQUksU0FBUztBQUFBLE1BQ2Y7QUFBQSxNQUNBLFNBQVM7QUFDUCxZQUFJLFNBQVM7QUFBQSxNQUNmO0FBQUEsTUFDQSxRQUFRO0FBQ04sa0JBQVU7QUFBQSxNQUNaO0FBQUEsTUFDQSxVQUFVO0FBQ1Isb0JBQVk7QUFBQSxNQUNkO0FBQUEsSUFDRjtBQUVBLFdBQU8sT0FBTztBQUFBLEVBQ2hCO0FBRUEsT0FBSyxVQUFVOyIsCiAgIm5hbWVzIjogWyJFdmVudEVtaXR0ZXIiLCAiaW1wb3J0X3BoYXNlciIsICJQaGFzZXIiLCAiZWRnZSIsICJFdmVudEVtaXR0ZXIiLCAiY29zdCIsICJtIiwgIlBoYXNlciJdCn0K
