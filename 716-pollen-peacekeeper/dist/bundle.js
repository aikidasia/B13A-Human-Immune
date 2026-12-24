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

  // ../tmp/pf-build-phaser-shim-lUsibM/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-lUsibM/phaser-global-shim.cjs"(exports, module) {
      module.exports = globalThis.Phaser;
    }
  });

  // src/main.ts
  var import_phaser3 = __toESM(require_phaser_global_shim());

  // src/scenes/BootScene.ts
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
    bgm: "assets/audio/bgm_calm_flow.mp3",
    sort_tolerance: "assets/audio/sfx_sort_tolerance.wav",
    sort_quarantine: "assets/audio/sfx_sort_quarantine.wav",
    gate_switch: "assets/audio/sfx_gate_switch.wav",
    histamine_boom: "assets/audio/sfx_histamine_boom.wav",
    desensitize: "assets/audio/sfx_desensitize.wav",
    heartbeat: "assets/audio/sfx_heartbeat.wav",
    wave_clear: "assets/audio/sfx_wave_clear.wav"
  };
  var GameAudio = class {
    manager;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.manager = createAudio({
        bgmVolume: 0.36,
        sfxVolume: 0.72,
        muteStorageKey: "pollen_peacekeeper_muted",
        defaultSfxMinGapMs: 45
      });
    }
    async init() {
      if (this.loaded) return;
      this.loaded = true;
      await this.manager.load(AUDIO_TRACKS);
    }
    unlockAndPlayBgm() {
      this.manager.unlock();
      if (!this.bgmStarted && this.loaded) {
        this.bgmStarted = true;
        this.manager.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 600 });
      }
    }
    playToleranceChime(streak) {
      const rate = Math.min(1.38, 0.98 + streak * 0.045);
      this.manager.playSfx("sort_tolerance", { volume: 0.72, rate, jitter: 0.03 });
    }
    playQuarantinePop(streak) {
      const rate = Math.min(1.28, 0.96 + streak * 0.035);
      this.manager.playSfx("sort_quarantine", { volume: 0.68, rate, jitter: 0.04 });
    }
    playGateSwitch(isTop) {
      this.manager.playSfx("gate_switch", {
        volume: 0.45,
        rate: isTop ? 1.12 : 0.9,
        minGapMs: 35
      });
    }
    playHistamineBoom() {
      this.manager.playSfx("histamine_boom", { volume: 0.85, rate: 0.95, jitter: 0.06 });
    }
    playDesensitizeWave() {
      this.manager.playSfx("desensitize", { volume: 0.88, rate: 1 });
    }
    playHeartbeat() {
      this.manager.playSfx("heartbeat", { volume: 0.28, rate: 1, minGapMs: 700 });
    }
    playWaveClear() {
      this.manager.playSfx("wave_clear", { volume: 0.82, rate: 1 });
    }
    toggleMute() {
      return this.manager.toggleMute();
    }
    isMuted() {
      return this.manager.isMuted();
    }
  };
  var gameAudio = new GameAudio();

  // src/scenes/BootScene.ts
  var BootScene = class extends import_phaser.default.Scene {
    constructor() {
      super("BootScene");
    }
    preload() {
      this.load.image("vascular_bg", "assets/backgrounds/vascular_bg.png");
      this.load.image("mast_cell", "assets/sprites/mast_cell.png");
      this.load.image("mast_cell_calm", "assets/sprites/mast_cell_calm.png");
      this.load.image("mast_cell_alarm", "assets/sprites/mast_cell_alarm.png");
      this.load.image("pollen", "assets/sprites/pollen.png");
      this.load.image("peanut", "assets/sprites/peanut.png");
      this.load.image("dander", "assets/sprites/dander.png");
      this.load.image("pathogen", "assets/sprites/pathogen.png");
      this.load.image("helminth", "assets/sprites/helminth.png");
    }
    create() {
      if (!this.textures.exists("soft_dot")) {
        const canvasTex = this.textures.createCanvas("soft_dot", 32, 32);
        if (canvasTex) {
          const ctx = canvasTex.getContext();
          const grad = ctx.createRadialGradient(16, 16, 1, 16, 16, 15);
          grad.addColorStop(0, "rgba(255,255,255,1)");
          grad.addColorStop(0.45, "rgba(255,255,255,0.7)");
          grad.addColorStop(1, "rgba(255,255,255,0)");
          ctx.fillStyle = grad;
          ctx.fillRect(0, 0, 32, 32);
          canvasTex.refresh();
        }
      }
      if (!this.textures.exists("sparkle_star")) {
        const canvasTex = this.textures.createCanvas("sparkle_star", 32, 32);
        if (canvasTex) {
          const ctx = canvasTex.getContext();
          ctx.translate(16, 16);
          ctx.fillStyle = "#ffffff";
          ctx.beginPath();
          for (let i = 0; i < 8; i++) {
            const r = i % 2 === 0 ? 14 : 4;
            const a = i * Math.PI / 4;
            const x = Math.cos(a) * r;
            const y = Math.sin(a) * r;
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.closePath();
          ctx.fill();
          canvasTex.refresh();
        }
      }
      void gameAudio.init();
      const fontsReady = document.fonts ? Promise.all([
        document.fonts.load('400 36px "LilitaOne"'),
        document.fonts.load('400 16px "VarelaRound"'),
        document.fonts.ready
      ]).catch(() => void 0) : Promise.resolve();
      fontsReady.then(() => {
        this.scene.start("GameScene");
      });
    }
  };

  // src/scenes/GameScene.ts
  var import_phaser2 = __toESM(require_phaser_global_shim());

  // src/config.ts
  var DEFAULT_RECORD = {
    schemaVersion: 1,
    bestScore: 0,
    highestWave: 1,
    bestToleranceLevel: 1
  };
  var PARTICLE_DEFS = {
    pollen: {
      kind: "pollen",
      name: "Golden Pollen",
      shortLabel: "POLLEN",
      textureKey: "pollen",
      isThreat: false,
      displaySize: 68,
      sourceBodyWidth: 247,
      accentColor: 16766287,
      points: 100
    },
    peanut: {
      kind: "peanut",
      name: "Peanut Protein",
      shortLabel: "PEANUT",
      textureKey: "peanut",
      isThreat: false,
      displaySize: 70,
      sourceBodyWidth: 236,
      accentColor: 16758605,
      points: 110
    },
    dander: {
      kind: "dander",
      name: "Pet Dander",
      shortLabel: "DANDER",
      textureKey: "dander",
      isThreat: false,
      displaySize: 72,
      sourceBodyWidth: 247,
      accentColor: 11789820,
      points: 115
    },
    pathogen: {
      kind: "pathogen",
      name: "Spiky Pathogen",
      shortLabel: "PATHOGEN",
      textureKey: "pathogen",
      isThreat: true,
      displaySize: 78,
      sourceBodyWidth: 210,
      accentColor: 16727409,
      points: 125
    },
    helminth: {
      kind: "helminth",
      name: "Helminth Parasite",
      shortLabel: "HELMINTH",
      textureKey: "helminth",
      isThreat: true,
      displaySize: 84,
      sourceBodyWidth: 218,
      accentColor: 12927733,
      points: 140
    }
  };
  var WAVES = [
    {
      waveNumber: 1,
      title: "Spring Breeze",
      subtitle: "Golden Pollen & Spiky Pathogens",
      targetSorts: 12,
      baseSpeed: 165,
      spawnIntervalMs: 1850,
      sensitivityRisePerSec: 1.8,
      allowedKinds: ["pollen", "pathogen"],
      threatRatio: 0.42
    },
    {
      waveNumber: 2,
      title: "Picnic Peril",
      subtitle: "Peanut Proteins & Helminth Parasites",
      targetSorts: 16,
      baseSpeed: 195,
      spawnIntervalMs: 1580,
      sensitivityRisePerSec: 2.3,
      allowedKinds: ["pollen", "peanut", "pathogen", "helminth"],
      threatRatio: 0.45
    },
    {
      waveNumber: 3,
      title: "Dander Drift",
      subtitle: "Pet Dander & Mixed Bio-Threats",
      targetSorts: 20,
      baseSpeed: 222,
      spawnIntervalMs: 1360,
      sensitivityRisePerSec: 2.8,
      allowedKinds: ["pollen", "peanut", "dander", "pathogen", "helminth"],
      threatRatio: 0.47
    },
    {
      waveNumber: 4,
      title: "Peak Bloom Rush",
      subtitle: "Rapid Spring Pollen Surge!",
      targetSorts: 24,
      baseSpeed: 248,
      spawnIntervalMs: 1160,
      sensitivityRisePerSec: 3.3,
      allowedKinds: ["pollen", "peanut", "dander", "pathogen", "helminth"],
      threatRatio: 0.48
    }
  ];
  function getWaveConfig(waveNumber) {
    if (waveNumber <= WAVES.length) {
      return WAVES[waveNumber - 1];
    }
    const extra = waveNumber - WAVES.length;
    return {
      waveNumber,
      title: `Endless Bloom ${waveNumber}`,
      subtitle: "Sustained Tolerance Mastery",
      targetSorts: 24 + extra * 4,
      baseSpeed: Math.min(340, 255 + extra * 16),
      spawnIntervalMs: Math.max(760, 1100 - extra * 65),
      sensitivityRisePerSec: Math.min(5.2, 3.4 + extra * 0.35),
      allowedKinds: ["pollen", "peanut", "dander", "pathogen", "helminth"],
      threatRatio: 0.48
    };
  }
  var MAST_CELL_BODY_HEIGHTS = {
    mast_cell: 301,
    mast_cell_calm: 234,
    mast_cell_alarm: 289
  };

  // src/scenes/GameScene.ts
  var GameScene = class extends import_phaser2.default.Scene {
    // Persistent records
    record = { ...DEFAULT_RECORD };
    unsubscribeAutoSave = null;
    // Core game state
    screen = "title";
    paused = false;
    score = 0;
    patience = 100;
    maxPatience = 100;
    wave = 1;
    waveProgress = 0;
    streak = 0;
    desensitization = 0;
    toleranceLevel = 1;
    mastSensitivity = 52;
    gateLane = "tolerance";
    sortedCorrect = 0;
    sortedWrong = 0;
    calmWaveSlowTimer = 0;
    swellPulse = 0;
    spawnTimerMs = 0;
    heartbeatTimer = 0;
    simTime = 0;
    nextParticleId = 1;
    endlessMode = false;
    mastAlertFlashTimer = 0;
    mastCalmFlashTimer = 0;
    waveBannerTimer = 0;
    // Gamepad edge detection
    prevGpUp = false;
    prevGpDown = false;
    prevGpA = false;
    prevGpB = false;
    // Layout
    layout;
    // World layers & visuals
    bgImage;
    calmOverlay;
    channelGfx;
    gateGfx;
    receptorGfx;
    swellGfx;
    mastSprite;
    mastCurrentTexture = "mast_cell";
    mastRingGfx;
    // Interactive lane zones & labels
    topLaneZone;
    botLaneZone;
    topLaneBadge;
    botLaneBadge;
    topLaneBg;
    botLaneBg;
    topLaneTitle;
    topLaneSub;
    botLaneTitle;
    botLaneSub;
    // Calm Pulse button (near Mast Cell / bottom left)
    calmBtnContainer;
    calmBtnBg;
    calmBtnText;
    calmBtnHit;
    // HUD objects
    hudContainer;
    patiencePanelBg;
    patienceBarGfx;
    patienceLabel;
    patienceValueText;
    wavePanelBg;
    waveTitleText;
    waveProgressText;
    scorePanelBg;
    scoreValueText;
    streakBadgeText;
    muteBtnBg;
    muteBtnText;
    muteBtnZone;
    bottomHintBg;
    bottomHintText;
    tolerancePanelBg;
    toleranceLabelText;
    sensitivityBarGfx;
    waveAnnounceContainer;
    waveAnnounceBg;
    waveAnnounceTitle;
    waveAnnounceSub;
    // Overlays (Title, Victory, Game Over)
    overlayContainer;
    // Dynamic entities
    particles = [];
    ambientMotes = [];
    banners = [];
    clouds = [];
    calmRings = [];
    draggingParticle = null;
    gateAngleCurrent = -0.42;
    constructor() {
      super("GameScene");
    }
    init() {
      this.screen = "title";
      this.paused = false;
      this.score = 0;
      this.patience = this.maxPatience;
      this.wave = 1;
      this.waveProgress = 0;
      this.streak = 0;
      this.desensitization = 0;
      this.toleranceLevel = 1;
      this.mastSensitivity = 52;
      this.gateLane = "tolerance";
      this.sortedCorrect = 0;
      this.sortedWrong = 0;
      this.calmWaveSlowTimer = 0;
      this.swellPulse = 0;
      this.spawnTimerMs = 600;
      this.heartbeatTimer = 0;
      this.simTime = 0;
      this.nextParticleId = 1;
      this.endlessMode = false;
      this.mastAlertFlashTimer = 0;
      this.mastCalmFlashTimer = 0;
      this.waveBannerTimer = 0;
      this.particles = [];
      this.ambientMotes = [];
      this.banners = [];
      this.clouds = [];
      this.calmRings = [];
      this.draggingParticle = null;
      this.gateAngleCurrent = -0.42;
    }
    create() {
      this.computeLayout(this.scale.width, this.scale.height);
      void loadState("pollen_peacekeeper_records", DEFAULT_RECORD).then((saved) => {
        if (saved && typeof saved === "object") {
          this.record = {
            schemaVersion: 1,
            bestScore: Number.isFinite(saved.bestScore) ? saved.bestScore : 0,
            highestWave: Number.isFinite(saved.highestWave) ? saved.highestWave : 1,
            bestToleranceLevel: Number.isFinite(saved.bestToleranceLevel) ? saved.bestToleranceLevel : 1
          };
        }
      });
      this.unsubscribeAutoSave = registerAutoSave(
        () => ({
          pollen_peacekeeper_records: {
            schemaVersion: 1,
            bestScore: Math.max(this.record.bestScore, this.score),
            highestWave: Math.max(this.record.highestWave, this.wave),
            bestToleranceLevel: Math.max(this.record.bestToleranceLevel, this.toleranceLevel)
          }
        }),
        { intervalMs: 12e3 }
      );
      this.createWorldLayers();
      this.createInteractiveZones();
      this.createHud();
      this.createOverlayContainer();
      this.bindInputs();
      this.layoutAll();
      this.showTitleOverlay();
      this.spawnParticle("pollen", 0.22);
      this.spawnParticle("pathogen", 0.48);
      this.scale.on("resize", this.handleResize, this);
      this.events.once("shutdown", () => {
        this.scale.off("resize", this.handleResize, this);
        if (this.unsubscribeAutoSave) {
          this.unsubscribeAutoSave();
          this.unsubscribeAutoSave = null;
        }
      });
    }
    computeLayout(w, h) {
      const isCoarsePointer = typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia("(pointer: coarse)").matches;
      const isCompact = w < 900 || h < 480;
      const scale = Math.min(w / 1280, h / 720);
      const safeLeft = isCompact ? 58 : 20;
      const safeRight = isCompact ? 16 : 20;
      const safeTop = isCompact ? 10 : 16;
      const safeBottom = isCompact ? 10 : 16;
      const channelY = h * 0.52;
      const laneSpread = Math.max(82, Math.min(168, h * 0.24));
      this.layout = {
        w,
        h,
        isCompact,
        isCoarsePointer,
        safeLeft,
        safeRight,
        safeTop,
        safeBottom,
        scale: Math.max(0.54, Math.min(1.25, scale)),
        spawnX: -48,
        gateX: w * 0.56,
        mastX: w * 0.67,
        exitX: w + 64,
        channelY,
        topLaneY: channelY - laneSpread,
        botLaneY: channelY + laneSpread,
        channelHalfH: Math.max(54, Math.min(92, h * 0.13))
      };
    }
    handleResize(gameSize) {
      if (!this.scene || !this.scene.isActive()) return;
      this.computeLayout(gameSize.width, gameSize.height);
      this.layoutAll();
    }
    createWorldLayers() {
      this.bgImage = this.add.image(0, 0, "vascular_bg").setOrigin(0.5, 0.5).setDepth(0);
      this.calmOverlay = this.add.rectangle(0, 0, 100, 100, 3462041, 0).setOrigin(0, 0).setDepth(1);
      for (let i = 0; i < 24; i++) {
        const dot = this.add.image(0, 0, "soft_dot").setTint(i % 3 === 0 ? 16769154 : 16766287).setDepth(2).setBlendMode(import_phaser2.default.BlendModes.ADD);
        const scale = 0.22 + Math.random() * 0.45;
        dot.setScale(scale);
        this.ambientMotes.push({
          dot,
          x: Math.random() * this.layout.w,
          y: Math.random() * this.layout.h,
          vx: 14 + Math.random() * 28,
          vy: (Math.random() - 0.5) * 14,
          phase: Math.random() * Math.PI * 2,
          baseAlpha: 0.18 + Math.random() * 0.3
        });
      }
      this.channelGfx = this.add.graphics().setDepth(3);
      this.swellGfx = this.add.graphics().setDepth(4);
      this.gateGfx = this.add.graphics().setDepth(8);
      this.receptorGfx = this.add.graphics().setDepth(11);
      this.mastRingGfx = this.add.graphics().setDepth(12);
      this.mastSprite = this.add.image(0, 0, "mast_cell").setOrigin(0.5, 0.5).setDepth(13).setInteractive({ useHandCursor: true });
      this.mastSprite.on("pointerdown", () => {
        gameAudio.unlockAndPlayBgm();
        if (this.screen === "playing") {
          if (!this.triggerCalmPulse()) {
            this.toggleGate();
          }
        }
      });
    }
    createInteractiveZones() {
      this.topLaneZone = this.add.zone(0, 0, 260, 120).setOrigin(0.5, 0.5).setDepth(15).setInteractive({ useHandCursor: true });
      this.topLaneZone.on("pointerdown", () => {
        gameAudio.unlockAndPlayBgm();
        if (this.screen === "playing") {
          this.setGate("tolerance");
        }
      });
      this.topLaneBg = this.add.graphics();
      this.topLaneTitle = this.add.text(0, -10, "\u25B2 TOLERANCE", {
        fontFamily: "LilitaOne, sans-serif",
        fontSize: "20px",
        color: "#eafff2",
        stroke: "#0b4a2b",
        strokeThickness: 4
      }).setOrigin(0.5, 0.5);
      this.topLaneSub = this.add.text(0, 11, "Harmless Proteins", {
        fontFamily: "VarelaRound, sans-serif",
        fontSize: "13px",
        color: "#c9ffe1"
      }).setOrigin(0.5, 0.5);
      this.topLaneBadge = this.add.container(0, 0, [this.topLaneBg, this.topLaneTitle, this.topLaneSub]).setDepth(14);
      this.botLaneZone = this.add.zone(0, 0, 260, 120).setOrigin(0.5, 0.5).setDepth(15).setInteractive({ useHandCursor: true });
      this.botLaneZone.on("pointerdown", () => {
        gameAudio.unlockAndPlayBgm();
        if (this.screen === "playing") {
          this.setGate("quarantine");
        }
      });
      this.botLaneBg = this.add.graphics();
      this.botLaneTitle = this.add.text(0, -10, "\u25BC QUARANTINE", {
        fontFamily: "LilitaOne, sans-serif",
        fontSize: "20px",
        color: "#eef2ff",
        stroke: "#1e1b4b",
        strokeThickness: 4
      }).setOrigin(0.5, 0.5);
      this.botLaneSub = this.add.text(0, 11, "Real Threats", {
        fontFamily: "VarelaRound, sans-serif",
        fontSize: "13px",
        color: "#c7d2fe"
      }).setOrigin(0.5, 0.5);
      this.botLaneBadge = this.add.container(0, 0, [this.botLaneBg, this.botLaneTitle, this.botLaneSub]).setDepth(14);
      this.calmBtnBg = this.add.graphics();
      this.calmBtnText = this.add.text(0, 0, "CALM PULSE 0%", {
        fontFamily: "LilitaOne, sans-serif",
        fontSize: "16px",
        color: "#ffffff",
        stroke: "#0a3d24",
        strokeThickness: 3
      }).setOrigin(0.5, 0.5);
      this.calmBtnHit = this.add.zone(0, 0, 180, 46).setOrigin(0.5, 0.5).setInteractive({ useHandCursor: true });
      this.calmBtnHit.on("pointerdown", () => {
        gameAudio.unlockAndPlayBgm();
        if (this.screen === "playing") {
          this.triggerCalmPulse();
        }
      });
      this.calmBtnContainer = this.add.container(0, 0, [this.calmBtnBg, this.calmBtnText, this.calmBtnHit]).setDepth(22);
    }
    createHud() {
      this.patiencePanelBg = this.add.graphics();
      this.patienceBarGfx = this.add.graphics();
      this.patienceLabel = this.add.text(0, 0, "AIRWAY CALMNESS", {
        fontFamily: "LilitaOne, sans-serif",
        fontSize: "14px",
        color: "#fff3e0",
        stroke: "#3a1420",
        strokeThickness: 3
      }).setOrigin(0, 0.5);
      this.patienceValueText = this.add.text(0, 0, "100%", {
        fontFamily: "LilitaOne, sans-serif",
        fontSize: "15px",
        color: "#a7f3d0",
        stroke: "#1b2e26",
        strokeThickness: 3
      }).setOrigin(1, 0.5);
      this.wavePanelBg = this.add.graphics();
      this.waveTitleText = this.add.text(0, 0, "WAVE 1 \u2022 SPRING BREEZE", {
        fontFamily: "LilitaOne, sans-serif",
        fontSize: "17px",
        color: "#fffbeb",
        stroke: "#3a1420",
        strokeThickness: 4
      }).setOrigin(0.5, 0.5);
      this.waveProgressText = this.add.text(0, 0, "0 / 12 Sorted", {
        fontFamily: "VarelaRound, sans-serif",
        fontSize: "13px",
        color: "#fde68a"
      }).setOrigin(0.5, 0.5);
      this.scorePanelBg = this.add.graphics();
      this.scoreValueText = this.add.text(0, 0, "0", {
        fontFamily: "LilitaOne, sans-serif",
        fontSize: "22px",
        color: "#fff8e1",
        stroke: "#3a1420",
        strokeThickness: 4
      }).setOrigin(1, 0.5);
      this.streakBadgeText = this.add.text(0, 0, "STREAK x1", {
        fontFamily: "VarelaRound, sans-serif",
        fontSize: "13px",
        color: "#ffd54f"
      }).setOrigin(1, 0.5);
      this.muteBtnBg = this.add.graphics();
      this.muteBtnText = this.add.text(0, 0, "SFX ON", {
        fontFamily: "LilitaOne, sans-serif",
        fontSize: "13px",
        color: "#fff8e1"
      }).setOrigin(0.5, 0.5);
      this.muteBtnZone = this.add.zone(0, 0, 64, 44).setOrigin(0.5, 0.5).setInteractive({ useHandCursor: true });
      this.muteBtnZone.on("pointerdown", () => {
        gameAudio.unlockAndPlayBgm();
        const muted = gameAudio.toggleMute();
        this.muteBtnText.setText(muted ? "MUTED" : "SFX ON");
        this.drawHudPanels();
      });
      this.tolerancePanelBg = this.add.graphics();
      this.sensitivityBarGfx = this.add.graphics();
      this.toleranceLabelText = this.add.text(0, 0, "TOLERANCE LV.1 \u2022 IgE CALM", {
        fontFamily: "LilitaOne, sans-serif",
        fontSize: "14px",
        color: "#fff8e1",
        stroke: "#3a1420",
        strokeThickness: 3
      }).setOrigin(0, 0.5);
      this.bottomHintBg = this.add.graphics();
      this.bottomHintText = this.add.text(0, 0, "", {
        fontFamily: "VarelaRound, sans-serif",
        fontSize: "13px",
        color: "#fff3e0"
      }).setOrigin(1, 0.5);
      this.hudContainer = this.add.container(0, 0, [
        this.patiencePanelBg,
        this.patienceBarGfx,
        this.patienceLabel,
        this.patienceValueText,
        this.wavePanelBg,
        this.waveTitleText,
        this.waveProgressText,
        this.scorePanelBg,
        this.scoreValueText,
        this.streakBadgeText,
        this.muteBtnBg,
        this.muteBtnText,
        this.muteBtnZone,
        this.tolerancePanelBg,
        this.sensitivityBarGfx,
        this.toleranceLabelText,
        this.bottomHintBg,
        this.bottomHintText
      ]).setDepth(25);
      this.hudContainer.setScrollFactor(0, 0, true);
      this.waveAnnounceBg = this.add.graphics();
      this.waveAnnounceTitle = this.add.text(0, -10, "WAVE 1", {
        fontFamily: "LilitaOne, sans-serif",
        fontSize: "28px",
        color: "#fffbeb",
        stroke: "#3a1420",
        strokeThickness: 5
      }).setOrigin(0.5, 0.5);
      this.waveAnnounceSub = this.add.text(0, 16, "Spring Breeze", {
        fontFamily: "VarelaRound, sans-serif",
        fontSize: "15px",
        color: "#fde68a"
      }).setOrigin(0.5, 0.5);
      this.waveAnnounceContainer = this.add.container(0, 0, [this.waveAnnounceBg, this.waveAnnounceTitle, this.waveAnnounceSub]).setDepth(28).setAlpha(0);
      this.waveAnnounceContainer.setScrollFactor(0, 0, true);
    }
    createOverlayContainer() {
      this.overlayContainer = this.add.container(0, 0).setDepth(40);
      this.overlayContainer.setScrollFactor(0, 0, true);
    }
    bindInputs() {
      const kb = this.input.keyboard;
      if (kb) {
        kb.on("keydown-W", () => this.handleGateKey("tolerance"));
        kb.on("keydown-UP", () => this.handleGateKey("tolerance"));
        kb.on("keydown-A", () => this.handleGateKey("tolerance"));
        kb.on("keydown-LEFT", () => this.handleGateKey("tolerance"));
        kb.on("keydown-S", () => this.handleGateKey("quarantine"));
        kb.on("keydown-DOWN", () => this.handleGateKey("quarantine"));
        kb.on("keydown-D", () => this.handleGateKey("quarantine"));
        kb.on("keydown-RIGHT", () => this.handleGateKey("quarantine"));
        kb.on("keydown-SPACE", () => {
          gameAudio.unlockAndPlayBgm();
          if (this.screen === "playing") {
            this.toggleGate();
          } else if (this.screen === "title" || this.screen === "gameover") {
            this.startNewRun();
          } else if (this.screen === "victory") {
            this.continueEndless();
          }
        });
        kb.on("keydown-ENTER", () => {
          gameAudio.unlockAndPlayBgm();
          if (this.screen === "title" || this.screen === "gameover") {
            this.startNewRun();
          } else if (this.screen === "victory") {
            this.continueEndless();
          }
        });
        kb.on("keydown-E", () => {
          gameAudio.unlockAndPlayBgm();
          if (this.screen === "playing") this.triggerCalmPulse();
        });
        kb.on("keydown-SHIFT", () => {
          gameAudio.unlockAndPlayBgm();
          if (this.screen === "playing") this.triggerCalmPulse();
        });
        kb.on("keydown-M", () => {
          gameAudio.unlockAndPlayBgm();
          const muted = gameAudio.toggleMute();
          this.muteBtnText.setText(muted ? "MUTED" : "SFX ON");
          this.drawHudPanels();
        });
      }
      this.input.on("pointermove", (pointer) => {
        if (!this.draggingParticle || this.screen !== "playing") return;
        const p = this.draggingParticle;
        if (p.state !== "incoming") {
          this.draggingParticle = null;
          return;
        }
        const dy = pointer.y - p.dragStartY;
        p.y = import_phaser2.default.Math.Clamp(pointer.y, this.layout.topLaneY - 24, this.layout.botLaneY + 24);
        if (Math.abs(dy) >= 26) {
          const chosen = dy < 0 ? "tolerance" : "quarantine";
          p.dragActive = false;
          this.draggingParticle = null;
          this.routeParticle(p, chosen, true);
        }
      });
      this.input.on("pointerup", () => {
        if (this.draggingParticle) {
          this.draggingParticle.dragActive = false;
          this.draggingParticle = null;
        }
      });
    }
    handleGateKey(lane) {
      gameAudio.unlockAndPlayBgm();
      if (this.screen === "playing") {
        this.setGate(lane);
      }
    }
    layoutAll() {
      const { w, h, isCompact, isCoarsePointer, mastX, channelY, topLaneY, botLaneY, gateX } = this.layout;
      const bgScale = Math.max(w / 2048, h / 1024);
      this.bgImage.setPosition(w / 2, h / 2).setScale(bgScale);
      this.calmOverlay.setPosition(0, 0).setSize(w, h);
      this.mastSprite.setPosition(mastX, channelY);
      this.applyMastCellVisual(this.mastCurrentTexture);
      const zoneCenterX = (gateX + w) * 0.52;
      const zoneWidth = Math.max(180, (w - gateX) * 0.82);
      const zoneHeight = Math.max(76, Math.min(130, h * 0.24));
      this.topLaneZone.setPosition(zoneCenterX, topLaneY).setSize(zoneWidth, zoneHeight);
      this.botLaneZone.setPosition(zoneCenterX, botLaneY).setSize(zoneWidth, zoneHeight);
      const badgeX = Math.min(w - (isCompact ? 96 : 126), mastX + (isCompact ? 118 : 165));
      this.topLaneBadge.setPosition(badgeX, topLaneY);
      this.botLaneBadge.setPosition(badgeX, botLaneY);
      const titleSz = isCompact ? "16px" : "20px";
      const subSz = isCompact ? "12px" : "13px";
      this.topLaneTitle.setFontSize(titleSz);
      this.topLaneSub.setFontSize(subSz);
      this.botLaneTitle.setFontSize(titleSz);
      this.botLaneSub.setFontSize(subSz);
      const calmBtnX = isCompact ? Math.max(this.layout.safeLeft + 100, w * 0.42) : mastX;
      const calmBtnY = isCompact ? h - 28 : Math.min(h - 40, botLaneY + 72);
      this.calmBtnContainer.setPosition(calmBtnX, calmBtnY);
      if (isCoarsePointer || isCompact) {
        this.bottomHintText.setText("Tap Lanes or Flick Particles \u2022 Tap Mast Cell to Calm");
      } else {
        this.bottomHintText.setText("W/S or Tap Lanes \u2022 Drag Particles \u2022 E: Calm Pulse");
      }
      this.waveAnnounceContainer.setPosition(w * 0.5, h * 0.3);
      this.drawChannelAndLanes();
      this.drawLaneBadges();
      this.drawHudPanels();
      this.drawCalmPulseButton();
      if (this.screen === "title") {
        this.showTitleOverlay();
      } else if (this.screen === "victory") {
        this.showVictoryOverlay();
      } else if (this.screen === "gameover") {
        this.showGameOverOverlay();
      }
    }
    applyMastCellVisual(textureKey) {
      this.mastCurrentTexture = textureKey;
      this.mastSprite.setTexture(textureKey);
      const bodyH = MAST_CELL_BODY_HEIGHTS[textureKey] ?? 301;
      const targetDiameter = Math.max(82, Math.min(138, 124 * this.layout.scale));
      const scale = targetDiameter / bodyH;
      this.mastSprite.setScale(scale);
      const originY = textureKey === "mast_cell_alarm" ? 0.688 : 0.5;
      this.mastSprite.setOrigin(0.5, originY);
    }
    drawChannelAndLanes() {
      const g = this.channelGfx;
      g.clear();
      const { w, gateX, channelY, topLaneY, botLaneY, channelHalfH } = this.layout;
      g.fillStyle(16774628, 0.22);
      g.fillRoundedRect(0, channelY - channelHalfH, gateX + 26, channelHalfH * 2, 16);
      g.lineStyle(3, 16767144, 0.48);
      g.lineBetween(0, channelY - channelHalfH, gateX, channelY - channelHalfH);
      g.lineBetween(0, channelY + channelHalfH, gateX, channelY + channelHalfH);
      const topActive = this.gateLane === "tolerance";
      g.fillStyle(1096065, topActive ? 0.28 : 0.12);
      g.beginPath();
      g.moveTo(gateX - 10, channelY - channelHalfH * 0.85);
      g.lineTo(w, topLaneY - channelHalfH * 0.72);
      g.lineTo(w, topLaneY + channelHalfH * 0.72);
      g.lineTo(gateX + 12, channelY - 4);
      g.closePath();
      g.fillPath();
      g.lineStyle(topActive ? 4 : 2, 3462041, topActive ? 0.92 : 0.4);
      g.lineBetween(gateX - 6, channelY - channelHalfH * 0.85, w, topLaneY - channelHalfH * 0.72);
      g.lineBetween(gateX + 12, channelY - 4, w, topLaneY + channelHalfH * 0.72);
      const botActive = this.gateLane === "quarantine";
      g.fillStyle(6514417, botActive ? 0.3 : 0.12);
      g.beginPath();
      g.moveTo(gateX + 12, channelY + 4);
      g.lineTo(w, botLaneY - channelHalfH * 0.72);
      g.lineTo(w, botLaneY + channelHalfH * 0.72);
      g.lineTo(gateX - 10, channelY + channelHalfH * 0.85);
      g.closePath();
      g.fillPath();
      g.lineStyle(botActive ? 4 : 2, 8490232, botActive ? 0.92 : 0.4);
      g.lineBetween(gateX + 12, channelY + 4, w, botLaneY - channelHalfH * 0.72);
      g.lineBetween(gateX - 6, channelY + channelHalfH * 0.85, w, botLaneY + channelHalfH * 0.72);
      const spacing = 86;
      const offset = this.simTime * 75 % spacing;
      g.lineStyle(3, 16772275, 0.35);
      for (let x = offset; x < gateX - 28; x += spacing) {
        g.lineBetween(x - 10, channelY - 12, x + 2, channelY);
        g.lineBetween(x + 2, channelY, x - 10, channelY + 12);
      }
    }
    drawLaneBadges() {
      const bw = this.layout.isCompact ? 156 : 196;
      const bh = this.layout.isCompact ? 46 : 54;
      const topActive = this.gateLane === "tolerance";
      const botActive = this.gateLane === "quarantine";
      this.topLaneBg.clear();
      this.topLaneBg.fillStyle(topActive ? 417606 : 1718318, topActive ? 0.92 : 0.72);
      this.topLaneBg.fillRoundedRect(-bw / 2, -bh / 2, bw, bh, 14);
      this.topLaneBg.lineStyle(topActive ? 3.5 : 2, topActive ? 7268279 : 3462041, topActive ? 1 : 0.55);
      this.topLaneBg.strokeRoundedRect(-bw / 2, -bh / 2, bw, bh, 14);
      this.botLaneBg.clear();
      this.botLaneBg.fillStyle(botActive ? 3223169 : 1973050, botActive ? 0.92 : 0.72);
      this.botLaneBg.fillRoundedRect(-bw / 2, -bh / 2, bw, bh, 14);
      this.botLaneBg.lineStyle(botActive ? 3.5 : 2, botActive ? 10859772 : 8490232, botActive ? 1 : 0.55);
      this.botLaneBg.strokeRoundedRect(-bw / 2, -bh / 2, bw, bh, 14);
    }
    drawGateDiverter() {
      const g = this.gateGfx;
      g.clear();
      const { gateX, channelY, scale } = this.layout;
      const targetAngle = this.gateLane === "tolerance" ? -0.46 : 0.46;
      this.gateAngleCurrent = import_phaser2.default.Math.Linear(this.gateAngleCurrent, targetAngle, 0.24);
      const len = Math.max(54, 78 * scale);
      const tipX = gateX + Math.cos(this.gateAngleCurrent) * len;
      const tipY = channelY + Math.sin(this.gateAngleCurrent) * len;
      const activeColor = this.gateLane === "tolerance" ? 3462041 : 8490232;
      g.fillStyle(2822684, 0.85);
      g.fillCircle(gateX, channelY, 18 * scale);
      g.lineStyle(4, activeColor, 0.95);
      g.strokeCircle(gateX, channelY, 18 * scale);
      g.lineStyle(12 * scale, 2822684, 0.85);
      g.lineBetween(gateX, channelY, tipX, tipY);
      g.lineStyle(7 * scale, activeColor, 1);
      g.lineBetween(gateX, channelY, tipX, tipY);
      g.fillStyle(16777215, 0.95);
      g.fillCircle(tipX, tipY, 6 * scale);
    }
    drawMastReceptorsAndRing() {
      const g = this.receptorGfx;
      g.clear();
      const rg = this.mastRingGfx;
      rg.clear();
      const { mastX, channelY, scale } = this.layout;
      const radius = Math.max(46, 66 * scale);
      const stress = import_phaser2.default.Math.Clamp(this.mastSensitivity / 100, 0, 1);
      const receptorColor = stress > 0.72 ? 16727409 : stress > 0.42 ? 16758605 : 3462041;
      const count = 6;
      for (let i = 0; i < count; i++) {
        const baseAngle = i / count * Math.PI * 2 + Math.PI / 6;
        const twitch = stress > 0.45 ? Math.sin(this.simTime * (8 + stress * 16) + i * 2.1) * 0.14 * stress : Math.sin(this.simTime * 2.4 + i) * 0.05;
        const angle = baseAngle + twitch;
        const stalkLen = (16 + stress * 12) * scale;
        const forkLen = (11 + stress * 5) * scale;
        const forkSpread = 0.46 - (1 - stress) * 0.12;
        const x0 = mastX + Math.cos(angle) * (radius * 0.88);
        const y0 = channelY + Math.sin(angle) * (radius * 0.88);
        const x1 = mastX + Math.cos(angle) * (radius * 0.88 + stalkLen);
        const y1 = channelY + Math.sin(angle) * (radius * 0.88 + stalkLen);
        const fx1 = x1 + Math.cos(angle - forkSpread) * forkLen;
        const fy1 = y1 + Math.sin(angle - forkSpread) * forkLen;
        const fx2 = x1 + Math.cos(angle + forkSpread) * forkLen;
        const fy2 = y1 + Math.sin(angle + forkSpread) * forkLen;
        g.lineStyle(Math.max(3, 4.2 * scale), receptorColor, 0.92);
        g.lineBetween(x0, y0, x1, y1);
        g.lineBetween(x1, y1, fx1, fy1);
        g.lineBetween(x1, y1, fx2, fy2);
        g.fillStyle(16776171, 0.9);
        g.fillCircle(fx1, fy1, 2.8 * scale);
        g.fillCircle(fx2, fy2, 2.8 * scale);
      }
      const ringR = radius + 24 * scale;
      rg.lineStyle(5 * scale, 2042167, 0.45);
      rg.strokeCircle(mastX, channelY, ringR);
      const frac = import_phaser2.default.Math.Clamp(this.desensitization / 100, 0, 1);
      if (frac > 0.01) {
        const ready = this.desensitization >= 100;
        const pulseAlpha = ready ? 0.78 + 0.22 * Math.sin(this.simTime * 9) : 0.9;
        rg.lineStyle(6 * scale, ready ? 7268279 : 16569165, pulseAlpha);
        rg.beginPath();
        rg.arc(
          mastX,
          channelY,
          ringR,
          -Math.PI / 2,
          -Math.PI / 2 + Math.PI * 2 * frac,
          false
        );
        rg.strokePath();
      }
    }
    drawAirwaySwell() {
      const g = this.swellGfx;
      g.clear();
      if (this.swellPulse <= 0.01) return;
      const { w, h } = this.layout;
      const thickness = Math.min(90, 68 * this.swellPulse);
      g.fillStyle(16723555, 0.36 * this.swellPulse);
      g.fillRect(0, 0, w, thickness);
      g.fillRect(0, h - thickness, w, thickness);
    }
    drawCalmPulseButton() {
      const ready = this.desensitization >= 100;
      const bw = this.layout.isCompact ? 168 : 194;
      const bh = 44;
      this.calmBtnBg.clear();
      if (ready) {
        const glow = 0.85 + 0.15 * Math.sin(this.simTime * 8);
        this.calmBtnBg.fillStyle(366185, 0.96);
        this.calmBtnBg.fillRoundedRect(-bw / 2, -bh / 2, bw, bh, 22);
        this.calmBtnBg.lineStyle(3.5, 11006928, glow);
        this.calmBtnBg.strokeRoundedRect(-bw / 2, -bh / 2, bw, bh, 22);
        this.calmBtnText.setText("CALM PULSE READY!");
        this.calmBtnText.setColor("#ecfdf5");
      } else {
        const pct = Math.min(100, Math.floor(this.desensitization));
        this.calmBtnBg.fillStyle(2955298, 0.84);
        this.calmBtnBg.fillRoundedRect(-bw / 2, -bh / 2, bw, bh, 22);
        const fillW = (bw - 8) * pct / 100;
        if (fillW > 4) {
          this.calmBtnBg.fillStyle(1096065, 0.45);
          this.calmBtnBg.fillRoundedRect(-bw / 2 + 4, -bh / 2 + 4, fillW, bh - 8, 18);
        }
        this.calmBtnBg.lineStyle(2, 16569165, 0.6);
        this.calmBtnBg.strokeRoundedRect(-bw / 2, -bh / 2, bw, bh, 22);
        this.calmBtnText.setText(`MICRO-EXPOSURE ${pct}%`);
        this.calmBtnText.setColor("#fef3c7");
      }
      this.calmBtnText.setFontSize(this.layout.isCompact ? "13px" : "15px");
      this.calmBtnHit.setSize(bw, bh);
      this.calmBtnContainer.setVisible(this.screen === "playing");
    }
    drawHudPanels() {
      const { w, h, isCompact, safeLeft, safeRight, safeTop, safeBottom } = this.layout;
      const panelH = isCompact ? 48 : 56;
      const topY = safeTop;
      const patW = isCompact ? Math.min(200, w * 0.25) : 250;
      const patX = safeLeft;
      this.patiencePanelBg.clear();
      this.patiencePanelBg.fillStyle(2625561, 0.86);
      this.patiencePanelBg.fillRoundedRect(patX, topY, patW, panelH, 14);
      this.patiencePanelBg.lineStyle(2, 16628340, 0.55);
      this.patiencePanelBg.strokeRoundedRect(patX, topY, patW, panelH, 14);
      this.patienceLabel.setFontSize(isCompact ? "12px" : "14px").setPosition(patX + 12, topY + (isCompact ? 14 : 16));
      const patPct = Math.max(0, Math.round(this.patience));
      this.patienceValueText.setFontSize(isCompact ? "13px" : "15px").setText(`${patPct}%`).setColor(patPct > 55 ? "#6ee7b7" : patPct > 28 ? "#fde68a" : "#fda4af").setPosition(patX + patW - 12, topY + (isCompact ? 14 : 16));
      const barX = patX + 12;
      const barY = topY + (isCompact ? 29 : 34);
      const barW = patW - 24;
      const barH = isCompact ? 10 : 12;
      this.patienceBarGfx.clear();
      this.patienceBarGfx.fillStyle(4528680, 0.9);
      this.patienceBarGfx.fillRoundedRect(barX, barY, barW, barH, 6);
      const fillColor = patPct > 55 ? 3462041 : patPct > 28 ? 16498468 : 16007006;
      if (patPct > 0) {
        this.patienceBarGfx.fillStyle(fillColor, 1);
        this.patienceBarGfx.fillRoundedRect(barX, barY, Math.max(6, barW * patPct / 100), barH, 6);
      }
      const waveCfg = getWaveConfig(this.wave);
      const waveW = isCompact ? Math.min(230, w * 0.3) : 286;
      const waveX = w * 0.5 - waveW / 2;
      this.wavePanelBg.clear();
      this.wavePanelBg.fillStyle(2625561, 0.86);
      this.wavePanelBg.fillRoundedRect(waveX, topY, waveW, panelH, 14);
      this.wavePanelBg.lineStyle(2, 16639626, 0.55);
      this.wavePanelBg.strokeRoundedRect(waveX, topY, waveW, panelH, 14);
      this.waveTitleText.setFontSize(isCompact ? "13px" : "16px").setText(`WAVE ${this.wave} \u2022 ${waveCfg.title.toUpperCase()}`).setPosition(w * 0.5, topY + (isCompact ? 16 : 19));
      this.waveProgressText.setFontSize(isCompact ? "12px" : "13px").setText(`${this.waveProgress} / ${waveCfg.targetSorts} Sorted`).setPosition(w * 0.5, topY + (isCompact ? 34 : 39));
      const muteW = isCompact ? 56 : 64;
      const muteH = 44;
      const muteX = w - safeRight - muteW / 2;
      const muteY = topY + panelH / 2;
      this.muteBtnBg.clear();
      this.muteBtnBg.fillStyle(gameAudio.isMuted() ? 4988206 : 2625561, 0.88);
      this.muteBtnBg.fillRoundedRect(muteX - muteW / 2, muteY - muteH / 2, muteW, muteH, 12);
      this.muteBtnBg.lineStyle(2, 16628340, 0.55);
      this.muteBtnBg.strokeRoundedRect(muteX - muteW / 2, muteY - muteH / 2, muteW, muteH, 12);
      this.muteBtnText.setPosition(muteX, muteY).setFontSize(isCompact ? "12px" : "13px");
      this.muteBtnZone.setPosition(muteX, muteY).setSize(muteW, muteH);
      const scoreW = isCompact ? 132 : 168;
      const scoreX = muteX - muteW / 2 - 10 - scoreW;
      this.scorePanelBg.clear();
      this.scorePanelBg.fillStyle(2625561, 0.86);
      this.scorePanelBg.fillRoundedRect(scoreX, topY, scoreW, panelH, 14);
      this.scorePanelBg.lineStyle(2, this.isCalmBonusActive() ? 3462041 : 16628340, 0.72);
      this.scorePanelBg.strokeRoundedRect(scoreX, topY, scoreW, panelH, 14);
      this.scoreValueText.setFontSize(isCompact ? "18px" : "22px").setText(this.score.toLocaleString()).setPosition(scoreX + scoreW - 12, topY + (isCompact ? 17 : 19));
      const mult = this.getStreakMultiplier();
      const calmTag = this.isCalmBonusActive() ? "CALM x" : "STREAK x";
      this.streakBadgeText.setFontSize(isCompact ? "11px" : "13px").setText(`${calmTag}${mult} (${this.streak})`).setColor(this.isCalmBonusActive() ? "#6ee7b7" : "#fde68a").setPosition(scoreX + scoreW - 12, topY + (isCompact ? 36 : 40));
      const tolW = isCompact ? 196 : 254;
      const tolH = isCompact ? 42 : 48;
      const tolX = isCompact ? 14 : safeLeft;
      const tolY = h - safeBottom - tolH;
      this.tolerancePanelBg.clear();
      this.tolerancePanelBg.fillStyle(2625561, 0.86);
      this.tolerancePanelBg.fillRoundedRect(tolX, tolY, tolW, tolH, 12);
      this.tolerancePanelBg.lineStyle(2, 16628340, 0.5);
      this.tolerancePanelBg.strokeRoundedRect(tolX, tolY, tolW, tolH, 12);
      const sensPct = Math.round(this.mastSensitivity);
      const sensState = sensPct >= 75 ? "HAIR-TRIGGER!" : sensPct >= 45 ? "TWITCHY" : "CALM";
      this.toleranceLabelText.setFontSize(isCompact ? "11px" : "13px").setText(`TOLERANCE LV.${this.toleranceLevel} \u2022 IgE ${sensState}`).setColor(sensPct >= 75 ? "#fda4af" : sensPct >= 45 ? "#fde68a" : "#6ee7b7").setPosition(tolX + 10, tolY + (isCompact ? 13 : 15));
      const sBarX = tolX + 10;
      const sBarY = tolY + (isCompact ? 26 : 30);
      const sBarW = tolW - 20;
      const sBarH = 9;
      this.sensitivityBarGfx.clear();
      this.sensitivityBarGfx.fillStyle(4528680, 0.9);
      this.sensitivityBarGfx.fillRoundedRect(sBarX, sBarY, sBarW, sBarH, 5);
      const sCol = sensPct >= 75 ? 16727409 : sensPct >= 45 ? 16498468 : 3462041;
      if (sensPct > 0) {
        this.sensitivityBarGfx.fillStyle(sCol, 1);
        this.sensitivityBarGfx.fillRoundedRect(
          sBarX,
          sBarY,
          Math.max(5, sBarW * sensPct / 100),
          sBarH,
          5
        );
      }
      const showHint = !isCompact || w >= 720;
      this.bottomHintBg.setVisible(showHint && this.screen === "playing");
      this.bottomHintText.setVisible(showHint && this.screen === "playing");
      if (showHint) {
        this.bottomHintText.setFontSize(isCompact ? "11px" : "13px");
        const hintW = Math.min(w * 0.44, this.bottomHintText.width + 24);
        const hintH = 30;
        const hintX = w - safeRight - hintW;
        const hintY = h - safeBottom - hintH;
        this.bottomHintBg.clear();
        this.bottomHintBg.fillStyle(2625561, 0.78);
        this.bottomHintBg.fillRoundedRect(hintX, hintY, hintW, hintH, 10);
        this.bottomHintText.setPosition(w - safeRight - 12, hintY + hintH / 2);
      }
      const showHud = this.screen === "playing";
      this.hudContainer.setVisible(showHud);
    }
    clearOverlay() {
      this.overlayContainer.removeAll(true);
    }
    showTitleOverlay() {
      this.clearOverlay();
      const { w, h, isCompact } = this.layout;
      const scrim = this.add.rectangle(0, 0, w, h, 1968914, 0.54).setOrigin(0, 0);
      const cardW = Math.min(w - 36, isCompact ? 560 : 650);
      const cardH = Math.min(h - 32, isCompact ? 320 : 440);
      const cx = w / 2;
      const cy = h / 2;
      const cardBg = this.add.graphics();
      cardBg.fillStyle(2822428, 0.94);
      cardBg.fillRoundedRect(cx - cardW / 2, cy - cardH / 2, cardW, cardH, 24);
      cardBg.lineStyle(3.5, 16628340, 0.85);
      cardBg.strokeRoundedRect(cx - cardW / 2, cy - cardH / 2, cardW, cardH, 24);
      const title = this.add.text(cx, cy - cardH * 0.34, "POLLEN PEACEKEEPER", {
        fontFamily: "LilitaOne, sans-serif",
        fontSize: isCompact ? "32px" : "46px",
        color: "#fffbeb",
        stroke: "#581c2b",
        strokeThickness: 7
      }).setOrigin(0.5, 0.5);
      const subtitle = this.add.text(
        cx,
        cy - cardH * 0.2,
        "Calm overzealous Mast Cells by routing harmless proteins to Tolerance!",
        {
          fontFamily: "VarelaRound, sans-serif",
          fontSize: isCompact ? "13px" : "16px",
          color: "#fde68a",
          align: "center",
          wordWrap: { width: cardW - 48 }
        }
      ).setOrigin(0.5, 0.5);
      const legendY = cy - cardH * 0.01;
      const boxW = cardW * 0.43;
      const boxH = isCompact ? 86 : 112;
      const leftBoxX = cx - cardW * 0.24;
      const rightBoxX = cx + cardW * 0.24;
      const legendGfx = this.add.graphics();
      legendGfx.fillStyle(413243, 0.72);
      legendGfx.fillRoundedRect(leftBoxX - boxW / 2, legendY - boxH / 2, boxW, boxH, 16);
      legendGfx.lineStyle(2, 3462041, 0.8);
      legendGfx.strokeRoundedRect(leftBoxX - boxW / 2, legendY - boxH / 2, boxW, boxH, 16);
      legendGfx.fillStyle(1973067, 0.78);
      legendGfx.fillRoundedRect(rightBoxX - boxW / 2, legendY - boxH / 2, boxW, boxH, 16);
      legendGfx.lineStyle(2, 8490232, 0.8);
      legendGfx.strokeRoundedRect(rightBoxX - boxW / 2, legendY - boxH / 2, boxW, boxH, 16);
      const tolHeader = this.add.text(leftBoxX, legendY - boxH * 0.3, "TOP: TOLERANCE", {
        fontFamily: "LilitaOne, sans-serif",
        fontSize: isCompact ? "14px" : "17px",
        color: "#6ee7b7"
      }).setOrigin(0.5, 0.5);
      const quarHeader = this.add.text(rightBoxX, legendY - boxH * 0.3, "BOTTOM: QUARANTINE", {
        fontFamily: "LilitaOne, sans-serif",
        fontSize: isCompact ? "14px" : "17px",
        color: "#a5b4fc"
      }).setOrigin(0.5, 0.5);
      const iconSize = isCompact ? 34 : 44;
      const iconY = legendY + boxH * 0.12;
      const pollenIcon = this.add.image(leftBoxX - boxW * 0.27, iconY, "pollen").setDisplaySize(iconSize, iconSize);
      const peanutIcon = this.add.image(leftBoxX, iconY, "peanut").setDisplaySize(iconSize * 0.82, iconSize);
      const danderIcon = this.add.image(leftBoxX + boxW * 0.27, iconY, "dander").setDisplaySize(iconSize, iconSize);
      const pathIcon = this.add.image(rightBoxX - boxW * 0.2, iconY, "pathogen").setDisplaySize(iconSize * 1.15, iconSize * 0.9);
      const helmIcon = this.add.image(rightBoxX + boxW * 0.2, iconY, "helminth").setDisplaySize(iconSize * 1.35, iconSize * 0.72);
      const bestLabel = this.add.text(
        cx,
        cy + cardH * 0.21,
        this.record.bestScore > 0 ? `Best Score: ${this.record.bestScore.toLocaleString()}  \u2022  Fill Micro-Exposure to Calm IgE!` : "Route Harmless Proteins to fill Micro-Exposure & prevent Histamine Grenades!",
        {
          fontFamily: "VarelaRound, sans-serif",
          fontSize: isCompact ? "12px" : "14px",
          color: "#fed7aa",
          align: "center",
          wordWrap: { width: cardW - 44 }
        }
      ).setOrigin(0.5, 0.5);
      const btnW = isCompact ? 200 : 240;
      const btnH = isCompact ? 48 : 56;
      const btnY = cy + cardH * 0.36;
      const btnBg = this.add.graphics();
      btnBg.fillStyle(1096065, 1);
      btnBg.fillRoundedRect(cx - btnW / 2, btnY - btnH / 2, btnW, btnH, 28);
      btnBg.lineStyle(3, 11006928, 1);
      btnBg.strokeRoundedRect(cx - btnW / 2, btnY - btnH / 2, btnW, btnH, 28);
      const btnText = this.add.text(cx, btnY, "START SHIFT", {
        fontFamily: "LilitaOne, sans-serif",
        fontSize: isCompact ? "22px" : "26px",
        color: "#ffffff",
        stroke: "#064e3b",
        strokeThickness: 4
      }).setOrigin(0.5, 0.5);
      const btnZone = this.add.zone(cx, btnY, btnW, btnH).setOrigin(0.5, 0.5).setInteractive({ useHandCursor: true });
      btnZone.on("pointerdown", () => {
        gameAudio.unlockAndPlayBgm();
        this.startNewRun();
      });
      this.overlayContainer.add([
        scrim,
        cardBg,
        title,
        subtitle,
        legendGfx,
        tolHeader,
        quarHeader,
        pollenIcon,
        peanutIcon,
        danderIcon,
        pathIcon,
        helmIcon,
        bestLabel,
        btnBg,
        btnText,
        btnZone
      ]);
    }
    showVictoryOverlay() {
      this.clearOverlay();
      const { w, h, isCompact } = this.layout;
      const scrim = this.add.rectangle(0, 0, w, h, 730653, 0.62).setOrigin(0, 0);
      const cardW = Math.min(w - 36, isCompact ? 480 : 540);
      const cardH = Math.min(h - 32, isCompact ? 290 : 360);
      const cx = w / 2;
      const cy = h / 2;
      const cardBg = this.add.graphics();
      cardBg.fillStyle(1190691, 0.95);
      cardBg.fillRoundedRect(cx - cardW / 2, cy - cardH / 2, cardW, cardH, 24);
      cardBg.lineStyle(3.5, 7268279, 0.9);
      cardBg.strokeRoundedRect(cx - cardW / 2, cy - cardH / 2, cardW, cardH, 24);
      const mastIcon = this.add.image(cx, cy - cardH * 0.34, "mast_cell_calm").setDisplaySize(isCompact ? 56 : 72, isCompact ? 56 : 72);
      const title = this.add.text(cx, cy - cardH * 0.14, "SHIFT COMPLETE!", {
        fontFamily: "LilitaOne, sans-serif",
        fontSize: isCompact ? "30px" : "38px",
        color: "#a7f3d0",
        stroke: "#064e3b",
        strokeThickness: 6
      }).setOrigin(0.5, 0.5);
      const total = Math.max(1, this.sortedCorrect + this.sortedWrong);
      const acc = Math.round(this.sortedCorrect / total * 100);
      const stats = this.add.text(
        cx,
        cy + cardH * 0.06,
        `Score: ${this.score.toLocaleString()}   \u2022   Best: ${Math.max(this.record.bestScore, this.score).toLocaleString()}
Accuracy: ${acc}%   \u2022   Tolerance Lv.${this.toleranceLevel}`,
        {
          fontFamily: "VarelaRound, sans-serif",
          fontSize: isCompact ? "14px" : "16px",
          color: "#ecfdf5",
          align: "center",
          lineSpacing: 6
        }
      ).setOrigin(0.5, 0.5);
      const btnW = isCompact ? 170 : 196;
      const btnH = isCompact ? 46 : 52;
      const btnY = cy + cardH * 0.32;
      const endX = cx - btnW * 0.56;
      const endBg = this.add.graphics();
      endBg.fillStyle(1096065, 1);
      endBg.fillRoundedRect(endX - btnW / 2, btnY - btnH / 2, btnW, btnH, 26);
      endBg.lineStyle(2.5, 11006928, 1);
      endBg.strokeRoundedRect(endX - btnW / 2, btnY - btnH / 2, btnW, btnH, 26);
      const endTxt = this.add.text(endX, btnY, "ENDLESS SHIFT", {
        fontFamily: "LilitaOne, sans-serif",
        fontSize: isCompact ? "16px" : "19px",
        color: "#ffffff"
      }).setOrigin(0.5, 0.5);
      const endZone = this.add.zone(endX, btnY, btnW, btnH).setOrigin(0.5, 0.5).setInteractive({ useHandCursor: true });
      endZone.on("pointerdown", () => {
        gameAudio.unlockAndPlayBgm();
        this.continueEndless();
      });
      const repX = cx + btnW * 0.56;
      const repBg = this.add.graphics();
      repBg.fillStyle(3359061, 1);
      repBg.fillRoundedRect(repX - btnW / 2, btnY - btnH / 2, btnW, btnH, 26);
      repBg.lineStyle(2.5, 13358561, 0.8);
      repBg.strokeRoundedRect(repX - btnW / 2, btnY - btnH / 2, btnW, btnH, 26);
      const repTxt = this.add.text(repX, btnY, "PLAY AGAIN", {
        fontFamily: "LilitaOne, sans-serif",
        fontSize: isCompact ? "16px" : "19px",
        color: "#ffffff"
      }).setOrigin(0.5, 0.5);
      const repZone = this.add.zone(repX, btnY, btnW, btnH).setOrigin(0.5, 0.5).setInteractive({ useHandCursor: true });
      repZone.on("pointerdown", () => {
        gameAudio.unlockAndPlayBgm();
        this.startNewRun();
      });
      this.overlayContainer.add([
        scrim,
        cardBg,
        mastIcon,
        title,
        stats,
        endBg,
        endTxt,
        endZone,
        repBg,
        repTxt,
        repZone
      ]);
    }
    showGameOverOverlay() {
      this.clearOverlay();
      const { w, h, isCompact } = this.layout;
      const scrim = this.add.rectangle(0, 0, w, h, 2492434, 0.68).setOrigin(0, 0);
      const cardW = Math.min(w - 36, isCompact ? 460 : 520);
      const cardH = Math.min(h - 32, isCompact ? 290 : 360);
      const cx = w / 2;
      const cy = h / 2;
      const cardBg = this.add.graphics();
      cardBg.fillStyle(3084316, 0.96);
      cardBg.fillRoundedRect(cx - cardW / 2, cy - cardH / 2, cardW, cardH, 24);
      cardBg.lineStyle(3.5, 16478597, 0.9);
      cardBg.strokeRoundedRect(cx - cardW / 2, cy - cardH / 2, cardW, cardH, 24);
      const mastIcon = this.add.image(cx, cy - cardH * 0.34, "mast_cell_alarm").setOrigin(0.5, 0.688).setScale((isCompact ? 56 : 70) / 289);
      const title = this.add.text(cx, cy - cardH * 0.13, "AIRWAY SWOLLEN!", {
        fontFamily: "LilitaOne, sans-serif",
        fontSize: isCompact ? "30px" : "38px",
        color: "#fda4af",
        stroke: "#4c0519",
        strokeThickness: 6
      }).setOrigin(0.5, 0.5);
      const total = Math.max(1, this.sortedCorrect + this.sortedWrong);
      const acc = Math.round(this.sortedCorrect / total * 100);
      const stats = this.add.text(
        cx,
        cy + cardH * 0.06,
        `Score: ${this.score.toLocaleString()}   \u2022   Best: ${Math.max(this.record.bestScore, this.score).toLocaleString()}
Reached Wave ${this.wave}   \u2022   Accuracy: ${acc}%   \u2022   Tolerance Lv.${this.toleranceLevel}`,
        {
          fontFamily: "VarelaRound, sans-serif",
          fontSize: isCompact ? "13px" : "16px",
          color: "#ffe4e6",
          align: "center",
          lineSpacing: 6
        }
      ).setOrigin(0.5, 0.5);
      const btnW = isCompact ? 200 : 230;
      const btnH = isCompact ? 48 : 54;
      const btnY = cy + cardH * 0.33;
      const btnBg = this.add.graphics();
      btnBg.fillStyle(16007006, 1);
      btnBg.fillRoundedRect(cx - btnW / 2, btnY - btnH / 2, btnW, btnH, 27);
      btnBg.lineStyle(3, 16698835, 1);
      btnBg.strokeRoundedRect(cx - btnW / 2, btnY - btnH / 2, btnW, btnH, 27);
      const btnTxt = this.add.text(cx, btnY, "RESTART SHIFT", {
        fontFamily: "LilitaOne, sans-serif",
        fontSize: isCompact ? "20px" : "24px",
        color: "#ffffff",
        stroke: "#4c0519",
        strokeThickness: 4
      }).setOrigin(0.5, 0.5);
      const btnZone = this.add.zone(cx, btnY, btnW, btnH).setOrigin(0.5, 0.5).setInteractive({ useHandCursor: true });
      btnZone.on("pointerdown", () => {
        gameAudio.unlockAndPlayBgm();
        this.startNewRun();
      });
      this.overlayContainer.add([scrim, cardBg, mastIcon, title, stats, btnBg, btnTxt, btnZone]);
    }
    startNewRun() {
      this.clearParticles();
      this.clearOverlay();
      this.screen = "playing";
      this.paused = false;
      this.score = 0;
      this.patience = this.maxPatience;
      this.wave = 1;
      this.waveProgress = 0;
      this.streak = 0;
      this.desensitization = 0;
      this.toleranceLevel = 1;
      this.mastSensitivity = 48;
      this.gateLane = "tolerance";
      this.sortedCorrect = 0;
      this.sortedWrong = 0;
      this.calmWaveSlowTimer = 0;
      this.swellPulse = 0;
      this.spawnTimerMs = 450;
      this.endlessMode = false;
      this.mastAlertFlashTimer = 0;
      this.mastCalmFlashTimer = 0;
      this.announceWave(1);
      this.drawChannelAndLanes();
      this.drawLaneBadges();
      this.drawHudPanels();
      this.drawCalmPulseButton();
    }
    continueEndless() {
      this.clearOverlay();
      this.endlessMode = true;
      this.screen = "playing";
      this.wave += 1;
      this.waveProgress = 0;
      this.patience = Math.min(this.maxPatience, this.patience + 25);
      this.spawnTimerMs = 600;
      this.announceWave(this.wave);
      this.drawHudPanels();
      this.drawCalmPulseButton();
    }
    announceWave(waveNum) {
      const cfg = getWaveConfig(waveNum);
      this.waveAnnounceTitle.setText(`WAVE ${waveNum} \u2022 ${cfg.title.toUpperCase()}`);
      this.waveAnnounceSub.setText(cfg.subtitle);
      const bw = Math.max(300, this.waveAnnounceTitle.width + 52);
      const bh = 74;
      this.waveAnnounceBg.clear();
      this.waveAnnounceBg.fillStyle(2625561, 0.9);
      this.waveAnnounceBg.fillRoundedRect(-bw / 2, -bh / 2, bw, bh, 18);
      this.waveAnnounceBg.lineStyle(3, 16639626, 0.85);
      this.waveAnnounceBg.strokeRoundedRect(-bw / 2, -bh / 2, bw, bh, 18);
      this.waveAnnounceContainer.setAlpha(1);
      this.waveBannerTimer = 2.4;
    }
    setGate(lane) {
      if (this.gateLane === lane) return;
      this.gateLane = lane;
      gameAudio.playGateSwitch(lane === "tolerance");
      if (typeof navigator !== "undefined" && navigator.vibrate) {
        navigator.vibrate(10);
      }
      this.drawChannelAndLanes();
      this.drawLaneBadges();
    }
    toggleGate() {
      this.setGate(this.gateLane === "tolerance" ? "quarantine" : "tolerance");
    }
    triggerCalmPulse() {
      if (this.screen !== "playing" || this.desensitization < 100) return false;
      this.desensitization = Math.max(0, this.desensitization - 100);
      this.toleranceLevel += 1;
      this.mastSensitivity = Math.max(12, this.mastSensitivity - 48);
      this.patience = Math.min(this.maxPatience, this.patience + 14);
      this.calmWaveSlowTimer = 4.2;
      this.mastCalmFlashTimer = 2.6;
      const bonus = 250 * this.toleranceLevel;
      this.score += bonus;
      this.syncBestRecord();
      gameAudio.playDesensitizeWave();
      if (typeof navigator !== "undefined" && navigator.vibrate) {
        navigator.vibrate([15, 40, 20]);
      }
      const ring = this.add.circle(this.layout.mastX, this.layout.channelY, 36).setStrokeStyle(6, 7268279, 0.95).setFillStyle(3462041, 0.16).setDepth(16);
      this.calmRings.push({
        ring,
        life: 0,
        maxLife: 0.95,
        maxRadius: Math.max(this.layout.w, this.layout.h) * 0.65
      });
      this.spawnSparkleBurst(this.layout.mastX, this.layout.channelY, 7268279, 16);
      this.spawnFloatingBanner(
        this.layout.mastX,
        this.layout.channelY - 64,
        `DESENSITIZED! LV.${this.toleranceLevel} +${bonus}`,
        "#6ee7b7"
      );
      this.drawHudPanels();
      this.drawCalmPulseButton();
      return true;
    }
    isCalmBonusActive() {
      return this.streak >= 4 || this.calmWaveSlowTimer > 0;
    }
    getStreakMultiplier() {
      if (this.streak >= 12) return 4;
      if (this.streak >= 8) return 3;
      if (this.streak >= 4) return 2;
      return 1;
    }
    clearParticles() {
      for (const p of this.particles) {
        p.sprite.destroy();
        p.halo.destroy();
        p.labelBg.destroy();
        p.labelText.destroy();
      }
      this.particles = [];
      this.draggingParticle = null;
    }
    spawnParticle(forcedKind, startFraction = 0) {
      const waveCfg = getWaveConfig(this.wave);
      let kind;
      if (forcedKind) {
        kind = forcedKind;
      } else {
        const harmlessPool = waveCfg.allowedKinds.filter((k) => !PARTICLE_DEFS[k].isThreat);
        const threatPool = waveCfg.allowedKinds.filter((k) => PARTICLE_DEFS[k].isThreat);
        const pickThreat = Math.random() < waveCfg.threatRatio;
        const pool = pickThreat && threatPool.length > 0 ? threatPool : harmlessPool;
        kind = pool[Math.floor(Math.random() * pool.length)];
      }
      const def = PARTICLE_DEFS[kind];
      const startX = startFraction > 0 ? this.layout.w * startFraction : this.layout.spawnX;
      const laneJitter = (Math.random() - 0.5) * (this.layout.channelHalfH * 0.72);
      const startY = this.layout.channelY + laneJitter;
      const targetPx = Math.max(46, def.displaySize * this.layout.scale);
      const spriteScale = targetPx / def.sourceBodyWidth;
      const halo = this.add.circle(startX, startY, targetPx * 0.54, def.accentColor, def.isThreat ? 0.24 : 0.2).setStrokeStyle(2.5, def.accentColor, def.isThreat ? 0.85 : 0.75).setDepth(9);
      const sprite = this.add.image(startX, startY, def.textureKey).setScale(spriteScale).setDepth(10).setInteractive({ useHandCursor: true });
      const labelText = this.add.text(startX, startY + targetPx * 0.56, def.shortLabel, {
        fontFamily: "LilitaOne, sans-serif",
        fontSize: this.layout.isCompact ? "10px" : "11px",
        color: def.isThreat ? "#ffe4e6" : "#fffbeb"
      }).setOrigin(0.5, 0.5).setDepth(10.6);
      const labelBg = this.add.rectangle(
        startX,
        startY + targetPx * 0.56,
        labelText.width + 10,
        16,
        def.isThreat ? 5771560 : 1461819,
        0.82
      ).setDepth(10.5);
      const particle = {
        id: this.nextParticleId++,
        kind,
        isThreat: def.isThreat,
        sprite,
        halo,
        labelBg,
        labelText,
        x: startX,
        y: startY,
        baseY: startY,
        speed: waveCfg.baseSpeed * (0.94 + Math.random() * 0.14),
        phase: Math.random() * Math.PI * 2,
        state: "incoming",
        routeProgress: 0,
        routeStartX: startX,
        routeStartY: startY,
        resolved: false,
        dragActive: false,
        dragStartY: startY
      };
      sprite.on("pointerdown", (pointer) => {
        gameAudio.unlockAndPlayBgm();
        if (this.screen !== "playing" || particle.state !== "incoming") return;
        particle.dragActive = true;
        particle.dragStartY = pointer.y;
        this.draggingParticle = particle;
      });
      this.particles.push(particle);
    }
    routeParticle(p, lane, viaDirectFlick) {
      if (p.state !== "incoming") return;
      p.state = lane === "tolerance" ? "routing_top" : "routing_bottom";
      p.routeProgress = 0;
      p.routeStartX = p.x;
      p.routeStartY = p.y;
      if (this.screen === "playing") {
        this.evaluateSort(p, lane, viaDirectFlick);
      }
    }
    evaluateSort(p, lane, viaDirectFlick) {
      if (p.resolved) return;
      p.resolved = true;
      const correct = lane === "tolerance" && !p.isThreat || lane === "quarantine" && p.isThreat;
      const def = PARTICLE_DEFS[p.kind];
      const fxX = Math.max(this.layout.gateX, p.x);
      const fxY = lane === "tolerance" ? this.layout.topLaneY : this.layout.botLaneY;
      if (correct) {
        this.sortedCorrect += 1;
        this.streak += 1;
        this.waveProgress += 1;
        const mult = this.getStreakMultiplier();
        const flickBonus = viaDirectFlick ? 15 : 0;
        const pts = (def.points + flickBonus) * mult;
        this.score += pts;
        if (!p.isThreat) {
          this.desensitization = Math.min(125, this.desensitization + 22);
          this.mastSensitivity = Math.max(10, this.mastSensitivity - 6);
          gameAudio.playToleranceChime(this.streak);
          this.spawnSparkleBurst(fxX, fxY, 7268279, 10);
          this.spawnFloatingBanner(fxX, fxY - 24, `TOLERATED! +${pts}`, "#6ee7b7");
          if (this.desensitization >= 120) {
            this.triggerCalmPulse();
          }
        } else {
          gameAudio.playQuarantinePop(this.streak);
          this.spawnSparkleBurst(fxX, fxY, 10859772, 12);
          this.spawnFloatingBanner(fxX, fxY - 24, `QUARANTINED! +${pts}`, "#a5b4fc");
        }
        if (this.isCalmBonusActive()) {
          this.patience = Math.min(this.maxPatience, this.patience + 1.8);
        }
        this.syncBestRecord();
        this.checkWaveCompletion();
      } else {
        this.sortedWrong += 1;
        this.streak = 0;
        if (!p.isThreat && lane === "quarantine") {
          this.triggerHistamineGrenade(
            fxX,
            fxY,
            18,
            "FALSE ALARM! HISTAMINE -18%"
          );
        } else {
          this.triggerHistamineGrenade(
            fxX,
            fxY,
            22,
            "THREAT BREACH! -22%"
          );
        }
      }
      this.drawHudPanels();
      this.drawCalmPulseButton();
    }
    triggerHistamineGrenade(x, y, damage, message) {
      this.patience = Math.max(0, this.patience - damage);
      this.mastSensitivity = Math.min(95, this.mastSensitivity + 16);
      this.swellPulse = 1;
      this.mastAlertFlashTimer = 1.3;
      gameAudio.playHistamineBoom();
      this.cameras.main.shake(260, 0.011);
      if (typeof navigator !== "undefined" && navigator.vibrate) {
        navigator.vibrate([30, 30, 40]);
      }
      const colors = [16723555, 16739179, 16498468, 14239471];
      for (let i = 0; i < 12; i++) {
        const angle = i / 12 * Math.PI * 2 + Math.random() * 0.4;
        const spd = 40 + Math.random() * 110;
        const c = this.add.circle(x, y, 16 + Math.random() * 14, colors[i % colors.length], 0.72).setDepth(18);
        this.clouds.push({
          circle: c,
          vx: Math.cos(angle) * spd,
          vy: Math.sin(angle) * spd,
          life: 0,
          maxLife: 0.75 + Math.random() * 0.35,
          startScale: 0.5,
          endScale: 2.1 + Math.random() * 0.9
        });
      }
      this.spawnFloatingBanner(x, y - 28, message, "#fda4af");
      if (this.patience <= 0) {
        this.handleGameOver();
      }
    }
    checkWaveCompletion() {
      const waveCfg = getWaveConfig(this.wave);
      if (this.waveProgress < waveCfg.targetSorts) return;
      gameAudio.playWaveClear();
      this.syncBestRecord();
      if (!this.endlessMode && this.wave >= WAVES.length) {
        this.screen = "victory";
        this.clearParticles();
        this.drawHudPanels();
        this.drawCalmPulseButton();
        this.showVictoryOverlay();
        return;
      }
      this.wave += 1;
      this.waveProgress = 0;
      this.patience = Math.min(this.maxPatience, this.patience + 18);
      this.announceWave(this.wave);
    }
    handleGameOver() {
      this.screen = "gameover";
      this.syncBestRecord();
      this.clearParticles();
      this.drawHudPanels();
      this.drawCalmPulseButton();
      this.showGameOverOverlay();
    }
    syncBestRecord() {
      const improved = this.score > this.record.bestScore || this.wave > this.record.highestWave || this.toleranceLevel > this.record.bestToleranceLevel;
      if (!improved) return;
      this.record = {
        schemaVersion: 1,
        bestScore: Math.max(this.record.bestScore, this.score),
        highestWave: Math.max(this.record.highestWave, this.wave),
        bestToleranceLevel: Math.max(this.record.bestToleranceLevel, this.toleranceLevel)
      };
      void saveState("pollen_peacekeeper_records", this.record);
    }
    spawnSparkleBurst(x, y, color, count) {
      for (let i = 0; i < count; i++) {
        const star = this.add.image(x, y, "sparkle_star").setTint(color).setScale(0.35 + Math.random() * 0.45).setDepth(19).setBlendMode(import_phaser2.default.BlendModes.ADD);
        const angle = i / count * Math.PI * 2 + Math.random() * 0.5;
        const dist = 34 + Math.random() * 64;
        this.tweens.add({
          targets: star,
          x: x + Math.cos(angle) * dist,
          y: y + Math.sin(angle) * dist,
          alpha: 0,
          scale: 0.08,
          angle: 120,
          duration: 460 + Math.random() * 220,
          ease: "Cubic.easeOut",
          onComplete: () => star.destroy()
        });
      }
    }
    spawnFloatingBanner(x, y, msg, color) {
      const clampedX = import_phaser2.default.Math.Clamp(x, 120, this.layout.w - 120);
      const clampedY = import_phaser2.default.Math.Clamp(y, 82, this.layout.h - 70);
      const txt = this.add.text(clampedX, clampedY, msg, {
        fontFamily: "LilitaOne, sans-serif",
        fontSize: this.layout.isCompact ? "16px" : "20px",
        color,
        stroke: "#240b14",
        strokeThickness: 5
      }).setOrigin(0.5, 0.5).setDepth(26);
      this.banners.push({ text: txt, vy: -42, life: 0, maxLife: 1.05 });
    }
    pollGamepad() {
      if (typeof navigator === "undefined" || !navigator.getGamepads) return;
      const pads = navigator.getGamepads();
      const gp = pads?.[0];
      if (!gp) return;
      const up = (gp.axes[1] ?? 0) < -0.5 || Boolean(gp.buttons[12]?.pressed);
      const down = (gp.axes[1] ?? 0) > 0.5 || Boolean(gp.buttons[13]?.pressed);
      const btnA = Boolean(gp.buttons[0]?.pressed);
      const btnB = Boolean(gp.buttons[1]?.pressed || gp.buttons[2]?.pressed);
      if (up && !this.prevGpUp && this.screen === "playing") this.setGate("tolerance");
      if (down && !this.prevGpDown && this.screen === "playing") this.setGate("quarantine");
      if (btnA && !this.prevGpA) {
        gameAudio.unlockAndPlayBgm();
        if (this.screen === "playing") this.toggleGate();
        else if (this.screen === "title" || this.screen === "gameover") this.startNewRun();
        else if (this.screen === "victory") this.continueEndless();
      }
      if (btnB && !this.prevGpB && this.screen === "playing") {
        this.triggerCalmPulse();
      }
      this.prevGpUp = up;
      this.prevGpDown = down;
      this.prevGpA = btnA;
      this.prevGpB = btnB;
    }
    update(_time, delta) {
      if (this.paused) return;
      const dt = Math.min(0.05, delta / 1e3);
      this.pollGamepad();
      this.stepSimulation(dt);
    }
    stepSimulation(dt) {
      this.simTime += dt;
      for (const m of this.ambientMotes) {
        m.x += m.vx * dt;
        m.y += (m.vy + Math.sin(this.simTime * 1.4 + m.phase) * 10) * dt;
        if (m.x > this.layout.w + 20) m.x = -20;
        if (m.y < -20) m.y = this.layout.h + 20;
        if (m.y > this.layout.h + 20) m.y = -20;
        m.dot.setPosition(m.x, m.y);
        m.dot.setAlpha(m.baseAlpha + 0.14 * Math.sin(this.simTime * 2.5 + m.phase));
      }
      const targetCalmAlpha = this.screen === "playing" && this.isCalmBonusActive() ? 0.13 : 0;
      this.calmOverlay.setAlpha(
        import_phaser2.default.Math.Linear(this.calmOverlay.alpha, targetCalmAlpha, Math.min(1, dt * 4))
      );
      if (this.calmWaveSlowTimer > 0) this.calmWaveSlowTimer = Math.max(0, this.calmWaveSlowTimer - dt);
      if (this.swellPulse > 0) this.swellPulse = Math.max(0, this.swellPulse - dt * 1.6);
      if (this.mastAlertFlashTimer > 0) {
        this.mastAlertFlashTimer = Math.max(0, this.mastAlertFlashTimer - dt);
      }
      if (this.mastCalmFlashTimer > 0) {
        this.mastCalmFlashTimer = Math.max(0, this.mastCalmFlashTimer - dt);
      }
      if (this.waveBannerTimer > 0) {
        this.waveBannerTimer = Math.max(0, this.waveBannerTimer - dt);
        if (this.waveBannerTimer < 0.5) {
          this.waveAnnounceContainer.setAlpha(this.waveBannerTimer / 0.5);
        }
      }
      if (this.screen === "playing") {
        this.heartbeatTimer += dt;
        const beatInterval = this.isCalmBonusActive() ? 1.55 : 2.3;
        if (this.heartbeatTimer >= beatInterval) {
          this.heartbeatTimer = 0;
          gameAudio.playHeartbeat();
        }
      }
      if (this.screen === "playing") {
        const waveCfg = getWaveConfig(this.wave);
        const calmFactor = this.isCalmBonusActive() ? 0.45 : 1;
        const tolMitigation = Math.max(0.55, 1 - (this.toleranceLevel - 1) * 0.08);
        this.mastSensitivity += waveCfg.sensitivityRisePerSec * calmFactor * tolMitigation * dt;
        if (this.mastSensitivity >= 100) {
          this.mastSensitivity = 56;
          this.triggerHistamineGrenade(
            this.layout.mastX,
            this.layout.channelY,
            14,
            "OVERZEALOUS MAST CELL! -14%"
          );
        }
        if (this.isCalmBonusActive() && this.patience < this.maxPatience) {
          this.patience = Math.min(this.maxPatience, this.patience + 1.4 * dt);
        }
        this.spawnTimerMs -= dt * 1e3 * (this.isCalmBonusActive() ? 0.85 : 1);
        if (this.spawnTimerMs <= 0) {
          this.spawnParticle();
          this.spawnTimerMs = waveCfg.spawnIntervalMs * (0.88 + Math.random() * 0.24);
        }
      } else if (this.screen === "title") {
        this.spawnTimerMs -= dt * 1e3;
        if (this.spawnTimerMs <= 0 && this.particles.length < 4) {
          this.spawnParticle();
          this.spawnTimerMs = 2100;
        }
      }
      const desiredMastTex = this.mastAlertFlashTimer > 0 || this.mastSensitivity >= 74 ? "mast_cell_alarm" : this.mastCalmFlashTimer > 0 || this.mastSensitivity <= 38 || this.isCalmBonusActive() ? "mast_cell_calm" : "mast_cell";
      if (desiredMastTex !== this.mastCurrentTexture) {
        this.applyMastCellVisual(desiredMastTex);
      }
      const jitter = this.mastSensitivity >= 70 && this.screen === "playing" ? Math.sin(this.simTime * 36) * 3.2 : 0;
      const breathe = Math.sin(this.simTime * 3.2) * 2.5;
      this.mastSprite.setPosition(this.layout.mastX + jitter, this.layout.channelY + breathe);
      const speedFactor = this.isCalmBonusActive() ? 0.78 : 1;
      const widthScale = this.layout.w / 1280;
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        if (p.state === "incoming") {
          p.x += p.speed * speedFactor * widthScale * dt;
          if (!p.dragActive) {
            p.y = p.baseY + Math.sin(this.simTime * 3.2 + p.phase) * 9;
          }
          p.sprite.setRotation(Math.sin(this.simTime * 2.2 + p.phase) * (p.isThreat ? 0.14 : 0.08));
          if (p.x >= this.layout.gateX) {
            const lane = this.screen === "title" ? p.isThreat ? "quarantine" : "tolerance" : this.gateLane;
            this.routeParticle(p, lane, false);
          }
        } else {
          const targetY = p.state === "routing_top" ? this.layout.topLaneY : this.layout.botLaneY;
          p.routeProgress += dt * 1.45;
          const t = Math.min(1, p.routeProgress);
          const ease = 1 - Math.pow(1 - t, 2);
          p.x = import_phaser2.default.Math.Linear(p.routeStartX, this.layout.exitX, ease);
          p.y = import_phaser2.default.Math.Linear(p.routeStartY, targetY, Math.min(1, ease * 1.55));
          p.sprite.setRotation(p.sprite.rotation + dt * (p.state === "routing_top" ? 1.2 : 3.2));
          if (p.routeProgress >= 1) {
            p.sprite.destroy();
            p.halo.destroy();
            p.labelBg.destroy();
            p.labelText.destroy();
            this.particles.splice(i, 1);
            continue;
          }
        }
        const def = PARTICLE_DEFS[p.kind];
        const labelOffsetY = Math.max(30, def.displaySize * this.layout.scale * 0.56);
        p.sprite.setPosition(p.x, p.y);
        p.halo.setPosition(p.x, p.y);
        p.labelBg.setPosition(p.x, p.y + labelOffsetY);
        p.labelText.setPosition(p.x, p.y + labelOffsetY);
      }
      for (let i = this.clouds.length - 1; i >= 0; i--) {
        const c = this.clouds[i];
        c.life += dt;
        const t = Math.min(1, c.life / c.maxLife);
        c.circle.x += c.vx * dt * (1 - t * 0.6);
        c.circle.y += c.vy * dt * (1 - t * 0.6);
        c.circle.setScale(import_phaser2.default.Math.Linear(c.startScale, c.endScale, t));
        c.circle.setAlpha((1 - t) * 0.72);
        if (c.life >= c.maxLife) {
          c.circle.destroy();
          this.clouds.splice(i, 1);
        }
      }
      for (let i = this.calmRings.length - 1; i >= 0; i--) {
        const r = this.calmRings[i];
        r.life += dt;
        const t = Math.min(1, r.life / r.maxLife);
        r.ring.setRadius(import_phaser2.default.Math.Linear(36, r.maxRadius, 1 - Math.pow(1 - t, 3)));
        r.ring.setAlpha(1 - t);
        if (r.life >= r.maxLife) {
          r.ring.destroy();
          this.calmRings.splice(i, 1);
        }
      }
      for (let i = this.banners.length - 1; i >= 0; i--) {
        const b = this.banners[i];
        b.life += dt;
        b.text.y += b.vy * dt;
        const t = b.life / b.maxLife;
        b.text.setAlpha(t > 0.65 ? Math.max(0, 1 - (t - 0.65) / 0.35) : 1);
        if (b.life >= b.maxLife) {
          b.text.destroy();
          this.banners.splice(i, 1);
        }
      }
      this.drawChannelAndLanes();
      this.drawGateDiverter();
      this.drawMastReceptorsAndRing();
      this.drawAirwaySwell();
      if (this.screen === "playing") {
        this.drawHudPanels();
        this.drawCalmPulseButton();
      }
    }
    setPaused(val) {
      this.paused = val;
    }
    getSnapshot() {
      const waveCfg = getWaveConfig(this.wave);
      return {
        screen: this.screen,
        score: this.score,
        bestScore: Math.max(this.record.bestScore, this.score),
        lives: Math.ceil(this.patience / 20),
        patience: Math.round(this.patience),
        maxPatience: this.maxPatience,
        wave: this.wave,
        waveTitle: waveCfg.title,
        waveProgress: this.waveProgress,
        waveTarget: waveCfg.targetSorts,
        streak: this.streak,
        calmBonusActive: this.isCalmBonusActive(),
        desensitization: Math.round(this.desensitization),
        toleranceLevel: this.toleranceLevel,
        mastSensitivity: Math.round(this.mastSensitivity),
        gateLane: this.gateLane,
        sortedCorrect: this.sortedCorrect,
        sortedWrong: this.sortedWrong,
        activeParticles: this.particles.length,
        player: {
          gateLane: this.gateLane,
          toleranceLevel: this.toleranceLevel,
          calmBonusActive: this.isCalmBonusActive()
        }
      };
    }
  };

  // src/main.ts
  var DEFAULT_SNAPSHOT = {
    screen: "title",
    score: 0,
    bestScore: 0,
    lives: 5,
    patience: 100,
    maxPatience: 100,
    wave: 1,
    waveTitle: "Spring Breeze",
    waveProgress: 0,
    waveTarget: 12,
    streak: 0,
    calmBonusActive: false,
    desensitization: 0,
    toleranceLevel: 1,
    mastSensitivity: 52,
    gateLane: "tolerance",
    sortedCorrect: 0,
    sortedWrong: 0,
    activeParticles: 0,
    player: {
      gateLane: "tolerance",
      toleranceLevel: 1,
      calmBonusActive: false
    }
  };
  var config = {
    type: import_phaser3.default.AUTO,
    parent: "game-root",
    width: window.innerWidth || 1280,
    height: window.innerHeight || 720,
    backgroundColor: "#2c141c",
    scale: {
      mode: import_phaser3.default.Scale.RESIZE,
      autoCenter: import_phaser3.default.Scale.NO_CENTER
    },
    render: {
      antialias: true,
      mipmapFilter: "LINEAR_MIPMAP_LINEAR"
    },
    scene: [BootScene, GameScene]
  };
  var game = new import_phaser3.default.Game(config);
  game.events.once("ready", () => {
    const canvas = game.canvas;
    if (canvas) {
      canvas.addEventListener("webglcontextlost", (ev) => {
        ev.preventDefault();
      });
    }
  });
  function getGameScene() {
    const scene = game.scene?.getScene("GameScene");
    return scene && scene.scene.isActive() ? scene : null;
  }
  window.game = {
    get state() {
      const scene = getGameScene();
      return scene ? scene.getSnapshot() : DEFAULT_SNAPSHOT;
    },
    sim(seconds) {
      const scene = getGameScene();
      if (!scene) return;
      const steps = Math.max(1, Math.round(seconds * 60));
      const dt = seconds / steps;
      for (let i = 0; i < steps; i++) {
        scene.stepSimulation(dt);
      }
    },
    pause() {
      getGameScene()?.setPaused(true);
    },
    resume() {
      getGameScene()?.setPaused(false);
    },
    startGame() {
      getGameScene()?.startNewRun();
    },
    setGate(lane) {
      getGameScene()?.setGate(lane);
    },
    triggerCalmPulse() {
      return getGameScene()?.triggerCalmPulse() ?? false;
    }
  };
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLWxVc2liTS9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uL3NyYy9tYWluLnRzIiwgIi4uL3NyYy9zY2VuZXMvQm9vdFNjZW5lLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0udHMiLCAiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpby50cyIsICIuLi9zcmMvYXVkaW8udHMiLCAiLi4vc3JjL3NjZW5lcy9HYW1lU2NlbmUudHMiLCAiLi4vc3JjL2NvbmZpZy50cyJdLAogICJzb3VyY2VzQ29udGVudCI6IFsibW9kdWxlLmV4cG9ydHMgPSBnbG9iYWxUaGlzLlBoYXNlcjtcbiIsICJpbXBvcnQgUGhhc2VyIGZyb20gJ3BoYXNlcic7XG5pbXBvcnQgeyBCb290U2NlbmUgfSBmcm9tICcuL3NjZW5lcy9Cb290U2NlbmUnO1xuaW1wb3J0IHsgR2FtZVNjZW5lIH0gZnJvbSAnLi9zY2VuZXMvR2FtZVNjZW5lJztcbmltcG9ydCB0eXBlIHsgR2FtZVN0YXRlU25hcHNob3QsIExhbmVDaG9pY2UgfSBmcm9tICcuL3R5cGVzJztcblxuY29uc3QgREVGQVVMVF9TTkFQU0hPVDogR2FtZVN0YXRlU25hcHNob3QgPSB7XG4gIHNjcmVlbjogJ3RpdGxlJyxcbiAgc2NvcmU6IDAsXG4gIGJlc3RTY29yZTogMCxcbiAgbGl2ZXM6IDUsXG4gIHBhdGllbmNlOiAxMDAsXG4gIG1heFBhdGllbmNlOiAxMDAsXG4gIHdhdmU6IDEsXG4gIHdhdmVUaXRsZTogJ1NwcmluZyBCcmVlemUnLFxuICB3YXZlUHJvZ3Jlc3M6IDAsXG4gIHdhdmVUYXJnZXQ6IDEyLFxuICBzdHJlYWs6IDAsXG4gIGNhbG1Cb251c0FjdGl2ZTogZmFsc2UsXG4gIGRlc2Vuc2l0aXphdGlvbjogMCxcbiAgdG9sZXJhbmNlTGV2ZWw6IDEsXG4gIG1hc3RTZW5zaXRpdml0eTogNTIsXG4gIGdhdGVMYW5lOiAndG9sZXJhbmNlJyxcbiAgc29ydGVkQ29ycmVjdDogMCxcbiAgc29ydGVkV3Jvbmc6IDAsXG4gIGFjdGl2ZVBhcnRpY2xlczogMCxcbiAgcGxheWVyOiB7XG4gICAgZ2F0ZUxhbmU6ICd0b2xlcmFuY2UnLFxuICAgIHRvbGVyYW5jZUxldmVsOiAxLFxuICAgIGNhbG1Cb251c0FjdGl2ZTogZmFsc2UsXG4gIH0sXG59O1xuXG5jb25zdCBjb25maWc6IFBoYXNlci5UeXBlcy5Db3JlLkdhbWVDb25maWcgPSB7XG4gIHR5cGU6IFBoYXNlci5BVVRPLFxuICBwYXJlbnQ6ICdnYW1lLXJvb3QnLFxuICB3aWR0aDogd2luZG93LmlubmVyV2lkdGggfHwgMTI4MCxcbiAgaGVpZ2h0OiB3aW5kb3cuaW5uZXJIZWlnaHQgfHwgNzIwLFxuICBiYWNrZ3JvdW5kQ29sb3I6ICcjMmMxNDFjJyxcbiAgc2NhbGU6IHtcbiAgICBtb2RlOiBQaGFzZXIuU2NhbGUuUkVTSVpFLFxuICAgIGF1dG9DZW50ZXI6IFBoYXNlci5TY2FsZS5OT19DRU5URVIsXG4gIH0sXG4gIHJlbmRlcjoge1xuICAgIGFudGlhbGlhczogdHJ1ZSxcbiAgICBtaXBtYXBGaWx0ZXI6ICdMSU5FQVJfTUlQTUFQX0xJTkVBUicsXG4gIH0sXG4gIHNjZW5lOiBbQm9vdFNjZW5lLCBHYW1lU2NlbmVdLFxufTtcblxuY29uc3QgZ2FtZSA9IG5ldyBQaGFzZXIuR2FtZShjb25maWcpO1xuXG4vLyBIYW5kbGUgV2ViR0wgY29udGV4dCBsb3NzIGdyYWNlZnVsbHlcbmdhbWUuZXZlbnRzLm9uY2UoJ3JlYWR5JywgKCkgPT4ge1xuICBjb25zdCBjYW52YXMgPSBnYW1lLmNhbnZhcztcbiAgaWYgKGNhbnZhcykge1xuICAgIGNhbnZhcy5hZGRFdmVudExpc3RlbmVyKCd3ZWJnbGNvbnRleHRsb3N0JywgKGV2KSA9PiB7XG4gICAgICBldi5wcmV2ZW50RGVmYXVsdCgpO1xuICAgIH0pO1xuICB9XG59KTtcblxuZnVuY3Rpb24gZ2V0R2FtZVNjZW5lKCk6IEdhbWVTY2VuZSB8IG51bGwge1xuICBjb25zdCBzY2VuZSA9IGdhbWUuc2NlbmU/LmdldFNjZW5lKCdHYW1lU2NlbmUnKSBhcyBHYW1lU2NlbmUgfCB1bmRlZmluZWQ7XG4gIHJldHVybiBzY2VuZSAmJiBzY2VuZS5zY2VuZS5pc0FjdGl2ZSgpID8gc2NlbmUgOiBudWxsO1xufVxuXG53aW5kb3cuZ2FtZSA9IHtcbiAgZ2V0IHN0YXRlKCk6IEdhbWVTdGF0ZVNuYXBzaG90IHtcbiAgICBjb25zdCBzY2VuZSA9IGdldEdhbWVTY2VuZSgpO1xuICAgIHJldHVybiBzY2VuZSA/IHNjZW5lLmdldFNuYXBzaG90KCkgOiBERUZBVUxUX1NOQVBTSE9UO1xuICB9LFxuICBzaW0oc2Vjb25kczogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3Qgc2NlbmUgPSBnZXRHYW1lU2NlbmUoKTtcbiAgICBpZiAoIXNjZW5lKSByZXR1cm47XG4gICAgY29uc3Qgc3RlcHMgPSBNYXRoLm1heCgxLCBNYXRoLnJvdW5kKHNlY29uZHMgKiA2MCkpO1xuICAgIGNvbnN0IGR0ID0gc2Vjb25kcyAvIHN0ZXBzO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgc3RlcHM7IGkrKykge1xuICAgICAgc2NlbmUuc3RlcFNpbXVsYXRpb24oZHQpO1xuICAgIH1cbiAgfSxcbiAgcGF1c2UoKTogdm9pZCB7XG4gICAgZ2V0R2FtZVNjZW5lKCk/LnNldFBhdXNlZCh0cnVlKTtcbiAgfSxcbiAgcmVzdW1lKCk6IHZvaWQge1xuICAgIGdldEdhbWVTY2VuZSgpPy5zZXRQYXVzZWQoZmFsc2UpO1xuICB9LFxuICBzdGFydEdhbWUoKTogdm9pZCB7XG4gICAgZ2V0R2FtZVNjZW5lKCk/LnN0YXJ0TmV3UnVuKCk7XG4gIH0sXG4gIHNldEdhdGUobGFuZTogTGFuZUNob2ljZSk6IHZvaWQge1xuICAgIGdldEdhbWVTY2VuZSgpPy5zZXRHYXRlKGxhbmUpO1xuICB9LFxuICB0cmlnZ2VyQ2FsbVB1bHNlKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiBnZXRHYW1lU2NlbmUoKT8udHJpZ2dlckNhbG1QdWxzZSgpID8/IGZhbHNlO1xuICB9LFxufTtcbiIsICJpbXBvcnQgUGhhc2VyIGZyb20gJ3BoYXNlcic7XG5pbXBvcnQgeyBnYW1lQXVkaW8gfSBmcm9tICcuLi9hdWRpbyc7XG5cbmV4cG9ydCBjbGFzcyBCb290U2NlbmUgZXh0ZW5kcyBQaGFzZXIuU2NlbmUge1xuICBjb25zdHJ1Y3RvcigpIHtcbiAgICBzdXBlcignQm9vdFNjZW5lJyk7XG4gIH1cblxuICBwcmVsb2FkKCk6IHZvaWQge1xuICAgIHRoaXMubG9hZC5pbWFnZSgndmFzY3VsYXJfYmcnLCAnYXNzZXRzL2JhY2tncm91bmRzL3Zhc2N1bGFyX2JnLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnbWFzdF9jZWxsJywgJ2Fzc2V0cy9zcHJpdGVzL21hc3RfY2VsbC5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ21hc3RfY2VsbF9jYWxtJywgJ2Fzc2V0cy9zcHJpdGVzL21hc3RfY2VsbF9jYWxtLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnbWFzdF9jZWxsX2FsYXJtJywgJ2Fzc2V0cy9zcHJpdGVzL21hc3RfY2VsbF9hbGFybS5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ3BvbGxlbicsICdhc3NldHMvc3ByaXRlcy9wb2xsZW4ucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdwZWFudXQnLCAnYXNzZXRzL3Nwcml0ZXMvcGVhbnV0LnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnZGFuZGVyJywgJ2Fzc2V0cy9zcHJpdGVzL2RhbmRlci5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ3BhdGhvZ2VuJywgJ2Fzc2V0cy9zcHJpdGVzL3BhdGhvZ2VuLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnaGVsbWludGgnLCAnYXNzZXRzL3Nwcml0ZXMvaGVsbWludGgucG5nJyk7XG4gIH1cblxuICBjcmVhdGUoKTogdm9pZCB7XG4gICAgLy8gR2VuZXJhdGUgc21hbGwgcHJvY2VkdXJhbCBwYXJ0aWNsZSB0ZXh0dXJlcyBvbmNlIGFjcm9zcyByZXN0YXJ0c1xuICAgIGlmICghdGhpcy50ZXh0dXJlcy5leGlzdHMoJ3NvZnRfZG90JykpIHtcbiAgICAgIGNvbnN0IGNhbnZhc1RleCA9IHRoaXMudGV4dHVyZXMuY3JlYXRlQ2FudmFzKCdzb2Z0X2RvdCcsIDMyLCAzMik7XG4gICAgICBpZiAoY2FudmFzVGV4KSB7XG4gICAgICAgIGNvbnN0IGN0eCA9IGNhbnZhc1RleC5nZXRDb250ZXh0KCk7XG4gICAgICAgIGNvbnN0IGdyYWQgPSBjdHguY3JlYXRlUmFkaWFsR3JhZGllbnQoMTYsIDE2LCAxLCAxNiwgMTYsIDE1KTtcbiAgICAgICAgZ3JhZC5hZGRDb2xvclN0b3AoMCwgJ3JnYmEoMjU1LDI1NSwyNTUsMSknKTtcbiAgICAgICAgZ3JhZC5hZGRDb2xvclN0b3AoMC40NSwgJ3JnYmEoMjU1LDI1NSwyNTUsMC43KScpO1xuICAgICAgICBncmFkLmFkZENvbG9yU3RvcCgxLCAncmdiYSgyNTUsMjU1LDI1NSwwKScpO1xuICAgICAgICBjdHguZmlsbFN0eWxlID0gZ3JhZDtcbiAgICAgICAgY3R4LmZpbGxSZWN0KDAsIDAsIDMyLCAzMik7XG4gICAgICAgIGNhbnZhc1RleC5yZWZyZXNoKCk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgaWYgKCF0aGlzLnRleHR1cmVzLmV4aXN0cygnc3BhcmtsZV9zdGFyJykpIHtcbiAgICAgIGNvbnN0IGNhbnZhc1RleCA9IHRoaXMudGV4dHVyZXMuY3JlYXRlQ2FudmFzKCdzcGFya2xlX3N0YXInLCAzMiwgMzIpO1xuICAgICAgaWYgKGNhbnZhc1RleCkge1xuICAgICAgICBjb25zdCBjdHggPSBjYW52YXNUZXguZ2V0Q29udGV4dCgpO1xuICAgICAgICBjdHgudHJhbnNsYXRlKDE2LCAxNik7XG4gICAgICAgIGN0eC5maWxsU3R5bGUgPSAnI2ZmZmZmZic7XG4gICAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCA4OyBpKyspIHtcbiAgICAgICAgICBjb25zdCByID0gaSAlIDIgPT09IDAgPyAxNCA6IDQ7XG4gICAgICAgICAgY29uc3QgYSA9IChpICogTWF0aC5QSSkgLyA0O1xuICAgICAgICAgIGNvbnN0IHggPSBNYXRoLmNvcyhhKSAqIHI7XG4gICAgICAgICAgY29uc3QgeSA9IE1hdGguc2luKGEpICogcjtcbiAgICAgICAgICBpZiAoaSA9PT0gMCkgY3R4Lm1vdmVUbyh4LCB5KTtcbiAgICAgICAgICBlbHNlIGN0eC5saW5lVG8oeCwgeSk7XG4gICAgICAgIH1cbiAgICAgICAgY3R4LmNsb3NlUGF0aCgpO1xuICAgICAgICBjdHguZmlsbCgpO1xuICAgICAgICBjYW52YXNUZXgucmVmcmVzaCgpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIEtpY2sgb2ZmIGF1ZGlvIGxvYWRpbmcgaW4gdGhlIGJhY2tncm91bmRcbiAgICB2b2lkIGdhbWVBdWRpby5pbml0KCk7XG5cbiAgICAvLyBFeHBsaWNpdGx5IGxvYWQgT0ZMIGZvbnRzIHNvIENhbnZhcyB0ZXh0IHVzZXMgdGhlbSBmcm9tIHRoZSB2ZXJ5IGZpcnN0IGZyYW1lXG4gICAgY29uc3QgZm9udHNSZWFkeSA9IGRvY3VtZW50LmZvbnRzXG4gICAgICA/IFByb21pc2UuYWxsKFtcbiAgICAgICAgICBkb2N1bWVudC5mb250cy5sb2FkKCc0MDAgMzZweCBcIkxpbGl0YU9uZVwiJyksXG4gICAgICAgICAgZG9jdW1lbnQuZm9udHMubG9hZCgnNDAwIDE2cHggXCJWYXJlbGFSb3VuZFwiJyksXG4gICAgICAgICAgZG9jdW1lbnQuZm9udHMucmVhZHksXG4gICAgICAgIF0pLmNhdGNoKCgpID0+IHVuZGVmaW5lZClcbiAgICAgIDogUHJvbWlzZS5yZXNvbHZlKCk7XG4gICAgZm9udHNSZWFkeS50aGVuKCgpID0+IHtcbiAgICAgIHRoaXMuc2NlbmUuc3RhcnQoJ0dhbWVTY2VuZScpO1xuICAgIH0pO1xuICB9XG59XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IFBsYXRmb3JtIHN0b3JhZ2UsIGF1dG8tc2F2ZSwgYW5kIHRvdWNoLWdhbWVwYWQgaGVscGVycyBmb3JcbiAqIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIFdyYXBzIGB3aW5kb3cucGlsbG93Zm9ydD8uc3RvcmFnZWAgKHdpdGggYSBzYWZlIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrIGZvclxuICogbG9jYWwgcGxheXRlc3RzIGFuZCBzdGFuZGFsb25lIHByZXZpZXdzKSBhbmQgYHdpbmRvdy5waWxsb3dmb3J0Py5nYW1lcGFkYFxuICogc28gZ2FtZXMgZG8gbm90IG5lZWQgdG8gcmUtaW1wbGVtZW50IHBlcnNpc3RlbmNlIHBsdW1iaW5nIG9yIHJlYWQgU0RLIGAuZC50c2BcbiAqIGZpbGVzIG9uIGV2ZXJ5IGJ1aWxkLlxuICovXG5cbi8qKiBBIHRvdWNoLWdhbWVwYWQgYnV0dG9uIHNwZWMgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCB0eXBlIEdhbWVwYWRCdXR0b24gPSB0cnVlIHwgc3RyaW5nIHwge2xhYmVsOiBzdHJpbmc7IGtleTogc3RyaW5nfTtcblxuLyoqIFRvdWNoLWdhbWVwYWQgY29udHJvbCBsYXlvdXQgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgR2FtZXBhZENvbnRyb2xzIHtcbiAgZHBhZD86IHRydWUgfCAnYXJyb3dzJyB8ICd3YXNkJztcbiAgYT86IEdhbWVwYWRCdXR0b247XG4gIGI/OiBHYW1lcGFkQnV0dG9uO1xuICB4PzogR2FtZXBhZEJ1dHRvbjtcbiAgeT86IEdhbWVwYWRCdXR0b247XG4gIGxvb2s/OiAoZHg6IG51bWJlciwgZHk6IG51bWJlcikgPT4gdm9pZDtcbiAgem9vbT86IHRydWU7XG59XG5cbi8qKiBPcHRpb25zIGZvciByZWdpc3RlckF1dG9TYXZlKCksIG1hdGNoaW5nIGBwaWxsb3dmb3J0L3N0b3JhZ2UuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1dG9TYXZlT3B0aW9ucyB7XG4gIC8qKiBQZXJpb2RpYyBzYXZlIGludGVydmFsIGluIG1zIChkZWZhdWx0IDEwMDAwLCBtaW4gMTAwMDsgMCBkaXNhYmxlcykuICovXG4gIGludGVydmFsTXM/OiBudW1iZXI7XG4gIC8qKiBXaGVuIHNldCwgcGVyc2lzdHMgdGhlIGNhbGxiYWNrJ3MgcmV0dXJuIHZhbHVlIHVuZGVyIHRoaXMgc2luZ2xlIGtleS4gKi9cbiAga2V5Pzogc3RyaW5nO1xufVxuXG4vKiogQ2FsbGJhY2sgcGFzc2VkIHRvIHJlZ2lzdGVyQXV0b1NhdmUoKS4gKi9cbmV4cG9ydCB0eXBlIEF1dG9TYXZlQ2FsbGJhY2sgPSAoXG4gIHJlYXNvbjogc3RyaW5nLFxuKSA9PlxuICB8IFJlY29yZDxzdHJpbmcsIHVua25vd24+XG4gIHwgdW5rbm93blxuICB8IHZvaWRcbiAgfCBQcm9taXNlPFJlY29yZDxzdHJpbmcsIHVua25vd24+IHwgdW5rbm93biB8IHZvaWQ+O1xuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydFN0b3JhZ2Uge1xuICBnZXQ8VCA9IHVua25vd24+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU/OiBUKTogUHJvbWlzZTxUIHwgbnVsbD47XG4gIHNldDxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+O1xuICBkZWxldGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+O1xuICBvbkF1dG9TYXZlKGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLCBvcHRpb25zPzogQXV0b1NhdmVPcHRpb25zKTogKCkgPT4gdm9pZDtcbn1cblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRHbG9iYWwge1xuICBzdG9yYWdlPzogUGlsbG93Zm9ydFN0b3JhZ2U7XG4gIGdhbWVwYWQ/OiB7XG4gICAgc2V0Q29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkO1xuICB9O1xufVxuXG4vKipcbiAqIE1heCB0aW1lIChtcykgdG8gd2FpdCBmb3IgdGhlIHBhcmVudC1mcmFtZSBzdG9yYWdlIGJyaWRnZSBiZWZvcmUgZmFsbGluZyBiYWNrXG4gKiB0byBgbG9jYWxTdG9yYWdlYC4gUHJldmVudHMgMTVzIGZyZWV6ZXMgd2hlbiBhIGdhbWUgaXMgZW1iZWRkZWQgaW4gYW4gaWZyYW1lXG4gKiB3aXRob3V0IFBpbGxvd2ZvcnQncyBzdG9yYWdlIGhvc3QgKGUuZy4gWmlwbGluZSBTeFMgb3IgQ3Jvd2RQaXgpLlxuICovXG5jb25zdCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyA9IDIwMDA7XG5cbi8qKiBTdG9yYWdlIGluc3RhbmNlcyB0aGF0IHRpbWVkIG91dCB3aXRoIG5vIGhvc3QgcmVzcG9uZGVyIChjaXJjdWl0IGJyZWFrZXIpLiAqL1xuY29uc3QgdGltZWRPdXRTdG9yYWdlcyA9IG5ldyBXZWFrU2V0PFBpbGxvd2ZvcnRTdG9yYWdlPigpO1xuXG5mdW5jdGlvbiBnZXRQaWxsb3dmb3J0KCk6IFBpbGxvd2ZvcnRHbG9iYWwgfCB1bmRlZmluZWQge1xuICByZXR1cm4gKGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfSkucGlsbG93Zm9ydDtcbn1cblxuZnVuY3Rpb24gY2FsbEhvc3RTdG9yYWdlPFQ+KFxuICBzdG9yYWdlOiBQaWxsb3dmb3J0U3RvcmFnZSxcbiAgZm46ICgpID0+IFByb21pc2U8VD4sXG4pOiBQcm9taXNlPFQ+IHtcbiAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIFByb21pc2UucmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgfVxuICByZXR1cm4gbmV3IFByb21pc2U8VD4oKHJlc29sdmUsIHJlamVjdCkgPT4ge1xuICAgIGxldCBzZXR0bGVkID0gZmFsc2U7XG4gICAgY29uc3QgdGltZXIgPSBzZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgIGlmIChzZXR0bGVkKSByZXR1cm47XG4gICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgIHRpbWVkT3V0U3RvcmFnZXMuYWRkKHN0b3JhZ2UpO1xuICAgICAgY29uc29sZS53YXJuKFxuICAgICAgICAnW3dlYi1raXRdIGhvc3Qgc3RvcmFnZSB0aW1lZCBvdXQ7IGZhbGxpbmcgYmFjayB0byBsb2NhbFN0b3JhZ2UgZm9yIHRoaXMgc2Vzc2lvbi4nLFxuICAgICAgKTtcbiAgICAgIHJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gICAgfSwgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMpO1xuXG4gICAgUHJvbWlzZS5yZXNvbHZlKClcbiAgICAgIC50aGVuKGZuKVxuICAgICAgLnRoZW4oXG4gICAgICAgICh2YWx1ZSkgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlc29sdmUodmFsdWUpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICAgKGVycikgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlamVjdChlcnIpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICk7XG4gIH0pO1xufVxuXG5mdW5jdGlvbiByZWFkTG9jYWxTdG9yYWdlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBUIHtcbiAgdHJ5IHtcbiAgICBjb25zdCByYXcgPSBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uZ2V0SXRlbShrZXkpO1xuICAgIGlmIChyYXcgPT09IG51bGwgfHwgcmF3ID09PSB1bmRlZmluZWQpIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gICAgcmV0dXJuIEpTT04ucGFyc2UocmF3KSBhcyBUO1xuICB9IGNhdGNoIHtcbiAgICByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICB9XG59XG5cbmZ1bmN0aW9uIHdyaXRlTG9jYWxTdG9yYWdlKGtleTogc3RyaW5nLCB2YWx1ZTogdW5rbm93bik6IHZvaWQge1xuICB0cnkge1xuICAgIGlmICh2YWx1ZSA9PT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCBzZXJpYWxpemVkID0gSlNPTi5zdHJpbmdpZnkodmFsdWUpO1xuICAgIGlmIChzZXJpYWxpemVkICE9PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5zZXRJdGVtKGtleSwgc2VyaWFsaXplZCk7XG4gICAgfVxuICB9IGNhdGNoIHtcbiAgICAvLyBPcGFxdWUgYmxvYjogaWZyYW1lcyBhbmQgcXVvdGEgZXJyb3JzIHRocm93OyBpZ25vcmUgc2FmZWx5LlxuICB9XG59XG5cbi8qKlxuICogUmVhZHMgcGVyc2lzdGVkIEpTT04gZm9yIGBrZXlgLCBmYWxsaW5nIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAgYW5kIHRoZW5cbiAqIGBkZWZhdWx0VmFsdWVgIHdoZW4gbWlzc2luZyBvciB1bnJlYWRhYmxlLlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gbG9hZFN0YXRlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmdldCkge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCB2YWx1ZSA9IGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PlxuICAgICAgICBzdG9yYWdlLmdldDxUPihrZXksIGRlZmF1bHRWYWx1ZSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHZhbHVlID09PSBudWxsIHx8IHZhbHVlID09PSB1bmRlZmluZWQgPyBkZWZhdWx0VmFsdWUgOiB2YWx1ZTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHJldHVybiByZWFkTG9jYWxTdG9yYWdlKGtleSwgZGVmYXVsdFZhbHVlKTtcbn1cblxuLyoqXG4gKiBQZXJzaXN0cyBKU09OLXNlcmlhbGl6YWJsZSBgdmFsdWVgIHVuZGVyIGBrZXlgIHZpYSBwbGF0Zm9ybSBzdG9yYWdlLCBmYWxsaW5nXG4gKiBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgLiBOZXZlciB0aHJvd3Mgb24gc3RvcmFnZSB1bmF2YWlsYWJpbGl0eS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHNhdmVTdGF0ZTxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LnNldCkge1xuICAgIHRyeSB7XG4gICAgICByZXR1cm4gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2Uuc2V0KGtleSwgdmFsdWUpKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHdyaXRlTG9jYWxTdG9yYWdlKGtleSwgdmFsdWUpO1xuICByZXR1cm4gdmFsdWU7XG59XG5cbi8qKiBEZWxldGVzIGBrZXlgIGZyb20gcGxhdGZvcm0gc3RvcmFnZSAob3IgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2spLiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGRlbGV0ZVN0YXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5kZWxldGUpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2UuZGVsZXRlKGtleSkpO1xuICAgICAgcmV0dXJuO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgdHJ5IHtcbiAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaW4gb3BhcXVlIGlmcmFtZXMuXG4gIH1cbn1cblxuZnVuY3Rpb24gbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogdm9pZCB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICB3cml0ZUxvY2FsU3RvcmFnZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgZm9yIChjb25zdCBbaywgdl0gb2YgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPikpIHtcbiAgICAgIGlmICh2ICE9PSB1bmRlZmluZWQpIHdyaXRlTG9jYWxTdG9yYWdlKGssIHYpO1xuICAgIH1cbiAgfVxufVxuXG5hc3luYyBmdW5jdGlvbiBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IFByb21pc2U8dm9pZD4ge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgYXdhaXQgc2F2ZVN0YXRlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pXG4gICAgICAgIC5maWx0ZXIoKFssIHZdKSA9PiB2ICE9PSB1bmRlZmluZWQpXG4gICAgICAgIC5tYXAoKFtrLCB2XSkgPT4gc2F2ZVN0YXRlKGssIHYpKSxcbiAgICApO1xuICB9XG59XG5cbi8qKlxuICogUmVnaXN0ZXJzIGFuIGF1dG8tc2F2ZSBjYWxsYmFjayB1c2luZyBgcGlsbG93Zm9ydC5zdG9yYWdlLm9uQXV0b1NhdmVgIHdoZW5cbiAqIGF2YWlsYWJsZSwgb3IgZmFsbHMgYmFjayB0byBgdmlzaWJpbGl0eWNoYW5nZWAsIGBwYWdlaGlkZWAsIGFuZCBhIHBlcmlvZGljXG4gKiB0aW1lciB3cml0aW5nIHRocm91Z2ggYHNhdmVTdGF0ZWAuIFJldHVybnMgYHVuc3Vic2NyaWJlKClgLlxuICovXG5leHBvcnQgZnVuY3Rpb24gcmVnaXN0ZXJBdXRvU2F2ZShcbiAgY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyA9IHt9LFxuKTogKCkgPT4gdm9pZCB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5vbkF1dG9TYXZlICYmICF0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBzdG9yYWdlLm9uQXV0b1NhdmUoYXN5bmMgKHJlYXNvbikgPT4ge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgICAgICByZXR1cm4gdW5kZWZpbmVkO1xuICAgICAgfVxuICAgICAgLy8gTWlycm9yIHRvIGxvY2FsU3RvcmFnZSAoY2F1Z2h0IG5vLW9wIGluIHJlYWwgUGlsbG93Zm9ydCBnYW1lIGlmcmFtZXMpXG4gICAgICAvLyBzbyBob3N0bGVzcyBpZnJhbWVzIHN0aWxsIHBlcnNpc3QgaWYgbm8gZWFybGllciByZWFkIHRpbWVkIG91dCwgd2hpbGVcbiAgICAgIC8vIHJldHVybmluZyBgZGF0YWAgcHJlc2VydmVzIHN0b3JhZ2UuanMncyBzZXRCYXRjaCArIGZsdXNoSW1tZWRpYXRlLlxuICAgICAgbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShkYXRhLCBvcHRpb25zKTtcbiAgICAgIHJldHVybiBkYXRhO1xuICAgIH0sIG9wdGlvbnMpO1xuICB9XG5cbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGNvbnN0IHJ1biA9IGFzeW5jIChyZWFzb246IHN0cmluZykgPT4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIHRyeSB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICB9IGNhdGNoIChlcnJvcikge1xuICAgICAgY29uc29sZS5lcnJvcignW3dlYi1raXRdIGF1dG8tc2F2ZTonLCBlcnJvcik7XG4gICAgfVxuICB9O1xuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCBsaXN0ZW5lck9wdHMgPSB7c2lnbmFsOiBhYm9ydC5zaWduYWx9O1xuICBjb25zdCBkb2MgPSAoZ2xvYmFsVGhpcyBhcyB7ZG9jdW1lbnQ/OiBEb2N1bWVudH0pLmRvY3VtZW50O1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBkb2M/LmFkZEV2ZW50TGlzdGVuZXIoXG4gICAgJ3Zpc2liaWxpdHljaGFuZ2UnLFxuICAgICgpID0+IHtcbiAgICAgIGlmIChkb2M/LnZpc2liaWxpdHlTdGF0ZSA9PT0gJ2hpZGRlbicpIHZvaWQgcnVuKCd2aXNpYmlsaXR5Y2hhbmdlJyk7XG4gICAgfSxcbiAgICBsaXN0ZW5lck9wdHMsXG4gICk7XG4gIHdpbj8uYWRkRXZlbnRMaXN0ZW5lcigncGFnZWhpZGUnLCAoKSA9PiB2b2lkIHJ1bigncGFnZWhpZGUnKSwgbGlzdGVuZXJPcHRzKTtcblxuICBjb25zdCByYXdJbnRlcnZhbCA9IG9wdGlvbnMuaW50ZXJ2YWxNcyA/PyAxMDAwMDtcbiAgbGV0IHRpbWVyOiBSZXR1cm5UeXBlPHR5cGVvZiBzZXRJbnRlcnZhbD4gfCBudWxsID0gbnVsbDtcbiAgaWYgKE51bWJlci5pc0Zpbml0ZShyYXdJbnRlcnZhbCkgJiYgcmF3SW50ZXJ2YWwgPiAwKSB7XG4gICAgY29uc3QgY2xhbXBlZE1zID0gTWF0aC5tYXgoMTAwMCwgcmF3SW50ZXJ2YWwpO1xuICAgIHRpbWVyID0gc2V0SW50ZXJ2YWwoKCkgPT4gdm9pZCBydW4oJ2ludGVydmFsJyksIGNsYW1wZWRNcyk7XG4gIH1cblxuICByZXR1cm4gKCkgPT4ge1xuICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICBhYm9ydC5hYm9ydCgpO1xuICAgIGlmICh0aW1lciAhPT0gbnVsbCkgY2xlYXJJbnRlcnZhbCh0aW1lcik7XG4gIH07XG59XG5cbi8qKlxuICogU2hvd3Mgb3IgdXBkYXRlcyB0b3VjaCBjb250cm9scyBvbiBwaG9uZXMsIG9yIGhpZGVzIHRoZW0gd2hlbiBgbnVsbGAuXG4gKiBTYWZlIG5vLW9wIHdoZW4gdGhlIHRvdWNoLWdhbWVwYWQgc2NyaXB0IGlzIG5vdCBsb2FkZWQuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBzZXRUb3VjaENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgKFxuICAgICAgZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9XG4gICAgKS5waWxsb3dmb3J0Py5nYW1lcGFkPy5zZXRDb250cm9scyhjb250cm9scyk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpZiB0b3VjaC1nYW1lcGFkIGhvc3Qgc2NyaXB0IGlzIHVuYXZhaWxhYmxlLlxuICB9XG59XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IEVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gcGx1bWJpbmcgZm9yIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIEhhbmRsZXMgZmlyc3QtZ2VzdHVyZSBBdWRpb0NvbnRleHQgdW5sb2NrLCBpZnJhbWUtc2FmZSBgZmV0Y2goc3RyaW5nKWAgYXVkaW9cbiAqIGxvYWRpbmcsIGxvb3BpbmcgQkdNIHdpdGggY3Jvc3NmYWRlL3N0b3AsIHJhdGUtbGltaXRlZCBvbmUtc2hvdCBTRlgsIHZvbHVtZVxuICogYnVzZXMsIGFuZCBvcHRpb25hbCBtdXRlIHBlcnNpc3RlbmNlLiBDb250YWlucyBubyBwcmVzZXQgc291bmRzOyBleHBvc2VzXG4gKiBgY29udGV4dGAgYW5kIGBzZnhHYWluYC9gYmdtR2FpbmAgc28gZ2FtZXMgd2l0aCBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocyBjYW5cbiAqIGNvbm5lY3QgaW50byB0aGUgc2FtZSB1bmxvY2tlZCwgbXV0ZS1hd2FyZSBidXMuXG4gKi9cblxuaW1wb3J0IHtsb2FkU3RhdGUsIHNhdmVTdGF0ZX0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5cbi8qKiBPcHRpb25zIGZvciBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb09wdGlvbnMge1xuICAvKiogSW5pdGlhbCBCR00gYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuNS4gKi9cbiAgYmdtVm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBTRlggYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuOC4gKi9cbiAgc2Z4Vm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBtdXRlIHN0YXRlIChvdmVycmlkZGVuIGlmIGBtdXRlU3RvcmFnZUtleWAgaGFzIGEgc2F2ZWQgdmFsdWUpLiAqL1xuICBtdXRlZD86IGJvb2xlYW47XG4gIC8qKiBXaGVuIHNldCwgbG9hZHMgYW5kIHBlcnNpc3RzIHRoZSBtdXRlIGJvb2xlYW4gdW5kZXIgdGhpcyBzdG9yYWdlIGtleS4gKi9cbiAgbXV0ZVN0b3JhZ2VLZXk/OiBzdHJpbmc7XG4gIC8qKiBEZWZhdWx0IG1pbmltdW0gbXMgYmV0d2VlbiBpZGVudGljYWwgU0ZYIHBsYXlzLiBEZWZhdWx0IDQwLiAqL1xuICBkZWZhdWx0U2Z4TWluR2FwTXM/OiBudW1iZXI7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHN1cHBseWluZyBhIGZha2UgQXVkaW9Db250ZXh0LiAqL1xuICBjcmVhdGVDb250ZXh0PzogKCkgPT4gQXVkaW9Db250ZXh0O1xuICAvKiogVGVzdCBob29rIGZvciB0aGUgbW9ub3RvbmljIGNsb2NrIChtcykuIERlZmF1bHRzIHRvIGBwZXJmb3JtYW5jZS5ub3dgLiAqL1xuICBub3c/OiAoKSA9PiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5QmdtKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEJnbVBsYXlPcHRpb25zIHtcbiAgbG9vcD86IGJvb2xlYW47XG4gIC8qKiBQZXItdHJhY2sgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBPcHRpb25hbCBmYWRlLWluL291dCBkdXJhdGlvbiBpbiBtcy4gRGVmYXVsdCAwLiAqL1xuICBmYWRlTXM/OiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5U2Z4KCkuICovXG5leHBvcnQgaW50ZXJmYWNlIFNmeFBsYXlPcHRpb25zIHtcbiAgLyoqIFBlci1wbGF5IGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogQmFzZSBwbGF5YmFjayByYXRlLiBEZWZhdWx0IDEuICovXG4gIHJhdGU/OiBudW1iZXI7XG4gIC8qKiBSYW5kb20gXHUwMEIxIHBsYXliYWNrIHJhdGUgc3ByZWFkIChlLmcuIDAuMDggXHUyMTkyIFtyYXRlLTAuMDgsIHJhdGUrMC4wOF0pLiAqL1xuICBqaXR0ZXI/OiBudW1iZXI7XG4gIC8qKiBNaW5pbXVtIG1zIGJldHdlZW4gcGxheXMgb2YgdGhlIHNhbWUga2V5LiBEZWZhdWx0cyB0byBgZGVmYXVsdFNmeE1pbkdhcE1zYC4gKi9cbiAgbWluR2FwTXM/OiBudW1iZXI7XG59XG5cbi8qKiBIYW5kbGUgcmV0dXJuZWQgYnkgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9NYW5hZ2VyIHtcbiAgLyoqIFVubG9ja2VkIEF1ZGlvQ29udGV4dCAobnVsbCBiZWZvcmUgZmlyc3QgdW5sb2NrIG9yIHdoZW4gdW5zdXBwb3J0ZWQpLiAqL1xuICByZWFkb25seSBjb250ZXh0OiBBdWRpb0NvbnRleHQgfCBudWxsO1xuICAvKiogQkdNIGdhaW4gYnVzIGZvciBjdXN0b20gcm91dGluZy4gKi9cbiAgcmVhZG9ubHkgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogU0ZYIGdhaW4gYnVzIGZvciBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocy4gKi9cbiAgcmVhZG9ubHkgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogTGF6aWx5IGNyZWF0ZXMgYW5kIHJlc3VtZXMgdGhlIEF1ZGlvQ29udGV4dDsgc2FmZSB0byBjYWxsIHJlcGVhdGVkbHkuICovXG4gIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+O1xuICAvKiogUHJlbG9hZHMgbmFtZWQgYXVkaW8gVVJMcyBpbiBwYXJhbGxlbDsgbmV2ZXIgcmVqZWN0cyBvbiBtaXNzaW5nIGZpbGVzLiAqL1xuICBsb2FkKFxuICAgIHRyYWNrczogUmVjb3JkPHN0cmluZywgc3RyaW5nIHwgVVJMPixcbiAgKTogUHJvbWlzZTx7bG9hZGVkOiBzdHJpbmdbXTsgZmFpbGVkOiBzdHJpbmdbXX0+O1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBsb29waW5nIEJHTS4gKi9cbiAgcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogQmdtUGxheU9wdGlvbnMpOiB2b2lkO1xuICAvKiogU3RvcHMgYWN0aXZlIEJHTSAod2l0aCBvcHRpb25hbCBmYWRlLW91dCBpbiBtcykuICovXG4gIHN0b3BCZ20oZmFkZU1zPzogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgYSBvbmUtc2hvdCBTRlguICovXG4gIHBsYXlTZngoa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IFNmeFBsYXlPcHRpb25zKTogdm9pZDtcbiAgc2V0TXV0ZWQobXV0ZWQ6IGJvb2xlYW4pOiB2b2lkO1xuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW47XG4gIGlzTXV0ZWQoKTogYm9vbGVhbjtcbiAgc2V0QmdtVm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgc2V0U2Z4Vm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFN0b3BzIGF1ZGlvLCByZW1vdmVzIGdlc3R1cmUgbGlzdGVuZXJzLCBhbmQgY2xvc2VzIHRoZSBBdWRpb0NvbnRleHQuICovXG4gIGRpc3Bvc2UoKTogdm9pZDtcbn1cblxuZnVuY3Rpb24gY2xhbXAwMSh2OiBudW1iZXIpOiBudW1iZXIge1xuICByZXR1cm4gTnVtYmVyLmlzRmluaXRlKHYpID8gTWF0aC5taW4oMSwgTWF0aC5tYXgoMCwgdikpIDogMDtcbn1cblxuYXN5bmMgZnVuY3Rpb24gcmVhZFNhdmVkTXV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8Ym9vbGVhbiB8IG51bGw+IHtcbiAgY29uc3QgdmFsID0gYXdhaXQgbG9hZFN0YXRlPGJvb2xlYW4gfCBudWxsPihrZXksIG51bGwpO1xuICByZXR1cm4gdHlwZW9mIHZhbCA9PT0gJ2Jvb2xlYW4nID8gdmFsIDogbnVsbDtcbn1cblxuZnVuY3Rpb24gd3JpdGVTYXZlZE11dGUoa2V5OiBzdHJpbmcsIG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gIHZvaWQgc2F2ZVN0YXRlKGtleSwgbXV0ZWQpO1xufVxuXG4vKiogQ3JlYXRlcyBhbiBlbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIG1hbmFnZXIgd2l0aCBhdXRvbWF0aWMgZ2VzdHVyZSB1bmxvY2suICovXG5leHBvcnQgZnVuY3Rpb24gY3JlYXRlQXVkaW8ob3B0aW9uczogQXVkaW9PcHRpb25zID0ge30pOiBBdWRpb01hbmFnZXIge1xuICBsZXQgYmdtVm9sdW1lID0gY2xhbXAwMShvcHRpb25zLmJnbVZvbHVtZSA/PyAwLjUpO1xuICBsZXQgc2Z4Vm9sdW1lID0gY2xhbXAwMShvcHRpb25zLnNmeFZvbHVtZSA/PyAwLjgpO1xuICBsZXQgbXV0ZWQgPSBCb29sZWFuKG9wdGlvbnMubXV0ZWQgPz8gZmFsc2UpO1xuICBjb25zdCBtdXRlU3RvcmFnZUtleSA9IG9wdGlvbnMubXV0ZVN0b3JhZ2VLZXk7XG4gIGNvbnN0IGRlZmF1bHRTZnhNaW5HYXBNcyA9IE1hdGgubWF4KDAsIG9wdGlvbnMuZGVmYXVsdFNmeE1pbkdhcE1zID8/IDQwKTtcbiAgY29uc3Qgbm93ID0gb3B0aW9ucy5ub3cgPz8gKCgpID0+IHBlcmZvcm1hbmNlLm5vdygpKTtcblxuICBsZXQgY3R4OiBBdWRpb0NvbnRleHQgfCBudWxsID0gbnVsbDtcbiAgbGV0IG1hc3RlckdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGxldCBtdXRlRXhwbGljaXRseVNldCA9IGZhbHNlO1xuXG4gIGNvbnN0IHJhd0J5dGVzID0gbmV3IE1hcDxzdHJpbmcsIEFycmF5QnVmZmVyPigpO1xuICBjb25zdCBkZWNvZGVkID0gbmV3IE1hcDxzdHJpbmcsIEF1ZGlvQnVmZmVyPigpO1xuICBjb25zdCBwZW5kaW5nTG9hZHMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTx2b2lkPj4oKTtcbiAgY29uc3QgcmVnaXN0ZXJlZEtleXMgPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgY29uc3QgcGVuZGluZ0RlY29kZXMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+PigpO1xuICBjb25zdCBsYXN0U2Z4QXQgPSBuZXcgTWFwPHN0cmluZywgbnVtYmVyPigpO1xuXG4gIGxldCBjdXJyZW50QmdtOiB7XG4gICAga2V5OiBzdHJpbmc7XG4gICAgc291cmNlOiBBdWRpb0J1ZmZlclNvdXJjZU5vZGU7XG4gICAgZ2FpbjogR2Fpbk5vZGU7XG4gIH0gfCBudWxsID0gbnVsbDtcbiAgbGV0IHBlbmRpbmdCZ206IHtrZXk6IHN0cmluZzsgb3B0czogQmdtUGxheU9wdGlvbnN9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBsb2FkaW5nQmdtS2V5OiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdlbmVyYXRpb24gPSAwO1xuXG4gIGlmIChtdXRlU3RvcmFnZUtleSkge1xuICAgIHZvaWQgcmVhZFNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSkudGhlbigoc2F2ZWQpID0+IHtcbiAgICAgIGlmICghZGlzcG9zZWQgJiYgIW11dGVFeHBsaWNpdGx5U2V0ICYmIHNhdmVkICE9PSBudWxsKSB7XG4gICAgICAgIG11dGVkID0gc2F2ZWQ7XG4gICAgICAgIHN5bmNHYWlucygpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gc3luY0dhaW5zKCk6IHZvaWQge1xuICAgIGlmIChtYXN0ZXJHYWluKSBtYXN0ZXJHYWluLmdhaW4udmFsdWUgPSBtdXRlZCA/IDAgOiAxO1xuICAgIGlmIChiZ21HYWluKSBiZ21HYWluLmdhaW4udmFsdWUgPSBiZ21Wb2x1bWU7XG4gICAgaWYgKHNmeEdhaW4pIHNmeEdhaW4uZ2Fpbi52YWx1ZSA9IHNmeFZvbHVtZTtcbiAgfVxuXG4gIGZ1bmN0aW9uIGVuc3VyZUNvbnRleHQoKTogQXVkaW9Db250ZXh0IHwgbnVsbCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBpZiAoY3R4KSByZXR1cm4gY3R4O1xuICAgIGNvbnN0IGN0b3IgPVxuICAgICAgb3B0aW9ucy5jcmVhdGVDb250ZXh0ID8/XG4gICAgICAoKCkgPT4ge1xuICAgICAgICBjb25zdCBBdWRpb0N0eCA9XG4gICAgICAgICAgZ2xvYmFsVGhpcy5BdWRpb0NvbnRleHQgPz9cbiAgICAgICAgICAoZ2xvYmFsVGhpcyBhcyB7d2Via2l0QXVkaW9Db250ZXh0PzogdHlwZW9mIEF1ZGlvQ29udGV4dH0pXG4gICAgICAgICAgICAud2Via2l0QXVkaW9Db250ZXh0O1xuICAgICAgICBpZiAoIUF1ZGlvQ3R4KSB0aHJvdyBuZXcgRXJyb3IoJ0F1ZGlvQ29udGV4dCB1bmF2YWlsYWJsZScpO1xuICAgICAgICByZXR1cm4gbmV3IEF1ZGlvQ3R4KCk7XG4gICAgICB9KTtcbiAgICB0cnkge1xuICAgICAgY3R4ID0gY3RvcigpO1xuICAgICAgbWFzdGVyR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIHNmeEdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgc2Z4R2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgbWFzdGVyR2Fpbi5jb25uZWN0KGN0eC5kZXN0aW5hdGlvbik7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSBjYXRjaCB7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gZmV0Y2hCeXRlcyh1cmw6IHN0cmluZyB8IFVSTCk6IFByb21pc2U8QXJyYXlCdWZmZXIgfCBudWxsPiB7XG4gICAgdHJ5IHtcbiAgICAgIC8vIFBsYWluIHN0cmluZyBmZXRjaCgpIHdvcmtzIGluc2lkZSB0aGUgYmxvYjogcHJldmlldyBpZnJhbWUgYnJpZGdlLlxuICAgICAgY29uc3QgcmVzID0gYXdhaXQgZmV0Y2goU3RyaW5nKHVybCkpO1xuICAgICAgaWYgKCFyZXMub2spIHJldHVybiBudWxsO1xuICAgICAgcmV0dXJuIGF3YWl0IHJlcy5hcnJheUJ1ZmZlcigpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gcmVzb2x2ZUJ1ZmZlcihrZXlPclVybDogc3RyaW5nKTogUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGNvbnN0IGNhY2hlZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoY2FjaGVkKSByZXR1cm4gY2FjaGVkO1xuICAgIGNvbnN0IGluZmxpZ2h0ID0gcGVuZGluZ0RlY29kZXMuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoaW5mbGlnaHQpIHJldHVybiBpbmZsaWdodDtcblxuICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgdHJ5IHtcbiAgICAgICAgY29uc3QgcGVuZGluZ0xvYWQgPSBwZW5kaW5nTG9hZHMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKHBlbmRpbmdMb2FkKSB7XG4gICAgICAgICAgYXdhaXQgcGVuZGluZ0xvYWQ7XG4gICAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBhZnRlckxvYWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgICAgICAgaWYgKGFmdGVyTG9hZCkgcmV0dXJuIGFmdGVyTG9hZDtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuIG51bGw7XG4gICAgICAgIGxldCBieXRlcyA9IHJhd0J5dGVzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmICghYnl0ZXMpIHtcbiAgICAgICAgICBpZiAocmVnaXN0ZXJlZEtleXMuaGFzKGtleU9yVXJsKSkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgZmV0Y2hlZCA9IGF3YWl0IGZldGNoQnl0ZXMoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmICghZmV0Y2hlZCB8fCBkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgYnl0ZXMgPSBmZXRjaGVkO1xuICAgICAgICB9XG4gICAgICAgIC8vIFNsaWNlIHNvIGRlY29kZUF1ZGlvRGF0YSBkZXRhY2hpbmcgdGhlIGJ1ZmZlciBkb2VzIG5vdCBjb3JydXB0IGNhY2hlLlxuICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBhdWRpb0N0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICBkZWNvZGVkLnNldChrZXlPclVybCwgYnVmKTtcbiAgICAgICAgcmV0dXJuIGJ1ZjtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgIH0gZmluYWxseSB7XG4gICAgICAgIHBlbmRpbmdEZWNvZGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICB9XG4gICAgfSkoKTtcbiAgICBwZW5kaW5nRGVjb2Rlcy5zZXQoa2V5T3JVcmwsIHRhc2spO1xuICAgIHJldHVybiB0YXNrO1xuICB9XG5cbiAgZnVuY3Rpb24gc3RvcEJnbShmYWRlTXMgPSAwKTogdm9pZCB7XG4gICAgYmdtR2VuZXJhdGlvbisrO1xuICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgIGlmICghY3VycmVudEJnbSkgcmV0dXJuO1xuICAgIGNvbnN0IGFjdGl2ZSA9IGN1cnJlbnRCZ207XG4gICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgdHJ5IHtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGN0eCAmJiBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uY2FuY2VsU2NoZWR1bGVkVmFsdWVzPy4odCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LihhY3RpdmUuZ2Fpbi5nYWluLnZhbHVlLCB0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCh0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AoKTtcbiAgICAgIH1cbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIFNvdXJjZSBtYXkgYWxyZWFkeSBoYXZlIGVuZGVkLlxuICAgIH1cbiAgfVxuXG4gIGZ1bmN0aW9uIHN0YXJ0QmdtTm93KGtleTogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucywgZ2VuOiBudW1iZXIpOiB2b2lkIHtcbiAgICBsb2FkaW5nQmdtS2V5ID0ga2V5O1xuICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXkpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgaWYgKGdlbiA9PT0gYmdtR2VuZXJhdGlvbiAmJiBsb2FkaW5nQmdtS2V5ID09PSBrZXkpIHtcbiAgICAgICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgICB9XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgZ2VuICE9PSBiZ21HZW5lcmF0aW9uIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhYmdtR2Fpbikge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAoY3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgICBwZW5kaW5nQmdtID0ge2tleSwgb3B0c307XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgY29uc3QgdGFyZ2V0Vm9sID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICBzb3VyY2UubG9vcCA9IG9wdHMubG9vcCA/PyB0cnVlO1xuICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3QoYmdtR2Fpbik7XG4gICAgICBjb25zdCBmYWRlTXMgPSBNYXRoLm1heCgwLCBvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LigwLCB0KTtcbiAgICAgICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKHRhcmdldFZvbCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gdGFyZ2V0Vm9sO1xuICAgICAgfVxuICAgICAgc291cmNlLm9uZW5kZWQgPSAoKSA9PiB7XG4gICAgICAgIGlmIChjdXJyZW50QmdtPy5zb3VyY2UgPT09IHNvdXJjZSkge1xuICAgICAgICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgICAgICB9XG4gICAgICB9O1xuICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICBjdXJyZW50QmdtID0ge2tleSwgc291cmNlLCBnYWlufTtcbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMgPSB7fSk6IHZvaWQge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGlmIChjdXJyZW50QmdtPy5rZXkgPT09IGtleU9yVXJsIHx8IGxvYWRpbmdCZ21LZXkgPT09IGtleU9yVXJsKSByZXR1cm47XG4gICAgc3RvcEJnbShvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICBjb25zdCBnZW4gPSArK2JnbUdlbmVyYXRpb247XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHBlbmRpbmdCZ20gPSB7a2V5OiBrZXlPclVybCwgb3B0c307XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHN0YXJ0QmdtTm93KGtleU9yVXJsLCBvcHRzLCBnZW4pO1xuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gdW5sb2NrKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHgpIHJldHVybjtcbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICB0cnkge1xuICAgICAgICBhd2FpdCBhdWRpb0N0eC5yZXN1bWUoKTtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgfVxuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3J1bm5pbmcnKSB7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgaWYgKHBlbmRpbmdCZ20gJiYgIWRpc3Bvc2VkKSB7XG4gICAgICAgIGNvbnN0IHtrZXksIG9wdHN9ID0gcGVuZGluZ0JnbTtcbiAgICAgICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgICAgIHN0YXJ0QmdtTm93KGtleSwgb3B0cywgYmdtR2VuZXJhdGlvbik7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGlmICh3aW4/LmFkZEV2ZW50TGlzdGVuZXIpIHtcbiAgICBjb25zdCBvbkdlc3R1cmUgPSAoKSA9PiB7XG4gICAgICB2b2lkIHVubG9jaygpO1xuICAgIH07XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gIH1cblxuICByZXR1cm4ge1xuICAgIGdldCBjb250ZXh0KCkge1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9LFxuICAgIGdldCBiZ21HYWluKCkge1xuICAgICAgcmV0dXJuIGJnbUdhaW47XG4gICAgfSxcbiAgICBnZXQgc2Z4R2FpbigpIHtcbiAgICAgIHJldHVybiBzZnhHYWluO1xuICAgIH0sXG4gICAgdW5sb2NrLFxuICAgIGFzeW5jIGxvYWQodHJhY2tzKSB7XG4gICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiB7bG9hZGVkOiBbXSwgZmFpbGVkOiBPYmplY3Qua2V5cyh0cmFja3MpfTtcbiAgICAgIGNvbnN0IGxvYWRlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGNvbnN0IGZhaWxlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgICBPYmplY3QuZW50cmllcyh0cmFja3MpLm1hcCgoW2tleSwgdXJsXSkgPT4ge1xuICAgICAgICAgIHJlZ2lzdGVyZWRLZXlzLmFkZChrZXkpO1xuICAgICAgICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgICAgICAgY29uc3QgYnl0ZXMgPSBhd2FpdCBmZXRjaEJ5dGVzKHVybCk7XG4gICAgICAgICAgICBpZiAoIWJ5dGVzIHx8IGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGlmIChjdHgpIHtcbiAgICAgICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBjdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgICAgICAgICBpZiAoZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIGRlY29kZWQuc2V0KGtleSwgYnVmKTtcbiAgICAgICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfSBjYXRjaCB7XG4gICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHJhd0J5dGVzLnNldChrZXksIGJ5dGVzKTtcbiAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgfSkoKTtcbiAgICAgICAgICBjb25zdCB0cmFja2VkID0gdGFzay5maW5hbGx5KCgpID0+IHtcbiAgICAgICAgICAgIGlmIChwZW5kaW5nTG9hZHMuZ2V0KGtleSkgPT09IHRyYWNrZWQpIHtcbiAgICAgICAgICAgICAgcGVuZGluZ0xvYWRzLmRlbGV0ZShrZXkpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH0pO1xuICAgICAgICAgIHBlbmRpbmdMb2Fkcy5zZXQoa2V5LCB0cmFja2VkKTtcbiAgICAgICAgICByZXR1cm4gdHJhY2tlZDtcbiAgICAgICAgfSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHtsb2FkZWQsIGZhaWxlZH07XG4gICAgfSxcbiAgICBwbGF5QmdtLFxuICAgIHN0b3BCZ20sXG4gICAgcGxheVNmeChrZXlPclVybCwgb3B0cyA9IHt9KSB7XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQpIHJldHVybjtcbiAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcgfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgIGNvbnN0IG1pbkdhcCA9IG9wdHMubWluR2FwTXMgPz8gZGVmYXVsdFNmeE1pbkdhcE1zO1xuICAgICAgY29uc3QgdCA9IG5vdygpO1xuICAgICAgY29uc3QgcHJldiA9IGxhc3RTZnhBdC5nZXQoa2V5T3JVcmwpO1xuICAgICAgaWYgKG1pbkdhcCA+IDAgJiYgcHJldiAhPT0gdW5kZWZpbmVkICYmIHQgLSBwcmV2IDwgbWluR2FwKSByZXR1cm47XG4gICAgICBsYXN0U2Z4QXQuc2V0KGtleU9yVXJsLCB0KTtcblxuICAgICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleU9yVXJsKS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgICBjb25zdCBiYXNlUmF0ZSA9IG9wdHMucmF0ZSA/PyAxO1xuICAgICAgICBjb25zdCBqaXR0ZXIgPSBvcHRzLmppdHRlciA/PyAwO1xuICAgICAgICBpZiAoc291cmNlLnBsYXliYWNrUmF0ZSkge1xuICAgICAgICAgIHNvdXJjZS5wbGF5YmFja1JhdGUudmFsdWUgPVxuICAgICAgICAgICAgaml0dGVyID4gMFxuICAgICAgICAgICAgICA/IE1hdGgubWF4KDAuMjUsIGJhc2VSYXRlICsgKE1hdGgucmFuZG9tKCkgKiAyIC0gMSkgKiBqaXR0ZXIpXG4gICAgICAgICAgICAgIDogYmFzZVJhdGU7XG4gICAgICAgIH1cbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICAgIGdhaW4uY29ubmVjdChzZnhHYWluKTtcbiAgICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICB9KTtcbiAgICB9LFxuICAgIHNldE11dGVkKG5leHQpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gQm9vbGVhbihuZXh0KTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgIH0sXG4gICAgdG9nZ2xlTXV0ZSgpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gIW11dGVkO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgICByZXR1cm4gbXV0ZWQ7XG4gICAgfSxcbiAgICBpc011dGVkOiAoKSA9PiBtdXRlZCxcbiAgICBzZXRCZ21Wb2x1bWUodm9sdW1lKSB7XG4gICAgICBiZ21Wb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIHNldFNmeFZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIHNmeFZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgZGlzcG9zZSgpIHtcbiAgICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICAgIHN0b3BCZ20oKTtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBjb25zdCB0b0Nsb3NlID0gY3R4O1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIG1hc3RlckdhaW4gPSBudWxsO1xuICAgICAgYmdtR2FpbiA9IG51bGw7XG4gICAgICBzZnhHYWluID0gbnVsbDtcbiAgICAgIHZvaWQgdG9DbG9zZT8uY2xvc2U/LigpLmNhdGNoKCgpID0+IHt9KTtcbiAgICB9LFxuICB9O1xufVxuIiwgImltcG9ydCB7IGNyZWF0ZUF1ZGlvLCB0eXBlIEF1ZGlvTWFuYWdlciB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvYXVkaW8nO1xuXG5jb25zdCBBVURJT19UUkFDS1M6IFJlY29yZDxzdHJpbmcsIHN0cmluZz4gPSB7XG4gIGJnbTogJ2Fzc2V0cy9hdWRpby9iZ21fY2FsbV9mbG93Lm1wMycsXG4gIHNvcnRfdG9sZXJhbmNlOiAnYXNzZXRzL2F1ZGlvL3NmeF9zb3J0X3RvbGVyYW5jZS53YXYnLFxuICBzb3J0X3F1YXJhbnRpbmU6ICdhc3NldHMvYXVkaW8vc2Z4X3NvcnRfcXVhcmFudGluZS53YXYnLFxuICBnYXRlX3N3aXRjaDogJ2Fzc2V0cy9hdWRpby9zZnhfZ2F0ZV9zd2l0Y2gud2F2JyxcbiAgaGlzdGFtaW5lX2Jvb206ICdhc3NldHMvYXVkaW8vc2Z4X2hpc3RhbWluZV9ib29tLndhdicsXG4gIGRlc2Vuc2l0aXplOiAnYXNzZXRzL2F1ZGlvL3NmeF9kZXNlbnNpdGl6ZS53YXYnLFxuICBoZWFydGJlYXQ6ICdhc3NldHMvYXVkaW8vc2Z4X2hlYXJ0YmVhdC53YXYnLFxuICB3YXZlX2NsZWFyOiAnYXNzZXRzL2F1ZGlvL3NmeF93YXZlX2NsZWFyLndhdicsXG59O1xuXG5leHBvcnQgY2xhc3MgR2FtZUF1ZGlvIHtcbiAgcHJpdmF0ZSBtYW5hZ2VyOiBBdWRpb01hbmFnZXI7XG4gIHByaXZhdGUgbG9hZGVkID0gZmFsc2U7XG4gIHByaXZhdGUgYmdtU3RhcnRlZCA9IGZhbHNlO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHRoaXMubWFuYWdlciA9IGNyZWF0ZUF1ZGlvKHtcbiAgICAgIGJnbVZvbHVtZTogMC4zNixcbiAgICAgIHNmeFZvbHVtZTogMC43MixcbiAgICAgIG11dGVTdG9yYWdlS2V5OiAncG9sbGVuX3BlYWNla2VlcGVyX211dGVkJyxcbiAgICAgIGRlZmF1bHRTZnhNaW5HYXBNczogNDUsXG4gICAgfSk7XG4gIH1cblxuICBhc3luYyBpbml0KCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmICh0aGlzLmxvYWRlZCkgcmV0dXJuO1xuICAgIHRoaXMubG9hZGVkID0gdHJ1ZTtcbiAgICBhd2FpdCB0aGlzLm1hbmFnZXIubG9hZChBVURJT19UUkFDS1MpO1xuICB9XG5cbiAgdW5sb2NrQW5kUGxheUJnbSgpOiB2b2lkIHtcbiAgICB0aGlzLm1hbmFnZXIudW5sb2NrKCk7XG4gICAgaWYgKCF0aGlzLmJnbVN0YXJ0ZWQgJiYgdGhpcy5sb2FkZWQpIHtcbiAgICAgIHRoaXMuYmdtU3RhcnRlZCA9IHRydWU7XG4gICAgICB0aGlzLm1hbmFnZXIucGxheUJnbSgnYmdtJywgeyBsb29wOiB0cnVlLCB2b2x1bWU6IDAuMzQsIGZhZGVNczogNjAwIH0pO1xuICAgIH1cbiAgfVxuXG4gIHBsYXlUb2xlcmFuY2VDaGltZShzdHJlYWs6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IHJhdGUgPSBNYXRoLm1pbigxLjM4LCAwLjk4ICsgc3RyZWFrICogMC4wNDUpO1xuICAgIHRoaXMubWFuYWdlci5wbGF5U2Z4KCdzb3J0X3RvbGVyYW5jZScsIHsgdm9sdW1lOiAwLjcyLCByYXRlLCBqaXR0ZXI6IDAuMDMgfSk7XG4gIH1cblxuICBwbGF5UXVhcmFudGluZVBvcChzdHJlYWs6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IHJhdGUgPSBNYXRoLm1pbigxLjI4LCAwLjk2ICsgc3RyZWFrICogMC4wMzUpO1xuICAgIHRoaXMubWFuYWdlci5wbGF5U2Z4KCdzb3J0X3F1YXJhbnRpbmUnLCB7IHZvbHVtZTogMC42OCwgcmF0ZSwgaml0dGVyOiAwLjA0IH0pO1xuICB9XG5cbiAgcGxheUdhdGVTd2l0Y2goaXNUb3A6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLm1hbmFnZXIucGxheVNmeCgnZ2F0ZV9zd2l0Y2gnLCB7XG4gICAgICB2b2x1bWU6IDAuNDUsXG4gICAgICByYXRlOiBpc1RvcCA/IDEuMTIgOiAwLjksXG4gICAgICBtaW5HYXBNczogMzUsXG4gICAgfSk7XG4gIH1cblxuICBwbGF5SGlzdGFtaW5lQm9vbSgpOiB2b2lkIHtcbiAgICB0aGlzLm1hbmFnZXIucGxheVNmeCgnaGlzdGFtaW5lX2Jvb20nLCB7IHZvbHVtZTogMC44NSwgcmF0ZTogMC45NSwgaml0dGVyOiAwLjA2IH0pO1xuICB9XG5cbiAgcGxheURlc2Vuc2l0aXplV2F2ZSgpOiB2b2lkIHtcbiAgICB0aGlzLm1hbmFnZXIucGxheVNmeCgnZGVzZW5zaXRpemUnLCB7IHZvbHVtZTogMC44OCwgcmF0ZTogMS4wIH0pO1xuICB9XG5cbiAgcGxheUhlYXJ0YmVhdCgpOiB2b2lkIHtcbiAgICB0aGlzLm1hbmFnZXIucGxheVNmeCgnaGVhcnRiZWF0JywgeyB2b2x1bWU6IDAuMjgsIHJhdGU6IDEuMCwgbWluR2FwTXM6IDcwMCB9KTtcbiAgfVxuXG4gIHBsYXlXYXZlQ2xlYXIoKTogdm9pZCB7XG4gICAgdGhpcy5tYW5hZ2VyLnBsYXlTZngoJ3dhdmVfY2xlYXInLCB7IHZvbHVtZTogMC44MiwgcmF0ZTogMS4wIH0pO1xuICB9XG5cbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuIHtcbiAgICByZXR1cm4gdGhpcy5tYW5hZ2VyLnRvZ2dsZU11dGUoKTtcbiAgfVxuXG4gIGlzTXV0ZWQoKTogYm9vbGVhbiB7XG4gICAgcmV0dXJuIHRoaXMubWFuYWdlci5pc011dGVkKCk7XG4gIH1cbn1cblxuZXhwb3J0IGNvbnN0IGdhbWVBdWRpbyA9IG5ldyBHYW1lQXVkaW8oKTtcbiIsICJpbXBvcnQgUGhhc2VyIGZyb20gJ3BoYXNlcic7XG5pbXBvcnQgeyBsb2FkU3RhdGUsIHNhdmVTdGF0ZSwgcmVnaXN0ZXJBdXRvU2F2ZSB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuaW1wb3J0IHtcbiAgREVGQVVMVF9SRUNPUkQsXG4gIE1BU1RfQ0VMTF9CT0RZX0hFSUdIVFMsXG4gIFBBUlRJQ0xFX0RFRlMsXG4gIFdBVkVTLFxuICBnZXRXYXZlQ29uZmlnLFxufSBmcm9tICcuLi9jb25maWcnO1xuaW1wb3J0IHsgZ2FtZUF1ZGlvIH0gZnJvbSAnLi4vYXVkaW8nO1xuaW1wb3J0IHR5cGUge1xuICBHYW1lU3RhdGVTbmFwc2hvdCxcbiAgTGFuZUNob2ljZSxcbiAgUGFydGljbGVLaW5kLFxuICBQZXJzaXN0ZW50UmVjb3JkLFxuICBTY3JlZW5TdGF0ZSxcbn0gZnJvbSAnLi4vdHlwZXMnO1xuXG5pbnRlcmZhY2UgRmxvd1BhcnRpY2xlIHtcbiAgaWQ6IG51bWJlcjtcbiAga2luZDogUGFydGljbGVLaW5kO1xuICBpc1RocmVhdDogYm9vbGVhbjtcbiAgc3ByaXRlOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIGhhbG86IFBoYXNlci5HYW1lT2JqZWN0cy5BcmM7XG4gIGxhYmVsQmc6IFBoYXNlci5HYW1lT2JqZWN0cy5SZWN0YW5nbGU7XG4gIGxhYmVsVGV4dDogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHg6IG51bWJlcjtcbiAgeTogbnVtYmVyO1xuICBiYXNlWTogbnVtYmVyO1xuICBzcGVlZDogbnVtYmVyO1xuICBwaGFzZTogbnVtYmVyO1xuICBzdGF0ZTogJ2luY29taW5nJyB8ICdyb3V0aW5nX3RvcCcgfCAncm91dGluZ19ib3R0b20nIHwgJ3Jlc29sdmVkJztcbiAgcm91dGVQcm9ncmVzczogbnVtYmVyO1xuICByb3V0ZVN0YXJ0WDogbnVtYmVyO1xuICByb3V0ZVN0YXJ0WTogbnVtYmVyO1xuICByZXNvbHZlZDogYm9vbGVhbjtcbiAgZHJhZ0FjdGl2ZTogYm9vbGVhbjtcbiAgZHJhZ1N0YXJ0WTogbnVtYmVyO1xufVxuXG5pbnRlcmZhY2UgQW1iaWVudE1vdGUge1xuICBkb3Q6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgeDogbnVtYmVyO1xuICB5OiBudW1iZXI7XG4gIHZ4OiBudW1iZXI7XG4gIHZ5OiBudW1iZXI7XG4gIHBoYXNlOiBudW1iZXI7XG4gIGJhc2VBbHBoYTogbnVtYmVyO1xufVxuXG5pbnRlcmZhY2UgRmxvYXRpbmdCYW5uZXIge1xuICB0ZXh0OiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgdnk6IG51bWJlcjtcbiAgbGlmZTogbnVtYmVyO1xuICBtYXhMaWZlOiBudW1iZXI7XG59XG5cbmludGVyZmFjZSBIaXN0YW1pbmVDbG91ZCB7XG4gIGNpcmNsZTogUGhhc2VyLkdhbWVPYmplY3RzLkFyYztcbiAgdng6IG51bWJlcjtcbiAgdnk6IG51bWJlcjtcbiAgbGlmZTogbnVtYmVyO1xuICBtYXhMaWZlOiBudW1iZXI7XG4gIHN0YXJ0U2NhbGU6IG51bWJlcjtcbiAgZW5kU2NhbGU6IG51bWJlcjtcbn1cblxuaW50ZXJmYWNlIENhbG1XYXZlUmluZyB7XG4gIHJpbmc6IFBoYXNlci5HYW1lT2JqZWN0cy5BcmM7XG4gIGxpZmU6IG51bWJlcjtcbiAgbWF4TGlmZTogbnVtYmVyO1xuICBtYXhSYWRpdXM6IG51bWJlcjtcbn1cblxuaW50ZXJmYWNlIExheW91dE1ldHJpY3Mge1xuICB3OiBudW1iZXI7XG4gIGg6IG51bWJlcjtcbiAgaXNDb21wYWN0OiBib29sZWFuO1xuICBpc0NvYXJzZVBvaW50ZXI6IGJvb2xlYW47XG4gIHNhZmVMZWZ0OiBudW1iZXI7XG4gIHNhZmVSaWdodDogbnVtYmVyO1xuICBzYWZlVG9wOiBudW1iZXI7XG4gIHNhZmVCb3R0b206IG51bWJlcjtcbiAgc2NhbGU6IG51bWJlcjtcbiAgc3Bhd25YOiBudW1iZXI7XG4gIGdhdGVYOiBudW1iZXI7XG4gIG1hc3RYOiBudW1iZXI7XG4gIGV4aXRYOiBudW1iZXI7XG4gIGNoYW5uZWxZOiBudW1iZXI7XG4gIHRvcExhbmVZOiBudW1iZXI7XG4gIGJvdExhbmVZOiBudW1iZXI7XG4gIGNoYW5uZWxIYWxmSDogbnVtYmVyO1xufVxuXG5leHBvcnQgY2xhc3MgR2FtZVNjZW5lIGV4dGVuZHMgUGhhc2VyLlNjZW5lIHtcbiAgLy8gUGVyc2lzdGVudCByZWNvcmRzXG4gIHByaXZhdGUgcmVjb3JkOiBQZXJzaXN0ZW50UmVjb3JkID0geyAuLi5ERUZBVUxUX1JFQ09SRCB9O1xuICBwcml2YXRlIHVuc3Vic2NyaWJlQXV0b1NhdmU6ICgoKSA9PiB2b2lkKSB8IG51bGwgPSBudWxsO1xuXG4gIC8vIENvcmUgZ2FtZSBzdGF0ZVxuICBwcml2YXRlIHNjcmVlbjogU2NyZWVuU3RhdGUgPSAndGl0bGUnO1xuICBwcml2YXRlIHBhdXNlZCA9IGZhbHNlO1xuICBwcml2YXRlIHNjb3JlID0gMDtcbiAgcHJpdmF0ZSBwYXRpZW5jZSA9IDEwMDtcbiAgcHJpdmF0ZSByZWFkb25seSBtYXhQYXRpZW5jZSA9IDEwMDtcbiAgcHJpdmF0ZSB3YXZlID0gMTtcbiAgcHJpdmF0ZSB3YXZlUHJvZ3Jlc3MgPSAwO1xuICBwcml2YXRlIHN0cmVhayA9IDA7XG4gIHByaXZhdGUgZGVzZW5zaXRpemF0aW9uID0gMDtcbiAgcHJpdmF0ZSB0b2xlcmFuY2VMZXZlbCA9IDE7XG4gIHByaXZhdGUgbWFzdFNlbnNpdGl2aXR5ID0gNTI7XG4gIHByaXZhdGUgZ2F0ZUxhbmU6IExhbmVDaG9pY2UgPSAndG9sZXJhbmNlJztcbiAgcHJpdmF0ZSBzb3J0ZWRDb3JyZWN0ID0gMDtcbiAgcHJpdmF0ZSBzb3J0ZWRXcm9uZyA9IDA7XG4gIHByaXZhdGUgY2FsbVdhdmVTbG93VGltZXIgPSAwO1xuICBwcml2YXRlIHN3ZWxsUHVsc2UgPSAwO1xuICBwcml2YXRlIHNwYXduVGltZXJNcyA9IDA7XG4gIHByaXZhdGUgaGVhcnRiZWF0VGltZXIgPSAwO1xuICBwcml2YXRlIHNpbVRpbWUgPSAwO1xuICBwcml2YXRlIG5leHRQYXJ0aWNsZUlkID0gMTtcbiAgcHJpdmF0ZSBlbmRsZXNzTW9kZSA9IGZhbHNlO1xuICBwcml2YXRlIG1hc3RBbGVydEZsYXNoVGltZXIgPSAwO1xuICBwcml2YXRlIG1hc3RDYWxtRmxhc2hUaW1lciA9IDA7XG4gIHByaXZhdGUgd2F2ZUJhbm5lclRpbWVyID0gMDtcblxuICAvLyBHYW1lcGFkIGVkZ2UgZGV0ZWN0aW9uXG4gIHByaXZhdGUgcHJldkdwVXAgPSBmYWxzZTtcbiAgcHJpdmF0ZSBwcmV2R3BEb3duID0gZmFsc2U7XG4gIHByaXZhdGUgcHJldkdwQSA9IGZhbHNlO1xuICBwcml2YXRlIHByZXZHcEIgPSBmYWxzZTtcblxuICAvLyBMYXlvdXRcbiAgcHJpdmF0ZSBsYXlvdXQhOiBMYXlvdXRNZXRyaWNzO1xuXG4gIC8vIFdvcmxkIGxheWVycyAmIHZpc3VhbHNcbiAgcHJpdmF0ZSBiZ0ltYWdlITogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcml2YXRlIGNhbG1PdmVybGF5ITogUGhhc2VyLkdhbWVPYmplY3RzLlJlY3RhbmdsZTtcbiAgcHJpdmF0ZSBjaGFubmVsR2Z4ITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIGdhdGVHZnghOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgcmVjZXB0b3JHZnghOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgc3dlbGxHZnghOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgbWFzdFNwcml0ZSE6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSBtYXN0Q3VycmVudFRleHR1cmUgPSAnbWFzdF9jZWxsJztcbiAgcHJpdmF0ZSBtYXN0UmluZ0dmeCE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcblxuICAvLyBJbnRlcmFjdGl2ZSBsYW5lIHpvbmVzICYgbGFiZWxzXG4gIHByaXZhdGUgdG9wTGFuZVpvbmUhOiBQaGFzZXIuR2FtZU9iamVjdHMuWm9uZTtcbiAgcHJpdmF0ZSBib3RMYW5lWm9uZSE6IFBoYXNlci5HYW1lT2JqZWN0cy5ab25lO1xuICBwcml2YXRlIHRvcExhbmVCYWRnZSE6IFBoYXNlci5HYW1lT2JqZWN0cy5Db250YWluZXI7XG4gIHByaXZhdGUgYm90TGFuZUJhZGdlITogUGhhc2VyLkdhbWVPYmplY3RzLkNvbnRhaW5lcjtcbiAgcHJpdmF0ZSB0b3BMYW5lQmchOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgYm90TGFuZUJnITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIHRvcExhbmVUaXRsZSE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBwcml2YXRlIHRvcExhbmVTdWIhOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgcHJpdmF0ZSBib3RMYW5lVGl0bGUhOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgcHJpdmF0ZSBib3RMYW5lU3ViITogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG5cbiAgLy8gQ2FsbSBQdWxzZSBidXR0b24gKG5lYXIgTWFzdCBDZWxsIC8gYm90dG9tIGxlZnQpXG4gIHByaXZhdGUgY2FsbUJ0bkNvbnRhaW5lciE6IFBoYXNlci5HYW1lT2JqZWN0cy5Db250YWluZXI7XG4gIHByaXZhdGUgY2FsbUJ0bkJnITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIGNhbG1CdG5UZXh0ITogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHByaXZhdGUgY2FsbUJ0bkhpdCE6IFBoYXNlci5HYW1lT2JqZWN0cy5ab25lO1xuXG4gIC8vIEhVRCBvYmplY3RzXG4gIHByaXZhdGUgaHVkQ29udGFpbmVyITogUGhhc2VyLkdhbWVPYmplY3RzLkNvbnRhaW5lcjtcbiAgcHJpdmF0ZSBwYXRpZW5jZVBhbmVsQmchOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgcGF0aWVuY2VCYXJHZnghOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgcGF0aWVuY2VMYWJlbCE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBwcml2YXRlIHBhdGllbmNlVmFsdWVUZXh0ITogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG5cbiAgcHJpdmF0ZSB3YXZlUGFuZWxCZyE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSB3YXZlVGl0bGVUZXh0ITogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHByaXZhdGUgd2F2ZVByb2dyZXNzVGV4dCE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuXG4gIHByaXZhdGUgc2NvcmVQYW5lbEJnITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIHNjb3JlVmFsdWVUZXh0ITogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHByaXZhdGUgc3RyZWFrQmFkZ2VUZXh0ITogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG5cbiAgcHJpdmF0ZSBtdXRlQnRuQmchOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgbXV0ZUJ0blRleHQhOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgcHJpdmF0ZSBtdXRlQnRuWm9uZSE6IFBoYXNlci5HYW1lT2JqZWN0cy5ab25lO1xuXG4gIHByaXZhdGUgYm90dG9tSGludEJnITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIGJvdHRvbUhpbnRUZXh0ITogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG5cbiAgcHJpdmF0ZSB0b2xlcmFuY2VQYW5lbEJnITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIHRvbGVyYW5jZUxhYmVsVGV4dCE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBwcml2YXRlIHNlbnNpdGl2aXR5QmFyR2Z4ITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuXG4gIHByaXZhdGUgd2F2ZUFubm91bmNlQ29udGFpbmVyITogUGhhc2VyLkdhbWVPYmplY3RzLkNvbnRhaW5lcjtcbiAgcHJpdmF0ZSB3YXZlQW5ub3VuY2VCZyE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSB3YXZlQW5ub3VuY2VUaXRsZSE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBwcml2YXRlIHdhdmVBbm5vdW5jZVN1YiE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuXG4gIC8vIE92ZXJsYXlzIChUaXRsZSwgVmljdG9yeSwgR2FtZSBPdmVyKVxuICBwcml2YXRlIG92ZXJsYXlDb250YWluZXIhOiBQaGFzZXIuR2FtZU9iamVjdHMuQ29udGFpbmVyO1xuXG4gIC8vIER5bmFtaWMgZW50aXRpZXNcbiAgcHJpdmF0ZSBwYXJ0aWNsZXM6IEZsb3dQYXJ0aWNsZVtdID0gW107XG4gIHByaXZhdGUgYW1iaWVudE1vdGVzOiBBbWJpZW50TW90ZVtdID0gW107XG4gIHByaXZhdGUgYmFubmVyczogRmxvYXRpbmdCYW5uZXJbXSA9IFtdO1xuICBwcml2YXRlIGNsb3VkczogSGlzdGFtaW5lQ2xvdWRbXSA9IFtdO1xuICBwcml2YXRlIGNhbG1SaW5nczogQ2FsbVdhdmVSaW5nW10gPSBbXTtcbiAgcHJpdmF0ZSBkcmFnZ2luZ1BhcnRpY2xlOiBGbG93UGFydGljbGUgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBnYXRlQW5nbGVDdXJyZW50ID0gLTAuNDI7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgc3VwZXIoJ0dhbWVTY2VuZScpO1xuICB9XG5cbiAgaW5pdCgpOiB2b2lkIHtcbiAgICB0aGlzLnNjcmVlbiA9ICd0aXRsZSc7XG4gICAgdGhpcy5wYXVzZWQgPSBmYWxzZTtcbiAgICB0aGlzLnNjb3JlID0gMDtcbiAgICB0aGlzLnBhdGllbmNlID0gdGhpcy5tYXhQYXRpZW5jZTtcbiAgICB0aGlzLndhdmUgPSAxO1xuICAgIHRoaXMud2F2ZVByb2dyZXNzID0gMDtcbiAgICB0aGlzLnN0cmVhayA9IDA7XG4gICAgdGhpcy5kZXNlbnNpdGl6YXRpb24gPSAwO1xuICAgIHRoaXMudG9sZXJhbmNlTGV2ZWwgPSAxO1xuICAgIHRoaXMubWFzdFNlbnNpdGl2aXR5ID0gNTI7XG4gICAgdGhpcy5nYXRlTGFuZSA9ICd0b2xlcmFuY2UnO1xuICAgIHRoaXMuc29ydGVkQ29ycmVjdCA9IDA7XG4gICAgdGhpcy5zb3J0ZWRXcm9uZyA9IDA7XG4gICAgdGhpcy5jYWxtV2F2ZVNsb3dUaW1lciA9IDA7XG4gICAgdGhpcy5zd2VsbFB1bHNlID0gMDtcbiAgICB0aGlzLnNwYXduVGltZXJNcyA9IDYwMDtcbiAgICB0aGlzLmhlYXJ0YmVhdFRpbWVyID0gMDtcbiAgICB0aGlzLnNpbVRpbWUgPSAwO1xuICAgIHRoaXMubmV4dFBhcnRpY2xlSWQgPSAxO1xuICAgIHRoaXMuZW5kbGVzc01vZGUgPSBmYWxzZTtcbiAgICB0aGlzLm1hc3RBbGVydEZsYXNoVGltZXIgPSAwO1xuICAgIHRoaXMubWFzdENhbG1GbGFzaFRpbWVyID0gMDtcbiAgICB0aGlzLndhdmVCYW5uZXJUaW1lciA9IDA7XG4gICAgdGhpcy5wYXJ0aWNsZXMgPSBbXTtcbiAgICB0aGlzLmFtYmllbnRNb3RlcyA9IFtdO1xuICAgIHRoaXMuYmFubmVycyA9IFtdO1xuICAgIHRoaXMuY2xvdWRzID0gW107XG4gICAgdGhpcy5jYWxtUmluZ3MgPSBbXTtcbiAgICB0aGlzLmRyYWdnaW5nUGFydGljbGUgPSBudWxsO1xuICAgIHRoaXMuZ2F0ZUFuZ2xlQ3VycmVudCA9IC0wLjQyO1xuICB9XG5cbiAgY3JlYXRlKCk6IHZvaWQge1xuICAgIHRoaXMuY29tcHV0ZUxheW91dCh0aGlzLnNjYWxlLndpZHRoLCB0aGlzLnNjYWxlLmhlaWdodCk7XG5cbiAgICAvLyBMb2FkIHNhdmVkIGJlc3Qgc2NvcmUgYXN5bmNocm9ub3VzbHlcbiAgICB2b2lkIGxvYWRTdGF0ZTxQZXJzaXN0ZW50UmVjb3JkPigncG9sbGVuX3BlYWNla2VlcGVyX3JlY29yZHMnLCBERUZBVUxUX1JFQ09SRCkudGhlbigoc2F2ZWQpID0+IHtcbiAgICAgIGlmIChzYXZlZCAmJiB0eXBlb2Ygc2F2ZWQgPT09ICdvYmplY3QnKSB7XG4gICAgICAgIHRoaXMucmVjb3JkID0ge1xuICAgICAgICAgIHNjaGVtYVZlcnNpb246IDEsXG4gICAgICAgICAgYmVzdFNjb3JlOiBOdW1iZXIuaXNGaW5pdGUoc2F2ZWQuYmVzdFNjb3JlKSA/IHNhdmVkLmJlc3RTY29yZSA6IDAsXG4gICAgICAgICAgaGlnaGVzdFdhdmU6IE51bWJlci5pc0Zpbml0ZShzYXZlZC5oaWdoZXN0V2F2ZSkgPyBzYXZlZC5oaWdoZXN0V2F2ZSA6IDEsXG4gICAgICAgICAgYmVzdFRvbGVyYW5jZUxldmVsOiBOdW1iZXIuaXNGaW5pdGUoc2F2ZWQuYmVzdFRvbGVyYW5jZUxldmVsKVxuICAgICAgICAgICAgPyBzYXZlZC5iZXN0VG9sZXJhbmNlTGV2ZWxcbiAgICAgICAgICAgIDogMSxcbiAgICAgICAgfTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIHRoaXMudW5zdWJzY3JpYmVBdXRvU2F2ZSA9IHJlZ2lzdGVyQXV0b1NhdmUoXG4gICAgICAoKSA9PiAoe1xuICAgICAgICBwb2xsZW5fcGVhY2VrZWVwZXJfcmVjb3Jkczoge1xuICAgICAgICAgIHNjaGVtYVZlcnNpb246IDEsXG4gICAgICAgICAgYmVzdFNjb3JlOiBNYXRoLm1heCh0aGlzLnJlY29yZC5iZXN0U2NvcmUsIHRoaXMuc2NvcmUpLFxuICAgICAgICAgIGhpZ2hlc3RXYXZlOiBNYXRoLm1heCh0aGlzLnJlY29yZC5oaWdoZXN0V2F2ZSwgdGhpcy53YXZlKSxcbiAgICAgICAgICBiZXN0VG9sZXJhbmNlTGV2ZWw6IE1hdGgubWF4KHRoaXMucmVjb3JkLmJlc3RUb2xlcmFuY2VMZXZlbCwgdGhpcy50b2xlcmFuY2VMZXZlbCksXG4gICAgICAgIH0sXG4gICAgICB9KSxcbiAgICAgIHsgaW50ZXJ2YWxNczogMTIwMDAgfSxcbiAgICApO1xuXG4gICAgdGhpcy5jcmVhdGVXb3JsZExheWVycygpO1xuICAgIHRoaXMuY3JlYXRlSW50ZXJhY3RpdmVab25lcygpO1xuICAgIHRoaXMuY3JlYXRlSHVkKCk7XG4gICAgdGhpcy5jcmVhdGVPdmVybGF5Q29udGFpbmVyKCk7XG4gICAgdGhpcy5iaW5kSW5wdXRzKCk7XG5cbiAgICB0aGlzLmxheW91dEFsbCgpO1xuICAgIHRoaXMuc2hvd1RpdGxlT3ZlcmxheSgpO1xuXG4gICAgLy8gU3Bhd24gYSBjb3VwbGUgb2YgZ2VudGxlIGF0dHJhY3QtbW9kZSBwYXJ0aWNsZXMgZm9yIGEgbGl2ZWx5IHRpdGxlIGJhY2tncm91bmRcbiAgICB0aGlzLnNwYXduUGFydGljbGUoJ3BvbGxlbicsIDAuMjIpO1xuICAgIHRoaXMuc3Bhd25QYXJ0aWNsZSgncGF0aG9nZW4nLCAwLjQ4KTtcblxuICAgIHRoaXMuc2NhbGUub24oJ3Jlc2l6ZScsIHRoaXMuaGFuZGxlUmVzaXplLCB0aGlzKTtcbiAgICB0aGlzLmV2ZW50cy5vbmNlKCdzaHV0ZG93bicsICgpID0+IHtcbiAgICAgIHRoaXMuc2NhbGUub2ZmKCdyZXNpemUnLCB0aGlzLmhhbmRsZVJlc2l6ZSwgdGhpcyk7XG4gICAgICBpZiAodGhpcy51bnN1YnNjcmliZUF1dG9TYXZlKSB7XG4gICAgICAgIHRoaXMudW5zdWJzY3JpYmVBdXRvU2F2ZSgpO1xuICAgICAgICB0aGlzLnVuc3Vic2NyaWJlQXV0b1NhdmUgPSBudWxsO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBjb21wdXRlTGF5b3V0KHc6IG51bWJlciwgaDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgaXNDb2Fyc2VQb2ludGVyID1cbiAgICAgIHR5cGVvZiB3aW5kb3cgIT09ICd1bmRlZmluZWQnICYmXG4gICAgICB0eXBlb2Ygd2luZG93Lm1hdGNoTWVkaWEgPT09ICdmdW5jdGlvbicgJiZcbiAgICAgIHdpbmRvdy5tYXRjaE1lZGlhKCcocG9pbnRlcjogY29hcnNlKScpLm1hdGNoZXM7XG4gICAgY29uc3QgaXNDb21wYWN0ID0gdyA8IDkwMCB8fCBoIDwgNDgwO1xuICAgIGNvbnN0IHNjYWxlID0gTWF0aC5taW4odyAvIDEyODAsIGggLyA3MjApO1xuXG4gICAgLy8gTGVhdmUgZXh0cmEgbGVmdCBzYWZlIHpvbmUgb24gY29tcGFjdC9waG9uZSB2aWV3cG9ydHMgdG8gY2xlYXIgaG9zdCBQbGF5IG1lbnVcbiAgICBjb25zdCBzYWZlTGVmdCA9IGlzQ29tcGFjdCA/IDU4IDogMjA7XG4gICAgY29uc3Qgc2FmZVJpZ2h0ID0gaXNDb21wYWN0ID8gMTYgOiAyMDtcbiAgICBjb25zdCBzYWZlVG9wID0gaXNDb21wYWN0ID8gMTAgOiAxNjtcbiAgICBjb25zdCBzYWZlQm90dG9tID0gaXNDb21wYWN0ID8gMTAgOiAxNjtcblxuICAgIGNvbnN0IGNoYW5uZWxZID0gaCAqIDAuNTI7XG4gICAgY29uc3QgbGFuZVNwcmVhZCA9IE1hdGgubWF4KDgyLCBNYXRoLm1pbigxNjgsIGggKiAwLjI0KSk7XG5cbiAgICB0aGlzLmxheW91dCA9IHtcbiAgICAgIHcsXG4gICAgICBoLFxuICAgICAgaXNDb21wYWN0LFxuICAgICAgaXNDb2Fyc2VQb2ludGVyLFxuICAgICAgc2FmZUxlZnQsXG4gICAgICBzYWZlUmlnaHQsXG4gICAgICBzYWZlVG9wLFxuICAgICAgc2FmZUJvdHRvbSxcbiAgICAgIHNjYWxlOiBNYXRoLm1heCgwLjU0LCBNYXRoLm1pbigxLjI1LCBzY2FsZSkpLFxuICAgICAgc3Bhd25YOiAtNDgsXG4gICAgICBnYXRlWDogdyAqIDAuNTYsXG4gICAgICBtYXN0WDogdyAqIDAuNjcsXG4gICAgICBleGl0WDogdyArIDY0LFxuICAgICAgY2hhbm5lbFksXG4gICAgICB0b3BMYW5lWTogY2hhbm5lbFkgLSBsYW5lU3ByZWFkLFxuICAgICAgYm90TGFuZVk6IGNoYW5uZWxZICsgbGFuZVNwcmVhZCxcbiAgICAgIGNoYW5uZWxIYWxmSDogTWF0aC5tYXgoNTQsIE1hdGgubWluKDkyLCBoICogMC4xMykpLFxuICAgIH07XG4gIH1cblxuICBwcml2YXRlIGhhbmRsZVJlc2l6ZShnYW1lU2l6ZTogUGhhc2VyLlN0cnVjdHMuU2l6ZSk6IHZvaWQge1xuICAgIGlmICghdGhpcy5zY2VuZSB8fCAhdGhpcy5zY2VuZS5pc0FjdGl2ZSgpKSByZXR1cm47XG4gICAgdGhpcy5jb21wdXRlTGF5b3V0KGdhbWVTaXplLndpZHRoLCBnYW1lU2l6ZS5oZWlnaHQpO1xuICAgIHRoaXMubGF5b3V0QWxsKCk7XG4gIH1cblxuICBwcml2YXRlIGNyZWF0ZVdvcmxkTGF5ZXJzKCk6IHZvaWQge1xuICAgIHRoaXMuYmdJbWFnZSA9IHRoaXMuYWRkLmltYWdlKDAsIDAsICd2YXNjdWxhcl9iZycpLnNldE9yaWdpbigwLjUsIDAuNSkuc2V0RGVwdGgoMCk7XG5cbiAgICAvLyBTdWJ0bGUgc29vdGhpbmcgdGludCBvdmVybGF5IHdoZW4gQ2FsbSBCb251cyBpcyBhY3RpdmVcbiAgICB0aGlzLmNhbG1PdmVybGF5ID0gdGhpcy5hZGRcbiAgICAgIC5yZWN0YW5nbGUoMCwgMCwgMTAwLCAxMDAsIDB4MzRkMzk5LCAwKVxuICAgICAgLnNldE9yaWdpbigwLCAwKVxuICAgICAgLnNldERlcHRoKDEpO1xuXG4gICAgLy8gQW1iaWVudCBmbG9hdGluZyBnb2xkZW4gcG9sbGVuIGR1c3RcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDI0OyBpKyspIHtcbiAgICAgIGNvbnN0IGRvdCA9IHRoaXMuYWRkXG4gICAgICAgIC5pbWFnZSgwLCAwLCAnc29mdF9kb3QnKVxuICAgICAgICAuc2V0VGludChpICUgMyA9PT0gMCA/IDB4ZmZlMDgyIDogMHhmZmQ1NGYpXG4gICAgICAgIC5zZXREZXB0aCgyKVxuICAgICAgICAuc2V0QmxlbmRNb2RlKFBoYXNlci5CbGVuZE1vZGVzLkFERCk7XG4gICAgICBjb25zdCBzY2FsZSA9IDAuMjIgKyBNYXRoLnJhbmRvbSgpICogMC40NTtcbiAgICAgIGRvdC5zZXRTY2FsZShzY2FsZSk7XG4gICAgICB0aGlzLmFtYmllbnRNb3Rlcy5wdXNoKHtcbiAgICAgICAgZG90LFxuICAgICAgICB4OiBNYXRoLnJhbmRvbSgpICogdGhpcy5sYXlvdXQudyxcbiAgICAgICAgeTogTWF0aC5yYW5kb20oKSAqIHRoaXMubGF5b3V0LmgsXG4gICAgICAgIHZ4OiAxNCArIE1hdGgucmFuZG9tKCkgKiAyOCxcbiAgICAgICAgdnk6IChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDE0LFxuICAgICAgICBwaGFzZTogTWF0aC5yYW5kb20oKSAqIE1hdGguUEkgKiAyLFxuICAgICAgICBiYXNlQWxwaGE6IDAuMTggKyBNYXRoLnJhbmRvbSgpICogMC4zLFxuICAgICAgfSk7XG4gICAgfVxuXG4gICAgLy8gQ2hhbm5lbCBndWlkZXMgJiBzdHJlYW1saW5lc1xuICAgIHRoaXMuY2hhbm5lbEdmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoMyk7XG5cbiAgICAvLyBTd2VsbGluZyBhaXJ3YXkgd2FsbHMgb3ZlcmxheSAocHVsc2VzIG9uIGhpc3RhbWluZSBkZXRvbmF0aW9uKVxuICAgIHRoaXMuc3dlbGxHZnggPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDQpO1xuXG4gICAgLy8gR2F0ZSBkaXZlcnRlciB2YWx2ZSBncmFwaGljc1xuICAgIHRoaXMuZ2F0ZUdmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoOCk7XG5cbiAgICAvLyBNYXN0IENlbGwgSWdFIHJlY2VwdG9ycyBiZWhpbmQvYXJvdW5kIE1hc3QgQ2VsbFxuICAgIHRoaXMucmVjZXB0b3JHZnggPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDExKTtcblxuICAgIC8vIE1hc3QgQ2VsbCBkZXNlbnNpdGl6YXRpb24gcmluZ1xuICAgIHRoaXMubWFzdFJpbmdHZnggPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDEyKTtcblxuICAgIC8vIE1hc3QgQ2VsbCBjaGFyYWN0ZXIgc3ByaXRlXG4gICAgdGhpcy5tYXN0U3ByaXRlID0gdGhpcy5hZGRcbiAgICAgIC5pbWFnZSgwLCAwLCAnbWFzdF9jZWxsJylcbiAgICAgIC5zZXRPcmlnaW4oMC41LCAwLjUpXG4gICAgICAuc2V0RGVwdGgoMTMpXG4gICAgICAuc2V0SW50ZXJhY3RpdmUoeyB1c2VIYW5kQ3Vyc29yOiB0cnVlIH0pO1xuICAgIHRoaXMubWFzdFNwcml0ZS5vbigncG9pbnRlcmRvd24nLCAoKSA9PiB7XG4gICAgICBnYW1lQXVkaW8udW5sb2NrQW5kUGxheUJnbSgpO1xuICAgICAgaWYgKHRoaXMuc2NyZWVuID09PSAncGxheWluZycpIHtcbiAgICAgICAgaWYgKCF0aGlzLnRyaWdnZXJDYWxtUHVsc2UoKSkge1xuICAgICAgICAgIC8vIENsaWNraW5nIE1hc3QgQ2VsbCB3aGVuIG5vdCBmdWxseSBjaGFyZ2VkIHRvZ2dsZXMgZ2F0ZSBmb3IgaW50dWl0aXZlIHBsYXlcbiAgICAgICAgICB0aGlzLnRvZ2dsZUdhdGUoKTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBjcmVhdGVJbnRlcmFjdGl2ZVpvbmVzKCk6IHZvaWQge1xuICAgIC8vIFRvcCBMYW5lIChUb2xlcmFuY2UpIGNsaWNrYWJsZSB6b25lICYgbGFiZWwgYmFkZ2VcbiAgICB0aGlzLnRvcExhbmVab25lID0gdGhpcy5hZGRcbiAgICAgIC56b25lKDAsIDAsIDI2MCwgMTIwKVxuICAgICAgLnNldE9yaWdpbigwLjUsIDAuNSlcbiAgICAgIC5zZXREZXB0aCgxNSlcbiAgICAgIC5zZXRJbnRlcmFjdGl2ZSh7IHVzZUhhbmRDdXJzb3I6IHRydWUgfSk7XG4gICAgdGhpcy50b3BMYW5lWm9uZS5vbigncG9pbnRlcmRvd24nLCAoKSA9PiB7XG4gICAgICBnYW1lQXVkaW8udW5sb2NrQW5kUGxheUJnbSgpO1xuICAgICAgaWYgKHRoaXMuc2NyZWVuID09PSAncGxheWluZycpIHtcbiAgICAgICAgdGhpcy5zZXRHYXRlKCd0b2xlcmFuY2UnKTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIHRoaXMudG9wTGFuZUJnID0gdGhpcy5hZGQuZ3JhcGhpY3MoKTtcbiAgICB0aGlzLnRvcExhbmVUaXRsZSA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgwLCAtMTAsICdcdTI1QjIgVE9MRVJBTkNFJywge1xuICAgICAgICBmb250RmFtaWx5OiAnTGlsaXRhT25lLCBzYW5zLXNlcmlmJyxcbiAgICAgICAgZm9udFNpemU6ICcyMHB4JyxcbiAgICAgICAgY29sb3I6ICcjZWFmZmYyJyxcbiAgICAgICAgc3Ryb2tlOiAnIzBiNGEyYicsXG4gICAgICAgIHN0cm9rZVRoaWNrbmVzczogNCxcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAuNSwgMC41KTtcbiAgICB0aGlzLnRvcExhbmVTdWIgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoMCwgMTEsICdIYXJtbGVzcyBQcm90ZWlucycsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ1ZhcmVsYVJvdW5kLCBzYW5zLXNlcmlmJyxcbiAgICAgICAgZm9udFNpemU6ICcxM3B4JyxcbiAgICAgICAgY29sb3I6ICcjYzlmZmUxJyxcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAuNSwgMC41KTtcbiAgICB0aGlzLnRvcExhbmVCYWRnZSA9IHRoaXMuYWRkXG4gICAgICAuY29udGFpbmVyKDAsIDAsIFt0aGlzLnRvcExhbmVCZywgdGhpcy50b3BMYW5lVGl0bGUsIHRoaXMudG9wTGFuZVN1Yl0pXG4gICAgICAuc2V0RGVwdGgoMTQpO1xuXG4gICAgLy8gQm90dG9tIExhbmUgKFF1YXJhbnRpbmUpIGNsaWNrYWJsZSB6b25lICYgbGFiZWwgYmFkZ2VcbiAgICB0aGlzLmJvdExhbmVab25lID0gdGhpcy5hZGRcbiAgICAgIC56b25lKDAsIDAsIDI2MCwgMTIwKVxuICAgICAgLnNldE9yaWdpbigwLjUsIDAuNSlcbiAgICAgIC5zZXREZXB0aCgxNSlcbiAgICAgIC5zZXRJbnRlcmFjdGl2ZSh7IHVzZUhhbmRDdXJzb3I6IHRydWUgfSk7XG4gICAgdGhpcy5ib3RMYW5lWm9uZS5vbigncG9pbnRlcmRvd24nLCAoKSA9PiB7XG4gICAgICBnYW1lQXVkaW8udW5sb2NrQW5kUGxheUJnbSgpO1xuICAgICAgaWYgKHRoaXMuc2NyZWVuID09PSAncGxheWluZycpIHtcbiAgICAgICAgdGhpcy5zZXRHYXRlKCdxdWFyYW50aW5lJyk7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICB0aGlzLmJvdExhbmVCZyA9IHRoaXMuYWRkLmdyYXBoaWNzKCk7XG4gICAgdGhpcy5ib3RMYW5lVGl0bGUgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoMCwgLTEwLCAnXHUyNUJDIFFVQVJBTlRJTkUnLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdMaWxpdGFPbmUsIHNhbnMtc2VyaWYnLFxuICAgICAgICBmb250U2l6ZTogJzIwcHgnLFxuICAgICAgICBjb2xvcjogJyNlZWYyZmYnLFxuICAgICAgICBzdHJva2U6ICcjMWUxYjRiJyxcbiAgICAgICAgc3Ryb2tlVGhpY2tuZXNzOiA0LFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41LCAwLjUpO1xuICAgIHRoaXMuYm90TGFuZVN1YiA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgwLCAxMSwgJ1JlYWwgVGhyZWF0cycsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ1ZhcmVsYVJvdW5kLCBzYW5zLXNlcmlmJyxcbiAgICAgICAgZm9udFNpemU6ICcxM3B4JyxcbiAgICAgICAgY29sb3I6ICcjYzdkMmZlJyxcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAuNSwgMC41KTtcbiAgICB0aGlzLmJvdExhbmVCYWRnZSA9IHRoaXMuYWRkXG4gICAgICAuY29udGFpbmVyKDAsIDAsIFt0aGlzLmJvdExhbmVCZywgdGhpcy5ib3RMYW5lVGl0bGUsIHRoaXMuYm90TGFuZVN1Yl0pXG4gICAgICAuc2V0RGVwdGgoMTQpO1xuXG4gICAgLy8gQ2FsbSBQdWxzZSBidXR0b24gKERlc2Vuc2l0aXphdGlvbiB0cmlnZ2VyKVxuICAgIHRoaXMuY2FsbUJ0bkJnID0gdGhpcy5hZGQuZ3JhcGhpY3MoKTtcbiAgICB0aGlzLmNhbG1CdG5UZXh0ID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KDAsIDAsICdDQUxNIFBVTFNFIDAlJywge1xuICAgICAgICBmb250RmFtaWx5OiAnTGlsaXRhT25lLCBzYW5zLXNlcmlmJyxcbiAgICAgICAgZm9udFNpemU6ICcxNnB4JyxcbiAgICAgICAgY29sb3I6ICcjZmZmZmZmJyxcbiAgICAgICAgc3Ryb2tlOiAnIzBhM2QyNCcsXG4gICAgICAgIHN0cm9rZVRoaWNrbmVzczogMyxcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAuNSwgMC41KTtcbiAgICB0aGlzLmNhbG1CdG5IaXQgPSB0aGlzLmFkZFxuICAgICAgLnpvbmUoMCwgMCwgMTgwLCA0NilcbiAgICAgIC5zZXRPcmlnaW4oMC41LCAwLjUpXG4gICAgICAuc2V0SW50ZXJhY3RpdmUoeyB1c2VIYW5kQ3Vyc29yOiB0cnVlIH0pO1xuICAgIHRoaXMuY2FsbUJ0bkhpdC5vbigncG9pbnRlcmRvd24nLCAoKSA9PiB7XG4gICAgICBnYW1lQXVkaW8udW5sb2NrQW5kUGxheUJnbSgpO1xuICAgICAgaWYgKHRoaXMuc2NyZWVuID09PSAncGxheWluZycpIHtcbiAgICAgICAgdGhpcy50cmlnZ2VyQ2FsbVB1bHNlKCk7XG4gICAgICB9XG4gICAgfSk7XG4gICAgdGhpcy5jYWxtQnRuQ29udGFpbmVyID0gdGhpcy5hZGRcbiAgICAgIC5jb250YWluZXIoMCwgMCwgW3RoaXMuY2FsbUJ0bkJnLCB0aGlzLmNhbG1CdG5UZXh0LCB0aGlzLmNhbG1CdG5IaXRdKVxuICAgICAgLnNldERlcHRoKDIyKTtcbiAgfVxuXG4gIHByaXZhdGUgY3JlYXRlSHVkKCk6IHZvaWQge1xuICAgIHRoaXMucGF0aWVuY2VQYW5lbEJnID0gdGhpcy5hZGQuZ3JhcGhpY3MoKTtcbiAgICB0aGlzLnBhdGllbmNlQmFyR2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKTtcbiAgICB0aGlzLnBhdGllbmNlTGFiZWwgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoMCwgMCwgJ0FJUldBWSBDQUxNTkVTUycsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ0xpbGl0YU9uZSwgc2Fucy1zZXJpZicsXG4gICAgICAgIGZvbnRTaXplOiAnMTRweCcsXG4gICAgICAgIGNvbG9yOiAnI2ZmZjNlMCcsXG4gICAgICAgIHN0cm9rZTogJyMzYTE0MjAnLFxuICAgICAgICBzdHJva2VUaGlja25lc3M6IDMsXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLCAwLjUpO1xuICAgIHRoaXMucGF0aWVuY2VWYWx1ZVRleHQgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoMCwgMCwgJzEwMCUnLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdMaWxpdGFPbmUsIHNhbnMtc2VyaWYnLFxuICAgICAgICBmb250U2l6ZTogJzE1cHgnLFxuICAgICAgICBjb2xvcjogJyNhN2YzZDAnLFxuICAgICAgICBzdHJva2U6ICcjMWIyZTI2JyxcbiAgICAgICAgc3Ryb2tlVGhpY2tuZXNzOiAzLFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMSwgMC41KTtcblxuICAgIHRoaXMud2F2ZVBhbmVsQmcgPSB0aGlzLmFkZC5ncmFwaGljcygpO1xuICAgIHRoaXMud2F2ZVRpdGxlVGV4dCA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgwLCAwLCAnV0FWRSAxIFx1MjAyMiBTUFJJTkcgQlJFRVpFJywge1xuICAgICAgICBmb250RmFtaWx5OiAnTGlsaXRhT25lLCBzYW5zLXNlcmlmJyxcbiAgICAgICAgZm9udFNpemU6ICcxN3B4JyxcbiAgICAgICAgY29sb3I6ICcjZmZmYmViJyxcbiAgICAgICAgc3Ryb2tlOiAnIzNhMTQyMCcsXG4gICAgICAgIHN0cm9rZVRoaWNrbmVzczogNCxcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAuNSwgMC41KTtcbiAgICB0aGlzLndhdmVQcm9ncmVzc1RleHQgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoMCwgMCwgJzAgLyAxMiBTb3J0ZWQnLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdWYXJlbGFSb3VuZCwgc2Fucy1zZXJpZicsXG4gICAgICAgIGZvbnRTaXplOiAnMTNweCcsXG4gICAgICAgIGNvbG9yOiAnI2ZkZTY4YScsXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUsIDAuNSk7XG5cbiAgICB0aGlzLnNjb3JlUGFuZWxCZyA9IHRoaXMuYWRkLmdyYXBoaWNzKCk7XG4gICAgdGhpcy5zY29yZVZhbHVlVGV4dCA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgwLCAwLCAnMCcsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ0xpbGl0YU9uZSwgc2Fucy1zZXJpZicsXG4gICAgICAgIGZvbnRTaXplOiAnMjJweCcsXG4gICAgICAgIGNvbG9yOiAnI2ZmZjhlMScsXG4gICAgICAgIHN0cm9rZTogJyMzYTE0MjAnLFxuICAgICAgICBzdHJva2VUaGlja25lc3M6IDQsXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigxLCAwLjUpO1xuICAgIHRoaXMuc3RyZWFrQmFkZ2VUZXh0ID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KDAsIDAsICdTVFJFQUsgeDEnLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdWYXJlbGFSb3VuZCwgc2Fucy1zZXJpZicsXG4gICAgICAgIGZvbnRTaXplOiAnMTNweCcsXG4gICAgICAgIGNvbG9yOiAnI2ZmZDU0ZicsXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigxLCAwLjUpO1xuXG4gICAgdGhpcy5tdXRlQnRuQmcgPSB0aGlzLmFkZC5ncmFwaGljcygpO1xuICAgIHRoaXMubXV0ZUJ0blRleHQgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoMCwgMCwgJ1NGWCBPTicsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ0xpbGl0YU9uZSwgc2Fucy1zZXJpZicsXG4gICAgICAgIGZvbnRTaXplOiAnMTNweCcsXG4gICAgICAgIGNvbG9yOiAnI2ZmZjhlMScsXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUsIDAuNSk7XG4gICAgdGhpcy5tdXRlQnRuWm9uZSA9IHRoaXMuYWRkXG4gICAgICAuem9uZSgwLCAwLCA2NCwgNDQpXG4gICAgICAuc2V0T3JpZ2luKDAuNSwgMC41KVxuICAgICAgLnNldEludGVyYWN0aXZlKHsgdXNlSGFuZEN1cnNvcjogdHJ1ZSB9KTtcbiAgICB0aGlzLm11dGVCdG5ab25lLm9uKCdwb2ludGVyZG93bicsICgpID0+IHtcbiAgICAgIGdhbWVBdWRpby51bmxvY2tBbmRQbGF5QmdtKCk7XG4gICAgICBjb25zdCBtdXRlZCA9IGdhbWVBdWRpby50b2dnbGVNdXRlKCk7XG4gICAgICB0aGlzLm11dGVCdG5UZXh0LnNldFRleHQobXV0ZWQgPyAnTVVURUQnIDogJ1NGWCBPTicpO1xuICAgICAgdGhpcy5kcmF3SHVkUGFuZWxzKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLnRvbGVyYW5jZVBhbmVsQmcgPSB0aGlzLmFkZC5ncmFwaGljcygpO1xuICAgIHRoaXMuc2Vuc2l0aXZpdHlCYXJHZnggPSB0aGlzLmFkZC5ncmFwaGljcygpO1xuICAgIHRoaXMudG9sZXJhbmNlTGFiZWxUZXh0ID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KDAsIDAsICdUT0xFUkFOQ0UgTFYuMSBcdTIwMjIgSWdFIENBTE0nLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdMaWxpdGFPbmUsIHNhbnMtc2VyaWYnLFxuICAgICAgICBmb250U2l6ZTogJzE0cHgnLFxuICAgICAgICBjb2xvcjogJyNmZmY4ZTEnLFxuICAgICAgICBzdHJva2U6ICcjM2ExNDIwJyxcbiAgICAgICAgc3Ryb2tlVGhpY2tuZXNzOiAzLFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMCwgMC41KTtcblxuICAgIHRoaXMuYm90dG9tSGludEJnID0gdGhpcy5hZGQuZ3JhcGhpY3MoKTtcbiAgICB0aGlzLmJvdHRvbUhpbnRUZXh0ID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KDAsIDAsICcnLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdWYXJlbGFSb3VuZCwgc2Fucy1zZXJpZicsXG4gICAgICAgIGZvbnRTaXplOiAnMTNweCcsXG4gICAgICAgIGNvbG9yOiAnI2ZmZjNlMCcsXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigxLCAwLjUpO1xuXG4gICAgdGhpcy5odWRDb250YWluZXIgPSB0aGlzLmFkZFxuICAgICAgLmNvbnRhaW5lcigwLCAwLCBbXG4gICAgICAgIHRoaXMucGF0aWVuY2VQYW5lbEJnLFxuICAgICAgICB0aGlzLnBhdGllbmNlQmFyR2Z4LFxuICAgICAgICB0aGlzLnBhdGllbmNlTGFiZWwsXG4gICAgICAgIHRoaXMucGF0aWVuY2VWYWx1ZVRleHQsXG4gICAgICAgIHRoaXMud2F2ZVBhbmVsQmcsXG4gICAgICAgIHRoaXMud2F2ZVRpdGxlVGV4dCxcbiAgICAgICAgdGhpcy53YXZlUHJvZ3Jlc3NUZXh0LFxuICAgICAgICB0aGlzLnNjb3JlUGFuZWxCZyxcbiAgICAgICAgdGhpcy5zY29yZVZhbHVlVGV4dCxcbiAgICAgICAgdGhpcy5zdHJlYWtCYWRnZVRleHQsXG4gICAgICAgIHRoaXMubXV0ZUJ0bkJnLFxuICAgICAgICB0aGlzLm11dGVCdG5UZXh0LFxuICAgICAgICB0aGlzLm11dGVCdG5ab25lLFxuICAgICAgICB0aGlzLnRvbGVyYW5jZVBhbmVsQmcsXG4gICAgICAgIHRoaXMuc2Vuc2l0aXZpdHlCYXJHZngsXG4gICAgICAgIHRoaXMudG9sZXJhbmNlTGFiZWxUZXh0LFxuICAgICAgICB0aGlzLmJvdHRvbUhpbnRCZyxcbiAgICAgICAgdGhpcy5ib3R0b21IaW50VGV4dCxcbiAgICAgIF0pXG4gICAgICAuc2V0RGVwdGgoMjUpO1xuICAgIHRoaXMuaHVkQ29udGFpbmVyLnNldFNjcm9sbEZhY3RvcigwLCAwLCB0cnVlKTtcblxuICAgIC8vIFdhdmUgYW5ub3VuY2VtZW50IGJhbm5lciAoYnJpZWYgY2VudGVyIHRvYXN0KVxuICAgIHRoaXMud2F2ZUFubm91bmNlQmcgPSB0aGlzLmFkZC5ncmFwaGljcygpO1xuICAgIHRoaXMud2F2ZUFubm91bmNlVGl0bGUgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoMCwgLTEwLCAnV0FWRSAxJywge1xuICAgICAgICBmb250RmFtaWx5OiAnTGlsaXRhT25lLCBzYW5zLXNlcmlmJyxcbiAgICAgICAgZm9udFNpemU6ICcyOHB4JyxcbiAgICAgICAgY29sb3I6ICcjZmZmYmViJyxcbiAgICAgICAgc3Ryb2tlOiAnIzNhMTQyMCcsXG4gICAgICAgIHN0cm9rZVRoaWNrbmVzczogNSxcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAuNSwgMC41KTtcbiAgICB0aGlzLndhdmVBbm5vdW5jZVN1YiA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgwLCAxNiwgJ1NwcmluZyBCcmVlemUnLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdWYXJlbGFSb3VuZCwgc2Fucy1zZXJpZicsXG4gICAgICAgIGZvbnRTaXplOiAnMTVweCcsXG4gICAgICAgIGNvbG9yOiAnI2ZkZTY4YScsXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUsIDAuNSk7XG4gICAgdGhpcy53YXZlQW5ub3VuY2VDb250YWluZXIgPSB0aGlzLmFkZFxuICAgICAgLmNvbnRhaW5lcigwLCAwLCBbdGhpcy53YXZlQW5ub3VuY2VCZywgdGhpcy53YXZlQW5ub3VuY2VUaXRsZSwgdGhpcy53YXZlQW5ub3VuY2VTdWJdKVxuICAgICAgLnNldERlcHRoKDI4KVxuICAgICAgLnNldEFscGhhKDApO1xuICAgIHRoaXMud2F2ZUFubm91bmNlQ29udGFpbmVyLnNldFNjcm9sbEZhY3RvcigwLCAwLCB0cnVlKTtcbiAgfVxuXG4gIHByaXZhdGUgY3JlYXRlT3ZlcmxheUNvbnRhaW5lcigpOiB2b2lkIHtcbiAgICB0aGlzLm92ZXJsYXlDb250YWluZXIgPSB0aGlzLmFkZC5jb250YWluZXIoMCwgMCkuc2V0RGVwdGgoNDApO1xuICAgIHRoaXMub3ZlcmxheUNvbnRhaW5lci5zZXRTY3JvbGxGYWN0b3IoMCwgMCwgdHJ1ZSk7XG4gIH1cblxuICBwcml2YXRlIGJpbmRJbnB1dHMoKTogdm9pZCB7XG4gICAgY29uc3Qga2IgPSB0aGlzLmlucHV0LmtleWJvYXJkO1xuICAgIGlmIChrYikge1xuICAgICAga2Iub24oJ2tleWRvd24tVycsICgpID0+IHRoaXMuaGFuZGxlR2F0ZUtleSgndG9sZXJhbmNlJykpO1xuICAgICAga2Iub24oJ2tleWRvd24tVVAnLCAoKSA9PiB0aGlzLmhhbmRsZUdhdGVLZXkoJ3RvbGVyYW5jZScpKTtcbiAgICAgIGtiLm9uKCdrZXlkb3duLUEnLCAoKSA9PiB0aGlzLmhhbmRsZUdhdGVLZXkoJ3RvbGVyYW5jZScpKTtcbiAgICAgIGtiLm9uKCdrZXlkb3duLUxFRlQnLCAoKSA9PiB0aGlzLmhhbmRsZUdhdGVLZXkoJ3RvbGVyYW5jZScpKTtcblxuICAgICAga2Iub24oJ2tleWRvd24tUycsICgpID0+IHRoaXMuaGFuZGxlR2F0ZUtleSgncXVhcmFudGluZScpKTtcbiAgICAgIGtiLm9uKCdrZXlkb3duLURPV04nLCAoKSA9PiB0aGlzLmhhbmRsZUdhdGVLZXkoJ3F1YXJhbnRpbmUnKSk7XG4gICAgICBrYi5vbigna2V5ZG93bi1EJywgKCkgPT4gdGhpcy5oYW5kbGVHYXRlS2V5KCdxdWFyYW50aW5lJykpO1xuICAgICAga2Iub24oJ2tleWRvd24tUklHSFQnLCAoKSA9PiB0aGlzLmhhbmRsZUdhdGVLZXkoJ3F1YXJhbnRpbmUnKSk7XG5cbiAgICAgIGtiLm9uKCdrZXlkb3duLVNQQUNFJywgKCkgPT4ge1xuICAgICAgICBnYW1lQXVkaW8udW5sb2NrQW5kUGxheUJnbSgpO1xuICAgICAgICBpZiAodGhpcy5zY3JlZW4gPT09ICdwbGF5aW5nJykge1xuICAgICAgICAgIHRoaXMudG9nZ2xlR2F0ZSgpO1xuICAgICAgICB9IGVsc2UgaWYgKHRoaXMuc2NyZWVuID09PSAndGl0bGUnIHx8IHRoaXMuc2NyZWVuID09PSAnZ2FtZW92ZXInKSB7XG4gICAgICAgICAgdGhpcy5zdGFydE5ld1J1bigpO1xuICAgICAgICB9IGVsc2UgaWYgKHRoaXMuc2NyZWVuID09PSAndmljdG9yeScpIHtcbiAgICAgICAgICB0aGlzLmNvbnRpbnVlRW5kbGVzcygpO1xuICAgICAgICB9XG4gICAgICB9KTtcblxuICAgICAga2Iub24oJ2tleWRvd24tRU5URVInLCAoKSA9PiB7XG4gICAgICAgIGdhbWVBdWRpby51bmxvY2tBbmRQbGF5QmdtKCk7XG4gICAgICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3RpdGxlJyB8fCB0aGlzLnNjcmVlbiA9PT0gJ2dhbWVvdmVyJykge1xuICAgICAgICAgIHRoaXMuc3RhcnROZXdSdW4oKTtcbiAgICAgICAgfSBlbHNlIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3ZpY3RvcnknKSB7XG4gICAgICAgICAgdGhpcy5jb250aW51ZUVuZGxlc3MoKTtcbiAgICAgICAgfVxuICAgICAgfSk7XG5cbiAgICAgIGtiLm9uKCdrZXlkb3duLUUnLCAoKSA9PiB7XG4gICAgICAgIGdhbWVBdWRpby51bmxvY2tBbmRQbGF5QmdtKCk7XG4gICAgICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnKSB0aGlzLnRyaWdnZXJDYWxtUHVsc2UoKTtcbiAgICAgIH0pO1xuICAgICAga2Iub24oJ2tleWRvd24tU0hJRlQnLCAoKSA9PiB7XG4gICAgICAgIGdhbWVBdWRpby51bmxvY2tBbmRQbGF5QmdtKCk7XG4gICAgICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnKSB0aGlzLnRyaWdnZXJDYWxtUHVsc2UoKTtcbiAgICAgIH0pO1xuXG4gICAgICBrYi5vbigna2V5ZG93bi1NJywgKCkgPT4ge1xuICAgICAgICBnYW1lQXVkaW8udW5sb2NrQW5kUGxheUJnbSgpO1xuICAgICAgICBjb25zdCBtdXRlZCA9IGdhbWVBdWRpby50b2dnbGVNdXRlKCk7XG4gICAgICAgIHRoaXMubXV0ZUJ0blRleHQuc2V0VGV4dChtdXRlZCA/ICdNVVRFRCcgOiAnU0ZYIE9OJyk7XG4gICAgICAgIHRoaXMuZHJhd0h1ZFBhbmVscygpO1xuICAgICAgfSk7XG4gICAgfVxuXG4gICAgLy8gR2xvYmFsIHBvaW50ZXIgbW92ZSAmIHVwIGZvciBkaXJlY3QgcGFydGljbGUgZHJhZy1mbGljayBzb3J0aW5nXG4gICAgdGhpcy5pbnB1dC5vbigncG9pbnRlcm1vdmUnLCAocG9pbnRlcjogUGhhc2VyLklucHV0LlBvaW50ZXIpID0+IHtcbiAgICAgIGlmICghdGhpcy5kcmFnZ2luZ1BhcnRpY2xlIHx8IHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcbiAgICAgIGNvbnN0IHAgPSB0aGlzLmRyYWdnaW5nUGFydGljbGU7XG4gICAgICBpZiAocC5zdGF0ZSAhPT0gJ2luY29taW5nJykge1xuICAgICAgICB0aGlzLmRyYWdnaW5nUGFydGljbGUgPSBudWxsO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBjb25zdCBkeSA9IHBvaW50ZXIueSAtIHAuZHJhZ1N0YXJ0WTtcbiAgICAgIHAueSA9IFBoYXNlci5NYXRoLkNsYW1wKHBvaW50ZXIueSwgdGhpcy5sYXlvdXQudG9wTGFuZVkgLSAyNCwgdGhpcy5sYXlvdXQuYm90TGFuZVkgKyAyNCk7XG4gICAgICBpZiAoTWF0aC5hYnMoZHkpID49IDI2KSB7XG4gICAgICAgIGNvbnN0IGNob3NlbjogTGFuZUNob2ljZSA9IGR5IDwgMCA/ICd0b2xlcmFuY2UnIDogJ3F1YXJhbnRpbmUnO1xuICAgICAgICBwLmRyYWdBY3RpdmUgPSBmYWxzZTtcbiAgICAgICAgdGhpcy5kcmFnZ2luZ1BhcnRpY2xlID0gbnVsbDtcbiAgICAgICAgdGhpcy5yb3V0ZVBhcnRpY2xlKHAsIGNob3NlbiwgdHJ1ZSk7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICB0aGlzLmlucHV0Lm9uKCdwb2ludGVydXAnLCAoKSA9PiB7XG4gICAgICBpZiAodGhpcy5kcmFnZ2luZ1BhcnRpY2xlKSB7XG4gICAgICAgIHRoaXMuZHJhZ2dpbmdQYXJ0aWNsZS5kcmFnQWN0aXZlID0gZmFsc2U7XG4gICAgICAgIHRoaXMuZHJhZ2dpbmdQYXJ0aWNsZSA9IG51bGw7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIGhhbmRsZUdhdGVLZXkobGFuZTogTGFuZUNob2ljZSk6IHZvaWQge1xuICAgIGdhbWVBdWRpby51bmxvY2tBbmRQbGF5QmdtKCk7XG4gICAgaWYgKHRoaXMuc2NyZWVuID09PSAncGxheWluZycpIHtcbiAgICAgIHRoaXMuc2V0R2F0ZShsYW5lKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGxheW91dEFsbCgpOiB2b2lkIHtcbiAgICBjb25zdCB7IHcsIGgsIGlzQ29tcGFjdCwgaXNDb2Fyc2VQb2ludGVyLCBtYXN0WCwgY2hhbm5lbFksIHRvcExhbmVZLCBib3RMYW5lWSwgZ2F0ZVggfSA9XG4gICAgICB0aGlzLmxheW91dDtcblxuICAgIC8vIENvdmVyIHZpZXdwb3J0IHdpdGggdmFzY3VsYXIgYmFja2dyb3VuZCB3aGlsZSBwcmVzZXJ2aW5nIGFzcGVjdCByYXRpb1xuICAgIGNvbnN0IGJnU2NhbGUgPSBNYXRoLm1heCh3IC8gMjA0OCwgaCAvIDEwMjQpO1xuICAgIHRoaXMuYmdJbWFnZS5zZXRQb3NpdGlvbih3IC8gMiwgaCAvIDIpLnNldFNjYWxlKGJnU2NhbGUpO1xuXG4gICAgdGhpcy5jYWxtT3ZlcmxheS5zZXRQb3NpdGlvbigwLCAwKS5zZXRTaXplKHcsIGgpO1xuXG4gICAgLy8gUG9zaXRpb24gTWFzdCBDZWxsIGF0IGp1bmN0aW9uIHJpZ2h0IHNpZGVcbiAgICB0aGlzLm1hc3RTcHJpdGUuc2V0UG9zaXRpb24obWFzdFgsIGNoYW5uZWxZKTtcbiAgICB0aGlzLmFwcGx5TWFzdENlbGxWaXN1YWwodGhpcy5tYXN0Q3VycmVudFRleHR1cmUpO1xuXG4gICAgLy8gUG9zaXRpb24gaW50ZXJhY3RpdmUgbGFuZSB6b25lcyBvbiByaWdodCBoYWxmIG9mIHRoZSBqdW5jdGlvblxuICAgIGNvbnN0IHpvbmVDZW50ZXJYID0gKGdhdGVYICsgdykgKiAwLjUyO1xuICAgIGNvbnN0IHpvbmVXaWR0aCA9IE1hdGgubWF4KDE4MCwgKHcgLSBnYXRlWCkgKiAwLjgyKTtcbiAgICBjb25zdCB6b25lSGVpZ2h0ID0gTWF0aC5tYXgoNzYsIE1hdGgubWluKDEzMCwgaCAqIDAuMjQpKTtcblxuICAgIHRoaXMudG9wTGFuZVpvbmUuc2V0UG9zaXRpb24oem9uZUNlbnRlclgsIHRvcExhbmVZKS5zZXRTaXplKHpvbmVXaWR0aCwgem9uZUhlaWdodCk7XG4gICAgdGhpcy5ib3RMYW5lWm9uZS5zZXRQb3NpdGlvbih6b25lQ2VudGVyWCwgYm90TGFuZVkpLnNldFNpemUoem9uZVdpZHRoLCB6b25lSGVpZ2h0KTtcblxuICAgIGNvbnN0IGJhZGdlWCA9IE1hdGgubWluKHcgLSAoaXNDb21wYWN0ID8gOTYgOiAxMjYpLCBtYXN0WCArIChpc0NvbXBhY3QgPyAxMTggOiAxNjUpKTtcbiAgICB0aGlzLnRvcExhbmVCYWRnZS5zZXRQb3NpdGlvbihiYWRnZVgsIHRvcExhbmVZKTtcbiAgICB0aGlzLmJvdExhbmVCYWRnZS5zZXRQb3NpdGlvbihiYWRnZVgsIGJvdExhbmVZKTtcblxuICAgIGNvbnN0IHRpdGxlU3ogPSBpc0NvbXBhY3QgPyAnMTZweCcgOiAnMjBweCc7XG4gICAgY29uc3Qgc3ViU3ogPSBpc0NvbXBhY3QgPyAnMTJweCcgOiAnMTNweCc7XG4gICAgdGhpcy50b3BMYW5lVGl0bGUuc2V0Rm9udFNpemUodGl0bGVTeik7XG4gICAgdGhpcy50b3BMYW5lU3ViLnNldEZvbnRTaXplKHN1YlN6KTtcbiAgICB0aGlzLmJvdExhbmVUaXRsZS5zZXRGb250U2l6ZSh0aXRsZVN6KTtcbiAgICB0aGlzLmJvdExhbmVTdWIuc2V0Rm9udFNpemUoc3ViU3opO1xuXG4gICAgLy8gQ2FsbSBQdWxzZSBidXR0b24gc2l0cyBuZWF0bHkgYmVsb3cgdGhlIE1hc3QgQ2VsbCAvIGJvdHRvbS1jZW50ZXItbGVmdFxuICAgIGNvbnN0IGNhbG1CdG5YID0gaXNDb21wYWN0ID8gTWF0aC5tYXgodGhpcy5sYXlvdXQuc2FmZUxlZnQgKyAxMDAsIHcgKiAwLjQyKSA6IG1hc3RYO1xuICAgIGNvbnN0IGNhbG1CdG5ZID0gaXNDb21wYWN0ID8gaCAtIDI4IDogTWF0aC5taW4oaCAtIDQwLCBib3RMYW5lWSArIDcyKTtcbiAgICB0aGlzLmNhbG1CdG5Db250YWluZXIuc2V0UG9zaXRpb24oY2FsbUJ0blgsIGNhbG1CdG5ZKTtcblxuICAgIC8vIFVwZGF0ZSBjb250cm9sIGhpbnQgY29weSBiYXNlZCBvbiBkZXZpY2UgcG9pbnRlciB0eXBlXG4gICAgaWYgKGlzQ29hcnNlUG9pbnRlciB8fCBpc0NvbXBhY3QpIHtcbiAgICAgIHRoaXMuYm90dG9tSGludFRleHQuc2V0VGV4dCgnVGFwIExhbmVzIG9yIEZsaWNrIFBhcnRpY2xlcyBcdTIwMjIgVGFwIE1hc3QgQ2VsbCB0byBDYWxtJyk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuYm90dG9tSGludFRleHQuc2V0VGV4dCgnVy9TIG9yIFRhcCBMYW5lcyBcdTIwMjIgRHJhZyBQYXJ0aWNsZXMgXHUyMDIyIEU6IENhbG0gUHVsc2UnKTtcbiAgICB9XG5cbiAgICB0aGlzLndhdmVBbm5vdW5jZUNvbnRhaW5lci5zZXRQb3NpdGlvbih3ICogMC41LCBoICogMC4zKTtcblxuICAgIHRoaXMuZHJhd0NoYW5uZWxBbmRMYW5lcygpO1xuICAgIHRoaXMuZHJhd0xhbmVCYWRnZXMoKTtcbiAgICB0aGlzLmRyYXdIdWRQYW5lbHMoKTtcbiAgICB0aGlzLmRyYXdDYWxtUHVsc2VCdXR0b24oKTtcblxuICAgIC8vIFJlYnVpbGQgYWN0aXZlIG92ZXJsYXkgc28gaXQgc3RheXMgY2VudGVyZWQgb24gcmVzaXplXG4gICAgaWYgKHRoaXMuc2NyZWVuID09PSAndGl0bGUnKSB7XG4gICAgICB0aGlzLnNob3dUaXRsZU92ZXJsYXkoKTtcbiAgICB9IGVsc2UgaWYgKHRoaXMuc2NyZWVuID09PSAndmljdG9yeScpIHtcbiAgICAgIHRoaXMuc2hvd1ZpY3RvcnlPdmVybGF5KCk7XG4gICAgfSBlbHNlIGlmICh0aGlzLnNjcmVlbiA9PT0gJ2dhbWVvdmVyJykge1xuICAgICAgdGhpcy5zaG93R2FtZU92ZXJPdmVybGF5KCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBhcHBseU1hc3RDZWxsVmlzdWFsKHRleHR1cmVLZXk6IHN0cmluZyk6IHZvaWQge1xuICAgIHRoaXMubWFzdEN1cnJlbnRUZXh0dXJlID0gdGV4dHVyZUtleTtcbiAgICB0aGlzLm1hc3RTcHJpdGUuc2V0VGV4dHVyZSh0ZXh0dXJlS2V5KTtcbiAgICBjb25zdCBib2R5SCA9IE1BU1RfQ0VMTF9CT0RZX0hFSUdIVFNbdGV4dHVyZUtleV0gPz8gMzAxO1xuICAgIGNvbnN0IHRhcmdldERpYW1ldGVyID0gTWF0aC5tYXgoODIsIE1hdGgubWluKDEzOCwgMTI0ICogdGhpcy5sYXlvdXQuc2NhbGUpKTtcbiAgICBjb25zdCBzY2FsZSA9IHRhcmdldERpYW1ldGVyIC8gYm9keUg7XG4gICAgdGhpcy5tYXN0U3ByaXRlLnNldFNjYWxlKHNjYWxlKTtcbiAgICAvLyBtYXN0X2NlbGxfYWxhcm0gYm9keSBzaXRzIGxvd2VyIGluIGl0cyA1MTJweCBjYW52YXMgKGNlbnRlciB5IH4zNTIvNTEyID0gMC42ODgpXG4gICAgY29uc3Qgb3JpZ2luWSA9IHRleHR1cmVLZXkgPT09ICdtYXN0X2NlbGxfYWxhcm0nID8gMC42ODggOiAwLjU7XG4gICAgdGhpcy5tYXN0U3ByaXRlLnNldE9yaWdpbigwLjUsIG9yaWdpblkpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3Q2hhbm5lbEFuZExhbmVzKCk6IHZvaWQge1xuICAgIGNvbnN0IGcgPSB0aGlzLmNoYW5uZWxHZng7XG4gICAgZy5jbGVhcigpO1xuICAgIGNvbnN0IHsgdywgZ2F0ZVgsIGNoYW5uZWxZLCB0b3BMYW5lWSwgYm90TGFuZVksIGNoYW5uZWxIYWxmSCB9ID0gdGhpcy5sYXlvdXQ7XG5cbiAgICAvLyBTb2Z0IGdsb3dpbmcgY2VudHJhbCBjb252ZXlvciBjb3JyaWRvclxuICAgIGcuZmlsbFN0eWxlKDB4ZmZmNWU0LCAwLjIyKTtcbiAgICBnLmZpbGxSb3VuZGVkUmVjdCgwLCBjaGFubmVsWSAtIGNoYW5uZWxIYWxmSCwgZ2F0ZVggKyAyNiwgY2hhbm5lbEhhbGZIICogMiwgMTYpO1xuICAgIGcubGluZVN0eWxlKDMsIDB4ZmZkOGE4LCAwLjQ4KTtcbiAgICBnLmxpbmVCZXR3ZWVuKDAsIGNoYW5uZWxZIC0gY2hhbm5lbEhhbGZILCBnYXRlWCwgY2hhbm5lbFkgLSBjaGFubmVsSGFsZkgpO1xuICAgIGcubGluZUJldHdlZW4oMCwgY2hhbm5lbFkgKyBjaGFubmVsSGFsZkgsIGdhdGVYLCBjaGFubmVsWSArIGNoYW5uZWxIYWxmSCk7XG5cbiAgICAvLyBUb3AgbGFuZSAoVG9sZXJhbmNlIC0gd2FybSBlbWVyYWxkL2JvdGFuaWNhbCBncmVlbilcbiAgICBjb25zdCB0b3BBY3RpdmUgPSB0aGlzLmdhdGVMYW5lID09PSAndG9sZXJhbmNlJztcbiAgICBnLmZpbGxTdHlsZSgweDEwYjk4MSwgdG9wQWN0aXZlID8gMC4yOCA6IDAuMTIpO1xuICAgIGcuYmVnaW5QYXRoKCk7XG4gICAgZy5tb3ZlVG8oZ2F0ZVggLSAxMCwgY2hhbm5lbFkgLSBjaGFubmVsSGFsZkggKiAwLjg1KTtcbiAgICBnLmxpbmVUbyh3LCB0b3BMYW5lWSAtIGNoYW5uZWxIYWxmSCAqIDAuNzIpO1xuICAgIGcubGluZVRvKHcsIHRvcExhbmVZICsgY2hhbm5lbEhhbGZIICogMC43Mik7XG4gICAgZy5saW5lVG8oZ2F0ZVggKyAxMiwgY2hhbm5lbFkgLSA0KTtcbiAgICBnLmNsb3NlUGF0aCgpO1xuICAgIGcuZmlsbFBhdGgoKTtcblxuICAgIGcubGluZVN0eWxlKHRvcEFjdGl2ZSA/IDQgOiAyLCAweDM0ZDM5OSwgdG9wQWN0aXZlID8gMC45MiA6IDAuNCk7XG4gICAgZy5saW5lQmV0d2VlbihnYXRlWCAtIDYsIGNoYW5uZWxZIC0gY2hhbm5lbEhhbGZIICogMC44NSwgdywgdG9wTGFuZVkgLSBjaGFubmVsSGFsZkggKiAwLjcyKTtcbiAgICBnLmxpbmVCZXR3ZWVuKGdhdGVYICsgMTIsIGNoYW5uZWxZIC0gNCwgdywgdG9wTGFuZVkgKyBjaGFubmVsSGFsZkggKiAwLjcyKTtcblxuICAgIC8vIEJvdHRvbSBsYW5lIChRdWFyYW50aW5lIC0gY3Jpc3AgY29iYWx0L2luZGlnbyBzaGllbGQpXG4gICAgY29uc3QgYm90QWN0aXZlID0gdGhpcy5nYXRlTGFuZSA9PT0gJ3F1YXJhbnRpbmUnO1xuICAgIGcuZmlsbFN0eWxlKDB4NjM2NmYxLCBib3RBY3RpdmUgPyAwLjMgOiAwLjEyKTtcbiAgICBnLmJlZ2luUGF0aCgpO1xuICAgIGcubW92ZVRvKGdhdGVYICsgMTIsIGNoYW5uZWxZICsgNCk7XG4gICAgZy5saW5lVG8odywgYm90TGFuZVkgLSBjaGFubmVsSGFsZkggKiAwLjcyKTtcbiAgICBnLmxpbmVUbyh3LCBib3RMYW5lWSArIGNoYW5uZWxIYWxmSCAqIDAuNzIpO1xuICAgIGcubGluZVRvKGdhdGVYIC0gMTAsIGNoYW5uZWxZICsgY2hhbm5lbEhhbGZIICogMC44NSk7XG4gICAgZy5jbG9zZVBhdGgoKTtcbiAgICBnLmZpbGxQYXRoKCk7XG5cbiAgICBnLmxpbmVTdHlsZShib3RBY3RpdmUgPyA0IDogMiwgMHg4MThjZjgsIGJvdEFjdGl2ZSA/IDAuOTIgOiAwLjQpO1xuICAgIGcubGluZUJldHdlZW4oZ2F0ZVggKyAxMiwgY2hhbm5lbFkgKyA0LCB3LCBib3RMYW5lWSAtIGNoYW5uZWxIYWxmSCAqIDAuNzIpO1xuICAgIGcubGluZUJldHdlZW4oZ2F0ZVggLSA2LCBjaGFubmVsWSArIGNoYW5uZWxIYWxmSCAqIDAuODUsIHcsIGJvdExhbmVZICsgY2hhbm5lbEhhbGZIICogMC43Mik7XG5cbiAgICAvLyBBbmltYXRlZCBjaGV2cm9uIGZsb3cgYXJyb3dzIGFsb25nIGluY29taW5nIGNoYW5uZWxcbiAgICBjb25zdCBzcGFjaW5nID0gODY7XG4gICAgY29uc3Qgb2Zmc2V0ID0gKHRoaXMuc2ltVGltZSAqIDc1KSAlIHNwYWNpbmc7XG4gICAgZy5saW5lU3R5bGUoMywgMHhmZmVjYjMsIDAuMzUpO1xuICAgIGZvciAobGV0IHggPSBvZmZzZXQ7IHggPCBnYXRlWCAtIDI4OyB4ICs9IHNwYWNpbmcpIHtcbiAgICAgIGcubGluZUJldHdlZW4oeCAtIDEwLCBjaGFubmVsWSAtIDEyLCB4ICsgMiwgY2hhbm5lbFkpO1xuICAgICAgZy5saW5lQmV0d2Vlbih4ICsgMiwgY2hhbm5lbFksIHggLSAxMCwgY2hhbm5lbFkgKyAxMik7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBkcmF3TGFuZUJhZGdlcygpOiB2b2lkIHtcbiAgICBjb25zdCBidyA9IHRoaXMubGF5b3V0LmlzQ29tcGFjdCA/IDE1NiA6IDE5NjtcbiAgICBjb25zdCBiaCA9IHRoaXMubGF5b3V0LmlzQ29tcGFjdCA/IDQ2IDogNTQ7XG4gICAgY29uc3QgdG9wQWN0aXZlID0gdGhpcy5nYXRlTGFuZSA9PT0gJ3RvbGVyYW5jZSc7XG4gICAgY29uc3QgYm90QWN0aXZlID0gdGhpcy5nYXRlTGFuZSA9PT0gJ3F1YXJhbnRpbmUnO1xuXG4gICAgdGhpcy50b3BMYW5lQmcuY2xlYXIoKTtcbiAgICB0aGlzLnRvcExhbmVCZy5maWxsU3R5bGUodG9wQWN0aXZlID8gMHgwNjVmNDYgOiAweDFhMzgyZSwgdG9wQWN0aXZlID8gMC45MiA6IDAuNzIpO1xuICAgIHRoaXMudG9wTGFuZUJnLmZpbGxSb3VuZGVkUmVjdCgtYncgLyAyLCAtYmggLyAyLCBidywgYmgsIDE0KTtcbiAgICB0aGlzLnRvcExhbmVCZy5saW5lU3R5bGUodG9wQWN0aXZlID8gMy41IDogMiwgdG9wQWN0aXZlID8gMHg2ZWU3YjcgOiAweDM0ZDM5OSwgdG9wQWN0aXZlID8gMSA6IDAuNTUpO1xuICAgIHRoaXMudG9wTGFuZUJnLnN0cm9rZVJvdW5kZWRSZWN0KC1idyAvIDIsIC1iaCAvIDIsIGJ3LCBiaCwgMTQpO1xuXG4gICAgdGhpcy5ib3RMYW5lQmcuY2xlYXIoKTtcbiAgICB0aGlzLmJvdExhbmVCZy5maWxsU3R5bGUoYm90QWN0aXZlID8gMHgzMTJlODEgOiAweDFlMWIzYSwgYm90QWN0aXZlID8gMC45MiA6IDAuNzIpO1xuICAgIHRoaXMuYm90TGFuZUJnLmZpbGxSb3VuZGVkUmVjdCgtYncgLyAyLCAtYmggLyAyLCBidywgYmgsIDE0KTtcbiAgICB0aGlzLmJvdExhbmVCZy5saW5lU3R5bGUoYm90QWN0aXZlID8gMy41IDogMiwgYm90QWN0aXZlID8gMHhhNWI0ZmMgOiAweDgxOGNmOCwgYm90QWN0aXZlID8gMSA6IDAuNTUpO1xuICAgIHRoaXMuYm90TGFuZUJnLnN0cm9rZVJvdW5kZWRSZWN0KC1idyAvIDIsIC1iaCAvIDIsIGJ3LCBiaCwgMTQpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3R2F0ZURpdmVydGVyKCk6IHZvaWQge1xuICAgIGNvbnN0IGcgPSB0aGlzLmdhdGVHZng7XG4gICAgZy5jbGVhcigpO1xuICAgIGNvbnN0IHsgZ2F0ZVgsIGNoYW5uZWxZLCBzY2FsZSB9ID0gdGhpcy5sYXlvdXQ7XG4gICAgY29uc3QgdGFyZ2V0QW5nbGUgPSB0aGlzLmdhdGVMYW5lID09PSAndG9sZXJhbmNlJyA/IC0wLjQ2IDogMC40NjtcbiAgICB0aGlzLmdhdGVBbmdsZUN1cnJlbnQgPSBQaGFzZXIuTWF0aC5MaW5lYXIodGhpcy5nYXRlQW5nbGVDdXJyZW50LCB0YXJnZXRBbmdsZSwgMC4yNCk7XG5cbiAgICBjb25zdCBsZW4gPSBNYXRoLm1heCg1NCwgNzggKiBzY2FsZSk7XG4gICAgY29uc3QgdGlwWCA9IGdhdGVYICsgTWF0aC5jb3ModGhpcy5nYXRlQW5nbGVDdXJyZW50KSAqIGxlbjtcbiAgICBjb25zdCB0aXBZID0gY2hhbm5lbFkgKyBNYXRoLnNpbih0aGlzLmdhdGVBbmdsZUN1cnJlbnQpICogbGVuO1xuXG4gICAgY29uc3QgYWN0aXZlQ29sb3IgPSB0aGlzLmdhdGVMYW5lID09PSAndG9sZXJhbmNlJyA/IDB4MzRkMzk5IDogMHg4MThjZjg7XG5cbiAgICAvLyBHbG93aW5nIG9yZ2FuaWMgaGluZ2UgYmFzZVxuICAgIGcuZmlsbFN0eWxlKDB4MmIxMjFjLCAwLjg1KTtcbiAgICBnLmZpbGxDaXJjbGUoZ2F0ZVgsIGNoYW5uZWxZLCAxOCAqIHNjYWxlKTtcbiAgICBnLmxpbmVTdHlsZSg0LCBhY3RpdmVDb2xvciwgMC45NSk7XG4gICAgZy5zdHJva2VDaXJjbGUoZ2F0ZVgsIGNoYW5uZWxZLCAxOCAqIHNjYWxlKTtcblxuICAgIC8vIERpdmVydGVyIGFybVxuICAgIGcubGluZVN0eWxlKDEyICogc2NhbGUsIDB4MmIxMjFjLCAwLjg1KTtcbiAgICBnLmxpbmVCZXR3ZWVuKGdhdGVYLCBjaGFubmVsWSwgdGlwWCwgdGlwWSk7XG4gICAgZy5saW5lU3R5bGUoNyAqIHNjYWxlLCBhY3RpdmVDb2xvciwgMSk7XG4gICAgZy5saW5lQmV0d2VlbihnYXRlWCwgY2hhbm5lbFksIHRpcFgsIHRpcFkpO1xuXG4gICAgLy8gR2xvd2luZyB0aXAgb3JiXG4gICAgZy5maWxsU3R5bGUoMHhmZmZmZmYsIDAuOTUpO1xuICAgIGcuZmlsbENpcmNsZSh0aXBYLCB0aXBZLCA2ICogc2NhbGUpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3TWFzdFJlY2VwdG9yc0FuZFJpbmcoKTogdm9pZCB7XG4gICAgY29uc3QgZyA9IHRoaXMucmVjZXB0b3JHZng7XG4gICAgZy5jbGVhcigpO1xuICAgIGNvbnN0IHJnID0gdGhpcy5tYXN0UmluZ0dmeDtcbiAgICByZy5jbGVhcigpO1xuXG4gICAgY29uc3QgeyBtYXN0WCwgY2hhbm5lbFksIHNjYWxlIH0gPSB0aGlzLmxheW91dDtcbiAgICBjb25zdCByYWRpdXMgPSBNYXRoLm1heCg0NiwgNjYgKiBzY2FsZSk7XG4gICAgY29uc3Qgc3RyZXNzID0gUGhhc2VyLk1hdGguQ2xhbXAodGhpcy5tYXN0U2Vuc2l0aXZpdHkgLyAxMDAsIDAsIDEpO1xuXG4gICAgLy8gRHJhdyA2IGFuaW1hdGVkIFktc2hhcGVkIElnRSByZWNlcHRvcnMgYXJvdW5kIHRoZSBNYXN0IENlbGxcbiAgICBjb25zdCByZWNlcHRvckNvbG9yID1cbiAgICAgIHN0cmVzcyA+IDAuNzIgPyAweGZmM2Q3MSA6IHN0cmVzcyA+IDAuNDIgPyAweGZmYjc0ZCA6IDB4MzRkMzk5O1xuICAgIGNvbnN0IGNvdW50ID0gNjtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IGNvdW50OyBpKyspIHtcbiAgICAgIGNvbnN0IGJhc2VBbmdsZSA9IChpIC8gY291bnQpICogTWF0aC5QSSAqIDIgKyBNYXRoLlBJIC8gNjtcbiAgICAgIGNvbnN0IHR3aXRjaCA9XG4gICAgICAgIHN0cmVzcyA+IDAuNDVcbiAgICAgICAgICA/IE1hdGguc2luKHRoaXMuc2ltVGltZSAqICg4ICsgc3RyZXNzICogMTYpICsgaSAqIDIuMSkgKiAwLjE0ICogc3RyZXNzXG4gICAgICAgICAgOiBNYXRoLnNpbih0aGlzLnNpbVRpbWUgKiAyLjQgKyBpKSAqIDAuMDU7XG4gICAgICBjb25zdCBhbmdsZSA9IGJhc2VBbmdsZSArIHR3aXRjaDtcblxuICAgICAgY29uc3Qgc3RhbGtMZW4gPSAoMTYgKyBzdHJlc3MgKiAxMikgKiBzY2FsZTtcbiAgICAgIGNvbnN0IGZvcmtMZW4gPSAoMTEgKyBzdHJlc3MgKiA1KSAqIHNjYWxlO1xuICAgICAgY29uc3QgZm9ya1NwcmVhZCA9IDAuNDYgLSAoMSAtIHN0cmVzcykgKiAwLjEyO1xuXG4gICAgICBjb25zdCB4MCA9IG1hc3RYICsgTWF0aC5jb3MoYW5nbGUpICogKHJhZGl1cyAqIDAuODgpO1xuICAgICAgY29uc3QgeTAgPSBjaGFubmVsWSArIE1hdGguc2luKGFuZ2xlKSAqIChyYWRpdXMgKiAwLjg4KTtcbiAgICAgIGNvbnN0IHgxID0gbWFzdFggKyBNYXRoLmNvcyhhbmdsZSkgKiAocmFkaXVzICogMC44OCArIHN0YWxrTGVuKTtcbiAgICAgIGNvbnN0IHkxID0gY2hhbm5lbFkgKyBNYXRoLnNpbihhbmdsZSkgKiAocmFkaXVzICogMC44OCArIHN0YWxrTGVuKTtcblxuICAgICAgY29uc3QgZngxID0geDEgKyBNYXRoLmNvcyhhbmdsZSAtIGZvcmtTcHJlYWQpICogZm9ya0xlbjtcbiAgICAgIGNvbnN0IGZ5MSA9IHkxICsgTWF0aC5zaW4oYW5nbGUgLSBmb3JrU3ByZWFkKSAqIGZvcmtMZW47XG4gICAgICBjb25zdCBmeDIgPSB4MSArIE1hdGguY29zKGFuZ2xlICsgZm9ya1NwcmVhZCkgKiBmb3JrTGVuO1xuICAgICAgY29uc3QgZnkyID0geTEgKyBNYXRoLnNpbihhbmdsZSArIGZvcmtTcHJlYWQpICogZm9ya0xlbjtcblxuICAgICAgZy5saW5lU3R5bGUoTWF0aC5tYXgoMywgNC4yICogc2NhbGUpLCByZWNlcHRvckNvbG9yLCAwLjkyKTtcbiAgICAgIGcubGluZUJldHdlZW4oeDAsIHkwLCB4MSwgeTEpO1xuICAgICAgZy5saW5lQmV0d2Vlbih4MSwgeTEsIGZ4MSwgZnkxKTtcbiAgICAgIGcubGluZUJldHdlZW4oeDEsIHkxLCBmeDIsIGZ5Mik7XG5cbiAgICAgIC8vIFRpbnkgZ2xvd2luZyBJZ0UgYmluZGluZyB0aXBzXG4gICAgICBnLmZpbGxTdHlsZSgweGZmZmJlYiwgMC45KTtcbiAgICAgIGcuZmlsbENpcmNsZShmeDEsIGZ5MSwgMi44ICogc2NhbGUpO1xuICAgICAgZy5maWxsQ2lyY2xlKGZ4MiwgZnkyLCAyLjggKiBzY2FsZSk7XG4gICAgfVxuXG4gICAgLy8gRGVzZW5zaXRpemF0aW9uIHByb2dyZXNzIHJpbmcgYXJvdW5kIE1hc3QgQ2VsbFxuICAgIGNvbnN0IHJpbmdSID0gcmFkaXVzICsgMjQgKiBzY2FsZTtcbiAgICByZy5saW5lU3R5bGUoNSAqIHNjYWxlLCAweDFmMjkzNywgMC40NSk7XG4gICAgcmcuc3Ryb2tlQ2lyY2xlKG1hc3RYLCBjaGFubmVsWSwgcmluZ1IpO1xuXG4gICAgY29uc3QgZnJhYyA9IFBoYXNlci5NYXRoLkNsYW1wKHRoaXMuZGVzZW5zaXRpemF0aW9uIC8gMTAwLCAwLCAxKTtcbiAgICBpZiAoZnJhYyA+IDAuMDEpIHtcbiAgICAgIGNvbnN0IHJlYWR5ID0gdGhpcy5kZXNlbnNpdGl6YXRpb24gPj0gMTAwO1xuICAgICAgY29uc3QgcHVsc2VBbHBoYSA9IHJlYWR5ID8gMC43OCArIDAuMjIgKiBNYXRoLnNpbih0aGlzLnNpbVRpbWUgKiA5KSA6IDAuOTtcbiAgICAgIHJnLmxpbmVTdHlsZSg2ICogc2NhbGUsIHJlYWR5ID8gMHg2ZWU3YjcgOiAweGZjZDM0ZCwgcHVsc2VBbHBoYSk7XG4gICAgICByZy5iZWdpblBhdGgoKTtcbiAgICAgIHJnLmFyYyhcbiAgICAgICAgbWFzdFgsXG4gICAgICAgIGNoYW5uZWxZLFxuICAgICAgICByaW5nUixcbiAgICAgICAgLU1hdGguUEkgLyAyLFxuICAgICAgICAtTWF0aC5QSSAvIDIgKyBNYXRoLlBJICogMiAqIGZyYWMsXG4gICAgICAgIGZhbHNlLFxuICAgICAgKTtcbiAgICAgIHJnLnN0cm9rZVBhdGgoKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGRyYXdBaXJ3YXlTd2VsbCgpOiB2b2lkIHtcbiAgICBjb25zdCBnID0gdGhpcy5zd2VsbEdmeDtcbiAgICBnLmNsZWFyKCk7XG4gICAgaWYgKHRoaXMuc3dlbGxQdWxzZSA8PSAwLjAxKSByZXR1cm47XG5cbiAgICBjb25zdCB7IHcsIGggfSA9IHRoaXMubGF5b3V0O1xuICAgIGNvbnN0IHRoaWNrbmVzcyA9IE1hdGgubWluKDkwLCA2OCAqIHRoaXMuc3dlbGxQdWxzZSk7XG4gICAgZy5maWxsU3R5bGUoMHhmZjJlNjMsIDAuMzYgKiB0aGlzLnN3ZWxsUHVsc2UpO1xuICAgIGcuZmlsbFJlY3QoMCwgMCwgdywgdGhpY2tuZXNzKTtcbiAgICBnLmZpbGxSZWN0KDAsIGggLSB0aGlja25lc3MsIHcsIHRoaWNrbmVzcyk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdDYWxtUHVsc2VCdXR0b24oKTogdm9pZCB7XG4gICAgY29uc3QgcmVhZHkgPSB0aGlzLmRlc2Vuc2l0aXphdGlvbiA+PSAxMDA7XG4gICAgY29uc3QgYncgPSB0aGlzLmxheW91dC5pc0NvbXBhY3QgPyAxNjggOiAxOTQ7XG4gICAgY29uc3QgYmggPSA0NDtcbiAgICB0aGlzLmNhbG1CdG5CZy5jbGVhcigpO1xuXG4gICAgaWYgKHJlYWR5KSB7XG4gICAgICBjb25zdCBnbG93ID0gMC44NSArIDAuMTUgKiBNYXRoLnNpbih0aGlzLnNpbVRpbWUgKiA4KTtcbiAgICAgIHRoaXMuY2FsbUJ0bkJnLmZpbGxTdHlsZSgweDA1OTY2OSwgMC45Nik7XG4gICAgICB0aGlzLmNhbG1CdG5CZy5maWxsUm91bmRlZFJlY3QoLWJ3IC8gMiwgLWJoIC8gMiwgYncsIGJoLCAyMik7XG4gICAgICB0aGlzLmNhbG1CdG5CZy5saW5lU3R5bGUoMy41LCAweGE3ZjNkMCwgZ2xvdyk7XG4gICAgICB0aGlzLmNhbG1CdG5CZy5zdHJva2VSb3VuZGVkUmVjdCgtYncgLyAyLCAtYmggLyAyLCBidywgYmgsIDIyKTtcbiAgICAgIHRoaXMuY2FsbUJ0blRleHQuc2V0VGV4dCgnQ0FMTSBQVUxTRSBSRUFEWSEnKTtcbiAgICAgIHRoaXMuY2FsbUJ0blRleHQuc2V0Q29sb3IoJyNlY2ZkZjUnKTtcbiAgICB9IGVsc2Uge1xuICAgICAgY29uc3QgcGN0ID0gTWF0aC5taW4oMTAwLCBNYXRoLmZsb29yKHRoaXMuZGVzZW5zaXRpemF0aW9uKSk7XG4gICAgICB0aGlzLmNhbG1CdG5CZy5maWxsU3R5bGUoMHgyZDE4MjIsIDAuODQpO1xuICAgICAgdGhpcy5jYWxtQnRuQmcuZmlsbFJvdW5kZWRSZWN0KC1idyAvIDIsIC1iaCAvIDIsIGJ3LCBiaCwgMjIpO1xuICAgICAgLy8gSW5uZXIgcHJvZ3Jlc3MgZmlsbFxuICAgICAgY29uc3QgZmlsbFcgPSAoKGJ3IC0gOCkgKiBwY3QpIC8gMTAwO1xuICAgICAgaWYgKGZpbGxXID4gNCkge1xuICAgICAgICB0aGlzLmNhbG1CdG5CZy5maWxsU3R5bGUoMHgxMGI5ODEsIDAuNDUpO1xuICAgICAgICB0aGlzLmNhbG1CdG5CZy5maWxsUm91bmRlZFJlY3QoLWJ3IC8gMiArIDQsIC1iaCAvIDIgKyA0LCBmaWxsVywgYmggLSA4LCAxOCk7XG4gICAgICB9XG4gICAgICB0aGlzLmNhbG1CdG5CZy5saW5lU3R5bGUoMiwgMHhmY2QzNGQsIDAuNik7XG4gICAgICB0aGlzLmNhbG1CdG5CZy5zdHJva2VSb3VuZGVkUmVjdCgtYncgLyAyLCAtYmggLyAyLCBidywgYmgsIDIyKTtcbiAgICAgIHRoaXMuY2FsbUJ0blRleHQuc2V0VGV4dChgTUlDUk8tRVhQT1NVUkUgJHtwY3R9JWApO1xuICAgICAgdGhpcy5jYWxtQnRuVGV4dC5zZXRDb2xvcignI2ZlZjNjNycpO1xuICAgIH1cblxuICAgIHRoaXMuY2FsbUJ0blRleHQuc2V0Rm9udFNpemUodGhpcy5sYXlvdXQuaXNDb21wYWN0ID8gJzEzcHgnIDogJzE1cHgnKTtcbiAgICB0aGlzLmNhbG1CdG5IaXQuc2V0U2l6ZShidywgYmgpO1xuICAgIHRoaXMuY2FsbUJ0bkNvbnRhaW5lci5zZXRWaXNpYmxlKHRoaXMuc2NyZWVuID09PSAncGxheWluZycpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3SHVkUGFuZWxzKCk6IHZvaWQge1xuICAgIGNvbnN0IHsgdywgaCwgaXNDb21wYWN0LCBzYWZlTGVmdCwgc2FmZVJpZ2h0LCBzYWZlVG9wLCBzYWZlQm90dG9tIH0gPSB0aGlzLmxheW91dDtcbiAgICBjb25zdCBwYW5lbEggPSBpc0NvbXBhY3QgPyA0OCA6IDU2O1xuICAgIGNvbnN0IHRvcFkgPSBzYWZlVG9wO1xuXG4gICAgLy8gMS4gTGVmdCBQYW5lbDogQWlyd2F5IENhbG1uZXNzIChTdGF0aW9uIFBhdGllbmNlKVxuICAgIGNvbnN0IHBhdFcgPSBpc0NvbXBhY3QgPyBNYXRoLm1pbigyMDAsIHcgKiAwLjI1KSA6IDI1MDtcbiAgICBjb25zdCBwYXRYID0gc2FmZUxlZnQ7XG4gICAgdGhpcy5wYXRpZW5jZVBhbmVsQmcuY2xlYXIoKTtcbiAgICB0aGlzLnBhdGllbmNlUGFuZWxCZy5maWxsU3R5bGUoMHgyODEwMTksIDAuODYpO1xuICAgIHRoaXMucGF0aWVuY2VQYW5lbEJnLmZpbGxSb3VuZGVkUmVjdChwYXRYLCB0b3BZLCBwYXRXLCBwYW5lbEgsIDE0KTtcbiAgICB0aGlzLnBhdGllbmNlUGFuZWxCZy5saW5lU3R5bGUoMiwgMHhmZGJhNzQsIDAuNTUpO1xuICAgIHRoaXMucGF0aWVuY2VQYW5lbEJnLnN0cm9rZVJvdW5kZWRSZWN0KHBhdFgsIHRvcFksIHBhdFcsIHBhbmVsSCwgMTQpO1xuXG4gICAgdGhpcy5wYXRpZW5jZUxhYmVsXG4gICAgICAuc2V0Rm9udFNpemUoaXNDb21wYWN0ID8gJzEycHgnIDogJzE0cHgnKVxuICAgICAgLnNldFBvc2l0aW9uKHBhdFggKyAxMiwgdG9wWSArIChpc0NvbXBhY3QgPyAxNCA6IDE2KSk7XG4gICAgY29uc3QgcGF0UGN0ID0gTWF0aC5tYXgoMCwgTWF0aC5yb3VuZCh0aGlzLnBhdGllbmNlKSk7XG4gICAgdGhpcy5wYXRpZW5jZVZhbHVlVGV4dFxuICAgICAgLnNldEZvbnRTaXplKGlzQ29tcGFjdCA/ICcxM3B4JyA6ICcxNXB4JylcbiAgICAgIC5zZXRUZXh0KGAke3BhdFBjdH0lYClcbiAgICAgIC5zZXRDb2xvcihwYXRQY3QgPiA1NSA/ICcjNmVlN2I3JyA6IHBhdFBjdCA+IDI4ID8gJyNmZGU2OGEnIDogJyNmZGE0YWYnKVxuICAgICAgLnNldFBvc2l0aW9uKHBhdFggKyBwYXRXIC0gMTIsIHRvcFkgKyAoaXNDb21wYWN0ID8gMTQgOiAxNikpO1xuXG4gICAgLy8gUGF0aWVuY2UgYmFyIGZpbGxcbiAgICBjb25zdCBiYXJYID0gcGF0WCArIDEyO1xuICAgIGNvbnN0IGJhclkgPSB0b3BZICsgKGlzQ29tcGFjdCA/IDI5IDogMzQpO1xuICAgIGNvbnN0IGJhclcgPSBwYXRXIC0gMjQ7XG4gICAgY29uc3QgYmFySCA9IGlzQ29tcGFjdCA/IDEwIDogMTI7XG4gICAgdGhpcy5wYXRpZW5jZUJhckdmeC5jbGVhcigpO1xuICAgIHRoaXMucGF0aWVuY2VCYXJHZnguZmlsbFN0eWxlKDB4NDUxYTI4LCAwLjkpO1xuICAgIHRoaXMucGF0aWVuY2VCYXJHZnguZmlsbFJvdW5kZWRSZWN0KGJhclgsIGJhclksIGJhclcsIGJhckgsIDYpO1xuICAgIGNvbnN0IGZpbGxDb2xvciA9IHBhdFBjdCA+IDU1ID8gMHgzNGQzOTkgOiBwYXRQY3QgPiAyOCA/IDB4ZmJiZjI0IDogMHhmNDNmNWU7XG4gICAgaWYgKHBhdFBjdCA+IDApIHtcbiAgICAgIHRoaXMucGF0aWVuY2VCYXJHZnguZmlsbFN0eWxlKGZpbGxDb2xvciwgMSk7XG4gICAgICB0aGlzLnBhdGllbmNlQmFyR2Z4LmZpbGxSb3VuZGVkUmVjdChiYXJYLCBiYXJZLCBNYXRoLm1heCg2LCAoYmFyVyAqIHBhdFBjdCkgLyAxMDApLCBiYXJILCA2KTtcbiAgICB9XG5cbiAgICAvLyAyLiBDZW50ZXIgUGFuZWw6IFdhdmUgJiBQcm9ncmVzc1xuICAgIGNvbnN0IHdhdmVDZmcgPSBnZXRXYXZlQ29uZmlnKHRoaXMud2F2ZSk7XG4gICAgY29uc3Qgd2F2ZVcgPSBpc0NvbXBhY3QgPyBNYXRoLm1pbigyMzAsIHcgKiAwLjMpIDogMjg2O1xuICAgIGNvbnN0IHdhdmVYID0gdyAqIDAuNSAtIHdhdmVXIC8gMjtcbiAgICB0aGlzLndhdmVQYW5lbEJnLmNsZWFyKCk7XG4gICAgdGhpcy53YXZlUGFuZWxCZy5maWxsU3R5bGUoMHgyODEwMTksIDAuODYpO1xuICAgIHRoaXMud2F2ZVBhbmVsQmcuZmlsbFJvdW5kZWRSZWN0KHdhdmVYLCB0b3BZLCB3YXZlVywgcGFuZWxILCAxNCk7XG4gICAgdGhpcy53YXZlUGFuZWxCZy5saW5lU3R5bGUoMiwgMHhmZGU2OGEsIDAuNTUpO1xuICAgIHRoaXMud2F2ZVBhbmVsQmcuc3Ryb2tlUm91bmRlZFJlY3Qod2F2ZVgsIHRvcFksIHdhdmVXLCBwYW5lbEgsIDE0KTtcblxuICAgIHRoaXMud2F2ZVRpdGxlVGV4dFxuICAgICAgLnNldEZvbnRTaXplKGlzQ29tcGFjdCA/ICcxM3B4JyA6ICcxNnB4JylcbiAgICAgIC5zZXRUZXh0KGBXQVZFICR7dGhpcy53YXZlfSBcdTIwMjIgJHt3YXZlQ2ZnLnRpdGxlLnRvVXBwZXJDYXNlKCl9YClcbiAgICAgIC5zZXRQb3NpdGlvbih3ICogMC41LCB0b3BZICsgKGlzQ29tcGFjdCA/IDE2IDogMTkpKTtcbiAgICB0aGlzLndhdmVQcm9ncmVzc1RleHRcbiAgICAgIC5zZXRGb250U2l6ZShpc0NvbXBhY3QgPyAnMTJweCcgOiAnMTNweCcpXG4gICAgICAuc2V0VGV4dChgJHt0aGlzLndhdmVQcm9ncmVzc30gLyAke3dhdmVDZmcudGFyZ2V0U29ydHN9IFNvcnRlZGApXG4gICAgICAuc2V0UG9zaXRpb24odyAqIDAuNSwgdG9wWSArIChpc0NvbXBhY3QgPyAzNCA6IDM5KSk7XG5cbiAgICAvLyAzLiBSaWdodCBQYW5lbDogU2NvcmUgKyBTdHJlYWsgKyBNdXRlIGJ1dHRvblxuICAgIGNvbnN0IG11dGVXID0gaXNDb21wYWN0ID8gNTYgOiA2NDtcbiAgICBjb25zdCBtdXRlSCA9IDQ0O1xuICAgIGNvbnN0IG11dGVYID0gdyAtIHNhZmVSaWdodCAtIG11dGVXIC8gMjtcbiAgICBjb25zdCBtdXRlWSA9IHRvcFkgKyBwYW5lbEggLyAyO1xuXG4gICAgdGhpcy5tdXRlQnRuQmcuY2xlYXIoKTtcbiAgICB0aGlzLm11dGVCdG5CZy5maWxsU3R5bGUoZ2FtZUF1ZGlvLmlzTXV0ZWQoKSA/IDB4NGMxZDJlIDogMHgyODEwMTksIDAuODgpO1xuICAgIHRoaXMubXV0ZUJ0bkJnLmZpbGxSb3VuZGVkUmVjdChtdXRlWCAtIG11dGVXIC8gMiwgbXV0ZVkgLSBtdXRlSCAvIDIsIG11dGVXLCBtdXRlSCwgMTIpO1xuICAgIHRoaXMubXV0ZUJ0bkJnLmxpbmVTdHlsZSgyLCAweGZkYmE3NCwgMC41NSk7XG4gICAgdGhpcy5tdXRlQnRuQmcuc3Ryb2tlUm91bmRlZFJlY3QobXV0ZVggLSBtdXRlVyAvIDIsIG11dGVZIC0gbXV0ZUggLyAyLCBtdXRlVywgbXV0ZUgsIDEyKTtcbiAgICB0aGlzLm11dGVCdG5UZXh0LnNldFBvc2l0aW9uKG11dGVYLCBtdXRlWSkuc2V0Rm9udFNpemUoaXNDb21wYWN0ID8gJzEycHgnIDogJzEzcHgnKTtcbiAgICB0aGlzLm11dGVCdG5ab25lLnNldFBvc2l0aW9uKG11dGVYLCBtdXRlWSkuc2V0U2l6ZShtdXRlVywgbXV0ZUgpO1xuXG4gICAgY29uc3Qgc2NvcmVXID0gaXNDb21wYWN0ID8gMTMyIDogMTY4O1xuICAgIGNvbnN0IHNjb3JlWCA9IG11dGVYIC0gbXV0ZVcgLyAyIC0gMTAgLSBzY29yZVc7XG4gICAgdGhpcy5zY29yZVBhbmVsQmcuY2xlYXIoKTtcbiAgICB0aGlzLnNjb3JlUGFuZWxCZy5maWxsU3R5bGUoMHgyODEwMTksIDAuODYpO1xuICAgIHRoaXMuc2NvcmVQYW5lbEJnLmZpbGxSb3VuZGVkUmVjdChzY29yZVgsIHRvcFksIHNjb3JlVywgcGFuZWxILCAxNCk7XG4gICAgdGhpcy5zY29yZVBhbmVsQmcubGluZVN0eWxlKDIsIHRoaXMuaXNDYWxtQm9udXNBY3RpdmUoKSA/IDB4MzRkMzk5IDogMHhmZGJhNzQsIDAuNzIpO1xuICAgIHRoaXMuc2NvcmVQYW5lbEJnLnN0cm9rZVJvdW5kZWRSZWN0KHNjb3JlWCwgdG9wWSwgc2NvcmVXLCBwYW5lbEgsIDE0KTtcblxuICAgIHRoaXMuc2NvcmVWYWx1ZVRleHRcbiAgICAgIC5zZXRGb250U2l6ZShpc0NvbXBhY3QgPyAnMThweCcgOiAnMjJweCcpXG4gICAgICAuc2V0VGV4dCh0aGlzLnNjb3JlLnRvTG9jYWxlU3RyaW5nKCkpXG4gICAgICAuc2V0UG9zaXRpb24oc2NvcmVYICsgc2NvcmVXIC0gMTIsIHRvcFkgKyAoaXNDb21wYWN0ID8gMTcgOiAxOSkpO1xuICAgIGNvbnN0IG11bHQgPSB0aGlzLmdldFN0cmVha011bHRpcGxpZXIoKTtcbiAgICBjb25zdCBjYWxtVGFnID0gdGhpcy5pc0NhbG1Cb251c0FjdGl2ZSgpID8gJ0NBTE0geCcgOiAnU1RSRUFLIHgnO1xuICAgIHRoaXMuc3RyZWFrQmFkZ2VUZXh0XG4gICAgICAuc2V0Rm9udFNpemUoaXNDb21wYWN0ID8gJzExcHgnIDogJzEzcHgnKVxuICAgICAgLnNldFRleHQoYCR7Y2FsbVRhZ30ke211bHR9ICgke3RoaXMuc3RyZWFrfSlgKVxuICAgICAgLnNldENvbG9yKHRoaXMuaXNDYWxtQm9udXNBY3RpdmUoKSA/ICcjNmVlN2I3JyA6ICcjZmRlNjhhJylcbiAgICAgIC5zZXRQb3NpdGlvbihzY29yZVggKyBzY29yZVcgLSAxMiwgdG9wWSArIChpc0NvbXBhY3QgPyAzNiA6IDQwKSk7XG5cbiAgICAvLyA0LiBCb3R0b20tTGVmdCBQYW5lbDogVG9sZXJhbmNlIExldmVsICYgSWdFIFNlbnNpdGl2aXR5XG4gICAgY29uc3QgdG9sVyA9IGlzQ29tcGFjdCA/IDE5NiA6IDI1NDtcbiAgICBjb25zdCB0b2xIID0gaXNDb21wYWN0ID8gNDIgOiA0ODtcbiAgICBjb25zdCB0b2xYID0gaXNDb21wYWN0ID8gMTQgOiBzYWZlTGVmdDtcbiAgICBjb25zdCB0b2xZID0gaCAtIHNhZmVCb3R0b20gLSB0b2xIO1xuXG4gICAgdGhpcy50b2xlcmFuY2VQYW5lbEJnLmNsZWFyKCk7XG4gICAgdGhpcy50b2xlcmFuY2VQYW5lbEJnLmZpbGxTdHlsZSgweDI4MTAxOSwgMC44Nik7XG4gICAgdGhpcy50b2xlcmFuY2VQYW5lbEJnLmZpbGxSb3VuZGVkUmVjdCh0b2xYLCB0b2xZLCB0b2xXLCB0b2xILCAxMik7XG4gICAgdGhpcy50b2xlcmFuY2VQYW5lbEJnLmxpbmVTdHlsZSgyLCAweGZkYmE3NCwgMC41KTtcbiAgICB0aGlzLnRvbGVyYW5jZVBhbmVsQmcuc3Ryb2tlUm91bmRlZFJlY3QodG9sWCwgdG9sWSwgdG9sVywgdG9sSCwgMTIpO1xuXG4gICAgY29uc3Qgc2Vuc1BjdCA9IE1hdGgucm91bmQodGhpcy5tYXN0U2Vuc2l0aXZpdHkpO1xuICAgIGNvbnN0IHNlbnNTdGF0ZSA9IHNlbnNQY3QgPj0gNzUgPyAnSEFJUi1UUklHR0VSIScgOiBzZW5zUGN0ID49IDQ1ID8gJ1RXSVRDSFknIDogJ0NBTE0nO1xuICAgIHRoaXMudG9sZXJhbmNlTGFiZWxUZXh0XG4gICAgICAuc2V0Rm9udFNpemUoaXNDb21wYWN0ID8gJzExcHgnIDogJzEzcHgnKVxuICAgICAgLnNldFRleHQoYFRPTEVSQU5DRSBMVi4ke3RoaXMudG9sZXJhbmNlTGV2ZWx9IFx1MjAyMiBJZ0UgJHtzZW5zU3RhdGV9YClcbiAgICAgIC5zZXRDb2xvcihzZW5zUGN0ID49IDc1ID8gJyNmZGE0YWYnIDogc2Vuc1BjdCA+PSA0NSA/ICcjZmRlNjhhJyA6ICcjNmVlN2I3JylcbiAgICAgIC5zZXRQb3NpdGlvbih0b2xYICsgMTAsIHRvbFkgKyAoaXNDb21wYWN0ID8gMTMgOiAxNSkpO1xuXG4gICAgY29uc3Qgc0JhclggPSB0b2xYICsgMTA7XG4gICAgY29uc3Qgc0JhclkgPSB0b2xZICsgKGlzQ29tcGFjdCA/IDI2IDogMzApO1xuICAgIGNvbnN0IHNCYXJXID0gdG9sVyAtIDIwO1xuICAgIGNvbnN0IHNCYXJIID0gOTtcbiAgICB0aGlzLnNlbnNpdGl2aXR5QmFyR2Z4LmNsZWFyKCk7XG4gICAgdGhpcy5zZW5zaXRpdml0eUJhckdmeC5maWxsU3R5bGUoMHg0NTFhMjgsIDAuOSk7XG4gICAgdGhpcy5zZW5zaXRpdml0eUJhckdmeC5maWxsUm91bmRlZFJlY3Qoc0JhclgsIHNCYXJZLCBzQmFyVywgc0JhckgsIDUpO1xuICAgIGNvbnN0IHNDb2wgPSBzZW5zUGN0ID49IDc1ID8gMHhmZjNkNzEgOiBzZW5zUGN0ID49IDQ1ID8gMHhmYmJmMjQgOiAweDM0ZDM5OTtcbiAgICBpZiAoc2Vuc1BjdCA+IDApIHtcbiAgICAgIHRoaXMuc2Vuc2l0aXZpdHlCYXJHZnguZmlsbFN0eWxlKHNDb2wsIDEpO1xuICAgICAgdGhpcy5zZW5zaXRpdml0eUJhckdmeC5maWxsUm91bmRlZFJlY3QoXG4gICAgICAgIHNCYXJYLFxuICAgICAgICBzQmFyWSxcbiAgICAgICAgTWF0aC5tYXgoNSwgKHNCYXJXICogc2Vuc1BjdCkgLyAxMDApLFxuICAgICAgICBzQmFySCxcbiAgICAgICAgNSxcbiAgICAgICk7XG4gICAgfVxuXG4gICAgLy8gNS4gQm90dG9tLVJpZ2h0IENvbnRyb2wgSGludCAoaGlkZGVuIG9uIHZlcnkgdGlnaHQgbW9iaWxlIGlmIG92ZXJsYXBwaW5nIENhbG0gUHVsc2UgYnV0dG9uKVxuICAgIGNvbnN0IHNob3dIaW50ID0gIWlzQ29tcGFjdCB8fCB3ID49IDcyMDtcbiAgICB0aGlzLmJvdHRvbUhpbnRCZy5zZXRWaXNpYmxlKHNob3dIaW50ICYmIHRoaXMuc2NyZWVuID09PSAncGxheWluZycpO1xuICAgIHRoaXMuYm90dG9tSGludFRleHQuc2V0VmlzaWJsZShzaG93SGludCAmJiB0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnKTtcbiAgICBpZiAoc2hvd0hpbnQpIHtcbiAgICAgIHRoaXMuYm90dG9tSGludFRleHQuc2V0Rm9udFNpemUoaXNDb21wYWN0ID8gJzExcHgnIDogJzEzcHgnKTtcbiAgICAgIGNvbnN0IGhpbnRXID0gTWF0aC5taW4odyAqIDAuNDQsIHRoaXMuYm90dG9tSGludFRleHQud2lkdGggKyAyNCk7XG4gICAgICBjb25zdCBoaW50SCA9IDMwO1xuICAgICAgY29uc3QgaGludFggPSB3IC0gc2FmZVJpZ2h0IC0gaGludFc7XG4gICAgICBjb25zdCBoaW50WSA9IGggLSBzYWZlQm90dG9tIC0gaGludEg7XG4gICAgICB0aGlzLmJvdHRvbUhpbnRCZy5jbGVhcigpO1xuICAgICAgdGhpcy5ib3R0b21IaW50QmcuZmlsbFN0eWxlKDB4MjgxMDE5LCAwLjc4KTtcbiAgICAgIHRoaXMuYm90dG9tSGludEJnLmZpbGxSb3VuZGVkUmVjdChoaW50WCwgaGludFksIGhpbnRXLCBoaW50SCwgMTApO1xuICAgICAgdGhpcy5ib3R0b21IaW50VGV4dC5zZXRQb3NpdGlvbih3IC0gc2FmZVJpZ2h0IC0gMTIsIGhpbnRZICsgaGludEggLyAyKTtcbiAgICB9XG5cbiAgICBjb25zdCBzaG93SHVkID0gdGhpcy5zY3JlZW4gPT09ICdwbGF5aW5nJztcbiAgICB0aGlzLmh1ZENvbnRhaW5lci5zZXRWaXNpYmxlKHNob3dIdWQpO1xuICB9XG5cbiAgcHJpdmF0ZSBjbGVhck92ZXJsYXkoKTogdm9pZCB7XG4gICAgdGhpcy5vdmVybGF5Q29udGFpbmVyLnJlbW92ZUFsbCh0cnVlKTtcbiAgfVxuXG4gIHByaXZhdGUgc2hvd1RpdGxlT3ZlcmxheSgpOiB2b2lkIHtcbiAgICB0aGlzLmNsZWFyT3ZlcmxheSgpO1xuICAgIGNvbnN0IHsgdywgaCwgaXNDb21wYWN0IH0gPSB0aGlzLmxheW91dDtcblxuICAgIC8vIFN1YnRsZSB3YXJtIHZpZ25ldHRlIHNjcmltIHNvIGxpdmUgYW5pbWF0ZWQgd29ybGQgcmVtYWlucyB2aXNpYmxlIGJlaGluZCBjYXJkXG4gICAgY29uc3Qgc2NyaW0gPSB0aGlzLmFkZC5yZWN0YW5nbGUoMCwgMCwgdywgaCwgMHgxZTBiMTIsIDAuNTQpLnNldE9yaWdpbigwLCAwKTtcblxuICAgIGNvbnN0IGNhcmRXID0gTWF0aC5taW4odyAtIDM2LCBpc0NvbXBhY3QgPyA1NjAgOiA2NTApO1xuICAgIGNvbnN0IGNhcmRIID0gTWF0aC5taW4oaCAtIDMyLCBpc0NvbXBhY3QgPyAzMjAgOiA0NDApO1xuICAgIGNvbnN0IGN4ID0gdyAvIDI7XG4gICAgY29uc3QgY3kgPSBoIC8gMjtcblxuICAgIGNvbnN0IGNhcmRCZyA9IHRoaXMuYWRkLmdyYXBoaWNzKCk7XG4gICAgY2FyZEJnLmZpbGxTdHlsZSgweDJiMTExYywgMC45NCk7XG4gICAgY2FyZEJnLmZpbGxSb3VuZGVkUmVjdChjeCAtIGNhcmRXIC8gMiwgY3kgLSBjYXJkSCAvIDIsIGNhcmRXLCBjYXJkSCwgMjQpO1xuICAgIGNhcmRCZy5saW5lU3R5bGUoMy41LCAweGZkYmE3NCwgMC44NSk7XG4gICAgY2FyZEJnLnN0cm9rZVJvdW5kZWRSZWN0KGN4IC0gY2FyZFcgLyAyLCBjeSAtIGNhcmRIIC8gMiwgY2FyZFcsIGNhcmRILCAyNCk7XG5cbiAgICBjb25zdCB0aXRsZSA9IHRoaXMuYWRkXG4gICAgICAudGV4dChjeCwgY3kgLSBjYXJkSCAqIDAuMzQsICdQT0xMRU4gUEVBQ0VLRUVQRVInLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdMaWxpdGFPbmUsIHNhbnMtc2VyaWYnLFxuICAgICAgICBmb250U2l6ZTogaXNDb21wYWN0ID8gJzMycHgnIDogJzQ2cHgnLFxuICAgICAgICBjb2xvcjogJyNmZmZiZWInLFxuICAgICAgICBzdHJva2U6ICcjNTgxYzJiJyxcbiAgICAgICAgc3Ryb2tlVGhpY2tuZXNzOiA3LFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41LCAwLjUpO1xuXG4gICAgY29uc3Qgc3VidGl0bGUgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoXG4gICAgICAgIGN4LFxuICAgICAgICBjeSAtIGNhcmRIICogMC4yLFxuICAgICAgICAnQ2FsbSBvdmVyemVhbG91cyBNYXN0IENlbGxzIGJ5IHJvdXRpbmcgaGFybWxlc3MgcHJvdGVpbnMgdG8gVG9sZXJhbmNlIScsXG4gICAgICAgIHtcbiAgICAgICAgICBmb250RmFtaWx5OiAnVmFyZWxhUm91bmQsIHNhbnMtc2VyaWYnLFxuICAgICAgICAgIGZvbnRTaXplOiBpc0NvbXBhY3QgPyAnMTNweCcgOiAnMTZweCcsXG4gICAgICAgICAgY29sb3I6ICcjZmRlNjhhJyxcbiAgICAgICAgICBhbGlnbjogJ2NlbnRlcicsXG4gICAgICAgICAgd29yZFdyYXA6IHsgd2lkdGg6IGNhcmRXIC0gNDggfSxcbiAgICAgICAgfSxcbiAgICAgIClcbiAgICAgIC5zZXRPcmlnaW4oMC41LCAwLjUpO1xuXG4gICAgLy8gVmlzdWFsIHNvcnRpbmcgbGVnZW5kIHJvdyAoSGFybWxlc3MgdnMgVGhyZWF0KVxuICAgIGNvbnN0IGxlZ2VuZFkgPSBjeSAtIGNhcmRIICogMC4wMTtcbiAgICBjb25zdCBib3hXID0gY2FyZFcgKiAwLjQzO1xuICAgIGNvbnN0IGJveEggPSBpc0NvbXBhY3QgPyA4NiA6IDExMjtcbiAgICBjb25zdCBsZWZ0Qm94WCA9IGN4IC0gY2FyZFcgKiAwLjI0O1xuICAgIGNvbnN0IHJpZ2h0Qm94WCA9IGN4ICsgY2FyZFcgKiAwLjI0O1xuXG4gICAgY29uc3QgbGVnZW5kR2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKTtcbiAgICAvLyBMZWZ0IGJveDogVG9sZXJhbmNlIChIYXJtbGVzcylcbiAgICBsZWdlbmRHZnguZmlsbFN0eWxlKDB4MDY0ZTNiLCAwLjcyKTtcbiAgICBsZWdlbmRHZnguZmlsbFJvdW5kZWRSZWN0KGxlZnRCb3hYIC0gYm94VyAvIDIsIGxlZ2VuZFkgLSBib3hIIC8gMiwgYm94VywgYm94SCwgMTYpO1xuICAgIGxlZ2VuZEdmeC5saW5lU3R5bGUoMiwgMHgzNGQzOTksIDAuOCk7XG4gICAgbGVnZW5kR2Z4LnN0cm9rZVJvdW5kZWRSZWN0KGxlZnRCb3hYIC0gYm94VyAvIDIsIGxlZ2VuZFkgLSBib3hIIC8gMiwgYm94VywgYm94SCwgMTYpO1xuXG4gICAgLy8gUmlnaHQgYm94OiBRdWFyYW50aW5lIChUaHJlYXRzKVxuICAgIGxlZ2VuZEdmeC5maWxsU3R5bGUoMHgxZTFiNGIsIDAuNzgpO1xuICAgIGxlZ2VuZEdmeC5maWxsUm91bmRlZFJlY3QocmlnaHRCb3hYIC0gYm94VyAvIDIsIGxlZ2VuZFkgLSBib3hIIC8gMiwgYm94VywgYm94SCwgMTYpO1xuICAgIGxlZ2VuZEdmeC5saW5lU3R5bGUoMiwgMHg4MThjZjgsIDAuOCk7XG4gICAgbGVnZW5kR2Z4LnN0cm9rZVJvdW5kZWRSZWN0KHJpZ2h0Qm94WCAtIGJveFcgLyAyLCBsZWdlbmRZIC0gYm94SCAvIDIsIGJveFcsIGJveEgsIDE2KTtcblxuICAgIGNvbnN0IHRvbEhlYWRlciA9IHRoaXMuYWRkXG4gICAgICAudGV4dChsZWZ0Qm94WCwgbGVnZW5kWSAtIGJveEggKiAwLjMsICdUT1A6IFRPTEVSQU5DRScsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ0xpbGl0YU9uZSwgc2Fucy1zZXJpZicsXG4gICAgICAgIGZvbnRTaXplOiBpc0NvbXBhY3QgPyAnMTRweCcgOiAnMTdweCcsXG4gICAgICAgIGNvbG9yOiAnIzZlZTdiNycsXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUsIDAuNSk7XG5cbiAgICBjb25zdCBxdWFySGVhZGVyID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KHJpZ2h0Qm94WCwgbGVnZW5kWSAtIGJveEggKiAwLjMsICdCT1RUT006IFFVQVJBTlRJTkUnLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdMaWxpdGFPbmUsIHNhbnMtc2VyaWYnLFxuICAgICAgICBmb250U2l6ZTogaXNDb21wYWN0ID8gJzE0cHgnIDogJzE3cHgnLFxuICAgICAgICBjb2xvcjogJyNhNWI0ZmMnLFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41LCAwLjUpO1xuXG4gICAgY29uc3QgaWNvblNpemUgPSBpc0NvbXBhY3QgPyAzNCA6IDQ0O1xuICAgIGNvbnN0IGljb25ZID0gbGVnZW5kWSArIGJveEggKiAwLjEyO1xuICAgIGNvbnN0IHBvbGxlbkljb24gPSB0aGlzLmFkZFxuICAgICAgLmltYWdlKGxlZnRCb3hYIC0gYm94VyAqIDAuMjcsIGljb25ZLCAncG9sbGVuJylcbiAgICAgIC5zZXREaXNwbGF5U2l6ZShpY29uU2l6ZSwgaWNvblNpemUpO1xuICAgIGNvbnN0IHBlYW51dEljb24gPSB0aGlzLmFkZFxuICAgICAgLmltYWdlKGxlZnRCb3hYLCBpY29uWSwgJ3BlYW51dCcpXG4gICAgICAuc2V0RGlzcGxheVNpemUoaWNvblNpemUgKiAwLjgyLCBpY29uU2l6ZSk7XG4gICAgY29uc3QgZGFuZGVySWNvbiA9IHRoaXMuYWRkXG4gICAgICAuaW1hZ2UobGVmdEJveFggKyBib3hXICogMC4yNywgaWNvblksICdkYW5kZXInKVxuICAgICAgLnNldERpc3BsYXlTaXplKGljb25TaXplLCBpY29uU2l6ZSk7XG5cbiAgICBjb25zdCBwYXRoSWNvbiA9IHRoaXMuYWRkXG4gICAgICAuaW1hZ2UocmlnaHRCb3hYIC0gYm94VyAqIDAuMiwgaWNvblksICdwYXRob2dlbicpXG4gICAgICAuc2V0RGlzcGxheVNpemUoaWNvblNpemUgKiAxLjE1LCBpY29uU2l6ZSAqIDAuOSk7XG4gICAgY29uc3QgaGVsbUljb24gPSB0aGlzLmFkZFxuICAgICAgLmltYWdlKHJpZ2h0Qm94WCArIGJveFcgKiAwLjIsIGljb25ZLCAnaGVsbWludGgnKVxuICAgICAgLnNldERpc3BsYXlTaXplKGljb25TaXplICogMS4zNSwgaWNvblNpemUgKiAwLjcyKTtcblxuICAgIGNvbnN0IGJlc3RMYWJlbCA9IHRoaXMuYWRkXG4gICAgICAudGV4dChcbiAgICAgICAgY3gsXG4gICAgICAgIGN5ICsgY2FyZEggKiAwLjIxLFxuICAgICAgICB0aGlzLnJlY29yZC5iZXN0U2NvcmUgPiAwXG4gICAgICAgICAgPyBgQmVzdCBTY29yZTogJHt0aGlzLnJlY29yZC5iZXN0U2NvcmUudG9Mb2NhbGVTdHJpbmcoKX0gIFx1MjAyMiAgRmlsbCBNaWNyby1FeHBvc3VyZSB0byBDYWxtIElnRSFgXG4gICAgICAgICAgOiAnUm91dGUgSGFybWxlc3MgUHJvdGVpbnMgdG8gZmlsbCBNaWNyby1FeHBvc3VyZSAmIHByZXZlbnQgSGlzdGFtaW5lIEdyZW5hZGVzIScsXG4gICAgICAgIHtcbiAgICAgICAgICBmb250RmFtaWx5OiAnVmFyZWxhUm91bmQsIHNhbnMtc2VyaWYnLFxuICAgICAgICAgIGZvbnRTaXplOiBpc0NvbXBhY3QgPyAnMTJweCcgOiAnMTRweCcsXG4gICAgICAgICAgY29sb3I6ICcjZmVkN2FhJyxcbiAgICAgICAgICBhbGlnbjogJ2NlbnRlcicsXG4gICAgICAgICAgd29yZFdyYXA6IHsgd2lkdGg6IGNhcmRXIC0gNDQgfSxcbiAgICAgICAgfSxcbiAgICAgIClcbiAgICAgIC5zZXRPcmlnaW4oMC41LCAwLjUpO1xuXG4gICAgLy8gUHJpbWFyeSBTdGFydCBDVEEgYnV0dG9uXG4gICAgY29uc3QgYnRuVyA9IGlzQ29tcGFjdCA/IDIwMCA6IDI0MDtcbiAgICBjb25zdCBidG5IID0gaXNDb21wYWN0ID8gNDggOiA1NjtcbiAgICBjb25zdCBidG5ZID0gY3kgKyBjYXJkSCAqIDAuMzY7XG5cbiAgICBjb25zdCBidG5CZyA9IHRoaXMuYWRkLmdyYXBoaWNzKCk7XG4gICAgYnRuQmcuZmlsbFN0eWxlKDB4MTBiOTgxLCAxKTtcbiAgICBidG5CZy5maWxsUm91bmRlZFJlY3QoY3ggLSBidG5XIC8gMiwgYnRuWSAtIGJ0bkggLyAyLCBidG5XLCBidG5ILCAyOCk7XG4gICAgYnRuQmcubGluZVN0eWxlKDMsIDB4YTdmM2QwLCAxKTtcbiAgICBidG5CZy5zdHJva2VSb3VuZGVkUmVjdChjeCAtIGJ0blcgLyAyLCBidG5ZIC0gYnRuSCAvIDIsIGJ0blcsIGJ0bkgsIDI4KTtcblxuICAgIGNvbnN0IGJ0blRleHQgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoY3gsIGJ0blksICdTVEFSVCBTSElGVCcsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ0xpbGl0YU9uZSwgc2Fucy1zZXJpZicsXG4gICAgICAgIGZvbnRTaXplOiBpc0NvbXBhY3QgPyAnMjJweCcgOiAnMjZweCcsXG4gICAgICAgIGNvbG9yOiAnI2ZmZmZmZicsXG4gICAgICAgIHN0cm9rZTogJyMwNjRlM2InLFxuICAgICAgICBzdHJva2VUaGlja25lc3M6IDQsXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUsIDAuNSk7XG5cbiAgICBjb25zdCBidG5ab25lID0gdGhpcy5hZGRcbiAgICAgIC56b25lKGN4LCBidG5ZLCBidG5XLCBidG5IKVxuICAgICAgLnNldE9yaWdpbigwLjUsIDAuNSlcbiAgICAgIC5zZXRJbnRlcmFjdGl2ZSh7IHVzZUhhbmRDdXJzb3I6IHRydWUgfSk7XG4gICAgYnRuWm9uZS5vbigncG9pbnRlcmRvd24nLCAoKSA9PiB7XG4gICAgICBnYW1lQXVkaW8udW5sb2NrQW5kUGxheUJnbSgpO1xuICAgICAgdGhpcy5zdGFydE5ld1J1bigpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5vdmVybGF5Q29udGFpbmVyLmFkZChbXG4gICAgICBzY3JpbSxcbiAgICAgIGNhcmRCZyxcbiAgICAgIHRpdGxlLFxuICAgICAgc3VidGl0bGUsXG4gICAgICBsZWdlbmRHZngsXG4gICAgICB0b2xIZWFkZXIsXG4gICAgICBxdWFySGVhZGVyLFxuICAgICAgcG9sbGVuSWNvbixcbiAgICAgIHBlYW51dEljb24sXG4gICAgICBkYW5kZXJJY29uLFxuICAgICAgcGF0aEljb24sXG4gICAgICBoZWxtSWNvbixcbiAgICAgIGJlc3RMYWJlbCxcbiAgICAgIGJ0bkJnLFxuICAgICAgYnRuVGV4dCxcbiAgICAgIGJ0blpvbmUsXG4gICAgXSk7XG4gIH1cblxuICBwcml2YXRlIHNob3dWaWN0b3J5T3ZlcmxheSgpOiB2b2lkIHtcbiAgICB0aGlzLmNsZWFyT3ZlcmxheSgpO1xuICAgIGNvbnN0IHsgdywgaCwgaXNDb21wYWN0IH0gPSB0aGlzLmxheW91dDtcbiAgICBjb25zdCBzY3JpbSA9IHRoaXMuYWRkLnJlY3RhbmdsZSgwLCAwLCB3LCBoLCAweDBiMjYxZCwgMC42Mikuc2V0T3JpZ2luKDAsIDApO1xuXG4gICAgY29uc3QgY2FyZFcgPSBNYXRoLm1pbih3IC0gMzYsIGlzQ29tcGFjdCA/IDQ4MCA6IDU0MCk7XG4gICAgY29uc3QgY2FyZEggPSBNYXRoLm1pbihoIC0gMzIsIGlzQ29tcGFjdCA/IDI5MCA6IDM2MCk7XG4gICAgY29uc3QgY3ggPSB3IC8gMjtcbiAgICBjb25zdCBjeSA9IGggLyAyO1xuXG4gICAgY29uc3QgY2FyZEJnID0gdGhpcy5hZGQuZ3JhcGhpY3MoKTtcbiAgICBjYXJkQmcuZmlsbFN0eWxlKDB4MTIyYjIzLCAwLjk1KTtcbiAgICBjYXJkQmcuZmlsbFJvdW5kZWRSZWN0KGN4IC0gY2FyZFcgLyAyLCBjeSAtIGNhcmRIIC8gMiwgY2FyZFcsIGNhcmRILCAyNCk7XG4gICAgY2FyZEJnLmxpbmVTdHlsZSgzLjUsIDB4NmVlN2I3LCAwLjkpO1xuICAgIGNhcmRCZy5zdHJva2VSb3VuZGVkUmVjdChjeCAtIGNhcmRXIC8gMiwgY3kgLSBjYXJkSCAvIDIsIGNhcmRXLCBjYXJkSCwgMjQpO1xuXG4gICAgY29uc3QgbWFzdEljb24gPSB0aGlzLmFkZFxuICAgICAgLmltYWdlKGN4LCBjeSAtIGNhcmRIICogMC4zNCwgJ21hc3RfY2VsbF9jYWxtJylcbiAgICAgIC5zZXREaXNwbGF5U2l6ZShpc0NvbXBhY3QgPyA1NiA6IDcyLCBpc0NvbXBhY3QgPyA1NiA6IDcyKTtcblxuICAgIGNvbnN0IHRpdGxlID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KGN4LCBjeSAtIGNhcmRIICogMC4xNCwgJ1NISUZUIENPTVBMRVRFIScsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ0xpbGl0YU9uZSwgc2Fucy1zZXJpZicsXG4gICAgICAgIGZvbnRTaXplOiBpc0NvbXBhY3QgPyAnMzBweCcgOiAnMzhweCcsXG4gICAgICAgIGNvbG9yOiAnI2E3ZjNkMCcsXG4gICAgICAgIHN0cm9rZTogJyMwNjRlM2InLFxuICAgICAgICBzdHJva2VUaGlja25lc3M6IDYsXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUsIDAuNSk7XG5cbiAgICBjb25zdCB0b3RhbCA9IE1hdGgubWF4KDEsIHRoaXMuc29ydGVkQ29ycmVjdCArIHRoaXMuc29ydGVkV3JvbmcpO1xuICAgIGNvbnN0IGFjYyA9IE1hdGgucm91bmQoKHRoaXMuc29ydGVkQ29ycmVjdCAvIHRvdGFsKSAqIDEwMCk7XG4gICAgY29uc3Qgc3RhdHMgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoXG4gICAgICAgIGN4LFxuICAgICAgICBjeSArIGNhcmRIICogMC4wNixcbiAgICAgICAgYFNjb3JlOiAke3RoaXMuc2NvcmUudG9Mb2NhbGVTdHJpbmcoKX0gICBcdTIwMjIgICBCZXN0OiAke01hdGgubWF4KHRoaXMucmVjb3JkLmJlc3RTY29yZSwgdGhpcy5zY29yZSkudG9Mb2NhbGVTdHJpbmcoKX1cXG5BY2N1cmFjeTogJHthY2N9JSAgIFx1MjAyMiAgIFRvbGVyYW5jZSBMdi4ke3RoaXMudG9sZXJhbmNlTGV2ZWx9YCxcbiAgICAgICAge1xuICAgICAgICAgIGZvbnRGYW1pbHk6ICdWYXJlbGFSb3VuZCwgc2Fucy1zZXJpZicsXG4gICAgICAgICAgZm9udFNpemU6IGlzQ29tcGFjdCA/ICcxNHB4JyA6ICcxNnB4JyxcbiAgICAgICAgICBjb2xvcjogJyNlY2ZkZjUnLFxuICAgICAgICAgIGFsaWduOiAnY2VudGVyJyxcbiAgICAgICAgICBsaW5lU3BhY2luZzogNixcbiAgICAgICAgfSxcbiAgICAgIClcbiAgICAgIC5zZXRPcmlnaW4oMC41LCAwLjUpO1xuXG4gICAgY29uc3QgYnRuVyA9IGlzQ29tcGFjdCA/IDE3MCA6IDE5NjtcbiAgICBjb25zdCBidG5IID0gaXNDb21wYWN0ID8gNDYgOiA1MjtcbiAgICBjb25zdCBidG5ZID0gY3kgKyBjYXJkSCAqIDAuMzI7XG5cbiAgICAvLyBMZWZ0IGJ1dHRvbjogRW5kbGVzcyBTaGlmdFxuICAgIGNvbnN0IGVuZFggPSBjeCAtIGJ0blcgKiAwLjU2O1xuICAgIGNvbnN0IGVuZEJnID0gdGhpcy5hZGQuZ3JhcGhpY3MoKTtcbiAgICBlbmRCZy5maWxsU3R5bGUoMHgxMGI5ODEsIDEpO1xuICAgIGVuZEJnLmZpbGxSb3VuZGVkUmVjdChlbmRYIC0gYnRuVyAvIDIsIGJ0blkgLSBidG5IIC8gMiwgYnRuVywgYnRuSCwgMjYpO1xuICAgIGVuZEJnLmxpbmVTdHlsZSgyLjUsIDB4YTdmM2QwLCAxKTtcbiAgICBlbmRCZy5zdHJva2VSb3VuZGVkUmVjdChlbmRYIC0gYnRuVyAvIDIsIGJ0blkgLSBidG5IIC8gMiwgYnRuVywgYnRuSCwgMjYpO1xuICAgIGNvbnN0IGVuZFR4dCA9IHRoaXMuYWRkXG4gICAgICAudGV4dChlbmRYLCBidG5ZLCAnRU5ETEVTUyBTSElGVCcsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ0xpbGl0YU9uZSwgc2Fucy1zZXJpZicsXG4gICAgICAgIGZvbnRTaXplOiBpc0NvbXBhY3QgPyAnMTZweCcgOiAnMTlweCcsXG4gICAgICAgIGNvbG9yOiAnI2ZmZmZmZicsXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUsIDAuNSk7XG4gICAgY29uc3QgZW5kWm9uZSA9IHRoaXMuYWRkXG4gICAgICAuem9uZShlbmRYLCBidG5ZLCBidG5XLCBidG5IKVxuICAgICAgLnNldE9yaWdpbigwLjUsIDAuNSlcbiAgICAgIC5zZXRJbnRlcmFjdGl2ZSh7IHVzZUhhbmRDdXJzb3I6IHRydWUgfSk7XG4gICAgZW5kWm9uZS5vbigncG9pbnRlcmRvd24nLCAoKSA9PiB7XG4gICAgICBnYW1lQXVkaW8udW5sb2NrQW5kUGxheUJnbSgpO1xuICAgICAgdGhpcy5jb250aW51ZUVuZGxlc3MoKTtcbiAgICB9KTtcblxuICAgIC8vIFJpZ2h0IGJ1dHRvbjogUGxheSBBZ2FpblxuICAgIGNvbnN0IHJlcFggPSBjeCArIGJ0blcgKiAwLjU2O1xuICAgIGNvbnN0IHJlcEJnID0gdGhpcy5hZGQuZ3JhcGhpY3MoKTtcbiAgICByZXBCZy5maWxsU3R5bGUoMHgzMzQxNTUsIDEpO1xuICAgIHJlcEJnLmZpbGxSb3VuZGVkUmVjdChyZXBYIC0gYnRuVyAvIDIsIGJ0blkgLSBidG5IIC8gMiwgYnRuVywgYnRuSCwgMjYpO1xuICAgIHJlcEJnLmxpbmVTdHlsZSgyLjUsIDB4Y2JkNWUxLCAwLjgpO1xuICAgIHJlcEJnLnN0cm9rZVJvdW5kZWRSZWN0KHJlcFggLSBidG5XIC8gMiwgYnRuWSAtIGJ0bkggLyAyLCBidG5XLCBidG5ILCAyNik7XG4gICAgY29uc3QgcmVwVHh0ID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KHJlcFgsIGJ0blksICdQTEFZIEFHQUlOJywge1xuICAgICAgICBmb250RmFtaWx5OiAnTGlsaXRhT25lLCBzYW5zLXNlcmlmJyxcbiAgICAgICAgZm9udFNpemU6IGlzQ29tcGFjdCA/ICcxNnB4JyA6ICcxOXB4JyxcbiAgICAgICAgY29sb3I6ICcjZmZmZmZmJyxcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAuNSwgMC41KTtcbiAgICBjb25zdCByZXBab25lID0gdGhpcy5hZGRcbiAgICAgIC56b25lKHJlcFgsIGJ0blksIGJ0blcsIGJ0bkgpXG4gICAgICAuc2V0T3JpZ2luKDAuNSwgMC41KVxuICAgICAgLnNldEludGVyYWN0aXZlKHsgdXNlSGFuZEN1cnNvcjogdHJ1ZSB9KTtcbiAgICByZXBab25lLm9uKCdwb2ludGVyZG93bicsICgpID0+IHtcbiAgICAgIGdhbWVBdWRpby51bmxvY2tBbmRQbGF5QmdtKCk7XG4gICAgICB0aGlzLnN0YXJ0TmV3UnVuKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLm92ZXJsYXlDb250YWluZXIuYWRkKFtcbiAgICAgIHNjcmltLFxuICAgICAgY2FyZEJnLFxuICAgICAgbWFzdEljb24sXG4gICAgICB0aXRsZSxcbiAgICAgIHN0YXRzLFxuICAgICAgZW5kQmcsXG4gICAgICBlbmRUeHQsXG4gICAgICBlbmRab25lLFxuICAgICAgcmVwQmcsXG4gICAgICByZXBUeHQsXG4gICAgICByZXBab25lLFxuICAgIF0pO1xuICB9XG5cbiAgcHJpdmF0ZSBzaG93R2FtZU92ZXJPdmVybGF5KCk6IHZvaWQge1xuICAgIHRoaXMuY2xlYXJPdmVybGF5KCk7XG4gICAgY29uc3QgeyB3LCBoLCBpc0NvbXBhY3QgfSA9IHRoaXMubGF5b3V0O1xuICAgIGNvbnN0IHNjcmltID0gdGhpcy5hZGQucmVjdGFuZ2xlKDAsIDAsIHcsIGgsIDB4MjYwODEyLCAwLjY4KS5zZXRPcmlnaW4oMCwgMCk7XG5cbiAgICBjb25zdCBjYXJkVyA9IE1hdGgubWluKHcgLSAzNiwgaXNDb21wYWN0ID8gNDYwIDogNTIwKTtcbiAgICBjb25zdCBjYXJkSCA9IE1hdGgubWluKGggLSAzMiwgaXNDb21wYWN0ID8gMjkwIDogMzYwKTtcbiAgICBjb25zdCBjeCA9IHcgLyAyO1xuICAgIGNvbnN0IGN5ID0gaCAvIDI7XG5cbiAgICBjb25zdCBjYXJkQmcgPSB0aGlzLmFkZC5ncmFwaGljcygpO1xuICAgIGNhcmRCZy5maWxsU3R5bGUoMHgyZjEwMWMsIDAuOTYpO1xuICAgIGNhcmRCZy5maWxsUm91bmRlZFJlY3QoY3ggLSBjYXJkVyAvIDIsIGN5IC0gY2FyZEggLyAyLCBjYXJkVywgY2FyZEgsIDI0KTtcbiAgICBjYXJkQmcubGluZVN0eWxlKDMuNSwgMHhmYjcxODUsIDAuOSk7XG4gICAgY2FyZEJnLnN0cm9rZVJvdW5kZWRSZWN0KGN4IC0gY2FyZFcgLyAyLCBjeSAtIGNhcmRIIC8gMiwgY2FyZFcsIGNhcmRILCAyNCk7XG5cbiAgICBjb25zdCBtYXN0SWNvbiA9IHRoaXMuYWRkXG4gICAgICAuaW1hZ2UoY3gsIGN5IC0gY2FyZEggKiAwLjM0LCAnbWFzdF9jZWxsX2FsYXJtJylcbiAgICAgIC5zZXRPcmlnaW4oMC41LCAwLjY4OClcbiAgICAgIC5zZXRTY2FsZSgoaXNDb21wYWN0ID8gNTYgOiA3MCkgLyAyODkpO1xuXG4gICAgY29uc3QgdGl0bGUgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoY3gsIGN5IC0gY2FyZEggKiAwLjEzLCAnQUlSV0FZIFNXT0xMRU4hJywge1xuICAgICAgICBmb250RmFtaWx5OiAnTGlsaXRhT25lLCBzYW5zLXNlcmlmJyxcbiAgICAgICAgZm9udFNpemU6IGlzQ29tcGFjdCA/ICczMHB4JyA6ICczOHB4JyxcbiAgICAgICAgY29sb3I6ICcjZmRhNGFmJyxcbiAgICAgICAgc3Ryb2tlOiAnIzRjMDUxOScsXG4gICAgICAgIHN0cm9rZVRoaWNrbmVzczogNixcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAuNSwgMC41KTtcblxuICAgIGNvbnN0IHRvdGFsID0gTWF0aC5tYXgoMSwgdGhpcy5zb3J0ZWRDb3JyZWN0ICsgdGhpcy5zb3J0ZWRXcm9uZyk7XG4gICAgY29uc3QgYWNjID0gTWF0aC5yb3VuZCgodGhpcy5zb3J0ZWRDb3JyZWN0IC8gdG90YWwpICogMTAwKTtcbiAgICBjb25zdCBzdGF0cyA9IHRoaXMuYWRkXG4gICAgICAudGV4dChcbiAgICAgICAgY3gsXG4gICAgICAgIGN5ICsgY2FyZEggKiAwLjA2LFxuICAgICAgICBgU2NvcmU6ICR7dGhpcy5zY29yZS50b0xvY2FsZVN0cmluZygpfSAgIFx1MjAyMiAgIEJlc3Q6ICR7TWF0aC5tYXgodGhpcy5yZWNvcmQuYmVzdFNjb3JlLCB0aGlzLnNjb3JlKS50b0xvY2FsZVN0cmluZygpfVxcblJlYWNoZWQgV2F2ZSAke3RoaXMud2F2ZX0gICBcdTIwMjIgICBBY2N1cmFjeTogJHthY2N9JSAgIFx1MjAyMiAgIFRvbGVyYW5jZSBMdi4ke3RoaXMudG9sZXJhbmNlTGV2ZWx9YCxcbiAgICAgICAge1xuICAgICAgICAgIGZvbnRGYW1pbHk6ICdWYXJlbGFSb3VuZCwgc2Fucy1zZXJpZicsXG4gICAgICAgICAgZm9udFNpemU6IGlzQ29tcGFjdCA/ICcxM3B4JyA6ICcxNnB4JyxcbiAgICAgICAgICBjb2xvcjogJyNmZmU0ZTYnLFxuICAgICAgICAgIGFsaWduOiAnY2VudGVyJyxcbiAgICAgICAgICBsaW5lU3BhY2luZzogNixcbiAgICAgICAgfSxcbiAgICAgIClcbiAgICAgIC5zZXRPcmlnaW4oMC41LCAwLjUpO1xuXG4gICAgY29uc3QgYnRuVyA9IGlzQ29tcGFjdCA/IDIwMCA6IDIzMDtcbiAgICBjb25zdCBidG5IID0gaXNDb21wYWN0ID8gNDggOiA1NDtcbiAgICBjb25zdCBidG5ZID0gY3kgKyBjYXJkSCAqIDAuMzM7XG5cbiAgICBjb25zdCBidG5CZyA9IHRoaXMuYWRkLmdyYXBoaWNzKCk7XG4gICAgYnRuQmcuZmlsbFN0eWxlKDB4ZjQzZjVlLCAxKTtcbiAgICBidG5CZy5maWxsUm91bmRlZFJlY3QoY3ggLSBidG5XIC8gMiwgYnRuWSAtIGJ0bkggLyAyLCBidG5XLCBidG5ILCAyNyk7XG4gICAgYnRuQmcubGluZVN0eWxlKDMsIDB4ZmVjZGQzLCAxKTtcbiAgICBidG5CZy5zdHJva2VSb3VuZGVkUmVjdChjeCAtIGJ0blcgLyAyLCBidG5ZIC0gYnRuSCAvIDIsIGJ0blcsIGJ0bkgsIDI3KTtcblxuICAgIGNvbnN0IGJ0blR4dCA9IHRoaXMuYWRkXG4gICAgICAudGV4dChjeCwgYnRuWSwgJ1JFU1RBUlQgU0hJRlQnLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdMaWxpdGFPbmUsIHNhbnMtc2VyaWYnLFxuICAgICAgICBmb250U2l6ZTogaXNDb21wYWN0ID8gJzIwcHgnIDogJzI0cHgnLFxuICAgICAgICBjb2xvcjogJyNmZmZmZmYnLFxuICAgICAgICBzdHJva2U6ICcjNGMwNTE5JyxcbiAgICAgICAgc3Ryb2tlVGhpY2tuZXNzOiA0LFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41LCAwLjUpO1xuXG4gICAgY29uc3QgYnRuWm9uZSA9IHRoaXMuYWRkXG4gICAgICAuem9uZShjeCwgYnRuWSwgYnRuVywgYnRuSClcbiAgICAgIC5zZXRPcmlnaW4oMC41LCAwLjUpXG4gICAgICAuc2V0SW50ZXJhY3RpdmUoeyB1c2VIYW5kQ3Vyc29yOiB0cnVlIH0pO1xuICAgIGJ0blpvbmUub24oJ3BvaW50ZXJkb3duJywgKCkgPT4ge1xuICAgICAgZ2FtZUF1ZGlvLnVubG9ja0FuZFBsYXlCZ20oKTtcbiAgICAgIHRoaXMuc3RhcnROZXdSdW4oKTtcbiAgICB9KTtcblxuICAgIHRoaXMub3ZlcmxheUNvbnRhaW5lci5hZGQoW3NjcmltLCBjYXJkQmcsIG1hc3RJY29uLCB0aXRsZSwgc3RhdHMsIGJ0bkJnLCBidG5UeHQsIGJ0blpvbmVdKTtcbiAgfVxuXG4gIHB1YmxpYyBzdGFydE5ld1J1bigpOiB2b2lkIHtcbiAgICB0aGlzLmNsZWFyUGFydGljbGVzKCk7XG4gICAgdGhpcy5jbGVhck92ZXJsYXkoKTtcbiAgICB0aGlzLnNjcmVlbiA9ICdwbGF5aW5nJztcbiAgICB0aGlzLnBhdXNlZCA9IGZhbHNlO1xuICAgIHRoaXMuc2NvcmUgPSAwO1xuICAgIHRoaXMucGF0aWVuY2UgPSB0aGlzLm1heFBhdGllbmNlO1xuICAgIHRoaXMud2F2ZSA9IDE7XG4gICAgdGhpcy53YXZlUHJvZ3Jlc3MgPSAwO1xuICAgIHRoaXMuc3RyZWFrID0gMDtcbiAgICB0aGlzLmRlc2Vuc2l0aXphdGlvbiA9IDA7XG4gICAgdGhpcy50b2xlcmFuY2VMZXZlbCA9IDE7XG4gICAgdGhpcy5tYXN0U2Vuc2l0aXZpdHkgPSA0ODtcbiAgICB0aGlzLmdhdGVMYW5lID0gJ3RvbGVyYW5jZSc7XG4gICAgdGhpcy5zb3J0ZWRDb3JyZWN0ID0gMDtcbiAgICB0aGlzLnNvcnRlZFdyb25nID0gMDtcbiAgICB0aGlzLmNhbG1XYXZlU2xvd1RpbWVyID0gMDtcbiAgICB0aGlzLnN3ZWxsUHVsc2UgPSAwO1xuICAgIHRoaXMuc3Bhd25UaW1lck1zID0gNDUwO1xuICAgIHRoaXMuZW5kbGVzc01vZGUgPSBmYWxzZTtcbiAgICB0aGlzLm1hc3RBbGVydEZsYXNoVGltZXIgPSAwO1xuICAgIHRoaXMubWFzdENhbG1GbGFzaFRpbWVyID0gMDtcblxuICAgIHRoaXMuYW5ub3VuY2VXYXZlKDEpO1xuICAgIHRoaXMuZHJhd0NoYW5uZWxBbmRMYW5lcygpO1xuICAgIHRoaXMuZHJhd0xhbmVCYWRnZXMoKTtcbiAgICB0aGlzLmRyYXdIdWRQYW5lbHMoKTtcbiAgICB0aGlzLmRyYXdDYWxtUHVsc2VCdXR0b24oKTtcbiAgfVxuXG4gIHByaXZhdGUgY29udGludWVFbmRsZXNzKCk6IHZvaWQge1xuICAgIHRoaXMuY2xlYXJPdmVybGF5KCk7XG4gICAgdGhpcy5lbmRsZXNzTW9kZSA9IHRydWU7XG4gICAgdGhpcy5zY3JlZW4gPSAncGxheWluZyc7XG4gICAgdGhpcy53YXZlICs9IDE7XG4gICAgdGhpcy53YXZlUHJvZ3Jlc3MgPSAwO1xuICAgIHRoaXMucGF0aWVuY2UgPSBNYXRoLm1pbih0aGlzLm1heFBhdGllbmNlLCB0aGlzLnBhdGllbmNlICsgMjUpO1xuICAgIHRoaXMuc3Bhd25UaW1lck1zID0gNjAwO1xuICAgIHRoaXMuYW5ub3VuY2VXYXZlKHRoaXMud2F2ZSk7XG4gICAgdGhpcy5kcmF3SHVkUGFuZWxzKCk7XG4gICAgdGhpcy5kcmF3Q2FsbVB1bHNlQnV0dG9uKCk7XG4gIH1cblxuICBwcml2YXRlIGFubm91bmNlV2F2ZSh3YXZlTnVtOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBjZmcgPSBnZXRXYXZlQ29uZmlnKHdhdmVOdW0pO1xuICAgIHRoaXMud2F2ZUFubm91bmNlVGl0bGUuc2V0VGV4dChgV0FWRSAke3dhdmVOdW19IFx1MjAyMiAke2NmZy50aXRsZS50b1VwcGVyQ2FzZSgpfWApO1xuICAgIHRoaXMud2F2ZUFubm91bmNlU3ViLnNldFRleHQoY2ZnLnN1YnRpdGxlKTtcbiAgICBjb25zdCBidyA9IE1hdGgubWF4KDMwMCwgdGhpcy53YXZlQW5ub3VuY2VUaXRsZS53aWR0aCArIDUyKTtcbiAgICBjb25zdCBiaCA9IDc0O1xuICAgIHRoaXMud2F2ZUFubm91bmNlQmcuY2xlYXIoKTtcbiAgICB0aGlzLndhdmVBbm5vdW5jZUJnLmZpbGxTdHlsZSgweDI4MTAxOSwgMC45KTtcbiAgICB0aGlzLndhdmVBbm5vdW5jZUJnLmZpbGxSb3VuZGVkUmVjdCgtYncgLyAyLCAtYmggLyAyLCBidywgYmgsIDE4KTtcbiAgICB0aGlzLndhdmVBbm5vdW5jZUJnLmxpbmVTdHlsZSgzLCAweGZkZTY4YSwgMC44NSk7XG4gICAgdGhpcy53YXZlQW5ub3VuY2VCZy5zdHJva2VSb3VuZGVkUmVjdCgtYncgLyAyLCAtYmggLyAyLCBidywgYmgsIDE4KTtcbiAgICB0aGlzLndhdmVBbm5vdW5jZUNvbnRhaW5lci5zZXRBbHBoYSgxKTtcbiAgICB0aGlzLndhdmVCYW5uZXJUaW1lciA9IDIuNDtcbiAgfVxuXG4gIHB1YmxpYyBzZXRHYXRlKGxhbmU6IExhbmVDaG9pY2UpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5nYXRlTGFuZSA9PT0gbGFuZSkgcmV0dXJuO1xuICAgIHRoaXMuZ2F0ZUxhbmUgPSBsYW5lO1xuICAgIGdhbWVBdWRpby5wbGF5R2F0ZVN3aXRjaChsYW5lID09PSAndG9sZXJhbmNlJyk7XG4gICAgaWYgKHR5cGVvZiBuYXZpZ2F0b3IgIT09ICd1bmRlZmluZWQnICYmIG5hdmlnYXRvci52aWJyYXRlKSB7XG4gICAgICBuYXZpZ2F0b3IudmlicmF0ZSgxMCk7XG4gICAgfVxuICAgIHRoaXMuZHJhd0NoYW5uZWxBbmRMYW5lcygpO1xuICAgIHRoaXMuZHJhd0xhbmVCYWRnZXMoKTtcbiAgfVxuXG4gIHByaXZhdGUgdG9nZ2xlR2F0ZSgpOiB2b2lkIHtcbiAgICB0aGlzLnNldEdhdGUodGhpcy5nYXRlTGFuZSA9PT0gJ3RvbGVyYW5jZScgPyAncXVhcmFudGluZScgOiAndG9sZXJhbmNlJyk7XG4gIH1cblxuICBwdWJsaWMgdHJpZ2dlckNhbG1QdWxzZSgpOiBib29sZWFuIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLmRlc2Vuc2l0aXphdGlvbiA8IDEwMCkgcmV0dXJuIGZhbHNlO1xuXG4gICAgdGhpcy5kZXNlbnNpdGl6YXRpb24gPSBNYXRoLm1heCgwLCB0aGlzLmRlc2Vuc2l0aXphdGlvbiAtIDEwMCk7XG4gICAgdGhpcy50b2xlcmFuY2VMZXZlbCArPSAxO1xuICAgIHRoaXMubWFzdFNlbnNpdGl2aXR5ID0gTWF0aC5tYXgoMTIsIHRoaXMubWFzdFNlbnNpdGl2aXR5IC0gNDgpO1xuICAgIHRoaXMucGF0aWVuY2UgPSBNYXRoLm1pbih0aGlzLm1heFBhdGllbmNlLCB0aGlzLnBhdGllbmNlICsgMTQpO1xuICAgIHRoaXMuY2FsbVdhdmVTbG93VGltZXIgPSA0LjI7XG4gICAgdGhpcy5tYXN0Q2FsbUZsYXNoVGltZXIgPSAyLjY7XG5cbiAgICBjb25zdCBib251cyA9IDI1MCAqIHRoaXMudG9sZXJhbmNlTGV2ZWw7XG4gICAgdGhpcy5zY29yZSArPSBib251cztcbiAgICB0aGlzLnN5bmNCZXN0UmVjb3JkKCk7XG5cbiAgICBnYW1lQXVkaW8ucGxheURlc2Vuc2l0aXplV2F2ZSgpO1xuICAgIGlmICh0eXBlb2YgbmF2aWdhdG9yICE9PSAndW5kZWZpbmVkJyAmJiBuYXZpZ2F0b3IudmlicmF0ZSkge1xuICAgICAgbmF2aWdhdG9yLnZpYnJhdGUoWzE1LCA0MCwgMjBdKTtcbiAgICB9XG5cbiAgICAvLyBFeHBhbmRpbmcgYm90YW5pY2FsLWVtZXJhbGQgY2FsbSB3YXZlIHJpbmdcbiAgICBjb25zdCByaW5nID0gdGhpcy5hZGRcbiAgICAgIC5jaXJjbGUodGhpcy5sYXlvdXQubWFzdFgsIHRoaXMubGF5b3V0LmNoYW5uZWxZLCAzNilcbiAgICAgIC5zZXRTdHJva2VTdHlsZSg2LCAweDZlZTdiNywgMC45NSlcbiAgICAgIC5zZXRGaWxsU3R5bGUoMHgzNGQzOTksIDAuMTYpXG4gICAgICAuc2V0RGVwdGgoMTYpO1xuICAgIHRoaXMuY2FsbVJpbmdzLnB1c2goe1xuICAgICAgcmluZyxcbiAgICAgIGxpZmU6IDAsXG4gICAgICBtYXhMaWZlOiAwLjk1LFxuICAgICAgbWF4UmFkaXVzOiBNYXRoLm1heCh0aGlzLmxheW91dC53LCB0aGlzLmxheW91dC5oKSAqIDAuNjUsXG4gICAgfSk7XG5cbiAgICB0aGlzLnNwYXduU3BhcmtsZUJ1cnN0KHRoaXMubGF5b3V0Lm1hc3RYLCB0aGlzLmxheW91dC5jaGFubmVsWSwgMHg2ZWU3YjcsIDE2KTtcbiAgICB0aGlzLnNwYXduRmxvYXRpbmdCYW5uZXIoXG4gICAgICB0aGlzLmxheW91dC5tYXN0WCxcbiAgICAgIHRoaXMubGF5b3V0LmNoYW5uZWxZIC0gNjQsXG4gICAgICBgREVTRU5TSVRJWkVEISBMVi4ke3RoaXMudG9sZXJhbmNlTGV2ZWx9ICske2JvbnVzfWAsXG4gICAgICAnIzZlZTdiNycsXG4gICAgKTtcblxuICAgIHRoaXMuZHJhd0h1ZFBhbmVscygpO1xuICAgIHRoaXMuZHJhd0NhbG1QdWxzZUJ1dHRvbigpO1xuICAgIHJldHVybiB0cnVlO1xuICB9XG5cbiAgcHJpdmF0ZSBpc0NhbG1Cb251c0FjdGl2ZSgpOiBib29sZWFuIHtcbiAgICByZXR1cm4gdGhpcy5zdHJlYWsgPj0gNCB8fCB0aGlzLmNhbG1XYXZlU2xvd1RpbWVyID4gMDtcbiAgfVxuXG4gIHByaXZhdGUgZ2V0U3RyZWFrTXVsdGlwbGllcigpOiBudW1iZXIge1xuICAgIGlmICh0aGlzLnN0cmVhayA+PSAxMikgcmV0dXJuIDQ7XG4gICAgaWYgKHRoaXMuc3RyZWFrID49IDgpIHJldHVybiAzO1xuICAgIGlmICh0aGlzLnN0cmVhayA+PSA0KSByZXR1cm4gMjtcbiAgICByZXR1cm4gMTtcbiAgfVxuXG4gIHByaXZhdGUgY2xlYXJQYXJ0aWNsZXMoKTogdm9pZCB7XG4gICAgZm9yIChjb25zdCBwIG9mIHRoaXMucGFydGljbGVzKSB7XG4gICAgICBwLnNwcml0ZS5kZXN0cm95KCk7XG4gICAgICBwLmhhbG8uZGVzdHJveSgpO1xuICAgICAgcC5sYWJlbEJnLmRlc3Ryb3koKTtcbiAgICAgIHAubGFiZWxUZXh0LmRlc3Ryb3koKTtcbiAgICB9XG4gICAgdGhpcy5wYXJ0aWNsZXMgPSBbXTtcbiAgICB0aGlzLmRyYWdnaW5nUGFydGljbGUgPSBudWxsO1xuICB9XG5cbiAgcHJpdmF0ZSBzcGF3blBhcnRpY2xlKGZvcmNlZEtpbmQ/OiBQYXJ0aWNsZUtpbmQsIHN0YXJ0RnJhY3Rpb24gPSAwKTogdm9pZCB7XG4gICAgY29uc3Qgd2F2ZUNmZyA9IGdldFdhdmVDb25maWcodGhpcy53YXZlKTtcbiAgICBsZXQga2luZDogUGFydGljbGVLaW5kO1xuICAgIGlmIChmb3JjZWRLaW5kKSB7XG4gICAgICBraW5kID0gZm9yY2VkS2luZDtcbiAgICB9IGVsc2Uge1xuICAgICAgY29uc3QgaGFybWxlc3NQb29sID0gd2F2ZUNmZy5hbGxvd2VkS2luZHMuZmlsdGVyKChrKSA9PiAhUEFSVElDTEVfREVGU1trXS5pc1RocmVhdCk7XG4gICAgICBjb25zdCB0aHJlYXRQb29sID0gd2F2ZUNmZy5hbGxvd2VkS2luZHMuZmlsdGVyKChrKSA9PiBQQVJUSUNMRV9ERUZTW2tdLmlzVGhyZWF0KTtcbiAgICAgIGNvbnN0IHBpY2tUaHJlYXQgPSBNYXRoLnJhbmRvbSgpIDwgd2F2ZUNmZy50aHJlYXRSYXRpbztcbiAgICAgIGNvbnN0IHBvb2wgPSBwaWNrVGhyZWF0ICYmIHRocmVhdFBvb2wubGVuZ3RoID4gMCA/IHRocmVhdFBvb2wgOiBoYXJtbGVzc1Bvb2w7XG4gICAgICBraW5kID0gcG9vbFtNYXRoLmZsb29yKE1hdGgucmFuZG9tKCkgKiBwb29sLmxlbmd0aCldO1xuICAgIH1cblxuICAgIGNvbnN0IGRlZiA9IFBBUlRJQ0xFX0RFRlNba2luZF07XG4gICAgY29uc3Qgc3RhcnRYID1cbiAgICAgIHN0YXJ0RnJhY3Rpb24gPiAwXG4gICAgICAgID8gdGhpcy5sYXlvdXQudyAqIHN0YXJ0RnJhY3Rpb25cbiAgICAgICAgOiB0aGlzLmxheW91dC5zcGF3blg7XG4gICAgY29uc3QgbGFuZUppdHRlciA9IChNYXRoLnJhbmRvbSgpIC0gMC41KSAqICh0aGlzLmxheW91dC5jaGFubmVsSGFsZkggKiAwLjcyKTtcbiAgICBjb25zdCBzdGFydFkgPSB0aGlzLmxheW91dC5jaGFubmVsWSArIGxhbmVKaXR0ZXI7XG5cbiAgICBjb25zdCB0YXJnZXRQeCA9IE1hdGgubWF4KDQ2LCBkZWYuZGlzcGxheVNpemUgKiB0aGlzLmxheW91dC5zY2FsZSk7XG4gICAgY29uc3Qgc3ByaXRlU2NhbGUgPSB0YXJnZXRQeCAvIGRlZi5zb3VyY2VCb2R5V2lkdGg7XG5cbiAgICBjb25zdCBoYWxvID0gdGhpcy5hZGRcbiAgICAgIC5jaXJjbGUoc3RhcnRYLCBzdGFydFksIHRhcmdldFB4ICogMC41NCwgZGVmLmFjY2VudENvbG9yLCBkZWYuaXNUaHJlYXQgPyAwLjI0IDogMC4yKVxuICAgICAgLnNldFN0cm9rZVN0eWxlKDIuNSwgZGVmLmFjY2VudENvbG9yLCBkZWYuaXNUaHJlYXQgPyAwLjg1IDogMC43NSlcbiAgICAgIC5zZXREZXB0aCg5KTtcblxuICAgIGNvbnN0IHNwcml0ZSA9IHRoaXMuYWRkXG4gICAgICAuaW1hZ2Uoc3RhcnRYLCBzdGFydFksIGRlZi50ZXh0dXJlS2V5KVxuICAgICAgLnNldFNjYWxlKHNwcml0ZVNjYWxlKVxuICAgICAgLnNldERlcHRoKDEwKVxuICAgICAgLnNldEludGVyYWN0aXZlKHsgdXNlSGFuZEN1cnNvcjogdHJ1ZSB9KTtcblxuICAgIGNvbnN0IGxhYmVsVGV4dCA9IHRoaXMuYWRkXG4gICAgICAudGV4dChzdGFydFgsIHN0YXJ0WSArIHRhcmdldFB4ICogMC41NiwgZGVmLnNob3J0TGFiZWwsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ0xpbGl0YU9uZSwgc2Fucy1zZXJpZicsXG4gICAgICAgIGZvbnRTaXplOiB0aGlzLmxheW91dC5pc0NvbXBhY3QgPyAnMTBweCcgOiAnMTFweCcsXG4gICAgICAgIGNvbG9yOiBkZWYuaXNUaHJlYXQgPyAnI2ZmZTRlNicgOiAnI2ZmZmJlYicsXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUsIDAuNSlcbiAgICAgIC5zZXREZXB0aCgxMC42KTtcblxuICAgIGNvbnN0IGxhYmVsQmcgPSB0aGlzLmFkZFxuICAgICAgLnJlY3RhbmdsZShcbiAgICAgICAgc3RhcnRYLFxuICAgICAgICBzdGFydFkgKyB0YXJnZXRQeCAqIDAuNTYsXG4gICAgICAgIGxhYmVsVGV4dC53aWR0aCArIDEwLFxuICAgICAgICAxNixcbiAgICAgICAgZGVmLmlzVGhyZWF0ID8gMHg1ODExMjggOiAweDE2NGUzYixcbiAgICAgICAgMC44MixcbiAgICAgIClcbiAgICAgIC5zZXREZXB0aCgxMC41KTtcblxuICAgIGNvbnN0IHBhcnRpY2xlOiBGbG93UGFydGljbGUgPSB7XG4gICAgICBpZDogdGhpcy5uZXh0UGFydGljbGVJZCsrLFxuICAgICAga2luZCxcbiAgICAgIGlzVGhyZWF0OiBkZWYuaXNUaHJlYXQsXG4gICAgICBzcHJpdGUsXG4gICAgICBoYWxvLFxuICAgICAgbGFiZWxCZyxcbiAgICAgIGxhYmVsVGV4dCxcbiAgICAgIHg6IHN0YXJ0WCxcbiAgICAgIHk6IHN0YXJ0WSxcbiAgICAgIGJhc2VZOiBzdGFydFksXG4gICAgICBzcGVlZDogd2F2ZUNmZy5iYXNlU3BlZWQgKiAoMC45NCArIE1hdGgucmFuZG9tKCkgKiAwLjE0KSxcbiAgICAgIHBoYXNlOiBNYXRoLnJhbmRvbSgpICogTWF0aC5QSSAqIDIsXG4gICAgICBzdGF0ZTogJ2luY29taW5nJyxcbiAgICAgIHJvdXRlUHJvZ3Jlc3M6IDAsXG4gICAgICByb3V0ZVN0YXJ0WDogc3RhcnRYLFxuICAgICAgcm91dGVTdGFydFk6IHN0YXJ0WSxcbiAgICAgIHJlc29sdmVkOiBmYWxzZSxcbiAgICAgIGRyYWdBY3RpdmU6IGZhbHNlLFxuICAgICAgZHJhZ1N0YXJ0WTogc3RhcnRZLFxuICAgIH07XG5cbiAgICAvLyBFbmFibGUgZGlyZWN0IGRyYWctZmxpY2sgc29ydGluZyBvbiBhbnkgaW5jb21pbmcgcGFydGljbGVcbiAgICBzcHJpdGUub24oJ3BvaW50ZXJkb3duJywgKHBvaW50ZXI6IFBoYXNlci5JbnB1dC5Qb2ludGVyKSA9PiB7XG4gICAgICBnYW1lQXVkaW8udW5sb2NrQW5kUGxheUJnbSgpO1xuICAgICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgcGFydGljbGUuc3RhdGUgIT09ICdpbmNvbWluZycpIHJldHVybjtcbiAgICAgIHBhcnRpY2xlLmRyYWdBY3RpdmUgPSB0cnVlO1xuICAgICAgcGFydGljbGUuZHJhZ1N0YXJ0WSA9IHBvaW50ZXIueTtcbiAgICAgIHRoaXMuZHJhZ2dpbmdQYXJ0aWNsZSA9IHBhcnRpY2xlO1xuICAgIH0pO1xuXG4gICAgdGhpcy5wYXJ0aWNsZXMucHVzaChwYXJ0aWNsZSk7XG4gIH1cblxuICBwcml2YXRlIHJvdXRlUGFydGljbGUocDogRmxvd1BhcnRpY2xlLCBsYW5lOiBMYW5lQ2hvaWNlLCB2aWFEaXJlY3RGbGljazogYm9vbGVhbik6IHZvaWQge1xuICAgIGlmIChwLnN0YXRlICE9PSAnaW5jb21pbmcnKSByZXR1cm47XG4gICAgcC5zdGF0ZSA9IGxhbmUgPT09ICd0b2xlcmFuY2UnID8gJ3JvdXRpbmdfdG9wJyA6ICdyb3V0aW5nX2JvdHRvbSc7XG4gICAgcC5yb3V0ZVByb2dyZXNzID0gMDtcbiAgICBwLnJvdXRlU3RhcnRYID0gcC54O1xuICAgIHAucm91dGVTdGFydFkgPSBwLnk7XG5cbiAgICBpZiAodGhpcy5zY3JlZW4gPT09ICdwbGF5aW5nJykge1xuICAgICAgdGhpcy5ldmFsdWF0ZVNvcnQocCwgbGFuZSwgdmlhRGlyZWN0RmxpY2spO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZXZhbHVhdGVTb3J0KHA6IEZsb3dQYXJ0aWNsZSwgbGFuZTogTGFuZUNob2ljZSwgdmlhRGlyZWN0RmxpY2s6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICBpZiAocC5yZXNvbHZlZCkgcmV0dXJuO1xuICAgIHAucmVzb2x2ZWQgPSB0cnVlO1xuXG4gICAgY29uc3QgY29ycmVjdCA9XG4gICAgICAobGFuZSA9PT0gJ3RvbGVyYW5jZScgJiYgIXAuaXNUaHJlYXQpIHx8IChsYW5lID09PSAncXVhcmFudGluZScgJiYgcC5pc1RocmVhdCk7XG5cbiAgICBjb25zdCBkZWYgPSBQQVJUSUNMRV9ERUZTW3Aua2luZF07XG4gICAgY29uc3QgZnhYID0gTWF0aC5tYXgodGhpcy5sYXlvdXQuZ2F0ZVgsIHAueCk7XG4gICAgY29uc3QgZnhZID0gbGFuZSA9PT0gJ3RvbGVyYW5jZScgPyB0aGlzLmxheW91dC50b3BMYW5lWSA6IHRoaXMubGF5b3V0LmJvdExhbmVZO1xuXG4gICAgaWYgKGNvcnJlY3QpIHtcbiAgICAgIHRoaXMuc29ydGVkQ29ycmVjdCArPSAxO1xuICAgICAgdGhpcy5zdHJlYWsgKz0gMTtcbiAgICAgIHRoaXMud2F2ZVByb2dyZXNzICs9IDE7XG4gICAgICBjb25zdCBtdWx0ID0gdGhpcy5nZXRTdHJlYWtNdWx0aXBsaWVyKCk7XG4gICAgICBjb25zdCBmbGlja0JvbnVzID0gdmlhRGlyZWN0RmxpY2sgPyAxNSA6IDA7XG4gICAgICBjb25zdCBwdHMgPSAoZGVmLnBvaW50cyArIGZsaWNrQm9udXMpICogbXVsdDtcbiAgICAgIHRoaXMuc2NvcmUgKz0gcHRzO1xuXG4gICAgICBpZiAoIXAuaXNUaHJlYXQpIHtcbiAgICAgICAgLy8gSGFybWxlc3MgcHJvdGVpbiByb3V0ZWQgdG8gVG9sZXJhbmNlIC0+IGJ1aWxkcyBNaWNyby1FeHBvc3VyZSBEZXNlbnNpdGl6YXRpb24hXG4gICAgICAgIHRoaXMuZGVzZW5zaXRpemF0aW9uID0gTWF0aC5taW4oMTI1LCB0aGlzLmRlc2Vuc2l0aXphdGlvbiArIDIyKTtcbiAgICAgICAgdGhpcy5tYXN0U2Vuc2l0aXZpdHkgPSBNYXRoLm1heCgxMCwgdGhpcy5tYXN0U2Vuc2l0aXZpdHkgLSA2KTtcbiAgICAgICAgZ2FtZUF1ZGlvLnBsYXlUb2xlcmFuY2VDaGltZSh0aGlzLnN0cmVhayk7XG4gICAgICAgIHRoaXMuc3Bhd25TcGFya2xlQnVyc3QoZnhYLCBmeFksIDB4NmVlN2I3LCAxMCk7XG4gICAgICAgIHRoaXMuc3Bhd25GbG9hdGluZ0Jhbm5lcihmeFgsIGZ4WSAtIDI0LCBgVE9MRVJBVEVEISArJHtwdHN9YCwgJyM2ZWU3YjcnKTtcblxuICAgICAgICAvLyBBdXRvLXRyaWdnZXIgY2FsbSBwdWxzZSBvbiBvdmVyZmxvdyBzbyBwbGF5ZXJzIGFsd2F5cyBnZXQgcmV3YXJkZWRcbiAgICAgICAgaWYgKHRoaXMuZGVzZW5zaXRpemF0aW9uID49IDEyMCkge1xuICAgICAgICAgIHRoaXMudHJpZ2dlckNhbG1QdWxzZSgpO1xuICAgICAgICB9XG4gICAgICB9IGVsc2Uge1xuICAgICAgICAvLyBSZWFsIHRocmVhdCByb3V0ZWQgdG8gUXVhcmFudGluZSAtPiBuZXV0cmFsaXplZCFcbiAgICAgICAgZ2FtZUF1ZGlvLnBsYXlRdWFyYW50aW5lUG9wKHRoaXMuc3RyZWFrKTtcbiAgICAgICAgdGhpcy5zcGF3blNwYXJrbGVCdXJzdChmeFgsIGZ4WSwgMHhhNWI0ZmMsIDEyKTtcbiAgICAgICAgdGhpcy5zcGF3bkZsb2F0aW5nQmFubmVyKGZ4WCwgZnhZIC0gMjQsIGBRVUFSQU5USU5FRCEgKyR7cHRzfWAsICcjYTViNGZjJyk7XG4gICAgICB9XG5cbiAgICAgIGlmICh0aGlzLmlzQ2FsbUJvbnVzQWN0aXZlKCkpIHtcbiAgICAgICAgdGhpcy5wYXRpZW5jZSA9IE1hdGgubWluKHRoaXMubWF4UGF0aWVuY2UsIHRoaXMucGF0aWVuY2UgKyAxLjgpO1xuICAgICAgfVxuXG4gICAgICB0aGlzLnN5bmNCZXN0UmVjb3JkKCk7XG4gICAgICB0aGlzLmNoZWNrV2F2ZUNvbXBsZXRpb24oKTtcbiAgICB9IGVsc2Uge1xuICAgICAgLy8gV3JvbmcgY2xhc3NpZmljYXRpb24gLT4gSGlzdGFtaW5lIEdyZW5hZGUgb3IgUGF0aG9nZW4gQnJlYWNoIVxuICAgICAgdGhpcy5zb3J0ZWRXcm9uZyArPSAxO1xuICAgICAgdGhpcy5zdHJlYWsgPSAwO1xuXG4gICAgICBpZiAoIXAuaXNUaHJlYXQgJiYgbGFuZSA9PT0gJ3F1YXJhbnRpbmUnKSB7XG4gICAgICAgIC8vIEZhbHNlIGFsYXJtIG9uIGhhcm1sZXNzIHByb3RlaW4gLT4gSGlzdGFtaW5lIEdyZW5hZGUhXG4gICAgICAgIHRoaXMudHJpZ2dlckhpc3RhbWluZUdyZW5hZGUoXG4gICAgICAgICAgZnhYLFxuICAgICAgICAgIGZ4WSxcbiAgICAgICAgICAxOCxcbiAgICAgICAgICAnRkFMU0UgQUxBUk0hIEhJU1RBTUlORSAtMTglJyxcbiAgICAgICAgKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIC8vIFJlYWwgdGhyZWF0IHNsaXBwZWQgaW50byBUb2xlcmFuY2UgLT4gQWlyd2F5IEJyZWFjaCFcbiAgICAgICAgdGhpcy50cmlnZ2VySGlzdGFtaW5lR3JlbmFkZShcbiAgICAgICAgICBmeFgsXG4gICAgICAgICAgZnhZLFxuICAgICAgICAgIDIyLFxuICAgICAgICAgICdUSFJFQVQgQlJFQUNIISAtMjIlJyxcbiAgICAgICAgKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICB0aGlzLmRyYXdIdWRQYW5lbHMoKTtcbiAgICB0aGlzLmRyYXdDYWxtUHVsc2VCdXR0b24oKTtcbiAgfVxuXG4gIHByaXZhdGUgdHJpZ2dlckhpc3RhbWluZUdyZW5hZGUoeDogbnVtYmVyLCB5OiBudW1iZXIsIGRhbWFnZTogbnVtYmVyLCBtZXNzYWdlOiBzdHJpbmcpOiB2b2lkIHtcbiAgICB0aGlzLnBhdGllbmNlID0gTWF0aC5tYXgoMCwgdGhpcy5wYXRpZW5jZSAtIGRhbWFnZSk7XG4gICAgdGhpcy5tYXN0U2Vuc2l0aXZpdHkgPSBNYXRoLm1pbig5NSwgdGhpcy5tYXN0U2Vuc2l0aXZpdHkgKyAxNik7XG4gICAgdGhpcy5zd2VsbFB1bHNlID0gMS4wO1xuICAgIHRoaXMubWFzdEFsZXJ0Rmxhc2hUaW1lciA9IDEuMztcblxuICAgIGdhbWVBdWRpby5wbGF5SGlzdGFtaW5lQm9vbSgpO1xuICAgIHRoaXMuY2FtZXJhcy5tYWluLnNoYWtlKDI2MCwgMC4wMTEpO1xuICAgIGlmICh0eXBlb2YgbmF2aWdhdG9yICE9PSAndW5kZWZpbmVkJyAmJiBuYXZpZ2F0b3IudmlicmF0ZSkge1xuICAgICAgbmF2aWdhdG9yLnZpYnJhdGUoWzMwLCAzMCwgNDBdKTtcbiAgICB9XG5cbiAgICAvLyBHbG93aW5nIGhpc3RhbWluZSBjbG91ZCBwdWZmc1xuICAgIGNvbnN0IGNvbG9ycyA9IFsweGZmMmU2MywgMHhmZjZiNmIsIDB4ZmJiZjI0LCAweGQ5NDZlZl07XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCAxMjsgaSsrKSB7XG4gICAgICBjb25zdCBhbmdsZSA9IChpIC8gMTIpICogTWF0aC5QSSAqIDIgKyBNYXRoLnJhbmRvbSgpICogMC40O1xuICAgICAgY29uc3Qgc3BkID0gNDAgKyBNYXRoLnJhbmRvbSgpICogMTEwO1xuICAgICAgY29uc3QgYyA9IHRoaXMuYWRkXG4gICAgICAgIC5jaXJjbGUoeCwgeSwgMTYgKyBNYXRoLnJhbmRvbSgpICogMTQsIGNvbG9yc1tpICUgY29sb3JzLmxlbmd0aF0sIDAuNzIpXG4gICAgICAgIC5zZXREZXB0aCgxOCk7XG4gICAgICB0aGlzLmNsb3Vkcy5wdXNoKHtcbiAgICAgICAgY2lyY2xlOiBjLFxuICAgICAgICB2eDogTWF0aC5jb3MoYW5nbGUpICogc3BkLFxuICAgICAgICB2eTogTWF0aC5zaW4oYW5nbGUpICogc3BkLFxuICAgICAgICBsaWZlOiAwLFxuICAgICAgICBtYXhMaWZlOiAwLjc1ICsgTWF0aC5yYW5kb20oKSAqIDAuMzUsXG4gICAgICAgIHN0YXJ0U2NhbGU6IDAuNSxcbiAgICAgICAgZW5kU2NhbGU6IDIuMSArIE1hdGgucmFuZG9tKCkgKiAwLjksXG4gICAgICB9KTtcbiAgICB9XG5cbiAgICB0aGlzLnNwYXduRmxvYXRpbmdCYW5uZXIoeCwgeSAtIDI4LCBtZXNzYWdlLCAnI2ZkYTRhZicpO1xuXG4gICAgaWYgKHRoaXMucGF0aWVuY2UgPD0gMCkge1xuICAgICAgdGhpcy5oYW5kbGVHYW1lT3ZlcigpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgY2hlY2tXYXZlQ29tcGxldGlvbigpOiB2b2lkIHtcbiAgICBjb25zdCB3YXZlQ2ZnID0gZ2V0V2F2ZUNvbmZpZyh0aGlzLndhdmUpO1xuICAgIGlmICh0aGlzLndhdmVQcm9ncmVzcyA8IHdhdmVDZmcudGFyZ2V0U29ydHMpIHJldHVybjtcblxuICAgIGdhbWVBdWRpby5wbGF5V2F2ZUNsZWFyKCk7XG4gICAgdGhpcy5zeW5jQmVzdFJlY29yZCgpO1xuXG4gICAgaWYgKCF0aGlzLmVuZGxlc3NNb2RlICYmIHRoaXMud2F2ZSA+PSBXQVZFUy5sZW5ndGgpIHtcbiAgICAgIHRoaXMuc2NyZWVuID0gJ3ZpY3RvcnknO1xuICAgICAgdGhpcy5jbGVhclBhcnRpY2xlcygpO1xuICAgICAgdGhpcy5kcmF3SHVkUGFuZWxzKCk7XG4gICAgICB0aGlzLmRyYXdDYWxtUHVsc2VCdXR0b24oKTtcbiAgICAgIHRoaXMuc2hvd1ZpY3RvcnlPdmVybGF5KCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgdGhpcy53YXZlICs9IDE7XG4gICAgdGhpcy53YXZlUHJvZ3Jlc3MgPSAwO1xuICAgIHRoaXMucGF0aWVuY2UgPSBNYXRoLm1pbih0aGlzLm1heFBhdGllbmNlLCB0aGlzLnBhdGllbmNlICsgMTgpO1xuICAgIHRoaXMuYW5ub3VuY2VXYXZlKHRoaXMud2F2ZSk7XG4gIH1cblxuICBwcml2YXRlIGhhbmRsZUdhbWVPdmVyKCk6IHZvaWQge1xuICAgIHRoaXMuc2NyZWVuID0gJ2dhbWVvdmVyJztcbiAgICB0aGlzLnN5bmNCZXN0UmVjb3JkKCk7XG4gICAgdGhpcy5jbGVhclBhcnRpY2xlcygpO1xuICAgIHRoaXMuZHJhd0h1ZFBhbmVscygpO1xuICAgIHRoaXMuZHJhd0NhbG1QdWxzZUJ1dHRvbigpO1xuICAgIHRoaXMuc2hvd0dhbWVPdmVyT3ZlcmxheSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBzeW5jQmVzdFJlY29yZCgpOiB2b2lkIHtcbiAgICBjb25zdCBpbXByb3ZlZCA9XG4gICAgICB0aGlzLnNjb3JlID4gdGhpcy5yZWNvcmQuYmVzdFNjb3JlIHx8XG4gICAgICB0aGlzLndhdmUgPiB0aGlzLnJlY29yZC5oaWdoZXN0V2F2ZSB8fFxuICAgICAgdGhpcy50b2xlcmFuY2VMZXZlbCA+IHRoaXMucmVjb3JkLmJlc3RUb2xlcmFuY2VMZXZlbDtcbiAgICBpZiAoIWltcHJvdmVkKSByZXR1cm47XG4gICAgdGhpcy5yZWNvcmQgPSB7XG4gICAgICBzY2hlbWFWZXJzaW9uOiAxLFxuICAgICAgYmVzdFNjb3JlOiBNYXRoLm1heCh0aGlzLnJlY29yZC5iZXN0U2NvcmUsIHRoaXMuc2NvcmUpLFxuICAgICAgaGlnaGVzdFdhdmU6IE1hdGgubWF4KHRoaXMucmVjb3JkLmhpZ2hlc3RXYXZlLCB0aGlzLndhdmUpLFxuICAgICAgYmVzdFRvbGVyYW5jZUxldmVsOiBNYXRoLm1heCh0aGlzLnJlY29yZC5iZXN0VG9sZXJhbmNlTGV2ZWwsIHRoaXMudG9sZXJhbmNlTGV2ZWwpLFxuICAgIH07XG4gICAgdm9pZCBzYXZlU3RhdGUoJ3BvbGxlbl9wZWFjZWtlZXBlcl9yZWNvcmRzJywgdGhpcy5yZWNvcmQpO1xuICB9XG5cbiAgcHJpdmF0ZSBzcGF3blNwYXJrbGVCdXJzdCh4OiBudW1iZXIsIHk6IG51bWJlciwgY29sb3I6IG51bWJlciwgY291bnQ6IG51bWJlcik6IHZvaWQge1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgY291bnQ7IGkrKykge1xuICAgICAgY29uc3Qgc3RhciA9IHRoaXMuYWRkXG4gICAgICAgIC5pbWFnZSh4LCB5LCAnc3BhcmtsZV9zdGFyJylcbiAgICAgICAgLnNldFRpbnQoY29sb3IpXG4gICAgICAgIC5zZXRTY2FsZSgwLjM1ICsgTWF0aC5yYW5kb20oKSAqIDAuNDUpXG4gICAgICAgIC5zZXREZXB0aCgxOSlcbiAgICAgICAgLnNldEJsZW5kTW9kZShQaGFzZXIuQmxlbmRNb2Rlcy5BREQpO1xuICAgICAgY29uc3QgYW5nbGUgPSAoaSAvIGNvdW50KSAqIE1hdGguUEkgKiAyICsgTWF0aC5yYW5kb20oKSAqIDAuNTtcbiAgICAgIGNvbnN0IGRpc3QgPSAzNCArIE1hdGgucmFuZG9tKCkgKiA2NDtcbiAgICAgIHRoaXMudHdlZW5zLmFkZCh7XG4gICAgICAgIHRhcmdldHM6IHN0YXIsXG4gICAgICAgIHg6IHggKyBNYXRoLmNvcyhhbmdsZSkgKiBkaXN0LFxuICAgICAgICB5OiB5ICsgTWF0aC5zaW4oYW5nbGUpICogZGlzdCxcbiAgICAgICAgYWxwaGE6IDAsXG4gICAgICAgIHNjYWxlOiAwLjA4LFxuICAgICAgICBhbmdsZTogMTIwLFxuICAgICAgICBkdXJhdGlvbjogNDYwICsgTWF0aC5yYW5kb20oKSAqIDIyMCxcbiAgICAgICAgZWFzZTogJ0N1YmljLmVhc2VPdXQnLFxuICAgICAgICBvbkNvbXBsZXRlOiAoKSA9PiBzdGFyLmRlc3Ryb3koKSxcbiAgICAgIH0pO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgc3Bhd25GbG9hdGluZ0Jhbm5lcih4OiBudW1iZXIsIHk6IG51bWJlciwgbXNnOiBzdHJpbmcsIGNvbG9yOiBzdHJpbmcpOiB2b2lkIHtcbiAgICBjb25zdCBjbGFtcGVkWCA9IFBoYXNlci5NYXRoLkNsYW1wKHgsIDEyMCwgdGhpcy5sYXlvdXQudyAtIDEyMCk7XG4gICAgY29uc3QgY2xhbXBlZFkgPSBQaGFzZXIuTWF0aC5DbGFtcCh5LCA4MiwgdGhpcy5sYXlvdXQuaCAtIDcwKTtcbiAgICBjb25zdCB0eHQgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoY2xhbXBlZFgsIGNsYW1wZWRZLCBtc2csIHtcbiAgICAgICAgZm9udEZhbWlseTogJ0xpbGl0YU9uZSwgc2Fucy1zZXJpZicsXG4gICAgICAgIGZvbnRTaXplOiB0aGlzLmxheW91dC5pc0NvbXBhY3QgPyAnMTZweCcgOiAnMjBweCcsXG4gICAgICAgIGNvbG9yLFxuICAgICAgICBzdHJva2U6ICcjMjQwYjE0JyxcbiAgICAgICAgc3Ryb2tlVGhpY2tuZXNzOiA1LFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41LCAwLjUpXG4gICAgICAuc2V0RGVwdGgoMjYpO1xuICAgIHRoaXMuYmFubmVycy5wdXNoKHsgdGV4dDogdHh0LCB2eTogLTQyLCBsaWZlOiAwLCBtYXhMaWZlOiAxLjA1IH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBwb2xsR2FtZXBhZCgpOiB2b2lkIHtcbiAgICBpZiAodHlwZW9mIG5hdmlnYXRvciA9PT0gJ3VuZGVmaW5lZCcgfHwgIW5hdmlnYXRvci5nZXRHYW1lcGFkcykgcmV0dXJuO1xuICAgIGNvbnN0IHBhZHMgPSBuYXZpZ2F0b3IuZ2V0R2FtZXBhZHMoKTtcbiAgICBjb25zdCBncCA9IHBhZHM/LlswXTtcbiAgICBpZiAoIWdwKSByZXR1cm47XG5cbiAgICBjb25zdCB1cCA9IChncC5heGVzWzFdID8/IDApIDwgLTAuNSB8fCBCb29sZWFuKGdwLmJ1dHRvbnNbMTJdPy5wcmVzc2VkKTtcbiAgICBjb25zdCBkb3duID0gKGdwLmF4ZXNbMV0gPz8gMCkgPiAwLjUgfHwgQm9vbGVhbihncC5idXR0b25zWzEzXT8ucHJlc3NlZCk7XG4gICAgY29uc3QgYnRuQSA9IEJvb2xlYW4oZ3AuYnV0dG9uc1swXT8ucHJlc3NlZCk7XG4gICAgY29uc3QgYnRuQiA9IEJvb2xlYW4oZ3AuYnV0dG9uc1sxXT8ucHJlc3NlZCB8fCBncC5idXR0b25zWzJdPy5wcmVzc2VkKTtcblxuICAgIGlmICh1cCAmJiAhdGhpcy5wcmV2R3BVcCAmJiB0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnKSB0aGlzLnNldEdhdGUoJ3RvbGVyYW5jZScpO1xuICAgIGlmIChkb3duICYmICF0aGlzLnByZXZHcERvd24gJiYgdGhpcy5zY3JlZW4gPT09ICdwbGF5aW5nJykgdGhpcy5zZXRHYXRlKCdxdWFyYW50aW5lJyk7XG4gICAgaWYgKGJ0bkEgJiYgIXRoaXMucHJldkdwQSkge1xuICAgICAgZ2FtZUF1ZGlvLnVubG9ja0FuZFBsYXlCZ20oKTtcbiAgICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnKSB0aGlzLnRvZ2dsZUdhdGUoKTtcbiAgICAgIGVsc2UgaWYgKHRoaXMuc2NyZWVuID09PSAndGl0bGUnIHx8IHRoaXMuc2NyZWVuID09PSAnZ2FtZW92ZXInKSB0aGlzLnN0YXJ0TmV3UnVuKCk7XG4gICAgICBlbHNlIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3ZpY3RvcnknKSB0aGlzLmNvbnRpbnVlRW5kbGVzcygpO1xuICAgIH1cbiAgICBpZiAoYnRuQiAmJiAhdGhpcy5wcmV2R3BCICYmIHRoaXMuc2NyZWVuID09PSAncGxheWluZycpIHtcbiAgICAgIHRoaXMudHJpZ2dlckNhbG1QdWxzZSgpO1xuICAgIH1cblxuICAgIHRoaXMucHJldkdwVXAgPSB1cDtcbiAgICB0aGlzLnByZXZHcERvd24gPSBkb3duO1xuICAgIHRoaXMucHJldkdwQSA9IGJ0bkE7XG4gICAgdGhpcy5wcmV2R3BCID0gYnRuQjtcbiAgfVxuXG4gIHVwZGF0ZShfdGltZTogbnVtYmVyLCBkZWx0YTogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKHRoaXMucGF1c2VkKSByZXR1cm47XG4gICAgY29uc3QgZHQgPSBNYXRoLm1pbigwLjA1LCBkZWx0YSAvIDEwMDApO1xuICAgIHRoaXMucG9sbEdhbWVwYWQoKTtcbiAgICB0aGlzLnN0ZXBTaW11bGF0aW9uKGR0KTtcbiAgfVxuXG4gIHB1YmxpYyBzdGVwU2ltdWxhdGlvbihkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5zaW1UaW1lICs9IGR0O1xuXG4gICAgLy8gQW1iaWVudCBnb2xkZW4gcG9sbGVuIG1vdGVzXG4gICAgZm9yIChjb25zdCBtIG9mIHRoaXMuYW1iaWVudE1vdGVzKSB7XG4gICAgICBtLnggKz0gbS52eCAqIGR0O1xuICAgICAgbS55ICs9IChtLnZ5ICsgTWF0aC5zaW4odGhpcy5zaW1UaW1lICogMS40ICsgbS5waGFzZSkgKiAxMCkgKiBkdDtcbiAgICAgIGlmIChtLnggPiB0aGlzLmxheW91dC53ICsgMjApIG0ueCA9IC0yMDtcbiAgICAgIGlmIChtLnkgPCAtMjApIG0ueSA9IHRoaXMubGF5b3V0LmggKyAyMDtcbiAgICAgIGlmIChtLnkgPiB0aGlzLmxheW91dC5oICsgMjApIG0ueSA9IC0yMDtcbiAgICAgIG0uZG90LnNldFBvc2l0aW9uKG0ueCwgbS55KTtcbiAgICAgIG0uZG90LnNldEFscGhhKG0uYmFzZUFscGhhICsgMC4xNCAqIE1hdGguc2luKHRoaXMuc2ltVGltZSAqIDIuNSArIG0ucGhhc2UpKTtcbiAgICB9XG5cbiAgICAvLyBTbW9vdGggY2FsbSBib251cyB0aW50IG92ZXJsYXlcbiAgICBjb25zdCB0YXJnZXRDYWxtQWxwaGEgPSB0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnICYmIHRoaXMuaXNDYWxtQm9udXNBY3RpdmUoKSA/IDAuMTMgOiAwO1xuICAgIHRoaXMuY2FsbU92ZXJsYXkuc2V0QWxwaGEoXG4gICAgICBQaGFzZXIuTWF0aC5MaW5lYXIodGhpcy5jYWxtT3ZlcmxheS5hbHBoYSwgdGFyZ2V0Q2FsbUFscGhhLCBNYXRoLm1pbigxLCBkdCAqIDQpKSxcbiAgICApO1xuXG4gICAgLy8gRGVjYXkgdGltZXJzXG4gICAgaWYgKHRoaXMuY2FsbVdhdmVTbG93VGltZXIgPiAwKSB0aGlzLmNhbG1XYXZlU2xvd1RpbWVyID0gTWF0aC5tYXgoMCwgdGhpcy5jYWxtV2F2ZVNsb3dUaW1lciAtIGR0KTtcbiAgICBpZiAodGhpcy5zd2VsbFB1bHNlID4gMCkgdGhpcy5zd2VsbFB1bHNlID0gTWF0aC5tYXgoMCwgdGhpcy5zd2VsbFB1bHNlIC0gZHQgKiAxLjYpO1xuICAgIGlmICh0aGlzLm1hc3RBbGVydEZsYXNoVGltZXIgPiAwKSB7XG4gICAgICB0aGlzLm1hc3RBbGVydEZsYXNoVGltZXIgPSBNYXRoLm1heCgwLCB0aGlzLm1hc3RBbGVydEZsYXNoVGltZXIgLSBkdCk7XG4gICAgfVxuICAgIGlmICh0aGlzLm1hc3RDYWxtRmxhc2hUaW1lciA+IDApIHtcbiAgICAgIHRoaXMubWFzdENhbG1GbGFzaFRpbWVyID0gTWF0aC5tYXgoMCwgdGhpcy5tYXN0Q2FsbUZsYXNoVGltZXIgLSBkdCk7XG4gICAgfVxuICAgIGlmICh0aGlzLndhdmVCYW5uZXJUaW1lciA+IDApIHtcbiAgICAgIHRoaXMud2F2ZUJhbm5lclRpbWVyID0gTWF0aC5tYXgoMCwgdGhpcy53YXZlQmFubmVyVGltZXIgLSBkdCk7XG4gICAgICBpZiAodGhpcy53YXZlQmFubmVyVGltZXIgPCAwLjUpIHtcbiAgICAgICAgdGhpcy53YXZlQW5ub3VuY2VDb250YWluZXIuc2V0QWxwaGEodGhpcy53YXZlQmFubmVyVGltZXIgLyAwLjUpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIFJlYXNzdXJpbmcgaGVhcnRiZWF0IHB1bHNlIGR1cmluZyBhY3RpdmUgY2FsbSBnYW1lcGxheVxuICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnKSB7XG4gICAgICB0aGlzLmhlYXJ0YmVhdFRpbWVyICs9IGR0O1xuICAgICAgY29uc3QgYmVhdEludGVydmFsID0gdGhpcy5pc0NhbG1Cb251c0FjdGl2ZSgpID8gMS41NSA6IDIuMztcbiAgICAgIGlmICh0aGlzLmhlYXJ0YmVhdFRpbWVyID49IGJlYXRJbnRlcnZhbCkge1xuICAgICAgICB0aGlzLmhlYXJ0YmVhdFRpbWVyID0gMDtcbiAgICAgICAgZ2FtZUF1ZGlvLnBsYXlIZWFydGJlYXQoKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBNYXN0IENlbGwgc2Vuc2l0aXZpdHkgJiBleHByZXNzaW9uIHN0YXRlXG4gICAgaWYgKHRoaXMuc2NyZWVuID09PSAncGxheWluZycpIHtcbiAgICAgIGNvbnN0IHdhdmVDZmcgPSBnZXRXYXZlQ29uZmlnKHRoaXMud2F2ZSk7XG4gICAgICBjb25zdCBjYWxtRmFjdG9yID0gdGhpcy5pc0NhbG1Cb251c0FjdGl2ZSgpID8gMC40NSA6IDEuMDtcbiAgICAgIGNvbnN0IHRvbE1pdGlnYXRpb24gPSBNYXRoLm1heCgwLjU1LCAxIC0gKHRoaXMudG9sZXJhbmNlTGV2ZWwgLSAxKSAqIDAuMDgpO1xuICAgICAgdGhpcy5tYXN0U2Vuc2l0aXZpdHkgKz0gd2F2ZUNmZy5zZW5zaXRpdml0eVJpc2VQZXJTZWMgKiBjYWxtRmFjdG9yICogdG9sTWl0aWdhdGlvbiAqIGR0O1xuXG4gICAgICAvLyBJZiBvdmVyemVhbG91cyBNYXN0IENlbGwgaGl0cyAxMDAlIGhhaXItdHJpZ2dlciBzZW5zaXRpdml0eSwgaXQgbWlzZmlyZXMgYSBIaXN0YW1pbmUgR3JlbmFkZSFcbiAgICAgIGlmICh0aGlzLm1hc3RTZW5zaXRpdml0eSA+PSAxMDApIHtcbiAgICAgICAgdGhpcy5tYXN0U2Vuc2l0aXZpdHkgPSA1NjtcbiAgICAgICAgdGhpcy50cmlnZ2VySGlzdGFtaW5lR3JlbmFkZShcbiAgICAgICAgICB0aGlzLmxheW91dC5tYXN0WCxcbiAgICAgICAgICB0aGlzLmxheW91dC5jaGFubmVsWSxcbiAgICAgICAgICAxNCxcbiAgICAgICAgICAnT1ZFUlpFQUxPVVMgTUFTVCBDRUxMISAtMTQlJyxcbiAgICAgICAgKTtcbiAgICAgIH1cblxuICAgICAgLy8gR2VudGxlIHJlY292ZXJ5IHdoZW4gY2FsbSBib251cyBpcyBhY3RpdmVcbiAgICAgIGlmICh0aGlzLmlzQ2FsbUJvbnVzQWN0aXZlKCkgJiYgdGhpcy5wYXRpZW5jZSA8IHRoaXMubWF4UGF0aWVuY2UpIHtcbiAgICAgICAgdGhpcy5wYXRpZW5jZSA9IE1hdGgubWluKHRoaXMubWF4UGF0aWVuY2UsIHRoaXMucGF0aWVuY2UgKyAxLjQgKiBkdCk7XG4gICAgICB9XG5cbiAgICAgIC8vIFNwYXduIHRpbWVyXG4gICAgICB0aGlzLnNwYXduVGltZXJNcyAtPSBkdCAqIDEwMDAgKiAodGhpcy5pc0NhbG1Cb251c0FjdGl2ZSgpID8gMC44NSA6IDEuMCk7XG4gICAgICBpZiAodGhpcy5zcGF3blRpbWVyTXMgPD0gMCkge1xuICAgICAgICB0aGlzLnNwYXduUGFydGljbGUoKTtcbiAgICAgICAgdGhpcy5zcGF3blRpbWVyTXMgPSB3YXZlQ2ZnLnNwYXduSW50ZXJ2YWxNcyAqICgwLjg4ICsgTWF0aC5yYW5kb20oKSAqIDAuMjQpO1xuICAgICAgfVxuICAgIH0gZWxzZSBpZiAodGhpcy5zY3JlZW4gPT09ICd0aXRsZScpIHtcbiAgICAgIC8vIEdlbnRsZSBhdHRyYWN0LW1vZGUgc3Bhd25zXG4gICAgICB0aGlzLnNwYXduVGltZXJNcyAtPSBkdCAqIDEwMDA7XG4gICAgICBpZiAodGhpcy5zcGF3blRpbWVyTXMgPD0gMCAmJiB0aGlzLnBhcnRpY2xlcy5sZW5ndGggPCA0KSB7XG4gICAgICAgIHRoaXMuc3Bhd25QYXJ0aWNsZSgpO1xuICAgICAgICB0aGlzLnNwYXduVGltZXJNcyA9IDIxMDA7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gVXBkYXRlIE1hc3QgQ2VsbCBleHByZXNzaW9uICYgZ2VudGxlIGJyZWF0aGluZy9qaXR0ZXJcbiAgICBjb25zdCBkZXNpcmVkTWFzdFRleCA9XG4gICAgICB0aGlzLm1hc3RBbGVydEZsYXNoVGltZXIgPiAwIHx8IHRoaXMubWFzdFNlbnNpdGl2aXR5ID49IDc0XG4gICAgICAgID8gJ21hc3RfY2VsbF9hbGFybSdcbiAgICAgICAgOiB0aGlzLm1hc3RDYWxtRmxhc2hUaW1lciA+IDAgfHwgdGhpcy5tYXN0U2Vuc2l0aXZpdHkgPD0gMzggfHwgdGhpcy5pc0NhbG1Cb251c0FjdGl2ZSgpXG4gICAgICAgICAgPyAnbWFzdF9jZWxsX2NhbG0nXG4gICAgICAgICAgOiAnbWFzdF9jZWxsJztcbiAgICBpZiAoZGVzaXJlZE1hc3RUZXggIT09IHRoaXMubWFzdEN1cnJlbnRUZXh0dXJlKSB7XG4gICAgICB0aGlzLmFwcGx5TWFzdENlbGxWaXN1YWwoZGVzaXJlZE1hc3RUZXgpO1xuICAgIH1cblxuICAgIGNvbnN0IGppdHRlciA9XG4gICAgICB0aGlzLm1hc3RTZW5zaXRpdml0eSA+PSA3MCAmJiB0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnXG4gICAgICAgID8gTWF0aC5zaW4odGhpcy5zaW1UaW1lICogMzYpICogMy4yXG4gICAgICAgIDogMDtcbiAgICBjb25zdCBicmVhdGhlID0gTWF0aC5zaW4odGhpcy5zaW1UaW1lICogMy4yKSAqIDIuNTtcbiAgICB0aGlzLm1hc3RTcHJpdGUuc2V0UG9zaXRpb24odGhpcy5sYXlvdXQubWFzdFggKyBqaXR0ZXIsIHRoaXMubGF5b3V0LmNoYW5uZWxZICsgYnJlYXRoZSk7XG5cbiAgICAvLyBVcGRhdGUgcGFydGljbGVzXG4gICAgY29uc3Qgc3BlZWRGYWN0b3IgPSB0aGlzLmlzQ2FsbUJvbnVzQWN0aXZlKCkgPyAwLjc4IDogMS4wO1xuICAgIGNvbnN0IHdpZHRoU2NhbGUgPSB0aGlzLmxheW91dC53IC8gMTI4MDtcbiAgICBmb3IgKGxldCBpID0gdGhpcy5wYXJ0aWNsZXMubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IHAgPSB0aGlzLnBhcnRpY2xlc1tpXTtcbiAgICAgIGlmIChwLnN0YXRlID09PSAnaW5jb21pbmcnKSB7XG4gICAgICAgIHAueCArPSBwLnNwZWVkICogc3BlZWRGYWN0b3IgKiB3aWR0aFNjYWxlICogZHQ7XG4gICAgICAgIGlmICghcC5kcmFnQWN0aXZlKSB7XG4gICAgICAgICAgcC55ID0gcC5iYXNlWSArIE1hdGguc2luKHRoaXMuc2ltVGltZSAqIDMuMiArIHAucGhhc2UpICogOTtcbiAgICAgICAgfVxuICAgICAgICBwLnNwcml0ZS5zZXRSb3RhdGlvbihNYXRoLnNpbih0aGlzLnNpbVRpbWUgKiAyLjIgKyBwLnBoYXNlKSAqIChwLmlzVGhyZWF0ID8gMC4xNCA6IDAuMDgpKTtcblxuICAgICAgICAvLyBSZWFjaGVkIHRoZSBHYXRlIGp1bmN0aW9uIVxuICAgICAgICBpZiAocC54ID49IHRoaXMubGF5b3V0LmdhdGVYKSB7XG4gICAgICAgICAgY29uc3QgbGFuZSA9XG4gICAgICAgICAgICB0aGlzLnNjcmVlbiA9PT0gJ3RpdGxlJ1xuICAgICAgICAgICAgICA/IHAuaXNUaHJlYXRcbiAgICAgICAgICAgICAgICA/ICdxdWFyYW50aW5lJ1xuICAgICAgICAgICAgICAgIDogJ3RvbGVyYW5jZSdcbiAgICAgICAgICAgICAgOiB0aGlzLmdhdGVMYW5lO1xuICAgICAgICAgIHRoaXMucm91dGVQYXJ0aWNsZShwLCBsYW5lLCBmYWxzZSk7XG4gICAgICAgIH1cbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGNvbnN0IHRhcmdldFkgPSBwLnN0YXRlID09PSAncm91dGluZ190b3AnID8gdGhpcy5sYXlvdXQudG9wTGFuZVkgOiB0aGlzLmxheW91dC5ib3RMYW5lWTtcbiAgICAgICAgcC5yb3V0ZVByb2dyZXNzICs9IGR0ICogMS40NTtcbiAgICAgICAgY29uc3QgdCA9IE1hdGgubWluKDEsIHAucm91dGVQcm9ncmVzcyk7XG4gICAgICAgIGNvbnN0IGVhc2UgPSAxIC0gTWF0aC5wb3coMSAtIHQsIDIpO1xuICAgICAgICBwLnggPSBQaGFzZXIuTWF0aC5MaW5lYXIocC5yb3V0ZVN0YXJ0WCwgdGhpcy5sYXlvdXQuZXhpdFgsIGVhc2UpO1xuICAgICAgICBwLnkgPSBQaGFzZXIuTWF0aC5MaW5lYXIocC5yb3V0ZVN0YXJ0WSwgdGFyZ2V0WSwgTWF0aC5taW4oMSwgZWFzZSAqIDEuNTUpKTtcbiAgICAgICAgcC5zcHJpdGUuc2V0Um90YXRpb24ocC5zcHJpdGUucm90YXRpb24gKyBkdCAqIChwLnN0YXRlID09PSAncm91dGluZ190b3AnID8gMS4yIDogMy4yKSk7XG5cbiAgICAgICAgaWYgKHAucm91dGVQcm9ncmVzcyA+PSAxKSB7XG4gICAgICAgICAgcC5zcHJpdGUuZGVzdHJveSgpO1xuICAgICAgICAgIHAuaGFsby5kZXN0cm95KCk7XG4gICAgICAgICAgcC5sYWJlbEJnLmRlc3Ryb3koKTtcbiAgICAgICAgICBwLmxhYmVsVGV4dC5kZXN0cm95KCk7XG4gICAgICAgICAgdGhpcy5wYXJ0aWNsZXMuc3BsaWNlKGksIDEpO1xuICAgICAgICAgIGNvbnRpbnVlO1xuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIGNvbnN0IGRlZiA9IFBBUlRJQ0xFX0RFRlNbcC5raW5kXTtcbiAgICAgIGNvbnN0IGxhYmVsT2Zmc2V0WSA9IE1hdGgubWF4KDMwLCBkZWYuZGlzcGxheVNpemUgKiB0aGlzLmxheW91dC5zY2FsZSAqIDAuNTYpO1xuICAgICAgcC5zcHJpdGUuc2V0UG9zaXRpb24ocC54LCBwLnkpO1xuICAgICAgcC5oYWxvLnNldFBvc2l0aW9uKHAueCwgcC55KTtcbiAgICAgIHAubGFiZWxCZy5zZXRQb3NpdGlvbihwLngsIHAueSArIGxhYmVsT2Zmc2V0WSk7XG4gICAgICBwLmxhYmVsVGV4dC5zZXRQb3NpdGlvbihwLngsIHAueSArIGxhYmVsT2Zmc2V0WSk7XG4gICAgfVxuXG4gICAgLy8gVXBkYXRlIGhpc3RhbWluZSBjbG91ZHNcbiAgICBmb3IgKGxldCBpID0gdGhpcy5jbG91ZHMubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IGMgPSB0aGlzLmNsb3Vkc1tpXTtcbiAgICAgIGMubGlmZSArPSBkdDtcbiAgICAgIGNvbnN0IHQgPSBNYXRoLm1pbigxLCBjLmxpZmUgLyBjLm1heExpZmUpO1xuICAgICAgYy5jaXJjbGUueCArPSBjLnZ4ICogZHQgKiAoMSAtIHQgKiAwLjYpO1xuICAgICAgYy5jaXJjbGUueSArPSBjLnZ5ICogZHQgKiAoMSAtIHQgKiAwLjYpO1xuICAgICAgYy5jaXJjbGUuc2V0U2NhbGUoUGhhc2VyLk1hdGguTGluZWFyKGMuc3RhcnRTY2FsZSwgYy5lbmRTY2FsZSwgdCkpO1xuICAgICAgYy5jaXJjbGUuc2V0QWxwaGEoKDEgLSB0KSAqIDAuNzIpO1xuICAgICAgaWYgKGMubGlmZSA+PSBjLm1heExpZmUpIHtcbiAgICAgICAgYy5jaXJjbGUuZGVzdHJveSgpO1xuICAgICAgICB0aGlzLmNsb3Vkcy5zcGxpY2UoaSwgMSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gVXBkYXRlIGNhbG0gd2F2ZSByaW5nc1xuICAgIGZvciAobGV0IGkgPSB0aGlzLmNhbG1SaW5ncy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3QgciA9IHRoaXMuY2FsbVJpbmdzW2ldO1xuICAgICAgci5saWZlICs9IGR0O1xuICAgICAgY29uc3QgdCA9IE1hdGgubWluKDEsIHIubGlmZSAvIHIubWF4TGlmZSk7XG4gICAgICByLnJpbmcuc2V0UmFkaXVzKFBoYXNlci5NYXRoLkxpbmVhcigzNiwgci5tYXhSYWRpdXMsIDEgLSBNYXRoLnBvdygxIC0gdCwgMykpKTtcbiAgICAgIHIucmluZy5zZXRBbHBoYSgxIC0gdCk7XG4gICAgICBpZiAoci5saWZlID49IHIubWF4TGlmZSkge1xuICAgICAgICByLnJpbmcuZGVzdHJveSgpO1xuICAgICAgICB0aGlzLmNhbG1SaW5ncy5zcGxpY2UoaSwgMSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gVXBkYXRlIGZsb2F0aW5nIGJhbm5lcnNcbiAgICBmb3IgKGxldCBpID0gdGhpcy5iYW5uZXJzLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCBiID0gdGhpcy5iYW5uZXJzW2ldO1xuICAgICAgYi5saWZlICs9IGR0O1xuICAgICAgYi50ZXh0LnkgKz0gYi52eSAqIGR0O1xuICAgICAgY29uc3QgdCA9IGIubGlmZSAvIGIubWF4TGlmZTtcbiAgICAgIGIudGV4dC5zZXRBbHBoYSh0ID4gMC42NSA/IE1hdGgubWF4KDAsIDEgLSAodCAtIDAuNjUpIC8gMC4zNSkgOiAxKTtcbiAgICAgIGlmIChiLmxpZmUgPj0gYi5tYXhMaWZlKSB7XG4gICAgICAgIGIudGV4dC5kZXN0cm95KCk7XG4gICAgICAgIHRoaXMuYmFubmVycy5zcGxpY2UoaSwgMSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gUmVkcmF3IGR5bmFtaWMgb3JnYW5pYyB2ZWN0b3IgbGF5ZXJzXG4gICAgdGhpcy5kcmF3Q2hhbm5lbEFuZExhbmVzKCk7XG4gICAgdGhpcy5kcmF3R2F0ZURpdmVydGVyKCk7XG4gICAgdGhpcy5kcmF3TWFzdFJlY2VwdG9yc0FuZFJpbmcoKTtcbiAgICB0aGlzLmRyYXdBaXJ3YXlTd2VsbCgpO1xuICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnKSB7XG4gICAgICB0aGlzLmRyYXdIdWRQYW5lbHMoKTtcbiAgICAgIHRoaXMuZHJhd0NhbG1QdWxzZUJ1dHRvbigpO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBzZXRQYXVzZWQodmFsOiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy5wYXVzZWQgPSB2YWw7XG4gIH1cblxuICBwdWJsaWMgZ2V0U25hcHNob3QoKTogR2FtZVN0YXRlU25hcHNob3Qge1xuICAgIGNvbnN0IHdhdmVDZmcgPSBnZXRXYXZlQ29uZmlnKHRoaXMud2F2ZSk7XG4gICAgcmV0dXJuIHtcbiAgICAgIHNjcmVlbjogdGhpcy5zY3JlZW4sXG4gICAgICBzY29yZTogdGhpcy5zY29yZSxcbiAgICAgIGJlc3RTY29yZTogTWF0aC5tYXgodGhpcy5yZWNvcmQuYmVzdFNjb3JlLCB0aGlzLnNjb3JlKSxcbiAgICAgIGxpdmVzOiBNYXRoLmNlaWwodGhpcy5wYXRpZW5jZSAvIDIwKSxcbiAgICAgIHBhdGllbmNlOiBNYXRoLnJvdW5kKHRoaXMucGF0aWVuY2UpLFxuICAgICAgbWF4UGF0aWVuY2U6IHRoaXMubWF4UGF0aWVuY2UsXG4gICAgICB3YXZlOiB0aGlzLndhdmUsXG4gICAgICB3YXZlVGl0bGU6IHdhdmVDZmcudGl0bGUsXG4gICAgICB3YXZlUHJvZ3Jlc3M6IHRoaXMud2F2ZVByb2dyZXNzLFxuICAgICAgd2F2ZVRhcmdldDogd2F2ZUNmZy50YXJnZXRTb3J0cyxcbiAgICAgIHN0cmVhazogdGhpcy5zdHJlYWssXG4gICAgICBjYWxtQm9udXNBY3RpdmU6IHRoaXMuaXNDYWxtQm9udXNBY3RpdmUoKSxcbiAgICAgIGRlc2Vuc2l0aXphdGlvbjogTWF0aC5yb3VuZCh0aGlzLmRlc2Vuc2l0aXphdGlvbiksXG4gICAgICB0b2xlcmFuY2VMZXZlbDogdGhpcy50b2xlcmFuY2VMZXZlbCxcbiAgICAgIG1hc3RTZW5zaXRpdml0eTogTWF0aC5yb3VuZCh0aGlzLm1hc3RTZW5zaXRpdml0eSksXG4gICAgICBnYXRlTGFuZTogdGhpcy5nYXRlTGFuZSxcbiAgICAgIHNvcnRlZENvcnJlY3Q6IHRoaXMuc29ydGVkQ29ycmVjdCxcbiAgICAgIHNvcnRlZFdyb25nOiB0aGlzLnNvcnRlZFdyb25nLFxuICAgICAgYWN0aXZlUGFydGljbGVzOiB0aGlzLnBhcnRpY2xlcy5sZW5ndGgsXG4gICAgICBwbGF5ZXI6IHtcbiAgICAgICAgZ2F0ZUxhbmU6IHRoaXMuZ2F0ZUxhbmUsXG4gICAgICAgIHRvbGVyYW5jZUxldmVsOiB0aGlzLnRvbGVyYW5jZUxldmVsLFxuICAgICAgICBjYWxtQm9udXNBY3RpdmU6IHRoaXMuaXNDYWxtQm9udXNBY3RpdmUoKSxcbiAgICAgIH0sXG4gICAgfTtcbiAgfVxufVxuIiwgImltcG9ydCB0eXBlIHsgUGFydGljbGVEZWZpbml0aW9uLCBQYXJ0aWNsZUtpbmQsIFBlcnNpc3RlbnRSZWNvcmQsIFdhdmVDb25maWcgfSBmcm9tICcuL3R5cGVzJztcblxuZXhwb3J0IGNvbnN0IERFRkFVTFRfUkVDT1JEOiBQZXJzaXN0ZW50UmVjb3JkID0ge1xuICBzY2hlbWFWZXJzaW9uOiAxLFxuICBiZXN0U2NvcmU6IDAsXG4gIGhpZ2hlc3RXYXZlOiAxLFxuICBiZXN0VG9sZXJhbmNlTGV2ZWw6IDEsXG59O1xuXG5leHBvcnQgY29uc3QgUEFSVElDTEVfREVGUzogUmVjb3JkPFBhcnRpY2xlS2luZCwgUGFydGljbGVEZWZpbml0aW9uPiA9IHtcbiAgcG9sbGVuOiB7XG4gICAga2luZDogJ3BvbGxlbicsXG4gICAgbmFtZTogJ0dvbGRlbiBQb2xsZW4nLFxuICAgIHNob3J0TGFiZWw6ICdQT0xMRU4nLFxuICAgIHRleHR1cmVLZXk6ICdwb2xsZW4nLFxuICAgIGlzVGhyZWF0OiBmYWxzZSxcbiAgICBkaXNwbGF5U2l6ZTogNjgsXG4gICAgc291cmNlQm9keVdpZHRoOiAyNDcsXG4gICAgYWNjZW50Q29sb3I6IDB4ZmZkNTRmLFxuICAgIHBvaW50czogMTAwLFxuICB9LFxuICBwZWFudXQ6IHtcbiAgICBraW5kOiAncGVhbnV0JyxcbiAgICBuYW1lOiAnUGVhbnV0IFByb3RlaW4nLFxuICAgIHNob3J0TGFiZWw6ICdQRUFOVVQnLFxuICAgIHRleHR1cmVLZXk6ICdwZWFudXQnLFxuICAgIGlzVGhyZWF0OiBmYWxzZSxcbiAgICBkaXNwbGF5U2l6ZTogNzAsXG4gICAgc291cmNlQm9keVdpZHRoOiAyMzYsXG4gICAgYWNjZW50Q29sb3I6IDB4ZmZiNzRkLFxuICAgIHBvaW50czogMTEwLFxuICB9LFxuICBkYW5kZXI6IHtcbiAgICBraW5kOiAnZGFuZGVyJyxcbiAgICBuYW1lOiAnUGV0IERhbmRlcicsXG4gICAgc2hvcnRMYWJlbDogJ0RBTkRFUicsXG4gICAgdGV4dHVyZUtleTogJ2RhbmRlcicsXG4gICAgaXNUaHJlYXQ6IGZhbHNlLFxuICAgIGRpc3BsYXlTaXplOiA3MixcbiAgICBzb3VyY2VCb2R5V2lkdGg6IDI0NyxcbiAgICBhY2NlbnRDb2xvcjogMHhiM2U1ZmMsXG4gICAgcG9pbnRzOiAxMTUsXG4gIH0sXG4gIHBhdGhvZ2VuOiB7XG4gICAga2luZDogJ3BhdGhvZ2VuJyxcbiAgICBuYW1lOiAnU3Bpa3kgUGF0aG9nZW4nLFxuICAgIHNob3J0TGFiZWw6ICdQQVRIT0dFTicsXG4gICAgdGV4dHVyZUtleTogJ3BhdGhvZ2VuJyxcbiAgICBpc1RocmVhdDogdHJ1ZSxcbiAgICBkaXNwbGF5U2l6ZTogNzgsXG4gICAgc291cmNlQm9keVdpZHRoOiAyMTAsXG4gICAgYWNjZW50Q29sb3I6IDB4ZmYzZDcxLFxuICAgIHBvaW50czogMTI1LFxuICB9LFxuICBoZWxtaW50aDoge1xuICAgIGtpbmQ6ICdoZWxtaW50aCcsXG4gICAgbmFtZTogJ0hlbG1pbnRoIFBhcmFzaXRlJyxcbiAgICBzaG9ydExhYmVsOiAnSEVMTUlOVEgnLFxuICAgIHRleHR1cmVLZXk6ICdoZWxtaW50aCcsXG4gICAgaXNUaHJlYXQ6IHRydWUsXG4gICAgZGlzcGxheVNpemU6IDg0LFxuICAgIHNvdXJjZUJvZHlXaWR0aDogMjE4LFxuICAgIGFjY2VudENvbG9yOiAweGM1NDJmNSxcbiAgICBwb2ludHM6IDE0MCxcbiAgfSxcbn07XG5cbmV4cG9ydCBjb25zdCBXQVZFUzogV2F2ZUNvbmZpZ1tdID0gW1xuICB7XG4gICAgd2F2ZU51bWJlcjogMSxcbiAgICB0aXRsZTogJ1NwcmluZyBCcmVlemUnLFxuICAgIHN1YnRpdGxlOiAnR29sZGVuIFBvbGxlbiAmIFNwaWt5IFBhdGhvZ2VucycsXG4gICAgdGFyZ2V0U29ydHM6IDEyLFxuICAgIGJhc2VTcGVlZDogMTY1LFxuICAgIHNwYXduSW50ZXJ2YWxNczogMTg1MCxcbiAgICBzZW5zaXRpdml0eVJpc2VQZXJTZWM6IDEuOCxcbiAgICBhbGxvd2VkS2luZHM6IFsncG9sbGVuJywgJ3BhdGhvZ2VuJ10sXG4gICAgdGhyZWF0UmF0aW86IDAuNDIsXG4gIH0sXG4gIHtcbiAgICB3YXZlTnVtYmVyOiAyLFxuICAgIHRpdGxlOiAnUGljbmljIFBlcmlsJyxcbiAgICBzdWJ0aXRsZTogJ1BlYW51dCBQcm90ZWlucyAmIEhlbG1pbnRoIFBhcmFzaXRlcycsXG4gICAgdGFyZ2V0U29ydHM6IDE2LFxuICAgIGJhc2VTcGVlZDogMTk1LFxuICAgIHNwYXduSW50ZXJ2YWxNczogMTU4MCxcbiAgICBzZW5zaXRpdml0eVJpc2VQZXJTZWM6IDIuMyxcbiAgICBhbGxvd2VkS2luZHM6IFsncG9sbGVuJywgJ3BlYW51dCcsICdwYXRob2dlbicsICdoZWxtaW50aCddLFxuICAgIHRocmVhdFJhdGlvOiAwLjQ1LFxuICB9LFxuICB7XG4gICAgd2F2ZU51bWJlcjogMyxcbiAgICB0aXRsZTogJ0RhbmRlciBEcmlmdCcsXG4gICAgc3VidGl0bGU6ICdQZXQgRGFuZGVyICYgTWl4ZWQgQmlvLVRocmVhdHMnLFxuICAgIHRhcmdldFNvcnRzOiAyMCxcbiAgICBiYXNlU3BlZWQ6IDIyMixcbiAgICBzcGF3bkludGVydmFsTXM6IDEzNjAsXG4gICAgc2Vuc2l0aXZpdHlSaXNlUGVyU2VjOiAyLjgsXG4gICAgYWxsb3dlZEtpbmRzOiBbJ3BvbGxlbicsICdwZWFudXQnLCAnZGFuZGVyJywgJ3BhdGhvZ2VuJywgJ2hlbG1pbnRoJ10sXG4gICAgdGhyZWF0UmF0aW86IDAuNDcsXG4gIH0sXG4gIHtcbiAgICB3YXZlTnVtYmVyOiA0LFxuICAgIHRpdGxlOiAnUGVhayBCbG9vbSBSdXNoJyxcbiAgICBzdWJ0aXRsZTogJ1JhcGlkIFNwcmluZyBQb2xsZW4gU3VyZ2UhJyxcbiAgICB0YXJnZXRTb3J0czogMjQsXG4gICAgYmFzZVNwZWVkOiAyNDgsXG4gICAgc3Bhd25JbnRlcnZhbE1zOiAxMTYwLFxuICAgIHNlbnNpdGl2aXR5UmlzZVBlclNlYzogMy4zLFxuICAgIGFsbG93ZWRLaW5kczogWydwb2xsZW4nLCAncGVhbnV0JywgJ2RhbmRlcicsICdwYXRob2dlbicsICdoZWxtaW50aCddLFxuICAgIHRocmVhdFJhdGlvOiAwLjQ4LFxuICB9LFxuXTtcblxuZXhwb3J0IGZ1bmN0aW9uIGdldFdhdmVDb25maWcod2F2ZU51bWJlcjogbnVtYmVyKTogV2F2ZUNvbmZpZyB7XG4gIGlmICh3YXZlTnVtYmVyIDw9IFdBVkVTLmxlbmd0aCkge1xuICAgIHJldHVybiBXQVZFU1t3YXZlTnVtYmVyIC0gMV07XG4gIH1cbiAgY29uc3QgZXh0cmEgPSB3YXZlTnVtYmVyIC0gV0FWRVMubGVuZ3RoO1xuICByZXR1cm4ge1xuICAgIHdhdmVOdW1iZXIsXG4gICAgdGl0bGU6IGBFbmRsZXNzIEJsb29tICR7d2F2ZU51bWJlcn1gLFxuICAgIHN1YnRpdGxlOiAnU3VzdGFpbmVkIFRvbGVyYW5jZSBNYXN0ZXJ5JyxcbiAgICB0YXJnZXRTb3J0czogMjQgKyBleHRyYSAqIDQsXG4gICAgYmFzZVNwZWVkOiBNYXRoLm1pbigzNDAsIDI1NSArIGV4dHJhICogMTYpLFxuICAgIHNwYXduSW50ZXJ2YWxNczogTWF0aC5tYXgoNzYwLCAxMTAwIC0gZXh0cmEgKiA2NSksXG4gICAgc2Vuc2l0aXZpdHlSaXNlUGVyU2VjOiBNYXRoLm1pbig1LjIsIDMuNCArIGV4dHJhICogMC4zNSksXG4gICAgYWxsb3dlZEtpbmRzOiBbJ3BvbGxlbicsICdwZWFudXQnLCAnZGFuZGVyJywgJ3BhdGhvZ2VuJywgJ2hlbG1pbnRoJ10sXG4gICAgdGhyZWF0UmF0aW86IDAuNDgsXG4gIH07XG59XG5cbi8qKlxuICogTWFzdCBDZWxsIHRleHR1cmUgYm9keSBwaXhlbCBoZWlnaHRzIGZyb20gYXNzZXQgZ2VuZXJhdGlvbiBtZXRhZGF0YSBzb1xuICogdGV4dHVyZSBzd2FwcyBzdGF5IGF0IDE6MSB2aXN1YWwgc2NhbGUuXG4gKi9cbmV4cG9ydCBjb25zdCBNQVNUX0NFTExfQk9EWV9IRUlHSFRTOiBSZWNvcmQ8c3RyaW5nLCBudW1iZXI+ID0ge1xuICBtYXN0X2NlbGw6IDMwMSxcbiAgbWFzdF9jZWxsX2NhbG06IDIzNCxcbiAgbWFzdF9jZWxsX2FsYXJtOiAyODksXG59O1xuIl0sCiAgIm1hcHBpbmdzIjogIjs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7QUFBQTtBQUFBO0FBQUEsYUFBTyxVQUFVLFdBQVc7QUFBQTtBQUFBOzs7QUNBNUIsTUFBQUEsaUJBQW1COzs7QUNBbkIsc0JBQW1COzs7QUM0RG5CLE1BQU0sMEJBQTBCO0FBR2hDLE1BQU0sbUJBQW1CLG9CQUFJLFFBQTJCO0FBRXhELFdBQVMsZ0JBQThDO0FBQ3JELFdBQVEsV0FBK0M7QUFBQSxFQUN6RDtBQUVBLFdBQVMsZ0JBQ1AsU0FDQSxJQUNZO0FBQ1osUUFBSSxpQkFBaUIsSUFBSSxPQUFPLEdBQUc7QUFDakMsYUFBTyxRQUFRLE9BQU8sSUFBSSxNQUFNLHdCQUF3QixDQUFDO0FBQUEsSUFDM0Q7QUFDQSxXQUFPLElBQUksUUFBVyxDQUFDLFNBQVMsV0FBVztBQUN6QyxVQUFJLFVBQVU7QUFDZCxZQUFNLFFBQVEsV0FBVyxNQUFNO0FBQzdCLFlBQUksUUFBUztBQUNiLGtCQUFVO0FBQ1YseUJBQWlCLElBQUksT0FBTztBQUM1QixnQkFBUTtBQUFBLFVBQ047QUFBQSxRQUNGO0FBQ0EsZUFBTyxJQUFJLE1BQU0sd0JBQXdCLENBQUM7QUFBQSxNQUM1QyxHQUFHLHVCQUF1QjtBQUUxQixjQUFRLFFBQVEsRUFDYixLQUFLLEVBQUUsRUFDUDtBQUFBLFFBQ0MsQ0FBQyxVQUFVO0FBQ1QsdUJBQWEsS0FBSztBQUNsQixjQUFJLENBQUMsU0FBUztBQUNaLHNCQUFVO0FBQ1Ysb0JBQVEsS0FBSztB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QUEsSUFDSDtBQUFBLEVBQ0YsQ0FBQztBQUVELFdBQVMsZUFBaUM7QUFDeEMsVUFBTSxRQUFRLEtBQUssT0FBTyxTQUFTLFdBQVc7QUFDOUMsV0FBTyxTQUFTLE1BQU0sTUFBTSxTQUFTLElBQUksUUFBUTtBQUFBLEVBQ25EO0FBRUEsU0FBTyxPQUFPO0FBQUEsSUFDWixJQUFJLFFBQTJCO0FBQzdCLFlBQU0sUUFBUSxhQUFhO0FBQzNCLGFBQU8sUUFBUSxNQUFNLFlBQVksSUFBSTtBQUFBLElBQ3ZDO0FBQUEsSUFDQSxJQUFJLFNBQXVCO0FBQ3pCLFlBQU0sUUFBUSxhQUFhO0FBQzNCLFVBQUksQ0FBQyxNQUFPO0FBQ1osWUFBTSxRQUFRLEtBQUssSUFBSSxHQUFHLEtBQUssTUFBTSxVQUFVLEVBQUUsQ0FBQztBQUNsRCxZQUFNLEtBQUssVUFBVTtBQUNyQixlQUFTLElBQUksR0FBRyxJQUFJLE9BQU8sS0FBSztBQUM5QixjQUFNLGVBQWUsRUFBRTtBQUFBLE1BQ3pCO0FBQUEsSUFDRjtBQUFBLElBQ0EsUUFBYztBQUNaLG1CQUFhLEdBQUcsVUFBVSxJQUFJO0FBQUEsSUFDaEM7QUFBQSxJQUNBLFNBQWU7QUFDYixtQkFBYSxHQUFHLFVBQVUsS0FBSztBQUFBLElBQ2pDO0FBQUEsSUFDQSxZQUFrQjtBQUNoQixtQkFBYSxHQUFHLFlBQVk7QUFBQSxJQUM5QjtBQUFBLElBQ0EsUUFBUSxNQUF3QjtBQUM5QixtQkFBYSxHQUFHLFFBQVEsSUFBSTtBQUFBLElBQzlCO0FBQUEsSUFDQSxtQkFBNEI7QUFDMUIsYUFBTyxhQUFhLEdBQUcsaUJBQWlCLEtBQUs7QUFBQSxJQUMvQztBQUFBLEVBQ0Y7IiwKICAibmFtZXMiOiBbImltcG9ydF9waGFzZXIiLCAiUGhhc2VyIiwgImltcG9ydF9waGFzZXIiLCAiUGhhc2VyIiwgIlBoYXNlciJdCn0K
