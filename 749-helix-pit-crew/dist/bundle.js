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

  // ../tmp/pf-build-phaser-shim-hSwaNO/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-hSwaNO/phaser-global-shim.cjs"(exports, module) {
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

  // src/audioManager.ts
  var AudioController = class {
    audio;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.audio = createAudio({
        bgmVolume: 0.34,
        sfxVolume: 0.62,
        muteStorageKey: "helix_pit_crew_muted",
        defaultSfxMinGapMs: 45
      });
    }
    async preload() {
      if (this.loaded) return;
      this.loaded = true;
      await this.audio.load({
        bgm: "assets/audio/bgm_helix.mp3",
        select: "assets/audio/sfx_select.wav",
        dispatch: "assets/audio/sfx_dispatch.wav",
        repair: "assets/audio/sfx_repair.wav",
        wrong: "assets/audio/sfx_wrong_tool.wav",
        mutation: "assets/audio/sfx_mutation.wav",
        alarm: "assets/audio/sfx_alarm.wav",
        flare: "assets/audio/sfx_flare.wav",
        shield: "assets/audio/sfx_shield.wav",
        vent: "assets/audio/sfx_vent.wav",
        cycle: "assets/audio/sfx_cycle_complete.wav"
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
      return this.audio.toggleMute();
    }
    isMuted() {
      return this.audio.isMuted();
    }
    playSelect() {
      this.audio.playSfx("select", { volume: 0.5, rate: 1, jitter: 0.04 });
    }
    playDispatch(toolIndex) {
      const rate = 0.94 + toolIndex * 0.1;
      this.audio.playSfx("dispatch", { volume: 0.52, rate, jitter: 0.03 });
    }
    /**
     * Upward-pitch chime synchronized with the smooth genome integrity bar fill.
     */
    playRepairComplete(streak, integrityRatio) {
      const streakBoost = Math.min(streak, 10) * 0.045;
      const integrityBoost = integrityRatio * 0.14;
      const rate = Math.min(1.62, 0.94 + streakBoost + integrityBoost);
      this.audio.playSfx("repair", { volume: 0.72, rate, minGapMs: 60 });
    }
    playWrongTool() {
      this.audio.playSfx("wrong", { volume: 0.58, rate: 1 });
    }
    playMutation() {
      this.audio.playSfx("mutation", { volume: 0.75, rate: 1 });
    }
    playAlarm() {
      this.audio.playSfx("alarm", { volume: 0.65, rate: 1 });
    }
    playFlare() {
      this.audio.playSfx("flare", { volume: 0.62, rate: 1 });
    }
    playShield() {
      this.audio.playSfx("shield", { volume: 0.72, rate: 1 });
    }
    playVent(heatRatio) {
      const rate = 0.9 + (1 - heatRatio) * 0.35;
      this.audio.playSfx("vent", { volume: 0.68, rate, minGapMs: 40 });
    }
    playCycleComplete() {
      this.audio.playSfx("cycle", { volume: 0.76, rate: 1 });
    }
    dispose() {
      this.audio.dispose();
    }
  };

  // src/config.ts
  var TOOL_ORDER = ["excision", "plasma", "ligase"];
  var TOOLS = {
    excision: {
      id: "excision",
      name: "EXCISION",
      keyLabel: "1",
      spriteKey: "bot_excision",
      color: 3728127,
      hexColor: "#38e2ff",
      dimerDuration: 1.35,
      breakDuration: 2.35,
      heatCost: 6,
      healBonus: 4
    },
    plasma: {
      id: "plasma",
      name: "PLASMA 2x",
      keyLabel: "2",
      spriteKey: "bot_plasma",
      color: 16727480,
      hexColor: "#ff3db8",
      dimerDuration: 0.62,
      // Twice as fast on stubborn thymine dimers
      breakDuration: 0,
      // Cannot weld double-strand breaks
      heatCost: 16,
      healBonus: 5
    },
    ligase: {
      id: "ligase",
      name: "LIGASE",
      keyLabel: "3",
      spriteKey: "bot_ligase",
      color: 3080092,
      hexColor: "#2eff9c",
      dimerDuration: 1.95,
      breakDuration: 0.85,
      // Rapidly seals double-strand breaks
      heatCost: 9,
      healBonus: 7
    }
  };
  var GAME_CONFIG = {
    initialIntegrity: 100,
    cycleDurationBase: 42,
    baseScrollSpeed: 108,
    // px/sec on reference 1280px width
    maxScrollSpeed: 215,
    dimerMutationPenalty: 13,
    breakMutationPenalty: 21,
    dimerScore: 120,
    breakScore: 180,
    flareBlockScore: 150,
    coolantBonusScore: 100,
    cycleBonusScore: 300,
    heatPassiveCoolRate: 4.5,
    // per second when not overheated
    ventTapCoolAmount: 24,
    // heat bled per tap
    overheatThreshold: 76,
    overheatRecoverThreshold: 38,
    alarmDuration: 4.5,
    flareWarningDuration: 2.2,
    shieldDuration: 2.6
  };
  var DEFAULT_SAVE = {
    schemaVersion: 1,
    highScore: 0,
    bestCycle: 1,
    totalRepairs: 0
  };

  // src/scenes/HelixScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());
  var HelixScene = class extends import_phaser.default.Scene {
    audio;
    hud;
    onPersistRecord;
    screen = "title";
    paused = false;
    // Layout metrics
    viewW = 1280;
    viewH = 720;
    helixY = 360;
    helixAmp = 96;
    helixFreq = 0.0115;
    gateX = 165;
    dockX = 110;
    dockY = 600;
    // Display objects
    bgTile;
    helixGfx;
    fxGfx;
    overlayGfx;
    gateSprite;
    reticleGfx;
    // Simulation state
    simTime = 0;
    scrollOffset = 0;
    nextEntityId = 1;
    activeTool = "excision";
    spawnTimer = 0.8;
    pulseSpawnTimer = 0.25;
    alarmJitterTimer = 0;
    damages = [];
    bots = [];
    rays = [];
    pulses = [];
    sparks = [];
    floatingLabels = [];
    stats;
    hazards;
    savedHighScore = 0;
    // Gamepad virtual cursor
    padCursorX = 640;
    padCursorY = 360;
    padActive = false;
    padPrevButtons = [];
    hudSyncAcc = 0;
    constructor() {
      super({ key: "HelixScene" });
    }
    configure(audio, hud, initialHighScore, onPersistRecord) {
      this.audio = audio;
      this.hud = hud;
      this.savedHighScore = initialHighScore;
      this.onPersistRecord = onPersistRecord;
    }
    preload() {
      this.load.image("cell_backdrop", "assets/backgrounds/cell_backdrop.png");
      this.load.image("bot_excision", "assets/sprites/bot_excision.png");
      this.load.image("bot_plasma", "assets/sprites/bot_plasma.png");
      this.load.image("bot_ligase", "assets/sprites/bot_ligase.png");
      this.load.image("mitosis_gate", "assets/sprites/mitosis_gate.png");
    }
    create() {
      this.viewW = this.scale.width;
      this.viewH = this.scale.height;
      this.bgTile = this.add.tileSprite(0, 0, this.viewW, this.viewH, "cell_backdrop");
      this.bgTile.setOrigin(0, 0);
      this.bgTile.setDepth(0);
      this.helixGfx = this.add.graphics().setDepth(10);
      this.gateSprite = this.add.image(this.gateX, this.helixY, "mitosis_gate");
      this.gateSprite.setDepth(15);
      this.fxGfx = this.add.graphics().setDepth(25);
      this.overlayGfx = this.add.graphics().setDepth(40);
      this.reticleGfx = this.add.graphics().setDepth(45);
      this.resetRunState();
      this.layout(this.viewW, this.viewH);
      this.input.on("pointerdown", this.handlePointerDown, this);
      this.input.keyboard?.on("keydown", this.handleKeyDown, this);
      this.scale.on("resize", this.handleResize, this);
      this.events.once("shutdown", () => {
        this.scale.off("resize", this.handleResize, this);
        this.input.off("pointerdown", this.handlePointerDown, this);
        this.input.keyboard?.off("keydown", this.handleKeyDown, this);
        this.clearEntities();
      });
      this.hud.setReady(this.savedHighScore);
      this.hud.setScreen("title", this.stats);
    }
    clearEntities() {
      for (const bot of this.bots) {
        bot.sprite.destroy();
      }
      this.bots = [];
      for (const fl of this.floatingLabels) {
        fl.textObj.destroy();
      }
      this.floatingLabels = [];
      this.damages = [];
      this.rays = [];
      this.pulses = [];
      this.sparks = [];
    }
    resetRunState() {
      this.clearEntities();
      this.simTime = 0;
      this.scrollOffset = 0;
      this.activeTool = "excision";
      this.spawnTimer = 0.7;
      this.pulseSpawnTimer = 0.2;
      this.alarmJitterTimer = 0;
      this.paused = false;
      this.stats = {
        score: 0,
        highScore: this.savedHighScore,
        integrity: GAME_CONFIG.initialIntegrity,
        displayIntegrity: GAME_CONFIG.initialIntegrity,
        cycle: 1,
        cycleTimeLeft: GAME_CONFIG.cycleDurationBase,
        cycleDuration: GAME_CONFIG.cycleDurationBase,
        repairedCount: 0,
        mutationsCount: 0,
        streak: 0,
        bestStreak: 0
      };
      this.hazards = {
        alarmTimer: 0,
        alarmCooldown: 14,
        flarePhase: "none",
        flareTimer: 0,
        flareIntensity: 0,
        shieldActive: false,
        shieldTimer: 0,
        heat: 10,
        overheated: false,
        ventCooldown: 0,
        nextHazardCooldown: 11
      };
    }
    handleResize(gameSize) {
      this.layout(gameSize.width, gameSize.height);
    }
    layout(w, h) {
      this.viewW = Math.max(320, w);
      this.viewH = Math.max(240, h);
      if (this.bgTile) {
        this.bgTile.setSize(this.viewW, this.viewH);
        const scaleY = this.viewH / 1024;
        this.bgTile.setTileScale(scaleY, scaleY);
      }
      this.helixY = this.viewH * 0.49;
      this.helixAmp = import_phaser.default.Math.Clamp(this.viewH * 0.145, 48, 110);
      this.helixFreq = 0.0115 * (1280 / Math.max(640, this.viewW));
      this.gateX = import_phaser.default.Math.Clamp(this.viewW * 0.125, 72, 180);
      this.dockX = this.viewW * 0.32;
      this.dockY = this.viewH - 70;
      if (this.gateSprite) {
        const targetGateH = Math.min(this.viewH * 0.62, this.helixAmp * 3.3);
        const s = targetGateH / 512;
        this.gateSprite.setPosition(this.gateX, this.helixY);
        this.gateSprite.setScale(s);
      }
      this.padCursorX = import_phaser.default.Math.Clamp(this.padCursorX, this.gateX + 40, this.viewW - 40);
      this.padCursorY = import_phaser.default.Math.Clamp(this.padCursorY, 80, this.viewH - 90);
    }
    // Public API called by UI & window.game
    startGame() {
      this.audio.unlockAndStartBgm();
      this.audio.playSelect();
      this.resetRunState();
      this.screen = "playing";
      this.hud.setScreen("playing", this.stats);
      this.hud.hideAlert();
      this.hud.updateHud(this.stats, this.activeTool, this.hazards);
      this.spawnDamage("dimer", this.viewW * 0.78);
    }
    selectTool(tool) {
      if (this.screen !== "playing") return;
      this.audio.unlockAndStartBgm();
      this.activeTool = tool;
      this.audio.playSelect();
      this.hud.updateHud(this.stats, this.activeTool, this.hazards);
    }
    triggerShield() {
      if (this.screen !== "playing") return;
      this.audio.unlockAndStartBgm();
      if (this.hazards.shieldActive) return;
      this.hazards.shieldActive = true;
      this.hazards.shieldTimer = GAME_CONFIG.shieldDuration;
      this.audio.playShield();
      if (this.hazards.flarePhase === "active" || this.hazards.flarePhase === "warning") {
        const wasActive = this.hazards.flarePhase === "active";
        this.hazards.flarePhase = "none";
        this.hazards.flareTimer = 0;
        const bonus = GAME_CONFIG.flareBlockScore;
        this.stats.score += bonus;
        this.stats.highScore = Math.max(this.stats.highScore, this.stats.score);
        this.spawnFloatingText(
          this.viewW * 0.5,
          this.helixY - this.helixAmp - 30,
          wasActive ? `SOLAR FLARE SHIELDED! +${bonus}` : `PREEMPTIVE SHIELD! +${bonus}`,
          "#38e2ff"
        );
        this.hud.showAlert("SOLAR FLARE DEFLECTED!", "success", 1800);
        this.emitBurst(this.viewW * 0.5, this.helixY, 3728127, 22);
      } else {
        this.spawnFloatingText(this.viewW * 0.5, this.helixY - this.helixAmp - 24, "CORE SHIELD ONLINE", "#38e2ff");
      }
      this.hud.updateHud(this.stats, this.activeTool, this.hazards);
    }
    tapThermalVent() {
      if (this.screen !== "playing") return;
      this.audio.unlockAndStartBgm();
      const wasOverheated = this.hazards.overheated;
      this.hazards.heat = Math.max(0, this.hazards.heat - GAME_CONFIG.ventTapCoolAmount);
      this.audio.playVent(this.hazards.heat / 100);
      for (let i = 0; i < 14; i++) {
        this.sparks.push({
          x: this.viewW - 110 + import_phaser.default.Math.Between(-35, 35),
          y: this.viewH - 75,
          vx: import_phaser.default.Math.Between(-140, 60),
          vy: import_phaser.default.Math.Between(-280, -110),
          life: 0.45 + Math.random() * 0.25,
          maxLife: 0.7,
          size: 4 + Math.random() * 5,
          color: 8319999
        });
      }
      if (wasOverheated && this.hazards.heat <= GAME_CONFIG.overheatRecoverThreshold) {
        this.hazards.overheated = false;
        this.stats.score += GAME_CONFIG.coolantBonusScore;
        this.stats.highScore = Math.max(this.stats.highScore, this.stats.score);
        this.spawnFloatingText(
          this.viewW * 0.68,
          this.helixY + this.helixAmp + 28,
          `CORE COOLED! +${GAME_CONFIG.coolantBonusScore}`,
          "#7ef3ff"
        );
        this.hud.showAlert("THERMAL CORE STABILIZED", "success", 1600);
      }
      this.hud.updateHud(this.stats, this.activeTool, this.hazards);
    }
    triggerHazardForTest(kind) {
      if (this.screen !== "playing") return;
      if (kind === "alarm") this.triggerCellularAlarm();
      if (kind === "flare") this.triggerSolarFlare();
      if (kind === "heat") this.triggerThermalSurge();
    }
    pause() {
      this.paused = true;
    }
    resume() {
      this.paused = false;
    }
    sim(seconds) {
      const dt = 1 / 60;
      const steps = Math.max(1, Math.round(seconds / dt));
      for (let i = 0; i < steps; i++) {
        this.stepSimulation(dt);
      }
      this.renderScene();
      this.hud.updateHud(this.stats, this.activeTool, this.hazards);
    }
    getStateSnapshot() {
      return {
        screen: this.screen,
        score: Math.floor(this.stats.score),
        highScore: Math.floor(this.stats.highScore),
        lives: Math.ceil(this.stats.integrity / 20),
        integrity: Math.round(this.stats.integrity),
        cycle: this.stats.cycle,
        cycleTimeLeft: Math.round(this.stats.cycleTimeLeft * 10) / 10,
        activeTool: this.activeTool,
        repairedCount: this.stats.repairedCount,
        mutationsCount: this.stats.mutationsCount,
        heat: Math.round(this.hazards.heat),
        overheated: this.hazards.overheated,
        flarePhase: this.hazards.flarePhase,
        alarmActive: this.hazards.alarmTimer > 0,
        activeDamageCount: this.damages.filter((d) => !d.repaired && !d.missed).length,
        player: {
          x: Math.round(this.padActive ? this.padCursorX : this.dockX),
          y: Math.round(this.padActive ? this.padCursorY : this.dockY),
          activeTool: this.activeTool
        }
      };
    }
    // Input handlers
    handleKeyDown(event) {
      if (this.screen === "title" && (event.code === "Space" || event.code === "Enter")) {
        event.preventDefault();
        this.startGame();
        return;
      }
      if (this.screen === "gameover" && (event.code === "Space" || event.code === "Enter")) {
        event.preventDefault();
        this.startGame();
        return;
      }
      if (this.screen !== "playing") return;
      if (event.key === "1") this.selectTool("excision");
      else if (event.key === "2") this.selectTool("plasma");
      else if (event.key === "3") this.selectTool("ligase");
      else if (event.code === "Space") {
        event.preventDefault();
        this.triggerShield();
      } else if (event.key === "v" || event.key === "V" || event.key === "e" || event.key === "E") {
        this.tapThermalVent();
      }
    }
    handlePointerDown(pointer) {
      if (this.screen !== "playing") return;
      this.audio.unlockAndStartBgm();
      this.tryDispatchAt(pointer.x, pointer.y, pointer.wasTouch);
    }
    tryDispatchAt(px, py, isTouch) {
      if (py < 68 || py > this.viewH - 76) return;
      const hitRadius = isTouch ? 76 : 62;
      let best = null;
      let bestDist = hitRadius;
      for (const d of this.damages) {
        if (d.repaired || d.missed || d.assignedBotId !== null) continue;
        const dy = this.getDamageWorldY(d);
        const dist = import_phaser.default.Math.Distance.Between(px, py, d.x, dy);
        if (dist < bestDist) {
          bestDist = dist;
          best = d;
        }
      }
      if (!best) return;
      const toolCfg = TOOLS[this.activeTool];
      const duration = best.kind === "dimer" ? toolCfg.dimerDuration : toolCfg.breakDuration;
      if (duration <= 0) {
        this.audio.playWrongTool();
        this.spawnFloatingText(best.x, this.getDamageWorldY(best) - 28, "USE LIGASE [3]!", "#ff6b35");
        this.emitBurst(best.x, this.getDamageWorldY(best), 16739125, 8);
        return;
      }
      const botId = this.nextEntityId++;
      best.assignedBotId = botId;
      best.duration = duration;
      const toolIdx = TOOL_ORDER.indexOf(this.activeTool);
      const startX = this.viewW * (0.16 + toolIdx * 0.12);
      const startY = this.viewH - 76;
      const sprite = this.add.sprite(startX, startY, toolCfg.spriteKey);
      sprite.setDepth(22);
      const targetSize = this.activeTool === "plasma" ? 54 : 52;
      sprite.setScale(targetSize / 256);
      const bot = {
        id: botId,
        tool: this.activeTool,
        targetDamageId: best.id,
        x: startX,
        y: startY,
        startX,
        startY,
        state: "flying",
        flightT: 0,
        workTimer: 0,
        sprite,
        trail: []
      };
      this.bots.push(bot);
      this.audio.playDispatch(toolIdx);
      this.hazards.heat = Math.min(100, this.hazards.heat + toolCfg.heatCost);
      if (this.hazards.heat >= GAME_CONFIG.overheatThreshold && !this.hazards.overheated) {
        this.hazards.overheated = true;
        this.hud.showAlert("CORE OVERHEAT! TAP THERMAL VENT!", "heat", 3200);
        this.audio.playAlarm();
      }
      this.hud.updateHud(this.stats, this.activeTool, this.hazards);
    }
    pollGamepad(dt) {
      const pads = navigator.getGamepads?.();
      if (!pads) return;
      const pad = pads[0];
      if (!pad) return;
      const ax = Math.abs(pad.axes[0] ?? 0) > 0.18 ? pad.axes[0] : 0;
      const ay = Math.abs(pad.axes[1] ?? 0) > 0.18 ? pad.axes[1] : 0;
      if (ax !== 0 || ay !== 0) {
        this.padActive = true;
        this.padCursorX = import_phaser.default.Math.Clamp(this.padCursorX + ax * 540 * dt, this.gateX + 20, this.viewW - 30);
        this.padCursorY = import_phaser.default.Math.Clamp(this.padCursorY + ay * 420 * dt, 76, this.viewH - 86);
      }
      const pressed = (idx) => {
        const now = Boolean(pad.buttons[idx]?.pressed);
        const prev = Boolean(this.padPrevButtons[idx]);
        this.padPrevButtons[idx] = now;
        return now && !prev;
      };
      if (this.screen === "title" || this.screen === "gameover") {
        if (pressed(0) || pressed(9)) this.startGame();
        return;
      }
      if (pressed(0)) this.tryDispatchAt(this.padCursorX, this.padCursorY, true);
      if (pressed(4)) {
        const idx = (TOOL_ORDER.indexOf(this.activeTool) + TOOL_ORDER.length - 1) % TOOL_ORDER.length;
        this.selectTool(TOOL_ORDER[idx]);
      }
      if (pressed(5)) {
        const idx = (TOOL_ORDER.indexOf(this.activeTool) + 1) % TOOL_ORDER.length;
        this.selectTool(TOOL_ORDER[idx]);
      }
      if (pressed(2) || pressed(6) || pressed(7)) this.triggerShield();
      if (pressed(1)) this.tapThermalVent();
    }
    update(_time, delta) {
      if (this.paused) return;
      const dt = Math.min(delta / 1e3, 0.05);
      this.pollGamepad(dt);
      this.stepSimulation(dt);
      this.renderScene();
      this.hudSyncAcc += dt;
      if (this.screen === "playing" && this.hudSyncAcc >= 0.05) {
        this.hudSyncAcc = 0;
        this.hud.updateHud(this.stats, this.activeTool, this.hazards);
      }
    }
    getCurrentScrollSpeed() {
      const scaleFactor = this.viewW / 1280;
      const base = Math.min(
        GAME_CONFIG.maxScrollSpeed,
        GAME_CONFIG.baseScrollSpeed + (this.stats.cycle - 1) * 18
      );
      return base * Math.max(0.65, scaleFactor);
    }
    stepSimulation(dt) {
      this.simTime += dt;
      const scrollSpeed = this.screen === "playing" ? this.getCurrentScrollSpeed() : 75;
      this.scrollOffset += scrollSpeed * dt;
      if (this.bgTile) {
        this.bgTile.tilePositionX += scrollSpeed * 0.28 * dt;
      }
      this.pulseSpawnTimer -= dt;
      if (this.pulseSpawnTimer <= 0) {
        this.pulseSpawnTimer = 0.32 + Math.random() * 0.35;
        this.pulses.push({
          x: this.viewW + 20,
          strand: Math.random() < 0.5 ? 0 : 1,
          speed: scrollSpeed * (1.8 + Math.random() * 0.8),
          color: Math.random() < 0.5 ? 3728127 : 16727480
        });
      }
      for (let i = this.pulses.length - 1; i >= 0; i--) {
        this.pulses[i].x -= this.pulses[i].speed * dt;
        if (this.pulses[i].x < -30) this.pulses.splice(i, 1);
      }
      this.updateSparks(dt);
      this.updateFloatingLabels(dt);
      this.updateRays(dt);
      if (this.screen !== "playing") return;
      const diff = this.stats.integrity - this.stats.displayIntegrity;
      this.stats.displayIntegrity += diff * Math.min(1, dt * 8.5);
      this.stats.cycleTimeLeft -= dt;
      if (this.stats.cycleTimeLeft <= 0) {
        this.completeMitosisCycle();
      }
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0) {
        const interval = Math.max(1.15, 2.55 - (this.stats.cycle - 1) * 0.22);
        this.spawnTimer = interval * (0.82 + Math.random() * 0.36);
        const breakChance = Math.min(0.48, 0.26 + (this.stats.cycle - 1) * 0.05);
        const kind = Math.random() < breakChance ? "break" : "dimer";
        this.spawnDamage(kind, this.viewW * (0.76 + Math.random() * 0.16));
      }
      this.updateHazards(dt);
      for (let i = this.damages.length - 1; i >= 0; i--) {
        const d = this.damages[i];
        d.x -= scrollSpeed * dt;
        d.pulseTimer += dt;
        if (!d.repaired && !d.missed && d.x <= this.gateX + 18) {
          d.missed = true;
          this.onDamageBreachedGate(d);
        }
        if (d.repaired || d.missed) {
          if (d.x < -80 || d.repaired) {
            this.damages.splice(i, 1);
          }
        }
      }
      this.updateBots(dt);
    }
    spawnDamage(kind, targetX) {
      const phase = (targetX + this.scrollOffset) * this.helixFreq;
      const strandSign = kind === "dimer" ? 0 : Math.random() < 0.5 ? 1 : -1;
      const yOffset = strandSign === 0 ? 0 : Math.sin(phase) * this.helixAmp * 0.65 * strandSign;
      const node = {
        id: this.nextEntityId++,
        kind,
        x: targetX,
        yOffset,
        phaseOffset: Math.random() * Math.PI * 2,
        assignedBotId: null,
        progress: 0,
        duration: 1.2,
        repaired: false,
        missed: false,
        pulseTimer: 0,
        warningFlash: 0
      };
      this.damages.push(node);
      const targetY = this.getDamageWorldY(node);
      this.rays.push({
        kind,
        startX: targetX + (kind === "dimer" ? 120 : -90),
        startY: -20,
        targetX,
        targetY,
        life: 0.42,
        maxLife: 0.42
      });
      this.emitBurst(targetX, targetY, kind === "dimer" ? 16758832 : 16726876, 10);
    }
    getDamageWorldY(d) {
      const wave = Math.sin((d.x + this.scrollOffset) * this.helixFreq);
      if (d.kind === "dimer") {
        return this.helixY + wave * this.helixAmp * 0.32;
      }
      return this.helixY + wave * this.helixAmp * 0.72;
    }
    updateBots(dt) {
      const overheatSpeedMult = this.hazards.overheated ? 0.55 : 1;
      for (let i = this.bots.length - 1; i >= 0; i--) {
        const bot = this.bots[i];
        const target = this.damages.find((d) => d.id === bot.targetDamageId);
        if (bot.state === "flying") {
          if (!target || target.missed || target.repaired) {
            bot.state = "returning";
            bot.flightT = 0;
            bot.startX = bot.x;
            bot.startY = bot.y;
            continue;
          }
          bot.flightT += dt * 3.1 * overheatSpeedMult;
          const t = Math.min(1, bot.flightT);
          const ease = 1 - Math.pow(1 - t, 3);
          const tx = target.x;
          const ty = this.getDamageWorldY(target);
          const arcY = Math.sin(t * Math.PI) * -55;
          const prevX = bot.x;
          const prevY = bot.y;
          bot.x = import_phaser.default.Math.Linear(bot.startX, tx, ease);
          bot.y = import_phaser.default.Math.Linear(bot.startY, ty, ease) + arcY;
          bot.sprite.setPosition(bot.x, bot.y);
          bot.sprite.setRotation(Math.atan2(bot.y - prevY, bot.x - prevX));
          bot.trail.push({ x: bot.x, y: bot.y });
          if (bot.trail.length > 10) bot.trail.shift();
          if (t >= 1) {
            bot.state = "working";
            bot.workTimer = 0;
          }
        } else if (bot.state === "working") {
          if (!target || target.missed) {
            bot.state = "returning";
            bot.flightT = 0;
            bot.startX = bot.x;
            bot.startY = bot.y;
            continue;
          }
          const tx = target.x;
          const ty = this.getDamageWorldY(target);
          const orbitAngle = this.simTime * 8;
          bot.x = tx + Math.cos(orbitAngle) * 18;
          bot.y = ty + Math.sin(orbitAngle) * 14;
          bot.sprite.setPosition(bot.x, bot.y);
          bot.sprite.setRotation(Math.atan2(ty - bot.y, tx - bot.x));
          bot.workTimer += dt * overheatSpeedMult;
          target.progress = Math.min(1, bot.workTimer / Math.max(0.25, target.duration));
          if (Math.random() < 0.45) {
            this.sparks.push({
              x: tx + import_phaser.default.Math.Between(-8, 8),
              y: ty + import_phaser.default.Math.Between(-8, 8),
              vx: import_phaser.default.Math.Between(-90, 90),
              vy: import_phaser.default.Math.Between(-90, 90),
              life: 0.25,
              maxLife: 0.25,
              size: 2.5 + Math.random() * 2.5,
              color: TOOLS[bot.tool].color
            });
          }
          if (target.progress >= 1) {
            this.completeRepair(target, bot);
            bot.state = "returning";
            bot.flightT = 0;
            bot.startX = bot.x;
            bot.startY = bot.y;
          }
        } else if (bot.state === "returning") {
          bot.flightT += dt * 2.4;
          const t = Math.min(1, bot.flightT);
          bot.x = import_phaser.default.Math.Linear(bot.startX, this.dockX, t);
          bot.y = import_phaser.default.Math.Linear(bot.startY, this.viewH + 40, t * t);
          bot.sprite.setPosition(bot.x, bot.y);
          bot.sprite.setAlpha(1 - t);
          if (t >= 1) {
            bot.sprite.destroy();
            this.bots.splice(i, 1);
          }
        }
      }
    }
    completeRepair(target, bot) {
      target.repaired = true;
      const toolCfg = TOOLS[bot.tool];
      this.stats.repairedCount += 1;
      this.stats.streak += 1;
      this.stats.bestStreak = Math.max(this.stats.bestStreak, this.stats.streak);
      const mult = Math.min(5, 1 + Math.floor(this.stats.streak / 3));
      const basePts = target.kind === "dimer" ? GAME_CONFIG.dimerScore : GAME_CONFIG.breakScore;
      const speedBonus = bot.tool === "plasma" && target.kind === "dimer" ? 40 : 0;
      const gained = (basePts + speedBonus) * mult;
      this.stats.score += gained;
      this.stats.highScore = Math.max(this.stats.highScore, this.stats.score);
      this.stats.integrity = Math.min(100, this.stats.integrity + toolCfg.healBonus);
      this.audio.playRepairComplete(this.stats.streak, this.stats.integrity / 100);
      const wy = this.getDamageWorldY(target);
      this.emitBurst(target.x, wy, 3080092, 18);
      this.spawnFloatingText(
        target.x,
        wy - 22,
        speedBonus > 0 ? `PLASMA SNIP! +${gained}` : `PATCHED! +${gained}`,
        "#2eff9c"
      );
      if (navigator.vibrate) {
        try {
          navigator.vibrate(12);
        } catch {
        }
      }
    }
    onDamageBreachedGate(d) {
      const penalty = d.kind === "dimer" ? GAME_CONFIG.dimerMutationPenalty : GAME_CONFIG.breakMutationPenalty;
      this.stats.integrity = Math.max(0, this.stats.integrity - penalty);
      this.stats.mutationsCount += 1;
      this.stats.streak = 0;
      this.audio.playMutation();
      this.cameras.main.shake(220, 0.01);
      const wy = this.getDamageWorldY(d);
      this.emitBurst(this.gateX + 10, wy, 16726876, 22);
      this.spawnFloatingText(this.gateX + 55, wy - 20, `MUTATION! -${penalty}%`, "#ff3b5c");
      if (this.stats.integrity <= 0) {
        this.triggerGameOver();
      }
    }
    completeMitosisCycle() {
      this.stats.cycle += 1;
      this.stats.cycleDuration = GAME_CONFIG.cycleDurationBase + Math.min(18, (this.stats.cycle - 1) * 3);
      this.stats.cycleTimeLeft = this.stats.cycleDuration;
      this.stats.score += GAME_CONFIG.cycleBonusScore;
      this.stats.highScore = Math.max(this.stats.highScore, this.stats.score);
      this.stats.integrity = Math.min(100, this.stats.integrity + 14);
      this.audio.playCycleComplete();
      this.hud.showAlert(`MITOSIS CYCLE ${this.stats.cycle - 1} COMPLETE! +${GAME_CONFIG.cycleBonusScore}`, "success", 2600);
      this.emitBurst(this.gateX + 20, this.helixY, 3728127, 28);
      this.onPersistRecord(this.stats.highScore, this.stats.cycle, this.stats.repairedCount);
    }
    triggerGameOver() {
      this.screen = "gameover";
      this.stats.highScore = Math.max(this.stats.highScore, this.stats.score);
      this.savedHighScore = this.stats.highScore;
      this.onPersistRecord(this.stats.highScore, this.stats.cycle, this.stats.repairedCount);
      this.hud.hideAlert();
      this.hud.setScreen("gameover", this.stats);
    }
    updateHazards(dt) {
      if (!this.hazards.overheated) {
        this.hazards.heat = Math.max(0, this.hazards.heat - GAME_CONFIG.heatPassiveCoolRate * dt);
      } else {
        this.hazards.heat = Math.max(0, this.hazards.heat - 2 * dt);
        if (this.hazards.heat <= GAME_CONFIG.overheatRecoverThreshold) {
          this.hazards.overheated = false;
        }
      }
      if (this.hazards.shieldActive) {
        this.hazards.shieldTimer -= dt;
        if (this.hazards.shieldTimer <= 0) {
          this.hazards.shieldActive = false;
        }
      }
      if (this.hazards.alarmTimer > 0) {
        this.hazards.alarmTimer -= dt;
        this.alarmJitterTimer -= dt;
        if (this.alarmJitterTimer <= 0) {
          this.alarmJitterTimer = 1.45;
          const others = TOOL_ORDER.filter((t) => t !== this.activeTool);
          this.activeTool = others[Math.floor(Math.random() * others.length)];
        }
        if (this.hazards.alarmTimer <= 0) {
          this.hud.showAlert("TOOL CONTROLS RESTORED", "success", 1400);
        }
      }
      if (this.hazards.flarePhase === "warning") {
        this.hazards.flareTimer -= dt;
        this.hazards.flareIntensity = import_phaser.default.Math.Clamp(this.hazards.flareIntensity + dt * 0.25, 0, 0.35);
        if (this.hazards.flareTimer <= 0) {
          this.hazards.flarePhase = "active";
          this.hazards.flareTimer = 7;
          this.audio.playFlare();
          this.hud.showAlert("SOLAR FLARE! ENGAGE CORE SHIELD!", "flare", 4500);
        }
      } else if (this.hazards.flarePhase === "active") {
        this.hazards.flareTimer -= dt;
        this.hazards.flareIntensity = import_phaser.default.Math.Clamp(this.hazards.flareIntensity + dt * 0.9, 0, 0.88);
        if (this.hazards.flareTimer <= 0) {
          this.hazards.flarePhase = "none";
        }
      } else {
        this.hazards.flareIntensity = Math.max(0, this.hazards.flareIntensity - dt * 2.2);
      }
      this.hazards.nextHazardCooldown -= dt;
      if (this.hazards.nextHazardCooldown <= 0) {
        const baseWait = Math.max(9.5, 16.5 - (this.stats.cycle - 1) * 1.3);
        this.hazards.nextHazardCooldown = baseWait + Math.random() * 4.5;
        const roll = Math.random();
        if (roll < 0.36 && this.hazards.alarmTimer <= 0) {
          this.triggerCellularAlarm();
        } else if (roll < 0.72 && this.hazards.flarePhase === "none") {
          this.triggerSolarFlare();
        } else {
          this.triggerThermalSurge();
        }
      }
    }
    triggerCellularAlarm() {
      this.hazards.alarmTimer = GAME_CONFIG.alarmDuration;
      this.alarmJitterTimer = 0.2;
      this.cameras.main.shake(380, 0.012);
      this.audio.playAlarm();
      this.hud.showAlert("CELLULAR ALARM! TOOLS SCRAMBLED!", "alarm", 4200);
    }
    triggerSolarFlare() {
      this.hazards.flarePhase = "warning";
      this.hazards.flareTimer = GAME_CONFIG.flareWarningDuration;
      this.audio.playFlare();
      this.hud.showAlert("SOLAR FLARE INCOMING! READY CORE SHIELD!", "flare", 2600);
    }
    triggerThermalSurge() {
      this.hazards.heat = Math.min(100, this.hazards.heat + 52);
      if (this.hazards.heat >= GAME_CONFIG.overheatThreshold) {
        this.hazards.overheated = true;
      }
      this.audio.playAlarm();
      this.hud.showAlert("THERMAL SURGE! TAP COOLING VENT!", "heat", 3200);
    }
    emitBurst(x, y, color, count) {
      for (let i = 0; i < count; i++) {
        const ang = Math.PI * 2 * i / count + Math.random() * 0.4;
        const spd = 65 + Math.random() * 175;
        this.sparks.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          life: 0.35 + Math.random() * 0.28,
          maxLife: 0.63,
          size: 2.5 + Math.random() * 3.5,
          color
        });
      }
    }
    spawnFloatingText(x, y, text, color) {
      const textObj = this.add.text(x, y, text, {
        fontFamily: '"Chakra Petch", sans-serif',
        fontSize: "15px",
        fontStyle: "bold",
        color,
        stroke: "#030816",
        strokeThickness: 4
      });
      textObj.setOrigin(0.5, 0.5).setDepth(35);
      this.floatingLabels.push({
        x,
        y,
        vy: -42,
        life: 1.05,
        maxLife: 1.05,
        textObj
      });
    }
    updateSparks(dt) {
      for (let i = this.sparks.length - 1; i >= 0; i--) {
        const s = this.sparks[i];
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.vx *= 0.94;
        s.vy *= 0.94;
        s.life -= dt;
        if (s.life <= 0) this.sparks.splice(i, 1);
      }
    }
    updateFloatingLabels(dt) {
      for (let i = this.floatingLabels.length - 1; i >= 0; i--) {
        const fl = this.floatingLabels[i];
        fl.y += fl.vy * dt;
        fl.life -= dt;
        fl.textObj.setPosition(fl.x, fl.y);
        fl.textObj.setAlpha(Math.max(0, fl.life / fl.maxLife));
        if (fl.life <= 0) {
          fl.textObj.destroy();
          this.floatingLabels.splice(i, 1);
        }
      }
    }
    updateRays(dt) {
      for (let i = this.rays.length - 1; i >= 0; i--) {
        this.rays[i].life -= dt;
        if (this.rays[i].life <= 0) this.rays.splice(i, 1);
      }
    }
    // Rendering: Luminous 2D Neon Double-Helix, Damage Sites, Bots, Rays, Shields, and Hazard Overlays
    renderScene() {
      this.helixGfx.clear();
      this.fxGfx.clear();
      this.overlayGfx.clear();
      this.reticleGfx.clear();
      this.drawHelix();
      this.drawGateScanner();
      this.drawDamageNodes();
      this.drawBotTrails();
      this.drawRaysAndSparks();
      this.drawHazardOverlays();
      this.drawGamepadReticle();
    }
    drawHelix() {
      const startX = this.gateX - 18;
      const endX = this.viewW + 24;
      const step = 14;
      const rungSpacing = 38;
      const firstRungWorld = Math.floor((startX + this.scrollOffset) / rungSpacing) * rungSpacing;
      for (let wx = firstRungWorld; wx < endX + this.scrollOffset; wx += rungSpacing) {
        const sx = wx - this.scrollOffset;
        if (sx < startX || sx > endX) continue;
        const nearBreak = this.damages.some(
          (d) => d.kind === "break" && !d.repaired && Math.abs(d.x - sx) < 30
        );
        if (nearBreak) continue;
        const phase = wx * this.helixFreq;
        const y1 = this.helixY + Math.sin(phase) * this.helixAmp;
        const y2 = this.helixY - Math.sin(phase) * this.helixAmp;
        const depthAlpha = 0.25 + 0.45 * Math.abs(Math.sin(phase));
        const rungColor = Math.floor(wx / rungSpacing) % 2 === 0 ? 2541311 : 4587454;
        this.helixGfx.lineStyle(3, rungColor, depthAlpha * 0.45);
        this.helixGfx.beginPath();
        this.helixGfx.moveTo(sx, y1);
        this.helixGfx.lineTo(sx, y2);
        this.helixGfx.strokePath();
        const midY = (y1 + y2) * 0.5;
        this.helixGfx.fillStyle(rungColor, depthAlpha * 0.85);
        this.helixGfx.fillCircle(sx, midY, 2.5);
      }
      const drawStrand = (sign, outerColor, coreColor) => {
        for (const pass of [
          { width: 12, color: outerColor, alpha: 0.16 },
          { width: 6, color: outerColor, alpha: 0.45 },
          { width: 2.6, color: coreColor, alpha: 0.95 }
        ]) {
          this.helixGfx.lineStyle(pass.width, pass.color, pass.alpha);
          let drawing = false;
          for (let sx = startX; sx <= endX; sx += step) {
            const nearBreak = this.damages.some(
              (d) => d.kind === "break" && !d.repaired && Math.abs(d.x - sx) < 26
            );
            if (nearBreak) {
              if (drawing) {
                this.helixGfx.strokePath();
                drawing = false;
              }
              continue;
            }
            const phase = (sx + this.scrollOffset) * this.helixFreq;
            const sy = this.helixY + Math.sin(phase) * this.helixAmp * sign;
            if (!drawing) {
              this.helixGfx.beginPath();
              this.helixGfx.moveTo(sx, sy);
              drawing = true;
            } else {
              this.helixGfx.lineTo(sx, sy);
            }
          }
          if (drawing) this.helixGfx.strokePath();
        }
      };
      drawStrand(1, 1489151, 11073023);
      drawStrand(-1, 14168831, 16759536);
      for (const p of this.pulses) {
        if (p.x < startX || p.x > endX) continue;
        const phase = (p.x + this.scrollOffset) * this.helixFreq;
        const sign = p.strand === 0 ? 1 : -1;
        const py = this.helixY + Math.sin(phase) * this.helixAmp * sign;
        this.helixGfx.fillStyle(p.color, 0.25);
        this.helixGfx.fillCircle(p.x, py, 11);
        this.helixGfx.fillStyle(16777215, 0.9);
        this.helixGfx.fillCircle(p.x, py, 4);
      }
    }
    drawGateScanner() {
      const topY = this.helixY - this.helixAmp * 1.45;
      const botY = this.helixY + this.helixAmp * 1.45;
      const dangerClose = this.damages.some(
        (d) => !d.repaired && !d.missed && d.x - this.gateX < 180
      );
      const beamColor = dangerClose ? 16726876 : 3728127;
      const beamAlpha = dangerClose ? 0.35 + 0.2 * Math.sin(this.simTime * 16) : 0.22;
      this.fxGfx.lineStyle(10, beamColor, beamAlpha * 0.45);
      this.fxGfx.beginPath();
      this.fxGfx.moveTo(this.gateX + 12, topY);
      this.fxGfx.lineTo(this.gateX + 12, botY);
      this.fxGfx.strokePath();
      this.fxGfx.lineStyle(2.5, beamColor, 0.85);
      this.fxGfx.beginPath();
      this.fxGfx.moveTo(this.gateX + 12, topY);
      this.fxGfx.lineTo(this.gateX + 12, botY);
      this.fxGfx.strokePath();
    }
    drawDamageNodes() {
      for (const d of this.damages) {
        if (d.repaired || d.missed) continue;
        const wy = this.getDamageWorldY(d);
        const pulse = 0.5 + 0.5 * Math.sin(d.pulseTimer * 7);
        if (d.kind === "dimer") {
          const r = 24 + pulse * 5;
          this.fxGfx.fillStyle(16758832, 0.16 + pulse * 0.12);
          this.fxGfx.fillCircle(d.x, wy, r + 6);
          this.fxGfx.lineStyle(4, 16727480, 0.92);
          this.fxGfx.beginPath();
          this.fxGfx.moveTo(d.x - 16, wy - 12);
          this.fxGfx.lineTo(d.x - 4, wy + 8);
          this.fxGfx.lineTo(d.x + 8, wy - 10);
          this.fxGfx.lineTo(d.x + 18, wy + 10);
          this.fxGfx.strokePath();
          this.fxGfx.lineStyle(2, 16765286, 0.88);
          this.fxGfx.beginPath();
          this.fxGfx.moveTo(d.x, wy - r);
          this.fxGfx.lineTo(d.x + r, wy);
          this.fxGfx.lineTo(d.x, wy + r);
          this.fxGfx.lineTo(d.x - r, wy);
          this.fxGfx.closePath();
          this.fxGfx.strokePath();
        } else {
          const r = 28 + pulse * 5;
          this.fxGfx.fillStyle(16726876, 0.18 + pulse * 0.14);
          this.fxGfx.fillCircle(d.x, wy, r + 5);
          this.fxGfx.lineStyle(2.5, 16751536, 0.95);
          this.fxGfx.beginPath();
          this.fxGfx.moveTo(d.x - 22, wy - 6);
          this.fxGfx.lineTo(d.x - 7, wy + (Math.sin(this.simTime * 42 + d.id) * 9 | 0));
          this.fxGfx.lineTo(d.x + 8, wy - (Math.cos(this.simTime * 38 + d.id) * 9 | 0));
          this.fxGfx.lineTo(d.x + 22, wy + 6);
          this.fxGfx.strokePath();
          this.fxGfx.lineStyle(2.5, 16726876, 0.92);
          this.fxGfx.strokeCircle(d.x, wy, r);
        }
        if (d.assignedBotId !== null) {
          const arcR = 34;
          this.fxGfx.lineStyle(4.5, 3080092, 0.95);
          this.fxGfx.beginPath();
          this.fxGfx.arc(
            d.x,
            wy,
            arcR,
            -Math.PI / 2,
            -Math.PI / 2 + Math.PI * 2 * Math.max(0.06, d.progress),
            false
          );
          this.fxGfx.strokePath();
        }
      }
    }
    drawBotTrails() {
      for (const bot of this.bots) {
        if (bot.trail.length < 2) continue;
        const color = TOOLS[bot.tool].color;
        for (let i = 1; i < bot.trail.length; i++) {
          const alpha = i / bot.trail.length * 0.55;
          this.fxGfx.lineStyle(3.5 * (i / bot.trail.length), color, alpha);
          this.fxGfx.beginPath();
          this.fxGfx.moveTo(bot.trail[i - 1].x, bot.trail[i - 1].y);
          this.fxGfx.lineTo(bot.trail[i].x, bot.trail[i].y);
          this.fxGfx.strokePath();
        }
      }
    }
    drawRaysAndSparks() {
      for (const r of this.rays) {
        const a = Math.max(0, r.life / r.maxLife);
        const col = r.kind === "dimer" ? 14247679 : 16726876;
        this.fxGfx.lineStyle(10 * a, col, a * 0.35);
        this.fxGfx.beginPath();
        this.fxGfx.moveTo(r.startX, r.startY);
        this.fxGfx.lineTo(r.targetX, r.targetY);
        this.fxGfx.strokePath();
        this.fxGfx.lineStyle(3 * a, 16777215, a * 0.9);
        this.fxGfx.beginPath();
        this.fxGfx.moveTo(r.startX, r.startY);
        this.fxGfx.lineTo(r.targetX, r.targetY);
        this.fxGfx.strokePath();
      }
      for (const s of this.sparks) {
        const a = Math.max(0, s.life / s.maxLife);
        this.fxGfx.fillStyle(s.color, a);
        this.fxGfx.fillCircle(s.x, s.y, s.size * a);
      }
    }
    drawHazardOverlays() {
      if (this.hazards.shieldActive) {
        const shieldAlpha = Math.min(0.45, this.hazards.shieldTimer * 0.45);
        this.overlayGfx.lineStyle(4, 3728127, shieldAlpha * 1.9);
        this.overlayGfx.strokeRoundedRect(
          this.gateX + 26,
          this.helixY - this.helixAmp * 1.48,
          this.viewW - this.gateX - 54,
          this.helixAmp * 2.96,
          28
        );
        this.overlayGfx.fillStyle(3728127, shieldAlpha * 0.24);
        this.overlayGfx.fillRoundedRect(
          this.gateX + 26,
          this.helixY - this.helixAmp * 1.48,
          this.viewW - this.gateX - 54,
          this.helixAmp * 2.96,
          28
        );
      }
      if (this.hazards.flareIntensity > 0.01) {
        this.overlayGfx.fillStyle(16774604, this.hazards.flareIntensity);
        this.overlayGfx.fillRect(0, 0, this.viewW, this.viewH);
      }
      if (this.hazards.alarmTimer > 0) {
        const a = 0.16 + 0.14 * Math.sin(this.simTime * 18);
        this.overlayGfx.lineStyle(18, 16722773, a);
        this.overlayGfx.strokeRect(9, 9, this.viewW - 18, this.viewH - 18);
      }
    }
    drawGamepadReticle() {
      if (!this.padActive || this.screen !== "playing") return;
      const col = TOOLS[this.activeTool].color;
      this.reticleGfx.lineStyle(2, col, 0.9);
      this.reticleGfx.strokeCircle(this.padCursorX, this.padCursorY, 20);
      this.reticleGfx.beginPath();
      this.reticleGfx.moveTo(this.padCursorX - 28, this.padCursorY);
      this.reticleGfx.lineTo(this.padCursorX - 12, this.padCursorY);
      this.reticleGfx.moveTo(this.padCursorX + 12, this.padCursorY);
      this.reticleGfx.lineTo(this.padCursorX + 28, this.padCursorY);
      this.reticleGfx.moveTo(this.padCursorX, this.padCursorY - 28);
      this.reticleGfx.lineTo(this.padCursorX, this.padCursorY - 12);
      this.reticleGfx.moveTo(this.padCursorX, this.padCursorY + 12);
      this.reticleGfx.lineTo(this.padCursorX, this.padCursorY + 28);
      this.reticleGfx.strokePath();
    }
  };

  // src/ui.ts
  var HudController = class {
    constructor(callbacks) {
      this.callbacks = callbacks;
      this.hudOverlay = document.getElementById("hud-overlay");
      this.titleOverlay = document.getElementById("title-overlay");
      this.gameoverOverlay = document.getElementById("gameover-overlay");
      this.integrityVal = document.getElementById("hud-integrity-val");
      this.integrityBar = document.getElementById("hud-integrity-bar");
      this.cycleLabel = document.getElementById("hud-cycle-label");
      this.mitosisTimer = document.getElementById("hud-mitosis-timer");
      this.mitosisBar = document.getElementById("hud-mitosis-bar");
      this.scoreVal = document.getElementById("hud-score-val");
      this.streakVal = document.getElementById("hud-streak-val");
      this.muteBtn = document.getElementById("btn-mute");
      this.alertBanner = document.getElementById("alert-banner");
      this.toolDock = document.getElementById("tool-dock");
      this.toolButtons = Array.from(document.querySelectorAll(".tool-btn"));
      this.shieldBtn = document.getElementById("btn-shield");
      this.shieldStatus = document.getElementById("shield-status");
      this.ventBtn = document.getElementById("btn-vent");
      this.heatBarFill = document.getElementById("heat-bar-fill");
      this.startBtn = document.getElementById("btn-start");
      this.restartBtn = document.getElementById("btn-restart");
      this.titleBest = document.getElementById("title-best");
      this.titleHint = document.getElementById("title-control-hint");
      this.goScore = document.getElementById("go-score");
      this.goBest = document.getElementById("go-best");
      this.goRepaired = document.getElementById("go-repaired");
      this.goCycles = document.getElementById("go-cycles");
      this.applyDeviceCopy();
      this.bindEvents();
    }
    callbacks;
    hudOverlay;
    titleOverlay;
    gameoverOverlay;
    integrityVal;
    integrityBar;
    cycleLabel;
    mitosisTimer;
    mitosisBar;
    scoreVal;
    streakVal;
    muteBtn;
    alertBanner;
    toolDock;
    toolButtons;
    shieldBtn;
    shieldStatus;
    ventBtn;
    heatBarFill;
    startBtn;
    restartBtn;
    titleBest;
    titleHint;
    goScore;
    goBest;
    goRepaired;
    goCycles;
    healPulseTimeout = null;
    alertTimeout = null;
    lastIntegrity = 100;
    applyDeviceCopy() {
      const isCoarse = window.matchMedia?.("(pointer: coarse)").matches;
      if (isCoarse) {
        this.titleHint.textContent = "Tap damage sites to dispatch bots \u2022 Tap tools below \u2022 Tap Core Shield on flares \u2022 Tap Thermal Vent to cool";
      }
    }
    bindEvents() {
      this.startBtn.addEventListener("click", () => {
        if (this.startBtn.disabled) return;
        this.callbacks.onStart();
      });
      this.restartBtn.addEventListener("click", () => {
        this.callbacks.onRestart();
      });
      for (const btn of this.toolButtons) {
        btn.addEventListener("click", (e) => {
          e.stopPropagation();
          const tool = btn.dataset.tool;
          if (tool) this.callbacks.onSelectTool(tool);
        });
      }
      this.shieldBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        this.callbacks.onShield();
      });
      this.ventBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        this.callbacks.onVent();
      });
      this.muteBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        const muted = this.callbacks.onToggleMute();
        this.setMuted(muted);
      });
    }
    setReady(highScore) {
      this.startBtn.disabled = false;
      this.startBtn.textContent = "LAUNCH CREW";
      this.titleBest.textContent = highScore > 0 ? `BEST SCORE: ${highScore.toLocaleString()}` : "";
    }
    setMuted(muted) {
      this.muteBtn.textContent = muted ? "MUTED" : "SFX ON";
    }
    setScreen(screen, stats) {
      this.titleOverlay.classList.toggle("hidden", screen !== "title");
      this.hudOverlay.classList.toggle("hidden", screen !== "playing");
      this.gameoverOverlay.classList.toggle("hidden", screen !== "gameover");
      if (screen === "gameover" && stats) {
        this.goScore.textContent = Math.floor(stats.score).toLocaleString();
        this.goBest.textContent = Math.floor(stats.highScore).toLocaleString();
        this.goRepaired.textContent = String(stats.repairedCount);
        this.goCycles.textContent = `${stats.cycle} / ${stats.mutationsCount}`;
      }
      if (screen === "title" && stats && stats.highScore > 0) {
        this.titleBest.textContent = `BEST SCORE: ${Math.floor(stats.highScore).toLocaleString()}`;
      }
    }
    showAlert(message, kind, durationMs = 2400) {
      this.alertBanner.textContent = message;
      this.alertBanner.className = `visible ${kind}`;
      if (this.alertTimeout !== null) {
        window.clearTimeout(this.alertTimeout);
        this.alertTimeout = null;
      }
      if (durationMs > 0) {
        this.alertTimeout = window.setTimeout(() => {
          this.alertBanner.classList.remove("visible");
          this.alertTimeout = null;
        }, durationMs);
      }
    }
    hideAlert() {
      this.alertBanner.classList.remove("visible");
    }
    pulseIntegrityHeal() {
      this.integrityBar.classList.add("pulse-heal");
      if (this.healPulseTimeout !== null) {
        window.clearTimeout(this.healPulseTimeout);
      }
      this.healPulseTimeout = window.setTimeout(() => {
        this.integrityBar.classList.remove("pulse-heal");
        this.healPulseTimeout = null;
      }, 260);
    }
    updateHud(stats, activeTool, hazards) {
      const pct = Math.max(0, Math.min(100, stats.displayIntegrity));
      this.integrityVal.textContent = `${Math.round(pct)}%`;
      this.integrityBar.style.width = `${pct.toFixed(1)}%`;
      if (pct > this.lastIntegrity + 0.4) {
        this.pulseIntegrityHeal();
      }
      this.lastIntegrity = pct;
      if (pct > 60) {
        this.integrityBar.style.background = "linear-gradient(90deg, #18c8ff, #2eff9c)";
      } else if (pct > 30) {
        this.integrityBar.style.background = "linear-gradient(90deg, #ff9900, #ffe047)";
      } else {
        this.integrityBar.style.background = "linear-gradient(90deg, #ff2442, #ff6b35)";
      }
      const secs = Math.max(0, Math.ceil(stats.cycleTimeLeft));
      const m = Math.floor(secs / 60);
      const s = secs % 60;
      this.cycleLabel.textContent = `CYCLE ${stats.cycle}`;
      this.mitosisTimer.textContent = `${m}:${s < 10 ? "0" : ""}${s}`;
      const cyclePct = Math.max(0, Math.min(100, (1 - stats.cycleTimeLeft / Math.max(1, stats.cycleDuration)) * 100));
      this.mitosisBar.style.width = `${cyclePct.toFixed(1)}%`;
      this.scoreVal.textContent = Math.floor(stats.score).toLocaleString();
      if (stats.streak >= 2) {
        this.streakVal.textContent = `x${Math.min(5, 1 + Math.floor(stats.streak / 3))} STREAK (${stats.streak})`;
      } else {
        this.streakVal.textContent = `${stats.repairedCount} PATCHED`;
      }
      this.toolDock.classList.toggle("scrambled", hazards.alarmTimer > 0);
      for (const btn of this.toolButtons) {
        btn.classList.toggle("active", btn.dataset.tool === activeTool);
      }
      const flareUrgent = hazards.flarePhase === "warning" || hazards.flarePhase === "active";
      this.shieldBtn.classList.toggle("shield-urgent", flareUrgent && !hazards.shieldActive);
      this.shieldBtn.classList.toggle("shield-active", hazards.shieldActive);
      if (hazards.shieldActive) {
        this.shieldStatus.textContent = "SHIELD ACTIVE";
      } else if (flareUrgent) {
        this.shieldStatus.textContent = "ACTIVATE NOW!";
      } else {
        this.shieldStatus.textContent = "Blocks Solar Flares";
      }
      const heatPct = Math.max(0, Math.min(100, hazards.heat));
      this.heatBarFill.style.width = `${heatPct.toFixed(1)}%`;
      this.ventBtn.classList.toggle("vent-urgent", hazards.overheated || heatPct >= 70);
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
  async function bootstrap() {
    if (document.fonts?.ready) {
      await Promise.race([
        document.fonts.ready,
        new Promise((resolve) => setTimeout(resolve, 600))
      ]);
    }
    const rawSave = await loadState("helix_pit_crew_records", DEFAULT_SAVE);
    const saveRecord = {
      schemaVersion: 1,
      highScore: Number.isFinite(rawSave?.highScore) ? Math.max(0, Number(rawSave.highScore)) : 0,
      bestCycle: Number.isFinite(rawSave?.bestCycle) ? Math.max(1, Number(rawSave.bestCycle)) : 1,
      totalRepairs: Number.isFinite(rawSave?.totalRepairs) ? Math.max(0, Number(rawSave.totalRepairs)) : 0
    };
    const audio = new AudioController();
    void audio.preload();
    const scene = new HelixScene();
    const hud = new HudController({
      onStart: () => scene.startGame(),
      onRestart: () => scene.startGame(),
      onSelectTool: (tool) => scene.selectTool(tool),
      onShield: () => scene.triggerShield(),
      onVent: () => scene.tapThermalVent(),
      onToggleMute: () => audio.toggleMute()
    });
    hud.setMuted(audio.isMuted());
    const persistRecord = (score, cycle, repairs) => {
      saveRecord.highScore = Math.max(saveRecord.highScore, Math.floor(score));
      saveRecord.bestCycle = Math.max(saveRecord.bestCycle, cycle);
      saveRecord.totalRepairs = Math.max(saveRecord.totalRepairs, repairs);
      void saveState("helix_pit_crew_records", saveRecord);
    };
    scene.configure(audio, hud, saveRecord.highScore, persistRecord);
    registerAutoSave(
      () => {
        const snap = scene.getStateSnapshot();
        saveRecord.highScore = Math.max(saveRecord.highScore, snap.highScore);
        saveRecord.bestCycle = Math.max(saveRecord.bestCycle, snap.cycle);
        return { helix_pit_crew_records: saveRecord };
      },
      { intervalMs: 12e3 }
    );
    const game = new import_phaser2.default.Game({
      type: import_phaser2.default.AUTO,
      parent: "game-container",
      width: window.innerWidth,
      height: window.innerHeight,
      backgroundColor: "#040814",
      scale: {
        mode: import_phaser2.default.Scale.RESIZE,
        autoCenter: import_phaser2.default.Scale.NO_CENTER
      },
      render: {
        antialias: true,
        mipmapFilter: "LINEAR_MIPMAP_LINEAR"
      },
      callbacks: {
        postBoot: (g) => {
          enableTileSpriteHardwareRepeat(g);
          const canvas = g.canvas;
          if (canvas) {
            canvas.addEventListener("webglcontextlost", (e) => {
              e.preventDefault();
              scene.pause();
            });
            canvas.addEventListener("webglcontextrestored", () => {
              scene.resume();
            });
          }
        }
      },
      scene: [scene]
    });
    window.game = {
      get state() {
        return scene.getStateSnapshot();
      },
      sim(seconds) {
        scene.sim(seconds);
      },
      pause() {
        scene.pause();
      },
      resume() {
        scene.resume();
      },
      startGame() {
        scene.startGame();
      },
      selectTool(tool) {
        scene.selectTool(tool);
      },
      triggerShield() {
        scene.triggerShield();
      },
      tapThermalVent() {
        scene.tapThermalVent();
      },
      triggerHazardForTest(kind) {
        scene.triggerHazardForTest(kind);
      }
    };
    void game;
  }
  void bootstrap();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLWhTd2FOTy9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uL3NyYy9tYWluLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0udHMiLCAiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpby50cyIsICIuLi9zcmMvYXVkaW9NYW5hZ2VyLnRzIiwgIi4uL3NyYy9jb25maWcudHMiLCAiLi4vc3JjL3NjZW5lcy9IZWxpeFNjZW5lLnRzIiwgIi4uL3NyYy91aS50cyJdLAogICJzb3VyY2VzQ29udGVudCI6IFsibW9kdWxlLmV4cG9ydHMgPSBnbG9iYWxUaGlzLlBoYXNlcjtcbiIsICJpbXBvcnQgUGhhc2VyIGZyb20gJ3BoYXNlcic7XG5pbXBvcnQgeyBsb2FkU3RhdGUsIHJlZ2lzdGVyQXV0b1NhdmUsIHNhdmVTdGF0ZSB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuaW1wb3J0IHsgQXVkaW9Db250cm9sbGVyIH0gZnJvbSAnLi9hdWRpb01hbmFnZXInO1xuaW1wb3J0IHsgREVGQVVMVF9TQVZFIH0gZnJvbSAnLi9jb25maWcnO1xuaW1wb3J0IHsgSGVsaXhTY2VuZSB9IGZyb20gJy4vc2NlbmVzL0hlbGl4U2NlbmUnO1xuaW1wb3J0IHsgU2F2ZURhdGEgfSBmcm9tICcuL3R5cGVzJztcbmltcG9ydCB7IEh1ZENvbnRyb2xsZXIgfSBmcm9tICcuL3VpJztcblxuZnVuY3Rpb24gZW5hYmxlVGlsZVNwcml0ZUhhcmR3YXJlUmVwZWF0KGdhbWU6IFBoYXNlci5HYW1lKTogdm9pZCB7XG4gIGNvbnN0IG5vZGVzID0gKGdhbWUucmVuZGVyZXIgYXMgYW55KT8ucmVuZGVyTm9kZXM7XG4gIGNvbnN0IHN1Ym1pdHRlciA9IG5vZGVzPy5nZXROb2RlPy4oJ1N1Ym1pdHRlclRpbGVTcHJpdGUnKTtcbiAgY29uc3QgdGV4dHVyZXIgPSBub2Rlcz8uZ2V0Tm9kZT8uKCdUZXh0dXJlclRpbGVTcHJpdGUnKTtcbiAgaWYgKCFzdWJtaXR0ZXIgfHwgIXRleHR1cmVyIHx8IHRleHR1cmVyLl9od1JlcGVhdFBhdGNoZWQpIHJldHVybjtcbiAgdGV4dHVyZXIuX2h3UmVwZWF0UGF0Y2hlZCA9IHRydWU7XG4gIGNvbnN0IG9yaWdSdW4gPSB0ZXh0dXJlci5ydW47XG4gIHRleHR1cmVyLnJ1biA9IGZ1bmN0aW9uICh0aGlzOiBhbnksIGN0eDogYW55LCBnbzogYW55LCBlbDogYW55KSB7XG4gICAgb3JpZ1J1bi5jYWxsKHRoaXMsIGN0eCwgZ28sIGVsKTtcbiAgICBjb25zdCBmID0gdGhpcy5mcmFtZTtcbiAgICBjb25zdCBnbFRleCA9IGY/LnNvdXJjZT8uZ2xUZXh0dXJlO1xuICAgIGNvbnN0IGh3UmVwZWF0ID1cbiAgICAgICFnby5pc0Nyb3BwZWQgJiZcbiAgICAgIGdsVGV4Py53cmFwUyA9PT0gUGhhc2VyLlRleHR1cmVzLldyYXBNb2RlLlJFUEVBVCAmJlxuICAgICAgZ2xUZXg/LndyYXBUID09PSBQaGFzZXIuVGV4dHVyZXMuV3JhcE1vZGUuUkVQRUFUICYmXG4gICAgICBmLnUwID09PSAwICYmXG4gICAgICBmLnYwID09PSAxICYmXG4gICAgICBmLnUxID09PSAxICYmXG4gICAgICBmLnYxID09PSAwO1xuICAgIHN1Ym1pdHRlci5fcmVuZGVyT3B0aW9ucy53cmFwRnJhbWUgPSAhaHdSZXBlYXQ7XG4gICAgaWYgKGh3UmVwZWF0KSB7XG4gICAgICBjb25zdCBxID0gdGhpcy51dk1hdHJpeC5xdWFkO1xuICAgICAgcVsxXSA9IDEgLSBxWzFdO1xuICAgICAgcVszXSA9IDEgLSBxWzNdO1xuICAgICAgcVs1XSA9IDEgLSBxWzVdO1xuICAgICAgcVs3XSA9IDEgLSBxWzddO1xuICAgIH1cbiAgfTtcbn1cblxuYXN5bmMgZnVuY3Rpb24gYm9vdHN0cmFwKCk6IFByb21pc2U8dm9pZD4ge1xuICAvLyBXYWl0IGJyaWVmbHkgZm9yIG9mZmxpbmUgQGZvbnQtZmFjZSBmb250cyB0byBiZSByZWFkeVxuICBpZiAoZG9jdW1lbnQuZm9udHM/LnJlYWR5KSB7XG4gICAgYXdhaXQgUHJvbWlzZS5yYWNlKFtcbiAgICAgIGRvY3VtZW50LmZvbnRzLnJlYWR5LFxuICAgICAgbmV3IFByb21pc2UoKHJlc29sdmUpID0+IHNldFRpbWVvdXQocmVzb2x2ZSwgNjAwKSksXG4gICAgXSk7XG4gIH1cblxuICAvLyBIeWRyYXRlIHBlcnNpc3RlbnQgc2F2ZSBkYXRhIHNhZmVseVxuICBjb25zdCByYXdTYXZlID0gYXdhaXQgbG9hZFN0YXRlPFBhcnRpYWw8U2F2ZURhdGE+PignaGVsaXhfcGl0X2NyZXdfcmVjb3JkcycsIERFRkFVTFRfU0FWRSk7XG4gIGNvbnN0IHNhdmVSZWNvcmQ6IFNhdmVEYXRhID0ge1xuICAgIHNjaGVtYVZlcnNpb246IDEsXG4gICAgaGlnaFNjb3JlOiBOdW1iZXIuaXNGaW5pdGUocmF3U2F2ZT8uaGlnaFNjb3JlKSA/IE1hdGgubWF4KDAsIE51bWJlcihyYXdTYXZlLmhpZ2hTY29yZSkpIDogMCxcbiAgICBiZXN0Q3ljbGU6IE51bWJlci5pc0Zpbml0ZShyYXdTYXZlPy5iZXN0Q3ljbGUpID8gTWF0aC5tYXgoMSwgTnVtYmVyKHJhd1NhdmUuYmVzdEN5Y2xlKSkgOiAxLFxuICAgIHRvdGFsUmVwYWlyczogTnVtYmVyLmlzRmluaXRlKHJhd1NhdmU/LnRvdGFsUmVwYWlycykgPyBNYXRoLm1heCgwLCBOdW1iZXIocmF3U2F2ZS50b3RhbFJlcGFpcnMpKSA6IDAsXG4gIH07XG5cbiAgY29uc3QgYXVkaW8gPSBuZXcgQXVkaW9Db250cm9sbGVyKCk7XG4gIHZvaWQgYXVkaW8ucHJlbG9hZCgpO1xuXG4gIGNvbnN0IHNjZW5lID0gbmV3IEhlbGl4U2NlbmUoKTtcblxuICBjb25zdCBodWQgPSBuZXcgSHVkQ29udHJvbGxlcih7XG4gICAgb25TdGFydDogKCkgPT4gc2NlbmUuc3RhcnRHYW1lKCksXG4gICAgb25SZXN0YXJ0OiAoKSA9PiBzY2VuZS5zdGFydEdhbWUoKSxcbiAgICBvblNlbGVjdFRvb2w6ICh0b29sKSA9PiBzY2VuZS5zZWxlY3RUb29sKHRvb2wpLFxuICAgIG9uU2hpZWxkOiAoKSA9PiBzY2VuZS50cmlnZ2VyU2hpZWxkKCksXG4gICAgb25WZW50OiAoKSA9PiBzY2VuZS50YXBUaGVybWFsVmVudCgpLFxuICAgIG9uVG9nZ2xlTXV0ZTogKCkgPT4gYXVkaW8udG9nZ2xlTXV0ZSgpLFxuICB9KTtcbiAgaHVkLnNldE11dGVkKGF1ZGlvLmlzTXV0ZWQoKSk7XG5cbiAgY29uc3QgcGVyc2lzdFJlY29yZCA9IChzY29yZTogbnVtYmVyLCBjeWNsZTogbnVtYmVyLCByZXBhaXJzOiBudW1iZXIpID0+IHtcbiAgICBzYXZlUmVjb3JkLmhpZ2hTY29yZSA9IE1hdGgubWF4KHNhdmVSZWNvcmQuaGlnaFNjb3JlLCBNYXRoLmZsb29yKHNjb3JlKSk7XG4gICAgc2F2ZVJlY29yZC5iZXN0Q3ljbGUgPSBNYXRoLm1heChzYXZlUmVjb3JkLmJlc3RDeWNsZSwgY3ljbGUpO1xuICAgIHNhdmVSZWNvcmQudG90YWxSZXBhaXJzID0gTWF0aC5tYXgoc2F2ZVJlY29yZC50b3RhbFJlcGFpcnMsIHJlcGFpcnMpO1xuICAgIHZvaWQgc2F2ZVN0YXRlKCdoZWxpeF9waXRfY3Jld19yZWNvcmRzJywgc2F2ZVJlY29yZCk7XG4gIH07XG5cbiAgc2NlbmUuY29uZmlndXJlKGF1ZGlvLCBodWQsIHNhdmVSZWNvcmQuaGlnaFNjb3JlLCBwZXJzaXN0UmVjb3JkKTtcblxuICByZWdpc3RlckF1dG9TYXZlKFxuICAgICgpID0+IHtcbiAgICAgIGNvbnN0IHNuYXAgPSBzY2VuZS5nZXRTdGF0ZVNuYXBzaG90KCk7XG4gICAgICBzYXZlUmVjb3JkLmhpZ2hTY29yZSA9IE1hdGgubWF4KHNhdmVSZWNvcmQuaGlnaFNjb3JlLCBzbmFwLmhpZ2hTY29yZSk7XG4gICAgICBzYXZlUmVjb3JkLmJlc3RDeWNsZSA9IE1hdGgubWF4KHNhdmVSZWNvcmQuYmVzdEN5Y2xlLCBzbmFwLmN5Y2xlKTtcbiAgICAgIHJldHVybiB7IGhlbGl4X3BpdF9jcmV3X3JlY29yZHM6IHNhdmVSZWNvcmQgfTtcbiAgICB9LFxuICAgIHsgaW50ZXJ2YWxNczogMTIwMDAgfSxcbiAgKTtcblxuICBjb25zdCBnYW1lID0gbmV3IFBoYXNlci5HYW1lKHtcbiAgICB0eXBlOiBQaGFzZXIuQVVUTyxcbiAgICBwYXJlbnQ6ICdnYW1lLWNvbnRhaW5lcicsXG4gICAgd2lkdGg6IHdpbmRvdy5pbm5lcldpZHRoLFxuICAgIGhlaWdodDogd2luZG93LmlubmVySGVpZ2h0LFxuICAgIGJhY2tncm91bmRDb2xvcjogJyMwNDA4MTQnLFxuICAgIHNjYWxlOiB7XG4gICAgICBtb2RlOiBQaGFzZXIuU2NhbGUuUkVTSVpFLFxuICAgICAgYXV0b0NlbnRlcjogUGhhc2VyLlNjYWxlLk5PX0NFTlRFUixcbiAgICB9LFxuICAgIHJlbmRlcjoge1xuICAgICAgYW50aWFsaWFzOiB0cnVlLFxuICAgICAgbWlwbWFwRmlsdGVyOiAnTElORUFSX01JUE1BUF9MSU5FQVInLFxuICAgIH0sXG4gICAgY2FsbGJhY2tzOiB7XG4gICAgICBwb3N0Qm9vdDogKGcpID0+IHtcbiAgICAgICAgZW5hYmxlVGlsZVNwcml0ZUhhcmR3YXJlUmVwZWF0KGcpO1xuICAgICAgICBjb25zdCBjYW52YXMgPSBnLmNhbnZhcztcbiAgICAgICAgaWYgKGNhbnZhcykge1xuICAgICAgICAgIGNhbnZhcy5hZGRFdmVudExpc3RlbmVyKCd3ZWJnbGNvbnRleHRsb3N0JywgKGUpID0+IHtcbiAgICAgICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgICAgIHNjZW5lLnBhdXNlKCk7XG4gICAgICAgICAgfSk7XG4gICAgICAgICAgY2FudmFzLmFkZEV2ZW50TGlzdGVuZXIoJ3dlYmdsY29udGV4dHJlc3RvcmVkJywgKCkgPT4ge1xuICAgICAgICAgICAgc2NlbmUucmVzdW1lKCk7XG4gICAgICAgICAgfSk7XG4gICAgICAgIH1cbiAgICAgIH0sXG4gICAgfSxcbiAgICBzY2VuZTogW3NjZW5lXSxcbiAgfSk7XG5cbiAgLy8gRXhwb3NlIHR5cGVkIHdpbmRvdy5nYW1lIGhhbmRsZSBmb3IgZGV0ZXJtaW5pc3RpYyBpbnNwZWN0aW9uICYgcGxheXRlc3RpbmdcbiAgd2luZG93LmdhbWUgPSB7XG4gICAgZ2V0IHN0YXRlKCkge1xuICAgICAgcmV0dXJuIHNjZW5lLmdldFN0YXRlU25hcHNob3QoKTtcbiAgICB9LFxuICAgIHNpbShzZWNvbmRzOiBudW1iZXIpIHtcbiAgICAgIHNjZW5lLnNpbShzZWNvbmRzKTtcbiAgICB9LFxuICAgIHBhdXNlKCkge1xuICAgICAgc2NlbmUucGF1c2UoKTtcbiAgICB9LFxuICAgIHJlc3VtZSgpIHtcbiAgICAgIHNjZW5lLnJlc3VtZSgpO1xuICAgIH0sXG4gICAgc3RhcnRHYW1lKCkge1xuICAgICAgc2NlbmUuc3RhcnRHYW1lKCk7XG4gICAgfSxcbiAgICBzZWxlY3RUb29sKHRvb2wpIHtcbiAgICAgIHNjZW5lLnNlbGVjdFRvb2wodG9vbCk7XG4gICAgfSxcbiAgICB0cmlnZ2VyU2hpZWxkKCkge1xuICAgICAgc2NlbmUudHJpZ2dlclNoaWVsZCgpO1xuICAgIH0sXG4gICAgdGFwVGhlcm1hbFZlbnQoKSB7XG4gICAgICBzY2VuZS50YXBUaGVybWFsVmVudCgpO1xuICAgIH0sXG4gICAgdHJpZ2dlckhhemFyZEZvclRlc3Qoa2luZCkge1xuICAgICAgc2NlbmUudHJpZ2dlckhhemFyZEZvclRlc3Qoa2luZCk7XG4gICAgfSxcbiAgfTtcblxuICAvLyBQcmV2ZW50IHVudXNlZCB2YXJpYWJsZSB3YXJuaW5nIHdoaWxlIGtlZXBpbmcgcmVmZXJlbmNlIGFsaXZlXG4gIHZvaWQgZ2FtZTtcbn1cblxudm9pZCBib290c3RyYXAoKTtcbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgUGxhdGZvcm0gc3RvcmFnZSwgYXV0by1zYXZlLCBhbmQgdG91Y2gtZ2FtZXBhZCBoZWxwZXJzIGZvclxuICogUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogV3JhcHMgYHdpbmRvdy5waWxsb3dmb3J0Py5zdG9yYWdlYCAod2l0aCBhIHNhZmUgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2sgZm9yXG4gKiBsb2NhbCBwbGF5dGVzdHMgYW5kIHN0YW5kYWxvbmUgcHJldmlld3MpIGFuZCBgd2luZG93LnBpbGxvd2ZvcnQ/LmdhbWVwYWRgXG4gKiBzbyBnYW1lcyBkbyBub3QgbmVlZCB0byByZS1pbXBsZW1lbnQgcGVyc2lzdGVuY2UgcGx1bWJpbmcgb3IgcmVhZCBTREsgYC5kLnRzYFxuICogZmlsZXMgb24gZXZlcnkgYnVpbGQuXG4gKi9cblxuLyoqIEEgdG91Y2gtZ2FtZXBhZCBidXR0b24gc3BlYyBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IHR5cGUgR2FtZXBhZEJ1dHRvbiA9IHRydWUgfCBzdHJpbmcgfCB7bGFiZWw6IHN0cmluZzsga2V5OiBzdHJpbmd9O1xuXG4vKiogVG91Y2gtZ2FtZXBhZCBjb250cm9sIGxheW91dCBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBHYW1lcGFkQ29udHJvbHMge1xuICBkcGFkPzogdHJ1ZSB8ICdhcnJvd3MnIHwgJ3dhc2QnO1xuICBhPzogR2FtZXBhZEJ1dHRvbjtcbiAgYj86IEdhbWVwYWRCdXR0b247XG4gIHg/OiBHYW1lcGFkQnV0dG9uO1xuICB5PzogR2FtZXBhZEJ1dHRvbjtcbiAgbG9vaz86IChkeDogbnVtYmVyLCBkeTogbnVtYmVyKSA9PiB2b2lkO1xuICB6b29tPzogdHJ1ZTtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHJlZ2lzdGVyQXV0b1NhdmUoKSwgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvc3RvcmFnZS5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXV0b1NhdmVPcHRpb25zIHtcbiAgLyoqIFBlcmlvZGljIHNhdmUgaW50ZXJ2YWwgaW4gbXMgKGRlZmF1bHQgMTAwMDAsIG1pbiAxMDAwOyAwIGRpc2FibGVzKS4gKi9cbiAgaW50ZXJ2YWxNcz86IG51bWJlcjtcbiAgLyoqIFdoZW4gc2V0LCBwZXJzaXN0cyB0aGUgY2FsbGJhY2sncyByZXR1cm4gdmFsdWUgdW5kZXIgdGhpcyBzaW5nbGUga2V5LiAqL1xuICBrZXk/OiBzdHJpbmc7XG59XG5cbi8qKiBDYWxsYmFjayBwYXNzZWQgdG8gcmVnaXN0ZXJBdXRvU2F2ZSgpLiAqL1xuZXhwb3J0IHR5cGUgQXV0b1NhdmVDYWxsYmFjayA9IChcbiAgcmVhc29uOiBzdHJpbmcsXG4pID0+XG4gIHwgUmVjb3JkPHN0cmluZywgdW5rbm93bj5cbiAgfCB1bmtub3duXG4gIHwgdm9pZFxuICB8IFByb21pc2U8UmVjb3JkPHN0cmluZywgdW5rbm93bj4gfCB1bmtub3duIHwgdm9pZD47XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0U3RvcmFnZSB7XG4gIGdldDxUID0gdW5rbm93bj4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZT86IFQpOiBQcm9taXNlPFQgfCBudWxsPjtcbiAgc2V0PFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD47XG4gIGRlbGV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD47XG4gIG9uQXV0b1NhdmUoY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssIG9wdGlvbnM/OiBBdXRvU2F2ZU9wdGlvbnMpOiAoKSA9PiB2b2lkO1xufVxuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydEdsb2JhbCB7XG4gIHN0b3JhZ2U/OiBQaWxsb3dmb3J0U3RvcmFnZTtcbiAgZ2FtZXBhZD86IHtcbiAgICBzZXRDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQ7XG4gIH07XG59XG5cbi8qKlxuICogTWF4IHRpbWUgKG1zKSB0byB3YWl0IGZvciB0aGUgcGFyZW50LWZyYW1lIHN0b3JhZ2UgYnJpZGdlIGJlZm9yZSBmYWxsaW5nIGJhY2tcbiAqIHRvIGBsb2NhbFN0b3JhZ2VgLiBQcmV2ZW50cyAxNXMgZnJlZXplcyB3aGVuIGEgZ2FtZSBpcyBlbWJlZGRlZCBpbiBhbiBpZnJhbWVcbiAqIHdpdGhvdXQgUGlsbG93Zm9ydCdzIHN0b3JhZ2UgaG9zdCAoZS5nLiBaaXBsaW5lIFN4UyBvciBDcm93ZFBpeCkuXG4gKi9cbmNvbnN0IEhPU1RfU1RPUkFHRV9USU1FT1VUX01TID0gMjAwMDtcblxuLyoqIFN0b3JhZ2UgaW5zdGFuY2VzIHRoYXQgdGltZWQgb3V0IHdpdGggbm8gaG9zdCByZXNwb25kZXIgKGNpcmN1aXQgYnJlYWtlcikuICovXG5jb25zdCB0aW1lZE91dFN0b3JhZ2VzID0gbmV3IFdlYWtTZXQ8UGlsbG93Zm9ydFN0b3JhZ2U+KCk7XG5cbmZ1bmN0aW9uIGdldFBpbGxvd2ZvcnQoKTogUGlsbG93Zm9ydEdsb2JhbCB8IHVuZGVmaW5lZCB7XG4gIHJldHVybiAoZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9KS5waWxsb3dmb3J0O1xufVxuXG5mdW5jdGlvbiBjYWxsSG9zdFN0b3JhZ2U8VD4oXG4gIHN0b3JhZ2U6IFBpbGxvd2ZvcnRTdG9yYWdlLFxuICBmbjogKCkgPT4gUHJvbWlzZTxUPixcbik6IFByb21pc2U8VD4ge1xuICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gUHJvbWlzZS5yZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICB9XG4gIHJldHVybiBuZXcgUHJvbWlzZTxUPigocmVzb2x2ZSwgcmVqZWN0KSA9PiB7XG4gICAgbGV0IHNldHRsZWQgPSBmYWxzZTtcbiAgICBjb25zdCB0aW1lciA9IHNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgaWYgKHNldHRsZWQpIHJldHVybjtcbiAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgdGltZWRPdXRTdG9yYWdlcy5hZGQoc3RvcmFnZSk7XG4gICAgICBjb25zb2xlLndhcm4oXG4gICAgICAgICdbd2ViLWtpdF0gaG9zdCBzdG9yYWdlIHRpbWVkIG91dDsgZmFsbGluZyBiYWNrIHRvIGxvY2FsU3RvcmFnZSBmb3IgdGhpcyBzZXNzaW9uLicsXG4gICAgICApO1xuICAgICAgcmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgICB9LCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyk7XG5cbiAgICBQcm9taXNlLnJlc29sdmUoKVxuICAgICAgLnRoZW4oZm4pXG4gICAgICAudGhlbihcbiAgICAgICAgKHZhbHVlKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVzb2x2ZSh2YWx1ZSk7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgICAoZXJyKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVqZWN0KGVycik7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgKTtcbiAgfSk7XG59XG5cbmZ1bmN0aW9uIHJlYWRMb2NhbFN0b3JhZ2U8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFQge1xuICB0cnkge1xuICAgIGNvbnN0IHJhdyA9IGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5nZXRJdGVtKGtleSk7XG4gICAgaWYgKHJhdyA9PT0gbnVsbCB8fCByYXcgPT09IHVuZGVmaW5lZCkgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgICByZXR1cm4gSlNPTi5wYXJzZShyYXcpIGFzIFQ7XG4gIH0gY2F0Y2gge1xuICAgIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gIH1cbn1cblxuZnVuY3Rpb24gd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5OiBzdHJpbmcsIHZhbHVlOiB1bmtub3duKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgaWYgKHZhbHVlID09PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGNvbnN0IHNlcmlhbGl6ZWQgPSBKU09OLnN0cmluZ2lmeSh2YWx1ZSk7XG4gICAgaWYgKHNlcmlhbGl6ZWQgIT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnNldEl0ZW0oa2V5LCBzZXJpYWxpemVkKTtcbiAgICB9XG4gIH0gY2F0Y2gge1xuICAgIC8vIE9wYXF1ZSBibG9iOiBpZnJhbWVzIGFuZCBxdW90YSBlcnJvcnMgdGhyb3c7IGlnbm9yZSBzYWZlbHkuXG4gIH1cbn1cblxuLyoqXG4gKiBSZWFkcyBwZXJzaXN0ZWQgSlNPTiBmb3IgYGtleWAsIGZhbGxpbmcgYmFjayB0byBgbG9jYWxTdG9yYWdlYCBhbmQgdGhlblxuICogYGRlZmF1bHRWYWx1ZWAgd2hlbiBtaXNzaW5nIG9yIHVucmVhZGFibGUuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBsb2FkU3RhdGU8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZ2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IHZhbHVlID0gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+XG4gICAgICAgIHN0b3JhZ2UuZ2V0PFQ+KGtleSwgZGVmYXVsdFZhbHVlKSxcbiAgICAgICk7XG4gICAgICByZXR1cm4gdmFsdWUgPT09IG51bGwgfHwgdmFsdWUgPT09IHVuZGVmaW5lZCA/IGRlZmF1bHRWYWx1ZSA6IHZhbHVlO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgcmV0dXJuIHJlYWRMb2NhbFN0b3JhZ2Uoa2V5LCBkZWZhdWx0VmFsdWUpO1xufVxuXG4vKipcbiAqIFBlcnNpc3RzIEpTT04tc2VyaWFsaXphYmxlIGB2YWx1ZWAgdW5kZXIgYGtleWAgdmlhIHBsYXRmb3JtIHN0b3JhZ2UsIGZhbGxpbmdcbiAqIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAuIE5ldmVyIHRocm93cyBvbiBzdG9yYWdlIHVuYXZhaWxhYmlsaXR5LlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gc2F2ZVN0YXRlPFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uc2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIHJldHVybiBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5zZXQoa2V5LCB2YWx1ZSkpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5LCB2YWx1ZSk7XG4gIHJldHVybiB2YWx1ZTtcbn1cblxuLyoqIERlbGV0ZXMgYGtleWAgZnJvbSBwbGF0Zm9ybSBzdG9yYWdlIChvciBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjaykuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gZGVsZXRlU3RhdGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmRlbGV0ZSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5kZWxldGUoa2V5KSk7XG4gICAgICByZXR1cm47XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB0cnkge1xuICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpbiBvcGFxdWUgaWZyYW1lcy5cbiAgfVxufVxuXG5mdW5jdGlvbiBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiB2b2lkIHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIHdyaXRlTG9jYWxTdG9yYWdlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBmb3IgKGNvbnN0IFtrLCB2XSBvZiBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KSkge1xuICAgICAgaWYgKHYgIT09IHVuZGVmaW5lZCkgd3JpdGVMb2NhbFN0b3JhZ2Uoaywgdik7XG4gICAgfVxuICB9XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogUHJvbWlzZTx2b2lkPiB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICBhd2FpdCBzYXZlU3RhdGUob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPilcbiAgICAgICAgLmZpbHRlcigoWywgdl0pID0+IHYgIT09IHVuZGVmaW5lZClcbiAgICAgICAgLm1hcCgoW2ssIHZdKSA9PiBzYXZlU3RhdGUoaywgdikpLFxuICAgICk7XG4gIH1cbn1cblxuLyoqXG4gKiBSZWdpc3RlcnMgYW4gYXV0by1zYXZlIGNhbGxiYWNrIHVzaW5nIGBwaWxsb3dmb3J0LnN0b3JhZ2Uub25BdXRvU2F2ZWAgd2hlblxuICogYXZhaWxhYmxlLCBvciBmYWxscyBiYWNrIHRvIGB2aXNpYmlsaXR5Y2hhbmdlYCwgYHBhZ2VoaWRlYCwgYW5kIGEgcGVyaW9kaWNcbiAqIHRpbWVyIHdyaXRpbmcgdGhyb3VnaCBgc2F2ZVN0YXRlYC4gUmV0dXJucyBgdW5zdWJzY3JpYmUoKWAuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiByZWdpc3RlckF1dG9TYXZlKFxuICBjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjayxcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zID0ge30sXG4pOiAoKSA9PiB2b2lkIHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/Lm9uQXV0b1NhdmUgJiYgIXRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIHN0b3JhZ2Uub25BdXRvU2F2ZShhc3luYyAocmVhc29uKSA9PiB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgICAgIHJldHVybiB1bmRlZmluZWQ7XG4gICAgICB9XG4gICAgICAvLyBNaXJyb3IgdG8gbG9jYWxTdG9yYWdlIChjYXVnaHQgbm8tb3AgaW4gcmVhbCBQaWxsb3dmb3J0IGdhbWUgaWZyYW1lcylcbiAgICAgIC8vIHNvIGhvc3RsZXNzIGlmcmFtZXMgc3RpbGwgcGVyc2lzdCBpZiBubyBlYXJsaWVyIHJlYWQgdGltZWQgb3V0LCB3aGlsZVxuICAgICAgLy8gcmV0dXJuaW5nIGBkYXRhYCBwcmVzZXJ2ZXMgc3RvcmFnZS5qcydzIHNldEJhdGNoICsgZmx1c2hJbW1lZGlhdGUuXG4gICAgICBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKGRhdGEsIG9wdGlvbnMpO1xuICAgICAgcmV0dXJuIGRhdGE7XG4gICAgfSwgb3B0aW9ucyk7XG4gIH1cblxuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgY29uc3QgcnVuID0gYXN5bmMgKHJlYXNvbjogc3RyaW5nKSA9PiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgIH0gY2F0Y2ggKGVycm9yKSB7XG4gICAgICBjb25zb2xlLmVycm9yKCdbd2ViLWtpdF0gYXV0by1zYXZlOicsIGVycm9yKTtcbiAgICB9XG4gIH07XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IGxpc3RlbmVyT3B0cyA9IHtzaWduYWw6IGFib3J0LnNpZ25hbH07XG4gIGNvbnN0IGRvYyA9IChnbG9iYWxUaGlzIGFzIHtkb2N1bWVudD86IERvY3VtZW50fSkuZG9jdW1lbnQ7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGRvYz8uYWRkRXZlbnRMaXN0ZW5lcihcbiAgICAndmlzaWJpbGl0eWNoYW5nZScsXG4gICAgKCkgPT4ge1xuICAgICAgaWYgKGRvYz8udmlzaWJpbGl0eVN0YXRlID09PSAnaGlkZGVuJykgdm9pZCBydW4oJ3Zpc2liaWxpdHljaGFuZ2UnKTtcbiAgICB9LFxuICAgIGxpc3RlbmVyT3B0cyxcbiAgKTtcbiAgd2luPy5hZGRFdmVudExpc3RlbmVyKCdwYWdlaGlkZScsICgpID0+IHZvaWQgcnVuKCdwYWdlaGlkZScpLCBsaXN0ZW5lck9wdHMpO1xuXG4gIGNvbnN0IHJhd0ludGVydmFsID0gb3B0aW9ucy5pbnRlcnZhbE1zID8/IDEwMDAwO1xuICBsZXQgdGltZXI6IFJldHVyblR5cGU8dHlwZW9mIHNldEludGVydmFsPiB8IG51bGwgPSBudWxsO1xuICBpZiAoTnVtYmVyLmlzRmluaXRlKHJhd0ludGVydmFsKSAmJiByYXdJbnRlcnZhbCA+IDApIHtcbiAgICBjb25zdCBjbGFtcGVkTXMgPSBNYXRoLm1heCgxMDAwLCByYXdJbnRlcnZhbCk7XG4gICAgdGltZXIgPSBzZXRJbnRlcnZhbCgoKSA9PiB2b2lkIHJ1bignaW50ZXJ2YWwnKSwgY2xhbXBlZE1zKTtcbiAgfVxuXG4gIHJldHVybiAoKSA9PiB7XG4gICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgIGFib3J0LmFib3J0KCk7XG4gICAgaWYgKHRpbWVyICE9PSBudWxsKSBjbGVhckludGVydmFsKHRpbWVyKTtcbiAgfTtcbn1cblxuLyoqXG4gKiBTaG93cyBvciB1cGRhdGVzIHRvdWNoIGNvbnRyb2xzIG9uIHBob25lcywgb3IgaGlkZXMgdGhlbSB3aGVuIGBudWxsYC5cbiAqIFNhZmUgbm8tb3Agd2hlbiB0aGUgdG91Y2gtZ2FtZXBhZCBzY3JpcHQgaXMgbm90IGxvYWRlZC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHNldFRvdWNoQ29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICAoXG4gICAgICBnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH1cbiAgICApLnBpbGxvd2ZvcnQ/LmdhbWVwYWQ/LnNldENvbnRyb2xzKGNvbnRyb2xzKTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGlmIHRvdWNoLWdhbWVwYWQgaG9zdCBzY3JpcHQgaXMgdW5hdmFpbGFibGUuXG4gIH1cbn1cbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgRW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBwbHVtYmluZyBmb3IgUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogSGFuZGxlcyBmaXJzdC1nZXN0dXJlIEF1ZGlvQ29udGV4dCB1bmxvY2ssIGlmcmFtZS1zYWZlIGBmZXRjaChzdHJpbmcpYCBhdWRpb1xuICogbG9hZGluZywgbG9vcGluZyBCR00gd2l0aCBjcm9zc2ZhZGUvc3RvcCwgcmF0ZS1saW1pdGVkIG9uZS1zaG90IFNGWCwgdm9sdW1lXG4gKiBidXNlcywgYW5kIG9wdGlvbmFsIG11dGUgcGVyc2lzdGVuY2UuIENvbnRhaW5zIG5vIHByZXNldCBzb3VuZHM7IGV4cG9zZXNcbiAqIGBjb250ZXh0YCBhbmQgYHNmeEdhaW5gL2BiZ21HYWluYCBzbyBnYW1lcyB3aXRoIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzIGNhblxuICogY29ubmVjdCBpbnRvIHRoZSBzYW1lIHVubG9ja2VkLCBtdXRlLWF3YXJlIGJ1cy5cbiAqL1xuXG5pbXBvcnQge2xvYWRTdGF0ZSwgc2F2ZVN0YXRlfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcblxuLyoqIE9wdGlvbnMgZm9yIGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvT3B0aW9ucyB7XG4gIC8qKiBJbml0aWFsIEJHTSBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC41LiAqL1xuICBiZ21Wb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIFNGWCBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC44LiAqL1xuICBzZnhWb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIG11dGUgc3RhdGUgKG92ZXJyaWRkZW4gaWYgYG11dGVTdG9yYWdlS2V5YCBoYXMgYSBzYXZlZCB2YWx1ZSkuICovXG4gIG11dGVkPzogYm9vbGVhbjtcbiAgLyoqIFdoZW4gc2V0LCBsb2FkcyBhbmQgcGVyc2lzdHMgdGhlIG11dGUgYm9vbGVhbiB1bmRlciB0aGlzIHN0b3JhZ2Uga2V5LiAqL1xuICBtdXRlU3RvcmFnZUtleT86IHN0cmluZztcbiAgLyoqIERlZmF1bHQgbWluaW11bSBtcyBiZXR3ZWVuIGlkZW50aWNhbCBTRlggcGxheXMuIERlZmF1bHQgNDAuICovXG4gIGRlZmF1bHRTZnhNaW5HYXBNcz86IG51bWJlcjtcbiAgLyoqIFRlc3QgaG9vayBmb3Igc3VwcGx5aW5nIGEgZmFrZSBBdWRpb0NvbnRleHQuICovXG4gIGNyZWF0ZUNvbnRleHQ/OiAoKSA9PiBBdWRpb0NvbnRleHQ7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHRoZSBtb25vdG9uaWMgY2xvY2sgKG1zKS4gRGVmYXVsdHMgdG8gYHBlcmZvcm1hbmNlLm5vd2AuICovXG4gIG5vdz86ICgpID0+IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlCZ20oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQmdtUGxheU9wdGlvbnMge1xuICBsb29wPzogYm9vbGVhbjtcbiAgLyoqIFBlci10cmFjayBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIE9wdGlvbmFsIGZhZGUtaW4vb3V0IGR1cmF0aW9uIGluIG1zLiBEZWZhdWx0IDAuICovXG4gIGZhZGVNcz86IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlTZngoKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgU2Z4UGxheU9wdGlvbnMge1xuICAvKiogUGVyLXBsYXkgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBCYXNlIHBsYXliYWNrIHJhdGUuIERlZmF1bHQgMS4gKi9cbiAgcmF0ZT86IG51bWJlcjtcbiAgLyoqIFJhbmRvbSBcdTAwQjEgcGxheWJhY2sgcmF0ZSBzcHJlYWQgKGUuZy4gMC4wOCBcdTIxOTIgW3JhdGUtMC4wOCwgcmF0ZSswLjA4XSkuICovXG4gIGppdHRlcj86IG51bWJlcjtcbiAgLyoqIE1pbmltdW0gbXMgYmV0d2VlbiBwbGF5cyBvZiB0aGUgc2FtZSBrZXkuIERlZmF1bHRzIHRvIGBkZWZhdWx0U2Z4TWluR2FwTXNgLiAqL1xuICBtaW5HYXBNcz86IG51bWJlcjtcbn1cblxuLyoqIEhhbmRsZSByZXR1cm5lZCBieSBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb01hbmFnZXIge1xuICAvKiogVW5sb2NrZWQgQXVkaW9Db250ZXh0IChudWxsIGJlZm9yZSBmaXJzdCB1bmxvY2sgb3Igd2hlbiB1bnN1cHBvcnRlZCkuICovXG4gIHJlYWRvbmx5IGNvbnRleHQ6IEF1ZGlvQ29udGV4dCB8IG51bGw7XG4gIC8qKiBCR00gZ2FpbiBidXMgZm9yIGN1c3RvbSByb3V0aW5nLiAqL1xuICByZWFkb25seSBiZ21HYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBTRlggZ2FpbiBidXMgZm9yIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzLiAqL1xuICByZWFkb25seSBzZnhHYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBMYXppbHkgY3JlYXRlcyBhbmQgcmVzdW1lcyB0aGUgQXVkaW9Db250ZXh0OyBzYWZlIHRvIGNhbGwgcmVwZWF0ZWRseS4gKi9cbiAgdW5sb2NrKCk6IFByb21pc2U8dm9pZD47XG4gIC8qKiBQcmVsb2FkcyBuYW1lZCBhdWRpbyBVUkxzIGluIHBhcmFsbGVsOyBuZXZlciByZWplY3RzIG9uIG1pc3NpbmcgZmlsZXMuICovXG4gIGxvYWQoXG4gICAgdHJhY2tzOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmcgfCBVUkw+LFxuICApOiBQcm9taXNlPHtsb2FkZWQ6IHN0cmluZ1tdOyBmYWlsZWQ6IHN0cmluZ1tdfT47XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGxvb3BpbmcgQkdNLiAqL1xuICBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBCZ21QbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhY3RpdmUgQkdNICh3aXRoIG9wdGlvbmFsIGZhZGUtb3V0IGluIG1zKS4gKi9cbiAgc3RvcEJnbShmYWRlTXM/OiBudW1iZXIpOiB2b2lkO1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBhIG9uZS1zaG90IFNGWC4gKi9cbiAgcGxheVNmeChrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogU2Z4UGxheU9wdGlvbnMpOiB2b2lkO1xuICBzZXRNdXRlZChtdXRlZDogYm9vbGVhbik6IHZvaWQ7XG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbjtcbiAgaXNNdXRlZCgpOiBib29sZWFuO1xuICBzZXRCZ21Wb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICBzZXRTZnhWb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICAvKiogU3RvcHMgYXVkaW8sIHJlbW92ZXMgZ2VzdHVyZSBsaXN0ZW5lcnMsIGFuZCBjbG9zZXMgdGhlIEF1ZGlvQ29udGV4dC4gKi9cbiAgZGlzcG9zZSgpOiB2b2lkO1xufVxuXG5mdW5jdGlvbiBjbGFtcDAxKHY6IG51bWJlcik6IG51bWJlciB7XG4gIHJldHVybiBOdW1iZXIuaXNGaW5pdGUodikgPyBNYXRoLm1pbigxLCBNYXRoLm1heCgwLCB2KSkgOiAwO1xufVxuXG5hc3luYyBmdW5jdGlvbiByZWFkU2F2ZWRNdXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTxib29sZWFuIHwgbnVsbD4ge1xuICBjb25zdCB2YWwgPSBhd2FpdCBsb2FkU3RhdGU8Ym9vbGVhbiB8IG51bGw+KGtleSwgbnVsbCk7XG4gIHJldHVybiB0eXBlb2YgdmFsID09PSAnYm9vbGVhbicgPyB2YWwgOiBudWxsO1xufVxuXG5mdW5jdGlvbiB3cml0ZVNhdmVkTXV0ZShrZXk6IHN0cmluZywgbXV0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgdm9pZCBzYXZlU3RhdGUoa2V5LCBtdXRlZCk7XG59XG5cbi8qKiBDcmVhdGVzIGFuIGVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gbWFuYWdlciB3aXRoIGF1dG9tYXRpYyBnZXN0dXJlIHVubG9jay4gKi9cbmV4cG9ydCBmdW5jdGlvbiBjcmVhdGVBdWRpbyhvcHRpb25zOiBBdWRpb09wdGlvbnMgPSB7fSk6IEF1ZGlvTWFuYWdlciB7XG4gIGxldCBiZ21Wb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuYmdtVm9sdW1lID8/IDAuNSk7XG4gIGxldCBzZnhWb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuc2Z4Vm9sdW1lID8/IDAuOCk7XG4gIGxldCBtdXRlZCA9IEJvb2xlYW4ob3B0aW9ucy5tdXRlZCA/PyBmYWxzZSk7XG4gIGNvbnN0IG11dGVTdG9yYWdlS2V5ID0gb3B0aW9ucy5tdXRlU3RvcmFnZUtleTtcbiAgY29uc3QgZGVmYXVsdFNmeE1pbkdhcE1zID0gTWF0aC5tYXgoMCwgb3B0aW9ucy5kZWZhdWx0U2Z4TWluR2FwTXMgPz8gNDApO1xuICBjb25zdCBub3cgPSBvcHRpb25zLm5vdyA/PyAoKCkgPT4gcGVyZm9ybWFuY2Uubm93KCkpO1xuXG4gIGxldCBjdHg6IEF1ZGlvQ29udGV4dCB8IG51bGwgPSBudWxsO1xuICBsZXQgbWFzdGVyR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBzZnhHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgbGV0IG11dGVFeHBsaWNpdGx5U2V0ID0gZmFsc2U7XG5cbiAgY29uc3QgcmF3Qnl0ZXMgPSBuZXcgTWFwPHN0cmluZywgQXJyYXlCdWZmZXI+KCk7XG4gIGNvbnN0IGRlY29kZWQgPSBuZXcgTWFwPHN0cmluZywgQXVkaW9CdWZmZXI+KCk7XG4gIGNvbnN0IHBlbmRpbmdMb2FkcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPHZvaWQ+PigpO1xuICBjb25zdCByZWdpc3RlcmVkS2V5cyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICBjb25zdCBwZW5kaW5nRGVjb2RlcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4+KCk7XG4gIGNvbnN0IGxhc3RTZnhBdCA9IG5ldyBNYXA8c3RyaW5nLCBudW1iZXI+KCk7XG5cbiAgbGV0IGN1cnJlbnRCZ206IHtcbiAgICBrZXk6IHN0cmluZztcbiAgICBzb3VyY2U6IEF1ZGlvQnVmZmVyU291cmNlTm9kZTtcbiAgICBnYWluOiBHYWluTm9kZTtcbiAgfSB8IG51bGwgPSBudWxsO1xuICBsZXQgcGVuZGluZ0JnbToge2tleTogc3RyaW5nOyBvcHRzOiBCZ21QbGF5T3B0aW9uc30gfCBudWxsID0gbnVsbDtcbiAgbGV0IGxvYWRpbmdCZ21LZXk6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2VuZXJhdGlvbiA9IDA7XG5cbiAgaWYgKG11dGVTdG9yYWdlS2V5KSB7XG4gICAgdm9pZCByZWFkU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5KS50aGVuKChzYXZlZCkgPT4ge1xuICAgICAgaWYgKCFkaXNwb3NlZCAmJiAhbXV0ZUV4cGxpY2l0bHlTZXQgJiYgc2F2ZWQgIT09IG51bGwpIHtcbiAgICAgICAgbXV0ZWQgPSBzYXZlZDtcbiAgICAgICAgc3luY0dhaW5zKCk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBzeW5jR2FpbnMoKTogdm9pZCB7XG4gICAgaWYgKG1hc3RlckdhaW4pIG1hc3RlckdhaW4uZ2Fpbi52YWx1ZSA9IG11dGVkID8gMCA6IDE7XG4gICAgaWYgKGJnbUdhaW4pIGJnbUdhaW4uZ2Fpbi52YWx1ZSA9IGJnbVZvbHVtZTtcbiAgICBpZiAoc2Z4R2Fpbikgc2Z4R2Fpbi5nYWluLnZhbHVlID0gc2Z4Vm9sdW1lO1xuICB9XG5cbiAgZnVuY3Rpb24gZW5zdXJlQ29udGV4dCgpOiBBdWRpb0NvbnRleHQgfCBudWxsIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGlmIChjdHgpIHJldHVybiBjdHg7XG4gICAgY29uc3QgY3RvciA9XG4gICAgICBvcHRpb25zLmNyZWF0ZUNvbnRleHQgPz9cbiAgICAgICgoKSA9PiB7XG4gICAgICAgIGNvbnN0IEF1ZGlvQ3R4ID1cbiAgICAgICAgICBnbG9iYWxUaGlzLkF1ZGlvQ29udGV4dCA/P1xuICAgICAgICAgIChnbG9iYWxUaGlzIGFzIHt3ZWJraXRBdWRpb0NvbnRleHQ/OiB0eXBlb2YgQXVkaW9Db250ZXh0fSlcbiAgICAgICAgICAgIC53ZWJraXRBdWRpb0NvbnRleHQ7XG4gICAgICAgIGlmICghQXVkaW9DdHgpIHRocm93IG5ldyBFcnJvcignQXVkaW9Db250ZXh0IHVuYXZhaWxhYmxlJyk7XG4gICAgICAgIHJldHVybiBuZXcgQXVkaW9DdHgoKTtcbiAgICAgIH0pO1xuICAgIHRyeSB7XG4gICAgICBjdHggPSBjdG9yKCk7XG4gICAgICBtYXN0ZXJHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgc2Z4R2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBzZnhHYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBtYXN0ZXJHYWluLmNvbm5lY3QoY3R4LmRlc3RpbmF0aW9uKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9IGNhdGNoIHtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiBmZXRjaEJ5dGVzKHVybDogc3RyaW5nIHwgVVJMKTogUHJvbWlzZTxBcnJheUJ1ZmZlciB8IG51bGw+IHtcbiAgICB0cnkge1xuICAgICAgLy8gUGxhaW4gc3RyaW5nIGZldGNoKCkgd29ya3MgaW5zaWRlIHRoZSBibG9iOiBwcmV2aWV3IGlmcmFtZSBicmlkZ2UuXG4gICAgICBjb25zdCByZXMgPSBhd2FpdCBmZXRjaChTdHJpbmcodXJsKSk7XG4gICAgICBpZiAoIXJlcy5vaykgcmV0dXJuIG51bGw7XG4gICAgICByZXR1cm4gYXdhaXQgcmVzLmFycmF5QnVmZmVyKCk7XG4gICAgfSBjYXRjaCB7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiByZXNvbHZlQnVmZmVyKGtleU9yVXJsOiBzdHJpbmcpOiBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgY29uc3QgY2FjaGVkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChjYWNoZWQpIHJldHVybiBjYWNoZWQ7XG4gICAgY29uc3QgaW5mbGlnaHQgPSBwZW5kaW5nRGVjb2Rlcy5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChpbmZsaWdodCkgcmV0dXJuIGluZmxpZ2h0O1xuXG4gICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICB0cnkge1xuICAgICAgICBjb25zdCBwZW5kaW5nTG9hZCA9IHBlbmRpbmdMb2Fkcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAocGVuZGluZ0xvYWQpIHtcbiAgICAgICAgICBhd2FpdCBwZW5kaW5nTG9hZDtcbiAgICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGFmdGVyTG9hZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoYWZ0ZXJMb2FkKSByZXR1cm4gYWZ0ZXJMb2FkO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm4gbnVsbDtcbiAgICAgICAgbGV0IGJ5dGVzID0gcmF3Qnl0ZXMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKCFieXRlcykge1xuICAgICAgICAgIGlmIChyZWdpc3RlcmVkS2V5cy5oYXMoa2V5T3JVcmwpKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBmZXRjaGVkID0gYXdhaXQgZmV0Y2hCeXRlcyhrZXlPclVybCk7XG4gICAgICAgICAgaWYgKCFmZXRjaGVkIHx8IGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBieXRlcyA9IGZldGNoZWQ7XG4gICAgICAgIH1cbiAgICAgICAgLy8gU2xpY2Ugc28gZGVjb2RlQXVkaW9EYXRhIGRldGFjaGluZyB0aGUgYnVmZmVyIGRvZXMgbm90IGNvcnJ1cHQgY2FjaGUuXG4gICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGF1ZGlvQ3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIGRlY29kZWQuc2V0KGtleU9yVXJsLCBidWYpO1xuICAgICAgICByZXR1cm4gYnVmO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIHJldHVybiBudWxsO1xuICAgICAgfSBmaW5hbGx5IHtcbiAgICAgICAgcGVuZGluZ0RlY29kZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgIH1cbiAgICB9KSgpO1xuICAgIHBlbmRpbmdEZWNvZGVzLnNldChrZXlPclVybCwgdGFzayk7XG4gICAgcmV0dXJuIHRhc2s7XG4gIH1cblxuICBmdW5jdGlvbiBzdG9wQmdtKGZhZGVNcyA9IDApOiB2b2lkIHtcbiAgICBiZ21HZW5lcmF0aW9uKys7XG4gICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgaWYgKCFjdXJyZW50QmdtKSByZXR1cm47XG4gICAgY29uc3QgYWN0aXZlID0gY3VycmVudEJnbTtcbiAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICB0cnkge1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgY3R4ICYmIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5jYW5jZWxTY2hlZHVsZWRWYWx1ZXM/Lih0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKGFjdGl2ZS5nYWluLmdhaW4udmFsdWUsIHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCgpO1xuICAgICAgfVxuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gU291cmNlIG1heSBhbHJlYWR5IGhhdmUgZW5kZWQuXG4gICAgfVxuICB9XG5cbiAgZnVuY3Rpb24gc3RhcnRCZ21Ob3coa2V5OiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zLCBnZW46IG51bWJlcik6IHZvaWQge1xuICAgIGxvYWRpbmdCZ21LZXkgPSBrZXk7XG4gICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleSkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICBpZiAoZ2VuID09PSBiZ21HZW5lcmF0aW9uICYmIGxvYWRpbmdCZ21LZXkgPT09IGtleSkge1xuICAgICAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICAgIH1cbiAgICAgIGlmIChkaXNwb3NlZCB8fCBnZW4gIT09IGJnbUdlbmVyYXRpb24gfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFiZ21HYWluKSB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmIChjdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICAgIHBlbmRpbmdCZ20gPSB7a2V5LCBvcHRzfTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBjb25zdCB0YXJnZXRWb2wgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgIHNvdXJjZS5sb29wID0gb3B0cy5sb29wID8/IHRydWU7XG4gICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChiZ21HYWluKTtcbiAgICAgIGNvbnN0IGZhZGVNcyA9IE1hdGgubWF4KDAsIG9wdHMuZmFkZU1zID8/IDApO1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKDAsIHQpO1xuICAgICAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUodGFyZ2V0Vm9sLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSB0YXJnZXRWb2w7XG4gICAgICB9XG4gICAgICBzb3VyY2Uub25lbmRlZCA9ICgpID0+IHtcbiAgICAgICAgaWYgKGN1cnJlbnRCZ20/LnNvdXJjZSA9PT0gc291cmNlKSB7XG4gICAgICAgICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgICAgIH1cbiAgICAgIH07XG4gICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIGN1cnJlbnRCZ20gPSB7a2V5LCBzb3VyY2UsIGdhaW59O1xuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucyA9IHt9KTogdm9pZCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgaWYgKGN1cnJlbnRCZ20/LmtleSA9PT0ga2V5T3JVcmwgfHwgbG9hZGluZ0JnbUtleSA9PT0ga2V5T3JVcmwpIHJldHVybjtcbiAgICBzdG9wQmdtKG9wdHMuZmFkZU1zID8/IDApO1xuICAgIGNvbnN0IGdlbiA9ICsrYmdtR2VuZXJhdGlvbjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgcGVuZGluZ0JnbSA9IHtrZXk6IGtleU9yVXJsLCBvcHRzfTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgc3RhcnRCZ21Ob3coa2V5T3JVcmwsIG9wdHMsIGdlbik7XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiB1bmxvY2soKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuO1xuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGF3YWl0IGF1ZGlvQ3R4LnJlc3VtZSgpO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAncnVubmluZycpIHtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBpZiAocGVuZGluZ0JnbSAmJiAhZGlzcG9zZWQpIHtcbiAgICAgICAgY29uc3Qge2tleSwgb3B0c30gPSBwZW5kaW5nQmdtO1xuICAgICAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICAgICAgc3RhcnRCZ21Ob3coa2V5LCBvcHRzLCBiZ21HZW5lcmF0aW9uKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgaWYgKHdpbj8uYWRkRXZlbnRMaXN0ZW5lcikge1xuICAgIGNvbnN0IG9uR2VzdHVyZSA9ICgpID0+IHtcbiAgICAgIHZvaWQgdW5sb2NrKCk7XG4gICAgfTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgfVxuXG4gIHJldHVybiB7XG4gICAgZ2V0IGNvbnRleHQoKSB7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0sXG4gICAgZ2V0IGJnbUdhaW4oKSB7XG4gICAgICByZXR1cm4gYmdtR2FpbjtcbiAgICB9LFxuICAgIGdldCBzZnhHYWluKCkge1xuICAgICAgcmV0dXJuIHNmeEdhaW47XG4gICAgfSxcbiAgICB1bmxvY2ssXG4gICAgYXN5bmMgbG9hZCh0cmFja3MpIHtcbiAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIHtsb2FkZWQ6IFtdLCBmYWlsZWQ6IE9iamVjdC5rZXlzKHRyYWNrcyl9O1xuICAgICAgY29uc3QgbG9hZGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgY29uc3QgZmFpbGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICAgIE9iamVjdC5lbnRyaWVzKHRyYWNrcykubWFwKChba2V5LCB1cmxdKSA9PiB7XG4gICAgICAgICAgcmVnaXN0ZXJlZEtleXMuYWRkKGtleSk7XG4gICAgICAgICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICAgICAgICBjb25zdCBieXRlcyA9IGF3YWl0IGZldGNoQnl0ZXModXJsKTtcbiAgICAgICAgICAgIGlmICghYnl0ZXMgfHwgZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgaWYgKGN0eCkge1xuICAgICAgICAgICAgICB0cnkge1xuICAgICAgICAgICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGN0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICAgICAgICAgIGlmIChkaXNwb3NlZCkge1xuICAgICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgZGVjb2RlZC5zZXQoa2V5LCBidWYpO1xuICAgICAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9IGNhdGNoIHtcbiAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICAgICAgcmF3Qnl0ZXMuc2V0KGtleSwgYnl0ZXMpO1xuICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICB9KSgpO1xuICAgICAgICAgIGNvbnN0IHRyYWNrZWQgPSB0YXNrLmZpbmFsbHkoKCkgPT4ge1xuICAgICAgICAgICAgaWYgKHBlbmRpbmdMb2Fkcy5nZXQoa2V5KSA9PT0gdHJhY2tlZCkge1xuICAgICAgICAgICAgICBwZW5kaW5nTG9hZHMuZGVsZXRlKGtleSk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfSk7XG4gICAgICAgICAgcGVuZGluZ0xvYWRzLnNldChrZXksIHRyYWNrZWQpO1xuICAgICAgICAgIHJldHVybiB0cmFja2VkO1xuICAgICAgICB9KSxcbiAgICAgICk7XG4gICAgICByZXR1cm4ge2xvYWRlZCwgZmFpbGVkfTtcbiAgICB9LFxuICAgIHBsYXlCZ20sXG4gICAgc3RvcEJnbSxcbiAgICBwbGF5U2Z4KGtleU9yVXJsLCBvcHRzID0ge30pIHtcbiAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCkgcmV0dXJuO1xuICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJyB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgY29uc3QgbWluR2FwID0gb3B0cy5taW5HYXBNcyA/PyBkZWZhdWx0U2Z4TWluR2FwTXM7XG4gICAgICBjb25zdCB0ID0gbm93KCk7XG4gICAgICBjb25zdCBwcmV2ID0gbGFzdFNmeEF0LmdldChrZXlPclVybCk7XG4gICAgICBpZiAobWluR2FwID4gMCAmJiBwcmV2ICE9PSB1bmRlZmluZWQgJiYgdCAtIHByZXYgPCBtaW5HYXApIHJldHVybjtcbiAgICAgIGxhc3RTZnhBdC5zZXQoa2V5T3JVcmwsIHQpO1xuXG4gICAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5T3JVcmwpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQgfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICAgIGNvbnN0IGJhc2VSYXRlID0gb3B0cy5yYXRlID8/IDE7XG4gICAgICAgIGNvbnN0IGppdHRlciA9IG9wdHMuaml0dGVyID8/IDA7XG4gICAgICAgIGlmIChzb3VyY2UucGxheWJhY2tSYXRlKSB7XG4gICAgICAgICAgc291cmNlLnBsYXliYWNrUmF0ZS52YWx1ZSA9XG4gICAgICAgICAgICBqaXR0ZXIgPiAwXG4gICAgICAgICAgICAgID8gTWF0aC5tYXgoMC4yNSwgYmFzZVJhdGUgKyAoTWF0aC5yYW5kb20oKSAqIDIgLSAxKSAqIGppdHRlcilcbiAgICAgICAgICAgICAgOiBiYXNlUmF0ZTtcbiAgICAgICAgfVxuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgICAgZ2Fpbi5jb25uZWN0KHNmeEdhaW4pO1xuICAgICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIH0pO1xuICAgIH0sXG4gICAgc2V0TXV0ZWQobmV4dCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSBCb29sZWFuKG5leHQpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgfSxcbiAgICB0b2dnbGVNdXRlKCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSAhbXV0ZWQ7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICAgIHJldHVybiBtdXRlZDtcbiAgICB9LFxuICAgIGlzTXV0ZWQ6ICgpID0+IG11dGVkLFxuICAgIHNldEJnbVZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIGJnbVZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgc2V0U2Z4Vm9sdW1lKHZvbHVtZSkge1xuICAgICAgc2Z4Vm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBkaXNwb3NlKCkge1xuICAgICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgICAgc3RvcEJnbSgpO1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGNvbnN0IHRvQ2xvc2UgPSBjdHg7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgbWFzdGVyR2FpbiA9IG51bGw7XG4gICAgICBiZ21HYWluID0gbnVsbDtcbiAgICAgIHNmeEdhaW4gPSBudWxsO1xuICAgICAgdm9pZCB0b0Nsb3NlPy5jbG9zZT8uKCkuY2F0Y2goKCkgPT4ge30pO1xuICAgIH0sXG4gIH07XG59XG4iLCAiaW1wb3J0IHsgY3JlYXRlQXVkaW8sIHR5cGUgQXVkaW9NYW5hZ2VyIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpbyc7XG5cbmV4cG9ydCBjbGFzcyBBdWRpb0NvbnRyb2xsZXIge1xuICBwcml2YXRlIGF1ZGlvOiBBdWRpb01hbmFnZXI7XG4gIHByaXZhdGUgbG9hZGVkID0gZmFsc2U7XG4gIHByaXZhdGUgYmdtU3RhcnRlZCA9IGZhbHNlO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHRoaXMuYXVkaW8gPSBjcmVhdGVBdWRpbyh7XG4gICAgICBiZ21Wb2x1bWU6IDAuMzQsXG4gICAgICBzZnhWb2x1bWU6IDAuNjIsXG4gICAgICBtdXRlU3RvcmFnZUtleTogJ2hlbGl4X3BpdF9jcmV3X211dGVkJyxcbiAgICAgIGRlZmF1bHRTZnhNaW5HYXBNczogNDUsXG4gICAgfSk7XG4gIH1cblxuICBhc3luYyBwcmVsb2FkKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmICh0aGlzLmxvYWRlZCkgcmV0dXJuO1xuICAgIHRoaXMubG9hZGVkID0gdHJ1ZTtcbiAgICBhd2FpdCB0aGlzLmF1ZGlvLmxvYWQoe1xuICAgICAgYmdtOiAnYXNzZXRzL2F1ZGlvL2JnbV9oZWxpeC5tcDMnLFxuICAgICAgc2VsZWN0OiAnYXNzZXRzL2F1ZGlvL3NmeF9zZWxlY3Qud2F2JyxcbiAgICAgIGRpc3BhdGNoOiAnYXNzZXRzL2F1ZGlvL3NmeF9kaXNwYXRjaC53YXYnLFxuICAgICAgcmVwYWlyOiAnYXNzZXRzL2F1ZGlvL3NmeF9yZXBhaXIud2F2JyxcbiAgICAgIHdyb25nOiAnYXNzZXRzL2F1ZGlvL3NmeF93cm9uZ190b29sLndhdicsXG4gICAgICBtdXRhdGlvbjogJ2Fzc2V0cy9hdWRpby9zZnhfbXV0YXRpb24ud2F2JyxcbiAgICAgIGFsYXJtOiAnYXNzZXRzL2F1ZGlvL3NmeF9hbGFybS53YXYnLFxuICAgICAgZmxhcmU6ICdhc3NldHMvYXVkaW8vc2Z4X2ZsYXJlLndhdicsXG4gICAgICBzaGllbGQ6ICdhc3NldHMvYXVkaW8vc2Z4X3NoaWVsZC53YXYnLFxuICAgICAgdmVudDogJ2Fzc2V0cy9hdWRpby9zZnhfdmVudC53YXYnLFxuICAgICAgY3ljbGU6ICdhc3NldHMvYXVkaW8vc2Z4X2N5Y2xlX2NvbXBsZXRlLndhdicsXG4gICAgfSk7XG4gIH1cblxuICB1bmxvY2tBbmRTdGFydEJnbSgpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnVubG9jaygpO1xuICAgIGlmICghdGhpcy5iZ21TdGFydGVkKSB7XG4gICAgICB0aGlzLmJnbVN0YXJ0ZWQgPSB0cnVlO1xuICAgICAgdGhpcy5hdWRpby5wbGF5QmdtKCdiZ20nLCB7IGxvb3A6IHRydWUsIHZvbHVtZTogMC4zNCwgZmFkZU1zOiA2MDAgfSk7XG4gICAgfVxuICB9XG5cbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuIHtcbiAgICB0aGlzLmF1ZGlvLnVubG9jaygpO1xuICAgIHJldHVybiB0aGlzLmF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgfVxuXG4gIGlzTXV0ZWQoKTogYm9vbGVhbiB7XG4gICAgcmV0dXJuIHRoaXMuYXVkaW8uaXNNdXRlZCgpO1xuICB9XG5cbiAgcGxheVNlbGVjdCgpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ3NlbGVjdCcsIHsgdm9sdW1lOiAwLjUsIHJhdGU6IDEuMCwgaml0dGVyOiAwLjA0IH0pO1xuICB9XG5cbiAgcGxheURpc3BhdGNoKHRvb2xJbmRleDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgcmF0ZSA9IDAuOTQgKyB0b29sSW5kZXggKiAwLjE7XG4gICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdkaXNwYXRjaCcsIHsgdm9sdW1lOiAwLjUyLCByYXRlLCBqaXR0ZXI6IDAuMDMgfSk7XG4gIH1cblxuICAvKipcbiAgICogVXB3YXJkLXBpdGNoIGNoaW1lIHN5bmNocm9uaXplZCB3aXRoIHRoZSBzbW9vdGggZ2Vub21lIGludGVncml0eSBiYXIgZmlsbC5cbiAgICovXG4gIHBsYXlSZXBhaXJDb21wbGV0ZShzdHJlYWs6IG51bWJlciwgaW50ZWdyaXR5UmF0aW86IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IHN0cmVha0Jvb3N0ID0gTWF0aC5taW4oc3RyZWFrLCAxMCkgKiAwLjA0NTtcbiAgICBjb25zdCBpbnRlZ3JpdHlCb29zdCA9IGludGVncml0eVJhdGlvICogMC4xNDtcbiAgICBjb25zdCByYXRlID0gTWF0aC5taW4oMS42MiwgMC45NCArIHN0cmVha0Jvb3N0ICsgaW50ZWdyaXR5Qm9vc3QpO1xuICAgIHRoaXMuYXVkaW8ucGxheVNmeCgncmVwYWlyJywgeyB2b2x1bWU6IDAuNzIsIHJhdGUsIG1pbkdhcE1zOiA2MCB9KTtcbiAgfVxuXG4gIHBsYXlXcm9uZ1Rvb2woKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby5wbGF5U2Z4KCd3cm9uZycsIHsgdm9sdW1lOiAwLjU4LCByYXRlOiAxLjAgfSk7XG4gIH1cblxuICBwbGF5TXV0YXRpb24oKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdtdXRhdGlvbicsIHsgdm9sdW1lOiAwLjc1LCByYXRlOiAxLjAgfSk7XG4gIH1cblxuICBwbGF5QWxhcm0oKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdhbGFybScsIHsgdm9sdW1lOiAwLjY1LCByYXRlOiAxLjAgfSk7XG4gIH1cblxuICBwbGF5RmxhcmUoKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdmbGFyZScsIHsgdm9sdW1lOiAwLjYyLCByYXRlOiAxLjAgfSk7XG4gIH1cblxuICBwbGF5U2hpZWxkKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnc2hpZWxkJywgeyB2b2x1bWU6IDAuNzIsIHJhdGU6IDEuMCB9KTtcbiAgfVxuXG4gIHBsYXlWZW50KGhlYXRSYXRpbzogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgcmF0ZSA9IDAuOSArICgxIC0gaGVhdFJhdGlvKSAqIDAuMzU7XG4gICAgdGhpcy5hdWRpby5wbGF5U2Z4KCd2ZW50JywgeyB2b2x1bWU6IDAuNjgsIHJhdGUsIG1pbkdhcE1zOiA0MCB9KTtcbiAgfVxuXG4gIHBsYXlDeWNsZUNvbXBsZXRlKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnY3ljbGUnLCB7IHZvbHVtZTogMC43NiwgcmF0ZTogMS4wIH0pO1xuICB9XG5cbiAgZGlzcG9zZSgpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLmRpc3Bvc2UoKTtcbiAgfVxufVxuIiwgImltcG9ydCB7IFNhdmVEYXRhLCBUb29sQ29uZmlnLCBUb29sSWQgfSBmcm9tICcuL3R5cGVzJztcblxuZXhwb3J0IGNvbnN0IFRPT0xfT1JERVI6IFRvb2xJZFtdID0gWydleGNpc2lvbicsICdwbGFzbWEnLCAnbGlnYXNlJ107XG5cbmV4cG9ydCBjb25zdCBUT09MUzogUmVjb3JkPFRvb2xJZCwgVG9vbENvbmZpZz4gPSB7XG4gIGV4Y2lzaW9uOiB7XG4gICAgaWQ6ICdleGNpc2lvbicsXG4gICAgbmFtZTogJ0VYQ0lTSU9OJyxcbiAgICBrZXlMYWJlbDogJzEnLFxuICAgIHNwcml0ZUtleTogJ2JvdF9leGNpc2lvbicsXG4gICAgY29sb3I6IDB4MzhlMmZmLFxuICAgIGhleENvbG9yOiAnIzM4ZTJmZicsXG4gICAgZGltZXJEdXJhdGlvbjogMS4zNSxcbiAgICBicmVha0R1cmF0aW9uOiAyLjM1LFxuICAgIGhlYXRDb3N0OiA2LFxuICAgIGhlYWxCb251czogNCxcbiAgfSxcbiAgcGxhc21hOiB7XG4gICAgaWQ6ICdwbGFzbWEnLFxuICAgIG5hbWU6ICdQTEFTTUEgMngnLFxuICAgIGtleUxhYmVsOiAnMicsXG4gICAgc3ByaXRlS2V5OiAnYm90X3BsYXNtYScsXG4gICAgY29sb3I6IDB4ZmYzZGI4LFxuICAgIGhleENvbG9yOiAnI2ZmM2RiOCcsXG4gICAgZGltZXJEdXJhdGlvbjogMC42MiwgLy8gVHdpY2UgYXMgZmFzdCBvbiBzdHViYm9ybiB0aHltaW5lIGRpbWVyc1xuICAgIGJyZWFrRHVyYXRpb246IDAsICAgIC8vIENhbm5vdCB3ZWxkIGRvdWJsZS1zdHJhbmQgYnJlYWtzXG4gICAgaGVhdENvc3Q6IDE2LFxuICAgIGhlYWxCb251czogNSxcbiAgfSxcbiAgbGlnYXNlOiB7XG4gICAgaWQ6ICdsaWdhc2UnLFxuICAgIG5hbWU6ICdMSUdBU0UnLFxuICAgIGtleUxhYmVsOiAnMycsXG4gICAgc3ByaXRlS2V5OiAnYm90X2xpZ2FzZScsXG4gICAgY29sb3I6IDB4MmVmZjljLFxuICAgIGhleENvbG9yOiAnIzJlZmY5YycsXG4gICAgZGltZXJEdXJhdGlvbjogMS45NSxcbiAgICBicmVha0R1cmF0aW9uOiAwLjg1LCAvLyBSYXBpZGx5IHNlYWxzIGRvdWJsZS1zdHJhbmQgYnJlYWtzXG4gICAgaGVhdENvc3Q6IDksXG4gICAgaGVhbEJvbnVzOiA3LFxuICB9LFxufTtcblxuZXhwb3J0IGNvbnN0IEdBTUVfQ09ORklHID0ge1xuICBpbml0aWFsSW50ZWdyaXR5OiAxMDAsXG4gIGN5Y2xlRHVyYXRpb25CYXNlOiA0MixcbiAgYmFzZVNjcm9sbFNwZWVkOiAxMDgsICAgICAgICAvLyBweC9zZWMgb24gcmVmZXJlbmNlIDEyODBweCB3aWR0aFxuICBtYXhTY3JvbGxTcGVlZDogMjE1LFxuICBkaW1lck11dGF0aW9uUGVuYWx0eTogMTMsXG4gIGJyZWFrTXV0YXRpb25QZW5hbHR5OiAyMSxcbiAgZGltZXJTY29yZTogMTIwLFxuICBicmVha1Njb3JlOiAxODAsXG4gIGZsYXJlQmxvY2tTY29yZTogMTUwLFxuICBjb29sYW50Qm9udXNTY29yZTogMTAwLFxuICBjeWNsZUJvbnVzU2NvcmU6IDMwMCxcbiAgaGVhdFBhc3NpdmVDb29sUmF0ZTogNC41LCAgICAvLyBwZXIgc2Vjb25kIHdoZW4gbm90IG92ZXJoZWF0ZWRcbiAgdmVudFRhcENvb2xBbW91bnQ6IDI0LCAgICAgICAvLyBoZWF0IGJsZWQgcGVyIHRhcFxuICBvdmVyaGVhdFRocmVzaG9sZDogNzYsXG4gIG92ZXJoZWF0UmVjb3ZlclRocmVzaG9sZDogMzgsXG4gIGFsYXJtRHVyYXRpb246IDQuNSxcbiAgZmxhcmVXYXJuaW5nRHVyYXRpb246IDIuMixcbiAgc2hpZWxkRHVyYXRpb246IDIuNixcbn07XG5cbmV4cG9ydCBjb25zdCBERUZBVUxUX1NBVkU6IFNhdmVEYXRhID0ge1xuICBzY2hlbWFWZXJzaW9uOiAxLFxuICBoaWdoU2NvcmU6IDAsXG4gIGJlc3RDeWNsZTogMSxcbiAgdG90YWxSZXBhaXJzOiAwLFxufTtcbiIsICJpbXBvcnQgUGhhc2VyIGZyb20gJ3BoYXNlcic7XG5pbXBvcnQgeyBBdWRpb0NvbnRyb2xsZXIgfSBmcm9tICcuLi9hdWRpb01hbmFnZXInO1xuaW1wb3J0IHsgR0FNRV9DT05GSUcsIFRPT0xfT1JERVIsIFRPT0xTIH0gZnJvbSAnLi4vY29uZmlnJztcbmltcG9ydCB7XG4gIERhbWFnZUtpbmQsXG4gIERhbWFnZU5vZGUsXG4gIEVuZXJneVB1bHNlLFxuICBHYW1lU3RhdGVTbmFwc2hvdCxcbiAgR2FtZVN0YXRzLFxuICBIYXphcmRTdGF0ZSxcbiAgUmF5U3RyaWtlLFxuICBSZXBhaXJCb3RFbnRpdHksXG4gIFNjcmVlblN0YXRlLFxuICBUb29sSWQsXG59IGZyb20gJy4uL3R5cGVzJztcbmltcG9ydCB7IEh1ZENvbnRyb2xsZXIgfSBmcm9tICcuLi91aSc7XG5cbmludGVyZmFjZSBQYXJ0aWNsZVNwYXJrIHtcbiAgeDogbnVtYmVyO1xuICB5OiBudW1iZXI7XG4gIHZ4OiBudW1iZXI7XG4gIHZ5OiBudW1iZXI7XG4gIGxpZmU6IG51bWJlcjtcbiAgbWF4TGlmZTogbnVtYmVyO1xuICBzaXplOiBudW1iZXI7XG4gIGNvbG9yOiBudW1iZXI7XG59XG5cbmludGVyZmFjZSBGbG9hdGluZ0xhYmVsIHtcbiAgeDogbnVtYmVyO1xuICB5OiBudW1iZXI7XG4gIHZ5OiBudW1iZXI7XG4gIGxpZmU6IG51bWJlcjtcbiAgbWF4TGlmZTogbnVtYmVyO1xuICB0ZXh0T2JqOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbn1cblxuZXhwb3J0IGNsYXNzIEhlbGl4U2NlbmUgZXh0ZW5kcyBQaGFzZXIuU2NlbmUge1xuICBwcml2YXRlIGF1ZGlvITogQXVkaW9Db250cm9sbGVyO1xuICBwcml2YXRlIGh1ZCE6IEh1ZENvbnRyb2xsZXI7XG4gIHByaXZhdGUgb25QZXJzaXN0UmVjb3JkITogKHNjb3JlOiBudW1iZXIsIGN5Y2xlOiBudW1iZXIsIHJlcGFpcnM6IG51bWJlcikgPT4gdm9pZDtcblxuICBwcml2YXRlIHNjcmVlbjogU2NyZWVuU3RhdGUgPSAndGl0bGUnO1xuICBwcml2YXRlIHBhdXNlZCA9IGZhbHNlO1xuXG4gIC8vIExheW91dCBtZXRyaWNzXG4gIHByaXZhdGUgdmlld1cgPSAxMjgwO1xuICBwcml2YXRlIHZpZXdIID0gNzIwO1xuICBwcml2YXRlIGhlbGl4WSA9IDM2MDtcbiAgcHJpdmF0ZSBoZWxpeEFtcCA9IDk2O1xuICBwcml2YXRlIGhlbGl4RnJlcSA9IDAuMDExNTtcbiAgcHJpdmF0ZSBnYXRlWCA9IDE2NTtcbiAgcHJpdmF0ZSBkb2NrWCA9IDExMDtcbiAgcHJpdmF0ZSBkb2NrWSA9IDYwMDtcblxuICAvLyBEaXNwbGF5IG9iamVjdHNcbiAgcHJpdmF0ZSBiZ1RpbGUhOiBQaGFzZXIuR2FtZU9iamVjdHMuVGlsZVNwcml0ZTtcbiAgcHJpdmF0ZSBoZWxpeEdmeCE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBmeEdmeCE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBvdmVybGF5R2Z4ITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIGdhdGVTcHJpdGUhOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHByaXZhdGUgcmV0aWNsZUdmeCE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcblxuICAvLyBTaW11bGF0aW9uIHN0YXRlXG4gIHByaXZhdGUgc2ltVGltZSA9IDA7XG4gIHByaXZhdGUgc2Nyb2xsT2Zmc2V0ID0gMDtcbiAgcHJpdmF0ZSBuZXh0RW50aXR5SWQgPSAxO1xuICBwcml2YXRlIGFjdGl2ZVRvb2w6IFRvb2xJZCA9ICdleGNpc2lvbic7XG4gIHByaXZhdGUgc3Bhd25UaW1lciA9IDAuODtcbiAgcHJpdmF0ZSBwdWxzZVNwYXduVGltZXIgPSAwLjI1O1xuICBwcml2YXRlIGFsYXJtSml0dGVyVGltZXIgPSAwO1xuXG4gIHByaXZhdGUgZGFtYWdlczogRGFtYWdlTm9kZVtdID0gW107XG4gIHByaXZhdGUgYm90czogUmVwYWlyQm90RW50aXR5W10gPSBbXTtcbiAgcHJpdmF0ZSByYXlzOiBSYXlTdHJpa2VbXSA9IFtdO1xuICBwcml2YXRlIHB1bHNlczogRW5lcmd5UHVsc2VbXSA9IFtdO1xuICBwcml2YXRlIHNwYXJrczogUGFydGljbGVTcGFya1tdID0gW107XG4gIHByaXZhdGUgZmxvYXRpbmdMYWJlbHM6IEZsb2F0aW5nTGFiZWxbXSA9IFtdO1xuXG4gIHByaXZhdGUgc3RhdHMhOiBHYW1lU3RhdHM7XG4gIHByaXZhdGUgaGF6YXJkcyE6IEhhemFyZFN0YXRlO1xuICBwcml2YXRlIHNhdmVkSGlnaFNjb3JlID0gMDtcblxuICAvLyBHYW1lcGFkIHZpcnR1YWwgY3Vyc29yXG4gIHByaXZhdGUgcGFkQ3Vyc29yWCA9IDY0MDtcbiAgcHJpdmF0ZSBwYWRDdXJzb3JZID0gMzYwO1xuICBwcml2YXRlIHBhZEFjdGl2ZSA9IGZhbHNlO1xuICBwcml2YXRlIHBhZFByZXZCdXR0b25zOiBib29sZWFuW10gPSBbXTtcblxuICBwcml2YXRlIGh1ZFN5bmNBY2MgPSAwO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHN1cGVyKHsga2V5OiAnSGVsaXhTY2VuZScgfSk7XG4gIH1cblxuICBjb25maWd1cmUoXG4gICAgYXVkaW86IEF1ZGlvQ29udHJvbGxlcixcbiAgICBodWQ6IEh1ZENvbnRyb2xsZXIsXG4gICAgaW5pdGlhbEhpZ2hTY29yZTogbnVtYmVyLFxuICAgIG9uUGVyc2lzdFJlY29yZDogKHNjb3JlOiBudW1iZXIsIGN5Y2xlOiBudW1iZXIsIHJlcGFpcnM6IG51bWJlcikgPT4gdm9pZCxcbiAgKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpbyA9IGF1ZGlvO1xuICAgIHRoaXMuaHVkID0gaHVkO1xuICAgIHRoaXMuc2F2ZWRIaWdoU2NvcmUgPSBpbml0aWFsSGlnaFNjb3JlO1xuICAgIHRoaXMub25QZXJzaXN0UmVjb3JkID0gb25QZXJzaXN0UmVjb3JkO1xuICB9XG5cbiAgcHJlbG9hZCgpOiB2b2lkIHtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2NlbGxfYmFja2Ryb3AnLCAnYXNzZXRzL2JhY2tncm91bmRzL2NlbGxfYmFja2Ryb3AucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdib3RfZXhjaXNpb24nLCAnYXNzZXRzL3Nwcml0ZXMvYm90X2V4Y2lzaW9uLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnYm90X3BsYXNtYScsICdhc3NldHMvc3ByaXRlcy9ib3RfcGxhc21hLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnYm90X2xpZ2FzZScsICdhc3NldHMvc3ByaXRlcy9ib3RfbGlnYXNlLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnbWl0b3Npc19nYXRlJywgJ2Fzc2V0cy9zcHJpdGVzL21pdG9zaXNfZ2F0ZS5wbmcnKTtcbiAgfVxuXG4gIGNyZWF0ZSgpOiB2b2lkIHtcbiAgICB0aGlzLnZpZXdXID0gdGhpcy5zY2FsZS53aWR0aDtcbiAgICB0aGlzLnZpZXdIID0gdGhpcy5zY2FsZS5oZWlnaHQ7XG5cbiAgICAvLyAxLiBQYXJhbGxheCBjZWxsdWxhciBiYWNrZHJvcFxuICAgIHRoaXMuYmdUaWxlID0gdGhpcy5hZGQudGlsZVNwcml0ZSgwLCAwLCB0aGlzLnZpZXdXLCB0aGlzLnZpZXdILCAnY2VsbF9iYWNrZHJvcCcpO1xuICAgIHRoaXMuYmdUaWxlLnNldE9yaWdpbigwLCAwKTtcbiAgICB0aGlzLmJnVGlsZS5zZXREZXB0aCgwKTtcblxuICAgIC8vIDIuIE1haW4gbHVtaW5vdXMgRE5BIGhlbGl4IGxheWVyXG4gICAgdGhpcy5oZWxpeEdmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoMTApO1xuXG4gICAgLy8gMy4gTWl0b3NpcyBDaGVja3BvaW50IEdhdGUgcHlsb25cbiAgICB0aGlzLmdhdGVTcHJpdGUgPSB0aGlzLmFkZC5pbWFnZSh0aGlzLmdhdGVYLCB0aGlzLmhlbGl4WSwgJ21pdG9zaXNfZ2F0ZScpO1xuICAgIHRoaXMuZ2F0ZVNwcml0ZS5zZXREZXB0aCgxNSk7XG5cbiAgICAvLyA0LiBQYXJ0aWNsZXMsIHJheXMsIHNoaWVsZHMsIHByb2dyZXNzIHJpbmdzXG4gICAgdGhpcy5meEdmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoMjUpO1xuXG4gICAgLy8gNS4gU29sYXIgZmxhcmUgJiBhbGFybSBzY3JlZW4gb3ZlcmxheXNcbiAgICB0aGlzLm92ZXJsYXlHZnggPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDQwKTtcblxuICAgIC8vIDYuIEdhbWVwYWQgdGFyZ2V0aW5nIHJldGljbGVcbiAgICB0aGlzLnJldGljbGVHZnggPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDQ1KTtcblxuICAgIHRoaXMucmVzZXRSdW5TdGF0ZSgpO1xuICAgIHRoaXMubGF5b3V0KHRoaXMudmlld1csIHRoaXMudmlld0gpO1xuXG4gICAgLy8gQmluZCBpbnB1dCBsaXN0ZW5lcnNcbiAgICB0aGlzLmlucHV0Lm9uKCdwb2ludGVyZG93bicsIHRoaXMuaGFuZGxlUG9pbnRlckRvd24sIHRoaXMpO1xuICAgIHRoaXMuaW5wdXQua2V5Ym9hcmQ/Lm9uKCdrZXlkb3duJywgdGhpcy5oYW5kbGVLZXlEb3duLCB0aGlzKTtcblxuICAgIHRoaXMuc2NhbGUub24oJ3Jlc2l6ZScsIHRoaXMuaGFuZGxlUmVzaXplLCB0aGlzKTtcbiAgICB0aGlzLmV2ZW50cy5vbmNlKCdzaHV0ZG93bicsICgpID0+IHtcbiAgICAgIHRoaXMuc2NhbGUub2ZmKCdyZXNpemUnLCB0aGlzLmhhbmRsZVJlc2l6ZSwgdGhpcyk7XG4gICAgICB0aGlzLmlucHV0Lm9mZigncG9pbnRlcmRvd24nLCB0aGlzLmhhbmRsZVBvaW50ZXJEb3duLCB0aGlzKTtcbiAgICAgIHRoaXMuaW5wdXQua2V5Ym9hcmQ/Lm9mZigna2V5ZG93bicsIHRoaXMuaGFuZGxlS2V5RG93biwgdGhpcyk7XG4gICAgICB0aGlzLmNsZWFyRW50aXRpZXMoKTtcbiAgICB9KTtcblxuICAgIC8vIEVuYWJsZSB0aXRsZSBDVEEgbm93IHRoYXQgc2NlbmUgaXMgZnVsbHkgcmVhZHlcbiAgICB0aGlzLmh1ZC5zZXRSZWFkeSh0aGlzLnNhdmVkSGlnaFNjb3JlKTtcbiAgICB0aGlzLmh1ZC5zZXRTY3JlZW4oJ3RpdGxlJywgdGhpcy5zdGF0cyk7XG4gIH1cblxuICBwcml2YXRlIGNsZWFyRW50aXRpZXMoKTogdm9pZCB7XG4gICAgZm9yIChjb25zdCBib3Qgb2YgdGhpcy5ib3RzKSB7XG4gICAgICBib3Quc3ByaXRlLmRlc3Ryb3koKTtcbiAgICB9XG4gICAgdGhpcy5ib3RzID0gW107XG4gICAgZm9yIChjb25zdCBmbCBvZiB0aGlzLmZsb2F0aW5nTGFiZWxzKSB7XG4gICAgICBmbC50ZXh0T2JqLmRlc3Ryb3koKTtcbiAgICB9XG4gICAgdGhpcy5mbG9hdGluZ0xhYmVscyA9IFtdO1xuICAgIHRoaXMuZGFtYWdlcyA9IFtdO1xuICAgIHRoaXMucmF5cyA9IFtdO1xuICAgIHRoaXMucHVsc2VzID0gW107XG4gICAgdGhpcy5zcGFya3MgPSBbXTtcbiAgfVxuXG4gIHByaXZhdGUgcmVzZXRSdW5TdGF0ZSgpOiB2b2lkIHtcbiAgICB0aGlzLmNsZWFyRW50aXRpZXMoKTtcbiAgICB0aGlzLnNpbVRpbWUgPSAwO1xuICAgIHRoaXMuc2Nyb2xsT2Zmc2V0ID0gMDtcbiAgICB0aGlzLmFjdGl2ZVRvb2wgPSAnZXhjaXNpb24nO1xuICAgIHRoaXMuc3Bhd25UaW1lciA9IDAuNztcbiAgICB0aGlzLnB1bHNlU3Bhd25UaW1lciA9IDAuMjtcbiAgICB0aGlzLmFsYXJtSml0dGVyVGltZXIgPSAwO1xuICAgIHRoaXMucGF1c2VkID0gZmFsc2U7XG5cbiAgICB0aGlzLnN0YXRzID0ge1xuICAgICAgc2NvcmU6IDAsXG4gICAgICBoaWdoU2NvcmU6IHRoaXMuc2F2ZWRIaWdoU2NvcmUsXG4gICAgICBpbnRlZ3JpdHk6IEdBTUVfQ09ORklHLmluaXRpYWxJbnRlZ3JpdHksXG4gICAgICBkaXNwbGF5SW50ZWdyaXR5OiBHQU1FX0NPTkZJRy5pbml0aWFsSW50ZWdyaXR5LFxuICAgICAgY3ljbGU6IDEsXG4gICAgICBjeWNsZVRpbWVMZWZ0OiBHQU1FX0NPTkZJRy5jeWNsZUR1cmF0aW9uQmFzZSxcbiAgICAgIGN5Y2xlRHVyYXRpb246IEdBTUVfQ09ORklHLmN5Y2xlRHVyYXRpb25CYXNlLFxuICAgICAgcmVwYWlyZWRDb3VudDogMCxcbiAgICAgIG11dGF0aW9uc0NvdW50OiAwLFxuICAgICAgc3RyZWFrOiAwLFxuICAgICAgYmVzdFN0cmVhazogMCxcbiAgICB9O1xuXG4gICAgdGhpcy5oYXphcmRzID0ge1xuICAgICAgYWxhcm1UaW1lcjogMCxcbiAgICAgIGFsYXJtQ29vbGRvd246IDE0LFxuICAgICAgZmxhcmVQaGFzZTogJ25vbmUnLFxuICAgICAgZmxhcmVUaW1lcjogMCxcbiAgICAgIGZsYXJlSW50ZW5zaXR5OiAwLFxuICAgICAgc2hpZWxkQWN0aXZlOiBmYWxzZSxcbiAgICAgIHNoaWVsZFRpbWVyOiAwLFxuICAgICAgaGVhdDogMTAsXG4gICAgICBvdmVyaGVhdGVkOiBmYWxzZSxcbiAgICAgIHZlbnRDb29sZG93bjogMCxcbiAgICAgIG5leHRIYXphcmRDb29sZG93bjogMTEsXG4gICAgfTtcbiAgfVxuXG4gIHByaXZhdGUgaGFuZGxlUmVzaXplKGdhbWVTaXplOiBQaGFzZXIuU3RydWN0cy5TaXplKTogdm9pZCB7XG4gICAgdGhpcy5sYXlvdXQoZ2FtZVNpemUud2lkdGgsIGdhbWVTaXplLmhlaWdodCk7XG4gIH1cblxuICBwcml2YXRlIGxheW91dCh3OiBudW1iZXIsIGg6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMudmlld1cgPSBNYXRoLm1heCgzMjAsIHcpO1xuICAgIHRoaXMudmlld0ggPSBNYXRoLm1heCgyNDAsIGgpO1xuXG4gICAgaWYgKHRoaXMuYmdUaWxlKSB7XG4gICAgICB0aGlzLmJnVGlsZS5zZXRTaXplKHRoaXMudmlld1csIHRoaXMudmlld0gpO1xuICAgICAgY29uc3Qgc2NhbGVZID0gdGhpcy52aWV3SCAvIDEwMjQ7XG4gICAgICB0aGlzLmJnVGlsZS5zZXRUaWxlU2NhbGUoc2NhbGVZLCBzY2FsZVkpO1xuICAgIH1cblxuICAgIHRoaXMuaGVsaXhZID0gdGhpcy52aWV3SCAqIDAuNDk7XG4gICAgdGhpcy5oZWxpeEFtcCA9IFBoYXNlci5NYXRoLkNsYW1wKHRoaXMudmlld0ggKiAwLjE0NSwgNDgsIDExMCk7XG4gICAgdGhpcy5oZWxpeEZyZXEgPSAwLjAxMTUgKiAoMTI4MCAvIE1hdGgubWF4KDY0MCwgdGhpcy52aWV3VykpO1xuICAgIHRoaXMuZ2F0ZVggPSBQaGFzZXIuTWF0aC5DbGFtcCh0aGlzLnZpZXdXICogMC4xMjUsIDcyLCAxODApO1xuICAgIHRoaXMuZG9ja1ggPSB0aGlzLnZpZXdXICogMC4zMjtcbiAgICB0aGlzLmRvY2tZID0gdGhpcy52aWV3SCAtIDcwO1xuXG4gICAgaWYgKHRoaXMuZ2F0ZVNwcml0ZSkge1xuICAgICAgY29uc3QgdGFyZ2V0R2F0ZUggPSBNYXRoLm1pbih0aGlzLnZpZXdIICogMC42MiwgdGhpcy5oZWxpeEFtcCAqIDMuMyk7XG4gICAgICBjb25zdCBzID0gdGFyZ2V0R2F0ZUggLyA1MTI7XG4gICAgICB0aGlzLmdhdGVTcHJpdGUuc2V0UG9zaXRpb24odGhpcy5nYXRlWCwgdGhpcy5oZWxpeFkpO1xuICAgICAgdGhpcy5nYXRlU3ByaXRlLnNldFNjYWxlKHMpO1xuICAgIH1cblxuICAgIHRoaXMucGFkQ3Vyc29yWCA9IFBoYXNlci5NYXRoLkNsYW1wKHRoaXMucGFkQ3Vyc29yWCwgdGhpcy5nYXRlWCArIDQwLCB0aGlzLnZpZXdXIC0gNDApO1xuICAgIHRoaXMucGFkQ3Vyc29yWSA9IFBoYXNlci5NYXRoLkNsYW1wKHRoaXMucGFkQ3Vyc29yWSwgODAsIHRoaXMudmlld0ggLSA5MCk7XG4gIH1cblxuICAvLyBQdWJsaWMgQVBJIGNhbGxlZCBieSBVSSAmIHdpbmRvdy5nYW1lXG4gIHN0YXJ0R2FtZSgpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgdGhpcy5hdWRpby5wbGF5U2VsZWN0KCk7XG4gICAgdGhpcy5yZXNldFJ1blN0YXRlKCk7XG4gICAgdGhpcy5zY3JlZW4gPSAncGxheWluZyc7XG4gICAgdGhpcy5odWQuc2V0U2NyZWVuKCdwbGF5aW5nJywgdGhpcy5zdGF0cyk7XG4gICAgdGhpcy5odWQuaGlkZUFsZXJ0KCk7XG4gICAgdGhpcy5odWQudXBkYXRlSHVkKHRoaXMuc3RhdHMsIHRoaXMuYWN0aXZlVG9vbCwgdGhpcy5oYXphcmRzKTtcblxuICAgIC8vIFNwYXduIGFuIGltbWVkaWF0ZSBmaXJzdCBVViBkaW1lciBzbyBhY3Rpb24gc3RhcnRzIHJpZ2h0IGF3YXlcbiAgICB0aGlzLnNwYXduRGFtYWdlKCdkaW1lcicsIHRoaXMudmlld1cgKiAwLjc4KTtcbiAgfVxuXG4gIHNlbGVjdFRvb2wodG9vbDogVG9vbElkKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcbiAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgdGhpcy5hY3RpdmVUb29sID0gdG9vbDtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTZWxlY3QoKTtcbiAgICB0aGlzLmh1ZC51cGRhdGVIdWQodGhpcy5zdGF0cywgdGhpcy5hY3RpdmVUb29sLCB0aGlzLmhhemFyZHMpO1xuICB9XG5cbiAgdHJpZ2dlclNoaWVsZCgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICBpZiAodGhpcy5oYXphcmRzLnNoaWVsZEFjdGl2ZSkgcmV0dXJuO1xuXG4gICAgdGhpcy5oYXphcmRzLnNoaWVsZEFjdGl2ZSA9IHRydWU7XG4gICAgdGhpcy5oYXphcmRzLnNoaWVsZFRpbWVyID0gR0FNRV9DT05GSUcuc2hpZWxkRHVyYXRpb247XG4gICAgdGhpcy5hdWRpby5wbGF5U2hpZWxkKCk7XG5cbiAgICBpZiAodGhpcy5oYXphcmRzLmZsYXJlUGhhc2UgPT09ICdhY3RpdmUnIHx8IHRoaXMuaGF6YXJkcy5mbGFyZVBoYXNlID09PSAnd2FybmluZycpIHtcbiAgICAgIGNvbnN0IHdhc0FjdGl2ZSA9IHRoaXMuaGF6YXJkcy5mbGFyZVBoYXNlID09PSAnYWN0aXZlJztcbiAgICAgIHRoaXMuaGF6YXJkcy5mbGFyZVBoYXNlID0gJ25vbmUnO1xuICAgICAgdGhpcy5oYXphcmRzLmZsYXJlVGltZXIgPSAwO1xuICAgICAgY29uc3QgYm9udXMgPSBHQU1FX0NPTkZJRy5mbGFyZUJsb2NrU2NvcmU7XG4gICAgICB0aGlzLnN0YXRzLnNjb3JlICs9IGJvbnVzO1xuICAgICAgdGhpcy5zdGF0cy5oaWdoU2NvcmUgPSBNYXRoLm1heCh0aGlzLnN0YXRzLmhpZ2hTY29yZSwgdGhpcy5zdGF0cy5zY29yZSk7XG4gICAgICB0aGlzLnNwYXduRmxvYXRpbmdUZXh0KFxuICAgICAgICB0aGlzLnZpZXdXICogMC41LFxuICAgICAgICB0aGlzLmhlbGl4WSAtIHRoaXMuaGVsaXhBbXAgLSAzMCxcbiAgICAgICAgd2FzQWN0aXZlID8gYFNPTEFSIEZMQVJFIFNISUVMREVEISArJHtib251c31gIDogYFBSRUVNUFRJVkUgU0hJRUxEISArJHtib251c31gLFxuICAgICAgICAnIzM4ZTJmZicsXG4gICAgICApO1xuICAgICAgdGhpcy5odWQuc2hvd0FsZXJ0KCdTT0xBUiBGTEFSRSBERUZMRUNURUQhJywgJ3N1Y2Nlc3MnLCAxODAwKTtcbiAgICAgIHRoaXMuZW1pdEJ1cnN0KHRoaXMudmlld1cgKiAwLjUsIHRoaXMuaGVsaXhZLCAweDM4ZTJmZiwgMjIpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnNwYXduRmxvYXRpbmdUZXh0KHRoaXMudmlld1cgKiAwLjUsIHRoaXMuaGVsaXhZIC0gdGhpcy5oZWxpeEFtcCAtIDI0LCAnQ09SRSBTSElFTEQgT05MSU5FJywgJyMzOGUyZmYnKTtcbiAgICB9XG4gICAgdGhpcy5odWQudXBkYXRlSHVkKHRoaXMuc3RhdHMsIHRoaXMuYWN0aXZlVG9vbCwgdGhpcy5oYXphcmRzKTtcbiAgfVxuXG4gIHRhcFRoZXJtYWxWZW50KCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG4gICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuXG4gICAgY29uc3Qgd2FzT3ZlcmhlYXRlZCA9IHRoaXMuaGF6YXJkcy5vdmVyaGVhdGVkO1xuICAgIHRoaXMuaGF6YXJkcy5oZWF0ID0gTWF0aC5tYXgoMCwgdGhpcy5oYXphcmRzLmhlYXQgLSBHQU1FX0NPTkZJRy52ZW50VGFwQ29vbEFtb3VudCk7XG4gICAgdGhpcy5hdWRpby5wbGF5VmVudCh0aGlzLmhhemFyZHMuaGVhdCAvIDEwMCk7XG5cbiAgICAvLyBTcHJheSBjeWFuIGNvb2xhbnQgc3RlYW0gcGFydGljbGVzIGZyb20gYm90dG9tLXJpZ2h0IHZlbnQgYXJlYVxuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgMTQ7IGkrKykge1xuICAgICAgdGhpcy5zcGFya3MucHVzaCh7XG4gICAgICAgIHg6IHRoaXMudmlld1cgLSAxMTAgKyBQaGFzZXIuTWF0aC5CZXR3ZWVuKC0zNSwgMzUpLFxuICAgICAgICB5OiB0aGlzLnZpZXdIIC0gNzUsXG4gICAgICAgIHZ4OiBQaGFzZXIuTWF0aC5CZXR3ZWVuKC0xNDAsIDYwKSxcbiAgICAgICAgdnk6IFBoYXNlci5NYXRoLkJldHdlZW4oLTI4MCwgLTExMCksXG4gICAgICAgIGxpZmU6IDAuNDUgKyBNYXRoLnJhbmRvbSgpICogMC4yNSxcbiAgICAgICAgbWF4TGlmZTogMC43LFxuICAgICAgICBzaXplOiA0ICsgTWF0aC5yYW5kb20oKSAqIDUsXG4gICAgICAgIGNvbG9yOiAweDdlZjNmZixcbiAgICAgIH0pO1xuICAgIH1cblxuICAgIGlmICh3YXNPdmVyaGVhdGVkICYmIHRoaXMuaGF6YXJkcy5oZWF0IDw9IEdBTUVfQ09ORklHLm92ZXJoZWF0UmVjb3ZlclRocmVzaG9sZCkge1xuICAgICAgdGhpcy5oYXphcmRzLm92ZXJoZWF0ZWQgPSBmYWxzZTtcbiAgICAgIHRoaXMuc3RhdHMuc2NvcmUgKz0gR0FNRV9DT05GSUcuY29vbGFudEJvbnVzU2NvcmU7XG4gICAgICB0aGlzLnN0YXRzLmhpZ2hTY29yZSA9IE1hdGgubWF4KHRoaXMuc3RhdHMuaGlnaFNjb3JlLCB0aGlzLnN0YXRzLnNjb3JlKTtcbiAgICAgIHRoaXMuc3Bhd25GbG9hdGluZ1RleHQoXG4gICAgICAgIHRoaXMudmlld1cgKiAwLjY4LFxuICAgICAgICB0aGlzLmhlbGl4WSArIHRoaXMuaGVsaXhBbXAgKyAyOCxcbiAgICAgICAgYENPUkUgQ09PTEVEISArJHtHQU1FX0NPTkZJRy5jb29sYW50Qm9udXNTY29yZX1gLFxuICAgICAgICAnIzdlZjNmZicsXG4gICAgICApO1xuICAgICAgdGhpcy5odWQuc2hvd0FsZXJ0KCdUSEVSTUFMIENPUkUgU1RBQklMSVpFRCcsICdzdWNjZXNzJywgMTYwMCk7XG4gICAgfVxuXG4gICAgdGhpcy5odWQudXBkYXRlSHVkKHRoaXMuc3RhdHMsIHRoaXMuYWN0aXZlVG9vbCwgdGhpcy5oYXphcmRzKTtcbiAgfVxuXG4gIHRyaWdnZXJIYXphcmRGb3JUZXN0KGtpbmQ6ICdhbGFybScgfCAnZmxhcmUnIHwgJ2hlYXQnKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcbiAgICBpZiAoa2luZCA9PT0gJ2FsYXJtJykgdGhpcy50cmlnZ2VyQ2VsbHVsYXJBbGFybSgpO1xuICAgIGlmIChraW5kID09PSAnZmxhcmUnKSB0aGlzLnRyaWdnZXJTb2xhckZsYXJlKCk7XG4gICAgaWYgKGtpbmQgPT09ICdoZWF0JykgdGhpcy50cmlnZ2VyVGhlcm1hbFN1cmdlKCk7XG4gIH1cblxuICBwYXVzZSgpOiB2b2lkIHtcbiAgICB0aGlzLnBhdXNlZCA9IHRydWU7XG4gIH1cblxuICByZXN1bWUoKTogdm9pZCB7XG4gICAgdGhpcy5wYXVzZWQgPSBmYWxzZTtcbiAgfVxuXG4gIHNpbShzZWNvbmRzOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBkdCA9IDEgLyA2MDtcbiAgICBjb25zdCBzdGVwcyA9IE1hdGgubWF4KDEsIE1hdGgucm91bmQoc2Vjb25kcyAvIGR0KSk7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBzdGVwczsgaSsrKSB7XG4gICAgICB0aGlzLnN0ZXBTaW11bGF0aW9uKGR0KTtcbiAgICB9XG4gICAgdGhpcy5yZW5kZXJTY2VuZSgpO1xuICAgIHRoaXMuaHVkLnVwZGF0ZUh1ZCh0aGlzLnN0YXRzLCB0aGlzLmFjdGl2ZVRvb2wsIHRoaXMuaGF6YXJkcyk7XG4gIH1cblxuICBnZXRTdGF0ZVNuYXBzaG90KCk6IEdhbWVTdGF0ZVNuYXBzaG90IHtcbiAgICByZXR1cm4ge1xuICAgICAgc2NyZWVuOiB0aGlzLnNjcmVlbixcbiAgICAgIHNjb3JlOiBNYXRoLmZsb29yKHRoaXMuc3RhdHMuc2NvcmUpLFxuICAgICAgaGlnaFNjb3JlOiBNYXRoLmZsb29yKHRoaXMuc3RhdHMuaGlnaFNjb3JlKSxcbiAgICAgIGxpdmVzOiBNYXRoLmNlaWwodGhpcy5zdGF0cy5pbnRlZ3JpdHkgLyAyMCksXG4gICAgICBpbnRlZ3JpdHk6IE1hdGgucm91bmQodGhpcy5zdGF0cy5pbnRlZ3JpdHkpLFxuICAgICAgY3ljbGU6IHRoaXMuc3RhdHMuY3ljbGUsXG4gICAgICBjeWNsZVRpbWVMZWZ0OiBNYXRoLnJvdW5kKHRoaXMuc3RhdHMuY3ljbGVUaW1lTGVmdCAqIDEwKSAvIDEwLFxuICAgICAgYWN0aXZlVG9vbDogdGhpcy5hY3RpdmVUb29sLFxuICAgICAgcmVwYWlyZWRDb3VudDogdGhpcy5zdGF0cy5yZXBhaXJlZENvdW50LFxuICAgICAgbXV0YXRpb25zQ291bnQ6IHRoaXMuc3RhdHMubXV0YXRpb25zQ291bnQsXG4gICAgICBoZWF0OiBNYXRoLnJvdW5kKHRoaXMuaGF6YXJkcy5oZWF0KSxcbiAgICAgIG92ZXJoZWF0ZWQ6IHRoaXMuaGF6YXJkcy5vdmVyaGVhdGVkLFxuICAgICAgZmxhcmVQaGFzZTogdGhpcy5oYXphcmRzLmZsYXJlUGhhc2UsXG4gICAgICBhbGFybUFjdGl2ZTogdGhpcy5oYXphcmRzLmFsYXJtVGltZXIgPiAwLFxuICAgICAgYWN0aXZlRGFtYWdlQ291bnQ6IHRoaXMuZGFtYWdlcy5maWx0ZXIoKGQpID0+ICFkLnJlcGFpcmVkICYmICFkLm1pc3NlZCkubGVuZ3RoLFxuICAgICAgcGxheWVyOiB7XG4gICAgICAgIHg6IE1hdGgucm91bmQodGhpcy5wYWRBY3RpdmUgPyB0aGlzLnBhZEN1cnNvclggOiB0aGlzLmRvY2tYKSxcbiAgICAgICAgeTogTWF0aC5yb3VuZCh0aGlzLnBhZEFjdGl2ZSA/IHRoaXMucGFkQ3Vyc29yWSA6IHRoaXMuZG9ja1kpLFxuICAgICAgICBhY3RpdmVUb29sOiB0aGlzLmFjdGl2ZVRvb2wsXG4gICAgICB9LFxuICAgIH07XG4gIH1cblxuICAvLyBJbnB1dCBoYW5kbGVyc1xuICBwcml2YXRlIGhhbmRsZUtleURvd24oZXZlbnQ6IEtleWJvYXJkRXZlbnQpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gPT09ICd0aXRsZScgJiYgKGV2ZW50LmNvZGUgPT09ICdTcGFjZScgfHwgZXZlbnQuY29kZSA9PT0gJ0VudGVyJykpIHtcbiAgICAgIGV2ZW50LnByZXZlbnREZWZhdWx0KCk7XG4gICAgICB0aGlzLnN0YXJ0R2FtZSgpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBpZiAodGhpcy5zY3JlZW4gPT09ICdnYW1lb3ZlcicgJiYgKGV2ZW50LmNvZGUgPT09ICdTcGFjZScgfHwgZXZlbnQuY29kZSA9PT0gJ0VudGVyJykpIHtcbiAgICAgIGV2ZW50LnByZXZlbnREZWZhdWx0KCk7XG4gICAgICB0aGlzLnN0YXJ0R2FtZSgpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuXG4gICAgaWYgKGV2ZW50LmtleSA9PT0gJzEnKSB0aGlzLnNlbGVjdFRvb2woJ2V4Y2lzaW9uJyk7XG4gICAgZWxzZSBpZiAoZXZlbnQua2V5ID09PSAnMicpIHRoaXMuc2VsZWN0VG9vbCgncGxhc21hJyk7XG4gICAgZWxzZSBpZiAoZXZlbnQua2V5ID09PSAnMycpIHRoaXMuc2VsZWN0VG9vbCgnbGlnYXNlJyk7XG4gICAgZWxzZSBpZiAoZXZlbnQuY29kZSA9PT0gJ1NwYWNlJykge1xuICAgICAgZXZlbnQucHJldmVudERlZmF1bHQoKTtcbiAgICAgIHRoaXMudHJpZ2dlclNoaWVsZCgpO1xuICAgIH0gZWxzZSBpZiAoZXZlbnQua2V5ID09PSAndicgfHwgZXZlbnQua2V5ID09PSAnVicgfHwgZXZlbnQua2V5ID09PSAnZScgfHwgZXZlbnQua2V5ID09PSAnRScpIHtcbiAgICAgIHRoaXMudGFwVGhlcm1hbFZlbnQoKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGhhbmRsZVBvaW50ZXJEb3duKHBvaW50ZXI6IFBoYXNlci5JbnB1dC5Qb2ludGVyKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcbiAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgdGhpcy50cnlEaXNwYXRjaEF0KHBvaW50ZXIueCwgcG9pbnRlci55LCBwb2ludGVyLndhc1RvdWNoKTtcbiAgfVxuXG4gIHByaXZhdGUgdHJ5RGlzcGF0Y2hBdChweDogbnVtYmVyLCBweTogbnVtYmVyLCBpc1RvdWNoOiBib29sZWFuKTogdm9pZCB7XG4gICAgLy8gSWdub3JlIGNsaWNrcyBpbiB0b3Agb3IgYm90dG9tIEhVRCBiYW5kc1xuICAgIGlmIChweSA8IDY4IHx8IHB5ID4gdGhpcy52aWV3SCAtIDc2KSByZXR1cm47XG5cbiAgICBjb25zdCBoaXRSYWRpdXMgPSBpc1RvdWNoID8gNzYgOiA2MjtcbiAgICBsZXQgYmVzdDogRGFtYWdlTm9kZSB8IG51bGwgPSBudWxsO1xuICAgIGxldCBiZXN0RGlzdCA9IGhpdFJhZGl1cztcblxuICAgIGZvciAoY29uc3QgZCBvZiB0aGlzLmRhbWFnZXMpIHtcbiAgICAgIGlmIChkLnJlcGFpcmVkIHx8IGQubWlzc2VkIHx8IGQuYXNzaWduZWRCb3RJZCAhPT0gbnVsbCkgY29udGludWU7XG4gICAgICBjb25zdCBkeSA9IHRoaXMuZ2V0RGFtYWdlV29ybGRZKGQpO1xuICAgICAgY29uc3QgZGlzdCA9IFBoYXNlci5NYXRoLkRpc3RhbmNlLkJldHdlZW4ocHgsIHB5LCBkLngsIGR5KTtcbiAgICAgIGlmIChkaXN0IDwgYmVzdERpc3QpIHtcbiAgICAgICAgYmVzdERpc3QgPSBkaXN0O1xuICAgICAgICBiZXN0ID0gZDtcbiAgICAgIH1cbiAgICB9XG5cbiAgICBpZiAoIWJlc3QpIHJldHVybjtcblxuICAgIGNvbnN0IHRvb2xDZmcgPSBUT09MU1t0aGlzLmFjdGl2ZVRvb2xdO1xuICAgIGNvbnN0IGR1cmF0aW9uID0gYmVzdC5raW5kID09PSAnZGltZXInID8gdG9vbENmZy5kaW1lckR1cmF0aW9uIDogdG9vbENmZy5icmVha0R1cmF0aW9uO1xuXG4gICAgaWYgKGR1cmF0aW9uIDw9IDApIHtcbiAgICAgIC8vIFdyb25nIHRvb2wgZmVlZGJhY2sgKGUuZy4gUGxhc21hIEN1dHRlciBvbiBEb3VibGUtU3RyYW5kIEJyZWFrKVxuICAgICAgdGhpcy5hdWRpby5wbGF5V3JvbmdUb29sKCk7XG4gICAgICB0aGlzLnNwYXduRmxvYXRpbmdUZXh0KGJlc3QueCwgdGhpcy5nZXREYW1hZ2VXb3JsZFkoYmVzdCkgLSAyOCwgJ1VTRSBMSUdBU0UgWzNdIScsICcjZmY2YjM1Jyk7XG4gICAgICB0aGlzLmVtaXRCdXJzdChiZXN0LngsIHRoaXMuZ2V0RGFtYWdlV29ybGRZKGJlc3QpLCAweGZmNmIzNSwgOCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgLy8gRGlzcGF0Y2ggcmVwYWlyIGJvdCFcbiAgICBjb25zdCBib3RJZCA9IHRoaXMubmV4dEVudGl0eUlkKys7XG4gICAgYmVzdC5hc3NpZ25lZEJvdElkID0gYm90SWQ7XG4gICAgYmVzdC5kdXJhdGlvbiA9IGR1cmF0aW9uO1xuXG4gICAgY29uc3QgdG9vbElkeCA9IFRPT0xfT1JERVIuaW5kZXhPZih0aGlzLmFjdGl2ZVRvb2wpO1xuICAgIGNvbnN0IHN0YXJ0WCA9IHRoaXMudmlld1cgKiAoMC4xNiArIHRvb2xJZHggKiAwLjEyKTtcbiAgICBjb25zdCBzdGFydFkgPSB0aGlzLnZpZXdIIC0gNzY7XG5cbiAgICBjb25zdCBzcHJpdGUgPSB0aGlzLmFkZC5zcHJpdGUoc3RhcnRYLCBzdGFydFksIHRvb2xDZmcuc3ByaXRlS2V5KTtcbiAgICBzcHJpdGUuc2V0RGVwdGgoMjIpO1xuICAgIGNvbnN0IHRhcmdldFNpemUgPSB0aGlzLmFjdGl2ZVRvb2wgPT09ICdwbGFzbWEnID8gNTQgOiA1MjtcbiAgICBzcHJpdGUuc2V0U2NhbGUodGFyZ2V0U2l6ZSAvIDI1Nik7XG5cbiAgICBjb25zdCBib3Q6IFJlcGFpckJvdEVudGl0eSA9IHtcbiAgICAgIGlkOiBib3RJZCxcbiAgICAgIHRvb2w6IHRoaXMuYWN0aXZlVG9vbCxcbiAgICAgIHRhcmdldERhbWFnZUlkOiBiZXN0LmlkLFxuICAgICAgeDogc3RhcnRYLFxuICAgICAgeTogc3RhcnRZLFxuICAgICAgc3RhcnRYLFxuICAgICAgc3RhcnRZLFxuICAgICAgc3RhdGU6ICdmbHlpbmcnLFxuICAgICAgZmxpZ2h0VDogMCxcbiAgICAgIHdvcmtUaW1lcjogMCxcbiAgICAgIHNwcml0ZSxcbiAgICAgIHRyYWlsOiBbXSxcbiAgICB9O1xuICAgIHRoaXMuYm90cy5wdXNoKGJvdCk7XG4gICAgdGhpcy5hdWRpby5wbGF5RGlzcGF0Y2godG9vbElkeCk7XG5cbiAgICAvLyBBZGQgY29yZSBoZWF0XG4gICAgdGhpcy5oYXphcmRzLmhlYXQgPSBNYXRoLm1pbigxMDAsIHRoaXMuaGF6YXJkcy5oZWF0ICsgdG9vbENmZy5oZWF0Q29zdCk7XG4gICAgaWYgKHRoaXMuaGF6YXJkcy5oZWF0ID49IEdBTUVfQ09ORklHLm92ZXJoZWF0VGhyZXNob2xkICYmICF0aGlzLmhhemFyZHMub3ZlcmhlYXRlZCkge1xuICAgICAgdGhpcy5oYXphcmRzLm92ZXJoZWF0ZWQgPSB0cnVlO1xuICAgICAgdGhpcy5odWQuc2hvd0FsZXJ0KCdDT1JFIE9WRVJIRUFUISBUQVAgVEhFUk1BTCBWRU5UIScsICdoZWF0JywgMzIwMCk7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlBbGFybSgpO1xuICAgIH1cblxuICAgIHRoaXMuaHVkLnVwZGF0ZUh1ZCh0aGlzLnN0YXRzLCB0aGlzLmFjdGl2ZVRvb2wsIHRoaXMuaGF6YXJkcyk7XG4gIH1cblxuICBwcml2YXRlIHBvbGxHYW1lcGFkKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBwYWRzID0gbmF2aWdhdG9yLmdldEdhbWVwYWRzPy4oKTtcbiAgICBpZiAoIXBhZHMpIHJldHVybjtcbiAgICBjb25zdCBwYWQgPSBwYWRzWzBdO1xuICAgIGlmICghcGFkKSByZXR1cm47XG5cbiAgICBjb25zdCBheCA9IE1hdGguYWJzKHBhZC5heGVzWzBdID8/IDApID4gMC4xOCA/IHBhZC5heGVzWzBdIDogMDtcbiAgICBjb25zdCBheSA9IE1hdGguYWJzKHBhZC5heGVzWzFdID8/IDApID4gMC4xOCA/IHBhZC5heGVzWzFdIDogMDtcbiAgICBpZiAoYXggIT09IDAgfHwgYXkgIT09IDApIHtcbiAgICAgIHRoaXMucGFkQWN0aXZlID0gdHJ1ZTtcbiAgICAgIHRoaXMucGFkQ3Vyc29yWCA9IFBoYXNlci5NYXRoLkNsYW1wKHRoaXMucGFkQ3Vyc29yWCArIGF4ICogNTQwICogZHQsIHRoaXMuZ2F0ZVggKyAyMCwgdGhpcy52aWV3VyAtIDMwKTtcbiAgICAgIHRoaXMucGFkQ3Vyc29yWSA9IFBoYXNlci5NYXRoLkNsYW1wKHRoaXMucGFkQ3Vyc29yWSArIGF5ICogNDIwICogZHQsIDc2LCB0aGlzLnZpZXdIIC0gODYpO1xuICAgIH1cblxuICAgIGNvbnN0IHByZXNzZWQgPSAoaWR4OiBudW1iZXIpOiBib29sZWFuID0+IHtcbiAgICAgIGNvbnN0IG5vdyA9IEJvb2xlYW4ocGFkLmJ1dHRvbnNbaWR4XT8ucHJlc3NlZCk7XG4gICAgICBjb25zdCBwcmV2ID0gQm9vbGVhbih0aGlzLnBhZFByZXZCdXR0b25zW2lkeF0pO1xuICAgICAgdGhpcy5wYWRQcmV2QnV0dG9uc1tpZHhdID0gbm93O1xuICAgICAgcmV0dXJuIG5vdyAmJiAhcHJldjtcbiAgICB9O1xuXG4gICAgaWYgKHRoaXMuc2NyZWVuID09PSAndGl0bGUnIHx8IHRoaXMuc2NyZWVuID09PSAnZ2FtZW92ZXInKSB7XG4gICAgICBpZiAocHJlc3NlZCgwKSB8fCBwcmVzc2VkKDkpKSB0aGlzLnN0YXJ0R2FtZSgpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGlmIChwcmVzc2VkKDApKSB0aGlzLnRyeURpc3BhdGNoQXQodGhpcy5wYWRDdXJzb3JYLCB0aGlzLnBhZEN1cnNvclksIHRydWUpOyAvLyBBXG4gICAgaWYgKHByZXNzZWQoNCkpIHtcbiAgICAgIC8vIExCXG4gICAgICBjb25zdCBpZHggPSAoVE9PTF9PUkRFUi5pbmRleE9mKHRoaXMuYWN0aXZlVG9vbCkgKyBUT09MX09SREVSLmxlbmd0aCAtIDEpICUgVE9PTF9PUkRFUi5sZW5ndGg7XG4gICAgICB0aGlzLnNlbGVjdFRvb2woVE9PTF9PUkRFUltpZHhdKTtcbiAgICB9XG4gICAgaWYgKHByZXNzZWQoNSkpIHtcbiAgICAgIC8vIFJCXG4gICAgICBjb25zdCBpZHggPSAoVE9PTF9PUkRFUi5pbmRleE9mKHRoaXMuYWN0aXZlVG9vbCkgKyAxKSAlIFRPT0xfT1JERVIubGVuZ3RoO1xuICAgICAgdGhpcy5zZWxlY3RUb29sKFRPT0xfT1JERVJbaWR4XSk7XG4gICAgfVxuICAgIGlmIChwcmVzc2VkKDIpIHx8IHByZXNzZWQoNikgfHwgcHJlc3NlZCg3KSkgdGhpcy50cmlnZ2VyU2hpZWxkKCk7IC8vIFggLyBMVCAvIFJUXG4gICAgaWYgKHByZXNzZWQoMSkpIHRoaXMudGFwVGhlcm1hbFZlbnQoKTsgLy8gQlxuICB9XG5cbiAgdXBkYXRlKF90aW1lOiBudW1iZXIsIGRlbHRhOiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5wYXVzZWQpIHJldHVybjtcbiAgICBjb25zdCBkdCA9IE1hdGgubWluKGRlbHRhIC8gMTAwMCwgMC4wNSk7XG4gICAgdGhpcy5wb2xsR2FtZXBhZChkdCk7XG4gICAgdGhpcy5zdGVwU2ltdWxhdGlvbihkdCk7XG4gICAgdGhpcy5yZW5kZXJTY2VuZSgpO1xuXG4gICAgdGhpcy5odWRTeW5jQWNjICs9IGR0O1xuICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnICYmIHRoaXMuaHVkU3luY0FjYyA+PSAwLjA1KSB7XG4gICAgICB0aGlzLmh1ZFN5bmNBY2MgPSAwO1xuICAgICAgdGhpcy5odWQudXBkYXRlSHVkKHRoaXMuc3RhdHMsIHRoaXMuYWN0aXZlVG9vbCwgdGhpcy5oYXphcmRzKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGdldEN1cnJlbnRTY3JvbGxTcGVlZCgpOiBudW1iZXIge1xuICAgIGNvbnN0IHNjYWxlRmFjdG9yID0gdGhpcy52aWV3VyAvIDEyODA7XG4gICAgY29uc3QgYmFzZSA9IE1hdGgubWluKFxuICAgICAgR0FNRV9DT05GSUcubWF4U2Nyb2xsU3BlZWQsXG4gICAgICBHQU1FX0NPTkZJRy5iYXNlU2Nyb2xsU3BlZWQgKyAodGhpcy5zdGF0cy5jeWNsZSAtIDEpICogMTgsXG4gICAgKTtcbiAgICByZXR1cm4gYmFzZSAqIE1hdGgubWF4KDAuNjUsIHNjYWxlRmFjdG9yKTtcbiAgfVxuXG4gIHByaXZhdGUgc3RlcFNpbXVsYXRpb24oZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMuc2ltVGltZSArPSBkdDtcbiAgICBjb25zdCBzY3JvbGxTcGVlZCA9IHRoaXMuc2NyZWVuID09PSAncGxheWluZycgPyB0aGlzLmdldEN1cnJlbnRTY3JvbGxTcGVlZCgpIDogNzU7XG4gICAgdGhpcy5zY3JvbGxPZmZzZXQgKz0gc2Nyb2xsU3BlZWQgKiBkdDtcblxuICAgIGlmICh0aGlzLmJnVGlsZSkge1xuICAgICAgdGhpcy5iZ1RpbGUudGlsZVBvc2l0aW9uWCArPSBzY3JvbGxTcGVlZCAqIDAuMjggKiBkdDtcbiAgICB9XG5cbiAgICAvLyBTcGF3biBsdW1pbm91cyBlbmVyZ3kgcHVsc2VzIGFsb25nIGhlbGl4IHN0cmFuZHMgKGFjdGl2ZSBpbiBib3RoIHRpdGxlIGF0dHJhY3QgJiBwbGF5aW5nISlcbiAgICB0aGlzLnB1bHNlU3Bhd25UaW1lciAtPSBkdDtcbiAgICBpZiAodGhpcy5wdWxzZVNwYXduVGltZXIgPD0gMCkge1xuICAgICAgdGhpcy5wdWxzZVNwYXduVGltZXIgPSAwLjMyICsgTWF0aC5yYW5kb20oKSAqIDAuMzU7XG4gICAgICB0aGlzLnB1bHNlcy5wdXNoKHtcbiAgICAgICAgeDogdGhpcy52aWV3VyArIDIwLFxuICAgICAgICBzdHJhbmQ6IE1hdGgucmFuZG9tKCkgPCAwLjUgPyAwIDogMSxcbiAgICAgICAgc3BlZWQ6IHNjcm9sbFNwZWVkICogKDEuOCArIE1hdGgucmFuZG9tKCkgKiAwLjgpLFxuICAgICAgICBjb2xvcjogTWF0aC5yYW5kb20oKSA8IDAuNSA/IDB4MzhlMmZmIDogMHhmZjNkYjgsXG4gICAgICB9KTtcbiAgICB9XG4gICAgZm9yIChsZXQgaSA9IHRoaXMucHVsc2VzLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICB0aGlzLnB1bHNlc1tpXS54IC09IHRoaXMucHVsc2VzW2ldLnNwZWVkICogZHQ7XG4gICAgICBpZiAodGhpcy5wdWxzZXNbaV0ueCA8IC0zMCkgdGhpcy5wdWxzZXMuc3BsaWNlKGksIDEpO1xuICAgIH1cblxuICAgIC8vIFVwZGF0ZSBwYXJ0aWNsZXMgJiBmbG9hdGluZyBsYWJlbHNcbiAgICB0aGlzLnVwZGF0ZVNwYXJrcyhkdCk7XG4gICAgdGhpcy51cGRhdGVGbG9hdGluZ0xhYmVscyhkdCk7XG4gICAgdGhpcy51cGRhdGVSYXlzKGR0KTtcblxuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG5cbiAgICAvLyBTbW9vdGhseSBsZXJwIGRpc3BsYXlJbnRlZ3JpdHkgdG93YXJkIHJlYWwgaW50ZWdyaXR5IGZvciB0aGUgc2lnbmF0dXJlIHNtb290aCBiYXIgZmlsbFxuICAgIGNvbnN0IGRpZmYgPSB0aGlzLnN0YXRzLmludGVncml0eSAtIHRoaXMuc3RhdHMuZGlzcGxheUludGVncml0eTtcbiAgICB0aGlzLnN0YXRzLmRpc3BsYXlJbnRlZ3JpdHkgKz0gZGlmZiAqIE1hdGgubWluKDEsIGR0ICogOC41KTtcblxuICAgIC8vIE1pdG9zaXMgQ3ljbGUgQ291bnRkb3duXG4gICAgdGhpcy5zdGF0cy5jeWNsZVRpbWVMZWZ0IC09IGR0O1xuICAgIGlmICh0aGlzLnN0YXRzLmN5Y2xlVGltZUxlZnQgPD0gMCkge1xuICAgICAgdGhpcy5jb21wbGV0ZU1pdG9zaXNDeWNsZSgpO1xuICAgIH1cblxuICAgIC8vIFNwYXduIGluY29taW5nIFVWICYgQ29zbWljIFJheSBkYW1hZ2VcbiAgICB0aGlzLnNwYXduVGltZXIgLT0gZHQ7XG4gICAgaWYgKHRoaXMuc3Bhd25UaW1lciA8PSAwKSB7XG4gICAgICBjb25zdCBpbnRlcnZhbCA9IE1hdGgubWF4KDEuMTUsIDIuNTUgLSAodGhpcy5zdGF0cy5jeWNsZSAtIDEpICogMC4yMik7XG4gICAgICB0aGlzLnNwYXduVGltZXIgPSBpbnRlcnZhbCAqICgwLjgyICsgTWF0aC5yYW5kb20oKSAqIDAuMzYpO1xuICAgICAgY29uc3QgYnJlYWtDaGFuY2UgPSBNYXRoLm1pbigwLjQ4LCAwLjI2ICsgKHRoaXMuc3RhdHMuY3ljbGUgLSAxKSAqIDAuMDUpO1xuICAgICAgY29uc3Qga2luZDogRGFtYWdlS2luZCA9IE1hdGgucmFuZG9tKCkgPCBicmVha0NoYW5jZSA/ICdicmVhaycgOiAnZGltZXInO1xuICAgICAgdGhpcy5zcGF3bkRhbWFnZShraW5kLCB0aGlzLnZpZXdXICogKDAuNzYgKyBNYXRoLnJhbmRvbSgpICogMC4xNikpO1xuICAgIH1cblxuICAgIC8vIFVwZGF0ZSBoYXphcmRzXG4gICAgdGhpcy51cGRhdGVIYXphcmRzKGR0KTtcblxuICAgIC8vIE1vdmUgZGFtYWdlIG5vZGVzIGFsb25nIHNjcm9sbGluZyBoZWxpeCB0b3dhcmQgTWl0b3NpcyBHYXRlXG4gICAgZm9yIChsZXQgaSA9IHRoaXMuZGFtYWdlcy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3QgZCA9IHRoaXMuZGFtYWdlc1tpXTtcbiAgICAgIGQueCAtPSBzY3JvbGxTcGVlZCAqIGR0O1xuICAgICAgZC5wdWxzZVRpbWVyICs9IGR0O1xuXG4gICAgICBpZiAoIWQucmVwYWlyZWQgJiYgIWQubWlzc2VkICYmIGQueCA8PSB0aGlzLmdhdGVYICsgMTgpIHtcbiAgICAgICAgZC5taXNzZWQgPSB0cnVlO1xuICAgICAgICB0aGlzLm9uRGFtYWdlQnJlYWNoZWRHYXRlKGQpO1xuICAgICAgfVxuXG4gICAgICBpZiAoZC5yZXBhaXJlZCB8fCBkLm1pc3NlZCkge1xuICAgICAgICBpZiAoZC54IDwgLTgwIHx8IGQucmVwYWlyZWQpIHtcbiAgICAgICAgICB0aGlzLmRhbWFnZXMuc3BsaWNlKGksIDEpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gVXBkYXRlIGRpc3BhdGNoZWQgcmVwYWlyIGJvdHNcbiAgICB0aGlzLnVwZGF0ZUJvdHMoZHQpO1xuICB9XG5cbiAgcHJpdmF0ZSBzcGF3bkRhbWFnZShraW5kOiBEYW1hZ2VLaW5kLCB0YXJnZXRYOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBwaGFzZSA9ICh0YXJnZXRYICsgdGhpcy5zY3JvbGxPZmZzZXQpICogdGhpcy5oZWxpeEZyZXE7XG4gICAgY29uc3Qgc3RyYW5kU2lnbiA9IGtpbmQgPT09ICdkaW1lcicgPyAwIDogTWF0aC5yYW5kb20oKSA8IDAuNSA/IDEgOiAtMTtcbiAgICBjb25zdCB5T2Zmc2V0ID0gc3RyYW5kU2lnbiA9PT0gMCA/IDAgOiBNYXRoLnNpbihwaGFzZSkgKiB0aGlzLmhlbGl4QW1wICogMC42NSAqIHN0cmFuZFNpZ247XG5cbiAgICBjb25zdCBub2RlOiBEYW1hZ2VOb2RlID0ge1xuICAgICAgaWQ6IHRoaXMubmV4dEVudGl0eUlkKyssXG4gICAgICBraW5kLFxuICAgICAgeDogdGFyZ2V0WCxcbiAgICAgIHlPZmZzZXQsXG4gICAgICBwaGFzZU9mZnNldDogTWF0aC5yYW5kb20oKSAqIE1hdGguUEkgKiAyLFxuICAgICAgYXNzaWduZWRCb3RJZDogbnVsbCxcbiAgICAgIHByb2dyZXNzOiAwLFxuICAgICAgZHVyYXRpb246IDEuMixcbiAgICAgIHJlcGFpcmVkOiBmYWxzZSxcbiAgICAgIG1pc3NlZDogZmFsc2UsXG4gICAgICBwdWxzZVRpbWVyOiAwLFxuICAgICAgd2FybmluZ0ZsYXNoOiAwLFxuICAgIH07XG4gICAgdGhpcy5kYW1hZ2VzLnB1c2gobm9kZSk7XG5cbiAgICBjb25zdCB0YXJnZXRZID0gdGhpcy5nZXREYW1hZ2VXb3JsZFkobm9kZSk7XG4gICAgdGhpcy5yYXlzLnB1c2goe1xuICAgICAga2luZCxcbiAgICAgIHN0YXJ0WDogdGFyZ2V0WCArIChraW5kID09PSAnZGltZXInID8gMTIwIDogLTkwKSxcbiAgICAgIHN0YXJ0WTogLTIwLFxuICAgICAgdGFyZ2V0WCxcbiAgICAgIHRhcmdldFksXG4gICAgICBsaWZlOiAwLjQyLFxuICAgICAgbWF4TGlmZTogMC40MixcbiAgICB9KTtcblxuICAgIHRoaXMuZW1pdEJ1cnN0KHRhcmdldFgsIHRhcmdldFksIGtpbmQgPT09ICdkaW1lcicgPyAweGZmYjgzMCA6IDB4ZmYzYjVjLCAxMCk7XG4gIH1cblxuICBwcml2YXRlIGdldERhbWFnZVdvcmxkWShkOiBEYW1hZ2VOb2RlKTogbnVtYmVyIHtcbiAgICBjb25zdCB3YXZlID0gTWF0aC5zaW4oKGQueCArIHRoaXMuc2Nyb2xsT2Zmc2V0KSAqIHRoaXMuaGVsaXhGcmVxKTtcbiAgICBpZiAoZC5raW5kID09PSAnZGltZXInKSB7XG4gICAgICByZXR1cm4gdGhpcy5oZWxpeFkgKyB3YXZlICogdGhpcy5oZWxpeEFtcCAqIDAuMzI7XG4gICAgfVxuICAgIHJldHVybiB0aGlzLmhlbGl4WSArIHdhdmUgKiB0aGlzLmhlbGl4QW1wICogMC43MjtcbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlQm90cyhkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3Qgb3ZlcmhlYXRTcGVlZE11bHQgPSB0aGlzLmhhemFyZHMub3ZlcmhlYXRlZCA/IDAuNTUgOiAxLjA7XG5cbiAgICBmb3IgKGxldCBpID0gdGhpcy5ib3RzLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCBib3QgPSB0aGlzLmJvdHNbaV07XG4gICAgICBjb25zdCB0YXJnZXQgPSB0aGlzLmRhbWFnZXMuZmluZCgoZCkgPT4gZC5pZCA9PT0gYm90LnRhcmdldERhbWFnZUlkKTtcblxuICAgICAgaWYgKGJvdC5zdGF0ZSA9PT0gJ2ZseWluZycpIHtcbiAgICAgICAgaWYgKCF0YXJnZXQgfHwgdGFyZ2V0Lm1pc3NlZCB8fCB0YXJnZXQucmVwYWlyZWQpIHtcbiAgICAgICAgICBib3Quc3RhdGUgPSAncmV0dXJuaW5nJztcbiAgICAgICAgICBib3QuZmxpZ2h0VCA9IDA7XG4gICAgICAgICAgYm90LnN0YXJ0WCA9IGJvdC54O1xuICAgICAgICAgIGJvdC5zdGFydFkgPSBib3QueTtcbiAgICAgICAgICBjb250aW51ZTtcbiAgICAgICAgfVxuICAgICAgICBib3QuZmxpZ2h0VCArPSBkdCAqIDMuMSAqIG92ZXJoZWF0U3BlZWRNdWx0O1xuICAgICAgICBjb25zdCB0ID0gTWF0aC5taW4oMSwgYm90LmZsaWdodFQpO1xuICAgICAgICBjb25zdCBlYXNlID0gMSAtIE1hdGgucG93KDEgLSB0LCAzKTtcbiAgICAgICAgY29uc3QgdHggPSB0YXJnZXQueDtcbiAgICAgICAgY29uc3QgdHkgPSB0aGlzLmdldERhbWFnZVdvcmxkWSh0YXJnZXQpO1xuICAgICAgICBjb25zdCBhcmNZID0gTWF0aC5zaW4odCAqIE1hdGguUEkpICogLTU1O1xuICAgICAgICBjb25zdCBwcmV2WCA9IGJvdC54O1xuICAgICAgICBjb25zdCBwcmV2WSA9IGJvdC55O1xuICAgICAgICBib3QueCA9IFBoYXNlci5NYXRoLkxpbmVhcihib3Quc3RhcnRYLCB0eCwgZWFzZSk7XG4gICAgICAgIGJvdC55ID0gUGhhc2VyLk1hdGguTGluZWFyKGJvdC5zdGFydFksIHR5LCBlYXNlKSArIGFyY1k7XG4gICAgICAgIGJvdC5zcHJpdGUuc2V0UG9zaXRpb24oYm90LngsIGJvdC55KTtcbiAgICAgICAgYm90LnNwcml0ZS5zZXRSb3RhdGlvbihNYXRoLmF0YW4yKGJvdC55IC0gcHJldlksIGJvdC54IC0gcHJldlgpKTtcblxuICAgICAgICBib3QudHJhaWwucHVzaCh7IHg6IGJvdC54LCB5OiBib3QueSB9KTtcbiAgICAgICAgaWYgKGJvdC50cmFpbC5sZW5ndGggPiAxMCkgYm90LnRyYWlsLnNoaWZ0KCk7XG5cbiAgICAgICAgaWYgKHQgPj0gMSkge1xuICAgICAgICAgIGJvdC5zdGF0ZSA9ICd3b3JraW5nJztcbiAgICAgICAgICBib3Qud29ya1RpbWVyID0gMDtcbiAgICAgICAgfVxuICAgICAgfSBlbHNlIGlmIChib3Quc3RhdGUgPT09ICd3b3JraW5nJykge1xuICAgICAgICBpZiAoIXRhcmdldCB8fCB0YXJnZXQubWlzc2VkKSB7XG4gICAgICAgICAgYm90LnN0YXRlID0gJ3JldHVybmluZyc7XG4gICAgICAgICAgYm90LmZsaWdodFQgPSAwO1xuICAgICAgICAgIGJvdC5zdGFydFggPSBib3QueDtcbiAgICAgICAgICBib3Quc3RhcnRZID0gYm90Lnk7XG4gICAgICAgICAgY29udGludWU7XG4gICAgICAgIH1cblxuICAgICAgICBjb25zdCB0eCA9IHRhcmdldC54O1xuICAgICAgICBjb25zdCB0eSA9IHRoaXMuZ2V0RGFtYWdlV29ybGRZKHRhcmdldCk7XG4gICAgICAgIGNvbnN0IG9yYml0QW5nbGUgPSB0aGlzLnNpbVRpbWUgKiA4O1xuICAgICAgICBib3QueCA9IHR4ICsgTWF0aC5jb3Mob3JiaXRBbmdsZSkgKiAxODtcbiAgICAgICAgYm90LnkgPSB0eSArIE1hdGguc2luKG9yYml0QW5nbGUpICogMTQ7XG4gICAgICAgIGJvdC5zcHJpdGUuc2V0UG9zaXRpb24oYm90LngsIGJvdC55KTtcbiAgICAgICAgYm90LnNwcml0ZS5zZXRSb3RhdGlvbihNYXRoLmF0YW4yKHR5IC0gYm90LnksIHR4IC0gYm90LngpKTtcblxuICAgICAgICBib3Qud29ya1RpbWVyICs9IGR0ICogb3ZlcmhlYXRTcGVlZE11bHQ7XG4gICAgICAgIHRhcmdldC5wcm9ncmVzcyA9IE1hdGgubWluKDEsIGJvdC53b3JrVGltZXIgLyBNYXRoLm1heCgwLjI1LCB0YXJnZXQuZHVyYXRpb24pKTtcblxuICAgICAgICAvLyBFbWl0IHNuaXBwaW5nIC8gcGxhc21hIC8gd2VsZGluZyBzcGFya3NcbiAgICAgICAgaWYgKE1hdGgucmFuZG9tKCkgPCAwLjQ1KSB7XG4gICAgICAgICAgdGhpcy5zcGFya3MucHVzaCh7XG4gICAgICAgICAgICB4OiB0eCArIFBoYXNlci5NYXRoLkJldHdlZW4oLTgsIDgpLFxuICAgICAgICAgICAgeTogdHkgKyBQaGFzZXIuTWF0aC5CZXR3ZWVuKC04LCA4KSxcbiAgICAgICAgICAgIHZ4OiBQaGFzZXIuTWF0aC5CZXR3ZWVuKC05MCwgOTApLFxuICAgICAgICAgICAgdnk6IFBoYXNlci5NYXRoLkJldHdlZW4oLTkwLCA5MCksXG4gICAgICAgICAgICBsaWZlOiAwLjI1LFxuICAgICAgICAgICAgbWF4TGlmZTogMC4yNSxcbiAgICAgICAgICAgIHNpemU6IDIuNSArIE1hdGgucmFuZG9tKCkgKiAyLjUsXG4gICAgICAgICAgICBjb2xvcjogVE9PTFNbYm90LnRvb2xdLmNvbG9yLFxuICAgICAgICAgIH0pO1xuICAgICAgICB9XG5cbiAgICAgICAgaWYgKHRhcmdldC5wcm9ncmVzcyA+PSAxKSB7XG4gICAgICAgICAgdGhpcy5jb21wbGV0ZVJlcGFpcih0YXJnZXQsIGJvdCk7XG4gICAgICAgICAgYm90LnN0YXRlID0gJ3JldHVybmluZyc7XG4gICAgICAgICAgYm90LmZsaWdodFQgPSAwO1xuICAgICAgICAgIGJvdC5zdGFydFggPSBib3QueDtcbiAgICAgICAgICBib3Quc3RhcnRZID0gYm90Lnk7XG4gICAgICAgIH1cbiAgICAgIH0gZWxzZSBpZiAoYm90LnN0YXRlID09PSAncmV0dXJuaW5nJykge1xuICAgICAgICBib3QuZmxpZ2h0VCArPSBkdCAqIDIuNDtcbiAgICAgICAgY29uc3QgdCA9IE1hdGgubWluKDEsIGJvdC5mbGlnaHRUKTtcbiAgICAgICAgYm90LnggPSBQaGFzZXIuTWF0aC5MaW5lYXIoYm90LnN0YXJ0WCwgdGhpcy5kb2NrWCwgdCk7XG4gICAgICAgIGJvdC55ID0gUGhhc2VyLk1hdGguTGluZWFyKGJvdC5zdGFydFksIHRoaXMudmlld0ggKyA0MCwgdCAqIHQpO1xuICAgICAgICBib3Quc3ByaXRlLnNldFBvc2l0aW9uKGJvdC54LCBib3QueSk7XG4gICAgICAgIGJvdC5zcHJpdGUuc2V0QWxwaGEoMSAtIHQpO1xuICAgICAgICBpZiAodCA+PSAxKSB7XG4gICAgICAgICAgYm90LnNwcml0ZS5kZXN0cm95KCk7XG4gICAgICAgICAgdGhpcy5ib3RzLnNwbGljZShpLCAxKTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgY29tcGxldGVSZXBhaXIodGFyZ2V0OiBEYW1hZ2VOb2RlLCBib3Q6IFJlcGFpckJvdEVudGl0eSk6IHZvaWQge1xuICAgIHRhcmdldC5yZXBhaXJlZCA9IHRydWU7XG4gICAgY29uc3QgdG9vbENmZyA9IFRPT0xTW2JvdC50b29sXTtcblxuICAgIHRoaXMuc3RhdHMucmVwYWlyZWRDb3VudCArPSAxO1xuICAgIHRoaXMuc3RhdHMuc3RyZWFrICs9IDE7XG4gICAgdGhpcy5zdGF0cy5iZXN0U3RyZWFrID0gTWF0aC5tYXgodGhpcy5zdGF0cy5iZXN0U3RyZWFrLCB0aGlzLnN0YXRzLnN0cmVhayk7XG5cbiAgICBjb25zdCBtdWx0ID0gTWF0aC5taW4oNSwgMSArIE1hdGguZmxvb3IodGhpcy5zdGF0cy5zdHJlYWsgLyAzKSk7XG4gICAgY29uc3QgYmFzZVB0cyA9IHRhcmdldC5raW5kID09PSAnZGltZXInID8gR0FNRV9DT05GSUcuZGltZXJTY29yZSA6IEdBTUVfQ09ORklHLmJyZWFrU2NvcmU7XG4gICAgY29uc3Qgc3BlZWRCb251cyA9IGJvdC50b29sID09PSAncGxhc21hJyAmJiB0YXJnZXQua2luZCA9PT0gJ2RpbWVyJyA/IDQwIDogMDtcbiAgICBjb25zdCBnYWluZWQgPSAoYmFzZVB0cyArIHNwZWVkQm9udXMpICogbXVsdDtcbiAgICB0aGlzLnN0YXRzLnNjb3JlICs9IGdhaW5lZDtcbiAgICB0aGlzLnN0YXRzLmhpZ2hTY29yZSA9IE1hdGgubWF4KHRoaXMuc3RhdHMuaGlnaFNjb3JlLCB0aGlzLnN0YXRzLnNjb3JlKTtcblxuICAgIC8vIFNtb290aCBnZW5vbWUgaW50ZWdyaXR5IGJvb3N0ICsgdXB3YXJkLXBpdGNoIGNoaW1lIVxuICAgIHRoaXMuc3RhdHMuaW50ZWdyaXR5ID0gTWF0aC5taW4oMTAwLCB0aGlzLnN0YXRzLmludGVncml0eSArIHRvb2xDZmcuaGVhbEJvbnVzKTtcbiAgICB0aGlzLmF1ZGlvLnBsYXlSZXBhaXJDb21wbGV0ZSh0aGlzLnN0YXRzLnN0cmVhaywgdGhpcy5zdGF0cy5pbnRlZ3JpdHkgLyAxMDApO1xuXG4gICAgY29uc3Qgd3kgPSB0aGlzLmdldERhbWFnZVdvcmxkWSh0YXJnZXQpO1xuICAgIHRoaXMuZW1pdEJ1cnN0KHRhcmdldC54LCB3eSwgMHgyZWZmOWMsIDE4KTtcbiAgICB0aGlzLnNwYXduRmxvYXRpbmdUZXh0KFxuICAgICAgdGFyZ2V0LngsXG4gICAgICB3eSAtIDIyLFxuICAgICAgc3BlZWRCb251cyA+IDAgPyBgUExBU01BIFNOSVAhICske2dhaW5lZH1gIDogYFBBVENIRUQhICske2dhaW5lZH1gLFxuICAgICAgJyMyZWZmOWMnLFxuICAgICk7XG5cbiAgICBpZiAobmF2aWdhdG9yLnZpYnJhdGUpIHtcbiAgICAgIHRyeSB7XG4gICAgICAgIG5hdmlnYXRvci52aWJyYXRlKDEyKTtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICAvLyBpZ25vcmUgdW5zdXBwb3J0ZWQgdmlicmF0aW9uIGVycm9yc1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgb25EYW1hZ2VCcmVhY2hlZEdhdGUoZDogRGFtYWdlTm9kZSk6IHZvaWQge1xuICAgIGNvbnN0IHBlbmFsdHkgPVxuICAgICAgZC5raW5kID09PSAnZGltZXInID8gR0FNRV9DT05GSUcuZGltZXJNdXRhdGlvblBlbmFsdHkgOiBHQU1FX0NPTkZJRy5icmVha011dGF0aW9uUGVuYWx0eTtcbiAgICB0aGlzLnN0YXRzLmludGVncml0eSA9IE1hdGgubWF4KDAsIHRoaXMuc3RhdHMuaW50ZWdyaXR5IC0gcGVuYWx0eSk7XG4gICAgdGhpcy5zdGF0cy5tdXRhdGlvbnNDb3VudCArPSAxO1xuICAgIHRoaXMuc3RhdHMuc3RyZWFrID0gMDtcblxuICAgIHRoaXMuYXVkaW8ucGxheU11dGF0aW9uKCk7XG4gICAgdGhpcy5jYW1lcmFzLm1haW4uc2hha2UoMjIwLCAwLjAxKTtcblxuICAgIGNvbnN0IHd5ID0gdGhpcy5nZXREYW1hZ2VXb3JsZFkoZCk7XG4gICAgdGhpcy5lbWl0QnVyc3QodGhpcy5nYXRlWCArIDEwLCB3eSwgMHhmZjNiNWMsIDIyKTtcbiAgICB0aGlzLnNwYXduRmxvYXRpbmdUZXh0KHRoaXMuZ2F0ZVggKyA1NSwgd3kgLSAyMCwgYE1VVEFUSU9OISAtJHtwZW5hbHR5fSVgLCAnI2ZmM2I1YycpO1xuXG4gICAgaWYgKHRoaXMuc3RhdHMuaW50ZWdyaXR5IDw9IDApIHtcbiAgICAgIHRoaXMudHJpZ2dlckdhbWVPdmVyKCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBjb21wbGV0ZU1pdG9zaXNDeWNsZSgpOiB2b2lkIHtcbiAgICB0aGlzLnN0YXRzLmN5Y2xlICs9IDE7XG4gICAgdGhpcy5zdGF0cy5jeWNsZUR1cmF0aW9uID0gR0FNRV9DT05GSUcuY3ljbGVEdXJhdGlvbkJhc2UgKyBNYXRoLm1pbigxOCwgKHRoaXMuc3RhdHMuY3ljbGUgLSAxKSAqIDMpO1xuICAgIHRoaXMuc3RhdHMuY3ljbGVUaW1lTGVmdCA9IHRoaXMuc3RhdHMuY3ljbGVEdXJhdGlvbjtcbiAgICB0aGlzLnN0YXRzLnNjb3JlICs9IEdBTUVfQ09ORklHLmN5Y2xlQm9udXNTY29yZTtcbiAgICB0aGlzLnN0YXRzLmhpZ2hTY29yZSA9IE1hdGgubWF4KHRoaXMuc3RhdHMuaGlnaFNjb3JlLCB0aGlzLnN0YXRzLnNjb3JlKTtcbiAgICB0aGlzLnN0YXRzLmludGVncml0eSA9IE1hdGgubWluKDEwMCwgdGhpcy5zdGF0cy5pbnRlZ3JpdHkgKyAxNCk7XG5cbiAgICB0aGlzLmF1ZGlvLnBsYXlDeWNsZUNvbXBsZXRlKCk7XG4gICAgdGhpcy5odWQuc2hvd0FsZXJ0KGBNSVRPU0lTIENZQ0xFICR7dGhpcy5zdGF0cy5jeWNsZSAtIDF9IENPTVBMRVRFISArJHtHQU1FX0NPTkZJRy5jeWNsZUJvbnVzU2NvcmV9YCwgJ3N1Y2Nlc3MnLCAyNjAwKTtcbiAgICB0aGlzLmVtaXRCdXJzdCh0aGlzLmdhdGVYICsgMjAsIHRoaXMuaGVsaXhZLCAweDM4ZTJmZiwgMjgpO1xuICAgIHRoaXMub25QZXJzaXN0UmVjb3JkKHRoaXMuc3RhdHMuaGlnaFNjb3JlLCB0aGlzLnN0YXRzLmN5Y2xlLCB0aGlzLnN0YXRzLnJlcGFpcmVkQ291bnQpO1xuICB9XG5cbiAgcHJpdmF0ZSB0cmlnZ2VyR2FtZU92ZXIoKTogdm9pZCB7XG4gICAgdGhpcy5zY3JlZW4gPSAnZ2FtZW92ZXInO1xuICAgIHRoaXMuc3RhdHMuaGlnaFNjb3JlID0gTWF0aC5tYXgodGhpcy5zdGF0cy5oaWdoU2NvcmUsIHRoaXMuc3RhdHMuc2NvcmUpO1xuICAgIHRoaXMuc2F2ZWRIaWdoU2NvcmUgPSB0aGlzLnN0YXRzLmhpZ2hTY29yZTtcbiAgICB0aGlzLm9uUGVyc2lzdFJlY29yZCh0aGlzLnN0YXRzLmhpZ2hTY29yZSwgdGhpcy5zdGF0cy5jeWNsZSwgdGhpcy5zdGF0cy5yZXBhaXJlZENvdW50KTtcbiAgICB0aGlzLmh1ZC5oaWRlQWxlcnQoKTtcbiAgICB0aGlzLmh1ZC5zZXRTY3JlZW4oJ2dhbWVvdmVyJywgdGhpcy5zdGF0cyk7XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZUhhemFyZHMoZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIC8vIFBhc3NpdmUgY29vbGluZyB3aGVuIG5vdCBvdmVyaGVhdGVkXG4gICAgaWYgKCF0aGlzLmhhemFyZHMub3ZlcmhlYXRlZCkge1xuICAgICAgdGhpcy5oYXphcmRzLmhlYXQgPSBNYXRoLm1heCgwLCB0aGlzLmhhemFyZHMuaGVhdCAtIEdBTUVfQ09ORklHLmhlYXRQYXNzaXZlQ29vbFJhdGUgKiBkdCk7XG4gICAgfSBlbHNlIHtcbiAgICAgIC8vIFNsb3cgcGFzc2l2ZSBjb29sIGV2ZW4gd2hlbiBvdmVyaGVhdGVkIHNvIHBsYXllciBpc24ndCBzb2Z0bG9ja2VkLCBidXQgdGFwcGluZyBWZW50IGlzIG11Y2ggZmFzdGVyXG4gICAgICB0aGlzLmhhemFyZHMuaGVhdCA9IE1hdGgubWF4KDAsIHRoaXMuaGF6YXJkcy5oZWF0IC0gMi4wICogZHQpO1xuICAgICAgaWYgKHRoaXMuaGF6YXJkcy5oZWF0IDw9IEdBTUVfQ09ORklHLm92ZXJoZWF0UmVjb3ZlclRocmVzaG9sZCkge1xuICAgICAgICB0aGlzLmhhemFyZHMub3ZlcmhlYXRlZCA9IGZhbHNlO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIENvcmUgU2hpZWxkIHRpbWVyXG4gICAgaWYgKHRoaXMuaGF6YXJkcy5zaGllbGRBY3RpdmUpIHtcbiAgICAgIHRoaXMuaGF6YXJkcy5zaGllbGRUaW1lciAtPSBkdDtcbiAgICAgIGlmICh0aGlzLmhhemFyZHMuc2hpZWxkVGltZXIgPD0gMCkge1xuICAgICAgICB0aGlzLmhhemFyZHMuc2hpZWxkQWN0aXZlID0gZmFsc2U7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gQ2VsbHVsYXIgQWxhcm0gY291bnRkb3duICYgdG9vbCBzY3JhbWJsZSBqaXR0ZXJcbiAgICBpZiAodGhpcy5oYXphcmRzLmFsYXJtVGltZXIgPiAwKSB7XG4gICAgICB0aGlzLmhhemFyZHMuYWxhcm1UaW1lciAtPSBkdDtcbiAgICAgIHRoaXMuYWxhcm1KaXR0ZXJUaW1lciAtPSBkdDtcbiAgICAgIGlmICh0aGlzLmFsYXJtSml0dGVyVGltZXIgPD0gMCkge1xuICAgICAgICB0aGlzLmFsYXJtSml0dGVyVGltZXIgPSAxLjQ1O1xuICAgICAgICBjb25zdCBvdGhlcnMgPSBUT09MX09SREVSLmZpbHRlcigodCkgPT4gdCAhPT0gdGhpcy5hY3RpdmVUb29sKTtcbiAgICAgICAgdGhpcy5hY3RpdmVUb29sID0gb3RoZXJzW01hdGguZmxvb3IoTWF0aC5yYW5kb20oKSAqIG90aGVycy5sZW5ndGgpXTtcbiAgICAgIH1cbiAgICAgIGlmICh0aGlzLmhhemFyZHMuYWxhcm1UaW1lciA8PSAwKSB7XG4gICAgICAgIHRoaXMuaHVkLnNob3dBbGVydCgnVE9PTCBDT05UUk9MUyBSRVNUT1JFRCcsICdzdWNjZXNzJywgMTQwMCk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gU29sYXIgRmxhcmUgcHJvZ3Jlc3Npb25cbiAgICBpZiAodGhpcy5oYXphcmRzLmZsYXJlUGhhc2UgPT09ICd3YXJuaW5nJykge1xuICAgICAgdGhpcy5oYXphcmRzLmZsYXJlVGltZXIgLT0gZHQ7XG4gICAgICB0aGlzLmhhemFyZHMuZmxhcmVJbnRlbnNpdHkgPSBQaGFzZXIuTWF0aC5DbGFtcCh0aGlzLmhhemFyZHMuZmxhcmVJbnRlbnNpdHkgKyBkdCAqIDAuMjUsIDAsIDAuMzUpO1xuICAgICAgaWYgKHRoaXMuaGF6YXJkcy5mbGFyZVRpbWVyIDw9IDApIHtcbiAgICAgICAgdGhpcy5oYXphcmRzLmZsYXJlUGhhc2UgPSAnYWN0aXZlJztcbiAgICAgICAgdGhpcy5oYXphcmRzLmZsYXJlVGltZXIgPSA3LjA7XG4gICAgICAgIHRoaXMuYXVkaW8ucGxheUZsYXJlKCk7XG4gICAgICAgIHRoaXMuaHVkLnNob3dBbGVydCgnU09MQVIgRkxBUkUhIEVOR0FHRSBDT1JFIFNISUVMRCEnLCAnZmxhcmUnLCA0NTAwKTtcbiAgICAgIH1cbiAgICB9IGVsc2UgaWYgKHRoaXMuaGF6YXJkcy5mbGFyZVBoYXNlID09PSAnYWN0aXZlJykge1xuICAgICAgdGhpcy5oYXphcmRzLmZsYXJlVGltZXIgLT0gZHQ7XG4gICAgICB0aGlzLmhhemFyZHMuZmxhcmVJbnRlbnNpdHkgPSBQaGFzZXIuTWF0aC5DbGFtcCh0aGlzLmhhemFyZHMuZmxhcmVJbnRlbnNpdHkgKyBkdCAqIDAuOSwgMCwgMC44OCk7XG4gICAgICBpZiAodGhpcy5oYXphcmRzLmZsYXJlVGltZXIgPD0gMCkge1xuICAgICAgICB0aGlzLmhhemFyZHMuZmxhcmVQaGFzZSA9ICdub25lJztcbiAgICAgIH1cbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5oYXphcmRzLmZsYXJlSW50ZW5zaXR5ID0gTWF0aC5tYXgoMCwgdGhpcy5oYXphcmRzLmZsYXJlSW50ZW5zaXR5IC0gZHQgKiAyLjIpO1xuICAgIH1cblxuICAgIC8vIFBlcmlvZGljIGR5bmFtaWMgaGF6YXJkIGRpcmVjdG9yXG4gICAgdGhpcy5oYXphcmRzLm5leHRIYXphcmRDb29sZG93biAtPSBkdDtcbiAgICBpZiAodGhpcy5oYXphcmRzLm5leHRIYXphcmRDb29sZG93biA8PSAwKSB7XG4gICAgICBjb25zdCBiYXNlV2FpdCA9IE1hdGgubWF4KDkuNSwgMTYuNSAtICh0aGlzLnN0YXRzLmN5Y2xlIC0gMSkgKiAxLjMpO1xuICAgICAgdGhpcy5oYXphcmRzLm5leHRIYXphcmRDb29sZG93biA9IGJhc2VXYWl0ICsgTWF0aC5yYW5kb20oKSAqIDQuNTtcblxuICAgICAgY29uc3Qgcm9sbCA9IE1hdGgucmFuZG9tKCk7XG4gICAgICBpZiAocm9sbCA8IDAuMzYgJiYgdGhpcy5oYXphcmRzLmFsYXJtVGltZXIgPD0gMCkge1xuICAgICAgICB0aGlzLnRyaWdnZXJDZWxsdWxhckFsYXJtKCk7XG4gICAgICB9IGVsc2UgaWYgKHJvbGwgPCAwLjcyICYmIHRoaXMuaGF6YXJkcy5mbGFyZVBoYXNlID09PSAnbm9uZScpIHtcbiAgICAgICAgdGhpcy50cmlnZ2VyU29sYXJGbGFyZSgpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy50cmlnZ2VyVGhlcm1hbFN1cmdlKCk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSB0cmlnZ2VyQ2VsbHVsYXJBbGFybSgpOiB2b2lkIHtcbiAgICB0aGlzLmhhemFyZHMuYWxhcm1UaW1lciA9IEdBTUVfQ09ORklHLmFsYXJtRHVyYXRpb247XG4gICAgdGhpcy5hbGFybUppdHRlclRpbWVyID0gMC4yO1xuICAgIHRoaXMuY2FtZXJhcy5tYWluLnNoYWtlKDM4MCwgMC4wMTIpO1xuICAgIHRoaXMuYXVkaW8ucGxheUFsYXJtKCk7XG4gICAgdGhpcy5odWQuc2hvd0FsZXJ0KCdDRUxMVUxBUiBBTEFSTSEgVE9PTFMgU0NSQU1CTEVEIScsICdhbGFybScsIDQyMDApO1xuICB9XG5cbiAgcHJpdmF0ZSB0cmlnZ2VyU29sYXJGbGFyZSgpOiB2b2lkIHtcbiAgICB0aGlzLmhhemFyZHMuZmxhcmVQaGFzZSA9ICd3YXJuaW5nJztcbiAgICB0aGlzLmhhemFyZHMuZmxhcmVUaW1lciA9IEdBTUVfQ09ORklHLmZsYXJlV2FybmluZ0R1cmF0aW9uO1xuICAgIHRoaXMuYXVkaW8ucGxheUZsYXJlKCk7XG4gICAgdGhpcy5odWQuc2hvd0FsZXJ0KCdTT0xBUiBGTEFSRSBJTkNPTUlORyEgUkVBRFkgQ09SRSBTSElFTEQhJywgJ2ZsYXJlJywgMjYwMCk7XG4gIH1cblxuICBwcml2YXRlIHRyaWdnZXJUaGVybWFsU3VyZ2UoKTogdm9pZCB7XG4gICAgdGhpcy5oYXphcmRzLmhlYXQgPSBNYXRoLm1pbigxMDAsIHRoaXMuaGF6YXJkcy5oZWF0ICsgNTIpO1xuICAgIGlmICh0aGlzLmhhemFyZHMuaGVhdCA+PSBHQU1FX0NPTkZJRy5vdmVyaGVhdFRocmVzaG9sZCkge1xuICAgICAgdGhpcy5oYXphcmRzLm92ZXJoZWF0ZWQgPSB0cnVlO1xuICAgIH1cbiAgICB0aGlzLmF1ZGlvLnBsYXlBbGFybSgpO1xuICAgIHRoaXMuaHVkLnNob3dBbGVydCgnVEhFUk1BTCBTVVJHRSEgVEFQIENPT0xJTkcgVkVOVCEnLCAnaGVhdCcsIDMyMDApO1xuICB9XG5cbiAgcHJpdmF0ZSBlbWl0QnVyc3QoeDogbnVtYmVyLCB5OiBudW1iZXIsIGNvbG9yOiBudW1iZXIsIGNvdW50OiBudW1iZXIpOiB2b2lkIHtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IGNvdW50OyBpKyspIHtcbiAgICAgIGNvbnN0IGFuZyA9IChNYXRoLlBJICogMiAqIGkpIC8gY291bnQgKyBNYXRoLnJhbmRvbSgpICogMC40O1xuICAgICAgY29uc3Qgc3BkID0gNjUgKyBNYXRoLnJhbmRvbSgpICogMTc1O1xuICAgICAgdGhpcy5zcGFya3MucHVzaCh7XG4gICAgICAgIHgsXG4gICAgICAgIHksXG4gICAgICAgIHZ4OiBNYXRoLmNvcyhhbmcpICogc3BkLFxuICAgICAgICB2eTogTWF0aC5zaW4oYW5nKSAqIHNwZCxcbiAgICAgICAgbGlmZTogMC4zNSArIE1hdGgucmFuZG9tKCkgKiAwLjI4LFxuICAgICAgICBtYXhMaWZlOiAwLjYzLFxuICAgICAgICBzaXplOiAyLjUgKyBNYXRoLnJhbmRvbSgpICogMy41LFxuICAgICAgICBjb2xvcixcbiAgICAgIH0pO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgc3Bhd25GbG9hdGluZ1RleHQoeDogbnVtYmVyLCB5OiBudW1iZXIsIHRleHQ6IHN0cmluZywgY29sb3I6IHN0cmluZyk6IHZvaWQge1xuICAgIGNvbnN0IHRleHRPYmogPSB0aGlzLmFkZC50ZXh0KHgsIHksIHRleHQsIHtcbiAgICAgIGZvbnRGYW1pbHk6ICdcIkNoYWtyYSBQZXRjaFwiLCBzYW5zLXNlcmlmJyxcbiAgICAgIGZvbnRTaXplOiAnMTVweCcsXG4gICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgIGNvbG9yLFxuICAgICAgc3Ryb2tlOiAnIzAzMDgxNicsXG4gICAgICBzdHJva2VUaGlja25lc3M6IDQsXG4gICAgfSk7XG4gICAgdGV4dE9iai5zZXRPcmlnaW4oMC41LCAwLjUpLnNldERlcHRoKDM1KTtcbiAgICB0aGlzLmZsb2F0aW5nTGFiZWxzLnB1c2goe1xuICAgICAgeCxcbiAgICAgIHksXG4gICAgICB2eTogLTQyLFxuICAgICAgbGlmZTogMS4wNSxcbiAgICAgIG1heExpZmU6IDEuMDUsXG4gICAgICB0ZXh0T2JqLFxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVTcGFya3MoZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGZvciAobGV0IGkgPSB0aGlzLnNwYXJrcy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3QgcyA9IHRoaXMuc3BhcmtzW2ldO1xuICAgICAgcy54ICs9IHMudnggKiBkdDtcbiAgICAgIHMueSArPSBzLnZ5ICogZHQ7XG4gICAgICBzLnZ4ICo9IDAuOTQ7XG4gICAgICBzLnZ5ICo9IDAuOTQ7XG4gICAgICBzLmxpZmUgLT0gZHQ7XG4gICAgICBpZiAocy5saWZlIDw9IDApIHRoaXMuc3BhcmtzLnNwbGljZShpLCAxKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZUZsb2F0aW5nTGFiZWxzKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBmb3IgKGxldCBpID0gdGhpcy5mbG9hdGluZ0xhYmVscy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3QgZmwgPSB0aGlzLmZsb2F0aW5nTGFiZWxzW2ldO1xuICAgICAgZmwueSArPSBmbC52eSAqIGR0O1xuICAgICAgZmwubGlmZSAtPSBkdDtcbiAgICAgIGZsLnRleHRPYmouc2V0UG9zaXRpb24oZmwueCwgZmwueSk7XG4gICAgICBmbC50ZXh0T2JqLnNldEFscGhhKE1hdGgubWF4KDAsIGZsLmxpZmUgLyBmbC5tYXhMaWZlKSk7XG4gICAgICBpZiAoZmwubGlmZSA8PSAwKSB7XG4gICAgICAgIGZsLnRleHRPYmouZGVzdHJveSgpO1xuICAgICAgICB0aGlzLmZsb2F0aW5nTGFiZWxzLnNwbGljZShpLCAxKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZVJheXMoZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGZvciAobGV0IGkgPSB0aGlzLnJheXMubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIHRoaXMucmF5c1tpXS5saWZlIC09IGR0O1xuICAgICAgaWYgKHRoaXMucmF5c1tpXS5saWZlIDw9IDApIHRoaXMucmF5cy5zcGxpY2UoaSwgMSk7XG4gICAgfVxuICB9XG5cbiAgLy8gUmVuZGVyaW5nOiBMdW1pbm91cyAyRCBOZW9uIERvdWJsZS1IZWxpeCwgRGFtYWdlIFNpdGVzLCBCb3RzLCBSYXlzLCBTaGllbGRzLCBhbmQgSGF6YXJkIE92ZXJsYXlzXG4gIHByaXZhdGUgcmVuZGVyU2NlbmUoKTogdm9pZCB7XG4gICAgdGhpcy5oZWxpeEdmeC5jbGVhcigpO1xuICAgIHRoaXMuZnhHZnguY2xlYXIoKTtcbiAgICB0aGlzLm92ZXJsYXlHZnguY2xlYXIoKTtcbiAgICB0aGlzLnJldGljbGVHZnguY2xlYXIoKTtcblxuICAgIHRoaXMuZHJhd0hlbGl4KCk7XG4gICAgdGhpcy5kcmF3R2F0ZVNjYW5uZXIoKTtcbiAgICB0aGlzLmRyYXdEYW1hZ2VOb2RlcygpO1xuICAgIHRoaXMuZHJhd0JvdFRyYWlscygpO1xuICAgIHRoaXMuZHJhd1JheXNBbmRTcGFya3MoKTtcbiAgICB0aGlzLmRyYXdIYXphcmRPdmVybGF5cygpO1xuICAgIHRoaXMuZHJhd0dhbWVwYWRSZXRpY2xlKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdIZWxpeCgpOiB2b2lkIHtcbiAgICBjb25zdCBzdGFydFggPSB0aGlzLmdhdGVYIC0gMTg7XG4gICAgY29uc3QgZW5kWCA9IHRoaXMudmlld1cgKyAyNDtcbiAgICBjb25zdCBzdGVwID0gMTQ7XG4gICAgY29uc3QgcnVuZ1NwYWNpbmcgPSAzODtcblxuICAgIC8vIDEuIEJhc2UtcGFpciBydW5nc1xuICAgIGNvbnN0IGZpcnN0UnVuZ1dvcmxkID0gTWF0aC5mbG9vcigoc3RhcnRYICsgdGhpcy5zY3JvbGxPZmZzZXQpIC8gcnVuZ1NwYWNpbmcpICogcnVuZ1NwYWNpbmc7XG4gICAgZm9yIChsZXQgd3ggPSBmaXJzdFJ1bmdXb3JsZDsgd3ggPCBlbmRYICsgdGhpcy5zY3JvbGxPZmZzZXQ7IHd4ICs9IHJ1bmdTcGFjaW5nKSB7XG4gICAgICBjb25zdCBzeCA9IHd4IC0gdGhpcy5zY3JvbGxPZmZzZXQ7XG4gICAgICBpZiAoc3ggPCBzdGFydFggfHwgc3ggPiBlbmRYKSBjb250aW51ZTtcblxuICAgICAgLy8gU2tpcCBydW5ncyBpbnNpZGUgYSBzZXZlcmUgZG91YmxlLXN0cmFuZCBicmVhayBnYXBcbiAgICAgIGNvbnN0IG5lYXJCcmVhayA9IHRoaXMuZGFtYWdlcy5zb21lKFxuICAgICAgICAoZCkgPT4gZC5raW5kID09PSAnYnJlYWsnICYmICFkLnJlcGFpcmVkICYmIE1hdGguYWJzKGQueCAtIHN4KSA8IDMwLFxuICAgICAgKTtcbiAgICAgIGlmIChuZWFyQnJlYWspIGNvbnRpbnVlO1xuXG4gICAgICBjb25zdCBwaGFzZSA9IHd4ICogdGhpcy5oZWxpeEZyZXE7XG4gICAgICBjb25zdCB5MSA9IHRoaXMuaGVsaXhZICsgTWF0aC5zaW4ocGhhc2UpICogdGhpcy5oZWxpeEFtcDtcbiAgICAgIGNvbnN0IHkyID0gdGhpcy5oZWxpeFkgLSBNYXRoLnNpbihwaGFzZSkgKiB0aGlzLmhlbGl4QW1wO1xuICAgICAgY29uc3QgZGVwdGhBbHBoYSA9IDAuMjUgKyAwLjQ1ICogTWF0aC5hYnMoTWF0aC5zaW4ocGhhc2UpKTtcblxuICAgICAgY29uc3QgcnVuZ0NvbG9yID0gTWF0aC5mbG9vcih3eCAvIHJ1bmdTcGFjaW5nKSAlIDIgPT09IDAgPyAweDI2YzZmZiA6IDB4NDVmZmJlO1xuICAgICAgdGhpcy5oZWxpeEdmeC5saW5lU3R5bGUoMywgcnVuZ0NvbG9yLCBkZXB0aEFscGhhICogMC40NSk7XG4gICAgICB0aGlzLmhlbGl4R2Z4LmJlZ2luUGF0aCgpO1xuICAgICAgdGhpcy5oZWxpeEdmeC5tb3ZlVG8oc3gsIHkxKTtcbiAgICAgIHRoaXMuaGVsaXhHZngubGluZVRvKHN4LCB5Mik7XG4gICAgICB0aGlzLmhlbGl4R2Z4LnN0cm9rZVBhdGgoKTtcblxuICAgICAgLy8gR2xvd2luZyBudWNsZW90aWRlIG5vZGVzIGF0IHJ1bmcgbWlkcG9pbnRzXG4gICAgICBjb25zdCBtaWRZID0gKHkxICsgeTIpICogMC41O1xuICAgICAgdGhpcy5oZWxpeEdmeC5maWxsU3R5bGUocnVuZ0NvbG9yLCBkZXB0aEFscGhhICogMC44NSk7XG4gICAgICB0aGlzLmhlbGl4R2Z4LmZpbGxDaXJjbGUoc3gsIG1pZFksIDIuNSk7XG4gICAgfVxuXG4gICAgLy8gMi4gSW50ZXJ0d2luZWQgbHVtaW5vdXMgZG91YmxlLWhlbGl4IGJhY2tib25lcyAob3V0ZXIgZ2xvdyArIGNyaXNwIGNvcmUpXG4gICAgY29uc3QgZHJhd1N0cmFuZCA9IChzaWduOiAxIHwgLTEsIG91dGVyQ29sb3I6IG51bWJlciwgY29yZUNvbG9yOiBudW1iZXIpID0+IHtcbiAgICAgIGZvciAoY29uc3QgcGFzcyBvZiBbXG4gICAgICAgIHsgd2lkdGg6IDEyLCBjb2xvcjogb3V0ZXJDb2xvciwgYWxwaGE6IDAuMTYgfSxcbiAgICAgICAgeyB3aWR0aDogNiwgY29sb3I6IG91dGVyQ29sb3IsIGFscGhhOiAwLjQ1IH0sXG4gICAgICAgIHsgd2lkdGg6IDIuNiwgY29sb3I6IGNvcmVDb2xvciwgYWxwaGE6IDAuOTUgfSxcbiAgICAgIF0pIHtcbiAgICAgICAgdGhpcy5oZWxpeEdmeC5saW5lU3R5bGUocGFzcy53aWR0aCwgcGFzcy5jb2xvciwgcGFzcy5hbHBoYSk7XG4gICAgICAgIGxldCBkcmF3aW5nID0gZmFsc2U7XG4gICAgICAgIGZvciAobGV0IHN4ID0gc3RhcnRYOyBzeCA8PSBlbmRYOyBzeCArPSBzdGVwKSB7XG4gICAgICAgICAgY29uc3QgbmVhckJyZWFrID0gdGhpcy5kYW1hZ2VzLnNvbWUoXG4gICAgICAgICAgICAoZCkgPT4gZC5raW5kID09PSAnYnJlYWsnICYmICFkLnJlcGFpcmVkICYmIE1hdGguYWJzKGQueCAtIHN4KSA8IDI2LFxuICAgICAgICAgICk7XG4gICAgICAgICAgaWYgKG5lYXJCcmVhaykge1xuICAgICAgICAgICAgaWYgKGRyYXdpbmcpIHtcbiAgICAgICAgICAgICAgdGhpcy5oZWxpeEdmeC5zdHJva2VQYXRoKCk7XG4gICAgICAgICAgICAgIGRyYXdpbmcgPSBmYWxzZTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGNvbnRpbnVlO1xuICAgICAgICAgIH1cbiAgICAgICAgICBjb25zdCBwaGFzZSA9IChzeCArIHRoaXMuc2Nyb2xsT2Zmc2V0KSAqIHRoaXMuaGVsaXhGcmVxO1xuICAgICAgICAgIGNvbnN0IHN5ID0gdGhpcy5oZWxpeFkgKyBNYXRoLnNpbihwaGFzZSkgKiB0aGlzLmhlbGl4QW1wICogc2lnbjtcbiAgICAgICAgICBpZiAoIWRyYXdpbmcpIHtcbiAgICAgICAgICAgIHRoaXMuaGVsaXhHZnguYmVnaW5QYXRoKCk7XG4gICAgICAgICAgICB0aGlzLmhlbGl4R2Z4Lm1vdmVUbyhzeCwgc3kpO1xuICAgICAgICAgICAgZHJhd2luZyA9IHRydWU7XG4gICAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgIHRoaXMuaGVsaXhHZngubGluZVRvKHN4LCBzeSk7XG4gICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICAgIGlmIChkcmF3aW5nKSB0aGlzLmhlbGl4R2Z4LnN0cm9rZVBhdGgoKTtcbiAgICAgIH1cbiAgICB9O1xuXG4gICAgZHJhd1N0cmFuZCgxLCAweDE2YjhmZiwgMHhhOGY1ZmYpO1xuICAgIGRyYXdTdHJhbmQoLTEsIDB4ZDgzMmZmLCAweGZmYmFmMCk7XG5cbiAgICAvLyAzLiBUcmF2ZWxsaW5nIGx1bWlub3VzIGVuZXJneSBwdWxzZXMgYWxvbmcgdGhlIHN0cmFuZHNcbiAgICBmb3IgKGNvbnN0IHAgb2YgdGhpcy5wdWxzZXMpIHtcbiAgICAgIGlmIChwLnggPCBzdGFydFggfHwgcC54ID4gZW5kWCkgY29udGludWU7XG4gICAgICBjb25zdCBwaGFzZSA9IChwLnggKyB0aGlzLnNjcm9sbE9mZnNldCkgKiB0aGlzLmhlbGl4RnJlcTtcbiAgICAgIGNvbnN0IHNpZ24gPSBwLnN0cmFuZCA9PT0gMCA/IDEgOiAtMTtcbiAgICAgIGNvbnN0IHB5ID0gdGhpcy5oZWxpeFkgKyBNYXRoLnNpbihwaGFzZSkgKiB0aGlzLmhlbGl4QW1wICogc2lnbjtcbiAgICAgIHRoaXMuaGVsaXhHZnguZmlsbFN0eWxlKHAuY29sb3IsIDAuMjUpO1xuICAgICAgdGhpcy5oZWxpeEdmeC5maWxsQ2lyY2xlKHAueCwgcHksIDExKTtcbiAgICAgIHRoaXMuaGVsaXhHZnguZmlsbFN0eWxlKDB4ZmZmZmZmLCAwLjkpO1xuICAgICAgdGhpcy5oZWxpeEdmeC5maWxsQ2lyY2xlKHAueCwgcHksIDQpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZHJhd0dhdGVTY2FubmVyKCk6IHZvaWQge1xuICAgIGNvbnN0IHRvcFkgPSB0aGlzLmhlbGl4WSAtIHRoaXMuaGVsaXhBbXAgKiAxLjQ1O1xuICAgIGNvbnN0IGJvdFkgPSB0aGlzLmhlbGl4WSArIHRoaXMuaGVsaXhBbXAgKiAxLjQ1O1xuXG4gICAgLy8gRGFuZ2VyIGdsb3cgaWYgYW55IHVucGF0Y2hlZCBkYW1hZ2UgaXMgY2xvc2UgdG8gdGhlIE1pdG9zaXMgR2F0ZVxuICAgIGNvbnN0IGRhbmdlckNsb3NlID0gdGhpcy5kYW1hZ2VzLnNvbWUoXG4gICAgICAoZCkgPT4gIWQucmVwYWlyZWQgJiYgIWQubWlzc2VkICYmIGQueCAtIHRoaXMuZ2F0ZVggPCAxODAsXG4gICAgKTtcbiAgICBjb25zdCBiZWFtQ29sb3IgPSBkYW5nZXJDbG9zZSA/IDB4ZmYzYjVjIDogMHgzOGUyZmY7XG4gICAgY29uc3QgYmVhbUFscGhhID0gZGFuZ2VyQ2xvc2UgPyAwLjM1ICsgMC4yICogTWF0aC5zaW4odGhpcy5zaW1UaW1lICogMTYpIDogMC4yMjtcblxuICAgIHRoaXMuZnhHZngubGluZVN0eWxlKDEwLCBiZWFtQ29sb3IsIGJlYW1BbHBoYSAqIDAuNDUpO1xuICAgIHRoaXMuZnhHZnguYmVnaW5QYXRoKCk7XG4gICAgdGhpcy5meEdmeC5tb3ZlVG8odGhpcy5nYXRlWCArIDEyLCB0b3BZKTtcbiAgICB0aGlzLmZ4R2Z4LmxpbmVUbyh0aGlzLmdhdGVYICsgMTIsIGJvdFkpO1xuICAgIHRoaXMuZnhHZnguc3Ryb2tlUGF0aCgpO1xuXG4gICAgdGhpcy5meEdmeC5saW5lU3R5bGUoMi41LCBiZWFtQ29sb3IsIDAuODUpO1xuICAgIHRoaXMuZnhHZnguYmVnaW5QYXRoKCk7XG4gICAgdGhpcy5meEdmeC5tb3ZlVG8odGhpcy5nYXRlWCArIDEyLCB0b3BZKTtcbiAgICB0aGlzLmZ4R2Z4LmxpbmVUbyh0aGlzLmdhdGVYICsgMTIsIGJvdFkpO1xuICAgIHRoaXMuZnhHZnguc3Ryb2tlUGF0aCgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3RGFtYWdlTm9kZXMoKTogdm9pZCB7XG4gICAgZm9yIChjb25zdCBkIG9mIHRoaXMuZGFtYWdlcykge1xuICAgICAgaWYgKGQucmVwYWlyZWQgfHwgZC5taXNzZWQpIGNvbnRpbnVlO1xuICAgICAgY29uc3Qgd3kgPSB0aGlzLmdldERhbWFnZVdvcmxkWShkKTtcbiAgICAgIGNvbnN0IHB1bHNlID0gMC41ICsgMC41ICogTWF0aC5zaW4oZC5wdWxzZVRpbWVyICogNyk7XG5cbiAgICAgIGlmIChkLmtpbmQgPT09ICdkaW1lcicpIHtcbiAgICAgICAgLy8gVGh5bWluZSBEaW1lciAoVVYgS2luayk6IGdsb3dpbmcgd2FycGVkIGFtYmVyLW1hZ2VudGEga2luayArIHB1bHNpbmcgZGlhbW9uZCByaW5nXG4gICAgICAgIGNvbnN0IHIgPSAyNCArIHB1bHNlICogNTtcbiAgICAgICAgdGhpcy5meEdmeC5maWxsU3R5bGUoMHhmZmI4MzAsIDAuMTYgKyBwdWxzZSAqIDAuMTIpO1xuICAgICAgICB0aGlzLmZ4R2Z4LmZpbGxDaXJjbGUoZC54LCB3eSwgciArIDYpO1xuXG4gICAgICAgIC8vIFdhcnBlZCB6aWd6YWcga2luayBsaW5lc1xuICAgICAgICB0aGlzLmZ4R2Z4LmxpbmVTdHlsZSg0LCAweGZmM2RiOCwgMC45Mik7XG4gICAgICAgIHRoaXMuZnhHZnguYmVnaW5QYXRoKCk7XG4gICAgICAgIHRoaXMuZnhHZngubW92ZVRvKGQueCAtIDE2LCB3eSAtIDEyKTtcbiAgICAgICAgdGhpcy5meEdmeC5saW5lVG8oZC54IC0gNCwgd3kgKyA4KTtcbiAgICAgICAgdGhpcy5meEdmeC5saW5lVG8oZC54ICsgOCwgd3kgLSAxMCk7XG4gICAgICAgIHRoaXMuZnhHZngubGluZVRvKGQueCArIDE4LCB3eSArIDEwKTtcbiAgICAgICAgdGhpcy5meEdmeC5zdHJva2VQYXRoKCk7XG5cbiAgICAgICAgLy8gT3V0ZXIgdGFyZ2V0IGRpYW1vbmRcbiAgICAgICAgdGhpcy5meEdmeC5saW5lU3R5bGUoMiwgMHhmZmQxNjYsIDAuODgpO1xuICAgICAgICB0aGlzLmZ4R2Z4LmJlZ2luUGF0aCgpO1xuICAgICAgICB0aGlzLmZ4R2Z4Lm1vdmVUbyhkLngsIHd5IC0gcik7XG4gICAgICAgIHRoaXMuZnhHZngubGluZVRvKGQueCArIHIsIHd5KTtcbiAgICAgICAgdGhpcy5meEdmeC5saW5lVG8oZC54LCB3eSArIHIpO1xuICAgICAgICB0aGlzLmZ4R2Z4LmxpbmVUbyhkLnggLSByLCB3eSk7XG4gICAgICAgIHRoaXMuZnhHZnguY2xvc2VQYXRoKCk7XG4gICAgICAgIHRoaXMuZnhHZnguc3Ryb2tlUGF0aCgpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgLy8gRG91YmxlLVN0cmFuZCBCcmVhazogc2V2ZXJlZCBjcmltc29uIHNwYXJraW5nIGdhcCArIGhhemFyZCB0YXJnZXQgYnJhY2tldHNcbiAgICAgICAgY29uc3QgciA9IDI4ICsgcHVsc2UgKiA1O1xuICAgICAgICB0aGlzLmZ4R2Z4LmZpbGxTdHlsZSgweGZmM2I1YywgMC4xOCArIHB1bHNlICogMC4xNCk7XG4gICAgICAgIHRoaXMuZnhHZnguZmlsbENpcmNsZShkLngsIHd5LCByICsgNSk7XG5cbiAgICAgICAgLy8gQ3JhY2tsaW5nIGVsZWN0cmljIGFyYyBhY3Jvc3MgdGhlIGdhcFxuICAgICAgICB0aGlzLmZ4R2Z4LmxpbmVTdHlsZSgyLjUsIDB4ZmY5YmIwLCAwLjk1KTtcbiAgICAgICAgdGhpcy5meEdmeC5iZWdpblBhdGgoKTtcbiAgICAgICAgdGhpcy5meEdmeC5tb3ZlVG8oZC54IC0gMjIsIHd5IC0gNik7XG4gICAgICAgIHRoaXMuZnhHZngubGluZVRvKGQueCAtIDcsIHd5ICsgKChNYXRoLnNpbih0aGlzLnNpbVRpbWUgKiA0MiArIGQuaWQpICogOSkgfCAwKSk7XG4gICAgICAgIHRoaXMuZnhHZngubGluZVRvKGQueCArIDgsIHd5IC0gKChNYXRoLmNvcyh0aGlzLnNpbVRpbWUgKiAzOCArIGQuaWQpICogOSkgfCAwKSk7XG4gICAgICAgIHRoaXMuZnhHZngubGluZVRvKGQueCArIDIyLCB3eSArIDYpO1xuICAgICAgICB0aGlzLmZ4R2Z4LnN0cm9rZVBhdGgoKTtcblxuICAgICAgICAvLyBDcmltc29uIHdhcm5pbmcgb2N0YWdvbiAvIHJpbmdcbiAgICAgICAgdGhpcy5meEdmeC5saW5lU3R5bGUoMi41LCAweGZmM2I1YywgMC45Mik7XG4gICAgICAgIHRoaXMuZnhHZnguc3Ryb2tlQ2lyY2xlKGQueCwgd3ksIHIpO1xuICAgICAgfVxuXG4gICAgICAvLyBSZXBhaXIgcHJvZ3Jlc3MgYXJjIGlmIGEgYm90IGlzIGFjdGl2ZWx5IHBhdGNoaW5nXG4gICAgICBpZiAoZC5hc3NpZ25lZEJvdElkICE9PSBudWxsKSB7XG4gICAgICAgIGNvbnN0IGFyY1IgPSAzNDtcbiAgICAgICAgdGhpcy5meEdmeC5saW5lU3R5bGUoNC41LCAweDJlZmY5YywgMC45NSk7XG4gICAgICAgIHRoaXMuZnhHZnguYmVnaW5QYXRoKCk7XG4gICAgICAgIHRoaXMuZnhHZnguYXJjKFxuICAgICAgICAgIGQueCxcbiAgICAgICAgICB3eSxcbiAgICAgICAgICBhcmNSLFxuICAgICAgICAgIC1NYXRoLlBJIC8gMixcbiAgICAgICAgICAtTWF0aC5QSSAvIDIgKyBNYXRoLlBJICogMiAqIE1hdGgubWF4KDAuMDYsIGQucHJvZ3Jlc3MpLFxuICAgICAgICAgIGZhbHNlLFxuICAgICAgICApO1xuICAgICAgICB0aGlzLmZ4R2Z4LnN0cm9rZVBhdGgoKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGRyYXdCb3RUcmFpbHMoKTogdm9pZCB7XG4gICAgZm9yIChjb25zdCBib3Qgb2YgdGhpcy5ib3RzKSB7XG4gICAgICBpZiAoYm90LnRyYWlsLmxlbmd0aCA8IDIpIGNvbnRpbnVlO1xuICAgICAgY29uc3QgY29sb3IgPSBUT09MU1tib3QudG9vbF0uY29sb3I7XG4gICAgICBmb3IgKGxldCBpID0gMTsgaSA8IGJvdC50cmFpbC5sZW5ndGg7IGkrKykge1xuICAgICAgICBjb25zdCBhbHBoYSA9IChpIC8gYm90LnRyYWlsLmxlbmd0aCkgKiAwLjU1O1xuICAgICAgICB0aGlzLmZ4R2Z4LmxpbmVTdHlsZSgzLjUgKiAoaSAvIGJvdC50cmFpbC5sZW5ndGgpLCBjb2xvciwgYWxwaGEpO1xuICAgICAgICB0aGlzLmZ4R2Z4LmJlZ2luUGF0aCgpO1xuICAgICAgICB0aGlzLmZ4R2Z4Lm1vdmVUbyhib3QudHJhaWxbaSAtIDFdLngsIGJvdC50cmFpbFtpIC0gMV0ueSk7XG4gICAgICAgIHRoaXMuZnhHZngubGluZVRvKGJvdC50cmFpbFtpXS54LCBib3QudHJhaWxbaV0ueSk7XG4gICAgICAgIHRoaXMuZnhHZnguc3Ryb2tlUGF0aCgpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZHJhd1JheXNBbmRTcGFya3MoKTogdm9pZCB7XG4gICAgZm9yIChjb25zdCByIG9mIHRoaXMucmF5cykge1xuICAgICAgY29uc3QgYSA9IE1hdGgubWF4KDAsIHIubGlmZSAvIHIubWF4TGlmZSk7XG4gICAgICBjb25zdCBjb2wgPSByLmtpbmQgPT09ICdkaW1lcicgPyAweGQ5NjZmZiA6IDB4ZmYzYjVjO1xuICAgICAgdGhpcy5meEdmeC5saW5lU3R5bGUoMTAgKiBhLCBjb2wsIGEgKiAwLjM1KTtcbiAgICAgIHRoaXMuZnhHZnguYmVnaW5QYXRoKCk7XG4gICAgICB0aGlzLmZ4R2Z4Lm1vdmVUbyhyLnN0YXJ0WCwgci5zdGFydFkpO1xuICAgICAgdGhpcy5meEdmeC5saW5lVG8oci50YXJnZXRYLCByLnRhcmdldFkpO1xuICAgICAgdGhpcy5meEdmeC5zdHJva2VQYXRoKCk7XG5cbiAgICAgIHRoaXMuZnhHZngubGluZVN0eWxlKDMgKiBhLCAweGZmZmZmZiwgYSAqIDAuOSk7XG4gICAgICB0aGlzLmZ4R2Z4LmJlZ2luUGF0aCgpO1xuICAgICAgdGhpcy5meEdmeC5tb3ZlVG8oci5zdGFydFgsIHIuc3RhcnRZKTtcbiAgICAgIHRoaXMuZnhHZngubGluZVRvKHIudGFyZ2V0WCwgci50YXJnZXRZKTtcbiAgICAgIHRoaXMuZnhHZnguc3Ryb2tlUGF0aCgpO1xuICAgIH1cblxuICAgIGZvciAoY29uc3QgcyBvZiB0aGlzLnNwYXJrcykge1xuICAgICAgY29uc3QgYSA9IE1hdGgubWF4KDAsIHMubGlmZSAvIHMubWF4TGlmZSk7XG4gICAgICB0aGlzLmZ4R2Z4LmZpbGxTdHlsZShzLmNvbG9yLCBhKTtcbiAgICAgIHRoaXMuZnhHZnguZmlsbENpcmNsZShzLngsIHMueSwgcy5zaXplICogYSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBkcmF3SGF6YXJkT3ZlcmxheXMoKTogdm9pZCB7XG4gICAgLy8gMS4gQ29yZSBTaGllbGQgbHVtaW5vdXMgcHJvdGVjdGl2ZSBkb21lIGFjcm9zcyBoZWxpeFxuICAgIGlmICh0aGlzLmhhemFyZHMuc2hpZWxkQWN0aXZlKSB7XG4gICAgICBjb25zdCBzaGllbGRBbHBoYSA9IE1hdGgubWluKDAuNDUsIHRoaXMuaGF6YXJkcy5zaGllbGRUaW1lciAqIDAuNDUpO1xuICAgICAgdGhpcy5vdmVybGF5R2Z4LmxpbmVTdHlsZSg0LCAweDM4ZTJmZiwgc2hpZWxkQWxwaGEgKiAxLjkpO1xuICAgICAgdGhpcy5vdmVybGF5R2Z4LnN0cm9rZVJvdW5kZWRSZWN0KFxuICAgICAgICB0aGlzLmdhdGVYICsgMjYsXG4gICAgICAgIHRoaXMuaGVsaXhZIC0gdGhpcy5oZWxpeEFtcCAqIDEuNDgsXG4gICAgICAgIHRoaXMudmlld1cgLSB0aGlzLmdhdGVYIC0gNTQsXG4gICAgICAgIHRoaXMuaGVsaXhBbXAgKiAyLjk2LFxuICAgICAgICAyOCxcbiAgICAgICk7XG4gICAgICB0aGlzLm92ZXJsYXlHZnguZmlsbFN0eWxlKDB4MzhlMmZmLCBzaGllbGRBbHBoYSAqIDAuMjQpO1xuICAgICAgdGhpcy5vdmVybGF5R2Z4LmZpbGxSb3VuZGVkUmVjdChcbiAgICAgICAgdGhpcy5nYXRlWCArIDI2LFxuICAgICAgICB0aGlzLmhlbGl4WSAtIHRoaXMuaGVsaXhBbXAgKiAxLjQ4LFxuICAgICAgICB0aGlzLnZpZXdXIC0gdGhpcy5nYXRlWCAtIDU0LFxuICAgICAgICB0aGlzLmhlbGl4QW1wICogMi45NixcbiAgICAgICAgMjgsXG4gICAgICApO1xuICAgIH1cblxuICAgIC8vIDIuIFNvbGFyIEZsYXJlIGJsaW5kaW5nIGxpZ2h0IGZsb29kXG4gICAgaWYgKHRoaXMuaGF6YXJkcy5mbGFyZUludGVuc2l0eSA+IDAuMDEpIHtcbiAgICAgIHRoaXMub3ZlcmxheUdmeC5maWxsU3R5bGUoMHhmZmY1Y2MsIHRoaXMuaGF6YXJkcy5mbGFyZUludGVuc2l0eSk7XG4gICAgICB0aGlzLm92ZXJsYXlHZnguZmlsbFJlY3QoMCwgMCwgdGhpcy52aWV3VywgdGhpcy52aWV3SCk7XG4gICAgfVxuXG4gICAgLy8gMy4gQ2VsbHVsYXIgQWxhcm0gY3JpbXNvbiBlZGdlIHB1bHNlXG4gICAgaWYgKHRoaXMuaGF6YXJkcy5hbGFybVRpbWVyID4gMCkge1xuICAgICAgY29uc3QgYSA9IDAuMTYgKyAwLjE0ICogTWF0aC5zaW4odGhpcy5zaW1UaW1lICogMTgpO1xuICAgICAgdGhpcy5vdmVybGF5R2Z4LmxpbmVTdHlsZSgxOCwgMHhmZjJiNTUsIGEpO1xuICAgICAgdGhpcy5vdmVybGF5R2Z4LnN0cm9rZVJlY3QoOSwgOSwgdGhpcy52aWV3VyAtIDE4LCB0aGlzLnZpZXdIIC0gMTgpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZHJhd0dhbWVwYWRSZXRpY2xlKCk6IHZvaWQge1xuICAgIGlmICghdGhpcy5wYWRBY3RpdmUgfHwgdGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuICAgIGNvbnN0IGNvbCA9IFRPT0xTW3RoaXMuYWN0aXZlVG9vbF0uY29sb3I7XG4gICAgdGhpcy5yZXRpY2xlR2Z4LmxpbmVTdHlsZSgyLCBjb2wsIDAuOSk7XG4gICAgdGhpcy5yZXRpY2xlR2Z4LnN0cm9rZUNpcmNsZSh0aGlzLnBhZEN1cnNvclgsIHRoaXMucGFkQ3Vyc29yWSwgMjApO1xuICAgIHRoaXMucmV0aWNsZUdmeC5iZWdpblBhdGgoKTtcbiAgICB0aGlzLnJldGljbGVHZngubW92ZVRvKHRoaXMucGFkQ3Vyc29yWCAtIDI4LCB0aGlzLnBhZEN1cnNvclkpO1xuICAgIHRoaXMucmV0aWNsZUdmeC5saW5lVG8odGhpcy5wYWRDdXJzb3JYIC0gMTIsIHRoaXMucGFkQ3Vyc29yWSk7XG4gICAgdGhpcy5yZXRpY2xlR2Z4Lm1vdmVUbyh0aGlzLnBhZEN1cnNvclggKyAxMiwgdGhpcy5wYWRDdXJzb3JZKTtcbiAgICB0aGlzLnJldGljbGVHZngubGluZVRvKHRoaXMucGFkQ3Vyc29yWCArIDI4LCB0aGlzLnBhZEN1cnNvclkpO1xuICAgIHRoaXMucmV0aWNsZUdmeC5tb3ZlVG8odGhpcy5wYWRDdXJzb3JYLCB0aGlzLnBhZEN1cnNvclkgLSAyOCk7XG4gICAgdGhpcy5yZXRpY2xlR2Z4LmxpbmVUbyh0aGlzLnBhZEN1cnNvclgsIHRoaXMucGFkQ3Vyc29yWSAtIDEyKTtcbiAgICB0aGlzLnJldGljbGVHZngubW92ZVRvKHRoaXMucGFkQ3Vyc29yWCwgdGhpcy5wYWRDdXJzb3JZICsgMTIpO1xuICAgIHRoaXMucmV0aWNsZUdmeC5saW5lVG8odGhpcy5wYWRDdXJzb3JYLCB0aGlzLnBhZEN1cnNvclkgKyAyOCk7XG4gICAgdGhpcy5yZXRpY2xlR2Z4LnN0cm9rZVBhdGgoKTtcbiAgfVxufVxuIiwgImltcG9ydCB7IEdhbWVTdGF0cywgSGF6YXJkU3RhdGUsIFNjcmVlblN0YXRlLCBUb29sSWQgfSBmcm9tICcuL3R5cGVzJztcblxuZXhwb3J0IGludGVyZmFjZSBIdWRDYWxsYmFja3Mge1xuICBvblN0YXJ0OiAoKSA9PiB2b2lkO1xuICBvblJlc3RhcnQ6ICgpID0+IHZvaWQ7XG4gIG9uU2VsZWN0VG9vbDogKHRvb2w6IFRvb2xJZCkgPT4gdm9pZDtcbiAgb25TaGllbGQ6ICgpID0+IHZvaWQ7XG4gIG9uVmVudDogKCkgPT4gdm9pZDtcbiAgb25Ub2dnbGVNdXRlOiAoKSA9PiBib29sZWFuO1xufVxuXG5leHBvcnQgY2xhc3MgSHVkQ29udHJvbGxlciB7XG4gIHByaXZhdGUgaHVkT3ZlcmxheTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgdGl0bGVPdmVybGF5OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBnYW1lb3Zlck92ZXJsYXk6IEhUTUxFbGVtZW50O1xuXG4gIHByaXZhdGUgaW50ZWdyaXR5VmFsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBpbnRlZ3JpdHlCYXI6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGN5Y2xlTGFiZWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIG1pdG9zaXNUaW1lcjogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgbWl0b3Npc0JhcjogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgc2NvcmVWYWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHN0cmVha1ZhbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgbXV0ZUJ0bjogSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBhbGVydEJhbm5lcjogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgdG9vbERvY2s6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHRvb2xCdXR0b25zOiBIVE1MQnV0dG9uRWxlbWVudFtdO1xuICBwcml2YXRlIHNoaWVsZEJ0bjogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgc2hpZWxkU3RhdHVzOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSB2ZW50QnRuOiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBoZWF0QmFyRmlsbDogSFRNTEVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBzdGFydEJ0bjogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgcmVzdGFydEJ0bjogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgdGl0bGVCZXN0OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSB0aXRsZUhpbnQ6IEhUTUxFbGVtZW50O1xuXG4gIHByaXZhdGUgZ29TY29yZTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZ29CZXN0OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBnb1JlcGFpcmVkOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBnb0N5Y2xlczogSFRNTEVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBoZWFsUHVsc2VUaW1lb3V0OiBudW1iZXIgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBhbGVydFRpbWVvdXQ6IG51bWJlciB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGxhc3RJbnRlZ3JpdHkgPSAxMDA7XG5cbiAgY29uc3RydWN0b3IocHJpdmF0ZSBjYWxsYmFja3M6IEh1ZENhbGxiYWNrcykge1xuICAgIHRoaXMuaHVkT3ZlcmxheSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtb3ZlcmxheScpITtcbiAgICB0aGlzLnRpdGxlT3ZlcmxheSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0aXRsZS1vdmVybGF5JykhO1xuICAgIHRoaXMuZ2FtZW92ZXJPdmVybGF5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2dhbWVvdmVyLW92ZXJsYXknKSE7XG5cbiAgICB0aGlzLmludGVncml0eVZhbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtaW50ZWdyaXR5LXZhbCcpITtcbiAgICB0aGlzLmludGVncml0eUJhciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtaW50ZWdyaXR5LWJhcicpITtcbiAgICB0aGlzLmN5Y2xlTGFiZWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWN5Y2xlLWxhYmVsJykhO1xuICAgIHRoaXMubWl0b3Npc1RpbWVyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1taXRvc2lzLXRpbWVyJykhO1xuICAgIHRoaXMubWl0b3Npc0JhciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtbWl0b3Npcy1iYXInKSE7XG4gICAgdGhpcy5zY29yZVZhbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtc2NvcmUtdmFsJykhO1xuICAgIHRoaXMuc3RyZWFrVmFsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1zdHJlYWstdmFsJykhO1xuICAgIHRoaXMubXV0ZUJ0biA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tbXV0ZScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gICAgdGhpcy5hbGVydEJhbm5lciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdhbGVydC1iYW5uZXInKSE7XG4gICAgdGhpcy50b29sRG9jayA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0b29sLWRvY2snKSE7XG4gICAgdGhpcy50b29sQnV0dG9ucyA9IEFycmF5LmZyb20oZG9jdW1lbnQucXVlcnlTZWxlY3RvckFsbDxIVE1MQnV0dG9uRWxlbWVudD4oJy50b29sLWJ0bicpKTtcbiAgICB0aGlzLnNoaWVsZEJ0biA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tc2hpZWxkJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gICAgdGhpcy5zaGllbGRTdGF0dXMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc2hpZWxkLXN0YXR1cycpITtcbiAgICB0aGlzLnZlbnRCdG4gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXZlbnQnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgICB0aGlzLmhlYXRCYXJGaWxsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2hlYXQtYmFyLWZpbGwnKSE7XG5cbiAgICB0aGlzLnN0YXJ0QnRuID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1zdGFydCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICAgIHRoaXMucmVzdGFydEJ0biA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tcmVzdGFydCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICAgIHRoaXMudGl0bGVCZXN0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RpdGxlLWJlc3QnKSE7XG4gICAgdGhpcy50aXRsZUhpbnQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndGl0bGUtY29udHJvbC1oaW50JykhO1xuXG4gICAgdGhpcy5nb1Njb3JlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2dvLXNjb3JlJykhO1xuICAgIHRoaXMuZ29CZXN0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2dvLWJlc3QnKSE7XG4gICAgdGhpcy5nb1JlcGFpcmVkID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2dvLXJlcGFpcmVkJykhO1xuICAgIHRoaXMuZ29DeWNsZXMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZ28tY3ljbGVzJykhO1xuXG4gICAgdGhpcy5hcHBseURldmljZUNvcHkoKTtcbiAgICB0aGlzLmJpbmRFdmVudHMoKTtcbiAgfVxuXG4gIHByaXZhdGUgYXBwbHlEZXZpY2VDb3B5KCk6IHZvaWQge1xuICAgIGNvbnN0IGlzQ29hcnNlID0gd2luZG93Lm1hdGNoTWVkaWE/LignKHBvaW50ZXI6IGNvYXJzZSknKS5tYXRjaGVzO1xuICAgIGlmIChpc0NvYXJzZSkge1xuICAgICAgdGhpcy50aXRsZUhpbnQudGV4dENvbnRlbnQgPVxuICAgICAgICAnVGFwIGRhbWFnZSBzaXRlcyB0byBkaXNwYXRjaCBib3RzIFx1MjAyMiBUYXAgdG9vbHMgYmVsb3cgXHUyMDIyIFRhcCBDb3JlIFNoaWVsZCBvbiBmbGFyZXMgXHUyMDIyIFRhcCBUaGVybWFsIFZlbnQgdG8gY29vbCc7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBiaW5kRXZlbnRzKCk6IHZvaWQge1xuICAgIHRoaXMuc3RhcnRCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBpZiAodGhpcy5zdGFydEJ0bi5kaXNhYmxlZCkgcmV0dXJuO1xuICAgICAgdGhpcy5jYWxsYmFja3Mub25TdGFydCgpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5yZXN0YXJ0QnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5jYWxsYmFja3Mub25SZXN0YXJ0KCk7XG4gICAgfSk7XG5cbiAgICBmb3IgKGNvbnN0IGJ0biBvZiB0aGlzLnRvb2xCdXR0b25zKSB7XG4gICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoZSkgPT4ge1xuICAgICAgICBlLnN0b3BQcm9wYWdhdGlvbigpO1xuICAgICAgICBjb25zdCB0b29sID0gYnRuLmRhdGFzZXQudG9vbCBhcyBUb29sSWQgfCB1bmRlZmluZWQ7XG4gICAgICAgIGlmICh0b29sKSB0aGlzLmNhbGxiYWNrcy5vblNlbGVjdFRvb2wodG9vbCk7XG4gICAgICB9KTtcbiAgICB9XG5cbiAgICB0aGlzLnNoaWVsZEJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsIChlKSA9PiB7XG4gICAgICBlLnN0b3BQcm9wYWdhdGlvbigpO1xuICAgICAgdGhpcy5jYWxsYmFja3Mub25TaGllbGQoKTtcbiAgICB9KTtcblxuICAgIHRoaXMudmVudEJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsIChlKSA9PiB7XG4gICAgICBlLnN0b3BQcm9wYWdhdGlvbigpO1xuICAgICAgdGhpcy5jYWxsYmFja3Mub25WZW50KCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLm11dGVCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoZSkgPT4ge1xuICAgICAgZS5zdG9wUHJvcGFnYXRpb24oKTtcbiAgICAgIGNvbnN0IG11dGVkID0gdGhpcy5jYWxsYmFja3Mub25Ub2dnbGVNdXRlKCk7XG4gICAgICB0aGlzLnNldE11dGVkKG11dGVkKTtcbiAgICB9KTtcbiAgfVxuXG4gIHNldFJlYWR5KGhpZ2hTY29yZTogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5zdGFydEJ0bi5kaXNhYmxlZCA9IGZhbHNlO1xuICAgIHRoaXMuc3RhcnRCdG4udGV4dENvbnRlbnQgPSAnTEFVTkNIIENSRVcnO1xuICAgIHRoaXMudGl0bGVCZXN0LnRleHRDb250ZW50ID0gaGlnaFNjb3JlID4gMCA/IGBCRVNUIFNDT1JFOiAke2hpZ2hTY29yZS50b0xvY2FsZVN0cmluZygpfWAgOiAnJztcbiAgfVxuXG4gIHNldE11dGVkKG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy5tdXRlQnRuLnRleHRDb250ZW50ID0gbXV0ZWQgPyAnTVVURUQnIDogJ1NGWCBPTic7XG4gIH1cblxuICBzZXRTY3JlZW4oc2NyZWVuOiBTY3JlZW5TdGF0ZSwgc3RhdHM/OiBHYW1lU3RhdHMpOiB2b2lkIHtcbiAgICB0aGlzLnRpdGxlT3ZlcmxheS5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCBzY3JlZW4gIT09ICd0aXRsZScpO1xuICAgIHRoaXMuaHVkT3ZlcmxheS5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCBzY3JlZW4gIT09ICdwbGF5aW5nJyk7XG4gICAgdGhpcy5nYW1lb3Zlck92ZXJsYXkuY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgc2NyZWVuICE9PSAnZ2FtZW92ZXInKTtcblxuICAgIGlmIChzY3JlZW4gPT09ICdnYW1lb3ZlcicgJiYgc3RhdHMpIHtcbiAgICAgIHRoaXMuZ29TY29yZS50ZXh0Q29udGVudCA9IE1hdGguZmxvb3Ioc3RhdHMuc2NvcmUpLnRvTG9jYWxlU3RyaW5nKCk7XG4gICAgICB0aGlzLmdvQmVzdC50ZXh0Q29udGVudCA9IE1hdGguZmxvb3Ioc3RhdHMuaGlnaFNjb3JlKS50b0xvY2FsZVN0cmluZygpO1xuICAgICAgdGhpcy5nb1JlcGFpcmVkLnRleHRDb250ZW50ID0gU3RyaW5nKHN0YXRzLnJlcGFpcmVkQ291bnQpO1xuICAgICAgdGhpcy5nb0N5Y2xlcy50ZXh0Q29udGVudCA9IGAke3N0YXRzLmN5Y2xlfSAvICR7c3RhdHMubXV0YXRpb25zQ291bnR9YDtcbiAgICB9XG5cbiAgICBpZiAoc2NyZWVuID09PSAndGl0bGUnICYmIHN0YXRzICYmIHN0YXRzLmhpZ2hTY29yZSA+IDApIHtcbiAgICAgIHRoaXMudGl0bGVCZXN0LnRleHRDb250ZW50ID0gYEJFU1QgU0NPUkU6ICR7TWF0aC5mbG9vcihzdGF0cy5oaWdoU2NvcmUpLnRvTG9jYWxlU3RyaW5nKCl9YDtcbiAgICB9XG4gIH1cblxuICBzaG93QWxlcnQobWVzc2FnZTogc3RyaW5nLCBraW5kOiAnYWxhcm0nIHwgJ2ZsYXJlJyB8ICdoZWF0JyB8ICdzdWNjZXNzJywgZHVyYXRpb25NcyA9IDI0MDApOiB2b2lkIHtcbiAgICB0aGlzLmFsZXJ0QmFubmVyLnRleHRDb250ZW50ID0gbWVzc2FnZTtcbiAgICB0aGlzLmFsZXJ0QmFubmVyLmNsYXNzTmFtZSA9IGB2aXNpYmxlICR7a2luZH1gO1xuICAgIGlmICh0aGlzLmFsZXJ0VGltZW91dCAhPT0gbnVsbCkge1xuICAgICAgd2luZG93LmNsZWFyVGltZW91dCh0aGlzLmFsZXJ0VGltZW91dCk7XG4gICAgICB0aGlzLmFsZXJ0VGltZW91dCA9IG51bGw7XG4gICAgfVxuICAgIGlmIChkdXJhdGlvbk1zID4gMCkge1xuICAgICAgdGhpcy5hbGVydFRpbWVvdXQgPSB3aW5kb3cuc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICAgIHRoaXMuYWxlcnRCYW5uZXIuY2xhc3NMaXN0LnJlbW92ZSgndmlzaWJsZScpO1xuICAgICAgICB0aGlzLmFsZXJ0VGltZW91dCA9IG51bGw7XG4gICAgICB9LCBkdXJhdGlvbk1zKTtcbiAgICB9XG4gIH1cblxuICBoaWRlQWxlcnQoKTogdm9pZCB7XG4gICAgdGhpcy5hbGVydEJhbm5lci5jbGFzc0xpc3QucmVtb3ZlKCd2aXNpYmxlJyk7XG4gIH1cblxuICBwdWxzZUludGVncml0eUhlYWwoKTogdm9pZCB7XG4gICAgdGhpcy5pbnRlZ3JpdHlCYXIuY2xhc3NMaXN0LmFkZCgncHVsc2UtaGVhbCcpO1xuICAgIGlmICh0aGlzLmhlYWxQdWxzZVRpbWVvdXQgIT09IG51bGwpIHtcbiAgICAgIHdpbmRvdy5jbGVhclRpbWVvdXQodGhpcy5oZWFsUHVsc2VUaW1lb3V0KTtcbiAgICB9XG4gICAgdGhpcy5oZWFsUHVsc2VUaW1lb3V0ID0gd2luZG93LnNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgdGhpcy5pbnRlZ3JpdHlCYXIuY2xhc3NMaXN0LnJlbW92ZSgncHVsc2UtaGVhbCcpO1xuICAgICAgdGhpcy5oZWFsUHVsc2VUaW1lb3V0ID0gbnVsbDtcbiAgICB9LCAyNjApO1xuICB9XG5cbiAgdXBkYXRlSHVkKHN0YXRzOiBHYW1lU3RhdHMsIGFjdGl2ZVRvb2w6IFRvb2xJZCwgaGF6YXJkczogSGF6YXJkU3RhdGUpOiB2b2lkIHtcbiAgICBjb25zdCBwY3QgPSBNYXRoLm1heCgwLCBNYXRoLm1pbigxMDAsIHN0YXRzLmRpc3BsYXlJbnRlZ3JpdHkpKTtcbiAgICB0aGlzLmludGVncml0eVZhbC50ZXh0Q29udGVudCA9IGAke01hdGgucm91bmQocGN0KX0lYDtcbiAgICB0aGlzLmludGVncml0eUJhci5zdHlsZS53aWR0aCA9IGAke3BjdC50b0ZpeGVkKDEpfSVgO1xuXG4gICAgaWYgKHBjdCA+IHRoaXMubGFzdEludGVncml0eSArIDAuNCkge1xuICAgICAgdGhpcy5wdWxzZUludGVncml0eUhlYWwoKTtcbiAgICB9XG4gICAgdGhpcy5sYXN0SW50ZWdyaXR5ID0gcGN0O1xuXG4gICAgaWYgKHBjdCA+IDYwKSB7XG4gICAgICB0aGlzLmludGVncml0eUJhci5zdHlsZS5iYWNrZ3JvdW5kID0gJ2xpbmVhci1ncmFkaWVudCg5MGRlZywgIzE4YzhmZiwgIzJlZmY5YyknO1xuICAgIH0gZWxzZSBpZiAocGN0ID4gMzApIHtcbiAgICAgIHRoaXMuaW50ZWdyaXR5QmFyLnN0eWxlLmJhY2tncm91bmQgPSAnbGluZWFyLWdyYWRpZW50KDkwZGVnLCAjZmY5OTAwLCAjZmZlMDQ3KSc7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuaW50ZWdyaXR5QmFyLnN0eWxlLmJhY2tncm91bmQgPSAnbGluZWFyLWdyYWRpZW50KDkwZGVnLCAjZmYyNDQyLCAjZmY2YjM1KSc7XG4gICAgfVxuXG4gICAgLy8gTWl0b3NpcyBjb3VudGRvd25cbiAgICBjb25zdCBzZWNzID0gTWF0aC5tYXgoMCwgTWF0aC5jZWlsKHN0YXRzLmN5Y2xlVGltZUxlZnQpKTtcbiAgICBjb25zdCBtID0gTWF0aC5mbG9vcihzZWNzIC8gNjApO1xuICAgIGNvbnN0IHMgPSBzZWNzICUgNjA7XG4gICAgdGhpcy5jeWNsZUxhYmVsLnRleHRDb250ZW50ID0gYENZQ0xFICR7c3RhdHMuY3ljbGV9YDtcbiAgICB0aGlzLm1pdG9zaXNUaW1lci50ZXh0Q29udGVudCA9IGAke219OiR7cyA8IDEwID8gJzAnIDogJyd9JHtzfWA7XG4gICAgY29uc3QgY3ljbGVQY3QgPSBNYXRoLm1heCgwLCBNYXRoLm1pbigxMDAsICgxIC0gc3RhdHMuY3ljbGVUaW1lTGVmdCAvIE1hdGgubWF4KDEsIHN0YXRzLmN5Y2xlRHVyYXRpb24pKSAqIDEwMCkpO1xuICAgIHRoaXMubWl0b3Npc0Jhci5zdHlsZS53aWR0aCA9IGAke2N5Y2xlUGN0LnRvRml4ZWQoMSl9JWA7XG5cbiAgICAvLyBTY29yZSAmIFN0cmVha1xuICAgIHRoaXMuc2NvcmVWYWwudGV4dENvbnRlbnQgPSBNYXRoLmZsb29yKHN0YXRzLnNjb3JlKS50b0xvY2FsZVN0cmluZygpO1xuICAgIGlmIChzdGF0cy5zdHJlYWsgPj0gMikge1xuICAgICAgdGhpcy5zdHJlYWtWYWwudGV4dENvbnRlbnQgPSBgeCR7TWF0aC5taW4oNSwgMSArIE1hdGguZmxvb3Ioc3RhdHMuc3RyZWFrIC8gMykpfSBTVFJFQUsgKCR7c3RhdHMuc3RyZWFrfSlgO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnN0cmVha1ZhbC50ZXh0Q29udGVudCA9IGAke3N0YXRzLnJlcGFpcmVkQ291bnR9IFBBVENIRURgO1xuICAgIH1cblxuICAgIC8vIFRvb2xzICYgQ2VsbHVsYXIgQWxhcm0gc2NyYW1ibGUgc3RhdGVcbiAgICB0aGlzLnRvb2xEb2NrLmNsYXNzTGlzdC50b2dnbGUoJ3NjcmFtYmxlZCcsIGhhemFyZHMuYWxhcm1UaW1lciA+IDApO1xuICAgIGZvciAoY29uc3QgYnRuIG9mIHRoaXMudG9vbEJ1dHRvbnMpIHtcbiAgICAgIGJ0bi5jbGFzc0xpc3QudG9nZ2xlKCdhY3RpdmUnLCBidG4uZGF0YXNldC50b29sID09PSBhY3RpdmVUb29sKTtcbiAgICB9XG5cbiAgICAvLyBDb3JlIFNoaWVsZCBidXR0b24gc3RhdGVcbiAgICBjb25zdCBmbGFyZVVyZ2VudCA9IGhhemFyZHMuZmxhcmVQaGFzZSA9PT0gJ3dhcm5pbmcnIHx8IGhhemFyZHMuZmxhcmVQaGFzZSA9PT0gJ2FjdGl2ZSc7XG4gICAgdGhpcy5zaGllbGRCdG4uY2xhc3NMaXN0LnRvZ2dsZSgnc2hpZWxkLXVyZ2VudCcsIGZsYXJlVXJnZW50ICYmICFoYXphcmRzLnNoaWVsZEFjdGl2ZSk7XG4gICAgdGhpcy5zaGllbGRCdG4uY2xhc3NMaXN0LnRvZ2dsZSgnc2hpZWxkLWFjdGl2ZScsIGhhemFyZHMuc2hpZWxkQWN0aXZlKTtcbiAgICBpZiAoaGF6YXJkcy5zaGllbGRBY3RpdmUpIHtcbiAgICAgIHRoaXMuc2hpZWxkU3RhdHVzLnRleHRDb250ZW50ID0gJ1NISUVMRCBBQ1RJVkUnO1xuICAgIH0gZWxzZSBpZiAoZmxhcmVVcmdlbnQpIHtcbiAgICAgIHRoaXMuc2hpZWxkU3RhdHVzLnRleHRDb250ZW50ID0gJ0FDVElWQVRFIE5PVyEnO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnNoaWVsZFN0YXR1cy50ZXh0Q29udGVudCA9ICdCbG9ja3MgU29sYXIgRmxhcmVzJztcbiAgICB9XG5cbiAgICAvLyBUaGVybWFsIFZlbnQgYnV0dG9uIHN0YXRlXG4gICAgY29uc3QgaGVhdFBjdCA9IE1hdGgubWF4KDAsIE1hdGgubWluKDEwMCwgaGF6YXJkcy5oZWF0KSk7XG4gICAgdGhpcy5oZWF0QmFyRmlsbC5zdHlsZS53aWR0aCA9IGAke2hlYXRQY3QudG9GaXhlZCgxKX0lYDtcbiAgICB0aGlzLnZlbnRCdG4uY2xhc3NMaXN0LnRvZ2dsZSgndmVudC11cmdlbnQnLCBoYXphcmRzLm92ZXJoZWF0ZWQgfHwgaGVhdFBjdCA+PSA3MCk7XG4gIH1cbn1cbiJdLAogICJtYXBwaW5ncyI6ICI7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7O0FBQUE7QUFBQTtBQUFBLGFBQU8sVUFBVSxXQUFXO0FBQUE7QUFBQTs7O0FDQTVCLE1BQUFBLGlCQUFtQjs7O0FDNERuQixNQUFNLDBCQUEwQjtBQUdoQyxNQUFNLG1CQUFtQixvQkFBSSxRQUEyQjtBQUV4RCxXQUFTLGdCQUE4QztBQUNyRCxXQUFRLFdBQStDO0FBQUEsRUFDekQ7QUFFQSxXQUFTLGdCQUNQLFNBQ0EsSUFDWTtBQUNaLFFBQUksaUJBQWlCLElBQUksT0FBTyxHQUFHO0FBQ2pDLGFBQU8sUUFBUSxPQUFPLElBQUksTUFBTSx3QkFBd0IsQ0FBQztBQUFBLElBQzNEO0FBQ0EsV0FBTyxJQUFJLFFBQVcsQ0FBQyxTQUFTLFdBQVc7QUFDekMsVUFBSSxVQUFVO0FBQ2QsWUFBTSxRQUFRLFdBQVcsTUFBTTtBQUM3QixZQUFJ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QSxNQUNoQztBQUFBLE1BQ0EsSUFBSSxTQUFpQjtBQUNuQixjQUFNLElBQUksT0FBTztBQUFBLE1BQ25CO0FBQUEsTUFDQSxRQUFRO0FBQ04sY0FBTSxNQUFNO0FBQUEsTUFDZDtBQUFBLE1BQ0EsU0FBUztBQUNQLGNBQU0sT0FBTztBQUFBLE1BQ2Y7QUFBQSxNQUNBLFlBQVk7QUFDVixjQUFNLFVBQVU7QUFBQSxNQUNsQjtBQUFBLE1BQ0EsV0FBVyxNQUFNO0FBQ2YsY0FBTSxXQUFXLElBQUk7QUFBQSxNQUN2QjtBQUFBLE1BQ0EsZ0JBQWdCO0FBQ2QsY0FBTSxjQUFjO0FBQUEsTUFDdEI7QUFBQSxNQUNBLGlCQUFpQjtBQUNmLGNBQU0sZUFBZTtBQUFBLE1BQ3ZCO0FBQUEsTUFDQSxxQkFBcUIsTUFBTTtBQUN6QixjQUFNLHFCQUFxQixJQUFJO0FBQUEsTUFDakM7QUFBQSxJQUNGO0FBR0EsU0FBSztBQUFBLEVBQ1A7QUFFQSxPQUFLLFVBQVU7IiwKICAibmFtZXMiOiBbImltcG9ydF9waGFzZXIiLCAiUGhhc2VyIiwgIlBoYXNlciJdCn0K
