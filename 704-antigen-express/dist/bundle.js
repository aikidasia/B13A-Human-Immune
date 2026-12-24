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

  // ../tmp/pf-build-phaser-shim-1IgciH/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-1IgciH/phaser-global-shim.cjs"(exports, module) {
      module.exports = globalThis.Phaser;
    }
  });

  // src/main.ts
  var import_phaser2 = __toESM(require_phaser_global_shim());

  // src/scenes/GameScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());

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
  var AUDIO_TRACKS = {
    bgm: "assets/audio/bgm_lymph_rush.mp3",
    pickup: "assets/audio/sfx_pickup.wav",
    dash: "assets/audio/sfx_dash.wav",
    surge: "assets/audio/sfx_surge.wav",
    decoy_hit: "assets/audio/sfx_decoy_hit.wav",
    delivery: "assets/audio/sfx_delivery.wav",
    mismatch: "assets/audio/sfx_mismatch.wav",
    reset: "assets/audio/sfx_reset.wav",
    upgrade: "assets/audio/sfx_upgrade.wav",
    click: "assets/audio/sfx_click.wav",
    clear: "assets/audio/sfx_clear.wav"
  };
  var GameAudio = class {
    mgr;
    loaded = false;
    loadingPromise = null;
    bgmStarted = false;
    constructor() {
      this.mgr = createAudio({
        bgmVolume: 0.36,
        sfxVolume: 0.65,
        muteStorageKey: "antigen_express_muted",
        defaultSfxMinGapMs: 45
      });
    }
    unlockAndStartBgm() {
      this.mgr.unlock();
      if (!this.loadingPromise) {
        this.loadingPromise = this.mgr.load(AUDIO_TRACKS).then(() => {
          this.loaded = true;
          if (!this.bgmStarted) {
            this.bgmStarted = true;
            this.mgr.playBgm("bgm", { loop: true, volume: 0.42, fadeMs: 600 });
          }
        });
      } else if (this.loaded && !this.bgmStarted) {
        this.bgmStarted = true;
        this.mgr.playBgm("bgm", { loop: true, volume: 0.42, fadeMs: 400 });
      }
    }
    playSfx(key, opts) {
      if (!this.loaded) return;
      this.mgr.playSfx(key, {
        volume: opts?.volume ?? 0.72,
        rate: opts?.rate ?? 1,
        jitter: opts?.jitter ?? 0.05
      });
    }
    toggleMute() {
      this.mgr.toggleMute();
      return this.mgr.isMuted();
    }
    isMuted() {
      return this.mgr.isMuted();
    }
    dispose() {
      this.mgr.dispose();
    }
  };

  // src/config.ts
  var WORLD_W = 2360;
  var WORLD_H = 1280;
  var WOUND_HUB = {
    id: "wound",
    x: 250,
    y: 640,
    radius: 175
  };
  var LYMPH_HUB = {
    id: "lymph",
    x: 2070,
    y: 640,
    radius: 215
  };
  var HUBS = [WOUND_HUB, LYMPH_HUB];
  var VESSEL_SEGMENTS = [
    // Upper Highway (Top Branch) - brisk tailwind
    { id: "top_1", ax: 250, ay: 640, bx: 680, by: 250, width: 112, flowSpeed: 72, branch: "top" },
    { id: "top_2", ax: 680, ay: 250, bx: 1180, by: 210, width: 110, flowSpeed: 84, branch: "top", canBlock: true },
    { id: "top_3", ax: 1180, ay: 210, bx: 1650, by: 265, width: 110, flowSpeed: 78, branch: "top", canBlock: true },
    { id: "top_4", ax: 1650, ay: 265, bx: 2070, by: 640, width: 112, flowSpeed: 74, branch: "top" },
    // Central Express (Mid Branch) - direct, high-speed pulsing conduit
    { id: "mid_1", ax: 250, ay: 640, bx: 840, by: 640, width: 118, flowSpeed: 64, branch: "mid" },
    { id: "mid_2", ax: 840, ay: 640, bx: 1470, by: 640, width: 116, flowSpeed: 90, branch: "mid", canBlock: true },
    { id: "mid_3", ax: 1470, ay: 640, bx: 2070, by: 640, width: 118, flowSpeed: 70, branch: "mid" },
    // Lower Capillary (Bot Branch) - wider scenic route with reverse-eddy challenge on one segment
    { id: "bot_1", ax: 250, ay: 640, bx: 690, by: 1020, width: 116, flowSpeed: 58, branch: "bot" },
    { id: "bot_2", ax: 690, ay: 1020, bx: 1190, by: 1065, width: 116, flowSpeed: 68, branch: "bot", canBlock: true },
    { id: "bot_3", ax: 1190, ay: 1065, bx: 1660, by: 1010, width: 116, flowSpeed: 72, branch: "bot", canBlock: true },
    { id: "bot_4", ax: 1660, ay: 1010, bx: 2070, by: 640, width: 116, flowSpeed: 64, branch: "bot" },
    // Cross-Connector Bypasses (allow agile rerouting around inflammation roadblocks)
    { id: "cross_1", ax: 680, ay: 250, bx: 840, by: 640, width: 96, flowSpeed: 32, branch: "cross" },
    { id: "cross_2", ax: 840, ay: 640, bx: 690, by: 1020, width: 96, flowSpeed: -28, branch: "cross" },
    { id: "cross_3", ax: 1650, ay: 265, bx: 1470, by: 640, width: 96, flowSpeed: -30, branch: "cross" },
    { id: "cross_4", ax: 1470, ay: 640, bx: 1660, by: 1010, width: 96, flowSpeed: 34, branch: "cross" },
    { id: "cross_5", ax: 1180, ay: 210, bx: 1190, by: 640, width: 92, flowSpeed: 24, branch: "cross" },
    { id: "cross_6", ax: 1190, ay: 640, bx: 1190, by: 1065, width: 92, flowSpeed: -24, branch: "cross" }
  ];
  var ANTIGEN_DEFS = {
    triangle: {
      shape: "triangle",
      label: "TRIANGLE",
      code: "Spike-Alpha",
      colorHex: "#22e5ff",
      colorNum: 2287103,
      glowNum: 8319999
    },
    hexagon: {
      shape: "hexagon",
      label: "HEXAGON",
      code: "Capsid-Beta",
      colorHex: "#ffbe2e",
      colorNum: 16760366,
      glowNum: 16769156
    },
    diamond: {
      shape: "diamond",
      label: "DIAMOND",
      code: "RNA-Gamma",
      colorHex: "#ff4fd8",
      colorNum: 16732120,
      glowNum: 16752363
    },
    star: {
      shape: "star",
      label: "STAR",
      code: "Envelope-Delta",
      colorHex: "#6bff4f",
      colorNum: 7077711,
      glowNum: 12058536
    }
  };
  var UPGRADE_CATALOG = [
    {
      id: "speed",
      name: "Flagella Thrusters",
      description: "+12% base courier cruising speed through all vessels.",
      maxLevel: 5,
      baseCost: 40,
      costStep: 35
    },
    {
      id: "dash",
      name: "Cytokine Dash",
      description: "Longer boost burst & 15% faster dash recharge.",
      maxLevel: 5,
      baseCost: 45,
      costStep: 40
    },
    {
      id: "surge",
      name: "Pathway Surge",
      description: "Stronger emerald fluid surges & higher surge top speed.",
      maxLevel: 4,
      baseCost: 55,
      costStep: 45
    },
    {
      id: "shield",
      name: "Membrane Shield",
      description: "Reduces viral decoy stun & knockback by 20% per level.",
      maxLevel: 4,
      baseCost: 50,
      costStep: 45
    },
    {
      id: "timer",
      name: "Lymph Efficiency",
      description: "+4 seconds extra infection timer on every wave.",
      maxLevel: 4,
      baseCost: 60,
      costStep: 50
    }
  ];
  function getUpgradeCost(def, currentLevel) {
    return def.baseCost + currentLevel * def.costStep;
  }
  function getWaveConfig(wave) {
    const shapes = wave >= 3 ? ["triangle", "hexagon", "diamond", "star"] : ["triangle", "hexagon", "diamond"];
    return {
      wave,
      deliveriesNeeded: Math.min(2 + Math.floor((wave + 1) / 2), 6),
      baseTime: Math.max(28, 42 - (wave - 1) * 1.5),
      decoyCount: Math.min(6 + wave * 2, 16),
      antibodyCount: Math.min(2 + Math.floor(wave / 2), 5),
      shapes,
      blockInterval: Math.max(5.5, 9.5 - wave * 0.45),
      surgeInterval: Math.max(5, 8.5 - wave * 0.35)
    };
  }

  // src/geometry.ts
  function projectToSegment(px, py, ax, ay, bx, by) {
    const vx = bx - ax;
    const vy = by - ay;
    const lenSq = vx * vx + vy * vy;
    const length = Math.sqrt(lenSq) || 1;
    let t = ((px - ax) * vx + (py - ay) * vy) / (lenSq || 1);
    if (t < 0) t = 0;
    else if (t > 1) t = 1;
    const cx = ax + vx * t;
    const cy = ay + vy * t;
    const dx = px - cx;
    const dy = py - cy;
    return {
      dist: Math.sqrt(dx * dx + dy * dy),
      t,
      cx,
      cy,
      dirX: vx / length,
      dirY: vy / length,
      length
    };
  }
  function constrainToNetwork(x, y, entityRadius, blockedSegmentIds) {
    let px = x;
    let py = y;
    let hitBlock = false;
    for (const seg of VESSEL_SEGMENTS) {
      if (!blockedSegmentIds.has(seg.id)) continue;
      const midX = (seg.ax + seg.bx) * 0.5;
      const midY = (seg.ay + seg.by) * 0.5;
      const blockRadius = seg.width * 0.58 + entityRadius;
      const dx = px - midX;
      const dy = py - midY;
      const d = Math.hypot(dx, dy);
      if (d < blockRadius) {
        hitBlock = true;
        const push = blockRadius - d + 1.5;
        if (d > 1e-3) {
          px += dx / d * push;
          py += dy / d * push;
        } else {
          const vx = seg.ax - seg.bx;
          const vy = seg.ay - seg.by;
          const vl = Math.hypot(vx, vy) || 1;
          px += vx / vl * push;
          py += vy / vl * push;
        }
      }
    }
    let bestSignedDist = Infinity;
    let bestSnapX = px;
    let bestSnapY = py;
    for (const hub of HUBS) {
      const dx = px - hub.x;
      const dy = py - hub.y;
      const d = Math.hypot(dx, dy);
      const maxR = Math.max(12, hub.radius - entityRadius);
      const signed = d - maxR;
      if (signed <= 0) {
        return { x: px, y: py, hitWall: false, hitBlock };
      }
      if (signed < bestSignedDist) {
        bestSignedDist = signed;
        const scale = d > 1e-3 ? maxR / d : 0;
        bestSnapX = hub.x + dx * scale;
        bestSnapY = hub.y + dy * scale;
      }
    }
    for (const seg of VESSEL_SEGMENTS) {
      const proj = projectToSegment(px, py, seg.ax, seg.ay, seg.bx, seg.by);
      const maxR = Math.max(12, seg.width * 0.5 - entityRadius);
      const signed = proj.dist - maxR;
      if (signed <= 0) {
        return { x: px, y: py, hitWall: false, hitBlock };
      }
      if (signed < bestSignedDist) {
        bestSignedDist = signed;
        const dx = px - proj.cx;
        const dy = py - proj.cy;
        const scale = proj.dist > 1e-3 ? maxR / proj.dist : 0;
        bestSnapX = proj.cx + dx * scale;
        bestSnapY = proj.cy + dy * scale;
      }
    }
    return { x: bestSnapX, y: bestSnapY, hitWall: true, hitBlock };
  }
  function sampleFlowAt(x, y, surgeBranch, surgeBoostMult) {
    let bestSeg = null;
    let bestDist = Infinity;
    let bestDirX = 0;
    let bestDirY = 0;
    for (const seg of VESSEL_SEGMENTS) {
      const proj = projectToSegment(x, pyOrZero(y), seg.ax, seg.ay, seg.bx, seg.by);
      if (proj.dist <= seg.width * 0.56 && proj.dist < bestDist) {
        bestDist = proj.dist;
        bestSeg = seg;
        bestDirX = proj.dirX;
        bestDirY = proj.dirY;
      }
    }
    if (!bestSeg) {
      return { fx: 0, fy: 0, inSurge: false, segment: null };
    }
    const inSurge = surgeBranch !== null && bestSeg.branch === surgeBranch;
    const speed = inSurge ? Math.abs(bestSeg.flowSpeed) * surgeBoostMult : bestSeg.flowSpeed;
    const sign = inSurge ? 1 : Math.sign(bestSeg.flowSpeed) || 1;
    return {
      fx: bestDirX * Math.abs(speed) * sign,
      fy: bestDirY * Math.abs(speed) * sign,
      inSurge,
      segment: bestSeg
    };
  }
  function pyOrZero(v) {
    return Number.isFinite(v) ? v : 0;
  }

  // src/storage.ts
  var SAVE_KEY = "antigen_express_save_v1";
  var DEFAULT_UPGRADES = {
    speed: 0,
    dash: 0,
    surge: 0,
    shield: 0,
    timer: 0
  };
  var DEFAULT_SAVE = {
    schemaVersion: 1,
    intel: 0,
    highScore: 0,
    bestWave: 1,
    totalDeliveries: 0,
    upgrades: { ...DEFAULT_UPGRADES }
  };
  function clampInt(val, fallback, min = 0, max = 999999) {
    if (typeof val !== "number" || !Number.isFinite(val)) return fallback;
    return Math.max(min, Math.min(max, Math.floor(val)));
  }
  async function loadProgress() {
    try {
      const raw = await loadState(SAVE_KEY, DEFAULT_SAVE);
      if (!raw || typeof raw !== "object") {
        return { ...DEFAULT_SAVE, upgrades: { ...DEFAULT_UPGRADES } };
      }
      const u = raw.upgrades && typeof raw.upgrades === "object" ? raw.upgrades : {};
      return {
        schemaVersion: 1,
        intel: clampInt(raw.intel, 0, 0, 999999),
        highScore: clampInt(raw.highScore, 0, 0, 9999999),
        bestWave: clampInt(raw.bestWave, 1, 1, 999),
        totalDeliveries: clampInt(raw.totalDeliveries, 0, 0, 999999),
        upgrades: {
          speed: clampInt(u.speed, 0, 0, 5),
          dash: clampInt(u.dash, 0, 0, 5),
          surge: clampInt(u.surge, 0, 0, 4),
          shield: clampInt(u.shield, 0, 0, 4),
          timer: clampInt(u.timer, 0, 0, 4)
        }
      };
    } catch {
      return { ...DEFAULT_SAVE, upgrades: { ...DEFAULT_UPGRADES } };
    }
  }
  async function saveProgress(data) {
    try {
      await saveState(SAVE_KEY, data);
    } catch {
    }
  }
  function bindAutoSave(getSnapshot) {
    return registerAutoSave(() => getSnapshot(), {
      intervalMs: 12e3,
      key: SAVE_KEY
    });
  }

  // src/ui.ts
  var GameUI = class {
    constructor(handlers) {
      this.handlers = handlers;
      this.titleOverlay = document.getElementById("title-overlay");
      this.upgradeOverlay = document.getElementById("upgrade-overlay");
      this.pauseOverlay = document.getElementById("pause-overlay");
      this.resetFlash = document.getElementById("reset-flash");
      this.touchControls = document.getElementById("touch-controls");
      this.stickZone = document.getElementById("touch-stick-zone");
      this.stickBase = document.getElementById("stick-base");
      this.stickKnob = document.getElementById("stick-knob");
      this.dashBtn = document.getElementById("touch-dash-btn");
      this.btnStart = document.getElementById("btn-start");
      this.btnLabContinue = document.getElementById("btn-lab-continue");
      this.btnResume = document.getElementById("btn-resume");
      this.btnPauseLab = document.getElementById("btn-pause-lab");
      this.btnPauseRestart = document.getElementById("btn-pause-restart");
      this.btnPauseMute = document.getElementById("btn-pause-mute");
      this.titleControls = document.getElementById("title-controls");
      this.labTitle = document.getElementById("lab-title");
      this.labSubtitle = document.getElementById("lab-subtitle");
      this.labIntel = document.getElementById("lab-intel");
      this.labStats = document.getElementById("lab-stats");
      this.upgradeGrid = document.getElementById("upgrade-grid");
      this.isCoarsePointer = window.matchMedia?.("(pointer: coarse)")?.matches || "ontouchstart" in window;
      if (this.isCoarsePointer) {
        this.titleControls.textContent = "Drag Left Side to Steer \u2022 Tap DASH Button to Boost";
      }
      this.btnStart.disabled = true;
      this.btnStart.addEventListener("click", () => this.handlers.onStart());
      this.btnLabContinue.addEventListener("click", () => this.handlers.onContinueFromLab());
      this.btnResume.addEventListener("click", () => this.handlers.onResume());
      this.btnPauseLab.addEventListener("click", () => this.handlers.onOpenLabFromPause());
      this.btnPauseRestart.addEventListener("click", () => this.handlers.onRestartWave());
      this.btnPauseMute.addEventListener("click", () => {
        const muted = this.handlers.onToggleMute();
        this.updateMuteLabel(muted);
      });
      this.setupTouchControls();
    }
    handlers;
    titleOverlay;
    upgradeOverlay;
    pauseOverlay;
    resetFlash;
    touchControls;
    stickZone;
    stickBase;
    stickKnob;
    dashBtn;
    btnStart;
    btnLabContinue;
    btnResume;
    btnPauseLab;
    btnPauseRestart;
    btnPauseMute;
    titleControls;
    labTitle;
    labSubtitle;
    labIntel;
    labStats;
    upgradeGrid;
    touch = { moveX: 0, moveY: 0, dashPressed: false };
    isCoarsePointer;
    activeTouchId = null;
    stickOriginX = 0;
    stickOriginY = 0;
    resetTimer = null;
    setReady() {
      this.btnStart.disabled = false;
    }
    updateMuteLabel(muted) {
      this.btnPauseMute.textContent = muted ? "SOUND: OFF" : "SOUND: ON";
    }
    showTitle() {
      this.titleOverlay.classList.remove("ui-hidden");
      this.upgradeOverlay.classList.add("ui-hidden");
      this.pauseOverlay.classList.add("ui-hidden");
      this.setTouchVisible(false);
    }
    showPlaying() {
      this.titleOverlay.classList.add("ui-hidden");
      this.upgradeOverlay.classList.add("ui-hidden");
      this.pauseOverlay.classList.add("ui-hidden");
      this.setTouchVisible(this.isCoarsePointer);
    }
    showPause(muted) {
      this.updateMuteLabel(muted);
      this.pauseOverlay.classList.remove("ui-hidden");
      this.upgradeOverlay.classList.add("ui-hidden");
      this.setTouchVisible(false);
    }
    showUpgradeLab(save, opts) {
      this.titleOverlay.classList.add("ui-hidden");
      this.pauseOverlay.classList.add("ui-hidden");
      this.upgradeOverlay.classList.remove("ui-hidden");
      this.setTouchVisible(false);
      this.labTitle.textContent = opts.waveCleared ? `WAVE ${opts.wave} CLEARED \u2014 UPGRADE LAB` : "LYMPH NODE UPGRADE LAB";
      this.labSubtitle.textContent = opts.waveCleared ? "Adaptive immunity activated! Upgrade your Dendritic Cell for the next outbreak." : "Spend Intel Points on pathway surges and courier efficiency upgrades.";
      this.labStats.textContent = `Score: ${opts.score.toLocaleString()} \u2022 Best Wave: ${save.bestWave}`;
      this.btnLabContinue.textContent = opts.waveCleared ? `START WAVE ${opts.wave + 1}` : "RESUME RUN";
      this.renderUpgrades(save);
    }
    renderUpgrades(save) {
      this.labIntel.textContent = String(save.intel);
      this.upgradeGrid.innerHTML = "";
      for (const def of UPGRADE_CATALOG) {
        const lvl = save.upgrades[def.id];
        const maxed = lvl >= def.maxLevel;
        const cost = getUpgradeCost(def, lvl);
        const canAfford = !maxed && save.intel >= cost;
        const card = document.createElement("div");
        card.className = "upgrade-card";
        const top = document.createElement("div");
        top.className = "upgrade-card-top";
        const nameEl = document.createElement("div");
        nameEl.className = "upgrade-name";
        nameEl.textContent = def.name;
        const lvlEl = document.createElement("div");
        lvlEl.className = "upgrade-lvl";
        lvlEl.textContent = maxed ? "MAX" : `LV ${lvl}/${def.maxLevel}`;
        top.append(nameEl, lvlEl);
        const descEl = document.createElement("div");
        descEl.className = "upgrade-desc";
        descEl.textContent = def.description;
        const pips = document.createElement("div");
        pips.className = "upgrade-pips";
        for (let i = 0; i < def.maxLevel; i++) {
          const pip = document.createElement("div");
          pip.className = i < lvl ? "pip filled" : "pip";
          pips.appendChild(pip);
        }
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "btn-buy";
        btn.disabled = !canAfford;
        btn.textContent = maxed ? "MAXED OUT" : `UPGRADE (${cost} INTEL)`;
        btn.addEventListener("click", () => this.handlers.onBuyUpgrade(def.id));
        card.append(top, descEl, pips, btn);
        this.upgradeGrid.appendChild(card);
      }
    }
    flashReset(durationMs = 500) {
      this.resetFlash.classList.add("active");
      if (this.resetTimer !== null) {
        window.clearTimeout(this.resetTimer);
      }
      this.resetTimer = window.setTimeout(() => {
        this.resetFlash.classList.remove("active");
        this.resetTimer = null;
      }, durationMs);
    }
    setTouchVisible(visible) {
      if (visible) {
        this.touchControls.classList.remove("ui-hidden");
      } else {
        this.touchControls.classList.add("ui-hidden");
        this.resetStick();
      }
    }
    consumeTouchDash() {
      if (this.touch.dashPressed) {
        this.touch.dashPressed = false;
        return true;
      }
      return false;
    }
    resetStick() {
      this.activeTouchId = null;
      this.touch.moveX = 0;
      this.touch.moveY = 0;
      this.stickBase.style.display = "none";
      this.stickKnob.style.left = "50%";
      this.stickKnob.style.top = "50%";
    }
    setupTouchControls() {
      const maxRadius = 42;
      this.stickZone.addEventListener(
        "pointerdown",
        (e) => {
          this.isCoarsePointer = true;
          if (this.activeTouchId !== null) return;
          this.activeTouchId = e.pointerId;
          this.stickZone.setPointerCapture(e.pointerId);
          this.stickOriginX = e.clientX;
          this.stickOriginY = e.clientY;
          this.stickBase.style.left = `${e.clientX}px`;
          this.stickBase.style.top = `${e.clientY}px`;
          this.stickBase.style.display = "block";
          this.stickKnob.style.left = "50%";
          this.stickKnob.style.top = "50%";
        },
        { passive: true }
      );
      this.stickZone.addEventListener(
        "pointermove",
        (e) => {
          if (e.pointerId !== this.activeTouchId) return;
          const dx = e.clientX - this.stickOriginX;
          const dy = e.clientY - this.stickOriginY;
          const dist = Math.hypot(dx, dy);
          const clamped = Math.min(dist, maxRadius);
          const angle = Math.atan2(dy, dx);
          const ox = dist > 1e-3 ? Math.cos(angle) * clamped : 0;
          const oy = dist > 1e-3 ? Math.sin(angle) * clamped : 0;
          this.touch.moveX = ox / maxRadius;
          this.touch.moveY = oy / maxRadius;
          this.stickKnob.style.left = `${54 + ox}px`;
          this.stickKnob.style.top = `${54 + oy}px`;
        },
        { passive: true }
      );
      const endStick = (e) => {
        if (e.pointerId !== this.activeTouchId) return;
        this.resetStick();
      };
      this.stickZone.addEventListener("pointerup", endStick);
      this.stickZone.addEventListener("pointercancel", endStick);
      this.dashBtn.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        this.touch.dashPressed = true;
      });
    }
  };

  // src/scenes/GameScene.ts
  var GameScene = class extends import_phaser.default.Scene {
    audio;
    ui;
    saveData = { ...DEFAULT_SAVE, upgrades: { ...DEFAULT_UPGRADES } };
    unsubAutoSave = null;
    // Screen & run state
    screen = "title";
    wave = 1;
    score = 0;
    deliveries = 0;
    deliveriesNeeded = 3;
    timeLeft = 42;
    maxTime = 42;
    resets = 0;
    waveClearedPending = false;
    resetLockTimer = 0;
    elapsed = 0;
    // Player state
    playerX = WOUND_HUB.x;
    playerY = WOUND_HUB.y;
    playerVx = 0;
    playerVy = 0;
    playerAngle = 0;
    carrying = null;
    dashEnergy = 1;
    // 0..1
    dashActiveTimer = 0;
    stunTimer = 0;
    invulnTimer = 0;
    mismatchCooldown = 0;
    lastInSurge = false;
    // Dynamic world events
    activeBlocks = [];
    nextBlockTimer = 6.5;
    surgeBranch = null;
    surgeTimer = 0;
    nextSurgeTimer = 5.5;
    // Display objects
    bgTile;
    networkBaseGfx;
    networkDynGfx;
    woundSprite;
    lymphSprite;
    playerSprite;
    carriedBadgeGfx;
    fxGfx;
    pickups = [];
    helperCells = [];
    spectators = [];
    decoys = [];
    antibodies = [];
    chevrons = [];
    floatingTexts = [];
    sparks = [];
    // Canvas HUD (scrollFactor 0)
    hudContainer;
    hudPanelGfx;
    hudTimerText;
    hudWaveText;
    hudScoreText;
    hudIntelText;
    hudCarryLabel;
    hudCarrySub;
    hudEventText;
    hudDashLabel;
    hudBtnLab;
    hudBtnPause;
    hudBtnMute;
    hudMuteLabel;
    minimapGfx;
    navArrowGfx;
    // Input keys
    cursors;
    keyW;
    keyA;
    keyS;
    keyD;
    keySpace;
    keyShift;
    keyP;
    keyEsc;
    keyM;
    keyU;
    prevGamepadDash = false;
    // Layout bounds
    viewW = 1280;
    viewH = 720;
    constructor() {
      super("GameScene");
    }
    preload() {
      this.load.image("tissue_bg", "assets/backgrounds/tissue_bg.png");
      this.load.image("dendritic_cell", "assets/sprites/dendritic_cell.png");
      this.load.image("viral_decoy", "assets/sprites/viral_decoy.png");
      this.load.image("antibody_patrol", "assets/sprites/antibody_patrol.png");
      this.load.image("helper_tcell", "assets/sprites/helper_tcell.png");
      this.load.image("wound_site", "assets/sprites/wound_site.png");
      this.load.image("lymph_node", "assets/sprites/lymph_node.png");
    }
    create() {
      this.screen = "title";
      this.wave = 1;
      this.score = 0;
      this.deliveries = 0;
      this.resets = 0;
      this.carrying = null;
      this.waveClearedPending = false;
      this.resetLockTimer = 0;
      this.elapsed = 0;
      this.activeBlocks = [];
      this.surgeBranch = null;
      this.surgeTimer = 0;
      this.pickups = [];
      this.helperCells = [];
      this.spectators = [];
      this.decoys = [];
      this.antibodies = [];
      this.chevrons = [];
      this.floatingTexts = [];
      this.sparks = [];
      this.audio = new GameAudio();
      this.ui = new GameUI({
        onStart: () => this.startGame(),
        onBuyUpgrade: (id) => this.buyUpgrade(id),
        onContinueFromLab: () => this.continueFromLab(),
        onResume: () => this.resumeGame(),
        onOpenLabFromPause: () => this.openLab(false),
        onRestartWave: () => {
          this.audio.playSfx("click");
          this.startWave(this.wave);
          this.screen = "playing";
          this.ui.showPlaying();
        },
        onToggleMute: () => this.toggleMute()
      });
      loadProgress().then((loaded) => {
        this.saveData = loaded;
        this.unsubAutoSave = bindAutoSave(() => this.saveData);
      });
      this.cameras.main.setBounds(0, 0, WORLD_W, WORLD_H);
      this.bgTile = this.add.tileSprite(WORLD_W * 0.5, WORLD_H * 0.5, WORLD_W, WORLD_H, "tissue_bg").setDepth(0).setTint(8963262);
      this.networkBaseGfx = this.add.graphics().setDepth(2);
      this.drawStaticNetwork();
      this.networkDynGfx = this.add.graphics().setDepth(4);
      this.initFlowChevrons();
      this.woundSprite = this.add.image(WOUND_HUB.x, WOUND_HUB.y, "wound_site").setDisplaySize(230, 230).setDepth(5).setAlpha(0.92);
      this.lymphSprite = this.add.image(LYMPH_HUB.x, LYMPH_HUB.y, "lymph_node").setDisplaySize(270, 270).setDepth(5).setAlpha(0.9);
      this.add.text(WOUND_HUB.x, WOUND_HUB.y - 148, "WOUND SITE", {
        fontFamily: "ChakraPetch",
        fontSize: "20px",
        fontStyle: "bold",
        color: "#ff9b85",
        stroke: "#04141a",
        strokeThickness: 5
      }).setOrigin(0.5).setDepth(6);
      this.add.text(LYMPH_HUB.x, LYMPH_HUB.y - 188, "LYMPH NODE HQ", {
        fontFamily: "ChakraPetch",
        fontSize: "22px",
        fontStyle: "bold",
        color: "#6effcb",
        stroke: "#04141a",
        strokeThickness: 5
      }).setOrigin(0.5).setDepth(6);
      this.createSpectators();
      this.playerSprite = this.add.image(this.playerX, this.playerY, "dendritic_cell").setDisplaySize(76, 76).setDepth(15);
      this.carriedBadgeGfx = this.add.graphics().setDepth(16);
      this.fxGfx = this.add.graphics().setDepth(18);
      this.startWave(1);
      this.cameras.main.centerOn(980, 640);
      this.createHud();
      const kb = this.input.keyboard;
      this.cursors = kb.createCursorKeys();
      this.keyW = kb.addKey(import_phaser.default.Input.Keyboard.KeyCodes.W);
      this.keyA = kb.addKey(import_phaser.default.Input.Keyboard.KeyCodes.A);
      this.keyS = kb.addKey(import_phaser.default.Input.Keyboard.KeyCodes.S);
      this.keyD = kb.addKey(import_phaser.default.Input.Keyboard.KeyCodes.D);
      this.keySpace = kb.addKey(import_phaser.default.Input.Keyboard.KeyCodes.SPACE);
      this.keyShift = kb.addKey(import_phaser.default.Input.Keyboard.KeyCodes.SHIFT);
      this.keyP = kb.addKey(import_phaser.default.Input.Keyboard.KeyCodes.P);
      this.keyEsc = kb.addKey(import_phaser.default.Input.Keyboard.KeyCodes.ESC);
      this.keyM = kb.addKey(import_phaser.default.Input.Keyboard.KeyCodes.M);
      this.keyU = kb.addKey(import_phaser.default.Input.Keyboard.KeyCodes.U);
      kb.on("keydown-P", () => this.togglePause());
      kb.on("keydown-ESC", () => this.togglePause());
      kb.on("keydown-M", () => this.toggleMute());
      kb.on("keydown-U", () => {
        if (this.screen === "playing") this.openLab(false);
      });
      this.handleResize(this.scale.width, this.scale.height);
      const onResize = (gameSize) => {
        this.handleResize(gameSize.width, gameSize.height);
      };
      this.scale.on("resize", onResize);
      this.events.once("shutdown", () => {
        this.scale.off("resize", onResize);
        if (this.unsubAutoSave) {
          this.unsubAutoSave();
          this.unsubAutoSave = null;
        }
        this.audio.dispose();
      });
      this.registerWindowGame();
      this.ui.setReady();
      this.ui.showTitle();
    }
    registerWindowGame() {
      const self = this;
      window.game = {
        get state() {
          return {
            screen: self.screen,
            score: self.score,
            intel: self.saveData.intel,
            wave: self.wave,
            deliveries: self.deliveries,
            deliveriesNeeded: self.deliveriesNeeded,
            timeLeft: Math.round(self.timeLeft * 100) / 100,
            maxTime: self.maxTime,
            carrying: self.carrying,
            lives: 1,
            resets: self.resets,
            player: {
              x: Math.round(self.playerX * 10) / 10,
              y: Math.round(self.playerY * 10) / 10,
              vx: Math.round(self.playerVx * 10) / 10,
              vy: Math.round(self.playerVy * 10) / 10,
              dashing: self.dashActiveTimer > 0,
              stunned: self.stunTimer > 0
            }
          };
        },
        sim(seconds) {
          const dt = 1 / 60;
          const steps = Math.max(1, Math.round(seconds / dt));
          for (let i = 0; i < steps; i++) {
            self.stepSimulation(dt);
          }
          self.renderDynamicVisuals();
        },
        pause() {
          self.pauseGame();
        },
        resume() {
          self.resumeGame();
        },
        startGame() {
          self.startGame();
        },
        openLab() {
          self.openLab(false);
        },
        nextWave() {
          self.continueFromLab();
        }
      };
    }
    startGame() {
      this.audio.unlockAndStartBgm();
      this.audio.playSfx("click");
      this.score = 0;
      this.wave = 1;
      this.resets = 0;
      this.startWave(1);
      this.cameras.main.startFollow(this.playerSprite, true, 0.12, 0.12);
      this.screen = "playing";
      this.ui.showPlaying();
    }
    pauseGame() {
      if (this.screen !== "playing") return;
      this.screen = "paused";
      this.ui.showPause(this.audio.isMuted());
    }
    resumeGame() {
      if (this.screen !== "paused") return;
      this.audio.playSfx("click");
      this.screen = "playing";
      this.ui.showPlaying();
    }
    togglePause() {
      if (this.screen === "playing") this.pauseGame();
      else if (this.screen === "paused") this.resumeGame();
    }
    toggleMute() {
      const muted = this.audio.toggleMute();
      if (this.hudMuteLabel) {
        this.hudMuteLabel.setText(muted ? "MUTE" : "SFX");
      }
      return muted;
    }
    openLab(waveCleared) {
      this.waveClearedPending = waveCleared;
      this.screen = "upgrade";
      this.ui.showUpgradeLab(this.saveData, {
        waveCleared,
        wave: this.wave,
        score: this.score
      });
    }
    buyUpgrade(id) {
      const def = UPGRADE_CATALOG.find((u) => u.id === id);
      if (!def) return;
      const lvl = this.saveData.upgrades[id];
      if (lvl >= def.maxLevel) return;
      const cost = getUpgradeCost(def, lvl);
      if (this.saveData.intel < cost) return;
      this.saveData.intel -= cost;
      this.saveData.upgrades[id] = lvl + 1;
      this.audio.playSfx("upgrade");
      saveProgress(this.saveData);
      this.ui.renderUpgrades(this.saveData);
    }
    continueFromLab() {
      this.audio.playSfx("click");
      if (this.waveClearedPending) {
        this.waveClearedPending = false;
        this.wave += 1;
        if (this.wave > this.saveData.bestWave) {
          this.saveData.bestWave = this.wave;
          saveProgress(this.saveData);
        }
        this.startWave(this.wave);
      }
      this.screen = "playing";
      this.ui.showPlaying();
    }
    startWave(waveNum) {
      const cfg = getWaveConfig(waveNum);
      this.wave = waveNum;
      this.deliveries = 0;
      this.deliveriesNeeded = cfg.deliveriesNeeded;
      this.maxTime = cfg.baseTime + this.saveData.upgrades.timer * 4;
      this.timeLeft = this.maxTime;
      this.carrying = null;
      this.dashEnergy = 1;
      this.dashActiveTimer = 0;
      this.stunTimer = 0;
      this.invulnTimer = 0.6;
      this.resetLockTimer = 0;
      this.playerX = WOUND_HUB.x;
      this.playerY = WOUND_HUB.y;
      this.playerVx = 0;
      this.playerVy = 0;
      this.playerAngle = 0;
      this.playerSprite.setPosition(this.playerX, this.playerY);
      this.activeBlocks = [];
      this.nextBlockTimer = cfg.blockInterval * 0.7;
      this.surgeBranch = null;
      this.surgeTimer = 0;
      this.nextSurgeTimer = cfg.surgeInterval * 0.6;
      this.rebuildHelperTCells(cfg.shapes);
      this.spawnWoundPickups(cfg.shapes);
      this.rebuildDecoys(cfg.decoyCount);
      this.rebuildAntibodies(cfg.antibodyCount);
    }
    drawStaticNetwork() {
      const g = this.networkBaseGfx;
      g.clear();
      for (const seg of VESSEL_SEGMENTS) {
        g.lineStyle(seg.width + 26, 716964, 0.14);
        g.beginPath();
        g.moveTo(seg.ax, seg.ay);
        g.lineTo(seg.bx, seg.by);
        g.strokePath();
      }
      for (const hub of HUBS) {
        const glowColor = hub.id === "wound" ? 16734798 : 1769386;
        g.fillStyle(glowColor, 0.14);
        g.fillCircle(hub.x, hub.y, hub.radius + 22);
      }
      for (const seg of VESSEL_SEGMENTS) {
        g.lineStyle(seg.width + 8, 1898416, 0.78);
        g.beginPath();
        g.moveTo(seg.ax, seg.ay);
        g.lineTo(seg.bx, seg.by);
        g.strokePath();
        g.fillStyle(1898416, 0.78);
        g.fillCircle(seg.ax, seg.ay, (seg.width + 8) * 0.5);
        g.fillCircle(seg.bx, seg.by, (seg.width + 8) * 0.5);
      }
      for (const hub of HUBS) {
        const borderColor = hub.id === "wound" ? 16740444 : 2553776;
        g.fillStyle(borderColor, 0.72);
        g.fillCircle(hub.x, hub.y, hub.radius + 5);
      }
      for (const seg of VESSEL_SEGMENTS) {
        g.lineStyle(seg.width - 4, 539446, 1);
        g.beginPath();
        g.moveTo(seg.ax, seg.ay);
        g.lineTo(seg.bx, seg.by);
        g.strokePath();
        g.fillStyle(539446, 1);
        g.fillCircle(seg.ax, seg.ay, (seg.width - 4) * 0.5);
        g.fillCircle(seg.bx, seg.by, (seg.width - 4) * 0.5);
      }
      for (const hub of HUBS) {
        const fillColor = hub.id === "wound" ? 2495003 : 473908;
        g.fillStyle(fillColor, 1);
        g.fillCircle(hub.x, hub.y, hub.radius - 2);
      }
      for (const seg of VESSEL_SEGMENTS) {
        g.lineStyle(seg.width - 28, 940364, 0.42);
        g.beginPath();
        g.moveTo(seg.ax, seg.ay);
        g.lineTo(seg.bx, seg.by);
        g.strokePath();
      }
    }
    initFlowChevrons() {
      this.chevrons = [];
      for (const seg of VESSEL_SEGMENTS) {
        const len = Math.hypot(seg.bx - seg.ax, seg.by - seg.ay);
        const count = Math.max(3, Math.floor(len / 95));
        for (let i = 0; i < count; i++) {
          this.chevrons.push({
            segment: seg,
            t: i / count,
            lateral: (i % 2 * 2 - 1) * 14
          });
        }
      }
    }
    createSpectators() {
      const offsets = [
        { dx: -150, dy: -130 },
        { dx: 155, dy: -120 },
        { dx: -155, dy: 135 },
        { dx: 150, dy: 130 },
        { dx: 0, dy: 185 }
      ];
      for (let i = 0; i < offsets.length; i++) {
        const sx = LYMPH_HUB.x + offsets[i].dx;
        const sy = LYMPH_HUB.y + offsets[i].dy;
        const sprite = this.add.image(sx, sy, "helper_tcell").setDisplaySize(44, 44).setTint(8058324).setAlpha(0.75).setDepth(6);
        this.spectators.push({
          x: sx,
          y: sy,
          baseY: sy,
          sprite,
          phase: i * 1.1,
          cheerTimer: 0
        });
      }
    }
    rebuildHelperTCells(shapes) {
      for (const h of this.helperCells) {
        h.sprite.destroy();
        h.ringGfx.destroy();
        h.badgeGfx.destroy();
        h.label.destroy();
      }
      this.helperCells = [];
      const ringRadius = 116;
      const count = shapes.length;
      for (let i = 0; i < count; i++) {
        const shape = shapes[i];
        const def = ANTIGEN_DEFS[shape];
        const angle = count === 3 ? -Math.PI * 0.45 + i * (Math.PI * 0.45) : -Math.PI * 0.55 + i * (Math.PI * 1.1 / (count - 1));
        const hx = LYMPH_HUB.x + Math.cos(angle) * ringRadius;
        const hy = LYMPH_HUB.y + Math.sin(angle) * ringRadius;
        const ringGfx = this.add.graphics().setDepth(7);
        const sprite = this.add.image(hx, hy, "helper_tcell").setDisplaySize(78, 78).setDepth(8);
        const badgeGfx = this.add.graphics().setDepth(9);
        this.drawAntigenShape(badgeGfx, hx, hy + 5, shape, 16, def.colorNum);
        const label = this.add.text(hx, hy + 48, def.label, {
          fontFamily: "ChakraPetch",
          fontSize: "13px",
          fontStyle: "bold",
          color: def.colorHex,
          stroke: "#031218",
          strokeThickness: 4
        }).setOrigin(0.5).setDepth(10);
        this.helperCells.push({
          shape,
          x: hx,
          y: hy,
          baseX: hx,
          baseY: hy,
          sprite,
          ringGfx,
          badgeGfx,
          label,
          cheerTimer: 0
        });
      }
    }
    spawnWoundPickups(shapes) {
      for (const p of this.pickups) {
        p.container.destroy();
      }
      this.pickups = [];
      const count = Math.min(2, shapes.length);
      for (let i = 0; i < count; i++) {
        const shape = shapes[(this.deliveries + i) % shapes.length];
        const angle = i === 0 ? -0.55 : 0.55;
        const dist = 76;
        const px = WOUND_HUB.x + Math.cos(angle) * dist;
        const py = WOUND_HUB.y + Math.sin(angle) * dist;
        this.createPickup(shape, px, py);
      }
    }
    createPickup(shape, x, y) {
      const def = ANTIGEN_DEFS[shape];
      const container = this.add.container(x, y).setDepth(11);
      const badgeGfx = this.add.graphics();
      badgeGfx.fillStyle(401190, 0.92);
      badgeGfx.lineStyle(3, def.colorNum, 1);
      badgeGfx.fillCircle(0, 0, 26);
      badgeGfx.strokeCircle(0, 0, 26);
      this.drawAntigenShape(badgeGfx, 0, 0, shape, 15, def.colorNum);
      const tag = this.add.text(0, 34, def.label, {
        fontFamily: "ChakraPetch",
        fontSize: "12px",
        fontStyle: "bold",
        color: def.colorHex,
        stroke: "#041218",
        strokeThickness: 4
      }).setOrigin(0.5);
      container.add([badgeGfx, tag]);
      this.pickups.push({
        shape,
        x,
        y,
        baseX: x,
        baseY: y,
        bobPhase: Math.random() * Math.PI * 2,
        container,
        badgeGfx
      });
    }
    rebuildDecoys(count) {
      for (const d of this.decoys) d.sprite.destroy();
      this.decoys = [];
      const patrolSegments = VESSEL_SEGMENTS.filter((s) => s.branch !== "hub");
      for (let i = 0; i < count; i++) {
        const seg = patrolSegments[(i * 3 + 1) % patrolSegments.length];
        const t = 0.25 + i * 0.23 % 0.55;
        const x = import_phaser.default.Math.Linear(seg.ax, seg.bx, t);
        const y = import_phaser.default.Math.Linear(seg.ay, seg.by, t);
        const sprite = this.add.image(x, y, "viral_decoy").setDisplaySize(54, 54).setDepth(12);
        this.decoys.push({
          segment: seg,
          t,
          dir: i % 2 === 0 ? 1 : -1,
          speed: 0.2 + i % 4 * 0.045 + this.wave * 0.015,
          lateralOffset: (i % 3 - 1) * 18,
          x,
          y,
          active: true,
          respawnTimer: 0,
          sprite
        });
      }
    }
    rebuildAntibodies(count) {
      for (const a of this.antibodies) a.sprite.destroy();
      this.antibodies = [];
      const highwaySegments = VESSEL_SEGMENTS.filter(
        (s) => s.branch === "top" || s.branch === "mid" || s.branch === "bot"
      );
      for (let i = 0; i < count; i++) {
        const seg = highwaySegments[i * 3 % highwaySegments.length];
        const t = 0.15 + i * 0.29 % 0.7;
        const x = import_phaser.default.Math.Linear(seg.ax, seg.bx, t);
        const y = import_phaser.default.Math.Linear(seg.ay, seg.by, t);
        const sprite = this.add.image(x, y, "antibody_patrol").setDisplaySize(56, 56).setDepth(13);
        this.antibodies.push({
          segment: seg,
          t,
          dir: 1,
          speed: 0.26 + i % 3 * 0.05,
          x,
          y,
          sprite
        });
      }
    }
    drawAntigenShape(g, cx, cy, shape, r, color) {
      g.fillStyle(color, 1);
      g.lineStyle(2.5, 16777215, 0.95);
      g.beginPath();
      if (shape === "triangle") {
        for (let i = 0; i < 3; i++) {
          const a = -Math.PI / 2 + i * Math.PI * 2 / 3;
          const px = cx + Math.cos(a) * r;
          const py = cy + Math.sin(a) * r;
          if (i === 0) g.moveTo(px, py);
          else g.lineTo(px, py);
        }
      } else if (shape === "hexagon") {
        for (let i = 0; i < 6; i++) {
          const a = i * Math.PI * 2 / 6;
          const px = cx + Math.cos(a) * r;
          const py = cy + Math.sin(a) * r;
          if (i === 0) g.moveTo(px, py);
          else g.lineTo(px, py);
        }
      } else if (shape === "diamond") {
        g.moveTo(cx, cy - r * 1.1);
        g.lineTo(cx + r * 0.88, cy);
        g.lineTo(cx, cy + r * 1.1);
        g.lineTo(cx - r * 0.88, cy);
      } else {
        for (let i = 0; i < 10; i++) {
          const a = -Math.PI / 2 + i * Math.PI / 5;
          const rad = i % 2 === 0 ? r * 1.1 : r * 0.48;
          const px = cx + Math.cos(a) * rad;
          const py = cy + Math.sin(a) * rad;
          if (i === 0) g.moveTo(px, py);
          else g.lineTo(px, py);
        }
      }
      g.closePath();
      g.fillPath();
      g.strokePath();
    }
    createHud() {
      this.hudContainer = this.add.container(0, 0).setDepth(50);
      this.hudPanelGfx = this.add.graphics();
      this.minimapGfx = this.add.graphics();
      this.navArrowGfx = this.add.graphics();
      this.hudTimerText = this.add.text(0, 0, "42.0s", {
        fontFamily: "ChakraPetch",
        fontSize: "26px",
        fontStyle: "bold",
        color: "#6effcb",
        stroke: "#03141a",
        strokeThickness: 5
      }).setOrigin(0.5, 0);
      this.hudWaveText = this.add.text(0, 0, "WAVE 1 \u2022 0/3", {
        fontFamily: "ChakraPetch",
        fontSize: "14px",
        fontStyle: "bold",
        color: "#c7fff0"
      }).setOrigin(0.5, 0);
      this.hudScoreText = this.add.text(0, 0, "SCORE 0", {
        fontFamily: "ChakraPetch",
        fontSize: "15px",
        fontStyle: "bold",
        color: "#e8fff9"
      }).setOrigin(0, 0);
      this.hudIntelText = this.add.text(0, 0, "INTEL 0", {
        fontFamily: "ChakraPetch",
        fontSize: "15px",
        fontStyle: "bold",
        color: "#ffda6b"
      }).setOrigin(0, 0);
      this.hudCarryLabel = this.add.text(0, 0, "NO ANTIGEN", {
        fontFamily: "ChakraPetch",
        fontSize: "15px",
        fontStyle: "bold",
        color: "#ffffff"
      }).setOrigin(0, 0.5);
      this.hudCarrySub = this.add.text(0, 0, "Scoop at Wound Site", {
        fontFamily: "ChakraPetch",
        fontSize: "12px",
        color: "#9ce6d7"
      }).setOrigin(0, 0.5);
      this.hudEventText = this.add.text(0, 0, "", {
        fontFamily: "ChakraPetch",
        fontSize: "14px",
        fontStyle: "bold",
        color: "#ffe375",
        stroke: "#031218",
        strokeThickness: 4
      }).setOrigin(0.5, 0);
      this.hudDashLabel = this.add.text(0, 0, "DASH", {
        fontFamily: "ChakraPetch",
        fontSize: "12px",
        fontStyle: "bold",
        color: "#7efad0",
        stroke: "#031218",
        strokeThickness: 4
      }).setOrigin(0.5, 1);
      this.hudBtnLab = this.createHudButton("LAB", 16760366, () => {
        if (this.screen === "playing") this.openLab(false);
      });
      this.hudBtnPause = this.createHudButton("PAUSE", 4063160, () => {
        if (this.screen === "playing") this.pauseGame();
      });
      const muteWrap = this.createHudButton("SFX", 6805759, () => {
        this.toggleMute();
      });
      this.hudBtnMute = muteWrap;
      this.hudMuteLabel = muteWrap.getAt(1);
      this.hudContainer.add([
        this.hudPanelGfx,
        this.minimapGfx,
        this.navArrowGfx,
        this.hudTimerText,
        this.hudWaveText,
        this.hudScoreText,
        this.hudIntelText,
        this.hudCarryLabel,
        this.hudCarrySub,
        this.hudEventText,
        this.hudDashLabel,
        this.hudBtnLab,
        this.hudBtnPause,
        this.hudBtnMute
      ]);
      this.hudContainer.setScrollFactor(0, 0, true);
    }
    createHudButton(label, accent, onClick) {
      const c = this.add.container(0, 0);
      const bg = this.add.graphics();
      bg.fillStyle(402478, 0.88);
      bg.lineStyle(1.5, accent, 0.85);
      bg.fillRoundedRect(-30, -16, 60, 32, 8);
      bg.strokeRoundedRect(-30, -16, 60, 32, 8);
      const txt = this.add.text(0, 0, label, {
        fontFamily: "ChakraPetch",
        fontSize: "13px",
        fontStyle: "bold",
        color: "#eafff8"
      }).setOrigin(0.5);
      c.add([bg, txt]);
      c.setSize(60, 32);
      c.setInteractive({ useHandCursor: true });
      c.on("pointerdown", (pointer) => {
        pointer.event?.stopPropagation?.();
        onClick();
      });
      c.setScrollFactor(0, 0, true);
      return c;
    }
    handleResize(width, height) {
      this.viewW = Math.max(320, width);
      this.viewH = Math.max(240, height);
      const cam = this.cameras.main;
      if (cam) {
        const zoom = this.viewW < 640 ? 0.72 : this.viewW < 960 ? 0.86 : 1;
        cam.setZoom(zoom);
      }
      this.layoutHud();
    }
    layoutHud() {
      const w = this.viewW;
      const h = this.viewH;
      const compact = w < 720;
      const leftSafe = compact ? 64 : 18;
      this.hudTimerText.setPosition(w * 0.5, 14);
      this.hudWaveText.setPosition(w * 0.5, 50);
      this.hudEventText.setPosition(w * 0.5, 76);
      this.hudCarryLabel.setPosition(leftSafe + 44, 30);
      this.hudCarrySub.setPosition(leftSafe + 44, 48);
      this.hudScoreText.setPosition(leftSafe + 8, 72);
      this.hudIntelText.setPosition(leftSafe + 118, 72);
      const rightMargin = 18;
      this.hudBtnPause.setPosition(w - rightMargin - 30, 30);
      this.hudBtnMute.setPosition(w - rightMargin - 96, 30);
      this.hudBtnLab.setPosition(w - rightMargin - 162, 30);
      this.hudDashLabel.setPosition(w * 0.5, h - 33);
      this.minimapGfx.setVisible(h >= 340);
    }
    update(_time, delta) {
      const dt = Math.min(delta / 1e3, 0.05);
      this.stepSimulation(dt);
      this.renderDynamicVisuals();
    }
    stepSimulation(dt) {
      this.elapsed += dt;
      this.woundSprite.rotation += dt * 0.16;
      this.lymphSprite.rotation -= dt * 0.12;
      this.updateChevrons(dt);
      this.updatePickups(dt);
      this.updateSpectators(dt);
      this.updateParticles(dt);
      this.updateFloatingTexts(dt);
      if (this.screen !== "playing") {
        if (this.screen === "title") {
          this.updateDecoys(dt * 0.6);
          this.updateAntibodies(dt * 0.6);
        }
        return;
      }
      if (this.resetLockTimer > 0) {
        this.resetLockTimer -= dt;
        return;
      }
      this.timeLeft -= dt;
      if (this.timeLeft <= 0) {
        this.timeLeft = 0;
        this.triggerQuickReset();
        return;
      }
      this.updateRoadblocks(dt);
      this.updateFluidSurges(dt);
      this.updatePlayer(dt);
      this.updateDecoys(dt);
      this.updateAntibodies(dt);
      this.checkPickups();
      this.checkHelperTCells(dt);
    }
    triggerQuickReset() {
      this.resets += 1;
      this.audio.playSfx("reset");
      this.ui.flashReset(500);
      this.resetLockTimer = 0.5;
      this.cameras.main.shake(220, 8e-3);
      this.carrying = null;
      this.timeLeft = this.maxTime;
      this.playerX = WOUND_HUB.x;
      this.playerY = WOUND_HUB.y;
      this.playerVx = 0;
      this.playerVy = 0;
      this.dashEnergy = 1;
      this.dashActiveTimer = 0;
      this.stunTimer = 0;
      this.invulnTimer = 0.8;
      this.activeBlocks = [];
      this.playerSprite.setPosition(this.playerX, this.playerY);
      const cfg = getWaveConfig(this.wave);
      this.spawnWoundPickups(cfg.shapes);
    }
    readMovementInput() {
      let ix = 0;
      let iy = 0;
      let wantDash = false;
      if (this.cursors.left.isDown || this.keyA.isDown) ix -= 1;
      if (this.cursors.right.isDown || this.keyD.isDown) ix += 1;
      if (this.cursors.up.isDown || this.keyW.isDown) iy -= 1;
      if (this.cursors.down.isDown || this.keyS.isDown) iy += 1;
      if (import_phaser.default.Input.Keyboard.JustDown(this.keySpace) || import_phaser.default.Input.Keyboard.JustDown(this.keyShift)) {
        wantDash = true;
      }
      if (Math.hypot(this.ui.touch.moveX, this.ui.touch.moveY) > 0.08) {
        ix = this.ui.touch.moveX;
        iy = this.ui.touch.moveY;
      }
      if (this.ui.consumeTouchDash()) {
        wantDash = true;
      }
      const pads = navigator.getGamepads?.();
      if (pads) {
        for (const pad of pads) {
          if (!pad) continue;
          const ax = pad.axes[0] ?? 0;
          const ay = pad.axes[1] ?? 0;
          if (Math.hypot(ax, ay) > 0.18) {
            ix = ax;
            iy = ay;
          }
          const padDash = Boolean(pad.buttons[0]?.pressed || pad.buttons[1]?.pressed || pad.buttons[7]?.pressed);
          if (padDash && !this.prevGamepadDash) {
            wantDash = true;
          }
          this.prevGamepadDash = padDash;
          break;
        }
      }
      const mag = Math.hypot(ix, iy);
      if (mag > 1) {
        ix /= mag;
        iy /= mag;
      }
      return { ix, iy, wantDash };
    }
    updatePlayer(dt) {
      const { ix, iy, wantDash } = this.readMovementInput();
      if (this.invulnTimer > 0) this.invulnTimer -= dt;
      if (this.mismatchCooldown > 0) this.mismatchCooldown -= dt;
      if (this.stunTimer > 0) this.stunTimer -= dt;
      const dashRechargeRate = 0.42 * (1 + this.saveData.upgrades.dash * 0.15);
      const dashDuration = 0.24 + this.saveData.upgrades.dash * 0.045;
      if (this.dashActiveTimer > 0) {
        this.dashActiveTimer -= dt;
      } else {
        this.dashEnergy = Math.min(1, this.dashEnergy + dashRechargeRate * dt);
      }
      if (wantDash && this.dashEnergy >= 0.45 && this.dashActiveTimer <= 0 && this.stunTimer <= 0) {
        this.dashEnergy = Math.max(0, this.dashEnergy - 0.55);
        this.dashActiveTimer = dashDuration;
        this.audio.playSfx("dash", { volume: 0.7 });
        if (navigator.vibrate) navigator.vibrate(12);
        const boostDirX = Math.hypot(ix, iy) > 0.1 ? ix : Math.cos(this.playerAngle);
        const boostDirY = Math.hypot(ix, iy) > 0.1 ? iy : Math.sin(this.playerAngle);
        const burstSpeed = 610 + this.saveData.upgrades.speed * 35;
        this.playerVx = boostDirX * burstSpeed;
        this.playerVy = boostDirY * burstSpeed;
        this.emitSparks(this.playerX, this.playerY, 5177286, 10);
      }
      const surgeMult = 2.2 + this.saveData.upgrades.surge * 0.45;
      const flow = sampleFlowAt(this.playerX, this.playerY, this.surgeBranch, surgeMult);
      if (flow.inSurge && !this.lastInSurge) {
        this.audio.playSfx("surge", { volume: 0.55 });
        this.spawnFloatingText(this.playerX, this.playerY - 38, "FLUID SURGE!", "#ffe375");
      }
      this.lastInSurge = flow.inSurge;
      const baseSpeed = 310 * (1 + this.saveData.upgrades.speed * 0.12);
      const speedMult = (this.dashActiveTimer > 0 ? 1.75 : 1) * (flow.inSurge ? 1.28 + this.saveData.upgrades.surge * 0.08 : 1) * (this.stunTimer > 0 ? 0.35 : 1);
      const targetVx = ix * baseSpeed * speedMult + flow.fx;
      const targetVy = iy * baseSpeed * speedMult + flow.fy;
      const accel = this.stunTimer > 0 ? 3.2 : this.dashActiveTimer > 0 ? 12 : 9.5;
      const blend = Math.min(1, accel * dt);
      this.playerVx += (targetVx - this.playerVx) * blend;
      this.playerVy += (targetVy - this.playerVy) * blend;
      const nextX = this.playerX + this.playerVx * dt;
      const nextY = this.playerY + this.playerVy * dt;
      const blockedIds = new Set(
        this.activeBlocks.filter((b) => b.state === "active").map((b) => b.segment.id)
      );
      const res = constrainToNetwork(nextX, nextY, 24, blockedIds);
      this.playerX = res.x;
      this.playerY = res.y;
      if (res.hitBlock) {
        this.playerVx *= -0.35;
        this.playerVy *= -0.35;
      }
      const speed = Math.hypot(this.playerVx, this.playerVy);
      if (speed > 25) {
        const targetAngle = Math.atan2(this.playerVy, this.playerVx);
        this.playerAngle = import_phaser.default.Math.Angle.RotateTo(this.playerAngle, targetAngle, dt * 11);
      }
      if ((this.dashActiveTimer > 0 || flow.inSurge) && Math.random() < 0.55) {
        this.sparks.push({
          x: this.playerX - Math.cos(this.playerAngle) * 20 + (Math.random() - 0.5) * 14,
          y: this.playerY - Math.sin(this.playerAngle) * 20 + (Math.random() - 0.5) * 14,
          vx: -this.playerVx * 0.15,
          vy: -this.playerVy * 0.15,
          color: flow.inSurge ? 16769126 : 4063160,
          radius: 4 + Math.random() * 3,
          life: 0.28,
          maxLife: 0.28
        });
      }
      this.playerSprite.setPosition(this.playerX, this.playerY);
      this.playerSprite.setRotation(this.playerAngle);
      if (this.stunTimer > 0) {
        this.playerSprite.setTint(16732791).setTintMode(import_phaser.default.TintModes.FILL);
      } else {
        this.playerSprite.clearTint().setTintMode(import_phaser.default.TintModes.MULTIPLY);
      }
    }
    updateRoadblocks(dt) {
      const cfg = getWaveConfig(this.wave);
      for (let i = this.activeBlocks.length - 1; i >= 0; i--) {
        const b = this.activeBlocks[i];
        b.timer -= dt;
        if (b.timer <= 0) {
          if (b.state === "warning") {
            b.state = "active";
            b.duration = 5.8;
            b.timer = b.duration;
          } else {
            this.activeBlocks.splice(i, 1);
          }
        }
      }
      this.nextBlockTimer -= dt;
      if (this.nextBlockTimer <= 0 && this.activeBlocks.length < 1) {
        const candidates = VESSEL_SEGMENTS.filter((s) => s.canBlock);
        const chosen = candidates[Math.floor(Math.random() * candidates.length)];
        if (chosen) {
          this.activeBlocks.push({
            segment: chosen,
            state: "warning",
            timer: 2.2,
            duration: 2.2
          });
          const midX = (chosen.ax + chosen.bx) * 0.5;
          const midY = (chosen.ay + chosen.by) * 0.5;
          this.spawnFloatingText(midX, midY - 26, "INFLAMMATION!", "#ff8b52");
        }
        this.nextBlockTimer = cfg.blockInterval;
      }
    }
    updateFluidSurges(dt) {
      const cfg = getWaveConfig(this.wave);
      if (this.surgeBranch) {
        this.surgeTimer -= dt;
        if (this.surgeTimer <= 0) {
          this.surgeBranch = null;
        }
      } else {
        this.nextSurgeTimer -= dt;
        if (this.nextSurgeTimer <= 0) {
          const branches = ["top", "mid", "bot"];
          this.surgeBranch = branches[Math.floor(Math.random() * branches.length)];
          this.surgeTimer = 5.5 + this.saveData.upgrades.surge * 0.8;
          this.nextSurgeTimer = cfg.surgeInterval;
        }
      }
    }
    updateDecoys(dt) {
      for (const d of this.decoys) {
        if (!d.active) {
          d.respawnTimer -= dt;
          if (d.respawnTimer <= 0) {
            d.active = true;
            d.sprite.setVisible(true);
          }
          continue;
        }
        d.t += d.dir * d.speed * dt;
        if (d.t > 0.88) {
          d.t = 0.88;
          d.dir = -1;
        } else if (d.t < 0.12) {
          d.t = 0.12;
          d.dir = 1;
        }
        const seg = d.segment;
        const vx = seg.bx - seg.ax;
        const vy = seg.by - seg.ay;
        const len = Math.hypot(vx, vy) || 1;
        const nx = -vy / len;
        const ny = vx / len;
        d.x = seg.ax + vx * d.t + nx * d.lateralOffset;
        d.y = seg.ay + vy * d.t + ny * d.lateralOffset;
        d.sprite.setPosition(d.x, d.y);
        d.sprite.rotation += dt * 2.4 * d.dir;
        if (this.screen === "playing" && this.invulnTimer <= 0) {
          const dist = Math.hypot(this.playerX - d.x, this.playerY - d.y);
          if (dist < 40) {
            const shieldFactor = Math.max(0.2, 1 - this.saveData.upgrades.shield * 0.2);
            this.stunTimer = 0.55 * shieldFactor;
            this.invulnTimer = 1.1;
            const kb = 360 * shieldFactor;
            const ang = Math.atan2(this.playerY - d.y, this.playerX - d.x);
            this.playerVx = Math.cos(ang) * kb;
            this.playerVy = Math.sin(ang) * kb;
            this.audio.playSfx("decoy_hit", { volume: 0.8 });
            if (navigator.vibrate) navigator.vibrate(25);
            this.cameras.main.shake(150, 6e-3);
            this.emitSparks(d.x, d.y, 16726911, 12);
            this.spawnFloatingText(this.playerX, this.playerY - 34, "VIRAL DECOY!", "#ff5c8d");
          }
        }
      }
    }
    updateAntibodies(dt) {
      for (const a of this.antibodies) {
        a.t += a.dir * a.speed * dt;
        if (a.t > 0.92) {
          a.t = 0.92;
          a.dir = -1;
        } else if (a.t < 0.08) {
          a.t = 0.08;
          a.dir = 1;
        }
        const seg = a.segment;
        a.x = import_phaser.default.Math.Linear(seg.ax, seg.bx, a.t);
        a.y = import_phaser.default.Math.Linear(seg.ay, seg.by, a.t);
        a.sprite.setPosition(a.x, a.y);
        const ang = Math.atan2((seg.by - seg.ay) * a.dir, (seg.bx - seg.ax) * a.dir);
        a.sprite.setRotation(ang);
        for (const d of this.decoys) {
          if (!d.active) continue;
          if (Math.hypot(a.x - d.x, a.y - d.y) < 52) {
            d.active = false;
            d.respawnTimer = 6.5;
            d.sprite.setVisible(false);
            this.emitSparks(d.x, d.y, 5691647, 14);
            if (this.screen === "playing") {
              this.audio.playSfx("clear", { volume: 0.48 });
              this.spawnFloatingText(d.x, d.y - 22, "ANTIBODY CLEAR!", "#7de5ff");
            }
          }
        }
      }
    }
    updatePickups(dt) {
      for (const p of this.pickups) {
        p.bobPhase += dt * 3.2;
        p.y = p.baseY + Math.sin(p.bobPhase) * 6;
        p.container.setPosition(p.x, p.y);
        p.container.setScale(1 + Math.sin(p.bobPhase * 1.4) * 0.05);
      }
    }
    checkPickups() {
      if (this.carrying !== null) return;
      for (let i = 0; i < this.pickups.length; i++) {
        const p = this.pickups[i];
        if (Math.hypot(this.playerX - p.x, this.playerY - p.y) < 48) {
          this.carrying = p.shape;
          const def = ANTIGEN_DEFS[p.shape];
          this.audio.playSfx("pickup", { volume: 0.8 });
          if (navigator.vibrate) navigator.vibrate(14);
          this.emitSparks(p.x, p.y, def.colorNum, 16);
          this.spawnFloatingText(p.x, p.y - 36, `SCOOPED ${def.label}!`, def.colorHex);
          p.container.destroy();
          this.pickups.splice(i, 1);
          return;
        }
      }
    }
    checkHelperTCells(dt) {
      for (const h of this.helperCells) {
        if (h.cheerTimer > 0) {
          h.cheerTimer -= dt;
          const bounce = Math.abs(Math.sin(h.cheerTimer * 16)) * 12;
          h.sprite.setPosition(h.baseX, h.baseY - bounce);
          h.sprite.setScale(0.305 + Math.sin(h.cheerTimer * 18) * 0.035);
        } else {
          h.sprite.setPosition(h.baseX, h.baseY);
          h.sprite.setDisplaySize(78, 78);
        }
        if (this.carrying === null) continue;
        const dist = Math.hypot(this.playerX - h.baseX, this.playerY - h.baseY);
        if (dist < 62) {
          if (this.carrying === h.shape) {
            this.handleSuccessfulDelivery(h);
          } else if (this.mismatchCooldown <= 0) {
            this.mismatchCooldown = 0.9;
            this.audio.playSfx("mismatch", { volume: 0.7 });
            this.spawnFloatingText(h.baseX, h.baseY - 46, "MATCH THE SHAPE!", "#ff9b70");
          }
        }
      }
    }
    handleSuccessfulDelivery(cell) {
      const def = ANTIGEN_DEFS[cell.shape];
      this.carrying = null;
      this.deliveries += 1;
      this.saveData.totalDeliveries += 1;
      const timeBonus = Math.round(this.timeLeft * 6);
      const earnedScore = 250 + timeBonus + this.wave * 50;
      const earnedIntel = 22 + Math.round(this.timeLeft * 0.6) + this.wave * 4;
      this.score += earnedScore;
      this.saveData.intel += earnedIntel;
      if (this.score > this.saveData.highScore) {
        this.saveData.highScore = this.score;
      }
      saveProgress(this.saveData);
      this.audio.playSfx("delivery", { volume: 0.85 });
      if (navigator.vibrate) navigator.vibrate([18, 30, 24]);
      cell.cheerTimer = 1.6;
      for (const s of this.spectators) {
        s.cheerTimer = 1.8;
      }
      this.emitSparks(cell.baseX, cell.baseY, def.colorNum, 28);
      this.emitSparks(LYMPH_HUB.x, LYMPH_HUB.y, 5177286, 22);
      this.spawnFloatingText(cell.baseX, cell.baseY - 52, `MATCH! +${earnedIntel} INTEL`, def.colorHex);
      this.spawnFloatingText(LYMPH_HUB.x, LYMPH_HUB.y - 120, "IMMUNE RESPONSE ACTIVATED!", "#6effcb");
      this.timeLeft = Math.min(this.maxTime, this.timeLeft + 10);
      if (this.deliveries >= this.deliveriesNeeded) {
        this.time.delayedCall(950, () => {
          if (this.screen === "playing") {
            this.openLab(true);
          }
        });
      } else {
        const cfg = getWaveConfig(this.wave);
        this.spawnWoundPickups(cfg.shapes);
      }
    }
    updateSpectators(dt) {
      for (const s of this.spectators) {
        s.phase += dt * 3;
        if (s.cheerTimer > 0) {
          s.cheerTimer -= dt;
          const hop = Math.abs(Math.sin(s.cheerTimer * 14 + s.phase)) * 16;
          s.sprite.setPosition(s.x, s.baseY - hop);
          s.sprite.setTint(16773242);
          s.sprite.setAlpha(1);
        } else {
          s.sprite.setPosition(s.x, s.baseY + Math.sin(s.phase) * 3);
          s.sprite.setTint(8058324);
          s.sprite.setAlpha(0.75);
        }
      }
    }
    updateChevrons(dt) {
      for (const c of this.chevrons) {
        const inSurge = this.surgeBranch !== null && c.segment.branch === this.surgeBranch;
        const spd = (inSurge ? Math.abs(c.segment.flowSpeed) * 2.6 : c.segment.flowSpeed) / 360;
        c.t += spd * dt;
        if (c.t > 1) c.t -= 1;
        if (c.t < 0) c.t += 1;
      }
    }
    emitSparks(x, y, color, count) {
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const spd = 70 + Math.random() * 190;
        this.sparks.push({
          x,
          y,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd,
          color,
          radius: 3.5 + Math.random() * 4.5,
          life: 0.45 + Math.random() * 0.3,
          maxLife: 0.75
        });
      }
    }
    updateParticles(dt) {
      for (let i = this.sparks.length - 1; i >= 0; i--) {
        const p = this.sparks[i];
        p.life -= dt;
        if (p.life <= 0) {
          this.sparks.splice(i, 1);
          continue;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= 0.94;
        p.vy *= 0.94;
      }
    }
    spawnFloatingText(x, y, msg, color) {
      const txt = this.add.text(x, y, msg, {
        fontFamily: "ChakraPetch",
        fontSize: "18px",
        fontStyle: "bold",
        color,
        stroke: "#031218",
        strokeThickness: 5
      }).setOrigin(0.5).setDepth(30);
      this.floatingTexts.push({ text: txt, vy: -44, life: 1.15, maxLife: 1.15 });
    }
    updateFloatingTexts(dt) {
      for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
        const ft = this.floatingTexts[i];
        ft.life -= dt;
        if (ft.life <= 0) {
          ft.text.destroy();
          this.floatingTexts.splice(i, 1);
          continue;
        }
        ft.text.y += ft.vy * dt;
        ft.text.setAlpha(Math.min(1, ft.life / ft.maxLife * 1.4));
      }
    }
    renderDynamicVisuals() {
      const ng = this.networkDynGfx;
      ng.clear();
      if (this.surgeBranch) {
        const pulse = 0.45 + Math.sin(this.elapsed * 14) * 0.2;
        for (const seg of VESSEL_SEGMENTS) {
          if (seg.branch !== this.surgeBranch) continue;
          ng.lineStyle(seg.width - 14, 16769126, pulse * 0.42);
          ng.beginPath();
          ng.moveTo(seg.ax, seg.ay);
          ng.lineTo(seg.bx, seg.by);
          ng.strokePath();
        }
      }
      for (const c of this.chevrons) {
        const seg = c.segment;
        const vx = seg.bx - seg.ax;
        const vy = seg.by - seg.ay;
        const len = Math.hypot(vx, vy) || 1;
        const dx = vx / len;
        const dy = vy / len;
        const nx = -dy;
        const ny = dx;
        const inSurge = this.surgeBranch !== null && seg.branch === this.surgeBranch;
        const sign = inSurge ? 1 : Math.sign(seg.flowSpeed) || 1;
        const cx = seg.ax + vx * c.t + nx * c.lateral;
        const cy = seg.ay + vy * c.t + ny * c.lateral;
        const fx = dx * sign;
        const fy = dy * sign;
        const size = inSurge ? 11 : 8;
        ng.lineStyle(inSurge ? 3 : 2, inSurge ? 16773253 : 3014586, inSurge ? 0.9 : 0.48);
        ng.beginPath();
        ng.moveTo(cx - fx * size + nx * size * 0.65, cy - fy * size + ny * size * 0.65);
        ng.lineTo(cx + fx * size * 0.6, cy + fy * size * 0.6);
        ng.lineTo(cx - fx * size - nx * size * 0.65, cy - fy * size - ny * size * 0.65);
        ng.strokePath();
      }
      for (const b of this.activeBlocks) {
        const seg = b.segment;
        const mx = (seg.ax + seg.bx) * 0.5;
        const my = (seg.ay + seg.by) * 0.5;
        const r = seg.width * 0.54;
        const pulse = 0.5 + 0.5 * Math.sin(this.elapsed * 16);
        if (b.state === "warning") {
          ng.lineStyle(4, 16755251, 0.5 + pulse * 0.45);
          ng.strokeCircle(mx, my, r * (0.75 + pulse * 0.2));
          ng.fillStyle(16746530, 0.22);
          ng.fillCircle(mx, my, r * 0.72);
        } else {
          ng.fillStyle(16726092, 0.78);
          ng.lineStyle(4, 16757611, 0.95);
          ng.fillCircle(mx, my, r);
          ng.strokeCircle(mx, my, r);
          const pct = Math.max(0, b.timer / b.duration);
          ng.lineStyle(4, 16773798, 1);
          ng.beginPath();
          ng.arc(mx, my, r + 8, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * pct);
          ng.strokePath();
        }
      }
      for (const h of this.helperCells) {
        const def = ANTIGEN_DEFS[h.shape];
        const isMatch = this.carrying === h.shape;
        const pulse = 0.5 + 0.5 * Math.sin(this.elapsed * 10);
        h.ringGfx.clear();
        h.ringGfx.lineStyle(isMatch ? 5 : 2.5, def.colorNum, isMatch ? 0.65 + pulse * 0.35 : 0.45);
        h.ringGfx.strokeCircle(h.baseX, h.baseY, isMatch ? 46 + pulse * 7 : 44);
      }
      this.carriedBadgeGfx.clear();
      if (this.carrying) {
        const def = ANTIGEN_DEFS[this.carrying];
        const bx = this.playerX;
        const by = this.playerY - 46 + Math.sin(this.elapsed * 7) * 3;
        this.carriedBadgeGfx.fillStyle(269604, 0.92);
        this.carriedBadgeGfx.lineStyle(2.5, def.colorNum, 1);
        this.carriedBadgeGfx.fillCircle(bx, by, 18);
        this.carriedBadgeGfx.strokeCircle(bx, by, 18);
        this.drawAntigenShape(this.carriedBadgeGfx, bx, by, this.carrying, 10, def.colorNum);
      }
      const fg = this.fxGfx;
      fg.clear();
      for (const p of this.sparks) {
        const alpha = Math.max(0, p.life / p.maxLife);
        fg.fillStyle(p.color, alpha);
        fg.fillCircle(p.x, p.y, p.radius * alpha);
      }
      this.renderHud();
    }
    renderHud() {
      const w = this.viewW;
      const h = this.viewH;
      const compact = w < 720;
      const leftSafe = compact ? 64 : 18;
      const g = this.hudPanelGfx;
      g.clear();
      const showHud = this.screen !== "title";
      this.hudContainer.setVisible(showHud);
      if (!showHud) return;
      const timerW = compact ? 180 : 230;
      const tx = w * 0.5 - timerW * 0.5;
      const pct = import_phaser.default.Math.Clamp(this.timeLeft / Math.max(1, this.maxTime), 0, 1);
      const urgent = this.timeLeft < 10;
      const barColor = urgent ? 16729704 : this.timeLeft < 18 ? 16760366 : 2749870;
      g.fillStyle(268834, 0.86);
      g.lineStyle(1.5, urgent ? 16732791 : 2549928, 0.8);
      g.fillRoundedRect(tx, 10, timerW, 60, 12);
      g.strokeRoundedRect(tx, 10, timerW, 60, 12);
      g.fillStyle(863542, 1);
      g.fillRoundedRect(tx + 12, 42, timerW - 24, 6, 3);
      g.fillStyle(barColor, 1);
      g.fillRoundedRect(tx + 12, 42, Math.max(4, (timerW - 24) * pct), 6, 3);
      this.hudTimerText.setText(`${this.timeLeft.toFixed(1)}s`);
      this.hudTimerText.setColor(urgent ? "#ff708d" : "#6effcb");
      this.hudWaveText.setText(`WAVE ${this.wave} \u2022 ${this.deliveries}/${this.deliveriesNeeded} DELIVERED`);
      if (this.surgeBranch) {
        const branchName = this.surgeBranch === "top" ? "UPPER" : this.surgeBranch === "mid" ? "CENTRAL" : "LOWER";
        this.hudEventText.setText(`FLUID SURGE: ${branchName} HIGHWAY!`);
        this.hudEventText.setColor("#ffe375");
      } else if (this.activeBlocks.length > 0) {
        this.hudEventText.setText("INFLAMMATION ROADBLOCK \u2014 REROUTE!");
        this.hudEventText.setColor("#ff9666");
      } else {
        this.hudEventText.setText("");
      }
      const carryW = compact ? 185 : 212;
      g.fillStyle(268834, 0.86);
      const carryAccent = this.carrying ? ANTIGEN_DEFS[this.carrying].colorNum : 3832440;
      g.lineStyle(1.5, carryAccent, 0.85);
      g.fillRoundedRect(leftSafe, 10, carryW, 84, 12);
      g.strokeRoundedRect(leftSafe, 10, carryW, 84, 12);
      g.fillStyle(534320, 1);
      g.lineStyle(2, carryAccent, 0.9);
      g.fillCircle(leftSafe + 22, 38, 15);
      g.strokeCircle(leftSafe + 22, 38, 15);
      if (this.carrying) {
        const def = ANTIGEN_DEFS[this.carrying];
        this.drawAntigenShape(g, leftSafe + 22, 38, this.carrying, 9, def.colorNum);
        this.hudCarryLabel.setText(def.label);
        this.hudCarryLabel.setColor(def.colorHex);
        this.hudCarrySub.setText("Deliver to matching T-Cell");
      } else {
        this.hudCarryLabel.setText("NO ANTIGEN");
        this.hudCarryLabel.setColor("#d0f2ea");
        this.hudCarrySub.setText("Scoop at Wound Site");
      }
      this.hudScoreText.setText(`SCORE ${this.score}`);
      this.hudIntelText.setText(`INTEL ${this.saveData.intel}`);
      const dashW = 154;
      const dx = w * 0.5 - dashW * 0.5;
      const dy = h - 30;
      g.fillStyle(268834, 0.84);
      g.lineStyle(1.5, 2549928, 0.7);
      g.fillRoundedRect(dx, dy, dashW, 14, 7);
      g.strokeRoundedRect(dx, dy, dashW, 14, 7);
      const dashReady = this.dashEnergy >= 0.45;
      g.fillStyle(dashReady ? 4063160 : 6065288, 1);
      g.fillRoundedRect(dx + 3, dy + 3, Math.max(4, (dashW - 6) * this.dashEnergy), 8, 4);
      this.renderMinimap(w, compact);
      this.renderDirectionalArrow(w, h);
    }
    renderMinimap(w, compact) {
      const mg = this.minimapGfx;
      mg.clear();
      if (!mg.visible) return;
      const mapW = compact ? 132 : 168;
      const mapH = Math.round(mapW * WORLD_H / WORLD_W);
      const mx = w - mapW - 18;
      const my = 54;
      const sx = mapW / WORLD_W;
      const sy = mapH / WORLD_H;
      mg.fillStyle(268320, 0.86);
      mg.lineStyle(1.5, 2480544, 0.65);
      mg.fillRoundedRect(mx, my, mapW, mapH, 10);
      mg.strokeRoundedRect(mx, my, mapW, mapH, 10);
      for (const seg of VESSEL_SEGMENTS) {
        const isSurge = this.surgeBranch !== null && seg.branch === this.surgeBranch;
        mg.lineStyle(isSurge ? 3 : 2, isSurge ? 16769126 : 1484925, isSurge ? 1 : 0.72);
        mg.beginPath();
        mg.moveTo(mx + seg.ax * sx, my + seg.ay * sy);
        mg.lineTo(mx + seg.bx * sx, my + seg.by * sy);
        mg.strokePath();
      }
      for (const b of this.activeBlocks) {
        const bx = mx + (b.segment.ax + b.segment.bx) * 0.5 * sx;
        const by = my + (b.segment.ay + b.segment.by) * 0.5 * sy;
        mg.fillStyle(b.state === "active" ? 16726876 : 16755251, 1);
        mg.fillCircle(bx, by, 4.5);
      }
      mg.fillStyle(16739159, 1);
      mg.fillCircle(mx + WOUND_HUB.x * sx, my + WOUND_HUB.y * sy, 5);
      mg.fillStyle(4063160, 1);
      mg.fillCircle(mx + LYMPH_HUB.x * sx, my + LYMPH_HUB.y * sy, 6);
      mg.fillStyle(16777215, 1);
      mg.fillCircle(mx + this.playerX * sx, my + this.playerY * sy, 4);
    }
    renderDirectionalArrow(w, h) {
      const ag = this.navArrowGfx;
      ag.clear();
      let targetX = WOUND_HUB.x;
      let targetY = WOUND_HUB.y;
      let arrowColor = 16743270;
      if (this.carrying) {
        const match = this.helperCells.find((c) => c.shape === this.carrying);
        targetX = match ? match.baseX : LYMPH_HUB.x;
        targetY = match ? match.baseY : LYMPH_HUB.y;
        arrowColor = ANTIGEN_DEFS[this.carrying].colorNum;
      }
      const dx = targetX - this.playerX;
      const dy = targetY - this.playerY;
      const dist = Math.hypot(dx, dy);
      if (dist < 220) return;
      const ang = Math.atan2(dy, dx);
      const orbitR = Math.min(w, h) * 0.24;
      const ax = w * 0.5 + Math.cos(ang) * orbitR;
      const ay = h * 0.5 + Math.sin(ang) * orbitR;
      const tipX = ax + Math.cos(ang) * 14;
      const tipY = ay + Math.sin(ang) * 14;
      const leftX = ax + Math.cos(ang + 2.4) * 11;
      const leftY = ay + Math.sin(ang + 2.4) * 11;
      const rightX = ax + Math.cos(ang - 2.4) * 11;
      const rightY = ay + Math.sin(ang - 2.4) * 11;
      ag.fillStyle(arrowColor, 0.92);
      ag.lineStyle(2, 16777215, 0.9);
      ag.beginPath();
      ag.moveTo(tipX, tipY);
      ag.lineTo(leftX, leftY);
      ag.lineTo(rightX, rightY);
      ag.closePath();
      ag.fillPath();
      ag.strokePath();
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
    try {
      await document.fonts.ready;
    } catch {
    }
    const config = {
      type: import_phaser2.default.AUTO,
      parent: "game-root",
      backgroundColor: "#04151c",
      scale: {
        mode: import_phaser2.default.Scale.RESIZE,
        width: window.innerWidth,
        height: window.innerHeight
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
      scene: [GameScene]
    };
    new import_phaser2.default.Game(config);
  }
  boot();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLTFJZ2NpSC9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uL3NyYy9tYWluLnRzIiwgIi4uL3NyYy9zY2VuZXMvR2FtZVNjZW5lLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0udHMiLCAiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpby50cyIsICIuLi9zcmMvYXVkaW8udHMiLCAiLi4vc3JjL2NvbmZpZy50cyIsICIuLi9zcmMvZ2VvbWV0cnkudHMiLCAiLi4vc3JjL3N0b3JhZ2UudHMiLCAiLi4vc3JjL3VpLnRzIl0sCiAgInNvdXJjZXNDb250ZW50IjogWyJtb2R1bGUuZXhwb3J0cyA9IGdsb2JhbFRoaXMuUGhhc2VyO1xuIiwgImltcG9ydCBQaGFzZXIgZnJvbSAncGhhc2VyJztcbmltcG9ydCB7IEdhbWVTY2VuZSB9IGZyb20gJy4vc2NlbmVzL0dhbWVTY2VuZSc7XG5cbmZ1bmN0aW9uIGVuYWJsZVRpbGVTcHJpdGVIYXJkd2FyZVJlcGVhdChnYW1lOiBQaGFzZXIuR2FtZSk6IHZvaWQge1xuICBjb25zdCBub2RlcyA9IChnYW1lLnJlbmRlcmVyIGFzIGFueSk/LnJlbmRlck5vZGVzO1xuICBjb25zdCBzdWJtaXR0ZXIgPSBub2Rlcz8uZ2V0Tm9kZT8uKCdTdWJtaXR0ZXJUaWxlU3ByaXRlJyk7XG4gIGNvbnN0IHRleHR1cmVyID0gbm9kZXM/LmdldE5vZGU/LignVGV4dHVyZXJUaWxlU3ByaXRlJyk7XG4gIGlmICghc3VibWl0dGVyIHx8ICF0ZXh0dXJlciB8fCB0ZXh0dXJlci5faHdSZXBlYXRQYXRjaGVkKSByZXR1cm47XG4gIHRleHR1cmVyLl9od1JlcGVhdFBhdGNoZWQgPSB0cnVlO1xuICBjb25zdCBvcmlnUnVuID0gdGV4dHVyZXIucnVuO1xuICB0ZXh0dXJlci5ydW4gPSBmdW5jdGlvbiAodGhpczogYW55LCBjdHg6IGFueSwgZ286IGFueSwgZWw6IGFueSkge1xuICAgIG9yaWdSdW4uY2FsbCh0aGlzLCBjdHgsIGdvLCBlbCk7XG4gICAgY29uc3QgZiA9IHRoaXMuZnJhbWU7XG4gICAgY29uc3QgZ2xUZXggPSBmPy5zb3VyY2U/LmdsVGV4dHVyZTtcbiAgICBjb25zdCBod1JlcGVhdCA9XG4gICAgICAhZ28uaXNDcm9wcGVkICYmXG4gICAgICBnbFRleD8ud3JhcFMgPT09IFBoYXNlci5UZXh0dXJlcy5XcmFwTW9kZS5SRVBFQVQgJiZcbiAgICAgIGdsVGV4Py53cmFwVCA9PT0gUGhhc2VyLlRleHR1cmVzLldyYXBNb2RlLlJFUEVBVCAmJlxuICAgICAgZi51MCA9PT0gMCAmJlxuICAgICAgZi52MCA9PT0gMSAmJlxuICAgICAgZi51MSA9PT0gMSAmJlxuICAgICAgZi52MSA9PT0gMDtcbiAgICBzdWJtaXR0ZXIuX3JlbmRlck9wdGlvbnMud3JhcEZyYW1lID0gIWh3UmVwZWF0O1xuICAgIGlmIChod1JlcGVhdCkge1xuICAgICAgY29uc3QgcSA9IHRoaXMudXZNYXRyaXgucXVhZDtcbiAgICAgIHFbMV0gPSAxIC0gcVsxXTtcbiAgICAgIHFbM10gPSAxIC0gcVszXTtcbiAgICAgIHFbNV0gPSAxIC0gcVs1XTtcbiAgICAgIHFbN10gPSAxIC0gcVs3XTtcbiAgICB9XG4gIH07XG59XG5cbmFzeW5jIGZ1bmN0aW9uIGJvb3QoKTogUHJvbWlzZTx2b2lkPiB7XG4gIHRyeSB7XG4gICAgYXdhaXQgZG9jdW1lbnQuZm9udHMucmVhZHk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIFByb2NlZWQgZXZlbiBpZiBmb250IEFQSSBpcyB1bmF2YWlsYWJsZVxuICB9XG5cbiAgY29uc3QgY29uZmlnOiBQaGFzZXIuVHlwZXMuQ29yZS5HYW1lQ29uZmlnID0ge1xuICAgIHR5cGU6IFBoYXNlci5BVVRPLFxuICAgIHBhcmVudDogJ2dhbWUtcm9vdCcsXG4gICAgYmFja2dyb3VuZENvbG9yOiAnIzA0MTUxYycsXG4gICAgc2NhbGU6IHtcbiAgICAgIG1vZGU6IFBoYXNlci5TY2FsZS5SRVNJWkUsXG4gICAgICB3aWR0aDogd2luZG93LmlubmVyV2lkdGgsXG4gICAgICBoZWlnaHQ6IHdpbmRvdy5pbm5lckhlaWdodCxcbiAgICB9LFxuICAgIHJlbmRlcjoge1xuICAgICAgYW50aWFsaWFzOiB0cnVlLFxuICAgICAgbWlwbWFwRmlsdGVyOiAnTElORUFSX01JUE1BUF9MSU5FQVInLFxuICAgIH0sXG4gICAgY2FsbGJhY2tzOiB7XG4gICAgICBwb3N0Qm9vdDogKGdhbWUpID0+IHtcbiAgICAgICAgZW5hYmxlVGlsZVNwcml0ZUhhcmR3YXJlUmVwZWF0KGdhbWUpO1xuICAgICAgICBjb25zdCBjYW52YXMgPSBnYW1lLmNhbnZhcztcbiAgICAgICAgaWYgKGNhbnZhcykge1xuICAgICAgICAgIGNhbnZhcy5hZGRFdmVudExpc3RlbmVyKCd3ZWJnbGNvbnRleHRsb3N0JywgKGUpID0+IHtcbiAgICAgICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgICB9KTtcbiAgICAgICAgfVxuICAgICAgfSxcbiAgICB9LFxuICAgIHNjZW5lOiBbR2FtZVNjZW5lXSxcbiAgfTtcblxuICBuZXcgUGhhc2VyLkdhbWUoY29uZmlnKTtcbn1cblxuYm9vdCgpO1xuIiwgImltcG9ydCBQaGFzZXIgZnJvbSAncGhhc2VyJztcbmltcG9ydCB7IEdhbWVBdWRpbyB9IGZyb20gJy4uL2F1ZGlvJztcbmltcG9ydCB7XG4gIEFOVElHRU5fREVGUyxcbiAgSFVCUyxcbiAgTFlNUEhfSFVCLFxuICBVUEdSQURFX0NBVEFMT0csXG4gIFZFU1NFTF9TRUdNRU5UUyxcbiAgV09VTkRfSFVCLFxuICBXT1JMRF9ILFxuICBXT1JMRF9XLFxuICBnZXRVcGdyYWRlQ29zdCxcbiAgZ2V0V2F2ZUNvbmZpZyxcbn0gZnJvbSAnLi4vY29uZmlnJztcbmltcG9ydCB7IGNvbnN0cmFpblRvTmV0d29yaywgc2FtcGxlRmxvd0F0IH0gZnJvbSAnLi4vZ2VvbWV0cnknO1xuaW1wb3J0IHsgREVGQVVMVF9TQVZFLCBERUZBVUxUX1VQR1JBREVTLCBiaW5kQXV0b1NhdmUsIGxvYWRQcm9ncmVzcywgc2F2ZVByb2dyZXNzIH0gZnJvbSAnLi4vc3RvcmFnZSc7XG5pbXBvcnQgdHlwZSB7XG4gIEFudGlnZW5TaGFwZSxcbiAgQnJhbmNoSWQsXG4gIEdhbWVTdGF0ZVNuYXBzaG90LFxuICBTYXZlRGF0YSxcbiAgVXBncmFkZUlkLFxuICBWZXNzZWxTZWdtZW50LFxufSBmcm9tICcuLi90eXBlcyc7XG5pbXBvcnQgeyBHYW1lVUkgfSBmcm9tICcuLi91aSc7XG5cbmludGVyZmFjZSBBbnRpZ2VuUGlja3VwIHtcbiAgc2hhcGU6IEFudGlnZW5TaGFwZTtcbiAgeDogbnVtYmVyO1xuICB5OiBudW1iZXI7XG4gIGJhc2VYOiBudW1iZXI7XG4gIGJhc2VZOiBudW1iZXI7XG4gIGJvYlBoYXNlOiBudW1iZXI7XG4gIGNvbnRhaW5lcjogUGhhc2VyLkdhbWVPYmplY3RzLkNvbnRhaW5lcjtcbiAgYmFkZ2VHZng6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbn1cblxuaW50ZXJmYWNlIEhlbHBlclRDZWxsVW5pdCB7XG4gIHNoYXBlOiBBbnRpZ2VuU2hhcGU7XG4gIHg6IG51bWJlcjtcbiAgeTogbnVtYmVyO1xuICBiYXNlWDogbnVtYmVyO1xuICBiYXNlWTogbnVtYmVyO1xuICBzcHJpdGU6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcmluZ0dmeDogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBiYWRnZUdmeDogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBsYWJlbDogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIGNoZWVyVGltZXI6IG51bWJlcjtcbn1cblxuaW50ZXJmYWNlIFNwZWN0YXRvckNlbGwge1xuICB4OiBudW1iZXI7XG4gIHk6IG51bWJlcjtcbiAgYmFzZVk6IG51bWJlcjtcbiAgc3ByaXRlOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHBoYXNlOiBudW1iZXI7XG4gIGNoZWVyVGltZXI6IG51bWJlcjtcbn1cblxuaW50ZXJmYWNlIFZpcmFsRGVjb3lVbml0IHtcbiAgc2VnbWVudDogVmVzc2VsU2VnbWVudDtcbiAgdDogbnVtYmVyO1xuICBkaXI6IG51bWJlcjtcbiAgc3BlZWQ6IG51bWJlcjtcbiAgbGF0ZXJhbE9mZnNldDogbnVtYmVyO1xuICB4OiBudW1iZXI7XG4gIHk6IG51bWJlcjtcbiAgYWN0aXZlOiBib29sZWFuO1xuICByZXNwYXduVGltZXI6IG51bWJlcjtcbiAgc3ByaXRlOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG59XG5cbmludGVyZmFjZSBBbnRpYm9keVVuaXQge1xuICBzZWdtZW50OiBWZXNzZWxTZWdtZW50O1xuICB0OiBudW1iZXI7XG4gIGRpcjogbnVtYmVyO1xuICBzcGVlZDogbnVtYmVyO1xuICB4OiBudW1iZXI7XG4gIHk6IG51bWJlcjtcbiAgc3ByaXRlOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG59XG5cbmludGVyZmFjZSBJbmZsYW1tYXRpb25CbG9jayB7XG4gIHNlZ21lbnQ6IFZlc3NlbFNlZ21lbnQ7XG4gIHN0YXRlOiAnd2FybmluZycgfCAnYWN0aXZlJztcbiAgdGltZXI6IG51bWJlcjtcbiAgZHVyYXRpb246IG51bWJlcjtcbn1cblxuaW50ZXJmYWNlIEZsb3dDaGV2cm9uIHtcbiAgc2VnbWVudDogVmVzc2VsU2VnbWVudDtcbiAgdDogbnVtYmVyO1xuICBsYXRlcmFsOiBudW1iZXI7XG59XG5cbmludGVyZmFjZSBGbG9hdGluZ0Jhbm5lciB7XG4gIHRleHQ6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICB2eTogbnVtYmVyO1xuICBsaWZlOiBudW1iZXI7XG4gIG1heExpZmU6IG51bWJlcjtcbn1cblxuaW50ZXJmYWNlIFNwYXJrUGFydGljbGUge1xuICB4OiBudW1iZXI7XG4gIHk6IG51bWJlcjtcbiAgdng6IG51bWJlcjtcbiAgdnk6IG51bWJlcjtcbiAgY29sb3I6IG51bWJlcjtcbiAgcmFkaXVzOiBudW1iZXI7XG4gIGxpZmU6IG51bWJlcjtcbiAgbWF4TGlmZTogbnVtYmVyO1xufVxuXG5leHBvcnQgY2xhc3MgR2FtZVNjZW5lIGV4dGVuZHMgUGhhc2VyLlNjZW5lIHtcbiAgcHJpdmF0ZSBhdWRpbyE6IEdhbWVBdWRpbztcbiAgcHJpdmF0ZSB1aSE6IEdhbWVVSTtcbiAgcHJpdmF0ZSBzYXZlRGF0YTogU2F2ZURhdGEgPSB7IC4uLkRFRkFVTFRfU0FWRSwgdXBncmFkZXM6IHsgLi4uREVGQVVMVF9VUEdSQURFUyB9IH07XG4gIHByaXZhdGUgdW5zdWJBdXRvU2F2ZTogKCgpID0+IHZvaWQpIHwgbnVsbCA9IG51bGw7XG5cbiAgLy8gU2NyZWVuICYgcnVuIHN0YXRlXG4gIHByaXZhdGUgc2NyZWVuOiBHYW1lU3RhdGVTbmFwc2hvdFsnc2NyZWVuJ10gPSAndGl0bGUnO1xuICBwcml2YXRlIHdhdmUgPSAxO1xuICBwcml2YXRlIHNjb3JlID0gMDtcbiAgcHJpdmF0ZSBkZWxpdmVyaWVzID0gMDtcbiAgcHJpdmF0ZSBkZWxpdmVyaWVzTmVlZGVkID0gMztcbiAgcHJpdmF0ZSB0aW1lTGVmdCA9IDQyO1xuICBwcml2YXRlIG1heFRpbWUgPSA0MjtcbiAgcHJpdmF0ZSByZXNldHMgPSAwO1xuICBwcml2YXRlIHdhdmVDbGVhcmVkUGVuZGluZyA9IGZhbHNlO1xuICBwcml2YXRlIHJlc2V0TG9ja1RpbWVyID0gMDtcbiAgcHJpdmF0ZSBlbGFwc2VkID0gMDtcblxuICAvLyBQbGF5ZXIgc3RhdGVcbiAgcHJpdmF0ZSBwbGF5ZXJYID0gV09VTkRfSFVCLng7XG4gIHByaXZhdGUgcGxheWVyWSA9IFdPVU5EX0hVQi55O1xuICBwcml2YXRlIHBsYXllclZ4ID0gMDtcbiAgcHJpdmF0ZSBwbGF5ZXJWeSA9IDA7XG4gIHByaXZhdGUgcGxheWVyQW5nbGUgPSAwO1xuICBwcml2YXRlIGNhcnJ5aW5nOiBBbnRpZ2VuU2hhcGUgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBkYXNoRW5lcmd5ID0gMTsgLy8gMC4uMVxuICBwcml2YXRlIGRhc2hBY3RpdmVUaW1lciA9IDA7XG4gIHByaXZhdGUgc3R1blRpbWVyID0gMDtcbiAgcHJpdmF0ZSBpbnZ1bG5UaW1lciA9IDA7XG4gIHByaXZhdGUgbWlzbWF0Y2hDb29sZG93biA9IDA7XG4gIHByaXZhdGUgbGFzdEluU3VyZ2UgPSBmYWxzZTtcblxuICAvLyBEeW5hbWljIHdvcmxkIGV2ZW50c1xuICBwcml2YXRlIGFjdGl2ZUJsb2NrczogSW5mbGFtbWF0aW9uQmxvY2tbXSA9IFtdO1xuICBwcml2YXRlIG5leHRCbG9ja1RpbWVyID0gNi41O1xuICBwcml2YXRlIHN1cmdlQnJhbmNoOiBCcmFuY2hJZCB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIHN1cmdlVGltZXIgPSAwO1xuICBwcml2YXRlIG5leHRTdXJnZVRpbWVyID0gNS41O1xuXG4gIC8vIERpc3BsYXkgb2JqZWN0c1xuICBwcml2YXRlIGJnVGlsZSE6IFBoYXNlci5HYW1lT2JqZWN0cy5UaWxlU3ByaXRlO1xuICBwcml2YXRlIG5ldHdvcmtCYXNlR2Z4ITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIG5ldHdvcmtEeW5HZnghOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgd291bmRTcHJpdGUhOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHByaXZhdGUgbHltcGhTcHJpdGUhOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHByaXZhdGUgcGxheWVyU3ByaXRlITogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcml2YXRlIGNhcnJpZWRCYWRnZUdmeCE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBmeEdmeCE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcblxuICBwcml2YXRlIHBpY2t1cHM6IEFudGlnZW5QaWNrdXBbXSA9IFtdO1xuICBwcml2YXRlIGhlbHBlckNlbGxzOiBIZWxwZXJUQ2VsbFVuaXRbXSA9IFtdO1xuICBwcml2YXRlIHNwZWN0YXRvcnM6IFNwZWN0YXRvckNlbGxbXSA9IFtdO1xuICBwcml2YXRlIGRlY295czogVmlyYWxEZWNveVVuaXRbXSA9IFtdO1xuICBwcml2YXRlIGFudGlib2RpZXM6IEFudGlib2R5VW5pdFtdID0gW107XG4gIHByaXZhdGUgY2hldnJvbnM6IEZsb3dDaGV2cm9uW10gPSBbXTtcbiAgcHJpdmF0ZSBmbG9hdGluZ1RleHRzOiBGbG9hdGluZ0Jhbm5lcltdID0gW107XG4gIHByaXZhdGUgc3BhcmtzOiBTcGFya1BhcnRpY2xlW10gPSBbXTtcblxuICAvLyBDYW52YXMgSFVEIChzY3JvbGxGYWN0b3IgMClcbiAgcHJpdmF0ZSBodWRDb250YWluZXIhOiBQaGFzZXIuR2FtZU9iamVjdHMuQ29udGFpbmVyO1xuICBwcml2YXRlIGh1ZFBhbmVsR2Z4ITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIGh1ZFRpbWVyVGV4dCE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBwcml2YXRlIGh1ZFdhdmVUZXh0ITogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHByaXZhdGUgaHVkU2NvcmVUZXh0ITogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHByaXZhdGUgaHVkSW50ZWxUZXh0ITogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHByaXZhdGUgaHVkQ2FycnlMYWJlbCE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBwcml2YXRlIGh1ZENhcnJ5U3ViITogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHByaXZhdGUgaHVkRXZlbnRUZXh0ITogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHByaXZhdGUgaHVkRGFzaExhYmVsITogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHByaXZhdGUgaHVkQnRuTGFiITogUGhhc2VyLkdhbWVPYmplY3RzLkNvbnRhaW5lcjtcbiAgcHJpdmF0ZSBodWRCdG5QYXVzZSE6IFBoYXNlci5HYW1lT2JqZWN0cy5Db250YWluZXI7XG4gIHByaXZhdGUgaHVkQnRuTXV0ZSE6IFBoYXNlci5HYW1lT2JqZWN0cy5Db250YWluZXI7XG4gIHByaXZhdGUgaHVkTXV0ZUxhYmVsITogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHByaXZhdGUgbWluaW1hcEdmeCE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBuYXZBcnJvd0dmeCE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcblxuICAvLyBJbnB1dCBrZXlzXG4gIHByaXZhdGUgY3Vyc29ycyE6IFBoYXNlci5UeXBlcy5JbnB1dC5LZXlib2FyZC5DdXJzb3JLZXlzO1xuICBwcml2YXRlIGtleVchOiBQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuS2V5O1xuICBwcml2YXRlIGtleUEhOiBQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuS2V5O1xuICBwcml2YXRlIGtleVMhOiBQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuS2V5O1xuICBwcml2YXRlIGtleUQhOiBQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuS2V5O1xuICBwcml2YXRlIGtleVNwYWNlITogUGhhc2VyLklucHV0LktleWJvYXJkLktleTtcbiAgcHJpdmF0ZSBrZXlTaGlmdCE6IFBoYXNlci5JbnB1dC5LZXlib2FyZC5LZXk7XG4gIHByaXZhdGUga2V5UCE6IFBoYXNlci5JbnB1dC5LZXlib2FyZC5LZXk7XG4gIHByaXZhdGUga2V5RXNjITogUGhhc2VyLklucHV0LktleWJvYXJkLktleTtcbiAgcHJpdmF0ZSBrZXlNITogUGhhc2VyLklucHV0LktleWJvYXJkLktleTtcbiAgcHJpdmF0ZSBrZXlVITogUGhhc2VyLklucHV0LktleWJvYXJkLktleTtcbiAgcHJpdmF0ZSBwcmV2R2FtZXBhZERhc2ggPSBmYWxzZTtcblxuICAvLyBMYXlvdXQgYm91bmRzXG4gIHByaXZhdGUgdmlld1cgPSAxMjgwO1xuICBwcml2YXRlIHZpZXdIID0gNzIwO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHN1cGVyKCdHYW1lU2NlbmUnKTtcbiAgfVxuXG4gIHB1YmxpYyBwcmVsb2FkKCk6IHZvaWQge1xuICAgIHRoaXMubG9hZC5pbWFnZSgndGlzc3VlX2JnJywgJ2Fzc2V0cy9iYWNrZ3JvdW5kcy90aXNzdWVfYmcucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdkZW5kcml0aWNfY2VsbCcsICdhc3NldHMvc3ByaXRlcy9kZW5kcml0aWNfY2VsbC5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ3ZpcmFsX2RlY295JywgJ2Fzc2V0cy9zcHJpdGVzL3ZpcmFsX2RlY295LnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnYW50aWJvZHlfcGF0cm9sJywgJ2Fzc2V0cy9zcHJpdGVzL2FudGlib2R5X3BhdHJvbC5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2hlbHBlcl90Y2VsbCcsICdhc3NldHMvc3ByaXRlcy9oZWxwZXJfdGNlbGwucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCd3b3VuZF9zaXRlJywgJ2Fzc2V0cy9zcHJpdGVzL3dvdW5kX3NpdGUucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdseW1waF9ub2RlJywgJ2Fzc2V0cy9zcHJpdGVzL2x5bXBoX25vZGUucG5nJyk7XG4gIH1cblxuICBwdWJsaWMgY3JlYXRlKCk6IHZvaWQge1xuICAgIC8vIFJlc2V0IHBlci1ydW4gZmxhZ3MgY2xlYW5seVxuICAgIHRoaXMuc2NyZWVuID0gJ3RpdGxlJztcbiAgICB0aGlzLndhdmUgPSAxO1xuICAgIHRoaXMuc2NvcmUgPSAwO1xuICAgIHRoaXMuZGVsaXZlcmllcyA9IDA7XG4gICAgdGhpcy5yZXNldHMgPSAwO1xuICAgIHRoaXMuY2FycnlpbmcgPSBudWxsO1xuICAgIHRoaXMud2F2ZUNsZWFyZWRQZW5kaW5nID0gZmFsc2U7XG4gICAgdGhpcy5yZXNldExvY2tUaW1lciA9IDA7XG4gICAgdGhpcy5lbGFwc2VkID0gMDtcbiAgICB0aGlzLmFjdGl2ZUJsb2NrcyA9IFtdO1xuICAgIHRoaXMuc3VyZ2VCcmFuY2ggPSBudWxsO1xuICAgIHRoaXMuc3VyZ2VUaW1lciA9IDA7XG4gICAgdGhpcy5waWNrdXBzID0gW107XG4gICAgdGhpcy5oZWxwZXJDZWxscyA9IFtdO1xuICAgIHRoaXMuc3BlY3RhdG9ycyA9IFtdO1xuICAgIHRoaXMuZGVjb3lzID0gW107XG4gICAgdGhpcy5hbnRpYm9kaWVzID0gW107XG4gICAgdGhpcy5jaGV2cm9ucyA9IFtdO1xuICAgIHRoaXMuZmxvYXRpbmdUZXh0cyA9IFtdO1xuICAgIHRoaXMuc3BhcmtzID0gW107XG5cbiAgICB0aGlzLmF1ZGlvID0gbmV3IEdhbWVBdWRpbygpO1xuICAgIHRoaXMudWkgPSBuZXcgR2FtZVVJKHtcbiAgICAgIG9uU3RhcnQ6ICgpID0+IHRoaXMuc3RhcnRHYW1lKCksXG4gICAgICBvbkJ1eVVwZ3JhZGU6IChpZCkgPT4gdGhpcy5idXlVcGdyYWRlKGlkKSxcbiAgICAgIG9uQ29udGludWVGcm9tTGFiOiAoKSA9PiB0aGlzLmNvbnRpbnVlRnJvbUxhYigpLFxuICAgICAgb25SZXN1bWU6ICgpID0+IHRoaXMucmVzdW1lR2FtZSgpLFxuICAgICAgb25PcGVuTGFiRnJvbVBhdXNlOiAoKSA9PiB0aGlzLm9wZW5MYWIoZmFsc2UpLFxuICAgICAgb25SZXN0YXJ0V2F2ZTogKCkgPT4ge1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ2NsaWNrJyk7XG4gICAgICAgIHRoaXMuc3RhcnRXYXZlKHRoaXMud2F2ZSk7XG4gICAgICAgIHRoaXMuc2NyZWVuID0gJ3BsYXlpbmcnO1xuICAgICAgICB0aGlzLnVpLnNob3dQbGF5aW5nKCk7XG4gICAgICB9LFxuICAgICAgb25Ub2dnbGVNdXRlOiAoKSA9PiB0aGlzLnRvZ2dsZU11dGUoKSxcbiAgICB9KTtcblxuICAgIC8vIEh5ZHJhdGUgc2F2ZWQgcHJvZ3Jlc3Npb24gYXN5bmNocm9ub3VzbHlcbiAgICBsb2FkUHJvZ3Jlc3MoKS50aGVuKChsb2FkZWQpID0+IHtcbiAgICAgIHRoaXMuc2F2ZURhdGEgPSBsb2FkZWQ7XG4gICAgICB0aGlzLnVuc3ViQXV0b1NhdmUgPSBiaW5kQXV0b1NhdmUoKCkgPT4gdGhpcy5zYXZlRGF0YSk7XG4gICAgfSk7XG5cbiAgICAvLyBXb3JsZCBib3VuZHMgJiB0aWxlZCBkYXJrLXRlYWwgY2VsbHVsYXIgYmFja2dyb3VuZFxuICAgIHRoaXMuY2FtZXJhcy5tYWluLnNldEJvdW5kcygwLCAwLCBXT1JMRF9XLCBXT1JMRF9IKTtcbiAgICB0aGlzLmJnVGlsZSA9IHRoaXMuYWRkXG4gICAgICAudGlsZVNwcml0ZShXT1JMRF9XICogMC41LCBXT1JMRF9IICogMC41LCBXT1JMRF9XLCBXT1JMRF9ILCAndGlzc3VlX2JnJylcbiAgICAgIC5zZXREZXB0aCgwKVxuICAgICAgLnNldFRpbnQoMHg4OGM0YmUpO1xuXG4gICAgLy8gU3RhdGljIGVtZXJhbGQgaGlnaHdheSBnZW9tZXRyeVxuICAgIHRoaXMubmV0d29ya0Jhc2VHZnggPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDIpO1xuICAgIHRoaXMuZHJhd1N0YXRpY05ldHdvcmsoKTtcblxuICAgIC8vIER5bmFtaWMgZmxvdyBjaGV2cm9ucywgc3VyZ2VzLCBhbmQgaW5mbGFtbWF0aW9uIHJvYWRibG9ja3NcbiAgICB0aGlzLm5ldHdvcmtEeW5HZnggPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDQpO1xuICAgIHRoaXMuaW5pdEZsb3dDaGV2cm9ucygpO1xuXG4gICAgLy8gV291bmQgU2l0ZSAmIEx5bXBoIE5vZGUgaGVhZHF1YXJ0ZXJzIHNwcml0ZXNcbiAgICB0aGlzLndvdW5kU3ByaXRlID0gdGhpcy5hZGRcbiAgICAgIC5pbWFnZShXT1VORF9IVUIueCwgV09VTkRfSFVCLnksICd3b3VuZF9zaXRlJylcbiAgICAgIC5zZXREaXNwbGF5U2l6ZSgyMzAsIDIzMClcbiAgICAgIC5zZXREZXB0aCg1KVxuICAgICAgLnNldEFscGhhKDAuOTIpO1xuXG4gICAgdGhpcy5seW1waFNwcml0ZSA9IHRoaXMuYWRkXG4gICAgICAuaW1hZ2UoTFlNUEhfSFVCLngsIExZTVBIX0hVQi55LCAnbHltcGhfbm9kZScpXG4gICAgICAuc2V0RGlzcGxheVNpemUoMjcwLCAyNzApXG4gICAgICAuc2V0RGVwdGgoNSlcbiAgICAgIC5zZXRBbHBoYSgwLjkpO1xuXG4gICAgLy8gV29ybGQgbGFiZWxzIGZvciBsYW5kbWFya3NcbiAgICB0aGlzLmFkZFxuICAgICAgLnRleHQoV09VTkRfSFVCLngsIFdPVU5EX0hVQi55IC0gMTQ4LCAnV09VTkQgU0lURScsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ0NoYWtyYVBldGNoJyxcbiAgICAgICAgZm9udFNpemU6ICcyMHB4JyxcbiAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICAgIGNvbG9yOiAnI2ZmOWI4NScsXG4gICAgICAgIHN0cm9rZTogJyMwNDE0MWEnLFxuICAgICAgICBzdHJva2VUaGlja25lc3M6IDUsXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUpXG4gICAgICAuc2V0RGVwdGgoNik7XG5cbiAgICB0aGlzLmFkZFxuICAgICAgLnRleHQoTFlNUEhfSFVCLngsIExZTVBIX0hVQi55IC0gMTg4LCAnTFlNUEggTk9ERSBIUScsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ0NoYWtyYVBldGNoJyxcbiAgICAgICAgZm9udFNpemU6ICcyMnB4JyxcbiAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICAgIGNvbG9yOiAnIzZlZmZjYicsXG4gICAgICAgIHN0cm9rZTogJyMwNDE0MWEnLFxuICAgICAgICBzdHJva2VUaGlja25lc3M6IDUsXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUpXG4gICAgICAuc2V0RGVwdGgoNik7XG5cbiAgICAvLyBTcGVjdGF0b3IgaW1tdW5lIGNlbGxzIGFyb3VuZCBMeW1waCBOb2RlIHRoYXQgbGlnaHQgdXAgYW5kIGNoZWVyIG9uIGRlbGl2ZXJ5XG4gICAgdGhpcy5jcmVhdGVTcGVjdGF0b3JzKCk7XG5cbiAgICAvLyBQbGF5ZXIgRGVuZHJpdGljIENlbGwgY291cmllclxuICAgIHRoaXMucGxheWVyU3ByaXRlID0gdGhpcy5hZGRcbiAgICAgIC5pbWFnZSh0aGlzLnBsYXllclgsIHRoaXMucGxheWVyWSwgJ2RlbmRyaXRpY19jZWxsJylcbiAgICAgIC5zZXREaXNwbGF5U2l6ZSg3NiwgNzYpXG4gICAgICAuc2V0RGVwdGgoMTUpO1xuXG4gICAgdGhpcy5jYXJyaWVkQmFkZ2VHZnggPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDE2KTtcbiAgICB0aGlzLmZ4R2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCgxOCk7XG5cbiAgICAvLyBCdWlsZCBpbml0aWFsIHdhdmUgZW50aXRpZXMgc28gdGhlIHRpdGxlIHNjcmVlbiBzaXRzIG92ZXIgYSB2aWJyYW50IGxpdmUgd29ybGRcbiAgICB0aGlzLnN0YXJ0V2F2ZSgxKTtcblxuICAgIC8vIENlbnRlciBjYW1lcmEgb3ZlciB0aGUgYnJhbmNoaW5nIGVtZXJhbGQgbmV0d29yayBvbiB0aGUgdGl0bGUgc2NyZWVuXG4gICAgdGhpcy5jYW1lcmFzLm1haW4uY2VudGVyT24oOTgwLCA2NDApO1xuXG4gICAgLy8gQnVpbGQgQ2FudmFzIEhVRFxuICAgIHRoaXMuY3JlYXRlSHVkKCk7XG5cbiAgICAvLyBCaW5kIGtleWJvYXJkIGlucHV0c1xuICAgIGNvbnN0IGtiID0gdGhpcy5pbnB1dC5rZXlib2FyZCE7XG4gICAgdGhpcy5jdXJzb3JzID0ga2IuY3JlYXRlQ3Vyc29yS2V5cygpO1xuICAgIHRoaXMua2V5VyA9IGtiLmFkZEtleShQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuS2V5Q29kZXMuVyk7XG4gICAgdGhpcy5rZXlBID0ga2IuYWRkS2V5KFBoYXNlci5JbnB1dC5LZXlib2FyZC5LZXlDb2Rlcy5BKTtcbiAgICB0aGlzLmtleVMgPSBrYi5hZGRLZXkoUGhhc2VyLklucHV0LktleWJvYXJkLktleUNvZGVzLlMpO1xuICAgIHRoaXMua2V5RCA9IGtiLmFkZEtleShQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuS2V5Q29kZXMuRCk7XG4gICAgdGhpcy5rZXlTcGFjZSA9IGtiLmFkZEtleShQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuS2V5Q29kZXMuU1BBQ0UpO1xuICAgIHRoaXMua2V5U2hpZnQgPSBrYi5hZGRLZXkoUGhhc2VyLklucHV0LktleWJvYXJkLktleUNvZGVzLlNISUZUKTtcbiAgICB0aGlzLmtleVAgPSBrYi5hZGRLZXkoUGhhc2VyLklucHV0LktleWJvYXJkLktleUNvZGVzLlApO1xuICAgIHRoaXMua2V5RXNjID0ga2IuYWRkS2V5KFBoYXNlci5JbnB1dC5LZXlib2FyZC5LZXlDb2Rlcy5FU0MpO1xuICAgIHRoaXMua2V5TSA9IGtiLmFkZEtleShQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuS2V5Q29kZXMuTSk7XG4gICAgdGhpcy5rZXlVID0ga2IuYWRkS2V5KFBoYXNlci5JbnB1dC5LZXlib2FyZC5LZXlDb2Rlcy5VKTtcblxuICAgIGtiLm9uKCdrZXlkb3duLVAnLCAoKSA9PiB0aGlzLnRvZ2dsZVBhdXNlKCkpO1xuICAgIGtiLm9uKCdrZXlkb3duLUVTQycsICgpID0+IHRoaXMudG9nZ2xlUGF1c2UoKSk7XG4gICAga2Iub24oJ2tleWRvd24tTScsICgpID0+IHRoaXMudG9nZ2xlTXV0ZSgpKTtcbiAgICBrYi5vbigna2V5ZG93bi1VJywgKCkgPT4ge1xuICAgICAgaWYgKHRoaXMuc2NyZWVuID09PSAncGxheWluZycpIHRoaXMub3BlbkxhYihmYWxzZSk7XG4gICAgfSk7XG5cbiAgICAvLyBSZXNwb25zaXZlIGxheW91dFxuICAgIHRoaXMuaGFuZGxlUmVzaXplKHRoaXMuc2NhbGUud2lkdGgsIHRoaXMuc2NhbGUuaGVpZ2h0KTtcbiAgICBjb25zdCBvblJlc2l6ZSA9IChnYW1lU2l6ZTogUGhhc2VyLlN0cnVjdHMuU2l6ZSkgPT4ge1xuICAgICAgdGhpcy5oYW5kbGVSZXNpemUoZ2FtZVNpemUud2lkdGgsIGdhbWVTaXplLmhlaWdodCk7XG4gICAgfTtcbiAgICB0aGlzLnNjYWxlLm9uKCdyZXNpemUnLCBvblJlc2l6ZSk7XG5cbiAgICAvLyBDbGVhbiB1cCBsaXN0ZW5lcnMgb24gc2h1dGRvd25cbiAgICB0aGlzLmV2ZW50cy5vbmNlKCdzaHV0ZG93bicsICgpID0+IHtcbiAgICAgIHRoaXMuc2NhbGUub2ZmKCdyZXNpemUnLCBvblJlc2l6ZSk7XG4gICAgICBpZiAodGhpcy51bnN1YkF1dG9TYXZlKSB7XG4gICAgICAgIHRoaXMudW5zdWJBdXRvU2F2ZSgpO1xuICAgICAgICB0aGlzLnVuc3ViQXV0b1NhdmUgPSBudWxsO1xuICAgICAgfVxuICAgICAgdGhpcy5hdWRpby5kaXNwb3NlKCk7XG4gICAgfSk7XG5cbiAgICAvLyBFeHBvc2Ugd2luZG93LmdhbWUgZGVidWcgJiBkZXRlcm1pbmlzdGljIHNpbXVsYXRpb24gaGFuZGxlXG4gICAgdGhpcy5yZWdpc3RlcldpbmRvd0dhbWUoKTtcblxuICAgIC8vIFVubG9jayBzdGFydCBidXR0b24gJiBzaG93IHRpdGxlIG92ZXIgbGl2ZSB3b3JsZFxuICAgIHRoaXMudWkuc2V0UmVhZHkoKTtcbiAgICB0aGlzLnVpLnNob3dUaXRsZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSByZWdpc3RlcldpbmRvd0dhbWUoKTogdm9pZCB7XG4gICAgY29uc3Qgc2VsZiA9IHRoaXM7XG4gICAgd2luZG93LmdhbWUgPSB7XG4gICAgICBnZXQgc3RhdGUoKTogR2FtZVN0YXRlU25hcHNob3Qge1xuICAgICAgICByZXR1cm4ge1xuICAgICAgICAgIHNjcmVlbjogc2VsZi5zY3JlZW4sXG4gICAgICAgICAgc2NvcmU6IHNlbGYuc2NvcmUsXG4gICAgICAgICAgaW50ZWw6IHNlbGYuc2F2ZURhdGEuaW50ZWwsXG4gICAgICAgICAgd2F2ZTogc2VsZi53YXZlLFxuICAgICAgICAgIGRlbGl2ZXJpZXM6IHNlbGYuZGVsaXZlcmllcyxcbiAgICAgICAgICBkZWxpdmVyaWVzTmVlZGVkOiBzZWxmLmRlbGl2ZXJpZXNOZWVkZWQsXG4gICAgICAgICAgdGltZUxlZnQ6IE1hdGgucm91bmQoc2VsZi50aW1lTGVmdCAqIDEwMCkgLyAxMDAsXG4gICAgICAgICAgbWF4VGltZTogc2VsZi5tYXhUaW1lLFxuICAgICAgICAgIGNhcnJ5aW5nOiBzZWxmLmNhcnJ5aW5nLFxuICAgICAgICAgIGxpdmVzOiAxLFxuICAgICAgICAgIHJlc2V0czogc2VsZi5yZXNldHMsXG4gICAgICAgICAgcGxheWVyOiB7XG4gICAgICAgICAgICB4OiBNYXRoLnJvdW5kKHNlbGYucGxheWVyWCAqIDEwKSAvIDEwLFxuICAgICAgICAgICAgeTogTWF0aC5yb3VuZChzZWxmLnBsYXllclkgKiAxMCkgLyAxMCxcbiAgICAgICAgICAgIHZ4OiBNYXRoLnJvdW5kKHNlbGYucGxheWVyVnggKiAxMCkgLyAxMCxcbiAgICAgICAgICAgIHZ5OiBNYXRoLnJvdW5kKHNlbGYucGxheWVyVnkgKiAxMCkgLyAxMCxcbiAgICAgICAgICAgIGRhc2hpbmc6IHNlbGYuZGFzaEFjdGl2ZVRpbWVyID4gMCxcbiAgICAgICAgICAgIHN0dW5uZWQ6IHNlbGYuc3R1blRpbWVyID4gMCxcbiAgICAgICAgICB9LFxuICAgICAgICB9O1xuICAgICAgfSxcbiAgICAgIHNpbShzZWNvbmRzOiBudW1iZXIpIHtcbiAgICAgICAgY29uc3QgZHQgPSAxIC8gNjA7XG4gICAgICAgIGNvbnN0IHN0ZXBzID0gTWF0aC5tYXgoMSwgTWF0aC5yb3VuZChzZWNvbmRzIC8gZHQpKTtcbiAgICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBzdGVwczsgaSsrKSB7XG4gICAgICAgICAgc2VsZi5zdGVwU2ltdWxhdGlvbihkdCk7XG4gICAgICAgIH1cbiAgICAgICAgc2VsZi5yZW5kZXJEeW5hbWljVmlzdWFscygpO1xuICAgICAgfSxcbiAgICAgIHBhdXNlKCkge1xuICAgICAgICBzZWxmLnBhdXNlR2FtZSgpO1xuICAgICAgfSxcbiAgICAgIHJlc3VtZSgpIHtcbiAgICAgICAgc2VsZi5yZXN1bWVHYW1lKCk7XG4gICAgICB9LFxuICAgICAgc3RhcnRHYW1lKCkge1xuICAgICAgICBzZWxmLnN0YXJ0R2FtZSgpO1xuICAgICAgfSxcbiAgICAgIG9wZW5MYWIoKSB7XG4gICAgICAgIHNlbGYub3BlbkxhYihmYWxzZSk7XG4gICAgICB9LFxuICAgICAgbmV4dFdhdmUoKSB7XG4gICAgICAgIHNlbGYuY29udGludWVGcm9tTGFiKCk7XG4gICAgICB9LFxuICAgIH07XG4gIH1cblxuICBwdWJsaWMgc3RhcnRHYW1lKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ2NsaWNrJyk7XG4gICAgdGhpcy5zY29yZSA9IDA7XG4gICAgdGhpcy53YXZlID0gMTtcbiAgICB0aGlzLnJlc2V0cyA9IDA7XG4gICAgdGhpcy5zdGFydFdhdmUoMSk7XG4gICAgdGhpcy5jYW1lcmFzLm1haW4uc3RhcnRGb2xsb3codGhpcy5wbGF5ZXJTcHJpdGUsIHRydWUsIDAuMTIsIDAuMTIpO1xuICAgIHRoaXMuc2NyZWVuID0gJ3BsYXlpbmcnO1xuICAgIHRoaXMudWkuc2hvd1BsYXlpbmcoKTtcbiAgfVxuXG4gIHB1YmxpYyBwYXVzZUdhbWUoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcbiAgICB0aGlzLnNjcmVlbiA9ICdwYXVzZWQnO1xuICAgIHRoaXMudWkuc2hvd1BhdXNlKHRoaXMuYXVkaW8uaXNNdXRlZCgpKTtcbiAgfVxuXG4gIHB1YmxpYyByZXN1bWVHYW1lKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BhdXNlZCcpIHJldHVybjtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ2NsaWNrJyk7XG4gICAgdGhpcy5zY3JlZW4gPSAncGxheWluZyc7XG4gICAgdGhpcy51aS5zaG93UGxheWluZygpO1xuICB9XG5cbiAgcHJpdmF0ZSB0b2dnbGVQYXVzZSgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gPT09ICdwbGF5aW5nJykgdGhpcy5wYXVzZUdhbWUoKTtcbiAgICBlbHNlIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3BhdXNlZCcpIHRoaXMucmVzdW1lR2FtZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSB0b2dnbGVNdXRlKCk6IGJvb2xlYW4ge1xuICAgIGNvbnN0IG11dGVkID0gdGhpcy5hdWRpby50b2dnbGVNdXRlKCk7XG4gICAgaWYgKHRoaXMuaHVkTXV0ZUxhYmVsKSB7XG4gICAgICB0aGlzLmh1ZE11dGVMYWJlbC5zZXRUZXh0KG11dGVkID8gJ01VVEUnIDogJ1NGWCcpO1xuICAgIH1cbiAgICByZXR1cm4gbXV0ZWQ7XG4gIH1cblxuICBwdWJsaWMgb3BlbkxhYih3YXZlQ2xlYXJlZDogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMud2F2ZUNsZWFyZWRQZW5kaW5nID0gd2F2ZUNsZWFyZWQ7XG4gICAgdGhpcy5zY3JlZW4gPSAndXBncmFkZSc7XG4gICAgdGhpcy51aS5zaG93VXBncmFkZUxhYih0aGlzLnNhdmVEYXRhLCB7XG4gICAgICB3YXZlQ2xlYXJlZCxcbiAgICAgIHdhdmU6IHRoaXMud2F2ZSxcbiAgICAgIHNjb3JlOiB0aGlzLnNjb3JlLFxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBidXlVcGdyYWRlKGlkOiBVcGdyYWRlSWQpOiB2b2lkIHtcbiAgICBjb25zdCBkZWYgPSBVUEdSQURFX0NBVEFMT0cuZmluZCgodSkgPT4gdS5pZCA9PT0gaWQpO1xuICAgIGlmICghZGVmKSByZXR1cm47XG4gICAgY29uc3QgbHZsID0gdGhpcy5zYXZlRGF0YS51cGdyYWRlc1tpZF07XG4gICAgaWYgKGx2bCA+PSBkZWYubWF4TGV2ZWwpIHJldHVybjtcbiAgICBjb25zdCBjb3N0ID0gZ2V0VXBncmFkZUNvc3QoZGVmLCBsdmwpO1xuICAgIGlmICh0aGlzLnNhdmVEYXRhLmludGVsIDwgY29zdCkgcmV0dXJuO1xuXG4gICAgdGhpcy5zYXZlRGF0YS5pbnRlbCAtPSBjb3N0O1xuICAgIHRoaXMuc2F2ZURhdGEudXBncmFkZXNbaWRdID0gbHZsICsgMTtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ3VwZ3JhZGUnKTtcbiAgICBzYXZlUHJvZ3Jlc3ModGhpcy5zYXZlRGF0YSk7XG4gICAgdGhpcy51aS5yZW5kZXJVcGdyYWRlcyh0aGlzLnNhdmVEYXRhKTtcbiAgfVxuXG4gIHByaXZhdGUgY29udGludWVGcm9tTGFiKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnY2xpY2snKTtcbiAgICBpZiAodGhpcy53YXZlQ2xlYXJlZFBlbmRpbmcpIHtcbiAgICAgIHRoaXMud2F2ZUNsZWFyZWRQZW5kaW5nID0gZmFsc2U7XG4gICAgICB0aGlzLndhdmUgKz0gMTtcbiAgICAgIGlmICh0aGlzLndhdmUgPiB0aGlzLnNhdmVEYXRhLmJlc3RXYXZlKSB7XG4gICAgICAgIHRoaXMuc2F2ZURhdGEuYmVzdFdhdmUgPSB0aGlzLndhdmU7XG4gICAgICAgIHNhdmVQcm9ncmVzcyh0aGlzLnNhdmVEYXRhKTtcbiAgICAgIH1cbiAgICAgIHRoaXMuc3RhcnRXYXZlKHRoaXMud2F2ZSk7XG4gICAgfVxuICAgIHRoaXMuc2NyZWVuID0gJ3BsYXlpbmcnO1xuICAgIHRoaXMudWkuc2hvd1BsYXlpbmcoKTtcbiAgfVxuXG4gIHByaXZhdGUgc3RhcnRXYXZlKHdhdmVOdW06IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGNmZyA9IGdldFdhdmVDb25maWcod2F2ZU51bSk7XG4gICAgdGhpcy53YXZlID0gd2F2ZU51bTtcbiAgICB0aGlzLmRlbGl2ZXJpZXMgPSAwO1xuICAgIHRoaXMuZGVsaXZlcmllc05lZWRlZCA9IGNmZy5kZWxpdmVyaWVzTmVlZGVkO1xuICAgIHRoaXMubWF4VGltZSA9IGNmZy5iYXNlVGltZSArIHRoaXMuc2F2ZURhdGEudXBncmFkZXMudGltZXIgKiA0O1xuICAgIHRoaXMudGltZUxlZnQgPSB0aGlzLm1heFRpbWU7XG4gICAgdGhpcy5jYXJyeWluZyA9IG51bGw7XG4gICAgdGhpcy5kYXNoRW5lcmd5ID0gMTtcbiAgICB0aGlzLmRhc2hBY3RpdmVUaW1lciA9IDA7XG4gICAgdGhpcy5zdHVuVGltZXIgPSAwO1xuICAgIHRoaXMuaW52dWxuVGltZXIgPSAwLjY7XG4gICAgdGhpcy5yZXNldExvY2tUaW1lciA9IDA7XG5cbiAgICB0aGlzLnBsYXllclggPSBXT1VORF9IVUIueDtcbiAgICB0aGlzLnBsYXllclkgPSBXT1VORF9IVUIueTtcbiAgICB0aGlzLnBsYXllclZ4ID0gMDtcbiAgICB0aGlzLnBsYXllclZ5ID0gMDtcbiAgICB0aGlzLnBsYXllckFuZ2xlID0gMDtcbiAgICB0aGlzLnBsYXllclNwcml0ZS5zZXRQb3NpdGlvbih0aGlzLnBsYXllclgsIHRoaXMucGxheWVyWSk7XG5cbiAgICB0aGlzLmFjdGl2ZUJsb2NrcyA9IFtdO1xuICAgIHRoaXMubmV4dEJsb2NrVGltZXIgPSBjZmcuYmxvY2tJbnRlcnZhbCAqIDAuNztcbiAgICB0aGlzLnN1cmdlQnJhbmNoID0gbnVsbDtcbiAgICB0aGlzLnN1cmdlVGltZXIgPSAwO1xuICAgIHRoaXMubmV4dFN1cmdlVGltZXIgPSBjZmcuc3VyZ2VJbnRlcnZhbCAqIDAuNjtcblxuICAgIHRoaXMucmVidWlsZEhlbHBlclRDZWxscyhjZmcuc2hhcGVzKTtcbiAgICB0aGlzLnNwYXduV291bmRQaWNrdXBzKGNmZy5zaGFwZXMpO1xuICAgIHRoaXMucmVidWlsZERlY295cyhjZmcuZGVjb3lDb3VudCk7XG4gICAgdGhpcy5yZWJ1aWxkQW50aWJvZGllcyhjZmcuYW50aWJvZHlDb3VudCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdTdGF0aWNOZXR3b3JrKCk6IHZvaWQge1xuICAgIGNvbnN0IGcgPSB0aGlzLm5ldHdvcmtCYXNlR2Z4O1xuICAgIGcuY2xlYXIoKTtcblxuICAgIC8vIE91dGVyIGJpb2x1bWluZXNjZW50IGVtZXJhbGQgZ2xvd1xuICAgIGZvciAoY29uc3Qgc2VnIG9mIFZFU1NFTF9TRUdNRU5UUykge1xuICAgICAgZy5saW5lU3R5bGUoc2VnLndpZHRoICsgMjYsIDB4MGFmMGE0LCAwLjE0KTtcbiAgICAgIGcuYmVnaW5QYXRoKCk7XG4gICAgICBnLm1vdmVUbyhzZWcuYXgsIHNlZy5heSk7XG4gICAgICBnLmxpbmVUbyhzZWcuYngsIHNlZy5ieSk7XG4gICAgICBnLnN0cm9rZVBhdGgoKTtcbiAgICB9XG4gICAgZm9yIChjb25zdCBodWIgb2YgSFVCUykge1xuICAgICAgY29uc3QgZ2xvd0NvbG9yID0gaHViLmlkID09PSAnd291bmQnID8gMHhmZjVhNGUgOiAweDFhZmZhYTtcbiAgICAgIGcuZmlsbFN0eWxlKGdsb3dDb2xvciwgMC4xNCk7XG4gICAgICBnLmZpbGxDaXJjbGUoaHViLngsIGh1Yi55LCBodWIucmFkaXVzICsgMjIpO1xuICAgIH1cblxuICAgIC8vIENyaXNwIGRhcmstZW1lcmFsZCB2ZXNzZWwgd2FsbHNcbiAgICBmb3IgKGNvbnN0IHNlZyBvZiBWRVNTRUxfU0VHTUVOVFMpIHtcbiAgICAgIGcubGluZVN0eWxlKHNlZy53aWR0aCArIDgsIDB4MWNmN2IwLCAwLjc4KTtcbiAgICAgIGcuYmVnaW5QYXRoKCk7XG4gICAgICBnLm1vdmVUbyhzZWcuYXgsIHNlZy5heSk7XG4gICAgICBnLmxpbmVUbyhzZWcuYngsIHNlZy5ieSk7XG4gICAgICBnLnN0cm9rZVBhdGgoKTtcbiAgICAgIGcuZmlsbFN0eWxlKDB4MWNmN2IwLCAwLjc4KTtcbiAgICAgIGcuZmlsbENpcmNsZShzZWcuYXgsIHNlZy5heSwgKHNlZy53aWR0aCArIDgpICogMC41KTtcbiAgICAgIGcuZmlsbENpcmNsZShzZWcuYngsIHNlZy5ieSwgKHNlZy53aWR0aCArIDgpICogMC41KTtcbiAgICB9XG4gICAgZm9yIChjb25zdCBodWIgb2YgSFVCUykge1xuICAgICAgY29uc3QgYm9yZGVyQ29sb3IgPSBodWIuaWQgPT09ICd3b3VuZCcgPyAweGZmNzA1YyA6IDB4MjZmN2IwO1xuICAgICAgZy5maWxsU3R5bGUoYm9yZGVyQ29sb3IsIDAuNzIpO1xuICAgICAgZy5maWxsQ2lyY2xlKGh1Yi54LCBodWIueSwgaHViLnJhZGl1cyArIDUpO1xuICAgIH1cblxuICAgIC8vIERlZXAgbHVtaW5vdXMgZW1lcmFsZCBpbnRlcmlvciBsdW1lblxuICAgIGZvciAoY29uc3Qgc2VnIG9mIFZFU1NFTF9TRUdNRU5UUykge1xuICAgICAgZy5saW5lU3R5bGUoc2VnLndpZHRoIC0gNCwgMHgwODNiMzYsIDEpO1xuICAgICAgZy5iZWdpblBhdGgoKTtcbiAgICAgIGcubW92ZVRvKHNlZy5heCwgc2VnLmF5KTtcbiAgICAgIGcubGluZVRvKHNlZy5ieCwgc2VnLmJ5KTtcbiAgICAgIGcuc3Ryb2tlUGF0aCgpO1xuICAgICAgZy5maWxsU3R5bGUoMHgwODNiMzYsIDEpO1xuICAgICAgZy5maWxsQ2lyY2xlKHNlZy5heCwgc2VnLmF5LCAoc2VnLndpZHRoIC0gNCkgKiAwLjUpO1xuICAgICAgZy5maWxsQ2lyY2xlKHNlZy5ieCwgc2VnLmJ5LCAoc2VnLndpZHRoIC0gNCkgKiAwLjUpO1xuICAgIH1cbiAgICBmb3IgKGNvbnN0IGh1YiBvZiBIVUJTKSB7XG4gICAgICBjb25zdCBmaWxsQ29sb3IgPSBodWIuaWQgPT09ICd3b3VuZCcgPyAweDI2MTIxYiA6IDB4MDczYjM0O1xuICAgICAgZy5maWxsU3R5bGUoZmlsbENvbG9yLCAxKTtcbiAgICAgIGcuZmlsbENpcmNsZShodWIueCwgaHViLnksIGh1Yi5yYWRpdXMgLSAyKTtcbiAgICB9XG5cbiAgICAvLyBTdWJ0bGUgaW5uZXIgaGlnaGxpZ2h0IHJhaWxzXG4gICAgZm9yIChjb25zdCBzZWcgb2YgVkVTU0VMX1NFR01FTlRTKSB7XG4gICAgICBnLmxpbmVTdHlsZShzZWcud2lkdGggLSAyOCwgMHgwZTU5NGMsIDAuNDIpO1xuICAgICAgZy5iZWdpblBhdGgoKTtcbiAgICAgIGcubW92ZVRvKHNlZy5heCwgc2VnLmF5KTtcbiAgICAgIGcubGluZVRvKHNlZy5ieCwgc2VnLmJ5KTtcbiAgICAgIGcuc3Ryb2tlUGF0aCgpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgaW5pdEZsb3dDaGV2cm9ucygpOiB2b2lkIHtcbiAgICB0aGlzLmNoZXZyb25zID0gW107XG4gICAgZm9yIChjb25zdCBzZWcgb2YgVkVTU0VMX1NFR01FTlRTKSB7XG4gICAgICBjb25zdCBsZW4gPSBNYXRoLmh5cG90KHNlZy5ieCAtIHNlZy5heCwgc2VnLmJ5IC0gc2VnLmF5KTtcbiAgICAgIGNvbnN0IGNvdW50ID0gTWF0aC5tYXgoMywgTWF0aC5mbG9vcihsZW4gLyA5NSkpO1xuICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBjb3VudDsgaSsrKSB7XG4gICAgICAgIHRoaXMuY2hldnJvbnMucHVzaCh7XG4gICAgICAgICAgc2VnbWVudDogc2VnLFxuICAgICAgICAgIHQ6IGkgLyBjb3VudCxcbiAgICAgICAgICBsYXRlcmFsOiAoKGkgJSAyKSAqIDIgLSAxKSAqIDE0LFxuICAgICAgICB9KTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGNyZWF0ZVNwZWN0YXRvcnMoKTogdm9pZCB7XG4gICAgY29uc3Qgb2Zmc2V0cyA9IFtcbiAgICAgIHsgZHg6IC0xNTAsIGR5OiAtMTMwIH0sXG4gICAgICB7IGR4OiAxNTUsIGR5OiAtMTIwIH0sXG4gICAgICB7IGR4OiAtMTU1LCBkeTogMTM1IH0sXG4gICAgICB7IGR4OiAxNTAsIGR5OiAxMzAgfSxcbiAgICAgIHsgZHg6IDAsIGR5OiAxODUgfSxcbiAgICBdO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgb2Zmc2V0cy5sZW5ndGg7IGkrKykge1xuICAgICAgY29uc3Qgc3ggPSBMWU1QSF9IVUIueCArIG9mZnNldHNbaV0uZHg7XG4gICAgICBjb25zdCBzeSA9IExZTVBIX0hVQi55ICsgb2Zmc2V0c1tpXS5keTtcbiAgICAgIGNvbnN0IHNwcml0ZSA9IHRoaXMuYWRkXG4gICAgICAgIC5pbWFnZShzeCwgc3ksICdoZWxwZXJfdGNlbGwnKVxuICAgICAgICAuc2V0RGlzcGxheVNpemUoNDQsIDQ0KVxuICAgICAgICAuc2V0VGludCgweDdhZjVkNClcbiAgICAgICAgLnNldEFscGhhKDAuNzUpXG4gICAgICAgIC5zZXREZXB0aCg2KTtcbiAgICAgIHRoaXMuc3BlY3RhdG9ycy5wdXNoKHtcbiAgICAgICAgeDogc3gsXG4gICAgICAgIHk6IHN5LFxuICAgICAgICBiYXNlWTogc3ksXG4gICAgICAgIHNwcml0ZSxcbiAgICAgICAgcGhhc2U6IGkgKiAxLjEsXG4gICAgICAgIGNoZWVyVGltZXI6IDAsXG4gICAgICB9KTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHJlYnVpbGRIZWxwZXJUQ2VsbHMoc2hhcGVzOiBBbnRpZ2VuU2hhcGVbXSk6IHZvaWQge1xuICAgIGZvciAoY29uc3QgaCBvZiB0aGlzLmhlbHBlckNlbGxzKSB7XG4gICAgICBoLnNwcml0ZS5kZXN0cm95KCk7XG4gICAgICBoLnJpbmdHZnguZGVzdHJveSgpO1xuICAgICAgaC5iYWRnZUdmeC5kZXN0cm95KCk7XG4gICAgICBoLmxhYmVsLmRlc3Ryb3koKTtcbiAgICB9XG4gICAgdGhpcy5oZWxwZXJDZWxscyA9IFtdO1xuXG4gICAgY29uc3QgcmluZ1JhZGl1cyA9IDExNjtcbiAgICBjb25zdCBjb3VudCA9IHNoYXBlcy5sZW5ndGg7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBjb3VudDsgaSsrKSB7XG4gICAgICBjb25zdCBzaGFwZSA9IHNoYXBlc1tpXTtcbiAgICAgIGNvbnN0IGRlZiA9IEFOVElHRU5fREVGU1tzaGFwZV07XG4gICAgICAvLyBBcnJhbmdlIGNsZWFybHkgb24gcmlnaHQvdG9wL2JvdHRvbSBhcmNzIGluc2lkZSBMeW1waCBOb2RlIEhRXG4gICAgICBjb25zdCBhbmdsZSA9XG4gICAgICAgIGNvdW50ID09PSAzXG4gICAgICAgICAgPyAtTWF0aC5QSSAqIDAuNDUgKyBpICogKE1hdGguUEkgKiAwLjQ1KVxuICAgICAgICAgIDogLU1hdGguUEkgKiAwLjU1ICsgaSAqICgoTWF0aC5QSSAqIDEuMSkgLyAoY291bnQgLSAxKSk7XG4gICAgICBjb25zdCBoeCA9IExZTVBIX0hVQi54ICsgTWF0aC5jb3MoYW5nbGUpICogcmluZ1JhZGl1cztcbiAgICAgIGNvbnN0IGh5ID0gTFlNUEhfSFVCLnkgKyBNYXRoLnNpbihhbmdsZSkgKiByaW5nUmFkaXVzO1xuXG4gICAgICBjb25zdCByaW5nR2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCg3KTtcbiAgICAgIGNvbnN0IHNwcml0ZSA9IHRoaXMuYWRkXG4gICAgICAgIC5pbWFnZShoeCwgaHksICdoZWxwZXJfdGNlbGwnKVxuICAgICAgICAuc2V0RGlzcGxheVNpemUoNzgsIDc4KVxuICAgICAgICAuc2V0RGVwdGgoOCk7XG4gICAgICBjb25zdCBiYWRnZUdmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoOSk7XG4gICAgICB0aGlzLmRyYXdBbnRpZ2VuU2hhcGUoYmFkZ2VHZngsIGh4LCBoeSArIDUsIHNoYXBlLCAxNiwgZGVmLmNvbG9yTnVtKTtcblxuICAgICAgY29uc3QgbGFiZWwgPSB0aGlzLmFkZFxuICAgICAgICAudGV4dChoeCwgaHkgKyA0OCwgZGVmLmxhYmVsLCB7XG4gICAgICAgICAgZm9udEZhbWlseTogJ0NoYWtyYVBldGNoJyxcbiAgICAgICAgICBmb250U2l6ZTogJzEzcHgnLFxuICAgICAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgICAgIGNvbG9yOiBkZWYuY29sb3JIZXgsXG4gICAgICAgICAgc3Ryb2tlOiAnIzAzMTIxOCcsXG4gICAgICAgICAgc3Ryb2tlVGhpY2tuZXNzOiA0LFxuICAgICAgICB9KVxuICAgICAgICAuc2V0T3JpZ2luKDAuNSlcbiAgICAgICAgLnNldERlcHRoKDEwKTtcblxuICAgICAgdGhpcy5oZWxwZXJDZWxscy5wdXNoKHtcbiAgICAgICAgc2hhcGUsXG4gICAgICAgIHg6IGh4LFxuICAgICAgICB5OiBoeSxcbiAgICAgICAgYmFzZVg6IGh4LFxuICAgICAgICBiYXNlWTogaHksXG4gICAgICAgIHNwcml0ZSxcbiAgICAgICAgcmluZ0dmeCxcbiAgICAgICAgYmFkZ2VHZngsXG4gICAgICAgIGxhYmVsLFxuICAgICAgICBjaGVlclRpbWVyOiAwLFxuICAgICAgfSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBzcGF3bldvdW5kUGlja3VwcyhzaGFwZXM6IEFudGlnZW5TaGFwZVtdKTogdm9pZCB7XG4gICAgZm9yIChjb25zdCBwIG9mIHRoaXMucGlja3Vwcykge1xuICAgICAgcC5jb250YWluZXIuZGVzdHJveSgpO1xuICAgIH1cbiAgICB0aGlzLnBpY2t1cHMgPSBbXTtcblxuICAgIC8vIFNwYXduIDIgYW50aWdlbiBiYWRnZXMgYXQgdGhlIFdvdW5kIFNpdGUgc28gcGxheWVyIGhhcyBpbW1lZGlhdGUgY2xlYXIgcGlja3VwIHRhcmdldHNcbiAgICBjb25zdCBjb3VudCA9IE1hdGgubWluKDIsIHNoYXBlcy5sZW5ndGgpO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgY291bnQ7IGkrKykge1xuICAgICAgY29uc3Qgc2hhcGUgPSBzaGFwZXNbKHRoaXMuZGVsaXZlcmllcyArIGkpICUgc2hhcGVzLmxlbmd0aF07XG4gICAgICBjb25zdCBhbmdsZSA9IGkgPT09IDAgPyAtMC41NSA6IDAuNTU7XG4gICAgICBjb25zdCBkaXN0ID0gNzY7XG4gICAgICBjb25zdCBweCA9IFdPVU5EX0hVQi54ICsgTWF0aC5jb3MoYW5nbGUpICogZGlzdDtcbiAgICAgIGNvbnN0IHB5ID0gV09VTkRfSFVCLnkgKyBNYXRoLnNpbihhbmdsZSkgKiBkaXN0O1xuICAgICAgdGhpcy5jcmVhdGVQaWNrdXAoc2hhcGUsIHB4LCBweSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBjcmVhdGVQaWNrdXAoc2hhcGU6IEFudGlnZW5TaGFwZSwgeDogbnVtYmVyLCB5OiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBkZWYgPSBBTlRJR0VOX0RFRlNbc2hhcGVdO1xuICAgIGNvbnN0IGNvbnRhaW5lciA9IHRoaXMuYWRkLmNvbnRhaW5lcih4LCB5KS5zZXREZXB0aCgxMSk7XG4gICAgY29uc3QgYmFkZ2VHZnggPSB0aGlzLmFkZC5ncmFwaGljcygpO1xuICAgIC8vIENyaXNwIGdsb3dpbmcgZ2VvbWV0cmljIGJhZGdlIG1lZGFsbGlvblxuICAgIGJhZGdlR2Z4LmZpbGxTdHlsZSgweDA2MWYyNiwgMC45Mik7XG4gICAgYmFkZ2VHZngubGluZVN0eWxlKDMsIGRlZi5jb2xvck51bSwgMSk7XG4gICAgYmFkZ2VHZnguZmlsbENpcmNsZSgwLCAwLCAyNik7XG4gICAgYmFkZ2VHZnguc3Ryb2tlQ2lyY2xlKDAsIDAsIDI2KTtcbiAgICB0aGlzLmRyYXdBbnRpZ2VuU2hhcGUoYmFkZ2VHZngsIDAsIDAsIHNoYXBlLCAxNSwgZGVmLmNvbG9yTnVtKTtcblxuICAgIGNvbnN0IHRhZyA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgwLCAzNCwgZGVmLmxhYmVsLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdDaGFrcmFQZXRjaCcsXG4gICAgICAgIGZvbnRTaXplOiAnMTJweCcsXG4gICAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgICBjb2xvcjogZGVmLmNvbG9ySGV4LFxuICAgICAgICBzdHJva2U6ICcjMDQxMjE4JyxcbiAgICAgICAgc3Ryb2tlVGhpY2tuZXNzOiA0LFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41KTtcblxuICAgIGNvbnRhaW5lci5hZGQoW2JhZGdlR2Z4LCB0YWddKTtcbiAgICB0aGlzLnBpY2t1cHMucHVzaCh7XG4gICAgICBzaGFwZSxcbiAgICAgIHgsXG4gICAgICB5LFxuICAgICAgYmFzZVg6IHgsXG4gICAgICBiYXNlWTogeSxcbiAgICAgIGJvYlBoYXNlOiBNYXRoLnJhbmRvbSgpICogTWF0aC5QSSAqIDIsXG4gICAgICBjb250YWluZXIsXG4gICAgICBiYWRnZUdmeCxcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgcmVidWlsZERlY295cyhjb3VudDogbnVtYmVyKTogdm9pZCB7XG4gICAgZm9yIChjb25zdCBkIG9mIHRoaXMuZGVjb3lzKSBkLnNwcml0ZS5kZXN0cm95KCk7XG4gICAgdGhpcy5kZWNveXMgPSBbXTtcblxuICAgIGNvbnN0IHBhdHJvbFNlZ21lbnRzID0gVkVTU0VMX1NFR01FTlRTLmZpbHRlcigocykgPT4gcy5icmFuY2ggIT09ICdodWInKTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IGNvdW50OyBpKyspIHtcbiAgICAgIGNvbnN0IHNlZyA9IHBhdHJvbFNlZ21lbnRzWyhpICogMyArIDEpICUgcGF0cm9sU2VnbWVudHMubGVuZ3RoXTtcbiAgICAgIGNvbnN0IHQgPSAwLjI1ICsgKChpICogMC4yMykgJSAwLjU1KTtcbiAgICAgIGNvbnN0IHggPSBQaGFzZXIuTWF0aC5MaW5lYXIoc2VnLmF4LCBzZWcuYngsIHQpO1xuICAgICAgY29uc3QgeSA9IFBoYXNlci5NYXRoLkxpbmVhcihzZWcuYXksIHNlZy5ieSwgdCk7XG4gICAgICBjb25zdCBzcHJpdGUgPSB0aGlzLmFkZFxuICAgICAgICAuaW1hZ2UoeCwgeSwgJ3ZpcmFsX2RlY295JylcbiAgICAgICAgLnNldERpc3BsYXlTaXplKDU0LCA1NClcbiAgICAgICAgLnNldERlcHRoKDEyKTtcblxuICAgICAgdGhpcy5kZWNveXMucHVzaCh7XG4gICAgICAgIHNlZ21lbnQ6IHNlZyxcbiAgICAgICAgdCxcbiAgICAgICAgZGlyOiBpICUgMiA9PT0gMCA/IDEgOiAtMSxcbiAgICAgICAgc3BlZWQ6IDAuMiArIChpICUgNCkgKiAwLjA0NSArIHRoaXMud2F2ZSAqIDAuMDE1LFxuICAgICAgICBsYXRlcmFsT2Zmc2V0OiAoKGkgJSAzKSAtIDEpICogMTgsXG4gICAgICAgIHgsXG4gICAgICAgIHksXG4gICAgICAgIGFjdGl2ZTogdHJ1ZSxcbiAgICAgICAgcmVzcGF3blRpbWVyOiAwLFxuICAgICAgICBzcHJpdGUsXG4gICAgICB9KTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHJlYnVpbGRBbnRpYm9kaWVzKGNvdW50OiBudW1iZXIpOiB2b2lkIHtcbiAgICBmb3IgKGNvbnN0IGEgb2YgdGhpcy5hbnRpYm9kaWVzKSBhLnNwcml0ZS5kZXN0cm95KCk7XG4gICAgdGhpcy5hbnRpYm9kaWVzID0gW107XG5cbiAgICBjb25zdCBoaWdod2F5U2VnbWVudHMgPSBWRVNTRUxfU0VHTUVOVFMuZmlsdGVyKFxuICAgICAgKHMpID0+IHMuYnJhbmNoID09PSAndG9wJyB8fCBzLmJyYW5jaCA9PT0gJ21pZCcgfHwgcy5icmFuY2ggPT09ICdib3QnXG4gICAgKTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IGNvdW50OyBpKyspIHtcbiAgICAgIGNvbnN0IHNlZyA9IGhpZ2h3YXlTZWdtZW50c1soaSAqIDMpICUgaGlnaHdheVNlZ21lbnRzLmxlbmd0aF07XG4gICAgICBjb25zdCB0ID0gMC4xNSArICgoaSAqIDAuMjkpICUgMC43KTtcbiAgICAgIGNvbnN0IHggPSBQaGFzZXIuTWF0aC5MaW5lYXIoc2VnLmF4LCBzZWcuYngsIHQpO1xuICAgICAgY29uc3QgeSA9IFBoYXNlci5NYXRoLkxpbmVhcihzZWcuYXksIHNlZy5ieSwgdCk7XG4gICAgICBjb25zdCBzcHJpdGUgPSB0aGlzLmFkZFxuICAgICAgICAuaW1hZ2UoeCwgeSwgJ2FudGlib2R5X3BhdHJvbCcpXG4gICAgICAgIC5zZXREaXNwbGF5U2l6ZSg1NiwgNTYpXG4gICAgICAgIC5zZXREZXB0aCgxMyk7XG5cbiAgICAgIHRoaXMuYW50aWJvZGllcy5wdXNoKHtcbiAgICAgICAgc2VnbWVudDogc2VnLFxuICAgICAgICB0LFxuICAgICAgICBkaXI6IDEsXG4gICAgICAgIHNwZWVkOiAwLjI2ICsgKGkgJSAzKSAqIDAuMDUsXG4gICAgICAgIHgsXG4gICAgICAgIHksXG4gICAgICAgIHNwcml0ZSxcbiAgICAgIH0pO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZHJhd0FudGlnZW5TaGFwZShcbiAgICBnOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3MsXG4gICAgY3g6IG51bWJlcixcbiAgICBjeTogbnVtYmVyLFxuICAgIHNoYXBlOiBBbnRpZ2VuU2hhcGUsXG4gICAgcjogbnVtYmVyLFxuICAgIGNvbG9yOiBudW1iZXJcbiAgKTogdm9pZCB7XG4gICAgZy5maWxsU3R5bGUoY29sb3IsIDEpO1xuICAgIGcubGluZVN0eWxlKDIuNSwgMHhmZmZmZmYsIDAuOTUpO1xuICAgIGcuYmVnaW5QYXRoKCk7XG5cbiAgICBpZiAoc2hhcGUgPT09ICd0cmlhbmdsZScpIHtcbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgMzsgaSsrKSB7XG4gICAgICAgIGNvbnN0IGEgPSAtTWF0aC5QSSAvIDIgKyAoaSAqIE1hdGguUEkgKiAyKSAvIDM7XG4gICAgICAgIGNvbnN0IHB4ID0gY3ggKyBNYXRoLmNvcyhhKSAqIHI7XG4gICAgICAgIGNvbnN0IHB5ID0gY3kgKyBNYXRoLnNpbihhKSAqIHI7XG4gICAgICAgIGlmIChpID09PSAwKSBnLm1vdmVUbyhweCwgcHkpO1xuICAgICAgICBlbHNlIGcubGluZVRvKHB4LCBweSk7XG4gICAgICB9XG4gICAgfSBlbHNlIGlmIChzaGFwZSA9PT0gJ2hleGFnb24nKSB7XG4gICAgICBmb3IgKGxldCBpID0gMDsgaSA8IDY7IGkrKykge1xuICAgICAgICBjb25zdCBhID0gKGkgKiBNYXRoLlBJICogMikgLyA2O1xuICAgICAgICBjb25zdCBweCA9IGN4ICsgTWF0aC5jb3MoYSkgKiByO1xuICAgICAgICBjb25zdCBweSA9IGN5ICsgTWF0aC5zaW4oYSkgKiByO1xuICAgICAgICBpZiAoaSA9PT0gMCkgZy5tb3ZlVG8ocHgsIHB5KTtcbiAgICAgICAgZWxzZSBnLmxpbmVUbyhweCwgcHkpO1xuICAgICAgfVxuICAgIH0gZWxzZSBpZiAoc2hhcGUgPT09ICdkaWFtb25kJykge1xuICAgICAgZy5tb3ZlVG8oY3gsIGN5IC0gciAqIDEuMSk7XG4gICAgICBnLmxpbmVUbyhjeCArIHIgKiAwLjg4LCBjeSk7XG4gICAgICBnLmxpbmVUbyhjeCwgY3kgKyByICogMS4xKTtcbiAgICAgIGcubGluZVRvKGN4IC0gciAqIDAuODgsIGN5KTtcbiAgICB9IGVsc2Uge1xuICAgICAgLy8gNS1wb2ludCBzdGFyXG4gICAgICBmb3IgKGxldCBpID0gMDsgaSA8IDEwOyBpKyspIHtcbiAgICAgICAgY29uc3QgYSA9IC1NYXRoLlBJIC8gMiArIChpICogTWF0aC5QSSkgLyA1O1xuICAgICAgICBjb25zdCByYWQgPSBpICUgMiA9PT0gMCA/IHIgKiAxLjEgOiByICogMC40ODtcbiAgICAgICAgY29uc3QgcHggPSBjeCArIE1hdGguY29zKGEpICogcmFkO1xuICAgICAgICBjb25zdCBweSA9IGN5ICsgTWF0aC5zaW4oYSkgKiByYWQ7XG4gICAgICAgIGlmIChpID09PSAwKSBnLm1vdmVUbyhweCwgcHkpO1xuICAgICAgICBlbHNlIGcubGluZVRvKHB4LCBweSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgZy5jbG9zZVBhdGgoKTtcbiAgICBnLmZpbGxQYXRoKCk7XG4gICAgZy5zdHJva2VQYXRoKCk7XG4gIH1cblxuICBwcml2YXRlIGNyZWF0ZUh1ZCgpOiB2b2lkIHtcbiAgICB0aGlzLmh1ZENvbnRhaW5lciA9IHRoaXMuYWRkLmNvbnRhaW5lcigwLCAwKS5zZXREZXB0aCg1MCk7XG4gICAgdGhpcy5odWRQYW5lbEdmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCk7XG4gICAgdGhpcy5taW5pbWFwR2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKTtcbiAgICB0aGlzLm5hdkFycm93R2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKTtcblxuICAgIHRoaXMuaHVkVGltZXJUZXh0ID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KDAsIDAsICc0Mi4wcycsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ0NoYWtyYVBldGNoJyxcbiAgICAgICAgZm9udFNpemU6ICcyNnB4JyxcbiAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICAgIGNvbG9yOiAnIzZlZmZjYicsXG4gICAgICAgIHN0cm9rZTogJyMwMzE0MWEnLFxuICAgICAgICBzdHJva2VUaGlja25lc3M6IDUsXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUsIDApO1xuXG4gICAgdGhpcy5odWRXYXZlVGV4dCA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgwLCAwLCAnV0FWRSAxIFx1MjAyMiAwLzMnLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdDaGFrcmFQZXRjaCcsXG4gICAgICAgIGZvbnRTaXplOiAnMTRweCcsXG4gICAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgICBjb2xvcjogJyNjN2ZmZjAnLFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41LCAwKTtcblxuICAgIHRoaXMuaHVkU2NvcmVUZXh0ID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KDAsIDAsICdTQ09SRSAwJywge1xuICAgICAgICBmb250RmFtaWx5OiAnQ2hha3JhUGV0Y2gnLFxuICAgICAgICBmb250U2l6ZTogJzE1cHgnLFxuICAgICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgICAgY29sb3I6ICcjZThmZmY5JyxcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAsIDApO1xuXG4gICAgdGhpcy5odWRJbnRlbFRleHQgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoMCwgMCwgJ0lOVEVMIDAnLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdDaGFrcmFQZXRjaCcsXG4gICAgICAgIGZvbnRTaXplOiAnMTVweCcsXG4gICAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgICBjb2xvcjogJyNmZmRhNmInLFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMCwgMCk7XG5cbiAgICB0aGlzLmh1ZENhcnJ5TGFiZWwgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoMCwgMCwgJ05PIEFOVElHRU4nLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdDaGFrcmFQZXRjaCcsXG4gICAgICAgIGZvbnRTaXplOiAnMTVweCcsXG4gICAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgICBjb2xvcjogJyNmZmZmZmYnLFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMCwgMC41KTtcblxuICAgIHRoaXMuaHVkQ2FycnlTdWIgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoMCwgMCwgJ1Njb29wIGF0IFdvdW5kIFNpdGUnLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdDaGFrcmFQZXRjaCcsXG4gICAgICAgIGZvbnRTaXplOiAnMTJweCcsXG4gICAgICAgIGNvbG9yOiAnIzljZTZkNycsXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLCAwLjUpO1xuXG4gICAgdGhpcy5odWRFdmVudFRleHQgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoMCwgMCwgJycsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ0NoYWtyYVBldGNoJyxcbiAgICAgICAgZm9udFNpemU6ICcxNHB4JyxcbiAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICAgIGNvbG9yOiAnI2ZmZTM3NScsXG4gICAgICAgIHN0cm9rZTogJyMwMzEyMTgnLFxuICAgICAgICBzdHJva2VUaGlja25lc3M6IDQsXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUsIDApO1xuXG4gICAgdGhpcy5odWREYXNoTGFiZWwgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoMCwgMCwgJ0RBU0gnLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdDaGFrcmFQZXRjaCcsXG4gICAgICAgIGZvbnRTaXplOiAnMTJweCcsXG4gICAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgICBjb2xvcjogJyM3ZWZhZDAnLFxuICAgICAgICBzdHJva2U6ICcjMDMxMjE4JyxcbiAgICAgICAgc3Ryb2tlVGhpY2tuZXNzOiA0LFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41LCAxKTtcblxuICAgIHRoaXMuaHVkQnRuTGFiID0gdGhpcy5jcmVhdGVIdWRCdXR0b24oJ0xBQicsIDB4ZmZiZTJlLCAoKSA9PiB7XG4gICAgICBpZiAodGhpcy5zY3JlZW4gPT09ICdwbGF5aW5nJykgdGhpcy5vcGVuTGFiKGZhbHNlKTtcbiAgICB9KTtcbiAgICB0aGlzLmh1ZEJ0blBhdXNlID0gdGhpcy5jcmVhdGVIdWRCdXR0b24oJ1BBVVNFJywgMHgzZGZmYjgsICgpID0+IHtcbiAgICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnKSB0aGlzLnBhdXNlR2FtZSgpO1xuICAgIH0pO1xuICAgIGNvbnN0IG11dGVXcmFwID0gdGhpcy5jcmVhdGVIdWRCdXR0b24oJ1NGWCcsIDB4NjdkOGZmLCAoKSA9PiB7XG4gICAgICB0aGlzLnRvZ2dsZU11dGUoKTtcbiAgICB9KTtcbiAgICB0aGlzLmh1ZEJ0bk11dGUgPSBtdXRlV3JhcDtcbiAgICB0aGlzLmh1ZE11dGVMYWJlbCA9IG11dGVXcmFwLmdldEF0KDEpIGFzIFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuXG4gICAgdGhpcy5odWRDb250YWluZXIuYWRkKFtcbiAgICAgIHRoaXMuaHVkUGFuZWxHZngsXG4gICAgICB0aGlzLm1pbmltYXBHZngsXG4gICAgICB0aGlzLm5hdkFycm93R2Z4LFxuICAgICAgdGhpcy5odWRUaW1lclRleHQsXG4gICAgICB0aGlzLmh1ZFdhdmVUZXh0LFxuICAgICAgdGhpcy5odWRTY29yZVRleHQsXG4gICAgICB0aGlzLmh1ZEludGVsVGV4dCxcbiAgICAgIHRoaXMuaHVkQ2FycnlMYWJlbCxcbiAgICAgIHRoaXMuaHVkQ2FycnlTdWIsXG4gICAgICB0aGlzLmh1ZEV2ZW50VGV4dCxcbiAgICAgIHRoaXMuaHVkRGFzaExhYmVsLFxuICAgICAgdGhpcy5odWRCdG5MYWIsXG4gICAgICB0aGlzLmh1ZEJ0blBhdXNlLFxuICAgICAgdGhpcy5odWRCdG5NdXRlLFxuICAgIF0pO1xuICAgIHRoaXMuaHVkQ29udGFpbmVyLnNldFNjcm9sbEZhY3RvcigwLCAwLCB0cnVlKTtcbiAgfVxuXG4gIHByaXZhdGUgY3JlYXRlSHVkQnV0dG9uKFxuICAgIGxhYmVsOiBzdHJpbmcsXG4gICAgYWNjZW50OiBudW1iZXIsXG4gICAgb25DbGljazogKCkgPT4gdm9pZFxuICApOiBQaGFzZXIuR2FtZU9iamVjdHMuQ29udGFpbmVyIHtcbiAgICBjb25zdCBjID0gdGhpcy5hZGQuY29udGFpbmVyKDAsIDApO1xuICAgIGNvbnN0IGJnID0gdGhpcy5hZGQuZ3JhcGhpY3MoKTtcbiAgICBiZy5maWxsU3R5bGUoMHgwNjI0MmUsIDAuODgpO1xuICAgIGJnLmxpbmVTdHlsZSgxLjUsIGFjY2VudCwgMC44NSk7XG4gICAgYmcuZmlsbFJvdW5kZWRSZWN0KC0zMCwgLTE2LCA2MCwgMzIsIDgpO1xuICAgIGJnLnN0cm9rZVJvdW5kZWRSZWN0KC0zMCwgLTE2LCA2MCwgMzIsIDgpO1xuXG4gICAgY29uc3QgdHh0ID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KDAsIDAsIGxhYmVsLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdDaGFrcmFQZXRjaCcsXG4gICAgICAgIGZvbnRTaXplOiAnMTNweCcsXG4gICAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgICBjb2xvcjogJyNlYWZmZjgnLFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41KTtcblxuICAgIGMuYWRkKFtiZywgdHh0XSk7XG4gICAgYy5zZXRTaXplKDYwLCAzMik7XG4gICAgYy5zZXRJbnRlcmFjdGl2ZSh7IHVzZUhhbmRDdXJzb3I6IHRydWUgfSk7XG4gICAgYy5vbigncG9pbnRlcmRvd24nLCAocG9pbnRlcjogUGhhc2VyLklucHV0LlBvaW50ZXIpID0+IHtcbiAgICAgIHBvaW50ZXIuZXZlbnQ/LnN0b3BQcm9wYWdhdGlvbj8uKCk7XG4gICAgICBvbkNsaWNrKCk7XG4gICAgfSk7XG4gICAgYy5zZXRTY3JvbGxGYWN0b3IoMCwgMCwgdHJ1ZSk7XG4gICAgcmV0dXJuIGM7XG4gIH1cblxuICBwcml2YXRlIGhhbmRsZVJlc2l6ZSh3aWR0aDogbnVtYmVyLCBoZWlnaHQ6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMudmlld1cgPSBNYXRoLm1heCgzMjAsIHdpZHRoKTtcbiAgICB0aGlzLnZpZXdIID0gTWF0aC5tYXgoMjQwLCBoZWlnaHQpO1xuICAgIGNvbnN0IGNhbSA9IHRoaXMuY2FtZXJhcy5tYWluO1xuICAgIGlmIChjYW0pIHtcbiAgICAgIGNvbnN0IHpvb20gPSB0aGlzLnZpZXdXIDwgNjQwID8gMC43MiA6IHRoaXMudmlld1cgPCA5NjAgPyAwLjg2IDogMS4wO1xuICAgICAgY2FtLnNldFpvb20oem9vbSk7XG4gICAgfVxuICAgIHRoaXMubGF5b3V0SHVkKCk7XG4gIH1cblxuICBwcml2YXRlIGxheW91dEh1ZCgpOiB2b2lkIHtcbiAgICBjb25zdCB3ID0gdGhpcy52aWV3VztcbiAgICBjb25zdCBoID0gdGhpcy52aWV3SDtcbiAgICBjb25zdCBjb21wYWN0ID0gdyA8IDcyMDtcbiAgICBjb25zdCBsZWZ0U2FmZSA9IGNvbXBhY3QgPyA2NCA6IDE4OyAvLyBjbGVhciB0b3AtbGVmdCBob3N0IFBsYXkgbWVudSBvbiBwaG9uZXNcblxuICAgIC8vIFRvcC1jZW50ZXIgdGltZXIgKyB3YXZlXG4gICAgdGhpcy5odWRUaW1lclRleHQuc2V0UG9zaXRpb24odyAqIDAuNSwgMTQpO1xuICAgIHRoaXMuaHVkV2F2ZVRleHQuc2V0UG9zaXRpb24odyAqIDAuNSwgNTApO1xuICAgIHRoaXMuaHVkRXZlbnRUZXh0LnNldFBvc2l0aW9uKHcgKiAwLjUsIDc2KTtcblxuICAgIC8vIFRvcC1sZWZ0IGNhcnJpZWQgYW50aWdlbiAmIHNjb3JlL2ludGVsXG4gICAgdGhpcy5odWRDYXJyeUxhYmVsLnNldFBvc2l0aW9uKGxlZnRTYWZlICsgNDQsIDMwKTtcbiAgICB0aGlzLmh1ZENhcnJ5U3ViLnNldFBvc2l0aW9uKGxlZnRTYWZlICsgNDQsIDQ4KTtcbiAgICB0aGlzLmh1ZFNjb3JlVGV4dC5zZXRQb3NpdGlvbihsZWZ0U2FmZSArIDgsIDcyKTtcbiAgICB0aGlzLmh1ZEludGVsVGV4dC5zZXRQb3NpdGlvbihsZWZ0U2FmZSArIDExOCwgNzIpO1xuXG4gICAgLy8gVG9wLXJpZ2h0IGJ1dHRvbnNcbiAgICBjb25zdCByaWdodE1hcmdpbiA9IDE4O1xuICAgIHRoaXMuaHVkQnRuUGF1c2Uuc2V0UG9zaXRpb24odyAtIHJpZ2h0TWFyZ2luIC0gMzAsIDMwKTtcbiAgICB0aGlzLmh1ZEJ0bk11dGUuc2V0UG9zaXRpb24odyAtIHJpZ2h0TWFyZ2luIC0gOTYsIDMwKTtcbiAgICB0aGlzLmh1ZEJ0bkxhYi5zZXRQb3NpdGlvbih3IC0gcmlnaHRNYXJnaW4gLSAxNjIsIDMwKTtcblxuICAgIC8vIEJvdHRvbS1jZW50ZXIgZGFzaCBsYWJlbFxuICAgIHRoaXMuaHVkRGFzaExhYmVsLnNldFBvc2l0aW9uKHcgKiAwLjUsIGggLSAzMyk7XG5cbiAgICAvLyBIaWRlIG1pbmltYXAgb24gdmVyeSB0aW55IHZlcnRpY2FsIHNjcmVlbnMgdG8gcHJldmVudCBvdmVybGFwXG4gICAgdGhpcy5taW5pbWFwR2Z4LnNldFZpc2libGUoaCA+PSAzNDApO1xuICB9XG5cbiAgcHVibGljIHVwZGF0ZShfdGltZTogbnVtYmVyLCBkZWx0YTogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgZHQgPSBNYXRoLm1pbihkZWx0YSAvIDEwMDAsIDAuMDUpO1xuICAgIHRoaXMuc3RlcFNpbXVsYXRpb24oZHQpO1xuICAgIHRoaXMucmVuZGVyRHluYW1pY1Zpc3VhbHMoKTtcbiAgfVxuXG4gIHByaXZhdGUgc3RlcFNpbXVsYXRpb24oZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMuZWxhcHNlZCArPSBkdDtcblxuICAgIC8vIEdlbnRsZSBpZGxlIGFuaW1hdGlvbnMgZXZlbiBvbiB0aXRsZSBzY3JlZW5cbiAgICB0aGlzLndvdW5kU3ByaXRlLnJvdGF0aW9uICs9IGR0ICogMC4xNjtcbiAgICB0aGlzLmx5bXBoU3ByaXRlLnJvdGF0aW9uIC09IGR0ICogMC4xMjtcbiAgICB0aGlzLnVwZGF0ZUNoZXZyb25zKGR0KTtcbiAgICB0aGlzLnVwZGF0ZVBpY2t1cHMoZHQpO1xuICAgIHRoaXMudXBkYXRlU3BlY3RhdG9ycyhkdCk7XG4gICAgdGhpcy51cGRhdGVQYXJ0aWNsZXMoZHQpO1xuICAgIHRoaXMudXBkYXRlRmxvYXRpbmdUZXh0cyhkdCk7XG5cbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJykge1xuICAgICAgLy8gQW5pbWF0ZSBwYXRyb2xzIGdlbnRseSBpbiBiYWNrZ3JvdW5kIG9uIHRpdGxlIHNjcmVlblxuICAgICAgaWYgKHRoaXMuc2NyZWVuID09PSAndGl0bGUnKSB7XG4gICAgICAgIHRoaXMudXBkYXRlRGVjb3lzKGR0ICogMC42KTtcbiAgICAgICAgdGhpcy51cGRhdGVBbnRpYm9kaWVzKGR0ICogMC42KTtcbiAgICAgIH1cbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBpZiAodGhpcy5yZXNldExvY2tUaW1lciA+IDApIHtcbiAgICAgIHRoaXMucmVzZXRMb2NrVGltZXIgLT0gZHQ7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgLy8gQ291bnRkb3duIGluZmVjdGlvbiB0aW1lclxuICAgIHRoaXMudGltZUxlZnQgLT0gZHQ7XG4gICAgaWYgKHRoaXMudGltZUxlZnQgPD0gMCkge1xuICAgICAgdGhpcy50aW1lTGVmdCA9IDA7XG4gICAgICB0aGlzLnRyaWdnZXJRdWlja1Jlc2V0KCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgLy8gVXBkYXRlIGR5bmFtaWMgZXZlbnRzIChpbmZsYW1tYXRpb24gcm9hZGJsb2NrcyAmIGZsdWlkIHN1cmdlcylcbiAgICB0aGlzLnVwZGF0ZVJvYWRibG9ja3MoZHQpO1xuICAgIHRoaXMudXBkYXRlRmx1aWRTdXJnZXMoZHQpO1xuXG4gICAgLy8gVXBkYXRlIHBsYXllciBtb3ZlbWVudCAmIGRhc2hcbiAgICB0aGlzLnVwZGF0ZVBsYXllcihkdCk7XG5cbiAgICAvLyBVcGRhdGUgcGF0cm9scyAmIGludGVyYWN0aW9uc1xuICAgIHRoaXMudXBkYXRlRGVjb3lzKGR0KTtcbiAgICB0aGlzLnVwZGF0ZUFudGlib2RpZXMoZHQpO1xuICAgIHRoaXMuY2hlY2tQaWNrdXBzKCk7XG4gICAgdGhpcy5jaGVja0hlbHBlclRDZWxscyhkdCk7XG4gIH1cblxuICBwcml2YXRlIHRyaWdnZXJRdWlja1Jlc2V0KCk6IHZvaWQge1xuICAgIHRoaXMucmVzZXRzICs9IDE7XG4gICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdyZXNldCcpO1xuICAgIHRoaXMudWkuZmxhc2hSZXNldCg1MDApO1xuICAgIHRoaXMucmVzZXRMb2NrVGltZXIgPSAwLjU7XG4gICAgdGhpcy5jYW1lcmFzLm1haW4uc2hha2UoMjIwLCAwLjAwOCk7XG5cbiAgICAvLyBJbW1lZGlhdGVseSBkcm9wIHBsYXllciBiYWNrIGF0IFdvdW5kIFNpdGUgd2l0aCByZWZyZXNoZWQgdGltZXJcbiAgICB0aGlzLmNhcnJ5aW5nID0gbnVsbDtcbiAgICB0aGlzLnRpbWVMZWZ0ID0gdGhpcy5tYXhUaW1lO1xuICAgIHRoaXMucGxheWVyWCA9IFdPVU5EX0hVQi54O1xuICAgIHRoaXMucGxheWVyWSA9IFdPVU5EX0hVQi55O1xuICAgIHRoaXMucGxheWVyVnggPSAwO1xuICAgIHRoaXMucGxheWVyVnkgPSAwO1xuICAgIHRoaXMuZGFzaEVuZXJneSA9IDE7XG4gICAgdGhpcy5kYXNoQWN0aXZlVGltZXIgPSAwO1xuICAgIHRoaXMuc3R1blRpbWVyID0gMDtcbiAgICB0aGlzLmludnVsblRpbWVyID0gMC44O1xuICAgIHRoaXMuYWN0aXZlQmxvY2tzID0gW107XG4gICAgdGhpcy5wbGF5ZXJTcHJpdGUuc2V0UG9zaXRpb24odGhpcy5wbGF5ZXJYLCB0aGlzLnBsYXllclkpO1xuXG4gICAgY29uc3QgY2ZnID0gZ2V0V2F2ZUNvbmZpZyh0aGlzLndhdmUpO1xuICAgIHRoaXMuc3Bhd25Xb3VuZFBpY2t1cHMoY2ZnLnNoYXBlcyk7XG4gIH1cblxuICBwcml2YXRlIHJlYWRNb3ZlbWVudElucHV0KCk6IHsgaXg6IG51bWJlcjsgaXk6IG51bWJlcjsgd2FudERhc2g6IGJvb2xlYW4gfSB7XG4gICAgbGV0IGl4ID0gMDtcbiAgICBsZXQgaXkgPSAwO1xuICAgIGxldCB3YW50RGFzaCA9IGZhbHNlO1xuXG4gICAgaWYgKHRoaXMuY3Vyc29ycy5sZWZ0LmlzRG93biB8fCB0aGlzLmtleUEuaXNEb3duKSBpeCAtPSAxO1xuICAgIGlmICh0aGlzLmN1cnNvcnMucmlnaHQuaXNEb3duIHx8IHRoaXMua2V5RC5pc0Rvd24pIGl4ICs9IDE7XG4gICAgaWYgKHRoaXMuY3Vyc29ycy51cC5pc0Rvd24gfHwgdGhpcy5rZXlXLmlzRG93bikgaXkgLT0gMTtcbiAgICBpZiAodGhpcy5jdXJzb3JzLmRvd24uaXNEb3duIHx8IHRoaXMua2V5Uy5pc0Rvd24pIGl5ICs9IDE7XG5cbiAgICBpZiAoUGhhc2VyLklucHV0LktleWJvYXJkLkp1c3REb3duKHRoaXMua2V5U3BhY2UpIHx8IFBoYXNlci5JbnB1dC5LZXlib2FyZC5KdXN0RG93bih0aGlzLmtleVNoaWZ0KSkge1xuICAgICAgd2FudERhc2ggPSB0cnVlO1xuICAgIH1cblxuICAgIC8vIFRvdWNoIGlucHV0XG4gICAgaWYgKE1hdGguaHlwb3QodGhpcy51aS50b3VjaC5tb3ZlWCwgdGhpcy51aS50b3VjaC5tb3ZlWSkgPiAwLjA4KSB7XG4gICAgICBpeCA9IHRoaXMudWkudG91Y2gubW92ZVg7XG4gICAgICBpeSA9IHRoaXMudWkudG91Y2gubW92ZVk7XG4gICAgfVxuICAgIGlmICh0aGlzLnVpLmNvbnN1bWVUb3VjaERhc2goKSkge1xuICAgICAgd2FudERhc2ggPSB0cnVlO1xuICAgIH1cblxuICAgIC8vIEhhcmR3YXJlIGdhbWVwYWQgc3VwcG9ydFxuICAgIGNvbnN0IHBhZHMgPSBuYXZpZ2F0b3IuZ2V0R2FtZXBhZHM/LigpO1xuICAgIGlmIChwYWRzKSB7XG4gICAgICBmb3IgKGNvbnN0IHBhZCBvZiBwYWRzKSB7XG4gICAgICAgIGlmICghcGFkKSBjb250aW51ZTtcbiAgICAgICAgY29uc3QgYXggPSBwYWQuYXhlc1swXSA/PyAwO1xuICAgICAgICBjb25zdCBheSA9IHBhZC5heGVzWzFdID8/IDA7XG4gICAgICAgIGlmIChNYXRoLmh5cG90KGF4LCBheSkgPiAwLjE4KSB7XG4gICAgICAgICAgaXggPSBheDtcbiAgICAgICAgICBpeSA9IGF5O1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IHBhZERhc2ggPSBCb29sZWFuKHBhZC5idXR0b25zWzBdPy5wcmVzc2VkIHx8IHBhZC5idXR0b25zWzFdPy5wcmVzc2VkIHx8IHBhZC5idXR0b25zWzddPy5wcmVzc2VkKTtcbiAgICAgICAgaWYgKHBhZERhc2ggJiYgIXRoaXMucHJldkdhbWVwYWREYXNoKSB7XG4gICAgICAgICAgd2FudERhc2ggPSB0cnVlO1xuICAgICAgICB9XG4gICAgICAgIHRoaXMucHJldkdhbWVwYWREYXNoID0gcGFkRGFzaDtcbiAgICAgICAgYnJlYWs7XG4gICAgICB9XG4gICAgfVxuXG4gICAgY29uc3QgbWFnID0gTWF0aC5oeXBvdChpeCwgaXkpO1xuICAgIGlmIChtYWcgPiAxKSB7XG4gICAgICBpeCAvPSBtYWc7XG4gICAgICBpeSAvPSBtYWc7XG4gICAgfVxuXG4gICAgcmV0dXJuIHsgaXgsIGl5LCB3YW50RGFzaCB9O1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVQbGF5ZXIoZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IHsgaXgsIGl5LCB3YW50RGFzaCB9ID0gdGhpcy5yZWFkTW92ZW1lbnRJbnB1dCgpO1xuXG4gICAgaWYgKHRoaXMuaW52dWxuVGltZXIgPiAwKSB0aGlzLmludnVsblRpbWVyIC09IGR0O1xuICAgIGlmICh0aGlzLm1pc21hdGNoQ29vbGRvd24gPiAwKSB0aGlzLm1pc21hdGNoQ29vbGRvd24gLT0gZHQ7XG4gICAgaWYgKHRoaXMuc3R1blRpbWVyID4gMCkgdGhpcy5zdHVuVGltZXIgLT0gZHQ7XG5cbiAgICAvLyBEYXNoIGVuZXJneSByZWNoYXJnZSAmIGFjdGl2YXRpb25cbiAgICBjb25zdCBkYXNoUmVjaGFyZ2VSYXRlID0gMC40MiAqICgxICsgdGhpcy5zYXZlRGF0YS51cGdyYWRlcy5kYXNoICogMC4xNSk7XG4gICAgY29uc3QgZGFzaER1cmF0aW9uID0gMC4yNCArIHRoaXMuc2F2ZURhdGEudXBncmFkZXMuZGFzaCAqIDAuMDQ1O1xuICAgIGlmICh0aGlzLmRhc2hBY3RpdmVUaW1lciA+IDApIHtcbiAgICAgIHRoaXMuZGFzaEFjdGl2ZVRpbWVyIC09IGR0O1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmRhc2hFbmVyZ3kgPSBNYXRoLm1pbigxLCB0aGlzLmRhc2hFbmVyZ3kgKyBkYXNoUmVjaGFyZ2VSYXRlICogZHQpO1xuICAgIH1cblxuICAgIGlmICh3YW50RGFzaCAmJiB0aGlzLmRhc2hFbmVyZ3kgPj0gMC40NSAmJiB0aGlzLmRhc2hBY3RpdmVUaW1lciA8PSAwICYmIHRoaXMuc3R1blRpbWVyIDw9IDApIHtcbiAgICAgIHRoaXMuZGFzaEVuZXJneSA9IE1hdGgubWF4KDAsIHRoaXMuZGFzaEVuZXJneSAtIDAuNTUpO1xuICAgICAgdGhpcy5kYXNoQWN0aXZlVGltZXIgPSBkYXNoRHVyYXRpb247XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ2Rhc2gnLCB7IHZvbHVtZTogMC43IH0pO1xuICAgICAgaWYgKG5hdmlnYXRvci52aWJyYXRlKSBuYXZpZ2F0b3IudmlicmF0ZSgxMik7XG4gICAgICBjb25zdCBib29zdERpclggPSBNYXRoLmh5cG90KGl4LCBpeSkgPiAwLjEgPyBpeCA6IE1hdGguY29zKHRoaXMucGxheWVyQW5nbGUpO1xuICAgICAgY29uc3QgYm9vc3REaXJZID0gTWF0aC5oeXBvdChpeCwgaXkpID4gMC4xID8gaXkgOiBNYXRoLnNpbih0aGlzLnBsYXllckFuZ2xlKTtcbiAgICAgIGNvbnN0IGJ1cnN0U3BlZWQgPSA2MTAgKyB0aGlzLnNhdmVEYXRhLnVwZ3JhZGVzLnNwZWVkICogMzU7XG4gICAgICB0aGlzLnBsYXllclZ4ID0gYm9vc3REaXJYICogYnVyc3RTcGVlZDtcbiAgICAgIHRoaXMucGxheWVyVnkgPSBib29zdERpclkgKiBidXJzdFNwZWVkO1xuICAgICAgdGhpcy5lbWl0U3BhcmtzKHRoaXMucGxheWVyWCwgdGhpcy5wbGF5ZXJZLCAweDRlZmZjNiwgMTApO1xuICAgIH1cblxuICAgIC8vIFNhbXBsZSBseW1waCBjdXJyZW50ICYgZmx1aWQgc3VyZ2VcbiAgICBjb25zdCBzdXJnZU11bHQgPSAyLjIgKyB0aGlzLnNhdmVEYXRhLnVwZ3JhZGVzLnN1cmdlICogMC40NTtcbiAgICBjb25zdCBmbG93ID0gc2FtcGxlRmxvd0F0KHRoaXMucGxheWVyWCwgdGhpcy5wbGF5ZXJZLCB0aGlzLnN1cmdlQnJhbmNoLCBzdXJnZU11bHQpO1xuICAgIGlmIChmbG93LmluU3VyZ2UgJiYgIXRoaXMubGFzdEluU3VyZ2UpIHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnc3VyZ2UnLCB7IHZvbHVtZTogMC41NSB9KTtcbiAgICAgIHRoaXMuc3Bhd25GbG9hdGluZ1RleHQodGhpcy5wbGF5ZXJYLCB0aGlzLnBsYXllclkgLSAzOCwgJ0ZMVUlEIFNVUkdFIScsICcjZmZlMzc1Jyk7XG4gICAgfVxuICAgIHRoaXMubGFzdEluU3VyZ2UgPSBmbG93LmluU3VyZ2U7XG5cbiAgICAvLyBUYXJnZXQgdmVsb2NpdHkgZnJvbSBwbGF5ZXIgaW5wdXQgKyB2ZXNzZWwgY3VycmVudFxuICAgIGNvbnN0IGJhc2VTcGVlZCA9IDMxMCAqICgxICsgdGhpcy5zYXZlRGF0YS51cGdyYWRlcy5zcGVlZCAqIDAuMTIpO1xuICAgIGNvbnN0IHNwZWVkTXVsdCA9XG4gICAgICAodGhpcy5kYXNoQWN0aXZlVGltZXIgPiAwID8gMS43NSA6IDEuMCkgKlxuICAgICAgKGZsb3cuaW5TdXJnZSA/IDEuMjggKyB0aGlzLnNhdmVEYXRhLnVwZ3JhZGVzLnN1cmdlICogMC4wOCA6IDEuMCkgKlxuICAgICAgKHRoaXMuc3R1blRpbWVyID4gMCA/IDAuMzUgOiAxLjApO1xuXG4gICAgY29uc3QgdGFyZ2V0VnggPSBpeCAqIGJhc2VTcGVlZCAqIHNwZWVkTXVsdCArIGZsb3cuZng7XG4gICAgY29uc3QgdGFyZ2V0VnkgPSBpeSAqIGJhc2VTcGVlZCAqIHNwZWVkTXVsdCArIGZsb3cuZnk7XG5cbiAgICBjb25zdCBhY2NlbCA9IHRoaXMuc3R1blRpbWVyID4gMCA/IDMuMiA6IHRoaXMuZGFzaEFjdGl2ZVRpbWVyID4gMCA/IDEyIDogOS41O1xuICAgIGNvbnN0IGJsZW5kID0gTWF0aC5taW4oMSwgYWNjZWwgKiBkdCk7XG4gICAgdGhpcy5wbGF5ZXJWeCArPSAodGFyZ2V0VnggLSB0aGlzLnBsYXllclZ4KSAqIGJsZW5kO1xuICAgIHRoaXMucGxheWVyVnkgKz0gKHRhcmdldFZ5IC0gdGhpcy5wbGF5ZXJWeSkgKiBibGVuZDtcblxuICAgIGNvbnN0IG5leHRYID0gdGhpcy5wbGF5ZXJYICsgdGhpcy5wbGF5ZXJWeCAqIGR0O1xuICAgIGNvbnN0IG5leHRZID0gdGhpcy5wbGF5ZXJZICsgdGhpcy5wbGF5ZXJWeSAqIGR0O1xuXG4gICAgLy8gQ29uc3RyYWluIHRvIGJyYW5jaGluZyBseW1waGF0aWMgaGlnaHdheSBuZXR3b3JrICYgYWN0aXZlIGluZmxhbW1hdGlvbiByb2FkYmxvY2tzXG4gICAgY29uc3QgYmxvY2tlZElkcyA9IG5ldyBTZXQoXG4gICAgICB0aGlzLmFjdGl2ZUJsb2Nrcy5maWx0ZXIoKGIpID0+IGIuc3RhdGUgPT09ICdhY3RpdmUnKS5tYXAoKGIpID0+IGIuc2VnbWVudC5pZClcbiAgICApO1xuICAgIGNvbnN0IHJlcyA9IGNvbnN0cmFpblRvTmV0d29yayhuZXh0WCwgbmV4dFksIDI0LCBibG9ja2VkSWRzKTtcbiAgICB0aGlzLnBsYXllclggPSByZXMueDtcbiAgICB0aGlzLnBsYXllclkgPSByZXMueTtcbiAgICBpZiAocmVzLmhpdEJsb2NrKSB7XG4gICAgICB0aGlzLnBsYXllclZ4ICo9IC0wLjM1O1xuICAgICAgdGhpcy5wbGF5ZXJWeSAqPSAtMC4zNTtcbiAgICB9XG5cbiAgICAvLyBTbW9vdGggb3JpZW50YXRpb24gdG93YXJkIHZlbG9jaXR5XG4gICAgY29uc3Qgc3BlZWQgPSBNYXRoLmh5cG90KHRoaXMucGxheWVyVngsIHRoaXMucGxheWVyVnkpO1xuICAgIGlmIChzcGVlZCA+IDI1KSB7XG4gICAgICBjb25zdCB0YXJnZXRBbmdsZSA9IE1hdGguYXRhbjIodGhpcy5wbGF5ZXJWeSwgdGhpcy5wbGF5ZXJWeCk7XG4gICAgICB0aGlzLnBsYXllckFuZ2xlID0gUGhhc2VyLk1hdGguQW5nbGUuUm90YXRlVG8odGhpcy5wbGF5ZXJBbmdsZSwgdGFyZ2V0QW5nbGUsIGR0ICogMTEpO1xuICAgIH1cblxuICAgIC8vIERhc2ggLyBzdXJnZSBwYXJ0aWNsZSB0cmFpbFxuICAgIGlmICgodGhpcy5kYXNoQWN0aXZlVGltZXIgPiAwIHx8IGZsb3cuaW5TdXJnZSkgJiYgTWF0aC5yYW5kb20oKSA8IDAuNTUpIHtcbiAgICAgIHRoaXMuc3BhcmtzLnB1c2goe1xuICAgICAgICB4OiB0aGlzLnBsYXllclggLSBNYXRoLmNvcyh0aGlzLnBsYXllckFuZ2xlKSAqIDIwICsgKE1hdGgucmFuZG9tKCkgLSAwLjUpICogMTQsXG4gICAgICAgIHk6IHRoaXMucGxheWVyWSAtIE1hdGguc2luKHRoaXMucGxheWVyQW5nbGUpICogMjAgKyAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiAxNCxcbiAgICAgICAgdng6IC10aGlzLnBsYXllclZ4ICogMC4xNSxcbiAgICAgICAgdnk6IC10aGlzLnBsYXllclZ5ICogMC4xNSxcbiAgICAgICAgY29sb3I6IGZsb3cuaW5TdXJnZSA/IDB4ZmZlMDY2IDogMHgzZGZmYjgsXG4gICAgICAgIHJhZGl1czogNCArIE1hdGgucmFuZG9tKCkgKiAzLFxuICAgICAgICBsaWZlOiAwLjI4LFxuICAgICAgICBtYXhMaWZlOiAwLjI4LFxuICAgICAgfSk7XG4gICAgfVxuXG4gICAgdGhpcy5wbGF5ZXJTcHJpdGUuc2V0UG9zaXRpb24odGhpcy5wbGF5ZXJYLCB0aGlzLnBsYXllclkpO1xuICAgIHRoaXMucGxheWVyU3ByaXRlLnNldFJvdGF0aW9uKHRoaXMucGxheWVyQW5nbGUpO1xuXG4gICAgLy8gVmlzdWFsIGZlZWRiYWNrIGZvciBzdHVuIC8gaW52dWxuZXJhYmlsaXR5XG4gICAgaWYgKHRoaXMuc3R1blRpbWVyID4gMCkge1xuICAgICAgdGhpcy5wbGF5ZXJTcHJpdGUuc2V0VGludCgweGZmNTI3Nykuc2V0VGludE1vZGUoUGhhc2VyLlRpbnRNb2Rlcy5GSUxMKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5wbGF5ZXJTcHJpdGUuY2xlYXJUaW50KCkuc2V0VGludE1vZGUoUGhhc2VyLlRpbnRNb2Rlcy5NVUxUSVBMWSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVSb2FkYmxvY2tzKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBjZmcgPSBnZXRXYXZlQ29uZmlnKHRoaXMud2F2ZSk7XG5cbiAgICBmb3IgKGxldCBpID0gdGhpcy5hY3RpdmVCbG9ja3MubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IGIgPSB0aGlzLmFjdGl2ZUJsb2Nrc1tpXTtcbiAgICAgIGIudGltZXIgLT0gZHQ7XG4gICAgICBpZiAoYi50aW1lciA8PSAwKSB7XG4gICAgICAgIGlmIChiLnN0YXRlID09PSAnd2FybmluZycpIHtcbiAgICAgICAgICBiLnN0YXRlID0gJ2FjdGl2ZSc7XG4gICAgICAgICAgYi5kdXJhdGlvbiA9IDUuODtcbiAgICAgICAgICBiLnRpbWVyID0gYi5kdXJhdGlvbjtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICB0aGlzLmFjdGl2ZUJsb2Nrcy5zcGxpY2UoaSwgMSk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG5cbiAgICB0aGlzLm5leHRCbG9ja1RpbWVyIC09IGR0O1xuICAgIGlmICh0aGlzLm5leHRCbG9ja1RpbWVyIDw9IDAgJiYgdGhpcy5hY3RpdmVCbG9ja3MubGVuZ3RoIDwgMSkge1xuICAgICAgY29uc3QgY2FuZGlkYXRlcyA9IFZFU1NFTF9TRUdNRU5UUy5maWx0ZXIoKHMpID0+IHMuY2FuQmxvY2spO1xuICAgICAgY29uc3QgY2hvc2VuID0gY2FuZGlkYXRlc1tNYXRoLmZsb29yKE1hdGgucmFuZG9tKCkgKiBjYW5kaWRhdGVzLmxlbmd0aCldO1xuICAgICAgaWYgKGNob3Nlbikge1xuICAgICAgICB0aGlzLmFjdGl2ZUJsb2Nrcy5wdXNoKHtcbiAgICAgICAgICBzZWdtZW50OiBjaG9zZW4sXG4gICAgICAgICAgc3RhdGU6ICd3YXJuaW5nJyxcbiAgICAgICAgICB0aW1lcjogMi4yLFxuICAgICAgICAgIGR1cmF0aW9uOiAyLjIsXG4gICAgICAgIH0pO1xuICAgICAgICBjb25zdCBtaWRYID0gKGNob3Nlbi5heCArIGNob3Nlbi5ieCkgKiAwLjU7XG4gICAgICAgIGNvbnN0IG1pZFkgPSAoY2hvc2VuLmF5ICsgY2hvc2VuLmJ5KSAqIDAuNTtcbiAgICAgICAgdGhpcy5zcGF3bkZsb2F0aW5nVGV4dChtaWRYLCBtaWRZIC0gMjYsICdJTkZMQU1NQVRJT04hJywgJyNmZjhiNTInKTtcbiAgICAgIH1cbiAgICAgIHRoaXMubmV4dEJsb2NrVGltZXIgPSBjZmcuYmxvY2tJbnRlcnZhbDtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZUZsdWlkU3VyZ2VzKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBjZmcgPSBnZXRXYXZlQ29uZmlnKHRoaXMud2F2ZSk7XG4gICAgaWYgKHRoaXMuc3VyZ2VCcmFuY2gpIHtcbiAgICAgIHRoaXMuc3VyZ2VUaW1lciAtPSBkdDtcbiAgICAgIGlmICh0aGlzLnN1cmdlVGltZXIgPD0gMCkge1xuICAgICAgICB0aGlzLnN1cmdlQnJhbmNoID0gbnVsbDtcbiAgICAgIH1cbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5uZXh0U3VyZ2VUaW1lciAtPSBkdDtcbiAgICAgIGlmICh0aGlzLm5leHRTdXJnZVRpbWVyIDw9IDApIHtcbiAgICAgICAgY29uc3QgYnJhbmNoZXM6IEJyYW5jaElkW10gPSBbJ3RvcCcsICdtaWQnLCAnYm90J107XG4gICAgICAgIHRoaXMuc3VyZ2VCcmFuY2ggPSBicmFuY2hlc1tNYXRoLmZsb29yKE1hdGgucmFuZG9tKCkgKiBicmFuY2hlcy5sZW5ndGgpXTtcbiAgICAgICAgdGhpcy5zdXJnZVRpbWVyID0gNS41ICsgdGhpcy5zYXZlRGF0YS51cGdyYWRlcy5zdXJnZSAqIDAuODtcbiAgICAgICAgdGhpcy5uZXh0U3VyZ2VUaW1lciA9IGNmZy5zdXJnZUludGVydmFsO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlRGVjb3lzKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBmb3IgKGNvbnN0IGQgb2YgdGhpcy5kZWNveXMpIHtcbiAgICAgIGlmICghZC5hY3RpdmUpIHtcbiAgICAgICAgZC5yZXNwYXduVGltZXIgLT0gZHQ7XG4gICAgICAgIGlmIChkLnJlc3Bhd25UaW1lciA8PSAwKSB7XG4gICAgICAgICAgZC5hY3RpdmUgPSB0cnVlO1xuICAgICAgICAgIGQuc3ByaXRlLnNldFZpc2libGUodHJ1ZSk7XG4gICAgICAgIH1cbiAgICAgICAgY29udGludWU7XG4gICAgICB9XG5cbiAgICAgIGQudCArPSBkLmRpciAqIGQuc3BlZWQgKiBkdDtcbiAgICAgIGlmIChkLnQgPiAwLjg4KSB7XG4gICAgICAgIGQudCA9IDAuODg7XG4gICAgICAgIGQuZGlyID0gLTE7XG4gICAgICB9IGVsc2UgaWYgKGQudCA8IDAuMTIpIHtcbiAgICAgICAgZC50ID0gMC4xMjtcbiAgICAgICAgZC5kaXIgPSAxO1xuICAgICAgfVxuXG4gICAgICBjb25zdCBzZWcgPSBkLnNlZ21lbnQ7XG4gICAgICBjb25zdCB2eCA9IHNlZy5ieCAtIHNlZy5heDtcbiAgICAgIGNvbnN0IHZ5ID0gc2VnLmJ5IC0gc2VnLmF5O1xuICAgICAgY29uc3QgbGVuID0gTWF0aC5oeXBvdCh2eCwgdnkpIHx8IDE7XG4gICAgICBjb25zdCBueCA9IC12eSAvIGxlbjtcbiAgICAgIGNvbnN0IG55ID0gdnggLyBsZW47XG5cbiAgICAgIGQueCA9IHNlZy5heCArIHZ4ICogZC50ICsgbnggKiBkLmxhdGVyYWxPZmZzZXQ7XG4gICAgICBkLnkgPSBzZWcuYXkgKyB2eSAqIGQudCArIG55ICogZC5sYXRlcmFsT2Zmc2V0O1xuICAgICAgZC5zcHJpdGUuc2V0UG9zaXRpb24oZC54LCBkLnkpO1xuICAgICAgZC5zcHJpdGUucm90YXRpb24gKz0gZHQgKiAyLjQgKiBkLmRpcjtcblxuICAgICAgLy8gUGxheWVyIGNvbGxpc2lvbiBjaGVja1xuICAgICAgaWYgKHRoaXMuc2NyZWVuID09PSAncGxheWluZycgJiYgdGhpcy5pbnZ1bG5UaW1lciA8PSAwKSB7XG4gICAgICAgIGNvbnN0IGRpc3QgPSBNYXRoLmh5cG90KHRoaXMucGxheWVyWCAtIGQueCwgdGhpcy5wbGF5ZXJZIC0gZC55KTtcbiAgICAgICAgaWYgKGRpc3QgPCA0MCkge1xuICAgICAgICAgIGNvbnN0IHNoaWVsZEZhY3RvciA9IE1hdGgubWF4KDAuMiwgMSAtIHRoaXMuc2F2ZURhdGEudXBncmFkZXMuc2hpZWxkICogMC4yKTtcbiAgICAgICAgICB0aGlzLnN0dW5UaW1lciA9IDAuNTUgKiBzaGllbGRGYWN0b3I7XG4gICAgICAgICAgdGhpcy5pbnZ1bG5UaW1lciA9IDEuMTtcbiAgICAgICAgICBjb25zdCBrYiA9IDM2MCAqIHNoaWVsZEZhY3RvcjtcbiAgICAgICAgICBjb25zdCBhbmcgPSBNYXRoLmF0YW4yKHRoaXMucGxheWVyWSAtIGQueSwgdGhpcy5wbGF5ZXJYIC0gZC54KTtcbiAgICAgICAgICB0aGlzLnBsYXllclZ4ID0gTWF0aC5jb3MoYW5nKSAqIGtiO1xuICAgICAgICAgIHRoaXMucGxheWVyVnkgPSBNYXRoLnNpbihhbmcpICoga2I7XG4gICAgICAgICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdkZWNveV9oaXQnLCB7IHZvbHVtZTogMC44IH0pO1xuICAgICAgICAgIGlmIChuYXZpZ2F0b3IudmlicmF0ZSkgbmF2aWdhdG9yLnZpYnJhdGUoMjUpO1xuICAgICAgICAgIHRoaXMuY2FtZXJhcy5tYWluLnNoYWtlKDE1MCwgMC4wMDYpO1xuICAgICAgICAgIHRoaXMuZW1pdFNwYXJrcyhkLngsIGQueSwgMHhmZjNiN2YsIDEyKTtcbiAgICAgICAgICB0aGlzLnNwYXduRmxvYXRpbmdUZXh0KHRoaXMucGxheWVyWCwgdGhpcy5wbGF5ZXJZIC0gMzQsICdWSVJBTCBERUNPWSEnLCAnI2ZmNWM4ZCcpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVBbnRpYm9kaWVzKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBmb3IgKGNvbnN0IGEgb2YgdGhpcy5hbnRpYm9kaWVzKSB7XG4gICAgICBhLnQgKz0gYS5kaXIgKiBhLnNwZWVkICogZHQ7XG4gICAgICBpZiAoYS50ID4gMC45Mikge1xuICAgICAgICBhLnQgPSAwLjkyO1xuICAgICAgICBhLmRpciA9IC0xO1xuICAgICAgfSBlbHNlIGlmIChhLnQgPCAwLjA4KSB7XG4gICAgICAgIGEudCA9IDAuMDg7XG4gICAgICAgIGEuZGlyID0gMTtcbiAgICAgIH1cblxuICAgICAgY29uc3Qgc2VnID0gYS5zZWdtZW50O1xuICAgICAgYS54ID0gUGhhc2VyLk1hdGguTGluZWFyKHNlZy5heCwgc2VnLmJ4LCBhLnQpO1xuICAgICAgYS55ID0gUGhhc2VyLk1hdGguTGluZWFyKHNlZy5heSwgc2VnLmJ5LCBhLnQpO1xuICAgICAgYS5zcHJpdGUuc2V0UG9zaXRpb24oYS54LCBhLnkpO1xuICAgICAgY29uc3QgYW5nID0gTWF0aC5hdGFuMigoc2VnLmJ5IC0gc2VnLmF5KSAqIGEuZGlyLCAoc2VnLmJ4IC0gc2VnLmF4KSAqIGEuZGlyKTtcbiAgICAgIGEuc3ByaXRlLnNldFJvdGF0aW9uKGFuZyk7XG5cbiAgICAgIC8vIEZyaWVuZGx5IGFudGlib2R5IHBhdHJvbHMgbmV1dHJhbGl6ZSB2aXJhbCBkZWNveXMgYWhlYWQhXG4gICAgICBmb3IgKGNvbnN0IGQgb2YgdGhpcy5kZWNveXMpIHtcbiAgICAgICAgaWYgKCFkLmFjdGl2ZSkgY29udGludWU7XG4gICAgICAgIGlmIChNYXRoLmh5cG90KGEueCAtIGQueCwgYS55IC0gZC55KSA8IDUyKSB7XG4gICAgICAgICAgZC5hY3RpdmUgPSBmYWxzZTtcbiAgICAgICAgICBkLnJlc3Bhd25UaW1lciA9IDYuNTtcbiAgICAgICAgICBkLnNwcml0ZS5zZXRWaXNpYmxlKGZhbHNlKTtcbiAgICAgICAgICB0aGlzLmVtaXRTcGFya3MoZC54LCBkLnksIDB4NTZkOGZmLCAxNCk7XG4gICAgICAgICAgaWYgKHRoaXMuc2NyZWVuID09PSAncGxheWluZycpIHtcbiAgICAgICAgICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnY2xlYXInLCB7IHZvbHVtZTogMC40OCB9KTtcbiAgICAgICAgICAgIHRoaXMuc3Bhd25GbG9hdGluZ1RleHQoZC54LCBkLnkgLSAyMiwgJ0FOVElCT0RZIENMRUFSIScsICcjN2RlNWZmJyk7XG4gICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVQaWNrdXBzKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBmb3IgKGNvbnN0IHAgb2YgdGhpcy5waWNrdXBzKSB7XG4gICAgICBwLmJvYlBoYXNlICs9IGR0ICogMy4yO1xuICAgICAgcC55ID0gcC5iYXNlWSArIE1hdGguc2luKHAuYm9iUGhhc2UpICogNjtcbiAgICAgIHAuY29udGFpbmVyLnNldFBvc2l0aW9uKHAueCwgcC55KTtcbiAgICAgIHAuY29udGFpbmVyLnNldFNjYWxlKDEgKyBNYXRoLnNpbihwLmJvYlBoYXNlICogMS40KSAqIDAuMDUpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgY2hlY2tQaWNrdXBzKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLmNhcnJ5aW5nICE9PSBudWxsKSByZXR1cm47XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCB0aGlzLnBpY2t1cHMubGVuZ3RoOyBpKyspIHtcbiAgICAgIGNvbnN0IHAgPSB0aGlzLnBpY2t1cHNbaV07XG4gICAgICBpZiAoTWF0aC5oeXBvdCh0aGlzLnBsYXllclggLSBwLngsIHRoaXMucGxheWVyWSAtIHAueSkgPCA0OCkge1xuICAgICAgICB0aGlzLmNhcnJ5aW5nID0gcC5zaGFwZTtcbiAgICAgICAgY29uc3QgZGVmID0gQU5USUdFTl9ERUZTW3Auc2hhcGVdO1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ3BpY2t1cCcsIHsgdm9sdW1lOiAwLjggfSk7XG4gICAgICAgIGlmIChuYXZpZ2F0b3IudmlicmF0ZSkgbmF2aWdhdG9yLnZpYnJhdGUoMTQpO1xuICAgICAgICB0aGlzLmVtaXRTcGFya3MocC54LCBwLnksIGRlZi5jb2xvck51bSwgMTYpO1xuICAgICAgICB0aGlzLnNwYXduRmxvYXRpbmdUZXh0KHAueCwgcC55IC0gMzYsIGBTQ09PUEVEICR7ZGVmLmxhYmVsfSFgLCBkZWYuY29sb3JIZXgpO1xuICAgICAgICBwLmNvbnRhaW5lci5kZXN0cm95KCk7XG4gICAgICAgIHRoaXMucGlja3Vwcy5zcGxpY2UoaSwgMSk7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGNoZWNrSGVscGVyVENlbGxzKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBmb3IgKGNvbnN0IGggb2YgdGhpcy5oZWxwZXJDZWxscykge1xuICAgICAgaWYgKGguY2hlZXJUaW1lciA+IDApIHtcbiAgICAgICAgaC5jaGVlclRpbWVyIC09IGR0O1xuICAgICAgICBjb25zdCBib3VuY2UgPSBNYXRoLmFicyhNYXRoLnNpbihoLmNoZWVyVGltZXIgKiAxNikpICogMTI7XG4gICAgICAgIGguc3ByaXRlLnNldFBvc2l0aW9uKGguYmFzZVgsIGguYmFzZVkgLSBib3VuY2UpO1xuICAgICAgICBoLnNwcml0ZS5zZXRTY2FsZSgwLjMwNSArIE1hdGguc2luKGguY2hlZXJUaW1lciAqIDE4KSAqIDAuMDM1KTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGguc3ByaXRlLnNldFBvc2l0aW9uKGguYmFzZVgsIGguYmFzZVkpO1xuICAgICAgICBoLnNwcml0ZS5zZXREaXNwbGF5U2l6ZSg3OCwgNzgpO1xuICAgICAgfVxuXG4gICAgICBpZiAodGhpcy5jYXJyeWluZyA9PT0gbnVsbCkgY29udGludWU7XG4gICAgICBjb25zdCBkaXN0ID0gTWF0aC5oeXBvdCh0aGlzLnBsYXllclggLSBoLmJhc2VYLCB0aGlzLnBsYXllclkgLSBoLmJhc2VZKTtcbiAgICAgIGlmIChkaXN0IDwgNjIpIHtcbiAgICAgICAgaWYgKHRoaXMuY2FycnlpbmcgPT09IGguc2hhcGUpIHtcbiAgICAgICAgICB0aGlzLmhhbmRsZVN1Y2Nlc3NmdWxEZWxpdmVyeShoKTtcbiAgICAgICAgfSBlbHNlIGlmICh0aGlzLm1pc21hdGNoQ29vbGRvd24gPD0gMCkge1xuICAgICAgICAgIHRoaXMubWlzbWF0Y2hDb29sZG93biA9IDAuOTtcbiAgICAgICAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ21pc21hdGNoJywgeyB2b2x1bWU6IDAuNyB9KTtcbiAgICAgICAgICB0aGlzLnNwYXduRmxvYXRpbmdUZXh0KGguYmFzZVgsIGguYmFzZVkgLSA0NiwgJ01BVENIIFRIRSBTSEFQRSEnLCAnI2ZmOWI3MCcpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBoYW5kbGVTdWNjZXNzZnVsRGVsaXZlcnkoY2VsbDogSGVscGVyVENlbGxVbml0KTogdm9pZCB7XG4gICAgY29uc3QgZGVmID0gQU5USUdFTl9ERUZTW2NlbGwuc2hhcGVdO1xuICAgIHRoaXMuY2FycnlpbmcgPSBudWxsO1xuICAgIHRoaXMuZGVsaXZlcmllcyArPSAxO1xuICAgIHRoaXMuc2F2ZURhdGEudG90YWxEZWxpdmVyaWVzICs9IDE7XG5cbiAgICBjb25zdCB0aW1lQm9udXMgPSBNYXRoLnJvdW5kKHRoaXMudGltZUxlZnQgKiA2KTtcbiAgICBjb25zdCBlYXJuZWRTY29yZSA9IDI1MCArIHRpbWVCb251cyArIHRoaXMud2F2ZSAqIDUwO1xuICAgIGNvbnN0IGVhcm5lZEludGVsID0gMjIgKyBNYXRoLnJvdW5kKHRoaXMudGltZUxlZnQgKiAwLjYpICsgdGhpcy53YXZlICogNDtcbiAgICB0aGlzLnNjb3JlICs9IGVhcm5lZFNjb3JlO1xuICAgIHRoaXMuc2F2ZURhdGEuaW50ZWwgKz0gZWFybmVkSW50ZWw7XG4gICAgaWYgKHRoaXMuc2NvcmUgPiB0aGlzLnNhdmVEYXRhLmhpZ2hTY29yZSkge1xuICAgICAgdGhpcy5zYXZlRGF0YS5oaWdoU2NvcmUgPSB0aGlzLnNjb3JlO1xuICAgIH1cbiAgICBzYXZlUHJvZ3Jlc3ModGhpcy5zYXZlRGF0YSk7XG5cbiAgICAvLyBDZWxlYnJhdG9yeSBpbW11bmUgYWN0aXZhdGlvbiFcbiAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ2RlbGl2ZXJ5JywgeyB2b2x1bWU6IDAuODUgfSk7XG4gICAgaWYgKG5hdmlnYXRvci52aWJyYXRlKSBuYXZpZ2F0b3IudmlicmF0ZShbMTgsIDMwLCAyNF0pO1xuICAgIGNlbGwuY2hlZXJUaW1lciA9IDEuNjtcbiAgICBmb3IgKGNvbnN0IHMgb2YgdGhpcy5zcGVjdGF0b3JzKSB7XG4gICAgICBzLmNoZWVyVGltZXIgPSAxLjg7XG4gICAgfVxuICAgIHRoaXMuZW1pdFNwYXJrcyhjZWxsLmJhc2VYLCBjZWxsLmJhc2VZLCBkZWYuY29sb3JOdW0sIDI4KTtcbiAgICB0aGlzLmVtaXRTcGFya3MoTFlNUEhfSFVCLngsIExZTVBIX0hVQi55LCAweDRlZmZjNiwgMjIpO1xuICAgIHRoaXMuc3Bhd25GbG9hdGluZ1RleHQoY2VsbC5iYXNlWCwgY2VsbC5iYXNlWSAtIDUyLCBgTUFUQ0ghICske2Vhcm5lZEludGVsfSBJTlRFTGAsIGRlZi5jb2xvckhleCk7XG4gICAgdGhpcy5zcGF3bkZsb2F0aW5nVGV4dChMWU1QSF9IVUIueCwgTFlNUEhfSFVCLnkgLSAxMjAsICdJTU1VTkUgUkVTUE9OU0UgQUNUSVZBVEVEIScsICcjNmVmZmNiJyk7XG5cbiAgICAvLyBCb251cyB0aW1lIG9uIG1pZC13YXZlIGRlbGl2ZXJ5XG4gICAgdGhpcy50aW1lTGVmdCA9IE1hdGgubWluKHRoaXMubWF4VGltZSwgdGhpcy50aW1lTGVmdCArIDEwKTtcblxuICAgIGlmICh0aGlzLmRlbGl2ZXJpZXMgPj0gdGhpcy5kZWxpdmVyaWVzTmVlZGVkKSB7XG4gICAgICAvLyBTaG9ydCBjZWxlYnJhdG9yeSBiZWF0IHRoZW4gb3BlbiBVcGdyYWRlIExhYlxuICAgICAgdGhpcy50aW1lLmRlbGF5ZWRDYWxsKDk1MCwgKCkgPT4ge1xuICAgICAgICBpZiAodGhpcy5zY3JlZW4gPT09ICdwbGF5aW5nJykge1xuICAgICAgICAgIHRoaXMub3BlbkxhYih0cnVlKTtcbiAgICAgICAgfVxuICAgICAgfSk7XG4gICAgfSBlbHNlIHtcbiAgICAgIGNvbnN0IGNmZyA9IGdldFdhdmVDb25maWcodGhpcy53YXZlKTtcbiAgICAgIHRoaXMuc3Bhd25Xb3VuZFBpY2t1cHMoY2ZnLnNoYXBlcyk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVTcGVjdGF0b3JzKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBmb3IgKGNvbnN0IHMgb2YgdGhpcy5zcGVjdGF0b3JzKSB7XG4gICAgICBzLnBoYXNlICs9IGR0ICogMztcbiAgICAgIGlmIChzLmNoZWVyVGltZXIgPiAwKSB7XG4gICAgICAgIHMuY2hlZXJUaW1lciAtPSBkdDtcbiAgICAgICAgY29uc3QgaG9wID0gTWF0aC5hYnMoTWF0aC5zaW4ocy5jaGVlclRpbWVyICogMTQgKyBzLnBoYXNlKSkgKiAxNjtcbiAgICAgICAgcy5zcHJpdGUuc2V0UG9zaXRpb24ocy54LCBzLmJhc2VZIC0gaG9wKTtcbiAgICAgICAgcy5zcHJpdGUuc2V0VGludCgweGZmZjA3YSk7XG4gICAgICAgIHMuc3ByaXRlLnNldEFscGhhKDEpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgcy5zcHJpdGUuc2V0UG9zaXRpb24ocy54LCBzLmJhc2VZICsgTWF0aC5zaW4ocy5waGFzZSkgKiAzKTtcbiAgICAgICAgcy5zcHJpdGUuc2V0VGludCgweDdhZjVkNCk7XG4gICAgICAgIHMuc3ByaXRlLnNldEFscGhhKDAuNzUpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlQ2hldnJvbnMoZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGZvciAoY29uc3QgYyBvZiB0aGlzLmNoZXZyb25zKSB7XG4gICAgICBjb25zdCBpblN1cmdlID0gdGhpcy5zdXJnZUJyYW5jaCAhPT0gbnVsbCAmJiBjLnNlZ21lbnQuYnJhbmNoID09PSB0aGlzLnN1cmdlQnJhbmNoO1xuICAgICAgY29uc3Qgc3BkID0gKGluU3VyZ2UgPyBNYXRoLmFicyhjLnNlZ21lbnQuZmxvd1NwZWVkKSAqIDIuNiA6IGMuc2VnbWVudC5mbG93U3BlZWQpIC8gMzYwO1xuICAgICAgYy50ICs9IHNwZCAqIGR0O1xuICAgICAgaWYgKGMudCA+IDEpIGMudCAtPSAxO1xuICAgICAgaWYgKGMudCA8IDApIGMudCArPSAxO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZW1pdFNwYXJrcyh4OiBudW1iZXIsIHk6IG51bWJlciwgY29sb3I6IG51bWJlciwgY291bnQ6IG51bWJlcik6IHZvaWQge1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgY291bnQ7IGkrKykge1xuICAgICAgY29uc3QgYSA9IE1hdGgucmFuZG9tKCkgKiBNYXRoLlBJICogMjtcbiAgICAgIGNvbnN0IHNwZCA9IDcwICsgTWF0aC5yYW5kb20oKSAqIDE5MDtcbiAgICAgIHRoaXMuc3BhcmtzLnB1c2goe1xuICAgICAgICB4LFxuICAgICAgICB5LFxuICAgICAgICB2eDogTWF0aC5jb3MoYSkgKiBzcGQsXG4gICAgICAgIHZ5OiBNYXRoLnNpbihhKSAqIHNwZCxcbiAgICAgICAgY29sb3IsXG4gICAgICAgIHJhZGl1czogMy41ICsgTWF0aC5yYW5kb20oKSAqIDQuNSxcbiAgICAgICAgbGlmZTogMC40NSArIE1hdGgucmFuZG9tKCkgKiAwLjMsXG4gICAgICAgIG1heExpZmU6IDAuNzUsXG4gICAgICB9KTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZVBhcnRpY2xlcyhkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgZm9yIChsZXQgaSA9IHRoaXMuc3BhcmtzLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCBwID0gdGhpcy5zcGFya3NbaV07XG4gICAgICBwLmxpZmUgLT0gZHQ7XG4gICAgICBpZiAocC5saWZlIDw9IDApIHtcbiAgICAgICAgdGhpcy5zcGFya3Muc3BsaWNlKGksIDEpO1xuICAgICAgICBjb250aW51ZTtcbiAgICAgIH1cbiAgICAgIHAueCArPSBwLnZ4ICogZHQ7XG4gICAgICBwLnkgKz0gcC52eSAqIGR0O1xuICAgICAgcC52eCAqPSAwLjk0O1xuICAgICAgcC52eSAqPSAwLjk0O1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgc3Bhd25GbG9hdGluZ1RleHQoeDogbnVtYmVyLCB5OiBudW1iZXIsIG1zZzogc3RyaW5nLCBjb2xvcjogc3RyaW5nKTogdm9pZCB7XG4gICAgY29uc3QgdHh0ID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KHgsIHksIG1zZywge1xuICAgICAgICBmb250RmFtaWx5OiAnQ2hha3JhUGV0Y2gnLFxuICAgICAgICBmb250U2l6ZTogJzE4cHgnLFxuICAgICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgICAgY29sb3IsXG4gICAgICAgIHN0cm9rZTogJyMwMzEyMTgnLFxuICAgICAgICBzdHJva2VUaGlja25lc3M6IDUsXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUpXG4gICAgICAuc2V0RGVwdGgoMzApO1xuICAgIHRoaXMuZmxvYXRpbmdUZXh0cy5wdXNoKHsgdGV4dDogdHh0LCB2eTogLTQ0LCBsaWZlOiAxLjE1LCBtYXhMaWZlOiAxLjE1IH0pO1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVGbG9hdGluZ1RleHRzKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBmb3IgKGxldCBpID0gdGhpcy5mbG9hdGluZ1RleHRzLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCBmdCA9IHRoaXMuZmxvYXRpbmdUZXh0c1tpXTtcbiAgICAgIGZ0LmxpZmUgLT0gZHQ7XG4gICAgICBpZiAoZnQubGlmZSA8PSAwKSB7XG4gICAgICAgIGZ0LnRleHQuZGVzdHJveSgpO1xuICAgICAgICB0aGlzLmZsb2F0aW5nVGV4dHMuc3BsaWNlKGksIDEpO1xuICAgICAgICBjb250aW51ZTtcbiAgICAgIH1cbiAgICAgIGZ0LnRleHQueSArPSBmdC52eSAqIGR0O1xuICAgICAgZnQudGV4dC5zZXRBbHBoYShNYXRoLm1pbigxLCAoZnQubGlmZSAvIGZ0Lm1heExpZmUpICogMS40KSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJEeW5hbWljVmlzdWFscygpOiB2b2lkIHtcbiAgICAvLyAxLiBEeW5hbWljIG5ldHdvcmsgb3ZlcmxheXM6IEZsdWlkIFN1cmdlIHJhaWxzLCBGbG93IENoZXZyb25zLCBJbmZsYW1tYXRpb24gUm9hZGJsb2Nrc1xuICAgIGNvbnN0IG5nID0gdGhpcy5uZXR3b3JrRHluR2Z4O1xuICAgIG5nLmNsZWFyKCk7XG5cbiAgICAvLyBGbHVpZCBTdXJnZSBoaWdobGlnaHRcbiAgICBpZiAodGhpcy5zdXJnZUJyYW5jaCkge1xuICAgICAgY29uc3QgcHVsc2UgPSAwLjQ1ICsgTWF0aC5zaW4odGhpcy5lbGFwc2VkICogMTQpICogMC4yO1xuICAgICAgZm9yIChjb25zdCBzZWcgb2YgVkVTU0VMX1NFR01FTlRTKSB7XG4gICAgICAgIGlmIChzZWcuYnJhbmNoICE9PSB0aGlzLnN1cmdlQnJhbmNoKSBjb250aW51ZTtcbiAgICAgICAgbmcubGluZVN0eWxlKHNlZy53aWR0aCAtIDE0LCAweGZmZTA2NiwgcHVsc2UgKiAwLjQyKTtcbiAgICAgICAgbmcuYmVnaW5QYXRoKCk7XG4gICAgICAgIG5nLm1vdmVUbyhzZWcuYXgsIHNlZy5heSk7XG4gICAgICAgIG5nLmxpbmVUbyhzZWcuYngsIHNlZy5ieSk7XG4gICAgICAgIG5nLnN0cm9rZVBhdGgoKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBBbmltYXRlZCBkaXJlY3Rpb25hbCBmbG93IGNoZXZyb25zXG4gICAgZm9yIChjb25zdCBjIG9mIHRoaXMuY2hldnJvbnMpIHtcbiAgICAgIGNvbnN0IHNlZyA9IGMuc2VnbWVudDtcbiAgICAgIGNvbnN0IHZ4ID0gc2VnLmJ4IC0gc2VnLmF4O1xuICAgICAgY29uc3QgdnkgPSBzZWcuYnkgLSBzZWcuYXk7XG4gICAgICBjb25zdCBsZW4gPSBNYXRoLmh5cG90KHZ4LCB2eSkgfHwgMTtcbiAgICAgIGNvbnN0IGR4ID0gdnggLyBsZW47XG4gICAgICBjb25zdCBkeSA9IHZ5IC8gbGVuO1xuICAgICAgY29uc3QgbnggPSAtZHk7XG4gICAgICBjb25zdCBueSA9IGR4O1xuXG4gICAgICBjb25zdCBpblN1cmdlID0gdGhpcy5zdXJnZUJyYW5jaCAhPT0gbnVsbCAmJiBzZWcuYnJhbmNoID09PSB0aGlzLnN1cmdlQnJhbmNoO1xuICAgICAgY29uc3Qgc2lnbiA9IGluU3VyZ2UgPyAxIDogTWF0aC5zaWduKHNlZy5mbG93U3BlZWQpIHx8IDE7XG4gICAgICBjb25zdCBjeCA9IHNlZy5heCArIHZ4ICogYy50ICsgbnggKiBjLmxhdGVyYWw7XG4gICAgICBjb25zdCBjeSA9IHNlZy5heSArIHZ5ICogYy50ICsgbnkgKiBjLmxhdGVyYWw7XG5cbiAgICAgIGNvbnN0IGZ4ID0gZHggKiBzaWduO1xuICAgICAgY29uc3QgZnkgPSBkeSAqIHNpZ247XG4gICAgICBjb25zdCBzaXplID0gaW5TdXJnZSA/IDExIDogODtcbiAgICAgIG5nLmxpbmVTdHlsZShpblN1cmdlID8gMyA6IDIsIGluU3VyZ2UgPyAweGZmZjA4NSA6IDB4MmRmZmJhLCBpblN1cmdlID8gMC45IDogMC40OCk7XG4gICAgICBuZy5iZWdpblBhdGgoKTtcbiAgICAgIG5nLm1vdmVUbyhjeCAtIGZ4ICogc2l6ZSArIG54ICogc2l6ZSAqIDAuNjUsIGN5IC0gZnkgKiBzaXplICsgbnkgKiBzaXplICogMC42NSk7XG4gICAgICBuZy5saW5lVG8oY3ggKyBmeCAqIHNpemUgKiAwLjYsIGN5ICsgZnkgKiBzaXplICogMC42KTtcbiAgICAgIG5nLmxpbmVUbyhjeCAtIGZ4ICogc2l6ZSAtIG54ICogc2l6ZSAqIDAuNjUsIGN5IC0gZnkgKiBzaXplIC0gbnkgKiBzaXplICogMC42NSk7XG4gICAgICBuZy5zdHJva2VQYXRoKCk7XG4gICAgfVxuXG4gICAgLy8gSW5mbGFtbWF0aW9uIFJvYWRibG9ja3NcbiAgICBmb3IgKGNvbnN0IGIgb2YgdGhpcy5hY3RpdmVCbG9ja3MpIHtcbiAgICAgIGNvbnN0IHNlZyA9IGIuc2VnbWVudDtcbiAgICAgIGNvbnN0IG14ID0gKHNlZy5heCArIHNlZy5ieCkgKiAwLjU7XG4gICAgICBjb25zdCBteSA9IChzZWcuYXkgKyBzZWcuYnkpICogMC41O1xuICAgICAgY29uc3QgciA9IHNlZy53aWR0aCAqIDAuNTQ7XG4gICAgICBjb25zdCBwdWxzZSA9IDAuNSArIDAuNSAqIE1hdGguc2luKHRoaXMuZWxhcHNlZCAqIDE2KTtcblxuICAgICAgaWYgKGIuc3RhdGUgPT09ICd3YXJuaW5nJykge1xuICAgICAgICBuZy5saW5lU3R5bGUoNCwgMHhmZmFhMzMsIDAuNSArIHB1bHNlICogMC40NSk7XG4gICAgICAgIG5nLnN0cm9rZUNpcmNsZShteCwgbXksIHIgKiAoMC43NSArIHB1bHNlICogMC4yKSk7XG4gICAgICAgIG5nLmZpbGxTdHlsZSgweGZmODgyMiwgMC4yMik7XG4gICAgICAgIG5nLmZpbGxDaXJjbGUobXgsIG15LCByICogMC43Mik7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICAvLyBBY3RpdmUgc3dvbGxlbiBiYXJyaWVyXG4gICAgICAgIG5nLmZpbGxTdHlsZSgweGZmMzg0YywgMC43OCk7XG4gICAgICAgIG5nLmxpbmVTdHlsZSg0LCAweGZmYjM2YiwgMC45NSk7XG4gICAgICAgIG5nLmZpbGxDaXJjbGUobXgsIG15LCByKTtcbiAgICAgICAgbmcuc3Ryb2tlQ2lyY2xlKG14LCBteSwgcik7XG5cbiAgICAgICAgLy8gQ291bnRkb3duIGFyY1xuICAgICAgICBjb25zdCBwY3QgPSBNYXRoLm1heCgwLCBiLnRpbWVyIC8gYi5kdXJhdGlvbik7XG4gICAgICAgIG5nLmxpbmVTdHlsZSg0LCAweGZmZjJhNiwgMSk7XG4gICAgICAgIG5nLmJlZ2luUGF0aCgpO1xuICAgICAgICBuZy5hcmMobXgsIG15LCByICsgOCwgLU1hdGguUEkgLyAyLCAtTWF0aC5QSSAvIDIgKyBNYXRoLlBJICogMiAqIHBjdCk7XG4gICAgICAgIG5nLnN0cm9rZVBhdGgoKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBIZWxwZXIgVC1DZWxsIGhpZ2hsaWdodCByaW5ncyAocHVsc2Ugc3Ryb25nbHkgb24gdGhlIG1hdGNoaW5nIGNlbGwgd2hlbiBjYXJyeWluZyEpXG4gICAgZm9yIChjb25zdCBoIG9mIHRoaXMuaGVscGVyQ2VsbHMpIHtcbiAgICAgIGNvbnN0IGRlZiA9IEFOVElHRU5fREVGU1toLnNoYXBlXTtcbiAgICAgIGNvbnN0IGlzTWF0Y2ggPSB0aGlzLmNhcnJ5aW5nID09PSBoLnNoYXBlO1xuICAgICAgY29uc3QgcHVsc2UgPSAwLjUgKyAwLjUgKiBNYXRoLnNpbih0aGlzLmVsYXBzZWQgKiAxMCk7XG4gICAgICBoLnJpbmdHZnguY2xlYXIoKTtcbiAgICAgIGgucmluZ0dmeC5saW5lU3R5bGUoaXNNYXRjaCA/IDUgOiAyLjUsIGRlZi5jb2xvck51bSwgaXNNYXRjaCA/IDAuNjUgKyBwdWxzZSAqIDAuMzUgOiAwLjQ1KTtcbiAgICAgIGgucmluZ0dmeC5zdHJva2VDaXJjbGUoaC5iYXNlWCwgaC5iYXNlWSwgaXNNYXRjaCA/IDQ2ICsgcHVsc2UgKiA3IDogNDQpO1xuICAgIH1cblxuICAgIC8vIENhcnJpZWQgQW50aWdlbiBCYWRnZSB0ZXRoZXJlZCB0byBwbGF5ZXIgRGVuZHJpdGljIENlbGxcbiAgICB0aGlzLmNhcnJpZWRCYWRnZUdmeC5jbGVhcigpO1xuICAgIGlmICh0aGlzLmNhcnJ5aW5nKSB7XG4gICAgICBjb25zdCBkZWYgPSBBTlRJR0VOX0RFRlNbdGhpcy5jYXJyeWluZ107XG4gICAgICBjb25zdCBieCA9IHRoaXMucGxheWVyWDtcbiAgICAgIGNvbnN0IGJ5ID0gdGhpcy5wbGF5ZXJZIC0gNDYgKyBNYXRoLnNpbih0aGlzLmVsYXBzZWQgKiA3KSAqIDM7XG4gICAgICB0aGlzLmNhcnJpZWRCYWRnZUdmeC5maWxsU3R5bGUoMHgwNDFkMjQsIDAuOTIpO1xuICAgICAgdGhpcy5jYXJyaWVkQmFkZ2VHZngubGluZVN0eWxlKDIuNSwgZGVmLmNvbG9yTnVtLCAxKTtcbiAgICAgIHRoaXMuY2FycmllZEJhZGdlR2Z4LmZpbGxDaXJjbGUoYngsIGJ5LCAxOCk7XG4gICAgICB0aGlzLmNhcnJpZWRCYWRnZUdmeC5zdHJva2VDaXJjbGUoYngsIGJ5LCAxOCk7XG4gICAgICB0aGlzLmRyYXdBbnRpZ2VuU2hhcGUodGhpcy5jYXJyaWVkQmFkZ2VHZngsIGJ4LCBieSwgdGhpcy5jYXJyeWluZywgMTAsIGRlZi5jb2xvck51bSk7XG4gICAgfVxuXG4gICAgLy8gUGFydGljbGVzXG4gICAgY29uc3QgZmcgPSB0aGlzLmZ4R2Z4O1xuICAgIGZnLmNsZWFyKCk7XG4gICAgZm9yIChjb25zdCBwIG9mIHRoaXMuc3BhcmtzKSB7XG4gICAgICBjb25zdCBhbHBoYSA9IE1hdGgubWF4KDAsIHAubGlmZSAvIHAubWF4TGlmZSk7XG4gICAgICBmZy5maWxsU3R5bGUocC5jb2xvciwgYWxwaGEpO1xuICAgICAgZmcuZmlsbENpcmNsZShwLngsIHAueSwgcC5yYWRpdXMgKiBhbHBoYSk7XG4gICAgfVxuXG4gICAgLy8gQ2FudmFzIEhVRCBwbGF0ZXMsIHRpbWVyIGJhciwgZGFzaCBiYXIsIG1pbmltYXAsIGRpcmVjdGlvbmFsIGFycm93XG4gICAgdGhpcy5yZW5kZXJIdWQoKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVySHVkKCk6IHZvaWQge1xuICAgIGNvbnN0IHcgPSB0aGlzLnZpZXdXO1xuICAgIGNvbnN0IGggPSB0aGlzLnZpZXdIO1xuICAgIGNvbnN0IGNvbXBhY3QgPSB3IDwgNzIwO1xuICAgIGNvbnN0IGxlZnRTYWZlID0gY29tcGFjdCA/IDY0IDogMTg7XG4gICAgY29uc3QgZyA9IHRoaXMuaHVkUGFuZWxHZng7XG4gICAgZy5jbGVhcigpO1xuXG4gICAgLy8gSGlkZSBIVUQgZWxlbWVudHMgd2hpbGUgb24gVGl0bGUgc2NyZWVuIHNvIHRpdGxlIHN0YXlzIGNsZWFuXG4gICAgY29uc3Qgc2hvd0h1ZCA9IHRoaXMuc2NyZWVuICE9PSAndGl0bGUnO1xuICAgIHRoaXMuaHVkQ29udGFpbmVyLnNldFZpc2libGUoc2hvd0h1ZCk7XG4gICAgaWYgKCFzaG93SHVkKSByZXR1cm47XG5cbiAgICAvLyAxLiBUb3AtY2VudGVyIEluZmVjdGlvbiBUaW1lciBwbGF0ZVxuICAgIGNvbnN0IHRpbWVyVyA9IGNvbXBhY3QgPyAxODAgOiAyMzA7XG4gICAgY29uc3QgdHggPSB3ICogMC41IC0gdGltZXJXICogMC41O1xuICAgIGNvbnN0IHBjdCA9IFBoYXNlci5NYXRoLkNsYW1wKHRoaXMudGltZUxlZnQgLyBNYXRoLm1heCgxLCB0aGlzLm1heFRpbWUpLCAwLCAxKTtcbiAgICBjb25zdCB1cmdlbnQgPSB0aGlzLnRpbWVMZWZ0IDwgMTA7XG4gICAgY29uc3QgYmFyQ29sb3IgPSB1cmdlbnQgPyAweGZmNDY2OCA6IHRoaXMudGltZUxlZnQgPCAxOCA/IDB4ZmZiZTJlIDogMHgyOWY1YWU7XG5cbiAgICBnLmZpbGxTdHlsZSgweDA0MWEyMiwgMC44Nik7XG4gICAgZy5saW5lU3R5bGUoMS41LCB1cmdlbnQgPyAweGZmNTI3NyA6IDB4MjZlOGE4LCAwLjgpO1xuICAgIGcuZmlsbFJvdW5kZWRSZWN0KHR4LCAxMCwgdGltZXJXLCA2MCwgMTIpO1xuICAgIGcuc3Ryb2tlUm91bmRlZFJlY3QodHgsIDEwLCB0aW1lclcsIDYwLCAxMik7XG5cbiAgICAvLyBJbmZlY3Rpb24gcHJvZ3Jlc3MgYmFyIGluc2lkZSB0aW1lciBjYXJkXG4gICAgZy5maWxsU3R5bGUoMHgwZDJkMzYsIDEpO1xuICAgIGcuZmlsbFJvdW5kZWRSZWN0KHR4ICsgMTIsIDQyLCB0aW1lclcgLSAyNCwgNiwgMyk7XG4gICAgZy5maWxsU3R5bGUoYmFyQ29sb3IsIDEpO1xuICAgIGcuZmlsbFJvdW5kZWRSZWN0KHR4ICsgMTIsIDQyLCBNYXRoLm1heCg0LCAodGltZXJXIC0gMjQpICogcGN0KSwgNiwgMyk7XG5cbiAgICB0aGlzLmh1ZFRpbWVyVGV4dC5zZXRUZXh0KGAke3RoaXMudGltZUxlZnQudG9GaXhlZCgxKX1zYCk7XG4gICAgdGhpcy5odWRUaW1lclRleHQuc2V0Q29sb3IodXJnZW50ID8gJyNmZjcwOGQnIDogJyM2ZWZmY2InKTtcbiAgICB0aGlzLmh1ZFdhdmVUZXh0LnNldFRleHQoYFdBVkUgJHt0aGlzLndhdmV9IFx1MjAyMiAke3RoaXMuZGVsaXZlcmllc30vJHt0aGlzLmRlbGl2ZXJpZXNOZWVkZWR9IERFTElWRVJFRGApO1xuXG4gICAgLy8gQ29udGV4dHVhbCBldmVudCBiYW5uZXIgKFN1cmdlIC8gSW5mbGFtbWF0aW9uKVxuICAgIGlmICh0aGlzLnN1cmdlQnJhbmNoKSB7XG4gICAgICBjb25zdCBicmFuY2hOYW1lID1cbiAgICAgICAgdGhpcy5zdXJnZUJyYW5jaCA9PT0gJ3RvcCcgPyAnVVBQRVInIDogdGhpcy5zdXJnZUJyYW5jaCA9PT0gJ21pZCcgPyAnQ0VOVFJBTCcgOiAnTE9XRVInO1xuICAgICAgdGhpcy5odWRFdmVudFRleHQuc2V0VGV4dChgRkxVSUQgU1VSR0U6ICR7YnJhbmNoTmFtZX0gSElHSFdBWSFgKTtcbiAgICAgIHRoaXMuaHVkRXZlbnRUZXh0LnNldENvbG9yKCcjZmZlMzc1Jyk7XG4gICAgfSBlbHNlIGlmICh0aGlzLmFjdGl2ZUJsb2Nrcy5sZW5ndGggPiAwKSB7XG4gICAgICB0aGlzLmh1ZEV2ZW50VGV4dC5zZXRUZXh0KCdJTkZMQU1NQVRJT04gUk9BREJMT0NLIFx1MjAxNCBSRVJPVVRFIScpO1xuICAgICAgdGhpcy5odWRFdmVudFRleHQuc2V0Q29sb3IoJyNmZjk2NjYnKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5odWRFdmVudFRleHQuc2V0VGV4dCgnJyk7XG4gICAgfVxuXG4gICAgLy8gMi4gVG9wLWxlZnQgQ2FycmllZCBBbnRpZ2VuIEJhZGdlICsgU2NvcmUvSW50ZWwgcGxhdGVcbiAgICBjb25zdCBjYXJyeVcgPSBjb21wYWN0ID8gMTg1IDogMjEyO1xuICAgIGcuZmlsbFN0eWxlKDB4MDQxYTIyLCAwLjg2KTtcbiAgICBjb25zdCBjYXJyeUFjY2VudCA9IHRoaXMuY2FycnlpbmcgPyBBTlRJR0VOX0RFRlNbdGhpcy5jYXJyeWluZ10uY29sb3JOdW0gOiAweDNhN2E3ODtcbiAgICBnLmxpbmVTdHlsZSgxLjUsIGNhcnJ5QWNjZW50LCAwLjg1KTtcbiAgICBnLmZpbGxSb3VuZGVkUmVjdChsZWZ0U2FmZSwgMTAsIGNhcnJ5VywgODQsIDEyKTtcbiAgICBnLnN0cm9rZVJvdW5kZWRSZWN0KGxlZnRTYWZlLCAxMCwgY2FycnlXLCA4NCwgMTIpO1xuXG4gICAgLy8gQmFkZ2UgaWNvbiBjaXJjbGUgb24gbGVmdCBvZiBjYXJkXG4gICAgZy5maWxsU3R5bGUoMHgwODI3MzAsIDEpO1xuICAgIGcubGluZVN0eWxlKDIsIGNhcnJ5QWNjZW50LCAwLjkpO1xuICAgIGcuZmlsbENpcmNsZShsZWZ0U2FmZSArIDIyLCAzOCwgMTUpO1xuICAgIGcuc3Ryb2tlQ2lyY2xlKGxlZnRTYWZlICsgMjIsIDM4LCAxNSk7XG5cbiAgICBpZiAodGhpcy5jYXJyeWluZykge1xuICAgICAgY29uc3QgZGVmID0gQU5USUdFTl9ERUZTW3RoaXMuY2FycnlpbmddO1xuICAgICAgdGhpcy5kcmF3QW50aWdlblNoYXBlKGcsIGxlZnRTYWZlICsgMjIsIDM4LCB0aGlzLmNhcnJ5aW5nLCA5LCBkZWYuY29sb3JOdW0pO1xuICAgICAgdGhpcy5odWRDYXJyeUxhYmVsLnNldFRleHQoZGVmLmxhYmVsKTtcbiAgICAgIHRoaXMuaHVkQ2FycnlMYWJlbC5zZXRDb2xvcihkZWYuY29sb3JIZXgpO1xuICAgICAgdGhpcy5odWRDYXJyeVN1Yi5zZXRUZXh0KCdEZWxpdmVyIHRvIG1hdGNoaW5nIFQtQ2VsbCcpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmh1ZENhcnJ5TGFiZWwuc2V0VGV4dCgnTk8gQU5USUdFTicpO1xuICAgICAgdGhpcy5odWRDYXJyeUxhYmVsLnNldENvbG9yKCcjZDBmMmVhJyk7XG4gICAgICB0aGlzLmh1ZENhcnJ5U3ViLnNldFRleHQoJ1Njb29wIGF0IFdvdW5kIFNpdGUnKTtcbiAgICB9XG5cbiAgICB0aGlzLmh1ZFNjb3JlVGV4dC5zZXRUZXh0KGBTQ09SRSAke3RoaXMuc2NvcmV9YCk7XG4gICAgdGhpcy5odWRJbnRlbFRleHQuc2V0VGV4dChgSU5URUwgJHt0aGlzLnNhdmVEYXRhLmludGVsfWApO1xuXG4gICAgLy8gMy4gQm90dG9tLWNlbnRlciBEYXNoIEVuZXJneSBCYXJcbiAgICBjb25zdCBkYXNoVyA9IDE1NDtcbiAgICBjb25zdCBkeCA9IHcgKiAwLjUgLSBkYXNoVyAqIDAuNTtcbiAgICBjb25zdCBkeSA9IGggLSAzMDtcbiAgICBnLmZpbGxTdHlsZSgweDA0MWEyMiwgMC44NCk7XG4gICAgZy5saW5lU3R5bGUoMS41LCAweDI2ZThhOCwgMC43KTtcbiAgICBnLmZpbGxSb3VuZGVkUmVjdChkeCwgZHksIGRhc2hXLCAxNCwgNyk7XG4gICAgZy5zdHJva2VSb3VuZGVkUmVjdChkeCwgZHksIGRhc2hXLCAxNCwgNyk7XG4gICAgY29uc3QgZGFzaFJlYWR5ID0gdGhpcy5kYXNoRW5lcmd5ID49IDAuNDU7XG4gICAgZy5maWxsU3R5bGUoZGFzaFJlYWR5ID8gMHgzZGZmYjggOiAweDVjOGM4OCwgMSk7XG4gICAgZy5maWxsUm91bmRlZFJlY3QoZHggKyAzLCBkeSArIDMsIE1hdGgubWF4KDQsIChkYXNoVyAtIDYpICogdGhpcy5kYXNoRW5lcmd5KSwgOCwgNCk7XG5cbiAgICAvLyA0LiBNaW5pbWFwICh0b3AtcmlnaHQgdW5kZXIgYnV0dG9ucylcbiAgICB0aGlzLnJlbmRlck1pbmltYXAodywgY29tcGFjdCk7XG5cbiAgICAvLyA1LiBEaXJlY3Rpb25hbCBPYmplY3RpdmUgQXJyb3cgbmVhciBwbGF5ZXIgcG9pbnRpbmcgdG8gTHltcGggTm9kZSAoaWYgY2FycnlpbmcpIG9yIFdvdW5kIFNpdGVcbiAgICB0aGlzLnJlbmRlckRpcmVjdGlvbmFsQXJyb3codywgaCk7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlck1pbmltYXAodzogbnVtYmVyLCBjb21wYWN0OiBib29sZWFuKTogdm9pZCB7XG4gICAgY29uc3QgbWcgPSB0aGlzLm1pbmltYXBHZng7XG4gICAgbWcuY2xlYXIoKTtcbiAgICBpZiAoIW1nLnZpc2libGUpIHJldHVybjtcblxuICAgIGNvbnN0IG1hcFcgPSBjb21wYWN0ID8gMTMyIDogMTY4O1xuICAgIGNvbnN0IG1hcEggPSBNYXRoLnJvdW5kKChtYXBXICogV09STERfSCkgLyBXT1JMRF9XKTtcbiAgICBjb25zdCBteCA9IHcgLSBtYXBXIC0gMTg7XG4gICAgY29uc3QgbXkgPSA1NDtcbiAgICBjb25zdCBzeCA9IG1hcFcgLyBXT1JMRF9XO1xuICAgIGNvbnN0IHN5ID0gbWFwSCAvIFdPUkxEX0g7XG5cbiAgICBtZy5maWxsU3R5bGUoMHgwNDE4MjAsIDAuODYpO1xuICAgIG1nLmxpbmVTdHlsZSgxLjUsIDB4MjVkOWEwLCAwLjY1KTtcbiAgICBtZy5maWxsUm91bmRlZFJlY3QobXgsIG15LCBtYXBXLCBtYXBILCAxMCk7XG4gICAgbWcuc3Ryb2tlUm91bmRlZFJlY3QobXgsIG15LCBtYXBXLCBtYXBILCAxMCk7XG5cbiAgICAvLyBEcmF3IHZlc3NlbHNcbiAgICBmb3IgKGNvbnN0IHNlZyBvZiBWRVNTRUxfU0VHTUVOVFMpIHtcbiAgICAgIGNvbnN0IGlzU3VyZ2UgPSB0aGlzLnN1cmdlQnJhbmNoICE9PSBudWxsICYmIHNlZy5icmFuY2ggPT09IHRoaXMuc3VyZ2VCcmFuY2g7XG4gICAgICBtZy5saW5lU3R5bGUoaXNTdXJnZSA/IDMgOiAyLCBpc1N1cmdlID8gMHhmZmUwNjYgOiAweDE2YTg3ZCwgaXNTdXJnZSA/IDEgOiAwLjcyKTtcbiAgICAgIG1nLmJlZ2luUGF0aCgpO1xuICAgICAgbWcubW92ZVRvKG14ICsgc2VnLmF4ICogc3gsIG15ICsgc2VnLmF5ICogc3kpO1xuICAgICAgbWcubGluZVRvKG14ICsgc2VnLmJ4ICogc3gsIG15ICsgc2VnLmJ5ICogc3kpO1xuICAgICAgbWcuc3Ryb2tlUGF0aCgpO1xuICAgIH1cblxuICAgIC8vIEFjdGl2ZSByb2FkYmxvY2tzIG9uIG1pbmltYXBcbiAgICBmb3IgKGNvbnN0IGIgb2YgdGhpcy5hY3RpdmVCbG9ja3MpIHtcbiAgICAgIGNvbnN0IGJ4ID0gbXggKyAoKGIuc2VnbWVudC5heCArIGIuc2VnbWVudC5ieCkgKiAwLjUpICogc3g7XG4gICAgICBjb25zdCBieSA9IG15ICsgKChiLnNlZ21lbnQuYXkgKyBiLnNlZ21lbnQuYnkpICogMC41KSAqIHN5O1xuICAgICAgbWcuZmlsbFN0eWxlKGIuc3RhdGUgPT09ICdhY3RpdmUnID8gMHhmZjNiNWMgOiAweGZmYWEzMywgMSk7XG4gICAgICBtZy5maWxsQ2lyY2xlKGJ4LCBieSwgNC41KTtcbiAgICB9XG5cbiAgICAvLyBIdWJzXG4gICAgbWcuZmlsbFN0eWxlKDB4ZmY2YjU3LCAxKTtcbiAgICBtZy5maWxsQ2lyY2xlKG14ICsgV09VTkRfSFVCLnggKiBzeCwgbXkgKyBXT1VORF9IVUIueSAqIHN5LCA1KTtcbiAgICBtZy5maWxsU3R5bGUoMHgzZGZmYjgsIDEpO1xuICAgIG1nLmZpbGxDaXJjbGUobXggKyBMWU1QSF9IVUIueCAqIHN4LCBteSArIExZTVBIX0hVQi55ICogc3ksIDYpO1xuXG4gICAgLy8gUGxheWVyIGRvdFxuICAgIG1nLmZpbGxTdHlsZSgweGZmZmZmZiwgMSk7XG4gICAgbWcuZmlsbENpcmNsZShteCArIHRoaXMucGxheWVyWCAqIHN4LCBteSArIHRoaXMucGxheWVyWSAqIHN5LCA0KTtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyRGlyZWN0aW9uYWxBcnJvdyh3OiBudW1iZXIsIGg6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGFnID0gdGhpcy5uYXZBcnJvd0dmeDtcbiAgICBhZy5jbGVhcigpO1xuXG4gICAgbGV0IHRhcmdldFggPSBXT1VORF9IVUIueDtcbiAgICBsZXQgdGFyZ2V0WSA9IFdPVU5EX0hVQi55O1xuICAgIGxldCBhcnJvd0NvbG9yID0gMHhmZjdiNjY7XG5cbiAgICBpZiAodGhpcy5jYXJyeWluZykge1xuICAgICAgY29uc3QgbWF0Y2ggPSB0aGlzLmhlbHBlckNlbGxzLmZpbmQoKGMpID0+IGMuc2hhcGUgPT09IHRoaXMuY2FycnlpbmcpO1xuICAgICAgdGFyZ2V0WCA9IG1hdGNoID8gbWF0Y2guYmFzZVggOiBMWU1QSF9IVUIueDtcbiAgICAgIHRhcmdldFkgPSBtYXRjaCA/IG1hdGNoLmJhc2VZIDogTFlNUEhfSFVCLnk7XG4gICAgICBhcnJvd0NvbG9yID0gQU5USUdFTl9ERUZTW3RoaXMuY2FycnlpbmddLmNvbG9yTnVtO1xuICAgIH1cblxuICAgIGNvbnN0IGR4ID0gdGFyZ2V0WCAtIHRoaXMucGxheWVyWDtcbiAgICBjb25zdCBkeSA9IHRhcmdldFkgLSB0aGlzLnBsYXllclk7XG4gICAgY29uc3QgZGlzdCA9IE1hdGguaHlwb3QoZHgsIGR5KTtcbiAgICBpZiAoZGlzdCA8IDIyMCkgcmV0dXJuO1xuXG4gICAgY29uc3QgYW5nID0gTWF0aC5hdGFuMihkeSwgZHgpO1xuICAgIGNvbnN0IG9yYml0UiA9IE1hdGgubWluKHcsIGgpICogMC4yNDtcbiAgICBjb25zdCBheCA9IHcgKiAwLjUgKyBNYXRoLmNvcyhhbmcpICogb3JiaXRSO1xuICAgIGNvbnN0IGF5ID0gaCAqIDAuNSArIE1hdGguc2luKGFuZykgKiBvcmJpdFI7XG5cbiAgICBjb25zdCB0aXBYID0gYXggKyBNYXRoLmNvcyhhbmcpICogMTQ7XG4gICAgY29uc3QgdGlwWSA9IGF5ICsgTWF0aC5zaW4oYW5nKSAqIDE0O1xuICAgIGNvbnN0IGxlZnRYID0gYXggKyBNYXRoLmNvcyhhbmcgKyAyLjQpICogMTE7XG4gICAgY29uc3QgbGVmdFkgPSBheSArIE1hdGguc2luKGFuZyArIDIuNCkgKiAxMTtcbiAgICBjb25zdCByaWdodFggPSBheCArIE1hdGguY29zKGFuZyAtIDIuNCkgKiAxMTtcbiAgICBjb25zdCByaWdodFkgPSBheSArIE1hdGguc2luKGFuZyAtIDIuNCkgKiAxMTtcblxuICAgIGFnLmZpbGxTdHlsZShhcnJvd0NvbG9yLCAwLjkyKTtcbiAgICBhZy5saW5lU3R5bGUoMiwgMHhmZmZmZmYsIDAuOSk7XG4gICAgYWcuYmVnaW5QYXRoKCk7XG4gICAgYWcubW92ZVRvKHRpcFgsIHRpcFkpO1xuICAgIGFnLmxpbmVUbyhsZWZ0WCwgbGVmdFkpO1xuICAgIGFnLmxpbmVUbyhyaWdodFgsIHJpZ2h0WSk7XG4gICAgYWcuY2xvc2VQYXRoKCk7XG4gICAgYWcuZmlsbFBhdGgoKTtcbiAgICBhZy5zdHJva2VQYXRoKCk7XG4gIH1cbn1cbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgUGxhdGZvcm0gc3RvcmFnZSwgYXV0by1zYXZlLCBhbmQgdG91Y2gtZ2FtZXBhZCBoZWxwZXJzIGZvclxuICogUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogV3JhcHMgYHdpbmRvdy5waWxsb3dmb3J0Py5zdG9yYWdlYCAod2l0aCBhIHNhZmUgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2sgZm9yXG4gKiBsb2NhbCBwbGF5dGVzdHMgYW5kIHN0YW5kYWxvbmUgcHJldmlld3MpIGFuZCBgd2luZG93LnBpbGxvd2ZvcnQ/LmdhbWVwYWRgXG4gKiBzbyBnYW1lcyBkbyBub3QgbmVlZCB0byByZS1pbXBsZW1lbnQgcGVyc2lzdGVuY2UgcGx1bWJpbmcgb3IgcmVhZCBTREsgYC5kLnRzYFxuICogZmlsZXMgb24gZXZlcnkgYnVpbGQuXG4gKi9cblxuLyoqIEEgdG91Y2gtZ2FtZXBhZCBidXR0b24gc3BlYyBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IHR5cGUgR2FtZXBhZEJ1dHRvbiA9IHRydWUgfCBzdHJpbmcgfCB7bGFiZWw6IHN0cmluZzsga2V5OiBzdHJpbmd9O1xuXG4vKiogVG91Y2gtZ2FtZXBhZCBjb250cm9sIGxheW91dCBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBHYW1lcGFkQ29udHJvbHMge1xuICBkcGFkPzogdHJ1ZSB8ICdhcnJvd3MnIHwgJ3dhc2QnO1xuICBhPzogR2FtZXBhZEJ1dHRvbjtcbiAgYj86IEdhbWVwYWRCdXR0b247XG4gIHg/OiBHYW1lcGFkQnV0dG9uO1xuICB5PzogR2FtZXBhZEJ1dHRvbjtcbiAgbG9vaz86IChkeDogbnVtYmVyLCBkeTogbnVtYmVyKSA9PiB2b2lkO1xuICB6b29tPzogdHJ1ZTtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHJlZ2lzdGVyQXV0b1NhdmUoKSwgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvc3RvcmFnZS5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXV0b1NhdmVPcHRpb25zIHtcbiAgLyoqIFBlcmlvZGljIHNhdmUgaW50ZXJ2YWwgaW4gbXMgKGRlZmF1bHQgMTAwMDAsIG1pbiAxMDAwOyAwIGRpc2FibGVzKS4gKi9cbiAgaW50ZXJ2YWxNcz86IG51bWJlcjtcbiAgLyoqIFdoZW4gc2V0LCBwZXJzaXN0cyB0aGUgY2FsbGJhY2sncyByZXR1cm4gdmFsdWUgdW5kZXIgdGhpcyBzaW5nbGUga2V5LiAqL1xuICBrZXk/OiBzdHJpbmc7XG59XG5cbi8qKiBDYWxsYmFjayBwYXNzZWQgdG8gcmVnaXN0ZXJBdXRvU2F2ZSgpLiAqL1xuZXhwb3J0IHR5cGUgQXV0b1NhdmVDYWxsYmFjayA9IChcbiAgcmVhc29uOiBzdHJpbmcsXG4pID0+XG4gIHwgUmVjb3JkPHN0cmluZywgdW5rbm93bj5cbiAgfCB1bmtub3duXG4gIHwgdm9pZFxuICB8IFByb21pc2U8UmVjb3JkPHN0cmluZywgdW5rbm93bj4gfCB1bmtub3duIHwgdm9pZD47XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0U3RvcmFnZSB7XG4gIGdldDxUID0gdW5rbm93bj4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZT86IFQpOiBQcm9taXNlPFQgfCBudWxsPjtcbiAgc2V0PFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD47XG4gIGRlbGV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD47XG4gIG9uQXV0b1NhdmUoY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssIG9wdGlvbnM/OiBBdXRvU2F2ZU9wdGlvbnMpOiAoKSA9PiB2b2lkO1xufVxuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydEdsb2JhbCB7XG4gIHN0b3JhZ2U/OiBQaWxsb3dmb3J0U3RvcmFnZTtcbiAgZ2FtZXBhZD86IHtcbiAgICBzZXRDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQ7XG4gIH07XG59XG5cbi8qKlxuICogTWF4IHRpbWUgKG1zKSB0byB3YWl0IGZvciB0aGUgcGFyZW50LWZyYW1lIHN0b3JhZ2UgYnJpZGdlIGJlZm9yZSBmYWxsaW5nIGJhY2tcbiAqIHRvIGBsb2NhbFN0b3JhZ2VgLiBQcmV2ZW50cyAxNXMgZnJlZXplcyB3aGVuIGEgZ2FtZSBpcyBlbWJlZGRlZCBpbiBhbiBpZnJhbWVcbiAqIHdpdGhvdXQgUGlsbG93Zm9ydCdzIHN0b3JhZ2UgaG9zdCAoZS5nLiBaaXBsaW5lIFN4UyBvciBDcm93ZFBpeCkuXG4gKi9cbmNvbnN0IEhPU1RfU1RPUkFHRV9USU1FT1VUX01TID0gMjAwMDtcblxuLyoqIFN0b3JhZ2UgaW5zdGFuY2VzIHRoYXQgdGltZWQgb3V0IHdpdGggbm8gaG9zdCByZXNwb25kZXIgKGNpcmN1aXQgYnJlYWtlcikuICovXG5jb25zdCB0aW1lZE91dFN0b3JhZ2VzID0gbmV3IFdlYWtTZXQ8UGlsbG93Zm9ydFN0b3JhZ2U+KCk7XG5cbmZ1bmN0aW9uIGdldFBpbGxvd2ZvcnQoKTogUGlsbG93Zm9ydEdsb2JhbCB8IHVuZGVmaW5lZCB7XG4gIHJldHVybiAoZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9KS5waWxsb3dmb3J0O1xufVxuXG5mdW5jdGlvbiBjYWxsSG9zdFN0b3JhZ2U8VD4oXG4gIHN0b3JhZ2U6IFBpbGxvd2ZvcnRTdG9yYWdlLFxuICBmbjogKCkgPT4gUHJvbWlzZTxUPixcbik6IFByb21pc2U8VD4ge1xuICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gUHJvbWlzZS5yZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICB9XG4gIHJldHVybiBuZXcgUHJvbWlzZTxUPigocmVzb2x2ZSwgcmVqZWN0KSA9PiB7XG4gICAgbGV0IHNldHRsZWQgPSBmYWxzZTtcbiAgICBjb25zdCB0aW1lciA9IHNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgaWYgKHNldHRsZWQpIHJldHVybjtcbiAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgdGltZWRPdXRTdG9yYWdlcy5hZGQoc3RvcmFnZSk7XG4gICAgICBjb25zb2xlLndhcm4oXG4gICAgICAgICdbd2ViLWtpdF0gaG9zdCBzdG9yYWdlIHRpbWVkIG91dDsgZmFsbGluZyBiYWNrIHRvIGxvY2FsU3RvcmFnZSBmb3IgdGhpcyBzZXNzaW9uLicsXG4gICAgICApO1xuICAgICAgcmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgICB9LCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyk7XG5cbiAgICBQcm9taXNlLnJlc29sdmUoKVxuICAgICAgLnRoZW4oZm4pXG4gICAgICAudGhlbihcbiAgICAgICAgKHZhbHVlKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVzb2x2ZSh2YWx1ZSk7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgICAoZXJyKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVqZWN0KGVycik7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgKTtcbiAgfSk7XG59XG5cbmZ1bmN0aW9uIHJlYWRMb2NhbFN0b3JhZ2U8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFQge1xuICB0cnkge1xuICAgIGNvbnN0IHJhdyA9IGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5nZXRJdGVtKGtleSk7XG4gICAgaWYgKHJhdyA9PT0gbnVsbCB8fCByYXcgPT09IHVuZGVmaW5lZCkgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgICByZXR1cm4gSlNPTi5wYXJzZShyYXcpIGFzIFQ7XG4gIH0gY2F0Y2gge1xuICAgIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gIH1cbn1cblxuZnVuY3Rpb24gd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5OiBzdHJpbmcsIHZhbHVlOiB1bmtub3duKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgaWYgKHZhbHVlID09PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGNvbnN0IHNlcmlhbGl6ZWQgPSBKU09OLnN0cmluZ2lmeSh2YWx1ZSk7XG4gICAgaWYgKHNlcmlhbGl6ZWQgIT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnNldEl0ZW0oa2V5LCBzZXJpYWxpemVkKTtcbiAgICB9XG4gIH0gY2F0Y2gge1xuICAgIC8vIE9wYXF1ZSBibG9iOiBpZnJhbWVzIGFuZCBxdW90YSBlcnJvcnMgdGhyb3c7IGlnbm9yZSBzYWZlbHkuXG4gIH1cbn1cblxuLyoqXG4gKiBSZWFkcyBwZXJzaXN0ZWQgSlNPTiBmb3IgYGtleWAsIGZhbGxpbmcgYmFjayB0byBgbG9jYWxTdG9yYWdlYCBhbmQgdGhlblxuICogYGRlZmF1bHRWYWx1ZWAgd2hlbiBtaXNzaW5nIG9yIHVucmVhZGFibGUuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBsb2FkU3RhdGU8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZ2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IHZhbHVlID0gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+XG4gICAgICAgIHN0b3JhZ2UuZ2V0PFQ+KGtleSwgZGVmYXVsdFZhbHVlKSxcbiAgICAgICk7XG4gICAgICByZXR1cm4gdmFsdWUgPT09IG51bGwgfHwgdmFsdWUgPT09IHVuZGVmaW5lZCA/IGRlZmF1bHRWYWx1ZSA6IHZhbHVlO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgcmV0dXJuIHJlYWRMb2NhbFN0b3JhZ2Uoa2V5LCBkZWZhdWx0VmFsdWUpO1xufVxuXG4vKipcbiAqIFBlcnNpc3RzIEpTT04tc2VyaWFsaXphYmxlIGB2YWx1ZWAgdW5kZXIgYGtleWAgdmlhIHBsYXRmb3JtIHN0b3JhZ2UsIGZhbGxpbmdcbiAqIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAuIE5ldmVyIHRocm93cyBvbiBzdG9yYWdlIHVuYXZhaWxhYmlsaXR5LlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gc2F2ZVN0YXRlPFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uc2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIHJldHVybiBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5zZXQoa2V5LCB2YWx1ZSkpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5LCB2YWx1ZSk7XG4gIHJldHVybiB2YWx1ZTtcbn1cblxuLyoqIERlbGV0ZXMgYGtleWAgZnJvbSBwbGF0Zm9ybSBzdG9yYWdlIChvciBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjaykuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gZGVsZXRlU3RhdGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmRlbGV0ZSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5kZWxldGUoa2V5KSk7XG4gICAgICByZXR1cm47XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB0cnkge1xuICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpbiBvcGFxdWUgaWZyYW1lcy5cbiAgfVxufVxuXG5mdW5jdGlvbiBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiB2b2lkIHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIHdyaXRlTG9jYWxTdG9yYWdlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBmb3IgKGNvbnN0IFtrLCB2XSBvZiBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KSkge1xuICAgICAgaWYgKHYgIT09IHVuZGVmaW5lZCkgd3JpdGVMb2NhbFN0b3JhZ2Uoaywgdik7XG4gICAgfVxuICB9XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogUHJvbWlzZTx2b2lkPiB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICBhd2FpdCBzYXZlU3RhdGUob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPilcbiAgICAgICAgLmZpbHRlcigoWywgdl0pID0+IHYgIT09IHVuZGVmaW5lZClcbiAgICAgICAgLm1hcCgoW2ssIHZdKSA9PiBzYXZlU3RhdGUoaywgdikpLFxuICAgICk7XG4gIH1cbn1cblxuLyoqXG4gKiBSZWdpc3RlcnMgYW4gYXV0by1zYXZlIGNhbGxiYWNrIHVzaW5nIGBwaWxsb3dmb3J0LnN0b3JhZ2Uub25BdXRvU2F2ZWAgd2hlblxuICogYXZhaWxhYmxlLCBvciBmYWxscyBiYWNrIHRvIGB2aXNpYmlsaXR5Y2hhbmdlYCwgYHBhZ2VoaWRlYCwgYW5kIGEgcGVyaW9kaWNcbiAqIHRpbWVyIHdyaXRpbmcgdGhyb3VnaCBgc2F2ZVN0YXRlYC4gUmV0dXJucyBgdW5zdWJzY3JpYmUoKWAuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiByZWdpc3RlckF1dG9TYXZlKFxuICBjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjayxcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zID0ge30sXG4pOiAoKSA9PiB2b2lkIHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/Lm9uQXV0b1NhdmUgJiYgIXRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIHN0b3JhZ2Uub25BdXRvU2F2ZShhc3luYyAocmVhc29uKSA9PiB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgICAgIHJldHVybiB1bmRlZmluZWQ7XG4gICAgICB9XG4gICAgICAvLyBNaXJyb3IgdG8gbG9jYWxTdG9yYWdlIChjYXVnaHQgbm8tb3AgaW4gcmVhbCBQaWxsb3dmb3J0IGdhbWUgaWZyYW1lcylcbiAgICAgIC8vIHNvIGhvc3RsZXNzIGlmcmFtZXMgc3RpbGwgcGVyc2lzdCBpZiBubyBlYXJsaWVyIHJlYWQgdGltZWQgb3V0LCB3aGlsZVxuICAgICAgLy8gcmV0dXJuaW5nIGBkYXRhYCBwcmVzZXJ2ZXMgc3RvcmFnZS5qcydzIHNldEJhdGNoICsgZmx1c2hJbW1lZGlhdGUuXG4gICAgICBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKGRhdGEsIG9wdGlvbnMpO1xuICAgICAgcmV0dXJuIGRhdGE7XG4gICAgfSwgb3B0aW9ucyk7XG4gIH1cblxuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgY29uc3QgcnVuID0gYXN5bmMgKHJlYXNvbjogc3RyaW5nKSA9PiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgIH0gY2F0Y2ggKGVycm9yKSB7XG4gICAgICBjb25zb2xlLmVycm9yKCdbd2ViLWtpdF0gYXV0by1zYXZlOicsIGVycm9yKTtcbiAgICB9XG4gIH07XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IGxpc3RlbmVyT3B0cyA9IHtzaWduYWw6IGFib3J0LnNpZ25hbH07XG4gIGNvbnN0IGRvYyA9IChnbG9iYWxUaGlzIGFzIHtkb2N1bWVudD86IERvY3VtZW50fSkuZG9jdW1lbnQ7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGRvYz8uYWRkRXZlbnRMaXN0ZW5lcihcbiAgICAndmlzaWJpbGl0eWNoYW5nZScsXG4gICAgKCkgPT4ge1xuICAgICAgaWYgKGRvYz8udmlzaWJpbGl0eVN0YXRlID09PSAnaGlkZGVuJykgdm9pZCBydW4oJ3Zpc2liaWxpdHljaGFuZ2UnKTtcbiAgICB9LFxuICAgIGxpc3RlbmVyT3B0cyxcbiAgKTtcbiAgd2luPy5hZGRFdmVudExpc3RlbmVyKCdwYWdlaGlkZScsICgpID0+IHZvaWQgcnVuKCdwYWdlaGlkZScpLCBsaXN0ZW5lck9wdHMpO1xuXG4gIGNvbnN0IHJhd0ludGVydmFsID0gb3B0aW9ucy5pbnRlcnZhbE1zID8/IDEwMDAwO1xuICBsZXQgdGltZXI6IFJldHVyblR5cGU8dHlwZW9mIHNldEludGVydmFsPiB8IG51bGwgPSBudWxsO1xuICBpZiAoTnVtYmVyLmlzRmluaXRlKHJhd0ludGVydmFsKSAmJiByYXdJbnRlcnZhbCA+IDApIHtcbiAgICBjb25zdCBjbGFtcGVkTXMgPSBNYXRoLm1heCgxMDAwLCByYXdJbnRlcnZhbCk7XG4gICAgdGltZXIgPSBzZXRJbnRlcnZhbCgoKSA9PiB2b2lkIHJ1bignaW50ZXJ2YWwnKSwgY2xhbXBlZE1zKTtcbiAgfVxuXG4gIHJldHVybiAoKSA9PiB7XG4gICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgIGFib3J0LmFib3J0KCk7XG4gICAgaWYgKHRpbWVyICE9PSBudWxsKSBjbGVhckludGVydmFsKHRpbWVyKTtcbiAgfTtcbn1cblxuLyoqXG4gKiBTaG93cyBvciB1cGRhdGVzIHRvdWNoIGNvbnRyb2xzIG9uIHBob25lcywgb3IgaGlkZXMgdGhlbSB3aGVuIGBudWxsYC5cbiAqIFNhZmUgbm8tb3Agd2hlbiB0aGUgdG91Y2gtZ2FtZXBhZCBzY3JpcHQgaXMgbm90IGxvYWRlZC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHNldFRvdWNoQ29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICAoXG4gICAgICBnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH1cbiAgICApLnBpbGxvd2ZvcnQ/LmdhbWVwYWQ/LnNldENvbnRyb2xzKGNvbnRyb2xzKTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGlmIHRvdWNoLWdhbWVwYWQgaG9zdCBzY3JpcHQgaXMgdW5hdmFpbGFibGUuXG4gIH1cbn1cbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgRW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBwbHVtYmluZyBmb3IgUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogSGFuZGxlcyBmaXJzdC1nZXN0dXJlIEF1ZGlvQ29udGV4dCB1bmxvY2ssIGlmcmFtZS1zYWZlIGBmZXRjaChzdHJpbmcpYCBhdWRpb1xuICogbG9hZGluZywgbG9vcGluZyBCR00gd2l0aCBjcm9zc2ZhZGUvc3RvcCwgcmF0ZS1saW1pdGVkIG9uZS1zaG90IFNGWCwgdm9sdW1lXG4gKiBidXNlcywgYW5kIG9wdGlvbmFsIG11dGUgcGVyc2lzdGVuY2UuIENvbnRhaW5zIG5vIHByZXNldCBzb3VuZHM7IGV4cG9zZXNcbiAqIGBjb250ZXh0YCBhbmQgYHNmeEdhaW5gL2BiZ21HYWluYCBzbyBnYW1lcyB3aXRoIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzIGNhblxuICogY29ubmVjdCBpbnRvIHRoZSBzYW1lIHVubG9ja2VkLCBtdXRlLWF3YXJlIGJ1cy5cbiAqL1xuXG5pbXBvcnQge2xvYWRTdGF0ZSwgc2F2ZVN0YXRlfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcblxuLyoqIE9wdGlvbnMgZm9yIGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvT3B0aW9ucyB7XG4gIC8qKiBJbml0aWFsIEJHTSBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC41LiAqL1xuICBiZ21Wb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIFNGWCBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC44LiAqL1xuICBzZnhWb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIG11dGUgc3RhdGUgKG92ZXJyaWRkZW4gaWYgYG11dGVTdG9yYWdlS2V5YCBoYXMgYSBzYXZlZCB2YWx1ZSkuICovXG4gIG11dGVkPzogYm9vbGVhbjtcbiAgLyoqIFdoZW4gc2V0LCBsb2FkcyBhbmQgcGVyc2lzdHMgdGhlIG11dGUgYm9vbGVhbiB1bmRlciB0aGlzIHN0b3JhZ2Uga2V5LiAqL1xuICBtdXRlU3RvcmFnZUtleT86IHN0cmluZztcbiAgLyoqIERlZmF1bHQgbWluaW11bSBtcyBiZXR3ZWVuIGlkZW50aWNhbCBTRlggcGxheXMuIERlZmF1bHQgNDAuICovXG4gIGRlZmF1bHRTZnhNaW5HYXBNcz86IG51bWJlcjtcbiAgLyoqIFRlc3QgaG9vayBmb3Igc3VwcGx5aW5nIGEgZmFrZSBBdWRpb0NvbnRleHQuICovXG4gIGNyZWF0ZUNvbnRleHQ/OiAoKSA9PiBBdWRpb0NvbnRleHQ7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHRoZSBtb25vdG9uaWMgY2xvY2sgKG1zKS4gRGVmYXVsdHMgdG8gYHBlcmZvcm1hbmNlLm5vd2AuICovXG4gIG5vdz86ICgpID0+IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlCZ20oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQmdtUGxheU9wdGlvbnMge1xuICBsb29wPzogYm9vbGVhbjtcbiAgLyoqIFBlci10cmFjayBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIE9wdGlvbmFsIGZhZGUtaW4vb3V0IGR1cmF0aW9uIGluIG1zLiBEZWZhdWx0IDAuICovXG4gIGZhZGVNcz86IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlTZngoKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgU2Z4UGxheU9wdGlvbnMge1xuICAvKiogUGVyLXBsYXkgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBCYXNlIHBsYXliYWNrIHJhdGUuIERlZmF1bHQgMS4gKi9cbiAgcmF0ZT86IG51bWJlcjtcbiAgLyoqIFJhbmRvbSBcdTAwQjEgcGxheWJhY2sgcmF0ZSBzcHJlYWQgKGUuZy4gMC4wOCBcdTIxOTIgW3JhdGUtMC4wOCwgcmF0ZSswLjA4XSkuICovXG4gIGppdHRlcj86IG51bWJlcjtcbiAgLyoqIE1pbmltdW0gbXMgYmV0d2VlbiBwbGF5cyBvZiB0aGUgc2FtZSBrZXkuIERlZmF1bHRzIHRvIGBkZWZhdWx0U2Z4TWluR2FwTXNgLiAqL1xuICBtaW5HYXBNcz86IG51bWJlcjtcbn1cblxuLyoqIEhhbmRsZSByZXR1cm5lZCBieSBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb01hbmFnZXIge1xuICAvKiogVW5sb2NrZWQgQXVkaW9Db250ZXh0IChudWxsIGJlZm9yZSBmaXJzdCB1bmxvY2sgb3Igd2hlbiB1bnN1cHBvcnRlZCkuICovXG4gIHJlYWRvbmx5IGNvbnRleHQ6IEF1ZGlvQ29udGV4dCB8IG51bGw7XG4gIC8qKiBCR00gZ2FpbiBidXMgZm9yIGN1c3RvbSByb3V0aW5nLiAqL1xuICByZWFkb25seSBiZ21HYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBTRlggZ2FpbiBidXMgZm9yIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzLiAqL1xuICByZWFkb25seSBzZnhHYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBMYXppbHkgY3JlYXRlcyBhbmQgcmVzdW1lcyB0aGUgQXVkaW9Db250ZXh0OyBzYWZlIHRvIGNhbGwgcmVwZWF0ZWRseS4gKi9cbiAgdW5sb2NrKCk6IFByb21pc2U8dm9pZD47XG4gIC8qKiBQcmVsb2FkcyBuYW1lZCBhdWRpbyBVUkxzIGluIHBhcmFsbGVsOyBuZXZlciByZWplY3RzIG9uIG1pc3NpbmcgZmlsZXMuICovXG4gIGxvYWQoXG4gICAgdHJhY2tzOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmcgfCBVUkw+LFxuICApOiBQcm9taXNlPHtsb2FkZWQ6IHN0cmluZ1tdOyBmYWlsZWQ6IHN0cmluZ1tdfT47XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGxvb3BpbmcgQkdNLiAqL1xuICBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBCZ21QbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhY3RpdmUgQkdNICh3aXRoIG9wdGlvbmFsIGZhZGUtb3V0IGluIG1zKS4gKi9cbiAgc3RvcEJnbShmYWRlTXM/OiBudW1iZXIpOiB2b2lkO1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBhIG9uZS1zaG90IFNGWC4gKi9cbiAgcGxheVNmeChrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogU2Z4UGxheU9wdGlvbnMpOiB2b2lkO1xuICBzZXRNdXRlZChtdXRlZDogYm9vbGVhbik6IHZvaWQ7XG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbjtcbiAgaXNNdXRlZCgpOiBib29sZWFuO1xuICBzZXRCZ21Wb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICBzZXRTZnhWb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICAvKiogU3RvcHMgYXVkaW8sIHJlbW92ZXMgZ2VzdHVyZSBsaXN0ZW5lcnMsIGFuZCBjbG9zZXMgdGhlIEF1ZGlvQ29udGV4dC4gKi9cbiAgZGlzcG9zZSgpOiB2b2lkO1xufVxuXG5mdW5jdGlvbiBjbGFtcDAxKHY6IG51bWJlcik6IG51bWJlciB7XG4gIHJldHVybiBOdW1iZXIuaXNGaW5pdGUodikgPyBNYXRoLm1pbigxLCBNYXRoLm1heCgwLCB2KSkgOiAwO1xufVxuXG5hc3luYyBmdW5jdGlvbiByZWFkU2F2ZWRNdXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTxib29sZWFuIHwgbnVsbD4ge1xuICBjb25zdCB2YWwgPSBhd2FpdCBsb2FkU3RhdGU8Ym9vbGVhbiB8IG51bGw+KGtleSwgbnVsbCk7XG4gIHJldHVybiB0eXBlb2YgdmFsID09PSAnYm9vbGVhbicgPyB2YWwgOiBudWxsO1xufVxuXG5mdW5jdGlvbiB3cml0ZVNhdmVkTXV0ZShrZXk6IHN0cmluZywgbXV0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgdm9pZCBzYXZlU3RhdGUoa2V5LCBtdXRlZCk7XG59XG5cbi8qKiBDcmVhdGVzIGFuIGVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gbWFuYWdlciB3aXRoIGF1dG9tYXRpYyBnZXN0dXJlIHVubG9jay4gKi9cbmV4cG9ydCBmdW5jdGlvbiBjcmVhdGVBdWRpbyhvcHRpb25zOiBBdWRpb09wdGlvbnMgPSB7fSk6IEF1ZGlvTWFuYWdlciB7XG4gIGxldCBiZ21Wb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuYmdtVm9sdW1lID8/IDAuNSk7XG4gIGxldCBzZnhWb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuc2Z4Vm9sdW1lID8/IDAuOCk7XG4gIGxldCBtdXRlZCA9IEJvb2xlYW4ob3B0aW9ucy5tdXRlZCA/PyBmYWxzZSk7XG4gIGNvbnN0IG11dGVTdG9yYWdlS2V5ID0gb3B0aW9ucy5tdXRlU3RvcmFnZUtleTtcbiAgY29uc3QgZGVmYXVsdFNmeE1pbkdhcE1zID0gTWF0aC5tYXgoMCwgb3B0aW9ucy5kZWZhdWx0U2Z4TWluR2FwTXMgPz8gNDApO1xuICBjb25zdCBub3cgPSBvcHRpb25zLm5vdyA/PyAoKCkgPT4gcGVyZm9ybWFuY2Uubm93KCkpO1xuXG4gIGxldCBjdHg6IEF1ZGlvQ29udGV4dCB8IG51bGwgPSBudWxsO1xuICBsZXQgbWFzdGVyR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBzZnhHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgbGV0IG11dGVFeHBsaWNpdGx5U2V0ID0gZmFsc2U7XG5cbiAgY29uc3QgcmF3Qnl0ZXMgPSBuZXcgTWFwPHN0cmluZywgQXJyYXlCdWZmZXI+KCk7XG4gIGNvbnN0IGRlY29kZWQgPSBuZXcgTWFwPHN0cmluZywgQXVkaW9CdWZmZXI+KCk7XG4gIGNvbnN0IHBlbmRpbmdMb2FkcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPHZvaWQ+PigpO1xuICBjb25zdCByZWdpc3RlcmVkS2V5cyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICBjb25zdCBwZW5kaW5nRGVjb2RlcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4+KCk7XG4gIGNvbnN0IGxhc3RTZnhBdCA9IG5ldyBNYXA8c3RyaW5nLCBudW1iZXI+KCk7XG5cbiAgbGV0IGN1cnJlbnRCZ206IHtcbiAgICBrZXk6IHN0cmluZztcbiAgICBzb3VyY2U6IEF1ZGlvQnVmZmVyU291cmNlTm9kZTtcbiAgICBnYWluOiBHYWluTm9kZTtcbiAgfSB8IG51bGwgPSBudWxsO1xuICBsZXQgcGVuZGluZ0JnbToge2tleTogc3RyaW5nOyBvcHRzOiBCZ21QbGF5T3B0aW9uc30gfCBudWxsID0gbnVsbDtcbiAgbGV0IGxvYWRpbmdCZ21LZXk6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2VuZXJhdGlvbiA9IDA7XG5cbiAgaWYgKG11dGVTdG9yYWdlS2V5KSB7XG4gICAgdm9pZCByZWFkU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5KS50aGVuKChzYXZlZCkgPT4ge1xuICAgICAgaWYgKCFkaXNwb3NlZCAmJiAhbXV0ZUV4cGxpY2l0bHlTZXQgJiYgc2F2ZWQgIT09IG51bGwpIHtcbiAgICAgICAgbXV0ZWQgPSBzYXZlZDtcbiAgICAgICAgc3luY0dhaW5zKCk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBzeW5jR2FpbnMoKTogdm9pZCB7XG4gICAgaWYgKG1hc3RlckdhaW4pIG1hc3RlckdhaW4uZ2Fpbi52YWx1ZSA9IG11dGVkID8gMCA6IDE7XG4gICAgaWYgKGJnbUdhaW4pIGJnbUdhaW4uZ2Fpbi52YWx1ZSA9IGJnbVZvbHVtZTtcbiAgICBpZiAoc2Z4R2Fpbikgc2Z4R2Fpbi5nYWluLnZhbHVlID0gc2Z4Vm9sdW1lO1xuICB9XG5cbiAgZnVuY3Rpb24gZW5zdXJlQ29udGV4dCgpOiBBdWRpb0NvbnRleHQgfCBudWxsIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGlmIChjdHgpIHJldHVybiBjdHg7XG4gICAgY29uc3QgY3RvciA9XG4gICAgICBvcHRpb25zLmNyZWF0ZUNvbnRleHQgPz9cbiAgICAgICgoKSA9PiB7XG4gICAgICAgIGNvbnN0IEF1ZGlvQ3R4ID1cbiAgICAgICAgICBnbG9iYWxUaGlzLkF1ZGlvQ29udGV4dCA/P1xuICAgICAgICAgIChnbG9iYWxUaGlzIGFzIHt3ZWJraXRBdWRpb0NvbnRleHQ/OiB0eXBlb2YgQXVkaW9Db250ZXh0fSlcbiAgICAgICAgICAgIC53ZWJraXRBdWRpb0NvbnRleHQ7XG4gICAgICAgIGlmICghQXVkaW9DdHgpIHRocm93IG5ldyBFcnJvcignQXVkaW9Db250ZXh0IHVuYXZhaWxhYmxlJyk7XG4gICAgICAgIHJldHVybiBuZXcgQXVkaW9DdHgoKTtcbiAgICAgIH0pO1xuICAgIHRyeSB7XG4gICAgICBjdHggPSBjdG9yKCk7XG4gICAgICBtYXN0ZXJHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgc2Z4R2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBzZnhHYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBtYXN0ZXJHYWluLmNvbm5lY3QoY3R4LmRlc3RpbmF0aW9uKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9IGNhdGNoIHtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiBmZXRjaEJ5dGVzKHVybDogc3RyaW5nIHwgVVJMKTogUHJvbWlzZTxBcnJheUJ1ZmZlciB8IG51bGw+IHtcbiAgICB0cnkge1xuICAgICAgLy8gUGxhaW4gc3RyaW5nIGZldGNoKCkgd29ya3MgaW5zaWRlIHRoZSBibG9iOiBwcmV2aWV3IGlmcmFtZSBicmlkZ2UuXG4gICAgICBjb25zdCByZXMgPSBhd2FpdCBmZXRjaChTdHJpbmcodXJsKSk7XG4gICAgICBpZiAoIXJlcy5vaykgcmV0dXJuIG51bGw7XG4gICAgICByZXR1cm4gYXdhaXQgcmVzLmFycmF5QnVmZmVyKCk7XG4gICAgfSBjYXRjaCB7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiByZXNvbHZlQnVmZmVyKGtleU9yVXJsOiBzdHJpbmcpOiBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgY29uc3QgY2FjaGVkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChjYWNoZWQpIHJldHVybiBjYWNoZWQ7XG4gICAgY29uc3QgaW5mbGlnaHQgPSBwZW5kaW5nRGVjb2Rlcy5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChpbmZsaWdodCkgcmV0dXJuIGluZmxpZ2h0O1xuXG4gICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICB0cnkge1xuICAgICAgICBjb25zdCBwZW5kaW5nTG9hZCA9IHBlbmRpbmdMb2Fkcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAocGVuZGluZ0xvYWQpIHtcbiAgICAgICAgICBhd2FpdCBwZW5kaW5nTG9hZDtcbiAgICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGFmdGVyTG9hZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoYWZ0ZXJMb2FkKSByZXR1cm4gYWZ0ZXJMb2FkO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm4gbnVsbDtcbiAgICAgICAgbGV0IGJ5dGVzID0gcmF3Qnl0ZXMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKCFieXRlcykge1xuICAgICAgICAgIGlmIChyZWdpc3RlcmVkS2V5cy5oYXMoa2V5T3JVcmwpKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBmZXRjaGVkID0gYXdhaXQgZmV0Y2hCeXRlcyhrZXlPclVybCk7XG4gICAgICAgICAgaWYgKCFmZXRjaGVkIHx8IGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBieXRlcyA9IGZldGNoZWQ7XG4gICAgICAgIH1cbiAgICAgICAgLy8gU2xpY2Ugc28gZGVjb2RlQXVkaW9EYXRhIGRldGFjaGluZyB0aGUgYnVmZmVyIGRvZXMgbm90IGNvcnJ1cHQgY2FjaGUuXG4gICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGF1ZGlvQ3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIGRlY29kZWQuc2V0KGtleU9yVXJsLCBidWYpO1xuICAgICAgICByZXR1cm4gYnVmO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIHJldHVybiBudWxsO1xuICAgICAgfSBmaW5hbGx5IHtcbiAgICAgICAgcGVuZGluZ0RlY29kZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgIH1cbiAgICB9KSgpO1xuICAgIHBlbmRpbmdEZWNvZGVzLnNldChrZXlPclVybCwgdGFzayk7XG4gICAgcmV0dXJuIHRhc2s7XG4gIH1cblxuICBmdW5jdGlvbiBzdG9wQmdtKGZhZGVNcyA9IDApOiB2b2lkIHtcbiAgICBiZ21HZW5lcmF0aW9uKys7XG4gICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgaWYgKCFjdXJyZW50QmdtKSByZXR1cm47XG4gICAgY29uc3QgYWN0aXZlID0gY3VycmVudEJnbTtcbiAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICB0cnkge1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgY3R4ICYmIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5jYW5jZWxTY2hlZHVsZWRWYWx1ZXM/Lih0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKGFjdGl2ZS5nYWluLmdhaW4udmFsdWUsIHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCgpO1xuICAgICAgfVxuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gU291cmNlIG1heSBhbHJlYWR5IGhhdmUgZW5kZWQuXG4gICAgfVxuICB9XG5cbiAgZnVuY3Rpb24gc3RhcnRCZ21Ob3coa2V5OiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zLCBnZW46IG51bWJlcik6IHZvaWQge1xuICAgIGxvYWRpbmdCZ21LZXkgPSBrZXk7XG4gICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleSkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICBpZiAoZ2VuID09PSBiZ21HZW5lcmF0aW9uICYmIGxvYWRpbmdCZ21LZXkgPT09IGtleSkge1xuICAgICAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICAgIH1cbiAgICAgIGlmIChkaXNwb3NlZCB8fCBnZW4gIT09IGJnbUdlbmVyYXRpb24gfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFiZ21HYWluKSB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmIChjdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICAgIHBlbmRpbmdCZ20gPSB7a2V5LCBvcHRzfTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBjb25zdCB0YXJnZXRWb2wgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgIHNvdXJjZS5sb29wID0gb3B0cy5sb29wID8/IHRydWU7XG4gICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChiZ21HYWluKTtcbiAgICAgIGNvbnN0IGZhZGVNcyA9IE1hdGgubWF4KDAsIG9wdHMuZmFkZU1zID8/IDApO1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKDAsIHQpO1xuICAgICAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUodGFyZ2V0Vm9sLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSB0YXJnZXRWb2w7XG4gICAgICB9XG4gICAgICBzb3VyY2Uub25lbmRlZCA9ICgpID0+IHtcbiAgICAgICAgaWYgKGN1cnJlbnRCZ20/LnNvdXJjZSA9PT0gc291cmNlKSB7XG4gICAgICAgICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgICAgIH1cbiAgICAgIH07XG4gICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIGN1cnJlbnRCZ20gPSB7a2V5LCBzb3VyY2UsIGdhaW59O1xuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucyA9IHt9KTogdm9pZCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgaWYgKGN1cnJlbnRCZ20/LmtleSA9PT0ga2V5T3JVcmwgfHwgbG9hZGluZ0JnbUtleSA9PT0ga2V5T3JVcmwpIHJldHVybjtcbiAgICBzdG9wQmdtKG9wdHMuZmFkZU1zID8/IDApO1xuICAgIGNvbnN0IGdlbiA9ICsrYmdtR2VuZXJhdGlvbjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgcGVuZGluZ0JnbSA9IHtrZXk6IGtleU9yVXJsLCBvcHRzfTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgc3RhcnRCZ21Ob3coa2V5T3JVcmwsIG9wdHMsIGdlbik7XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiB1bmxvY2soKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuO1xuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGF3YWl0IGF1ZGlvQ3R4LnJlc3VtZSgpO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAncnVubmluZycpIHtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBpZiAocGVuZGluZ0JnbSAmJiAhZGlzcG9zZWQpIHtcbiAgICAgICAgY29uc3Qge2tleSwgb3B0c30gPSBwZW5kaW5nQmdtO1xuICAgICAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICAgICAgc3RhcnRCZ21Ob3coa2V5LCBvcHRzLCBiZ21HZW5lcmF0aW9uKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgaWYgKHdpbj8uYWRkRXZlbnRMaXN0ZW5lcikge1xuICAgIGNvbnN0IG9uR2VzdHVyZSA9ICgpID0+IHtcbiAgICAgIHZvaWQgdW5sb2NrKCk7XG4gICAgfTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgfVxuXG4gIHJldHVybiB7XG4gICAgZ2V0IGNvbnRleHQoKSB7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0sXG4gICAgZ2V0IGJnbUdhaW4oKSB7XG4gICAgICByZXR1cm4gYmdtR2FpbjtcbiAgICB9LFxuICAgIGdldCBzZnhHYWluKCkge1xuICAgICAgcmV0dXJuIHNmeEdhaW47XG4gICAgfSxcbiAgICB1bmxvY2ssXG4gICAgYXN5bmMgbG9hZCh0cmFja3MpIHtcbiAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIHtsb2FkZWQ6IFtdLCBmYWlsZWQ6IE9iamVjdC5rZXlzKHRyYWNrcyl9O1xuICAgICAgY29uc3QgbG9hZGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgY29uc3QgZmFpbGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICAgIE9iamVjdC5lbnRyaWVzKHRyYWNrcykubWFwKChba2V5LCB1cmxdKSA9PiB7XG4gICAgICAgICAgcmVnaXN0ZXJlZEtleXMuYWRkKGtleSk7XG4gICAgICAgICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICAgICAgICBjb25zdCBieXRlcyA9IGF3YWl0IGZldGNoQnl0ZXModXJsKTtcbiAgICAgICAgICAgIGlmICghYnl0ZXMgfHwgZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgaWYgKGN0eCkge1xuICAgICAgICAgICAgICB0cnkge1xuICAgICAgICAgICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGN0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICAgICAgICAgIGlmIChkaXNwb3NlZCkge1xuICAgICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgZGVjb2RlZC5zZXQoa2V5LCBidWYpO1xuICAgICAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9IGNhdGNoIHtcbiAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICAgICAgcmF3Qnl0ZXMuc2V0KGtleSwgYnl0ZXMpO1xuICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICB9KSgpO1xuICAgICAgICAgIGNvbnN0IHRyYWNrZWQgPSB0YXNrLmZpbmFsbHkoKCkgPT4ge1xuICAgICAgICAgICAgaWYgKHBlbmRpbmdMb2Fkcy5nZXQoa2V5KSA9PT0gdHJhY2tlZCkge1xuICAgICAgICAgICAgICBwZW5kaW5nTG9hZHMuZGVsZXRlKGtleSk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfSk7XG4gICAgICAgICAgcGVuZGluZ0xvYWRzLnNldChrZXksIHRyYWNrZWQpO1xuICAgICAgICAgIHJldHVybiB0cmFja2VkO1xuICAgICAgICB9KSxcbiAgICAgICk7XG4gICAgICByZXR1cm4ge2xvYWRlZCwgZmFpbGVkfTtcbiAgICB9LFxuICAgIHBsYXlCZ20sXG4gICAgc3RvcEJnbSxcbiAgICBwbGF5U2Z4KGtleU9yVXJsLCBvcHRzID0ge30pIHtcbiAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCkgcmV0dXJuO1xuICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJyB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgY29uc3QgbWluR2FwID0gb3B0cy5taW5HYXBNcyA/PyBkZWZhdWx0U2Z4TWluR2FwTXM7XG4gICAgICBjb25zdCB0ID0gbm93KCk7XG4gICAgICBjb25zdCBwcmV2ID0gbGFzdFNmeEF0LmdldChrZXlPclVybCk7XG4gICAgICBpZiAobWluR2FwID4gMCAmJiBwcmV2ICE9PSB1bmRlZmluZWQgJiYgdCAtIHByZXYgPCBtaW5HYXApIHJldHVybjtcbiAgICAgIGxhc3RTZnhBdC5zZXQoa2V5T3JVcmwsIHQpO1xuXG4gICAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5T3JVcmwpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQgfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICAgIGNvbnN0IGJhc2VSYXRlID0gb3B0cy5yYXRlID8/IDE7XG4gICAgICAgIGNvbnN0IGppdHRlciA9IG9wdHMuaml0dGVyID8/IDA7XG4gICAgICAgIGlmIChzb3VyY2UucGxheWJhY2tSYXRlKSB7XG4gICAgICAgICAgc291cmNlLnBsYXliYWNrUmF0ZS52YWx1ZSA9XG4gICAgICAgICAgICBqaXR0ZXIgPiAwXG4gICAgICAgICAgICAgID8gTWF0aC5tYXgoMC4yNSwgYmFzZVJhdGUgKyAoTWF0aC5yYW5kb20oKSAqIDIgLSAxKSAqIGppdHRlcilcbiAgICAgICAgICAgICAgOiBiYXNlUmF0ZTtcbiAgICAgICAgfVxuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgICAgZ2Fpbi5jb25uZWN0KHNmeEdhaW4pO1xuICAgICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIH0pO1xuICAgIH0sXG4gICAgc2V0TXV0ZWQobmV4dCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSBCb29sZWFuKG5leHQpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgfSxcbiAgICB0b2dnbGVNdXRlKCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSAhbXV0ZWQ7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICAgIHJldHVybiBtdXRlZDtcbiAgICB9LFxuICAgIGlzTXV0ZWQ6ICgpID0+IG11dGVkLFxuICAgIHNldEJnbVZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIGJnbVZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgc2V0U2Z4Vm9sdW1lKHZvbHVtZSkge1xuICAgICAgc2Z4Vm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBkaXNwb3NlKCkge1xuICAgICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgICAgc3RvcEJnbSgpO1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGNvbnN0IHRvQ2xvc2UgPSBjdHg7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgbWFzdGVyR2FpbiA9IG51bGw7XG4gICAgICBiZ21HYWluID0gbnVsbDtcbiAgICAgIHNmeEdhaW4gPSBudWxsO1xuICAgICAgdm9pZCB0b0Nsb3NlPy5jbG9zZT8uKCkuY2F0Y2goKCkgPT4ge30pO1xuICAgIH0sXG4gIH07XG59XG4iLCAiaW1wb3J0IHsgY3JlYXRlQXVkaW8sIHR5cGUgQXVkaW9NYW5hZ2VyIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpbyc7XG5cbmV4cG9ydCB0eXBlIFNmeEtleSA9XG4gIHwgJ3BpY2t1cCdcbiAgfCAnZGFzaCdcbiAgfCAnc3VyZ2UnXG4gIHwgJ2RlY295X2hpdCdcbiAgfCAnZGVsaXZlcnknXG4gIHwgJ21pc21hdGNoJ1xuICB8ICdyZXNldCdcbiAgfCAndXBncmFkZSdcbiAgfCAnY2xpY2snXG4gIHwgJ2NsZWFyJztcblxuY29uc3QgQVVESU9fVFJBQ0tTOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmc+ID0ge1xuICBiZ206ICdhc3NldHMvYXVkaW8vYmdtX2x5bXBoX3J1c2gubXAzJyxcbiAgcGlja3VwOiAnYXNzZXRzL2F1ZGlvL3NmeF9waWNrdXAud2F2JyxcbiAgZGFzaDogJ2Fzc2V0cy9hdWRpby9zZnhfZGFzaC53YXYnLFxuICBzdXJnZTogJ2Fzc2V0cy9hdWRpby9zZnhfc3VyZ2Uud2F2JyxcbiAgZGVjb3lfaGl0OiAnYXNzZXRzL2F1ZGlvL3NmeF9kZWNveV9oaXQud2F2JyxcbiAgZGVsaXZlcnk6ICdhc3NldHMvYXVkaW8vc2Z4X2RlbGl2ZXJ5LndhdicsXG4gIG1pc21hdGNoOiAnYXNzZXRzL2F1ZGlvL3NmeF9taXNtYXRjaC53YXYnLFxuICByZXNldDogJ2Fzc2V0cy9hdWRpby9zZnhfcmVzZXQud2F2JyxcbiAgdXBncmFkZTogJ2Fzc2V0cy9hdWRpby9zZnhfdXBncmFkZS53YXYnLFxuICBjbGljazogJ2Fzc2V0cy9hdWRpby9zZnhfY2xpY2sud2F2JyxcbiAgY2xlYXI6ICdhc3NldHMvYXVkaW8vc2Z4X2NsZWFyLndhdicsXG59O1xuXG5leHBvcnQgY2xhc3MgR2FtZUF1ZGlvIHtcbiAgcHJpdmF0ZSBtZ3I6IEF1ZGlvTWFuYWdlcjtcbiAgcHJpdmF0ZSBsb2FkZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBsb2FkaW5nUHJvbWlzZTogUHJvbWlzZTx2b2lkPiB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGJnbVN0YXJ0ZWQgPSBmYWxzZTtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICB0aGlzLm1nciA9IGNyZWF0ZUF1ZGlvKHtcbiAgICAgIGJnbVZvbHVtZTogMC4zNixcbiAgICAgIHNmeFZvbHVtZTogMC42NSxcbiAgICAgIG11dGVTdG9yYWdlS2V5OiAnYW50aWdlbl9leHByZXNzX211dGVkJyxcbiAgICAgIGRlZmF1bHRTZnhNaW5HYXBNczogNDUsXG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgdW5sb2NrQW5kU3RhcnRCZ20oKTogdm9pZCB7XG4gICAgdGhpcy5tZ3IudW5sb2NrKCk7XG4gICAgaWYgKCF0aGlzLmxvYWRpbmdQcm9taXNlKSB7XG4gICAgICB0aGlzLmxvYWRpbmdQcm9taXNlID0gdGhpcy5tZ3IubG9hZChBVURJT19UUkFDS1MpLnRoZW4oKCkgPT4ge1xuICAgICAgICB0aGlzLmxvYWRlZCA9IHRydWU7XG4gICAgICAgIGlmICghdGhpcy5iZ21TdGFydGVkKSB7XG4gICAgICAgICAgdGhpcy5iZ21TdGFydGVkID0gdHJ1ZTtcbiAgICAgICAgICB0aGlzLm1nci5wbGF5QmdtKCdiZ20nLCB7IGxvb3A6IHRydWUsIHZvbHVtZTogMC40MiwgZmFkZU1zOiA2MDAgfSk7XG4gICAgICAgIH1cbiAgICAgIH0pO1xuICAgIH0gZWxzZSBpZiAodGhpcy5sb2FkZWQgJiYgIXRoaXMuYmdtU3RhcnRlZCkge1xuICAgICAgdGhpcy5iZ21TdGFydGVkID0gdHJ1ZTtcbiAgICAgIHRoaXMubWdyLnBsYXlCZ20oJ2JnbScsIHsgbG9vcDogdHJ1ZSwgdm9sdW1lOiAwLjQyLCBmYWRlTXM6IDQwMCB9KTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgcGxheVNmeChrZXk6IFNmeEtleSwgb3B0cz86IHsgdm9sdW1lPzogbnVtYmVyOyByYXRlPzogbnVtYmVyOyBqaXR0ZXI/OiBudW1iZXIgfSk6IHZvaWQge1xuICAgIGlmICghdGhpcy5sb2FkZWQpIHJldHVybjtcbiAgICB0aGlzLm1nci5wbGF5U2Z4KGtleSwge1xuICAgICAgdm9sdW1lOiBvcHRzPy52b2x1bWUgPz8gMC43MixcbiAgICAgIHJhdGU6IG9wdHM/LnJhdGUgPz8gMSxcbiAgICAgIGppdHRlcjogb3B0cz8uaml0dGVyID8/IDAuMDUsXG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgdG9nZ2xlTXV0ZSgpOiBib29sZWFuIHtcbiAgICB0aGlzLm1nci50b2dnbGVNdXRlKCk7XG4gICAgcmV0dXJuIHRoaXMubWdyLmlzTXV0ZWQoKTtcbiAgfVxuXG4gIHB1YmxpYyBpc011dGVkKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiB0aGlzLm1nci5pc011dGVkKCk7XG4gIH1cblxuICBwdWJsaWMgZGlzcG9zZSgpOiB2b2lkIHtcbiAgICB0aGlzLm1nci5kaXNwb3NlKCk7XG4gIH1cbn1cbiIsICJpbXBvcnQgdHlwZSB7IEFudGlnZW5EZWYsIEFudGlnZW5TaGFwZSwgSHViQ2lyY2xlLCBVcGdyYWRlRGVmLCBWZXNzZWxTZWdtZW50IH0gZnJvbSAnLi90eXBlcyc7XG5cbmV4cG9ydCBjb25zdCBXT1JMRF9XID0gMjM2MDtcbmV4cG9ydCBjb25zdCBXT1JMRF9IID0gMTI4MDtcblxuZXhwb3J0IGNvbnN0IFdPVU5EX0hVQjogSHViQ2lyY2xlID0ge1xuICBpZDogJ3dvdW5kJyxcbiAgeDogMjUwLFxuICB5OiA2NDAsXG4gIHJhZGl1czogMTc1LFxufTtcblxuZXhwb3J0IGNvbnN0IExZTVBIX0hVQjogSHViQ2lyY2xlID0ge1xuICBpZDogJ2x5bXBoJyxcbiAgeDogMjA3MCxcbiAgeTogNjQwLFxuICByYWRpdXM6IDIxNSxcbn07XG5cbmV4cG9ydCBjb25zdCBIVUJTOiBIdWJDaXJjbGVbXSA9IFtXT1VORF9IVUIsIExZTVBIX0hVQl07XG5cbi8vIEJyYW5jaGluZyBlbWVyYWxkIGx5bXBoYXRpYyBoaWdod2F5IG5ldHdvcmsgY29ubmVjdGluZyBXb3VuZCBTaXRlIC0+IEx5bXBoIE5vZGUgSFFcbmV4cG9ydCBjb25zdCBWRVNTRUxfU0VHTUVOVFM6IFZlc3NlbFNlZ21lbnRbXSA9IFtcbiAgLy8gVXBwZXIgSGlnaHdheSAoVG9wIEJyYW5jaCkgLSBicmlzayB0YWlsd2luZFxuICB7IGlkOiAndG9wXzEnLCBheDogMjUwLCBheTogNjQwLCBieDogNjgwLCBieTogMjUwLCB3aWR0aDogMTEyLCBmbG93U3BlZWQ6IDcyLCBicmFuY2g6ICd0b3AnIH0sXG4gIHsgaWQ6ICd0b3BfMicsIGF4OiA2ODAsIGF5OiAyNTAsIGJ4OiAxMTgwLCBieTogMjEwLCB3aWR0aDogMTEwLCBmbG93U3BlZWQ6IDg0LCBicmFuY2g6ICd0b3AnLCBjYW5CbG9jazogdHJ1ZSB9LFxuICB7IGlkOiAndG9wXzMnLCBheDogMTE4MCwgYXk6IDIxMCwgYng6IDE2NTAsIGJ5OiAyNjUsIHdpZHRoOiAxMTAsIGZsb3dTcGVlZDogNzgsIGJyYW5jaDogJ3RvcCcsIGNhbkJsb2NrOiB0cnVlIH0sXG4gIHsgaWQ6ICd0b3BfNCcsIGF4OiAxNjUwLCBheTogMjY1LCBieDogMjA3MCwgYnk6IDY0MCwgd2lkdGg6IDExMiwgZmxvd1NwZWVkOiA3NCwgYnJhbmNoOiAndG9wJyB9LFxuXG4gIC8vIENlbnRyYWwgRXhwcmVzcyAoTWlkIEJyYW5jaCkgLSBkaXJlY3QsIGhpZ2gtc3BlZWQgcHVsc2luZyBjb25kdWl0XG4gIHsgaWQ6ICdtaWRfMScsIGF4OiAyNTAsIGF5OiA2NDAsIGJ4OiA4NDAsIGJ5OiA2NDAsIHdpZHRoOiAxMTgsIGZsb3dTcGVlZDogNjQsIGJyYW5jaDogJ21pZCcgfSxcbiAgeyBpZDogJ21pZF8yJywgYXg6IDg0MCwgYXk6IDY0MCwgYng6IDE0NzAsIGJ5OiA2NDAsIHdpZHRoOiAxMTYsIGZsb3dTcGVlZDogOTAsIGJyYW5jaDogJ21pZCcsIGNhbkJsb2NrOiB0cnVlIH0sXG4gIHsgaWQ6ICdtaWRfMycsIGF4OiAxNDcwLCBheTogNjQwLCBieDogMjA3MCwgYnk6IDY0MCwgd2lkdGg6IDExOCwgZmxvd1NwZWVkOiA3MCwgYnJhbmNoOiAnbWlkJyB9LFxuXG4gIC8vIExvd2VyIENhcGlsbGFyeSAoQm90IEJyYW5jaCkgLSB3aWRlciBzY2VuaWMgcm91dGUgd2l0aCByZXZlcnNlLWVkZHkgY2hhbGxlbmdlIG9uIG9uZSBzZWdtZW50XG4gIHsgaWQ6ICdib3RfMScsIGF4OiAyNTAsIGF5OiA2NDAsIGJ4OiA2OTAsIGJ5OiAxMDIwLCB3aWR0aDogMTE2LCBmbG93U3BlZWQ6IDU4LCBicmFuY2g6ICdib3QnIH0sXG4gIHsgaWQ6ICdib3RfMicsIGF4OiA2OTAsIGF5OiAxMDIwLCBieDogMTE5MCwgYnk6IDEwNjUsIHdpZHRoOiAxMTYsIGZsb3dTcGVlZDogNjgsIGJyYW5jaDogJ2JvdCcsIGNhbkJsb2NrOiB0cnVlIH0sXG4gIHsgaWQ6ICdib3RfMycsIGF4OiAxMTkwLCBheTogMTA2NSwgYng6IDE2NjAsIGJ5OiAxMDEwLCB3aWR0aDogMTE2LCBmbG93U3BlZWQ6IDcyLCBicmFuY2g6ICdib3QnLCBjYW5CbG9jazogdHJ1ZSB9LFxuICB7IGlkOiAnYm90XzQnLCBheDogMTY2MCwgYXk6IDEwMTAsIGJ4OiAyMDcwLCBieTogNjQwLCB3aWR0aDogMTE2LCBmbG93U3BlZWQ6IDY0LCBicmFuY2g6ICdib3QnIH0sXG5cbiAgLy8gQ3Jvc3MtQ29ubmVjdG9yIEJ5cGFzc2VzIChhbGxvdyBhZ2lsZSByZXJvdXRpbmcgYXJvdW5kIGluZmxhbW1hdGlvbiByb2FkYmxvY2tzKVxuICB7IGlkOiAnY3Jvc3NfMScsIGF4OiA2ODAsIGF5OiAyNTAsIGJ4OiA4NDAsIGJ5OiA2NDAsIHdpZHRoOiA5NiwgZmxvd1NwZWVkOiAzMiwgYnJhbmNoOiAnY3Jvc3MnIH0sXG4gIHsgaWQ6ICdjcm9zc18yJywgYXg6IDg0MCwgYXk6IDY0MCwgYng6IDY5MCwgYnk6IDEwMjAsIHdpZHRoOiA5NiwgZmxvd1NwZWVkOiAtMjgsIGJyYW5jaDogJ2Nyb3NzJyB9LFxuICB7IGlkOiAnY3Jvc3NfMycsIGF4OiAxNjUwLCBheTogMjY1LCBieDogMTQ3MCwgYnk6IDY0MCwgd2lkdGg6IDk2LCBmbG93U3BlZWQ6IC0zMCwgYnJhbmNoOiAnY3Jvc3MnIH0sXG4gIHsgaWQ6ICdjcm9zc180JywgYXg6IDE0NzAsIGF5OiA2NDAsIGJ4OiAxNjYwLCBieTogMTAxMCwgd2lkdGg6IDk2LCBmbG93U3BlZWQ6IDM0LCBicmFuY2g6ICdjcm9zcycgfSxcbiAgeyBpZDogJ2Nyb3NzXzUnLCBheDogMTE4MCwgYXk6IDIxMCwgYng6IDExOTAsIGJ5OiA2NDAsIHdpZHRoOiA5MiwgZmxvd1NwZWVkOiAyNCwgYnJhbmNoOiAnY3Jvc3MnIH0sXG4gIHsgaWQ6ICdjcm9zc182JywgYXg6IDExOTAsIGF5OiA2NDAsIGJ4OiAxMTkwLCBieTogMTA2NSwgd2lkdGg6IDkyLCBmbG93U3BlZWQ6IC0yNCwgYnJhbmNoOiAnY3Jvc3MnIH0sXG5dO1xuXG5leHBvcnQgY29uc3QgQU5USUdFTl9ERUZTOiBSZWNvcmQ8QW50aWdlblNoYXBlLCBBbnRpZ2VuRGVmPiA9IHtcbiAgdHJpYW5nbGU6IHtcbiAgICBzaGFwZTogJ3RyaWFuZ2xlJyxcbiAgICBsYWJlbDogJ1RSSUFOR0xFJyxcbiAgICBjb2RlOiAnU3Bpa2UtQWxwaGEnLFxuICAgIGNvbG9ySGV4OiAnIzIyZTVmZicsXG4gICAgY29sb3JOdW06IDB4MjJlNWZmLFxuICAgIGdsb3dOdW06IDB4N2VmM2ZmLFxuICB9LFxuICBoZXhhZ29uOiB7XG4gICAgc2hhcGU6ICdoZXhhZ29uJyxcbiAgICBsYWJlbDogJ0hFWEFHT04nLFxuICAgIGNvZGU6ICdDYXBzaWQtQmV0YScsXG4gICAgY29sb3JIZXg6ICcjZmZiZTJlJyxcbiAgICBjb2xvck51bTogMHhmZmJlMmUsXG4gICAgZ2xvd051bTogMHhmZmUwODQsXG4gIH0sXG4gIGRpYW1vbmQ6IHtcbiAgICBzaGFwZTogJ2RpYW1vbmQnLFxuICAgIGxhYmVsOiAnRElBTU9ORCcsXG4gICAgY29kZTogJ1JOQS1HYW1tYScsXG4gICAgY29sb3JIZXg6ICcjZmY0ZmQ4JyxcbiAgICBjb2xvck51bTogMHhmZjRmZDgsXG4gICAgZ2xvd051bTogMHhmZjllZWIsXG4gIH0sXG4gIHN0YXI6IHtcbiAgICBzaGFwZTogJ3N0YXInLFxuICAgIGxhYmVsOiAnU1RBUicsXG4gICAgY29kZTogJ0VudmVsb3BlLURlbHRhJyxcbiAgICBjb2xvckhleDogJyM2YmZmNGYnLFxuICAgIGNvbG9yTnVtOiAweDZiZmY0ZixcbiAgICBnbG93TnVtOiAweGI3ZmZhOCxcbiAgfSxcbn07XG5cbmV4cG9ydCBjb25zdCBVUEdSQURFX0NBVEFMT0c6IFVwZ3JhZGVEZWZbXSA9IFtcbiAge1xuICAgIGlkOiAnc3BlZWQnLFxuICAgIG5hbWU6ICdGbGFnZWxsYSBUaHJ1c3RlcnMnLFxuICAgIGRlc2NyaXB0aW9uOiAnKzEyJSBiYXNlIGNvdXJpZXIgY3J1aXNpbmcgc3BlZWQgdGhyb3VnaCBhbGwgdmVzc2Vscy4nLFxuICAgIG1heExldmVsOiA1LFxuICAgIGJhc2VDb3N0OiA0MCxcbiAgICBjb3N0U3RlcDogMzUsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2Rhc2gnLFxuICAgIG5hbWU6ICdDeXRva2luZSBEYXNoJyxcbiAgICBkZXNjcmlwdGlvbjogJ0xvbmdlciBib29zdCBidXJzdCAmIDE1JSBmYXN0ZXIgZGFzaCByZWNoYXJnZS4nLFxuICAgIG1heExldmVsOiA1LFxuICAgIGJhc2VDb3N0OiA0NSxcbiAgICBjb3N0U3RlcDogNDAsXG4gIH0sXG4gIHtcbiAgICBpZDogJ3N1cmdlJyxcbiAgICBuYW1lOiAnUGF0aHdheSBTdXJnZScsXG4gICAgZGVzY3JpcHRpb246ICdTdHJvbmdlciBlbWVyYWxkIGZsdWlkIHN1cmdlcyAmIGhpZ2hlciBzdXJnZSB0b3Agc3BlZWQuJyxcbiAgICBtYXhMZXZlbDogNCxcbiAgICBiYXNlQ29zdDogNTUsXG4gICAgY29zdFN0ZXA6IDQ1LFxuICB9LFxuICB7XG4gICAgaWQ6ICdzaGllbGQnLFxuICAgIG5hbWU6ICdNZW1icmFuZSBTaGllbGQnLFxuICAgIGRlc2NyaXB0aW9uOiAnUmVkdWNlcyB2aXJhbCBkZWNveSBzdHVuICYga25vY2tiYWNrIGJ5IDIwJSBwZXIgbGV2ZWwuJyxcbiAgICBtYXhMZXZlbDogNCxcbiAgICBiYXNlQ29zdDogNTAsXG4gICAgY29zdFN0ZXA6IDQ1LFxuICB9LFxuICB7XG4gICAgaWQ6ICd0aW1lcicsXG4gICAgbmFtZTogJ0x5bXBoIEVmZmljaWVuY3knLFxuICAgIGRlc2NyaXB0aW9uOiAnKzQgc2Vjb25kcyBleHRyYSBpbmZlY3Rpb24gdGltZXIgb24gZXZlcnkgd2F2ZS4nLFxuICAgIG1heExldmVsOiA0LFxuICAgIGJhc2VDb3N0OiA2MCxcbiAgICBjb3N0U3RlcDogNTAsXG4gIH0sXG5dO1xuXG5leHBvcnQgZnVuY3Rpb24gZ2V0VXBncmFkZUNvc3QoZGVmOiBVcGdyYWRlRGVmLCBjdXJyZW50TGV2ZWw6IG51bWJlcik6IG51bWJlciB7XG4gIHJldHVybiBkZWYuYmFzZUNvc3QgKyBjdXJyZW50TGV2ZWwgKiBkZWYuY29zdFN0ZXA7XG59XG5cbmV4cG9ydCBpbnRlcmZhY2UgV2F2ZUNvbmZpZyB7XG4gIHdhdmU6IG51bWJlcjtcbiAgZGVsaXZlcmllc05lZWRlZDogbnVtYmVyO1xuICBiYXNlVGltZTogbnVtYmVyO1xuICBkZWNveUNvdW50OiBudW1iZXI7XG4gIGFudGlib2R5Q291bnQ6IG51bWJlcjtcbiAgc2hhcGVzOiBBbnRpZ2VuU2hhcGVbXTtcbiAgYmxvY2tJbnRlcnZhbDogbnVtYmVyO1xuICBzdXJnZUludGVydmFsOiBudW1iZXI7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBnZXRXYXZlQ29uZmlnKHdhdmU6IG51bWJlcik6IFdhdmVDb25maWcge1xuICBjb25zdCBzaGFwZXM6IEFudGlnZW5TaGFwZVtdID1cbiAgICB3YXZlID49IDMgPyBbJ3RyaWFuZ2xlJywgJ2hleGFnb24nLCAnZGlhbW9uZCcsICdzdGFyJ10gOiBbJ3RyaWFuZ2xlJywgJ2hleGFnb24nLCAnZGlhbW9uZCddO1xuICByZXR1cm4ge1xuICAgIHdhdmUsXG4gICAgZGVsaXZlcmllc05lZWRlZDogTWF0aC5taW4oMiArIE1hdGguZmxvb3IoKHdhdmUgKyAxKSAvIDIpLCA2KSxcbiAgICBiYXNlVGltZTogTWF0aC5tYXgoMjgsIDQyIC0gKHdhdmUgLSAxKSAqIDEuNSksXG4gICAgZGVjb3lDb3VudDogTWF0aC5taW4oNiArIHdhdmUgKiAyLCAxNiksXG4gICAgYW50aWJvZHlDb3VudDogTWF0aC5taW4oMiArIE1hdGguZmxvb3Iod2F2ZSAvIDIpLCA1KSxcbiAgICBzaGFwZXMsXG4gICAgYmxvY2tJbnRlcnZhbDogTWF0aC5tYXgoNS41LCA5LjUgLSB3YXZlICogMC40NSksXG4gICAgc3VyZ2VJbnRlcnZhbDogTWF0aC5tYXgoNS4wLCA4LjUgLSB3YXZlICogMC4zNSksXG4gIH07XG59XG4iLCAiaW1wb3J0IHsgSFVCUywgVkVTU0VMX1NFR01FTlRTIH0gZnJvbSAnLi9jb25maWcnO1xuaW1wb3J0IHR5cGUgeyBCcmFuY2hJZCwgVmVzc2VsU2VnbWVudCB9IGZyb20gJy4vdHlwZXMnO1xuXG5leHBvcnQgaW50ZXJmYWNlIFNlZ21lbnRQcm9qZWN0aW9uIHtcbiAgZGlzdDogbnVtYmVyO1xuICB0OiBudW1iZXI7XG4gIGN4OiBudW1iZXI7XG4gIGN5OiBudW1iZXI7XG4gIGRpclg6IG51bWJlcjtcbiAgZGlyWTogbnVtYmVyO1xuICBsZW5ndGg6IG51bWJlcjtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIHByb2plY3RUb1NlZ21lbnQoXG4gIHB4OiBudW1iZXIsXG4gIHB5OiBudW1iZXIsXG4gIGF4OiBudW1iZXIsXG4gIGF5OiBudW1iZXIsXG4gIGJ4OiBudW1iZXIsXG4gIGJ5OiBudW1iZXJcbik6IFNlZ21lbnRQcm9qZWN0aW9uIHtcbiAgY29uc3QgdnggPSBieCAtIGF4O1xuICBjb25zdCB2eSA9IGJ5IC0gYXk7XG4gIGNvbnN0IGxlblNxID0gdnggKiB2eCArIHZ5ICogdnk7XG4gIGNvbnN0IGxlbmd0aCA9IE1hdGguc3FydChsZW5TcSkgfHwgMTtcbiAgbGV0IHQgPSAoKHB4IC0gYXgpICogdnggKyAocHkgLSBheSkgKiB2eSkgLyAobGVuU3EgfHwgMSk7XG4gIGlmICh0IDwgMCkgdCA9IDA7XG4gIGVsc2UgaWYgKHQgPiAxKSB0ID0gMTtcbiAgY29uc3QgY3ggPSBheCArIHZ4ICogdDtcbiAgY29uc3QgY3kgPSBheSArIHZ5ICogdDtcbiAgY29uc3QgZHggPSBweCAtIGN4O1xuICBjb25zdCBkeSA9IHB5IC0gY3k7XG4gIHJldHVybiB7XG4gICAgZGlzdDogTWF0aC5zcXJ0KGR4ICogZHggKyBkeSAqIGR5KSxcbiAgICB0LFxuICAgIGN4LFxuICAgIGN5LFxuICAgIGRpclg6IHZ4IC8gbGVuZ3RoLFxuICAgIGRpclk6IHZ5IC8gbGVuZ3RoLFxuICAgIGxlbmd0aCxcbiAgfTtcbn1cblxuLyoqXG4gKiBLZWVwcyBhbiBlbnRpdHkgc21vb3RobHkgaW5zaWRlIHRoZSB1bmlvbiBvZiBhbGwgaHViIGNoYW1iZXJzIGFuZCBseW1waGF0aWMgdmVzc2VscyxcbiAqIHdoaWxlIHB1c2hpbmcgaXQgZ2VudGx5IG91dCBvZiBhbnkgYWN0aXZlIGluZmxhbW1hdGlvbiByb2FkYmxvY2sgc2VnbWVudC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGNvbnN0cmFpblRvTmV0d29yayhcbiAgeDogbnVtYmVyLFxuICB5OiBudW1iZXIsXG4gIGVudGl0eVJhZGl1czogbnVtYmVyLFxuICBibG9ja2VkU2VnbWVudElkczogUmVhZG9ubHlTZXQ8c3RyaW5nPlxuKTogeyB4OiBudW1iZXI7IHk6IG51bWJlcjsgaGl0V2FsbDogYm9vbGVhbjsgaGl0QmxvY2s6IGJvb2xlYW4gfSB7XG4gIGxldCBweCA9IHg7XG4gIGxldCBweSA9IHk7XG4gIGxldCBoaXRCbG9jayA9IGZhbHNlO1xuXG4gIC8vIDEuIFB1c2ggb3V0IG9mIGFjdGl2ZSBpbmZsYW1tYXRpb24gcm9hZGJsb2NrIGNvcmVzIChtaWRkbGUgNDYlIG9mIGJsb2NrZWQgc2VnbWVudClcbiAgZm9yIChjb25zdCBzZWcgb2YgVkVTU0VMX1NFR01FTlRTKSB7XG4gICAgaWYgKCFibG9ja2VkU2VnbWVudElkcy5oYXMoc2VnLmlkKSkgY29udGludWU7XG4gICAgY29uc3QgbWlkWCA9IChzZWcuYXggKyBzZWcuYngpICogMC41O1xuICAgIGNvbnN0IG1pZFkgPSAoc2VnLmF5ICsgc2VnLmJ5KSAqIDAuNTtcbiAgICBjb25zdCBibG9ja1JhZGl1cyA9IHNlZy53aWR0aCAqIDAuNTggKyBlbnRpdHlSYWRpdXM7XG4gICAgY29uc3QgZHggPSBweCAtIG1pZFg7XG4gICAgY29uc3QgZHkgPSBweSAtIG1pZFk7XG4gICAgY29uc3QgZCA9IE1hdGguaHlwb3QoZHgsIGR5KTtcbiAgICBpZiAoZCA8IGJsb2NrUmFkaXVzKSB7XG4gICAgICBoaXRCbG9jayA9IHRydWU7XG4gICAgICBjb25zdCBwdXNoID0gYmxvY2tSYWRpdXMgLSBkICsgMS41O1xuICAgICAgaWYgKGQgPiAwLjAwMSkge1xuICAgICAgICBweCArPSAoZHggLyBkKSAqIHB1c2g7XG4gICAgICAgIHB5ICs9IChkeSAvIGQpICogcHVzaDtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIC8vIFB1c2ggdG93YXJkIHN0YXJ0IG9mIHNlZ21lbnRcbiAgICAgICAgY29uc3QgdnggPSBzZWcuYXggLSBzZWcuYng7XG4gICAgICAgIGNvbnN0IHZ5ID0gc2VnLmF5IC0gc2VnLmJ5O1xuICAgICAgICBjb25zdCB2bCA9IE1hdGguaHlwb3QodngsIHZ5KSB8fCAxO1xuICAgICAgICBweCArPSAodnggLyB2bCkgKiBwdXNoO1xuICAgICAgICBweSArPSAodnkgLyB2bCkgKiBwdXNoO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIC8vIDIuIENoZWNrIHNpZ25lZCBkaXN0YW5jZSB0byB1bmlvbiBvZiBodWJzICsgdmVzc2VsIGNhcHN1bGVzIChuZWdhdGl2ZSA9IGluc2lkZSlcbiAgbGV0IGJlc3RTaWduZWREaXN0ID0gSW5maW5pdHk7XG4gIGxldCBiZXN0U25hcFggPSBweDtcbiAgbGV0IGJlc3RTbmFwWSA9IHB5O1xuXG4gIGZvciAoY29uc3QgaHViIG9mIEhVQlMpIHtcbiAgICBjb25zdCBkeCA9IHB4IC0gaHViLng7XG4gICAgY29uc3QgZHkgPSBweSAtIGh1Yi55O1xuICAgIGNvbnN0IGQgPSBNYXRoLmh5cG90KGR4LCBkeSk7XG4gICAgY29uc3QgbWF4UiA9IE1hdGgubWF4KDEyLCBodWIucmFkaXVzIC0gZW50aXR5UmFkaXVzKTtcbiAgICBjb25zdCBzaWduZWQgPSBkIC0gbWF4UjtcbiAgICBpZiAoc2lnbmVkIDw9IDApIHtcbiAgICAgIHJldHVybiB7IHg6IHB4LCB5OiBweSwgaGl0V2FsbDogZmFsc2UsIGhpdEJsb2NrIH07XG4gICAgfVxuICAgIGlmIChzaWduZWQgPCBiZXN0U2lnbmVkRGlzdCkge1xuICAgICAgYmVzdFNpZ25lZERpc3QgPSBzaWduZWQ7XG4gICAgICBjb25zdCBzY2FsZSA9IGQgPiAwLjAwMSA/IG1heFIgLyBkIDogMDtcbiAgICAgIGJlc3RTbmFwWCA9IGh1Yi54ICsgZHggKiBzY2FsZTtcbiAgICAgIGJlc3RTbmFwWSA9IGh1Yi55ICsgZHkgKiBzY2FsZTtcbiAgICB9XG4gIH1cblxuICBmb3IgKGNvbnN0IHNlZyBvZiBWRVNTRUxfU0VHTUVOVFMpIHtcbiAgICBjb25zdCBwcm9qID0gcHJvamVjdFRvU2VnbWVudChweCwgcHksIHNlZy5heCwgc2VnLmF5LCBzZWcuYngsIHNlZy5ieSk7XG4gICAgY29uc3QgbWF4UiA9IE1hdGgubWF4KDEyLCBzZWcud2lkdGggKiAwLjUgLSBlbnRpdHlSYWRpdXMpO1xuICAgIGNvbnN0IHNpZ25lZCA9IHByb2ouZGlzdCAtIG1heFI7XG4gICAgaWYgKHNpZ25lZCA8PSAwKSB7XG4gICAgICByZXR1cm4geyB4OiBweCwgeTogcHksIGhpdFdhbGw6IGZhbHNlLCBoaXRCbG9jayB9O1xuICAgIH1cbiAgICBpZiAoc2lnbmVkIDwgYmVzdFNpZ25lZERpc3QpIHtcbiAgICAgIGJlc3RTaWduZWREaXN0ID0gc2lnbmVkO1xuICAgICAgY29uc3QgZHggPSBweCAtIHByb2ouY3g7XG4gICAgICBjb25zdCBkeSA9IHB5IC0gcHJvai5jeTtcbiAgICAgIGNvbnN0IHNjYWxlID0gcHJvai5kaXN0ID4gMC4wMDEgPyBtYXhSIC8gcHJvai5kaXN0IDogMDtcbiAgICAgIGJlc3RTbmFwWCA9IHByb2ouY3ggKyBkeCAqIHNjYWxlO1xuICAgICAgYmVzdFNuYXBZID0gcHJvai5jeSArIGR5ICogc2NhbGU7XG4gICAgfVxuICB9XG5cbiAgcmV0dXJuIHsgeDogYmVzdFNuYXBYLCB5OiBiZXN0U25hcFksIGhpdFdhbGw6IHRydWUsIGhpdEJsb2NrIH07XG59XG5cbi8qKlxuICogU2FtcGxlcyB0aGUgZGlyZWN0aW9uYWwgbHltcGgtdmVzc2VsIGN1cnJlbnQgYW5kIGZsdWlkIHN1cmdlIGJvb3N0IGF0ICh4LCB5KS5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHNhbXBsZUZsb3dBdChcbiAgeDogbnVtYmVyLFxuICB5OiBudW1iZXIsXG4gIHN1cmdlQnJhbmNoOiBCcmFuY2hJZCB8IG51bGwsXG4gIHN1cmdlQm9vc3RNdWx0OiBudW1iZXJcbik6IHsgZng6IG51bWJlcjsgZnk6IG51bWJlcjsgaW5TdXJnZTogYm9vbGVhbjsgc2VnbWVudDogVmVzc2VsU2VnbWVudCB8IG51bGwgfSB7XG4gIGxldCBiZXN0U2VnOiBWZXNzZWxTZWdtZW50IHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZXN0RGlzdCA9IEluZmluaXR5O1xuICBsZXQgYmVzdERpclggPSAwO1xuICBsZXQgYmVzdERpclkgPSAwO1xuXG4gIGZvciAoY29uc3Qgc2VnIG9mIFZFU1NFTF9TRUdNRU5UUykge1xuICAgIGNvbnN0IHByb2ogPSBwcm9qZWN0VG9TZWdtZW50KHgsIHB5T3JaZXJvKHkpLCBzZWcuYXgsIHNlZy5heSwgc2VnLmJ4LCBzZWcuYnkpO1xuICAgIGlmIChwcm9qLmRpc3QgPD0gc2VnLndpZHRoICogMC41NiAmJiBwcm9qLmRpc3QgPCBiZXN0RGlzdCkge1xuICAgICAgYmVzdERpc3QgPSBwcm9qLmRpc3Q7XG4gICAgICBiZXN0U2VnID0gc2VnO1xuICAgICAgYmVzdERpclggPSBwcm9qLmRpclg7XG4gICAgICBiZXN0RGlyWSA9IHByb2ouZGlyWTtcbiAgICB9XG4gIH1cblxuICBpZiAoIWJlc3RTZWcpIHtcbiAgICByZXR1cm4geyBmeDogMCwgZnk6IDAsIGluU3VyZ2U6IGZhbHNlLCBzZWdtZW50OiBudWxsIH07XG4gIH1cblxuICBjb25zdCBpblN1cmdlID0gc3VyZ2VCcmFuY2ggIT09IG51bGwgJiYgYmVzdFNlZy5icmFuY2ggPT09IHN1cmdlQnJhbmNoO1xuICBjb25zdCBzcGVlZCA9IGluU3VyZ2VcbiAgICA/IE1hdGguYWJzKGJlc3RTZWcuZmxvd1NwZWVkKSAqIHN1cmdlQm9vc3RNdWx0XG4gICAgOiBiZXN0U2VnLmZsb3dTcGVlZDtcbiAgY29uc3Qgc2lnbiA9IGluU3VyZ2UgPyAxIDogTWF0aC5zaWduKGJlc3RTZWcuZmxvd1NwZWVkKSB8fCAxO1xuICByZXR1cm4ge1xuICAgIGZ4OiBiZXN0RGlyWCAqIE1hdGguYWJzKHNwZWVkKSAqIHNpZ24sXG4gICAgZnk6IGJlc3REaXJZICogTWF0aC5hYnMoc3BlZWQpICogc2lnbixcbiAgICBpblN1cmdlLFxuICAgIHNlZ21lbnQ6IGJlc3RTZWcsXG4gIH07XG59XG5cbmZ1bmN0aW9uIHB5T3JaZXJvKHY6IG51bWJlcik6IG51bWJlciB7XG4gIHJldHVybiBOdW1iZXIuaXNGaW5pdGUodikgPyB2IDogMDtcbn1cbiIsICJpbXBvcnQgeyBsb2FkU3RhdGUsIHJlZ2lzdGVyQXV0b1NhdmUsIHNhdmVTdGF0ZSB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuaW1wb3J0IHR5cGUgeyBTYXZlRGF0YSwgVXBncmFkZUxldmVscyB9IGZyb20gJy4vdHlwZXMnO1xuXG5jb25zdCBTQVZFX0tFWSA9ICdhbnRpZ2VuX2V4cHJlc3Nfc2F2ZV92MSc7XG5cbmV4cG9ydCBjb25zdCBERUZBVUxUX1VQR1JBREVTOiBVcGdyYWRlTGV2ZWxzID0ge1xuICBzcGVlZDogMCxcbiAgZGFzaDogMCxcbiAgc3VyZ2U6IDAsXG4gIHNoaWVsZDogMCxcbiAgdGltZXI6IDAsXG59O1xuXG5leHBvcnQgY29uc3QgREVGQVVMVF9TQVZFOiBTYXZlRGF0YSA9IHtcbiAgc2NoZW1hVmVyc2lvbjogMSxcbiAgaW50ZWw6IDAsXG4gIGhpZ2hTY29yZTogMCxcbiAgYmVzdFdhdmU6IDEsXG4gIHRvdGFsRGVsaXZlcmllczogMCxcbiAgdXBncmFkZXM6IHsgLi4uREVGQVVMVF9VUEdSQURFUyB9LFxufTtcblxuZnVuY3Rpb24gY2xhbXBJbnQodmFsOiB1bmtub3duLCBmYWxsYmFjazogbnVtYmVyLCBtaW4gPSAwLCBtYXggPSA5OTk5OTkpOiBudW1iZXIge1xuICBpZiAodHlwZW9mIHZhbCAhPT0gJ251bWJlcicgfHwgIU51bWJlci5pc0Zpbml0ZSh2YWwpKSByZXR1cm4gZmFsbGJhY2s7XG4gIHJldHVybiBNYXRoLm1heChtaW4sIE1hdGgubWluKG1heCwgTWF0aC5mbG9vcih2YWwpKSk7XG59XG5cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBsb2FkUHJvZ3Jlc3MoKTogUHJvbWlzZTxTYXZlRGF0YT4ge1xuICB0cnkge1xuICAgIGNvbnN0IHJhdyA9IGF3YWl0IGxvYWRTdGF0ZTxQYXJ0aWFsPFNhdmVEYXRhPj4oU0FWRV9LRVksIERFRkFVTFRfU0FWRSk7XG4gICAgaWYgKCFyYXcgfHwgdHlwZW9mIHJhdyAhPT0gJ29iamVjdCcpIHtcbiAgICAgIHJldHVybiB7IC4uLkRFRkFVTFRfU0FWRSwgdXBncmFkZXM6IHsgLi4uREVGQVVMVF9VUEdSQURFUyB9IH07XG4gICAgfVxuICAgIGNvbnN0IHUgPSAocmF3LnVwZ3JhZGVzICYmIHR5cGVvZiByYXcudXBncmFkZXMgPT09ICdvYmplY3QnID8gcmF3LnVwZ3JhZGVzIDoge30pIGFzIFBhcnRpYWw8VXBncmFkZUxldmVscz47XG4gICAgcmV0dXJuIHtcbiAgICAgIHNjaGVtYVZlcnNpb246IDEsXG4gICAgICBpbnRlbDogY2xhbXBJbnQocmF3LmludGVsLCAwLCAwLCA5OTk5OTkpLFxuICAgICAgaGlnaFNjb3JlOiBjbGFtcEludChyYXcuaGlnaFNjb3JlLCAwLCAwLCA5OTk5OTk5KSxcbiAgICAgIGJlc3RXYXZlOiBjbGFtcEludChyYXcuYmVzdFdhdmUsIDEsIDEsIDk5OSksXG4gICAgICB0b3RhbERlbGl2ZXJpZXM6IGNsYW1wSW50KHJhdy50b3RhbERlbGl2ZXJpZXMsIDAsIDAsIDk5OTk5OSksXG4gICAgICB1cGdyYWRlczoge1xuICAgICAgICBzcGVlZDogY2xhbXBJbnQodS5zcGVlZCwgMCwgMCwgNSksXG4gICAgICAgIGRhc2g6IGNsYW1wSW50KHUuZGFzaCwgMCwgMCwgNSksXG4gICAgICAgIHN1cmdlOiBjbGFtcEludCh1LnN1cmdlLCAwLCAwLCA0KSxcbiAgICAgICAgc2hpZWxkOiBjbGFtcEludCh1LnNoaWVsZCwgMCwgMCwgNCksXG4gICAgICAgIHRpbWVyOiBjbGFtcEludCh1LnRpbWVyLCAwLCAwLCA0KSxcbiAgICAgIH0sXG4gICAgfTtcbiAgfSBjYXRjaCB7XG4gICAgcmV0dXJuIHsgLi4uREVGQVVMVF9TQVZFLCB1cGdyYWRlczogeyAuLi5ERUZBVUxUX1VQR1JBREVTIH0gfTtcbiAgfVxufVxuXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gc2F2ZVByb2dyZXNzKGRhdGE6IFNhdmVEYXRhKTogUHJvbWlzZTx2b2lkPiB7XG4gIHRyeSB7XG4gICAgYXdhaXQgc2F2ZVN0YXRlKFNBVkVfS0VZLCBkYXRhKTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gTm9uLWZhdGFsIGluIHNhbmRib3hlZCBvciBvZmZsaW5lIHByZXZpZXdcbiAgfVxufVxuXG5leHBvcnQgZnVuY3Rpb24gYmluZEF1dG9TYXZlKGdldFNuYXBzaG90OiAoKSA9PiBTYXZlRGF0YSk6ICgpID0+IHZvaWQge1xuICByZXR1cm4gcmVnaXN0ZXJBdXRvU2F2ZSgoKSA9PiBnZXRTbmFwc2hvdCgpLCB7XG4gICAgaW50ZXJ2YWxNczogMTIwMDAsXG4gICAga2V5OiBTQVZFX0tFWSxcbiAgfSk7XG59XG4iLCAiaW1wb3J0IHsgVVBHUkFERV9DQVRBTE9HLCBnZXRVcGdyYWRlQ29zdCB9IGZyb20gJy4vY29uZmlnJztcbmltcG9ydCB0eXBlIHsgU2F2ZURhdGEsIFVwZ3JhZGVJZCB9IGZyb20gJy4vdHlwZXMnO1xuXG5leHBvcnQgaW50ZXJmYWNlIFRvdWNoSW5wdXRTdGF0ZSB7XG4gIG1vdmVYOiBudW1iZXI7XG4gIG1vdmVZOiBudW1iZXI7XG4gIGRhc2hQcmVzc2VkOiBib29sZWFuO1xufVxuXG5leHBvcnQgaW50ZXJmYWNlIFVJSGFuZGxlcnMge1xuICBvblN0YXJ0OiAoKSA9PiB2b2lkO1xuICBvbkJ1eVVwZ3JhZGU6IChpZDogVXBncmFkZUlkKSA9PiB2b2lkO1xuICBvbkNvbnRpbnVlRnJvbUxhYjogKCkgPT4gdm9pZDtcbiAgb25SZXN1bWU6ICgpID0+IHZvaWQ7XG4gIG9uT3BlbkxhYkZyb21QYXVzZTogKCkgPT4gdm9pZDtcbiAgb25SZXN0YXJ0V2F2ZTogKCkgPT4gdm9pZDtcbiAgb25Ub2dnbGVNdXRlOiAoKSA9PiBib29sZWFuO1xufVxuXG5leHBvcnQgY2xhc3MgR2FtZVVJIHtcbiAgcHJpdmF0ZSB0aXRsZU92ZXJsYXk6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHVwZ3JhZGVPdmVybGF5OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBwYXVzZU92ZXJsYXk6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHJlc2V0Rmxhc2g6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHRvdWNoQ29udHJvbHM6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHN0aWNrWm9uZTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgc3RpY2tCYXNlOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBzdGlja0tub2I6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGRhc2hCdG46IEhUTUxFbGVtZW50O1xuXG4gIHByaXZhdGUgYnRuU3RhcnQ6IEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGJ0bkxhYkNvbnRpbnVlOiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5SZXN1bWU6IEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGJ0blBhdXNlTGFiOiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5QYXVzZVJlc3RhcnQ6IEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGJ0blBhdXNlTXV0ZTogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgdGl0bGVDb250cm9sczogSFRNTEVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBsYWJUaXRsZTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgbGFiU3VidGl0bGU6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGxhYkludGVsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBsYWJTdGF0czogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgdXBncmFkZUdyaWQ6IEhUTUxFbGVtZW50O1xuXG4gIHB1YmxpYyB0b3VjaDogVG91Y2hJbnB1dFN0YXRlID0geyBtb3ZlWDogMCwgbW92ZVk6IDAsIGRhc2hQcmVzc2VkOiBmYWxzZSB9O1xuICBwcml2YXRlIGlzQ29hcnNlUG9pbnRlcjogYm9vbGVhbjtcbiAgcHJpdmF0ZSBhY3RpdmVUb3VjaElkOiBudW1iZXIgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBzdGlja09yaWdpblggPSAwO1xuICBwcml2YXRlIHN0aWNrT3JpZ2luWSA9IDA7XG4gIHByaXZhdGUgcmVzZXRUaW1lcjogbnVtYmVyIHwgbnVsbCA9IG51bGw7XG5cbiAgY29uc3RydWN0b3IocHJpdmF0ZSBoYW5kbGVyczogVUlIYW5kbGVycykge1xuICAgIHRoaXMudGl0bGVPdmVybGF5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RpdGxlLW92ZXJsYXknKSE7XG4gICAgdGhpcy51cGdyYWRlT3ZlcmxheSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd1cGdyYWRlLW92ZXJsYXknKSE7XG4gICAgdGhpcy5wYXVzZU92ZXJsYXkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncGF1c2Utb3ZlcmxheScpITtcbiAgICB0aGlzLnJlc2V0Rmxhc2ggPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncmVzZXQtZmxhc2gnKSE7XG4gICAgdGhpcy50b3VjaENvbnRyb2xzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RvdWNoLWNvbnRyb2xzJykhO1xuICAgIHRoaXMuc3RpY2tab25lID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RvdWNoLXN0aWNrLXpvbmUnKSE7XG4gICAgdGhpcy5zdGlja0Jhc2UgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3RpY2stYmFzZScpITtcbiAgICB0aGlzLnN0aWNrS25vYiA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdGljay1rbm9iJykhO1xuICAgIHRoaXMuZGFzaEJ0biA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0b3VjaC1kYXNoLWJ0bicpITtcblxuICAgIHRoaXMuYnRuU3RhcnQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXN0YXJ0JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gICAgdGhpcy5idG5MYWJDb250aW51ZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tbGFiLWNvbnRpbnVlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gICAgdGhpcy5idG5SZXN1bWUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXJlc3VtZScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICAgIHRoaXMuYnRuUGF1c2VMYWIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXBhdXNlLWxhYicpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICAgIHRoaXMuYnRuUGF1c2VSZXN0YXJ0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1wYXVzZS1yZXN0YXJ0JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gICAgdGhpcy5idG5QYXVzZU11dGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXBhdXNlLW11dGUnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgICB0aGlzLnRpdGxlQ29udHJvbHMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndGl0bGUtY29udHJvbHMnKSE7XG5cbiAgICB0aGlzLmxhYlRpdGxlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2xhYi10aXRsZScpITtcbiAgICB0aGlzLmxhYlN1YnRpdGxlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2xhYi1zdWJ0aXRsZScpITtcbiAgICB0aGlzLmxhYkludGVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2xhYi1pbnRlbCcpITtcbiAgICB0aGlzLmxhYlN0YXRzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2xhYi1zdGF0cycpITtcbiAgICB0aGlzLnVwZ3JhZGVHcmlkID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3VwZ3JhZGUtZ3JpZCcpITtcblxuICAgIHRoaXMuaXNDb2Fyc2VQb2ludGVyID1cbiAgICAgIHdpbmRvdy5tYXRjaE1lZGlhPy4oJyhwb2ludGVyOiBjb2Fyc2UpJyk/Lm1hdGNoZXMgfHwgJ29udG91Y2hzdGFydCcgaW4gd2luZG93O1xuXG4gICAgaWYgKHRoaXMuaXNDb2Fyc2VQb2ludGVyKSB7XG4gICAgICB0aGlzLnRpdGxlQ29udHJvbHMudGV4dENvbnRlbnQgPSAnRHJhZyBMZWZ0IFNpZGUgdG8gU3RlZXIgXHUyMDIyIFRhcCBEQVNIIEJ1dHRvbiB0byBCb29zdCc7XG4gICAgfVxuXG4gICAgLy8gR2F0ZSBzdGFydCBidXR0b24gdW50aWwgc2NlbmUgc2lnbmFscyByZWFkeVxuICAgIHRoaXMuYnRuU3RhcnQuZGlzYWJsZWQgPSB0cnVlO1xuXG4gICAgdGhpcy5idG5TdGFydC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuaGFuZGxlcnMub25TdGFydCgpKTtcbiAgICB0aGlzLmJ0bkxhYkNvbnRpbnVlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5oYW5kbGVycy5vbkNvbnRpbnVlRnJvbUxhYigpKTtcbiAgICB0aGlzLmJ0blJlc3VtZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuaGFuZGxlcnMub25SZXN1bWUoKSk7XG4gICAgdGhpcy5idG5QYXVzZUxhYi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuaGFuZGxlcnMub25PcGVuTGFiRnJvbVBhdXNlKCkpO1xuICAgIHRoaXMuYnRuUGF1c2VSZXN0YXJ0LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5oYW5kbGVycy5vblJlc3RhcnRXYXZlKCkpO1xuICAgIHRoaXMuYnRuUGF1c2VNdXRlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgY29uc3QgbXV0ZWQgPSB0aGlzLmhhbmRsZXJzLm9uVG9nZ2xlTXV0ZSgpO1xuICAgICAgdGhpcy51cGRhdGVNdXRlTGFiZWwobXV0ZWQpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5zZXR1cFRvdWNoQ29udHJvbHMoKTtcbiAgfVxuXG4gIHB1YmxpYyBzZXRSZWFkeSgpOiB2b2lkIHtcbiAgICB0aGlzLmJ0blN0YXJ0LmRpc2FibGVkID0gZmFsc2U7XG4gIH1cblxuICBwdWJsaWMgdXBkYXRlTXV0ZUxhYmVsKG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy5idG5QYXVzZU11dGUudGV4dENvbnRlbnQgPSBtdXRlZCA/ICdTT1VORDogT0ZGJyA6ICdTT1VORDogT04nO1xuICB9XG5cbiAgcHVibGljIHNob3dUaXRsZSgpOiB2b2lkIHtcbiAgICB0aGlzLnRpdGxlT3ZlcmxheS5jbGFzc0xpc3QucmVtb3ZlKCd1aS1oaWRkZW4nKTtcbiAgICB0aGlzLnVwZ3JhZGVPdmVybGF5LmNsYXNzTGlzdC5hZGQoJ3VpLWhpZGRlbicpO1xuICAgIHRoaXMucGF1c2VPdmVybGF5LmNsYXNzTGlzdC5hZGQoJ3VpLWhpZGRlbicpO1xuICAgIHRoaXMuc2V0VG91Y2hWaXNpYmxlKGZhbHNlKTtcbiAgfVxuXG4gIHB1YmxpYyBzaG93UGxheWluZygpOiB2b2lkIHtcbiAgICB0aGlzLnRpdGxlT3ZlcmxheS5jbGFzc0xpc3QuYWRkKCd1aS1oaWRkZW4nKTtcbiAgICB0aGlzLnVwZ3JhZGVPdmVybGF5LmNsYXNzTGlzdC5hZGQoJ3VpLWhpZGRlbicpO1xuICAgIHRoaXMucGF1c2VPdmVybGF5LmNsYXNzTGlzdC5hZGQoJ3VpLWhpZGRlbicpO1xuICAgIHRoaXMuc2V0VG91Y2hWaXNpYmxlKHRoaXMuaXNDb2Fyc2VQb2ludGVyKTtcbiAgfVxuXG4gIHB1YmxpYyBzaG93UGF1c2UobXV0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLnVwZGF0ZU11dGVMYWJlbChtdXRlZCk7XG4gICAgdGhpcy5wYXVzZU92ZXJsYXkuY2xhc3NMaXN0LnJlbW92ZSgndWktaGlkZGVuJyk7XG4gICAgdGhpcy51cGdyYWRlT3ZlcmxheS5jbGFzc0xpc3QuYWRkKCd1aS1oaWRkZW4nKTtcbiAgICB0aGlzLnNldFRvdWNoVmlzaWJsZShmYWxzZSk7XG4gIH1cblxuICBwdWJsaWMgc2hvd1VwZ3JhZGVMYWIoXG4gICAgc2F2ZTogU2F2ZURhdGEsXG4gICAgb3B0czogeyB3YXZlQ2xlYXJlZDogYm9vbGVhbjsgd2F2ZTogbnVtYmVyOyBzY29yZTogbnVtYmVyIH1cbiAgKTogdm9pZCB7XG4gICAgdGhpcy50aXRsZU92ZXJsYXkuY2xhc3NMaXN0LmFkZCgndWktaGlkZGVuJyk7XG4gICAgdGhpcy5wYXVzZU92ZXJsYXkuY2xhc3NMaXN0LmFkZCgndWktaGlkZGVuJyk7XG4gICAgdGhpcy51cGdyYWRlT3ZlcmxheS5jbGFzc0xpc3QucmVtb3ZlKCd1aS1oaWRkZW4nKTtcbiAgICB0aGlzLnNldFRvdWNoVmlzaWJsZShmYWxzZSk7XG5cbiAgICB0aGlzLmxhYlRpdGxlLnRleHRDb250ZW50ID0gb3B0cy53YXZlQ2xlYXJlZFxuICAgICAgPyBgV0FWRSAke29wdHMud2F2ZX0gQ0xFQVJFRCBcdTIwMTQgVVBHUkFERSBMQUJgXG4gICAgICA6ICdMWU1QSCBOT0RFIFVQR1JBREUgTEFCJztcbiAgICB0aGlzLmxhYlN1YnRpdGxlLnRleHRDb250ZW50ID0gb3B0cy53YXZlQ2xlYXJlZFxuICAgICAgPyAnQWRhcHRpdmUgaW1tdW5pdHkgYWN0aXZhdGVkISBVcGdyYWRlIHlvdXIgRGVuZHJpdGljIENlbGwgZm9yIHRoZSBuZXh0IG91dGJyZWFrLidcbiAgICAgIDogJ1NwZW5kIEludGVsIFBvaW50cyBvbiBwYXRod2F5IHN1cmdlcyBhbmQgY291cmllciBlZmZpY2llbmN5IHVwZ3JhZGVzLic7XG4gICAgdGhpcy5sYWJTdGF0cy50ZXh0Q29udGVudCA9IGBTY29yZTogJHtvcHRzLnNjb3JlLnRvTG9jYWxlU3RyaW5nKCl9IFx1MjAyMiBCZXN0IFdhdmU6ICR7c2F2ZS5iZXN0V2F2ZX1gO1xuICAgIHRoaXMuYnRuTGFiQ29udGludWUudGV4dENvbnRlbnQgPSBvcHRzLndhdmVDbGVhcmVkID8gYFNUQVJUIFdBVkUgJHtvcHRzLndhdmUgKyAxfWAgOiAnUkVTVU1FIFJVTic7XG4gICAgdGhpcy5yZW5kZXJVcGdyYWRlcyhzYXZlKTtcbiAgfVxuXG4gIHB1YmxpYyByZW5kZXJVcGdyYWRlcyhzYXZlOiBTYXZlRGF0YSk6IHZvaWQge1xuICAgIHRoaXMubGFiSW50ZWwudGV4dENvbnRlbnQgPSBTdHJpbmcoc2F2ZS5pbnRlbCk7XG4gICAgdGhpcy51cGdyYWRlR3JpZC5pbm5lckhUTUwgPSAnJztcblxuICAgIGZvciAoY29uc3QgZGVmIG9mIFVQR1JBREVfQ0FUQUxPRykge1xuICAgICAgY29uc3QgbHZsID0gc2F2ZS51cGdyYWRlc1tkZWYuaWRdO1xuICAgICAgY29uc3QgbWF4ZWQgPSBsdmwgPj0gZGVmLm1heExldmVsO1xuICAgICAgY29uc3QgY29zdCA9IGdldFVwZ3JhZGVDb3N0KGRlZiwgbHZsKTtcbiAgICAgIGNvbnN0IGNhbkFmZm9yZCA9ICFtYXhlZCAmJiBzYXZlLmludGVsID49IGNvc3Q7XG5cbiAgICAgIGNvbnN0IGNhcmQgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICAgIGNhcmQuY2xhc3NOYW1lID0gJ3VwZ3JhZGUtY2FyZCc7XG5cbiAgICAgIGNvbnN0IHRvcCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgICAgdG9wLmNsYXNzTmFtZSA9ICd1cGdyYWRlLWNhcmQtdG9wJztcbiAgICAgIGNvbnN0IG5hbWVFbCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgICAgbmFtZUVsLmNsYXNzTmFtZSA9ICd1cGdyYWRlLW5hbWUnO1xuICAgICAgbmFtZUVsLnRleHRDb250ZW50ID0gZGVmLm5hbWU7XG4gICAgICBjb25zdCBsdmxFbCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgICAgbHZsRWwuY2xhc3NOYW1lID0gJ3VwZ3JhZGUtbHZsJztcbiAgICAgIGx2bEVsLnRleHRDb250ZW50ID0gbWF4ZWQgPyAnTUFYJyA6IGBMViAke2x2bH0vJHtkZWYubWF4TGV2ZWx9YDtcbiAgICAgIHRvcC5hcHBlbmQobmFtZUVsLCBsdmxFbCk7XG5cbiAgICAgIGNvbnN0IGRlc2NFbCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgICAgZGVzY0VsLmNsYXNzTmFtZSA9ICd1cGdyYWRlLWRlc2MnO1xuICAgICAgZGVzY0VsLnRleHRDb250ZW50ID0gZGVmLmRlc2NyaXB0aW9uO1xuXG4gICAgICBjb25zdCBwaXBzID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgICBwaXBzLmNsYXNzTmFtZSA9ICd1cGdyYWRlLXBpcHMnO1xuICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBkZWYubWF4TGV2ZWw7IGkrKykge1xuICAgICAgICBjb25zdCBwaXAgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICAgICAgcGlwLmNsYXNzTmFtZSA9IGkgPCBsdmwgPyAncGlwIGZpbGxlZCcgOiAncGlwJztcbiAgICAgICAgcGlwcy5hcHBlbmRDaGlsZChwaXApO1xuICAgICAgfVxuXG4gICAgICBjb25zdCBidG4gPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdidXR0b24nKTtcbiAgICAgIGJ0bi50eXBlID0gJ2J1dHRvbic7XG4gICAgICBidG4uY2xhc3NOYW1lID0gJ2J0bi1idXknO1xuICAgICAgYnRuLmRpc2FibGVkID0gIWNhbkFmZm9yZDtcbiAgICAgIGJ0bi50ZXh0Q29udGVudCA9IG1heGVkID8gJ01BWEVEIE9VVCcgOiBgVVBHUkFERSAoJHtjb3N0fSBJTlRFTClgO1xuICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5oYW5kbGVycy5vbkJ1eVVwZ3JhZGUoZGVmLmlkKSk7XG5cbiAgICAgIGNhcmQuYXBwZW5kKHRvcCwgZGVzY0VsLCBwaXBzLCBidG4pO1xuICAgICAgdGhpcy51cGdyYWRlR3JpZC5hcHBlbmRDaGlsZChjYXJkKTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgZmxhc2hSZXNldChkdXJhdGlvbk1zID0gNTAwKTogdm9pZCB7XG4gICAgdGhpcy5yZXNldEZsYXNoLmNsYXNzTGlzdC5hZGQoJ2FjdGl2ZScpO1xuICAgIGlmICh0aGlzLnJlc2V0VGltZXIgIT09IG51bGwpIHtcbiAgICAgIHdpbmRvdy5jbGVhclRpbWVvdXQodGhpcy5yZXNldFRpbWVyKTtcbiAgICB9XG4gICAgdGhpcy5yZXNldFRpbWVyID0gd2luZG93LnNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgdGhpcy5yZXNldEZsYXNoLmNsYXNzTGlzdC5yZW1vdmUoJ2FjdGl2ZScpO1xuICAgICAgdGhpcy5yZXNldFRpbWVyID0gbnVsbDtcbiAgICB9LCBkdXJhdGlvbk1zKTtcbiAgfVxuXG4gIHB1YmxpYyBzZXRUb3VjaFZpc2libGUodmlzaWJsZTogYm9vbGVhbik6IHZvaWQge1xuICAgIGlmICh2aXNpYmxlKSB7XG4gICAgICB0aGlzLnRvdWNoQ29udHJvbHMuY2xhc3NMaXN0LnJlbW92ZSgndWktaGlkZGVuJyk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMudG91Y2hDb250cm9scy5jbGFzc0xpc3QuYWRkKCd1aS1oaWRkZW4nKTtcbiAgICAgIHRoaXMucmVzZXRTdGljaygpO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBjb25zdW1lVG91Y2hEYXNoKCk6IGJvb2xlYW4ge1xuICAgIGlmICh0aGlzLnRvdWNoLmRhc2hQcmVzc2VkKSB7XG4gICAgICB0aGlzLnRvdWNoLmRhc2hQcmVzc2VkID0gZmFsc2U7XG4gICAgICByZXR1cm4gdHJ1ZTtcbiAgICB9XG4gICAgcmV0dXJuIGZhbHNlO1xuICB9XG5cbiAgcHJpdmF0ZSByZXNldFN0aWNrKCk6IHZvaWQge1xuICAgIHRoaXMuYWN0aXZlVG91Y2hJZCA9IG51bGw7XG4gICAgdGhpcy50b3VjaC5tb3ZlWCA9IDA7XG4gICAgdGhpcy50b3VjaC5tb3ZlWSA9IDA7XG4gICAgdGhpcy5zdGlja0Jhc2Uuc3R5bGUuZGlzcGxheSA9ICdub25lJztcbiAgICB0aGlzLnN0aWNrS25vYi5zdHlsZS5sZWZ0ID0gJzUwJSc7XG4gICAgdGhpcy5zdGlja0tub2Iuc3R5bGUudG9wID0gJzUwJSc7XG4gIH1cblxuICBwcml2YXRlIHNldHVwVG91Y2hDb250cm9scygpOiB2b2lkIHtcbiAgICBjb25zdCBtYXhSYWRpdXMgPSA0MjtcblxuICAgIHRoaXMuc3RpY2tab25lLmFkZEV2ZW50TGlzdGVuZXIoXG4gICAgICAncG9pbnRlcmRvd24nLFxuICAgICAgKGUpID0+IHtcbiAgICAgICAgdGhpcy5pc0NvYXJzZVBvaW50ZXIgPSB0cnVlO1xuICAgICAgICBpZiAodGhpcy5hY3RpdmVUb3VjaElkICE9PSBudWxsKSByZXR1cm47XG4gICAgICAgIHRoaXMuYWN0aXZlVG91Y2hJZCA9IGUucG9pbnRlcklkO1xuICAgICAgICB0aGlzLnN0aWNrWm9uZS5zZXRQb2ludGVyQ2FwdHVyZShlLnBvaW50ZXJJZCk7XG4gICAgICAgIHRoaXMuc3RpY2tPcmlnaW5YID0gZS5jbGllbnRYO1xuICAgICAgICB0aGlzLnN0aWNrT3JpZ2luWSA9IGUuY2xpZW50WTtcbiAgICAgICAgdGhpcy5zdGlja0Jhc2Uuc3R5bGUubGVmdCA9IGAke2UuY2xpZW50WH1weGA7XG4gICAgICAgIHRoaXMuc3RpY2tCYXNlLnN0eWxlLnRvcCA9IGAke2UuY2xpZW50WX1weGA7XG4gICAgICAgIHRoaXMuc3RpY2tCYXNlLnN0eWxlLmRpc3BsYXkgPSAnYmxvY2snO1xuICAgICAgICB0aGlzLnN0aWNrS25vYi5zdHlsZS5sZWZ0ID0gJzUwJSc7XG4gICAgICAgIHRoaXMuc3RpY2tLbm9iLnN0eWxlLnRvcCA9ICc1MCUnO1xuICAgICAgfSxcbiAgICAgIHsgcGFzc2l2ZTogdHJ1ZSB9XG4gICAgKTtcblxuICAgIHRoaXMuc3RpY2tab25lLmFkZEV2ZW50TGlzdGVuZXIoXG4gICAgICAncG9pbnRlcm1vdmUnLFxuICAgICAgKGUpID0+IHtcbiAgICAgICAgaWYgKGUucG9pbnRlcklkICE9PSB0aGlzLmFjdGl2ZVRvdWNoSWQpIHJldHVybjtcbiAgICAgICAgY29uc3QgZHggPSBlLmNsaWVudFggLSB0aGlzLnN0aWNrT3JpZ2luWDtcbiAgICAgICAgY29uc3QgZHkgPSBlLmNsaWVudFkgLSB0aGlzLnN0aWNrT3JpZ2luWTtcbiAgICAgICAgY29uc3QgZGlzdCA9IE1hdGguaHlwb3QoZHgsIGR5KTtcbiAgICAgICAgY29uc3QgY2xhbXBlZCA9IE1hdGgubWluKGRpc3QsIG1heFJhZGl1cyk7XG4gICAgICAgIGNvbnN0IGFuZ2xlID0gTWF0aC5hdGFuMihkeSwgZHgpO1xuICAgICAgICBjb25zdCBveCA9IGRpc3QgPiAwLjAwMSA/IE1hdGguY29zKGFuZ2xlKSAqIGNsYW1wZWQgOiAwO1xuICAgICAgICBjb25zdCBveSA9IGRpc3QgPiAwLjAwMSA/IE1hdGguc2luKGFuZ2xlKSAqIGNsYW1wZWQgOiAwO1xuICAgICAgICB0aGlzLnRvdWNoLm1vdmVYID0gb3ggLyBtYXhSYWRpdXM7XG4gICAgICAgIHRoaXMudG91Y2gubW92ZVkgPSBveSAvIG1heFJhZGl1cztcbiAgICAgICAgdGhpcy5zdGlja0tub2Iuc3R5bGUubGVmdCA9IGAkezU0ICsgb3h9cHhgO1xuICAgICAgICB0aGlzLnN0aWNrS25vYi5zdHlsZS50b3AgPSBgJHs1NCArIG95fXB4YDtcbiAgICAgIH0sXG4gICAgICB7IHBhc3NpdmU6IHRydWUgfVxuICAgICk7XG5cbiAgICBjb25zdCBlbmRTdGljayA9IChlOiBQb2ludGVyRXZlbnQpID0+IHtcbiAgICAgIGlmIChlLnBvaW50ZXJJZCAhPT0gdGhpcy5hY3RpdmVUb3VjaElkKSByZXR1cm47XG4gICAgICB0aGlzLnJlc2V0U3RpY2soKTtcbiAgICB9O1xuICAgIHRoaXMuc3RpY2tab25lLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJ1cCcsIGVuZFN0aWNrKTtcbiAgICB0aGlzLnN0aWNrWm9uZS5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyY2FuY2VsJywgZW5kU3RpY2spO1xuXG4gICAgdGhpcy5kYXNoQnRuLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgKGUpID0+IHtcbiAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgIHRoaXMudG91Y2guZGFzaFByZXNzZWQgPSB0cnVlO1xuICAgIH0pO1xuICB9XG59XG4iXSwKICAibWFwcGluZ3MiOiAiOzs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7OztBQUFBO0FBQUE7QUFBQSxhQUFPLFVBQVUsV0FBVztBQUFBO0FBQUE7OztBQ0E1QixNQUFBQSxpQkFBbUI7OztBQ0FuQixzQkFBbUI7OztBQzREbkIsTUFBTSwwQkFBMEI7QUFHaEMsTUFBTSxtQkFBbUIsb0JBQUksUUFBMkI7QUFFeEQsV0FBUyxnQkFBOEM7QUFDckQsV0FBUSxXQUErQztBQUFBLEVBQ3pEO0FBRUEsV0FBUyxnQkFDUCxTQUNBLElBQ1k7QUFDWixRQUFJLGlCQUFpQixJQUFJLE9BQU8sR0FBRztBQUNqQyxhQUFPLFFBQVEsT0FBTyxJQUFJLE1BQU0sd0JBQXdCLENBQUM7QUFBQSxJQUMzRDtBQUNBLFdBQU8sSUFBSSxRQUFXLENBQUMsU0FBUyxXQUFXO0FBQ3pDLFVBQUksVUFBVTtBQUNkLFlBQU0sUUFBUSxXQUFXLE1BQU07QUFDN0IsWUFBSSxRQUFTO0FBQ2Isa0JBQVU7QUFDVix5QkFBaUIsSUFBSSxPQUFPO0FBQzVCLGdCQUFRO0FBQUEsVUFDTjtBQUFBLFFBQ0Y7QUFDQSxlQUFPLElBQUksTUFBTSx3QkFBd0IsQ0FBQztBQUFBLE1BQzVDLEdBQUcsdUJBQXVCO0FBRTFCLGNBQVEsUUFBUSxFQUNiLEtBQUssRUFBRSxFQUNQO0FBQUEsUUFDQyxDQUFDLFVBQVU7QUFDVCx1QkFBYSxLQUFLO0FBQ2xCLGNBQUksQ0FBQyxTQUFTO0FBQ1osc0JBQVU7QUFDVixvQkFBUSxLQUFLO0FBQUEsVUFDZjtBQUFBLFFBQ0Y7QUFBQSxRQUNBLENBQUMsUUFBUTtBQUNQLHVCQUFhLEtBQUs7QUFDbEIsY0FBSSxDQUFDLFNBQVM7QUFDWixzQkFBVTtBQUNWLG1CQUFPLEdBQUc7QUFBQSxVQUNaO0FBQUEsUUFDRjtBQUFBLE1BQ0Y7QUFBQSxJQUNKLENBQUM7QUFBQSxFQUNIO0FBRUEsV0FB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
