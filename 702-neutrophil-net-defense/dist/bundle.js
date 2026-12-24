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

  // ../tmp/pf-build-phaser-shim-wqu9Rh/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-wqu9Rh/phaser-global-shim.cjs"(exports, module) {
      module.exports = globalThis.Phaser;
    }
  });

  // src/main.ts
  var import_phaser2 = __toESM(require_phaser_global_shim());

  // src/scenes/BattleScene.ts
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
        const loaded2 = [];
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
                  loaded2.push(key);
                  return;
                } catch {
                  failed.push(key);
                  return;
                }
              }
              rawBytes.set(key, bytes);
              loaded2.push(key);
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
        return { loaded: loaded2, failed };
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
  var audio = createAudio({
    bgmVolume: 0.38,
    sfxVolume: 0.65,
    muteStorageKey: "neutrophil_net_mute",
    defaultSfxMinGapMs: 45
  });
  var loaded = false;
  async function preloadAudioAssets() {
    if (loaded) return;
    loaded = true;
    await audio.load({
      bgm: "assets/audio/bgm_microbio.mp3",
      acid: "assets/audio/sfx_acid.wav",
      net: "assets/audio/sfx_net_detonate.wav",
      pop: "assets/audio/sfx_bacteria_pop.wav",
      spore: "assets/audio/sfx_spore_burst.wav",
      warn: "assets/audio/sfx_inflammation_warn.wav",
      event: "assets/audio/sfx_event_cue.wav",
      deploy: "assets/audio/sfx_deploy.wav",
      overclock: "assets/audio/sfx_overclock.wav",
      victory: "assets/audio/sfx_victory.wav",
      gameover: "assets/audio/sfx_gameover.wav"
    });
  }
  function unlockAndStartBgm() {
    audio.unlock();
    void preloadAudioAssets().then(() => {
      audio.playBgm("bgm", { loop: true, volume: 0.36, fadeMs: 600 });
    });
  }
  function playSfx(key, opts) {
    if (!loaded) return;
    audio.playSfx(key, opts);
  }

  // src/constants.ts
  var ARENA_W = 1280;
  var ARENA_H = 720;
  var DEPLOY_COST = 35;
  var MAX_NEUTROPHILS = 8;
  var MAX_ATP = 160;
  var STARTING_ATP = 100;
  var BASE_ATP_REGEN = 7.5;
  var OVERCLOCK_COST = 30;
  var OVERCLOCK_DURATION = 6;
  var OVERCLOCK_COOLDOWN = 14;
  var OVERCLOCK_INFLAMMATION_PER_SEC = 2;
  var NEUTROPHIL_RANGE = 245;
  var NEUTROPHIL_FIRE_COOLDOWN = 0.56;
  var NEUTROPHIL_SPEED = 145;
  var NEUTROPHIL_ACID_DMG = 22;
  var NEUTROPHIL_ACID_SPEED = 460;
  var NEUTROPHIL_SCORCH_DIST = 72;
  var NET_RADIUS = 118;
  var NET_SCORCH_RADIUS = 148;
  var NET_DURATION = 13.5;
  var NET_DPS = 30;
  var NET_SLOW_FACTOR = 0.22;
  var NET_BASE_INFLAMMATION = 7;
  var NET_TISSUE_SCORCH_DMG = 18;
  var NET_TISSUE_SCORCH_INFLAM = 8.5;
  var DEPOT_RADIUS = 64;
  var DEPOT_POSITIONS = [
    { x: 170, y: 225 },
    { x: 170, y: 495 }
  ];
  var TISSUE_LAYOUT = [
    // Inner core ring
    { x: 390, y: 280 },
    { x: 390, y: 440 },
    { x: 495, y: 215 },
    { x: 495, y: 360 },
    { x: 495, y: 505 },
    // Mid-front ring
    { x: 605, y: 280 },
    { x: 605, y: 440 },
    { x: 715, y: 215 },
    { x: 715, y: 360 },
    { x: 715, y: 505 },
    // Rear safeguard cells
    { x: 285, y: 360 },
    { x: 825, y: 360 }
  ];
  var PATHOGEN_CONFIGS = {
    standard: {
      hp: 46,
      speed: 78,
      radius: 20,
      tissueDps: 11,
      score: 25,
      atpReward: 6,
      scale: 0.25,
      texture: "bacterium_standard"
    },
    spore: {
      hp: 86,
      speed: 56,
      radius: 24,
      tissueDps: 14,
      score: 50,
      atpReward: 10,
      scale: 0.24,
      texture: "bacterium_spore"
    },
    mini_spore: {
      hp: 20,
      speed: 112,
      radius: 12,
      tissueDps: 7,
      score: 12,
      atpReward: 2,
      scale: 0.13,
      texture: "bacterium_spore"
    },
    necrotic: {
      hp: 115,
      speed: 48,
      radius: 26,
      tissueDps: 18,
      score: 65,
      atpReward: 12,
      scale: 0.25,
      texture: "bacterium_necrotic"
    }
  };
  var WAVES = [
    {
      wave: 1,
      title: "Initial Breach",
      spawns: [
        { kind: "standard", count: 10, interval: 1.55, delay: 0.6 }
      ]
    },
    {
      wave: 2,
      title: "Spore Infiltration",
      spawns: [
        { kind: "standard", count: 10, interval: 1.35, delay: 0.5 },
        { kind: "spore", count: 4, interval: 3.1, delay: 3 }
      ]
    },
    {
      wave: 3,
      title: "Necrotic Advance",
      spawns: [
        { kind: "standard", count: 12, interval: 1.25, delay: 0.4 },
        { kind: "spore", count: 5, interval: 2.8, delay: 2.5 },
        { kind: "necrotic", count: 3, interval: 4.5, delay: 5 }
      ]
    },
    {
      wave: 4,
      title: "Biofilm Surge",
      spawns: [
        { kind: "standard", count: 16, interval: 1, delay: 0.4 },
        { kind: "spore", count: 7, interval: 2.4, delay: 2 },
        { kind: "necrotic", count: 4, interval: 3.8, delay: 4 }
      ]
    },
    {
      wave: 5,
      title: "Septic Tide",
      spawns: [
        { kind: "standard", count: 18, interval: 0.88, delay: 0.3 },
        { kind: "spore", count: 9, interval: 2, delay: 1.8 },
        { kind: "necrotic", count: 6, interval: 3.2, delay: 3.5 }
      ]
    },
    {
      wave: 6,
      title: "Critical Outbreak",
      spawns: [
        { kind: "standard", count: 22, interval: 0.78, delay: 0.3 },
        { kind: "spore", count: 10, interval: 1.8, delay: 1.4 },
        { kind: "necrotic", count: 8, interval: 2.8, delay: 2.5 }
      ]
    }
  ];

  // src/hud.ts
  var HudController = class {
    callbacks;
    isCoarsePointer;
    hudTop = document.getElementById("hud-top");
    hudBottom = document.getElementById("hud-bottom");
    modalTitle = document.getElementById("modal-title");
    modalPause = document.getElementById("modal-pause");
    modalEnd = document.getElementById("modal-end");
    btnStart = document.getElementById("btn-start");
    titleHighscore = document.getElementById("title-highscore");
    btnResume = document.getElementById("btn-resume");
    btnPauseRestart = document.getElementById("btn-pause-restart");
    btnPlayAgain = document.getElementById("btn-play-again");
    btnMute = document.getElementById("btn-mute");
    btnPause = document.getElementById("btn-pause");
    btnRestartTop = document.getElementById("btn-restart-top");
    btnDeploy = document.getElementById("btn-mode-deploy");
    btnNet = document.getElementById("btn-mode-net");
    btnMove = document.getElementById("btn-mode-move");
    btnOverclock = document.getElementById("btn-overclock");
    overclockSub = document.getElementById("overclock-sub");
    elWave = document.getElementById("hud-wave");
    elAtp = document.getElementById("hud-atp");
    elUnits = document.getElementById("hud-units");
    elScore = document.getElementById("hud-score");
    elHealthPct = document.getElementById("hud-health-pct");
    elInflamPct = document.getElementById("hud-inflam-pct");
    barHealth = document.getElementById("bar-health");
    barInflam = document.getElementById("bar-inflammation");
    gaugesPanel = document.getElementById("gauges-panel");
    eventBanner = document.getElementById("event-banner");
    hintStrip = document.getElementById("hint-strip");
    endKicker = document.getElementById("end-kicker");
    endTitle = document.getElementById("end-title");
    endReason = document.getElementById("end-reason");
    endScore = document.getElementById("end-score");
    endWave = document.getElementById("end-wave");
    endHealth = document.getElementById("end-health");
    endKills = document.getElementById("end-kills");
    lastScreen = "";
    constructor(callbacks) {
      this.callbacks = callbacks;
      this.isCoarsePointer = window.matchMedia?.("(pointer: coarse)").matches ?? false;
      this.bindEvents();
      this.syncMuteButton();
    }
    setReady(highScore) {
      this.btnStart.disabled = false;
      this.btnStart.textContent = "START DEFENSE";
      if (highScore > 0) {
        this.titleHighscore.textContent = `BEST SCORE: ${highScore}`;
        this.titleHighscore.classList.remove("hidden");
      }
    }
    bindEvents() {
      this.btnStart.addEventListener("click", () => {
        if (this.btnStart.disabled) return;
        unlockAndStartBgm();
        this.callbacks.onStart();
      });
      this.btnResume.addEventListener("click", () => {
        this.callbacks.onPauseToggle();
      });
      this.btnPauseRestart.addEventListener("click", () => {
        unlockAndStartBgm();
        this.callbacks.onRestart();
      });
      this.btnPlayAgain.addEventListener("click", () => {
        unlockAndStartBgm();
        this.callbacks.onRestart();
      });
      this.btnPause.addEventListener("click", () => {
        this.callbacks.onPauseToggle();
      });
      this.btnRestartTop.addEventListener("click", () => {
        unlockAndStartBgm();
        this.callbacks.onRestart();
      });
      this.btnMute.addEventListener("click", () => {
        audio.unlock();
        audio.toggleMute();
        this.syncMuteButton();
      });
      this.btnDeploy.addEventListener("click", () => this.callbacks.onModeSelect("deploy"));
      this.btnNet.addEventListener("click", () => this.callbacks.onModeSelect("net"));
      this.btnMove.addEventListener("click", () => this.callbacks.onModeSelect("move"));
      this.btnOverclock.addEventListener("click", () => this.callbacks.onOverclock());
    }
    syncMuteButton() {
      this.btnMute.textContent = audio.isMuted() ? "MUTED" : "SFX ON";
    }
    render(state) {
      if (state.screen !== this.lastScreen) {
        this.lastScreen = state.screen;
        this.modalTitle.classList.toggle("hidden", state.screen !== "title");
        this.modalPause.classList.toggle("hidden", state.screen !== "paused");
        const isEnd = state.screen === "gameover" || state.screen === "victory";
        this.modalEnd.classList.toggle("hidden", !isEnd);
        const showHud = state.screen === "playing" || state.screen === "paused";
        this.hudTop.classList.toggle("hidden", !showHud);
        this.hudBottom.classList.toggle("hidden", !showHud);
        if (isEnd) {
          const won = state.screen === "victory";
          this.endKicker.textContent = won ? "HOST ORGAN PRESERVED" : "ORGAN FAILURE";
          this.endKicker.style.color = won ? "#2dd4bf" : "#ff3b5c";
          this.endTitle.textContent = won ? "DEFENSE SUCCESSFUL" : "TISSUE COLLAPSE";
          this.endReason.textContent = state.endReason || (won ? "All 6 bacterial waves neutralized with host organ intact." : "Pathogens or runaway Collateral Inflammation overwhelmed the tissue bed.");
          this.endScore.textContent = `${state.score}`;
          this.endWave.textContent = `${state.wave} / ${state.totalWaves}`;
          this.endHealth.textContent = `${Math.round(state.hostHealth)}%`;
          this.endKills.textContent = `${state.kills}`;
        }
        if (state.screen === "title" && state.highScore > 0) {
          this.titleHighscore.textContent = `BEST SCORE: ${state.highScore}`;
          this.titleHighscore.classList.remove("hidden");
        }
      }
      if (state.screen !== "playing" && state.screen !== "paused") {
        return;
      }
      this.elWave.textContent = `${state.wave} / ${state.totalWaves}`;
      this.elAtp.textContent = `${Math.floor(state.atp)}`;
      this.elUnits.textContent = `${state.neutrophils} / ${state.maxNeutrophils}`;
      this.elScore.textContent = `${state.score}`;
      const healthPct = Math.max(0, Math.min(100, Math.round(state.hostHealth)));
      const inflamPct = Math.max(0, Math.min(100, Math.round(state.inflammation)));
      this.elHealthPct.textContent = `${healthPct}%`;
      this.elInflamPct.textContent = `${inflamPct}%`;
      this.barHealth.style.width = `${healthPct}%`;
      this.barInflam.style.width = `${inflamPct}%`;
      this.gaugesPanel.classList.toggle("inflammation-critical", inflamPct >= 65);
      if (state.activeEvent) {
        this.eventBanner.classList.remove("hidden", "event-capillary", "event-oxygen", "event-nutrient");
        if (state.activeEvent.kind === "capillary_burst") {
          this.eventBanner.classList.add("event-capillary");
        } else if (state.activeEvent.kind === "oxygen_drop") {
          this.eventBanner.classList.add("event-oxygen");
        } else {
          this.eventBanner.classList.add("event-nutrient");
        }
        this.eventBanner.textContent = `${state.activeEvent.label} (${Math.ceil(state.activeEvent.remaining)}s) \u2014 ${state.activeEvent.description}`;
      } else {
        this.eventBanner.classList.add("hidden");
      }
      this.btnDeploy.classList.toggle("active", state.mode === "deploy");
      this.btnNet.classList.toggle("active", state.mode === "net");
      this.btnMove.classList.toggle("active", state.mode === "move");
      if (state.overclockRemaining > 0) {
        this.btnOverclock.classList.add("active");
        this.btnOverclock.classList.remove("ready");
        this.btnOverclock.disabled = true;
        this.overclockSub.textContent = `ACTIVE ${state.overclockRemaining.toFixed(1)}s`;
      } else if (state.overclockCooldown > 0) {
        this.btnOverclock.classList.remove("active", "ready");
        this.btnOverclock.disabled = true;
        this.overclockSub.textContent = `CD ${Math.ceil(state.overclockCooldown)}s`;
      } else {
        const canAfford = state.atp >= 30 && state.neutrophils > 0;
        this.btnOverclock.classList.remove("active");
        this.btnOverclock.classList.toggle("ready", canAfford);
        this.btnOverclock.disabled = !canAfford;
        this.overclockSub.textContent = "30 ATP";
      }
      if (this.isCoarsePointer) {
        if (state.mode === "deploy") {
          this.hintStrip.textContent = "Tap open space to deploy Neutrophil (35 ATP) \u2022 Tap a unit to select it";
        } else if (state.mode === "net") {
          this.hintStrip.textContent = "Tap any Neutrophil to detonate a neon-gold DNA NET trap (avoid scorching teal tissue!)";
        } else {
          this.hintStrip.textContent = "Tap a Neutrophil, then tap destination or mint Resting Depot to cool inflammation";
        }
      } else {
        if (state.mode === "deploy") {
          this.hintStrip.textContent = "Click to deploy Neutrophil (35 ATP) \u2022 Right-click unit or [Q] to detonate DNA NET \u2022 Park in mint Depots to cool";
        } else if (state.mode === "net") {
          this.hintStrip.textContent = "NET TRAP MODE: Click any Neutrophil to detonate sticky gold DNA web (red ring = tissue scorch risk)";
        } else {
          this.hintStrip.textContent = "MOVE / REST MODE: Click a Neutrophil, then click target spot or mint Resting Depot to vent inflammation";
        }
      }
    }
  };

  // src/storage.ts
  var HIGH_SCORE_KEY = "neutrophil_high_score";
  async function loadHighScore() {
    const val = await loadState(HIGH_SCORE_KEY, 0);
    return Number.isFinite(val) && val > 0 ? Math.floor(val) : 0;
  }
  async function saveHighScore(score) {
    const current = await loadHighScore();
    const next = Math.max(current, Math.floor(score));
    if (next > current) {
      await saveState(HIGH_SCORE_KEY, next);
    }
    return next;
  }

  // src/scenes/BattleScene.ts
  var BattleScene = class extends import_phaser.default.Scene {
    hud;
    // World display layers
    bgTile;
    gfxUnder;
    gfxOver;
    gfxVignette;
    // Entities
    tissueCells = [];
    depots = [];
    neutrophils = [];
    pathogens = [];
    projectiles = [];
    nets = [];
    plumes = [];
    rings = [];
    particles = [];
    callouts = [];
    pendingSpawns = [];
    // Run state
    screen = "title";
    mode = "deploy";
    selectedUnitId = null;
    nextEntityId = 1;
    waveIndex = 0;
    // 0-based into WAVES
    waveBreakTimer = 0;
    score = 0;
    highScore = 0;
    kills = 0;
    atp = STARTING_ATP;
    inflammation = 0;
    overclockRemaining = 0;
    overclockCooldown = 0;
    activeEvent = null;
    nextEventTimer = 17;
    eventCycleIndex = 0;
    warnSfxTimer = 0;
    simTime = 0;
    endReason = "";
    pointerWorld = { x: ARENA_W * 0.5, y: ARENA_H * 0.5 };
    pointerInside = false;
    // Ambient background specks
    ambientSpecks = [];
    // Camera layout
    resizeHandler;
    constructor() {
      super({ key: "BattleScene" });
    }
    preload() {
      this.load.image("tissue_bg", "assets/backgrounds/tissue_bg.png");
      this.load.image("neutrophil", "assets/sprites/neutrophil.png");
      this.load.image("bacterium_standard", "assets/sprites/bacterium_standard.png");
      this.load.image("bacterium_spore", "assets/sprites/bacterium_spore.png");
      this.load.image("bacterium_necrotic", "assets/sprites/bacterium_necrotic.png");
      this.load.image("tissue_cell", "assets/sprites/tissue_cell.png");
      this.load.image("resting_depot", "assets/sprites/resting_depot.png");
      this.load.image("net_trap", "assets/sprites/net_trap.png");
    }
    create() {
      this.screen = "title";
      this.mode = "deploy";
      this.selectedUnitId = null;
      this.pointerInside = false;
      this.simTime = 0;
      this.bgTile = this.add.tileSprite(ARENA_W / 2, ARENA_H / 2, ARENA_W * 3, ARENA_H * 3, "tissue_bg");
      this.bgTile.setDepth(0);
      this.bgTile.setAlpha(0.95);
      this.gfxUnder = this.add.graphics().setDepth(5);
      this.gfxOver = this.add.graphics().setDepth(35);
      this.gfxVignette = this.add.graphics().setDepth(45);
      this.ambientSpecks = [];
      for (let i = 0; i < 36; i++) {
        this.ambientSpecks.push({
          x: Math.random() * ARENA_W,
          y: Math.random() * ARENA_H,
          r: 1.5 + Math.random() * 2.5,
          vx: -8 - Math.random() * 14,
          vy: (Math.random() - 0.5) * 8,
          a: 0.12 + Math.random() * 0.25
        });
      }
      if (!this.hud) {
        this.hud = new HudController({
          onStart: () => this.startNewRun(),
          onPauseToggle: () => this.togglePause(),
          onRestart: () => this.startNewRun(),
          onModeSelect: (m) => this.setMode(m),
          onOverclock: () => this.triggerOverclock()
        });
      }
      this.resetArenaEntities();
      this.spawnNeutrophil(545, 360, false);
      this.spawnNeutrophil(775, 290, false);
      this.layoutCamera();
      this.resizeHandler = () => this.layoutCamera();
      this.scale.on("resize", this.resizeHandler);
      this.events.once("shutdown", () => {
        if (this.resizeHandler) {
          this.scale.off("resize", this.resizeHandler);
        }
      });
      this.bindInputs();
      this.registerWindowHandle();
      void loadHighScore().then((hs) => {
        this.highScore = hs;
        this.hud.setReady(hs);
        this.syncHud();
      });
      this.syncHud();
    }
    layoutCamera() {
      const cam = this.cameras.main;
      if (!cam) return;
      const vw = this.scale.width;
      const vh = this.scale.height;
      const zoom = Math.min(vw / ARENA_W, vh / ARENA_H);
      cam.setZoom(Math.max(0.35, zoom));
      cam.centerOn(ARENA_W / 2, ARENA_H / 2);
    }
    bindInputs() {
      this.input.mouse?.disableContextMenu();
      this.input.on("pointermove", (pointer) => {
        const wp = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
        this.pointerWorld.x = wp.x;
        this.pointerWorld.y = wp.y;
        this.pointerInside = wp.x >= 20 && wp.x <= ARENA_W - 20 && wp.y >= 20 && wp.y <= ARENA_H - 20;
      });
      this.input.on("pointerdown", (pointer) => {
        if (this.screen !== "playing") return;
        unlockAndStartBgm();
        const wp = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
        this.pointerWorld.x = wp.x;
        this.pointerWorld.y = wp.y;
        const x = import_phaser.default.Math.Clamp(wp.x, 48, ARENA_W - 48);
        const y = import_phaser.default.Math.Clamp(wp.y, 76, ARENA_H - 76);
        if (pointer.rightButtonDown()) {
          const hitUnit = this.findNeutrophilAt(x, y, 42);
          if (hitUnit) {
            this.detonateNeutrophil(hitUnit);
          }
          return;
        }
        const clickedUnit = this.findNeutrophilAt(x, y, 38);
        if (this.mode === "net") {
          if (clickedUnit) {
            this.detonateNeutrophil(clickedUnit);
            return;
          }
          if (this.selectedUnitId !== null) {
            const sel = this.neutrophils.find((n) => n.id === this.selectedUnitId);
            if (sel) {
              this.detonateNeutrophil(sel);
              return;
            }
          }
          return;
        }
        if (this.mode === "move") {
          if (clickedUnit) {
            this.selectedUnitId = clickedUnit.id;
            this.addCallout(clickedUnit.x, clickedUnit.y - 34, "SELECTED", "#38e8ff");
            this.syncHud();
            return;
          }
          let unit = this.neutrophils.find((n) => n.id === this.selectedUnitId);
          if (!unit && this.neutrophils.length > 0) {
            unit = this.findNearestNeutrophil(x, y);
          }
          if (unit) {
            unit.targetX = x;
            unit.targetY = y;
            this.selectedUnitId = unit.id;
            this.spawnPulseRing(x, y, 36, 3729663, 2, 0.35);
            playSfx("deploy", { volume: 0.35, rate: 1.2 });
          }
          return;
        }
        if (clickedUnit) {
          this.selectedUnitId = clickedUnit.id;
          this.spawnPulseRing(clickedUnit.x, clickedUnit.y, 44, 3729663, 2, 0.3);
          this.syncHud();
          return;
        }
        if (this.neutrophils.length >= MAX_NEUTROPHILS) {
          this.addCallout(x, y, "MAX UNITS (8)", "#ff9f2e");
          return;
        }
        if (this.atp < DEPLOY_COST) {
          this.addCallout(x, y, "NEED 35 ATP", "#ff9f2e");
          return;
        }
        this.atp -= DEPLOY_COST;
        const spawned = this.spawnNeutrophil(x, y, true);
        this.selectedUnitId = spawned.id;
        this.syncHud();
      });
      this.input.keyboard?.on("keydown", (ev) => {
        if (this.screen === "title" && (ev.code === "Enter" || ev.code === "Space")) {
          unlockAndStartBgm();
          this.startNewRun();
          return;
        }
        if (ev.code === "KeyP" || ev.code === "Escape") {
          if (this.screen === "playing" || this.screen === "paused") {
            this.togglePause();
          }
          return;
        }
        if (this.screen !== "playing") return;
        if (ev.code === "Digit1") {
          this.setMode("deploy");
        } else if (ev.code === "Digit2") {
          this.setMode("net");
        } else if (ev.code === "Digit3") {
          this.setMode("move");
        } else if (ev.code === "KeyQ" || ev.code === "Space") {
          ev.preventDefault();
          this.detonateSelected();
        } else if (ev.code === "KeyE" || ev.code === "Digit4") {
          this.triggerOverclock();
        }
      });
    }
    setMode(mode) {
      if (mode === "net" && this.selectedUnitId !== null && this.mode === "net") {
        this.detonateSelected();
        return;
      }
      this.mode = mode;
      this.syncHud();
    }
    detonateSelected() {
      if (this.screen !== "playing" || this.neutrophils.length === 0) return false;
      let unit = this.neutrophils.find((n) => n.id === this.selectedUnitId);
      if (!unit) {
        unit = this.pickBestNetCandidate();
      }
      if (!unit) return false;
      this.detonateNeutrophil(unit);
      return true;
    }
    triggerOverclock() {
      if (this.screen !== "playing") return false;
      if (this.overclockRemaining > 0 || this.overclockCooldown > 0) return false;
      if (this.atp < OVERCLOCK_COST || this.neutrophils.length === 0) return false;
      this.atp -= OVERCLOCK_COST;
      this.overclockRemaining = OVERCLOCK_DURATION;
      this.overclockCooldown = OVERCLOCK_COOLDOWN;
      playSfx("overclock", { volume: 0.75 });
      for (const n of this.neutrophils) {
        this.spawnPulseRing(n.x, n.y, 70, 16752430, 3, 0.5);
      }
      this.addCallout(ARENA_W / 2, 140, "OVERCLOCK SURGE! 2x FIRE RATE", "#ff9f2e");
      this.syncHud();
      return true;
    }
    togglePause() {
      if (this.screen === "playing") {
        this.screen = "paused";
        this.syncHud();
      } else if (this.screen === "paused") {
        this.screen = "playing";
        this.syncHud();
      }
    }
    startNewRun() {
      this.resetArenaEntities();
      this.screen = "playing";
      this.mode = "deploy";
      this.selectedUnitId = null;
      this.waveIndex = 0;
      this.waveBreakTimer = 0;
      this.score = 0;
      this.kills = 0;
      this.atp = STARTING_ATP;
      this.inflammation = 0;
      this.overclockRemaining = 0;
      this.overclockCooldown = 0;
      this.activeEvent = null;
      this.nextEventTimer = 15;
      this.eventCycleIndex = 0;
      this.warnSfxTimer = 0;
      this.endReason = "";
      const u1 = this.spawnNeutrophil(670, 285, false);
      this.spawnNeutrophil(670, 435, false);
      this.selectedUnitId = u1.id;
      this.beginWave(0);
      this.syncHud();
    }
    resetArenaEntities() {
      for (const t of this.tissueCells) t.sprite.destroy();
      for (const d of this.depots) {
        d.sprite.destroy();
        d.label.destroy();
      }
      for (const n of this.neutrophils) n.sprite.destroy();
      for (const p of this.pathogens) p.sprite.destroy();
      for (const net of this.nets) net.sprite.destroy();
      for (const c of this.callouts) c.text.destroy();
      this.tissueCells = [];
      this.depots = [];
      this.neutrophils = [];
      this.pathogens = [];
      this.projectiles = [];
      this.nets = [];
      this.plumes = [];
      this.rings = [];
      this.particles = [];
      this.callouts = [];
      this.pendingSpawns = [];
      this.nextEntityId = 1;
      for (const pos of DEPOT_POSITIONS) {
        const sprite = this.add.image(pos.x, pos.y, "resting_depot");
        sprite.setScale(0.46).setDepth(8).setAlpha(0.92);
        const label = this.add.text(pos.x, pos.y + 68, "REST DEPOT", {
          fontFamily: "ChakraPetch, sans-serif",
          fontSize: "12px",
          fontStyle: "bold",
          color: "#5eead4",
          stroke: "#040a14",
          strokeThickness: 3
        });
        label.setOrigin(0.5, 0.5).setDepth(9).setAlpha(0.85);
        this.depots.push({ x: pos.x, y: pos.y, sprite, label, occupants: 0 });
      }
      TISSUE_LAYOUT.forEach((pos, idx) => {
        const sprite = this.add.image(pos.x, pos.y, "tissue_cell");
        sprite.setScale(0.35).setDepth(10);
        this.tissueCells.push({
          id: idx + 1,
          x: pos.x,
          y: pos.y,
          hp: 100,
          maxHp: 100,
          alive: true,
          scorchFlash: 0,
          phase: idx * 0.65,
          sprite
        });
      });
    }
    beginWave(idx) {
      this.waveIndex = idx;
      const def = WAVES[idx];
      this.pendingSpawns = def.spawns.map((s) => ({
        kind: s.kind,
        remaining: s.count,
        timer: s.delay,
        interval: s.interval
      }));
      playSfx("event", { volume: 0.55, rate: 0.95 });
      this.addCallout(ARENA_W / 2, 125, `WAVE ${def.wave}: ${def.title.toUpperCase()}`, "#38e8ff");
    }
    spawnNeutrophil(x, y, playAudio) {
      const sprite = this.add.image(x, y, "neutrophil");
      sprite.setScale(0.24).setDepth(22);
      const unit = {
        id: this.nextEntityId++,
        x,
        y,
        targetX: x,
        targetY: y,
        fireCd: 0.2,
        heat: 0,
        resting: false,
        sprite
      };
      this.neutrophils.push(unit);
      this.spawnPulseRing(x, y, 52, 3729663, 2.5, 0.4);
      if (playAudio) {
        playSfx("deploy", { volume: 0.6 });
      }
      return unit;
    }
    detonateNeutrophil(unit) {
      const idx = this.neutrophils.indexOf(unit);
      if (idx === -1) return;
      const { x, y } = unit;
      unit.sprite.destroy();
      this.neutrophils.splice(idx, 1);
      if (this.selectedUnitId === unit.id) {
        this.selectedUnitId = this.neutrophils[0]?.id ?? null;
      }
      const sprite = this.add.image(x, y, "net_trap");
      sprite.setScale(0.05).setDepth(14).setAlpha(0.95);
      this.tweens.add({
        targets: sprite,
        scale: NET_RADIUS * 2.18 / 512,
        duration: 240,
        ease: "Back.easeOut"
      });
      this.nets.push({
        x,
        y,
        radius: NET_RADIUS,
        life: NET_DURATION,
        maxLife: NET_DURATION,
        sprite
      });
      playSfx("net", { volume: 0.85 });
      this.cameras.main.shake(150, 45e-4);
      this.spawnPulseRing(x, y, NET_RADIUS * 1.15, 16766023, 4, 0.55);
      this.spawnBurstParticles(x, y, 16766023, 22, 160);
      this.addCallout(x, y - 38, "DNA NET TRAP!", "#ffd447");
      let inflamGain = NET_BASE_INFLAMMATION;
      let scorchedCount = 0;
      for (const cell of this.tissueCells) {
        if (!cell.alive) continue;
        const dist = import_phaser.default.Math.Distance.Between(x, y, cell.x, cell.y);
        if (dist <= NET_SCORCH_RADIUS) {
          scorchedCount++;
          cell.hp = Math.max(0, cell.hp - NET_TISSUE_SCORCH_DMG);
          cell.scorchFlash = 1;
          inflamGain += NET_TISSUE_SCORCH_INFLAM;
          this.spawnPulseRing(cell.x, cell.y, 74, 16726876, 3.5, 0.75);
          this.spawnBurstParticles(cell.x, cell.y, 16726876, 8, 90);
          if (cell.hp <= 0) {
            this.killTissueCell(cell);
          }
        }
      }
      this.addInflammation(inflamGain);
      if (scorchedCount > 0) {
        this.addCallout(
          x,
          y + 32,
          `SCORCHED ${scorchedCount} TISSUE! +${Math.round(inflamGain)}% INFLAM`,
          "#ff4d6d"
        );
        this.spawnPulseRing(x, y, NET_SCORCH_RADIUS, 16726876, 3, 0.8);
      }
      for (let i = this.pathogens.length - 1; i >= 0; i--) {
        const p = this.pathogens[i];
        if (import_phaser.default.Math.Distance.Between(x, y, p.x, p.y) <= NET_RADIUS) {
          this.damagePathogen(p, 24, true);
        }
      }
      this.syncHud();
    }
    spawnPathogen(kind, customX, customY) {
      const cfg = PATHOGEN_CONFIGS[kind];
      let x = customX;
      let y = customY;
      if (x === void 0 || y === void 0) {
        const roll = Math.random();
        if (roll < 0.68) {
          x = ARENA_W + 26;
          y = 110 + Math.random() * (ARENA_H - 220);
        } else if (roll < 0.84) {
          x = ARENA_W * 0.62 + Math.random() * (ARENA_W * 0.34);
          y = -24;
        } else {
          x = ARENA_W * 0.62 + Math.random() * (ARENA_W * 0.34);
          y = ARENA_H + 24;
        }
      }
      const sprite = this.add.image(x, y, cfg.texture);
      sprite.setScale(cfg.scale).setDepth(18);
      this.pathogens.push({
        id: this.nextEntityId++,
        kind,
        x,
        y,
        hp: cfg.hp,
        maxHp: cfg.hp,
        speed: cfg.speed,
        radius: cfg.radius,
        tissueDps: cfg.tissueDps,
        score: cfg.score,
        atpReward: cfg.atpReward,
        slowed: false,
        hitFlash: 0,
        plumeTimer: 2.8,
        sprite
      });
    }
    damagePathogen(p, dmg, insideNet) {
      p.hp -= dmg;
      p.hitFlash = 0.11;
      if (p.hp <= 0) {
        this.killPathogen(p, insideNet);
      }
    }
    killPathogen(p, insideNet) {
      const idx = this.pathogens.indexOf(p);
      if (idx === -1) return;
      const { x, y, kind, score, atpReward } = p;
      p.sprite.destroy();
      this.pathogens.splice(idx, 1);
      this.kills++;
      this.score += score;
      this.atp = Math.min(MAX_ATP, this.atp + atpReward);
      if (kind === "spore") {
        playSfx("spore", { volume: 0.65 });
        this.spawnBurstParticles(x, y, 16752430, 14, 130);
        const sporeCount = insideNet ? 1 : 3;
        for (let i = 0; i < sporeCount; i++) {
          const ang = Math.PI * 2 * i / sporeCount + Math.random() * 0.5;
          this.spawnPathogen("mini_spore", x + Math.cos(ang) * 18, y + Math.sin(ang) * 18);
        }
        if (insideNet) {
          this.addCallout(x, y - 22, "SPORES SUPPRESSED", "#ffd447");
        }
      } else if (kind === "necrotic") {
        playSfx("pop", { volume: 0.6, rate: 0.72 });
        this.spawnBurstParticles(x, y, 7798531, 16, 120);
        if (!insideNet) {
          this.spawnNecroticPlume(x, y, 68, 7);
          this.addCallout(x, y - 22, "TOXIC PLUME!", "#84ff4a");
        } else {
          this.addCallout(x, y - 22, "PLUME CONTAINED", "#ffd447");
        }
      } else {
        playSfx("pop", { volume: 0.48, jitter: 0.15 });
        this.spawnBurstParticles(x, y, 16729967, 8, 95);
      }
    }
    spawnNecroticPlume(x, y, radius, duration) {
      this.plumes.push({
        x,
        y,
        radius,
        life: duration,
        maxLife: duration
      });
      this.spawnPulseRing(x, y, radius, 8716106, 2.5, 0.5);
    }
    killTissueCell(cell) {
      if (!cell.alive) return;
      cell.alive = false;
      cell.hp = 0;
      cell.sprite.setTint(2635078).setAlpha(0.38);
      this.spawnPulseRing(cell.x, cell.y, 70, 16726876, 3.5, 0.7);
      this.spawnBurstParticles(cell.x, cell.y, 16726876, 14, 110);
      this.addCallout(cell.x, cell.y - 26, "CELL LOST!", "#ff3b5c");
      playSfx("warn", { volume: 0.6 });
    }
    addInflammation(amount) {
      this.inflammation = import_phaser.default.Math.Clamp(this.inflammation + amount, 0, 100);
    }
    triggerStageEvent() {
      const order = ["capillary_burst", "oxygen_drop", "nutrient_flush"];
      const kind = order[this.eventCycleIndex % order.length];
      this.eventCycleIndex++;
      playSfx("event", { volume: 0.72 });
      if (kind === "capillary_burst") {
        this.activeEvent = {
          kind,
          label: "CAPILLARY BURST",
          description: "+1 Free Neutrophil & +25 ATP Flush",
          remaining: 7,
          duration: 7
        };
        this.atp = Math.min(MAX_ATP, this.atp + 25);
        this.addInflammation(-5);
        if (this.neutrophils.length < MAX_NEUTROPHILS) {
          this.spawnNeutrophil(165, 360 + (Math.random() - 0.5) * 80, true);
        }
        this.addCallout(ARENA_W / 2, 145, "CAPILLARY BURST! REINFORCEMENT DEPLOYED", "#5eead4");
      } else if (kind === "oxygen_drop") {
        this.activeEvent = {
          kind,
          label: "OXYGEN DROP",
          description: "Hypoxia: -45% ATP & Cooling Rate",
          remaining: 10,
          duration: 10
        };
        this.addCallout(ARENA_W / 2, 145, "OXYGEN DROP! RECOVERY SLOWED", "#a5b4fc");
      } else {
        this.activeEvent = {
          kind,
          label: "NUTRIENT FLUSH",
          description: "Bacteria +35% Speed \u2014 Use NET Traps!",
          remaining: 10,
          duration: 10
        };
        this.addCallout(ARENA_W / 2, 145, "NUTRIENT FLUSH! BACTERIA SURGING", "#ff6b85");
      }
    }
    update(_time, delta) {
      const dt = Math.min(delta / 1e3, 0.05);
      if (this.screen === "playing") {
        this.stepSimulation(dt);
      } else if (this.screen === "title") {
        this.stepAmbientTitle(dt);
      }
      this.renderProceduralLayers();
    }
    stepAmbientTitle(dt) {
      this.simTime += dt;
      this.bgTile.tilePositionX += dt * 8;
      for (const cell of this.tissueCells) {
        const pulse = 1 + Math.sin(this.simTime * 2.1 + cell.phase) * 0.025;
        cell.sprite.setScale(0.35 * pulse);
      }
      for (const d of this.depots) {
        d.sprite.rotation += dt * 0.25;
      }
      for (const n of this.neutrophils) {
        n.sprite.rotation = Math.sin(this.simTime * 1.2 + n.id) * 0.2;
      }
      this.updateAmbientSpecks(dt);
    }
    stepSimulation(dt) {
      if (this.screen !== "playing") return;
      this.simTime += dt;
      this.bgTile.tilePositionX += dt * 11;
      this.updateAmbientSpecks(dt);
      if (this.overclockRemaining > 0) {
        this.overclockRemaining = Math.max(0, this.overclockRemaining - dt);
        this.addInflammation(OVERCLOCK_INFLAMMATION_PER_SEC * dt);
      }
      if (this.overclockCooldown > 0) {
        this.overclockCooldown = Math.max(0, this.overclockCooldown - dt);
      }
      if (this.activeEvent) {
        this.activeEvent.remaining -= dt;
        if (this.activeEvent.remaining <= 0) {
          this.activeEvent = null;
        }
      } else if (this.waveIndex >= 1) {
        this.nextEventTimer -= dt;
        if (this.nextEventTimer <= 0) {
          this.triggerStageEvent();
          this.nextEventTimer = 19 + Math.random() * 5;
        }
      }
      const oxygenMult = this.activeEvent?.kind === "oxygen_drop" ? 0.55 : 1;
      const nutrientSpeedMult = this.activeEvent?.kind === "nutrient_flush" ? 1.35 : 1;
      const nutrientSpawnMult = this.activeEvent?.kind === "nutrient_flush" ? 1.28 : 1;
      this.atp = Math.min(MAX_ATP, this.atp + BASE_ATP_REGEN * oxygenMult * dt);
      if (this.waveBreakTimer > 0) {
        this.waveBreakTimer -= dt;
        if (this.waveBreakTimer <= 0) {
          this.beginWave(this.waveIndex + 1);
        }
      } else {
        let anyPending = false;
        for (const group of this.pendingSpawns) {
          if (group.remaining <= 0) continue;
          anyPending = true;
          group.timer -= dt * nutrientSpawnMult;
          if (group.timer <= 0) {
            this.spawnPathogen(group.kind);
            group.remaining--;
            group.timer = group.interval;
          }
        }
        if (!anyPending && this.pathogens.length === 0) {
          if (this.waveIndex >= WAVES.length - 1) {
            this.finishRun("victory", "All 6 bacterial waves neutralized while preserving host tissue integrity.");
            return;
          } else {
            this.score += 150 * (this.waveIndex + 1);
            this.atp = Math.min(MAX_ATP, this.atp + 30);
            this.addInflammation(-10);
            this.waveBreakTimer = 3.8;
            this.addCallout(ARENA_W / 2, 130, `WAVE ${this.waveIndex + 1} CLEARED! +30 ATP`, "#2dd4bf");
            playSfx("event", { volume: 0.6, rate: 1.22 });
          }
        }
      }
      for (const d of this.depots) {
        d.sprite.rotation += dt * 0.35;
        d.occupants = 0;
      }
      let restingCount = 0;
      const fireRateMult = this.overclockRemaining > 0 ? 2 : 1;
      const moveSpeedMult = this.overclockRemaining > 0 ? 1.45 : 1;
      for (const unit of this.neutrophils) {
        const dx = unit.targetX - unit.x;
        const dy = unit.targetY - unit.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 4) {
          const step = Math.min(dist, NEUTROPHIL_SPEED * moveSpeedMult * dt);
          unit.x += dx / dist * step;
          unit.y += dy / dist * step;
        }
        unit.resting = false;
        for (const d of this.depots) {
          if (import_phaser.default.Math.Distance.Between(unit.x, unit.y, d.x, d.y) <= DEPOT_RADIUS) {
            unit.resting = true;
            d.occupants++;
            restingCount++;
            break;
          }
        }
        if (unit.resting) {
          unit.heat = Math.max(0, unit.heat - 42 * oxygenMult * dt);
        } else {
          unit.heat = Math.max(0, unit.heat - 11 * oxygenMult * dt);
        }
        unit.fireCd -= dt * fireRateMult;
        const target = this.findNearestPathogen(unit.x, unit.y, NEUTROPHIL_RANGE);
        if (target) {
          const desiredAngle = Math.atan2(target.y - unit.y, target.x - unit.x);
          unit.sprite.rotation = import_phaser.default.Math.Angle.RotateTo(unit.sprite.rotation, desiredAngle, dt * 8);
          if (unit.fireCd <= 0) {
            unit.fireCd = NEUTROPHIL_FIRE_COOLDOWN;
            this.fireAcidBlast(unit, target);
          }
        }
        unit.sprite.setPosition(unit.x, unit.y);
        if (unit.heat > 65) {
          unit.sprite.setTint(16757922);
        } else if (this.overclockRemaining > 0) {
          unit.sprite.setTint(16769162);
        } else {
          unit.sprite.clearTint();
        }
      }
      const inflamDecay = (1.15 + restingCount * 2.6) * oxygenMult;
      this.addInflammation(-inflamDecay * dt);
      if (this.inflammation >= 65) {
        this.warnSfxTimer -= dt;
        if (this.warnSfxTimer <= 0) {
          playSfx("warn", { volume: 0.45 });
          this.warnSfxTimer = 2.6;
        }
        const stressDps = (this.inflammation - 65) / 35 * 2.2;
        for (const cell of this.tissueCells) {
          if (!cell.alive) continue;
          cell.hp = Math.max(0, cell.hp - stressDps * dt);
          if (cell.hp <= 0) this.killTissueCell(cell);
        }
      }
      for (let i = this.projectiles.length - 1; i >= 0; i--) {
        const proj = this.projectiles[i];
        proj.x += proj.vx * dt;
        proj.y += proj.vy * dt;
        proj.life -= dt;
        let hit = false;
        for (let j = this.pathogens.length - 1; j >= 0; j--) {
          const p = this.pathogens[j];
          if (import_phaser.default.Math.Distance.Between(proj.x, proj.y, p.x, p.y) <= p.radius + 8) {
            const inNet = this.isPointInNet(p.x, p.y);
            this.damagePathogen(p, proj.dmg, inNet);
            this.spawnBurstParticles(proj.x, proj.y, 3729663, 4, 70);
            hit = true;
            break;
          }
        }
        if (hit || proj.life <= 0) {
          this.projectiles.splice(i, 1);
        }
      }
      for (let i = this.nets.length - 1; i >= 0; i--) {
        const net = this.nets[i];
        net.life -= dt;
        net.sprite.rotation += dt * 0.14;
        const fade = net.life < 2 ? net.life / 2 : 1;
        net.sprite.setAlpha(0.88 * fade);
        if (net.life <= 0) {
          net.sprite.destroy();
          this.nets.splice(i, 1);
        }
      }
      for (let i = this.plumes.length - 1; i >= 0; i--) {
        const pl = this.plumes[i];
        pl.life -= dt;
        for (const cell of this.tissueCells) {
          if (!cell.alive) continue;
          if (import_phaser.default.Math.Distance.Between(pl.x, pl.y, cell.x, cell.y) <= pl.radius + 32) {
            cell.hp = Math.max(0, cell.hp - 7.5 * dt);
            cell.scorchFlash = Math.max(cell.scorchFlash, 0.35);
            if (cell.hp <= 0) this.killTissueCell(cell);
          }
        }
        if (pl.life <= 0) {
          this.plumes.splice(i, 1);
        }
      }
      for (let i = this.pathogens.length - 1; i >= 0; i--) {
        const p = this.pathogens[i];
        p.slowed = false;
        let inNet = false;
        for (const net of this.nets) {
          if (import_phaser.default.Math.Distance.Between(p.x, p.y, net.x, net.y) <= net.radius) {
            p.slowed = true;
            inNet = true;
            break;
          }
        }
        if (inNet) {
          p.hp -= NET_DPS * dt;
          if (p.hp <= 0) {
            this.killPathogen(p, true);
            continue;
          }
        }
        if (p.kind === "necrotic" && !inNet) {
          p.plumeTimer -= dt;
          if (p.plumeTimer <= 0) {
            p.plumeTimer = 4.6;
            this.spawnNecroticPlume(p.x, p.y, 44, 4);
          }
        }
        const targetCell = this.findNearestLivingTissue(p.x, p.y);
        if (targetCell) {
          const dx = targetCell.x - p.x;
          const dy = targetCell.y - p.y;
          const dist = Math.hypot(dx, dy);
          const speed = p.speed * nutrientSpeedMult * (p.slowed ? NET_SLOW_FACTOR : 1);
          if (dist > p.radius + 34) {
            p.x += dx / dist * speed * dt;
            p.y += dy / dist * speed * dt;
          } else {
            targetCell.hp = Math.max(0, targetCell.hp - p.tissueDps * dt);
            targetCell.scorchFlash = Math.max(targetCell.scorchFlash, 0.45);
            if (targetCell.hp <= 0) {
              this.killTissueCell(targetCell);
            }
          }
          const moveAng = Math.atan2(dy, dx);
          if (p.kind === "standard") {
            p.sprite.rotation = moveAng + Math.PI;
          } else {
            p.sprite.rotation += dt * (p.slowed ? 0.4 : 1.8);
          }
        }
        p.sprite.setPosition(p.x, p.y);
        if (p.hitFlash > 0) {
          p.hitFlash -= dt;
          p.sprite.setTint(16777215).setTintMode(import_phaser.default.TintModes.FILL);
        } else if (p.slowed) {
          p.sprite.setTint(16769126).setTintMode(import_phaser.default.TintModes.MULTIPLY);
        } else {
          p.sprite.clearTint().setTintMode(import_phaser.default.TintModes.MULTIPLY);
        }
      }
      for (const cell of this.tissueCells) {
        if (!cell.alive) continue;
        const pulse = 1 + Math.sin(this.simTime * 2.2 + cell.phase) * 0.024;
        cell.sprite.setScale(0.35 * pulse);
        if (cell.scorchFlash > 0) {
          cell.scorchFlash = Math.max(0, cell.scorchFlash - dt * 1.8);
          cell.sprite.setTint(16739194);
        } else if (cell.hp < 50) {
          cell.sprite.setTint(16755336);
        } else {
          cell.sprite.clearTint();
        }
      }
      for (let i = this.rings.length - 1; i >= 0; i--) {
        const r = this.rings[i];
        r.life -= dt;
        const progress = 1 - r.life / r.maxLife;
        r.radius = import_phaser.default.Math.Linear(12, r.maxRadius, progress);
        r.alpha = Math.max(0, (1 - progress) * 0.9);
        if (r.life <= 0) this.rings.splice(i, 1);
      }
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const pt = this.particles[i];
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.vx *= 0.94;
        pt.vy *= 0.94;
        pt.life -= dt;
        if (pt.life <= 0) this.particles.splice(i, 1);
      }
      for (let i = this.callouts.length - 1; i >= 0; i--) {
        const c = this.callouts[i];
        c.life -= dt;
        c.text.y += c.vy * dt;
        c.text.setAlpha(Math.min(1, c.life / (c.maxLife * 0.4)));
        if (c.life <= 0) {
          c.text.destroy();
          this.callouts.splice(i, 1);
        }
      }
      const livingCells = this.tissueCells.filter((c) => c.alive).length;
      if (this.inflammation >= 100) {
        this.finishRun("gameover", "Collateral Inflammation hit 100% \u2014 Cytokine Storm destroyed the host organ.");
        return;
      }
      if (livingCells <= 2 || this.getHostHealthPct() <= 0) {
        this.finishRun("gameover", "Too many host tissue cells were lost to bacterial necrosis.");
        return;
      }
      this.syncHud();
    }
    fireAcidBlast(unit, target) {
      const ang = Math.atan2(target.y - unit.y, target.x - unit.x);
      const muzzleX = unit.x + Math.cos(ang) * 24;
      const muzzleY = unit.y + Math.sin(ang) * 24;
      let nearTissue = null;
      for (const cell of this.tissueCells) {
        if (!cell.alive) continue;
        if (import_phaser.default.Math.Distance.Between(unit.x, unit.y, cell.x, cell.y) <= NEUTROPHIL_SCORCH_DIST) {
          nearTissue = cell;
          break;
        }
      }
      if (nearTissue && !unit.resting) {
        unit.heat = Math.min(100, unit.heat + 10);
        if (unit.heat >= 55) {
          this.addInflammation(0.75);
          nearTissue.scorchFlash = Math.max(nearTissue.scorchFlash, 0.35);
        }
      }
      this.projectiles.push({
        x: muzzleX,
        y: muzzleY,
        vx: Math.cos(ang) * NEUTROPHIL_ACID_SPEED,
        vy: Math.sin(ang) * NEUTROPHIL_ACID_SPEED,
        dmg: NEUTROPHIL_ACID_DMG,
        life: 0.72,
        fromHotUnit: unit.heat >= 55
      });
      playSfx("acid", { volume: 0.32, jitter: 0.14, minGapMs: 65 });
    }
    finishRun(outcome, reason) {
      this.screen = outcome;
      this.endReason = reason;
      if (outcome === "victory") {
        const healthBonus = Math.round(this.getHostHealthPct() * 8);
        this.score += healthBonus;
        playSfx("victory", { volume: 0.85 });
      } else {
        playSfx("gameover", { volume: 0.85 });
      }
      void saveHighScore(this.score).then((hs) => {
        this.highScore = hs;
        this.syncHud();
      });
      this.syncHud();
    }
    renderProceduralLayers() {
      this.gfxUnder.clear();
      this.gfxOver.clear();
      this.gfxVignette.clear();
      for (const s of this.ambientSpecks) {
        this.gfxUnder.fillStyle(6220500, s.a);
        this.gfxUnder.fillCircle(s.x, s.y, s.r);
      }
      this.gfxUnder.lineStyle(1.5, 3003583, 0.14);
      this.gfxUnder.strokeRoundedRect(225, 130, 665, 460, 48);
      const entryPulse = 0.25 + Math.sin(this.simTime * 3.5) * 0.14;
      for (const ey of [190, 360, 530]) {
        this.gfxUnder.fillStyle(16726876, entryPulse);
        this.gfxUnder.fillTriangle(ARENA_W - 22, ey - 10, ARENA_W - 22, ey + 10, ARENA_W - 38, ey);
      }
      for (const d of this.depots) {
        const pulse = d.occupants > 0 ? 0.35 + Math.sin(this.simTime * 6) * 0.12 : 0.14;
        this.gfxUnder.lineStyle(2, 3003583, pulse);
        this.gfxUnder.strokeCircle(d.x, d.y, DEPOT_RADIUS);
        if (d.occupants > 0) {
          this.gfxUnder.fillStyle(3003583, 0.09);
          this.gfxUnder.fillCircle(d.x, d.y, DEPOT_RADIUS);
        }
      }
      for (const pl of this.plumes) {
        const alpha = Math.min(1, pl.life / 1.5) * 0.32;
        const wob = 1 + Math.sin(this.simTime * 5 + pl.x) * 0.06;
        this.gfxUnder.fillStyle(6684462, alpha);
        this.gfxUnder.fillCircle(pl.x, pl.y, pl.radius * wob);
        this.gfxUnder.lineStyle(2, 10420055, alpha * 1.6);
        this.gfxUnder.strokeCircle(pl.x, pl.y, pl.radius * wob);
      }
      for (const net of this.nets) {
        const fade = net.life < 2 ? net.life / 2 : 1;
        const pulse = 0.45 + Math.sin(this.simTime * 7) * 0.15;
        this.gfxOver.lineStyle(2.5, 16766023, pulse * fade);
        this.gfxOver.strokeCircle(net.x, net.y, net.radius);
        for (const p of this.pathogens) {
          if (import_phaser.default.Math.Distance.Between(net.x, net.y, p.x, p.y) <= net.radius) {
            this.gfxOver.lineStyle(1.8, 16766023, 0.72 * fade);
            this.gfxOver.lineBetween(net.x, net.y, p.x, p.y);
          }
        }
      }
      for (const cell of this.tissueCells) {
        if (!cell.alive || cell.hp >= 99) continue;
        const pct = cell.hp / cell.maxHp;
        const col = pct > 0.5 ? 3729663 : pct > 0.25 ? 16758531 : 16726876;
        this.gfxOver.lineStyle(3.5, 463910, 0.8);
        this.gfxOver.strokeCircle(cell.x, cell.y, 44);
        this.gfxOver.lineStyle(3.5, col, 0.95);
        this.gfxOver.beginPath();
        this.gfxOver.arc(cell.x, cell.y, 44, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * pct);
        this.gfxOver.strokePath();
      }
      for (const unit of this.neutrophils) {
        const isSelected = unit.id === this.selectedUnitId;
        if (isSelected && this.screen === "playing") {
          this.gfxOver.lineStyle(1.5, 3729663, 0.35);
          this.gfxOver.strokeCircle(unit.x, unit.y, NEUTROPHIL_RANGE);
          this.gfxOver.lineStyle(2.5, 3729663, 0.9);
          this.gfxOver.strokeCircle(unit.x, unit.y, 34);
        }
        if (this.overclockRemaining > 0) {
          this.gfxOver.lineStyle(2.5, 16752430, 0.75 + Math.sin(this.simTime * 12) * 0.2);
          this.gfxOver.strokeCircle(unit.x, unit.y, 38);
        }
        if (unit.heat > 15) {
          const hpct = unit.heat / 100;
          this.gfxOver.lineStyle(3, 16726876, 0.85);
          this.gfxOver.beginPath();
          this.gfxOver.arc(unit.x, unit.y, 30, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * hpct);
          this.gfxOver.strokePath();
        }
      }
      if (this.screen === "playing" && this.mode === "net") {
        const previewUnit = this.findNeutrophilAt(this.pointerWorld.x, this.pointerWorld.y, 46) || this.neutrophils.find((n) => n.id === this.selectedUnitId);
        if (previewUnit) {
          this.gfxOver.fillStyle(16766023, 0.08);
          this.gfxOver.fillCircle(previewUnit.x, previewUnit.y, NET_RADIUS);
          this.gfxOver.lineStyle(2, 16766023, 0.85);
          this.gfxOver.strokeCircle(previewUnit.x, previewUnit.y, NET_RADIUS);
          this.gfxOver.lineStyle(1.5, 16726876, 0.5);
          this.gfxOver.strokeCircle(previewUnit.x, previewUnit.y, NET_SCORCH_RADIUS);
          for (const cell of this.tissueCells) {
            if (!cell.alive) continue;
            if (import_phaser.default.Math.Distance.Between(previewUnit.x, previewUnit.y, cell.x, cell.y) <= NET_SCORCH_RADIUS) {
              this.gfxOver.lineStyle(3.5, 16726876, 0.9);
              this.gfxOver.strokeCircle(cell.x, cell.y, 46);
            }
          }
        }
      }
      if (this.screen === "playing" && this.mode === "deploy" && this.pointerInside) {
        const canDeploy = this.atp >= DEPLOY_COST && this.neutrophils.length < MAX_NEUTROPHILS;
        const col = canDeploy ? 3729663 : 16739205;
        this.gfxOver.lineStyle(1.8, col, 0.45);
        this.gfxOver.strokeCircle(this.pointerWorld.x, this.pointerWorld.y, 26);
      }
      for (const proj of this.projectiles) {
        const col = proj.fromHotUnit ? 16755268 : 5111775;
        this.gfxOver.fillStyle(col, 0.95);
        this.gfxOver.fillCircle(proj.x, proj.y, 5.5);
        this.gfxOver.fillStyle(16777215, 0.9);
        this.gfxOver.fillCircle(proj.x, proj.y, 2.4);
      }
      for (const r of this.rings) {
        this.gfxOver.lineStyle(r.lineWidth, r.color, r.alpha);
        this.gfxOver.strokeCircle(r.x, r.y, r.radius);
      }
      for (const pt of this.particles) {
        const a = Math.max(0, pt.life / pt.maxLife);
        this.gfxOver.fillStyle(pt.color, a);
        this.gfxOver.fillCircle(pt.x, pt.y, pt.size * a);
      }
      if (this.screen === "playing") {
        if (this.inflammation >= 55) {
          const intensity = (this.inflammation - 55) / 45 * (0.28 + Math.sin(this.simTime * 6) * 0.1);
          this.gfxVignette.lineStyle(18, 16722517, intensity);
          this.gfxVignette.strokeRect(9, 9, ARENA_W - 18, ARENA_H - 18);
        } else if (this.activeEvent?.kind === "oxygen_drop") {
          this.gfxVignette.lineStyle(12, 6514417, 0.22);
          this.gfxVignette.strokeRect(6, 6, ARENA_W - 12, ARENA_H - 12);
        } else if (this.activeEvent?.kind === "nutrient_flush") {
          this.gfxVignette.lineStyle(12, 16726876, 0.22);
          this.gfxVignette.strokeRect(6, 6, ARENA_W - 12, ARENA_H - 12);
        }
      }
    }
    updateAmbientSpecks(dt) {
      for (const s of this.ambientSpecks) {
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        if (s.x < -10) s.x = ARENA_W + 10;
        if (s.y < -10) s.y = ARENA_H + 10;
        if (s.y > ARENA_H + 10) s.y = -10;
      }
    }
    spawnPulseRing(x, y, maxRadius, color, lineWidth, duration) {
      this.rings.push({
        x,
        y,
        radius: 10,
        maxRadius,
        color,
        alpha: 0.9,
        lineWidth,
        life: duration,
        maxLife: duration
      });
    }
    spawnBurstParticles(x, y, color, count, speed) {
      for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = speed * (0.35 + Math.random() * 0.65);
        const life = 0.25 + Math.random() * 0.35;
        this.particles.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          color,
          size: 2.5 + Math.random() * 3,
          life,
          maxLife: life
        });
      }
    }
    addCallout(x, y, message, color) {
      const txt = this.add.text(x, y, message, {
        fontFamily: "ChakraPetch, sans-serif",
        fontSize: "15px",
        fontStyle: "bold",
        color,
        stroke: "#040a14",
        strokeThickness: 4
      });
      txt.setOrigin(0.5, 0.5).setDepth(42);
      this.callouts.push({ text: txt, vy: -28, life: 1.35, maxLife: 1.35 });
    }
    findNeutrophilAt(x, y, radius) {
      let best = null;
      let bestDist = radius;
      for (const n of this.neutrophils) {
        const d = import_phaser.default.Math.Distance.Between(x, y, n.x, n.y);
        if (d <= bestDist) {
          bestDist = d;
          best = n;
        }
      }
      return best;
    }
    findNearestNeutrophil(x, y) {
      let best;
      let bestDist = Infinity;
      for (const n of this.neutrophils) {
        const d = import_phaser.default.Math.Distance.Between(x, y, n.x, n.y);
        if (d < bestDist) {
          bestDist = d;
          best = n;
        }
      }
      return best;
    }
    pickBestNetCandidate() {
      let best = this.neutrophils[0];
      let bestCount = -1;
      for (const n of this.neutrophils) {
        let c = 0;
        for (const p of this.pathogens) {
          if (import_phaser.default.Math.Distance.Between(n.x, n.y, p.x, p.y) <= NET_RADIUS * 1.2) c++;
        }
        if (c > bestCount) {
          bestCount = c;
          best = n;
        }
      }
      return best;
    }
    findNearestPathogen(x, y, maxRange) {
      let best = null;
      let bestDist = maxRange;
      for (const p of this.pathogens) {
        const d = import_phaser.default.Math.Distance.Between(x, y, p.x, p.y);
        if (d <= bestDist) {
          bestDist = d;
          best = p;
        }
      }
      return best;
    }
    findNearestLivingTissue(x, y) {
      let best = null;
      let bestDist = Infinity;
      for (const c of this.tissueCells) {
        if (!c.alive) continue;
        const d = import_phaser.default.Math.Distance.Between(x, y, c.x, c.y);
        if (d < bestDist) {
          bestDist = d;
          best = c;
        }
      }
      return best;
    }
    isPointInNet(x, y) {
      for (const net of this.nets) {
        if (import_phaser.default.Math.Distance.Between(x, y, net.x, net.y) <= net.radius) return true;
      }
      return false;
    }
    getHostHealthPct() {
      if (this.tissueCells.length === 0) return 0;
      let sum = 0;
      for (const c of this.tissueCells) sum += c.hp;
      return sum / (this.tissueCells.length * 100) * 100;
    }
    getStateSnapshot() {
      const primary = this.neutrophils[0];
      return {
        screen: this.screen,
        score: this.score,
        highScore: this.highScore,
        lives: this.tissueCells.filter((c) => c.alive).length,
        wave: this.waveIndex + 1,
        totalWaves: WAVES.length,
        hostHealth: Math.round(this.getHostHealthPct() * 10) / 10,
        inflammation: Math.round(this.inflammation * 10) / 10,
        atp: Math.round(this.atp * 10) / 10,
        maxAtp: MAX_ATP,
        neutrophils: this.neutrophils.length,
        maxNeutrophils: MAX_NEUTROPHILS,
        bacteria: this.pathogens.length,
        nets: this.nets.length,
        kills: this.kills,
        mode: this.mode,
        overclockRemaining: Math.round(this.overclockRemaining * 10) / 10,
        overclockCooldown: Math.round(this.overclockCooldown * 10) / 10,
        activeEvent: this.activeEvent ? { ...this.activeEvent } : null,
        selectedUnitId: this.selectedUnitId,
        player: primary ? { x: Math.round(primary.x), y: Math.round(primary.y) } : { x: 640, y: 360 },
        endReason: this.endReason
      };
    }
    syncHud() {
      const snap = this.getStateSnapshot();
      this.hud.render(snap);
      if (window.game) {
        window.game.state = snap;
      }
    }
    registerWindowHandle() {
      window.game = {
        state: this.getStateSnapshot(),
        sim: (seconds) => {
          const steps = Math.max(1, Math.round(seconds * 60));
          const dt = seconds / steps;
          for (let i = 0; i < steps; i++) {
            this.stepSimulation(dt);
          }
          this.renderProceduralLayers();
          this.syncHud();
        },
        pause: () => {
          if (this.screen === "playing") this.togglePause();
        },
        resume: () => {
          if (this.screen === "paused") this.togglePause();
        },
        startGame: () => this.startNewRun(),
        restartGame: () => this.startNewRun(),
        setMode: (mode) => this.setMode(mode),
        triggerOverclock: () => this.triggerOverclock(),
        detonateSelected: () => this.detonateSelected()
      };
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
    if (document.fonts?.ready) {
      await document.fonts.ready;
    }
    const config = {
      type: import_phaser2.default.AUTO,
      parent: "game-container",
      backgroundColor: "#050c18",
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
          canvas?.addEventListener("webglcontextlost", (e) => {
            e.preventDefault();
          });
        }
      },
      scene: [BattleScene]
    };
    new import_phaser2.default.Game(config);
  }
  void boot();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLXdxdTlSaC9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uL3NyYy9tYWluLnRzIiwgIi4uL3NyYy9zY2VuZXMvQmF0dGxlU2NlbmUudHMiLCAiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybS50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvLnRzIiwgIi4uL3NyYy9hdWRpby50cyIsICIuLi9zcmMvY29uc3RhbnRzLnRzIiwgIi4uL3NyYy9odWQudHMiLCAiLi4vc3JjL3N0b3JhZ2UudHMiXSwKICAic291cmNlc0NvbnRlbnQiOiBbIm1vZHVsZS5leHBvcnRzID0gZ2xvYmFsVGhpcy5QaGFzZXI7XG4iLCAiaW1wb3J0IFBoYXNlciBmcm9tICdwaGFzZXInO1xuaW1wb3J0IHsgQmF0dGxlU2NlbmUgfSBmcm9tICcuL3NjZW5lcy9CYXR0bGVTY2VuZSc7XG5cbmZ1bmN0aW9uIGVuYWJsZVRpbGVTcHJpdGVIYXJkd2FyZVJlcGVhdChnYW1lOiBQaGFzZXIuR2FtZSk6IHZvaWQge1xuICBjb25zdCBub2RlcyA9IChnYW1lLnJlbmRlcmVyIGFzIHVua25vd24gYXMgeyByZW5kZXJOb2Rlcz86IHsgZ2V0Tm9kZT86IChrOiBzdHJpbmcpID0+IGFueSB9IH0pPy5yZW5kZXJOb2RlcztcbiAgY29uc3Qgc3VibWl0dGVyID0gbm9kZXM/LmdldE5vZGU/LignU3VibWl0dGVyVGlsZVNwcml0ZScpO1xuICBjb25zdCB0ZXh0dXJlciA9IG5vZGVzPy5nZXROb2RlPy4oJ1RleHR1cmVyVGlsZVNwcml0ZScpO1xuICBpZiAoIXN1Ym1pdHRlciB8fCAhdGV4dHVyZXIgfHwgdGV4dHVyZXIuX2h3UmVwZWF0UGF0Y2hlZCkgcmV0dXJuO1xuICB0ZXh0dXJlci5faHdSZXBlYXRQYXRjaGVkID0gdHJ1ZTtcbiAgY29uc3Qgb3JpZ1J1biA9IHRleHR1cmVyLnJ1bjtcbiAgdGV4dHVyZXIucnVuID0gZnVuY3Rpb24gKHRoaXM6IGFueSwgY3R4OiBhbnksIGdvOiBhbnksIGVsOiBhbnkpIHtcbiAgICBvcmlnUnVuLmNhbGwodGhpcywgY3R4LCBnbywgZWwpO1xuICAgIGNvbnN0IGYgPSB0aGlzLmZyYW1lO1xuICAgIGNvbnN0IGdsVGV4ID0gZj8uc291cmNlPy5nbFRleHR1cmU7XG4gICAgY29uc3QgaHdSZXBlYXQgPVxuICAgICAgIWdvLmlzQ3JvcHBlZCAmJlxuICAgICAgZ2xUZXg/LndyYXBTID09PSBQaGFzZXIuVGV4dHVyZXMuV3JhcE1vZGUuUkVQRUFUICYmXG4gICAgICBnbFRleD8ud3JhcFQgPT09IFBoYXNlci5UZXh0dXJlcy5XcmFwTW9kZS5SRVBFQVQgJiZcbiAgICAgIGYudTAgPT09IDAgJiZcbiAgICAgIGYudjAgPT09IDEgJiZcbiAgICAgIGYudTEgPT09IDEgJiZcbiAgICAgIGYudjEgPT09IDA7XG4gICAgc3VibWl0dGVyLl9yZW5kZXJPcHRpb25zLndyYXBGcmFtZSA9ICFod1JlcGVhdDtcbiAgICBpZiAoaHdSZXBlYXQpIHtcbiAgICAgIGNvbnN0IHEgPSB0aGlzLnV2TWF0cml4LnF1YWQ7XG4gICAgICBxWzFdID0gMSAtIHFbMV07XG4gICAgICBxWzNdID0gMSAtIHFbM107XG4gICAgICBxWzVdID0gMSAtIHFbNV07XG4gICAgICBxWzddID0gMSAtIHFbN107XG4gICAgfVxuICB9O1xufVxuXG5hc3luYyBmdW5jdGlvbiBib290KCk6IFByb21pc2U8dm9pZD4ge1xuICBpZiAoZG9jdW1lbnQuZm9udHM/LnJlYWR5KSB7XG4gICAgYXdhaXQgZG9jdW1lbnQuZm9udHMucmVhZHk7XG4gIH1cblxuICBjb25zdCBjb25maWc6IFBoYXNlci5UeXBlcy5Db3JlLkdhbWVDb25maWcgPSB7XG4gICAgdHlwZTogUGhhc2VyLkFVVE8sXG4gICAgcGFyZW50OiAnZ2FtZS1jb250YWluZXInLFxuICAgIGJhY2tncm91bmRDb2xvcjogJyMwNTBjMTgnLFxuICAgIHNjYWxlOiB7XG4gICAgICBtb2RlOiBQaGFzZXIuU2NhbGUuUkVTSVpFLFxuICAgICAgd2lkdGg6IHdpbmRvdy5pbm5lcldpZHRoLFxuICAgICAgaGVpZ2h0OiB3aW5kb3cuaW5uZXJIZWlnaHQsXG4gICAgfSxcbiAgICByZW5kZXI6IHtcbiAgICAgIGFudGlhbGlhczogdHJ1ZSxcbiAgICAgIG1pcG1hcEZpbHRlcjogJ0xJTkVBUl9NSVBNQVBfTElORUFSJyxcbiAgICB9LFxuICAgIGNhbGxiYWNrczoge1xuICAgICAgcG9zdEJvb3Q6IChnYW1lKSA9PiB7XG4gICAgICAgIGVuYWJsZVRpbGVTcHJpdGVIYXJkd2FyZVJlcGVhdChnYW1lKTtcbiAgICAgICAgY29uc3QgY2FudmFzID0gZ2FtZS5jYW52YXM7XG4gICAgICAgIGNhbnZhcz8uYWRkRXZlbnRMaXN0ZW5lcignd2ViZ2xjb250ZXh0bG9zdCcsIChlKSA9PiB7XG4gICAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICB9KTtcbiAgICAgIH0sXG4gICAgfSxcbiAgICBzY2VuZTogW0JhdHRsZVNjZW5lXSxcbiAgfTtcblxuICBuZXcgUGhhc2VyLkdhbWUoY29uZmlnKTtcbn1cblxudm9pZCBib290KCk7XG4iLCAiaW1wb3J0IFBoYXNlciBmcm9tICdwaGFzZXInO1xuaW1wb3J0IHsgcGxheVNmeCwgdW5sb2NrQW5kU3RhcnRCZ20gfSBmcm9tICcuLi9hdWRpbyc7XG5pbXBvcnQge1xuICBBUkVOQV9ILFxuICBBUkVOQV9XLFxuICBCQVNFX0FUUF9SRUdFTixcbiAgREVQTE9ZX0NPU1QsXG4gIERFUE9UX1BPU0lUSU9OUyxcbiAgREVQT1RfUkFESVVTLFxuICBNQVhfQVRQLFxuICBNQVhfTkVVVFJPUEhJTFMsXG4gIE5FVF9CQVNFX0lORkxBTU1BVElPTixcbiAgTkVUX0RQUyxcbiAgTkVUX0RVUkFUSU9OLFxuICBORVRfUkFESVVTLFxuICBORVRfU0NPUkNIX1JBRElVUyxcbiAgTkVUX1NMT1dfRkFDVE9SLFxuICBORVRfVElTU1VFX1NDT1JDSF9ETUcsXG4gIE5FVF9USVNTVUVfU0NPUkNIX0lORkxBTSxcbiAgTkVVVFJPUEhJTF9BQ0lEX0RNRyxcbiAgTkVVVFJPUEhJTF9BQ0lEX1NQRUVELFxuICBORVVUUk9QSElMX0ZJUkVfQ09PTERPV04sXG4gIE5FVVRST1BISUxfUkFOR0UsXG4gIE5FVVRST1BISUxfU0NPUkNIX0RJU1QsXG4gIE5FVVRST1BISUxfU1BFRUQsXG4gIE9WRVJDTE9DS19DT09MRE9XTixcbiAgT1ZFUkNMT0NLX0NPU1QsXG4gIE9WRVJDTE9DS19EVVJBVElPTixcbiAgT1ZFUkNMT0NLX0lORkxBTU1BVElPTl9QRVJfU0VDLFxuICBQQVRIT0dFTl9DT05GSUdTLFxuICBTVEFSVElOR19BVFAsXG4gIFRJU1NVRV9MQVlPVVQsXG4gIFdBVkVTLFxufSBmcm9tICcuLi9jb25zdGFudHMnO1xuaW1wb3J0IHsgSHVkQ29udHJvbGxlciB9IGZyb20gJy4uL2h1ZCc7XG5pbXBvcnQgeyBsb2FkSGlnaFNjb3JlLCBzYXZlSGlnaFNjb3JlIH0gZnJvbSAnLi4vc3RvcmFnZSc7XG5pbXBvcnQge1xuICBBY3RpdmVTdGFnZUV2ZW50LFxuICBHYW1lU3RhdGVTbmFwc2hvdCxcbiAgUGF0aG9nZW5LaW5kLFxuICBTY3JlZW5TdGF0ZSxcbiAgU3RhZ2VFdmVudEtpbmQsXG4gIFRhY3RpY2FsTW9kZSxcbn0gZnJvbSAnLi4vdHlwZXMnO1xuXG5pbnRlcmZhY2UgVGlzc3VlQ2VsbCB7XG4gIGlkOiBudW1iZXI7XG4gIHg6IG51bWJlcjtcbiAgeTogbnVtYmVyO1xuICBocDogbnVtYmVyO1xuICBtYXhIcDogbnVtYmVyO1xuICBhbGl2ZTogYm9vbGVhbjtcbiAgc2NvcmNoRmxhc2g6IG51bWJlcjtcbiAgcGhhc2U6IG51bWJlcjtcbiAgc3ByaXRlOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG59XG5cbmludGVyZmFjZSBSZXN0aW5nRGVwb3Qge1xuICB4OiBudW1iZXI7XG4gIHk6IG51bWJlcjtcbiAgc3ByaXRlOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIGxhYmVsOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgb2NjdXBhbnRzOiBudW1iZXI7XG59XG5cbmludGVyZmFjZSBOZXV0cm9waGlsVW5pdCB7XG4gIGlkOiBudW1iZXI7XG4gIHg6IG51bWJlcjtcbiAgeTogbnVtYmVyO1xuICB0YXJnZXRYOiBudW1iZXI7XG4gIHRhcmdldFk6IG51bWJlcjtcbiAgZmlyZUNkOiBudW1iZXI7XG4gIGhlYXQ6IG51bWJlcjsgLy8gMC4uMTAwXG4gIHJlc3Rpbmc6IGJvb2xlYW47XG4gIHNwcml0ZTogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xufVxuXG5pbnRlcmZhY2UgUGF0aG9nZW5FbnRpdHkge1xuICBpZDogbnVtYmVyO1xuICBraW5kOiBQYXRob2dlbktpbmQ7XG4gIHg6IG51bWJlcjtcbiAgeTogbnVtYmVyO1xuICBocDogbnVtYmVyO1xuICBtYXhIcDogbnVtYmVyO1xuICBzcGVlZDogbnVtYmVyO1xuICByYWRpdXM6IG51bWJlcjtcbiAgdGlzc3VlRHBzOiBudW1iZXI7XG4gIHNjb3JlOiBudW1iZXI7XG4gIGF0cFJld2FyZDogbnVtYmVyO1xuICBzbG93ZWQ6IGJvb2xlYW47XG4gIGhpdEZsYXNoOiBudW1iZXI7XG4gIHBsdW1lVGltZXI6IG51bWJlcjtcbiAgc3ByaXRlOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG59XG5cbmludGVyZmFjZSBBY2lkUHJvamVjdGlsZSB7XG4gIHg6IG51bWJlcjtcbiAgeTogbnVtYmVyO1xuICB2eDogbnVtYmVyO1xuICB2eTogbnVtYmVyO1xuICBkbWc6IG51bWJlcjtcbiAgbGlmZTogbnVtYmVyO1xuICBmcm9tSG90VW5pdDogYm9vbGVhbjtcbn1cblxuaW50ZXJmYWNlIE5ldFRyYXAge1xuICB4OiBudW1iZXI7XG4gIHk6IG51bWJlcjtcbiAgcmFkaXVzOiBudW1iZXI7XG4gIGxpZmU6IG51bWJlcjtcbiAgbWF4TGlmZTogbnVtYmVyO1xuICBzcHJpdGU6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbn1cblxuaW50ZXJmYWNlIE5lY3JvdGljUGx1bWUge1xuICB4OiBudW1iZXI7XG4gIHk6IG51bWJlcjtcbiAgcmFkaXVzOiBudW1iZXI7XG4gIGxpZmU6IG51bWJlcjtcbiAgbWF4TGlmZTogbnVtYmVyO1xufVxuXG5pbnRlcmZhY2UgUHVsc2VSaW5nIHtcbiAgeDogbnVtYmVyO1xuICB5OiBudW1iZXI7XG4gIHJhZGl1czogbnVtYmVyO1xuICBtYXhSYWRpdXM6IG51bWJlcjtcbiAgY29sb3I6IG51bWJlcjtcbiAgYWxwaGE6IG51bWJlcjtcbiAgbGluZVdpZHRoOiBudW1iZXI7XG4gIGxpZmU6IG51bWJlcjtcbiAgbWF4TGlmZTogbnVtYmVyO1xufVxuXG5pbnRlcmZhY2UgUGFydGljbGVEb3Qge1xuICB4OiBudW1iZXI7XG4gIHk6IG51bWJlcjtcbiAgdng6IG51bWJlcjtcbiAgdnk6IG51bWJlcjtcbiAgY29sb3I6IG51bWJlcjtcbiAgc2l6ZTogbnVtYmVyO1xuICBsaWZlOiBudW1iZXI7XG4gIG1heExpZmU6IG51bWJlcjtcbn1cblxuaW50ZXJmYWNlIEZsb2F0aW5nQ2FsbG91dCB7XG4gIHRleHQ6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICB2eTogbnVtYmVyO1xuICBsaWZlOiBudW1iZXI7XG4gIG1heExpZmU6IG51bWJlcjtcbn1cblxuaW50ZXJmYWNlIFBlbmRpbmdTcGF3biB7XG4gIGtpbmQ6IFBhdGhvZ2VuS2luZDtcbiAgcmVtYWluaW5nOiBudW1iZXI7XG4gIHRpbWVyOiBudW1iZXI7XG4gIGludGVydmFsOiBudW1iZXI7XG59XG5cbmV4cG9ydCBjbGFzcyBCYXR0bGVTY2VuZSBleHRlbmRzIFBoYXNlci5TY2VuZSB7XG4gIHByaXZhdGUgaHVkITogSHVkQ29udHJvbGxlcjtcblxuICAvLyBXb3JsZCBkaXNwbGF5IGxheWVyc1xuICBwcml2YXRlIGJnVGlsZSE6IFBoYXNlci5HYW1lT2JqZWN0cy5UaWxlU3ByaXRlO1xuICBwcml2YXRlIGdmeFVuZGVyITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIGdmeE92ZXIhOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgZ2Z4VmlnbmV0dGUhOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG5cbiAgLy8gRW50aXRpZXNcbiAgcHJpdmF0ZSB0aXNzdWVDZWxsczogVGlzc3VlQ2VsbFtdID0gW107XG4gIHByaXZhdGUgZGVwb3RzOiBSZXN0aW5nRGVwb3RbXSA9IFtdO1xuICBwcml2YXRlIG5ldXRyb3BoaWxzOiBOZXV0cm9waGlsVW5pdFtdID0gW107XG4gIHByaXZhdGUgcGF0aG9nZW5zOiBQYXRob2dlbkVudGl0eVtdID0gW107XG4gIHByaXZhdGUgcHJvamVjdGlsZXM6IEFjaWRQcm9qZWN0aWxlW10gPSBbXTtcbiAgcHJpdmF0ZSBuZXRzOiBOZXRUcmFwW10gPSBbXTtcbiAgcHJpdmF0ZSBwbHVtZXM6IE5lY3JvdGljUGx1bWVbXSA9IFtdO1xuICBwcml2YXRlIHJpbmdzOiBQdWxzZVJpbmdbXSA9IFtdO1xuICBwcml2YXRlIHBhcnRpY2xlczogUGFydGljbGVEb3RbXSA9IFtdO1xuICBwcml2YXRlIGNhbGxvdXRzOiBGbG9hdGluZ0NhbGxvdXRbXSA9IFtdO1xuICBwcml2YXRlIHBlbmRpbmdTcGF3bnM6IFBlbmRpbmdTcGF3bltdID0gW107XG5cbiAgLy8gUnVuIHN0YXRlXG4gIHByaXZhdGUgc2NyZWVuOiBTY3JlZW5TdGF0ZSA9ICd0aXRsZSc7XG4gIHByaXZhdGUgbW9kZTogVGFjdGljYWxNb2RlID0gJ2RlcGxveSc7XG4gIHByaXZhdGUgc2VsZWN0ZWRVbml0SWQ6IG51bWJlciB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIG5leHRFbnRpdHlJZCA9IDE7XG5cbiAgcHJpdmF0ZSB3YXZlSW5kZXggPSAwOyAvLyAwLWJhc2VkIGludG8gV0FWRVNcbiAgcHJpdmF0ZSB3YXZlQnJlYWtUaW1lciA9IDA7XG4gIHByaXZhdGUgc2NvcmUgPSAwO1xuICBwcml2YXRlIGhpZ2hTY29yZSA9IDA7XG4gIHByaXZhdGUga2lsbHMgPSAwO1xuICBwcml2YXRlIGF0cCA9IFNUQVJUSU5HX0FUUDtcbiAgcHJpdmF0ZSBpbmZsYW1tYXRpb24gPSAwO1xuICBwcml2YXRlIG92ZXJjbG9ja1JlbWFpbmluZyA9IDA7XG4gIHByaXZhdGUgb3ZlcmNsb2NrQ29vbGRvd24gPSAwO1xuICBwcml2YXRlIGFjdGl2ZUV2ZW50OiBBY3RpdmVTdGFnZUV2ZW50IHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgbmV4dEV2ZW50VGltZXIgPSAxNztcbiAgcHJpdmF0ZSBldmVudEN5Y2xlSW5kZXggPSAwO1xuICBwcml2YXRlIHdhcm5TZnhUaW1lciA9IDA7XG4gIHByaXZhdGUgc2ltVGltZSA9IDA7XG4gIHByaXZhdGUgZW5kUmVhc29uID0gJyc7XG4gIHByaXZhdGUgcG9pbnRlcldvcmxkID0geyB4OiBBUkVOQV9XICogMC41LCB5OiBBUkVOQV9IICogMC41IH07XG4gIHByaXZhdGUgcG9pbnRlckluc2lkZSA9IGZhbHNlO1xuXG4gIC8vIEFtYmllbnQgYmFja2dyb3VuZCBzcGVja3NcbiAgcHJpdmF0ZSBhbWJpZW50U3BlY2tzOiBBcnJheTx7IHg6IG51bWJlcjsgeTogbnVtYmVyOyByOiBudW1iZXI7IHZ4OiBudW1iZXI7IHZ5OiBudW1iZXI7IGE6IG51bWJlciB9PiA9IFtdO1xuXG4gIC8vIENhbWVyYSBsYXlvdXRcbiAgcHJpdmF0ZSByZXNpemVIYW5kbGVyPzogKGdhbWVTaXplOiBQaGFzZXIuU3RydWN0cy5TaXplKSA9PiB2b2lkO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHN1cGVyKHsga2V5OiAnQmF0dGxlU2NlbmUnIH0pO1xuICB9XG5cbiAgcHJlbG9hZCgpOiB2b2lkIHtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ3Rpc3N1ZV9iZycsICdhc3NldHMvYmFja2dyb3VuZHMvdGlzc3VlX2JnLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnbmV1dHJvcGhpbCcsICdhc3NldHMvc3ByaXRlcy9uZXV0cm9waGlsLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnYmFjdGVyaXVtX3N0YW5kYXJkJywgJ2Fzc2V0cy9zcHJpdGVzL2JhY3Rlcml1bV9zdGFuZGFyZC5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2JhY3Rlcml1bV9zcG9yZScsICdhc3NldHMvc3ByaXRlcy9iYWN0ZXJpdW1fc3BvcmUucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdiYWN0ZXJpdW1fbmVjcm90aWMnLCAnYXNzZXRzL3Nwcml0ZXMvYmFjdGVyaXVtX25lY3JvdGljLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgndGlzc3VlX2NlbGwnLCAnYXNzZXRzL3Nwcml0ZXMvdGlzc3VlX2NlbGwucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdyZXN0aW5nX2RlcG90JywgJ2Fzc2V0cy9zcHJpdGVzL3Jlc3RpbmdfZGVwb3QucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCduZXRfdHJhcCcsICdhc3NldHMvc3ByaXRlcy9uZXRfdHJhcC5wbmcnKTtcbiAgfVxuXG4gIGNyZWF0ZSgpOiB2b2lkIHtcbiAgICB0aGlzLnNjcmVlbiA9ICd0aXRsZSc7XG4gICAgdGhpcy5tb2RlID0gJ2RlcGxveSc7XG4gICAgdGhpcy5zZWxlY3RlZFVuaXRJZCA9IG51bGw7XG4gICAgdGhpcy5wb2ludGVySW5zaWRlID0gZmFsc2U7XG4gICAgdGhpcy5zaW1UaW1lID0gMDtcblxuICAgIC8vIFNlYW1sZXNzIGZ1bGwtYmxlZWQgYmFja2dyb3VuZCB0aWxlXG4gICAgdGhpcy5iZ1RpbGUgPSB0aGlzLmFkZC50aWxlU3ByaXRlKEFSRU5BX1cgLyAyLCBBUkVOQV9IIC8gMiwgQVJFTkFfVyAqIDMsIEFSRU5BX0ggKiAzLCAndGlzc3VlX2JnJyk7XG4gICAgdGhpcy5iZ1RpbGUuc2V0RGVwdGgoMCk7XG4gICAgdGhpcy5iZ1RpbGUuc2V0QWxwaGEoMC45NSk7XG5cbiAgICB0aGlzLmdmeFVuZGVyID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCg1KTtcbiAgICB0aGlzLmdmeE92ZXIgPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDM1KTtcbiAgICB0aGlzLmdmeFZpZ25ldHRlID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCg0NSk7XG5cbiAgICAvLyBBbWJpZW50IG1pY3Jvc2NvcGljIHNwZWNrc1xuICAgIHRoaXMuYW1iaWVudFNwZWNrcyA9IFtdO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgMzY7IGkrKykge1xuICAgICAgdGhpcy5hbWJpZW50U3BlY2tzLnB1c2goe1xuICAgICAgICB4OiBNYXRoLnJhbmRvbSgpICogQVJFTkFfVyxcbiAgICAgICAgeTogTWF0aC5yYW5kb20oKSAqIEFSRU5BX0gsXG4gICAgICAgIHI6IDEuNSArIE1hdGgucmFuZG9tKCkgKiAyLjUsXG4gICAgICAgIHZ4OiAtOCAtIE1hdGgucmFuZG9tKCkgKiAxNCxcbiAgICAgICAgdnk6IChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDgsXG4gICAgICAgIGE6IDAuMTIgKyBNYXRoLnJhbmRvbSgpICogMC4yNSxcbiAgICAgIH0pO1xuICAgIH1cblxuICAgIC8vIEJ1aWxkIEhVRCBvbmNlXG4gICAgaWYgKCF0aGlzLmh1ZCkge1xuICAgICAgdGhpcy5odWQgPSBuZXcgSHVkQ29udHJvbGxlcih7XG4gICAgICAgIG9uU3RhcnQ6ICgpID0+IHRoaXMuc3RhcnROZXdSdW4oKSxcbiAgICAgICAgb25QYXVzZVRvZ2dsZTogKCkgPT4gdGhpcy50b2dnbGVQYXVzZSgpLFxuICAgICAgICBvblJlc3RhcnQ6ICgpID0+IHRoaXMuc3RhcnROZXdSdW4oKSxcbiAgICAgICAgb25Nb2RlU2VsZWN0OiAobSkgPT4gdGhpcy5zZXRNb2RlKG0pLFxuICAgICAgICBvbk92ZXJjbG9jazogKCkgPT4gdGhpcy50cmlnZ2VyT3ZlcmNsb2NrKCksXG4gICAgICB9KTtcbiAgICB9XG5cbiAgICAvLyBCdWlsZCBpbml0aWFsIGxpdmluZyBhcmVuYSBiYWNrZHJvcCBmb3IgdGl0bGUgc2NyZWVuXG4gICAgdGhpcy5yZXNldEFyZW5hRW50aXRpZXMoKTtcbiAgICB0aGlzLnNwYXduTmV1dHJvcGhpbCg1NDUsIDM2MCwgZmFsc2UpO1xuICAgIHRoaXMuc3Bhd25OZXV0cm9waGlsKDc3NSwgMjkwLCBmYWxzZSk7XG5cbiAgICAvLyBSZXNwb25zaXZlIGNhbWVyYSBmcmFtaW5nXG4gICAgdGhpcy5sYXlvdXRDYW1lcmEoKTtcbiAgICB0aGlzLnJlc2l6ZUhhbmRsZXIgPSAoKSA9PiB0aGlzLmxheW91dENhbWVyYSgpO1xuICAgIHRoaXMuc2NhbGUub24oJ3Jlc2l6ZScsIHRoaXMucmVzaXplSGFuZGxlcik7XG4gICAgdGhpcy5ldmVudHMub25jZSgnc2h1dGRvd24nLCAoKSA9PiB7XG4gICAgICBpZiAodGhpcy5yZXNpemVIYW5kbGVyKSB7XG4gICAgICAgIHRoaXMuc2NhbGUub2ZmKCdyZXNpemUnLCB0aGlzLnJlc2l6ZUhhbmRsZXIpO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgLy8gSW5wdXQgYmluZGluZ3NcbiAgICB0aGlzLmJpbmRJbnB1dHMoKTtcblxuICAgIC8vIFJlZ2lzdGVyIGRldGVybWluaXN0aWMgd2luZG93LmdhbWUgaGFuZGxlXG4gICAgdGhpcy5yZWdpc3RlcldpbmRvd0hhbmRsZSgpO1xuXG4gICAgLy8gTG9hZCBzYXZlZCBoaWdoIHNjb3JlIGFuZCBlbmFibGUgU3RhcnQgQ1RBXG4gICAgdm9pZCBsb2FkSGlnaFNjb3JlKCkudGhlbigoaHMpID0+IHtcbiAgICAgIHRoaXMuaGlnaFNjb3JlID0gaHM7XG4gICAgICB0aGlzLmh1ZC5zZXRSZWFkeShocyk7XG4gICAgICB0aGlzLnN5bmNIdWQoKTtcbiAgICB9KTtcblxuICAgIHRoaXMuc3luY0h1ZCgpO1xuICB9XG5cbiAgcHJpdmF0ZSBsYXlvdXRDYW1lcmEoKTogdm9pZCB7XG4gICAgY29uc3QgY2FtID0gdGhpcy5jYW1lcmFzLm1haW47XG4gICAgaWYgKCFjYW0pIHJldHVybjtcbiAgICBjb25zdCB2dyA9IHRoaXMuc2NhbGUud2lkdGg7XG4gICAgY29uc3QgdmggPSB0aGlzLnNjYWxlLmhlaWdodDtcbiAgICAvLyBMZWF2ZSBzdWJ0bGUgYnJlYXRoaW5nIHJvb20gZm9yIHRvcC9ib3R0b20gSFVEIHdpdGhvdXQgc3F1aXNoaW5nIGFyZW5hXG4gICAgY29uc3Qgem9vbSA9IE1hdGgubWluKHZ3IC8gQVJFTkFfVywgdmggLyBBUkVOQV9IKTtcbiAgICBjYW0uc2V0Wm9vbShNYXRoLm1heCgwLjM1LCB6b29tKSk7XG4gICAgY2FtLmNlbnRlck9uKEFSRU5BX1cgLyAyLCBBUkVOQV9IIC8gMik7XG4gIH1cblxuICBwcml2YXRlIGJpbmRJbnB1dHMoKTogdm9pZCB7XG4gICAgdGhpcy5pbnB1dC5tb3VzZT8uZGlzYWJsZUNvbnRleHRNZW51KCk7XG5cbiAgICB0aGlzLmlucHV0Lm9uKCdwb2ludGVybW92ZScsIChwb2ludGVyOiBQaGFzZXIuSW5wdXQuUG9pbnRlcikgPT4ge1xuICAgICAgY29uc3Qgd3AgPSB0aGlzLmNhbWVyYXMubWFpbi5nZXRXb3JsZFBvaW50KHBvaW50ZXIueCwgcG9pbnRlci55KTtcbiAgICAgIHRoaXMucG9pbnRlcldvcmxkLnggPSB3cC54O1xuICAgICAgdGhpcy5wb2ludGVyV29ybGQueSA9IHdwLnk7XG4gICAgICB0aGlzLnBvaW50ZXJJbnNpZGUgPSB3cC54ID49IDIwICYmIHdwLnggPD0gQVJFTkFfVyAtIDIwICYmIHdwLnkgPj0gMjAgJiYgd3AueSA8PSBBUkVOQV9IIC0gMjA7XG4gICAgfSk7XG5cbiAgICB0aGlzLmlucHV0Lm9uKCdwb2ludGVyZG93bicsIChwb2ludGVyOiBQaGFzZXIuSW5wdXQuUG9pbnRlcikgPT4ge1xuICAgICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcbiAgICAgIHVubG9ja0FuZFN0YXJ0QmdtKCk7XG5cbiAgICAgIGNvbnN0IHdwID0gdGhpcy5jYW1lcmFzLm1haW4uZ2V0V29ybGRQb2ludChwb2ludGVyLngsIHBvaW50ZXIueSk7XG4gICAgICB0aGlzLnBvaW50ZXJXb3JsZC54ID0gd3AueDtcbiAgICAgIHRoaXMucG9pbnRlcldvcmxkLnkgPSB3cC55O1xuXG4gICAgICBjb25zdCB4ID0gUGhhc2VyLk1hdGguQ2xhbXAod3AueCwgNDgsIEFSRU5BX1cgLSA0OCk7XG4gICAgICBjb25zdCB5ID0gUGhhc2VyLk1hdGguQ2xhbXAod3AueSwgNzYsIEFSRU5BX0ggLSA3Nik7XG5cbiAgICAgIC8vIFJpZ2h0LWNsaWNrIG9uIGRlc2t0b3AgaW1tZWRpYXRlbHkgZGV0b25hdGVzIGNsaWNrZWQgTmV1dHJvcGhpbCBpbnRvIGEgRE5BIE5FVCB0cmFwXG4gICAgICBpZiAocG9pbnRlci5yaWdodEJ1dHRvbkRvd24oKSkge1xuICAgICAgICBjb25zdCBoaXRVbml0ID0gdGhpcy5maW5kTmV1dHJvcGhpbEF0KHgsIHksIDQyKTtcbiAgICAgICAgaWYgKGhpdFVuaXQpIHtcbiAgICAgICAgICB0aGlzLmRldG9uYXRlTmV1dHJvcGhpbChoaXRVbml0KTtcbiAgICAgICAgfVxuICAgICAgICByZXR1cm47XG4gICAgICB9XG5cbiAgICAgIGNvbnN0IGNsaWNrZWRVbml0ID0gdGhpcy5maW5kTmV1dHJvcGhpbEF0KHgsIHksIDM4KTtcblxuICAgICAgaWYgKHRoaXMubW9kZSA9PT0gJ25ldCcpIHtcbiAgICAgICAgaWYgKGNsaWNrZWRVbml0KSB7XG4gICAgICAgICAgdGhpcy5kZXRvbmF0ZU5ldXRyb3BoaWwoY2xpY2tlZFVuaXQpO1xuICAgICAgICAgIHJldHVybjtcbiAgICAgICAgfVxuICAgICAgICAvLyBJZiBhIHVuaXQgaXMgYWxyZWFkeSBzZWxlY3RlZCBhbmQgcGxheWVyIGNsaWNrcyBuZWFyIGl0LCBkZXRvbmF0ZVxuICAgICAgICBpZiAodGhpcy5zZWxlY3RlZFVuaXRJZCAhPT0gbnVsbCkge1xuICAgICAgICAgIGNvbnN0IHNlbCA9IHRoaXMubmV1dHJvcGhpbHMuZmluZCgobikgPT4gbi5pZCA9PT0gdGhpcy5zZWxlY3RlZFVuaXRJZCk7XG4gICAgICAgICAgaWYgKHNlbCkge1xuICAgICAgICAgICAgdGhpcy5kZXRvbmF0ZU5ldXRyb3BoaWwoc2VsKTtcbiAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuXG4gICAgICBpZiAodGhpcy5tb2RlID09PSAnbW92ZScpIHtcbiAgICAgICAgaWYgKGNsaWNrZWRVbml0KSB7XG4gICAgICAgICAgdGhpcy5zZWxlY3RlZFVuaXRJZCA9IGNsaWNrZWRVbml0LmlkO1xuICAgICAgICAgIHRoaXMuYWRkQ2FsbG91dChjbGlja2VkVW5pdC54LCBjbGlja2VkVW5pdC55IC0gMzQsICdTRUxFQ1RFRCcsICcjMzhlOGZmJyk7XG4gICAgICAgICAgdGhpcy5zeW5jSHVkKCk7XG4gICAgICAgICAgcmV0dXJuO1xuICAgICAgICB9XG4gICAgICAgIC8vIE1vdmUgc2VsZWN0ZWQgdW5pdCAob3IgbmVhcmVzdCB1bml0IGlmIG5vbmUgc2VsZWN0ZWQpXG4gICAgICAgIGxldCB1bml0ID0gdGhpcy5uZXV0cm9waGlscy5maW5kKChuKSA9PiBuLmlkID09PSB0aGlzLnNlbGVjdGVkVW5pdElkKTtcbiAgICAgICAgaWYgKCF1bml0ICYmIHRoaXMubmV1dHJvcGhpbHMubGVuZ3RoID4gMCkge1xuICAgICAgICAgIHVuaXQgPSB0aGlzLmZpbmROZWFyZXN0TmV1dHJvcGhpbCh4LCB5KTtcbiAgICAgICAgfVxuICAgICAgICBpZiAodW5pdCkge1xuICAgICAgICAgIHVuaXQudGFyZ2V0WCA9IHg7XG4gICAgICAgICAgdW5pdC50YXJnZXRZID0geTtcbiAgICAgICAgICB0aGlzLnNlbGVjdGVkVW5pdElkID0gdW5pdC5pZDtcbiAgICAgICAgICB0aGlzLnNwYXduUHVsc2VSaW5nKHgsIHksIDM2LCAweDM4ZThmZiwgMiwgMC4zNSk7XG4gICAgICAgICAgcGxheVNmeCgnZGVwbG95JywgeyB2b2x1bWU6IDAuMzUsIHJhdGU6IDEuMiB9KTtcbiAgICAgICAgfVxuICAgICAgICByZXR1cm47XG4gICAgICB9XG5cbiAgICAgIC8vIERlZmF1bHQgREVQTE9ZIG1vZGU6XG4gICAgICAvLyBDbGlja2luZyBhbiBleGlzdGluZyBOZXV0cm9waGlsIHNlbGVjdHMgaXQgKHNvIHBsYXllciBjYW4gcHJlc3MgUSBvciBjbGljayBORVQgVFJBUCk7XG4gICAgICAvLyBjbGlja2luZyBvcGVuIHNwYWNlIGRlcGxveXMgYSBuZXcgTmV1dHJvcGhpbCFcbiAgICAgIGlmIChjbGlja2VkVW5pdCkge1xuICAgICAgICB0aGlzLnNlbGVjdGVkVW5pdElkID0gY2xpY2tlZFVuaXQuaWQ7XG4gICAgICAgIHRoaXMuc3Bhd25QdWxzZVJpbmcoY2xpY2tlZFVuaXQueCwgY2xpY2tlZFVuaXQueSwgNDQsIDB4MzhlOGZmLCAyLCAwLjMpO1xuICAgICAgICB0aGlzLnN5bmNIdWQoKTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuXG4gICAgICBpZiAodGhpcy5uZXV0cm9waGlscy5sZW5ndGggPj0gTUFYX05FVVRST1BISUxTKSB7XG4gICAgICAgIHRoaXMuYWRkQ2FsbG91dCh4LCB5LCAnTUFYIFVOSVRTICg4KScsICcjZmY5ZjJlJyk7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmICh0aGlzLmF0cCA8IERFUExPWV9DT1NUKSB7XG4gICAgICAgIHRoaXMuYWRkQ2FsbG91dCh4LCB5LCAnTkVFRCAzNSBBVFAnLCAnI2ZmOWYyZScpO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG5cbiAgICAgIHRoaXMuYXRwIC09IERFUExPWV9DT1NUO1xuICAgICAgY29uc3Qgc3Bhd25lZCA9IHRoaXMuc3Bhd25OZXV0cm9waGlsKHgsIHksIHRydWUpO1xuICAgICAgdGhpcy5zZWxlY3RlZFVuaXRJZCA9IHNwYXduZWQuaWQ7XG4gICAgICB0aGlzLnN5bmNIdWQoKTtcbiAgICB9KTtcblxuICAgIC8vIEtleWJvYXJkIHNob3J0Y3V0c1xuICAgIHRoaXMuaW5wdXQua2V5Ym9hcmQ/Lm9uKCdrZXlkb3duJywgKGV2OiBLZXlib2FyZEV2ZW50KSA9PiB7XG4gICAgICBpZiAodGhpcy5zY3JlZW4gPT09ICd0aXRsZScgJiYgKGV2LmNvZGUgPT09ICdFbnRlcicgfHwgZXYuY29kZSA9PT0gJ1NwYWNlJykpIHtcbiAgICAgICAgdW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgICAgdGhpcy5zdGFydE5ld1J1bigpO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAoZXYuY29kZSA9PT0gJ0tleVAnIHx8IGV2LmNvZGUgPT09ICdFc2NhcGUnKSB7XG4gICAgICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnIHx8IHRoaXMuc2NyZWVuID09PSAncGF1c2VkJykge1xuICAgICAgICAgIHRoaXMudG9nZ2xlUGF1c2UoKTtcbiAgICAgICAgfVxuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuXG4gICAgICBpZiAoZXYuY29kZSA9PT0gJ0RpZ2l0MScpIHtcbiAgICAgICAgdGhpcy5zZXRNb2RlKCdkZXBsb3knKTtcbiAgICAgIH0gZWxzZSBpZiAoZXYuY29kZSA9PT0gJ0RpZ2l0MicpIHtcbiAgICAgICAgdGhpcy5zZXRNb2RlKCduZXQnKTtcbiAgICAgIH0gZWxzZSBpZiAoZXYuY29kZSA9PT0gJ0RpZ2l0MycpIHtcbiAgICAgICAgdGhpcy5zZXRNb2RlKCdtb3ZlJyk7XG4gICAgICB9IGVsc2UgaWYgKGV2LmNvZGUgPT09ICdLZXlRJyB8fCBldi5jb2RlID09PSAnU3BhY2UnKSB7XG4gICAgICAgIGV2LnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIHRoaXMuZGV0b25hdGVTZWxlY3RlZCgpO1xuICAgICAgfSBlbHNlIGlmIChldi5jb2RlID09PSAnS2V5RScgfHwgZXYuY29kZSA9PT0gJ0RpZ2l0NCcpIHtcbiAgICAgICAgdGhpcy50cmlnZ2VyT3ZlcmNsb2NrKCk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgc2V0TW9kZShtb2RlOiBUYWN0aWNhbE1vZGUpOiB2b2lkIHtcbiAgICBpZiAobW9kZSA9PT0gJ25ldCcgJiYgdGhpcy5zZWxlY3RlZFVuaXRJZCAhPT0gbnVsbCAmJiB0aGlzLm1vZGUgPT09ICduZXQnKSB7XG4gICAgICAvLyBQcmVzc2luZyBORVQgVFJBUCBhZ2FpbiB3aGlsZSBpbiBORVQgbW9kZSBkZXRvbmF0ZXMgc2VsZWN0ZWQgdW5pdCBpbW1lZGlhdGVseVxuICAgICAgdGhpcy5kZXRvbmF0ZVNlbGVjdGVkKCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHRoaXMubW9kZSA9IG1vZGU7XG4gICAgdGhpcy5zeW5jSHVkKCk7XG4gIH1cblxuICBwdWJsaWMgZGV0b25hdGVTZWxlY3RlZCgpOiBib29sZWFuIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLm5ldXRyb3BoaWxzLmxlbmd0aCA9PT0gMCkgcmV0dXJuIGZhbHNlO1xuICAgIGxldCB1bml0ID0gdGhpcy5uZXV0cm9waGlscy5maW5kKChuKSA9PiBuLmlkID09PSB0aGlzLnNlbGVjdGVkVW5pdElkKTtcbiAgICBpZiAoIXVuaXQpIHtcbiAgICAgIC8vIFBpY2sgdGhlIG5ldXRyb3BoaWwgY2xvc2VzdCB0byB0aGUgaGlnaGVzdCBjb25jZW50cmF0aW9uIG9mIGJhY3RlcmlhXG4gICAgICB1bml0ID0gdGhpcy5waWNrQmVzdE5ldENhbmRpZGF0ZSgpO1xuICAgIH1cbiAgICBpZiAoIXVuaXQpIHJldHVybiBmYWxzZTtcbiAgICB0aGlzLmRldG9uYXRlTmV1dHJvcGhpbCh1bml0KTtcbiAgICByZXR1cm4gdHJ1ZTtcbiAgfVxuXG4gIHB1YmxpYyB0cmlnZ2VyT3ZlcmNsb2NrKCk6IGJvb2xlYW4ge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm4gZmFsc2U7XG4gICAgaWYgKHRoaXMub3ZlcmNsb2NrUmVtYWluaW5nID4gMCB8fCB0aGlzLm92ZXJjbG9ja0Nvb2xkb3duID4gMCkgcmV0dXJuIGZhbHNlO1xuICAgIGlmICh0aGlzLmF0cCA8IE9WRVJDTE9DS19DT1NUIHx8IHRoaXMubmV1dHJvcGhpbHMubGVuZ3RoID09PSAwKSByZXR1cm4gZmFsc2U7XG5cbiAgICB0aGlzLmF0cCAtPSBPVkVSQ0xPQ0tfQ09TVDtcbiAgICB0aGlzLm92ZXJjbG9ja1JlbWFpbmluZyA9IE9WRVJDTE9DS19EVVJBVElPTjtcbiAgICB0aGlzLm92ZXJjbG9ja0Nvb2xkb3duID0gT1ZFUkNMT0NLX0NPT0xET1dOO1xuICAgIHBsYXlTZngoJ292ZXJjbG9jaycsIHsgdm9sdW1lOiAwLjc1IH0pO1xuICAgIGZvciAoY29uc3QgbiBvZiB0aGlzLm5ldXRyb3BoaWxzKSB7XG4gICAgICB0aGlzLnNwYXduUHVsc2VSaW5nKG4ueCwgbi55LCA3MCwgMHhmZjlmMmUsIDMsIDAuNSk7XG4gICAgfVxuICAgIHRoaXMuYWRkQ2FsbG91dChBUkVOQV9XIC8gMiwgMTQwLCAnT1ZFUkNMT0NLIFNVUkdFISAyeCBGSVJFIFJBVEUnLCAnI2ZmOWYyZScpO1xuICAgIHRoaXMuc3luY0h1ZCgpO1xuICAgIHJldHVybiB0cnVlO1xuICB9XG5cbiAgcHVibGljIHRvZ2dsZVBhdXNlKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnKSB7XG4gICAgICB0aGlzLnNjcmVlbiA9ICdwYXVzZWQnO1xuICAgICAgdGhpcy5zeW5jSHVkKCk7XG4gICAgfSBlbHNlIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3BhdXNlZCcpIHtcbiAgICAgIHRoaXMuc2NyZWVuID0gJ3BsYXlpbmcnO1xuICAgICAgdGhpcy5zeW5jSHVkKCk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHN0YXJ0TmV3UnVuKCk6IHZvaWQge1xuICAgIHRoaXMucmVzZXRBcmVuYUVudGl0aWVzKCk7XG4gICAgdGhpcy5zY3JlZW4gPSAncGxheWluZyc7XG4gICAgdGhpcy5tb2RlID0gJ2RlcGxveSc7XG4gICAgdGhpcy5zZWxlY3RlZFVuaXRJZCA9IG51bGw7XG4gICAgdGhpcy53YXZlSW5kZXggPSAwO1xuICAgIHRoaXMud2F2ZUJyZWFrVGltZXIgPSAwO1xuICAgIHRoaXMuc2NvcmUgPSAwO1xuICAgIHRoaXMua2lsbHMgPSAwO1xuICAgIHRoaXMuYXRwID0gU1RBUlRJTkdfQVRQO1xuICAgIHRoaXMuaW5mbGFtbWF0aW9uID0gMDtcbiAgICB0aGlzLm92ZXJjbG9ja1JlbWFpbmluZyA9IDA7XG4gICAgdGhpcy5vdmVyY2xvY2tDb29sZG93biA9IDA7XG4gICAgdGhpcy5hY3RpdmVFdmVudCA9IG51bGw7XG4gICAgdGhpcy5uZXh0RXZlbnRUaW1lciA9IDE1O1xuICAgIHRoaXMuZXZlbnRDeWNsZUluZGV4ID0gMDtcbiAgICB0aGlzLndhcm5TZnhUaW1lciA9IDA7XG4gICAgdGhpcy5lbmRSZWFzb24gPSAnJztcblxuICAgIC8vIFN0YXJ0aW5nIHNxdWFkOiAyIE5ldXRyb3BoaWwgc2hvY2stdHJvb3BzIGd1YXJkaW5nIHRoZSBmcm9udCB0aXNzdWUgYmVkXG4gICAgY29uc3QgdTEgPSB0aGlzLnNwYXduTmV1dHJvcGhpbCg2NzAsIDI4NSwgZmFsc2UpO1xuICAgIHRoaXMuc3Bhd25OZXV0cm9waGlsKDY3MCwgNDM1LCBmYWxzZSk7XG4gICAgdGhpcy5zZWxlY3RlZFVuaXRJZCA9IHUxLmlkO1xuXG4gICAgdGhpcy5iZWdpbldhdmUoMCk7XG4gICAgdGhpcy5zeW5jSHVkKCk7XG4gIH1cblxuICBwcml2YXRlIHJlc2V0QXJlbmFFbnRpdGllcygpOiB2b2lkIHtcbiAgICBmb3IgKGNvbnN0IHQgb2YgdGhpcy50aXNzdWVDZWxscykgdC5zcHJpdGUuZGVzdHJveSgpO1xuICAgIGZvciAoY29uc3QgZCBvZiB0aGlzLmRlcG90cykge1xuICAgICAgZC5zcHJpdGUuZGVzdHJveSgpO1xuICAgICAgZC5sYWJlbC5kZXN0cm95KCk7XG4gICAgfVxuICAgIGZvciAoY29uc3QgbiBvZiB0aGlzLm5ldXRyb3BoaWxzKSBuLnNwcml0ZS5kZXN0cm95KCk7XG4gICAgZm9yIChjb25zdCBwIG9mIHRoaXMucGF0aG9nZW5zKSBwLnNwcml0ZS5kZXN0cm95KCk7XG4gICAgZm9yIChjb25zdCBuZXQgb2YgdGhpcy5uZXRzKSBuZXQuc3ByaXRlLmRlc3Ryb3koKTtcbiAgICBmb3IgKGNvbnN0IGMgb2YgdGhpcy5jYWxsb3V0cykgYy50ZXh0LmRlc3Ryb3koKTtcblxuICAgIHRoaXMudGlzc3VlQ2VsbHMgPSBbXTtcbiAgICB0aGlzLmRlcG90cyA9IFtdO1xuICAgIHRoaXMubmV1dHJvcGhpbHMgPSBbXTtcbiAgICB0aGlzLnBhdGhvZ2VucyA9IFtdO1xuICAgIHRoaXMucHJvamVjdGlsZXMgPSBbXTtcbiAgICB0aGlzLm5ldHMgPSBbXTtcbiAgICB0aGlzLnBsdW1lcyA9IFtdO1xuICAgIHRoaXMucmluZ3MgPSBbXTtcbiAgICB0aGlzLnBhcnRpY2xlcyA9IFtdO1xuICAgIHRoaXMuY2FsbG91dHMgPSBbXTtcbiAgICB0aGlzLnBlbmRpbmdTcGF3bnMgPSBbXTtcbiAgICB0aGlzLm5leHRFbnRpdHlJZCA9IDE7XG5cbiAgICAvLyBDcmVhdGUgMiBSZXN0aW5nIERlcG90c1xuICAgIGZvciAoY29uc3QgcG9zIG9mIERFUE9UX1BPU0lUSU9OUykge1xuICAgICAgY29uc3Qgc3ByaXRlID0gdGhpcy5hZGQuaW1hZ2UocG9zLngsIHBvcy55LCAncmVzdGluZ19kZXBvdCcpO1xuICAgICAgc3ByaXRlLnNldFNjYWxlKDAuNDYpLnNldERlcHRoKDgpLnNldEFscGhhKDAuOTIpO1xuICAgICAgY29uc3QgbGFiZWwgPSB0aGlzLmFkZC50ZXh0KHBvcy54LCBwb3MueSArIDY4LCAnUkVTVCBERVBPVCcsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ0NoYWtyYVBldGNoLCBzYW5zLXNlcmlmJyxcbiAgICAgICAgZm9udFNpemU6ICcxMnB4JyxcbiAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICAgIGNvbG9yOiAnIzVlZWFkNCcsXG4gICAgICAgIHN0cm9rZTogJyMwNDBhMTQnLFxuICAgICAgICBzdHJva2VUaGlja25lc3M6IDMsXG4gICAgICB9KTtcbiAgICAgIGxhYmVsLnNldE9yaWdpbigwLjUsIDAuNSkuc2V0RGVwdGgoOSkuc2V0QWxwaGEoMC44NSk7XG4gICAgICB0aGlzLmRlcG90cy5wdXNoKHsgeDogcG9zLngsIHk6IHBvcy55LCBzcHJpdGUsIGxhYmVsLCBvY2N1cGFudHM6IDAgfSk7XG4gICAgfVxuXG4gICAgLy8gQ3JlYXRlIDEyIEhlYWx0aHkgVGlzc3VlIENlbGxzXG4gICAgVElTU1VFX0xBWU9VVC5mb3JFYWNoKChwb3MsIGlkeCkgPT4ge1xuICAgICAgY29uc3Qgc3ByaXRlID0gdGhpcy5hZGQuaW1hZ2UocG9zLngsIHBvcy55LCAndGlzc3VlX2NlbGwnKTtcbiAgICAgIHNwcml0ZS5zZXRTY2FsZSgwLjM1KS5zZXREZXB0aCgxMCk7XG4gICAgICB0aGlzLnRpc3N1ZUNlbGxzLnB1c2goe1xuICAgICAgICBpZDogaWR4ICsgMSxcbiAgICAgICAgeDogcG9zLngsXG4gICAgICAgIHk6IHBvcy55LFxuICAgICAgICBocDogMTAwLFxuICAgICAgICBtYXhIcDogMTAwLFxuICAgICAgICBhbGl2ZTogdHJ1ZSxcbiAgICAgICAgc2NvcmNoRmxhc2g6IDAsXG4gICAgICAgIHBoYXNlOiBpZHggKiAwLjY1LFxuICAgICAgICBzcHJpdGUsXG4gICAgICB9KTtcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgYmVnaW5XYXZlKGlkeDogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy53YXZlSW5kZXggPSBpZHg7XG4gICAgY29uc3QgZGVmID0gV0FWRVNbaWR4XTtcbiAgICB0aGlzLnBlbmRpbmdTcGF3bnMgPSBkZWYuc3Bhd25zLm1hcCgocykgPT4gKHtcbiAgICAgIGtpbmQ6IHMua2luZCxcbiAgICAgIHJlbWFpbmluZzogcy5jb3VudCxcbiAgICAgIHRpbWVyOiBzLmRlbGF5LFxuICAgICAgaW50ZXJ2YWw6IHMuaW50ZXJ2YWwsXG4gICAgfSkpO1xuICAgIHBsYXlTZngoJ2V2ZW50JywgeyB2b2x1bWU6IDAuNTUsIHJhdGU6IDAuOTUgfSk7XG4gICAgdGhpcy5hZGRDYWxsb3V0KEFSRU5BX1cgLyAyLCAxMjUsIGBXQVZFICR7ZGVmLndhdmV9OiAke2RlZi50aXRsZS50b1VwcGVyQ2FzZSgpfWAsICcjMzhlOGZmJyk7XG4gIH1cblxuICBwcml2YXRlIHNwYXduTmV1dHJvcGhpbCh4OiBudW1iZXIsIHk6IG51bWJlciwgcGxheUF1ZGlvOiBib29sZWFuKTogTmV1dHJvcGhpbFVuaXQge1xuICAgIGNvbnN0IHNwcml0ZSA9IHRoaXMuYWRkLmltYWdlKHgsIHksICduZXV0cm9waGlsJyk7XG4gICAgc3ByaXRlLnNldFNjYWxlKDAuMjQpLnNldERlcHRoKDIyKTtcbiAgICBjb25zdCB1bml0OiBOZXV0cm9waGlsVW5pdCA9IHtcbiAgICAgIGlkOiB0aGlzLm5leHRFbnRpdHlJZCsrLFxuICAgICAgeCxcbiAgICAgIHksXG4gICAgICB0YXJnZXRYOiB4LFxuICAgICAgdGFyZ2V0WTogeSxcbiAgICAgIGZpcmVDZDogMC4yLFxuICAgICAgaGVhdDogMCxcbiAgICAgIHJlc3Rpbmc6IGZhbHNlLFxuICAgICAgc3ByaXRlLFxuICAgIH07XG4gICAgdGhpcy5uZXV0cm9waGlscy5wdXNoKHVuaXQpO1xuICAgIHRoaXMuc3Bhd25QdWxzZVJpbmcoeCwgeSwgNTIsIDB4MzhlOGZmLCAyLjUsIDAuNCk7XG4gICAgaWYgKHBsYXlBdWRpbykge1xuICAgICAgcGxheVNmeCgnZGVwbG95JywgeyB2b2x1bWU6IDAuNiB9KTtcbiAgICB9XG4gICAgcmV0dXJuIHVuaXQ7XG4gIH1cblxuICBwcml2YXRlIGRldG9uYXRlTmV1dHJvcGhpbCh1bml0OiBOZXV0cm9waGlsVW5pdCk6IHZvaWQge1xuICAgIGNvbnN0IGlkeCA9IHRoaXMubmV1dHJvcGhpbHMuaW5kZXhPZih1bml0KTtcbiAgICBpZiAoaWR4ID09PSAtMSkgcmV0dXJuO1xuXG4gICAgY29uc3QgeyB4LCB5IH0gPSB1bml0O1xuICAgIHVuaXQuc3ByaXRlLmRlc3Ryb3koKTtcbiAgICB0aGlzLm5ldXRyb3BoaWxzLnNwbGljZShpZHgsIDEpO1xuICAgIGlmICh0aGlzLnNlbGVjdGVkVW5pdElkID09PSB1bml0LmlkKSB7XG4gICAgICB0aGlzLnNlbGVjdGVkVW5pdElkID0gdGhpcy5uZXV0cm9waGlsc1swXT8uaWQgPz8gbnVsbDtcbiAgICB9XG5cbiAgICAvLyBTcGF3biBnbG93aW5nIG5lb24tZ29sZCBETkEgTkVUIHRyYXBcbiAgICBjb25zdCBzcHJpdGUgPSB0aGlzLmFkZC5pbWFnZSh4LCB5LCAnbmV0X3RyYXAnKTtcbiAgICBzcHJpdGUuc2V0U2NhbGUoMC4wNSkuc2V0RGVwdGgoMTQpLnNldEFscGhhKDAuOTUpO1xuICAgIHRoaXMudHdlZW5zLmFkZCh7XG4gICAgICB0YXJnZXRzOiBzcHJpdGUsXG4gICAgICBzY2FsZTogKE5FVF9SQURJVVMgKiAyLjE4KSAvIDUxMixcbiAgICAgIGR1cmF0aW9uOiAyNDAsXG4gICAgICBlYXNlOiAnQmFjay5lYXNlT3V0JyxcbiAgICB9KTtcblxuICAgIHRoaXMubmV0cy5wdXNoKHtcbiAgICAgIHgsXG4gICAgICB5LFxuICAgICAgcmFkaXVzOiBORVRfUkFESVVTLFxuICAgICAgbGlmZTogTkVUX0RVUkFUSU9OLFxuICAgICAgbWF4TGlmZTogTkVUX0RVUkFUSU9OLFxuICAgICAgc3ByaXRlLFxuICAgIH0pO1xuXG4gICAgcGxheVNmeCgnbmV0JywgeyB2b2x1bWU6IDAuODUgfSk7XG4gICAgdGhpcy5jYW1lcmFzLm1haW4uc2hha2UoMTUwLCAwLjAwNDUpO1xuICAgIHRoaXMuc3Bhd25QdWxzZVJpbmcoeCwgeSwgTkVUX1JBRElVUyAqIDEuMTUsIDB4ZmZkNDQ3LCA0LCAwLjU1KTtcbiAgICB0aGlzLnNwYXduQnVyc3RQYXJ0aWNsZXMoeCwgeSwgMHhmZmQ0NDcsIDIyLCAxNjApO1xuICAgIHRoaXMuYWRkQ2FsbG91dCh4LCB5IC0gMzgsICdETkEgTkVUIFRSQVAhJywgJyNmZmQ0NDcnKTtcblxuICAgIC8vIENvbGxhdGVyYWwgSW5mbGFtbWF0aW9uICYgVGlzc3VlIFNjb3JjaCBjaGVja1xuICAgIGxldCBpbmZsYW1HYWluID0gTkVUX0JBU0VfSU5GTEFNTUFUSU9OO1xuICAgIGxldCBzY29yY2hlZENvdW50ID0gMDtcblxuICAgIGZvciAoY29uc3QgY2VsbCBvZiB0aGlzLnRpc3N1ZUNlbGxzKSB7XG4gICAgICBpZiAoIWNlbGwuYWxpdmUpIGNvbnRpbnVlO1xuICAgICAgY29uc3QgZGlzdCA9IFBoYXNlci5NYXRoLkRpc3RhbmNlLkJldHdlZW4oeCwgeSwgY2VsbC54LCBjZWxsLnkpO1xuICAgICAgaWYgKGRpc3QgPD0gTkVUX1NDT1JDSF9SQURJVVMpIHtcbiAgICAgICAgc2NvcmNoZWRDb3VudCsrO1xuICAgICAgICBjZWxsLmhwID0gTWF0aC5tYXgoMCwgY2VsbC5ocCAtIE5FVF9USVNTVUVfU0NPUkNIX0RNRyk7XG4gICAgICAgIGNlbGwuc2NvcmNoRmxhc2ggPSAxLjA7XG4gICAgICAgIGluZmxhbUdhaW4gKz0gTkVUX1RJU1NVRV9TQ09SQ0hfSU5GTEFNO1xuICAgICAgICB0aGlzLnNwYXduUHVsc2VSaW5nKGNlbGwueCwgY2VsbC55LCA3NCwgMHhmZjNiNWMsIDMuNSwgMC43NSk7XG4gICAgICAgIHRoaXMuc3Bhd25CdXJzdFBhcnRpY2xlcyhjZWxsLngsIGNlbGwueSwgMHhmZjNiNWMsIDgsIDkwKTtcbiAgICAgICAgaWYgKGNlbGwuaHAgPD0gMCkge1xuICAgICAgICAgIHRoaXMua2lsbFRpc3N1ZUNlbGwoY2VsbCk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG5cbiAgICB0aGlzLmFkZEluZmxhbW1hdGlvbihpbmZsYW1HYWluKTtcbiAgICBpZiAoc2NvcmNoZWRDb3VudCA+IDApIHtcbiAgICAgIHRoaXMuYWRkQ2FsbG91dChcbiAgICAgICAgeCxcbiAgICAgICAgeSArIDMyLFxuICAgICAgICBgU0NPUkNIRUQgJHtzY29yY2hlZENvdW50fSBUSVNTVUUhICske01hdGgucm91bmQoaW5mbGFtR2Fpbil9JSBJTkZMQU1gLFxuICAgICAgICAnI2ZmNGQ2ZCdcbiAgICAgICk7XG4gICAgICB0aGlzLnNwYXduUHVsc2VSaW5nKHgsIHksIE5FVF9TQ09SQ0hfUkFESVVTLCAweGZmM2I1YywgMywgMC44KTtcbiAgICB9XG5cbiAgICAvLyBJbW1lZGlhdGUgc2hvY2t3YXZlIGRhbWFnZSB0byBwYXRob2dlbnMgaW5zaWRlIE5FVCByYWRpdXNcbiAgICBmb3IgKGxldCBpID0gdGhpcy5wYXRob2dlbnMubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IHAgPSB0aGlzLnBhdGhvZ2Vuc1tpXTtcbiAgICAgIGlmIChQaGFzZXIuTWF0aC5EaXN0YW5jZS5CZXR3ZWVuKHgsIHksIHAueCwgcC55KSA8PSBORVRfUkFESVVTKSB7XG4gICAgICAgIHRoaXMuZGFtYWdlUGF0aG9nZW4ocCwgMjQsIHRydWUpO1xuICAgICAgfVxuICAgIH1cblxuICAgIHRoaXMuc3luY0h1ZCgpO1xuICB9XG5cbiAgcHJpdmF0ZSBzcGF3blBhdGhvZ2VuKGtpbmQ6IFBhdGhvZ2VuS2luZCwgY3VzdG9tWD86IG51bWJlciwgY3VzdG9tWT86IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGNmZyA9IFBBVEhPR0VOX0NPTkZJR1Nba2luZF07XG4gICAgbGV0IHggPSBjdXN0b21YO1xuICAgIGxldCB5ID0gY3VzdG9tWTtcbiAgICBpZiAoeCA9PT0gdW5kZWZpbmVkIHx8IHkgPT09IHVuZGVmaW5lZCkge1xuICAgICAgLy8gU3Bhd24gZnJvbSByaWdodCBjYXBpbGxhcnkgZWRnZSBvciB0b3AvYm90dG9tIHJpZ2h0IGZsYW5rc1xuICAgICAgY29uc3Qgcm9sbCA9IE1hdGgucmFuZG9tKCk7XG4gICAgICBpZiAocm9sbCA8IDAuNjgpIHtcbiAgICAgICAgeCA9IEFSRU5BX1cgKyAyNjtcbiAgICAgICAgeSA9IDExMCArIE1hdGgucmFuZG9tKCkgKiAoQVJFTkFfSCAtIDIyMCk7XG4gICAgICB9IGVsc2UgaWYgKHJvbGwgPCAwLjg0KSB7XG4gICAgICAgIHggPSBBUkVOQV9XICogMC42MiArIE1hdGgucmFuZG9tKCkgKiAoQVJFTkFfVyAqIDAuMzQpO1xuICAgICAgICB5ID0gLTI0O1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgeCA9IEFSRU5BX1cgKiAwLjYyICsgTWF0aC5yYW5kb20oKSAqIChBUkVOQV9XICogMC4zNCk7XG4gICAgICAgIHkgPSBBUkVOQV9IICsgMjQ7XG4gICAgICB9XG4gICAgfVxuXG4gICAgY29uc3Qgc3ByaXRlID0gdGhpcy5hZGQuaW1hZ2UoeCwgeSwgY2ZnLnRleHR1cmUpO1xuICAgIHNwcml0ZS5zZXRTY2FsZShjZmcuc2NhbGUpLnNldERlcHRoKDE4KTtcbiAgICB0aGlzLnBhdGhvZ2Vucy5wdXNoKHtcbiAgICAgIGlkOiB0aGlzLm5leHRFbnRpdHlJZCsrLFxuICAgICAga2luZCxcbiAgICAgIHgsXG4gICAgICB5LFxuICAgICAgaHA6IGNmZy5ocCxcbiAgICAgIG1heEhwOiBjZmcuaHAsXG4gICAgICBzcGVlZDogY2ZnLnNwZWVkLFxuICAgICAgcmFkaXVzOiBjZmcucmFkaXVzLFxuICAgICAgdGlzc3VlRHBzOiBjZmcudGlzc3VlRHBzLFxuICAgICAgc2NvcmU6IGNmZy5zY29yZSxcbiAgICAgIGF0cFJld2FyZDogY2ZnLmF0cFJld2FyZCxcbiAgICAgIHNsb3dlZDogZmFsc2UsXG4gICAgICBoaXRGbGFzaDogMCxcbiAgICAgIHBsdW1lVGltZXI6IDIuOCxcbiAgICAgIHNwcml0ZSxcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgZGFtYWdlUGF0aG9nZW4ocDogUGF0aG9nZW5FbnRpdHksIGRtZzogbnVtYmVyLCBpbnNpZGVOZXQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICBwLmhwIC09IGRtZztcbiAgICBwLmhpdEZsYXNoID0gMC4xMTtcbiAgICBpZiAocC5ocCA8PSAwKSB7XG4gICAgICB0aGlzLmtpbGxQYXRob2dlbihwLCBpbnNpZGVOZXQpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUga2lsbFBhdGhvZ2VuKHA6IFBhdGhvZ2VuRW50aXR5LCBpbnNpZGVOZXQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICBjb25zdCBpZHggPSB0aGlzLnBhdGhvZ2Vucy5pbmRleE9mKHApO1xuICAgIGlmIChpZHggPT09IC0xKSByZXR1cm47XG5cbiAgICBjb25zdCB7IHgsIHksIGtpbmQsIHNjb3JlLCBhdHBSZXdhcmQgfSA9IHA7XG4gICAgcC5zcHJpdGUuZGVzdHJveSgpO1xuICAgIHRoaXMucGF0aG9nZW5zLnNwbGljZShpZHgsIDEpO1xuXG4gICAgdGhpcy5raWxscysrO1xuICAgIHRoaXMuc2NvcmUgKz0gc2NvcmU7XG4gICAgdGhpcy5hdHAgPSBNYXRoLm1pbihNQVhfQVRQLCB0aGlzLmF0cCArIGF0cFJld2FyZCk7XG5cbiAgICBpZiAoa2luZCA9PT0gJ3Nwb3JlJykge1xuICAgICAgcGxheVNmeCgnc3BvcmUnLCB7IHZvbHVtZTogMC42NSB9KTtcbiAgICAgIHRoaXMuc3Bhd25CdXJzdFBhcnRpY2xlcyh4LCB5LCAweGZmOWYyZSwgMTQsIDEzMCk7XG4gICAgICAvLyBTcG9yZS1idXJzdGluZyBwYXRob2dlbiByZWxlYXNlcyBtaW5pLXNwb3JlcyBvbiBkZWF0aCAoTkVUIHN1cHByZXNzZXMgaGFsZiEpXG4gICAgICBjb25zdCBzcG9yZUNvdW50ID0gaW5zaWRlTmV0ID8gMSA6IDM7XG4gICAgICBmb3IgKGxldCBpID0gMDsgaSA8IHNwb3JlQ291bnQ7IGkrKykge1xuICAgICAgICBjb25zdCBhbmcgPSAoTWF0aC5QSSAqIDIgKiBpKSAvIHNwb3JlQ291bnQgKyBNYXRoLnJhbmRvbSgpICogMC41O1xuICAgICAgICB0aGlzLnNwYXduUGF0aG9nZW4oJ21pbmlfc3BvcmUnLCB4ICsgTWF0aC5jb3MoYW5nKSAqIDE4LCB5ICsgTWF0aC5zaW4oYW5nKSAqIDE4KTtcbiAgICAgIH1cbiAgICAgIGlmIChpbnNpZGVOZXQpIHtcbiAgICAgICAgdGhpcy5hZGRDYWxsb3V0KHgsIHkgLSAyMiwgJ1NQT1JFUyBTVVBQUkVTU0VEJywgJyNmZmQ0NDcnKTtcbiAgICAgIH1cbiAgICB9IGVsc2UgaWYgKGtpbmQgPT09ICduZWNyb3RpYycpIHtcbiAgICAgIHBsYXlTZngoJ3BvcCcsIHsgdm9sdW1lOiAwLjYsIHJhdGU6IDAuNzIgfSk7XG4gICAgICB0aGlzLnNwYXduQnVyc3RQYXJ0aWNsZXMoeCwgeSwgMHg3NmZmMDMsIDE2LCAxMjApO1xuICAgICAgLy8gUmVsZWFzZXMgYSB0b3hpYyBuZWNyb3RpYyBwbHVtZSB1bmxlc3MgbmV1dHJhbGl6ZWQgaW5zaWRlIGEgTkVUXG4gICAgICBpZiAoIWluc2lkZU5ldCkge1xuICAgICAgICB0aGlzLnNwYXduTmVjcm90aWNQbHVtZSh4LCB5LCA2OCwgNy4wKTtcbiAgICAgICAgdGhpcy5hZGRDYWxsb3V0KHgsIHkgLSAyMiwgJ1RPWElDIFBMVU1FIScsICcjODRmZjRhJyk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLmFkZENhbGxvdXQoeCwgeSAtIDIyLCAnUExVTUUgQ09OVEFJTkVEJywgJyNmZmQ0NDcnKTtcbiAgICAgIH1cbiAgICB9IGVsc2Uge1xuICAgICAgcGxheVNmeCgncG9wJywgeyB2b2x1bWU6IDAuNDgsIGppdHRlcjogMC4xNSB9KTtcbiAgICAgIHRoaXMuc3Bhd25CdXJzdFBhcnRpY2xlcyh4LCB5LCAweGZmNDc2ZiwgOCwgOTUpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgc3Bhd25OZWNyb3RpY1BsdW1lKHg6IG51bWJlciwgeTogbnVtYmVyLCByYWRpdXM6IG51bWJlciwgZHVyYXRpb246IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMucGx1bWVzLnB1c2goe1xuICAgICAgeCxcbiAgICAgIHksXG4gICAgICByYWRpdXMsXG4gICAgICBsaWZlOiBkdXJhdGlvbixcbiAgICAgIG1heExpZmU6IGR1cmF0aW9uLFxuICAgIH0pO1xuICAgIHRoaXMuc3Bhd25QdWxzZVJpbmcoeCwgeSwgcmFkaXVzLCAweDg0ZmY0YSwgMi41LCAwLjUpO1xuICB9XG5cbiAgcHJpdmF0ZSBraWxsVGlzc3VlQ2VsbChjZWxsOiBUaXNzdWVDZWxsKTogdm9pZCB7XG4gICAgaWYgKCFjZWxsLmFsaXZlKSByZXR1cm47XG4gICAgY2VsbC5hbGl2ZSA9IGZhbHNlO1xuICAgIGNlbGwuaHAgPSAwO1xuICAgIGNlbGwuc3ByaXRlLnNldFRpbnQoMHgyODM1NDYpLnNldEFscGhhKDAuMzgpO1xuICAgIHRoaXMuc3Bhd25QdWxzZVJpbmcoY2VsbC54LCBjZWxsLnksIDcwLCAweGZmM2I1YywgMy41LCAwLjcpO1xuICAgIHRoaXMuc3Bhd25CdXJzdFBhcnRpY2xlcyhjZWxsLngsIGNlbGwueSwgMHhmZjNiNWMsIDE0LCAxMTApO1xuICAgIHRoaXMuYWRkQ2FsbG91dChjZWxsLngsIGNlbGwueSAtIDI2LCAnQ0VMTCBMT1NUIScsICcjZmYzYjVjJyk7XG4gICAgcGxheVNmeCgnd2FybicsIHsgdm9sdW1lOiAwLjYgfSk7XG4gIH1cblxuICBwcml2YXRlIGFkZEluZmxhbW1hdGlvbihhbW91bnQ6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMuaW5mbGFtbWF0aW9uID0gUGhhc2VyLk1hdGguQ2xhbXAodGhpcy5pbmZsYW1tYXRpb24gKyBhbW91bnQsIDAsIDEwMCk7XG4gIH1cblxuICBwcml2YXRlIHRyaWdnZXJTdGFnZUV2ZW50KCk6IHZvaWQge1xuICAgIGNvbnN0IG9yZGVyOiBTdGFnZUV2ZW50S2luZFtdID0gWydjYXBpbGxhcnlfYnVyc3QnLCAnb3h5Z2VuX2Ryb3AnLCAnbnV0cmllbnRfZmx1c2gnXTtcbiAgICBjb25zdCBraW5kID0gb3JkZXJbdGhpcy5ldmVudEN5Y2xlSW5kZXggJSBvcmRlci5sZW5ndGhdO1xuICAgIHRoaXMuZXZlbnRDeWNsZUluZGV4Kys7XG5cbiAgICBwbGF5U2Z4KCdldmVudCcsIHsgdm9sdW1lOiAwLjcyIH0pO1xuXG4gICAgaWYgKGtpbmQgPT09ICdjYXBpbGxhcnlfYnVyc3QnKSB7XG4gICAgICB0aGlzLmFjdGl2ZUV2ZW50ID0ge1xuICAgICAgICBraW5kLFxuICAgICAgICBsYWJlbDogJ0NBUElMTEFSWSBCVVJTVCcsXG4gICAgICAgIGRlc2NyaXB0aW9uOiAnKzEgRnJlZSBOZXV0cm9waGlsICYgKzI1IEFUUCBGbHVzaCcsXG4gICAgICAgIHJlbWFpbmluZzogNy4wLFxuICAgICAgICBkdXJhdGlvbjogNy4wLFxuICAgICAgfTtcbiAgICAgIHRoaXMuYXRwID0gTWF0aC5taW4oTUFYX0FUUCwgdGhpcy5hdHAgKyAyNSk7XG4gICAgICB0aGlzLmFkZEluZmxhbW1hdGlvbigtNSk7XG4gICAgICBpZiAodGhpcy5uZXV0cm9waGlscy5sZW5ndGggPCBNQVhfTkVVVFJPUEhJTFMpIHtcbiAgICAgICAgdGhpcy5zcGF3bk5ldXRyb3BoaWwoMTY1LCAzNjAgKyAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiA4MCwgdHJ1ZSk7XG4gICAgICB9XG4gICAgICB0aGlzLmFkZENhbGxvdXQoQVJFTkFfVyAvIDIsIDE0NSwgJ0NBUElMTEFSWSBCVVJTVCEgUkVJTkZPUkNFTUVOVCBERVBMT1lFRCcsICcjNWVlYWQ0Jyk7XG4gICAgfSBlbHNlIGlmIChraW5kID09PSAnb3h5Z2VuX2Ryb3AnKSB7XG4gICAgICB0aGlzLmFjdGl2ZUV2ZW50ID0ge1xuICAgICAgICBraW5kLFxuICAgICAgICBsYWJlbDogJ09YWUdFTiBEUk9QJyxcbiAgICAgICAgZGVzY3JpcHRpb246ICdIeXBveGlhOiAtNDUlIEFUUCAmIENvb2xpbmcgUmF0ZScsXG4gICAgICAgIHJlbWFpbmluZzogMTAuMCxcbiAgICAgICAgZHVyYXRpb246IDEwLjAsXG4gICAgICB9O1xuICAgICAgdGhpcy5hZGRDYWxsb3V0KEFSRU5BX1cgLyAyLCAxNDUsICdPWFlHRU4gRFJPUCEgUkVDT1ZFUlkgU0xPV0VEJywgJyNhNWI0ZmMnKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5hY3RpdmVFdmVudCA9IHtcbiAgICAgICAga2luZCxcbiAgICAgICAgbGFiZWw6ICdOVVRSSUVOVCBGTFVTSCcsXG4gICAgICAgIGRlc2NyaXB0aW9uOiAnQmFjdGVyaWEgKzM1JSBTcGVlZCBcdTIwMTQgVXNlIE5FVCBUcmFwcyEnLFxuICAgICAgICByZW1haW5pbmc6IDEwLjAsXG4gICAgICAgIGR1cmF0aW9uOiAxMC4wLFxuICAgICAgfTtcbiAgICAgIHRoaXMuYWRkQ2FsbG91dChBUkVOQV9XIC8gMiwgMTQ1LCAnTlVUUklFTlQgRkxVU0ghIEJBQ1RFUklBIFNVUkdJTkcnLCAnI2ZmNmI4NScpO1xuICAgIH1cbiAgfVxuXG4gIHVwZGF0ZShfdGltZTogbnVtYmVyLCBkZWx0YTogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgZHQgPSBNYXRoLm1pbihkZWx0YSAvIDEwMDAsIDAuMDUpO1xuICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnKSB7XG4gICAgICB0aGlzLnN0ZXBTaW11bGF0aW9uKGR0KTtcbiAgICB9IGVsc2UgaWYgKHRoaXMuc2NyZWVuID09PSAndGl0bGUnKSB7XG4gICAgICB0aGlzLnN0ZXBBbWJpZW50VGl0bGUoZHQpO1xuICAgIH1cbiAgICB0aGlzLnJlbmRlclByb2NlZHVyYWxMYXllcnMoKTtcbiAgfVxuXG4gIHByaXZhdGUgc3RlcEFtYmllbnRUaXRsZShkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5zaW1UaW1lICs9IGR0O1xuICAgIHRoaXMuYmdUaWxlLnRpbGVQb3NpdGlvblggKz0gZHQgKiA4O1xuICAgIGZvciAoY29uc3QgY2VsbCBvZiB0aGlzLnRpc3N1ZUNlbGxzKSB7XG4gICAgICBjb25zdCBwdWxzZSA9IDEgKyBNYXRoLnNpbih0aGlzLnNpbVRpbWUgKiAyLjEgKyBjZWxsLnBoYXNlKSAqIDAuMDI1O1xuICAgICAgY2VsbC5zcHJpdGUuc2V0U2NhbGUoMC4zNSAqIHB1bHNlKTtcbiAgICB9XG4gICAgZm9yIChjb25zdCBkIG9mIHRoaXMuZGVwb3RzKSB7XG4gICAgICBkLnNwcml0ZS5yb3RhdGlvbiArPSBkdCAqIDAuMjU7XG4gICAgfVxuICAgIGZvciAoY29uc3QgbiBvZiB0aGlzLm5ldXRyb3BoaWxzKSB7XG4gICAgICBuLnNwcml0ZS5yb3RhdGlvbiA9IE1hdGguc2luKHRoaXMuc2ltVGltZSAqIDEuMiArIG4uaWQpICogMC4yO1xuICAgIH1cbiAgICB0aGlzLnVwZGF0ZUFtYmllbnRTcGVja3MoZHQpO1xuICB9XG5cbiAgcHVibGljIHN0ZXBTaW11bGF0aW9uKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuXG4gICAgdGhpcy5zaW1UaW1lICs9IGR0O1xuICAgIHRoaXMuYmdUaWxlLnRpbGVQb3NpdGlvblggKz0gZHQgKiAxMTtcbiAgICB0aGlzLnVwZGF0ZUFtYmllbnRTcGVja3MoZHQpO1xuXG4gICAgLy8gMS4gVGltZXJzOiBPdmVyY2xvY2sgJiBTdGFnZSBFdmVudHNcbiAgICBpZiAodGhpcy5vdmVyY2xvY2tSZW1haW5pbmcgPiAwKSB7XG4gICAgICB0aGlzLm92ZXJjbG9ja1JlbWFpbmluZyA9IE1hdGgubWF4KDAsIHRoaXMub3ZlcmNsb2NrUmVtYWluaW5nIC0gZHQpO1xuICAgICAgdGhpcy5hZGRJbmZsYW1tYXRpb24oT1ZFUkNMT0NLX0lORkxBTU1BVElPTl9QRVJfU0VDICogZHQpO1xuICAgIH1cbiAgICBpZiAodGhpcy5vdmVyY2xvY2tDb29sZG93biA+IDApIHtcbiAgICAgIHRoaXMub3ZlcmNsb2NrQ29vbGRvd24gPSBNYXRoLm1heCgwLCB0aGlzLm92ZXJjbG9ja0Nvb2xkb3duIC0gZHQpO1xuICAgIH1cblxuICAgIGlmICh0aGlzLmFjdGl2ZUV2ZW50KSB7XG4gICAgICB0aGlzLmFjdGl2ZUV2ZW50LnJlbWFpbmluZyAtPSBkdDtcbiAgICAgIGlmICh0aGlzLmFjdGl2ZUV2ZW50LnJlbWFpbmluZyA8PSAwKSB7XG4gICAgICAgIHRoaXMuYWN0aXZlRXZlbnQgPSBudWxsO1xuICAgICAgfVxuICAgIH0gZWxzZSBpZiAodGhpcy53YXZlSW5kZXggPj0gMSkge1xuICAgICAgdGhpcy5uZXh0RXZlbnRUaW1lciAtPSBkdDtcbiAgICAgIGlmICh0aGlzLm5leHRFdmVudFRpbWVyIDw9IDApIHtcbiAgICAgICAgdGhpcy50cmlnZ2VyU3RhZ2VFdmVudCgpO1xuICAgICAgICB0aGlzLm5leHRFdmVudFRpbWVyID0gMTkgKyBNYXRoLnJhbmRvbSgpICogNTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICBjb25zdCBveHlnZW5NdWx0ID0gdGhpcy5hY3RpdmVFdmVudD8ua2luZCA9PT0gJ294eWdlbl9kcm9wJyA/IDAuNTUgOiAxLjA7XG4gICAgY29uc3QgbnV0cmllbnRTcGVlZE11bHQgPSB0aGlzLmFjdGl2ZUV2ZW50Py5raW5kID09PSAnbnV0cmllbnRfZmx1c2gnID8gMS4zNSA6IDEuMDtcbiAgICBjb25zdCBudXRyaWVudFNwYXduTXVsdCA9IHRoaXMuYWN0aXZlRXZlbnQ/LmtpbmQgPT09ICdudXRyaWVudF9mbHVzaCcgPyAxLjI4IDogMS4wO1xuXG4gICAgLy8gMi4gQVRQIHBhc3NpdmUgcmVnZW5lcmF0aW9uXG4gICAgdGhpcy5hdHAgPSBNYXRoLm1pbihNQVhfQVRQLCB0aGlzLmF0cCArIEJBU0VfQVRQX1JFR0VOICogb3h5Z2VuTXVsdCAqIGR0KTtcblxuICAgIC8vIDMuIFdhdmUgc3Bhd25pbmdcbiAgICBpZiAodGhpcy53YXZlQnJlYWtUaW1lciA+IDApIHtcbiAgICAgIHRoaXMud2F2ZUJyZWFrVGltZXIgLT0gZHQ7XG4gICAgICBpZiAodGhpcy53YXZlQnJlYWtUaW1lciA8PSAwKSB7XG4gICAgICAgIHRoaXMuYmVnaW5XYXZlKHRoaXMud2F2ZUluZGV4ICsgMSk7XG4gICAgICB9XG4gICAgfSBlbHNlIHtcbiAgICAgIGxldCBhbnlQZW5kaW5nID0gZmFsc2U7XG4gICAgICBmb3IgKGNvbnN0IGdyb3VwIG9mIHRoaXMucGVuZGluZ1NwYXducykge1xuICAgICAgICBpZiAoZ3JvdXAucmVtYWluaW5nIDw9IDApIGNvbnRpbnVlO1xuICAgICAgICBhbnlQZW5kaW5nID0gdHJ1ZTtcbiAgICAgICAgZ3JvdXAudGltZXIgLT0gZHQgKiBudXRyaWVudFNwYXduTXVsdDtcbiAgICAgICAgaWYgKGdyb3VwLnRpbWVyIDw9IDApIHtcbiAgICAgICAgICB0aGlzLnNwYXduUGF0aG9nZW4oZ3JvdXAua2luZCk7XG4gICAgICAgICAgZ3JvdXAucmVtYWluaW5nLS07XG4gICAgICAgICAgZ3JvdXAudGltZXIgPSBncm91cC5pbnRlcnZhbDtcbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICBpZiAoIWFueVBlbmRpbmcgJiYgdGhpcy5wYXRob2dlbnMubGVuZ3RoID09PSAwKSB7XG4gICAgICAgIGlmICh0aGlzLndhdmVJbmRleCA+PSBXQVZFUy5sZW5ndGggLSAxKSB7XG4gICAgICAgICAgdGhpcy5maW5pc2hSdW4oJ3ZpY3RvcnknLCAnQWxsIDYgYmFjdGVyaWFsIHdhdmVzIG5ldXRyYWxpemVkIHdoaWxlIHByZXNlcnZpbmcgaG9zdCB0aXNzdWUgaW50ZWdyaXR5LicpO1xuICAgICAgICAgIHJldHVybjtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICB0aGlzLnNjb3JlICs9IDE1MCAqICh0aGlzLndhdmVJbmRleCArIDEpO1xuICAgICAgICAgIHRoaXMuYXRwID0gTWF0aC5taW4oTUFYX0FUUCwgdGhpcy5hdHAgKyAzMCk7XG4gICAgICAgICAgdGhpcy5hZGRJbmZsYW1tYXRpb24oLTEwKTtcbiAgICAgICAgICB0aGlzLndhdmVCcmVha1RpbWVyID0gMy44O1xuICAgICAgICAgIHRoaXMuYWRkQ2FsbG91dChBUkVOQV9XIC8gMiwgMTMwLCBgV0FWRSAke3RoaXMud2F2ZUluZGV4ICsgMX0gQ0xFQVJFRCEgKzMwIEFUUGAsICcjMmRkNGJmJyk7XG4gICAgICAgICAgcGxheVNmeCgnZXZlbnQnLCB7IHZvbHVtZTogMC42LCByYXRlOiAxLjIyIH0pO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gNC4gUmVzdGluZyBEZXBvdHMgJiBOZXV0cm9waGlsc1xuICAgIGZvciAoY29uc3QgZCBvZiB0aGlzLmRlcG90cykge1xuICAgICAgZC5zcHJpdGUucm90YXRpb24gKz0gZHQgKiAwLjM1O1xuICAgICAgZC5vY2N1cGFudHMgPSAwO1xuICAgIH1cblxuICAgIGxldCByZXN0aW5nQ291bnQgPSAwO1xuICAgIGNvbnN0IGZpcmVSYXRlTXVsdCA9IHRoaXMub3ZlcmNsb2NrUmVtYWluaW5nID4gMCA/IDIuMCA6IDEuMDtcbiAgICBjb25zdCBtb3ZlU3BlZWRNdWx0ID0gdGhpcy5vdmVyY2xvY2tSZW1haW5pbmcgPiAwID8gMS40NSA6IDEuMDtcblxuICAgIGZvciAoY29uc3QgdW5pdCBvZiB0aGlzLm5ldXRyb3BoaWxzKSB7XG4gICAgICAvLyBNb3ZlbWVudCB0b3dhcmQgdGFyZ2V0XG4gICAgICBjb25zdCBkeCA9IHVuaXQudGFyZ2V0WCAtIHVuaXQueDtcbiAgICAgIGNvbnN0IGR5ID0gdW5pdC50YXJnZXRZIC0gdW5pdC55O1xuICAgICAgY29uc3QgZGlzdCA9IE1hdGguaHlwb3QoZHgsIGR5KTtcbiAgICAgIGlmIChkaXN0ID4gNCkge1xuICAgICAgICBjb25zdCBzdGVwID0gTWF0aC5taW4oZGlzdCwgTkVVVFJPUEhJTF9TUEVFRCAqIG1vdmVTcGVlZE11bHQgKiBkdCk7XG4gICAgICAgIHVuaXQueCArPSAoZHggLyBkaXN0KSAqIHN0ZXA7XG4gICAgICAgIHVuaXQueSArPSAoZHkgLyBkaXN0KSAqIHN0ZXA7XG4gICAgICB9XG5cbiAgICAgIC8vIENoZWNrIGlmIGluc2lkZSBhIFJlc3RpbmcgRGVwb3RcbiAgICAgIHVuaXQucmVzdGluZyA9IGZhbHNlO1xuICAgICAgZm9yIChjb25zdCBkIG9mIHRoaXMuZGVwb3RzKSB7XG4gICAgICAgIGlmIChQaGFzZXIuTWF0aC5EaXN0YW5jZS5CZXR3ZWVuKHVuaXQueCwgdW5pdC55LCBkLngsIGQueSkgPD0gREVQT1RfUkFESVVTKSB7XG4gICAgICAgICAgdW5pdC5yZXN0aW5nID0gdHJ1ZTtcbiAgICAgICAgICBkLm9jY3VwYW50cysrO1xuICAgICAgICAgIHJlc3RpbmdDb3VudCsrO1xuICAgICAgICAgIGJyZWFrO1xuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIGlmICh1bml0LnJlc3RpbmcpIHtcbiAgICAgICAgdW5pdC5oZWF0ID0gTWF0aC5tYXgoMCwgdW5pdC5oZWF0IC0gNDIgKiBveHlnZW5NdWx0ICogZHQpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdW5pdC5oZWF0ID0gTWF0aC5tYXgoMCwgdW5pdC5oZWF0IC0gMTEgKiBveHlnZW5NdWx0ICogZHQpO1xuICAgICAgfVxuXG4gICAgICAvLyBBdXRvLXRhcmdldCBuZWFyZXN0IHBhdGhvZ2VuIGluIHJhbmdlXG4gICAgICB1bml0LmZpcmVDZCAtPSBkdCAqIGZpcmVSYXRlTXVsdDtcbiAgICAgIGNvbnN0IHRhcmdldCA9IHRoaXMuZmluZE5lYXJlc3RQYXRob2dlbih1bml0LngsIHVuaXQueSwgTkVVVFJPUEhJTF9SQU5HRSk7XG4gICAgICBpZiAodGFyZ2V0KSB7XG4gICAgICAgIGNvbnN0IGRlc2lyZWRBbmdsZSA9IE1hdGguYXRhbjIodGFyZ2V0LnkgLSB1bml0LnksIHRhcmdldC54IC0gdW5pdC54KTtcbiAgICAgICAgdW5pdC5zcHJpdGUucm90YXRpb24gPSBQaGFzZXIuTWF0aC5BbmdsZS5Sb3RhdGVUbyh1bml0LnNwcml0ZS5yb3RhdGlvbiwgZGVzaXJlZEFuZ2xlLCBkdCAqIDgpO1xuXG4gICAgICAgIGlmICh1bml0LmZpcmVDZCA8PSAwKSB7XG4gICAgICAgICAgdW5pdC5maXJlQ2QgPSBORVVUUk9QSElMX0ZJUkVfQ09PTERPV047XG4gICAgICAgICAgdGhpcy5maXJlQWNpZEJsYXN0KHVuaXQsIHRhcmdldCk7XG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgdW5pdC5zcHJpdGUuc2V0UG9zaXRpb24odW5pdC54LCB1bml0LnkpO1xuICAgICAgaWYgKHVuaXQuaGVhdCA+IDY1KSB7XG4gICAgICAgIHVuaXQuc3ByaXRlLnNldFRpbnQoMHhmZmI0YTIpO1xuICAgICAgfSBlbHNlIGlmICh0aGlzLm92ZXJjbG9ja1JlbWFpbmluZyA+IDApIHtcbiAgICAgICAgdW5pdC5zcHJpdGUuc2V0VGludCgweGZmZTA4YSk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB1bml0LnNwcml0ZS5jbGVhclRpbnQoKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyA1LiBDb2xsYXRlcmFsIEluZmxhbW1hdGlvbiBuYXR1cmFsIGRlY2F5ICsgZGVwb3QgdmVudGluZyArIGNyaXRpY2FsIHN0cmVzc1xuICAgIGNvbnN0IGluZmxhbURlY2F5ID0gKDEuMTUgKyByZXN0aW5nQ291bnQgKiAyLjYpICogb3h5Z2VuTXVsdDtcbiAgICB0aGlzLmFkZEluZmxhbW1hdGlvbigtaW5mbGFtRGVjYXkgKiBkdCk7XG5cbiAgICBpZiAodGhpcy5pbmZsYW1tYXRpb24gPj0gNjUpIHtcbiAgICAgIHRoaXMud2FyblNmeFRpbWVyIC09IGR0O1xuICAgICAgaWYgKHRoaXMud2FyblNmeFRpbWVyIDw9IDApIHtcbiAgICAgICAgcGxheVNmeCgnd2FybicsIHsgdm9sdW1lOiAwLjQ1IH0pO1xuICAgICAgICB0aGlzLndhcm5TZnhUaW1lciA9IDIuNjtcbiAgICAgIH1cbiAgICAgIC8vIEhpZ2ggaW5mbGFtbWF0aW9uIGNhdXNlcyBtaWxkIHRpc3N1ZSBzdHJlc3NcbiAgICAgIGNvbnN0IHN0cmVzc0RwcyA9ICgodGhpcy5pbmZsYW1tYXRpb24gLSA2NSkgLyAzNSkgKiAyLjI7XG4gICAgICBmb3IgKGNvbnN0IGNlbGwgb2YgdGhpcy50aXNzdWVDZWxscykge1xuICAgICAgICBpZiAoIWNlbGwuYWxpdmUpIGNvbnRpbnVlO1xuICAgICAgICBjZWxsLmhwID0gTWF0aC5tYXgoMCwgY2VsbC5ocCAtIHN0cmVzc0RwcyAqIGR0KTtcbiAgICAgICAgaWYgKGNlbGwuaHAgPD0gMCkgdGhpcy5raWxsVGlzc3VlQ2VsbChjZWxsKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyA2LiBBY2lkIFByb2plY3RpbGVzXG4gICAgZm9yIChsZXQgaSA9IHRoaXMucHJvamVjdGlsZXMubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IHByb2ogPSB0aGlzLnByb2plY3RpbGVzW2ldO1xuICAgICAgcHJvai54ICs9IHByb2oudnggKiBkdDtcbiAgICAgIHByb2oueSArPSBwcm9qLnZ5ICogZHQ7XG4gICAgICBwcm9qLmxpZmUgLT0gZHQ7XG5cbiAgICAgIGxldCBoaXQgPSBmYWxzZTtcbiAgICAgIGZvciAobGV0IGogPSB0aGlzLnBhdGhvZ2Vucy5sZW5ndGggLSAxOyBqID49IDA7IGotLSkge1xuICAgICAgICBjb25zdCBwID0gdGhpcy5wYXRob2dlbnNbal07XG4gICAgICAgIGlmIChQaGFzZXIuTWF0aC5EaXN0YW5jZS5CZXR3ZWVuKHByb2oueCwgcHJvai55LCBwLngsIHAueSkgPD0gcC5yYWRpdXMgKyA4KSB7XG4gICAgICAgICAgY29uc3QgaW5OZXQgPSB0aGlzLmlzUG9pbnRJbk5ldChwLngsIHAueSk7XG4gICAgICAgICAgdGhpcy5kYW1hZ2VQYXRob2dlbihwLCBwcm9qLmRtZywgaW5OZXQpO1xuICAgICAgICAgIHRoaXMuc3Bhd25CdXJzdFBhcnRpY2xlcyhwcm9qLngsIHByb2oueSwgMHgzOGU4ZmYsIDQsIDcwKTtcbiAgICAgICAgICBoaXQgPSB0cnVlO1xuICAgICAgICAgIGJyZWFrO1xuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIGlmIChoaXQgfHwgcHJvai5saWZlIDw9IDApIHtcbiAgICAgICAgdGhpcy5wcm9qZWN0aWxlcy5zcGxpY2UoaSwgMSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gNy4gRE5BIE5FVCBUcmFwc1xuICAgIGZvciAobGV0IGkgPSB0aGlzLm5ldHMubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IG5ldCA9IHRoaXMubmV0c1tpXTtcbiAgICAgIG5ldC5saWZlIC09IGR0O1xuICAgICAgbmV0LnNwcml0ZS5yb3RhdGlvbiArPSBkdCAqIDAuMTQ7XG4gICAgICBjb25zdCBmYWRlID0gbmV0LmxpZmUgPCAyLjAgPyBuZXQubGlmZSAvIDIuMCA6IDEuMDtcbiAgICAgIG5ldC5zcHJpdGUuc2V0QWxwaGEoMC44OCAqIGZhZGUpO1xuICAgICAgaWYgKG5ldC5saWZlIDw9IDApIHtcbiAgICAgICAgbmV0LnNwcml0ZS5kZXN0cm95KCk7XG4gICAgICAgIHRoaXMubmV0cy5zcGxpY2UoaSwgMSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gOC4gVG94aWMgTmVjcm90aWMgUGx1bWVzXG4gICAgZm9yIChsZXQgaSA9IHRoaXMucGx1bWVzLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCBwbCA9IHRoaXMucGx1bWVzW2ldO1xuICAgICAgcGwubGlmZSAtPSBkdDtcbiAgICAgIGZvciAoY29uc3QgY2VsbCBvZiB0aGlzLnRpc3N1ZUNlbGxzKSB7XG4gICAgICAgIGlmICghY2VsbC5hbGl2ZSkgY29udGludWU7XG4gICAgICAgIGlmIChQaGFzZXIuTWF0aC5EaXN0YW5jZS5CZXR3ZWVuKHBsLngsIHBsLnksIGNlbGwueCwgY2VsbC55KSA8PSBwbC5yYWRpdXMgKyAzMikge1xuICAgICAgICAgIGNlbGwuaHAgPSBNYXRoLm1heCgwLCBjZWxsLmhwIC0gNy41ICogZHQpO1xuICAgICAgICAgIGNlbGwuc2NvcmNoRmxhc2ggPSBNYXRoLm1heChjZWxsLnNjb3JjaEZsYXNoLCAwLjM1KTtcbiAgICAgICAgICBpZiAoY2VsbC5ocCA8PSAwKSB0aGlzLmtpbGxUaXNzdWVDZWxsKGNlbGwpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgICBpZiAocGwubGlmZSA8PSAwKSB7XG4gICAgICAgIHRoaXMucGx1bWVzLnNwbGljZShpLCAxKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyA5LiBQYXRob2dlbnMgQUksIE5FVCBFbnRhbmdsZW1lbnQgJiBUaXNzdWUgQXR0YWNrXG4gICAgZm9yIChsZXQgaSA9IHRoaXMucGF0aG9nZW5zLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCBwID0gdGhpcy5wYXRob2dlbnNbaV07XG4gICAgICBwLnNsb3dlZCA9IGZhbHNlO1xuXG4gICAgICAvLyBDaGVjayBORVQgdHJhcCBlbnRhbmdsZW1lbnRcbiAgICAgIGxldCBpbk5ldCA9IGZhbHNlO1xuICAgICAgZm9yIChjb25zdCBuZXQgb2YgdGhpcy5uZXRzKSB7XG4gICAgICAgIGlmIChQaGFzZXIuTWF0aC5EaXN0YW5jZS5CZXR3ZWVuKHAueCwgcC55LCBuZXQueCwgbmV0LnkpIDw9IG5ldC5yYWRpdXMpIHtcbiAgICAgICAgICBwLnNsb3dlZCA9IHRydWU7XG4gICAgICAgICAgaW5OZXQgPSB0cnVlO1xuICAgICAgICAgIGJyZWFrO1xuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIGlmIChpbk5ldCkge1xuICAgICAgICBwLmhwIC09IE5FVF9EUFMgKiBkdDtcbiAgICAgICAgaWYgKHAuaHAgPD0gMCkge1xuICAgICAgICAgIHRoaXMua2lsbFBhdGhvZ2VuKHAsIHRydWUpO1xuICAgICAgICAgIGNvbnRpbnVlO1xuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIC8vIE5lY3JvdGljIHBhdGhvZ2VuIGRyb3BzIG9jY2FzaW9uYWwgbWlub3IgdG94aWMgcGx1bWUgd2hpbGUgbWFyY2hpbmdcbiAgICAgIGlmIChwLmtpbmQgPT09ICduZWNyb3RpYycgJiYgIWluTmV0KSB7XG4gICAgICAgIHAucGx1bWVUaW1lciAtPSBkdDtcbiAgICAgICAgaWYgKHAucGx1bWVUaW1lciA8PSAwKSB7XG4gICAgICAgICAgcC5wbHVtZVRpbWVyID0gNC42O1xuICAgICAgICAgIHRoaXMuc3Bhd25OZWNyb3RpY1BsdW1lKHAueCwgcC55LCA0NCwgNC4wKTtcbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICAvLyBTZWVrIG5lYXJlc3QgbGl2aW5nIHRpc3N1ZSBjZWxsXG4gICAgICBjb25zdCB0YXJnZXRDZWxsID0gdGhpcy5maW5kTmVhcmVzdExpdmluZ1Rpc3N1ZShwLngsIHAueSk7XG4gICAgICBpZiAodGFyZ2V0Q2VsbCkge1xuICAgICAgICBjb25zdCBkeCA9IHRhcmdldENlbGwueCAtIHAueDtcbiAgICAgICAgY29uc3QgZHkgPSB0YXJnZXRDZWxsLnkgLSBwLnk7XG4gICAgICAgIGNvbnN0IGRpc3QgPSBNYXRoLmh5cG90KGR4LCBkeSk7XG4gICAgICAgIGNvbnN0IHNwZWVkID0gcC5zcGVlZCAqIG51dHJpZW50U3BlZWRNdWx0ICogKHAuc2xvd2VkID8gTkVUX1NMT1dfRkFDVE9SIDogMS4wKTtcblxuICAgICAgICBpZiAoZGlzdCA+IHAucmFkaXVzICsgMzQpIHtcbiAgICAgICAgICBwLnggKz0gKGR4IC8gZGlzdCkgKiBzcGVlZCAqIGR0O1xuICAgICAgICAgIHAueSArPSAoZHkgLyBkaXN0KSAqIHNwZWVkICogZHQ7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgLy8gQXR0YWNraW5nIHRpc3N1ZSBjZWxsXG4gICAgICAgICAgdGFyZ2V0Q2VsbC5ocCA9IE1hdGgubWF4KDAsIHRhcmdldENlbGwuaHAgLSBwLnRpc3N1ZURwcyAqIGR0KTtcbiAgICAgICAgICB0YXJnZXRDZWxsLnNjb3JjaEZsYXNoID0gTWF0aC5tYXgodGFyZ2V0Q2VsbC5zY29yY2hGbGFzaCwgMC40NSk7XG4gICAgICAgICAgaWYgKHRhcmdldENlbGwuaHAgPD0gMCkge1xuICAgICAgICAgICAgdGhpcy5raWxsVGlzc3VlQ2VsbCh0YXJnZXRDZWxsKTtcbiAgICAgICAgICB9XG4gICAgICAgIH1cblxuICAgICAgICAvLyBPcmllbnQgc3ByaXRlOiBzdGFuZGFyZCBiYWNpbGx1cyBmYWNlcyBMRUZUIGluIHRleHR1cmUgKGZsYWdlbGxhIG9uIHJpZ2h0KSwgc28gYWRkIE1hdGguUElcbiAgICAgICAgY29uc3QgbW92ZUFuZyA9IE1hdGguYXRhbjIoZHksIGR4KTtcbiAgICAgICAgaWYgKHAua2luZCA9PT0gJ3N0YW5kYXJkJykge1xuICAgICAgICAgIHAuc3ByaXRlLnJvdGF0aW9uID0gbW92ZUFuZyArIE1hdGguUEk7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgcC5zcHJpdGUucm90YXRpb24gKz0gZHQgKiAocC5zbG93ZWQgPyAwLjQgOiAxLjgpO1xuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIHAuc3ByaXRlLnNldFBvc2l0aW9uKHAueCwgcC55KTtcbiAgICAgIGlmIChwLmhpdEZsYXNoID4gMCkge1xuICAgICAgICBwLmhpdEZsYXNoIC09IGR0O1xuICAgICAgICBwLnNwcml0ZS5zZXRUaW50KDB4ZmZmZmZmKS5zZXRUaW50TW9kZShQaGFzZXIuVGludE1vZGVzLkZJTEwpO1xuICAgICAgfSBlbHNlIGlmIChwLnNsb3dlZCkge1xuICAgICAgICBwLnNwcml0ZS5zZXRUaW50KDB4ZmZlMDY2KS5zZXRUaW50TW9kZShQaGFzZXIuVGludE1vZGVzLk1VTFRJUExZKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHAuc3ByaXRlLmNsZWFyVGludCgpLnNldFRpbnRNb2RlKFBoYXNlci5UaW50TW9kZXMuTVVMVElQTFkpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIDEwLiBUaXNzdWUgQ2VsbCBhbmltYXRpb24gJiB2aXN1YWxzXG4gICAgZm9yIChjb25zdCBjZWxsIG9mIHRoaXMudGlzc3VlQ2VsbHMpIHtcbiAgICAgIGlmICghY2VsbC5hbGl2ZSkgY29udGludWU7XG4gICAgICBjb25zdCBwdWxzZSA9IDEgKyBNYXRoLnNpbih0aGlzLnNpbVRpbWUgKiAyLjIgKyBjZWxsLnBoYXNlKSAqIDAuMDI0O1xuICAgICAgY2VsbC5zcHJpdGUuc2V0U2NhbGUoMC4zNSAqIHB1bHNlKTtcbiAgICAgIGlmIChjZWxsLnNjb3JjaEZsYXNoID4gMCkge1xuICAgICAgICBjZWxsLnNjb3JjaEZsYXNoID0gTWF0aC5tYXgoMCwgY2VsbC5zY29yY2hGbGFzaCAtIGR0ICogMS44KTtcbiAgICAgICAgY2VsbC5zcHJpdGUuc2V0VGludCgweGZmNmI3YSk7XG4gICAgICB9IGVsc2UgaWYgKGNlbGwuaHAgPCA1MCkge1xuICAgICAgICBjZWxsLnNwcml0ZS5zZXRUaW50KDB4ZmZhYTg4KTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGNlbGwuc3ByaXRlLmNsZWFyVGludCgpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIDExLiBWRlggUmluZ3MsIFBhcnRpY2xlcywgQ2FsbG91dHNcbiAgICBmb3IgKGxldCBpID0gdGhpcy5yaW5ncy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3QgciA9IHRoaXMucmluZ3NbaV07XG4gICAgICByLmxpZmUgLT0gZHQ7XG4gICAgICBjb25zdCBwcm9ncmVzcyA9IDEgLSByLmxpZmUgLyByLm1heExpZmU7XG4gICAgICByLnJhZGl1cyA9IFBoYXNlci5NYXRoLkxpbmVhcigxMiwgci5tYXhSYWRpdXMsIHByb2dyZXNzKTtcbiAgICAgIHIuYWxwaGEgPSBNYXRoLm1heCgwLCAoMSAtIHByb2dyZXNzKSAqIDAuOSk7XG4gICAgICBpZiAoci5saWZlIDw9IDApIHRoaXMucmluZ3Muc3BsaWNlKGksIDEpO1xuICAgIH1cblxuICAgIGZvciAobGV0IGkgPSB0aGlzLnBhcnRpY2xlcy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3QgcHQgPSB0aGlzLnBhcnRpY2xlc1tpXTtcbiAgICAgIHB0LnggKz0gcHQudnggKiBkdDtcbiAgICAgIHB0LnkgKz0gcHQudnkgKiBkdDtcbiAgICAgIHB0LnZ4ICo9IDAuOTQ7XG4gICAgICBwdC52eSAqPSAwLjk0O1xuICAgICAgcHQubGlmZSAtPSBkdDtcbiAgICAgIGlmIChwdC5saWZlIDw9IDApIHRoaXMucGFydGljbGVzLnNwbGljZShpLCAxKTtcbiAgICB9XG5cbiAgICBmb3IgKGxldCBpID0gdGhpcy5jYWxsb3V0cy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3QgYyA9IHRoaXMuY2FsbG91dHNbaV07XG4gICAgICBjLmxpZmUgLT0gZHQ7XG4gICAgICBjLnRleHQueSArPSBjLnZ5ICogZHQ7XG4gICAgICBjLnRleHQuc2V0QWxwaGEoTWF0aC5taW4oMSwgYy5saWZlIC8gKGMubWF4TGlmZSAqIDAuNCkpKTtcbiAgICAgIGlmIChjLmxpZmUgPD0gMCkge1xuICAgICAgICBjLnRleHQuZGVzdHJveSgpO1xuICAgICAgICB0aGlzLmNhbGxvdXRzLnNwbGljZShpLCAxKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyAxMi4gV2luL0xvc3MgZXZhbHVhdGlvblxuICAgIGNvbnN0IGxpdmluZ0NlbGxzID0gdGhpcy50aXNzdWVDZWxscy5maWx0ZXIoKGMpID0+IGMuYWxpdmUpLmxlbmd0aDtcbiAgICBpZiAodGhpcy5pbmZsYW1tYXRpb24gPj0gMTAwKSB7XG4gICAgICB0aGlzLmZpbmlzaFJ1bignZ2FtZW92ZXInLCAnQ29sbGF0ZXJhbCBJbmZsYW1tYXRpb24gaGl0IDEwMCUgXHUyMDE0IEN5dG9raW5lIFN0b3JtIGRlc3Ryb3llZCB0aGUgaG9zdCBvcmdhbi4nKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgaWYgKGxpdmluZ0NlbGxzIDw9IDIgfHwgdGhpcy5nZXRIb3N0SGVhbHRoUGN0KCkgPD0gMCkge1xuICAgICAgdGhpcy5maW5pc2hSdW4oJ2dhbWVvdmVyJywgJ1RvbyBtYW55IGhvc3QgdGlzc3VlIGNlbGxzIHdlcmUgbG9zdCB0byBiYWN0ZXJpYWwgbmVjcm9zaXMuJyk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgdGhpcy5zeW5jSHVkKCk7XG4gIH1cblxuICBwcml2YXRlIGZpcmVBY2lkQmxhc3QodW5pdDogTmV1dHJvcGhpbFVuaXQsIHRhcmdldDogUGF0aG9nZW5FbnRpdHkpOiB2b2lkIHtcbiAgICBjb25zdCBhbmcgPSBNYXRoLmF0YW4yKHRhcmdldC55IC0gdW5pdC55LCB0YXJnZXQueCAtIHVuaXQueCk7XG4gICAgY29uc3QgbXV6emxlWCA9IHVuaXQueCArIE1hdGguY29zKGFuZykgKiAyNDtcbiAgICBjb25zdCBtdXp6bGVZID0gdW5pdC55ICsgTWF0aC5zaW4oYW5nKSAqIDI0O1xuXG4gICAgLy8gQ2hlY2sgaWYgZmlyaW5nIGNsb3NlIHRvIGhlYWx0aHkgdGlzc3VlIGJ1aWxkcyBoZWF0ICYgbWlub3IgY29sbGF0ZXJhbCBzY29yY2hcbiAgICBsZXQgbmVhclRpc3N1ZTogVGlzc3VlQ2VsbCB8IG51bGwgPSBudWxsO1xuICAgIGZvciAoY29uc3QgY2VsbCBvZiB0aGlzLnRpc3N1ZUNlbGxzKSB7XG4gICAgICBpZiAoIWNlbGwuYWxpdmUpIGNvbnRpbnVlO1xuICAgICAgaWYgKFBoYXNlci5NYXRoLkRpc3RhbmNlLkJldHdlZW4odW5pdC54LCB1bml0LnksIGNlbGwueCwgY2VsbC55KSA8PSBORVVUUk9QSElMX1NDT1JDSF9ESVNUKSB7XG4gICAgICAgIG5lYXJUaXNzdWUgPSBjZWxsO1xuICAgICAgICBicmVhaztcbiAgICAgIH1cbiAgICB9XG5cbiAgICBpZiAobmVhclRpc3N1ZSAmJiAhdW5pdC5yZXN0aW5nKSB7XG4gICAgICB1bml0LmhlYXQgPSBNYXRoLm1pbigxMDAsIHVuaXQuaGVhdCArIDEwKTtcbiAgICAgIGlmICh1bml0LmhlYXQgPj0gNTUpIHtcbiAgICAgICAgdGhpcy5hZGRJbmZsYW1tYXRpb24oMC43NSk7XG4gICAgICAgIG5lYXJUaXNzdWUuc2NvcmNoRmxhc2ggPSBNYXRoLm1heChuZWFyVGlzc3VlLnNjb3JjaEZsYXNoLCAwLjM1KTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICB0aGlzLnByb2plY3RpbGVzLnB1c2goe1xuICAgICAgeDogbXV6emxlWCxcbiAgICAgIHk6IG11enpsZVksXG4gICAgICB2eDogTWF0aC5jb3MoYW5nKSAqIE5FVVRST1BISUxfQUNJRF9TUEVFRCxcbiAgICAgIHZ5OiBNYXRoLnNpbihhbmcpICogTkVVVFJPUEhJTF9BQ0lEX1NQRUVELFxuICAgICAgZG1nOiBORVVUUk9QSElMX0FDSURfRE1HLFxuICAgICAgbGlmZTogMC43MixcbiAgICAgIGZyb21Ib3RVbml0OiB1bml0LmhlYXQgPj0gNTUsXG4gICAgfSk7XG5cbiAgICBwbGF5U2Z4KCdhY2lkJywgeyB2b2x1bWU6IDAuMzIsIGppdHRlcjogMC4xNCwgbWluR2FwTXM6IDY1IH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBmaW5pc2hSdW4ob3V0Y29tZTogJ3ZpY3RvcnknIHwgJ2dhbWVvdmVyJywgcmVhc29uOiBzdHJpbmcpOiB2b2lkIHtcbiAgICB0aGlzLnNjcmVlbiA9IG91dGNvbWU7XG4gICAgdGhpcy5lbmRSZWFzb24gPSByZWFzb247XG4gICAgaWYgKG91dGNvbWUgPT09ICd2aWN0b3J5Jykge1xuICAgICAgY29uc3QgaGVhbHRoQm9udXMgPSBNYXRoLnJvdW5kKHRoaXMuZ2V0SG9zdEhlYWx0aFBjdCgpICogOCk7XG4gICAgICB0aGlzLnNjb3JlICs9IGhlYWx0aEJvbnVzO1xuICAgICAgcGxheVNmeCgndmljdG9yeScsIHsgdm9sdW1lOiAwLjg1IH0pO1xuICAgIH0gZWxzZSB7XG4gICAgICBwbGF5U2Z4KCdnYW1lb3ZlcicsIHsgdm9sdW1lOiAwLjg1IH0pO1xuICAgIH1cblxuICAgIHZvaWQgc2F2ZUhpZ2hTY29yZSh0aGlzLnNjb3JlKS50aGVuKChocykgPT4ge1xuICAgICAgdGhpcy5oaWdoU2NvcmUgPSBocztcbiAgICAgIHRoaXMuc3luY0h1ZCgpO1xuICAgIH0pO1xuICAgIHRoaXMuc3luY0h1ZCgpO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJQcm9jZWR1cmFsTGF5ZXJzKCk6IHZvaWQge1xuICAgIHRoaXMuZ2Z4VW5kZXIuY2xlYXIoKTtcbiAgICB0aGlzLmdmeE92ZXIuY2xlYXIoKTtcbiAgICB0aGlzLmdmeFZpZ25ldHRlLmNsZWFyKCk7XG5cbiAgICAvLyBBbWJpZW50IHNwZWNrc1xuICAgIGZvciAoY29uc3QgcyBvZiB0aGlzLmFtYmllbnRTcGVja3MpIHtcbiAgICAgIHRoaXMuZ2Z4VW5kZXIuZmlsbFN0eWxlKDB4NWVlYWQ0LCBzLmEpO1xuICAgICAgdGhpcy5nZnhVbmRlci5maWxsQ2lyY2xlKHMueCwgcy55LCBzLnIpO1xuICAgIH1cblxuICAgIC8vIFN1YnRsZSB0aXNzdWUgYmVkIHBlcmltZXRlciBoYWxvXG4gICAgdGhpcy5nZnhVbmRlci5saW5lU3R5bGUoMS41LCAweDJkZDRiZiwgMC4xNCk7XG4gICAgdGhpcy5nZnhVbmRlci5zdHJva2VSb3VuZGVkUmVjdCgyMjUsIDEzMCwgNjY1LCA0NjAsIDQ4KTtcblxuICAgIC8vIFN1YnRsZSBjcmltc29uIGJhY3RlcmlhbCBlbnRyeSBpbmRpY2F0b3JzIG9uIHJpZ2h0IGVkZ2VcbiAgICBjb25zdCBlbnRyeVB1bHNlID0gMC4yNSArIE1hdGguc2luKHRoaXMuc2ltVGltZSAqIDMuNSkgKiAwLjE0O1xuICAgIGZvciAoY29uc3QgZXkgb2YgWzE5MCwgMzYwLCA1MzBdKSB7XG4gICAgICB0aGlzLmdmeFVuZGVyLmZpbGxTdHlsZSgweGZmM2I1YywgZW50cnlQdWxzZSk7XG4gICAgICB0aGlzLmdmeFVuZGVyLmZpbGxUcmlhbmdsZShBUkVOQV9XIC0gMjIsIGV5IC0gMTAsIEFSRU5BX1cgLSAyMiwgZXkgKyAxMCwgQVJFTkFfVyAtIDM4LCBleSk7XG4gICAgfVxuXG4gICAgLy8gUmVzdGluZyBEZXBvdCBjb29saW5nIGF1cmFcbiAgICBmb3IgKGNvbnN0IGQgb2YgdGhpcy5kZXBvdHMpIHtcbiAgICAgIGNvbnN0IHB1bHNlID0gZC5vY2N1cGFudHMgPiAwID8gMC4zNSArIE1hdGguc2luKHRoaXMuc2ltVGltZSAqIDYpICogMC4xMiA6IDAuMTQ7XG4gICAgICB0aGlzLmdmeFVuZGVyLmxpbmVTdHlsZSgyLCAweDJkZDRiZiwgcHVsc2UpO1xuICAgICAgdGhpcy5nZnhVbmRlci5zdHJva2VDaXJjbGUoZC54LCBkLnksIERFUE9UX1JBRElVUyk7XG4gICAgICBpZiAoZC5vY2N1cGFudHMgPiAwKSB7XG4gICAgICAgIHRoaXMuZ2Z4VW5kZXIuZmlsbFN0eWxlKDB4MmRkNGJmLCAwLjA5KTtcbiAgICAgICAgdGhpcy5nZnhVbmRlci5maWxsQ2lyY2xlKGQueCwgZC55LCBERVBPVF9SQURJVVMpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIFRveGljIE5lY3JvdGljIFBsdW1lc1xuICAgIGZvciAoY29uc3QgcGwgb2YgdGhpcy5wbHVtZXMpIHtcbiAgICAgIGNvbnN0IGFscGhhID0gTWF0aC5taW4oMSwgcGwubGlmZSAvIDEuNSkgKiAwLjMyO1xuICAgICAgY29uc3Qgd29iID0gMSArIE1hdGguc2luKHRoaXMuc2ltVGltZSAqIDUgKyBwbC54KSAqIDAuMDY7XG4gICAgICB0aGlzLmdmeFVuZGVyLmZpbGxTdHlsZSgweDY1ZmYyZSwgYWxwaGEpO1xuICAgICAgdGhpcy5nZnhVbmRlci5maWxsQ2lyY2xlKHBsLngsIHBsLnksIHBsLnJhZGl1cyAqIHdvYik7XG4gICAgICB0aGlzLmdmeFVuZGVyLmxpbmVTdHlsZSgyLCAweDllZmY1NywgYWxwaGEgKiAxLjYpO1xuICAgICAgdGhpcy5nZnhVbmRlci5zdHJva2VDaXJjbGUocGwueCwgcGwueSwgcGwucmFkaXVzICogd29iKTtcbiAgICB9XG5cbiAgICAvLyBORVQgVHJhcCBnbG93aW5nIHBlcmltZXRlciArIGdvbGRlbiB0ZXRoZXIgc3RyYW5kcyB0byBlbnNuYXJlZCBwYXRob2dlbnNcbiAgICBmb3IgKGNvbnN0IG5ldCBvZiB0aGlzLm5ldHMpIHtcbiAgICAgIGNvbnN0IGZhZGUgPSBuZXQubGlmZSA8IDIgPyBuZXQubGlmZSAvIDIgOiAxO1xuICAgICAgY29uc3QgcHVsc2UgPSAwLjQ1ICsgTWF0aC5zaW4odGhpcy5zaW1UaW1lICogNykgKiAwLjE1O1xuICAgICAgdGhpcy5nZnhPdmVyLmxpbmVTdHlsZSgyLjUsIDB4ZmZkNDQ3LCBwdWxzZSAqIGZhZGUpO1xuICAgICAgdGhpcy5nZnhPdmVyLnN0cm9rZUNpcmNsZShuZXQueCwgbmV0LnksIG5ldC5yYWRpdXMpO1xuXG4gICAgICBmb3IgKGNvbnN0IHAgb2YgdGhpcy5wYXRob2dlbnMpIHtcbiAgICAgICAgaWYgKFBoYXNlci5NYXRoLkRpc3RhbmNlLkJldHdlZW4obmV0LngsIG5ldC55LCBwLngsIHAueSkgPD0gbmV0LnJhZGl1cykge1xuICAgICAgICAgIHRoaXMuZ2Z4T3Zlci5saW5lU3R5bGUoMS44LCAweGZmZDQ0NywgMC43MiAqIGZhZGUpO1xuICAgICAgICAgIHRoaXMuZ2Z4T3Zlci5saW5lQmV0d2VlbihuZXQueCwgbmV0LnksIHAueCwgcC55KTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cblxuICAgIC8vIFRpc3N1ZSBjZWxsIGhlYWx0aCBhcmNzIChvbmx5IHdoZW4gZGFtYWdlZClcbiAgICBmb3IgKGNvbnN0IGNlbGwgb2YgdGhpcy50aXNzdWVDZWxscykge1xuICAgICAgaWYgKCFjZWxsLmFsaXZlIHx8IGNlbGwuaHAgPj0gOTkpIGNvbnRpbnVlO1xuICAgICAgY29uc3QgcGN0ID0gY2VsbC5ocCAvIGNlbGwubWF4SHA7XG4gICAgICBjb25zdCBjb2wgPSBwY3QgPiAwLjUgPyAweDM4ZThmZiA6IHBjdCA+IDAuMjUgPyAweGZmYjcwMyA6IDB4ZmYzYjVjO1xuICAgICAgdGhpcy5nZnhPdmVyLmxpbmVTdHlsZSgzLjUsIDB4MDcxNDI2LCAwLjgpO1xuICAgICAgdGhpcy5nZnhPdmVyLnN0cm9rZUNpcmNsZShjZWxsLngsIGNlbGwueSwgNDQpO1xuICAgICAgdGhpcy5nZnhPdmVyLmxpbmVTdHlsZSgzLjUsIGNvbCwgMC45NSk7XG4gICAgICB0aGlzLmdmeE92ZXIuYmVnaW5QYXRoKCk7XG4gICAgICB0aGlzLmdmeE92ZXIuYXJjKGNlbGwueCwgY2VsbC55LCA0NCwgLU1hdGguUEkgLyAyLCAtTWF0aC5QSSAvIDIgKyBNYXRoLlBJICogMiAqIHBjdCk7XG4gICAgICB0aGlzLmdmeE92ZXIuc3Ryb2tlUGF0aCgpO1xuICAgIH1cblxuICAgIC8vIE5ldXRyb3BoaWwgcmFuZ2UgLyBzZWxlY3Rpb24gLyBoZWF0IC8gTkVUIHByZXZpZXcgcmluZ3NcbiAgICBmb3IgKGNvbnN0IHVuaXQgb2YgdGhpcy5uZXV0cm9waGlscykge1xuICAgICAgY29uc3QgaXNTZWxlY3RlZCA9IHVuaXQuaWQgPT09IHRoaXMuc2VsZWN0ZWRVbml0SWQ7XG4gICAgICBpZiAoaXNTZWxlY3RlZCAmJiB0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnKSB7XG4gICAgICAgIHRoaXMuZ2Z4T3Zlci5saW5lU3R5bGUoMS41LCAweDM4ZThmZiwgMC4zNSk7XG4gICAgICAgIHRoaXMuZ2Z4T3Zlci5zdHJva2VDaXJjbGUodW5pdC54LCB1bml0LnksIE5FVVRST1BISUxfUkFOR0UpO1xuICAgICAgICB0aGlzLmdmeE92ZXIubGluZVN0eWxlKDIuNSwgMHgzOGU4ZmYsIDAuOSk7XG4gICAgICAgIHRoaXMuZ2Z4T3Zlci5zdHJva2VDaXJjbGUodW5pdC54LCB1bml0LnksIDM0KTtcbiAgICAgIH1cblxuICAgICAgLy8gT3ZlcmNsb2NrIHJpbmdcbiAgICAgIGlmICh0aGlzLm92ZXJjbG9ja1JlbWFpbmluZyA+IDApIHtcbiAgICAgICAgdGhpcy5nZnhPdmVyLmxpbmVTdHlsZSgyLjUsIDB4ZmY5ZjJlLCAwLjc1ICsgTWF0aC5zaW4odGhpcy5zaW1UaW1lICogMTIpICogMC4yKTtcbiAgICAgICAgdGhpcy5nZnhPdmVyLnN0cm9rZUNpcmNsZSh1bml0LngsIHVuaXQueSwgMzgpO1xuICAgICAgfVxuXG4gICAgICAvLyBIZWF0IGluZGljYXRvciBhcmMgaWYgaG90XG4gICAgICBpZiAodW5pdC5oZWF0ID4gMTUpIHtcbiAgICAgICAgY29uc3QgaHBjdCA9IHVuaXQuaGVhdCAvIDEwMDtcbiAgICAgICAgdGhpcy5nZnhPdmVyLmxpbmVTdHlsZSgzLCAweGZmM2I1YywgMC44NSk7XG4gICAgICAgIHRoaXMuZ2Z4T3Zlci5iZWdpblBhdGgoKTtcbiAgICAgICAgdGhpcy5nZnhPdmVyLmFyYyh1bml0LngsIHVuaXQueSwgMzAsIC1NYXRoLlBJIC8gMiwgLU1hdGguUEkgLyAyICsgTWF0aC5QSSAqIDIgKiBocGN0KTtcbiAgICAgICAgdGhpcy5nZnhPdmVyLnN0cm9rZVBhdGgoKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBORVQgbW9kZSB0YWN0aWNhbCBibGFzdCBwcmV2aWV3IChzaG93cyBnb2xkIHRyYXAgcmFkaXVzICsgcmVkIHRpc3N1ZSBzY29yY2ggd2FybmluZ3MhKVxuICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnICYmIHRoaXMubW9kZSA9PT0gJ25ldCcpIHtcbiAgICAgIGNvbnN0IHByZXZpZXdVbml0ID1cbiAgICAgICAgdGhpcy5maW5kTmV1dHJvcGhpbEF0KHRoaXMucG9pbnRlcldvcmxkLngsIHRoaXMucG9pbnRlcldvcmxkLnksIDQ2KSB8fFxuICAgICAgICB0aGlzLm5ldXRyb3BoaWxzLmZpbmQoKG4pID0+IG4uaWQgPT09IHRoaXMuc2VsZWN0ZWRVbml0SWQpO1xuICAgICAgaWYgKHByZXZpZXdVbml0KSB7XG4gICAgICAgIHRoaXMuZ2Z4T3Zlci5maWxsU3R5bGUoMHhmZmQ0NDcsIDAuMDgpO1xuICAgICAgICB0aGlzLmdmeE92ZXIuZmlsbENpcmNsZShwcmV2aWV3VW5pdC54LCBwcmV2aWV3VW5pdC55LCBORVRfUkFESVVTKTtcbiAgICAgICAgdGhpcy5nZnhPdmVyLmxpbmVTdHlsZSgyLCAweGZmZDQ0NywgMC44NSk7XG4gICAgICAgIHRoaXMuZ2Z4T3Zlci5zdHJva2VDaXJjbGUocHJldmlld1VuaXQueCwgcHJldmlld1VuaXQueSwgTkVUX1JBRElVUyk7XG5cbiAgICAgICAgLy8gSGlnaGxpZ2h0IHRpc3N1ZSBjZWxscyBpbnNpZGUgc2NvcmNoIHJhZGl1cyBpbiBwdWxzaW5nIHJlZFxuICAgICAgICB0aGlzLmdmeE92ZXIubGluZVN0eWxlKDEuNSwgMHhmZjNiNWMsIDAuNSk7XG4gICAgICAgIHRoaXMuZ2Z4T3Zlci5zdHJva2VDaXJjbGUocHJldmlld1VuaXQueCwgcHJldmlld1VuaXQueSwgTkVUX1NDT1JDSF9SQURJVVMpO1xuICAgICAgICBmb3IgKGNvbnN0IGNlbGwgb2YgdGhpcy50aXNzdWVDZWxscykge1xuICAgICAgICAgIGlmICghY2VsbC5hbGl2ZSkgY29udGludWU7XG4gICAgICAgICAgaWYgKFBoYXNlci5NYXRoLkRpc3RhbmNlLkJldHdlZW4ocHJldmlld1VuaXQueCwgcHJldmlld1VuaXQueSwgY2VsbC54LCBjZWxsLnkpIDw9IE5FVF9TQ09SQ0hfUkFESVVTKSB7XG4gICAgICAgICAgICB0aGlzLmdmeE92ZXIubGluZVN0eWxlKDMuNSwgMHhmZjNiNWMsIDAuOSk7XG4gICAgICAgICAgICB0aGlzLmdmeE92ZXIuc3Ryb2tlQ2lyY2xlKGNlbGwueCwgY2VsbC55LCA0Nik7XG4gICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gRGVwbG95IG1vZGUgc3VidGxlIHBsYWNlbWVudCByZXRpY2xlXG4gICAgaWYgKHRoaXMuc2NyZWVuID09PSAncGxheWluZycgJiYgdGhpcy5tb2RlID09PSAnZGVwbG95JyAmJiB0aGlzLnBvaW50ZXJJbnNpZGUpIHtcbiAgICAgIGNvbnN0IGNhbkRlcGxveSA9IHRoaXMuYXRwID49IERFUExPWV9DT1NUICYmIHRoaXMubmV1dHJvcGhpbHMubGVuZ3RoIDwgTUFYX05FVVRST1BISUxTO1xuICAgICAgY29uc3QgY29sID0gY2FuRGVwbG95ID8gMHgzOGU4ZmYgOiAweGZmNmI4NTtcbiAgICAgIHRoaXMuZ2Z4T3Zlci5saW5lU3R5bGUoMS44LCBjb2wsIDAuNDUpO1xuICAgICAgdGhpcy5nZnhPdmVyLnN0cm9rZUNpcmNsZSh0aGlzLnBvaW50ZXJXb3JsZC54LCB0aGlzLnBvaW50ZXJXb3JsZC55LCAyNik7XG4gICAgfVxuXG4gICAgLy8gQWNpZCBwcm9qZWN0aWxlcyAoY3Jpc3AgZ2xvd2luZyBiaW8tYm9sdHMpXG4gICAgZm9yIChjb25zdCBwcm9qIG9mIHRoaXMucHJvamVjdGlsZXMpIHtcbiAgICAgIGNvbnN0IGNvbCA9IHByb2ouZnJvbUhvdFVuaXQgPyAweGZmYWE0NCA6IDB4NGRmZmRmO1xuICAgICAgdGhpcy5nZnhPdmVyLmZpbGxTdHlsZShjb2wsIDAuOTUpO1xuICAgICAgdGhpcy5nZnhPdmVyLmZpbGxDaXJjbGUocHJvai54LCBwcm9qLnksIDUuNSk7XG4gICAgICB0aGlzLmdmeE92ZXIuZmlsbFN0eWxlKDB4ZmZmZmZmLCAwLjkpO1xuICAgICAgdGhpcy5nZnhPdmVyLmZpbGxDaXJjbGUocHJvai54LCBwcm9qLnksIDIuNCk7XG4gICAgfVxuXG4gICAgLy8gRXhwYW5kaW5nIHB1bHNlIHJpbmdzIChpbmZsYW1tYXRpb24gcmluZ3MsIE5FVCBzaG9ja3dhdmVzLCBkZXBsb3kgcGluZ3MpXG4gICAgZm9yIChjb25zdCByIG9mIHRoaXMucmluZ3MpIHtcbiAgICAgIHRoaXMuZ2Z4T3Zlci5saW5lU3R5bGUoci5saW5lV2lkdGgsIHIuY29sb3IsIHIuYWxwaGEpO1xuICAgICAgdGhpcy5nZnhPdmVyLnN0cm9rZUNpcmNsZShyLngsIHIueSwgci5yYWRpdXMpO1xuICAgIH1cblxuICAgIC8vIFBhcnRpY2xlIGJ1cnN0IGRvdHNcbiAgICBmb3IgKGNvbnN0IHB0IG9mIHRoaXMucGFydGljbGVzKSB7XG4gICAgICBjb25zdCBhID0gTWF0aC5tYXgoMCwgcHQubGlmZSAvIHB0Lm1heExpZmUpO1xuICAgICAgdGhpcy5nZnhPdmVyLmZpbGxTdHlsZShwdC5jb2xvciwgYSk7XG4gICAgICB0aGlzLmdmeE92ZXIuZmlsbENpcmNsZShwdC54LCBwdC55LCBwdC5zaXplICogYSk7XG4gICAgfVxuXG4gICAgLy8gSW5mbGFtbWF0aW9uIC8gU3RhZ2UgRXZlbnQgZWRnZSB2aWduZXR0ZVxuICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnKSB7XG4gICAgICBpZiAodGhpcy5pbmZsYW1tYXRpb24gPj0gNTUpIHtcbiAgICAgICAgY29uc3QgaW50ZW5zaXR5ID0gKCh0aGlzLmluZmxhbW1hdGlvbiAtIDU1KSAvIDQ1KSAqICgwLjI4ICsgTWF0aC5zaW4odGhpcy5zaW1UaW1lICogNikgKiAwLjEpO1xuICAgICAgICB0aGlzLmdmeFZpZ25ldHRlLmxpbmVTdHlsZSgxOCwgMHhmZjJhNTUsIGludGVuc2l0eSk7XG4gICAgICAgIHRoaXMuZ2Z4VmlnbmV0dGUuc3Ryb2tlUmVjdCg5LCA5LCBBUkVOQV9XIC0gMTgsIEFSRU5BX0ggLSAxOCk7XG4gICAgICB9IGVsc2UgaWYgKHRoaXMuYWN0aXZlRXZlbnQ/LmtpbmQgPT09ICdveHlnZW5fZHJvcCcpIHtcbiAgICAgICAgdGhpcy5nZnhWaWduZXR0ZS5saW5lU3R5bGUoMTIsIDB4NjM2NmYxLCAwLjIyKTtcbiAgICAgICAgdGhpcy5nZnhWaWduZXR0ZS5zdHJva2VSZWN0KDYsIDYsIEFSRU5BX1cgLSAxMiwgQVJFTkFfSCAtIDEyKTtcbiAgICAgIH0gZWxzZSBpZiAodGhpcy5hY3RpdmVFdmVudD8ua2luZCA9PT0gJ251dHJpZW50X2ZsdXNoJykge1xuICAgICAgICB0aGlzLmdmeFZpZ25ldHRlLmxpbmVTdHlsZSgxMiwgMHhmZjNiNWMsIDAuMjIpO1xuICAgICAgICB0aGlzLmdmeFZpZ25ldHRlLnN0cm9rZVJlY3QoNiwgNiwgQVJFTkFfVyAtIDEyLCBBUkVOQV9IIC0gMTIpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlQW1iaWVudFNwZWNrcyhkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgZm9yIChjb25zdCBzIG9mIHRoaXMuYW1iaWVudFNwZWNrcykge1xuICAgICAgcy54ICs9IHMudnggKiBkdDtcbiAgICAgIHMueSArPSBzLnZ5ICogZHQ7XG4gICAgICBpZiAocy54IDwgLTEwKSBzLnggPSBBUkVOQV9XICsgMTA7XG4gICAgICBpZiAocy55IDwgLTEwKSBzLnkgPSBBUkVOQV9IICsgMTA7XG4gICAgICBpZiAocy55ID4gQVJFTkFfSCArIDEwKSBzLnkgPSAtMTA7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBzcGF3blB1bHNlUmluZyhcbiAgICB4OiBudW1iZXIsXG4gICAgeTogbnVtYmVyLFxuICAgIG1heFJhZGl1czogbnVtYmVyLFxuICAgIGNvbG9yOiBudW1iZXIsXG4gICAgbGluZVdpZHRoOiBudW1iZXIsXG4gICAgZHVyYXRpb246IG51bWJlclxuICApOiB2b2lkIHtcbiAgICB0aGlzLnJpbmdzLnB1c2goe1xuICAgICAgeCxcbiAgICAgIHksXG4gICAgICByYWRpdXM6IDEwLFxuICAgICAgbWF4UmFkaXVzLFxuICAgICAgY29sb3IsXG4gICAgICBhbHBoYTogMC45LFxuICAgICAgbGluZVdpZHRoLFxuICAgICAgbGlmZTogZHVyYXRpb24sXG4gICAgICBtYXhMaWZlOiBkdXJhdGlvbixcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgc3Bhd25CdXJzdFBhcnRpY2xlcyh4OiBudW1iZXIsIHk6IG51bWJlciwgY29sb3I6IG51bWJlciwgY291bnQ6IG51bWJlciwgc3BlZWQ6IG51bWJlcik6IHZvaWQge1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgY291bnQ7IGkrKykge1xuICAgICAgY29uc3QgYW5nID0gTWF0aC5yYW5kb20oKSAqIE1hdGguUEkgKiAyO1xuICAgICAgY29uc3Qgc3BkID0gc3BlZWQgKiAoMC4zNSArIE1hdGgucmFuZG9tKCkgKiAwLjY1KTtcbiAgICAgIGNvbnN0IGxpZmUgPSAwLjI1ICsgTWF0aC5yYW5kb20oKSAqIDAuMzU7XG4gICAgICB0aGlzLnBhcnRpY2xlcy5wdXNoKHtcbiAgICAgICAgeCxcbiAgICAgICAgeSxcbiAgICAgICAgdng6IE1hdGguY29zKGFuZykgKiBzcGQsXG4gICAgICAgIHZ5OiBNYXRoLnNpbihhbmcpICogc3BkLFxuICAgICAgICBjb2xvcixcbiAgICAgICAgc2l6ZTogMi41ICsgTWF0aC5yYW5kb20oKSAqIDMsXG4gICAgICAgIGxpZmUsXG4gICAgICAgIG1heExpZmU6IGxpZmUsXG4gICAgICB9KTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGFkZENhbGxvdXQoeDogbnVtYmVyLCB5OiBudW1iZXIsIG1lc3NhZ2U6IHN0cmluZywgY29sb3I6IHN0cmluZyk6IHZvaWQge1xuICAgIGNvbnN0IHR4dCA9IHRoaXMuYWRkLnRleHQoeCwgeSwgbWVzc2FnZSwge1xuICAgICAgZm9udEZhbWlseTogJ0NoYWtyYVBldGNoLCBzYW5zLXNlcmlmJyxcbiAgICAgIGZvbnRTaXplOiAnMTVweCcsXG4gICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgIGNvbG9yLFxuICAgICAgc3Ryb2tlOiAnIzA0MGExNCcsXG4gICAgICBzdHJva2VUaGlja25lc3M6IDQsXG4gICAgfSk7XG4gICAgdHh0LnNldE9yaWdpbigwLjUsIDAuNSkuc2V0RGVwdGgoNDIpO1xuICAgIHRoaXMuY2FsbG91dHMucHVzaCh7IHRleHQ6IHR4dCwgdnk6IC0yOCwgbGlmZTogMS4zNSwgbWF4TGlmZTogMS4zNSB9KTtcbiAgfVxuXG4gIHByaXZhdGUgZmluZE5ldXRyb3BoaWxBdCh4OiBudW1iZXIsIHk6IG51bWJlciwgcmFkaXVzOiBudW1iZXIpOiBOZXV0cm9waGlsVW5pdCB8IG51bGwge1xuICAgIGxldCBiZXN0OiBOZXV0cm9waGlsVW5pdCB8IG51bGwgPSBudWxsO1xuICAgIGxldCBiZXN0RGlzdCA9IHJhZGl1cztcbiAgICBmb3IgKGNvbnN0IG4gb2YgdGhpcy5uZXV0cm9waGlscykge1xuICAgICAgY29uc3QgZCA9IFBoYXNlci5NYXRoLkRpc3RhbmNlLkJldHdlZW4oeCwgeSwgbi54LCBuLnkpO1xuICAgICAgaWYgKGQgPD0gYmVzdERpc3QpIHtcbiAgICAgICAgYmVzdERpc3QgPSBkO1xuICAgICAgICBiZXN0ID0gbjtcbiAgICAgIH1cbiAgICB9XG4gICAgcmV0dXJuIGJlc3Q7XG4gIH1cblxuICBwcml2YXRlIGZpbmROZWFyZXN0TmV1dHJvcGhpbCh4OiBudW1iZXIsIHk6IG51bWJlcik6IE5ldXRyb3BoaWxVbml0IHwgdW5kZWZpbmVkIHtcbiAgICBsZXQgYmVzdDogTmV1dHJvcGhpbFVuaXQgfCB1bmRlZmluZWQ7XG4gICAgbGV0IGJlc3REaXN0ID0gSW5maW5pdHk7XG4gICAgZm9yIChjb25zdCBuIG9mIHRoaXMubmV1dHJvcGhpbHMpIHtcbiAgICAgIGNvbnN0IGQgPSBQaGFzZXIuTWF0aC5EaXN0YW5jZS5CZXR3ZWVuKHgsIHksIG4ueCwgbi55KTtcbiAgICAgIGlmIChkIDwgYmVzdERpc3QpIHtcbiAgICAgICAgYmVzdERpc3QgPSBkO1xuICAgICAgICBiZXN0ID0gbjtcbiAgICAgIH1cbiAgICB9XG4gICAgcmV0dXJuIGJlc3Q7XG4gIH1cblxuICBwcml2YXRlIHBpY2tCZXN0TmV0Q2FuZGlkYXRlKCk6IE5ldXRyb3BoaWxVbml0IHwgdW5kZWZpbmVkIHtcbiAgICBsZXQgYmVzdCA9IHRoaXMubmV1dHJvcGhpbHNbMF07XG4gICAgbGV0IGJlc3RDb3VudCA9IC0xO1xuICAgIGZvciAoY29uc3QgbiBvZiB0aGlzLm5ldXRyb3BoaWxzKSB7XG4gICAgICBsZXQgYyA9IDA7XG4gICAgICBmb3IgKGNvbnN0IHAgb2YgdGhpcy5wYXRob2dlbnMpIHtcbiAgICAgICAgaWYgKFBoYXNlci5NYXRoLkRpc3RhbmNlLkJldHdlZW4obi54LCBuLnksIHAueCwgcC55KSA8PSBORVRfUkFESVVTICogMS4yKSBjKys7XG4gICAgICB9XG4gICAgICBpZiAoYyA+IGJlc3RDb3VudCkge1xuICAgICAgICBiZXN0Q291bnQgPSBjO1xuICAgICAgICBiZXN0ID0gbjtcbiAgICAgIH1cbiAgICB9XG4gICAgcmV0dXJuIGJlc3Q7XG4gIH1cblxuICBwcml2YXRlIGZpbmROZWFyZXN0UGF0aG9nZW4oeDogbnVtYmVyLCB5OiBudW1iZXIsIG1heFJhbmdlOiBudW1iZXIpOiBQYXRob2dlbkVudGl0eSB8IG51bGwge1xuICAgIGxldCBiZXN0OiBQYXRob2dlbkVudGl0eSB8IG51bGwgPSBudWxsO1xuICAgIGxldCBiZXN0RGlzdCA9IG1heFJhbmdlO1xuICAgIGZvciAoY29uc3QgcCBvZiB0aGlzLnBhdGhvZ2Vucykge1xuICAgICAgY29uc3QgZCA9IFBoYXNlci5NYXRoLkRpc3RhbmNlLkJldHdlZW4oeCwgeSwgcC54LCBwLnkpO1xuICAgICAgaWYgKGQgPD0gYmVzdERpc3QpIHtcbiAgICAgICAgYmVzdERpc3QgPSBkO1xuICAgICAgICBiZXN0ID0gcDtcbiAgICAgIH1cbiAgICB9XG4gICAgcmV0dXJuIGJlc3Q7XG4gIH1cblxuICBwcml2YXRlIGZpbmROZWFyZXN0TGl2aW5nVGlzc3VlKHg6IG51bWJlciwgeTogbnVtYmVyKTogVGlzc3VlQ2VsbCB8IG51bGwge1xuICAgIGxldCBiZXN0OiBUaXNzdWVDZWxsIHwgbnVsbCA9IG51bGw7XG4gICAgbGV0IGJlc3REaXN0ID0gSW5maW5pdHk7XG4gICAgZm9yIChjb25zdCBjIG9mIHRoaXMudGlzc3VlQ2VsbHMpIHtcbiAgICAgIGlmICghYy5hbGl2ZSkgY29udGludWU7XG4gICAgICBjb25zdCBkID0gUGhhc2VyLk1hdGguRGlzdGFuY2UuQmV0d2Vlbih4LCB5LCBjLngsIGMueSk7XG4gICAgICBpZiAoZCA8IGJlc3REaXN0KSB7XG4gICAgICAgIGJlc3REaXN0ID0gZDtcbiAgICAgICAgYmVzdCA9IGM7XG4gICAgICB9XG4gICAgfVxuICAgIHJldHVybiBiZXN0O1xuICB9XG5cbiAgcHJpdmF0ZSBpc1BvaW50SW5OZXQoeDogbnVtYmVyLCB5OiBudW1iZXIpOiBib29sZWFuIHtcbiAgICBmb3IgKGNvbnN0IG5ldCBvZiB0aGlzLm5ldHMpIHtcbiAgICAgIGlmIChQaGFzZXIuTWF0aC5EaXN0YW5jZS5CZXR3ZWVuKHgsIHksIG5ldC54LCBuZXQueSkgPD0gbmV0LnJhZGl1cykgcmV0dXJuIHRydWU7XG4gICAgfVxuICAgIHJldHVybiBmYWxzZTtcbiAgfVxuXG4gIHByaXZhdGUgZ2V0SG9zdEhlYWx0aFBjdCgpOiBudW1iZXIge1xuICAgIGlmICh0aGlzLnRpc3N1ZUNlbGxzLmxlbmd0aCA9PT0gMCkgcmV0dXJuIDA7XG4gICAgbGV0IHN1bSA9IDA7XG4gICAgZm9yIChjb25zdCBjIG9mIHRoaXMudGlzc3VlQ2VsbHMpIHN1bSArPSBjLmhwO1xuICAgIHJldHVybiAoc3VtIC8gKHRoaXMudGlzc3VlQ2VsbHMubGVuZ3RoICogMTAwKSkgKiAxMDA7XG4gIH1cblxuICBwdWJsaWMgZ2V0U3RhdGVTbmFwc2hvdCgpOiBHYW1lU3RhdGVTbmFwc2hvdCB7XG4gICAgY29uc3QgcHJpbWFyeSA9IHRoaXMubmV1dHJvcGhpbHNbMF07XG4gICAgcmV0dXJuIHtcbiAgICAgIHNjcmVlbjogdGhpcy5zY3JlZW4sXG4gICAgICBzY29yZTogdGhpcy5zY29yZSxcbiAgICAgIGhpZ2hTY29yZTogdGhpcy5oaWdoU2NvcmUsXG4gICAgICBsaXZlczogdGhpcy50aXNzdWVDZWxscy5maWx0ZXIoKGMpID0+IGMuYWxpdmUpLmxlbmd0aCxcbiAgICAgIHdhdmU6IHRoaXMud2F2ZUluZGV4ICsgMSxcbiAgICAgIHRvdGFsV2F2ZXM6IFdBVkVTLmxlbmd0aCxcbiAgICAgIGhvc3RIZWFsdGg6IE1hdGgucm91bmQodGhpcy5nZXRIb3N0SGVhbHRoUGN0KCkgKiAxMCkgLyAxMCxcbiAgICAgIGluZmxhbW1hdGlvbjogTWF0aC5yb3VuZCh0aGlzLmluZmxhbW1hdGlvbiAqIDEwKSAvIDEwLFxuICAgICAgYXRwOiBNYXRoLnJvdW5kKHRoaXMuYXRwICogMTApIC8gMTAsXG4gICAgICBtYXhBdHA6IE1BWF9BVFAsXG4gICAgICBuZXV0cm9waGlsczogdGhpcy5uZXV0cm9waGlscy5sZW5ndGgsXG4gICAgICBtYXhOZXV0cm9waGlsczogTUFYX05FVVRST1BISUxTLFxuICAgICAgYmFjdGVyaWE6IHRoaXMucGF0aG9nZW5zLmxlbmd0aCxcbiAgICAgIG5ldHM6IHRoaXMubmV0cy5sZW5ndGgsXG4gICAgICBraWxsczogdGhpcy5raWxscyxcbiAgICAgIG1vZGU6IHRoaXMubW9kZSxcbiAgICAgIG92ZXJjbG9ja1JlbWFpbmluZzogTWF0aC5yb3VuZCh0aGlzLm92ZXJjbG9ja1JlbWFpbmluZyAqIDEwKSAvIDEwLFxuICAgICAgb3ZlcmNsb2NrQ29vbGRvd246IE1hdGgucm91bmQodGhpcy5vdmVyY2xvY2tDb29sZG93biAqIDEwKSAvIDEwLFxuICAgICAgYWN0aXZlRXZlbnQ6IHRoaXMuYWN0aXZlRXZlbnQgPyB7IC4uLnRoaXMuYWN0aXZlRXZlbnQgfSA6IG51bGwsXG4gICAgICBzZWxlY3RlZFVuaXRJZDogdGhpcy5zZWxlY3RlZFVuaXRJZCxcbiAgICAgIHBsYXllcjogcHJpbWFyeSA/IHsgeDogTWF0aC5yb3VuZChwcmltYXJ5LngpLCB5OiBNYXRoLnJvdW5kKHByaW1hcnkueSkgfSA6IHsgeDogNjQwLCB5OiAzNjAgfSxcbiAgICAgIGVuZFJlYXNvbjogdGhpcy5lbmRSZWFzb24sXG4gICAgfTtcbiAgfVxuXG4gIHByaXZhdGUgc3luY0h1ZCgpOiB2b2lkIHtcbiAgICBjb25zdCBzbmFwID0gdGhpcy5nZXRTdGF0ZVNuYXBzaG90KCk7XG4gICAgdGhpcy5odWQucmVuZGVyKHNuYXApO1xuICAgIGlmICh3aW5kb3cuZ2FtZSkge1xuICAgICAgd2luZG93LmdhbWUuc3RhdGUgPSBzbmFwO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgcmVnaXN0ZXJXaW5kb3dIYW5kbGUoKTogdm9pZCB7XG4gICAgd2luZG93LmdhbWUgPSB7XG4gICAgICBzdGF0ZTogdGhpcy5nZXRTdGF0ZVNuYXBzaG90KCksXG4gICAgICBzaW06IChzZWNvbmRzOiBudW1iZXIpID0+IHtcbiAgICAgICAgY29uc3Qgc3RlcHMgPSBNYXRoLm1heCgxLCBNYXRoLnJvdW5kKHNlY29uZHMgKiA2MCkpO1xuICAgICAgICBjb25zdCBkdCA9IHNlY29uZHMgLyBzdGVwcztcbiAgICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBzdGVwczsgaSsrKSB7XG4gICAgICAgICAgdGhpcy5zdGVwU2ltdWxhdGlvbihkdCk7XG4gICAgICAgIH1cbiAgICAgICAgdGhpcy5yZW5kZXJQcm9jZWR1cmFsTGF5ZXJzKCk7XG4gICAgICAgIHRoaXMuc3luY0h1ZCgpO1xuICAgICAgfSxcbiAgICAgIHBhdXNlOiAoKSA9PiB7XG4gICAgICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnKSB0aGlzLnRvZ2dsZVBhdXNlKCk7XG4gICAgICB9LFxuICAgICAgcmVzdW1lOiAoKSA9PiB7XG4gICAgICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3BhdXNlZCcpIHRoaXMudG9nZ2xlUGF1c2UoKTtcbiAgICAgIH0sXG4gICAgICBzdGFydEdhbWU6ICgpID0+IHRoaXMuc3RhcnROZXdSdW4oKSxcbiAgICAgIHJlc3RhcnRHYW1lOiAoKSA9PiB0aGlzLnN0YXJ0TmV3UnVuKCksXG4gICAgICBzZXRNb2RlOiAobW9kZTogVGFjdGljYWxNb2RlKSA9PiB0aGlzLnNldE1vZGUobW9kZSksXG4gICAgICB0cmlnZ2VyT3ZlcmNsb2NrOiAoKSA9PiB0aGlzLnRyaWdnZXJPdmVyY2xvY2soKSxcbiAgICAgIGRldG9uYXRlU2VsZWN0ZWQ6ICgpID0+IHRoaXMuZGV0b25hdGVTZWxlY3RlZCgpLFxuICAgIH07XG4gIH1cbn1cbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgUGxhdGZvcm0gc3RvcmFnZSwgYXV0by1zYXZlLCBhbmQgdG91Y2gtZ2FtZXBhZCBoZWxwZXJzIGZvclxuICogUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogV3JhcHMgYHdpbmRvdy5waWxsb3dmb3J0Py5zdG9yYWdlYCAod2l0aCBhIHNhZmUgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2sgZm9yXG4gKiBsb2NhbCBwbGF5dGVzdHMgYW5kIHN0YW5kYWxvbmUgcHJldmlld3MpIGFuZCBgd2luZG93LnBpbGxvd2ZvcnQ/LmdhbWVwYWRgXG4gKiBzbyBnYW1lcyBkbyBub3QgbmVlZCB0byByZS1pbXBsZW1lbnQgcGVyc2lzdGVuY2UgcGx1bWJpbmcgb3IgcmVhZCBTREsgYC5kLnRzYFxuICogZmlsZXMgb24gZXZlcnkgYnVpbGQuXG4gKi9cblxuLyoqIEEgdG91Y2gtZ2FtZXBhZCBidXR0b24gc3BlYyBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IHR5cGUgR2FtZXBhZEJ1dHRvbiA9IHRydWUgfCBzdHJpbmcgfCB7bGFiZWw6IHN0cmluZzsga2V5OiBzdHJpbmd9O1xuXG4vKiogVG91Y2gtZ2FtZXBhZCBjb250cm9sIGxheW91dCBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBHYW1lcGFkQ29udHJvbHMge1xuICBkcGFkPzogdHJ1ZSB8ICdhcnJvd3MnIHwgJ3dhc2QnO1xuICBhPzogR2FtZXBhZEJ1dHRvbjtcbiAgYj86IEdhbWVwYWRCdXR0b247XG4gIHg/OiBHYW1lcGFkQnV0dG9uO1xuICB5PzogR2FtZXBhZEJ1dHRvbjtcbiAgbG9vaz86IChkeDogbnVtYmVyLCBkeTogbnVtYmVyKSA9PiB2b2lkO1xuICB6b29tPzogdHJ1ZTtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHJlZ2lzdGVyQXV0b1NhdmUoKSwgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvc3RvcmFnZS5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXV0b1NhdmVPcHRpb25zIHtcbiAgLyoqIFBlcmlvZGljIHNhdmUgaW50ZXJ2YWwgaW4gbXMgKGRlZmF1bHQgMTAwMDAsIG1pbiAxMDAwOyAwIGRpc2FibGVzKS4gKi9cbiAgaW50ZXJ2YWxNcz86IG51bWJlcjtcbiAgLyoqIFdoZW4gc2V0LCBwZXJzaXN0cyB0aGUgY2FsbGJhY2sncyByZXR1cm4gdmFsdWUgdW5kZXIgdGhpcyBzaW5nbGUga2V5LiAqL1xuICBrZXk/OiBzdHJpbmc7XG59XG5cbi8qKiBDYWxsYmFjayBwYXNzZWQgdG8gcmVnaXN0ZXJBdXRvU2F2ZSgpLiAqL1xuZXhwb3J0IHR5cGUgQXV0b1NhdmVDYWxsYmFjayA9IChcbiAgcmVhc29uOiBzdHJpbmcsXG4pID0+XG4gIHwgUmVjb3JkPHN0cmluZywgdW5rbm93bj5cbiAgfCB1bmtub3duXG4gIHwgdm9pZFxuICB8IFByb21pc2U8UmVjb3JkPHN0cmluZywgdW5rbm93bj4gfCB1bmtub3duIHwgdm9pZD47XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0U3RvcmFnZSB7XG4gIGdldDxUID0gdW5rbm93bj4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZT86IFQpOiBQcm9taXNlPFQgfCBudWxsPjtcbiAgc2V0PFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD47XG4gIGRlbGV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD47XG4gIG9uQXV0b1NhdmUoY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssIG9wdGlvbnM/OiBBdXRvU2F2ZU9wdGlvbnMpOiAoKSA9PiB2b2lkO1xufVxuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydEdsb2JhbCB7XG4gIHN0b3JhZ2U/OiBQaWxsb3dmb3J0U3RvcmFnZTtcbiAgZ2FtZXBhZD86IHtcbiAgICBzZXRDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQ7XG4gIH07XG59XG5cbi8qKlxuICogTWF4IHRpbWUgKG1zKSB0byB3YWl0IGZvciB0aGUgcGFyZW50LWZyYW1lIHN0b3JhZ2UgYnJpZGdlIGJlZm9yZSBmYWxsaW5nIGJhY2tcbiAqIHRvIGBsb2NhbFN0b3JhZ2VgLiBQcmV2ZW50cyAxNXMgZnJlZXplcyB3aGVuIGEgZ2FtZSBpcyBlbWJlZGRlZCBpbiBhbiBpZnJhbWVcbiAqIHdpdGhvdXQgUGlsbG93Zm9ydCdzIHN0b3JhZ2UgaG9zdCAoZS5nLiBaaXBsaW5lIFN4UyBvciBDcm93ZFBpeCkuXG4gKi9cbmNvbnN0IEhPU1RfU1RPUkFHRV9USU1FT1VUX01TID0gMjAwMDtcblxuLyoqIFN0b3JhZ2UgaW5zdGFuY2VzIHRoYXQgdGltZWQgb3V0IHdpdGggbm8gaG9zdCByZXNwb25kZXIgKGNpcmN1aXQgYnJlYWtlcikuICovXG5jb25zdCB0aW1lZE91dFN0b3JhZ2VzID0gbmV3IFdlYWtTZXQ8UGlsbG93Zm9ydFN0b3JhZ2U+KCk7XG5cbmZ1bmN0aW9uIGdldFBpbGxvd2ZvcnQoKTogUGlsbG93Zm9ydEdsb2JhbCB8IHVuZGVmaW5lZCB7XG4gIHJldHVybiAoZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9KS5waWxsb3dmb3J0O1xufVxuXG5mdW5jdGlvbiBjYWxsSG9zdFN0b3JhZ2U8VD4oXG4gIHN0b3JhZ2U6IFBpbGxvd2ZvcnRTdG9yYWdlLFxuICBmbjogKCkgPT4gUHJvbWlzZTxUPixcbik6IFByb21pc2U8VD4ge1xuICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gUHJvbWlzZS5yZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICB9XG4gIHJldHVybiBuZXcgUHJvbWlzZTxUPigocmVzb2x2ZSwgcmVqZWN0KSA9PiB7XG4gICAgbGV0IHNldHRsZWQgPSBmYWxzZTtcbiAgICBjb25zdCB0aW1lciA9IHNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgaWYgKHNldHRsZWQpIHJldHVybjtcbiAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgdGltZWRPdXRTdG9yYWdlcy5hZGQoc3RvcmFnZSk7XG4gICAgICBjb25zb2xlLndhcm4oXG4gICAgICAgICdbd2ViLWtpdF0gaG9zdCBzdG9yYWdlIHRpbWVkIG91dDsgZmFsbGluZyBiYWNrIHRvIGxvY2FsU3RvcmFnZSBmb3IgdGhpcyBzZXNzaW9uLicsXG4gICAgICApO1xuICAgICAgcmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgICB9LCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyk7XG5cbiAgICBQcm9taXNlLnJlc29sdmUoKVxuICAgICAgLnRoZW4oZm4pXG4gICAgICAudGhlbihcbiAgICAgICAgKHZhbHVlKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVzb2x2ZSh2YWx1ZSk7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgICAoZXJyKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVqZWN0KGVycik7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgKTtcbiAgfSk7XG59XG5cbmZ1bmN0aW9uIHJlYWRMb2NhbFN0b3JhZ2U8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFQge1xuICB0cnkge1xuICAgIGNvbnN0IHJhdyA9IGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5nZXRJdGVtKGtleSk7XG4gICAgaWYgKHJhdyA9PT0gbnVsbCB8fCByYXcgPT09IHVuZGVmaW5lZCkgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgICByZXR1cm4gSlNPTi5wYXJzZShyYXcpIGFzIFQ7XG4gIH0gY2F0Y2gge1xuICAgIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gIH1cbn1cblxuZnVuY3Rpb24gd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5OiBzdHJpbmcsIHZhbHVlOiB1bmtub3duKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgaWYgKHZhbHVlID09PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGNvbnN0IHNlcmlhbGl6ZWQgPSBKU09OLnN0cmluZ2lmeSh2YWx1ZSk7XG4gICAgaWYgKHNlcmlhbGl6ZWQgIT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnNldEl0ZW0oa2V5LCBzZXJpYWxpemVkKTtcbiAgICB9XG4gIH0gY2F0Y2gge1xuICAgIC8vIE9wYXF1ZSBibG9iOiBpZnJhbWVzIGFuZCBxdW90YSBlcnJvcnMgdGhyb3c7IGlnbm9yZSBzYWZlbHkuXG4gIH1cbn1cblxuLyoqXG4gKiBSZWFkcyBwZXJzaXN0ZWQgSlNPTiBmb3IgYGtleWAsIGZhbGxpbmcgYmFjayB0byBgbG9jYWxTdG9yYWdlYCBhbmQgdGhlblxuICogYGRlZmF1bHRWYWx1ZWAgd2hlbiBtaXNzaW5nIG9yIHVucmVhZGFibGUuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBsb2FkU3RhdGU8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZ2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IHZhbHVlID0gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+XG4gICAgICAgIHN0b3JhZ2UuZ2V0PFQ+KGtleSwgZGVmYXVsdFZhbHVlKSxcbiAgICAgICk7XG4gICAgICByZXR1cm4gdmFsdWUgPT09IG51bGwgfHwgdmFsdWUgPT09IHVuZGVmaW5lZCA/IGRlZmF1bHRWYWx1ZSA6IHZhbHVlO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgcmV0dXJuIHJlYWRMb2NhbFN0b3JhZ2Uoa2V5LCBkZWZhdWx0VmFsdWUpO1xufVxuXG4vKipcbiAqIFBlcnNpc3RzIEpTT04tc2VyaWFsaXphYmxlIGB2YWx1ZWAgdW5kZXIgYGtleWAgdmlhIHBsYXRmb3JtIHN0b3JhZ2UsIGZhbGxpbmdcbiAqIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAuIE5ldmVyIHRocm93cyBvbiBzdG9yYWdlIHVuYXZhaWxhYmlsaXR5LlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gc2F2ZVN0YXRlPFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uc2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIHJldHVybiBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5zZXQoa2V5LCB2YWx1ZSkpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5LCB2YWx1ZSk7XG4gIHJldHVybiB2YWx1ZTtcbn1cblxuLyoqIERlbGV0ZXMgYGtleWAgZnJvbSBwbGF0Zm9ybSBzdG9yYWdlIChvciBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjaykuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gZGVsZXRlU3RhdGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmRlbGV0ZSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5kZWxldGUoa2V5KSk7XG4gICAgICByZXR1cm47XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB0cnkge1xuICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpbiBvcGFxdWUgaWZyYW1lcy5cbiAgfVxufVxuXG5mdW5jdGlvbiBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiB2b2lkIHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIHdyaXRlTG9jYWxTdG9yYWdlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBmb3IgKGNvbnN0IFtrLCB2XSBvZiBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KSkge1xuICAgICAgaWYgKHYgIT09IHVuZGVmaW5lZCkgd3JpdGVMb2NhbFN0b3JhZ2Uoaywgdik7XG4gICAgfVxuICB9XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogUHJvbWlzZTx2b2lkPiB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICBhd2FpdCBzYXZlU3RhdGUob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPilcbiAgICAgICAgLmZpbHRlcigoWywgdl0pID0+IHYgIT09IHVuZGVmaW5lZClcbiAgICAgICAgLm1hcCgoW2ssIHZdKSA9PiBzYXZlU3RhdGUoaywgdikpLFxuICAgICk7XG4gIH1cbn1cblxuLyoqXG4gKiBSZWdpc3RlcnMgYW4gYXV0by1zYXZlIGNhbGxiYWNrIHVzaW5nIGBwaWxsb3dmb3J0LnN0b3JhZ2Uub25BdXRvU2F2ZWAgd2hlblxuICogYXZhaWxhYmxlLCBvciBmYWxscyBiYWNrIHRvIGB2aXNpYmlsaXR5Y2hhbmdlYCwgYHBhZ2VoaWRlYCwgYW5kIGEgcGVyaW9kaWNcbiAqIHRpbWVyIHdyaXRpbmcgdGhyb3VnaCBgc2F2ZVN0YXRlYC4gUmV0dXJucyBgdW5zdWJzY3JpYmUoKWAuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiByZWdpc3RlckF1dG9TYXZlKFxuICBjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjayxcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zID0ge30sXG4pOiAoKSA9PiB2b2lkIHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/Lm9uQXV0b1NhdmUgJiYgIXRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIHN0b3JhZ2Uub25BdXRvU2F2ZShhc3luYyAocmVhc29uKSA9PiB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgICAgIHJldHVybiB1bmRlZmluZWQ7XG4gICAgICB9XG4gICAgICAvLyBNaXJyb3IgdG8gbG9jYWxTdG9yYWdlIChjYXVnaHQgbm8tb3AgaW4gcmVhbCBQaWxsb3dmb3J0IGdhbWUgaWZyYW1lcylcbiAgICAgIC8vIHNvIGhvc3RsZXNzIGlmcmFtZXMgc3RpbGwgcGVyc2lzdCBpZiBubyBlYXJsaWVyIHJlYWQgdGltZWQgb3V0LCB3aGlsZVxuICAgICAgLy8gcmV0dXJuaW5nIGBkYXRhYCBwcmVzZXJ2ZXMgc3RvcmFnZS5qcydzIHNldEJhdGNoICsgZmx1c2hJbW1lZGlhdGUuXG4gICAgICBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKGRhdGEsIG9wdGlvbnMpO1xuICAgICAgcmV0dXJuIGRhdGE7XG4gICAgfSwgb3B0aW9ucyk7XG4gIH1cblxuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgY29uc3QgcnVuID0gYXN5bmMgKHJlYXNvbjogc3RyaW5nKSA9PiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgIH0gY2F0Y2ggKGVycm9yKSB7XG4gICAgICBjb25zb2xlLmVycm9yKCdbd2ViLWtpdF0gYXV0by1zYXZlOicsIGVycm9yKTtcbiAgICB9XG4gIH07XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IGxpc3RlbmVyT3B0cyA9IHtzaWduYWw6IGFib3J0LnNpZ25hbH07XG4gIGNvbnN0IGRvYyA9IChnbG9iYWxUaGlzIGFzIHtkb2N1bWVudD86IERvY3VtZW50fSkuZG9jdW1lbnQ7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGRvYz8uYWRkRXZlbnRMaXN0ZW5lcihcbiAgICAndmlzaWJpbGl0eWNoYW5nZScsXG4gICAgKCkgPT4ge1xuICAgICAgaWYgKGRvYz8udmlzaWJpbGl0eVN0YXRlID09PSAnaGlkZGVuJykgdm9pZCBydW4oJ3Zpc2liaWxpdHljaGFuZ2UnKTtcbiAgICB9LFxuICAgIGxpc3RlbmVyT3B0cyxcbiAgKTtcbiAgd2luPy5hZGRFdmVudExpc3RlbmVyKCdwYWdlaGlkZScsICgpID0+IHZvaWQgcnVuKCdwYWdlaGlkZScpLCBsaXN0ZW5lck9wdHMpO1xuXG4gIGNvbnN0IHJhd0ludGVydmFsID0gb3B0aW9ucy5pbnRlcnZhbE1zID8/IDEwMDAwO1xuICBsZXQgdGltZXI6IFJldHVyblR5cGU8dHlwZW9mIHNldEludGVydmFsPiB8IG51bGwgPSBudWxsO1xuICBpZiAoTnVtYmVyLmlzRmluaXRlKHJhd0ludGVydmFsKSAmJiByYXdJbnRlcnZhbCA+IDApIHtcbiAgICBjb25zdCBjbGFtcGVkTXMgPSBNYXRoLm1heCgxMDAwLCByYXdJbnRlcnZhbCk7XG4gICAgdGltZXIgPSBzZXRJbnRlcnZhbCgoKSA9PiB2b2lkIHJ1bignaW50ZXJ2YWwnKSwgY2xhbXBlZE1zKTtcbiAgfVxuXG4gIHJldHVybiAoKSA9PiB7XG4gICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgIGFib3J0LmFib3J0KCk7XG4gICAgaWYgKHRpbWVyICE9PSBudWxsKSBjbGVhckludGVydmFsKHRpbWVyKTtcbiAgfTtcbn1cblxuLyoqXG4gKiBTaG93cyBvciB1cGRhdGVzIHRvdWNoIGNvbnRyb2xzIG9uIHBob25lcywgb3IgaGlkZXMgdGhlbSB3aGVuIGBudWxsYC5cbiAqIFNhZmUgbm8tb3Agd2hlbiB0aGUgdG91Y2gtZ2FtZXBhZCBzY3JpcHQgaXMgbm90IGxvYWRlZC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHNldFRvdWNoQ29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICAoXG4gICAgICBnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH1cbiAgICApLnBpbGxvd2ZvcnQ/LmdhbWVwYWQ/LnNldENvbnRyb2xzKGNvbnRyb2xzKTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGlmIHRvdWNoLWdhbWVwYWQgaG9zdCBzY3JpcHQgaXMgdW5hdmFpbGFibGUuXG4gIH1cbn1cbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgRW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBwbHVtYmluZyBmb3IgUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogSGFuZGxlcyBmaXJzdC1nZXN0dXJlIEF1ZGlvQ29udGV4dCB1bmxvY2ssIGlmcmFtZS1zYWZlIGBmZXRjaChzdHJpbmcpYCBhdWRpb1xuICogbG9hZGluZywgbG9vcGluZyBCR00gd2l0aCBjcm9zc2ZhZGUvc3RvcCwgcmF0ZS1saW1pdGVkIG9uZS1zaG90IFNGWCwgdm9sdW1lXG4gKiBidXNlcywgYW5kIG9wdGlvbmFsIG11dGUgcGVyc2lzdGVuY2UuIENvbnRhaW5zIG5vIHByZXNldCBzb3VuZHM7IGV4cG9zZXNcbiAqIGBjb250ZXh0YCBhbmQgYHNmeEdhaW5gL2BiZ21HYWluYCBzbyBnYW1lcyB3aXRoIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzIGNhblxuICogY29ubmVjdCBpbnRvIHRoZSBzYW1lIHVubG9ja2VkLCBtdXRlLWF3YXJlIGJ1cy5cbiAqL1xuXG5pbXBvcnQge2xvYWRTdGF0ZSwgc2F2ZVN0YXRlfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcblxuLyoqIE9wdGlvbnMgZm9yIGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvT3B0aW9ucyB7XG4gIC8qKiBJbml0aWFsIEJHTSBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC41LiAqL1xuICBiZ21Wb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIFNGWCBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC44LiAqL1xuICBzZnhWb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIG11dGUgc3RhdGUgKG92ZXJyaWRkZW4gaWYgYG11dGVTdG9yYWdlS2V5YCBoYXMgYSBzYXZlZCB2YWx1ZSkuICovXG4gIG11dGVkPzogYm9vbGVhbjtcbiAgLyoqIFdoZW4gc2V0LCBsb2FkcyBhbmQgcGVyc2lzdHMgdGhlIG11dGUgYm9vbGVhbiB1bmRlciB0aGlzIHN0b3JhZ2Uga2V5LiAqL1xuICBtdXRlU3RvcmFnZUtleT86IHN0cmluZztcbiAgLyoqIERlZmF1bHQgbWluaW11bSBtcyBiZXR3ZWVuIGlkZW50aWNhbCBTRlggcGxheXMuIERlZmF1bHQgNDAuICovXG4gIGRlZmF1bHRTZnhNaW5HYXBNcz86IG51bWJlcjtcbiAgLyoqIFRlc3QgaG9vayBmb3Igc3VwcGx5aW5nIGEgZmFrZSBBdWRpb0NvbnRleHQuICovXG4gIGNyZWF0ZUNvbnRleHQ/OiAoKSA9PiBBdWRpb0NvbnRleHQ7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHRoZSBtb25vdG9uaWMgY2xvY2sgKG1zKS4gRGVmYXVsdHMgdG8gYHBlcmZvcm1hbmNlLm5vd2AuICovXG4gIG5vdz86ICgpID0+IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlCZ20oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQmdtUGxheU9wdGlvbnMge1xuICBsb29wPzogYm9vbGVhbjtcbiAgLyoqIFBlci10cmFjayBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIE9wdGlvbmFsIGZhZGUtaW4vb3V0IGR1cmF0aW9uIGluIG1zLiBEZWZhdWx0IDAuICovXG4gIGZhZGVNcz86IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlTZngoKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgU2Z4UGxheU9wdGlvbnMge1xuICAvKiogUGVyLXBsYXkgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBCYXNlIHBsYXliYWNrIHJhdGUuIERlZmF1bHQgMS4gKi9cbiAgcmF0ZT86IG51bWJlcjtcbiAgLyoqIFJhbmRvbSBcdTAwQjEgcGxheWJhY2sgcmF0ZSBzcHJlYWQgKGUuZy4gMC4wOCBcdTIxOTIgW3JhdGUtMC4wOCwgcmF0ZSswLjA4XSkuICovXG4gIGppdHRlcj86IG51bWJlcjtcbiAgLyoqIE1pbmltdW0gbXMgYmV0d2VlbiBwbGF5cyBvZiB0aGUgc2FtZSBrZXkuIERlZmF1bHRzIHRvIGBkZWZhdWx0U2Z4TWluR2FwTXNgLiAqL1xuICBtaW5HYXBNcz86IG51bWJlcjtcbn1cblxuLyoqIEhhbmRsZSByZXR1cm5lZCBieSBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb01hbmFnZXIge1xuICAvKiogVW5sb2NrZWQgQXVkaW9Db250ZXh0IChudWxsIGJlZm9yZSBmaXJzdCB1bmxvY2sgb3Igd2hlbiB1bnN1cHBvcnRlZCkuICovXG4gIHJlYWRvbmx5IGNvbnRleHQ6IEF1ZGlvQ29udGV4dCB8IG51bGw7XG4gIC8qKiBCR00gZ2FpbiBidXMgZm9yIGN1c3RvbSByb3V0aW5nLiAqL1xuICByZWFkb25seSBiZ21HYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBTRlggZ2FpbiBidXMgZm9yIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzLiAqL1xuICByZWFkb25seSBzZnhHYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBMYXppbHkgY3JlYXRlcyBhbmQgcmVzdW1lcyB0aGUgQXVkaW9Db250ZXh0OyBzYWZlIHRvIGNhbGwgcmVwZWF0ZWRseS4gKi9cbiAgdW5sb2NrKCk6IFByb21pc2U8dm9pZD47XG4gIC8qKiBQcmVsb2FkcyBuYW1lZCBhdWRpbyBVUkxzIGluIHBhcmFsbGVsOyBuZXZlciByZWplY3RzIG9uIG1pc3NpbmcgZmlsZXMuICovXG4gIGxvYWQoXG4gICAgdHJhY2tzOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmcgfCBVUkw+LFxuICApOiBQcm9taXNlPHtsb2FkZWQ6IHN0cmluZ1tdOyBmYWlsZWQ6IHN0cmluZ1tdfT47XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGxvb3BpbmcgQkdNLiAqL1xuICBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBCZ21QbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhY3RpdmUgQkdNICh3aXRoIG9wdGlvbmFsIGZhZGUtb3V0IGluIG1zKS4gKi9cbiAgc3RvcEJnbShmYWRlTXM/OiBudW1iZXIpOiB2b2lkO1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBhIG9uZS1zaG90IFNGWC4gKi9cbiAgcGxheVNmeChrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogU2Z4UGxheU9wdGlvbnMpOiB2b2lkO1xuICBzZXRNdXRlZChtdXRlZDogYm9vbGVhbik6IHZvaWQ7XG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbjtcbiAgaXNNdXRlZCgpOiBib29sZWFuO1xuICBzZXRCZ21Wb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICBzZXRTZnhWb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICAvKiogU3RvcHMgYXVkaW8sIHJlbW92ZXMgZ2VzdHVyZSBsaXN0ZW5lcnMsIGFuZCBjbG9zZXMgdGhlIEF1ZGlvQ29udGV4dC4gKi9cbiAgZGlzcG9zZSgpOiB2b2lkO1xufVxuXG5mdW5jdGlvbiBjbGFtcDAxKHY6IG51bWJlcik6IG51bWJlciB7XG4gIHJldHVybiBOdW1iZXIuaXNGaW5pdGUodikgPyBNYXRoLm1pbigxLCBNYXRoLm1heCgwLCB2KSkgOiAwO1xufVxuXG5hc3luYyBmdW5jdGlvbiByZWFkU2F2ZWRNdXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTxib29sZWFuIHwgbnVsbD4ge1xuICBjb25zdCB2YWwgPSBhd2FpdCBsb2FkU3RhdGU8Ym9vbGVhbiB8IG51bGw+KGtleSwgbnVsbCk7XG4gIHJldHVybiB0eXBlb2YgdmFsID09PSAnYm9vbGVhbicgPyB2YWwgOiBudWxsO1xufVxuXG5mdW5jdGlvbiB3cml0ZVNhdmVkTXV0ZShrZXk6IHN0cmluZywgbXV0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgdm9pZCBzYXZlU3RhdGUoa2V5LCBtdXRlZCk7XG59XG5cbi8qKiBDcmVhdGVzIGFuIGVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gbWFuYWdlciB3aXRoIGF1dG9tYXRpYyBnZXN0dXJlIHVubG9jay4gKi9cbmV4cG9ydCBmdW5jdGlvbiBjcmVhdGVBdWRpbyhvcHRpb25zOiBBdWRpb09wdGlvbnMgPSB7fSk6IEF1ZGlvTWFuYWdlciB7XG4gIGxldCBiZ21Wb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuYmdtVm9sdW1lID8/IDAuNSk7XG4gIGxldCBzZnhWb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuc2Z4Vm9sdW1lID8/IDAuOCk7XG4gIGxldCBtdXRlZCA9IEJvb2xlYW4ob3B0aW9ucy5tdXRlZCA/PyBmYWxzZSk7XG4gIGNvbnN0IG11dGVTdG9yYWdlS2V5ID0gb3B0aW9ucy5tdXRlU3RvcmFnZUtleTtcbiAgY29uc3QgZGVmYXVsdFNmeE1pbkdhcE1zID0gTWF0aC5tYXgoMCwgb3B0aW9ucy5kZWZhdWx0U2Z4TWluR2FwTXMgPz8gNDApO1xuICBjb25zdCBub3cgPSBvcHRpb25zLm5vdyA/PyAoKCkgPT4gcGVyZm9ybWFuY2Uubm93KCkpO1xuXG4gIGxldCBjdHg6IEF1ZGlvQ29udGV4dCB8IG51bGwgPSBudWxsO1xuICBsZXQgbWFzdGVyR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBzZnhHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgbGV0IG11dGVFeHBsaWNpdGx5U2V0ID0gZmFsc2U7XG5cbiAgY29uc3QgcmF3Qnl0ZXMgPSBuZXcgTWFwPHN0cmluZywgQXJyYXlCdWZmZXI+KCk7XG4gIGNvbnN0IGRlY29kZWQgPSBuZXcgTWFwPHN0cmluZywgQXVkaW9CdWZmZXI+KCk7XG4gIGNvbnN0IHBlbmRpbmdMb2FkcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPHZvaWQ+PigpO1xuICBjb25zdCByZWdpc3RlcmVkS2V5cyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICBjb25zdCBwZW5kaW5nRGVjb2RlcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4+KCk7XG4gIGNvbnN0IGxhc3RTZnhBdCA9IG5ldyBNYXA8c3RyaW5nLCBudW1iZXI+KCk7XG5cbiAgbGV0IGN1cnJlbnRCZ206IHtcbiAgICBrZXk6IHN0cmluZztcbiAgICBzb3VyY2U6IEF1ZGlvQnVmZmVyU291cmNlTm9kZTtcbiAgICBnYWluOiBHYWluTm9kZTtcbiAgfSB8IG51bGwgPSBudWxsO1xuICBsZXQgcGVuZGluZ0JnbToge2tleTogc3RyaW5nOyBvcHRzOiBCZ21QbGF5T3B0aW9uc30gfCBudWxsID0gbnVsbDtcbiAgbGV0IGxvYWRpbmdCZ21LZXk6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2VuZXJhdGlvbiA9IDA7XG5cbiAgaWYgKG11dGVTdG9yYWdlS2V5KSB7XG4gICAgdm9pZCByZWFkU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5KS50aGVuKChzYXZlZCkgPT4ge1xuICAgICAgaWYgKCFkaXNwb3NlZCAmJiAhbXV0ZUV4cGxpY2l0bHlTZXQgJiYgc2F2ZWQgIT09IG51bGwpIHtcbiAgICAgICAgbXV0ZWQgPSBzYXZlZDtcbiAgICAgICAgc3luY0dhaW5zKCk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBzeW5jR2FpbnMoKTogdm9pZCB7XG4gICAgaWYgKG1hc3RlckdhaW4pIG1hc3RlckdhaW4uZ2Fpbi52YWx1ZSA9IG11dGVkID8gMCA6IDE7XG4gICAgaWYgKGJnbUdhaW4pIGJnbUdhaW4uZ2Fpbi52YWx1ZSA9IGJnbVZvbHVtZTtcbiAgICBpZiAoc2Z4R2Fpbikgc2Z4R2Fpbi5nYWluLnZhbHVlID0gc2Z4Vm9sdW1lO1xuICB9XG5cbiAgZnVuY3Rpb24gZW5zdXJlQ29udGV4dCgpOiBBdWRpb0NvbnRleHQgfCBudWxsIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGlmIChjdHgpIHJldHVybiBjdHg7XG4gICAgY29uc3QgY3RvciA9XG4gICAgICBvcHRpb25zLmNyZWF0ZUNvbnRleHQgPz9cbiAgICAgICgoKSA9PiB7XG4gICAgICAgIGNvbnN0IEF1ZGlvQ3R4ID1cbiAgICAgICAgICBnbG9iYWxUaGlzLkF1ZGlvQ29udGV4dCA/P1xuICAgICAgICAgIChnbG9iYWxUaGlzIGFzIHt3ZWJraXRBdWRpb0NvbnRleHQ/OiB0eXBlb2YgQXVkaW9Db250ZXh0fSlcbiAgICAgICAgICAgIC53ZWJraXRBdWRpb0NvbnRleHQ7XG4gICAgICAgIGlmICghQXVkaW9DdHgpIHRocm93IG5ldyBFcnJvcignQXVkaW9Db250ZXh0IHVuYXZhaWxhYmxlJyk7XG4gICAgICAgIHJldHVybiBuZXcgQXVkaW9DdHgoKTtcbiAgICAgIH0pO1xuICAgIHRyeSB7XG4gICAgICBjdHggPSBjdG9yKCk7XG4gICAgICBtYXN0ZXJHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgc2Z4R2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBzZnhHYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBtYXN0ZXJHYWluLmNvbm5lY3QoY3R4LmRlc3RpbmF0aW9uKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9IGNhdGNoIHtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiBmZXRjaEJ5dGVzKHVybDogc3RyaW5nIHwgVVJMKTogUHJvbWlzZTxBcnJheUJ1ZmZlciB8IG51bGw+IHtcbiAgICB0cnkge1xuICAgICAgLy8gUGxhaW4gc3RyaW5nIGZldGNoKCkgd29ya3MgaW5zaWRlIHRoZSBibG9iOiBwcmV2aWV3IGlmcmFtZSBicmlkZ2UuXG4gICAgICBjb25zdCByZXMgPSBhd2FpdCBmZXRjaChTdHJpbmcodXJsKSk7XG4gICAgICBpZiAoIXJlcy5vaykgcmV0dXJuIG51bGw7XG4gICAgICByZXR1cm4gYXdhaXQgcmVzLmFycmF5QnVmZmVyKCk7XG4gICAgfSBjYXRjaCB7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiByZXNvbHZlQnVmZmVyKGtleU9yVXJsOiBzdHJpbmcpOiBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgY29uc3QgY2FjaGVkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChjYWNoZWQpIHJldHVybiBjYWNoZWQ7XG4gICAgY29uc3QgaW5mbGlnaHQgPSBwZW5kaW5nRGVjb2Rlcy5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChpbmZsaWdodCkgcmV0dXJuIGluZmxpZ2h0O1xuXG4gICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICB0cnkge1xuICAgICAgICBjb25zdCBwZW5kaW5nTG9hZCA9IHBlbmRpbmdMb2Fkcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAocGVuZGluZ0xvYWQpIHtcbiAgICAgICAgICBhd2FpdCBwZW5kaW5nTG9hZDtcbiAgICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGFmdGVyTG9hZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoYWZ0ZXJMb2FkKSByZXR1cm4gYWZ0ZXJMb2FkO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm4gbnVsbDtcbiAgICAgICAgbGV0IGJ5dGVzID0gcmF3Qnl0ZXMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKCFieXRlcykge1xuICAgICAgICAgIGlmIChyZWdpc3RlcmVkS2V5cy5oYXMoa2V5T3JVcmwpKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBmZXRjaGVkID0gYXdhaXQgZmV0Y2hCeXRlcyhrZXlPclVybCk7XG4gICAgICAgICAgaWYgKCFmZXRjaGVkIHx8IGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBieXRlcyA9IGZldGNoZWQ7XG4gICAgICAgIH1cbiAgICAgICAgLy8gU2xpY2Ugc28gZGVjb2RlQXVkaW9EYXRhIGRldGFjaGluZyB0aGUgYnVmZmVyIGRvZXMgbm90IGNvcnJ1cHQgY2FjaGUuXG4gICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGF1ZGlvQ3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIGRlY29kZWQuc2V0KGtleU9yVXJsLCBidWYpO1xuICAgICAgICByZXR1cm4gYnVmO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIHJldHVybiBudWxsO1xuICAgICAgfSBmaW5hbGx5IHtcbiAgICAgICAgcGVuZGluZ0RlY29kZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgIH1cbiAgICB9KSgpO1xuICAgIHBlbmRpbmdEZWNvZGVzLnNldChrZXlPclVybCwgdGFzayk7XG4gICAgcmV0dXJuIHRhc2s7XG4gIH1cblxuICBmdW5jdGlvbiBzdG9wQmdtKGZhZGVNcyA9IDApOiB2b2lkIHtcbiAgICBiZ21HZW5lcmF0aW9uKys7XG4gICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgaWYgKCFjdXJyZW50QmdtKSByZXR1cm47XG4gICAgY29uc3QgYWN0aXZlID0gY3VycmVudEJnbTtcbiAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICB0cnkge1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgY3R4ICYmIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5jYW5jZWxTY2hlZHVsZWRWYWx1ZXM/Lih0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKGFjdGl2ZS5nYWluLmdhaW4udmFsdWUsIHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCgpO1xuICAgICAgfVxuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gU291cmNlIG1heSBhbHJlYWR5IGhhdmUgZW5kZWQuXG4gICAgfVxuICB9XG5cbiAgZnVuY3Rpb24gc3RhcnRCZ21Ob3coa2V5OiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zLCBnZW46IG51bWJlcik6IHZvaWQge1xuICAgIGxvYWRpbmdCZ21LZXkgPSBrZXk7XG4gICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleSkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICBpZiAoZ2VuID09PSBiZ21HZW5lcmF0aW9uICYmIGxvYWRpbmdCZ21LZXkgPT09IGtleSkge1xuICAgICAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICAgIH1cbiAgICAgIGlmIChkaXNwb3NlZCB8fCBnZW4gIT09IGJnbUdlbmVyYXRpb24gfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFiZ21HYWluKSB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmIChjdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICAgIHBlbmRpbmdCZ20gPSB7a2V5LCBvcHRzfTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBjb25zdCB0YXJnZXRWb2wgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgIHNvdXJjZS5sb29wID0gb3B0cy5sb29wID8/IHRydWU7XG4gICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChiZ21HYWluKTtcbiAgICAgIGNvbnN0IGZhZGVNcyA9IE1hdGgubWF4KDAsIG9wdHMuZmFkZU1zID8/IDApO1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKDAsIHQpO1xuICAgICAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUodGFyZ2V0Vm9sLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSB0YXJnZXRWb2w7XG4gICAgICB9XG4gICAgICBzb3VyY2Uub25lbmRlZCA9ICgpID0+IHtcbiAgICAgICAgaWYgKGN1cnJlbnRCZ20/LnNvdXJjZSA9PT0gc291cmNlKSB7XG4gICAgICAgICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgICAgIH1cbiAgICAgIH07XG4gICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIGN1cnJlbnRCZ20gPSB7a2V5LCBzb3VyY2UsIGdhaW59O1xuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucyA9IHt9KTogdm9pZCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgaWYgKGN1cnJlbnRCZ20/LmtleSA9PT0ga2V5T3JVcmwgfHwgbG9hZGluZ0JnbUtleSA9PT0ga2V5T3JVcmwpIHJldHVybjtcbiAgICBzdG9wQmdtKG9wdHMuZmFkZU1zID8/IDApO1xuICAgIGNvbnN0IGdlbiA9ICsrYmdtR2VuZXJhdGlvbjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgcGVuZGluZ0JnbSA9IHtrZXk6IGtleU9yVXJsLCBvcHRzfTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgc3RhcnRCZ21Ob3coa2V5T3JVcmwsIG9wdHMsIGdlbik7XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiB1bmxvY2soKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuO1xuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGF3YWl0IGF1ZGlvQ3R4LnJlc3VtZSgpO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAncnVubmluZycpIHtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBpZiAocGVuZGluZ0JnbSAmJiAhZGlzcG9zZWQpIHtcbiAgICAgICAgY29uc3Qge2tleSwgb3B0c30gPSBwZW5kaW5nQmdtO1xuICAgICAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICAgICAgc3RhcnRCZ21Ob3coa2V5LCBvcHRzLCBiZ21HZW5lcmF0aW9uKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgaWYgKHdpbj8uYWRkRXZlbnRMaXN0ZW5lcikge1xuICAgIGNvbnN0IG9uR2VzdHVyZSA9ICgpID0+IHtcbiAgICAgIHZvaWQgdW5sb2NrKCk7XG4gICAgfTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgfVxuXG4gIHJldHVybiB7XG4gICAgZ2V0IGNvbnRleHQoKSB7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0sXG4gICAgZ2V0IGJnbUdhaW4oKSB7XG4gICAgICByZXR1cm4gYmdtR2FpbjtcbiAgICB9LFxuICAgIGdldCBzZnhHYWluKCkge1xuICAgICAgcmV0dXJuIHNmeEdhaW47XG4gICAgfSxcbiAgICB1bmxvY2ssXG4gICAgYXN5bmMgbG9hZCh0cmFja3MpIHtcbiAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIHtsb2FkZWQ6IFtdLCBmYWlsZWQ6IE9iamVjdC5rZXlzKHRyYWNrcyl9O1xuICAgICAgY29uc3QgbG9hZGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgY29uc3QgZmFpbGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICAgIE9iamVjdC5lbnRyaWVzKHRyYWNrcykubWFwKChba2V5LCB1cmxdKSA9PiB7XG4gICAgICAgICAgcmVnaXN0ZXJlZEtleXMuYWRkKGtleSk7XG4gICAgICAgICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICAgICAgICBjb25zdCBieXRlcyA9IGF3YWl0IGZldGNoQnl0ZXModXJsKTtcbiAgICAgICAgICAgIGlmICghYnl0ZXMgfHwgZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgaWYgKGN0eCkge1xuICAgICAgICAgICAgICB0cnkge1xuICAgICAgICAgICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGN0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICAgICAgICAgIGlmIChkaXNwb3NlZCkge1xuICAgICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgZGVjb2RlZC5zZXQoa2V5LCBidWYpO1xuICAgICAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9IGNhdGNoIHtcbiAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICAgICAgcmF3Qnl0ZXMuc2V0KGtleSwgYnl0ZXMpO1xuICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICB9KSgpO1xuICAgICAgICAgIGNvbnN0IHRyYWNrZWQgPSB0YXNrLmZpbmFsbHkoKCkgPT4ge1xuICAgICAgICAgICAgaWYgKHBlbmRpbmdMb2Fkcy5nZXQoa2V5KSA9PT0gdHJhY2tlZCkge1xuICAgICAgICAgICAgICBwZW5kaW5nTG9hZHMuZGVsZXRlKGtleSk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfSk7XG4gICAgICAgICAgcGVuZGluZ0xvYWRzLnNldChrZXksIHRyYWNrZWQpO1xuICAgICAgICAgIHJldHVybiB0cmFja2VkO1xuICAgICAgICB9KSxcbiAgICAgICk7XG4gICAgICByZXR1cm4ge2xvYWRlZCwgZmFpbGVkfTtcbiAgICB9LFxuICAgIHBsYXlCZ20sXG4gICAgc3RvcEJnbSxcbiAgICBwbGF5U2Z4KGtleU9yVXJsLCBvcHRzID0ge30pIHtcbiAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCkgcmV0dXJuO1xuICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJyB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgY29uc3QgbWluR2FwID0gb3B0cy5taW5HYXBNcyA/PyBkZWZhdWx0U2Z4TWluR2FwTXM7XG4gICAgICBjb25zdCB0ID0gbm93KCk7XG4gICAgICBjb25zdCBwcmV2ID0gbGFzdFNmeEF0LmdldChrZXlPclVybCk7XG4gICAgICBpZiAobWluR2FwID4gMCAmJiBwcmV2ICE9PSB1bmRlZmluZWQgJiYgdCAtIHByZXYgPCBtaW5HYXApIHJldHVybjtcbiAgICAgIGxhc3RTZnhBdC5zZXQoa2V5T3JVcmwsIHQpO1xuXG4gICAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5T3JVcmwpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQgfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICAgIGNvbnN0IGJhc2VSYXRlID0gb3B0cy5yYXRlID8/IDE7XG4gICAgICAgIGNvbnN0IGppdHRlciA9IG9wdHMuaml0dGVyID8/IDA7XG4gICAgICAgIGlmIChzb3VyY2UucGxheWJhY2tSYXRlKSB7XG4gICAgICAgICAgc291cmNlLnBsYXliYWNrUmF0ZS52YWx1ZSA9XG4gICAgICAgICAgICBqaXR0ZXIgPiAwXG4gICAgICAgICAgICAgID8gTWF0aC5tYXgoMC4yNSwgYmFzZVJhdGUgKyAoTWF0aC5yYW5kb20oKSAqIDIgLSAxKSAqIGppdHRlcilcbiAgICAgICAgICAgICAgOiBiYXNlUmF0ZTtcbiAgICAgICAgfVxuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgICAgZ2Fpbi5jb25uZWN0KHNmeEdhaW4pO1xuICAgICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIH0pO1xuICAgIH0sXG4gICAgc2V0TXV0ZWQobmV4dCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSBCb29sZWFuKG5leHQpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgfSxcbiAgICB0b2dnbGVNdXRlKCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSAhbXV0ZWQ7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICAgIHJldHVybiBtdXRlZDtcbiAgICB9LFxuICAgIGlzTXV0ZWQ6ICgpID0+IG11dGVkLFxuICAgIHNldEJnbVZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIGJnbVZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgc2V0U2Z4Vm9sdW1lKHZvbHVtZSkge1xuICAgICAgc2Z4Vm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBkaXNwb3NlKCkge1xuICAgICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgICAgc3RvcEJnbSgpO1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGNvbnN0IHRvQ2xvc2UgPSBjdHg7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgbWFzdGVyR2FpbiA9IG51bGw7XG4gICAgICBiZ21HYWluID0gbnVsbDtcbiAgICAgIHNmeEdhaW4gPSBudWxsO1xuICAgICAgdm9pZCB0b0Nsb3NlPy5jbG9zZT8uKCkuY2F0Y2goKCkgPT4ge30pO1xuICAgIH0sXG4gIH07XG59XG4iLCAiaW1wb3J0IHsgY3JlYXRlQXVkaW8gfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvJztcblxuZXhwb3J0IGNvbnN0IGF1ZGlvID0gY3JlYXRlQXVkaW8oe1xuICBiZ21Wb2x1bWU6IDAuMzgsXG4gIHNmeFZvbHVtZTogMC42NSxcbiAgbXV0ZVN0b3JhZ2VLZXk6ICduZXV0cm9waGlsX25ldF9tdXRlJyxcbiAgZGVmYXVsdFNmeE1pbkdhcE1zOiA0NSxcbn0pO1xuXG5sZXQgbG9hZGVkID0gZmFsc2U7XG5cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBwcmVsb2FkQXVkaW9Bc3NldHMoKTogUHJvbWlzZTx2b2lkPiB7XG4gIGlmIChsb2FkZWQpIHJldHVybjtcbiAgbG9hZGVkID0gdHJ1ZTtcbiAgYXdhaXQgYXVkaW8ubG9hZCh7XG4gICAgYmdtOiAnYXNzZXRzL2F1ZGlvL2JnbV9taWNyb2Jpby5tcDMnLFxuICAgIGFjaWQ6ICdhc3NldHMvYXVkaW8vc2Z4X2FjaWQud2F2JyxcbiAgICBuZXQ6ICdhc3NldHMvYXVkaW8vc2Z4X25ldF9kZXRvbmF0ZS53YXYnLFxuICAgIHBvcDogJ2Fzc2V0cy9hdWRpby9zZnhfYmFjdGVyaWFfcG9wLndhdicsXG4gICAgc3BvcmU6ICdhc3NldHMvYXVkaW8vc2Z4X3Nwb3JlX2J1cnN0LndhdicsXG4gICAgd2FybjogJ2Fzc2V0cy9hdWRpby9zZnhfaW5mbGFtbWF0aW9uX3dhcm4ud2F2JyxcbiAgICBldmVudDogJ2Fzc2V0cy9hdWRpby9zZnhfZXZlbnRfY3VlLndhdicsXG4gICAgZGVwbG95OiAnYXNzZXRzL2F1ZGlvL3NmeF9kZXBsb3kud2F2JyxcbiAgICBvdmVyY2xvY2s6ICdhc3NldHMvYXVkaW8vc2Z4X292ZXJjbG9jay53YXYnLFxuICAgIHZpY3Rvcnk6ICdhc3NldHMvYXVkaW8vc2Z4X3ZpY3Rvcnkud2F2JyxcbiAgICBnYW1lb3ZlcjogJ2Fzc2V0cy9hdWRpby9zZnhfZ2FtZW92ZXIud2F2JyxcbiAgfSk7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiB1bmxvY2tBbmRTdGFydEJnbSgpOiB2b2lkIHtcbiAgYXVkaW8udW5sb2NrKCk7XG4gIHZvaWQgcHJlbG9hZEF1ZGlvQXNzZXRzKCkudGhlbigoKSA9PiB7XG4gICAgYXVkaW8ucGxheUJnbSgnYmdtJywgeyBsb29wOiB0cnVlLCB2b2x1bWU6IDAuMzYsIGZhZGVNczogNjAwIH0pO1xuICB9KTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIHBsYXlTZngoXG4gIGtleTogJ2FjaWQnIHwgJ25ldCcgfCAncG9wJyB8ICdzcG9yZScgfCAnd2FybicgfCAnZXZlbnQnIHwgJ2RlcGxveScgfCAnb3ZlcmNsb2NrJyB8ICd2aWN0b3J5JyB8ICdnYW1lb3ZlcicsXG4gIG9wdHM/OiB7IHZvbHVtZT86IG51bWJlcjsgcmF0ZT86IG51bWJlcjsgaml0dGVyPzogbnVtYmVyOyBtaW5HYXBNcz86IG51bWJlciB9XG4pOiB2b2lkIHtcbiAgaWYgKCFsb2FkZWQpIHJldHVybjtcbiAgYXVkaW8ucGxheVNmeChrZXksIG9wdHMpO1xufVxuIiwgImltcG9ydCB7IFBhdGhvZ2VuS2luZCB9IGZyb20gJy4vdHlwZXMnO1xuXG5leHBvcnQgY29uc3QgQVJFTkFfVyA9IDEyODA7XG5leHBvcnQgY29uc3QgQVJFTkFfSCA9IDcyMDtcblxuZXhwb3J0IGNvbnN0IERFUExPWV9DT1NUID0gMzU7XG5leHBvcnQgY29uc3QgTUFYX05FVVRST1BISUxTID0gODtcbmV4cG9ydCBjb25zdCBNQVhfQVRQID0gMTYwO1xuZXhwb3J0IGNvbnN0IFNUQVJUSU5HX0FUUCA9IDEwMDtcbmV4cG9ydCBjb25zdCBCQVNFX0FUUF9SRUdFTiA9IDcuNTsgLy8gcGVyIHNlY29uZFxuXG5leHBvcnQgY29uc3QgT1ZFUkNMT0NLX0NPU1QgPSAzMDtcbmV4cG9ydCBjb25zdCBPVkVSQ0xPQ0tfRFVSQVRJT04gPSA2LjA7XG5leHBvcnQgY29uc3QgT1ZFUkNMT0NLX0NPT0xET1dOID0gMTQuMDtcbmV4cG9ydCBjb25zdCBPVkVSQ0xPQ0tfSU5GTEFNTUFUSU9OX1BFUl9TRUMgPSAyLjA7XG5cbmV4cG9ydCBjb25zdCBORVVUUk9QSElMX1JBTkdFID0gMjQ1O1xuZXhwb3J0IGNvbnN0IE5FVVRST1BISUxfRklSRV9DT09MRE9XTiA9IDAuNTY7XG5leHBvcnQgY29uc3QgTkVVVFJPUEhJTF9TUEVFRCA9IDE0NTtcbmV4cG9ydCBjb25zdCBORVVUUk9QSElMX0FDSURfRE1HID0gMjI7XG5leHBvcnQgY29uc3QgTkVVVFJPUEhJTF9BQ0lEX1NQRUVEID0gNDYwO1xuZXhwb3J0IGNvbnN0IE5FVVRST1BISUxfU0NPUkNIX0RJU1QgPSA3MjtcblxuZXhwb3J0IGNvbnN0IE5FVF9SQURJVVMgPSAxMTg7XG5leHBvcnQgY29uc3QgTkVUX1NDT1JDSF9SQURJVVMgPSAxNDg7XG5leHBvcnQgY29uc3QgTkVUX0RVUkFUSU9OID0gMTMuNTtcbmV4cG9ydCBjb25zdCBORVRfRFBTID0gMzA7XG5leHBvcnQgY29uc3QgTkVUX1NMT1dfRkFDVE9SID0gMC4yMjsgLy8gNzglIHNsb3dcbmV4cG9ydCBjb25zdCBORVRfQkFTRV9JTkZMQU1NQVRJT04gPSA3O1xuZXhwb3J0IGNvbnN0IE5FVF9USVNTVUVfU0NPUkNIX0RNRyA9IDE4O1xuZXhwb3J0IGNvbnN0IE5FVF9USVNTVUVfU0NPUkNIX0lORkxBTSA9IDguNTtcblxuZXhwb3J0IGNvbnN0IERFUE9UX1JBRElVUyA9IDY0O1xuZXhwb3J0IGNvbnN0IERFUE9UX1BPU0lUSU9OUyA9IFtcbiAgeyB4OiAxNzAsIHk6IDIyNSB9LFxuICB7IHg6IDE3MCwgeTogNDk1IH0sXG5dO1xuXG4vLyAxMiBoZWFsdGh5IGxpdmluZyB0aXNzdWUgY2VsbHMgYXJyYW5nZWQgaW4gYSBjcmlzcCBvcmdhbmljIGhleGFnb25hbCBiZWRcbmV4cG9ydCBjb25zdCBUSVNTVUVfTEFZT1VUID0gW1xuICAvLyBJbm5lciBjb3JlIHJpbmdcbiAgeyB4OiAzOTAsIHk6IDI4MCB9LFxuICB7IHg6IDM5MCwgeTogNDQwIH0sXG4gIHsgeDogNDk1LCB5OiAyMTUgfSxcbiAgeyB4OiA0OTUsIHk6IDM2MCB9LFxuICB7IHg6IDQ5NSwgeTogNTA1IH0sXG4gIC8vIE1pZC1mcm9udCByaW5nXG4gIHsgeDogNjA1LCB5OiAyODAgfSxcbiAgeyB4OiA2MDUsIHk6IDQ0MCB9LFxuICB7IHg6IDcxNSwgeTogMjE1IH0sXG4gIHsgeDogNzE1LCB5OiAzNjAgfSxcbiAgeyB4OiA3MTUsIHk6IDUwNSB9LFxuICAvLyBSZWFyIHNhZmVndWFyZCBjZWxsc1xuICB7IHg6IDI4NSwgeTogMzYwIH0sXG4gIHsgeDogODI1LCB5OiAzNjAgfSxcbl07XG5cbmV4cG9ydCBpbnRlcmZhY2UgUGF0aG9nZW5Db25maWcge1xuICBocDogbnVtYmVyO1xuICBzcGVlZDogbnVtYmVyO1xuICByYWRpdXM6IG51bWJlcjtcbiAgdGlzc3VlRHBzOiBudW1iZXI7XG4gIHNjb3JlOiBudW1iZXI7XG4gIGF0cFJld2FyZDogbnVtYmVyO1xuICBzY2FsZTogbnVtYmVyO1xuICB0ZXh0dXJlOiBzdHJpbmc7XG59XG5cbmV4cG9ydCBjb25zdCBQQVRIT0dFTl9DT05GSUdTOiBSZWNvcmQ8UGF0aG9nZW5LaW5kLCBQYXRob2dlbkNvbmZpZz4gPSB7XG4gIHN0YW5kYXJkOiB7XG4gICAgaHA6IDQ2LFxuICAgIHNwZWVkOiA3OCxcbiAgICByYWRpdXM6IDIwLFxuICAgIHRpc3N1ZURwczogMTEsXG4gICAgc2NvcmU6IDI1LFxuICAgIGF0cFJld2FyZDogNixcbiAgICBzY2FsZTogMC4yNSxcbiAgICB0ZXh0dXJlOiAnYmFjdGVyaXVtX3N0YW5kYXJkJyxcbiAgfSxcbiAgc3BvcmU6IHtcbiAgICBocDogODYsXG4gICAgc3BlZWQ6IDU2LFxuICAgIHJhZGl1czogMjQsXG4gICAgdGlzc3VlRHBzOiAxNCxcbiAgICBzY29yZTogNTAsXG4gICAgYXRwUmV3YXJkOiAxMCxcbiAgICBzY2FsZTogMC4yNCxcbiAgICB0ZXh0dXJlOiAnYmFjdGVyaXVtX3Nwb3JlJyxcbiAgfSxcbiAgbWluaV9zcG9yZToge1xuICAgIGhwOiAyMCxcbiAgICBzcGVlZDogMTEyLFxuICAgIHJhZGl1czogMTIsXG4gICAgdGlzc3VlRHBzOiA3LFxuICAgIHNjb3JlOiAxMixcbiAgICBhdHBSZXdhcmQ6IDIsXG4gICAgc2NhbGU6IDAuMTMsXG4gICAgdGV4dHVyZTogJ2JhY3Rlcml1bV9zcG9yZScsXG4gIH0sXG4gIG5lY3JvdGljOiB7XG4gICAgaHA6IDExNSxcbiAgICBzcGVlZDogNDgsXG4gICAgcmFkaXVzOiAyNixcbiAgICB0aXNzdWVEcHM6IDE4LFxuICAgIHNjb3JlOiA2NSxcbiAgICBhdHBSZXdhcmQ6IDEyLFxuICAgIHNjYWxlOiAwLjI1LFxuICAgIHRleHR1cmU6ICdiYWN0ZXJpdW1fbmVjcm90aWMnLFxuICB9LFxufTtcblxuZXhwb3J0IGludGVyZmFjZSBXYXZlRGVmaW5pdGlvbiB7XG4gIHdhdmU6IG51bWJlcjtcbiAgdGl0bGU6IHN0cmluZztcbiAgc3Bhd25zOiBBcnJheTx7IGtpbmQ6IFBhdGhvZ2VuS2luZDsgY291bnQ6IG51bWJlcjsgaW50ZXJ2YWw6IG51bWJlcjsgZGVsYXk6IG51bWJlciB9Pjtcbn1cblxuZXhwb3J0IGNvbnN0IFdBVkVTOiBXYXZlRGVmaW5pdGlvbltdID0gW1xuICB7XG4gICAgd2F2ZTogMSxcbiAgICB0aXRsZTogJ0luaXRpYWwgQnJlYWNoJyxcbiAgICBzcGF3bnM6IFtcbiAgICAgIHsga2luZDogJ3N0YW5kYXJkJywgY291bnQ6IDEwLCBpbnRlcnZhbDogMS41NSwgZGVsYXk6IDAuNiB9LFxuICAgIF0sXG4gIH0sXG4gIHtcbiAgICB3YXZlOiAyLFxuICAgIHRpdGxlOiAnU3BvcmUgSW5maWx0cmF0aW9uJyxcbiAgICBzcGF3bnM6IFtcbiAgICAgIHsga2luZDogJ3N0YW5kYXJkJywgY291bnQ6IDEwLCBpbnRlcnZhbDogMS4zNSwgZGVsYXk6IDAuNSB9LFxuICAgICAgeyBraW5kOiAnc3BvcmUnLCBjb3VudDogNCwgaW50ZXJ2YWw6IDMuMSwgZGVsYXk6IDMuMCB9LFxuICAgIF0sXG4gIH0sXG4gIHtcbiAgICB3YXZlOiAzLFxuICAgIHRpdGxlOiAnTmVjcm90aWMgQWR2YW5jZScsXG4gICAgc3Bhd25zOiBbXG4gICAgICB7IGtpbmQ6ICdzdGFuZGFyZCcsIGNvdW50OiAxMiwgaW50ZXJ2YWw6IDEuMjUsIGRlbGF5OiAwLjQgfSxcbiAgICAgIHsga2luZDogJ3Nwb3JlJywgY291bnQ6IDUsIGludGVydmFsOiAyLjgsIGRlbGF5OiAyLjUgfSxcbiAgICAgIHsga2luZDogJ25lY3JvdGljJywgY291bnQ6IDMsIGludGVydmFsOiA0LjUsIGRlbGF5OiA1LjAgfSxcbiAgICBdLFxuICB9LFxuICB7XG4gICAgd2F2ZTogNCxcbiAgICB0aXRsZTogJ0Jpb2ZpbG0gU3VyZ2UnLFxuICAgIHNwYXduczogW1xuICAgICAgeyBraW5kOiAnc3RhbmRhcmQnLCBjb3VudDogMTYsIGludGVydmFsOiAxLjAsIGRlbGF5OiAwLjQgfSxcbiAgICAgIHsga2luZDogJ3Nwb3JlJywgY291bnQ6IDcsIGludGVydmFsOiAyLjQsIGRlbGF5OiAyLjAgfSxcbiAgICAgIHsga2luZDogJ25lY3JvdGljJywgY291bnQ6IDQsIGludGVydmFsOiAzLjgsIGRlbGF5OiA0LjAgfSxcbiAgICBdLFxuICB9LFxuICB7XG4gICAgd2F2ZTogNSxcbiAgICB0aXRsZTogJ1NlcHRpYyBUaWRlJyxcbiAgICBzcGF3bnM6IFtcbiAgICAgIHsga2luZDogJ3N0YW5kYXJkJywgY291bnQ6IDE4LCBpbnRlcnZhbDogMC44OCwgZGVsYXk6IDAuMyB9LFxuICAgICAgeyBraW5kOiAnc3BvcmUnLCBjb3VudDogOSwgaW50ZXJ2YWw6IDIuMCwgZGVsYXk6IDEuOCB9LFxuICAgICAgeyBraW5kOiAnbmVjcm90aWMnLCBjb3VudDogNiwgaW50ZXJ2YWw6IDMuMiwgZGVsYXk6IDMuNSB9LFxuICAgIF0sXG4gIH0sXG4gIHtcbiAgICB3YXZlOiA2LFxuICAgIHRpdGxlOiAnQ3JpdGljYWwgT3V0YnJlYWsnLFxuICAgIHNwYXduczogW1xuICAgICAgeyBraW5kOiAnc3RhbmRhcmQnLCBjb3VudDogMjIsIGludGVydmFsOiAwLjc4LCBkZWxheTogMC4zIH0sXG4gICAgICB7IGtpbmQ6ICdzcG9yZScsIGNvdW50OiAxMCwgaW50ZXJ2YWw6IDEuOCwgZGVsYXk6IDEuNCB9LFxuICAgICAgeyBraW5kOiAnbmVjcm90aWMnLCBjb3VudDogOCwgaW50ZXJ2YWw6IDIuOCwgZGVsYXk6IDIuNSB9LFxuICAgIF0sXG4gIH0sXG5dO1xuIiwgImltcG9ydCB7IGF1ZGlvLCB1bmxvY2tBbmRTdGFydEJnbSB9IGZyb20gJy4vYXVkaW8nO1xuaW1wb3J0IHsgR2FtZVN0YXRlU25hcHNob3QsIFRhY3RpY2FsTW9kZSB9IGZyb20gJy4vdHlwZXMnO1xuXG5leHBvcnQgaW50ZXJmYWNlIEh1ZENhbGxiYWNrcyB7XG4gIG9uU3RhcnQ6ICgpID0+IHZvaWQ7XG4gIG9uUGF1c2VUb2dnbGU6ICgpID0+IHZvaWQ7XG4gIG9uUmVzdGFydDogKCkgPT4gdm9pZDtcbiAgb25Nb2RlU2VsZWN0OiAobW9kZTogVGFjdGljYWxNb2RlKSA9PiB2b2lkO1xuICBvbk92ZXJjbG9jazogKCkgPT4gdm9pZDtcbn1cblxuZXhwb3J0IGNsYXNzIEh1ZENvbnRyb2xsZXIge1xuICBwcml2YXRlIGNhbGxiYWNrczogSHVkQ2FsbGJhY2tzO1xuICBwcml2YXRlIGlzQ29hcnNlUG9pbnRlcjogYm9vbGVhbjtcblxuICBwcml2YXRlIGh1ZFRvcCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtdG9wJykhO1xuICBwcml2YXRlIGh1ZEJvdHRvbSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtYm90dG9tJykhO1xuICBwcml2YXRlIG1vZGFsVGl0bGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbW9kYWwtdGl0bGUnKSE7XG4gIHByaXZhdGUgbW9kYWxQYXVzZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdtb2RhbC1wYXVzZScpITtcbiAgcHJpdmF0ZSBtb2RhbEVuZCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdtb2RhbC1lbmQnKSE7XG5cbiAgcHJpdmF0ZSBidG5TdGFydCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tc3RhcnQnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSB0aXRsZUhpZ2hzY29yZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0aXRsZS1oaWdoc2NvcmUnKSE7XG4gIHByaXZhdGUgYnRuUmVzdW1lID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1yZXN1bWUnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5QYXVzZVJlc3RhcnQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXBhdXNlLXJlc3RhcnQnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5QbGF5QWdhaW4gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXBsYXktYWdhaW4nKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcblxuICBwcml2YXRlIGJ0bk11dGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLW11dGUnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5QYXVzZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tcGF1c2UnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5SZXN0YXJ0VG9wID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1yZXN0YXJ0LXRvcCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIHByaXZhdGUgYnRuRGVwbG95ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1tb2RlLWRlcGxveScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGJ0bk5ldCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tbW9kZS1uZXQnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5Nb3ZlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1tb2RlLW1vdmUnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5PdmVyY2xvY2sgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLW92ZXJjbG9jaycpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIG92ZXJjbG9ja1N1YiA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdvdmVyY2xvY2stc3ViJykhO1xuXG4gIHByaXZhdGUgZWxXYXZlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC13YXZlJykhO1xuICBwcml2YXRlIGVsQXRwID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1hdHAnKSE7XG4gIHByaXZhdGUgZWxVbml0cyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtdW5pdHMnKSE7XG4gIHByaXZhdGUgZWxTY29yZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtc2NvcmUnKSE7XG4gIHByaXZhdGUgZWxIZWFsdGhQY3QgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWhlYWx0aC1wY3QnKSE7XG4gIHByaXZhdGUgZWxJbmZsYW1QY3QgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWluZmxhbS1wY3QnKSE7XG4gIHByaXZhdGUgYmFySGVhbHRoID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2Jhci1oZWFsdGgnKSE7XG4gIHByaXZhdGUgYmFySW5mbGFtID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2Jhci1pbmZsYW1tYXRpb24nKSE7XG4gIHByaXZhdGUgZ2F1Z2VzUGFuZWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZ2F1Z2VzLXBhbmVsJykhO1xuICBwcml2YXRlIGV2ZW50QmFubmVyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2V2ZW50LWJhbm5lcicpITtcbiAgcHJpdmF0ZSBoaW50U3RyaXAgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaGludC1zdHJpcCcpITtcblxuICBwcml2YXRlIGVuZEtpY2tlciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdlbmQta2lja2VyJykhO1xuICBwcml2YXRlIGVuZFRpdGxlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2VuZC10aXRsZScpITtcbiAgcHJpdmF0ZSBlbmRSZWFzb24gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZW5kLXJlYXNvbicpITtcbiAgcHJpdmF0ZSBlbmRTY29yZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdlbmQtc2NvcmUnKSE7XG4gIHByaXZhdGUgZW5kV2F2ZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdlbmQtd2F2ZScpITtcbiAgcHJpdmF0ZSBlbmRIZWFsdGggPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZW5kLWhlYWx0aCcpITtcbiAgcHJpdmF0ZSBlbmRLaWxscyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdlbmQta2lsbHMnKSE7XG5cbiAgcHJpdmF0ZSBsYXN0U2NyZWVuID0gJyc7XG5cbiAgY29uc3RydWN0b3IoY2FsbGJhY2tzOiBIdWRDYWxsYmFja3MpIHtcbiAgICB0aGlzLmNhbGxiYWNrcyA9IGNhbGxiYWNrcztcbiAgICB0aGlzLmlzQ29hcnNlUG9pbnRlciA9IHdpbmRvdy5tYXRjaE1lZGlhPy4oJyhwb2ludGVyOiBjb2Fyc2UpJykubWF0Y2hlcyA/PyBmYWxzZTtcbiAgICB0aGlzLmJpbmRFdmVudHMoKTtcbiAgICB0aGlzLnN5bmNNdXRlQnV0dG9uKCk7XG4gIH1cblxuICBwdWJsaWMgc2V0UmVhZHkoaGlnaFNjb3JlOiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLmJ0blN0YXJ0LmRpc2FibGVkID0gZmFsc2U7XG4gICAgdGhpcy5idG5TdGFydC50ZXh0Q29udGVudCA9ICdTVEFSVCBERUZFTlNFJztcbiAgICBpZiAoaGlnaFNjb3JlID4gMCkge1xuICAgICAgdGhpcy50aXRsZUhpZ2hzY29yZS50ZXh0Q29udGVudCA9IGBCRVNUIFNDT1JFOiAke2hpZ2hTY29yZX1gO1xuICAgICAgdGhpcy50aXRsZUhpZ2hzY29yZS5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGJpbmRFdmVudHMoKTogdm9pZCB7XG4gICAgdGhpcy5idG5TdGFydC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIGlmICh0aGlzLmJ0blN0YXJ0LmRpc2FibGVkKSByZXR1cm47XG4gICAgICB1bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgdGhpcy5jYWxsYmFja3Mub25TdGFydCgpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5SZXN1bWUuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmNhbGxiYWNrcy5vblBhdXNlVG9nZ2xlKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0blBhdXNlUmVzdGFydC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICB0aGlzLmNhbGxiYWNrcy5vblJlc3RhcnQoKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuUGxheUFnYWluLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIHRoaXMuY2FsbGJhY2tzLm9uUmVzdGFydCgpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5QYXVzZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuY2FsbGJhY2tzLm9uUGF1c2VUb2dnbGUoKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuUmVzdGFydFRvcC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICB0aGlzLmNhbGxiYWNrcy5vblJlc3RhcnQoKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuTXV0ZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIGF1ZGlvLnVubG9jaygpO1xuICAgICAgYXVkaW8udG9nZ2xlTXV0ZSgpO1xuICAgICAgdGhpcy5zeW5jTXV0ZUJ1dHRvbigpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5EZXBsb3kuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmNhbGxiYWNrcy5vbk1vZGVTZWxlY3QoJ2RlcGxveScpKTtcbiAgICB0aGlzLmJ0bk5ldC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY2FsbGJhY2tzLm9uTW9kZVNlbGVjdCgnbmV0JykpO1xuICAgIHRoaXMuYnRuTW92ZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY2FsbGJhY2tzLm9uTW9kZVNlbGVjdCgnbW92ZScpKTtcbiAgICB0aGlzLmJ0bk92ZXJjbG9jay5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY2FsbGJhY2tzLm9uT3ZlcmNsb2NrKCkpO1xuICB9XG5cbiAgcHJpdmF0ZSBzeW5jTXV0ZUJ1dHRvbigpOiB2b2lkIHtcbiAgICB0aGlzLmJ0bk11dGUudGV4dENvbnRlbnQgPSBhdWRpby5pc011dGVkKCkgPyAnTVVURUQnIDogJ1NGWCBPTic7XG4gIH1cblxuICBwdWJsaWMgcmVuZGVyKHN0YXRlOiBHYW1lU3RhdGVTbmFwc2hvdCk6IHZvaWQge1xuICAgIC8vIFRvZ2dsZSBzY3JlZW5zIGNsZWFubHlcbiAgICBpZiAoc3RhdGUuc2NyZWVuICE9PSB0aGlzLmxhc3RTY3JlZW4pIHtcbiAgICAgIHRoaXMubGFzdFNjcmVlbiA9IHN0YXRlLnNjcmVlbjtcbiAgICAgIHRoaXMubW9kYWxUaXRsZS5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCBzdGF0ZS5zY3JlZW4gIT09ICd0aXRsZScpO1xuICAgICAgdGhpcy5tb2RhbFBhdXNlLmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsIHN0YXRlLnNjcmVlbiAhPT0gJ3BhdXNlZCcpO1xuICAgICAgY29uc3QgaXNFbmQgPSBzdGF0ZS5zY3JlZW4gPT09ICdnYW1lb3ZlcicgfHwgc3RhdGUuc2NyZWVuID09PSAndmljdG9yeSc7XG4gICAgICB0aGlzLm1vZGFsRW5kLmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsICFpc0VuZCk7XG4gICAgICBjb25zdCBzaG93SHVkID0gc3RhdGUuc2NyZWVuID09PSAncGxheWluZycgfHwgc3RhdGUuc2NyZWVuID09PSAncGF1c2VkJztcbiAgICAgIHRoaXMuaHVkVG9wLmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsICFzaG93SHVkKTtcbiAgICAgIHRoaXMuaHVkQm90dG9tLmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsICFzaG93SHVkKTtcblxuICAgICAgaWYgKGlzRW5kKSB7XG4gICAgICAgIGNvbnN0IHdvbiA9IHN0YXRlLnNjcmVlbiA9PT0gJ3ZpY3RvcnknO1xuICAgICAgICB0aGlzLmVuZEtpY2tlci50ZXh0Q29udGVudCA9IHdvbiA/ICdIT1NUIE9SR0FOIFBSRVNFUlZFRCcgOiAnT1JHQU4gRkFJTFVSRSc7XG4gICAgICAgIHRoaXMuZW5kS2lja2VyLnN0eWxlLmNvbG9yID0gd29uID8gJyMyZGQ0YmYnIDogJyNmZjNiNWMnO1xuICAgICAgICB0aGlzLmVuZFRpdGxlLnRleHRDb250ZW50ID0gd29uID8gJ0RFRkVOU0UgU1VDQ0VTU0ZVTCcgOiAnVElTU1VFIENPTExBUFNFJztcbiAgICAgICAgdGhpcy5lbmRSZWFzb24udGV4dENvbnRlbnQgPVxuICAgICAgICAgIHN0YXRlLmVuZFJlYXNvbiB8fFxuICAgICAgICAgICh3b25cbiAgICAgICAgICAgID8gJ0FsbCA2IGJhY3RlcmlhbCB3YXZlcyBuZXV0cmFsaXplZCB3aXRoIGhvc3Qgb3JnYW4gaW50YWN0LidcbiAgICAgICAgICAgIDogJ1BhdGhvZ2VucyBvciBydW5hd2F5IENvbGxhdGVyYWwgSW5mbGFtbWF0aW9uIG92ZXJ3aGVsbWVkIHRoZSB0aXNzdWUgYmVkLicpO1xuICAgICAgICB0aGlzLmVuZFNjb3JlLnRleHRDb250ZW50ID0gYCR7c3RhdGUuc2NvcmV9YDtcbiAgICAgICAgdGhpcy5lbmRXYXZlLnRleHRDb250ZW50ID0gYCR7c3RhdGUud2F2ZX0gLyAke3N0YXRlLnRvdGFsV2F2ZXN9YDtcbiAgICAgICAgdGhpcy5lbmRIZWFsdGgudGV4dENvbnRlbnQgPSBgJHtNYXRoLnJvdW5kKHN0YXRlLmhvc3RIZWFsdGgpfSVgO1xuICAgICAgICB0aGlzLmVuZEtpbGxzLnRleHRDb250ZW50ID0gYCR7c3RhdGUua2lsbHN9YDtcbiAgICAgIH1cbiAgICAgIGlmIChzdGF0ZS5zY3JlZW4gPT09ICd0aXRsZScgJiYgc3RhdGUuaGlnaFNjb3JlID4gMCkge1xuICAgICAgICB0aGlzLnRpdGxlSGlnaHNjb3JlLnRleHRDb250ZW50ID0gYEJFU1QgU0NPUkU6ICR7c3RhdGUuaGlnaFNjb3JlfWA7XG4gICAgICAgIHRoaXMudGl0bGVIaWdoc2NvcmUuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgaWYgKHN0YXRlLnNjcmVlbiAhPT0gJ3BsYXlpbmcnICYmIHN0YXRlLnNjcmVlbiAhPT0gJ3BhdXNlZCcpIHtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICB0aGlzLmVsV2F2ZS50ZXh0Q29udGVudCA9IGAke3N0YXRlLndhdmV9IC8gJHtzdGF0ZS50b3RhbFdhdmVzfWA7XG4gICAgdGhpcy5lbEF0cC50ZXh0Q29udGVudCA9IGAke01hdGguZmxvb3Ioc3RhdGUuYXRwKX1gO1xuICAgIHRoaXMuZWxVbml0cy50ZXh0Q29udGVudCA9IGAke3N0YXRlLm5ldXRyb3BoaWxzfSAvICR7c3RhdGUubWF4TmV1dHJvcGhpbHN9YDtcbiAgICB0aGlzLmVsU2NvcmUudGV4dENvbnRlbnQgPSBgJHtzdGF0ZS5zY29yZX1gO1xuXG4gICAgY29uc3QgaGVhbHRoUGN0ID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oMTAwLCBNYXRoLnJvdW5kKHN0YXRlLmhvc3RIZWFsdGgpKSk7XG4gICAgY29uc3QgaW5mbGFtUGN0ID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oMTAwLCBNYXRoLnJvdW5kKHN0YXRlLmluZmxhbW1hdGlvbikpKTtcbiAgICB0aGlzLmVsSGVhbHRoUGN0LnRleHRDb250ZW50ID0gYCR7aGVhbHRoUGN0fSVgO1xuICAgIHRoaXMuZWxJbmZsYW1QY3QudGV4dENvbnRlbnQgPSBgJHtpbmZsYW1QY3R9JWA7XG4gICAgdGhpcy5iYXJIZWFsdGguc3R5bGUud2lkdGggPSBgJHtoZWFsdGhQY3R9JWA7XG4gICAgdGhpcy5iYXJJbmZsYW0uc3R5bGUud2lkdGggPSBgJHtpbmZsYW1QY3R9JWA7XG4gICAgdGhpcy5nYXVnZXNQYW5lbC5jbGFzc0xpc3QudG9nZ2xlKCdpbmZsYW1tYXRpb24tY3JpdGljYWwnLCBpbmZsYW1QY3QgPj0gNjUpO1xuXG4gICAgLy8gU3RhZ2UgZXZlbnQgYmFubmVyXG4gICAgaWYgKHN0YXRlLmFjdGl2ZUV2ZW50KSB7XG4gICAgICB0aGlzLmV2ZW50QmFubmVyLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicsICdldmVudC1jYXBpbGxhcnknLCAnZXZlbnQtb3h5Z2VuJywgJ2V2ZW50LW51dHJpZW50Jyk7XG4gICAgICBpZiAoc3RhdGUuYWN0aXZlRXZlbnQua2luZCA9PT0gJ2NhcGlsbGFyeV9idXJzdCcpIHtcbiAgICAgICAgdGhpcy5ldmVudEJhbm5lci5jbGFzc0xpc3QuYWRkKCdldmVudC1jYXBpbGxhcnknKTtcbiAgICAgIH0gZWxzZSBpZiAoc3RhdGUuYWN0aXZlRXZlbnQua2luZCA9PT0gJ294eWdlbl9kcm9wJykge1xuICAgICAgICB0aGlzLmV2ZW50QmFubmVyLmNsYXNzTGlzdC5hZGQoJ2V2ZW50LW94eWdlbicpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy5ldmVudEJhbm5lci5jbGFzc0xpc3QuYWRkKCdldmVudC1udXRyaWVudCcpO1xuICAgICAgfVxuICAgICAgdGhpcy5ldmVudEJhbm5lci50ZXh0Q29udGVudCA9IGAke3N0YXRlLmFjdGl2ZUV2ZW50LmxhYmVsfSAoJHtNYXRoLmNlaWwoc3RhdGUuYWN0aXZlRXZlbnQucmVtYWluaW5nKX1zKSBcdTIwMTQgJHtzdGF0ZS5hY3RpdmVFdmVudC5kZXNjcmlwdGlvbn1gO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmV2ZW50QmFubmVyLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIH1cblxuICAgIC8vIE1vZGUgYWN0aXZlIHN0YXRlXG4gICAgdGhpcy5idG5EZXBsb3kuY2xhc3NMaXN0LnRvZ2dsZSgnYWN0aXZlJywgc3RhdGUubW9kZSA9PT0gJ2RlcGxveScpO1xuICAgIHRoaXMuYnRuTmV0LmNsYXNzTGlzdC50b2dnbGUoJ2FjdGl2ZScsIHN0YXRlLm1vZGUgPT09ICduZXQnKTtcbiAgICB0aGlzLmJ0bk1vdmUuY2xhc3NMaXN0LnRvZ2dsZSgnYWN0aXZlJywgc3RhdGUubW9kZSA9PT0gJ21vdmUnKTtcblxuICAgIC8vIE92ZXJjbG9jayBidXR0b24gc3RhdGVcbiAgICBpZiAoc3RhdGUub3ZlcmNsb2NrUmVtYWluaW5nID4gMCkge1xuICAgICAgdGhpcy5idG5PdmVyY2xvY2suY2xhc3NMaXN0LmFkZCgnYWN0aXZlJyk7XG4gICAgICB0aGlzLmJ0bk92ZXJjbG9jay5jbGFzc0xpc3QucmVtb3ZlKCdyZWFkeScpO1xuICAgICAgdGhpcy5idG5PdmVyY2xvY2suZGlzYWJsZWQgPSB0cnVlO1xuICAgICAgdGhpcy5vdmVyY2xvY2tTdWIudGV4dENvbnRlbnQgPSBgQUNUSVZFICR7c3RhdGUub3ZlcmNsb2NrUmVtYWluaW5nLnRvRml4ZWQoMSl9c2A7XG4gICAgfSBlbHNlIGlmIChzdGF0ZS5vdmVyY2xvY2tDb29sZG93biA+IDApIHtcbiAgICAgIHRoaXMuYnRuT3ZlcmNsb2NrLmNsYXNzTGlzdC5yZW1vdmUoJ2FjdGl2ZScsICdyZWFkeScpO1xuICAgICAgdGhpcy5idG5PdmVyY2xvY2suZGlzYWJsZWQgPSB0cnVlO1xuICAgICAgdGhpcy5vdmVyY2xvY2tTdWIudGV4dENvbnRlbnQgPSBgQ0QgJHtNYXRoLmNlaWwoc3RhdGUub3ZlcmNsb2NrQ29vbGRvd24pfXNgO1xuICAgIH0gZWxzZSB7XG4gICAgICBjb25zdCBjYW5BZmZvcmQgPSBzdGF0ZS5hdHAgPj0gMzAgJiYgc3RhdGUubmV1dHJvcGhpbHMgPiAwO1xuICAgICAgdGhpcy5idG5PdmVyY2xvY2suY2xhc3NMaXN0LnJlbW92ZSgnYWN0aXZlJyk7XG4gICAgICB0aGlzLmJ0bk92ZXJjbG9jay5jbGFzc0xpc3QudG9nZ2xlKCdyZWFkeScsIGNhbkFmZm9yZCk7XG4gICAgICB0aGlzLmJ0bk92ZXJjbG9jay5kaXNhYmxlZCA9ICFjYW5BZmZvcmQ7XG4gICAgICB0aGlzLm92ZXJjbG9ja1N1Yi50ZXh0Q29udGVudCA9ICczMCBBVFAnO1xuICAgIH1cblxuICAgIC8vIER5bmFtaWMgY29udGV4dHVhbCBoaW50ICh0b3VjaCB2cyBkZXNrdG9wKVxuICAgIGlmICh0aGlzLmlzQ29hcnNlUG9pbnRlcikge1xuICAgICAgaWYgKHN0YXRlLm1vZGUgPT09ICdkZXBsb3knKSB7XG4gICAgICAgIHRoaXMuaGludFN0cmlwLnRleHRDb250ZW50ID0gJ1RhcCBvcGVuIHNwYWNlIHRvIGRlcGxveSBOZXV0cm9waGlsICgzNSBBVFApIFx1MjAyMiBUYXAgYSB1bml0IHRvIHNlbGVjdCBpdCc7XG4gICAgICB9IGVsc2UgaWYgKHN0YXRlLm1vZGUgPT09ICduZXQnKSB7XG4gICAgICAgIHRoaXMuaGludFN0cmlwLnRleHRDb250ZW50ID0gJ1RhcCBhbnkgTmV1dHJvcGhpbCB0byBkZXRvbmF0ZSBhIG5lb24tZ29sZCBETkEgTkVUIHRyYXAgKGF2b2lkIHNjb3JjaGluZyB0ZWFsIHRpc3N1ZSEpJztcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMuaGludFN0cmlwLnRleHRDb250ZW50ID0gJ1RhcCBhIE5ldXRyb3BoaWwsIHRoZW4gdGFwIGRlc3RpbmF0aW9uIG9yIG1pbnQgUmVzdGluZyBEZXBvdCB0byBjb29sIGluZmxhbW1hdGlvbic7XG4gICAgICB9XG4gICAgfSBlbHNlIHtcbiAgICAgIGlmIChzdGF0ZS5tb2RlID09PSAnZGVwbG95Jykge1xuICAgICAgICB0aGlzLmhpbnRTdHJpcC50ZXh0Q29udGVudCA9XG4gICAgICAgICAgJ0NsaWNrIHRvIGRlcGxveSBOZXV0cm9waGlsICgzNSBBVFApIFx1MjAyMiBSaWdodC1jbGljayB1bml0IG9yIFtRXSB0byBkZXRvbmF0ZSBETkEgTkVUIFx1MjAyMiBQYXJrIGluIG1pbnQgRGVwb3RzIHRvIGNvb2wnO1xuICAgICAgfSBlbHNlIGlmIChzdGF0ZS5tb2RlID09PSAnbmV0Jykge1xuICAgICAgICB0aGlzLmhpbnRTdHJpcC50ZXh0Q29udGVudCA9XG4gICAgICAgICAgJ05FVCBUUkFQIE1PREU6IENsaWNrIGFueSBOZXV0cm9waGlsIHRvIGRldG9uYXRlIHN0aWNreSBnb2xkIEROQSB3ZWIgKHJlZCByaW5nID0gdGlzc3VlIHNjb3JjaCByaXNrKSc7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLmhpbnRTdHJpcC50ZXh0Q29udGVudCA9XG4gICAgICAgICAgJ01PVkUgLyBSRVNUIE1PREU6IENsaWNrIGEgTmV1dHJvcGhpbCwgdGhlbiBjbGljayB0YXJnZXQgc3BvdCBvciBtaW50IFJlc3RpbmcgRGVwb3QgdG8gdmVudCBpbmZsYW1tYXRpb24nO1xuICAgICAgfVxuICAgIH1cbiAgfVxufVxuIiwgImltcG9ydCB7IGxvYWRTdGF0ZSwgc2F2ZVN0YXRlIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5cbmNvbnN0IEhJR0hfU0NPUkVfS0VZID0gJ25ldXRyb3BoaWxfaGlnaF9zY29yZSc7XG5cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBsb2FkSGlnaFNjb3JlKCk6IFByb21pc2U8bnVtYmVyPiB7XG4gIGNvbnN0IHZhbCA9IGF3YWl0IGxvYWRTdGF0ZTxudW1iZXI+KEhJR0hfU0NPUkVfS0VZLCAwKTtcbiAgcmV0dXJuIE51bWJlci5pc0Zpbml0ZSh2YWwpICYmIHZhbCA+IDAgPyBNYXRoLmZsb29yKHZhbCkgOiAwO1xufVxuXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gc2F2ZUhpZ2hTY29yZShzY29yZTogbnVtYmVyKTogUHJvbWlzZTxudW1iZXI+IHtcbiAgY29uc3QgY3VycmVudCA9IGF3YWl0IGxvYWRIaWdoU2NvcmUoKTtcbiAgY29uc3QgbmV4dCA9IE1hdGgubWF4KGN1cnJlbnQsIE1hdGguZmxvb3Ioc2NvcmUpKTtcbiAgaWYgKG5leHQgPiBjdXJyZW50KSB7XG4gICAgYXdhaXQgc2F2ZVN0YXRlKEhJR0hfU0NPUkVfS0VZLCBuZXh0KTtcbiAgfVxuICByZXR1cm4gbmV4dDtcbn1cbiJdLAogICJtYXBwaW5ncyI6ICI7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7O0FBQUE7QUFBQTtBQUFBLGFBQU8sVUFBVSxXQUFXO0FBQUE7QUFBQTs7O0FDQTVCLE1BQUFBLGlCQUFtQjs7O0FDQW5CLHNCQUFtQjs7O0FDNERuQixNQUFNLDBCQUEwQjtBQUdoQyxNQUFNLG1CQUFtQixvQkFBSSxRQUEyQjtBQUV4RCxXQUFTLGdCQUE4QztBQUNyRCxXQUFRLFdBQStDO0FBQUEsRUFDekQ7QUFFQSxXQUFTLGdCQUNQLFNBQ0EsSUFDWTtBQUNaLFFBQUksaUJBQWlCLElBQUksT0FBTyxHQUFHO0FBQ2pDLGFBQU8sUUFBUSxPQUFPLElBQUksTUFBTSx3QkFBd0IsQ0FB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
