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

  // ../tmp/pf-build-phaser-shim-joTSpy/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-joTSpy/phaser-global-shim.cjs"(exports, module) {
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
  var TRACKS = {
    bgm: "assets/audio/bastion_bgm.mp3",
    ui_click: "assets/audio/ui_click.wav",
    shield_up: "assets/audio/shield_up.wav",
    threshold_lock: "assets/audio/threshold_lock.wav",
    clinic_deploy: "assets/audio/clinic_deploy.wav",
    quarantine: "assets/audio/quarantine.wav",
    antiviral: "assets/audio/antiviral.wav",
    research: "assets/audio/research.wav",
    outbreak_alert: "assets/audio/outbreak_alert.wav",
    amnesia_hit: "assets/audio/amnesia_hit.wav",
    victory: "assets/audio/victory.wav",
    collapse: "assets/audio/collapse.wav"
  };
  var BastionAudio = class {
    mgr;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.mgr = createAudio({
        bgmVolume: 0.34,
        sfxVolume: 0.62,
        muteStorageKey: "immune_memory_bastion_muted",
        defaultSfxMinGapMs: 65
      });
    }
    async init() {
      if (this.loaded) return;
      this.loaded = true;
      await this.mgr.load(TRACKS);
    }
    unlockAndStartBgm() {
      this.mgr.unlock();
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.mgr.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 600 });
      }
    }
    play(key, volume = 0.7) {
      this.mgr.playSfx(key, { volume, jitter: 0.04 });
    }
    toggleMute() {
      const muted = this.mgr.toggleMute();
      return muted;
    }
    isMuted() {
      return this.mgr.isMuted();
    }
    dispose() {
      this.mgr.dispose();
    }
  };

  // src/scenes/BastionScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());

  // src/config.ts
  var GRID_COLS = 4;
  var GRID_ROWS = 3;
  var TOTAL_MONTHS = 24;
  var MONTH_DURATION_SEC = 4.5;
  var WIN_INTEGRITY_THRESHOLD = 50;
  var STARTING_RP = 85;
  var MAX_RP = 260;
  var TOOL_COSTS = {
    vaccinate: 20,
    clinic: 25,
    quarantine: 15,
    antiviral: 22
  };
  var RESEARCH_STEPS = [
    { track: "vaccineEfficacy", cost: 35, label: "Vax Efficacy I", banner: "Research: Vaccination Drives now grant +15% coverage!" },
    { track: "clinicSpeed", cost: 40, label: "Rapid Clinics I", banner: "Research: Mobile Clinics last 5.0 months & clear measles faster!" },
    { track: "memoryResilience", cost: 45, label: "Vault Shield I", banner: "Research: Memory B/T-Cell vaults resist 25% more Immune Amnesia!" },
    { track: "vaccineEfficacy", cost: 55, label: "Vax Efficacy II", banner: "Research: Vaccination Drives now grant +18% coverage!" },
    { track: "clinicSpeed", cost: 60, label: "Rapid Clinics II", banner: "Research: Mobile Clinics last 6.5 months with maximum suppression!" },
    { track: "memoryResilience", cost: 65, label: "Vault Shield II", banner: "Research: Memory vaults resist 45% more Amnesia & Antivirals restore +24%!" }
  ];
  var SECTOR_TEMPLATES = [
    { name: "Northgate", initialCoverage: 64, initialRisk: 10 },
    { name: "Harbor Ward", initialCoverage: 72, initialRisk: 7 },
    { name: "Midtown Core", initialCoverage: 75, initialRisk: 6 },
    { name: "East Archive", initialCoverage: 67, initialRisk: 9 },
    { name: "West Commons", initialCoverage: 71, initialRisk: 8 },
    { name: "Civic Hub", initialCoverage: 65, initialRisk: 10 },
    { name: "Foundry Row", initialCoverage: 74, initialRisk: 7 },
    { name: "Lakeside", initialCoverage: 69, initialRisk: 9 },
    { name: "South Pier", initialCoverage: 63, initialRisk: 11 },
    { name: "Oakridge", initialCoverage: 76, initialRisk: 6 },
    { name: "Central Vault", initialCoverage: 73, initialRisk: 7 },
    { name: "Bayview", initialCoverage: 66, initialRisk: 9 }
  ];
  var OUTBREAK_WAVES = [
    { month: 0.25, count: 1, intensity: 36, label: "Initial Measles Outbreak detected! Raise coverage to 95% to block spread." },
    { month: 4.5, count: 2, intensity: 40, label: "Month 5: Regional Measles Cluster \u2014 70% shields will not stop chain jumps!" },
    { month: 9.5, count: 2, intensity: 45, label: "Month 10: Winter Outbreak Surge \u2014 protect Memory B/T-Cell vaults!" },
    { month: 14.5, count: 2, intensity: 48, label: "Year 2 Outbreak Wave \u2014 watch Secondary Infection Risk on damaged vaults!" },
    { month: 19.5, count: 3, intensity: 52, label: "Month 20: Final Measles Surge \u2014 hold the Bastion to Month 24!" }
  ];
  var COLORS = {
    bg: 462105,
    vulnerable: 16007006,
    vulnerableAmber: 16096779,
    partial: 15381256,
    partialCyan: 3718648,
    bastion: 1096065,
    bastionGlow: 3003583,
    quarantine: 16347926,
    antiviral: 10980346,
    corridorSafe: 1981023,
    corridorDanger: 16007006,
    corridorBastion: 1096065
  };
  function getShieldTier(coverage) {
    if (coverage >= 95) return "bastion";
    if (coverage >= 70) return "partial";
    return "vulnerable";
  }
  function getNeighbors(sectorId) {
    const col = sectorId % GRID_COLS;
    const row = Math.floor(sectorId / GRID_COLS);
    const res = [];
    if (col > 0) res.push(sectorId - 1);
    if (col < GRID_COLS - 1) res.push(sectorId + 1);
    if (row > 0) res.push(sectorId - GRID_COLS);
    if (row < GRID_ROWS - 1) res.push(sectorId + GRID_COLS);
    return res;
  }

  // src/scenes/BastionScene.ts
  var BastionScene = class extends import_phaser.default.Scene {
    sim;
    bgImage;
    corridorGfx;
    shieldGfx;
    fxGfx;
    sectorVisuals = [];
    jumpArcs = [];
    hexRadius = 56;
    elapsed = 0;
    hoveredSectorId = -1;
    gamepadCooldown = 0;
    constructor() {
      super("BastionScene");
    }
    setSimulation(sim) {
      this.sim = sim;
    }
    preload() {
      this.load.image("tactical_grid", "assets/backgrounds/tactical_grid.png");
      this.load.spritesheet("memory_vault_sheet", "assets/sprites/memory_vault_sheet_4x1.png", {
        frameWidth: 512,
        frameHeight: 512
      });
      this.load.image("mobile_clinic", "assets/sprites/mobile_clinic.png");
      this.load.image("measles_cluster", "assets/sprites/measles_cluster.png");
      this.load.image("antiviral_pod", "assets/sprites/antiviral_pod.png");
    }
    create() {
      this.sectorVisuals = [];
      this.jumpArcs = [];
      this.hoveredSectorId = -1;
      this.elapsed = 0;
      this.bgImage = this.add.image(0, 0, "tactical_grid").setOrigin(0.5, 0.5).setDepth(0);
      this.corridorGfx = this.add.graphics().setDepth(2);
      this.shieldGfx = this.add.graphics().setDepth(4);
      this.fxGfx = this.add.graphics().setDepth(14);
      for (let i = 0; i < GRID_COLS * GRID_ROWS; i++) {
        const sector = this.sim.sectors[i];
        const vaultSprite = this.add.sprite(0, 0, "memory_vault_sheet", 0).setDepth(6).setOrigin(0.5, 0.5);
        const measlesSprite = this.add.image(0, 0, "measles_cluster").setDepth(9).setOrigin(0.5, 0.5).setVisible(false);
        const clinicSprite = this.add.image(0, 0, "mobile_clinic").setDepth(10).setOrigin(0.5, 0.5).setVisible(false);
        const antiviralSprite = this.add.image(0, 0, "antiviral_pod").setDepth(11).setOrigin(0.5, 0.5).setVisible(false);
        const nameText = this.add.text(0, 0, sector.name.toUpperCase(), {
          fontFamily: "ChakraPetch, sans-serif",
          fontSize: "12px",
          fontStyle: "bold",
          color: "#e2f1ff",
          stroke: "#040a14",
          strokeThickness: 4
        }).setOrigin(0.5, 0.5).setDepth(16);
        const covText = this.add.text(0, 0, "70%", {
          fontFamily: "SpaceMono, monospace",
          fontSize: "13px",
          fontStyle: "bold",
          color: "#fde047",
          stroke: "#040a14",
          strokeThickness: 4
        }).setOrigin(0.5, 0.5).setDepth(16);
        const hitZone = this.add.zone(0, 0, 100, 100).setDepth(17).setInteractive({ useHandCursor: true });
        hitZone.on("pointerover", () => {
          this.hoveredSectorId = i;
          if (this.sim.screen === "playing") {
            this.sim.selectSector(i);
          }
        });
        hitZone.on("pointerout", () => {
          if (this.hoveredSectorId === i) this.hoveredSectorId = -1;
        });
        hitZone.on("pointerdown", () => {
          if (this.sim.screen === "playing") {
            this.sim.applyToolToSector(i);
          }
        });
        this.sectorVisuals.push({
          id: i,
          cx: 0,
          cy: 0,
          vaultSprite,
          measlesSprite,
          clinicSprite,
          antiviralSprite,
          nameText,
          covText,
          hitZone
        });
      }
      this.resizeLayout(this.scale.width, this.scale.height);
      this.scale.on("resize", this.handleResize, this);
      this.bindKeyboard();
      this.events.once(import_phaser.default.Scenes.Events.SHUTDOWN, () => {
        this.scale.off("resize", this.handleResize, this);
        this.input.keyboard?.removeAllListeners();
      });
    }
    bindKeyboard() {
      const kb = this.input.keyboard;
      if (!kb) return;
      kb.on("keydown", (ev) => {
        if (this.sim.screen !== "playing") return;
        const toolMap = {
          Digit1: "vaccinate",
          Digit2: "clinic",
          Digit3: "quarantine",
          Digit4: "antiviral",
          Digit5: "research"
        };
        if (toolMap[ev.code]) {
          this.sim.selectTool(toolMap[ev.code]);
          return;
        }
        if (ev.code === "Space") {
          ev.preventDefault();
          this.sim.togglePause();
          return;
        }
        if (ev.code === "KeyF") {
          this.sim.toggleSpeed();
          return;
        }
        const id = this.sim.selectedSectorId;
        const col = id % GRID_COLS;
        const row = Math.floor(id / GRID_COLS);
        if (ev.code === "ArrowRight" || ev.code === "KeyD") {
          this.sim.selectSector(row * GRID_COLS + (col + 1) % GRID_COLS);
        } else if (ev.code === "ArrowLeft" || ev.code === "KeyA") {
          this.sim.selectSector(row * GRID_COLS + (col + GRID_COLS - 1) % GRID_COLS);
        } else if (ev.code === "ArrowDown" || ev.code === "KeyS") {
          this.sim.selectSector((row + 1) % GRID_ROWS * GRID_COLS + col);
        } else if (ev.code === "ArrowUp" || ev.code === "KeyW") {
          this.sim.selectSector((row + GRID_ROWS - 1) % GRID_ROWS * GRID_COLS + col);
        } else if (ev.code === "Enter") {
          this.sim.applyToolToSector(this.sim.selectedSectorId);
        }
      });
    }
    handleResize(gameSize) {
      this.resizeLayout(gameSize.width, gameSize.height);
    }
    resizeLayout(width, height) {
      if (!this.bgImage || this.sectorVisuals.length === 0) return;
      const bgScale = Math.max(width / 2048, height / 1024);
      this.bgImage.setPosition(width / 2, height / 2).setScale(bgScale);
      const isCompact = width < 920 || height < 520;
      const topSafe = isCompact ? 84 : 110;
      const bottomSafe = isCompact ? 64 : 98;
      const sideSafe = isCompact ? 26 : 64;
      const availW = Math.max(260, width - sideSafe * 2);
      const availH = Math.max(180, height - topSafe - bottomSafe);
      const cellW = Math.min(availW / GRID_COLS, 240);
      const cellH = Math.min(availH / GRID_ROWS, 172);
      this.hexRadius = Math.max(26, Math.min(cellW * 0.36, cellH * 0.37, 60));
      const gridW = cellW * GRID_COLS;
      const gridH = cellH * GRID_ROWS;
      const startX = (width - gridW) / 2 + cellW / 2;
      const startY = topSafe + (availH - gridH) / 2 + cellH / 2;
      const vaultScale = this.hexRadius * 1.42 / 256;
      const measlesScale = this.hexRadius * 0.9 / 158;
      const clinicScale = this.hexRadius * 0.62 / 218;
      const antiviralScale = this.hexRadius * 1.06 / 248;
      const nameFontSize = this.hexRadius < 40 ? "10px" : "12px";
      const covFontSize = this.hexRadius < 40 ? "11px" : "13px";
      for (const vis of this.sectorVisuals) {
        const col = vis.id % GRID_COLS;
        const row = Math.floor(vis.id / GRID_COLS);
        vis.cx = startX + col * cellW;
        vis.cy = startY + row * cellH - (isCompact ? 2 : 3);
        vis.vaultSprite.setPosition(vis.cx, vis.cy).setScale(vaultScale);
        vis.measlesSprite.setPosition(vis.cx, vis.cy).setScale(measlesScale);
        vis.clinicSprite.setPosition(vis.cx + this.hexRadius * 0.64, vis.cy - this.hexRadius * 0.56).setScale(clinicScale);
        vis.antiviralSprite.setPosition(vis.cx, vis.cy).setScale(antiviralScale);
        vis.nameText.setPosition(vis.cx, vis.cy + this.hexRadius * 1.08).setFontSize(nameFontSize);
        vis.covText.setPosition(vis.cx, vis.cy - this.hexRadius * 1.06).setFontSize(covFontSize);
        vis.hitZone.setPosition(vis.cx, vis.cy).setSize(cellW * 0.88, cellH * 0.88);
      }
    }
    spawnFloatingText(sectorId, text, color) {
      const vis = this.sectorVisuals[sectorId];
      if (!vis) return;
      const label = this.add.text(vis.cx, vis.cy - this.hexRadius * 0.5, text, {
        fontFamily: "ChakraPetch, sans-serif",
        fontSize: "14px",
        fontStyle: "bold",
        color,
        stroke: "#030812",
        strokeThickness: 4
      }).setOrigin(0.5, 0.5).setDepth(20);
      this.tweens.add({
        targets: label,
        y: label.y - 38,
        alpha: 0,
        duration: 1150,
        ease: "Cubic.easeOut",
        onComplete: () => label.destroy()
      });
    }
    spawnJumpArc(fromId, toId, blocked) {
      this.jumpArcs.push({ fromId, toId, blocked, progress: 0 });
    }
    update(_time, delta) {
      const dtSec = Math.min(delta / 1e3, 0.1);
      this.elapsed += dtSec;
      this.pollHardwareGamepad(dtSec);
      this.sim.step(dtSec);
      this.renderBoard(dtSec);
    }
    pollHardwareGamepad(dtSec) {
      if (this.sim.screen !== "playing") return;
      if (this.gamepadCooldown > 0) {
        this.gamepadCooldown -= dtSec;
        return;
      }
      const pads = navigator.getGamepads?.();
      if (!pads) return;
      const pad = pads[0];
      if (!pad) return;
      const id = this.sim.selectedSectorId;
      const col = id % GRID_COLS;
      const row = Math.floor(id / GRID_COLS);
      const ax = pad.axes[0] ?? 0;
      const ay = pad.axes[1] ?? 0;
      if (ax > 0.55 || pad.buttons[15]?.pressed) {
        this.sim.selectSector(row * GRID_COLS + (col + 1) % GRID_COLS);
        this.gamepadCooldown = 0.2;
      } else if (ax < -0.55 || pad.buttons[14]?.pressed) {
        this.sim.selectSector(row * GRID_COLS + (col + GRID_COLS - 1) % GRID_COLS);
        this.gamepadCooldown = 0.2;
      } else if (ay > 0.55 || pad.buttons[13]?.pressed) {
        this.sim.selectSector((row + 1) % GRID_ROWS * GRID_COLS + col);
        this.gamepadCooldown = 0.2;
      } else if (ay < -0.55 || pad.buttons[12]?.pressed) {
        this.sim.selectSector((row + GRID_ROWS - 1) % GRID_ROWS * GRID_COLS + col);
        this.gamepadCooldown = 0.2;
      } else if (pad.buttons[0]?.pressed) {
        this.sim.applyToolToSector(this.sim.selectedSectorId);
        this.gamepadCooldown = 0.24;
      } else if (pad.buttons[5]?.pressed) {
        const order = ["vaccinate", "clinic", "quarantine", "antiviral"];
        const next = order[(order.indexOf(this.sim.selectedTool) + 1) % order.length];
        this.sim.selectTool(next);
        this.gamepadCooldown = 0.22;
      }
    }
    renderBoard(dtSec) {
      this.corridorGfx.clear();
      this.shieldGfx.clear();
      this.fxGfx.clear();
      const pulse = 0.5 + 0.5 * Math.sin(this.elapsed * 3.8);
      for (let i = 0; i < this.sim.sectors.length; i++) {
        const a = this.sim.sectors[i];
        const visA = this.sectorVisuals[i];
        for (const nId of getNeighbors(i)) {
          if (nId <= i) continue;
          const b = this.sim.sectors[nId];
          const visB = this.sectorVisuals[nId];
          const quarantined = a.quarantineTimer > 0 || b.quarantineTimer > 0;
          const bastionBlocked = a.coverage >= 95 || b.coverage >= 95;
          const hotThreat = !quarantined && !bastionBlocked && (a.measlesLoad > 18 && b.coverage < 95 || b.measlesLoad > 18 && a.coverage < 95);
          if (quarantined) {
            this.corridorGfx.lineStyle(2.5, COLORS.quarantine, 0.55);
            this.drawDashedLine(this.corridorGfx, visA.cx, visA.cy, visB.cx, visB.cy, 8, 6);
          } else if (hotThreat) {
            this.corridorGfx.lineStyle(3.2, COLORS.corridorDanger, 0.45 + 0.4 * pulse);
            this.corridorGfx.beginPath();
            this.corridorGfx.moveTo(visA.cx, visA.cy);
            this.corridorGfx.lineTo(visB.cx, visB.cy);
            this.corridorGfx.strokePath();
          } else if (bastionBlocked) {
            this.corridorGfx.lineStyle(2.2, COLORS.corridorBastion, 0.42);
            this.corridorGfx.beginPath();
            this.corridorGfx.moveTo(visA.cx, visA.cy);
            this.corridorGfx.lineTo(visB.cx, visB.cy);
            this.corridorGfx.strokePath();
          } else {
            this.corridorGfx.lineStyle(1.8, COLORS.corridorSafe, 0.55);
            this.corridorGfx.beginPath();
            this.corridorGfx.moveTo(visA.cx, visA.cy);
            this.corridorGfx.lineTo(visB.cx, visB.cy);
            this.corridorGfx.strokePath();
          }
        }
      }
      for (const vis of this.sectorVisuals) {
        const s = this.sim.sectors[vis.id];
        const tier = getShieldTier(s.coverage);
        const isSelected = vis.id === this.sim.selectedSectorId || vis.id === this.hoveredSectorId;
        const frameIdx = s.integrity >= 65 ? 0 : s.integrity >= 25 ? 1 : 2;
        vis.vaultSprite.setFrame(frameIdx);
        if (s.amnesiaFlash > 0) {
          vis.vaultSprite.setTint(16739201);
        } else {
          vis.vaultSprite.clearTint();
        }
        this.shieldGfx.fillStyle(529190, 0.72);
        this.drawHexPoly(this.shieldGfx, vis.cx, vis.cy, this.hexRadius * 0.86, true);
        const ringR = this.hexRadius * 0.92;
        if (tier === "bastion") {
          this.shieldGfx.lineStyle(4.5, COLORS.bastionGlow, 0.25 + 0.18 * pulse);
          this.drawHexPoly(this.shieldGfx, vis.cx, vis.cy, ringR + 4, false);
          this.shieldGfx.lineStyle(2.8, COLORS.bastion, 0.95);
          this.drawHexPoly(this.shieldGfx, vis.cx, vis.cy, ringR, false);
        } else if (tier === "partial") {
          this.shieldGfx.lineStyle(2.4, COLORS.partial, 0.82);
          this.drawSegmentedHex(this.shieldGfx, vis.cx, vis.cy, ringR, 0.68);
          this.shieldGfx.lineStyle(1.4, COLORS.partialCyan, 0.45);
          this.drawHexPoly(this.shieldGfx, vis.cx, vis.cy, ringR - 4, false);
        } else {
          this.shieldGfx.lineStyle(2.6, COLORS.vulnerable, 0.55 + 0.35 * pulse);
          this.drawSegmentedHex(this.shieldGfx, vis.cx, vis.cy, ringR, 0.44);
        }
        if (s.shieldLockFlash > 0) {
          const t = 1 - s.shieldLockFlash / 1.4;
          this.fxGfx.lineStyle(3, COLORS.bastionGlow, (1 - t) * 0.9);
          this.drawHexPoly(this.fxGfx, vis.cx, vis.cy, ringR + t * 24, false);
        }
        if (s.quarantineTimer > 0) {
          this.shieldGfx.lineStyle(3.2, COLORS.quarantine, 0.92);
          this.drawSegmentedHex(this.shieldGfx, vis.cx, vis.cy, ringR + 7, 0.78);
        }
        if (s.secondaryRisk >= 40) {
          this.fxGfx.lineStyle(2, 15235577, 0.35 + 0.45 * pulse);
          this.drawSegmentedHex(this.fxGfx, vis.cx, vis.cy, ringR + 11, 0.5);
        }
        if (isSelected && this.sim.screen === "playing") {
          this.fxGfx.lineStyle(2, 14742270, 0.85);
          this.drawHexPoly(this.fxGfx, vis.cx, vis.cy, ringR + 5, false);
        }
        if (s.measlesLoad > 4) {
          vis.measlesSprite.setVisible(true);
          const loadRatio = 0.55 + s.measlesLoad / 100 * 0.65;
          const baseScale = this.hexRadius * 0.84 / 158;
          vis.measlesSprite.setScale(baseScale * loadRatio * (0.94 + 0.08 * pulse));
          vis.measlesSprite.setRotation(this.elapsed * 0.55 + vis.id);
          vis.measlesSprite.setAlpha(0.75 + 0.25 * (s.measlesLoad / 100));
        } else {
          vis.measlesSprite.setVisible(false);
        }
        if (s.clinicTimer > 0) {
          vis.clinicSprite.setVisible(true);
          vis.clinicSprite.setAlpha(0.88 + 0.12 * pulse);
        } else {
          vis.clinicSprite.setVisible(false);
        }
        if (s.boosterFlash > 0) {
          vis.antiviralSprite.setVisible(true);
          vis.antiviralSprite.setAlpha(Math.min(1, s.boosterFlash * 1.1));
          vis.antiviralSprite.setRotation(-this.elapsed * 1.2);
        } else {
          vis.antiviralSprite.setVisible(false);
        }
        const covPct = Math.round(s.coverage);
        vis.covText.setText(`${covPct}%`);
        vis.covText.setColor(
          tier === "bastion" ? "#34d399" : tier === "partial" ? "#fde047" : "#fb7185"
        );
        const barW = this.hexRadius * 1.24;
        const barH = 5;
        const bx = vis.cx - barW / 2;
        const by = vis.cy + this.hexRadius * 1.25;
        this.fxGfx.fillStyle(988970, 0.9);
        this.fxGfx.fillRoundedRect(bx, by, barW, barH, 2);
        const memColor = s.integrity >= 65 ? 3718648 : s.integrity >= 35 ? 16096779 : 16007006;
        this.fxGfx.fillStyle(memColor, 0.95);
        this.fxGfx.fillRoundedRect(bx, by, Math.max(0, barW * (s.integrity / 100)), barH, 2);
      }
      for (let i = this.jumpArcs.length - 1; i >= 0; i--) {
        const arc = this.jumpArcs[i];
        arc.progress += dtSec * 1.75;
        if (arc.progress >= 1) {
          this.jumpArcs.splice(i, 1);
          continue;
        }
        const visA = this.sectorVisuals[arc.fromId];
        const visB = this.sectorVisuals[arc.toId];
        const t = arc.blocked ? Math.min(arc.progress, 0.55) : arc.progress;
        const px = import_phaser.default.Math.Linear(visA.cx, visB.cx, t);
        const py = import_phaser.default.Math.Linear(visA.cy, visB.cy, t);
        const col = arc.blocked ? COLORS.bastionGlow : COLORS.vulnerable;
        this.fxGfx.fillStyle(col, 1 - arc.progress * 0.7);
        this.fxGfx.fillCircle(px, py, arc.blocked ? 5 : 6.5);
      }
    }
    drawHexPoly(g, cx, cy, radius, fill) {
      g.beginPath();
      for (let k = 0; k < 6; k++) {
        const angle = Math.PI / 3 * k;
        const x = cx + Math.cos(angle) * radius;
        const y = cy + Math.sin(angle) * radius;
        if (k === 0) g.moveTo(x, y);
        else g.lineTo(x, y);
      }
      g.closePath();
      if (fill) g.fillPath();
      else g.strokePath();
    }
    drawSegmentedHex(g, cx, cy, radius, segmentRatio) {
      const pad = (1 - segmentRatio) / 2;
      for (let k = 0; k < 6; k++) {
        const a0 = Math.PI / 3 * k;
        const a1 = Math.PI / 3 * ((k + 1) % 6);
        const x0 = cx + Math.cos(a0) * radius;
        const y0 = cy + Math.sin(a0) * radius;
        const x1 = cx + Math.cos(a1) * radius;
        const y1 = cy + Math.sin(a1) * radius;
        const sx = x0 + (x1 - x0) * pad;
        const sy = y0 + (y1 - y0) * pad;
        const ex = x0 + (x1 - x0) * (1 - pad);
        const ey = y0 + (y1 - y0) * (1 - pad);
        g.beginPath();
        g.moveTo(sx, sy);
        g.lineTo(ex, ey);
        g.strokePath();
      }
    }
    drawDashedLine(g, x0, y0, x1, y1, dash, gap) {
      const dist = Math.hypot(x1 - x0, y1 - y0);
      if (dist < 1) return;
      const dx = (x1 - x0) / dist;
      const dy = (y1 - y0) / dist;
      let d = 0;
      while (d < dist) {
        const end = Math.min(dist, d + dash);
        g.beginPath();
        g.moveTo(x0 + dx * d, y0 + dy * d);
        g.lineTo(x0 + dx * end, y0 + dy * end);
        g.strokePath();
        d += dash + gap;
      }
    }
  };

  // src/simulation.ts
  function mulberry32(seed) {
    let a = seed >>> 0;
    return () => {
      a |= 0;
      a = a + 1831565813 | 0;
      let t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  var BastionSimulation = class {
    screen = "title";
    monthFloat = 0;
    paused = false;
    speed = 1;
    rp = STARTING_RP;
    selectedTool = "vaccinate";
    selectedSectorId = 0;
    sectors = [];
    research = {
      vaccineEfficacy: 0,
      clinicSpeed: 0,
      memoryResilience: 0,
      totalLevel: 0
    };
    stats = {
      peakCoverage: 0,
      outbreaksContained: 0,
      secondarySurges: 0,
      actionsTaken: 0,
      victory: false,
      endReason: ""
    };
    bannerText = "";
    bannerKind = "info";
    bannerTimer = 0;
    rng = mulberry32(20260712);
    triggeredWaves = /* @__PURE__ */ new Set();
    secondaryCheckAccum = 0;
    jumpCheckAccum = 0;
    amnesiaSfxCooldown = 0;
    callbacks;
    constructor(callbacks = {}) {
      this.callbacks = callbacks;
      this.reset("title");
    }
    reset(nextScreen = "playing") {
      this.rng = mulberry32(20260712);
      this.screen = nextScreen;
      this.monthFloat = 0;
      this.paused = false;
      this.speed = 1;
      this.rp = STARTING_RP;
      this.selectedTool = "vaccinate";
      this.selectedSectorId = 5;
      this.triggeredWaves.clear();
      this.secondaryCheckAccum = 0;
      this.jumpCheckAccum = 0;
      this.amnesiaSfxCooldown = 0;
      this.research = {
        vaccineEfficacy: 0,
        clinicSpeed: 0,
        memoryResilience: 0,
        totalLevel: 0
      };
      this.sectors = SECTOR_TEMPLATES.map((tpl, idx) => ({
        id: idx,
        col: idx % GRID_COLS,
        row: Math.floor(idx / GRID_COLS),
        name: tpl.name,
        coverage: tpl.initialCoverage,
        integrity: 100,
        secondaryRisk: tpl.initialRisk,
        measlesLoad: 0,
        clinicTimer: 0,
        quarantineTimer: 0,
        amnesiaFlash: 0,
        boosterFlash: 0,
        shieldLockFlash: 0
      }));
      const initCov = this.getAvgCoverage();
      this.stats = {
        peakCoverage: initCov,
        outbreaksContained: 0,
        secondarySurges: 0,
        actionsTaken: 0,
        victory: false,
        endReason: ""
      };
      this.setBanner(
        nextScreen === "playing" ? "Mission Active: Reach 95% Herd Immunity to block Measles & Immune Amnesia." : "",
        "info",
        5
      );
      this.emitChange();
    }
    start() {
      if (this.screen !== "playing") {
        this.reset("playing");
      }
    }
    togglePause() {
      if (this.screen !== "playing") return;
      this.paused = !this.paused;
      this.callbacks.onSfx?.("ui_click", 0.55);
      this.emitChange();
    }
    setPaused(value) {
      this.paused = value;
      this.emitChange();
    }
    toggleSpeed() {
      if (this.screen !== "playing") return;
      this.speed = this.speed === 1 ? 2 : 1;
      this.callbacks.onSfx?.("ui_click", 0.55);
      this.emitChange();
    }
    selectTool(tool) {
      if (tool === "research") {
        return this.investResearch();
      }
      this.selectedTool = tool;
      this.callbacks.onSfx?.("ui_click", 0.5);
      this.emitChange();
      return true;
    }
    selectSector(sectorId) {
      if (sectorId < 0 || sectorId >= this.sectors.length) return;
      this.selectedSectorId = sectorId;
      this.emitChange();
    }
    getNextResearchStep() {
      if (this.research.totalLevel >= RESEARCH_STEPS.length) return null;
      return RESEARCH_STEPS[this.research.totalLevel];
    }
    investResearch() {
      if (this.screen !== "playing") return false;
      const step = this.getNextResearchStep();
      if (!step) {
        this.setBanner("All Public Health Research tracks maximized!", "success", 3);
        this.emitChange();
        return false;
      }
      if (this.rp < step.cost) {
        this.setBanner(`Need ${step.cost} RP for ${step.label}.`, "danger", 2.4);
        this.callbacks.onSfx?.("ui_click", 0.35);
        this.emitChange();
        return false;
      }
      this.rp -= step.cost;
      this.research[step.track] += 1;
      this.research.totalLevel += 1;
      this.stats.actionsTaken += 1;
      this.setBanner(step.banner, "success", 4.5);
      this.callbacks.onSfx?.("research", 0.8);
      this.callbacks.onFloatText?.(this.selectedSectorId, `LAB: ${step.label}`, "#38bdf8");
      this.emitChange();
      return true;
    }
    applyToolToSector(sectorId, overrideTool) {
      if (this.screen !== "playing") return false;
      const tool = overrideTool ?? this.selectedTool;
      if (tool === "research") {
        return this.investResearch();
      }
      const sector = this.sectors[sectorId];
      if (!sector) return false;
      this.selectedSectorId = sectorId;
      const cost = TOOL_COSTS[tool];
      if (this.rp < cost) {
        this.setBanner(`Insufficient budget: ${cost} RP required.`, "danger", 2.2);
        this.callbacks.onSfx?.("ui_click", 0.35);
        this.callbacks.onFloatText?.(sectorId, `NEED ${cost} RP`, "#fda4af");
        this.emitChange();
        return false;
      }
      if (tool === "vaccinate") {
        if (sector.coverage >= 99) {
          this.setBanner(`${sector.name} is already at maximum Herd Shield!`, "info", 2);
          this.emitChange();
          return false;
        }
        const prevTier = getShieldTier(sector.coverage);
        const gain = 12 + this.research.vaccineEfficacy * 3;
        this.rp -= cost;
        sector.coverage = Math.min(99, sector.coverage + gain);
        this.stats.actionsTaken += 1;
        const newTier = getShieldTier(sector.coverage);
        if (prevTier !== "bastion" && newTier === "bastion") {
          sector.shieldLockFlash = 1.4;
          this.callbacks.onSfx?.("threshold_lock", 0.85);
          this.callbacks.onFloatText?.(sectorId, "95% HERD SHIELD!", "#34d399");
          this.setBanner(`${sector.name} reached 95%+ Herd Immunity \u2014 transmission blocked!`, "success", 3.5);
        } else {
          this.callbacks.onSfx?.("shield_up", 0.72);
          this.callbacks.onFloatText?.(sectorId, `+${gain}% VAX`, "#38bdf8");
        }
      } else if (tool === "clinic") {
        this.rp -= cost;
        const duration = 3.5 + this.research.clinicSpeed * 1.5;
        sector.clinicTimer = Math.max(sector.clinicTimer, duration);
        if (sector.measlesLoad > 0) {
          sector.measlesLoad = Math.max(0, sector.measlesLoad - 14);
          if (sector.measlesLoad <= 0.5) {
            sector.measlesLoad = 0;
            this.stats.outbreaksContained += 1;
          }
        }
        this.stats.actionsTaken += 1;
        this.callbacks.onSfx?.("clinic_deploy", 0.78);
        this.callbacks.onFloatText?.(sectorId, "CLINIC DEPLOYED", "#2dd4bf");
      } else if (tool === "quarantine") {
        this.rp -= cost;
        sector.quarantineTimer = Math.max(sector.quarantineTimer, 3);
        this.stats.actionsTaken += 1;
        this.callbacks.onSfx?.("quarantine", 0.75);
        this.callbacks.onFloatText?.(sectorId, "QUARANTINED", "#fb923c");
      } else if (tool === "antiviral") {
        this.rp -= cost;
        const restore = 16 + this.research.memoryResilience * 4;
        sector.secondaryRisk = Math.max(4, sector.secondaryRisk - 38);
        if (sector.integrity > 0) {
          sector.integrity = Math.min(100, sector.integrity + restore);
        }
        sector.boosterFlash = 1.1;
        this.stats.actionsTaken += 1;
        this.callbacks.onSfx?.("antiviral", 0.76);
        this.callbacks.onFloatText?.(sectorId, `+${restore}% MEMORY`, "#c4b5fd");
      }
      const cov = this.getAvgCoverage();
      if (cov > this.stats.peakCoverage) this.stats.peakCoverage = cov;
      this.emitChange();
      return true;
    }
    getMonthlyIncome() {
      let income = 12;
      for (const s of this.sectors) {
        if (s.integrity > 10) {
          const sectorYield = s.quarantineTimer > 0 ? 0.6 : 1.25;
          income += sectorYield;
        }
      }
      return Math.round(income);
    }
    getAvgCoverage() {
      const sum = this.sectors.reduce((acc, s) => acc + s.coverage, 0);
      return sum / this.sectors.length;
    }
    getAvgIntegrity() {
      const sum = this.sectors.reduce((acc, s) => acc + s.integrity, 0);
      return sum / this.sectors.length;
    }
    getAvgSecondaryRisk() {
      const sum = this.sectors.reduce((acc, s) => acc + s.secondaryRisk, 0);
      return sum / this.sectors.length;
    }
    getBastionCount() {
      return this.sectors.filter((s) => s.coverage >= 95).length;
    }
    getActiveOutbreakCount() {
      return this.sectors.filter((s) => s.measlesLoad > 4).length;
    }
    step(realDtSec, ignorePause = false) {
      if (this.screen !== "playing") return;
      if (this.paused && !ignorePause) return;
      const dt = Math.min(realDtSec, 0.25) * this.speed;
      if (dt <= 0) return;
      const dMonths = dt / MONTH_DURATION_SEC;
      this.monthFloat = Math.min(TOTAL_MONTHS, this.monthFloat + dMonths);
      if (this.bannerTimer > 0) {
        this.bannerTimer = Math.max(0, this.bannerTimer - realDtSec);
        if (this.bannerTimer === 0) this.bannerText = "";
      }
      if (this.amnesiaSfxCooldown > 0) {
        this.amnesiaSfxCooldown = Math.max(0, this.amnesiaSfxCooldown - realDtSec);
      }
      this.rp = Math.min(MAX_RP, this.rp + this.getMonthlyIncome() * dMonths);
      for (let i = 0; i < OUTBREAK_WAVES.length; i++) {
        const wave = OUTBREAK_WAVES[i];
        if (!this.triggeredWaves.has(i) && this.monthFloat >= wave.month) {
          this.triggeredWaves.add(i);
          this.spawnWave(wave.count, wave.intensity, wave.label);
        }
      }
      const amnesiaMult = 1 - this.research.memoryResilience * 0.22;
      const clinicClearRate = 24 + this.research.clinicSpeed * 10;
      for (const s of this.sectors) {
        if (s.amnesiaFlash > 0) s.amnesiaFlash = Math.max(0, s.amnesiaFlash - realDtSec);
        if (s.boosterFlash > 0) s.boosterFlash = Math.max(0, s.boosterFlash - realDtSec);
        if (s.shieldLockFlash > 0) s.shieldLockFlash = Math.max(0, s.shieldLockFlash - realDtSec);
        if (s.clinicTimer > 0) s.clinicTimer = Math.max(0, s.clinicTimer - dMonths);
        if (s.quarantineTimer > 0) s.quarantineTimer = Math.max(0, s.quarantineTimer - dMonths);
        const tier = getShieldTier(s.coverage);
        const wasActive = s.measlesLoad > 4;
        if (s.measlesLoad > 0) {
          if (tier === "bastion") {
            s.measlesLoad = Math.max(0, s.measlesLoad - 38 * dMonths);
          } else {
            const baseGrowth = tier === "vulnerable" ? 14.5 : 6.2;
            const growth = s.clinicTimer > 0 ? baseGrowth * 0.35 : baseGrowth;
            const clearance = s.clinicTimer > 0 ? clinicClearRate : 1.4;
            s.measlesLoad = Math.max(0, Math.min(100, s.measlesLoad + (growth - clearance) * dMonths));
          }
          if (wasActive && s.measlesLoad <= 4) {
            s.measlesLoad = 0;
            this.stats.outbreaksContained += 1;
            this.callbacks.onFloatText?.(s.id, "OUTBREAK CONTAINED", "#34d399");
          }
        }
        if (s.measlesLoad > 12 && tier !== "bastion" && s.integrity > 0) {
          const severity = s.measlesLoad / 100;
          const tierFactor = tier === "vulnerable" ? 1 : 0.52;
          const clinicFactor = s.clinicTimer > 0 ? 0.45 : 1;
          const loss = 15.5 * severity * tierFactor * clinicFactor * amnesiaMult * dMonths;
          s.integrity = Math.max(0, s.integrity - loss);
          s.secondaryRisk = Math.min(100, s.secondaryRisk + loss * 1.15);
          if (loss > 0.05) {
            s.amnesiaFlash = Math.max(s.amnesiaFlash, 0.35);
            if (this.amnesiaSfxCooldown <= 0 && s.measlesLoad > 35) {
              this.amnesiaSfxCooldown = 3.2;
              this.callbacks.onSfx?.("amnesia_hit", 0.48);
            }
          }
        } else if (s.measlesLoad === 0 && s.secondaryRisk > 8) {
          s.secondaryRisk = Math.max(8, s.secondaryRisk - 1.2 * dMonths);
        }
      }
      this.jumpCheckAccum += dMonths;
      if (this.jumpCheckAccum >= 0.45) {
        this.jumpCheckAccum -= 0.45;
        this.processTransmissionJumps();
      }
      this.secondaryCheckAccum += dMonths;
      if (this.secondaryCheckAccum >= 1.25) {
        this.secondaryCheckAccum -= 1.25;
        this.processSecondaryInfections();
      }
      const avgCov = this.getAvgCoverage();
      if (avgCov > this.stats.peakCoverage) this.stats.peakCoverage = avgCov;
      const avgInt = this.getAvgIntegrity();
      const aliveVaults = this.sectors.filter((s) => s.integrity > 0).length;
      if (avgInt <= 0 || aliveVaults === 0) {
        this.finishSimulation(
          false,
          "All Memory B- and T-Cell archives were wiped out by unchecked Immune Amnesia."
        );
        return;
      }
      if (this.monthFloat >= TOTAL_MONTHS) {
        if (avgInt >= WIN_INTEGRITY_THRESHOLD) {
          this.finishSimulation(
            true,
            `You protected ${Math.round(avgInt)}% of community immune memory across 24 months by reinforcing 95% Herd-Immunity shields.`
          );
        } else {
          this.finishSimulation(
            false,
            `At Month 24, Immune Memory Integrity fell to ${Math.round(avgInt)}% (below the 50% preservation threshold), leaving the community exposed to past diseases.`
          );
        }
        return;
      }
      this.emitChange();
    }
    spawnWave(count, intensity, label) {
      const candidates = this.sectors.filter((s) => s.coverage < 95 && s.measlesLoad < 25).sort((a, b) => a.coverage - b.coverage);
      if (candidates.length === 0) {
        this.setBanner("All sectors at 95%+ Herd Immunity \u2014 Measles wave completely blocked!", "success", 4);
        this.callbacks.onSfx?.("threshold_lock", 0.8);
        return;
      }
      const picked = candidates.slice(0, Math.min(count, candidates.length));
      for (const target of picked) {
        target.measlesLoad = Math.min(100, Math.max(target.measlesLoad, intensity));
        target.amnesiaFlash = 0.8;
        this.callbacks.onFloatText?.(target.id, "MEASLES OUTBREAK!", "#fb7185");
      }
      this.setBanner(label, "danger", 5);
      this.callbacks.onSfx?.("outbreak_alert", 0.78);
    }
    processTransmissionJumps() {
      for (const src of this.sectors) {
        if (src.measlesLoad < 24 || src.quarantineTimer > 0) continue;
        const neighbors = getNeighbors(src.id);
        for (const nId of neighbors) {
          const dst = this.sectors[nId];
          if (dst.quarantineTimer > 0 || dst.measlesLoad >= 20) continue;
          const dstTier = getShieldTier(dst.coverage);
          if (dstTier === "bastion") {
            if (this.rng() < 0.28) {
              this.callbacks.onJumpArc?.(src.id, dst.id, true);
            }
            continue;
          }
          const bastionBuffer = getNeighbors(dst.id).filter(
            (id) => this.sectors[id].coverage >= 95
          ).length * 0.15;
          let jumpProb = dstTier === "vulnerable" ? 0.42 : 0.22;
          jumpProb *= src.measlesLoad / 65;
          if (src.clinicTimer > 0) jumpProb *= 0.45;
          jumpProb = Math.max(0.04, jumpProb * Math.max(0.4, 1 - bastionBuffer));
          if (this.rng() < jumpProb) {
            dst.measlesLoad = Math.max(dst.measlesLoad, 24);
            this.callbacks.onJumpArc?.(src.id, dst.id, false);
            this.callbacks.onFloatText?.(dst.id, "CHAIN JUMP!", "#fb7185");
            this.callbacks.onSfx?.("outbreak_alert", 0.55);
            if (dstTier === "partial") {
              this.setBanner(
                `Measles jumped into ${dst.name} (${Math.round(dst.coverage)}%) \u2014 70\u201394% partial coverage cannot stop transmission!`,
                "danger",
                4.2
              );
            }
          }
        }
      }
    }
    processSecondaryInfections() {
      for (const s of this.sectors) {
        if (s.secondaryRisk >= 40 && s.integrity > 0) {
          const flareChance = (s.secondaryRisk - 30) / 100;
          if (this.rng() < flareChance) {
            const hit = Math.round(5 + (s.secondaryRisk - 35) * 0.1);
            s.integrity = Math.max(0, s.integrity - hit);
            this.rp = Math.max(0, this.rp - 4);
            this.stats.secondarySurges += 1;
            s.amnesiaFlash = 0.7;
            this.callbacks.onFloatText?.(s.id, `2ND INFECTION -${hit}%`, "#f43f5e");
            this.setBanner(
              `Secondary Infection hit ${s.name} due to Immune Amnesia! Deploy Antiviral Boosters.`,
              "danger",
              3.8
            );
            this.callbacks.onSfx?.("amnesia_hit", 0.65);
            break;
          }
        }
      }
    }
    finishSimulation(victory, reason) {
      this.screen = "gameover";
      this.stats.victory = victory;
      this.stats.endReason = reason;
      this.callbacks.onSfx?.(victory ? "victory" : "collapse", 0.85);
      this.emitChange();
    }
    setBanner(text, kind, durationSec) {
      this.bannerText = text;
      this.bannerKind = kind;
      this.bannerTimer = durationSec;
    }
    getSnapshot() {
      const nextRes = this.getNextResearchStep();
      return {
        screen: this.screen,
        monthFloat: this.monthFloat,
        monthDisplay: Math.min(TOTAL_MONTHS, Math.floor(this.monthFloat) + 1),
        totalMonths: TOTAL_MONTHS,
        paused: this.paused,
        speed: this.speed,
        rp: Math.floor(this.rp),
        monthlyIncome: this.getMonthlyIncome(),
        avgCoverage: Math.round(this.getAvgCoverage()),
        avgIntegrity: Math.round(this.getAvgIntegrity()),
        avgSecondaryRisk: Math.round(this.getAvgSecondaryRisk()),
        bastionCount: this.getBastionCount(),
        activeOutbreaks: this.getActiveOutbreakCount(),
        selectedTool: this.selectedTool,
        selectedSectorId: this.selectedSectorId,
        research: { ...this.research },
        nextResearchCost: nextRes ? nextRes.cost : 0,
        nextResearchLabel: nextRes ? nextRes.label : "MAXED",
        sectors: this.sectors.map((s) => ({ ...s })),
        stats: { ...this.stats },
        bannerText: this.bannerText,
        bannerKind: this.bannerKind,
        bannerTimer: this.bannerTimer
      };
    }
    emitChange() {
      this.callbacks.onStateChange?.(this.getSnapshot());
    }
  };

  // src/ui.ts
  var BastionUI = class {
    sim;
    audio;
    topHud = document.getElementById("top-hud");
    bottomHud = document.getElementById("bottom-hud");
    titleModal = document.getElementById("title-modal");
    summaryModal = document.getElementById("summary-modal");
    alertBanner = document.getElementById("alert-banner");
    hudMonth = document.getElementById("hud-month");
    hudTimelineFill = document.getElementById("hud-timeline-fill");
    hudRp = document.getElementById("hud-rp");
    hudIncome = document.getElementById("hud-income");
    hudCoverage = document.getElementById("hud-coverage");
    hudBastions = document.getElementById("hud-bastions");
    hudIntegrity = document.getElementById("hud-integrity");
    hudRisk = document.getElementById("hud-risk");
    hudActiveOutbreaks = document.getElementById("hud-active-outbreaks");
    btnPause = document.getElementById("btn-pause");
    btnSpeed = document.getElementById("btn-speed");
    btnMute = document.getElementById("btn-mute");
    btnStart = document.getElementById("btn-start");
    btnRestart = document.getElementById("btn-restart");
    costResearch = document.getElementById("cost-research");
    descResearch = document.getElementById("desc-research");
    descVaccinate = document.getElementById("desc-vaccinate");
    inspName = document.getElementById("insp-name");
    inspTier = document.getElementById("insp-tier");
    inspCov = document.getElementById("insp-cov");
    inspMem = document.getElementById("insp-mem");
    inspRsk = document.getElementById("insp-rsk");
    summaryEyebrow = document.getElementById("summary-eyebrow");
    summaryTitle = document.getElementById("summary-title");
    summaryCopy = document.getElementById("summary-copy");
    statMemory = document.getElementById("stat-memory");
    statPeakCov = document.getElementById("stat-peak-cov");
    statContained = document.getElementById("stat-contained");
    statBastions = document.getElementById("stat-bastions");
    toolButtons = [];
    constructor(sim, audio) {
      this.sim = sim;
      this.audio = audio;
      const isCoarse = window.matchMedia?.("(pointer: coarse)").matches;
      const hint = document.getElementById("controls-hint");
      if (hint && isCoarse) {
        hint.textContent = "Tap an action tool below, then tap any sector to deploy";
      }
      this.toolButtons = Array.from(document.querySelectorAll(".tool-btn"));
      for (const btn of this.toolButtons) {
        btn.addEventListener("click", () => {
          this.audio.unlockAndStartBgm();
          const tool = btn.dataset.tool;
          this.sim.selectTool(tool);
        });
      }
      this.btnStart.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.audio.play("shield_up", 0.7);
        this.sim.start();
      });
      this.btnRestart.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.audio.play("shield_up", 0.7);
        this.sim.reset("playing");
      });
      this.btnPause.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.sim.togglePause();
      });
      this.btnSpeed.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.sim.toggleSpeed();
      });
      this.btnMute.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.audio.toggleMute();
        this.syncMuteLabel();
      });
      window.addEventListener("keydown", (ev) => {
        if (ev.code === "KeyM") {
          this.audio.unlockAndStartBgm();
          this.audio.toggleMute();
          this.syncMuteLabel();
        }
      });
      this.syncMuteLabel();
    }
    syncMuteLabel() {
      const muted = this.audio.isMuted();
      this.btnMute.textContent = muted ? "MUTED" : "SFX ON";
      this.btnMute.classList.toggle("active", !muted);
    }
    render(snap) {
      const playing = snap.screen === "playing";
      const isTitle = snap.screen === "title";
      const isOver = snap.screen === "gameover";
      this.topHud.classList.toggle("hidden", !playing);
      this.bottomHud.classList.toggle("hidden", !playing);
      this.titleModal.classList.toggle("hidden", !isTitle);
      this.summaryModal.classList.toggle("hidden", !isOver);
      const mStr = String(snap.monthDisplay).padStart(2, "0");
      this.hudMonth.textContent = `M${mStr} / ${snap.totalMonths}`;
      this.hudTimelineFill.style.width = `${Math.min(100, snap.monthFloat / snap.totalMonths * 100)}%`;
      this.hudRp.textContent = `${snap.rp} RP`;
      this.hudIncome.textContent = `+${snap.monthlyIncome}/mo`;
      this.hudCoverage.textContent = `${snap.avgCoverage}%`;
      this.hudCoverage.style.color = snap.avgCoverage >= 95 ? "#34d399" : snap.avgCoverage >= 70 ? "#fde047" : "#fb7185";
      this.hudBastions.textContent = `${snap.bastionCount}/12 at 95%+`;
      this.hudIntegrity.textContent = `${snap.avgIntegrity}%`;
      this.hudIntegrity.style.color = snap.avgIntegrity >= 70 ? "#34d399" : snap.avgIntegrity >= 50 ? "#fde047" : "#fb7185";
      this.hudRisk.textContent = `${snap.avgSecondaryRisk}%`;
      this.hudRisk.style.color = snap.avgSecondaryRisk >= 40 ? "#fb7185" : snap.avgSecondaryRisk >= 22 ? "#fde047" : "#38bdf8";
      this.hudActiveOutbreaks.textContent = snap.activeOutbreaks === 1 ? "1 active" : `${snap.activeOutbreaks} active`;
      this.btnPause.textContent = snap.paused ? "PLAY" : "PAUSE";
      this.btnPause.classList.toggle("active", snap.paused);
      this.btnSpeed.textContent = `${snap.speed}x`;
      this.btnSpeed.classList.toggle("active", snap.speed === 2);
      if (playing && snap.bannerText) {
        this.alertBanner.textContent = snap.bannerText;
        this.alertBanner.className = `visible ${snap.bannerKind === "info" ? "" : snap.bannerKind}`;
      } else {
        this.alertBanner.className = "";
      }
      const vaxGain = 12 + snap.research.vaccineEfficacy * 3;
      this.descVaccinate.textContent = `+${vaxGain}% toward 95%`;
      if (snap.nextResearchCost > 0) {
        this.costResearch.textContent = `${snap.nextResearchCost} RP`;
        this.descResearch.textContent = `L${snap.research.totalLevel} \xB7 ${snap.nextResearchLabel}`;
      } else {
        this.costResearch.textContent = "MAX";
        this.descResearch.textContent = "All 6 upgrades active";
      }
      for (const btn of this.toolButtons) {
        const tool = btn.dataset.tool;
        btn.classList.toggle("selected", tool === snap.selectedTool && tool !== "research");
        const cost = tool === "research" ? snap.nextResearchCost : TOOL_COSTS[tool];
        const unavailable = tool === "research" && cost === 0 || snap.rp < cost;
        btn.classList.toggle("disabled", unavailable);
      }
      const sec = snap.sectors[snap.selectedSectorId];
      if (sec) {
        const tier = getShieldTier(sec.coverage);
        this.inspName.textContent = sec.name;
        this.inspCov.textContent = `${Math.round(sec.coverage)}%`;
        this.inspMem.textContent = `${Math.round(sec.integrity)}%`;
        this.inspRsk.textContent = `${Math.round(sec.secondaryRisk)}%`;
        if (tier === "bastion") {
          this.inspTier.textContent = "95%+ HERD SHIELD";
          this.inspTier.className = "insp-badge badge-herd";
        } else if (tier === "partial") {
          this.inspTier.textContent = "70\u201394% PARTIAL";
          this.inspTier.className = "insp-badge badge-part";
        } else {
          this.inspTier.textContent = "<70% VULNERABLE";
          this.inspTier.className = "insp-badge badge-vuln";
        }
      }
      if (isOver) {
        this.summaryEyebrow.textContent = snap.stats.victory ? "24-Month Simulation Complete" : "Archive Integrity Critical";
        this.summaryTitle.textContent = snap.stats.victory ? "ARCHIVE PRESERVED" : "ARCHIVE COLLAPSE";
        this.summaryCopy.textContent = snap.stats.endReason;
        this.statMemory.textContent = `${snap.avgIntegrity}%`;
        this.statPeakCov.textContent = `${Math.round(snap.stats.peakCoverage)}%`;
        this.statContained.textContent = String(snap.stats.outbreaksContained);
        this.statBastions.textContent = `${snap.bastionCount} / 12`;
      }
    }
  };

  // src/main.ts
  async function bootstrap() {
    if (document.fonts && document.fonts.ready) {
      try {
        await document.fonts.ready;
      } catch {
      }
    }
    const audio = new BastionAudio();
    void audio.init();
    const scene = new BastionScene();
    let ui = null;
    const handleState = {
      screen: "title",
      score: 0,
      lives: 12,
      month: 1,
      rp: 85,
      avgCoverage: 70,
      avgIntegrity: 100,
      avgSecondaryRisk: 8,
      bastionCount: 0,
      activeOutbreaks: 0,
      paused: false,
      speed: 1,
      player: {
        selectedTool: "vaccinate",
        selectedSectorId: 5,
        researchLevel: 0
      }
    };
    function syncWindowHandle(snap) {
      handleState.screen = snap.screen;
      handleState.score = Math.round(
        snap.avgIntegrity * 10 + snap.bastionCount * 40 + snap.stats.outbreaksContained * 50
      );
      handleState.lives = snap.sectors.filter((s) => s.integrity > 0).length;
      handleState.month = snap.monthDisplay;
      handleState.rp = snap.rp;
      handleState.avgCoverage = snap.avgCoverage;
      handleState.avgIntegrity = snap.avgIntegrity;
      handleState.avgSecondaryRisk = snap.avgSecondaryRisk;
      handleState.bastionCount = snap.bastionCount;
      handleState.activeOutbreaks = snap.activeOutbreaks;
      handleState.paused = snap.paused;
      handleState.speed = snap.speed;
      handleState.player.selectedTool = snap.selectedTool;
      handleState.player.selectedSectorId = snap.selectedSectorId;
      handleState.player.researchLevel = snap.research.totalLevel;
    }
    const sim = new BastionSimulation({
      onSfx: (key, vol) => audio.play(key, vol),
      onFloatText: (sectorId, text, color) => scene.spawnFloatingText(sectorId, text, color),
      onJumpArc: (fromId, toId, blocked) => scene.spawnJumpArc(fromId, toId, blocked),
      onStateChange: (snap) => {
        ui?.render(snap);
        syncWindowHandle(snap);
      }
    });
    scene.setSimulation(sim);
    ui = new BastionUI(sim, audio);
    const host = document.getElementById("phaser-host");
    const game = new import_phaser2.default.Game({
      type: import_phaser2.default.AUTO,
      parent: host,
      backgroundColor: "#070d19",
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
    game.events.once("ready", () => {
      const canvas = game.canvas;
      if (canvas) {
        canvas.addEventListener("webglcontextlost", (e) => {
          e.preventDefault();
        });
      }
    });
    window.game = {
      state: handleState,
      sim(seconds) {
        if (sim.screen === "title") {
          sim.start();
        }
        const stepSize = 1 / 30;
        let remaining = Math.max(0, seconds);
        while (remaining > 0) {
          const dt = Math.min(stepSize, remaining);
          sim.step(dt, true);
          remaining -= dt;
        }
        const snap = sim.getSnapshot();
        syncWindowHandle(snap);
        ui?.render(snap);
      },
      pause() {
        sim.setPaused(true);
      },
      resume() {
        sim.setPaused(false);
      },
      restart() {
        sim.reset("playing");
      },
      applyTool(tool, sectorId) {
        if (tool === "research") return sim.investResearch();
        return sim.applyToolToSector(sectorId ?? sim.selectedSectorId, tool);
      }
    };
    const initialSnap = sim.getSnapshot();
    ui.render(initialSnap);
    syncWindowHandle(initialSnap);
  }
  void bootstrap();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLWpvVFNweS9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uL3NyYy9tYWluLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0udHMiLCAiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpby50cyIsICIuLi9zcmMvYXVkaW8udHMiLCAiLi4vc3JjL3NjZW5lcy9CYXN0aW9uU2NlbmUudHMiLCAiLi4vc3JjL2NvbmZpZy50cyIsICIuLi9zcmMvc2ltdWxhdGlvbi50cyIsICIuLi9zcmMvdWkudHMiXSwKICAic291cmNlc0NvbnRlbnQiOiBbIm1vZHVsZS5leHBvcnRzID0gZ2xvYmFsVGhpcy5QaGFzZXI7XG4iLCAiaW1wb3J0IFBoYXNlciBmcm9tICdwaGFzZXInO1xuaW1wb3J0IHsgQmFzdGlvbkF1ZGlvIH0gZnJvbSAnLi9hdWRpbyc7XG5pbXBvcnQgeyBCYXN0aW9uU2NlbmUgfSBmcm9tICcuL3NjZW5lcy9CYXN0aW9uU2NlbmUnO1xuaW1wb3J0IHsgQmFzdGlvblNpbXVsYXRpb24gfSBmcm9tICcuL3NpbXVsYXRpb24nO1xuaW1wb3J0IHsgVG9vbElkIH0gZnJvbSAnLi90eXBlcyc7XG5pbXBvcnQgeyBCYXN0aW9uVUkgfSBmcm9tICcuL3VpJztcblxuYXN5bmMgZnVuY3Rpb24gYm9vdHN0cmFwKCk6IFByb21pc2U8dm9pZD4ge1xuICBpZiAoZG9jdW1lbnQuZm9udHMgJiYgZG9jdW1lbnQuZm9udHMucmVhZHkpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgZG9jdW1lbnQuZm9udHMucmVhZHk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBJZ25vcmUgZm9udCByZWFkaW5lc3MgZXJyb3JzIGFuZCBjb250aW51ZSBib290XG4gICAgfVxuICB9XG5cbiAgY29uc3QgYXVkaW8gPSBuZXcgQmFzdGlvbkF1ZGlvKCk7XG4gIHZvaWQgYXVkaW8uaW5pdCgpO1xuXG4gIGNvbnN0IHNjZW5lID0gbmV3IEJhc3Rpb25TY2VuZSgpO1xuICBsZXQgdWk6IEJhc3Rpb25VSSB8IG51bGwgPSBudWxsO1xuXG4gIGNvbnN0IGhhbmRsZVN0YXRlID0ge1xuICAgIHNjcmVlbjogJ3RpdGxlJyBhcyAndGl0bGUnIHwgJ3BsYXlpbmcnIHwgJ2dhbWVvdmVyJyxcbiAgICBzY29yZTogMCxcbiAgICBsaXZlczogMTIsXG4gICAgbW9udGg6IDEsXG4gICAgcnA6IDg1LFxuICAgIGF2Z0NvdmVyYWdlOiA3MCxcbiAgICBhdmdJbnRlZ3JpdHk6IDEwMCxcbiAgICBhdmdTZWNvbmRhcnlSaXNrOiA4LFxuICAgIGJhc3Rpb25Db3VudDogMCxcbiAgICBhY3RpdmVPdXRicmVha3M6IDAsXG4gICAgcGF1c2VkOiBmYWxzZSxcbiAgICBzcGVlZDogMSBhcyAxIHwgMixcbiAgICBwbGF5ZXI6IHtcbiAgICAgIHNlbGVjdGVkVG9vbDogJ3ZhY2NpbmF0ZScgYXMgVG9vbElkLFxuICAgICAgc2VsZWN0ZWRTZWN0b3JJZDogNSxcbiAgICAgIHJlc2VhcmNoTGV2ZWw6IDAsXG4gICAgfSxcbiAgfTtcblxuICBmdW5jdGlvbiBzeW5jV2luZG93SGFuZGxlKHNuYXA6IFJldHVyblR5cGU8QmFzdGlvblNpbXVsYXRpb25bJ2dldFNuYXBzaG90J10+KTogdm9pZCB7XG4gICAgaGFuZGxlU3RhdGUuc2NyZWVuID0gc25hcC5zY3JlZW47XG4gICAgaGFuZGxlU3RhdGUuc2NvcmUgPSBNYXRoLnJvdW5kKFxuICAgICAgc25hcC5hdmdJbnRlZ3JpdHkgKiAxMCArIHNuYXAuYmFzdGlvbkNvdW50ICogNDAgKyBzbmFwLnN0YXRzLm91dGJyZWFrc0NvbnRhaW5lZCAqIDUwXG4gICAgKTtcbiAgICBoYW5kbGVTdGF0ZS5saXZlcyA9IHNuYXAuc2VjdG9ycy5maWx0ZXIoKHMpID0+IHMuaW50ZWdyaXR5ID4gMCkubGVuZ3RoO1xuICAgIGhhbmRsZVN0YXRlLm1vbnRoID0gc25hcC5tb250aERpc3BsYXk7XG4gICAgaGFuZGxlU3RhdGUucnAgPSBzbmFwLnJwO1xuICAgIGhhbmRsZVN0YXRlLmF2Z0NvdmVyYWdlID0gc25hcC5hdmdDb3ZlcmFnZTtcbiAgICBoYW5kbGVTdGF0ZS5hdmdJbnRlZ3JpdHkgPSBzbmFwLmF2Z0ludGVncml0eTtcbiAgICBoYW5kbGVTdGF0ZS5hdmdTZWNvbmRhcnlSaXNrID0gc25hcC5hdmdTZWNvbmRhcnlSaXNrO1xuICAgIGhhbmRsZVN0YXRlLmJhc3Rpb25Db3VudCA9IHNuYXAuYmFzdGlvbkNvdW50O1xuICAgIGhhbmRsZVN0YXRlLmFjdGl2ZU91dGJyZWFrcyA9IHNuYXAuYWN0aXZlT3V0YnJlYWtzO1xuICAgIGhhbmRsZVN0YXRlLnBhdXNlZCA9IHNuYXAucGF1c2VkO1xuICAgIGhhbmRsZVN0YXRlLnNwZWVkID0gc25hcC5zcGVlZDtcbiAgICBoYW5kbGVTdGF0ZS5wbGF5ZXIuc2VsZWN0ZWRUb29sID0gc25hcC5zZWxlY3RlZFRvb2w7XG4gICAgaGFuZGxlU3RhdGUucGxheWVyLnNlbGVjdGVkU2VjdG9ySWQgPSBzbmFwLnNlbGVjdGVkU2VjdG9ySWQ7XG4gICAgaGFuZGxlU3RhdGUucGxheWVyLnJlc2VhcmNoTGV2ZWwgPSBzbmFwLnJlc2VhcmNoLnRvdGFsTGV2ZWw7XG4gIH1cblxuICBjb25zdCBzaW0gPSBuZXcgQmFzdGlvblNpbXVsYXRpb24oe1xuICAgIG9uU2Z4OiAoa2V5LCB2b2wpID0+IGF1ZGlvLnBsYXkoa2V5LCB2b2wpLFxuICAgIG9uRmxvYXRUZXh0OiAoc2VjdG9ySWQsIHRleHQsIGNvbG9yKSA9PiBzY2VuZS5zcGF3bkZsb2F0aW5nVGV4dChzZWN0b3JJZCwgdGV4dCwgY29sb3IpLFxuICAgIG9uSnVtcEFyYzogKGZyb21JZCwgdG9JZCwgYmxvY2tlZCkgPT4gc2NlbmUuc3Bhd25KdW1wQXJjKGZyb21JZCwgdG9JZCwgYmxvY2tlZCksXG4gICAgb25TdGF0ZUNoYW5nZTogKHNuYXApID0+IHtcbiAgICAgIHVpPy5yZW5kZXIoc25hcCk7XG4gICAgICBzeW5jV2luZG93SGFuZGxlKHNuYXApO1xuICAgIH0sXG4gIH0pO1xuXG4gIHNjZW5lLnNldFNpbXVsYXRpb24oc2ltKTtcbiAgdWkgPSBuZXcgQmFzdGlvblVJKHNpbSwgYXVkaW8pO1xuXG4gIGNvbnN0IGhvc3QgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncGhhc2VyLWhvc3QnKSE7XG4gIGNvbnN0IGdhbWUgPSBuZXcgUGhhc2VyLkdhbWUoe1xuICAgIHR5cGU6IFBoYXNlci5BVVRPLFxuICAgIHBhcmVudDogaG9zdCxcbiAgICBiYWNrZ3JvdW5kQ29sb3I6ICcjMDcwZDE5JyxcbiAgICBzY2FsZToge1xuICAgICAgbW9kZTogUGhhc2VyLlNjYWxlLlJFU0laRSxcbiAgICAgIHdpZHRoOiB3aW5kb3cuaW5uZXJXaWR0aCxcbiAgICAgIGhlaWdodDogd2luZG93LmlubmVySGVpZ2h0LFxuICAgIH0sXG4gICAgcmVuZGVyOiB7XG4gICAgICBhbnRpYWxpYXM6IHRydWUsXG4gICAgICBtaXBtYXBGaWx0ZXI6ICdMSU5FQVJfTUlQTUFQX0xJTkVBUicsXG4gICAgfSxcbiAgICBzY2VuZTogW3NjZW5lXSxcbiAgfSk7XG5cbiAgLy8gSGFuZGxlIFdlYkdMIGNvbnRleHQgbG9zcyBncmFjZWZ1bGx5XG4gIGdhbWUuZXZlbnRzLm9uY2UoJ3JlYWR5JywgKCkgPT4ge1xuICAgIGNvbnN0IGNhbnZhcyA9IGdhbWUuY2FudmFzO1xuICAgIGlmIChjYW52YXMpIHtcbiAgICAgIGNhbnZhcy5hZGRFdmVudExpc3RlbmVyKCd3ZWJnbGNvbnRleHRsb3N0JywgKGUpID0+IHtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgfSk7XG4gICAgfVxuICB9KTtcblxuICB3aW5kb3cuZ2FtZSA9IHtcbiAgICBzdGF0ZTogaGFuZGxlU3RhdGUsXG4gICAgc2ltKHNlY29uZHM6IG51bWJlcik6IHZvaWQge1xuICAgICAgaWYgKHNpbS5zY3JlZW4gPT09ICd0aXRsZScpIHtcbiAgICAgICAgc2ltLnN0YXJ0KCk7XG4gICAgICB9XG4gICAgICBjb25zdCBzdGVwU2l6ZSA9IDEgLyAzMDtcbiAgICAgIGxldCByZW1haW5pbmcgPSBNYXRoLm1heCgwLCBzZWNvbmRzKTtcbiAgICAgIHdoaWxlIChyZW1haW5pbmcgPiAwKSB7XG4gICAgICAgIGNvbnN0IGR0ID0gTWF0aC5taW4oc3RlcFNpemUsIHJlbWFpbmluZyk7XG4gICAgICAgIHNpbS5zdGVwKGR0LCB0cnVlKTtcbiAgICAgICAgcmVtYWluaW5nIC09IGR0O1xuICAgICAgfVxuICAgICAgY29uc3Qgc25hcCA9IHNpbS5nZXRTbmFwc2hvdCgpO1xuICAgICAgc3luY1dpbmRvd0hhbmRsZShzbmFwKTtcbiAgICAgIHVpPy5yZW5kZXIoc25hcCk7XG4gICAgfSxcbiAgICBwYXVzZSgpOiB2b2lkIHtcbiAgICAgIHNpbS5zZXRQYXVzZWQodHJ1ZSk7XG4gICAgfSxcbiAgICByZXN1bWUoKTogdm9pZCB7XG4gICAgICBzaW0uc2V0UGF1c2VkKGZhbHNlKTtcbiAgICB9LFxuICAgIHJlc3RhcnQoKTogdm9pZCB7XG4gICAgICBzaW0ucmVzZXQoJ3BsYXlpbmcnKTtcbiAgICB9LFxuICAgIGFwcGx5VG9vbCh0b29sOiBUb29sSWQsIHNlY3RvcklkPzogbnVtYmVyKTogYm9vbGVhbiB7XG4gICAgICBpZiAodG9vbCA9PT0gJ3Jlc2VhcmNoJykgcmV0dXJuIHNpbS5pbnZlc3RSZXNlYXJjaCgpO1xuICAgICAgcmV0dXJuIHNpbS5hcHBseVRvb2xUb1NlY3RvcihzZWN0b3JJZCA/PyBzaW0uc2VsZWN0ZWRTZWN0b3JJZCwgdG9vbCk7XG4gICAgfSxcbiAgfTtcblxuICAvLyBJbml0aWFsIFVJIHJlbmRlclxuICBjb25zdCBpbml0aWFsU25hcCA9IHNpbS5nZXRTbmFwc2hvdCgpO1xuICB1aS5yZW5kZXIoaW5pdGlhbFNuYXApO1xuICBzeW5jV2luZG93SGFuZGxlKGluaXRpYWxTbmFwKTtcbn1cblxudm9pZCBib290c3RyYXAoKTtcbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgUGxhdGZvcm0gc3RvcmFnZSwgYXV0by1zYXZlLCBhbmQgdG91Y2gtZ2FtZXBhZCBoZWxwZXJzIGZvclxuICogUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogV3JhcHMgYHdpbmRvdy5waWxsb3dmb3J0Py5zdG9yYWdlYCAod2l0aCBhIHNhZmUgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2sgZm9yXG4gKiBsb2NhbCBwbGF5dGVzdHMgYW5kIHN0YW5kYWxvbmUgcHJldmlld3MpIGFuZCBgd2luZG93LnBpbGxvd2ZvcnQ/LmdhbWVwYWRgXG4gKiBzbyBnYW1lcyBkbyBub3QgbmVlZCB0byByZS1pbXBsZW1lbnQgcGVyc2lzdGVuY2UgcGx1bWJpbmcgb3IgcmVhZCBTREsgYC5kLnRzYFxuICogZmlsZXMgb24gZXZlcnkgYnVpbGQuXG4gKi9cblxuLyoqIEEgdG91Y2gtZ2FtZXBhZCBidXR0b24gc3BlYyBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IHR5cGUgR2FtZXBhZEJ1dHRvbiA9IHRydWUgfCBzdHJpbmcgfCB7bGFiZWw6IHN0cmluZzsga2V5OiBzdHJpbmd9O1xuXG4vKiogVG91Y2gtZ2FtZXBhZCBjb250cm9sIGxheW91dCBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBHYW1lcGFkQ29udHJvbHMge1xuICBkcGFkPzogdHJ1ZSB8ICdhcnJvd3MnIHwgJ3dhc2QnO1xuICBhPzogR2FtZXBhZEJ1dHRvbjtcbiAgYj86IEdhbWVwYWRCdXR0b247XG4gIHg/OiBHYW1lcGFkQnV0dG9uO1xuICB5PzogR2FtZXBhZEJ1dHRvbjtcbiAgbG9vaz86IChkeDogbnVtYmVyLCBkeTogbnVtYmVyKSA9PiB2b2lkO1xuICB6b29tPzogdHJ1ZTtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHJlZ2lzdGVyQXV0b1NhdmUoKSwgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvc3RvcmFnZS5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXV0b1NhdmVPcHRpb25zIHtcbiAgLyoqIFBlcmlvZGljIHNhdmUgaW50ZXJ2YWwgaW4gbXMgKGRlZmF1bHQgMTAwMDAsIG1pbiAxMDAwOyAwIGRpc2FibGVzKS4gKi9cbiAgaW50ZXJ2YWxNcz86IG51bWJlcjtcbiAgLyoqIFdoZW4gc2V0LCBwZXJzaXN0cyB0aGUgY2FsbGJhY2sncyByZXR1cm4gdmFsdWUgdW5kZXIgdGhpcyBzaW5nbGUga2V5LiAqL1xuICBrZXk/OiBzdHJpbmc7XG59XG5cbi8qKiBDYWxsYmFjayBwYXNzZWQgdG8gcmVnaXN0ZXJBdXRvU2F2ZSgpLiAqL1xuZXhwb3J0IHR5cGUgQXV0b1NhdmVDYWxsYmFjayA9IChcbiAgcmVhc29uOiBzdHJpbmcsXG4pID0+XG4gIHwgUmVjb3JkPHN0cmluZywgdW5rbm93bj5cbiAgfCB1bmtub3duXG4gIHwgdm9pZFxuICB8IFByb21pc2U8UmVjb3JkPHN0cmluZywgdW5rbm93bj4gfCB1bmtub3duIHwgdm9pZD47XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0U3RvcmFnZSB7XG4gIGdldDxUID0gdW5rbm93bj4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZT86IFQpOiBQcm9taXNlPFQgfCBudWxsPjtcbiAgc2V0PFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD47XG4gIGRlbGV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD47XG4gIG9uQXV0b1NhdmUoY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssIG9wdGlvbnM/OiBBdXRvU2F2ZU9wdGlvbnMpOiAoKSA9PiB2b2lkO1xufVxuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydEdsb2JhbCB7XG4gIHN0b3JhZ2U/OiBQaWxsb3dmb3J0U3RvcmFnZTtcbiAgZ2FtZXBhZD86IHtcbiAgICBzZXRDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQ7XG4gIH07XG59XG5cbi8qKlxuICogTWF4IHRpbWUgKG1zKSB0byB3YWl0IGZvciB0aGUgcGFyZW50LWZyYW1lIHN0b3JhZ2UgYnJpZGdlIGJlZm9yZSBmYWxsaW5nIGJhY2tcbiAqIHRvIGBsb2NhbFN0b3JhZ2VgLiBQcmV2ZW50cyAxNXMgZnJlZXplcyB3aGVuIGEgZ2FtZSBpcyBlbWJlZGRlZCBpbiBhbiBpZnJhbWVcbiAqIHdpdGhvdXQgUGlsbG93Zm9ydCdzIHN0b3JhZ2UgaG9zdCAoZS5nLiBaaXBsaW5lIFN4UyBvciBDcm93ZFBpeCkuXG4gKi9cbmNvbnN0IEhPU1RfU1RPUkFHRV9USU1FT1VUX01TID0gMjAwMDtcblxuLyoqIFN0b3JhZ2UgaW5zdGFuY2VzIHRoYXQgdGltZWQgb3V0IHdpdGggbm8gaG9zdCByZXNwb25kZXIgKGNpcmN1aXQgYnJlYWtlcikuICovXG5jb25zdCB0aW1lZE91dFN0b3JhZ2VzID0gbmV3IFdlYWtTZXQ8UGlsbG93Zm9ydFN0b3JhZ2U+KCk7XG5cbmZ1bmN0aW9uIGdldFBpbGxvd2ZvcnQoKTogUGlsbG93Zm9ydEdsb2JhbCB8IHVuZGVmaW5lZCB7XG4gIHJldHVybiAoZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9KS5waWxsb3dmb3J0O1xufVxuXG5mdW5jdGlvbiBjYWxsSG9zdFN0b3JhZ2U8VD4oXG4gIHN0b3JhZ2U6IFBpbGxvd2ZvcnRTdG9yYWdlLFxuICBmbjogKCkgPT4gUHJvbWlzZTxUPixcbik6IFByb21pc2U8VD4ge1xuICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gUHJvbWlzZS5yZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICB9XG4gIHJldHVybiBuZXcgUHJvbWlzZTxUPigocmVzb2x2ZSwgcmVqZWN0KSA9PiB7XG4gICAgbGV0IHNldHRsZWQgPSBmYWxzZTtcbiAgICBjb25zdCB0aW1lciA9IHNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgaWYgKHNldHRsZWQpIHJldHVybjtcbiAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgdGltZWRPdXRTdG9yYWdlcy5hZGQoc3RvcmFnZSk7XG4gICAgICBjb25zb2xlLndhcm4oXG4gICAgICAgICdbd2ViLWtpdF0gaG9zdCBzdG9yYWdlIHRpbWVkIG91dDsgZmFsbGluZyBiYWNrIHRvIGxvY2FsU3RvcmFnZSBmb3IgdGhpcyBzZXNzaW9uLicsXG4gICAgICApO1xuICAgICAgcmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgICB9LCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyk7XG5cbiAgICBQcm9taXNlLnJlc29sdmUoKVxuICAgICAgLnRoZW4oZm4pXG4gICAgICAudGhlbihcbiAgICAgICAgKHZhbHVlKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVzb2x2ZSh2YWx1ZSk7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgICAoZXJyKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVqZWN0KGVycik7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgKTtcbiAgfSk7XG59XG5cbmZ1bmN0aW9uIHJlYWRMb2NhbFN0b3JhZ2U8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFQge1xuICB0cnkge1xuICAgIGNvbnN0IHJhdyA9IGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5nZXRJdGVtKGtleSk7XG4gICAgaWYgKHJhdyA9PT0gbnVsbCB8fCByYXcgPT09IHVuZGVmaW5lZCkgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgICByZXR1cm4gSlNPTi5wYXJzZShyYXcpIGFzIFQ7XG4gIH0gY2F0Y2gge1xuICAgIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gIH1cbn1cblxuZnVuY3Rpb24gd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5OiBzdHJpbmcsIHZhbHVlOiB1bmtub3duKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgaWYgKHZhbHVlID09PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGNvbnN0IHNlcmlhbGl6ZWQgPSBKU09OLnN0cmluZ2lmeSh2YWx1ZSk7XG4gICAgaWYgKHNlcmlhbGl6ZWQgIT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnNldEl0ZW0oa2V5LCBzZXJpYWxpemVkKTtcbiAgICB9XG4gIH0gY2F0Y2gge1xuICAgIC8vIE9wYXF1ZSBibG9iOiBpZnJhbWVzIGFuZCBxdW90YSBlcnJvcnMgdGhyb3c7IGlnbm9yZSBzYWZlbHkuXG4gIH1cbn1cblxuLyoqXG4gKiBSZWFkcyBwZXJzaXN0ZWQgSlNPTiBmb3IgYGtleWAsIGZhbGxpbmcgYmFjayB0byBgbG9jYWxTdG9yYWdlYCBhbmQgdGhlblxuICogYGRlZmF1bHRWYWx1ZWAgd2hlbiBtaXNzaW5nIG9yIHVucmVhZGFibGUuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBsb2FkU3RhdGU8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZ2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IHZhbHVlID0gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+XG4gICAgICAgIHN0b3JhZ2UuZ2V0PFQ+KGtleSwgZGVmYXVsdFZhbHVlKSxcbiAgICAgICk7XG4gICAgICByZXR1cm4gdmFsdWUgPT09IG51bGwgfHwgdmFsdWUgPT09IHVuZGVmaW5lZCA/IGRlZmF1bHRWYWx1ZSA6IHZhbHVlO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgcmV0dXJuIHJlYWRMb2NhbFN0b3JhZ2Uoa2V5LCBkZWZhdWx0VmFsdWUpO1xufVxuXG4vKipcbiAqIFBlcnNpc3RzIEpTT04tc2VyaWFsaXphYmxlIGB2YWx1ZWAgdW5kZXIgYGtleWAgdmlhIHBsYXRmb3JtIHN0b3JhZ2UsIGZhbGxpbmdcbiAqIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAuIE5ldmVyIHRocm93cyBvbiBzdG9yYWdlIHVuYXZhaWxhYmlsaXR5LlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gc2F2ZVN0YXRlPFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uc2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIHJldHVybiBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5zZXQoa2V5LCB2YWx1ZSkpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5LCB2YWx1ZSk7XG4gIHJldHVybiB2YWx1ZTtcbn1cblxuLyoqIERlbGV0ZXMgYGtleWAgZnJvbSBwbGF0Zm9ybSBzdG9yYWdlIChvciBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjaykuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gZGVsZXRlU3RhdGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmRlbGV0ZSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5kZWxldGUoa2V5KSk7XG4gICAgICByZXR1cm47XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB0cnkge1xuICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpbiBvcGFxdWUgaWZyYW1lcy5cbiAgfVxufVxuXG5mdW5jdGlvbiBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiB2b2lkIHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIHdyaXRlTG9jYWxTdG9yYWdlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBmb3IgKGNvbnN0IFtrLCB2XSBvZiBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KSkge1xuICAgICAgaWYgKHYgIT09IHVuZGVmaW5lZCkgd3JpdGVMb2NhbFN0b3JhZ2Uoaywgdik7XG4gICAgfVxuICB9XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogUHJvbWlzZTx2b2lkPiB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICBhd2FpdCBzYXZlU3RhdGUob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPilcbiAgICAgICAgLmZpbHRlcigoWywgdl0pID0+IHYgIT09IHVuZGVmaW5lZClcbiAgICAgICAgLm1hcCgoW2ssIHZdKSA9PiBzYXZlU3RhdGUoaywgdikpLFxuICAgICk7XG4gIH1cbn1cblxuLyoqXG4gKiBSZWdpc3RlcnMgYW4gYXV0by1zYXZlIGNhbGxiYWNrIHVzaW5nIGBwaWxsb3dmb3J0LnN0b3JhZ2Uub25BdXRvU2F2ZWAgd2hlblxuICogYXZhaWxhYmxlLCBvciBmYWxscyBiYWNrIHRvIGB2aXNpYmlsaXR5Y2hhbmdlYCwgYHBhZ2VoaWRlYCwgYW5kIGEgcGVyaW9kaWNcbiAqIHRpbWVyIHdyaXRpbmcgdGhyb3VnaCBgc2F2ZVN0YXRlYC4gUmV0dXJucyBgdW5zdWJzY3JpYmUoKWAuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiByZWdpc3RlckF1dG9TYXZlKFxuICBjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjayxcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zID0ge30sXG4pOiAoKSA9PiB2b2lkIHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/Lm9uQXV0b1NhdmUgJiYgIXRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIHN0b3JhZ2Uub25BdXRvU2F2ZShhc3luYyAocmVhc29uKSA9PiB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgICAgIHJldHVybiB1bmRlZmluZWQ7XG4gICAgICB9XG4gICAgICAvLyBNaXJyb3IgdG8gbG9jYWxTdG9yYWdlIChjYXVnaHQgbm8tb3AgaW4gcmVhbCBQaWxsb3dmb3J0IGdhbWUgaWZyYW1lcylcbiAgICAgIC8vIHNvIGhvc3RsZXNzIGlmcmFtZXMgc3RpbGwgcGVyc2lzdCBpZiBubyBlYXJsaWVyIHJlYWQgdGltZWQgb3V0LCB3aGlsZVxuICAgICAgLy8gcmV0dXJuaW5nIGBkYXRhYCBwcmVzZXJ2ZXMgc3RvcmFnZS5qcydzIHNldEJhdGNoICsgZmx1c2hJbW1lZGlhdGUuXG4gICAgICBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKGRhdGEsIG9wdGlvbnMpO1xuICAgICAgcmV0dXJuIGRhdGE7XG4gICAgfSwgb3B0aW9ucyk7XG4gIH1cblxuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgY29uc3QgcnVuID0gYXN5bmMgKHJlYXNvbjogc3RyaW5nKSA9PiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgIH0gY2F0Y2ggKGVycm9yKSB7XG4gICAgICBjb25zb2xlLmVycm9yKCdbd2ViLWtpdF0gYXV0by1zYXZlOicsIGVycm9yKTtcbiAgICB9XG4gIH07XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IGxpc3RlbmVyT3B0cyA9IHtzaWduYWw6IGFib3J0LnNpZ25hbH07XG4gIGNvbnN0IGRvYyA9IChnbG9iYWxUaGlzIGFzIHtkb2N1bWVudD86IERvY3VtZW50fSkuZG9jdW1lbnQ7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGRvYz8uYWRkRXZlbnRMaXN0ZW5lcihcbiAgICAndmlzaWJpbGl0eWNoYW5nZScsXG4gICAgKCkgPT4ge1xuICAgICAgaWYgKGRvYz8udmlzaWJpbGl0eVN0YXRlID09PSAnaGlkZGVuJykgdm9pZCBydW4oJ3Zpc2liaWxpdHljaGFuZ2UnKTtcbiAgICB9LFxuICAgIGxpc3RlbmVyT3B0cyxcbiAgKTtcbiAgd2luPy5hZGRFdmVudExpc3RlbmVyKCdwYWdlaGlkZScsICgpID0+IHZvaWQgcnVuKCdwYWdlaGlkZScpLCBsaXN0ZW5lck9wdHMpO1xuXG4gIGNvbnN0IHJhd0ludGVydmFsID0gb3B0aW9ucy5pbnRlcnZhbE1zID8/IDEwMDAwO1xuICBsZXQgdGltZXI6IFJldHVyblR5cGU8dHlwZW9mIHNldEludGVydmFsPiB8IG51bGwgPSBudWxsO1xuICBpZiAoTnVtYmVyLmlzRmluaXRlKHJhd0ludGVydmFsKSAmJiByYXdJbnRlcnZhbCA+IDApIHtcbiAgICBjb25zdCBjbGFtcGVkTXMgPSBNYXRoLm1heCgxMDAwLCByYXdJbnRlcnZhbCk7XG4gICAgdGltZXIgPSBzZXRJbnRlcnZhbCgoKSA9PiB2b2lkIHJ1bignaW50ZXJ2YWwnKSwgY2xhbXBlZE1zKTtcbiAgfVxuXG4gIHJldHVybiAoKSA9PiB7XG4gICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgIGFib3J0LmFib3J0KCk7XG4gICAgaWYgKHRpbWVyICE9PSBudWxsKSBjbGVhckludGVydmFsKHRpbWVyKTtcbiAgfTtcbn1cblxuLyoqXG4gKiBTaG93cyBvciB1cGRhdGVzIHRvdWNoIGNvbnRyb2xzIG9uIHBob25lcywgb3IgaGlkZXMgdGhlbSB3aGVuIGBudWxsYC5cbiAqIFNhZmUgbm8tb3Agd2hlbiB0aGUgdG91Y2gtZ2FtZXBhZCBzY3JpcHQgaXMgbm90IGxvYWRlZC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHNldFRvdWNoQ29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICAoXG4gICAgICBnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH1cbiAgICApLnBpbGxvd2ZvcnQ/LmdhbWVwYWQ/LnNldENvbnRyb2xzKGNvbnRyb2xzKTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGlmIHRvdWNoLWdhbWVwYWQgaG9zdCBzY3JpcHQgaXMgdW5hdmFpbGFibGUuXG4gIH1cbn1cbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgRW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBwbHVtYmluZyBmb3IgUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogSGFuZGxlcyBmaXJzdC1nZXN0dXJlIEF1ZGlvQ29udGV4dCB1bmxvY2ssIGlmcmFtZS1zYWZlIGBmZXRjaChzdHJpbmcpYCBhdWRpb1xuICogbG9hZGluZywgbG9vcGluZyBCR00gd2l0aCBjcm9zc2ZhZGUvc3RvcCwgcmF0ZS1saW1pdGVkIG9uZS1zaG90IFNGWCwgdm9sdW1lXG4gKiBidXNlcywgYW5kIG9wdGlvbmFsIG11dGUgcGVyc2lzdGVuY2UuIENvbnRhaW5zIG5vIHByZXNldCBzb3VuZHM7IGV4cG9zZXNcbiAqIGBjb250ZXh0YCBhbmQgYHNmeEdhaW5gL2BiZ21HYWluYCBzbyBnYW1lcyB3aXRoIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzIGNhblxuICogY29ubmVjdCBpbnRvIHRoZSBzYW1lIHVubG9ja2VkLCBtdXRlLWF3YXJlIGJ1cy5cbiAqL1xuXG5pbXBvcnQge2xvYWRTdGF0ZSwgc2F2ZVN0YXRlfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcblxuLyoqIE9wdGlvbnMgZm9yIGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvT3B0aW9ucyB7XG4gIC8qKiBJbml0aWFsIEJHTSBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC41LiAqL1xuICBiZ21Wb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIFNGWCBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC44LiAqL1xuICBzZnhWb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIG11dGUgc3RhdGUgKG92ZXJyaWRkZW4gaWYgYG11dGVTdG9yYWdlS2V5YCBoYXMgYSBzYXZlZCB2YWx1ZSkuICovXG4gIG11dGVkPzogYm9vbGVhbjtcbiAgLyoqIFdoZW4gc2V0LCBsb2FkcyBhbmQgcGVyc2lzdHMgdGhlIG11dGUgYm9vbGVhbiB1bmRlciB0aGlzIHN0b3JhZ2Uga2V5LiAqL1xuICBtdXRlU3RvcmFnZUtleT86IHN0cmluZztcbiAgLyoqIERlZmF1bHQgbWluaW11bSBtcyBiZXR3ZWVuIGlkZW50aWNhbCBTRlggcGxheXMuIERlZmF1bHQgNDAuICovXG4gIGRlZmF1bHRTZnhNaW5HYXBNcz86IG51bWJlcjtcbiAgLyoqIFRlc3QgaG9vayBmb3Igc3VwcGx5aW5nIGEgZmFrZSBBdWRpb0NvbnRleHQuICovXG4gIGNyZWF0ZUNvbnRleHQ/OiAoKSA9PiBBdWRpb0NvbnRleHQ7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHRoZSBtb25vdG9uaWMgY2xvY2sgKG1zKS4gRGVmYXVsdHMgdG8gYHBlcmZvcm1hbmNlLm5vd2AuICovXG4gIG5vdz86ICgpID0+IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlCZ20oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQmdtUGxheU9wdGlvbnMge1xuICBsb29wPzogYm9vbGVhbjtcbiAgLyoqIFBlci10cmFjayBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIE9wdGlvbmFsIGZhZGUtaW4vb3V0IGR1cmF0aW9uIGluIG1zLiBEZWZhdWx0IDAuICovXG4gIGZhZGVNcz86IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlTZngoKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgU2Z4UGxheU9wdGlvbnMge1xuICAvKiogUGVyLXBsYXkgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBCYXNlIHBsYXliYWNrIHJhdGUuIERlZmF1bHQgMS4gKi9cbiAgcmF0ZT86IG51bWJlcjtcbiAgLyoqIFJhbmRvbSBcdTAwQjEgcGxheWJhY2sgcmF0ZSBzcHJlYWQgKGUuZy4gMC4wOCBcdTIxOTIgW3JhdGUtMC4wOCwgcmF0ZSswLjA4XSkuICovXG4gIGppdHRlcj86IG51bWJlcjtcbiAgLyoqIE1pbmltdW0gbXMgYmV0d2VlbiBwbGF5cyBvZiB0aGUgc2FtZSBrZXkuIERlZmF1bHRzIHRvIGBkZWZhdWx0U2Z4TWluR2FwTXNgLiAqL1xuICBtaW5HYXBNcz86IG51bWJlcjtcbn1cblxuLyoqIEhhbmRsZSByZXR1cm5lZCBieSBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb01hbmFnZXIge1xuICAvKiogVW5sb2NrZWQgQXVkaW9Db250ZXh0IChudWxsIGJlZm9yZSBmaXJzdCB1bmxvY2sgb3Igd2hlbiB1bnN1cHBvcnRlZCkuICovXG4gIHJlYWRvbmx5IGNvbnRleHQ6IEF1ZGlvQ29udGV4dCB8IG51bGw7XG4gIC8qKiBCR00gZ2FpbiBidXMgZm9yIGN1c3RvbSByb3V0aW5nLiAqL1xuICByZWFkb25seSBiZ21HYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBTRlggZ2FpbiBidXMgZm9yIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzLiAqL1xuICByZWFkb25seSBzZnhHYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBMYXppbHkgY3JlYXRlcyBhbmQgcmVzdW1lcyB0aGUgQXVkaW9Db250ZXh0OyBzYWZlIHRvIGNhbGwgcmVwZWF0ZWRseS4gKi9cbiAgdW5sb2NrKCk6IFByb21pc2U8dm9pZD47XG4gIC8qKiBQcmVsb2FkcyBuYW1lZCBhdWRpbyBVUkxzIGluIHBhcmFsbGVsOyBuZXZlciByZWplY3RzIG9uIG1pc3NpbmcgZmlsZXMuICovXG4gIGxvYWQoXG4gICAgdHJhY2tzOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmcgfCBVUkw+LFxuICApOiBQcm9taXNlPHtsb2FkZWQ6IHN0cmluZ1tdOyBmYWlsZWQ6IHN0cmluZ1tdfT47XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGxvb3BpbmcgQkdNLiAqL1xuICBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBCZ21QbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhY3RpdmUgQkdNICh3aXRoIG9wdGlvbmFsIGZhZGUtb3V0IGluIG1zKS4gKi9cbiAgc3RvcEJnbShmYWRlTXM/OiBudW1iZXIpOiB2b2lkO1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBhIG9uZS1zaG90IFNGWC4gKi9cbiAgcGxheVNmeChrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogU2Z4UGxheU9wdGlvbnMpOiB2b2lkO1xuICBzZXRNdXRlZChtdXRlZDogYm9vbGVhbik6IHZvaWQ7XG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbjtcbiAgaXNNdXRlZCgpOiBib29sZWFuO1xuICBzZXRCZ21Wb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICBzZXRTZnhWb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICAvKiogU3RvcHMgYXVkaW8sIHJlbW92ZXMgZ2VzdHVyZSBsaXN0ZW5lcnMsIGFuZCBjbG9zZXMgdGhlIEF1ZGlvQ29udGV4dC4gKi9cbiAgZGlzcG9zZSgpOiB2b2lkO1xufVxuXG5mdW5jdGlvbiBjbGFtcDAxKHY6IG51bWJlcik6IG51bWJlciB7XG4gIHJldHVybiBOdW1iZXIuaXNGaW5pdGUodikgPyBNYXRoLm1pbigxLCBNYXRoLm1heCgwLCB2KSkgOiAwO1xufVxuXG5hc3luYyBmdW5jdGlvbiByZWFkU2F2ZWRNdXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTxib29sZWFuIHwgbnVsbD4ge1xuICBjb25zdCB2YWwgPSBhd2FpdCBsb2FkU3RhdGU8Ym9vbGVhbiB8IG51bGw+KGtleSwgbnVsbCk7XG4gIHJldHVybiB0eXBlb2YgdmFsID09PSAnYm9vbGVhbicgPyB2YWwgOiBudWxsO1xufVxuXG5mdW5jdGlvbiB3cml0ZVNhdmVkTXV0ZShrZXk6IHN0cmluZywgbXV0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgdm9pZCBzYXZlU3RhdGUoa2V5LCBtdXRlZCk7XG59XG5cbi8qKiBDcmVhdGVzIGFuIGVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gbWFuYWdlciB3aXRoIGF1dG9tYXRpYyBnZXN0dXJlIHVubG9jay4gKi9cbmV4cG9ydCBmdW5jdGlvbiBjcmVhdGVBdWRpbyhvcHRpb25zOiBBdWRpb09wdGlvbnMgPSB7fSk6IEF1ZGlvTWFuYWdlciB7XG4gIGxldCBiZ21Wb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuYmdtVm9sdW1lID8/IDAuNSk7XG4gIGxldCBzZnhWb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuc2Z4Vm9sdW1lID8/IDAuOCk7XG4gIGxldCBtdXRlZCA9IEJvb2xlYW4ob3B0aW9ucy5tdXRlZCA/PyBmYWxzZSk7XG4gIGNvbnN0IG11dGVTdG9yYWdlS2V5ID0gb3B0aW9ucy5tdXRlU3RvcmFnZUtleTtcbiAgY29uc3QgZGVmYXVsdFNmeE1pbkdhcE1zID0gTWF0aC5tYXgoMCwgb3B0aW9ucy5kZWZhdWx0U2Z4TWluR2FwTXMgPz8gNDApO1xuICBjb25zdCBub3cgPSBvcHRpb25zLm5vdyA/PyAoKCkgPT4gcGVyZm9ybWFuY2Uubm93KCkpO1xuXG4gIGxldCBjdHg6IEF1ZGlvQ29udGV4dCB8IG51bGwgPSBudWxsO1xuICBsZXQgbWFzdGVyR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBzZnhHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgbGV0IG11dGVFeHBsaWNpdGx5U2V0ID0gZmFsc2U7XG5cbiAgY29uc3QgcmF3Qnl0ZXMgPSBuZXcgTWFwPHN0cmluZywgQXJyYXlCdWZmZXI+KCk7XG4gIGNvbnN0IGRlY29kZWQgPSBuZXcgTWFwPHN0cmluZywgQXVkaW9CdWZmZXI+KCk7XG4gIGNvbnN0IHBlbmRpbmdMb2FkcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPHZvaWQ+PigpO1xuICBjb25zdCByZWdpc3RlcmVkS2V5cyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICBjb25zdCBwZW5kaW5nRGVjb2RlcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4+KCk7XG4gIGNvbnN0IGxhc3RTZnhBdCA9IG5ldyBNYXA8c3RyaW5nLCBudW1iZXI+KCk7XG5cbiAgbGV0IGN1cnJlbnRCZ206IHtcbiAgICBrZXk6IHN0cmluZztcbiAgICBzb3VyY2U6IEF1ZGlvQnVmZmVyU291cmNlTm9kZTtcbiAgICBnYWluOiBHYWluTm9kZTtcbiAgfSB8IG51bGwgPSBudWxsO1xuICBsZXQgcGVuZGluZ0JnbToge2tleTogc3RyaW5nOyBvcHRzOiBCZ21QbGF5T3B0aW9uc30gfCBudWxsID0gbnVsbDtcbiAgbGV0IGxvYWRpbmdCZ21LZXk6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2VuZXJhdGlvbiA9IDA7XG5cbiAgaWYgKG11dGVTdG9yYWdlS2V5KSB7XG4gICAgdm9pZCByZWFkU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5KS50aGVuKChzYXZlZCkgPT4ge1xuICAgICAgaWYgKCFkaXNwb3NlZCAmJiAhbXV0ZUV4cGxpY2l0bHlTZXQgJiYgc2F2ZWQgIT09IG51bGwpIHtcbiAgICAgICAgbXV0ZWQgPSBzYXZlZDtcbiAgICAgICAgc3luY0dhaW5zKCk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBzeW5jR2FpbnMoKTogdm9pZCB7XG4gICAgaWYgKG1hc3RlckdhaW4pIG1hc3RlckdhaW4uZ2Fpbi52YWx1ZSA9IG11dGVkID8gMCA6IDE7XG4gICAgaWYgKGJnbUdhaW4pIGJnbUdhaW4uZ2Fpbi52YWx1ZSA9IGJnbVZvbHVtZTtcbiAgICBpZiAoc2Z4R2Fpbikgc2Z4R2Fpbi5nYWluLnZhbHVlID0gc2Z4Vm9sdW1lO1xuICB9XG5cbiAgZnVuY3Rpb24gZW5zdXJlQ29udGV4dCgpOiBBdWRpb0NvbnRleHQgfCBudWxsIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGlmIChjdHgpIHJldHVybiBjdHg7XG4gICAgY29uc3QgY3RvciA9XG4gICAgICBvcHRpb25zLmNyZWF0ZUNvbnRleHQgPz9cbiAgICAgICgoKSA9PiB7XG4gICAgICAgIGNvbnN0IEF1ZGlvQ3R4ID1cbiAgICAgICAgICBnbG9iYWxUaGlzLkF1ZGlvQ29udGV4dCA/P1xuICAgICAgICAgIChnbG9iYWxUaGlzIGFzIHt3ZWJraXRBdWRpb0NvbnRleHQ/OiB0eXBlb2YgQXVkaW9Db250ZXh0fSlcbiAgICAgICAgICAgIC53ZWJraXRBdWRpb0NvbnRleHQ7XG4gICAgICAgIGlmICghQXVkaW9DdHgpIHRocm93IG5ldyBFcnJvcignQXVkaW9Db250ZXh0IHVuYXZhaWxhYmxlJyk7XG4gICAgICAgIHJldHVybiBuZXcgQXVkaW9DdHgoKTtcbiAgICAgIH0pO1xuICAgIHRyeSB7XG4gICAgICBjdHggPSBjdG9yKCk7XG4gICAgICBtYXN0ZXJHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgc2Z4R2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBzZnhHYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBtYXN0ZXJHYWluLmNvbm5lY3QoY3R4LmRlc3RpbmF0aW9uKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9IGNhdGNoIHtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiBmZXRjaEJ5dGVzKHVybDogc3RyaW5nIHwgVVJMKTogUHJvbWlzZTxBcnJheUJ1ZmZlciB8IG51bGw+IHtcbiAgICB0cnkge1xuICAgICAgLy8gUGxhaW4gc3RyaW5nIGZldGNoKCkgd29ya3MgaW5zaWRlIHRoZSBibG9iOiBwcmV2aWV3IGlmcmFtZSBicmlkZ2UuXG4gICAgICBjb25zdCByZXMgPSBhd2FpdCBmZXRjaChTdHJpbmcodXJsKSk7XG4gICAgICBpZiAoIXJlcy5vaykgcmV0dXJuIG51bGw7XG4gICAgICByZXR1cm4gYXdhaXQgcmVzLmFycmF5QnVmZmVyKCk7XG4gICAgfSBjYXRjaCB7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiByZXNvbHZlQnVmZmVyKGtleU9yVXJsOiBzdHJpbmcpOiBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgY29uc3QgY2FjaGVkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChjYWNoZWQpIHJldHVybiBjYWNoZWQ7XG4gICAgY29uc3QgaW5mbGlnaHQgPSBwZW5kaW5nRGVjb2Rlcy5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChpbmZsaWdodCkgcmV0dXJuIGluZmxpZ2h0O1xuXG4gICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICB0cnkge1xuICAgICAgICBjb25zdCBwZW5kaW5nTG9hZCA9IHBlbmRpbmdMb2Fkcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAocGVuZGluZ0xvYWQpIHtcbiAgICAgICAgICBhd2FpdCBwZW5kaW5nTG9hZDtcbiAgICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGFmdGVyTG9hZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoYWZ0ZXJMb2FkKSByZXR1cm4gYWZ0ZXJMb2FkO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm4gbnVsbDtcbiAgICAgICAgbGV0IGJ5dGVzID0gcmF3Qnl0ZXMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKCFieXRlcykge1xuICAgICAgICAgIGlmIChyZWdpc3RlcmVkS2V5cy5oYXMoa2V5T3JVcmwpKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBmZXRjaGVkID0gYXdhaXQgZmV0Y2hCeXRlcyhrZXlPclVybCk7XG4gICAgICAgICAgaWYgKCFmZXRjaGVkIHx8IGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBieXRlcyA9IGZldGNoZWQ7XG4gICAgICAgIH1cbiAgICAgICAgLy8gU2xpY2Ugc28gZGVjb2RlQXVkaW9EYXRhIGRldGFjaGluZyB0aGUgYnVmZmVyIGRvZXMgbm90IGNvcnJ1cHQgY2FjaGUuXG4gICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGF1ZGlvQ3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIGRlY29kZWQuc2V0KGtleU9yVXJsLCBidWYpO1xuICAgICAgICByZXR1cm4gYnVmO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIHJldHVybiBudWxsO1xuICAgICAgfSBmaW5hbGx5IHtcbiAgICAgICAgcGVuZGluZ0RlY29kZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgIH1cbiAgICB9KSgpO1xuICAgIHBlbmRpbmdEZWNvZGVzLnNldChrZXlPclVybCwgdGFzayk7XG4gICAgcmV0dXJuIHRhc2s7XG4gIH1cblxuICBmdW5jdGlvbiBzdG9wQmdtKGZhZGVNcyA9IDApOiB2b2lkIHtcbiAgICBiZ21HZW5lcmF0aW9uKys7XG4gICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgaWYgKCFjdXJyZW50QmdtKSByZXR1cm47XG4gICAgY29uc3QgYWN0aXZlID0gY3VycmVudEJnbTtcbiAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICB0cnkge1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgY3R4ICYmIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5jYW5jZWxTY2hlZHVsZWRWYWx1ZXM/Lih0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKGFjdGl2ZS5nYWluLmdhaW4udmFsdWUsIHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCgpO1xuICAgICAgfVxuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gU291cmNlIG1heSBhbHJlYWR5IGhhdmUgZW5kZWQuXG4gICAgfVxuICB9XG5cbiAgZnVuY3Rpb24gc3RhcnRCZ21Ob3coa2V5OiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zLCBnZW46IG51bWJlcik6IHZvaWQge1xuICAgIGxvYWRpbmdCZ21LZXkgPSBrZXk7XG4gICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleSkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICBpZiAoZ2VuID09PSBiZ21HZW5lcmF0aW9uICYmIGxvYWRpbmdCZ21LZXkgPT09IGtleSkge1xuICAgICAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICAgIH1cbiAgICAgIGlmIChkaXNwb3NlZCB8fCBnZW4gIT09IGJnbUdlbmVyYXRpb24gfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFiZ21HYWluKSB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmIChjdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICAgIHBlbmRpbmdCZ20gPSB7a2V5LCBvcHRzfTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBjb25zdCB0YXJnZXRWb2wgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgIHNvdXJjZS5sb29wID0gb3B0cy5sb29wID8/IHRydWU7XG4gICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChiZ21HYWluKTtcbiAgICAgIGNvbnN0IGZhZGVNcyA9IE1hdGgubWF4KDAsIG9wdHMuZmFkZU1zID8/IDApO1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKDAsIHQpO1xuICAgICAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUodGFyZ2V0Vm9sLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSB0YXJnZXRWb2w7XG4gICAgICB9XG4gICAgICBzb3VyY2Uub25lbmRlZCA9ICgpID0+IHtcbiAgICAgICAgaWYgKGN1cnJlbnRCZ20/LnNvdXJjZSA9PT0gc291cmNlKSB7XG4gICAgICAgICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgICAgIH1cbiAgICAgIH07XG4gICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIGN1cnJlbnRCZ20gPSB7a2V5LCBzb3VyY2UsIGdhaW59O1xuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucyA9IHt9KTogdm9pZCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgaWYgKGN1cnJlbnRCZ20/LmtleSA9PT0ga2V5T3JVcmwgfHwgbG9hZGluZ0JnbUtleSA9PT0ga2V5T3JVcmwpIHJldHVybjtcbiAgICBzdG9wQmdtKG9wdHMuZmFkZU1zID8/IDApO1xuICAgIGNvbnN0IGdlbiA9ICsrYmdtR2VuZXJhdGlvbjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgcGVuZGluZ0JnbSA9IHtrZXk6IGtleU9yVXJsLCBvcHRzfTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgc3RhcnRCZ21Ob3coa2V5T3JVcmwsIG9wdHMsIGdlbik7XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiB1bmxvY2soKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuO1xuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGF3YWl0IGF1ZGlvQ3R4LnJlc3VtZSgpO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAncnVubmluZycpIHtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBpZiAocGVuZGluZ0JnbSAmJiAhZGlzcG9zZWQpIHtcbiAgICAgICAgY29uc3Qge2tleSwgb3B0c30gPSBwZW5kaW5nQmdtO1xuICAgICAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICAgICAgc3RhcnRCZ21Ob3coa2V5LCBvcHRzLCBiZ21HZW5lcmF0aW9uKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgaWYgKHdpbj8uYWRkRXZlbnRMaXN0ZW5lcikge1xuICAgIGNvbnN0IG9uR2VzdHVyZSA9ICgpID0+IHtcbiAgICAgIHZvaWQgdW5sb2NrKCk7XG4gICAgfTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgfVxuXG4gIHJldHVybiB7XG4gICAgZ2V0IGNvbnRleHQoKSB7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0sXG4gICAgZ2V0IGJnbUdhaW4oKSB7XG4gICAgICByZXR1cm4gYmdtR2FpbjtcbiAgICB9LFxuICAgIGdldCBzZnhHYWluKCkge1xuICAgICAgcmV0dXJuIHNmeEdhaW47XG4gICAgfSxcbiAgICB1bmxvY2ssXG4gICAgYXN5bmMgbG9hZCh0cmFja3MpIHtcbiAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIHtsb2FkZWQ6IFtdLCBmYWlsZWQ6IE9iamVjdC5rZXlzKHRyYWNrcyl9O1xuICAgICAgY29uc3QgbG9hZGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgY29uc3QgZmFpbGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICAgIE9iamVjdC5lbnRyaWVzKHRyYWNrcykubWFwKChba2V5LCB1cmxdKSA9PiB7XG4gICAgICAgICAgcmVnaXN0ZXJlZEtleXMuYWRkKGtleSk7XG4gICAgICAgICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICAgICAgICBjb25zdCBieXRlcyA9IGF3YWl0IGZldGNoQnl0ZXModXJsKTtcbiAgICAgICAgICAgIGlmICghYnl0ZXMgfHwgZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgaWYgKGN0eCkge1xuICAgICAgICAgICAgICB0cnkge1xuICAgICAgICAgICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGN0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICAgICAgICAgIGlmIChkaXNwb3NlZCkge1xuICAgICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgZGVjb2RlZC5zZXQoa2V5LCBidWYpO1xuICAgICAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9IGNhdGNoIHtcbiAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICAgICAgcmF3Qnl0ZXMuc2V0KGtleSwgYnl0ZXMpO1xuICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICB9KSgpO1xuICAgICAgICAgIGNvbnN0IHRyYWNrZWQgPSB0YXNrLmZpbmFsbHkoKCkgPT4ge1xuICAgICAgICAgICAgaWYgKHBlbmRpbmdMb2Fkcy5nZXQoa2V5KSA9PT0gdHJhY2tlZCkge1xuICAgICAgICAgICAgICBwZW5kaW5nTG9hZHMuZGVsZXRlKGtleSk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfSk7XG4gICAgICAgICAgcGVuZGluZ0xvYWRzLnNldChrZXksIHRyYWNrZWQpO1xuICAgICAgICAgIHJldHVybiB0cmFja2VkO1xuICAgICAgICB9KSxcbiAgICAgICk7XG4gICAgICByZXR1cm4ge2xvYWRlZCwgZmFpbGVkfTtcbiAgICB9LFxuICAgIHBsYXlCZ20sXG4gICAgc3RvcEJnbSxcbiAgICBwbGF5U2Z4KGtleU9yVXJsLCBvcHRzID0ge30pIHtcbiAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCkgcmV0dXJuO1xuICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJyB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgY29uc3QgbWluR2FwID0gb3B0cy5taW5HYXBNcyA/PyBkZWZhdWx0U2Z4TWluR2FwTXM7XG4gICAgICBjb25zdCB0ID0gbm93KCk7XG4gICAgICBjb25zdCBwcmV2ID0gbGFzdFNmeEF0LmdldChrZXlPclVybCk7XG4gICAgICBpZiAobWluR2FwID4gMCAmJiBwcmV2ICE9PSB1bmRlZmluZWQgJiYgdCAtIHByZXYgPCBtaW5HYXApIHJldHVybjtcbiAgICAgIGxhc3RTZnhBdC5zZXQoa2V5T3JVcmwsIHQpO1xuXG4gICAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5T3JVcmwpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQgfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICAgIGNvbnN0IGJhc2VSYXRlID0gb3B0cy5yYXRlID8/IDE7XG4gICAgICAgIGNvbnN0IGppdHRlciA9IG9wdHMuaml0dGVyID8/IDA7XG4gICAgICAgIGlmIChzb3VyY2UucGxheWJhY2tSYXRlKSB7XG4gICAgICAgICAgc291cmNlLnBsYXliYWNrUmF0ZS52YWx1ZSA9XG4gICAgICAgICAgICBqaXR0ZXIgPiAwXG4gICAgICAgICAgICAgID8gTWF0aC5tYXgoMC4yNSwgYmFzZVJhdGUgKyAoTWF0aC5yYW5kb20oKSAqIDIgLSAxKSAqIGppdHRlcilcbiAgICAgICAgICAgICAgOiBiYXNlUmF0ZTtcbiAgICAgICAgfVxuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgICAgZ2Fpbi5jb25uZWN0KHNmeEdhaW4pO1xuICAgICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIH0pO1xuICAgIH0sXG4gICAgc2V0TXV0ZWQobmV4dCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSBCb29sZWFuKG5leHQpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgfSxcbiAgICB0b2dnbGVNdXRlKCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSAhbXV0ZWQ7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICAgIHJldHVybiBtdXRlZDtcbiAgICB9LFxuICAgIGlzTXV0ZWQ6ICgpID0+IG11dGVkLFxuICAgIHNldEJnbVZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIGJnbVZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgc2V0U2Z4Vm9sdW1lKHZvbHVtZSkge1xuICAgICAgc2Z4Vm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBkaXNwb3NlKCkge1xuICAgICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgICAgc3RvcEJnbSgpO1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGNvbnN0IHRvQ2xvc2UgPSBjdHg7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgbWFzdGVyR2FpbiA9IG51bGw7XG4gICAgICBiZ21HYWluID0gbnVsbDtcbiAgICAgIHNmeEdhaW4gPSBudWxsO1xuICAgICAgdm9pZCB0b0Nsb3NlPy5jbG9zZT8uKCkuY2F0Y2goKCkgPT4ge30pO1xuICAgIH0sXG4gIH07XG59XG4iLCAiaW1wb3J0IHsgY3JlYXRlQXVkaW8sIEF1ZGlvTWFuYWdlciB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvYXVkaW8nO1xuXG5leHBvcnQgdHlwZSBTZnhLZXkgPVxuICB8ICd1aV9jbGljaydcbiAgfCAnc2hpZWxkX3VwJ1xuICB8ICd0aHJlc2hvbGRfbG9jaydcbiAgfCAnY2xpbmljX2RlcGxveSdcbiAgfCAncXVhcmFudGluZSdcbiAgfCAnYW50aXZpcmFsJ1xuICB8ICdyZXNlYXJjaCdcbiAgfCAnb3V0YnJlYWtfYWxlcnQnXG4gIHwgJ2FtbmVzaWFfaGl0J1xuICB8ICd2aWN0b3J5J1xuICB8ICdjb2xsYXBzZSc7XG5cbmNvbnN0IFRSQUNLUzogUmVjb3JkPHN0cmluZywgc3RyaW5nPiA9IHtcbiAgYmdtOiAnYXNzZXRzL2F1ZGlvL2Jhc3Rpb25fYmdtLm1wMycsXG4gIHVpX2NsaWNrOiAnYXNzZXRzL2F1ZGlvL3VpX2NsaWNrLndhdicsXG4gIHNoaWVsZF91cDogJ2Fzc2V0cy9hdWRpby9zaGllbGRfdXAud2F2JyxcbiAgdGhyZXNob2xkX2xvY2s6ICdhc3NldHMvYXVkaW8vdGhyZXNob2xkX2xvY2sud2F2JyxcbiAgY2xpbmljX2RlcGxveTogJ2Fzc2V0cy9hdWRpby9jbGluaWNfZGVwbG95LndhdicsXG4gIHF1YXJhbnRpbmU6ICdhc3NldHMvYXVkaW8vcXVhcmFudGluZS53YXYnLFxuICBhbnRpdmlyYWw6ICdhc3NldHMvYXVkaW8vYW50aXZpcmFsLndhdicsXG4gIHJlc2VhcmNoOiAnYXNzZXRzL2F1ZGlvL3Jlc2VhcmNoLndhdicsXG4gIG91dGJyZWFrX2FsZXJ0OiAnYXNzZXRzL2F1ZGlvL291dGJyZWFrX2FsZXJ0LndhdicsXG4gIGFtbmVzaWFfaGl0OiAnYXNzZXRzL2F1ZGlvL2FtbmVzaWFfaGl0LndhdicsXG4gIHZpY3Rvcnk6ICdhc3NldHMvYXVkaW8vdmljdG9yeS53YXYnLFxuICBjb2xsYXBzZTogJ2Fzc2V0cy9hdWRpby9jb2xsYXBzZS53YXYnLFxufTtcblxuZXhwb3J0IGNsYXNzIEJhc3Rpb25BdWRpbyB7XG4gIHByaXZhdGUgbWdyOiBBdWRpb01hbmFnZXI7XG4gIHByaXZhdGUgbG9hZGVkID0gZmFsc2U7XG4gIHByaXZhdGUgYmdtU3RhcnRlZCA9IGZhbHNlO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHRoaXMubWdyID0gY3JlYXRlQXVkaW8oe1xuICAgICAgYmdtVm9sdW1lOiAwLjM0LFxuICAgICAgc2Z4Vm9sdW1lOiAwLjYyLFxuICAgICAgbXV0ZVN0b3JhZ2VLZXk6ICdpbW11bmVfbWVtb3J5X2Jhc3Rpb25fbXV0ZWQnLFxuICAgICAgZGVmYXVsdFNmeE1pbkdhcE1zOiA2NSxcbiAgICB9KTtcbiAgfVxuXG4gIGFzeW5jIGluaXQoKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKHRoaXMubG9hZGVkKSByZXR1cm47XG4gICAgdGhpcy5sb2FkZWQgPSB0cnVlO1xuICAgIGF3YWl0IHRoaXMubWdyLmxvYWQoVFJBQ0tTKTtcbiAgfVxuXG4gIHVubG9ja0FuZFN0YXJ0QmdtKCk6IHZvaWQge1xuICAgIHRoaXMubWdyLnVubG9jaygpO1xuICAgIGlmICghdGhpcy5iZ21TdGFydGVkKSB7XG4gICAgICB0aGlzLmJnbVN0YXJ0ZWQgPSB0cnVlO1xuICAgICAgdGhpcy5tZ3IucGxheUJnbSgnYmdtJywgeyBsb29wOiB0cnVlLCB2b2x1bWU6IDAuMzQsIGZhZGVNczogNjAwIH0pO1xuICAgIH1cbiAgfVxuXG4gIHBsYXkoa2V5OiBTZnhLZXksIHZvbHVtZSA9IDAuNyk6IHZvaWQge1xuICAgIHRoaXMubWdyLnBsYXlTZngoa2V5LCB7IHZvbHVtZSwgaml0dGVyOiAwLjA0IH0pO1xuICB9XG5cbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuIHtcbiAgICBjb25zdCBtdXRlZCA9IHRoaXMubWdyLnRvZ2dsZU11dGUoKTtcbiAgICByZXR1cm4gbXV0ZWQ7XG4gIH1cblxuICBpc011dGVkKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiB0aGlzLm1nci5pc011dGVkKCk7XG4gIH1cblxuICBkaXNwb3NlKCk6IHZvaWQge1xuICAgIHRoaXMubWdyLmRpc3Bvc2UoKTtcbiAgfVxufVxuIiwgImltcG9ydCBQaGFzZXIgZnJvbSAncGhhc2VyJztcbmltcG9ydCB7IENPTE9SUywgR1JJRF9DT0xTLCBHUklEX1JPV1MsIGdldE5laWdoYm9ycywgZ2V0U2hpZWxkVGllciB9IGZyb20gJy4uL2NvbmZpZyc7XG5pbXBvcnQgeyBCYXN0aW9uU2ltdWxhdGlvbiB9IGZyb20gJy4uL3NpbXVsYXRpb24nO1xuaW1wb3J0IHsgVG9vbElkIH0gZnJvbSAnLi4vdHlwZXMnO1xuXG5pbnRlcmZhY2UgU2VjdG9yVmlzdWFsIHtcbiAgaWQ6IG51bWJlcjtcbiAgY3g6IG51bWJlcjtcbiAgY3k6IG51bWJlcjtcbiAgdmF1bHRTcHJpdGU6IFBoYXNlci5HYW1lT2JqZWN0cy5TcHJpdGU7XG4gIG1lYXNsZXNTcHJpdGU6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgY2xpbmljU3ByaXRlOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIGFudGl2aXJhbFNwcml0ZTogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBuYW1lVGV4dDogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIGNvdlRleHQ6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBoaXRab25lOiBQaGFzZXIuR2FtZU9iamVjdHMuWm9uZTtcbn1cblxuaW50ZXJmYWNlIEp1bXBBcmMge1xuICBmcm9tSWQ6IG51bWJlcjtcbiAgdG9JZDogbnVtYmVyO1xuICBibG9ja2VkOiBib29sZWFuO1xuICBwcm9ncmVzczogbnVtYmVyO1xufVxuXG5leHBvcnQgY2xhc3MgQmFzdGlvblNjZW5lIGV4dGVuZHMgUGhhc2VyLlNjZW5lIHtcbiAgcHJpdmF0ZSBzaW0hOiBCYXN0aW9uU2ltdWxhdGlvbjtcbiAgcHJpdmF0ZSBiZ0ltYWdlITogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcml2YXRlIGNvcnJpZG9yR2Z4ITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIHNoaWVsZEdmeCE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBmeEdmeCE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBzZWN0b3JWaXN1YWxzOiBTZWN0b3JWaXN1YWxbXSA9IFtdO1xuICBwcml2YXRlIGp1bXBBcmNzOiBKdW1wQXJjW10gPSBbXTtcbiAgcHJpdmF0ZSBoZXhSYWRpdXMgPSA1NjtcbiAgcHJpdmF0ZSBlbGFwc2VkID0gMDtcbiAgcHJpdmF0ZSBob3ZlcmVkU2VjdG9ySWQgPSAtMTtcbiAgcHJpdmF0ZSBnYW1lcGFkQ29vbGRvd24gPSAwO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHN1cGVyKCdCYXN0aW9uU2NlbmUnKTtcbiAgfVxuXG4gIHNldFNpbXVsYXRpb24oc2ltOiBCYXN0aW9uU2ltdWxhdGlvbik6IHZvaWQge1xuICAgIHRoaXMuc2ltID0gc2ltO1xuICB9XG5cbiAgcHJlbG9hZCgpOiB2b2lkIHtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ3RhY3RpY2FsX2dyaWQnLCAnYXNzZXRzL2JhY2tncm91bmRzL3RhY3RpY2FsX2dyaWQucG5nJyk7XG4gICAgdGhpcy5sb2FkLnNwcml0ZXNoZWV0KCdtZW1vcnlfdmF1bHRfc2hlZXQnLCAnYXNzZXRzL3Nwcml0ZXMvbWVtb3J5X3ZhdWx0X3NoZWV0XzR4MS5wbmcnLCB7XG4gICAgICBmcmFtZVdpZHRoOiA1MTIsXG4gICAgICBmcmFtZUhlaWdodDogNTEyLFxuICAgIH0pO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnbW9iaWxlX2NsaW5pYycsICdhc3NldHMvc3ByaXRlcy9tb2JpbGVfY2xpbmljLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnbWVhc2xlc19jbHVzdGVyJywgJ2Fzc2V0cy9zcHJpdGVzL21lYXNsZXNfY2x1c3Rlci5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2FudGl2aXJhbF9wb2QnLCAnYXNzZXRzL3Nwcml0ZXMvYW50aXZpcmFsX3BvZC5wbmcnKTtcbiAgfVxuXG4gIGNyZWF0ZSgpOiB2b2lkIHtcbiAgICB0aGlzLnNlY3RvclZpc3VhbHMgPSBbXTtcbiAgICB0aGlzLmp1bXBBcmNzID0gW107XG4gICAgdGhpcy5ob3ZlcmVkU2VjdG9ySWQgPSAtMTtcbiAgICB0aGlzLmVsYXBzZWQgPSAwO1xuXG4gICAgdGhpcy5iZ0ltYWdlID0gdGhpcy5hZGQuaW1hZ2UoMCwgMCwgJ3RhY3RpY2FsX2dyaWQnKS5zZXRPcmlnaW4oMC41LCAwLjUpLnNldERlcHRoKDApO1xuICAgIHRoaXMuY29ycmlkb3JHZnggPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDIpO1xuICAgIHRoaXMuc2hpZWxkR2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCg0KTtcbiAgICB0aGlzLmZ4R2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCgxNCk7XG5cbiAgICAvLyBDcmVhdGUgdmlzdWFsIG9iamVjdHMgZm9yIGFsbCAxMiBzZWN0b3JzXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBHUklEX0NPTFMgKiBHUklEX1JPV1M7IGkrKykge1xuICAgICAgY29uc3Qgc2VjdG9yID0gdGhpcy5zaW0uc2VjdG9yc1tpXTtcblxuICAgICAgY29uc3QgdmF1bHRTcHJpdGUgPSB0aGlzLmFkZFxuICAgICAgICAuc3ByaXRlKDAsIDAsICdtZW1vcnlfdmF1bHRfc2hlZXQnLCAwKVxuICAgICAgICAuc2V0RGVwdGgoNilcbiAgICAgICAgLnNldE9yaWdpbigwLjUsIDAuNSk7XG5cbiAgICAgIGNvbnN0IG1lYXNsZXNTcHJpdGUgPSB0aGlzLmFkZFxuICAgICAgICAuaW1hZ2UoMCwgMCwgJ21lYXNsZXNfY2x1c3RlcicpXG4gICAgICAgIC5zZXREZXB0aCg5KVxuICAgICAgICAuc2V0T3JpZ2luKDAuNSwgMC41KVxuICAgICAgICAuc2V0VmlzaWJsZShmYWxzZSk7XG5cbiAgICAgIGNvbnN0IGNsaW5pY1Nwcml0ZSA9IHRoaXMuYWRkXG4gICAgICAgIC5pbWFnZSgwLCAwLCAnbW9iaWxlX2NsaW5pYycpXG4gICAgICAgIC5zZXREZXB0aCgxMClcbiAgICAgICAgLnNldE9yaWdpbigwLjUsIDAuNSlcbiAgICAgICAgLnNldFZpc2libGUoZmFsc2UpO1xuXG4gICAgICBjb25zdCBhbnRpdmlyYWxTcHJpdGUgPSB0aGlzLmFkZFxuICAgICAgICAuaW1hZ2UoMCwgMCwgJ2FudGl2aXJhbF9wb2QnKVxuICAgICAgICAuc2V0RGVwdGgoMTEpXG4gICAgICAgIC5zZXRPcmlnaW4oMC41LCAwLjUpXG4gICAgICAgIC5zZXRWaXNpYmxlKGZhbHNlKTtcblxuICAgICAgY29uc3QgbmFtZVRleHQgPSB0aGlzLmFkZFxuICAgICAgICAudGV4dCgwLCAwLCBzZWN0b3IubmFtZS50b1VwcGVyQ2FzZSgpLCB7XG4gICAgICAgICAgZm9udEZhbWlseTogJ0NoYWtyYVBldGNoLCBzYW5zLXNlcmlmJyxcbiAgICAgICAgICBmb250U2l6ZTogJzEycHgnLFxuICAgICAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgICAgIGNvbG9yOiAnI2UyZjFmZicsXG4gICAgICAgICAgc3Ryb2tlOiAnIzA0MGExNCcsXG4gICAgICAgICAgc3Ryb2tlVGhpY2tuZXNzOiA0LFxuICAgICAgICB9KVxuICAgICAgICAuc2V0T3JpZ2luKDAuNSwgMC41KVxuICAgICAgICAuc2V0RGVwdGgoMTYpO1xuXG4gICAgICBjb25zdCBjb3ZUZXh0ID0gdGhpcy5hZGRcbiAgICAgICAgLnRleHQoMCwgMCwgJzcwJScsIHtcbiAgICAgICAgICBmb250RmFtaWx5OiAnU3BhY2VNb25vLCBtb25vc3BhY2UnLFxuICAgICAgICAgIGZvbnRTaXplOiAnMTNweCcsXG4gICAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICAgICAgY29sb3I6ICcjZmRlMDQ3JyxcbiAgICAgICAgICBzdHJva2U6ICcjMDQwYTE0JyxcbiAgICAgICAgICBzdHJva2VUaGlja25lc3M6IDQsXG4gICAgICAgIH0pXG4gICAgICAgIC5zZXRPcmlnaW4oMC41LCAwLjUpXG4gICAgICAgIC5zZXREZXB0aCgxNik7XG5cbiAgICAgIGNvbnN0IGhpdFpvbmUgPSB0aGlzLmFkZFxuICAgICAgICAuem9uZSgwLCAwLCAxMDAsIDEwMClcbiAgICAgICAgLnNldERlcHRoKDE3KVxuICAgICAgICAuc2V0SW50ZXJhY3RpdmUoeyB1c2VIYW5kQ3Vyc29yOiB0cnVlIH0pO1xuXG4gICAgICBoaXRab25lLm9uKCdwb2ludGVyb3ZlcicsICgpID0+IHtcbiAgICAgICAgdGhpcy5ob3ZlcmVkU2VjdG9ySWQgPSBpO1xuICAgICAgICBpZiAodGhpcy5zaW0uc2NyZWVuID09PSAncGxheWluZycpIHtcbiAgICAgICAgICB0aGlzLnNpbS5zZWxlY3RTZWN0b3IoaSk7XG4gICAgICAgIH1cbiAgICAgIH0pO1xuXG4gICAgICBoaXRab25lLm9uKCdwb2ludGVyb3V0JywgKCkgPT4ge1xuICAgICAgICBpZiAodGhpcy5ob3ZlcmVkU2VjdG9ySWQgPT09IGkpIHRoaXMuaG92ZXJlZFNlY3RvcklkID0gLTE7XG4gICAgICB9KTtcblxuICAgICAgaGl0Wm9uZS5vbigncG9pbnRlcmRvd24nLCAoKSA9PiB7XG4gICAgICAgIGlmICh0aGlzLnNpbS5zY3JlZW4gPT09ICdwbGF5aW5nJykge1xuICAgICAgICAgIHRoaXMuc2ltLmFwcGx5VG9vbFRvU2VjdG9yKGkpO1xuICAgICAgICB9XG4gICAgICB9KTtcblxuICAgICAgdGhpcy5zZWN0b3JWaXN1YWxzLnB1c2goe1xuICAgICAgICBpZDogaSxcbiAgICAgICAgY3g6IDAsXG4gICAgICAgIGN5OiAwLFxuICAgICAgICB2YXVsdFNwcml0ZSxcbiAgICAgICAgbWVhc2xlc1Nwcml0ZSxcbiAgICAgICAgY2xpbmljU3ByaXRlLFxuICAgICAgICBhbnRpdmlyYWxTcHJpdGUsXG4gICAgICAgIG5hbWVUZXh0LFxuICAgICAgICBjb3ZUZXh0LFxuICAgICAgICBoaXRab25lLFxuICAgICAgfSk7XG4gICAgfVxuXG4gICAgdGhpcy5yZXNpemVMYXlvdXQodGhpcy5zY2FsZS53aWR0aCwgdGhpcy5zY2FsZS5oZWlnaHQpO1xuICAgIHRoaXMuc2NhbGUub24oJ3Jlc2l6ZScsIHRoaXMuaGFuZGxlUmVzaXplLCB0aGlzKTtcblxuICAgIHRoaXMuYmluZEtleWJvYXJkKCk7XG5cbiAgICB0aGlzLmV2ZW50cy5vbmNlKFBoYXNlci5TY2VuZXMuRXZlbnRzLlNIVVRET1dOLCAoKSA9PiB7XG4gICAgICB0aGlzLnNjYWxlLm9mZigncmVzaXplJywgdGhpcy5oYW5kbGVSZXNpemUsIHRoaXMpO1xuICAgICAgdGhpcy5pbnB1dC5rZXlib2FyZD8ucmVtb3ZlQWxsTGlzdGVuZXJzKCk7XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIGJpbmRLZXlib2FyZCgpOiB2b2lkIHtcbiAgICBjb25zdCBrYiA9IHRoaXMuaW5wdXQua2V5Ym9hcmQ7XG4gICAgaWYgKCFrYikgcmV0dXJuO1xuICAgIGtiLm9uKCdrZXlkb3duJywgKGV2OiBLZXlib2FyZEV2ZW50KSA9PiB7XG4gICAgICBpZiAodGhpcy5zaW0uc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcbiAgICAgIGNvbnN0IHRvb2xNYXA6IFJlY29yZDxzdHJpbmcsIFRvb2xJZD4gPSB7XG4gICAgICAgIERpZ2l0MTogJ3ZhY2NpbmF0ZScsXG4gICAgICAgIERpZ2l0MjogJ2NsaW5pYycsXG4gICAgICAgIERpZ2l0MzogJ3F1YXJhbnRpbmUnLFxuICAgICAgICBEaWdpdDQ6ICdhbnRpdmlyYWwnLFxuICAgICAgICBEaWdpdDU6ICdyZXNlYXJjaCcsXG4gICAgICB9O1xuICAgICAgaWYgKHRvb2xNYXBbZXYuY29kZV0pIHtcbiAgICAgICAgdGhpcy5zaW0uc2VsZWN0VG9vbCh0b29sTWFwW2V2LmNvZGVdKTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKGV2LmNvZGUgPT09ICdTcGFjZScpIHtcbiAgICAgICAgZXYucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgdGhpcy5zaW0udG9nZ2xlUGF1c2UoKTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKGV2LmNvZGUgPT09ICdLZXlGJykge1xuICAgICAgICB0aGlzLnNpbS50b2dnbGVTcGVlZCgpO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICAvLyBLZXlib2FyZCBncmlkIG5hdmlnYXRpb25cbiAgICAgIGNvbnN0IGlkID0gdGhpcy5zaW0uc2VsZWN0ZWRTZWN0b3JJZDtcbiAgICAgIGNvbnN0IGNvbCA9IGlkICUgR1JJRF9DT0xTO1xuICAgICAgY29uc3Qgcm93ID0gTWF0aC5mbG9vcihpZCAvIEdSSURfQ09MUyk7XG4gICAgICBpZiAoZXYuY29kZSA9PT0gJ0Fycm93UmlnaHQnIHx8IGV2LmNvZGUgPT09ICdLZXlEJykge1xuICAgICAgICB0aGlzLnNpbS5zZWxlY3RTZWN0b3Iocm93ICogR1JJRF9DT0xTICsgKChjb2wgKyAxKSAlIEdSSURfQ09MUykpO1xuICAgICAgfSBlbHNlIGlmIChldi5jb2RlID09PSAnQXJyb3dMZWZ0JyB8fCBldi5jb2RlID09PSAnS2V5QScpIHtcbiAgICAgICAgdGhpcy5zaW0uc2VsZWN0U2VjdG9yKHJvdyAqIEdSSURfQ09MUyArICgoY29sICsgR1JJRF9DT0xTIC0gMSkgJSBHUklEX0NPTFMpKTtcbiAgICAgIH0gZWxzZSBpZiAoZXYuY29kZSA9PT0gJ0Fycm93RG93bicgfHwgZXYuY29kZSA9PT0gJ0tleVMnKSB7XG4gICAgICAgIHRoaXMuc2ltLnNlbGVjdFNlY3RvcigoKHJvdyArIDEpICUgR1JJRF9ST1dTKSAqIEdSSURfQ09MUyArIGNvbCk7XG4gICAgICB9IGVsc2UgaWYgKGV2LmNvZGUgPT09ICdBcnJvd1VwJyB8fCBldi5jb2RlID09PSAnS2V5VycpIHtcbiAgICAgICAgdGhpcy5zaW0uc2VsZWN0U2VjdG9yKCgocm93ICsgR1JJRF9ST1dTIC0gMSkgJSBHUklEX1JPV1MpICogR1JJRF9DT0xTICsgY29sKTtcbiAgICAgIH0gZWxzZSBpZiAoZXYuY29kZSA9PT0gJ0VudGVyJykge1xuICAgICAgICB0aGlzLnNpbS5hcHBseVRvb2xUb1NlY3Rvcih0aGlzLnNpbS5zZWxlY3RlZFNlY3RvcklkKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgaGFuZGxlUmVzaXplKGdhbWVTaXplOiBQaGFzZXIuU3RydWN0cy5TaXplKTogdm9pZCB7XG4gICAgdGhpcy5yZXNpemVMYXlvdXQoZ2FtZVNpemUud2lkdGgsIGdhbWVTaXplLmhlaWdodCk7XG4gIH1cblxuICByZXNpemVMYXlvdXQod2lkdGg6IG51bWJlciwgaGVpZ2h0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMuYmdJbWFnZSB8fCB0aGlzLnNlY3RvclZpc3VhbHMubGVuZ3RoID09PSAwKSByZXR1cm47XG5cbiAgICAvLyBDb3ZlciB2aWV3cG9ydCB3aXRoIHRhY3RpY2FsX2dyaWQgYmFja2dyb3VuZFxuICAgIGNvbnN0IGJnU2NhbGUgPSBNYXRoLm1heCh3aWR0aCAvIDIwNDgsIGhlaWdodCAvIDEwMjQpO1xuICAgIHRoaXMuYmdJbWFnZS5zZXRQb3NpdGlvbih3aWR0aCAvIDIsIGhlaWdodCAvIDIpLnNldFNjYWxlKGJnU2NhbGUpO1xuXG4gICAgLy8gU2FmZSBtYXJnaW5zIGZvciBUb3AgSFVEICsgQmFubmVyIGFuZCBCb3R0b20gQWN0aW9uIFBhbGV0dGVcbiAgICBjb25zdCBpc0NvbXBhY3QgPSB3aWR0aCA8IDkyMCB8fCBoZWlnaHQgPCA1MjA7XG4gICAgY29uc3QgdG9wU2FmZSA9IGlzQ29tcGFjdCA/IDg0IDogMTEwO1xuICAgIGNvbnN0IGJvdHRvbVNhZmUgPSBpc0NvbXBhY3QgPyA2NCA6IDk4O1xuICAgIGNvbnN0IHNpZGVTYWZlID0gaXNDb21wYWN0ID8gMjYgOiA2NDtcblxuICAgIGNvbnN0IGF2YWlsVyA9IE1hdGgubWF4KDI2MCwgd2lkdGggLSBzaWRlU2FmZSAqIDIpO1xuICAgIGNvbnN0IGF2YWlsSCA9IE1hdGgubWF4KDE4MCwgaGVpZ2h0IC0gdG9wU2FmZSAtIGJvdHRvbVNhZmUpO1xuXG4gICAgY29uc3QgY2VsbFcgPSBNYXRoLm1pbihhdmFpbFcgLyBHUklEX0NPTFMsIDI0MCk7XG4gICAgY29uc3QgY2VsbEggPSBNYXRoLm1pbihhdmFpbEggLyBHUklEX1JPV1MsIDE3Mik7XG4gICAgdGhpcy5oZXhSYWRpdXMgPSBNYXRoLm1heCgyNiwgTWF0aC5taW4oY2VsbFcgKiAwLjM2LCBjZWxsSCAqIDAuMzcsIDYwKSk7XG5cbiAgICBjb25zdCBncmlkVyA9IGNlbGxXICogR1JJRF9DT0xTO1xuICAgIGNvbnN0IGdyaWRIID0gY2VsbEggKiBHUklEX1JPV1M7XG4gICAgY29uc3Qgc3RhcnRYID0gKHdpZHRoIC0gZ3JpZFcpIC8gMiArIGNlbGxXIC8gMjtcbiAgICBjb25zdCBzdGFydFkgPSB0b3BTYWZlICsgKGF2YWlsSCAtIGdyaWRIKSAvIDIgKyBjZWxsSCAvIDI7XG5cbiAgICAvLyBTY2FsZSBzcHJpdGVzIHByb3BvcnRpb25hbGx5IHRvIGhleFJhZGl1cyB1c2luZyBvcGFxdWUgYm9keSBzaXplc1xuICAgIC8vIG1lbW9yeV92YXVsdF9zaGVldCBjZWxsIGlzIDUxMnB4IHdpdGggb3BhcXVlIGhleCB3aWR0aCAyNTZweFxuICAgIGNvbnN0IHZhdWx0U2NhbGUgPSAodGhpcy5oZXhSYWRpdXMgKiAxLjQyKSAvIDI1NjtcbiAgICBjb25zdCBtZWFzbGVzU2NhbGUgPSAodGhpcy5oZXhSYWRpdXMgKiAwLjkwKSAvIDE1ODtcbiAgICBjb25zdCBjbGluaWNTY2FsZSA9ICh0aGlzLmhleFJhZGl1cyAqIDAuNjIpIC8gMjE4O1xuICAgIGNvbnN0IGFudGl2aXJhbFNjYWxlID0gKHRoaXMuaGV4UmFkaXVzICogMS4wNikgLyAyNDg7XG5cbiAgICBjb25zdCBuYW1lRm9udFNpemUgPSB0aGlzLmhleFJhZGl1cyA8IDQwID8gJzEwcHgnIDogJzEycHgnO1xuICAgIGNvbnN0IGNvdkZvbnRTaXplID0gdGhpcy5oZXhSYWRpdXMgPCA0MCA/ICcxMXB4JyA6ICcxM3B4JztcblxuICAgIGZvciAoY29uc3QgdmlzIG9mIHRoaXMuc2VjdG9yVmlzdWFscykge1xuICAgICAgY29uc3QgY29sID0gdmlzLmlkICUgR1JJRF9DT0xTO1xuICAgICAgY29uc3Qgcm93ID0gTWF0aC5mbG9vcih2aXMuaWQgLyBHUklEX0NPTFMpO1xuICAgICAgdmlzLmN4ID0gc3RhcnRYICsgY29sICogY2VsbFc7XG4gICAgICB2aXMuY3kgPSBzdGFydFkgKyByb3cgKiBjZWxsSCAtIChpc0NvbXBhY3QgPyAyIDogMyk7XG5cbiAgICAgIHZpcy52YXVsdFNwcml0ZS5zZXRQb3NpdGlvbih2aXMuY3gsIHZpcy5jeSkuc2V0U2NhbGUodmF1bHRTY2FsZSk7XG4gICAgICB2aXMubWVhc2xlc1Nwcml0ZS5zZXRQb3NpdGlvbih2aXMuY3gsIHZpcy5jeSkuc2V0U2NhbGUobWVhc2xlc1NjYWxlKTtcbiAgICAgIHZpcy5jbGluaWNTcHJpdGVcbiAgICAgICAgLnNldFBvc2l0aW9uKHZpcy5jeCArIHRoaXMuaGV4UmFkaXVzICogMC42NCwgdmlzLmN5IC0gdGhpcy5oZXhSYWRpdXMgKiAwLjU2KVxuICAgICAgICAuc2V0U2NhbGUoY2xpbmljU2NhbGUpO1xuICAgICAgdmlzLmFudGl2aXJhbFNwcml0ZS5zZXRQb3NpdGlvbih2aXMuY3gsIHZpcy5jeSkuc2V0U2NhbGUoYW50aXZpcmFsU2NhbGUpO1xuXG4gICAgICB2aXMubmFtZVRleHRcbiAgICAgICAgLnNldFBvc2l0aW9uKHZpcy5jeCwgdmlzLmN5ICsgdGhpcy5oZXhSYWRpdXMgKiAxLjA4KVxuICAgICAgICAuc2V0Rm9udFNpemUobmFtZUZvbnRTaXplKTtcblxuICAgICAgdmlzLmNvdlRleHRcbiAgICAgICAgLnNldFBvc2l0aW9uKHZpcy5jeCwgdmlzLmN5IC0gdGhpcy5oZXhSYWRpdXMgKiAxLjA2KVxuICAgICAgICAuc2V0Rm9udFNpemUoY292Rm9udFNpemUpO1xuXG4gICAgICB2aXMuaGl0Wm9uZS5zZXRQb3NpdGlvbih2aXMuY3gsIHZpcy5jeSkuc2V0U2l6ZShjZWxsVyAqIDAuODgsIGNlbGxIICogMC44OCk7XG4gICAgfVxuICB9XG5cbiAgc3Bhd25GbG9hdGluZ1RleHQoc2VjdG9ySWQ6IG51bWJlciwgdGV4dDogc3RyaW5nLCBjb2xvcjogc3RyaW5nKTogdm9pZCB7XG4gICAgY29uc3QgdmlzID0gdGhpcy5zZWN0b3JWaXN1YWxzW3NlY3RvcklkXTtcbiAgICBpZiAoIXZpcykgcmV0dXJuO1xuICAgIGNvbnN0IGxhYmVsID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KHZpcy5jeCwgdmlzLmN5IC0gdGhpcy5oZXhSYWRpdXMgKiAwLjUsIHRleHQsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ0NoYWtyYVBldGNoLCBzYW5zLXNlcmlmJyxcbiAgICAgICAgZm9udFNpemU6ICcxNHB4JyxcbiAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICAgIGNvbG9yLFxuICAgICAgICBzdHJva2U6ICcjMDMwODEyJyxcbiAgICAgICAgc3Ryb2tlVGhpY2tuZXNzOiA0LFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41LCAwLjUpXG4gICAgICAuc2V0RGVwdGgoMjApO1xuXG4gICAgdGhpcy50d2VlbnMuYWRkKHtcbiAgICAgIHRhcmdldHM6IGxhYmVsLFxuICAgICAgeTogbGFiZWwueSAtIDM4LFxuICAgICAgYWxwaGE6IDAsXG4gICAgICBkdXJhdGlvbjogMTE1MCxcbiAgICAgIGVhc2U6ICdDdWJpYy5lYXNlT3V0JyxcbiAgICAgIG9uQ29tcGxldGU6ICgpID0+IGxhYmVsLmRlc3Ryb3koKSxcbiAgICB9KTtcbiAgfVxuXG4gIHNwYXduSnVtcEFyYyhmcm9tSWQ6IG51bWJlciwgdG9JZDogbnVtYmVyLCBibG9ja2VkOiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy5qdW1wQXJjcy5wdXNoKHsgZnJvbUlkLCB0b0lkLCBibG9ja2VkLCBwcm9ncmVzczogMCB9KTtcbiAgfVxuXG4gIHVwZGF0ZShfdGltZTogbnVtYmVyLCBkZWx0YTogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgZHRTZWMgPSBNYXRoLm1pbihkZWx0YSAvIDEwMDAsIDAuMSk7XG4gICAgdGhpcy5lbGFwc2VkICs9IGR0U2VjO1xuXG4gICAgdGhpcy5wb2xsSGFyZHdhcmVHYW1lcGFkKGR0U2VjKTtcbiAgICB0aGlzLnNpbS5zdGVwKGR0U2VjKTtcblxuICAgIHRoaXMucmVuZGVyQm9hcmQoZHRTZWMpO1xuICB9XG5cbiAgcHJpdmF0ZSBwb2xsSGFyZHdhcmVHYW1lcGFkKGR0U2VjOiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zaW0uc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcbiAgICBpZiAodGhpcy5nYW1lcGFkQ29vbGRvd24gPiAwKSB7XG4gICAgICB0aGlzLmdhbWVwYWRDb29sZG93biAtPSBkdFNlYztcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgY29uc3QgcGFkcyA9IG5hdmlnYXRvci5nZXRHYW1lcGFkcz8uKCk7XG4gICAgaWYgKCFwYWRzKSByZXR1cm47XG4gICAgY29uc3QgcGFkID0gcGFkc1swXTtcbiAgICBpZiAoIXBhZCkgcmV0dXJuO1xuXG4gICAgY29uc3QgaWQgPSB0aGlzLnNpbS5zZWxlY3RlZFNlY3RvcklkO1xuICAgIGNvbnN0IGNvbCA9IGlkICUgR1JJRF9DT0xTO1xuICAgIGNvbnN0IHJvdyA9IE1hdGguZmxvb3IoaWQgLyBHUklEX0NPTFMpO1xuICAgIGNvbnN0IGF4ID0gcGFkLmF4ZXNbMF0gPz8gMDtcbiAgICBjb25zdCBheSA9IHBhZC5heGVzWzFdID8/IDA7XG5cbiAgICBpZiAoYXggPiAwLjU1IHx8IHBhZC5idXR0b25zWzE1XT8ucHJlc3NlZCkge1xuICAgICAgdGhpcy5zaW0uc2VsZWN0U2VjdG9yKHJvdyAqIEdSSURfQ09MUyArICgoY29sICsgMSkgJSBHUklEX0NPTFMpKTtcbiAgICAgIHRoaXMuZ2FtZXBhZENvb2xkb3duID0gMC4yO1xuICAgIH0gZWxzZSBpZiAoYXggPCAtMC41NSB8fCBwYWQuYnV0dG9uc1sxNF0/LnByZXNzZWQpIHtcbiAgICAgIHRoaXMuc2ltLnNlbGVjdFNlY3Rvcihyb3cgKiBHUklEX0NPTFMgKyAoKGNvbCArIEdSSURfQ09MUyAtIDEpICUgR1JJRF9DT0xTKSk7XG4gICAgICB0aGlzLmdhbWVwYWRDb29sZG93biA9IDAuMjtcbiAgICB9IGVsc2UgaWYgKGF5ID4gMC41NSB8fCBwYWQuYnV0dG9uc1sxM10/LnByZXNzZWQpIHtcbiAgICAgIHRoaXMuc2ltLnNlbGVjdFNlY3RvcigoKHJvdyArIDEpICUgR1JJRF9ST1dTKSAqIEdSSURfQ09MUyArIGNvbCk7XG4gICAgICB0aGlzLmdhbWVwYWRDb29sZG93biA9IDAuMjtcbiAgICB9IGVsc2UgaWYgKGF5IDwgLTAuNTUgfHwgcGFkLmJ1dHRvbnNbMTJdPy5wcmVzc2VkKSB7XG4gICAgICB0aGlzLnNpbS5zZWxlY3RTZWN0b3IoKChyb3cgKyBHUklEX1JPV1MgLSAxKSAlIEdSSURfUk9XUykgKiBHUklEX0NPTFMgKyBjb2wpO1xuICAgICAgdGhpcy5nYW1lcGFkQ29vbGRvd24gPSAwLjI7XG4gICAgfSBlbHNlIGlmIChwYWQuYnV0dG9uc1swXT8ucHJlc3NlZCkge1xuICAgICAgdGhpcy5zaW0uYXBwbHlUb29sVG9TZWN0b3IodGhpcy5zaW0uc2VsZWN0ZWRTZWN0b3JJZCk7XG4gICAgICB0aGlzLmdhbWVwYWRDb29sZG93biA9IDAuMjQ7XG4gICAgfSBlbHNlIGlmIChwYWQuYnV0dG9uc1s1XT8ucHJlc3NlZCkge1xuICAgICAgY29uc3Qgb3JkZXI6IFRvb2xJZFtdID0gWyd2YWNjaW5hdGUnLCAnY2xpbmljJywgJ3F1YXJhbnRpbmUnLCAnYW50aXZpcmFsJ107XG4gICAgICBjb25zdCBuZXh0ID0gb3JkZXJbKG9yZGVyLmluZGV4T2YodGhpcy5zaW0uc2VsZWN0ZWRUb29sKSArIDEpICUgb3JkZXIubGVuZ3RoXTtcbiAgICAgIHRoaXMuc2ltLnNlbGVjdFRvb2wobmV4dCk7XG4gICAgICB0aGlzLmdhbWVwYWRDb29sZG93biA9IDAuMjI7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJCb2FyZChkdFNlYzogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5jb3JyaWRvckdmeC5jbGVhcigpO1xuICAgIHRoaXMuc2hpZWxkR2Z4LmNsZWFyKCk7XG4gICAgdGhpcy5meEdmeC5jbGVhcigpO1xuXG4gICAgY29uc3QgcHVsc2UgPSAwLjUgKyAwLjUgKiBNYXRoLnNpbih0aGlzLmVsYXBzZWQgKiAzLjgpO1xuXG4gICAgLy8gMS4gSW50ZXItc2VjdG9yIHRyYW5zaXQgY29ycmlkb3JzXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCB0aGlzLnNpbS5zZWN0b3JzLmxlbmd0aDsgaSsrKSB7XG4gICAgICBjb25zdCBhID0gdGhpcy5zaW0uc2VjdG9yc1tpXTtcbiAgICAgIGNvbnN0IHZpc0EgPSB0aGlzLnNlY3RvclZpc3VhbHNbaV07XG4gICAgICBmb3IgKGNvbnN0IG5JZCBvZiBnZXROZWlnaGJvcnMoaSkpIHtcbiAgICAgICAgaWYgKG5JZCA8PSBpKSBjb250aW51ZTsgLy8gZHJhdyBlYWNoIHVuZGlyZWN0ZWQgZWRnZSBvbmNlXG4gICAgICAgIGNvbnN0IGIgPSB0aGlzLnNpbS5zZWN0b3JzW25JZF07XG4gICAgICAgIGNvbnN0IHZpc0IgPSB0aGlzLnNlY3RvclZpc3VhbHNbbklkXTtcblxuICAgICAgICBjb25zdCBxdWFyYW50aW5lZCA9IGEucXVhcmFudGluZVRpbWVyID4gMCB8fCBiLnF1YXJhbnRpbmVUaW1lciA+IDA7XG4gICAgICAgIGNvbnN0IGJhc3Rpb25CbG9ja2VkID0gYS5jb3ZlcmFnZSA+PSA5NSB8fCBiLmNvdmVyYWdlID49IDk1O1xuICAgICAgICBjb25zdCBob3RUaHJlYXQgPVxuICAgICAgICAgICFxdWFyYW50aW5lZCAmJlxuICAgICAgICAgICFiYXN0aW9uQmxvY2tlZCAmJlxuICAgICAgICAgICgoYS5tZWFzbGVzTG9hZCA+IDE4ICYmIGIuY292ZXJhZ2UgPCA5NSkgfHwgKGIubWVhc2xlc0xvYWQgPiAxOCAmJiBhLmNvdmVyYWdlIDwgOTUpKTtcblxuICAgICAgICBpZiAocXVhcmFudGluZWQpIHtcbiAgICAgICAgICB0aGlzLmNvcnJpZG9yR2Z4LmxpbmVTdHlsZSgyLjUsIENPTE9SUy5xdWFyYW50aW5lLCAwLjU1KTtcbiAgICAgICAgICB0aGlzLmRyYXdEYXNoZWRMaW5lKHRoaXMuY29ycmlkb3JHZngsIHZpc0EuY3gsIHZpc0EuY3ksIHZpc0IuY3gsIHZpc0IuY3ksIDgsIDYpO1xuICAgICAgICB9IGVsc2UgaWYgKGhvdFRocmVhdCkge1xuICAgICAgICAgIHRoaXMuY29ycmlkb3JHZngubGluZVN0eWxlKDMuMiwgQ09MT1JTLmNvcnJpZG9yRGFuZ2VyLCAwLjQ1ICsgMC40ICogcHVsc2UpO1xuICAgICAgICAgIHRoaXMuY29ycmlkb3JHZnguYmVnaW5QYXRoKCk7XG4gICAgICAgICAgdGhpcy5jb3JyaWRvckdmeC5tb3ZlVG8odmlzQS5jeCwgdmlzQS5jeSk7XG4gICAgICAgICAgdGhpcy5jb3JyaWRvckdmeC5saW5lVG8odmlzQi5jeCwgdmlzQi5jeSk7XG4gICAgICAgICAgdGhpcy5jb3JyaWRvckdmeC5zdHJva2VQYXRoKCk7XG4gICAgICAgIH0gZWxzZSBpZiAoYmFzdGlvbkJsb2NrZWQpIHtcbiAgICAgICAgICB0aGlzLmNvcnJpZG9yR2Z4LmxpbmVTdHlsZSgyLjIsIENPTE9SUy5jb3JyaWRvckJhc3Rpb24sIDAuNDIpO1xuICAgICAgICAgIHRoaXMuY29ycmlkb3JHZnguYmVnaW5QYXRoKCk7XG4gICAgICAgICAgdGhpcy5jb3JyaWRvckdmeC5tb3ZlVG8odmlzQS5jeCwgdmlzQS5jeSk7XG4gICAgICAgICAgdGhpcy5jb3JyaWRvckdmeC5saW5lVG8odmlzQi5jeCwgdmlzQi5jeSk7XG4gICAgICAgICAgdGhpcy5jb3JyaWRvckdmeC5zdHJva2VQYXRoKCk7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgdGhpcy5jb3JyaWRvckdmeC5saW5lU3R5bGUoMS44LCBDT0xPUlMuY29ycmlkb3JTYWZlLCAwLjU1KTtcbiAgICAgICAgICB0aGlzLmNvcnJpZG9yR2Z4LmJlZ2luUGF0aCgpO1xuICAgICAgICAgIHRoaXMuY29ycmlkb3JHZngubW92ZVRvKHZpc0EuY3gsIHZpc0EuY3kpO1xuICAgICAgICAgIHRoaXMuY29ycmlkb3JHZngubGluZVRvKHZpc0IuY3gsIHZpc0IuY3kpO1xuICAgICAgICAgIHRoaXMuY29ycmlkb3JHZnguc3Ryb2tlUGF0aCgpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gMi4gUmVuZGVyIGVhY2ggc2VjdG9yIHRpbGUsIHNoaWVsZCByaW5nLCB2YXVsdCBzdGF0ZSwgYW5kIHN0YXR1cyBpY29uc1xuICAgIGZvciAoY29uc3QgdmlzIG9mIHRoaXMuc2VjdG9yVmlzdWFscykge1xuICAgICAgY29uc3QgcyA9IHRoaXMuc2ltLnNlY3RvcnNbdmlzLmlkXTtcbiAgICAgIGNvbnN0IHRpZXIgPSBnZXRTaGllbGRUaWVyKHMuY292ZXJhZ2UpO1xuICAgICAgY29uc3QgaXNTZWxlY3RlZCA9IHZpcy5pZCA9PT0gdGhpcy5zaW0uc2VsZWN0ZWRTZWN0b3JJZCB8fCB2aXMuaWQgPT09IHRoaXMuaG92ZXJlZFNlY3RvcklkO1xuXG4gICAgICAvLyBWYXVsdCBmcmFtZSBpbmRleCBmcm9tIGludGVncml0eVxuICAgICAgY29uc3QgZnJhbWVJZHggPSBzLmludGVncml0eSA+PSA2NSA/IDAgOiBzLmludGVncml0eSA+PSAyNSA/IDEgOiAyO1xuICAgICAgdmlzLnZhdWx0U3ByaXRlLnNldEZyYW1lKGZyYW1lSWR4KTtcblxuICAgICAgLy8gQW1uZXNpYSByZWQgdGludCBmbGFzaFxuICAgICAgaWYgKHMuYW1uZXNpYUZsYXNoID4gMCkge1xuICAgICAgICB2aXMudmF1bHRTcHJpdGUuc2V0VGludCgweGZmNmI4MSk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB2aXMudmF1bHRTcHJpdGUuY2xlYXJUaW50KCk7XG4gICAgICB9XG5cbiAgICAgIC8vIERhcmsgYmFja2luZyBoZXggcGFkXG4gICAgICB0aGlzLnNoaWVsZEdmeC5maWxsU3R5bGUoMHgwODEzMjYsIDAuNzIpO1xuICAgICAgdGhpcy5kcmF3SGV4UG9seSh0aGlzLnNoaWVsZEdmeCwgdmlzLmN4LCB2aXMuY3ksIHRoaXMuaGV4UmFkaXVzICogMC44NiwgdHJ1ZSk7XG5cbiAgICAgIC8vIEhlcmQtSW1tdW5pdHkgU2hpZWxkIFJpbmcgKDw3MCUgdnVsbmVyYWJsZSBhbWJlci1yZWQsIDcwLTk0JSBwYXJ0aWFsIHllbGxvdy1jeWFuLCA+PTk1JSBicmlnaHQgZW1lcmFsZC1jeWFuKVxuICAgICAgY29uc3QgcmluZ1IgPSB0aGlzLmhleFJhZGl1cyAqIDAuOTI7XG4gICAgICBpZiAodGllciA9PT0gJ2Jhc3Rpb24nKSB7XG4gICAgICAgIC8vIERvdWJsZSBsdW1pbm91cyBlbWVyYWxkLWN5YW4gZ2VvbWV0cmljIHNoaWVsZFxuICAgICAgICB0aGlzLnNoaWVsZEdmeC5saW5lU3R5bGUoNC41LCBDT0xPUlMuYmFzdGlvbkdsb3csIDAuMjUgKyAwLjE4ICogcHVsc2UpO1xuICAgICAgICB0aGlzLmRyYXdIZXhQb2x5KHRoaXMuc2hpZWxkR2Z4LCB2aXMuY3gsIHZpcy5jeSwgcmluZ1IgKyA0LCBmYWxzZSk7XG4gICAgICAgIHRoaXMuc2hpZWxkR2Z4LmxpbmVTdHlsZSgyLjgsIENPTE9SUy5iYXN0aW9uLCAwLjk1KTtcbiAgICAgICAgdGhpcy5kcmF3SGV4UG9seSh0aGlzLnNoaWVsZEdmeCwgdmlzLmN4LCB2aXMuY3ksIHJpbmdSLCBmYWxzZSk7XG4gICAgICB9IGVsc2UgaWYgKHRpZXIgPT09ICdwYXJ0aWFsJykge1xuICAgICAgICAvLyBQYXJ0aWFsIHllbGxvdy1jeWFuIHJpbmcgKHZpc3VhbGx5IG9wZW4vc2VnbWVudGVkIHRvIHNob3cganVtcHMgY2FuIHN0aWxsIGhhcHBlbiEpXG4gICAgICAgIHRoaXMuc2hpZWxkR2Z4LmxpbmVTdHlsZSgyLjQsIENPTE9SUy5wYXJ0aWFsLCAwLjgyKTtcbiAgICAgICAgdGhpcy5kcmF3U2VnbWVudGVkSGV4KHRoaXMuc2hpZWxkR2Z4LCB2aXMuY3gsIHZpcy5jeSwgcmluZ1IsIDAuNjgpO1xuICAgICAgICB0aGlzLnNoaWVsZEdmeC5saW5lU3R5bGUoMS40LCBDT0xPUlMucGFydGlhbEN5YW4sIDAuNDUpO1xuICAgICAgICB0aGlzLmRyYXdIZXhQb2x5KHRoaXMuc2hpZWxkR2Z4LCB2aXMuY3gsIHZpcy5jeSwgcmluZ1IgLSA0LCBmYWxzZSk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICAvLyBWdWxuZXJhYmxlIGFtYmVyLXJlZCB3YXJuaW5nIHJpbmdcbiAgICAgICAgdGhpcy5zaGllbGRHZngubGluZVN0eWxlKDIuNiwgQ09MT1JTLnZ1bG5lcmFibGUsIDAuNTUgKyAwLjM1ICogcHVsc2UpO1xuICAgICAgICB0aGlzLmRyYXdTZWdtZW50ZWRIZXgodGhpcy5zaGllbGRHZngsIHZpcy5jeCwgdmlzLmN5LCByaW5nUiwgMC40NCk7XG4gICAgICB9XG5cbiAgICAgIC8vIDk1JSB0aHJlc2hvbGQgbG9jayBleHBhbmRpbmcgYnVyc3RcbiAgICAgIGlmIChzLnNoaWVsZExvY2tGbGFzaCA+IDApIHtcbiAgICAgICAgY29uc3QgdCA9IDEgLSBzLnNoaWVsZExvY2tGbGFzaCAvIDEuNDtcbiAgICAgICAgdGhpcy5meEdmeC5saW5lU3R5bGUoMywgQ09MT1JTLmJhc3Rpb25HbG93LCAoMSAtIHQpICogMC45KTtcbiAgICAgICAgdGhpcy5kcmF3SGV4UG9seSh0aGlzLmZ4R2Z4LCB2aXMuY3gsIHZpcy5jeSwgcmluZ1IgKyB0ICogMjQsIGZhbHNlKTtcbiAgICAgIH1cblxuICAgICAgLy8gQWRhcHRpdmUgUXVhcmFudGluZSBvdXRlciBvcmFuZ2UgaGV4IGJhcnJpZXJcbiAgICAgIGlmIChzLnF1YXJhbnRpbmVUaW1lciA+IDApIHtcbiAgICAgICAgdGhpcy5zaGllbGRHZngubGluZVN0eWxlKDMuMiwgQ09MT1JTLnF1YXJhbnRpbmUsIDAuOTIpO1xuICAgICAgICB0aGlzLmRyYXdTZWdtZW50ZWRIZXgodGhpcy5zaGllbGRHZngsIHZpcy5jeCwgdmlzLmN5LCByaW5nUiArIDcsIDAuNzgpO1xuICAgICAgfVxuXG4gICAgICAvLyBTZWNvbmRhcnktaW5mZWN0aW9uIHdhcm5pbmcgcmluZ1xuICAgICAgaWYgKHMuc2Vjb25kYXJ5UmlzayA+PSA0MCkge1xuICAgICAgICB0aGlzLmZ4R2Z4LmxpbmVTdHlsZSgyLCAweGU4NzlmOSwgMC4zNSArIDAuNDUgKiBwdWxzZSk7XG4gICAgICAgIHRoaXMuZHJhd1NlZ21lbnRlZEhleCh0aGlzLmZ4R2Z4LCB2aXMuY3gsIHZpcy5jeSwgcmluZ1IgKyAxMSwgMC41KTtcbiAgICAgIH1cblxuICAgICAgLy8gU2VsZWN0aW9uIC8gSG92ZXIgaGlnaGxpZ2h0XG4gICAgICBpZiAoaXNTZWxlY3RlZCAmJiB0aGlzLnNpbS5zY3JlZW4gPT09ICdwbGF5aW5nJykge1xuICAgICAgICB0aGlzLmZ4R2Z4LmxpbmVTdHlsZSgyLCAweGUwZjJmZSwgMC44NSk7XG4gICAgICAgIHRoaXMuZHJhd0hleFBvbHkodGhpcy5meEdmeCwgdmlzLmN4LCB2aXMuY3ksIHJpbmdSICsgNSwgZmFsc2UpO1xuICAgICAgfVxuXG4gICAgICAvLyBBY3RpdmUgTWVhc2xlcyBDbHVzdGVyXG4gICAgICBpZiAocy5tZWFzbGVzTG9hZCA+IDQpIHtcbiAgICAgICAgdmlzLm1lYXNsZXNTcHJpdGUuc2V0VmlzaWJsZSh0cnVlKTtcbiAgICAgICAgY29uc3QgbG9hZFJhdGlvID0gMC41NSArIChzLm1lYXNsZXNMb2FkIC8gMTAwKSAqIDAuNjU7XG4gICAgICAgIGNvbnN0IGJhc2VTY2FsZSA9ICh0aGlzLmhleFJhZGl1cyAqIDAuODQpIC8gMTU4O1xuICAgICAgICB2aXMubWVhc2xlc1Nwcml0ZS5zZXRTY2FsZShiYXNlU2NhbGUgKiBsb2FkUmF0aW8gKiAoMC45NCArIDAuMDggKiBwdWxzZSkpO1xuICAgICAgICB2aXMubWVhc2xlc1Nwcml0ZS5zZXRSb3RhdGlvbih0aGlzLmVsYXBzZWQgKiAwLjU1ICsgdmlzLmlkKTtcbiAgICAgICAgdmlzLm1lYXNsZXNTcHJpdGUuc2V0QWxwaGEoMC43NSArIDAuMjUgKiAocy5tZWFzbGVzTG9hZCAvIDEwMCkpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdmlzLm1lYXNsZXNTcHJpdGUuc2V0VmlzaWJsZShmYWxzZSk7XG4gICAgICB9XG5cbiAgICAgIC8vIE1vYmlsZSBDbGluaWMgYmFkZ2VcbiAgICAgIGlmIChzLmNsaW5pY1RpbWVyID4gMCkge1xuICAgICAgICB2aXMuY2xpbmljU3ByaXRlLnNldFZpc2libGUodHJ1ZSk7XG4gICAgICAgIHZpcy5jbGluaWNTcHJpdGUuc2V0QWxwaGEoMC44OCArIDAuMTIgKiBwdWxzZSk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB2aXMuY2xpbmljU3ByaXRlLnNldFZpc2libGUoZmFsc2UpO1xuICAgICAgfVxuXG4gICAgICAvLyBBbnRpdmlyYWwgYm9vc3RlciBzaGltbWVyXG4gICAgICBpZiAocy5ib29zdGVyRmxhc2ggPiAwKSB7XG4gICAgICAgIHZpcy5hbnRpdmlyYWxTcHJpdGUuc2V0VmlzaWJsZSh0cnVlKTtcbiAgICAgICAgdmlzLmFudGl2aXJhbFNwcml0ZS5zZXRBbHBoYShNYXRoLm1pbigxLCBzLmJvb3N0ZXJGbGFzaCAqIDEuMSkpO1xuICAgICAgICB2aXMuYW50aXZpcmFsU3ByaXRlLnNldFJvdGF0aW9uKC10aGlzLmVsYXBzZWQgKiAxLjIpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdmlzLmFudGl2aXJhbFNwcml0ZS5zZXRWaXNpYmxlKGZhbHNlKTtcbiAgICAgIH1cblxuICAgICAgLy8gU2VjdG9yIENvdmVyYWdlICUgdGV4dCAoY29sb3ItY29kZWQgdG8gNzAlIHZzIDk1JSB0aHJlc2hvbGQpXG4gICAgICBjb25zdCBjb3ZQY3QgPSBNYXRoLnJvdW5kKHMuY292ZXJhZ2UpO1xuICAgICAgdmlzLmNvdlRleHQuc2V0VGV4dChgJHtjb3ZQY3R9JWApO1xuICAgICAgdmlzLmNvdlRleHQuc2V0Q29sb3IoXG4gICAgICAgIHRpZXIgPT09ICdiYXN0aW9uJyA/ICcjMzRkMzk5JyA6IHRpZXIgPT09ICdwYXJ0aWFsJyA/ICcjZmRlMDQ3JyA6ICcjZmI3MTg1J1xuICAgICAgKTtcblxuICAgICAgLy8gQ29tcGFjdCBNZW1vcnkgSW50ZWdyaXR5IGJhciB1bmRlcm5lYXRoIHNlY3RvciBuYW1lXG4gICAgICBjb25zdCBiYXJXID0gdGhpcy5oZXhSYWRpdXMgKiAxLjI0O1xuICAgICAgY29uc3QgYmFySCA9IDU7XG4gICAgICBjb25zdCBieCA9IHZpcy5jeCAtIGJhclcgLyAyO1xuICAgICAgY29uc3QgYnkgPSB2aXMuY3kgKyB0aGlzLmhleFJhZGl1cyAqIDEuMjU7XG4gICAgICB0aGlzLmZ4R2Z4LmZpbGxTdHlsZSgweDBmMTcyYSwgMC45KTtcbiAgICAgIHRoaXMuZnhHZnguZmlsbFJvdW5kZWRSZWN0KGJ4LCBieSwgYmFyVywgYmFySCwgMik7XG4gICAgICBjb25zdCBtZW1Db2xvciA9IHMuaW50ZWdyaXR5ID49IDY1ID8gMHgzOGJkZjggOiBzLmludGVncml0eSA+PSAzNSA/IDB4ZjU5ZTBiIDogMHhmNDNmNWU7XG4gICAgICB0aGlzLmZ4R2Z4LmZpbGxTdHlsZShtZW1Db2xvciwgMC45NSk7XG4gICAgICB0aGlzLmZ4R2Z4LmZpbGxSb3VuZGVkUmVjdChieCwgYnksIE1hdGgubWF4KDAsIGJhclcgKiAocy5pbnRlZ3JpdHkgLyAxMDApKSwgYmFySCwgMik7XG4gICAgfVxuXG4gICAgLy8gMy4gQW5pbWF0ZWQgdHJhbnNtaXNzaW9uIGp1bXAgYXJjc1xuICAgIGZvciAobGV0IGkgPSB0aGlzLmp1bXBBcmNzLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCBhcmMgPSB0aGlzLmp1bXBBcmNzW2ldO1xuICAgICAgYXJjLnByb2dyZXNzICs9IGR0U2VjICogMS43NTtcbiAgICAgIGlmIChhcmMucHJvZ3Jlc3MgPj0gMSkge1xuICAgICAgICB0aGlzLmp1bXBBcmNzLnNwbGljZShpLCAxKTtcbiAgICAgICAgY29udGludWU7XG4gICAgICB9XG4gICAgICBjb25zdCB2aXNBID0gdGhpcy5zZWN0b3JWaXN1YWxzW2FyYy5mcm9tSWRdO1xuICAgICAgY29uc3QgdmlzQiA9IHRoaXMuc2VjdG9yVmlzdWFsc1thcmMudG9JZF07XG4gICAgICBjb25zdCB0ID0gYXJjLmJsb2NrZWQgPyBNYXRoLm1pbihhcmMucHJvZ3Jlc3MsIDAuNTUpIDogYXJjLnByb2dyZXNzO1xuICAgICAgY29uc3QgcHggPSBQaGFzZXIuTWF0aC5MaW5lYXIodmlzQS5jeCwgdmlzQi5jeCwgdCk7XG4gICAgICBjb25zdCBweSA9IFBoYXNlci5NYXRoLkxpbmVhcih2aXNBLmN5LCB2aXNCLmN5LCB0KTtcbiAgICAgIGNvbnN0IGNvbCA9IGFyYy5ibG9ja2VkID8gQ09MT1JTLmJhc3Rpb25HbG93IDogQ09MT1JTLnZ1bG5lcmFibGU7XG4gICAgICB0aGlzLmZ4R2Z4LmZpbGxTdHlsZShjb2wsIDEgLSBhcmMucHJvZ3Jlc3MgKiAwLjcpO1xuICAgICAgdGhpcy5meEdmeC5maWxsQ2lyY2xlKHB4LCBweSwgYXJjLmJsb2NrZWQgPyA1IDogNi41KTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGRyYXdIZXhQb2x5KFxuICAgIGc6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcyxcbiAgICBjeDogbnVtYmVyLFxuICAgIGN5OiBudW1iZXIsXG4gICAgcmFkaXVzOiBudW1iZXIsXG4gICAgZmlsbDogYm9vbGVhblxuICApOiB2b2lkIHtcbiAgICBnLmJlZ2luUGF0aCgpO1xuICAgIGZvciAobGV0IGsgPSAwOyBrIDwgNjsgaysrKSB7XG4gICAgICBjb25zdCBhbmdsZSA9IChNYXRoLlBJIC8gMykgKiBrO1xuICAgICAgY29uc3QgeCA9IGN4ICsgTWF0aC5jb3MoYW5nbGUpICogcmFkaXVzO1xuICAgICAgY29uc3QgeSA9IGN5ICsgTWF0aC5zaW4oYW5nbGUpICogcmFkaXVzO1xuICAgICAgaWYgKGsgPT09IDApIGcubW92ZVRvKHgsIHkpO1xuICAgICAgZWxzZSBnLmxpbmVUbyh4LCB5KTtcbiAgICB9XG4gICAgZy5jbG9zZVBhdGgoKTtcbiAgICBpZiAoZmlsbCkgZy5maWxsUGF0aCgpO1xuICAgIGVsc2UgZy5zdHJva2VQYXRoKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdTZWdtZW50ZWRIZXgoXG4gICAgZzogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzLFxuICAgIGN4OiBudW1iZXIsXG4gICAgY3k6IG51bWJlcixcbiAgICByYWRpdXM6IG51bWJlcixcbiAgICBzZWdtZW50UmF0aW86IG51bWJlclxuICApOiB2b2lkIHtcbiAgICBjb25zdCBwYWQgPSAoMSAtIHNlZ21lbnRSYXRpbykgLyAyO1xuICAgIGZvciAobGV0IGsgPSAwOyBrIDwgNjsgaysrKSB7XG4gICAgICBjb25zdCBhMCA9IChNYXRoLlBJIC8gMykgKiBrO1xuICAgICAgY29uc3QgYTEgPSAoTWF0aC5QSSAvIDMpICogKChrICsgMSkgJSA2KTtcbiAgICAgIGNvbnN0IHgwID0gY3ggKyBNYXRoLmNvcyhhMCkgKiByYWRpdXM7XG4gICAgICBjb25zdCB5MCA9IGN5ICsgTWF0aC5zaW4oYTApICogcmFkaXVzO1xuICAgICAgY29uc3QgeDEgPSBjeCArIE1hdGguY29zKGExKSAqIHJhZGl1cztcbiAgICAgIGNvbnN0IHkxID0gY3kgKyBNYXRoLnNpbihhMSkgKiByYWRpdXM7XG4gICAgICBjb25zdCBzeCA9IHgwICsgKHgxIC0geDApICogcGFkO1xuICAgICAgY29uc3Qgc3kgPSB5MCArICh5MSAtIHkwKSAqIHBhZDtcbiAgICAgIGNvbnN0IGV4ID0geDAgKyAoeDEgLSB4MCkgKiAoMSAtIHBhZCk7XG4gICAgICBjb25zdCBleSA9IHkwICsgKHkxIC0geTApICogKDEgLSBwYWQpO1xuICAgICAgZy5iZWdpblBhdGgoKTtcbiAgICAgIGcubW92ZVRvKHN4LCBzeSk7XG4gICAgICBnLmxpbmVUbyhleCwgZXkpO1xuICAgICAgZy5zdHJva2VQYXRoKCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBkcmF3RGFzaGVkTGluZShcbiAgICBnOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3MsXG4gICAgeDA6IG51bWJlcixcbiAgICB5MDogbnVtYmVyLFxuICAgIHgxOiBudW1iZXIsXG4gICAgeTE6IG51bWJlcixcbiAgICBkYXNoOiBudW1iZXIsXG4gICAgZ2FwOiBudW1iZXJcbiAgKTogdm9pZCB7XG4gICAgY29uc3QgZGlzdCA9IE1hdGguaHlwb3QoeDEgLSB4MCwgeTEgLSB5MCk7XG4gICAgaWYgKGRpc3QgPCAxKSByZXR1cm47XG4gICAgY29uc3QgZHggPSAoeDEgLSB4MCkgLyBkaXN0O1xuICAgIGNvbnN0IGR5ID0gKHkxIC0geTApIC8gZGlzdDtcbiAgICBsZXQgZCA9IDA7XG4gICAgd2hpbGUgKGQgPCBkaXN0KSB7XG4gICAgICBjb25zdCBlbmQgPSBNYXRoLm1pbihkaXN0LCBkICsgZGFzaCk7XG4gICAgICBnLmJlZ2luUGF0aCgpO1xuICAgICAgZy5tb3ZlVG8oeDAgKyBkeCAqIGQsIHkwICsgZHkgKiBkKTtcbiAgICAgIGcubGluZVRvKHgwICsgZHggKiBlbmQsIHkwICsgZHkgKiBlbmQpO1xuICAgICAgZy5zdHJva2VQYXRoKCk7XG4gICAgICBkICs9IGRhc2ggKyBnYXA7XG4gICAgfVxuICB9XG59XG4iLCAiaW1wb3J0IHsgU2hpZWxkVGllciwgVG9vbElkIH0gZnJvbSAnLi90eXBlcyc7XG5cbmV4cG9ydCBjb25zdCBHUklEX0NPTFMgPSA0O1xuZXhwb3J0IGNvbnN0IEdSSURfUk9XUyA9IDM7XG5leHBvcnQgY29uc3QgVE9UQUxfTU9OVEhTID0gMjQ7XG5leHBvcnQgY29uc3QgTU9OVEhfRFVSQVRJT05fU0VDID0gNC41OyAvLyAyNCBtb250aHMgPSAxMDhzIGF0IDF4LCA1NHMgYXQgMnhcbmV4cG9ydCBjb25zdCBXSU5fSU5URUdSSVRZX1RIUkVTSE9MRCA9IDUwO1xuXG5leHBvcnQgY29uc3QgU1RBUlRJTkdfUlAgPSA4NTtcbmV4cG9ydCBjb25zdCBNQVhfUlAgPSAyNjA7XG5cbmV4cG9ydCBjb25zdCBUT09MX0NPU1RTOiBSZWNvcmQ8RXhjbHVkZTxUb29sSWQsICdyZXNlYXJjaCc+LCBudW1iZXI+ID0ge1xuICB2YWNjaW5hdGU6IDIwLFxuICBjbGluaWM6IDI1LFxuICBxdWFyYW50aW5lOiAxNSxcbiAgYW50aXZpcmFsOiAyMixcbn07XG5cbmV4cG9ydCBjb25zdCBSRVNFQVJDSF9TVEVQUzogQXJyYXk8e1xuICB0cmFjazogJ3ZhY2NpbmVFZmZpY2FjeScgfCAnY2xpbmljU3BlZWQnIHwgJ21lbW9yeVJlc2lsaWVuY2UnO1xuICBjb3N0OiBudW1iZXI7XG4gIGxhYmVsOiBzdHJpbmc7XG4gIGJhbm5lcjogc3RyaW5nO1xufT4gPSBbXG4gIHsgdHJhY2s6ICd2YWNjaW5lRWZmaWNhY3knLCBjb3N0OiAzNSwgbGFiZWw6ICdWYXggRWZmaWNhY3kgSScsIGJhbm5lcjogJ1Jlc2VhcmNoOiBWYWNjaW5hdGlvbiBEcml2ZXMgbm93IGdyYW50ICsxNSUgY292ZXJhZ2UhJyB9LFxuICB7IHRyYWNrOiAnY2xpbmljU3BlZWQnLCBjb3N0OiA0MCwgbGFiZWw6ICdSYXBpZCBDbGluaWNzIEknLCBiYW5uZXI6ICdSZXNlYXJjaDogTW9iaWxlIENsaW5pY3MgbGFzdCA1LjAgbW9udGhzICYgY2xlYXIgbWVhc2xlcyBmYXN0ZXIhJyB9LFxuICB7IHRyYWNrOiAnbWVtb3J5UmVzaWxpZW5jZScsIGNvc3Q6IDQ1LCBsYWJlbDogJ1ZhdWx0IFNoaWVsZCBJJywgYmFubmVyOiAnUmVzZWFyY2g6IE1lbW9yeSBCL1QtQ2VsbCB2YXVsdHMgcmVzaXN0IDI1JSBtb3JlIEltbXVuZSBBbW5lc2lhIScgfSxcbiAgeyB0cmFjazogJ3ZhY2NpbmVFZmZpY2FjeScsIGNvc3Q6IDU1LCBsYWJlbDogJ1ZheCBFZmZpY2FjeSBJSScsIGJhbm5lcjogJ1Jlc2VhcmNoOiBWYWNjaW5hdGlvbiBEcml2ZXMgbm93IGdyYW50ICsxOCUgY292ZXJhZ2UhJyB9LFxuICB7IHRyYWNrOiAnY2xpbmljU3BlZWQnLCBjb3N0OiA2MCwgbGFiZWw6ICdSYXBpZCBDbGluaWNzIElJJywgYmFubmVyOiAnUmVzZWFyY2g6IE1vYmlsZSBDbGluaWNzIGxhc3QgNi41IG1vbnRocyB3aXRoIG1heGltdW0gc3VwcHJlc3Npb24hJyB9LFxuICB7IHRyYWNrOiAnbWVtb3J5UmVzaWxpZW5jZScsIGNvc3Q6IDY1LCBsYWJlbDogJ1ZhdWx0IFNoaWVsZCBJSScsIGJhbm5lcjogJ1Jlc2VhcmNoOiBNZW1vcnkgdmF1bHRzIHJlc2lzdCA0NSUgbW9yZSBBbW5lc2lhICYgQW50aXZpcmFscyByZXN0b3JlICsyNCUhJyB9LFxuXTtcblxuZXhwb3J0IGludGVyZmFjZSBTZWN0b3JUZW1wbGF0ZSB7XG4gIG5hbWU6IHN0cmluZztcbiAgaW5pdGlhbENvdmVyYWdlOiBudW1iZXI7XG4gIGluaXRpYWxSaXNrOiBudW1iZXI7XG59XG5cbmV4cG9ydCBjb25zdCBTRUNUT1JfVEVNUExBVEVTOiBTZWN0b3JUZW1wbGF0ZVtdID0gW1xuICB7IG5hbWU6ICdOb3J0aGdhdGUnLCAgICAgaW5pdGlhbENvdmVyYWdlOiA2NCwgaW5pdGlhbFJpc2s6IDEwIH0sXG4gIHsgbmFtZTogJ0hhcmJvciBXYXJkJywgICBpbml0aWFsQ292ZXJhZ2U6IDcyLCBpbml0aWFsUmlzazogNyB9LFxuICB7IG5hbWU6ICdNaWR0b3duIENvcmUnLCAgaW5pdGlhbENvdmVyYWdlOiA3NSwgaW5pdGlhbFJpc2s6IDYgfSxcbiAgeyBuYW1lOiAnRWFzdCBBcmNoaXZlJywgIGluaXRpYWxDb3ZlcmFnZTogNjcsIGluaXRpYWxSaXNrOiA5IH0sXG4gIHsgbmFtZTogJ1dlc3QgQ29tbW9ucycsICBpbml0aWFsQ292ZXJhZ2U6IDcxLCBpbml0aWFsUmlzazogOCB9LFxuICB7IG5hbWU6ICdDaXZpYyBIdWInLCAgICAgaW5pdGlhbENvdmVyYWdlOiA2NSwgaW5pdGlhbFJpc2s6IDEwIH0sXG4gIHsgbmFtZTogJ0ZvdW5kcnkgUm93JywgICBpbml0aWFsQ292ZXJhZ2U6IDc0LCBpbml0aWFsUmlzazogNyB9LFxuICB7IG5hbWU6ICdMYWtlc2lkZScsICAgICAgaW5pdGlhbENvdmVyYWdlOiA2OSwgaW5pdGlhbFJpc2s6IDkgfSxcbiAgeyBuYW1lOiAnU291dGggUGllcicsICAgIGluaXRpYWxDb3ZlcmFnZTogNjMsIGluaXRpYWxSaXNrOiAxMSB9LFxuICB7IG5hbWU6ICdPYWtyaWRnZScsICAgICAgaW5pdGlhbENvdmVyYWdlOiA3NiwgaW5pdGlhbFJpc2s6IDYgfSxcbiAgeyBuYW1lOiAnQ2VudHJhbCBWYXVsdCcsIGluaXRpYWxDb3ZlcmFnZTogNzMsIGluaXRpYWxSaXNrOiA3IH0sXG4gIHsgbmFtZTogJ0JheXZpZXcnLCAgICAgICBpbml0aWFsQ292ZXJhZ2U6IDY2LCBpbml0aWFsUmlzazogOSB9LFxuXTtcblxuZXhwb3J0IGludGVyZmFjZSBXYXZlRXZlbnREZWYge1xuICBtb250aDogbnVtYmVyO1xuICBjb3VudDogbnVtYmVyO1xuICBpbnRlbnNpdHk6IG51bWJlcjtcbiAgbGFiZWw6IHN0cmluZztcbn1cblxuZXhwb3J0IGNvbnN0IE9VVEJSRUFLX1dBVkVTOiBXYXZlRXZlbnREZWZbXSA9IFtcbiAgeyBtb250aDogMC4yNSwgY291bnQ6IDEsIGludGVuc2l0eTogMzYsIGxhYmVsOiAnSW5pdGlhbCBNZWFzbGVzIE91dGJyZWFrIGRldGVjdGVkISBSYWlzZSBjb3ZlcmFnZSB0byA5NSUgdG8gYmxvY2sgc3ByZWFkLicgfSxcbiAgeyBtb250aDogNC41LCAgY291bnQ6IDIsIGludGVuc2l0eTogNDAsIGxhYmVsOiAnTW9udGggNTogUmVnaW9uYWwgTWVhc2xlcyBDbHVzdGVyIFx1MjAxNCA3MCUgc2hpZWxkcyB3aWxsIG5vdCBzdG9wIGNoYWluIGp1bXBzIScgfSxcbiAgeyBtb250aDogOS41LCAgY291bnQ6IDIsIGludGVuc2l0eTogNDUsIGxhYmVsOiAnTW9udGggMTA6IFdpbnRlciBPdXRicmVhayBTdXJnZSBcdTIwMTQgcHJvdGVjdCBNZW1vcnkgQi9ULUNlbGwgdmF1bHRzIScgfSxcbiAgeyBtb250aDogMTQuNSwgY291bnQ6IDIsIGludGVuc2l0eTogNDgsIGxhYmVsOiAnWWVhciAyIE91dGJyZWFrIFdhdmUgXHUyMDE0IHdhdGNoIFNlY29uZGFyeSBJbmZlY3Rpb24gUmlzayBvbiBkYW1hZ2VkIHZhdWx0cyEnIH0sXG4gIHsgbW9udGg6IDE5LjUsIGNvdW50OiAzLCBpbnRlbnNpdHk6IDUyLCBsYWJlbDogJ01vbnRoIDIwOiBGaW5hbCBNZWFzbGVzIFN1cmdlIFx1MjAxNCBob2xkIHRoZSBCYXN0aW9uIHRvIE1vbnRoIDI0IScgfSxcbl07XG5cbmV4cG9ydCBjb25zdCBDT0xPUlMgPSB7XG4gIGJnOiAweDA3MGQxOSxcbiAgdnVsbmVyYWJsZTogMHhmNDNmNWUsXG4gIHZ1bG5lcmFibGVBbWJlcjogMHhmNTllMGIsXG4gIHBhcnRpYWw6IDB4ZWFiMzA4LFxuICBwYXJ0aWFsQ3lhbjogMHgzOGJkZjgsXG4gIGJhc3Rpb246IDB4MTBiOTgxLFxuICBiYXN0aW9uR2xvdzogMHgyZGQ0YmYsXG4gIHF1YXJhbnRpbmU6IDB4Zjk3MzE2LFxuICBhbnRpdmlyYWw6IDB4YTc4YmZhLFxuICBjb3JyaWRvclNhZmU6IDB4MWUzYTVmLFxuICBjb3JyaWRvckRhbmdlcjogMHhmNDNmNWUsXG4gIGNvcnJpZG9yQmFzdGlvbjogMHgxMGI5ODEsXG59O1xuXG5leHBvcnQgZnVuY3Rpb24gZ2V0U2hpZWxkVGllcihjb3ZlcmFnZTogbnVtYmVyKTogU2hpZWxkVGllciB7XG4gIGlmIChjb3ZlcmFnZSA+PSA5NSkgcmV0dXJuICdiYXN0aW9uJztcbiAgaWYgKGNvdmVyYWdlID49IDcwKSByZXR1cm4gJ3BhcnRpYWwnO1xuICByZXR1cm4gJ3Z1bG5lcmFibGUnO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gZ2V0TmVpZ2hib3JzKHNlY3RvcklkOiBudW1iZXIpOiBudW1iZXJbXSB7XG4gIGNvbnN0IGNvbCA9IHNlY3RvcklkICUgR1JJRF9DT0xTO1xuICBjb25zdCByb3cgPSBNYXRoLmZsb29yKHNlY3RvcklkIC8gR1JJRF9DT0xTKTtcbiAgY29uc3QgcmVzOiBudW1iZXJbXSA9IFtdO1xuICBpZiAoY29sID4gMCkgcmVzLnB1c2goc2VjdG9ySWQgLSAxKTtcbiAgaWYgKGNvbCA8IEdSSURfQ09MUyAtIDEpIHJlcy5wdXNoKHNlY3RvcklkICsgMSk7XG4gIGlmIChyb3cgPiAwKSByZXMucHVzaChzZWN0b3JJZCAtIEdSSURfQ09MUyk7XG4gIGlmIChyb3cgPCBHUklEX1JPV1MgLSAxKSByZXMucHVzaChzZWN0b3JJZCArIEdSSURfQ09MUyk7XG4gIHJldHVybiByZXM7XG59XG4iLCAiaW1wb3J0IHtcbiAgR1JJRF9DT0xTLFxuICBHUklEX1JPV1MsXG4gIE1BWF9SUCxcbiAgTU9OVEhfRFVSQVRJT05fU0VDLFxuICBPVVRCUkVBS19XQVZFUyxcbiAgUkVTRUFSQ0hfU1RFUFMsXG4gIFNFQ1RPUl9URU1QTEFURVMsXG4gIFNUQVJUSU5HX1JQLFxuICBUT09MX0NPU1RTLFxuICBUT1RBTF9NT05USFMsXG4gIFdJTl9JTlRFR1JJVFlfVEhSRVNIT0xELFxuICBnZXROZWlnaGJvcnMsXG4gIGdldFNoaWVsZFRpZXIsXG59IGZyb20gJy4vY29uZmlnJztcbmltcG9ydCB7IFNmeEtleSB9IGZyb20gJy4vYXVkaW8nO1xuaW1wb3J0IHtcbiAgR2FtZVNuYXBzaG90LFxuICBSZXNlYXJjaFN0YXRlLFxuICBTY3JlZW5TdGF0ZSxcbiAgU2VjdG9yU3RhdGUsXG4gIFNpbXVsYXRpb25TdGF0cyxcbiAgVG9vbElkLFxufSBmcm9tICcuL3R5cGVzJztcblxuZXhwb3J0IGludGVyZmFjZSBTaW1DYWxsYmFja3Mge1xuICBvblNmeD86IChrZXk6IFNmeEtleSwgdm9sdW1lPzogbnVtYmVyKSA9PiB2b2lkO1xuICBvbkZsb2F0VGV4dD86IChzZWN0b3JJZDogbnVtYmVyLCB0ZXh0OiBzdHJpbmcsIGNvbG9yOiBzdHJpbmcpID0+IHZvaWQ7XG4gIG9uSnVtcEFyYz86IChmcm9tSWQ6IG51bWJlciwgdG9JZDogbnVtYmVyLCBibG9ja2VkOiBib29sZWFuKSA9PiB2b2lkO1xuICBvblN0YXRlQ2hhbmdlPzogKHNuYXBzaG90OiBHYW1lU25hcHNob3QpID0+IHZvaWQ7XG59XG5cbmZ1bmN0aW9uIG11bGJlcnJ5MzIoc2VlZDogbnVtYmVyKTogKCkgPT4gbnVtYmVyIHtcbiAgbGV0IGEgPSBzZWVkID4+PiAwO1xuICByZXR1cm4gKCkgPT4ge1xuICAgIGEgfD0gMDtcbiAgICBhID0gKGEgKyAweDZkMmI3OWY1KSB8IDA7XG4gICAgbGV0IHQgPSBNYXRoLmltdWwoYSBeIChhID4+PiAxNSksIDEgfCBhKTtcbiAgICB0ID0gKHQgKyBNYXRoLmltdWwodCBeICh0ID4+PiA3KSwgNjEgfCB0KSkgXiB0O1xuICAgIHJldHVybiAoKHQgXiAodCA+Pj4gMTQpKSA+Pj4gMCkgLyA0Mjk0OTY3Mjk2O1xuICB9O1xufVxuXG5leHBvcnQgY2xhc3MgQmFzdGlvblNpbXVsYXRpb24ge1xuICBzY3JlZW46IFNjcmVlblN0YXRlID0gJ3RpdGxlJztcbiAgbW9udGhGbG9hdCA9IDA7XG4gIHBhdXNlZCA9IGZhbHNlO1xuICBzcGVlZDogMSB8IDIgPSAxO1xuICBycCA9IFNUQVJUSU5HX1JQO1xuICBzZWxlY3RlZFRvb2w6IFRvb2xJZCA9ICd2YWNjaW5hdGUnO1xuICBzZWxlY3RlZFNlY3RvcklkID0gMDtcbiAgc2VjdG9yczogU2VjdG9yU3RhdGVbXSA9IFtdO1xuICByZXNlYXJjaDogUmVzZWFyY2hTdGF0ZSA9IHtcbiAgICB2YWNjaW5lRWZmaWNhY3k6IDAsXG4gICAgY2xpbmljU3BlZWQ6IDAsXG4gICAgbWVtb3J5UmVzaWxpZW5jZTogMCxcbiAgICB0b3RhbExldmVsOiAwLFxuICB9O1xuICBzdGF0czogU2ltdWxhdGlvblN0YXRzID0ge1xuICAgIHBlYWtDb3ZlcmFnZTogMCxcbiAgICBvdXRicmVha3NDb250YWluZWQ6IDAsXG4gICAgc2Vjb25kYXJ5U3VyZ2VzOiAwLFxuICAgIGFjdGlvbnNUYWtlbjogMCxcbiAgICB2aWN0b3J5OiBmYWxzZSxcbiAgICBlbmRSZWFzb246ICcnLFxuICB9O1xuXG4gIGJhbm5lclRleHQgPSAnJztcbiAgYmFubmVyS2luZDogJ2luZm8nIHwgJ2RhbmdlcicgfCAnc3VjY2VzcycgPSAnaW5mbyc7XG4gIGJhbm5lclRpbWVyID0gMDtcblxuICBwcml2YXRlIHJuZzogKCkgPT4gbnVtYmVyID0gbXVsYmVycnkzMigyMDI2MDcxMik7XG4gIHByaXZhdGUgdHJpZ2dlcmVkV2F2ZXMgPSBuZXcgU2V0PG51bWJlcj4oKTtcbiAgcHJpdmF0ZSBzZWNvbmRhcnlDaGVja0FjY3VtID0gMDtcbiAgcHJpdmF0ZSBqdW1wQ2hlY2tBY2N1bSA9IDA7XG4gIHByaXZhdGUgYW1uZXNpYVNmeENvb2xkb3duID0gMDtcbiAgcHJpdmF0ZSBjYWxsYmFja3M6IFNpbUNhbGxiYWNrcztcblxuICBjb25zdHJ1Y3RvcihjYWxsYmFja3M6IFNpbUNhbGxiYWNrcyA9IHt9KSB7XG4gICAgdGhpcy5jYWxsYmFja3MgPSBjYWxsYmFja3M7XG4gICAgdGhpcy5yZXNldCgndGl0bGUnKTtcbiAgfVxuXG4gIHJlc2V0KG5leHRTY3JlZW46IFNjcmVlblN0YXRlID0gJ3BsYXlpbmcnKTogdm9pZCB7XG4gICAgdGhpcy5ybmcgPSBtdWxiZXJyeTMyKDIwMjYwNzEyKTtcbiAgICB0aGlzLnNjcmVlbiA9IG5leHRTY3JlZW47XG4gICAgdGhpcy5tb250aEZsb2F0ID0gMDtcbiAgICB0aGlzLnBhdXNlZCA9IGZhbHNlO1xuICAgIHRoaXMuc3BlZWQgPSAxO1xuICAgIHRoaXMucnAgPSBTVEFSVElOR19SUDtcbiAgICB0aGlzLnNlbGVjdGVkVG9vbCA9ICd2YWNjaW5hdGUnO1xuICAgIHRoaXMuc2VsZWN0ZWRTZWN0b3JJZCA9IDU7XG4gICAgdGhpcy50cmlnZ2VyZWRXYXZlcy5jbGVhcigpO1xuICAgIHRoaXMuc2Vjb25kYXJ5Q2hlY2tBY2N1bSA9IDA7XG4gICAgdGhpcy5qdW1wQ2hlY2tBY2N1bSA9IDA7XG4gICAgdGhpcy5hbW5lc2lhU2Z4Q29vbGRvd24gPSAwO1xuXG4gICAgdGhpcy5yZXNlYXJjaCA9IHtcbiAgICAgIHZhY2NpbmVFZmZpY2FjeTogMCxcbiAgICAgIGNsaW5pY1NwZWVkOiAwLFxuICAgICAgbWVtb3J5UmVzaWxpZW5jZTogMCxcbiAgICAgIHRvdGFsTGV2ZWw6IDAsXG4gICAgfTtcblxuICAgIHRoaXMuc2VjdG9ycyA9IFNFQ1RPUl9URU1QTEFURVMubWFwKCh0cGwsIGlkeCkgPT4gKHtcbiAgICAgIGlkOiBpZHgsXG4gICAgICBjb2w6IGlkeCAlIEdSSURfQ09MUyxcbiAgICAgIHJvdzogTWF0aC5mbG9vcihpZHggLyBHUklEX0NPTFMpLFxuICAgICAgbmFtZTogdHBsLm5hbWUsXG4gICAgICBjb3ZlcmFnZTogdHBsLmluaXRpYWxDb3ZlcmFnZSxcbiAgICAgIGludGVncml0eTogMTAwLFxuICAgICAgc2Vjb25kYXJ5UmlzazogdHBsLmluaXRpYWxSaXNrLFxuICAgICAgbWVhc2xlc0xvYWQ6IDAsXG4gICAgICBjbGluaWNUaW1lcjogMCxcbiAgICAgIHF1YXJhbnRpbmVUaW1lcjogMCxcbiAgICAgIGFtbmVzaWFGbGFzaDogMCxcbiAgICAgIGJvb3N0ZXJGbGFzaDogMCxcbiAgICAgIHNoaWVsZExvY2tGbGFzaDogMCxcbiAgICB9KSk7XG5cbiAgICBjb25zdCBpbml0Q292ID0gdGhpcy5nZXRBdmdDb3ZlcmFnZSgpO1xuICAgIHRoaXMuc3RhdHMgPSB7XG4gICAgICBwZWFrQ292ZXJhZ2U6IGluaXRDb3YsXG4gICAgICBvdXRicmVha3NDb250YWluZWQ6IDAsXG4gICAgICBzZWNvbmRhcnlTdXJnZXM6IDAsXG4gICAgICBhY3Rpb25zVGFrZW46IDAsXG4gICAgICB2aWN0b3J5OiBmYWxzZSxcbiAgICAgIGVuZFJlYXNvbjogJycsXG4gICAgfTtcblxuICAgIHRoaXMuc2V0QmFubmVyKFxuICAgICAgbmV4dFNjcmVlbiA9PT0gJ3BsYXlpbmcnXG4gICAgICAgID8gJ01pc3Npb24gQWN0aXZlOiBSZWFjaCA5NSUgSGVyZCBJbW11bml0eSB0byBibG9jayBNZWFzbGVzICYgSW1tdW5lIEFtbmVzaWEuJ1xuICAgICAgICA6ICcnLFxuICAgICAgJ2luZm8nLFxuICAgICAgNS4wXG4gICAgKTtcbiAgICB0aGlzLmVtaXRDaGFuZ2UoKTtcbiAgfVxuXG4gIHN0YXJ0KCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSB7XG4gICAgICB0aGlzLnJlc2V0KCdwbGF5aW5nJyk7XG4gICAgfVxuICB9XG5cbiAgdG9nZ2xlUGF1c2UoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcbiAgICB0aGlzLnBhdXNlZCA9ICF0aGlzLnBhdXNlZDtcbiAgICB0aGlzLmNhbGxiYWNrcy5vblNmeD8uKCd1aV9jbGljaycsIDAuNTUpO1xuICAgIHRoaXMuZW1pdENoYW5nZSgpO1xuICB9XG5cbiAgc2V0UGF1c2VkKHZhbHVlOiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy5wYXVzZWQgPSB2YWx1ZTtcbiAgICB0aGlzLmVtaXRDaGFuZ2UoKTtcbiAgfVxuXG4gIHRvZ2dsZVNwZWVkKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG4gICAgdGhpcy5zcGVlZCA9IHRoaXMuc3BlZWQgPT09IDEgPyAyIDogMTtcbiAgICB0aGlzLmNhbGxiYWNrcy5vblNmeD8uKCd1aV9jbGljaycsIDAuNTUpO1xuICAgIHRoaXMuZW1pdENoYW5nZSgpO1xuICB9XG5cbiAgc2VsZWN0VG9vbCh0b29sOiBUb29sSWQpOiBib29sZWFuIHtcbiAgICBpZiAodG9vbCA9PT0gJ3Jlc2VhcmNoJykge1xuICAgICAgcmV0dXJuIHRoaXMuaW52ZXN0UmVzZWFyY2goKTtcbiAgICB9XG4gICAgdGhpcy5zZWxlY3RlZFRvb2wgPSB0b29sO1xuICAgIHRoaXMuY2FsbGJhY2tzLm9uU2Z4Py4oJ3VpX2NsaWNrJywgMC41KTtcbiAgICB0aGlzLmVtaXRDaGFuZ2UoKTtcbiAgICByZXR1cm4gdHJ1ZTtcbiAgfVxuXG4gIHNlbGVjdFNlY3RvcihzZWN0b3JJZDogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKHNlY3RvcklkIDwgMCB8fCBzZWN0b3JJZCA+PSB0aGlzLnNlY3RvcnMubGVuZ3RoKSByZXR1cm47XG4gICAgdGhpcy5zZWxlY3RlZFNlY3RvcklkID0gc2VjdG9ySWQ7XG4gICAgdGhpcy5lbWl0Q2hhbmdlKCk7XG4gIH1cblxuICBnZXROZXh0UmVzZWFyY2hTdGVwKCkge1xuICAgIGlmICh0aGlzLnJlc2VhcmNoLnRvdGFsTGV2ZWwgPj0gUkVTRUFSQ0hfU1RFUFMubGVuZ3RoKSByZXR1cm4gbnVsbDtcbiAgICByZXR1cm4gUkVTRUFSQ0hfU1RFUFNbdGhpcy5yZXNlYXJjaC50b3RhbExldmVsXTtcbiAgfVxuXG4gIGludmVzdFJlc2VhcmNoKCk6IGJvb2xlYW4ge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm4gZmFsc2U7XG4gICAgY29uc3Qgc3RlcCA9IHRoaXMuZ2V0TmV4dFJlc2VhcmNoU3RlcCgpO1xuICAgIGlmICghc3RlcCkge1xuICAgICAgdGhpcy5zZXRCYW5uZXIoJ0FsbCBQdWJsaWMgSGVhbHRoIFJlc2VhcmNoIHRyYWNrcyBtYXhpbWl6ZWQhJywgJ3N1Y2Nlc3MnLCAzLjApO1xuICAgICAgdGhpcy5lbWl0Q2hhbmdlKCk7XG4gICAgICByZXR1cm4gZmFsc2U7XG4gICAgfVxuICAgIGlmICh0aGlzLnJwIDwgc3RlcC5jb3N0KSB7XG4gICAgICB0aGlzLnNldEJhbm5lcihgTmVlZCAke3N0ZXAuY29zdH0gUlAgZm9yICR7c3RlcC5sYWJlbH0uYCwgJ2RhbmdlcicsIDIuNCk7XG4gICAgICB0aGlzLmNhbGxiYWNrcy5vblNmeD8uKCd1aV9jbGljaycsIDAuMzUpO1xuICAgICAgdGhpcy5lbWl0Q2hhbmdlKCk7XG4gICAgICByZXR1cm4gZmFsc2U7XG4gICAgfVxuICAgIHRoaXMucnAgLT0gc3RlcC5jb3N0O1xuICAgIHRoaXMucmVzZWFyY2hbc3RlcC50cmFja10gKz0gMTtcbiAgICB0aGlzLnJlc2VhcmNoLnRvdGFsTGV2ZWwgKz0gMTtcbiAgICB0aGlzLnN0YXRzLmFjdGlvbnNUYWtlbiArPSAxO1xuICAgIHRoaXMuc2V0QmFubmVyKHN0ZXAuYmFubmVyLCAnc3VjY2VzcycsIDQuNSk7XG4gICAgdGhpcy5jYWxsYmFja3Mub25TZng/LigncmVzZWFyY2gnLCAwLjgpO1xuICAgIHRoaXMuY2FsbGJhY2tzLm9uRmxvYXRUZXh0Py4odGhpcy5zZWxlY3RlZFNlY3RvcklkLCBgTEFCOiAke3N0ZXAubGFiZWx9YCwgJyMzOGJkZjgnKTtcbiAgICB0aGlzLmVtaXRDaGFuZ2UoKTtcbiAgICByZXR1cm4gdHJ1ZTtcbiAgfVxuXG4gIGFwcGx5VG9vbFRvU2VjdG9yKHNlY3RvcklkOiBudW1iZXIsIG92ZXJyaWRlVG9vbD86IFRvb2xJZCk6IGJvb2xlYW4ge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm4gZmFsc2U7XG4gICAgY29uc3QgdG9vbCA9IG92ZXJyaWRlVG9vbCA/PyB0aGlzLnNlbGVjdGVkVG9vbDtcbiAgICBpZiAodG9vbCA9PT0gJ3Jlc2VhcmNoJykge1xuICAgICAgcmV0dXJuIHRoaXMuaW52ZXN0UmVzZWFyY2goKTtcbiAgICB9XG4gICAgY29uc3Qgc2VjdG9yID0gdGhpcy5zZWN0b3JzW3NlY3RvcklkXTtcbiAgICBpZiAoIXNlY3RvcikgcmV0dXJuIGZhbHNlO1xuICAgIHRoaXMuc2VsZWN0ZWRTZWN0b3JJZCA9IHNlY3RvcklkO1xuXG4gICAgY29uc3QgY29zdCA9IFRPT0xfQ09TVFNbdG9vbF07XG4gICAgaWYgKHRoaXMucnAgPCBjb3N0KSB7XG4gICAgICB0aGlzLnNldEJhbm5lcihgSW5zdWZmaWNpZW50IGJ1ZGdldDogJHtjb3N0fSBSUCByZXF1aXJlZC5gLCAnZGFuZ2VyJywgMi4yKTtcbiAgICAgIHRoaXMuY2FsbGJhY2tzLm9uU2Z4Py4oJ3VpX2NsaWNrJywgMC4zNSk7XG4gICAgICB0aGlzLmNhbGxiYWNrcy5vbkZsb2F0VGV4dD8uKHNlY3RvcklkLCBgTkVFRCAke2Nvc3R9IFJQYCwgJyNmZGE0YWYnKTtcbiAgICAgIHRoaXMuZW1pdENoYW5nZSgpO1xuICAgICAgcmV0dXJuIGZhbHNlO1xuICAgIH1cblxuICAgIGlmICh0b29sID09PSAndmFjY2luYXRlJykge1xuICAgICAgaWYgKHNlY3Rvci5jb3ZlcmFnZSA+PSA5OSkge1xuICAgICAgICB0aGlzLnNldEJhbm5lcihgJHtzZWN0b3IubmFtZX0gaXMgYWxyZWFkeSBhdCBtYXhpbXVtIEhlcmQgU2hpZWxkIWAsICdpbmZvJywgMi4wKTtcbiAgICAgICAgdGhpcy5lbWl0Q2hhbmdlKCk7XG4gICAgICAgIHJldHVybiBmYWxzZTtcbiAgICAgIH1cbiAgICAgIGNvbnN0IHByZXZUaWVyID0gZ2V0U2hpZWxkVGllcihzZWN0b3IuY292ZXJhZ2UpO1xuICAgICAgY29uc3QgZ2FpbiA9IDEyICsgdGhpcy5yZXNlYXJjaC52YWNjaW5lRWZmaWNhY3kgKiAzO1xuICAgICAgdGhpcy5ycCAtPSBjb3N0O1xuICAgICAgc2VjdG9yLmNvdmVyYWdlID0gTWF0aC5taW4oOTksIHNlY3Rvci5jb3ZlcmFnZSArIGdhaW4pO1xuICAgICAgdGhpcy5zdGF0cy5hY3Rpb25zVGFrZW4gKz0gMTtcbiAgICAgIGNvbnN0IG5ld1RpZXIgPSBnZXRTaGllbGRUaWVyKHNlY3Rvci5jb3ZlcmFnZSk7XG4gICAgICBpZiAocHJldlRpZXIgIT09ICdiYXN0aW9uJyAmJiBuZXdUaWVyID09PSAnYmFzdGlvbicpIHtcbiAgICAgICAgc2VjdG9yLnNoaWVsZExvY2tGbGFzaCA9IDEuNDtcbiAgICAgICAgdGhpcy5jYWxsYmFja3Mub25TZng/LigndGhyZXNob2xkX2xvY2snLCAwLjg1KTtcbiAgICAgICAgdGhpcy5jYWxsYmFja3Mub25GbG9hdFRleHQ/LihzZWN0b3JJZCwgJzk1JSBIRVJEIFNISUVMRCEnLCAnIzM0ZDM5OScpO1xuICAgICAgICB0aGlzLnNldEJhbm5lcihgJHtzZWN0b3IubmFtZX0gcmVhY2hlZCA5NSUrIEhlcmQgSW1tdW5pdHkgXHUyMDE0IHRyYW5zbWlzc2lvbiBibG9ja2VkIWAsICdzdWNjZXNzJywgMy41KTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMuY2FsbGJhY2tzLm9uU2Z4Py4oJ3NoaWVsZF91cCcsIDAuNzIpO1xuICAgICAgICB0aGlzLmNhbGxiYWNrcy5vbkZsb2F0VGV4dD8uKHNlY3RvcklkLCBgKyR7Z2Fpbn0lIFZBWGAsICcjMzhiZGY4Jyk7XG4gICAgICB9XG4gICAgfSBlbHNlIGlmICh0b29sID09PSAnY2xpbmljJykge1xuICAgICAgdGhpcy5ycCAtPSBjb3N0O1xuICAgICAgY29uc3QgZHVyYXRpb24gPSAzLjUgKyB0aGlzLnJlc2VhcmNoLmNsaW5pY1NwZWVkICogMS41O1xuICAgICAgc2VjdG9yLmNsaW5pY1RpbWVyID0gTWF0aC5tYXgoc2VjdG9yLmNsaW5pY1RpbWVyLCBkdXJhdGlvbik7XG4gICAgICBpZiAoc2VjdG9yLm1lYXNsZXNMb2FkID4gMCkge1xuICAgICAgICBzZWN0b3IubWVhc2xlc0xvYWQgPSBNYXRoLm1heCgwLCBzZWN0b3IubWVhc2xlc0xvYWQgLSAxNCk7XG4gICAgICAgIGlmIChzZWN0b3IubWVhc2xlc0xvYWQgPD0gMC41KSB7XG4gICAgICAgICAgc2VjdG9yLm1lYXNsZXNMb2FkID0gMDtcbiAgICAgICAgICB0aGlzLnN0YXRzLm91dGJyZWFrc0NvbnRhaW5lZCArPSAxO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgICB0aGlzLnN0YXRzLmFjdGlvbnNUYWtlbiArPSAxO1xuICAgICAgdGhpcy5jYWxsYmFja3Mub25TZng/LignY2xpbmljX2RlcGxveScsIDAuNzgpO1xuICAgICAgdGhpcy5jYWxsYmFja3Mub25GbG9hdFRleHQ/LihzZWN0b3JJZCwgJ0NMSU5JQyBERVBMT1lFRCcsICcjMmRkNGJmJyk7XG4gICAgfSBlbHNlIGlmICh0b29sID09PSAncXVhcmFudGluZScpIHtcbiAgICAgIHRoaXMucnAgLT0gY29zdDtcbiAgICAgIHNlY3Rvci5xdWFyYW50aW5lVGltZXIgPSBNYXRoLm1heChzZWN0b3IucXVhcmFudGluZVRpbWVyLCAzLjApO1xuICAgICAgdGhpcy5zdGF0cy5hY3Rpb25zVGFrZW4gKz0gMTtcbiAgICAgIHRoaXMuY2FsbGJhY2tzLm9uU2Z4Py4oJ3F1YXJhbnRpbmUnLCAwLjc1KTtcbiAgICAgIHRoaXMuY2FsbGJhY2tzLm9uRmxvYXRUZXh0Py4oc2VjdG9ySWQsICdRVUFSQU5USU5FRCcsICcjZmI5MjNjJyk7XG4gICAgfSBlbHNlIGlmICh0b29sID09PSAnYW50aXZpcmFsJykge1xuICAgICAgdGhpcy5ycCAtPSBjb3N0O1xuICAgICAgY29uc3QgcmVzdG9yZSA9IDE2ICsgdGhpcy5yZXNlYXJjaC5tZW1vcnlSZXNpbGllbmNlICogNDtcbiAgICAgIHNlY3Rvci5zZWNvbmRhcnlSaXNrID0gTWF0aC5tYXgoNCwgc2VjdG9yLnNlY29uZGFyeVJpc2sgLSAzOCk7XG4gICAgICBpZiAoc2VjdG9yLmludGVncml0eSA+IDApIHtcbiAgICAgICAgc2VjdG9yLmludGVncml0eSA9IE1hdGgubWluKDEwMCwgc2VjdG9yLmludGVncml0eSArIHJlc3RvcmUpO1xuICAgICAgfVxuICAgICAgc2VjdG9yLmJvb3N0ZXJGbGFzaCA9IDEuMTtcbiAgICAgIHRoaXMuc3RhdHMuYWN0aW9uc1Rha2VuICs9IDE7XG4gICAgICB0aGlzLmNhbGxiYWNrcy5vblNmeD8uKCdhbnRpdmlyYWwnLCAwLjc2KTtcbiAgICAgIHRoaXMuY2FsbGJhY2tzLm9uRmxvYXRUZXh0Py4oc2VjdG9ySWQsIGArJHtyZXN0b3JlfSUgTUVNT1JZYCwgJyNjNGI1ZmQnKTtcbiAgICB9XG5cbiAgICBjb25zdCBjb3YgPSB0aGlzLmdldEF2Z0NvdmVyYWdlKCk7XG4gICAgaWYgKGNvdiA+IHRoaXMuc3RhdHMucGVha0NvdmVyYWdlKSB0aGlzLnN0YXRzLnBlYWtDb3ZlcmFnZSA9IGNvdjtcbiAgICB0aGlzLmVtaXRDaGFuZ2UoKTtcbiAgICByZXR1cm4gdHJ1ZTtcbiAgfVxuXG4gIGdldE1vbnRobHlJbmNvbWUoKTogbnVtYmVyIHtcbiAgICBsZXQgaW5jb21lID0gMTI7XG4gICAgZm9yIChjb25zdCBzIG9mIHRoaXMuc2VjdG9ycykge1xuICAgICAgaWYgKHMuaW50ZWdyaXR5ID4gMTApIHtcbiAgICAgICAgY29uc3Qgc2VjdG9yWWllbGQgPSBzLnF1YXJhbnRpbmVUaW1lciA+IDAgPyAwLjYgOiAxLjI1O1xuICAgICAgICBpbmNvbWUgKz0gc2VjdG9yWWllbGQ7XG4gICAgICB9XG4gICAgfVxuICAgIHJldHVybiBNYXRoLnJvdW5kKGluY29tZSk7XG4gIH1cblxuICBnZXRBdmdDb3ZlcmFnZSgpOiBudW1iZXIge1xuICAgIGNvbnN0IHN1bSA9IHRoaXMuc2VjdG9ycy5yZWR1Y2UoKGFjYywgcykgPT4gYWNjICsgcy5jb3ZlcmFnZSwgMCk7XG4gICAgcmV0dXJuIHN1bSAvIHRoaXMuc2VjdG9ycy5sZW5ndGg7XG4gIH1cblxuICBnZXRBdmdJbnRlZ3JpdHkoKTogbnVtYmVyIHtcbiAgICBjb25zdCBzdW0gPSB0aGlzLnNlY3RvcnMucmVkdWNlKChhY2MsIHMpID0+IGFjYyArIHMuaW50ZWdyaXR5LCAwKTtcbiAgICByZXR1cm4gc3VtIC8gdGhpcy5zZWN0b3JzLmxlbmd0aDtcbiAgfVxuXG4gIGdldEF2Z1NlY29uZGFyeVJpc2soKTogbnVtYmVyIHtcbiAgICBjb25zdCBzdW0gPSB0aGlzLnNlY3RvcnMucmVkdWNlKChhY2MsIHMpID0+IGFjYyArIHMuc2Vjb25kYXJ5UmlzaywgMCk7XG4gICAgcmV0dXJuIHN1bSAvIHRoaXMuc2VjdG9ycy5sZW5ndGg7XG4gIH1cblxuICBnZXRCYXN0aW9uQ291bnQoKTogbnVtYmVyIHtcbiAgICByZXR1cm4gdGhpcy5zZWN0b3JzLmZpbHRlcigocykgPT4gcy5jb3ZlcmFnZSA+PSA5NSkubGVuZ3RoO1xuICB9XG5cbiAgZ2V0QWN0aXZlT3V0YnJlYWtDb3VudCgpOiBudW1iZXIge1xuICAgIHJldHVybiB0aGlzLnNlY3RvcnMuZmlsdGVyKChzKSA9PiBzLm1lYXNsZXNMb2FkID4gNCkubGVuZ3RoO1xuICB9XG5cbiAgc3RlcChyZWFsRHRTZWM6IG51bWJlciwgaWdub3JlUGF1c2UgPSBmYWxzZSk6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG4gICAgaWYgKHRoaXMucGF1c2VkICYmICFpZ25vcmVQYXVzZSkgcmV0dXJuO1xuXG4gICAgY29uc3QgZHQgPSBNYXRoLm1pbihyZWFsRHRTZWMsIDAuMjUpICogdGhpcy5zcGVlZDtcbiAgICBpZiAoZHQgPD0gMCkgcmV0dXJuO1xuXG4gICAgY29uc3QgZE1vbnRocyA9IGR0IC8gTU9OVEhfRFVSQVRJT05fU0VDO1xuICAgIHRoaXMubW9udGhGbG9hdCA9IE1hdGgubWluKFRPVEFMX01PTlRIUywgdGhpcy5tb250aEZsb2F0ICsgZE1vbnRocyk7XG5cbiAgICBpZiAodGhpcy5iYW5uZXJUaW1lciA+IDApIHtcbiAgICAgIHRoaXMuYmFubmVyVGltZXIgPSBNYXRoLm1heCgwLCB0aGlzLmJhbm5lclRpbWVyIC0gcmVhbER0U2VjKTtcbiAgICAgIGlmICh0aGlzLmJhbm5lclRpbWVyID09PSAwKSB0aGlzLmJhbm5lclRleHQgPSAnJztcbiAgICB9XG4gICAgaWYgKHRoaXMuYW1uZXNpYVNmeENvb2xkb3duID4gMCkge1xuICAgICAgdGhpcy5hbW5lc2lhU2Z4Q29vbGRvd24gPSBNYXRoLm1heCgwLCB0aGlzLmFtbmVzaWFTZnhDb29sZG93biAtIHJlYWxEdFNlYyk7XG4gICAgfVxuXG4gICAgLy8gUGFzc2l2ZSBSUCBnZW5lcmF0aW9uXG4gICAgdGhpcy5ycCA9IE1hdGgubWluKE1BWF9SUCwgdGhpcy5ycCArIHRoaXMuZ2V0TW9udGhseUluY29tZSgpICogZE1vbnRocyk7XG5cbiAgICAvLyBDaGVjayBzY3JpcHRlZCBvdXRicmVhayB3YXZlc1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgT1VUQlJFQUtfV0FWRVMubGVuZ3RoOyBpKyspIHtcbiAgICAgIGNvbnN0IHdhdmUgPSBPVVRCUkVBS19XQVZFU1tpXTtcbiAgICAgIGlmICghdGhpcy50cmlnZ2VyZWRXYXZlcy5oYXMoaSkgJiYgdGhpcy5tb250aEZsb2F0ID49IHdhdmUubW9udGgpIHtcbiAgICAgICAgdGhpcy50cmlnZ2VyZWRXYXZlcy5hZGQoaSk7XG4gICAgICAgIHRoaXMuc3Bhd25XYXZlKHdhdmUuY291bnQsIHdhdmUuaW50ZW5zaXR5LCB3YXZlLmxhYmVsKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBSZXNpbGllbmNlIG11bHRpcGxpZXIgZnJvbSByZXNlYXJjaFxuICAgIGNvbnN0IGFtbmVzaWFNdWx0ID0gMSAtIHRoaXMucmVzZWFyY2gubWVtb3J5UmVzaWxpZW5jZSAqIDAuMjI7XG4gICAgY29uc3QgY2xpbmljQ2xlYXJSYXRlID0gMjQgKyB0aGlzLnJlc2VhcmNoLmNsaW5pY1NwZWVkICogMTA7XG5cbiAgICAvLyBVcGRhdGUgc2VjdG9yc1xuICAgIGZvciAoY29uc3QgcyBvZiB0aGlzLnNlY3RvcnMpIHtcbiAgICAgIGlmIChzLmFtbmVzaWFGbGFzaCA+IDApIHMuYW1uZXNpYUZsYXNoID0gTWF0aC5tYXgoMCwgcy5hbW5lc2lhRmxhc2ggLSByZWFsRHRTZWMpO1xuICAgICAgaWYgKHMuYm9vc3RlckZsYXNoID4gMCkgcy5ib29zdGVyRmxhc2ggPSBNYXRoLm1heCgwLCBzLmJvb3N0ZXJGbGFzaCAtIHJlYWxEdFNlYyk7XG4gICAgICBpZiAocy5zaGllbGRMb2NrRmxhc2ggPiAwKSBzLnNoaWVsZExvY2tGbGFzaCA9IE1hdGgubWF4KDAsIHMuc2hpZWxkTG9ja0ZsYXNoIC0gcmVhbER0U2VjKTtcblxuICAgICAgaWYgKHMuY2xpbmljVGltZXIgPiAwKSBzLmNsaW5pY1RpbWVyID0gTWF0aC5tYXgoMCwgcy5jbGluaWNUaW1lciAtIGRNb250aHMpO1xuICAgICAgaWYgKHMucXVhcmFudGluZVRpbWVyID4gMCkgcy5xdWFyYW50aW5lVGltZXIgPSBNYXRoLm1heCgwLCBzLnF1YXJhbnRpbmVUaW1lciAtIGRNb250aHMpO1xuXG4gICAgICBjb25zdCB0aWVyID0gZ2V0U2hpZWxkVGllcihzLmNvdmVyYWdlKTtcbiAgICAgIGNvbnN0IHdhc0FjdGl2ZSA9IHMubWVhc2xlc0xvYWQgPiA0O1xuXG4gICAgICBpZiAocy5tZWFzbGVzTG9hZCA+IDApIHtcbiAgICAgICAgaWYgKHRpZXIgPT09ICdiYXN0aW9uJykge1xuICAgICAgICAgIC8vIDk1JSsgSGVyZCBJbW11bml0eSByYXBpZGx5IGV4dGluZ3Vpc2hlcyByZXNpZHVhbCBtZWFzbGVzXG4gICAgICAgICAgcy5tZWFzbGVzTG9hZCA9IE1hdGgubWF4KDAsIHMubWVhc2xlc0xvYWQgLSAzOCAqIGRNb250aHMpO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIC8vIEdyb3d0aCBkZXBlbmRzIG9uIGNvdmVyYWdlICg8NzAlIGZhc3QsIDcwLTk0JSBzbG93ZXIgYnV0IHBlcnNpc3RlbnQpXG4gICAgICAgICAgY29uc3QgYmFzZUdyb3d0aCA9IHRpZXIgPT09ICd2dWxuZXJhYmxlJyA/IDE0LjUgOiA2LjI7XG4gICAgICAgICAgY29uc3QgZ3Jvd3RoID0gcy5jbGluaWNUaW1lciA+IDAgPyBiYXNlR3Jvd3RoICogMC4zNSA6IGJhc2VHcm93dGg7XG4gICAgICAgICAgY29uc3QgY2xlYXJhbmNlID0gcy5jbGluaWNUaW1lciA+IDAgPyBjbGluaWNDbGVhclJhdGUgOiAxLjQ7XG4gICAgICAgICAgcy5tZWFzbGVzTG9hZCA9IE1hdGgubWF4KDAsIE1hdGgubWluKDEwMCwgcy5tZWFzbGVzTG9hZCArIChncm93dGggLSBjbGVhcmFuY2UpICogZE1vbnRocykpO1xuICAgICAgICB9XG5cbiAgICAgICAgaWYgKHdhc0FjdGl2ZSAmJiBzLm1lYXNsZXNMb2FkIDw9IDQpIHtcbiAgICAgICAgICBzLm1lYXNsZXNMb2FkID0gMDtcbiAgICAgICAgICB0aGlzLnN0YXRzLm91dGJyZWFrc0NvbnRhaW5lZCArPSAxO1xuICAgICAgICAgIHRoaXMuY2FsbGJhY2tzLm9uRmxvYXRUZXh0Py4ocy5pZCwgJ09VVEJSRUFLIENPTlRBSU5FRCcsICcjMzRkMzk5Jyk7XG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgLy8gSW1tdW5lIEFtbmVzaWE6IGFjdGl2ZSBtZWFzbGVzIHdpcGVzIG91dCBNZW1vcnkgQi0gYW5kIFQtQ2VsbHMhXG4gICAgICBpZiAocy5tZWFzbGVzTG9hZCA+IDEyICYmIHRpZXIgIT09ICdiYXN0aW9uJyAmJiBzLmludGVncml0eSA+IDApIHtcbiAgICAgICAgY29uc3Qgc2V2ZXJpdHkgPSBzLm1lYXNsZXNMb2FkIC8gMTAwO1xuICAgICAgICBjb25zdCB0aWVyRmFjdG9yID0gdGllciA9PT0gJ3Z1bG5lcmFibGUnID8gMS4wIDogMC41MjtcbiAgICAgICAgY29uc3QgY2xpbmljRmFjdG9yID0gcy5jbGluaWNUaW1lciA+IDAgPyAwLjQ1IDogMS4wO1xuICAgICAgICBjb25zdCBsb3NzID0gMTUuNSAqIHNldmVyaXR5ICogdGllckZhY3RvciAqIGNsaW5pY0ZhY3RvciAqIGFtbmVzaWFNdWx0ICogZE1vbnRocztcbiAgICAgICAgcy5pbnRlZ3JpdHkgPSBNYXRoLm1heCgwLCBzLmludGVncml0eSAtIGxvc3MpO1xuICAgICAgICBzLnNlY29uZGFyeVJpc2sgPSBNYXRoLm1pbigxMDAsIHMuc2Vjb25kYXJ5UmlzayArIGxvc3MgKiAxLjE1KTtcblxuICAgICAgICBpZiAobG9zcyA+IDAuMDUpIHtcbiAgICAgICAgICBzLmFtbmVzaWFGbGFzaCA9IE1hdGgubWF4KHMuYW1uZXNpYUZsYXNoLCAwLjM1KTtcbiAgICAgICAgICBpZiAodGhpcy5hbW5lc2lhU2Z4Q29vbGRvd24gPD0gMCAmJiBzLm1lYXNsZXNMb2FkID4gMzUpIHtcbiAgICAgICAgICAgIHRoaXMuYW1uZXNpYVNmeENvb2xkb3duID0gMy4yO1xuICAgICAgICAgICAgdGhpcy5jYWxsYmFja3Mub25TZng/LignYW1uZXNpYV9oaXQnLCAwLjQ4KTtcbiAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgIH0gZWxzZSBpZiAocy5tZWFzbGVzTG9hZCA9PT0gMCAmJiBzLnNlY29uZGFyeVJpc2sgPiA4KSB7XG4gICAgICAgIC8vIFNsb3cgbmF0dXJhbCByZWNvdmVyeSBvZiBzZWNvbmRhcnkgcmlzayBpZiBoZWFsdGh5XG4gICAgICAgIHMuc2Vjb25kYXJ5UmlzayA9IE1hdGgubWF4KDgsIHMuc2Vjb25kYXJ5UmlzayAtIDEuMiAqIGRNb250aHMpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIE1lYXNsZXMgaW50ZXItc2VjdG9yIGNoYWluLWp1bXAgY2hlY2sgKGV2ZXJ5IH4wLjQ1IHNpbXVsYXRlZCBtb250aHMpXG4gICAgdGhpcy5qdW1wQ2hlY2tBY2N1bSArPSBkTW9udGhzO1xuICAgIGlmICh0aGlzLmp1bXBDaGVja0FjY3VtID49IDAuNDUpIHtcbiAgICAgIHRoaXMuanVtcENoZWNrQWNjdW0gLT0gMC40NTtcbiAgICAgIHRoaXMucHJvY2Vzc1RyYW5zbWlzc2lvbkp1bXBzKCk7XG4gICAgfVxuXG4gICAgLy8gU2Vjb25kYXJ5LWluZmVjdGlvbiBmbGFyZS11cHMgKGV2ZXJ5IH4xLjI1IHNpbXVsYXRlZCBtb250aHMpXG4gICAgdGhpcy5zZWNvbmRhcnlDaGVja0FjY3VtICs9IGRNb250aHM7XG4gICAgaWYgKHRoaXMuc2Vjb25kYXJ5Q2hlY2tBY2N1bSA+PSAxLjI1KSB7XG4gICAgICB0aGlzLnNlY29uZGFyeUNoZWNrQWNjdW0gLT0gMS4yNTtcbiAgICAgIHRoaXMucHJvY2Vzc1NlY29uZGFyeUluZmVjdGlvbnMoKTtcbiAgICB9XG5cbiAgICBjb25zdCBhdmdDb3YgPSB0aGlzLmdldEF2Z0NvdmVyYWdlKCk7XG4gICAgaWYgKGF2Z0NvdiA+IHRoaXMuc3RhdHMucGVha0NvdmVyYWdlKSB0aGlzLnN0YXRzLnBlYWtDb3ZlcmFnZSA9IGF2Z0NvdjtcblxuICAgIC8vIENoZWNrIFdpbiAvIExvc3MgY29uZGl0aW9uc1xuICAgIGNvbnN0IGF2Z0ludCA9IHRoaXMuZ2V0QXZnSW50ZWdyaXR5KCk7XG4gICAgY29uc3QgYWxpdmVWYXVsdHMgPSB0aGlzLnNlY3RvcnMuZmlsdGVyKChzKSA9PiBzLmludGVncml0eSA+IDApLmxlbmd0aDtcblxuICAgIGlmIChhdmdJbnQgPD0gMCB8fCBhbGl2ZVZhdWx0cyA9PT0gMCkge1xuICAgICAgdGhpcy5maW5pc2hTaW11bGF0aW9uKFxuICAgICAgICBmYWxzZSxcbiAgICAgICAgJ0FsbCBNZW1vcnkgQi0gYW5kIFQtQ2VsbCBhcmNoaXZlcyB3ZXJlIHdpcGVkIG91dCBieSB1bmNoZWNrZWQgSW1tdW5lIEFtbmVzaWEuJ1xuICAgICAgKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBpZiAodGhpcy5tb250aEZsb2F0ID49IFRPVEFMX01PTlRIUykge1xuICAgICAgaWYgKGF2Z0ludCA+PSBXSU5fSU5URUdSSVRZX1RIUkVTSE9MRCkge1xuICAgICAgICB0aGlzLmZpbmlzaFNpbXVsYXRpb24oXG4gICAgICAgICAgdHJ1ZSxcbiAgICAgICAgICBgWW91IHByb3RlY3RlZCAke01hdGgucm91bmQoYXZnSW50KX0lIG9mIGNvbW11bml0eSBpbW11bmUgbWVtb3J5IGFjcm9zcyAyNCBtb250aHMgYnkgcmVpbmZvcmNpbmcgOTUlIEhlcmQtSW1tdW5pdHkgc2hpZWxkcy5gXG4gICAgICAgICk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLmZpbmlzaFNpbXVsYXRpb24oXG4gICAgICAgICAgZmFsc2UsXG4gICAgICAgICAgYEF0IE1vbnRoIDI0LCBJbW11bmUgTWVtb3J5IEludGVncml0eSBmZWxsIHRvICR7TWF0aC5yb3VuZChhdmdJbnQpfSUgKGJlbG93IHRoZSA1MCUgcHJlc2VydmF0aW9uIHRocmVzaG9sZCksIGxlYXZpbmcgdGhlIGNvbW11bml0eSBleHBvc2VkIHRvIHBhc3QgZGlzZWFzZXMuYFxuICAgICAgICApO1xuICAgICAgfVxuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIHRoaXMuZW1pdENoYW5nZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBzcGF3bldhdmUoY291bnQ6IG51bWJlciwgaW50ZW5zaXR5OiBudW1iZXIsIGxhYmVsOiBzdHJpbmcpOiB2b2lkIHtcbiAgICAvLyBQcmVmZXIgdnVsbmVyYWJsZSAoPDcwJSkgdGhlbiBwYXJ0aWFsICg3MC05NCUpIHNlY3RvcnM7IDk1JSsgc2VjdG9ycyByZXNpc3Qgd2F2ZSBzcGFya3MhXG4gICAgY29uc3QgY2FuZGlkYXRlcyA9IHRoaXMuc2VjdG9yc1xuICAgICAgLmZpbHRlcigocykgPT4gcy5jb3ZlcmFnZSA8IDk1ICYmIHMubWVhc2xlc0xvYWQgPCAyNSlcbiAgICAgIC5zb3J0KChhLCBiKSA9PiBhLmNvdmVyYWdlIC0gYi5jb3ZlcmFnZSk7XG5cbiAgICBpZiAoY2FuZGlkYXRlcy5sZW5ndGggPT09IDApIHtcbiAgICAgIHRoaXMuc2V0QmFubmVyKCdBbGwgc2VjdG9ycyBhdCA5NSUrIEhlcmQgSW1tdW5pdHkgXHUyMDE0IE1lYXNsZXMgd2F2ZSBjb21wbGV0ZWx5IGJsb2NrZWQhJywgJ3N1Y2Nlc3MnLCA0LjApO1xuICAgICAgdGhpcy5jYWxsYmFja3Mub25TZng/LigndGhyZXNob2xkX2xvY2snLCAwLjgpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGNvbnN0IHBpY2tlZCA9IGNhbmRpZGF0ZXMuc2xpY2UoMCwgTWF0aC5taW4oY291bnQsIGNhbmRpZGF0ZXMubGVuZ3RoKSk7XG4gICAgZm9yIChjb25zdCB0YXJnZXQgb2YgcGlja2VkKSB7XG4gICAgICB0YXJnZXQubWVhc2xlc0xvYWQgPSBNYXRoLm1pbigxMDAsIE1hdGgubWF4KHRhcmdldC5tZWFzbGVzTG9hZCwgaW50ZW5zaXR5KSk7XG4gICAgICB0YXJnZXQuYW1uZXNpYUZsYXNoID0gMC44O1xuICAgICAgdGhpcy5jYWxsYmFja3Mub25GbG9hdFRleHQ/Lih0YXJnZXQuaWQsICdNRUFTTEVTIE9VVEJSRUFLIScsICcjZmI3MTg1Jyk7XG4gICAgfVxuICAgIHRoaXMuc2V0QmFubmVyKGxhYmVsLCAnZGFuZ2VyJywgNS4wKTtcbiAgICB0aGlzLmNhbGxiYWNrcy5vblNmeD8uKCdvdXRicmVha19hbGVydCcsIDAuNzgpO1xuICB9XG5cbiAgcHJpdmF0ZSBwcm9jZXNzVHJhbnNtaXNzaW9uSnVtcHMoKTogdm9pZCB7XG4gICAgZm9yIChjb25zdCBzcmMgb2YgdGhpcy5zZWN0b3JzKSB7XG4gICAgICBpZiAoc3JjLm1lYXNsZXNMb2FkIDwgMjQgfHwgc3JjLnF1YXJhbnRpbmVUaW1lciA+IDApIGNvbnRpbnVlO1xuICAgICAgY29uc3QgbmVpZ2hib3JzID0gZ2V0TmVpZ2hib3JzKHNyYy5pZCk7XG4gICAgICBmb3IgKGNvbnN0IG5JZCBvZiBuZWlnaGJvcnMpIHtcbiAgICAgICAgY29uc3QgZHN0ID0gdGhpcy5zZWN0b3JzW25JZF07XG4gICAgICAgIGlmIChkc3QucXVhcmFudGluZVRpbWVyID4gMCB8fCBkc3QubWVhc2xlc0xvYWQgPj0gMjApIGNvbnRpbnVlO1xuXG4gICAgICAgIGNvbnN0IGRzdFRpZXIgPSBnZXRTaGllbGRUaWVyKGRzdC5jb3ZlcmFnZSk7XG4gICAgICAgIGlmIChkc3RUaWVyID09PSAnYmFzdGlvbicpIHtcbiAgICAgICAgICAvLyA5NSUrIEhlcmQgSW1tdW5pdHkgYmxvY2tzIHRyYW5zbWlzc2lvbiFcbiAgICAgICAgICBpZiAodGhpcy5ybmcoKSA8IDAuMjgpIHtcbiAgICAgICAgICAgIHRoaXMuY2FsbGJhY2tzLm9uSnVtcEFyYz8uKHNyYy5pZCwgZHN0LmlkLCB0cnVlKTtcbiAgICAgICAgICB9XG4gICAgICAgICAgY29udGludWU7XG4gICAgICAgIH1cblxuICAgICAgICAvLyBBZGphY2VudCA5NSUrIGJhc3Rpb24gbmVpZ2hib3JzIHByb3ZpZGUgYSArMTUlIHByb3RlY3RpdmUgYnVmZmVyIGVhY2hcbiAgICAgICAgY29uc3QgYmFzdGlvbkJ1ZmZlciA9IGdldE5laWdoYm9ycyhkc3QuaWQpLmZpbHRlcihcbiAgICAgICAgICAoaWQpID0+IHRoaXMuc2VjdG9yc1tpZF0uY292ZXJhZ2UgPj0gOTVcbiAgICAgICAgKS5sZW5ndGggKiAwLjE1O1xuXG4gICAgICAgIC8vIENsZWFyIGNvbnRyYXN0OiA8NzAlIGp1bXBzIGFnZ3Jlc3NpdmVseSAofjAuNDIpLCA3MC05NCUgc3RpbGwgY2hhaW4tanVtcHMgKH4wLjIwKVxuICAgICAgICBsZXQganVtcFByb2IgPSBkc3RUaWVyID09PSAndnVsbmVyYWJsZScgPyAwLjQyIDogMC4yMjtcbiAgICAgICAganVtcFByb2IgKj0gc3JjLm1lYXNsZXNMb2FkIC8gNjU7XG4gICAgICAgIGlmIChzcmMuY2xpbmljVGltZXIgPiAwKSBqdW1wUHJvYiAqPSAwLjQ1O1xuICAgICAgICBqdW1wUHJvYiA9IE1hdGgubWF4KDAuMDQsIGp1bXBQcm9iICogTWF0aC5tYXgoMC40LCAxIC0gYmFzdGlvbkJ1ZmZlcikpO1xuXG4gICAgICAgIGlmICh0aGlzLnJuZygpIDwganVtcFByb2IpIHtcbiAgICAgICAgICBkc3QubWVhc2xlc0xvYWQgPSBNYXRoLm1heChkc3QubWVhc2xlc0xvYWQsIDI0KTtcbiAgICAgICAgICB0aGlzLmNhbGxiYWNrcy5vbkp1bXBBcmM/LihzcmMuaWQsIGRzdC5pZCwgZmFsc2UpO1xuICAgICAgICAgIHRoaXMuY2FsbGJhY2tzLm9uRmxvYXRUZXh0Py4oZHN0LmlkLCAnQ0hBSU4gSlVNUCEnLCAnI2ZiNzE4NScpO1xuICAgICAgICAgIHRoaXMuY2FsbGJhY2tzLm9uU2Z4Py4oJ291dGJyZWFrX2FsZXJ0JywgMC41NSk7XG4gICAgICAgICAgaWYgKGRzdFRpZXIgPT09ICdwYXJ0aWFsJykge1xuICAgICAgICAgICAgdGhpcy5zZXRCYW5uZXIoXG4gICAgICAgICAgICAgIGBNZWFzbGVzIGp1bXBlZCBpbnRvICR7ZHN0Lm5hbWV9ICgke01hdGgucm91bmQoZHN0LmNvdmVyYWdlKX0lKSBcdTIwMTQgNzBcdTIwMTM5NCUgcGFydGlhbCBjb3ZlcmFnZSBjYW5ub3Qgc3RvcCB0cmFuc21pc3Npb24hYCxcbiAgICAgICAgICAgICAgJ2RhbmdlcicsXG4gICAgICAgICAgICAgIDQuMlxuICAgICAgICAgICAgKTtcbiAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHByb2Nlc3NTZWNvbmRhcnlJbmZlY3Rpb25zKCk6IHZvaWQge1xuICAgIGZvciAoY29uc3QgcyBvZiB0aGlzLnNlY3RvcnMpIHtcbiAgICAgIGlmIChzLnNlY29uZGFyeVJpc2sgPj0gNDAgJiYgcy5pbnRlZ3JpdHkgPiAwKSB7XG4gICAgICAgIGNvbnN0IGZsYXJlQ2hhbmNlID0gKHMuc2Vjb25kYXJ5UmlzayAtIDMwKSAvIDEwMDtcbiAgICAgICAgaWYgKHRoaXMucm5nKCkgPCBmbGFyZUNoYW5jZSkge1xuICAgICAgICAgIGNvbnN0IGhpdCA9IE1hdGgucm91bmQoNSArIChzLnNlY29uZGFyeVJpc2sgLSAzNSkgKiAwLjEpO1xuICAgICAgICAgIHMuaW50ZWdyaXR5ID0gTWF0aC5tYXgoMCwgcy5pbnRlZ3JpdHkgLSBoaXQpO1xuICAgICAgICAgIHRoaXMucnAgPSBNYXRoLm1heCgwLCB0aGlzLnJwIC0gNCk7XG4gICAgICAgICAgdGhpcy5zdGF0cy5zZWNvbmRhcnlTdXJnZXMgKz0gMTtcbiAgICAgICAgICBzLmFtbmVzaWFGbGFzaCA9IDAuNztcbiAgICAgICAgICB0aGlzLmNhbGxiYWNrcy5vbkZsb2F0VGV4dD8uKHMuaWQsIGAyTkQgSU5GRUNUSU9OIC0ke2hpdH0lYCwgJyNmNDNmNWUnKTtcbiAgICAgICAgICB0aGlzLnNldEJhbm5lcihcbiAgICAgICAgICAgIGBTZWNvbmRhcnkgSW5mZWN0aW9uIGhpdCAke3MubmFtZX0gZHVlIHRvIEltbXVuZSBBbW5lc2lhISBEZXBsb3kgQW50aXZpcmFsIEJvb3N0ZXJzLmAsXG4gICAgICAgICAgICAnZGFuZ2VyJyxcbiAgICAgICAgICAgIDMuOFxuICAgICAgICAgICk7XG4gICAgICAgICAgdGhpcy5jYWxsYmFja3Mub25TZng/LignYW1uZXNpYV9oaXQnLCAwLjY1KTtcbiAgICAgICAgICBicmVhazsgLy8gYXQgbW9zdCBvbmUgZmxhcmUgcGVyIHRpY2sgdG8gYXZvaWQgYXVkaW8gc3BhbVxuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBmaW5pc2hTaW11bGF0aW9uKHZpY3Rvcnk6IGJvb2xlYW4sIHJlYXNvbjogc3RyaW5nKTogdm9pZCB7XG4gICAgdGhpcy5zY3JlZW4gPSAnZ2FtZW92ZXInO1xuICAgIHRoaXMuc3RhdHMudmljdG9yeSA9IHZpY3Rvcnk7XG4gICAgdGhpcy5zdGF0cy5lbmRSZWFzb24gPSByZWFzb247XG4gICAgdGhpcy5jYWxsYmFja3Mub25TZng/Lih2aWN0b3J5ID8gJ3ZpY3RvcnknIDogJ2NvbGxhcHNlJywgMC44NSk7XG4gICAgdGhpcy5lbWl0Q2hhbmdlKCk7XG4gIH1cblxuICBzZXRCYW5uZXIodGV4dDogc3RyaW5nLCBraW5kOiAnaW5mbycgfCAnZGFuZ2VyJyB8ICdzdWNjZXNzJywgZHVyYXRpb25TZWM6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMuYmFubmVyVGV4dCA9IHRleHQ7XG4gICAgdGhpcy5iYW5uZXJLaW5kID0ga2luZDtcbiAgICB0aGlzLmJhbm5lclRpbWVyID0gZHVyYXRpb25TZWM7XG4gIH1cblxuICBnZXRTbmFwc2hvdCgpOiBHYW1lU25hcHNob3Qge1xuICAgIGNvbnN0IG5leHRSZXMgPSB0aGlzLmdldE5leHRSZXNlYXJjaFN0ZXAoKTtcbiAgICByZXR1cm4ge1xuICAgICAgc2NyZWVuOiB0aGlzLnNjcmVlbixcbiAgICAgIG1vbnRoRmxvYXQ6IHRoaXMubW9udGhGbG9hdCxcbiAgICAgIG1vbnRoRGlzcGxheTogTWF0aC5taW4oVE9UQUxfTU9OVEhTLCBNYXRoLmZsb29yKHRoaXMubW9udGhGbG9hdCkgKyAxKSxcbiAgICAgIHRvdGFsTW9udGhzOiBUT1RBTF9NT05USFMsXG4gICAgICBwYXVzZWQ6IHRoaXMucGF1c2VkLFxuICAgICAgc3BlZWQ6IHRoaXMuc3BlZWQsXG4gICAgICBycDogTWF0aC5mbG9vcih0aGlzLnJwKSxcbiAgICAgIG1vbnRobHlJbmNvbWU6IHRoaXMuZ2V0TW9udGhseUluY29tZSgpLFxuICAgICAgYXZnQ292ZXJhZ2U6IE1hdGgucm91bmQodGhpcy5nZXRBdmdDb3ZlcmFnZSgpKSxcbiAgICAgIGF2Z0ludGVncml0eTogTWF0aC5yb3VuZCh0aGlzLmdldEF2Z0ludGVncml0eSgpKSxcbiAgICAgIGF2Z1NlY29uZGFyeVJpc2s6IE1hdGgucm91bmQodGhpcy5nZXRBdmdTZWNvbmRhcnlSaXNrKCkpLFxuICAgICAgYmFzdGlvbkNvdW50OiB0aGlzLmdldEJhc3Rpb25Db3VudCgpLFxuICAgICAgYWN0aXZlT3V0YnJlYWtzOiB0aGlzLmdldEFjdGl2ZU91dGJyZWFrQ291bnQoKSxcbiAgICAgIHNlbGVjdGVkVG9vbDogdGhpcy5zZWxlY3RlZFRvb2wsXG4gICAgICBzZWxlY3RlZFNlY3RvcklkOiB0aGlzLnNlbGVjdGVkU2VjdG9ySWQsXG4gICAgICByZXNlYXJjaDogeyAuLi50aGlzLnJlc2VhcmNoIH0sXG4gICAgICBuZXh0UmVzZWFyY2hDb3N0OiBuZXh0UmVzID8gbmV4dFJlcy5jb3N0IDogMCxcbiAgICAgIG5leHRSZXNlYXJjaExhYmVsOiBuZXh0UmVzID8gbmV4dFJlcy5sYWJlbCA6ICdNQVhFRCcsXG4gICAgICBzZWN0b3JzOiB0aGlzLnNlY3RvcnMubWFwKChzKSA9PiAoeyAuLi5zIH0pKSxcbiAgICAgIHN0YXRzOiB7IC4uLnRoaXMuc3RhdHMgfSxcbiAgICAgIGJhbm5lclRleHQ6IHRoaXMuYmFubmVyVGV4dCxcbiAgICAgIGJhbm5lcktpbmQ6IHRoaXMuYmFubmVyS2luZCxcbiAgICAgIGJhbm5lclRpbWVyOiB0aGlzLmJhbm5lclRpbWVyLFxuICAgIH07XG4gIH1cblxuICBwcml2YXRlIGVtaXRDaGFuZ2UoKTogdm9pZCB7XG4gICAgdGhpcy5jYWxsYmFja3Mub25TdGF0ZUNoYW5nZT8uKHRoaXMuZ2V0U25hcHNob3QoKSk7XG4gIH1cbn1cbiIsICJpbXBvcnQgeyBUT09MX0NPU1RTLCBnZXRTaGllbGRUaWVyIH0gZnJvbSAnLi9jb25maWcnO1xuaW1wb3J0IHsgQmFzdGlvbkF1ZGlvIH0gZnJvbSAnLi9hdWRpbyc7XG5pbXBvcnQgeyBCYXN0aW9uU2ltdWxhdGlvbiB9IGZyb20gJy4vc2ltdWxhdGlvbic7XG5pbXBvcnQgeyBHYW1lU25hcHNob3QsIFRvb2xJZCB9IGZyb20gJy4vdHlwZXMnO1xuXG5leHBvcnQgY2xhc3MgQmFzdGlvblVJIHtcbiAgcHJpdmF0ZSBzaW06IEJhc3Rpb25TaW11bGF0aW9uO1xuICBwcml2YXRlIGF1ZGlvOiBCYXN0aW9uQXVkaW87XG5cbiAgcHJpdmF0ZSB0b3BIdWQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndG9wLWh1ZCcpITtcbiAgcHJpdmF0ZSBib3R0b21IdWQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYm90dG9tLWh1ZCcpITtcbiAgcHJpdmF0ZSB0aXRsZU1vZGFsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RpdGxlLW1vZGFsJykhO1xuICBwcml2YXRlIHN1bW1hcnlNb2RhbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdW1tYXJ5LW1vZGFsJykhO1xuICBwcml2YXRlIGFsZXJ0QmFubmVyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2FsZXJ0LWJhbm5lcicpITtcblxuICBwcml2YXRlIGh1ZE1vbnRoID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1tb250aCcpITtcbiAgcHJpdmF0ZSBodWRUaW1lbGluZUZpbGwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXRpbWVsaW5lLWZpbGwnKSE7XG4gIHByaXZhdGUgaHVkUnAgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXJwJykhO1xuICBwcml2YXRlIGh1ZEluY29tZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtaW5jb21lJykhO1xuICBwcml2YXRlIGh1ZENvdmVyYWdlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1jb3ZlcmFnZScpITtcbiAgcHJpdmF0ZSBodWRCYXN0aW9ucyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtYmFzdGlvbnMnKSE7XG4gIHByaXZhdGUgaHVkSW50ZWdyaXR5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1pbnRlZ3JpdHknKSE7XG4gIHByaXZhdGUgaHVkUmlzayA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtcmlzaycpITtcbiAgcHJpdmF0ZSBodWRBY3RpdmVPdXRicmVha3MgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWFjdGl2ZS1vdXRicmVha3MnKSE7XG5cbiAgcHJpdmF0ZSBidG5QYXVzZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tcGF1c2UnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5TcGVlZCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tc3BlZWQnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5NdXRlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1tdXRlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuU3RhcnQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXN0YXJ0JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuUmVzdGFydCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tcmVzdGFydCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIHByaXZhdGUgY29zdFJlc2VhcmNoID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2Nvc3QtcmVzZWFyY2gnKSE7XG4gIHByaXZhdGUgZGVzY1Jlc2VhcmNoID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2Rlc2MtcmVzZWFyY2gnKSE7XG4gIHByaXZhdGUgZGVzY1ZhY2NpbmF0ZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdkZXNjLXZhY2NpbmF0ZScpITtcblxuICBwcml2YXRlIGluc3BOYW1lID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2luc3AtbmFtZScpITtcbiAgcHJpdmF0ZSBpbnNwVGllciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdpbnNwLXRpZXInKSE7XG4gIHByaXZhdGUgaW5zcENvdiA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdpbnNwLWNvdicpITtcbiAgcHJpdmF0ZSBpbnNwTWVtID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2luc3AtbWVtJykhO1xuICBwcml2YXRlIGluc3BSc2sgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaW5zcC1yc2snKSE7XG5cbiAgcHJpdmF0ZSBzdW1tYXJ5RXllYnJvdyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdW1tYXJ5LWV5ZWJyb3cnKSE7XG4gIHByaXZhdGUgc3VtbWFyeVRpdGxlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N1bW1hcnktdGl0bGUnKSE7XG4gIHByaXZhdGUgc3VtbWFyeUNvcHkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3VtbWFyeS1jb3B5JykhO1xuICBwcml2YXRlIHN0YXRNZW1vcnkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3RhdC1tZW1vcnknKSE7XG4gIHByaXZhdGUgc3RhdFBlYWtDb3YgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3RhdC1wZWFrLWNvdicpITtcbiAgcHJpdmF0ZSBzdGF0Q29udGFpbmVkID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N0YXQtY29udGFpbmVkJykhO1xuICBwcml2YXRlIHN0YXRCYXN0aW9ucyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdGF0LWJhc3Rpb25zJykhO1xuXG4gIHByaXZhdGUgdG9vbEJ1dHRvbnM6IEhUTUxCdXR0b25FbGVtZW50W10gPSBbXTtcblxuICBjb25zdHJ1Y3RvcihzaW06IEJhc3Rpb25TaW11bGF0aW9uLCBhdWRpbzogQmFzdGlvbkF1ZGlvKSB7XG4gICAgdGhpcy5zaW0gPSBzaW07XG4gICAgdGhpcy5hdWRpbyA9IGF1ZGlvO1xuXG4gICAgLy8gRGV2aWNlLWF3YXJlIGNvbnRyb2wgaGludFxuICAgIGNvbnN0IGlzQ29hcnNlID0gd2luZG93Lm1hdGNoTWVkaWE/LignKHBvaW50ZXI6IGNvYXJzZSknKS5tYXRjaGVzO1xuICAgIGNvbnN0IGhpbnQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY29udHJvbHMtaGludCcpO1xuICAgIGlmIChoaW50ICYmIGlzQ29hcnNlKSB7XG4gICAgICBoaW50LnRleHRDb250ZW50ID0gJ1RhcCBhbiBhY3Rpb24gdG9vbCBiZWxvdywgdGhlbiB0YXAgYW55IHNlY3RvciB0byBkZXBsb3knO1xuICAgIH1cblxuICAgIHRoaXMudG9vbEJ1dHRvbnMgPSBBcnJheS5mcm9tKGRvY3VtZW50LnF1ZXJ5U2VsZWN0b3JBbGw8SFRNTEJ1dHRvbkVsZW1lbnQ+KCcudG9vbC1idG4nKSk7XG4gICAgZm9yIChjb25zdCBidG4gb2YgdGhpcy50b29sQnV0dG9ucykge1xuICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICAgIGNvbnN0IHRvb2wgPSBidG4uZGF0YXNldC50b29sIGFzIFRvb2xJZDtcbiAgICAgICAgdGhpcy5zaW0uc2VsZWN0VG9vbCh0b29sKTtcbiAgICAgIH0pO1xuICAgIH1cblxuICAgIHRoaXMuYnRuU3RhcnQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXkoJ3NoaWVsZF91cCcsIDAuNyk7XG4gICAgICB0aGlzLnNpbS5zdGFydCgpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5SZXN0YXJ0LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgdGhpcy5hdWRpby5wbGF5KCdzaGllbGRfdXAnLCAwLjcpO1xuICAgICAgdGhpcy5zaW0ucmVzZXQoJ3BsYXlpbmcnKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuUGF1c2UuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICB0aGlzLnNpbS50b2dnbGVQYXVzZSgpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5TcGVlZC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIHRoaXMuc2ltLnRvZ2dsZVNwZWVkKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0bk11dGUuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICB0aGlzLmF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgICAgIHRoaXMuc3luY011dGVMYWJlbCgpO1xuICAgIH0pO1xuXG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCAoZXYpID0+IHtcbiAgICAgIGlmIChldi5jb2RlID09PSAnS2V5TScpIHtcbiAgICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgICB0aGlzLmF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgICAgICAgdGhpcy5zeW5jTXV0ZUxhYmVsKCk7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICB0aGlzLnN5bmNNdXRlTGFiZWwoKTtcbiAgfVxuXG4gIHByaXZhdGUgc3luY011dGVMYWJlbCgpOiB2b2lkIHtcbiAgICBjb25zdCBtdXRlZCA9IHRoaXMuYXVkaW8uaXNNdXRlZCgpO1xuICAgIHRoaXMuYnRuTXV0ZS50ZXh0Q29udGVudCA9IG11dGVkID8gJ01VVEVEJyA6ICdTRlggT04nO1xuICAgIHRoaXMuYnRuTXV0ZS5jbGFzc0xpc3QudG9nZ2xlKCdhY3RpdmUnLCAhbXV0ZWQpO1xuICB9XG5cbiAgcmVuZGVyKHNuYXA6IEdhbWVTbmFwc2hvdCk6IHZvaWQge1xuICAgIGNvbnN0IHBsYXlpbmcgPSBzbmFwLnNjcmVlbiA9PT0gJ3BsYXlpbmcnO1xuICAgIGNvbnN0IGlzVGl0bGUgPSBzbmFwLnNjcmVlbiA9PT0gJ3RpdGxlJztcbiAgICBjb25zdCBpc092ZXIgPSBzbmFwLnNjcmVlbiA9PT0gJ2dhbWVvdmVyJztcblxuICAgIHRoaXMudG9wSHVkLmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsICFwbGF5aW5nKTtcbiAgICB0aGlzLmJvdHRvbUh1ZC5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCAhcGxheWluZyk7XG4gICAgdGhpcy50aXRsZU1vZGFsLmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsICFpc1RpdGxlKTtcbiAgICB0aGlzLnN1bW1hcnlNb2RhbC5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCAhaXNPdmVyKTtcblxuICAgIC8vIFRvcCBIVUQgdmFsdWVzXG4gICAgY29uc3QgbVN0ciA9IFN0cmluZyhzbmFwLm1vbnRoRGlzcGxheSkucGFkU3RhcnQoMiwgJzAnKTtcbiAgICB0aGlzLmh1ZE1vbnRoLnRleHRDb250ZW50ID0gYE0ke21TdHJ9IC8gJHtzbmFwLnRvdGFsTW9udGhzfWA7XG4gICAgdGhpcy5odWRUaW1lbGluZUZpbGwuc3R5bGUud2lkdGggPSBgJHtNYXRoLm1pbigxMDAsIChzbmFwLm1vbnRoRmxvYXQgLyBzbmFwLnRvdGFsTW9udGhzKSAqIDEwMCl9JWA7XG5cbiAgICB0aGlzLmh1ZFJwLnRleHRDb250ZW50ID0gYCR7c25hcC5ycH0gUlBgO1xuICAgIHRoaXMuaHVkSW5jb21lLnRleHRDb250ZW50ID0gYCske3NuYXAubW9udGhseUluY29tZX0vbW9gO1xuXG4gICAgdGhpcy5odWRDb3ZlcmFnZS50ZXh0Q29udGVudCA9IGAke3NuYXAuYXZnQ292ZXJhZ2V9JWA7XG4gICAgdGhpcy5odWRDb3ZlcmFnZS5zdHlsZS5jb2xvciA9XG4gICAgICBzbmFwLmF2Z0NvdmVyYWdlID49IDk1ID8gJyMzNGQzOTknIDogc25hcC5hdmdDb3ZlcmFnZSA+PSA3MCA/ICcjZmRlMDQ3JyA6ICcjZmI3MTg1JztcbiAgICB0aGlzLmh1ZEJhc3Rpb25zLnRleHRDb250ZW50ID0gYCR7c25hcC5iYXN0aW9uQ291bnR9LzEyIGF0IDk1JStgO1xuXG4gICAgdGhpcy5odWRJbnRlZ3JpdHkudGV4dENvbnRlbnQgPSBgJHtzbmFwLmF2Z0ludGVncml0eX0lYDtcbiAgICB0aGlzLmh1ZEludGVncml0eS5zdHlsZS5jb2xvciA9XG4gICAgICBzbmFwLmF2Z0ludGVncml0eSA+PSA3MCA/ICcjMzRkMzk5JyA6IHNuYXAuYXZnSW50ZWdyaXR5ID49IDUwID8gJyNmZGUwNDcnIDogJyNmYjcxODUnO1xuXG4gICAgdGhpcy5odWRSaXNrLnRleHRDb250ZW50ID0gYCR7c25hcC5hdmdTZWNvbmRhcnlSaXNrfSVgO1xuICAgIHRoaXMuaHVkUmlzay5zdHlsZS5jb2xvciA9XG4gICAgICBzbmFwLmF2Z1NlY29uZGFyeVJpc2sgPj0gNDAgPyAnI2ZiNzE4NScgOiBzbmFwLmF2Z1NlY29uZGFyeVJpc2sgPj0gMjIgPyAnI2ZkZTA0NycgOiAnIzM4YmRmOCc7XG4gICAgdGhpcy5odWRBY3RpdmVPdXRicmVha3MudGV4dENvbnRlbnQgPVxuICAgICAgc25hcC5hY3RpdmVPdXRicmVha3MgPT09IDEgPyAnMSBhY3RpdmUnIDogYCR7c25hcC5hY3RpdmVPdXRicmVha3N9IGFjdGl2ZWA7XG5cbiAgICAvLyBDb250cm9scyBzdGF0ZVxuICAgIHRoaXMuYnRuUGF1c2UudGV4dENvbnRlbnQgPSBzbmFwLnBhdXNlZCA/ICdQTEFZJyA6ICdQQVVTRSc7XG4gICAgdGhpcy5idG5QYXVzZS5jbGFzc0xpc3QudG9nZ2xlKCdhY3RpdmUnLCBzbmFwLnBhdXNlZCk7XG4gICAgdGhpcy5idG5TcGVlZC50ZXh0Q29udGVudCA9IGAke3NuYXAuc3BlZWR9eGA7XG4gICAgdGhpcy5idG5TcGVlZC5jbGFzc0xpc3QudG9nZ2xlKCdhY3RpdmUnLCBzbmFwLnNwZWVkID09PSAyKTtcblxuICAgIC8vIEJhbm5lclxuICAgIGlmIChwbGF5aW5nICYmIHNuYXAuYmFubmVyVGV4dCkge1xuICAgICAgdGhpcy5hbGVydEJhbm5lci50ZXh0Q29udGVudCA9IHNuYXAuYmFubmVyVGV4dDtcbiAgICAgIHRoaXMuYWxlcnRCYW5uZXIuY2xhc3NOYW1lID0gYHZpc2libGUgJHtzbmFwLmJhbm5lcktpbmQgPT09ICdpbmZvJyA/ICcnIDogc25hcC5iYW5uZXJLaW5kfWA7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuYWxlcnRCYW5uZXIuY2xhc3NOYW1lID0gJyc7XG4gICAgfVxuXG4gICAgLy8gVG9vbCBwYWxldHRlIHN0YXRlc1xuICAgIGNvbnN0IHZheEdhaW4gPSAxMiArIHNuYXAucmVzZWFyY2gudmFjY2luZUVmZmljYWN5ICogMztcbiAgICB0aGlzLmRlc2NWYWNjaW5hdGUudGV4dENvbnRlbnQgPSBgKyR7dmF4R2Fpbn0lIHRvd2FyZCA5NSVgO1xuXG4gICAgaWYgKHNuYXAubmV4dFJlc2VhcmNoQ29zdCA+IDApIHtcbiAgICAgIHRoaXMuY29zdFJlc2VhcmNoLnRleHRDb250ZW50ID0gYCR7c25hcC5uZXh0UmVzZWFyY2hDb3N0fSBSUGA7XG4gICAgICB0aGlzLmRlc2NSZXNlYXJjaC50ZXh0Q29udGVudCA9IGBMJHtzbmFwLnJlc2VhcmNoLnRvdGFsTGV2ZWx9IFx1MDBCNyAke3NuYXAubmV4dFJlc2VhcmNoTGFiZWx9YDtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5jb3N0UmVzZWFyY2gudGV4dENvbnRlbnQgPSAnTUFYJztcbiAgICAgIHRoaXMuZGVzY1Jlc2VhcmNoLnRleHRDb250ZW50ID0gJ0FsbCA2IHVwZ3JhZGVzIGFjdGl2ZSc7XG4gICAgfVxuXG4gICAgZm9yIChjb25zdCBidG4gb2YgdGhpcy50b29sQnV0dG9ucykge1xuICAgICAgY29uc3QgdG9vbCA9IGJ0bi5kYXRhc2V0LnRvb2wgYXMgVG9vbElkO1xuICAgICAgYnRuLmNsYXNzTGlzdC50b2dnbGUoJ3NlbGVjdGVkJywgdG9vbCA9PT0gc25hcC5zZWxlY3RlZFRvb2wgJiYgdG9vbCAhPT0gJ3Jlc2VhcmNoJyk7XG4gICAgICBjb25zdCBjb3N0ID0gdG9vbCA9PT0gJ3Jlc2VhcmNoJyA/IHNuYXAubmV4dFJlc2VhcmNoQ29zdCA6IFRPT0xfQ09TVFNbdG9vbF07XG4gICAgICBjb25zdCB1bmF2YWlsYWJsZSA9ICh0b29sID09PSAncmVzZWFyY2gnICYmIGNvc3QgPT09IDApIHx8IHNuYXAucnAgPCBjb3N0O1xuICAgICAgYnRuLmNsYXNzTGlzdC50b2dnbGUoJ2Rpc2FibGVkJywgdW5hdmFpbGFibGUpO1xuICAgIH1cblxuICAgIC8vIFNlbGVjdGVkIHNlY3RvciBpbnNwZWN0b3JcbiAgICBjb25zdCBzZWMgPSBzbmFwLnNlY3RvcnNbc25hcC5zZWxlY3RlZFNlY3RvcklkXTtcbiAgICBpZiAoc2VjKSB7XG4gICAgICBjb25zdCB0aWVyID0gZ2V0U2hpZWxkVGllcihzZWMuY292ZXJhZ2UpO1xuICAgICAgdGhpcy5pbnNwTmFtZS50ZXh0Q29udGVudCA9IHNlYy5uYW1lO1xuICAgICAgdGhpcy5pbnNwQ292LnRleHRDb250ZW50ID0gYCR7TWF0aC5yb3VuZChzZWMuY292ZXJhZ2UpfSVgO1xuICAgICAgdGhpcy5pbnNwTWVtLnRleHRDb250ZW50ID0gYCR7TWF0aC5yb3VuZChzZWMuaW50ZWdyaXR5KX0lYDtcbiAgICAgIHRoaXMuaW5zcFJzay50ZXh0Q29udGVudCA9IGAke01hdGgucm91bmQoc2VjLnNlY29uZGFyeVJpc2spfSVgO1xuXG4gICAgICBpZiAodGllciA9PT0gJ2Jhc3Rpb24nKSB7XG4gICAgICAgIHRoaXMuaW5zcFRpZXIudGV4dENvbnRlbnQgPSAnOTUlKyBIRVJEIFNISUVMRCc7XG4gICAgICAgIHRoaXMuaW5zcFRpZXIuY2xhc3NOYW1lID0gJ2luc3AtYmFkZ2UgYmFkZ2UtaGVyZCc7XG4gICAgICB9IGVsc2UgaWYgKHRpZXIgPT09ICdwYXJ0aWFsJykge1xuICAgICAgICB0aGlzLmluc3BUaWVyLnRleHRDb250ZW50ID0gJzcwXHUyMDEzOTQlIFBBUlRJQUwnO1xuICAgICAgICB0aGlzLmluc3BUaWVyLmNsYXNzTmFtZSA9ICdpbnNwLWJhZGdlIGJhZGdlLXBhcnQnO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy5pbnNwVGllci50ZXh0Q29udGVudCA9ICc8NzAlIFZVTE5FUkFCTEUnO1xuICAgICAgICB0aGlzLmluc3BUaWVyLmNsYXNzTmFtZSA9ICdpbnNwLWJhZGdlIGJhZGdlLXZ1bG4nO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIFN1bW1hcnkgbW9kYWxcbiAgICBpZiAoaXNPdmVyKSB7XG4gICAgICB0aGlzLnN1bW1hcnlFeWVicm93LnRleHRDb250ZW50ID0gc25hcC5zdGF0cy52aWN0b3J5XG4gICAgICAgID8gJzI0LU1vbnRoIFNpbXVsYXRpb24gQ29tcGxldGUnXG4gICAgICAgIDogJ0FyY2hpdmUgSW50ZWdyaXR5IENyaXRpY2FsJztcbiAgICAgIHRoaXMuc3VtbWFyeVRpdGxlLnRleHRDb250ZW50ID0gc25hcC5zdGF0cy52aWN0b3J5ID8gJ0FSQ0hJVkUgUFJFU0VSVkVEJyA6ICdBUkNISVZFIENPTExBUFNFJztcbiAgICAgIHRoaXMuc3VtbWFyeUNvcHkudGV4dENvbnRlbnQgPSBzbmFwLnN0YXRzLmVuZFJlYXNvbjtcbiAgICAgIHRoaXMuc3RhdE1lbW9yeS50ZXh0Q29udGVudCA9IGAke3NuYXAuYXZnSW50ZWdyaXR5fSVgO1xuICAgICAgdGhpcy5zdGF0UGVha0Nvdi50ZXh0Q29udGVudCA9IGAke01hdGgucm91bmQoc25hcC5zdGF0cy5wZWFrQ292ZXJhZ2UpfSVgO1xuICAgICAgdGhpcy5zdGF0Q29udGFpbmVkLnRleHRDb250ZW50ID0gU3RyaW5nKHNuYXAuc3RhdHMub3V0YnJlYWtzQ29udGFpbmVkKTtcbiAgICAgIHRoaXMuc3RhdEJhc3Rpb25zLnRleHRDb250ZW50ID0gYCR7c25hcC5iYXN0aW9uQ291bnR9IC8gMTJgO1xuICAgIH1cbiAgfVxufVxuIl0sCiAgIm1hcHBpbmdzIjogIjs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7QUFBQTtBQUFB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TUFDUixpQkFBaUI7QUFBQSxNQUNqQixPQUFPO0FBQUEsUUFDTCxNQUFNLGVBQUFBLFFBQU8sTUFBTTtBQUFBLFFBQ25CLE9BQU8sT0FBTztBQUFBLFFBQ2QsUUFBUSxPQUFPO0FBQUEsTUFDakI7QUFBQSxNQUNBLFFBQVE7QUFBQSxRQUNOLFdBQVc7QUFBQSxRQUNYLGNBQWM7QUFBQSxNQUNoQjtBQUFBLE1BQ0EsT0FBTyxDQUFDLEtBQUs7QUFBQSxJQUNmLENBQUM7QUFHRCxTQUFLLE9BQU8sS0FBSyxTQUFTLE1BQU07QUFDOUIsWUFBTSxTQUFTLEtBQUs7QUFDcEIsVUFBSSxRQUFRO0FBQ1YsZUFBTyxpQkFBaUIsb0JBQW9CLENBQUMsTUFBTTtBQUNqRCxZQUFFLGVBQWU7QUFBQSxRQUNuQixDQUFDO0FBQUEsTUFDSDtBQUFBLElBQ0YsQ0FBQztBQUVELFdBQU8sT0FBTztBQUFBLE1BQ1osT0FBTztBQUFBLE1BQ1AsSUFBSSxTQUF1QjtBQUN6QixZQUFJLElBQUksV0FBVyxTQUFTO0FBQzFCLGNBQUksTUFBTTtBQUFBLFFBQ1o7QUFDQSxjQUFNLFdBQVcsSUFBSTtBQUNyQixZQUFJLFlBQVksS0FBSyxJQUFJLEdBQUcsT0FBTztBQUNuQyxlQUFPLFlBQVksR0FBRztBQUNwQixnQkFBTSxLQUFLLEtBQUssSUFBSSxVQUFVLFNBQVM7QUFDdkMsY0FBSSxLQUFLLElBQUksSUFBSTtBQUNqQix1QkFBYTtBQUFBLFFBQ2Y7QUFDQSxjQUFNLE9BQU8sSUFBSSxZQUFZO0FBQzdCLHlCQUFpQixJQUFJO0FBQ3JCLFlBQUksT0FBTyxJQUFJO0FBQUEsTUFDakI7QUFBQSxNQUNBLFFBQWM7QUFDWixZQUFJLFVBQVUsSUFBSTtBQUFBLE1BQ3BCO0FBQUEsTUFDQSxTQUFlO0FBQ2IsWUFBSSxVQUFVLEtBQUs7QUFBQSxNQUNyQjtBQUFBLE1BQ0EsVUFBZ0I7QUFDZCxZQUFJLE1BQU0sU0FBUztBQUFBLE1BQ3JCO0FBQUEsTUFDQSxVQUFVLE1BQWMsVUFBNEI7QUFDbEQsWUFBSSxTQUFTLFdBQVksUUFBTyxJQUFJLGVBQWU7QUFDbkQsZUFBTyxJQUFJLGtCQUFrQixZQUFZLElBQUksa0JBQWtCLElBQUk7QUFBQSxNQUNyRTtBQUFBLElBQ0Y7QUFHQSxVQUFNLGNBQWMsSUFBSSxZQUFZO0FBQ3BDLE9BQUcsT0FBTyxXQUFXO0FBQ3JCLHFCQUFpQixXQUFXO0FBQUEsRUFDOUI7QUFFQSxPQUFLLFVBQVU7IiwKICAibmFtZXMiOiBbImltcG9ydF9waGFzZXIiLCAiUGhhc2VyIiwgIlBoYXNlciJdCn0K
