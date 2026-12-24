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

  // ../tmp/pf-build-phaser-shim-4OwHb8/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-4OwHb8/phaser-global-shim.cjs"(exports, module) {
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
    bgm: "assets/audio/bgm_bio_pulse.mp3",
    engulf: "assets/audio/sfx_engulf.wav",
    flare: "assets/audio/sfx_flare.wav",
    divide: "assets/audio/sfx_divide.wav",
    fever: "assets/audio/sfx_fever.wav",
    heal: "assets/audio/sfx_heal.wav",
    drain: "assets/audio/sfx_drain.wav",
    wave_clear: "assets/audio/sfx_wave_clear.wav",
    click: "assets/audio/sfx_click.wav"
  };
  var SoundController = class {
    audio;
    loaded = false;
    loadingPromise = null;
    bgmStarted = false;
    constructor() {
      this.audio = createAudio({
        bgmVolume: 0.36,
        sfxVolume: 0.72,
        muteStorageKey: "macrophage_patrol_muted",
        defaultSfxMinGapMs: 55
      });
    }
    unlockAndLoad() {
      this.audio.unlock();
      if (!this.loadingPromise) {
        this.loadingPromise = this.audio.load(TRACKS).then(() => {
          this.loaded = true;
          if (!this.bgmStarted) {
            this.startBgm();
          }
        });
      } else if (this.loaded && !this.bgmStarted) {
        this.startBgm();
      }
    }
    startBgm() {
      if (!this.loaded) return;
      this.bgmStarted = true;
      this.audio.playBgm("bgm", { loop: true, volume: 0.38, fadeMs: 600 });
    }
    playEngulf(combo = 1) {
      const rate = Math.min(1.38, 0.96 + (combo - 1) * 0.05);
      this.audio.playSfx("engulf", { volume: 0.72, rate, jitter: 0.05, minGapMs: 45 });
    }
    playFlare() {
      this.audio.playSfx("flare", { volume: 0.85, rate: 1, minGapMs: 250 });
    }
    playDivide() {
      this.audio.playSfx("divide", { volume: 0.45, rate: 1, jitter: 0.1, minGapMs: 140 });
    }
    playFever() {
      this.audio.playSfx("fever", { volume: 0.78, rate: 1, minGapMs: 600 });
    }
    playHeal() {
      this.audio.playSfx("heal", { volume: 0.72, rate: 1, jitter: 0.06, minGapMs: 90 });
    }
    playDrain() {
      this.audio.playSfx("drain", { volume: 0.38, rate: 1, jitter: 0.08, minGapMs: 360 });
    }
    playWaveClear() {
      this.audio.playSfx("wave_clear", { volume: 0.82, rate: 1, minGapMs: 400 });
    }
    playClick() {
      this.audio.playSfx("click", { volume: 0.55, rate: 1, minGapMs: 60 });
    }
    toggleMute() {
      return this.audio.toggleMute();
    }
    isMuted() {
      return this.audio.isMuted();
    }
  };

  // src/scenes/GameScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());

  // src/config.ts
  var WORLD_W = 1280;
  var WORLD_H = 720;
  var BREACH_X = 96;
  var BLOODSTREAM_X = 1158;
  var PLAY_TOP = 64;
  var PLAY_BOTTOM = WORLD_H - 54;
  var PLAYER_SPEED = 325;
  var PLAYER_EXHAUSTED_SPEED = 185;
  var PLAYER_RADIUS = 32;
  var PLAYER_DISPLAY_SIZE = 74;
  var MAX_STAMINA = 100;
  var STAMINA_REGEN_PER_SEC = 18;
  var STAMINA_REGEN_TOXIC_DRAIN = 22;
  var ENGULF_STAMINA_COST = 9;
  var EXHAUST_THRESHOLD = 6;
  var EXHAUST_RECOVER = 24;
  var FLARE_STAMINA_COST = 34;
  var FLARE_COOLDOWN_SEC = 4.2;
  var FLARE_RADIUS = 290;
  var FLARE_SLOW_DURATION = 2.8;
  var FLARE_REINFORCEMENT_COUNT = 3;
  var MAX_HEALTH = 100;
  var BREACH_DAMAGE = 15;
  var FEVER_DURATION_SEC = 7;
  var FEVER_REINFORCEMENT_COUNT = 4;
  var HEAL_PHASE_DURATION = 3.6;
  var PLATELET_HEAL_HP = 10;
  var PLATELET_STAMINA_RESTORE = 24;
  var PALETTE = {
    bgDeep: 527642,
    tealGlow: 1496008,
    cyanBright: 3732198,
    breachCoral: 16743252,
    breachAmber: 16757355,
    bloodDark: 9376053,
    bloodBright: 16726891,
    bloodLight: 16745889,
    flareGold: 16765286,
    flareOrange: 16347926,
    crimson: 16722527,
    magenta: 14753140,
    toxicPurple: 8266446,
    toxicLime: 10741301,
    healMint: 3462041
  };
  function getWaveConfig(wave) {
    const w = Math.max(1, wave);
    return {
      wave: w,
      totalSpawns: Math.min(28, 6 + w * 3),
      spawnInterval: Math.max(0.55, 1.55 - w * 0.1),
      baseSpeed: Math.min(138, 64 + w * 8),
      divideTime: Math.max(5.2, 9.6 - w * 0.45),
      fastChance: w >= 2 ? Math.min(0.42, 0.14 + (w - 2) * 0.06) : 0,
      bruteChance: w >= 3 ? Math.min(0.26, 0.08 + (w - 3) * 0.045) : 0,
      necroticPockets: Math.min(5, Math.floor((w + 1) / 2))
    };
  }

  // src/scenes/GameScene.ts
  var GameScene = class extends import_phaser.default.Scene {
    services;
    // Game state
    screen = "title";
    score = 0;
    health = MAX_HEALTH;
    stamina = MAX_STAMINA;
    exhausted = false;
    inToxic = false;
    wave = 1;
    waveSpawnsRemaining = 0;
    waveSpawnTimer = 0;
    engulfedTotal = 0;
    comboCount = 0;
    comboTimer = 0;
    feverActive = false;
    feverTimer = 0;
    temperature = 37;
    healingActive = false;
    healingTimer = 0;
    flareCooldown = 0;
    elapsed = 0;
    screenShake = 0;
    hudSyncAccum = 0;
    // Player state
    playerSprite;
    playerX = 480;
    playerY = WORLD_H * 0.5;
    playerVx = 0;
    playerVy = 0;
    playerSquish = 0;
    playerHitFlash = 0;
    pointerTarget = null;
    pointerDown = false;
    // Input keys
    cursors;
    keys;
    gamepadFlarePrev = false;
    // Layers & Graphics
    bgImage;
    envGfx;
    fxBackGfx;
    fxFrontGfx;
    feverOverlayGfx;
    // Entity pools
    bacteria = [];
    reinforcements = [];
    platelets = [];
    necroticPockets = [];
    rings = [];
    particles = [];
    corpuscles = [];
    tissueNodes = [];
    floatingTexts = [];
    resizeHandler;
    constructor() {
      super({ key: "GameScene" });
    }
    setServices(services) {
      this.services = services;
    }
    preload() {
      this.load.image("tissue_bg", "assets/backgrounds/tissue_bg.png");
      this.load.image("macrophage", "assets/sprites/macrophage.png");
      this.load.image("bacterium_crimson", "assets/sprites/bacterium_crimson.png");
      this.load.image("bacterium_fast", "assets/sprites/bacterium_fast.png");
      this.load.image("reinforcement", "assets/sprites/reinforcement.png");
      this.load.image("platelet", "assets/sprites/platelet.png");
      this.load.image("necrotic_pocket", "assets/sprites/necrotic_pocket.png");
    }
    create() {
      this.cameras.main.setBackgroundColor(PALETTE.bgDeep);
      this.bgImage = this.add.image(WORLD_W * 0.5, WORLD_H * 0.5, "tissue_bg");
      this.bgImage.setDisplaySize(WORLD_W * 1.45, WORLD_H * 1.45);
      this.bgImage.setAlpha(0.88);
      this.bgImage.setDepth(0);
      this.envGfx = this.add.graphics().setDepth(2);
      this.fxBackGfx = this.add.graphics().setDepth(4);
      this.add.text(38, WORLD_H * 0.5, "SKIN CUT BREACH", {
        fontFamily: "LilitaOne, sans-serif",
        fontSize: "20px",
        color: "#ffb26b",
        letterSpacing: 3
      }).setOrigin(0.5).setRotation(-Math.PI * 0.5).setAlpha(0.55).setDepth(3);
      this.add.text(WORLD_W - 42, WORLD_H * 0.5, "BLOODSTREAM", {
        fontFamily: "LilitaOne, sans-serif",
        fontSize: "20px",
        color: "#ff9eb5",
        letterSpacing: 4
      }).setOrigin(0.5).setRotation(Math.PI * 0.5).setAlpha(0.55).setDepth(3);
      this.playerSprite = this.add.image(this.playerX, this.playerY, "macrophage");
      this.playerSprite.setDisplaySize(PLAYER_DISPLAY_SIZE, PLAYER_DISPLAY_SIZE);
      this.playerSprite.setDepth(15);
      this.fxFrontGfx = this.add.graphics().setDepth(25);
      this.feverOverlayGfx = this.add.graphics().setDepth(30);
      this.initAmbientBiology();
      if (this.input.keyboard) {
        this.cursors = this.input.keyboard.createCursorKeys();
        this.keys = {
          W: this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.W),
          A: this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.A),
          S: this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.S),
          D: this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.D),
          SPACE: this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.SPACE),
          E: this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.E),
          P: this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.P),
          ESC: this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.ESC),
          M: this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.M),
          ENTER: this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.ENTER)
        };
        this.keys.SPACE.on("down", () => {
          if (this.screen === "playing") {
            this.triggerFlare();
          } else if (this.screen === "title") {
            this.startGame();
          }
        });
        this.keys.E.on("down", () => {
          if (this.screen === "playing") this.triggerFlare();
        });
        this.keys.ENTER.on("down", () => {
          if (this.screen === "title") this.startGame();
          else if (this.screen === "gameover") this.restartGame();
        });
        this.keys.P.on("down", () => this.togglePause());
        this.keys.ESC.on("down", () => this.togglePause());
        this.keys.M.on("down", () => {
          const muted = this.services.sound.toggleMute();
          this.services.ui.setMuteIcon(muted);
        });
      }
      this.input.on("pointerdown", (pointer) => {
        this.services.sound.unlockAndLoad();
        if (this.screen !== "playing") return;
        this.pointerDown = true;
        const wp = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
        this.pointerTarget = {
          x: import_phaser.default.Math.Clamp(wp.x, BREACH_X + 20, BLOODSTREAM_X - 20),
          y: import_phaser.default.Math.Clamp(wp.y, PLAY_TOP, PLAY_BOTTOM)
        };
      });
      this.input.on("pointermove", (pointer) => {
        if (!this.pointerDown || this.screen !== "playing") return;
        const wp = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
        this.pointerTarget = {
          x: import_phaser.default.Math.Clamp(wp.x, BREACH_X + 20, BLOODSTREAM_X - 20),
          y: import_phaser.default.Math.Clamp(wp.y, PLAY_TOP, PLAY_BOTTOM)
        };
      });
      this.input.on("pointerup", () => {
        this.pointerDown = false;
      });
      this.applyCameraLayout(this.scale.width, this.scale.height);
      this.resizeHandler = (gameSize) => {
        this.applyCameraLayout(gameSize.width, gameSize.height);
      };
      this.scale.on("resize", this.resizeHandler);
      this.events.once("shutdown", () => {
        if (this.resizeHandler) {
          this.scale.off("resize", this.resizeHandler);
        }
        this.clearAllEntities();
      });
      this.resetRunState("title");
      this.seedTitleShowcase();
      this.services.onReady();
      this.services.ui.sync(this.getSnapshot());
    }
    applyCameraLayout(viewW, viewH) {
      const cam = this.cameras.main;
      if (!cam) return;
      const zoom = Math.min(viewW / WORLD_W, viewH / WORLD_H);
      cam.setZoom(Math.max(0.25, zoom));
      cam.centerOn(WORLD_W * 0.5, WORLD_H * 0.5);
    }
    initAmbientBiology() {
      this.tissueNodes = [];
      const cols = 10;
      const rows = 5;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const offsetX = r % 2 === 0 ? 0 : 52;
          const x = BREACH_X + 75 + c * 102 + offsetX;
          const y = PLAY_TOP + 55 + r * 116;
          if (x < BLOODSTREAM_X - 40) {
            this.tissueNodes.push({
              x,
              y,
              baseR: 26 + (r * 7 + c * 13) % 14,
              phase: (r * 0.9 + c * 0.65) % (Math.PI * 2)
            });
          }
        }
      }
      this.corpuscles = [];
      for (let i = 0; i < 22; i++) {
        this.corpuscles.push({
          x: BLOODSTREAM_X + 26 + i * 37 % 88,
          y: i * 73 % WORLD_H,
          vy: 55 + i % 5 * 18,
          rx: 10 + i % 4 * 3,
          ry: 15 + i % 3 * 4,
          alpha: 0.32 + i % 4 * 0.1
        });
      }
    }
    clearAllEntities() {
      for (const b of this.bacteria) b.sprite.destroy();
      for (const r of this.reinforcements) r.sprite.destroy();
      for (const p of this.platelets) p.sprite.destroy();
      for (const n of this.necroticPockets) n.sprite.destroy();
      for (const t of this.floatingTexts) t.destroy();
      this.bacteria = [];
      this.reinforcements = [];
      this.platelets = [];
      this.necroticPockets = [];
      this.rings = [];
      this.particles = [];
      this.floatingTexts = [];
    }
    resetRunState(targetScreen) {
      this.clearAllEntities();
      this.screen = targetScreen;
      this.score = 0;
      this.health = MAX_HEALTH;
      this.stamina = MAX_STAMINA;
      this.exhausted = false;
      this.inToxic = false;
      this.wave = 1;
      this.waveSpawnsRemaining = 0;
      this.waveSpawnTimer = 0;
      this.engulfedTotal = 0;
      this.comboCount = 0;
      this.comboTimer = 0;
      this.feverActive = false;
      this.feverTimer = 0;
      this.temperature = 37;
      this.healingActive = false;
      this.healingTimer = 0;
      this.flareCooldown = 0;
      this.screenShake = 0;
      this.pointerTarget = null;
      this.pointerDown = false;
      this.playerX = 470;
      this.playerY = WORLD_H * 0.5;
      this.playerVx = 0;
      this.playerVy = 0;
      this.playerSquish = 0;
      this.playerHitFlash = 0;
      this.playerSprite.setPosition(this.playerX, this.playerY);
      this.playerSprite.setDisplaySize(PLAYER_DISPLAY_SIZE, PLAYER_DISPLAY_SIZE);
      this.playerSprite.clearTint().setTintMode(import_phaser.default.TintModes.MULTIPLY);
    }
    seedTitleShowcase() {
      this.spawnBacterium("crimson", 240, 210);
      this.spawnBacterium("crimson", 290, 520);
      this.spawnBacterium("fast", 190, 360);
      this.spawnNecroticPocket(760, 230, 60);
      this.spawnPlatelet(980, 480);
    }
    startGame() {
      this.services.sound.unlockAndLoad();
      this.services.sound.playClick();
      this.resetRunState("playing");
      this.beginWave(1);
      this.services.ui.sync(this.getSnapshot());
    }
    restartGame() {
      this.services.sound.unlockAndLoad();
      this.services.sound.playClick();
      this.resetRunState("playing");
      this.beginWave(1);
      this.services.ui.sync(this.getSnapshot());
    }
    pauseGame() {
      if (this.screen !== "playing") return;
      this.services.sound.playClick();
      this.screen = "paused";
      this.services.ui.sync(this.getSnapshot());
    }
    resumeGame() {
      if (this.screen !== "paused") return;
      this.services.sound.playClick();
      this.screen = "playing";
      this.services.ui.sync(this.getSnapshot());
    }
    togglePause() {
      if (this.screen === "playing") this.pauseGame();
      else if (this.screen === "paused") this.resumeGame();
    }
    triggerFlare() {
      if (this.screen !== "playing") return false;
      if (this.flareCooldown > 0 || this.stamina < FLARE_STAMINA_COST) return false;
      this.services.sound.unlockAndLoad();
      this.stamina = Math.max(0, this.stamina - FLARE_STAMINA_COST);
      this.flareCooldown = FLARE_COOLDOWN_SEC;
      if (this.stamina <= EXHAUST_THRESHOLD) {
        this.exhausted = true;
      }
      this.services.sound.playFlare();
      this.playerSquish = 0.32;
      this.screenShake = Math.max(this.screenShake, 5);
      navigator.vibrate?.(18);
      this.spawnRing(this.playerX, this.playerY, FLARE_RADIUS, PALETTE.flareGold, 5, 0.72);
      this.spawnRing(this.playerX, this.playerY, FLARE_RADIUS * 0.65, PALETTE.flareOrange, 3, 0.52);
      this.spawnBurst(this.playerX, this.playerY, PALETTE.flareGold, 16, 180);
      for (const b of this.bacteria) {
        const dist = import_phaser.default.Math.Distance.Between(this.playerX, this.playerY, b.x, b.y);
        if (dist <= FLARE_RADIUS) {
          b.slowTimer = Math.max(b.slowTimer, FLARE_SLOW_DURATION);
          b.hitFlash = 0.25;
        }
      }
      const count = this.feverActive ? FLARE_REINFORCEMENT_COUNT + 1 : FLARE_REINFORCEMENT_COUNT;
      for (let i = 0; i < count; i++) {
        const spawnY = import_phaser.default.Math.Clamp(
          this.playerY + (i - (count - 1) * 0.5) * 95 + import_phaser.default.Math.Between(-25, 25),
          PLAY_TOP + 25,
          PLAY_BOTTOM - 25
        );
        this.spawnReinforcement(BLOODSTREAM_X + 28, spawnY, 9.5);
      }
      this.spawnFloatingText(this.playerX, this.playerY - 46, "CYTOKINE FLARE!", "#ffd166");
      this.services.ui.sync(this.getSnapshot());
      return true;
    }
    beginWave(waveNum) {
      this.wave = waveNum;
      const cfg = getWaveConfig(waveNum);
      this.waveSpawnsRemaining = cfg.totalSpawns;
      this.waveSpawnTimer = 0.35;
      this.healingActive = false;
      this.healingTimer = 0;
      while (this.necroticPockets.length < cfg.necroticPockets) {
        const px = import_phaser.default.Math.Between(BREACH_X + 180, BLOODSTREAM_X - 180);
        const py = import_phaser.default.Math.Between(PLAY_TOP + 65, PLAY_BOTTOM - 65);
        if (import_phaser.default.Math.Distance.Between(px, py, this.playerX, this.playerY) > 130) {
          this.spawnNecroticPocket(px, py, 24 + waveNum * 3);
        } else {
          this.spawnNecroticPocket(import_phaser.default.Math.Clamp(px + 190, BREACH_X + 180, BLOODSTREAM_X - 170), py, 24 + waveNum * 3);
        }
      }
      for (let i = 0; i < 2 && this.waveSpawnsRemaining > 0; i++) {
        this.spawnWaveBacterium(cfg);
        this.waveSpawnsRemaining--;
      }
      this.services.ui.showBanner(`WAVE ${waveNum} \u2014 BREACH INCURSION`, "wave", 2200);
      this.updateBestRecords();
    }
    spawnWaveBacterium(cfg) {
      const roll = Math.random();
      let kind = "crimson";
      if (roll < cfg.bruteChance) {
        kind = "brute";
      } else if (roll < cfg.bruteChance + cfg.fastChance) {
        kind = "fast";
      }
      const y = import_phaser.default.Math.Between(PLAY_TOP + 34, PLAY_BOTTOM - 34);
      this.spawnBacterium(kind, BREACH_X - 6, y, cfg);
    }
    spawnBacterium(kind, x, y, cfg = getWaveConfig(this.wave), generations = 0) {
      if (this.bacteria.length >= 48) return;
      const texKey = kind === "fast" ? "bacterium_fast" : "bacterium_crimson";
      const sprite = this.add.image(x, y, texKey).setDepth(10);
      let radius = 21;
      let displayW = 52;
      let displayH = 52;
      let speed = cfg.baseSpeed * import_phaser.default.Math.FloatBetween(0.88, 1.14);
      let hp = 1;
      let divideDuration = cfg.divideTime * import_phaser.default.Math.FloatBetween(0.9, 1.15);
      if (kind === "fast") {
        radius = 18;
        displayW = 64;
        displayH = 32;
        speed = cfg.baseSpeed * 1.48;
        divideDuration = cfg.divideTime * 1.3;
      } else if (kind === "brute") {
        radius = 29;
        displayW = 72;
        displayH = 72;
        speed = cfg.baseSpeed * 0.72;
        hp = 2;
        divideDuration = cfg.divideTime * 1.25;
        sprite.setTint(16751052);
      }
      sprite.setDisplaySize(displayW, displayH);
      const baseScale = sprite.scaleX;
      this.bacteria.push({
        sprite,
        kind,
        x,
        y,
        vx: speed,
        vy: import_phaser.default.Math.FloatBetween(-26, 26),
        radius,
        baseScale,
        hp,
        maxHp: hp,
        speed,
        divideTimer: divideDuration,
        divideDuration,
        slowTimer: 0,
        wobblePhase: Math.random() * Math.PI * 2,
        hitFlash: 0,
        generations
      });
    }
    spawnReinforcement(x, y, durationSec) {
      const sprite = this.add.image(x, y, "reinforcement").setDepth(14);
      sprite.setDisplaySize(54, 54);
      this.reinforcements.push({
        sprite,
        x,
        y,
        vx: -260,
        vy: 0,
        life: durationSec,
        maxLife: durationSec,
        speed: this.feverActive ? 410 : 350,
        wobblePhase: Math.random() * Math.PI * 2,
        engulfCooldown: 0
      });
      this.spawnRing(x, y, 48, PALETTE.cyanBright, 3, 0.35);
    }
    spawnPlatelet(x, y) {
      const sprite = this.add.image(x, y, "platelet").setDepth(12);
      sprite.setDisplaySize(44, 44);
      this.platelets.push({
        sprite,
        x,
        y,
        vx: -import_phaser.default.Math.FloatBetween(85, 130),
        vy: import_phaser.default.Math.FloatBetween(-28, 28),
        life: 9,
        pulsePhase: Math.random() * Math.PI * 2
      });
    }
    spawnNecroticPocket(x, y, durationSec) {
      if (this.necroticPockets.length >= 6) return;
      const sprite = this.add.image(x, y, "necrotic_pocket").setDepth(5);
      const size = import_phaser.default.Math.Between(108, 136);
      sprite.setDisplaySize(size, size);
      sprite.setAlpha(0.88);
      this.necroticPockets.push({
        sprite,
        x,
        y,
        radius: size * 0.42,
        life: durationSec,
        maxLife: durationSec,
        pulsePhase: Math.random() * Math.PI * 2
      });
    }
    spawnRing(x, y, maxRadius, color, lineWidth, duration) {
      this.rings.push({
        x,
        y,
        radius: 14,
        maxRadius,
        color,
        alpha: 0.95,
        lineWidth,
        life: duration,
        maxLife: duration
      });
    }
    spawnBurst(x, y, color, count, maxSpeed) {
      for (let i = 0; i < count; i++) {
        const ang = Math.PI * 2 * i / count + import_phaser.default.Math.FloatBetween(-0.25, 0.25);
        const spd = import_phaser.default.Math.FloatBetween(maxSpeed * 0.35, maxSpeed);
        this.particles.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          radius: import_phaser.default.Math.FloatBetween(3, 6.5),
          color,
          life: import_phaser.default.Math.FloatBetween(0.28, 0.58),
          maxLife: 0.58
        });
      }
    }
    spawnFloatingText(x, y, text, color) {
      const label = this.add.text(x, y, text, {
        fontFamily: "LilitaOne, sans-serif",
        fontSize: "20px",
        color,
        stroke: "#070c1a",
        strokeThickness: 4
      }).setOrigin(0.5).setDepth(28);
      this.floatingTexts.push(label);
      this.tweens.add({
        targets: label,
        y: y - 34,
        alpha: 0,
        duration: 680,
        ease: "Cubic.easeOut",
        onComplete: () => {
          const idx = this.floatingTexts.indexOf(label);
          if (idx >= 0) this.floatingTexts.splice(idx, 1);
          label.destroy();
        }
      });
    }
    update(_time, delta) {
      const dt = Math.min(0.05, delta / 1e3);
      this.stepSimulation(dt);
    }
    sim(seconds) {
      const step = 1 / 60;
      let remaining = Math.max(0, seconds);
      while (remaining > 1e-4) {
        const dt = Math.min(step, remaining);
        this.stepSimulation(dt);
        remaining -= dt;
      }
      this.services.ui.sync(this.getSnapshot());
    }
    stepSimulation(dt) {
      this.elapsed += dt;
      this.updateAmbientCorpuscles(dt);
      if (this.screen === "title") {
        this.updateTitleShowcase(dt);
        this.renderWorldGraphics();
        return;
      }
      if (this.screen !== "playing") {
        this.renderWorldGraphics();
        return;
      }
      if (this.flareCooldown > 0) {
        this.flareCooldown = Math.max(0, this.flareCooldown - dt);
      }
      if (this.comboTimer > 0) {
        this.comboTimer -= dt;
        if (this.comboTimer <= 0) this.comboCount = 0;
      }
      if (this.screenShake > 0) {
        this.screenShake = Math.max(0, this.screenShake - dt * 18);
      }
      if (this.feverActive) {
        this.feverTimer -= dt;
        this.temperature = import_phaser.default.Math.Linear(this.temperature, 39.5, dt * 3.5);
        if (this.feverTimer <= 0) {
          this.feverActive = false;
          this.feverTimer = 0;
        }
      } else {
        this.temperature = import_phaser.default.Math.Linear(this.temperature, 37, dt * 1.8);
      }
      if (this.healingActive) {
        this.healingTimer -= dt;
        if (this.healingTimer <= 0) {
          this.beginWave(this.wave + 1);
        }
      } else {
        if (this.waveSpawnsRemaining > 0) {
          this.waveSpawnTimer -= dt;
          if (this.waveSpawnTimer <= 0) {
            const cfg = getWaveConfig(this.wave);
            this.spawnWaveBacterium(cfg);
            this.waveSpawnsRemaining--;
            this.waveSpawnTimer = cfg.spawnInterval * import_phaser.default.Math.FloatBetween(0.8, 1.2);
          }
        } else if (this.bacteria.length === 0) {
          this.triggerTissueHealing();
        }
      }
      this.updatePlayer(dt);
      this.updateNecroticPockets(dt);
      this.updateBacteria(dt);
      this.updateReinforcements(dt);
      this.updatePlatelets(dt);
      this.updateEffects(dt);
      this.renderWorldGraphics();
      this.hudSyncAccum += dt;
      if (this.hudSyncAccum >= 0.05) {
        this.hudSyncAccum = 0;
        this.services.ui.sync(this.getSnapshot());
      }
    }
    updateAmbientCorpuscles(dt) {
      const speedMult = this.feverActive ? 2.1 : 1;
      for (const c of this.corpuscles) {
        c.y += c.vy * speedMult * dt;
        if (c.y > WORLD_H + 24) {
          c.y = -24;
        }
      }
    }
    updateTitleShowcase(dt) {
      this.playerX = 480 + Math.cos(this.elapsed * 0.7) * 90;
      this.playerY = WORLD_H * 0.5 + Math.sin(this.elapsed * 1.1) * 75;
      const pulse = 1 + Math.sin(this.elapsed * 3.5) * 0.04;
      this.playerSprite.setPosition(this.playerX, this.playerY);
      this.playerSprite.setDisplaySize(PLAYER_DISPLAY_SIZE * pulse, PLAYER_DISPLAY_SIZE / pulse);
      for (const b of this.bacteria) {
        b.wobblePhase += dt * 4;
        b.sprite.setPosition(b.x + Math.sin(b.wobblePhase) * 6, b.y + Math.cos(b.wobblePhase * 0.8) * 6);
        if (b.kind !== "fast") b.sprite.rotation += dt * 0.5;
      }
      for (const n of this.necroticPockets) {
        n.pulsePhase += dt * 2.2;
        n.sprite.rotation += dt * 0.15;
      }
      for (const p of this.platelets) {
        p.pulsePhase += dt * 3;
        p.sprite.rotation += dt * 0.6;
      }
    }
    updatePlayer(dt) {
      let moveX = 0;
      let moveY = 0;
      if (this.cursors?.left.isDown || this.keys?.A.isDown) moveX -= 1;
      if (this.cursors?.right.isDown || this.keys?.D.isDown) moveX += 1;
      if (this.cursors?.up.isDown || this.keys?.W.isDown) moveY -= 1;
      if (this.cursors?.down.isDown || this.keys?.S.isDown) moveY += 1;
      const pads = navigator.getGamepads?.();
      const pad = pads?.[0];
      if (pad) {
        const ax0 = Math.abs(pad.axes[0] ?? 0) > 0.18 ? pad.axes[0] : 0;
        const ax1 = Math.abs(pad.axes[1] ?? 0) > 0.18 ? pad.axes[1] : 0;
        if (ax0 !== 0 || ax1 !== 0) {
          moveX += ax0;
          moveY += ax1;
        }
        const flarePressed = Boolean(pad.buttons[0]?.pressed || pad.buttons[2]?.pressed);
        if (flarePressed && !this.gamepadFlarePrev) {
          this.triggerFlare();
        }
        this.gamepadFlarePrev = flarePressed;
      }
      if (moveX !== 0 || moveY !== 0) {
        this.pointerTarget = null;
        const mag = Math.hypot(moveX, moveY);
        if (mag > 1) {
          moveX /= mag;
          moveY /= mag;
        }
      } else if (this.pointerTarget) {
        const dx = this.pointerTarget.x - this.playerX;
        const dy = this.pointerTarget.y - this.playerY;
        const dist = Math.hypot(dx, dy);
        if (dist > 10) {
          const factor = Math.min(1, dist / 42);
          moveX = dx / dist * factor;
          moveY = dy / dist * factor;
        } else if (!this.pointerDown) {
          this.pointerTarget = null;
        }
      }
      this.inToxic = false;
      for (const pocket of this.necroticPockets) {
        const d = import_phaser.default.Math.Distance.Between(this.playerX, this.playerY, pocket.x, pocket.y);
        if (d <= pocket.radius + PLAYER_RADIUS * 0.5) {
          this.inToxic = true;
          break;
        }
      }
      if (this.inToxic) {
        this.stamina = Math.max(0, this.stamina - STAMINA_REGEN_TOXIC_DRAIN * dt);
        this.services.sound.playDrain();
        if (this.stamina <= EXHAUST_THRESHOLD) {
          this.exhausted = true;
        }
        if (Math.random() < dt * 10) {
          this.particles.push({
            x: this.playerX + import_phaser.default.Math.FloatBetween(-22, 22),
            y: this.playerY + import_phaser.default.Math.FloatBetween(-22, 22),
            vx: import_phaser.default.Math.FloatBetween(-20, 20),
            vy: -import_phaser.default.Math.FloatBetween(30, 65),
            radius: import_phaser.default.Math.FloatBetween(3, 5.5),
            color: PALETTE.toxicLime,
            life: 0.45,
            maxLife: 0.45
          });
        }
      } else {
        const regenMult = this.feverActive ? 1.25 : 1;
        this.stamina = Math.min(MAX_STAMINA, this.stamina + STAMINA_REGEN_PER_SEC * regenMult * dt);
        if (this.exhausted && this.stamina >= EXHAUST_RECOVER) {
          this.exhausted = false;
        }
      }
      const baseSpd = this.exhausted ? PLAYER_EXHAUSTED_SPEED : PLAYER_SPEED;
      const speed = this.inToxic ? baseSpd * 0.78 : baseSpd;
      const targetVx = moveX * speed;
      const targetVy = moveY * speed;
      const accel = 11.5;
      this.playerVx = import_phaser.default.Math.Linear(this.playerVx, targetVx, Math.min(1, accel * dt));
      this.playerVy = import_phaser.default.Math.Linear(this.playerVy, targetVy, Math.min(1, accel * dt));
      this.playerX = import_phaser.default.Math.Clamp(this.playerX + this.playerVx * dt, BREACH_X + 24, BLOODSTREAM_X - 24);
      this.playerY = import_phaser.default.Math.Clamp(this.playerY + this.playerVy * dt, PLAY_TOP, PLAY_BOTTOM);
      this.playerSquish = Math.max(0, this.playerSquish - dt * 2.4);
      const spdMag = Math.hypot(this.playerVx, this.playerVy);
      const breathe = Math.sin(this.elapsed * 4.5) * 0.04;
      const stretch = Math.min(0.14, spdMag / PLAYER_SPEED * 0.1) + this.playerSquish * 0.35;
      this.playerSprite.setPosition(this.playerX, this.playerY);
      this.playerSprite.setDisplaySize(
        PLAYER_DISPLAY_SIZE * (1 + stretch + breathe),
        PLAYER_DISPLAY_SIZE * (1 - stretch * 0.55 - breathe)
      );
      if (spdMag > 35) {
        const targetAngle = Math.atan2(this.playerVy, this.playerVx);
        this.playerSprite.rotation = import_phaser.default.Math.Angle.RotateTo(this.playerSprite.rotation, targetAngle, dt * 6);
        if (Math.random() < dt * 14) {
          this.particles.push({
            x: this.playerX - Math.cos(targetAngle) * 20 + import_phaser.default.Math.FloatBetween(-8, 8),
            y: this.playerY - Math.sin(targetAngle) * 20 + import_phaser.default.Math.FloatBetween(-8, 8),
            vx: -this.playerVx * 0.15,
            vy: -this.playerVy * 0.15,
            radius: import_phaser.default.Math.FloatBetween(2.5, 4.5),
            color: PALETTE.cyanBright,
            life: 0.32,
            maxLife: 0.32
          });
        }
      }
      if (this.playerHitFlash > 0) {
        this.playerHitFlash -= dt;
        this.playerSprite.setTint(16777215).setTintMode(import_phaser.default.TintModes.FILL);
      } else if (this.inToxic) {
        this.playerSprite.setTint(12616956).setTintMode(import_phaser.default.TintModes.MULTIPLY);
      } else if (this.exhausted) {
        this.playerSprite.setTint(9741240).setTintMode(import_phaser.default.TintModes.MULTIPLY);
      } else {
        this.playerSprite.clearTint().setTintMode(import_phaser.default.TintModes.MULTIPLY);
      }
    }
    updateNecroticPockets(dt) {
      for (let i = this.necroticPockets.length - 1; i >= 0; i--) {
        const n = this.necroticPockets[i];
        n.life -= dt;
        n.pulsePhase += dt * 2.5;
        n.sprite.rotation += dt * 0.14;
        const scalePulse = 1 + Math.sin(n.pulsePhase) * 0.04;
        const baseD = n.radius / 0.42;
        n.sprite.setDisplaySize(baseD * scalePulse, baseD * (2 - scalePulse));
        if (n.life < 2) {
          n.sprite.setAlpha(Math.max(0, n.life / 2 * 0.88));
        }
        if (n.life <= 0) {
          n.sprite.destroy();
          this.necroticPockets.splice(i, 1);
        }
      }
    }
    updateBacteria(dt) {
      const feverSpeedMult = this.feverActive ? 1.24 : 1;
      for (let i = this.bacteria.length - 1; i >= 0; i--) {
        const b = this.bacteria[i];
        b.wobblePhase += dt * (b.kind === "fast" ? 8.5 : 4.6);
        if (b.slowTimer > 0) b.slowTimer = Math.max(0, b.slowTimer - dt);
        if (b.hitFlash > 0) b.hitFlash = Math.max(0, b.hitFlash - dt);
        const slowMult = b.slowTimer > 0 ? 0.45 : 1;
        const curSpd = b.speed * feverSpeedMult * slowMult;
        const weaveY = Math.sin(b.wobblePhase) * (b.kind === "fast" ? 68 : 42);
        b.vx = import_phaser.default.Math.Linear(b.vx, curSpd, dt * 3.2);
        b.vy = import_phaser.default.Math.Linear(b.vy, weaveY, dt * 2.8);
        b.x += b.vx * dt;
        b.y = import_phaser.default.Math.Clamp(b.y + b.vy * dt, PLAY_TOP + 16, PLAY_BOTTOM - 16);
        b.sprite.setPosition(b.x, b.y);
        if (b.kind === "fast") {
          b.sprite.rotation = Math.atan2(b.vy, b.vx);
        } else {
          b.sprite.rotation += dt * (b.kind === "brute" ? 0.55 : 1.25);
        }
        if (b.hitFlash > 0) {
          b.sprite.setTint(16777215).setTintMode(import_phaser.default.TintModes.FILL);
        } else if (b.slowTimer > 0) {
          b.sprite.setTint(PALETTE.flareGold).setTintMode(import_phaser.default.TintModes.MULTIPLY);
        } else if (b.kind === "brute") {
          b.sprite.setTint(16751052).setTintMode(import_phaser.default.TintModes.MULTIPLY);
        } else {
          b.sprite.clearTint().setTintMode(import_phaser.default.TintModes.MULTIPLY);
        }
        b.divideTimer -= dt * (b.slowTimer > 0 ? 0.35 : 1);
        if (b.divideTimer <= 0) {
          b.divideTimer = b.divideDuration;
          if (b.generations < 3 && this.bacteria.length < 44) {
            b.generations++;
            const offsetY = import_phaser.default.Math.FloatBetween(-26, 26);
            const childY = import_phaser.default.Math.Clamp(b.y + offsetY, PLAY_TOP + 22, PLAY_BOTTOM - 22);
            const childKind = b.kind === "brute" ? "crimson" : b.kind;
            this.spawnBacterium(childKind, Math.max(BREACH_X + 10, b.x - 10), childY, getWaveConfig(this.wave), b.generations);
            this.spawnRing(b.x, b.y, 38, PALETTE.crimson, 2.5, 0.32);
            this.services.sound.playDivide();
            if (b.generations >= 2 && Math.random() < 0.25 && this.necroticPockets.length < 5) {
              this.spawnNecroticPocket(b.x, b.y, 18);
            }
          }
        }
        const distToPlayer = import_phaser.default.Math.Distance.Between(this.playerX, this.playerY, b.x, b.y);
        const engulfRange = PLAYER_RADIUS + b.radius + 4;
        if (distToPlayer <= engulfRange) {
          this.engulfBacterium(i, true);
          continue;
        }
        if (b.x >= BLOODSTREAM_X) {
          this.onBloodstreamBreach(i);
          continue;
        }
      }
    }
    engulfBacterium(index, byPlayer) {
      const b = this.bacteria[index];
      if (!b) return;
      b.hp -= 1;
      if (byPlayer) {
        const cost = this.exhausted ? ENGULF_STAMINA_COST * 0.5 : ENGULF_STAMINA_COST;
        this.stamina = Math.max(0, this.stamina - cost);
        if (this.stamina <= EXHAUST_THRESHOLD) {
          this.exhausted = true;
        }
        this.playerSquish = 0.28;
      }
      if (b.hp > 0) {
        b.x = Math.max(BREACH_X + 20, b.x - 42);
        b.hitFlash = 0.22;
        this.spawnBurst(b.x, b.y, PALETTE.magenta, 8, 130);
        this.services.sound.playEngulf(1);
        return;
      }
      this.engulfedTotal++;
      this.comboCount++;
      this.comboTimer = 2;
      const basePts = b.kind === "brute" ? 35 : b.kind === "fast" ? 20 : 10;
      const pts = basePts + Math.min(25, (this.comboCount - 1) * 5);
      this.score += pts;
      this.spawnBurst(b.x, b.y, b.kind === "fast" ? PALETTE.magenta : PALETTE.crimson, 11, 155);
      this.spawnRing(b.x, b.y, 44, byPlayer ? PALETTE.cyanBright : PALETTE.flareGold, 3, 0.28);
      this.spawnFloatingText(b.x, b.y - 18, `+${pts}`, byPlayer ? "#38f2e6" : "#ffd166");
      this.services.sound.playEngulf(this.comboCount);
      if (byPlayer) navigator.vibrate?.(10);
      b.sprite.destroy();
      this.bacteria.splice(index, 1);
      this.updateBestRecords();
    }
    onBloodstreamBreach(index) {
      const b = this.bacteria[index];
      if (!b) return;
      const dmg = b.kind === "brute" ? BREACH_DAMAGE + 5 : BREACH_DAMAGE;
      this.health = Math.max(0, this.health - dmg);
      this.screenShake = Math.max(this.screenShake, 11);
      this.spawnBurst(BLOODSTREAM_X, b.y, PALETTE.bloodBright, 16, 200);
      this.spawnRing(BLOODSTREAM_X, b.y, 92, PALETTE.bloodBright, 4, 0.48);
      this.spawnFloatingText(BLOODSTREAM_X - 42, b.y, `-${dmg} HP!`, "#ff4d6d");
      b.sprite.destroy();
      this.bacteria.splice(index, 1);
      if (this.health <= 0) {
        this.triggerGameOver();
        return;
      }
      const wasFever = this.feverActive;
      this.feverActive = true;
      this.feverTimer = FEVER_DURATION_SEC;
      this.services.sound.playFever();
      navigator.vibrate?.([25, 40, 25]);
      if (!wasFever) {
        this.services.ui.showBanner("\u{1F525} FEVER SURGE! REINFORCEMENTS INBOUND", "fever", 2800);
        for (let i = 0; i < FEVER_REINFORCEMENT_COUNT; i++) {
          const sy = PLAY_TOP + 60 + i / (FEVER_REINFORCEMENT_COUNT - 1) * (PLAY_BOTTOM - PLAY_TOP - 120);
          this.spawnReinforcement(BLOODSTREAM_X + 30, sy, 8.5);
        }
      }
      this.services.ui.sync(this.getSnapshot());
    }
    triggerTissueHealing() {
      this.healingActive = true;
      this.healingTimer = HEAL_PHASE_DURATION;
      this.services.sound.playWaveClear();
      this.services.ui.showBanner(`WAVE ${this.wave} CLEARED \u2014 TISSUE HEALING!`, "heal", 2800);
      const count = 4;
      for (let i = 0; i < count; i++) {
        const py = PLAY_TOP + 70 + i / (count - 1) * (PLAY_BOTTOM - PLAY_TOP - 140);
        this.spawnPlatelet(BLOODSTREAM_X - 18 - i * 24, py);
      }
      this.services.ui.sync(this.getSnapshot());
    }
    updateReinforcements(dt) {
      for (let i = this.reinforcements.length - 1; i >= 0; i--) {
        const r = this.reinforcements[i];
        r.life -= dt;
        r.wobblePhase += dt * 9;
        if (r.engulfCooldown > 0) r.engulfCooldown -= dt;
        let targetIdx = -1;
        let bestScore = -Infinity;
        for (let j = 0; j < this.bacteria.length; j++) {
          const b = this.bacteria[j];
          const d = import_phaser.default.Math.Distance.Between(r.x, r.y, b.x, b.y);
          const urgency = b.x * 0.7 - d;
          if (urgency > bestScore) {
            bestScore = urgency;
            targetIdx = j;
          }
        }
        if (targetIdx >= 0) {
          const b = this.bacteria[targetIdx];
          const dx = b.x - r.x;
          const dy = b.y - r.y;
          const dist = Math.hypot(dx, dy) || 1;
          const desiredVx = dx / dist * r.speed;
          const desiredVy = dy / dist * r.speed;
          r.vx = import_phaser.default.Math.Linear(r.vx, desiredVx, dt * 7);
          r.vy = import_phaser.default.Math.Linear(r.vy, desiredVy, dt * 7);
          if (dist <= b.radius + 26 && r.engulfCooldown <= 0) {
            this.engulfBacterium(targetIdx, false);
            r.engulfCooldown = 0.18;
          }
        } else {
          const dx = this.playerX - r.x;
          const dy = this.playerY - r.y;
          const dist = Math.hypot(dx, dy) || 1;
          const orbitAngle = Math.atan2(dy, dx) + Math.PI * 0.45;
          r.vx = import_phaser.default.Math.Linear(r.vx, Math.cos(orbitAngle) * 190 + dx / dist * 60, dt * 4);
          r.vy = import_phaser.default.Math.Linear(r.vy, Math.sin(orbitAngle) * 190 + dy / dist * 60, dt * 4);
        }
        r.x = import_phaser.default.Math.Clamp(r.x + r.vx * dt, BREACH_X + 18, BLOODSTREAM_X + 40);
        r.y = import_phaser.default.Math.Clamp(r.y + r.vy * dt, PLAY_TOP, PLAY_BOTTOM);
        r.sprite.setPosition(r.x, r.y);
        r.sprite.rotation = Math.atan2(r.vy, r.vx) + Math.PI;
        if (r.life < 1.2) {
          r.sprite.setAlpha(Math.max(0, r.life / 1.2));
        }
        if (r.life <= 0) {
          r.sprite.destroy();
          this.reinforcements.splice(i, 1);
        }
      }
    }
    updatePlatelets(dt) {
      for (let i = this.platelets.length - 1; i >= 0; i--) {
        const p = this.platelets[i];
        p.life -= dt;
        p.pulsePhase += dt * 4.5;
        const dx = this.playerX - p.x;
        const dy = this.playerY - p.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 190 && dist > 1) {
          p.vx = import_phaser.default.Math.Linear(p.vx, dx / dist * 280, dt * 6);
          p.vy = import_phaser.default.Math.Linear(p.vy, dy / dist * 280, dt * 6);
        }
        p.x += p.vx * dt;
        p.y = import_phaser.default.Math.Clamp(p.y + p.vy * dt, PLAY_TOP + 16, PLAY_BOTTOM - 16);
        p.sprite.setPosition(p.x, p.y);
        p.sprite.rotation += dt * 1.1;
        const s = 44 * (1 + Math.sin(p.pulsePhase) * 0.08);
        p.sprite.setDisplaySize(s, s);
        const collectedByPlayer = dist <= PLAYER_RADIUS + 22;
        const sealedAtBreach = p.x <= BREACH_X + 12;
        if (collectedByPlayer || sealedAtBreach) {
          this.health = Math.min(MAX_HEALTH, this.health + PLATELET_HEAL_HP);
          this.stamina = Math.min(MAX_STAMINA, this.stamina + PLATELET_STAMINA_RESTORE);
          this.exhausted = false;
          this.score += 15;
          this.spawnBurst(p.x, p.y, PALETTE.healMint, 10, 120);
          this.spawnRing(p.x, p.y, 48, PALETTE.healMint, 3, 0.35);
          this.spawnFloatingText(p.x, p.y - 16, `+${PLATELET_HEAL_HP} HP`, "#6ee7b7");
          this.services.sound.playHeal();
          p.sprite.destroy();
          this.platelets.splice(i, 1);
          continue;
        }
        if (p.life <= 0) {
          p.sprite.destroy();
          this.platelets.splice(i, 1);
        }
      }
    }
    updateEffects(dt) {
      for (let i = this.rings.length - 1; i >= 0; i--) {
        const ring = this.rings[i];
        ring.life -= dt;
        const t = 1 - Math.max(0, ring.life / ring.maxLife);
        ring.radius = import_phaser.default.Math.Linear(16, ring.maxRadius, 1 - Math.pow(1 - t, 2.2));
        ring.alpha = Math.max(0, 1 - t);
        if (ring.life <= 0) {
          this.rings.splice(i, 1);
        }
      }
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const pt = this.particles[i];
        pt.life -= dt;
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.vx *= 0.94;
        pt.vy *= 0.94;
        if (pt.life <= 0) {
          this.particles.splice(i, 1);
        }
      }
    }
    renderWorldGraphics() {
      const shakeX = this.screenShake > 0.2 ? import_phaser.default.Math.FloatBetween(-this.screenShake, this.screenShake) : 0;
      const shakeY = this.screenShake > 0.2 ? import_phaser.default.Math.FloatBetween(-this.screenShake, this.screenShake) : 0;
      this.cameras.main.centerOn(WORLD_W * 0.5 + shakeX, WORLD_H * 0.5 + shakeY);
      this.envGfx.clear();
      for (const node of this.tissueNodes) {
        const wave = 0.5 + 0.5 * Math.sin(this.elapsed * 2.1 + node.phase);
        const r = node.baseR * (0.9 + wave * 0.2);
        this.envGfx.fillStyle(PALETTE.tealGlow, 0.05 + wave * 0.05);
        this.envGfx.fillCircle(node.x, node.y, r);
        this.envGfx.lineStyle(1.5, PALETTE.cyanBright, 0.09 + wave * 0.09);
        this.envGfx.strokeCircle(node.x, node.y, r);
      }
      const breachPulse = 0.5 + 0.5 * Math.sin(this.elapsed * 3.8);
      this.envGfx.fillStyle(3870494, 0.88);
      this.envGfx.fillRect(-160, -80, BREACH_X + 160, WORLD_H + 160);
      this.envGfx.fillStyle(PALETTE.breachCoral, 0.22 + breachPulse * 0.14);
      this.envGfx.fillRect(BREACH_X - 24, 0, 34, WORLD_H);
      this.envGfx.lineStyle(5, PALETTE.breachAmber, 0.85);
      this.envGfx.beginPath();
      this.envGfx.moveTo(BREACH_X, 0);
      for (let y = 0; y <= WORLD_H; y += 36) {
        const jag = Math.sin(y * 0.09 + this.elapsed * 2.2) * 8 + (y / 36 % 2 === 0 ? 7 : -7);
        this.envGfx.lineTo(BREACH_X + jag, y);
      }
      this.envGfx.strokePath();
      const bloodPulse = 0.5 + 0.5 * Math.sin(this.elapsed * (this.feverActive ? 8 : 3.2));
      this.envGfx.fillStyle(PALETTE.bloodDark, 0.92);
      this.envGfx.fillRect(BLOODSTREAM_X, -80, WORLD_W - BLOODSTREAM_X + 220, WORLD_H + 160);
      this.envGfx.fillStyle(PALETTE.bloodBright, 0.24 + bloodPulse * 0.16);
      this.envGfx.fillRect(BLOODSTREAM_X - 10, 0, 26, WORLD_H);
      this.envGfx.lineStyle(4, PALETTE.bloodLight, 0.88);
      this.envGfx.beginPath();
      this.envGfx.moveTo(BLOODSTREAM_X, 0);
      this.envGfx.lineTo(BLOODSTREAM_X, WORLD_H);
      this.envGfx.strokePath();
      for (const c of this.corpuscles) {
        this.envGfx.fillStyle(PALETTE.bloodBright, c.alpha);
        this.envGfx.fillEllipse(c.x, c.y, c.rx * 2, c.ry * 2);
        this.envGfx.fillStyle(PALETTE.bloodLight, c.alpha * 0.65);
        this.envGfx.fillEllipse(c.x - 2, c.y - 2, c.rx, c.ry);
      }
      this.fxBackGfx.clear();
      for (const n of this.necroticPockets) {
        const pulse = 0.5 + 0.5 * Math.sin(n.pulsePhase * 1.4);
        this.fxBackGfx.lineStyle(2.5, PALETTE.toxicLime, 0.25 + pulse * 0.35);
        this.fxBackGfx.strokeCircle(n.x, n.y, n.radius * (0.96 + pulse * 0.06));
      }
      for (const b of this.bacteria) {
        const progress = 1 - import_phaser.default.Math.Clamp(b.divideTimer / b.divideDuration, 0, 1);
        if (progress > 0.35) {
          const ringColor = progress > 0.82 ? PALETTE.flareGold : PALETTE.crimson;
          this.fxBackGfx.lineStyle(2.5, ringColor, 0.35 + progress * 0.5);
          this.fxBackGfx.beginPath();
          this.fxBackGfx.arc(
            b.x,
            b.y,
            b.radius + 7,
            -Math.PI * 0.5,
            -Math.PI * 0.5 + Math.PI * 2 * progress
          );
          this.fxBackGfx.strokePath();
        }
      }
      if (this.pointerTarget && this.screen === "playing") {
        const p = 0.5 + 0.5 * Math.sin(this.elapsed * 8);
        this.fxBackGfx.lineStyle(2, PALETTE.cyanBright, 0.55);
        this.fxBackGfx.strokeCircle(this.pointerTarget.x, this.pointerTarget.y, 10 + p * 5);
      }
      this.fxFrontGfx.clear();
      if (this.inToxic && this.screen === "playing") {
        const p = 0.5 + 0.5 * Math.sin(this.elapsed * 12);
        this.fxFrontGfx.lineStyle(3.5, PALETTE.toxicLime, 0.55 + p * 0.4);
        this.fxFrontGfx.strokeCircle(this.playerX, this.playerY, PLAYER_RADIUS + 10 + p * 4);
      }
      for (const ring of this.rings) {
        this.fxFrontGfx.lineStyle(ring.lineWidth, ring.color, ring.alpha);
        this.fxFrontGfx.strokeCircle(ring.x, ring.y, ring.radius);
      }
      for (const pt of this.particles) {
        const alpha = Math.max(0, pt.life / pt.maxLife);
        this.fxFrontGfx.fillStyle(pt.color, alpha);
        this.fxFrontGfx.fillCircle(pt.x, pt.y, pt.radius * alpha);
      }
      this.feverOverlayGfx.clear();
      if (this.feverActive) {
        const pulse = 0.5 + 0.5 * Math.sin(this.elapsed * 7.5);
        const borderAlpha = 0.14 + pulse * 0.12;
        this.feverOverlayGfx.lineStyle(26, PALETTE.bloodBright, borderAlpha);
        this.feverOverlayGfx.strokeRect(0, 0, WORLD_W, WORLD_H);
      }
    }
    triggerGameOver() {
      this.screen = "gameover";
      this.feverActive = false;
      this.healingActive = false;
      this.services.ui.hideBanner();
      this.updateBestRecords();
      this.services.ui.sync(this.getSnapshot());
    }
    updateBestRecords() {
      let changed = false;
      if (this.score > this.services.records.highScore) {
        this.services.records.highScore = this.score;
        changed = true;
      }
      if (this.wave > this.services.records.bestWave) {
        this.services.records.bestWave = this.wave;
        changed = true;
      }
      if (changed) {
        this.services.onSaveRecords({ ...this.services.records });
      }
    }
    getSnapshot() {
      return {
        screen: this.screen,
        score: this.score,
        lives: Math.max(0, Math.ceil(this.health / BREACH_DAMAGE)),
        health: Math.round(this.health),
        maxHealth: MAX_HEALTH,
        stamina: Math.round(this.stamina),
        maxStamina: MAX_STAMINA,
        wave: this.wave,
        bacteriaCount: this.bacteria.length + this.waveSpawnsRemaining,
        reinforcementCount: this.reinforcements.length,
        plateletCount: this.platelets.length,
        necroticCount: this.necroticPockets.length,
        engulfedTotal: this.engulfedTotal,
        feverActive: this.feverActive,
        feverTimer: Number(this.feverTimer.toFixed(2)),
        temperature: Number(this.temperature.toFixed(1)),
        healingActive: this.healingActive,
        flareCooldown: Number(this.flareCooldown.toFixed(2)),
        flareReady: this.flareCooldown <= 0 && this.stamina >= FLARE_STAMINA_COST,
        highScore: this.services?.records.highScore ?? 0,
        bestWave: this.services?.records.bestWave ?? 1,
        player: {
          x: Math.round(this.playerX),
          y: Math.round(this.playerY),
          vx: Math.round(this.playerVx),
          vy: Math.round(this.playerVy),
          stamina: Math.round(this.stamina),
          maxStamina: MAX_STAMINA,
          exhausted: this.exhausted,
          inToxic: this.inToxic
        }
      };
    }
  };

  // src/ui.ts
  var HudUI = class {
    hudTop = document.getElementById("hud-top");
    hudBottom = document.getElementById("hud-bottom");
    pillVitals = document.getElementById("pill-vitals");
    healthVal = document.getElementById("hud-health-val");
    healthFill = document.getElementById("health-fill");
    staminaVal = document.getElementById("hud-stamina-val");
    staminaFill = document.getElementById("stamina-fill");
    waveEl = document.getElementById("hud-wave");
    bacteriaEl = document.getElementById("hud-bacteria");
    tempEl = document.getElementById("hud-temp");
    scoreEl = document.getElementById("hud-score");
    btnMute = document.getElementById("btn-mute");
    btnPause = document.getElementById("btn-pause");
    btnFlare = document.getElementById("btn-flare");
    flareSub = document.getElementById("flare-sub");
    statusBanner = document.getElementById("status-banner");
    overlayTitle = document.getElementById("overlay-title");
    overlayPause = document.getElementById("overlay-pause");
    overlayGameOver = document.getElementById("overlay-gameover");
    btnStart = document.getElementById("btn-start");
    btnResume = document.getElementById("btn-resume");
    btnPauseRestart = document.getElementById("btn-pause-restart");
    btnRestart = document.getElementById("btn-restart");
    titleBest = document.getElementById("title-best");
    titleBestScore = document.getElementById("title-best-score");
    titleBestWave = document.getElementById("title-best-wave");
    overScore = document.getElementById("over-score");
    overWave = document.getElementById("over-wave");
    overEngulfed = document.getElementById("over-engulfed");
    overBestScore = document.getElementById("over-best-score");
    overBestWave = document.getElementById("over-best-wave");
    isCoarsePointer;
    bannerTimeout = null;
    ready = false;
    constructor(callbacks, initialMuted) {
      this.isCoarsePointer = window.matchMedia?.("(pointer: coarse)")?.matches ?? false;
      this.applyDeviceCopy();
      this.setMuteIcon(initialMuted);
      this.btnStart.disabled = true;
      this.btnStart.addEventListener("click", () => {
        if (!this.ready) return;
        callbacks.onStart();
      });
      this.btnResume.addEventListener("click", () => callbacks.onResume());
      this.btnPauseRestart.addEventListener("click", () => callbacks.onRestart());
      this.btnRestart.addEventListener("click", () => callbacks.onRestart());
      this.btnPause.addEventListener("click", () => callbacks.onPause());
      this.btnMute.addEventListener("click", () => {
        const muted = callbacks.onToggleMute();
        this.setMuteIcon(muted);
      });
      const triggerFlare = (ev) => {
        ev.stopPropagation();
        callbacks.onFlare();
      };
      this.btnFlare.addEventListener("pointerdown", triggerFlare);
    }
    applyDeviceCopy() {
      const moveDesc = document.getElementById("ctrl-move-desc");
      const flareDesc = document.getElementById("ctrl-flare-desc");
      if (this.isCoarsePointer) {
        if (moveDesc) moveDesc.textContent = "Drag or tap anywhere on the tissue grid to steer your Macrophage.";
        if (flareDesc) flareDesc.textContent = "Tap the golden FLARE button to summon fast bloodstream reinforcements.";
      }
    }
    markReady() {
      this.ready = true;
      this.btnStart.disabled = false;
    }
    setMuteIcon(muted) {
      const onIcon = document.getElementById("icon-sound-on");
      const offIcon = document.getElementById("icon-sound-off");
      if (onIcon && offIcon) {
        onIcon.classList.toggle("hidden", muted);
        offIcon.classList.toggle("hidden", !muted);
      }
    }
    showBanner(text, variant, durationMs = 2400) {
      if (this.bannerTimeout !== null) {
        window.clearTimeout(this.bannerTimeout);
        this.bannerTimeout = null;
      }
      this.statusBanner.textContent = text;
      this.statusBanner.className = `${variant} visible`;
      this.bannerTimeout = window.setTimeout(() => {
        this.statusBanner.classList.remove("visible");
        this.bannerTimeout = null;
      }, durationMs);
    }
    hideBanner() {
      if (this.bannerTimeout !== null) {
        window.clearTimeout(this.bannerTimeout);
        this.bannerTimeout = null;
      }
      this.statusBanner.classList.remove("visible");
    }
    sync(state) {
      const isTitle = state.screen === "title";
      const isPaused = state.screen === "paused";
      const isGameOver = state.screen === "gameover";
      const showHud = state.screen === "playing" || isPaused;
      this.overlayTitle.classList.toggle("hidden", !isTitle);
      this.overlayPause.classList.toggle("hidden", !isPaused);
      this.overlayGameOver.classList.toggle("hidden", !isGameOver);
      this.hudTop.classList.toggle("hidden", !showHud);
      this.hudBottom.classList.toggle("hidden", !showHud);
      if (state.highScore > 0) {
        this.titleBest.classList.remove("hidden");
        this.titleBestScore.textContent = String(state.highScore);
        this.titleBestWave.textContent = String(state.bestWave);
      }
      if (isGameOver) {
        this.overScore.textContent = String(state.score);
        this.overWave.textContent = String(state.wave);
        this.overEngulfed.textContent = String(state.engulfedTotal);
        this.overBestScore.textContent = String(state.highScore);
        this.overBestWave.textContent = String(state.bestWave);
      }
      if (!showHud) return;
      const hpPct = Math.max(0, Math.min(100, Math.round(state.health / state.maxHealth * 100)));
      const stamPct = Math.max(0, Math.min(100, Math.round(state.stamina / state.maxStamina * 100)));
      this.healthVal.textContent = `${hpPct}%`;
      this.healthFill.style.width = `${hpPct}%`;
      this.staminaVal.textContent = state.player.exhausted ? "LOW!" : `${Math.round(state.stamina)}`;
      this.staminaFill.style.width = `${stamPct}%`;
      this.staminaFill.classList.toggle("exhausted", state.player.exhausted || state.player.inToxic);
      this.pillVitals.classList.toggle("fever-alert", state.feverActive);
      this.waveEl.textContent = String(state.wave);
      this.bacteriaEl.textContent = String(state.bacteriaCount);
      this.tempEl.textContent = `${state.temperature.toFixed(1)}\xB0C`;
      this.tempEl.style.color = state.feverActive ? "#ff6b6b" : "#ffffff";
      this.scoreEl.textContent = String(state.score);
      const canFlare = state.flareReady && state.screen === "playing";
      this.btnFlare.disabled = !canFlare;
      if (state.flareCooldown > 0.05) {
        this.flareSub.textContent = `RECHARGE ${state.flareCooldown.toFixed(1)}s`;
      } else if (state.stamina < FLARE_STAMINA_COST) {
        this.flareSub.textContent = `NEED ${FLARE_STAMINA_COST} STAMINA`;
      } else {
        this.flareSub.textContent = this.isCoarsePointer ? `TAP \u2022 ${FLARE_STAMINA_COST} STAMINA` : `SPACE \u2022 ${FLARE_STAMINA_COST} STAMINA`;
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
      try {
        await document.fonts.ready;
      } catch {
      }
    }
    const savedRaw = await loadState("macrophage_records", DEFAULT_RECORDS);
    const records = {
      highScore: Number.isFinite(savedRaw?.highScore) ? Math.max(0, Number(savedRaw.highScore)) : 0,
      bestWave: Number.isFinite(savedRaw?.bestWave) ? Math.max(1, Number(savedRaw.bestWave)) : 1
    };
    const sound = new SoundController();
    const scene = new GameScene();
    const ui = new HudUI(
      {
        onStart: () => scene.startGame(),
        onRestart: () => scene.restartGame(),
        onPause: () => scene.pauseGame(),
        onResume: () => scene.resumeGame(),
        onFlare: () => {
          scene.triggerFlare();
        },
        onToggleMute: () => sound.toggleMute()
      },
      sound.isMuted()
    );
    scene.setServices({
      sound,
      ui,
      records,
      onSaveRecords: (next) => {
        void saveState("macrophage_records", next);
      },
      onReady: () => {
        ui.markReady();
      }
    });
    registerAutoSave(() => ({ macrophage_records: records }), { intervalMs: 12e3 });
    const game = new import_phaser2.default.Game({
      type: import_phaser2.default.AUTO,
      parent: "game-root",
      width: window.innerWidth,
      height: window.innerHeight,
      backgroundColor: "#080d1a",
      scale: {
        mode: import_phaser2.default.Scale.RESIZE,
        width: "100%",
        height: "100%"
      },
      render: {
        antialias: true,
        mipmapFilter: "LINEAR_MIPMAP_LINEAR"
      },
      scene: [scene]
    });
    game.events.once(import_phaser2.default.Core.Events.READY, () => {
      const canvas = game.canvas;
      if (canvas) {
        canvas.addEventListener("webglcontextlost", (e) => {
          e.preventDefault();
        });
      }
    });
    window.game = {
      get state() {
        return scene.getSnapshot();
      },
      sim(seconds) {
        scene.sim(seconds);
      },
      pause() {
        scene.pauseGame();
      },
      resume() {
        scene.resumeGame();
      },
      start() {
        scene.startGame();
      },
      restart() {
        scene.restartGame();
      },
      triggerFlare() {
        return scene.triggerFlare();
      }
    };
  }
  void bootstrap();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLTRPd0hiOC9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uL3NyYy9tYWluLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0udHMiLCAiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpby50cyIsICIuLi9zcmMvYXVkaW8udHMiLCAiLi4vc3JjL3NjZW5lcy9HYW1lU2NlbmUudHMiLCAiLi4vc3JjL2NvbmZpZy50cyIsICIuLi9zcmMvdWkudHMiXSwKICAic291cmNlc0NvbnRlbnQiOiBbIm1vZHVsZS5leHBvcnRzID0gZ2xvYmFsVGhpcy5QaGFzZXI7XG4iLCAiaW1wb3J0IFBoYXNlciBmcm9tICdwaGFzZXInO1xuaW1wb3J0IHsgbG9hZFN0YXRlLCByZWdpc3RlckF1dG9TYXZlLCBzYXZlU3RhdGUgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcbmltcG9ydCB7IFNvdW5kQ29udHJvbGxlciB9IGZyb20gJy4vYXVkaW8nO1xuaW1wb3J0IHsgR2FtZVNjZW5lIH0gZnJvbSAnLi9zY2VuZXMvR2FtZVNjZW5lJztcbmltcG9ydCB7IEh1ZFVJIH0gZnJvbSAnLi91aSc7XG5pbXBvcnQgdHlwZSB7IFBlcnNpc3RlbnRSZWNvcmRzIH0gZnJvbSAnLi90eXBlcyc7XG5cbmNvbnN0IERFRkFVTFRfUkVDT1JEUzogUGVyc2lzdGVudFJlY29yZHMgPSB7XG4gIGhpZ2hTY29yZTogMCxcbiAgYmVzdFdhdmU6IDEsXG59O1xuXG5hc3luYyBmdW5jdGlvbiBib290c3RyYXAoKTogUHJvbWlzZTx2b2lkPiB7XG4gIC8vIEVuc3VyZSBvZmZsaW5lIE9GTCBmb250cyBhcmUgcmVhZHkgYmVmb3JlIHJlbmRlcmluZyBDYW52YXMvUGhhc2VyIHRleHRcbiAgaWYgKGRvY3VtZW50LmZvbnRzPy5yZWFkeSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBkb2N1bWVudC5mb250cy5yZWFkeTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIFByb2NlZWQgZ3JhY2VmdWxseSBpZiBmb250cyBBUEkgcmVqZWN0c1xuICAgIH1cbiAgfVxuXG4gIGNvbnN0IHNhdmVkUmF3ID0gYXdhaXQgbG9hZFN0YXRlPFBhcnRpYWw8UGVyc2lzdGVudFJlY29yZHM+PignbWFjcm9waGFnZV9yZWNvcmRzJywgREVGQVVMVF9SRUNPUkRTKTtcbiAgY29uc3QgcmVjb3JkczogUGVyc2lzdGVudFJlY29yZHMgPSB7XG4gICAgaGlnaFNjb3JlOiBOdW1iZXIuaXNGaW5pdGUoc2F2ZWRSYXc/LmhpZ2hTY29yZSkgPyBNYXRoLm1heCgwLCBOdW1iZXIoc2F2ZWRSYXcuaGlnaFNjb3JlKSkgOiAwLFxuICAgIGJlc3RXYXZlOiBOdW1iZXIuaXNGaW5pdGUoc2F2ZWRSYXc/LmJlc3RXYXZlKSA/IE1hdGgubWF4KDEsIE51bWJlcihzYXZlZFJhdy5iZXN0V2F2ZSkpIDogMSxcbiAgfTtcblxuICBjb25zdCBzb3VuZCA9IG5ldyBTb3VuZENvbnRyb2xsZXIoKTtcbiAgY29uc3Qgc2NlbmUgPSBuZXcgR2FtZVNjZW5lKCk7XG5cbiAgY29uc3QgdWkgPSBuZXcgSHVkVUkoXG4gICAge1xuICAgICAgb25TdGFydDogKCkgPT4gc2NlbmUuc3RhcnRHYW1lKCksXG4gICAgICBvblJlc3RhcnQ6ICgpID0+IHNjZW5lLnJlc3RhcnRHYW1lKCksXG4gICAgICBvblBhdXNlOiAoKSA9PiBzY2VuZS5wYXVzZUdhbWUoKSxcbiAgICAgIG9uUmVzdW1lOiAoKSA9PiBzY2VuZS5yZXN1bWVHYW1lKCksXG4gICAgICBvbkZsYXJlOiAoKSA9PiB7XG4gICAgICAgIHNjZW5lLnRyaWdnZXJGbGFyZSgpO1xuICAgICAgfSxcbiAgICAgIG9uVG9nZ2xlTXV0ZTogKCkgPT4gc291bmQudG9nZ2xlTXV0ZSgpLFxuICAgIH0sXG4gICAgc291bmQuaXNNdXRlZCgpXG4gICk7XG5cbiAgc2NlbmUuc2V0U2VydmljZXMoe1xuICAgIHNvdW5kLFxuICAgIHVpLFxuICAgIHJlY29yZHMsXG4gICAgb25TYXZlUmVjb3JkczogKG5leHQpID0+IHtcbiAgICAgIHZvaWQgc2F2ZVN0YXRlKCdtYWNyb3BoYWdlX3JlY29yZHMnLCBuZXh0KTtcbiAgICB9LFxuICAgIG9uUmVhZHk6ICgpID0+IHtcbiAgICAgIHVpLm1hcmtSZWFkeSgpO1xuICAgIH0sXG4gIH0pO1xuXG4gIC8vIFBlcmlvZGljICYgdGFiLWNsb3NlIGF1dG9zYXZlIG9mIGxpZmV0aW1lIHJlY29yZHNcbiAgcmVnaXN0ZXJBdXRvU2F2ZSgoKSA9PiAoeyBtYWNyb3BoYWdlX3JlY29yZHM6IHJlY29yZHMgfSksIHsgaW50ZXJ2YWxNczogMTIwMDAgfSk7XG5cbiAgY29uc3QgZ2FtZSA9IG5ldyBQaGFzZXIuR2FtZSh7XG4gICAgdHlwZTogUGhhc2VyLkFVVE8sXG4gICAgcGFyZW50OiAnZ2FtZS1yb290JyxcbiAgICB3aWR0aDogd2luZG93LmlubmVyV2lkdGgsXG4gICAgaGVpZ2h0OiB3aW5kb3cuaW5uZXJIZWlnaHQsXG4gICAgYmFja2dyb3VuZENvbG9yOiAnIzA4MGQxYScsXG4gICAgc2NhbGU6IHtcbiAgICAgIG1vZGU6IFBoYXNlci5TY2FsZS5SRVNJWkUsXG4gICAgICB3aWR0aDogJzEwMCUnLFxuICAgICAgaGVpZ2h0OiAnMTAwJScsXG4gICAgfSxcbiAgICByZW5kZXI6IHtcbiAgICAgIGFudGlhbGlhczogdHJ1ZSxcbiAgICAgIG1pcG1hcEZpbHRlcjogJ0xJTkVBUl9NSVBNQVBfTElORUFSJyxcbiAgICB9LFxuICAgIHNjZW5lOiBbc2NlbmVdLFxuICB9KTtcblxuICAvLyBIYW5kbGUgV2ViR0wgY29udGV4dCBsb3NzIGdyYWNlZnVsbHlcbiAgZ2FtZS5ldmVudHMub25jZShQaGFzZXIuQ29yZS5FdmVudHMuUkVBRFksICgpID0+IHtcbiAgICBjb25zdCBjYW52YXMgPSBnYW1lLmNhbnZhcztcbiAgICBpZiAoY2FudmFzKSB7XG4gICAgICBjYW52YXMuYWRkRXZlbnRMaXN0ZW5lcignd2ViZ2xjb250ZXh0bG9zdCcsIChlKSA9PiB7XG4gICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgIH0pO1xuICAgIH1cbiAgfSk7XG5cbiAgLy8gRXhwb3NlIGRldGVybWluaXN0aWMgd2luZG93LmdhbWUgaGFuZGxlIGZvciBwbGF5dGVzdGluZyAmIGluc3BlY3Rpb25cbiAgd2luZG93LmdhbWUgPSB7XG4gICAgZ2V0IHN0YXRlKCkge1xuICAgICAgcmV0dXJuIHNjZW5lLmdldFNuYXBzaG90KCk7XG4gICAgfSxcbiAgICBzaW0oc2Vjb25kczogbnVtYmVyKSB7XG4gICAgICBzY2VuZS5zaW0oc2Vjb25kcyk7XG4gICAgfSxcbiAgICBwYXVzZSgpIHtcbiAgICAgIHNjZW5lLnBhdXNlR2FtZSgpO1xuICAgIH0sXG4gICAgcmVzdW1lKCkge1xuICAgICAgc2NlbmUucmVzdW1lR2FtZSgpO1xuICAgIH0sXG4gICAgc3RhcnQoKSB7XG4gICAgICBzY2VuZS5zdGFydEdhbWUoKTtcbiAgICB9LFxuICAgIHJlc3RhcnQoKSB7XG4gICAgICBzY2VuZS5yZXN0YXJ0R2FtZSgpO1xuICAgIH0sXG4gICAgdHJpZ2dlckZsYXJlKCkge1xuICAgICAgcmV0dXJuIHNjZW5lLnRyaWdnZXJGbGFyZSgpO1xuICAgIH0sXG4gIH07XG59XG5cbnZvaWQgYm9vdHN0cmFwKCk7XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IFBsYXRmb3JtIHN0b3JhZ2UsIGF1dG8tc2F2ZSwgYW5kIHRvdWNoLWdhbWVwYWQgaGVscGVycyBmb3JcbiAqIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIFdyYXBzIGB3aW5kb3cucGlsbG93Zm9ydD8uc3RvcmFnZWAgKHdpdGggYSBzYWZlIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrIGZvclxuICogbG9jYWwgcGxheXRlc3RzIGFuZCBzdGFuZGFsb25lIHByZXZpZXdzKSBhbmQgYHdpbmRvdy5waWxsb3dmb3J0Py5nYW1lcGFkYFxuICogc28gZ2FtZXMgZG8gbm90IG5lZWQgdG8gcmUtaW1wbGVtZW50IHBlcnNpc3RlbmNlIHBsdW1iaW5nIG9yIHJlYWQgU0RLIGAuZC50c2BcbiAqIGZpbGVzIG9uIGV2ZXJ5IGJ1aWxkLlxuICovXG5cbi8qKiBBIHRvdWNoLWdhbWVwYWQgYnV0dG9uIHNwZWMgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCB0eXBlIEdhbWVwYWRCdXR0b24gPSB0cnVlIHwgc3RyaW5nIHwge2xhYmVsOiBzdHJpbmc7IGtleTogc3RyaW5nfTtcblxuLyoqIFRvdWNoLWdhbWVwYWQgY29udHJvbCBsYXlvdXQgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgR2FtZXBhZENvbnRyb2xzIHtcbiAgZHBhZD86IHRydWUgfCAnYXJyb3dzJyB8ICd3YXNkJztcbiAgYT86IEdhbWVwYWRCdXR0b247XG4gIGI/OiBHYW1lcGFkQnV0dG9uO1xuICB4PzogR2FtZXBhZEJ1dHRvbjtcbiAgeT86IEdhbWVwYWRCdXR0b247XG4gIGxvb2s/OiAoZHg6IG51bWJlciwgZHk6IG51bWJlcikgPT4gdm9pZDtcbiAgem9vbT86IHRydWU7XG59XG5cbi8qKiBPcHRpb25zIGZvciByZWdpc3RlckF1dG9TYXZlKCksIG1hdGNoaW5nIGBwaWxsb3dmb3J0L3N0b3JhZ2UuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1dG9TYXZlT3B0aW9ucyB7XG4gIC8qKiBQZXJpb2RpYyBzYXZlIGludGVydmFsIGluIG1zIChkZWZhdWx0IDEwMDAwLCBtaW4gMTAwMDsgMCBkaXNhYmxlcykuICovXG4gIGludGVydmFsTXM/OiBudW1iZXI7XG4gIC8qKiBXaGVuIHNldCwgcGVyc2lzdHMgdGhlIGNhbGxiYWNrJ3MgcmV0dXJuIHZhbHVlIHVuZGVyIHRoaXMgc2luZ2xlIGtleS4gKi9cbiAga2V5Pzogc3RyaW5nO1xufVxuXG4vKiogQ2FsbGJhY2sgcGFzc2VkIHRvIHJlZ2lzdGVyQXV0b1NhdmUoKS4gKi9cbmV4cG9ydCB0eXBlIEF1dG9TYXZlQ2FsbGJhY2sgPSAoXG4gIHJlYXNvbjogc3RyaW5nLFxuKSA9PlxuICB8IFJlY29yZDxzdHJpbmcsIHVua25vd24+XG4gIHwgdW5rbm93blxuICB8IHZvaWRcbiAgfCBQcm9taXNlPFJlY29yZDxzdHJpbmcsIHVua25vd24+IHwgdW5rbm93biB8IHZvaWQ+O1xuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydFN0b3JhZ2Uge1xuICBnZXQ8VCA9IHVua25vd24+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU/OiBUKTogUHJvbWlzZTxUIHwgbnVsbD47XG4gIHNldDxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+O1xuICBkZWxldGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+O1xuICBvbkF1dG9TYXZlKGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLCBvcHRpb25zPzogQXV0b1NhdmVPcHRpb25zKTogKCkgPT4gdm9pZDtcbn1cblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRHbG9iYWwge1xuICBzdG9yYWdlPzogUGlsbG93Zm9ydFN0b3JhZ2U7XG4gIGdhbWVwYWQ/OiB7XG4gICAgc2V0Q29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkO1xuICB9O1xufVxuXG4vKipcbiAqIE1heCB0aW1lIChtcykgdG8gd2FpdCBmb3IgdGhlIHBhcmVudC1mcmFtZSBzdG9yYWdlIGJyaWRnZSBiZWZvcmUgZmFsbGluZyBiYWNrXG4gKiB0byBgbG9jYWxTdG9yYWdlYC4gUHJldmVudHMgMTVzIGZyZWV6ZXMgd2hlbiBhIGdhbWUgaXMgZW1iZWRkZWQgaW4gYW4gaWZyYW1lXG4gKiB3aXRob3V0IFBpbGxvd2ZvcnQncyBzdG9yYWdlIGhvc3QgKGUuZy4gWmlwbGluZSBTeFMgb3IgQ3Jvd2RQaXgpLlxuICovXG5jb25zdCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyA9IDIwMDA7XG5cbi8qKiBTdG9yYWdlIGluc3RhbmNlcyB0aGF0IHRpbWVkIG91dCB3aXRoIG5vIGhvc3QgcmVzcG9uZGVyIChjaXJjdWl0IGJyZWFrZXIpLiAqL1xuY29uc3QgdGltZWRPdXRTdG9yYWdlcyA9IG5ldyBXZWFrU2V0PFBpbGxvd2ZvcnRTdG9yYWdlPigpO1xuXG5mdW5jdGlvbiBnZXRQaWxsb3dmb3J0KCk6IFBpbGxvd2ZvcnRHbG9iYWwgfCB1bmRlZmluZWQge1xuICByZXR1cm4gKGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfSkucGlsbG93Zm9ydDtcbn1cblxuZnVuY3Rpb24gY2FsbEhvc3RTdG9yYWdlPFQ+KFxuICBzdG9yYWdlOiBQaWxsb3dmb3J0U3RvcmFnZSxcbiAgZm46ICgpID0+IFByb21pc2U8VD4sXG4pOiBQcm9taXNlPFQ+IHtcbiAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIFByb21pc2UucmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgfVxuICByZXR1cm4gbmV3IFByb21pc2U8VD4oKHJlc29sdmUsIHJlamVjdCkgPT4ge1xuICAgIGxldCBzZXR0bGVkID0gZmFsc2U7XG4gICAgY29uc3QgdGltZXIgPSBzZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgIGlmIChzZXR0bGVkKSByZXR1cm47XG4gICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgIHRpbWVkT3V0U3RvcmFnZXMuYWRkKHN0b3JhZ2UpO1xuICAgICAgY29uc29sZS53YXJuKFxuICAgICAgICAnW3dlYi1raXRdIGhvc3Qgc3RvcmFnZSB0aW1lZCBvdXQ7IGZhbGxpbmcgYmFjayB0byBsb2NhbFN0b3JhZ2UgZm9yIHRoaXMgc2Vzc2lvbi4nLFxuICAgICAgKTtcbiAgICAgIHJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gICAgfSwgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMpO1xuXG4gICAgUHJvbWlzZS5yZXNvbHZlKClcbiAgICAgIC50aGVuKGZuKVxuICAgICAgLnRoZW4oXG4gICAgICAgICh2YWx1ZSkgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlc29sdmUodmFsdWUpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICAgKGVycikgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlamVjdChlcnIpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICk7XG4gIH0pO1xufVxuXG5mdW5jdGlvbiByZWFkTG9jYWxTdG9yYWdlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBUIHtcbiAgdHJ5IHtcbiAgICBjb25zdCByYXcgPSBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uZ2V0SXRlbShrZXkpO1xuICAgIGlmIChyYXcgPT09IG51bGwgfHwgcmF3ID09PSB1bmRlZmluZWQpIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gICAgcmV0dXJuIEpTT04ucGFyc2UocmF3KSBhcyBUO1xuICB9IGNhdGNoIHtcbiAgICByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICB9XG59XG5cbmZ1bmN0aW9uIHdyaXRlTG9jYWxTdG9yYWdlKGtleTogc3RyaW5nLCB2YWx1ZTogdW5rbm93bik6IHZvaWQge1xuICB0cnkge1xuICAgIGlmICh2YWx1ZSA9PT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCBzZXJpYWxpemVkID0gSlNPTi5zdHJpbmdpZnkodmFsdWUpO1xuICAgIGlmIChzZXJpYWxpemVkICE9PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5zZXRJdGVtKGtleSwgc2VyaWFsaXplZCk7XG4gICAgfVxuICB9IGNhdGNoIHtcbiAgICAvLyBPcGFxdWUgYmxvYjogaWZyYW1lcyBhbmQgcXVvdGEgZXJyb3JzIHRocm93OyBpZ25vcmUgc2FmZWx5LlxuICB9XG59XG5cbi8qKlxuICogUmVhZHMgcGVyc2lzdGVkIEpTT04gZm9yIGBrZXlgLCBmYWxsaW5nIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAgYW5kIHRoZW5cbiAqIGBkZWZhdWx0VmFsdWVgIHdoZW4gbWlzc2luZyBvciB1bnJlYWRhYmxlLlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gbG9hZFN0YXRlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmdldCkge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCB2YWx1ZSA9IGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PlxuICAgICAgICBzdG9yYWdlLmdldDxUPihrZXksIGRlZmF1bHRWYWx1ZSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHZhbHVlID09PSBudWxsIHx8IHZhbHVlID09PSB1bmRlZmluZWQgPyBkZWZhdWx0VmFsdWUgOiB2YWx1ZTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHJldHVybiByZWFkTG9jYWxTdG9yYWdlKGtleSwgZGVmYXVsdFZhbHVlKTtcbn1cblxuLyoqXG4gKiBQZXJzaXN0cyBKU09OLXNlcmlhbGl6YWJsZSBgdmFsdWVgIHVuZGVyIGBrZXlgIHZpYSBwbGF0Zm9ybSBzdG9yYWdlLCBmYWxsaW5nXG4gKiBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgLiBOZXZlciB0aHJvd3Mgb24gc3RvcmFnZSB1bmF2YWlsYWJpbGl0eS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHNhdmVTdGF0ZTxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LnNldCkge1xuICAgIHRyeSB7XG4gICAgICByZXR1cm4gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2Uuc2V0KGtleSwgdmFsdWUpKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHdyaXRlTG9jYWxTdG9yYWdlKGtleSwgdmFsdWUpO1xuICByZXR1cm4gdmFsdWU7XG59XG5cbi8qKiBEZWxldGVzIGBrZXlgIGZyb20gcGxhdGZvcm0gc3RvcmFnZSAob3IgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2spLiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGRlbGV0ZVN0YXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5kZWxldGUpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2UuZGVsZXRlKGtleSkpO1xuICAgICAgcmV0dXJuO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgdHJ5IHtcbiAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaW4gb3BhcXVlIGlmcmFtZXMuXG4gIH1cbn1cblxuZnVuY3Rpb24gbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogdm9pZCB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICB3cml0ZUxvY2FsU3RvcmFnZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgZm9yIChjb25zdCBbaywgdl0gb2YgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPikpIHtcbiAgICAgIGlmICh2ICE9PSB1bmRlZmluZWQpIHdyaXRlTG9jYWxTdG9yYWdlKGssIHYpO1xuICAgIH1cbiAgfVxufVxuXG5hc3luYyBmdW5jdGlvbiBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IFByb21pc2U8dm9pZD4ge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgYXdhaXQgc2F2ZVN0YXRlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pXG4gICAgICAgIC5maWx0ZXIoKFssIHZdKSA9PiB2ICE9PSB1bmRlZmluZWQpXG4gICAgICAgIC5tYXAoKFtrLCB2XSkgPT4gc2F2ZVN0YXRlKGssIHYpKSxcbiAgICApO1xuICB9XG59XG5cbi8qKlxuICogUmVnaXN0ZXJzIGFuIGF1dG8tc2F2ZSBjYWxsYmFjayB1c2luZyBgcGlsbG93Zm9ydC5zdG9yYWdlLm9uQXV0b1NhdmVgIHdoZW5cbiAqIGF2YWlsYWJsZSwgb3IgZmFsbHMgYmFjayB0byBgdmlzaWJpbGl0eWNoYW5nZWAsIGBwYWdlaGlkZWAsIGFuZCBhIHBlcmlvZGljXG4gKiB0aW1lciB3cml0aW5nIHRocm91Z2ggYHNhdmVTdGF0ZWAuIFJldHVybnMgYHVuc3Vic2NyaWJlKClgLlxuICovXG5leHBvcnQgZnVuY3Rpb24gcmVnaXN0ZXJBdXRvU2F2ZShcbiAgY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyA9IHt9LFxuKTogKCkgPT4gdm9pZCB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5vbkF1dG9TYXZlICYmICF0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBzdG9yYWdlLm9uQXV0b1NhdmUoYXN5bmMgKHJlYXNvbikgPT4ge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgICAgICByZXR1cm4gdW5kZWZpbmVkO1xuICAgICAgfVxuICAgICAgLy8gTWlycm9yIHRvIGxvY2FsU3RvcmFnZSAoY2F1Z2h0IG5vLW9wIGluIHJlYWwgUGlsbG93Zm9ydCBnYW1lIGlmcmFtZXMpXG4gICAgICAvLyBzbyBob3N0bGVzcyBpZnJhbWVzIHN0aWxsIHBlcnNpc3QgaWYgbm8gZWFybGllciByZWFkIHRpbWVkIG91dCwgd2hpbGVcbiAgICAgIC8vIHJldHVybmluZyBgZGF0YWAgcHJlc2VydmVzIHN0b3JhZ2UuanMncyBzZXRCYXRjaCArIGZsdXNoSW1tZWRpYXRlLlxuICAgICAgbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShkYXRhLCBvcHRpb25zKTtcbiAgICAgIHJldHVybiBkYXRhO1xuICAgIH0sIG9wdGlvbnMpO1xuICB9XG5cbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGNvbnN0IHJ1biA9IGFzeW5jIChyZWFzb246IHN0cmluZykgPT4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIHRyeSB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICB9IGNhdGNoIChlcnJvcikge1xuICAgICAgY29uc29sZS5lcnJvcignW3dlYi1raXRdIGF1dG8tc2F2ZTonLCBlcnJvcik7XG4gICAgfVxuICB9O1xuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCBsaXN0ZW5lck9wdHMgPSB7c2lnbmFsOiBhYm9ydC5zaWduYWx9O1xuICBjb25zdCBkb2MgPSAoZ2xvYmFsVGhpcyBhcyB7ZG9jdW1lbnQ/OiBEb2N1bWVudH0pLmRvY3VtZW50O1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBkb2M/LmFkZEV2ZW50TGlzdGVuZXIoXG4gICAgJ3Zpc2liaWxpdHljaGFuZ2UnLFxuICAgICgpID0+IHtcbiAgICAgIGlmIChkb2M/LnZpc2liaWxpdHlTdGF0ZSA9PT0gJ2hpZGRlbicpIHZvaWQgcnVuKCd2aXNpYmlsaXR5Y2hhbmdlJyk7XG4gICAgfSxcbiAgICBsaXN0ZW5lck9wdHMsXG4gICk7XG4gIHdpbj8uYWRkRXZlbnRMaXN0ZW5lcigncGFnZWhpZGUnLCAoKSA9PiB2b2lkIHJ1bigncGFnZWhpZGUnKSwgbGlzdGVuZXJPcHRzKTtcblxuICBjb25zdCByYXdJbnRlcnZhbCA9IG9wdGlvbnMuaW50ZXJ2YWxNcyA/PyAxMDAwMDtcbiAgbGV0IHRpbWVyOiBSZXR1cm5UeXBlPHR5cGVvZiBzZXRJbnRlcnZhbD4gfCBudWxsID0gbnVsbDtcbiAgaWYgKE51bWJlci5pc0Zpbml0ZShyYXdJbnRlcnZhbCkgJiYgcmF3SW50ZXJ2YWwgPiAwKSB7XG4gICAgY29uc3QgY2xhbXBlZE1zID0gTWF0aC5tYXgoMTAwMCwgcmF3SW50ZXJ2YWwpO1xuICAgIHRpbWVyID0gc2V0SW50ZXJ2YWwoKCkgPT4gdm9pZCBydW4oJ2ludGVydmFsJyksIGNsYW1wZWRNcyk7XG4gIH1cblxuICByZXR1cm4gKCkgPT4ge1xuICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICBhYm9ydC5hYm9ydCgpO1xuICAgIGlmICh0aW1lciAhPT0gbnVsbCkgY2xlYXJJbnRlcnZhbCh0aW1lcik7XG4gIH07XG59XG5cbi8qKlxuICogU2hvd3Mgb3IgdXBkYXRlcyB0b3VjaCBjb250cm9scyBvbiBwaG9uZXMsIG9yIGhpZGVzIHRoZW0gd2hlbiBgbnVsbGAuXG4gKiBTYWZlIG5vLW9wIHdoZW4gdGhlIHRvdWNoLWdhbWVwYWQgc2NyaXB0IGlzIG5vdCBsb2FkZWQuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBzZXRUb3VjaENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgKFxuICAgICAgZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9XG4gICAgKS5waWxsb3dmb3J0Py5nYW1lcGFkPy5zZXRDb250cm9scyhjb250cm9scyk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpZiB0b3VjaC1nYW1lcGFkIGhvc3Qgc2NyaXB0IGlzIHVuYXZhaWxhYmxlLlxuICB9XG59XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IEVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gcGx1bWJpbmcgZm9yIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIEhhbmRsZXMgZmlyc3QtZ2VzdHVyZSBBdWRpb0NvbnRleHQgdW5sb2NrLCBpZnJhbWUtc2FmZSBgZmV0Y2goc3RyaW5nKWAgYXVkaW9cbiAqIGxvYWRpbmcsIGxvb3BpbmcgQkdNIHdpdGggY3Jvc3NmYWRlL3N0b3AsIHJhdGUtbGltaXRlZCBvbmUtc2hvdCBTRlgsIHZvbHVtZVxuICogYnVzZXMsIGFuZCBvcHRpb25hbCBtdXRlIHBlcnNpc3RlbmNlLiBDb250YWlucyBubyBwcmVzZXQgc291bmRzOyBleHBvc2VzXG4gKiBgY29udGV4dGAgYW5kIGBzZnhHYWluYC9gYmdtR2FpbmAgc28gZ2FtZXMgd2l0aCBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocyBjYW5cbiAqIGNvbm5lY3QgaW50byB0aGUgc2FtZSB1bmxvY2tlZCwgbXV0ZS1hd2FyZSBidXMuXG4gKi9cblxuaW1wb3J0IHtsb2FkU3RhdGUsIHNhdmVTdGF0ZX0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5cbi8qKiBPcHRpb25zIGZvciBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb09wdGlvbnMge1xuICAvKiogSW5pdGlhbCBCR00gYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuNS4gKi9cbiAgYmdtVm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBTRlggYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuOC4gKi9cbiAgc2Z4Vm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBtdXRlIHN0YXRlIChvdmVycmlkZGVuIGlmIGBtdXRlU3RvcmFnZUtleWAgaGFzIGEgc2F2ZWQgdmFsdWUpLiAqL1xuICBtdXRlZD86IGJvb2xlYW47XG4gIC8qKiBXaGVuIHNldCwgbG9hZHMgYW5kIHBlcnNpc3RzIHRoZSBtdXRlIGJvb2xlYW4gdW5kZXIgdGhpcyBzdG9yYWdlIGtleS4gKi9cbiAgbXV0ZVN0b3JhZ2VLZXk/OiBzdHJpbmc7XG4gIC8qKiBEZWZhdWx0IG1pbmltdW0gbXMgYmV0d2VlbiBpZGVudGljYWwgU0ZYIHBsYXlzLiBEZWZhdWx0IDQwLiAqL1xuICBkZWZhdWx0U2Z4TWluR2FwTXM/OiBudW1iZXI7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHN1cHBseWluZyBhIGZha2UgQXVkaW9Db250ZXh0LiAqL1xuICBjcmVhdGVDb250ZXh0PzogKCkgPT4gQXVkaW9Db250ZXh0O1xuICAvKiogVGVzdCBob29rIGZvciB0aGUgbW9ub3RvbmljIGNsb2NrIChtcykuIERlZmF1bHRzIHRvIGBwZXJmb3JtYW5jZS5ub3dgLiAqL1xuICBub3c/OiAoKSA9PiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5QmdtKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEJnbVBsYXlPcHRpb25zIHtcbiAgbG9vcD86IGJvb2xlYW47XG4gIC8qKiBQZXItdHJhY2sgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBPcHRpb25hbCBmYWRlLWluL291dCBkdXJhdGlvbiBpbiBtcy4gRGVmYXVsdCAwLiAqL1xuICBmYWRlTXM/OiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5U2Z4KCkuICovXG5leHBvcnQgaW50ZXJmYWNlIFNmeFBsYXlPcHRpb25zIHtcbiAgLyoqIFBlci1wbGF5IGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogQmFzZSBwbGF5YmFjayByYXRlLiBEZWZhdWx0IDEuICovXG4gIHJhdGU/OiBudW1iZXI7XG4gIC8qKiBSYW5kb20gXHUwMEIxIHBsYXliYWNrIHJhdGUgc3ByZWFkIChlLmcuIDAuMDggXHUyMTkyIFtyYXRlLTAuMDgsIHJhdGUrMC4wOF0pLiAqL1xuICBqaXR0ZXI/OiBudW1iZXI7XG4gIC8qKiBNaW5pbXVtIG1zIGJldHdlZW4gcGxheXMgb2YgdGhlIHNhbWUga2V5LiBEZWZhdWx0cyB0byBgZGVmYXVsdFNmeE1pbkdhcE1zYC4gKi9cbiAgbWluR2FwTXM/OiBudW1iZXI7XG59XG5cbi8qKiBIYW5kbGUgcmV0dXJuZWQgYnkgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9NYW5hZ2VyIHtcbiAgLyoqIFVubG9ja2VkIEF1ZGlvQ29udGV4dCAobnVsbCBiZWZvcmUgZmlyc3QgdW5sb2NrIG9yIHdoZW4gdW5zdXBwb3J0ZWQpLiAqL1xuICByZWFkb25seSBjb250ZXh0OiBBdWRpb0NvbnRleHQgfCBudWxsO1xuICAvKiogQkdNIGdhaW4gYnVzIGZvciBjdXN0b20gcm91dGluZy4gKi9cbiAgcmVhZG9ubHkgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogU0ZYIGdhaW4gYnVzIGZvciBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocy4gKi9cbiAgcmVhZG9ubHkgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogTGF6aWx5IGNyZWF0ZXMgYW5kIHJlc3VtZXMgdGhlIEF1ZGlvQ29udGV4dDsgc2FmZSB0byBjYWxsIHJlcGVhdGVkbHkuICovXG4gIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+O1xuICAvKiogUHJlbG9hZHMgbmFtZWQgYXVkaW8gVVJMcyBpbiBwYXJhbGxlbDsgbmV2ZXIgcmVqZWN0cyBvbiBtaXNzaW5nIGZpbGVzLiAqL1xuICBsb2FkKFxuICAgIHRyYWNrczogUmVjb3JkPHN0cmluZywgc3RyaW5nIHwgVVJMPixcbiAgKTogUHJvbWlzZTx7bG9hZGVkOiBzdHJpbmdbXTsgZmFpbGVkOiBzdHJpbmdbXX0+O1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBsb29waW5nIEJHTS4gKi9cbiAgcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogQmdtUGxheU9wdGlvbnMpOiB2b2lkO1xuICAvKiogU3RvcHMgYWN0aXZlIEJHTSAod2l0aCBvcHRpb25hbCBmYWRlLW91dCBpbiBtcykuICovXG4gIHN0b3BCZ20oZmFkZU1zPzogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgYSBvbmUtc2hvdCBTRlguICovXG4gIHBsYXlTZngoa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IFNmeFBsYXlPcHRpb25zKTogdm9pZDtcbiAgc2V0TXV0ZWQobXV0ZWQ6IGJvb2xlYW4pOiB2b2lkO1xuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW47XG4gIGlzTXV0ZWQoKTogYm9vbGVhbjtcbiAgc2V0QmdtVm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgc2V0U2Z4Vm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFN0b3BzIGF1ZGlvLCByZW1vdmVzIGdlc3R1cmUgbGlzdGVuZXJzLCBhbmQgY2xvc2VzIHRoZSBBdWRpb0NvbnRleHQuICovXG4gIGRpc3Bvc2UoKTogdm9pZDtcbn1cblxuZnVuY3Rpb24gY2xhbXAwMSh2OiBudW1iZXIpOiBudW1iZXIge1xuICByZXR1cm4gTnVtYmVyLmlzRmluaXRlKHYpID8gTWF0aC5taW4oMSwgTWF0aC5tYXgoMCwgdikpIDogMDtcbn1cblxuYXN5bmMgZnVuY3Rpb24gcmVhZFNhdmVkTXV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8Ym9vbGVhbiB8IG51bGw+IHtcbiAgY29uc3QgdmFsID0gYXdhaXQgbG9hZFN0YXRlPGJvb2xlYW4gfCBudWxsPihrZXksIG51bGwpO1xuICByZXR1cm4gdHlwZW9mIHZhbCA9PT0gJ2Jvb2xlYW4nID8gdmFsIDogbnVsbDtcbn1cblxuZnVuY3Rpb24gd3JpdGVTYXZlZE11dGUoa2V5OiBzdHJpbmcsIG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gIHZvaWQgc2F2ZVN0YXRlKGtleSwgbXV0ZWQpO1xufVxuXG4vKiogQ3JlYXRlcyBhbiBlbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIG1hbmFnZXIgd2l0aCBhdXRvbWF0aWMgZ2VzdHVyZSB1bmxvY2suICovXG5leHBvcnQgZnVuY3Rpb24gY3JlYXRlQXVkaW8ob3B0aW9uczogQXVkaW9PcHRpb25zID0ge30pOiBBdWRpb01hbmFnZXIge1xuICBsZXQgYmdtVm9sdW1lID0gY2xhbXAwMShvcHRpb25zLmJnbVZvbHVtZSA/PyAwLjUpO1xuICBsZXQgc2Z4Vm9sdW1lID0gY2xhbXAwMShvcHRpb25zLnNmeFZvbHVtZSA/PyAwLjgpO1xuICBsZXQgbXV0ZWQgPSBCb29sZWFuKG9wdGlvbnMubXV0ZWQgPz8gZmFsc2UpO1xuICBjb25zdCBtdXRlU3RvcmFnZUtleSA9IG9wdGlvbnMubXV0ZVN0b3JhZ2VLZXk7XG4gIGNvbnN0IGRlZmF1bHRTZnhNaW5HYXBNcyA9IE1hdGgubWF4KDAsIG9wdGlvbnMuZGVmYXVsdFNmeE1pbkdhcE1zID8/IDQwKTtcbiAgY29uc3Qgbm93ID0gb3B0aW9ucy5ub3cgPz8gKCgpID0+IHBlcmZvcm1hbmNlLm5vdygpKTtcblxuICBsZXQgY3R4OiBBdWRpb0NvbnRleHQgfCBudWxsID0gbnVsbDtcbiAgbGV0IG1hc3RlckdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGxldCBtdXRlRXhwbGljaXRseVNldCA9IGZhbHNlO1xuXG4gIGNvbnN0IHJhd0J5dGVzID0gbmV3IE1hcDxzdHJpbmcsIEFycmF5QnVmZmVyPigpO1xuICBjb25zdCBkZWNvZGVkID0gbmV3IE1hcDxzdHJpbmcsIEF1ZGlvQnVmZmVyPigpO1xuICBjb25zdCBwZW5kaW5nTG9hZHMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTx2b2lkPj4oKTtcbiAgY29uc3QgcmVnaXN0ZXJlZEtleXMgPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgY29uc3QgcGVuZGluZ0RlY29kZXMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+PigpO1xuICBjb25zdCBsYXN0U2Z4QXQgPSBuZXcgTWFwPHN0cmluZywgbnVtYmVyPigpO1xuXG4gIGxldCBjdXJyZW50QmdtOiB7XG4gICAga2V5OiBzdHJpbmc7XG4gICAgc291cmNlOiBBdWRpb0J1ZmZlclNvdXJjZU5vZGU7XG4gICAgZ2FpbjogR2Fpbk5vZGU7XG4gIH0gfCBudWxsID0gbnVsbDtcbiAgbGV0IHBlbmRpbmdCZ206IHtrZXk6IHN0cmluZzsgb3B0czogQmdtUGxheU9wdGlvbnN9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBsb2FkaW5nQmdtS2V5OiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdlbmVyYXRpb24gPSAwO1xuXG4gIGlmIChtdXRlU3RvcmFnZUtleSkge1xuICAgIHZvaWQgcmVhZFNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSkudGhlbigoc2F2ZWQpID0+IHtcbiAgICAgIGlmICghZGlzcG9zZWQgJiYgIW11dGVFeHBsaWNpdGx5U2V0ICYmIHNhdmVkICE9PSBudWxsKSB7XG4gICAgICAgIG11dGVkID0gc2F2ZWQ7XG4gICAgICAgIHN5bmNHYWlucygpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gc3luY0dhaW5zKCk6IHZvaWQge1xuICAgIGlmIChtYXN0ZXJHYWluKSBtYXN0ZXJHYWluLmdhaW4udmFsdWUgPSBtdXRlZCA/IDAgOiAxO1xuICAgIGlmIChiZ21HYWluKSBiZ21HYWluLmdhaW4udmFsdWUgPSBiZ21Wb2x1bWU7XG4gICAgaWYgKHNmeEdhaW4pIHNmeEdhaW4uZ2Fpbi52YWx1ZSA9IHNmeFZvbHVtZTtcbiAgfVxuXG4gIGZ1bmN0aW9uIGVuc3VyZUNvbnRleHQoKTogQXVkaW9Db250ZXh0IHwgbnVsbCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBpZiAoY3R4KSByZXR1cm4gY3R4O1xuICAgIGNvbnN0IGN0b3IgPVxuICAgICAgb3B0aW9ucy5jcmVhdGVDb250ZXh0ID8/XG4gICAgICAoKCkgPT4ge1xuICAgICAgICBjb25zdCBBdWRpb0N0eCA9XG4gICAgICAgICAgZ2xvYmFsVGhpcy5BdWRpb0NvbnRleHQgPz9cbiAgICAgICAgICAoZ2xvYmFsVGhpcyBhcyB7d2Via2l0QXVkaW9Db250ZXh0PzogdHlwZW9mIEF1ZGlvQ29udGV4dH0pXG4gICAgICAgICAgICAud2Via2l0QXVkaW9Db250ZXh0O1xuICAgICAgICBpZiAoIUF1ZGlvQ3R4KSB0aHJvdyBuZXcgRXJyb3IoJ0F1ZGlvQ29udGV4dCB1bmF2YWlsYWJsZScpO1xuICAgICAgICByZXR1cm4gbmV3IEF1ZGlvQ3R4KCk7XG4gICAgICB9KTtcbiAgICB0cnkge1xuICAgICAgY3R4ID0gY3RvcigpO1xuICAgICAgbWFzdGVyR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIHNmeEdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgc2Z4R2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgbWFzdGVyR2Fpbi5jb25uZWN0KGN0eC5kZXN0aW5hdGlvbik7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSBjYXRjaCB7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gZmV0Y2hCeXRlcyh1cmw6IHN0cmluZyB8IFVSTCk6IFByb21pc2U8QXJyYXlCdWZmZXIgfCBudWxsPiB7XG4gICAgdHJ5IHtcbiAgICAgIC8vIFBsYWluIHN0cmluZyBmZXRjaCgpIHdvcmtzIGluc2lkZSB0aGUgYmxvYjogcHJldmlldyBpZnJhbWUgYnJpZGdlLlxuICAgICAgY29uc3QgcmVzID0gYXdhaXQgZmV0Y2goU3RyaW5nKHVybCkpO1xuICAgICAgaWYgKCFyZXMub2spIHJldHVybiBudWxsO1xuICAgICAgcmV0dXJuIGF3YWl0IHJlcy5hcnJheUJ1ZmZlcigpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gcmVzb2x2ZUJ1ZmZlcihrZXlPclVybDogc3RyaW5nKTogUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGNvbnN0IGNhY2hlZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoY2FjaGVkKSByZXR1cm4gY2FjaGVkO1xuICAgIGNvbnN0IGluZmxpZ2h0ID0gcGVuZGluZ0RlY29kZXMuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoaW5mbGlnaHQpIHJldHVybiBpbmZsaWdodDtcblxuICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgdHJ5IHtcbiAgICAgICAgY29uc3QgcGVuZGluZ0xvYWQgPSBwZW5kaW5nTG9hZHMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKHBlbmRpbmdMb2FkKSB7XG4gICAgICAgICAgYXdhaXQgcGVuZGluZ0xvYWQ7XG4gICAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBhZnRlckxvYWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgICAgICAgaWYgKGFmdGVyTG9hZCkgcmV0dXJuIGFmdGVyTG9hZDtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuIG51bGw7XG4gICAgICAgIGxldCBieXRlcyA9IHJhd0J5dGVzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmICghYnl0ZXMpIHtcbiAgICAgICAgICBpZiAocmVnaXN0ZXJlZEtleXMuaGFzKGtleU9yVXJsKSkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgZmV0Y2hlZCA9IGF3YWl0IGZldGNoQnl0ZXMoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmICghZmV0Y2hlZCB8fCBkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgYnl0ZXMgPSBmZXRjaGVkO1xuICAgICAgICB9XG4gICAgICAgIC8vIFNsaWNlIHNvIGRlY29kZUF1ZGlvRGF0YSBkZXRhY2hpbmcgdGhlIGJ1ZmZlciBkb2VzIG5vdCBjb3JydXB0IGNhY2hlLlxuICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBhdWRpb0N0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICBkZWNvZGVkLnNldChrZXlPclVybCwgYnVmKTtcbiAgICAgICAgcmV0dXJuIGJ1ZjtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgIH0gZmluYWxseSB7XG4gICAgICAgIHBlbmRpbmdEZWNvZGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICB9XG4gICAgfSkoKTtcbiAgICBwZW5kaW5nRGVjb2Rlcy5zZXQoa2V5T3JVcmwsIHRhc2spO1xuICAgIHJldHVybiB0YXNrO1xuICB9XG5cbiAgZnVuY3Rpb24gc3RvcEJnbShmYWRlTXMgPSAwKTogdm9pZCB7XG4gICAgYmdtR2VuZXJhdGlvbisrO1xuICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgIGlmICghY3VycmVudEJnbSkgcmV0dXJuO1xuICAgIGNvbnN0IGFjdGl2ZSA9IGN1cnJlbnRCZ207XG4gICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgdHJ5IHtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGN0eCAmJiBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uY2FuY2VsU2NoZWR1bGVkVmFsdWVzPy4odCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LihhY3RpdmUuZ2Fpbi5nYWluLnZhbHVlLCB0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCh0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AoKTtcbiAgICAgIH1cbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIFNvdXJjZSBtYXkgYWxyZWFkeSBoYXZlIGVuZGVkLlxuICAgIH1cbiAgfVxuXG4gIGZ1bmN0aW9uIHN0YXJ0QmdtTm93KGtleTogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucywgZ2VuOiBudW1iZXIpOiB2b2lkIHtcbiAgICBsb2FkaW5nQmdtS2V5ID0ga2V5O1xuICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXkpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgaWYgKGdlbiA9PT0gYmdtR2VuZXJhdGlvbiAmJiBsb2FkaW5nQmdtS2V5ID09PSBrZXkpIHtcbiAgICAgICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgICB9XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgZ2VuICE9PSBiZ21HZW5lcmF0aW9uIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhYmdtR2Fpbikge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAoY3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgICBwZW5kaW5nQmdtID0ge2tleSwgb3B0c307XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgY29uc3QgdGFyZ2V0Vm9sID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICBzb3VyY2UubG9vcCA9IG9wdHMubG9vcCA/PyB0cnVlO1xuICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3QoYmdtR2Fpbik7XG4gICAgICBjb25zdCBmYWRlTXMgPSBNYXRoLm1heCgwLCBvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LigwLCB0KTtcbiAgICAgICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKHRhcmdldFZvbCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gdGFyZ2V0Vm9sO1xuICAgICAgfVxuICAgICAgc291cmNlLm9uZW5kZWQgPSAoKSA9PiB7XG4gICAgICAgIGlmIChjdXJyZW50QmdtPy5zb3VyY2UgPT09IHNvdXJjZSkge1xuICAgICAgICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgICAgICB9XG4gICAgICB9O1xuICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICBjdXJyZW50QmdtID0ge2tleSwgc291cmNlLCBnYWlufTtcbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMgPSB7fSk6IHZvaWQge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGlmIChjdXJyZW50QmdtPy5rZXkgPT09IGtleU9yVXJsIHx8IGxvYWRpbmdCZ21LZXkgPT09IGtleU9yVXJsKSByZXR1cm47XG4gICAgc3RvcEJnbShvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICBjb25zdCBnZW4gPSArK2JnbUdlbmVyYXRpb247XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHBlbmRpbmdCZ20gPSB7a2V5OiBrZXlPclVybCwgb3B0c307XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHN0YXJ0QmdtTm93KGtleU9yVXJsLCBvcHRzLCBnZW4pO1xuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gdW5sb2NrKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHgpIHJldHVybjtcbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICB0cnkge1xuICAgICAgICBhd2FpdCBhdWRpb0N0eC5yZXN1bWUoKTtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgfVxuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3J1bm5pbmcnKSB7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgaWYgKHBlbmRpbmdCZ20gJiYgIWRpc3Bvc2VkKSB7XG4gICAgICAgIGNvbnN0IHtrZXksIG9wdHN9ID0gcGVuZGluZ0JnbTtcbiAgICAgICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgICAgIHN0YXJ0QmdtTm93KGtleSwgb3B0cywgYmdtR2VuZXJhdGlvbik7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGlmICh3aW4/LmFkZEV2ZW50TGlzdGVuZXIpIHtcbiAgICBjb25zdCBvbkdlc3R1cmUgPSAoKSA9PiB7XG4gICAgICB2b2lkIHVubG9jaygpO1xuICAgIH07XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gIH1cblxuICByZXR1cm4ge1xuICAgIGdldCBjb250ZXh0KCkge1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9LFxuICAgIGdldCBiZ21HYWluKCkge1xuICAgICAgcmV0dXJuIGJnbUdhaW47XG4gICAgfSxcbiAgICBnZXQgc2Z4R2FpbigpIHtcbiAgICAgIHJldHVybiBzZnhHYWluO1xuICAgIH0sXG4gICAgdW5sb2NrLFxuICAgIGFzeW5jIGxvYWQodHJhY2tzKSB7XG4gICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiB7bG9hZGVkOiBbXSwgZmFpbGVkOiBPYmplY3Qua2V5cyh0cmFja3MpfTtcbiAgICAgIGNvbnN0IGxvYWRlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGNvbnN0IGZhaWxlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgICBPYmplY3QuZW50cmllcyh0cmFja3MpLm1hcCgoW2tleSwgdXJsXSkgPT4ge1xuICAgICAgICAgIHJlZ2lzdGVyZWRLZXlzLmFkZChrZXkpO1xuICAgICAgICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgICAgICAgY29uc3QgYnl0ZXMgPSBhd2FpdCBmZXRjaEJ5dGVzKHVybCk7XG4gICAgICAgICAgICBpZiAoIWJ5dGVzIHx8IGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGlmIChjdHgpIHtcbiAgICAgICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBjdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgICAgICAgICBpZiAoZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIGRlY29kZWQuc2V0KGtleSwgYnVmKTtcbiAgICAgICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfSBjYXRjaCB7XG4gICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHJhd0J5dGVzLnNldChrZXksIGJ5dGVzKTtcbiAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgfSkoKTtcbiAgICAgICAgICBjb25zdCB0cmFja2VkID0gdGFzay5maW5hbGx5KCgpID0+IHtcbiAgICAgICAgICAgIGlmIChwZW5kaW5nTG9hZHMuZ2V0KGtleSkgPT09IHRyYWNrZWQpIHtcbiAgICAgICAgICAgICAgcGVuZGluZ0xvYWRzLmRlbGV0ZShrZXkpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH0pO1xuICAgICAgICAgIHBlbmRpbmdMb2Fkcy5zZXQoa2V5LCB0cmFja2VkKTtcbiAgICAgICAgICByZXR1cm4gdHJhY2tlZDtcbiAgICAgICAgfSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHtsb2FkZWQsIGZhaWxlZH07XG4gICAgfSxcbiAgICBwbGF5QmdtLFxuICAgIHN0b3BCZ20sXG4gICAgcGxheVNmeChrZXlPclVybCwgb3B0cyA9IHt9KSB7XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQpIHJldHVybjtcbiAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcgfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgIGNvbnN0IG1pbkdhcCA9IG9wdHMubWluR2FwTXMgPz8gZGVmYXVsdFNmeE1pbkdhcE1zO1xuICAgICAgY29uc3QgdCA9IG5vdygpO1xuICAgICAgY29uc3QgcHJldiA9IGxhc3RTZnhBdC5nZXQoa2V5T3JVcmwpO1xuICAgICAgaWYgKG1pbkdhcCA+IDAgJiYgcHJldiAhPT0gdW5kZWZpbmVkICYmIHQgLSBwcmV2IDwgbWluR2FwKSByZXR1cm47XG4gICAgICBsYXN0U2Z4QXQuc2V0KGtleU9yVXJsLCB0KTtcblxuICAgICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleU9yVXJsKS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgICBjb25zdCBiYXNlUmF0ZSA9IG9wdHMucmF0ZSA/PyAxO1xuICAgICAgICBjb25zdCBqaXR0ZXIgPSBvcHRzLmppdHRlciA/PyAwO1xuICAgICAgICBpZiAoc291cmNlLnBsYXliYWNrUmF0ZSkge1xuICAgICAgICAgIHNvdXJjZS5wbGF5YmFja1JhdGUudmFsdWUgPVxuICAgICAgICAgICAgaml0dGVyID4gMFxuICAgICAgICAgICAgICA/IE1hdGgubWF4KDAuMjUsIGJhc2VSYXRlICsgKE1hdGgucmFuZG9tKCkgKiAyIC0gMSkgKiBqaXR0ZXIpXG4gICAgICAgICAgICAgIDogYmFzZVJhdGU7XG4gICAgICAgIH1cbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICAgIGdhaW4uY29ubmVjdChzZnhHYWluKTtcbiAgICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICB9KTtcbiAgICB9LFxuICAgIHNldE11dGVkKG5leHQpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gQm9vbGVhbihuZXh0KTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgIH0sXG4gICAgdG9nZ2xlTXV0ZSgpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gIW11dGVkO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgICByZXR1cm4gbXV0ZWQ7XG4gICAgfSxcbiAgICBpc011dGVkOiAoKSA9PiBtdXRlZCxcbiAgICBzZXRCZ21Wb2x1bWUodm9sdW1lKSB7XG4gICAgICBiZ21Wb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIHNldFNmeFZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIHNmeFZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgZGlzcG9zZSgpIHtcbiAgICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICAgIHN0b3BCZ20oKTtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBjb25zdCB0b0Nsb3NlID0gY3R4O1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIG1hc3RlckdhaW4gPSBudWxsO1xuICAgICAgYmdtR2FpbiA9IG51bGw7XG4gICAgICBzZnhHYWluID0gbnVsbDtcbiAgICAgIHZvaWQgdG9DbG9zZT8uY2xvc2U/LigpLmNhdGNoKCgpID0+IHt9KTtcbiAgICB9LFxuICB9O1xufVxuIiwgImltcG9ydCB7IGNyZWF0ZUF1ZGlvLCB0eXBlIEF1ZGlvTWFuYWdlciB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvYXVkaW8nO1xuXG5jb25zdCBUUkFDS1M6IFJlY29yZDxzdHJpbmcsIHN0cmluZz4gPSB7XG4gIGJnbTogJ2Fzc2V0cy9hdWRpby9iZ21fYmlvX3B1bHNlLm1wMycsXG4gIGVuZ3VsZjogJ2Fzc2V0cy9hdWRpby9zZnhfZW5ndWxmLndhdicsXG4gIGZsYXJlOiAnYXNzZXRzL2F1ZGlvL3NmeF9mbGFyZS53YXYnLFxuICBkaXZpZGU6ICdhc3NldHMvYXVkaW8vc2Z4X2RpdmlkZS53YXYnLFxuICBmZXZlcjogJ2Fzc2V0cy9hdWRpby9zZnhfZmV2ZXIud2F2JyxcbiAgaGVhbDogJ2Fzc2V0cy9hdWRpby9zZnhfaGVhbC53YXYnLFxuICBkcmFpbjogJ2Fzc2V0cy9hdWRpby9zZnhfZHJhaW4ud2F2JyxcbiAgd2F2ZV9jbGVhcjogJ2Fzc2V0cy9hdWRpby9zZnhfd2F2ZV9jbGVhci53YXYnLFxuICBjbGljazogJ2Fzc2V0cy9hdWRpby9zZnhfY2xpY2sud2F2Jyxcbn07XG5cbmV4cG9ydCBjbGFzcyBTb3VuZENvbnRyb2xsZXIge1xuICBwcml2YXRlIHJlYWRvbmx5IGF1ZGlvOiBBdWRpb01hbmFnZXI7XG4gIHByaXZhdGUgbG9hZGVkID0gZmFsc2U7XG4gIHByaXZhdGUgbG9hZGluZ1Byb21pc2U6IFByb21pc2U8dm9pZD4gfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBiZ21TdGFydGVkID0gZmFsc2U7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgdGhpcy5hdWRpbyA9IGNyZWF0ZUF1ZGlvKHtcbiAgICAgIGJnbVZvbHVtZTogMC4zNixcbiAgICAgIHNmeFZvbHVtZTogMC43MixcbiAgICAgIG11dGVTdG9yYWdlS2V5OiAnbWFjcm9waGFnZV9wYXRyb2xfbXV0ZWQnLFxuICAgICAgZGVmYXVsdFNmeE1pbkdhcE1zOiA1NSxcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyB1bmxvY2tBbmRMb2FkKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8udW5sb2NrKCk7XG4gICAgaWYgKCF0aGlzLmxvYWRpbmdQcm9taXNlKSB7XG4gICAgICB0aGlzLmxvYWRpbmdQcm9taXNlID0gdGhpcy5hdWRpby5sb2FkKFRSQUNLUykudGhlbigoKSA9PiB7XG4gICAgICAgIHRoaXMubG9hZGVkID0gdHJ1ZTtcbiAgICAgICAgaWYgKCF0aGlzLmJnbVN0YXJ0ZWQpIHtcbiAgICAgICAgICB0aGlzLnN0YXJ0QmdtKCk7XG4gICAgICAgIH1cbiAgICAgIH0pO1xuICAgIH0gZWxzZSBpZiAodGhpcy5sb2FkZWQgJiYgIXRoaXMuYmdtU3RhcnRlZCkge1xuICAgICAgdGhpcy5zdGFydEJnbSgpO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBzdGFydEJnbSgpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMubG9hZGVkKSByZXR1cm47XG4gICAgdGhpcy5iZ21TdGFydGVkID0gdHJ1ZTtcbiAgICB0aGlzLmF1ZGlvLnBsYXlCZ20oJ2JnbScsIHsgbG9vcDogdHJ1ZSwgdm9sdW1lOiAwLjM4LCBmYWRlTXM6IDYwMCB9KTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5RW5ndWxmKGNvbWJvID0gMSk6IHZvaWQge1xuICAgIGNvbnN0IHJhdGUgPSBNYXRoLm1pbigxLjM4LCAwLjk2ICsgKGNvbWJvIC0gMSkgKiAwLjA1KTtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ2VuZ3VsZicsIHsgdm9sdW1lOiAwLjcyLCByYXRlLCBqaXR0ZXI6IDAuMDUsIG1pbkdhcE1zOiA0NSB9KTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5RmxhcmUoKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdmbGFyZScsIHsgdm9sdW1lOiAwLjg1LCByYXRlOiAxLjAsIG1pbkdhcE1zOiAyNTAgfSk7XG4gIH1cblxuICBwdWJsaWMgcGxheURpdmlkZSgpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ2RpdmlkZScsIHsgdm9sdW1lOiAwLjQ1LCByYXRlOiAxLjAsIGppdHRlcjogMC4xLCBtaW5HYXBNczogMTQwIH0pO1xuICB9XG5cbiAgcHVibGljIHBsYXlGZXZlcigpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ2ZldmVyJywgeyB2b2x1bWU6IDAuNzgsIHJhdGU6IDEuMCwgbWluR2FwTXM6IDYwMCB9KTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5SGVhbCgpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ2hlYWwnLCB7IHZvbHVtZTogMC43MiwgcmF0ZTogMS4wLCBqaXR0ZXI6IDAuMDYsIG1pbkdhcE1zOiA5MCB9KTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5RHJhaW4oKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdkcmFpbicsIHsgdm9sdW1lOiAwLjM4LCByYXRlOiAxLjAsIGppdHRlcjogMC4wOCwgbWluR2FwTXM6IDM2MCB9KTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5V2F2ZUNsZWFyKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnd2F2ZV9jbGVhcicsIHsgdm9sdW1lOiAwLjgyLCByYXRlOiAxLjAsIG1pbkdhcE1zOiA0MDAgfSk7XG4gIH1cblxuICBwdWJsaWMgcGxheUNsaWNrKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnY2xpY2snLCB7IHZvbHVtZTogMC41NSwgcmF0ZTogMS4wLCBtaW5HYXBNczogNjAgfSk7XG4gIH1cblxuICBwdWJsaWMgdG9nZ2xlTXV0ZSgpOiBib29sZWFuIHtcbiAgICByZXR1cm4gdGhpcy5hdWRpby50b2dnbGVNdXRlKCk7XG4gIH1cblxuICBwdWJsaWMgaXNNdXRlZCgpOiBib29sZWFuIHtcbiAgICByZXR1cm4gdGhpcy5hdWRpby5pc011dGVkKCk7XG4gIH1cbn1cbiIsICJpbXBvcnQgUGhhc2VyIGZyb20gJ3BoYXNlcic7XG5pbXBvcnQge1xuICBCTE9PRFNUUkVBTV9YLFxuICBCUkVBQ0hfREFNQUdFLFxuICBCUkVBQ0hfWCxcbiAgRU5HVUxGX1NUQU1JTkFfQ09TVCxcbiAgRVhIQVVTVF9SRUNPVkVSLFxuICBFWEhBVVNUX1RIUkVTSE9MRCxcbiAgRkVWRVJfRFVSQVRJT05fU0VDLFxuICBGRVZFUl9SRUlORk9SQ0VNRU5UX0NPVU5ULFxuICBGTEFSRV9DT09MRE9XTl9TRUMsXG4gIEZMQVJFX1JBRElVUyxcbiAgRkxBUkVfUkVJTkZPUkNFTUVOVF9DT1VOVCxcbiAgRkxBUkVfU0xPV19EVVJBVElPTixcbiAgRkxBUkVfU1RBTUlOQV9DT1NULFxuICBnZXRXYXZlQ29uZmlnLFxuICBIRUFMX1BIQVNFX0RVUkFUSU9OLFxuICBNQVhfSEVBTFRILFxuICBNQVhfU1RBTUlOQSxcbiAgUEFMRVRURSxcbiAgUExBVEVMRVRfSEVBTF9IUCxcbiAgUExBVEVMRVRfU1RBTUlOQV9SRVNUT1JFLFxuICBQTEFZX0JPVFRPTSxcbiAgUExBWV9UT1AsXG4gIFBMQVlFUl9ESVNQTEFZX1NJWkUsXG4gIFBMQVlFUl9FWEhBVVNURURfU1BFRUQsXG4gIFBMQVlFUl9SQURJVVMsXG4gIFBMQVlFUl9TUEVFRCxcbiAgU1RBTUlOQV9SRUdFTl9QRVJfU0VDLFxuICBTVEFNSU5BX1JFR0VOX1RPWElDX0RSQUlOLFxuICBXT1JMRF9ILFxuICBXT1JMRF9XLFxufSBmcm9tICcuLi9jb25maWcnO1xuaW1wb3J0IHR5cGUgeyBTb3VuZENvbnRyb2xsZXIgfSBmcm9tICcuLi9hdWRpbyc7XG5pbXBvcnQgdHlwZSB7IEh1ZFVJIH0gZnJvbSAnLi4vdWknO1xuaW1wb3J0IHR5cGUgeyBCYWN0ZXJpdW1LaW5kLCBHYW1lU2NyZWVuLCBHYW1lU3RhdGVTbmFwc2hvdCwgUGVyc2lzdGVudFJlY29yZHMgfSBmcm9tICcuLi90eXBlcyc7XG5cbmludGVyZmFjZSBCYWN0ZXJpdW1FbnRpdHkge1xuICBzcHJpdGU6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAga2luZDogQmFjdGVyaXVtS2luZDtcbiAgeDogbnVtYmVyO1xuICB5OiBudW1iZXI7XG4gIHZ4OiBudW1iZXI7XG4gIHZ5OiBudW1iZXI7XG4gIHJhZGl1czogbnVtYmVyO1xuICBiYXNlU2NhbGU6IG51bWJlcjtcbiAgaHA6IG51bWJlcjtcbiAgbWF4SHA6IG51bWJlcjtcbiAgc3BlZWQ6IG51bWJlcjtcbiAgZGl2aWRlVGltZXI6IG51bWJlcjtcbiAgZGl2aWRlRHVyYXRpb246IG51bWJlcjtcbiAgc2xvd1RpbWVyOiBudW1iZXI7XG4gIHdvYmJsZVBoYXNlOiBudW1iZXI7XG4gIGhpdEZsYXNoOiBudW1iZXI7XG4gIGdlbmVyYXRpb25zOiBudW1iZXI7XG59XG5cbmludGVyZmFjZSBSZWluZm9yY2VtZW50RW50aXR5IHtcbiAgc3ByaXRlOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHg6IG51bWJlcjtcbiAgeTogbnVtYmVyO1xuICB2eDogbnVtYmVyO1xuICB2eTogbnVtYmVyO1xuICBsaWZlOiBudW1iZXI7XG4gIG1heExpZmU6IG51bWJlcjtcbiAgc3BlZWQ6IG51bWJlcjtcbiAgd29iYmxlUGhhc2U6IG51bWJlcjtcbiAgZW5ndWxmQ29vbGRvd246IG51bWJlcjtcbn1cblxuaW50ZXJmYWNlIFBsYXRlbGV0RW50aXR5IHtcbiAgc3ByaXRlOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHg6IG51bWJlcjtcbiAgeTogbnVtYmVyO1xuICB2eDogbnVtYmVyO1xuICB2eTogbnVtYmVyO1xuICBsaWZlOiBudW1iZXI7XG4gIHB1bHNlUGhhc2U6IG51bWJlcjtcbn1cblxuaW50ZXJmYWNlIE5lY3JvdGljUG9ja2V0IHtcbiAgc3ByaXRlOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHg6IG51bWJlcjtcbiAgeTogbnVtYmVyO1xuICByYWRpdXM6IG51bWJlcjtcbiAgbGlmZTogbnVtYmVyO1xuICBtYXhMaWZlOiBudW1iZXI7XG4gIHB1bHNlUGhhc2U6IG51bWJlcjtcbn1cblxuaW50ZXJmYWNlIFJpbmdFZmZlY3Qge1xuICB4OiBudW1iZXI7XG4gIHk6IG51bWJlcjtcbiAgcmFkaXVzOiBudW1iZXI7XG4gIG1heFJhZGl1czogbnVtYmVyO1xuICBjb2xvcjogbnVtYmVyO1xuICBhbHBoYTogbnVtYmVyO1xuICBsaW5lV2lkdGg6IG51bWJlcjtcbiAgbGlmZTogbnVtYmVyO1xuICBtYXhMaWZlOiBudW1iZXI7XG59XG5cbmludGVyZmFjZSBQYXJ0aWNsZURvdCB7XG4gIHg6IG51bWJlcjtcbiAgeTogbnVtYmVyO1xuICB2eDogbnVtYmVyO1xuICB2eTogbnVtYmVyO1xuICByYWRpdXM6IG51bWJlcjtcbiAgY29sb3I6IG51bWJlcjtcbiAgbGlmZTogbnVtYmVyO1xuICBtYXhMaWZlOiBudW1iZXI7XG59XG5cbmludGVyZmFjZSBCbG9vZENvcnB1c2NsZSB7XG4gIHg6IG51bWJlcjtcbiAgeTogbnVtYmVyO1xuICB2eTogbnVtYmVyO1xuICByeDogbnVtYmVyO1xuICByeTogbnVtYmVyO1xuICBhbHBoYTogbnVtYmVyO1xufVxuXG5pbnRlcmZhY2UgVGlzc3VlUHVsc2VOb2RlIHtcbiAgeDogbnVtYmVyO1xuICB5OiBudW1iZXI7XG4gIGJhc2VSOiBudW1iZXI7XG4gIHBoYXNlOiBudW1iZXI7XG59XG5cbmV4cG9ydCBpbnRlcmZhY2UgU2NlbmVTZXJ2aWNlcyB7XG4gIHNvdW5kOiBTb3VuZENvbnRyb2xsZXI7XG4gIHVpOiBIdWRVSTtcbiAgcmVjb3JkczogUGVyc2lzdGVudFJlY29yZHM7XG4gIG9uU2F2ZVJlY29yZHM6IChyZWNvcmRzOiBQZXJzaXN0ZW50UmVjb3JkcykgPT4gdm9pZDtcbiAgb25SZWFkeTogKCkgPT4gdm9pZDtcbn1cblxuZXhwb3J0IGNsYXNzIEdhbWVTY2VuZSBleHRlbmRzIFBoYXNlci5TY2VuZSB7XG4gIHByaXZhdGUgc2VydmljZXMhOiBTY2VuZVNlcnZpY2VzO1xuXG4gIC8vIEdhbWUgc3RhdGVcbiAgcHJpdmF0ZSBzY3JlZW46IEdhbWVTY3JlZW4gPSAndGl0bGUnO1xuICBwcml2YXRlIHNjb3JlID0gMDtcbiAgcHJpdmF0ZSBoZWFsdGggPSBNQVhfSEVBTFRIO1xuICBwcml2YXRlIHN0YW1pbmEgPSBNQVhfU1RBTUlOQTtcbiAgcHJpdmF0ZSBleGhhdXN0ZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBpblRveGljID0gZmFsc2U7XG4gIHByaXZhdGUgd2F2ZSA9IDE7XG4gIHByaXZhdGUgd2F2ZVNwYXduc1JlbWFpbmluZyA9IDA7XG4gIHByaXZhdGUgd2F2ZVNwYXduVGltZXIgPSAwO1xuICBwcml2YXRlIGVuZ3VsZmVkVG90YWwgPSAwO1xuICBwcml2YXRlIGNvbWJvQ291bnQgPSAwO1xuICBwcml2YXRlIGNvbWJvVGltZXIgPSAwO1xuXG4gIHByaXZhdGUgZmV2ZXJBY3RpdmUgPSBmYWxzZTtcbiAgcHJpdmF0ZSBmZXZlclRpbWVyID0gMDtcbiAgcHJpdmF0ZSB0ZW1wZXJhdHVyZSA9IDM3LjA7XG5cbiAgcHJpdmF0ZSBoZWFsaW5nQWN0aXZlID0gZmFsc2U7XG4gIHByaXZhdGUgaGVhbGluZ1RpbWVyID0gMDtcblxuICBwcml2YXRlIGZsYXJlQ29vbGRvd24gPSAwO1xuICBwcml2YXRlIGVsYXBzZWQgPSAwO1xuICBwcml2YXRlIHNjcmVlblNoYWtlID0gMDtcbiAgcHJpdmF0ZSBodWRTeW5jQWNjdW0gPSAwO1xuXG4gIC8vIFBsYXllciBzdGF0ZVxuICBwcml2YXRlIHBsYXllclNwcml0ZSE6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSBwbGF5ZXJYID0gNDgwO1xuICBwcml2YXRlIHBsYXllclkgPSBXT1JMRF9IICogMC41O1xuICBwcml2YXRlIHBsYXllclZ4ID0gMDtcbiAgcHJpdmF0ZSBwbGF5ZXJWeSA9IDA7XG4gIHByaXZhdGUgcGxheWVyU3F1aXNoID0gMDtcbiAgcHJpdmF0ZSBwbGF5ZXJIaXRGbGFzaCA9IDA7XG4gIHByaXZhdGUgcG9pbnRlclRhcmdldDogeyB4OiBudW1iZXI7IHk6IG51bWJlciB9IHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgcG9pbnRlckRvd24gPSBmYWxzZTtcblxuICAvLyBJbnB1dCBrZXlzXG4gIHByaXZhdGUgY3Vyc29ycyE6IFBoYXNlci5UeXBlcy5JbnB1dC5LZXlib2FyZC5DdXJzb3JLZXlzO1xuICBwcml2YXRlIGtleXMhOiB7XG4gICAgVzogUGhhc2VyLklucHV0LktleWJvYXJkLktleTtcbiAgICBBOiBQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuS2V5O1xuICAgIFM6IFBoYXNlci5JbnB1dC5LZXlib2FyZC5LZXk7XG4gICAgRDogUGhhc2VyLklucHV0LktleWJvYXJkLktleTtcbiAgICBTUEFDRTogUGhhc2VyLklucHV0LktleWJvYXJkLktleTtcbiAgICBFOiBQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuS2V5O1xuICAgIFA6IFBoYXNlci5JbnB1dC5LZXlib2FyZC5LZXk7XG4gICAgRVNDOiBQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuS2V5O1xuICAgIE06IFBoYXNlci5JbnB1dC5LZXlib2FyZC5LZXk7XG4gICAgRU5URVI6IFBoYXNlci5JbnB1dC5LZXlib2FyZC5LZXk7XG4gIH07XG4gIHByaXZhdGUgZ2FtZXBhZEZsYXJlUHJldiA9IGZhbHNlO1xuXG4gIC8vIExheWVycyAmIEdyYXBoaWNzXG4gIHByaXZhdGUgYmdJbWFnZSE6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSBlbnZHZnghOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgZnhCYWNrR2Z4ITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIGZ4RnJvbnRHZnghOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgZmV2ZXJPdmVybGF5R2Z4ITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuXG4gIC8vIEVudGl0eSBwb29sc1xuICBwcml2YXRlIGJhY3RlcmlhOiBCYWN0ZXJpdW1FbnRpdHlbXSA9IFtdO1xuICBwcml2YXRlIHJlaW5mb3JjZW1lbnRzOiBSZWluZm9yY2VtZW50RW50aXR5W10gPSBbXTtcbiAgcHJpdmF0ZSBwbGF0ZWxldHM6IFBsYXRlbGV0RW50aXR5W10gPSBbXTtcbiAgcHJpdmF0ZSBuZWNyb3RpY1BvY2tldHM6IE5lY3JvdGljUG9ja2V0W10gPSBbXTtcbiAgcHJpdmF0ZSByaW5nczogUmluZ0VmZmVjdFtdID0gW107XG4gIHByaXZhdGUgcGFydGljbGVzOiBQYXJ0aWNsZURvdFtdID0gW107XG4gIHByaXZhdGUgY29ycHVzY2xlczogQmxvb2RDb3JwdXNjbGVbXSA9IFtdO1xuICBwcml2YXRlIHRpc3N1ZU5vZGVzOiBUaXNzdWVQdWxzZU5vZGVbXSA9IFtdO1xuICBwcml2YXRlIGZsb2F0aW5nVGV4dHM6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0W10gPSBbXTtcblxuICBwcml2YXRlIHJlc2l6ZUhhbmRsZXI/OiAoZ2FtZVNpemU6IFBoYXNlci5TdHJ1Y3RzLlNpemUpID0+IHZvaWQ7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgc3VwZXIoeyBrZXk6ICdHYW1lU2NlbmUnIH0pO1xuICB9XG5cbiAgcHVibGljIHNldFNlcnZpY2VzKHNlcnZpY2VzOiBTY2VuZVNlcnZpY2VzKTogdm9pZCB7XG4gICAgdGhpcy5zZXJ2aWNlcyA9IHNlcnZpY2VzO1xuICB9XG5cbiAgcHVibGljIHByZWxvYWQoKTogdm9pZCB7XG4gICAgdGhpcy5sb2FkLmltYWdlKCd0aXNzdWVfYmcnLCAnYXNzZXRzL2JhY2tncm91bmRzL3Rpc3N1ZV9iZy5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ21hY3JvcGhhZ2UnLCAnYXNzZXRzL3Nwcml0ZXMvbWFjcm9waGFnZS5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2JhY3Rlcml1bV9jcmltc29uJywgJ2Fzc2V0cy9zcHJpdGVzL2JhY3Rlcml1bV9jcmltc29uLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnYmFjdGVyaXVtX2Zhc3QnLCAnYXNzZXRzL3Nwcml0ZXMvYmFjdGVyaXVtX2Zhc3QucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdyZWluZm9yY2VtZW50JywgJ2Fzc2V0cy9zcHJpdGVzL3JlaW5mb3JjZW1lbnQucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdwbGF0ZWxldCcsICdhc3NldHMvc3ByaXRlcy9wbGF0ZWxldC5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ25lY3JvdGljX3BvY2tldCcsICdhc3NldHMvc3ByaXRlcy9uZWNyb3RpY19wb2NrZXQucG5nJyk7XG4gIH1cblxuICBwdWJsaWMgY3JlYXRlKCk6IHZvaWQge1xuICAgIHRoaXMuY2FtZXJhcy5tYWluLnNldEJhY2tncm91bmRDb2xvcihQQUxFVFRFLmJnRGVlcCk7XG5cbiAgICAvLyBFeHRlbmRlZCBiYWNrZ3JvdW5kIHNvIHdpZGUvdGFsbCB2aWV3cG9ydHMgbmV2ZXIgc2hvdyBiYXJlIGVkZ2VzXG4gICAgdGhpcy5iZ0ltYWdlID0gdGhpcy5hZGQuaW1hZ2UoV09STERfVyAqIDAuNSwgV09STERfSCAqIDAuNSwgJ3Rpc3N1ZV9iZycpO1xuICAgIHRoaXMuYmdJbWFnZS5zZXREaXNwbGF5U2l6ZShXT1JMRF9XICogMS40NSwgV09STERfSCAqIDEuNDUpO1xuICAgIHRoaXMuYmdJbWFnZS5zZXRBbHBoYSgwLjg4KTtcbiAgICB0aGlzLmJnSW1hZ2Uuc2V0RGVwdGgoMCk7XG5cbiAgICAvLyBMaXZpbmcgcHVsc2luZyB0aXNzdWUgb3ZlcmxheSArIFNraW4gY3V0IGJyZWFjaCArIEJsb29kc3RyZWFtIGNoYW5uZWxcbiAgICB0aGlzLmVudkdmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoMik7XG4gICAgdGhpcy5meEJhY2tHZnggPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDQpO1xuXG4gICAgLy8gRGllZ2V0aWMgem9uZSBsYWJlbHMgYWxvbmcgbGVmdCBTa2luIEN1dCBCcmVhY2ggYW5kIHJpZ2h0IEJsb29kc3RyZWFtIENoYW5uZWxcbiAgICB0aGlzLmFkZFxuICAgICAgLnRleHQoMzgsIFdPUkxEX0ggKiAwLjUsICdTS0lOIENVVCBCUkVBQ0gnLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdMaWxpdGFPbmUsIHNhbnMtc2VyaWYnLFxuICAgICAgICBmb250U2l6ZTogJzIwcHgnLFxuICAgICAgICBjb2xvcjogJyNmZmIyNmInLFxuICAgICAgICBsZXR0ZXJTcGFjaW5nOiAzLFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41KVxuICAgICAgLnNldFJvdGF0aW9uKC1NYXRoLlBJICogMC41KVxuICAgICAgLnNldEFscGhhKDAuNTUpXG4gICAgICAuc2V0RGVwdGgoMyk7XG5cbiAgICB0aGlzLmFkZFxuICAgICAgLnRleHQoV09STERfVyAtIDQyLCBXT1JMRF9IICogMC41LCAnQkxPT0RTVFJFQU0nLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdMaWxpdGFPbmUsIHNhbnMtc2VyaWYnLFxuICAgICAgICBmb250U2l6ZTogJzIwcHgnLFxuICAgICAgICBjb2xvcjogJyNmZjllYjUnLFxuICAgICAgICBsZXR0ZXJTcGFjaW5nOiA0LFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41KVxuICAgICAgLnNldFJvdGF0aW9uKE1hdGguUEkgKiAwLjUpXG4gICAgICAuc2V0QWxwaGEoMC41NSlcbiAgICAgIC5zZXREZXB0aCgzKTtcblxuICAgIC8vIFBsYXllciBNYWNyb3BoYWdlXG4gICAgdGhpcy5wbGF5ZXJTcHJpdGUgPSB0aGlzLmFkZC5pbWFnZSh0aGlzLnBsYXllclgsIHRoaXMucGxheWVyWSwgJ21hY3JvcGhhZ2UnKTtcbiAgICB0aGlzLnBsYXllclNwcml0ZS5zZXREaXNwbGF5U2l6ZShQTEFZRVJfRElTUExBWV9TSVpFLCBQTEFZRVJfRElTUExBWV9TSVpFKTtcbiAgICB0aGlzLnBsYXllclNwcml0ZS5zZXREZXB0aCgxNSk7XG5cbiAgICB0aGlzLmZ4RnJvbnRHZnggPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDI1KTtcbiAgICB0aGlzLmZldmVyT3ZlcmxheUdmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoMzApO1xuXG4gICAgLy8gUHJlY29tcHV0ZSBhbWJpZW50IHRpc3N1ZSBwdWxzZSBub2RlcyBhbmQgYmxvb2RzdHJlYW0gY29ycHVzY2xlc1xuICAgIHRoaXMuaW5pdEFtYmllbnRCaW9sb2d5KCk7XG5cbiAgICAvLyBLZXlib2FyZCBiaW5kaW5nc1xuICAgIGlmICh0aGlzLmlucHV0LmtleWJvYXJkKSB7XG4gICAgICB0aGlzLmN1cnNvcnMgPSB0aGlzLmlucHV0LmtleWJvYXJkLmNyZWF0ZUN1cnNvcktleXMoKTtcbiAgICAgIHRoaXMua2V5cyA9IHtcbiAgICAgICAgVzogdGhpcy5pbnB1dC5rZXlib2FyZC5hZGRLZXkoUGhhc2VyLklucHV0LktleWJvYXJkLktleUNvZGVzLlcpLFxuICAgICAgICBBOiB0aGlzLmlucHV0LmtleWJvYXJkLmFkZEtleShQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuS2V5Q29kZXMuQSksXG4gICAgICAgIFM6IHRoaXMuaW5wdXQua2V5Ym9hcmQuYWRkS2V5KFBoYXNlci5JbnB1dC5LZXlib2FyZC5LZXlDb2Rlcy5TKSxcbiAgICAgICAgRDogdGhpcy5pbnB1dC5rZXlib2FyZC5hZGRLZXkoUGhhc2VyLklucHV0LktleWJvYXJkLktleUNvZGVzLkQpLFxuICAgICAgICBTUEFDRTogdGhpcy5pbnB1dC5rZXlib2FyZC5hZGRLZXkoUGhhc2VyLklucHV0LktleWJvYXJkLktleUNvZGVzLlNQQUNFKSxcbiAgICAgICAgRTogdGhpcy5pbnB1dC5rZXlib2FyZC5hZGRLZXkoUGhhc2VyLklucHV0LktleWJvYXJkLktleUNvZGVzLkUpLFxuICAgICAgICBQOiB0aGlzLmlucHV0LmtleWJvYXJkLmFkZEtleShQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuS2V5Q29kZXMuUCksXG4gICAgICAgIEVTQzogdGhpcy5pbnB1dC5rZXlib2FyZC5hZGRLZXkoUGhhc2VyLklucHV0LktleWJvYXJkLktleUNvZGVzLkVTQyksXG4gICAgICAgIE06IHRoaXMuaW5wdXQua2V5Ym9hcmQuYWRkS2V5KFBoYXNlci5JbnB1dC5LZXlib2FyZC5LZXlDb2Rlcy5NKSxcbiAgICAgICAgRU5URVI6IHRoaXMuaW5wdXQua2V5Ym9hcmQuYWRkS2V5KFBoYXNlci5JbnB1dC5LZXlib2FyZC5LZXlDb2Rlcy5FTlRFUiksXG4gICAgICB9O1xuXG4gICAgICB0aGlzLmtleXMuU1BBQ0Uub24oJ2Rvd24nLCAoKSA9PiB7XG4gICAgICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnKSB7XG4gICAgICAgICAgdGhpcy50cmlnZ2VyRmxhcmUoKTtcbiAgICAgICAgfSBlbHNlIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3RpdGxlJykge1xuICAgICAgICAgIHRoaXMuc3RhcnRHYW1lKCk7XG4gICAgICAgIH1cbiAgICAgIH0pO1xuICAgICAgdGhpcy5rZXlzLkUub24oJ2Rvd24nLCAoKSA9PiB7XG4gICAgICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnKSB0aGlzLnRyaWdnZXJGbGFyZSgpO1xuICAgICAgfSk7XG4gICAgICB0aGlzLmtleXMuRU5URVIub24oJ2Rvd24nLCAoKSA9PiB7XG4gICAgICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3RpdGxlJykgdGhpcy5zdGFydEdhbWUoKTtcbiAgICAgICAgZWxzZSBpZiAodGhpcy5zY3JlZW4gPT09ICdnYW1lb3ZlcicpIHRoaXMucmVzdGFydEdhbWUoKTtcbiAgICAgIH0pO1xuICAgICAgdGhpcy5rZXlzLlAub24oJ2Rvd24nLCAoKSA9PiB0aGlzLnRvZ2dsZVBhdXNlKCkpO1xuICAgICAgdGhpcy5rZXlzLkVTQy5vbignZG93bicsICgpID0+IHRoaXMudG9nZ2xlUGF1c2UoKSk7XG4gICAgICB0aGlzLmtleXMuTS5vbignZG93bicsICgpID0+IHtcbiAgICAgICAgY29uc3QgbXV0ZWQgPSB0aGlzLnNlcnZpY2VzLnNvdW5kLnRvZ2dsZU11dGUoKTtcbiAgICAgICAgdGhpcy5zZXJ2aWNlcy51aS5zZXRNdXRlSWNvbihtdXRlZCk7XG4gICAgICB9KTtcbiAgICB9XG5cbiAgICAvLyBQb2ludGVyIC8gVG91Y2ggZGlyZWN0IHN0ZWVyaW5nXG4gICAgdGhpcy5pbnB1dC5vbigncG9pbnRlcmRvd24nLCAocG9pbnRlcjogUGhhc2VyLklucHV0LlBvaW50ZXIpID0+IHtcbiAgICAgIHRoaXMuc2VydmljZXMuc291bmQudW5sb2NrQW5kTG9hZCgpO1xuICAgICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcbiAgICAgIHRoaXMucG9pbnRlckRvd24gPSB0cnVlO1xuICAgICAgY29uc3Qgd3AgPSB0aGlzLmNhbWVyYXMubWFpbi5nZXRXb3JsZFBvaW50KHBvaW50ZXIueCwgcG9pbnRlci55KTtcbiAgICAgIHRoaXMucG9pbnRlclRhcmdldCA9IHtcbiAgICAgICAgeDogUGhhc2VyLk1hdGguQ2xhbXAod3AueCwgQlJFQUNIX1ggKyAyMCwgQkxPT0RTVFJFQU1fWCAtIDIwKSxcbiAgICAgICAgeTogUGhhc2VyLk1hdGguQ2xhbXAod3AueSwgUExBWV9UT1AsIFBMQVlfQk9UVE9NKSxcbiAgICAgIH07XG4gICAgfSk7XG5cbiAgICB0aGlzLmlucHV0Lm9uKCdwb2ludGVybW92ZScsIChwb2ludGVyOiBQaGFzZXIuSW5wdXQuUG9pbnRlcikgPT4ge1xuICAgICAgaWYgKCF0aGlzLnBvaW50ZXJEb3duIHx8IHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcbiAgICAgIGNvbnN0IHdwID0gdGhpcy5jYW1lcmFzLm1haW4uZ2V0V29ybGRQb2ludChwb2ludGVyLngsIHBvaW50ZXIueSk7XG4gICAgICB0aGlzLnBvaW50ZXJUYXJnZXQgPSB7XG4gICAgICAgIHg6IFBoYXNlci5NYXRoLkNsYW1wKHdwLngsIEJSRUFDSF9YICsgMjAsIEJMT09EU1RSRUFNX1ggLSAyMCksXG4gICAgICAgIHk6IFBoYXNlci5NYXRoLkNsYW1wKHdwLnksIFBMQVlfVE9QLCBQTEFZX0JPVFRPTSksXG4gICAgICB9O1xuICAgIH0pO1xuXG4gICAgdGhpcy5pbnB1dC5vbigncG9pbnRlcnVwJywgKCkgPT4ge1xuICAgICAgdGhpcy5wb2ludGVyRG93biA9IGZhbHNlO1xuICAgIH0pO1xuXG4gICAgLy8gUmVzcG9uc2l2ZSBjYW1lcmEgZnJhbWluZ1xuICAgIHRoaXMuYXBwbHlDYW1lcmFMYXlvdXQodGhpcy5zY2FsZS53aWR0aCwgdGhpcy5zY2FsZS5oZWlnaHQpO1xuICAgIHRoaXMucmVzaXplSGFuZGxlciA9IChnYW1lU2l6ZTogUGhhc2VyLlN0cnVjdHMuU2l6ZSkgPT4ge1xuICAgICAgdGhpcy5hcHBseUNhbWVyYUxheW91dChnYW1lU2l6ZS53aWR0aCwgZ2FtZVNpemUuaGVpZ2h0KTtcbiAgICB9O1xuICAgIHRoaXMuc2NhbGUub24oJ3Jlc2l6ZScsIHRoaXMucmVzaXplSGFuZGxlcik7XG5cbiAgICB0aGlzLmV2ZW50cy5vbmNlKCdzaHV0ZG93bicsICgpID0+IHtcbiAgICAgIGlmICh0aGlzLnJlc2l6ZUhhbmRsZXIpIHtcbiAgICAgICAgdGhpcy5zY2FsZS5vZmYoJ3Jlc2l6ZScsIHRoaXMucmVzaXplSGFuZGxlcik7XG4gICAgICB9XG4gICAgICB0aGlzLmNsZWFyQWxsRW50aXRpZXMoKTtcbiAgICB9KTtcblxuICAgIC8vIFNlZWQgYSBsaXZlbHkgYW1iaWVudCBhdHRyYWN0IHNjZW5lIG9uIFRpdGxlIHNjcmVlblxuICAgIHRoaXMucmVzZXRSdW5TdGF0ZSgndGl0bGUnKTtcbiAgICB0aGlzLnNlZWRUaXRsZVNob3djYXNlKCk7XG5cbiAgICB0aGlzLnNlcnZpY2VzLm9uUmVhZHkoKTtcbiAgICB0aGlzLnNlcnZpY2VzLnVpLnN5bmModGhpcy5nZXRTbmFwc2hvdCgpKTtcbiAgfVxuXG4gIHByaXZhdGUgYXBwbHlDYW1lcmFMYXlvdXQodmlld1c6IG51bWJlciwgdmlld0g6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGNhbSA9IHRoaXMuY2FtZXJhcy5tYWluO1xuICAgIGlmICghY2FtKSByZXR1cm47XG4gICAgY29uc3Qgem9vbSA9IE1hdGgubWluKHZpZXdXIC8gV09STERfVywgdmlld0ggLyBXT1JMRF9IKTtcbiAgICBjYW0uc2V0Wm9vbShNYXRoLm1heCgwLjI1LCB6b29tKSk7XG4gICAgY2FtLmNlbnRlck9uKFdPUkxEX1cgKiAwLjUsIFdPUkxEX0ggKiAwLjUpO1xuICB9XG5cbiAgcHJpdmF0ZSBpbml0QW1iaWVudEJpb2xvZ3koKTogdm9pZCB7XG4gICAgdGhpcy50aXNzdWVOb2RlcyA9IFtdO1xuICAgIGNvbnN0IGNvbHMgPSAxMDtcbiAgICBjb25zdCByb3dzID0gNTtcbiAgICBmb3IgKGxldCByID0gMDsgciA8IHJvd3M7IHIrKykge1xuICAgICAgZm9yIChsZXQgYyA9IDA7IGMgPCBjb2xzOyBjKyspIHtcbiAgICAgICAgY29uc3Qgb2Zmc2V0WCA9IHIgJSAyID09PSAwID8gMCA6IDUyO1xuICAgICAgICBjb25zdCB4ID0gQlJFQUNIX1ggKyA3NSArIGMgKiAxMDIgKyBvZmZzZXRYO1xuICAgICAgICBjb25zdCB5ID0gUExBWV9UT1AgKyA1NSArIHIgKiAxMTY7XG4gICAgICAgIGlmICh4IDwgQkxPT0RTVFJFQU1fWCAtIDQwKSB7XG4gICAgICAgICAgdGhpcy50aXNzdWVOb2Rlcy5wdXNoKHtcbiAgICAgICAgICAgIHgsXG4gICAgICAgICAgICB5LFxuICAgICAgICAgICAgYmFzZVI6IDI2ICsgKChyICogNyArIGMgKiAxMykgJSAxNCksXG4gICAgICAgICAgICBwaGFzZTogKHIgKiAwLjkgKyBjICogMC42NSkgJSAoTWF0aC5QSSAqIDIpLFxuICAgICAgICAgIH0pO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuXG4gICAgdGhpcy5jb3JwdXNjbGVzID0gW107XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCAyMjsgaSsrKSB7XG4gICAgICB0aGlzLmNvcnB1c2NsZXMucHVzaCh7XG4gICAgICAgIHg6IEJMT09EU1RSRUFNX1ggKyAyNiArIChpICogMzcpICUgODgsXG4gICAgICAgIHk6IChpICogNzMpICUgV09STERfSCxcbiAgICAgICAgdnk6IDU1ICsgKGkgJSA1KSAqIDE4LFxuICAgICAgICByeDogMTAgKyAoaSAlIDQpICogMyxcbiAgICAgICAgcnk6IDE1ICsgKGkgJSAzKSAqIDQsXG4gICAgICAgIGFscGhhOiAwLjMyICsgKGkgJSA0KSAqIDAuMSxcbiAgICAgIH0pO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgY2xlYXJBbGxFbnRpdGllcygpOiB2b2lkIHtcbiAgICBmb3IgKGNvbnN0IGIgb2YgdGhpcy5iYWN0ZXJpYSkgYi5zcHJpdGUuZGVzdHJveSgpO1xuICAgIGZvciAoY29uc3QgciBvZiB0aGlzLnJlaW5mb3JjZW1lbnRzKSByLnNwcml0ZS5kZXN0cm95KCk7XG4gICAgZm9yIChjb25zdCBwIG9mIHRoaXMucGxhdGVsZXRzKSBwLnNwcml0ZS5kZXN0cm95KCk7XG4gICAgZm9yIChjb25zdCBuIG9mIHRoaXMubmVjcm90aWNQb2NrZXRzKSBuLnNwcml0ZS5kZXN0cm95KCk7XG4gICAgZm9yIChjb25zdCB0IG9mIHRoaXMuZmxvYXRpbmdUZXh0cykgdC5kZXN0cm95KCk7XG4gICAgdGhpcy5iYWN0ZXJpYSA9IFtdO1xuICAgIHRoaXMucmVpbmZvcmNlbWVudHMgPSBbXTtcbiAgICB0aGlzLnBsYXRlbGV0cyA9IFtdO1xuICAgIHRoaXMubmVjcm90aWNQb2NrZXRzID0gW107XG4gICAgdGhpcy5yaW5ncyA9IFtdO1xuICAgIHRoaXMucGFydGljbGVzID0gW107XG4gICAgdGhpcy5mbG9hdGluZ1RleHRzID0gW107XG4gIH1cblxuICBwcml2YXRlIHJlc2V0UnVuU3RhdGUodGFyZ2V0U2NyZWVuOiBHYW1lU2NyZWVuKTogdm9pZCB7XG4gICAgdGhpcy5jbGVhckFsbEVudGl0aWVzKCk7XG4gICAgdGhpcy5zY3JlZW4gPSB0YXJnZXRTY3JlZW47XG4gICAgdGhpcy5zY29yZSA9IDA7XG4gICAgdGhpcy5oZWFsdGggPSBNQVhfSEVBTFRIO1xuICAgIHRoaXMuc3RhbWluYSA9IE1BWF9TVEFNSU5BO1xuICAgIHRoaXMuZXhoYXVzdGVkID0gZmFsc2U7XG4gICAgdGhpcy5pblRveGljID0gZmFsc2U7XG4gICAgdGhpcy53YXZlID0gMTtcbiAgICB0aGlzLndhdmVTcGF3bnNSZW1haW5pbmcgPSAwO1xuICAgIHRoaXMud2F2ZVNwYXduVGltZXIgPSAwO1xuICAgIHRoaXMuZW5ndWxmZWRUb3RhbCA9IDA7XG4gICAgdGhpcy5jb21ib0NvdW50ID0gMDtcbiAgICB0aGlzLmNvbWJvVGltZXIgPSAwO1xuICAgIHRoaXMuZmV2ZXJBY3RpdmUgPSBmYWxzZTtcbiAgICB0aGlzLmZldmVyVGltZXIgPSAwO1xuICAgIHRoaXMudGVtcGVyYXR1cmUgPSAzNy4wO1xuICAgIHRoaXMuaGVhbGluZ0FjdGl2ZSA9IGZhbHNlO1xuICAgIHRoaXMuaGVhbGluZ1RpbWVyID0gMDtcbiAgICB0aGlzLmZsYXJlQ29vbGRvd24gPSAwO1xuICAgIHRoaXMuc2NyZWVuU2hha2UgPSAwO1xuICAgIHRoaXMucG9pbnRlclRhcmdldCA9IG51bGw7XG4gICAgdGhpcy5wb2ludGVyRG93biA9IGZhbHNlO1xuXG4gICAgdGhpcy5wbGF5ZXJYID0gNDcwO1xuICAgIHRoaXMucGxheWVyWSA9IFdPUkxEX0ggKiAwLjU7XG4gICAgdGhpcy5wbGF5ZXJWeCA9IDA7XG4gICAgdGhpcy5wbGF5ZXJWeSA9IDA7XG4gICAgdGhpcy5wbGF5ZXJTcXVpc2ggPSAwO1xuICAgIHRoaXMucGxheWVySGl0Rmxhc2ggPSAwO1xuICAgIHRoaXMucGxheWVyU3ByaXRlLnNldFBvc2l0aW9uKHRoaXMucGxheWVyWCwgdGhpcy5wbGF5ZXJZKTtcbiAgICB0aGlzLnBsYXllclNwcml0ZS5zZXREaXNwbGF5U2l6ZShQTEFZRVJfRElTUExBWV9TSVpFLCBQTEFZRVJfRElTUExBWV9TSVpFKTtcbiAgICB0aGlzLnBsYXllclNwcml0ZS5jbGVhclRpbnQoKS5zZXRUaW50TW9kZShQaGFzZXIuVGludE1vZGVzLk1VTFRJUExZKTtcbiAgfVxuXG4gIHByaXZhdGUgc2VlZFRpdGxlU2hvd2Nhc2UoKTogdm9pZCB7XG4gICAgLy8gQSBjb3VwbGUgb2YgZGVjb3JhdGl2ZSBkcmlmdGluZyBiYWN0ZXJpYSAmIGEgcGxhdGVsZXQgaW4gdGhlIGxpdmUgYmFja2dyb3VuZCBiZWhpbmQgVGl0bGVcbiAgICB0aGlzLnNwYXduQmFjdGVyaXVtKCdjcmltc29uJywgMjQwLCAyMTApO1xuICAgIHRoaXMuc3Bhd25CYWN0ZXJpdW0oJ2NyaW1zb24nLCAyOTAsIDUyMCk7XG4gICAgdGhpcy5zcGF3bkJhY3Rlcml1bSgnZmFzdCcsIDE5MCwgMzYwKTtcbiAgICB0aGlzLnNwYXduTmVjcm90aWNQb2NrZXQoNzYwLCAyMzAsIDYwKTtcbiAgICB0aGlzLnNwYXduUGxhdGVsZXQoOTgwLCA0ODApO1xuICB9XG5cbiAgcHVibGljIHN0YXJ0R2FtZSgpOiB2b2lkIHtcbiAgICB0aGlzLnNlcnZpY2VzLnNvdW5kLnVubG9ja0FuZExvYWQoKTtcbiAgICB0aGlzLnNlcnZpY2VzLnNvdW5kLnBsYXlDbGljaygpO1xuICAgIHRoaXMucmVzZXRSdW5TdGF0ZSgncGxheWluZycpO1xuICAgIHRoaXMuYmVnaW5XYXZlKDEpO1xuICAgIHRoaXMuc2VydmljZXMudWkuc3luYyh0aGlzLmdldFNuYXBzaG90KCkpO1xuICB9XG5cbiAgcHVibGljIHJlc3RhcnRHYW1lKCk6IHZvaWQge1xuICAgIHRoaXMuc2VydmljZXMuc291bmQudW5sb2NrQW5kTG9hZCgpO1xuICAgIHRoaXMuc2VydmljZXMuc291bmQucGxheUNsaWNrKCk7XG4gICAgdGhpcy5yZXNldFJ1blN0YXRlKCdwbGF5aW5nJyk7XG4gICAgdGhpcy5iZWdpbldhdmUoMSk7XG4gICAgdGhpcy5zZXJ2aWNlcy51aS5zeW5jKHRoaXMuZ2V0U25hcHNob3QoKSk7XG4gIH1cblxuICBwdWJsaWMgcGF1c2VHYW1lKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG4gICAgdGhpcy5zZXJ2aWNlcy5zb3VuZC5wbGF5Q2xpY2soKTtcbiAgICB0aGlzLnNjcmVlbiA9ICdwYXVzZWQnO1xuICAgIHRoaXMuc2VydmljZXMudWkuc3luYyh0aGlzLmdldFNuYXBzaG90KCkpO1xuICB9XG5cbiAgcHVibGljIHJlc3VtZUdhbWUoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGF1c2VkJykgcmV0dXJuO1xuICAgIHRoaXMuc2VydmljZXMuc291bmQucGxheUNsaWNrKCk7XG4gICAgdGhpcy5zY3JlZW4gPSAncGxheWluZyc7XG4gICAgdGhpcy5zZXJ2aWNlcy51aS5zeW5jKHRoaXMuZ2V0U25hcHNob3QoKSk7XG4gIH1cblxuICBwdWJsaWMgdG9nZ2xlUGF1c2UoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuID09PSAncGxheWluZycpIHRoaXMucGF1c2VHYW1lKCk7XG4gICAgZWxzZSBpZiAodGhpcy5zY3JlZW4gPT09ICdwYXVzZWQnKSB0aGlzLnJlc3VtZUdhbWUoKTtcbiAgfVxuXG4gIHB1YmxpYyB0cmlnZ2VyRmxhcmUoKTogYm9vbGVhbiB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybiBmYWxzZTtcbiAgICBpZiAodGhpcy5mbGFyZUNvb2xkb3duID4gMCB8fCB0aGlzLnN0YW1pbmEgPCBGTEFSRV9TVEFNSU5BX0NPU1QpIHJldHVybiBmYWxzZTtcblxuICAgIHRoaXMuc2VydmljZXMuc291bmQudW5sb2NrQW5kTG9hZCgpO1xuICAgIHRoaXMuc3RhbWluYSA9IE1hdGgubWF4KDAsIHRoaXMuc3RhbWluYSAtIEZMQVJFX1NUQU1JTkFfQ09TVCk7XG4gICAgdGhpcy5mbGFyZUNvb2xkb3duID0gRkxBUkVfQ09PTERPV05fU0VDO1xuICAgIGlmICh0aGlzLnN0YW1pbmEgPD0gRVhIQVVTVF9USFJFU0hPTEQpIHtcbiAgICAgIHRoaXMuZXhoYXVzdGVkID0gdHJ1ZTtcbiAgICB9XG5cbiAgICB0aGlzLnNlcnZpY2VzLnNvdW5kLnBsYXlGbGFyZSgpO1xuICAgIHRoaXMucGxheWVyU3F1aXNoID0gMC4zMjtcbiAgICB0aGlzLnNjcmVlblNoYWtlID0gTWF0aC5tYXgodGhpcy5zY3JlZW5TaGFrZSwgNSk7XG4gICAgbmF2aWdhdG9yLnZpYnJhdGU/LigxOCk7XG5cbiAgICAvLyBDb25jZW50cmljIGdvbGRlbiBjeXRva2luZSBzaWduYWwgcmluZ3NcbiAgICB0aGlzLnNwYXduUmluZyh0aGlzLnBsYXllclgsIHRoaXMucGxheWVyWSwgRkxBUkVfUkFESVVTLCBQQUxFVFRFLmZsYXJlR29sZCwgNSwgMC43Mik7XG4gICAgdGhpcy5zcGF3blJpbmcodGhpcy5wbGF5ZXJYLCB0aGlzLnBsYXllclksIEZMQVJFX1JBRElVUyAqIDAuNjUsIFBBTEVUVEUuZmxhcmVPcmFuZ2UsIDMsIDAuNTIpO1xuICAgIHRoaXMuc3Bhd25CdXJzdCh0aGlzLnBsYXllclgsIHRoaXMucGxheWVyWSwgUEFMRVRURS5mbGFyZUdvbGQsIDE2LCAxODApO1xuXG4gICAgLy8gU2xvdyBuZWFyYnkgYmFjdGVyaWEgY2F1Z2h0IGluIHRoZSBjeXRva2luZSB3YXZlXG4gICAgZm9yIChjb25zdCBiIG9mIHRoaXMuYmFjdGVyaWEpIHtcbiAgICAgIGNvbnN0IGRpc3QgPSBQaGFzZXIuTWF0aC5EaXN0YW5jZS5CZXR3ZWVuKHRoaXMucGxheWVyWCwgdGhpcy5wbGF5ZXJZLCBiLngsIGIueSk7XG4gICAgICBpZiAoZGlzdCA8PSBGTEFSRV9SQURJVVMpIHtcbiAgICAgICAgYi5zbG93VGltZXIgPSBNYXRoLm1heChiLnNsb3dUaW1lciwgRkxBUkVfU0xPV19EVVJBVElPTik7XG4gICAgICAgIGIuaGl0Rmxhc2ggPSAwLjI1O1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIFN1bW1vbiBmYXN0LW1vdmluZyBibG9vZHN0cmVhbSByZWluZm9yY2VtZW50c1xuICAgIGNvbnN0IGNvdW50ID0gdGhpcy5mZXZlckFjdGl2ZSA/IEZMQVJFX1JFSU5GT1JDRU1FTlRfQ09VTlQgKyAxIDogRkxBUkVfUkVJTkZPUkNFTUVOVF9DT1VOVDtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IGNvdW50OyBpKyspIHtcbiAgICAgIGNvbnN0IHNwYXduWSA9IFBoYXNlci5NYXRoLkNsYW1wKFxuICAgICAgICB0aGlzLnBsYXllclkgKyAoaSAtIChjb3VudCAtIDEpICogMC41KSAqIDk1ICsgUGhhc2VyLk1hdGguQmV0d2VlbigtMjUsIDI1KSxcbiAgICAgICAgUExBWV9UT1AgKyAyNSxcbiAgICAgICAgUExBWV9CT1RUT00gLSAyNVxuICAgICAgKTtcbiAgICAgIHRoaXMuc3Bhd25SZWluZm9yY2VtZW50KEJMT09EU1RSRUFNX1ggKyAyOCwgc3Bhd25ZLCA5LjUpO1xuICAgIH1cblxuICAgIHRoaXMuc3Bhd25GbG9hdGluZ1RleHQodGhpcy5wbGF5ZXJYLCB0aGlzLnBsYXllclkgLSA0NiwgJ0NZVE9LSU5FIEZMQVJFIScsICcjZmZkMTY2Jyk7XG4gICAgdGhpcy5zZXJ2aWNlcy51aS5zeW5jKHRoaXMuZ2V0U25hcHNob3QoKSk7XG4gICAgcmV0dXJuIHRydWU7XG4gIH1cblxuICBwcml2YXRlIGJlZ2luV2F2ZSh3YXZlTnVtOiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLndhdmUgPSB3YXZlTnVtO1xuICAgIGNvbnN0IGNmZyA9IGdldFdhdmVDb25maWcod2F2ZU51bSk7XG4gICAgdGhpcy53YXZlU3Bhd25zUmVtYWluaW5nID0gY2ZnLnRvdGFsU3Bhd25zO1xuICAgIHRoaXMud2F2ZVNwYXduVGltZXIgPSAwLjM1O1xuICAgIHRoaXMuaGVhbGluZ0FjdGl2ZSA9IGZhbHNlO1xuICAgIHRoaXMuaGVhbGluZ1RpbWVyID0gMDtcblxuICAgIC8vIFJlZnJlc2ggbmVjcm90aWMgcG9ja2V0cyBmb3IgdGhlIG5ldyB3YXZlXG4gICAgd2hpbGUgKHRoaXMubmVjcm90aWNQb2NrZXRzLmxlbmd0aCA8IGNmZy5uZWNyb3RpY1BvY2tldHMpIHtcbiAgICAgIGNvbnN0IHB4ID0gUGhhc2VyLk1hdGguQmV0d2VlbihCUkVBQ0hfWCArIDE4MCwgQkxPT0RTVFJFQU1fWCAtIDE4MCk7XG4gICAgICBjb25zdCBweSA9IFBoYXNlci5NYXRoLkJldHdlZW4oUExBWV9UT1AgKyA2NSwgUExBWV9CT1RUT00gLSA2NSk7XG4gICAgICAvLyBLZWVwIGNsZWFyIG9mIGltbWVkaWF0ZSBwbGF5ZXIgc3RhcnQgcG9zaXRpb25cbiAgICAgIGlmIChQaGFzZXIuTWF0aC5EaXN0YW5jZS5CZXR3ZWVuKHB4LCBweSwgdGhpcy5wbGF5ZXJYLCB0aGlzLnBsYXllclkpID4gMTMwKSB7XG4gICAgICAgIHRoaXMuc3Bhd25OZWNyb3RpY1BvY2tldChweCwgcHksIDI0ICsgd2F2ZU51bSAqIDMpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy5zcGF3bk5lY3JvdGljUG9ja2V0KFBoYXNlci5NYXRoLkNsYW1wKHB4ICsgMTkwLCBCUkVBQ0hfWCArIDE4MCwgQkxPT0RTVFJFQU1fWCAtIDE3MCksIHB5LCAyNCArIHdhdmVOdW0gKiAzKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBTcGF3biAyIGltbWVkaWF0ZSBzY291dHMgYXQgdGhlIHNraW4gY3V0IGJyZWFjaCBzbyBhY3Rpb24gc3RhcnRzIHJpZ2h0IGF3YXlcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDIgJiYgdGhpcy53YXZlU3Bhd25zUmVtYWluaW5nID4gMDsgaSsrKSB7XG4gICAgICB0aGlzLnNwYXduV2F2ZUJhY3Rlcml1bShjZmcpO1xuICAgICAgdGhpcy53YXZlU3Bhd25zUmVtYWluaW5nLS07XG4gICAgfVxuXG4gICAgdGhpcy5zZXJ2aWNlcy51aS5zaG93QmFubmVyKGBXQVZFICR7d2F2ZU51bX0gXHUyMDE0IEJSRUFDSCBJTkNVUlNJT05gLCAnd2F2ZScsIDIyMDApO1xuICAgIHRoaXMudXBkYXRlQmVzdFJlY29yZHMoKTtcbiAgfVxuXG4gIHByaXZhdGUgc3Bhd25XYXZlQmFjdGVyaXVtKGNmZzogUmV0dXJuVHlwZTx0eXBlb2YgZ2V0V2F2ZUNvbmZpZz4pOiB2b2lkIHtcbiAgICBjb25zdCByb2xsID0gTWF0aC5yYW5kb20oKTtcbiAgICBsZXQga2luZDogQmFjdGVyaXVtS2luZCA9ICdjcmltc29uJztcbiAgICBpZiAocm9sbCA8IGNmZy5icnV0ZUNoYW5jZSkge1xuICAgICAga2luZCA9ICdicnV0ZSc7XG4gICAgfSBlbHNlIGlmIChyb2xsIDwgY2ZnLmJydXRlQ2hhbmNlICsgY2ZnLmZhc3RDaGFuY2UpIHtcbiAgICAgIGtpbmQgPSAnZmFzdCc7XG4gICAgfVxuICAgIGNvbnN0IHkgPSBQaGFzZXIuTWF0aC5CZXR3ZWVuKFBMQVlfVE9QICsgMzQsIFBMQVlfQk9UVE9NIC0gMzQpO1xuICAgIHRoaXMuc3Bhd25CYWN0ZXJpdW0oa2luZCwgQlJFQUNIX1ggLSA2LCB5LCBjZmcpO1xuICB9XG5cbiAgcHJpdmF0ZSBzcGF3bkJhY3Rlcml1bShcbiAgICBraW5kOiBCYWN0ZXJpdW1LaW5kLFxuICAgIHg6IG51bWJlcixcbiAgICB5OiBudW1iZXIsXG4gICAgY2ZnID0gZ2V0V2F2ZUNvbmZpZyh0aGlzLndhdmUpLFxuICAgIGdlbmVyYXRpb25zID0gMFxuICApOiB2b2lkIHtcbiAgICAvLyBDYXAgdG90YWwgYWN0aXZlIGJhY3RlcmlhIHNvIHBlcmZvcm1hbmNlICYgZmFpcm5lc3Mgc3RheSBzbW9vdGhcbiAgICBpZiAodGhpcy5iYWN0ZXJpYS5sZW5ndGggPj0gNDgpIHJldHVybjtcblxuICAgIGNvbnN0IHRleEtleSA9IGtpbmQgPT09ICdmYXN0JyA/ICdiYWN0ZXJpdW1fZmFzdCcgOiAnYmFjdGVyaXVtX2NyaW1zb24nO1xuICAgIGNvbnN0IHNwcml0ZSA9IHRoaXMuYWRkLmltYWdlKHgsIHksIHRleEtleSkuc2V0RGVwdGgoMTApO1xuXG4gICAgbGV0IHJhZGl1cyA9IDIxO1xuICAgIGxldCBkaXNwbGF5VyA9IDUyO1xuICAgIGxldCBkaXNwbGF5SCA9IDUyO1xuICAgIGxldCBzcGVlZCA9IGNmZy5iYXNlU3BlZWQgKiBQaGFzZXIuTWF0aC5GbG9hdEJldHdlZW4oMC44OCwgMS4xNCk7XG4gICAgbGV0IGhwID0gMTtcbiAgICBsZXQgZGl2aWRlRHVyYXRpb24gPSBjZmcuZGl2aWRlVGltZSAqIFBoYXNlci5NYXRoLkZsb2F0QmV0d2VlbigwLjksIDEuMTUpO1xuXG4gICAgaWYgKGtpbmQgPT09ICdmYXN0Jykge1xuICAgICAgcmFkaXVzID0gMTg7XG4gICAgICBkaXNwbGF5VyA9IDY0O1xuICAgICAgZGlzcGxheUggPSAzMjtcbiAgICAgIHNwZWVkID0gY2ZnLmJhc2VTcGVlZCAqIDEuNDg7XG4gICAgICBkaXZpZGVEdXJhdGlvbiA9IGNmZy5kaXZpZGVUaW1lICogMS4zO1xuICAgIH0gZWxzZSBpZiAoa2luZCA9PT0gJ2JydXRlJykge1xuICAgICAgcmFkaXVzID0gMjk7XG4gICAgICBkaXNwbGF5VyA9IDcyO1xuICAgICAgZGlzcGxheUggPSA3MjtcbiAgICAgIHNwZWVkID0gY2ZnLmJhc2VTcGVlZCAqIDAuNzI7XG4gICAgICBocCA9IDI7XG4gICAgICBkaXZpZGVEdXJhdGlvbiA9IGNmZy5kaXZpZGVUaW1lICogMS4yNTtcbiAgICAgIHNwcml0ZS5zZXRUaW50KDB4ZmY5OWNjKTtcbiAgICB9XG5cbiAgICBzcHJpdGUuc2V0RGlzcGxheVNpemUoZGlzcGxheVcsIGRpc3BsYXlIKTtcbiAgICBjb25zdCBiYXNlU2NhbGUgPSBzcHJpdGUuc2NhbGVYO1xuXG4gICAgdGhpcy5iYWN0ZXJpYS5wdXNoKHtcbiAgICAgIHNwcml0ZSxcbiAgICAgIGtpbmQsXG4gICAgICB4LFxuICAgICAgeSxcbiAgICAgIHZ4OiBzcGVlZCxcbiAgICAgIHZ5OiBQaGFzZXIuTWF0aC5GbG9hdEJldHdlZW4oLTI2LCAyNiksXG4gICAgICByYWRpdXMsXG4gICAgICBiYXNlU2NhbGUsXG4gICAgICBocCxcbiAgICAgIG1heEhwOiBocCxcbiAgICAgIHNwZWVkLFxuICAgICAgZGl2aWRlVGltZXI6IGRpdmlkZUR1cmF0aW9uLFxuICAgICAgZGl2aWRlRHVyYXRpb24sXG4gICAgICBzbG93VGltZXI6IDAsXG4gICAgICB3b2JibGVQaGFzZTogTWF0aC5yYW5kb20oKSAqIE1hdGguUEkgKiAyLFxuICAgICAgaGl0Rmxhc2g6IDAsXG4gICAgICBnZW5lcmF0aW9ucyxcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgc3Bhd25SZWluZm9yY2VtZW50KHg6IG51bWJlciwgeTogbnVtYmVyLCBkdXJhdGlvblNlYzogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3Qgc3ByaXRlID0gdGhpcy5hZGQuaW1hZ2UoeCwgeSwgJ3JlaW5mb3JjZW1lbnQnKS5zZXREZXB0aCgxNCk7XG4gICAgc3ByaXRlLnNldERpc3BsYXlTaXplKDU0LCA1NCk7XG4gICAgdGhpcy5yZWluZm9yY2VtZW50cy5wdXNoKHtcbiAgICAgIHNwcml0ZSxcbiAgICAgIHgsXG4gICAgICB5LFxuICAgICAgdng6IC0yNjAsXG4gICAgICB2eTogMCxcbiAgICAgIGxpZmU6IGR1cmF0aW9uU2VjLFxuICAgICAgbWF4TGlmZTogZHVyYXRpb25TZWMsXG4gICAgICBzcGVlZDogdGhpcy5mZXZlckFjdGl2ZSA/IDQxMCA6IDM1MCxcbiAgICAgIHdvYmJsZVBoYXNlOiBNYXRoLnJhbmRvbSgpICogTWF0aC5QSSAqIDIsXG4gICAgICBlbmd1bGZDb29sZG93bjogMCxcbiAgICB9KTtcbiAgICB0aGlzLnNwYXduUmluZyh4LCB5LCA0OCwgUEFMRVRURS5jeWFuQnJpZ2h0LCAzLCAwLjM1KTtcbiAgfVxuXG4gIHByaXZhdGUgc3Bhd25QbGF0ZWxldCh4OiBudW1iZXIsIHk6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IHNwcml0ZSA9IHRoaXMuYWRkLmltYWdlKHgsIHksICdwbGF0ZWxldCcpLnNldERlcHRoKDEyKTtcbiAgICBzcHJpdGUuc2V0RGlzcGxheVNpemUoNDQsIDQ0KTtcbiAgICB0aGlzLnBsYXRlbGV0cy5wdXNoKHtcbiAgICAgIHNwcml0ZSxcbiAgICAgIHgsXG4gICAgICB5LFxuICAgICAgdng6IC1QaGFzZXIuTWF0aC5GbG9hdEJldHdlZW4oODUsIDEzMCksXG4gICAgICB2eTogUGhhc2VyLk1hdGguRmxvYXRCZXR3ZWVuKC0yOCwgMjgpLFxuICAgICAgbGlmZTogOS4wLFxuICAgICAgcHVsc2VQaGFzZTogTWF0aC5yYW5kb20oKSAqIE1hdGguUEkgKiAyLFxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBzcGF3bk5lY3JvdGljUG9ja2V0KHg6IG51bWJlciwgeTogbnVtYmVyLCBkdXJhdGlvblNlYzogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKHRoaXMubmVjcm90aWNQb2NrZXRzLmxlbmd0aCA+PSA2KSByZXR1cm47XG4gICAgY29uc3Qgc3ByaXRlID0gdGhpcy5hZGQuaW1hZ2UoeCwgeSwgJ25lY3JvdGljX3BvY2tldCcpLnNldERlcHRoKDUpO1xuICAgIGNvbnN0IHNpemUgPSBQaGFzZXIuTWF0aC5CZXR3ZWVuKDEwOCwgMTM2KTtcbiAgICBzcHJpdGUuc2V0RGlzcGxheVNpemUoc2l6ZSwgc2l6ZSk7XG4gICAgc3ByaXRlLnNldEFscGhhKDAuODgpO1xuICAgIHRoaXMubmVjcm90aWNQb2NrZXRzLnB1c2goe1xuICAgICAgc3ByaXRlLFxuICAgICAgeCxcbiAgICAgIHksXG4gICAgICByYWRpdXM6IHNpemUgKiAwLjQyLFxuICAgICAgbGlmZTogZHVyYXRpb25TZWMsXG4gICAgICBtYXhMaWZlOiBkdXJhdGlvblNlYyxcbiAgICAgIHB1bHNlUGhhc2U6IE1hdGgucmFuZG9tKCkgKiBNYXRoLlBJICogMixcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgc3Bhd25SaW5nKFxuICAgIHg6IG51bWJlcixcbiAgICB5OiBudW1iZXIsXG4gICAgbWF4UmFkaXVzOiBudW1iZXIsXG4gICAgY29sb3I6IG51bWJlcixcbiAgICBsaW5lV2lkdGg6IG51bWJlcixcbiAgICBkdXJhdGlvbjogbnVtYmVyXG4gICk6IHZvaWQge1xuICAgIHRoaXMucmluZ3MucHVzaCh7XG4gICAgICB4LFxuICAgICAgeSxcbiAgICAgIHJhZGl1czogMTQsXG4gICAgICBtYXhSYWRpdXMsXG4gICAgICBjb2xvcixcbiAgICAgIGFscGhhOiAwLjk1LFxuICAgICAgbGluZVdpZHRoLFxuICAgICAgbGlmZTogZHVyYXRpb24sXG4gICAgICBtYXhMaWZlOiBkdXJhdGlvbixcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgc3Bhd25CdXJzdCh4OiBudW1iZXIsIHk6IG51bWJlciwgY29sb3I6IG51bWJlciwgY291bnQ6IG51bWJlciwgbWF4U3BlZWQ6IG51bWJlcik6IHZvaWQge1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgY291bnQ7IGkrKykge1xuICAgICAgY29uc3QgYW5nID0gKE1hdGguUEkgKiAyICogaSkgLyBjb3VudCArIFBoYXNlci5NYXRoLkZsb2F0QmV0d2VlbigtMC4yNSwgMC4yNSk7XG4gICAgICBjb25zdCBzcGQgPSBQaGFzZXIuTWF0aC5GbG9hdEJldHdlZW4obWF4U3BlZWQgKiAwLjM1LCBtYXhTcGVlZCk7XG4gICAgICB0aGlzLnBhcnRpY2xlcy5wdXNoKHtcbiAgICAgICAgeCxcbiAgICAgICAgeSxcbiAgICAgICAgdng6IE1hdGguY29zKGFuZykgKiBzcGQsXG4gICAgICAgIHZ5OiBNYXRoLnNpbihhbmcpICogc3BkLFxuICAgICAgICByYWRpdXM6IFBoYXNlci5NYXRoLkZsb2F0QmV0d2VlbigzLCA2LjUpLFxuICAgICAgICBjb2xvcixcbiAgICAgICAgbGlmZTogUGhhc2VyLk1hdGguRmxvYXRCZXR3ZWVuKDAuMjgsIDAuNTgpLFxuICAgICAgICBtYXhMaWZlOiAwLjU4LFxuICAgICAgfSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBzcGF3bkZsb2F0aW5nVGV4dCh4OiBudW1iZXIsIHk6IG51bWJlciwgdGV4dDogc3RyaW5nLCBjb2xvcjogc3RyaW5nKTogdm9pZCB7XG4gICAgY29uc3QgbGFiZWwgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoeCwgeSwgdGV4dCwge1xuICAgICAgICBmb250RmFtaWx5OiAnTGlsaXRhT25lLCBzYW5zLXNlcmlmJyxcbiAgICAgICAgZm9udFNpemU6ICcyMHB4JyxcbiAgICAgICAgY29sb3IsXG4gICAgICAgIHN0cm9rZTogJyMwNzBjMWEnLFxuICAgICAgICBzdHJva2VUaGlja25lc3M6IDQsXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUpXG4gICAgICAuc2V0RGVwdGgoMjgpO1xuICAgIHRoaXMuZmxvYXRpbmdUZXh0cy5wdXNoKGxhYmVsKTtcbiAgICB0aGlzLnR3ZWVucy5hZGQoe1xuICAgICAgdGFyZ2V0czogbGFiZWwsXG4gICAgICB5OiB5IC0gMzQsXG4gICAgICBhbHBoYTogMCxcbiAgICAgIGR1cmF0aW9uOiA2ODAsXG4gICAgICBlYXNlOiAnQ3ViaWMuZWFzZU91dCcsXG4gICAgICBvbkNvbXBsZXRlOiAoKSA9PiB7XG4gICAgICAgIGNvbnN0IGlkeCA9IHRoaXMuZmxvYXRpbmdUZXh0cy5pbmRleE9mKGxhYmVsKTtcbiAgICAgICAgaWYgKGlkeCA+PSAwKSB0aGlzLmZsb2F0aW5nVGV4dHMuc3BsaWNlKGlkeCwgMSk7XG4gICAgICAgIGxhYmVsLmRlc3Ryb3koKTtcbiAgICAgIH0sXG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgdXBkYXRlKF90aW1lOiBudW1iZXIsIGRlbHRhOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBkdCA9IE1hdGgubWluKDAuMDUsIGRlbHRhIC8gMTAwMCk7XG4gICAgdGhpcy5zdGVwU2ltdWxhdGlvbihkdCk7XG4gIH1cblxuICBwdWJsaWMgc2ltKHNlY29uZHM6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IHN0ZXAgPSAxIC8gNjA7XG4gICAgbGV0IHJlbWFpbmluZyA9IE1hdGgubWF4KDAsIHNlY29uZHMpO1xuICAgIHdoaWxlIChyZW1haW5pbmcgPiAwLjAwMDEpIHtcbiAgICAgIGNvbnN0IGR0ID0gTWF0aC5taW4oc3RlcCwgcmVtYWluaW5nKTtcbiAgICAgIHRoaXMuc3RlcFNpbXVsYXRpb24oZHQpO1xuICAgICAgcmVtYWluaW5nIC09IGR0O1xuICAgIH1cbiAgICB0aGlzLnNlcnZpY2VzLnVpLnN5bmModGhpcy5nZXRTbmFwc2hvdCgpKTtcbiAgfVxuXG4gIHByaXZhdGUgc3RlcFNpbXVsYXRpb24oZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMuZWxhcHNlZCArPSBkdDtcblxuICAgIC8vIEFsd2F5cyBhbmltYXRlIGJsb29kc3RyZWFtIGNvcnB1c2NsZXMgJiBlbnZpcm9ubWVudCBicmVhdGhpbmdcbiAgICB0aGlzLnVwZGF0ZUFtYmllbnRDb3JwdXNjbGVzKGR0KTtcblxuICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3RpdGxlJykge1xuICAgICAgdGhpcy51cGRhdGVUaXRsZVNob3djYXNlKGR0KTtcbiAgICAgIHRoaXMucmVuZGVyV29ybGRHcmFwaGljcygpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSB7XG4gICAgICB0aGlzLnJlbmRlcldvcmxkR3JhcGhpY3MoKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICAvLyBBY3RpdmUgZ2FtZXBsYXkgdGltZXJzXG4gICAgaWYgKHRoaXMuZmxhcmVDb29sZG93biA+IDApIHtcbiAgICAgIHRoaXMuZmxhcmVDb29sZG93biA9IE1hdGgubWF4KDAsIHRoaXMuZmxhcmVDb29sZG93biAtIGR0KTtcbiAgICB9XG4gICAgaWYgKHRoaXMuY29tYm9UaW1lciA+IDApIHtcbiAgICAgIHRoaXMuY29tYm9UaW1lciAtPSBkdDtcbiAgICAgIGlmICh0aGlzLmNvbWJvVGltZXIgPD0gMCkgdGhpcy5jb21ib0NvdW50ID0gMDtcbiAgICB9XG4gICAgaWYgKHRoaXMuc2NyZWVuU2hha2UgPiAwKSB7XG4gICAgICB0aGlzLnNjcmVlblNoYWtlID0gTWF0aC5tYXgoMCwgdGhpcy5zY3JlZW5TaGFrZSAtIGR0ICogMTgpO1xuICAgIH1cblxuICAgIC8vIEZldmVyIFN1cmdlIHRpbWVyICYgdGVtcGVyYXR1cmVcbiAgICBpZiAodGhpcy5mZXZlckFjdGl2ZSkge1xuICAgICAgdGhpcy5mZXZlclRpbWVyIC09IGR0O1xuICAgICAgdGhpcy50ZW1wZXJhdHVyZSA9IFBoYXNlci5NYXRoLkxpbmVhcih0aGlzLnRlbXBlcmF0dXJlLCAzOS41LCBkdCAqIDMuNSk7XG4gICAgICBpZiAodGhpcy5mZXZlclRpbWVyIDw9IDApIHtcbiAgICAgICAgdGhpcy5mZXZlckFjdGl2ZSA9IGZhbHNlO1xuICAgICAgICB0aGlzLmZldmVyVGltZXIgPSAwO1xuICAgICAgfVxuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnRlbXBlcmF0dXJlID0gUGhhc2VyLk1hdGguTGluZWFyKHRoaXMudGVtcGVyYXR1cmUsIDM3LjAsIGR0ICogMS44KTtcbiAgICB9XG5cbiAgICAvLyBXYXZlIHNwYXduaW5nIG9yIFRpc3N1ZSBIZWFsaW5nIHBoYXNlXG4gICAgaWYgKHRoaXMuaGVhbGluZ0FjdGl2ZSkge1xuICAgICAgdGhpcy5oZWFsaW5nVGltZXIgLT0gZHQ7XG4gICAgICBpZiAodGhpcy5oZWFsaW5nVGltZXIgPD0gMCkge1xuICAgICAgICB0aGlzLmJlZ2luV2F2ZSh0aGlzLndhdmUgKyAxKTtcbiAgICAgIH1cbiAgICB9IGVsc2Uge1xuICAgICAgaWYgKHRoaXMud2F2ZVNwYXduc1JlbWFpbmluZyA+IDApIHtcbiAgICAgICAgdGhpcy53YXZlU3Bhd25UaW1lciAtPSBkdDtcbiAgICAgICAgaWYgKHRoaXMud2F2ZVNwYXduVGltZXIgPD0gMCkge1xuICAgICAgICAgIGNvbnN0IGNmZyA9IGdldFdhdmVDb25maWcodGhpcy53YXZlKTtcbiAgICAgICAgICB0aGlzLnNwYXduV2F2ZUJhY3Rlcml1bShjZmcpO1xuICAgICAgICAgIHRoaXMud2F2ZVNwYXduc1JlbWFpbmluZy0tO1xuICAgICAgICAgIHRoaXMud2F2ZVNwYXduVGltZXIgPSBjZmcuc3Bhd25JbnRlcnZhbCAqIFBoYXNlci5NYXRoLkZsb2F0QmV0d2VlbigwLjgsIDEuMik7XG4gICAgICAgIH1cbiAgICAgIH0gZWxzZSBpZiAodGhpcy5iYWN0ZXJpYS5sZW5ndGggPT09IDApIHtcbiAgICAgICAgdGhpcy50cmlnZ2VyVGlzc3VlSGVhbGluZygpO1xuICAgICAgfVxuICAgIH1cblxuICAgIHRoaXMudXBkYXRlUGxheWVyKGR0KTtcbiAgICB0aGlzLnVwZGF0ZU5lY3JvdGljUG9ja2V0cyhkdCk7XG4gICAgdGhpcy51cGRhdGVCYWN0ZXJpYShkdCk7XG4gICAgdGhpcy51cGRhdGVSZWluZm9yY2VtZW50cyhkdCk7XG4gICAgdGhpcy51cGRhdGVQbGF0ZWxldHMoZHQpO1xuICAgIHRoaXMudXBkYXRlRWZmZWN0cyhkdCk7XG4gICAgdGhpcy5yZW5kZXJXb3JsZEdyYXBoaWNzKCk7XG5cbiAgICAvLyBTeW5jIEhVRCBhdCB+MjAgSHogZm9yIGNyaXNwIHJlc3BvbnNpdmVuZXNzIHdpdGhvdXQgRE9NIGNodXJuXG4gICAgdGhpcy5odWRTeW5jQWNjdW0gKz0gZHQ7XG4gICAgaWYgKHRoaXMuaHVkU3luY0FjY3VtID49IDAuMDUpIHtcbiAgICAgIHRoaXMuaHVkU3luY0FjY3VtID0gMDtcbiAgICAgIHRoaXMuc2VydmljZXMudWkuc3luYyh0aGlzLmdldFNuYXBzaG90KCkpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlQW1iaWVudENvcnB1c2NsZXMoZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IHNwZWVkTXVsdCA9IHRoaXMuZmV2ZXJBY3RpdmUgPyAyLjEgOiAxLjA7XG4gICAgZm9yIChjb25zdCBjIG9mIHRoaXMuY29ycHVzY2xlcykge1xuICAgICAgYy55ICs9IGMudnkgKiBzcGVlZE11bHQgKiBkdDtcbiAgICAgIGlmIChjLnkgPiBXT1JMRF9IICsgMjQpIHtcbiAgICAgICAgYy55ID0gLTI0O1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlVGl0bGVTaG93Y2FzZShkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgLy8gR2VudGxlIHBhdHJvbCBvcmJpdCBmb3IgdGhlIE1hY3JvcGhhZ2UgYmVoaW5kIHRoZSBUaXRsZSBvdmVybGF5XG4gICAgdGhpcy5wbGF5ZXJYID0gNDgwICsgTWF0aC5jb3ModGhpcy5lbGFwc2VkICogMC43KSAqIDkwO1xuICAgIHRoaXMucGxheWVyWSA9IFdPUkxEX0ggKiAwLjUgKyBNYXRoLnNpbih0aGlzLmVsYXBzZWQgKiAxLjEpICogNzU7XG4gICAgY29uc3QgcHVsc2UgPSAxICsgTWF0aC5zaW4odGhpcy5lbGFwc2VkICogMy41KSAqIDAuMDQ7XG4gICAgdGhpcy5wbGF5ZXJTcHJpdGUuc2V0UG9zaXRpb24odGhpcy5wbGF5ZXJYLCB0aGlzLnBsYXllclkpO1xuICAgIHRoaXMucGxheWVyU3ByaXRlLnNldERpc3BsYXlTaXplKFBMQVlFUl9ESVNQTEFZX1NJWkUgKiBwdWxzZSwgUExBWUVSX0RJU1BMQVlfU0laRSAvIHB1bHNlKTtcblxuICAgIGZvciAoY29uc3QgYiBvZiB0aGlzLmJhY3RlcmlhKSB7XG4gICAgICBiLndvYmJsZVBoYXNlICs9IGR0ICogNDtcbiAgICAgIGIuc3ByaXRlLnNldFBvc2l0aW9uKGIueCArIE1hdGguc2luKGIud29iYmxlUGhhc2UpICogNiwgYi55ICsgTWF0aC5jb3MoYi53b2JibGVQaGFzZSAqIDAuOCkgKiA2KTtcbiAgICAgIGlmIChiLmtpbmQgIT09ICdmYXN0JykgYi5zcHJpdGUucm90YXRpb24gKz0gZHQgKiAwLjU7XG4gICAgfVxuICAgIGZvciAoY29uc3QgbiBvZiB0aGlzLm5lY3JvdGljUG9ja2V0cykge1xuICAgICAgbi5wdWxzZVBoYXNlICs9IGR0ICogMi4yO1xuICAgICAgbi5zcHJpdGUucm90YXRpb24gKz0gZHQgKiAwLjE1O1xuICAgIH1cbiAgICBmb3IgKGNvbnN0IHAgb2YgdGhpcy5wbGF0ZWxldHMpIHtcbiAgICAgIHAucHVsc2VQaGFzZSArPSBkdCAqIDM7XG4gICAgICBwLnNwcml0ZS5yb3RhdGlvbiArPSBkdCAqIDAuNjtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZVBsYXllcihkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgbGV0IG1vdmVYID0gMDtcbiAgICBsZXQgbW92ZVkgPSAwO1xuXG4gICAgLy8gS2V5Ym9hcmQgZGlyZWN0aW9uYWwgaW5wdXRcbiAgICBpZiAodGhpcy5jdXJzb3JzPy5sZWZ0LmlzRG93biB8fCB0aGlzLmtleXM/LkEuaXNEb3duKSBtb3ZlWCAtPSAxO1xuICAgIGlmICh0aGlzLmN1cnNvcnM/LnJpZ2h0LmlzRG93biB8fCB0aGlzLmtleXM/LkQuaXNEb3duKSBtb3ZlWCArPSAxO1xuICAgIGlmICh0aGlzLmN1cnNvcnM/LnVwLmlzRG93biB8fCB0aGlzLmtleXM/LlcuaXNEb3duKSBtb3ZlWSAtPSAxO1xuICAgIGlmICh0aGlzLmN1cnNvcnM/LmRvd24uaXNEb3duIHx8IHRoaXMua2V5cz8uUy5pc0Rvd24pIG1vdmVZICs9IDE7XG5cbiAgICAvLyBIYXJkd2FyZSBnYW1lcGFkIHN1cHBvcnRcbiAgICBjb25zdCBwYWRzID0gbmF2aWdhdG9yLmdldEdhbWVwYWRzPy4oKTtcbiAgICBjb25zdCBwYWQgPSBwYWRzPy5bMF07XG4gICAgaWYgKHBhZCkge1xuICAgICAgY29uc3QgYXgwID0gTWF0aC5hYnMocGFkLmF4ZXNbMF0gPz8gMCkgPiAwLjE4ID8gcGFkLmF4ZXNbMF0gOiAwO1xuICAgICAgY29uc3QgYXgxID0gTWF0aC5hYnMocGFkLmF4ZXNbMV0gPz8gMCkgPiAwLjE4ID8gcGFkLmF4ZXNbMV0gOiAwO1xuICAgICAgaWYgKGF4MCAhPT0gMCB8fCBheDEgIT09IDApIHtcbiAgICAgICAgbW92ZVggKz0gYXgwO1xuICAgICAgICBtb3ZlWSArPSBheDE7XG4gICAgICB9XG4gICAgICBjb25zdCBmbGFyZVByZXNzZWQgPSBCb29sZWFuKHBhZC5idXR0b25zWzBdPy5wcmVzc2VkIHx8IHBhZC5idXR0b25zWzJdPy5wcmVzc2VkKTtcbiAgICAgIGlmIChmbGFyZVByZXNzZWQgJiYgIXRoaXMuZ2FtZXBhZEZsYXJlUHJldikge1xuICAgICAgICB0aGlzLnRyaWdnZXJGbGFyZSgpO1xuICAgICAgfVxuICAgICAgdGhpcy5nYW1lcGFkRmxhcmVQcmV2ID0gZmxhcmVQcmVzc2VkO1xuICAgIH1cblxuICAgIGlmIChtb3ZlWCAhPT0gMCB8fCBtb3ZlWSAhPT0gMCkge1xuICAgICAgLy8gS2V5Ym9hcmQvZ2FtZXBhZCBvdmVycmlkZXMgdGFwIHdheXBvaW50XG4gICAgICB0aGlzLnBvaW50ZXJUYXJnZXQgPSBudWxsO1xuICAgICAgY29uc3QgbWFnID0gTWF0aC5oeXBvdChtb3ZlWCwgbW92ZVkpO1xuICAgICAgaWYgKG1hZyA+IDEpIHtcbiAgICAgICAgbW92ZVggLz0gbWFnO1xuICAgICAgICBtb3ZlWSAvPSBtYWc7XG4gICAgICB9XG4gICAgfSBlbHNlIGlmICh0aGlzLnBvaW50ZXJUYXJnZXQpIHtcbiAgICAgIGNvbnN0IGR4ID0gdGhpcy5wb2ludGVyVGFyZ2V0LnggLSB0aGlzLnBsYXllclg7XG4gICAgICBjb25zdCBkeSA9IHRoaXMucG9pbnRlclRhcmdldC55IC0gdGhpcy5wbGF5ZXJZO1xuICAgICAgY29uc3QgZGlzdCA9IE1hdGguaHlwb3QoZHgsIGR5KTtcbiAgICAgIGlmIChkaXN0ID4gMTApIHtcbiAgICAgICAgY29uc3QgZmFjdG9yID0gTWF0aC5taW4oMSwgZGlzdCAvIDQyKTtcbiAgICAgICAgbW92ZVggPSAoZHggLyBkaXN0KSAqIGZhY3RvcjtcbiAgICAgICAgbW92ZVkgPSAoZHkgLyBkaXN0KSAqIGZhY3RvcjtcbiAgICAgIH0gZWxzZSBpZiAoIXRoaXMucG9pbnRlckRvd24pIHtcbiAgICAgICAgdGhpcy5wb2ludGVyVGFyZ2V0ID0gbnVsbDtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBDaGVjayBuZWNyb3RpYyB0b3hpYyBwb2NrZXRzXG4gICAgdGhpcy5pblRveGljID0gZmFsc2U7XG4gICAgZm9yIChjb25zdCBwb2NrZXQgb2YgdGhpcy5uZWNyb3RpY1BvY2tldHMpIHtcbiAgICAgIGNvbnN0IGQgPSBQaGFzZXIuTWF0aC5EaXN0YW5jZS5CZXR3ZWVuKHRoaXMucGxheWVyWCwgdGhpcy5wbGF5ZXJZLCBwb2NrZXQueCwgcG9ja2V0LnkpO1xuICAgICAgaWYgKGQgPD0gcG9ja2V0LnJhZGl1cyArIFBMQVlFUl9SQURJVVMgKiAwLjUpIHtcbiAgICAgICAgdGhpcy5pblRveGljID0gdHJ1ZTtcbiAgICAgICAgYnJlYWs7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gU3RhbWluYSBkcmFpbiB2cyByZWdlblxuICAgIGlmICh0aGlzLmluVG94aWMpIHtcbiAgICAgIHRoaXMuc3RhbWluYSA9IE1hdGgubWF4KDAsIHRoaXMuc3RhbWluYSAtIFNUQU1JTkFfUkVHRU5fVE9YSUNfRFJBSU4gKiBkdCk7XG4gICAgICB0aGlzLnNlcnZpY2VzLnNvdW5kLnBsYXlEcmFpbigpO1xuICAgICAgaWYgKHRoaXMuc3RhbWluYSA8PSBFWEhBVVNUX1RIUkVTSE9MRCkge1xuICAgICAgICB0aGlzLmV4aGF1c3RlZCA9IHRydWU7XG4gICAgICB9XG4gICAgICBpZiAoTWF0aC5yYW5kb20oKSA8IGR0ICogMTApIHtcbiAgICAgICAgdGhpcy5wYXJ0aWNsZXMucHVzaCh7XG4gICAgICAgICAgeDogdGhpcy5wbGF5ZXJYICsgUGhhc2VyLk1hdGguRmxvYXRCZXR3ZWVuKC0yMiwgMjIpLFxuICAgICAgICAgIHk6IHRoaXMucGxheWVyWSArIFBoYXNlci5NYXRoLkZsb2F0QmV0d2VlbigtMjIsIDIyKSxcbiAgICAgICAgICB2eDogUGhhc2VyLk1hdGguRmxvYXRCZXR3ZWVuKC0yMCwgMjApLFxuICAgICAgICAgIHZ5OiAtUGhhc2VyLk1hdGguRmxvYXRCZXR3ZWVuKDMwLCA2NSksXG4gICAgICAgICAgcmFkaXVzOiBQaGFzZXIuTWF0aC5GbG9hdEJldHdlZW4oMywgNS41KSxcbiAgICAgICAgICBjb2xvcjogUEFMRVRURS50b3hpY0xpbWUsXG4gICAgICAgICAgbGlmZTogMC40NSxcbiAgICAgICAgICBtYXhMaWZlOiAwLjQ1LFxuICAgICAgICB9KTtcbiAgICAgIH1cbiAgICB9IGVsc2Uge1xuICAgICAgY29uc3QgcmVnZW5NdWx0ID0gdGhpcy5mZXZlckFjdGl2ZSA/IDEuMjUgOiAxLjA7XG4gICAgICB0aGlzLnN0YW1pbmEgPSBNYXRoLm1pbihNQVhfU1RBTUlOQSwgdGhpcy5zdGFtaW5hICsgU1RBTUlOQV9SRUdFTl9QRVJfU0VDICogcmVnZW5NdWx0ICogZHQpO1xuICAgICAgaWYgKHRoaXMuZXhoYXVzdGVkICYmIHRoaXMuc3RhbWluYSA+PSBFWEhBVVNUX1JFQ09WRVIpIHtcbiAgICAgICAgdGhpcy5leGhhdXN0ZWQgPSBmYWxzZTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICBjb25zdCBiYXNlU3BkID0gdGhpcy5leGhhdXN0ZWQgPyBQTEFZRVJfRVhIQVVTVEVEX1NQRUVEIDogUExBWUVSX1NQRUVEO1xuICAgIGNvbnN0IHNwZWVkID0gdGhpcy5pblRveGljID8gYmFzZVNwZCAqIDAuNzggOiBiYXNlU3BkO1xuXG4gICAgY29uc3QgdGFyZ2V0VnggPSBtb3ZlWCAqIHNwZWVkO1xuICAgIGNvbnN0IHRhcmdldFZ5ID0gbW92ZVkgKiBzcGVlZDtcbiAgICBjb25zdCBhY2NlbCA9IDExLjU7XG4gICAgdGhpcy5wbGF5ZXJWeCA9IFBoYXNlci5NYXRoLkxpbmVhcih0aGlzLnBsYXllclZ4LCB0YXJnZXRWeCwgTWF0aC5taW4oMSwgYWNjZWwgKiBkdCkpO1xuICAgIHRoaXMucGxheWVyVnkgPSBQaGFzZXIuTWF0aC5MaW5lYXIodGhpcy5wbGF5ZXJWeSwgdGFyZ2V0VnksIE1hdGgubWluKDEsIGFjY2VsICogZHQpKTtcblxuICAgIHRoaXMucGxheWVyWCA9IFBoYXNlci5NYXRoLkNsYW1wKHRoaXMucGxheWVyWCArIHRoaXMucGxheWVyVnggKiBkdCwgQlJFQUNIX1ggKyAyNCwgQkxPT0RTVFJFQU1fWCAtIDI0KTtcbiAgICB0aGlzLnBsYXllclkgPSBQaGFzZXIuTWF0aC5DbGFtcCh0aGlzLnBsYXllclkgKyB0aGlzLnBsYXllclZ5ICogZHQsIFBMQVlfVE9QLCBQTEFZX0JPVFRPTSk7XG5cbiAgICAvLyBPcmdhbmljIG1hY3JvcGhhZ2Ugc3F1YXNoLWFuZC1zdHJldGNoICsgZ2VudGxlIHBzZXVkb3BvZCB0cmFpbFxuICAgIHRoaXMucGxheWVyU3F1aXNoID0gTWF0aC5tYXgoMCwgdGhpcy5wbGF5ZXJTcXVpc2ggLSBkdCAqIDIuNCk7XG4gICAgY29uc3Qgc3BkTWFnID0gTWF0aC5oeXBvdCh0aGlzLnBsYXllclZ4LCB0aGlzLnBsYXllclZ5KTtcbiAgICBjb25zdCBicmVhdGhlID0gTWF0aC5zaW4odGhpcy5lbGFwc2VkICogNC41KSAqIDAuMDQ7XG4gICAgY29uc3Qgc3RyZXRjaCA9IE1hdGgubWluKDAuMTQsIChzcGRNYWcgLyBQTEFZRVJfU1BFRUQpICogMC4xKSArIHRoaXMucGxheWVyU3F1aXNoICogMC4zNTtcblxuICAgIHRoaXMucGxheWVyU3ByaXRlLnNldFBvc2l0aW9uKHRoaXMucGxheWVyWCwgdGhpcy5wbGF5ZXJZKTtcbiAgICB0aGlzLnBsYXllclNwcml0ZS5zZXREaXNwbGF5U2l6ZShcbiAgICAgIFBMQVlFUl9ESVNQTEFZX1NJWkUgKiAoMSArIHN0cmV0Y2ggKyBicmVhdGhlKSxcbiAgICAgIFBMQVlFUl9ESVNQTEFZX1NJWkUgKiAoMSAtIHN0cmV0Y2ggKiAwLjU1IC0gYnJlYXRoZSlcbiAgICApO1xuXG4gICAgaWYgKHNwZE1hZyA+IDM1KSB7XG4gICAgICBjb25zdCB0YXJnZXRBbmdsZSA9IE1hdGguYXRhbjIodGhpcy5wbGF5ZXJWeSwgdGhpcy5wbGF5ZXJWeCk7XG4gICAgICB0aGlzLnBsYXllclNwcml0ZS5yb3RhdGlvbiA9IFBoYXNlci5NYXRoLkFuZ2xlLlJvdGF0ZVRvKHRoaXMucGxheWVyU3ByaXRlLnJvdGF0aW9uLCB0YXJnZXRBbmdsZSwgZHQgKiA2KTtcbiAgICAgIGlmIChNYXRoLnJhbmRvbSgpIDwgZHQgKiAxNCkge1xuICAgICAgICB0aGlzLnBhcnRpY2xlcy5wdXNoKHtcbiAgICAgICAgICB4OiB0aGlzLnBsYXllclggLSBNYXRoLmNvcyh0YXJnZXRBbmdsZSkgKiAyMCArIFBoYXNlci5NYXRoLkZsb2F0QmV0d2VlbigtOCwgOCksXG4gICAgICAgICAgeTogdGhpcy5wbGF5ZXJZIC0gTWF0aC5zaW4odGFyZ2V0QW5nbGUpICogMjAgKyBQaGFzZXIuTWF0aC5GbG9hdEJldHdlZW4oLTgsIDgpLFxuICAgICAgICAgIHZ4OiAtdGhpcy5wbGF5ZXJWeCAqIDAuMTUsXG4gICAgICAgICAgdnk6IC10aGlzLnBsYXllclZ5ICogMC4xNSxcbiAgICAgICAgICByYWRpdXM6IFBoYXNlci5NYXRoLkZsb2F0QmV0d2VlbigyLjUsIDQuNSksXG4gICAgICAgICAgY29sb3I6IFBBTEVUVEUuY3lhbkJyaWdodCxcbiAgICAgICAgICBsaWZlOiAwLjMyLFxuICAgICAgICAgIG1heExpZmU6IDAuMzIsXG4gICAgICAgIH0pO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIFZpc3VhbCB0aW50IGZlZWRiYWNrIGZvciB0b3hpYyBkcmFpbiAvIGV4aGF1c3Rpb24gLyBoaXRcbiAgICBpZiAodGhpcy5wbGF5ZXJIaXRGbGFzaCA+IDApIHtcbiAgICAgIHRoaXMucGxheWVySGl0Rmxhc2ggLT0gZHQ7XG4gICAgICB0aGlzLnBsYXllclNwcml0ZS5zZXRUaW50KDB4ZmZmZmZmKS5zZXRUaW50TW9kZShQaGFzZXIuVGludE1vZGVzLkZJTEwpO1xuICAgIH0gZWxzZSBpZiAodGhpcy5pblRveGljKSB7XG4gICAgICB0aGlzLnBsYXllclNwcml0ZS5zZXRUaW50KDB4YzA4NGZjKS5zZXRUaW50TW9kZShQaGFzZXIuVGludE1vZGVzLk1VTFRJUExZKTtcbiAgICB9IGVsc2UgaWYgKHRoaXMuZXhoYXVzdGVkKSB7XG4gICAgICB0aGlzLnBsYXllclNwcml0ZS5zZXRUaW50KDB4OTRhM2I4KS5zZXRUaW50TW9kZShQaGFzZXIuVGludE1vZGVzLk1VTFRJUExZKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5wbGF5ZXJTcHJpdGUuY2xlYXJUaW50KCkuc2V0VGludE1vZGUoUGhhc2VyLlRpbnRNb2Rlcy5NVUxUSVBMWSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVOZWNyb3RpY1BvY2tldHMoZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGZvciAobGV0IGkgPSB0aGlzLm5lY3JvdGljUG9ja2V0cy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3QgbiA9IHRoaXMubmVjcm90aWNQb2NrZXRzW2ldO1xuICAgICAgbi5saWZlIC09IGR0O1xuICAgICAgbi5wdWxzZVBoYXNlICs9IGR0ICogMi41O1xuICAgICAgbi5zcHJpdGUucm90YXRpb24gKz0gZHQgKiAwLjE0O1xuICAgICAgY29uc3Qgc2NhbGVQdWxzZSA9IDEgKyBNYXRoLnNpbihuLnB1bHNlUGhhc2UpICogMC4wNDtcbiAgICAgIGNvbnN0IGJhc2VEID0gbi5yYWRpdXMgLyAwLjQyO1xuICAgICAgbi5zcHJpdGUuc2V0RGlzcGxheVNpemUoYmFzZUQgKiBzY2FsZVB1bHNlLCBiYXNlRCAqICgyIC0gc2NhbGVQdWxzZSkpO1xuXG4gICAgICBpZiAobi5saWZlIDwgMi4wKSB7XG4gICAgICAgIG4uc3ByaXRlLnNldEFscGhhKE1hdGgubWF4KDAsIChuLmxpZmUgLyAyLjApICogMC44OCkpO1xuICAgICAgfVxuICAgICAgaWYgKG4ubGlmZSA8PSAwKSB7XG4gICAgICAgIG4uc3ByaXRlLmRlc3Ryb3koKTtcbiAgICAgICAgdGhpcy5uZWNyb3RpY1BvY2tldHMuc3BsaWNlKGksIDEpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlQmFjdGVyaWEoZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGZldmVyU3BlZWRNdWx0ID0gdGhpcy5mZXZlckFjdGl2ZSA/IDEuMjQgOiAxLjA7XG5cbiAgICBmb3IgKGxldCBpID0gdGhpcy5iYWN0ZXJpYS5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3QgYiA9IHRoaXMuYmFjdGVyaWFbaV07XG4gICAgICBiLndvYmJsZVBoYXNlICs9IGR0ICogKGIua2luZCA9PT0gJ2Zhc3QnID8gOC41IDogNC42KTtcblxuICAgICAgaWYgKGIuc2xvd1RpbWVyID4gMCkgYi5zbG93VGltZXIgPSBNYXRoLm1heCgwLCBiLnNsb3dUaW1lciAtIGR0KTtcbiAgICAgIGlmIChiLmhpdEZsYXNoID4gMCkgYi5oaXRGbGFzaCA9IE1hdGgubWF4KDAsIGIuaGl0Rmxhc2ggLSBkdCk7XG5cbiAgICAgIGNvbnN0IHNsb3dNdWx0ID0gYi5zbG93VGltZXIgPiAwID8gMC40NSA6IDEuMDtcbiAgICAgIGNvbnN0IGN1clNwZCA9IGIuc3BlZWQgKiBmZXZlclNwZWVkTXVsdCAqIHNsb3dNdWx0O1xuXG4gICAgICAvLyBNaWdyYXRlIHJpZ2h0IHRvd2FyZCB0aGUgYmxvb2RzdHJlYW0gd2l0aCBvcmdhbmljIHZlcnRpY2FsIHdlYXZpbmdcbiAgICAgIGNvbnN0IHdlYXZlWSA9IE1hdGguc2luKGIud29iYmxlUGhhc2UpICogKGIua2luZCA9PT0gJ2Zhc3QnID8gNjggOiA0Mik7XG4gICAgICBiLnZ4ID0gUGhhc2VyLk1hdGguTGluZWFyKGIudngsIGN1clNwZCwgZHQgKiAzLjIpO1xuICAgICAgYi52eSA9IFBoYXNlci5NYXRoLkxpbmVhcihiLnZ5LCB3ZWF2ZVksIGR0ICogMi44KTtcblxuICAgICAgYi54ICs9IGIudnggKiBkdDtcbiAgICAgIGIueSA9IFBoYXNlci5NYXRoLkNsYW1wKGIueSArIGIudnkgKiBkdCwgUExBWV9UT1AgKyAxNiwgUExBWV9CT1RUT00gLSAxNik7XG5cbiAgICAgIGIuc3ByaXRlLnNldFBvc2l0aW9uKGIueCwgYi55KTtcbiAgICAgIGlmIChiLmtpbmQgPT09ICdmYXN0Jykge1xuICAgICAgICBiLnNwcml0ZS5yb3RhdGlvbiA9IE1hdGguYXRhbjIoYi52eSwgYi52eCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBiLnNwcml0ZS5yb3RhdGlvbiArPSBkdCAqIChiLmtpbmQgPT09ICdicnV0ZScgPyAwLjU1IDogMS4yNSk7XG4gICAgICB9XG5cbiAgICAgIGlmIChiLmhpdEZsYXNoID4gMCkge1xuICAgICAgICBiLnNwcml0ZS5zZXRUaW50KDB4ZmZmZmZmKS5zZXRUaW50TW9kZShQaGFzZXIuVGludE1vZGVzLkZJTEwpO1xuICAgICAgfSBlbHNlIGlmIChiLnNsb3dUaW1lciA+IDApIHtcbiAgICAgICAgYi5zcHJpdGUuc2V0VGludChQQUxFVFRFLmZsYXJlR29sZCkuc2V0VGludE1vZGUoUGhhc2VyLlRpbnRNb2Rlcy5NVUxUSVBMWSk7XG4gICAgICB9IGVsc2UgaWYgKGIua2luZCA9PT0gJ2JydXRlJykge1xuICAgICAgICBiLnNwcml0ZS5zZXRUaW50KDB4ZmY5OWNjKS5zZXRUaW50TW9kZShQaGFzZXIuVGludE1vZGVzLk1VTFRJUExZKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGIuc3ByaXRlLmNsZWFyVGludCgpLnNldFRpbnRNb2RlKFBoYXNlci5UaW50TW9kZXMuTVVMVElQTFkpO1xuICAgICAgfVxuXG4gICAgICAvLyBCYWN0ZXJpYWwgZGl2aXNpb24gKG1pdG9zaXMhKVxuICAgICAgYi5kaXZpZGVUaW1lciAtPSBkdCAqIChiLnNsb3dUaW1lciA+IDAgPyAwLjM1IDogMS4wKTtcbiAgICAgIGlmIChiLmRpdmlkZVRpbWVyIDw9IDApIHtcbiAgICAgICAgYi5kaXZpZGVUaW1lciA9IGIuZGl2aWRlRHVyYXRpb247XG4gICAgICAgIGlmIChiLmdlbmVyYXRpb25zIDwgMyAmJiB0aGlzLmJhY3RlcmlhLmxlbmd0aCA8IDQ0KSB7XG4gICAgICAgICAgYi5nZW5lcmF0aW9ucysrO1xuICAgICAgICAgIGNvbnN0IG9mZnNldFkgPSBQaGFzZXIuTWF0aC5GbG9hdEJldHdlZW4oLTI2LCAyNik7XG4gICAgICAgICAgY29uc3QgY2hpbGRZID0gUGhhc2VyLk1hdGguQ2xhbXAoYi55ICsgb2Zmc2V0WSwgUExBWV9UT1AgKyAyMiwgUExBWV9CT1RUT00gLSAyMik7XG4gICAgICAgICAgY29uc3QgY2hpbGRLaW5kOiBCYWN0ZXJpdW1LaW5kID0gYi5raW5kID09PSAnYnJ1dGUnID8gJ2NyaW1zb24nIDogYi5raW5kO1xuICAgICAgICAgIHRoaXMuc3Bhd25CYWN0ZXJpdW0oY2hpbGRLaW5kLCBNYXRoLm1heChCUkVBQ0hfWCArIDEwLCBiLnggLSAxMCksIGNoaWxkWSwgZ2V0V2F2ZUNvbmZpZyh0aGlzLndhdmUpLCBiLmdlbmVyYXRpb25zKTtcbiAgICAgICAgICB0aGlzLnNwYXduUmluZyhiLngsIGIueSwgMzgsIFBBTEVUVEUuY3JpbXNvbiwgMi41LCAwLjMyKTtcbiAgICAgICAgICB0aGlzLnNlcnZpY2VzLnNvdW5kLnBsYXlEaXZpZGUoKTtcblxuICAgICAgICAgIC8vIE9jY2FzaW9uYWxseSBsZWF2ZSBiZWhpbmQgYSBuZWNyb3RpYyBkZWJyaXMgcG9ja2V0IGlmIGJhY3RlcmlhIG11bHRpcGx5IGRlZXBseVxuICAgICAgICAgIGlmIChiLmdlbmVyYXRpb25zID49IDIgJiYgTWF0aC5yYW5kb20oKSA8IDAuMjUgJiYgdGhpcy5uZWNyb3RpY1BvY2tldHMubGVuZ3RoIDwgNSkge1xuICAgICAgICAgICAgdGhpcy5zcGF3bk5lY3JvdGljUG9ja2V0KGIueCwgYi55LCAxOCk7XG4gICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIC8vIENoZWNrIHBsYXllciBwaGFnb2N5dG9zaXMgZW5ndWxmaW5nIVxuICAgICAgY29uc3QgZGlzdFRvUGxheWVyID0gUGhhc2VyLk1hdGguRGlzdGFuY2UuQmV0d2Vlbih0aGlzLnBsYXllclgsIHRoaXMucGxheWVyWSwgYi54LCBiLnkpO1xuICAgICAgY29uc3QgZW5ndWxmUmFuZ2UgPSBQTEFZRVJfUkFESVVTICsgYi5yYWRpdXMgKyA0O1xuICAgICAgaWYgKGRpc3RUb1BsYXllciA8PSBlbmd1bGZSYW5nZSkge1xuICAgICAgICB0aGlzLmVuZ3VsZkJhY3Rlcml1bShpLCB0cnVlKTtcbiAgICAgICAgY29udGludWU7XG4gICAgICB9XG5cbiAgICAgIC8vIENoZWNrIGJsb29kc3RyZWFtIGJyZWFjaCFcbiAgICAgIGlmIChiLnggPj0gQkxPT0RTVFJFQU1fWCkge1xuICAgICAgICB0aGlzLm9uQmxvb2RzdHJlYW1CcmVhY2goaSk7XG4gICAgICAgIGNvbnRpbnVlO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZW5ndWxmQmFjdGVyaXVtKGluZGV4OiBudW1iZXIsIGJ5UGxheWVyOiBib29sZWFuKTogdm9pZCB7XG4gICAgY29uc3QgYiA9IHRoaXMuYmFjdGVyaWFbaW5kZXhdO1xuICAgIGlmICghYikgcmV0dXJuO1xuXG4gICAgYi5ocCAtPSAxO1xuICAgIGlmIChieVBsYXllcikge1xuICAgICAgY29uc3QgY29zdCA9IHRoaXMuZXhoYXVzdGVkID8gRU5HVUxGX1NUQU1JTkFfQ09TVCAqIDAuNSA6IEVOR1VMRl9TVEFNSU5BX0NPU1Q7XG4gICAgICB0aGlzLnN0YW1pbmEgPSBNYXRoLm1heCgwLCB0aGlzLnN0YW1pbmEgLSBjb3N0KTtcbiAgICAgIGlmICh0aGlzLnN0YW1pbmEgPD0gRVhIQVVTVF9USFJFU0hPTEQpIHtcbiAgICAgICAgdGhpcy5leGhhdXN0ZWQgPSB0cnVlO1xuICAgICAgfVxuICAgICAgdGhpcy5wbGF5ZXJTcXVpc2ggPSAwLjI4O1xuICAgIH1cblxuICAgIGlmIChiLmhwID4gMCkge1xuICAgICAgLy8gQnJ1dGUgdG9vayBhIGhpdCBcdTIwMTQga25vY2sgYmFjayBhbmQgZmxhc2hcbiAgICAgIGIueCA9IE1hdGgubWF4KEJSRUFDSF9YICsgMjAsIGIueCAtIDQyKTtcbiAgICAgIGIuaGl0Rmxhc2ggPSAwLjIyO1xuICAgICAgdGhpcy5zcGF3bkJ1cnN0KGIueCwgYi55LCBQQUxFVFRFLm1hZ2VudGEsIDgsIDEzMCk7XG4gICAgICB0aGlzLnNlcnZpY2VzLnNvdW5kLnBsYXlFbmd1bGYoMSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgLy8gQmFjdGVyaXVtIGZ1bGx5IGVuZ3VsZmVkIVxuICAgIHRoaXMuZW5ndWxmZWRUb3RhbCsrO1xuICAgIHRoaXMuY29tYm9Db3VudCsrO1xuICAgIHRoaXMuY29tYm9UaW1lciA9IDIuMDtcblxuICAgIGNvbnN0IGJhc2VQdHMgPSBiLmtpbmQgPT09ICdicnV0ZScgPyAzNSA6IGIua2luZCA9PT0gJ2Zhc3QnID8gMjAgOiAxMDtcbiAgICBjb25zdCBwdHMgPSBiYXNlUHRzICsgTWF0aC5taW4oMjUsICh0aGlzLmNvbWJvQ291bnQgLSAxKSAqIDUpO1xuICAgIHRoaXMuc2NvcmUgKz0gcHRzO1xuXG4gICAgdGhpcy5zcGF3bkJ1cnN0KGIueCwgYi55LCBiLmtpbmQgPT09ICdmYXN0JyA/IFBBTEVUVEUubWFnZW50YSA6IFBBTEVUVEUuY3JpbXNvbiwgMTEsIDE1NSk7XG4gICAgdGhpcy5zcGF3blJpbmcoYi54LCBiLnksIDQ0LCBieVBsYXllciA/IFBBTEVUVEUuY3lhbkJyaWdodCA6IFBBTEVUVEUuZmxhcmVHb2xkLCAzLCAwLjI4KTtcbiAgICB0aGlzLnNwYXduRmxvYXRpbmdUZXh0KGIueCwgYi55IC0gMTgsIGArJHtwdHN9YCwgYnlQbGF5ZXIgPyAnIzM4ZjJlNicgOiAnI2ZmZDE2NicpO1xuICAgIHRoaXMuc2VydmljZXMuc291bmQucGxheUVuZ3VsZih0aGlzLmNvbWJvQ291bnQpO1xuICAgIGlmIChieVBsYXllcikgbmF2aWdhdG9yLnZpYnJhdGU/LigxMCk7XG5cbiAgICBiLnNwcml0ZS5kZXN0cm95KCk7XG4gICAgdGhpcy5iYWN0ZXJpYS5zcGxpY2UoaW5kZXgsIDEpO1xuICAgIHRoaXMudXBkYXRlQmVzdFJlY29yZHMoKTtcbiAgfVxuXG4gIHByaXZhdGUgb25CbG9vZHN0cmVhbUJyZWFjaChpbmRleDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgYiA9IHRoaXMuYmFjdGVyaWFbaW5kZXhdO1xuICAgIGlmICghYikgcmV0dXJuO1xuXG4gICAgY29uc3QgZG1nID0gYi5raW5kID09PSAnYnJ1dGUnID8gQlJFQUNIX0RBTUFHRSArIDUgOiBCUkVBQ0hfREFNQUdFO1xuICAgIHRoaXMuaGVhbHRoID0gTWF0aC5tYXgoMCwgdGhpcy5oZWFsdGggLSBkbWcpO1xuICAgIHRoaXMuc2NyZWVuU2hha2UgPSBNYXRoLm1heCh0aGlzLnNjcmVlblNoYWtlLCAxMSk7XG5cbiAgICB0aGlzLnNwYXduQnVyc3QoQkxPT0RTVFJFQU1fWCwgYi55LCBQQUxFVFRFLmJsb29kQnJpZ2h0LCAxNiwgMjAwKTtcbiAgICB0aGlzLnNwYXduUmluZyhCTE9PRFNUUkVBTV9YLCBiLnksIDkyLCBQQUxFVFRFLmJsb29kQnJpZ2h0LCA0LCAwLjQ4KTtcbiAgICB0aGlzLnNwYXduRmxvYXRpbmdUZXh0KEJMT09EU1RSRUFNX1ggLSA0MiwgYi55LCBgLSR7ZG1nfSBIUCFgLCAnI2ZmNGQ2ZCcpO1xuXG4gICAgYi5zcHJpdGUuZGVzdHJveSgpO1xuICAgIHRoaXMuYmFjdGVyaWEuc3BsaWNlKGluZGV4LCAxKTtcblxuICAgIGlmICh0aGlzLmhlYWx0aCA8PSAwKSB7XG4gICAgICB0aGlzLnRyaWdnZXJHYW1lT3ZlcigpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIC8vIFRyaWdnZXIgRmV2ZXIgU3VyZ2UhXG4gICAgY29uc3Qgd2FzRmV2ZXIgPSB0aGlzLmZldmVyQWN0aXZlO1xuICAgIHRoaXMuZmV2ZXJBY3RpdmUgPSB0cnVlO1xuICAgIHRoaXMuZmV2ZXJUaW1lciA9IEZFVkVSX0RVUkFUSU9OX1NFQztcbiAgICB0aGlzLnNlcnZpY2VzLnNvdW5kLnBsYXlGZXZlcigpO1xuICAgIG5hdmlnYXRvci52aWJyYXRlPy4oWzI1LCA0MCwgMjVdKTtcblxuICAgIGlmICghd2FzRmV2ZXIpIHtcbiAgICAgIHRoaXMuc2VydmljZXMudWkuc2hvd0Jhbm5lcignXHVEODNEXHVERDI1IEZFVkVSIFNVUkdFISBSRUlORk9SQ0VNRU5UUyBJTkJPVU5EJywgJ2ZldmVyJywgMjgwMCk7XG4gICAgICBmb3IgKGxldCBpID0gMDsgaSA8IEZFVkVSX1JFSU5GT1JDRU1FTlRfQ09VTlQ7IGkrKykge1xuICAgICAgICBjb25zdCBzeSA9IFBMQVlfVE9QICsgNjAgKyAoaSAvIChGRVZFUl9SRUlORk9SQ0VNRU5UX0NPVU5UIC0gMSkpICogKFBMQVlfQk9UVE9NIC0gUExBWV9UT1AgLSAxMjApO1xuICAgICAgICB0aGlzLnNwYXduUmVpbmZvcmNlbWVudChCTE9PRFNUUkVBTV9YICsgMzAsIHN5LCA4LjUpO1xuICAgICAgfVxuICAgIH1cbiAgICB0aGlzLnNlcnZpY2VzLnVpLnN5bmModGhpcy5nZXRTbmFwc2hvdCgpKTtcbiAgfVxuXG4gIHByaXZhdGUgdHJpZ2dlclRpc3N1ZUhlYWxpbmcoKTogdm9pZCB7XG4gICAgdGhpcy5oZWFsaW5nQWN0aXZlID0gdHJ1ZTtcbiAgICB0aGlzLmhlYWxpbmdUaW1lciA9IEhFQUxfUEhBU0VfRFVSQVRJT047XG4gICAgdGhpcy5zZXJ2aWNlcy5zb3VuZC5wbGF5V2F2ZUNsZWFyKCk7XG4gICAgdGhpcy5zZXJ2aWNlcy51aS5zaG93QmFubmVyKGBXQVZFICR7dGhpcy53YXZlfSBDTEVBUkVEIFx1MjAxNCBUSVNTVUUgSEVBTElORyFgLCAnaGVhbCcsIDI4MDApO1xuXG4gICAgLy8gU3Bhd24gcmVnZW5lcmF0aXZlIHBsYXRlbGV0cyBmcm9tIHRoZSBibG9vZHN0cmVhbVxuICAgIGNvbnN0IGNvdW50ID0gNDtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IGNvdW50OyBpKyspIHtcbiAgICAgIGNvbnN0IHB5ID0gUExBWV9UT1AgKyA3MCArIChpIC8gKGNvdW50IC0gMSkpICogKFBMQVlfQk9UVE9NIC0gUExBWV9UT1AgLSAxNDApO1xuICAgICAgdGhpcy5zcGF3blBsYXRlbGV0KEJMT09EU1RSRUFNX1ggLSAxOCAtIGkgKiAyNCwgcHkpO1xuICAgIH1cbiAgICB0aGlzLnNlcnZpY2VzLnVpLnN5bmModGhpcy5nZXRTbmFwc2hvdCgpKTtcbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlUmVpbmZvcmNlbWVudHMoZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGZvciAobGV0IGkgPSB0aGlzLnJlaW5mb3JjZW1lbnRzLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCByID0gdGhpcy5yZWluZm9yY2VtZW50c1tpXTtcbiAgICAgIHIubGlmZSAtPSBkdDtcbiAgICAgIHIud29iYmxlUGhhc2UgKz0gZHQgKiA5O1xuICAgICAgaWYgKHIuZW5ndWxmQ29vbGRvd24gPiAwKSByLmVuZ3VsZkNvb2xkb3duIC09IGR0O1xuXG4gICAgICAvLyBIb21lIGluIG9uIHRoZSBuZWFyZXN0IGJhY3Rlcml1bSAocHJpb3JpdGl6aW5nIG9uZXMgY2xvc2VzdCB0byBibG9vZHN0cmVhbSEpXG4gICAgICBsZXQgdGFyZ2V0SWR4ID0gLTE7XG4gICAgICBsZXQgYmVzdFNjb3JlID0gLUluZmluaXR5O1xuICAgICAgZm9yIChsZXQgaiA9IDA7IGogPCB0aGlzLmJhY3RlcmlhLmxlbmd0aDsgaisrKSB7XG4gICAgICAgIGNvbnN0IGIgPSB0aGlzLmJhY3RlcmlhW2pdO1xuICAgICAgICBjb25zdCBkID0gUGhhc2VyLk1hdGguRGlzdGFuY2UuQmV0d2VlbihyLngsIHIueSwgYi54LCBiLnkpO1xuICAgICAgICBjb25zdCB1cmdlbmN5ID0gYi54ICogMC43IC0gZDtcbiAgICAgICAgaWYgKHVyZ2VuY3kgPiBiZXN0U2NvcmUpIHtcbiAgICAgICAgICBiZXN0U2NvcmUgPSB1cmdlbmN5O1xuICAgICAgICAgIHRhcmdldElkeCA9IGo7XG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgaWYgKHRhcmdldElkeCA+PSAwKSB7XG4gICAgICAgIGNvbnN0IGIgPSB0aGlzLmJhY3RlcmlhW3RhcmdldElkeF07XG4gICAgICAgIGNvbnN0IGR4ID0gYi54IC0gci54O1xuICAgICAgICBjb25zdCBkeSA9IGIueSAtIHIueTtcbiAgICAgICAgY29uc3QgZGlzdCA9IE1hdGguaHlwb3QoZHgsIGR5KSB8fCAxO1xuICAgICAgICBjb25zdCBkZXNpcmVkVnggPSAoZHggLyBkaXN0KSAqIHIuc3BlZWQ7XG4gICAgICAgIGNvbnN0IGRlc2lyZWRWeSA9IChkeSAvIGRpc3QpICogci5zcGVlZDtcbiAgICAgICAgci52eCA9IFBoYXNlci5NYXRoLkxpbmVhcihyLnZ4LCBkZXNpcmVkVngsIGR0ICogNyk7XG4gICAgICAgIHIudnkgPSBQaGFzZXIuTWF0aC5MaW5lYXIoci52eSwgZGVzaXJlZFZ5LCBkdCAqIDcpO1xuXG4gICAgICAgIGlmIChkaXN0IDw9IGIucmFkaXVzICsgMjYgJiYgci5lbmd1bGZDb29sZG93biA8PSAwKSB7XG4gICAgICAgICAgdGhpcy5lbmd1bGZCYWN0ZXJpdW0odGFyZ2V0SWR4LCBmYWxzZSk7XG4gICAgICAgICAgci5lbmd1bGZDb29sZG93biA9IDAuMTg7XG4gICAgICAgIH1cbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIC8vIFBhdHJvbCBuZWFyIHRoZSBwbGF5ZXIgd2hlbiBubyBiYWN0ZXJpYSByZW1haW5cbiAgICAgICAgY29uc3QgZHggPSB0aGlzLnBsYXllclggLSByLng7XG4gICAgICAgIGNvbnN0IGR5ID0gdGhpcy5wbGF5ZXJZIC0gci55O1xuICAgICAgICBjb25zdCBkaXN0ID0gTWF0aC5oeXBvdChkeCwgZHkpIHx8IDE7XG4gICAgICAgIGNvbnN0IG9yYml0QW5nbGUgPSBNYXRoLmF0YW4yKGR5LCBkeCkgKyBNYXRoLlBJICogMC40NTtcbiAgICAgICAgci52eCA9IFBoYXNlci5NYXRoLkxpbmVhcihyLnZ4LCBNYXRoLmNvcyhvcmJpdEFuZ2xlKSAqIDE5MCArIChkeCAvIGRpc3QpICogNjAsIGR0ICogNCk7XG4gICAgICAgIHIudnkgPSBQaGFzZXIuTWF0aC5MaW5lYXIoci52eSwgTWF0aC5zaW4ob3JiaXRBbmdsZSkgKiAxOTAgKyAoZHkgLyBkaXN0KSAqIDYwLCBkdCAqIDQpO1xuICAgICAgfVxuXG4gICAgICByLnggPSBQaGFzZXIuTWF0aC5DbGFtcChyLnggKyByLnZ4ICogZHQsIEJSRUFDSF9YICsgMTgsIEJMT09EU1RSRUFNX1ggKyA0MCk7XG4gICAgICByLnkgPSBQaGFzZXIuTWF0aC5DbGFtcChyLnkgKyByLnZ5ICogZHQsIFBMQVlfVE9QLCBQTEFZX0JPVFRPTSk7XG4gICAgICByLnNwcml0ZS5zZXRQb3NpdGlvbihyLngsIHIueSk7XG4gICAgICAvLyBTcHJpdGUgZmFjZXMgbGVmdCBuYXRpdmVseSwgc28gYWRkIFBJIHRvIGFsaWduIG5vc2Ugd2l0aCB2ZWxvY2l0eVxuICAgICAgci5zcHJpdGUucm90YXRpb24gPSBNYXRoLmF0YW4yKHIudnksIHIudngpICsgTWF0aC5QSTtcblxuICAgICAgaWYgKHIubGlmZSA8IDEuMikge1xuICAgICAgICByLnNwcml0ZS5zZXRBbHBoYShNYXRoLm1heCgwLCByLmxpZmUgLyAxLjIpKTtcbiAgICAgIH1cbiAgICAgIGlmIChyLmxpZmUgPD0gMCkge1xuICAgICAgICByLnNwcml0ZS5kZXN0cm95KCk7XG4gICAgICAgIHRoaXMucmVpbmZvcmNlbWVudHMuc3BsaWNlKGksIDEpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlUGxhdGVsZXRzKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBmb3IgKGxldCBpID0gdGhpcy5wbGF0ZWxldHMubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IHAgPSB0aGlzLnBsYXRlbGV0c1tpXTtcbiAgICAgIHAubGlmZSAtPSBkdDtcbiAgICAgIHAucHVsc2VQaGFzZSArPSBkdCAqIDQuNTtcblxuICAgICAgLy8gR2VudGxlIG1hZ25ldCBwdWxsIHRvd2FyZCBwbGF5ZXIgd2hlbiBjbG9zZVxuICAgICAgY29uc3QgZHggPSB0aGlzLnBsYXllclggLSBwLng7XG4gICAgICBjb25zdCBkeSA9IHRoaXMucGxheWVyWSAtIHAueTtcbiAgICAgIGNvbnN0IGRpc3QgPSBNYXRoLmh5cG90KGR4LCBkeSk7XG4gICAgICBpZiAoZGlzdCA8IDE5MCAmJiBkaXN0ID4gMSkge1xuICAgICAgICBwLnZ4ID0gUGhhc2VyLk1hdGguTGluZWFyKHAudngsIChkeCAvIGRpc3QpICogMjgwLCBkdCAqIDYpO1xuICAgICAgICBwLnZ5ID0gUGhhc2VyLk1hdGguTGluZWFyKHAudnksIChkeSAvIGRpc3QpICogMjgwLCBkdCAqIDYpO1xuICAgICAgfVxuXG4gICAgICBwLnggKz0gcC52eCAqIGR0O1xuICAgICAgcC55ID0gUGhhc2VyLk1hdGguQ2xhbXAocC55ICsgcC52eSAqIGR0LCBQTEFZX1RPUCArIDE2LCBQTEFZX0JPVFRPTSAtIDE2KTtcbiAgICAgIHAuc3ByaXRlLnNldFBvc2l0aW9uKHAueCwgcC55KTtcbiAgICAgIHAuc3ByaXRlLnJvdGF0aW9uICs9IGR0ICogMS4xO1xuICAgICAgY29uc3QgcyA9IDQ0ICogKDEgKyBNYXRoLnNpbihwLnB1bHNlUGhhc2UpICogMC4wOCk7XG4gICAgICBwLnNwcml0ZS5zZXREaXNwbGF5U2l6ZShzLCBzKTtcblxuICAgICAgLy8gQ29sbGVjdCBwbGF0ZWxldCAoZWl0aGVyIHRvdWNoZWQgYnkgTWFjcm9waGFnZSBvciByZWFjaGVkIHNraW4gY3V0IHRvIHNlYWwgdGlzc3VlKVxuICAgICAgY29uc3QgY29sbGVjdGVkQnlQbGF5ZXIgPSBkaXN0IDw9IFBMQVlFUl9SQURJVVMgKyAyMjtcbiAgICAgIGNvbnN0IHNlYWxlZEF0QnJlYWNoID0gcC54IDw9IEJSRUFDSF9YICsgMTI7XG4gICAgICBpZiAoY29sbGVjdGVkQnlQbGF5ZXIgfHwgc2VhbGVkQXRCcmVhY2gpIHtcbiAgICAgICAgdGhpcy5oZWFsdGggPSBNYXRoLm1pbihNQVhfSEVBTFRILCB0aGlzLmhlYWx0aCArIFBMQVRFTEVUX0hFQUxfSFApO1xuICAgICAgICB0aGlzLnN0YW1pbmEgPSBNYXRoLm1pbihNQVhfU1RBTUlOQSwgdGhpcy5zdGFtaW5hICsgUExBVEVMRVRfU1RBTUlOQV9SRVNUT1JFKTtcbiAgICAgICAgdGhpcy5leGhhdXN0ZWQgPSBmYWxzZTtcbiAgICAgICAgdGhpcy5zY29yZSArPSAxNTtcbiAgICAgICAgdGhpcy5zcGF3bkJ1cnN0KHAueCwgcC55LCBQQUxFVFRFLmhlYWxNaW50LCAxMCwgMTIwKTtcbiAgICAgICAgdGhpcy5zcGF3blJpbmcocC54LCBwLnksIDQ4LCBQQUxFVFRFLmhlYWxNaW50LCAzLCAwLjM1KTtcbiAgICAgICAgdGhpcy5zcGF3bkZsb2F0aW5nVGV4dChwLngsIHAueSAtIDE2LCBgKyR7UExBVEVMRVRfSEVBTF9IUH0gSFBgLCAnIzZlZTdiNycpO1xuICAgICAgICB0aGlzLnNlcnZpY2VzLnNvdW5kLnBsYXlIZWFsKCk7XG5cbiAgICAgICAgcC5zcHJpdGUuZGVzdHJveSgpO1xuICAgICAgICB0aGlzLnBsYXRlbGV0cy5zcGxpY2UoaSwgMSk7XG4gICAgICAgIGNvbnRpbnVlO1xuICAgICAgfVxuXG4gICAgICBpZiAocC5saWZlIDw9IDApIHtcbiAgICAgICAgcC5zcHJpdGUuZGVzdHJveSgpO1xuICAgICAgICB0aGlzLnBsYXRlbGV0cy5zcGxpY2UoaSwgMSk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVFZmZlY3RzKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBmb3IgKGxldCBpID0gdGhpcy5yaW5ncy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3QgcmluZyA9IHRoaXMucmluZ3NbaV07XG4gICAgICByaW5nLmxpZmUgLT0gZHQ7XG4gICAgICBjb25zdCB0ID0gMSAtIE1hdGgubWF4KDAsIHJpbmcubGlmZSAvIHJpbmcubWF4TGlmZSk7XG4gICAgICByaW5nLnJhZGl1cyA9IFBoYXNlci5NYXRoLkxpbmVhcigxNiwgcmluZy5tYXhSYWRpdXMsIDEgLSBNYXRoLnBvdygxIC0gdCwgMi4yKSk7XG4gICAgICByaW5nLmFscGhhID0gTWF0aC5tYXgoMCwgMSAtIHQpO1xuICAgICAgaWYgKHJpbmcubGlmZSA8PSAwKSB7XG4gICAgICAgIHRoaXMucmluZ3Muc3BsaWNlKGksIDEpO1xuICAgICAgfVxuICAgIH1cblxuICAgIGZvciAobGV0IGkgPSB0aGlzLnBhcnRpY2xlcy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3QgcHQgPSB0aGlzLnBhcnRpY2xlc1tpXTtcbiAgICAgIHB0LmxpZmUgLT0gZHQ7XG4gICAgICBwdC54ICs9IHB0LnZ4ICogZHQ7XG4gICAgICBwdC55ICs9IHB0LnZ5ICogZHQ7XG4gICAgICBwdC52eCAqPSAwLjk0O1xuICAgICAgcHQudnkgKj0gMC45NDtcbiAgICAgIGlmIChwdC5saWZlIDw9IDApIHtcbiAgICAgICAgdGhpcy5wYXJ0aWNsZXMuc3BsaWNlKGksIDEpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyV29ybGRHcmFwaGljcygpOiB2b2lkIHtcbiAgICAvLyBTdWJ0bGUgY2FtZXJhIHNoYWtlIG9mZnNldFxuICAgIGNvbnN0IHNoYWtlWCA9IHRoaXMuc2NyZWVuU2hha2UgPiAwLjIgPyBQaGFzZXIuTWF0aC5GbG9hdEJldHdlZW4oLXRoaXMuc2NyZWVuU2hha2UsIHRoaXMuc2NyZWVuU2hha2UpIDogMDtcbiAgICBjb25zdCBzaGFrZVkgPSB0aGlzLnNjcmVlblNoYWtlID4gMC4yID8gUGhhc2VyLk1hdGguRmxvYXRCZXR3ZWVuKC10aGlzLnNjcmVlblNoYWtlLCB0aGlzLnNjcmVlblNoYWtlKSA6IDA7XG4gICAgdGhpcy5jYW1lcmFzLm1haW4uY2VudGVyT24oV09STERfVyAqIDAuNSArIHNoYWtlWCwgV09STERfSCAqIDAuNSArIHNoYWtlWSk7XG5cbiAgICAvLyAxLiBMaXZpbmcgVGlzc3VlIFB1bHNlcyArIFNraW4gQ3V0IEJyZWFjaCAoTGVmdCkgKyBCbG9vZHN0cmVhbSBDaGFubmVsIChSaWdodClcbiAgICB0aGlzLmVudkdmeC5jbGVhcigpO1xuXG4gICAgLy8gUHVsc2luZyBsaXZpbmcgdGlzc3VlIGNlbGxzXG4gICAgZm9yIChjb25zdCBub2RlIG9mIHRoaXMudGlzc3VlTm9kZXMpIHtcbiAgICAgIGNvbnN0IHdhdmUgPSAwLjUgKyAwLjUgKiBNYXRoLnNpbih0aGlzLmVsYXBzZWQgKiAyLjEgKyBub2RlLnBoYXNlKTtcbiAgICAgIGNvbnN0IHIgPSBub2RlLmJhc2VSICogKDAuOSArIHdhdmUgKiAwLjIpO1xuICAgICAgdGhpcy5lbnZHZnguZmlsbFN0eWxlKFBBTEVUVEUudGVhbEdsb3csIDAuMDUgKyB3YXZlICogMC4wNSk7XG4gICAgICB0aGlzLmVudkdmeC5maWxsQ2lyY2xlKG5vZGUueCwgbm9kZS55LCByKTtcbiAgICAgIHRoaXMuZW52R2Z4LmxpbmVTdHlsZSgxLjUsIFBBTEVUVEUuY3lhbkJyaWdodCwgMC4wOSArIHdhdmUgKiAwLjA5KTtcbiAgICAgIHRoaXMuZW52R2Z4LnN0cm9rZUNpcmNsZShub2RlLngsIG5vZGUueSwgcik7XG4gICAgfVxuXG4gICAgLy8gTGVmdCBFZGdlOiBTa2luIEN1dCBCcmVhY2ggKGdsb3dpbmcgamFnZ2VkIGNvcmFsLWFtYmVyIHdvdW5kIGZpc3N1cmUpXG4gICAgY29uc3QgYnJlYWNoUHVsc2UgPSAwLjUgKyAwLjUgKiBNYXRoLnNpbih0aGlzLmVsYXBzZWQgKiAzLjgpO1xuICAgIHRoaXMuZW52R2Z4LmZpbGxTdHlsZSgweDNiMGYxZSwgMC44OCk7XG4gICAgdGhpcy5lbnZHZnguZmlsbFJlY3QoLTE2MCwgLTgwLCBCUkVBQ0hfWCArIDE2MCwgV09STERfSCArIDE2MCk7XG5cbiAgICAvLyBKYWdnZWQgZmlzc3VyZSBnbG93IGVkZ2VcbiAgICB0aGlzLmVudkdmeC5maWxsU3R5bGUoUEFMRVRURS5icmVhY2hDb3JhbCwgMC4yMiArIGJyZWFjaFB1bHNlICogMC4xNCk7XG4gICAgdGhpcy5lbnZHZnguZmlsbFJlY3QoQlJFQUNIX1ggLSAyNCwgMCwgMzQsIFdPUkxEX0gpO1xuXG4gICAgdGhpcy5lbnZHZngubGluZVN0eWxlKDUsIFBBTEVUVEUuYnJlYWNoQW1iZXIsIDAuODUpO1xuICAgIHRoaXMuZW52R2Z4LmJlZ2luUGF0aCgpO1xuICAgIHRoaXMuZW52R2Z4Lm1vdmVUbyhCUkVBQ0hfWCwgMCk7XG4gICAgZm9yIChsZXQgeSA9IDA7IHkgPD0gV09STERfSDsgeSArPSAzNikge1xuICAgICAgY29uc3QgamFnID0gTWF0aC5zaW4oeSAqIDAuMDkgKyB0aGlzLmVsYXBzZWQgKiAyLjIpICogOCArICgoeSAvIDM2KSAlIDIgPT09IDAgPyA3IDogLTcpO1xuICAgICAgdGhpcy5lbnZHZngubGluZVRvKEJSRUFDSF9YICsgamFnLCB5KTtcbiAgICB9XG4gICAgdGhpcy5lbnZHZnguc3Ryb2tlUGF0aCgpO1xuXG4gICAgLy8gUmlnaHQgRWRnZTogR2xvd2luZyBCbG9vZHN0cmVhbSBDaGFubmVsXG4gICAgY29uc3QgYmxvb2RQdWxzZSA9IDAuNSArIDAuNSAqIE1hdGguc2luKHRoaXMuZWxhcHNlZCAqICh0aGlzLmZldmVyQWN0aXZlID8gOC4wIDogMy4yKSk7XG4gICAgdGhpcy5lbnZHZnguZmlsbFN0eWxlKFBBTEVUVEUuYmxvb2REYXJrLCAwLjkyKTtcbiAgICB0aGlzLmVudkdmeC5maWxsUmVjdChCTE9PRFNUUkVBTV9YLCAtODAsIFdPUkxEX1cgLSBCTE9PRFNUUkVBTV9YICsgMjIwLCBXT1JMRF9IICsgMTYwKTtcblxuICAgIC8vIEdsb3dpbmcgYXJ0ZXJpYWwgd2FsbFxuICAgIHRoaXMuZW52R2Z4LmZpbGxTdHlsZShQQUxFVFRFLmJsb29kQnJpZ2h0LCAwLjI0ICsgYmxvb2RQdWxzZSAqIDAuMTYpO1xuICAgIHRoaXMuZW52R2Z4LmZpbGxSZWN0KEJMT09EU1RSRUFNX1ggLSAxMCwgMCwgMjYsIFdPUkxEX0gpO1xuICAgIHRoaXMuZW52R2Z4LmxpbmVTdHlsZSg0LCBQQUxFVFRFLmJsb29kTGlnaHQsIDAuODgpO1xuICAgIHRoaXMuZW52R2Z4LmJlZ2luUGF0aCgpO1xuICAgIHRoaXMuZW52R2Z4Lm1vdmVUbyhCTE9PRFNUUkVBTV9YLCAwKTtcbiAgICB0aGlzLmVudkdmeC5saW5lVG8oQkxPT0RTVFJFQU1fWCwgV09STERfSCk7XG4gICAgdGhpcy5lbnZHZnguc3Ryb2tlUGF0aCgpO1xuXG4gICAgLy8gRmxvd2luZyByZWQgYmxvb2QgY29ycHVzY2xlcyBpbnNpZGUgdGhlIGJsb29kc3RyZWFtIGNoYW5uZWxcbiAgICBmb3IgKGNvbnN0IGMgb2YgdGhpcy5jb3JwdXNjbGVzKSB7XG4gICAgICB0aGlzLmVudkdmeC5maWxsU3R5bGUoUEFMRVRURS5ibG9vZEJyaWdodCwgYy5hbHBoYSk7XG4gICAgICB0aGlzLmVudkdmeC5maWxsRWxsaXBzZShjLngsIGMueSwgYy5yeCAqIDIsIGMucnkgKiAyKTtcbiAgICAgIHRoaXMuZW52R2Z4LmZpbGxTdHlsZShQQUxFVFRFLmJsb29kTGlnaHQsIGMuYWxwaGEgKiAwLjY1KTtcbiAgICAgIHRoaXMuZW52R2Z4LmZpbGxFbGxpcHNlKGMueCAtIDIsIGMueSAtIDIsIGMucngsIGMucnkpO1xuICAgIH1cblxuICAgIC8vIDIuIEJhY2sgRlggKG5lY3JvdGljIHdhcm5pbmcgcmluZ3MsIGJhY3RlcmlhIGRpdmlzaW9uIHJpbmdzLCB0YXAgd2F5cG9pbnQpXG4gICAgdGhpcy5meEJhY2tHZnguY2xlYXIoKTtcblxuICAgIGZvciAoY29uc3QgbiBvZiB0aGlzLm5lY3JvdGljUG9ja2V0cykge1xuICAgICAgY29uc3QgcHVsc2UgPSAwLjUgKyAwLjUgKiBNYXRoLnNpbihuLnB1bHNlUGhhc2UgKiAxLjQpO1xuICAgICAgdGhpcy5meEJhY2tHZngubGluZVN0eWxlKDIuNSwgUEFMRVRURS50b3hpY0xpbWUsIDAuMjUgKyBwdWxzZSAqIDAuMzUpO1xuICAgICAgdGhpcy5meEJhY2tHZnguc3Ryb2tlQ2lyY2xlKG4ueCwgbi55LCBuLnJhZGl1cyAqICgwLjk2ICsgcHVsc2UgKiAwLjA2KSk7XG4gICAgfVxuXG4gICAgLy8gQmFjdGVyaWEgZGl2aXNpb24gY2hhcmdlIHJpbmdzXG4gICAgZm9yIChjb25zdCBiIG9mIHRoaXMuYmFjdGVyaWEpIHtcbiAgICAgIGNvbnN0IHByb2dyZXNzID0gMSAtIFBoYXNlci5NYXRoLkNsYW1wKGIuZGl2aWRlVGltZXIgLyBiLmRpdmlkZUR1cmF0aW9uLCAwLCAxKTtcbiAgICAgIGlmIChwcm9ncmVzcyA+IDAuMzUpIHtcbiAgICAgICAgY29uc3QgcmluZ0NvbG9yID0gcHJvZ3Jlc3MgPiAwLjgyID8gUEFMRVRURS5mbGFyZUdvbGQgOiBQQUxFVFRFLmNyaW1zb247XG4gICAgICAgIHRoaXMuZnhCYWNrR2Z4LmxpbmVTdHlsZSgyLjUsIHJpbmdDb2xvciwgMC4zNSArIHByb2dyZXNzICogMC41KTtcbiAgICAgICAgdGhpcy5meEJhY2tHZnguYmVnaW5QYXRoKCk7XG4gICAgICAgIHRoaXMuZnhCYWNrR2Z4LmFyYyhcbiAgICAgICAgICBiLngsXG4gICAgICAgICAgYi55LFxuICAgICAgICAgIGIucmFkaXVzICsgNyxcbiAgICAgICAgICAtTWF0aC5QSSAqIDAuNSxcbiAgICAgICAgICAtTWF0aC5QSSAqIDAuNSArIE1hdGguUEkgKiAyICogcHJvZ3Jlc3NcbiAgICAgICAgKTtcbiAgICAgICAgdGhpcy5meEJhY2tHZnguc3Ryb2tlUGF0aCgpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIFRhcC9jbGljayB3YXlwb2ludCBpbmRpY2F0b3JcbiAgICBpZiAodGhpcy5wb2ludGVyVGFyZ2V0ICYmIHRoaXMuc2NyZWVuID09PSAncGxheWluZycpIHtcbiAgICAgIGNvbnN0IHAgPSAwLjUgKyAwLjUgKiBNYXRoLnNpbih0aGlzLmVsYXBzZWQgKiA4KTtcbiAgICAgIHRoaXMuZnhCYWNrR2Z4LmxpbmVTdHlsZSgyLCBQQUxFVFRFLmN5YW5CcmlnaHQsIDAuNTUpO1xuICAgICAgdGhpcy5meEJhY2tHZnguc3Ryb2tlQ2lyY2xlKHRoaXMucG9pbnRlclRhcmdldC54LCB0aGlzLnBvaW50ZXJUYXJnZXQueSwgMTAgKyBwICogNSk7XG4gICAgfVxuXG4gICAgLy8gMy4gRnJvbnQgRlggKGV4cGFuZGluZyByaW5ncywgcGFydGljbGVzLCBwbGF5ZXIgdG94aWMvc3RhbWluYSBoYWxvKVxuICAgIHRoaXMuZnhGcm9udEdmeC5jbGVhcigpO1xuXG4gICAgaWYgKHRoaXMuaW5Ub3hpYyAmJiB0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnKSB7XG4gICAgICBjb25zdCBwID0gMC41ICsgMC41ICogTWF0aC5zaW4odGhpcy5lbGFwc2VkICogMTIpO1xuICAgICAgdGhpcy5meEZyb250R2Z4LmxpbmVTdHlsZSgzLjUsIFBBTEVUVEUudG94aWNMaW1lLCAwLjU1ICsgcCAqIDAuNCk7XG4gICAgICB0aGlzLmZ4RnJvbnRHZnguc3Ryb2tlQ2lyY2xlKHRoaXMucGxheWVyWCwgdGhpcy5wbGF5ZXJZLCBQTEFZRVJfUkFESVVTICsgMTAgKyBwICogNCk7XG4gICAgfVxuXG4gICAgZm9yIChjb25zdCByaW5nIG9mIHRoaXMucmluZ3MpIHtcbiAgICAgIHRoaXMuZnhGcm9udEdmeC5saW5lU3R5bGUocmluZy5saW5lV2lkdGgsIHJpbmcuY29sb3IsIHJpbmcuYWxwaGEpO1xuICAgICAgdGhpcy5meEZyb250R2Z4LnN0cm9rZUNpcmNsZShyaW5nLngsIHJpbmcueSwgcmluZy5yYWRpdXMpO1xuICAgIH1cblxuICAgIGZvciAoY29uc3QgcHQgb2YgdGhpcy5wYXJ0aWNsZXMpIHtcbiAgICAgIGNvbnN0IGFscGhhID0gTWF0aC5tYXgoMCwgcHQubGlmZSAvIHB0Lm1heExpZmUpO1xuICAgICAgdGhpcy5meEZyb250R2Z4LmZpbGxTdHlsZShwdC5jb2xvciwgYWxwaGEpO1xuICAgICAgdGhpcy5meEZyb250R2Z4LmZpbGxDaXJjbGUocHQueCwgcHQueSwgcHQucmFkaXVzICogYWxwaGEpO1xuICAgIH1cblxuICAgIC8vIDQuIEZldmVyIFN1cmdlIHRoZXJtYWwgc2NyZWVuIHZpZ25ldHRlXG4gICAgdGhpcy5mZXZlck92ZXJsYXlHZnguY2xlYXIoKTtcbiAgICBpZiAodGhpcy5mZXZlckFjdGl2ZSkge1xuICAgICAgY29uc3QgcHVsc2UgPSAwLjUgKyAwLjUgKiBNYXRoLnNpbih0aGlzLmVsYXBzZWQgKiA3LjUpO1xuICAgICAgY29uc3QgYm9yZGVyQWxwaGEgPSAwLjE0ICsgcHVsc2UgKiAwLjEyO1xuICAgICAgdGhpcy5mZXZlck92ZXJsYXlHZngubGluZVN0eWxlKDI2LCBQQUxFVFRFLmJsb29kQnJpZ2h0LCBib3JkZXJBbHBoYSk7XG4gICAgICB0aGlzLmZldmVyT3ZlcmxheUdmeC5zdHJva2VSZWN0KDAsIDAsIFdPUkxEX1csIFdPUkxEX0gpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgdHJpZ2dlckdhbWVPdmVyKCk6IHZvaWQge1xuICAgIHRoaXMuc2NyZWVuID0gJ2dhbWVvdmVyJztcbiAgICB0aGlzLmZldmVyQWN0aXZlID0gZmFsc2U7XG4gICAgdGhpcy5oZWFsaW5nQWN0aXZlID0gZmFsc2U7XG4gICAgdGhpcy5zZXJ2aWNlcy51aS5oaWRlQmFubmVyKCk7XG4gICAgdGhpcy51cGRhdGVCZXN0UmVjb3JkcygpO1xuICAgIHRoaXMuc2VydmljZXMudWkuc3luYyh0aGlzLmdldFNuYXBzaG90KCkpO1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVCZXN0UmVjb3JkcygpOiB2b2lkIHtcbiAgICBsZXQgY2hhbmdlZCA9IGZhbHNlO1xuICAgIGlmICh0aGlzLnNjb3JlID4gdGhpcy5zZXJ2aWNlcy5yZWNvcmRzLmhpZ2hTY29yZSkge1xuICAgICAgdGhpcy5zZXJ2aWNlcy5yZWNvcmRzLmhpZ2hTY29yZSA9IHRoaXMuc2NvcmU7XG4gICAgICBjaGFuZ2VkID0gdHJ1ZTtcbiAgICB9XG4gICAgaWYgKHRoaXMud2F2ZSA+IHRoaXMuc2VydmljZXMucmVjb3Jkcy5iZXN0V2F2ZSkge1xuICAgICAgdGhpcy5zZXJ2aWNlcy5yZWNvcmRzLmJlc3RXYXZlID0gdGhpcy53YXZlO1xuICAgICAgY2hhbmdlZCA9IHRydWU7XG4gICAgfVxuICAgIGlmIChjaGFuZ2VkKSB7XG4gICAgICB0aGlzLnNlcnZpY2VzLm9uU2F2ZVJlY29yZHMoeyAuLi50aGlzLnNlcnZpY2VzLnJlY29yZHMgfSk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIGdldFNuYXBzaG90KCk6IEdhbWVTdGF0ZVNuYXBzaG90IHtcbiAgICByZXR1cm4ge1xuICAgICAgc2NyZWVuOiB0aGlzLnNjcmVlbixcbiAgICAgIHNjb3JlOiB0aGlzLnNjb3JlLFxuICAgICAgbGl2ZXM6IE1hdGgubWF4KDAsIE1hdGguY2VpbCh0aGlzLmhlYWx0aCAvIEJSRUFDSF9EQU1BR0UpKSxcbiAgICAgIGhlYWx0aDogTWF0aC5yb3VuZCh0aGlzLmhlYWx0aCksXG4gICAgICBtYXhIZWFsdGg6IE1BWF9IRUFMVEgsXG4gICAgICBzdGFtaW5hOiBNYXRoLnJvdW5kKHRoaXMuc3RhbWluYSksXG4gICAgICBtYXhTdGFtaW5hOiBNQVhfU1RBTUlOQSxcbiAgICAgIHdhdmU6IHRoaXMud2F2ZSxcbiAgICAgIGJhY3RlcmlhQ291bnQ6IHRoaXMuYmFjdGVyaWEubGVuZ3RoICsgdGhpcy53YXZlU3Bhd25zUmVtYWluaW5nLFxuICAgICAgcmVpbmZvcmNlbWVudENvdW50OiB0aGlzLnJlaW5mb3JjZW1lbnRzLmxlbmd0aCxcbiAgICAgIHBsYXRlbGV0Q291bnQ6IHRoaXMucGxhdGVsZXRzLmxlbmd0aCxcbiAgICAgIG5lY3JvdGljQ291bnQ6IHRoaXMubmVjcm90aWNQb2NrZXRzLmxlbmd0aCxcbiAgICAgIGVuZ3VsZmVkVG90YWw6IHRoaXMuZW5ndWxmZWRUb3RhbCxcbiAgICAgIGZldmVyQWN0aXZlOiB0aGlzLmZldmVyQWN0aXZlLFxuICAgICAgZmV2ZXJUaW1lcjogTnVtYmVyKHRoaXMuZmV2ZXJUaW1lci50b0ZpeGVkKDIpKSxcbiAgICAgIHRlbXBlcmF0dXJlOiBOdW1iZXIodGhpcy50ZW1wZXJhdHVyZS50b0ZpeGVkKDEpKSxcbiAgICAgIGhlYWxpbmdBY3RpdmU6IHRoaXMuaGVhbGluZ0FjdGl2ZSxcbiAgICAgIGZsYXJlQ29vbGRvd246IE51bWJlcih0aGlzLmZsYXJlQ29vbGRvd24udG9GaXhlZCgyKSksXG4gICAgICBmbGFyZVJlYWR5OiB0aGlzLmZsYXJlQ29vbGRvd24gPD0gMCAmJiB0aGlzLnN0YW1pbmEgPj0gRkxBUkVfU1RBTUlOQV9DT1NULFxuICAgICAgaGlnaFNjb3JlOiB0aGlzLnNlcnZpY2VzPy5yZWNvcmRzLmhpZ2hTY29yZSA/PyAwLFxuICAgICAgYmVzdFdhdmU6IHRoaXMuc2VydmljZXM/LnJlY29yZHMuYmVzdFdhdmUgPz8gMSxcbiAgICAgIHBsYXllcjoge1xuICAgICAgICB4OiBNYXRoLnJvdW5kKHRoaXMucGxheWVyWCksXG4gICAgICAgIHk6IE1hdGgucm91bmQodGhpcy5wbGF5ZXJZKSxcbiAgICAgICAgdng6IE1hdGgucm91bmQodGhpcy5wbGF5ZXJWeCksXG4gICAgICAgIHZ5OiBNYXRoLnJvdW5kKHRoaXMucGxheWVyVnkpLFxuICAgICAgICBzdGFtaW5hOiBNYXRoLnJvdW5kKHRoaXMuc3RhbWluYSksXG4gICAgICAgIG1heFN0YW1pbmE6IE1BWF9TVEFNSU5BLFxuICAgICAgICBleGhhdXN0ZWQ6IHRoaXMuZXhoYXVzdGVkLFxuICAgICAgICBpblRveGljOiB0aGlzLmluVG94aWMsXG4gICAgICB9LFxuICAgIH07XG4gIH1cbn1cbiIsICJleHBvcnQgY29uc3QgV09STERfVyA9IDEyODA7XG5leHBvcnQgY29uc3QgV09STERfSCA9IDcyMDtcblxuLy8gQXJlbmEgem9uZXNcbmV4cG9ydCBjb25zdCBCUkVBQ0hfWCA9IDk2OyAgICAgICAgICAvLyBMZWZ0IHNraW4gY3V0IGJyZWFjaCBib3VuZGFyeVxuZXhwb3J0IGNvbnN0IEJMT09EU1RSRUFNX1ggPSAxMTU4OyAgIC8vIFJpZ2h0IGJsb29kc3RyZWFtIGNoYW5uZWwgYm91bmRhcnlcbmV4cG9ydCBjb25zdCBQTEFZX1RPUCA9IDY0O1xuZXhwb3J0IGNvbnN0IFBMQVlfQk9UVE9NID0gV09STERfSCAtIDU0O1xuXG4vLyBQbGF5ZXIgTWFjcm9waGFnZSB0dW5pbmdcbmV4cG9ydCBjb25zdCBQTEFZRVJfU1BFRUQgPSAzMjU7XG5leHBvcnQgY29uc3QgUExBWUVSX0VYSEFVU1RFRF9TUEVFRCA9IDE4NTtcbmV4cG9ydCBjb25zdCBQTEFZRVJfUkFESVVTID0gMzI7XG5leHBvcnQgY29uc3QgUExBWUVSX0RJU1BMQVlfU0laRSA9IDc0O1xuXG4vLyBTdGFtaW5hICYgUGhhZ29jeXRvc2lzXG5leHBvcnQgY29uc3QgTUFYX1NUQU1JTkEgPSAxMDA7XG5leHBvcnQgY29uc3QgU1RBTUlOQV9SRUdFTl9QRVJfU0VDID0gMTg7XG5leHBvcnQgY29uc3QgU1RBTUlOQV9SRUdFTl9UT1hJQ19EUkFJTiA9IDIyO1xuZXhwb3J0IGNvbnN0IEVOR1VMRl9TVEFNSU5BX0NPU1QgPSA5O1xuZXhwb3J0IGNvbnN0IEVYSEFVU1RfVEhSRVNIT0xEID0gNjtcbmV4cG9ydCBjb25zdCBFWEhBVVNUX1JFQ09WRVIgPSAyNDtcblxuLy8gQ3l0b2tpbmUgRGlzdHJlc3MgRmxhcmVcbmV4cG9ydCBjb25zdCBGTEFSRV9TVEFNSU5BX0NPU1QgPSAzNDtcbmV4cG9ydCBjb25zdCBGTEFSRV9DT09MRE9XTl9TRUMgPSA0LjI7XG5leHBvcnQgY29uc3QgRkxBUkVfUkFESVVTID0gMjkwO1xuZXhwb3J0IGNvbnN0IEZMQVJFX1NMT1dfRFVSQVRJT04gPSAyLjg7XG5leHBvcnQgY29uc3QgRkxBUkVfUkVJTkZPUkNFTUVOVF9DT1VOVCA9IDM7XG5cbi8vIEJsb29kc3RyZWFtICYgRmV2ZXIgU3VyZ2VcbmV4cG9ydCBjb25zdCBNQVhfSEVBTFRIID0gMTAwO1xuZXhwb3J0IGNvbnN0IEJSRUFDSF9EQU1BR0UgPSAxNTtcbmV4cG9ydCBjb25zdCBGRVZFUl9EVVJBVElPTl9TRUMgPSA3LjA7XG5leHBvcnQgY29uc3QgRkVWRVJfUkVJTkZPUkNFTUVOVF9DT1VOVCA9IDQ7XG5cbi8vIFRpc3N1ZSBIZWFsaW5nIC8gUGxhdGVsZXRzXG5leHBvcnQgY29uc3QgSEVBTF9QSEFTRV9EVVJBVElPTiA9IDMuNjtcbmV4cG9ydCBjb25zdCBQTEFURUxFVF9IRUFMX0hQID0gMTA7XG5leHBvcnQgY29uc3QgUExBVEVMRVRfU1RBTUlOQV9SRVNUT1JFID0gMjQ7XG5cbi8vIENvbG9yIHBhbGV0dGUgKEt1cnpnZXNhZ3QgZmxhdC12ZWN0b3IgaW5zcGlyZWQpXG5leHBvcnQgY29uc3QgUEFMRVRURSA9IHtcbiAgYmdEZWVwOiAweDA4MGQxYSxcbiAgdGVhbEdsb3c6IDB4MTZkM2M4LFxuICBjeWFuQnJpZ2h0OiAweDM4ZjJlNixcbiAgYnJlYWNoQ29yYWw6IDB4ZmY3YjU0LFxuICBicmVhY2hBbWJlcjogMHhmZmIyNmIsXG4gIGJsb29kRGFyazogMHg4ZjExMzUsXG4gIGJsb29kQnJpZ2h0OiAweGZmM2I2YixcbiAgYmxvb2RMaWdodDogMHhmZjg1YTEsXG4gIGZsYXJlR29sZDogMHhmZmQxNjYsXG4gIGZsYXJlT3JhbmdlOiAweGY5NzMxNixcbiAgY3JpbXNvbjogMHhmZjJhNWYsXG4gIG1hZ2VudGE6IDB4ZTExZDc0LFxuICB0b3hpY1B1cnBsZTogMHg3ZTIyY2UsXG4gIHRveGljTGltZTogMHhhM2U2MzUsXG4gIGhlYWxNaW50OiAweDM0ZDM5OSxcbn07XG5cbmV4cG9ydCBpbnRlcmZhY2UgV2F2ZUNvbmZpZyB7XG4gIHdhdmU6IG51bWJlcjtcbiAgdG90YWxTcGF3bnM6IG51bWJlcjtcbiAgc3Bhd25JbnRlcnZhbDogbnVtYmVyO1xuICBiYXNlU3BlZWQ6IG51bWJlcjtcbiAgZGl2aWRlVGltZTogbnVtYmVyO1xuICBmYXN0Q2hhbmNlOiBudW1iZXI7XG4gIGJydXRlQ2hhbmNlOiBudW1iZXI7XG4gIG5lY3JvdGljUG9ja2V0czogbnVtYmVyO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gZ2V0V2F2ZUNvbmZpZyh3YXZlOiBudW1iZXIpOiBXYXZlQ29uZmlnIHtcbiAgY29uc3QgdyA9IE1hdGgubWF4KDEsIHdhdmUpO1xuICByZXR1cm4ge1xuICAgIHdhdmU6IHcsXG4gICAgdG90YWxTcGF3bnM6IE1hdGgubWluKDI4LCA2ICsgdyAqIDMpLFxuICAgIHNwYXduSW50ZXJ2YWw6IE1hdGgubWF4KDAuNTUsIDEuNTUgLSB3ICogMC4xKSxcbiAgICBiYXNlU3BlZWQ6IE1hdGgubWluKDEzOCwgNjQgKyB3ICogOCksXG4gICAgZGl2aWRlVGltZTogTWF0aC5tYXgoNS4yLCA5LjYgLSB3ICogMC40NSksXG4gICAgZmFzdENoYW5jZTogdyA+PSAyID8gTWF0aC5taW4oMC40MiwgMC4xNCArICh3IC0gMikgKiAwLjA2KSA6IDAsXG4gICAgYnJ1dGVDaGFuY2U6IHcgPj0gMyA/IE1hdGgubWluKDAuMjYsIDAuMDggKyAodyAtIDMpICogMC4wNDUpIDogMCxcbiAgICBuZWNyb3RpY1BvY2tldHM6IE1hdGgubWluKDUsIE1hdGguZmxvb3IoKHcgKyAxKSAvIDIpKSxcbiAgfTtcbn1cbiIsICJpbXBvcnQgeyBGTEFSRV9TVEFNSU5BX0NPU1QgfSBmcm9tICcuL2NvbmZpZyc7XG5pbXBvcnQgdHlwZSB7IEdhbWVTdGF0ZVNuYXBzaG90IH0gZnJvbSAnLi90eXBlcyc7XG5cbmV4cG9ydCBpbnRlcmZhY2UgSHVkQ2FsbGJhY2tzIHtcbiAgb25TdGFydDogKCkgPT4gdm9pZDtcbiAgb25SZXN0YXJ0OiAoKSA9PiB2b2lkO1xuICBvblBhdXNlOiAoKSA9PiB2b2lkO1xuICBvblJlc3VtZTogKCkgPT4gdm9pZDtcbiAgb25GbGFyZTogKCkgPT4gdm9pZDtcbiAgb25Ub2dnbGVNdXRlOiAoKSA9PiBib29sZWFuO1xufVxuXG5leHBvcnQgY2xhc3MgSHVkVUkge1xuICBwcml2YXRlIHJlYWRvbmx5IGh1ZFRvcCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtdG9wJykhO1xuICBwcml2YXRlIHJlYWRvbmx5IGh1ZEJvdHRvbSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtYm90dG9tJykhO1xuICBwcml2YXRlIHJlYWRvbmx5IHBpbGxWaXRhbHMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncGlsbC12aXRhbHMnKSE7XG4gIHByaXZhdGUgcmVhZG9ubHkgaGVhbHRoVmFsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1oZWFsdGgtdmFsJykhO1xuICBwcml2YXRlIHJlYWRvbmx5IGhlYWx0aEZpbGwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaGVhbHRoLWZpbGwnKSE7XG4gIHByaXZhdGUgcmVhZG9ubHkgc3RhbWluYVZhbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtc3RhbWluYS12YWwnKSE7XG4gIHByaXZhdGUgcmVhZG9ubHkgc3RhbWluYUZpbGwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3RhbWluYS1maWxsJykhO1xuICBwcml2YXRlIHJlYWRvbmx5IHdhdmVFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtd2F2ZScpITtcbiAgcHJpdmF0ZSByZWFkb25seSBiYWN0ZXJpYUVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1iYWN0ZXJpYScpITtcbiAgcHJpdmF0ZSByZWFkb25seSB0ZW1wRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXRlbXAnKSE7XG4gIHByaXZhdGUgcmVhZG9ubHkgc2NvcmVFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtc2NvcmUnKSE7XG5cbiAgcHJpdmF0ZSByZWFkb25seSBidG5NdXRlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1tdXRlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgcmVhZG9ubHkgYnRuUGF1c2UgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXBhdXNlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgcmVhZG9ubHkgYnRuRmxhcmUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWZsYXJlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgcmVhZG9ubHkgZmxhcmVTdWIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZmxhcmUtc3ViJykhO1xuICBwcml2YXRlIHJlYWRvbmx5IHN0YXR1c0Jhbm5lciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdGF0dXMtYmFubmVyJykhO1xuXG4gIHByaXZhdGUgcmVhZG9ubHkgb3ZlcmxheVRpdGxlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ292ZXJsYXktdGl0bGUnKSE7XG4gIHByaXZhdGUgcmVhZG9ubHkgb3ZlcmxheVBhdXNlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ292ZXJsYXktcGF1c2UnKSE7XG4gIHByaXZhdGUgcmVhZG9ubHkgb3ZlcmxheUdhbWVPdmVyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ292ZXJsYXktZ2FtZW92ZXInKSE7XG5cbiAgcHJpdmF0ZSByZWFkb25seSBidG5TdGFydCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tc3RhcnQnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSByZWFkb25seSBidG5SZXN1bWUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXJlc3VtZScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IGJ0blBhdXNlUmVzdGFydCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tcGF1c2UtcmVzdGFydCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IGJ0blJlc3RhcnQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXJlc3RhcnQnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcblxuICBwcml2YXRlIHJlYWRvbmx5IHRpdGxlQmVzdCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0aXRsZS1iZXN0JykhO1xuICBwcml2YXRlIHJlYWRvbmx5IHRpdGxlQmVzdFNjb3JlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RpdGxlLWJlc3Qtc2NvcmUnKSE7XG4gIHByaXZhdGUgcmVhZG9ubHkgdGl0bGVCZXN0V2F2ZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0aXRsZS1iZXN0LXdhdmUnKSE7XG5cbiAgcHJpdmF0ZSByZWFkb25seSBvdmVyU2NvcmUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnb3Zlci1zY29yZScpITtcbiAgcHJpdmF0ZSByZWFkb25seSBvdmVyV2F2ZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdvdmVyLXdhdmUnKSE7XG4gIHByaXZhdGUgcmVhZG9ubHkgb3ZlckVuZ3VsZmVkID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ292ZXItZW5ndWxmZWQnKSE7XG4gIHByaXZhdGUgcmVhZG9ubHkgb3ZlckJlc3RTY29yZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdvdmVyLWJlc3Qtc2NvcmUnKSE7XG4gIHByaXZhdGUgcmVhZG9ubHkgb3ZlckJlc3RXYXZlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ292ZXItYmVzdC13YXZlJykhO1xuXG4gIHByaXZhdGUgcmVhZG9ubHkgaXNDb2Fyc2VQb2ludGVyOiBib29sZWFuO1xuICBwcml2YXRlIGJhbm5lclRpbWVvdXQ6IG51bWJlciB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIHJlYWR5ID0gZmFsc2U7XG5cbiAgY29uc3RydWN0b3IoY2FsbGJhY2tzOiBIdWRDYWxsYmFja3MsIGluaXRpYWxNdXRlZDogYm9vbGVhbikge1xuICAgIHRoaXMuaXNDb2Fyc2VQb2ludGVyID0gd2luZG93Lm1hdGNoTWVkaWE/LignKHBvaW50ZXI6IGNvYXJzZSknKT8ubWF0Y2hlcyA/PyBmYWxzZTtcbiAgICB0aGlzLmFwcGx5RGV2aWNlQ29weSgpO1xuICAgIHRoaXMuc2V0TXV0ZUljb24oaW5pdGlhbE11dGVkKTtcblxuICAgIC8vIEdhdGUgc3RhcnQgYnV0dG9uIHVudGlsIHNjZW5lIGlzIHJlYWR5XG4gICAgdGhpcy5idG5TdGFydC5kaXNhYmxlZCA9IHRydWU7XG5cbiAgICB0aGlzLmJ0blN0YXJ0LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgaWYgKCF0aGlzLnJlYWR5KSByZXR1cm47XG4gICAgICBjYWxsYmFja3Mub25TdGFydCgpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5SZXN1bWUuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiBjYWxsYmFja3Mub25SZXN1bWUoKSk7XG4gICAgdGhpcy5idG5QYXVzZVJlc3RhcnQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiBjYWxsYmFja3Mub25SZXN0YXJ0KCkpO1xuICAgIHRoaXMuYnRuUmVzdGFydC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IGNhbGxiYWNrcy5vblJlc3RhcnQoKSk7XG5cbiAgICB0aGlzLmJ0blBhdXNlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gY2FsbGJhY2tzLm9uUGF1c2UoKSk7XG4gICAgdGhpcy5idG5NdXRlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgY29uc3QgbXV0ZWQgPSBjYWxsYmFja3Mub25Ub2dnbGVNdXRlKCk7XG4gICAgICB0aGlzLnNldE11dGVJY29uKG11dGVkKTtcbiAgICB9KTtcblxuICAgIGNvbnN0IHRyaWdnZXJGbGFyZSA9IChldjogRXZlbnQpID0+IHtcbiAgICAgIGV2LnN0b3BQcm9wYWdhdGlvbigpO1xuICAgICAgY2FsbGJhY2tzLm9uRmxhcmUoKTtcbiAgICB9O1xuICAgIHRoaXMuYnRuRmxhcmUuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCB0cmlnZ2VyRmxhcmUpO1xuICB9XG5cbiAgcHJpdmF0ZSBhcHBseURldmljZUNvcHkoKTogdm9pZCB7XG4gICAgY29uc3QgbW92ZURlc2MgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY3RybC1tb3ZlLWRlc2MnKTtcbiAgICBjb25zdCBmbGFyZURlc2MgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY3RybC1mbGFyZS1kZXNjJyk7XG4gICAgaWYgKHRoaXMuaXNDb2Fyc2VQb2ludGVyKSB7XG4gICAgICBpZiAobW92ZURlc2MpIG1vdmVEZXNjLnRleHRDb250ZW50ID0gJ0RyYWcgb3IgdGFwIGFueXdoZXJlIG9uIHRoZSB0aXNzdWUgZ3JpZCB0byBzdGVlciB5b3VyIE1hY3JvcGhhZ2UuJztcbiAgICAgIGlmIChmbGFyZURlc2MpIGZsYXJlRGVzYy50ZXh0Q29udGVudCA9ICdUYXAgdGhlIGdvbGRlbiBGTEFSRSBidXR0b24gdG8gc3VtbW9uIGZhc3QgYmxvb2RzdHJlYW0gcmVpbmZvcmNlbWVudHMuJztcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgbWFya1JlYWR5KCk6IHZvaWQge1xuICAgIHRoaXMucmVhZHkgPSB0cnVlO1xuICAgIHRoaXMuYnRuU3RhcnQuZGlzYWJsZWQgPSBmYWxzZTtcbiAgfVxuXG4gIHB1YmxpYyBzZXRNdXRlSWNvbihtdXRlZDogYm9vbGVhbik6IHZvaWQge1xuICAgIGNvbnN0IG9uSWNvbiA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdpY29uLXNvdW5kLW9uJyk7XG4gICAgY29uc3Qgb2ZmSWNvbiA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdpY29uLXNvdW5kLW9mZicpO1xuICAgIGlmIChvbkljb24gJiYgb2ZmSWNvbikge1xuICAgICAgb25JY29uLmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsIG11dGVkKTtcbiAgICAgIG9mZkljb24uY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgIW11dGVkKTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgc2hvd0Jhbm5lcih0ZXh0OiBzdHJpbmcsIHZhcmlhbnQ6ICd3YXZlJyB8ICdmZXZlcicgfCAnaGVhbCcsIGR1cmF0aW9uTXMgPSAyNDAwKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuYmFubmVyVGltZW91dCAhPT0gbnVsbCkge1xuICAgICAgd2luZG93LmNsZWFyVGltZW91dCh0aGlzLmJhbm5lclRpbWVvdXQpO1xuICAgICAgdGhpcy5iYW5uZXJUaW1lb3V0ID0gbnVsbDtcbiAgICB9XG4gICAgdGhpcy5zdGF0dXNCYW5uZXIudGV4dENvbnRlbnQgPSB0ZXh0O1xuICAgIHRoaXMuc3RhdHVzQmFubmVyLmNsYXNzTmFtZSA9IGAke3ZhcmlhbnR9IHZpc2libGVgO1xuICAgIHRoaXMuYmFubmVyVGltZW91dCA9IHdpbmRvdy5zZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgIHRoaXMuc3RhdHVzQmFubmVyLmNsYXNzTGlzdC5yZW1vdmUoJ3Zpc2libGUnKTtcbiAgICAgIHRoaXMuYmFubmVyVGltZW91dCA9IG51bGw7XG4gICAgfSwgZHVyYXRpb25Ncyk7XG4gIH1cblxuICBwdWJsaWMgaGlkZUJhbm5lcigpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5iYW5uZXJUaW1lb3V0ICE9PSBudWxsKSB7XG4gICAgICB3aW5kb3cuY2xlYXJUaW1lb3V0KHRoaXMuYmFubmVyVGltZW91dCk7XG4gICAgICB0aGlzLmJhbm5lclRpbWVvdXQgPSBudWxsO1xuICAgIH1cbiAgICB0aGlzLnN0YXR1c0Jhbm5lci5jbGFzc0xpc3QucmVtb3ZlKCd2aXNpYmxlJyk7XG4gIH1cblxuICBwdWJsaWMgc3luYyhzdGF0ZTogR2FtZVN0YXRlU25hcHNob3QpOiB2b2lkIHtcbiAgICBjb25zdCBpc1RpdGxlID0gc3RhdGUuc2NyZWVuID09PSAndGl0bGUnO1xuICAgIGNvbnN0IGlzUGF1c2VkID0gc3RhdGUuc2NyZWVuID09PSAncGF1c2VkJztcbiAgICBjb25zdCBpc0dhbWVPdmVyID0gc3RhdGUuc2NyZWVuID09PSAnZ2FtZW92ZXInO1xuICAgIGNvbnN0IHNob3dIdWQgPSBzdGF0ZS5zY3JlZW4gPT09ICdwbGF5aW5nJyB8fCBpc1BhdXNlZDtcblxuICAgIHRoaXMub3ZlcmxheVRpdGxlLmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsICFpc1RpdGxlKTtcbiAgICB0aGlzLm92ZXJsYXlQYXVzZS5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCAhaXNQYXVzZWQpO1xuICAgIHRoaXMub3ZlcmxheUdhbWVPdmVyLmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsICFpc0dhbWVPdmVyKTtcbiAgICB0aGlzLmh1ZFRvcC5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCAhc2hvd0h1ZCk7XG4gICAgdGhpcy5odWRCb3R0b20uY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgIXNob3dIdWQpO1xuXG4gICAgaWYgKHN0YXRlLmhpZ2hTY29yZSA+IDApIHtcbiAgICAgIHRoaXMudGl0bGVCZXN0LmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgICAgdGhpcy50aXRsZUJlc3RTY29yZS50ZXh0Q29udGVudCA9IFN0cmluZyhzdGF0ZS5oaWdoU2NvcmUpO1xuICAgICAgdGhpcy50aXRsZUJlc3RXYXZlLnRleHRDb250ZW50ID0gU3RyaW5nKHN0YXRlLmJlc3RXYXZlKTtcbiAgICB9XG5cbiAgICBpZiAoaXNHYW1lT3Zlcikge1xuICAgICAgdGhpcy5vdmVyU2NvcmUudGV4dENvbnRlbnQgPSBTdHJpbmcoc3RhdGUuc2NvcmUpO1xuICAgICAgdGhpcy5vdmVyV2F2ZS50ZXh0Q29udGVudCA9IFN0cmluZyhzdGF0ZS53YXZlKTtcbiAgICAgIHRoaXMub3ZlckVuZ3VsZmVkLnRleHRDb250ZW50ID0gU3RyaW5nKHN0YXRlLmVuZ3VsZmVkVG90YWwpO1xuICAgICAgdGhpcy5vdmVyQmVzdFNjb3JlLnRleHRDb250ZW50ID0gU3RyaW5nKHN0YXRlLmhpZ2hTY29yZSk7XG4gICAgICB0aGlzLm92ZXJCZXN0V2F2ZS50ZXh0Q29udGVudCA9IFN0cmluZyhzdGF0ZS5iZXN0V2F2ZSk7XG4gICAgfVxuXG4gICAgaWYgKCFzaG93SHVkKSByZXR1cm47XG5cbiAgICBjb25zdCBocFBjdCA9IE1hdGgubWF4KDAsIE1hdGgubWluKDEwMCwgTWF0aC5yb3VuZCgoc3RhdGUuaGVhbHRoIC8gc3RhdGUubWF4SGVhbHRoKSAqIDEwMCkpKTtcbiAgICBjb25zdCBzdGFtUGN0ID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oMTAwLCBNYXRoLnJvdW5kKChzdGF0ZS5zdGFtaW5hIC8gc3RhdGUubWF4U3RhbWluYSkgKiAxMDApKSk7XG5cbiAgICB0aGlzLmhlYWx0aFZhbC50ZXh0Q29udGVudCA9IGAke2hwUGN0fSVgO1xuICAgIHRoaXMuaGVhbHRoRmlsbC5zdHlsZS53aWR0aCA9IGAke2hwUGN0fSVgO1xuXG4gICAgdGhpcy5zdGFtaW5hVmFsLnRleHRDb250ZW50ID0gc3RhdGUucGxheWVyLmV4aGF1c3RlZCA/ICdMT1chJyA6IGAke01hdGgucm91bmQoc3RhdGUuc3RhbWluYSl9YDtcbiAgICB0aGlzLnN0YW1pbmFGaWxsLnN0eWxlLndpZHRoID0gYCR7c3RhbVBjdH0lYDtcbiAgICB0aGlzLnN0YW1pbmFGaWxsLmNsYXNzTGlzdC50b2dnbGUoJ2V4aGF1c3RlZCcsIHN0YXRlLnBsYXllci5leGhhdXN0ZWQgfHwgc3RhdGUucGxheWVyLmluVG94aWMpO1xuXG4gICAgdGhpcy5waWxsVml0YWxzLmNsYXNzTGlzdC50b2dnbGUoJ2ZldmVyLWFsZXJ0Jywgc3RhdGUuZmV2ZXJBY3RpdmUpO1xuXG4gICAgdGhpcy53YXZlRWwudGV4dENvbnRlbnQgPSBTdHJpbmcoc3RhdGUud2F2ZSk7XG4gICAgdGhpcy5iYWN0ZXJpYUVsLnRleHRDb250ZW50ID0gU3RyaW5nKHN0YXRlLmJhY3RlcmlhQ291bnQpO1xuICAgIHRoaXMudGVtcEVsLnRleHRDb250ZW50ID0gYCR7c3RhdGUudGVtcGVyYXR1cmUudG9GaXhlZCgxKX1cdTAwQjBDYDtcbiAgICB0aGlzLnRlbXBFbC5zdHlsZS5jb2xvciA9IHN0YXRlLmZldmVyQWN0aXZlID8gJyNmZjZiNmInIDogJyNmZmZmZmYnO1xuICAgIHRoaXMuc2NvcmVFbC50ZXh0Q29udGVudCA9IFN0cmluZyhzdGF0ZS5zY29yZSk7XG5cbiAgICAvLyBGbGFyZSBidXR0b24gc3RhdHVzXG4gICAgY29uc3QgY2FuRmxhcmUgPSBzdGF0ZS5mbGFyZVJlYWR5ICYmIHN0YXRlLnNjcmVlbiA9PT0gJ3BsYXlpbmcnO1xuICAgIHRoaXMuYnRuRmxhcmUuZGlzYWJsZWQgPSAhY2FuRmxhcmU7XG4gICAgaWYgKHN0YXRlLmZsYXJlQ29vbGRvd24gPiAwLjA1KSB7XG4gICAgICB0aGlzLmZsYXJlU3ViLnRleHRDb250ZW50ID0gYFJFQ0hBUkdFICR7c3RhdGUuZmxhcmVDb29sZG93bi50b0ZpeGVkKDEpfXNgO1xuICAgIH0gZWxzZSBpZiAoc3RhdGUuc3RhbWluYSA8IEZMQVJFX1NUQU1JTkFfQ09TVCkge1xuICAgICAgdGhpcy5mbGFyZVN1Yi50ZXh0Q29udGVudCA9IGBORUVEICR7RkxBUkVfU1RBTUlOQV9DT1NUfSBTVEFNSU5BYDtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5mbGFyZVN1Yi50ZXh0Q29udGVudCA9IHRoaXMuaXNDb2Fyc2VQb2ludGVyXG4gICAgICAgID8gYFRBUCBcdTIwMjIgJHtGTEFSRV9TVEFNSU5BX0NPU1R9IFNUQU1JTkFgXG4gICAgICAgIDogYFNQQUNFIFx1MjAyMiAke0ZMQVJFX1NUQU1JTkFfQ09TVH0gU1RBTUlOQWA7XG4gICAgfVxuICB9XG59XG4iXSwKICAibWFwcGluZ3MiOiAiOzs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7OztBQUFBO0FBQUE7QUFBQSxhQUFPLFVBQVUsV0FBVztBQUFBO0FBQUE7OztBQ0E1QixNQUFBQSxpQkFBbUI7OztBQzREbkIsTUFBTSwwQkFBMEI7QUFHaEMsTUFBTSxtQkFBbUIsb0JBQUksUUFBMkI7QUFFeEQsV0FBUyxnQkFBOEM7QUFDckQsV0FBUSxXQUErQztBQUFBLEVBQ3pEO0FBRUEsV0FBUyxnQkFDUCxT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Q3BCLFVBQUksUUFBUTtBQUNWLGVBQU8saUJBQWlCLG9CQUFvQixDQUFDLE1BQU07QUFDakQsWUFBRSxlQUFlO0FBQUEsUUFDbkIsQ0FBQztBQUFBLE1BQ0g7QUFBQSxJQUNGLENBQUM7QUFHRCxXQUFPLE9BQU87QUFBQSxNQUNaLElBQUksUUFBUTtBQUNWLGVBQU8sTUFBTSxZQUFZO0FBQUEsTUFDM0I7QUFBQSxNQUNBLElBQUksU0FBaUI7QUFDbkIsY0FBTSxJQUFJLE9BQU87QUFBQSxNQUNuQjtBQUFBLE1BQ0EsUUFBUTtBQUNOLGNBQU0sVUFBVTtBQUFBLE1BQ2xCO0FBQUEsTUFDQSxTQUFTO0FBQ1AsY0FBTSxXQUFXO0FBQUEsTUFDbkI7QUFBQSxNQUNBLFFBQVE7QUFDTixjQUFNLFVBQVU7QUFBQSxNQUNsQjtBQUFBLE1BQ0EsVUFBVTtBQUNSLGNBQU0sWUFBWTtBQUFBLE1BQ3BCO0FBQUEsTUFDQSxlQUFlO0FBQ2IsZUFBTyxNQUFNLGFBQWE7QUFBQSxNQUM1QjtBQUFBLElBQ0Y7QUFBQSxFQUNGO0FBRUEsT0FBSyxVQUFVOyIsCiAgIm5hbWVzIjogWyJpbXBvcnRfcGhhc2VyIiwgIlBoYXNlciIsICJQaGFzZXIiXQp9Cg==
