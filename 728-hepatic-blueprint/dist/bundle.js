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

  // ../tmp/pf-build-phaser-shim-dMItrm/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-dMItrm/phaser-global-shim.cjs"(exports, module) {
      module.exports = globalThis.Phaser;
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
  var HepaticAudio = class {
    mgr;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.mgr = createAudio({
        bgmVolume: 0.34,
        sfxVolume: 0.72,
        muteStorageKey: "hepatic_blueprint_muted",
        defaultSfxMinGapMs: 55
      });
    }
    async preload() {
      if (this.loaded) return;
      this.loaded = true;
      await this.mgr.load({
        bgm: "assets/audio/bgm_hepatic_pulse.mp3",
        place_vessel: "assets/audio/sfx_place_vessel.wav",
        place_nutrient: "assets/audio/sfx_place_nutrient.wav",
        place_cell: "assets/audio/sfx_place_cell.wav",
        warning: "assets/audio/sfx_warning.wav",
        scar_clear: "assets/audio/sfx_scar_clear.wav",
        necrosis: "assets/audio/sfx_necrosis.wav",
        cycle: "assets/audio/sfx_cycle.wav",
        win: "assets/audio/sfx_win.wav",
        lose: "assets/audio/sfx_lose.wav"
      });
    }
    unlockAndStartBgm() {
      this.mgr.unlock();
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.mgr.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 600 });
      }
    }
    playPlace(tool) {
      const key = tool === "vessel" ? "place_vessel" : tool === "nutrient" ? "place_nutrient" : "place_cell";
      this.mgr.playSfx(key, { jitter: 0.06, volume: 0.78 });
    }
    playWarning() {
      this.mgr.playSfx("warning", { volume: 0.65, minGapMs: 450 });
    }
    playScarClear() {
      this.mgr.playSfx("scar_clear", { volume: 0.9, minGapMs: 120 });
    }
    playNecrosis() {
      this.mgr.playSfx("necrosis", { volume: 0.85, minGapMs: 150 });
    }
    playCycle() {
      this.mgr.playSfx("cycle", { volume: 0.42, minGapMs: 250 });
    }
    playWin() {
      this.mgr.playSfx("win", { volume: 0.9 });
    }
    playLose() {
      this.mgr.playSfx("lose", { volume: 0.85 });
    }
    toggleMute() {
      this.mgr.toggleMute();
      return this.mgr.isMuted();
    }
    isMuted() {
      return this.mgr.isMuted();
    }
  };

  // src/scenes/HepaticScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());

  // src/levels.ts
  var SECTORS = [
    {
      id: "sector-01",
      label: "SECTOR 01",
      name: "Lobule Alpha",
      subtitle: "Stabilize two early fibrosis pockets and restore 70% vascularized tissue.",
      gridSize: 7,
      targetRegenPct: 70,
      maxNecrosis: 4,
      cycleDurationSec: 5.8,
      startTokens: 9,
      baseIncome: 3,
      initialTiles: [
        // Vascular supply nodes
        { row: 1, col: 1, type: "vessel_node" },
        { row: 5, col: 5, type: "vessel_node" },
        // Initial vessels
        { row: 1, col: 2, type: "vessel" },
        { row: 5, col: 4, type: "vessel" },
        // Initial healthy hepatocytes
        { row: 2, col: 1, type: "hepatocyte", isDivider: true },
        { row: 2, col: 2, type: "hepatocyte" },
        { row: 4, col: 5, type: "hepatocyte", isDivider: true },
        { row: 4, col: 4, type: "hepatocyte" },
        // Active inflammatory scar zones
        { row: 1, col: 5, type: "scar" },
        { row: 2, col: 5, type: "scar" },
        { row: 5, col: 1, type: "scar" },
        { row: 4, col: 1, type: "scar" }
      ]
    },
    {
      id: "sector-02",
      label: "SECTOR 02",
      name: "Portal Ridge",
      subtitle: "Three fibrosis fronts threaten the central ridge. Route vessels fast.",
      gridSize: 8,
      targetRegenPct: 72,
      maxNecrosis: 5,
      cycleDurationSec: 5.2,
      startTokens: 10,
      baseIncome: 3,
      initialTiles: [
        { row: 1, col: 1, type: "vessel_node" },
        { row: 6, col: 6, type: "vessel_node" },
        { row: 1, col: 2, type: "vessel" },
        { row: 2, col: 1, type: "vessel" },
        { row: 6, col: 5, type: "vessel" },
        { row: 2, col: 2, type: "hepatocyte", isDivider: true },
        { row: 5, col: 6, type: "hepatocyte", isDivider: true },
        { row: 5, col: 5, type: "hepatocyte" },
        // Scar zone A (top right)
        { row: 1, col: 6, type: "scar" },
        { row: 2, col: 6, type: "scar" },
        // Scar zone B (center)
        { row: 3, col: 3, type: "scar" },
        { row: 3, col: 4, type: "scar" },
        // Scar zone C (bottom left)
        { row: 6, col: 1, type: "scar" },
        { row: 6, col: 2, type: "scar" }
      ]
    },
    {
      id: "sector-03",
      label: "SECTOR 03",
      name: "Sinusoid Crossing",
      subtitle: "Bridge three arterial hubs across a scarred central corridor.",
      gridSize: 8,
      targetRegenPct: 74,
      maxNecrosis: 5,
      cycleDurationSec: 4.8,
      startTokens: 11,
      baseIncome: 3,
      initialTiles: [
        { row: 0, col: 3, type: "vessel_node" },
        { row: 7, col: 4, type: "vessel_node" },
        { row: 3, col: 0, type: "vessel_node" },
        { row: 1, col: 3, type: "vessel" },
        { row: 6, col: 4, type: "vessel" },
        { row: 3, col: 1, type: "vessel" },
        { row: 1, col: 2, type: "hepatocyte", isDivider: true },
        { row: 1, col: 4, type: "hepatocyte" },
        { row: 6, col: 3, type: "hepatocyte", isDivider: true },
        { row: 4, col: 1, type: "hepatocyte" },
        // Four scar pockets
        { row: 2, col: 5, type: "scar" },
        { row: 2, col: 6, type: "scar" },
        { row: 4, col: 4, type: "scar" },
        { row: 5, col: 6, type: "scar" },
        { row: 5, col: 1, type: "scar" },
        { row: 6, col: 1, type: "scar" }
      ]
    },
    {
      id: "sector-04",
      label: "SECTOR 04",
      name: "Hepatic Core",
      subtitle: "Full 9\xD79 lobule crisis. Outpace four aggressive fibrosis clusters.",
      gridSize: 9,
      targetRegenPct: 75,
      maxNecrosis: 6,
      cycleDurationSec: 4.5,
      startTokens: 13,
      baseIncome: 4,
      initialTiles: [
        { row: 1, col: 1, type: "vessel_node" },
        { row: 1, col: 7, type: "vessel_node" },
        { row: 7, col: 4, type: "vessel_node" },
        { row: 2, col: 1, type: "vessel" },
        { row: 2, col: 7, type: "vessel" },
        { row: 6, col: 4, type: "vessel" },
        { row: 1, col: 2, type: "hepatocyte", isDivider: true },
        { row: 1, col: 6, type: "hepatocyte", isDivider: true },
        { row: 7, col: 3, type: "hepatocyte", isDivider: true },
        { row: 7, col: 5, type: "hepatocyte" },
        // Scar clusters
        { row: 3, col: 3, type: "scar" },
        { row: 3, col: 4, type: "scar" },
        { row: 4, col: 5, type: "scar" },
        { row: 4, col: 1, type: "scar" },
        { row: 5, col: 1, type: "scar" },
        { row: 4, col: 7, type: "scar" },
        { row: 5, col: 7, type: "scar" },
        { row: 7, col: 7, type: "scar" }
      ]
    }
  ];

  // src/types.ts
  var TOOL_COSTS = {
    vessel: 2,
    nutrient: 3,
    hepatocyte: 2
  };
  var TOOL_HINTS = {
    vessel: "Blood Vessel (2): Connect to existing red vessels to extend vascular supply and relieve adjacent scar pressure.",
    nutrient: "Nutrient Tile (3): Boosts 3\xD73 area \u2014 doubles hepatocyte division speed and shields neighbors from fibrosis.",
    hepatocyte: "Hepatocyte Divider (2): Proliferates into adjacent empty tiles when vascularized; surround scars to clear them!"
  };

  // src/simulation.ts
  var ORTHO_DIRS = [
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1]
  ];
  var HepaticSimulation = class {
    sector;
    sectorIndex = 0;
    grid = [];
    screen = "title";
    tokens = 0;
    score = 0;
    cycleCount = 0;
    cycleTimer = 0;
    selectedTool = "vessel";
    scarsCleared = 0;
    necrosisCount = 0;
    loseReason = "";
    rngState = 1337;
    constructor(sector, sectorIndex = 0) {
      this.sector = sector;
      this.sectorIndex = sectorIndex;
      this.reset(sector, sectorIndex, "title");
    }
    reset(sector, sectorIndex, screen = "playing") {
      this.sector = sector;
      this.sectorIndex = sectorIndex;
      this.screen = screen;
      this.tokens = sector.startTokens;
      this.score = 0;
      this.cycleCount = 0;
      this.cycleTimer = 0;
      this.scarsCleared = 0;
      this.necrosisCount = 0;
      this.loseReason = "";
      this.rngState = 1009 + sectorIndex * 7919;
      const n = sector.gridSize;
      this.grid = [];
      for (let r = 0; r < n; r++) {
        const row = [];
        for (let c = 0; c < n; c++) {
          row.push({
            row: r,
            col: c,
            type: "empty",
            vascularized: false,
            vesselConnected: false,
            nourished: false,
            scarPressure: 0,
            warned: false,
            divisionCharge: 0,
            isDivider: false,
            phase: (r * 7 + c * 13) % 16 * 0.4
          });
        }
        this.grid.push(row);
      }
      for (const p of sector.initialTiles) {
        if (this.inBounds(p.row, p.col)) {
          const cell = this.grid[p.row][p.col];
          cell.type = p.type;
          cell.isDivider = Boolean(p.isDivider);
        }
      }
      this.recomputeFieldState();
      this.updateWarnings();
    }
    nextRand() {
      this.rngState = this.rngState * 1664525 + 1013904223 >>> 0;
      return this.rngState / 4294967296;
    }
    inBounds(r, c) {
      return r >= 0 && c >= 0 && r < this.sector.gridSize && c < this.sector.gridSize;
    }
    isHealthyType(t) {
      return t === "vessel_node" || t === "vessel" || t === "nutrient" || t === "hepatocyte";
    }
    canPlace(row, col, tool = this.selectedTool) {
      if (this.screen !== "playing") return false;
      if (!this.inBounds(row, col)) return false;
      if (this.tokens < TOOL_COSTS[tool]) return false;
      const cell = this.grid[row][col];
      if (cell.type !== "empty") return false;
      if (tool === "vessel") {
        return this.getOrthoNeighbors(row, col).some(
          (nb) => (nb.type === "vessel_node" || nb.type === "vessel") && nb.vesselConnected
        );
      }
      return true;
    }
    getValidPlacementCells(tool = this.selectedTool) {
      const result = [];
      if (this.screen !== "playing") return result;
      const n = this.sector.gridSize;
      for (let r = 0; r < n; r++) {
        for (let c = 0; c < n; c++) {
          if (this.canPlace(r, c, tool)) {
            result.push({ row: r, col: c });
          }
        }
      }
      return result;
    }
    placeTile(row, col, tool = this.selectedTool) {
      if (!this.canPlace(row, col, tool)) return [];
      const events = [];
      const cell = this.grid[row][col];
      this.tokens -= TOOL_COSTS[tool];
      if (tool === "vessel") {
        cell.type = "vessel";
        cell.scarPressure = 0;
        cell.warned = false;
        for (const nb of this.getOrthoNeighbors(row, col)) {
          if (this.isHealthyType(nb.type) || nb.type === "empty") {
            nb.scarPressure = Math.max(0, nb.scarPressure - 1);
          }
        }
      } else if (tool === "nutrient") {
        cell.type = "nutrient";
        cell.scarPressure = 0;
        cell.warned = false;
        for (const nb of this.getRadiusNeighbors(row, col, 1)) {
          if (nb.type !== "scar" && nb.type !== "necrosis") {
            nb.scarPressure = Math.max(0, nb.scarPressure - 1);
          }
        }
      } else {
        cell.type = "hepatocyte";
        cell.isDivider = true;
        cell.divisionCharge = 1;
        cell.scarPressure = 0;
        cell.warned = false;
      }
      this.score += 20;
      events.push({ type: "placed", row, col, tool });
      this.recomputeFieldState();
      const clearedEvents = this.resolveClearedScarZones();
      events.push(...clearedEvents);
      this.recomputeFieldState();
      this.updateWarnings();
      events.push(...this.checkWinLoss());
      return events;
    }
    update(dtSec) {
      if (this.screen !== "playing") return [];
      const events = [];
      this.cycleTimer += dtSec;
      while (this.cycleTimer >= this.sector.cycleDurationSec && this.screen === "playing") {
        this.cycleTimer -= this.sector.cycleDurationSec;
        events.push(...this.stepCycle());
      }
      return events;
    }
    stepCycle() {
      if (this.screen !== "playing") return [];
      const events = [];
      this.cycleCount += 1;
      this.cycleTimer = 0;
      this.recomputeFieldState();
      let connectedVessels = 0;
      for (const row of this.grid) {
        for (const c of row) {
          if ((c.type === "vessel" || c.type === "vessel_node") && c.vesselConnected) {
            connectedVessels++;
          }
        }
      }
      const income = this.sector.baseIncome + Math.floor(connectedVessels / 4);
      this.tokens = Math.min(30, this.tokens + income);
      events.push({ type: "cycle_tick", cycle: this.cycleCount, income });
      for (const row of this.grid) {
        for (const c of row) {
          if (c.nourished && c.scarPressure > 0 && c.type !== "scar" && c.type !== "necrosis") {
            c.scarPressure = Math.max(0, c.scarPressure - 1);
          }
        }
      }
      const toScar = [];
      const toNecrosis = [];
      for (const row of this.grid) {
        for (const c of row) {
          if (c.type === "scar" || c.type === "necrosis" || c.type === "vessel_node") continue;
          const adjScars = this.getOrthoNeighbors(c.row, c.col).filter((nb) => nb.type === "scar").length;
          if (adjScars === 0) {
            c.scarPressure = Math.max(0, c.scarPressure - 1);
            continue;
          }
          const resistance = (c.nourished ? 1 : 0) + (c.vascularized && c.type === "hepatocyte" ? 0.5 : 0);
          const pressureGain = adjScars >= 2 ? 1.5 : Math.max(0.5, 1 - resistance * 0.45);
          if (c.warned) {
            const isWorkingTile = c.type === "hepatocyte" || c.type === "nutrient" || c.type === "vessel";
            if (isWorkingTile && (adjScars >= 2 || c.scarPressure >= 2)) {
              toNecrosis.push({ cell: c, lostType: c.type });
            } else {
              toScar.push(c);
            }
          } else {
            c.scarPressure = Math.min(2, c.scarPressure + pressureGain);
          }
        }
      }
      for (const c of toScar) {
        const wasWorking = c.type === "hepatocyte" || c.type === "nutrient" || c.type === "vessel";
        c.type = "scar";
        c.scarPressure = 0;
        c.warned = false;
        c.isDivider = false;
        c.divisionCharge = 0;
        if (wasWorking) {
          this.score = Math.max(0, this.score - 25);
        }
        events.push({ type: "scar_spread", row: c.row, col: c.col });
      }
      for (const item of toNecrosis) {
        const c = item.cell;
        c.type = "necrosis";
        c.scarPressure = 0;
        c.warned = false;
        c.isDivider = false;
        c.divisionCharge = 0;
        this.necrosisCount += 1;
        this.score = Math.max(0, this.score - 60);
        events.push({ type: "necrosis", row: c.row, col: c.col, lostType: item.lostType });
      }
      this.recomputeFieldState();
      const newDivisions = [];
      const claimedTargets = /* @__PURE__ */ new Set();
      for (const row of this.grid) {
        for (const c of row) {
          if (c.type !== "hepatocyte" || !c.vascularized) continue;
          const gain = (c.isDivider ? 1 : 0.5) * (c.nourished ? 2 : 1);
          c.divisionCharge += gain;
          if (c.divisionCharge >= 2) {
            const candidates = this.getOrthoNeighbors(c.row, c.col).filter(
              (nb) => nb.type === "empty" && !claimedTargets.has(`${nb.row},${nb.col}`)
            );
            if (candidates.length > 0) {
              candidates.sort((a, b) => {
                const aScore = (a.vascularized ? 3 : 0) + (a.nourished ? 2 : 0) + this.getOrthoNeighbors(a.row, a.col).filter((x) => x.type === "scar").length * 2 + this.nextRand() * 0.5;
                const bScore = (b.vascularized ? 3 : 0) + (b.nourished ? 2 : 0) + this.getOrthoNeighbors(b.row, b.col).filter((x) => x.type === "scar").length * 2 + this.nextRand() * 0.5;
                return bScore - aScore;
              });
              const target = candidates[0];
              claimedTargets.add(`${target.row},${target.col}`);
              newDivisions.push({ from: c, to: target });
              c.divisionCharge = 0;
            } else {
              c.divisionCharge = 2;
            }
          }
        }
      }
      for (const d of newDivisions) {
        d.to.type = "hepatocyte";
        d.to.isDivider = false;
        d.to.divisionCharge = 0;
        d.to.scarPressure = 0;
        d.to.warned = false;
        this.score += 30;
        events.push({
          type: "divided",
          fromRow: d.from.row,
          fromCol: d.from.col,
          toRow: d.to.row,
          toCol: d.to.col
        });
      }
      this.recomputeFieldState();
      events.push(...this.resolveClearedScarZones());
      this.recomputeFieldState();
      const warnedCells = this.updateWarnings();
      if (warnedCells.length > 0) {
        events.push({ type: "warned", cells: warnedCells });
      }
      events.push(...this.checkWinLoss());
      return events;
    }
    getOrthoNeighbors(row, col) {
      const out = [];
      for (const [dr, dc] of ORTHO_DIRS) {
        const nr = row + dr;
        const nc = col + dc;
        if (this.inBounds(nr, nc)) {
          out.push(this.grid[nr][nc]);
        }
      }
      return out;
    }
    getRadiusNeighbors(row, col, radius) {
      const out = [];
      for (let dr = -radius; dr <= radius; dr++) {
        for (let dc = -radius; dc <= radius; dc++) {
          if (dr === 0 && dc === 0) continue;
          const nr = row + dr;
          const nc = col + dc;
          if (this.inBounds(nr, nc)) {
            out.push(this.grid[nr][nc]);
          }
        }
      }
      return out;
    }
    recomputeFieldState() {
      const n = this.sector.gridSize;
      for (let r = 0; r < n; r++) {
        for (let c = 0; c < n; c++) {
          const cell = this.grid[r][c];
          cell.vesselConnected = false;
          cell.vascularized = false;
          cell.nourished = false;
        }
      }
      const queue = [];
      for (let r = 0; r < n; r++) {
        for (let c = 0; c < n; c++) {
          const cell = this.grid[r][c];
          if (cell.type === "vessel_node") {
            cell.vesselConnected = true;
            queue.push(cell);
          }
        }
      }
      while (queue.length > 0) {
        const cur = queue.shift();
        for (const nb of this.getOrthoNeighbors(cur.row, cur.col)) {
          if ((nb.type === "vessel" || nb.type === "vessel_node") && !nb.vesselConnected) {
            nb.vesselConnected = true;
            queue.push(nb);
          }
        }
      }
      for (let r = 0; r < n; r++) {
        for (let c = 0; c < n; c++) {
          const cell = this.grid[r][c];
          if (cell.vesselConnected) {
            cell.vascularized = true;
            for (const nb of this.getOrthoNeighbors(r, c)) {
              nb.vascularized = true;
            }
          }
        }
      }
      for (let r = 0; r < n; r++) {
        for (let c = 0; c < n; c++) {
          const cell = this.grid[r][c];
          if (cell.type === "nutrient") {
            cell.nourished = true;
            for (const nb of this.getRadiusNeighbors(r, c, 1)) {
              nb.nourished = true;
            }
          }
        }
      }
    }
    getScarZones() {
      const n = this.sector.gridSize;
      const visited = /* @__PURE__ */ new Set();
      const zones = [];
      for (let r = 0; r < n; r++) {
        for (let c = 0; c < n; c++) {
          if (this.grid[r][c].type !== "scar") continue;
          const key = `${r},${c}`;
          if (visited.has(key)) continue;
          const cells = [];
          const stack = [this.grid[r][c]];
          visited.add(key);
          while (stack.length > 0) {
            const cur = stack.pop();
            cells.push({ row: cur.row, col: cur.col });
            for (const nb of this.getOrthoNeighbors(cur.row, cur.col)) {
              const nk = `${nb.row},${nb.col}`;
              if (nb.type === "scar" && !visited.has(nk)) {
                visited.add(nk);
                stack.push(nb);
              }
            }
          }
          const perimeterSet = /* @__PURE__ */ new Set();
          let openNeighbors = 0;
          let healthyNeighbors = 0;
          let vascularizedNeighbors = 0;
          for (const sc of cells) {
            for (const nb of this.getOrthoNeighbors(sc.row, sc.col)) {
              if (nb.type === "scar" || nb.type === "necrosis") continue;
              const pk = `${nb.row},${nb.col}`;
              if (perimeterSet.has(pk)) continue;
              perimeterSet.add(pk);
              if (nb.type === "empty") {
                openNeighbors++;
              } else if (this.isHealthyType(nb.type)) {
                healthyNeighbors++;
                if (nb.vascularized) vascularizedNeighbors++;
              }
            }
          }
          const totalBorder = openNeighbors + healthyNeighbors;
          const containmentRatio = totalBorder > 0 ? healthyNeighbors / totalBorder : 1;
          zones.push({
            cells,
            openNeighbors,
            healthyNeighbors,
            vascularizedNeighbors,
            containmentRatio
          });
        }
      }
      return zones;
    }
    resolveClearedScarZones() {
      const events = [];
      const zones = this.getScarZones();
      for (const zone of zones) {
        if (zone.openNeighbors === 0 && zone.healthyNeighbors >= 2 && zone.vascularizedNeighbors >= 1) {
          const dividedCells = [];
          for (const sc of zone.cells) {
            const cell = this.grid[sc.row][sc.col];
            cell.type = "hepatocyte";
            cell.isDivider = true;
            cell.divisionCharge = 1;
            cell.scarPressure = 0;
            cell.warned = false;
          }
          for (const sc of zone.cells) {
            for (const nb of this.getOrthoNeighbors(sc.row, sc.col)) {
              if (nb.type === "empty") {
                nb.type = "hepatocyte";
                nb.isDivider = false;
                nb.divisionCharge = 0;
                nb.scarPressure = 0;
                nb.warned = false;
                dividedCells.push({ row: nb.row, col: nb.col });
              } else if (this.isHealthyType(nb.type)) {
                nb.scarPressure = 0;
                nb.warned = false;
              }
            }
          }
          const bonusTokens = Math.min(8, 3 + zone.cells.length);
          this.tokens = Math.min(30, this.tokens + bonusTokens);
          this.scarsCleared += 1;
          this.score += 150 + zone.cells.length * 60;
          events.push({
            type: "scar_cleared",
            cells: zone.cells,
            bonusTokens,
            dividedCells
          });
        }
      }
      return events;
    }
    updateWarnings() {
      const warnedCells = [];
      const n = this.sector.gridSize;
      for (let r = 0; r < n; r++) {
        for (let c = 0; c < n; c++) {
          const cell = this.grid[r][c];
          if (cell.type === "scar" || cell.type === "necrosis" || cell.type === "vessel_node") {
            cell.warned = false;
            continue;
          }
          const adjScars = this.getOrthoNeighbors(r, c).filter((nb) => nb.type === "scar").length;
          cell.warned = adjScars > 0 && cell.scarPressure >= 1;
          if (cell.warned) {
            warnedCells.push({ row: r, col: c });
          }
        }
      }
      return warnedCells;
    }
    getMetrics() {
      const n = this.sector.gridSize;
      const totalCells = n * n;
      let healthyVascularized = 0;
      let scarCount = 0;
      let necrosisCount = 0;
      let warnedCount = 0;
      for (let r = 0; r < n; r++) {
        for (let c = 0; c < n; c++) {
          const cell = this.grid[r][c];
          if (this.isHealthyType(cell.type) && cell.vascularized) {
            healthyVascularized++;
          } else if (cell.type === "scar") {
            scarCount++;
          } else if (cell.type === "necrosis") {
            necrosisCount++;
          }
          if (cell.warned) warnedCount++;
        }
      }
      const regenPct = Math.round(healthyVascularized / totalCells * 100);
      const scarPct = Math.round((scarCount + necrosisCount) / totalCells * 100);
      return {
        totalCells,
        healthyVascularized,
        regenPct,
        scarCount,
        scarPct,
        necrosisCount,
        warnedCount
      };
    }
    checkWinLoss() {
      if (this.screen !== "playing") return [];
      const m = this.getMetrics();
      if (m.regenPct >= this.sector.targetRegenPct) {
        this.screen = "victory";
        this.score += 500 + this.tokens * 15;
        return [{ type: "win", regenPct: m.regenPct, score: this.score }];
      }
      if (this.necrosisCount >= this.sector.maxNecrosis) {
        this.screen = "gameover";
        this.loseReason = `Critical tissue necrosis (${this.necrosisCount}/${this.sector.maxNecrosis}) collapsed sector viability.`;
        return [{ type: "lose", reason: this.loseReason }];
      }
      const maxPossibleHealthy = m.totalCells - m.necrosisCount;
      if (maxPossibleHealthy / m.totalCells * 100 < this.sector.targetRegenPct) {
        this.screen = "gameover";
        this.loseReason = "Irreversible necrosis reduced remaining viable tissue below target regeneration.";
        return [{ type: "lose", reason: this.loseReason }];
      }
      if (m.scarPct >= 55) {
        this.screen = "gameover";
        this.loseReason = "Inflammatory fibrosis overtook the hepatic sector.";
        return [{ type: "lose", reason: this.loseReason }];
      }
      return [];
    }
    getSnapshot() {
      const m = this.getMetrics();
      return {
        screen: this.screen,
        score: this.score,
        lives: Math.max(0, this.sector.maxNecrosis - this.necrosisCount),
        tokens: this.tokens,
        regenPct: m.regenPct,
        targetRegenPct: this.sector.targetRegenPct,
        scarPct: m.scarPct,
        necrosisCount: this.necrosisCount,
        maxNecrosis: this.sector.maxNecrosis,
        scarsCleared: this.scarsCleared,
        warnedCount: m.warnedCount,
        sectorIndex: this.sectorIndex,
        sectorName: this.sector.name,
        cycleCount: this.cycleCount,
        cycleProgress: Math.min(1, this.cycleTimer / this.sector.cycleDurationSec),
        selectedTool: this.selectedTool,
        player: {
          tokens: this.tokens,
          selectedTool: this.selectedTool,
          sectorIndex: this.sectorIndex
        }
      };
    }
  };

  // src/scenes/HepaticScene.ts
  var HepaticScene = class extends import_phaser.default.Scene {
    sim;
    audio;
    hud;
    backdrop;
    boardBgGfx;
    auraGfx;
    vascularGfx;
    overlayGfx;
    particleGfx;
    cellSprites = [];
    cellPopScales = [];
    particles = [];
    callouts = [];
    metrics = { originX: 0, originY: 0, cellSize: 64, boardPx: 448 };
    elapsedSec = 0;
    hoverCell = null;
    gamepadCursor = null;
    gpCooldown = 0;
    gpPrevButtons = [];
    paused = false;
    onReadyCb;
    constructor() {
      super({ key: "HepaticScene" });
    }
    bindExternal(audio, hud, onReady) {
      this.audio = audio;
      this.hud = hud;
      this.onReadyCb = onReady;
    }
    preload() {
      this.load.image("bg_tissue", "assets/backgrounds/tissue_backdrop.png");
      this.load.image("spr_vessel_node", "assets/sprites/vascular_node.png");
      this.load.image("spr_hepatocyte", "assets/sprites/hepatocyte.png");
      this.load.image("spr_nutrient", "assets/sprites/nutrient_pod.png");
      this.load.image("spr_scar", "assets/sprites/scar_fibrosis.png");
      this.load.image("spr_necrosis", "assets/sprites/necrosis_tile.png");
    }
    create() {
      this.paused = false;
      this.elapsedSec = 0;
      this.particles = [];
      this.callouts = [];
      this.hoverCell = null;
      this.gamepadCursor = null;
      this.sim = new HepaticSimulation(SECTORS[0], 0);
      this.backdrop = this.add.image(0, 0, "bg_tissue").setOrigin(0.5, 0.5).setDepth(0);
      this.boardBgGfx = this.add.graphics().setDepth(2);
      this.auraGfx = this.add.graphics().setDepth(4);
      this.vascularGfx = this.add.graphics().setDepth(6);
      this.overlayGfx = this.add.graphics().setDepth(12);
      this.particleGfx = this.add.graphics().setDepth(14);
      this.rebuildCellSprites();
      this.layoutAll(this.scale.width, this.scale.height);
      this.scale.on("resize", this.handleResize, this);
      this.events.once("shutdown", () => {
        this.scale.off("resize", this.handleResize, this);
      });
      this.bindInput();
      this.hud.sync(this.sim.getSnapshot());
      this.onReadyCb?.();
    }
    handleResize(gameSize) {
      this.layoutAll(gameSize.width, gameSize.height);
    }
    layoutAll(width, height) {
      if (!this.backdrop || !this.sim) return;
      const bgScale = Math.max(width / this.backdrop.width, height / this.backdrop.height);
      this.backdrop.setPosition(width / 2, height / 2).setScale(bgScale);
      const isCompact = height < 520 || width < 700;
      const topSafe = isCompact ? 68 : 98;
      const bottomSafe = isCompact ? 82 : 108;
      const sideSafe = isCompact ? 16 : 28;
      const availW = Math.max(180, width - sideSafe * 2);
      const availH = Math.max(180, height - topSafe - bottomSafe);
      const n = this.sim.sector.gridSize;
      const cellSize = Math.floor(Math.min(availW, availH) / n);
      const boardPx = cellSize * n;
      this.metrics = {
        originX: Math.floor((width - boardPx) / 2),
        originY: Math.floor(topSafe + (availH - boardPx) / 2),
        cellSize,
        boardPx
      };
      this.syncSpriteTransforms();
    }
    rebuildCellSprites() {
      for (const row of this.cellSprites) {
        for (const sp of row) {
          sp?.destroy();
        }
      }
      this.cellSprites = [];
      this.cellPopScales = [];
      const n = this.sim.sector.gridSize;
      for (let r = 0; r < n; r++) {
        const spRow = [];
        const popRow = [];
        for (let c = 0; c < n; c++) {
          spRow.push(null);
          popRow.push(1);
        }
        this.cellSprites.push(spRow);
        this.cellPopScales.push(popRow);
      }
      this.syncSpriteTextures();
      this.syncSpriteTransforms();
    }
    textureForType(type) {
      switch (type) {
        case "vessel_node":
          return "spr_vessel_node";
        case "hepatocyte":
          return "spr_hepatocyte";
        case "nutrient":
          return "spr_nutrient";
        case "scar":
          return "spr_scar";
        case "necrosis":
          return "spr_necrosis";
        default:
          return null;
      }
    }
    syncSpriteTextures() {
      const n = this.sim.sector.gridSize;
      for (let r = 0; r < n; r++) {
        for (let c = 0; c < n; c++) {
          const cell = this.sim.grid[r][c];
          const texKey = this.textureForType(cell.type);
          const existing = this.cellSprites[r][c];
          if (!texKey) {
            if (existing) {
              existing.destroy();
              this.cellSprites[r][c] = null;
            }
            continue;
          }
          if (!existing) {
            const sp = this.add.image(0, 0, texKey).setOrigin(0.5, 0.5).setDepth(8);
            this.cellSprites[r][c] = sp;
          } else if (existing.texture.key !== texKey) {
            existing.setTexture(texKey);
            existing.clearTint().setTintMode(import_phaser.default.TintModes.MULTIPLY);
          }
        }
      }
    }
    cellCenter(row, col) {
      return {
        x: this.metrics.originX + (col + 0.5) * this.metrics.cellSize,
        y: this.metrics.originY + (row + 0.5) * this.metrics.cellSize
      };
    }
    screenToCell(x, y) {
      const col = Math.floor((x - this.metrics.originX) / this.metrics.cellSize);
      const row = Math.floor((y - this.metrics.originY) / this.metrics.cellSize);
      if (!this.sim.inBounds(row, col)) return null;
      return { row, col };
    }
    syncSpriteTransforms() {
      const n = this.sim.sector.gridSize;
      const baseTarget = this.metrics.cellSize * 0.84;
      for (let r = 0; r < n; r++) {
        for (let c = 0; c < n; c++) {
          const sp = this.cellSprites[r]?.[c];
          if (!sp) continue;
          const cell = this.sim.grid[r][c];
          const pos = this.cellCenter(r, c);
          const breathe = cell.type === "necrosis" ? 1 : 1 + Math.sin(this.elapsedSec * 2.8 + cell.phase) * (cell.type === "vessel_node" ? 0.045 : 0.025);
          const pop = this.cellPopScales[r][c];
          const scale = baseTarget / 256 * breathe * pop;
          sp.setPosition(pos.x, pos.y).setScale(scale);
          if (cell.type === "hepatocyte" && !cell.vascularized) {
            sp.setAlpha(0.74);
          } else {
            sp.setAlpha(1);
          }
        }
      }
    }
    bindInput() {
      this.input.on("pointermove", (ptr) => {
        if (!ptr.wasTouch) {
          this.hoverCell = this.screenToCell(ptr.x, ptr.y);
        }
      });
      this.input.on("pointerdown", (ptr) => {
        this.audio.unlockAndStartBgm();
        if (this.sim.screen !== "playing") return;
        const hit = this.screenToCell(ptr.x, ptr.y);
        if (hit) {
          this.hoverCell = hit;
          this.tryPlace(hit.row, hit.col);
        }
      });
      this.input.keyboard?.on("keydown", (ev) => {
        this.audio.unlockAndStartBgm();
        if (ev.key === "1") this.selectTool("vessel");
        else if (ev.key === "2") this.selectTool("nutrient");
        else if (ev.key === "3") this.selectTool("hepatocyte");
        else if (ev.code === "Space" && this.sim.screen === "playing") {
          ev.preventDefault();
          this.triggerStepCycle();
        } else if (ev.key === "r" || ev.key === "R") {
          if (this.sim.screen !== "title") this.startSector(this.sim.sectorIndex);
        } else if (ev.key === "m" || ev.key === "M") {
          const muted = this.audio.toggleMute();
          this.hud.setMuteLabel(muted);
        }
      });
    }
    startSector(sectorIndex) {
      const idx = (sectorIndex % SECTORS.length + SECTORS.length) % SECTORS.length;
      this.audio.unlockAndStartBgm();
      this.sim.reset(SECTORS[idx], idx, "playing");
      this.particles = [];
      this.clearCallouts();
      this.rebuildCellSprites();
      this.layoutAll(this.scale.width, this.scale.height);
      this.hud.sync(this.sim.getSnapshot());
      this.hud.showAlert(`${SECTORS[idx].label}: ${SECTORS[idx].subtitle}`, "good", 2800);
    }
    selectTool(tool) {
      this.sim.selectedTool = tool;
      this.hud.sync(this.sim.getSnapshot());
    }
    tryPlace(row, col) {
      const events = this.sim.placeTile(row, col, this.sim.selectedTool);
      if (events.length === 0) {
        if (this.sim.inBounds(row, col) && this.sim.grid[row][col].type === "empty") {
          const pos = this.cellCenter(row, col);
          if (this.sim.selectedTool === "vessel") {
            this.spawnCallout(pos.x, pos.y - 10, "CONNECT TO VESSEL", "#ff8b94");
          } else {
            this.spawnCallout(pos.x, pos.y - 10, "NEED TOKENS", "#ffd180");
          }
        }
        return false;
      }
      this.processSimEvents(events);
      return true;
    }
    triggerStepCycle() {
      if (this.sim.screen !== "playing") return;
      const events = this.sim.stepCycle();
      this.processSimEvents(events);
    }
    setPaused(p) {
      this.paused = p;
    }
    advanceDeterministic(seconds) {
      const step = 1 / 60;
      let remaining = Math.max(0, seconds);
      while (remaining > 1e-6) {
        const dt = Math.min(step, remaining);
        this.stepSimulation(dt);
        remaining -= dt;
      }
    }
    processSimEvents(events) {
      this.syncSpriteTextures();
      let hadWarning = false;
      let hadNecrosis = false;
      for (const ev of events) {
        switch (ev.type) {
          case "placed": {
            this.audio.playPlace(ev.tool);
            this.cellPopScales[ev.row][ev.col] = 0.35;
            const p = this.cellCenter(ev.row, ev.col);
            const col = ev.tool === "vessel" ? 15879256 : ev.tool === "nutrient" ? 16103485 : 15428503;
            this.spawnBurst(p.x, p.y, col, 12);
            navigator.vibrate?.(12);
            break;
          }
          case "cycle_tick": {
            this.audio.playCycle();
            break;
          }
          case "divided": {
            this.cellPopScales[ev.toRow][ev.toCol] = 0.25;
            const p = this.cellCenter(ev.toRow, ev.toCol);
            this.spawnBurst(p.x, p.y, 16752312, 9);
            break;
          }
          case "scar_spread": {
            this.cellPopScales[ev.row][ev.col] = 0.4;
            const p = this.cellCenter(ev.row, ev.col);
            this.spawnBurst(p.x, p.y, 8084618, 10);
            break;
          }
          case "necrosis": {
            hadNecrosis = true;
            this.cellPopScales[ev.row][ev.col] = 0.45;
            const p = this.cellCenter(ev.row, ev.col);
            this.spawnBurst(p.x, p.y, 16719426, 18);
            this.spawnCallout(p.x, p.y - 8, "NECROSIS!", "#ff3355");
            this.cameras.main.shake(180, 6e-3);
            navigator.vibrate?.(25);
            break;
          }
          case "scar_cleared": {
            this.audio.playScarClear();
            let cx = 0;
            let cy = 0;
            for (const sc of ev.cells) {
              this.cellPopScales[sc.row][sc.col] = 0.2;
              const p = this.cellCenter(sc.row, sc.col);
              cx += p.x;
              cy += p.y;
              this.spawnBurst(p.x, p.y, 5169320, 16);
            }
            for (const dc of ev.dividedCells) {
              this.cellPopScales[dc.row][dc.col] = 0.2;
              const p = this.cellCenter(dc.row, dc.col);
              this.spawnBurst(p.x, p.y, 16754885, 10);
            }
            cx /= Math.max(1, ev.cells.length);
            cy /= Math.max(1, ev.cells.length);
            this.spawnCallout(cx, cy - 12, `SCAR CLEARED! +${ev.bonusTokens} TOKENS`, "#6ef7c2");
            this.hud.showAlert(
              `SCAR ZONE CLEARED! Rapid cell division triggered (+${ev.bonusTokens} Blood Tokens)`,
              "good",
              2600
            );
            navigator.vibrate?.(20);
            break;
          }
          case "warned": {
            hadWarning = true;
            break;
          }
          case "win": {
            this.audio.playWin();
            this.spawnBurst(this.scale.width / 2, this.scale.height / 2, 5169320, 36);
            break;
          }
          case "lose": {
            this.audio.playLose();
            this.cameras.main.shake(260, 8e-3);
            break;
          }
        }
      }
      if (hadNecrosis) {
        this.audio.playNecrosis();
        this.hud.showAlert("TISSUE NECROSIS! Critical working cell lost to fibrosis!", "warn", 2400);
      } else if (hadWarning && this.sim.screen === "playing") {
        this.audio.playWarning();
        this.hud.showAlert("CRIMSON WARNING: Flashing cells will scar next cycle!", "warn", 2200);
      }
      this.hud.sync(this.sim.getSnapshot(), this.sim.loseReason);
    }
    spawnBurst(x, y, color, count) {
      for (let i = 0; i < count; i++) {
        const ang = Math.PI * 2 * i / count + Math.random() * 0.4;
        const spd = 45 + Math.random() * 110;
        this.particles.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          radius: 2.5 + Math.random() * 3.5,
          color,
          life: 0,
          maxLife: 0.42 + Math.random() * 0.25
        });
      }
    }
    spawnCallout(x, y, label, color) {
      const text = this.add.text(x, y, label, {
        fontFamily: "Chakra Petch, sans-serif",
        fontSize: "15px",
        fontStyle: "bold",
        color,
        stroke: "#140b18",
        strokeThickness: 4
      }).setOrigin(0.5, 0.5).setDepth(20);
      this.callouts.push({
        text,
        vy: -38,
        life: 0,
        maxLife: 1.25
      });
    }
    clearCallouts() {
      for (const c of this.callouts) c.text.destroy();
      this.callouts = [];
    }
    pollGamepad(dt) {
      if (this.sim.screen !== "playing" || !navigator.getGamepads) return;
      const pads = navigator.getGamepads();
      const gp = pads[0];
      if (!gp) return;
      this.gpCooldown = Math.max(0, this.gpCooldown - dt);
      const n = this.sim.sector.gridSize;
      if (!this.gamepadCursor) {
        this.gamepadCursor = { row: Math.floor(n / 2), col: Math.floor(n / 2) };
      }
      const axX = gp.axes[0] ?? 0;
      const axY = gp.axes[1] ?? 0;
      const up = gp.buttons[12]?.pressed || axY < -0.5;
      const down = gp.buttons[13]?.pressed || axY > 0.5;
      const left = gp.buttons[14]?.pressed || axX < -0.5;
      const right = gp.buttons[15]?.pressed || axX > 0.5;
      if (this.gpCooldown <= 0 && (up || down || left || right)) {
        if (up) this.gamepadCursor.row = (this.gamepadCursor.row - 1 + n) % n;
        if (down) this.gamepadCursor.row = (this.gamepadCursor.row + 1) % n;
        if (left) this.gamepadCursor.col = (this.gamepadCursor.col - 1 + n) % n;
        if (right) this.gamepadCursor.col = (this.gamepadCursor.col + 1) % n;
        this.hoverCell = { ...this.gamepadCursor };
        this.gpCooldown = 0.16;
      }
      const justPressed = (idx) => Boolean(gp.buttons[idx]?.pressed && !this.gpPrevButtons[idx]);
      if (justPressed(0) && this.gamepadCursor) {
        this.tryPlace(this.gamepadCursor.row, this.gamepadCursor.col);
      }
      const tools = ["vessel", "nutrient", "hepatocyte"];
      if (justPressed(4)) {
        const cur = tools.indexOf(this.sim.selectedTool);
        this.selectTool(tools[(cur + 2) % 3]);
      }
      if (justPressed(5)) {
        const cur = tools.indexOf(this.sim.selectedTool);
        this.selectTool(tools[(cur + 1) % 3]);
      }
      if (justPressed(2)) {
        this.triggerStepCycle();
      }
      this.gpPrevButtons = gp.buttons.map((b) => b.pressed);
    }
    stepSimulation(dt) {
      this.elapsedSec += dt;
      if (!this.paused && this.sim.screen === "playing") {
        const events = this.sim.update(dt);
        if (events.length > 0) {
          this.processSimEvents(events);
        } else {
          this.hud.sync(this.sim.getSnapshot());
        }
      }
      const n = this.sim.sector.gridSize;
      for (let r = 0; r < n; r++) {
        for (let c = 0; c < n; c++) {
          if (this.cellPopScales[r][c] < 1) {
            this.cellPopScales[r][c] = Math.min(1, this.cellPopScales[r][c] + dt * 4.5);
          }
        }
      }
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.life += dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= 0.94;
        p.vy *= 0.94;
        if (p.life >= p.maxLife) {
          this.particles.splice(i, 1);
        }
      }
      for (let i = this.callouts.length - 1; i >= 0; i--) {
        const c = this.callouts[i];
        c.life += dt;
        c.text.y += c.vy * dt;
        c.text.setAlpha(Math.max(0, 1 - c.life / c.maxLife));
        if (c.life >= c.maxLife) {
          c.text.destroy();
          this.callouts.splice(i, 1);
        }
      }
    }
    update(_time, delta) {
      const dt = Math.min(0.05, delta / 1e3);
      this.pollGamepad(dt);
      this.stepSimulation(dt);
      this.syncSpriteTransforms();
      this.drawBoardGraphics();
    }
    drawBoardGraphics() {
      const { originX, originY, cellSize, boardPx } = this.metrics;
      const n = this.sim.sector.gridSize;
      const pad = Math.max(2, Math.floor(cellSize * 0.055));
      this.boardBgGfx.clear();
      this.auraGfx.clear();
      this.vascularGfx.clear();
      this.overlayGfx.clear();
      this.particleGfx.clear();
      this.boardBgGfx.fillStyle(1445148, 0.86);
      this.boardBgGfx.fillRoundedRect(originX - 10, originY - 10, boardPx + 20, boardPx + 20, 16);
      this.boardBgGfx.lineStyle(2, 15428503, 0.34);
      this.boardBgGfx.strokeRoundedRect(originX - 10, originY - 10, boardPx + 20, boardPx + 20, 16);
      const validSet = /* @__PURE__ */ new Set();
      if (this.sim.screen === "playing") {
        for (const vc of this.sim.getValidPlacementCells(this.sim.selectedTool)) {
          validSet.add(`${vc.row},${vc.col}`);
        }
      }
      const pulseSlow = 0.5 + 0.5 * Math.sin(this.elapsedSec * 3.2);
      const pulseFast = 0.5 + 0.5 * Math.sin(this.elapsedSec * 10.5);
      for (let r = 0; r < n; r++) {
        for (let c = 0; c < n; c++) {
          const cell = this.sim.grid[r][c];
          const x = originX + c * cellSize + pad;
          const y = originY + r * cellSize + pad;
          const w = cellSize - pad * 2;
          const rad = Math.max(6, Math.floor(cellSize * 0.16));
          let fillCol = 2364971;
          let fillAlpha = 0.9;
          if (cell.vascularized) {
            fillCol = 3480362;
            fillAlpha = 0.94;
          }
          if (cell.type === "scar") {
            fillCol = 2497836;
          } else if (cell.type === "necrosis") {
            fillCol = 1248791;
          }
          this.boardBgGfx.fillStyle(fillCol, fillAlpha);
          this.boardBgGfx.fillRoundedRect(x, y, w, w, rad);
          const borderCol = cell.vascularized ? 15879256 : 6045288;
          const borderAlpha = cell.vascularized ? 0.32 + pulseSlow * 0.14 : 0.28;
          this.boardBgGfx.lineStyle(1.5, borderCol, borderAlpha);
          this.boardBgGfx.strokeRoundedRect(x, y, w, w, rad);
          if (cell.nourished && cell.type !== "scar" && cell.type !== "necrosis") {
            this.auraGfx.fillStyle(16103485, 0.11 + pulseSlow * 0.06);
            this.auraGfx.fillRoundedRect(x + 1, y + 1, w - 2, w - 2, rad);
            this.auraGfx.lineStyle(1.5, 16103485, 0.38);
            this.auraGfx.strokeRoundedRect(x + 2, y + 2, w - 4, w - 4, rad - 1);
          }
          if (validSet.has(`${r},${c}`)) {
            const toolCol = this.sim.selectedTool === "vessel" ? 15879256 : this.sim.selectedTool === "nutrient" ? 16103485 : 15428503;
            const isHover = this.hoverCell?.row === r && this.hoverCell?.col === c;
            this.auraGfx.lineStyle(isHover ? 2.5 : 1.5, toolCol, isHover ? 0.95 : 0.34 + pulseSlow * 0.18);
            this.auraGfx.strokeRoundedRect(x + 2, y + 2, w - 4, w - 4, rad - 1);
            if (isHover) {
              this.auraGfx.fillStyle(toolCol, 0.18);
              this.auraGfx.fillRoundedRect(x + 2, y + 2, w - 4, w - 4, rad - 1);
            }
          }
        }
      }
      const pipeW = Math.max(6, cellSize * 0.16);
      for (let r = 0; r < n; r++) {
        for (let c = 0; c < n; c++) {
          const cell = this.sim.grid[r][c];
          if (cell.type !== "vessel" && cell.type !== "vessel_node") continue;
          const p1 = this.cellCenter(r, c);
          const connected = cell.vesselConnected;
          const pipeCol = connected ? 15879256 : 7227986;
          const glowCol = connected ? 16747136 : 9137011;
          const neighbors = [
            [r, c + 1],
            [r + 1, c]
          ];
          for (const [nr, nc] of neighbors) {
            if (!this.sim.inBounds(nr, nc)) continue;
            const nb = this.sim.grid[nr][nc];
            if (nb.type !== "vessel" && nb.type !== "vessel_node") continue;
            const p2 = this.cellCenter(nr, nc);
            this.vascularGfx.lineStyle(pipeW + 6, pipeCol, connected ? 0.25 + pulseSlow * 0.15 : 0.1);
            this.vascularGfx.lineBetween(p1.x, p1.y, p2.x, p2.y);
            this.vascularGfx.lineStyle(pipeW, pipeCol, 0.95);
            this.vascularGfx.lineBetween(p1.x, p1.y, p2.x, p2.y);
            this.vascularGfx.lineStyle(Math.max(2, pipeW * 0.35), glowCol, connected ? 0.72 : 0.25);
            this.vascularGfx.lineBetween(p1.x, p1.y, p2.x, p2.y);
            if (connected) {
              const t = (this.elapsedSec * 0.9 + (r + c) * 0.23) % 1;
              const bx = p1.x + (p2.x - p1.x) * t;
              const by = p1.y + (p2.y - p1.y) * t;
              this.vascularGfx.fillStyle(16765132, 0.9);
              this.vascularGfx.fillCircle(bx, by, Math.max(2.5, pipeW * 0.34));
            }
          }
          if (cell.type === "vessel") {
            const pop = this.cellPopScales[r][c];
            const hubR = cellSize * 0.22 * pop;
            this.vascularGfx.fillStyle(pipeCol, 0.32 + pulseSlow * 0.16);
            this.vascularGfx.fillCircle(p1.x, p1.y, hubR * 1.45);
            this.vascularGfx.fillStyle(pipeCol, 1);
            this.vascularGfx.fillCircle(p1.x, p1.y, hubR);
            this.vascularGfx.lineStyle(2, 16757677, 0.9);
            this.vascularGfx.strokeCircle(p1.x, p1.y, hubR * 0.65);
          }
        }
      }
      const zones = this.sim.getScarZones();
      for (const z of zones) {
        if (z.containmentRatio >= 0.5 && z.healthyNeighbors >= 1) {
          for (const sc of z.cells) {
            const x = originX + sc.col * cellSize + pad;
            const y = originY + sc.row * cellSize + pad;
            const w = cellSize - pad * 2;
            const rad = Math.max(6, Math.floor(cellSize * 0.16));
            this.overlayGfx.lineStyle(2, 5169320, 0.35 + z.containmentRatio * 0.45);
            this.overlayGfx.strokeRoundedRect(x + 2, y + 2, w - 4, w - 4, rad - 1);
          }
        }
      }
      for (let r = 0; r < n; r++) {
        for (let c = 0; c < n; c++) {
          const cell = this.sim.grid[r][c];
          const x = originX + c * cellSize + pad;
          const y = originY + r * cellSize + pad;
          const w = cellSize - pad * 2;
          const rad = Math.max(6, Math.floor(cellSize * 0.16));
          if (cell.type === "hepatocyte" && cell.isDivider) {
            const pipY = y + w - 7;
            const pipX = x + w / 2;
            this.overlayGfx.fillStyle(cell.vascularized ? 16769154 : 10058892, 0.95);
            this.overlayGfx.fillCircle(pipX - 5, pipY, 3);
            this.overlayGfx.fillStyle(cell.divisionCharge >= 1 ? 5169320 : 6045269, 0.95);
            this.overlayGfx.fillCircle(pipX + 5, pipY, 3);
          }
          if (!cell.warned && cell.scarPressure > 0 && cell.type !== "scar" && cell.type !== "necrosis") {
            this.overlayGfx.lineStyle(2, 13189474, 0.48);
            this.overlayGfx.strokeRoundedRect(x + 1, y + 1, w - 2, w - 2, rad);
          }
          if (cell.warned) {
            const flashAlpha = 0.32 + pulseFast * 0.65;
            this.overlayGfx.fillStyle(16716856, 0.14 + pulseFast * 0.24);
            this.overlayGfx.fillRoundedRect(x, y, w, w, rad);
            this.overlayGfx.lineStyle(3.5, 16718396, flashAlpha);
            this.overlayGfx.strokeRoundedRect(x, y, w, w, rad);
            const badgeR = Math.max(5, cellSize * 0.11);
            const bx = x + w - badgeR - 3;
            const by = y + badgeR + 3;
            this.overlayGfx.fillStyle(16718396, 0.95);
            this.overlayGfx.fillCircle(bx, by, badgeR);
            this.overlayGfx.fillStyle(16777215, 0.95);
            this.overlayGfx.fillRect(bx - 1.2, by - badgeR * 0.55, 2.4, badgeR * 0.68);
            this.overlayGfx.fillCircle(bx, by + badgeR * 0.42, 1.3);
          }
        }
      }
      for (const p of this.particles) {
        const a = Math.max(0, 1 - p.life / p.maxLife);
        this.particleGfx.fillStyle(p.color, a);
        this.particleGfx.fillCircle(p.x, p.y, p.radius * (0.4 + 0.6 * a));
      }
    }
  };

  // src/ui.ts
  var HudController = class {
    callbacks;
    selectedTitleSector = 0;
    alertTimer = null;
    hudTop = document.getElementById("hud-top");
    hudBottom = document.getElementById("hud-bottom");
    hudAlert = document.getElementById("hud-alert");
    overlayTitle = document.getElementById("overlay-title");
    overlayEnd = document.getElementById("overlay-end");
    elSectorLabel = document.getElementById("hud-sector-label");
    elSectorName = document.getElementById("hud-sector-name");
    elTokens = document.getElementById("hud-tokens");
    elRegen = document.getElementById("hud-regen");
    elRegenFill = document.getElementById("hud-regen-fill");
    elRegenTarget = document.getElementById("hud-regen-target");
    elScar = document.getElementById("hud-scar");
    elNecrosis = document.getElementById("hud-necrosis");
    elCycle = document.getElementById("hud-cycle");
    elCycleFill = document.getElementById("hud-cycle-fill");
    elToolHint = document.getElementById("tool-hint");
    btnMute = document.getElementById("btn-mute");
    btnStart = document.getElementById("btn-start");
    elEndKicker = document.getElementById("end-kicker");
    elEndTitle = document.getElementById("end-title");
    elEndDesc = document.getElementById("end-desc");
    elEndRegen = document.getElementById("end-regen");
    elEndCleared = document.getElementById("end-cleared");
    elEndScore = document.getElementById("end-score");
    btnNextSector = document.getElementById("btn-next-sector");
    btnRetryEnd = document.getElementById("btn-retry-end");
    toolButtons;
    constructor(callbacks) {
      this.callbacks = callbacks;
      this.toolButtons = {
        vessel: document.getElementById("tool-vessel"),
        nutrient: document.getElementById("tool-nutrient"),
        hepatocyte: document.getElementById("tool-hepatocyte")
      };
      this.buildSectorPills();
      this.bindEvents();
    }
    buildSectorPills() {
      const container = document.getElementById("title-sector-pills");
      container.innerHTML = "";
      SECTORS.forEach((sec, idx) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = `sector-pill${idx === this.selectedTitleSector ? " selected" : ""}`;
        btn.textContent = `${idx + 1}. ${sec.name}`;
        btn.addEventListener("click", (e) => {
          e.stopPropagation();
          this.selectedTitleSector = idx;
          Array.from(container.children).forEach((el, i) => {
            el.classList.toggle("selected", i === idx);
          });
        });
        container.appendChild(btn);
      });
    }
    bindEvents() {
      this.btnStart.addEventListener("click", () => {
        this.callbacks.onStartSector(this.selectedTitleSector);
      });
      ["vessel", "nutrient", "hepatocyte"].forEach((tool) => {
        this.toolButtons[tool].addEventListener("click", () => {
          this.callbacks.onSelectTool(tool);
        });
      });
      document.getElementById("btn-step").addEventListener("click", () => {
        this.callbacks.onStepCycle();
      });
      document.getElementById("btn-restart").addEventListener("click", () => {
        this.callbacks.onRestart();
      });
      this.btnMute.addEventListener("click", () => {
        const muted = this.callbacks.onToggleMute();
        this.setMuteLabel(muted);
      });
      this.btnNextSector.addEventListener("click", () => {
        const nextIdx = (this.lastSectorIndex + 1) % SECTORS.length;
        this.callbacks.onStartSector(nextIdx);
      });
      this.btnRetryEnd.addEventListener("click", () => {
        this.callbacks.onRestart();
      });
    }
    lastSectorIndex = 0;
    setReady(ready) {
      this.btnStart.disabled = !ready;
    }
    setMuteLabel(muted) {
      this.btnMute.textContent = muted ? "MUTED" : "SFX ON";
    }
    showAlert(message, tone = "warn", durationMs = 2400) {
      this.hudAlert.textContent = message;
      this.hudAlert.classList.toggle("good", tone === "good");
      this.hudAlert.classList.add("visible");
      if (this.alertTimer !== null) {
        window.clearTimeout(this.alertTimer);
      }
      this.alertTimer = window.setTimeout(() => {
        this.hudAlert.classList.remove("visible");
        this.alertTimer = null;
      }, durationMs);
    }
    sync(snap, loseReason = "") {
      this.lastSectorIndex = snap.sectorIndex;
      const sec = SECTORS[snap.sectorIndex] ?? SECTORS[0];
      const isTitle = snap.screen === "title";
      const isPlaying = snap.screen === "playing";
      const isEnd = snap.screen === "victory" || snap.screen === "gameover";
      this.overlayTitle.classList.toggle("hidden", !isTitle);
      this.overlayEnd.classList.toggle("hidden", !isEnd);
      this.hudTop.classList.toggle("hidden", isTitle);
      this.hudBottom.classList.toggle("hidden", !isPlaying);
      this.elSectorLabel.textContent = sec.label;
      this.elSectorName.textContent = sec.name;
      this.elTokens.textContent = String(snap.tokens);
      this.elRegen.textContent = `${snap.regenPct}% / ${snap.targetRegenPct}%`;
      this.elRegenFill.style.width = `${Math.min(100, snap.regenPct)}%`;
      this.elRegenTarget.style.left = `${snap.targetRegenPct}%`;
      this.elScar.textContent = `${snap.scarPct}%`;
      this.elNecrosis.textContent = `${snap.necrosisCount}/${snap.maxNecrosis}`;
      this.elCycle.textContent = `#${snap.cycleCount}`;
      this.elCycleFill.style.width = `${Math.round(snap.cycleProgress * 100)}%`;
      this.elToolHint.textContent = TOOL_HINTS[snap.selectedTool];
      ["vessel", "nutrient", "hepatocyte"].forEach((tool) => {
        const btn = this.toolButtons[tool];
        btn.classList.toggle("active", snap.selectedTool === tool);
        btn.classList.toggle("cant-afford", snap.tokens < TOOL_COSTS[tool]);
      });
      if (isEnd) {
        if (snap.screen === "victory") {
          const hasNext = snap.sectorIndex < SECTORS.length - 1;
          this.elEndKicker.textContent = `${sec.label} \xB7 REGENERATION COMPLETE`;
          this.elEndTitle.textContent = "LIVER TISSUE RESTORED";
          this.elEndDesc.textContent = hasNext ? `Vascularized hepatocytes reached ${snap.regenPct}% and outpaced fibrosis. Ready for the next hepatic sector.` : `All hepatic sectors regenerated! Vascularized hepatocytes reached ${snap.regenPct}% across the core lobule.`;
          this.btnNextSector.textContent = hasNext ? "NEXT SECTOR" : "PLAY SECTOR 01";
          this.btnNextSector.classList.remove("hidden");
        } else {
          this.elEndKicker.textContent = `${sec.label} \xB7 FIBROSIS OVERLOAD`;
          this.elEndTitle.textContent = "SECTOR NECROSIS";
          this.elEndDesc.textContent = loseReason || "Inflammatory scarring and necrosis overtook critical working tissue.";
          this.btnNextSector.classList.add("hidden");
        }
        this.elEndRegen.textContent = `${snap.regenPct}%`;
        this.elEndCleared.textContent = String(snap.scarsCleared);
        this.elEndScore.textContent = String(snap.score);
      }
    }
  };

  // src/main.ts
  async function boot() {
    if (document.fonts?.ready) {
      try {
        await document.fonts.ready;
      } catch {
      }
    }
    const audio = new HepaticAudio();
    void audio.preload();
    const scene = new HepaticScene();
    const hud = new HudController({
      onStartSector: (sectorIndex) => {
        scene.startSector(sectorIndex);
      },
      onSelectTool: (tool) => {
        scene.selectTool(tool);
      },
      onStepCycle: () => {
        scene.triggerStepCycle();
      },
      onRestart: () => {
        scene.startSector(scene.sim.sectorIndex);
      },
      onToggleMute: () => audio.toggleMute()
    });
    hud.setReady(false);
    hud.setMuteLabel(audio.isMuted());
    scene.bindExternal(audio, hud, () => {
      hud.setReady(true);
    });
    const config = {
      type: import_phaser2.default.AUTO,
      parent: "game-container",
      width: window.innerWidth,
      height: window.innerHeight,
      backgroundColor: "#120c16",
      scale: {
        mode: import_phaser2.default.Scale.RESIZE,
        autoCenter: import_phaser2.default.Scale.NO_CENTER
      },
      render: {
        antialias: true,
        mipmapFilter: "LINEAR_MIPMAP_LINEAR",
        powerPreference: "high-performance"
      },
      scene: [scene]
    };
    const game = new import_phaser2.default.Game(config);
    const canvas = game.canvas;
    if (canvas) {
      canvas.addEventListener("webglcontextlost", (e) => {
        e.preventDefault();
        scene.setPaused(true);
      });
      canvas.addEventListener("webglcontextrestored", () => {
        scene.setPaused(false);
      });
    }
    window.game = {
      get state() {
        return scene.sim.getSnapshot();
      },
      sim(seconds) {
        scene.advanceDeterministic(seconds);
      },
      pause() {
        scene.setPaused(true);
      },
      resume() {
        scene.setPaused(false);
      },
      startSector(index = 0) {
        scene.startSector(index);
      },
      selectTool(tool) {
        scene.selectTool(tool);
      },
      placeAt(row, col) {
        return scene.tryPlace(row, col);
      },
      stepCycle() {
        scene.triggerStepCycle();
      }
    };
  }
  void boot();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLWRNSXRybS9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uL3NyYy9tYWluLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0udHMiLCAiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpby50cyIsICIuLi9zcmMvYXVkaW8udHMiLCAiLi4vc3JjL3NjZW5lcy9IZXBhdGljU2NlbmUudHMiLCAiLi4vc3JjL2xldmVscy50cyIsICIuLi9zcmMvdHlwZXMudHMiLCAiLi4vc3JjL3NpbXVsYXRpb24udHMiLCAiLi4vc3JjL3VpLnRzIl0sCiAgInNvdXJjZXNDb250ZW50IjogWyJtb2R1bGUuZXhwb3J0cyA9IGdsb2JhbFRoaXMuUGhhc2VyO1xuIiwgImltcG9ydCBQaGFzZXIgZnJvbSAncGhhc2VyJztcbmltcG9ydCB7IEhlcGF0aWNBdWRpbyB9IGZyb20gJy4vYXVkaW8nO1xuaW1wb3J0IHsgSGVwYXRpY1NjZW5lIH0gZnJvbSAnLi9zY2VuZXMvSGVwYXRpY1NjZW5lJztcbmltcG9ydCB7IFRvb2xUeXBlIH0gZnJvbSAnLi90eXBlcyc7XG5pbXBvcnQgeyBIdWRDb250cm9sbGVyIH0gZnJvbSAnLi91aSc7XG5cbmFzeW5jIGZ1bmN0aW9uIGJvb3QoKTogUHJvbWlzZTx2b2lkPiB7XG4gIGlmIChkb2N1bWVudC5mb250cz8ucmVhZHkpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgZG9jdW1lbnQuZm9udHMucmVhZHk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBQcm9jZWVkIGlmIGZvbnRzIGZhaWxcbiAgICB9XG4gIH1cblxuICBjb25zdCBhdWRpbyA9IG5ldyBIZXBhdGljQXVkaW8oKTtcbiAgdm9pZCBhdWRpby5wcmVsb2FkKCk7XG5cbiAgY29uc3Qgc2NlbmUgPSBuZXcgSGVwYXRpY1NjZW5lKCk7XG5cbiAgY29uc3QgaHVkID0gbmV3IEh1ZENvbnRyb2xsZXIoe1xuICAgIG9uU3RhcnRTZWN0b3I6IChzZWN0b3JJbmRleDogbnVtYmVyKSA9PiB7XG4gICAgICBzY2VuZS5zdGFydFNlY3RvcihzZWN0b3JJbmRleCk7XG4gICAgfSxcbiAgICBvblNlbGVjdFRvb2w6ICh0b29sOiBUb29sVHlwZSkgPT4ge1xuICAgICAgc2NlbmUuc2VsZWN0VG9vbCh0b29sKTtcbiAgICB9LFxuICAgIG9uU3RlcEN5Y2xlOiAoKSA9PiB7XG4gICAgICBzY2VuZS50cmlnZ2VyU3RlcEN5Y2xlKCk7XG4gICAgfSxcbiAgICBvblJlc3RhcnQ6ICgpID0+IHtcbiAgICAgIHNjZW5lLnN0YXJ0U2VjdG9yKHNjZW5lLnNpbS5zZWN0b3JJbmRleCk7XG4gICAgfSxcbiAgICBvblRvZ2dsZU11dGU6ICgpID0+IGF1ZGlvLnRvZ2dsZU11dGUoKSxcbiAgfSk7XG5cbiAgaHVkLnNldFJlYWR5KGZhbHNlKTtcbiAgaHVkLnNldE11dGVMYWJlbChhdWRpby5pc011dGVkKCkpO1xuXG4gIHNjZW5lLmJpbmRFeHRlcm5hbChhdWRpbywgaHVkLCAoKSA9PiB7XG4gICAgaHVkLnNldFJlYWR5KHRydWUpO1xuICB9KTtcblxuICBjb25zdCBjb25maWc6IFBoYXNlci5UeXBlcy5Db3JlLkdhbWVDb25maWcgPSB7XG4gICAgdHlwZTogUGhhc2VyLkFVVE8sXG4gICAgcGFyZW50OiAnZ2FtZS1jb250YWluZXInLFxuICAgIHdpZHRoOiB3aW5kb3cuaW5uZXJXaWR0aCxcbiAgICBoZWlnaHQ6IHdpbmRvdy5pbm5lckhlaWdodCxcbiAgICBiYWNrZ3JvdW5kQ29sb3I6ICcjMTIwYzE2JyxcbiAgICBzY2FsZToge1xuICAgICAgbW9kZTogUGhhc2VyLlNjYWxlLlJFU0laRSxcbiAgICAgIGF1dG9DZW50ZXI6IFBoYXNlci5TY2FsZS5OT19DRU5URVIsXG4gICAgfSxcbiAgICByZW5kZXI6IHtcbiAgICAgIGFudGlhbGlhczogdHJ1ZSxcbiAgICAgIG1pcG1hcEZpbHRlcjogJ0xJTkVBUl9NSVBNQVBfTElORUFSJyxcbiAgICAgIHBvd2VyUHJlZmVyZW5jZTogJ2hpZ2gtcGVyZm9ybWFuY2UnLFxuICAgIH0sXG4gICAgc2NlbmU6IFtzY2VuZV0sXG4gIH07XG5cbiAgY29uc3QgZ2FtZSA9IG5ldyBQaGFzZXIuR2FtZShjb25maWcpO1xuXG4gIGNvbnN0IGNhbnZhcyA9IGdhbWUuY2FudmFzO1xuICBpZiAoY2FudmFzKSB7XG4gICAgY2FudmFzLmFkZEV2ZW50TGlzdGVuZXIoJ3dlYmdsY29udGV4dGxvc3QnLCAoZSkgPT4ge1xuICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgc2NlbmUuc2V0UGF1c2VkKHRydWUpO1xuICAgIH0pO1xuICAgIGNhbnZhcy5hZGRFdmVudExpc3RlbmVyKCd3ZWJnbGNvbnRleHRyZXN0b3JlZCcsICgpID0+IHtcbiAgICAgIHNjZW5lLnNldFBhdXNlZChmYWxzZSk7XG4gICAgfSk7XG4gIH1cblxuICB3aW5kb3cuZ2FtZSA9IHtcbiAgICBnZXQgc3RhdGUoKSB7XG4gICAgICByZXR1cm4gc2NlbmUuc2ltLmdldFNuYXBzaG90KCk7XG4gICAgfSxcbiAgICBzaW0oc2Vjb25kczogbnVtYmVyKSB7XG4gICAgICBzY2VuZS5hZHZhbmNlRGV0ZXJtaW5pc3RpYyhzZWNvbmRzKTtcbiAgICB9LFxuICAgIHBhdXNlKCkge1xuICAgICAgc2NlbmUuc2V0UGF1c2VkKHRydWUpO1xuICAgIH0sXG4gICAgcmVzdW1lKCkge1xuICAgICAgc2NlbmUuc2V0UGF1c2VkKGZhbHNlKTtcbiAgICB9LFxuICAgIHN0YXJ0U2VjdG9yKGluZGV4ID0gMCkge1xuICAgICAgc2NlbmUuc3RhcnRTZWN0b3IoaW5kZXgpO1xuICAgIH0sXG4gICAgc2VsZWN0VG9vbCh0b29sOiBUb29sVHlwZSkge1xuICAgICAgc2NlbmUuc2VsZWN0VG9vbCh0b29sKTtcbiAgICB9LFxuICAgIHBsYWNlQXQocm93OiBudW1iZXIsIGNvbDogbnVtYmVyKSB7XG4gICAgICByZXR1cm4gc2NlbmUudHJ5UGxhY2Uocm93LCBjb2wpO1xuICAgIH0sXG4gICAgc3RlcEN5Y2xlKCkge1xuICAgICAgc2NlbmUudHJpZ2dlclN0ZXBDeWNsZSgpO1xuICAgIH0sXG4gIH07XG59XG5cbnZvaWQgYm9vdCgpO1xuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBQbGF0Zm9ybSBzdG9yYWdlLCBhdXRvLXNhdmUsIGFuZCB0b3VjaC1nYW1lcGFkIGhlbHBlcnMgZm9yXG4gKiBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBXcmFwcyBgd2luZG93LnBpbGxvd2ZvcnQ/LnN0b3JhZ2VgICh3aXRoIGEgc2FmZSBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjayBmb3JcbiAqIGxvY2FsIHBsYXl0ZXN0cyBhbmQgc3RhbmRhbG9uZSBwcmV2aWV3cykgYW5kIGB3aW5kb3cucGlsbG93Zm9ydD8uZ2FtZXBhZGBcbiAqIHNvIGdhbWVzIGRvIG5vdCBuZWVkIHRvIHJlLWltcGxlbWVudCBwZXJzaXN0ZW5jZSBwbHVtYmluZyBvciByZWFkIFNESyBgLmQudHNgXG4gKiBmaWxlcyBvbiBldmVyeSBidWlsZC5cbiAqL1xuXG4vKiogQSB0b3VjaC1nYW1lcGFkIGJ1dHRvbiBzcGVjIG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgdHlwZSBHYW1lcGFkQnV0dG9uID0gdHJ1ZSB8IHN0cmluZyB8IHtsYWJlbDogc3RyaW5nOyBrZXk6IHN0cmluZ307XG5cbi8qKiBUb3VjaC1nYW1lcGFkIGNvbnRyb2wgbGF5b3V0IG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEdhbWVwYWRDb250cm9scyB7XG4gIGRwYWQ/OiB0cnVlIHwgJ2Fycm93cycgfCAnd2FzZCc7XG4gIGE/OiBHYW1lcGFkQnV0dG9uO1xuICBiPzogR2FtZXBhZEJ1dHRvbjtcbiAgeD86IEdhbWVwYWRCdXR0b247XG4gIHk/OiBHYW1lcGFkQnV0dG9uO1xuICBsb29rPzogKGR4OiBudW1iZXIsIGR5OiBudW1iZXIpID0+IHZvaWQ7XG4gIHpvb20/OiB0cnVlO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcmVnaXN0ZXJBdXRvU2F2ZSgpLCBtYXRjaGluZyBgcGlsbG93Zm9ydC9zdG9yYWdlLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdXRvU2F2ZU9wdGlvbnMge1xuICAvKiogUGVyaW9kaWMgc2F2ZSBpbnRlcnZhbCBpbiBtcyAoZGVmYXVsdCAxMDAwMCwgbWluIDEwMDA7IDAgZGlzYWJsZXMpLiAqL1xuICBpbnRlcnZhbE1zPzogbnVtYmVyO1xuICAvKiogV2hlbiBzZXQsIHBlcnNpc3RzIHRoZSBjYWxsYmFjaydzIHJldHVybiB2YWx1ZSB1bmRlciB0aGlzIHNpbmdsZSBrZXkuICovXG4gIGtleT86IHN0cmluZztcbn1cblxuLyoqIENhbGxiYWNrIHBhc3NlZCB0byByZWdpc3RlckF1dG9TYXZlKCkuICovXG5leHBvcnQgdHlwZSBBdXRvU2F2ZUNhbGxiYWNrID0gKFxuICByZWFzb246IHN0cmluZyxcbikgPT5cbiAgfCBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPlxuICB8IHVua25vd25cbiAgfCB2b2lkXG4gIHwgUHJvbWlzZTxSZWNvcmQ8c3RyaW5nLCB1bmtub3duPiB8IHVua25vd24gfCB2b2lkPjtcblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRTdG9yYWdlIHtcbiAgZ2V0PFQgPSB1bmtub3duPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlPzogVCk6IFByb21pc2U8VCB8IG51bGw+O1xuICBzZXQ8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPjtcbiAgZGVsZXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPjtcbiAgb25BdXRvU2F2ZShjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjaywgb3B0aW9ucz86IEF1dG9TYXZlT3B0aW9ucyk6ICgpID0+IHZvaWQ7XG59XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0R2xvYmFsIHtcbiAgc3RvcmFnZT86IFBpbGxvd2ZvcnRTdG9yYWdlO1xuICBnYW1lcGFkPzoge1xuICAgIHNldENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZDtcbiAgfTtcbn1cblxuLyoqXG4gKiBNYXggdGltZSAobXMpIHRvIHdhaXQgZm9yIHRoZSBwYXJlbnQtZnJhbWUgc3RvcmFnZSBicmlkZ2UgYmVmb3JlIGZhbGxpbmcgYmFja1xuICogdG8gYGxvY2FsU3RvcmFnZWAuIFByZXZlbnRzIDE1cyBmcmVlemVzIHdoZW4gYSBnYW1lIGlzIGVtYmVkZGVkIGluIGFuIGlmcmFtZVxuICogd2l0aG91dCBQaWxsb3dmb3J0J3Mgc3RvcmFnZSBob3N0IChlLmcuIFppcGxpbmUgU3hTIG9yIENyb3dkUGl4KS5cbiAqL1xuY29uc3QgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMgPSAyMDAwO1xuXG4vKiogU3RvcmFnZSBpbnN0YW5jZXMgdGhhdCB0aW1lZCBvdXQgd2l0aCBubyBob3N0IHJlc3BvbmRlciAoY2lyY3VpdCBicmVha2VyKS4gKi9cbmNvbnN0IHRpbWVkT3V0U3RvcmFnZXMgPSBuZXcgV2Vha1NldDxQaWxsb3dmb3J0U3RvcmFnZT4oKTtcblxuZnVuY3Rpb24gZ2V0UGlsbG93Zm9ydCgpOiBQaWxsb3dmb3J0R2xvYmFsIHwgdW5kZWZpbmVkIHtcbiAgcmV0dXJuIChnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH0pLnBpbGxvd2ZvcnQ7XG59XG5cbmZ1bmN0aW9uIGNhbGxIb3N0U3RvcmFnZTxUPihcbiAgc3RvcmFnZTogUGlsbG93Zm9ydFN0b3JhZ2UsXG4gIGZuOiAoKSA9PiBQcm9taXNlPFQ+LFxuKTogUHJvbWlzZTxUPiB7XG4gIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBQcm9taXNlLnJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gIH1cbiAgcmV0dXJuIG5ldyBQcm9taXNlPFQ+KChyZXNvbHZlLCByZWplY3QpID0+IHtcbiAgICBsZXQgc2V0dGxlZCA9IGZhbHNlO1xuICAgIGNvbnN0IHRpbWVyID0gc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICBpZiAoc2V0dGxlZCkgcmV0dXJuO1xuICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICB0aW1lZE91dFN0b3JhZ2VzLmFkZChzdG9yYWdlKTtcbiAgICAgIGNvbnNvbGUud2FybihcbiAgICAgICAgJ1t3ZWIta2l0XSBob3N0IHN0b3JhZ2UgdGltZWQgb3V0OyBmYWxsaW5nIGJhY2sgdG8gbG9jYWxTdG9yYWdlIGZvciB0aGlzIHNlc3Npb24uJyxcbiAgICAgICk7XG4gICAgICByZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICAgIH0sIEhPU1RfU1RPUkFHRV9USU1FT1VUX01TKTtcblxuICAgIFByb21pc2UucmVzb2x2ZSgpXG4gICAgICAudGhlbihmbilcbiAgICAgIC50aGVuKFxuICAgICAgICAodmFsdWUpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZXNvbHZlKHZhbHVlKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICAgIChlcnIpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZWplY3QoZXJyKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICApO1xuICB9KTtcbn1cblxuZnVuY3Rpb24gcmVhZExvY2FsU3RvcmFnZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogVCB7XG4gIHRyeSB7XG4gICAgY29uc3QgcmF3ID0gZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LmdldEl0ZW0oa2V5KTtcbiAgICBpZiAocmF3ID09PSBudWxsIHx8IHJhdyA9PT0gdW5kZWZpbmVkKSByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICAgIHJldHVybiBKU09OLnBhcnNlKHJhdykgYXMgVDtcbiAgfSBjYXRjaCB7XG4gICAgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgfVxufVxuXG5mdW5jdGlvbiB3cml0ZUxvY2FsU3RvcmFnZShrZXk6IHN0cmluZywgdmFsdWU6IHVua25vd24pOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICBpZiAodmFsdWUgPT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgY29uc3Qgc2VyaWFsaXplZCA9IEpTT04uc3RyaW5naWZ5KHZhbHVlKTtcbiAgICBpZiAoc2VyaWFsaXplZCAhPT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uc2V0SXRlbShrZXksIHNlcmlhbGl6ZWQpO1xuICAgIH1cbiAgfSBjYXRjaCB7XG4gICAgLy8gT3BhcXVlIGJsb2I6IGlmcmFtZXMgYW5kIHF1b3RhIGVycm9ycyB0aHJvdzsgaWdub3JlIHNhZmVseS5cbiAgfVxufVxuXG4vKipcbiAqIFJlYWRzIHBlcnNpc3RlZCBKU09OIGZvciBga2V5YCwgZmFsbGluZyBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgIGFuZCB0aGVuXG4gKiBgZGVmYXVsdFZhbHVlYCB3aGVuIG1pc3Npbmcgb3IgdW5yZWFkYWJsZS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGxvYWRTdGF0ZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5nZXQpIHtcbiAgICB0cnkge1xuICAgICAgY29uc3QgdmFsdWUgPSBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT5cbiAgICAgICAgc3RvcmFnZS5nZXQ8VD4oa2V5LCBkZWZhdWx0VmFsdWUpLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB2YWx1ZSA9PT0gbnVsbCB8fCB2YWx1ZSA9PT0gdW5kZWZpbmVkID8gZGVmYXVsdFZhbHVlIDogdmFsdWU7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICByZXR1cm4gcmVhZExvY2FsU3RvcmFnZShrZXksIGRlZmF1bHRWYWx1ZSk7XG59XG5cbi8qKlxuICogUGVyc2lzdHMgSlNPTi1zZXJpYWxpemFibGUgYHZhbHVlYCB1bmRlciBga2V5YCB2aWEgcGxhdGZvcm0gc3RvcmFnZSwgZmFsbGluZ1xuICogYmFjayB0byBgbG9jYWxTdG9yYWdlYC4gTmV2ZXIgdGhyb3dzIG9uIHN0b3JhZ2UgdW5hdmFpbGFiaWxpdHkuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBzYXZlU3RhdGU8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5zZXQpIHtcbiAgICB0cnkge1xuICAgICAgcmV0dXJuIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLnNldChrZXksIHZhbHVlKSk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB3cml0ZUxvY2FsU3RvcmFnZShrZXksIHZhbHVlKTtcbiAgcmV0dXJuIHZhbHVlO1xufVxuXG4vKiogRGVsZXRlcyBga2V5YCBmcm9tIHBsYXRmb3JtIHN0b3JhZ2UgKG9yIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrKS4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBkZWxldGVTdGF0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZGVsZXRlKSB7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLmRlbGV0ZShrZXkpKTtcbiAgICAgIHJldHVybjtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHRyeSB7XG4gICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGluIG9wYXF1ZSBpZnJhbWVzLlxuICB9XG59XG5cbmZ1bmN0aW9uIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IHZvaWQge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgd3JpdGVMb2NhbFN0b3JhZ2Uob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGZvciAoY29uc3QgW2ssIHZdIG9mIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pKSB7XG4gICAgICBpZiAodiAhPT0gdW5kZWZpbmVkKSB3cml0ZUxvY2FsU3RvcmFnZShrLCB2KTtcbiAgICB9XG4gIH1cbn1cblxuYXN5bmMgZnVuY3Rpb24gcGVyc2lzdEF1dG9TYXZlUmVzdWx0KFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiBQcm9taXNlPHZvaWQ+IHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIGF3YWl0IHNhdmVTdGF0ZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KVxuICAgICAgICAuZmlsdGVyKChbLCB2XSkgPT4gdiAhPT0gdW5kZWZpbmVkKVxuICAgICAgICAubWFwKChbaywgdl0pID0+IHNhdmVTdGF0ZShrLCB2KSksXG4gICAgKTtcbiAgfVxufVxuXG4vKipcbiAqIFJlZ2lzdGVycyBhbiBhdXRvLXNhdmUgY2FsbGJhY2sgdXNpbmcgYHBpbGxvd2ZvcnQuc3RvcmFnZS5vbkF1dG9TYXZlYCB3aGVuXG4gKiBhdmFpbGFibGUsIG9yIGZhbGxzIGJhY2sgdG8gYHZpc2liaWxpdHljaGFuZ2VgLCBgcGFnZWhpZGVgLCBhbmQgYSBwZXJpb2RpY1xuICogdGltZXIgd3JpdGluZyB0aHJvdWdoIGBzYXZlU3RhdGVgLiBSZXR1cm5zIGB1bnN1YnNjcmliZSgpYC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHJlZ2lzdGVyQXV0b1NhdmUoXG4gIGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMgPSB7fSxcbik6ICgpID0+IHZvaWQge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8ub25BdXRvU2F2ZSAmJiAhdGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gc3RvcmFnZS5vbkF1dG9TYXZlKGFzeW5jIChyZWFzb24pID0+IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICAgICAgcmV0dXJuIHVuZGVmaW5lZDtcbiAgICAgIH1cbiAgICAgIC8vIE1pcnJvciB0byBsb2NhbFN0b3JhZ2UgKGNhdWdodCBuby1vcCBpbiByZWFsIFBpbGxvd2ZvcnQgZ2FtZSBpZnJhbWVzKVxuICAgICAgLy8gc28gaG9zdGxlc3MgaWZyYW1lcyBzdGlsbCBwZXJzaXN0IGlmIG5vIGVhcmxpZXIgcmVhZCB0aW1lZCBvdXQsIHdoaWxlXG4gICAgICAvLyByZXR1cm5pbmcgYGRhdGFgIHByZXNlcnZlcyBzdG9yYWdlLmpzJ3Mgc2V0QmF0Y2ggKyBmbHVzaEltbWVkaWF0ZS5cbiAgICAgIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoZGF0YSwgb3B0aW9ucyk7XG4gICAgICByZXR1cm4gZGF0YTtcbiAgICB9LCBvcHRpb25zKTtcbiAgfVxuXG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBjb25zdCBydW4gPSBhc3luYyAocmVhc29uOiBzdHJpbmcpID0+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICB0cnkge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgfSBjYXRjaCAoZXJyb3IpIHtcbiAgICAgIGNvbnNvbGUuZXJyb3IoJ1t3ZWIta2l0XSBhdXRvLXNhdmU6JywgZXJyb3IpO1xuICAgIH1cbiAgfTtcblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3QgbGlzdGVuZXJPcHRzID0ge3NpZ25hbDogYWJvcnQuc2lnbmFsfTtcbiAgY29uc3QgZG9jID0gKGdsb2JhbFRoaXMgYXMge2RvY3VtZW50PzogRG9jdW1lbnR9KS5kb2N1bWVudDtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgZG9jPy5hZGRFdmVudExpc3RlbmVyKFxuICAgICd2aXNpYmlsaXR5Y2hhbmdlJyxcbiAgICAoKSA9PiB7XG4gICAgICBpZiAoZG9jPy52aXNpYmlsaXR5U3RhdGUgPT09ICdoaWRkZW4nKSB2b2lkIHJ1bigndmlzaWJpbGl0eWNoYW5nZScpO1xuICAgIH0sXG4gICAgbGlzdGVuZXJPcHRzLFxuICApO1xuICB3aW4/LmFkZEV2ZW50TGlzdGVuZXIoJ3BhZ2VoaWRlJywgKCkgPT4gdm9pZCBydW4oJ3BhZ2VoaWRlJyksIGxpc3RlbmVyT3B0cyk7XG5cbiAgY29uc3QgcmF3SW50ZXJ2YWwgPSBvcHRpb25zLmludGVydmFsTXMgPz8gMTAwMDA7XG4gIGxldCB0aW1lcjogUmV0dXJuVHlwZTx0eXBlb2Ygc2V0SW50ZXJ2YWw+IHwgbnVsbCA9IG51bGw7XG4gIGlmIChOdW1iZXIuaXNGaW5pdGUocmF3SW50ZXJ2YWwpICYmIHJhd0ludGVydmFsID4gMCkge1xuICAgIGNvbnN0IGNsYW1wZWRNcyA9IE1hdGgubWF4KDEwMDAsIHJhd0ludGVydmFsKTtcbiAgICB0aW1lciA9IHNldEludGVydmFsKCgpID0+IHZvaWQgcnVuKCdpbnRlcnZhbCcpLCBjbGFtcGVkTXMpO1xuICB9XG5cbiAgcmV0dXJuICgpID0+IHtcbiAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgYWJvcnQuYWJvcnQoKTtcbiAgICBpZiAodGltZXIgIT09IG51bGwpIGNsZWFySW50ZXJ2YWwodGltZXIpO1xuICB9O1xufVxuXG4vKipcbiAqIFNob3dzIG9yIHVwZGF0ZXMgdG91Y2ggY29udHJvbHMgb24gcGhvbmVzLCBvciBoaWRlcyB0aGVtIHdoZW4gYG51bGxgLlxuICogU2FmZSBuby1vcCB3aGVuIHRoZSB0b3VjaC1nYW1lcGFkIHNjcmlwdCBpcyBub3QgbG9hZGVkLlxuICovXG5leHBvcnQgZnVuY3Rpb24gc2V0VG91Y2hDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQge1xuICB0cnkge1xuICAgIChcbiAgICAgIGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfVxuICAgICkucGlsbG93Zm9ydD8uZ2FtZXBhZD8uc2V0Q29udHJvbHMoY29udHJvbHMpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaWYgdG91Y2gtZ2FtZXBhZCBob3N0IHNjcmlwdCBpcyB1bmF2YWlsYWJsZS5cbiAgfVxufVxuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBFbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIHBsdW1iaW5nIGZvciBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBIYW5kbGVzIGZpcnN0LWdlc3R1cmUgQXVkaW9Db250ZXh0IHVubG9jaywgaWZyYW1lLXNhZmUgYGZldGNoKHN0cmluZylgIGF1ZGlvXG4gKiBsb2FkaW5nLCBsb29waW5nIEJHTSB3aXRoIGNyb3NzZmFkZS9zdG9wLCByYXRlLWxpbWl0ZWQgb25lLXNob3QgU0ZYLCB2b2x1bWVcbiAqIGJ1c2VzLCBhbmQgb3B0aW9uYWwgbXV0ZSBwZXJzaXN0ZW5jZS4gQ29udGFpbnMgbm8gcHJlc2V0IHNvdW5kczsgZXhwb3Nlc1xuICogYGNvbnRleHRgIGFuZCBgc2Z4R2FpbmAvYGJnbUdhaW5gIHNvIGdhbWVzIHdpdGggY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMgY2FuXG4gKiBjb25uZWN0IGludG8gdGhlIHNhbWUgdW5sb2NrZWQsIG11dGUtYXdhcmUgYnVzLlxuICovXG5cbmltcG9ydCB7bG9hZFN0YXRlLCBzYXZlU3RhdGV9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuXG4vKiogT3B0aW9ucyBmb3IgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9PcHRpb25zIHtcbiAgLyoqIEluaXRpYWwgQkdNIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjUuICovXG4gIGJnbVZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgU0ZYIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjguICovXG4gIHNmeFZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgbXV0ZSBzdGF0ZSAob3ZlcnJpZGRlbiBpZiBgbXV0ZVN0b3JhZ2VLZXlgIGhhcyBhIHNhdmVkIHZhbHVlKS4gKi9cbiAgbXV0ZWQ/OiBib29sZWFuO1xuICAvKiogV2hlbiBzZXQsIGxvYWRzIGFuZCBwZXJzaXN0cyB0aGUgbXV0ZSBib29sZWFuIHVuZGVyIHRoaXMgc3RvcmFnZSBrZXkuICovXG4gIG11dGVTdG9yYWdlS2V5Pzogc3RyaW5nO1xuICAvKiogRGVmYXVsdCBtaW5pbXVtIG1zIGJldHdlZW4gaWRlbnRpY2FsIFNGWCBwbGF5cy4gRGVmYXVsdCA0MC4gKi9cbiAgZGVmYXVsdFNmeE1pbkdhcE1zPzogbnVtYmVyO1xuICAvKiogVGVzdCBob29rIGZvciBzdXBwbHlpbmcgYSBmYWtlIEF1ZGlvQ29udGV4dC4gKi9cbiAgY3JlYXRlQ29udGV4dD86ICgpID0+IEF1ZGlvQ29udGV4dDtcbiAgLyoqIFRlc3QgaG9vayBmb3IgdGhlIG1vbm90b25pYyBjbG9jayAobXMpLiBEZWZhdWx0cyB0byBgcGVyZm9ybWFuY2Uubm93YC4gKi9cbiAgbm93PzogKCkgPT4gbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheUJnbSgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBCZ21QbGF5T3B0aW9ucyB7XG4gIGxvb3A/OiBib29sZWFuO1xuICAvKiogUGVyLXRyYWNrIGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogT3B0aW9uYWwgZmFkZS1pbi9vdXQgZHVyYXRpb24gaW4gbXMuIERlZmF1bHQgMC4gKi9cbiAgZmFkZU1zPzogbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheVNmeCgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBTZnhQbGF5T3B0aW9ucyB7XG4gIC8qKiBQZXItcGxheSBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEJhc2UgcGxheWJhY2sgcmF0ZS4gRGVmYXVsdCAxLiAqL1xuICByYXRlPzogbnVtYmVyO1xuICAvKiogUmFuZG9tIFx1MDBCMSBwbGF5YmFjayByYXRlIHNwcmVhZCAoZS5nLiAwLjA4IFx1MjE5MiBbcmF0ZS0wLjA4LCByYXRlKzAuMDhdKS4gKi9cbiAgaml0dGVyPzogbnVtYmVyO1xuICAvKiogTWluaW11bSBtcyBiZXR3ZWVuIHBsYXlzIG9mIHRoZSBzYW1lIGtleS4gRGVmYXVsdHMgdG8gYGRlZmF1bHRTZnhNaW5HYXBNc2AuICovXG4gIG1pbkdhcE1zPzogbnVtYmVyO1xufVxuXG4vKiogSGFuZGxlIHJldHVybmVkIGJ5IGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvTWFuYWdlciB7XG4gIC8qKiBVbmxvY2tlZCBBdWRpb0NvbnRleHQgKG51bGwgYmVmb3JlIGZpcnN0IHVubG9jayBvciB3aGVuIHVuc3VwcG9ydGVkKS4gKi9cbiAgcmVhZG9ubHkgY29udGV4dDogQXVkaW9Db250ZXh0IHwgbnVsbDtcbiAgLyoqIEJHTSBnYWluIGJ1cyBmb3IgY3VzdG9tIHJvdXRpbmcuICovXG4gIHJlYWRvbmx5IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIFNGWCBnYWluIGJ1cyBmb3IgY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMuICovXG4gIHJlYWRvbmx5IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIExhemlseSBjcmVhdGVzIGFuZCByZXN1bWVzIHRoZSBBdWRpb0NvbnRleHQ7IHNhZmUgdG8gY2FsbCByZXBlYXRlZGx5LiAqL1xuICB1bmxvY2soKTogUHJvbWlzZTx2b2lkPjtcbiAgLyoqIFByZWxvYWRzIG5hbWVkIGF1ZGlvIFVSTHMgaW4gcGFyYWxsZWw7IG5ldmVyIHJlamVjdHMgb24gbWlzc2luZyBmaWxlcy4gKi9cbiAgbG9hZChcbiAgICB0cmFja3M6IFJlY29yZDxzdHJpbmcsIHN0cmluZyB8IFVSTD4sXG4gICk6IFByb21pc2U8e2xvYWRlZDogc3RyaW5nW107IGZhaWxlZDogc3RyaW5nW119PjtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgbG9vcGluZyBCR00uICovXG4gIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IEJnbVBsYXlPcHRpb25zKTogdm9pZDtcbiAgLyoqIFN0b3BzIGFjdGl2ZSBCR00gKHdpdGggb3B0aW9uYWwgZmFkZS1vdXQgaW4gbXMpLiAqL1xuICBzdG9wQmdtKGZhZGVNcz86IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGEgb25lLXNob3QgU0ZYLiAqL1xuICBwbGF5U2Z4KGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBTZnhQbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIHNldE11dGVkKG11dGVkOiBib29sZWFuKTogdm9pZDtcbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuO1xuICBpc011dGVkKCk6IGJvb2xlYW47XG4gIHNldEJnbVZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIHNldFNmeFZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhdWRpbywgcmVtb3ZlcyBnZXN0dXJlIGxpc3RlbmVycywgYW5kIGNsb3NlcyB0aGUgQXVkaW9Db250ZXh0LiAqL1xuICBkaXNwb3NlKCk6IHZvaWQ7XG59XG5cbmZ1bmN0aW9uIGNsYW1wMDEodjogbnVtYmVyKTogbnVtYmVyIHtcbiAgcmV0dXJuIE51bWJlci5pc0Zpbml0ZSh2KSA/IE1hdGgubWluKDEsIE1hdGgubWF4KDAsIHYpKSA6IDA7XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHJlYWRTYXZlZE11dGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPGJvb2xlYW4gfCBudWxsPiB7XG4gIGNvbnN0IHZhbCA9IGF3YWl0IGxvYWRTdGF0ZTxib29sZWFuIHwgbnVsbD4oa2V5LCBudWxsKTtcbiAgcmV0dXJuIHR5cGVvZiB2YWwgPT09ICdib29sZWFuJyA/IHZhbCA6IG51bGw7XG59XG5cbmZ1bmN0aW9uIHdyaXRlU2F2ZWRNdXRlKGtleTogc3RyaW5nLCBtdXRlZDogYm9vbGVhbik6IHZvaWQge1xuICB2b2lkIHNhdmVTdGF0ZShrZXksIG11dGVkKTtcbn1cblxuLyoqIENyZWF0ZXMgYW4gZW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBtYW5hZ2VyIHdpdGggYXV0b21hdGljIGdlc3R1cmUgdW5sb2NrLiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGNyZWF0ZUF1ZGlvKG9wdGlvbnM6IEF1ZGlvT3B0aW9ucyA9IHt9KTogQXVkaW9NYW5hZ2VyIHtcbiAgbGV0IGJnbVZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5iZ21Wb2x1bWUgPz8gMC41KTtcbiAgbGV0IHNmeFZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5zZnhWb2x1bWUgPz8gMC44KTtcbiAgbGV0IG11dGVkID0gQm9vbGVhbihvcHRpb25zLm11dGVkID8/IGZhbHNlKTtcbiAgY29uc3QgbXV0ZVN0b3JhZ2VLZXkgPSBvcHRpb25zLm11dGVTdG9yYWdlS2V5O1xuICBjb25zdCBkZWZhdWx0U2Z4TWluR2FwTXMgPSBNYXRoLm1heCgwLCBvcHRpb25zLmRlZmF1bHRTZnhNaW5HYXBNcyA/PyA0MCk7XG4gIGNvbnN0IG5vdyA9IG9wdGlvbnMubm93ID8/ICgoKSA9PiBwZXJmb3JtYW5jZS5ub3coKSk7XG5cbiAgbGV0IGN0eDogQXVkaW9Db250ZXh0IHwgbnVsbCA9IG51bGw7XG4gIGxldCBtYXN0ZXJHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBsZXQgbXV0ZUV4cGxpY2l0bHlTZXQgPSBmYWxzZTtcblxuICBjb25zdCByYXdCeXRlcyA9IG5ldyBNYXA8c3RyaW5nLCBBcnJheUJ1ZmZlcj4oKTtcbiAgY29uc3QgZGVjb2RlZCA9IG5ldyBNYXA8c3RyaW5nLCBBdWRpb0J1ZmZlcj4oKTtcbiAgY29uc3QgcGVuZGluZ0xvYWRzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8dm9pZD4+KCk7XG4gIGNvbnN0IHJlZ2lzdGVyZWRLZXlzID0gbmV3IFNldDxzdHJpbmc+KCk7XG4gIGNvbnN0IHBlbmRpbmdEZWNvZGVzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPj4oKTtcbiAgY29uc3QgbGFzdFNmeEF0ID0gbmV3IE1hcDxzdHJpbmcsIG51bWJlcj4oKTtcblxuICBsZXQgY3VycmVudEJnbToge1xuICAgIGtleTogc3RyaW5nO1xuICAgIHNvdXJjZTogQXVkaW9CdWZmZXJTb3VyY2VOb2RlO1xuICAgIGdhaW46IEdhaW5Ob2RlO1xuICB9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBwZW5kaW5nQmdtOiB7a2V5OiBzdHJpbmc7IG9wdHM6IEJnbVBsYXlPcHRpb25zfSB8IG51bGwgPSBudWxsO1xuICBsZXQgbG9hZGluZ0JnbUtleTogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HZW5lcmF0aW9uID0gMDtcblxuICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHtcbiAgICB2b2lkIHJlYWRTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXkpLnRoZW4oKHNhdmVkKSA9PiB7XG4gICAgICBpZiAoIWRpc3Bvc2VkICYmICFtdXRlRXhwbGljaXRseVNldCAmJiBzYXZlZCAhPT0gbnVsbCkge1xuICAgICAgICBtdXRlZCA9IHNhdmVkO1xuICAgICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHN5bmNHYWlucygpOiB2b2lkIHtcbiAgICBpZiAobWFzdGVyR2FpbikgbWFzdGVyR2Fpbi5nYWluLnZhbHVlID0gbXV0ZWQgPyAwIDogMTtcbiAgICBpZiAoYmdtR2FpbikgYmdtR2Fpbi5nYWluLnZhbHVlID0gYmdtVm9sdW1lO1xuICAgIGlmIChzZnhHYWluKSBzZnhHYWluLmdhaW4udmFsdWUgPSBzZnhWb2x1bWU7XG4gIH1cblxuICBmdW5jdGlvbiBlbnN1cmVDb250ZXh0KCk6IEF1ZGlvQ29udGV4dCB8IG51bGwge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgaWYgKGN0eCkgcmV0dXJuIGN0eDtcbiAgICBjb25zdCBjdG9yID1cbiAgICAgIG9wdGlvbnMuY3JlYXRlQ29udGV4dCA/P1xuICAgICAgKCgpID0+IHtcbiAgICAgICAgY29uc3QgQXVkaW9DdHggPVxuICAgICAgICAgIGdsb2JhbFRoaXMuQXVkaW9Db250ZXh0ID8/XG4gICAgICAgICAgKGdsb2JhbFRoaXMgYXMge3dlYmtpdEF1ZGlvQ29udGV4dD86IHR5cGVvZiBBdWRpb0NvbnRleHR9KVxuICAgICAgICAgICAgLndlYmtpdEF1ZGlvQ29udGV4dDtcbiAgICAgICAgaWYgKCFBdWRpb0N0eCkgdGhyb3cgbmV3IEVycm9yKCdBdWRpb0NvbnRleHQgdW5hdmFpbGFibGUnKTtcbiAgICAgICAgcmV0dXJuIG5ldyBBdWRpb0N0eCgpO1xuICAgICAgfSk7XG4gICAgdHJ5IHtcbiAgICAgIGN0eCA9IGN0b3IoKTtcbiAgICAgIG1hc3RlckdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBzZnhHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIHNmeEdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIG1hc3RlckdhaW4uY29ubmVjdChjdHguZGVzdGluYXRpb24pO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0gY2F0Y2gge1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIGZldGNoQnl0ZXModXJsOiBzdHJpbmcgfCBVUkwpOiBQcm9taXNlPEFycmF5QnVmZmVyIHwgbnVsbD4ge1xuICAgIHRyeSB7XG4gICAgICAvLyBQbGFpbiBzdHJpbmcgZmV0Y2goKSB3b3JrcyBpbnNpZGUgdGhlIGJsb2I6IHByZXZpZXcgaWZyYW1lIGJyaWRnZS5cbiAgICAgIGNvbnN0IHJlcyA9IGF3YWl0IGZldGNoKFN0cmluZyh1cmwpKTtcbiAgICAgIGlmICghcmVzLm9rKSByZXR1cm4gbnVsbDtcbiAgICAgIHJldHVybiBhd2FpdCByZXMuYXJyYXlCdWZmZXIoKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHJlc29sdmVCdWZmZXIoa2V5T3JVcmw6IHN0cmluZyk6IFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBjb25zdCBjYWNoZWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgaWYgKGNhY2hlZCkgcmV0dXJuIGNhY2hlZDtcbiAgICBjb25zdCBpbmZsaWdodCA9IHBlbmRpbmdEZWNvZGVzLmdldChrZXlPclVybCk7XG4gICAgaWYgKGluZmxpZ2h0KSByZXR1cm4gaW5mbGlnaHQ7XG5cbiAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGNvbnN0IHBlbmRpbmdMb2FkID0gcGVuZGluZ0xvYWRzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmIChwZW5kaW5nTG9hZCkge1xuICAgICAgICAgIGF3YWl0IHBlbmRpbmdMb2FkO1xuICAgICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgYWZ0ZXJMb2FkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmIChhZnRlckxvYWQpIHJldHVybiBhZnRlckxvYWQ7XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICAgIGlmICghYXVkaW9DdHgpIHJldHVybiBudWxsO1xuICAgICAgICBsZXQgYnl0ZXMgPSByYXdCeXRlcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAoIWJ5dGVzKSB7XG4gICAgICAgICAgaWYgKHJlZ2lzdGVyZWRLZXlzLmhhcyhrZXlPclVybCkpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGZldGNoZWQgPSBhd2FpdCBmZXRjaEJ5dGVzKGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoIWZldGNoZWQgfHwgZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGJ5dGVzID0gZmV0Y2hlZDtcbiAgICAgICAgfVxuICAgICAgICAvLyBTbGljZSBzbyBkZWNvZGVBdWRpb0RhdGEgZGV0YWNoaW5nIHRoZSBidWZmZXIgZG9lcyBub3QgY29ycnVwdCBjYWNoZS5cbiAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgYXVkaW9DdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgZGVjb2RlZC5zZXQoa2V5T3JVcmwsIGJ1Zik7XG4gICAgICAgIHJldHVybiBidWY7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgICB9IGZpbmFsbHkge1xuICAgICAgICBwZW5kaW5nRGVjb2Rlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgfVxuICAgIH0pKCk7XG4gICAgcGVuZGluZ0RlY29kZXMuc2V0KGtleU9yVXJsLCB0YXNrKTtcbiAgICByZXR1cm4gdGFzaztcbiAgfVxuXG4gIGZ1bmN0aW9uIHN0b3BCZ20oZmFkZU1zID0gMCk6IHZvaWQge1xuICAgIGJnbUdlbmVyYXRpb24rKztcbiAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICBpZiAoIWN1cnJlbnRCZ20pIHJldHVybjtcbiAgICBjb25zdCBhY3RpdmUgPSBjdXJyZW50QmdtO1xuICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgIHRyeSB7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBjdHggJiYgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmNhbmNlbFNjaGVkdWxlZFZhbHVlcz8uKHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oYWN0aXZlLmdhaW4uZ2Fpbi52YWx1ZSwgdCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AodCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKCk7XG4gICAgICB9XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBTb3VyY2UgbWF5IGFscmVhZHkgaGF2ZSBlbmRlZC5cbiAgICB9XG4gIH1cblxuICBmdW5jdGlvbiBzdGFydEJnbU5vdyhrZXk6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMsIGdlbjogbnVtYmVyKTogdm9pZCB7XG4gICAgbG9hZGluZ0JnbUtleSA9IGtleTtcbiAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5KS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgIGlmIChnZW4gPT09IGJnbUdlbmVyYXRpb24gJiYgbG9hZGluZ0JnbUtleSA9PT0ga2V5KSB7XG4gICAgICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgICAgfVxuICAgICAgaWYgKGRpc3Bvc2VkIHx8IGdlbiAhPT0gYmdtR2VuZXJhdGlvbiB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIWJnbUdhaW4pIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKGN0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgICAgcGVuZGluZ0JnbSA9IHtrZXksIG9wdHN9O1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGNvbnN0IHRhcmdldFZvbCA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgc291cmNlLmxvb3AgPSBvcHRzLmxvb3AgPz8gdHJ1ZTtcbiAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgZ2Fpbi5jb25uZWN0KGJnbUdhaW4pO1xuICAgICAgY29uc3QgZmFkZU1zID0gTWF0aC5tYXgoMCwgb3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oMCwgdCk7XG4gICAgICAgIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSh0YXJnZXRWb2wsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IHRhcmdldFZvbDtcbiAgICAgIH1cbiAgICAgIHNvdXJjZS5vbmVuZGVkID0gKCkgPT4ge1xuICAgICAgICBpZiAoY3VycmVudEJnbT8uc291cmNlID09PSBzb3VyY2UpIHtcbiAgICAgICAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICAgICAgfVxuICAgICAgfTtcbiAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgY3VycmVudEJnbSA9IHtrZXksIHNvdXJjZSwgZ2Fpbn07XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zID0ge30pOiB2b2lkIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBpZiAoY3VycmVudEJnbT8ua2V5ID09PSBrZXlPclVybCB8fCBsb2FkaW5nQmdtS2V5ID09PSBrZXlPclVybCkgcmV0dXJuO1xuICAgIHN0b3BCZ20ob3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgY29uc3QgZ2VuID0gKytiZ21HZW5lcmF0aW9uO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICBwZW5kaW5nQmdtID0ge2tleToga2V5T3JVcmwsIG9wdHN9O1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBzdGFydEJnbU5vdyhrZXlPclVybCwgb3B0cywgZ2VuKTtcbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm47XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgdHJ5IHtcbiAgICAgICAgYXdhaXQgYXVkaW9DdHgucmVzdW1lKCk7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgIH1cbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdydW5uaW5nJykge1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGlmIChwZW5kaW5nQmdtICYmICFkaXNwb3NlZCkge1xuICAgICAgICBjb25zdCB7a2V5LCBvcHRzfSA9IHBlbmRpbmdCZ207XG4gICAgICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgICAgICBzdGFydEJnbU5vdyhrZXksIG9wdHMsIGJnbUdlbmVyYXRpb24pO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBpZiAod2luPy5hZGRFdmVudExpc3RlbmVyKSB7XG4gICAgY29uc3Qgb25HZXN0dXJlID0gKCkgPT4ge1xuICAgICAgdm9pZCB1bmxvY2soKTtcbiAgICB9O1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICB9XG5cbiAgcmV0dXJuIHtcbiAgICBnZXQgY29udGV4dCgpIHtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSxcbiAgICBnZXQgYmdtR2FpbigpIHtcbiAgICAgIHJldHVybiBiZ21HYWluO1xuICAgIH0sXG4gICAgZ2V0IHNmeEdhaW4oKSB7XG4gICAgICByZXR1cm4gc2Z4R2FpbjtcbiAgICB9LFxuICAgIHVubG9jayxcbiAgICBhc3luYyBsb2FkKHRyYWNrcykge1xuICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4ge2xvYWRlZDogW10sIGZhaWxlZDogT2JqZWN0LmtleXModHJhY2tzKX07XG4gICAgICBjb25zdCBsb2FkZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBjb25zdCBmYWlsZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgICAgT2JqZWN0LmVudHJpZXModHJhY2tzKS5tYXAoKFtrZXksIHVybF0pID0+IHtcbiAgICAgICAgICByZWdpc3RlcmVkS2V5cy5hZGQoa2V5KTtcbiAgICAgICAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgICAgICAgIGNvbnN0IGJ5dGVzID0gYXdhaXQgZmV0Y2hCeXRlcyh1cmwpO1xuICAgICAgICAgICAgaWYgKCFieXRlcyB8fCBkaXNwb3NlZCkge1xuICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBpZiAoY3R4KSB7XG4gICAgICAgICAgICAgIHRyeSB7XG4gICAgICAgICAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgY3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgICAgICAgICAgaWYgKGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICBkZWNvZGVkLnNldChrZXksIGJ1Zik7XG4gICAgICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH0gY2F0Y2gge1xuICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICByYXdCeXRlcy5zZXQoa2V5LCBieXRlcyk7XG4gICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgIH0pKCk7XG4gICAgICAgICAgY29uc3QgdHJhY2tlZCA9IHRhc2suZmluYWxseSgoKSA9PiB7XG4gICAgICAgICAgICBpZiAocGVuZGluZ0xvYWRzLmdldChrZXkpID09PSB0cmFja2VkKSB7XG4gICAgICAgICAgICAgIHBlbmRpbmdMb2Fkcy5kZWxldGUoa2V5KTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9KTtcbiAgICAgICAgICBwZW5kaW5nTG9hZHMuc2V0KGtleSwgdHJhY2tlZCk7XG4gICAgICAgICAgcmV0dXJuIHRyYWNrZWQ7XG4gICAgICAgIH0pLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB7bG9hZGVkLCBmYWlsZWR9O1xuICAgIH0sXG4gICAgcGxheUJnbSxcbiAgICBzdG9wQmdtLFxuICAgIHBsYXlTZngoa2V5T3JVcmwsIG9wdHMgPSB7fSkge1xuICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkKSByZXR1cm47XG4gICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnIHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICBjb25zdCBtaW5HYXAgPSBvcHRzLm1pbkdhcE1zID8/IGRlZmF1bHRTZnhNaW5HYXBNcztcbiAgICAgIGNvbnN0IHQgPSBub3coKTtcbiAgICAgIGNvbnN0IHByZXYgPSBsYXN0U2Z4QXQuZ2V0KGtleU9yVXJsKTtcbiAgICAgIGlmIChtaW5HYXAgPiAwICYmIHByZXYgIT09IHVuZGVmaW5lZCAmJiB0IC0gcHJldiA8IG1pbkdhcCkgcmV0dXJuO1xuICAgICAgbGFzdFNmeEF0LnNldChrZXlPclVybCwgdCk7XG5cbiAgICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXlPclVybCkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgICAgY29uc3QgYmFzZVJhdGUgPSBvcHRzLnJhdGUgPz8gMTtcbiAgICAgICAgY29uc3Qgaml0dGVyID0gb3B0cy5qaXR0ZXIgPz8gMDtcbiAgICAgICAgaWYgKHNvdXJjZS5wbGF5YmFja1JhdGUpIHtcbiAgICAgICAgICBzb3VyY2UucGxheWJhY2tSYXRlLnZhbHVlID1cbiAgICAgICAgICAgIGppdHRlciA+IDBcbiAgICAgICAgICAgICAgPyBNYXRoLm1heCgwLjI1LCBiYXNlUmF0ZSArIChNYXRoLnJhbmRvbSgpICogMiAtIDEpICogaml0dGVyKVxuICAgICAgICAgICAgICA6IGJhc2VSYXRlO1xuICAgICAgICB9XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgICBnYWluLmNvbm5lY3Qoc2Z4R2Fpbik7XG4gICAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgfSk7XG4gICAgfSxcbiAgICBzZXRNdXRlZChuZXh0KSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9IEJvb2xlYW4obmV4dCk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICB9LFxuICAgIHRvZ2dsZU11dGUoKSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9ICFtdXRlZDtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgICAgcmV0dXJuIG11dGVkO1xuICAgIH0sXG4gICAgaXNNdXRlZDogKCkgPT4gbXV0ZWQsXG4gICAgc2V0QmdtVm9sdW1lKHZvbHVtZSkge1xuICAgICAgYmdtVm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBzZXRTZnhWb2x1bWUodm9sdW1lKSB7XG4gICAgICBzZnhWb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIGRpc3Bvc2UoKSB7XG4gICAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgICBzdG9wQmdtKCk7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgY29uc3QgdG9DbG9zZSA9IGN0eDtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICBtYXN0ZXJHYWluID0gbnVsbDtcbiAgICAgIGJnbUdhaW4gPSBudWxsO1xuICAgICAgc2Z4R2FpbiA9IG51bGw7XG4gICAgICB2b2lkIHRvQ2xvc2U/LmNsb3NlPy4oKS5jYXRjaCgoKSA9PiB7fSk7XG4gICAgfSxcbiAgfTtcbn1cbiIsICJpbXBvcnQgeyBjcmVhdGVBdWRpbywgdHlwZSBBdWRpb01hbmFnZXIgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvJztcbmltcG9ydCB7IFRvb2xUeXBlIH0gZnJvbSAnLi90eXBlcyc7XG5cbmV4cG9ydCBjbGFzcyBIZXBhdGljQXVkaW8ge1xuICBwcml2YXRlIG1ncjogQXVkaW9NYW5hZ2VyO1xuICBwcml2YXRlIGxvYWRlZCA9IGZhbHNlO1xuICBwcml2YXRlIGJnbVN0YXJ0ZWQgPSBmYWxzZTtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICB0aGlzLm1nciA9IGNyZWF0ZUF1ZGlvKHtcbiAgICAgIGJnbVZvbHVtZTogMC4zNCxcbiAgICAgIHNmeFZvbHVtZTogMC43MixcbiAgICAgIG11dGVTdG9yYWdlS2V5OiAnaGVwYXRpY19ibHVlcHJpbnRfbXV0ZWQnLFxuICAgICAgZGVmYXVsdFNmeE1pbkdhcE1zOiA1NSxcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyBhc3luYyBwcmVsb2FkKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmICh0aGlzLmxvYWRlZCkgcmV0dXJuO1xuICAgIHRoaXMubG9hZGVkID0gdHJ1ZTtcbiAgICBhd2FpdCB0aGlzLm1nci5sb2FkKHtcbiAgICAgIGJnbTogJ2Fzc2V0cy9hdWRpby9iZ21faGVwYXRpY19wdWxzZS5tcDMnLFxuICAgICAgcGxhY2VfdmVzc2VsOiAnYXNzZXRzL2F1ZGlvL3NmeF9wbGFjZV92ZXNzZWwud2F2JyxcbiAgICAgIHBsYWNlX251dHJpZW50OiAnYXNzZXRzL2F1ZGlvL3NmeF9wbGFjZV9udXRyaWVudC53YXYnLFxuICAgICAgcGxhY2VfY2VsbDogJ2Fzc2V0cy9hdWRpby9zZnhfcGxhY2VfY2VsbC53YXYnLFxuICAgICAgd2FybmluZzogJ2Fzc2V0cy9hdWRpby9zZnhfd2FybmluZy53YXYnLFxuICAgICAgc2Nhcl9jbGVhcjogJ2Fzc2V0cy9hdWRpby9zZnhfc2Nhcl9jbGVhci53YXYnLFxuICAgICAgbmVjcm9zaXM6ICdhc3NldHMvYXVkaW8vc2Z4X25lY3Jvc2lzLndhdicsXG4gICAgICBjeWNsZTogJ2Fzc2V0cy9hdWRpby9zZnhfY3ljbGUud2F2JyxcbiAgICAgIHdpbjogJ2Fzc2V0cy9hdWRpby9zZnhfd2luLndhdicsXG4gICAgICBsb3NlOiAnYXNzZXRzL2F1ZGlvL3NmeF9sb3NlLndhdicsXG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgdW5sb2NrQW5kU3RhcnRCZ20oKTogdm9pZCB7XG4gICAgdGhpcy5tZ3IudW5sb2NrKCk7XG4gICAgaWYgKCF0aGlzLmJnbVN0YXJ0ZWQpIHtcbiAgICAgIHRoaXMuYmdtU3RhcnRlZCA9IHRydWU7XG4gICAgICB0aGlzLm1nci5wbGF5QmdtKCdiZ20nLCB7IGxvb3A6IHRydWUsIHZvbHVtZTogMC4zNCwgZmFkZU1zOiA2MDAgfSk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHBsYXlQbGFjZSh0b29sOiBUb29sVHlwZSk6IHZvaWQge1xuICAgIGNvbnN0IGtleSA9XG4gICAgICB0b29sID09PSAndmVzc2VsJyA/ICdwbGFjZV92ZXNzZWwnIDogdG9vbCA9PT0gJ251dHJpZW50JyA/ICdwbGFjZV9udXRyaWVudCcgOiAncGxhY2VfY2VsbCc7XG4gICAgdGhpcy5tZ3IucGxheVNmeChrZXksIHsgaml0dGVyOiAwLjA2LCB2b2x1bWU6IDAuNzggfSk7XG4gIH1cblxuICBwdWJsaWMgcGxheVdhcm5pbmcoKTogdm9pZCB7XG4gICAgdGhpcy5tZ3IucGxheVNmeCgnd2FybmluZycsIHsgdm9sdW1lOiAwLjY1LCBtaW5HYXBNczogNDUwIH0pO1xuICB9XG5cbiAgcHVibGljIHBsYXlTY2FyQ2xlYXIoKTogdm9pZCB7XG4gICAgdGhpcy5tZ3IucGxheVNmeCgnc2Nhcl9jbGVhcicsIHsgdm9sdW1lOiAwLjksIG1pbkdhcE1zOiAxMjAgfSk7XG4gIH1cblxuICBwdWJsaWMgcGxheU5lY3Jvc2lzKCk6IHZvaWQge1xuICAgIHRoaXMubWdyLnBsYXlTZngoJ25lY3Jvc2lzJywgeyB2b2x1bWU6IDAuODUsIG1pbkdhcE1zOiAxNTAgfSk7XG4gIH1cblxuICBwdWJsaWMgcGxheUN5Y2xlKCk6IHZvaWQge1xuICAgIHRoaXMubWdyLnBsYXlTZngoJ2N5Y2xlJywgeyB2b2x1bWU6IDAuNDIsIG1pbkdhcE1zOiAyNTAgfSk7XG4gIH1cblxuICBwdWJsaWMgcGxheVdpbigpOiB2b2lkIHtcbiAgICB0aGlzLm1nci5wbGF5U2Z4KCd3aW4nLCB7IHZvbHVtZTogMC45IH0pO1xuICB9XG5cbiAgcHVibGljIHBsYXlMb3NlKCk6IHZvaWQge1xuICAgIHRoaXMubWdyLnBsYXlTZngoJ2xvc2UnLCB7IHZvbHVtZTogMC44NSB9KTtcbiAgfVxuXG4gIHB1YmxpYyB0b2dnbGVNdXRlKCk6IGJvb2xlYW4ge1xuICAgIHRoaXMubWdyLnRvZ2dsZU11dGUoKTtcbiAgICByZXR1cm4gdGhpcy5tZ3IuaXNNdXRlZCgpO1xuICB9XG5cbiAgcHVibGljIGlzTXV0ZWQoKTogYm9vbGVhbiB7XG4gICAgcmV0dXJuIHRoaXMubWdyLmlzTXV0ZWQoKTtcbiAgfVxufVxuIiwgImltcG9ydCBQaGFzZXIgZnJvbSAncGhhc2VyJztcbmltcG9ydCB7IEhlcGF0aWNBdWRpbyB9IGZyb20gJy4uL2F1ZGlvJztcbmltcG9ydCB7IFNFQ1RPUlMgfSBmcm9tICcuLi9sZXZlbHMnO1xuaW1wb3J0IHsgSGVwYXRpY1NpbXVsYXRpb24gfSBmcm9tICcuLi9zaW11bGF0aW9uJztcbmltcG9ydCB7IENlbGxTdGF0ZSwgU2ltRXZlbnQsIFRpbGVUeXBlLCBUb29sVHlwZSB9IGZyb20gJy4uL3R5cGVzJztcbmltcG9ydCB7IEh1ZENvbnRyb2xsZXIgfSBmcm9tICcuLi91aSc7XG5cbmludGVyZmFjZSBCb2FyZE1ldHJpY3Mge1xuICBvcmlnaW5YOiBudW1iZXI7XG4gIG9yaWdpblk6IG51bWJlcjtcbiAgY2VsbFNpemU6IG51bWJlcjtcbiAgYm9hcmRQeDogbnVtYmVyO1xufVxuXG5pbnRlcmZhY2UgQnVyc3RQYXJ0aWNsZSB7XG4gIHg6IG51bWJlcjtcbiAgeTogbnVtYmVyO1xuICB2eDogbnVtYmVyO1xuICB2eTogbnVtYmVyO1xuICByYWRpdXM6IG51bWJlcjtcbiAgY29sb3I6IG51bWJlcjtcbiAgbGlmZTogbnVtYmVyO1xuICBtYXhMaWZlOiBudW1iZXI7XG59XG5cbmludGVyZmFjZSBGbG9hdGluZ0NhbGxvdXQge1xuICB0ZXh0OiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgdnk6IG51bWJlcjtcbiAgbGlmZTogbnVtYmVyO1xuICBtYXhMaWZlOiBudW1iZXI7XG59XG5cbmV4cG9ydCBjbGFzcyBIZXBhdGljU2NlbmUgZXh0ZW5kcyBQaGFzZXIuU2NlbmUge1xuICBwdWJsaWMgc2ltITogSGVwYXRpY1NpbXVsYXRpb247XG4gIHByaXZhdGUgYXVkaW8hOiBIZXBhdGljQXVkaW87XG4gIHByaXZhdGUgaHVkITogSHVkQ29udHJvbGxlcjtcblxuICBwcml2YXRlIGJhY2tkcm9wITogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcml2YXRlIGJvYXJkQmdHZnghOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgYXVyYUdmeCE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSB2YXNjdWxhckdmeCE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBvdmVybGF5R2Z4ITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIHBhcnRpY2xlR2Z4ITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuXG4gIHByaXZhdGUgY2VsbFNwcml0ZXM6IEFycmF5PEFycmF5PFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZSB8IG51bGw+PiA9IFtdO1xuICBwcml2YXRlIGNlbGxQb3BTY2FsZXM6IG51bWJlcltdW10gPSBbXTtcbiAgcHJpdmF0ZSBwYXJ0aWNsZXM6IEJ1cnN0UGFydGljbGVbXSA9IFtdO1xuICBwcml2YXRlIGNhbGxvdXRzOiBGbG9hdGluZ0NhbGxvdXRbXSA9IFtdO1xuXG4gIHByaXZhdGUgbWV0cmljczogQm9hcmRNZXRyaWNzID0geyBvcmlnaW5YOiAwLCBvcmlnaW5ZOiAwLCBjZWxsU2l6ZTogNjQsIGJvYXJkUHg6IDQ0OCB9O1xuICBwcml2YXRlIGVsYXBzZWRTZWMgPSAwO1xuICBwcml2YXRlIGhvdmVyQ2VsbDogeyByb3c6IG51bWJlcjsgY29sOiBudW1iZXIgfSB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGdhbWVwYWRDdXJzb3I6IHsgcm93OiBudW1iZXI7IGNvbDogbnVtYmVyIH0gfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBncENvb2xkb3duID0gMDtcbiAgcHJpdmF0ZSBncFByZXZCdXR0b25zOiBib29sZWFuW10gPSBbXTtcbiAgcHJpdmF0ZSBwYXVzZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBvblJlYWR5Q2I/OiAoKSA9PiB2b2lkO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHN1cGVyKHsga2V5OiAnSGVwYXRpY1NjZW5lJyB9KTtcbiAgfVxuXG4gIHB1YmxpYyBiaW5kRXh0ZXJuYWwoYXVkaW86IEhlcGF0aWNBdWRpbywgaHVkOiBIdWRDb250cm9sbGVyLCBvblJlYWR5OiAoKSA9PiB2b2lkKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpbyA9IGF1ZGlvO1xuICAgIHRoaXMuaHVkID0gaHVkO1xuICAgIHRoaXMub25SZWFkeUNiID0gb25SZWFkeTtcbiAgfVxuXG4gIHB1YmxpYyBwcmVsb2FkKCk6IHZvaWQge1xuICAgIHRoaXMubG9hZC5pbWFnZSgnYmdfdGlzc3VlJywgJ2Fzc2V0cy9iYWNrZ3JvdW5kcy90aXNzdWVfYmFja2Ryb3AucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdzcHJfdmVzc2VsX25vZGUnLCAnYXNzZXRzL3Nwcml0ZXMvdmFzY3VsYXJfbm9kZS5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ3Nwcl9oZXBhdG9jeXRlJywgJ2Fzc2V0cy9zcHJpdGVzL2hlcGF0b2N5dGUucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdzcHJfbnV0cmllbnQnLCAnYXNzZXRzL3Nwcml0ZXMvbnV0cmllbnRfcG9kLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnc3ByX3NjYXInLCAnYXNzZXRzL3Nwcml0ZXMvc2Nhcl9maWJyb3Npcy5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ3Nwcl9uZWNyb3NpcycsICdhc3NldHMvc3ByaXRlcy9uZWNyb3Npc190aWxlLnBuZycpO1xuICB9XG5cbiAgcHVibGljIGNyZWF0ZSgpOiB2b2lkIHtcbiAgICB0aGlzLnBhdXNlZCA9IGZhbHNlO1xuICAgIHRoaXMuZWxhcHNlZFNlYyA9IDA7XG4gICAgdGhpcy5wYXJ0aWNsZXMgPSBbXTtcbiAgICB0aGlzLmNhbGxvdXRzID0gW107XG4gICAgdGhpcy5ob3ZlckNlbGwgPSBudWxsO1xuICAgIHRoaXMuZ2FtZXBhZEN1cnNvciA9IG51bGw7XG5cbiAgICB0aGlzLnNpbSA9IG5ldyBIZXBhdGljU2ltdWxhdGlvbihTRUNUT1JTWzBdLCAwKTtcblxuICAgIHRoaXMuYmFja2Ryb3AgPSB0aGlzLmFkZC5pbWFnZSgwLCAwLCAnYmdfdGlzc3VlJykuc2V0T3JpZ2luKDAuNSwgMC41KS5zZXREZXB0aCgwKTtcbiAgICB0aGlzLmJvYXJkQmdHZnggPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDIpO1xuICAgIHRoaXMuYXVyYUdmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoNCk7XG4gICAgdGhpcy52YXNjdWxhckdmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoNik7XG4gICAgLy8gQ2VsbCBzcHJpdGVzIGxpdmUgYXQgZGVwdGggOFxuICAgIHRoaXMub3ZlcmxheUdmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoMTIpO1xuICAgIHRoaXMucGFydGljbGVHZnggPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDE0KTtcblxuICAgIHRoaXMucmVidWlsZENlbGxTcHJpdGVzKCk7XG4gICAgdGhpcy5sYXlvdXRBbGwodGhpcy5zY2FsZS53aWR0aCwgdGhpcy5zY2FsZS5oZWlnaHQpO1xuXG4gICAgdGhpcy5zY2FsZS5vbigncmVzaXplJywgdGhpcy5oYW5kbGVSZXNpemUsIHRoaXMpO1xuICAgIHRoaXMuZXZlbnRzLm9uY2UoJ3NodXRkb3duJywgKCkgPT4ge1xuICAgICAgdGhpcy5zY2FsZS5vZmYoJ3Jlc2l6ZScsIHRoaXMuaGFuZGxlUmVzaXplLCB0aGlzKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYmluZElucHV0KCk7XG4gICAgdGhpcy5odWQuc3luYyh0aGlzLnNpbS5nZXRTbmFwc2hvdCgpKTtcbiAgICB0aGlzLm9uUmVhZHlDYj8uKCk7XG4gIH1cblxuICBwcml2YXRlIGhhbmRsZVJlc2l6ZShnYW1lU2l6ZTogUGhhc2VyLlN0cnVjdHMuU2l6ZSk6IHZvaWQge1xuICAgIHRoaXMubGF5b3V0QWxsKGdhbWVTaXplLndpZHRoLCBnYW1lU2l6ZS5oZWlnaHQpO1xuICB9XG5cbiAgcHJpdmF0ZSBsYXlvdXRBbGwod2lkdGg6IG51bWJlciwgaGVpZ2h0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMuYmFja2Ryb3AgfHwgIXRoaXMuc2ltKSByZXR1cm47XG5cbiAgICAvLyBDb3ZlciBiYWNrZ3JvdW5kIGNsZWFubHlcbiAgICBjb25zdCBiZ1NjYWxlID0gTWF0aC5tYXgod2lkdGggLyB0aGlzLmJhY2tkcm9wLndpZHRoLCBoZWlnaHQgLyB0aGlzLmJhY2tkcm9wLmhlaWdodCk7XG4gICAgdGhpcy5iYWNrZHJvcC5zZXRQb3NpdGlvbih3aWR0aCAvIDIsIGhlaWdodCAvIDIpLnNldFNjYWxlKGJnU2NhbGUpO1xuXG4gICAgLy8gUmVzZXJ2ZSBzYWZlIHRvcCAmIGJvdHRvbSBtYXJnaW5zIGZvciBIVUQgKyBhbGVydCB0b2FzdFxuICAgIGNvbnN0IGlzQ29tcGFjdCA9IGhlaWdodCA8IDUyMCB8fCB3aWR0aCA8IDcwMDtcbiAgICBjb25zdCB0b3BTYWZlID0gaXNDb21wYWN0ID8gNjggOiA5ODtcbiAgICBjb25zdCBib3R0b21TYWZlID0gaXNDb21wYWN0ID8gODIgOiAxMDg7XG4gICAgY29uc3Qgc2lkZVNhZmUgPSBpc0NvbXBhY3QgPyAxNiA6IDI4O1xuXG4gICAgY29uc3QgYXZhaWxXID0gTWF0aC5tYXgoMTgwLCB3aWR0aCAtIHNpZGVTYWZlICogMik7XG4gICAgY29uc3QgYXZhaWxIID0gTWF0aC5tYXgoMTgwLCBoZWlnaHQgLSB0b3BTYWZlIC0gYm90dG9tU2FmZSk7XG4gICAgY29uc3QgbiA9IHRoaXMuc2ltLnNlY3Rvci5ncmlkU2l6ZTtcbiAgICBjb25zdCBjZWxsU2l6ZSA9IE1hdGguZmxvb3IoTWF0aC5taW4oYXZhaWxXLCBhdmFpbEgpIC8gbik7XG4gICAgY29uc3QgYm9hcmRQeCA9IGNlbGxTaXplICogbjtcblxuICAgIHRoaXMubWV0cmljcyA9IHtcbiAgICAgIG9yaWdpblg6IE1hdGguZmxvb3IoKHdpZHRoIC0gYm9hcmRQeCkgLyAyKSxcbiAgICAgIG9yaWdpblk6IE1hdGguZmxvb3IodG9wU2FmZSArIChhdmFpbEggLSBib2FyZFB4KSAvIDIpLFxuICAgICAgY2VsbFNpemUsXG4gICAgICBib2FyZFB4LFxuICAgIH07XG5cbiAgICB0aGlzLnN5bmNTcHJpdGVUcmFuc2Zvcm1zKCk7XG4gIH1cblxuICBwcml2YXRlIHJlYnVpbGRDZWxsU3ByaXRlcygpOiB2b2lkIHtcbiAgICBmb3IgKGNvbnN0IHJvdyBvZiB0aGlzLmNlbGxTcHJpdGVzKSB7XG4gICAgICBmb3IgKGNvbnN0IHNwIG9mIHJvdykge1xuICAgICAgICBzcD8uZGVzdHJveSgpO1xuICAgICAgfVxuICAgIH1cbiAgICB0aGlzLmNlbGxTcHJpdGVzID0gW107XG4gICAgdGhpcy5jZWxsUG9wU2NhbGVzID0gW107XG5cbiAgICBjb25zdCBuID0gdGhpcy5zaW0uc2VjdG9yLmdyaWRTaXplO1xuICAgIGZvciAobGV0IHIgPSAwOyByIDwgbjsgcisrKSB7XG4gICAgICBjb25zdCBzcFJvdzogQXJyYXk8UGhhc2VyLkdhbWVPYmplY3RzLkltYWdlIHwgbnVsbD4gPSBbXTtcbiAgICAgIGNvbnN0IHBvcFJvdzogbnVtYmVyW10gPSBbXTtcbiAgICAgIGZvciAobGV0IGMgPSAwOyBjIDwgbjsgYysrKSB7XG4gICAgICAgIHNwUm93LnB1c2gobnVsbCk7XG4gICAgICAgIHBvcFJvdy5wdXNoKDEpO1xuICAgICAgfVxuICAgICAgdGhpcy5jZWxsU3ByaXRlcy5wdXNoKHNwUm93KTtcbiAgICAgIHRoaXMuY2VsbFBvcFNjYWxlcy5wdXNoKHBvcFJvdyk7XG4gICAgfVxuXG4gICAgdGhpcy5zeW5jU3ByaXRlVGV4dHVyZXMoKTtcbiAgICB0aGlzLnN5bmNTcHJpdGVUcmFuc2Zvcm1zKCk7XG4gIH1cblxuICBwcml2YXRlIHRleHR1cmVGb3JUeXBlKHR5cGU6IFRpbGVUeXBlKTogc3RyaW5nIHwgbnVsbCB7XG4gICAgc3dpdGNoICh0eXBlKSB7XG4gICAgICBjYXNlICd2ZXNzZWxfbm9kZSc6XG4gICAgICAgIHJldHVybiAnc3ByX3Zlc3NlbF9ub2RlJztcbiAgICAgIGNhc2UgJ2hlcGF0b2N5dGUnOlxuICAgICAgICByZXR1cm4gJ3Nwcl9oZXBhdG9jeXRlJztcbiAgICAgIGNhc2UgJ251dHJpZW50JzpcbiAgICAgICAgcmV0dXJuICdzcHJfbnV0cmllbnQnO1xuICAgICAgY2FzZSAnc2Nhcic6XG4gICAgICAgIHJldHVybiAnc3ByX3NjYXInO1xuICAgICAgY2FzZSAnbmVjcm9zaXMnOlxuICAgICAgICByZXR1cm4gJ3Nwcl9uZWNyb3Npcyc7XG4gICAgICBkZWZhdWx0OlxuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHN5bmNTcHJpdGVUZXh0dXJlcygpOiB2b2lkIHtcbiAgICBjb25zdCBuID0gdGhpcy5zaW0uc2VjdG9yLmdyaWRTaXplO1xuICAgIGZvciAobGV0IHIgPSAwOyByIDwgbjsgcisrKSB7XG4gICAgICBmb3IgKGxldCBjID0gMDsgYyA8IG47IGMrKykge1xuICAgICAgICBjb25zdCBjZWxsID0gdGhpcy5zaW0uZ3JpZFtyXVtjXTtcbiAgICAgICAgY29uc3QgdGV4S2V5ID0gdGhpcy50ZXh0dXJlRm9yVHlwZShjZWxsLnR5cGUpO1xuICAgICAgICBjb25zdCBleGlzdGluZyA9IHRoaXMuY2VsbFNwcml0ZXNbcl1bY107XG5cbiAgICAgICAgaWYgKCF0ZXhLZXkpIHtcbiAgICAgICAgICBpZiAoZXhpc3RpbmcpIHtcbiAgICAgICAgICAgIGV4aXN0aW5nLmRlc3Ryb3koKTtcbiAgICAgICAgICAgIHRoaXMuY2VsbFNwcml0ZXNbcl1bY10gPSBudWxsO1xuICAgICAgICAgIH1cbiAgICAgICAgICBjb250aW51ZTtcbiAgICAgICAgfVxuXG4gICAgICAgIGlmICghZXhpc3RpbmcpIHtcbiAgICAgICAgICBjb25zdCBzcCA9IHRoaXMuYWRkLmltYWdlKDAsIDAsIHRleEtleSkuc2V0T3JpZ2luKDAuNSwgMC41KS5zZXREZXB0aCg4KTtcbiAgICAgICAgICB0aGlzLmNlbGxTcHJpdGVzW3JdW2NdID0gc3A7XG4gICAgICAgIH0gZWxzZSBpZiAoZXhpc3RpbmcudGV4dHVyZS5rZXkgIT09IHRleEtleSkge1xuICAgICAgICAgIGV4aXN0aW5nLnNldFRleHR1cmUodGV4S2V5KTtcbiAgICAgICAgICBleGlzdGluZy5jbGVhclRpbnQoKS5zZXRUaW50TW9kZShQaGFzZXIuVGludE1vZGVzLk1VTFRJUExZKTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgY2VsbENlbnRlcihyb3c6IG51bWJlciwgY29sOiBudW1iZXIpOiB7IHg6IG51bWJlcjsgeTogbnVtYmVyIH0ge1xuICAgIHJldHVybiB7XG4gICAgICB4OiB0aGlzLm1ldHJpY3Mub3JpZ2luWCArIChjb2wgKyAwLjUpICogdGhpcy5tZXRyaWNzLmNlbGxTaXplLFxuICAgICAgeTogdGhpcy5tZXRyaWNzLm9yaWdpblkgKyAocm93ICsgMC41KSAqIHRoaXMubWV0cmljcy5jZWxsU2l6ZSxcbiAgICB9O1xuICB9XG5cbiAgcHJpdmF0ZSBzY3JlZW5Ub0NlbGwoeDogbnVtYmVyLCB5OiBudW1iZXIpOiB7IHJvdzogbnVtYmVyOyBjb2w6IG51bWJlciB9IHwgbnVsbCB7XG4gICAgY29uc3QgY29sID0gTWF0aC5mbG9vcigoeCAtIHRoaXMubWV0cmljcy5vcmlnaW5YKSAvIHRoaXMubWV0cmljcy5jZWxsU2l6ZSk7XG4gICAgY29uc3Qgcm93ID0gTWF0aC5mbG9vcigoeSAtIHRoaXMubWV0cmljcy5vcmlnaW5ZKSAvIHRoaXMubWV0cmljcy5jZWxsU2l6ZSk7XG4gICAgaWYgKCF0aGlzLnNpbS5pbkJvdW5kcyhyb3csIGNvbCkpIHJldHVybiBudWxsO1xuICAgIHJldHVybiB7IHJvdywgY29sIH07XG4gIH1cblxuICBwcml2YXRlIHN5bmNTcHJpdGVUcmFuc2Zvcm1zKCk6IHZvaWQge1xuICAgIGNvbnN0IG4gPSB0aGlzLnNpbS5zZWN0b3IuZ3JpZFNpemU7XG4gICAgY29uc3QgYmFzZVRhcmdldCA9IHRoaXMubWV0cmljcy5jZWxsU2l6ZSAqIDAuODQ7XG5cbiAgICBmb3IgKGxldCByID0gMDsgciA8IG47IHIrKykge1xuICAgICAgZm9yIChsZXQgYyA9IDA7IGMgPCBuOyBjKyspIHtcbiAgICAgICAgY29uc3Qgc3AgPSB0aGlzLmNlbGxTcHJpdGVzW3JdPy5bY107XG4gICAgICAgIGlmICghc3ApIGNvbnRpbnVlO1xuICAgICAgICBjb25zdCBjZWxsID0gdGhpcy5zaW0uZ3JpZFtyXVtjXTtcbiAgICAgICAgY29uc3QgcG9zID0gdGhpcy5jZWxsQ2VudGVyKHIsIGMpO1xuICAgICAgICBjb25zdCBicmVhdGhlID1cbiAgICAgICAgICBjZWxsLnR5cGUgPT09ICduZWNyb3NpcydcbiAgICAgICAgICAgID8gMVxuICAgICAgICAgICAgOiAxICsgTWF0aC5zaW4odGhpcy5lbGFwc2VkU2VjICogMi44ICsgY2VsbC5waGFzZSkgKiAoY2VsbC50eXBlID09PSAndmVzc2VsX25vZGUnID8gMC4wNDUgOiAwLjAyNSk7XG4gICAgICAgIGNvbnN0IHBvcCA9IHRoaXMuY2VsbFBvcFNjYWxlc1tyXVtjXTtcbiAgICAgICAgY29uc3Qgc2NhbGUgPSAoYmFzZVRhcmdldCAvIDI1NikgKiBicmVhdGhlICogcG9wO1xuXG4gICAgICAgIHNwLnNldFBvc2l0aW9uKHBvcy54LCBwb3MueSkuc2V0U2NhbGUoc2NhbGUpO1xuXG4gICAgICAgIC8vIFVudmFzY3VsYXJpemVkIGhlcGF0b2N5dGVzIGFwcGVhciBzbGlnaHRseSBjb29sZXIvZGltbWVyIHVudGlsIHN1cHBsaWVkIHdpdGggYmxvb2RcbiAgICAgICAgaWYgKGNlbGwudHlwZSA9PT0gJ2hlcGF0b2N5dGUnICYmICFjZWxsLnZhc2N1bGFyaXplZCkge1xuICAgICAgICAgIHNwLnNldEFscGhhKDAuNzQpO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIHNwLnNldEFscGhhKDEpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBiaW5kSW5wdXQoKTogdm9pZCB7XG4gICAgdGhpcy5pbnB1dC5vbigncG9pbnRlcm1vdmUnLCAocHRyOiBQaGFzZXIuSW5wdXQuUG9pbnRlcikgPT4ge1xuICAgICAgaWYgKCFwdHIud2FzVG91Y2gpIHtcbiAgICAgICAgdGhpcy5ob3ZlckNlbGwgPSB0aGlzLnNjcmVlblRvQ2VsbChwdHIueCwgcHRyLnkpO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgdGhpcy5pbnB1dC5vbigncG9pbnRlcmRvd24nLCAocHRyOiBQaGFzZXIuSW5wdXQuUG9pbnRlcikgPT4ge1xuICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgaWYgKHRoaXMuc2ltLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG4gICAgICBjb25zdCBoaXQgPSB0aGlzLnNjcmVlblRvQ2VsbChwdHIueCwgcHRyLnkpO1xuICAgICAgaWYgKGhpdCkge1xuICAgICAgICB0aGlzLmhvdmVyQ2VsbCA9IGhpdDtcbiAgICAgICAgdGhpcy50cnlQbGFjZShoaXQucm93LCBoaXQuY29sKTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIHRoaXMuaW5wdXQua2V5Ym9hcmQ/Lm9uKCdrZXlkb3duJywgKGV2OiBLZXlib2FyZEV2ZW50KSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICBpZiAoZXYua2V5ID09PSAnMScpIHRoaXMuc2VsZWN0VG9vbCgndmVzc2VsJyk7XG4gICAgICBlbHNlIGlmIChldi5rZXkgPT09ICcyJykgdGhpcy5zZWxlY3RUb29sKCdudXRyaWVudCcpO1xuICAgICAgZWxzZSBpZiAoZXYua2V5ID09PSAnMycpIHRoaXMuc2VsZWN0VG9vbCgnaGVwYXRvY3l0ZScpO1xuICAgICAgZWxzZSBpZiAoZXYuY29kZSA9PT0gJ1NwYWNlJyAmJiB0aGlzLnNpbS5zY3JlZW4gPT09ICdwbGF5aW5nJykge1xuICAgICAgICBldi5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICB0aGlzLnRyaWdnZXJTdGVwQ3ljbGUoKTtcbiAgICAgIH0gZWxzZSBpZiAoZXYua2V5ID09PSAncicgfHwgZXYua2V5ID09PSAnUicpIHtcbiAgICAgICAgaWYgKHRoaXMuc2ltLnNjcmVlbiAhPT0gJ3RpdGxlJykgdGhpcy5zdGFydFNlY3Rvcih0aGlzLnNpbS5zZWN0b3JJbmRleCk7XG4gICAgICB9IGVsc2UgaWYgKGV2LmtleSA9PT0gJ20nIHx8IGV2LmtleSA9PT0gJ00nKSB7XG4gICAgICAgIGNvbnN0IG11dGVkID0gdGhpcy5hdWRpby50b2dnbGVNdXRlKCk7XG4gICAgICAgIHRoaXMuaHVkLnNldE11dGVMYWJlbChtdXRlZCk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgc3RhcnRTZWN0b3Ioc2VjdG9ySW5kZXg6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGlkeCA9ICgoc2VjdG9ySW5kZXggJSBTRUNUT1JTLmxlbmd0aCkgKyBTRUNUT1JTLmxlbmd0aCkgJSBTRUNUT1JTLmxlbmd0aDtcbiAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgdGhpcy5zaW0ucmVzZXQoU0VDVE9SU1tpZHhdLCBpZHgsICdwbGF5aW5nJyk7XG4gICAgdGhpcy5wYXJ0aWNsZXMgPSBbXTtcbiAgICB0aGlzLmNsZWFyQ2FsbG91dHMoKTtcbiAgICB0aGlzLnJlYnVpbGRDZWxsU3ByaXRlcygpO1xuICAgIHRoaXMubGF5b3V0QWxsKHRoaXMuc2NhbGUud2lkdGgsIHRoaXMuc2NhbGUuaGVpZ2h0KTtcbiAgICB0aGlzLmh1ZC5zeW5jKHRoaXMuc2ltLmdldFNuYXBzaG90KCkpO1xuICAgIHRoaXMuaHVkLnNob3dBbGVydChgJHtTRUNUT1JTW2lkeF0ubGFiZWx9OiAke1NFQ1RPUlNbaWR4XS5zdWJ0aXRsZX1gLCAnZ29vZCcsIDI4MDApO1xuICB9XG5cbiAgcHVibGljIHNlbGVjdFRvb2wodG9vbDogVG9vbFR5cGUpOiB2b2lkIHtcbiAgICB0aGlzLnNpbS5zZWxlY3RlZFRvb2wgPSB0b29sO1xuICAgIHRoaXMuaHVkLnN5bmModGhpcy5zaW0uZ2V0U25hcHNob3QoKSk7XG4gIH1cblxuICBwdWJsaWMgdHJ5UGxhY2Uocm93OiBudW1iZXIsIGNvbDogbnVtYmVyKTogYm9vbGVhbiB7XG4gICAgY29uc3QgZXZlbnRzID0gdGhpcy5zaW0ucGxhY2VUaWxlKHJvdywgY29sLCB0aGlzLnNpbS5zZWxlY3RlZFRvb2wpO1xuICAgIGlmIChldmVudHMubGVuZ3RoID09PSAwKSB7XG4gICAgICAvLyBTdWJ0bGUgZmVlZGJhY2sgaWYgY2Fubm90IGFmZm9yZCBvciBpbnZhbGlkXG4gICAgICBpZiAodGhpcy5zaW0uaW5Cb3VuZHMocm93LCBjb2wpICYmIHRoaXMuc2ltLmdyaWRbcm93XVtjb2xdLnR5cGUgPT09ICdlbXB0eScpIHtcbiAgICAgICAgY29uc3QgcG9zID0gdGhpcy5jZWxsQ2VudGVyKHJvdywgY29sKTtcbiAgICAgICAgaWYgKHRoaXMuc2ltLnNlbGVjdGVkVG9vbCA9PT0gJ3Zlc3NlbCcpIHtcbiAgICAgICAgICB0aGlzLnNwYXduQ2FsbG91dChwb3MueCwgcG9zLnkgLSAxMCwgJ0NPTk5FQ1QgVE8gVkVTU0VMJywgJyNmZjhiOTQnKTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICB0aGlzLnNwYXduQ2FsbG91dChwb3MueCwgcG9zLnkgLSAxMCwgJ05FRUQgVE9LRU5TJywgJyNmZmQxODAnKTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgICAgcmV0dXJuIGZhbHNlO1xuICAgIH1cblxuICAgIHRoaXMucHJvY2Vzc1NpbUV2ZW50cyhldmVudHMpO1xuICAgIHJldHVybiB0cnVlO1xuICB9XG5cbiAgcHVibGljIHRyaWdnZXJTdGVwQ3ljbGUoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2ltLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG4gICAgY29uc3QgZXZlbnRzID0gdGhpcy5zaW0uc3RlcEN5Y2xlKCk7XG4gICAgdGhpcy5wcm9jZXNzU2ltRXZlbnRzKGV2ZW50cyk7XG4gIH1cblxuICBwdWJsaWMgc2V0UGF1c2VkKHA6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLnBhdXNlZCA9IHA7XG4gIH1cblxuICBwdWJsaWMgYWR2YW5jZURldGVybWluaXN0aWMoc2Vjb25kczogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3Qgc3RlcCA9IDEgLyA2MDtcbiAgICBsZXQgcmVtYWluaW5nID0gTWF0aC5tYXgoMCwgc2Vjb25kcyk7XG4gICAgd2hpbGUgKHJlbWFpbmluZyA+IDFlLTYpIHtcbiAgICAgIGNvbnN0IGR0ID0gTWF0aC5taW4oc3RlcCwgcmVtYWluaW5nKTtcbiAgICAgIHRoaXMuc3RlcFNpbXVsYXRpb24oZHQpO1xuICAgICAgcmVtYWluaW5nIC09IGR0O1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgcHJvY2Vzc1NpbUV2ZW50cyhldmVudHM6IFNpbUV2ZW50W10pOiB2b2lkIHtcbiAgICB0aGlzLnN5bmNTcHJpdGVUZXh0dXJlcygpO1xuXG4gICAgbGV0IGhhZFdhcm5pbmcgPSBmYWxzZTtcbiAgICBsZXQgaGFkTmVjcm9zaXMgPSBmYWxzZTtcblxuICAgIGZvciAoY29uc3QgZXYgb2YgZXZlbnRzKSB7XG4gICAgICBzd2l0Y2ggKGV2LnR5cGUpIHtcbiAgICAgICAgY2FzZSAncGxhY2VkJzoge1xuICAgICAgICAgIHRoaXMuYXVkaW8ucGxheVBsYWNlKGV2LnRvb2wpO1xuICAgICAgICAgIHRoaXMuY2VsbFBvcFNjYWxlc1tldi5yb3ddW2V2LmNvbF0gPSAwLjM1O1xuICAgICAgICAgIGNvbnN0IHAgPSB0aGlzLmNlbGxDZW50ZXIoZXYucm93LCBldi5jb2wpO1xuICAgICAgICAgIGNvbnN0IGNvbCA9XG4gICAgICAgICAgICBldi50b29sID09PSAndmVzc2VsJyA/IDB4ZjI0YzU4IDogZXYudG9vbCA9PT0gJ251dHJpZW50JyA/IDB4ZjViODNkIDogMHhlYjZiOTc7XG4gICAgICAgICAgdGhpcy5zcGF3bkJ1cnN0KHAueCwgcC55LCBjb2wsIDEyKTtcbiAgICAgICAgICBuYXZpZ2F0b3IudmlicmF0ZT8uKDEyKTtcbiAgICAgICAgICBicmVhaztcbiAgICAgICAgfVxuICAgICAgICBjYXNlICdjeWNsZV90aWNrJzoge1xuICAgICAgICAgIHRoaXMuYXVkaW8ucGxheUN5Y2xlKCk7XG4gICAgICAgICAgYnJlYWs7XG4gICAgICAgIH1cbiAgICAgICAgY2FzZSAnZGl2aWRlZCc6IHtcbiAgICAgICAgICB0aGlzLmNlbGxQb3BTY2FsZXNbZXYudG9Sb3ddW2V2LnRvQ29sXSA9IDAuMjU7XG4gICAgICAgICAgY29uc3QgcCA9IHRoaXMuY2VsbENlbnRlcihldi50b1JvdywgZXYudG9Db2wpO1xuICAgICAgICAgIHRoaXMuc3Bhd25CdXJzdChwLngsIHAueSwgMHhmZjllYjgsIDkpO1xuICAgICAgICAgIGJyZWFrO1xuICAgICAgICB9XG4gICAgICAgIGNhc2UgJ3NjYXJfc3ByZWFkJzoge1xuICAgICAgICAgIHRoaXMuY2VsbFBvcFNjYWxlc1tldi5yb3ddW2V2LmNvbF0gPSAwLjQ7XG4gICAgICAgICAgY29uc3QgcCA9IHRoaXMuY2VsbENlbnRlcihldi5yb3csIGV2LmNvbCk7XG4gICAgICAgICAgdGhpcy5zcGF3bkJ1cnN0KHAueCwgcC55LCAweDdiNWM4YSwgMTApO1xuICAgICAgICAgIGJyZWFrO1xuICAgICAgICB9XG4gICAgICAgIGNhc2UgJ25lY3Jvc2lzJzoge1xuICAgICAgICAgIGhhZE5lY3Jvc2lzID0gdHJ1ZTtcbiAgICAgICAgICB0aGlzLmNlbGxQb3BTY2FsZXNbZXYucm93XVtldi5jb2xdID0gMC40NTtcbiAgICAgICAgICBjb25zdCBwID0gdGhpcy5jZWxsQ2VudGVyKGV2LnJvdywgZXYuY29sKTtcbiAgICAgICAgICB0aGlzLnNwYXduQnVyc3QocC54LCBwLnksIDB4ZmYxZTQyLCAxOCk7XG4gICAgICAgICAgdGhpcy5zcGF3bkNhbGxvdXQocC54LCBwLnkgLSA4LCAnTkVDUk9TSVMhJywgJyNmZjMzNTUnKTtcbiAgICAgICAgICB0aGlzLmNhbWVyYXMubWFpbi5zaGFrZSgxODAsIDAuMDA2KTtcbiAgICAgICAgICBuYXZpZ2F0b3IudmlicmF0ZT8uKDI1KTtcbiAgICAgICAgICBicmVhaztcbiAgICAgICAgfVxuICAgICAgICBjYXNlICdzY2FyX2NsZWFyZWQnOiB7XG4gICAgICAgICAgdGhpcy5hdWRpby5wbGF5U2NhckNsZWFyKCk7XG4gICAgICAgICAgbGV0IGN4ID0gMDtcbiAgICAgICAgICBsZXQgY3kgPSAwO1xuICAgICAgICAgIGZvciAoY29uc3Qgc2Mgb2YgZXYuY2VsbHMpIHtcbiAgICAgICAgICAgIHRoaXMuY2VsbFBvcFNjYWxlc1tzYy5yb3ddW3NjLmNvbF0gPSAwLjI7XG4gICAgICAgICAgICBjb25zdCBwID0gdGhpcy5jZWxsQ2VudGVyKHNjLnJvdywgc2MuY29sKTtcbiAgICAgICAgICAgIGN4ICs9IHAueDtcbiAgICAgICAgICAgIGN5ICs9IHAueTtcbiAgICAgICAgICAgIHRoaXMuc3Bhd25CdXJzdChwLngsIHAueSwgMHg0ZWUwYTgsIDE2KTtcbiAgICAgICAgICB9XG4gICAgICAgICAgZm9yIChjb25zdCBkYyBvZiBldi5kaXZpZGVkQ2VsbHMpIHtcbiAgICAgICAgICAgIHRoaXMuY2VsbFBvcFNjYWxlc1tkYy5yb3ddW2RjLmNvbF0gPSAwLjI7XG4gICAgICAgICAgICBjb25zdCBwID0gdGhpcy5jZWxsQ2VudGVyKGRjLnJvdywgZGMuY29sKTtcbiAgICAgICAgICAgIHRoaXMuc3Bhd25CdXJzdChwLngsIHAueSwgMHhmZmE4YzUsIDEwKTtcbiAgICAgICAgICB9XG4gICAgICAgICAgY3ggLz0gTWF0aC5tYXgoMSwgZXYuY2VsbHMubGVuZ3RoKTtcbiAgICAgICAgICBjeSAvPSBNYXRoLm1heCgxLCBldi5jZWxscy5sZW5ndGgpO1xuICAgICAgICAgIHRoaXMuc3Bhd25DYWxsb3V0KGN4LCBjeSAtIDEyLCBgU0NBUiBDTEVBUkVEISArJHtldi5ib251c1Rva2Vuc30gVE9LRU5TYCwgJyM2ZWY3YzInKTtcbiAgICAgICAgICB0aGlzLmh1ZC5zaG93QWxlcnQoXG4gICAgICAgICAgICBgU0NBUiBaT05FIENMRUFSRUQhIFJhcGlkIGNlbGwgZGl2aXNpb24gdHJpZ2dlcmVkICgrJHtldi5ib251c1Rva2Vuc30gQmxvb2QgVG9rZW5zKWAsXG4gICAgICAgICAgICAnZ29vZCcsXG4gICAgICAgICAgICAyNjAwXG4gICAgICAgICAgKTtcbiAgICAgICAgICBuYXZpZ2F0b3IudmlicmF0ZT8uKDIwKTtcbiAgICAgICAgICBicmVhaztcbiAgICAgICAgfVxuICAgICAgICBjYXNlICd3YXJuZWQnOiB7XG4gICAgICAgICAgaGFkV2FybmluZyA9IHRydWU7XG4gICAgICAgICAgYnJlYWs7XG4gICAgICAgIH1cbiAgICAgICAgY2FzZSAnd2luJzoge1xuICAgICAgICAgIHRoaXMuYXVkaW8ucGxheVdpbigpO1xuICAgICAgICAgIHRoaXMuc3Bhd25CdXJzdCh0aGlzLnNjYWxlLndpZHRoIC8gMiwgdGhpcy5zY2FsZS5oZWlnaHQgLyAyLCAweDRlZTBhOCwgMzYpO1xuICAgICAgICAgIGJyZWFrO1xuICAgICAgICB9XG4gICAgICAgIGNhc2UgJ2xvc2UnOiB7XG4gICAgICAgICAgdGhpcy5hdWRpby5wbGF5TG9zZSgpO1xuICAgICAgICAgIHRoaXMuY2FtZXJhcy5tYWluLnNoYWtlKDI2MCwgMC4wMDgpO1xuICAgICAgICAgIGJyZWFrO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuXG4gICAgaWYgKGhhZE5lY3Jvc2lzKSB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlOZWNyb3NpcygpO1xuICAgICAgdGhpcy5odWQuc2hvd0FsZXJ0KCdUSVNTVUUgTkVDUk9TSVMhIENyaXRpY2FsIHdvcmtpbmcgY2VsbCBsb3N0IHRvIGZpYnJvc2lzIScsICd3YXJuJywgMjQwMCk7XG4gICAgfSBlbHNlIGlmIChoYWRXYXJuaW5nICYmIHRoaXMuc2ltLnNjcmVlbiA9PT0gJ3BsYXlpbmcnKSB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlXYXJuaW5nKCk7XG4gICAgICB0aGlzLmh1ZC5zaG93QWxlcnQoJ0NSSU1TT04gV0FSTklORzogRmxhc2hpbmcgY2VsbHMgd2lsbCBzY2FyIG5leHQgY3ljbGUhJywgJ3dhcm4nLCAyMjAwKTtcbiAgICB9XG5cbiAgICB0aGlzLmh1ZC5zeW5jKHRoaXMuc2ltLmdldFNuYXBzaG90KCksIHRoaXMuc2ltLmxvc2VSZWFzb24pO1xuICB9XG5cbiAgcHJpdmF0ZSBzcGF3bkJ1cnN0KHg6IG51bWJlciwgeTogbnVtYmVyLCBjb2xvcjogbnVtYmVyLCBjb3VudDogbnVtYmVyKTogdm9pZCB7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBjb3VudDsgaSsrKSB7XG4gICAgICBjb25zdCBhbmcgPSAoTWF0aC5QSSAqIDIgKiBpKSAvIGNvdW50ICsgTWF0aC5yYW5kb20oKSAqIDAuNDtcbiAgICAgIGNvbnN0IHNwZCA9IDQ1ICsgTWF0aC5yYW5kb20oKSAqIDExMDtcbiAgICAgIHRoaXMucGFydGljbGVzLnB1c2goe1xuICAgICAgICB4LFxuICAgICAgICB5LFxuICAgICAgICB2eDogTWF0aC5jb3MoYW5nKSAqIHNwZCxcbiAgICAgICAgdnk6IE1hdGguc2luKGFuZykgKiBzcGQsXG4gICAgICAgIHJhZGl1czogMi41ICsgTWF0aC5yYW5kb20oKSAqIDMuNSxcbiAgICAgICAgY29sb3IsXG4gICAgICAgIGxpZmU6IDAsXG4gICAgICAgIG1heExpZmU6IDAuNDIgKyBNYXRoLnJhbmRvbSgpICogMC4yNSxcbiAgICAgIH0pO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgc3Bhd25DYWxsb3V0KHg6IG51bWJlciwgeTogbnVtYmVyLCBsYWJlbDogc3RyaW5nLCBjb2xvcjogc3RyaW5nKTogdm9pZCB7XG4gICAgY29uc3QgdGV4dCA9IHRoaXMuYWRkXG4gICAgICAudGV4dCh4LCB5LCBsYWJlbCwge1xuICAgICAgICBmb250RmFtaWx5OiAnQ2hha3JhIFBldGNoLCBzYW5zLXNlcmlmJyxcbiAgICAgICAgZm9udFNpemU6ICcxNXB4JyxcbiAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICAgIGNvbG9yLFxuICAgICAgICBzdHJva2U6ICcjMTQwYjE4JyxcbiAgICAgICAgc3Ryb2tlVGhpY2tuZXNzOiA0LFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41LCAwLjUpXG4gICAgICAuc2V0RGVwdGgoMjApO1xuXG4gICAgdGhpcy5jYWxsb3V0cy5wdXNoKHtcbiAgICAgIHRleHQsXG4gICAgICB2eTogLTM4LFxuICAgICAgbGlmZTogMCxcbiAgICAgIG1heExpZmU6IDEuMjUsXG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIGNsZWFyQ2FsbG91dHMoKTogdm9pZCB7XG4gICAgZm9yIChjb25zdCBjIG9mIHRoaXMuY2FsbG91dHMpIGMudGV4dC5kZXN0cm95KCk7XG4gICAgdGhpcy5jYWxsb3V0cyA9IFtdO1xuICB9XG5cbiAgcHJpdmF0ZSBwb2xsR2FtZXBhZChkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2ltLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8ICFuYXZpZ2F0b3IuZ2V0R2FtZXBhZHMpIHJldHVybjtcbiAgICBjb25zdCBwYWRzID0gbmF2aWdhdG9yLmdldEdhbWVwYWRzKCk7XG4gICAgY29uc3QgZ3AgPSBwYWRzWzBdO1xuICAgIGlmICghZ3ApIHJldHVybjtcblxuICAgIHRoaXMuZ3BDb29sZG93biA9IE1hdGgubWF4KDAsIHRoaXMuZ3BDb29sZG93biAtIGR0KTtcbiAgICBjb25zdCBuID0gdGhpcy5zaW0uc2VjdG9yLmdyaWRTaXplO1xuICAgIGlmICghdGhpcy5nYW1lcGFkQ3Vyc29yKSB7XG4gICAgICB0aGlzLmdhbWVwYWRDdXJzb3IgPSB7IHJvdzogTWF0aC5mbG9vcihuIC8gMiksIGNvbDogTWF0aC5mbG9vcihuIC8gMikgfTtcbiAgICB9XG5cbiAgICBjb25zdCBheFggPSBncC5heGVzWzBdID8/IDA7XG4gICAgY29uc3QgYXhZID0gZ3AuYXhlc1sxXSA/PyAwO1xuICAgIGNvbnN0IHVwID0gZ3AuYnV0dG9uc1sxMl0/LnByZXNzZWQgfHwgYXhZIDwgLTAuNTtcbiAgICBjb25zdCBkb3duID0gZ3AuYnV0dG9uc1sxM10/LnByZXNzZWQgfHwgYXhZID4gMC41O1xuICAgIGNvbnN0IGxlZnQgPSBncC5idXR0b25zWzE0XT8ucHJlc3NlZCB8fCBheFggPCAtMC41O1xuICAgIGNvbnN0IHJpZ2h0ID0gZ3AuYnV0dG9uc1sxNV0/LnByZXNzZWQgfHwgYXhYID4gMC41O1xuXG4gICAgaWYgKHRoaXMuZ3BDb29sZG93biA8PSAwICYmICh1cCB8fCBkb3duIHx8IGxlZnQgfHwgcmlnaHQpKSB7XG4gICAgICBpZiAodXApIHRoaXMuZ2FtZXBhZEN1cnNvci5yb3cgPSAodGhpcy5nYW1lcGFkQ3Vyc29yLnJvdyAtIDEgKyBuKSAlIG47XG4gICAgICBpZiAoZG93bikgdGhpcy5nYW1lcGFkQ3Vyc29yLnJvdyA9ICh0aGlzLmdhbWVwYWRDdXJzb3Iucm93ICsgMSkgJSBuO1xuICAgICAgaWYgKGxlZnQpIHRoaXMuZ2FtZXBhZEN1cnNvci5jb2wgPSAodGhpcy5nYW1lcGFkQ3Vyc29yLmNvbCAtIDEgKyBuKSAlIG47XG4gICAgICBpZiAocmlnaHQpIHRoaXMuZ2FtZXBhZEN1cnNvci5jb2wgPSAodGhpcy5nYW1lcGFkQ3Vyc29yLmNvbCArIDEpICUgbjtcbiAgICAgIHRoaXMuaG92ZXJDZWxsID0geyAuLi50aGlzLmdhbWVwYWRDdXJzb3IgfTtcbiAgICAgIHRoaXMuZ3BDb29sZG93biA9IDAuMTY7XG4gICAgfVxuXG4gICAgY29uc3QganVzdFByZXNzZWQgPSAoaWR4OiBudW1iZXIpID0+IEJvb2xlYW4oZ3AuYnV0dG9uc1tpZHhdPy5wcmVzc2VkICYmICF0aGlzLmdwUHJldkJ1dHRvbnNbaWR4XSk7XG4gICAgaWYgKGp1c3RQcmVzc2VkKDApICYmIHRoaXMuZ2FtZXBhZEN1cnNvcikge1xuICAgICAgdGhpcy50cnlQbGFjZSh0aGlzLmdhbWVwYWRDdXJzb3Iucm93LCB0aGlzLmdhbWVwYWRDdXJzb3IuY29sKTtcbiAgICB9XG4gICAgY29uc3QgdG9vbHM6IFRvb2xUeXBlW10gPSBbJ3Zlc3NlbCcsICdudXRyaWVudCcsICdoZXBhdG9jeXRlJ107XG4gICAgaWYgKGp1c3RQcmVzc2VkKDQpKSB7XG4gICAgICBjb25zdCBjdXIgPSB0b29scy5pbmRleE9mKHRoaXMuc2ltLnNlbGVjdGVkVG9vbCk7XG4gICAgICB0aGlzLnNlbGVjdFRvb2wodG9vbHNbKGN1ciArIDIpICUgM10pO1xuICAgIH1cbiAgICBpZiAoanVzdFByZXNzZWQoNSkpIHtcbiAgICAgIGNvbnN0IGN1ciA9IHRvb2xzLmluZGV4T2YodGhpcy5zaW0uc2VsZWN0ZWRUb29sKTtcbiAgICAgIHRoaXMuc2VsZWN0VG9vbCh0b29sc1soY3VyICsgMSkgJSAzXSk7XG4gICAgfVxuICAgIGlmIChqdXN0UHJlc3NlZCgyKSkge1xuICAgICAgdGhpcy50cmlnZ2VyU3RlcEN5Y2xlKCk7XG4gICAgfVxuXG4gICAgdGhpcy5ncFByZXZCdXR0b25zID0gZ3AuYnV0dG9ucy5tYXAoKGIpID0+IGIucHJlc3NlZCk7XG4gIH1cblxuICBwcml2YXRlIHN0ZXBTaW11bGF0aW9uKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLmVsYXBzZWRTZWMgKz0gZHQ7XG5cbiAgICBpZiAoIXRoaXMucGF1c2VkICYmIHRoaXMuc2ltLnNjcmVlbiA9PT0gJ3BsYXlpbmcnKSB7XG4gICAgICBjb25zdCBldmVudHMgPSB0aGlzLnNpbS51cGRhdGUoZHQpO1xuICAgICAgaWYgKGV2ZW50cy5sZW5ndGggPiAwKSB7XG4gICAgICAgIHRoaXMucHJvY2Vzc1NpbUV2ZW50cyhldmVudHMpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy5odWQuc3luYyh0aGlzLnNpbS5nZXRTbmFwc2hvdCgpKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBBbmltYXRlIHBvcC1pbiBzY2FsZXNcbiAgICBjb25zdCBuID0gdGhpcy5zaW0uc2VjdG9yLmdyaWRTaXplO1xuICAgIGZvciAobGV0IHIgPSAwOyByIDwgbjsgcisrKSB7XG4gICAgICBmb3IgKGxldCBjID0gMDsgYyA8IG47IGMrKykge1xuICAgICAgICBpZiAodGhpcy5jZWxsUG9wU2NhbGVzW3JdW2NdIDwgMSkge1xuICAgICAgICAgIHRoaXMuY2VsbFBvcFNjYWxlc1tyXVtjXSA9IE1hdGgubWluKDEsIHRoaXMuY2VsbFBvcFNjYWxlc1tyXVtjXSArIGR0ICogNC41KTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cblxuICAgIC8vIFVwZGF0ZSBwYXJ0aWNsZXNcbiAgICBmb3IgKGxldCBpID0gdGhpcy5wYXJ0aWNsZXMubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IHAgPSB0aGlzLnBhcnRpY2xlc1tpXTtcbiAgICAgIHAubGlmZSArPSBkdDtcbiAgICAgIHAueCArPSBwLnZ4ICogZHQ7XG4gICAgICBwLnkgKz0gcC52eSAqIGR0O1xuICAgICAgcC52eCAqPSAwLjk0O1xuICAgICAgcC52eSAqPSAwLjk0O1xuICAgICAgaWYgKHAubGlmZSA+PSBwLm1heExpZmUpIHtcbiAgICAgICAgdGhpcy5wYXJ0aWNsZXMuc3BsaWNlKGksIDEpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIFVwZGF0ZSBmbG9hdGluZyBjYWxsb3V0c1xuICAgIGZvciAobGV0IGkgPSB0aGlzLmNhbGxvdXRzLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCBjID0gdGhpcy5jYWxsb3V0c1tpXTtcbiAgICAgIGMubGlmZSArPSBkdDtcbiAgICAgIGMudGV4dC55ICs9IGMudnkgKiBkdDtcbiAgICAgIGMudGV4dC5zZXRBbHBoYShNYXRoLm1heCgwLCAxIC0gYy5saWZlIC8gYy5tYXhMaWZlKSk7XG4gICAgICBpZiAoYy5saWZlID49IGMubWF4TGlmZSkge1xuICAgICAgICBjLnRleHQuZGVzdHJveSgpO1xuICAgICAgICB0aGlzLmNhbGxvdXRzLnNwbGljZShpLCAxKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwdWJsaWMgdXBkYXRlKF90aW1lOiBudW1iZXIsIGRlbHRhOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBkdCA9IE1hdGgubWluKDAuMDUsIGRlbHRhIC8gMTAwMCk7XG4gICAgdGhpcy5wb2xsR2FtZXBhZChkdCk7XG4gICAgdGhpcy5zdGVwU2ltdWxhdGlvbihkdCk7XG4gICAgdGhpcy5zeW5jU3ByaXRlVHJhbnNmb3JtcygpO1xuICAgIHRoaXMuZHJhd0JvYXJkR3JhcGhpY3MoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd0JvYXJkR3JhcGhpY3MoKTogdm9pZCB7XG4gICAgY29uc3QgeyBvcmlnaW5YLCBvcmlnaW5ZLCBjZWxsU2l6ZSwgYm9hcmRQeCB9ID0gdGhpcy5tZXRyaWNzO1xuICAgIGNvbnN0IG4gPSB0aGlzLnNpbS5zZWN0b3IuZ3JpZFNpemU7XG4gICAgY29uc3QgcGFkID0gTWF0aC5tYXgoMiwgTWF0aC5mbG9vcihjZWxsU2l6ZSAqIDAuMDU1KSk7XG5cbiAgICB0aGlzLmJvYXJkQmdHZnguY2xlYXIoKTtcbiAgICB0aGlzLmF1cmFHZnguY2xlYXIoKTtcbiAgICB0aGlzLnZhc2N1bGFyR2Z4LmNsZWFyKCk7XG4gICAgdGhpcy5vdmVybGF5R2Z4LmNsZWFyKCk7XG4gICAgdGhpcy5wYXJ0aWNsZUdmeC5jbGVhcigpO1xuXG4gICAgLy8gMS4gTGF5ZXJlZCB0aXNzdWUgYm9hcmQgZnJhbWVcbiAgICB0aGlzLmJvYXJkQmdHZnguZmlsbFN0eWxlKDB4MTYwZDFjLCAwLjg2KTtcbiAgICB0aGlzLmJvYXJkQmdHZnguZmlsbFJvdW5kZWRSZWN0KG9yaWdpblggLSAxMCwgb3JpZ2luWSAtIDEwLCBib2FyZFB4ICsgMjAsIGJvYXJkUHggKyAyMCwgMTYpO1xuICAgIHRoaXMuYm9hcmRCZ0dmeC5saW5lU3R5bGUoMiwgMHhlYjZiOTcsIDAuMzQpO1xuICAgIHRoaXMuYm9hcmRCZ0dmeC5zdHJva2VSb3VuZGVkUmVjdChvcmlnaW5YIC0gMTAsIG9yaWdpblkgLSAxMCwgYm9hcmRQeCArIDIwLCBib2FyZFB4ICsgMjAsIDE2KTtcblxuICAgIC8vIDIuIEdyaWQgY2VsbHMsIHZhc2N1bGFyaXphdGlvbiAmIG51dHJpZW50IGF1cmFzXG4gICAgY29uc3QgdmFsaWRTZXQgPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgICBpZiAodGhpcy5zaW0uc2NyZWVuID09PSAncGxheWluZycpIHtcbiAgICAgIGZvciAoY29uc3QgdmMgb2YgdGhpcy5zaW0uZ2V0VmFsaWRQbGFjZW1lbnRDZWxscyh0aGlzLnNpbS5zZWxlY3RlZFRvb2wpKSB7XG4gICAgICAgIHZhbGlkU2V0LmFkZChgJHt2Yy5yb3d9LCR7dmMuY29sfWApO1xuICAgICAgfVxuICAgIH1cblxuICAgIGNvbnN0IHB1bHNlU2xvdyA9IDAuNSArIDAuNSAqIE1hdGguc2luKHRoaXMuZWxhcHNlZFNlYyAqIDMuMik7XG4gICAgY29uc3QgcHVsc2VGYXN0ID0gMC41ICsgMC41ICogTWF0aC5zaW4odGhpcy5lbGFwc2VkU2VjICogMTAuNSk7XG5cbiAgICBmb3IgKGxldCByID0gMDsgciA8IG47IHIrKykge1xuICAgICAgZm9yIChsZXQgYyA9IDA7IGMgPCBuOyBjKyspIHtcbiAgICAgICAgY29uc3QgY2VsbCA9IHRoaXMuc2ltLmdyaWRbcl1bY107XG4gICAgICAgIGNvbnN0IHggPSBvcmlnaW5YICsgYyAqIGNlbGxTaXplICsgcGFkO1xuICAgICAgICBjb25zdCB5ID0gb3JpZ2luWSArIHIgKiBjZWxsU2l6ZSArIHBhZDtcbiAgICAgICAgY29uc3QgdyA9IGNlbGxTaXplIC0gcGFkICogMjtcbiAgICAgICAgY29uc3QgcmFkID0gTWF0aC5tYXgoNiwgTWF0aC5mbG9vcihjZWxsU2l6ZSAqIDAuMTYpKTtcblxuICAgICAgICAvLyBCYXNlIHRpc3N1ZSBzdWJzdHJhdGVcbiAgICAgICAgbGV0IGZpbGxDb2wgPSAweDI0MTYyYjtcbiAgICAgICAgbGV0IGZpbGxBbHBoYSA9IDAuOTtcbiAgICAgICAgaWYgKGNlbGwudmFzY3VsYXJpemVkKSB7XG4gICAgICAgICAgZmlsbENvbCA9IDB4MzUxYjJhO1xuICAgICAgICAgIGZpbGxBbHBoYSA9IDAuOTQ7XG4gICAgICAgIH1cbiAgICAgICAgaWYgKGNlbGwudHlwZSA9PT0gJ3NjYXInKSB7XG4gICAgICAgICAgZmlsbENvbCA9IDB4MjYxZDJjO1xuICAgICAgICB9IGVsc2UgaWYgKGNlbGwudHlwZSA9PT0gJ25lY3Jvc2lzJykge1xuICAgICAgICAgIGZpbGxDb2wgPSAweDEzMGUxNztcbiAgICAgICAgfVxuXG4gICAgICAgIHRoaXMuYm9hcmRCZ0dmeC5maWxsU3R5bGUoZmlsbENvbCwgZmlsbEFscGhhKTtcbiAgICAgICAgdGhpcy5ib2FyZEJnR2Z4LmZpbGxSb3VuZGVkUmVjdCh4LCB5LCB3LCB3LCByYWQpO1xuXG4gICAgICAgIC8vIFN1YnRsZSBtZW1icmFuZSBvdXRsaW5lXG4gICAgICAgIGNvbnN0IGJvcmRlckNvbCA9IGNlbGwudmFzY3VsYXJpemVkID8gMHhmMjRjNTggOiAweDVjM2U2ODtcbiAgICAgICAgY29uc3QgYm9yZGVyQWxwaGEgPSBjZWxsLnZhc2N1bGFyaXplZCA/IDAuMzIgKyBwdWxzZVNsb3cgKiAwLjE0IDogMC4yODtcbiAgICAgICAgdGhpcy5ib2FyZEJnR2Z4LmxpbmVTdHlsZSgxLjUsIGJvcmRlckNvbCwgYm9yZGVyQWxwaGEpO1xuICAgICAgICB0aGlzLmJvYXJkQmdHZnguc3Ryb2tlUm91bmRlZFJlY3QoeCwgeSwgdywgdywgcmFkKTtcblxuICAgICAgICAvLyBHb2xkZW4tYW1iZXIgbnV0cmllbnQgYXVyYSBvdmVybGF5XG4gICAgICAgIGlmIChjZWxsLm5vdXJpc2hlZCAmJiBjZWxsLnR5cGUgIT09ICdzY2FyJyAmJiBjZWxsLnR5cGUgIT09ICduZWNyb3NpcycpIHtcbiAgICAgICAgICB0aGlzLmF1cmFHZnguZmlsbFN0eWxlKDB4ZjViODNkLCAwLjExICsgcHVsc2VTbG93ICogMC4wNik7XG4gICAgICAgICAgdGhpcy5hdXJhR2Z4LmZpbGxSb3VuZGVkUmVjdCh4ICsgMSwgeSArIDEsIHcgLSAyLCB3IC0gMiwgcmFkKTtcbiAgICAgICAgICB0aGlzLmF1cmFHZngubGluZVN0eWxlKDEuNSwgMHhmNWI4M2QsIDAuMzgpO1xuICAgICAgICAgIHRoaXMuYXVyYUdmeC5zdHJva2VSb3VuZGVkUmVjdCh4ICsgMiwgeSArIDIsIHcgLSA0LCB3IC0gNCwgcmFkIC0gMSk7XG4gICAgICAgIH1cblxuICAgICAgICAvLyBWYWxpZCBwbGFjZW1lbnQgaGlnaGxpZ2h0IGZvciBhY3RpdmUgdG9vbFxuICAgICAgICBpZiAodmFsaWRTZXQuaGFzKGAke3J9LCR7Y31gKSkge1xuICAgICAgICAgIGNvbnN0IHRvb2xDb2wgPVxuICAgICAgICAgICAgdGhpcy5zaW0uc2VsZWN0ZWRUb29sID09PSAndmVzc2VsJ1xuICAgICAgICAgICAgICA/IDB4ZjI0YzU4XG4gICAgICAgICAgICAgIDogdGhpcy5zaW0uc2VsZWN0ZWRUb29sID09PSAnbnV0cmllbnQnXG4gICAgICAgICAgICAgICAgPyAweGY1YjgzZFxuICAgICAgICAgICAgICAgIDogMHhlYjZiOTc7XG4gICAgICAgICAgY29uc3QgaXNIb3ZlciA9IHRoaXMuaG92ZXJDZWxsPy5yb3cgPT09IHIgJiYgdGhpcy5ob3ZlckNlbGw/LmNvbCA9PT0gYztcbiAgICAgICAgICB0aGlzLmF1cmFHZngubGluZVN0eWxlKGlzSG92ZXIgPyAyLjUgOiAxLjUsIHRvb2xDb2wsIGlzSG92ZXIgPyAwLjk1IDogMC4zNCArIHB1bHNlU2xvdyAqIDAuMTgpO1xuICAgICAgICAgIHRoaXMuYXVyYUdmeC5zdHJva2VSb3VuZGVkUmVjdCh4ICsgMiwgeSArIDIsIHcgLSA0LCB3IC0gNCwgcmFkIC0gMSk7XG4gICAgICAgICAgaWYgKGlzSG92ZXIpIHtcbiAgICAgICAgICAgIHRoaXMuYXVyYUdmeC5maWxsU3R5bGUodG9vbENvbCwgMC4xOCk7XG4gICAgICAgICAgICB0aGlzLmF1cmFHZnguZmlsbFJvdW5kZWRSZWN0KHggKyAyLCB5ICsgMiwgdyAtIDQsIHcgLSA0LCByYWQgLSAxKTtcbiAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyAzLiBQdWxzaW5nIFZhc2N1bGFyIFN1cHBseSBHcmlkIChjb25uZWN0aW5nIHZlc3NlbF9ub2RlICYgdmVzc2VsIHRpbGVzKVxuICAgIGNvbnN0IHBpcGVXID0gTWF0aC5tYXgoNiwgY2VsbFNpemUgKiAwLjE2KTtcbiAgICBmb3IgKGxldCByID0gMDsgciA8IG47IHIrKykge1xuICAgICAgZm9yIChsZXQgYyA9IDA7IGMgPCBuOyBjKyspIHtcbiAgICAgICAgY29uc3QgY2VsbCA9IHRoaXMuc2ltLmdyaWRbcl1bY107XG4gICAgICAgIGlmIChjZWxsLnR5cGUgIT09ICd2ZXNzZWwnICYmIGNlbGwudHlwZSAhPT0gJ3Zlc3NlbF9ub2RlJykgY29udGludWU7XG5cbiAgICAgICAgY29uc3QgcDEgPSB0aGlzLmNlbGxDZW50ZXIociwgYyk7XG4gICAgICAgIGNvbnN0IGNvbm5lY3RlZCA9IGNlbGwudmVzc2VsQ29ubmVjdGVkO1xuICAgICAgICBjb25zdCBwaXBlQ29sID0gY29ubmVjdGVkID8gMHhmMjRjNTggOiAweDZlNGE1MjtcbiAgICAgICAgY29uc3QgZ2xvd0NvbCA9IGNvbm5lY3RlZCA/IDB4ZmY4YTgwIDogMHg4YjZiNzM7XG5cbiAgICAgICAgLy8gRHJhdyByaWdodCAmIGRvd24gY29ubmVjdGlvbnMgdG8gYXZvaWQgZHVwbGljYXRlc1xuICAgICAgICBjb25zdCBuZWlnaGJvcnM6IEFycmF5PFtudW1iZXIsIG51bWJlcl0+ID0gW1xuICAgICAgICAgIFtyLCBjICsgMV0sXG4gICAgICAgICAgW3IgKyAxLCBjXSxcbiAgICAgICAgXTtcbiAgICAgICAgZm9yIChjb25zdCBbbnIsIG5jXSBvZiBuZWlnaGJvcnMpIHtcbiAgICAgICAgICBpZiAoIXRoaXMuc2ltLmluQm91bmRzKG5yLCBuYykpIGNvbnRpbnVlO1xuICAgICAgICAgIGNvbnN0IG5iID0gdGhpcy5zaW0uZ3JpZFtucl1bbmNdO1xuICAgICAgICAgIGlmIChuYi50eXBlICE9PSAndmVzc2VsJyAmJiBuYi50eXBlICE9PSAndmVzc2VsX25vZGUnKSBjb250aW51ZTtcblxuICAgICAgICAgIGNvbnN0IHAyID0gdGhpcy5jZWxsQ2VudGVyKG5yLCBuYyk7XG4gICAgICAgICAgLy8gT3V0ZXIgdmFzY3VsYXIgZ2xvd1xuICAgICAgICAgIHRoaXMudmFzY3VsYXJHZngubGluZVN0eWxlKHBpcGVXICsgNiwgcGlwZUNvbCwgY29ubmVjdGVkID8gMC4yNSArIHB1bHNlU2xvdyAqIDAuMTUgOiAwLjEpO1xuICAgICAgICAgIHRoaXMudmFzY3VsYXJHZngubGluZUJldHdlZW4ocDEueCwgcDEueSwgcDIueCwgcDIueSk7XG5cbiAgICAgICAgICAvLyBNYWluIHZlc3NlbCB3YWxsXG4gICAgICAgICAgdGhpcy52YXNjdWxhckdmeC5saW5lU3R5bGUocGlwZVcsIHBpcGVDb2wsIDAuOTUpO1xuICAgICAgICAgIHRoaXMudmFzY3VsYXJHZngubGluZUJldHdlZW4ocDEueCwgcDEueSwgcDIueCwgcDIueSk7XG5cbiAgICAgICAgICAvLyBJbm5lciBsdW1pbm91cyBjb3JlXG4gICAgICAgICAgdGhpcy52YXNjdWxhckdmeC5saW5lU3R5bGUoTWF0aC5tYXgoMiwgcGlwZVcgKiAwLjM1KSwgZ2xvd0NvbCwgY29ubmVjdGVkID8gMC43MiA6IDAuMjUpO1xuICAgICAgICAgIHRoaXMudmFzY3VsYXJHZngubGluZUJldHdlZW4ocDEueCwgcDEueSwgcDIueCwgcDIueSk7XG5cbiAgICAgICAgICAvLyBUcmF2ZWxpbmcgYXJ0ZXJpYWwgcHVsc2UgYmVhZFxuICAgICAgICAgIGlmIChjb25uZWN0ZWQpIHtcbiAgICAgICAgICAgIGNvbnN0IHQgPSAodGhpcy5lbGFwc2VkU2VjICogMC45ICsgKHIgKyBjKSAqIDAuMjMpICUgMTtcbiAgICAgICAgICAgIGNvbnN0IGJ4ID0gcDEueCArIChwMi54IC0gcDEueCkgKiB0O1xuICAgICAgICAgICAgY29uc3QgYnkgPSBwMS55ICsgKHAyLnkgLSBwMS55KSAqIHQ7XG4gICAgICAgICAgICB0aGlzLnZhc2N1bGFyR2Z4LmZpbGxTdHlsZSgweGZmZDBjYywgMC45KTtcbiAgICAgICAgICAgIHRoaXMudmFzY3VsYXJHZnguZmlsbENpcmNsZShieCwgYnksIE1hdGgubWF4KDIuNSwgcGlwZVcgKiAwLjM0KSk7XG4gICAgICAgICAgfVxuICAgICAgICB9XG5cbiAgICAgICAgLy8gRHJhdyBwbGFjZWQgQmxvb2QgVmVzc2VsIGh1YiBqdW5jdGlvblxuICAgICAgICBpZiAoY2VsbC50eXBlID09PSAndmVzc2VsJykge1xuICAgICAgICAgIGNvbnN0IHBvcCA9IHRoaXMuY2VsbFBvcFNjYWxlc1tyXVtjXTtcbiAgICAgICAgICBjb25zdCBodWJSID0gY2VsbFNpemUgKiAwLjIyICogcG9wO1xuICAgICAgICAgIHRoaXMudmFzY3VsYXJHZnguZmlsbFN0eWxlKHBpcGVDb2wsIDAuMzIgKyBwdWxzZVNsb3cgKiAwLjE2KTtcbiAgICAgICAgICB0aGlzLnZhc2N1bGFyR2Z4LmZpbGxDaXJjbGUocDEueCwgcDEueSwgaHViUiAqIDEuNDUpO1xuICAgICAgICAgIHRoaXMudmFzY3VsYXJHZnguZmlsbFN0eWxlKHBpcGVDb2wsIDEpO1xuICAgICAgICAgIHRoaXMudmFzY3VsYXJHZnguZmlsbENpcmNsZShwMS54LCBwMS55LCBodWJSKTtcbiAgICAgICAgICB0aGlzLnZhc2N1bGFyR2Z4LmxpbmVTdHlsZSgyLCAweGZmYjNhZCwgMC45KTtcbiAgICAgICAgICB0aGlzLnZhc2N1bGFyR2Z4LnN0cm9rZUNpcmNsZShwMS54LCBwMS55LCBodWJSICogMC42NSk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyA0LiBPdmVybGF5IGluZGljYXRvcnM6IERpdmlzaW9uIGNoYXJnZSBwaXBzLCBTY2FyIGNvbnRhaW5tZW50IGdsb3csIFNIQVJQIENSSU1TT04gV0FSTklORyBQVUxTRVxuICAgIGNvbnN0IHpvbmVzID0gdGhpcy5zaW0uZ2V0U2NhclpvbmVzKCk7XG4gICAgZm9yIChjb25zdCB6IG9mIHpvbmVzKSB7XG4gICAgICBpZiAoei5jb250YWlubWVudFJhdGlvID49IDAuNSAmJiB6LmhlYWx0aHlOZWlnaGJvcnMgPj0gMSkge1xuICAgICAgICAvLyBIaWdobGlnaHQgc2NhciB6b25lIHRoYXQgaXMgY2xvc2UgdG8gYmVpbmcgc3Vycm91bmRlZCAmIGNsZWFyZWQhXG4gICAgICAgIGZvciAoY29uc3Qgc2Mgb2Ygei5jZWxscykge1xuICAgICAgICAgIGNvbnN0IHggPSBvcmlnaW5YICsgc2MuY29sICogY2VsbFNpemUgKyBwYWQ7XG4gICAgICAgICAgY29uc3QgeSA9IG9yaWdpblkgKyBzYy5yb3cgKiBjZWxsU2l6ZSArIHBhZDtcbiAgICAgICAgICBjb25zdCB3ID0gY2VsbFNpemUgLSBwYWQgKiAyO1xuICAgICAgICAgIGNvbnN0IHJhZCA9IE1hdGgubWF4KDYsIE1hdGguZmxvb3IoY2VsbFNpemUgKiAwLjE2KSk7XG4gICAgICAgICAgdGhpcy5vdmVybGF5R2Z4LmxpbmVTdHlsZSgyLCAweDRlZTBhOCwgMC4zNSArIHouY29udGFpbm1lbnRSYXRpbyAqIDAuNDUpO1xuICAgICAgICAgIHRoaXMub3ZlcmxheUdmeC5zdHJva2VSb3VuZGVkUmVjdCh4ICsgMiwgeSArIDIsIHcgLSA0LCB3IC0gNCwgcmFkIC0gMSk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG5cbiAgICBmb3IgKGxldCByID0gMDsgciA8IG47IHIrKykge1xuICAgICAgZm9yIChsZXQgYyA9IDA7IGMgPCBuOyBjKyspIHtcbiAgICAgICAgY29uc3QgY2VsbCA9IHRoaXMuc2ltLmdyaWRbcl1bY107XG4gICAgICAgIGNvbnN0IHggPSBvcmlnaW5YICsgYyAqIGNlbGxTaXplICsgcGFkO1xuICAgICAgICBjb25zdCB5ID0gb3JpZ2luWSArIHIgKiBjZWxsU2l6ZSArIHBhZDtcbiAgICAgICAgY29uc3QgdyA9IGNlbGxTaXplIC0gcGFkICogMjtcbiAgICAgICAgY29uc3QgcmFkID0gTWF0aC5tYXgoNiwgTWF0aC5mbG9vcihjZWxsU2l6ZSAqIDAuMTYpKTtcblxuICAgICAgICAvLyBIZXBhdG9jeXRlIGRpdmlkZXIgcGlwIGluZGljYXRvclxuICAgICAgICBpZiAoY2VsbC50eXBlID09PSAnaGVwYXRvY3l0ZScgJiYgY2VsbC5pc0RpdmlkZXIpIHtcbiAgICAgICAgICBjb25zdCBwaXBZID0geSArIHcgLSA3O1xuICAgICAgICAgIGNvbnN0IHBpcFggPSB4ICsgdyAvIDI7XG4gICAgICAgICAgdGhpcy5vdmVybGF5R2Z4LmZpbGxTdHlsZShjZWxsLnZhc2N1bGFyaXplZCA/IDB4ZmZlMDgyIDogMHg5OTdjOGMsIDAuOTUpO1xuICAgICAgICAgIHRoaXMub3ZlcmxheUdmeC5maWxsQ2lyY2xlKHBpcFggLSA1LCBwaXBZLCAzKTtcbiAgICAgICAgICB0aGlzLm92ZXJsYXlHZnguZmlsbFN0eWxlKGNlbGwuZGl2aXNpb25DaGFyZ2UgPj0gMSA/IDB4NGVlMGE4IDogMHg1YzNlNTUsIDAuOTUpO1xuICAgICAgICAgIHRoaXMub3ZlcmxheUdmeC5maWxsQ2lyY2xlKHBpcFggKyA1LCBwaXBZLCAzKTtcbiAgICAgICAgfVxuXG4gICAgICAgIC8vIE1pbGQgcHJlc3N1cmUgaGludCAocHJlc3N1cmUgPiAwIGJ1dCBub3QgeWV0IHdhcm5lZClcbiAgICAgICAgaWYgKCFjZWxsLndhcm5lZCAmJiBjZWxsLnNjYXJQcmVzc3VyZSA+IDAgJiYgY2VsbC50eXBlICE9PSAnc2NhcicgJiYgY2VsbC50eXBlICE9PSAnbmVjcm9zaXMnKSB7XG4gICAgICAgICAgdGhpcy5vdmVybGF5R2Z4LmxpbmVTdHlsZSgyLCAweGM5NDE2MiwgMC40OCk7XG4gICAgICAgICAgdGhpcy5vdmVybGF5R2Z4LnN0cm9rZVJvdW5kZWRSZWN0KHggKyAxLCB5ICsgMSwgdyAtIDIsIHcgLSAyLCByYWQpO1xuICAgICAgICB9XG5cbiAgICAgICAgLy8gU0hBUlAgQ1JJTVNPTiBXQVJOSU5HIFBVTFNFIChhYm91dCB0byBjb252ZXJ0IHRvIHNjYXIvbmVjcm9zaXMhKVxuICAgICAgICBpZiAoY2VsbC53YXJuZWQpIHtcbiAgICAgICAgICBjb25zdCBmbGFzaEFscGhhID0gMC4zMiArIHB1bHNlRmFzdCAqIDAuNjU7XG4gICAgICAgICAgdGhpcy5vdmVybGF5R2Z4LmZpbGxTdHlsZSgweGZmMTQzOCwgMC4xNCArIHB1bHNlRmFzdCAqIDAuMjQpO1xuICAgICAgICAgIHRoaXMub3ZlcmxheUdmeC5maWxsUm91bmRlZFJlY3QoeCwgeSwgdywgdywgcmFkKTtcbiAgICAgICAgICB0aGlzLm92ZXJsYXlHZngubGluZVN0eWxlKDMuNSwgMHhmZjFhM2MsIGZsYXNoQWxwaGEpO1xuICAgICAgICAgIHRoaXMub3ZlcmxheUdmeC5zdHJva2VSb3VuZGVkUmVjdCh4LCB5LCB3LCB3LCByYWQpO1xuXG4gICAgICAgICAgLy8gQ3Jpc3AgY3JpbXNvbiBjb3JuZXIgaGF6YXJkIGNoZXZyb24vZG90XG4gICAgICAgICAgY29uc3QgYmFkZ2VSID0gTWF0aC5tYXgoNSwgY2VsbFNpemUgKiAwLjExKTtcbiAgICAgICAgICBjb25zdCBieCA9IHggKyB3IC0gYmFkZ2VSIC0gMztcbiAgICAgICAgICBjb25zdCBieSA9IHkgKyBiYWRnZVIgKyAzO1xuICAgICAgICAgIHRoaXMub3ZlcmxheUdmeC5maWxsU3R5bGUoMHhmZjFhM2MsIDAuOTUpO1xuICAgICAgICAgIHRoaXMub3ZlcmxheUdmeC5maWxsQ2lyY2xlKGJ4LCBieSwgYmFkZ2VSKTtcbiAgICAgICAgICB0aGlzLm92ZXJsYXlHZnguZmlsbFN0eWxlKDB4ZmZmZmZmLCAwLjk1KTtcbiAgICAgICAgICB0aGlzLm92ZXJsYXlHZnguZmlsbFJlY3QoYnggLSAxLjIsIGJ5IC0gYmFkZ2VSICogMC41NSwgMi40LCBiYWRnZVIgKiAwLjY4KTtcbiAgICAgICAgICB0aGlzLm92ZXJsYXlHZnguZmlsbENpcmNsZShieCwgYnkgKyBiYWRnZVIgKiAwLjQyLCAxLjMpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gNS4gUGFydGljbGVzXG4gICAgZm9yIChjb25zdCBwIG9mIHRoaXMucGFydGljbGVzKSB7XG4gICAgICBjb25zdCBhID0gTWF0aC5tYXgoMCwgMSAtIHAubGlmZSAvIHAubWF4TGlmZSk7XG4gICAgICB0aGlzLnBhcnRpY2xlR2Z4LmZpbGxTdHlsZShwLmNvbG9yLCBhKTtcbiAgICAgIHRoaXMucGFydGljbGVHZnguZmlsbENpcmNsZShwLngsIHAueSwgcC5yYWRpdXMgKiAoMC40ICsgMC42ICogYSkpO1xuICAgIH1cbiAgfVxufVxuIiwgImltcG9ydCB7IFNlY3RvckNvbmZpZyB9IGZyb20gJy4vdHlwZXMnO1xuXG5leHBvcnQgY29uc3QgU0VDVE9SUzogU2VjdG9yQ29uZmlnW10gPSBbXG4gIHtcbiAgICBpZDogJ3NlY3Rvci0wMScsXG4gICAgbGFiZWw6ICdTRUNUT1IgMDEnLFxuICAgIG5hbWU6ICdMb2J1bGUgQWxwaGEnLFxuICAgIHN1YnRpdGxlOiAnU3RhYmlsaXplIHR3byBlYXJseSBmaWJyb3NpcyBwb2NrZXRzIGFuZCByZXN0b3JlIDcwJSB2YXNjdWxhcml6ZWQgdGlzc3VlLicsXG4gICAgZ3JpZFNpemU6IDcsXG4gICAgdGFyZ2V0UmVnZW5QY3Q6IDcwLFxuICAgIG1heE5lY3Jvc2lzOiA0LFxuICAgIGN5Y2xlRHVyYXRpb25TZWM6IDUuOCxcbiAgICBzdGFydFRva2VuczogOSxcbiAgICBiYXNlSW5jb21lOiAzLFxuICAgIGluaXRpYWxUaWxlczogW1xuICAgICAgLy8gVmFzY3VsYXIgc3VwcGx5IG5vZGVzXG4gICAgICB7IHJvdzogMSwgY29sOiAxLCB0eXBlOiAndmVzc2VsX25vZGUnIH0sXG4gICAgICB7IHJvdzogNSwgY29sOiA1LCB0eXBlOiAndmVzc2VsX25vZGUnIH0sXG4gICAgICAvLyBJbml0aWFsIHZlc3NlbHNcbiAgICAgIHsgcm93OiAxLCBjb2w6IDIsIHR5cGU6ICd2ZXNzZWwnIH0sXG4gICAgICB7IHJvdzogNSwgY29sOiA0LCB0eXBlOiAndmVzc2VsJyB9LFxuICAgICAgLy8gSW5pdGlhbCBoZWFsdGh5IGhlcGF0b2N5dGVzXG4gICAgICB7IHJvdzogMiwgY29sOiAxLCB0eXBlOiAnaGVwYXRvY3l0ZScsIGlzRGl2aWRlcjogdHJ1ZSB9LFxuICAgICAgeyByb3c6IDIsIGNvbDogMiwgdHlwZTogJ2hlcGF0b2N5dGUnIH0sXG4gICAgICB7IHJvdzogNCwgY29sOiA1LCB0eXBlOiAnaGVwYXRvY3l0ZScsIGlzRGl2aWRlcjogdHJ1ZSB9LFxuICAgICAgeyByb3c6IDQsIGNvbDogNCwgdHlwZTogJ2hlcGF0b2N5dGUnIH0sXG4gICAgICAvLyBBY3RpdmUgaW5mbGFtbWF0b3J5IHNjYXIgem9uZXNcbiAgICAgIHsgcm93OiAxLCBjb2w6IDUsIHR5cGU6ICdzY2FyJyB9LFxuICAgICAgeyByb3c6IDIsIGNvbDogNSwgdHlwZTogJ3NjYXInIH0sXG4gICAgICB7IHJvdzogNSwgY29sOiAxLCB0eXBlOiAnc2NhcicgfSxcbiAgICAgIHsgcm93OiA0LCBjb2w6IDEsIHR5cGU6ICdzY2FyJyB9LFxuICAgIF0sXG4gIH0sXG4gIHtcbiAgICBpZDogJ3NlY3Rvci0wMicsXG4gICAgbGFiZWw6ICdTRUNUT1IgMDInLFxuICAgIG5hbWU6ICdQb3J0YWwgUmlkZ2UnLFxuICAgIHN1YnRpdGxlOiAnVGhyZWUgZmlicm9zaXMgZnJvbnRzIHRocmVhdGVuIHRoZSBjZW50cmFsIHJpZGdlLiBSb3V0ZSB2ZXNzZWxzIGZhc3QuJyxcbiAgICBncmlkU2l6ZTogOCxcbiAgICB0YXJnZXRSZWdlblBjdDogNzIsXG4gICAgbWF4TmVjcm9zaXM6IDUsXG4gICAgY3ljbGVEdXJhdGlvblNlYzogNS4yLFxuICAgIHN0YXJ0VG9rZW5zOiAxMCxcbiAgICBiYXNlSW5jb21lOiAzLFxuICAgIGluaXRpYWxUaWxlczogW1xuICAgICAgeyByb3c6IDEsIGNvbDogMSwgdHlwZTogJ3Zlc3NlbF9ub2RlJyB9LFxuICAgICAgeyByb3c6IDYsIGNvbDogNiwgdHlwZTogJ3Zlc3NlbF9ub2RlJyB9LFxuICAgICAgeyByb3c6IDEsIGNvbDogMiwgdHlwZTogJ3Zlc3NlbCcgfSxcbiAgICAgIHsgcm93OiAyLCBjb2w6IDEsIHR5cGU6ICd2ZXNzZWwnIH0sXG4gICAgICB7IHJvdzogNiwgY29sOiA1LCB0eXBlOiAndmVzc2VsJyB9LFxuICAgICAgeyByb3c6IDIsIGNvbDogMiwgdHlwZTogJ2hlcGF0b2N5dGUnLCBpc0RpdmlkZXI6IHRydWUgfSxcbiAgICAgIHsgcm93OiA1LCBjb2w6IDYsIHR5cGU6ICdoZXBhdG9jeXRlJywgaXNEaXZpZGVyOiB0cnVlIH0sXG4gICAgICB7IHJvdzogNSwgY29sOiA1LCB0eXBlOiAnaGVwYXRvY3l0ZScgfSxcbiAgICAgIC8vIFNjYXIgem9uZSBBICh0b3AgcmlnaHQpXG4gICAgICB7IHJvdzogMSwgY29sOiA2LCB0eXBlOiAnc2NhcicgfSxcbiAgICAgIHsgcm93OiAyLCBjb2w6IDYsIHR5cGU6ICdzY2FyJyB9LFxuICAgICAgLy8gU2NhciB6b25lIEIgKGNlbnRlcilcbiAgICAgIHsgcm93OiAzLCBjb2w6IDMsIHR5cGU6ICdzY2FyJyB9LFxuICAgICAgeyByb3c6IDMsIGNvbDogNCwgdHlwZTogJ3NjYXInIH0sXG4gICAgICAvLyBTY2FyIHpvbmUgQyAoYm90dG9tIGxlZnQpXG4gICAgICB7IHJvdzogNiwgY29sOiAxLCB0eXBlOiAnc2NhcicgfSxcbiAgICAgIHsgcm93OiA2LCBjb2w6IDIsIHR5cGU6ICdzY2FyJyB9LFxuICAgIF0sXG4gIH0sXG4gIHtcbiAgICBpZDogJ3NlY3Rvci0wMycsXG4gICAgbGFiZWw6ICdTRUNUT1IgMDMnLFxuICAgIG5hbWU6ICdTaW51c29pZCBDcm9zc2luZycsXG4gICAgc3VidGl0bGU6ICdCcmlkZ2UgdGhyZWUgYXJ0ZXJpYWwgaHVicyBhY3Jvc3MgYSBzY2FycmVkIGNlbnRyYWwgY29ycmlkb3IuJyxcbiAgICBncmlkU2l6ZTogOCxcbiAgICB0YXJnZXRSZWdlblBjdDogNzQsXG4gICAgbWF4TmVjcm9zaXM6IDUsXG4gICAgY3ljbGVEdXJhdGlvblNlYzogNC44LFxuICAgIHN0YXJ0VG9rZW5zOiAxMSxcbiAgICBiYXNlSW5jb21lOiAzLFxuICAgIGluaXRpYWxUaWxlczogW1xuICAgICAgeyByb3c6IDAsIGNvbDogMywgdHlwZTogJ3Zlc3NlbF9ub2RlJyB9LFxuICAgICAgeyByb3c6IDcsIGNvbDogNCwgdHlwZTogJ3Zlc3NlbF9ub2RlJyB9LFxuICAgICAgeyByb3c6IDMsIGNvbDogMCwgdHlwZTogJ3Zlc3NlbF9ub2RlJyB9LFxuICAgICAgeyByb3c6IDEsIGNvbDogMywgdHlwZTogJ3Zlc3NlbCcgfSxcbiAgICAgIHsgcm93OiA2LCBjb2w6IDQsIHR5cGU6ICd2ZXNzZWwnIH0sXG4gICAgICB7IHJvdzogMywgY29sOiAxLCB0eXBlOiAndmVzc2VsJyB9LFxuICAgICAgeyByb3c6IDEsIGNvbDogMiwgdHlwZTogJ2hlcGF0b2N5dGUnLCBpc0RpdmlkZXI6IHRydWUgfSxcbiAgICAgIHsgcm93OiAxLCBjb2w6IDQsIHR5cGU6ICdoZXBhdG9jeXRlJyB9LFxuICAgICAgeyByb3c6IDYsIGNvbDogMywgdHlwZTogJ2hlcGF0b2N5dGUnLCBpc0RpdmlkZXI6IHRydWUgfSxcbiAgICAgIHsgcm93OiA0LCBjb2w6IDEsIHR5cGU6ICdoZXBhdG9jeXRlJyB9LFxuICAgICAgLy8gRm91ciBzY2FyIHBvY2tldHNcbiAgICAgIHsgcm93OiAyLCBjb2w6IDUsIHR5cGU6ICdzY2FyJyB9LFxuICAgICAgeyByb3c6IDIsIGNvbDogNiwgdHlwZTogJ3NjYXInIH0sXG4gICAgICB7IHJvdzogNCwgY29sOiA0LCB0eXBlOiAnc2NhcicgfSxcbiAgICAgIHsgcm93OiA1LCBjb2w6IDYsIHR5cGU6ICdzY2FyJyB9LFxuICAgICAgeyByb3c6IDUsIGNvbDogMSwgdHlwZTogJ3NjYXInIH0sXG4gICAgICB7IHJvdzogNiwgY29sOiAxLCB0eXBlOiAnc2NhcicgfSxcbiAgICBdLFxuICB9LFxuICB7XG4gICAgaWQ6ICdzZWN0b3ItMDQnLFxuICAgIGxhYmVsOiAnU0VDVE9SIDA0JyxcbiAgICBuYW1lOiAnSGVwYXRpYyBDb3JlJyxcbiAgICBzdWJ0aXRsZTogJ0Z1bGwgOVx1MDBENzkgbG9idWxlIGNyaXNpcy4gT3V0cGFjZSBmb3VyIGFnZ3Jlc3NpdmUgZmlicm9zaXMgY2x1c3RlcnMuJyxcbiAgICBncmlkU2l6ZTogOSxcbiAgICB0YXJnZXRSZWdlblBjdDogNzUsXG4gICAgbWF4TmVjcm9zaXM6IDYsXG4gICAgY3ljbGVEdXJhdGlvblNlYzogNC41LFxuICAgIHN0YXJ0VG9rZW5zOiAxMyxcbiAgICBiYXNlSW5jb21lOiA0LFxuICAgIGluaXRpYWxUaWxlczogW1xuICAgICAgeyByb3c6IDEsIGNvbDogMSwgdHlwZTogJ3Zlc3NlbF9ub2RlJyB9LFxuICAgICAgeyByb3c6IDEsIGNvbDogNywgdHlwZTogJ3Zlc3NlbF9ub2RlJyB9LFxuICAgICAgeyByb3c6IDcsIGNvbDogNCwgdHlwZTogJ3Zlc3NlbF9ub2RlJyB9LFxuICAgICAgeyByb3c6IDIsIGNvbDogMSwgdHlwZTogJ3Zlc3NlbCcgfSxcbiAgICAgIHsgcm93OiAyLCBjb2w6IDcsIHR5cGU6ICd2ZXNzZWwnIH0sXG4gICAgICB7IHJvdzogNiwgY29sOiA0LCB0eXBlOiAndmVzc2VsJyB9LFxuICAgICAgeyByb3c6IDEsIGNvbDogMiwgdHlwZTogJ2hlcGF0b2N5dGUnLCBpc0RpdmlkZXI6IHRydWUgfSxcbiAgICAgIHsgcm93OiAxLCBjb2w6IDYsIHR5cGU6ICdoZXBhdG9jeXRlJywgaXNEaXZpZGVyOiB0cnVlIH0sXG4gICAgICB7IHJvdzogNywgY29sOiAzLCB0eXBlOiAnaGVwYXRvY3l0ZScsIGlzRGl2aWRlcjogdHJ1ZSB9LFxuICAgICAgeyByb3c6IDcsIGNvbDogNSwgdHlwZTogJ2hlcGF0b2N5dGUnIH0sXG4gICAgICAvLyBTY2FyIGNsdXN0ZXJzXG4gICAgICB7IHJvdzogMywgY29sOiAzLCB0eXBlOiAnc2NhcicgfSxcbiAgICAgIHsgcm93OiAzLCBjb2w6IDQsIHR5cGU6ICdzY2FyJyB9LFxuICAgICAgeyByb3c6IDQsIGNvbDogNSwgdHlwZTogJ3NjYXInIH0sXG4gICAgICB7IHJvdzogNCwgY29sOiAxLCB0eXBlOiAnc2NhcicgfSxcbiAgICAgIHsgcm93OiA1LCBjb2w6IDEsIHR5cGU6ICdzY2FyJyB9LFxuICAgICAgeyByb3c6IDQsIGNvbDogNywgdHlwZTogJ3NjYXInIH0sXG4gICAgICB7IHJvdzogNSwgY29sOiA3LCB0eXBlOiAnc2NhcicgfSxcbiAgICAgIHsgcm93OiA3LCBjb2w6IDcsIHR5cGU6ICdzY2FyJyB9LFxuICAgIF0sXG4gIH0sXG5dO1xuIiwgImV4cG9ydCB0eXBlIFRpbGVUeXBlID1cbiAgfCAnZW1wdHknXG4gIHwgJ3Zlc3NlbF9ub2RlJ1xuICB8ICd2ZXNzZWwnXG4gIHwgJ251dHJpZW50J1xuICB8ICdoZXBhdG9jeXRlJ1xuICB8ICdzY2FyJ1xuICB8ICduZWNyb3Npcyc7XG5cbmV4cG9ydCB0eXBlIFRvb2xUeXBlID0gJ3Zlc3NlbCcgfCAnbnV0cmllbnQnIHwgJ2hlcGF0b2N5dGUnO1xuXG5leHBvcnQgdHlwZSBHYW1lU2NyZWVuID0gJ3RpdGxlJyB8ICdwbGF5aW5nJyB8ICd2aWN0b3J5JyB8ICdnYW1lb3Zlcic7XG5cbmV4cG9ydCBpbnRlcmZhY2UgQ2VsbFN0YXRlIHtcbiAgcm93OiBudW1iZXI7XG4gIGNvbDogbnVtYmVyO1xuICB0eXBlOiBUaWxlVHlwZTtcbiAgLyoqIENvbm5lY3RlZCB0byBhbiBhY3RpdmUgdmFzY3VsYXIgbm9kZSAob3IgYWRqYWNlbnQgdG8gb25lKSAqL1xuICB2YXNjdWxhcml6ZWQ6IGJvb2xlYW47XG4gIC8qKiBUcnVlIG9ubHkgZm9yIHZlc3NlbF9ub2RlIC8gdmVzc2VsIHRoYXQgaXMgbGlua2VkIHRvIGEgcm9vdCB2ZXNzZWxfbm9kZSAqL1xuICB2ZXNzZWxDb25uZWN0ZWQ6IGJvb2xlYW47XG4gIC8qKiBXaXRoaW4gM3gzIENoZWJ5c2hldiByYWRpdXMgb2YgYSBudXRyaWVudCB0aWxlICovXG4gIG5vdXJpc2hlZDogYm9vbGVhbjtcbiAgLyoqIDAgPSBzYWZlLCAxID0gcHJlc3N1cmVkICh3YXJuZWQgaWYgYWRqYWNlbnQgdG8gc2NhciksIDIrID0gY29udmVydHMgKi9cbiAgc2NhclByZXNzdXJlOiBudW1iZXI7XG4gIC8qKiBUcnVlIHdoZW4gdGlsZSBpcyBhYm91dCB0byBjb252ZXJ0IHRvIHNjYXIvbmVjcm9zaXMgbmV4dCBjeWNsZSAqL1xuICB3YXJuZWQ6IGJvb2xlYW47XG4gIC8qKiBQcm9saWZlcmF0aW9uIHByb2dyZXNzIGZvciBoZXBhdG9jeXRlcyAoMC4uMikgKi9cbiAgZGl2aXNpb25DaGFyZ2U6IG51bWJlcjtcbiAgLyoqIFBsYWNlZCBoZXBhdG9jeXRlIGRpdmlkZXIgZ2V0cyBmYXN0ZXIgZGl2aXNpb24gKi9cbiAgaXNEaXZpZGVyOiBib29sZWFuO1xuICAvKiogQW5pbWF0aW9uIHBoYXNlIG9mZnNldCAqL1xuICBwaGFzZTogbnVtYmVyO1xufVxuXG5leHBvcnQgaW50ZXJmYWNlIEluaXRpYWxUaWxlUGxhY2VtZW50IHtcbiAgcm93OiBudW1iZXI7XG4gIGNvbDogbnVtYmVyO1xuICB0eXBlOiBUaWxlVHlwZTtcbiAgaXNEaXZpZGVyPzogYm9vbGVhbjtcbn1cblxuZXhwb3J0IGludGVyZmFjZSBTZWN0b3JDb25maWcge1xuICBpZDogc3RyaW5nO1xuICBsYWJlbDogc3RyaW5nO1xuICBuYW1lOiBzdHJpbmc7XG4gIHN1YnRpdGxlOiBzdHJpbmc7XG4gIGdyaWRTaXplOiBudW1iZXI7XG4gIHRhcmdldFJlZ2VuUGN0OiBudW1iZXI7XG4gIG1heE5lY3Jvc2lzOiBudW1iZXI7XG4gIGN5Y2xlRHVyYXRpb25TZWM6IG51bWJlcjtcbiAgc3RhcnRUb2tlbnM6IG51bWJlcjtcbiAgYmFzZUluY29tZTogbnVtYmVyO1xuICBpbml0aWFsVGlsZXM6IEluaXRpYWxUaWxlUGxhY2VtZW50W107XG59XG5cbmV4cG9ydCBpbnRlcmZhY2UgU2NhclpvbmVJbmZvIHtcbiAgY2VsbHM6IEFycmF5PHsgcm93OiBudW1iZXI7IGNvbDogbnVtYmVyIH0+O1xuICBvcGVuTmVpZ2hib3JzOiBudW1iZXI7XG4gIGhlYWx0aHlOZWlnaGJvcnM6IG51bWJlcjtcbiAgdmFzY3VsYXJpemVkTmVpZ2hib3JzOiBudW1iZXI7XG4gIGNvbnRhaW5tZW50UmF0aW86IG51bWJlcjtcbn1cblxuZXhwb3J0IHR5cGUgU2ltRXZlbnQgPVxuICB8IHsgdHlwZTogJ3BsYWNlZCc7IHJvdzogbnVtYmVyOyBjb2w6IG51bWJlcjsgdG9vbDogVG9vbFR5cGUgfVxuICB8IHsgdHlwZTogJ3dhcm5lZCc7IGNlbGxzOiBBcnJheTx7IHJvdzogbnVtYmVyOyBjb2w6IG51bWJlciB9PiB9XG4gIHwgeyB0eXBlOiAnc2Nhcl9zcHJlYWQnOyByb3c6IG51bWJlcjsgY29sOiBudW1iZXIgfVxuICB8IHsgdHlwZTogJ25lY3Jvc2lzJzsgcm93OiBudW1iZXI7IGNvbDogbnVtYmVyOyBsb3N0VHlwZTogVGlsZVR5cGUgfVxuICB8IHsgdHlwZTogJ2RpdmlkZWQnOyBmcm9tUm93OiBudW1iZXI7IGZyb21Db2w6IG51bWJlcjsgdG9Sb3c6IG51bWJlcjsgdG9Db2w6IG51bWJlciB9XG4gIHwge1xuICAgICAgdHlwZTogJ3NjYXJfY2xlYXJlZCc7XG4gICAgICBjZWxsczogQXJyYXk8eyByb3c6IG51bWJlcjsgY29sOiBudW1iZXIgfT47XG4gICAgICBib251c1Rva2VuczogbnVtYmVyO1xuICAgICAgZGl2aWRlZENlbGxzOiBBcnJheTx7IHJvdzogbnVtYmVyOyBjb2w6IG51bWJlciB9PjtcbiAgICB9XG4gIHwgeyB0eXBlOiAnY3ljbGVfdGljayc7IGN5Y2xlOiBudW1iZXI7IGluY29tZTogbnVtYmVyIH1cbiAgfCB7IHR5cGU6ICd3aW4nOyByZWdlblBjdDogbnVtYmVyOyBzY29yZTogbnVtYmVyIH1cbiAgfCB7IHR5cGU6ICdsb3NlJzsgcmVhc29uOiBzdHJpbmcgfTtcblxuZXhwb3J0IGludGVyZmFjZSBHYW1lU3RhdGVTbmFwc2hvdCB7XG4gIHNjcmVlbjogR2FtZVNjcmVlbjtcbiAgc2NvcmU6IG51bWJlcjtcbiAgbGl2ZXM6IG51bWJlcjtcbiAgdG9rZW5zOiBudW1iZXI7XG4gIHJlZ2VuUGN0OiBudW1iZXI7XG4gIHRhcmdldFJlZ2VuUGN0OiBudW1iZXI7XG4gIHNjYXJQY3Q6IG51bWJlcjtcbiAgbmVjcm9zaXNDb3VudDogbnVtYmVyO1xuICBtYXhOZWNyb3NpczogbnVtYmVyO1xuICBzY2Fyc0NsZWFyZWQ6IG51bWJlcjtcbiAgd2FybmVkQ291bnQ6IG51bWJlcjtcbiAgc2VjdG9ySW5kZXg6IG51bWJlcjtcbiAgc2VjdG9yTmFtZTogc3RyaW5nO1xuICBjeWNsZUNvdW50OiBudW1iZXI7XG4gIGN5Y2xlUHJvZ3Jlc3M6IG51bWJlcjtcbiAgc2VsZWN0ZWRUb29sOiBUb29sVHlwZTtcbiAgcGxheWVyOiB7XG4gICAgdG9rZW5zOiBudW1iZXI7XG4gICAgc2VsZWN0ZWRUb29sOiBUb29sVHlwZTtcbiAgICBzZWN0b3JJbmRleDogbnVtYmVyO1xuICB9O1xufVxuXG5leHBvcnQgaW50ZXJmYWNlIEdhbWVIYW5kbGUge1xuICBzdGF0ZTogR2FtZVN0YXRlU25hcHNob3Q7XG4gIHNpbShzZWNvbmRzOiBudW1iZXIpOiB2b2lkO1xuICBwYXVzZSgpOiB2b2lkO1xuICByZXN1bWUoKTogdm9pZDtcbiAgc3RhcnRTZWN0b3IoaW5kZXg/OiBudW1iZXIpOiB2b2lkO1xuICBzZWxlY3RUb29sKHRvb2w6IFRvb2xUeXBlKTogdm9pZDtcbiAgcGxhY2VBdChyb3c6IG51bWJlciwgY29sOiBudW1iZXIpOiBib29sZWFuO1xuICBzdGVwQ3ljbGUoKTogdm9pZDtcbn1cblxuZGVjbGFyZSBnbG9iYWwge1xuICBpbnRlcmZhY2UgV2luZG93IHtcbiAgICBnYW1lPzogR2FtZUhhbmRsZTtcbiAgfVxufVxuXG5leHBvcnQgY29uc3QgVE9PTF9DT1NUUzogUmVjb3JkPFRvb2xUeXBlLCBudW1iZXI+ID0ge1xuICB2ZXNzZWw6IDIsXG4gIG51dHJpZW50OiAzLFxuICBoZXBhdG9jeXRlOiAyLFxufTtcblxuZXhwb3J0IGNvbnN0IFRPT0xfSElOVFM6IFJlY29yZDxUb29sVHlwZSwgc3RyaW5nPiA9IHtcbiAgdmVzc2VsOiAnQmxvb2QgVmVzc2VsICgyKTogQ29ubmVjdCB0byBleGlzdGluZyByZWQgdmVzc2VscyB0byBleHRlbmQgdmFzY3VsYXIgc3VwcGx5IGFuZCByZWxpZXZlIGFkamFjZW50IHNjYXIgcHJlc3N1cmUuJyxcbiAgbnV0cmllbnQ6ICdOdXRyaWVudCBUaWxlICgzKTogQm9vc3RzIDNcdTAwRDczIGFyZWEgXHUyMDE0IGRvdWJsZXMgaGVwYXRvY3l0ZSBkaXZpc2lvbiBzcGVlZCBhbmQgc2hpZWxkcyBuZWlnaGJvcnMgZnJvbSBmaWJyb3Npcy4nLFxuICBoZXBhdG9jeXRlOiAnSGVwYXRvY3l0ZSBEaXZpZGVyICgyKTogUHJvbGlmZXJhdGVzIGludG8gYWRqYWNlbnQgZW1wdHkgdGlsZXMgd2hlbiB2YXNjdWxhcml6ZWQ7IHN1cnJvdW5kIHNjYXJzIHRvIGNsZWFyIHRoZW0hJyxcbn07XG4iLCAiaW1wb3J0IHtcbiAgQ2VsbFN0YXRlLFxuICBHYW1lU2NyZWVuLFxuICBHYW1lU3RhdGVTbmFwc2hvdCxcbiAgU2NhclpvbmVJbmZvLFxuICBTZWN0b3JDb25maWcsXG4gIFNpbUV2ZW50LFxuICBUaWxlVHlwZSxcbiAgVE9PTF9DT1NUUyxcbiAgVG9vbFR5cGUsXG59IGZyb20gJy4vdHlwZXMnO1xuXG5jb25zdCBPUlRIT19ESVJTOiBSZWFkb25seUFycmF5PHJlYWRvbmx5IFtudW1iZXIsIG51bWJlcl0+ID0gW1xuICBbLTEsIDBdLFxuICBbMSwgMF0sXG4gIFswLCAtMV0sXG4gIFswLCAxXSxcbl07XG5cbmV4cG9ydCBjbGFzcyBIZXBhdGljU2ltdWxhdGlvbiB7XG4gIHB1YmxpYyBzZWN0b3I6IFNlY3RvckNvbmZpZztcbiAgcHVibGljIHNlY3RvckluZGV4ID0gMDtcbiAgcHVibGljIGdyaWQ6IENlbGxTdGF0ZVtdW10gPSBbXTtcbiAgcHVibGljIHNjcmVlbjogR2FtZVNjcmVlbiA9ICd0aXRsZSc7XG4gIHB1YmxpYyB0b2tlbnMgPSAwO1xuICBwdWJsaWMgc2NvcmUgPSAwO1xuICBwdWJsaWMgY3ljbGVDb3VudCA9IDA7XG4gIHB1YmxpYyBjeWNsZVRpbWVyID0gMDtcbiAgcHVibGljIHNlbGVjdGVkVG9vbDogVG9vbFR5cGUgPSAndmVzc2VsJztcbiAgcHVibGljIHNjYXJzQ2xlYXJlZCA9IDA7XG4gIHB1YmxpYyBuZWNyb3Npc0NvdW50ID0gMDtcbiAgcHVibGljIGxvc2VSZWFzb24gPSAnJztcblxuICBwcml2YXRlIHJuZ1N0YXRlID0gMTMzNztcblxuICBjb25zdHJ1Y3RvcihzZWN0b3I6IFNlY3RvckNvbmZpZywgc2VjdG9ySW5kZXggPSAwKSB7XG4gICAgdGhpcy5zZWN0b3IgPSBzZWN0b3I7XG4gICAgdGhpcy5zZWN0b3JJbmRleCA9IHNlY3RvckluZGV4O1xuICAgIHRoaXMucmVzZXQoc2VjdG9yLCBzZWN0b3JJbmRleCwgJ3RpdGxlJyk7XG4gIH1cblxuICBwdWJsaWMgcmVzZXQoc2VjdG9yOiBTZWN0b3JDb25maWcsIHNlY3RvckluZGV4OiBudW1iZXIsIHNjcmVlbjogR2FtZVNjcmVlbiA9ICdwbGF5aW5nJyk6IHZvaWQge1xuICAgIHRoaXMuc2VjdG9yID0gc2VjdG9yO1xuICAgIHRoaXMuc2VjdG9ySW5kZXggPSBzZWN0b3JJbmRleDtcbiAgICB0aGlzLnNjcmVlbiA9IHNjcmVlbjtcbiAgICB0aGlzLnRva2VucyA9IHNlY3Rvci5zdGFydFRva2VucztcbiAgICB0aGlzLnNjb3JlID0gMDtcbiAgICB0aGlzLmN5Y2xlQ291bnQgPSAwO1xuICAgIHRoaXMuY3ljbGVUaW1lciA9IDA7XG4gICAgdGhpcy5zY2Fyc0NsZWFyZWQgPSAwO1xuICAgIHRoaXMubmVjcm9zaXNDb3VudCA9IDA7XG4gICAgdGhpcy5sb3NlUmVhc29uID0gJyc7XG4gICAgdGhpcy5ybmdTdGF0ZSA9IDEwMDkgKyBzZWN0b3JJbmRleCAqIDc5MTk7XG5cbiAgICBjb25zdCBuID0gc2VjdG9yLmdyaWRTaXplO1xuICAgIHRoaXMuZ3JpZCA9IFtdO1xuICAgIGZvciAobGV0IHIgPSAwOyByIDwgbjsgcisrKSB7XG4gICAgICBjb25zdCByb3c6IENlbGxTdGF0ZVtdID0gW107XG4gICAgICBmb3IgKGxldCBjID0gMDsgYyA8IG47IGMrKykge1xuICAgICAgICByb3cucHVzaCh7XG4gICAgICAgICAgcm93OiByLFxuICAgICAgICAgIGNvbDogYyxcbiAgICAgICAgICB0eXBlOiAnZW1wdHknLFxuICAgICAgICAgIHZhc2N1bGFyaXplZDogZmFsc2UsXG4gICAgICAgICAgdmVzc2VsQ29ubmVjdGVkOiBmYWxzZSxcbiAgICAgICAgICBub3VyaXNoZWQ6IGZhbHNlLFxuICAgICAgICAgIHNjYXJQcmVzc3VyZTogMCxcbiAgICAgICAgICB3YXJuZWQ6IGZhbHNlLFxuICAgICAgICAgIGRpdmlzaW9uQ2hhcmdlOiAwLFxuICAgICAgICAgIGlzRGl2aWRlcjogZmFsc2UsXG4gICAgICAgICAgcGhhc2U6ICgociAqIDcgKyBjICogMTMpICUgMTYpICogMC40LFxuICAgICAgICB9KTtcbiAgICAgIH1cbiAgICAgIHRoaXMuZ3JpZC5wdXNoKHJvdyk7XG4gICAgfVxuXG4gICAgZm9yIChjb25zdCBwIG9mIHNlY3Rvci5pbml0aWFsVGlsZXMpIHtcbiAgICAgIGlmICh0aGlzLmluQm91bmRzKHAucm93LCBwLmNvbCkpIHtcbiAgICAgICAgY29uc3QgY2VsbCA9IHRoaXMuZ3JpZFtwLnJvd11bcC5jb2xdO1xuICAgICAgICBjZWxsLnR5cGUgPSBwLnR5cGU7XG4gICAgICAgIGNlbGwuaXNEaXZpZGVyID0gQm9vbGVhbihwLmlzRGl2aWRlcik7XG4gICAgICB9XG4gICAgfVxuXG4gICAgdGhpcy5yZWNvbXB1dGVGaWVsZFN0YXRlKCk7XG4gICAgdGhpcy51cGRhdGVXYXJuaW5ncygpO1xuICB9XG5cbiAgcHJpdmF0ZSBuZXh0UmFuZCgpOiBudW1iZXIge1xuICAgIHRoaXMucm5nU3RhdGUgPSAodGhpcy5ybmdTdGF0ZSAqIDE2NjQ1MjUgKyAxMDEzOTA0MjIzKSA+Pj4gMDtcbiAgICByZXR1cm4gdGhpcy5ybmdTdGF0ZSAvIDQyOTQ5NjcyOTY7XG4gIH1cblxuICBwdWJsaWMgaW5Cb3VuZHMocjogbnVtYmVyLCBjOiBudW1iZXIpOiBib29sZWFuIHtcbiAgICByZXR1cm4gciA+PSAwICYmIGMgPj0gMCAmJiByIDwgdGhpcy5zZWN0b3IuZ3JpZFNpemUgJiYgYyA8IHRoaXMuc2VjdG9yLmdyaWRTaXplO1xuICB9XG5cbiAgcHVibGljIGlzSGVhbHRoeVR5cGUodDogVGlsZVR5cGUpOiBib29sZWFuIHtcbiAgICByZXR1cm4gdCA9PT0gJ3Zlc3NlbF9ub2RlJyB8fCB0ID09PSAndmVzc2VsJyB8fCB0ID09PSAnbnV0cmllbnQnIHx8IHQgPT09ICdoZXBhdG9jeXRlJztcbiAgfVxuXG4gIHB1YmxpYyBjYW5QbGFjZShyb3c6IG51bWJlciwgY29sOiBudW1iZXIsIHRvb2w6IFRvb2xUeXBlID0gdGhpcy5zZWxlY3RlZFRvb2wpOiBib29sZWFuIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuIGZhbHNlO1xuICAgIGlmICghdGhpcy5pbkJvdW5kcyhyb3csIGNvbCkpIHJldHVybiBmYWxzZTtcbiAgICBpZiAodGhpcy50b2tlbnMgPCBUT09MX0NPU1RTW3Rvb2xdKSByZXR1cm4gZmFsc2U7XG5cbiAgICBjb25zdCBjZWxsID0gdGhpcy5ncmlkW3Jvd11bY29sXTtcbiAgICBpZiAoY2VsbC50eXBlICE9PSAnZW1wdHknKSByZXR1cm4gZmFsc2U7XG5cbiAgICBpZiAodG9vbCA9PT0gJ3Zlc3NlbCcpIHtcbiAgICAgIC8vIE11c3QgY29ubmVjdCBvcnRob2dvbmFsbHkgdG8gYW4gYWN0aXZlIGNvbm5lY3RlZCB2ZXNzZWwgb3IgdmVzc2VsX25vZGVcbiAgICAgIHJldHVybiB0aGlzLmdldE9ydGhvTmVpZ2hib3JzKHJvdywgY29sKS5zb21lKFxuICAgICAgICAobmIpID0+IChuYi50eXBlID09PSAndmVzc2VsX25vZGUnIHx8IG5iLnR5cGUgPT09ICd2ZXNzZWwnKSAmJiBuYi52ZXNzZWxDb25uZWN0ZWRcbiAgICAgICk7XG4gICAgfVxuXG4gICAgLy8gTnV0cmllbnQgYW5kIGhlcGF0b2N5dGUgY2FuIGJlIHBsYWNlZCBvbiBhbnkgZW1wdHkgY2VsbFxuICAgIHJldHVybiB0cnVlO1xuICB9XG5cbiAgcHVibGljIGdldFZhbGlkUGxhY2VtZW50Q2VsbHModG9vbDogVG9vbFR5cGUgPSB0aGlzLnNlbGVjdGVkVG9vbCk6IEFycmF5PHsgcm93OiBudW1iZXI7IGNvbDogbnVtYmVyIH0+IHtcbiAgICBjb25zdCByZXN1bHQ6IEFycmF5PHsgcm93OiBudW1iZXI7IGNvbDogbnVtYmVyIH0+ID0gW107XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybiByZXN1bHQ7XG4gICAgY29uc3QgbiA9IHRoaXMuc2VjdG9yLmdyaWRTaXplO1xuICAgIGZvciAobGV0IHIgPSAwOyByIDwgbjsgcisrKSB7XG4gICAgICBmb3IgKGxldCBjID0gMDsgYyA8IG47IGMrKykge1xuICAgICAgICBpZiAodGhpcy5jYW5QbGFjZShyLCBjLCB0b29sKSkge1xuICAgICAgICAgIHJlc3VsdC5wdXNoKHsgcm93OiByLCBjb2w6IGMgfSk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG4gICAgcmV0dXJuIHJlc3VsdDtcbiAgfVxuXG4gIHB1YmxpYyBwbGFjZVRpbGUocm93OiBudW1iZXIsIGNvbDogbnVtYmVyLCB0b29sOiBUb29sVHlwZSA9IHRoaXMuc2VsZWN0ZWRUb29sKTogU2ltRXZlbnRbXSB7XG4gICAgaWYgKCF0aGlzLmNhblBsYWNlKHJvdywgY29sLCB0b29sKSkgcmV0dXJuIFtdO1xuXG4gICAgY29uc3QgZXZlbnRzOiBTaW1FdmVudFtdID0gW107XG4gICAgY29uc3QgY2VsbCA9IHRoaXMuZ3JpZFtyb3ddW2NvbF07XG4gICAgdGhpcy50b2tlbnMgLT0gVE9PTF9DT1NUU1t0b29sXTtcblxuICAgIGlmICh0b29sID09PSAndmVzc2VsJykge1xuICAgICAgY2VsbC50eXBlID0gJ3Zlc3NlbCc7XG4gICAgICBjZWxsLnNjYXJQcmVzc3VyZSA9IDA7XG4gICAgICBjZWxsLndhcm5lZCA9IGZhbHNlO1xuICAgICAgLy8gQ29ubmVjdGluZyBhIGZyZXNoIHZlc3NlbCByZWxpZXZlcyBzY2FyIHByZXNzdXJlIG9uIGFkamFjZW50IGhlYWx0aHkgdGlsZXNcbiAgICAgIGZvciAoY29uc3QgbmIgb2YgdGhpcy5nZXRPcnRob05laWdoYm9ycyhyb3csIGNvbCkpIHtcbiAgICAgICAgaWYgKHRoaXMuaXNIZWFsdGh5VHlwZShuYi50eXBlKSB8fCBuYi50eXBlID09PSAnZW1wdHknKSB7XG4gICAgICAgICAgbmIuc2NhclByZXNzdXJlID0gTWF0aC5tYXgoMCwgbmIuc2NhclByZXNzdXJlIC0gMSk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9IGVsc2UgaWYgKHRvb2wgPT09ICdudXRyaWVudCcpIHtcbiAgICAgIGNlbGwudHlwZSA9ICdudXRyaWVudCc7XG4gICAgICBjZWxsLnNjYXJQcmVzc3VyZSA9IDA7XG4gICAgICBjZWxsLndhcm5lZCA9IGZhbHNlO1xuICAgICAgLy8gTnV0cmllbnQgcGxhY2VtZW50IGltbWVkaWF0ZWx5IHNvb3RoZXMgM3gzIGFyZWFcbiAgICAgIGZvciAoY29uc3QgbmIgb2YgdGhpcy5nZXRSYWRpdXNOZWlnaGJvcnMocm93LCBjb2wsIDEpKSB7XG4gICAgICAgIGlmIChuYi50eXBlICE9PSAnc2NhcicgJiYgbmIudHlwZSAhPT0gJ25lY3Jvc2lzJykge1xuICAgICAgICAgIG5iLnNjYXJQcmVzc3VyZSA9IE1hdGgubWF4KDAsIG5iLnNjYXJQcmVzc3VyZSAtIDEpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfSBlbHNlIHtcbiAgICAgIGNlbGwudHlwZSA9ICdoZXBhdG9jeXRlJztcbiAgICAgIGNlbGwuaXNEaXZpZGVyID0gdHJ1ZTtcbiAgICAgIGNlbGwuZGl2aXNpb25DaGFyZ2UgPSAxO1xuICAgICAgY2VsbC5zY2FyUHJlc3N1cmUgPSAwO1xuICAgICAgY2VsbC53YXJuZWQgPSBmYWxzZTtcbiAgICB9XG5cbiAgICB0aGlzLnNjb3JlICs9IDIwO1xuICAgIGV2ZW50cy5wdXNoKHsgdHlwZTogJ3BsYWNlZCcsIHJvdywgY29sLCB0b29sIH0pO1xuXG4gICAgdGhpcy5yZWNvbXB1dGVGaWVsZFN0YXRlKCk7XG4gICAgLy8gQ2hlY2sgaW1tZWRpYXRlbHkgaWYgcGxhY2luZyB0aGlzIHRpbGUgc3Vycm91bmRlZCAmIGNsZWFyZWQgYSBzY2FyIHpvbmUhXG4gICAgY29uc3QgY2xlYXJlZEV2ZW50cyA9IHRoaXMucmVzb2x2ZUNsZWFyZWRTY2FyWm9uZXMoKTtcbiAgICBldmVudHMucHVzaCguLi5jbGVhcmVkRXZlbnRzKTtcblxuICAgIHRoaXMucmVjb21wdXRlRmllbGRTdGF0ZSgpO1xuICAgIHRoaXMudXBkYXRlV2FybmluZ3MoKTtcbiAgICBldmVudHMucHVzaCguLi50aGlzLmNoZWNrV2luTG9zcygpKTtcbiAgICByZXR1cm4gZXZlbnRzO1xuICB9XG5cbiAgcHVibGljIHVwZGF0ZShkdFNlYzogbnVtYmVyKTogU2ltRXZlbnRbXSB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybiBbXTtcbiAgICBjb25zdCBldmVudHM6IFNpbUV2ZW50W10gPSBbXTtcbiAgICB0aGlzLmN5Y2xlVGltZXIgKz0gZHRTZWM7XG4gICAgd2hpbGUgKHRoaXMuY3ljbGVUaW1lciA+PSB0aGlzLnNlY3Rvci5jeWNsZUR1cmF0aW9uU2VjICYmIHRoaXMuc2NyZWVuID09PSAncGxheWluZycpIHtcbiAgICAgIHRoaXMuY3ljbGVUaW1lciAtPSB0aGlzLnNlY3Rvci5jeWNsZUR1cmF0aW9uU2VjO1xuICAgICAgZXZlbnRzLnB1c2goLi4udGhpcy5zdGVwQ3ljbGUoKSk7XG4gICAgfVxuICAgIHJldHVybiBldmVudHM7XG4gIH1cblxuICBwdWJsaWMgc3RlcEN5Y2xlKCk6IFNpbUV2ZW50W10ge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm4gW107XG4gICAgY29uc3QgZXZlbnRzOiBTaW1FdmVudFtdID0gW107XG4gICAgdGhpcy5jeWNsZUNvdW50ICs9IDE7XG4gICAgdGhpcy5jeWNsZVRpbWVyID0gMDtcblxuICAgIHRoaXMucmVjb21wdXRlRmllbGRTdGF0ZSgpO1xuXG4gICAgLy8gMS4gVmFzY3VsYXIgdG9rZW4gaW5jb21lXG4gICAgbGV0IGNvbm5lY3RlZFZlc3NlbHMgPSAwO1xuICAgIGZvciAoY29uc3Qgcm93IG9mIHRoaXMuZ3JpZCkge1xuICAgICAgZm9yIChjb25zdCBjIG9mIHJvdykge1xuICAgICAgICBpZiAoKGMudHlwZSA9PT0gJ3Zlc3NlbCcgfHwgYy50eXBlID09PSAndmVzc2VsX25vZGUnKSAmJiBjLnZlc3NlbENvbm5lY3RlZCkge1xuICAgICAgICAgIGNvbm5lY3RlZFZlc3NlbHMrKztcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cbiAgICBjb25zdCBpbmNvbWUgPSB0aGlzLnNlY3Rvci5iYXNlSW5jb21lICsgTWF0aC5mbG9vcihjb25uZWN0ZWRWZXNzZWxzIC8gNCk7XG4gICAgdGhpcy50b2tlbnMgPSBNYXRoLm1pbigzMCwgdGhpcy50b2tlbnMgKyBpbmNvbWUpO1xuICAgIGV2ZW50cy5wdXNoKHsgdHlwZTogJ2N5Y2xlX3RpY2snLCBjeWNsZTogdGhpcy5jeWNsZUNvdW50LCBpbmNvbWUgfSk7XG5cbiAgICAvLyAyLiBOdXRyaWVudCBoZWFsaW5nIGF1cmEgcmVkdWNlcyBzY2FyIHByZXNzdXJlIG9uIG5vdXJpc2hlZCBoZWFsdGh5IHRpbGVzXG4gICAgZm9yIChjb25zdCByb3cgb2YgdGhpcy5ncmlkKSB7XG4gICAgICBmb3IgKGNvbnN0IGMgb2Ygcm93KSB7XG4gICAgICAgIGlmIChjLm5vdXJpc2hlZCAmJiBjLnNjYXJQcmVzc3VyZSA+IDAgJiYgYy50eXBlICE9PSAnc2NhcicgJiYgYy50eXBlICE9PSAnbmVjcm9zaXMnKSB7XG4gICAgICAgICAgYy5zY2FyUHJlc3N1cmUgPSBNYXRoLm1heCgwLCBjLnNjYXJQcmVzc3VyZSAtIDEpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gMy4gUmVzb2x2ZSBleGlzdGluZyBzY2FyIHByZXNzdXJlIGNvbnZlcnNpb25zICh0aWxlcyB0aGF0IHdlcmUgd2FybmVkKVxuICAgIGNvbnN0IHRvU2NhcjogQ2VsbFN0YXRlW10gPSBbXTtcbiAgICBjb25zdCB0b05lY3Jvc2lzOiBBcnJheTx7IGNlbGw6IENlbGxTdGF0ZTsgbG9zdFR5cGU6IFRpbGVUeXBlIH0+ID0gW107XG5cbiAgICBmb3IgKGNvbnN0IHJvdyBvZiB0aGlzLmdyaWQpIHtcbiAgICAgIGZvciAoY29uc3QgYyBvZiByb3cpIHtcbiAgICAgICAgaWYgKGMudHlwZSA9PT0gJ3NjYXInIHx8IGMudHlwZSA9PT0gJ25lY3Jvc2lzJyB8fCBjLnR5cGUgPT09ICd2ZXNzZWxfbm9kZScpIGNvbnRpbnVlO1xuICAgICAgICBjb25zdCBhZGpTY2FycyA9IHRoaXMuZ2V0T3J0aG9OZWlnaGJvcnMoYy5yb3csIGMuY29sKS5maWx0ZXIoKG5iKSA9PiBuYi50eXBlID09PSAnc2NhcicpLmxlbmd0aDtcbiAgICAgICAgaWYgKGFkalNjYXJzID09PSAwKSB7XG4gICAgICAgICAgYy5zY2FyUHJlc3N1cmUgPSBNYXRoLm1heCgwLCBjLnNjYXJQcmVzc3VyZSAtIDEpO1xuICAgICAgICAgIGNvbnRpbnVlO1xuICAgICAgICB9XG5cbiAgICAgICAgLy8gTm91cmlzaGVkICsgdmFzY3VsYXJpemVkIHRpbGVzIHJlc2lzdCAxIHNjYXIgbmVpZ2hib3Igd2VsbFxuICAgICAgICBjb25zdCByZXNpc3RhbmNlID0gKGMubm91cmlzaGVkID8gMSA6IDApICsgKGMudmFzY3VsYXJpemVkICYmIGMudHlwZSA9PT0gJ2hlcGF0b2N5dGUnID8gMC41IDogMCk7XG4gICAgICAgIGNvbnN0IHByZXNzdXJlR2FpbiA9IGFkalNjYXJzID49IDIgPyAxLjUgOiBNYXRoLm1heCgwLjUsIDEuMCAtIHJlc2lzdGFuY2UgKiAwLjQ1KTtcblxuICAgICAgICBpZiAoYy53YXJuZWQpIHtcbiAgICAgICAgICAvLyBXYXMgYWxyZWFkeSBmbGFzaGluZyBjcmltc29uIHdhcm5pbmcgLT4gY29udmVydHMgbm93IVxuICAgICAgICAgIGNvbnN0IGlzV29ya2luZ1RpbGUgPSBjLnR5cGUgPT09ICdoZXBhdG9jeXRlJyB8fCBjLnR5cGUgPT09ICdudXRyaWVudCcgfHwgYy50eXBlID09PSAndmVzc2VsJztcbiAgICAgICAgICBpZiAoaXNXb3JraW5nVGlsZSAmJiAoYWRqU2NhcnMgPj0gMiB8fCBjLnNjYXJQcmVzc3VyZSA+PSAyKSkge1xuICAgICAgICAgICAgdG9OZWNyb3Npcy5wdXNoKHsgY2VsbDogYywgbG9zdFR5cGU6IGMudHlwZSB9KTtcbiAgICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgdG9TY2FyLnB1c2goYyk7XG4gICAgICAgICAgfVxuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIGMuc2NhclByZXNzdXJlID0gTWF0aC5taW4oMiwgYy5zY2FyUHJlc3N1cmUgKyBwcmVzc3VyZUdhaW4pO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gQXBwbHkgc2NhciBzcHJlYWQgKGNhcCBzcHJlYWQgc2xpZ2h0bHkgcGVyIGN5Y2xlIHNvIGl0IHN0YXlzIHJlYWRhYmxlICYgZmFpcilcbiAgICBmb3IgKGNvbnN0IGMgb2YgdG9TY2FyKSB7XG4gICAgICBjb25zdCB3YXNXb3JraW5nID0gYy50eXBlID09PSAnaGVwYXRvY3l0ZScgfHwgYy50eXBlID09PSAnbnV0cmllbnQnIHx8IGMudHlwZSA9PT0gJ3Zlc3NlbCc7XG4gICAgICBjLnR5cGUgPSAnc2Nhcic7XG4gICAgICBjLnNjYXJQcmVzc3VyZSA9IDA7XG4gICAgICBjLndhcm5lZCA9IGZhbHNlO1xuICAgICAgYy5pc0RpdmlkZXIgPSBmYWxzZTtcbiAgICAgIGMuZGl2aXNpb25DaGFyZ2UgPSAwO1xuICAgICAgaWYgKHdhc1dvcmtpbmcpIHtcbiAgICAgICAgdGhpcy5zY29yZSA9IE1hdGgubWF4KDAsIHRoaXMuc2NvcmUgLSAyNSk7XG4gICAgICB9XG4gICAgICBldmVudHMucHVzaCh7IHR5cGU6ICdzY2FyX3NwcmVhZCcsIHJvdzogYy5yb3csIGNvbDogYy5jb2wgfSk7XG4gICAgfVxuXG4gICAgZm9yIChjb25zdCBpdGVtIG9mIHRvTmVjcm9zaXMpIHtcbiAgICAgIGNvbnN0IGMgPSBpdGVtLmNlbGw7XG4gICAgICBjLnR5cGUgPSAnbmVjcm9zaXMnO1xuICAgICAgYy5zY2FyUHJlc3N1cmUgPSAwO1xuICAgICAgYy53YXJuZWQgPSBmYWxzZTtcbiAgICAgIGMuaXNEaXZpZGVyID0gZmFsc2U7XG4gICAgICBjLmRpdmlzaW9uQ2hhcmdlID0gMDtcbiAgICAgIHRoaXMubmVjcm9zaXNDb3VudCArPSAxO1xuICAgICAgdGhpcy5zY29yZSA9IE1hdGgubWF4KDAsIHRoaXMuc2NvcmUgLSA2MCk7XG4gICAgICBldmVudHMucHVzaCh7IHR5cGU6ICduZWNyb3NpcycsIHJvdzogYy5yb3csIGNvbDogYy5jb2wsIGxvc3RUeXBlOiBpdGVtLmxvc3RUeXBlIH0pO1xuICAgIH1cblxuICAgIC8vIDQuIEhlcGF0b2N5dGUgcHJvbGlmZXJhdGlvbiAvIGRpdmlzaW9uIGludG8gYWRqYWNlbnQgZW1wdHkgdGlsZXNcbiAgICB0aGlzLnJlY29tcHV0ZUZpZWxkU3RhdGUoKTtcbiAgICBjb25zdCBuZXdEaXZpc2lvbnM6IEFycmF5PHsgZnJvbTogQ2VsbFN0YXRlOyB0bzogQ2VsbFN0YXRlIH0+ID0gW107XG4gICAgY29uc3QgY2xhaW1lZFRhcmdldHMgPSBuZXcgU2V0PHN0cmluZz4oKTtcblxuICAgIGZvciAoY29uc3Qgcm93IG9mIHRoaXMuZ3JpZCkge1xuICAgICAgZm9yIChjb25zdCBjIG9mIHJvdykge1xuICAgICAgICBpZiAoYy50eXBlICE9PSAnaGVwYXRvY3l0ZScgfHwgIWMudmFzY3VsYXJpemVkKSBjb250aW51ZTtcblxuICAgICAgICBjb25zdCBnYWluID0gKGMuaXNEaXZpZGVyID8gMSA6IDAuNSkgKiAoYy5ub3VyaXNoZWQgPyAyIDogMSk7XG4gICAgICAgIGMuZGl2aXNpb25DaGFyZ2UgKz0gZ2FpbjtcblxuICAgICAgICBpZiAoYy5kaXZpc2lvbkNoYXJnZSA+PSAyKSB7XG4gICAgICAgICAgY29uc3QgY2FuZGlkYXRlcyA9IHRoaXMuZ2V0T3J0aG9OZWlnaGJvcnMoYy5yb3csIGMuY29sKS5maWx0ZXIoXG4gICAgICAgICAgICAobmIpID0+IG5iLnR5cGUgPT09ICdlbXB0eScgJiYgIWNsYWltZWRUYXJnZXRzLmhhcyhgJHtuYi5yb3d9LCR7bmIuY29sfWApXG4gICAgICAgICAgKTtcbiAgICAgICAgICBpZiAoY2FuZGlkYXRlcy5sZW5ndGggPiAwKSB7XG4gICAgICAgICAgICAvLyBQcmlvcml0aXplIHZhc2N1bGFyaXplZCBvciBzY2FyLWFkamFjZW50IGVtcHR5IHRpbGVzIHRvIGhlbHAgc3Vycm91bmQgc2NhcnNcbiAgICAgICAgICAgIGNhbmRpZGF0ZXMuc29ydCgoYSwgYikgPT4ge1xuICAgICAgICAgICAgICBjb25zdCBhU2NvcmUgPVxuICAgICAgICAgICAgICAgIChhLnZhc2N1bGFyaXplZCA/IDMgOiAwKSArXG4gICAgICAgICAgICAgICAgKGEubm91cmlzaGVkID8gMiA6IDApICtcbiAgICAgICAgICAgICAgICB0aGlzLmdldE9ydGhvTmVpZ2hib3JzKGEucm93LCBhLmNvbCkuZmlsdGVyKCh4KSA9PiB4LnR5cGUgPT09ICdzY2FyJykubGVuZ3RoICogMiArXG4gICAgICAgICAgICAgICAgdGhpcy5uZXh0UmFuZCgpICogMC41O1xuICAgICAgICAgICAgICBjb25zdCBiU2NvcmUgPVxuICAgICAgICAgICAgICAgIChiLnZhc2N1bGFyaXplZCA/IDMgOiAwKSArXG4gICAgICAgICAgICAgICAgKGIubm91cmlzaGVkID8gMiA6IDApICtcbiAgICAgICAgICAgICAgICB0aGlzLmdldE9ydGhvTmVpZ2hib3JzKGIucm93LCBiLmNvbCkuZmlsdGVyKCh4KSA9PiB4LnR5cGUgPT09ICdzY2FyJykubGVuZ3RoICogMiArXG4gICAgICAgICAgICAgICAgdGhpcy5uZXh0UmFuZCgpICogMC41O1xuICAgICAgICAgICAgICByZXR1cm4gYlNjb3JlIC0gYVNjb3JlO1xuICAgICAgICAgICAgfSk7XG4gICAgICAgICAgICBjb25zdCB0YXJnZXQgPSBjYW5kaWRhdGVzWzBdO1xuICAgICAgICAgICAgY2xhaW1lZFRhcmdldHMuYWRkKGAke3RhcmdldC5yb3d9LCR7dGFyZ2V0LmNvbH1gKTtcbiAgICAgICAgICAgIG5ld0RpdmlzaW9ucy5wdXNoKHsgZnJvbTogYywgdG86IHRhcmdldCB9KTtcbiAgICAgICAgICAgIGMuZGl2aXNpb25DaGFyZ2UgPSAwO1xuICAgICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICBjLmRpdmlzaW9uQ2hhcmdlID0gMjtcbiAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG5cbiAgICBmb3IgKGNvbnN0IGQgb2YgbmV3RGl2aXNpb25zKSB7XG4gICAgICBkLnRvLnR5cGUgPSAnaGVwYXRvY3l0ZSc7XG4gICAgICBkLnRvLmlzRGl2aWRlciA9IGZhbHNlO1xuICAgICAgZC50by5kaXZpc2lvbkNoYXJnZSA9IDA7XG4gICAgICBkLnRvLnNjYXJQcmVzc3VyZSA9IDA7XG4gICAgICBkLnRvLndhcm5lZCA9IGZhbHNlO1xuICAgICAgdGhpcy5zY29yZSArPSAzMDtcbiAgICAgIGV2ZW50cy5wdXNoKHtcbiAgICAgICAgdHlwZTogJ2RpdmlkZWQnLFxuICAgICAgICBmcm9tUm93OiBkLmZyb20ucm93LFxuICAgICAgICBmcm9tQ29sOiBkLmZyb20uY29sLFxuICAgICAgICB0b1JvdzogZC50by5yb3csXG4gICAgICAgIHRvQ29sOiBkLnRvLmNvbCxcbiAgICAgIH0pO1xuICAgIH1cblxuICAgIC8vIDUuIENoZWNrIGlmIGFueSBzY2FyIHpvbmVzIGFyZSBub3cgc3Vycm91bmRlZC9jdXQgb2ZmIC0+IENsZWFyICYgdHJpZ2dlciByYXBpZCBkaXZpc2lvbiFcbiAgICB0aGlzLnJlY29tcHV0ZUZpZWxkU3RhdGUoKTtcbiAgICBldmVudHMucHVzaCguLi50aGlzLnJlc29sdmVDbGVhcmVkU2NhclpvbmVzKCkpO1xuXG4gICAgLy8gNi4gUmVjb21wdXRlIGZpZWxkICYgY3JpbXNvbiB3YXJuaW5nIHB1bHNlcyBmb3IgbmV4dCBjeWNsZVxuICAgIHRoaXMucmVjb21wdXRlRmllbGRTdGF0ZSgpO1xuICAgIGNvbnN0IHdhcm5lZENlbGxzID0gdGhpcy51cGRhdGVXYXJuaW5ncygpO1xuICAgIGlmICh3YXJuZWRDZWxscy5sZW5ndGggPiAwKSB7XG4gICAgICBldmVudHMucHVzaCh7IHR5cGU6ICd3YXJuZWQnLCBjZWxsczogd2FybmVkQ2VsbHMgfSk7XG4gICAgfVxuXG4gICAgLy8gNy4gV2luIC8gTG9zcyBjaGVja1xuICAgIGV2ZW50cy5wdXNoKC4uLnRoaXMuY2hlY2tXaW5Mb3NzKCkpO1xuICAgIHJldHVybiBldmVudHM7XG4gIH1cblxuICBwdWJsaWMgZ2V0T3J0aG9OZWlnaGJvcnMocm93OiBudW1iZXIsIGNvbDogbnVtYmVyKTogQ2VsbFN0YXRlW10ge1xuICAgIGNvbnN0IG91dDogQ2VsbFN0YXRlW10gPSBbXTtcbiAgICBmb3IgKGNvbnN0IFtkciwgZGNdIG9mIE9SVEhPX0RJUlMpIHtcbiAgICAgIGNvbnN0IG5yID0gcm93ICsgZHI7XG4gICAgICBjb25zdCBuYyA9IGNvbCArIGRjO1xuICAgICAgaWYgKHRoaXMuaW5Cb3VuZHMobnIsIG5jKSkge1xuICAgICAgICBvdXQucHVzaCh0aGlzLmdyaWRbbnJdW25jXSk7XG4gICAgICB9XG4gICAgfVxuICAgIHJldHVybiBvdXQ7XG4gIH1cblxuICBwdWJsaWMgZ2V0UmFkaXVzTmVpZ2hib3JzKHJvdzogbnVtYmVyLCBjb2w6IG51bWJlciwgcmFkaXVzOiBudW1iZXIpOiBDZWxsU3RhdGVbXSB7XG4gICAgY29uc3Qgb3V0OiBDZWxsU3RhdGVbXSA9IFtdO1xuICAgIGZvciAobGV0IGRyID0gLXJhZGl1czsgZHIgPD0gcmFkaXVzOyBkcisrKSB7XG4gICAgICBmb3IgKGxldCBkYyA9IC1yYWRpdXM7IGRjIDw9IHJhZGl1czsgZGMrKykge1xuICAgICAgICBpZiAoZHIgPT09IDAgJiYgZGMgPT09IDApIGNvbnRpbnVlO1xuICAgICAgICBjb25zdCBuciA9IHJvdyArIGRyO1xuICAgICAgICBjb25zdCBuYyA9IGNvbCArIGRjO1xuICAgICAgICBpZiAodGhpcy5pbkJvdW5kcyhuciwgbmMpKSB7XG4gICAgICAgICAgb3V0LnB1c2godGhpcy5ncmlkW25yXVtuY10pO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuICAgIHJldHVybiBvdXQ7XG4gIH1cblxuICBwdWJsaWMgcmVjb21wdXRlRmllbGRTdGF0ZSgpOiB2b2lkIHtcbiAgICBjb25zdCBuID0gdGhpcy5zZWN0b3IuZ3JpZFNpemU7XG4gICAgZm9yIChsZXQgciA9IDA7IHIgPCBuOyByKyspIHtcbiAgICAgIGZvciAobGV0IGMgPSAwOyBjIDwgbjsgYysrKSB7XG4gICAgICAgIGNvbnN0IGNlbGwgPSB0aGlzLmdyaWRbcl1bY107XG4gICAgICAgIGNlbGwudmVzc2VsQ29ubmVjdGVkID0gZmFsc2U7XG4gICAgICAgIGNlbGwudmFzY3VsYXJpemVkID0gZmFsc2U7XG4gICAgICAgIGNlbGwubm91cmlzaGVkID0gZmFsc2U7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gQkZTIGZyb20gYWxsIHZlc3NlbF9ub2RlIHJvb3RzIHRocm91Z2ggY29ubmVjdGVkIHZlc3NlbHNcbiAgICBjb25zdCBxdWV1ZTogQ2VsbFN0YXRlW10gPSBbXTtcbiAgICBmb3IgKGxldCByID0gMDsgciA8IG47IHIrKykge1xuICAgICAgZm9yIChsZXQgYyA9IDA7IGMgPCBuOyBjKyspIHtcbiAgICAgICAgY29uc3QgY2VsbCA9IHRoaXMuZ3JpZFtyXVtjXTtcbiAgICAgICAgaWYgKGNlbGwudHlwZSA9PT0gJ3Zlc3NlbF9ub2RlJykge1xuICAgICAgICAgIGNlbGwudmVzc2VsQ29ubmVjdGVkID0gdHJ1ZTtcbiAgICAgICAgICBxdWV1ZS5wdXNoKGNlbGwpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuXG4gICAgd2hpbGUgKHF1ZXVlLmxlbmd0aCA+IDApIHtcbiAgICAgIGNvbnN0IGN1ciA9IHF1ZXVlLnNoaWZ0KCkhO1xuICAgICAgZm9yIChjb25zdCBuYiBvZiB0aGlzLmdldE9ydGhvTmVpZ2hib3JzKGN1ci5yb3csIGN1ci5jb2wpKSB7XG4gICAgICAgIGlmICgobmIudHlwZSA9PT0gJ3Zlc3NlbCcgfHwgbmIudHlwZSA9PT0gJ3Zlc3NlbF9ub2RlJykgJiYgIW5iLnZlc3NlbENvbm5lY3RlZCkge1xuICAgICAgICAgIG5iLnZlc3NlbENvbm5lY3RlZCA9IHRydWU7XG4gICAgICAgICAgcXVldWUucHVzaChuYik7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBWYXNjdWxhcml6ZWQ6IGFueSBjZWxsIHRoYXQgaXMgYSBjb25uZWN0ZWQgdmVzc2VsL25vZGUgT1Igb3J0aG9nb25hbGx5IGFkamFjZW50IHRvIG9uZVxuICAgIGZvciAobGV0IHIgPSAwOyByIDwgbjsgcisrKSB7XG4gICAgICBmb3IgKGxldCBjID0gMDsgYyA8IG47IGMrKykge1xuICAgICAgICBjb25zdCBjZWxsID0gdGhpcy5ncmlkW3JdW2NdO1xuICAgICAgICBpZiAoY2VsbC52ZXNzZWxDb25uZWN0ZWQpIHtcbiAgICAgICAgICBjZWxsLnZhc2N1bGFyaXplZCA9IHRydWU7XG4gICAgICAgICAgZm9yIChjb25zdCBuYiBvZiB0aGlzLmdldE9ydGhvTmVpZ2hib3JzKHIsIGMpKSB7XG4gICAgICAgICAgICBuYi52YXNjdWxhcml6ZWQgPSB0cnVlO1xuICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cblxuICAgIC8vIE5vdXJpc2hlZDogd2l0aGluIDN4MyBDaGVieXNoZXYgcmFkaXVzIG9mIGEgbnV0cmllbnQgdGlsZVxuICAgIGZvciAobGV0IHIgPSAwOyByIDwgbjsgcisrKSB7XG4gICAgICBmb3IgKGxldCBjID0gMDsgYyA8IG47IGMrKykge1xuICAgICAgICBjb25zdCBjZWxsID0gdGhpcy5ncmlkW3JdW2NdO1xuICAgICAgICBpZiAoY2VsbC50eXBlID09PSAnbnV0cmllbnQnKSB7XG4gICAgICAgICAgY2VsbC5ub3VyaXNoZWQgPSB0cnVlO1xuICAgICAgICAgIGZvciAoY29uc3QgbmIgb2YgdGhpcy5nZXRSYWRpdXNOZWlnaGJvcnMociwgYywgMSkpIHtcbiAgICAgICAgICAgIG5iLm5vdXJpc2hlZCA9IHRydWU7XG4gICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHVibGljIGdldFNjYXJab25lcygpOiBTY2FyWm9uZUluZm9bXSB7XG4gICAgY29uc3QgbiA9IHRoaXMuc2VjdG9yLmdyaWRTaXplO1xuICAgIGNvbnN0IHZpc2l0ZWQgPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgICBjb25zdCB6b25lczogU2NhclpvbmVJbmZvW10gPSBbXTtcblxuICAgIGZvciAobGV0IHIgPSAwOyByIDwgbjsgcisrKSB7XG4gICAgICBmb3IgKGxldCBjID0gMDsgYyA8IG47IGMrKykge1xuICAgICAgICBpZiAodGhpcy5ncmlkW3JdW2NdLnR5cGUgIT09ICdzY2FyJykgY29udGludWU7XG4gICAgICAgIGNvbnN0IGtleSA9IGAke3J9LCR7Y31gO1xuICAgICAgICBpZiAodmlzaXRlZC5oYXMoa2V5KSkgY29udGludWU7XG5cbiAgICAgICAgY29uc3QgY2VsbHM6IEFycmF5PHsgcm93OiBudW1iZXI7IGNvbDogbnVtYmVyIH0+ID0gW107XG4gICAgICAgIGNvbnN0IHN0YWNrOiBDZWxsU3RhdGVbXSA9IFt0aGlzLmdyaWRbcl1bY11dO1xuICAgICAgICB2aXNpdGVkLmFkZChrZXkpO1xuXG4gICAgICAgIHdoaWxlIChzdGFjay5sZW5ndGggPiAwKSB7XG4gICAgICAgICAgY29uc3QgY3VyID0gc3RhY2sucG9wKCkhO1xuICAgICAgICAgIGNlbGxzLnB1c2goeyByb3c6IGN1ci5yb3csIGNvbDogY3VyLmNvbCB9KTtcbiAgICAgICAgICBmb3IgKGNvbnN0IG5iIG9mIHRoaXMuZ2V0T3J0aG9OZWlnaGJvcnMoY3VyLnJvdywgY3VyLmNvbCkpIHtcbiAgICAgICAgICAgIGNvbnN0IG5rID0gYCR7bmIucm93fSwke25iLmNvbH1gO1xuICAgICAgICAgICAgaWYgKG5iLnR5cGUgPT09ICdzY2FyJyAmJiAhdmlzaXRlZC5oYXMobmspKSB7XG4gICAgICAgICAgICAgIHZpc2l0ZWQuYWRkKG5rKTtcbiAgICAgICAgICAgICAgc3RhY2sucHVzaChuYik7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfVxuICAgICAgICB9XG5cbiAgICAgICAgLy8gSW5zcGVjdCBwZXJpbWV0ZXIgb2YgdGhpcyBzY2FyIHpvbmVcbiAgICAgICAgY29uc3QgcGVyaW1ldGVyU2V0ID0gbmV3IFNldDxzdHJpbmc+KCk7XG4gICAgICAgIGxldCBvcGVuTmVpZ2hib3JzID0gMDtcbiAgICAgICAgbGV0IGhlYWx0aHlOZWlnaGJvcnMgPSAwO1xuICAgICAgICBsZXQgdmFzY3VsYXJpemVkTmVpZ2hib3JzID0gMDtcblxuICAgICAgICBmb3IgKGNvbnN0IHNjIG9mIGNlbGxzKSB7XG4gICAgICAgICAgZm9yIChjb25zdCBuYiBvZiB0aGlzLmdldE9ydGhvTmVpZ2hib3JzKHNjLnJvdywgc2MuY29sKSkge1xuICAgICAgICAgICAgaWYgKG5iLnR5cGUgPT09ICdzY2FyJyB8fCBuYi50eXBlID09PSAnbmVjcm9zaXMnKSBjb250aW51ZTtcbiAgICAgICAgICAgIGNvbnN0IHBrID0gYCR7bmIucm93fSwke25iLmNvbH1gO1xuICAgICAgICAgICAgaWYgKHBlcmltZXRlclNldC5oYXMocGspKSBjb250aW51ZTtcbiAgICAgICAgICAgIHBlcmltZXRlclNldC5hZGQocGspO1xuXG4gICAgICAgICAgICBpZiAobmIudHlwZSA9PT0gJ2VtcHR5Jykge1xuICAgICAgICAgICAgICBvcGVuTmVpZ2hib3JzKys7XG4gICAgICAgICAgICB9IGVsc2UgaWYgKHRoaXMuaXNIZWFsdGh5VHlwZShuYi50eXBlKSkge1xuICAgICAgICAgICAgICBoZWFsdGh5TmVpZ2hib3JzKys7XG4gICAgICAgICAgICAgIGlmIChuYi52YXNjdWxhcml6ZWQpIHZhc2N1bGFyaXplZE5laWdoYm9ycysrO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH1cbiAgICAgICAgfVxuXG4gICAgICAgIGNvbnN0IHRvdGFsQm9yZGVyID0gb3Blbk5laWdoYm9ycyArIGhlYWx0aHlOZWlnaGJvcnM7XG4gICAgICAgIGNvbnN0IGNvbnRhaW5tZW50UmF0aW8gPSB0b3RhbEJvcmRlciA+IDAgPyBoZWFsdGh5TmVpZ2hib3JzIC8gdG90YWxCb3JkZXIgOiAxO1xuXG4gICAgICAgIHpvbmVzLnB1c2goe1xuICAgICAgICAgIGNlbGxzLFxuICAgICAgICAgIG9wZW5OZWlnaGJvcnMsXG4gICAgICAgICAgaGVhbHRoeU5laWdoYm9ycyxcbiAgICAgICAgICB2YXNjdWxhcml6ZWROZWlnaGJvcnMsXG4gICAgICAgICAgY29udGFpbm1lbnRSYXRpbyxcbiAgICAgICAgfSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgcmV0dXJuIHpvbmVzO1xuICB9XG5cbiAgcHJpdmF0ZSByZXNvbHZlQ2xlYXJlZFNjYXJab25lcygpOiBTaW1FdmVudFtdIHtcbiAgICBjb25zdCBldmVudHM6IFNpbUV2ZW50W10gPSBbXTtcbiAgICBjb25zdCB6b25lcyA9IHRoaXMuZ2V0U2NhclpvbmVzKCk7XG5cbiAgICBmb3IgKGNvbnN0IHpvbmUgb2Ygem9uZXMpIHtcbiAgICAgIC8vIFN1cnJvdW5kZWQgLyBjdXQgb2ZmOiBubyBvcGVuIGVtcHR5IHRpbGVzIGxlZnQgYXJvdW5kIHRoZSBzY2FyIHpvbmUsXG4gICAgICAvLyBhbmQgYXQgbGVhc3QgMiBib3JkZXJpbmcgaGVhbHRoeSB0aWxlcyAod2l0aCBhdCBsZWFzdCAxIHZhc2N1bGFyaXplZClcbiAgICAgIGlmICh6b25lLm9wZW5OZWlnaGJvcnMgPT09IDAgJiYgem9uZS5oZWFsdGh5TmVpZ2hib3JzID49IDIgJiYgem9uZS52YXNjdWxhcml6ZWROZWlnaGJvcnMgPj0gMSkge1xuICAgICAgICBjb25zdCBkaXZpZGVkQ2VsbHM6IEFycmF5PHsgcm93OiBudW1iZXI7IGNvbDogbnVtYmVyIH0+ID0gW107XG5cbiAgICAgICAgZm9yIChjb25zdCBzYyBvZiB6b25lLmNlbGxzKSB7XG4gICAgICAgICAgY29uc3QgY2VsbCA9IHRoaXMuZ3JpZFtzYy5yb3ddW3NjLmNvbF07XG4gICAgICAgICAgY2VsbC50eXBlID0gJ2hlcGF0b2N5dGUnO1xuICAgICAgICAgIGNlbGwuaXNEaXZpZGVyID0gdHJ1ZTtcbiAgICAgICAgICBjZWxsLmRpdmlzaW9uQ2hhcmdlID0gMTtcbiAgICAgICAgICBjZWxsLnNjYXJQcmVzc3VyZSA9IDA7XG4gICAgICAgICAgY2VsbC53YXJuZWQgPSBmYWxzZTtcbiAgICAgICAgfVxuXG4gICAgICAgIC8vIFJhcGlkIGNlbGwgZGl2aXNpb24gYWNyb3NzIGFkamFjZW50IGVtcHR5IHRpbGVzIGFyb3VuZCB0aGUgY2xlYXJlZCB6b25lXG4gICAgICAgIGZvciAoY29uc3Qgc2Mgb2Ygem9uZS5jZWxscykge1xuICAgICAgICAgIGZvciAoY29uc3QgbmIgb2YgdGhpcy5nZXRPcnRob05laWdoYm9ycyhzYy5yb3csIHNjLmNvbCkpIHtcbiAgICAgICAgICAgIGlmIChuYi50eXBlID09PSAnZW1wdHknKSB7XG4gICAgICAgICAgICAgIG5iLnR5cGUgPSAnaGVwYXRvY3l0ZSc7XG4gICAgICAgICAgICAgIG5iLmlzRGl2aWRlciA9IGZhbHNlO1xuICAgICAgICAgICAgICBuYi5kaXZpc2lvbkNoYXJnZSA9IDA7XG4gICAgICAgICAgICAgIG5iLnNjYXJQcmVzc3VyZSA9IDA7XG4gICAgICAgICAgICAgIG5iLndhcm5lZCA9IGZhbHNlO1xuICAgICAgICAgICAgICBkaXZpZGVkQ2VsbHMucHVzaCh7IHJvdzogbmIucm93LCBjb2w6IG5iLmNvbCB9KTtcbiAgICAgICAgICAgIH0gZWxzZSBpZiAodGhpcy5pc0hlYWx0aHlUeXBlKG5iLnR5cGUpKSB7XG4gICAgICAgICAgICAgIG5iLnNjYXJQcmVzc3VyZSA9IDA7XG4gICAgICAgICAgICAgIG5iLndhcm5lZCA9IGZhbHNlO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH1cbiAgICAgICAgfVxuXG4gICAgICAgIGNvbnN0IGJvbnVzVG9rZW5zID0gTWF0aC5taW4oOCwgMyArIHpvbmUuY2VsbHMubGVuZ3RoKTtcbiAgICAgICAgdGhpcy50b2tlbnMgPSBNYXRoLm1pbigzMCwgdGhpcy50b2tlbnMgKyBib251c1Rva2Vucyk7XG4gICAgICAgIHRoaXMuc2NhcnNDbGVhcmVkICs9IDE7XG4gICAgICAgIHRoaXMuc2NvcmUgKz0gMTUwICsgem9uZS5jZWxscy5sZW5ndGggKiA2MDtcblxuICAgICAgICBldmVudHMucHVzaCh7XG4gICAgICAgICAgdHlwZTogJ3NjYXJfY2xlYXJlZCcsXG4gICAgICAgICAgY2VsbHM6IHpvbmUuY2VsbHMsXG4gICAgICAgICAgYm9udXNUb2tlbnMsXG4gICAgICAgICAgZGl2aWRlZENlbGxzLFxuICAgICAgICB9KTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICByZXR1cm4gZXZlbnRzO1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVXYXJuaW5ncygpOiBBcnJheTx7IHJvdzogbnVtYmVyOyBjb2w6IG51bWJlciB9PiB7XG4gICAgY29uc3Qgd2FybmVkQ2VsbHM6IEFycmF5PHsgcm93OiBudW1iZXI7IGNvbDogbnVtYmVyIH0+ID0gW107XG4gICAgY29uc3QgbiA9IHRoaXMuc2VjdG9yLmdyaWRTaXplO1xuICAgIGZvciAobGV0IHIgPSAwOyByIDwgbjsgcisrKSB7XG4gICAgICBmb3IgKGxldCBjID0gMDsgYyA8IG47IGMrKykge1xuICAgICAgICBjb25zdCBjZWxsID0gdGhpcy5ncmlkW3JdW2NdO1xuICAgICAgICBpZiAoY2VsbC50eXBlID09PSAnc2NhcicgfHwgY2VsbC50eXBlID09PSAnbmVjcm9zaXMnIHx8IGNlbGwudHlwZSA9PT0gJ3Zlc3NlbF9ub2RlJykge1xuICAgICAgICAgIGNlbGwud2FybmVkID0gZmFsc2U7XG4gICAgICAgICAgY29udGludWU7XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgYWRqU2NhcnMgPSB0aGlzLmdldE9ydGhvTmVpZ2hib3JzKHIsIGMpLmZpbHRlcigobmIpID0+IG5iLnR5cGUgPT09ICdzY2FyJykubGVuZ3RoO1xuICAgICAgICAvLyBXYXJuIHdoZW4gc2NhclByZXNzdXJlID49IDEgYW5kIHN0aWxsIHRvdWNoaW5nIGFuIGFjdGl2ZSBzY2FyXG4gICAgICAgIGNlbGwud2FybmVkID0gYWRqU2NhcnMgPiAwICYmIGNlbGwuc2NhclByZXNzdXJlID49IDE7XG4gICAgICAgIGlmIChjZWxsLndhcm5lZCkge1xuICAgICAgICAgIHdhcm5lZENlbGxzLnB1c2goeyByb3c6IHIsIGNvbDogYyB9KTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cbiAgICByZXR1cm4gd2FybmVkQ2VsbHM7XG4gIH1cblxuICBwdWJsaWMgZ2V0TWV0cmljcygpOiB7XG4gICAgdG90YWxDZWxsczogbnVtYmVyO1xuICAgIGhlYWx0aHlWYXNjdWxhcml6ZWQ6IG51bWJlcjtcbiAgICByZWdlblBjdDogbnVtYmVyO1xuICAgIHNjYXJDb3VudDogbnVtYmVyO1xuICAgIHNjYXJQY3Q6IG51bWJlcjtcbiAgICBuZWNyb3Npc0NvdW50OiBudW1iZXI7XG4gICAgd2FybmVkQ291bnQ6IG51bWJlcjtcbiAgfSB7XG4gICAgY29uc3QgbiA9IHRoaXMuc2VjdG9yLmdyaWRTaXplO1xuICAgIGNvbnN0IHRvdGFsQ2VsbHMgPSBuICogbjtcbiAgICBsZXQgaGVhbHRoeVZhc2N1bGFyaXplZCA9IDA7XG4gICAgbGV0IHNjYXJDb3VudCA9IDA7XG4gICAgbGV0IG5lY3Jvc2lzQ291bnQgPSAwO1xuICAgIGxldCB3YXJuZWRDb3VudCA9IDA7XG5cbiAgICBmb3IgKGxldCByID0gMDsgciA8IG47IHIrKykge1xuICAgICAgZm9yIChsZXQgYyA9IDA7IGMgPCBuOyBjKyspIHtcbiAgICAgICAgY29uc3QgY2VsbCA9IHRoaXMuZ3JpZFtyXVtjXTtcbiAgICAgICAgaWYgKHRoaXMuaXNIZWFsdGh5VHlwZShjZWxsLnR5cGUpICYmIGNlbGwudmFzY3VsYXJpemVkKSB7XG4gICAgICAgICAgaGVhbHRoeVZhc2N1bGFyaXplZCsrO1xuICAgICAgICB9IGVsc2UgaWYgKGNlbGwudHlwZSA9PT0gJ3NjYXInKSB7XG4gICAgICAgICAgc2NhckNvdW50Kys7XG4gICAgICAgIH0gZWxzZSBpZiAoY2VsbC50eXBlID09PSAnbmVjcm9zaXMnKSB7XG4gICAgICAgICAgbmVjcm9zaXNDb3VudCsrO1xuICAgICAgICB9XG4gICAgICAgIGlmIChjZWxsLndhcm5lZCkgd2FybmVkQ291bnQrKztcbiAgICAgIH1cbiAgICB9XG5cbiAgICBjb25zdCByZWdlblBjdCA9IE1hdGgucm91bmQoKGhlYWx0aHlWYXNjdWxhcml6ZWQgLyB0b3RhbENlbGxzKSAqIDEwMCk7XG4gICAgY29uc3Qgc2NhclBjdCA9IE1hdGgucm91bmQoKChzY2FyQ291bnQgKyBuZWNyb3Npc0NvdW50KSAvIHRvdGFsQ2VsbHMpICogMTAwKTtcblxuICAgIHJldHVybiB7XG4gICAgICB0b3RhbENlbGxzLFxuICAgICAgaGVhbHRoeVZhc2N1bGFyaXplZCxcbiAgICAgIHJlZ2VuUGN0LFxuICAgICAgc2NhckNvdW50LFxuICAgICAgc2NhclBjdCxcbiAgICAgIG5lY3Jvc2lzQ291bnQsXG4gICAgICB3YXJuZWRDb3VudCxcbiAgICB9O1xuICB9XG5cbiAgcHJpdmF0ZSBjaGVja1dpbkxvc3MoKTogU2ltRXZlbnRbXSB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybiBbXTtcbiAgICBjb25zdCBtID0gdGhpcy5nZXRNZXRyaWNzKCk7XG5cbiAgICBpZiAobS5yZWdlblBjdCA+PSB0aGlzLnNlY3Rvci50YXJnZXRSZWdlblBjdCkge1xuICAgICAgdGhpcy5zY3JlZW4gPSAndmljdG9yeSc7XG4gICAgICB0aGlzLnNjb3JlICs9IDUwMCArIHRoaXMudG9rZW5zICogMTU7XG4gICAgICByZXR1cm4gW3sgdHlwZTogJ3dpbicsIHJlZ2VuUGN0OiBtLnJlZ2VuUGN0LCBzY29yZTogdGhpcy5zY29yZSB9XTtcbiAgICB9XG5cbiAgICBpZiAodGhpcy5uZWNyb3Npc0NvdW50ID49IHRoaXMuc2VjdG9yLm1heE5lY3Jvc2lzKSB7XG4gICAgICB0aGlzLnNjcmVlbiA9ICdnYW1lb3Zlcic7XG4gICAgICB0aGlzLmxvc2VSZWFzb24gPSBgQ3JpdGljYWwgdGlzc3VlIG5lY3Jvc2lzICgke3RoaXMubmVjcm9zaXNDb3VudH0vJHt0aGlzLnNlY3Rvci5tYXhOZWNyb3Npc30pIGNvbGxhcHNlZCBzZWN0b3IgdmlhYmlsaXR5LmA7XG4gICAgICByZXR1cm4gW3sgdHlwZTogJ2xvc2UnLCByZWFzb246IHRoaXMubG9zZVJlYXNvbiB9XTtcbiAgICB9XG5cbiAgICAvLyBJZiBuZWNyb3RpYyArIHNjYXIgdGlsZXMgZXhjZWVkIGltcG9zc2libGUgdGhyZXNob2xkICg+PSA1NSUgb3IgbWF4IHBvc3NpYmxlIHJlZ2VuIDwgdGFyZ2V0KVxuICAgIGNvbnN0IG1heFBvc3NpYmxlSGVhbHRoeSA9IG0udG90YWxDZWxscyAtIG0ubmVjcm9zaXNDb3VudDtcbiAgICBpZiAoKG1heFBvc3NpYmxlSGVhbHRoeSAvIG0udG90YWxDZWxscykgKiAxMDAgPCB0aGlzLnNlY3Rvci50YXJnZXRSZWdlblBjdCkge1xuICAgICAgdGhpcy5zY3JlZW4gPSAnZ2FtZW92ZXInO1xuICAgICAgdGhpcy5sb3NlUmVhc29uID0gJ0lycmV2ZXJzaWJsZSBuZWNyb3NpcyByZWR1Y2VkIHJlbWFpbmluZyB2aWFibGUgdGlzc3VlIGJlbG93IHRhcmdldCByZWdlbmVyYXRpb24uJztcbiAgICAgIHJldHVybiBbeyB0eXBlOiAnbG9zZScsIHJlYXNvbjogdGhpcy5sb3NlUmVhc29uIH1dO1xuICAgIH1cblxuICAgIGlmIChtLnNjYXJQY3QgPj0gNTUpIHtcbiAgICAgIHRoaXMuc2NyZWVuID0gJ2dhbWVvdmVyJztcbiAgICAgIHRoaXMubG9zZVJlYXNvbiA9ICdJbmZsYW1tYXRvcnkgZmlicm9zaXMgb3ZlcnRvb2sgdGhlIGhlcGF0aWMgc2VjdG9yLic7XG4gICAgICByZXR1cm4gW3sgdHlwZTogJ2xvc2UnLCByZWFzb246IHRoaXMubG9zZVJlYXNvbiB9XTtcbiAgICB9XG5cbiAgICByZXR1cm4gW107XG4gIH1cblxuICBwdWJsaWMgZ2V0U25hcHNob3QoKTogR2FtZVN0YXRlU25hcHNob3Qge1xuICAgIGNvbnN0IG0gPSB0aGlzLmdldE1ldHJpY3MoKTtcbiAgICByZXR1cm4ge1xuICAgICAgc2NyZWVuOiB0aGlzLnNjcmVlbixcbiAgICAgIHNjb3JlOiB0aGlzLnNjb3JlLFxuICAgICAgbGl2ZXM6IE1hdGgubWF4KDAsIHRoaXMuc2VjdG9yLm1heE5lY3Jvc2lzIC0gdGhpcy5uZWNyb3Npc0NvdW50KSxcbiAgICAgIHRva2VuczogdGhpcy50b2tlbnMsXG4gICAgICByZWdlblBjdDogbS5yZWdlblBjdCxcbiAgICAgIHRhcmdldFJlZ2VuUGN0OiB0aGlzLnNlY3Rvci50YXJnZXRSZWdlblBjdCxcbiAgICAgIHNjYXJQY3Q6IG0uc2NhclBjdCxcbiAgICAgIG5lY3Jvc2lzQ291bnQ6IHRoaXMubmVjcm9zaXNDb3VudCxcbiAgICAgIG1heE5lY3Jvc2lzOiB0aGlzLnNlY3Rvci5tYXhOZWNyb3NpcyxcbiAgICAgIHNjYXJzQ2xlYXJlZDogdGhpcy5zY2Fyc0NsZWFyZWQsXG4gICAgICB3YXJuZWRDb3VudDogbS53YXJuZWRDb3VudCxcbiAgICAgIHNlY3RvckluZGV4OiB0aGlzLnNlY3RvckluZGV4LFxuICAgICAgc2VjdG9yTmFtZTogdGhpcy5zZWN0b3IubmFtZSxcbiAgICAgIGN5Y2xlQ291bnQ6IHRoaXMuY3ljbGVDb3VudCxcbiAgICAgIGN5Y2xlUHJvZ3Jlc3M6IE1hdGgubWluKDEsIHRoaXMuY3ljbGVUaW1lciAvIHRoaXMuc2VjdG9yLmN5Y2xlRHVyYXRpb25TZWMpLFxuICAgICAgc2VsZWN0ZWRUb29sOiB0aGlzLnNlbGVjdGVkVG9vbCxcbiAgICAgIHBsYXllcjoge1xuICAgICAgICB0b2tlbnM6IHRoaXMudG9rZW5zLFxuICAgICAgICBzZWxlY3RlZFRvb2w6IHRoaXMuc2VsZWN0ZWRUb29sLFxuICAgICAgICBzZWN0b3JJbmRleDogdGhpcy5zZWN0b3JJbmRleCxcbiAgICAgIH0sXG4gICAgfTtcbiAgfVxufVxuIiwgImltcG9ydCB7IFNFQ1RPUlMgfSBmcm9tICcuL2xldmVscyc7XG5pbXBvcnQgeyBHYW1lU3RhdGVTbmFwc2hvdCwgVE9PTF9DT1NUUywgVE9PTF9ISU5UUywgVG9vbFR5cGUgfSBmcm9tICcuL3R5cGVzJztcblxuZXhwb3J0IGludGVyZmFjZSBIdWRDYWxsYmFja3Mge1xuICBvblN0YXJ0U2VjdG9yOiAoc2VjdG9ySW5kZXg6IG51bWJlcikgPT4gdm9pZDtcbiAgb25TZWxlY3RUb29sOiAodG9vbDogVG9vbFR5cGUpID0+IHZvaWQ7XG4gIG9uU3RlcEN5Y2xlOiAoKSA9PiB2b2lkO1xuICBvblJlc3RhcnQ6ICgpID0+IHZvaWQ7XG4gIG9uVG9nZ2xlTXV0ZTogKCkgPT4gYm9vbGVhbjtcbn1cblxuZXhwb3J0IGNsYXNzIEh1ZENvbnRyb2xsZXIge1xuICBwcml2YXRlIGNhbGxiYWNrczogSHVkQ2FsbGJhY2tzO1xuICBwcml2YXRlIHNlbGVjdGVkVGl0bGVTZWN0b3IgPSAwO1xuICBwcml2YXRlIGFsZXJ0VGltZXI6IG51bWJlciB8IG51bGwgPSBudWxsO1xuXG4gIHByaXZhdGUgaHVkVG9wID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC10b3AnKSE7XG4gIHByaXZhdGUgaHVkQm90dG9tID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1ib3R0b20nKSE7XG4gIHByaXZhdGUgaHVkQWxlcnQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWFsZXJ0JykhO1xuICBwcml2YXRlIG92ZXJsYXlUaXRsZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdvdmVybGF5LXRpdGxlJykhO1xuICBwcml2YXRlIG92ZXJsYXlFbmQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnb3ZlcmxheS1lbmQnKSE7XG5cbiAgcHJpdmF0ZSBlbFNlY3RvckxhYmVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1zZWN0b3ItbGFiZWwnKSE7XG4gIHByaXZhdGUgZWxTZWN0b3JOYW1lID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1zZWN0b3ItbmFtZScpITtcbiAgcHJpdmF0ZSBlbFRva2VucyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtdG9rZW5zJykhO1xuICBwcml2YXRlIGVsUmVnZW4gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXJlZ2VuJykhO1xuICBwcml2YXRlIGVsUmVnZW5GaWxsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1yZWdlbi1maWxsJykhO1xuICBwcml2YXRlIGVsUmVnZW5UYXJnZXQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXJlZ2VuLXRhcmdldCcpITtcbiAgcHJpdmF0ZSBlbFNjYXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXNjYXInKSE7XG4gIHByaXZhdGUgZWxOZWNyb3NpcyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtbmVjcm9zaXMnKSE7XG4gIHByaXZhdGUgZWxDeWNsZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtY3ljbGUnKSE7XG4gIHByaXZhdGUgZWxDeWNsZUZpbGwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWN5Y2xlLWZpbGwnKSE7XG4gIHByaXZhdGUgZWxUb29sSGludCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0b29sLWhpbnQnKSE7XG4gIHByaXZhdGUgYnRuTXV0ZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tbXV0ZScpITtcbiAgcHJpdmF0ZSBidG5TdGFydCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tc3RhcnQnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcblxuICBwcml2YXRlIGVsRW5kS2lja2VyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2VuZC1raWNrZXInKSE7XG4gIHByaXZhdGUgZWxFbmRUaXRsZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdlbmQtdGl0bGUnKSE7XG4gIHByaXZhdGUgZWxFbmREZXNjID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2VuZC1kZXNjJykhO1xuICBwcml2YXRlIGVsRW5kUmVnZW4gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZW5kLXJlZ2VuJykhO1xuICBwcml2YXRlIGVsRW5kQ2xlYXJlZCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdlbmQtY2xlYXJlZCcpITtcbiAgcHJpdmF0ZSBlbEVuZFNjb3JlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2VuZC1zY29yZScpITtcbiAgcHJpdmF0ZSBidG5OZXh0U2VjdG9yID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1uZXh0LXNlY3RvcicpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGJ0blJldHJ5RW5kID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1yZXRyeS1lbmQnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcblxuICBwcml2YXRlIHRvb2xCdXR0b25zOiBSZWNvcmQ8VG9vbFR5cGUsIEhUTUxCdXR0b25FbGVtZW50PjtcblxuICBjb25zdHJ1Y3RvcihjYWxsYmFja3M6IEh1ZENhbGxiYWNrcykge1xuICAgIHRoaXMuY2FsbGJhY2tzID0gY2FsbGJhY2tzO1xuICAgIHRoaXMudG9vbEJ1dHRvbnMgPSB7XG4gICAgICB2ZXNzZWw6IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0b29sLXZlc3NlbCcpIGFzIEhUTUxCdXR0b25FbGVtZW50LFxuICAgICAgbnV0cmllbnQ6IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0b29sLW51dHJpZW50JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQsXG4gICAgICBoZXBhdG9jeXRlOiBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndG9vbC1oZXBhdG9jeXRlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQsXG4gICAgfTtcblxuICAgIHRoaXMuYnVpbGRTZWN0b3JQaWxscygpO1xuICAgIHRoaXMuYmluZEV2ZW50cygpO1xuICB9XG5cbiAgcHJpdmF0ZSBidWlsZFNlY3RvclBpbGxzKCk6IHZvaWQge1xuICAgIGNvbnN0IGNvbnRhaW5lciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0aXRsZS1zZWN0b3ItcGlsbHMnKSE7XG4gICAgY29udGFpbmVyLmlubmVySFRNTCA9ICcnO1xuICAgIFNFQ1RPUlMuZm9yRWFjaCgoc2VjLCBpZHgpID0+IHtcbiAgICAgIGNvbnN0IGJ0biA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2J1dHRvbicpO1xuICAgICAgYnRuLnR5cGUgPSAnYnV0dG9uJztcbiAgICAgIGJ0bi5jbGFzc05hbWUgPSBgc2VjdG9yLXBpbGwke2lkeCA9PT0gdGhpcy5zZWxlY3RlZFRpdGxlU2VjdG9yID8gJyBzZWxlY3RlZCcgOiAnJ31gO1xuICAgICAgYnRuLnRleHRDb250ZW50ID0gYCR7aWR4ICsgMX0uICR7c2VjLm5hbWV9YDtcbiAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsIChlKSA9PiB7XG4gICAgICAgIGUuc3RvcFByb3BhZ2F0aW9uKCk7XG4gICAgICAgIHRoaXMuc2VsZWN0ZWRUaXRsZVNlY3RvciA9IGlkeDtcbiAgICAgICAgQXJyYXkuZnJvbShjb250YWluZXIuY2hpbGRyZW4pLmZvckVhY2goKGVsLCBpKSA9PiB7XG4gICAgICAgICAgZWwuY2xhc3NMaXN0LnRvZ2dsZSgnc2VsZWN0ZWQnLCBpID09PSBpZHgpO1xuICAgICAgICB9KTtcbiAgICAgIH0pO1xuICAgICAgY29udGFpbmVyLmFwcGVuZENoaWxkKGJ0bik7XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIGJpbmRFdmVudHMoKTogdm9pZCB7XG4gICAgdGhpcy5idG5TdGFydC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuY2FsbGJhY2tzLm9uU3RhcnRTZWN0b3IodGhpcy5zZWxlY3RlZFRpdGxlU2VjdG9yKTtcbiAgICB9KTtcblxuICAgIChbJ3Zlc3NlbCcsICdudXRyaWVudCcsICdoZXBhdG9jeXRlJ10gYXMgVG9vbFR5cGVbXSkuZm9yRWFjaCgodG9vbCkgPT4ge1xuICAgICAgdGhpcy50b29sQnV0dG9uc1t0b29sXS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgdGhpcy5jYWxsYmFja3Mub25TZWxlY3RUb29sKHRvb2wpO1xuICAgICAgfSk7XG4gICAgfSk7XG5cbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXN0ZXAnKSEuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmNhbGxiYWNrcy5vblN0ZXBDeWNsZSgpO1xuICAgIH0pO1xuXG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1yZXN0YXJ0JykhLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5jYWxsYmFja3Mub25SZXN0YXJ0KCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0bk11dGUuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBjb25zdCBtdXRlZCA9IHRoaXMuY2FsbGJhY2tzLm9uVG9nZ2xlTXV0ZSgpO1xuICAgICAgdGhpcy5zZXRNdXRlTGFiZWwobXV0ZWQpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5OZXh0U2VjdG9yLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgY29uc3QgbmV4dElkeCA9ICh0aGlzLmxhc3RTZWN0b3JJbmRleCArIDEpICUgU0VDVE9SUy5sZW5ndGg7XG4gICAgICB0aGlzLmNhbGxiYWNrcy5vblN0YXJ0U2VjdG9yKG5leHRJZHgpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5SZXRyeUVuZC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuY2FsbGJhY2tzLm9uUmVzdGFydCgpO1xuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBsYXN0U2VjdG9ySW5kZXggPSAwO1xuXG4gIHB1YmxpYyBzZXRSZWFkeShyZWFkeTogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMuYnRuU3RhcnQuZGlzYWJsZWQgPSAhcmVhZHk7XG4gIH1cblxuICBwdWJsaWMgc2V0TXV0ZUxhYmVsKG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy5idG5NdXRlLnRleHRDb250ZW50ID0gbXV0ZWQgPyAnTVVURUQnIDogJ1NGWCBPTic7XG4gIH1cblxuICBwdWJsaWMgc2hvd0FsZXJ0KG1lc3NhZ2U6IHN0cmluZywgdG9uZTogJ3dhcm4nIHwgJ2dvb2QnID0gJ3dhcm4nLCBkdXJhdGlvbk1zID0gMjQwMCk6IHZvaWQge1xuICAgIHRoaXMuaHVkQWxlcnQudGV4dENvbnRlbnQgPSBtZXNzYWdlO1xuICAgIHRoaXMuaHVkQWxlcnQuY2xhc3NMaXN0LnRvZ2dsZSgnZ29vZCcsIHRvbmUgPT09ICdnb29kJyk7XG4gICAgdGhpcy5odWRBbGVydC5jbGFzc0xpc3QuYWRkKCd2aXNpYmxlJyk7XG4gICAgaWYgKHRoaXMuYWxlcnRUaW1lciAhPT0gbnVsbCkge1xuICAgICAgd2luZG93LmNsZWFyVGltZW91dCh0aGlzLmFsZXJ0VGltZXIpO1xuICAgIH1cbiAgICB0aGlzLmFsZXJ0VGltZXIgPSB3aW5kb3cuc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICB0aGlzLmh1ZEFsZXJ0LmNsYXNzTGlzdC5yZW1vdmUoJ3Zpc2libGUnKTtcbiAgICAgIHRoaXMuYWxlcnRUaW1lciA9IG51bGw7XG4gICAgfSwgZHVyYXRpb25Ncyk7XG4gIH1cblxuICBwdWJsaWMgc3luYyhzbmFwOiBHYW1lU3RhdGVTbmFwc2hvdCwgbG9zZVJlYXNvbiA9ICcnKTogdm9pZCB7XG4gICAgdGhpcy5sYXN0U2VjdG9ySW5kZXggPSBzbmFwLnNlY3RvckluZGV4O1xuICAgIGNvbnN0IHNlYyA9IFNFQ1RPUlNbc25hcC5zZWN0b3JJbmRleF0gPz8gU0VDVE9SU1swXTtcblxuICAgIGNvbnN0IGlzVGl0bGUgPSBzbmFwLnNjcmVlbiA9PT0gJ3RpdGxlJztcbiAgICBjb25zdCBpc1BsYXlpbmcgPSBzbmFwLnNjcmVlbiA9PT0gJ3BsYXlpbmcnO1xuICAgIGNvbnN0IGlzRW5kID0gc25hcC5zY3JlZW4gPT09ICd2aWN0b3J5JyB8fCBzbmFwLnNjcmVlbiA9PT0gJ2dhbWVvdmVyJztcblxuICAgIHRoaXMub3ZlcmxheVRpdGxlLmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsICFpc1RpdGxlKTtcbiAgICB0aGlzLm92ZXJsYXlFbmQuY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgIWlzRW5kKTtcbiAgICB0aGlzLmh1ZFRvcC5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCBpc1RpdGxlKTtcbiAgICB0aGlzLmh1ZEJvdHRvbS5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCAhaXNQbGF5aW5nKTtcblxuICAgIHRoaXMuZWxTZWN0b3JMYWJlbC50ZXh0Q29udGVudCA9IHNlYy5sYWJlbDtcbiAgICB0aGlzLmVsU2VjdG9yTmFtZS50ZXh0Q29udGVudCA9IHNlYy5uYW1lO1xuICAgIHRoaXMuZWxUb2tlbnMudGV4dENvbnRlbnQgPSBTdHJpbmcoc25hcC50b2tlbnMpO1xuICAgIHRoaXMuZWxSZWdlbi50ZXh0Q29udGVudCA9IGAke3NuYXAucmVnZW5QY3R9JSAvICR7c25hcC50YXJnZXRSZWdlblBjdH0lYDtcbiAgICB0aGlzLmVsUmVnZW5GaWxsLnN0eWxlLndpZHRoID0gYCR7TWF0aC5taW4oMTAwLCBzbmFwLnJlZ2VuUGN0KX0lYDtcbiAgICB0aGlzLmVsUmVnZW5UYXJnZXQuc3R5bGUubGVmdCA9IGAke3NuYXAudGFyZ2V0UmVnZW5QY3R9JWA7XG4gICAgdGhpcy5lbFNjYXIudGV4dENvbnRlbnQgPSBgJHtzbmFwLnNjYXJQY3R9JWA7XG4gICAgdGhpcy5lbE5lY3Jvc2lzLnRleHRDb250ZW50ID0gYCR7c25hcC5uZWNyb3Npc0NvdW50fS8ke3NuYXAubWF4TmVjcm9zaXN9YDtcbiAgICB0aGlzLmVsQ3ljbGUudGV4dENvbnRlbnQgPSBgIyR7c25hcC5jeWNsZUNvdW50fWA7XG4gICAgdGhpcy5lbEN5Y2xlRmlsbC5zdHlsZS53aWR0aCA9IGAke01hdGgucm91bmQoc25hcC5jeWNsZVByb2dyZXNzICogMTAwKX0lYDtcblxuICAgIHRoaXMuZWxUb29sSGludC50ZXh0Q29udGVudCA9IFRPT0xfSElOVFNbc25hcC5zZWxlY3RlZFRvb2xdO1xuXG4gICAgKFsndmVzc2VsJywgJ251dHJpZW50JywgJ2hlcGF0b2N5dGUnXSBhcyBUb29sVHlwZVtdKS5mb3JFYWNoKCh0b29sKSA9PiB7XG4gICAgICBjb25zdCBidG4gPSB0aGlzLnRvb2xCdXR0b25zW3Rvb2xdO1xuICAgICAgYnRuLmNsYXNzTGlzdC50b2dnbGUoJ2FjdGl2ZScsIHNuYXAuc2VsZWN0ZWRUb29sID09PSB0b29sKTtcbiAgICAgIGJ0bi5jbGFzc0xpc3QudG9nZ2xlKCdjYW50LWFmZm9yZCcsIHNuYXAudG9rZW5zIDwgVE9PTF9DT1NUU1t0b29sXSk7XG4gICAgfSk7XG5cbiAgICBpZiAoaXNFbmQpIHtcbiAgICAgIGlmIChzbmFwLnNjcmVlbiA9PT0gJ3ZpY3RvcnknKSB7XG4gICAgICAgIGNvbnN0IGhhc05leHQgPSBzbmFwLnNlY3RvckluZGV4IDwgU0VDVE9SUy5sZW5ndGggLSAxO1xuICAgICAgICB0aGlzLmVsRW5kS2lja2VyLnRleHRDb250ZW50ID0gYCR7c2VjLmxhYmVsfSBcdTAwQjcgUkVHRU5FUkFUSU9OIENPTVBMRVRFYDtcbiAgICAgICAgdGhpcy5lbEVuZFRpdGxlLnRleHRDb250ZW50ID0gJ0xJVkVSIFRJU1NVRSBSRVNUT1JFRCc7XG4gICAgICAgIHRoaXMuZWxFbmREZXNjLnRleHRDb250ZW50ID0gaGFzTmV4dFxuICAgICAgICAgID8gYFZhc2N1bGFyaXplZCBoZXBhdG9jeXRlcyByZWFjaGVkICR7c25hcC5yZWdlblBjdH0lIGFuZCBvdXRwYWNlZCBmaWJyb3Npcy4gUmVhZHkgZm9yIHRoZSBuZXh0IGhlcGF0aWMgc2VjdG9yLmBcbiAgICAgICAgICA6IGBBbGwgaGVwYXRpYyBzZWN0b3JzIHJlZ2VuZXJhdGVkISBWYXNjdWxhcml6ZWQgaGVwYXRvY3l0ZXMgcmVhY2hlZCAke3NuYXAucmVnZW5QY3R9JSBhY3Jvc3MgdGhlIGNvcmUgbG9idWxlLmA7XG4gICAgICAgIHRoaXMuYnRuTmV4dFNlY3Rvci50ZXh0Q29udGVudCA9IGhhc05leHQgPyAnTkVYVCBTRUNUT1InIDogJ1BMQVkgU0VDVE9SIDAxJztcbiAgICAgICAgdGhpcy5idG5OZXh0U2VjdG9yLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy5lbEVuZEtpY2tlci50ZXh0Q29udGVudCA9IGAke3NlYy5sYWJlbH0gXHUwMEI3IEZJQlJPU0lTIE9WRVJMT0FEYDtcbiAgICAgICAgdGhpcy5lbEVuZFRpdGxlLnRleHRDb250ZW50ID0gJ1NFQ1RPUiBORUNST1NJUyc7XG4gICAgICAgIHRoaXMuZWxFbmREZXNjLnRleHRDb250ZW50ID1cbiAgICAgICAgICBsb3NlUmVhc29uIHx8ICdJbmZsYW1tYXRvcnkgc2NhcnJpbmcgYW5kIG5lY3Jvc2lzIG92ZXJ0b29rIGNyaXRpY2FsIHdvcmtpbmcgdGlzc3VlLic7XG4gICAgICAgIHRoaXMuYnRuTmV4dFNlY3Rvci5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIH1cbiAgICAgIHRoaXMuZWxFbmRSZWdlbi50ZXh0Q29udGVudCA9IGAke3NuYXAucmVnZW5QY3R9JWA7XG4gICAgICB0aGlzLmVsRW5kQ2xlYXJlZC50ZXh0Q29udGVudCA9IFN0cmluZyhzbmFwLnNjYXJzQ2xlYXJlZCk7XG4gICAgICB0aGlzLmVsRW5kU2NvcmUudGV4dENvbnRlbnQgPSBTdHJpbmcoc25hcC5zY29yZSk7XG4gICAgfVxuICB9XG59XG4iXSwKICAibWFwcGluZ3MiOiAiOzs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7OztBQUFBO0FBQUE7QUFBQSxhQUFPLFVBQVUsV0FBVztBQUFBO0FBQUE7OztBQ0E1QixNQUFBQSxpQkFBbUI7OztBQzREbkIsTUFBTSwwQkFBMEI7QUFHaEMsTUFBTSxtQkFBbUIsb0JBQUksUUFBMkI7QUFFeEQsV0FBUyxnQkFBOEM7QUFDckQsV0FBUSxXQUErQztBQUFBLEVBQ3pEO0FBRUEsV0FBUyxnQkFDUCxTQUNBLElBQ1k7QUFDWixRQUFJLGlCQUFpQixJQUFJLE9BQU8sR0FBRztBQUNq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LGlCQUFpQix3QkFBd0IsTUFBTTtBQUNwRCxjQUFNLFVBQVUsS0FBSztBQUFBLE1BQ3ZCLENBQUM7QUFBQSxJQUNIO0FBRUEsV0FBTyxPQUFPO0FBQUEsTUFDWixJQUFJLFFBQVE7QUFDVixlQUFPLE1BQU0sSUFBSSxZQUFZO0FBQUEsTUFDL0I7QUFBQSxNQUNBLElBQUksU0FBaUI7QUFDbkIsY0FBTSxxQkFBcUIsT0FBTztBQUFBLE1BQ3BDO0FBQUEsTUFDQSxRQUFRO0FBQ04sY0FBTSxVQUFVLElBQUk7QUFBQSxNQUN0QjtBQUFBLE1BQ0EsU0FBUztBQUNQLGNBQU0sVUFBVSxLQUFLO0FBQUEsTUFDdkI7QUFBQSxNQUNBLFlBQVksUUFBUSxHQUFHO0FBQ3JCLGNBQU0sWUFBWSxLQUFLO0FBQUEsTUFDekI7QUFBQSxNQUNBLFdBQVcsTUFBZ0I7QUFDekIsY0FBTSxXQUFXLElBQUk7QUFBQSxNQUN2QjtBQUFBLE1BQ0EsUUFBUSxLQUFhLEtBQWE7QUFDaEMsZUFBTyxNQUFNLFNBQVMsS0FBSyxHQUFHO0FBQUEsTUFDaEM7QUFBQSxNQUNBLFlBQVk7QUFDVixjQUFNLGlCQUFpQjtBQUFBLE1BQ3pCO0FBQUEsSUFDRjtBQUFBLEVBQ0Y7QUFFQSxPQUFLLEtBQUs7IiwKICAibmFtZXMiOiBbImltcG9ydF9waGFzZXIiLCAiUGhhc2VyIiwgIlBoYXNlciJdCn0K
