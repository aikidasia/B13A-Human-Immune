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

  // ../tmp/pf-build-phaser-shim-6scu4z/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-6scu4z/phaser-global-shim.cjs"(exports, module) {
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
  var SoundController = class {
    audio;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.audio = createAudio({
        bgmVolume: 0.34,
        sfxVolume: 0.52,
        muteStorageKey: "fever_fulcrum_muted",
        defaultSfxMinGapMs: 55
      });
    }
    async init() {
      if (this.loaded) return;
      this.loaded = true;
      await this.audio.load({
        bgm: "assets/audio/bgm_fever.mp3",
        dial_click: "assets/audio/sfx_dial_click.wav",
        immune_dash: "assets/audio/sfx_immune_dash.wav",
        bacteria_pop: "assets/audio/sfx_bacteria_pop.wav",
        siphon_tick: "assets/audio/sfx_siphon_tick.wav",
        sweat_pop: "assets/audio/sfx_sweat_pop.wav",
        fever_break: "assets/audio/sfx_fever_break.wav",
        alarm: "assets/audio/sfx_alarm.wav",
        wave_clear: "assets/audio/sfx_wave_clear.wav",
        crash: "assets/audio/sfx_crash.wav",
        damage: "assets/audio/sfx_damage.wav"
      });
    }
    unlockAndStartBgm() {
      void this.audio.unlock();
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.audio.playBgm("bgm", { loop: true, volume: 0.36, fadeMs: 650 });
      }
    }
    play(key, opts) {
      this.audio.playSfx(key, opts);
    }
    toggleMute() {
      return this.audio.toggleMute();
    }
    isMuted() {
      return this.audio.isMuted();
    }
  };

  // src/scenes/ArenaScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());

  // src/config.ts
  var THERMAL = {
    MIN_TEMP: 36.5,
    BASE_TEMP: 37,
    OPTIMAL_MIN: 37.8,
    OPTIMAL_PEAK: 39,
    HIGH_FEVER: 39.5,
    HYPERTHERMIA: 40.5,
    EMERGENCY_BREAK: 41.35,
    MAX_TEMP: 41.5,
    HEAT_RATE: 1.55,
    // °C/sec max climb speed
    COOL_RATE: 1.25,
    // °C/sec passive cooling speed
    CRASH_RECOVERY_TEMP: 37.5,
    CRASH_RECOVERY_ENERGY: 24,
    FEVER_BREAK_MIN_TEMP: 38,
    FEVER_BREAK_STUN: 2.5,
    FEVER_BREAK_COOLDOWN: 9
  };
  var TOTAL_CAMPAIGN_WAVES = 5;
  var WAVE_DEFS = [
    { wave: 1, coccusCount: 6, bacillusCount: 0, spawnInterval: 1.5, hpScale: 1, repRateScale: 0.9 },
    { wave: 2, coccusCount: 7, bacillusCount: 2, spawnInterval: 1.35, hpScale: 1.08, repRateScale: 1 },
    { wave: 3, coccusCount: 8, bacillusCount: 4, spawnInterval: 1.2, hpScale: 1.16, repRateScale: 1.08 },
    { wave: 4, coccusCount: 9, bacillusCount: 6, spawnInterval: 1.08, hpScale: 1.24, repRateScale: 1.15 },
    { wave: 5, coccusCount: 11, bacillusCount: 8, spawnInterval: 0.98, hpScale: 1.32, repRateScale: 1.22 }
  ];
  function getWaveDef(wave) {
    if (wave <= WAVE_DEFS.length) {
      return WAVE_DEFS[wave - 1];
    }
    const extra = wave - WAVE_DEFS.length;
    return {
      wave,
      coccusCount: 11 + extra * 2,
      bacillusCount: 8 + extra * 2,
      spawnInterval: Math.max(0.65, 0.95 - extra * 0.06),
      hpScale: 1.32 + extra * 0.12,
      repRateScale: 1.22 + extra * 0.08
    };
  }
  function getThermalZone(temp) {
    if (temp >= THERMAL.HYPERTHERMIA) return "hyperthermia";
    if (temp >= THERMAL.HIGH_FEVER) return "high";
    if (temp >= THERMAL.OPTIMAL_MIN) return "optimal";
    return "baseline";
  }
  function getImmuneSpeedMult(temp) {
    const delta = Math.max(0, temp - THERMAL.BASE_TEMP);
    if (delta <= 2) {
      return 1 + delta / 2 * 1.35;
    }
    return 2.35 + Math.min(1.5, delta - 2) * 0.28;
  }
  function getBacteriaRepMult(temp) {
    const delta = Math.max(0, temp - THERMAL.BASE_TEMP);
    return Math.max(0.1, 1 - delta * 0.36);
  }
  function getMetabolicDelta(temp) {
    if (temp <= 37.4) {
      return 9.5 + (37.4 - temp) * 4;
    }
    const above = temp - 37.4;
    return -(above * 3.1 + above * above * 1.15);
  }
  function getHydrationDelta(temp) {
    if (temp <= 37.6) {
      return 1.6;
    }
    if (temp < THERMAL.HIGH_FEVER) {
      return 0;
    }
    if (temp < THERMAL.HYPERTHERMIA) {
      return -((temp - THERMAL.HIGH_FEVER) * 1.9);
    }
    const over = temp - THERMAL.HYPERTHERMIA;
    return -(2.2 + over * 10.5);
  }
  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }

  // src/scenes/ArenaScene.ts
  var ArenaScene = class extends import_phaser.default.Scene {
    sfx;
    onHudUpdate;
    onReady;
    // Layout metrics
    viewW = 1280;
    viewH = 720;
    cx = 600;
    cy = 360;
    arenaScale = 1;
    coreRadius = 48;
    // Visual layers
    bgImage;
    coreSprite;
    fxBackGfx;
    fxFrontGfx;
    vignetteGfx;
    // Game state
    screen = "title";
    score = 0;
    kills = 0;
    wave = 1;
    endless = false;
    coreTemp = THERMAL.BASE_TEMP;
    targetTemp = THERMAL.BASE_TEMP;
    peakTemp = THERMAL.BASE_TEMP;
    energy = 100;
    hydration = 100;
    metabolicCrash = false;
    feverBreakTimer = 0;
    feverBreakCooldown = 0;
    endReason = "";
    paused = false;
    // Wave spawner state
    spawnQueue = [];
    spawnTimer = 0;
    waveClearDelay = 0;
    nextEntityId = 1;
    // Entities
    immuneCells = [];
    bacteria = [];
    sweatBeads = [];
    motes = [];
    ambientDust = [];
    floatingLabels = [];
    shockwaves = [];
    // Input & Siphon state
    pointerDown = false;
    pointerX = 0;
    pointerY = 0;
    siphoningCount = 0;
    siphonSfxTimer = 0;
    alarmSfxTimer = 0;
    sweatSpawnTimer = 2;
    elapsedTime = 0;
    hudEmitAccum = 0;
    bannerOverrideText = "";
    bannerOverrideTone = "normal";
    bannerOverrideTimer = 0;
    // Keyboard state
    keys;
    keyDialAccum = 0;
    gamepadBreakLatch = false;
    constructor() {
      super({ key: "ArenaScene" });
    }
    configure(sfx, onHudUpdate, onReady) {
      this.sfx = sfx;
      this.onHudUpdate = onHudUpdate;
      this.onReady = onReady;
    }
    preload() {
      this.load.image("tissue_arena", "assets/backgrounds/tissue_arena.png");
      this.load.image("hypothalamus_node", "assets/sprites/hypothalamus_node.png");
      this.load.image("immune_cell", "assets/sprites/immune_cell.png");
      this.load.image("bacteria_coccus", "assets/sprites/bacteria_coccus.png");
      this.load.image("bacteria_bacillus", "assets/sprites/bacteria_bacillus.png");
      this.load.image("sweat_bead", "assets/sprites/sweat_bead.png");
    }
    create() {
      this.immuneCells = [];
      this.bacteria = [];
      this.sweatBeads = [];
      this.motes = [];
      this.floatingLabels = [];
      this.shockwaves = [];
      this.ambientDust = [];
      this.bgImage = this.add.image(0, 0, "tissue_arena").setOrigin(0.5, 0.5).setDepth(0);
      this.fxBackGfx = this.add.graphics().setDepth(2);
      this.coreSprite = this.add.image(0, 0, "hypothalamus_node").setOrigin(0.5, 0.5).setDepth(4);
      this.fxFrontGfx = this.add.graphics().setDepth(18);
      this.vignetteGfx = this.add.graphics().setDepth(22);
      this.updateLayout(this.scale.width, this.scale.height);
      for (let i = 0; i < 32; i++) {
        this.ambientDust.push({
          x: Math.random() * this.viewW,
          y: Math.random() * this.viewH,
          vx: (Math.random() - 0.5) * 18,
          vy: (Math.random() - 0.5) * 18,
          r: 1.5 + Math.random() * 2.5,
          a: 0.14 + Math.random() * 0.24
        });
      }
      this.spawnImmuneCells(5);
      this.input.on("pointerdown", this.handlePointerDown, this);
      this.input.on("pointermove", this.handlePointerMove, this);
      this.input.on("pointerup", this.handlePointerUp, this);
      this.input.on("pointerupoutside", this.handlePointerUp, this);
      if (this.input.keyboard) {
        this.keys = {
          up: this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.UP),
          down: this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.DOWN),
          w: this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.W),
          s: this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.S),
          a: this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.A),
          d: this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.D),
          left: this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.LEFT),
          right: this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.RIGHT),
          space: this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.SPACE),
          e: this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.E)
        };
        this.keys.space.on("down", () => {
          if (this.screen === "playing") this.triggerFeverBreak();
        });
        this.keys.e.on("down", () => {
          if (this.screen === "playing") this.triggerFeverBreak();
        });
      }
      this.scale.on("resize", this.handleResize, this);
      this.events.once("shutdown", () => {
        this.scale.off("resize", this.handleResize, this);
        this.input.off("pointerdown", this.handlePointerDown, this);
        this.input.off("pointermove", this.handlePointerMove, this);
        this.input.off("pointerup", this.handlePointerUp, this);
        this.input.off("pointerupoutside", this.handlePointerUp, this);
      });
      this.emitHud();
      this.onReady();
    }
    handleResize(gameSize) {
      this.updateLayout(gameSize.width, gameSize.height);
    }
    updateLayout(width, height) {
      this.viewW = Math.max(320, width);
      this.viewH = Math.max(240, height);
      const rightOffset = this.screen === "playing" ? Math.min(46, this.viewW * 0.045) : 0;
      this.cx = this.viewW * 0.5 - rightOffset;
      this.cy = this.viewH * 0.5 + 8;
      const minDim = Math.min(this.viewW, this.viewH);
      this.arenaScale = clamp(minDim / 720, 0.54, 1.15);
      this.coreRadius = 46 * this.arenaScale;
      if (this.bgImage) {
        this.bgImage.setPosition(this.viewW * 0.5, this.viewH * 0.5);
        const scaleX = this.viewW / 2048;
        const scaleY = this.viewH / 1024;
        this.bgImage.setScale(Math.max(scaleX, scaleY) * 1.04);
      }
      if (this.coreSprite) {
        this.coreSprite.setPosition(this.cx, this.cy);
        this.coreSprite.setScale(0.42 * this.arenaScale);
      }
      for (const ic of this.immuneCells) {
        ic.sprite.setScale(0.2 * this.arenaScale);
      }
      for (const b of this.bacteria) {
        const baseScale = b.kind === "coccus" ? 0.21 : 0.25;
        b.sprite.setScale(baseScale * this.arenaScale);
        b.radius = (b.kind === "coccus" ? 23 : 22) * this.arenaScale;
      }
      for (const sb of this.sweatBeads) {
        sb.sprite.setScale(0.2 * this.arenaScale);
      }
    }
    startNewGame() {
      this.sfx.unlockAndStartBgm();
      this.clearDynamicEntities();
      this.screen = "playing";
      this.score = 0;
      this.kills = 0;
      this.wave = 1;
      this.endless = false;
      this.coreTemp = THERMAL.BASE_TEMP;
      this.targetTemp = THERMAL.BASE_TEMP;
      this.peakTemp = THERMAL.BASE_TEMP;
      this.energy = 100;
      this.hydration = 100;
      this.metabolicCrash = false;
      this.feverBreakTimer = 0;
      this.feverBreakCooldown = 0;
      this.waveClearDelay = 0;
      this.sweatSpawnTimer = 2;
      this.pointerDown = false;
      this.siphoningCount = 0;
      this.endReason = "";
      this.paused = false;
      this.updateLayout(this.viewW, this.viewH);
      this.spawnImmuneCells(5);
      this.beginWave(1);
      this.showBanner("WAVE 1 \u2014 DIAL 38\u201339\xB0C TO BOOST IMMUNITY", "normal", 3);
      this.emitHud();
    }
    continueEndless() {
      this.sfx.unlockAndStartBgm();
      this.screen = "playing";
      this.endless = true;
      this.wave += 1;
      this.hydration = Math.min(100, this.hydration + 25);
      this.energy = Math.min(100, this.energy + 30);
      this.beginWave(this.wave);
      this.showBanner(`ENDLESS WAVE ${this.wave} INCOMING`, "normal", 2.6);
      this.emitHud();
    }
    setTargetTemp(temp, playClick = true) {
      const clamped = clamp(Math.round(temp * 10) / 10, THERMAL.MIN_TEMP, THERMAL.MAX_TEMP);
      if (Math.abs(clamped - this.targetTemp) >= 0.05) {
        this.targetTemp = clamped;
        if (playClick && this.screen === "playing") {
          const pitch = 0.85 + (clamped - THERMAL.MIN_TEMP) / (THERMAL.MAX_TEMP - THERMAL.MIN_TEMP) * 0.45;
          this.sfx.play("dial_click", { volume: 0.35, rate: pitch, minGapMs: 45 });
        }
        this.emitHud();
      }
    }
    nudgeTargetTemp(delta) {
      if (this.screen !== "playing") return;
      this.setTargetTemp(this.targetTemp + delta, true);
    }
    triggerFeverBreak(isEmergency = false) {
      if (this.screen !== "playing") return false;
      if (!isEmergency) {
        if (this.feverBreakTimer > 0 || this.feverBreakCooldown > 0) return false;
        if (this.coreTemp < THERMAL.FEVER_BREAK_MIN_TEMP) return false;
      }
      this.targetTemp = THERMAL.BASE_TEMP;
      this.coreTemp = Math.max(THERMAL.BASE_TEMP, this.coreTemp - 2.6);
      this.feverBreakTimer = THERMAL.FEVER_BREAK_STUN;
      this.feverBreakCooldown = THERMAL.FEVER_BREAK_COOLDOWN;
      this.metabolicCrash = false;
      this.hydration = Math.min(100, this.hydration + 10);
      const pushDist = 105 * this.arenaScale;
      for (const b of this.bacteria) {
        const dx = b.x - this.cx;
        const dy = b.y - this.cy;
        const dist = Math.hypot(dx, dy) || 1;
        b.x += dx / dist * pushDist;
        b.y += dy / dist * pushDist;
        b.repProgress = Math.max(0, b.repProgress - 0.25);
      }
      this.shockwaves.push({
        x: this.cx,
        y: this.cy,
        radius: this.coreRadius * 0.8,
        maxRadius: Math.min(this.viewW, this.viewH) * 0.56,
        color: 5040344,
        life: 0.7,
        maxLife: 0.7
      });
      this.cameras.main.shake(220, 8e-3);
      this.sfx.play("fever_break", { volume: 0.75 });
      this.spawnFloatingText(this.cx, this.cy - 45 * this.arenaScale, "FEVER BREAK!", "#7cf5ea", 20);
      this.showBanner(
        isEmergency ? "EMERGENCY FEVER BREAK \u2014 IMMUNE CELLS STUNNED!" : "FEVER BREAK \u2014 TEMP PLUMMETING, IMMUNITY STUNNED",
        "cool",
        2.6
      );
      this.emitHud();
      return true;
    }
    clearDynamicEntities() {
      for (const ic of this.immuneCells) ic.sprite.destroy();
      for (const b of this.bacteria) b.sprite.destroy();
      for (const sb of this.sweatBeads) sb.sprite.destroy();
      for (const fl of this.floatingLabels) fl.text.destroy();
      this.immuneCells = [];
      this.bacteria = [];
      this.sweatBeads = [];
      this.motes = [];
      this.floatingLabels = [];
      this.shockwaves = [];
    }
    spawnImmuneCells(count) {
      for (let i = 0; i < count; i++) {
        const angle = Math.PI * 2 * (this.immuneCells.length + i) / Math.max(5, this.immuneCells.length + count);
        const r = (90 + i % 2 * 32) * this.arenaScale;
        const x = this.cx + Math.cos(angle) * r;
        const y = this.cy + Math.sin(angle) * r;
        const sprite = this.add.image(x, y, "immune_cell").setOrigin(0.5, 0.5).setDepth(10);
        sprite.setScale(0.2 * this.arenaScale);
        this.immuneCells.push({
          sprite,
          x,
          y,
          vx: 0,
          vy: 0,
          orbitAngle: angle,
          attackCooldown: 0,
          dashTimer: 0
        });
      }
    }
    beginWave(waveNum) {
      const def = getWaveDef(waveNum);
      this.spawnQueue = [];
      for (let i = 0; i < def.coccusCount; i++) this.spawnQueue.push("coccus");
      for (let i = 0; i < def.bacillusCount; i++) this.spawnQueue.push("bacillus");
      for (let i = this.spawnQueue.length - 1; i > 0; i--) {
        const j = (i * 7 + waveNum * 3) % (i + 1);
        const tmp = this.spawnQueue[i];
        this.spawnQueue[i] = this.spawnQueue[j];
        this.spawnQueue[j] = tmp;
      }
      this.spawnTimer = 0.55;
    }
    spawnBacterium(kind, x, y) {
      const def = getWaveDef(this.wave);
      let sx = x;
      let sy = y;
      if (sx === void 0 || sy === void 0) {
        const angle = Math.random() * Math.PI * 2;
        const rx = this.viewW * 0.48 - 44;
        const ry = this.viewH * 0.47 - 24;
        sx = clamp(this.cx + Math.cos(angle) * rx, 36, this.viewW - 120);
        sy = clamp(this.cy + Math.sin(angle) * ry, 76, this.viewH - 46);
      }
      const key = kind === "coccus" ? "bacteria_coccus" : "bacteria_bacillus";
      const sprite = this.add.image(sx, sy, key).setOrigin(0.5, 0.5).setDepth(8);
      const baseScale = kind === "coccus" ? 0.21 : 0.25;
      sprite.setScale(baseScale * this.arenaScale);
      const baseHp = kind === "coccus" ? 46 : 64;
      const maxHp = Math.round(baseHp * def.hpScale);
      this.bacteria.push({
        id: this.nextEntityId++,
        kind,
        sprite,
        x: sx,
        y: sy,
        vx: 0,
        vy: 0,
        hp: maxHp,
        maxHp,
        radius: (kind === "coccus" ? 23 : 22) * this.arenaScale,
        repProgress: Math.random() * 0.22,
        repDuration: kind === "coccus" ? 11.5 : 14.5,
        wobblePhase: Math.random() * Math.PI * 2,
        flashTimer: 0,
        siphoned: false
      });
    }
    spawnSweatBead() {
      if (this.sweatBeads.length >= 6) return;
      const edge = Math.floor(Math.random() * 4);
      let x = 0;
      let y = 0;
      const padX = 52;
      const padRight = 132;
      const padTop = 94;
      const padBottom = 86;
      if (edge === 0) {
        x = padX + Math.random() * Math.max(80, this.viewW - padX - padRight);
        y = padTop + Math.random() * 24;
      } else if (edge === 1) {
        x = padX + Math.random() * Math.max(80, this.viewW - padX - padRight);
        y = this.viewH - padBottom - Math.random() * 24;
      } else if (edge === 2) {
        x = padX + Math.random() * 26;
        y = padTop + Math.random() * Math.max(80, this.viewH - padTop - padBottom);
      } else {
        x = this.viewW - padRight - Math.random() * 24;
        y = padTop + Math.random() * Math.max(80, this.viewH - padTop - padBottom);
      }
      const sprite = this.add.image(x, y, "sweat_bead").setOrigin(0.5, 0.5).setDepth(15);
      sprite.setScale(0.2 * this.arenaScale);
      this.sweatBeads.push({
        id: this.nextEntityId++,
        sprite,
        x,
        y,
        age: 0,
        maxAge: 8.5,
        pulsePhase: Math.random() * Math.PI * 2
      });
    }
    tryPopSweatBead(x, y) {
      const hitRadius = Math.max(38, 44 * this.arenaScale);
      for (let i = this.sweatBeads.length - 1; i >= 0; i--) {
        const sb = this.sweatBeads[i];
        if (Math.hypot(sb.x - x, sb.y - y) <= hitRadius) {
          sb.sprite.destroy();
          this.sweatBeads.splice(i, 1);
          this.coreTemp = Math.max(THERMAL.MIN_TEMP, this.coreTemp - 0.38);
          if (this.targetTemp > 39.4) {
            this.targetTemp = Math.max(39, Math.round((this.targetTemp - 0.2) * 10) / 10);
          }
          this.hydration = Math.min(100, this.hydration + 5.5);
          this.energy = Math.min(100, this.energy + 5);
          this.score += 25;
          this.sfx.play("sweat_pop", { volume: 0.65, jitter: 0.08 });
          this.spawnBurst(sb.x, sb.y, 5040344, 8);
          this.spawnBurst(sb.x, sb.y, 16757575, 5);
          this.spawnFloatingText(sb.x, sb.y - 12, "-0.4\xB0C  +5 HYD", "#7cf5ea", 14);
          this.shockwaves.push({
            x: sb.x,
            y: sb.y,
            radius: 10,
            maxRadius: 52 * this.arenaScale,
            color: 16757575,
            life: 0.35,
            maxLife: 0.35
          });
          return true;
        }
      }
      return false;
    }
    handlePointerDown(pointer) {
      if (this.screen !== "playing") return;
      this.sfx.unlockAndStartBgm();
      this.pointerX = pointer.x;
      this.pointerY = pointer.y;
      if (this.tryPopSweatBead(pointer.x, pointer.y)) {
        return;
      }
      this.pointerDown = true;
    }
    handlePointerMove(pointer) {
      this.pointerX = pointer.x;
      this.pointerY = pointer.y;
    }
    handlePointerUp() {
      this.pointerDown = false;
    }
    showBanner(text, tone, duration) {
      this.bannerOverrideText = text;
      this.bannerOverrideTone = tone;
      this.bannerOverrideTimer = duration;
    }
    spawnBurst(x, y, color, count) {
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const spd = 45 + Math.random() * 120;
        this.motes.push({
          x,
          y,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd,
          life: 0.45 + Math.random() * 0.25,
          maxLife: 0.7,
          size: 2.5 + Math.random() * 3.5,
          color,
          alpha: 0.95
        });
      }
    }
    spawnFloatingText(x, y, label, color, size = 14) {
      const text = this.add.text(x, y, label, {
        fontFamily: '"Chakra Petch", sans-serif',
        fontSize: `${size}px`,
        fontStyle: "bold",
        color,
        stroke: "#16060b",
        strokeThickness: 4
      }).setOrigin(0.5, 0.5).setDepth(24);
      this.floatingLabels.push({
        text,
        vy: -38,
        life: 0.9,
        maxLife: 0.9
      });
    }
    update(_time, delta) {
      if (this.paused) return;
      const dt = Math.min(delta / 1e3, 0.05);
      this.stepSimulation(dt);
    }
    stepSimulation(dt) {
      this.elapsedTime += dt;
      for (const d of this.ambientDust) {
        d.x += d.vx * dt;
        d.y += d.vy * dt;
        if (d.x < 0) d.x += this.viewW;
        if (d.x > this.viewW) d.x -= this.viewW;
        if (d.y < 0) d.y += this.viewH;
        if (d.y > this.viewH) d.y -= this.viewH;
      }
      const corePulse = 1 + Math.sin(this.elapsedTime * (2.6 + Math.max(0, this.coreTemp - 37) * 1.4)) * 0.055;
      this.coreSprite.setScale(0.42 * this.arenaScale * corePulse);
      this.coreSprite.rotation += dt * (0.22 + Math.max(0, this.coreTemp - 37) * 0.25);
      if (this.screen !== "playing") {
        for (const ic of this.immuneCells) {
          ic.orbitAngle += dt * 0.55;
          const r = 128 * this.arenaScale;
          ic.x = this.cx + Math.cos(ic.orbitAngle) * r;
          ic.y = this.cy + Math.sin(ic.orbitAngle) * r;
          ic.sprite.setPosition(ic.x, ic.y);
        }
        this.renderWorldFx();
        return;
      }
      this.pollContinuousControls(dt);
      if (this.feverBreakCooldown > 0) this.feverBreakCooldown = Math.max(0, this.feverBreakCooldown - dt);
      if (this.feverBreakTimer > 0) this.feverBreakTimer = Math.max(0, this.feverBreakTimer - dt);
      if (this.bannerOverrideTimer > 0) this.bannerOverrideTimer = Math.max(0, this.bannerOverrideTimer - dt);
      if (this.siphonSfxTimer > 0) this.siphonSfxTimer = Math.max(0, this.siphonSfxTimer - dt);
      if (this.alarmSfxTimer > 0) this.alarmSfxTimer = Math.max(0, this.alarmSfxTimer - dt);
      this.updateThermals(dt);
      this.updateWaveSpawner(dt);
      this.updateSiphon(dt);
      this.updateImmuneCells(dt);
      this.updateBacteria(dt);
      this.updateSweatBeads(dt);
      this.updateEffects(dt);
      if (this.hydration <= 0) {
        this.hydration = 0;
        this.screen = "gameover";
        this.endReason = this.coreTemp >= THERMAL.HYPERTHERMIA ? "Critical hyperthermia and dehydration overwhelmed tissue homeostasis." : "Invading bacterial colonies overwhelmed the hypothalamic core.";
        this.sfx.play("crash", { volume: 0.7 });
        this.emitHud();
      }
      this.renderWorldFx();
      this.hudEmitAccum += dt;
      if (this.hudEmitAccum >= 0.05) {
        this.hudEmitAccum = 0;
        this.emitHud();
      }
    }
    pollContinuousControls(dt) {
      let dir = 0;
      if (this.keys) {
        if (this.keys.up.isDown || this.keys.w.isDown || this.keys.d.isDown || this.keys.right.isDown) dir += 1;
        if (this.keys.down.isDown || this.keys.s.isDown || this.keys.a.isDown || this.keys.left.isDown) dir -= 1;
      }
      const pads = navigator.getGamepads ? navigator.getGamepads() : [];
      const pad = pads[0];
      if (pad) {
        const axisY = pad.axes[1] ?? 0;
        if (Math.abs(axisY) > 0.25) dir -= Math.sign(axisY);
        if (pad.buttons[12]?.pressed) dir += 1;
        if (pad.buttons[13]?.pressed) dir -= 1;
        const breakPressed = Boolean(pad.buttons[0]?.pressed);
        if (breakPressed && !this.gamepadBreakLatch) {
          this.triggerFeverBreak();
        }
        this.gamepadBreakLatch = breakPressed;
      }
      if (dir !== 0) {
        this.keyDialAccum += dir * dt * 2.2;
        if (Math.abs(this.keyDialAccum) >= 0.1) {
          const step = Math.trunc(this.keyDialAccum * 10) / 10;
          this.keyDialAccum -= step;
          this.setTargetTemp(this.targetTemp + step, true);
        }
      } else {
        this.keyDialAccum = 0;
      }
    }
    updateThermals(dt) {
      const effectiveTarget = this.feverBreakTimer > 0 ? THERMAL.BASE_TEMP : this.targetTemp;
      const diff = effectiveTarget - this.coreTemp;
      if (Math.abs(diff) > 5e-3) {
        const rate = diff > 0 ? this.metabolicCrash ? THERMAL.HEAT_RATE * 0.25 : THERMAL.HEAT_RATE : THERMAL.COOL_RATE;
        const maxStep = rate * dt;
        this.coreTemp += clamp(diff, -maxStep, maxStep);
      }
      if (this.coreTemp > this.peakTemp) {
        this.peakTemp = this.coreTemp;
      }
      let energyDelta = getMetabolicDelta(this.coreTemp);
      if (this.metabolicCrash && this.coreTemp > THERMAL.CRASH_RECOVERY_TEMP) {
        energyDelta -= 9.5;
      }
      this.energy = clamp(this.energy + energyDelta * dt, 0, 100);
      if (!this.metabolicCrash && this.energy <= 0.5 && this.coreTemp > THERMAL.CRASH_RECOVERY_TEMP) {
        this.metabolicCrash = true;
        this.sfx.play("crash", { volume: 0.7 });
        this.cameras.main.shake(180, 6e-3);
        this.spawnFloatingText(this.cx, this.cy - 40 * this.arenaScale, "METABOLIC CRASH!", "#ff5978", 18);
      }
      if (this.metabolicCrash && (this.coreTemp <= THERMAL.CRASH_RECOVERY_TEMP && this.energy >= THERMAL.CRASH_RECOVERY_ENERGY || this.energy >= 30)) {
        this.metabolicCrash = false;
        this.spawnFloatingText(this.cx, this.cy - 40 * this.arenaScale, "METABOLISM RECOVERED", "#ffd97d", 15);
      }
      const hydDelta = getHydrationDelta(this.coreTemp);
      this.hydration = clamp(this.hydration + hydDelta * dt, 0, 100);
      if (this.coreTemp >= THERMAL.HYPERTHERMIA) {
        if (this.alarmSfxTimer <= 0) {
          this.alarmSfxTimer = 0.85;
          this.sfx.play("alarm", { volume: 0.45 });
        }
        if (this.coreTemp >= THERMAL.EMERGENCY_BREAK) {
          this.triggerFeverBreak(true);
        }
      }
    }
    updateWaveSpawner(dt) {
      if (this.spawnQueue.length > 0) {
        this.spawnTimer -= dt;
        if (this.spawnTimer <= 0) {
          const kind = this.spawnQueue.shift();
          this.spawnBacterium(kind);
          this.spawnTimer = getWaveDef(this.wave).spawnInterval;
        }
        return;
      }
      if (this.bacteria.length === 0) {
        if (this.waveClearDelay <= 0) {
          this.sfx.play("wave_clear", { volume: 0.65 });
          this.score += 150 * this.wave;
          if (!this.endless && this.wave >= TOTAL_CAMPAIGN_WAVES) {
            this.screen = "victory";
            this.endReason = `All ${TOTAL_CAMPAIGN_WAVES} infection waves neutralized while preserving tissue homeostasis.`;
            this.emitHud();
            return;
          }
          this.waveClearDelay = 2.6;
          this.hydration = Math.min(100, this.hydration + 14);
          this.energy = Math.min(100, this.energy + 22);
          if (this.immuneCells.length < 8) {
            this.spawnImmuneCells(1);
            this.showBanner(`WAVE ${this.wave} CLEARED \u2014 +1 IMMUNE CELL RECRUITED`, "cool", 2.5);
          } else {
            this.showBanner(`WAVE ${this.wave} CLEARED \u2014 RECOVERY WINDOW`, "cool", 2.5);
          }
        } else {
          this.waveClearDelay -= dt;
          if (this.waveClearDelay <= 0) {
            this.wave += 1;
            this.beginWave(this.wave);
            this.showBanner(`WAVE ${this.wave} INCOMING`, "normal", 2);
          }
        }
      }
    }
    updateSiphon(dt) {
      for (const b of this.bacteria) b.siphoned = false;
      this.siphoningCount = 0;
      if (!this.pointerDown) return;
      const siphonRadius = 135 * this.arenaScale;
      const candidates = this.bacteria.map((b) => ({ b, dist: Math.hypot(b.x - this.pointerX, b.y - this.pointerY) })).filter((item) => item.dist <= siphonRadius).sort((a, b) => a.dist - b.dist).slice(0, 3);
      if (candidates.length === 0) return;
      this.siphoningCount = candidates.length;
      if (this.siphonSfxTimer <= 0) {
        this.siphonSfxTimer = 0.28;
        this.sfx.play("siphon_tick", { volume: 0.36, rate: 0.95 + candidates.length * 0.08 });
      }
      for (const { b } of candidates) {
        b.siphoned = true;
        this.energy = Math.min(100, this.energy + 17.5 * dt);
        b.hp -= 10.5 * dt;
        if (Math.random() < dt * 11) {
          const dx = this.cx - b.x;
          const dy = this.cy - b.y;
          const d = Math.hypot(dx, dy) || 1;
          this.motes.push({
            x: b.x + (Math.random() - 0.5) * 14,
            y: b.y + (Math.random() - 0.5) * 14,
            vx: dx / d * 210,
            vy: dy / d * 210,
            life: 0.45,
            maxLife: 0.45,
            size: 3.5,
            color: 16767357,
            alpha: 0.95
          });
        }
      }
    }
    updateImmuneCells(dt) {
      const feverFrozen = this.feverBreakTimer > 0;
      const baseSpeedMult = getImmuneSpeedMult(this.coreTemp);
      const speedMult = feverFrozen ? 0 : this.metabolicCrash ? baseSpeedMult * 0.4 : baseSpeedMult;
      const moveSpeed = 108 * this.arenaScale * speedMult;
      const attackDmg = (16 + Math.max(0, this.coreTemp - THERMAL.BASE_TEMP) * 9.5) * (this.metabolicCrash ? 0.65 : 1);
      for (let i = 0; i < this.immuneCells.length; i++) {
        const ic = this.immuneCells[i];
        if (ic.attackCooldown > 0) ic.attackCooldown -= dt;
        if (ic.dashTimer > 0) ic.dashTimer -= dt;
        if (feverFrozen) {
          ic.vx = 0;
          ic.vy = 0;
          ic.sprite.setTint(7203071);
          continue;
        }
        if (this.metabolicCrash) {
          ic.sprite.setTint(10123912);
        } else if (this.coreTemp >= THERMAL.OPTIMAL_MIN) {
          ic.sprite.clearTint();
        } else {
          ic.sprite.setTint(13954805);
        }
        let target = null;
        let bestScore = Infinity;
        for (const b of this.bacteria) {
          const dCell = Math.hypot(b.x - ic.x, b.y - ic.y);
          const dCore = Math.hypot(b.x - this.cx, b.y - this.cy);
          const score = dCell + dCore * 0.45;
          if (score < bestScore) {
            bestScore = score;
            target = b;
          }
        }
        if (target) {
          const dx = target.x - ic.x;
          const dy = target.y - ic.y;
          const dist = Math.hypot(dx, dy) || 1;
          const dashBoost = ic.dashTimer > 0 ? 1.55 : 1;
          ic.vx = import_phaser.default.Math.Linear(ic.vx, dx / dist * moveSpeed * dashBoost, clamp(dt * 7, 0, 1));
          ic.vy = import_phaser.default.Math.Linear(ic.vy, dy / dist * moveSpeed * dashBoost, clamp(dt * 7, 0, 1));
          const contactDist = target.radius + 22 * this.arenaScale;
          if (dist <= contactDist && ic.attackCooldown <= 0) {
            target.hp -= attackDmg;
            target.flashTimer = 0.11;
            const outDx = target.x - this.cx;
            const outDy = target.y - this.cy;
            const outD = Math.hypot(outDx, outDy) || 1;
            target.x += outDx / outD * 14 * this.arenaScale;
            target.y += outDy / outD * 14 * this.arenaScale;
            ic.attackCooldown = clamp(0.68 / Math.max(0.75, speedMult * 0.72), 0.24, 0.85);
            ic.dashTimer = 0.16;
            this.sfx.play("immune_dash", { volume: 0.34, rate: 0.9 + speedMult * 0.14, minGapMs: 80 });
            this.spawnBurst(target.x, target.y, 16767357, 5);
          }
        } else {
          ic.orbitAngle += dt * (0.65 * Math.max(0.6, speedMult * 0.6));
          const orbitR = (108 + i % 2 * 34) * this.arenaScale;
          const gx = this.cx + Math.cos(ic.orbitAngle) * orbitR;
          const gy = this.cy + Math.sin(ic.orbitAngle) * orbitR;
          ic.vx = import_phaser.default.Math.Linear(ic.vx, (gx - ic.x) * 3.2, clamp(dt * 5, 0, 1));
          ic.vy = import_phaser.default.Math.Linear(ic.vy, (gy - ic.y) * 3.2, clamp(dt * 5, 0, 1));
        }
        for (let j = 0; j < this.immuneCells.length; j++) {
          if (i === j) continue;
          const other = this.immuneCells[j];
          const sx = ic.x - other.x;
          const sy = ic.y - other.y;
          const sd = Math.hypot(sx, sy);
          const minSep = 40 * this.arenaScale;
          if (sd > 0.1 && sd < minSep) {
            const push = (minSep - sd) / minSep * 120 * dt;
            ic.vx += sx / sd * push;
            ic.vy += sy / sd * push;
          }
        }
        ic.x = clamp(ic.x + ic.vx * dt, 30, this.viewW - 110);
        ic.y = clamp(ic.y + ic.vy * dt, 66, this.viewH - 36);
        ic.sprite.setPosition(ic.x, ic.y);
        const pulse = 1 + (ic.dashTimer > 0 ? 0.16 : Math.sin(this.elapsedTime * 5 + i) * 0.04);
        ic.sprite.setScale(0.2 * this.arenaScale * pulse);
      }
    }
    updateBacteria(dt) {
      const repMult = getBacteriaRepMult(this.coreTemp) * getWaveDef(this.wave).repRateScale;
      const newlyDivided = [];
      for (let i = this.bacteria.length - 1; i >= 0; i--) {
        const b = this.bacteria[i];
        if (b.hp <= 0) {
          this.kills += 1;
          this.score += b.kind === "bacillus" ? 75 : 50;
          this.sfx.play("bacteria_pop", { volume: 0.55, jitter: 0.1 });
          this.spawnBurst(b.x, b.y, 10944333, 10);
          this.spawnBurst(b.x, b.y, 16767357, 5);
          b.sprite.destroy();
          this.bacteria.splice(i, 1);
          continue;
        }
        if (b.flashTimer > 0) {
          b.flashTimer -= dt;
          b.sprite.setTint(16777215).setTintMode(import_phaser.default.TintModes.FILL);
        } else {
          b.sprite.clearTint().setTintMode(import_phaser.default.TintModes.MULTIPLY);
        }
        b.wobblePhase += dt * 3.1;
        const dx = this.cx - b.x;
        const dy = this.cy - b.y;
        const dist = Math.hypot(dx, dy) || 1;
        const baseSpeed = (b.kind === "bacillus" ? 48 : 34) * this.arenaScale;
        const slowMult = b.siphoned ? 0.52 : 1;
        const coreContact = this.coreRadius + b.radius * 0.72;
        if (dist > coreContact) {
          const perpX = -dy / dist;
          const perpY = dx / dist;
          const wobble = Math.sin(b.wobblePhase) * 18 * this.arenaScale;
          b.vx = (dx / dist * baseSpeed + perpX * wobble) * slowMult;
          b.vy = (dy / dist * baseSpeed + perpY * wobble) * slowMult;
          b.x += b.vx * dt;
          b.y += b.vy * dt;
        } else {
          const dps = b.kind === "bacillus" ? 5.2 : 3.6;
          this.hydration = Math.max(0, this.hydration - dps * dt);
          if (Math.random() < dt * 2.2) {
            this.sfx.play("damage", { volume: 0.35, minGapMs: 320 });
            this.spawnBurst(b.x, b.y, 16723541, 3);
          }
        }
        for (let j = 0; j < this.bacteria.length; j++) {
          if (i === j) continue;
          const other = this.bacteria[j];
          const sx = b.x - other.x;
          const sy = b.y - other.y;
          const sd = Math.hypot(sx, sy);
          const minSep = (b.radius + other.radius) * 0.95;
          if (sd > 0.1 && sd < minSep) {
            const push = (minSep - sd) / minSep * 48 * dt;
            b.x += sx / sd * push;
            b.y += sy / sd * push;
          }
        }
        b.x = clamp(b.x, 28, this.viewW - 110);
        b.y = clamp(b.y, 68, this.viewH - 36);
        b.sprite.setPosition(b.x, b.y);
        if (b.kind === "bacillus") {
          b.sprite.rotation = Math.atan2(dy, dx);
        } else {
          b.sprite.rotation += dt * 0.55;
        }
        b.repProgress += dt / b.repDuration * repMult * (b.siphoned ? 0.35 : 1);
        if (b.repProgress >= 1 && this.bacteria.length + newlyDivided.length < 34) {
          b.repProgress = 0;
          const angle = Math.random() * Math.PI * 2;
          newlyDivided.push({
            kind: b.kind,
            x: clamp(b.x + Math.cos(angle) * 28 * this.arenaScale, 36, this.viewW - 120),
            y: clamp(b.y + Math.sin(angle) * 28 * this.arenaScale, 76, this.viewH - 46)
          });
          this.spawnFloatingText(b.x, b.y - 22, "DIVIDED!", "#a6ff4d", 12);
        }
      }
      for (const child of newlyDivided) {
        this.spawnBacterium(child.kind, child.x, child.y);
      }
    }
    updateSweatBeads(dt) {
      if (this.coreTemp >= 38.2) {
        const heatFactor = clamp((this.coreTemp - 38) / 2.6, 0.25, 1.5);
        this.sweatSpawnTimer -= dt * heatFactor;
        if (this.sweatSpawnTimer <= 0) {
          this.spawnSweatBead();
          this.sweatSpawnTimer = 2.45;
        }
      }
      for (let i = this.sweatBeads.length - 1; i >= 0; i--) {
        const sb = this.sweatBeads[i];
        sb.age += dt;
        sb.pulsePhase += dt * 4.8;
        const scale = 0.2 * this.arenaScale * (1 + Math.sin(sb.pulsePhase) * 0.1);
        sb.sprite.setScale(scale);
        const remain = sb.maxAge - sb.age;
        if (remain < 1.5) {
          sb.sprite.setAlpha(clamp(remain / 1.5, 0.2, 1));
        }
        if (sb.age >= sb.maxAge) {
          if (this.coreTemp >= 39.8) {
            this.hydration = Math.max(0, this.hydration - 1.8);
          }
          sb.sprite.destroy();
          this.sweatBeads.splice(i, 1);
        }
      }
    }
    updateEffects(dt) {
      for (let i = this.motes.length - 1; i >= 0; i--) {
        const m = this.motes[i];
        m.life -= dt;
        if (m.life <= 0) {
          this.motes.splice(i, 1);
          continue;
        }
        m.x += m.vx * dt;
        m.y += m.vy * dt;
        m.vx *= 0.96;
        m.vy *= 0.96;
      }
      for (let i = this.shockwaves.length - 1; i >= 0; i--) {
        const sw = this.shockwaves[i];
        sw.life -= dt;
        if (sw.life <= 0) {
          this.shockwaves.splice(i, 1);
          continue;
        }
        const p = 1 - sw.life / sw.maxLife;
        sw.radius = import_phaser.default.Math.Linear(this.coreRadius * 0.5, sw.maxRadius, p);
      }
      for (let i = this.floatingLabels.length - 1; i >= 0; i--) {
        const fl = this.floatingLabels[i];
        fl.life -= dt;
        if (fl.life <= 0) {
          fl.text.destroy();
          this.floatingLabels.splice(i, 1);
          continue;
        }
        fl.text.y += fl.vy * dt;
        fl.text.setAlpha(clamp(fl.life / fl.maxLife, 0, 1));
      }
    }
    renderWorldFx() {
      const back = this.fxBackGfx;
      const front = this.fxFrontGfx;
      const vig = this.vignetteGfx;
      back.clear();
      front.clear();
      vig.clear();
      for (const d of this.ambientDust) {
        back.fillStyle(16763275, d.a);
        back.fillCircle(d.x, d.y, d.r);
      }
      const zone = getThermalZone(this.coreTemp);
      const auraColor = zone === "hyperthermia" ? 16723541 : zone === "high" ? 16739125 : zone === "optimal" ? 16757575 : 5040344;
      const heatNorm = clamp((this.coreTemp - THERMAL.MIN_TEMP) / (THERMAL.MAX_TEMP - THERMAL.MIN_TEMP), 0, 1);
      const auraRadius = (66 + heatNorm * 58) * this.arenaScale;
      back.fillStyle(auraColor, 0.1 + heatNorm * 0.12);
      back.fillCircle(this.cx, this.cy, auraRadius);
      back.lineStyle(2, auraColor, 0.42 + Math.sin(this.elapsedTime * 4) * 0.16);
      back.strokeCircle(this.cx, this.cy, this.coreRadius * 1.18);
      back.lineStyle(1.5, auraColor, 0.2);
      back.strokeCircle(this.cx, this.cy, auraRadius);
      for (const b of this.bacteria) {
        const r = b.radius + 5 * this.arenaScale;
        if (b.repProgress > 0.04) {
          front.lineStyle(2.5, 10944333, 0.72);
          front.beginPath();
          front.arc(b.x, b.y, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * clamp(b.repProgress, 0, 1), false);
          front.strokePath();
        }
        if (b.hp < b.maxHp) {
          const bw = 34 * this.arenaScale;
          const bh = 4;
          const bx = b.x - bw * 0.5;
          const by = b.y + b.radius + 8;
          front.fillStyle(1443339, 0.75);
          front.fillRect(bx - 1, by - 1, bw + 2, bh + 2);
          front.fillStyle(16734584, 0.92);
          front.fillRect(bx, by, bw * clamp(b.hp / b.maxHp, 0, 1), bh);
        }
      }
      for (const sb of this.sweatBeads) {
        const ripple = (26 + Math.sin(sb.pulsePhase) * 6) * this.arenaScale;
        front.lineStyle(2, 16754237, 0.55);
        front.strokeCircle(sb.x, sb.y, ripple);
      }
      if (this.feverBreakTimer > 0) {
        for (const ic of this.immuneCells) {
          front.lineStyle(2.5, 7203071, 0.85);
          front.strokeCircle(ic.x, ic.y, 26 * this.arenaScale);
        }
      }
      if (this.pointerDown && this.screen === "playing") {
        const siphonRadius = 135 * this.arenaScale;
        front.fillStyle(16767357, 0.06);
        front.fillCircle(this.pointerX, this.pointerY, siphonRadius);
        front.lineStyle(1.8, 16767357, 0.45);
        front.strokeCircle(this.pointerX, this.pointerY, siphonRadius);
        front.lineStyle(2, 5040344, 0.8);
        front.strokeCircle(this.pointerX, this.pointerY, 16 * this.arenaScale);
        for (const b of this.bacteria) {
          if (!b.siphoned) continue;
          front.lineStyle(4, 16757575, 0.32);
          front.lineBetween(b.x, b.y, this.pointerX, this.pointerY);
          front.lineStyle(2, 16774592, 0.92);
          front.lineBetween(b.x, b.y, this.pointerX, this.pointerY);
          front.lineStyle(3, 5040344, 0.35);
          front.lineBetween(this.pointerX, this.pointerY, this.cx, this.cy);
        }
      }
      for (const sw of this.shockwaves) {
        const alpha = clamp(sw.life / sw.maxLife, 0, 1);
        front.lineStyle(4 * alpha + 1, sw.color, alpha * 0.85);
        front.strokeCircle(sw.x, sw.y, sw.radius);
      }
      for (const m of this.motes) {
        const a = clamp(m.life / m.maxLife, 0, 1) * m.alpha;
        front.fillStyle(m.color, a);
        front.fillCircle(m.x, m.y, m.size);
      }
      if (this.screen === "playing") {
        if (zone === "hyperthermia") {
          const pulse = 0.22 + Math.sin(this.elapsedTime * 9) * 0.12;
          vig.lineStyle(26, 16719695, pulse);
          vig.strokeRect(0, 0, this.viewW, this.viewH);
        } else if (zone === "high") {
          vig.lineStyle(16, 16739125, 0.16);
          vig.strokeRect(0, 0, this.viewW, this.viewH);
        } else if (this.feverBreakTimer > 0) {
          vig.lineStyle(18, 5040344, 0.22);
          vig.strokeRect(0, 0, this.viewW, this.viewH);
        }
      }
    }
    getHudSnapshot() {
      const zone = getThermalZone(this.coreTemp);
      let alertText = "";
      let alertTone = "normal";
      if (this.bannerOverrideTimer > 0) {
        alertText = this.bannerOverrideText;
        alertTone = this.bannerOverrideTone;
      } else if (zone === "hyperthermia") {
        alertText = "HYPERTHERMIA DANGER (>40.5\xB0C) \u2014 COOL DOWN!";
        alertTone = "danger";
      } else if (this.metabolicCrash) {
        alertText = "METABOLIC CRASH \u2014 COOL BELOW 37.5\xB0C OR SIPHON";
        alertTone = "danger";
      } else if (this.feverBreakTimer > 0) {
        alertText = `FEVER BREAK \u2014 IMMUNE CELLS STUNNED (${this.feverBreakTimer.toFixed(1)}s)`;
        alertTone = "cool";
      } else if (this.siphoningCount > 0) {
        alertText = `PARASITIC SIPHON ACTIVE (+${Math.round(this.siphoningCount * 17.5)} ENERGY/S)`;
        alertTone = "normal";
      }
      return {
        screen: this.screen,
        wave: this.wave,
        totalWaves: TOTAL_CAMPAIGN_WAVES,
        endless: this.endless,
        score: this.score,
        kills: this.kills,
        pathogensRemaining: this.bacteria.length + this.spawnQueue.length,
        coreTemp: this.coreTemp,
        targetTemp: this.targetTemp,
        peakTemp: this.peakTemp,
        zone,
        energy: this.energy,
        hydration: this.hydration,
        metabolicCrash: this.metabolicCrash,
        feverBreakActive: this.feverBreakTimer > 0,
        feverBreakCooldown: this.feverBreakCooldown,
        feverBreakReady: this.coreTemp >= THERMAL.FEVER_BREAK_MIN_TEMP && this.feverBreakCooldown <= 0 && this.feverBreakTimer <= 0,
        siphoningCount: this.siphoningCount,
        alertText,
        alertTone,
        endReason: this.endReason
      };
    }
    getDebugState() {
      return {
        screen: this.screen,
        score: this.score,
        lives: Math.ceil(this.hydration),
        wave: this.wave,
        coreTemp: Number(this.coreTemp.toFixed(2)),
        targetTemp: Number(this.targetTemp.toFixed(2)),
        energy: Number(this.energy.toFixed(1)),
        hydration: Number(this.hydration.toFixed(1)),
        metabolicCrash: this.metabolicCrash,
        feverBreakActive: this.feverBreakTimer > 0,
        pathogens: this.bacteria.length + this.spawnQueue.length,
        sweatBeads: this.sweatBeads.length,
        player: { x: Math.round(this.cx), y: Math.round(this.cy) }
      };
    }
    emitHud() {
      this.onHudUpdate(this.getHudSnapshot());
    }
  };

  // src/ui.ts
  var HudController = class {
    hudTop = document.getElementById("hud-top");
    hudBottom = document.getElementById("hud-bottom");
    thermoDock = document.getElementById("thermostat-dock");
    alertBanner = document.getElementById("alert-banner");
    valHydration = document.getElementById("val-hydration");
    barHydration = document.getElementById("bar-hydration");
    valEnergy = document.getElementById("val-energy");
    barEnergy = document.getElementById("bar-energy");
    valWave = document.getElementById("val-wave");
    valPathogens = document.getElementById("val-pathogens");
    tempReadout = document.getElementById("temp-readout");
    zoneBadge = document.getElementById("zone-badge");
    targetReadout = document.getElementById("target-readout");
    thermoRailWrap = document.getElementById("thermo-rail-wrap");
    thermoActualFill = document.getElementById("thermo-actual-fill");
    thermoKnob = document.getElementById("thermo-knob");
    controlHint = document.getElementById("control-hint");
    btnFeverBreak = document.getElementById("btn-fever-break");
    btnMute = document.getElementById("btn-mute");
    titleOverlay = document.getElementById("title-overlay");
    btnStart = document.getElementById("btn-start");
    endOverlay = document.getElementById("end-overlay");
    endKicker = document.getElementById("end-kicker");
    endTitle = document.getElementById("end-title");
    endSub = document.getElementById("end-sub");
    endWave = document.getElementById("end-wave");
    endKills = document.getElementById("end-kills");
    endPeak = document.getElementById("end-peak");
    btnEndless = document.getElementById("btn-endless");
    btnRestart = document.getElementById("btn-restart");
    ready = false;
    draggingDial = false;
    callbacks;
    constructor(callbacks) {
      this.callbacks = callbacks;
      this.btnStart.disabled = true;
      this.updateControlCopy();
      this.bindEvents();
    }
    setSceneReady() {
      this.ready = true;
      this.btnStart.disabled = false;
    }
    setMutedLabel(muted) {
      this.btnMute.textContent = muted ? "MUTED" : "SFX ON";
    }
    updateControlCopy() {
      const isCoarse = window.matchMedia("(pointer: coarse)").matches;
      if (isCoarse) {
        this.controlHint.innerHTML = "<strong>Drag Dial</strong>: \xB0C &bull; <strong>Hold Bacteria</strong>: Siphon Energy &bull; <strong>Tap Beads</strong>: Cool";
      } else {
        this.controlHint.innerHTML = "<strong>Dial / W-S / Scroll</strong>: \xB0C &bull; <strong>Hold Bacteria</strong>: Siphon &bull; <strong>Tap Beads</strong>: Cool &bull; <strong>Space</strong>: Break";
      }
    }
    bindEvents() {
      const triggerStart = () => {
        if (!this.ready) return;
        this.callbacks.onStart();
      };
      this.btnStart.addEventListener("click", (e) => {
        e.stopPropagation();
        triggerStart();
      });
      this.titleOverlay.addEventListener("pointerdown", (e) => {
        if (e.target === this.btnStart) return;
        triggerStart();
      });
      this.btnRestart.addEventListener("click", () => this.callbacks.onRestart());
      this.btnEndless.addEventListener("click", () => this.callbacks.onContinueEndless());
      this.btnFeverBreak.addEventListener("click", () => this.callbacks.onFeverBreak());
      this.btnMute.addEventListener("click", () => {
        const muted = this.callbacks.onToggleMute();
        this.setMutedLabel(muted);
      });
      const updateTempFromClientY = (clientY) => {
        const rect = this.thermoRailWrap.getBoundingClientRect();
        const t = clamp(1 - (clientY - rect.top) / Math.max(1, rect.height), 0, 1);
        const rawTemp = THERMAL.MIN_TEMP + t * (THERMAL.MAX_TEMP - THERMAL.MIN_TEMP);
        const snapped = Math.round(rawTemp * 10) / 10;
        this.callbacks.onSetTargetTemp(snapped);
      };
      this.thermoRailWrap.addEventListener("pointerdown", (e) => {
        e.stopPropagation();
        this.draggingDial = true;
        this.thermoRailWrap.setPointerCapture(e.pointerId);
        updateTempFromClientY(e.clientY);
      });
      this.thermoRailWrap.addEventListener("pointermove", (e) => {
        if (!this.draggingDial) return;
        e.stopPropagation();
        updateTempFromClientY(e.clientY);
      });
      const stopDrag = (e) => {
        if (!this.draggingDial) return;
        this.draggingDial = false;
        try {
          this.thermoRailWrap.releasePointerCapture(e.pointerId);
        } catch {
        }
      };
      this.thermoRailWrap.addEventListener("pointerup", stopDrag);
      this.thermoRailWrap.addEventListener("pointercancel", stopDrag);
    }
    render(snap) {
      const isPlaying = snap.screen === "playing";
      this.hudTop.classList.toggle("hud-hidden", !isPlaying);
      this.hudBottom.classList.toggle("hud-hidden", !isPlaying);
      this.thermoDock.classList.toggle("hud-hidden", !isPlaying);
      this.titleOverlay.classList.toggle("hidden", snap.screen !== "title");
      this.endOverlay.classList.toggle("hidden", snap.screen !== "victory" && snap.screen !== "gameover");
      if (snap.screen === "victory" || snap.screen === "gameover") {
        const isWin = snap.screen === "victory";
        this.endKicker.textContent = isWin ? "Homeostasis Restored" : "Thermal Defense Failed";
        this.endTitle.textContent = isWin ? "Infection Cleared" : "System Failure";
        this.endSub.textContent = snap.endReason;
        this.endWave.textContent = String(snap.wave);
        this.endKills.textContent = String(snap.kills);
        this.endPeak.textContent = `${snap.peakTemp.toFixed(1)}\xB0C`;
        this.btnEndless.classList.toggle("hidden", !isWin);
      }
      if (!isPlaying) {
        this.alertBanner.classList.remove("visible");
        return;
      }
      const hyd = Math.round(clamp(snap.hydration, 0, 100));
      const eng = Math.round(clamp(snap.energy, 0, 100));
      this.valHydration.textContent = `${hyd}%`;
      this.barHydration.style.width = `${hyd}%`;
      this.barHydration.style.background = hyd <= 25 ? "linear-gradient(90deg, #ff2e55, #ff6b6b)" : "linear-gradient(90deg, #32c5d2, #5cf2e2)";
      this.valEnergy.textContent = `${eng}%`;
      this.barEnergy.style.width = `${eng}%`;
      this.barEnergy.style.background = snap.metabolicCrash ? "linear-gradient(90deg, #ff2e55, #ff9234)" : "linear-gradient(90deg, #ff8c37, #ffd966)";
      this.valWave.textContent = snap.endless ? `${snap.wave} \u221E` : `${snap.wave} / ${snap.totalWaves}`;
      this.valPathogens.textContent = String(snap.pathogensRemaining);
      this.tempReadout.textContent = `${snap.coreTemp.toFixed(1)}\xB0C`;
      this.targetReadout.textContent = `SET ${snap.targetTemp.toFixed(1)}\xB0`;
      const range = THERMAL.MAX_TEMP - THERMAL.MIN_TEMP;
      const actualNorm = clamp((snap.coreTemp - THERMAL.MIN_TEMP) / range, 0, 1);
      const targetNorm = clamp((snap.targetTemp - THERMAL.MIN_TEMP) / range, 0, 1);
      this.thermoActualFill.style.height = `${Math.max(4, actualNorm * 96)}%`;
      this.thermoKnob.style.bottom = `${targetNorm * 100}%`;
      this.thermoDock.classList.toggle("danger", snap.zone === "hyperthermia");
      if (snap.zone === "hyperthermia") {
        this.zoneBadge.textContent = "HYPERTHERMIA";
        this.zoneBadge.style.background = "rgba(255, 46, 85, 0.28)";
        this.zoneBadge.style.color = "#ff8fa3";
        this.zoneBadge.style.borderColor = "rgba(255, 46, 85, 0.7)";
        this.tempReadout.style.color = "#ff5978";
      } else if (snap.zone === "high") {
        this.zoneBadge.textContent = "HIGH FEVER";
        this.zoneBadge.style.background = "rgba(255, 107, 74, 0.26)";
        this.zoneBadge.style.color = "#ff9c7a";
        this.zoneBadge.style.borderColor = "rgba(255, 107, 74, 0.65)";
        this.tempReadout.style.color = "#ff8552";
      } else if (snap.zone === "optimal") {
        this.zoneBadge.textContent = "FEVER BOOST";
        this.zoneBadge.style.background = "rgba(255, 179, 71, 0.25)";
        this.zoneBadge.style.color = "#ffd97d";
        this.zoneBadge.style.borderColor = "rgba(255, 195, 77, 0.65)";
        this.tempReadout.style.color = "#ffd97d";
      } else {
        this.zoneBadge.textContent = "BASELINE";
        this.zoneBadge.style.background = "rgba(76, 232, 216, 0.18)";
        this.zoneBadge.style.color = "#4ce8d8";
        this.zoneBadge.style.borderColor = "rgba(76, 232, 216, 0.45)";
        this.tempReadout.style.color = "#7cf5ea";
      }
      if (snap.feverBreakActive) {
        this.btnFeverBreak.disabled = true;
        this.btnFeverBreak.textContent = "BREAKING...";
      } else if (snap.feverBreakCooldown > 0.05) {
        this.btnFeverBreak.disabled = true;
        this.btnFeverBreak.textContent = `BREAK ${Math.ceil(snap.feverBreakCooldown)}s`;
      } else if (!snap.feverBreakReady) {
        this.btnFeverBreak.disabled = true;
        this.btnFeverBreak.textContent = "FEVER BREAK (\u226538\xB0)";
      } else {
        this.btnFeverBreak.disabled = false;
        this.btnFeverBreak.textContent = "FEVER BREAK";
      }
      if (snap.alertText) {
        this.alertBanner.textContent = snap.alertText;
        this.alertBanner.classList.add("visible");
        this.alertBanner.classList.toggle("danger", snap.alertTone === "danger");
        this.alertBanner.classList.toggle("cool", snap.alertTone === "cool");
      } else {
        this.alertBanner.classList.remove("visible");
      }
    }
  };

  // src/main.ts
  async function bootstrap() {
    try {
      await document.fonts.ready;
    } catch {
    }
    const sound = new SoundController();
    void sound.init();
    const arenaScene = new ArenaScene();
    const hud = new HudController({
      onStart: () => arenaScene.startNewGame(),
      onRestart: () => arenaScene.startNewGame(),
      onContinueEndless: () => arenaScene.continueEndless(),
      onSetTargetTemp: (t) => arenaScene.setTargetTemp(t, true),
      onFeverBreak: () => arenaScene.triggerFeverBreak(false),
      onToggleMute: () => sound.toggleMute()
    });
    hud.setMutedLabel(sound.isMuted());
    arenaScene.configure(
      sound,
      (snap) => hud.render(snap),
      () => hud.setSceneReady()
    );
    const game = new import_phaser2.default.Game({
      type: import_phaser2.default.AUTO,
      parent: "game-container",
      width: window.innerWidth,
      height: window.innerHeight,
      backgroundColor: "#16060b",
      scale: {
        mode: import_phaser2.default.Scale.RESIZE,
        autoCenter: import_phaser2.default.Scale.NO_CENTER
      },
      render: {
        antialias: true,
        mipmapFilter: "LINEAR_MIPMAP_LINEAR"
      },
      scene: [arenaScene]
    });
    window.addEventListener(
      "wheel",
      (e) => {
        if (arenaScene.screen !== "playing") return;
        e.preventDefault();
        const step = e.deltaY < 0 ? 0.2 : -0.2;
        arenaScene.nudgeTargetTemp(step);
      },
      { passive: false }
    );
    window.addEventListener("keydown", (e) => {
      if (e.key === "m" || e.key === "M") {
        const muted = sound.toggleMute();
        hud.setMutedLabel(muted);
      }
    });
    game.canvas?.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
      arenaScene.paused = true;
    });
    game.canvas?.addEventListener("webglcontextrestored", () => {
      arenaScene.paused = false;
    });
    const handle = {
      get state() {
        return arenaScene.getDebugState();
      },
      sim(seconds) {
        const dt = 1 / 60;
        const steps = Math.max(1, Math.round(seconds / dt));
        for (let i = 0; i < steps; i++) {
          arenaScene.stepSimulation(dt);
        }
      },
      pause() {
        arenaScene.paused = true;
      },
      resume() {
        arenaScene.paused = false;
      },
      setTargetTemp(temp) {
        arenaScene.setTargetTemp(temp, false);
      },
      triggerFeverBreak() {
        return arenaScene.triggerFeverBreak(false);
      }
    };
    window.game = handle;
  }
  void bootstrap();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLTZzY3U0ei9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uL3NyYy9tYWluLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0udHMiLCAiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpby50cyIsICIuLi9zcmMvYXVkaW8udHMiLCAiLi4vc3JjL3NjZW5lcy9BcmVuYVNjZW5lLnRzIiwgIi4uL3NyYy9jb25maWcudHMiLCAiLi4vc3JjL3VpLnRzIl0sCiAgInNvdXJjZXNDb250ZW50IjogWyJtb2R1bGUuZXhwb3J0cyA9IGdsb2JhbFRoaXMuUGhhc2VyO1xuIiwgImltcG9ydCBQaGFzZXIgZnJvbSAncGhhc2VyJztcbmltcG9ydCB7IFNvdW5kQ29udHJvbGxlciB9IGZyb20gJy4vYXVkaW8nO1xuaW1wb3J0IHsgQXJlbmFTY2VuZSB9IGZyb20gJy4vc2NlbmVzL0FyZW5hU2NlbmUnO1xuaW1wb3J0IHsgSHVkQ29udHJvbGxlciB9IGZyb20gJy4vdWknO1xuaW1wb3J0IHR5cGUgeyBHYW1lSGFuZGxlIH0gZnJvbSAnLi90eXBlcyc7XG5cbmFzeW5jIGZ1bmN0aW9uIGJvb3RzdHJhcCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgLy8gRW5zdXJlIG9mZmxpbmUgT0ZMIGZvbnRzIGFyZSBsb2FkZWQgYmVmb3JlIGRyYXdpbmcgY2FudmFzL0hVRCB0ZXh0XG4gIHRyeSB7XG4gICAgYXdhaXQgZG9jdW1lbnQuZm9udHMucmVhZHk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIEZhbGxiYWNrIGdyYWNlZnVsbHkgaWYgZm9udHMgQVBJIHVuYXZhaWxhYmxlXG4gIH1cblxuICBjb25zdCBzb3VuZCA9IG5ldyBTb3VuZENvbnRyb2xsZXIoKTtcbiAgdm9pZCBzb3VuZC5pbml0KCk7XG5cbiAgY29uc3QgYXJlbmFTY2VuZSA9IG5ldyBBcmVuYVNjZW5lKCk7XG5cbiAgY29uc3QgaHVkID0gbmV3IEh1ZENvbnRyb2xsZXIoe1xuICAgIG9uU3RhcnQ6ICgpID0+IGFyZW5hU2NlbmUuc3RhcnROZXdHYW1lKCksXG4gICAgb25SZXN0YXJ0OiAoKSA9PiBhcmVuYVNjZW5lLnN0YXJ0TmV3R2FtZSgpLFxuICAgIG9uQ29udGludWVFbmRsZXNzOiAoKSA9PiBhcmVuYVNjZW5lLmNvbnRpbnVlRW5kbGVzcygpLFxuICAgIG9uU2V0VGFyZ2V0VGVtcDogKHQpID0+IGFyZW5hU2NlbmUuc2V0VGFyZ2V0VGVtcCh0LCB0cnVlKSxcbiAgICBvbkZldmVyQnJlYWs6ICgpID0+IGFyZW5hU2NlbmUudHJpZ2dlckZldmVyQnJlYWsoZmFsc2UpLFxuICAgIG9uVG9nZ2xlTXV0ZTogKCkgPT4gc291bmQudG9nZ2xlTXV0ZSgpLFxuICB9KTtcbiAgaHVkLnNldE11dGVkTGFiZWwoc291bmQuaXNNdXRlZCgpKTtcblxuICBhcmVuYVNjZW5lLmNvbmZpZ3VyZShcbiAgICBzb3VuZCxcbiAgICAoc25hcCkgPT4gaHVkLnJlbmRlcihzbmFwKSxcbiAgICAoKSA9PiBodWQuc2V0U2NlbmVSZWFkeSgpXG4gICk7XG5cbiAgY29uc3QgZ2FtZSA9IG5ldyBQaGFzZXIuR2FtZSh7XG4gICAgdHlwZTogUGhhc2VyLkFVVE8sXG4gICAgcGFyZW50OiAnZ2FtZS1jb250YWluZXInLFxuICAgIHdpZHRoOiB3aW5kb3cuaW5uZXJXaWR0aCxcbiAgICBoZWlnaHQ6IHdpbmRvdy5pbm5lckhlaWdodCxcbiAgICBiYWNrZ3JvdW5kQ29sb3I6ICcjMTYwNjBiJyxcbiAgICBzY2FsZToge1xuICAgICAgbW9kZTogUGhhc2VyLlNjYWxlLlJFU0laRSxcbiAgICAgIGF1dG9DZW50ZXI6IFBoYXNlci5TY2FsZS5OT19DRU5URVIsXG4gICAgfSxcbiAgICByZW5kZXI6IHtcbiAgICAgIGFudGlhbGlhczogdHJ1ZSxcbiAgICAgIG1pcG1hcEZpbHRlcjogJ0xJTkVBUl9NSVBNQVBfTElORUFSJyxcbiAgICB9LFxuICAgIHNjZW5lOiBbYXJlbmFTY2VuZV0sXG4gIH0pO1xuXG4gIC8vIE1vdXNlIHdoZWVsIHRoZXJtb3N0YXQgZGlhbGluZ1xuICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcihcbiAgICAnd2hlZWwnLFxuICAgIChlKSA9PiB7XG4gICAgICBpZiAoYXJlbmFTY2VuZS5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgY29uc3Qgc3RlcCA9IGUuZGVsdGFZIDwgMCA/IDAuMiA6IC0wLjI7XG4gICAgICBhcmVuYVNjZW5lLm51ZGdlVGFyZ2V0VGVtcChzdGVwKTtcbiAgICB9LFxuICAgIHsgcGFzc2l2ZTogZmFsc2UgfVxuICApO1xuXG4gIC8vIFF1aWNrIG11dGUgc2hvcnRjdXQgKE0pXG4gIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgKGUpID0+IHtcbiAgICBpZiAoZS5rZXkgPT09ICdtJyB8fCBlLmtleSA9PT0gJ00nKSB7XG4gICAgICBjb25zdCBtdXRlZCA9IHNvdW5kLnRvZ2dsZU11dGUoKTtcbiAgICAgIGh1ZC5zZXRNdXRlZExhYmVsKG11dGVkKTtcbiAgICB9XG4gIH0pO1xuXG4gIC8vIEhhbmRsZSBXZWJHTCBjb250ZXh0IGxvc3Mgc2FmZWx5XG4gIGdhbWUuY2FudmFzPy5hZGRFdmVudExpc3RlbmVyKCd3ZWJnbGNvbnRleHRsb3N0JywgKGUpID0+IHtcbiAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgYXJlbmFTY2VuZS5wYXVzZWQgPSB0cnVlO1xuICB9KTtcbiAgZ2FtZS5jYW52YXM/LmFkZEV2ZW50TGlzdGVuZXIoJ3dlYmdsY29udGV4dHJlc3RvcmVkJywgKCkgPT4ge1xuICAgIGFyZW5hU2NlbmUucGF1c2VkID0gZmFsc2U7XG4gIH0pO1xuXG4gIC8vIERldGVybWluaXN0aWMgd2luZG93LmdhbWUgaGFuZGxlIGZvciBwZi1pbnNwZWN0IGFuZCBwZi1wbGF5dGVzdFxuICBjb25zdCBoYW5kbGU6IEdhbWVIYW5kbGUgPSB7XG4gICAgZ2V0IHN0YXRlKCkge1xuICAgICAgcmV0dXJuIGFyZW5hU2NlbmUuZ2V0RGVidWdTdGF0ZSgpO1xuICAgIH0sXG4gICAgc2ltKHNlY29uZHM6IG51bWJlcikge1xuICAgICAgY29uc3QgZHQgPSAxIC8gNjA7XG4gICAgICBjb25zdCBzdGVwcyA9IE1hdGgubWF4KDEsIE1hdGgucm91bmQoc2Vjb25kcyAvIGR0KSk7XG4gICAgICBmb3IgKGxldCBpID0gMDsgaSA8IHN0ZXBzOyBpKyspIHtcbiAgICAgICAgYXJlbmFTY2VuZS5zdGVwU2ltdWxhdGlvbihkdCk7XG4gICAgICB9XG4gICAgfSxcbiAgICBwYXVzZSgpIHtcbiAgICAgIGFyZW5hU2NlbmUucGF1c2VkID0gdHJ1ZTtcbiAgICB9LFxuICAgIHJlc3VtZSgpIHtcbiAgICAgIGFyZW5hU2NlbmUucGF1c2VkID0gZmFsc2U7XG4gICAgfSxcbiAgICBzZXRUYXJnZXRUZW1wKHRlbXA6IG51bWJlcikge1xuICAgICAgYXJlbmFTY2VuZS5zZXRUYXJnZXRUZW1wKHRlbXAsIGZhbHNlKTtcbiAgICB9LFxuICAgIHRyaWdnZXJGZXZlckJyZWFrKCkge1xuICAgICAgcmV0dXJuIGFyZW5hU2NlbmUudHJpZ2dlckZldmVyQnJlYWsoZmFsc2UpO1xuICAgIH0sXG4gIH07XG5cbiAgd2luZG93LmdhbWUgPSBoYW5kbGU7XG59XG5cbnZvaWQgYm9vdHN0cmFwKCk7XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IFBsYXRmb3JtIHN0b3JhZ2UsIGF1dG8tc2F2ZSwgYW5kIHRvdWNoLWdhbWVwYWQgaGVscGVycyBmb3JcbiAqIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIFdyYXBzIGB3aW5kb3cucGlsbG93Zm9ydD8uc3RvcmFnZWAgKHdpdGggYSBzYWZlIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrIGZvclxuICogbG9jYWwgcGxheXRlc3RzIGFuZCBzdGFuZGFsb25lIHByZXZpZXdzKSBhbmQgYHdpbmRvdy5waWxsb3dmb3J0Py5nYW1lcGFkYFxuICogc28gZ2FtZXMgZG8gbm90IG5lZWQgdG8gcmUtaW1wbGVtZW50IHBlcnNpc3RlbmNlIHBsdW1iaW5nIG9yIHJlYWQgU0RLIGAuZC50c2BcbiAqIGZpbGVzIG9uIGV2ZXJ5IGJ1aWxkLlxuICovXG5cbi8qKiBBIHRvdWNoLWdhbWVwYWQgYnV0dG9uIHNwZWMgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCB0eXBlIEdhbWVwYWRCdXR0b24gPSB0cnVlIHwgc3RyaW5nIHwge2xhYmVsOiBzdHJpbmc7IGtleTogc3RyaW5nfTtcblxuLyoqIFRvdWNoLWdhbWVwYWQgY29udHJvbCBsYXlvdXQgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgR2FtZXBhZENvbnRyb2xzIHtcbiAgZHBhZD86IHRydWUgfCAnYXJyb3dzJyB8ICd3YXNkJztcbiAgYT86IEdhbWVwYWRCdXR0b247XG4gIGI/OiBHYW1lcGFkQnV0dG9uO1xuICB4PzogR2FtZXBhZEJ1dHRvbjtcbiAgeT86IEdhbWVwYWRCdXR0b247XG4gIGxvb2s/OiAoZHg6IG51bWJlciwgZHk6IG51bWJlcikgPT4gdm9pZDtcbiAgem9vbT86IHRydWU7XG59XG5cbi8qKiBPcHRpb25zIGZvciByZWdpc3RlckF1dG9TYXZlKCksIG1hdGNoaW5nIGBwaWxsb3dmb3J0L3N0b3JhZ2UuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1dG9TYXZlT3B0aW9ucyB7XG4gIC8qKiBQZXJpb2RpYyBzYXZlIGludGVydmFsIGluIG1zIChkZWZhdWx0IDEwMDAwLCBtaW4gMTAwMDsgMCBkaXNhYmxlcykuICovXG4gIGludGVydmFsTXM/OiBudW1iZXI7XG4gIC8qKiBXaGVuIHNldCwgcGVyc2lzdHMgdGhlIGNhbGxiYWNrJ3MgcmV0dXJuIHZhbHVlIHVuZGVyIHRoaXMgc2luZ2xlIGtleS4gKi9cbiAga2V5Pzogc3RyaW5nO1xufVxuXG4vKiogQ2FsbGJhY2sgcGFzc2VkIHRvIHJlZ2lzdGVyQXV0b1NhdmUoKS4gKi9cbmV4cG9ydCB0eXBlIEF1dG9TYXZlQ2FsbGJhY2sgPSAoXG4gIHJlYXNvbjogc3RyaW5nLFxuKSA9PlxuICB8IFJlY29yZDxzdHJpbmcsIHVua25vd24+XG4gIHwgdW5rbm93blxuICB8IHZvaWRcbiAgfCBQcm9taXNlPFJlY29yZDxzdHJpbmcsIHVua25vd24+IHwgdW5rbm93biB8IHZvaWQ+O1xuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydFN0b3JhZ2Uge1xuICBnZXQ8VCA9IHVua25vd24+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU/OiBUKTogUHJvbWlzZTxUIHwgbnVsbD47XG4gIHNldDxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+O1xuICBkZWxldGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+O1xuICBvbkF1dG9TYXZlKGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLCBvcHRpb25zPzogQXV0b1NhdmVPcHRpb25zKTogKCkgPT4gdm9pZDtcbn1cblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRHbG9iYWwge1xuICBzdG9yYWdlPzogUGlsbG93Zm9ydFN0b3JhZ2U7XG4gIGdhbWVwYWQ/OiB7XG4gICAgc2V0Q29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkO1xuICB9O1xufVxuXG4vKipcbiAqIE1heCB0aW1lIChtcykgdG8gd2FpdCBmb3IgdGhlIHBhcmVudC1mcmFtZSBzdG9yYWdlIGJyaWRnZSBiZWZvcmUgZmFsbGluZyBiYWNrXG4gKiB0byBgbG9jYWxTdG9yYWdlYC4gUHJldmVudHMgMTVzIGZyZWV6ZXMgd2hlbiBhIGdhbWUgaXMgZW1iZWRkZWQgaW4gYW4gaWZyYW1lXG4gKiB3aXRob3V0IFBpbGxvd2ZvcnQncyBzdG9yYWdlIGhvc3QgKGUuZy4gWmlwbGluZSBTeFMgb3IgQ3Jvd2RQaXgpLlxuICovXG5jb25zdCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyA9IDIwMDA7XG5cbi8qKiBTdG9yYWdlIGluc3RhbmNlcyB0aGF0IHRpbWVkIG91dCB3aXRoIG5vIGhvc3QgcmVzcG9uZGVyIChjaXJjdWl0IGJyZWFrZXIpLiAqL1xuY29uc3QgdGltZWRPdXRTdG9yYWdlcyA9IG5ldyBXZWFrU2V0PFBpbGxvd2ZvcnRTdG9yYWdlPigpO1xuXG5mdW5jdGlvbiBnZXRQaWxsb3dmb3J0KCk6IFBpbGxvd2ZvcnRHbG9iYWwgfCB1bmRlZmluZWQge1xuICByZXR1cm4gKGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfSkucGlsbG93Zm9ydDtcbn1cblxuZnVuY3Rpb24gY2FsbEhvc3RTdG9yYWdlPFQ+KFxuICBzdG9yYWdlOiBQaWxsb3dmb3J0U3RvcmFnZSxcbiAgZm46ICgpID0+IFByb21pc2U8VD4sXG4pOiBQcm9taXNlPFQ+IHtcbiAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIFByb21pc2UucmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgfVxuICByZXR1cm4gbmV3IFByb21pc2U8VD4oKHJlc29sdmUsIHJlamVjdCkgPT4ge1xuICAgIGxldCBzZXR0bGVkID0gZmFsc2U7XG4gICAgY29uc3QgdGltZXIgPSBzZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgIGlmIChzZXR0bGVkKSByZXR1cm47XG4gICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgIHRpbWVkT3V0U3RvcmFnZXMuYWRkKHN0b3JhZ2UpO1xuICAgICAgY29uc29sZS53YXJuKFxuICAgICAgICAnW3dlYi1raXRdIGhvc3Qgc3RvcmFnZSB0aW1lZCBvdXQ7IGZhbGxpbmcgYmFjayB0byBsb2NhbFN0b3JhZ2UgZm9yIHRoaXMgc2Vzc2lvbi4nLFxuICAgICAgKTtcbiAgICAgIHJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gICAgfSwgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMpO1xuXG4gICAgUHJvbWlzZS5yZXNvbHZlKClcbiAgICAgIC50aGVuKGZuKVxuICAgICAgLnRoZW4oXG4gICAgICAgICh2YWx1ZSkgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlc29sdmUodmFsdWUpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICAgKGVycikgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlamVjdChlcnIpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICk7XG4gIH0pO1xufVxuXG5mdW5jdGlvbiByZWFkTG9jYWxTdG9yYWdlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBUIHtcbiAgdHJ5IHtcbiAgICBjb25zdCByYXcgPSBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uZ2V0SXRlbShrZXkpO1xuICAgIGlmIChyYXcgPT09IG51bGwgfHwgcmF3ID09PSB1bmRlZmluZWQpIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gICAgcmV0dXJuIEpTT04ucGFyc2UocmF3KSBhcyBUO1xuICB9IGNhdGNoIHtcbiAgICByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICB9XG59XG5cbmZ1bmN0aW9uIHdyaXRlTG9jYWxTdG9yYWdlKGtleTogc3RyaW5nLCB2YWx1ZTogdW5rbm93bik6IHZvaWQge1xuICB0cnkge1xuICAgIGlmICh2YWx1ZSA9PT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCBzZXJpYWxpemVkID0gSlNPTi5zdHJpbmdpZnkodmFsdWUpO1xuICAgIGlmIChzZXJpYWxpemVkICE9PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5zZXRJdGVtKGtleSwgc2VyaWFsaXplZCk7XG4gICAgfVxuICB9IGNhdGNoIHtcbiAgICAvLyBPcGFxdWUgYmxvYjogaWZyYW1lcyBhbmQgcXVvdGEgZXJyb3JzIHRocm93OyBpZ25vcmUgc2FmZWx5LlxuICB9XG59XG5cbi8qKlxuICogUmVhZHMgcGVyc2lzdGVkIEpTT04gZm9yIGBrZXlgLCBmYWxsaW5nIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAgYW5kIHRoZW5cbiAqIGBkZWZhdWx0VmFsdWVgIHdoZW4gbWlzc2luZyBvciB1bnJlYWRhYmxlLlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gbG9hZFN0YXRlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmdldCkge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCB2YWx1ZSA9IGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PlxuICAgICAgICBzdG9yYWdlLmdldDxUPihrZXksIGRlZmF1bHRWYWx1ZSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHZhbHVlID09PSBudWxsIHx8IHZhbHVlID09PSB1bmRlZmluZWQgPyBkZWZhdWx0VmFsdWUgOiB2YWx1ZTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHJldHVybiByZWFkTG9jYWxTdG9yYWdlKGtleSwgZGVmYXVsdFZhbHVlKTtcbn1cblxuLyoqXG4gKiBQZXJzaXN0cyBKU09OLXNlcmlhbGl6YWJsZSBgdmFsdWVgIHVuZGVyIGBrZXlgIHZpYSBwbGF0Zm9ybSBzdG9yYWdlLCBmYWxsaW5nXG4gKiBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgLiBOZXZlciB0aHJvd3Mgb24gc3RvcmFnZSB1bmF2YWlsYWJpbGl0eS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHNhdmVTdGF0ZTxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LnNldCkge1xuICAgIHRyeSB7XG4gICAgICByZXR1cm4gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2Uuc2V0KGtleSwgdmFsdWUpKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHdyaXRlTG9jYWxTdG9yYWdlKGtleSwgdmFsdWUpO1xuICByZXR1cm4gdmFsdWU7XG59XG5cbi8qKiBEZWxldGVzIGBrZXlgIGZyb20gcGxhdGZvcm0gc3RvcmFnZSAob3IgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2spLiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGRlbGV0ZVN0YXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5kZWxldGUpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2UuZGVsZXRlKGtleSkpO1xuICAgICAgcmV0dXJuO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgdHJ5IHtcbiAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaW4gb3BhcXVlIGlmcmFtZXMuXG4gIH1cbn1cblxuZnVuY3Rpb24gbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogdm9pZCB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICB3cml0ZUxvY2FsU3RvcmFnZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgZm9yIChjb25zdCBbaywgdl0gb2YgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPikpIHtcbiAgICAgIGlmICh2ICE9PSB1bmRlZmluZWQpIHdyaXRlTG9jYWxTdG9yYWdlKGssIHYpO1xuICAgIH1cbiAgfVxufVxuXG5hc3luYyBmdW5jdGlvbiBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IFByb21pc2U8dm9pZD4ge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgYXdhaXQgc2F2ZVN0YXRlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pXG4gICAgICAgIC5maWx0ZXIoKFssIHZdKSA9PiB2ICE9PSB1bmRlZmluZWQpXG4gICAgICAgIC5tYXAoKFtrLCB2XSkgPT4gc2F2ZVN0YXRlKGssIHYpKSxcbiAgICApO1xuICB9XG59XG5cbi8qKlxuICogUmVnaXN0ZXJzIGFuIGF1dG8tc2F2ZSBjYWxsYmFjayB1c2luZyBgcGlsbG93Zm9ydC5zdG9yYWdlLm9uQXV0b1NhdmVgIHdoZW5cbiAqIGF2YWlsYWJsZSwgb3IgZmFsbHMgYmFjayB0byBgdmlzaWJpbGl0eWNoYW5nZWAsIGBwYWdlaGlkZWAsIGFuZCBhIHBlcmlvZGljXG4gKiB0aW1lciB3cml0aW5nIHRocm91Z2ggYHNhdmVTdGF0ZWAuIFJldHVybnMgYHVuc3Vic2NyaWJlKClgLlxuICovXG5leHBvcnQgZnVuY3Rpb24gcmVnaXN0ZXJBdXRvU2F2ZShcbiAgY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyA9IHt9LFxuKTogKCkgPT4gdm9pZCB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5vbkF1dG9TYXZlICYmICF0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBzdG9yYWdlLm9uQXV0b1NhdmUoYXN5bmMgKHJlYXNvbikgPT4ge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgICAgICByZXR1cm4gdW5kZWZpbmVkO1xuICAgICAgfVxuICAgICAgLy8gTWlycm9yIHRvIGxvY2FsU3RvcmFnZSAoY2F1Z2h0IG5vLW9wIGluIHJlYWwgUGlsbG93Zm9ydCBnYW1lIGlmcmFtZXMpXG4gICAgICAvLyBzbyBob3N0bGVzcyBpZnJhbWVzIHN0aWxsIHBlcnNpc3QgaWYgbm8gZWFybGllciByZWFkIHRpbWVkIG91dCwgd2hpbGVcbiAgICAgIC8vIHJldHVybmluZyBgZGF0YWAgcHJlc2VydmVzIHN0b3JhZ2UuanMncyBzZXRCYXRjaCArIGZsdXNoSW1tZWRpYXRlLlxuICAgICAgbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShkYXRhLCBvcHRpb25zKTtcbiAgICAgIHJldHVybiBkYXRhO1xuICAgIH0sIG9wdGlvbnMpO1xuICB9XG5cbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGNvbnN0IHJ1biA9IGFzeW5jIChyZWFzb246IHN0cmluZykgPT4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIHRyeSB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICB9IGNhdGNoIChlcnJvcikge1xuICAgICAgY29uc29sZS5lcnJvcignW3dlYi1raXRdIGF1dG8tc2F2ZTonLCBlcnJvcik7XG4gICAgfVxuICB9O1xuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCBsaXN0ZW5lck9wdHMgPSB7c2lnbmFsOiBhYm9ydC5zaWduYWx9O1xuICBjb25zdCBkb2MgPSAoZ2xvYmFsVGhpcyBhcyB7ZG9jdW1lbnQ/OiBEb2N1bWVudH0pLmRvY3VtZW50O1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBkb2M/LmFkZEV2ZW50TGlzdGVuZXIoXG4gICAgJ3Zpc2liaWxpdHljaGFuZ2UnLFxuICAgICgpID0+IHtcbiAgICAgIGlmIChkb2M/LnZpc2liaWxpdHlTdGF0ZSA9PT0gJ2hpZGRlbicpIHZvaWQgcnVuKCd2aXNpYmlsaXR5Y2hhbmdlJyk7XG4gICAgfSxcbiAgICBsaXN0ZW5lck9wdHMsXG4gICk7XG4gIHdpbj8uYWRkRXZlbnRMaXN0ZW5lcigncGFnZWhpZGUnLCAoKSA9PiB2b2lkIHJ1bigncGFnZWhpZGUnKSwgbGlzdGVuZXJPcHRzKTtcblxuICBjb25zdCByYXdJbnRlcnZhbCA9IG9wdGlvbnMuaW50ZXJ2YWxNcyA/PyAxMDAwMDtcbiAgbGV0IHRpbWVyOiBSZXR1cm5UeXBlPHR5cGVvZiBzZXRJbnRlcnZhbD4gfCBudWxsID0gbnVsbDtcbiAgaWYgKE51bWJlci5pc0Zpbml0ZShyYXdJbnRlcnZhbCkgJiYgcmF3SW50ZXJ2YWwgPiAwKSB7XG4gICAgY29uc3QgY2xhbXBlZE1zID0gTWF0aC5tYXgoMTAwMCwgcmF3SW50ZXJ2YWwpO1xuICAgIHRpbWVyID0gc2V0SW50ZXJ2YWwoKCkgPT4gdm9pZCBydW4oJ2ludGVydmFsJyksIGNsYW1wZWRNcyk7XG4gIH1cblxuICByZXR1cm4gKCkgPT4ge1xuICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICBhYm9ydC5hYm9ydCgpO1xuICAgIGlmICh0aW1lciAhPT0gbnVsbCkgY2xlYXJJbnRlcnZhbCh0aW1lcik7XG4gIH07XG59XG5cbi8qKlxuICogU2hvd3Mgb3IgdXBkYXRlcyB0b3VjaCBjb250cm9scyBvbiBwaG9uZXMsIG9yIGhpZGVzIHRoZW0gd2hlbiBgbnVsbGAuXG4gKiBTYWZlIG5vLW9wIHdoZW4gdGhlIHRvdWNoLWdhbWVwYWQgc2NyaXB0IGlzIG5vdCBsb2FkZWQuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBzZXRUb3VjaENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgKFxuICAgICAgZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9XG4gICAgKS5waWxsb3dmb3J0Py5nYW1lcGFkPy5zZXRDb250cm9scyhjb250cm9scyk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpZiB0b3VjaC1nYW1lcGFkIGhvc3Qgc2NyaXB0IGlzIHVuYXZhaWxhYmxlLlxuICB9XG59XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IEVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gcGx1bWJpbmcgZm9yIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIEhhbmRsZXMgZmlyc3QtZ2VzdHVyZSBBdWRpb0NvbnRleHQgdW5sb2NrLCBpZnJhbWUtc2FmZSBgZmV0Y2goc3RyaW5nKWAgYXVkaW9cbiAqIGxvYWRpbmcsIGxvb3BpbmcgQkdNIHdpdGggY3Jvc3NmYWRlL3N0b3AsIHJhdGUtbGltaXRlZCBvbmUtc2hvdCBTRlgsIHZvbHVtZVxuICogYnVzZXMsIGFuZCBvcHRpb25hbCBtdXRlIHBlcnNpc3RlbmNlLiBDb250YWlucyBubyBwcmVzZXQgc291bmRzOyBleHBvc2VzXG4gKiBgY29udGV4dGAgYW5kIGBzZnhHYWluYC9gYmdtR2FpbmAgc28gZ2FtZXMgd2l0aCBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocyBjYW5cbiAqIGNvbm5lY3QgaW50byB0aGUgc2FtZSB1bmxvY2tlZCwgbXV0ZS1hd2FyZSBidXMuXG4gKi9cblxuaW1wb3J0IHtsb2FkU3RhdGUsIHNhdmVTdGF0ZX0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5cbi8qKiBPcHRpb25zIGZvciBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb09wdGlvbnMge1xuICAvKiogSW5pdGlhbCBCR00gYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuNS4gKi9cbiAgYmdtVm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBTRlggYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuOC4gKi9cbiAgc2Z4Vm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBtdXRlIHN0YXRlIChvdmVycmlkZGVuIGlmIGBtdXRlU3RvcmFnZUtleWAgaGFzIGEgc2F2ZWQgdmFsdWUpLiAqL1xuICBtdXRlZD86IGJvb2xlYW47XG4gIC8qKiBXaGVuIHNldCwgbG9hZHMgYW5kIHBlcnNpc3RzIHRoZSBtdXRlIGJvb2xlYW4gdW5kZXIgdGhpcyBzdG9yYWdlIGtleS4gKi9cbiAgbXV0ZVN0b3JhZ2VLZXk/OiBzdHJpbmc7XG4gIC8qKiBEZWZhdWx0IG1pbmltdW0gbXMgYmV0d2VlbiBpZGVudGljYWwgU0ZYIHBsYXlzLiBEZWZhdWx0IDQwLiAqL1xuICBkZWZhdWx0U2Z4TWluR2FwTXM/OiBudW1iZXI7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHN1cHBseWluZyBhIGZha2UgQXVkaW9Db250ZXh0LiAqL1xuICBjcmVhdGVDb250ZXh0PzogKCkgPT4gQXVkaW9Db250ZXh0O1xuICAvKiogVGVzdCBob29rIGZvciB0aGUgbW9ub3RvbmljIGNsb2NrIChtcykuIERlZmF1bHRzIHRvIGBwZXJmb3JtYW5jZS5ub3dgLiAqL1xuICBub3c/OiAoKSA9PiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5QmdtKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEJnbVBsYXlPcHRpb25zIHtcbiAgbG9vcD86IGJvb2xlYW47XG4gIC8qKiBQZXItdHJhY2sgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBPcHRpb25hbCBmYWRlLWluL291dCBkdXJhdGlvbiBpbiBtcy4gRGVmYXVsdCAwLiAqL1xuICBmYWRlTXM/OiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5U2Z4KCkuICovXG5leHBvcnQgaW50ZXJmYWNlIFNmeFBsYXlPcHRpb25zIHtcbiAgLyoqIFBlci1wbGF5IGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogQmFzZSBwbGF5YmFjayByYXRlLiBEZWZhdWx0IDEuICovXG4gIHJhdGU/OiBudW1iZXI7XG4gIC8qKiBSYW5kb20gXHUwMEIxIHBsYXliYWNrIHJhdGUgc3ByZWFkIChlLmcuIDAuMDggXHUyMTkyIFtyYXRlLTAuMDgsIHJhdGUrMC4wOF0pLiAqL1xuICBqaXR0ZXI/OiBudW1iZXI7XG4gIC8qKiBNaW5pbXVtIG1zIGJldHdlZW4gcGxheXMgb2YgdGhlIHNhbWUga2V5LiBEZWZhdWx0cyB0byBgZGVmYXVsdFNmeE1pbkdhcE1zYC4gKi9cbiAgbWluR2FwTXM/OiBudW1iZXI7XG59XG5cbi8qKiBIYW5kbGUgcmV0dXJuZWQgYnkgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9NYW5hZ2VyIHtcbiAgLyoqIFVubG9ja2VkIEF1ZGlvQ29udGV4dCAobnVsbCBiZWZvcmUgZmlyc3QgdW5sb2NrIG9yIHdoZW4gdW5zdXBwb3J0ZWQpLiAqL1xuICByZWFkb25seSBjb250ZXh0OiBBdWRpb0NvbnRleHQgfCBudWxsO1xuICAvKiogQkdNIGdhaW4gYnVzIGZvciBjdXN0b20gcm91dGluZy4gKi9cbiAgcmVhZG9ubHkgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogU0ZYIGdhaW4gYnVzIGZvciBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocy4gKi9cbiAgcmVhZG9ubHkgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogTGF6aWx5IGNyZWF0ZXMgYW5kIHJlc3VtZXMgdGhlIEF1ZGlvQ29udGV4dDsgc2FmZSB0byBjYWxsIHJlcGVhdGVkbHkuICovXG4gIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+O1xuICAvKiogUHJlbG9hZHMgbmFtZWQgYXVkaW8gVVJMcyBpbiBwYXJhbGxlbDsgbmV2ZXIgcmVqZWN0cyBvbiBtaXNzaW5nIGZpbGVzLiAqL1xuICBsb2FkKFxuICAgIHRyYWNrczogUmVjb3JkPHN0cmluZywgc3RyaW5nIHwgVVJMPixcbiAgKTogUHJvbWlzZTx7bG9hZGVkOiBzdHJpbmdbXTsgZmFpbGVkOiBzdHJpbmdbXX0+O1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBsb29waW5nIEJHTS4gKi9cbiAgcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogQmdtUGxheU9wdGlvbnMpOiB2b2lkO1xuICAvKiogU3RvcHMgYWN0aXZlIEJHTSAod2l0aCBvcHRpb25hbCBmYWRlLW91dCBpbiBtcykuICovXG4gIHN0b3BCZ20oZmFkZU1zPzogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgYSBvbmUtc2hvdCBTRlguICovXG4gIHBsYXlTZngoa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IFNmeFBsYXlPcHRpb25zKTogdm9pZDtcbiAgc2V0TXV0ZWQobXV0ZWQ6IGJvb2xlYW4pOiB2b2lkO1xuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW47XG4gIGlzTXV0ZWQoKTogYm9vbGVhbjtcbiAgc2V0QmdtVm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgc2V0U2Z4Vm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFN0b3BzIGF1ZGlvLCByZW1vdmVzIGdlc3R1cmUgbGlzdGVuZXJzLCBhbmQgY2xvc2VzIHRoZSBBdWRpb0NvbnRleHQuICovXG4gIGRpc3Bvc2UoKTogdm9pZDtcbn1cblxuZnVuY3Rpb24gY2xhbXAwMSh2OiBudW1iZXIpOiBudW1iZXIge1xuICByZXR1cm4gTnVtYmVyLmlzRmluaXRlKHYpID8gTWF0aC5taW4oMSwgTWF0aC5tYXgoMCwgdikpIDogMDtcbn1cblxuYXN5bmMgZnVuY3Rpb24gcmVhZFNhdmVkTXV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8Ym9vbGVhbiB8IG51bGw+IHtcbiAgY29uc3QgdmFsID0gYXdhaXQgbG9hZFN0YXRlPGJvb2xlYW4gfCBudWxsPihrZXksIG51bGwpO1xuICByZXR1cm4gdHlwZW9mIHZhbCA9PT0gJ2Jvb2xlYW4nID8gdmFsIDogbnVsbDtcbn1cblxuZnVuY3Rpb24gd3JpdGVTYXZlZE11dGUoa2V5OiBzdHJpbmcsIG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gIHZvaWQgc2F2ZVN0YXRlKGtleSwgbXV0ZWQpO1xufVxuXG4vKiogQ3JlYXRlcyBhbiBlbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIG1hbmFnZXIgd2l0aCBhdXRvbWF0aWMgZ2VzdHVyZSB1bmxvY2suICovXG5leHBvcnQgZnVuY3Rpb24gY3JlYXRlQXVkaW8ob3B0aW9uczogQXVkaW9PcHRpb25zID0ge30pOiBBdWRpb01hbmFnZXIge1xuICBsZXQgYmdtVm9sdW1lID0gY2xhbXAwMShvcHRpb25zLmJnbVZvbHVtZSA/PyAwLjUpO1xuICBsZXQgc2Z4Vm9sdW1lID0gY2xhbXAwMShvcHRpb25zLnNmeFZvbHVtZSA/PyAwLjgpO1xuICBsZXQgbXV0ZWQgPSBCb29sZWFuKG9wdGlvbnMubXV0ZWQgPz8gZmFsc2UpO1xuICBjb25zdCBtdXRlU3RvcmFnZUtleSA9IG9wdGlvbnMubXV0ZVN0b3JhZ2VLZXk7XG4gIGNvbnN0IGRlZmF1bHRTZnhNaW5HYXBNcyA9IE1hdGgubWF4KDAsIG9wdGlvbnMuZGVmYXVsdFNmeE1pbkdhcE1zID8/IDQwKTtcbiAgY29uc3Qgbm93ID0gb3B0aW9ucy5ub3cgPz8gKCgpID0+IHBlcmZvcm1hbmNlLm5vdygpKTtcblxuICBsZXQgY3R4OiBBdWRpb0NvbnRleHQgfCBudWxsID0gbnVsbDtcbiAgbGV0IG1hc3RlckdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGxldCBtdXRlRXhwbGljaXRseVNldCA9IGZhbHNlO1xuXG4gIGNvbnN0IHJhd0J5dGVzID0gbmV3IE1hcDxzdHJpbmcsIEFycmF5QnVmZmVyPigpO1xuICBjb25zdCBkZWNvZGVkID0gbmV3IE1hcDxzdHJpbmcsIEF1ZGlvQnVmZmVyPigpO1xuICBjb25zdCBwZW5kaW5nTG9hZHMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTx2b2lkPj4oKTtcbiAgY29uc3QgcmVnaXN0ZXJlZEtleXMgPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgY29uc3QgcGVuZGluZ0RlY29kZXMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+PigpO1xuICBjb25zdCBsYXN0U2Z4QXQgPSBuZXcgTWFwPHN0cmluZywgbnVtYmVyPigpO1xuXG4gIGxldCBjdXJyZW50QmdtOiB7XG4gICAga2V5OiBzdHJpbmc7XG4gICAgc291cmNlOiBBdWRpb0J1ZmZlclNvdXJjZU5vZGU7XG4gICAgZ2FpbjogR2Fpbk5vZGU7XG4gIH0gfCBudWxsID0gbnVsbDtcbiAgbGV0IHBlbmRpbmdCZ206IHtrZXk6IHN0cmluZzsgb3B0czogQmdtUGxheU9wdGlvbnN9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBsb2FkaW5nQmdtS2V5OiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdlbmVyYXRpb24gPSAwO1xuXG4gIGlmIChtdXRlU3RvcmFnZUtleSkge1xuICAgIHZvaWQgcmVhZFNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSkudGhlbigoc2F2ZWQpID0+IHtcbiAgICAgIGlmICghZGlzcG9zZWQgJiYgIW11dGVFeHBsaWNpdGx5U2V0ICYmIHNhdmVkICE9PSBudWxsKSB7XG4gICAgICAgIG11dGVkID0gc2F2ZWQ7XG4gICAgICAgIHN5bmNHYWlucygpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gc3luY0dhaW5zKCk6IHZvaWQge1xuICAgIGlmIChtYXN0ZXJHYWluKSBtYXN0ZXJHYWluLmdhaW4udmFsdWUgPSBtdXRlZCA/IDAgOiAxO1xuICAgIGlmIChiZ21HYWluKSBiZ21HYWluLmdhaW4udmFsdWUgPSBiZ21Wb2x1bWU7XG4gICAgaWYgKHNmeEdhaW4pIHNmeEdhaW4uZ2Fpbi52YWx1ZSA9IHNmeFZvbHVtZTtcbiAgfVxuXG4gIGZ1bmN0aW9uIGVuc3VyZUNvbnRleHQoKTogQXVkaW9Db250ZXh0IHwgbnVsbCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBpZiAoY3R4KSByZXR1cm4gY3R4O1xuICAgIGNvbnN0IGN0b3IgPVxuICAgICAgb3B0aW9ucy5jcmVhdGVDb250ZXh0ID8/XG4gICAgICAoKCkgPT4ge1xuICAgICAgICBjb25zdCBBdWRpb0N0eCA9XG4gICAgICAgICAgZ2xvYmFsVGhpcy5BdWRpb0NvbnRleHQgPz9cbiAgICAgICAgICAoZ2xvYmFsVGhpcyBhcyB7d2Via2l0QXVkaW9Db250ZXh0PzogdHlwZW9mIEF1ZGlvQ29udGV4dH0pXG4gICAgICAgICAgICAud2Via2l0QXVkaW9Db250ZXh0O1xuICAgICAgICBpZiAoIUF1ZGlvQ3R4KSB0aHJvdyBuZXcgRXJyb3IoJ0F1ZGlvQ29udGV4dCB1bmF2YWlsYWJsZScpO1xuICAgICAgICByZXR1cm4gbmV3IEF1ZGlvQ3R4KCk7XG4gICAgICB9KTtcbiAgICB0cnkge1xuICAgICAgY3R4ID0gY3RvcigpO1xuICAgICAgbWFzdGVyR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIHNmeEdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgc2Z4R2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgbWFzdGVyR2Fpbi5jb25uZWN0KGN0eC5kZXN0aW5hdGlvbik7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSBjYXRjaCB7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gZmV0Y2hCeXRlcyh1cmw6IHN0cmluZyB8IFVSTCk6IFByb21pc2U8QXJyYXlCdWZmZXIgfCBudWxsPiB7XG4gICAgdHJ5IHtcbiAgICAgIC8vIFBsYWluIHN0cmluZyBmZXRjaCgpIHdvcmtzIGluc2lkZSB0aGUgYmxvYjogcHJldmlldyBpZnJhbWUgYnJpZGdlLlxuICAgICAgY29uc3QgcmVzID0gYXdhaXQgZmV0Y2goU3RyaW5nKHVybCkpO1xuICAgICAgaWYgKCFyZXMub2spIHJldHVybiBudWxsO1xuICAgICAgcmV0dXJuIGF3YWl0IHJlcy5hcnJheUJ1ZmZlcigpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gcmVzb2x2ZUJ1ZmZlcihrZXlPclVybDogc3RyaW5nKTogUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGNvbnN0IGNhY2hlZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoY2FjaGVkKSByZXR1cm4gY2FjaGVkO1xuICAgIGNvbnN0IGluZmxpZ2h0ID0gcGVuZGluZ0RlY29kZXMuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoaW5mbGlnaHQpIHJldHVybiBpbmZsaWdodDtcblxuICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgdHJ5IHtcbiAgICAgICAgY29uc3QgcGVuZGluZ0xvYWQgPSBwZW5kaW5nTG9hZHMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKHBlbmRpbmdMb2FkKSB7XG4gICAgICAgICAgYXdhaXQgcGVuZGluZ0xvYWQ7XG4gICAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBhZnRlckxvYWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgICAgICAgaWYgKGFmdGVyTG9hZCkgcmV0dXJuIGFmdGVyTG9hZDtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuIG51bGw7XG4gICAgICAgIGxldCBieXRlcyA9IHJhd0J5dGVzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmICghYnl0ZXMpIHtcbiAgICAgICAgICBpZiAocmVnaXN0ZXJlZEtleXMuaGFzKGtleU9yVXJsKSkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgZmV0Y2hlZCA9IGF3YWl0IGZldGNoQnl0ZXMoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmICghZmV0Y2hlZCB8fCBkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgYnl0ZXMgPSBmZXRjaGVkO1xuICAgICAgICB9XG4gICAgICAgIC8vIFNsaWNlIHNvIGRlY29kZUF1ZGlvRGF0YSBkZXRhY2hpbmcgdGhlIGJ1ZmZlciBkb2VzIG5vdCBjb3JydXB0IGNhY2hlLlxuICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBhdWRpb0N0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICBkZWNvZGVkLnNldChrZXlPclVybCwgYnVmKTtcbiAgICAgICAgcmV0dXJuIGJ1ZjtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgIH0gZmluYWxseSB7XG4gICAgICAgIHBlbmRpbmdEZWNvZGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICB9XG4gICAgfSkoKTtcbiAgICBwZW5kaW5nRGVjb2Rlcy5zZXQoa2V5T3JVcmwsIHRhc2spO1xuICAgIHJldHVybiB0YXNrO1xuICB9XG5cbiAgZnVuY3Rpb24gc3RvcEJnbShmYWRlTXMgPSAwKTogdm9pZCB7XG4gICAgYmdtR2VuZXJhdGlvbisrO1xuICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgIGlmICghY3VycmVudEJnbSkgcmV0dXJuO1xuICAgIGNvbnN0IGFjdGl2ZSA9IGN1cnJlbnRCZ207XG4gICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgdHJ5IHtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGN0eCAmJiBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uY2FuY2VsU2NoZWR1bGVkVmFsdWVzPy4odCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LihhY3RpdmUuZ2Fpbi5nYWluLnZhbHVlLCB0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCh0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AoKTtcbiAgICAgIH1cbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIFNvdXJjZSBtYXkgYWxyZWFkeSBoYXZlIGVuZGVkLlxuICAgIH1cbiAgfVxuXG4gIGZ1bmN0aW9uIHN0YXJ0QmdtTm93KGtleTogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucywgZ2VuOiBudW1iZXIpOiB2b2lkIHtcbiAgICBsb2FkaW5nQmdtS2V5ID0ga2V5O1xuICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXkpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgaWYgKGdlbiA9PT0gYmdtR2VuZXJhdGlvbiAmJiBsb2FkaW5nQmdtS2V5ID09PSBrZXkpIHtcbiAgICAgICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgICB9XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgZ2VuICE9PSBiZ21HZW5lcmF0aW9uIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhYmdtR2Fpbikge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAoY3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgICBwZW5kaW5nQmdtID0ge2tleSwgb3B0c307XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgY29uc3QgdGFyZ2V0Vm9sID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICBzb3VyY2UubG9vcCA9IG9wdHMubG9vcCA/PyB0cnVlO1xuICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3QoYmdtR2Fpbik7XG4gICAgICBjb25zdCBmYWRlTXMgPSBNYXRoLm1heCgwLCBvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LigwLCB0KTtcbiAgICAgICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKHRhcmdldFZvbCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gdGFyZ2V0Vm9sO1xuICAgICAgfVxuICAgICAgc291cmNlLm9uZW5kZWQgPSAoKSA9PiB7XG4gICAgICAgIGlmIChjdXJyZW50QmdtPy5zb3VyY2UgPT09IHNvdXJjZSkge1xuICAgICAgICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgICAgICB9XG4gICAgICB9O1xuICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICBjdXJyZW50QmdtID0ge2tleSwgc291cmNlLCBnYWlufTtcbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMgPSB7fSk6IHZvaWQge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGlmIChjdXJyZW50QmdtPy5rZXkgPT09IGtleU9yVXJsIHx8IGxvYWRpbmdCZ21LZXkgPT09IGtleU9yVXJsKSByZXR1cm47XG4gICAgc3RvcEJnbShvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICBjb25zdCBnZW4gPSArK2JnbUdlbmVyYXRpb247XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHBlbmRpbmdCZ20gPSB7a2V5OiBrZXlPclVybCwgb3B0c307XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHN0YXJ0QmdtTm93KGtleU9yVXJsLCBvcHRzLCBnZW4pO1xuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gdW5sb2NrKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHgpIHJldHVybjtcbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICB0cnkge1xuICAgICAgICBhd2FpdCBhdWRpb0N0eC5yZXN1bWUoKTtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgfVxuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3J1bm5pbmcnKSB7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgaWYgKHBlbmRpbmdCZ20gJiYgIWRpc3Bvc2VkKSB7XG4gICAgICAgIGNvbnN0IHtrZXksIG9wdHN9ID0gcGVuZGluZ0JnbTtcbiAgICAgICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgICAgIHN0YXJ0QmdtTm93KGtleSwgb3B0cywgYmdtR2VuZXJhdGlvbik7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGlmICh3aW4/LmFkZEV2ZW50TGlzdGVuZXIpIHtcbiAgICBjb25zdCBvbkdlc3R1cmUgPSAoKSA9PiB7XG4gICAgICB2b2lkIHVubG9jaygpO1xuICAgIH07XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gIH1cblxuICByZXR1cm4ge1xuICAgIGdldCBjb250ZXh0KCkge1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9LFxuICAgIGdldCBiZ21HYWluKCkge1xuICAgICAgcmV0dXJuIGJnbUdhaW47XG4gICAgfSxcbiAgICBnZXQgc2Z4R2FpbigpIHtcbiAgICAgIHJldHVybiBzZnhHYWluO1xuICAgIH0sXG4gICAgdW5sb2NrLFxuICAgIGFzeW5jIGxvYWQodHJhY2tzKSB7XG4gICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiB7bG9hZGVkOiBbXSwgZmFpbGVkOiBPYmplY3Qua2V5cyh0cmFja3MpfTtcbiAgICAgIGNvbnN0IGxvYWRlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGNvbnN0IGZhaWxlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgICBPYmplY3QuZW50cmllcyh0cmFja3MpLm1hcCgoW2tleSwgdXJsXSkgPT4ge1xuICAgICAgICAgIHJlZ2lzdGVyZWRLZXlzLmFkZChrZXkpO1xuICAgICAgICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgICAgICAgY29uc3QgYnl0ZXMgPSBhd2FpdCBmZXRjaEJ5dGVzKHVybCk7XG4gICAgICAgICAgICBpZiAoIWJ5dGVzIHx8IGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGlmIChjdHgpIHtcbiAgICAgICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBjdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgICAgICAgICBpZiAoZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIGRlY29kZWQuc2V0KGtleSwgYnVmKTtcbiAgICAgICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfSBjYXRjaCB7XG4gICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHJhd0J5dGVzLnNldChrZXksIGJ5dGVzKTtcbiAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgfSkoKTtcbiAgICAgICAgICBjb25zdCB0cmFja2VkID0gdGFzay5maW5hbGx5KCgpID0+IHtcbiAgICAgICAgICAgIGlmIChwZW5kaW5nTG9hZHMuZ2V0KGtleSkgPT09IHRyYWNrZWQpIHtcbiAgICAgICAgICAgICAgcGVuZGluZ0xvYWRzLmRlbGV0ZShrZXkpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH0pO1xuICAgICAgICAgIHBlbmRpbmdMb2Fkcy5zZXQoa2V5LCB0cmFja2VkKTtcbiAgICAgICAgICByZXR1cm4gdHJhY2tlZDtcbiAgICAgICAgfSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHtsb2FkZWQsIGZhaWxlZH07XG4gICAgfSxcbiAgICBwbGF5QmdtLFxuICAgIHN0b3BCZ20sXG4gICAgcGxheVNmeChrZXlPclVybCwgb3B0cyA9IHt9KSB7XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQpIHJldHVybjtcbiAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcgfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgIGNvbnN0IG1pbkdhcCA9IG9wdHMubWluR2FwTXMgPz8gZGVmYXVsdFNmeE1pbkdhcE1zO1xuICAgICAgY29uc3QgdCA9IG5vdygpO1xuICAgICAgY29uc3QgcHJldiA9IGxhc3RTZnhBdC5nZXQoa2V5T3JVcmwpO1xuICAgICAgaWYgKG1pbkdhcCA+IDAgJiYgcHJldiAhPT0gdW5kZWZpbmVkICYmIHQgLSBwcmV2IDwgbWluR2FwKSByZXR1cm47XG4gICAgICBsYXN0U2Z4QXQuc2V0KGtleU9yVXJsLCB0KTtcblxuICAgICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleU9yVXJsKS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgICBjb25zdCBiYXNlUmF0ZSA9IG9wdHMucmF0ZSA/PyAxO1xuICAgICAgICBjb25zdCBqaXR0ZXIgPSBvcHRzLmppdHRlciA/PyAwO1xuICAgICAgICBpZiAoc291cmNlLnBsYXliYWNrUmF0ZSkge1xuICAgICAgICAgIHNvdXJjZS5wbGF5YmFja1JhdGUudmFsdWUgPVxuICAgICAgICAgICAgaml0dGVyID4gMFxuICAgICAgICAgICAgICA/IE1hdGgubWF4KDAuMjUsIGJhc2VSYXRlICsgKE1hdGgucmFuZG9tKCkgKiAyIC0gMSkgKiBqaXR0ZXIpXG4gICAgICAgICAgICAgIDogYmFzZVJhdGU7XG4gICAgICAgIH1cbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICAgIGdhaW4uY29ubmVjdChzZnhHYWluKTtcbiAgICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICB9KTtcbiAgICB9LFxuICAgIHNldE11dGVkKG5leHQpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gQm9vbGVhbihuZXh0KTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgIH0sXG4gICAgdG9nZ2xlTXV0ZSgpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gIW11dGVkO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgICByZXR1cm4gbXV0ZWQ7XG4gICAgfSxcbiAgICBpc011dGVkOiAoKSA9PiBtdXRlZCxcbiAgICBzZXRCZ21Wb2x1bWUodm9sdW1lKSB7XG4gICAgICBiZ21Wb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIHNldFNmeFZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIHNmeFZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgZGlzcG9zZSgpIHtcbiAgICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICAgIHN0b3BCZ20oKTtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBjb25zdCB0b0Nsb3NlID0gY3R4O1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIG1hc3RlckdhaW4gPSBudWxsO1xuICAgICAgYmdtR2FpbiA9IG51bGw7XG4gICAgICBzZnhHYWluID0gbnVsbDtcbiAgICAgIHZvaWQgdG9DbG9zZT8uY2xvc2U/LigpLmNhdGNoKCgpID0+IHt9KTtcbiAgICB9LFxuICB9O1xufVxuIiwgImltcG9ydCB7IGNyZWF0ZUF1ZGlvLCB0eXBlIEF1ZGlvTWFuYWdlciB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvYXVkaW8nO1xuXG5leHBvcnQgdHlwZSBTZnhLZXkgPVxuICB8ICdkaWFsX2NsaWNrJ1xuICB8ICdpbW11bmVfZGFzaCdcbiAgfCAnYmFjdGVyaWFfcG9wJ1xuICB8ICdzaXBob25fdGljaydcbiAgfCAnc3dlYXRfcG9wJ1xuICB8ICdmZXZlcl9icmVhaydcbiAgfCAnYWxhcm0nXG4gIHwgJ3dhdmVfY2xlYXInXG4gIHwgJ2NyYXNoJ1xuICB8ICdkYW1hZ2UnO1xuXG5leHBvcnQgY2xhc3MgU291bmRDb250cm9sbGVyIHtcbiAgcHJpdmF0ZSBhdWRpbzogQXVkaW9NYW5hZ2VyO1xuICBwcml2YXRlIGxvYWRlZCA9IGZhbHNlO1xuICBwcml2YXRlIGJnbVN0YXJ0ZWQgPSBmYWxzZTtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICB0aGlzLmF1ZGlvID0gY3JlYXRlQXVkaW8oe1xuICAgICAgYmdtVm9sdW1lOiAwLjM0LFxuICAgICAgc2Z4Vm9sdW1lOiAwLjUyLFxuICAgICAgbXV0ZVN0b3JhZ2VLZXk6ICdmZXZlcl9mdWxjcnVtX211dGVkJyxcbiAgICAgIGRlZmF1bHRTZnhNaW5HYXBNczogNTUsXG4gICAgfSk7XG4gIH1cblxuICBhc3luYyBpbml0KCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmICh0aGlzLmxvYWRlZCkgcmV0dXJuO1xuICAgIHRoaXMubG9hZGVkID0gdHJ1ZTtcbiAgICBhd2FpdCB0aGlzLmF1ZGlvLmxvYWQoe1xuICAgICAgYmdtOiAnYXNzZXRzL2F1ZGlvL2JnbV9mZXZlci5tcDMnLFxuICAgICAgZGlhbF9jbGljazogJ2Fzc2V0cy9hdWRpby9zZnhfZGlhbF9jbGljay53YXYnLFxuICAgICAgaW1tdW5lX2Rhc2g6ICdhc3NldHMvYXVkaW8vc2Z4X2ltbXVuZV9kYXNoLndhdicsXG4gICAgICBiYWN0ZXJpYV9wb3A6ICdhc3NldHMvYXVkaW8vc2Z4X2JhY3RlcmlhX3BvcC53YXYnLFxuICAgICAgc2lwaG9uX3RpY2s6ICdhc3NldHMvYXVkaW8vc2Z4X3NpcGhvbl90aWNrLndhdicsXG4gICAgICBzd2VhdF9wb3A6ICdhc3NldHMvYXVkaW8vc2Z4X3N3ZWF0X3BvcC53YXYnLFxuICAgICAgZmV2ZXJfYnJlYWs6ICdhc3NldHMvYXVkaW8vc2Z4X2ZldmVyX2JyZWFrLndhdicsXG4gICAgICBhbGFybTogJ2Fzc2V0cy9hdWRpby9zZnhfYWxhcm0ud2F2JyxcbiAgICAgIHdhdmVfY2xlYXI6ICdhc3NldHMvYXVkaW8vc2Z4X3dhdmVfY2xlYXIud2F2JyxcbiAgICAgIGNyYXNoOiAnYXNzZXRzL2F1ZGlvL3NmeF9jcmFzaC53YXYnLFxuICAgICAgZGFtYWdlOiAnYXNzZXRzL2F1ZGlvL3NmeF9kYW1hZ2Uud2F2JyxcbiAgICB9KTtcbiAgfVxuXG4gIHVubG9ja0FuZFN0YXJ0QmdtKCk6IHZvaWQge1xuICAgIHZvaWQgdGhpcy5hdWRpby51bmxvY2soKTtcbiAgICBpZiAoIXRoaXMuYmdtU3RhcnRlZCkge1xuICAgICAgdGhpcy5iZ21TdGFydGVkID0gdHJ1ZTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUJnbSgnYmdtJywgeyBsb29wOiB0cnVlLCB2b2x1bWU6IDAuMzYsIGZhZGVNczogNjUwIH0pO1xuICAgIH1cbiAgfVxuXG4gIHBsYXkoa2V5OiBTZnhLZXksIG9wdHM/OiB7IHZvbHVtZT86IG51bWJlcjsgcmF0ZT86IG51bWJlcjsgaml0dGVyPzogbnVtYmVyOyBtaW5HYXBNcz86IG51bWJlciB9KTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby5wbGF5U2Z4KGtleSwgb3B0cyk7XG4gIH1cblxuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiB0aGlzLmF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgfVxuXG4gIGlzTXV0ZWQoKTogYm9vbGVhbiB7XG4gICAgcmV0dXJuIHRoaXMuYXVkaW8uaXNNdXRlZCgpO1xuICB9XG59XG4iLCAiaW1wb3J0IFBoYXNlciBmcm9tICdwaGFzZXInO1xuaW1wb3J0IHtcbiAgVEhFUk1BTCxcbiAgVE9UQUxfQ0FNUEFJR05fV0FWRVMsXG4gIGNsYW1wLFxuICBnZXRCYWN0ZXJpYVJlcE11bHQsXG4gIGdldEh5ZHJhdGlvbkRlbHRhLFxuICBnZXRJbW11bmVTcGVlZE11bHQsXG4gIGdldE1ldGFib2xpY0RlbHRhLFxuICBnZXRUaGVybWFsWm9uZSxcbiAgZ2V0V2F2ZURlZixcbn0gZnJvbSAnLi4vY29uZmlnJztcbmltcG9ydCB0eXBlIHsgU291bmRDb250cm9sbGVyIH0gZnJvbSAnLi4vYXVkaW8nO1xuaW1wb3J0IHR5cGUgeyBCYWN0ZXJpYUtpbmQsIEdhbWVTY3JlZW4sIEh1ZFNuYXBzaG90IH0gZnJvbSAnLi4vdHlwZXMnO1xuXG5pbnRlcmZhY2UgSW1tdW5lRW50aXR5IHtcbiAgc3ByaXRlOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHg6IG51bWJlcjtcbiAgeTogbnVtYmVyO1xuICB2eDogbnVtYmVyO1xuICB2eTogbnVtYmVyO1xuICBvcmJpdEFuZ2xlOiBudW1iZXI7XG4gIGF0dGFja0Nvb2xkb3duOiBudW1iZXI7XG4gIGRhc2hUaW1lcjogbnVtYmVyO1xufVxuXG5pbnRlcmZhY2UgQmFjdGVyaWFFbnRpdHkge1xuICBpZDogbnVtYmVyO1xuICBraW5kOiBCYWN0ZXJpYUtpbmQ7XG4gIHNwcml0ZTogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICB4OiBudW1iZXI7XG4gIHk6IG51bWJlcjtcbiAgdng6IG51bWJlcjtcbiAgdnk6IG51bWJlcjtcbiAgaHA6IG51bWJlcjtcbiAgbWF4SHA6IG51bWJlcjtcbiAgcmFkaXVzOiBudW1iZXI7XG4gIHJlcFByb2dyZXNzOiBudW1iZXI7XG4gIHJlcER1cmF0aW9uOiBudW1iZXI7XG4gIHdvYmJsZVBoYXNlOiBudW1iZXI7XG4gIGZsYXNoVGltZXI6IG51bWJlcjtcbiAgc2lwaG9uZWQ6IGJvb2xlYW47XG59XG5cbmludGVyZmFjZSBTd2VhdEJlYWRFbnRpdHkge1xuICBpZDogbnVtYmVyO1xuICBzcHJpdGU6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgeDogbnVtYmVyO1xuICB5OiBudW1iZXI7XG4gIGFnZTogbnVtYmVyO1xuICBtYXhBZ2U6IG51bWJlcjtcbiAgcHVsc2VQaGFzZTogbnVtYmVyO1xufVxuXG5pbnRlcmZhY2UgUGFydGljbGVNb3RlIHtcbiAgeDogbnVtYmVyO1xuICB5OiBudW1iZXI7XG4gIHZ4OiBudW1iZXI7XG4gIHZ5OiBudW1iZXI7XG4gIGxpZmU6IG51bWJlcjtcbiAgbWF4TGlmZTogbnVtYmVyO1xuICBzaXplOiBudW1iZXI7XG4gIGNvbG9yOiBudW1iZXI7XG4gIGFscGhhOiBudW1iZXI7XG59XG5cbmludGVyZmFjZSBGbG9hdGluZ0xhYmVsIHtcbiAgdGV4dDogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHZ5OiBudW1iZXI7XG4gIGxpZmU6IG51bWJlcjtcbiAgbWF4TGlmZTogbnVtYmVyO1xufVxuXG5pbnRlcmZhY2UgU2hvY2t3YXZlUmluZyB7XG4gIHg6IG51bWJlcjtcbiAgeTogbnVtYmVyO1xuICByYWRpdXM6IG51bWJlcjtcbiAgbWF4UmFkaXVzOiBudW1iZXI7XG4gIGNvbG9yOiBudW1iZXI7XG4gIGxpZmU6IG51bWJlcjtcbiAgbWF4TGlmZTogbnVtYmVyO1xufVxuXG5leHBvcnQgY2xhc3MgQXJlbmFTY2VuZSBleHRlbmRzIFBoYXNlci5TY2VuZSB7XG4gIHByaXZhdGUgc2Z4ITogU291bmRDb250cm9sbGVyO1xuICBwcml2YXRlIG9uSHVkVXBkYXRlITogKHNuYXA6IEh1ZFNuYXBzaG90KSA9PiB2b2lkO1xuICBwcml2YXRlIG9uUmVhZHkhOiAoKSA9PiB2b2lkO1xuXG4gIC8vIExheW91dCBtZXRyaWNzXG4gIHByaXZhdGUgdmlld1cgPSAxMjgwO1xuICBwcml2YXRlIHZpZXdIID0gNzIwO1xuICBwcml2YXRlIGN4ID0gNjAwO1xuICBwcml2YXRlIGN5ID0gMzYwO1xuICBwcml2YXRlIGFyZW5hU2NhbGUgPSAxO1xuICBwcml2YXRlIGNvcmVSYWRpdXMgPSA0ODtcblxuICAvLyBWaXN1YWwgbGF5ZXJzXG4gIHByaXZhdGUgYmdJbWFnZSE6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSBjb3JlU3ByaXRlITogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcml2YXRlIGZ4QmFja0dmeCE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBmeEZyb250R2Z4ITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIHZpZ25ldHRlR2Z4ITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuXG4gIC8vIEdhbWUgc3RhdGVcbiAgcHVibGljIHNjcmVlbjogR2FtZVNjcmVlbiA9ICd0aXRsZSc7XG4gIHB1YmxpYyBzY29yZSA9IDA7XG4gIHB1YmxpYyBraWxscyA9IDA7XG4gIHB1YmxpYyB3YXZlID0gMTtcbiAgcHVibGljIGVuZGxlc3MgPSBmYWxzZTtcbiAgcHVibGljIGNvcmVUZW1wOiBudW1iZXIgPSBUSEVSTUFMLkJBU0VfVEVNUDtcbiAgcHVibGljIHRhcmdldFRlbXA6IG51bWJlciA9IFRIRVJNQUwuQkFTRV9URU1QO1xuICBwdWJsaWMgcGVha1RlbXA6IG51bWJlciA9IFRIRVJNQUwuQkFTRV9URU1QO1xuICBwdWJsaWMgZW5lcmd5ID0gMTAwO1xuICBwdWJsaWMgaHlkcmF0aW9uID0gMTAwO1xuICBwdWJsaWMgbWV0YWJvbGljQ3Jhc2ggPSBmYWxzZTtcbiAgcHVibGljIGZldmVyQnJlYWtUaW1lciA9IDA7XG4gIHB1YmxpYyBmZXZlckJyZWFrQ29vbGRvd24gPSAwO1xuICBwdWJsaWMgZW5kUmVhc29uID0gJyc7XG4gIHB1YmxpYyBwYXVzZWQgPSBmYWxzZTtcblxuICAvLyBXYXZlIHNwYXduZXIgc3RhdGVcbiAgcHJpdmF0ZSBzcGF3blF1ZXVlOiBCYWN0ZXJpYUtpbmRbXSA9IFtdO1xuICBwcml2YXRlIHNwYXduVGltZXIgPSAwO1xuICBwcml2YXRlIHdhdmVDbGVhckRlbGF5ID0gMDtcbiAgcHJpdmF0ZSBuZXh0RW50aXR5SWQgPSAxO1xuXG4gIC8vIEVudGl0aWVzXG4gIHByaXZhdGUgaW1tdW5lQ2VsbHM6IEltbXVuZUVudGl0eVtdID0gW107XG4gIHByaXZhdGUgYmFjdGVyaWE6IEJhY3RlcmlhRW50aXR5W10gPSBbXTtcbiAgcHJpdmF0ZSBzd2VhdEJlYWRzOiBTd2VhdEJlYWRFbnRpdHlbXSA9IFtdO1xuICBwcml2YXRlIG1vdGVzOiBQYXJ0aWNsZU1vdGVbXSA9IFtdO1xuICBwcml2YXRlIGFtYmllbnREdXN0OiB7IHg6IG51bWJlcjsgeTogbnVtYmVyOyB2eDogbnVtYmVyOyB2eTogbnVtYmVyOyByOiBudW1iZXI7IGE6IG51bWJlciB9W10gPSBbXTtcbiAgcHJpdmF0ZSBmbG9hdGluZ0xhYmVsczogRmxvYXRpbmdMYWJlbFtdID0gW107XG4gIHByaXZhdGUgc2hvY2t3YXZlczogU2hvY2t3YXZlUmluZ1tdID0gW107XG5cbiAgLy8gSW5wdXQgJiBTaXBob24gc3RhdGVcbiAgcHJpdmF0ZSBwb2ludGVyRG93biA9IGZhbHNlO1xuICBwcml2YXRlIHBvaW50ZXJYID0gMDtcbiAgcHJpdmF0ZSBwb2ludGVyWSA9IDA7XG4gIHByaXZhdGUgc2lwaG9uaW5nQ291bnQgPSAwO1xuICBwcml2YXRlIHNpcGhvblNmeFRpbWVyID0gMDtcbiAgcHJpdmF0ZSBhbGFybVNmeFRpbWVyID0gMDtcbiAgcHJpdmF0ZSBzd2VhdFNwYXduVGltZXIgPSAyLjA7XG4gIHByaXZhdGUgZWxhcHNlZFRpbWUgPSAwO1xuICBwcml2YXRlIGh1ZEVtaXRBY2N1bSA9IDA7XG4gIHByaXZhdGUgYmFubmVyT3ZlcnJpZGVUZXh0ID0gJyc7XG4gIHByaXZhdGUgYmFubmVyT3ZlcnJpZGVUb25lOiAnbm9ybWFsJyB8ICdkYW5nZXInIHwgJ2Nvb2wnID0gJ25vcm1hbCc7XG4gIHByaXZhdGUgYmFubmVyT3ZlcnJpZGVUaW1lciA9IDA7XG5cbiAgLy8gS2V5Ym9hcmQgc3RhdGVcbiAgcHJpdmF0ZSBrZXlzPzoge1xuICAgIHVwOiBQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuS2V5O1xuICAgIGRvd246IFBoYXNlci5JbnB1dC5LZXlib2FyZC5LZXk7XG4gICAgdzogUGhhc2VyLklucHV0LktleWJvYXJkLktleTtcbiAgICBzOiBQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuS2V5O1xuICAgIGE6IFBoYXNlci5JbnB1dC5LZXlib2FyZC5LZXk7XG4gICAgZDogUGhhc2VyLklucHV0LktleWJvYXJkLktleTtcbiAgICBsZWZ0OiBQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuS2V5O1xuICAgIHJpZ2h0OiBQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuS2V5O1xuICAgIHNwYWNlOiBQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuS2V5O1xuICAgIGU6IFBoYXNlci5JbnB1dC5LZXlib2FyZC5LZXk7XG4gIH07XG4gIHByaXZhdGUga2V5RGlhbEFjY3VtID0gMDtcbiAgcHJpdmF0ZSBnYW1lcGFkQnJlYWtMYXRjaCA9IGZhbHNlO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHN1cGVyKHsga2V5OiAnQXJlbmFTY2VuZScgfSk7XG4gIH1cblxuICBjb25maWd1cmUoc2Z4OiBTb3VuZENvbnRyb2xsZXIsIG9uSHVkVXBkYXRlOiAoc25hcDogSHVkU25hcHNob3QpID0+IHZvaWQsIG9uUmVhZHk6ICgpID0+IHZvaWQpOiB2b2lkIHtcbiAgICB0aGlzLnNmeCA9IHNmeDtcbiAgICB0aGlzLm9uSHVkVXBkYXRlID0gb25IdWRVcGRhdGU7XG4gICAgdGhpcy5vblJlYWR5ID0gb25SZWFkeTtcbiAgfVxuXG4gIHByZWxvYWQoKTogdm9pZCB7XG4gICAgdGhpcy5sb2FkLmltYWdlKCd0aXNzdWVfYXJlbmEnLCAnYXNzZXRzL2JhY2tncm91bmRzL3Rpc3N1ZV9hcmVuYS5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2h5cG90aGFsYW11c19ub2RlJywgJ2Fzc2V0cy9zcHJpdGVzL2h5cG90aGFsYW11c19ub2RlLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnaW1tdW5lX2NlbGwnLCAnYXNzZXRzL3Nwcml0ZXMvaW1tdW5lX2NlbGwucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdiYWN0ZXJpYV9jb2NjdXMnLCAnYXNzZXRzL3Nwcml0ZXMvYmFjdGVyaWFfY29jY3VzLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnYmFjdGVyaWFfYmFjaWxsdXMnLCAnYXNzZXRzL3Nwcml0ZXMvYmFjdGVyaWFfYmFjaWxsdXMucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdzd2VhdF9iZWFkJywgJ2Fzc2V0cy9zcHJpdGVzL3N3ZWF0X2JlYWQucG5nJyk7XG4gIH1cblxuICBjcmVhdGUoKTogdm9pZCB7XG4gICAgLy8gUmVzZXQgcGVyLXNjZW5lIGFycmF5cyBjbGVhbmx5XG4gICAgdGhpcy5pbW11bmVDZWxscyA9IFtdO1xuICAgIHRoaXMuYmFjdGVyaWEgPSBbXTtcbiAgICB0aGlzLnN3ZWF0QmVhZHMgPSBbXTtcbiAgICB0aGlzLm1vdGVzID0gW107XG4gICAgdGhpcy5mbG9hdGluZ0xhYmVscyA9IFtdO1xuICAgIHRoaXMuc2hvY2t3YXZlcyA9IFtdO1xuICAgIHRoaXMuYW1iaWVudER1c3QgPSBbXTtcblxuICAgIHRoaXMuYmdJbWFnZSA9IHRoaXMuYWRkLmltYWdlKDAsIDAsICd0aXNzdWVfYXJlbmEnKS5zZXRPcmlnaW4oMC41LCAwLjUpLnNldERlcHRoKDApO1xuICAgIHRoaXMuZnhCYWNrR2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCgyKTtcblxuICAgIHRoaXMuY29yZVNwcml0ZSA9IHRoaXMuYWRkLmltYWdlKDAsIDAsICdoeXBvdGhhbGFtdXNfbm9kZScpLnNldE9yaWdpbigwLjUsIDAuNSkuc2V0RGVwdGgoNCk7XG4gICAgdGhpcy5meEZyb250R2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCgxOCk7XG4gICAgdGhpcy52aWduZXR0ZUdmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoMjIpO1xuXG4gICAgdGhpcy51cGRhdGVMYXlvdXQodGhpcy5zY2FsZS53aWR0aCwgdGhpcy5zY2FsZS5oZWlnaHQpO1xuXG4gICAgLy8gU2VlZCBhbWJpZW50IGJsb29kc3RyZWFtIG1vdGVzXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCAzMjsgaSsrKSB7XG4gICAgICB0aGlzLmFtYmllbnREdXN0LnB1c2goe1xuICAgICAgICB4OiBNYXRoLnJhbmRvbSgpICogdGhpcy52aWV3VyxcbiAgICAgICAgeTogTWF0aC5yYW5kb20oKSAqIHRoaXMudmlld0gsXG4gICAgICAgIHZ4OiAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiAxOCxcbiAgICAgICAgdnk6IChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDE4LFxuICAgICAgICByOiAxLjUgKyBNYXRoLnJhbmRvbSgpICogMi41LFxuICAgICAgICBhOiAwLjE0ICsgTWF0aC5yYW5kb20oKSAqIDAuMjQsXG4gICAgICB9KTtcbiAgICB9XG5cbiAgICAvLyBTcGF3biBpbml0aWFsIG9yYml0aW5nIGltbXVuZSBjZWxscyBmb3IgbGl2ZSB0aXRsZSBiYWNrZ3JvdW5kXG4gICAgdGhpcy5zcGF3bkltbXVuZUNlbGxzKDUpO1xuXG4gICAgLy8gSW5wdXQgbGlzdGVuZXJzXG4gICAgdGhpcy5pbnB1dC5vbigncG9pbnRlcmRvd24nLCB0aGlzLmhhbmRsZVBvaW50ZXJEb3duLCB0aGlzKTtcbiAgICB0aGlzLmlucHV0Lm9uKCdwb2ludGVybW92ZScsIHRoaXMuaGFuZGxlUG9pbnRlck1vdmUsIHRoaXMpO1xuICAgIHRoaXMuaW5wdXQub24oJ3BvaW50ZXJ1cCcsIHRoaXMuaGFuZGxlUG9pbnRlclVwLCB0aGlzKTtcbiAgICB0aGlzLmlucHV0Lm9uKCdwb2ludGVydXBvdXRzaWRlJywgdGhpcy5oYW5kbGVQb2ludGVyVXAsIHRoaXMpO1xuXG4gICAgaWYgKHRoaXMuaW5wdXQua2V5Ym9hcmQpIHtcbiAgICAgIHRoaXMua2V5cyA9IHtcbiAgICAgICAgdXA6IHRoaXMuaW5wdXQua2V5Ym9hcmQuYWRkS2V5KFBoYXNlci5JbnB1dC5LZXlib2FyZC5LZXlDb2Rlcy5VUCksXG4gICAgICAgIGRvd246IHRoaXMuaW5wdXQua2V5Ym9hcmQuYWRkS2V5KFBoYXNlci5JbnB1dC5LZXlib2FyZC5LZXlDb2Rlcy5ET1dOKSxcbiAgICAgICAgdzogdGhpcy5pbnB1dC5rZXlib2FyZC5hZGRLZXkoUGhhc2VyLklucHV0LktleWJvYXJkLktleUNvZGVzLlcpLFxuICAgICAgICBzOiB0aGlzLmlucHV0LmtleWJvYXJkLmFkZEtleShQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuS2V5Q29kZXMuUyksXG4gICAgICAgIGE6IHRoaXMuaW5wdXQua2V5Ym9hcmQuYWRkS2V5KFBoYXNlci5JbnB1dC5LZXlib2FyZC5LZXlDb2Rlcy5BKSxcbiAgICAgICAgZDogdGhpcy5pbnB1dC5rZXlib2FyZC5hZGRLZXkoUGhhc2VyLklucHV0LktleWJvYXJkLktleUNvZGVzLkQpLFxuICAgICAgICBsZWZ0OiB0aGlzLmlucHV0LmtleWJvYXJkLmFkZEtleShQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuS2V5Q29kZXMuTEVGVCksXG4gICAgICAgIHJpZ2h0OiB0aGlzLmlucHV0LmtleWJvYXJkLmFkZEtleShQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuS2V5Q29kZXMuUklHSFQpLFxuICAgICAgICBzcGFjZTogdGhpcy5pbnB1dC5rZXlib2FyZC5hZGRLZXkoUGhhc2VyLklucHV0LktleWJvYXJkLktleUNvZGVzLlNQQUNFKSxcbiAgICAgICAgZTogdGhpcy5pbnB1dC5rZXlib2FyZC5hZGRLZXkoUGhhc2VyLklucHV0LktleWJvYXJkLktleUNvZGVzLkUpLFxuICAgICAgfTtcbiAgICAgIHRoaXMua2V5cy5zcGFjZS5vbignZG93bicsICgpID0+IHtcbiAgICAgICAgaWYgKHRoaXMuc2NyZWVuID09PSAncGxheWluZycpIHRoaXMudHJpZ2dlckZldmVyQnJlYWsoKTtcbiAgICAgIH0pO1xuICAgICAgdGhpcy5rZXlzLmUub24oJ2Rvd24nLCAoKSA9PiB7XG4gICAgICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnKSB0aGlzLnRyaWdnZXJGZXZlckJyZWFrKCk7XG4gICAgICB9KTtcbiAgICB9XG5cbiAgICB0aGlzLnNjYWxlLm9uKCdyZXNpemUnLCB0aGlzLmhhbmRsZVJlc2l6ZSwgdGhpcyk7XG4gICAgdGhpcy5ldmVudHMub25jZSgnc2h1dGRvd24nLCAoKSA9PiB7XG4gICAgICB0aGlzLnNjYWxlLm9mZigncmVzaXplJywgdGhpcy5oYW5kbGVSZXNpemUsIHRoaXMpO1xuICAgICAgdGhpcy5pbnB1dC5vZmYoJ3BvaW50ZXJkb3duJywgdGhpcy5oYW5kbGVQb2ludGVyRG93biwgdGhpcyk7XG4gICAgICB0aGlzLmlucHV0Lm9mZigncG9pbnRlcm1vdmUnLCB0aGlzLmhhbmRsZVBvaW50ZXJNb3ZlLCB0aGlzKTtcbiAgICAgIHRoaXMuaW5wdXQub2ZmKCdwb2ludGVydXAnLCB0aGlzLmhhbmRsZVBvaW50ZXJVcCwgdGhpcyk7XG4gICAgICB0aGlzLmlucHV0Lm9mZigncG9pbnRlcnVwb3V0c2lkZScsIHRoaXMuaGFuZGxlUG9pbnRlclVwLCB0aGlzKTtcbiAgICB9KTtcblxuICAgIHRoaXMuZW1pdEh1ZCgpO1xuICAgIHRoaXMub25SZWFkeSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBoYW5kbGVSZXNpemUoZ2FtZVNpemU6IFBoYXNlci5TdHJ1Y3RzLlNpemUpOiB2b2lkIHtcbiAgICB0aGlzLnVwZGF0ZUxheW91dChnYW1lU2l6ZS53aWR0aCwgZ2FtZVNpemUuaGVpZ2h0KTtcbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlTGF5b3V0KHdpZHRoOiBudW1iZXIsIGhlaWdodDogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy52aWV3VyA9IE1hdGgubWF4KDMyMCwgd2lkdGgpO1xuICAgIHRoaXMudmlld0ggPSBNYXRoLm1heCgyNDAsIGhlaWdodCk7XG4gICAgLy8gT2Zmc2V0IGFyZW5hIGNlbnRlciBzbGlnaHRseSBsZWZ0IGR1cmluZyBwbGF5IHRvIGdpdmUgdGhlIHRoZXJtb3N0YXQgZG9jayBjbGVhbiBicmVhdGhpbmcgcm9vbVxuICAgIGNvbnN0IHJpZ2h0T2Zmc2V0ID0gdGhpcy5zY3JlZW4gPT09ICdwbGF5aW5nJyA/IE1hdGgubWluKDQ2LCB0aGlzLnZpZXdXICogMC4wNDUpIDogMDtcbiAgICB0aGlzLmN4ID0gdGhpcy52aWV3VyAqIDAuNSAtIHJpZ2h0T2Zmc2V0O1xuICAgIHRoaXMuY3kgPSB0aGlzLnZpZXdIICogMC41ICsgODtcblxuICAgIGNvbnN0IG1pbkRpbSA9IE1hdGgubWluKHRoaXMudmlld1csIHRoaXMudmlld0gpO1xuICAgIHRoaXMuYXJlbmFTY2FsZSA9IGNsYW1wKG1pbkRpbSAvIDcyMCwgMC41NCwgMS4xNSk7XG4gICAgdGhpcy5jb3JlUmFkaXVzID0gNDYgKiB0aGlzLmFyZW5hU2NhbGU7XG5cbiAgICBpZiAodGhpcy5iZ0ltYWdlKSB7XG4gICAgICB0aGlzLmJnSW1hZ2Uuc2V0UG9zaXRpb24odGhpcy52aWV3VyAqIDAuNSwgdGhpcy52aWV3SCAqIDAuNSk7XG4gICAgICBjb25zdCBzY2FsZVggPSB0aGlzLnZpZXdXIC8gMjA0ODtcbiAgICAgIGNvbnN0IHNjYWxlWSA9IHRoaXMudmlld0ggLyAxMDI0O1xuICAgICAgdGhpcy5iZ0ltYWdlLnNldFNjYWxlKE1hdGgubWF4KHNjYWxlWCwgc2NhbGVZKSAqIDEuMDQpO1xuICAgIH1cblxuICAgIGlmICh0aGlzLmNvcmVTcHJpdGUpIHtcbiAgICAgIHRoaXMuY29yZVNwcml0ZS5zZXRQb3NpdGlvbih0aGlzLmN4LCB0aGlzLmN5KTtcbiAgICAgIHRoaXMuY29yZVNwcml0ZS5zZXRTY2FsZSgwLjQyICogdGhpcy5hcmVuYVNjYWxlKTtcbiAgICB9XG5cbiAgICBmb3IgKGNvbnN0IGljIG9mIHRoaXMuaW1tdW5lQ2VsbHMpIHtcbiAgICAgIGljLnNwcml0ZS5zZXRTY2FsZSgwLjIgKiB0aGlzLmFyZW5hU2NhbGUpO1xuICAgIH1cbiAgICBmb3IgKGNvbnN0IGIgb2YgdGhpcy5iYWN0ZXJpYSkge1xuICAgICAgY29uc3QgYmFzZVNjYWxlID0gYi5raW5kID09PSAnY29jY3VzJyA/IDAuMjEgOiAwLjI1O1xuICAgICAgYi5zcHJpdGUuc2V0U2NhbGUoYmFzZVNjYWxlICogdGhpcy5hcmVuYVNjYWxlKTtcbiAgICAgIGIucmFkaXVzID0gKGIua2luZCA9PT0gJ2NvY2N1cycgPyAyMyA6IDIyKSAqIHRoaXMuYXJlbmFTY2FsZTtcbiAgICB9XG4gICAgZm9yIChjb25zdCBzYiBvZiB0aGlzLnN3ZWF0QmVhZHMpIHtcbiAgICAgIHNiLnNwcml0ZS5zZXRTY2FsZSgwLjIgKiB0aGlzLmFyZW5hU2NhbGUpO1xuICAgIH1cbiAgfVxuXG4gIHN0YXJ0TmV3R2FtZSgpOiB2b2lkIHtcbiAgICB0aGlzLnNmeC51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgIHRoaXMuY2xlYXJEeW5hbWljRW50aXRpZXMoKTtcblxuICAgIHRoaXMuc2NyZWVuID0gJ3BsYXlpbmcnO1xuICAgIHRoaXMuc2NvcmUgPSAwO1xuICAgIHRoaXMua2lsbHMgPSAwO1xuICAgIHRoaXMud2F2ZSA9IDE7XG4gICAgdGhpcy5lbmRsZXNzID0gZmFsc2U7XG4gICAgdGhpcy5jb3JlVGVtcCA9IFRIRVJNQUwuQkFTRV9URU1QO1xuICAgIHRoaXMudGFyZ2V0VGVtcCA9IFRIRVJNQUwuQkFTRV9URU1QO1xuICAgIHRoaXMucGVha1RlbXAgPSBUSEVSTUFMLkJBU0VfVEVNUDtcbiAgICB0aGlzLmVuZXJneSA9IDEwMDtcbiAgICB0aGlzLmh5ZHJhdGlvbiA9IDEwMDtcbiAgICB0aGlzLm1ldGFib2xpY0NyYXNoID0gZmFsc2U7XG4gICAgdGhpcy5mZXZlckJyZWFrVGltZXIgPSAwO1xuICAgIHRoaXMuZmV2ZXJCcmVha0Nvb2xkb3duID0gMDtcbiAgICB0aGlzLndhdmVDbGVhckRlbGF5ID0gMDtcbiAgICB0aGlzLnN3ZWF0U3Bhd25UaW1lciA9IDIuMDtcbiAgICB0aGlzLnBvaW50ZXJEb3duID0gZmFsc2U7XG4gICAgdGhpcy5zaXBob25pbmdDb3VudCA9IDA7XG4gICAgdGhpcy5lbmRSZWFzb24gPSAnJztcbiAgICB0aGlzLnBhdXNlZCA9IGZhbHNlO1xuXG4gICAgdGhpcy51cGRhdGVMYXlvdXQodGhpcy52aWV3VywgdGhpcy52aWV3SCk7XG4gICAgdGhpcy5zcGF3bkltbXVuZUNlbGxzKDUpO1xuICAgIHRoaXMuYmVnaW5XYXZlKDEpO1xuICAgIHRoaXMuc2hvd0Jhbm5lcignV0FWRSAxIFx1MjAxNCBESUFMIDM4XHUyMDEzMzlcdTAwQjBDIFRPIEJPT1NUIElNTVVOSVRZJywgJ25vcm1hbCcsIDMuMCk7XG4gICAgdGhpcy5lbWl0SHVkKCk7XG4gIH1cblxuICBjb250aW51ZUVuZGxlc3MoKTogdm9pZCB7XG4gICAgdGhpcy5zZngudW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICB0aGlzLnNjcmVlbiA9ICdwbGF5aW5nJztcbiAgICB0aGlzLmVuZGxlc3MgPSB0cnVlO1xuICAgIHRoaXMud2F2ZSArPSAxO1xuICAgIHRoaXMuaHlkcmF0aW9uID0gTWF0aC5taW4oMTAwLCB0aGlzLmh5ZHJhdGlvbiArIDI1KTtcbiAgICB0aGlzLmVuZXJneSA9IE1hdGgubWluKDEwMCwgdGhpcy5lbmVyZ3kgKyAzMCk7XG4gICAgdGhpcy5iZWdpbldhdmUodGhpcy53YXZlKTtcbiAgICB0aGlzLnNob3dCYW5uZXIoYEVORExFU1MgV0FWRSAke3RoaXMud2F2ZX0gSU5DT01JTkdgLCAnbm9ybWFsJywgMi42KTtcbiAgICB0aGlzLmVtaXRIdWQoKTtcbiAgfVxuXG4gIHNldFRhcmdldFRlbXAodGVtcDogbnVtYmVyLCBwbGF5Q2xpY2sgPSB0cnVlKTogdm9pZCB7XG4gICAgY29uc3QgY2xhbXBlZCA9IGNsYW1wKE1hdGgucm91bmQodGVtcCAqIDEwKSAvIDEwLCBUSEVSTUFMLk1JTl9URU1QLCBUSEVSTUFMLk1BWF9URU1QKTtcbiAgICBpZiAoTWF0aC5hYnMoY2xhbXBlZCAtIHRoaXMudGFyZ2V0VGVtcCkgPj0gMC4wNSkge1xuICAgICAgdGhpcy50YXJnZXRUZW1wID0gY2xhbXBlZDtcbiAgICAgIGlmIChwbGF5Q2xpY2sgJiYgdGhpcy5zY3JlZW4gPT09ICdwbGF5aW5nJykge1xuICAgICAgICBjb25zdCBwaXRjaCA9IDAuODUgKyAoKGNsYW1wZWQgLSBUSEVSTUFMLk1JTl9URU1QKSAvIChUSEVSTUFMLk1BWF9URU1QIC0gVEhFUk1BTC5NSU5fVEVNUCkpICogMC40NTtcbiAgICAgICAgdGhpcy5zZngucGxheSgnZGlhbF9jbGljaycsIHsgdm9sdW1lOiAwLjM1LCByYXRlOiBwaXRjaCwgbWluR2FwTXM6IDQ1IH0pO1xuICAgICAgfVxuICAgICAgdGhpcy5lbWl0SHVkKCk7XG4gICAgfVxuICB9XG5cbiAgbnVkZ2VUYXJnZXRUZW1wKGRlbHRhOiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuICAgIHRoaXMuc2V0VGFyZ2V0VGVtcCh0aGlzLnRhcmdldFRlbXAgKyBkZWx0YSwgdHJ1ZSk7XG4gIH1cblxuICB0cmlnZ2VyRmV2ZXJCcmVhayhpc0VtZXJnZW5jeSA9IGZhbHNlKTogYm9vbGVhbiB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybiBmYWxzZTtcbiAgICBpZiAoIWlzRW1lcmdlbmN5KSB7XG4gICAgICBpZiAodGhpcy5mZXZlckJyZWFrVGltZXIgPiAwIHx8IHRoaXMuZmV2ZXJCcmVha0Nvb2xkb3duID4gMCkgcmV0dXJuIGZhbHNlO1xuICAgICAgaWYgKHRoaXMuY29yZVRlbXAgPCBUSEVSTUFMLkZFVkVSX0JSRUFLX01JTl9URU1QKSByZXR1cm4gZmFsc2U7XG4gICAgfVxuXG4gICAgdGhpcy50YXJnZXRUZW1wID0gVEhFUk1BTC5CQVNFX1RFTVA7XG4gICAgdGhpcy5jb3JlVGVtcCA9IE1hdGgubWF4KFRIRVJNQUwuQkFTRV9URU1QLCB0aGlzLmNvcmVUZW1wIC0gMi42KTtcbiAgICB0aGlzLmZldmVyQnJlYWtUaW1lciA9IFRIRVJNQUwuRkVWRVJfQlJFQUtfU1RVTjtcbiAgICB0aGlzLmZldmVyQnJlYWtDb29sZG93biA9IFRIRVJNQUwuRkVWRVJfQlJFQUtfQ09PTERPV047XG4gICAgdGhpcy5tZXRhYm9saWNDcmFzaCA9IGZhbHNlO1xuICAgIHRoaXMuaHlkcmF0aW9uID0gTWF0aC5taW4oMTAwLCB0aGlzLmh5ZHJhdGlvbiArIDEwKTtcblxuICAgIC8vIFB1c2ggYmFjdGVyaWEgb3V0d2FyZCBpbiBhIGNvb2xpbmcgc2hvY2t3YXZlXG4gICAgY29uc3QgcHVzaERpc3QgPSAxMDUgKiB0aGlzLmFyZW5hU2NhbGU7XG4gICAgZm9yIChjb25zdCBiIG9mIHRoaXMuYmFjdGVyaWEpIHtcbiAgICAgIGNvbnN0IGR4ID0gYi54IC0gdGhpcy5jeDtcbiAgICAgIGNvbnN0IGR5ID0gYi55IC0gdGhpcy5jeTtcbiAgICAgIGNvbnN0IGRpc3QgPSBNYXRoLmh5cG90KGR4LCBkeSkgfHwgMTtcbiAgICAgIGIueCArPSAoZHggLyBkaXN0KSAqIHB1c2hEaXN0O1xuICAgICAgYi55ICs9IChkeSAvIGRpc3QpICogcHVzaERpc3Q7XG4gICAgICBiLnJlcFByb2dyZXNzID0gTWF0aC5tYXgoMCwgYi5yZXBQcm9ncmVzcyAtIDAuMjUpO1xuICAgIH1cblxuICAgIHRoaXMuc2hvY2t3YXZlcy5wdXNoKHtcbiAgICAgIHg6IHRoaXMuY3gsXG4gICAgICB5OiB0aGlzLmN5LFxuICAgICAgcmFkaXVzOiB0aGlzLmNvcmVSYWRpdXMgKiAwLjgsXG4gICAgICBtYXhSYWRpdXM6IE1hdGgubWluKHRoaXMudmlld1csIHRoaXMudmlld0gpICogMC41NixcbiAgICAgIGNvbG9yOiAweDRjZThkOCxcbiAgICAgIGxpZmU6IDAuNyxcbiAgICAgIG1heExpZmU6IDAuNyxcbiAgICB9KTtcblxuICAgIHRoaXMuY2FtZXJhcy5tYWluLnNoYWtlKDIyMCwgMC4wMDgpO1xuICAgIHRoaXMuc2Z4LnBsYXkoJ2ZldmVyX2JyZWFrJywgeyB2b2x1bWU6IDAuNzUgfSk7XG4gICAgdGhpcy5zcGF3bkZsb2F0aW5nVGV4dCh0aGlzLmN4LCB0aGlzLmN5IC0gNDUgKiB0aGlzLmFyZW5hU2NhbGUsICdGRVZFUiBCUkVBSyEnLCAnIzdjZjVlYScsIDIwKTtcbiAgICB0aGlzLnNob3dCYW5uZXIoXG4gICAgICBpc0VtZXJnZW5jeVxuICAgICAgICA/ICdFTUVSR0VOQ1kgRkVWRVIgQlJFQUsgXHUyMDE0IElNTVVORSBDRUxMUyBTVFVOTkVEISdcbiAgICAgICAgOiAnRkVWRVIgQlJFQUsgXHUyMDE0IFRFTVAgUExVTU1FVElORywgSU1NVU5JVFkgU1RVTk5FRCcsXG4gICAgICAnY29vbCcsXG4gICAgICAyLjZcbiAgICApO1xuICAgIHRoaXMuZW1pdEh1ZCgpO1xuICAgIHJldHVybiB0cnVlO1xuICB9XG5cbiAgcHJpdmF0ZSBjbGVhckR5bmFtaWNFbnRpdGllcygpOiB2b2lkIHtcbiAgICBmb3IgKGNvbnN0IGljIG9mIHRoaXMuaW1tdW5lQ2VsbHMpIGljLnNwcml0ZS5kZXN0cm95KCk7XG4gICAgZm9yIChjb25zdCBiIG9mIHRoaXMuYmFjdGVyaWEpIGIuc3ByaXRlLmRlc3Ryb3koKTtcbiAgICBmb3IgKGNvbnN0IHNiIG9mIHRoaXMuc3dlYXRCZWFkcykgc2Iuc3ByaXRlLmRlc3Ryb3koKTtcbiAgICBmb3IgKGNvbnN0IGZsIG9mIHRoaXMuZmxvYXRpbmdMYWJlbHMpIGZsLnRleHQuZGVzdHJveSgpO1xuICAgIHRoaXMuaW1tdW5lQ2VsbHMgPSBbXTtcbiAgICB0aGlzLmJhY3RlcmlhID0gW107XG4gICAgdGhpcy5zd2VhdEJlYWRzID0gW107XG4gICAgdGhpcy5tb3RlcyA9IFtdO1xuICAgIHRoaXMuZmxvYXRpbmdMYWJlbHMgPSBbXTtcbiAgICB0aGlzLnNob2Nrd2F2ZXMgPSBbXTtcbiAgfVxuXG4gIHByaXZhdGUgc3Bhd25JbW11bmVDZWxscyhjb3VudDogbnVtYmVyKTogdm9pZCB7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBjb3VudDsgaSsrKSB7XG4gICAgICBjb25zdCBhbmdsZSA9IChNYXRoLlBJICogMiAqICh0aGlzLmltbXVuZUNlbGxzLmxlbmd0aCArIGkpKSAvIE1hdGgubWF4KDUsIHRoaXMuaW1tdW5lQ2VsbHMubGVuZ3RoICsgY291bnQpO1xuICAgICAgY29uc3QgciA9ICg5MCArIChpICUgMikgKiAzMikgKiB0aGlzLmFyZW5hU2NhbGU7XG4gICAgICBjb25zdCB4ID0gdGhpcy5jeCArIE1hdGguY29zKGFuZ2xlKSAqIHI7XG4gICAgICBjb25zdCB5ID0gdGhpcy5jeSArIE1hdGguc2luKGFuZ2xlKSAqIHI7XG4gICAgICBjb25zdCBzcHJpdGUgPSB0aGlzLmFkZC5pbWFnZSh4LCB5LCAnaW1tdW5lX2NlbGwnKS5zZXRPcmlnaW4oMC41LCAwLjUpLnNldERlcHRoKDEwKTtcbiAgICAgIHNwcml0ZS5zZXRTY2FsZSgwLjIgKiB0aGlzLmFyZW5hU2NhbGUpO1xuICAgICAgdGhpcy5pbW11bmVDZWxscy5wdXNoKHtcbiAgICAgICAgc3ByaXRlLFxuICAgICAgICB4LFxuICAgICAgICB5LFxuICAgICAgICB2eDogMCxcbiAgICAgICAgdnk6IDAsXG4gICAgICAgIG9yYml0QW5nbGU6IGFuZ2xlLFxuICAgICAgICBhdHRhY2tDb29sZG93bjogMCxcbiAgICAgICAgZGFzaFRpbWVyOiAwLFxuICAgICAgfSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBiZWdpbldhdmUod2F2ZU51bTogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgZGVmID0gZ2V0V2F2ZURlZih3YXZlTnVtKTtcbiAgICB0aGlzLnNwYXduUXVldWUgPSBbXTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IGRlZi5jb2NjdXNDb3VudDsgaSsrKSB0aGlzLnNwYXduUXVldWUucHVzaCgnY29jY3VzJyk7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBkZWYuYmFjaWxsdXNDb3VudDsgaSsrKSB0aGlzLnNwYXduUXVldWUucHVzaCgnYmFjaWxsdXMnKTtcbiAgICAvLyBJbnRlcmxlYXZlIGNvY2N1cyBhbmQgYmFjaWxsdXMgZGV0ZXJtaW5pc3RpY2FsbHlcbiAgICBmb3IgKGxldCBpID0gdGhpcy5zcGF3blF1ZXVlLmxlbmd0aCAtIDE7IGkgPiAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IGogPSAoaSAqIDcgKyB3YXZlTnVtICogMykgJSAoaSArIDEpO1xuICAgICAgY29uc3QgdG1wID0gdGhpcy5zcGF3blF1ZXVlW2ldO1xuICAgICAgdGhpcy5zcGF3blF1ZXVlW2ldID0gdGhpcy5zcGF3blF1ZXVlW2pdO1xuICAgICAgdGhpcy5zcGF3blF1ZXVlW2pdID0gdG1wO1xuICAgIH1cbiAgICB0aGlzLnNwYXduVGltZXIgPSAwLjU1O1xuICB9XG5cbiAgcHJpdmF0ZSBzcGF3bkJhY3Rlcml1bShraW5kOiBCYWN0ZXJpYUtpbmQsIHg/OiBudW1iZXIsIHk/OiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBkZWYgPSBnZXRXYXZlRGVmKHRoaXMud2F2ZSk7XG4gICAgbGV0IHN4ID0geDtcbiAgICBsZXQgc3kgPSB5O1xuICAgIGlmIChzeCA9PT0gdW5kZWZpbmVkIHx8IHN5ID09PSB1bmRlZmluZWQpIHtcbiAgICAgIGNvbnN0IGFuZ2xlID0gTWF0aC5yYW5kb20oKSAqIE1hdGguUEkgKiAyO1xuICAgICAgY29uc3QgcnggPSAodGhpcy52aWV3VyAqIDAuNDggLSA0NCk7XG4gICAgICBjb25zdCByeSA9ICh0aGlzLnZpZXdIICogMC40NyAtIDI0KTtcbiAgICAgIHN4ID0gY2xhbXAodGhpcy5jeCArIE1hdGguY29zKGFuZ2xlKSAqIHJ4LCAzNiwgdGhpcy52aWV3VyAtIDEyMCk7XG4gICAgICBzeSA9IGNsYW1wKHRoaXMuY3kgKyBNYXRoLnNpbihhbmdsZSkgKiByeSwgNzYsIHRoaXMudmlld0ggLSA0Nik7XG4gICAgfVxuXG4gICAgY29uc3Qga2V5ID0ga2luZCA9PT0gJ2NvY2N1cycgPyAnYmFjdGVyaWFfY29jY3VzJyA6ICdiYWN0ZXJpYV9iYWNpbGx1cyc7XG4gICAgY29uc3Qgc3ByaXRlID0gdGhpcy5hZGQuaW1hZ2Uoc3gsIHN5LCBrZXkpLnNldE9yaWdpbigwLjUsIDAuNSkuc2V0RGVwdGgoOCk7XG4gICAgY29uc3QgYmFzZVNjYWxlID0ga2luZCA9PT0gJ2NvY2N1cycgPyAwLjIxIDogMC4yNTtcbiAgICBzcHJpdGUuc2V0U2NhbGUoYmFzZVNjYWxlICogdGhpcy5hcmVuYVNjYWxlKTtcblxuICAgIGNvbnN0IGJhc2VIcCA9IGtpbmQgPT09ICdjb2NjdXMnID8gNDYgOiA2NDtcbiAgICBjb25zdCBtYXhIcCA9IE1hdGgucm91bmQoYmFzZUhwICogZGVmLmhwU2NhbGUpO1xuXG4gICAgdGhpcy5iYWN0ZXJpYS5wdXNoKHtcbiAgICAgIGlkOiB0aGlzLm5leHRFbnRpdHlJZCsrLFxuICAgICAga2luZCxcbiAgICAgIHNwcml0ZSxcbiAgICAgIHg6IHN4LFxuICAgICAgeTogc3ksXG4gICAgICB2eDogMCxcbiAgICAgIHZ5OiAwLFxuICAgICAgaHA6IG1heEhwLFxuICAgICAgbWF4SHAsXG4gICAgICByYWRpdXM6IChraW5kID09PSAnY29jY3VzJyA/IDIzIDogMjIpICogdGhpcy5hcmVuYVNjYWxlLFxuICAgICAgcmVwUHJvZ3Jlc3M6IE1hdGgucmFuZG9tKCkgKiAwLjIyLFxuICAgICAgcmVwRHVyYXRpb246IGtpbmQgPT09ICdjb2NjdXMnID8gMTEuNSA6IDE0LjUsXG4gICAgICB3b2JibGVQaGFzZTogTWF0aC5yYW5kb20oKSAqIE1hdGguUEkgKiAyLFxuICAgICAgZmxhc2hUaW1lcjogMCxcbiAgICAgIHNpcGhvbmVkOiBmYWxzZSxcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgc3Bhd25Td2VhdEJlYWQoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc3dlYXRCZWFkcy5sZW5ndGggPj0gNikgcmV0dXJuO1xuICAgIC8vIFBsYWNlIGFsb25nIG91dGVyIGVkZ2VzLCBhdm9pZGluZyB0aGUgcmlnaHQgdGhlcm1vc3RhdCBkb2NrIGFuZCB0b3AtbGVmdCBob3N0IG1lbnVcbiAgICBjb25zdCBlZGdlID0gTWF0aC5mbG9vcihNYXRoLnJhbmRvbSgpICogNCk7XG4gICAgbGV0IHggPSAwO1xuICAgIGxldCB5ID0gMDtcbiAgICBjb25zdCBwYWRYID0gNTI7XG4gICAgY29uc3QgcGFkUmlnaHQgPSAxMzI7XG4gICAgY29uc3QgcGFkVG9wID0gOTQ7XG4gICAgY29uc3QgcGFkQm90dG9tID0gODY7XG5cbiAgICBpZiAoZWRnZSA9PT0gMCkge1xuICAgICAgLy8gVG9wIGVkZ2VcbiAgICAgIHggPSBwYWRYICsgTWF0aC5yYW5kb20oKSAqIE1hdGgubWF4KDgwLCB0aGlzLnZpZXdXIC0gcGFkWCAtIHBhZFJpZ2h0KTtcbiAgICAgIHkgPSBwYWRUb3AgKyBNYXRoLnJhbmRvbSgpICogMjQ7XG4gICAgfSBlbHNlIGlmIChlZGdlID09PSAxKSB7XG4gICAgICAvLyBCb3R0b20gZWRnZVxuICAgICAgeCA9IHBhZFggKyBNYXRoLnJhbmRvbSgpICogTWF0aC5tYXgoODAsIHRoaXMudmlld1cgLSBwYWRYIC0gcGFkUmlnaHQpO1xuICAgICAgeSA9IHRoaXMudmlld0ggLSBwYWRCb3R0b20gLSBNYXRoLnJhbmRvbSgpICogMjQ7XG4gICAgfSBlbHNlIGlmIChlZGdlID09PSAyKSB7XG4gICAgICAvLyBMZWZ0IGVkZ2VcbiAgICAgIHggPSBwYWRYICsgTWF0aC5yYW5kb20oKSAqIDI2O1xuICAgICAgeSA9IHBhZFRvcCArIE1hdGgucmFuZG9tKCkgKiBNYXRoLm1heCg4MCwgdGhpcy52aWV3SCAtIHBhZFRvcCAtIHBhZEJvdHRvbSk7XG4gICAgfSBlbHNlIHtcbiAgICAgIC8vIElubmVyLXJpZ2h0IGVkZ2UgKGp1c3QgbGVmdCBvZiB0aGVybW9zdGF0IGRvY2spXG4gICAgICB4ID0gdGhpcy52aWV3VyAtIHBhZFJpZ2h0IC0gTWF0aC5yYW5kb20oKSAqIDI0O1xuICAgICAgeSA9IHBhZFRvcCArIE1hdGgucmFuZG9tKCkgKiBNYXRoLm1heCg4MCwgdGhpcy52aWV3SCAtIHBhZFRvcCAtIHBhZEJvdHRvbSk7XG4gICAgfVxuXG4gICAgY29uc3Qgc3ByaXRlID0gdGhpcy5hZGQuaW1hZ2UoeCwgeSwgJ3N3ZWF0X2JlYWQnKS5zZXRPcmlnaW4oMC41LCAwLjUpLnNldERlcHRoKDE1KTtcbiAgICBzcHJpdGUuc2V0U2NhbGUoMC4yICogdGhpcy5hcmVuYVNjYWxlKTtcbiAgICB0aGlzLnN3ZWF0QmVhZHMucHVzaCh7XG4gICAgICBpZDogdGhpcy5uZXh0RW50aXR5SWQrKyxcbiAgICAgIHNwcml0ZSxcbiAgICAgIHgsXG4gICAgICB5LFxuICAgICAgYWdlOiAwLFxuICAgICAgbWF4QWdlOiA4LjUsXG4gICAgICBwdWxzZVBoYXNlOiBNYXRoLnJhbmRvbSgpICogTWF0aC5QSSAqIDIsXG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIHRyeVBvcFN3ZWF0QmVhZCh4OiBudW1iZXIsIHk6IG51bWJlcik6IGJvb2xlYW4ge1xuICAgIGNvbnN0IGhpdFJhZGl1cyA9IE1hdGgubWF4KDM4LCA0NCAqIHRoaXMuYXJlbmFTY2FsZSk7XG4gICAgZm9yIChsZXQgaSA9IHRoaXMuc3dlYXRCZWFkcy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3Qgc2IgPSB0aGlzLnN3ZWF0QmVhZHNbaV07XG4gICAgICBpZiAoTWF0aC5oeXBvdChzYi54IC0geCwgc2IueSAtIHkpIDw9IGhpdFJhZGl1cykge1xuICAgICAgICBzYi5zcHJpdGUuZGVzdHJveSgpO1xuICAgICAgICB0aGlzLnN3ZWF0QmVhZHMuc3BsaWNlKGksIDEpO1xuXG4gICAgICAgIHRoaXMuY29yZVRlbXAgPSBNYXRoLm1heChUSEVSTUFMLk1JTl9URU1QLCB0aGlzLmNvcmVUZW1wIC0gMC4zOCk7XG4gICAgICAgIGlmICh0aGlzLnRhcmdldFRlbXAgPiAzOS40KSB7XG4gICAgICAgICAgdGhpcy50YXJnZXRUZW1wID0gTWF0aC5tYXgoMzkuMCwgTWF0aC5yb3VuZCgodGhpcy50YXJnZXRUZW1wIC0gMC4yKSAqIDEwKSAvIDEwKTtcbiAgICAgICAgfVxuICAgICAgICB0aGlzLmh5ZHJhdGlvbiA9IE1hdGgubWluKDEwMCwgdGhpcy5oeWRyYXRpb24gKyA1LjUpO1xuICAgICAgICB0aGlzLmVuZXJneSA9IE1hdGgubWluKDEwMCwgdGhpcy5lbmVyZ3kgKyA1KTtcbiAgICAgICAgdGhpcy5zY29yZSArPSAyNTtcblxuICAgICAgICB0aGlzLnNmeC5wbGF5KCdzd2VhdF9wb3AnLCB7IHZvbHVtZTogMC42NSwgaml0dGVyOiAwLjA4IH0pO1xuICAgICAgICB0aGlzLnNwYXduQnVyc3Qoc2IueCwgc2IueSwgMHg0Y2U4ZDgsIDgpO1xuICAgICAgICB0aGlzLnNwYXduQnVyc3Qoc2IueCwgc2IueSwgMHhmZmIzNDcsIDUpO1xuICAgICAgICB0aGlzLnNwYXduRmxvYXRpbmdUZXh0KHNiLngsIHNiLnkgLSAxMiwgJy0wLjRcdTAwQjBDICArNSBIWUQnLCAnIzdjZjVlYScsIDE0KTtcbiAgICAgICAgdGhpcy5zaG9ja3dhdmVzLnB1c2goe1xuICAgICAgICAgIHg6IHNiLngsXG4gICAgICAgICAgeTogc2IueSxcbiAgICAgICAgICByYWRpdXM6IDEwLFxuICAgICAgICAgIG1heFJhZGl1czogNTIgKiB0aGlzLmFyZW5hU2NhbGUsXG4gICAgICAgICAgY29sb3I6IDB4ZmZiMzQ3LFxuICAgICAgICAgIGxpZmU6IDAuMzUsXG4gICAgICAgICAgbWF4TGlmZTogMC4zNSxcbiAgICAgICAgfSk7XG4gICAgICAgIHJldHVybiB0cnVlO1xuICAgICAgfVxuICAgIH1cbiAgICByZXR1cm4gZmFsc2U7XG4gIH1cblxuICBwcml2YXRlIGhhbmRsZVBvaW50ZXJEb3duKHBvaW50ZXI6IFBoYXNlci5JbnB1dC5Qb2ludGVyKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcbiAgICB0aGlzLnNmeC51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgIHRoaXMucG9pbnRlclggPSBwb2ludGVyLng7XG4gICAgdGhpcy5wb2ludGVyWSA9IHBvaW50ZXIueTtcblxuICAgIC8vIEZpcnN0IGNoZWNrIGlmIHRhcHBpbmcgYW4gb3JhbmdlIFRoZXJtYWwgU3dlYXQgQmVhZFxuICAgIGlmICh0aGlzLnRyeVBvcFN3ZWF0QmVhZChwb2ludGVyLngsIHBvaW50ZXIueSkpIHtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICAvLyBPdGhlcndpc2Ugc3RhcnQgUGFyYXNpdGljIFNpcGhvbiBhdCBwb2ludGVyXG4gICAgdGhpcy5wb2ludGVyRG93biA9IHRydWU7XG4gIH1cblxuICBwcml2YXRlIGhhbmRsZVBvaW50ZXJNb3ZlKHBvaW50ZXI6IFBoYXNlci5JbnB1dC5Qb2ludGVyKTogdm9pZCB7XG4gICAgdGhpcy5wb2ludGVyWCA9IHBvaW50ZXIueDtcbiAgICB0aGlzLnBvaW50ZXJZID0gcG9pbnRlci55O1xuICB9XG5cbiAgcHJpdmF0ZSBoYW5kbGVQb2ludGVyVXAoKTogdm9pZCB7XG4gICAgdGhpcy5wb2ludGVyRG93biA9IGZhbHNlO1xuICB9XG5cbiAgcHJpdmF0ZSBzaG93QmFubmVyKHRleHQ6IHN0cmluZywgdG9uZTogJ25vcm1hbCcgfCAnZGFuZ2VyJyB8ICdjb29sJywgZHVyYXRpb246IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMuYmFubmVyT3ZlcnJpZGVUZXh0ID0gdGV4dDtcbiAgICB0aGlzLmJhbm5lck92ZXJyaWRlVG9uZSA9IHRvbmU7XG4gICAgdGhpcy5iYW5uZXJPdmVycmlkZVRpbWVyID0gZHVyYXRpb247XG4gIH1cblxuICBwcml2YXRlIHNwYXduQnVyc3QoeDogbnVtYmVyLCB5OiBudW1iZXIsIGNvbG9yOiBudW1iZXIsIGNvdW50OiBudW1iZXIpOiB2b2lkIHtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IGNvdW50OyBpKyspIHtcbiAgICAgIGNvbnN0IGEgPSBNYXRoLnJhbmRvbSgpICogTWF0aC5QSSAqIDI7XG4gICAgICBjb25zdCBzcGQgPSA0NSArIE1hdGgucmFuZG9tKCkgKiAxMjA7XG4gICAgICB0aGlzLm1vdGVzLnB1c2goe1xuICAgICAgICB4LFxuICAgICAgICB5LFxuICAgICAgICB2eDogTWF0aC5jb3MoYSkgKiBzcGQsXG4gICAgICAgIHZ5OiBNYXRoLnNpbihhKSAqIHNwZCxcbiAgICAgICAgbGlmZTogMC40NSArIE1hdGgucmFuZG9tKCkgKiAwLjI1LFxuICAgICAgICBtYXhMaWZlOiAwLjcsXG4gICAgICAgIHNpemU6IDIuNSArIE1hdGgucmFuZG9tKCkgKiAzLjUsXG4gICAgICAgIGNvbG9yLFxuICAgICAgICBhbHBoYTogMC45NSxcbiAgICAgIH0pO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgc3Bhd25GbG9hdGluZ1RleHQoeDogbnVtYmVyLCB5OiBudW1iZXIsIGxhYmVsOiBzdHJpbmcsIGNvbG9yOiBzdHJpbmcsIHNpemUgPSAxNCk6IHZvaWQge1xuICAgIGNvbnN0IHRleHQgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoeCwgeSwgbGFiZWwsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ1wiQ2hha3JhIFBldGNoXCIsIHNhbnMtc2VyaWYnLFxuICAgICAgICBmb250U2l6ZTogYCR7c2l6ZX1weGAsXG4gICAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgICBjb2xvcixcbiAgICAgICAgc3Ryb2tlOiAnIzE2MDYwYicsXG4gICAgICAgIHN0cm9rZVRoaWNrbmVzczogNCxcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAuNSwgMC41KVxuICAgICAgLnNldERlcHRoKDI0KTtcblxuICAgIHRoaXMuZmxvYXRpbmdMYWJlbHMucHVzaCh7XG4gICAgICB0ZXh0LFxuICAgICAgdnk6IC0zOCxcbiAgICAgIGxpZmU6IDAuOSxcbiAgICAgIG1heExpZmU6IDAuOSxcbiAgICB9KTtcbiAgfVxuXG4gIHVwZGF0ZShfdGltZTogbnVtYmVyLCBkZWx0YTogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKHRoaXMucGF1c2VkKSByZXR1cm47XG4gICAgY29uc3QgZHQgPSBNYXRoLm1pbihkZWx0YSAvIDEwMDAsIDAuMDUpO1xuICAgIHRoaXMuc3RlcFNpbXVsYXRpb24oZHQpO1xuICB9XG5cbiAgcHVibGljIHN0ZXBTaW11bGF0aW9uKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLmVsYXBzZWRUaW1lICs9IGR0O1xuXG4gICAgLy8gQW1iaWVudCBmbG9hdGluZyBkdXN0IChydW5zIG9uIGFsbCBzY3JlZW5zKVxuICAgIGZvciAoY29uc3QgZCBvZiB0aGlzLmFtYmllbnREdXN0KSB7XG4gICAgICBkLnggKz0gZC52eCAqIGR0O1xuICAgICAgZC55ICs9IGQudnkgKiBkdDtcbiAgICAgIGlmIChkLnggPCAwKSBkLnggKz0gdGhpcy52aWV3VztcbiAgICAgIGlmIChkLnggPiB0aGlzLnZpZXdXKSBkLnggLT0gdGhpcy52aWV3VztcbiAgICAgIGlmIChkLnkgPCAwKSBkLnkgKz0gdGhpcy52aWV3SDtcbiAgICAgIGlmIChkLnkgPiB0aGlzLnZpZXdIKSBkLnkgLT0gdGhpcy52aWV3SDtcbiAgICB9XG5cbiAgICAvLyBDb3JlIHB1bHNlIGFuaW1hdGlvblxuICAgIGNvbnN0IGNvcmVQdWxzZSA9IDEgKyBNYXRoLnNpbih0aGlzLmVsYXBzZWRUaW1lICogKDIuNiArIE1hdGgubWF4KDAsIHRoaXMuY29yZVRlbXAgLSAzNykgKiAxLjQpKSAqIDAuMDU1O1xuICAgIHRoaXMuY29yZVNwcml0ZS5zZXRTY2FsZSgwLjQyICogdGhpcy5hcmVuYVNjYWxlICogY29yZVB1bHNlKTtcbiAgICB0aGlzLmNvcmVTcHJpdGUucm90YXRpb24gKz0gZHQgKiAoMC4yMiArIE1hdGgubWF4KDAsIHRoaXMuY29yZVRlbXAgLSAzNykgKiAwLjI1KTtcblxuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSB7XG4gICAgICAvLyBHZW50bGUgbGl2aW5nIHRpdGxlL2VuZCBhbmltYXRpb24gZm9yIGltbXVuZSBjZWxsc1xuICAgICAgZm9yIChjb25zdCBpYyBvZiB0aGlzLmltbXVuZUNlbGxzKSB7XG4gICAgICAgIGljLm9yYml0QW5nbGUgKz0gZHQgKiAwLjU1O1xuICAgICAgICBjb25zdCByID0gMTI4ICogdGhpcy5hcmVuYVNjYWxlO1xuICAgICAgICBpYy54ID0gdGhpcy5jeCArIE1hdGguY29zKGljLm9yYml0QW5nbGUpICogcjtcbiAgICAgICAgaWMueSA9IHRoaXMuY3kgKyBNYXRoLnNpbihpYy5vcmJpdEFuZ2xlKSAqIHI7XG4gICAgICAgIGljLnNwcml0ZS5zZXRQb3NpdGlvbihpYy54LCBpYy55KTtcbiAgICAgIH1cbiAgICAgIHRoaXMucmVuZGVyV29ybGRGeCgpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIC8vIEtleWJvYXJkICYgR2FtZXBhZCBpbnB1dCBwb2xsaW5nXG4gICAgdGhpcy5wb2xsQ29udGludW91c0NvbnRyb2xzKGR0KTtcblxuICAgIC8vIENvb2xkb3ducyAmIHRpbWVyc1xuICAgIGlmICh0aGlzLmZldmVyQnJlYWtDb29sZG93biA+IDApIHRoaXMuZmV2ZXJCcmVha0Nvb2xkb3duID0gTWF0aC5tYXgoMCwgdGhpcy5mZXZlckJyZWFrQ29vbGRvd24gLSBkdCk7XG4gICAgaWYgKHRoaXMuZmV2ZXJCcmVha1RpbWVyID4gMCkgdGhpcy5mZXZlckJyZWFrVGltZXIgPSBNYXRoLm1heCgwLCB0aGlzLmZldmVyQnJlYWtUaW1lciAtIGR0KTtcbiAgICBpZiAodGhpcy5iYW5uZXJPdmVycmlkZVRpbWVyID4gMCkgdGhpcy5iYW5uZXJPdmVycmlkZVRpbWVyID0gTWF0aC5tYXgoMCwgdGhpcy5iYW5uZXJPdmVycmlkZVRpbWVyIC0gZHQpO1xuICAgIGlmICh0aGlzLnNpcGhvblNmeFRpbWVyID4gMCkgdGhpcy5zaXBob25TZnhUaW1lciA9IE1hdGgubWF4KDAsIHRoaXMuc2lwaG9uU2Z4VGltZXIgLSBkdCk7XG4gICAgaWYgKHRoaXMuYWxhcm1TZnhUaW1lciA+IDApIHRoaXMuYWxhcm1TZnhUaW1lciA9IE1hdGgubWF4KDAsIHRoaXMuYWxhcm1TZnhUaW1lciAtIGR0KTtcblxuICAgIC8vIDEuIFRoZXJtYWwgZHluYW1pY3NcbiAgICB0aGlzLnVwZGF0ZVRoZXJtYWxzKGR0KTtcblxuICAgIC8vIDIuIFdhdmUgc3Bhd25pbmcgJiB3YXZlIHByb2dyZXNzaW9uXG4gICAgdGhpcy51cGRhdGVXYXZlU3Bhd25lcihkdCk7XG5cbiAgICAvLyAzLiBQYXJhc2l0aWMgU2lwaG9uXG4gICAgdGhpcy51cGRhdGVTaXBob24oZHQpO1xuXG4gICAgLy8gNC4gSW1tdW5lIGNlbGxzIEFJICYgY29tYmF0XG4gICAgdGhpcy51cGRhdGVJbW11bmVDZWxscyhkdCk7XG5cbiAgICAvLyA1LiBCYWN0ZXJpYSBtb3ZlbWVudCwgcmVwbGljYXRpb24gJiB0aXNzdWUgYXR0YWNrXG4gICAgdGhpcy51cGRhdGVCYWN0ZXJpYShkdCk7XG5cbiAgICAvLyA2LiBUaGVybWFsIFN3ZWF0IEJlYWRzXG4gICAgdGhpcy51cGRhdGVTd2VhdEJlYWRzKGR0KTtcblxuICAgIC8vIDcuIFBhcnRpY2xlcywgc2hvY2t3YXZlcyAmIGZsb2F0aW5nIGxhYmVsc1xuICAgIHRoaXMudXBkYXRlRWZmZWN0cyhkdCk7XG5cbiAgICAvLyA4LiBDaGVjayBsb3NzIGNvbmRpdGlvblxuICAgIGlmICh0aGlzLmh5ZHJhdGlvbiA8PSAwKSB7XG4gICAgICB0aGlzLmh5ZHJhdGlvbiA9IDA7XG4gICAgICB0aGlzLnNjcmVlbiA9ICdnYW1lb3Zlcic7XG4gICAgICB0aGlzLmVuZFJlYXNvbiA9XG4gICAgICAgIHRoaXMuY29yZVRlbXAgPj0gVEhFUk1BTC5IWVBFUlRIRVJNSUFcbiAgICAgICAgICA/ICdDcml0aWNhbCBoeXBlcnRoZXJtaWEgYW5kIGRlaHlkcmF0aW9uIG92ZXJ3aGVsbWVkIHRpc3N1ZSBob21lb3N0YXNpcy4nXG4gICAgICAgICAgOiAnSW52YWRpbmcgYmFjdGVyaWFsIGNvbG9uaWVzIG92ZXJ3aGVsbWVkIHRoZSBoeXBvdGhhbGFtaWMgY29yZS4nO1xuICAgICAgdGhpcy5zZngucGxheSgnY3Jhc2gnLCB7IHZvbHVtZTogMC43IH0pO1xuICAgICAgdGhpcy5lbWl0SHVkKCk7XG4gICAgfVxuXG4gICAgLy8gOS4gUmVuZGVyIHByb2NlZHVyYWwgRlggb3ZlcmxheXMgKGF1cmEsIHJlcGxpY2F0aW9uIHJpbmdzLCBzaXBob24gYmVhbXMsIHRoZXJtYWwgdmlnbmV0dGUpXG4gICAgdGhpcy5yZW5kZXJXb3JsZEZ4KCk7XG5cbiAgICB0aGlzLmh1ZEVtaXRBY2N1bSArPSBkdDtcbiAgICBpZiAodGhpcy5odWRFbWl0QWNjdW0gPj0gMC4wNSkge1xuICAgICAgdGhpcy5odWRFbWl0QWNjdW0gPSAwO1xuICAgICAgdGhpcy5lbWl0SHVkKCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBwb2xsQ29udGludW91c0NvbnRyb2xzKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBsZXQgZGlyID0gMDtcbiAgICBpZiAodGhpcy5rZXlzKSB7XG4gICAgICBpZiAodGhpcy5rZXlzLnVwLmlzRG93biB8fCB0aGlzLmtleXMudy5pc0Rvd24gfHwgdGhpcy5rZXlzLmQuaXNEb3duIHx8IHRoaXMua2V5cy5yaWdodC5pc0Rvd24pIGRpciArPSAxO1xuICAgICAgaWYgKHRoaXMua2V5cy5kb3duLmlzRG93biB8fCB0aGlzLmtleXMucy5pc0Rvd24gfHwgdGhpcy5rZXlzLmEuaXNEb3duIHx8IHRoaXMua2V5cy5sZWZ0LmlzRG93bikgZGlyIC09IDE7XG4gICAgfVxuXG4gICAgLy8gSGFyZHdhcmUgZ2FtZXBhZCBzdXBwb3J0XG4gICAgY29uc3QgcGFkcyA9IG5hdmlnYXRvci5nZXRHYW1lcGFkcyA/IG5hdmlnYXRvci5nZXRHYW1lcGFkcygpIDogW107XG4gICAgY29uc3QgcGFkID0gcGFkc1swXTtcbiAgICBpZiAocGFkKSB7XG4gICAgICBjb25zdCBheGlzWSA9IHBhZC5heGVzWzFdID8/IDA7XG4gICAgICBpZiAoTWF0aC5hYnMoYXhpc1kpID4gMC4yNSkgZGlyIC09IE1hdGguc2lnbihheGlzWSk7XG4gICAgICBpZiAocGFkLmJ1dHRvbnNbMTJdPy5wcmVzc2VkKSBkaXIgKz0gMTtcbiAgICAgIGlmIChwYWQuYnV0dG9uc1sxM10/LnByZXNzZWQpIGRpciAtPSAxO1xuICAgICAgY29uc3QgYnJlYWtQcmVzc2VkID0gQm9vbGVhbihwYWQuYnV0dG9uc1swXT8ucHJlc3NlZCk7XG4gICAgICBpZiAoYnJlYWtQcmVzc2VkICYmICF0aGlzLmdhbWVwYWRCcmVha0xhdGNoKSB7XG4gICAgICAgIHRoaXMudHJpZ2dlckZldmVyQnJlYWsoKTtcbiAgICAgIH1cbiAgICAgIHRoaXMuZ2FtZXBhZEJyZWFrTGF0Y2ggPSBicmVha1ByZXNzZWQ7XG4gICAgfVxuXG4gICAgaWYgKGRpciAhPT0gMCkge1xuICAgICAgdGhpcy5rZXlEaWFsQWNjdW0gKz0gZGlyICogZHQgKiAyLjI7XG4gICAgICBpZiAoTWF0aC5hYnModGhpcy5rZXlEaWFsQWNjdW0pID49IDAuMSkge1xuICAgICAgICBjb25zdCBzdGVwID0gTWF0aC50cnVuYyh0aGlzLmtleURpYWxBY2N1bSAqIDEwKSAvIDEwO1xuICAgICAgICB0aGlzLmtleURpYWxBY2N1bSAtPSBzdGVwO1xuICAgICAgICB0aGlzLnNldFRhcmdldFRlbXAodGhpcy50YXJnZXRUZW1wICsgc3RlcCwgdHJ1ZSk7XG4gICAgICB9XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMua2V5RGlhbEFjY3VtID0gMDtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZVRoZXJtYWxzKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICAvLyBNb3ZlIGFjdHVhbCBjb3JlVGVtcCB0b3dhcmQgdGFyZ2V0VGVtcFxuICAgIGNvbnN0IGVmZmVjdGl2ZVRhcmdldCA9IHRoaXMuZmV2ZXJCcmVha1RpbWVyID4gMCA/IFRIRVJNQUwuQkFTRV9URU1QIDogdGhpcy50YXJnZXRUZW1wO1xuICAgIGNvbnN0IGRpZmYgPSBlZmZlY3RpdmVUYXJnZXQgLSB0aGlzLmNvcmVUZW1wO1xuICAgIGlmIChNYXRoLmFicyhkaWZmKSA+IDAuMDA1KSB7XG4gICAgICBjb25zdCByYXRlID0gZGlmZiA+IDAgPyAodGhpcy5tZXRhYm9saWNDcmFzaCA/IFRIRVJNQUwuSEVBVF9SQVRFICogMC4yNSA6IFRIRVJNQUwuSEVBVF9SQVRFKSA6IFRIRVJNQUwuQ09PTF9SQVRFO1xuICAgICAgY29uc3QgbWF4U3RlcCA9IHJhdGUgKiBkdDtcbiAgICAgIHRoaXMuY29yZVRlbXAgKz0gY2xhbXAoZGlmZiwgLW1heFN0ZXAsIG1heFN0ZXApO1xuICAgIH1cblxuICAgIGlmICh0aGlzLmNvcmVUZW1wID4gdGhpcy5wZWFrVGVtcCkge1xuICAgICAgdGhpcy5wZWFrVGVtcCA9IHRoaXMuY29yZVRlbXA7XG4gICAgfVxuXG4gICAgLy8gTWV0YWJvbGljIGVuZXJneSBkeW5hbWljc1xuICAgIGxldCBlbmVyZ3lEZWx0YSA9IGdldE1ldGFib2xpY0RlbHRhKHRoaXMuY29yZVRlbXApO1xuICAgIGlmICh0aGlzLm1ldGFib2xpY0NyYXNoICYmIHRoaXMuY29yZVRlbXAgPiBUSEVSTUFMLkNSQVNIX1JFQ09WRVJZX1RFTVApIHtcbiAgICAgIC8vIFJhcGlkIG1ldGFib2xpYyBjcmFzaCBkcmFpbiB1bnRpbCBwbGF5ZXIgY29vbHMgZG93biFcbiAgICAgIGVuZXJneURlbHRhIC09IDkuNTtcbiAgICB9XG4gICAgdGhpcy5lbmVyZ3kgPSBjbGFtcCh0aGlzLmVuZXJneSArIGVuZXJneURlbHRhICogZHQsIDAsIDEwMCk7XG5cbiAgICAvLyBUcmlnZ2VyIE1ldGFib2xpYyBDcmFzaFxuICAgIGlmICghdGhpcy5tZXRhYm9saWNDcmFzaCAmJiB0aGlzLmVuZXJneSA8PSAwLjUgJiYgdGhpcy5jb3JlVGVtcCA+IFRIRVJNQUwuQ1JBU0hfUkVDT1ZFUllfVEVNUCkge1xuICAgICAgdGhpcy5tZXRhYm9saWNDcmFzaCA9IHRydWU7XG4gICAgICB0aGlzLnNmeC5wbGF5KCdjcmFzaCcsIHsgdm9sdW1lOiAwLjcgfSk7XG4gICAgICB0aGlzLmNhbWVyYXMubWFpbi5zaGFrZSgxODAsIDAuMDA2KTtcbiAgICAgIHRoaXMuc3Bhd25GbG9hdGluZ1RleHQodGhpcy5jeCwgdGhpcy5jeSAtIDQwICogdGhpcy5hcmVuYVNjYWxlLCAnTUVUQUJPTElDIENSQVNIIScsICcjZmY1OTc4JywgMTgpO1xuICAgIH1cblxuICAgIC8vIFJlY292ZXIgZnJvbSBNZXRhYm9saWMgQ3Jhc2hcbiAgICBpZiAoXG4gICAgICB0aGlzLm1ldGFib2xpY0NyYXNoICYmXG4gICAgICAoKHRoaXMuY29yZVRlbXAgPD0gVEhFUk1BTC5DUkFTSF9SRUNPVkVSWV9URU1QICYmIHRoaXMuZW5lcmd5ID49IFRIRVJNQUwuQ1JBU0hfUkVDT1ZFUllfRU5FUkdZKSB8fFxuICAgICAgICB0aGlzLmVuZXJneSA+PSAzMClcbiAgICApIHtcbiAgICAgIHRoaXMubWV0YWJvbGljQ3Jhc2ggPSBmYWxzZTtcbiAgICAgIHRoaXMuc3Bhd25GbG9hdGluZ1RleHQodGhpcy5jeCwgdGhpcy5jeSAtIDQwICogdGhpcy5hcmVuYVNjYWxlLCAnTUVUQUJPTElTTSBSRUNPVkVSRUQnLCAnI2ZmZDk3ZCcsIDE1KTtcbiAgICB9XG5cbiAgICAvLyBIeWRyYXRpb24gJiBIeXBlcnRoZXJtaWEgc3RyZXNzXG4gICAgY29uc3QgaHlkRGVsdGEgPSBnZXRIeWRyYXRpb25EZWx0YSh0aGlzLmNvcmVUZW1wKTtcbiAgICB0aGlzLmh5ZHJhdGlvbiA9IGNsYW1wKHRoaXMuaHlkcmF0aW9uICsgaHlkRGVsdGEgKiBkdCwgMCwgMTAwKTtcblxuICAgIGlmICh0aGlzLmNvcmVUZW1wID49IFRIRVJNQUwuSFlQRVJUSEVSTUlBKSB7XG4gICAgICBpZiAodGhpcy5hbGFybVNmeFRpbWVyIDw9IDApIHtcbiAgICAgICAgdGhpcy5hbGFybVNmeFRpbWVyID0gMC44NTtcbiAgICAgICAgdGhpcy5zZngucGxheSgnYWxhcm0nLCB7IHZvbHVtZTogMC40NSB9KTtcbiAgICAgIH1cbiAgICAgIGlmICh0aGlzLmNvcmVUZW1wID49IFRIRVJNQUwuRU1FUkdFTkNZX0JSRUFLKSB7XG4gICAgICAgIHRoaXMudHJpZ2dlckZldmVyQnJlYWsodHJ1ZSk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVXYXZlU3Bhd25lcihkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc3Bhd25RdWV1ZS5sZW5ndGggPiAwKSB7XG4gICAgICB0aGlzLnNwYXduVGltZXIgLT0gZHQ7XG4gICAgICBpZiAodGhpcy5zcGF3blRpbWVyIDw9IDApIHtcbiAgICAgICAgY29uc3Qga2luZCA9IHRoaXMuc3Bhd25RdWV1ZS5zaGlmdCgpITtcbiAgICAgICAgdGhpcy5zcGF3bkJhY3Rlcml1bShraW5kKTtcbiAgICAgICAgdGhpcy5zcGF3blRpbWVyID0gZ2V0V2F2ZURlZih0aGlzLndhdmUpLnNwYXduSW50ZXJ2YWw7XG4gICAgICB9XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgLy8gQWxsIHNwYXduZWQgXHUyMDE0IGNoZWNrIGlmIGFsbCBiYWN0ZXJpYSBhcmUgY2xlYXJlZFxuICAgIGlmICh0aGlzLmJhY3RlcmlhLmxlbmd0aCA9PT0gMCkge1xuICAgICAgaWYgKHRoaXMud2F2ZUNsZWFyRGVsYXkgPD0gMCkge1xuICAgICAgICAvLyBXYXZlIGp1c3QgY2xlYXJlZCFcbiAgICAgICAgdGhpcy5zZngucGxheSgnd2F2ZV9jbGVhcicsIHsgdm9sdW1lOiAwLjY1IH0pO1xuICAgICAgICB0aGlzLnNjb3JlICs9IDE1MCAqIHRoaXMud2F2ZTtcblxuICAgICAgICBpZiAoIXRoaXMuZW5kbGVzcyAmJiB0aGlzLndhdmUgPj0gVE9UQUxfQ0FNUEFJR05fV0FWRVMpIHtcbiAgICAgICAgICB0aGlzLnNjcmVlbiA9ICd2aWN0b3J5JztcbiAgICAgICAgICB0aGlzLmVuZFJlYXNvbiA9IGBBbGwgJHtUT1RBTF9DQU1QQUlHTl9XQVZFU30gaW5mZWN0aW9uIHdhdmVzIG5ldXRyYWxpemVkIHdoaWxlIHByZXNlcnZpbmcgdGlzc3VlIGhvbWVvc3Rhc2lzLmA7XG4gICAgICAgICAgdGhpcy5lbWl0SHVkKCk7XG4gICAgICAgICAgcmV0dXJuO1xuICAgICAgICB9XG5cbiAgICAgICAgdGhpcy53YXZlQ2xlYXJEZWxheSA9IDIuNjtcbiAgICAgICAgdGhpcy5oeWRyYXRpb24gPSBNYXRoLm1pbigxMDAsIHRoaXMuaHlkcmF0aW9uICsgMTQpO1xuICAgICAgICB0aGlzLmVuZXJneSA9IE1hdGgubWluKDEwMCwgdGhpcy5lbmVyZ3kgKyAyMik7XG4gICAgICAgIGlmICh0aGlzLmltbXVuZUNlbGxzLmxlbmd0aCA8IDgpIHtcbiAgICAgICAgICB0aGlzLnNwYXduSW1tdW5lQ2VsbHMoMSk7XG4gICAgICAgICAgdGhpcy5zaG93QmFubmVyKGBXQVZFICR7dGhpcy53YXZlfSBDTEVBUkVEIFx1MjAxNCArMSBJTU1VTkUgQ0VMTCBSRUNSVUlURURgLCAnY29vbCcsIDIuNSk7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgdGhpcy5zaG93QmFubmVyKGBXQVZFICR7dGhpcy53YXZlfSBDTEVBUkVEIFx1MjAxNCBSRUNPVkVSWSBXSU5ET1dgLCAnY29vbCcsIDIuNSk7XG4gICAgICAgIH1cbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMud2F2ZUNsZWFyRGVsYXkgLT0gZHQ7XG4gICAgICAgIGlmICh0aGlzLndhdmVDbGVhckRlbGF5IDw9IDApIHtcbiAgICAgICAgICB0aGlzLndhdmUgKz0gMTtcbiAgICAgICAgICB0aGlzLmJlZ2luV2F2ZSh0aGlzLndhdmUpO1xuICAgICAgICAgIHRoaXMuc2hvd0Jhbm5lcihgV0FWRSAke3RoaXMud2F2ZX0gSU5DT01JTkdgLCAnbm9ybWFsJywgMi4wKTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlU2lwaG9uKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBmb3IgKGNvbnN0IGIgb2YgdGhpcy5iYWN0ZXJpYSkgYi5zaXBob25lZCA9IGZhbHNlO1xuICAgIHRoaXMuc2lwaG9uaW5nQ291bnQgPSAwO1xuXG4gICAgaWYgKCF0aGlzLnBvaW50ZXJEb3duKSByZXR1cm47XG5cbiAgICBjb25zdCBzaXBob25SYWRpdXMgPSAxMzUgKiB0aGlzLmFyZW5hU2NhbGU7XG4gICAgY29uc3QgY2FuZGlkYXRlcyA9IHRoaXMuYmFjdGVyaWFcbiAgICAgIC5tYXAoKGIpID0+ICh7IGIsIGRpc3Q6IE1hdGguaHlwb3QoYi54IC0gdGhpcy5wb2ludGVyWCwgYi55IC0gdGhpcy5wb2ludGVyWSkgfSkpXG4gICAgICAuZmlsdGVyKChpdGVtKSA9PiBpdGVtLmRpc3QgPD0gc2lwaG9uUmFkaXVzKVxuICAgICAgLnNvcnQoKGEsIGIpID0+IGEuZGlzdCAtIGIuZGlzdClcbiAgICAgIC5zbGljZSgwLCAzKTtcblxuICAgIGlmIChjYW5kaWRhdGVzLmxlbmd0aCA9PT0gMCkgcmV0dXJuO1xuXG4gICAgdGhpcy5zaXBob25pbmdDb3VudCA9IGNhbmRpZGF0ZXMubGVuZ3RoO1xuICAgIGlmICh0aGlzLnNpcGhvblNmeFRpbWVyIDw9IDApIHtcbiAgICAgIHRoaXMuc2lwaG9uU2Z4VGltZXIgPSAwLjI4O1xuICAgICAgdGhpcy5zZngucGxheSgnc2lwaG9uX3RpY2snLCB7IHZvbHVtZTogMC4zNiwgcmF0ZTogMC45NSArIGNhbmRpZGF0ZXMubGVuZ3RoICogMC4wOCB9KTtcbiAgICB9XG5cbiAgICBmb3IgKGNvbnN0IHsgYiB9IG9mIGNhbmRpZGF0ZXMpIHtcbiAgICAgIGIuc2lwaG9uZWQgPSB0cnVlO1xuICAgICAgLy8gRHJhaW4gbWV0YWJvbGljIGVuZXJneSBmcm9tIGJhY3RlcmlhIGJhY2sgdG8gdGhlIHBsYXllclxuICAgICAgdGhpcy5lbmVyZ3kgPSBNYXRoLm1pbigxMDAsIHRoaXMuZW5lcmd5ICsgMTcuNSAqIGR0KTtcbiAgICAgIGIuaHAgLT0gMTAuNSAqIGR0O1xuXG4gICAgICAvLyBTcGF3biBnb2xkZW4gZW5lcmd5IG1vdGVzIGRyaWZ0aW5nIHRvd2FyZCB0aGUgY29yZVxuICAgICAgaWYgKE1hdGgucmFuZG9tKCkgPCBkdCAqIDExKSB7XG4gICAgICAgIGNvbnN0IGR4ID0gdGhpcy5jeCAtIGIueDtcbiAgICAgICAgY29uc3QgZHkgPSB0aGlzLmN5IC0gYi55O1xuICAgICAgICBjb25zdCBkID0gTWF0aC5oeXBvdChkeCwgZHkpIHx8IDE7XG4gICAgICAgIHRoaXMubW90ZXMucHVzaCh7XG4gICAgICAgICAgeDogYi54ICsgKE1hdGgucmFuZG9tKCkgLSAwLjUpICogMTQsXG4gICAgICAgICAgeTogYi55ICsgKE1hdGgucmFuZG9tKCkgLSAwLjUpICogMTQsXG4gICAgICAgICAgdng6IChkeCAvIGQpICogMjEwLFxuICAgICAgICAgIHZ5OiAoZHkgLyBkKSAqIDIxMCxcbiAgICAgICAgICBsaWZlOiAwLjQ1LFxuICAgICAgICAgIG1heExpZmU6IDAuNDUsXG4gICAgICAgICAgc2l6ZTogMy41LFxuICAgICAgICAgIGNvbG9yOiAweGZmZDk3ZCxcbiAgICAgICAgICBhbHBoYTogMC45NSxcbiAgICAgICAgfSk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVJbW11bmVDZWxscyhkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgZmV2ZXJGcm96ZW4gPSB0aGlzLmZldmVyQnJlYWtUaW1lciA+IDA7XG4gICAgY29uc3QgYmFzZVNwZWVkTXVsdCA9IGdldEltbXVuZVNwZWVkTXVsdCh0aGlzLmNvcmVUZW1wKTtcbiAgICBjb25zdCBzcGVlZE11bHQgPSBmZXZlckZyb3plbiA/IDAgOiB0aGlzLm1ldGFib2xpY0NyYXNoID8gYmFzZVNwZWVkTXVsdCAqIDAuNCA6IGJhc2VTcGVlZE11bHQ7XG4gICAgY29uc3QgbW92ZVNwZWVkID0gMTA4ICogdGhpcy5hcmVuYVNjYWxlICogc3BlZWRNdWx0O1xuICAgIGNvbnN0IGF0dGFja0RtZyA9ICgxNiArIE1hdGgubWF4KDAsIHRoaXMuY29yZVRlbXAgLSBUSEVSTUFMLkJBU0VfVEVNUCkgKiA5LjUpICogKHRoaXMubWV0YWJvbGljQ3Jhc2ggPyAwLjY1IDogMSk7XG5cbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IHRoaXMuaW1tdW5lQ2VsbHMubGVuZ3RoOyBpKyspIHtcbiAgICAgIGNvbnN0IGljID0gdGhpcy5pbW11bmVDZWxsc1tpXTtcbiAgICAgIGlmIChpYy5hdHRhY2tDb29sZG93biA+IDApIGljLmF0dGFja0Nvb2xkb3duIC09IGR0O1xuICAgICAgaWYgKGljLmRhc2hUaW1lciA+IDApIGljLmRhc2hUaW1lciAtPSBkdDtcblxuICAgICAgaWYgKGZldmVyRnJvemVuKSB7XG4gICAgICAgIC8vIEltbXVuZSBzcGVlZCBkcm9wcyB0byB6ZXJvIGR1cmluZyBGZXZlciBCcmVhayFcbiAgICAgICAgaWMudnggPSAwO1xuICAgICAgICBpYy52eSA9IDA7XG4gICAgICAgIGljLnNwcml0ZS5zZXRUaW50KDB4NmRlOGZmKTtcbiAgICAgICAgY29udGludWU7XG4gICAgICB9XG5cbiAgICAgIGlmICh0aGlzLm1ldGFib2xpY0NyYXNoKSB7XG4gICAgICAgIGljLnNwcml0ZS5zZXRUaW50KDB4OWE3YTg4KTtcbiAgICAgIH0gZWxzZSBpZiAodGhpcy5jb3JlVGVtcCA+PSBUSEVSTUFMLk9QVElNQUxfTUlOKSB7XG4gICAgICAgIGljLnNwcml0ZS5jbGVhclRpbnQoKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGljLnNwcml0ZS5zZXRUaW50KDB4ZDRlZWY1KTtcbiAgICAgIH1cblxuICAgICAgLy8gUGljayBuZWFyZXN0IGJhY3Rlcml1bSAod2VpZ2h0ZWQgc2xpZ2h0bHkgdG93YXJkIHRob3NlIGNsb3Nlc3QgdG8gY29yZSlcbiAgICAgIGxldCB0YXJnZXQ6IEJhY3RlcmlhRW50aXR5IHwgbnVsbCA9IG51bGw7XG4gICAgICBsZXQgYmVzdFNjb3JlID0gSW5maW5pdHk7XG4gICAgICBmb3IgKGNvbnN0IGIgb2YgdGhpcy5iYWN0ZXJpYSkge1xuICAgICAgICBjb25zdCBkQ2VsbCA9IE1hdGguaHlwb3QoYi54IC0gaWMueCwgYi55IC0gaWMueSk7XG4gICAgICAgIGNvbnN0IGRDb3JlID0gTWF0aC5oeXBvdChiLnggLSB0aGlzLmN4LCBiLnkgLSB0aGlzLmN5KTtcbiAgICAgICAgY29uc3Qgc2NvcmUgPSBkQ2VsbCArIGRDb3JlICogMC40NTtcbiAgICAgICAgaWYgKHNjb3JlIDwgYmVzdFNjb3JlKSB7XG4gICAgICAgICAgYmVzdFNjb3JlID0gc2NvcmU7XG4gICAgICAgICAgdGFyZ2V0ID0gYjtcbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICBpZiAodGFyZ2V0KSB7XG4gICAgICAgIGNvbnN0IGR4ID0gdGFyZ2V0LnggLSBpYy54O1xuICAgICAgICBjb25zdCBkeSA9IHRhcmdldC55IC0gaWMueTtcbiAgICAgICAgY29uc3QgZGlzdCA9IE1hdGguaHlwb3QoZHgsIGR5KSB8fCAxO1xuICAgICAgICBjb25zdCBkYXNoQm9vc3QgPSBpYy5kYXNoVGltZXIgPiAwID8gMS41NSA6IDEuMDtcblxuICAgICAgICBpYy52eCA9IFBoYXNlci5NYXRoLkxpbmVhcihpYy52eCwgKGR4IC8gZGlzdCkgKiBtb3ZlU3BlZWQgKiBkYXNoQm9vc3QsIGNsYW1wKGR0ICogNywgMCwgMSkpO1xuICAgICAgICBpYy52eSA9IFBoYXNlci5NYXRoLkxpbmVhcihpYy52eSwgKGR5IC8gZGlzdCkgKiBtb3ZlU3BlZWQgKiBkYXNoQm9vc3QsIGNsYW1wKGR0ICogNywgMCwgMSkpO1xuXG4gICAgICAgIC8vIEF0dGFjayBvbiBjb250YWN0XG4gICAgICAgIGNvbnN0IGNvbnRhY3REaXN0ID0gdGFyZ2V0LnJhZGl1cyArIDIyICogdGhpcy5hcmVuYVNjYWxlO1xuICAgICAgICBpZiAoZGlzdCA8PSBjb250YWN0RGlzdCAmJiBpYy5hdHRhY2tDb29sZG93biA8PSAwKSB7XG4gICAgICAgICAgdGFyZ2V0LmhwIC09IGF0dGFja0RtZztcbiAgICAgICAgICB0YXJnZXQuZmxhc2hUaW1lciA9IDAuMTE7XG4gICAgICAgICAgLy8gS25vY2sgYmFjdGVyaXVtIHNsaWdodGx5IG91dHdhcmRcbiAgICAgICAgICBjb25zdCBvdXREeCA9IHRhcmdldC54IC0gdGhpcy5jeDtcbiAgICAgICAgICBjb25zdCBvdXREeSA9IHRhcmdldC55IC0gdGhpcy5jeTtcbiAgICAgICAgICBjb25zdCBvdXREID0gTWF0aC5oeXBvdChvdXREeCwgb3V0RHkpIHx8IDE7XG4gICAgICAgICAgdGFyZ2V0LnggKz0gKG91dER4IC8gb3V0RCkgKiAxNCAqIHRoaXMuYXJlbmFTY2FsZTtcbiAgICAgICAgICB0YXJnZXQueSArPSAob3V0RHkgLyBvdXREKSAqIDE0ICogdGhpcy5hcmVuYVNjYWxlO1xuXG4gICAgICAgICAgaWMuYXR0YWNrQ29vbGRvd24gPSBjbGFtcCgwLjY4IC8gTWF0aC5tYXgoMC43NSwgc3BlZWRNdWx0ICogMC43MiksIDAuMjQsIDAuODUpO1xuICAgICAgICAgIGljLmRhc2hUaW1lciA9IDAuMTY7XG4gICAgICAgICAgdGhpcy5zZngucGxheSgnaW1tdW5lX2Rhc2gnLCB7IHZvbHVtZTogMC4zNCwgcmF0ZTogMC45ICsgc3BlZWRNdWx0ICogMC4xNCwgbWluR2FwTXM6IDgwIH0pO1xuICAgICAgICAgIHRoaXMuc3Bhd25CdXJzdCh0YXJnZXQueCwgdGFyZ2V0LnksIDB4ZmZkOTdkLCA1KTtcbiAgICAgICAgfVxuICAgICAgfSBlbHNlIHtcbiAgICAgICAgLy8gUGF0cm9sIHNtb290aGx5IGFyb3VuZCB0aGUgaHlwb3RoYWxhbWljIGNvcmVcbiAgICAgICAgaWMub3JiaXRBbmdsZSArPSBkdCAqICgwLjY1ICogTWF0aC5tYXgoMC42LCBzcGVlZE11bHQgKiAwLjYpKTtcbiAgICAgICAgY29uc3Qgb3JiaXRSID0gKDEwOCArIChpICUgMikgKiAzNCkgKiB0aGlzLmFyZW5hU2NhbGU7XG4gICAgICAgIGNvbnN0IGd4ID0gdGhpcy5jeCArIE1hdGguY29zKGljLm9yYml0QW5nbGUpICogb3JiaXRSO1xuICAgICAgICBjb25zdCBneSA9IHRoaXMuY3kgKyBNYXRoLnNpbihpYy5vcmJpdEFuZ2xlKSAqIG9yYml0UjtcbiAgICAgICAgaWMudnggPSBQaGFzZXIuTWF0aC5MaW5lYXIoaWMudngsIChneCAtIGljLngpICogMy4yLCBjbGFtcChkdCAqIDUsIDAsIDEpKTtcbiAgICAgICAgaWMudnkgPSBQaGFzZXIuTWF0aC5MaW5lYXIoaWMudnksIChneSAtIGljLnkpICogMy4yLCBjbGFtcChkdCAqIDUsIDAsIDEpKTtcbiAgICAgIH1cblxuICAgICAgLy8gU29mdCBzZXBhcmF0aW9uIGJldHdlZW4gaW1tdW5lIGNlbGxzXG4gICAgICBmb3IgKGxldCBqID0gMDsgaiA8IHRoaXMuaW1tdW5lQ2VsbHMubGVuZ3RoOyBqKyspIHtcbiAgICAgICAgaWYgKGkgPT09IGopIGNvbnRpbnVlO1xuICAgICAgICBjb25zdCBvdGhlciA9IHRoaXMuaW1tdW5lQ2VsbHNbal07XG4gICAgICAgIGNvbnN0IHN4ID0gaWMueCAtIG90aGVyLng7XG4gICAgICAgIGNvbnN0IHN5ID0gaWMueSAtIG90aGVyLnk7XG4gICAgICAgIGNvbnN0IHNkID0gTWF0aC5oeXBvdChzeCwgc3kpO1xuICAgICAgICBjb25zdCBtaW5TZXAgPSA0MCAqIHRoaXMuYXJlbmFTY2FsZTtcbiAgICAgICAgaWYgKHNkID4gMC4xICYmIHNkIDwgbWluU2VwKSB7XG4gICAgICAgICAgY29uc3QgcHVzaCA9ICgobWluU2VwIC0gc2QpIC8gbWluU2VwKSAqIDEyMCAqIGR0O1xuICAgICAgICAgIGljLnZ4ICs9IChzeCAvIHNkKSAqIHB1c2g7XG4gICAgICAgICAgaWMudnkgKz0gKHN5IC8gc2QpICogcHVzaDtcbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICBpYy54ID0gY2xhbXAoaWMueCArIGljLnZ4ICogZHQsIDMwLCB0aGlzLnZpZXdXIC0gMTEwKTtcbiAgICAgIGljLnkgPSBjbGFtcChpYy55ICsgaWMudnkgKiBkdCwgNjYsIHRoaXMudmlld0ggLSAzNik7XG4gICAgICBpYy5zcHJpdGUuc2V0UG9zaXRpb24oaWMueCwgaWMueSk7XG5cbiAgICAgIGNvbnN0IHB1bHNlID0gMSArIChpYy5kYXNoVGltZXIgPiAwID8gMC4xNiA6IE1hdGguc2luKHRoaXMuZWxhcHNlZFRpbWUgKiA1ICsgaSkgKiAwLjA0KTtcbiAgICAgIGljLnNwcml0ZS5zZXRTY2FsZSgwLjIgKiB0aGlzLmFyZW5hU2NhbGUgKiBwdWxzZSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVCYWN0ZXJpYShkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgcmVwTXVsdCA9IGdldEJhY3RlcmlhUmVwTXVsdCh0aGlzLmNvcmVUZW1wKSAqIGdldFdhdmVEZWYodGhpcy53YXZlKS5yZXBSYXRlU2NhbGU7XG4gICAgY29uc3QgbmV3bHlEaXZpZGVkOiB7IGtpbmQ6IEJhY3RlcmlhS2luZDsgeDogbnVtYmVyOyB5OiBudW1iZXIgfVtdID0gW107XG5cbiAgICBmb3IgKGxldCBpID0gdGhpcy5iYWN0ZXJpYS5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3QgYiA9IHRoaXMuYmFjdGVyaWFbaV07XG5cbiAgICAgIC8vIERlYXRoIGNoZWNrXG4gICAgICBpZiAoYi5ocCA8PSAwKSB7XG4gICAgICAgIHRoaXMua2lsbHMgKz0gMTtcbiAgICAgICAgdGhpcy5zY29yZSArPSBiLmtpbmQgPT09ICdiYWNpbGx1cycgPyA3NSA6IDUwO1xuICAgICAgICB0aGlzLnNmeC5wbGF5KCdiYWN0ZXJpYV9wb3AnLCB7IHZvbHVtZTogMC41NSwgaml0dGVyOiAwLjEgfSk7XG4gICAgICAgIHRoaXMuc3Bhd25CdXJzdChiLngsIGIueSwgMHhhNmZmNGQsIDEwKTtcbiAgICAgICAgdGhpcy5zcGF3bkJ1cnN0KGIueCwgYi55LCAweGZmZDk3ZCwgNSk7XG4gICAgICAgIGIuc3ByaXRlLmRlc3Ryb3koKTtcbiAgICAgICAgdGhpcy5iYWN0ZXJpYS5zcGxpY2UoaSwgMSk7XG4gICAgICAgIGNvbnRpbnVlO1xuICAgICAgfVxuXG4gICAgICAvLyBIaXQgZmxhc2ggdXNpbmcgUGhhc2VyIDQgVGludE1vZGVzLkZJTExcbiAgICAgIGlmIChiLmZsYXNoVGltZXIgPiAwKSB7XG4gICAgICAgIGIuZmxhc2hUaW1lciAtPSBkdDtcbiAgICAgICAgYi5zcHJpdGUuc2V0VGludCgweGZmZmZmZikuc2V0VGludE1vZGUoUGhhc2VyLlRpbnRNb2Rlcy5GSUxMKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGIuc3ByaXRlLmNsZWFyVGludCgpLnNldFRpbnRNb2RlKFBoYXNlci5UaW50TW9kZXMuTVVMVElQTFkpO1xuICAgICAgfVxuXG4gICAgICAvLyBTdGVlciB0b3dhcmQgSHlwb3RoYWxhbWljIENvcmUgd2l0aCBvcmdhbmljIHdvYmJsZVxuICAgICAgYi53b2JibGVQaGFzZSArPSBkdCAqIDMuMTtcbiAgICAgIGNvbnN0IGR4ID0gdGhpcy5jeCAtIGIueDtcbiAgICAgIGNvbnN0IGR5ID0gdGhpcy5jeSAtIGIueTtcbiAgICAgIGNvbnN0IGRpc3QgPSBNYXRoLmh5cG90KGR4LCBkeSkgfHwgMTtcbiAgICAgIGNvbnN0IGJhc2VTcGVlZCA9IChiLmtpbmQgPT09ICdiYWNpbGx1cycgPyA0OCA6IDM0KSAqIHRoaXMuYXJlbmFTY2FsZTtcbiAgICAgIGNvbnN0IHNsb3dNdWx0ID0gYi5zaXBob25lZCA/IDAuNTIgOiAxLjA7XG5cbiAgICAgIGNvbnN0IGNvcmVDb250YWN0ID0gdGhpcy5jb3JlUmFkaXVzICsgYi5yYWRpdXMgKiAwLjcyO1xuICAgICAgaWYgKGRpc3QgPiBjb3JlQ29udGFjdCkge1xuICAgICAgICBjb25zdCBwZXJwWCA9IC1keSAvIGRpc3Q7XG4gICAgICAgIGNvbnN0IHBlcnBZID0gZHggLyBkaXN0O1xuICAgICAgICBjb25zdCB3b2JibGUgPSBNYXRoLnNpbihiLndvYmJsZVBoYXNlKSAqIDE4ICogdGhpcy5hcmVuYVNjYWxlO1xuICAgICAgICBiLnZ4ID0gKChkeCAvIGRpc3QpICogYmFzZVNwZWVkICsgcGVycFggKiB3b2JibGUpICogc2xvd011bHQ7XG4gICAgICAgIGIudnkgPSAoKGR5IC8gZGlzdCkgKiBiYXNlU3BlZWQgKyBwZXJwWSAqIHdvYmJsZSkgKiBzbG93TXVsdDtcbiAgICAgICAgYi54ICs9IGIudnggKiBkdDtcbiAgICAgICAgYi55ICs9IGIudnkgKiBkdDtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIC8vIExhdGNoZWQgb250byBIeXBvdGhhbGFtaWMgQ29yZSBcdTIwMTQgZHJhaW4gdGlzc3VlIGhlYWx0aC9oeWRyYXRpb24hXG4gICAgICAgIGNvbnN0IGRwcyA9IGIua2luZCA9PT0gJ2JhY2lsbHVzJyA/IDUuMiA6IDMuNjtcbiAgICAgICAgdGhpcy5oeWRyYXRpb24gPSBNYXRoLm1heCgwLCB0aGlzLmh5ZHJhdGlvbiAtIGRwcyAqIGR0KTtcbiAgICAgICAgaWYgKE1hdGgucmFuZG9tKCkgPCBkdCAqIDIuMikge1xuICAgICAgICAgIHRoaXMuc2Z4LnBsYXkoJ2RhbWFnZScsIHsgdm9sdW1lOiAwLjM1LCBtaW5HYXBNczogMzIwIH0pO1xuICAgICAgICAgIHRoaXMuc3Bhd25CdXJzdChiLngsIGIueSwgMHhmZjJlNTUsIDMpO1xuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIC8vIFNvZnQgc2VwYXJhdGlvbiBiZXR3ZWVuIGJhY3RlcmlhXG4gICAgICBmb3IgKGxldCBqID0gMDsgaiA8IHRoaXMuYmFjdGVyaWEubGVuZ3RoOyBqKyspIHtcbiAgICAgICAgaWYgKGkgPT09IGopIGNvbnRpbnVlO1xuICAgICAgICBjb25zdCBvdGhlciA9IHRoaXMuYmFjdGVyaWFbal07XG4gICAgICAgIGNvbnN0IHN4ID0gYi54IC0gb3RoZXIueDtcbiAgICAgICAgY29uc3Qgc3kgPSBiLnkgLSBvdGhlci55O1xuICAgICAgICBjb25zdCBzZCA9IE1hdGguaHlwb3Qoc3gsIHN5KTtcbiAgICAgICAgY29uc3QgbWluU2VwID0gKGIucmFkaXVzICsgb3RoZXIucmFkaXVzKSAqIDAuOTU7XG4gICAgICAgIGlmIChzZCA+IDAuMSAmJiBzZCA8IG1pblNlcCkge1xuICAgICAgICAgIGNvbnN0IHB1c2ggPSAoKG1pblNlcCAtIHNkKSAvIG1pblNlcCkgKiA0OCAqIGR0O1xuICAgICAgICAgIGIueCArPSAoc3ggLyBzZCkgKiBwdXNoO1xuICAgICAgICAgIGIueSArPSAoc3kgLyBzZCkgKiBwdXNoO1xuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIGIueCA9IGNsYW1wKGIueCwgMjgsIHRoaXMudmlld1cgLSAxMTApO1xuICAgICAgYi55ID0gY2xhbXAoYi55LCA2OCwgdGhpcy52aWV3SCAtIDM2KTtcbiAgICAgIGIuc3ByaXRlLnNldFBvc2l0aW9uKGIueCwgYi55KTtcblxuICAgICAgaWYgKGIua2luZCA9PT0gJ2JhY2lsbHVzJykge1xuICAgICAgICBiLnNwcml0ZS5yb3RhdGlvbiA9IE1hdGguYXRhbjIoZHksIGR4KTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGIuc3ByaXRlLnJvdGF0aW9uICs9IGR0ICogMC41NTtcbiAgICAgIH1cblxuICAgICAgLy8gQmFjdGVyaWFsIHJlcGxpY2F0aW9uIHByb2dyZXNzIChkcmFtYXRpY2FsbHkgc2xvd2VkIGJ5IGZldmVyISlcbiAgICAgIGIucmVwUHJvZ3Jlc3MgKz0gKGR0IC8gYi5yZXBEdXJhdGlvbikgKiByZXBNdWx0ICogKGIuc2lwaG9uZWQgPyAwLjM1IDogMS4wKTtcbiAgICAgIGlmIChiLnJlcFByb2dyZXNzID49IDEgJiYgdGhpcy5iYWN0ZXJpYS5sZW5ndGggKyBuZXdseURpdmlkZWQubGVuZ3RoIDwgMzQpIHtcbiAgICAgICAgYi5yZXBQcm9ncmVzcyA9IDA7XG4gICAgICAgIGNvbnN0IGFuZ2xlID0gTWF0aC5yYW5kb20oKSAqIE1hdGguUEkgKiAyO1xuICAgICAgICBuZXdseURpdmlkZWQucHVzaCh7XG4gICAgICAgICAga2luZDogYi5raW5kLFxuICAgICAgICAgIHg6IGNsYW1wKGIueCArIE1hdGguY29zKGFuZ2xlKSAqIDI4ICogdGhpcy5hcmVuYVNjYWxlLCAzNiwgdGhpcy52aWV3VyAtIDEyMCksXG4gICAgICAgICAgeTogY2xhbXAoYi55ICsgTWF0aC5zaW4oYW5nbGUpICogMjggKiB0aGlzLmFyZW5hU2NhbGUsIDc2LCB0aGlzLnZpZXdIIC0gNDYpLFxuICAgICAgICB9KTtcbiAgICAgICAgdGhpcy5zcGF3bkZsb2F0aW5nVGV4dChiLngsIGIueSAtIDIyLCAnRElWSURFRCEnLCAnI2E2ZmY0ZCcsIDEyKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICBmb3IgKGNvbnN0IGNoaWxkIG9mIG5ld2x5RGl2aWRlZCkge1xuICAgICAgdGhpcy5zcGF3bkJhY3Rlcml1bShjaGlsZC5raW5kLCBjaGlsZC54LCBjaGlsZC55KTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZVN3ZWF0QmVhZHMoZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIC8vIFNwYXduIGdsb3dpbmcgb3JhbmdlIHRoZXJtYWwgc3dlYXQgYmVhZHMgYXJvdW5kIHNjcmVlbiBlZGdlcyBhcyBoZWF0IHN0cmVzcyByaXNlc1xuICAgIGlmICh0aGlzLmNvcmVUZW1wID49IDM4LjIpIHtcbiAgICAgIGNvbnN0IGhlYXRGYWN0b3IgPSBjbGFtcCgodGhpcy5jb3JlVGVtcCAtIDM4LjApIC8gMi42LCAwLjI1LCAxLjUpO1xuICAgICAgdGhpcy5zd2VhdFNwYXduVGltZXIgLT0gZHQgKiBoZWF0RmFjdG9yO1xuICAgICAgaWYgKHRoaXMuc3dlYXRTcGF3blRpbWVyIDw9IDApIHtcbiAgICAgICAgdGhpcy5zcGF3blN3ZWF0QmVhZCgpO1xuICAgICAgICB0aGlzLnN3ZWF0U3Bhd25UaW1lciA9IDIuNDU7XG4gICAgICB9XG4gICAgfVxuXG4gICAgZm9yIChsZXQgaSA9IHRoaXMuc3dlYXRCZWFkcy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3Qgc2IgPSB0aGlzLnN3ZWF0QmVhZHNbaV07XG4gICAgICBzYi5hZ2UgKz0gZHQ7XG4gICAgICBzYi5wdWxzZVBoYXNlICs9IGR0ICogNC44O1xuICAgICAgY29uc3Qgc2NhbGUgPSAwLjIgKiB0aGlzLmFyZW5hU2NhbGUgKiAoMSArIE1hdGguc2luKHNiLnB1bHNlUGhhc2UpICogMC4xKTtcbiAgICAgIHNiLnNwcml0ZS5zZXRTY2FsZShzY2FsZSk7XG5cbiAgICAgIGNvbnN0IHJlbWFpbiA9IHNiLm1heEFnZSAtIHNiLmFnZTtcbiAgICAgIGlmIChyZW1haW4gPCAxLjUpIHtcbiAgICAgICAgc2Iuc3ByaXRlLnNldEFscGhhKGNsYW1wKHJlbWFpbiAvIDEuNSwgMC4yLCAxKSk7XG4gICAgICB9XG5cbiAgICAgIGlmIChzYi5hZ2UgPj0gc2IubWF4QWdlKSB7XG4gICAgICAgIC8vIEV2YXBvcmF0ZWQgdW5wb3BwZWRcbiAgICAgICAgaWYgKHRoaXMuY29yZVRlbXAgPj0gMzkuOCkge1xuICAgICAgICAgIHRoaXMuaHlkcmF0aW9uID0gTWF0aC5tYXgoMCwgdGhpcy5oeWRyYXRpb24gLSAxLjgpO1xuICAgICAgICB9XG4gICAgICAgIHNiLnNwcml0ZS5kZXN0cm95KCk7XG4gICAgICAgIHRoaXMuc3dlYXRCZWFkcy5zcGxpY2UoaSwgMSk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVFZmZlY3RzKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBmb3IgKGxldCBpID0gdGhpcy5tb3Rlcy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3QgbSA9IHRoaXMubW90ZXNbaV07XG4gICAgICBtLmxpZmUgLT0gZHQ7XG4gICAgICBpZiAobS5saWZlIDw9IDApIHtcbiAgICAgICAgdGhpcy5tb3Rlcy5zcGxpY2UoaSwgMSk7XG4gICAgICAgIGNvbnRpbnVlO1xuICAgICAgfVxuICAgICAgbS54ICs9IG0udnggKiBkdDtcbiAgICAgIG0ueSArPSBtLnZ5ICogZHQ7XG4gICAgICBtLnZ4ICo9IDAuOTY7XG4gICAgICBtLnZ5ICo9IDAuOTY7XG4gICAgfVxuXG4gICAgZm9yIChsZXQgaSA9IHRoaXMuc2hvY2t3YXZlcy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3Qgc3cgPSB0aGlzLnNob2Nrd2F2ZXNbaV07XG4gICAgICBzdy5saWZlIC09IGR0O1xuICAgICAgaWYgKHN3LmxpZmUgPD0gMCkge1xuICAgICAgICB0aGlzLnNob2Nrd2F2ZXMuc3BsaWNlKGksIDEpO1xuICAgICAgICBjb250aW51ZTtcbiAgICAgIH1cbiAgICAgIGNvbnN0IHAgPSAxIC0gc3cubGlmZSAvIHN3Lm1heExpZmU7XG4gICAgICBzdy5yYWRpdXMgPSBQaGFzZXIuTWF0aC5MaW5lYXIodGhpcy5jb3JlUmFkaXVzICogMC41LCBzdy5tYXhSYWRpdXMsIHApO1xuICAgIH1cblxuICAgIGZvciAobGV0IGkgPSB0aGlzLmZsb2F0aW5nTGFiZWxzLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCBmbCA9IHRoaXMuZmxvYXRpbmdMYWJlbHNbaV07XG4gICAgICBmbC5saWZlIC09IGR0O1xuICAgICAgaWYgKGZsLmxpZmUgPD0gMCkge1xuICAgICAgICBmbC50ZXh0LmRlc3Ryb3koKTtcbiAgICAgICAgdGhpcy5mbG9hdGluZ0xhYmVscy5zcGxpY2UoaSwgMSk7XG4gICAgICAgIGNvbnRpbnVlO1xuICAgICAgfVxuICAgICAgZmwudGV4dC55ICs9IGZsLnZ5ICogZHQ7XG4gICAgICBmbC50ZXh0LnNldEFscGhhKGNsYW1wKGZsLmxpZmUgLyBmbC5tYXhMaWZlLCAwLCAxKSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJXb3JsZEZ4KCk6IHZvaWQge1xuICAgIGNvbnN0IGJhY2sgPSB0aGlzLmZ4QmFja0dmeDtcbiAgICBjb25zdCBmcm9udCA9IHRoaXMuZnhGcm9udEdmeDtcbiAgICBjb25zdCB2aWcgPSB0aGlzLnZpZ25ldHRlR2Z4O1xuICAgIGJhY2suY2xlYXIoKTtcbiAgICBmcm9udC5jbGVhcigpO1xuICAgIHZpZy5jbGVhcigpO1xuXG4gICAgLy8gQW1iaWVudCBibG9vZHN0cmVhbSBtb3Rlc1xuICAgIGZvciAoY29uc3QgZCBvZiB0aGlzLmFtYmllbnREdXN0KSB7XG4gICAgICBiYWNrLmZpbGxTdHlsZSgweGZmYzk4YiwgZC5hKTtcbiAgICAgIGJhY2suZmlsbENpcmNsZShkLngsIGQueSwgZC5yKTtcbiAgICB9XG5cbiAgICAvLyBUaGVybWFsIGF1cmEgcmluZ3MgYXJvdW5kIHRoZSBIeXBvdGhhbGFtaWMgQ29yZVxuICAgIGNvbnN0IHpvbmUgPSBnZXRUaGVybWFsWm9uZSh0aGlzLmNvcmVUZW1wKTtcbiAgICBjb25zdCBhdXJhQ29sb3IgPVxuICAgICAgem9uZSA9PT0gJ2h5cGVydGhlcm1pYSdcbiAgICAgICAgPyAweGZmMmU1NVxuICAgICAgICA6IHpvbmUgPT09ICdoaWdoJ1xuICAgICAgICAgID8gMHhmZjZiMzVcbiAgICAgICAgICA6IHpvbmUgPT09ICdvcHRpbWFsJ1xuICAgICAgICAgICAgPyAweGZmYjM0N1xuICAgICAgICAgICAgOiAweDRjZThkODtcblxuICAgIGNvbnN0IGhlYXROb3JtID0gY2xhbXAoKHRoaXMuY29yZVRlbXAgLSBUSEVSTUFMLk1JTl9URU1QKSAvIChUSEVSTUFMLk1BWF9URU1QIC0gVEhFUk1BTC5NSU5fVEVNUCksIDAsIDEpO1xuICAgIGNvbnN0IGF1cmFSYWRpdXMgPSAoNjYgKyBoZWF0Tm9ybSAqIDU4KSAqIHRoaXMuYXJlbmFTY2FsZTtcbiAgICBiYWNrLmZpbGxTdHlsZShhdXJhQ29sb3IsIDAuMSArIGhlYXROb3JtICogMC4xMik7XG4gICAgYmFjay5maWxsQ2lyY2xlKHRoaXMuY3gsIHRoaXMuY3ksIGF1cmFSYWRpdXMpO1xuICAgIGJhY2subGluZVN0eWxlKDIsIGF1cmFDb2xvciwgMC40MiArIE1hdGguc2luKHRoaXMuZWxhcHNlZFRpbWUgKiA0KSAqIDAuMTYpO1xuICAgIGJhY2suc3Ryb2tlQ2lyY2xlKHRoaXMuY3gsIHRoaXMuY3ksIHRoaXMuY29yZVJhZGl1cyAqIDEuMTgpO1xuICAgIGJhY2subGluZVN0eWxlKDEuNSwgYXVyYUNvbG9yLCAwLjIpO1xuICAgIGJhY2suc3Ryb2tlQ2lyY2xlKHRoaXMuY3gsIHRoaXMuY3ksIGF1cmFSYWRpdXMpO1xuXG4gICAgLy8gUmVwbGljYXRpb24gcHJvZ3Jlc3MgYXJjcyAmIEhQIHBpcHMgb24gYmFjdGVyaWFcbiAgICBmb3IgKGNvbnN0IGIgb2YgdGhpcy5iYWN0ZXJpYSkge1xuICAgICAgY29uc3QgciA9IGIucmFkaXVzICsgNSAqIHRoaXMuYXJlbmFTY2FsZTtcbiAgICAgIC8vIFJlcGxpY2F0aW9uIHJpbmcgKGNoYXJ0cmV1c2UgZ3JlZW4pXG4gICAgICBpZiAoYi5yZXBQcm9ncmVzcyA+IDAuMDQpIHtcbiAgICAgICAgZnJvbnQubGluZVN0eWxlKDIuNSwgMHhhNmZmNGQsIDAuNzIpO1xuICAgICAgICBmcm9udC5iZWdpblBhdGgoKTtcbiAgICAgICAgZnJvbnQuYXJjKGIueCwgYi55LCByLCAtTWF0aC5QSSAvIDIsIC1NYXRoLlBJIC8gMiArIE1hdGguUEkgKiAyICogY2xhbXAoYi5yZXBQcm9ncmVzcywgMCwgMSksIGZhbHNlKTtcbiAgICAgICAgZnJvbnQuc3Ryb2tlUGF0aCgpO1xuICAgICAgfVxuICAgICAgLy8gU3VidGxlIEhQIGJhciB3aGVuIGRhbWFnZWRcbiAgICAgIGlmIChiLmhwIDwgYi5tYXhIcCkge1xuICAgICAgICBjb25zdCBidyA9IDM0ICogdGhpcy5hcmVuYVNjYWxlO1xuICAgICAgICBjb25zdCBiaCA9IDQ7XG4gICAgICAgIGNvbnN0IGJ4ID0gYi54IC0gYncgKiAwLjU7XG4gICAgICAgIGNvbnN0IGJ5ID0gYi55ICsgYi5yYWRpdXMgKyA4O1xuICAgICAgICBmcm9udC5maWxsU3R5bGUoMHgxNjA2MGIsIDAuNzUpO1xuICAgICAgICBmcm9udC5maWxsUmVjdChieCAtIDEsIGJ5IC0gMSwgYncgKyAyLCBiaCArIDIpO1xuICAgICAgICBmcm9udC5maWxsU3R5bGUoMHhmZjU5NzgsIDAuOTIpO1xuICAgICAgICBmcm9udC5maWxsUmVjdChieCwgYnksIGJ3ICogY2xhbXAoYi5ocCAvIGIubWF4SHAsIDAsIDEpLCBiaCk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gR2xvd2luZyBoYWxvIHJpbmdzIGFyb3VuZCBUaGVybWFsIFN3ZWF0IEJlYWRzXG4gICAgZm9yIChjb25zdCBzYiBvZiB0aGlzLnN3ZWF0QmVhZHMpIHtcbiAgICAgIGNvbnN0IHJpcHBsZSA9ICgyNiArIE1hdGguc2luKHNiLnB1bHNlUGhhc2UpICogNikgKiB0aGlzLmFyZW5hU2NhbGU7XG4gICAgICBmcm9udC5saW5lU3R5bGUoMiwgMHhmZmE2M2QsIDAuNTUpO1xuICAgICAgZnJvbnQuc3Ryb2tlQ2lyY2xlKHNiLngsIHNiLnksIHJpcHBsZSk7XG4gICAgfVxuXG4gICAgLy8gRnJvemVuIGljeSByaW5ncyBvbiBpbW11bmUgY2VsbHMgZHVyaW5nIEZldmVyIEJyZWFrXG4gICAgaWYgKHRoaXMuZmV2ZXJCcmVha1RpbWVyID4gMCkge1xuICAgICAgZm9yIChjb25zdCBpYyBvZiB0aGlzLmltbXVuZUNlbGxzKSB7XG4gICAgICAgIGZyb250LmxpbmVTdHlsZSgyLjUsIDB4NmRlOGZmLCAwLjg1KTtcbiAgICAgICAgZnJvbnQuc3Ryb2tlQ2lyY2xlKGljLngsIGljLnksIDI2ICogdGhpcy5hcmVuYVNjYWxlKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBQYXJhc2l0aWMgU2lwaG9uIGZpZWxkICYgdGV0aGVyIGJlYW1zXG4gICAgaWYgKHRoaXMucG9pbnRlckRvd24gJiYgdGhpcy5zY3JlZW4gPT09ICdwbGF5aW5nJykge1xuICAgICAgY29uc3Qgc2lwaG9uUmFkaXVzID0gMTM1ICogdGhpcy5hcmVuYVNjYWxlO1xuICAgICAgZnJvbnQuZmlsbFN0eWxlKDB4ZmZkOTdkLCAwLjA2KTtcbiAgICAgIGZyb250LmZpbGxDaXJjbGUodGhpcy5wb2ludGVyWCwgdGhpcy5wb2ludGVyWSwgc2lwaG9uUmFkaXVzKTtcbiAgICAgIGZyb250LmxpbmVTdHlsZSgxLjgsIDB4ZmZkOTdkLCAwLjQ1KTtcbiAgICAgIGZyb250LnN0cm9rZUNpcmNsZSh0aGlzLnBvaW50ZXJYLCB0aGlzLnBvaW50ZXJZLCBzaXBob25SYWRpdXMpO1xuICAgICAgZnJvbnQubGluZVN0eWxlKDIsIDB4NGNlOGQ4LCAwLjgpO1xuICAgICAgZnJvbnQuc3Ryb2tlQ2lyY2xlKHRoaXMucG9pbnRlclgsIHRoaXMucG9pbnRlclksIDE2ICogdGhpcy5hcmVuYVNjYWxlKTtcblxuICAgICAgZm9yIChjb25zdCBiIG9mIHRoaXMuYmFjdGVyaWEpIHtcbiAgICAgICAgaWYgKCFiLnNpcGhvbmVkKSBjb250aW51ZTtcbiAgICAgICAgLy8gQ3JhY2tsaW5nIGVuZXJneSB0ZXRoZXIgZnJvbSBiYWN0ZXJpdW0gLT4gcG9pbnRlciAtPiBjb3JlXG4gICAgICAgIGZyb250LmxpbmVTdHlsZSg0LCAweGZmYjM0NywgMC4zMik7XG4gICAgICAgIGZyb250LmxpbmVCZXR3ZWVuKGIueCwgYi55LCB0aGlzLnBvaW50ZXJYLCB0aGlzLnBvaW50ZXJZKTtcbiAgICAgICAgZnJvbnQubGluZVN0eWxlKDIsIDB4ZmZmNWMwLCAwLjkyKTtcbiAgICAgICAgZnJvbnQubGluZUJldHdlZW4oYi54LCBiLnksIHRoaXMucG9pbnRlclgsIHRoaXMucG9pbnRlclkpO1xuXG4gICAgICAgIGZyb250LmxpbmVTdHlsZSgzLCAweDRjZThkOCwgMC4zNSk7XG4gICAgICAgIGZyb250LmxpbmVCZXR3ZWVuKHRoaXMucG9pbnRlclgsIHRoaXMucG9pbnRlclksIHRoaXMuY3gsIHRoaXMuY3kpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIFNob2Nrd2F2ZSByaW5nc1xuICAgIGZvciAoY29uc3Qgc3cgb2YgdGhpcy5zaG9ja3dhdmVzKSB7XG4gICAgICBjb25zdCBhbHBoYSA9IGNsYW1wKHN3LmxpZmUgLyBzdy5tYXhMaWZlLCAwLCAxKTtcbiAgICAgIGZyb250LmxpbmVTdHlsZSg0ICogYWxwaGEgKyAxLCBzdy5jb2xvciwgYWxwaGEgKiAwLjg1KTtcbiAgICAgIGZyb250LnN0cm9rZUNpcmNsZShzdy54LCBzdy55LCBzdy5yYWRpdXMpO1xuICAgIH1cblxuICAgIC8vIFBhcnRpY2xlc1xuICAgIGZvciAoY29uc3QgbSBvZiB0aGlzLm1vdGVzKSB7XG4gICAgICBjb25zdCBhID0gY2xhbXAobS5saWZlIC8gbS5tYXhMaWZlLCAwLCAxKSAqIG0uYWxwaGE7XG4gICAgICBmcm9udC5maWxsU3R5bGUobS5jb2xvciwgYSk7XG4gICAgICBmcm9udC5maWxsQ2lyY2xlKG0ueCwgbS55LCBtLnNpemUpO1xuICAgIH1cblxuICAgIC8vIFNjcmVlbi1lZGdlIHRoZXJtYWwgdmlnbmV0dGUgKGFtYmVyIGdsb3cgaW4gaGlnaCBmZXZlciwgcHVsc2luZyBjcmltc29uIGluIGh5cGVydGhlcm1pYSlcbiAgICBpZiAodGhpcy5zY3JlZW4gPT09ICdwbGF5aW5nJykge1xuICAgICAgaWYgKHpvbmUgPT09ICdoeXBlcnRoZXJtaWEnKSB7XG4gICAgICAgIGNvbnN0IHB1bHNlID0gMC4yMiArIE1hdGguc2luKHRoaXMuZWxhcHNlZFRpbWUgKiA5KSAqIDAuMTI7XG4gICAgICAgIHZpZy5saW5lU3R5bGUoMjYsIDB4ZmYxZjRmLCBwdWxzZSk7XG4gICAgICAgIHZpZy5zdHJva2VSZWN0KDAsIDAsIHRoaXMudmlld1csIHRoaXMudmlld0gpO1xuICAgICAgfSBlbHNlIGlmICh6b25lID09PSAnaGlnaCcpIHtcbiAgICAgICAgdmlnLmxpbmVTdHlsZSgxNiwgMHhmZjZiMzUsIDAuMTYpO1xuICAgICAgICB2aWcuc3Ryb2tlUmVjdCgwLCAwLCB0aGlzLnZpZXdXLCB0aGlzLnZpZXdIKTtcbiAgICAgIH0gZWxzZSBpZiAodGhpcy5mZXZlckJyZWFrVGltZXIgPiAwKSB7XG4gICAgICAgIHZpZy5saW5lU3R5bGUoMTgsIDB4NGNlOGQ4LCAwLjIyKTtcbiAgICAgICAgdmlnLnN0cm9rZVJlY3QoMCwgMCwgdGhpcy52aWV3VywgdGhpcy52aWV3SCk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHVibGljIGdldEh1ZFNuYXBzaG90KCk6IEh1ZFNuYXBzaG90IHtcbiAgICBjb25zdCB6b25lID0gZ2V0VGhlcm1hbFpvbmUodGhpcy5jb3JlVGVtcCk7XG4gICAgbGV0IGFsZXJ0VGV4dCA9ICcnO1xuICAgIGxldCBhbGVydFRvbmU6ICdub3JtYWwnIHwgJ2RhbmdlcicgfCAnY29vbCcgPSAnbm9ybWFsJztcblxuICAgIGlmICh0aGlzLmJhbm5lck92ZXJyaWRlVGltZXIgPiAwKSB7XG4gICAgICBhbGVydFRleHQgPSB0aGlzLmJhbm5lck92ZXJyaWRlVGV4dDtcbiAgICAgIGFsZXJ0VG9uZSA9IHRoaXMuYmFubmVyT3ZlcnJpZGVUb25lO1xuICAgIH0gZWxzZSBpZiAoem9uZSA9PT0gJ2h5cGVydGhlcm1pYScpIHtcbiAgICAgIGFsZXJ0VGV4dCA9ICdIWVBFUlRIRVJNSUEgREFOR0VSICg+NDAuNVx1MDBCMEMpIFx1MjAxNCBDT09MIERPV04hJztcbiAgICAgIGFsZXJ0VG9uZSA9ICdkYW5nZXInO1xuICAgIH0gZWxzZSBpZiAodGhpcy5tZXRhYm9saWNDcmFzaCkge1xuICAgICAgYWxlcnRUZXh0ID0gJ01FVEFCT0xJQyBDUkFTSCBcdTIwMTQgQ09PTCBCRUxPVyAzNy41XHUwMEIwQyBPUiBTSVBIT04nO1xuICAgICAgYWxlcnRUb25lID0gJ2Rhbmdlcic7XG4gICAgfSBlbHNlIGlmICh0aGlzLmZldmVyQnJlYWtUaW1lciA+IDApIHtcbiAgICAgIGFsZXJ0VGV4dCA9IGBGRVZFUiBCUkVBSyBcdTIwMTQgSU1NVU5FIENFTExTIFNUVU5ORUQgKCR7dGhpcy5mZXZlckJyZWFrVGltZXIudG9GaXhlZCgxKX1zKWA7XG4gICAgICBhbGVydFRvbmUgPSAnY29vbCc7XG4gICAgfSBlbHNlIGlmICh0aGlzLnNpcGhvbmluZ0NvdW50ID4gMCkge1xuICAgICAgYWxlcnRUZXh0ID0gYFBBUkFTSVRJQyBTSVBIT04gQUNUSVZFICgrJHtNYXRoLnJvdW5kKHRoaXMuc2lwaG9uaW5nQ291bnQgKiAxNy41KX0gRU5FUkdZL1MpYDtcbiAgICAgIGFsZXJ0VG9uZSA9ICdub3JtYWwnO1xuICAgIH1cblxuICAgIHJldHVybiB7XG4gICAgICBzY3JlZW46IHRoaXMuc2NyZWVuLFxuICAgICAgd2F2ZTogdGhpcy53YXZlLFxuICAgICAgdG90YWxXYXZlczogVE9UQUxfQ0FNUEFJR05fV0FWRVMsXG4gICAgICBlbmRsZXNzOiB0aGlzLmVuZGxlc3MsXG4gICAgICBzY29yZTogdGhpcy5zY29yZSxcbiAgICAgIGtpbGxzOiB0aGlzLmtpbGxzLFxuICAgICAgcGF0aG9nZW5zUmVtYWluaW5nOiB0aGlzLmJhY3RlcmlhLmxlbmd0aCArIHRoaXMuc3Bhd25RdWV1ZS5sZW5ndGgsXG4gICAgICBjb3JlVGVtcDogdGhpcy5jb3JlVGVtcCxcbiAgICAgIHRhcmdldFRlbXA6IHRoaXMudGFyZ2V0VGVtcCxcbiAgICAgIHBlYWtUZW1wOiB0aGlzLnBlYWtUZW1wLFxuICAgICAgem9uZSxcbiAgICAgIGVuZXJneTogdGhpcy5lbmVyZ3ksXG4gICAgICBoeWRyYXRpb246IHRoaXMuaHlkcmF0aW9uLFxuICAgICAgbWV0YWJvbGljQ3Jhc2g6IHRoaXMubWV0YWJvbGljQ3Jhc2gsXG4gICAgICBmZXZlckJyZWFrQWN0aXZlOiB0aGlzLmZldmVyQnJlYWtUaW1lciA+IDAsXG4gICAgICBmZXZlckJyZWFrQ29vbGRvd246IHRoaXMuZmV2ZXJCcmVha0Nvb2xkb3duLFxuICAgICAgZmV2ZXJCcmVha1JlYWR5OiB0aGlzLmNvcmVUZW1wID49IFRIRVJNQUwuRkVWRVJfQlJFQUtfTUlOX1RFTVAgJiYgdGhpcy5mZXZlckJyZWFrQ29vbGRvd24gPD0gMCAmJiB0aGlzLmZldmVyQnJlYWtUaW1lciA8PSAwLFxuICAgICAgc2lwaG9uaW5nQ291bnQ6IHRoaXMuc2lwaG9uaW5nQ291bnQsXG4gICAgICBhbGVydFRleHQsXG4gICAgICBhbGVydFRvbmUsXG4gICAgICBlbmRSZWFzb246IHRoaXMuZW5kUmVhc29uLFxuICAgIH07XG4gIH1cblxuICBwdWJsaWMgZ2V0RGVidWdTdGF0ZSgpIHtcbiAgICByZXR1cm4ge1xuICAgICAgc2NyZWVuOiB0aGlzLnNjcmVlbixcbiAgICAgIHNjb3JlOiB0aGlzLnNjb3JlLFxuICAgICAgbGl2ZXM6IE1hdGguY2VpbCh0aGlzLmh5ZHJhdGlvbiksXG4gICAgICB3YXZlOiB0aGlzLndhdmUsXG4gICAgICBjb3JlVGVtcDogTnVtYmVyKHRoaXMuY29yZVRlbXAudG9GaXhlZCgyKSksXG4gICAgICB0YXJnZXRUZW1wOiBOdW1iZXIodGhpcy50YXJnZXRUZW1wLnRvRml4ZWQoMikpLFxuICAgICAgZW5lcmd5OiBOdW1iZXIodGhpcy5lbmVyZ3kudG9GaXhlZCgxKSksXG4gICAgICBoeWRyYXRpb246IE51bWJlcih0aGlzLmh5ZHJhdGlvbi50b0ZpeGVkKDEpKSxcbiAgICAgIG1ldGFib2xpY0NyYXNoOiB0aGlzLm1ldGFib2xpY0NyYXNoLFxuICAgICAgZmV2ZXJCcmVha0FjdGl2ZTogdGhpcy5mZXZlckJyZWFrVGltZXIgPiAwLFxuICAgICAgcGF0aG9nZW5zOiB0aGlzLmJhY3RlcmlhLmxlbmd0aCArIHRoaXMuc3Bhd25RdWV1ZS5sZW5ndGgsXG4gICAgICBzd2VhdEJlYWRzOiB0aGlzLnN3ZWF0QmVhZHMubGVuZ3RoLFxuICAgICAgcGxheWVyOiB7IHg6IE1hdGgucm91bmQodGhpcy5jeCksIHk6IE1hdGgucm91bmQodGhpcy5jeSkgfSxcbiAgICB9O1xuICB9XG5cbiAgcHJpdmF0ZSBlbWl0SHVkKCk6IHZvaWQge1xuICAgIHRoaXMub25IdWRVcGRhdGUodGhpcy5nZXRIdWRTbmFwc2hvdCgpKTtcbiAgfVxufVxuIiwgImltcG9ydCB0eXBlIHsgVGhlcm1hbFpvbmUsIFdhdmVEZWZpbml0aW9uIH0gZnJvbSAnLi90eXBlcyc7XG5cbmV4cG9ydCBjb25zdCBUSEVSTUFMID0ge1xuICBNSU5fVEVNUDogMzYuNSxcbiAgQkFTRV9URU1QOiAzNy4wLFxuICBPUFRJTUFMX01JTjogMzcuOCxcbiAgT1BUSU1BTF9QRUFLOiAzOS4wLFxuICBISUdIX0ZFVkVSOiAzOS41LFxuICBIWVBFUlRIRVJNSUE6IDQwLjUsXG4gIEVNRVJHRU5DWV9CUkVBSzogNDEuMzUsXG4gIE1BWF9URU1QOiA0MS41LFxuICBIRUFUX1JBVEU6IDEuNTUsICAgICAgLy8gXHUwMEIwQy9zZWMgbWF4IGNsaW1iIHNwZWVkXG4gIENPT0xfUkFURTogMS4yNSwgICAgICAvLyBcdTAwQjBDL3NlYyBwYXNzaXZlIGNvb2xpbmcgc3BlZWRcbiAgQ1JBU0hfUkVDT1ZFUllfVEVNUDogMzcuNSxcbiAgQ1JBU0hfUkVDT1ZFUllfRU5FUkdZOiAyNCxcbiAgRkVWRVJfQlJFQUtfTUlOX1RFTVA6IDM4LjAsXG4gIEZFVkVSX0JSRUFLX1NUVU46IDIuNSxcbiAgRkVWRVJfQlJFQUtfQ09PTERPV046IDkuMCxcbn0gYXMgY29uc3Q7XG5cbmV4cG9ydCBjb25zdCBUT1RBTF9DQU1QQUlHTl9XQVZFUyA9IDU7XG5cbmV4cG9ydCBjb25zdCBXQVZFX0RFRlM6IFdhdmVEZWZpbml0aW9uW10gPSBbXG4gIHsgd2F2ZTogMSwgY29jY3VzQ291bnQ6IDYsIGJhY2lsbHVzQ291bnQ6IDAsIHNwYXduSW50ZXJ2YWw6IDEuNSwgaHBTY2FsZTogMS4wLCByZXBSYXRlU2NhbGU6IDAuOSB9LFxuICB7IHdhdmU6IDIsIGNvY2N1c0NvdW50OiA3LCBiYWNpbGx1c0NvdW50OiAyLCBzcGF3bkludGVydmFsOiAxLjM1LCBocFNjYWxlOiAxLjA4LCByZXBSYXRlU2NhbGU6IDEuMCB9LFxuICB7IHdhdmU6IDMsIGNvY2N1c0NvdW50OiA4LCBiYWNpbGx1c0NvdW50OiA0LCBzcGF3bkludGVydmFsOiAxLjIsIGhwU2NhbGU6IDEuMTYsIHJlcFJhdGVTY2FsZTogMS4wOCB9LFxuICB7IHdhdmU6IDQsIGNvY2N1c0NvdW50OiA5LCBiYWNpbGx1c0NvdW50OiA2LCBzcGF3bkludGVydmFsOiAxLjA4LCBocFNjYWxlOiAxLjI0LCByZXBSYXRlU2NhbGU6IDEuMTUgfSxcbiAgeyB3YXZlOiA1LCBjb2NjdXNDb3VudDogMTEsIGJhY2lsbHVzQ291bnQ6IDgsIHNwYXduSW50ZXJ2YWw6IDAuOTgsIGhwU2NhbGU6IDEuMzIsIHJlcFJhdGVTY2FsZTogMS4yMiB9LFxuXTtcblxuZXhwb3J0IGZ1bmN0aW9uIGdldFdhdmVEZWYod2F2ZTogbnVtYmVyKTogV2F2ZURlZmluaXRpb24ge1xuICBpZiAod2F2ZSA8PSBXQVZFX0RFRlMubGVuZ3RoKSB7XG4gICAgcmV0dXJuIFdBVkVfREVGU1t3YXZlIC0gMV07XG4gIH1cbiAgY29uc3QgZXh0cmEgPSB3YXZlIC0gV0FWRV9ERUZTLmxlbmd0aDtcbiAgcmV0dXJuIHtcbiAgICB3YXZlLFxuICAgIGNvY2N1c0NvdW50OiAxMSArIGV4dHJhICogMixcbiAgICBiYWNpbGx1c0NvdW50OiA4ICsgZXh0cmEgKiAyLFxuICAgIHNwYXduSW50ZXJ2YWw6IE1hdGgubWF4KDAuNjUsIDAuOTUgLSBleHRyYSAqIDAuMDYpLFxuICAgIGhwU2NhbGU6IDEuMzIgKyBleHRyYSAqIDAuMTIsXG4gICAgcmVwUmF0ZVNjYWxlOiAxLjIyICsgZXh0cmEgKiAwLjA4LFxuICB9O1xufVxuXG5leHBvcnQgZnVuY3Rpb24gZ2V0VGhlcm1hbFpvbmUodGVtcDogbnVtYmVyKTogVGhlcm1hbFpvbmUge1xuICBpZiAodGVtcCA+PSBUSEVSTUFMLkhZUEVSVEhFUk1JQSkgcmV0dXJuICdoeXBlcnRoZXJtaWEnO1xuICBpZiAodGVtcCA+PSBUSEVSTUFMLkhJR0hfRkVWRVIpIHJldHVybiAnaGlnaCc7XG4gIGlmICh0ZW1wID49IFRIRVJNQUwuT1BUSU1BTF9NSU4pIHJldHVybiAnb3B0aW1hbCc7XG4gIHJldHVybiAnYmFzZWxpbmUnO1xufVxuXG4vKipcbiAqIEltbXVuZSBjZWxsIHNwZWVkIG11bHRpcGxpZXI6XG4gKiAzNy4wXHUwMEIwQyAtPiAxLjB4XG4gKiAzOS4wXHUwMEIwQyAtPiAyLjM1eCAoc3dlZXQgc3BvdCEpXG4gKiA0MC41XHUwMEIwQyAtPiAyLjc1eCAob3ZlcmRyaXZlLCBidXQgZGFuZ2Vyb3VzKVxuICovXG5leHBvcnQgZnVuY3Rpb24gZ2V0SW1tdW5lU3BlZWRNdWx0KHRlbXA6IG51bWJlcik6IG51bWJlciB7XG4gIGNvbnN0IGRlbHRhID0gTWF0aC5tYXgoMCwgdGVtcCAtIFRIRVJNQUwuQkFTRV9URU1QKTtcbiAgaWYgKGRlbHRhIDw9IDIuMCkge1xuICAgIHJldHVybiAxLjAgKyAoZGVsdGEgLyAyLjApICogMS4zNTtcbiAgfVxuICByZXR1cm4gMi4zNSArIE1hdGgubWluKDEuNSwgZGVsdGEgLSAyLjApICogMC4yODtcbn1cblxuLyoqXG4gKiBCYWN0ZXJpYWwgcmVwbGljYXRpb24gc3BlZWQgbXVsdGlwbGllcjpcbiAqIDM3LjBcdTAwQjBDIC0+IDEuMHggKGZhc3QgZGl2aXNpb24pXG4gKiAzOS4wXHUwMEIwQyAtPiAwLjI4eCAoaGVhdmlseSBzdXBwcmVzc2VkKVxuICogNDAuNVx1MDBCMEMgLT4gMC4xMnggKG5lYXItaGFsdGVkKVxuICovXG5leHBvcnQgZnVuY3Rpb24gZ2V0QmFjdGVyaWFSZXBNdWx0KHRlbXA6IG51bWJlcik6IG51bWJlciB7XG4gIGNvbnN0IGRlbHRhID0gTWF0aC5tYXgoMCwgdGVtcCAtIFRIRVJNQUwuQkFTRV9URU1QKTtcbiAgcmV0dXJuIE1hdGgubWF4KDAuMSwgMS4wIC0gZGVsdGEgKiAwLjM2KTtcbn1cblxuLyoqXG4gKiBOZXQgbWV0YWJvbGljIGVuZXJneSBkZWx0YSBwZXIgc2Vjb25kIChwb3NpdGl2ZSA9IHJlZ2VuLCBuZWdhdGl2ZSA9IGRyYWluKS5cbiAqIDw9IDM3LjVcdTAwQjBDIHJlZ2VuZXJhdGVzIGNhbG9yaWVzIHN0ZWFkaWx5LlxuICogMzkuMFx1MDBCMEMgYnVybnMgfjcuMiBlbmVyZ3kvcy5cbiAqIDQwLjVcdTAwQjBDKyBidXJucyB+MTYrIGVuZXJneS9zLlxuICovXG5leHBvcnQgZnVuY3Rpb24gZ2V0TWV0YWJvbGljRGVsdGEodGVtcDogbnVtYmVyKTogbnVtYmVyIHtcbiAgaWYgKHRlbXAgPD0gMzcuNCkge1xuICAgIHJldHVybiA5LjUgKyAoMzcuNCAtIHRlbXApICogNC4wO1xuICB9XG4gIGNvbnN0IGFib3ZlID0gdGVtcCAtIDM3LjQ7XG4gIHJldHVybiAtKGFib3ZlICogMy4xICsgYWJvdmUgKiBhYm92ZSAqIDEuMTUpO1xufVxuXG4vKipcbiAqIEh5ZHJhdGlvbi9UaXNzdWUgZHJhaW4gcGVyIHNlY29uZCBmcm9tIGhlYXQgc3RyZXNzLlxuICogU2FmZSBiZWxvdyAzOS41XHUwMEIwQyAoZ2VudGxlIHJlY292ZXJ5IGJlbG93IDM3LjZcdTAwQjBDKS5cbiAqIEhpZ2ggZmV2ZXIgKDM5LjVcdTIwMTM0MC41XHUwMEIwQykgY2F1c2VzIG1pbGQgZGVoeWRyYXRpb24uXG4gKiBIeXBlcnRoZXJtaWEgKD40MC41XHUwMEIwQykgY2F1c2VzIHNldmVyZSB0aXNzdWUgZGFtYWdlIVxuICovXG5leHBvcnQgZnVuY3Rpb24gZ2V0SHlkcmF0aW9uRGVsdGEodGVtcDogbnVtYmVyKTogbnVtYmVyIHtcbiAgaWYgKHRlbXAgPD0gMzcuNikge1xuICAgIHJldHVybiAxLjY7XG4gIH1cbiAgaWYgKHRlbXAgPCBUSEVSTUFMLkhJR0hfRkVWRVIpIHtcbiAgICByZXR1cm4gMDtcbiAgfVxuICBpZiAodGVtcCA8IFRIRVJNQUwuSFlQRVJUSEVSTUlBKSB7XG4gICAgcmV0dXJuIC0oKHRlbXAgLSBUSEVSTUFMLkhJR0hfRkVWRVIpICogMS45KTtcbiAgfVxuICBjb25zdCBvdmVyID0gdGVtcCAtIFRIRVJNQUwuSFlQRVJUSEVSTUlBO1xuICByZXR1cm4gLSgyLjIgKyBvdmVyICogMTAuNSk7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBjbGFtcCh2OiBudW1iZXIsIG1pbjogbnVtYmVyLCBtYXg6IG51bWJlcik6IG51bWJlciB7XG4gIHJldHVybiBNYXRoLm1heChtaW4sIE1hdGgubWluKG1heCwgdikpO1xufVxuIiwgImltcG9ydCB7IFRIRVJNQUwsIGNsYW1wIH0gZnJvbSAnLi9jb25maWcnO1xuaW1wb3J0IHR5cGUgeyBIdWRTbmFwc2hvdCB9IGZyb20gJy4vdHlwZXMnO1xuXG5leHBvcnQgaW50ZXJmYWNlIEh1ZENhbGxiYWNrcyB7XG4gIG9uU3RhcnQ6ICgpID0+IHZvaWQ7XG4gIG9uUmVzdGFydDogKCkgPT4gdm9pZDtcbiAgb25Db250aW51ZUVuZGxlc3M6ICgpID0+IHZvaWQ7XG4gIG9uU2V0VGFyZ2V0VGVtcDogKHRlbXA6IG51bWJlcikgPT4gdm9pZDtcbiAgb25GZXZlckJyZWFrOiAoKSA9PiB2b2lkO1xuICBvblRvZ2dsZU11dGU6ICgpID0+IGJvb2xlYW47XG59XG5cbmV4cG9ydCBjbGFzcyBIdWRDb250cm9sbGVyIHtcbiAgcHJpdmF0ZSBodWRUb3AgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXRvcCcpITtcbiAgcHJpdmF0ZSBodWRCb3R0b20gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWJvdHRvbScpITtcbiAgcHJpdmF0ZSB0aGVybW9Eb2NrID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RoZXJtb3N0YXQtZG9jaycpITtcbiAgcHJpdmF0ZSBhbGVydEJhbm5lciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdhbGVydC1iYW5uZXInKSE7XG5cbiAgcHJpdmF0ZSB2YWxIeWRyYXRpb24gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndmFsLWh5ZHJhdGlvbicpITtcbiAgcHJpdmF0ZSBiYXJIeWRyYXRpb24gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYmFyLWh5ZHJhdGlvbicpITtcbiAgcHJpdmF0ZSB2YWxFbmVyZ3kgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndmFsLWVuZXJneScpITtcbiAgcHJpdmF0ZSBiYXJFbmVyZ3kgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYmFyLWVuZXJneScpITtcbiAgcHJpdmF0ZSB2YWxXYXZlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3ZhbC13YXZlJykhO1xuICBwcml2YXRlIHZhbFBhdGhvZ2VucyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd2YWwtcGF0aG9nZW5zJykhO1xuXG4gIHByaXZhdGUgdGVtcFJlYWRvdXQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndGVtcC1yZWFkb3V0JykhO1xuICBwcml2YXRlIHpvbmVCYWRnZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd6b25lLWJhZGdlJykhO1xuICBwcml2YXRlIHRhcmdldFJlYWRvdXQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndGFyZ2V0LXJlYWRvdXQnKSE7XG4gIHByaXZhdGUgdGhlcm1vUmFpbFdyYXAgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndGhlcm1vLXJhaWwtd3JhcCcpITtcbiAgcHJpdmF0ZSB0aGVybW9BY3R1YWxGaWxsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RoZXJtby1hY3R1YWwtZmlsbCcpITtcbiAgcHJpdmF0ZSB0aGVybW9Lbm9iID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RoZXJtby1rbm9iJykhO1xuXG4gIHByaXZhdGUgY29udHJvbEhpbnQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY29udHJvbC1oaW50JykhO1xuICBwcml2YXRlIGJ0bkZldmVyQnJlYWsgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWZldmVyLWJyZWFrJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuTXV0ZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tbXV0ZScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIHByaXZhdGUgdGl0bGVPdmVybGF5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RpdGxlLW92ZXJsYXknKSE7XG4gIHByaXZhdGUgYnRuU3RhcnQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXN0YXJ0JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBlbmRPdmVybGF5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2VuZC1vdmVybGF5JykhO1xuICBwcml2YXRlIGVuZEtpY2tlciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdlbmQta2lja2VyJykhO1xuICBwcml2YXRlIGVuZFRpdGxlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2VuZC10aXRsZScpITtcbiAgcHJpdmF0ZSBlbmRTdWIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZW5kLXN1YicpITtcbiAgcHJpdmF0ZSBlbmRXYXZlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2VuZC13YXZlJykhO1xuICBwcml2YXRlIGVuZEtpbGxzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2VuZC1raWxscycpITtcbiAgcHJpdmF0ZSBlbmRQZWFrID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2VuZC1wZWFrJykhO1xuICBwcml2YXRlIGJ0bkVuZGxlc3MgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWVuZGxlc3MnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5SZXN0YXJ0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1yZXN0YXJ0JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSByZWFkeSA9IGZhbHNlO1xuICBwcml2YXRlIGRyYWdnaW5nRGlhbCA9IGZhbHNlO1xuICBwcml2YXRlIGNhbGxiYWNrczogSHVkQ2FsbGJhY2tzO1xuXG4gIGNvbnN0cnVjdG9yKGNhbGxiYWNrczogSHVkQ2FsbGJhY2tzKSB7XG4gICAgdGhpcy5jYWxsYmFja3MgPSBjYWxsYmFja3M7XG4gICAgdGhpcy5idG5TdGFydC5kaXNhYmxlZCA9IHRydWU7XG4gICAgdGhpcy51cGRhdGVDb250cm9sQ29weSgpO1xuICAgIHRoaXMuYmluZEV2ZW50cygpO1xuICB9XG5cbiAgc2V0U2NlbmVSZWFkeSgpOiB2b2lkIHtcbiAgICB0aGlzLnJlYWR5ID0gdHJ1ZTtcbiAgICB0aGlzLmJ0blN0YXJ0LmRpc2FibGVkID0gZmFsc2U7XG4gIH1cblxuICBzZXRNdXRlZExhYmVsKG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy5idG5NdXRlLnRleHRDb250ZW50ID0gbXV0ZWQgPyAnTVVURUQnIDogJ1NGWCBPTic7XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZUNvbnRyb2xDb3B5KCk6IHZvaWQge1xuICAgIGNvbnN0IGlzQ29hcnNlID0gd2luZG93Lm1hdGNoTWVkaWEoJyhwb2ludGVyOiBjb2Fyc2UpJykubWF0Y2hlcztcbiAgICBpZiAoaXNDb2Fyc2UpIHtcbiAgICAgIHRoaXMuY29udHJvbEhpbnQuaW5uZXJIVE1MID1cbiAgICAgICAgJzxzdHJvbmc+RHJhZyBEaWFsPC9zdHJvbmc+OiBcdTAwQjBDICZidWxsOyA8c3Ryb25nPkhvbGQgQmFjdGVyaWE8L3N0cm9uZz46IFNpcGhvbiBFbmVyZ3kgJmJ1bGw7IDxzdHJvbmc+VGFwIEJlYWRzPC9zdHJvbmc+OiBDb29sJztcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5jb250cm9sSGludC5pbm5lckhUTUwgPVxuICAgICAgICAnPHN0cm9uZz5EaWFsIC8gVy1TIC8gU2Nyb2xsPC9zdHJvbmc+OiBcdTAwQjBDICZidWxsOyA8c3Ryb25nPkhvbGQgQmFjdGVyaWE8L3N0cm9uZz46IFNpcGhvbiAmYnVsbDsgPHN0cm9uZz5UYXAgQmVhZHM8L3N0cm9uZz46IENvb2wgJmJ1bGw7IDxzdHJvbmc+U3BhY2U8L3N0cm9uZz46IEJyZWFrJztcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGJpbmRFdmVudHMoKTogdm9pZCB7XG4gICAgY29uc3QgdHJpZ2dlclN0YXJ0ID0gKCkgPT4ge1xuICAgICAgaWYgKCF0aGlzLnJlYWR5KSByZXR1cm47XG4gICAgICB0aGlzLmNhbGxiYWNrcy5vblN0YXJ0KCk7XG4gICAgfTtcblxuICAgIHRoaXMuYnRuU3RhcnQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoZSkgPT4ge1xuICAgICAgZS5zdG9wUHJvcGFnYXRpb24oKTtcbiAgICAgIHRyaWdnZXJTdGFydCgpO1xuICAgIH0pO1xuXG4gICAgLy8gQWxsb3cgdGFwcGluZyBhbnl3aGVyZSBvbiB0aGUgdGl0bGUgb3ZlcmxheSBjYXJkIG9yIGJhY2tkcm9wIHRvIHN0YXJ0XG4gICAgdGhpcy50aXRsZU92ZXJsYXkuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCAoZSkgPT4ge1xuICAgICAgaWYgKGUudGFyZ2V0ID09PSB0aGlzLmJ0blN0YXJ0KSByZXR1cm47XG4gICAgICB0cmlnZ2VyU3RhcnQoKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuUmVzdGFydC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY2FsbGJhY2tzLm9uUmVzdGFydCgpKTtcbiAgICB0aGlzLmJ0bkVuZGxlc3MuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmNhbGxiYWNrcy5vbkNvbnRpbnVlRW5kbGVzcygpKTtcbiAgICB0aGlzLmJ0bkZldmVyQnJlYWsuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmNhbGxiYWNrcy5vbkZldmVyQnJlYWsoKSk7XG5cbiAgICB0aGlzLmJ0bk11dGUuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBjb25zdCBtdXRlZCA9IHRoaXMuY2FsbGJhY2tzLm9uVG9nZ2xlTXV0ZSgpO1xuICAgICAgdGhpcy5zZXRNdXRlZExhYmVsKG11dGVkKTtcbiAgICB9KTtcblxuICAgIC8vIFRoZXJtb3N0YXQgZGlhbCBkcmFnIC8gdGFwXG4gICAgY29uc3QgdXBkYXRlVGVtcEZyb21DbGllbnRZID0gKGNsaWVudFk6IG51bWJlcikgPT4ge1xuICAgICAgY29uc3QgcmVjdCA9IHRoaXMudGhlcm1vUmFpbFdyYXAuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XG4gICAgICBjb25zdCB0ID0gY2xhbXAoMSAtIChjbGllbnRZIC0gcmVjdC50b3ApIC8gTWF0aC5tYXgoMSwgcmVjdC5oZWlnaHQpLCAwLCAxKTtcbiAgICAgIGNvbnN0IHJhd1RlbXAgPSBUSEVSTUFMLk1JTl9URU1QICsgdCAqIChUSEVSTUFMLk1BWF9URU1QIC0gVEhFUk1BTC5NSU5fVEVNUCk7XG4gICAgICBjb25zdCBzbmFwcGVkID0gTWF0aC5yb3VuZChyYXdUZW1wICogMTApIC8gMTA7XG4gICAgICB0aGlzLmNhbGxiYWNrcy5vblNldFRhcmdldFRlbXAoc25hcHBlZCk7XG4gICAgfTtcblxuICAgIHRoaXMudGhlcm1vUmFpbFdyYXAuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCAoZSkgPT4ge1xuICAgICAgZS5zdG9wUHJvcGFnYXRpb24oKTtcbiAgICAgIHRoaXMuZHJhZ2dpbmdEaWFsID0gdHJ1ZTtcbiAgICAgIHRoaXMudGhlcm1vUmFpbFdyYXAuc2V0UG9pbnRlckNhcHR1cmUoZS5wb2ludGVySWQpO1xuICAgICAgdXBkYXRlVGVtcEZyb21DbGllbnRZKGUuY2xpZW50WSk7XG4gICAgfSk7XG5cbiAgICB0aGlzLnRoZXJtb1JhaWxXcmFwLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJtb3ZlJywgKGUpID0+IHtcbiAgICAgIGlmICghdGhpcy5kcmFnZ2luZ0RpYWwpIHJldHVybjtcbiAgICAgIGUuc3RvcFByb3BhZ2F0aW9uKCk7XG4gICAgICB1cGRhdGVUZW1wRnJvbUNsaWVudFkoZS5jbGllbnRZKTtcbiAgICB9KTtcblxuICAgIGNvbnN0IHN0b3BEcmFnID0gKGU6IFBvaW50ZXJFdmVudCkgPT4ge1xuICAgICAgaWYgKCF0aGlzLmRyYWdnaW5nRGlhbCkgcmV0dXJuO1xuICAgICAgdGhpcy5kcmFnZ2luZ0RpYWwgPSBmYWxzZTtcbiAgICAgIHRyeSB7XG4gICAgICAgIHRoaXMudGhlcm1vUmFpbFdyYXAucmVsZWFzZVBvaW50ZXJDYXB0dXJlKGUucG9pbnRlcklkKTtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICAvLyBpZ25vcmUgaWYgYWxyZWFkeSByZWxlYXNlZFxuICAgICAgfVxuICAgIH07XG4gICAgdGhpcy50aGVybW9SYWlsV3JhcC5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVydXAnLCBzdG9wRHJhZyk7XG4gICAgdGhpcy50aGVybW9SYWlsV3JhcC5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyY2FuY2VsJywgc3RvcERyYWcpO1xuICB9XG5cbiAgcmVuZGVyKHNuYXA6IEh1ZFNuYXBzaG90KTogdm9pZCB7XG4gICAgY29uc3QgaXNQbGF5aW5nID0gc25hcC5zY3JlZW4gPT09ICdwbGF5aW5nJztcbiAgICB0aGlzLmh1ZFRvcC5jbGFzc0xpc3QudG9nZ2xlKCdodWQtaGlkZGVuJywgIWlzUGxheWluZyk7XG4gICAgdGhpcy5odWRCb3R0b20uY2xhc3NMaXN0LnRvZ2dsZSgnaHVkLWhpZGRlbicsICFpc1BsYXlpbmcpO1xuICAgIHRoaXMudGhlcm1vRG9jay5jbGFzc0xpc3QudG9nZ2xlKCdodWQtaGlkZGVuJywgIWlzUGxheWluZyk7XG5cbiAgICB0aGlzLnRpdGxlT3ZlcmxheS5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCBzbmFwLnNjcmVlbiAhPT0gJ3RpdGxlJyk7XG4gICAgdGhpcy5lbmRPdmVybGF5LmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsIHNuYXAuc2NyZWVuICE9PSAndmljdG9yeScgJiYgc25hcC5zY3JlZW4gIT09ICdnYW1lb3ZlcicpO1xuXG4gICAgaWYgKHNuYXAuc2NyZWVuID09PSAndmljdG9yeScgfHwgc25hcC5zY3JlZW4gPT09ICdnYW1lb3ZlcicpIHtcbiAgICAgIGNvbnN0IGlzV2luID0gc25hcC5zY3JlZW4gPT09ICd2aWN0b3J5JztcbiAgICAgIHRoaXMuZW5kS2lja2VyLnRleHRDb250ZW50ID0gaXNXaW4gPyAnSG9tZW9zdGFzaXMgUmVzdG9yZWQnIDogJ1RoZXJtYWwgRGVmZW5zZSBGYWlsZWQnO1xuICAgICAgdGhpcy5lbmRUaXRsZS50ZXh0Q29udGVudCA9IGlzV2luID8gJ0luZmVjdGlvbiBDbGVhcmVkJyA6ICdTeXN0ZW0gRmFpbHVyZSc7XG4gICAgICB0aGlzLmVuZFN1Yi50ZXh0Q29udGVudCA9IHNuYXAuZW5kUmVhc29uO1xuICAgICAgdGhpcy5lbmRXYXZlLnRleHRDb250ZW50ID0gU3RyaW5nKHNuYXAud2F2ZSk7XG4gICAgICB0aGlzLmVuZEtpbGxzLnRleHRDb250ZW50ID0gU3RyaW5nKHNuYXAua2lsbHMpO1xuICAgICAgdGhpcy5lbmRQZWFrLnRleHRDb250ZW50ID0gYCR7c25hcC5wZWFrVGVtcC50b0ZpeGVkKDEpfVx1MDBCMENgO1xuICAgICAgdGhpcy5idG5FbmRsZXNzLmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsICFpc1dpbik7XG4gICAgfVxuXG4gICAgaWYgKCFpc1BsYXlpbmcpIHtcbiAgICAgIHRoaXMuYWxlcnRCYW5uZXIuY2xhc3NMaXN0LnJlbW92ZSgndmlzaWJsZScpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIC8vIEh5ZHJhdGlvbiAmIE1ldGFib2xpYyBiYXJzXG4gICAgY29uc3QgaHlkID0gTWF0aC5yb3VuZChjbGFtcChzbmFwLmh5ZHJhdGlvbiwgMCwgMTAwKSk7XG4gICAgY29uc3QgZW5nID0gTWF0aC5yb3VuZChjbGFtcChzbmFwLmVuZXJneSwgMCwgMTAwKSk7XG4gICAgdGhpcy52YWxIeWRyYXRpb24udGV4dENvbnRlbnQgPSBgJHtoeWR9JWA7XG4gICAgdGhpcy5iYXJIeWRyYXRpb24uc3R5bGUud2lkdGggPSBgJHtoeWR9JWA7XG4gICAgdGhpcy5iYXJIeWRyYXRpb24uc3R5bGUuYmFja2dyb3VuZCA9XG4gICAgICBoeWQgPD0gMjVcbiAgICAgICAgPyAnbGluZWFyLWdyYWRpZW50KDkwZGVnLCAjZmYyZTU1LCAjZmY2YjZiKSdcbiAgICAgICAgOiAnbGluZWFyLWdyYWRpZW50KDkwZGVnLCAjMzJjNWQyLCAjNWNmMmUyKSc7XG5cbiAgICB0aGlzLnZhbEVuZXJneS50ZXh0Q29udGVudCA9IGAke2VuZ30lYDtcbiAgICB0aGlzLmJhckVuZXJneS5zdHlsZS53aWR0aCA9IGAke2VuZ30lYDtcbiAgICB0aGlzLmJhckVuZXJneS5zdHlsZS5iYWNrZ3JvdW5kID0gc25hcC5tZXRhYm9saWNDcmFzaFxuICAgICAgPyAnbGluZWFyLWdyYWRpZW50KDkwZGVnLCAjZmYyZTU1LCAjZmY5MjM0KSdcbiAgICAgIDogJ2xpbmVhci1ncmFkaWVudCg5MGRlZywgI2ZmOGMzNywgI2ZmZDk2NiknO1xuXG4gICAgdGhpcy52YWxXYXZlLnRleHRDb250ZW50ID0gc25hcC5lbmRsZXNzID8gYCR7c25hcC53YXZlfSBcdTIyMUVgIDogYCR7c25hcC53YXZlfSAvICR7c25hcC50b3RhbFdhdmVzfWA7XG4gICAgdGhpcy52YWxQYXRob2dlbnMudGV4dENvbnRlbnQgPSBTdHJpbmcoc25hcC5wYXRob2dlbnNSZW1haW5pbmcpO1xuXG4gICAgLy8gVGhlcm1vc3RhdCBSZWFkb3V0ICYgUmFpbFxuICAgIHRoaXMudGVtcFJlYWRvdXQudGV4dENvbnRlbnQgPSBgJHtzbmFwLmNvcmVUZW1wLnRvRml4ZWQoMSl9XHUwMEIwQ2A7XG4gICAgdGhpcy50YXJnZXRSZWFkb3V0LnRleHRDb250ZW50ID0gYFNFVCAke3NuYXAudGFyZ2V0VGVtcC50b0ZpeGVkKDEpfVx1MDBCMGA7XG5cbiAgICBjb25zdCByYW5nZSA9IFRIRVJNQUwuTUFYX1RFTVAgLSBUSEVSTUFMLk1JTl9URU1QO1xuICAgIGNvbnN0IGFjdHVhbE5vcm0gPSBjbGFtcCgoc25hcC5jb3JlVGVtcCAtIFRIRVJNQUwuTUlOX1RFTVApIC8gcmFuZ2UsIDAsIDEpO1xuICAgIGNvbnN0IHRhcmdldE5vcm0gPSBjbGFtcCgoc25hcC50YXJnZXRUZW1wIC0gVEhFUk1BTC5NSU5fVEVNUCkgLyByYW5nZSwgMCwgMSk7XG5cbiAgICB0aGlzLnRoZXJtb0FjdHVhbEZpbGwuc3R5bGUuaGVpZ2h0ID0gYCR7TWF0aC5tYXgoNCwgYWN0dWFsTm9ybSAqIDk2KX0lYDtcbiAgICB0aGlzLnRoZXJtb0tub2Iuc3R5bGUuYm90dG9tID0gYCR7dGFyZ2V0Tm9ybSAqIDEwMH0lYDtcblxuICAgIHRoaXMudGhlcm1vRG9jay5jbGFzc0xpc3QudG9nZ2xlKCdkYW5nZXInLCBzbmFwLnpvbmUgPT09ICdoeXBlcnRoZXJtaWEnKTtcblxuICAgIGlmIChzbmFwLnpvbmUgPT09ICdoeXBlcnRoZXJtaWEnKSB7XG4gICAgICB0aGlzLnpvbmVCYWRnZS50ZXh0Q29udGVudCA9ICdIWVBFUlRIRVJNSUEnO1xuICAgICAgdGhpcy56b25lQmFkZ2Uuc3R5bGUuYmFja2dyb3VuZCA9ICdyZ2JhKDI1NSwgNDYsIDg1LCAwLjI4KSc7XG4gICAgICB0aGlzLnpvbmVCYWRnZS5zdHlsZS5jb2xvciA9ICcjZmY4ZmEzJztcbiAgICAgIHRoaXMuem9uZUJhZGdlLnN0eWxlLmJvcmRlckNvbG9yID0gJ3JnYmEoMjU1LCA0NiwgODUsIDAuNyknO1xuICAgICAgdGhpcy50ZW1wUmVhZG91dC5zdHlsZS5jb2xvciA9ICcjZmY1OTc4JztcbiAgICB9IGVsc2UgaWYgKHNuYXAuem9uZSA9PT0gJ2hpZ2gnKSB7XG4gICAgICB0aGlzLnpvbmVCYWRnZS50ZXh0Q29udGVudCA9ICdISUdIIEZFVkVSJztcbiAgICAgIHRoaXMuem9uZUJhZGdlLnN0eWxlLmJhY2tncm91bmQgPSAncmdiYSgyNTUsIDEwNywgNzQsIDAuMjYpJztcbiAgICAgIHRoaXMuem9uZUJhZGdlLnN0eWxlLmNvbG9yID0gJyNmZjljN2EnO1xuICAgICAgdGhpcy56b25lQmFkZ2Uuc3R5bGUuYm9yZGVyQ29sb3IgPSAncmdiYSgyNTUsIDEwNywgNzQsIDAuNjUpJztcbiAgICAgIHRoaXMudGVtcFJlYWRvdXQuc3R5bGUuY29sb3IgPSAnI2ZmODU1Mic7XG4gICAgfSBlbHNlIGlmIChzbmFwLnpvbmUgPT09ICdvcHRpbWFsJykge1xuICAgICAgdGhpcy56b25lQmFkZ2UudGV4dENvbnRlbnQgPSAnRkVWRVIgQk9PU1QnO1xuICAgICAgdGhpcy56b25lQmFkZ2Uuc3R5bGUuYmFja2dyb3VuZCA9ICdyZ2JhKDI1NSwgMTc5LCA3MSwgMC4yNSknO1xuICAgICAgdGhpcy56b25lQmFkZ2Uuc3R5bGUuY29sb3IgPSAnI2ZmZDk3ZCc7XG4gICAgICB0aGlzLnpvbmVCYWRnZS5zdHlsZS5ib3JkZXJDb2xvciA9ICdyZ2JhKDI1NSwgMTk1LCA3NywgMC42NSknO1xuICAgICAgdGhpcy50ZW1wUmVhZG91dC5zdHlsZS5jb2xvciA9ICcjZmZkOTdkJztcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy56b25lQmFkZ2UudGV4dENvbnRlbnQgPSAnQkFTRUxJTkUnO1xuICAgICAgdGhpcy56b25lQmFkZ2Uuc3R5bGUuYmFja2dyb3VuZCA9ICdyZ2JhKDc2LCAyMzIsIDIxNiwgMC4xOCknO1xuICAgICAgdGhpcy56b25lQmFkZ2Uuc3R5bGUuY29sb3IgPSAnIzRjZThkOCc7XG4gICAgICB0aGlzLnpvbmVCYWRnZS5zdHlsZS5ib3JkZXJDb2xvciA9ICdyZ2JhKDc2LCAyMzIsIDIxNiwgMC40NSknO1xuICAgICAgdGhpcy50ZW1wUmVhZG91dC5zdHlsZS5jb2xvciA9ICcjN2NmNWVhJztcbiAgICB9XG5cbiAgICAvLyBGZXZlciBCcmVhayBCdXR0b25cbiAgICBpZiAoc25hcC5mZXZlckJyZWFrQWN0aXZlKSB7XG4gICAgICB0aGlzLmJ0bkZldmVyQnJlYWsuZGlzYWJsZWQgPSB0cnVlO1xuICAgICAgdGhpcy5idG5GZXZlckJyZWFrLnRleHRDb250ZW50ID0gJ0JSRUFLSU5HLi4uJztcbiAgICB9IGVsc2UgaWYgKHNuYXAuZmV2ZXJCcmVha0Nvb2xkb3duID4gMC4wNSkge1xuICAgICAgdGhpcy5idG5GZXZlckJyZWFrLmRpc2FibGVkID0gdHJ1ZTtcbiAgICAgIHRoaXMuYnRuRmV2ZXJCcmVhay50ZXh0Q29udGVudCA9IGBCUkVBSyAke01hdGguY2VpbChzbmFwLmZldmVyQnJlYWtDb29sZG93bil9c2A7XG4gICAgfSBlbHNlIGlmICghc25hcC5mZXZlckJyZWFrUmVhZHkpIHtcbiAgICAgIHRoaXMuYnRuRmV2ZXJCcmVhay5kaXNhYmxlZCA9IHRydWU7XG4gICAgICB0aGlzLmJ0bkZldmVyQnJlYWsudGV4dENvbnRlbnQgPSAnRkVWRVIgQlJFQUsgKFx1MjI2NTM4XHUwMEIwKSc7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuYnRuRmV2ZXJCcmVhay5kaXNhYmxlZCA9IGZhbHNlO1xuICAgICAgdGhpcy5idG5GZXZlckJyZWFrLnRleHRDb250ZW50ID0gJ0ZFVkVSIEJSRUFLJztcbiAgICB9XG5cbiAgICAvLyBBbGVydCBCYW5uZXJcbiAgICBpZiAoc25hcC5hbGVydFRleHQpIHtcbiAgICAgIHRoaXMuYWxlcnRCYW5uZXIudGV4dENvbnRlbnQgPSBzbmFwLmFsZXJ0VGV4dDtcbiAgICAgIHRoaXMuYWxlcnRCYW5uZXIuY2xhc3NMaXN0LmFkZCgndmlzaWJsZScpO1xuICAgICAgdGhpcy5hbGVydEJhbm5lci5jbGFzc0xpc3QudG9nZ2xlKCdkYW5nZXInLCBzbmFwLmFsZXJ0VG9uZSA9PT0gJ2RhbmdlcicpO1xuICAgICAgdGhpcy5hbGVydEJhbm5lci5jbGFzc0xpc3QudG9nZ2xlKCdjb29sJywgc25hcC5hbGVydFRvbmUgPT09ICdjb29sJyk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuYWxlcnRCYW5uZXIuY2xhc3NMaXN0LnJlbW92ZSgndmlzaWJsZScpO1xuICAgIH1cbiAgfVxufVxuIl0sCiAgIm1hcHBpbmdzIjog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
