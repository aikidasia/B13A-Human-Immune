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

  // ../tmp/pf-build-phaser-shim-Jsz9aF/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-Jsz9aF/phaser-global-shim.cjs"(exports, module) {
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
  var GameAudio = class {
    manager;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.manager = createAudio({
        bgmVolume: 0.32,
        sfxVolume: 0.72,
        muteStorageKey: "lymph_node_matchmaker_muted",
        defaultSfxMinGapMs: 45
      });
    }
    async preload() {
      if (this.loaded) return;
      this.loaded = true;
      await this.manager.load({
        bgm: "assets/audio/bgm_lymph_node.mp3",
        click: "assets/audio/sfx_click.wav",
        lock: "assets/audio/sfx_lock.wav",
        activate: "assets/audio/sfx_activate.wav",
        clonal: "assets/audio/sfx_clonal.wav",
        error: "assets/audio/sfx_error.wav",
        divert: "assets/audio/sfx_divert.wav",
        zap: "assets/audio/sfx_zap.wav",
        wave: "assets/audio/sfx_wave.wav"
      });
    }
    unlockAndStartBgm() {
      this.manager.unlock();
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.manager.playBgm("bgm", { loop: true, volume: 0.32, fadeMs: 600 });
      }
    }
    play(key, opts) {
      this.manager.playSfx(key, opts);
    }
    toggleMute() {
      return this.manager.toggleMute();
    }
    isMuted() {
      return this.manager.isMuted();
    }
  };
  var gameAudio = new GameAudio();

  // src/config.ts
  var PALETTE = {
    bgDeep: 265494,
    panelBg: 530984,
    panelBorder: 1460838,
    laneBg: 464676,
    laneBorder: 1260887,
    laneClog: 16751872,
    danger: 16726876,
    dangerCss: "#ff3b5c",
    success: 5046152,
    successCss: "#4cff88",
    textPrimary: "#e6fbff",
    textMuted: "#7eb7cc",
    gold: 16765255,
    goldCss: "#ffd147",
    helperT: 6485247
  };
  var RECEPTOR_COLORS = {
    cyan: { hex: 62975, css: "#00f5ff", darkHex: 18775, label: "CYAN" },
    magenta: { hex: 16726228, css: "#ff38d4", darkHex: 5704263, label: "MAGENTA" },
    lime: { hex: 6618951, css: "#64ff47", darkHex: 1659408, label: "LIME" },
    amber: { hex: 16758784, css: "#ffb800", darkHex: 6045184, label: "AMBER" }
  };
  var RECEPTOR_SHAPES = {
    triangle: { label: "DELTA", code: "TRI" },
    hexagon: { label: "HEX", code: "HEX" },
    diamond: { label: "RHOMBUS", code: "DIA" },
    crescent: { label: "CRESCENT", code: "ARC" },
    star: { label: "SPIKE", code: "STR" }
  };
  var PATHOGEN_PREFIXES = [
    "V-CAPSID",
    "BAC-SPIKE",
    "EXO-TOXIN",
    "RHINO-RNA",
    "MYCO-COAT",
    "HELIX-B7",
    "CYTO-RIFT"
  ];
  var WAVE_CONFIGS = [
    {
      wave: 1,
      title: "INITIAL INFILTRATION",
      targetClears: 3,
      conveyorSpeed: 0.145,
      spawnInterval: 1.45,
      breachSeconds: 26,
      shapes: ["triangle", "hexagon", "diamond"],
      colors: ["cyan", "magenta"],
      matchBias: 0.42
    },
    {
      wave: 2,
      title: "VARIANT MUTATION",
      targetClears: 4,
      conveyorSpeed: 0.175,
      spawnInterval: 1.25,
      breachSeconds: 23,
      shapes: ["triangle", "hexagon", "diamond", "crescent"],
      colors: ["cyan", "magenta", "lime"],
      matchBias: 0.36
    },
    {
      wave: 3,
      title: "LYMPHATIC SURGE",
      targetClears: 5,
      conveyorSpeed: 0.205,
      spawnInterval: 1.08,
      breachSeconds: 21,
      shapes: ["triangle", "hexagon", "diamond", "crescent"],
      colors: ["cyan", "magenta", "lime", "amber"],
      matchBias: 0.33
    },
    {
      wave: 4,
      title: "ANTIGEN STORM",
      targetClears: 6,
      conveyorSpeed: 0.235,
      spawnInterval: 0.94,
      breachSeconds: 19,
      shapes: ["triangle", "hexagon", "diamond", "crescent", "star"],
      colors: ["cyan", "magenta", "lime", "amber"],
      matchBias: 0.31
    },
    {
      wave: 5,
      title: "APEX OUTBREAK",
      targetClears: 7,
      conveyorSpeed: 0.265,
      spawnInterval: 0.84,
      breachSeconds: 17.5,
      shapes: ["triangle", "hexagon", "diamond", "crescent", "star"],
      colors: ["cyan", "magenta", "lime", "amber"],
      matchBias: 0.3
    }
  ];
  var GAME_CONSTANTS = {
    LANE_COUNT: 3,
    MAX_INTEGRITY: 100,
    AUTOIMMUNE_PENALTY: 20,
    BREACH_PENALTY: 20,
    ZAP_COST: 50,
    MAX_ENERGY: 100,
    MATCH_ENERGY_GAIN: 25,
    DIVERT_ENERGY_GAIN: 6,
    MAX_CLOG_PER_LANE: 3,
    CELL_SPACING_NORM: 0.17
  };
  var DEFAULT_SAVE = {
    schemaVersion: 1,
    bestScore: 0,
    bestWave: 1,
    totalClones: 0
  };

  // src/layout.ts
  function computeLayout(w, h) {
    const safeW = Math.max(360, w);
    const safeH = Math.max(320, h);
    const compact = safeH < 460 || safeW < 900;
    const pad = compact ? 10 : 16;
    const hudH = compact ? 42 : 54;
    const gap = compact ? 8 : 14;
    const hud = {
      x: pad,
      y: pad,
      w: safeW - pad * 2,
      h: hudH
    };
    const btnSize = compact ? 34 : 40;
    const btnPause = {
      x: hud.x + hud.w - btnSize - 4,
      y: hud.y + (hud.h - btnSize) / 2,
      w: btnSize,
      h: btnSize
    };
    const btnMute = {
      x: btnPause.x - btnSize - 6,
      y: btnPause.y,
      w: btnSize,
      h: btnSize
    };
    const mainY = hud.y + hud.h + gap;
    const mainH = Math.max(220, safeH - mainY - pad);
    const mainW = safeW - pad * 2;
    const scannerW = Math.round(Math.max(165, Math.min(265, mainW * 0.235)));
    const gateW = Math.round(Math.max(185, Math.min(285, mainW * 0.255)));
    const lanesW = Math.max(180, mainW - scannerW - gateW - gap * 2);
    const scanner = { x: pad, y: mainY, w: scannerW, h: mainH };
    const lanesArea = { x: scanner.x + scanner.w + gap, y: mainY, w: lanesW, h: mainH };
    const gate = { x: lanesArea.x + lanesArea.w + gap, y: mainY, w: gateW, h: mainH };
    const scannerHeaderH = compact ? 24 : 34;
    const nextBoxH = compact ? 52 : 76;
    const breachH = compact ? 22 : 30;
    const nextBox = {
      x: scanner.x + 10,
      y: scanner.y + scanner.h - nextBoxH - 10,
      w: scanner.w - 20,
      h: nextBoxH
    };
    const breachBar = {
      x: scanner.x + 12,
      y: nextBox.y - breachH - 10,
      w: scanner.w - 24,
      h: compact ? 10 : 14
    };
    const blueprintSpaceTop = scanner.y + scannerHeaderH;
    const blueprintSpaceBottom = breachBar.y - (compact ? 24 : 34);
    const blueprintSpaceH = Math.max(70, blueprintSpaceBottom - blueprintSpaceTop);
    const scannerCenterX = scanner.x + scanner.w / 2;
    const scannerCenterY = blueprintSpaceTop + blueprintSpaceH * 0.5;
    const scannerRadius = Math.max(26, Math.min(scanner.w * 0.31, blueprintSpaceH * 0.42));
    const laneHeaderH = compact ? 22 : 30;
    const laneGap = compact ? 8 : 12;
    const usableLaneH = mainH - laneHeaderH - laneGap * 2;
    const singleLaneH = Math.max(54, Math.floor(usableLaneH / 3));
    const divertW = Math.max(46, Math.min(64, Math.round(lanesW * 0.14)));
    const lanes = [];
    for (let i = 0; i < 3; i++) {
      const ly = lanesArea.y + laneHeaderH + i * (singleLaneH + laneGap);
      const trackW = lanesArea.w - divertW - 6;
      const track = { x: lanesArea.x, y: ly, w: trackW, h: singleLaneH };
      const divertBtn = {
        x: track.x + track.w + 6,
        y: ly,
        w: divertW,
        h: singleLaneH
      };
      const cellRadius = Math.max(18, Math.min(31, singleLaneH * 0.34));
      lanes.push({
        index: i,
        track,
        divertBtn,
        centerY: ly + singleLaneH / 2,
        spawnX: track.x + cellRadius + 6,
        gateX: track.x + track.w - cellRadius - 10,
        cellRadius
      });
    }
    const gatePad = compact ? 8 : 12;
    const btnGap = compact ? 6 : 8;
    const btnH = compact ? Math.max(34, Math.floor(mainH * 0.145)) : Math.max(44, Math.floor(mainH * 0.115));
    const btnZap = {
      x: gate.x + gatePad,
      y: gate.y + gate.h - gatePad - btnH,
      w: gate.w - gatePad * 2,
      h: btnH
    };
    const btnAbort = {
      x: gate.x + gatePad,
      y: btnZap.y - btnGap - btnH,
      w: gate.w - gatePad * 2,
      h: btnH
    };
    const btnCoStim = {
      x: gate.x + gatePad,
      y: btnAbort.y - btnGap - btnH,
      w: gate.w - gatePad * 2,
      h: btnH
    };
    const gateHeaderH = compact ? 24 : 32;
    const chamberTop = gate.y + gateHeaderH + (compact ? 14 : 20);
    const chamberBottom = btnCoStim.y - (compact ? 18 : 26);
    const chamberH = Math.max(70, chamberBottom - chamberTop);
    const chamberCenterX = gate.x + gate.w / 2;
    const chamberCenterY = chamberTop + chamberH * 0.6;
    const chamberRadius = Math.max(22, Math.min(gate.w * 0.24, chamberH * 0.33));
    const helperStartY = chamberTop + Math.max(16, chamberH * 0.16);
    const helperDockedY = chamberCenterY - chamberRadius * 1.18;
    return {
      w: safeW,
      h: safeH,
      compact,
      pad,
      hud,
      scanner,
      scannerCenterX,
      scannerCenterY,
      scannerRadius,
      breachBar,
      nextBox,
      lanesArea,
      lanes,
      gate,
      chamberCenterX,
      chamberCenterY,
      chamberRadius,
      helperStartY,
      helperDockedY,
      btnCoStim,
      btnAbort,
      btnZap,
      btnMute,
      btnPause
    };
  }
  function pointInRect(px, py, r) {
    return px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h;
  }

  // src/vectorRenderer.ts
  function drawReceptorShape(g, shape, color, cx, cy, radius, options) {
    const palette = RECEPTOR_COLORS[color];
    const alpha = options?.alpha ?? 1;
    const hollow = options?.hollow ?? false;
    const glow = options?.glow ?? true;
    const rot = options?.rotation ?? 0;
    if (glow) {
      drawShapePath(g, shape, cx, cy, radius * 1.18, rot);
      g.lineStyle(Math.max(4, radius * 0.28), palette.hex, 0.22 * alpha);
      g.strokePath();
    }
    drawShapePath(g, shape, cx, cy, radius, rot);
    if (hollow) {
      g.fillStyle(palette.darkHex, 0.45 * alpha);
      g.fillPath();
      g.lineStyle(Math.max(2.5, radius * 0.14), palette.hex, alpha);
      g.strokePath();
    } else {
      g.fillStyle(palette.hex, 0.26 * alpha);
      g.fillPath();
      g.lineStyle(Math.max(2.5, radius * 0.14), palette.hex, alpha);
      g.strokePath();
      if (shape !== "crescent") {
        drawShapePath(g, shape, cx, cy, radius * 0.62, rot);
        g.lineStyle(Math.max(1.2, radius * 0.07), 16777215, 0.72 * alpha);
        g.strokePath();
      }
    }
  }
  function drawShapePath(g, shape, cx, cy, r, rot) {
    g.beginPath();
    if (shape === "triangle") {
      for (let i = 0; i < 3; i++) {
        const a = rot - Math.PI / 2 + i * Math.PI * 2 / 3;
        const x = cx + Math.cos(a) * r;
        const y = cy + Math.sin(a) * r;
        if (i === 0) g.moveTo(x, y);
        else g.lineTo(x, y);
      }
      g.closePath();
    } else if (shape === "hexagon") {
      for (let i = 0; i < 6; i++) {
        const a = rot + i * Math.PI / 3;
        const x = cx + Math.cos(a) * r;
        const y = cy + Math.sin(a) * r;
        if (i === 0) g.moveTo(x, y);
        else g.lineTo(x, y);
      }
      g.closePath();
    } else if (shape === "diamond") {
      const pts = [
        { x: 0, y: -r * 1.12 },
        { x: r * 0.85, y: 0 },
        { x: 0, y: r * 1.12 },
        { x: -r * 0.85, y: 0 }
      ];
      pts.forEach((p, idx) => {
        const rx = cx + p.x * Math.cos(rot) - p.y * Math.sin(rot);
        const ry = cy + p.x * Math.sin(rot) + p.y * Math.cos(rot);
        if (idx === 0) g.moveTo(rx, ry);
        else g.lineTo(rx, ry);
      });
      g.closePath();
    } else if (shape === "crescent") {
      const outerSteps = 12;
      const startA = rot - Math.PI * 0.72;
      const endA = rot + Math.PI * 0.72;
      for (let i = 0; i <= outerSteps; i++) {
        const t = i / outerSteps;
        const a = startA + (endA - startA) * t;
        const x = cx + Math.cos(a) * r;
        const y = cy + Math.sin(a) * r;
        if (i === 0) g.moveTo(x, y);
        else g.lineTo(x, y);
      }
      const innerSteps = 10;
      const offsetX = Math.cos(rot) * r * 0.42;
      const offsetY = Math.sin(rot) * r * 0.42;
      for (let i = innerSteps; i >= 0; i--) {
        const t = i / innerSteps;
        const a = startA + (endA - startA) * t;
        const x = cx + offsetX + Math.cos(a) * (r * 0.72);
        const y = cy + offsetY + Math.sin(a) * (r * 0.72);
        g.lineTo(x, y);
      }
      g.closePath();
    } else {
      const spikes = 5;
      for (let i = 0; i < spikes * 2; i++) {
        const rad = i % 2 === 0 ? r * 1.08 : r * 0.48;
        const a = rot - Math.PI / 2 + i * Math.PI / spikes;
        const x = cx + Math.cos(a) * rad;
        const y = cy + Math.sin(a) * rad;
        if (i === 0) g.moveTo(x, y);
        else g.lineTo(x, y);
      }
      g.closePath();
    }
  }
  function drawImmuneCell(g, cx, cy, radius, kind, shape, color, options) {
    const palette = RECEPTOR_COLORS[color];
    const alpha = options?.alpha ?? 1;
    const pulse = options?.pulse ?? 0;
    const highlighted = options?.highlighted ?? false;
    const clogged = options?.clogged ?? false;
    if (highlighted) {
      g.lineStyle(3, 16777215, 0.9 * alpha);
      g.strokeCircle(cx, cy, radius * (1.24 + Math.sin(pulse * 6) * 0.04));
      g.lineStyle(6, palette.hex, 0.25 * alpha);
      g.strokeCircle(cx, cy, radius * 1.32);
    } else if (clogged) {
      g.lineStyle(2.5, 16751872, (0.55 + 0.35 * Math.sin(pulse * 8)) * alpha);
      g.strokeCircle(cx, cy, radius * 1.18);
    }
    g.fillStyle(465706, 0.92 * alpha);
    g.fillCircle(cx, cy, radius);
    g.lineStyle(2.2, palette.hex, 0.85 * alpha);
    g.strokeCircle(cx, cy, radius);
    g.lineStyle(2.5, palette.hex, 0.9 * alpha);
    g.beginPath();
    g.moveTo(cx + radius * 0.82, cy - radius * 0.16);
    g.lineTo(cx + radius * 1.14, cy - radius * 0.28);
    g.moveTo(cx + radius * 0.82, cy + radius * 0.16);
    g.lineTo(cx + radius * 1.14, cy + radius * 0.28);
    g.strokePath();
    g.fillStyle(palette.darkHex, 0.55 * alpha);
    g.fillCircle(cx, cy, radius * 0.78);
    drawReceptorShape(g, shape, color, cx, cy, radius * 0.54, {
      glow: true,
      alpha
    });
    const badgeColor = kind === "B-Cell" ? 62975 : 16765255;
    g.fillStyle(badgeColor, 0.95 * alpha);
    g.fillCircle(cx - radius * 0.82, cy, Math.max(3.5, radius * 0.16));
  }
  function drawAntigenBlueprint(g, cx, cy, radius, shape, color, timeSec, dangerRatio) {
    const palette = RECEPTOR_COLORS[color];
    const spikes = 12;
    const spin = timeSec * 0.45;
    if (dangerRatio > 0.65) {
      const blink = 0.22 + 0.22 * Math.sin(timeSec * 12);
      g.fillStyle(16726876, blink);
      g.fillCircle(cx, cy, radius * 1.25);
    }
    g.lineStyle(2, palette.hex, 0.55);
    for (let i = 0; i < spikes; i++) {
      const a = spin + i * Math.PI * 2 / spikes;
      const x1 = cx + Math.cos(a) * (radius * 0.86);
      const y1 = cy + Math.sin(a) * (radius * 0.86);
      const x2 = cx + Math.cos(a) * (radius * 1.12);
      const y2 = cy + Math.sin(a) * (radius * 1.12);
      g.beginPath();
      g.moveTo(x1, y1);
      g.lineTo(x2, y2);
      g.strokePath();
      g.fillStyle(palette.hex, 0.85);
      g.fillCircle(x2, y2, Math.max(2.5, radius * 0.065));
    }
    g.fillStyle(332317, 0.95);
    g.fillCircle(cx, cy, radius * 0.88);
    g.lineStyle(2.5, palette.hex, 0.85);
    g.strokeCircle(cx, cy, radius * 0.88);
    drawReceptorShape(g, shape, color, cx, cy, radius * 0.54, {
      hollow: true,
      glow: true
    });
  }
  function drawHelperTCell(g, cx, cy, radius, active, timeSec) {
    const glowColor = active ? 5046152 : 3894405;
    const pulse = active ? 1 + 0.08 * Math.sin(timeSec * 9) : 1;
    if (active) {
      g.lineStyle(5, 5046152, 0.25);
      g.strokeCircle(cx, cy, radius * 1.28 * pulse);
    }
    g.fillStyle(533043, 0.95);
    g.fillCircle(cx, cy, radius * pulse);
    g.lineStyle(2.5, glowColor, active ? 1 : 0.65);
    g.strokeCircle(cx, cy, radius * pulse);
    drawShapePath(g, "hexagon", cx, cy, radius * 0.52 * pulse, timeSec * 0.6);
    g.lineStyle(1.8, active ? 16777215 : 7055039, active ? 0.9 : 0.5);
    g.strokePath();
    g.lineStyle(2.5, glowColor, active ? 1 : 0.5);
    g.beginPath();
    g.moveTo(cx - radius * 0.28, cy + radius * 0.88);
    g.lineTo(cx, cy + radius * 1.28);
    g.lineTo(cx + radius * 0.28, cy + radius * 0.88);
    g.strokePath();
  }

  // src/scenes/GameScene.ts
  var STORAGE_KEY = "lymph_node_matchmaker_records";
  var GameScene = class extends import_phaser.default.Scene {
    layout;
    bgImage;
    worldGfx;
    fxGfx;
    overlayGfx;
    // Persistent HUD & Panel text objects
    texts = {};
    floatingTextPool = [];
    laneDivertTexts = [];
    // Game state
    screen = "title";
    paused = false;
    score = 0;
    bestScore = 0;
    bestWave = 1;
    totalClonesLifetime = 0;
    integrity = GAME_CONSTANTS.MAX_INTEGRITY;
    energy = 30;
    waveIndex = 0;
    waveClears = 0;
    combo = 0;
    clonesLaunched = 0;
    matchesAttempted = 0;
    matchesCorrect = 0;
    // Entities
    nextEntityId = 1;
    activeBlueprint = null;
    nextBlueprint = null;
    cells = [];
    chamber = null;
    clonalWaves = [];
    sparks = [];
    callouts = [];
    zapArcs = [];
    // Timers & feedback
    elapsedSec = 0;
    spawnTimer = 0;
    scrollOffset = 0;
    flashAlpha = 0;
    flashColor = 62975;
    shakeTimer = 0;
    waveBannerTimer = 0;
    waveBannerText = "";
    selectedLane = 1;
    hoveredCellId = null;
    ambientDots = [];
    // Input state
    gamepadCooldown = 0;
    titleCtaRect = { x: 0, y: 0, w: 0, h: 0 };
    modalCtaRect = { x: 0, y: 0, w: 0, h: 0 };
    unsubscribeAutoSave = null;
    onResizeBound;
    constructor() {
      super({ key: "GameScene" });
    }
    preload() {
      if (!this.textures.exists("bg_lymph_node")) {
        this.load.image("bg_lymph_node", "assets/images/bg_lymph_node.png");
      }
    }
    create() {
      this.screen = "title";
      this.paused = false;
      this.hoveredCellId = null;
      this.cells = [];
      this.chamber = null;
      this.clonalWaves = [];
      this.sparks = [];
      this.callouts = [];
      this.zapArcs = [];
      this.elapsedSec = 0;
      this.flashAlpha = 0;
      this.shakeTimer = 0;
      this.waveBannerTimer = 0;
      this.selectedLane = 1;
      void gameAudio.preload();
      void this.hydrateSave();
      this.unsubscribeAutoSave = registerAutoSave(
        () => ({
          [STORAGE_KEY]: {
            schemaVersion: 1,
            bestScore: Math.max(this.bestScore, this.score),
            bestWave: Math.max(this.bestWave, this.waveIndex + 1),
            totalClones: this.totalClonesLifetime + this.clonesLaunched
          }
        }),
        { intervalMs: 12e3 }
      );
      this.layout = computeLayout(this.scale.width, this.scale.height);
      this.bgImage = this.add.image(this.layout.w / 2, this.layout.h / 2, "bg_lymph_node");
      this.bgImage.setAlpha(0.75);
      this.fitBackground();
      this.ambientDots = Array.from({ length: 28 }, () => ({
        x: Math.random(),
        y: Math.random(),
        r: 1.5 + Math.random() * 3,
        speed: 8e-3 + Math.random() * 0.018,
        alpha: 0.14 + Math.random() * 0.25
      }));
      this.worldGfx = this.add.graphics().setDepth(10);
      this.fxGfx = this.add.graphics().setDepth(20);
      this.overlayGfx = this.add.graphics().setDepth(40);
      this.createTextObjects();
      this.positionTextObjects();
      this.setupInputs();
      this.registerWindowHandle();
      this.seedTitleBackgroundCells();
      this.onResizeBound = (gameSize) => {
        this.handleResize(gameSize.width, gameSize.height);
      };
      this.scale.on("resize", this.onResizeBound);
      this.events.once("shutdown", () => {
        if (this.onResizeBound) {
          this.scale.off("resize", this.onResizeBound);
        }
        if (this.unsubscribeAutoSave) {
          this.unsubscribeAutoSave();
          this.unsubscribeAutoSave = null;
        }
      });
    }
    async hydrateSave() {
      const saved = await loadState(STORAGE_KEY, DEFAULT_SAVE);
      if (saved && typeof saved === "object") {
        this.bestScore = Number.isFinite(saved.bestScore) ? Math.max(0, saved.bestScore) : 0;
        this.bestWave = Number.isFinite(saved.bestWave) ? Math.max(1, saved.bestWave) : 1;
        this.totalClonesLifetime = Number.isFinite(saved.totalClones) ? Math.max(0, saved.totalClones) : 0;
      }
    }
    persistRecords() {
      const updatedBest = Math.max(this.bestScore, this.score);
      const updatedWave = Math.max(this.bestWave, this.waveIndex + 1);
      this.bestScore = updatedBest;
      this.bestWave = updatedWave;
      void saveState(STORAGE_KEY, {
        schemaVersion: 1,
        bestScore: updatedBest,
        bestWave: updatedWave,
        totalClones: this.totalClonesLifetime + this.clonesLaunched
      });
    }
    fitBackground() {
      if (!this.bgImage || !this.layout) return;
      this.bgImage.setPosition(this.layout.w / 2, this.layout.h / 2);
      const scaleX = this.layout.w / Math.max(1, this.bgImage.width);
      const scaleY = this.layout.h / Math.max(1, this.bgImage.height);
      this.bgImage.setScale(Math.max(scaleX, scaleY));
    }
    makeText(key, text, size, color, bold = true, depth = 15) {
      const t = this.add.text(0, 0, text, {
        fontFamily: "ChakraPetch, sans-serif",
        fontSize: `${size}px`,
        fontStyle: bold ? "bold" : "normal",
        color,
        align: "center"
      }).setDepth(depth).setShadow(0, 2, "rgba(0,0,0,0.8)", 4, false, true);
      this.texts[key] = t;
      return t;
    }
    createTextObjects() {
      this.texts = {};
      this.laneDivertTexts = [];
      this.floatingTextPool = [];
      this.makeText("hudIntegrityLabel", "INTEGRITY", 13, PALETTE.textMuted, true, 16).setOrigin(0, 0.5);
      this.makeText("hudIntegrityVal", "100%", 16, PALETTE.successCss, true, 16).setOrigin(1, 0.5);
      this.makeText("hudWave", "WAVE 1/5", 16, "#00f5ff", true, 16).setOrigin(0.5, 0.5);
      this.makeText("hudScore", "SCORE 0", 16, PALETTE.textPrimary, true, 16).setOrigin(0.5, 0.5);
      this.makeText("hudCombo", "COMBO x1", 14, PALETTE.goldCss, true, 16).setOrigin(0.5, 0.5);
      this.makeText("hudEnergyLabel", "ENERGY", 13, PALETTE.textMuted, true, 16).setOrigin(0, 0.5);
      this.makeText("hudEnergyVal", "30%", 15, "#00f5ff", true, 16).setOrigin(1, 0.5);
      this.makeText("btnMute", "SFX", 12, PALETTE.textPrimary, true, 16).setOrigin(0.5, 0.5);
      this.makeText("btnPause", "II", 14, PALETTE.textPrimary, true, 16).setOrigin(0.5, 0.5);
      this.makeText("scannerHeader", "ANTIGEN SCANNER", 14, "#00f5ff", true, 16).setOrigin(0.5, 0.5);
      this.makeText("antigenName", "V-CAPSID", 13, PALETTE.textMuted, true, 16).setOrigin(0.5, 0.5);
      this.makeText("antigenSpec", "CYAN DELTA", 15, "#00f5ff", true, 16).setOrigin(0.5, 0.5);
      this.makeText("breachLabel", "BREACH TIMER", 11, PALETTE.textMuted, true, 16).setOrigin(0, 1);
      this.makeText("nextLabel", "NEXT QUEUED", 11, PALETTE.textMuted, true, 16).setOrigin(0, 0.5);
      this.makeText("nextSpec", "---", 13, PALETTE.textPrimary, true, 16).setOrigin(0, 0.5);
      this.makeText("lanesHeader", "LYMPH CONVEYOR SORTER  \u2022  CLICK MATCHING CELL", 13, PALETTE.textMuted, true, 16).setOrigin(0, 0.5);
      for (let i = 0; i < GAME_CONSTANTS.LANE_COUNT; i++) {
        const dt = this.add.text(0, 0, "DIVERT", {
          fontFamily: "ChakraPetch, sans-serif",
          fontSize: "12px",
          fontStyle: "bold",
          color: "#ffb4c2",
          align: "center"
        }).setOrigin(0.5, 0.5).setDepth(16);
        this.laneDivertTexts.push(dt);
      }
      this.makeText("gateHeader", "ACTIVATION GATE", 14, "#4cff88", true, 16).setOrigin(0.5, 0.5);
      this.makeText("helperLabel", "HELPER T-CELL", 11, "#7eb7cc", true, 16).setOrigin(0.5, 0.5);
      this.makeText("chamberStatus", "STEP 1: LOCK MATCH", 13, PALETTE.textMuted, true, 16).setOrigin(0.5, 0.5);
      this.makeText("btnCoStim", "CO-STIMULATE", 15, "#04141d", true, 16).setOrigin(0.5, 0.5);
      this.makeText("btnAbort", "ABORT / DIVERT", 13, "#ffd0d8", true, 16).setOrigin(0.5, 0.5);
      this.makeText("btnZap", "AUTO-ZAP [50%]", 14, "#ffd147", true, 16).setOrigin(0.5, 0.5);
      this.makeText("waveBanner", "", 28, "#00f5ff", true, 35).setOrigin(0.5, 0.5).setVisible(false);
      this.makeText("titleMain", "LYMPH NODE MATCHMAKER", 44, "#00f5ff", true, 45).setOrigin(0.5, 0.5);
      this.makeText("titleSub", "T-CELL & B-CELL ADAPTIVE IMMUNE DEFENSE", 16, "#9ae8ff", false, 45).setOrigin(0.5, 0.5);
      this.makeText(
        "titleSteps",
        "1. CLICK MATCHING CELL   \u2192   2. CO-STIMULATE HELPER T-CELL   \u2192   3. CLONAL SURGE",
        14,
        "#e6fbff",
        true,
        45
      ).setOrigin(0.5, 0.5);
      this.makeText(
        "titleHint",
        "AVOID AUTOIMMUNE MISMATCHES  \u2022  DIVERT CLOGS  \u2022  USE AUTO-ZAP AT 50% ENERGY",
        12,
        "#7eb7cc",
        false,
        45
      ).setOrigin(0.5, 0.5);
      this.makeText("titleBest", "", 14, PALETTE.goldCss, true, 45).setOrigin(0.5, 0.5);
      this.makeText("titleCta", "START OPERATIONS", 20, "#04141d", true, 45).setOrigin(0.5, 0.5);
      this.makeText("modalTitle", "", 38, "#4cff88", true, 45).setOrigin(0.5, 0.5);
      this.makeText("modalSub", "", 16, "#9ae8ff", false, 45).setOrigin(0.5, 0.5);
      this.makeText("modalStats", "", 16, "#e6fbff", true, 45).setOrigin(0.5, 0.5);
      this.makeText("modalCta", "PLAY AGAIN", 19, "#04141d", true, 45).setOrigin(0.5, 0.5);
      for (let i = 0; i < 16; i++) {
        const ft = this.add.text(0, 0, "", {
          fontFamily: "ChakraPetch, sans-serif",
          fontSize: "18px",
          fontStyle: "bold",
          color: "#ffffff",
          align: "center"
        }).setOrigin(0.5, 0.5).setDepth(32).setShadow(0, 2, "rgba(0,0,0,0.9)", 5, false, true).setVisible(false);
        this.floatingTextPool.push(ft);
      }
    }
    positionTextObjects() {
      const L = this.layout;
      const isTouch = typeof window !== "undefined" && window.matchMedia?.("(pointer: coarse)").matches;
      const c = L.compact;
      const hudMidY = L.hud.y + L.hud.h / 2;
      const integrityX = L.hud.x + 12;
      const integrityBarW = c ? 108 : 136;
      this.texts.hudIntegrityLabel.setFontSize(c ? 11 : 13).setPosition(integrityX, hudMidY - (c ? 9 : 11));
      this.texts.hudIntegrityVal.setFontSize(c ? 12 : 14).setPosition(integrityX + integrityBarW, hudMidY - (c ? 9 : 11));
      const energyBarW = c ? 80 : 124;
      const energyRightX = L.btnMute.x - (c ? 10 : 16);
      const energyLeftX = energyRightX - energyBarW;
      this.texts.hudEnergyLabel.setFontSize(c ? 11 : 13).setPosition(energyLeftX, hudMidY - (c ? 9 : 11));
      this.texts.hudEnergyVal.setFontSize(c ? 12 : 14).setPosition(energyRightX, hudMidY - (c ? 9 : 11));
      const centerLeft = integrityX + integrityBarW + 12;
      const centerRight = energyLeftX - 12;
      const centerSpan = Math.max(120, centerRight - centerLeft);
      this.texts.hudWave.setFontSize(c ? 13 : 16).setPosition(centerLeft + centerSpan * 0.22, hudMidY);
      this.texts.hudScore.setFontSize(c ? 13 : 16).setPosition(centerLeft + centerSpan * 0.56, hudMidY);
      this.texts.hudCombo.setFontSize(c ? 12 : 14).setPosition(centerLeft + centerSpan * 0.86, hudMidY);
      this.texts.btnMute.setPosition(L.btnMute.x + L.btnMute.w / 2, L.btnMute.y + L.btnMute.h / 2);
      this.texts.btnPause.setPosition(L.btnPause.x + L.btnPause.w / 2, L.btnPause.y + L.btnPause.h / 2);
      this.texts.scannerHeader.setFontSize(c ? 12 : 14).setPosition(L.scanner.x + L.scanner.w / 2, L.scanner.y + (c ? 13 : 18));
      this.texts.antigenName.setFontSize(c ? 11 : 12).setPosition(L.scannerCenterX, L.scannerCenterY + L.scannerRadius * 1.2 + (c ? 8 : 12));
      this.texts.antigenSpec.setFontSize(c ? 13 : 15).setPosition(L.scannerCenterX, L.scannerCenterY + L.scannerRadius * 1.2 + (c ? 22 : 29));
      this.texts.breachLabel.setFontSize(c ? 10 : 11).setPosition(L.breachBar.x, L.breachBar.y - 3);
      this.texts.nextLabel.setFontSize(c ? 10 : 11).setPosition(L.nextBox.x + 10, L.nextBox.y + (c ? 14 : 18));
      this.texts.nextSpec.setFontSize(c ? 11 : 13).setPosition(L.nextBox.x + 10, L.nextBox.y + (c ? 33 : 44));
      this.texts.lanesHeader.setFontSize(c ? 11 : 13).setText(
        isTouch ? "CONVEYOR SORTER  \u2022  TAP MATCHING CELL" : "CONVEYOR SORTER  \u2022  CLICK MATCH  |  RIGHT-CLICK DIVERT"
      ).setPosition(L.lanesArea.x + 4, L.lanesArea.y + (c ? 11 : 15));
      L.lanes.forEach((lane, idx) => {
        this.laneDivertTexts[idx].setFontSize(c ? 10 : 12).setPosition(lane.divertBtn.x + lane.divertBtn.w / 2, lane.divertBtn.y + lane.divertBtn.h / 2);
      });
      this.texts.gateHeader.setFontSize(c ? 12 : 14).setPosition(L.gate.x + L.gate.w / 2, L.gate.y + (c ? 13 : 18));
      this.texts.helperLabel.setFontSize(c ? 9 : 11).setPosition(L.chamberCenterX, L.gate.y + (c ? 28 : 38));
      this.texts.chamberStatus.setFontSize(c ? 11 : 13).setPosition(L.chamberCenterX, L.btnCoStim.y - (c ? 11 : 15));
      this.texts.btnCoStim.setFontSize(c ? 13 : 15).setPosition(L.btnCoStim.x + L.btnCoStim.w / 2, L.btnCoStim.y + L.btnCoStim.h / 2);
      this.texts.btnAbort.setFontSize(c ? 11 : 13).setPosition(L.btnAbort.x + L.btnAbort.w / 2, L.btnAbort.y + L.btnAbort.h / 2);
      this.texts.btnZap.setFontSize(c ? 12 : 14).setPosition(L.btnZap.x + L.btnZap.w / 2, L.btnZap.y + L.btnZap.h / 2);
      this.texts.waveBanner.setPosition(L.w / 2, L.h * 0.48);
      const titleSize = Math.max(24, Math.min(48, Math.round(L.w * 0.042)));
      this.texts.titleMain.setFontSize(titleSize).setPosition(L.w / 2, L.h * 0.25);
      this.texts.titleSub.setFontSize(c ? 13 : 16).setPosition(L.w / 2, L.h * 0.34);
      this.texts.titleSteps.setFontSize(c ? 12 : 14).setWordWrapWidth(L.w * 0.84).setPosition(L.w / 2, L.h * 0.5);
      this.texts.titleHint.setFontSize(c ? 11 : 13).setWordWrapWidth(L.w * 0.82).setPosition(L.w / 2, L.h * 0.6);
      this.texts.titleBest.setFontSize(c ? 13 : 15).setPosition(L.w / 2, L.h * 0.68);
      const ctaW = Math.min(280, L.w * 0.6);
      const ctaH = c ? 48 : 56;
      this.titleCtaRect = {
        x: L.w / 2 - ctaW / 2,
        y: L.h * 0.78 - ctaH / 2,
        w: ctaW,
        h: ctaH
      };
      this.texts.titleCta.setFontSize(c ? 17 : 20).setPosition(L.w / 2, this.titleCtaRect.y + this.titleCtaRect.h / 2);
      this.texts.modalTitle.setFontSize(c ? 28 : 40).setPosition(L.w / 2, L.h * 0.25);
      this.texts.modalSub.setFontSize(c ? 13 : 16).setPosition(L.w / 2, L.h * 0.35);
      this.texts.modalStats.setFontSize(c ? 14 : 17).setPosition(L.w / 2, L.h * 0.53);
      this.modalCtaRect = {
        x: L.w / 2 - ctaW / 2,
        y: L.h * 0.76 - ctaH / 2,
        w: ctaW,
        h: ctaH
      };
      this.texts.modalCta.setFontSize(c ? 17 : 19).setPosition(L.w / 2, this.modalCtaRect.y + this.modalCtaRect.h / 2);
    }
    handleResize(w, h) {
      const prevLayout = this.layout;
      this.layout = computeLayout(w, h);
      this.fitBackground();
      this.positionTextObjects();
      for (const cell of this.cells) {
        const oldLane = prevLayout.lanes[cell.lane];
        const newLane = this.layout.lanes[cell.lane];
        if (oldLane && newLane) {
          const span = Math.max(1, oldLane.gateX - oldLane.spawnX);
          const t = import_phaser.default.Math.Clamp((cell.x - oldLane.spawnX) / span, 0, 1);
          cell.x = newLane.spawnX + t * (newLane.gateX - newLane.spawnX);
          cell.y = newLane.centerY;
        }
      }
    }
    setupInputs() {
      this.input.mouse?.disableContextMenu();
      this.input.on("pointermove", (pointer) => {
        if (this.screen !== "playing" || this.paused) {
          this.hoveredCellId = null;
          return;
        }
        const hit = this.findCellAt(pointer.x, pointer.y);
        this.hoveredCellId = hit ? hit.id : null;
        if (hit) {
          this.selectedLane = hit.lane;
        }
      });
      this.input.on("pointerdown", (pointer) => {
        gameAudio.unlockAndStartBgm();
        const px = pointer.x;
        const py = pointer.y;
        if (this.screen === "title") {
          if (pointInRect(px, py, this.titleCtaRect) || py > this.layout.h * 0.15) {
            this.startNewRun();
          }
          return;
        }
        if (this.screen === "gameover" || this.screen === "victory") {
          if (pointInRect(px, py, this.modalCtaRect)) {
            this.startNewRun();
          }
          return;
        }
        if (pointInRect(px, py, this.layout.btnMute)) {
          gameAudio.toggleMute();
          gameAudio.play("click", { volume: 0.6 });
          return;
        }
        if (pointInRect(px, py, this.layout.btnPause)) {
          this.paused = !this.paused;
          gameAudio.play("click", { volume: 0.6 });
          return;
        }
        if (this.paused) {
          this.paused = false;
          gameAudio.play("click", { volume: 0.6 });
          return;
        }
        if (pointInRect(px, py, this.layout.btnCoStim)) {
          this.confirmCoStimulation();
          return;
        }
        if (pointInRect(px, py, this.layout.btnAbort)) {
          this.abortOrDivert();
          return;
        }
        if (pointInRect(px, py, this.layout.btnZap)) {
          this.triggerAutoCorrectZap();
          return;
        }
        for (const lane of this.layout.lanes) {
          if (pointInRect(px, py, lane.divertBtn)) {
            this.selectedLane = lane.index;
            this.divertFrontCellInLane(lane.index);
            return;
          }
        }
        const hitCell = this.findCellAt(px, py);
        if (hitCell) {
          this.selectedLane = hitCell.lane;
          if (pointer.rightButtonDown()) {
            this.divertCell(hitCell);
          } else {
            this.selectCellForChamber(hitCell);
          }
          return;
        }
        for (const lane of this.layout.lanes) {
          if (pointInRect(px, py, lane.track)) {
            this.selectedLane = lane.index;
            return;
          }
        }
      });
      this.input.keyboard?.on("keydown", (ev) => {
        gameAudio.unlockAndStartBgm();
        if (this.screen === "title") {
          if (ev.code === "Enter" || ev.code === "Space") {
            this.startNewRun();
          }
          return;
        }
        if (this.screen === "gameover" || this.screen === "victory") {
          if (ev.code === "Enter" || ev.code === "Space" || ev.code === "KeyR") {
            this.startNewRun();
          }
          return;
        }
        if (ev.code === "KeyP" || ev.code === "Escape") {
          this.paused = !this.paused;
          gameAudio.play("click", { volume: 0.6 });
          return;
        }
        if (ev.code === "KeyM") {
          gameAudio.toggleMute();
          return;
        }
        if (this.paused) return;
        if (ev.code === "ArrowUp" || ev.code === "KeyW") {
          this.selectedLane = (this.selectedLane + GAME_CONSTANTS.LANE_COUNT - 1) % GAME_CONSTANTS.LANE_COUNT;
          gameAudio.play("click", { volume: 0.35, rate: 1.2 });
        } else if (ev.code === "ArrowDown" || ev.code === "KeyS") {
          this.selectedLane = (this.selectedLane + 1) % GAME_CONSTANTS.LANE_COUNT;
          gameAudio.play("click", { volume: 0.35, rate: 1.05 });
        } else if (ev.code === "Digit1") {
          this.selectedLane = 0;
          this.selectFrontCellInLane(0);
        } else if (ev.code === "Digit2") {
          this.selectedLane = 1;
          this.selectFrontCellInLane(1);
        } else if (ev.code === "Digit3") {
          this.selectedLane = 2;
          this.selectFrontCellInLane(2);
        } else if (ev.code === "Space" || ev.code === "Enter") {
          if (this.chamber) {
            this.confirmCoStimulation();
          } else {
            this.selectFrontCellInLane(this.selectedLane);
          }
        } else if (ev.code === "KeyX" || ev.code === "Backspace" || ev.code === "KeyQ") {
          this.abortOrDivert();
        } else if (ev.code === "KeyE" || ev.code === "KeyZ") {
          this.triggerAutoCorrectZap();
        }
      });
    }
    pollHardwareGamepad(dt) {
      if (this.gamepadCooldown > 0) {
        this.gamepadCooldown = Math.max(0, this.gamepadCooldown - dt);
      }
      const pads = navigator.getGamepads?.();
      if (!pads) return;
      const pad = Array.from(pads).find((p) => p && p.connected);
      if (!pad || this.gamepadCooldown > 0) return;
      const btnA = pad.buttons[0]?.pressed;
      const btnB = pad.buttons[1]?.pressed;
      const btnX = pad.buttons[2]?.pressed;
      const btnY = pad.buttons[3]?.pressed;
      const btnStart = pad.buttons[9]?.pressed;
      const dpadUp = pad.buttons[12]?.pressed || (pad.axes[1] ?? 0) < -0.55;
      const dpadDown = pad.buttons[13]?.pressed || (pad.axes[1] ?? 0) > 0.55;
      if (this.screen === "title" || this.screen === "gameover" || this.screen === "victory") {
        if (btnA || btnStart) {
          gameAudio.unlockAndStartBgm();
          this.startNewRun();
          this.gamepadCooldown = 0.28;
        }
        return;
      }
      if (dpadUp) {
        this.selectedLane = (this.selectedLane + GAME_CONSTANTS.LANE_COUNT - 1) % GAME_CONSTANTS.LANE_COUNT;
        this.gamepadCooldown = 0.18;
      } else if (dpadDown) {
        this.selectedLane = (this.selectedLane + 1) % GAME_CONSTANTS.LANE_COUNT;
        this.gamepadCooldown = 0.18;
      } else if (btnA) {
        if (this.chamber) this.confirmCoStimulation();
        else this.selectFrontCellInLane(this.selectedLane);
        this.gamepadCooldown = 0.22;
      } else if (btnB) {
        this.abortOrDivert();
        this.gamepadCooldown = 0.22;
      } else if (btnX || btnY) {
        this.triggerAutoCorrectZap();
        this.gamepadCooldown = 0.28;
      }
    }
    seedTitleBackgroundCells() {
      this.cells = [];
      const cfg = WAVE_CONFIGS[0];
      this.activeBlueprint = this.createBlueprint(cfg);
      this.nextBlueprint = this.createBlueprint(cfg);
      for (let lane = 0; lane < GAME_CONSTANTS.LANE_COUNT; lane++) {
        const l = this.layout.lanes[lane];
        for (let k = 0; k < 2; k++) {
          const x = l.spawnX + (l.gateX - l.spawnX) * (0.2 + k * 0.42 + lane * 0.08);
          this.cells.push({
            id: this.nextEntityId++,
            lane,
            x: Math.min(l.gateX - 10, x),
            y: l.centerY,
            kind: Math.random() < 0.5 ? "B-Cell" : "T-Cell",
            receptor: this.randomReceptor(cfg),
            clogged: false,
            pulsePhase: Math.random() * Math.PI * 2,
            scale: 1
          });
        }
      }
    }
    startNewRun() {
      gameAudio.unlockAndStartBgm();
      gameAudio.play("activate", { volume: 0.7 });
      this.screen = "playing";
      this.paused = false;
      this.score = 0;
      this.integrity = GAME_CONSTANTS.MAX_INTEGRITY;
      this.energy = 35;
      this.waveIndex = 0;
      this.waveClears = 0;
      this.combo = 0;
      this.clonesLaunched = 0;
      this.matchesAttempted = 0;
      this.matchesCorrect = 0;
      this.cells = [];
      this.chamber = null;
      this.clonalWaves = [];
      this.sparks = [];
      this.callouts = [];
      this.zapArcs = [];
      this.spawnTimer = 0.35;
      this.selectedLane = 1;
      const cfg = this.currentWaveConfig();
      this.activeBlueprint = this.createBlueprint(cfg);
      this.nextBlueprint = this.createBlueprint(cfg);
      this.spawnCell(0, true);
      this.spawnCell(1, false);
      this.spawnCell(2, false);
      this.showWaveBanner(`WAVE 1  \u2022  ${cfg.title}`);
      this.syncWindowState();
    }
    currentWaveConfig() {
      return WAVE_CONFIGS[Math.min(this.waveIndex, WAVE_CONFIGS.length - 1)];
    }
    randomReceptor(cfg) {
      const shape = cfg.shapes[Math.floor(Math.random() * cfg.shapes.length)];
      const color = cfg.colors[Math.floor(Math.random() * cfg.colors.length)];
      return { shape, color };
    }
    receptorsMatch(a, b) {
      return a.shape === b.shape && a.color === b.color;
    }
    createBlueprint(cfg) {
      const receptor = this.randomReceptor(cfg);
      const prefix = PATHOGEN_PREFIXES[Math.floor(Math.random() * PATHOGEN_PREFIXES.length)];
      return {
        id: this.nextEntityId++,
        receptor,
        name: `${prefix}-${10 + Math.floor(Math.random() * 89)}`,
        breachTime: cfg.breachSeconds,
        maxBreachTime: cfg.breachSeconds
      };
    }
    spawnCell(forcedLane, forceMatch = false) {
      const cfg = this.currentWaveConfig();
      let laneIdx = forcedLane ?? Math.floor(Math.random() * GAME_CONSTANTS.LANE_COUNT);
      if (forcedLane === void 0) {
        const counts = [0, 1, 2].map((i) => this.cells.filter((c) => c.lane === i).length);
        const minCount = Math.min(...counts);
        const candidates = [0, 1, 2].filter((i) => counts[i] === minCount);
        laneIdx = candidates[Math.floor(Math.random() * candidates.length)];
      }
      const lane = this.layout.lanes[laneIdx];
      const nearSpawn = this.cells.some(
        (c) => c.lane === laneIdx && c.x < lane.spawnX + lane.cellRadius * 2.3
      );
      if (nearSpawn) return;
      const hasMatchOnBelt = this.activeBlueprint !== null && this.cells.some((c) => this.receptorsMatch(c.receptor, this.activeBlueprint.receptor));
      let receptor;
      if (this.activeBlueprint && (forceMatch || !hasMatchOnBelt && Math.random() < 0.72 || Math.random() < cfg.matchBias)) {
        receptor = { ...this.activeBlueprint.receptor };
      } else {
        receptor = this.randomReceptor(cfg);
      }
      const kind = Math.random() < 0.52 ? "B-Cell" : "T-Cell";
      this.cells.push({
        id: this.nextEntityId++,
        lane: laneIdx,
        x: lane.spawnX,
        y: lane.centerY,
        kind,
        receptor,
        clogged: false,
        pulsePhase: Math.random() * Math.PI * 2,
        scale: 0.4
      });
    }
    findCellAt(px, py) {
      for (let i = this.cells.length - 1; i >= 0; i--) {
        const cell = this.cells[i];
        const r = this.layout.lanes[cell.lane].cellRadius * 1.25;
        const dx = px - cell.x;
        const dy = py - cell.y;
        if (dx * dx + dy * dy <= r * r) {
          return cell;
        }
      }
      return null;
    }
    selectFrontCellInLane(laneIdx) {
      const inLane = this.cells.filter((c) => c.lane === laneIdx).sort((a, b) => b.x - a.x);
      if (inLane.length === 0) return false;
      return this.selectCellForChamber(inLane[0]);
    }
    selectCellForChamber(cell) {
      if (this.screen !== "playing" || !this.activeBlueprint) return false;
      const idx = this.cells.findIndex((c) => c.id === cell.id);
      if (idx !== -1) {
        this.cells.splice(idx, 1);
      }
      const isMatch = this.receptorsMatch(cell.receptor, this.activeBlueprint.receptor);
      this.chamber = {
        cell,
        isMatch,
        dockProgress: 0,
        mismatchWarningTimer: isMatch ? 0 : 1
      };
      const colorHex = RECEPTOR_COLORS[cell.receptor.color].hex;
      this.spawnSparks(cell.x, cell.y, colorHex, 10);
      this.spawnSparks(this.layout.chamberCenterX, this.layout.chamberCenterY, isMatch ? 5046152 : 16726876, 12);
      if (isMatch) {
        gameAudio.play("lock", { volume: 0.85 });
        this.addCallout(
          this.layout.chamberCenterX,
          this.layout.chamberCenterY - this.layout.chamberRadius - 12,
          "LOCKED! CO-STIMULATE",
          "#4cff88",
          1
        );
        navigator.vibrate?.(12);
      } else {
        gameAudio.play("click", { volume: 0.75, rate: 0.75 });
        this.addCallout(
          this.layout.chamberCenterX,
          this.layout.chamberCenterY - this.layout.chamberRadius - 12,
          "MISMATCH! ABORT",
          "#ff6b81",
          1
        );
      }
      this.syncWindowState();
      return true;
    }
    confirmCoStimulation() {
      if (this.screen !== "playing" || this.paused || !this.chamber || !this.activeBlueprint) {
        return false;
      }
      const slot = this.chamber;
      this.chamber = null;
      this.matchesAttempted++;
      if (slot.isMatch) {
        this.matchesCorrect++;
        this.combo++;
        const waveMultiplier = this.waveIndex + 1;
        const points = Math.round((150 + this.combo * 45) * (1 + (waveMultiplier - 1) * 0.25));
        this.score += points;
        this.energy = Math.min(GAME_CONSTANTS.MAX_ENERGY, this.energy + GAME_CONSTANTS.MATCH_ENERGY_GAIN);
        const clones = 16;
        this.clonesLaunched += clones;
        if (this.combo >= 3 && this.integrity < GAME_CONSTANTS.MAX_INTEGRITY) {
          this.integrity = Math.min(GAME_CONSTANTS.MAX_INTEGRITY, this.integrity + 5);
        }
        this.flashColor = RECEPTOR_COLORS[slot.cell.receptor.color].hex;
        this.flashAlpha = 0.28;
        gameAudio.play("activate", { volume: 0.85 });
        gameAudio.play("clonal", { volume: 0.75 });
        navigator.vibrate?.([15, 25, 20]);
        this.spawnSparks(
          this.layout.chamberCenterX,
          this.layout.chamberCenterY,
          RECEPTOR_COLORS[slot.cell.receptor.color].hex,
          24
        );
        this.addCallout(
          this.layout.chamberCenterX,
          this.layout.chamberCenterY - 10,
          `16x CLONAL SURGE! +${points}`,
          RECEPTOR_COLORS[slot.cell.receptor.color].css,
          1.15
        );
        this.launchClonalExpansionWave(slot.cell.receptor);
        this.advancePathogenClear();
        this.persistRecords();
        this.syncWindowState();
        return true;
      } else {
        this.combo = 0;
        this.applyIntegrityDamage(GAME_CONSTANTS.AUTOIMMUNE_PENALTY, "AUTOIMMUNE FIRE! -20%");
        this.syncWindowState();
        return false;
      }
    }
    launchClonalExpansionWave(receptor) {
      const particles = [];
      const generations = [1, 2, 4, 8];
      let delayBase = 0;
      for (const gen of generations) {
        for (let i = 0; i < gen; i++) {
          const spread = gen === 1 ? 0 : (i / (gen - 1) - 0.5) * 140;
          particles.push({
            x: this.layout.chamberCenterX,
            y: this.layout.chamberCenterY,
            vx: 0,
            vy: 0,
            delay: delayBase + i * 0.015,
            generation: gen,
            progress: 0,
            curveOffset: spread,
            alive: true
          });
        }
        delayBase += 0.085;
      }
      this.clonalWaves.push({
        id: this.nextEntityId++,
        color: receptor.color,
        shape: receptor.shape,
        startX: this.layout.chamberCenterX,
        startY: this.layout.chamberCenterY,
        targetX: this.layout.scannerCenterX,
        targetY: this.layout.scannerCenterY,
        elapsed: 0,
        duration: 0.72,
        clonesSpawned: 16,
        particles,
        resolved: false
      });
    }
    advancePathogenClear() {
      const cfg = this.currentWaveConfig();
      this.waveClears++;
      if (this.waveClears >= cfg.targetClears) {
        if (this.waveIndex + 1 >= WAVE_CONFIGS.length) {
          this.screen = "victory";
          this.score += this.integrity * 10;
          gameAudio.play("wave", { volume: 0.9 });
          this.persistRecords();
          return;
        }
        this.waveIndex++;
        this.waveClears = 0;
        const nextCfg = this.currentWaveConfig();
        this.activeBlueprint = this.createBlueprint(nextCfg);
        this.nextBlueprint = this.createBlueprint(nextCfg);
        this.energy = Math.min(GAME_CONSTANTS.MAX_ENERGY, this.energy + 20);
        gameAudio.play("wave", { volume: 0.85 });
        this.showWaveBanner(`WAVE ${nextCfg.wave}  \u2022  ${nextCfg.title}`);
        this.spawnCell(void 0, true);
      } else {
        this.activeBlueprint = this.nextBlueprint ?? this.createBlueprint(cfg);
        this.nextBlueprint = this.createBlueprint(cfg);
      }
    }
    abortOrDivert() {
      if (this.chamber) {
        this.spawnSparks(this.layout.chamberCenterX, this.layout.chamberCenterY, 8304588, 10);
        this.chamber = null;
        gameAudio.play("divert", { volume: 0.7 });
        this.addCallout(
          this.layout.chamberCenterX,
          this.layout.chamberCenterY,
          "EJECTED SAFELY",
          "#9ae8ff",
          0.95
        );
        this.syncWindowState();
        return;
      }
      this.divertFrontCellInLane(this.selectedLane);
    }
    divertFrontCellInLane(laneIdx) {
      const inLane = this.cells.filter((c) => c.lane === laneIdx).sort((a, b) => b.x - a.x);
      if (inLane.length === 0) return;
      this.divertCell(inLane[0]);
    }
    divertCell(cell) {
      const idx = this.cells.findIndex((c) => c.id === cell.id);
      if (idx === -1) return;
      this.cells.splice(idx, 1);
      const isMatch = this.activeBlueprint !== null && this.receptorsMatch(cell.receptor, this.activeBlueprint.receptor);
      if (!isMatch) {
        this.energy = Math.min(GAME_CONSTANTS.MAX_ENERGY, this.energy + GAME_CONSTANTS.DIVERT_ENERGY_GAIN);
        this.score += 15;
        this.addCallout(cell.x, cell.y - 12, "+6% ENERGY", "#00f5ff", 0.85);
      } else {
        this.addCallout(cell.x, cell.y - 12, "DIVERTED", "#ffd147", 0.85);
      }
      this.spawnSparks(cell.x, cell.y, 16751872, 10);
      gameAudio.play("divert", { volume: 0.7 });
      this.syncWindowState();
    }
    triggerAutoCorrectZap() {
      if (this.screen !== "playing" || this.paused) return false;
      if (this.energy < GAME_CONSTANTS.ZAP_COST || !this.activeBlueprint) {
        gameAudio.play("click", { volume: 0.45, rate: 0.65 });
        return false;
      }
      this.energy -= GAME_CONSTANTS.ZAP_COST;
      gameAudio.play("zap", { volume: 0.9 });
      this.flashColor = 16765255;
      this.flashAlpha = 0.24;
      this.shakeTimer = 0.22;
      navigator.vibrate?.([20, 20, 30]);
      let matchedCell = null;
      const removedCells = [];
      for (const cell of this.cells) {
        if (!matchedCell && this.receptorsMatch(cell.receptor, this.activeBlueprint.receptor)) {
          matchedCell = cell;
        } else {
          removedCells.push(cell);
        }
      }
      for (const lane of this.layout.lanes) {
        const pts = [];
        const steps = 7;
        for (let s = 0; s <= steps; s++) {
          const t = s / steps;
          pts.push({
            x: lane.track.x + lane.track.w * t,
            y: lane.centerY + (s === 0 || s === steps ? 0 : (Math.random() - 0.5) * 24)
          });
        }
        this.zapArcs.push({ points: pts, life: 0.34, maxLife: 0.34, color: 62975 });
      }
      for (const rc of removedCells) {
        this.spawnSparks(rc.x, rc.y, 16765255, 7);
      }
      this.cells = [];
      if (!matchedCell) {
        matchedCell = {
          id: this.nextEntityId++,
          lane: 1,
          x: this.layout.lanes[1].gateX,
          y: this.layout.lanes[1].centerY,
          kind: "B-Cell",
          receptor: { ...this.activeBlueprint.receptor },
          clogged: false,
          pulsePhase: 0,
          scale: 1
        };
      }
      this.chamber = {
        cell: matchedCell,
        isMatch: true,
        dockProgress: 0.4,
        mismatchWarningTimer: 0
      };
      this.addCallout(
        this.layout.lanesArea.x + this.layout.lanesArea.w / 2,
        this.layout.lanesArea.y + this.layout.lanesArea.h / 2,
        "AUTO-ZAP CLEAR! LOCKED IN",
        "#ffd147",
        1.2
      );
      this.syncWindowState();
      return true;
    }
    applyIntegrityDamage(amount, reason) {
      this.integrity = Math.max(0, this.integrity - amount);
      this.flashColor = PALETTE.danger;
      this.flashAlpha = 0.36;
      this.shakeTimer = 0.34;
      gameAudio.play("error", { volume: 0.85 });
      navigator.vibrate?.([35, 30, 50]);
      this.addCallout(this.layout.w * 0.5, this.layout.h * 0.38, reason, "#ff3b5c", 1.2);
      if (this.integrity <= 0) {
        this.screen = "gameover";
        this.persistRecords();
      }
    }
    showWaveBanner(text) {
      this.waveBannerText = text;
      this.waveBannerTimer = 2;
    }
    spawnSparks(x, y, color, count) {
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const spd = 60 + Math.random() * 190;
        const life = 0.25 + Math.random() * 0.35;
        this.sparks.push({
          x,
          y,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd,
          life,
          maxLife: life,
          color,
          size: 2 + Math.random() * 3.5
        });
      }
    }
    addCallout(x, y, text, color, scale = 1) {
      const margin = this.layout.compact ? 115 : 140;
      const clampedX = import_phaser.default.Math.Clamp(x, margin, Math.max(margin, this.layout.w - margin));
      const adjScale = this.layout.compact ? scale * 0.82 : scale;
      this.callouts.push({
        x: clampedX,
        y,
        vy: -42,
        text,
        color,
        life: 1.05,
        maxLife: 1.05,
        scale: adjScale
      });
    }
    stepSimulation(dt) {
      this.elapsedSec += dt;
      this.pollHardwareGamepad(dt);
      for (const d of this.ambientDots) {
        d.x += d.speed * dt;
        if (d.x > 1.04) d.x = -0.04;
      }
      if (this.flashAlpha > 0) {
        this.flashAlpha = Math.max(0, this.flashAlpha - dt * 1.4);
      }
      if (this.shakeTimer > 0) {
        this.shakeTimer = Math.max(0, this.shakeTimer - dt);
      }
      if (this.waveBannerTimer > 0) {
        this.waveBannerTimer = Math.max(0, this.waveBannerTimer - dt);
      }
      for (let i = this.sparks.length - 1; i >= 0; i--) {
        const s = this.sparks[i];
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.vx *= 0.94;
        s.vy *= 0.94;
        s.life -= dt;
        if (s.life <= 0) this.sparks.splice(i, 1);
      }
      for (let i = this.callouts.length - 1; i >= 0; i--) {
        const c = this.callouts[i];
        c.y += c.vy * dt;
        c.life -= dt;
        if (c.life <= 0) this.callouts.splice(i, 1);
      }
      for (let i = this.zapArcs.length - 1; i >= 0; i--) {
        this.zapArcs[i].life -= dt;
        if (this.zapArcs[i].life <= 0) this.zapArcs.splice(i, 1);
      }
      for (let i = this.clonalWaves.length - 1; i >= 0; i--) {
        const cw = this.clonalWaves[i];
        cw.elapsed += dt;
        let anyAlive = false;
        for (const p of cw.particles) {
          if (!p.alive) continue;
          if (cw.elapsed < p.delay) {
            anyAlive = true;
            continue;
          }
          p.progress = Math.min(1, (cw.elapsed - p.delay) / cw.duration);
          const t = p.progress;
          const ease = 1 - Math.pow(1 - t, 3);
          const midX = (cw.startX + cw.targetX) * 0.5;
          const midY = (cw.startY + cw.targetY) * 0.5 + p.curveOffset;
          p.x = (1 - ease) * (1 - ease) * cw.startX + 2 * (1 - ease) * ease * midX + ease * ease * cw.targetX;
          p.y = (1 - ease) * (1 - ease) * cw.startY + 2 * (1 - ease) * ease * midY + ease * ease * cw.targetY;
          if (p.progress >= 1) {
            p.alive = false;
            this.spawnSparks(cw.targetX, cw.targetY, RECEPTOR_COLORS[cw.color].hex, 3);
          } else {
            anyAlive = true;
          }
        }
        if (!anyAlive) {
          this.clonalWaves.splice(i, 1);
        }
      }
      if (this.screen === "title") {
        this.scrollOffset = (this.scrollOffset + dt * 42) % 36;
        for (const cell of this.cells) {
          const lane = this.layout.lanes[cell.lane];
          cell.pulsePhase += dt;
          cell.x += (lane.gateX - lane.spawnX) * 0.1 * dt;
          if (cell.x > lane.gateX) cell.x = lane.spawnX;
        }
        return;
      }
      if (this.screen !== "playing" || this.paused) return;
      const cfg = this.currentWaveConfig();
      this.scrollOffset = (this.scrollOffset + dt * (50 + this.waveIndex * 14)) % 36;
      if (this.chamber) {
        this.chamber.dockProgress = Math.min(1, this.chamber.dockProgress + dt * 4.5);
      }
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0) {
        this.spawnCell();
        this.spawnTimer = cfg.spawnInterval;
      }
      for (let laneIdx = 0; laneIdx < GAME_CONSTANTS.LANE_COUNT; laneIdx++) {
        const lane = this.layout.lanes[laneIdx];
        const laneSpan = Math.max(80, lane.gateX - lane.spawnX);
        const laneCells = this.cells.filter((c) => c.lane === laneIdx).sort((a, b) => b.x - a.x);
        const spacing = Math.max(lane.cellRadius * 2.25, laneSpan * GAME_CONSTANTS.CELL_SPACING_NORM);
        for (let i = 0; i < laneCells.length; i++) {
          const cell = laneCells[i];
          cell.pulsePhase += dt;
          cell.scale = Math.min(1, cell.scale + dt * 5);
          const maxAllowedX = i === 0 ? lane.gateX : laneCells[i - 1].x - spacing;
          const speedPx = laneSpan * cfg.conveyorSpeed;
          const nextX = cell.x + speedPx * dt;
          if (nextX >= maxAllowedX) {
            cell.x = maxAllowedX;
            cell.clogged = i === 0 || laneCells[i - 1].clogged;
          } else {
            cell.x = nextX;
            cell.clogged = false;
          }
        }
      }
      if (this.activeBlueprint) {
        this.activeBlueprint.breachTime -= dt;
        if (this.activeBlueprint.breachTime <= 0) {
          this.combo = 0;
          this.applyIntegrityDamage(GAME_CONSTANTS.BREACH_PENALTY, "PATHOGEN BREACH! -20%");
          if (this.screen === "playing") {
            this.activeBlueprint = this.nextBlueprint ?? this.createBlueprint(cfg);
            this.nextBlueprint = this.createBlueprint(cfg);
          }
        }
      }
      this.syncWindowState();
    }
    update(_time, delta) {
      const dt = Math.min(0.05, delta / 1e3);
      this.stepSimulation(dt);
      this.renderFrame();
    }
    renderFrame() {
      const L = this.layout;
      const g = this.worldGfx;
      const fx = this.fxGfx;
      const ov = this.overlayGfx;
      g.clear();
      fx.clear();
      ov.clear();
      const shakeX = this.shakeTimer > 0 ? (Math.random() - 0.5) * 10 * (this.shakeTimer / 0.34) : 0;
      const shakeY = this.shakeTimer > 0 ? (Math.random() - 0.5) * 10 * (this.shakeTimer / 0.34) : 0;
      g.setPosition(shakeX, shakeY);
      for (const d of this.ambientDots) {
        g.fillStyle(62975, d.alpha);
        g.fillCircle(d.x * L.w, d.y * L.h, d.r);
      }
      this.drawHud(g);
      this.drawScannerPanel(g);
      this.drawConveyorLanes(g);
      this.drawActivationGate(g);
      this.drawFx(fx);
      this.drawOverlays(ov);
    }
    drawPanel(g, r, borderColor = PALETTE.panelBorder, fillAlpha = 0.84) {
      g.fillStyle(PALETTE.panelBg, fillAlpha);
      g.fillRoundedRect(r.x, r.y, r.w, r.h, 10);
      g.lineStyle(1.8, borderColor, 0.85);
      g.strokeRoundedRect(r.x, r.y, r.w, r.h, 10);
    }
    drawHud(g) {
      const L = this.layout;
      const c = L.compact;
      this.drawPanel(g, L.hud, 1792634, 0.9);
      const hudMidY = L.hud.y + L.hud.h / 2;
      const integrityX = L.hud.x + 12;
      const integrityBarW = c ? 108 : 136;
      const barH = c ? 8 : 10;
      const barY = hudMidY + (c ? 4 : 6);
      g.fillStyle(332059, 0.95);
      g.fillRoundedRect(integrityX, barY, integrityBarW, barH, 4);
      const intRatio = import_phaser.default.Math.Clamp(this.integrity / GAME_CONSTANTS.MAX_INTEGRITY, 0, 1);
      const intColor = intRatio > 0.5 ? PALETTE.success : intRatio > 0.25 ? PALETTE.gold : PALETTE.danger;
      if (intRatio > 0) {
        g.fillStyle(intColor, 0.95);
        g.fillRoundedRect(integrityX, barY, Math.max(4, integrityBarW * intRatio), barH, 4);
      }
      const energyBarW = c ? 80 : 124;
      const energyLeftX = L.btnMute.x - (c ? 10 : 16) - energyBarW;
      g.fillStyle(332059, 0.95);
      g.fillRoundedRect(energyLeftX, barY, energyBarW, barH, 4);
      const engRatio = import_phaser.default.Math.Clamp(this.energy / GAME_CONSTANTS.MAX_ENERGY, 0, 1);
      const zapReady = this.energy >= GAME_CONSTANTS.ZAP_COST;
      if (engRatio > 0) {
        g.fillStyle(zapReady ? PALETTE.gold : 62975, 0.95);
        g.fillRoundedRect(energyLeftX, barY, Math.max(4, energyBarW * engRatio), barH, 4);
      }
      g.lineStyle(1.5, 16777215, 0.7);
      g.beginPath();
      g.moveTo(energyLeftX + energyBarW * 0.5, barY - 2);
      g.lineTo(energyLeftX + energyBarW * 0.5, barY + barH + 2);
      g.strokePath();
      const drawIconBtn = (r, active) => {
        g.fillStyle(active ? 1460582 : 729908, 0.95);
        g.fillRoundedRect(r.x, r.y, r.w, r.h, 7);
        g.lineStyle(1.5, active ? 62975 : 2383485, 0.9);
        g.strokeRoundedRect(r.x, r.y, r.w, r.h, 7);
      };
      drawIconBtn(L.btnMute, !gameAudio.isMuted());
      drawIconBtn(L.btnPause, this.paused);
      const cfg = this.currentWaveConfig();
      this.texts.hudIntegrityVal.setText(`${Math.round(this.integrity)}%`).setColor(intRatio > 0.5 ? PALETTE.successCss : intRatio > 0.25 ? PALETTE.goldCss : PALETTE.dangerCss);
      this.texts.hudWave.setText(`W${cfg.wave}/${WAVE_CONFIGS.length}  (${this.waveClears}/${cfg.targetClears})`);
      this.texts.hudScore.setText(`SCORE ${this.score}`);
      this.texts.hudCombo.setText(this.combo > 1 ? `COMBO x${this.combo}` : "COMBO x1");
      this.texts.hudEnergyVal.setText(`${Math.round(this.energy)}%`).setColor(zapReady ? PALETTE.goldCss : "#00f5ff");
      this.texts.btnMute.setText(gameAudio.isMuted() ? "OFF" : "SFX");
      this.texts.btnPause.setText(this.paused ? "\u25B6" : "II");
    }
    drawScannerPanel(g) {
      const L = this.layout;
      const bp = this.activeBlueprint;
      const dangerRatio = bp ? 1 - bp.breachTime / bp.maxBreachTime : 0;
      this.drawPanel(
        g,
        L.scanner,
        dangerRatio > 0.72 ? PALETTE.danger : 1795717,
        0.86
      );
      if (bp) {
        drawAntigenBlueprint(
          g,
          L.scannerCenterX,
          L.scannerCenterY,
          L.scannerRadius,
          bp.receptor.shape,
          bp.receptor.color,
          this.elapsedSec,
          dangerRatio
        );
        const colorInfo = RECEPTOR_COLORS[bp.receptor.color];
        const shapeInfo = RECEPTOR_SHAPES[bp.receptor.shape];
        this.texts.antigenName.setText(bp.name);
        this.texts.antigenSpec.setText(`${colorInfo.label} ${shapeInfo.label}`).setColor(colorInfo.css);
        g.fillStyle(332059, 0.95);
        g.fillRoundedRect(L.breachBar.x, L.breachBar.y, L.breachBar.w, L.breachBar.h, 5);
        const remainRatio = import_phaser.default.Math.Clamp(bp.breachTime / bp.maxBreachTime, 0, 1);
        const barCol = remainRatio > 0.45 ? 62975 : remainRatio > 0.25 ? PALETTE.gold : PALETTE.danger;
        g.fillStyle(barCol, 0.95);
        g.fillRoundedRect(
          L.breachBar.x,
          L.breachBar.y,
          Math.max(4, L.breachBar.w * remainRatio),
          L.breachBar.h,
          5
        );
      }
      g.fillStyle(332575, 0.9);
      g.fillRoundedRect(L.nextBox.x, L.nextBox.y, L.nextBox.w, L.nextBox.h, 8);
      g.lineStyle(1.3, 1591395, 0.85);
      g.strokeRoundedRect(L.nextBox.x, L.nextBox.y, L.nextBox.w, L.nextBox.h, 8);
      if (this.nextBlueprint) {
        const nb = this.nextBlueprint;
        const cInfo = RECEPTOR_COLORS[nb.receptor.color];
        const sInfo = RECEPTOR_SHAPES[nb.receptor.shape];
        this.texts.nextSpec.setText(`${cInfo.label} ${sInfo.label}`).setColor(cInfo.css);
        drawReceptorShape(
          g,
          nb.receptor.shape,
          nb.receptor.color,
          L.nextBox.x + L.nextBox.w - (L.compact ? 22 : 28),
          L.nextBox.y + L.nextBox.h / 2,
          L.compact ? 13 : 17,
          { hollow: true, glow: true }
        );
      }
    }
    drawConveyorLanes(g) {
      const L = this.layout;
      for (const lane of L.lanes) {
        const isSelected = lane.index === this.selectedLane && this.screen === "playing";
        const cloggedCount = this.cells.filter((c) => c.lane === lane.index && c.clogged).length;
        const isClogged = cloggedCount > 0;
        g.fillStyle(PALETTE.laneBg, 0.88);
        g.fillRoundedRect(lane.track.x, lane.track.y, lane.track.w, lane.track.h, 9);
        const borderCol = isClogged ? PALETTE.laneClog : isSelected ? 62975 : PALETTE.laneBorder;
        g.lineStyle(isSelected || isClogged ? 2.2 : 1.4, borderCol, isSelected || isClogged ? 0.95 : 0.7);
        g.strokeRoundedRect(lane.track.x, lane.track.y, lane.track.w, lane.track.h, 9);
        g.lineStyle(1.6, isClogged ? PALETTE.laneClog : 1462638, isClogged ? 0.4 : 0.45);
        const step = 36;
        const startX = lane.track.x + 12 + this.scrollOffset % step;
        const chevH = lane.track.h * 0.24;
        for (let cx = startX; cx < lane.track.x + lane.track.w - 16; cx += step) {
          g.beginPath();
          g.moveTo(cx - 7, lane.centerY - chevH);
          g.lineTo(cx + 4, lane.centerY);
          g.lineTo(cx - 7, lane.centerY + chevH);
          g.strokePath();
        }
        const gateZoneX = lane.gateX - lane.cellRadius * 1.15;
        g.lineStyle(1.4, isClogged ? PALETTE.laneClog : 62975, 0.45);
        g.strokeRoundedRect(
          gateZoneX,
          lane.track.y + 5,
          lane.track.x + lane.track.w - gateZoneX - 5,
          lane.track.h - 10,
          6
        );
        const hasCells = this.cells.some((c) => c.lane === lane.index);
        g.fillStyle(isClogged ? 6038036 : hasCells ? 3019552 : 728363, 0.92);
        g.fillRoundedRect(lane.divertBtn.x, lane.divertBtn.y, lane.divertBtn.w, lane.divertBtn.h, 8);
        g.lineStyle(1.6, isClogged ? 16751872 : hasCells ? 16731501 : 1720921, 0.9);
        g.strokeRoundedRect(lane.divertBtn.x, lane.divertBtn.y, lane.divertBtn.w, lane.divertBtn.h, 8);
      }
      for (const cell of this.cells) {
        const lane = L.lanes[cell.lane];
        const isHovered = cell.id === this.hoveredCellId;
        drawImmuneCell(
          g,
          cell.x,
          cell.y,
          lane.cellRadius * cell.scale,
          cell.kind,
          cell.receptor.shape,
          cell.receptor.color,
          {
            highlighted: isHovered,
            clogged: cell.clogged,
            pulse: cell.pulsePhase
          }
        );
      }
    }
    drawActivationGate(g) {
      const L = this.layout;
      const slot = this.chamber;
      const bp = this.activeBlueprint;
      const borderCol = !slot ? 1792634 : slot.isMatch ? PALETTE.success : PALETTE.danger;
      this.drawPanel(g, L.gate, borderCol, 0.88);
      const dockT = slot && slot.isMatch ? slot.dockProgress : 0;
      const helperY = import_phaser.default.Math.Linear(L.helperStartY, L.helperDockedY, dockT);
      drawHelperTCell(
        g,
        L.chamberCenterX,
        helperY,
        Math.max(12, L.chamberRadius * 0.44),
        Boolean(slot && slot.isMatch),
        this.elapsedSec
      );
      g.fillStyle(332575, 0.95);
      g.fillCircle(L.chamberCenterX, L.chamberCenterY, L.chamberRadius * 1.18);
      g.lineStyle(2.2, borderCol, 0.9);
      g.strokeCircle(L.chamberCenterX, L.chamberCenterY, L.chamberRadius * 1.18);
      if (bp && !slot) {
        drawReceptorShape(
          g,
          bp.receptor.shape,
          bp.receptor.color,
          L.chamberCenterX,
          L.chamberCenterY,
          L.chamberRadius * 0.62,
          { hollow: true, alpha: 0.35, glow: false }
        );
        this.texts.chamberStatus.setText("STEP 1: LOCK MATCH").setColor(PALETTE.textMuted);
      } else if (slot) {
        drawImmuneCell(
          g,
          L.chamberCenterX,
          L.chamberCenterY,
          L.chamberRadius * 0.92,
          slot.cell.kind,
          slot.cell.receptor.shape,
          slot.cell.receptor.color,
          { highlighted: slot.isMatch, pulse: this.elapsedSec }
        );
        if (slot.isMatch) {
          this.texts.chamberStatus.setText("STEP 2: CO-STIMULATE!").setColor(PALETTE.successCss);
        } else {
          this.texts.chamberStatus.setText("MISMATCH \u2014 ABORT!").setColor(PALETTE.dangerCss);
        }
      }
      const coActive = Boolean(slot);
      const coMatch = Boolean(slot && slot.isMatch);
      const coPulse = coMatch ? 0.88 + 0.12 * Math.sin(this.elapsedSec * 10) : 1;
      g.fillStyle(
        coMatch ? 5046152 : coActive ? 16726876 : 862264,
        coActive ? coPulse : 0.85
      );
      g.fillRoundedRect(L.btnCoStim.x, L.btnCoStim.y, L.btnCoStim.w, L.btnCoStim.h, 8);
      g.lineStyle(2, coMatch ? 12255183 : coActive ? 16751274 : 1986411, 0.95);
      g.strokeRoundedRect(L.btnCoStim.x, L.btnCoStim.y, L.btnCoStim.w, L.btnCoStim.h, 8);
      this.texts.btnCoStim.setText(coMatch ? "CO-STIMULATE [SPACE]" : coActive ? "FIRE (AUTOIMMUNE!)" : "CO-STIMULATE").setColor(coMatch ? "#04141d" : coActive ? "#ffffff" : "#4a7a94");
      g.fillStyle(slot && !slot.isMatch ? 7018538 : 1906473, 0.92);
      g.fillRoundedRect(L.btnAbort.x, L.btnAbort.y, L.btnAbort.w, L.btnAbort.h, 8);
      g.lineStyle(1.6, slot && !slot.isMatch ? 16735866 : 6698573, 0.9);
      g.strokeRoundedRect(L.btnAbort.x, L.btnAbort.y, L.btnAbort.w, L.btnAbort.h, 8);
      this.texts.btnAbort.setText(slot ? "ABORT CHAMBER [X]" : "DIVERT LANE [X]");
      const zapReady = this.energy >= GAME_CONSTANTS.ZAP_COST;
      g.fillStyle(zapReady ? 3878662 : 662569, 0.94);
      g.fillRoundedRect(L.btnZap.x, L.btnZap.y, L.btnZap.w, L.btnZap.h, 8);
      g.lineStyle(zapReady ? 2.2 : 1.4, zapReady ? PALETTE.gold : 1852766, zapReady ? 1 : 0.7);
      g.strokeRoundedRect(L.btnZap.x, L.btnZap.y, L.btnZap.w, L.btnZap.h, 8);
      this.texts.btnZap.setText(zapReady ? "AUTO-ZAP READY! [E]" : `AUTO-ZAP (${Math.round(this.energy)}/50%)`).setColor(zapReady ? PALETTE.goldCss : "#53829c");
    }
    drawFx(fx) {
      for (const cw of this.clonalWaves) {
        const hex = RECEPTOR_COLORS[cw.color].hex;
        for (const p of cw.particles) {
          if (!p.alive || cw.elapsed < p.delay) continue;
          fx.fillStyle(hex, 0.25);
          fx.fillCircle(p.x, p.y, 13);
          drawReceptorShape(fx, cw.shape, cw.color, p.x, p.y, 8, { glow: false });
        }
      }
      for (const arc of this.zapArcs) {
        const a = arc.life / arc.maxLife;
        fx.lineStyle(6, arc.color, 0.35 * a);
        fx.beginPath();
        arc.points.forEach((pt, i) => i === 0 ? fx.moveTo(pt.x, pt.y) : fx.lineTo(pt.x, pt.y));
        fx.strokePath();
        fx.lineStyle(2.5, 16777215, 0.95 * a);
        fx.beginPath();
        arc.points.forEach((pt, i) => i === 0 ? fx.moveTo(pt.x, pt.y) : fx.lineTo(pt.x, pt.y));
        fx.strokePath();
      }
      for (const s of this.sparks) {
        const a = import_phaser.default.Math.Clamp(s.life / s.maxLife, 0, 1);
        fx.fillStyle(s.color, a);
        fx.fillCircle(s.x, s.y, s.size * a);
      }
      if (this.flashAlpha > 0.01) {
        fx.fillStyle(this.flashColor, this.flashAlpha);
        fx.fillRect(0, 0, this.layout.w, this.layout.h);
      }
      for (let i = 0; i < this.floatingTextPool.length; i++) {
        const ft = this.floatingTextPool[i];
        const item = this.callouts[i];
        if (item) {
          const alpha = import_phaser.default.Math.Clamp(item.life / (item.maxLife * 0.45), 0, 1);
          ft.setVisible(true).setText(item.text).setColor(item.color).setScale(item.scale).setAlpha(alpha).setPosition(item.x, item.y);
        } else {
          ft.setVisible(false);
        }
      }
      if (this.waveBannerTimer > 0 && this.screen === "playing") {
        const a = import_phaser.default.Math.Clamp(this.waveBannerTimer * 1.5, 0, 1);
        this.texts.waveBanner.setVisible(true).setText(this.waveBannerText).setAlpha(a);
      } else {
        this.texts.waveBanner.setVisible(false);
      }
    }
    drawOverlays(ov) {
      const L = this.layout;
      const showTitle = this.screen === "title";
      const showModal = this.screen === "gameover" || this.screen === "victory";
      this.texts.titleMain.setVisible(showTitle);
      this.texts.titleSub.setVisible(showTitle);
      this.texts.titleSteps.setVisible(showTitle);
      this.texts.titleHint.setVisible(showTitle);
      this.texts.titleBest.setVisible(showTitle && this.bestScore > 0);
      this.texts.titleCta.setVisible(showTitle);
      this.texts.modalTitle.setVisible(showModal);
      this.texts.modalSub.setVisible(showModal);
      this.texts.modalStats.setVisible(showModal);
      this.texts.modalCta.setVisible(showModal);
      if (showTitle) {
        ov.fillStyle(199700, 0.78);
        ov.fillRect(0, 0, L.w, L.h);
        const demoY = L.h * 0.42;
        const shapes = [
          { s: "triangle", c: "cyan" },
          { s: "hexagon", c: "magenta" },
          { s: "diamond", c: "lime" },
          { s: "crescent", c: "amber" },
          { s: "star", c: "cyan" }
        ];
        const spacing = Math.min(62, L.w * 0.11);
        const startX = L.w / 2 - (shapes.length - 1) * spacing / 2;
        shapes.forEach((item, idx) => {
          drawReceptorShape(
            ov,
            item.s,
            item.c,
            startX + idx * spacing,
            demoY,
            L.compact ? 12 : 16,
            { rotation: Math.sin(this.elapsedSec * 1.4 + idx) * 0.15 }
          );
        });
        if (this.bestScore > 0) {
          this.texts.titleBest.setText(`BEST SCORE: ${this.bestScore}   \u2022   HIGHEST WAVE: ${this.bestWave}`);
        }
        const r = this.titleCtaRect;
        const pulse = 0.92 + 0.08 * Math.sin(this.elapsedSec * 5);
        ov.fillStyle(62975, pulse);
        ov.fillRoundedRect(r.x, r.y, r.w, r.h, 12);
        ov.lineStyle(2.5, 16777215, 0.9);
        ov.strokeRoundedRect(r.x, r.y, r.w, r.h, 12);
      } else if (showModal) {
        ov.fillStyle(199700, 0.86);
        ov.fillRect(0, 0, L.w, L.h);
        const isWin = this.screen === "victory";
        const cardW = Math.min(540, L.w * 0.88);
        const cardH = Math.min(340, L.h * 0.78);
        const cardX = (L.w - cardW) / 2;
        const cardY = (L.h - cardH) / 2;
        ov.fillStyle(465449, 0.95);
        ov.fillRoundedRect(cardX, cardY, cardW, cardH, 16);
        ov.lineStyle(2.5, isWin ? PALETTE.success : PALETTE.danger, 0.95);
        ov.strokeRoundedRect(cardX, cardY, cardW, cardH, 16);
        const acc = this.matchesAttempted > 0 ? Math.round(this.matchesCorrect / this.matchesAttempted * 100) : 100;
        this.texts.modalTitle.setText(isWin ? "HOST PROTECTED!" : "IMMUNE BREACH").setColor(isWin ? PALETTE.successCss : PALETTE.dangerCss);
        this.texts.modalSub.setText(
          isWin ? "ALL 5 PATHOGEN WAVES NEUTRALIZED BY CLONAL EXPANSION" : "HOST INTEGRITY DEPLETED \u2014 RECALIBRATE RECEPTOR SORTING"
        );
        this.texts.modalStats.setText(
          `FINAL SCORE: ${this.score}    \u2022    BEST: ${this.bestScore}
WAVE: ${this.waveIndex + 1}/${WAVE_CONFIGS.length}    \u2022    CLONES DEPLOYED: ${this.clonesLaunched}    \u2022    ACCURACY: ${acc}%`
        );
        const r = this.modalCtaRect;
        ov.fillStyle(isWin ? PALETTE.success : 62975, 0.96);
        ov.fillRoundedRect(r.x, r.y, r.w, r.h, 12);
        ov.lineStyle(2, 16777215, 0.9);
        ov.strokeRoundedRect(r.x, r.y, r.w, r.h, 12);
      } else if (this.paused) {
        ov.fillStyle(199700, 0.65);
        ov.fillRect(0, 0, L.w, L.h);
        this.texts.waveBanner.setVisible(true).setText("PAUSED  \u2014  CLICK OR PRESS P TO RESUME").setAlpha(1);
      }
    }
    getSnapshot() {
      const cfg = this.currentWaveConfig();
      const lane = this.layout.lanes[this.selectedLane] ?? this.layout.lanes[0];
      return {
        screen: this.screen,
        score: this.score,
        bestScore: this.bestScore,
        lives: Math.ceil(this.integrity / 20),
        integrity: this.integrity,
        wave: cfg.wave,
        maxWaves: WAVE_CONFIGS.length,
        waveClears: this.waveClears,
        waveTarget: cfg.targetClears,
        energy: this.energy,
        combo: this.combo,
        clonesLaunched: this.clonesLaunched,
        paused: this.paused,
        muted: gameAudio.isMuted(),
        chamberLocked: Boolean(this.chamber),
        chamberMatch: Boolean(this.chamber?.isMatch),
        selectedLane: this.selectedLane,
        activeBlueprint: this.activeBlueprint ? {
          shape: this.activeBlueprint.receptor.shape,
          color: this.activeBlueprint.receptor.color,
          name: this.activeBlueprint.name
        } : null,
        player: {
          x: lane ? Math.round(lane.gateX) : 0,
          y: lane ? Math.round(lane.centerY) : 0,
          lane: this.selectedLane
        }
      };
    }
    syncWindowState() {
      if (window.game) {
        window.game.state = this.getSnapshot();
      }
    }
    registerWindowHandle() {
      const self = this;
      window.game = {
        state: this.getSnapshot(),
        sim(seconds) {
          const steps = Math.max(1, Math.round(seconds * 60));
          const dt = seconds / steps;
          for (let i = 0; i < steps; i++) {
            self.stepSimulation(dt);
          }
          self.renderFrame();
          self.syncWindowState();
        },
        pause() {
          self.paused = true;
          self.syncWindowState();
        },
        resume() {
          self.paused = false;
          self.syncWindowState();
        },
        startGame() {
          self.startNewRun();
        },
        restartGame() {
          self.startNewRun();
        },
        triggerZap() {
          return self.triggerAutoCorrectZap();
        },
        selectMatchingCell() {
          if (!self.activeBlueprint) return false;
          const match = self.cells.find(
            (c) => self.receptorsMatch(c.receptor, self.activeBlueprint.receptor)
          );
          if (!match) return false;
          return self.selectCellForChamber(match);
        },
        confirmCoStimulation() {
          return self.confirmCoStimulation();
        }
      };
    }
  };

  // src/main.ts
  async function boot() {
    if (document.fonts && document.fonts.ready) {
      try {
        await document.fonts.ready;
      } catch {
      }
    }
    const container = document.getElementById("game-container") ?? document.body;
    const config = {
      type: import_phaser2.default.AUTO,
      parent: container,
      backgroundColor: "#040d16",
      scale: {
        mode: import_phaser2.default.Scale.RESIZE,
        width: window.innerWidth,
        height: window.innerHeight
      },
      render: {
        antialias: true,
        mipmapFilter: "LINEAR_MIPMAP_LINEAR"
      },
      scene: [GameScene]
    };
    const game = new import_phaser2.default.Game(config);
    game.canvas?.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
    });
  }
  void boot();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLUpzejlhRi9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uL3NyYy9tYWluLnRzIiwgIi4uL3NyYy9zY2VuZXMvR2FtZVNjZW5lLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0udHMiLCAiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpby50cyIsICIuLi9zcmMvYXVkaW8udHMiLCAiLi4vc3JjL2NvbmZpZy50cyIsICIuLi9zcmMvbGF5b3V0LnRzIiwgIi4uL3NyYy92ZWN0b3JSZW5kZXJlci50cyJdLAogICJzb3VyY2VzQ29udGVudCI6IFsibW9kdWxlLmV4cG9ydHMgPSBnbG9iYWxUaGlzLlBoYXNlcjtcbiIsICJpbXBvcnQgUGhhc2VyIGZyb20gJ3BoYXNlcic7XG5pbXBvcnQgeyBHYW1lU2NlbmUgfSBmcm9tICcuL3NjZW5lcy9HYW1lU2NlbmUnO1xuXG5hc3luYyBmdW5jdGlvbiBib290KCk6IFByb21pc2U8dm9pZD4ge1xuICAvLyBXYWl0IGZvciBsb2NhbCBDaGFrcmFQZXRjaCBAZm9udC1mYWNlIGJlZm9yZSByZW5kZXJpbmcgY2FudmFzIHR5cG9ncmFwaHlcbiAgaWYgKGRvY3VtZW50LmZvbnRzICYmIGRvY3VtZW50LmZvbnRzLnJlYWR5KSB7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IGRvY3VtZW50LmZvbnRzLnJlYWR5O1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gUHJvY2VlZCBldmVuIGlmIGZvbnQgcmVhZGluZXNzIHJlamVjdHNcbiAgICB9XG4gIH1cblxuICBjb25zdCBjb250YWluZXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZ2FtZS1jb250YWluZXInKSA/PyBkb2N1bWVudC5ib2R5O1xuXG4gIGNvbnN0IGNvbmZpZzogUGhhc2VyLlR5cGVzLkNvcmUuR2FtZUNvbmZpZyA9IHtcbiAgICB0eXBlOiBQaGFzZXIuQVVUTyxcbiAgICBwYXJlbnQ6IGNvbnRhaW5lcixcbiAgICBiYWNrZ3JvdW5kQ29sb3I6ICcjMDQwZDE2JyxcbiAgICBzY2FsZToge1xuICAgICAgbW9kZTogUGhhc2VyLlNjYWxlLlJFU0laRSxcbiAgICAgIHdpZHRoOiB3aW5kb3cuaW5uZXJXaWR0aCxcbiAgICAgIGhlaWdodDogd2luZG93LmlubmVySGVpZ2h0LFxuICAgIH0sXG4gICAgcmVuZGVyOiB7XG4gICAgICBhbnRpYWxpYXM6IHRydWUsXG4gICAgICBtaXBtYXBGaWx0ZXI6ICdMSU5FQVJfTUlQTUFQX0xJTkVBUicsXG4gICAgfSxcbiAgICBzY2VuZTogW0dhbWVTY2VuZV0sXG4gIH07XG5cbiAgY29uc3QgZ2FtZSA9IG5ldyBQaGFzZXIuR2FtZShjb25maWcpO1xuXG4gIC8vIEd1YXJkIFdlYkdMIGNvbnRleHQgbG9zcyBncmFjZWZ1bGx5XG4gIGdhbWUuY2FudmFzPy5hZGRFdmVudExpc3RlbmVyKCd3ZWJnbGNvbnRleHRsb3N0JywgKGUpID0+IHtcbiAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gIH0pO1xufVxuXG52b2lkIGJvb3QoKTtcbiIsICJpbXBvcnQgUGhhc2VyIGZyb20gJ3BoYXNlcic7XG5pbXBvcnQgeyBsb2FkU3RhdGUsIHJlZ2lzdGVyQXV0b1NhdmUsIHNhdmVTdGF0ZSB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuaW1wb3J0IHsgZ2FtZUF1ZGlvIH0gZnJvbSAnLi4vYXVkaW8nO1xuaW1wb3J0IHtcbiAgREVGQVVMVF9TQVZFLFxuICBHQU1FX0NPTlNUQU5UUyxcbiAgUEFMRVRURSxcbiAgUEFUSE9HRU5fUFJFRklYRVMsXG4gIFJFQ0VQVE9SX0NPTE9SUyxcbiAgUkVDRVBUT1JfU0hBUEVTLFxuICBXQVZFX0NPTkZJR1MsXG59IGZyb20gJy4uL2NvbmZpZyc7XG5pbXBvcnQgeyBjb21wdXRlTGF5b3V0LCBwb2ludEluUmVjdCwgdHlwZSBHYW1lTGF5b3V0LCB0eXBlIFJlY3QgfSBmcm9tICcuLi9sYXlvdXQnO1xuaW1wb3J0IHR5cGUge1xuICBBbnRpZ2VuQmx1ZXByaW50LFxuICBDZWxsS2luZCxcbiAgQ2hhbWJlclNsb3QsXG4gIENsb25hbFBhcnRpY2xlLFxuICBDbG9uYWxXYXZlLFxuICBDb252ZXlvckNlbGwsXG4gIEZsb2F0aW5nQ2FsbG91dCxcbiAgR2FtZVNjcmVlbixcbiAgR2FtZVN0YXRlU25hcHNob3QsXG4gIFJlY2VwdG9yQ29sb3IsXG4gIFJlY2VwdG9yU2hhcGUsXG4gIFJlY2VwdG9yU3BlYyxcbiAgU2F2ZVJlY29yZCxcbiAgU3BhcmtQYXJ0aWNsZSxcbiAgV2F2ZUNvbmZpZyxcbiAgWmFwQXJjLFxufSBmcm9tICcuLi90eXBlcyc7XG5pbXBvcnQge1xuICBkcmF3QW50aWdlbkJsdWVwcmludCxcbiAgZHJhd0hlbHBlclRDZWxsLFxuICBkcmF3SW1tdW5lQ2VsbCxcbiAgZHJhd1JlY2VwdG9yU2hhcGUsXG59IGZyb20gJy4uL3ZlY3RvclJlbmRlcmVyJztcblxuY29uc3QgU1RPUkFHRV9LRVkgPSAnbHltcGhfbm9kZV9tYXRjaG1ha2VyX3JlY29yZHMnO1xuXG5leHBvcnQgY2xhc3MgR2FtZVNjZW5lIGV4dGVuZHMgUGhhc2VyLlNjZW5lIHtcbiAgcHJpdmF0ZSBsYXlvdXQhOiBHYW1lTGF5b3V0O1xuICBwcml2YXRlIGJnSW1hZ2UhOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHByaXZhdGUgd29ybGRHZnghOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgZnhHZnghOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgb3ZlcmxheUdmeCE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcblxuICAvLyBQZXJzaXN0ZW50IEhVRCAmIFBhbmVsIHRleHQgb2JqZWN0c1xuICBwcml2YXRlIHRleHRzOiBSZWNvcmQ8c3RyaW5nLCBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dD4gPSB7fTtcbiAgcHJpdmF0ZSBmbG9hdGluZ1RleHRQb29sOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dFtdID0gW107XG4gIHByaXZhdGUgbGFuZURpdmVydFRleHRzOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dFtdID0gW107XG5cbiAgLy8gR2FtZSBzdGF0ZVxuICBwcml2YXRlIHNjcmVlbjogR2FtZVNjcmVlbiA9ICd0aXRsZSc7XG4gIHByaXZhdGUgcGF1c2VkID0gZmFsc2U7XG4gIHByaXZhdGUgc2NvcmUgPSAwO1xuICBwcml2YXRlIGJlc3RTY29yZSA9IDA7XG4gIHByaXZhdGUgYmVzdFdhdmUgPSAxO1xuICBwcml2YXRlIHRvdGFsQ2xvbmVzTGlmZXRpbWUgPSAwO1xuICBwcml2YXRlIGludGVncml0eTogbnVtYmVyID0gR0FNRV9DT05TVEFOVFMuTUFYX0lOVEVHUklUWTtcbiAgcHJpdmF0ZSBlbmVyZ3kgPSAzMDtcbiAgcHJpdmF0ZSB3YXZlSW5kZXggPSAwO1xuICBwcml2YXRlIHdhdmVDbGVhcnMgPSAwO1xuICBwcml2YXRlIGNvbWJvID0gMDtcbiAgcHJpdmF0ZSBjbG9uZXNMYXVuY2hlZCA9IDA7XG4gIHByaXZhdGUgbWF0Y2hlc0F0dGVtcHRlZCA9IDA7XG4gIHByaXZhdGUgbWF0Y2hlc0NvcnJlY3QgPSAwO1xuXG4gIC8vIEVudGl0aWVzXG4gIHByaXZhdGUgbmV4dEVudGl0eUlkID0gMTtcbiAgcHJpdmF0ZSBhY3RpdmVCbHVlcHJpbnQ6IEFudGlnZW5CbHVlcHJpbnQgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBuZXh0Qmx1ZXByaW50OiBBbnRpZ2VuQmx1ZXByaW50IHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgY2VsbHM6IENvbnZleW9yQ2VsbFtdID0gW107XG4gIHByaXZhdGUgY2hhbWJlcjogQ2hhbWJlclNsb3QgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBjbG9uYWxXYXZlczogQ2xvbmFsV2F2ZVtdID0gW107XG4gIHByaXZhdGUgc3BhcmtzOiBTcGFya1BhcnRpY2xlW10gPSBbXTtcbiAgcHJpdmF0ZSBjYWxsb3V0czogRmxvYXRpbmdDYWxsb3V0W10gPSBbXTtcbiAgcHJpdmF0ZSB6YXBBcmNzOiBaYXBBcmNbXSA9IFtdO1xuXG4gIC8vIFRpbWVycyAmIGZlZWRiYWNrXG4gIHByaXZhdGUgZWxhcHNlZFNlYyA9IDA7XG4gIHByaXZhdGUgc3Bhd25UaW1lciA9IDA7XG4gIHByaXZhdGUgc2Nyb2xsT2Zmc2V0ID0gMDtcbiAgcHJpdmF0ZSBmbGFzaEFscGhhID0gMDtcbiAgcHJpdmF0ZSBmbGFzaENvbG9yID0gMHgwMGY1ZmY7XG4gIHByaXZhdGUgc2hha2VUaW1lciA9IDA7XG4gIHByaXZhdGUgd2F2ZUJhbm5lclRpbWVyID0gMDtcbiAgcHJpdmF0ZSB3YXZlQmFubmVyVGV4dCA9ICcnO1xuICBwcml2YXRlIHNlbGVjdGVkTGFuZSA9IDE7XG4gIHByaXZhdGUgaG92ZXJlZENlbGxJZDogbnVtYmVyIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgYW1iaWVudERvdHM6IEFycmF5PHsgeDogbnVtYmVyOyB5OiBudW1iZXI7IHI6IG51bWJlcjsgc3BlZWQ6IG51bWJlcjsgYWxwaGE6IG51bWJlciB9PiA9IFtdO1xuXG4gIC8vIElucHV0IHN0YXRlXG4gIHByaXZhdGUgZ2FtZXBhZENvb2xkb3duID0gMDtcbiAgcHJpdmF0ZSB0aXRsZUN0YVJlY3Q6IFJlY3QgPSB7IHg6IDAsIHk6IDAsIHc6IDAsIGg6IDAgfTtcbiAgcHJpdmF0ZSBtb2RhbEN0YVJlY3Q6IFJlY3QgPSB7IHg6IDAsIHk6IDAsIHc6IDAsIGg6IDAgfTtcbiAgcHJpdmF0ZSB1bnN1YnNjcmliZUF1dG9TYXZlOiAoKCkgPT4gdm9pZCkgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBvblJlc2l6ZUJvdW5kPzogKGdhbWVTaXplOiBQaGFzZXIuU3RydWN0cy5TaXplKSA9PiB2b2lkO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHN1cGVyKHsga2V5OiAnR2FtZVNjZW5lJyB9KTtcbiAgfVxuXG4gIHByZWxvYWQoKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLnRleHR1cmVzLmV4aXN0cygnYmdfbHltcGhfbm9kZScpKSB7XG4gICAgICB0aGlzLmxvYWQuaW1hZ2UoJ2JnX2x5bXBoX25vZGUnLCAnYXNzZXRzL2ltYWdlcy9iZ19seW1waF9ub2RlLnBuZycpO1xuICAgIH1cbiAgfVxuXG4gIGNyZWF0ZSgpOiB2b2lkIHtcbiAgICAvLyBSZXNldCBwZXItcnVuIGZsYWdzIGNsZWFubHkgb24gc2NlbmUgcmVzdGFydFxuICAgIHRoaXMuc2NyZWVuID0gJ3RpdGxlJztcbiAgICB0aGlzLnBhdXNlZCA9IGZhbHNlO1xuICAgIHRoaXMuaG92ZXJlZENlbGxJZCA9IG51bGw7XG4gICAgdGhpcy5jZWxscyA9IFtdO1xuICAgIHRoaXMuY2hhbWJlciA9IG51bGw7XG4gICAgdGhpcy5jbG9uYWxXYXZlcyA9IFtdO1xuICAgIHRoaXMuc3BhcmtzID0gW107XG4gICAgdGhpcy5jYWxsb3V0cyA9IFtdO1xuICAgIHRoaXMuemFwQXJjcyA9IFtdO1xuICAgIHRoaXMuZWxhcHNlZFNlYyA9IDA7XG4gICAgdGhpcy5mbGFzaEFscGhhID0gMDtcbiAgICB0aGlzLnNoYWtlVGltZXIgPSAwO1xuICAgIHRoaXMud2F2ZUJhbm5lclRpbWVyID0gMDtcbiAgICB0aGlzLnNlbGVjdGVkTGFuZSA9IDE7XG5cbiAgICAvLyBQcmVsb2FkIGF1ZGlvIGFzc2V0cyBhc3luY2hyb25vdXNseVxuICAgIHZvaWQgZ2FtZUF1ZGlvLnByZWxvYWQoKTtcblxuICAgIC8vIEh5ZHJhdGUgc2F2ZWQgcmVjb3Jkc1xuICAgIHZvaWQgdGhpcy5oeWRyYXRlU2F2ZSgpO1xuXG4gICAgLy8gUmVnaXN0ZXIgYXV0by1zYXZlXG4gICAgdGhpcy51bnN1YnNjcmliZUF1dG9TYXZlID0gcmVnaXN0ZXJBdXRvU2F2ZShcbiAgICAgICgpID0+ICh7XG4gICAgICAgIFtTVE9SQUdFX0tFWV06IHtcbiAgICAgICAgICBzY2hlbWFWZXJzaW9uOiAxLFxuICAgICAgICAgIGJlc3RTY29yZTogTWF0aC5tYXgodGhpcy5iZXN0U2NvcmUsIHRoaXMuc2NvcmUpLFxuICAgICAgICAgIGJlc3RXYXZlOiBNYXRoLm1heCh0aGlzLmJlc3RXYXZlLCB0aGlzLndhdmVJbmRleCArIDEpLFxuICAgICAgICAgIHRvdGFsQ2xvbmVzOiB0aGlzLnRvdGFsQ2xvbmVzTGlmZXRpbWUgKyB0aGlzLmNsb25lc0xhdW5jaGVkLFxuICAgICAgICB9IHNhdGlzZmllcyBTYXZlUmVjb3JkLFxuICAgICAgfSksXG4gICAgICB7IGludGVydmFsTXM6IDEyMDAwIH1cbiAgICApO1xuXG4gICAgLy8gTGF5b3V0XG4gICAgdGhpcy5sYXlvdXQgPSBjb21wdXRlTGF5b3V0KHRoaXMuc2NhbGUud2lkdGgsIHRoaXMuc2NhbGUuaGVpZ2h0KTtcblxuICAgIC8vIEJhY2tncm91bmQgaW1hZ2VcbiAgICB0aGlzLmJnSW1hZ2UgPSB0aGlzLmFkZC5pbWFnZSh0aGlzLmxheW91dC53IC8gMiwgdGhpcy5sYXlvdXQuaCAvIDIsICdiZ19seW1waF9ub2RlJyk7XG4gICAgdGhpcy5iZ0ltYWdlLnNldEFscGhhKDAuNzUpO1xuICAgIHRoaXMuZml0QmFja2dyb3VuZCgpO1xuXG4gICAgLy8gQW1iaWVudCBiaW8tcGxhc21hIGZsb2F0aW5nIGRvdHNcbiAgICB0aGlzLmFtYmllbnREb3RzID0gQXJyYXkuZnJvbSh7IGxlbmd0aDogMjggfSwgKCkgPT4gKHtcbiAgICAgIHg6IE1hdGgucmFuZG9tKCksXG4gICAgICB5OiBNYXRoLnJhbmRvbSgpLFxuICAgICAgcjogMS41ICsgTWF0aC5yYW5kb20oKSAqIDMsXG4gICAgICBzcGVlZDogMC4wMDggKyBNYXRoLnJhbmRvbSgpICogMC4wMTgsXG4gICAgICBhbHBoYTogMC4xNCArIE1hdGgucmFuZG9tKCkgKiAwLjI1LFxuICAgIH0pKTtcblxuICAgIC8vIExheWVyZWQgR3JhcGhpY3NcbiAgICB0aGlzLndvcmxkR2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCgxMCk7XG4gICAgdGhpcy5meEdmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoMjApO1xuICAgIHRoaXMub3ZlcmxheUdmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoNDApO1xuXG4gICAgdGhpcy5jcmVhdGVUZXh0T2JqZWN0cygpO1xuICAgIHRoaXMucG9zaXRpb25UZXh0T2JqZWN0cygpO1xuICAgIHRoaXMuc2V0dXBJbnB1dHMoKTtcbiAgICB0aGlzLnJlZ2lzdGVyV2luZG93SGFuZGxlKCk7XG5cbiAgICAvLyBTZWVkIGRlY29yYXRpdmUgcHJldmlldyBzdGF0ZSBvbiB0aXRsZSBzY3JlZW4gc28gYmFja2dyb3VuZCBpcyBhbGl2ZVxuICAgIHRoaXMuc2VlZFRpdGxlQmFja2dyb3VuZENlbGxzKCk7XG5cbiAgICAvLyBSZXNpemUgbGlzdGVuZXIgd2l0aCBjbGVhbiB0ZWFyZG93blxuICAgIHRoaXMub25SZXNpemVCb3VuZCA9IChnYW1lU2l6ZTogUGhhc2VyLlN0cnVjdHMuU2l6ZSkgPT4ge1xuICAgICAgdGhpcy5oYW5kbGVSZXNpemUoZ2FtZVNpemUud2lkdGgsIGdhbWVTaXplLmhlaWdodCk7XG4gICAgfTtcbiAgICB0aGlzLnNjYWxlLm9uKCdyZXNpemUnLCB0aGlzLm9uUmVzaXplQm91bmQpO1xuXG4gICAgdGhpcy5ldmVudHMub25jZSgnc2h1dGRvd24nLCAoKSA9PiB7XG4gICAgICBpZiAodGhpcy5vblJlc2l6ZUJvdW5kKSB7XG4gICAgICAgIHRoaXMuc2NhbGUub2ZmKCdyZXNpemUnLCB0aGlzLm9uUmVzaXplQm91bmQpO1xuICAgICAgfVxuICAgICAgaWYgKHRoaXMudW5zdWJzY3JpYmVBdXRvU2F2ZSkge1xuICAgICAgICB0aGlzLnVuc3Vic2NyaWJlQXV0b1NhdmUoKTtcbiAgICAgICAgdGhpcy51bnN1YnNjcmliZUF1dG9TYXZlID0gbnVsbDtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgYXN5bmMgaHlkcmF0ZVNhdmUoKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgY29uc3Qgc2F2ZWQgPSBhd2FpdCBsb2FkU3RhdGU8U2F2ZVJlY29yZD4oU1RPUkFHRV9LRVksIERFRkFVTFRfU0FWRSk7XG4gICAgaWYgKHNhdmVkICYmIHR5cGVvZiBzYXZlZCA9PT0gJ29iamVjdCcpIHtcbiAgICAgIHRoaXMuYmVzdFNjb3JlID0gTnVtYmVyLmlzRmluaXRlKHNhdmVkLmJlc3RTY29yZSkgPyBNYXRoLm1heCgwLCBzYXZlZC5iZXN0U2NvcmUpIDogMDtcbiAgICAgIHRoaXMuYmVzdFdhdmUgPSBOdW1iZXIuaXNGaW5pdGUoc2F2ZWQuYmVzdFdhdmUpID8gTWF0aC5tYXgoMSwgc2F2ZWQuYmVzdFdhdmUpIDogMTtcbiAgICAgIHRoaXMudG90YWxDbG9uZXNMaWZldGltZSA9IE51bWJlci5pc0Zpbml0ZShzYXZlZC50b3RhbENsb25lcykgPyBNYXRoLm1heCgwLCBzYXZlZC50b3RhbENsb25lcykgOiAwO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgcGVyc2lzdFJlY29yZHMoKTogdm9pZCB7XG4gICAgY29uc3QgdXBkYXRlZEJlc3QgPSBNYXRoLm1heCh0aGlzLmJlc3RTY29yZSwgdGhpcy5zY29yZSk7XG4gICAgY29uc3QgdXBkYXRlZFdhdmUgPSBNYXRoLm1heCh0aGlzLmJlc3RXYXZlLCB0aGlzLndhdmVJbmRleCArIDEpO1xuICAgIHRoaXMuYmVzdFNjb3JlID0gdXBkYXRlZEJlc3Q7XG4gICAgdGhpcy5iZXN0V2F2ZSA9IHVwZGF0ZWRXYXZlO1xuICAgIHZvaWQgc2F2ZVN0YXRlPFNhdmVSZWNvcmQ+KFNUT1JBR0VfS0VZLCB7XG4gICAgICBzY2hlbWFWZXJzaW9uOiAxLFxuICAgICAgYmVzdFNjb3JlOiB1cGRhdGVkQmVzdCxcbiAgICAgIGJlc3RXYXZlOiB1cGRhdGVkV2F2ZSxcbiAgICAgIHRvdGFsQ2xvbmVzOiB0aGlzLnRvdGFsQ2xvbmVzTGlmZXRpbWUgKyB0aGlzLmNsb25lc0xhdW5jaGVkLFxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBmaXRCYWNrZ3JvdW5kKCk6IHZvaWQge1xuICAgIGlmICghdGhpcy5iZ0ltYWdlIHx8ICF0aGlzLmxheW91dCkgcmV0dXJuO1xuICAgIHRoaXMuYmdJbWFnZS5zZXRQb3NpdGlvbih0aGlzLmxheW91dC53IC8gMiwgdGhpcy5sYXlvdXQuaCAvIDIpO1xuICAgIGNvbnN0IHNjYWxlWCA9IHRoaXMubGF5b3V0LncgLyBNYXRoLm1heCgxLCB0aGlzLmJnSW1hZ2Uud2lkdGgpO1xuICAgIGNvbnN0IHNjYWxlWSA9IHRoaXMubGF5b3V0LmggLyBNYXRoLm1heCgxLCB0aGlzLmJnSW1hZ2UuaGVpZ2h0KTtcbiAgICB0aGlzLmJnSW1hZ2Uuc2V0U2NhbGUoTWF0aC5tYXgoc2NhbGVYLCBzY2FsZVkpKTtcbiAgfVxuXG4gIHByaXZhdGUgbWFrZVRleHQoXG4gICAga2V5OiBzdHJpbmcsXG4gICAgdGV4dDogc3RyaW5nLFxuICAgIHNpemU6IG51bWJlcixcbiAgICBjb2xvcjogc3RyaW5nLFxuICAgIGJvbGQgPSB0cnVlLFxuICAgIGRlcHRoID0gMTVcbiAgKTogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQge1xuICAgIGNvbnN0IHQgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoMCwgMCwgdGV4dCwge1xuICAgICAgICBmb250RmFtaWx5OiAnQ2hha3JhUGV0Y2gsIHNhbnMtc2VyaWYnLFxuICAgICAgICBmb250U2l6ZTogYCR7c2l6ZX1weGAsXG4gICAgICAgIGZvbnRTdHlsZTogYm9sZCA/ICdib2xkJyA6ICdub3JtYWwnLFxuICAgICAgICBjb2xvcixcbiAgICAgICAgYWxpZ246ICdjZW50ZXInLFxuICAgICAgfSlcbiAgICAgIC5zZXREZXB0aChkZXB0aClcbiAgICAgIC5zZXRTaGFkb3coMCwgMiwgJ3JnYmEoMCwwLDAsMC44KScsIDQsIGZhbHNlLCB0cnVlKTtcbiAgICB0aGlzLnRleHRzW2tleV0gPSB0O1xuICAgIHJldHVybiB0O1xuICB9XG5cbiAgcHJpdmF0ZSBjcmVhdGVUZXh0T2JqZWN0cygpOiB2b2lkIHtcbiAgICB0aGlzLnRleHRzID0ge307XG4gICAgdGhpcy5sYW5lRGl2ZXJ0VGV4dHMgPSBbXTtcbiAgICB0aGlzLmZsb2F0aW5nVGV4dFBvb2wgPSBbXTtcblxuICAgIC8vIFRvcCBIVURcbiAgICB0aGlzLm1ha2VUZXh0KCdodWRJbnRlZ3JpdHlMYWJlbCcsICdJTlRFR1JJVFknLCAxMywgUEFMRVRURS50ZXh0TXV0ZWQsIHRydWUsIDE2KS5zZXRPcmlnaW4oMCwgMC41KTtcbiAgICB0aGlzLm1ha2VUZXh0KCdodWRJbnRlZ3JpdHlWYWwnLCAnMTAwJScsIDE2LCBQQUxFVFRFLnN1Y2Nlc3NDc3MsIHRydWUsIDE2KS5zZXRPcmlnaW4oMSwgMC41KTtcbiAgICB0aGlzLm1ha2VUZXh0KCdodWRXYXZlJywgJ1dBVkUgMS81JywgMTYsICcjMDBmNWZmJywgdHJ1ZSwgMTYpLnNldE9yaWdpbigwLjUsIDAuNSk7XG4gICAgdGhpcy5tYWtlVGV4dCgnaHVkU2NvcmUnLCAnU0NPUkUgMCcsIDE2LCBQQUxFVFRFLnRleHRQcmltYXJ5LCB0cnVlLCAxNikuc2V0T3JpZ2luKDAuNSwgMC41KTtcbiAgICB0aGlzLm1ha2VUZXh0KCdodWRDb21ibycsICdDT01CTyB4MScsIDE0LCBQQUxFVFRFLmdvbGRDc3MsIHRydWUsIDE2KS5zZXRPcmlnaW4oMC41LCAwLjUpO1xuICAgIHRoaXMubWFrZVRleHQoJ2h1ZEVuZXJneUxhYmVsJywgJ0VORVJHWScsIDEzLCBQQUxFVFRFLnRleHRNdXRlZCwgdHJ1ZSwgMTYpLnNldE9yaWdpbigwLCAwLjUpO1xuICAgIHRoaXMubWFrZVRleHQoJ2h1ZEVuZXJneVZhbCcsICczMCUnLCAxNSwgJyMwMGY1ZmYnLCB0cnVlLCAxNikuc2V0T3JpZ2luKDEsIDAuNSk7XG4gICAgdGhpcy5tYWtlVGV4dCgnYnRuTXV0ZScsICdTRlgnLCAxMiwgUEFMRVRURS50ZXh0UHJpbWFyeSwgdHJ1ZSwgMTYpLnNldE9yaWdpbigwLjUsIDAuNSk7XG4gICAgdGhpcy5tYWtlVGV4dCgnYnRuUGF1c2UnLCAnSUknLCAxNCwgUEFMRVRURS50ZXh0UHJpbWFyeSwgdHJ1ZSwgMTYpLnNldE9yaWdpbigwLjUsIDAuNSk7XG5cbiAgICAvLyBTY2FubmVyIFBhbmVsXG4gICAgdGhpcy5tYWtlVGV4dCgnc2Nhbm5lckhlYWRlcicsICdBTlRJR0VOIFNDQU5ORVInLCAxNCwgJyMwMGY1ZmYnLCB0cnVlLCAxNikuc2V0T3JpZ2luKDAuNSwgMC41KTtcbiAgICB0aGlzLm1ha2VUZXh0KCdhbnRpZ2VuTmFtZScsICdWLUNBUFNJRCcsIDEzLCBQQUxFVFRFLnRleHRNdXRlZCwgdHJ1ZSwgMTYpLnNldE9yaWdpbigwLjUsIDAuNSk7XG4gICAgdGhpcy5tYWtlVGV4dCgnYW50aWdlblNwZWMnLCAnQ1lBTiBERUxUQScsIDE1LCAnIzAwZjVmZicsIHRydWUsIDE2KS5zZXRPcmlnaW4oMC41LCAwLjUpO1xuICAgIHRoaXMubWFrZVRleHQoJ2JyZWFjaExhYmVsJywgJ0JSRUFDSCBUSU1FUicsIDExLCBQQUxFVFRFLnRleHRNdXRlZCwgdHJ1ZSwgMTYpLnNldE9yaWdpbigwLCAxKTtcbiAgICB0aGlzLm1ha2VUZXh0KCduZXh0TGFiZWwnLCAnTkVYVCBRVUVVRUQnLCAxMSwgUEFMRVRURS50ZXh0TXV0ZWQsIHRydWUsIDE2KS5zZXRPcmlnaW4oMCwgMC41KTtcbiAgICB0aGlzLm1ha2VUZXh0KCduZXh0U3BlYycsICctLS0nLCAxMywgUEFMRVRURS50ZXh0UHJpbWFyeSwgdHJ1ZSwgMTYpLnNldE9yaWdpbigwLCAwLjUpO1xuXG4gICAgLy8gTGFuZXMgQXJlYVxuICAgIHRoaXMubWFrZVRleHQoJ2xhbmVzSGVhZGVyJywgJ0xZTVBIIENPTlZFWU9SIFNPUlRFUiAgXHUyMDIyICBDTElDSyBNQVRDSElORyBDRUxMJywgMTMsIFBBTEVUVEUudGV4dE11dGVkLCB0cnVlLCAxNikuc2V0T3JpZ2luKDAsIDAuNSk7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBHQU1FX0NPTlNUQU5UUy5MQU5FX0NPVU5UOyBpKyspIHtcbiAgICAgIGNvbnN0IGR0ID0gdGhpcy5hZGRcbiAgICAgICAgLnRleHQoMCwgMCwgJ0RJVkVSVCcsIHtcbiAgICAgICAgICBmb250RmFtaWx5OiAnQ2hha3JhUGV0Y2gsIHNhbnMtc2VyaWYnLFxuICAgICAgICAgIGZvbnRTaXplOiAnMTJweCcsXG4gICAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICAgICAgY29sb3I6ICcjZmZiNGMyJyxcbiAgICAgICAgICBhbGlnbjogJ2NlbnRlcicsXG4gICAgICAgIH0pXG4gICAgICAgIC5zZXRPcmlnaW4oMC41LCAwLjUpXG4gICAgICAgIC5zZXREZXB0aCgxNik7XG4gICAgICB0aGlzLmxhbmVEaXZlcnRUZXh0cy5wdXNoKGR0KTtcbiAgICB9XG5cbiAgICAvLyBBY3RpdmF0aW9uIEdhdGUgUGFuZWxcbiAgICB0aGlzLm1ha2VUZXh0KCdnYXRlSGVhZGVyJywgJ0FDVElWQVRJT04gR0FURScsIDE0LCAnIzRjZmY4OCcsIHRydWUsIDE2KS5zZXRPcmlnaW4oMC41LCAwLjUpO1xuICAgIHRoaXMubWFrZVRleHQoJ2hlbHBlckxhYmVsJywgJ0hFTFBFUiBULUNFTEwnLCAxMSwgJyM3ZWI3Y2MnLCB0cnVlLCAxNikuc2V0T3JpZ2luKDAuNSwgMC41KTtcbiAgICB0aGlzLm1ha2VUZXh0KCdjaGFtYmVyU3RhdHVzJywgJ1NURVAgMTogTE9DSyBNQVRDSCcsIDEzLCBQQUxFVFRFLnRleHRNdXRlZCwgdHJ1ZSwgMTYpLnNldE9yaWdpbigwLjUsIDAuNSk7XG4gICAgdGhpcy5tYWtlVGV4dCgnYnRuQ29TdGltJywgJ0NPLVNUSU1VTEFURScsIDE1LCAnIzA0MTQxZCcsIHRydWUsIDE2KS5zZXRPcmlnaW4oMC41LCAwLjUpO1xuICAgIHRoaXMubWFrZVRleHQoJ2J0bkFib3J0JywgJ0FCT1JUIC8gRElWRVJUJywgMTMsICcjZmZkMGQ4JywgdHJ1ZSwgMTYpLnNldE9yaWdpbigwLjUsIDAuNSk7XG4gICAgdGhpcy5tYWtlVGV4dCgnYnRuWmFwJywgJ0FVVE8tWkFQIFs1MCVdJywgMTQsICcjZmZkMTQ3JywgdHJ1ZSwgMTYpLnNldE9yaWdpbigwLjUsIDAuNSk7XG5cbiAgICAvLyBXYXZlIGJhbm5lclxuICAgIHRoaXMubWFrZVRleHQoJ3dhdmVCYW5uZXInLCAnJywgMjgsICcjMDBmNWZmJywgdHJ1ZSwgMzUpLnNldE9yaWdpbigwLjUsIDAuNSkuc2V0VmlzaWJsZShmYWxzZSk7XG5cbiAgICAvLyBUaXRsZSAmIEVuZCBNb2RhbCBUZXh0cyAoZGVwdGggNDUpXG4gICAgdGhpcy5tYWtlVGV4dCgndGl0bGVNYWluJywgJ0xZTVBIIE5PREUgTUFUQ0hNQUtFUicsIDQ0LCAnIzAwZjVmZicsIHRydWUsIDQ1KS5zZXRPcmlnaW4oMC41LCAwLjUpO1xuICAgIHRoaXMubWFrZVRleHQoJ3RpdGxlU3ViJywgJ1QtQ0VMTCAmIEItQ0VMTCBBREFQVElWRSBJTU1VTkUgREVGRU5TRScsIDE2LCAnIzlhZThmZicsIGZhbHNlLCA0NSkuc2V0T3JpZ2luKDAuNSwgMC41KTtcbiAgICB0aGlzLm1ha2VUZXh0KFxuICAgICAgJ3RpdGxlU3RlcHMnLFxuICAgICAgJzEuIENMSUNLIE1BVENISU5HIENFTEwgICBcdTIxOTIgICAyLiBDTy1TVElNVUxBVEUgSEVMUEVSIFQtQ0VMTCAgIFx1MjE5MiAgIDMuIENMT05BTCBTVVJHRScsXG4gICAgICAxNCxcbiAgICAgICcjZTZmYmZmJyxcbiAgICAgIHRydWUsXG4gICAgICA0NVxuICAgICkuc2V0T3JpZ2luKDAuNSwgMC41KTtcbiAgICB0aGlzLm1ha2VUZXh0KFxuICAgICAgJ3RpdGxlSGludCcsXG4gICAgICAnQVZPSUQgQVVUT0lNTVVORSBNSVNNQVRDSEVTICBcdTIwMjIgIERJVkVSVCBDTE9HUyAgXHUyMDIyICBVU0UgQVVUTy1aQVAgQVQgNTAlIEVORVJHWScsXG4gICAgICAxMixcbiAgICAgICcjN2ViN2NjJyxcbiAgICAgIGZhbHNlLFxuICAgICAgNDVcbiAgICApLnNldE9yaWdpbigwLjUsIDAuNSk7XG4gICAgdGhpcy5tYWtlVGV4dCgndGl0bGVCZXN0JywgJycsIDE0LCBQQUxFVFRFLmdvbGRDc3MsIHRydWUsIDQ1KS5zZXRPcmlnaW4oMC41LCAwLjUpO1xuICAgIHRoaXMubWFrZVRleHQoJ3RpdGxlQ3RhJywgJ1NUQVJUIE9QRVJBVElPTlMnLCAyMCwgJyMwNDE0MWQnLCB0cnVlLCA0NSkuc2V0T3JpZ2luKDAuNSwgMC41KTtcblxuICAgIHRoaXMubWFrZVRleHQoJ21vZGFsVGl0bGUnLCAnJywgMzgsICcjNGNmZjg4JywgdHJ1ZSwgNDUpLnNldE9yaWdpbigwLjUsIDAuNSk7XG4gICAgdGhpcy5tYWtlVGV4dCgnbW9kYWxTdWInLCAnJywgMTYsICcjOWFlOGZmJywgZmFsc2UsIDQ1KS5zZXRPcmlnaW4oMC41LCAwLjUpO1xuICAgIHRoaXMubWFrZVRleHQoJ21vZGFsU3RhdHMnLCAnJywgMTYsICcjZTZmYmZmJywgdHJ1ZSwgNDUpLnNldE9yaWdpbigwLjUsIDAuNSk7XG4gICAgdGhpcy5tYWtlVGV4dCgnbW9kYWxDdGEnLCAnUExBWSBBR0FJTicsIDE5LCAnIzA0MTQxZCcsIHRydWUsIDQ1KS5zZXRPcmlnaW4oMC41LCAwLjUpO1xuXG4gICAgLy8gRmxvYXRpbmcgY2FsbG91dCB0ZXh0IHBvb2xcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDE2OyBpKyspIHtcbiAgICAgIGNvbnN0IGZ0ID0gdGhpcy5hZGRcbiAgICAgICAgLnRleHQoMCwgMCwgJycsIHtcbiAgICAgICAgICBmb250RmFtaWx5OiAnQ2hha3JhUGV0Y2gsIHNhbnMtc2VyaWYnLFxuICAgICAgICAgIGZvbnRTaXplOiAnMThweCcsXG4gICAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICAgICAgY29sb3I6ICcjZmZmZmZmJyxcbiAgICAgICAgICBhbGlnbjogJ2NlbnRlcicsXG4gICAgICAgIH0pXG4gICAgICAgIC5zZXRPcmlnaW4oMC41LCAwLjUpXG4gICAgICAgIC5zZXREZXB0aCgzMilcbiAgICAgICAgLnNldFNoYWRvdygwLCAyLCAncmdiYSgwLDAsMCwwLjkpJywgNSwgZmFsc2UsIHRydWUpXG4gICAgICAgIC5zZXRWaXNpYmxlKGZhbHNlKTtcbiAgICAgIHRoaXMuZmxvYXRpbmdUZXh0UG9vbC5wdXNoKGZ0KTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHBvc2l0aW9uVGV4dE9iamVjdHMoKTogdm9pZCB7XG4gICAgY29uc3QgTCA9IHRoaXMubGF5b3V0O1xuICAgIGNvbnN0IGlzVG91Y2ggPSB0eXBlb2Ygd2luZG93ICE9PSAndW5kZWZpbmVkJyAmJiB3aW5kb3cubWF0Y2hNZWRpYT8uKCcocG9pbnRlcjogY29hcnNlKScpLm1hdGNoZXM7XG4gICAgY29uc3QgYyA9IEwuY29tcGFjdDtcblxuICAgIC8vIFRvcCBIVUQgbGF5b3V0XG4gICAgY29uc3QgaHVkTWlkWSA9IEwuaHVkLnkgKyBMLmh1ZC5oIC8gMjtcbiAgICBjb25zdCBpbnRlZ3JpdHlYID0gTC5odWQueCArIDEyO1xuICAgIGNvbnN0IGludGVncml0eUJhclcgPSBjID8gMTA4IDogMTM2O1xuICAgIHRoaXMudGV4dHMuaHVkSW50ZWdyaXR5TGFiZWxcbiAgICAgIC5zZXRGb250U2l6ZShjID8gMTEgOiAxMylcbiAgICAgIC5zZXRQb3NpdGlvbihpbnRlZ3JpdHlYLCBodWRNaWRZIC0gKGMgPyA5IDogMTEpKTtcbiAgICB0aGlzLnRleHRzLmh1ZEludGVncml0eVZhbFxuICAgICAgLnNldEZvbnRTaXplKGMgPyAxMiA6IDE0KVxuICAgICAgLnNldFBvc2l0aW9uKGludGVncml0eVggKyBpbnRlZ3JpdHlCYXJXLCBodWRNaWRZIC0gKGMgPyA5IDogMTEpKTtcblxuICAgIGNvbnN0IGVuZXJneUJhclcgPSBjID8gODAgOiAxMjQ7XG4gICAgY29uc3QgZW5lcmd5UmlnaHRYID0gTC5idG5NdXRlLnggLSAoYyA/IDEwIDogMTYpO1xuICAgIGNvbnN0IGVuZXJneUxlZnRYID0gZW5lcmd5UmlnaHRYIC0gZW5lcmd5QmFyVztcbiAgICB0aGlzLnRleHRzLmh1ZEVuZXJneUxhYmVsXG4gICAgICAuc2V0Rm9udFNpemUoYyA/IDExIDogMTMpXG4gICAgICAuc2V0UG9zaXRpb24oZW5lcmd5TGVmdFgsIGh1ZE1pZFkgLSAoYyA/IDkgOiAxMSkpO1xuICAgIHRoaXMudGV4dHMuaHVkRW5lcmd5VmFsXG4gICAgICAuc2V0Rm9udFNpemUoYyA/IDEyIDogMTQpXG4gICAgICAuc2V0UG9zaXRpb24oZW5lcmd5UmlnaHRYLCBodWRNaWRZIC0gKGMgPyA5IDogMTEpKTtcblxuICAgIGNvbnN0IGNlbnRlckxlZnQgPSBpbnRlZ3JpdHlYICsgaW50ZWdyaXR5QmFyVyArIDEyO1xuICAgIGNvbnN0IGNlbnRlclJpZ2h0ID0gZW5lcmd5TGVmdFggLSAxMjtcbiAgICBjb25zdCBjZW50ZXJTcGFuID0gTWF0aC5tYXgoMTIwLCBjZW50ZXJSaWdodCAtIGNlbnRlckxlZnQpO1xuICAgIHRoaXMudGV4dHMuaHVkV2F2ZVxuICAgICAgLnNldEZvbnRTaXplKGMgPyAxMyA6IDE2KVxuICAgICAgLnNldFBvc2l0aW9uKGNlbnRlckxlZnQgKyBjZW50ZXJTcGFuICogMC4yMiwgaHVkTWlkWSk7XG4gICAgdGhpcy50ZXh0cy5odWRTY29yZVxuICAgICAgLnNldEZvbnRTaXplKGMgPyAxMyA6IDE2KVxuICAgICAgLnNldFBvc2l0aW9uKGNlbnRlckxlZnQgKyBjZW50ZXJTcGFuICogMC41NiwgaHVkTWlkWSk7XG4gICAgdGhpcy50ZXh0cy5odWRDb21ib1xuICAgICAgLnNldEZvbnRTaXplKGMgPyAxMiA6IDE0KVxuICAgICAgLnNldFBvc2l0aW9uKGNlbnRlckxlZnQgKyBjZW50ZXJTcGFuICogMC44NiwgaHVkTWlkWSk7XG5cbiAgICB0aGlzLnRleHRzLmJ0bk11dGUuc2V0UG9zaXRpb24oTC5idG5NdXRlLnggKyBMLmJ0bk11dGUudyAvIDIsIEwuYnRuTXV0ZS55ICsgTC5idG5NdXRlLmggLyAyKTtcbiAgICB0aGlzLnRleHRzLmJ0blBhdXNlLnNldFBvc2l0aW9uKEwuYnRuUGF1c2UueCArIEwuYnRuUGF1c2UudyAvIDIsIEwuYnRuUGF1c2UueSArIEwuYnRuUGF1c2UuaCAvIDIpO1xuXG4gICAgLy8gU2Nhbm5lciBQYW5lbFxuICAgIHRoaXMudGV4dHMuc2Nhbm5lckhlYWRlclxuICAgICAgLnNldEZvbnRTaXplKGMgPyAxMiA6IDE0KVxuICAgICAgLnNldFBvc2l0aW9uKEwuc2Nhbm5lci54ICsgTC5zY2FubmVyLncgLyAyLCBMLnNjYW5uZXIueSArIChjID8gMTMgOiAxOCkpO1xuICAgIHRoaXMudGV4dHMuYW50aWdlbk5hbWVcbiAgICAgIC5zZXRGb250U2l6ZShjID8gMTEgOiAxMilcbiAgICAgIC5zZXRQb3NpdGlvbihMLnNjYW5uZXJDZW50ZXJYLCBMLnNjYW5uZXJDZW50ZXJZICsgTC5zY2FubmVyUmFkaXVzICogMS4yICsgKGMgPyA4IDogMTIpKTtcbiAgICB0aGlzLnRleHRzLmFudGlnZW5TcGVjXG4gICAgICAuc2V0Rm9udFNpemUoYyA/IDEzIDogMTUpXG4gICAgICAuc2V0UG9zaXRpb24oTC5zY2FubmVyQ2VudGVyWCwgTC5zY2FubmVyQ2VudGVyWSArIEwuc2Nhbm5lclJhZGl1cyAqIDEuMiArIChjID8gMjIgOiAyOSkpO1xuICAgIHRoaXMudGV4dHMuYnJlYWNoTGFiZWxcbiAgICAgIC5zZXRGb250U2l6ZShjID8gMTAgOiAxMSlcbiAgICAgIC5zZXRQb3NpdGlvbihMLmJyZWFjaEJhci54LCBMLmJyZWFjaEJhci55IC0gMyk7XG4gICAgdGhpcy50ZXh0cy5uZXh0TGFiZWxcbiAgICAgIC5zZXRGb250U2l6ZShjID8gMTAgOiAxMSlcbiAgICAgIC5zZXRQb3NpdGlvbihMLm5leHRCb3gueCArIDEwLCBMLm5leHRCb3gueSArIChjID8gMTQgOiAxOCkpO1xuICAgIHRoaXMudGV4dHMubmV4dFNwZWNcbiAgICAgIC5zZXRGb250U2l6ZShjID8gMTEgOiAxMylcbiAgICAgIC5zZXRQb3NpdGlvbihMLm5leHRCb3gueCArIDEwLCBMLm5leHRCb3gueSArIChjID8gMzMgOiA0NCkpO1xuXG4gICAgLy8gTGFuZXMgaGVhZGVyICYgZGl2ZXJ0IGxhYmVsc1xuICAgIHRoaXMudGV4dHMubGFuZXNIZWFkZXJcbiAgICAgIC5zZXRGb250U2l6ZShjID8gMTEgOiAxMylcbiAgICAgIC5zZXRUZXh0KFxuICAgICAgICBpc1RvdWNoXG4gICAgICAgICAgPyAnQ09OVkVZT1IgU09SVEVSICBcdTIwMjIgIFRBUCBNQVRDSElORyBDRUxMJ1xuICAgICAgICAgIDogJ0NPTlZFWU9SIFNPUlRFUiAgXHUyMDIyICBDTElDSyBNQVRDSCAgfCAgUklHSFQtQ0xJQ0sgRElWRVJUJ1xuICAgICAgKVxuICAgICAgLnNldFBvc2l0aW9uKEwubGFuZXNBcmVhLnggKyA0LCBMLmxhbmVzQXJlYS55ICsgKGMgPyAxMSA6IDE1KSk7XG5cbiAgICBMLmxhbmVzLmZvckVhY2goKGxhbmUsIGlkeCkgPT4ge1xuICAgICAgdGhpcy5sYW5lRGl2ZXJ0VGV4dHNbaWR4XVxuICAgICAgICAuc2V0Rm9udFNpemUoYyA/IDEwIDogMTIpXG4gICAgICAgIC5zZXRQb3NpdGlvbihsYW5lLmRpdmVydEJ0bi54ICsgbGFuZS5kaXZlcnRCdG4udyAvIDIsIGxhbmUuZGl2ZXJ0QnRuLnkgKyBsYW5lLmRpdmVydEJ0bi5oIC8gMik7XG4gICAgfSk7XG5cbiAgICAvLyBBY3RpdmF0aW9uIEdhdGVcbiAgICB0aGlzLnRleHRzLmdhdGVIZWFkZXJcbiAgICAgIC5zZXRGb250U2l6ZShjID8gMTIgOiAxNClcbiAgICAgIC5zZXRQb3NpdGlvbihMLmdhdGUueCArIEwuZ2F0ZS53IC8gMiwgTC5nYXRlLnkgKyAoYyA/IDEzIDogMTgpKTtcbiAgICB0aGlzLnRleHRzLmhlbHBlckxhYmVsXG4gICAgICAuc2V0Rm9udFNpemUoYyA/IDkgOiAxMSlcbiAgICAgIC5zZXRQb3NpdGlvbihMLmNoYW1iZXJDZW50ZXJYLCBMLmdhdGUueSArIChjID8gMjggOiAzOCkpO1xuICAgIHRoaXMudGV4dHMuY2hhbWJlclN0YXR1c1xuICAgICAgLnNldEZvbnRTaXplKGMgPyAxMSA6IDEzKVxuICAgICAgLnNldFBvc2l0aW9uKEwuY2hhbWJlckNlbnRlclgsIEwuYnRuQ29TdGltLnkgLSAoYyA/IDExIDogMTUpKTtcblxuICAgIHRoaXMudGV4dHMuYnRuQ29TdGltXG4gICAgICAuc2V0Rm9udFNpemUoYyA/IDEzIDogMTUpXG4gICAgICAuc2V0UG9zaXRpb24oTC5idG5Db1N0aW0ueCArIEwuYnRuQ29TdGltLncgLyAyLCBMLmJ0bkNvU3RpbS55ICsgTC5idG5Db1N0aW0uaCAvIDIpO1xuICAgIHRoaXMudGV4dHMuYnRuQWJvcnRcbiAgICAgIC5zZXRGb250U2l6ZShjID8gMTEgOiAxMylcbiAgICAgIC5zZXRQb3NpdGlvbihMLmJ0bkFib3J0LnggKyBMLmJ0bkFib3J0LncgLyAyLCBMLmJ0bkFib3J0LnkgKyBMLmJ0bkFib3J0LmggLyAyKTtcbiAgICB0aGlzLnRleHRzLmJ0blphcFxuICAgICAgLnNldEZvbnRTaXplKGMgPyAxMiA6IDE0KVxuICAgICAgLnNldFBvc2l0aW9uKEwuYnRuWmFwLnggKyBMLmJ0blphcC53IC8gMiwgTC5idG5aYXAueSArIEwuYnRuWmFwLmggLyAyKTtcblxuICAgIHRoaXMudGV4dHMud2F2ZUJhbm5lci5zZXRQb3NpdGlvbihMLncgLyAyLCBMLmggKiAwLjQ4KTtcblxuICAgIC8vIFRpdGxlIE92ZXJsYXkgbGF5b3V0XG4gICAgY29uc3QgdGl0bGVTaXplID0gTWF0aC5tYXgoMjQsIE1hdGgubWluKDQ4LCBNYXRoLnJvdW5kKEwudyAqIDAuMDQyKSkpO1xuICAgIHRoaXMudGV4dHMudGl0bGVNYWluLnNldEZvbnRTaXplKHRpdGxlU2l6ZSkuc2V0UG9zaXRpb24oTC53IC8gMiwgTC5oICogMC4yNSk7XG4gICAgdGhpcy50ZXh0cy50aXRsZVN1Yi5zZXRGb250U2l6ZShjID8gMTMgOiAxNikuc2V0UG9zaXRpb24oTC53IC8gMiwgTC5oICogMC4zNCk7XG4gICAgdGhpcy50ZXh0cy50aXRsZVN0ZXBzXG4gICAgICAuc2V0Rm9udFNpemUoYyA/IDEyIDogMTQpXG4gICAgICAuc2V0V29yZFdyYXBXaWR0aChMLncgKiAwLjg0KVxuICAgICAgLnNldFBvc2l0aW9uKEwudyAvIDIsIEwuaCAqIDAuNTApO1xuICAgIHRoaXMudGV4dHMudGl0bGVIaW50XG4gICAgICAuc2V0Rm9udFNpemUoYyA/IDExIDogMTMpXG4gICAgICAuc2V0V29yZFdyYXBXaWR0aChMLncgKiAwLjgyKVxuICAgICAgLnNldFBvc2l0aW9uKEwudyAvIDIsIEwuaCAqIDAuNjApO1xuICAgIHRoaXMudGV4dHMudGl0bGVCZXN0LnNldEZvbnRTaXplKGMgPyAxMyA6IDE1KS5zZXRQb3NpdGlvbihMLncgLyAyLCBMLmggKiAwLjY4KTtcblxuICAgIGNvbnN0IGN0YVcgPSBNYXRoLm1pbigyODAsIEwudyAqIDAuNik7XG4gICAgY29uc3QgY3RhSCA9IGMgPyA0OCA6IDU2O1xuICAgIHRoaXMudGl0bGVDdGFSZWN0ID0ge1xuICAgICAgeDogTC53IC8gMiAtIGN0YVcgLyAyLFxuICAgICAgeTogTC5oICogMC43OCAtIGN0YUggLyAyLFxuICAgICAgdzogY3RhVyxcbiAgICAgIGg6IGN0YUgsXG4gICAgfTtcbiAgICB0aGlzLnRleHRzLnRpdGxlQ3RhXG4gICAgICAuc2V0Rm9udFNpemUoYyA/IDE3IDogMjApXG4gICAgICAuc2V0UG9zaXRpb24oTC53IC8gMiwgdGhpcy50aXRsZUN0YVJlY3QueSArIHRoaXMudGl0bGVDdGFSZWN0LmggLyAyKTtcblxuICAgIC8vIEVuZCBNb2RhbCBsYXlvdXRcbiAgICB0aGlzLnRleHRzLm1vZGFsVGl0bGUuc2V0Rm9udFNpemUoYyA/IDI4IDogNDApLnNldFBvc2l0aW9uKEwudyAvIDIsIEwuaCAqIDAuMjUpO1xuICAgIHRoaXMudGV4dHMubW9kYWxTdWIuc2V0Rm9udFNpemUoYyA/IDEzIDogMTYpLnNldFBvc2l0aW9uKEwudyAvIDIsIEwuaCAqIDAuMzUpO1xuICAgIHRoaXMudGV4dHMubW9kYWxTdGF0cy5zZXRGb250U2l6ZShjID8gMTQgOiAxNykuc2V0UG9zaXRpb24oTC53IC8gMiwgTC5oICogMC41Myk7XG4gICAgdGhpcy5tb2RhbEN0YVJlY3QgPSB7XG4gICAgICB4OiBMLncgLyAyIC0gY3RhVyAvIDIsXG4gICAgICB5OiBMLmggKiAwLjc2IC0gY3RhSCAvIDIsXG4gICAgICB3OiBjdGFXLFxuICAgICAgaDogY3RhSCxcbiAgICB9O1xuICAgIHRoaXMudGV4dHMubW9kYWxDdGFcbiAgICAgIC5zZXRGb250U2l6ZShjID8gMTcgOiAxOSlcbiAgICAgIC5zZXRQb3NpdGlvbihMLncgLyAyLCB0aGlzLm1vZGFsQ3RhUmVjdC55ICsgdGhpcy5tb2RhbEN0YVJlY3QuaCAvIDIpO1xuICB9XG5cbiAgcHJpdmF0ZSBoYW5kbGVSZXNpemUodzogbnVtYmVyLCBoOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBwcmV2TGF5b3V0ID0gdGhpcy5sYXlvdXQ7XG4gICAgdGhpcy5sYXlvdXQgPSBjb21wdXRlTGF5b3V0KHcsIGgpO1xuICAgIHRoaXMuZml0QmFja2dyb3VuZCgpO1xuICAgIHRoaXMucG9zaXRpb25UZXh0T2JqZWN0cygpO1xuXG4gICAgLy8gUmVtYXAgY29udmV5b3IgY2VsbCBwb3NpdGlvbnMgcHJvcG9ydGlvbmFsbHkgaW50byBuZXcgbGFuZSB3aWR0aHNcbiAgICBmb3IgKGNvbnN0IGNlbGwgb2YgdGhpcy5jZWxscykge1xuICAgICAgY29uc3Qgb2xkTGFuZSA9IHByZXZMYXlvdXQubGFuZXNbY2VsbC5sYW5lXTtcbiAgICAgIGNvbnN0IG5ld0xhbmUgPSB0aGlzLmxheW91dC5sYW5lc1tjZWxsLmxhbmVdO1xuICAgICAgaWYgKG9sZExhbmUgJiYgbmV3TGFuZSkge1xuICAgICAgICBjb25zdCBzcGFuID0gTWF0aC5tYXgoMSwgb2xkTGFuZS5nYXRlWCAtIG9sZExhbmUuc3Bhd25YKTtcbiAgICAgICAgY29uc3QgdCA9IFBoYXNlci5NYXRoLkNsYW1wKChjZWxsLnggLSBvbGRMYW5lLnNwYXduWCkgLyBzcGFuLCAwLCAxKTtcbiAgICAgICAgY2VsbC54ID0gbmV3TGFuZS5zcGF3blggKyB0ICogKG5ld0xhbmUuZ2F0ZVggLSBuZXdMYW5lLnNwYXduWCk7XG4gICAgICAgIGNlbGwueSA9IG5ld0xhbmUuY2VudGVyWTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHNldHVwSW5wdXRzKCk6IHZvaWQge1xuICAgIC8vIERpc2FibGUgYnJvd3NlciBjb250ZXh0IG1lbnUgc28gcmlnaHQtY2xpY2sgY2xlYW5seSBkaXZlcnRzIGNlbGxzXG4gICAgdGhpcy5pbnB1dC5tb3VzZT8uZGlzYWJsZUNvbnRleHRNZW51KCk7XG5cbiAgICB0aGlzLmlucHV0Lm9uKCdwb2ludGVybW92ZScsIChwb2ludGVyOiBQaGFzZXIuSW5wdXQuUG9pbnRlcikgPT4ge1xuICAgICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5wYXVzZWQpIHtcbiAgICAgICAgdGhpcy5ob3ZlcmVkQ2VsbElkID0gbnVsbDtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgY29uc3QgaGl0ID0gdGhpcy5maW5kQ2VsbEF0KHBvaW50ZXIueCwgcG9pbnRlci55KTtcbiAgICAgIHRoaXMuaG92ZXJlZENlbGxJZCA9IGhpdCA/IGhpdC5pZCA6IG51bGw7XG4gICAgICBpZiAoaGl0KSB7XG4gICAgICAgIHRoaXMuc2VsZWN0ZWRMYW5lID0gaGl0LmxhbmU7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICB0aGlzLmlucHV0Lm9uKCdwb2ludGVyZG93bicsIChwb2ludGVyOiBQaGFzZXIuSW5wdXQuUG9pbnRlcikgPT4ge1xuICAgICAgZ2FtZUF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG5cbiAgICAgIGNvbnN0IHB4ID0gcG9pbnRlci54O1xuICAgICAgY29uc3QgcHkgPSBwb2ludGVyLnk7XG5cbiAgICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3RpdGxlJykge1xuICAgICAgICAvLyBDbGlja2luZyBTdGFydCBDVEEgb3IgYW55d2hlcmUgb24gY2FudmFzIHN0YXJ0cyBvcGVyYXRpb25zIGNsZWFubHlcbiAgICAgICAgaWYgKHBvaW50SW5SZWN0KHB4LCBweSwgdGhpcy50aXRsZUN0YVJlY3QpIHx8IHB5ID4gdGhpcy5sYXlvdXQuaCAqIDAuMTUpIHtcbiAgICAgICAgICB0aGlzLnN0YXJ0TmV3UnVuKCk7XG4gICAgICAgIH1cbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuXG4gICAgICBpZiAodGhpcy5zY3JlZW4gPT09ICdnYW1lb3ZlcicgfHwgdGhpcy5zY3JlZW4gPT09ICd2aWN0b3J5Jykge1xuICAgICAgICBpZiAocG9pbnRJblJlY3QocHgsIHB5LCB0aGlzLm1vZGFsQ3RhUmVjdCkpIHtcbiAgICAgICAgICB0aGlzLnN0YXJ0TmV3UnVuKCk7XG4gICAgICAgIH1cbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuXG4gICAgICAvLyBNdXRlIC8gUGF1c2UgYnV0dG9uc1xuICAgICAgaWYgKHBvaW50SW5SZWN0KHB4LCBweSwgdGhpcy5sYXlvdXQuYnRuTXV0ZSkpIHtcbiAgICAgICAgZ2FtZUF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgICAgICAgZ2FtZUF1ZGlvLnBsYXkoJ2NsaWNrJywgeyB2b2x1bWU6IDAuNiB9KTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKHBvaW50SW5SZWN0KHB4LCBweSwgdGhpcy5sYXlvdXQuYnRuUGF1c2UpKSB7XG4gICAgICAgIHRoaXMucGF1c2VkID0gIXRoaXMucGF1c2VkO1xuICAgICAgICBnYW1lQXVkaW8ucGxheSgnY2xpY2snLCB7IHZvbHVtZTogMC42IH0pO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG5cbiAgICAgIGlmICh0aGlzLnBhdXNlZCkge1xuICAgICAgICB0aGlzLnBhdXNlZCA9IGZhbHNlO1xuICAgICAgICBnYW1lQXVkaW8ucGxheSgnY2xpY2snLCB7IHZvbHVtZTogMC42IH0pO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG5cbiAgICAgIC8vIEFjdGl2YXRpb24gR2F0ZSBidXR0b25zXG4gICAgICBpZiAocG9pbnRJblJlY3QocHgsIHB5LCB0aGlzLmxheW91dC5idG5Db1N0aW0pKSB7XG4gICAgICAgIHRoaXMuY29uZmlybUNvU3RpbXVsYXRpb24oKTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKHBvaW50SW5SZWN0KHB4LCBweSwgdGhpcy5sYXlvdXQuYnRuQWJvcnQpKSB7XG4gICAgICAgIHRoaXMuYWJvcnRPckRpdmVydCgpO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAocG9pbnRJblJlY3QocHgsIHB5LCB0aGlzLmxheW91dC5idG5aYXApKSB7XG4gICAgICAgIHRoaXMudHJpZ2dlckF1dG9Db3JyZWN0WmFwKCk7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cblxuICAgICAgLy8gUGVyLWxhbmUgRGl2ZXJ0IEdhdGUgYnV0dG9uc1xuICAgICAgZm9yIChjb25zdCBsYW5lIG9mIHRoaXMubGF5b3V0LmxhbmVzKSB7XG4gICAgICAgIGlmIChwb2ludEluUmVjdChweCwgcHksIGxhbmUuZGl2ZXJ0QnRuKSkge1xuICAgICAgICAgIHRoaXMuc2VsZWN0ZWRMYW5lID0gbGFuZS5pbmRleDtcbiAgICAgICAgICB0aGlzLmRpdmVydEZyb250Q2VsbEluTGFuZShsYW5lLmluZGV4KTtcbiAgICAgICAgICByZXR1cm47XG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgLy8gQ29udmV5b3IgY2VsbHNcbiAgICAgIGNvbnN0IGhpdENlbGwgPSB0aGlzLmZpbmRDZWxsQXQocHgsIHB5KTtcbiAgICAgIGlmIChoaXRDZWxsKSB7XG4gICAgICAgIHRoaXMuc2VsZWN0ZWRMYW5lID0gaGl0Q2VsbC5sYW5lO1xuICAgICAgICBpZiAocG9pbnRlci5yaWdodEJ1dHRvbkRvd24oKSkge1xuICAgICAgICAgIHRoaXMuZGl2ZXJ0Q2VsbChoaXRDZWxsKTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICB0aGlzLnNlbGVjdENlbGxGb3JDaGFtYmVyKGhpdENlbGwpO1xuICAgICAgICB9XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cblxuICAgICAgLy8gQ2xpY2tpbmcgZW1wdHkgbGFuZSBzZWxlY3RzIHRoYXQgbGFuZSBmb3Iga2V5Ym9hcmQvcXVpY2sgZGl2ZXJ0XG4gICAgICBmb3IgKGNvbnN0IGxhbmUgb2YgdGhpcy5sYXlvdXQubGFuZXMpIHtcbiAgICAgICAgaWYgKHBvaW50SW5SZWN0KHB4LCBweSwgbGFuZS50cmFjaykpIHtcbiAgICAgICAgICB0aGlzLnNlbGVjdGVkTGFuZSA9IGxhbmUuaW5kZXg7XG4gICAgICAgICAgcmV0dXJuO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICAvLyBLZXlib2FyZCBjb250cm9sc1xuICAgIHRoaXMuaW5wdXQua2V5Ym9hcmQ/Lm9uKCdrZXlkb3duJywgKGV2OiBLZXlib2FyZEV2ZW50KSA9PiB7XG4gICAgICBnYW1lQXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcblxuICAgICAgaWYgKHRoaXMuc2NyZWVuID09PSAndGl0bGUnKSB7XG4gICAgICAgIGlmIChldi5jb2RlID09PSAnRW50ZXInIHx8IGV2LmNvZGUgPT09ICdTcGFjZScpIHtcbiAgICAgICAgICB0aGlzLnN0YXJ0TmV3UnVuKCk7XG4gICAgICAgIH1cbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuXG4gICAgICBpZiAodGhpcy5zY3JlZW4gPT09ICdnYW1lb3ZlcicgfHwgdGhpcy5zY3JlZW4gPT09ICd2aWN0b3J5Jykge1xuICAgICAgICBpZiAoZXYuY29kZSA9PT0gJ0VudGVyJyB8fCBldi5jb2RlID09PSAnU3BhY2UnIHx8IGV2LmNvZGUgPT09ICdLZXlSJykge1xuICAgICAgICAgIHRoaXMuc3RhcnROZXdSdW4oKTtcbiAgICAgICAgfVxuICAgICAgICByZXR1cm47XG4gICAgICB9XG5cbiAgICAgIGlmIChldi5jb2RlID09PSAnS2V5UCcgfHwgZXYuY29kZSA9PT0gJ0VzY2FwZScpIHtcbiAgICAgICAgdGhpcy5wYXVzZWQgPSAhdGhpcy5wYXVzZWQ7XG4gICAgICAgIGdhbWVBdWRpby5wbGF5KCdjbGljaycsIHsgdm9sdW1lOiAwLjYgfSk7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmIChldi5jb2RlID09PSAnS2V5TScpIHtcbiAgICAgICAgZ2FtZUF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKHRoaXMucGF1c2VkKSByZXR1cm47XG5cbiAgICAgIGlmIChldi5jb2RlID09PSAnQXJyb3dVcCcgfHwgZXYuY29kZSA9PT0gJ0tleVcnKSB7XG4gICAgICAgIHRoaXMuc2VsZWN0ZWRMYW5lID0gKHRoaXMuc2VsZWN0ZWRMYW5lICsgR0FNRV9DT05TVEFOVFMuTEFORV9DT1VOVCAtIDEpICUgR0FNRV9DT05TVEFOVFMuTEFORV9DT1VOVDtcbiAgICAgICAgZ2FtZUF1ZGlvLnBsYXkoJ2NsaWNrJywgeyB2b2x1bWU6IDAuMzUsIHJhdGU6IDEuMiB9KTtcbiAgICAgIH0gZWxzZSBpZiAoZXYuY29kZSA9PT0gJ0Fycm93RG93bicgfHwgZXYuY29kZSA9PT0gJ0tleVMnKSB7XG4gICAgICAgIHRoaXMuc2VsZWN0ZWRMYW5lID0gKHRoaXMuc2VsZWN0ZWRMYW5lICsgMSkgJSBHQU1FX0NPTlNUQU5UUy5MQU5FX0NPVU5UO1xuICAgICAgICBnYW1lQXVkaW8ucGxheSgnY2xpY2snLCB7IHZvbHVtZTogMC4zNSwgcmF0ZTogMS4wNSB9KTtcbiAgICAgIH0gZWxzZSBpZiAoZXYuY29kZSA9PT0gJ0RpZ2l0MScpIHtcbiAgICAgICAgdGhpcy5zZWxlY3RlZExhbmUgPSAwO1xuICAgICAgICB0aGlzLnNlbGVjdEZyb250Q2VsbEluTGFuZSgwKTtcbiAgICAgIH0gZWxzZSBpZiAoZXYuY29kZSA9PT0gJ0RpZ2l0MicpIHtcbiAgICAgICAgdGhpcy5zZWxlY3RlZExhbmUgPSAxO1xuICAgICAgICB0aGlzLnNlbGVjdEZyb250Q2VsbEluTGFuZSgxKTtcbiAgICAgIH0gZWxzZSBpZiAoZXYuY29kZSA9PT0gJ0RpZ2l0MycpIHtcbiAgICAgICAgdGhpcy5zZWxlY3RlZExhbmUgPSAyO1xuICAgICAgICB0aGlzLnNlbGVjdEZyb250Q2VsbEluTGFuZSgyKTtcbiAgICAgIH0gZWxzZSBpZiAoZXYuY29kZSA9PT0gJ1NwYWNlJyB8fCBldi5jb2RlID09PSAnRW50ZXInKSB7XG4gICAgICAgIGlmICh0aGlzLmNoYW1iZXIpIHtcbiAgICAgICAgICB0aGlzLmNvbmZpcm1Db1N0aW11bGF0aW9uKCk7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgdGhpcy5zZWxlY3RGcm9udENlbGxJbkxhbmUodGhpcy5zZWxlY3RlZExhbmUpO1xuICAgICAgICB9XG4gICAgICB9IGVsc2UgaWYgKGV2LmNvZGUgPT09ICdLZXlYJyB8fCBldi5jb2RlID09PSAnQmFja3NwYWNlJyB8fCBldi5jb2RlID09PSAnS2V5UScpIHtcbiAgICAgICAgdGhpcy5hYm9ydE9yRGl2ZXJ0KCk7XG4gICAgICB9IGVsc2UgaWYgKGV2LmNvZGUgPT09ICdLZXlFJyB8fCBldi5jb2RlID09PSAnS2V5WicpIHtcbiAgICAgICAgdGhpcy50cmlnZ2VyQXV0b0NvcnJlY3RaYXAoKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgcG9sbEhhcmR3YXJlR2FtZXBhZChkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuZ2FtZXBhZENvb2xkb3duID4gMCkge1xuICAgICAgdGhpcy5nYW1lcGFkQ29vbGRvd24gPSBNYXRoLm1heCgwLCB0aGlzLmdhbWVwYWRDb29sZG93biAtIGR0KTtcbiAgICB9XG4gICAgY29uc3QgcGFkcyA9IG5hdmlnYXRvci5nZXRHYW1lcGFkcz8uKCk7XG4gICAgaWYgKCFwYWRzKSByZXR1cm47XG4gICAgY29uc3QgcGFkID0gQXJyYXkuZnJvbShwYWRzKS5maW5kKChwKSA9PiBwICYmIHAuY29ubmVjdGVkKTtcbiAgICBpZiAoIXBhZCB8fCB0aGlzLmdhbWVwYWRDb29sZG93biA+IDApIHJldHVybjtcblxuICAgIGNvbnN0IGJ0bkEgPSBwYWQuYnV0dG9uc1swXT8ucHJlc3NlZDtcbiAgICBjb25zdCBidG5CID0gcGFkLmJ1dHRvbnNbMV0/LnByZXNzZWQ7XG4gICAgY29uc3QgYnRuWCA9IHBhZC5idXR0b25zWzJdPy5wcmVzc2VkO1xuICAgIGNvbnN0IGJ0blkgPSBwYWQuYnV0dG9uc1szXT8ucHJlc3NlZDtcbiAgICBjb25zdCBidG5TdGFydCA9IHBhZC5idXR0b25zWzldPy5wcmVzc2VkO1xuICAgIGNvbnN0IGRwYWRVcCA9IHBhZC5idXR0b25zWzEyXT8ucHJlc3NlZCB8fCAocGFkLmF4ZXNbMV0gPz8gMCkgPCAtMC41NTtcbiAgICBjb25zdCBkcGFkRG93biA9IHBhZC5idXR0b25zWzEzXT8ucHJlc3NlZCB8fCAocGFkLmF4ZXNbMV0gPz8gMCkgPiAwLjU1O1xuXG4gICAgaWYgKHRoaXMuc2NyZWVuID09PSAndGl0bGUnIHx8IHRoaXMuc2NyZWVuID09PSAnZ2FtZW92ZXInIHx8IHRoaXMuc2NyZWVuID09PSAndmljdG9yeScpIHtcbiAgICAgIGlmIChidG5BIHx8IGJ0blN0YXJ0KSB7XG4gICAgICAgIGdhbWVBdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgICB0aGlzLnN0YXJ0TmV3UnVuKCk7XG4gICAgICAgIHRoaXMuZ2FtZXBhZENvb2xkb3duID0gMC4yODtcbiAgICAgIH1cbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBpZiAoZHBhZFVwKSB7XG4gICAgICB0aGlzLnNlbGVjdGVkTGFuZSA9ICh0aGlzLnNlbGVjdGVkTGFuZSArIEdBTUVfQ09OU1RBTlRTLkxBTkVfQ09VTlQgLSAxKSAlIEdBTUVfQ09OU1RBTlRTLkxBTkVfQ09VTlQ7XG4gICAgICB0aGlzLmdhbWVwYWRDb29sZG93biA9IDAuMTg7XG4gICAgfSBlbHNlIGlmIChkcGFkRG93bikge1xuICAgICAgdGhpcy5zZWxlY3RlZExhbmUgPSAodGhpcy5zZWxlY3RlZExhbmUgKyAxKSAlIEdBTUVfQ09OU1RBTlRTLkxBTkVfQ09VTlQ7XG4gICAgICB0aGlzLmdhbWVwYWRDb29sZG93biA9IDAuMTg7XG4gICAgfSBlbHNlIGlmIChidG5BKSB7XG4gICAgICBpZiAodGhpcy5jaGFtYmVyKSB0aGlzLmNvbmZpcm1Db1N0aW11bGF0aW9uKCk7XG4gICAgICBlbHNlIHRoaXMuc2VsZWN0RnJvbnRDZWxsSW5MYW5lKHRoaXMuc2VsZWN0ZWRMYW5lKTtcbiAgICAgIHRoaXMuZ2FtZXBhZENvb2xkb3duID0gMC4yMjtcbiAgICB9IGVsc2UgaWYgKGJ0bkIpIHtcbiAgICAgIHRoaXMuYWJvcnRPckRpdmVydCgpO1xuICAgICAgdGhpcy5nYW1lcGFkQ29vbGRvd24gPSAwLjIyO1xuICAgIH0gZWxzZSBpZiAoYnRuWCB8fCBidG5ZKSB7XG4gICAgICB0aGlzLnRyaWdnZXJBdXRvQ29ycmVjdFphcCgpO1xuICAgICAgdGhpcy5nYW1lcGFkQ29vbGRvd24gPSAwLjI4O1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgc2VlZFRpdGxlQmFja2dyb3VuZENlbGxzKCk6IHZvaWQge1xuICAgIHRoaXMuY2VsbHMgPSBbXTtcbiAgICBjb25zdCBjZmcgPSBXQVZFX0NPTkZJR1NbMF07XG4gICAgdGhpcy5hY3RpdmVCbHVlcHJpbnQgPSB0aGlzLmNyZWF0ZUJsdWVwcmludChjZmcpO1xuICAgIHRoaXMubmV4dEJsdWVwcmludCA9IHRoaXMuY3JlYXRlQmx1ZXByaW50KGNmZyk7XG4gICAgZm9yIChsZXQgbGFuZSA9IDA7IGxhbmUgPCBHQU1FX0NPTlNUQU5UUy5MQU5FX0NPVU5UOyBsYW5lKyspIHtcbiAgICAgIGNvbnN0IGwgPSB0aGlzLmxheW91dC5sYW5lc1tsYW5lXTtcbiAgICAgIGZvciAobGV0IGsgPSAwOyBrIDwgMjsgaysrKSB7XG4gICAgICAgIGNvbnN0IHggPSBsLnNwYXduWCArIChsLmdhdGVYIC0gbC5zcGF3blgpICogKDAuMiArIGsgKiAwLjQyICsgbGFuZSAqIDAuMDgpO1xuICAgICAgICB0aGlzLmNlbGxzLnB1c2goe1xuICAgICAgICAgIGlkOiB0aGlzLm5leHRFbnRpdHlJZCsrLFxuICAgICAgICAgIGxhbmUsXG4gICAgICAgICAgeDogTWF0aC5taW4obC5nYXRlWCAtIDEwLCB4KSxcbiAgICAgICAgICB5OiBsLmNlbnRlclksXG4gICAgICAgICAga2luZDogTWF0aC5yYW5kb20oKSA8IDAuNSA/ICdCLUNlbGwnIDogJ1QtQ2VsbCcsXG4gICAgICAgICAgcmVjZXB0b3I6IHRoaXMucmFuZG9tUmVjZXB0b3IoY2ZnKSxcbiAgICAgICAgICBjbG9nZ2VkOiBmYWxzZSxcbiAgICAgICAgICBwdWxzZVBoYXNlOiBNYXRoLnJhbmRvbSgpICogTWF0aC5QSSAqIDIsXG4gICAgICAgICAgc2NhbGU6IDEsXG4gICAgICAgIH0pO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBzdGFydE5ld1J1bigpOiB2b2lkIHtcbiAgICBnYW1lQXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICBnYW1lQXVkaW8ucGxheSgnYWN0aXZhdGUnLCB7IHZvbHVtZTogMC43IH0pO1xuXG4gICAgdGhpcy5zY3JlZW4gPSAncGxheWluZyc7XG4gICAgdGhpcy5wYXVzZWQgPSBmYWxzZTtcbiAgICB0aGlzLnNjb3JlID0gMDtcbiAgICB0aGlzLmludGVncml0eSA9IEdBTUVfQ09OU1RBTlRTLk1BWF9JTlRFR1JJVFk7XG4gICAgdGhpcy5lbmVyZ3kgPSAzNTtcbiAgICB0aGlzLndhdmVJbmRleCA9IDA7XG4gICAgdGhpcy53YXZlQ2xlYXJzID0gMDtcbiAgICB0aGlzLmNvbWJvID0gMDtcbiAgICB0aGlzLmNsb25lc0xhdW5jaGVkID0gMDtcbiAgICB0aGlzLm1hdGNoZXNBdHRlbXB0ZWQgPSAwO1xuICAgIHRoaXMubWF0Y2hlc0NvcnJlY3QgPSAwO1xuICAgIHRoaXMuY2VsbHMgPSBbXTtcbiAgICB0aGlzLmNoYW1iZXIgPSBudWxsO1xuICAgIHRoaXMuY2xvbmFsV2F2ZXMgPSBbXTtcbiAgICB0aGlzLnNwYXJrcyA9IFtdO1xuICAgIHRoaXMuY2FsbG91dHMgPSBbXTtcbiAgICB0aGlzLnphcEFyY3MgPSBbXTtcbiAgICB0aGlzLnNwYXduVGltZXIgPSAwLjM1O1xuICAgIHRoaXMuc2VsZWN0ZWRMYW5lID0gMTtcblxuICAgIGNvbnN0IGNmZyA9IHRoaXMuY3VycmVudFdhdmVDb25maWcoKTtcbiAgICB0aGlzLmFjdGl2ZUJsdWVwcmludCA9IHRoaXMuY3JlYXRlQmx1ZXByaW50KGNmZyk7XG4gICAgdGhpcy5uZXh0Qmx1ZXByaW50ID0gdGhpcy5jcmVhdGVCbHVlcHJpbnQoY2ZnKTtcblxuICAgIC8vIFNwYXduIDMgc3RhcnRlciBjZWxscyBpbW1lZGlhdGVseSBzbyBnYW1lcGxheSBmZWVscyByZXNwb25zaXZlIG9uIGZyYW1lIDFcbiAgICB0aGlzLnNwYXduQ2VsbCgwLCB0cnVlKTtcbiAgICB0aGlzLnNwYXduQ2VsbCgxLCBmYWxzZSk7XG4gICAgdGhpcy5zcGF3bkNlbGwoMiwgZmFsc2UpO1xuXG4gICAgdGhpcy5zaG93V2F2ZUJhbm5lcihgV0FWRSAxICBcdTIwMjIgICR7Y2ZnLnRpdGxlfWApO1xuICAgIHRoaXMuc3luY1dpbmRvd1N0YXRlKCk7XG4gIH1cblxuICBwcml2YXRlIGN1cnJlbnRXYXZlQ29uZmlnKCk6IFdhdmVDb25maWcge1xuICAgIHJldHVybiBXQVZFX0NPTkZJR1NbTWF0aC5taW4odGhpcy53YXZlSW5kZXgsIFdBVkVfQ09ORklHUy5sZW5ndGggLSAxKV07XG4gIH1cblxuICBwcml2YXRlIHJhbmRvbVJlY2VwdG9yKGNmZzogV2F2ZUNvbmZpZyk6IFJlY2VwdG9yU3BlYyB7XG4gICAgY29uc3Qgc2hhcGUgPSBjZmcuc2hhcGVzW01hdGguZmxvb3IoTWF0aC5yYW5kb20oKSAqIGNmZy5zaGFwZXMubGVuZ3RoKV07XG4gICAgY29uc3QgY29sb3IgPSBjZmcuY29sb3JzW01hdGguZmxvb3IoTWF0aC5yYW5kb20oKSAqIGNmZy5jb2xvcnMubGVuZ3RoKV07XG4gICAgcmV0dXJuIHsgc2hhcGUsIGNvbG9yIH07XG4gIH1cblxuICBwcml2YXRlIHJlY2VwdG9yc01hdGNoKGE6IFJlY2VwdG9yU3BlYywgYjogUmVjZXB0b3JTcGVjKTogYm9vbGVhbiB7XG4gICAgcmV0dXJuIGEuc2hhcGUgPT09IGIuc2hhcGUgJiYgYS5jb2xvciA9PT0gYi5jb2xvcjtcbiAgfVxuXG4gIHByaXZhdGUgY3JlYXRlQmx1ZXByaW50KGNmZzogV2F2ZUNvbmZpZyk6IEFudGlnZW5CbHVlcHJpbnQge1xuICAgIGNvbnN0IHJlY2VwdG9yID0gdGhpcy5yYW5kb21SZWNlcHRvcihjZmcpO1xuICAgIGNvbnN0IHByZWZpeCA9IFBBVEhPR0VOX1BSRUZJWEVTW01hdGguZmxvb3IoTWF0aC5yYW5kb20oKSAqIFBBVEhPR0VOX1BSRUZJWEVTLmxlbmd0aCldO1xuICAgIHJldHVybiB7XG4gICAgICBpZDogdGhpcy5uZXh0RW50aXR5SWQrKyxcbiAgICAgIHJlY2VwdG9yLFxuICAgICAgbmFtZTogYCR7cHJlZml4fS0kezEwICsgTWF0aC5mbG9vcihNYXRoLnJhbmRvbSgpICogODkpfWAsXG4gICAgICBicmVhY2hUaW1lOiBjZmcuYnJlYWNoU2Vjb25kcyxcbiAgICAgIG1heEJyZWFjaFRpbWU6IGNmZy5icmVhY2hTZWNvbmRzLFxuICAgIH07XG4gIH1cblxuICBwcml2YXRlIHNwYXduQ2VsbChmb3JjZWRMYW5lPzogbnVtYmVyLCBmb3JjZU1hdGNoID0gZmFsc2UpOiB2b2lkIHtcbiAgICBjb25zdCBjZmcgPSB0aGlzLmN1cnJlbnRXYXZlQ29uZmlnKCk7XG4gICAgLy8gUGljayBsZWFzdCBjcm93ZGVkIGxhbmUgaWYgbm90IGZvcmNlZFxuICAgIGxldCBsYW5lSWR4ID0gZm9yY2VkTGFuZSA/PyBNYXRoLmZsb29yKE1hdGgucmFuZG9tKCkgKiBHQU1FX0NPTlNUQU5UUy5MQU5FX0NPVU5UKTtcbiAgICBpZiAoZm9yY2VkTGFuZSA9PT0gdW5kZWZpbmVkKSB7XG4gICAgICBjb25zdCBjb3VudHMgPSBbMCwgMSwgMl0ubWFwKChpKSA9PiB0aGlzLmNlbGxzLmZpbHRlcigoYykgPT4gYy5sYW5lID09PSBpKS5sZW5ndGgpO1xuICAgICAgY29uc3QgbWluQ291bnQgPSBNYXRoLm1pbiguLi5jb3VudHMpO1xuICAgICAgY29uc3QgY2FuZGlkYXRlcyA9IFswLCAxLCAyXS5maWx0ZXIoKGkpID0+IGNvdW50c1tpXSA9PT0gbWluQ291bnQpO1xuICAgICAgbGFuZUlkeCA9IGNhbmRpZGF0ZXNbTWF0aC5mbG9vcihNYXRoLnJhbmRvbSgpICogY2FuZGlkYXRlcy5sZW5ndGgpXTtcbiAgICB9XG5cbiAgICBjb25zdCBsYW5lID0gdGhpcy5sYXlvdXQubGFuZXNbbGFuZUlkeF07XG4gICAgLy8gUHJldmVudCBvdmVybGFwcGluZyBzcGF3biBpZiBsYW5lIGlzIGNsb2dnZWQgYWxsIHRoZSB3YXkgYmFja1xuICAgIGNvbnN0IG5lYXJTcGF3biA9IHRoaXMuY2VsbHMuc29tZShcbiAgICAgIChjKSA9PiBjLmxhbmUgPT09IGxhbmVJZHggJiYgYy54IDwgbGFuZS5zcGF3blggKyBsYW5lLmNlbGxSYWRpdXMgKiAyLjNcbiAgICApO1xuICAgIGlmIChuZWFyU3Bhd24pIHJldHVybjtcblxuICAgIC8vIEVuc3VyZSBwbGF5ZXIgYWx3YXlzIGdldHMgbWF0Y2hpbmcgY2VsbHMgYXQgYSBmYWlyIGNhZGVuY2VcbiAgICBjb25zdCBoYXNNYXRjaE9uQmVsdCA9XG4gICAgICB0aGlzLmFjdGl2ZUJsdWVwcmludCAhPT0gbnVsbCAmJlxuICAgICAgdGhpcy5jZWxscy5zb21lKChjKSA9PiB0aGlzLnJlY2VwdG9yc01hdGNoKGMucmVjZXB0b3IsIHRoaXMuYWN0aXZlQmx1ZXByaW50IS5yZWNlcHRvcikpO1xuXG4gICAgbGV0IHJlY2VwdG9yOiBSZWNlcHRvclNwZWM7XG4gICAgaWYgKFxuICAgICAgdGhpcy5hY3RpdmVCbHVlcHJpbnQgJiZcbiAgICAgIChmb3JjZU1hdGNoIHx8ICghaGFzTWF0Y2hPbkJlbHQgJiYgTWF0aC5yYW5kb20oKSA8IDAuNzIpIHx8IE1hdGgucmFuZG9tKCkgPCBjZmcubWF0Y2hCaWFzKVxuICAgICkge1xuICAgICAgcmVjZXB0b3IgPSB7IC4uLnRoaXMuYWN0aXZlQmx1ZXByaW50LnJlY2VwdG9yIH07XG4gICAgfSBlbHNlIHtcbiAgICAgIHJlY2VwdG9yID0gdGhpcy5yYW5kb21SZWNlcHRvcihjZmcpO1xuICAgIH1cblxuICAgIGNvbnN0IGtpbmQ6IENlbGxLaW5kID0gTWF0aC5yYW5kb20oKSA8IDAuNTIgPyAnQi1DZWxsJyA6ICdULUNlbGwnO1xuICAgIHRoaXMuY2VsbHMucHVzaCh7XG4gICAgICBpZDogdGhpcy5uZXh0RW50aXR5SWQrKyxcbiAgICAgIGxhbmU6IGxhbmVJZHgsXG4gICAgICB4OiBsYW5lLnNwYXduWCxcbiAgICAgIHk6IGxhbmUuY2VudGVyWSxcbiAgICAgIGtpbmQsXG4gICAgICByZWNlcHRvcixcbiAgICAgIGNsb2dnZWQ6IGZhbHNlLFxuICAgICAgcHVsc2VQaGFzZTogTWF0aC5yYW5kb20oKSAqIE1hdGguUEkgKiAyLFxuICAgICAgc2NhbGU6IDAuNCxcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgZmluZENlbGxBdChweDogbnVtYmVyLCBweTogbnVtYmVyKTogQ29udmV5b3JDZWxsIHwgbnVsbCB7XG4gICAgZm9yIChsZXQgaSA9IHRoaXMuY2VsbHMubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IGNlbGwgPSB0aGlzLmNlbGxzW2ldO1xuICAgICAgY29uc3QgciA9IHRoaXMubGF5b3V0LmxhbmVzW2NlbGwubGFuZV0uY2VsbFJhZGl1cyAqIDEuMjU7XG4gICAgICBjb25zdCBkeCA9IHB4IC0gY2VsbC54O1xuICAgICAgY29uc3QgZHkgPSBweSAtIGNlbGwueTtcbiAgICAgIGlmIChkeCAqIGR4ICsgZHkgKiBkeSA8PSByICogcikge1xuICAgICAgICByZXR1cm4gY2VsbDtcbiAgICAgIH1cbiAgICB9XG4gICAgcmV0dXJuIG51bGw7XG4gIH1cblxuICBwcml2YXRlIHNlbGVjdEZyb250Q2VsbEluTGFuZShsYW5lSWR4OiBudW1iZXIpOiBib29sZWFuIHtcbiAgICBjb25zdCBpbkxhbmUgPSB0aGlzLmNlbGxzXG4gICAgICAuZmlsdGVyKChjKSA9PiBjLmxhbmUgPT09IGxhbmVJZHgpXG4gICAgICAuc29ydCgoYSwgYikgPT4gYi54IC0gYS54KTtcbiAgICBpZiAoaW5MYW5lLmxlbmd0aCA9PT0gMCkgcmV0dXJuIGZhbHNlO1xuICAgIHJldHVybiB0aGlzLnNlbGVjdENlbGxGb3JDaGFtYmVyKGluTGFuZVswXSk7XG4gIH1cblxuICBwcml2YXRlIHNlbGVjdENlbGxGb3JDaGFtYmVyKGNlbGw6IENvbnZleW9yQ2VsbCk6IGJvb2xlYW4ge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8ICF0aGlzLmFjdGl2ZUJsdWVwcmludCkgcmV0dXJuIGZhbHNlO1xuXG4gICAgLy8gUmVtb3ZlIGNlbGwgZnJvbSBjb252ZXlvclxuICAgIGNvbnN0IGlkeCA9IHRoaXMuY2VsbHMuZmluZEluZGV4KChjKSA9PiBjLmlkID09PSBjZWxsLmlkKTtcbiAgICBpZiAoaWR4ICE9PSAtMSkge1xuICAgICAgdGhpcy5jZWxscy5zcGxpY2UoaWR4LCAxKTtcbiAgICB9XG5cbiAgICBjb25zdCBpc01hdGNoID0gdGhpcy5yZWNlcHRvcnNNYXRjaChjZWxsLnJlY2VwdG9yLCB0aGlzLmFjdGl2ZUJsdWVwcmludC5yZWNlcHRvcik7XG4gICAgdGhpcy5jaGFtYmVyID0ge1xuICAgICAgY2VsbCxcbiAgICAgIGlzTWF0Y2gsXG4gICAgICBkb2NrUHJvZ3Jlc3M6IDAsXG4gICAgICBtaXNtYXRjaFdhcm5pbmdUaW1lcjogaXNNYXRjaCA/IDAgOiAxLjAsXG4gICAgfTtcblxuICAgIGNvbnN0IGNvbG9ySGV4ID0gUkVDRVBUT1JfQ09MT1JTW2NlbGwucmVjZXB0b3IuY29sb3JdLmhleDtcbiAgICB0aGlzLnNwYXduU3BhcmtzKGNlbGwueCwgY2VsbC55LCBjb2xvckhleCwgMTApO1xuICAgIHRoaXMuc3Bhd25TcGFya3ModGhpcy5sYXlvdXQuY2hhbWJlckNlbnRlclgsIHRoaXMubGF5b3V0LmNoYW1iZXJDZW50ZXJZLCBpc01hdGNoID8gMHg0Y2ZmODggOiAweGZmM2I1YywgMTIpO1xuXG4gICAgaWYgKGlzTWF0Y2gpIHtcbiAgICAgIGdhbWVBdWRpby5wbGF5KCdsb2NrJywgeyB2b2x1bWU6IDAuODUgfSk7XG4gICAgICB0aGlzLmFkZENhbGxvdXQoXG4gICAgICAgIHRoaXMubGF5b3V0LmNoYW1iZXJDZW50ZXJYLFxuICAgICAgICB0aGlzLmxheW91dC5jaGFtYmVyQ2VudGVyWSAtIHRoaXMubGF5b3V0LmNoYW1iZXJSYWRpdXMgLSAxMixcbiAgICAgICAgJ0xPQ0tFRCEgQ08tU1RJTVVMQVRFJyxcbiAgICAgICAgJyM0Y2ZmODgnLFxuICAgICAgICAxLjBcbiAgICAgICk7XG4gICAgICBuYXZpZ2F0b3IudmlicmF0ZT8uKDEyKTtcbiAgICB9IGVsc2Uge1xuICAgICAgZ2FtZUF1ZGlvLnBsYXkoJ2NsaWNrJywgeyB2b2x1bWU6IDAuNzUsIHJhdGU6IDAuNzUgfSk7XG4gICAgICB0aGlzLmFkZENhbGxvdXQoXG4gICAgICAgIHRoaXMubGF5b3V0LmNoYW1iZXJDZW50ZXJYLFxuICAgICAgICB0aGlzLmxheW91dC5jaGFtYmVyQ2VudGVyWSAtIHRoaXMubGF5b3V0LmNoYW1iZXJSYWRpdXMgLSAxMixcbiAgICAgICAgJ01JU01BVENIISBBQk9SVCcsXG4gICAgICAgICcjZmY2YjgxJyxcbiAgICAgICAgMS4wXG4gICAgICApO1xuICAgIH1cblxuICAgIHRoaXMuc3luY1dpbmRvd1N0YXRlKCk7XG4gICAgcmV0dXJuIHRydWU7XG4gIH1cblxuICBwdWJsaWMgY29uZmlybUNvU3RpbXVsYXRpb24oKTogYm9vbGVhbiB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5wYXVzZWQgfHwgIXRoaXMuY2hhbWJlciB8fCAhdGhpcy5hY3RpdmVCbHVlcHJpbnQpIHtcbiAgICAgIHJldHVybiBmYWxzZTtcbiAgICB9XG5cbiAgICBjb25zdCBzbG90ID0gdGhpcy5jaGFtYmVyO1xuICAgIHRoaXMuY2hhbWJlciA9IG51bGw7XG4gICAgdGhpcy5tYXRjaGVzQXR0ZW1wdGVkKys7XG5cbiAgICBpZiAoc2xvdC5pc01hdGNoKSB7XG4gICAgICAvLyBNYW5kYXRvcnkgU3RlcCAyIHZlcmlmaWVkIC0+IEV4cG9uZW50aWFsIENsb25hbCBFeHBhbnNpb24hXG4gICAgICB0aGlzLm1hdGNoZXNDb3JyZWN0Kys7XG4gICAgICB0aGlzLmNvbWJvKys7XG4gICAgICBjb25zdCB3YXZlTXVsdGlwbGllciA9IHRoaXMud2F2ZUluZGV4ICsgMTtcbiAgICAgIGNvbnN0IHBvaW50cyA9IE1hdGgucm91bmQoKDE1MCArIHRoaXMuY29tYm8gKiA0NSkgKiAoMSArICh3YXZlTXVsdGlwbGllciAtIDEpICogMC4yNSkpO1xuICAgICAgdGhpcy5zY29yZSArPSBwb2ludHM7XG4gICAgICB0aGlzLmVuZXJneSA9IE1hdGgubWluKEdBTUVfQ09OU1RBTlRTLk1BWF9FTkVSR1ksIHRoaXMuZW5lcmd5ICsgR0FNRV9DT05TVEFOVFMuTUFUQ0hfRU5FUkdZX0dBSU4pO1xuICAgICAgY29uc3QgY2xvbmVzID0gMTY7IC8vIDEgLT4gMiAtPiA0IC0+IDggLT4gMTYgZXhwb25lbnRpYWwgZXhwYW5zaW9uXG4gICAgICB0aGlzLmNsb25lc0xhdW5jaGVkICs9IGNsb25lcztcblxuICAgICAgLy8gU21hbGwgaW50ZWdyaXR5IHJlY292ZXJ5IG9uIDMrIGNvbWJvIHN0cmVha1xuICAgICAgaWYgKHRoaXMuY29tYm8gPj0gMyAmJiB0aGlzLmludGVncml0eSA8IEdBTUVfQ09OU1RBTlRTLk1BWF9JTlRFR1JJVFkpIHtcbiAgICAgICAgdGhpcy5pbnRlZ3JpdHkgPSBNYXRoLm1pbihHQU1FX0NPTlNUQU5UUy5NQVhfSU5URUdSSVRZLCB0aGlzLmludGVncml0eSArIDUpO1xuICAgICAgfVxuXG4gICAgICB0aGlzLmZsYXNoQ29sb3IgPSBSRUNFUFRPUl9DT0xPUlNbc2xvdC5jZWxsLnJlY2VwdG9yLmNvbG9yXS5oZXg7XG4gICAgICB0aGlzLmZsYXNoQWxwaGEgPSAwLjI4O1xuICAgICAgZ2FtZUF1ZGlvLnBsYXkoJ2FjdGl2YXRlJywgeyB2b2x1bWU6IDAuODUgfSk7XG4gICAgICBnYW1lQXVkaW8ucGxheSgnY2xvbmFsJywgeyB2b2x1bWU6IDAuNzUgfSk7XG4gICAgICBuYXZpZ2F0b3IudmlicmF0ZT8uKFsxNSwgMjUsIDIwXSk7XG5cbiAgICAgIHRoaXMuc3Bhd25TcGFya3MoXG4gICAgICAgIHRoaXMubGF5b3V0LmNoYW1iZXJDZW50ZXJYLFxuICAgICAgICB0aGlzLmxheW91dC5jaGFtYmVyQ2VudGVyWSxcbiAgICAgICAgUkVDRVBUT1JfQ09MT1JTW3Nsb3QuY2VsbC5yZWNlcHRvci5jb2xvcl0uaGV4LFxuICAgICAgICAyNFxuICAgICAgKTtcbiAgICAgIHRoaXMuYWRkQ2FsbG91dChcbiAgICAgICAgdGhpcy5sYXlvdXQuY2hhbWJlckNlbnRlclgsXG4gICAgICAgIHRoaXMubGF5b3V0LmNoYW1iZXJDZW50ZXJZIC0gMTAsXG4gICAgICAgIGAxNnggQ0xPTkFMIFNVUkdFISArJHtwb2ludHN9YCxcbiAgICAgICAgUkVDRVBUT1JfQ09MT1JTW3Nsb3QuY2VsbC5yZWNlcHRvci5jb2xvcl0uY3NzLFxuICAgICAgICAxLjE1XG4gICAgICApO1xuXG4gICAgICB0aGlzLmxhdW5jaENsb25hbEV4cGFuc2lvbldhdmUoc2xvdC5jZWxsLnJlY2VwdG9yKTtcbiAgICAgIHRoaXMuYWR2YW5jZVBhdGhvZ2VuQ2xlYXIoKTtcbiAgICAgIHRoaXMucGVyc2lzdFJlY29yZHMoKTtcbiAgICAgIHRoaXMuc3luY1dpbmRvd1N0YXRlKCk7XG4gICAgICByZXR1cm4gdHJ1ZTtcbiAgICB9IGVsc2Uge1xuICAgICAgLy8gQVVUT0lNTVVORSBGSVJJTkcgUEVOQUxUWSFcbiAgICAgIHRoaXMuY29tYm8gPSAwO1xuICAgICAgdGhpcy5hcHBseUludGVncml0eURhbWFnZShHQU1FX0NPTlNUQU5UUy5BVVRPSU1NVU5FX1BFTkFMVFksICdBVVRPSU1NVU5FIEZJUkUhIC0yMCUnKTtcbiAgICAgIHRoaXMuc3luY1dpbmRvd1N0YXRlKCk7XG4gICAgICByZXR1cm4gZmFsc2U7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBsYXVuY2hDbG9uYWxFeHBhbnNpb25XYXZlKHJlY2VwdG9yOiBSZWNlcHRvclNwZWMpOiB2b2lkIHtcbiAgICBjb25zdCBwYXJ0aWNsZXM6IENsb25hbFBhcnRpY2xlW10gPSBbXTtcbiAgICAvLyBHZW5lcmF0aW9uczogMSwgMiwgNCwgOCAtPiAxNSBzdXJnaW5nIGNsb25lcyArIDEgb3JpZ2luID0gMTZ4IHZpc3VhbCB3YXZlXG4gICAgY29uc3QgZ2VuZXJhdGlvbnMgPSBbMSwgMiwgNCwgOF07XG4gICAgbGV0IGRlbGF5QmFzZSA9IDA7XG4gICAgZm9yIChjb25zdCBnZW4gb2YgZ2VuZXJhdGlvbnMpIHtcbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgZ2VuOyBpKyspIHtcbiAgICAgICAgY29uc3Qgc3ByZWFkID0gZ2VuID09PSAxID8gMCA6ICgoaSAvIChnZW4gLSAxKSkgLSAwLjUpICogMTQwO1xuICAgICAgICBwYXJ0aWNsZXMucHVzaCh7XG4gICAgICAgICAgeDogdGhpcy5sYXlvdXQuY2hhbWJlckNlbnRlclgsXG4gICAgICAgICAgeTogdGhpcy5sYXlvdXQuY2hhbWJlckNlbnRlclksXG4gICAgICAgICAgdng6IDAsXG4gICAgICAgICAgdnk6IDAsXG4gICAgICAgICAgZGVsYXk6IGRlbGF5QmFzZSArIGkgKiAwLjAxNSxcbiAgICAgICAgICBnZW5lcmF0aW9uOiBnZW4sXG4gICAgICAgICAgcHJvZ3Jlc3M6IDAsXG4gICAgICAgICAgY3VydmVPZmZzZXQ6IHNwcmVhZCxcbiAgICAgICAgICBhbGl2ZTogdHJ1ZSxcbiAgICAgICAgfSk7XG4gICAgICB9XG4gICAgICBkZWxheUJhc2UgKz0gMC4wODU7XG4gICAgfVxuXG4gICAgdGhpcy5jbG9uYWxXYXZlcy5wdXNoKHtcbiAgICAgIGlkOiB0aGlzLm5leHRFbnRpdHlJZCsrLFxuICAgICAgY29sb3I6IHJlY2VwdG9yLmNvbG9yLFxuICAgICAgc2hhcGU6IHJlY2VwdG9yLnNoYXBlLFxuICAgICAgc3RhcnRYOiB0aGlzLmxheW91dC5jaGFtYmVyQ2VudGVyWCxcbiAgICAgIHN0YXJ0WTogdGhpcy5sYXlvdXQuY2hhbWJlckNlbnRlclksXG4gICAgICB0YXJnZXRYOiB0aGlzLmxheW91dC5zY2FubmVyQ2VudGVyWCxcbiAgICAgIHRhcmdldFk6IHRoaXMubGF5b3V0LnNjYW5uZXJDZW50ZXJZLFxuICAgICAgZWxhcHNlZDogMCxcbiAgICAgIGR1cmF0aW9uOiAwLjcyLFxuICAgICAgY2xvbmVzU3Bhd25lZDogMTYsXG4gICAgICBwYXJ0aWNsZXMsXG4gICAgICByZXNvbHZlZDogZmFsc2UsXG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIGFkdmFuY2VQYXRob2dlbkNsZWFyKCk6IHZvaWQge1xuICAgIGNvbnN0IGNmZyA9IHRoaXMuY3VycmVudFdhdmVDb25maWcoKTtcbiAgICB0aGlzLndhdmVDbGVhcnMrKztcblxuICAgIGlmICh0aGlzLndhdmVDbGVhcnMgPj0gY2ZnLnRhcmdldENsZWFycykge1xuICAgICAgaWYgKHRoaXMud2F2ZUluZGV4ICsgMSA+PSBXQVZFX0NPTkZJR1MubGVuZ3RoKSB7XG4gICAgICAgIC8vIFZJQ1RPUlkhXG4gICAgICAgIHRoaXMuc2NyZWVuID0gJ3ZpY3RvcnknO1xuICAgICAgICB0aGlzLnNjb3JlICs9IHRoaXMuaW50ZWdyaXR5ICogMTA7XG4gICAgICAgIGdhbWVBdWRpby5wbGF5KCd3YXZlJywgeyB2b2x1bWU6IDAuOSB9KTtcbiAgICAgICAgdGhpcy5wZXJzaXN0UmVjb3JkcygpO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICAvLyBOZXh0IHdhdmVcbiAgICAgIHRoaXMud2F2ZUluZGV4Kys7XG4gICAgICB0aGlzLndhdmVDbGVhcnMgPSAwO1xuICAgICAgY29uc3QgbmV4dENmZyA9IHRoaXMuY3VycmVudFdhdmVDb25maWcoKTtcbiAgICAgIHRoaXMuYWN0aXZlQmx1ZXByaW50ID0gdGhpcy5jcmVhdGVCbHVlcHJpbnQobmV4dENmZyk7XG4gICAgICB0aGlzLm5leHRCbHVlcHJpbnQgPSB0aGlzLmNyZWF0ZUJsdWVwcmludChuZXh0Q2ZnKTtcbiAgICAgIHRoaXMuZW5lcmd5ID0gTWF0aC5taW4oR0FNRV9DT05TVEFOVFMuTUFYX0VORVJHWSwgdGhpcy5lbmVyZ3kgKyAyMCk7XG4gICAgICBnYW1lQXVkaW8ucGxheSgnd2F2ZScsIHsgdm9sdW1lOiAwLjg1IH0pO1xuICAgICAgdGhpcy5zaG93V2F2ZUJhbm5lcihgV0FWRSAke25leHRDZmcud2F2ZX0gIFx1MjAyMiAgJHtuZXh0Q2ZnLnRpdGxlfWApO1xuICAgICAgLy8gRW5zdXJlIGEgZnJlc2ggbWF0Y2hpbmcgY2VsbCBlbnRlcnMgcXVpY2tseVxuICAgICAgdGhpcy5zcGF3bkNlbGwodW5kZWZpbmVkLCB0cnVlKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5hY3RpdmVCbHVlcHJpbnQgPSB0aGlzLm5leHRCbHVlcHJpbnQgPz8gdGhpcy5jcmVhdGVCbHVlcHJpbnQoY2ZnKTtcbiAgICAgIHRoaXMubmV4dEJsdWVwcmludCA9IHRoaXMuY3JlYXRlQmx1ZXByaW50KGNmZyk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBhYm9ydE9yRGl2ZXJ0KCk6IHZvaWQge1xuICAgIGlmICh0aGlzLmNoYW1iZXIpIHtcbiAgICAgIHRoaXMuc3Bhd25TcGFya3ModGhpcy5sYXlvdXQuY2hhbWJlckNlbnRlclgsIHRoaXMubGF5b3V0LmNoYW1iZXJDZW50ZXJZLCAweDdlYjdjYywgMTApO1xuICAgICAgdGhpcy5jaGFtYmVyID0gbnVsbDtcbiAgICAgIGdhbWVBdWRpby5wbGF5KCdkaXZlcnQnLCB7IHZvbHVtZTogMC43IH0pO1xuICAgICAgdGhpcy5hZGRDYWxsb3V0KFxuICAgICAgICB0aGlzLmxheW91dC5jaGFtYmVyQ2VudGVyWCxcbiAgICAgICAgdGhpcy5sYXlvdXQuY2hhbWJlckNlbnRlclksXG4gICAgICAgICdFSkVDVEVEIFNBRkVMWScsXG4gICAgICAgICcjOWFlOGZmJyxcbiAgICAgICAgMC45NVxuICAgICAgKTtcbiAgICAgIHRoaXMuc3luY1dpbmRvd1N0YXRlKCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHRoaXMuZGl2ZXJ0RnJvbnRDZWxsSW5MYW5lKHRoaXMuc2VsZWN0ZWRMYW5lKTtcbiAgfVxuXG4gIHByaXZhdGUgZGl2ZXJ0RnJvbnRDZWxsSW5MYW5lKGxhbmVJZHg6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGluTGFuZSA9IHRoaXMuY2VsbHNcbiAgICAgIC5maWx0ZXIoKGMpID0+IGMubGFuZSA9PT0gbGFuZUlkeClcbiAgICAgIC5zb3J0KChhLCBiKSA9PiBiLnggLSBhLngpO1xuICAgIGlmIChpbkxhbmUubGVuZ3RoID09PSAwKSByZXR1cm47XG4gICAgdGhpcy5kaXZlcnRDZWxsKGluTGFuZVswXSk7XG4gIH1cblxuICBwcml2YXRlIGRpdmVydENlbGwoY2VsbDogQ29udmV5b3JDZWxsKTogdm9pZCB7XG4gICAgY29uc3QgaWR4ID0gdGhpcy5jZWxscy5maW5kSW5kZXgoKGMpID0+IGMuaWQgPT09IGNlbGwuaWQpO1xuICAgIGlmIChpZHggPT09IC0xKSByZXR1cm47XG4gICAgdGhpcy5jZWxscy5zcGxpY2UoaWR4LCAxKTtcblxuICAgIGNvbnN0IGlzTWF0Y2ggPVxuICAgICAgdGhpcy5hY3RpdmVCbHVlcHJpbnQgIT09IG51bGwgJiZcbiAgICAgIHRoaXMucmVjZXB0b3JzTWF0Y2goY2VsbC5yZWNlcHRvciwgdGhpcy5hY3RpdmVCbHVlcHJpbnQucmVjZXB0b3IpO1xuXG4gICAgaWYgKCFpc01hdGNoKSB7XG4gICAgICB0aGlzLmVuZXJneSA9IE1hdGgubWluKEdBTUVfQ09OU1RBTlRTLk1BWF9FTkVSR1ksIHRoaXMuZW5lcmd5ICsgR0FNRV9DT05TVEFOVFMuRElWRVJUX0VORVJHWV9HQUlOKTtcbiAgICAgIHRoaXMuc2NvcmUgKz0gMTU7XG4gICAgICB0aGlzLmFkZENhbGxvdXQoY2VsbC54LCBjZWxsLnkgLSAxMiwgJys2JSBFTkVSR1knLCAnIzAwZjVmZicsIDAuODUpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmFkZENhbGxvdXQoY2VsbC54LCBjZWxsLnkgLSAxMiwgJ0RJVkVSVEVEJywgJyNmZmQxNDcnLCAwLjg1KTtcbiAgICB9XG5cbiAgICB0aGlzLnNwYXduU3BhcmtzKGNlbGwueCwgY2VsbC55LCAweGZmOWQwMCwgMTApO1xuICAgIGdhbWVBdWRpby5wbGF5KCdkaXZlcnQnLCB7IHZvbHVtZTogMC43IH0pO1xuICAgIHRoaXMuc3luY1dpbmRvd1N0YXRlKCk7XG4gIH1cblxuICBwdWJsaWMgdHJpZ2dlckF1dG9Db3JyZWN0WmFwKCk6IGJvb2xlYW4ge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMucGF1c2VkKSByZXR1cm4gZmFsc2U7XG4gICAgaWYgKHRoaXMuZW5lcmd5IDwgR0FNRV9DT05TVEFOVFMuWkFQX0NPU1QgfHwgIXRoaXMuYWN0aXZlQmx1ZXByaW50KSB7XG4gICAgICBnYW1lQXVkaW8ucGxheSgnY2xpY2snLCB7IHZvbHVtZTogMC40NSwgcmF0ZTogMC42NSB9KTtcbiAgICAgIHJldHVybiBmYWxzZTtcbiAgICB9XG5cbiAgICB0aGlzLmVuZXJneSAtPSBHQU1FX0NPTlNUQU5UUy5aQVBfQ09TVDtcbiAgICBnYW1lQXVkaW8ucGxheSgnemFwJywgeyB2b2x1bWU6IDAuOSB9KTtcbiAgICB0aGlzLmZsYXNoQ29sb3IgPSAweGZmZDE0NztcbiAgICB0aGlzLmZsYXNoQWxwaGEgPSAwLjI0O1xuICAgIHRoaXMuc2hha2VUaW1lciA9IDAuMjI7XG4gICAgbmF2aWdhdG9yLnZpYnJhdGU/LihbMjAsIDIwLCAzMF0pO1xuXG4gICAgLy8gRmluZCBhIG1hdGNoaW5nIGNlbGwgb24gYW55IGxhbmUgKG9yIHN5bnRoZXNpemUgb25lIGNsZWFubHkgaWYgbm9uZSBjdXJyZW50bHkgb24gYmVsdClcbiAgICBsZXQgbWF0Y2hlZENlbGw6IENvbnZleW9yQ2VsbCB8IG51bGwgPSBudWxsO1xuICAgIGNvbnN0IHJlbW92ZWRDZWxsczogQ29udmV5b3JDZWxsW10gPSBbXTtcblxuICAgIGZvciAoY29uc3QgY2VsbCBvZiB0aGlzLmNlbGxzKSB7XG4gICAgICBpZiAoIW1hdGNoZWRDZWxsICYmIHRoaXMucmVjZXB0b3JzTWF0Y2goY2VsbC5yZWNlcHRvciwgdGhpcy5hY3RpdmVCbHVlcHJpbnQucmVjZXB0b3IpKSB7XG4gICAgICAgIG1hdGNoZWRDZWxsID0gY2VsbDtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHJlbW92ZWRDZWxscy5wdXNoKGNlbGwpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIENyZWF0ZSBlbGVjdHJpYyB6YXAgYXJjcyBmcm9tIGdhdGUgYWNyb3NzIGFsbCBjbGVhcmVkIGNlbGxzXG4gICAgZm9yIChjb25zdCBsYW5lIG9mIHRoaXMubGF5b3V0LmxhbmVzKSB7XG4gICAgICBjb25zdCBwdHM6IEFycmF5PHsgeDogbnVtYmVyOyB5OiBudW1iZXIgfT4gPSBbXTtcbiAgICAgIGNvbnN0IHN0ZXBzID0gNztcbiAgICAgIGZvciAobGV0IHMgPSAwOyBzIDw9IHN0ZXBzOyBzKyspIHtcbiAgICAgICAgY29uc3QgdCA9IHMgLyBzdGVwcztcbiAgICAgICAgcHRzLnB1c2goe1xuICAgICAgICAgIHg6IGxhbmUudHJhY2sueCArIGxhbmUudHJhY2sudyAqIHQsXG4gICAgICAgICAgeTogbGFuZS5jZW50ZXJZICsgKHMgPT09IDAgfHwgcyA9PT0gc3RlcHMgPyAwIDogKE1hdGgucmFuZG9tKCkgLSAwLjUpICogMjQpLFxuICAgICAgICB9KTtcbiAgICAgIH1cbiAgICAgIHRoaXMuemFwQXJjcy5wdXNoKHsgcG9pbnRzOiBwdHMsIGxpZmU6IDAuMzQsIG1heExpZmU6IDAuMzQsIGNvbG9yOiAweDAwZjVmZiB9KTtcbiAgICB9XG5cbiAgICBmb3IgKGNvbnN0IHJjIG9mIHJlbW92ZWRDZWxscykge1xuICAgICAgdGhpcy5zcGF3blNwYXJrcyhyYy54LCByYy55LCAweGZmZDE0NywgNyk7XG4gICAgfVxuXG4gICAgLy8gQ2xlYXIgYWxsIG5vbi1tYXRjaGluZyBjbG9nZ2Vyc1xuICAgIHRoaXMuY2VsbHMgPSBbXTtcblxuICAgIGlmICghbWF0Y2hlZENlbGwpIHtcbiAgICAgIG1hdGNoZWRDZWxsID0ge1xuICAgICAgICBpZDogdGhpcy5uZXh0RW50aXR5SWQrKyxcbiAgICAgICAgbGFuZTogMSxcbiAgICAgICAgeDogdGhpcy5sYXlvdXQubGFuZXNbMV0uZ2F0ZVgsXG4gICAgICAgIHk6IHRoaXMubGF5b3V0LmxhbmVzWzFdLmNlbnRlclksXG4gICAgICAgIGtpbmQ6ICdCLUNlbGwnLFxuICAgICAgICByZWNlcHRvcjogeyAuLi50aGlzLmFjdGl2ZUJsdWVwcmludC5yZWNlcHRvciB9LFxuICAgICAgICBjbG9nZ2VkOiBmYWxzZSxcbiAgICAgICAgcHVsc2VQaGFzZTogMCxcbiAgICAgICAgc2NhbGU6IDEsXG4gICAgICB9O1xuICAgIH1cblxuICAgIC8vIFB1bGwgbWF0Y2hlZCBjZWxsIHN0cmFpZ2h0IGludG8gU3RlcCAxIExvY2stSW4hXG4gICAgdGhpcy5jaGFtYmVyID0ge1xuICAgICAgY2VsbDogbWF0Y2hlZENlbGwsXG4gICAgICBpc01hdGNoOiB0cnVlLFxuICAgICAgZG9ja1Byb2dyZXNzOiAwLjQsXG4gICAgICBtaXNtYXRjaFdhcm5pbmdUaW1lcjogMCxcbiAgICB9O1xuXG4gICAgdGhpcy5hZGRDYWxsb3V0KFxuICAgICAgdGhpcy5sYXlvdXQubGFuZXNBcmVhLnggKyB0aGlzLmxheW91dC5sYW5lc0FyZWEudyAvIDIsXG4gICAgICB0aGlzLmxheW91dC5sYW5lc0FyZWEueSArIHRoaXMubGF5b3V0LmxhbmVzQXJlYS5oIC8gMixcbiAgICAgICdBVVRPLVpBUCBDTEVBUiEgTE9DS0VEIElOJyxcbiAgICAgICcjZmZkMTQ3JyxcbiAgICAgIDEuMlxuICAgICk7XG5cbiAgICB0aGlzLnN5bmNXaW5kb3dTdGF0ZSgpO1xuICAgIHJldHVybiB0cnVlO1xuICB9XG5cbiAgcHJpdmF0ZSBhcHBseUludGVncml0eURhbWFnZShhbW91bnQ6IG51bWJlciwgcmVhc29uOiBzdHJpbmcpOiB2b2lkIHtcbiAgICB0aGlzLmludGVncml0eSA9IE1hdGgubWF4KDAsIHRoaXMuaW50ZWdyaXR5IC0gYW1vdW50KTtcbiAgICB0aGlzLmZsYXNoQ29sb3IgPSBQQUxFVFRFLmRhbmdlcjtcbiAgICB0aGlzLmZsYXNoQWxwaGEgPSAwLjM2O1xuICAgIHRoaXMuc2hha2VUaW1lciA9IDAuMzQ7XG4gICAgZ2FtZUF1ZGlvLnBsYXkoJ2Vycm9yJywgeyB2b2x1bWU6IDAuODUgfSk7XG4gICAgbmF2aWdhdG9yLnZpYnJhdGU/LihbMzUsIDMwLCA1MF0pO1xuXG4gICAgdGhpcy5hZGRDYWxsb3V0KHRoaXMubGF5b3V0LncgKiAwLjUsIHRoaXMubGF5b3V0LmggKiAwLjM4LCByZWFzb24sICcjZmYzYjVjJywgMS4yKTtcblxuICAgIGlmICh0aGlzLmludGVncml0eSA8PSAwKSB7XG4gICAgICB0aGlzLnNjcmVlbiA9ICdnYW1lb3Zlcic7XG4gICAgICB0aGlzLnBlcnNpc3RSZWNvcmRzKCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBzaG93V2F2ZUJhbm5lcih0ZXh0OiBzdHJpbmcpOiB2b2lkIHtcbiAgICB0aGlzLndhdmVCYW5uZXJUZXh0ID0gdGV4dDtcbiAgICB0aGlzLndhdmVCYW5uZXJUaW1lciA9IDIuMDtcbiAgfVxuXG4gIHByaXZhdGUgc3Bhd25TcGFya3MoeDogbnVtYmVyLCB5OiBudW1iZXIsIGNvbG9yOiBudW1iZXIsIGNvdW50OiBudW1iZXIpOiB2b2lkIHtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IGNvdW50OyBpKyspIHtcbiAgICAgIGNvbnN0IGEgPSBNYXRoLnJhbmRvbSgpICogTWF0aC5QSSAqIDI7XG4gICAgICBjb25zdCBzcGQgPSA2MCArIE1hdGgucmFuZG9tKCkgKiAxOTA7XG4gICAgICBjb25zdCBsaWZlID0gMC4yNSArIE1hdGgucmFuZG9tKCkgKiAwLjM1O1xuICAgICAgdGhpcy5zcGFya3MucHVzaCh7XG4gICAgICAgIHgsXG4gICAgICAgIHksXG4gICAgICAgIHZ4OiBNYXRoLmNvcyhhKSAqIHNwZCxcbiAgICAgICAgdnk6IE1hdGguc2luKGEpICogc3BkLFxuICAgICAgICBsaWZlLFxuICAgICAgICBtYXhMaWZlOiBsaWZlLFxuICAgICAgICBjb2xvcixcbiAgICAgICAgc2l6ZTogMiArIE1hdGgucmFuZG9tKCkgKiAzLjUsXG4gICAgICB9KTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGFkZENhbGxvdXQoeDogbnVtYmVyLCB5OiBudW1iZXIsIHRleHQ6IHN0cmluZywgY29sb3I6IHN0cmluZywgc2NhbGUgPSAxKTogdm9pZCB7XG4gICAgY29uc3QgbWFyZ2luID0gdGhpcy5sYXlvdXQuY29tcGFjdCA/IDExNSA6IDE0MDtcbiAgICBjb25zdCBjbGFtcGVkWCA9IFBoYXNlci5NYXRoLkNsYW1wKHgsIG1hcmdpbiwgTWF0aC5tYXgobWFyZ2luLCB0aGlzLmxheW91dC53IC0gbWFyZ2luKSk7XG4gICAgY29uc3QgYWRqU2NhbGUgPSB0aGlzLmxheW91dC5jb21wYWN0ID8gc2NhbGUgKiAwLjgyIDogc2NhbGU7XG4gICAgdGhpcy5jYWxsb3V0cy5wdXNoKHtcbiAgICAgIHg6IGNsYW1wZWRYLFxuICAgICAgeSxcbiAgICAgIHZ5OiAtNDIsXG4gICAgICB0ZXh0LFxuICAgICAgY29sb3IsXG4gICAgICBsaWZlOiAxLjA1LFxuICAgICAgbWF4TGlmZTogMS4wNSxcbiAgICAgIHNjYWxlOiBhZGpTY2FsZSxcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyBzdGVwU2ltdWxhdGlvbihkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5lbGFwc2VkU2VjICs9IGR0O1xuICAgIHRoaXMucG9sbEhhcmR3YXJlR2FtZXBhZChkdCk7XG5cbiAgICAvLyBBbWJpZW50IHBsYXNtYSBtb3Rpb25cbiAgICBmb3IgKGNvbnN0IGQgb2YgdGhpcy5hbWJpZW50RG90cykge1xuICAgICAgZC54ICs9IGQuc3BlZWQgKiBkdDtcbiAgICAgIGlmIChkLnggPiAxLjA0KSBkLnggPSAtMC4wNDtcbiAgICB9XG5cbiAgICBpZiAodGhpcy5mbGFzaEFscGhhID4gMCkge1xuICAgICAgdGhpcy5mbGFzaEFscGhhID0gTWF0aC5tYXgoMCwgdGhpcy5mbGFzaEFscGhhIC0gZHQgKiAxLjQpO1xuICAgIH1cbiAgICBpZiAodGhpcy5zaGFrZVRpbWVyID4gMCkge1xuICAgICAgdGhpcy5zaGFrZVRpbWVyID0gTWF0aC5tYXgoMCwgdGhpcy5zaGFrZVRpbWVyIC0gZHQpO1xuICAgIH1cbiAgICBpZiAodGhpcy53YXZlQmFubmVyVGltZXIgPiAwKSB7XG4gICAgICB0aGlzLndhdmVCYW5uZXJUaW1lciA9IE1hdGgubWF4KDAsIHRoaXMud2F2ZUJhbm5lclRpbWVyIC0gZHQpO1xuICAgIH1cblxuICAgIC8vIFVwZGF0ZSBwYXJ0aWNsZXMgJiBGWCByZWdhcmRsZXNzIG9mIHBhdXNlXG4gICAgZm9yIChsZXQgaSA9IHRoaXMuc3BhcmtzLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCBzID0gdGhpcy5zcGFya3NbaV07XG4gICAgICBzLnggKz0gcy52eCAqIGR0O1xuICAgICAgcy55ICs9IHMudnkgKiBkdDtcbiAgICAgIHMudnggKj0gMC45NDtcbiAgICAgIHMudnkgKj0gMC45NDtcbiAgICAgIHMubGlmZSAtPSBkdDtcbiAgICAgIGlmIChzLmxpZmUgPD0gMCkgdGhpcy5zcGFya3Muc3BsaWNlKGksIDEpO1xuICAgIH1cblxuICAgIGZvciAobGV0IGkgPSB0aGlzLmNhbGxvdXRzLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCBjID0gdGhpcy5jYWxsb3V0c1tpXTtcbiAgICAgIGMueSArPSBjLnZ5ICogZHQ7XG4gICAgICBjLmxpZmUgLT0gZHQ7XG4gICAgICBpZiAoYy5saWZlIDw9IDApIHRoaXMuY2FsbG91dHMuc3BsaWNlKGksIDEpO1xuICAgIH1cblxuICAgIGZvciAobGV0IGkgPSB0aGlzLnphcEFyY3MubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIHRoaXMuemFwQXJjc1tpXS5saWZlIC09IGR0O1xuICAgICAgaWYgKHRoaXMuemFwQXJjc1tpXS5saWZlIDw9IDApIHRoaXMuemFwQXJjcy5zcGxpY2UoaSwgMSk7XG4gICAgfVxuXG4gICAgZm9yIChsZXQgaSA9IHRoaXMuY2xvbmFsV2F2ZXMubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IGN3ID0gdGhpcy5jbG9uYWxXYXZlc1tpXTtcbiAgICAgIGN3LmVsYXBzZWQgKz0gZHQ7XG4gICAgICBsZXQgYW55QWxpdmUgPSBmYWxzZTtcbiAgICAgIGZvciAoY29uc3QgcCBvZiBjdy5wYXJ0aWNsZXMpIHtcbiAgICAgICAgaWYgKCFwLmFsaXZlKSBjb250aW51ZTtcbiAgICAgICAgaWYgKGN3LmVsYXBzZWQgPCBwLmRlbGF5KSB7XG4gICAgICAgICAgYW55QWxpdmUgPSB0cnVlO1xuICAgICAgICAgIGNvbnRpbnVlO1xuICAgICAgICB9XG4gICAgICAgIHAucHJvZ3Jlc3MgPSBNYXRoLm1pbigxLCAoY3cuZWxhcHNlZCAtIHAuZGVsYXkpIC8gY3cuZHVyYXRpb24pO1xuICAgICAgICBjb25zdCB0ID0gcC5wcm9ncmVzcztcbiAgICAgICAgY29uc3QgZWFzZSA9IDEgLSBNYXRoLnBvdygxIC0gdCwgMyk7XG4gICAgICAgIC8vIFBhcmFib2xpYyBhcmMgZnJvbSBMYXVuY2ggQmF5IHRvIEFudGlnZW4gU2Nhbm5lclxuICAgICAgICBjb25zdCBtaWRYID0gKGN3LnN0YXJ0WCArIGN3LnRhcmdldFgpICogMC41O1xuICAgICAgICBjb25zdCBtaWRZID0gKGN3LnN0YXJ0WSArIGN3LnRhcmdldFkpICogMC41ICsgcC5jdXJ2ZU9mZnNldDtcbiAgICAgICAgcC54ID0gKDEgLSBlYXNlKSAqICgxIC0gZWFzZSkgKiBjdy5zdGFydFggKyAyICogKDEgLSBlYXNlKSAqIGVhc2UgKiBtaWRYICsgZWFzZSAqIGVhc2UgKiBjdy50YXJnZXRYO1xuICAgICAgICBwLnkgPSAoMSAtIGVhc2UpICogKDEgLSBlYXNlKSAqIGN3LnN0YXJ0WSArIDIgKiAoMSAtIGVhc2UpICogZWFzZSAqIG1pZFkgKyBlYXNlICogZWFzZSAqIGN3LnRhcmdldFk7XG4gICAgICAgIGlmIChwLnByb2dyZXNzID49IDEpIHtcbiAgICAgICAgICBwLmFsaXZlID0gZmFsc2U7XG4gICAgICAgICAgdGhpcy5zcGF3blNwYXJrcyhjdy50YXJnZXRYLCBjdy50YXJnZXRZLCBSRUNFUFRPUl9DT0xPUlNbY3cuY29sb3JdLmhleCwgMyk7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgYW55QWxpdmUgPSB0cnVlO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgICBpZiAoIWFueUFsaXZlKSB7XG4gICAgICAgIHRoaXMuY2xvbmFsV2F2ZXMuc3BsaWNlKGksIDEpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIEdlbnRsZSBjb252ZXlvciBwcmV2aWV3IG1vdGlvbiBvbiB0aXRsZSBzY3JlZW5cbiAgICBpZiAodGhpcy5zY3JlZW4gPT09ICd0aXRsZScpIHtcbiAgICAgIHRoaXMuc2Nyb2xsT2Zmc2V0ID0gKHRoaXMuc2Nyb2xsT2Zmc2V0ICsgZHQgKiA0MikgJSAzNjtcbiAgICAgIGZvciAoY29uc3QgY2VsbCBvZiB0aGlzLmNlbGxzKSB7XG4gICAgICAgIGNvbnN0IGxhbmUgPSB0aGlzLmxheW91dC5sYW5lc1tjZWxsLmxhbmVdO1xuICAgICAgICBjZWxsLnB1bHNlUGhhc2UgKz0gZHQ7XG4gICAgICAgIGNlbGwueCArPSAobGFuZS5nYXRlWCAtIGxhbmUuc3Bhd25YKSAqIDAuMSAqIGR0O1xuICAgICAgICBpZiAoY2VsbC54ID4gbGFuZS5nYXRlWCkgY2VsbC54ID0gbGFuZS5zcGF3blg7XG4gICAgICB9XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5wYXVzZWQpIHJldHVybjtcblxuICAgIGNvbnN0IGNmZyA9IHRoaXMuY3VycmVudFdhdmVDb25maWcoKTtcbiAgICB0aGlzLnNjcm9sbE9mZnNldCA9ICh0aGlzLnNjcm9sbE9mZnNldCArIGR0ICogKDUwICsgdGhpcy53YXZlSW5kZXggKiAxNCkpICUgMzY7XG5cbiAgICAvLyBDaGFtYmVyIGRvY2tpbmcgYW5pbWF0aW9uXG4gICAgaWYgKHRoaXMuY2hhbWJlcikge1xuICAgICAgdGhpcy5jaGFtYmVyLmRvY2tQcm9ncmVzcyA9IE1hdGgubWluKDEsIHRoaXMuY2hhbWJlci5kb2NrUHJvZ3Jlc3MgKyBkdCAqIDQuNSk7XG4gICAgfVxuXG4gICAgLy8gU3Bhd24gaW5jb21pbmcgbmFpdmUgY2VsbHNcbiAgICB0aGlzLnNwYXduVGltZXIgLT0gZHQ7XG4gICAgaWYgKHRoaXMuc3Bhd25UaW1lciA8PSAwKSB7XG4gICAgICB0aGlzLnNwYXduQ2VsbCgpO1xuICAgICAgdGhpcy5zcGF3blRpbWVyID0gY2ZnLnNwYXduSW50ZXJ2YWw7XG4gICAgfVxuXG4gICAgLy8gQWR2YW5jZSBjZWxscyBhbG9uZyBlYWNoIGNvbnZleW9yIGxhbmUgd2l0aCBjbG9nIHN0YWNraW5nIGF0IHRoZSBnYXRlXG4gICAgZm9yIChsZXQgbGFuZUlkeCA9IDA7IGxhbmVJZHggPCBHQU1FX0NPTlNUQU5UUy5MQU5FX0NPVU5UOyBsYW5lSWR4KyspIHtcbiAgICAgIGNvbnN0IGxhbmUgPSB0aGlzLmxheW91dC5sYW5lc1tsYW5lSWR4XTtcbiAgICAgIGNvbnN0IGxhbmVTcGFuID0gTWF0aC5tYXgoODAsIGxhbmUuZ2F0ZVggLSBsYW5lLnNwYXduWCk7XG4gICAgICBjb25zdCBsYW5lQ2VsbHMgPSB0aGlzLmNlbGxzXG4gICAgICAgIC5maWx0ZXIoKGMpID0+IGMubGFuZSA9PT0gbGFuZUlkeClcbiAgICAgICAgLnNvcnQoKGEsIGIpID0+IGIueCAtIGEueCk7IC8vIEZyb250LW1vc3QgZmlyc3RcblxuICAgICAgY29uc3Qgc3BhY2luZyA9IE1hdGgubWF4KGxhbmUuY2VsbFJhZGl1cyAqIDIuMjUsIGxhbmVTcGFuICogR0FNRV9DT05TVEFOVFMuQ0VMTF9TUEFDSU5HX05PUk0pO1xuXG4gICAgICBmb3IgKGxldCBpID0gMDsgaSA8IGxhbmVDZWxscy5sZW5ndGg7IGkrKykge1xuICAgICAgICBjb25zdCBjZWxsID0gbGFuZUNlbGxzW2ldO1xuICAgICAgICBjZWxsLnB1bHNlUGhhc2UgKz0gZHQ7XG4gICAgICAgIGNlbGwuc2NhbGUgPSBNYXRoLm1pbigxLCBjZWxsLnNjYWxlICsgZHQgKiA1KTtcblxuICAgICAgICBjb25zdCBtYXhBbGxvd2VkWCA9IGkgPT09IDAgPyBsYW5lLmdhdGVYIDogbGFuZUNlbGxzW2kgLSAxXS54IC0gc3BhY2luZztcbiAgICAgICAgY29uc3Qgc3BlZWRQeCA9IGxhbmVTcGFuICogY2ZnLmNvbnZleW9yU3BlZWQ7XG4gICAgICAgIGNvbnN0IG5leHRYID0gY2VsbC54ICsgc3BlZWRQeCAqIGR0O1xuXG4gICAgICAgIGlmIChuZXh0WCA+PSBtYXhBbGxvd2VkWCkge1xuICAgICAgICAgIGNlbGwueCA9IG1heEFsbG93ZWRYO1xuICAgICAgICAgIGNlbGwuY2xvZ2dlZCA9IGkgPT09IDAgfHwgbGFuZUNlbGxzW2kgLSAxXS5jbG9nZ2VkO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIGNlbGwueCA9IG5leHRYO1xuICAgICAgICAgIGNlbGwuY2xvZ2dlZCA9IGZhbHNlO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gUGF0aG9nZW4gYnJlYWNoIGNvdW50ZG93blxuICAgIGlmICh0aGlzLmFjdGl2ZUJsdWVwcmludCkge1xuICAgICAgdGhpcy5hY3RpdmVCbHVlcHJpbnQuYnJlYWNoVGltZSAtPSBkdDtcbiAgICAgIGlmICh0aGlzLmFjdGl2ZUJsdWVwcmludC5icmVhY2hUaW1lIDw9IDApIHtcbiAgICAgICAgdGhpcy5jb21ibyA9IDA7XG4gICAgICAgIHRoaXMuYXBwbHlJbnRlZ3JpdHlEYW1hZ2UoR0FNRV9DT05TVEFOVFMuQlJFQUNIX1BFTkFMVFksICdQQVRIT0dFTiBCUkVBQ0ghIC0yMCUnKTtcbiAgICAgICAgaWYgKHRoaXMuc2NyZWVuID09PSAncGxheWluZycpIHtcbiAgICAgICAgICB0aGlzLmFjdGl2ZUJsdWVwcmludCA9IHRoaXMubmV4dEJsdWVwcmludCA/PyB0aGlzLmNyZWF0ZUJsdWVwcmludChjZmcpO1xuICAgICAgICAgIHRoaXMubmV4dEJsdWVwcmludCA9IHRoaXMuY3JlYXRlQmx1ZXByaW50KGNmZyk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG5cbiAgICB0aGlzLnN5bmNXaW5kb3dTdGF0ZSgpO1xuICB9XG5cbiAgdXBkYXRlKF90aW1lOiBudW1iZXIsIGRlbHRhOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBkdCA9IE1hdGgubWluKDAuMDUsIGRlbHRhIC8gMTAwMCk7XG4gICAgdGhpcy5zdGVwU2ltdWxhdGlvbihkdCk7XG4gICAgdGhpcy5yZW5kZXJGcmFtZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJGcmFtZSgpOiB2b2lkIHtcbiAgICBjb25zdCBMID0gdGhpcy5sYXlvdXQ7XG4gICAgY29uc3QgZyA9IHRoaXMud29ybGRHZng7XG4gICAgY29uc3QgZnggPSB0aGlzLmZ4R2Z4O1xuICAgIGNvbnN0IG92ID0gdGhpcy5vdmVybGF5R2Z4O1xuICAgIGcuY2xlYXIoKTtcbiAgICBmeC5jbGVhcigpO1xuICAgIG92LmNsZWFyKCk7XG5cbiAgICAvLyBDYW1lcmEgbWljcm8tc2hha2Ugb2Zmc2V0IGZvciBpbXBhY3RzXG4gICAgY29uc3Qgc2hha2VYID0gdGhpcy5zaGFrZVRpbWVyID4gMCA/IChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDEwICogKHRoaXMuc2hha2VUaW1lciAvIDAuMzQpIDogMDtcbiAgICBjb25zdCBzaGFrZVkgPSB0aGlzLnNoYWtlVGltZXIgPiAwID8gKE1hdGgucmFuZG9tKCkgLSAwLjUpICogMTAgKiAodGhpcy5zaGFrZVRpbWVyIC8gMC4zNCkgOiAwO1xuICAgIGcuc2V0UG9zaXRpb24oc2hha2VYLCBzaGFrZVkpO1xuXG4gICAgLy8gU3VidGxlIGFtYmllbnQgcGxhc21hIGRvdHNcbiAgICBmb3IgKGNvbnN0IGQgb2YgdGhpcy5hbWJpZW50RG90cykge1xuICAgICAgZy5maWxsU3R5bGUoMHgwMGY1ZmYsIGQuYWxwaGEpO1xuICAgICAgZy5maWxsQ2lyY2xlKGQueCAqIEwudywgZC55ICogTC5oLCBkLnIpO1xuICAgIH1cblxuICAgIHRoaXMuZHJhd0h1ZChnKTtcbiAgICB0aGlzLmRyYXdTY2FubmVyUGFuZWwoZyk7XG4gICAgdGhpcy5kcmF3Q29udmV5b3JMYW5lcyhnKTtcbiAgICB0aGlzLmRyYXdBY3RpdmF0aW9uR2F0ZShnKTtcbiAgICB0aGlzLmRyYXdGeChmeCk7XG4gICAgdGhpcy5kcmF3T3ZlcmxheXMob3YpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3UGFuZWwoXG4gICAgZzogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzLFxuICAgIHI6IFJlY3QsXG4gICAgYm9yZGVyQ29sb3I6IG51bWJlciA9IFBBTEVUVEUucGFuZWxCb3JkZXIsXG4gICAgZmlsbEFscGhhID0gMC44NFxuICApOiB2b2lkIHtcbiAgICBnLmZpbGxTdHlsZShQQUxFVFRFLnBhbmVsQmcsIGZpbGxBbHBoYSk7XG4gICAgZy5maWxsUm91bmRlZFJlY3Qoci54LCByLnksIHIudywgci5oLCAxMCk7XG4gICAgZy5saW5lU3R5bGUoMS44LCBib3JkZXJDb2xvciwgMC44NSk7XG4gICAgZy5zdHJva2VSb3VuZGVkUmVjdChyLngsIHIueSwgci53LCByLmgsIDEwKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd0h1ZChnOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3MpOiB2b2lkIHtcbiAgICBjb25zdCBMID0gdGhpcy5sYXlvdXQ7XG4gICAgY29uc3QgYyA9IEwuY29tcGFjdDtcbiAgICB0aGlzLmRyYXdQYW5lbChnLCBMLmh1ZCwgMHgxYjVhN2EsIDAuOSk7XG5cbiAgICBjb25zdCBodWRNaWRZID0gTC5odWQueSArIEwuaHVkLmggLyAyO1xuICAgIGNvbnN0IGludGVncml0eVggPSBMLmh1ZC54ICsgMTI7XG4gICAgY29uc3QgaW50ZWdyaXR5QmFyVyA9IGMgPyAxMDggOiAxMzY7XG4gICAgY29uc3QgYmFySCA9IGMgPyA4IDogMTA7XG4gICAgY29uc3QgYmFyWSA9IGh1ZE1pZFkgKyAoYyA/IDQgOiA2KTtcblxuICAgIC8vIEludGVncml0eSBCYXJcbiAgICBnLmZpbGxTdHlsZSgweDA1MTExYiwgMC45NSk7XG4gICAgZy5maWxsUm91bmRlZFJlY3QoaW50ZWdyaXR5WCwgYmFyWSwgaW50ZWdyaXR5QmFyVywgYmFySCwgNCk7XG4gICAgY29uc3QgaW50UmF0aW8gPSBQaGFzZXIuTWF0aC5DbGFtcCh0aGlzLmludGVncml0eSAvIEdBTUVfQ09OU1RBTlRTLk1BWF9JTlRFR1JJVFksIDAsIDEpO1xuICAgIGNvbnN0IGludENvbG9yID0gaW50UmF0aW8gPiAwLjUgPyBQQUxFVFRFLnN1Y2Nlc3MgOiBpbnRSYXRpbyA+IDAuMjUgPyBQQUxFVFRFLmdvbGQgOiBQQUxFVFRFLmRhbmdlcjtcbiAgICBpZiAoaW50UmF0aW8gPiAwKSB7XG4gICAgICBnLmZpbGxTdHlsZShpbnRDb2xvciwgMC45NSk7XG4gICAgICBnLmZpbGxSb3VuZGVkUmVjdChpbnRlZ3JpdHlYLCBiYXJZLCBNYXRoLm1heCg0LCBpbnRlZ3JpdHlCYXJXICogaW50UmF0aW8pLCBiYXJILCA0KTtcbiAgICB9XG5cbiAgICAvLyBFbmVyZ3kgQmFyXG4gICAgY29uc3QgZW5lcmd5QmFyVyA9IGMgPyA4MCA6IDEyNDtcbiAgICBjb25zdCBlbmVyZ3lMZWZ0WCA9IEwuYnRuTXV0ZS54IC0gKGMgPyAxMCA6IDE2KSAtIGVuZXJneUJhclc7XG4gICAgZy5maWxsU3R5bGUoMHgwNTExMWIsIDAuOTUpO1xuICAgIGcuZmlsbFJvdW5kZWRSZWN0KGVuZXJneUxlZnRYLCBiYXJZLCBlbmVyZ3lCYXJXLCBiYXJILCA0KTtcbiAgICBjb25zdCBlbmdSYXRpbyA9IFBoYXNlci5NYXRoLkNsYW1wKHRoaXMuZW5lcmd5IC8gR0FNRV9DT05TVEFOVFMuTUFYX0VORVJHWSwgMCwgMSk7XG4gICAgY29uc3QgemFwUmVhZHkgPSB0aGlzLmVuZXJneSA+PSBHQU1FX0NPTlNUQU5UUy5aQVBfQ09TVDtcbiAgICBpZiAoZW5nUmF0aW8gPiAwKSB7XG4gICAgICBnLmZpbGxTdHlsZSh6YXBSZWFkeSA/IFBBTEVUVEUuZ29sZCA6IDB4MDBmNWZmLCAwLjk1KTtcbiAgICAgIGcuZmlsbFJvdW5kZWRSZWN0KGVuZXJneUxlZnRYLCBiYXJZLCBNYXRoLm1heCg0LCBlbmVyZ3lCYXJXICogZW5nUmF0aW8pLCBiYXJILCA0KTtcbiAgICB9XG4gICAgLy8gNTAlIHRocmVzaG9sZCB0aWNrIG9uIGVuZXJneSBiYXJcbiAgICBnLmxpbmVTdHlsZSgxLjUsIDB4ZmZmZmZmLCAwLjcpO1xuICAgIGcuYmVnaW5QYXRoKCk7XG4gICAgZy5tb3ZlVG8oZW5lcmd5TGVmdFggKyBlbmVyZ3lCYXJXICogMC41LCBiYXJZIC0gMik7XG4gICAgZy5saW5lVG8oZW5lcmd5TGVmdFggKyBlbmVyZ3lCYXJXICogMC41LCBiYXJZICsgYmFySCArIDIpO1xuICAgIGcuc3Ryb2tlUGF0aCgpO1xuXG4gICAgLy8gTXV0ZSAmIFBhdXNlIGJ1dHRvbnNcbiAgICBjb25zdCBkcmF3SWNvbkJ0biA9IChyOiBSZWN0LCBhY3RpdmU6IGJvb2xlYW4pID0+IHtcbiAgICAgIGcuZmlsbFN0eWxlKGFjdGl2ZSA/IDB4MTY0OTY2IDogMHgwYjIzMzQsIDAuOTUpO1xuICAgICAgZy5maWxsUm91bmRlZFJlY3Qoci54LCByLnksIHIudywgci5oLCA3KTtcbiAgICAgIGcubGluZVN0eWxlKDEuNSwgYWN0aXZlID8gMHgwMGY1ZmYgOiAweDI0NWU3ZCwgMC45KTtcbiAgICAgIGcuc3Ryb2tlUm91bmRlZFJlY3Qoci54LCByLnksIHIudywgci5oLCA3KTtcbiAgICB9O1xuICAgIGRyYXdJY29uQnRuKEwuYnRuTXV0ZSwgIWdhbWVBdWRpby5pc011dGVkKCkpO1xuICAgIGRyYXdJY29uQnRuKEwuYnRuUGF1c2UsIHRoaXMucGF1c2VkKTtcblxuICAgIC8vIFVwZGF0ZSBIVUQgdGV4dCB2YWx1ZXNcbiAgICBjb25zdCBjZmcgPSB0aGlzLmN1cnJlbnRXYXZlQ29uZmlnKCk7XG4gICAgdGhpcy50ZXh0cy5odWRJbnRlZ3JpdHlWYWxcbiAgICAgIC5zZXRUZXh0KGAke01hdGgucm91bmQodGhpcy5pbnRlZ3JpdHkpfSVgKVxuICAgICAgLnNldENvbG9yKGludFJhdGlvID4gMC41ID8gUEFMRVRURS5zdWNjZXNzQ3NzIDogaW50UmF0aW8gPiAwLjI1ID8gUEFMRVRURS5nb2xkQ3NzIDogUEFMRVRURS5kYW5nZXJDc3MpO1xuICAgIHRoaXMudGV4dHMuaHVkV2F2ZS5zZXRUZXh0KGBXJHtjZmcud2F2ZX0vJHtXQVZFX0NPTkZJR1MubGVuZ3RofSAgKCR7dGhpcy53YXZlQ2xlYXJzfS8ke2NmZy50YXJnZXRDbGVhcnN9KWApO1xuICAgIHRoaXMudGV4dHMuaHVkU2NvcmUuc2V0VGV4dChgU0NPUkUgJHt0aGlzLnNjb3JlfWApO1xuICAgIHRoaXMudGV4dHMuaHVkQ29tYm8uc2V0VGV4dCh0aGlzLmNvbWJvID4gMSA/IGBDT01CTyB4JHt0aGlzLmNvbWJvfWAgOiAnQ09NQk8geDEnKTtcbiAgICB0aGlzLnRleHRzLmh1ZEVuZXJneVZhbFxuICAgICAgLnNldFRleHQoYCR7TWF0aC5yb3VuZCh0aGlzLmVuZXJneSl9JWApXG4gICAgICAuc2V0Q29sb3IoemFwUmVhZHkgPyBQQUxFVFRFLmdvbGRDc3MgOiAnIzAwZjVmZicpO1xuICAgIHRoaXMudGV4dHMuYnRuTXV0ZS5zZXRUZXh0KGdhbWVBdWRpby5pc011dGVkKCkgPyAnT0ZGJyA6ICdTRlgnKTtcbiAgICB0aGlzLnRleHRzLmJ0blBhdXNlLnNldFRleHQodGhpcy5wYXVzZWQgPyAnXHUyNUI2JyA6ICdJSScpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3U2Nhbm5lclBhbmVsKGc6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcyk6IHZvaWQge1xuICAgIGNvbnN0IEwgPSB0aGlzLmxheW91dDtcbiAgICBjb25zdCBicCA9IHRoaXMuYWN0aXZlQmx1ZXByaW50O1xuICAgIGNvbnN0IGRhbmdlclJhdGlvID0gYnAgPyAxIC0gYnAuYnJlYWNoVGltZSAvIGJwLm1heEJyZWFjaFRpbWUgOiAwO1xuXG4gICAgdGhpcy5kcmF3UGFuZWwoXG4gICAgICBnLFxuICAgICAgTC5zY2FubmVyLFxuICAgICAgZGFuZ2VyUmF0aW8gPiAwLjcyID8gUEFMRVRURS5kYW5nZXIgOiAweDFiNjY4NSxcbiAgICAgIDAuODZcbiAgICApO1xuXG4gICAgaWYgKGJwKSB7XG4gICAgICBkcmF3QW50aWdlbkJsdWVwcmludChcbiAgICAgICAgZyxcbiAgICAgICAgTC5zY2FubmVyQ2VudGVyWCxcbiAgICAgICAgTC5zY2FubmVyQ2VudGVyWSxcbiAgICAgICAgTC5zY2FubmVyUmFkaXVzLFxuICAgICAgICBicC5yZWNlcHRvci5zaGFwZSxcbiAgICAgICAgYnAucmVjZXB0b3IuY29sb3IsXG4gICAgICAgIHRoaXMuZWxhcHNlZFNlYyxcbiAgICAgICAgZGFuZ2VyUmF0aW9cbiAgICAgICk7XG5cbiAgICAgIGNvbnN0IGNvbG9ySW5mbyA9IFJFQ0VQVE9SX0NPTE9SU1ticC5yZWNlcHRvci5jb2xvcl07XG4gICAgICBjb25zdCBzaGFwZUluZm8gPSBSRUNFUFRPUl9TSEFQRVNbYnAucmVjZXB0b3Iuc2hhcGVdO1xuICAgICAgdGhpcy50ZXh0cy5hbnRpZ2VuTmFtZS5zZXRUZXh0KGJwLm5hbWUpO1xuICAgICAgdGhpcy50ZXh0cy5hbnRpZ2VuU3BlYy5zZXRUZXh0KGAke2NvbG9ySW5mby5sYWJlbH0gJHtzaGFwZUluZm8ubGFiZWx9YCkuc2V0Q29sb3IoY29sb3JJbmZvLmNzcyk7XG5cbiAgICAgIC8vIEJyZWFjaCBjb3VudGRvd24gYmFyXG4gICAgICBnLmZpbGxTdHlsZSgweDA1MTExYiwgMC45NSk7XG4gICAgICBnLmZpbGxSb3VuZGVkUmVjdChMLmJyZWFjaEJhci54LCBMLmJyZWFjaEJhci55LCBMLmJyZWFjaEJhci53LCBMLmJyZWFjaEJhci5oLCA1KTtcbiAgICAgIGNvbnN0IHJlbWFpblJhdGlvID0gUGhhc2VyLk1hdGguQ2xhbXAoYnAuYnJlYWNoVGltZSAvIGJwLm1heEJyZWFjaFRpbWUsIDAsIDEpO1xuICAgICAgY29uc3QgYmFyQ29sID0gcmVtYWluUmF0aW8gPiAwLjQ1ID8gMHgwMGY1ZmYgOiByZW1haW5SYXRpbyA+IDAuMjUgPyBQQUxFVFRFLmdvbGQgOiBQQUxFVFRFLmRhbmdlcjtcbiAgICAgIGcuZmlsbFN0eWxlKGJhckNvbCwgMC45NSk7XG4gICAgICBnLmZpbGxSb3VuZGVkUmVjdChcbiAgICAgICAgTC5icmVhY2hCYXIueCxcbiAgICAgICAgTC5icmVhY2hCYXIueSxcbiAgICAgICAgTWF0aC5tYXgoNCwgTC5icmVhY2hCYXIudyAqIHJlbWFpblJhdGlvKSxcbiAgICAgICAgTC5icmVhY2hCYXIuaCxcbiAgICAgICAgNVxuICAgICAgKTtcbiAgICB9XG5cbiAgICAvLyBOZXh0IHF1ZXVlZCBwcmV2aWV3IGJveFxuICAgIGcuZmlsbFN0eWxlKDB4MDUxMzFmLCAwLjkpO1xuICAgIGcuZmlsbFJvdW5kZWRSZWN0KEwubmV4dEJveC54LCBMLm5leHRCb3gueSwgTC5uZXh0Qm94LncsIEwubmV4dEJveC5oLCA4KTtcbiAgICBnLmxpbmVTdHlsZSgxLjMsIDB4MTg0ODYzLCAwLjg1KTtcbiAgICBnLnN0cm9rZVJvdW5kZWRSZWN0KEwubmV4dEJveC54LCBMLm5leHRCb3gueSwgTC5uZXh0Qm94LncsIEwubmV4dEJveC5oLCA4KTtcblxuICAgIGlmICh0aGlzLm5leHRCbHVlcHJpbnQpIHtcbiAgICAgIGNvbnN0IG5iID0gdGhpcy5uZXh0Qmx1ZXByaW50O1xuICAgICAgY29uc3QgY0luZm8gPSBSRUNFUFRPUl9DT0xPUlNbbmIucmVjZXB0b3IuY29sb3JdO1xuICAgICAgY29uc3Qgc0luZm8gPSBSRUNFUFRPUl9TSEFQRVNbbmIucmVjZXB0b3Iuc2hhcGVdO1xuICAgICAgdGhpcy50ZXh0cy5uZXh0U3BlYy5zZXRUZXh0KGAke2NJbmZvLmxhYmVsfSAke3NJbmZvLmxhYmVsfWApLnNldENvbG9yKGNJbmZvLmNzcyk7XG4gICAgICBkcmF3UmVjZXB0b3JTaGFwZShcbiAgICAgICAgZyxcbiAgICAgICAgbmIucmVjZXB0b3Iuc2hhcGUsXG4gICAgICAgIG5iLnJlY2VwdG9yLmNvbG9yLFxuICAgICAgICBMLm5leHRCb3gueCArIEwubmV4dEJveC53IC0gKEwuY29tcGFjdCA/IDIyIDogMjgpLFxuICAgICAgICBMLm5leHRCb3gueSArIEwubmV4dEJveC5oIC8gMixcbiAgICAgICAgTC5jb21wYWN0ID8gMTMgOiAxNyxcbiAgICAgICAgeyBob2xsb3c6IHRydWUsIGdsb3c6IHRydWUgfVxuICAgICAgKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGRyYXdDb252ZXlvckxhbmVzKGc6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcyk6IHZvaWQge1xuICAgIGNvbnN0IEwgPSB0aGlzLmxheW91dDtcblxuICAgIGZvciAoY29uc3QgbGFuZSBvZiBMLmxhbmVzKSB7XG4gICAgICBjb25zdCBpc1NlbGVjdGVkID0gbGFuZS5pbmRleCA9PT0gdGhpcy5zZWxlY3RlZExhbmUgJiYgdGhpcy5zY3JlZW4gPT09ICdwbGF5aW5nJztcbiAgICAgIGNvbnN0IGNsb2dnZWRDb3VudCA9IHRoaXMuY2VsbHMuZmlsdGVyKChjKSA9PiBjLmxhbmUgPT09IGxhbmUuaW5kZXggJiYgYy5jbG9nZ2VkKS5sZW5ndGg7XG4gICAgICBjb25zdCBpc0Nsb2dnZWQgPSBjbG9nZ2VkQ291bnQgPiAwO1xuXG4gICAgICAvLyBUcmFjayBiYWNrZ3JvdW5kXG4gICAgICBnLmZpbGxTdHlsZShQQUxFVFRFLmxhbmVCZywgMC44OCk7XG4gICAgICBnLmZpbGxSb3VuZGVkUmVjdChsYW5lLnRyYWNrLngsIGxhbmUudHJhY2sueSwgbGFuZS50cmFjay53LCBsYW5lLnRyYWNrLmgsIDkpO1xuICAgICAgY29uc3QgYm9yZGVyQ29sID0gaXNDbG9nZ2VkID8gUEFMRVRURS5sYW5lQ2xvZyA6IGlzU2VsZWN0ZWQgPyAweDAwZjVmZiA6IFBBTEVUVEUubGFuZUJvcmRlcjtcbiAgICAgIGcubGluZVN0eWxlKGlzU2VsZWN0ZWQgfHwgaXNDbG9nZ2VkID8gMi4yIDogMS40LCBib3JkZXJDb2wsIGlzU2VsZWN0ZWQgfHwgaXNDbG9nZ2VkID8gMC45NSA6IDAuNyk7XG4gICAgICBnLnN0cm9rZVJvdW5kZWRSZWN0KGxhbmUudHJhY2sueCwgbGFuZS50cmFjay55LCBsYW5lLnRyYWNrLncsIGxhbmUudHJhY2suaCwgOSk7XG5cbiAgICAgIC8vIEFuaW1hdGVkIHNjcm9sbGluZyBjb252ZXlvciBjaGV2cm9uc1xuICAgICAgZy5saW5lU3R5bGUoMS42LCBpc0Nsb2dnZWQgPyBQQUxFVFRFLmxhbmVDbG9nIDogMHgxNjUxNmUsIGlzQ2xvZ2dlZCA/IDAuNCA6IDAuNDUpO1xuICAgICAgY29uc3Qgc3RlcCA9IDM2O1xuICAgICAgY29uc3Qgc3RhcnRYID0gbGFuZS50cmFjay54ICsgMTIgKyAodGhpcy5zY3JvbGxPZmZzZXQgJSBzdGVwKTtcbiAgICAgIGNvbnN0IGNoZXZIID0gbGFuZS50cmFjay5oICogMC4yNDtcbiAgICAgIGZvciAobGV0IGN4ID0gc3RhcnRYOyBjeCA8IGxhbmUudHJhY2sueCArIGxhbmUudHJhY2sudyAtIDE2OyBjeCArPSBzdGVwKSB7XG4gICAgICAgIGcuYmVnaW5QYXRoKCk7XG4gICAgICAgIGcubW92ZVRvKGN4IC0gNywgbGFuZS5jZW50ZXJZIC0gY2hldkgpO1xuICAgICAgICBnLmxpbmVUbyhjeCArIDQsIGxhbmUuY2VudGVyWSk7XG4gICAgICAgIGcubGluZVRvKGN4IC0gNywgbGFuZS5jZW50ZXJZICsgY2hldkgpO1xuICAgICAgICBnLnN0cm9rZVBhdGgoKTtcbiAgICAgIH1cblxuICAgICAgLy8gR2F0ZSBidW1wZXIgem9uZSBvbiByaWdodCBlbmQgb2YgdHJhY2tcbiAgICAgIGNvbnN0IGdhdGVab25lWCA9IGxhbmUuZ2F0ZVggLSBsYW5lLmNlbGxSYWRpdXMgKiAxLjE1O1xuICAgICAgZy5saW5lU3R5bGUoMS40LCBpc0Nsb2dnZWQgPyBQQUxFVFRFLmxhbmVDbG9nIDogMHgwMGY1ZmYsIDAuNDUpO1xuICAgICAgZy5zdHJva2VSb3VuZGVkUmVjdChcbiAgICAgICAgZ2F0ZVpvbmVYLFxuICAgICAgICBsYW5lLnRyYWNrLnkgKyA1LFxuICAgICAgICBsYW5lLnRyYWNrLnggKyBsYW5lLnRyYWNrLncgLSBnYXRlWm9uZVggLSA1LFxuICAgICAgICBsYW5lLnRyYWNrLmggLSAxMCxcbiAgICAgICAgNlxuICAgICAgKTtcblxuICAgICAgLy8gRGl2ZXJ0IEdhdGUgQnV0dG9uXG4gICAgICBjb25zdCBoYXNDZWxscyA9IHRoaXMuY2VsbHMuc29tZSgoYykgPT4gYy5sYW5lID09PSBsYW5lLmluZGV4KTtcbiAgICAgIGcuZmlsbFN0eWxlKGlzQ2xvZ2dlZCA/IDB4NWMyMjE0IDogaGFzQ2VsbHMgPyAweDJlMTMyMCA6IDB4MGIxZDJiLCAwLjkyKTtcbiAgICAgIGcuZmlsbFJvdW5kZWRSZWN0KGxhbmUuZGl2ZXJ0QnRuLngsIGxhbmUuZGl2ZXJ0QnRuLnksIGxhbmUuZGl2ZXJ0QnRuLncsIGxhbmUuZGl2ZXJ0QnRuLmgsIDgpO1xuICAgICAgZy5saW5lU3R5bGUoMS42LCBpc0Nsb2dnZWQgPyAweGZmOWQwMCA6IGhhc0NlbGxzID8gMHhmZjRkNmQgOiAweDFhNDI1OSwgMC45KTtcbiAgICAgIGcuc3Ryb2tlUm91bmRlZFJlY3QobGFuZS5kaXZlcnRCdG4ueCwgbGFuZS5kaXZlcnRCdG4ueSwgbGFuZS5kaXZlcnRCdG4udywgbGFuZS5kaXZlcnRCdG4uaCwgOCk7XG4gICAgfVxuXG4gICAgLy8gRHJhdyBjb252ZXlvciBjZWxsc1xuICAgIGZvciAoY29uc3QgY2VsbCBvZiB0aGlzLmNlbGxzKSB7XG4gICAgICBjb25zdCBsYW5lID0gTC5sYW5lc1tjZWxsLmxhbmVdO1xuICAgICAgY29uc3QgaXNIb3ZlcmVkID0gY2VsbC5pZCA9PT0gdGhpcy5ob3ZlcmVkQ2VsbElkO1xuICAgICAgZHJhd0ltbXVuZUNlbGwoXG4gICAgICAgIGcsXG4gICAgICAgIGNlbGwueCxcbiAgICAgICAgY2VsbC55LFxuICAgICAgICBsYW5lLmNlbGxSYWRpdXMgKiBjZWxsLnNjYWxlLFxuICAgICAgICBjZWxsLmtpbmQsXG4gICAgICAgIGNlbGwucmVjZXB0b3Iuc2hhcGUsXG4gICAgICAgIGNlbGwucmVjZXB0b3IuY29sb3IsXG4gICAgICAgIHtcbiAgICAgICAgICBoaWdobGlnaHRlZDogaXNIb3ZlcmVkLFxuICAgICAgICAgIGNsb2dnZWQ6IGNlbGwuY2xvZ2dlZCxcbiAgICAgICAgICBwdWxzZTogY2VsbC5wdWxzZVBoYXNlLFxuICAgICAgICB9XG4gICAgICApO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZHJhd0FjdGl2YXRpb25HYXRlKGc6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcyk6IHZvaWQge1xuICAgIGNvbnN0IEwgPSB0aGlzLmxheW91dDtcbiAgICBjb25zdCBzbG90ID0gdGhpcy5jaGFtYmVyO1xuICAgIGNvbnN0IGJwID0gdGhpcy5hY3RpdmVCbHVlcHJpbnQ7XG5cbiAgICBjb25zdCBib3JkZXJDb2wgPSAhc2xvdFxuICAgICAgPyAweDFiNWE3YVxuICAgICAgOiBzbG90LmlzTWF0Y2hcbiAgICAgID8gUEFMRVRURS5zdWNjZXNzXG4gICAgICA6IFBBTEVUVEUuZGFuZ2VyO1xuICAgIHRoaXMuZHJhd1BhbmVsKGcsIEwuZ2F0ZSwgYm9yZGVyQ29sLCAwLjg4KTtcblxuICAgIC8vIEhlbHBlciBULUNlbGwgKFN0ZXAgMiB2ZXJpZmljYXRpb24gdW5pdCkgYW5pbWF0ZXMgZG93bndhcmQgd2hlbiBhIG1hdGNoIGxvY2tzIGluXG4gICAgY29uc3QgZG9ja1QgPSBzbG90ICYmIHNsb3QuaXNNYXRjaCA/IHNsb3QuZG9ja1Byb2dyZXNzIDogMDtcbiAgICBjb25zdCBoZWxwZXJZID0gUGhhc2VyLk1hdGguTGluZWFyKEwuaGVscGVyU3RhcnRZLCBMLmhlbHBlckRvY2tlZFksIGRvY2tUKTtcbiAgICBkcmF3SGVscGVyVENlbGwoXG4gICAgICBnLFxuICAgICAgTC5jaGFtYmVyQ2VudGVyWCxcbiAgICAgIGhlbHBlclksXG4gICAgICBNYXRoLm1heCgxMiwgTC5jaGFtYmVyUmFkaXVzICogMC40NCksXG4gICAgICBCb29sZWFuKHNsb3QgJiYgc2xvdC5pc01hdGNoKSxcbiAgICAgIHRoaXMuZWxhcHNlZFNlY1xuICAgICk7XG5cbiAgICAvLyBMb2NrLWFuZC1rZXkgQ2hhbWJlciBTb2NrZXRcbiAgICBnLmZpbGxTdHlsZSgweDA1MTMxZiwgMC45NSk7XG4gICAgZy5maWxsQ2lyY2xlKEwuY2hhbWJlckNlbnRlclgsIEwuY2hhbWJlckNlbnRlclksIEwuY2hhbWJlclJhZGl1cyAqIDEuMTgpO1xuICAgIGcubGluZVN0eWxlKDIuMiwgYm9yZGVyQ29sLCAwLjkpO1xuICAgIGcuc3Ryb2tlQ2lyY2xlKEwuY2hhbWJlckNlbnRlclgsIEwuY2hhbWJlckNlbnRlclksIEwuY2hhbWJlclJhZGl1cyAqIDEuMTgpO1xuXG4gICAgaWYgKGJwICYmICFzbG90KSB7XG4gICAgICAvLyBGYWludCBnaG9zdCBvdXRsaW5lIG9mIGV4cGVjdGVkIHNoYXBlXG4gICAgICBkcmF3UmVjZXB0b3JTaGFwZShcbiAgICAgICAgZyxcbiAgICAgICAgYnAucmVjZXB0b3Iuc2hhcGUsXG4gICAgICAgIGJwLnJlY2VwdG9yLmNvbG9yLFxuICAgICAgICBMLmNoYW1iZXJDZW50ZXJYLFxuICAgICAgICBMLmNoYW1iZXJDZW50ZXJZLFxuICAgICAgICBMLmNoYW1iZXJSYWRpdXMgKiAwLjYyLFxuICAgICAgICB7IGhvbGxvdzogdHJ1ZSwgYWxwaGE6IDAuMzUsIGdsb3c6IGZhbHNlIH1cbiAgICAgICk7XG4gICAgICB0aGlzLnRleHRzLmNoYW1iZXJTdGF0dXMuc2V0VGV4dCgnU1RFUCAxOiBMT0NLIE1BVENIJykuc2V0Q29sb3IoUEFMRVRURS50ZXh0TXV0ZWQpO1xuICAgIH0gZWxzZSBpZiAoc2xvdCkge1xuICAgICAgZHJhd0ltbXVuZUNlbGwoXG4gICAgICAgIGcsXG4gICAgICAgIEwuY2hhbWJlckNlbnRlclgsXG4gICAgICAgIEwuY2hhbWJlckNlbnRlclksXG4gICAgICAgIEwuY2hhbWJlclJhZGl1cyAqIDAuOTIsXG4gICAgICAgIHNsb3QuY2VsbC5raW5kLFxuICAgICAgICBzbG90LmNlbGwucmVjZXB0b3Iuc2hhcGUsXG4gICAgICAgIHNsb3QuY2VsbC5yZWNlcHRvci5jb2xvcixcbiAgICAgICAgeyBoaWdobGlnaHRlZDogc2xvdC5pc01hdGNoLCBwdWxzZTogdGhpcy5lbGFwc2VkU2VjIH1cbiAgICAgICk7XG4gICAgICBpZiAoc2xvdC5pc01hdGNoKSB7XG4gICAgICAgIHRoaXMudGV4dHMuY2hhbWJlclN0YXR1cy5zZXRUZXh0KCdTVEVQIDI6IENPLVNUSU1VTEFURSEnKS5zZXRDb2xvcihQQUxFVFRFLnN1Y2Nlc3NDc3MpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy50ZXh0cy5jaGFtYmVyU3RhdHVzLnNldFRleHQoJ01JU01BVENIIFx1MjAxNCBBQk9SVCEnKS5zZXRDb2xvcihQQUxFVFRFLmRhbmdlckNzcyk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gQnV0dG9uIDE6IENPLVNUSU1VTEFURVxuICAgIGNvbnN0IGNvQWN0aXZlID0gQm9vbGVhbihzbG90KTtcbiAgICBjb25zdCBjb01hdGNoID0gQm9vbGVhbihzbG90ICYmIHNsb3QuaXNNYXRjaCk7XG4gICAgY29uc3QgY29QdWxzZSA9IGNvTWF0Y2ggPyAwLjg4ICsgMC4xMiAqIE1hdGguc2luKHRoaXMuZWxhcHNlZFNlYyAqIDEwKSA6IDE7XG4gICAgZy5maWxsU3R5bGUoXG4gICAgICBjb01hdGNoID8gMHg0Y2ZmODggOiBjb0FjdGl2ZSA/IDB4ZmYzYjVjIDogMHgwZDI4MzgsXG4gICAgICBjb0FjdGl2ZSA/IGNvUHVsc2UgOiAwLjg1XG4gICAgKTtcbiAgICBnLmZpbGxSb3VuZGVkUmVjdChMLmJ0bkNvU3RpbS54LCBMLmJ0bkNvU3RpbS55LCBMLmJ0bkNvU3RpbS53LCBMLmJ0bkNvU3RpbS5oLCA4KTtcbiAgICBnLmxpbmVTdHlsZSgyLCBjb01hdGNoID8gMHhiYWZmY2YgOiBjb0FjdGl2ZSA/IDB4ZmY5YWFhIDogMHgxZTRmNmIsIDAuOTUpO1xuICAgIGcuc3Ryb2tlUm91bmRlZFJlY3QoTC5idG5Db1N0aW0ueCwgTC5idG5Db1N0aW0ueSwgTC5idG5Db1N0aW0udywgTC5idG5Db1N0aW0uaCwgOCk7XG4gICAgdGhpcy50ZXh0cy5idG5Db1N0aW1cbiAgICAgIC5zZXRUZXh0KGNvTWF0Y2ggPyAnQ08tU1RJTVVMQVRFIFtTUEFDRV0nIDogY29BY3RpdmUgPyAnRklSRSAoQVVUT0lNTVVORSEpJyA6ICdDTy1TVElNVUxBVEUnKVxuICAgICAgLnNldENvbG9yKGNvTWF0Y2ggPyAnIzA0MTQxZCcgOiBjb0FjdGl2ZSA/ICcjZmZmZmZmJyA6ICcjNGE3YTk0Jyk7XG5cbiAgICAvLyBCdXR0b24gMjogQUJPUlQgLyBESVZFUlRcbiAgICBnLmZpbGxTdHlsZShzbG90ICYmICFzbG90LmlzTWF0Y2ggPyAweDZiMTgyYSA6IDB4MWQxNzI5LCAwLjkyKTtcbiAgICBnLmZpbGxSb3VuZGVkUmVjdChMLmJ0bkFib3J0LngsIEwuYnRuQWJvcnQueSwgTC5idG5BYm9ydC53LCBMLmJ0bkFib3J0LmgsIDgpO1xuICAgIGcubGluZVN0eWxlKDEuNiwgc2xvdCAmJiAhc2xvdC5pc01hdGNoID8gMHhmZjVlN2EgOiAweDY2MzY0ZCwgMC45KTtcbiAgICBnLnN0cm9rZVJvdW5kZWRSZWN0KEwuYnRuQWJvcnQueCwgTC5idG5BYm9ydC55LCBMLmJ0bkFib3J0LncsIEwuYnRuQWJvcnQuaCwgOCk7XG4gICAgdGhpcy50ZXh0cy5idG5BYm9ydC5zZXRUZXh0KHNsb3QgPyAnQUJPUlQgQ0hBTUJFUiBbWF0nIDogJ0RJVkVSVCBMQU5FIFtYXScpO1xuXG4gICAgLy8gQnV0dG9uIDM6IEFVVE8tWkFQXG4gICAgY29uc3QgemFwUmVhZHkgPSB0aGlzLmVuZXJneSA+PSBHQU1FX0NPTlNUQU5UUy5aQVBfQ09TVDtcbiAgICBnLmZpbGxTdHlsZSh6YXBSZWFkeSA/IDB4M2IyZjA2IDogMHgwYTFjMjksIDAuOTQpO1xuICAgIGcuZmlsbFJvdW5kZWRSZWN0KEwuYnRuWmFwLngsIEwuYnRuWmFwLnksIEwuYnRuWmFwLncsIEwuYnRuWmFwLmgsIDgpO1xuICAgIGcubGluZVN0eWxlKHphcFJlYWR5ID8gMi4yIDogMS40LCB6YXBSZWFkeSA/IFBBTEVUVEUuZ29sZCA6IDB4MWM0NTVlLCB6YXBSZWFkeSA/IDEgOiAwLjcpO1xuICAgIGcuc3Ryb2tlUm91bmRlZFJlY3QoTC5idG5aYXAueCwgTC5idG5aYXAueSwgTC5idG5aYXAudywgTC5idG5aYXAuaCwgOCk7XG4gICAgdGhpcy50ZXh0cy5idG5aYXBcbiAgICAgIC5zZXRUZXh0KHphcFJlYWR5ID8gJ0FVVE8tWkFQIFJFQURZISBbRV0nIDogYEFVVE8tWkFQICgke01hdGgucm91bmQodGhpcy5lbmVyZ3kpfS81MCUpYClcbiAgICAgIC5zZXRDb2xvcih6YXBSZWFkeSA/IFBBTEVUVEUuZ29sZENzcyA6ICcjNTM4MjljJyk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdGeChmeDogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzKTogdm9pZCB7XG4gICAgLy8gRXhwb25lbnRpYWwgQ2xvbmFsIEV4cGFuc2lvbiB3YXZlc1xuICAgIGZvciAoY29uc3QgY3cgb2YgdGhpcy5jbG9uYWxXYXZlcykge1xuICAgICAgY29uc3QgaGV4ID0gUkVDRVBUT1JfQ09MT1JTW2N3LmNvbG9yXS5oZXg7XG4gICAgICBmb3IgKGNvbnN0IHAgb2YgY3cucGFydGljbGVzKSB7XG4gICAgICAgIGlmICghcC5hbGl2ZSB8fCBjdy5lbGFwc2VkIDwgcC5kZWxheSkgY29udGludWU7XG4gICAgICAgIC8vIEdsb3dpbmcgZGVmZW5kZXIgY2xvbmVcbiAgICAgICAgZnguZmlsbFN0eWxlKGhleCwgMC4yNSk7XG4gICAgICAgIGZ4LmZpbGxDaXJjbGUocC54LCBwLnksIDEzKTtcbiAgICAgICAgZHJhd1JlY2VwdG9yU2hhcGUoZngsIGN3LnNoYXBlLCBjdy5jb2xvciwgcC54LCBwLnksIDgsIHsgZ2xvdzogZmFsc2UgfSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gRWxlY3RyaWMgQXV0by1Db3JyZWN0IFphcCBhcmNzXG4gICAgZm9yIChjb25zdCBhcmMgb2YgdGhpcy56YXBBcmNzKSB7XG4gICAgICBjb25zdCBhID0gYXJjLmxpZmUgLyBhcmMubWF4TGlmZTtcbiAgICAgIGZ4LmxpbmVTdHlsZSg2LCBhcmMuY29sb3IsIDAuMzUgKiBhKTtcbiAgICAgIGZ4LmJlZ2luUGF0aCgpO1xuICAgICAgYXJjLnBvaW50cy5mb3JFYWNoKChwdCwgaSkgPT4gKGkgPT09IDAgPyBmeC5tb3ZlVG8ocHQueCwgcHQueSkgOiBmeC5saW5lVG8ocHQueCwgcHQueSkpKTtcbiAgICAgIGZ4LnN0cm9rZVBhdGgoKTtcblxuICAgICAgZngubGluZVN0eWxlKDIuNSwgMHhmZmZmZmYsIDAuOTUgKiBhKTtcbiAgICAgIGZ4LmJlZ2luUGF0aCgpO1xuICAgICAgYXJjLnBvaW50cy5mb3JFYWNoKChwdCwgaSkgPT4gKGkgPT09IDAgPyBmeC5tb3ZlVG8ocHQueCwgcHQueSkgOiBmeC5saW5lVG8ocHQueCwgcHQueSkpKTtcbiAgICAgIGZ4LnN0cm9rZVBhdGgoKTtcbiAgICB9XG5cbiAgICAvLyBDcmlzcCBwYXJ0aWNsZSBwb3BzXG4gICAgZm9yIChjb25zdCBzIG9mIHRoaXMuc3BhcmtzKSB7XG4gICAgICBjb25zdCBhID0gUGhhc2VyLk1hdGguQ2xhbXAocy5saWZlIC8gcy5tYXhMaWZlLCAwLCAxKTtcbiAgICAgIGZ4LmZpbGxTdHlsZShzLmNvbG9yLCBhKTtcbiAgICAgIGZ4LmZpbGxDaXJjbGUocy54LCBzLnksIHMuc2l6ZSAqIGEpO1xuICAgIH1cblxuICAgIC8vIFNjcmVlbiBmbGFzaCBmZWVkYmFja1xuICAgIGlmICh0aGlzLmZsYXNoQWxwaGEgPiAwLjAxKSB7XG4gICAgICBmeC5maWxsU3R5bGUodGhpcy5mbGFzaENvbG9yLCB0aGlzLmZsYXNoQWxwaGEpO1xuICAgICAgZnguZmlsbFJlY3QoMCwgMCwgdGhpcy5sYXlvdXQudywgdGhpcy5sYXlvdXQuaCk7XG4gICAgfVxuXG4gICAgLy8gRmxvYXRpbmcgc2NvcmUgLyBzdGF0dXMgY2FsbG91dHNcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IHRoaXMuZmxvYXRpbmdUZXh0UG9vbC5sZW5ndGg7IGkrKykge1xuICAgICAgY29uc3QgZnQgPSB0aGlzLmZsb2F0aW5nVGV4dFBvb2xbaV07XG4gICAgICBjb25zdCBpdGVtID0gdGhpcy5jYWxsb3V0c1tpXTtcbiAgICAgIGlmIChpdGVtKSB7XG4gICAgICAgIGNvbnN0IGFscGhhID0gUGhhc2VyLk1hdGguQ2xhbXAoaXRlbS5saWZlIC8gKGl0ZW0ubWF4TGlmZSAqIDAuNDUpLCAwLCAxKTtcbiAgICAgICAgZnQuc2V0VmlzaWJsZSh0cnVlKVxuICAgICAgICAgIC5zZXRUZXh0KGl0ZW0udGV4dClcbiAgICAgICAgICAuc2V0Q29sb3IoaXRlbS5jb2xvcilcbiAgICAgICAgICAuc2V0U2NhbGUoaXRlbS5zY2FsZSlcbiAgICAgICAgICAuc2V0QWxwaGEoYWxwaGEpXG4gICAgICAgICAgLnNldFBvc2l0aW9uKGl0ZW0ueCwgaXRlbS55KTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGZ0LnNldFZpc2libGUoZmFsc2UpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIFdhdmUgYmFubmVyXG4gICAgaWYgKHRoaXMud2F2ZUJhbm5lclRpbWVyID4gMCAmJiB0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnKSB7XG4gICAgICBjb25zdCBhID0gUGhhc2VyLk1hdGguQ2xhbXAodGhpcy53YXZlQmFubmVyVGltZXIgKiAxLjUsIDAsIDEpO1xuICAgICAgdGhpcy50ZXh0cy53YXZlQmFubmVyLnNldFZpc2libGUodHJ1ZSkuc2V0VGV4dCh0aGlzLndhdmVCYW5uZXJUZXh0KS5zZXRBbHBoYShhKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy50ZXh0cy53YXZlQmFubmVyLnNldFZpc2libGUoZmFsc2UpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZHJhd092ZXJsYXlzKG92OiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3MpOiB2b2lkIHtcbiAgICBjb25zdCBMID0gdGhpcy5sYXlvdXQ7XG4gICAgY29uc3Qgc2hvd1RpdGxlID0gdGhpcy5zY3JlZW4gPT09ICd0aXRsZSc7XG4gICAgY29uc3Qgc2hvd01vZGFsID0gdGhpcy5zY3JlZW4gPT09ICdnYW1lb3ZlcicgfHwgdGhpcy5zY3JlZW4gPT09ICd2aWN0b3J5JztcblxuICAgIC8vIFRvZ2dsZSB2aXNpYmlsaXR5IG9mIHRpdGxlIHZzIG1vZGFsIHRleHRzXG4gICAgdGhpcy50ZXh0cy50aXRsZU1haW4uc2V0VmlzaWJsZShzaG93VGl0bGUpO1xuICAgIHRoaXMudGV4dHMudGl0bGVTdWIuc2V0VmlzaWJsZShzaG93VGl0bGUpO1xuICAgIHRoaXMudGV4dHMudGl0bGVTdGVwcy5zZXRWaXNpYmxlKHNob3dUaXRsZSk7XG4gICAgdGhpcy50ZXh0cy50aXRsZUhpbnQuc2V0VmlzaWJsZShzaG93VGl0bGUpO1xuICAgIHRoaXMudGV4dHMudGl0bGVCZXN0LnNldFZpc2libGUoc2hvd1RpdGxlICYmIHRoaXMuYmVzdFNjb3JlID4gMCk7XG4gICAgdGhpcy50ZXh0cy50aXRsZUN0YS5zZXRWaXNpYmxlKHNob3dUaXRsZSk7XG5cbiAgICB0aGlzLnRleHRzLm1vZGFsVGl0bGUuc2V0VmlzaWJsZShzaG93TW9kYWwpO1xuICAgIHRoaXMudGV4dHMubW9kYWxTdWIuc2V0VmlzaWJsZShzaG93TW9kYWwpO1xuICAgIHRoaXMudGV4dHMubW9kYWxTdGF0cy5zZXRWaXNpYmxlKHNob3dNb2RhbCk7XG4gICAgdGhpcy50ZXh0cy5tb2RhbEN0YS5zZXRWaXNpYmxlKHNob3dNb2RhbCk7XG5cbiAgICBpZiAoc2hvd1RpdGxlKSB7XG4gICAgICAvLyBUcmFuc2x1Y2VudCBiYWNrZHJvcCBzY3JpbSBzbyBsaXZlIGx5bXBoIG5vZGUgY29udmV5b3JzIHJlbWFpbiB2aXNpYmxlIGJlaGluZCB0aXRsZVxuICAgICAgb3YuZmlsbFN0eWxlKDB4MDMwYzE0LCAwLjc4KTtcbiAgICAgIG92LmZpbGxSZWN0KDAsIDAsIEwudywgTC5oKTtcblxuICAgICAgLy8gRGVjb3JhdGl2ZSBuZW9uIHJlY2VwdG9yIHNob3djYXNlIGVtYmxlbXMgZmxhbmtpbmcgc3VidGl0bGVcbiAgICAgIGNvbnN0IGRlbW9ZID0gTC5oICogMC40MjtcbiAgICAgIGNvbnN0IHNoYXBlczogQXJyYXk8eyBzOiBSZWNlcHRvclNoYXBlOyBjOiBSZWNlcHRvckNvbG9yIH0+ID0gW1xuICAgICAgICB7IHM6ICd0cmlhbmdsZScsIGM6ICdjeWFuJyB9LFxuICAgICAgICB7IHM6ICdoZXhhZ29uJywgYzogJ21hZ2VudGEnIH0sXG4gICAgICAgIHsgczogJ2RpYW1vbmQnLCBjOiAnbGltZScgfSxcbiAgICAgICAgeyBzOiAnY3Jlc2NlbnQnLCBjOiAnYW1iZXInIH0sXG4gICAgICAgIHsgczogJ3N0YXInLCBjOiAnY3lhbicgfSxcbiAgICAgIF07XG4gICAgICBjb25zdCBzcGFjaW5nID0gTWF0aC5taW4oNjIsIEwudyAqIDAuMTEpO1xuICAgICAgY29uc3Qgc3RhcnRYID0gTC53IC8gMiAtICgoc2hhcGVzLmxlbmd0aCAtIDEpICogc3BhY2luZykgLyAyO1xuICAgICAgc2hhcGVzLmZvckVhY2goKGl0ZW0sIGlkeCkgPT4ge1xuICAgICAgICBkcmF3UmVjZXB0b3JTaGFwZShcbiAgICAgICAgICBvdixcbiAgICAgICAgICBpdGVtLnMsXG4gICAgICAgICAgaXRlbS5jLFxuICAgICAgICAgIHN0YXJ0WCArIGlkeCAqIHNwYWNpbmcsXG4gICAgICAgICAgZGVtb1ksXG4gICAgICAgICAgTC5jb21wYWN0ID8gMTIgOiAxNixcbiAgICAgICAgICB7IHJvdGF0aW9uOiBNYXRoLnNpbih0aGlzLmVsYXBzZWRTZWMgKiAxLjQgKyBpZHgpICogMC4xNSB9XG4gICAgICAgICk7XG4gICAgICB9KTtcblxuICAgICAgaWYgKHRoaXMuYmVzdFNjb3JlID4gMCkge1xuICAgICAgICB0aGlzLnRleHRzLnRpdGxlQmVzdC5zZXRUZXh0KGBCRVNUIFNDT1JFOiAke3RoaXMuYmVzdFNjb3JlfSAgIFx1MjAyMiAgIEhJR0hFU1QgV0FWRTogJHt0aGlzLmJlc3RXYXZlfWApO1xuICAgICAgfVxuXG4gICAgICAvLyBHbG93aW5nIFN0YXJ0IENUQSBidXR0b25cbiAgICAgIGNvbnN0IHIgPSB0aGlzLnRpdGxlQ3RhUmVjdDtcbiAgICAgIGNvbnN0IHB1bHNlID0gMC45MiArIDAuMDggKiBNYXRoLnNpbih0aGlzLmVsYXBzZWRTZWMgKiA1KTtcbiAgICAgIG92LmZpbGxTdHlsZSgweDAwZjVmZiwgcHVsc2UpO1xuICAgICAgb3YuZmlsbFJvdW5kZWRSZWN0KHIueCwgci55LCByLncsIHIuaCwgMTIpO1xuICAgICAgb3YubGluZVN0eWxlKDIuNSwgMHhmZmZmZmYsIDAuOSk7XG4gICAgICBvdi5zdHJva2VSb3VuZGVkUmVjdChyLngsIHIueSwgci53LCByLmgsIDEyKTtcbiAgICB9IGVsc2UgaWYgKHNob3dNb2RhbCkge1xuICAgICAgb3YuZmlsbFN0eWxlKDB4MDMwYzE0LCAwLjg2KTtcbiAgICAgIG92LmZpbGxSZWN0KDAsIDAsIEwudywgTC5oKTtcblxuICAgICAgY29uc3QgaXNXaW4gPSB0aGlzLnNjcmVlbiA9PT0gJ3ZpY3RvcnknO1xuICAgICAgY29uc3QgY2FyZFcgPSBNYXRoLm1pbig1NDAsIEwudyAqIDAuODgpO1xuICAgICAgY29uc3QgY2FyZEggPSBNYXRoLm1pbigzNDAsIEwuaCAqIDAuNzgpO1xuICAgICAgY29uc3QgY2FyZFggPSAoTC53IC0gY2FyZFcpIC8gMjtcbiAgICAgIGNvbnN0IGNhcmRZID0gKEwuaCAtIGNhcmRIKSAvIDI7XG4gICAgICBvdi5maWxsU3R5bGUoMHgwNzFhMjksIDAuOTUpO1xuICAgICAgb3YuZmlsbFJvdW5kZWRSZWN0KGNhcmRYLCBjYXJkWSwgY2FyZFcsIGNhcmRILCAxNik7XG4gICAgICBvdi5saW5lU3R5bGUoMi41LCBpc1dpbiA/IFBBTEVUVEUuc3VjY2VzcyA6IFBBTEVUVEUuZGFuZ2VyLCAwLjk1KTtcbiAgICAgIG92LnN0cm9rZVJvdW5kZWRSZWN0KGNhcmRYLCBjYXJkWSwgY2FyZFcsIGNhcmRILCAxNik7XG5cbiAgICAgIGNvbnN0IGFjYyA9XG4gICAgICAgIHRoaXMubWF0Y2hlc0F0dGVtcHRlZCA+IDBcbiAgICAgICAgICA/IE1hdGgucm91bmQoKHRoaXMubWF0Y2hlc0NvcnJlY3QgLyB0aGlzLm1hdGNoZXNBdHRlbXB0ZWQpICogMTAwKVxuICAgICAgICAgIDogMTAwO1xuXG4gICAgICB0aGlzLnRleHRzLm1vZGFsVGl0bGVcbiAgICAgICAgLnNldFRleHQoaXNXaW4gPyAnSE9TVCBQUk9URUNURUQhJyA6ICdJTU1VTkUgQlJFQUNIJylcbiAgICAgICAgLnNldENvbG9yKGlzV2luID8gUEFMRVRURS5zdWNjZXNzQ3NzIDogUEFMRVRURS5kYW5nZXJDc3MpO1xuICAgICAgdGhpcy50ZXh0cy5tb2RhbFN1Yi5zZXRUZXh0KFxuICAgICAgICBpc1dpblxuICAgICAgICAgID8gJ0FMTCA1IFBBVEhPR0VOIFdBVkVTIE5FVVRSQUxJWkVEIEJZIENMT05BTCBFWFBBTlNJT04nXG4gICAgICAgICAgOiAnSE9TVCBJTlRFR1JJVFkgREVQTEVURUQgXHUyMDE0IFJFQ0FMSUJSQVRFIFJFQ0VQVE9SIFNPUlRJTkcnXG4gICAgICApO1xuICAgICAgdGhpcy50ZXh0cy5tb2RhbFN0YXRzLnNldFRleHQoXG4gICAgICAgIGBGSU5BTCBTQ09SRTogJHt0aGlzLnNjb3JlfSAgICBcdTIwMjIgICAgQkVTVDogJHt0aGlzLmJlc3RTY29yZX1cXG5gICtcbiAgICAgICAgICBgV0FWRTogJHt0aGlzLndhdmVJbmRleCArIDF9LyR7V0FWRV9DT05GSUdTLmxlbmd0aH0gICAgXHUyMDIyICAgIENMT05FUyBERVBMT1lFRDogJHt0aGlzLmNsb25lc0xhdW5jaGVkfSAgICBcdTIwMjIgICAgQUNDVVJBQ1k6ICR7YWNjfSVgXG4gICAgICApO1xuXG4gICAgICBjb25zdCByID0gdGhpcy5tb2RhbEN0YVJlY3Q7XG4gICAgICBvdi5maWxsU3R5bGUoaXNXaW4gPyBQQUxFVFRFLnN1Y2Nlc3MgOiAweDAwZjVmZiwgMC45Nik7XG4gICAgICBvdi5maWxsUm91bmRlZFJlY3Qoci54LCByLnksIHIudywgci5oLCAxMik7XG4gICAgICBvdi5saW5lU3R5bGUoMiwgMHhmZmZmZmYsIDAuOSk7XG4gICAgICBvdi5zdHJva2VSb3VuZGVkUmVjdChyLngsIHIueSwgci53LCByLmgsIDEyKTtcbiAgICB9IGVsc2UgaWYgKHRoaXMucGF1c2VkKSB7XG4gICAgICBvdi5maWxsU3R5bGUoMHgwMzBjMTQsIDAuNjUpO1xuICAgICAgb3YuZmlsbFJlY3QoMCwgMCwgTC53LCBMLmgpO1xuICAgICAgdGhpcy50ZXh0cy53YXZlQmFubmVyLnNldFZpc2libGUodHJ1ZSkuc2V0VGV4dCgnUEFVU0VEICBcdTIwMTQgIENMSUNLIE9SIFBSRVNTIFAgVE8gUkVTVU1FJykuc2V0QWxwaGEoMSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBnZXRTbmFwc2hvdCgpOiBHYW1lU3RhdGVTbmFwc2hvdCB7XG4gICAgY29uc3QgY2ZnID0gdGhpcy5jdXJyZW50V2F2ZUNvbmZpZygpO1xuICAgIGNvbnN0IGxhbmUgPSB0aGlzLmxheW91dC5sYW5lc1t0aGlzLnNlbGVjdGVkTGFuZV0gPz8gdGhpcy5sYXlvdXQubGFuZXNbMF07XG4gICAgcmV0dXJuIHtcbiAgICAgIHNjcmVlbjogdGhpcy5zY3JlZW4sXG4gICAgICBzY29yZTogdGhpcy5zY29yZSxcbiAgICAgIGJlc3RTY29yZTogdGhpcy5iZXN0U2NvcmUsXG4gICAgICBsaXZlczogTWF0aC5jZWlsKHRoaXMuaW50ZWdyaXR5IC8gMjApLFxuICAgICAgaW50ZWdyaXR5OiB0aGlzLmludGVncml0eSxcbiAgICAgIHdhdmU6IGNmZy53YXZlLFxuICAgICAgbWF4V2F2ZXM6IFdBVkVfQ09ORklHUy5sZW5ndGgsXG4gICAgICB3YXZlQ2xlYXJzOiB0aGlzLndhdmVDbGVhcnMsXG4gICAgICB3YXZlVGFyZ2V0OiBjZmcudGFyZ2V0Q2xlYXJzLFxuICAgICAgZW5lcmd5OiB0aGlzLmVuZXJneSxcbiAgICAgIGNvbWJvOiB0aGlzLmNvbWJvLFxuICAgICAgY2xvbmVzTGF1bmNoZWQ6IHRoaXMuY2xvbmVzTGF1bmNoZWQsXG4gICAgICBwYXVzZWQ6IHRoaXMucGF1c2VkLFxuICAgICAgbXV0ZWQ6IGdhbWVBdWRpby5pc011dGVkKCksXG4gICAgICBjaGFtYmVyTG9ja2VkOiBCb29sZWFuKHRoaXMuY2hhbWJlciksXG4gICAgICBjaGFtYmVyTWF0Y2g6IEJvb2xlYW4odGhpcy5jaGFtYmVyPy5pc01hdGNoKSxcbiAgICAgIHNlbGVjdGVkTGFuZTogdGhpcy5zZWxlY3RlZExhbmUsXG4gICAgICBhY3RpdmVCbHVlcHJpbnQ6IHRoaXMuYWN0aXZlQmx1ZXByaW50XG4gICAgICAgID8ge1xuICAgICAgICAgICAgc2hhcGU6IHRoaXMuYWN0aXZlQmx1ZXByaW50LnJlY2VwdG9yLnNoYXBlLFxuICAgICAgICAgICAgY29sb3I6IHRoaXMuYWN0aXZlQmx1ZXByaW50LnJlY2VwdG9yLmNvbG9yLFxuICAgICAgICAgICAgbmFtZTogdGhpcy5hY3RpdmVCbHVlcHJpbnQubmFtZSxcbiAgICAgICAgICB9XG4gICAgICAgIDogbnVsbCxcbiAgICAgIHBsYXllcjoge1xuICAgICAgICB4OiBsYW5lID8gTWF0aC5yb3VuZChsYW5lLmdhdGVYKSA6IDAsXG4gICAgICAgIHk6IGxhbmUgPyBNYXRoLnJvdW5kKGxhbmUuY2VudGVyWSkgOiAwLFxuICAgICAgICBsYW5lOiB0aGlzLnNlbGVjdGVkTGFuZSxcbiAgICAgIH0sXG4gICAgfTtcbiAgfVxuXG4gIHByaXZhdGUgc3luY1dpbmRvd1N0YXRlKCk6IHZvaWQge1xuICAgIGlmICh3aW5kb3cuZ2FtZSkge1xuICAgICAgd2luZG93LmdhbWUuc3RhdGUgPSB0aGlzLmdldFNuYXBzaG90KCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSByZWdpc3RlcldpbmRvd0hhbmRsZSgpOiB2b2lkIHtcbiAgICBjb25zdCBzZWxmID0gdGhpcztcbiAgICB3aW5kb3cuZ2FtZSA9IHtcbiAgICAgIHN0YXRlOiB0aGlzLmdldFNuYXBzaG90KCksXG4gICAgICBzaW0oc2Vjb25kczogbnVtYmVyKSB7XG4gICAgICAgIGNvbnN0IHN0ZXBzID0gTWF0aC5tYXgoMSwgTWF0aC5yb3VuZChzZWNvbmRzICogNjApKTtcbiAgICAgICAgY29uc3QgZHQgPSBzZWNvbmRzIC8gc3RlcHM7XG4gICAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgc3RlcHM7IGkrKykge1xuICAgICAgICAgIHNlbGYuc3RlcFNpbXVsYXRpb24oZHQpO1xuICAgICAgICB9XG4gICAgICAgIHNlbGYucmVuZGVyRnJhbWUoKTtcbiAgICAgICAgc2VsZi5zeW5jV2luZG93U3RhdGUoKTtcbiAgICAgIH0sXG4gICAgICBwYXVzZSgpIHtcbiAgICAgICAgc2VsZi5wYXVzZWQgPSB0cnVlO1xuICAgICAgICBzZWxmLnN5bmNXaW5kb3dTdGF0ZSgpO1xuICAgICAgfSxcbiAgICAgIHJlc3VtZSgpIHtcbiAgICAgICAgc2VsZi5wYXVzZWQgPSBmYWxzZTtcbiAgICAgICAgc2VsZi5zeW5jV2luZG93U3RhdGUoKTtcbiAgICAgIH0sXG4gICAgICBzdGFydEdhbWUoKSB7XG4gICAgICAgIHNlbGYuc3RhcnROZXdSdW4oKTtcbiAgICAgIH0sXG4gICAgICByZXN0YXJ0R2FtZSgpIHtcbiAgICAgICAgc2VsZi5zdGFydE5ld1J1bigpO1xuICAgICAgfSxcbiAgICAgIHRyaWdnZXJaYXAoKSB7XG4gICAgICAgIHJldHVybiBzZWxmLnRyaWdnZXJBdXRvQ29ycmVjdFphcCgpO1xuICAgICAgfSxcbiAgICAgIHNlbGVjdE1hdGNoaW5nQ2VsbCgpIHtcbiAgICAgICAgaWYgKCFzZWxmLmFjdGl2ZUJsdWVwcmludCkgcmV0dXJuIGZhbHNlO1xuICAgICAgICBjb25zdCBtYXRjaCA9IHNlbGYuY2VsbHMuZmluZCgoYykgPT5cbiAgICAgICAgICBzZWxmLnJlY2VwdG9yc01hdGNoKGMucmVjZXB0b3IsIHNlbGYuYWN0aXZlQmx1ZXByaW50IS5yZWNlcHRvcilcbiAgICAgICAgKTtcbiAgICAgICAgaWYgKCFtYXRjaCkgcmV0dXJuIGZhbHNlO1xuICAgICAgICByZXR1cm4gc2VsZi5zZWxlY3RDZWxsRm9yQ2hhbWJlcihtYXRjaCk7XG4gICAgICB9LFxuICAgICAgY29uZmlybUNvU3RpbXVsYXRpb24oKSB7XG4gICAgICAgIHJldHVybiBzZWxmLmNvbmZpcm1Db1N0aW11bGF0aW9uKCk7XG4gICAgICB9LFxuICAgIH07XG4gIH1cbn1cbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgUGxhdGZvcm0gc3RvcmFnZSwgYXV0by1zYXZlLCBhbmQgdG91Y2gtZ2FtZXBhZCBoZWxwZXJzIGZvclxuICogUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogV3JhcHMgYHdpbmRvdy5waWxsb3dmb3J0Py5zdG9yYWdlYCAod2l0aCBhIHNhZmUgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2sgZm9yXG4gKiBsb2NhbCBwbGF5dGVzdHMgYW5kIHN0YW5kYWxvbmUgcHJldmlld3MpIGFuZCBgd2luZG93LnBpbGxvd2ZvcnQ/LmdhbWVwYWRgXG4gKiBzbyBnYW1lcyBkbyBub3QgbmVlZCB0byByZS1pbXBsZW1lbnQgcGVyc2lzdGVuY2UgcGx1bWJpbmcgb3IgcmVhZCBTREsgYC5kLnRzYFxuICogZmlsZXMgb24gZXZlcnkgYnVpbGQuXG4gKi9cblxuLyoqIEEgdG91Y2gtZ2FtZXBhZCBidXR0b24gc3BlYyBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IHR5cGUgR2FtZXBhZEJ1dHRvbiA9IHRydWUgfCBzdHJpbmcgfCB7bGFiZWw6IHN0cmluZzsga2V5OiBzdHJpbmd9O1xuXG4vKiogVG91Y2gtZ2FtZXBhZCBjb250cm9sIGxheW91dCBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBHYW1lcGFkQ29udHJvbHMge1xuICBkcGFkPzogdHJ1ZSB8ICdhcnJvd3MnIHwgJ3dhc2QnO1xuICBhPzogR2FtZXBhZEJ1dHRvbjtcbiAgYj86IEdhbWVwYWRCdXR0b247XG4gIHg/OiBHYW1lcGFkQnV0dG9uO1xuICB5PzogR2FtZXBhZEJ1dHRvbjtcbiAgbG9vaz86IChkeDogbnVtYmVyLCBkeTogbnVtYmVyKSA9PiB2b2lkO1xuICB6b29tPzogdHJ1ZTtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHJlZ2lzdGVyQXV0b1NhdmUoKSwgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvc3RvcmFnZS5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXV0b1NhdmVPcHRpb25zIHtcbiAgLyoqIFBlcmlvZGljIHNhdmUgaW50ZXJ2YWwgaW4gbXMgKGRlZmF1bHQgMTAwMDAsIG1pbiAxMDAwOyAwIGRpc2FibGVzKS4gKi9cbiAgaW50ZXJ2YWxNcz86IG51bWJlcjtcbiAgLyoqIFdoZW4gc2V0LCBwZXJzaXN0cyB0aGUgY2FsbGJhY2sncyByZXR1cm4gdmFsdWUgdW5kZXIgdGhpcyBzaW5nbGUga2V5LiAqL1xuICBrZXk/OiBzdHJpbmc7XG59XG5cbi8qKiBDYWxsYmFjayBwYXNzZWQgdG8gcmVnaXN0ZXJBdXRvU2F2ZSgpLiAqL1xuZXhwb3J0IHR5cGUgQXV0b1NhdmVDYWxsYmFjayA9IChcbiAgcmVhc29uOiBzdHJpbmcsXG4pID0+XG4gIHwgUmVjb3JkPHN0cmluZywgdW5rbm93bj5cbiAgfCB1bmtub3duXG4gIHwgdm9pZFxuICB8IFByb21pc2U8UmVjb3JkPHN0cmluZywgdW5rbm93bj4gfCB1bmtub3duIHwgdm9pZD47XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0U3RvcmFnZSB7XG4gIGdldDxUID0gdW5rbm93bj4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZT86IFQpOiBQcm9taXNlPFQgfCBudWxsPjtcbiAgc2V0PFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD47XG4gIGRlbGV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD47XG4gIG9uQXV0b1NhdmUoY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssIG9wdGlvbnM/OiBBdXRvU2F2ZU9wdGlvbnMpOiAoKSA9PiB2b2lkO1xufVxuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydEdsb2JhbCB7XG4gIHN0b3JhZ2U/OiBQaWxsb3dmb3J0U3RvcmFnZTtcbiAgZ2FtZXBhZD86IHtcbiAgICBzZXRDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQ7XG4gIH07XG59XG5cbi8qKlxuICogTWF4IHRpbWUgKG1zKSB0byB3YWl0IGZvciB0aGUgcGFyZW50LWZyYW1lIHN0b3JhZ2UgYnJpZGdlIGJlZm9yZSBmYWxsaW5nIGJhY2tcbiAqIHRvIGBsb2NhbFN0b3JhZ2VgLiBQcmV2ZW50cyAxNXMgZnJlZXplcyB3aGVuIGEgZ2FtZSBpcyBlbWJlZGRlZCBpbiBhbiBpZnJhbWVcbiAqIHdpdGhvdXQgUGlsbG93Zm9ydCdzIHN0b3JhZ2UgaG9zdCAoZS5nLiBaaXBsaW5lIFN4UyBvciBDcm93ZFBpeCkuXG4gKi9cbmNvbnN0IEhPU1RfU1RPUkFHRV9USU1FT1VUX01TID0gMjAwMDtcblxuLyoqIFN0b3JhZ2UgaW5zdGFuY2VzIHRoYXQgdGltZWQgb3V0IHdpdGggbm8gaG9zdCByZXNwb25kZXIgKGNpcmN1aXQgYnJlYWtlcikuICovXG5jb25zdCB0aW1lZE91dFN0b3JhZ2VzID0gbmV3IFdlYWtTZXQ8UGlsbG93Zm9ydFN0b3JhZ2U+KCk7XG5cbmZ1bmN0aW9uIGdldFBpbGxvd2ZvcnQoKTogUGlsbG93Zm9ydEdsb2JhbCB8IHVuZGVmaW5lZCB7XG4gIHJldHVybiAoZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9KS5waWxsb3dmb3J0O1xufVxuXG5mdW5jdGlvbiBjYWxsSG9zdFN0b3JhZ2U8VD4oXG4gIHN0b3JhZ2U6IFBpbGxvd2ZvcnRTdG9yYWdlLFxuICBmbjogKCkgPT4gUHJvbWlzZTxUPixcbik6IFByb21pc2U8VD4ge1xuICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gUHJvbWlzZS5yZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICB9XG4gIHJldHVybiBuZXcgUHJvbWlzZTxUPigocmVzb2x2ZSwgcmVqZWN0KSA9PiB7XG4gICAgbGV0IHNldHRsZWQgPSBmYWxzZTtcbiAgICBjb25zdCB0aW1lciA9IHNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgaWYgKHNldHRsZWQpIHJldHVybjtcbiAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgdGltZWRPdXRTdG9yYWdlcy5hZGQoc3RvcmFnZSk7XG4gICAgICBjb25zb2xlLndhcm4oXG4gICAgICAgICdbd2ViLWtpdF0gaG9zdCBzdG9yYWdlIHRpbWVkIG91dDsgZmFsbGluZyBiYWNrIHRvIGxvY2FsU3RvcmFnZSBmb3IgdGhpcyBzZXNzaW9uLicsXG4gICAgICApO1xuICAgICAgcmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgICB9LCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyk7XG5cbiAgICBQcm9taXNlLnJlc29sdmUoKVxuICAgICAgLnRoZW4oZm4pXG4gICAgICAudGhlbihcbiAgICAgICAgKHZhbHVlKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVzb2x2ZSh2YWx1ZSk7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgICAoZXJyKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVqZWN0KGVycik7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgKTtcbiAgfSk7XG59XG5cbmZ1bmN0aW9uIHJlYWRMb2NhbFN0b3JhZ2U8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFQge1xuICB0cnkge1xuICAgIGNvbnN0IHJhdyA9IGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5nZXRJdGVtKGtleSk7XG4gICAgaWYgKHJhdyA9PT0gbnVsbCB8fCByYXcgPT09IHVuZGVmaW5lZCkgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgICByZXR1cm4gSlNPTi5wYXJzZShyYXcpIGFzIFQ7XG4gIH0gY2F0Y2gge1xuICAgIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gIH1cbn1cblxuZnVuY3Rpb24gd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5OiBzdHJpbmcsIHZhbHVlOiB1bmtub3duKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgaWYgKHZhbHVlID09PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGNvbnN0IHNlcmlhbGl6ZWQgPSBKU09OLnN0cmluZ2lmeSh2YWx1ZSk7XG4gICAgaWYgKHNlcmlhbGl6ZWQgIT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnNldEl0ZW0oa2V5LCBzZXJpYWxpemVkKTtcbiAgICB9XG4gIH0gY2F0Y2gge1xuICAgIC8vIE9wYXF1ZSBibG9iOiBpZnJhbWVzIGFuZCBxdW90YSBlcnJvcnMgdGhyb3c7IGlnbm9yZSBzYWZlbHkuXG4gIH1cbn1cblxuLyoqXG4gKiBSZWFkcyBwZXJzaXN0ZWQgSlNPTiBmb3IgYGtleWAsIGZhbGxpbmcgYmFjayB0byBgbG9jYWxTdG9yYWdlYCBhbmQgdGhlblxuICogYGRlZmF1bHRWYWx1ZWAgd2hlbiBtaXNzaW5nIG9yIHVucmVhZGFibGUuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBsb2FkU3RhdGU8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZ2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IHZhbHVlID0gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+XG4gICAgICAgIHN0b3JhZ2UuZ2V0PFQ+KGtleSwgZGVmYXVsdFZhbHVlKSxcbiAgICAgICk7XG4gICAgICByZXR1cm4gdmFsdWUgPT09IG51bGwgfHwgdmFsdWUgPT09IHVuZGVmaW5lZCA/IGRlZmF1bHRWYWx1ZSA6IHZhbHVlO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgcmV0dXJuIHJlYWRMb2NhbFN0b3JhZ2Uoa2V5LCBkZWZhdWx0VmFsdWUpO1xufVxuXG4vKipcbiAqIFBlcnNpc3RzIEpTT04tc2VyaWFsaXphYmxlIGB2YWx1ZWAgdW5kZXIgYGtleWAgdmlhIHBsYXRmb3JtIHN0b3JhZ2UsIGZhbGxpbmdcbiAqIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAuIE5ldmVyIHRocm93cyBvbiBzdG9yYWdlIHVuYXZhaWxhYmlsaXR5LlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gc2F2ZVN0YXRlPFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uc2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIHJldHVybiBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5zZXQoa2V5LCB2YWx1ZSkpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5LCB2YWx1ZSk7XG4gIHJldHVybiB2YWx1ZTtcbn1cblxuLyoqIERlbGV0ZXMgYGtleWAgZnJvbSBwbGF0Zm9ybSBzdG9yYWdlIChvciBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjaykuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gZGVsZXRlU3RhdGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmRlbGV0ZSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5kZWxldGUoa2V5KSk7XG4gICAgICByZXR1cm47XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB0cnkge1xuICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpbiBvcGFxdWUgaWZyYW1lcy5cbiAgfVxufVxuXG5mdW5jdGlvbiBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiB2b2lkIHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIHdyaXRlTG9jYWxTdG9yYWdlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBmb3IgKGNvbnN0IFtrLCB2XSBvZiBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KSkge1xuICAgICAgaWYgKHYgIT09IHVuZGVmaW5lZCkgd3JpdGVMb2NhbFN0b3JhZ2Uoaywgdik7XG4gICAgfVxuICB9XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogUHJvbWlzZTx2b2lkPiB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICBhd2FpdCBzYXZlU3RhdGUob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPilcbiAgICAgICAgLmZpbHRlcigoWywgdl0pID0+IHYgIT09IHVuZGVmaW5lZClcbiAgICAgICAgLm1hcCgoW2ssIHZdKSA9PiBzYXZlU3RhdGUoaywgdikpLFxuICAgICk7XG4gIH1cbn1cblxuLyoqXG4gKiBSZWdpc3RlcnMgYW4gYXV0by1zYXZlIGNhbGxiYWNrIHVzaW5nIGBwaWxsb3dmb3J0LnN0b3JhZ2Uub25BdXRvU2F2ZWAgd2hlblxuICogYXZhaWxhYmxlLCBvciBmYWxscyBiYWNrIHRvIGB2aXNpYmlsaXR5Y2hhbmdlYCwgYHBhZ2VoaWRlYCwgYW5kIGEgcGVyaW9kaWNcbiAqIHRpbWVyIHdyaXRpbmcgdGhyb3VnaCBgc2F2ZVN0YXRlYC4gUmV0dXJucyBgdW5zdWJzY3JpYmUoKWAuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiByZWdpc3RlckF1dG9TYXZlKFxuICBjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjayxcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zID0ge30sXG4pOiAoKSA9PiB2b2lkIHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/Lm9uQXV0b1NhdmUgJiYgIXRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIHN0b3JhZ2Uub25BdXRvU2F2ZShhc3luYyAocmVhc29uKSA9PiB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgICAgIHJldHVybiB1bmRlZmluZWQ7XG4gICAgICB9XG4gICAgICAvLyBNaXJyb3IgdG8gbG9jYWxTdG9yYWdlIChjYXVnaHQgbm8tb3AgaW4gcmVhbCBQaWxsb3dmb3J0IGdhbWUgaWZyYW1lcylcbiAgICAgIC8vIHNvIGhvc3RsZXNzIGlmcmFtZXMgc3RpbGwgcGVyc2lzdCBpZiBubyBlYXJsaWVyIHJlYWQgdGltZWQgb3V0LCB3aGlsZVxuICAgICAgLy8gcmV0dXJuaW5nIGBkYXRhYCBwcmVzZXJ2ZXMgc3RvcmFnZS5qcydzIHNldEJhdGNoICsgZmx1c2hJbW1lZGlhdGUuXG4gICAgICBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKGRhdGEsIG9wdGlvbnMpO1xuICAgICAgcmV0dXJuIGRhdGE7XG4gICAgfSwgb3B0aW9ucyk7XG4gIH1cblxuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgY29uc3QgcnVuID0gYXN5bmMgKHJlYXNvbjogc3RyaW5nKSA9PiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgIH0gY2F0Y2ggKGVycm9yKSB7XG4gICAgICBjb25zb2xlLmVycm9yKCdbd2ViLWtpdF0gYXV0by1zYXZlOicsIGVycm9yKTtcbiAgICB9XG4gIH07XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IGxpc3RlbmVyT3B0cyA9IHtzaWduYWw6IGFib3J0LnNpZ25hbH07XG4gIGNvbnN0IGRvYyA9IChnbG9iYWxUaGlzIGFzIHtkb2N1bWVudD86IERvY3VtZW50fSkuZG9jdW1lbnQ7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGRvYz8uYWRkRXZlbnRMaXN0ZW5lcihcbiAgICAndmlzaWJpbGl0eWNoYW5nZScsXG4gICAgKCkgPT4ge1xuICAgICAgaWYgKGRvYz8udmlzaWJpbGl0eVN0YXRlID09PSAnaGlkZGVuJykgdm9pZCBydW4oJ3Zpc2liaWxpdHljaGFuZ2UnKTtcbiAgICB9LFxuICAgIGxpc3RlbmVyT3B0cyxcbiAgKTtcbiAgd2luPy5hZGRFdmVudExpc3RlbmVyKCdwYWdlaGlkZScsICgpID0+IHZvaWQgcnVuKCdwYWdlaGlkZScpLCBsaXN0ZW5lck9wdHMpO1xuXG4gIGNvbnN0IHJhd0ludGVydmFsID0gb3B0aW9ucy5pbnRlcnZhbE1zID8/IDEwMDAwO1xuICBsZXQgdGltZXI6IFJldHVyblR5cGU8dHlwZW9mIHNldEludGVydmFsPiB8IG51bGwgPSBudWxsO1xuICBpZiAoTnVtYmVyLmlzRmluaXRlKHJhd0ludGVydmFsKSAmJiByYXdJbnRlcnZhbCA+IDApIHtcbiAgICBjb25zdCBjbGFtcGVkTXMgPSBNYXRoLm1heCgxMDAwLCByYXdJbnRlcnZhbCk7XG4gICAgdGltZXIgPSBzZXRJbnRlcnZhbCgoKSA9PiB2b2lkIHJ1bignaW50ZXJ2YWwnKSwgY2xhbXBlZE1zKTtcbiAgfVxuXG4gIHJldHVybiAoKSA9PiB7XG4gICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgIGFib3J0LmFib3J0KCk7XG4gICAgaWYgKHRpbWVyICE9PSBudWxsKSBjbGVhckludGVydmFsKHRpbWVyKTtcbiAgfTtcbn1cblxuLyoqXG4gKiBTaG93cyBvciB1cGRhdGVzIHRvdWNoIGNvbnRyb2xzIG9uIHBob25lcywgb3IgaGlkZXMgdGhlbSB3aGVuIGBudWxsYC5cbiAqIFNhZmUgbm8tb3Agd2hlbiB0aGUgdG91Y2gtZ2FtZXBhZCBzY3JpcHQgaXMgbm90IGxvYWRlZC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHNldFRvdWNoQ29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICAoXG4gICAgICBnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH1cbiAgICApLnBpbGxvd2ZvcnQ/LmdhbWVwYWQ/LnNldENvbnRyb2xzKGNvbnRyb2xzKTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGlmIHRvdWNoLWdhbWVwYWQgaG9zdCBzY3JpcHQgaXMgdW5hdmFpbGFibGUuXG4gIH1cbn1cbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgRW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBwbHVtYmluZyBmb3IgUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogSGFuZGxlcyBmaXJzdC1nZXN0dXJlIEF1ZGlvQ29udGV4dCB1bmxvY2ssIGlmcmFtZS1zYWZlIGBmZXRjaChzdHJpbmcpYCBhdWRpb1xuICogbG9hZGluZywgbG9vcGluZyBCR00gd2l0aCBjcm9zc2ZhZGUvc3RvcCwgcmF0ZS1saW1pdGVkIG9uZS1zaG90IFNGWCwgdm9sdW1lXG4gKiBidXNlcywgYW5kIG9wdGlvbmFsIG11dGUgcGVyc2lzdGVuY2UuIENvbnRhaW5zIG5vIHByZXNldCBzb3VuZHM7IGV4cG9zZXNcbiAqIGBjb250ZXh0YCBhbmQgYHNmeEdhaW5gL2BiZ21HYWluYCBzbyBnYW1lcyB3aXRoIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzIGNhblxuICogY29ubmVjdCBpbnRvIHRoZSBzYW1lIHVubG9ja2VkLCBtdXRlLWF3YXJlIGJ1cy5cbiAqL1xuXG5pbXBvcnQge2xvYWRTdGF0ZSwgc2F2ZVN0YXRlfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcblxuLyoqIE9wdGlvbnMgZm9yIGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvT3B0aW9ucyB7XG4gIC8qKiBJbml0aWFsIEJHTSBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC41LiAqL1xuICBiZ21Wb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIFNGWCBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC44LiAqL1xuICBzZnhWb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIG11dGUgc3RhdGUgKG92ZXJyaWRkZW4gaWYgYG11dGVTdG9yYWdlS2V5YCBoYXMgYSBzYXZlZCB2YWx1ZSkuICovXG4gIG11dGVkPzogYm9vbGVhbjtcbiAgLyoqIFdoZW4gc2V0LCBsb2FkcyBhbmQgcGVyc2lzdHMgdGhlIG11dGUgYm9vbGVhbiB1bmRlciB0aGlzIHN0b3JhZ2Uga2V5LiAqL1xuICBtdXRlU3RvcmFnZUtleT86IHN0cmluZztcbiAgLyoqIERlZmF1bHQgbWluaW11bSBtcyBiZXR3ZWVuIGlkZW50aWNhbCBTRlggcGxheXMuIERlZmF1bHQgNDAuICovXG4gIGRlZmF1bHRTZnhNaW5HYXBNcz86IG51bWJlcjtcbiAgLyoqIFRlc3QgaG9vayBmb3Igc3VwcGx5aW5nIGEgZmFrZSBBdWRpb0NvbnRleHQuICovXG4gIGNyZWF0ZUNvbnRleHQ/OiAoKSA9PiBBdWRpb0NvbnRleHQ7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHRoZSBtb25vdG9uaWMgY2xvY2sgKG1zKS4gRGVmYXVsdHMgdG8gYHBlcmZvcm1hbmNlLm5vd2AuICovXG4gIG5vdz86ICgpID0+IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlCZ20oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQmdtUGxheU9wdGlvbnMge1xuICBsb29wPzogYm9vbGVhbjtcbiAgLyoqIFBlci10cmFjayBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIE9wdGlvbmFsIGZhZGUtaW4vb3V0IGR1cmF0aW9uIGluIG1zLiBEZWZhdWx0IDAuICovXG4gIGZhZGVNcz86IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlTZngoKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgU2Z4UGxheU9wdGlvbnMge1xuICAvKiogUGVyLXBsYXkgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBCYXNlIHBsYXliYWNrIHJhdGUuIERlZmF1bHQgMS4gKi9cbiAgcmF0ZT86IG51bWJlcjtcbiAgLyoqIFJhbmRvbSBcdTAwQjEgcGxheWJhY2sgcmF0ZSBzcHJlYWQgKGUuZy4gMC4wOCBcdTIxOTIgW3JhdGUtMC4wOCwgcmF0ZSswLjA4XSkuICovXG4gIGppdHRlcj86IG51bWJlcjtcbiAgLyoqIE1pbmltdW0gbXMgYmV0d2VlbiBwbGF5cyBvZiB0aGUgc2FtZSBrZXkuIERlZmF1bHRzIHRvIGBkZWZhdWx0U2Z4TWluR2FwTXNgLiAqL1xuICBtaW5HYXBNcz86IG51bWJlcjtcbn1cblxuLyoqIEhhbmRsZSByZXR1cm5lZCBieSBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb01hbmFnZXIge1xuICAvKiogVW5sb2NrZWQgQXVkaW9Db250ZXh0IChudWxsIGJlZm9yZSBmaXJzdCB1bmxvY2sgb3Igd2hlbiB1bnN1cHBvcnRlZCkuICovXG4gIHJlYWRvbmx5IGNvbnRleHQ6IEF1ZGlvQ29udGV4dCB8IG51bGw7XG4gIC8qKiBCR00gZ2FpbiBidXMgZm9yIGN1c3RvbSByb3V0aW5nLiAqL1xuICByZWFkb25seSBiZ21HYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBTRlggZ2FpbiBidXMgZm9yIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzLiAqL1xuICByZWFkb25seSBzZnhHYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBMYXppbHkgY3JlYXRlcyBhbmQgcmVzdW1lcyB0aGUgQXVkaW9Db250ZXh0OyBzYWZlIHRvIGNhbGwgcmVwZWF0ZWRseS4gKi9cbiAgdW5sb2NrKCk6IFByb21pc2U8dm9pZD47XG4gIC8qKiBQcmVsb2FkcyBuYW1lZCBhdWRpbyBVUkxzIGluIHBhcmFsbGVsOyBuZXZlciByZWplY3RzIG9uIG1pc3NpbmcgZmlsZXMuICovXG4gIGxvYWQoXG4gICAgdHJhY2tzOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmcgfCBVUkw+LFxuICApOiBQcm9taXNlPHtsb2FkZWQ6IHN0cmluZ1tdOyBmYWlsZWQ6IHN0cmluZ1tdfT47XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGxvb3BpbmcgQkdNLiAqL1xuICBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBCZ21QbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhY3RpdmUgQkdNICh3aXRoIG9wdGlvbmFsIGZhZGUtb3V0IGluIG1zKS4gKi9cbiAgc3RvcEJnbShmYWRlTXM/OiBudW1iZXIpOiB2b2lkO1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBhIG9uZS1zaG90IFNGWC4gKi9cbiAgcGxheVNmeChrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogU2Z4UGxheU9wdGlvbnMpOiB2b2lkO1xuICBzZXRNdXRlZChtdXRlZDogYm9vbGVhbik6IHZvaWQ7XG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbjtcbiAgaXNNdXRlZCgpOiBib29sZWFuO1xuICBzZXRCZ21Wb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICBzZXRTZnhWb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICAvKiogU3RvcHMgYXVkaW8sIHJlbW92ZXMgZ2VzdHVyZSBsaXN0ZW5lcnMsIGFuZCBjbG9zZXMgdGhlIEF1ZGlvQ29udGV4dC4gKi9cbiAgZGlzcG9zZSgpOiB2b2lkO1xufVxuXG5mdW5jdGlvbiBjbGFtcDAxKHY6IG51bWJlcik6IG51bWJlciB7XG4gIHJldHVybiBOdW1iZXIuaXNGaW5pdGUodikgPyBNYXRoLm1pbigxLCBNYXRoLm1heCgwLCB2KSkgOiAwO1xufVxuXG5hc3luYyBmdW5jdGlvbiByZWFkU2F2ZWRNdXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTxib29sZWFuIHwgbnVsbD4ge1xuICBjb25zdCB2YWwgPSBhd2FpdCBsb2FkU3RhdGU8Ym9vbGVhbiB8IG51bGw+KGtleSwgbnVsbCk7XG4gIHJldHVybiB0eXBlb2YgdmFsID09PSAnYm9vbGVhbicgPyB2YWwgOiBudWxsO1xufVxuXG5mdW5jdGlvbiB3cml0ZVNhdmVkTXV0ZShrZXk6IHN0cmluZywgbXV0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgdm9pZCBzYXZlU3RhdGUoa2V5LCBtdXRlZCk7XG59XG5cbi8qKiBDcmVhdGVzIGFuIGVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gbWFuYWdlciB3aXRoIGF1dG9tYXRpYyBnZXN0dXJlIHVubG9jay4gKi9cbmV4cG9ydCBmdW5jdGlvbiBjcmVhdGVBdWRpbyhvcHRpb25zOiBBdWRpb09wdGlvbnMgPSB7fSk6IEF1ZGlvTWFuYWdlciB7XG4gIGxldCBiZ21Wb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuYmdtVm9sdW1lID8/IDAuNSk7XG4gIGxldCBzZnhWb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuc2Z4Vm9sdW1lID8/IDAuOCk7XG4gIGxldCBtdXRlZCA9IEJvb2xlYW4ob3B0aW9ucy5tdXRlZCA/PyBmYWxzZSk7XG4gIGNvbnN0IG11dGVTdG9yYWdlS2V5ID0gb3B0aW9ucy5tdXRlU3RvcmFnZUtleTtcbiAgY29uc3QgZGVmYXVsdFNmeE1pbkdhcE1zID0gTWF0aC5tYXgoMCwgb3B0aW9ucy5kZWZhdWx0U2Z4TWluR2FwTXMgPz8gNDApO1xuICBjb25zdCBub3cgPSBvcHRpb25zLm5vdyA/PyAoKCkgPT4gcGVyZm9ybWFuY2Uubm93KCkpO1xuXG4gIGxldCBjdHg6IEF1ZGlvQ29udGV4dCB8IG51bGwgPSBudWxsO1xuICBsZXQgbWFzdGVyR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBzZnhHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgbGV0IG11dGVFeHBsaWNpdGx5U2V0ID0gZmFsc2U7XG5cbiAgY29uc3QgcmF3Qnl0ZXMgPSBuZXcgTWFwPHN0cmluZywgQXJyYXlCdWZmZXI+KCk7XG4gIGNvbnN0IGRlY29kZWQgPSBuZXcgTWFwPHN0cmluZywgQXVkaW9CdWZmZXI+KCk7XG4gIGNvbnN0IHBlbmRpbmdMb2FkcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPHZvaWQ+PigpO1xuICBjb25zdCByZWdpc3RlcmVkS2V5cyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICBjb25zdCBwZW5kaW5nRGVjb2RlcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4+KCk7XG4gIGNvbnN0IGxhc3RTZnhBdCA9IG5ldyBNYXA8c3RyaW5nLCBudW1iZXI+KCk7XG5cbiAgbGV0IGN1cnJlbnRCZ206IHtcbiAgICBrZXk6IHN0cmluZztcbiAgICBzb3VyY2U6IEF1ZGlvQnVmZmVyU291cmNlTm9kZTtcbiAgICBnYWluOiBHYWluTm9kZTtcbiAgfSB8IG51bGwgPSBudWxsO1xuICBsZXQgcGVuZGluZ0JnbToge2tleTogc3RyaW5nOyBvcHRzOiBCZ21QbGF5T3B0aW9uc30gfCBudWxsID0gbnVsbDtcbiAgbGV0IGxvYWRpbmdCZ21LZXk6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2VuZXJhdGlvbiA9IDA7XG5cbiAgaWYgKG11dGVTdG9yYWdlS2V5KSB7XG4gICAgdm9pZCByZWFkU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5KS50aGVuKChzYXZlZCkgPT4ge1xuICAgICAgaWYgKCFkaXNwb3NlZCAmJiAhbXV0ZUV4cGxpY2l0bHlTZXQgJiYgc2F2ZWQgIT09IG51bGwpIHtcbiAgICAgICAgbXV0ZWQgPSBzYXZlZDtcbiAgICAgICAgc3luY0dhaW5zKCk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBzeW5jR2FpbnMoKTogdm9pZCB7XG4gICAgaWYgKG1hc3RlckdhaW4pIG1hc3RlckdhaW4uZ2Fpbi52YWx1ZSA9IG11dGVkID8gMCA6IDE7XG4gICAgaWYgKGJnbUdhaW4pIGJnbUdhaW4uZ2Fpbi52YWx1ZSA9IGJnbVZvbHVtZTtcbiAgICBpZiAoc2Z4R2Fpbikgc2Z4R2Fpbi5nYWluLnZhbHVlID0gc2Z4Vm9sdW1lO1xuICB9XG5cbiAgZnVuY3Rpb24gZW5zdXJlQ29udGV4dCgpOiBBdWRpb0NvbnRleHQgfCBudWxsIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGlmIChjdHgpIHJldHVybiBjdHg7XG4gICAgY29uc3QgY3RvciA9XG4gICAgICBvcHRpb25zLmNyZWF0ZUNvbnRleHQgPz9cbiAgICAgICgoKSA9PiB7XG4gICAgICAgIGNvbnN0IEF1ZGlvQ3R4ID1cbiAgICAgICAgICBnbG9iYWxUaGlzLkF1ZGlvQ29udGV4dCA/P1xuICAgICAgICAgIChnbG9iYWxUaGlzIGFzIHt3ZWJraXRBdWRpb0NvbnRleHQ/OiB0eXBlb2YgQXVkaW9Db250ZXh0fSlcbiAgICAgICAgICAgIC53ZWJraXRBdWRpb0NvbnRleHQ7XG4gICAgICAgIGlmICghQXVkaW9DdHgpIHRocm93IG5ldyBFcnJvcignQXVkaW9Db250ZXh0IHVuYXZhaWxhYmxlJyk7XG4gICAgICAgIHJldHVybiBuZXcgQXVkaW9DdHgoKTtcbiAgICAgIH0pO1xuICAgIHRyeSB7XG4gICAgICBjdHggPSBjdG9yKCk7XG4gICAgICBtYXN0ZXJHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgc2Z4R2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBzZnhHYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBtYXN0ZXJHYWluLmNvbm5lY3QoY3R4LmRlc3RpbmF0aW9uKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9IGNhdGNoIHtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiBmZXRjaEJ5dGVzKHVybDogc3RyaW5nIHwgVVJMKTogUHJvbWlzZTxBcnJheUJ1ZmZlciB8IG51bGw+IHtcbiAgICB0cnkge1xuICAgICAgLy8gUGxhaW4gc3RyaW5nIGZldGNoKCkgd29ya3MgaW5zaWRlIHRoZSBibG9iOiBwcmV2aWV3IGlmcmFtZSBicmlkZ2UuXG4gICAgICBjb25zdCByZXMgPSBhd2FpdCBmZXRjaChTdHJpbmcodXJsKSk7XG4gICAgICBpZiAoIXJlcy5vaykgcmV0dXJuIG51bGw7XG4gICAgICByZXR1cm4gYXdhaXQgcmVzLmFycmF5QnVmZmVyKCk7XG4gICAgfSBjYXRjaCB7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiByZXNvbHZlQnVmZmVyKGtleU9yVXJsOiBzdHJpbmcpOiBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgY29uc3QgY2FjaGVkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChjYWNoZWQpIHJldHVybiBjYWNoZWQ7XG4gICAgY29uc3QgaW5mbGlnaHQgPSBwZW5kaW5nRGVjb2Rlcy5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChpbmZsaWdodCkgcmV0dXJuIGluZmxpZ2h0O1xuXG4gICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICB0cnkge1xuICAgICAgICBjb25zdCBwZW5kaW5nTG9hZCA9IHBlbmRpbmdMb2Fkcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAocGVuZGluZ0xvYWQpIHtcbiAgICAgICAgICBhd2FpdCBwZW5kaW5nTG9hZDtcbiAgICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGFmdGVyTG9hZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoYWZ0ZXJMb2FkKSByZXR1cm4gYWZ0ZXJMb2FkO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm4gbnVsbDtcbiAgICAgICAgbGV0IGJ5dGVzID0gcmF3Qnl0ZXMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKCFieXRlcykge1xuICAgICAgICAgIGlmIChyZWdpc3RlcmVkS2V5cy5oYXMoa2V5T3JVcmwpKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBmZXRjaGVkID0gYXdhaXQgZmV0Y2hCeXRlcyhrZXlPclVybCk7XG4gICAgICAgICAgaWYgKCFmZXRjaGVkIHx8IGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBieXRlcyA9IGZldGNoZWQ7XG4gICAgICAgIH1cbiAgICAgICAgLy8gU2xpY2Ugc28gZGVjb2RlQXVkaW9EYXRhIGRldGFjaGluZyB0aGUgYnVmZmVyIGRvZXMgbm90IGNvcnJ1cHQgY2FjaGUuXG4gICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGF1ZGlvQ3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIGRlY29kZWQuc2V0KGtleU9yVXJsLCBidWYpO1xuICAgICAgICByZXR1cm4gYnVmO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIHJldHVybiBudWxsO1xuICAgICAgfSBmaW5hbGx5IHtcbiAgICAgICAgcGVuZGluZ0RlY29kZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgIH1cbiAgICB9KSgpO1xuICAgIHBlbmRpbmdEZWNvZGVzLnNldChrZXlPclVybCwgdGFzayk7XG4gICAgcmV0dXJuIHRhc2s7XG4gIH1cblxuICBmdW5jdGlvbiBzdG9wQmdtKGZhZGVNcyA9IDApOiB2b2lkIHtcbiAgICBiZ21HZW5lcmF0aW9uKys7XG4gICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgaWYgKCFjdXJyZW50QmdtKSByZXR1cm47XG4gICAgY29uc3QgYWN0aXZlID0gY3VycmVudEJnbTtcbiAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICB0cnkge1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgY3R4ICYmIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5jYW5jZWxTY2hlZHVsZWRWYWx1ZXM/Lih0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKGFjdGl2ZS5nYWluLmdhaW4udmFsdWUsIHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCgpO1xuICAgICAgfVxuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gU291cmNlIG1heSBhbHJlYWR5IGhhdmUgZW5kZWQuXG4gICAgfVxuICB9XG5cbiAgZnVuY3Rpb24gc3RhcnRCZ21Ob3coa2V5OiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zLCBnZW46IG51bWJlcik6IHZvaWQge1xuICAgIGxvYWRpbmdCZ21LZXkgPSBrZXk7XG4gICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleSkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICBpZiAoZ2VuID09PSBiZ21HZW5lcmF0aW9uICYmIGxvYWRpbmdCZ21LZXkgPT09IGtleSkge1xuICAgICAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICAgIH1cbiAgICAgIGlmIChkaXNwb3NlZCB8fCBnZW4gIT09IGJnbUdlbmVyYXRpb24gfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFiZ21HYWluKSB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmIChjdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICAgIHBlbmRpbmdCZ20gPSB7a2V5LCBvcHRzfTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBjb25zdCB0YXJnZXRWb2wgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgIHNvdXJjZS5sb29wID0gb3B0cy5sb29wID8/IHRydWU7XG4gICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChiZ21HYWluKTtcbiAgICAgIGNvbnN0IGZhZGVNcyA9IE1hdGgubWF4KDAsIG9wdHMuZmFkZU1zID8/IDApO1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKDAsIHQpO1xuICAgICAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUodGFyZ2V0Vm9sLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSB0YXJnZXRWb2w7XG4gICAgICB9XG4gICAgICBzb3VyY2Uub25lbmRlZCA9ICgpID0+IHtcbiAgICAgICAgaWYgKGN1cnJlbnRCZ20/LnNvdXJjZSA9PT0gc291cmNlKSB7XG4gICAgICAgICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgICAgIH1cbiAgICAgIH07XG4gICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIGN1cnJlbnRCZ20gPSB7a2V5LCBzb3VyY2UsIGdhaW59O1xuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucyA9IHt9KTogdm9pZCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgaWYgKGN1cnJlbnRCZ20/LmtleSA9PT0ga2V5T3JVcmwgfHwgbG9hZGluZ0JnbUtleSA9PT0ga2V5T3JVcmwpIHJldHVybjtcbiAgICBzdG9wQmdtKG9wdHMuZmFkZU1zID8/IDApO1xuICAgIGNvbnN0IGdlbiA9ICsrYmdtR2VuZXJhdGlvbjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgcGVuZGluZ0JnbSA9IHtrZXk6IGtleU9yVXJsLCBvcHRzfTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgc3RhcnRCZ21Ob3coa2V5T3JVcmwsIG9wdHMsIGdlbik7XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiB1bmxvY2soKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuO1xuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGF3YWl0IGF1ZGlvQ3R4LnJlc3VtZSgpO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAncnVubmluZycpIHtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBpZiAocGVuZGluZ0JnbSAmJiAhZGlzcG9zZWQpIHtcbiAgICAgICAgY29uc3Qge2tleSwgb3B0c30gPSBwZW5kaW5nQmdtO1xuICAgICAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICAgICAgc3RhcnRCZ21Ob3coa2V5LCBvcHRzLCBiZ21HZW5lcmF0aW9uKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgaWYgKHdpbj8uYWRkRXZlbnRMaXN0ZW5lcikge1xuICAgIGNvbnN0IG9uR2VzdHVyZSA9ICgpID0+IHtcbiAgICAgIHZvaWQgdW5sb2NrKCk7XG4gICAgfTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgfVxuXG4gIHJldHVybiB7XG4gICAgZ2V0IGNvbnRleHQoKSB7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0sXG4gICAgZ2V0IGJnbUdhaW4oKSB7XG4gICAgICByZXR1cm4gYmdtR2FpbjtcbiAgICB9LFxuICAgIGdldCBzZnhHYWluKCkge1xuICAgICAgcmV0dXJuIHNmeEdhaW47XG4gICAgfSxcbiAgICB1bmxvY2ssXG4gICAgYXN5bmMgbG9hZCh0cmFja3MpIHtcbiAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIHtsb2FkZWQ6IFtdLCBmYWlsZWQ6IE9iamVjdC5rZXlzKHRyYWNrcyl9O1xuICAgICAgY29uc3QgbG9hZGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgY29uc3QgZmFpbGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICAgIE9iamVjdC5lbnRyaWVzKHRyYWNrcykubWFwKChba2V5LCB1cmxdKSA9PiB7XG4gICAgICAgICAgcmVnaXN0ZXJlZEtleXMuYWRkKGtleSk7XG4gICAgICAgICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICAgICAgICBjb25zdCBieXRlcyA9IGF3YWl0IGZldGNoQnl0ZXModXJsKTtcbiAgICAgICAgICAgIGlmICghYnl0ZXMgfHwgZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgaWYgKGN0eCkge1xuICAgICAgICAgICAgICB0cnkge1xuICAgICAgICAgICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGN0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICAgICAgICAgIGlmIChkaXNwb3NlZCkge1xuICAgICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgZGVjb2RlZC5zZXQoa2V5LCBidWYpO1xuICAgICAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9IGNhdGNoIHtcbiAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICAgICAgcmF3Qnl0ZXMuc2V0KGtleSwgYnl0ZXMpO1xuICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICB9KSgpO1xuICAgICAgICAgIGNvbnN0IHRyYWNrZWQgPSB0YXNrLmZpbmFsbHkoKCkgPT4ge1xuICAgICAgICAgICAgaWYgKHBlbmRpbmdMb2Fkcy5nZXQoa2V5KSA9PT0gdHJhY2tlZCkge1xuICAgICAgICAgICAgICBwZW5kaW5nTG9hZHMuZGVsZXRlKGtleSk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfSk7XG4gICAgICAgICAgcGVuZGluZ0xvYWRzLnNldChrZXksIHRyYWNrZWQpO1xuICAgICAgICAgIHJldHVybiB0cmFja2VkO1xuICAgICAgICB9KSxcbiAgICAgICk7XG4gICAgICByZXR1cm4ge2xvYWRlZCwgZmFpbGVkfTtcbiAgICB9LFxuICAgIHBsYXlCZ20sXG4gICAgc3RvcEJnbSxcbiAgICBwbGF5U2Z4KGtleU9yVXJsLCBvcHRzID0ge30pIHtcbiAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCkgcmV0dXJuO1xuICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJyB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgY29uc3QgbWluR2FwID0gb3B0cy5taW5HYXBNcyA/PyBkZWZhdWx0U2Z4TWluR2FwTXM7XG4gICAgICBjb25zdCB0ID0gbm93KCk7XG4gICAgICBjb25zdCBwcmV2ID0gbGFzdFNmeEF0LmdldChrZXlPclVybCk7XG4gICAgICBpZiAobWluR2FwID4gMCAmJiBwcmV2ICE9PSB1bmRlZmluZWQgJiYgdCAtIHByZXYgPCBtaW5HYXApIHJldHVybjtcbiAgICAgIGxhc3RTZnhBdC5zZXQoa2V5T3JVcmwsIHQpO1xuXG4gICAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5T3JVcmwpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQgfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICAgIGNvbnN0IGJhc2VSYXRlID0gb3B0cy5yYXRlID8/IDE7XG4gICAgICAgIGNvbnN0IGppdHRlciA9IG9wdHMuaml0dGVyID8/IDA7XG4gICAgICAgIGlmIChzb3VyY2UucGxheWJhY2tSYXRlKSB7XG4gICAgICAgICAgc291cmNlLnBsYXliYWNrUmF0ZS52YWx1ZSA9XG4gICAgICAgICAgICBqaXR0ZXIgPiAwXG4gICAgICAgICAgICAgID8gTWF0aC5tYXgoMC4yNSwgYmFzZVJhdGUgKyAoTWF0aC5yYW5kb20oKSAqIDIgLSAxKSAqIGppdHRlcilcbiAgICAgICAgICAgICAgOiBiYXNlUmF0ZTtcbiAgICAgICAgfVxuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgICAgZ2Fpbi5jb25uZWN0KHNmeEdhaW4pO1xuICAgICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIH0pO1xuICAgIH0sXG4gICAgc2V0TXV0ZWQobmV4dCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSBCb29sZWFuKG5leHQpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgfSxcbiAgICB0b2dnbGVNdXRlKCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSAhbXV0ZWQ7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICAgIHJldHVybiBtdXRlZDtcbiAgICB9LFxuICAgIGlzTXV0ZWQ6ICgpID0+IG11dGVkLFxuICAgIHNldEJnbVZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIGJnbVZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgc2V0U2Z4Vm9sdW1lKHZvbHVtZSkge1xuICAgICAgc2Z4Vm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBkaXNwb3NlKCkge1xuICAgICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgICAgc3RvcEJnbSgpO1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGNvbnN0IHRvQ2xvc2UgPSBjdHg7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgbWFzdGVyR2FpbiA9IG51bGw7XG4gICAgICBiZ21HYWluID0gbnVsbDtcbiAgICAgIHNmeEdhaW4gPSBudWxsO1xuICAgICAgdm9pZCB0b0Nsb3NlPy5jbG9zZT8uKCkuY2F0Y2goKCkgPT4ge30pO1xuICAgIH0sXG4gIH07XG59XG4iLCAiaW1wb3J0IHsgY3JlYXRlQXVkaW8sIHR5cGUgQXVkaW9NYW5hZ2VyIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpbyc7XG5cbmV4cG9ydCB0eXBlIFNmeEtleSA9XG4gIHwgJ2NsaWNrJ1xuICB8ICdsb2NrJ1xuICB8ICdhY3RpdmF0ZSdcbiAgfCAnY2xvbmFsJ1xuICB8ICdlcnJvcidcbiAgfCAnZGl2ZXJ0J1xuICB8ICd6YXAnXG4gIHwgJ3dhdmUnO1xuXG5jbGFzcyBHYW1lQXVkaW8ge1xuICBwcml2YXRlIG1hbmFnZXI6IEF1ZGlvTWFuYWdlcjtcbiAgcHJpdmF0ZSBsb2FkZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBiZ21TdGFydGVkID0gZmFsc2U7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgdGhpcy5tYW5hZ2VyID0gY3JlYXRlQXVkaW8oe1xuICAgICAgYmdtVm9sdW1lOiAwLjMyLFxuICAgICAgc2Z4Vm9sdW1lOiAwLjcyLFxuICAgICAgbXV0ZVN0b3JhZ2VLZXk6ICdseW1waF9ub2RlX21hdGNobWFrZXJfbXV0ZWQnLFxuICAgICAgZGVmYXVsdFNmeE1pbkdhcE1zOiA0NSxcbiAgICB9KTtcbiAgfVxuXG4gIGFzeW5jIHByZWxvYWQoKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKHRoaXMubG9hZGVkKSByZXR1cm47XG4gICAgdGhpcy5sb2FkZWQgPSB0cnVlO1xuICAgIGF3YWl0IHRoaXMubWFuYWdlci5sb2FkKHtcbiAgICAgIGJnbTogJ2Fzc2V0cy9hdWRpby9iZ21fbHltcGhfbm9kZS5tcDMnLFxuICAgICAgY2xpY2s6ICdhc3NldHMvYXVkaW8vc2Z4X2NsaWNrLndhdicsXG4gICAgICBsb2NrOiAnYXNzZXRzL2F1ZGlvL3NmeF9sb2NrLndhdicsXG4gICAgICBhY3RpdmF0ZTogJ2Fzc2V0cy9hdWRpby9zZnhfYWN0aXZhdGUud2F2JyxcbiAgICAgIGNsb25hbDogJ2Fzc2V0cy9hdWRpby9zZnhfY2xvbmFsLndhdicsXG4gICAgICBlcnJvcjogJ2Fzc2V0cy9hdWRpby9zZnhfZXJyb3Iud2F2JyxcbiAgICAgIGRpdmVydDogJ2Fzc2V0cy9hdWRpby9zZnhfZGl2ZXJ0LndhdicsXG4gICAgICB6YXA6ICdhc3NldHMvYXVkaW8vc2Z4X3phcC53YXYnLFxuICAgICAgd2F2ZTogJ2Fzc2V0cy9hdWRpby9zZnhfd2F2ZS53YXYnLFxuICAgIH0pO1xuICB9XG5cbiAgdW5sb2NrQW5kU3RhcnRCZ20oKTogdm9pZCB7XG4gICAgdGhpcy5tYW5hZ2VyLnVubG9jaygpO1xuICAgIGlmICghdGhpcy5iZ21TdGFydGVkKSB7XG4gICAgICB0aGlzLmJnbVN0YXJ0ZWQgPSB0cnVlO1xuICAgICAgdGhpcy5tYW5hZ2VyLnBsYXlCZ20oJ2JnbScsIHsgbG9vcDogdHJ1ZSwgdm9sdW1lOiAwLjMyLCBmYWRlTXM6IDYwMCB9KTtcbiAgICB9XG4gIH1cblxuICBwbGF5KGtleTogU2Z4S2V5LCBvcHRzPzogeyB2b2x1bWU/OiBudW1iZXI7IHJhdGU/OiBudW1iZXI7IGppdHRlcj86IG51bWJlciB9KTogdm9pZCB7XG4gICAgdGhpcy5tYW5hZ2VyLnBsYXlTZngoa2V5LCBvcHRzKTtcbiAgfVxuXG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbiB7XG4gICAgcmV0dXJuIHRoaXMubWFuYWdlci50b2dnbGVNdXRlKCk7XG4gIH1cblxuICBpc011dGVkKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiB0aGlzLm1hbmFnZXIuaXNNdXRlZCgpO1xuICB9XG59XG5cbmV4cG9ydCBjb25zdCBnYW1lQXVkaW8gPSBuZXcgR2FtZUF1ZGlvKCk7XG4iLCAiaW1wb3J0IHR5cGUgeyBSZWNlcHRvckNvbG9yLCBSZWNlcHRvclNoYXBlLCBTYXZlUmVjb3JkLCBXYXZlQ29uZmlnIH0gZnJvbSAnLi90eXBlcyc7XG5cbmV4cG9ydCBjb25zdCBQQUxFVFRFID0ge1xuICBiZ0RlZXA6IDB4MDQwZDE2LFxuICBwYW5lbEJnOiAweDA4MWEyOCxcbiAgcGFuZWxCb3JkZXI6IDB4MTY0YTY2LFxuICBsYW5lQmc6IDB4MDcxNzI0LFxuICBsYW5lQm9yZGVyOiAweDEzM2Q1NyxcbiAgbGFuZUNsb2c6IDB4ZmY5ZDAwLFxuICBkYW5nZXI6IDB4ZmYzYjVjLFxuICBkYW5nZXJDc3M6ICcjZmYzYjVjJyxcbiAgc3VjY2VzczogMHg0Y2ZmODgsXG4gIHN1Y2Nlc3NDc3M6ICcjNGNmZjg4JyxcbiAgdGV4dFByaW1hcnk6ICcjZTZmYmZmJyxcbiAgdGV4dE11dGVkOiAnIzdlYjdjYycsXG4gIGdvbGQ6IDB4ZmZkMTQ3LFxuICBnb2xkQ3NzOiAnI2ZmZDE0NycsXG4gIGhlbHBlclQ6IDB4NjJmNGZmLFxufSBhcyBjb25zdDtcblxuZXhwb3J0IGNvbnN0IFJFQ0VQVE9SX0NPTE9SUzogUmVjb3JkPFxuICBSZWNlcHRvckNvbG9yLFxuICB7IGhleDogbnVtYmVyOyBjc3M6IHN0cmluZzsgZGFya0hleDogbnVtYmVyOyBsYWJlbDogc3RyaW5nIH1cbj4gPSB7XG4gIGN5YW46IHsgaGV4OiAweDAwZjVmZiwgY3NzOiAnIzAwZjVmZicsIGRhcmtIZXg6IDB4MDA0OTU3LCBsYWJlbDogJ0NZQU4nIH0sXG4gIG1hZ2VudGE6IHsgaGV4OiAweGZmMzhkNCwgY3NzOiAnI2ZmMzhkNCcsIGRhcmtIZXg6IDB4NTcwYTQ3LCBsYWJlbDogJ01BR0VOVEEnIH0sXG4gIGxpbWU6IHsgaGV4OiAweDY0ZmY0NywgY3NzOiAnIzY0ZmY0NycsIGRhcmtIZXg6IDB4MTk1MjEwLCBsYWJlbDogJ0xJTUUnIH0sXG4gIGFtYmVyOiB7IGhleDogMHhmZmI4MDAsIGNzczogJyNmZmI4MDAnLCBkYXJrSGV4OiAweDVjM2UwMCwgbGFiZWw6ICdBTUJFUicgfSxcbn07XG5cbmV4cG9ydCBjb25zdCBSRUNFUFRPUl9TSEFQRVM6IFJlY29yZDxSZWNlcHRvclNoYXBlLCB7IGxhYmVsOiBzdHJpbmc7IGNvZGU6IHN0cmluZyB9PiA9IHtcbiAgdHJpYW5nbGU6IHsgbGFiZWw6ICdERUxUQScsIGNvZGU6ICdUUkknIH0sXG4gIGhleGFnb246IHsgbGFiZWw6ICdIRVgnLCBjb2RlOiAnSEVYJyB9LFxuICBkaWFtb25kOiB7IGxhYmVsOiAnUkhPTUJVUycsIGNvZGU6ICdESUEnIH0sXG4gIGNyZXNjZW50OiB7IGxhYmVsOiAnQ1JFU0NFTlQnLCBjb2RlOiAnQVJDJyB9LFxuICBzdGFyOiB7IGxhYmVsOiAnU1BJS0UnLCBjb2RlOiAnU1RSJyB9LFxufTtcblxuZXhwb3J0IGNvbnN0IFBBVEhPR0VOX1BSRUZJWEVTID0gW1xuICAnVi1DQVBTSUQnLFxuICAnQkFDLVNQSUtFJyxcbiAgJ0VYTy1UT1hJTicsXG4gICdSSElOTy1STkEnLFxuICAnTVlDTy1DT0FUJyxcbiAgJ0hFTElYLUI3JyxcbiAgJ0NZVE8tUklGVCcsXG5dO1xuXG5leHBvcnQgY29uc3QgV0FWRV9DT05GSUdTOiBXYXZlQ29uZmlnW10gPSBbXG4gIHtcbiAgICB3YXZlOiAxLFxuICAgIHRpdGxlOiAnSU5JVElBTCBJTkZJTFRSQVRJT04nLFxuICAgIHRhcmdldENsZWFyczogMyxcbiAgICBjb252ZXlvclNwZWVkOiAwLjE0NSxcbiAgICBzcGF3bkludGVydmFsOiAxLjQ1LFxuICAgIGJyZWFjaFNlY29uZHM6IDI2LFxuICAgIHNoYXBlczogWyd0cmlhbmdsZScsICdoZXhhZ29uJywgJ2RpYW1vbmQnXSxcbiAgICBjb2xvcnM6IFsnY3lhbicsICdtYWdlbnRhJ10sXG4gICAgbWF0Y2hCaWFzOiAwLjQyLFxuICB9LFxuICB7XG4gICAgd2F2ZTogMixcbiAgICB0aXRsZTogJ1ZBUklBTlQgTVVUQVRJT04nLFxuICAgIHRhcmdldENsZWFyczogNCxcbiAgICBjb252ZXlvclNwZWVkOiAwLjE3NSxcbiAgICBzcGF3bkludGVydmFsOiAxLjI1LFxuICAgIGJyZWFjaFNlY29uZHM6IDIzLFxuICAgIHNoYXBlczogWyd0cmlhbmdsZScsICdoZXhhZ29uJywgJ2RpYW1vbmQnLCAnY3Jlc2NlbnQnXSxcbiAgICBjb2xvcnM6IFsnY3lhbicsICdtYWdlbnRhJywgJ2xpbWUnXSxcbiAgICBtYXRjaEJpYXM6IDAuMzYsXG4gIH0sXG4gIHtcbiAgICB3YXZlOiAzLFxuICAgIHRpdGxlOiAnTFlNUEhBVElDIFNVUkdFJyxcbiAgICB0YXJnZXRDbGVhcnM6IDUsXG4gICAgY29udmV5b3JTcGVlZDogMC4yMDUsXG4gICAgc3Bhd25JbnRlcnZhbDogMS4wOCxcbiAgICBicmVhY2hTZWNvbmRzOiAyMSxcbiAgICBzaGFwZXM6IFsndHJpYW5nbGUnLCAnaGV4YWdvbicsICdkaWFtb25kJywgJ2NyZXNjZW50J10sXG4gICAgY29sb3JzOiBbJ2N5YW4nLCAnbWFnZW50YScsICdsaW1lJywgJ2FtYmVyJ10sXG4gICAgbWF0Y2hCaWFzOiAwLjMzLFxuICB9LFxuICB7XG4gICAgd2F2ZTogNCxcbiAgICB0aXRsZTogJ0FOVElHRU4gU1RPUk0nLFxuICAgIHRhcmdldENsZWFyczogNixcbiAgICBjb252ZXlvclNwZWVkOiAwLjIzNSxcbiAgICBzcGF3bkludGVydmFsOiAwLjk0LFxuICAgIGJyZWFjaFNlY29uZHM6IDE5LFxuICAgIHNoYXBlczogWyd0cmlhbmdsZScsICdoZXhhZ29uJywgJ2RpYW1vbmQnLCAnY3Jlc2NlbnQnLCAnc3RhciddLFxuICAgIGNvbG9yczogWydjeWFuJywgJ21hZ2VudGEnLCAnbGltZScsICdhbWJlciddLFxuICAgIG1hdGNoQmlhczogMC4zMSxcbiAgfSxcbiAge1xuICAgIHdhdmU6IDUsXG4gICAgdGl0bGU6ICdBUEVYIE9VVEJSRUFLJyxcbiAgICB0YXJnZXRDbGVhcnM6IDcsXG4gICAgY29udmV5b3JTcGVlZDogMC4yNjUsXG4gICAgc3Bhd25JbnRlcnZhbDogMC44NCxcbiAgICBicmVhY2hTZWNvbmRzOiAxNy41LFxuICAgIHNoYXBlczogWyd0cmlhbmdsZScsICdoZXhhZ29uJywgJ2RpYW1vbmQnLCAnY3Jlc2NlbnQnLCAnc3RhciddLFxuICAgIGNvbG9yczogWydjeWFuJywgJ21hZ2VudGEnLCAnbGltZScsICdhbWJlciddLFxuICAgIG1hdGNoQmlhczogMC4zMCxcbiAgfSxcbl07XG5cbmV4cG9ydCBjb25zdCBHQU1FX0NPTlNUQU5UUyA9IHtcbiAgTEFORV9DT1VOVDogMyxcbiAgTUFYX0lOVEVHUklUWTogMTAwLFxuICBBVVRPSU1NVU5FX1BFTkFMVFk6IDIwLFxuICBCUkVBQ0hfUEVOQUxUWTogMjAsXG4gIFpBUF9DT1NUOiA1MCxcbiAgTUFYX0VORVJHWTogMTAwLFxuICBNQVRDSF9FTkVSR1lfR0FJTjogMjUsXG4gIERJVkVSVF9FTkVSR1lfR0FJTjogNixcbiAgTUFYX0NMT0dfUEVSX0xBTkU6IDMsXG4gIENFTExfU1BBQ0lOR19OT1JNOiAwLjE3LFxufSBhcyBjb25zdDtcblxuZXhwb3J0IGNvbnN0IERFRkFVTFRfU0FWRTogU2F2ZVJlY29yZCA9IHtcbiAgc2NoZW1hVmVyc2lvbjogMSxcbiAgYmVzdFNjb3JlOiAwLFxuICBiZXN0V2F2ZTogMSxcbiAgdG90YWxDbG9uZXM6IDAsXG59O1xuIiwgImV4cG9ydCBpbnRlcmZhY2UgUmVjdCB7XG4gIHg6IG51bWJlcjtcbiAgeTogbnVtYmVyO1xuICB3OiBudW1iZXI7XG4gIGg6IG51bWJlcjtcbn1cblxuZXhwb3J0IGludGVyZmFjZSBMYW5lTGF5b3V0IHtcbiAgaW5kZXg6IG51bWJlcjtcbiAgdHJhY2s6IFJlY3Q7XG4gIGRpdmVydEJ0bjogUmVjdDtcbiAgY2VudGVyWTogbnVtYmVyO1xuICBzcGF3blg6IG51bWJlcjtcbiAgZ2F0ZVg6IG51bWJlcjtcbiAgY2VsbFJhZGl1czogbnVtYmVyO1xufVxuXG5leHBvcnQgaW50ZXJmYWNlIEdhbWVMYXlvdXQge1xuICB3OiBudW1iZXI7XG4gIGg6IG51bWJlcjtcbiAgY29tcGFjdDogYm9vbGVhbjtcbiAgcGFkOiBudW1iZXI7XG4gIGh1ZDogUmVjdDtcbiAgc2Nhbm5lcjogUmVjdDtcbiAgc2Nhbm5lckNlbnRlclg6IG51bWJlcjtcbiAgc2Nhbm5lckNlbnRlclk6IG51bWJlcjtcbiAgc2Nhbm5lclJhZGl1czogbnVtYmVyO1xuICBicmVhY2hCYXI6IFJlY3Q7XG4gIG5leHRCb3g6IFJlY3Q7XG4gIGxhbmVzQXJlYTogUmVjdDtcbiAgbGFuZXM6IExhbmVMYXlvdXRbXTtcbiAgZ2F0ZTogUmVjdDtcbiAgY2hhbWJlckNlbnRlclg6IG51bWJlcjtcbiAgY2hhbWJlckNlbnRlclk6IG51bWJlcjtcbiAgY2hhbWJlclJhZGl1czogbnVtYmVyO1xuICBoZWxwZXJTdGFydFk6IG51bWJlcjtcbiAgaGVscGVyRG9ja2VkWTogbnVtYmVyO1xuICBidG5Db1N0aW06IFJlY3Q7XG4gIGJ0bkFib3J0OiBSZWN0O1xuICBidG5aYXA6IFJlY3Q7XG4gIGJ0bk11dGU6IFJlY3Q7XG4gIGJ0blBhdXNlOiBSZWN0O1xufVxuXG5leHBvcnQgZnVuY3Rpb24gY29tcHV0ZUxheW91dCh3OiBudW1iZXIsIGg6IG51bWJlcik6IEdhbWVMYXlvdXQge1xuICBjb25zdCBzYWZlVyA9IE1hdGgubWF4KDM2MCwgdyk7XG4gIGNvbnN0IHNhZmVIID0gTWF0aC5tYXgoMzIwLCBoKTtcbiAgY29uc3QgY29tcGFjdCA9IHNhZmVIIDwgNDYwIHx8IHNhZmVXIDwgOTAwO1xuICBjb25zdCBwYWQgPSBjb21wYWN0ID8gMTAgOiAxNjtcbiAgY29uc3QgaHVkSCA9IGNvbXBhY3QgPyA0MiA6IDU0O1xuICBjb25zdCBnYXAgPSBjb21wYWN0ID8gOCA6IDE0O1xuXG4gIGNvbnN0IGh1ZDogUmVjdCA9IHtcbiAgICB4OiBwYWQsXG4gICAgeTogcGFkLFxuICAgIHc6IHNhZmVXIC0gcGFkICogMixcbiAgICBoOiBodWRILFxuICB9O1xuXG4gIGNvbnN0IGJ0blNpemUgPSBjb21wYWN0ID8gMzQgOiA0MDtcbiAgY29uc3QgYnRuUGF1c2U6IFJlY3QgPSB7XG4gICAgeDogaHVkLnggKyBodWQudyAtIGJ0blNpemUgLSA0LFxuICAgIHk6IGh1ZC55ICsgKGh1ZC5oIC0gYnRuU2l6ZSkgLyAyLFxuICAgIHc6IGJ0blNpemUsXG4gICAgaDogYnRuU2l6ZSxcbiAgfTtcbiAgY29uc3QgYnRuTXV0ZTogUmVjdCA9IHtcbiAgICB4OiBidG5QYXVzZS54IC0gYnRuU2l6ZSAtIDYsXG4gICAgeTogYnRuUGF1c2UueSxcbiAgICB3OiBidG5TaXplLFxuICAgIGg6IGJ0blNpemUsXG4gIH07XG5cbiAgY29uc3QgbWFpblkgPSBodWQueSArIGh1ZC5oICsgZ2FwO1xuICBjb25zdCBtYWluSCA9IE1hdGgubWF4KDIyMCwgc2FmZUggLSBtYWluWSAtIHBhZCk7XG4gIGNvbnN0IG1haW5XID0gc2FmZVcgLSBwYWQgKiAyO1xuXG4gIGNvbnN0IHNjYW5uZXJXID0gTWF0aC5yb3VuZChNYXRoLm1heCgxNjUsIE1hdGgubWluKDI2NSwgbWFpblcgKiAwLjIzNSkpKTtcbiAgY29uc3QgZ2F0ZVcgPSBNYXRoLnJvdW5kKE1hdGgubWF4KDE4NSwgTWF0aC5taW4oMjg1LCBtYWluVyAqIDAuMjU1KSkpO1xuICBjb25zdCBsYW5lc1cgPSBNYXRoLm1heCgxODAsIG1haW5XIC0gc2Nhbm5lclcgLSBnYXRlVyAtIGdhcCAqIDIpO1xuXG4gIGNvbnN0IHNjYW5uZXI6IFJlY3QgPSB7IHg6IHBhZCwgeTogbWFpblksIHc6IHNjYW5uZXJXLCBoOiBtYWluSCB9O1xuICBjb25zdCBsYW5lc0FyZWE6IFJlY3QgPSB7IHg6IHNjYW5uZXIueCArIHNjYW5uZXIudyArIGdhcCwgeTogbWFpblksIHc6IGxhbmVzVywgaDogbWFpbkggfTtcbiAgY29uc3QgZ2F0ZTogUmVjdCA9IHsgeDogbGFuZXNBcmVhLnggKyBsYW5lc0FyZWEudyArIGdhcCwgeTogbWFpblksIHc6IGdhdGVXLCBoOiBtYWluSCB9O1xuXG4gIC8vIFNjYW5uZXIgaW50ZXJuYWxzXG4gIGNvbnN0IHNjYW5uZXJIZWFkZXJIID0gY29tcGFjdCA/IDI0IDogMzQ7XG4gIGNvbnN0IG5leHRCb3hIID0gY29tcGFjdCA/IDUyIDogNzY7XG4gIGNvbnN0IGJyZWFjaEggPSBjb21wYWN0ID8gMjIgOiAzMDtcbiAgY29uc3QgbmV4dEJveDogUmVjdCA9IHtcbiAgICB4OiBzY2FubmVyLnggKyAxMCxcbiAgICB5OiBzY2FubmVyLnkgKyBzY2FubmVyLmggLSBuZXh0Qm94SCAtIDEwLFxuICAgIHc6IHNjYW5uZXIudyAtIDIwLFxuICAgIGg6IG5leHRCb3hILFxuICB9O1xuICBjb25zdCBicmVhY2hCYXI6IFJlY3QgPSB7XG4gICAgeDogc2Nhbm5lci54ICsgMTIsXG4gICAgeTogbmV4dEJveC55IC0gYnJlYWNoSCAtIDEwLFxuICAgIHc6IHNjYW5uZXIudyAtIDI0LFxuICAgIGg6IGNvbXBhY3QgPyAxMCA6IDE0LFxuICB9O1xuICBjb25zdCBibHVlcHJpbnRTcGFjZVRvcCA9IHNjYW5uZXIueSArIHNjYW5uZXJIZWFkZXJIO1xuICBjb25zdCBibHVlcHJpbnRTcGFjZUJvdHRvbSA9IGJyZWFjaEJhci55IC0gKGNvbXBhY3QgPyAyNCA6IDM0KTtcbiAgY29uc3QgYmx1ZXByaW50U3BhY2VIID0gTWF0aC5tYXgoNzAsIGJsdWVwcmludFNwYWNlQm90dG9tIC0gYmx1ZXByaW50U3BhY2VUb3ApO1xuICBjb25zdCBzY2FubmVyQ2VudGVyWCA9IHNjYW5uZXIueCArIHNjYW5uZXIudyAvIDI7XG4gIGNvbnN0IHNjYW5uZXJDZW50ZXJZID0gYmx1ZXByaW50U3BhY2VUb3AgKyBibHVlcHJpbnRTcGFjZUggKiAwLjU7XG4gIGNvbnN0IHNjYW5uZXJSYWRpdXMgPSBNYXRoLm1heCgyNiwgTWF0aC5taW4oc2Nhbm5lci53ICogMC4zMSwgYmx1ZXByaW50U3BhY2VIICogMC40MikpO1xuXG4gIC8vIDMgQ29udmV5b3IgTGFuZXNcbiAgY29uc3QgbGFuZUhlYWRlckggPSBjb21wYWN0ID8gMjIgOiAzMDtcbiAgY29uc3QgbGFuZUdhcCA9IGNvbXBhY3QgPyA4IDogMTI7XG4gIGNvbnN0IHVzYWJsZUxhbmVIID0gbWFpbkggLSBsYW5lSGVhZGVySCAtIGxhbmVHYXAgKiAyO1xuICBjb25zdCBzaW5nbGVMYW5lSCA9IE1hdGgubWF4KDU0LCBNYXRoLmZsb29yKHVzYWJsZUxhbmVIIC8gMykpO1xuICBjb25zdCBkaXZlcnRXID0gTWF0aC5tYXgoNDYsIE1hdGgubWluKDY0LCBNYXRoLnJvdW5kKGxhbmVzVyAqIDAuMTQpKSk7XG5cbiAgY29uc3QgbGFuZXM6IExhbmVMYXlvdXRbXSA9IFtdO1xuICBmb3IgKGxldCBpID0gMDsgaSA8IDM7IGkrKykge1xuICAgIGNvbnN0IGx5ID0gbGFuZXNBcmVhLnkgKyBsYW5lSGVhZGVySCArIGkgKiAoc2luZ2xlTGFuZUggKyBsYW5lR2FwKTtcbiAgICBjb25zdCB0cmFja1cgPSBsYW5lc0FyZWEudyAtIGRpdmVydFcgLSA2O1xuICAgIGNvbnN0IHRyYWNrOiBSZWN0ID0geyB4OiBsYW5lc0FyZWEueCwgeTogbHksIHc6IHRyYWNrVywgaDogc2luZ2xlTGFuZUggfTtcbiAgICBjb25zdCBkaXZlcnRCdG46IFJlY3QgPSB7XG4gICAgICB4OiB0cmFjay54ICsgdHJhY2sudyArIDYsXG4gICAgICB5OiBseSxcbiAgICAgIHc6IGRpdmVydFcsXG4gICAgICBoOiBzaW5nbGVMYW5lSCxcbiAgICB9O1xuICAgIGNvbnN0IGNlbGxSYWRpdXMgPSBNYXRoLm1heCgxOCwgTWF0aC5taW4oMzEsIHNpbmdsZUxhbmVIICogMC4zNCkpO1xuICAgIGxhbmVzLnB1c2goe1xuICAgICAgaW5kZXg6IGksXG4gICAgICB0cmFjayxcbiAgICAgIGRpdmVydEJ0bixcbiAgICAgIGNlbnRlclk6IGx5ICsgc2luZ2xlTGFuZUggLyAyLFxuICAgICAgc3Bhd25YOiB0cmFjay54ICsgY2VsbFJhZGl1cyArIDYsXG4gICAgICBnYXRlWDogdHJhY2sueCArIHRyYWNrLncgLSBjZWxsUmFkaXVzIC0gMTAsXG4gICAgICBjZWxsUmFkaXVzLFxuICAgIH0pO1xuICB9XG5cbiAgLy8gUmlnaHQgQWN0aXZhdGlvbiBHYXRlIGludGVybmFsc1xuICBjb25zdCBnYXRlUGFkID0gY29tcGFjdCA/IDggOiAxMjtcbiAgY29uc3QgYnRuR2FwID0gY29tcGFjdCA/IDYgOiA4O1xuICBjb25zdCBidG5IID0gY29tcGFjdCA/IE1hdGgubWF4KDM0LCBNYXRoLmZsb29yKG1haW5IICogMC4xNDUpKSA6IE1hdGgubWF4KDQ0LCBNYXRoLmZsb29yKG1haW5IICogMC4xMTUpKTtcblxuICBjb25zdCBidG5aYXA6IFJlY3QgPSB7XG4gICAgeDogZ2F0ZS54ICsgZ2F0ZVBhZCxcbiAgICB5OiBnYXRlLnkgKyBnYXRlLmggLSBnYXRlUGFkIC0gYnRuSCxcbiAgICB3OiBnYXRlLncgLSBnYXRlUGFkICogMixcbiAgICBoOiBidG5ILFxuICB9O1xuICBjb25zdCBidG5BYm9ydDogUmVjdCA9IHtcbiAgICB4OiBnYXRlLnggKyBnYXRlUGFkLFxuICAgIHk6IGJ0blphcC55IC0gYnRuR2FwIC0gYnRuSCxcbiAgICB3OiBnYXRlLncgLSBnYXRlUGFkICogMixcbiAgICBoOiBidG5ILFxuICB9O1xuICBjb25zdCBidG5Db1N0aW06IFJlY3QgPSB7XG4gICAgeDogZ2F0ZS54ICsgZ2F0ZVBhZCxcbiAgICB5OiBidG5BYm9ydC55IC0gYnRuR2FwIC0gYnRuSCxcbiAgICB3OiBnYXRlLncgLSBnYXRlUGFkICogMixcbiAgICBoOiBidG5ILFxuICB9O1xuXG4gIGNvbnN0IGdhdGVIZWFkZXJIID0gY29tcGFjdCA/IDI0IDogMzI7XG4gIGNvbnN0IGNoYW1iZXJUb3AgPSBnYXRlLnkgKyBnYXRlSGVhZGVySCArIChjb21wYWN0ID8gMTQgOiAyMCk7XG4gIGNvbnN0IGNoYW1iZXJCb3R0b20gPSBidG5Db1N0aW0ueSAtIChjb21wYWN0ID8gMTggOiAyNik7XG4gIGNvbnN0IGNoYW1iZXJIID0gTWF0aC5tYXgoNzAsIGNoYW1iZXJCb3R0b20gLSBjaGFtYmVyVG9wKTtcbiAgY29uc3QgY2hhbWJlckNlbnRlclggPSBnYXRlLnggKyBnYXRlLncgLyAyO1xuICBjb25zdCBjaGFtYmVyQ2VudGVyWSA9IGNoYW1iZXJUb3AgKyBjaGFtYmVySCAqIDAuNjA7XG4gIGNvbnN0IGNoYW1iZXJSYWRpdXMgPSBNYXRoLm1heCgyMiwgTWF0aC5taW4oZ2F0ZS53ICogMC4yNCwgY2hhbWJlckggKiAwLjMzKSk7XG4gIGNvbnN0IGhlbHBlclN0YXJ0WSA9IGNoYW1iZXJUb3AgKyBNYXRoLm1heCgxNiwgY2hhbWJlckggKiAwLjE2KTtcbiAgY29uc3QgaGVscGVyRG9ja2VkWSA9IGNoYW1iZXJDZW50ZXJZIC0gY2hhbWJlclJhZGl1cyAqIDEuMTg7XG5cbiAgcmV0dXJuIHtcbiAgICB3OiBzYWZlVyxcbiAgICBoOiBzYWZlSCxcbiAgICBjb21wYWN0LFxuICAgIHBhZCxcbiAgICBodWQsXG4gICAgc2Nhbm5lcixcbiAgICBzY2FubmVyQ2VudGVyWCxcbiAgICBzY2FubmVyQ2VudGVyWSxcbiAgICBzY2FubmVyUmFkaXVzLFxuICAgIGJyZWFjaEJhcixcbiAgICBuZXh0Qm94LFxuICAgIGxhbmVzQXJlYSxcbiAgICBsYW5lcyxcbiAgICBnYXRlLFxuICAgIGNoYW1iZXJDZW50ZXJYLFxuICAgIGNoYW1iZXJDZW50ZXJZLFxuICAgIGNoYW1iZXJSYWRpdXMsXG4gICAgaGVscGVyU3RhcnRZLFxuICAgIGhlbHBlckRvY2tlZFksXG4gICAgYnRuQ29TdGltLFxuICAgIGJ0bkFib3J0LFxuICAgIGJ0blphcCxcbiAgICBidG5NdXRlLFxuICAgIGJ0blBhdXNlLFxuICB9O1xufVxuXG5leHBvcnQgZnVuY3Rpb24gcG9pbnRJblJlY3QocHg6IG51bWJlciwgcHk6IG51bWJlciwgcjogUmVjdCk6IGJvb2xlYW4ge1xuICByZXR1cm4gcHggPj0gci54ICYmIHB4IDw9IHIueCArIHIudyAmJiBweSA+PSByLnkgJiYgcHkgPD0gci55ICsgci5oO1xufVxuIiwgImltcG9ydCBQaGFzZXIgZnJvbSAncGhhc2VyJztcbmltcG9ydCB7IFJFQ0VQVE9SX0NPTE9SUyB9IGZyb20gJy4vY29uZmlnJztcbmltcG9ydCB0eXBlIHsgQ2VsbEtpbmQsIFJlY2VwdG9yQ29sb3IsIFJlY2VwdG9yU2hhcGUgfSBmcm9tICcuL3R5cGVzJztcblxuLyoqXG4gKiBEcmF3cyBhIGNyaXNwIG5lb24tdmVjdG9yIGdlb21ldHJpYyByZWNlcHRvciBzaGFwZSBjZW50ZXJlZCBhdCAoY3gsIGN5KS5cbiAqIFVzZWQgZm9yIGJvdGggQW50aWdlbiBsb2NrLXNvY2tldHMgYW5kIEFkYXB0aXZlIERlZmVuZGVyIHJlY2VwdG9yIGtleXMuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBkcmF3UmVjZXB0b3JTaGFwZShcbiAgZzogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzLFxuICBzaGFwZTogUmVjZXB0b3JTaGFwZSxcbiAgY29sb3I6IFJlY2VwdG9yQ29sb3IsXG4gIGN4OiBudW1iZXIsXG4gIGN5OiBudW1iZXIsXG4gIHJhZGl1czogbnVtYmVyLFxuICBvcHRpb25zPzoge1xuICAgIGhvbGxvdz86IGJvb2xlYW47XG4gICAgYWxwaGE/OiBudW1iZXI7XG4gICAgZ2xvdz86IGJvb2xlYW47XG4gICAgcm90YXRpb24/OiBudW1iZXI7XG4gIH1cbik6IHZvaWQge1xuICBjb25zdCBwYWxldHRlID0gUkVDRVBUT1JfQ09MT1JTW2NvbG9yXTtcbiAgY29uc3QgYWxwaGEgPSBvcHRpb25zPy5hbHBoYSA/PyAxO1xuICBjb25zdCBob2xsb3cgPSBvcHRpb25zPy5ob2xsb3cgPz8gZmFsc2U7XG4gIGNvbnN0IGdsb3cgPSBvcHRpb25zPy5nbG93ID8/IHRydWU7XG4gIGNvbnN0IHJvdCA9IG9wdGlvbnM/LnJvdGF0aW9uID8/IDA7XG5cbiAgaWYgKGdsb3cpIHtcbiAgICBkcmF3U2hhcGVQYXRoKGcsIHNoYXBlLCBjeCwgY3ksIHJhZGl1cyAqIDEuMTgsIHJvdCk7XG4gICAgZy5saW5lU3R5bGUoTWF0aC5tYXgoNCwgcmFkaXVzICogMC4yOCksIHBhbGV0dGUuaGV4LCAwLjIyICogYWxwaGEpO1xuICAgIGcuc3Ryb2tlUGF0aCgpO1xuICB9XG5cbiAgZHJhd1NoYXBlUGF0aChnLCBzaGFwZSwgY3gsIGN5LCByYWRpdXMsIHJvdCk7XG4gIGlmIChob2xsb3cpIHtcbiAgICBnLmZpbGxTdHlsZShwYWxldHRlLmRhcmtIZXgsIDAuNDUgKiBhbHBoYSk7XG4gICAgZy5maWxsUGF0aCgpO1xuICAgIGcubGluZVN0eWxlKE1hdGgubWF4KDIuNSwgcmFkaXVzICogMC4xNCksIHBhbGV0dGUuaGV4LCBhbHBoYSk7XG4gICAgZy5zdHJva2VQYXRoKCk7XG4gIH0gZWxzZSB7XG4gICAgZy5maWxsU3R5bGUocGFsZXR0ZS5oZXgsIDAuMjYgKiBhbHBoYSk7XG4gICAgZy5maWxsUGF0aCgpO1xuICAgIGcubGluZVN0eWxlKE1hdGgubWF4KDIuNSwgcmFkaXVzICogMC4xNCksIHBhbGV0dGUuaGV4LCBhbHBoYSk7XG4gICAgZy5zdHJva2VQYXRoKCk7XG4gICAgLy8gQ3Jpc3AgYnJpZ2h0IGlubmVyIGNvcmUgc3Ryb2tlIGZvciB1bm1pc3Rha2FibGUgbmVvbi12ZWN0b3IgcmVhZFxuICAgIGlmIChzaGFwZSAhPT0gJ2NyZXNjZW50Jykge1xuICAgICAgZHJhd1NoYXBlUGF0aChnLCBzaGFwZSwgY3gsIGN5LCByYWRpdXMgKiAwLjYyLCByb3QpO1xuICAgICAgZy5saW5lU3R5bGUoTWF0aC5tYXgoMS4yLCByYWRpdXMgKiAwLjA3KSwgMHhmZmZmZmYsIDAuNzIgKiBhbHBoYSk7XG4gICAgICBnLnN0cm9rZVBhdGgoKTtcbiAgICB9XG4gIH1cbn1cblxuZnVuY3Rpb24gZHJhd1NoYXBlUGF0aChcbiAgZzogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzLFxuICBzaGFwZTogUmVjZXB0b3JTaGFwZSxcbiAgY3g6IG51bWJlcixcbiAgY3k6IG51bWJlcixcbiAgcjogbnVtYmVyLFxuICByb3Q6IG51bWJlclxuKTogdm9pZCB7XG4gIGcuYmVnaW5QYXRoKCk7XG4gIGlmIChzaGFwZSA9PT0gJ3RyaWFuZ2xlJykge1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgMzsgaSsrKSB7XG4gICAgICBjb25zdCBhID0gcm90IC0gTWF0aC5QSSAvIDIgKyAoaSAqIE1hdGguUEkgKiAyKSAvIDM7XG4gICAgICBjb25zdCB4ID0gY3ggKyBNYXRoLmNvcyhhKSAqIHI7XG4gICAgICBjb25zdCB5ID0gY3kgKyBNYXRoLnNpbihhKSAqIHI7XG4gICAgICBpZiAoaSA9PT0gMCkgZy5tb3ZlVG8oeCwgeSk7XG4gICAgICBlbHNlIGcubGluZVRvKHgsIHkpO1xuICAgIH1cbiAgICBnLmNsb3NlUGF0aCgpO1xuICB9IGVsc2UgaWYgKHNoYXBlID09PSAnaGV4YWdvbicpIHtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDY7IGkrKykge1xuICAgICAgY29uc3QgYSA9IHJvdCArIChpICogTWF0aC5QSSkgLyAzO1xuICAgICAgY29uc3QgeCA9IGN4ICsgTWF0aC5jb3MoYSkgKiByO1xuICAgICAgY29uc3QgeSA9IGN5ICsgTWF0aC5zaW4oYSkgKiByO1xuICAgICAgaWYgKGkgPT09IDApIGcubW92ZVRvKHgsIHkpO1xuICAgICAgZWxzZSBnLmxpbmVUbyh4LCB5KTtcbiAgICB9XG4gICAgZy5jbG9zZVBhdGgoKTtcbiAgfSBlbHNlIGlmIChzaGFwZSA9PT0gJ2RpYW1vbmQnKSB7XG4gICAgY29uc3QgcHRzID0gW1xuICAgICAgeyB4OiAwLCB5OiAtciAqIDEuMTIgfSxcbiAgICAgIHsgeDogciAqIDAuODUsIHk6IDAgfSxcbiAgICAgIHsgeDogMCwgeTogciAqIDEuMTIgfSxcbiAgICAgIHsgeDogLXIgKiAwLjg1LCB5OiAwIH0sXG4gICAgXTtcbiAgICBwdHMuZm9yRWFjaCgocCwgaWR4KSA9PiB7XG4gICAgICBjb25zdCByeCA9IGN4ICsgcC54ICogTWF0aC5jb3Mocm90KSAtIHAueSAqIE1hdGguc2luKHJvdCk7XG4gICAgICBjb25zdCByeSA9IGN5ICsgcC54ICogTWF0aC5zaW4ocm90KSArIHAueSAqIE1hdGguY29zKHJvdCk7XG4gICAgICBpZiAoaWR4ID09PSAwKSBnLm1vdmVUbyhyeCwgcnkpO1xuICAgICAgZWxzZSBnLmxpbmVUbyhyeCwgcnkpO1xuICAgIH0pO1xuICAgIGcuY2xvc2VQYXRoKCk7XG4gIH0gZWxzZSBpZiAoc2hhcGUgPT09ICdjcmVzY2VudCcpIHtcbiAgICAvLyBDcmlzcCB2ZWN0b3IgY3Jlc2NlbnQgKDEwIG91dGVyIGFyYyBwb2ludHMgKyA4IGlubmVyIGFyYyBwb2ludHMpXG4gICAgY29uc3Qgb3V0ZXJTdGVwcyA9IDEyO1xuICAgIGNvbnN0IHN0YXJ0QSA9IHJvdCAtIE1hdGguUEkgKiAwLjcyO1xuICAgIGNvbnN0IGVuZEEgPSByb3QgKyBNYXRoLlBJICogMC43MjtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8PSBvdXRlclN0ZXBzOyBpKyspIHtcbiAgICAgIGNvbnN0IHQgPSBpIC8gb3V0ZXJTdGVwcztcbiAgICAgIGNvbnN0IGEgPSBzdGFydEEgKyAoZW5kQSAtIHN0YXJ0QSkgKiB0O1xuICAgICAgY29uc3QgeCA9IGN4ICsgTWF0aC5jb3MoYSkgKiByO1xuICAgICAgY29uc3QgeSA9IGN5ICsgTWF0aC5zaW4oYSkgKiByO1xuICAgICAgaWYgKGkgPT09IDApIGcubW92ZVRvKHgsIHkpO1xuICAgICAgZWxzZSBnLmxpbmVUbyh4LCB5KTtcbiAgICB9XG4gICAgY29uc3QgaW5uZXJTdGVwcyA9IDEwO1xuICAgIGNvbnN0IG9mZnNldFggPSBNYXRoLmNvcyhyb3QpICogciAqIDAuNDI7XG4gICAgY29uc3Qgb2Zmc2V0WSA9IE1hdGguc2luKHJvdCkgKiByICogMC40MjtcbiAgICBmb3IgKGxldCBpID0gaW5uZXJTdGVwczsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IHQgPSBpIC8gaW5uZXJTdGVwcztcbiAgICAgIGNvbnN0IGEgPSBzdGFydEEgKyAoZW5kQSAtIHN0YXJ0QSkgKiB0O1xuICAgICAgY29uc3QgeCA9IGN4ICsgb2Zmc2V0WCArIE1hdGguY29zKGEpICogKHIgKiAwLjcyKTtcbiAgICAgIGNvbnN0IHkgPSBjeSArIG9mZnNldFkgKyBNYXRoLnNpbihhKSAqIChyICogMC43Mik7XG4gICAgICBnLmxpbmVUbyh4LCB5KTtcbiAgICB9XG4gICAgZy5jbG9zZVBhdGgoKTtcbiAgfSBlbHNlIHtcbiAgICAvLyA1LXBvaW50IGNyaXNwIHN0YXItbm90Y2hcbiAgICBjb25zdCBzcGlrZXMgPSA1O1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgc3Bpa2VzICogMjsgaSsrKSB7XG4gICAgICBjb25zdCByYWQgPSBpICUgMiA9PT0gMCA/IHIgKiAxLjA4IDogciAqIDAuNDg7XG4gICAgICBjb25zdCBhID0gcm90IC0gTWF0aC5QSSAvIDIgKyAoaSAqIE1hdGguUEkpIC8gc3Bpa2VzO1xuICAgICAgY29uc3QgeCA9IGN4ICsgTWF0aC5jb3MoYSkgKiByYWQ7XG4gICAgICBjb25zdCB5ID0gY3kgKyBNYXRoLnNpbihhKSAqIHJhZDtcbiAgICAgIGlmIChpID09PSAwKSBnLm1vdmVUbyh4LCB5KTtcbiAgICAgIGVsc2UgZy5saW5lVG8oeCwgeSk7XG4gICAgfVxuICAgIGcuY2xvc2VQYXRoKCk7XG4gIH1cbn1cblxuLyoqXG4gKiBEcmF3cyBhIE5haXZlIEItQ2VsbCBvciBULUNlbGwgY2FycnlpbmcgaXRzIHNoYXBlLWNvZGVkIGdlb21ldHJpYyByZWNlcHRvci5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGRyYXdJbW11bmVDZWxsKFxuICBnOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3MsXG4gIGN4OiBudW1iZXIsXG4gIGN5OiBudW1iZXIsXG4gIHJhZGl1czogbnVtYmVyLFxuICBraW5kOiBDZWxsS2luZCxcbiAgc2hhcGU6IFJlY2VwdG9yU2hhcGUsXG4gIGNvbG9yOiBSZWNlcHRvckNvbG9yLFxuICBvcHRpb25zPzoge1xuICAgIGhpZ2hsaWdodGVkPzogYm9vbGVhbjtcbiAgICBjbG9nZ2VkPzogYm9vbGVhbjtcbiAgICBwdWxzZT86IG51bWJlcjtcbiAgICBhbHBoYT86IG51bWJlcjtcbiAgfVxuKTogdm9pZCB7XG4gIGNvbnN0IHBhbGV0dGUgPSBSRUNFUFRPUl9DT0xPUlNbY29sb3JdO1xuICBjb25zdCBhbHBoYSA9IG9wdGlvbnM/LmFscGhhID8/IDE7XG4gIGNvbnN0IHB1bHNlID0gb3B0aW9ucz8ucHVsc2UgPz8gMDtcbiAgY29uc3QgaGlnaGxpZ2h0ZWQgPSBvcHRpb25zPy5oaWdobGlnaHRlZCA/PyBmYWxzZTtcbiAgY29uc3QgY2xvZ2dlZCA9IG9wdGlvbnM/LmNsb2dnZWQgPz8gZmFsc2U7XG5cbiAgLy8gT3V0ZXIgc2VsZWN0aW9uIGhhbG9cbiAgaWYgKGhpZ2hsaWdodGVkKSB7XG4gICAgZy5saW5lU3R5bGUoMywgMHhmZmZmZmYsIDAuOSAqIGFscGhhKTtcbiAgICBnLnN0cm9rZUNpcmNsZShjeCwgY3ksIHJhZGl1cyAqICgxLjI0ICsgTWF0aC5zaW4ocHVsc2UgKiA2KSAqIDAuMDQpKTtcbiAgICBnLmxpbmVTdHlsZSg2LCBwYWxldHRlLmhleCwgMC4yNSAqIGFscGhhKTtcbiAgICBnLnN0cm9rZUNpcmNsZShjeCwgY3ksIHJhZGl1cyAqIDEuMzIpO1xuICB9IGVsc2UgaWYgKGNsb2dnZWQpIHtcbiAgICBnLmxpbmVTdHlsZSgyLjUsIDB4ZmY5ZDAwLCAoMC41NSArIDAuMzUgKiBNYXRoLnNpbihwdWxzZSAqIDgpKSAqIGFscGhhKTtcbiAgICBnLnN0cm9rZUNpcmNsZShjeCwgY3ksIHJhZGl1cyAqIDEuMTgpO1xuICB9XG5cbiAgLy8gVHJhbnNsdWNlbnQgY2VsbCBib2R5XG4gIGcuZmlsbFN0eWxlKDB4MDcxYjJhLCAwLjkyICogYWxwaGEpO1xuICBnLmZpbGxDaXJjbGUoY3gsIGN5LCByYWRpdXMpO1xuXG4gIC8vIElubmVyIG1lbWJyYW5lIHJpbmcgKEItQ2VsbHMgaGF2ZSBkb3VibGUgY3lhbi10aW50ZWQgcmluZywgVC1DZWxscyBoYXZlIGRhc2hlZC1mZWVsIGRvdWJsZSBib3JkZXIpXG4gIGcubGluZVN0eWxlKDIuMiwgcGFsZXR0ZS5oZXgsIDAuODUgKiBhbHBoYSk7XG4gIGcuc3Ryb2tlQ2lyY2xlKGN4LCBjeSwgcmFkaXVzKTtcblxuICAvLyBTdWJ0bGUgYmlvbG9naWNhbCByZWNlcHRvciBzdGVtIG9uIHJpZ2h0IHNpZGUgKGtleXdheSBjdWUpXG4gIGcubGluZVN0eWxlKDIuNSwgcGFsZXR0ZS5oZXgsIDAuOSAqIGFscGhhKTtcbiAgZy5iZWdpblBhdGgoKTtcbiAgZy5tb3ZlVG8oY3ggKyByYWRpdXMgKiAwLjgyLCBjeSAtIHJhZGl1cyAqIDAuMTYpO1xuICBnLmxpbmVUbyhjeCArIHJhZGl1cyAqIDEuMTQsIGN5IC0gcmFkaXVzICogMC4yOCk7XG4gIGcubW92ZVRvKGN4ICsgcmFkaXVzICogMC44MiwgY3kgKyByYWRpdXMgKiAwLjE2KTtcbiAgZy5saW5lVG8oY3ggKyByYWRpdXMgKiAxLjE0LCBjeSArIHJhZGl1cyAqIDAuMjgpO1xuICBnLnN0cm9rZVBhdGgoKTtcblxuICAvLyBJbm5lciBudWNsZXVzIHRpbnRcbiAgZy5maWxsU3R5bGUocGFsZXR0ZS5kYXJrSGV4LCAwLjU1ICogYWxwaGEpO1xuICBnLmZpbGxDaXJjbGUoY3gsIGN5LCByYWRpdXMgKiAwLjc4KTtcblxuICAvLyBQcm9taW5lbnQgZ2VvbWV0cmljIHJlY2VwdG9yIGluIGNlbnRlclxuICBkcmF3UmVjZXB0b3JTaGFwZShnLCBzaGFwZSwgY29sb3IsIGN4LCBjeSwgcmFkaXVzICogMC41NCwge1xuICAgIGdsb3c6IHRydWUsXG4gICAgYWxwaGEsXG4gIH0pO1xuXG4gIC8vIFNtYWxsIEIgLyBUIGluZGljYXRvciBkb3Qgb24gbGVmdCBlZGdlXG4gIGNvbnN0IGJhZGdlQ29sb3IgPSBraW5kID09PSAnQi1DZWxsJyA/IDB4MDBmNWZmIDogMHhmZmQxNDc7XG4gIGcuZmlsbFN0eWxlKGJhZGdlQ29sb3IsIDAuOTUgKiBhbHBoYSk7XG4gIGcuZmlsbENpcmNsZShjeCAtIHJhZGl1cyAqIDAuODIsIGN5LCBNYXRoLm1heCgzLjUsIHJhZGl1cyAqIDAuMTYpKTtcbn1cblxuLyoqXG4gKiBEcmF3cyBhIHN0eWxpemVkIG5lb24tdmVjdG9yIFBhdGhvZ2VuIEJsdWVwcmludCB3aXRoIHNwaWt5IGNhcHNpZCBjb3JvbmEgYW5kIGhvbGxvdyBsb2NrIHNvY2tldC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGRyYXdBbnRpZ2VuQmx1ZXByaW50KFxuICBnOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3MsXG4gIGN4OiBudW1iZXIsXG4gIGN5OiBudW1iZXIsXG4gIHJhZGl1czogbnVtYmVyLFxuICBzaGFwZTogUmVjZXB0b3JTaGFwZSxcbiAgY29sb3I6IFJlY2VwdG9yQ29sb3IsXG4gIHRpbWVTZWM6IG51bWJlcixcbiAgZGFuZ2VyUmF0aW86IG51bWJlclxuKTogdm9pZCB7XG4gIGNvbnN0IHBhbGV0dGUgPSBSRUNFUFRPUl9DT0xPUlNbY29sb3JdO1xuICBjb25zdCBzcGlrZXMgPSAxMjtcbiAgY29uc3Qgc3BpbiA9IHRpbWVTZWMgKiAwLjQ1O1xuXG4gIC8vIERhbmdlciBhdXJhIGlmIGJyZWFjaCB0aW1lciBpcyBnZXR0aW5nIHRpZ2h0XG4gIGlmIChkYW5nZXJSYXRpbyA+IDAuNjUpIHtcbiAgICBjb25zdCBibGluayA9IDAuMjIgKyAwLjIyICogTWF0aC5zaW4odGltZVNlYyAqIDEyKTtcbiAgICBnLmZpbGxTdHlsZSgweGZmM2I1YywgYmxpbmspO1xuICAgIGcuZmlsbENpcmNsZShjeCwgY3ksIHJhZGl1cyAqIDEuMjUpO1xuICB9XG5cbiAgLy8gT3V0ZXIgc3Bpa3kgcGF0aG9nZW4gY2Fwc2lkXG4gIGcubGluZVN0eWxlKDIsIHBhbGV0dGUuaGV4LCAwLjU1KTtcbiAgZm9yIChsZXQgaSA9IDA7IGkgPCBzcGlrZXM7IGkrKykge1xuICAgIGNvbnN0IGEgPSBzcGluICsgKGkgKiBNYXRoLlBJICogMikgLyBzcGlrZXM7XG4gICAgY29uc3QgeDEgPSBjeCArIE1hdGguY29zKGEpICogKHJhZGl1cyAqIDAuODYpO1xuICAgIGNvbnN0IHkxID0gY3kgKyBNYXRoLnNpbihhKSAqIChyYWRpdXMgKiAwLjg2KTtcbiAgICBjb25zdCB4MiA9IGN4ICsgTWF0aC5jb3MoYSkgKiAocmFkaXVzICogMS4xMik7XG4gICAgY29uc3QgeTIgPSBjeSArIE1hdGguc2luKGEpICogKHJhZGl1cyAqIDEuMTIpO1xuICAgIGcuYmVnaW5QYXRoKCk7XG4gICAgZy5tb3ZlVG8oeDEsIHkxKTtcbiAgICBnLmxpbmVUbyh4MiwgeTIpO1xuICAgIGcuc3Ryb2tlUGF0aCgpO1xuICAgIGcuZmlsbFN0eWxlKHBhbGV0dGUuaGV4LCAwLjg1KTtcbiAgICBnLmZpbGxDaXJjbGUoeDIsIHkyLCBNYXRoLm1heCgyLjUsIHJhZGl1cyAqIDAuMDY1KSk7XG4gIH1cblxuICAvLyBEYXJrIGJsdWVwcmludCBjb3JlIHBsYXRlXG4gIGcuZmlsbFN0eWxlKDB4MDUxMjFkLCAwLjk1KTtcbiAgZy5maWxsQ2lyY2xlKGN4LCBjeSwgcmFkaXVzICogMC44OCk7XG4gIGcubGluZVN0eWxlKDIuNSwgcGFsZXR0ZS5oZXgsIDAuODUpO1xuICBnLnN0cm9rZUNpcmNsZShjeCwgY3ksIHJhZGl1cyAqIDAuODgpO1xuXG4gIC8vIEhvbGxvdyBsb2NrLWFuZC1rZXkgcmVjZXB0b3Igc29ja2V0IGluIHRoZSBjZW50ZXJcbiAgZHJhd1JlY2VwdG9yU2hhcGUoZywgc2hhcGUsIGNvbG9yLCBjeCwgY3ksIHJhZGl1cyAqIDAuNTQsIHtcbiAgICBob2xsb3c6IHRydWUsXG4gICAgZ2xvdzogdHJ1ZSxcbiAgfSk7XG59XG5cbi8qKlxuICogRHJhd3MgdGhlIEhlbHBlciBULUNlbGwgY28tc3RpbXVsYXRvciBkcm9uZSAoU3RlcCAyIHZlcmlmaWNhdGlvbiB1bml0KS5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGRyYXdIZWxwZXJUQ2VsbChcbiAgZzogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzLFxuICBjeDogbnVtYmVyLFxuICBjeTogbnVtYmVyLFxuICByYWRpdXM6IG51bWJlcixcbiAgYWN0aXZlOiBib29sZWFuLFxuICB0aW1lU2VjOiBudW1iZXJcbik6IHZvaWQge1xuICBjb25zdCBnbG93Q29sb3IgPSBhY3RpdmUgPyAweDRjZmY4OCA6IDB4M2I2Yzg1O1xuICBjb25zdCBwdWxzZSA9IGFjdGl2ZSA/IDEgKyAwLjA4ICogTWF0aC5zaW4odGltZVNlYyAqIDkpIDogMTtcblxuICBpZiAoYWN0aXZlKSB7XG4gICAgZy5saW5lU3R5bGUoNSwgMHg0Y2ZmODgsIDAuMjUpO1xuICAgIGcuc3Ryb2tlQ2lyY2xlKGN4LCBjeSwgcmFkaXVzICogMS4yOCAqIHB1bHNlKTtcbiAgfVxuXG4gIGcuZmlsbFN0eWxlKDB4MDgyMjMzLCAwLjk1KTtcbiAgZy5maWxsQ2lyY2xlKGN4LCBjeSwgcmFkaXVzICogcHVsc2UpO1xuICBnLmxpbmVTdHlsZSgyLjUsIGdsb3dDb2xvciwgYWN0aXZlID8gMSA6IDAuNjUpO1xuICBnLnN0cm9rZUNpcmNsZShjeCwgY3ksIHJhZGl1cyAqIHB1bHNlKTtcblxuICAvLyBJbm5lciBoZXhhZ29uIGVtYmxlbVxuICBkcmF3U2hhcGVQYXRoKGcsICdoZXhhZ29uJywgY3gsIGN5LCByYWRpdXMgKiAwLjUyICogcHVsc2UsIHRpbWVTZWMgKiAwLjYpO1xuICBnLmxpbmVTdHlsZSgxLjgsIGFjdGl2ZSA/IDB4ZmZmZmZmIDogMHg2YmE2YmYsIGFjdGl2ZSA/IDAuOSA6IDAuNSk7XG4gIGcuc3Ryb2tlUGF0aCgpO1xuXG4gIC8vIENvLXN0aW11bGF0aW9uIGRvd253YXJkIHByb25nXG4gIGcubGluZVN0eWxlKDIuNSwgZ2xvd0NvbG9yLCBhY3RpdmUgPyAxIDogMC41KTtcbiAgZy5iZWdpblBhdGgoKTtcbiAgZy5tb3ZlVG8oY3ggLSByYWRpdXMgKiAwLjI4LCBjeSArIHJhZGl1cyAqIDAuODgpO1xuICBnLmxpbmVUbyhjeCwgY3kgKyByYWRpdXMgKiAxLjI4KTtcbiAgZy5saW5lVG8oY3ggKyByYWRpdXMgKiAwLjI4LCBjeSArIHJhZGl1cyAqIDAuODgpO1xuICBnLnN0cm9rZVBhdGgoKTtcbn1cbiJdLAogICJtYXBwaW5ncyI6ICI7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7O0FBQUE7QUFBQTtBQUFBLGFBQU8sVUFBVSxXQUFXO0FBQUE7QUFBQTs7O0FDQTVCLE1BQUFBLGlCQUFtQjs7O0FDQW5CLHNCQUFtQjs7O0FDNERuQixNQUFNLDBCQUEwQjtBQUdoQyxNQUFNLG1CQUFtQixvQkFBSSxRQUEyQjtBQUV4RCxXQUFTLGdCQUE4QztBQUNyRCxXQUFRLFdBQStDO0FBQUEsRUFDekQ7QUFFQSxXQUFTLGdCQUNQLFNBQ0EsSUFDWTtBQUNaLFFBQUksaUJBQWlCLElBQUksT0FBTyxHQUFHO0FBQ2pDLGFBQU8sUUFBUSxPQUFPLElBQUksTUFBTSx3QkFBd0IsQ0FBQztBQUFBLElBQzNEO0FBQ0EsV0FBTyxJQUFJLFFBQVcsQ0FBQyxTQUFTLFdBQVc7QUFDekMsVUFBSSxVQUFVO0FBQ2QsWUFBTSxRQUFRLFdBQVcsTUFBTTtBQUM3QixZQUFJLFFBQVM7QUFDYixrQkFBVTtBQUNWLHlCQUFpQixJQUFJLE9BQU87QUFDNUIsZ0JBQVE7QUFBQSxVQUNOO0FBQUEsUUFDRjtBQUNBLGVBQU8sSUFBSSxNQUFNLHdCQUF3QixDQUFDO0FBQUEsTUFDNUMsR0FBRyx1QkFBdUI7QUFFMUIsY0FBUSxRQUFRLEVBQ2IsS0FBSyxFQUFFLEVBQ1A7QUFBQSxRQUNDLENBQUMsVUFBVTtBQUNULHVCQUFhLEtBQUs7QUFDbEIsY0FBSSxDQUFDLFNBQVM7QUFDWixzQkFBVTtBQUNWLG9CQUFRLEtBQUs7QUFBQSxVQUNmO0FBQUEsUUFDRjtBQUFBLFFBQ0EsQ0FBQyxRQUFRO0FBQ1AsdUJBQWEsS0FBSztBQUNsQixjQUFJLENBQUMsU0FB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
