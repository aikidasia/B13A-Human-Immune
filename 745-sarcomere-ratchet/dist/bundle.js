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

  // ../tmp/pf-build-phaser-shim-6g67pF/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-6g67pF/phaser-global-shim.cjs"(exports, module) {
      module.exports = globalThis.Phaser;
    }
  });

  // src/main.ts
  var import_phaser2 = __toESM(require_phaser_global_shim());

  // src/config.ts
  var MAX_UPGRADE_LEVEL = 5;
  var DEFAULT_SAVE = {
    schemaVersion: 1,
    bioPoints: 40,
    fastTwitchPct: 35,
    selectedChallenge: "marathon",
    upgrades: {
      atpBooster: 0,
      capillaryNetwork: 0,
      calciumChannel: 0
    },
    bestScores: {
      marathon: 0,
      sprint: 0,
      precision: 0
    },
    completedChallenges: []
  };
  var CHALLENGES = {
    marathon: {
      id: "marathon",
      name: "Endurance Trek (42km)",
      shortLabel: "42km Trek",
      tag: "ENDURANCE \u2022 SLOW-TWITCH",
      description: "Pace a 42km marathon across sliding actin tracks. Clear lactic acid surges and stabilize sudden ATP drops.",
      recommendedMix: "Best: 15%\u201340% Fast-Twitch",
      unitLabel: "km",
      targetValue: 42,
      worldDistanceGoal: 8400,
      rhythmPeriodSec: 1.18,
      lactateSurgeInterval: 7.5,
      atpDropInterval: 10.5,
      baseTrackGap: 110,
      maxLives: 3
    },
    sprint: {
      id: "sprint",
      name: "100m Explosive Sprint",
      shortLabel: "100m Sprint",
      tag: "POWER \u2022 FAST-TWITCH",
      description: "Fire explosive myosin power-strokes across wide actin gaps. Huge propulsion, intense ATP burn.",
      recommendedMix: "Best: 65%\u201395% Fast-Twitch",
      unitLabel: "m",
      targetValue: 100,
      worldDistanceGoal: 5400,
      rhythmPeriodSec: 0.86,
      lactateSurgeInterval: 6,
      atpDropInterval: 8.5,
      baseTrackGap: 165,
      maxLives: 3
    },
    precision: {
      id: "precision",
      name: "Precision Watchmaking",
      shortLabel: "Watchmaking",
      tag: "CONTROL \u2022 MICRO-RATCHET",
      description: "Calibrate 10 delicate escapement gears with gentle Ca\xB2\u207A pulls. Over-pulling or missing the sweet spot rattles the gear.",
      recommendedMix: "Best: 10%\u201335% Fast-Twitch",
      unitLabel: "gears",
      targetValue: 10,
      worldDistanceGoal: 3e3,
      rhythmPeriodSec: 1.32,
      lactateSurgeInterval: 9.5,
      atpDropInterval: 13,
      baseTrackGap: 90,
      maxLives: 3
    }
  };
  var UPGRADE_DEFS = [
    {
      key: "atpBooster",
      name: "ATP Boosters",
      description: "Mitochondrial density upgrade: +22% ATP regeneration & stronger ATP orb recovery per level.",
      baseCost: 35,
      costStep: 30
    },
    {
      key: "capillaryNetwork",
      name: "Capillary Networks",
      description: "Vascular oxygenation upgrade: -14% lactic acid buildup & faster Capillary Flush cooldown.",
      baseCost: 40,
      costStep: 35
    },
    {
      key: "calciumChannel",
      name: "Calcium Channels",
      description: "Sarcoplasmic reticulum boost: wider Perfect Sync window & +10% ratchet propulsion efficiency.",
      baseCost: 45,
      costStep: 35
    }
  ];
  function getUpgradeCost(def, currentLevel) {
    return def.baseCost + currentLevel * def.costStep;
  }
  function computeFiberStats(fastTwitchPct, upgrades) {
    const f = Math.max(0, Math.min(100, fastTwitchPct)) / 100;
    const s = 1 - f;
    const atpLvl = upgrades.atpBooster;
    const capLvl = upgrades.capillaryNetwork;
    const caLvl = upgrades.calciumChannel;
    const launchForceX = (255 + f * 225) * (1 + caLvl * 0.08);
    const launchForceY = 395 + f * 125;
    const atpCostPerPull = (8.5 + f * 12.5) * (1 - caLvl * 0.04);
    const atpRegenPerSec = (11.5 + s * 10.5) * (1 + atpLvl * 0.22);
    const lactatePerPull = (3.8 + f * 8.2) * Math.max(0.35, 1 - capLvl * 0.14);
    const lactateDecayPerSec = (2.8 + s * 4.4) * (1 + capLvl * 0.16);
    const flushCooldownSec = Math.max(2.2, 5.2 - capLvl * 0.55);
    const syncWindowHalf = Math.min(0.27, 0.125 + s * 0.065 + caLvl * 0.016);
    return {
      fastTwitchPct: Math.round(f * 100),
      slowTwitchPct: Math.round(s * 100),
      powerRating: Math.min(100, Math.round(35 + f * 58 + caLvl * 4)),
      enduranceRating: Math.min(100, Math.round(28 + s * 62 + capLvl * 5)),
      atpRegenRating: Math.min(100, Math.round(30 + s * 45 + atpLvl * 9)),
      precisionRating: Math.min(100, Math.round(32 + s * 56 + caLvl * 5)),
      launchForceX,
      launchForceY,
      atpCostPerPull,
      atpRegenPerSec,
      lactatePerPull,
      lactateDecayPerSec,
      flushCooldownSec,
      syncWindowHalf
    };
  }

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
    mgr;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.mgr = createAudio({
        bgmVolume: 0.34,
        sfxVolume: 0.72,
        muteStorageKey: "sarcomere_ratchet_mute",
        defaultSfxMinGapMs: 45
      });
    }
    async preload() {
      if (this.loaded) return;
      this.loaded = true;
      await this.mgr.load({
        bgm: "assets/audio/bgm_pulse.mp3",
        calcium: "assets/audio/sfx_calcium.wav",
        ratchet: "assets/audio/sfx_ratchet.wav",
        atp: "assets/audio/sfx_atp.wav",
        lactate_warn: "assets/audio/sfx_lactate_warn.wav",
        lactate_clear: "assets/audio/sfx_lactate_clear.wav",
        atp_drop: "assets/audio/sfx_atp_drop.wav",
        win: "assets/audio/sfx_round_win.wav",
        fail: "assets/audio/sfx_round_fail.wav",
        ui: "assets/audio/sfx_ui.wav"
      });
    }
    unlockAndStartBgm() {
      this.mgr.unlock();
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.mgr.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 600 });
      }
    }
    toggleMute() {
      this.mgr.unlock();
      return this.mgr.toggleMute();
    }
    isMuted() {
      return this.mgr.isMuted();
    }
    playCalcium() {
      this.mgr.playSfx("calcium", { volume: 0.75, jitter: 0.06 });
    }
    playPerfectRatchet() {
      this.mgr.playSfx("ratchet", { volume: 0.85, jitter: 0.04 });
    }
    playAtp() {
      this.mgr.playSfx("atp", { volume: 0.78, jitter: 0.08 });
    }
    playLactateWarn() {
      this.mgr.playSfx("lactate_warn", { volume: 0.72, minGapMs: 400 });
    }
    playLactateClear() {
      this.mgr.playSfx("lactate_clear", { volume: 0.82 });
    }
    playAtpDrop() {
      this.mgr.playSfx("atp_drop", { volume: 0.8, minGapMs: 500 });
    }
    playWin() {
      this.mgr.playSfx("win", { volume: 0.9 });
    }
    playFail() {
      this.mgr.playSfx("fail", { volume: 0.85 });
    }
    playUi() {
      this.mgr.playSfx("ui", { volume: 0.55, jitter: 0.04 });
    }
  };
  var gameAudio = new GameAudio();

  // src/storage.ts
  var SAVE_KEY = "sarcomere_save_v1";
  function clampInt(val, min, max, fallback) {
    const n = typeof val === "number" && Number.isFinite(val) ? Math.round(val) : fallback;
    return Math.max(min, Math.min(max, n));
  }
  async function loadPlayerSave() {
    const raw = await loadState(SAVE_KEY, null);
    if (!raw || typeof raw !== "object") {
      return structuredClone(DEFAULT_SAVE);
    }
    const u = raw.upgrades && typeof raw.upgrades === "object" ? raw.upgrades : {};
    const best = raw.bestScores && typeof raw.bestScores === "object" ? raw.bestScores : {};
    const validChallenge = raw.selectedChallenge === "sprint" || raw.selectedChallenge === "precision" ? raw.selectedChallenge : "marathon";
    return {
      schemaVersion: 1,
      bioPoints: clampInt(raw.bioPoints, 0, 999999, DEFAULT_SAVE.bioPoints),
      fastTwitchPct: clampInt(raw.fastTwitchPct, 0, 100, DEFAULT_SAVE.fastTwitchPct),
      selectedChallenge: validChallenge,
      upgrades: {
        atpBooster: clampInt(u.atpBooster, 0, MAX_UPGRADE_LEVEL, 0),
        capillaryNetwork: clampInt(u.capillaryNetwork, 0, MAX_UPGRADE_LEVEL, 0),
        calciumChannel: clampInt(u.calciumChannel, 0, MAX_UPGRADE_LEVEL, 0)
      },
      bestScores: {
        marathon: clampInt(best.marathon, 0, 999999, 0),
        sprint: clampInt(best.sprint, 0, 999999, 0),
        precision: clampInt(best.precision, 0, 999999, 0)
      },
      completedChallenges: Array.isArray(raw.completedChallenges) ? raw.completedChallenges.filter((c) => c === "marathon" || c === "sprint" || c === "precision") : []
    };
  }
  async function persistPlayerSave(data) {
    await saveState(SAVE_KEY, data);
  }
  function bindAutoSave(getSnapshot) {
    return registerAutoSave(() => ({ [SAVE_KEY]: getSnapshot() }), { intervalMs: 12e3 });
  }

  // src/ui.ts
  var GameUI = class {
    cb;
    save;
    hudEl = document.getElementById("hud");
    overlayTitle = document.getElementById("overlay-title");
    overlaySummary = document.getElementById("overlay-summary");
    fatigueTint = document.getElementById("fatigue-tint");
    sliderEl = document.getElementById("fiber-slider");
    mixSlowEl = document.getElementById("mix-slow-pct");
    mixFastEl = document.getElementById("mix-fast-pct");
    titleBioEl = document.getElementById("title-biopoints");
    summaryBioEl = document.getElementById("summary-biopoints");
    challengeGrid = document.getElementById("challenge-grid");
    upgradeGrid = document.getElementById("upgrade-grid");
    // Stat bars on title screen
    statPowerVal = document.getElementById("stat-power-val");
    statPowerBar = document.getElementById("stat-power-bar");
    statEndurVal = document.getElementById("stat-endur-val");
    statEndurBar = document.getElementById("stat-endur-bar");
    statAtpVal = document.getElementById("stat-atp-val");
    statAtpBar = document.getElementById("stat-atp-bar");
    statPrecVal = document.getElementById("stat-prec-val");
    statPrecBar = document.getElementById("stat-prec-bar");
    // HUD elements
    hudAtpVal = document.getElementById("hud-atp-val");
    hudAtpFill = document.getElementById("hud-atp-fill");
    hudLacVal = document.getElementById("hud-lactate-val");
    hudLacFill = document.getElementById("hud-lactate-fill");
    hudProgLabel = document.getElementById("hud-prog-label");
    hudProgVal = document.getElementById("hud-prog-val");
    hudProgFill = document.getElementById("hud-prog-fill");
    hudMixVal = document.getElementById("hud-mix-val");
    hudComboVal = document.getElementById("hud-combo-val");
    hudScoreVal = document.getElementById("hud-score-val");
    hudAlert = document.getElementById("hud-alert");
    hudHint = document.getElementById("hud-hint");
    btnMute = document.getElementById("btn-mute");
    btnFlush = document.getElementById("btn-flush");
    btnStabilize = document.getElementById("btn-stabilize");
    btnPull = document.getElementById("btn-pull");
    subFlush = document.getElementById("sub-flush");
    subStabilize = document.getElementById("sub-stabilize");
    subPull = document.getElementById("sub-pull");
    // Summary elements
    summaryHeading = document.getElementById("summary-heading");
    summarySub = document.getElementById("summary-sub");
    summaryStats = document.getElementById("summary-stats");
    sumProgress = document.getElementById("sum-progress");
    sumSyncs = document.getElementById("sum-syncs");
    sumLactate = document.getElementById("sum-lactate");
    sumEarned = document.getElementById("sum-earned");
    alertTimer = null;
    isTouchDevice = false;
    constructor(initialSave, cb) {
      this.save = initialSave;
      this.cb = cb;
      this.isTouchDevice = window.matchMedia?.("(pointer: coarse)").matches ?? false;
      this.bindEvents();
      this.updateControlCopy();
      this.syncSetupFromSave();
    }
    bindEvents() {
      this.sliderEl.addEventListener("input", () => {
        const val = Number(this.sliderEl.value);
        this.cb.onChangeFiberMix(val);
      });
      document.getElementById("btn-start").addEventListener("click", () => {
        this.cb.onStartTrial();
      });
      document.getElementById("btn-open-upgrades").addEventListener("click", () => {
        this.showUpgradeLabOnly();
      });
      document.getElementById("btn-menu").addEventListener("click", () => {
        this.cb.onReturnToSetup();
      });
      document.getElementById("btn-back-setup").addEventListener("click", () => {
        this.cb.onReturnToSetup();
      });
      document.getElementById("btn-retry").addEventListener("click", () => {
        this.cb.onRetryTrial();
      });
      this.btnMute.addEventListener("click", () => {
        const muted = this.cb.onToggleMute();
        this.setMuteLabel(muted);
      });
      const bindAction = (el, fn) => {
        el.addEventListener("pointerdown", (e) => {
          e.stopPropagation();
          e.preventDefault();
          fn();
        });
      };
      bindAction(this.btnPull, () => this.cb.onPull());
      bindAction(this.btnFlush, () => this.cb.onFlush());
      bindAction(this.btnStabilize, () => this.cb.onStabilize());
    }
    updateControlCopy() {
      if (this.isTouchDevice) {
        this.subPull.textContent = "TAP";
        this.subFlush.textContent = "CLEAR FATIGUE";
        this.subStabilize.textContent = "FIX ATP DROP";
        this.hudHint.textContent = "Tap CALCIUM PULL on cyan pulse ring";
      } else {
        this.subPull.textContent = "[SPACE / CLICK]";
        this.subFlush.textContent = "[E / D]";
        this.subStabilize.textContent = "[Q / A]";
        this.hudHint.textContent = "SPACE / CLICK on cyan pulse ring to ratchet forward";
      }
    }
    setMuteLabel(muted) {
      this.btnMute.textContent = muted ? "SFX OFF" : "SFX ON";
    }
    updateSave(save) {
      this.save = save;
      this.syncSetupFromSave();
      this.renderUpgrades();
    }
    syncSetupFromSave() {
      this.sliderEl.value = String(this.save.fastTwitchPct);
      const stats = computeFiberStats(this.save.fastTwitchPct, this.save.upgrades);
      this.mixSlowEl.textContent = `${stats.slowTwitchPct}%`;
      this.mixFastEl.textContent = `${stats.fastTwitchPct}%`;
      this.titleBioEl.textContent = String(this.save.bioPoints);
      this.summaryBioEl.textContent = String(this.save.bioPoints);
      this.statPowerVal.textContent = String(stats.powerRating);
      this.statPowerBar.style.width = `${stats.powerRating}%`;
      this.statEndurVal.textContent = String(stats.enduranceRating);
      this.statEndurBar.style.width = `${stats.enduranceRating}%`;
      this.statAtpVal.textContent = String(stats.atpRegenRating);
      this.statAtpBar.style.width = `${stats.atpRegenRating}%`;
      this.statPrecVal.textContent = String(stats.precisionRating);
      this.statPrecBar.style.width = `${stats.precisionRating}%`;
      this.renderChallenges();
    }
    renderChallenges() {
      const ids = ["marathon", "sprint", "precision"];
      this.challengeGrid.innerHTML = "";
      for (const id of ids) {
        const cfg = CHALLENGES[id];
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = `challenge-card${this.save.selectedChallenge === id ? " selected" : ""}`;
        const best = this.save.bestScores[id] || 0;
        const done = this.save.completedChallenges.includes(id);
        btn.innerHTML = `
        <span class="challenge-tag">${cfg.tag}</span>
        <span class="challenge-name">${cfg.name}${done ? " \u2713" : ""}</span>
        <span class="challenge-desc">${cfg.description}</span>
        <span class="challenge-rec">${cfg.recommendedMix}${best > 0 ? ` \u2022 Best ${best}` : ""}</span>
      `;
        btn.addEventListener("click", () => {
          this.cb.onSelectChallenge(id);
        });
        this.challengeGrid.appendChild(btn);
      }
    }
    renderUpgrades() {
      this.upgradeGrid.innerHTML = "";
      this.summaryBioEl.textContent = String(this.save.bioPoints);
      this.titleBioEl.textContent = String(this.save.bioPoints);
      for (const def of UPGRADE_DEFS) {
        const lvl = this.save.upgrades[def.key];
        const maxed = lvl >= MAX_UPGRADE_LEVEL;
        const cost = getUpgradeCost(def, lvl);
        const canBuy = !maxed && this.save.bioPoints >= cost;
        const card = document.createElement("div");
        card.className = "upgrade-card";
        card.innerHTML = `
        <div class="upgrade-title">${def.name}</div>
        <div class="upgrade-level">Level ${lvl} / ${MAX_UPGRADE_LEVEL}</div>
        <div class="upgrade-desc">${def.description}</div>
      `;
        const buyBtn = document.createElement("button");
        buyBtn.type = "button";
        buyBtn.className = "upgrade-buy";
        buyBtn.disabled = !canBuy;
        buyBtn.textContent = maxed ? "MAXED OUT" : `UPGRADE (${cost} BIO-PTS)`;
        buyBtn.addEventListener("click", () => {
          this.cb.onBuyUpgrade(def.key);
        });
        card.appendChild(buyBtn);
        this.upgradeGrid.appendChild(card);
      }
    }
    showTitle() {
      this.hudEl.classList.add("hidden");
      this.overlaySummary.classList.add("hidden");
      this.overlayTitle.classList.remove("hidden");
      this.setFatigueVisual(0);
      this.syncSetupFromSave();
    }
    showPlaying(challengeId) {
      this.overlayTitle.classList.add("hidden");
      this.overlaySummary.classList.add("hidden");
      this.hudEl.classList.remove("hidden");
      if (challengeId === "precision") {
        this.hudHint.textContent = this.isTouchDevice ? "Tap CALCIUM PULL inside the green tension zone" : "SPACE / CLICK inside the green micro-tension zone";
      } else {
        this.updateControlCopy();
      }
    }
    showUpgradeLabOnly() {
      this.overlayTitle.classList.add("hidden");
      this.hudEl.classList.add("hidden");
      this.overlaySummary.classList.remove("hidden");
      this.summaryHeading.textContent = "Cellular Upgrade Lab";
      this.summarySub.textContent = "Invest Bio-Points in ATP Boosters, Capillary Networks, and Calcium Channels.";
      this.summaryStats.classList.add("hidden");
      this.renderUpgrades();
    }
    showSummary(summary) {
      this.hudEl.classList.add("hidden");
      this.overlayTitle.classList.add("hidden");
      this.overlaySummary.classList.remove("hidden");
      this.summaryStats.classList.remove("hidden");
      this.setFatigueVisual(0);
      const cfg = CHALLENGES[summary.challengeId];
      this.summaryHeading.textContent = summary.victory ? `${cfg.shortLabel} Cleared!` : "Muscle Fiber Stalled";
      this.summarySub.textContent = summary.reason;
      this.sumProgress.textContent = summary.progressText;
      this.sumSyncs.textContent = String(summary.perfectSyncs);
      this.sumLactate.textContent = `${Math.round(summary.peakLactate)}%`;
      this.sumEarned.textContent = `+${summary.earnedBioPoints}`;
      this.renderUpgrades();
    }
    showAlert(text, kind = "normal", durationMs = 2100) {
      this.hudAlert.textContent = text;
      this.hudAlert.classList.remove("alert-lactate", "alert-atp", "alert-good");
      if (kind === "lactate") this.hudAlert.classList.add("alert-lactate");
      if (kind === "atp") this.hudAlert.classList.add("alert-atp");
      if (kind === "good") this.hudAlert.classList.add("alert-good");
      this.hudAlert.classList.add("visible");
      if (this.alertTimer !== null) {
        window.clearTimeout(this.alertTimer);
      }
      this.alertTimer = window.setTimeout(() => {
        this.hudAlert.classList.remove("visible");
        this.alertTimer = null;
      }, durationMs);
    }
    updateHud(snap) {
      const atp = Math.max(0, Math.min(100, snap.atp));
      const lac = Math.max(0, Math.min(100, snap.lactate));
      const prog = Math.max(0, Math.min(100, snap.progressPct));
      this.hudAtpVal.textContent = `${Math.round(atp)}%`;
      this.hudAtpFill.style.width = `${atp}%`;
      this.hudLacVal.textContent = `${Math.round(lac)}%`;
      this.hudLacFill.style.width = `${lac}%`;
      this.hudProgLabel.textContent = snap.progressLabel;
      this.hudProgVal.textContent = snap.progressText;
      this.hudProgFill.style.width = `${prog}%`;
      const slow = 100 - snap.fastTwitchPct;
      this.hudMixVal.textContent = `${slow}S/${snap.fastTwitchPct}F`;
      this.hudComboVal.textContent = `x${snap.combo}`;
      this.hudScoreVal.textContent = String(Math.round(snap.score));
      this.btnFlush.classList.toggle("cooldown", snap.flushCooldownPct > 0.01);
      this.btnFlush.classList.toggle("urgent", snap.lactateSurgeActive && snap.flushCooldownPct <= 0.01);
      this.btnStabilize.classList.toggle("urgent", snap.atpDropActive);
      this.setFatigueVisual(lac / 100);
    }
    setFatigueVisual(ratio) {
      const clamped = Math.max(0, Math.min(1, ratio));
      const sat = 1 - clamped * 0.72;
      const contrast = 1 - clamped * 0.08;
      const vigAlpha = clamped * 0.42;
      this.fatigueTint.style.backdropFilter = `saturate(${sat.toFixed(2)}) contrast(${contrast.toFixed(2)})`;
      this.fatigueTint.style.webkitBackdropFilter = `saturate(${sat.toFixed(2)}) contrast(${contrast.toFixed(2)})`;
      this.fatigueTint.style.background = `radial-gradient(circle at 50% 50%, transparent 38%, rgba(44, 38, 62, ${vigAlpha.toFixed(2)}) 100%)`;
    }
  };

  // src/scenes/SarcomereScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());
  var SarcomereScene = class extends import_phaser.default.Scene {
    cb;
    bgTile;
    gfxWorld;
    gfxMyosin;
    gfxOverlay;
    walker;
    // Viewport
    vw = 1280;
    vh = 720;
    // Game state
    screen = "title";
    challengeId = "marathon";
    challenge = CHALLENGES.marathon;
    upgrades = { atpBooster: 0, capillaryNetwork: 0, calciumChannel: 0 };
    stats = computeFiberStats(35, this.upgrades);
    // World & Player physics
    cameraX = 0;
    playerX = 180;
    playerY = 360;
    playerVx = 160;
    playerVy = 0;
    grounded = true;
    // Biomechanics meters
    atp = 100;
    lactate = 0;
    score = 0;
    lives = 3;
    combo = 0;
    perfectSyncs = 0;
    peakLactate = 0;
    precisionCleared = 0;
    precisionNeedle = 0;
    // 0..1 oscillating needle for watchmaking
    // Rhythm & Events
    elapsed = 0;
    rhythmPhase = 0;
    // 0..1 repeating calcium pulse cycle
    rowPhase = 0;
    // 0..1 myosin head power-stroke animation
    rowKick = 0;
    // bursts to 1 on calcium pull, decays smoothly
    flushCooldown = 0;
    lactateSurgeTimer = 0;
    lactateSurgeActive = false;
    atpDropTimer = 0;
    atpDropActive = false;
    atpDropTapsNeeded = 0;
    hurtInvuln = 0;
    demoTimer = 0;
    // Entities
    tracks = [];
    lastTrackEndX = 0;
    orbs = [];
    pockets = [];
    rings = [];
    floaters = [];
    // Input & gamepad state
    prevPadA = false;
    prevPadX = false;
    prevPadY = false;
    hudThrottle = 0;
    constructor() {
      super({ key: "SarcomereScene" });
    }
    setCallbacks(cb) {
      this.cb = cb;
    }
    preload() {
      this.load.image("muscle_bg", "assets/backgrounds/muscle_fiber_bg.png");
      this.load.image("myosin_walker", "assets/sprites/myosin_walker.png");
      this.load.image("atp_orb", "assets/sprites/atp_orb.png");
      this.load.image("lactic_cloud", "assets/sprites/lactic_cloud.png");
    }
    create() {
      this.vw = this.scale.width;
      this.vh = this.scale.height;
      this.bgTile = this.add.tileSprite(0, 0, this.vw, this.vh, "muscle_bg").setOrigin(0, 0);
      this.bgTile.setDepth(0);
      this.gfxWorld = this.add.graphics().setDepth(2);
      this.gfxMyosin = this.add.graphics().setDepth(3);
      this.walker = this.add.image(this.vw * 0.25, this.vh * 0.56, "myosin_walker");
      this.walker.setOrigin(0.5, 0.72);
      this.walker.setDepth(6);
      this.walker.setScale(0.34);
      this.gfxOverlay = this.add.graphics().setDepth(8);
      this.input.keyboard?.on("keydown-SPACE", (e) => {
        e.preventDefault();
        if (this.screen === "playing") this.triggerCalciumPull();
      });
      this.input.keyboard?.on("keydown-W", () => {
        if (this.screen === "playing") this.triggerCalciumPull();
      });
      this.input.keyboard?.on("keydown-UP", () => {
        if (this.screen === "playing") this.triggerCalciumPull();
      });
      this.input.keyboard?.on("keydown-E", () => {
        if (this.screen === "playing") this.triggerCapillaryFlush();
      });
      this.input.keyboard?.on("keydown-D", () => {
        if (this.screen === "playing") this.triggerCapillaryFlush();
      });
      this.input.keyboard?.on("keydown-RIGHT", () => {
        if (this.screen === "playing") this.triggerCapillaryFlush();
      });
      this.input.keyboard?.on("keydown-Q", () => {
        if (this.screen === "playing") this.triggerAtpStabilize();
      });
      this.input.keyboard?.on("keydown-A", () => {
        if (this.screen === "playing") this.triggerAtpStabilize();
      });
      this.input.keyboard?.on("keydown-LEFT", () => {
        if (this.screen === "playing") this.triggerAtpStabilize();
      });
      this.input.on("pointerdown", () => {
        if (this.screen === "playing") {
          gameAudio.unlockAndStartBgm();
          this.triggerCalciumPull();
        }
      });
      const onResize = (gameSize) => {
        this.handleLayout(gameSize.width, gameSize.height);
      };
      this.scale.on("resize", onResize);
      this.events.once("shutdown", () => {
        this.scale.off("resize", onResize);
        this.clearEntities();
      });
      this.handleLayout(this.vw, this.vh);
      this.setupDemoTrack();
      this.cb?.onReady();
    }
    handleLayout(w, h) {
      this.vw = Math.max(320, w);
      this.vh = Math.max(240, h);
      if (this.bgTile) {
        this.bgTile.setSize(this.vw, this.vh);
        const scaleY = this.vh / 1024;
        this.bgTile.setTileScale(scaleY, scaleY);
      }
      const walkerScale = import_phaser.default.Math.Clamp(this.vh / 720, 0.68, 1.1) * 0.34;
      if (this.walker) {
        this.walker.setScale(walkerScale);
      }
    }
    clearEntities() {
      for (const o of this.orbs) o.sprite.destroy();
      for (const p of this.pockets) p.sprite.destroy();
      for (const f of this.floaters) f.text.destroy();
      this.orbs = [];
      this.pockets = [];
      this.floaters = [];
      this.rings = [];
      this.tracks = [];
    }
    setupDemoTrack() {
      this.clearEntities();
      this.cameraX = 0;
      this.playerX = 180;
      this.playerY = this.vh * 0.56;
      this.playerVx = 140;
      this.playerVy = 0;
      this.grounded = true;
      this.lastTrackEndX = 0;
      this.generateTracksUpTo(2600);
    }
    startTrial(challengeId, fastTwitchPct, upgrades) {
      this.clearEntities();
      this.challengeId = challengeId;
      this.challenge = CHALLENGES[challengeId];
      this.upgrades = { ...upgrades };
      this.stats = computeFiberStats(fastTwitchPct, this.upgrades);
      this.screen = "playing";
      this.elapsed = 0;
      this.rhythmPhase = 0.25;
      this.rowPhase = 0;
      this.rowKick = 0;
      this.cameraX = 0;
      this.playerX = 160;
      this.playerY = this.vh * 0.56;
      this.playerVx = challengeId === "precision" ? 95 : 155 + fastTwitchPct / 100 * 65;
      this.playerVy = 0;
      this.grounded = true;
      this.atp = 100;
      this.lactate = 0;
      this.score = 0;
      this.lives = this.challenge.maxLives;
      this.combo = 0;
      this.perfectSyncs = 0;
      this.peakLactate = 0;
      this.precisionCleared = 0;
      this.precisionNeedle = 0.5;
      this.flushCooldown = 0;
      this.lactateSurgeTimer = this.challenge.lactateSurgeInterval * 0.85;
      this.lactateSurgeActive = false;
      this.atpDropTimer = this.challenge.atpDropInterval;
      this.atpDropActive = false;
      this.atpDropTapsNeeded = 0;
      this.hurtInvuln = 0;
      const baseY = this.vh * 0.58;
      this.tracks.push({
        x: 40,
        y: baseY,
        width: 520,
        baseX: 40,
        slideAmp: 0,
        slideSpeed: 0,
        slidePhase: 0
      });
      this.lastTrackEndX = 560;
      this.generateTracksUpTo(2800);
      this.cb?.onAlert(
        challengeId === "precision" ? "PRECISION MODE: PULL IN GREEN ZONE!" : `${this.challenge.shortLabel.toUpperCase()} \u2014 SYNC CA\xB2\u207A PULLS!`,
        "good",
        2200
      );
      this.emitHud();
    }
    stopToTitle() {
      this.screen = "title";
      this.setupDemoTrack();
    }
    generateTracksUpTo(targetWorldX) {
      const midY = this.vh * 0.58;
      const minY = this.vh * 0.42;
      const maxY = this.vh * 0.67;
      while (this.lastTrackEndX < targetWorldX) {
        const gap = this.challengeId === "precision" ? 55 + Math.random() * 35 : this.challenge.baseTrackGap * (0.78 + Math.random() * 0.45);
        const width = this.challengeId === "precision" ? 250 + Math.random() * 70 : this.challengeId === "sprint" ? 240 + Math.random() * 140 : 280 + Math.random() * 160;
        const x = this.lastTrackEndX + gap;
        const y = import_phaser.default.Math.Clamp(
          midY + (Math.random() - 0.5) * (this.vh * 0.22),
          minY,
          maxY
        );
        const sliding = this.screen === "playing" && Math.random() < 0.42;
        const track = {
          x,
          y,
          width,
          baseX: x,
          slideAmp: sliding ? 24 + Math.random() * 24 : 0,
          slideSpeed: sliding ? 1.4 + Math.random() * 1.1 : 0,
          slidePhase: Math.random() * Math.PI * 2,
          isPrecisionNode: this.challengeId === "precision",
          calibrated: false
        };
        this.tracks.push(track);
        if (this.screen === "playing" && Math.random() < 0.7) {
          const orbX = x - gap * 0.45 + Math.random() * (width * 0.5);
          const orbY = y - 62 - Math.random() * 36;
          const sp = this.add.image(orbX - this.cameraX, orbY, "atp_orb").setDepth(5).setScale(0.19);
          this.orbs.push({
            sprite: sp,
            worldX: orbX,
            worldY: orbY,
            baseY: orbY,
            phase: Math.random() * Math.PI * 2,
            collected: false
          });
        }
        this.lastTrackEndX = x + width;
      }
    }
    spawnLactateSurge() {
      this.lactateSurgeActive = true;
      gameAudio.playLactateWarn();
      this.cb?.onAlert("LACTIC ACID SURGE! FLUSH LACTATE [E]", "lactate", 2600);
      const count = this.challengeId === "marathon" ? 3 : 2;
      for (let i = 0; i < count; i++) {
        const wx = this.playerX + 440 + i * 210 + Math.random() * 60;
        const wy = this.vh * (0.44 + Math.random() * 0.2);
        const sp = this.add.image(wx - this.cameraX, wy, "lactic_cloud").setDepth(5).setScale(0.24);
        this.pockets.push({
          sprite: sp,
          worldX: wx,
          worldY: wy,
          vx: -28 - Math.random() * 24,
          phase: Math.random() * Math.PI * 2,
          cleared: false
        });
      }
    }
    triggerAtpDropEvent() {
      this.atpDropActive = true;
      this.atpDropTapsNeeded = 2;
      gameAudio.playAtpDrop();
      this.cb?.onAlert("SUDDEN ATP DROP! TAP ATP BOOST [Q]!", "atp", 2800);
    }
    triggerCalciumPull() {
      if (this.screen !== "playing") return;
      gameAudio.unlockAndStartBgm();
      if (this.atp < 4) {
        this.spawnFloater("LOW ATP!", this.walker.x, this.walker.y - 48, "#ff6b4a");
        gameAudio.playAtpDrop();
        return;
      }
      this.rowKick = 1;
      this.rings.push({
        x: this.walker.x,
        y: this.walker.y - 14,
        radius: 14,
        maxRadius: 115,
        color: 3727615,
        alpha: 0.95
      });
      if (this.challengeId === "precision") {
        const halfZone = Math.min(0.26, 0.095 + this.stats.slowTwitchPct / 100 * 0.095 + this.upgrades.calciumChannel * 0.018);
        const distFromCenter = Math.abs(this.precisionNeedle - 0.5);
        const overPullPenalty = this.stats.fastTwitchPct > 70 ? 0.035 : 0;
        if (distFromCenter <= halfZone - overPullPenalty) {
          this.precisionCleared += 1;
          this.perfectSyncs += 1;
          this.combo += 1;
          const pts = 110 + this.combo * 15;
          this.score += pts;
          this.atp = Math.max(0, this.atp - this.stats.atpCostPerPull * 0.65);
          this.lactate = Math.min(100, this.lactate + this.stats.lactatePerPull * 0.55);
          this.playerVx = 235;
          this.playerVy = -345;
          this.grounded = false;
          gameAudio.playPerfectRatchet();
          this.spawnFloater(`CALIBRATED! ${this.precisionCleared}/${this.challenge.targetValue}`, this.walker.x, this.walker.y - 54, "#2ee6b8");
          if (this.precisionCleared >= this.challenge.targetValue) {
            this.finishTrial(true, "All 10 precision escapement gears calibrated with microscopic accuracy!");
          }
        } else {
          this.combo = 0;
          this.lives -= 1;
          this.atp = Math.max(0, this.atp - this.stats.atpCostPerPull * 1.15);
          this.lactate = Math.min(100, this.lactate + this.stats.lactatePerPull * 1.5);
          this.cameras.main.shake(140, 6e-3);
          gameAudio.playFail();
          this.spawnFloater("OVER-PULL!", this.walker.x, this.walker.y - 54, "#ff6b4a");
          if (this.lives <= 0) {
            this.finishTrial(false, "Watch escapement rattled! Try a higher Slow-Twitch mix for steadier precision.");
          }
        }
        this.emitHud();
        return;
      }
      const phaseDist = Math.min(this.rhythmPhase, 1 - this.rhythmPhase);
      const isPerfect = phaseDist <= this.stats.syncWindowHalf;
      const fatigueFactor = 1 - this.lactate / 100 * 0.32;
      if (isPerfect) {
        this.combo += 1;
        this.perfectSyncs += 1;
        this.atp = Math.max(0, this.atp - this.stats.atpCostPerPull * 0.68);
        this.lactate = Math.min(100, this.lactate + this.stats.lactatePerPull * 0.72);
        const boostX = this.stats.launchForceX * 1.24 * fatigueFactor;
        const boostY = this.stats.launchForceY * 1.06 * fatigueFactor;
        this.playerVx = Math.max(this.playerVx * 0.55 + boostX * 0.75, boostX);
        this.playerVy = -boostY;
        this.grounded = false;
        const pts = 75 + this.combo * 12;
        this.score += pts;
        gameAudio.playPerfectRatchet();
        this.spawnFloater(`PERFECT RATCHET +${pts}`, this.walker.x, this.walker.y - 56, "#ffbe3d");
        this.rings.push({
          x: this.walker.x,
          y: this.walker.y - 14,
          radius: 18,
          maxRadius: 155,
          color: 16760381,
          alpha: 0.9
        });
      } else {
        this.combo = 0;
        this.atp = Math.max(0, this.atp - this.stats.atpCostPerPull);
        this.lactate = Math.min(100, this.lactate + this.stats.lactatePerPull * 1.15);
        const boostX = this.stats.launchForceX * 0.88 * fatigueFactor;
        const boostY = this.stats.launchForceY * 0.92 * fatigueFactor;
        this.playerVx = Math.max(this.playerVx * 0.5 + boostX * 0.65, boostX * 0.85);
        this.playerVy = -boostY;
        this.grounded = false;
        this.score += 20;
        gameAudio.playCalcium();
        this.spawnFloater("CA\xB2\u207A PULL", this.walker.x, this.walker.y - 50, "#38e0ff");
      }
      this.tweens.killTweensOf(this.walker);
      const baseScale = import_phaser.default.Math.Clamp(this.vh / 720, 0.68, 1.1) * 0.34;
      this.walker.setScale(baseScale * 1.22, baseScale * 0.84);
      this.tweens.add({
        targets: this.walker,
        scaleX: baseScale,
        scaleY: baseScale,
        duration: 180,
        ease: "Back.easeOut"
      });
      this.emitHud();
    }
    triggerCapillaryFlush() {
      if (this.screen !== "playing") return;
      gameAudio.unlockAndStartBgm();
      if (this.flushCooldown > 0.05) {
        this.spawnFloater("FLUSH COOLING...", this.walker.x, this.walker.y - 46, "#9fb4d4");
        return;
      }
      this.flushCooldown = this.stats.flushCooldownSec;
      const drop = 32 + this.upgrades.capillaryNetwork * 5;
      this.lactate = Math.max(0, this.lactate - drop);
      let clearedCount = 0;
      for (const p of this.pockets) {
        if (!p.cleared && Math.abs(p.worldX - this.playerX) < 520) {
          p.cleared = true;
          p.sprite.setVisible(false);
          clearedCount += 1;
          this.rings.push({
            x: p.worldX - this.cameraX,
            y: p.worldY,
            radius: 10,
            maxRadius: 95,
            color: 3073720,
            alpha: 0.9
          });
        }
      }
      if (clearedCount > 0 || this.pockets.every((p) => p.cleared)) {
        this.lactateSurgeActive = false;
      }
      this.score += 40 + clearedCount * 35;
      gameAudio.playLactateClear();
      this.rings.push({
        x: this.walker.x,
        y: this.walker.y - 12,
        radius: 20,
        maxRadius: 260,
        color: 3073720,
        alpha: 0.85
      });
      this.spawnFloater(
        clearedCount > 0 ? `CAPILLARY FLUSH! -${clearedCount} POCKETS` : "CAPILLARY FLUSH!",
        this.walker.x,
        this.walker.y - 60,
        "#2ee6b8"
      );
      this.emitHud();
    }
    triggerAtpStabilize() {
      if (this.screen !== "playing") return;
      gameAudio.unlockAndStartBgm();
      if (this.atpDropActive) {
        const gain = 18 + this.upgrades.atpBooster * 4;
        this.atp = Math.min(100, this.atp + gain);
        this.atpDropTapsNeeded -= 1;
        gameAudio.playAtp();
        this.rings.push({
          x: this.walker.x,
          y: this.walker.y - 12,
          radius: 14,
          maxRadius: 120,
          color: 16760381,
          alpha: 0.9
        });
        if (this.atpDropTapsNeeded <= 0) {
          this.atpDropActive = false;
          this.score += 90;
          this.cb?.onAlert("ATP PHOSPHORYLATION STABILIZED!", "good", 1600);
          this.spawnFloater("ATP STABILIZED +90", this.walker.x, this.walker.y - 60, "#ffbe3d");
        } else {
          this.spawnFloater("ATP BOOST! TAP AGAIN!", this.walker.x, this.walker.y - 54, "#ffbe3d");
        }
      } else {
        this.atp = Math.min(100, this.atp + 10 + this.upgrades.atpBooster * 2);
        this.lactate = Math.min(100, this.lactate + 5);
        gameAudio.playAtp();
        this.spawnFloater("+ATP SURGE", this.walker.x, this.walker.y - 50, "#ffbe3d");
      }
      this.emitHud();
    }
    spawnFloater(msg, x, y, color) {
      const txt = this.add.text(x, y - 22, msg, {
        fontFamily: '"Chakra Petch", sans-serif',
        fontSize: "18px",
        fontStyle: "bold",
        color,
        stroke: "#080b18",
        strokeThickness: 4
      }).setOrigin(0.5).setDepth(12);
      this.floaters.push({ text: txt, vy: -52, life: 0.85, maxLife: 0.85 });
    }
    finishTrial(victory, reason) {
      if (this.screen !== "playing") return;
      this.screen = "gameover";
      if (victory) {
        gameAudio.playWin();
        this.score += 350 + Math.round(this.atp * 2);
      } else {
        gameAudio.playFail();
      }
      const progressPct = this.getProgressPct();
      const earnedBioPoints = Math.max(
        15,
        Math.round(this.score * 0.08 + this.perfectSyncs * 4 + (victory ? 45 : 0))
      );
      const summary = {
        challengeId: this.challengeId,
        victory,
        reason,
        progressText: this.getProgressText(),
        progressPct,
        perfectSyncs: this.perfectSyncs,
        peakLactate: this.peakLactate,
        earnedBioPoints,
        score: Math.round(this.score)
      };
      this.cb?.onTrialComplete(summary);
    }
    getProgressPct() {
      if (this.challengeId === "precision") {
        return Math.min(100, this.precisionCleared / this.challenge.targetValue * 100);
      }
      return Math.min(100, Math.max(0, this.playerX - 160) / this.challenge.worldDistanceGoal * 100);
    }
    getProgressText() {
      if (this.challengeId === "precision") {
        return `${this.precisionCleared} / ${this.challenge.targetValue} gears`;
      }
      const ratio = this.getProgressPct() / 100;
      const val = ratio * this.challenge.targetValue;
      if (this.challengeId === "marathon") {
        return `${val.toFixed(1)} / 42.0 km`;
      }
      return `${Math.round(val)} / 100 m`;
    }
    emitHud() {
      if (!this.cb) return;
      this.cb.onHudUpdate({
        atp: this.atp,
        lactate: this.lactate,
        progressPct: this.getProgressPct(),
        progressText: this.getProgressText(),
        progressLabel: this.challenge.shortLabel,
        fastTwitchPct: this.stats.fastTwitchPct,
        combo: this.combo,
        score: this.score,
        flushCooldownPct: this.flushCooldown > 0 ? this.flushCooldown / this.stats.flushCooldownSec : 0,
        atpDropActive: this.atpDropActive,
        lactateSurgeActive: this.lactateSurgeActive,
        lives: this.lives
      });
    }
    pollGamepad() {
      if (this.screen !== "playing" || !navigator.getGamepads) return;
      const pads = navigator.getGamepads();
      const pad = pads?.[0];
      if (!pad) return;
      const btnA = Boolean(pad.buttons[0]?.pressed);
      const btnX = Boolean(pad.buttons[2]?.pressed || pad.buttons[5]?.pressed);
      const btnY = Boolean(pad.buttons[3]?.pressed || pad.buttons[4]?.pressed);
      if (btnA && !this.prevPadA) this.triggerCalciumPull();
      if (btnX && !this.prevPadX) this.triggerCapillaryFlush();
      if (btnY && !this.prevPadY) this.triggerAtpStabilize();
      this.prevPadA = btnA;
      this.prevPadX = btnX;
      this.prevPadY = btnY;
    }
    stepSim(dt) {
      this.elapsed += dt;
      this.rowPhase = (this.rowPhase + dt * (1.8 + this.rowKick * 3.2)) % 1;
      this.rowKick = Math.max(0, this.rowKick - dt * 2.6);
      for (const tr of this.tracks) {
        if (tr.slideAmp > 0) {
          tr.x = tr.baseX + Math.sin(this.elapsed * tr.slideSpeed + tr.slidePhase) * tr.slideAmp;
        }
      }
      if (this.screen !== "playing") {
        this.cameraX += 72 * dt;
        this.playerX = this.cameraX + this.vw * 0.28;
        this.playerY = this.vh * 0.56 + Math.sin(this.elapsed * 2.4) * 14;
        this.demoTimer += dt;
        if (this.demoTimer >= 1.35) {
          this.demoTimer = 0;
          this.rowKick = 0.85;
          this.rings.push({
            x: this.vw * 0.28,
            y: this.playerY - 12,
            radius: 12,
            maxRadius: 96,
            color: 3727615,
            alpha: 0.65
          });
        }
        this.generateTracksUpTo(this.cameraX + this.vw + 900);
        this.updateVisuals(dt);
        return;
      }
      this.rhythmPhase = (this.rhythmPhase + dt / this.challenge.rhythmPeriodSec) % 1;
      this.precisionNeedle = 0.5 + 0.46 * Math.sin(this.elapsed * (2.6 + this.stats.fastTwitchPct / 100 * 1.4));
      if (this.flushCooldown > 0) this.flushCooldown = Math.max(0, this.flushCooldown - dt);
      if (this.hurtInvuln > 0) this.hurtInvuln = Math.max(0, this.hurtInvuln - dt);
      const fatigueSlowdown = 1 - this.lactate / 100 * 0.52;
      if (this.atpDropActive) {
        this.atp = Math.max(0, this.atp - 16.5 * dt);
      } else {
        this.atp = Math.min(100, this.atp + this.stats.atpRegenPerSec * fatigueSlowdown * dt);
      }
      const activePocketsNearby = this.pockets.some((p) => !p.cleared && Math.abs(p.worldX - this.playerX) < 340);
      if (activePocketsNearby) {
        this.lactate = Math.min(100, this.lactate + 3.5 * dt);
      } else {
        this.lactate = Math.max(0, this.lactate - this.stats.lactateDecayPerSec * dt);
      }
      this.peakLactate = Math.max(this.peakLactate, this.lactate);
      if (this.lactate >= 99.5) {
        this.lives -= 1;
        this.lactate = 68;
        this.combo = 0;
        this.cameras.main.shake(180, 9e-3);
        gameAudio.playLactateWarn();
        this.cb?.onAlert("LACTIC CRAMP! FLUSH LACTATE [E]!", "lactate", 2200);
        if (this.lives <= 0) {
          this.finishTrial(false, "Severe lactic acid fatigue stalled the muscle fiber! Upgrade Capillary Networks or flush earlier.");
          return;
        }
      }
      this.lactateSurgeTimer -= dt;
      if (this.lactateSurgeTimer <= 0) {
        this.lactateSurgeTimer = this.challenge.lactateSurgeInterval * (0.9 + Math.random() * 0.25);
        this.spawnLactateSurge();
      }
      this.atpDropTimer -= dt;
      if (this.atpDropTimer <= 0) {
        this.atpDropTimer = this.challenge.atpDropInterval * (0.9 + Math.random() * 0.25);
        this.triggerAtpDropEvent();
      }
      const minCruise = this.challengeId === "precision" ? 70 : (110 + this.stats.fastTwitchPct / 100 * 55) * fatigueSlowdown;
      this.playerVx = Math.max(minCruise, this.playerVx - 125 * dt);
      const prevY = this.playerY;
      this.playerX += this.playerVx * dt;
      this.playerVy += 980 * dt;
      this.playerY += this.playerVy * dt;
      this.grounded = false;
      if (this.playerVy >= 0) {
        for (const tr of this.tracks) {
          if (this.playerX >= tr.x - 24 && this.playerX <= tr.x + tr.width + 24) {
            if (prevY <= tr.y + 16 && this.playerY >= tr.y - 6) {
              this.playerY = tr.y - 6;
              this.playerVy = 0;
              this.grounded = true;
              break;
            }
          }
        }
      }
      const floorY = this.vh * 0.78;
      if (this.playerY > floorY) {
        this.playerY = floorY;
        this.playerVy = -410;
        this.playerVx = Math.max(100, this.playerVx * 0.72);
        this.atp = Math.max(0, this.atp - 12);
        this.lactate = Math.min(100, this.lactate + 9);
        this.combo = 0;
        this.spawnFloater("GAP SLIP! -ATP", this.walker.x, this.walker.y - 45, "#ff6b4a");
        gameAudio.playLactateWarn();
      }
      this.cameraX = this.playerX - this.vw * 0.26;
      this.generateTracksUpTo(this.cameraX + this.vw + 950);
      for (const o of this.orbs) {
        if (o.collected) continue;
        o.worldY = o.baseY + Math.sin(this.elapsed * 3.4 + o.phase) * 9;
        const dx = o.worldX - this.playerX;
        const dy = o.worldY - (this.playerY - 22);
        if (dx * dx + dy * dy < 52 * 52) {
          o.collected = true;
          o.sprite.setVisible(false);
          const restore = 18 + this.upgrades.atpBooster * 5;
          this.atp = Math.min(100, this.atp + restore);
          this.score += 35;
          gameAudio.playAtp();
          this.spawnFloater(`+${restore} ATP`, o.worldX - this.cameraX, o.worldY - 12, "#ffbe3d");
        }
      }
      for (const p of this.pockets) {
        if (p.cleared) continue;
        p.worldX += p.vx * dt;
        const py = p.worldY + Math.sin(this.elapsed * 2.5 + p.phase) * 14;
        const dx = p.worldX - this.playerX;
        const dy = py - (this.playerY - 20);
        if (this.hurtInvuln <= 0 && dx * dx + dy * dy < 56 * 56) {
          p.cleared = true;
          p.sprite.setVisible(false);
          this.hurtInvuln = 0.75;
          this.lactate = Math.min(100, this.lactate + 18);
          this.playerVx *= 0.72;
          this.combo = 0;
          this.cameras.main.shake(120, 5e-3);
          gameAudio.playLactateWarn();
          this.spawnFloater("+18% LACTATE!", this.walker.x, this.walker.y - 54, "#d46bff");
        }
      }
      const cullX = this.cameraX - 420;
      this.tracks = this.tracks.filter((t) => t.x + t.width > cullX);
      this.orbs = this.orbs.filter((o) => {
        if (o.worldX < cullX || o.collected) {
          o.sprite.destroy();
          return false;
        }
        return true;
      });
      this.pockets = this.pockets.filter((p) => {
        if (p.worldX < cullX || p.cleared) {
          p.sprite.destroy();
          return false;
        }
        return true;
      });
      if (this.challengeId !== "precision" && this.playerX - 160 >= this.challenge.worldDistanceGoal) {
        this.finishTrial(
          true,
          this.challengeId === "marathon" ? "42.0 km Endurance Trek conquered! Your slow-twitch myosin ratchets held strong." : "100m Explosive Sprint complete! Blistering fast-twitch power strokes!"
        );
        return;
      }
      this.updateVisuals(dt);
      this.hudThrottle += dt;
      if (this.hudThrottle >= 0.06) {
        this.hudThrottle = 0;
        this.emitHud();
      }
    }
    updateVisuals(dt) {
      this.bgTile.tilePositionX = this.cameraX * 0.28;
      const screenPlayerX = this.playerX - this.cameraX;
      this.walker.setPosition(screenPlayerX, this.playerY);
      this.walker.setRotation(import_phaser.default.Math.Clamp(this.playerVy * 55e-5, -0.28, 0.24));
      for (const o of this.orbs) {
        if (!o.collected) {
          o.sprite.setPosition(o.worldX - this.cameraX, o.worldY);
          o.sprite.setRotation(this.elapsed * 1.1 + o.phase);
        }
      }
      for (const p of this.pockets) {
        if (!p.cleared) {
          const py = p.worldY + Math.sin(this.elapsed * 2.5 + p.phase) * 14;
          p.sprite.setPosition(p.worldX - this.cameraX, py);
          p.sprite.setRotation(Math.sin(this.elapsed * 1.4 + p.phase) * 0.22);
        }
      }
      for (let i = this.floaters.length - 1; i >= 0; i--) {
        const f = this.floaters[i];
        f.life -= dt;
        f.text.y += f.vy * dt;
        f.text.setAlpha(Math.max(0, f.life / f.maxLife));
        if (f.life <= 0) {
          f.text.destroy();
          this.floaters.splice(i, 1);
        }
      }
      for (let i = this.rings.length - 1; i >= 0; i--) {
        const r = this.rings[i];
        r.radius += (r.maxRadius - r.radius) * Math.min(1, dt * 8.5) + 40 * dt;
        r.alpha -= dt * 1.75;
        if (r.alpha <= 0.02 || r.radius >= r.maxRadius) {
          this.rings.splice(i, 1);
        }
      }
      this.drawSarcomereWorld(screenPlayerX);
    }
    drawSarcomereWorld(screenPlayerX) {
      this.gfxWorld.clear();
      this.gfxMyosin.clear();
      this.gfxOverlay.clear();
      const w = this.vw;
      const h = this.vh;
      const zSpacing = 540;
      const zOffset = -(this.cameraX * 0.55) % zSpacing;
      this.gfxWorld.lineStyle(3, 3727615, 0.16);
      for (let zx = zOffset; zx < w + zSpacing; zx += zSpacing) {
        this.gfxWorld.beginPath();
        for (let zy = h * 0.16; zy <= h * 0.84; zy += 26) {
          const zig = Math.floor(zy / 26) % 2 === 0 ? -7 : 7;
          if (zy === h * 0.16) this.gfxWorld.moveTo(zx + zig, zy);
          else this.gfxWorld.lineTo(zx + zig, zy);
        }
        this.gfxWorld.strokePath();
      }
      const myosinRailY = h * 0.8;
      this.gfxMyosin.fillStyle(16739146, 0.24);
      this.gfxMyosin.fillRoundedRect(0, myosinRailY - 8, w, 16, 8);
      this.gfxMyosin.lineStyle(2, 16760381, 0.55);
      this.gfxMyosin.lineBetween(0, myosinRailY, w, myosinRailY);
      const headSpacing = 62;
      const headStart = -(this.cameraX * 0.85 % headSpacing) - headSpacing;
      for (let hx = headStart, idx = 0; hx < w + headSpacing; hx += headSpacing, idx++) {
        const wave = Math.sin(this.rowPhase * Math.PI * 2 - idx * 0.42);
        const strokeAngle = -Math.PI * 0.52 + wave * 0.48 - this.rowKick * 0.55;
        const neckLen = 24 + this.rowKick * 12;
        const tipX = hx + Math.cos(strokeAngle) * neckLen;
        const tipY = myosinRailY - 4 + Math.sin(strokeAngle) * neckLen;
        this.gfxMyosin.lineStyle(3.5, 16744020, 0.82);
        this.gfxMyosin.lineBetween(hx, myosinRailY - 4, tipX, tipY);
        this.gfxMyosin.fillStyle(this.rowKick > 0.25 ? 3727615 : 16760381, 0.92);
        this.gfxMyosin.fillCircle(tipX, tipY, 5.5 + this.rowKick * 2);
        const lowerAngle = Math.PI * 0.52 - wave * 0.42 + this.rowKick * 0.45;
        const lTipX = hx + Math.cos(lowerAngle) * 20;
        const lTipY = myosinRailY + 4 + Math.sin(lowerAngle) * 20;
        this.gfxMyosin.lineStyle(2.5, 16744020, 0.55);
        this.gfxMyosin.lineBetween(hx, myosinRailY + 4, lTipX, lTipY);
        this.gfxMyosin.fillStyle(16760381, 0.65);
        this.gfxMyosin.fillCircle(lTipX, lTipY, 4);
      }
      for (const tr of this.tracks) {
        const sx = tr.x - this.cameraX;
        if (sx + tr.width < -60 || sx > w + 60) continue;
        this.gfxWorld.fillStyle(3073720, 0.16);
        this.gfxWorld.fillRoundedRect(sx - 4, tr.y - 6, tr.width + 8, 22, 10);
        this.gfxWorld.fillStyle(1194322, 0.92);
        this.gfxWorld.fillRoundedRect(sx, tr.y, tr.width, 12, 6);
        this.gfxWorld.lineStyle(2, tr.slideAmp > 0 ? 16760381 : 3727615, 0.95);
        this.gfxWorld.strokeRoundedRect(sx, tr.y, tr.width, 12, 6);
        const notchStep = 28;
        this.gfxWorld.fillStyle(8320255, 0.85);
        for (let nx = sx + 14; nx < sx + tr.width - 10; nx += notchStep) {
          this.gfxWorld.fillCircle(nx, tr.y + 6, 3);
        }
      }
      if (this.screen === "playing") {
        if (this.challengeId !== "precision") {
          const vxPreview = this.stats.launchForceX * 0.95;
          const vyPreview = -this.stats.launchForceY * 0.95;
          this.gfxOverlay.fillStyle(3727615, 0.42);
          for (let step = 1; step <= 7; step++) {
            const t = step * 0.085;
            const px = screenPlayerX + vxPreview * t;
            const py = this.playerY - 12 + vyPreview * t + 0.5 * 980 * t * t;
            this.gfxOverlay.fillCircle(px, py, Math.max(2, 4.8 - step * 0.4));
          }
          const phaseDist = Math.min(this.rhythmPhase, 1 - this.rhythmPhase);
          const inWindow = phaseDist <= this.stats.syncWindowHalf;
          const targetRadius = 38;
          const pulseRadius = targetRadius + (1 - this.rhythmPhase) * 44;
          this.gfxOverlay.lineStyle(3, inWindow ? 16760381 : 3073720, inWindow ? 0.95 : 0.5);
          this.gfxOverlay.strokeCircle(screenPlayerX, this.playerY - 14, targetRadius);
          this.gfxOverlay.lineStyle(2.5, inWindow ? 16760381 : 3727615, 0.88);
          this.gfxOverlay.strokeCircle(screenPlayerX, this.playerY - 14, pulseRadius);
        } else {
          const gw = 160;
          const gh = 14;
          const gx = screenPlayerX - gw / 2;
          const gy = this.playerY - 78;
          this.gfxOverlay.fillStyle(790566, 0.92);
          this.gfxOverlay.fillRoundedRect(gx, gy, gw, gh, 7);
          const halfZone = Math.min(0.26, 0.095 + this.stats.slowTwitchPct / 100 * 0.095 + this.upgrades.calciumChannel * 0.018);
          const zw = gw * halfZone * 2;
          this.gfxOverlay.fillStyle(3073720, 0.72);
          this.gfxOverlay.fillRoundedRect(gx + (gw - zw) / 2, gy + 2, zw, gh - 4, 4);
          this.gfxOverlay.lineStyle(1.5, 3727615, 0.8);
          this.gfxOverlay.strokeRoundedRect(gx, gy, gw, gh, 7);
          const needleX = gx + this.precisionNeedle * gw;
          this.gfxOverlay.fillStyle(16760381, 1);
          this.gfxOverlay.fillRoundedRect(needleX - 3, gy - 4, 6, gh + 8, 3);
        }
      }
      for (const r of this.rings) {
        this.gfxOverlay.lineStyle(3.5, r.color, Math.max(0, r.alpha));
        this.gfxOverlay.strokeCircle(r.x, r.y, r.radius);
      }
    }
    update(_time, delta) {
      const dt = Math.min(0.05, delta / 1e3);
      this.pollGamepad();
      this.stepSim(dt);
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
    const save = await loadPlayerSave();
    void gameAudio.preload();
    const scene = new SarcomereScene();
    let paused = false;
    const ui = new GameUI(save, {
      onStartTrial: () => {
        gameAudio.unlockAndStartBgm();
        gameAudio.playUi();
        ui.showPlaying(save.selectedChallenge);
        scene.startTrial(save.selectedChallenge, save.fastTwitchPct, save.upgrades);
      },
      onSelectChallenge: (id) => {
        gameAudio.playUi();
        save.selectedChallenge = id;
        ui.updateSave(save);
        void persistPlayerSave(save);
      },
      onChangeFiberMix: (fastPct) => {
        save.fastTwitchPct = fastPct;
        ui.updateSave(save);
      },
      onBuyUpgrade: (key) => {
        const def = UPGRADE_DEFS.find((d) => d.key === key);
        if (!def) return;
        const lvl = save.upgrades[key];
        if (lvl >= MAX_UPGRADE_LEVEL) return;
        const cost = getUpgradeCost(def, lvl);
        if (save.bioPoints < cost) return;
        save.bioPoints -= cost;
        save.upgrades[key] = lvl + 1;
        gameAudio.unlockAndStartBgm();
        gameAudio.playAtp();
        ui.updateSave(save);
        void persistPlayerSave(save);
      },
      onReturnToSetup: () => {
        gameAudio.playUi();
        scene.stopToTitle();
        ui.showTitle();
      },
      onRetryTrial: () => {
        gameAudio.unlockAndStartBgm();
        gameAudio.playUi();
        ui.showPlaying(save.selectedChallenge);
        scene.startTrial(save.selectedChallenge, save.fastTwitchPct, save.upgrades);
      },
      onToggleMute: () => {
        return gameAudio.toggleMute();
      },
      onPull: () => scene.triggerCalciumPull(),
      onFlush: () => scene.triggerCapillaryFlush(),
      onStabilize: () => scene.triggerAtpStabilize()
    });
    ui.setMuteLabel(gameAudio.isMuted());
    scene.setCallbacks({
      onHudUpdate: (snap) => ui.updateHud(snap),
      onAlert: (text, kind, durationMs) => ui.showAlert(text, kind, durationMs),
      onTrialComplete: (summary) => {
        save.bioPoints += summary.earnedBioPoints;
        if (summary.score > (save.bestScores[summary.challengeId] || 0)) {
          save.bestScores[summary.challengeId] = summary.score;
        }
        if (summary.victory && !save.completedChallenges.includes(summary.challengeId)) {
          save.completedChallenges.push(summary.challengeId);
        }
        void persistPlayerSave(save);
        ui.updateSave(save);
        ui.showSummary(summary);
      },
      onReady: () => {
        ui.showTitle();
      }
    });
    const game = new import_phaser2.default.Game({
      type: import_phaser2.default.AUTO,
      parent: "game-root",
      width: window.innerWidth,
      height: window.innerHeight,
      backgroundColor: "#0c0d1f",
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
          g.canvas?.addEventListener("webglcontextlost", (e) => {
            e.preventDefault();
          });
        }
      },
      scene: [scene]
    });
    bindAutoSave(() => save);
    window.game = {
      get state() {
        return {
          screen: scene.screen,
          challenge: scene.challengeId,
          score: Math.round(scene.score),
          lives: scene.lives,
          atp: Math.round(scene.atp),
          lactate: Math.round(scene.lactate),
          progressPct: Math.round(scene.getProgressPct()),
          fastTwitchPct: save.fastTwitchPct,
          bioPoints: save.bioPoints,
          player: {
            x: Math.round(scene.playerX),
            y: Math.round(scene.playerY),
            vx: Math.round(scene.playerVx),
            vy: Math.round(scene.playerVy),
            grounded: scene.grounded
          }
        };
      },
      sim(seconds) {
        const steps = Math.max(1, Math.round(seconds * 60));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          scene.stepSim(dt);
        }
      },
      pause() {
        if (!paused) {
          paused = true;
          game.scene.pause("SarcomereScene");
        }
      },
      resume() {
        if (paused) {
          paused = false;
          game.scene.resume("SarcomereScene");
        }
      },
      startTrial(challenge) {
        if (challenge) save.selectedChallenge = challenge;
        ui.showPlaying(save.selectedChallenge);
        scene.startTrial(save.selectedChallenge, save.fastTwitchPct, save.upgrades);
      },
      triggerPull() {
        scene.triggerCalciumPull();
      },
      triggerFlush() {
        scene.triggerCapillaryFlush();
      },
      triggerStabilize() {
        scene.triggerAtpStabilize();
      }
    };
  }
  void boot();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLTZnNjdwRi9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uL3NyYy9tYWluLnRzIiwgIi4uL3NyYy9jb25maWcudHMiLCAiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybS50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvLnRzIiwgIi4uL3NyYy9hdWRpby50cyIsICIuLi9zcmMvc3RvcmFnZS50cyIsICIuLi9zcmMvdWkudHMiLCAiLi4vc3JjL3NjZW5lcy9TYXJjb21lcmVTY2VuZS50cyJdLAogICJzb3VyY2VzQ29udGVudCI6IFsibW9kdWxlLmV4cG9ydHMgPSBnbG9iYWxUaGlzLlBoYXNlcjtcbiIsICJpbXBvcnQgUGhhc2VyIGZyb20gJ3BoYXNlcic7XG5pbXBvcnQgeyBNQVhfVVBHUkFERV9MRVZFTCwgVVBHUkFERV9ERUZTLCBnZXRVcGdyYWRlQ29zdCB9IGZyb20gJy4vY29uZmlnJztcbmltcG9ydCB7IGdhbWVBdWRpbyB9IGZyb20gJy4vYXVkaW8nO1xuaW1wb3J0IHsgYmluZEF1dG9TYXZlLCBsb2FkUGxheWVyU2F2ZSwgcGVyc2lzdFBsYXllclNhdmUgfSBmcm9tICcuL3N0b3JhZ2UnO1xuaW1wb3J0IHsgR2FtZVVJIH0gZnJvbSAnLi91aSc7XG5pbXBvcnQgeyBTYXJjb21lcmVTY2VuZSB9IGZyb20gJy4vc2NlbmVzL1NhcmNvbWVyZVNjZW5lJztcbmltcG9ydCB0eXBlIHsgQ2hhbGxlbmdlSWQsIFNhdmVEYXRhLCBVcGdyYWRlTGV2ZWxzIH0gZnJvbSAnLi90eXBlcyc7XG5cbmZ1bmN0aW9uIGVuYWJsZVRpbGVTcHJpdGVIYXJkd2FyZVJlcGVhdChnYW1lOiBQaGFzZXIuR2FtZSk6IHZvaWQge1xuICBjb25zdCBub2RlcyA9IChnYW1lLnJlbmRlcmVyIGFzIGFueSk/LnJlbmRlck5vZGVzO1xuICBjb25zdCBzdWJtaXR0ZXIgPSBub2Rlcz8uZ2V0Tm9kZT8uKCdTdWJtaXR0ZXJUaWxlU3ByaXRlJyk7XG4gIGNvbnN0IHRleHR1cmVyID0gbm9kZXM/LmdldE5vZGU/LignVGV4dHVyZXJUaWxlU3ByaXRlJyk7XG4gIGlmICghc3VibWl0dGVyIHx8ICF0ZXh0dXJlciB8fCB0ZXh0dXJlci5faHdSZXBlYXRQYXRjaGVkKSByZXR1cm47XG4gIHRleHR1cmVyLl9od1JlcGVhdFBhdGNoZWQgPSB0cnVlO1xuICBjb25zdCBvcmlnUnVuID0gdGV4dHVyZXIucnVuO1xuICB0ZXh0dXJlci5ydW4gPSBmdW5jdGlvbiAodGhpczogYW55LCBjdHg6IGFueSwgZ286IGFueSwgZWw6IGFueSkge1xuICAgIG9yaWdSdW4uY2FsbCh0aGlzLCBjdHgsIGdvLCBlbCk7XG4gICAgY29uc3QgZiA9IHRoaXMuZnJhbWU7XG4gICAgY29uc3QgZ2xUZXggPSBmPy5zb3VyY2U/LmdsVGV4dHVyZTtcbiAgICBjb25zdCBod1JlcGVhdCA9XG4gICAgICAhZ28uaXNDcm9wcGVkICYmXG4gICAgICBnbFRleD8ud3JhcFMgPT09IFBoYXNlci5UZXh0dXJlcy5XcmFwTW9kZS5SRVBFQVQgJiZcbiAgICAgIGdsVGV4Py53cmFwVCA9PT0gUGhhc2VyLlRleHR1cmVzLldyYXBNb2RlLlJFUEVBVCAmJlxuICAgICAgZi51MCA9PT0gMCAmJiBmLnYwID09PSAxICYmIGYudTEgPT09IDEgJiYgZi52MSA9PT0gMDtcbiAgICBzdWJtaXR0ZXIuX3JlbmRlck9wdGlvbnMud3JhcEZyYW1lID0gIWh3UmVwZWF0O1xuICAgIGlmIChod1JlcGVhdCkge1xuICAgICAgY29uc3QgcSA9IHRoaXMudXZNYXRyaXgucXVhZDtcbiAgICAgIHFbMV0gPSAxIC0gcVsxXTtcbiAgICAgIHFbM10gPSAxIC0gcVszXTtcbiAgICAgIHFbNV0gPSAxIC0gcVs1XTtcbiAgICAgIHFbN10gPSAxIC0gcVs3XTtcbiAgICB9XG4gIH07XG59XG5cbmFzeW5jIGZ1bmN0aW9uIGJvb3QoKTogUHJvbWlzZTx2b2lkPiB7XG4gIGlmIChkb2N1bWVudC5mb250cz8ucmVhZHkpIHtcbiAgICBhd2FpdCBkb2N1bWVudC5mb250cy5yZWFkeTtcbiAgfVxuXG4gIGNvbnN0IHNhdmU6IFNhdmVEYXRhID0gYXdhaXQgbG9hZFBsYXllclNhdmUoKTtcbiAgdm9pZCBnYW1lQXVkaW8ucHJlbG9hZCgpO1xuXG4gIGNvbnN0IHNjZW5lID0gbmV3IFNhcmNvbWVyZVNjZW5lKCk7XG4gIGxldCBwYXVzZWQgPSBmYWxzZTtcblxuICBjb25zdCB1aSA9IG5ldyBHYW1lVUkoc2F2ZSwge1xuICAgIG9uU3RhcnRUcmlhbDogKCkgPT4ge1xuICAgICAgZ2FtZUF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICBnYW1lQXVkaW8ucGxheVVpKCk7XG4gICAgICB1aS5zaG93UGxheWluZyhzYXZlLnNlbGVjdGVkQ2hhbGxlbmdlKTtcbiAgICAgIHNjZW5lLnN0YXJ0VHJpYWwoc2F2ZS5zZWxlY3RlZENoYWxsZW5nZSwgc2F2ZS5mYXN0VHdpdGNoUGN0LCBzYXZlLnVwZ3JhZGVzKTtcbiAgICB9LFxuICAgIG9uU2VsZWN0Q2hhbGxlbmdlOiAoaWQ6IENoYWxsZW5nZUlkKSA9PiB7XG4gICAgICBnYW1lQXVkaW8ucGxheVVpKCk7XG4gICAgICBzYXZlLnNlbGVjdGVkQ2hhbGxlbmdlID0gaWQ7XG4gICAgICB1aS51cGRhdGVTYXZlKHNhdmUpO1xuICAgICAgdm9pZCBwZXJzaXN0UGxheWVyU2F2ZShzYXZlKTtcbiAgICB9LFxuICAgIG9uQ2hhbmdlRmliZXJNaXg6IChmYXN0UGN0OiBudW1iZXIpID0+IHtcbiAgICAgIHNhdmUuZmFzdFR3aXRjaFBjdCA9IGZhc3RQY3Q7XG4gICAgICB1aS51cGRhdGVTYXZlKHNhdmUpO1xuICAgIH0sXG4gICAgb25CdXlVcGdyYWRlOiAoa2V5OiBrZXlvZiBVcGdyYWRlTGV2ZWxzKSA9PiB7XG4gICAgICBjb25zdCBkZWYgPSBVUEdSQURFX0RFRlMuZmluZCgoZCkgPT4gZC5rZXkgPT09IGtleSk7XG4gICAgICBpZiAoIWRlZikgcmV0dXJuO1xuICAgICAgY29uc3QgbHZsID0gc2F2ZS51cGdyYWRlc1trZXldO1xuICAgICAgaWYgKGx2bCA+PSBNQVhfVVBHUkFERV9MRVZFTCkgcmV0dXJuO1xuICAgICAgY29uc3QgY29zdCA9IGdldFVwZ3JhZGVDb3N0KGRlZiwgbHZsKTtcbiAgICAgIGlmIChzYXZlLmJpb1BvaW50cyA8IGNvc3QpIHJldHVybjtcblxuICAgICAgc2F2ZS5iaW9Qb2ludHMgLT0gY29zdDtcbiAgICAgIHNhdmUudXBncmFkZXNba2V5XSA9IGx2bCArIDE7XG4gICAgICBnYW1lQXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIGdhbWVBdWRpby5wbGF5QXRwKCk7XG4gICAgICB1aS51cGRhdGVTYXZlKHNhdmUpO1xuICAgICAgdm9pZCBwZXJzaXN0UGxheWVyU2F2ZShzYXZlKTtcbiAgICB9LFxuICAgIG9uUmV0dXJuVG9TZXR1cDogKCkgPT4ge1xuICAgICAgZ2FtZUF1ZGlvLnBsYXlVaSgpO1xuICAgICAgc2NlbmUuc3RvcFRvVGl0bGUoKTtcbiAgICAgIHVpLnNob3dUaXRsZSgpO1xuICAgIH0sXG4gICAgb25SZXRyeVRyaWFsOiAoKSA9PiB7XG4gICAgICBnYW1lQXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIGdhbWVBdWRpby5wbGF5VWkoKTtcbiAgICAgIHVpLnNob3dQbGF5aW5nKHNhdmUuc2VsZWN0ZWRDaGFsbGVuZ2UpO1xuICAgICAgc2NlbmUuc3RhcnRUcmlhbChzYXZlLnNlbGVjdGVkQ2hhbGxlbmdlLCBzYXZlLmZhc3RUd2l0Y2hQY3QsIHNhdmUudXBncmFkZXMpO1xuICAgIH0sXG4gICAgb25Ub2dnbGVNdXRlOiAoKSA9PiB7XG4gICAgICByZXR1cm4gZ2FtZUF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgICB9LFxuICAgIG9uUHVsbDogKCkgPT4gc2NlbmUudHJpZ2dlckNhbGNpdW1QdWxsKCksXG4gICAgb25GbHVzaDogKCkgPT4gc2NlbmUudHJpZ2dlckNhcGlsbGFyeUZsdXNoKCksXG4gICAgb25TdGFiaWxpemU6ICgpID0+IHNjZW5lLnRyaWdnZXJBdHBTdGFiaWxpemUoKSxcbiAgfSk7XG5cbiAgdWkuc2V0TXV0ZUxhYmVsKGdhbWVBdWRpby5pc011dGVkKCkpO1xuXG4gIHNjZW5lLnNldENhbGxiYWNrcyh7XG4gICAgb25IdWRVcGRhdGU6IChzbmFwKSA9PiB1aS51cGRhdGVIdWQoc25hcCksXG4gICAgb25BbGVydDogKHRleHQsIGtpbmQsIGR1cmF0aW9uTXMpID0+IHVpLnNob3dBbGVydCh0ZXh0LCBraW5kLCBkdXJhdGlvbk1zKSxcbiAgICBvblRyaWFsQ29tcGxldGU6IChzdW1tYXJ5KSA9PiB7XG4gICAgICBzYXZlLmJpb1BvaW50cyArPSBzdW1tYXJ5LmVhcm5lZEJpb1BvaW50cztcbiAgICAgIGlmIChzdW1tYXJ5LnNjb3JlID4gKHNhdmUuYmVzdFNjb3Jlc1tzdW1tYXJ5LmNoYWxsZW5nZUlkXSB8fCAwKSkge1xuICAgICAgICBzYXZlLmJlc3RTY29yZXNbc3VtbWFyeS5jaGFsbGVuZ2VJZF0gPSBzdW1tYXJ5LnNjb3JlO1xuICAgICAgfVxuICAgICAgaWYgKHN1bW1hcnkudmljdG9yeSAmJiAhc2F2ZS5jb21wbGV0ZWRDaGFsbGVuZ2VzLmluY2x1ZGVzKHN1bW1hcnkuY2hhbGxlbmdlSWQpKSB7XG4gICAgICAgIHNhdmUuY29tcGxldGVkQ2hhbGxlbmdlcy5wdXNoKHN1bW1hcnkuY2hhbGxlbmdlSWQpO1xuICAgICAgfVxuICAgICAgdm9pZCBwZXJzaXN0UGxheWVyU2F2ZShzYXZlKTtcbiAgICAgIHVpLnVwZGF0ZVNhdmUoc2F2ZSk7XG4gICAgICB1aS5zaG93U3VtbWFyeShzdW1tYXJ5KTtcbiAgICB9LFxuICAgIG9uUmVhZHk6ICgpID0+IHtcbiAgICAgIHVpLnNob3dUaXRsZSgpO1xuICAgIH0sXG4gIH0pO1xuXG4gIGNvbnN0IGdhbWUgPSBuZXcgUGhhc2VyLkdhbWUoe1xuICAgIHR5cGU6IFBoYXNlci5BVVRPLFxuICAgIHBhcmVudDogJ2dhbWUtcm9vdCcsXG4gICAgd2lkdGg6IHdpbmRvdy5pbm5lcldpZHRoLFxuICAgIGhlaWdodDogd2luZG93LmlubmVySGVpZ2h0LFxuICAgIGJhY2tncm91bmRDb2xvcjogJyMwYzBkMWYnLFxuICAgIHNjYWxlOiB7XG4gICAgICBtb2RlOiBQaGFzZXIuU2NhbGUuUkVTSVpFLFxuICAgICAgYXV0b0NlbnRlcjogUGhhc2VyLlNjYWxlLk5PX0NFTlRFUixcbiAgICB9LFxuICAgIHJlbmRlcjoge1xuICAgICAgYW50aWFsaWFzOiB0cnVlLFxuICAgICAgbWlwbWFwRmlsdGVyOiAnTElORUFSX01JUE1BUF9MSU5FQVInLFxuICAgIH0sXG4gICAgY2FsbGJhY2tzOiB7XG4gICAgICBwb3N0Qm9vdDogKGcpID0+IHtcbiAgICAgICAgZW5hYmxlVGlsZVNwcml0ZUhhcmR3YXJlUmVwZWF0KGcpO1xuICAgICAgICBnLmNhbnZhcz8uYWRkRXZlbnRMaXN0ZW5lcignd2ViZ2xjb250ZXh0bG9zdCcsIChlKSA9PiB7XG4gICAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICB9KTtcbiAgICAgIH0sXG4gICAgfSxcbiAgICBzY2VuZTogW3NjZW5lXSxcbiAgfSk7XG5cbiAgYmluZEF1dG9TYXZlKCgpID0+IHNhdmUpO1xuXG4gIC8vIEV4cG9zZSBkZXRlcm1pbmlzdGljIHdpbmRvdy5nYW1lIGRlYnVnICYgcGxheXRlc3QgaGFuZGxlXG4gIHdpbmRvdy5nYW1lID0ge1xuICAgIGdldCBzdGF0ZSgpIHtcbiAgICAgIHJldHVybiB7XG4gICAgICAgIHNjcmVlbjogc2NlbmUuc2NyZWVuLFxuICAgICAgICBjaGFsbGVuZ2U6IHNjZW5lLmNoYWxsZW5nZUlkLFxuICAgICAgICBzY29yZTogTWF0aC5yb3VuZChzY2VuZS5zY29yZSksXG4gICAgICAgIGxpdmVzOiBzY2VuZS5saXZlcyxcbiAgICAgICAgYXRwOiBNYXRoLnJvdW5kKHNjZW5lLmF0cCksXG4gICAgICAgIGxhY3RhdGU6IE1hdGgucm91bmQoc2NlbmUubGFjdGF0ZSksXG4gICAgICAgIHByb2dyZXNzUGN0OiBNYXRoLnJvdW5kKHNjZW5lLmdldFByb2dyZXNzUGN0KCkpLFxuICAgICAgICBmYXN0VHdpdGNoUGN0OiBzYXZlLmZhc3RUd2l0Y2hQY3QsXG4gICAgICAgIGJpb1BvaW50czogc2F2ZS5iaW9Qb2ludHMsXG4gICAgICAgIHBsYXllcjoge1xuICAgICAgICAgIHg6IE1hdGgucm91bmQoc2NlbmUucGxheWVyWCksXG4gICAgICAgICAgeTogTWF0aC5yb3VuZChzY2VuZS5wbGF5ZXJZKSxcbiAgICAgICAgICB2eDogTWF0aC5yb3VuZChzY2VuZS5wbGF5ZXJWeCksXG4gICAgICAgICAgdnk6IE1hdGgucm91bmQoc2NlbmUucGxheWVyVnkpLFxuICAgICAgICAgIGdyb3VuZGVkOiBzY2VuZS5ncm91bmRlZCxcbiAgICAgICAgfSxcbiAgICAgIH07XG4gICAgfSxcbiAgICBzaW0oc2Vjb25kczogbnVtYmVyKSB7XG4gICAgICBjb25zdCBzdGVwcyA9IE1hdGgubWF4KDEsIE1hdGgucm91bmQoc2Vjb25kcyAqIDYwKSk7XG4gICAgICBjb25zdCBkdCA9IHNlY29uZHMgLyBzdGVwcztcbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgc3RlcHM7IGkrKykge1xuICAgICAgICBzY2VuZS5zdGVwU2ltKGR0KTtcbiAgICAgIH1cbiAgICB9LFxuICAgIHBhdXNlKCkge1xuICAgICAgaWYgKCFwYXVzZWQpIHtcbiAgICAgICAgcGF1c2VkID0gdHJ1ZTtcbiAgICAgICAgZ2FtZS5zY2VuZS5wYXVzZSgnU2FyY29tZXJlU2NlbmUnKTtcbiAgICAgIH1cbiAgICB9LFxuICAgIHJlc3VtZSgpIHtcbiAgICAgIGlmIChwYXVzZWQpIHtcbiAgICAgICAgcGF1c2VkID0gZmFsc2U7XG4gICAgICAgIGdhbWUuc2NlbmUucmVzdW1lKCdTYXJjb21lcmVTY2VuZScpO1xuICAgICAgfVxuICAgIH0sXG4gICAgc3RhcnRUcmlhbChjaGFsbGVuZ2U/OiBDaGFsbGVuZ2VJZCkge1xuICAgICAgaWYgKGNoYWxsZW5nZSkgc2F2ZS5zZWxlY3RlZENoYWxsZW5nZSA9IGNoYWxsZW5nZTtcbiAgICAgIHVpLnNob3dQbGF5aW5nKHNhdmUuc2VsZWN0ZWRDaGFsbGVuZ2UpO1xuICAgICAgc2NlbmUuc3RhcnRUcmlhbChzYXZlLnNlbGVjdGVkQ2hhbGxlbmdlLCBzYXZlLmZhc3RUd2l0Y2hQY3QsIHNhdmUudXBncmFkZXMpO1xuICAgIH0sXG4gICAgdHJpZ2dlclB1bGwoKSB7XG4gICAgICBzY2VuZS50cmlnZ2VyQ2FsY2l1bVB1bGwoKTtcbiAgICB9LFxuICAgIHRyaWdnZXJGbHVzaCgpIHtcbiAgICAgIHNjZW5lLnRyaWdnZXJDYXBpbGxhcnlGbHVzaCgpO1xuICAgIH0sXG4gICAgdHJpZ2dlclN0YWJpbGl6ZSgpIHtcbiAgICAgIHNjZW5lLnRyaWdnZXJBdHBTdGFiaWxpemUoKTtcbiAgICB9LFxuICB9O1xufVxuXG52b2lkIGJvb3QoKTtcbiIsICJpbXBvcnQgdHlwZSB7IENoYWxsZW5nZUNvbmZpZywgQ2hhbGxlbmdlSWQsIEZpYmVyU3RhdHMsIFNhdmVEYXRhLCBVcGdyYWRlTGV2ZWxzIH0gZnJvbSAnLi90eXBlcyc7XG5cbmV4cG9ydCBjb25zdCBNQVhfVVBHUkFERV9MRVZFTCA9IDU7XG5cbmV4cG9ydCBjb25zdCBERUZBVUxUX1NBVkU6IFNhdmVEYXRhID0ge1xuICBzY2hlbWFWZXJzaW9uOiAxLFxuICBiaW9Qb2ludHM6IDQwLFxuICBmYXN0VHdpdGNoUGN0OiAzNSxcbiAgc2VsZWN0ZWRDaGFsbGVuZ2U6ICdtYXJhdGhvbicsXG4gIHVwZ3JhZGVzOiB7XG4gICAgYXRwQm9vc3RlcjogMCxcbiAgICBjYXBpbGxhcnlOZXR3b3JrOiAwLFxuICAgIGNhbGNpdW1DaGFubmVsOiAwLFxuICB9LFxuICBiZXN0U2NvcmVzOiB7XG4gICAgbWFyYXRob246IDAsXG4gICAgc3ByaW50OiAwLFxuICAgIHByZWNpc2lvbjogMCxcbiAgfSxcbiAgY29tcGxldGVkQ2hhbGxlbmdlczogW10sXG59O1xuXG5leHBvcnQgY29uc3QgQ0hBTExFTkdFUzogUmVjb3JkPENoYWxsZW5nZUlkLCBDaGFsbGVuZ2VDb25maWc+ID0ge1xuICBtYXJhdGhvbjoge1xuICAgIGlkOiAnbWFyYXRob24nLFxuICAgIG5hbWU6ICdFbmR1cmFuY2UgVHJlayAoNDJrbSknLFxuICAgIHNob3J0TGFiZWw6ICc0MmttIFRyZWsnLFxuICAgIHRhZzogJ0VORFVSQU5DRSBcdTIwMjIgU0xPVy1UV0lUQ0gnLFxuICAgIGRlc2NyaXB0aW9uOiAnUGFjZSBhIDQya20gbWFyYXRob24gYWNyb3NzIHNsaWRpbmcgYWN0aW4gdHJhY2tzLiBDbGVhciBsYWN0aWMgYWNpZCBzdXJnZXMgYW5kIHN0YWJpbGl6ZSBzdWRkZW4gQVRQIGRyb3BzLicsXG4gICAgcmVjb21tZW5kZWRNaXg6ICdCZXN0OiAxNSVcdTIwMTM0MCUgRmFzdC1Ud2l0Y2gnLFxuICAgIHVuaXRMYWJlbDogJ2ttJyxcbiAgICB0YXJnZXRWYWx1ZTogNDIuMCxcbiAgICB3b3JsZERpc3RhbmNlR29hbDogODQwMCxcbiAgICByaHl0aG1QZXJpb2RTZWM6IDEuMTgsXG4gICAgbGFjdGF0ZVN1cmdlSW50ZXJ2YWw6IDcuNSxcbiAgICBhdHBEcm9wSW50ZXJ2YWw6IDEwLjUsXG4gICAgYmFzZVRyYWNrR2FwOiAxMTAsXG4gICAgbWF4TGl2ZXM6IDMsXG4gIH0sXG4gIHNwcmludDoge1xuICAgIGlkOiAnc3ByaW50JyxcbiAgICBuYW1lOiAnMTAwbSBFeHBsb3NpdmUgU3ByaW50JyxcbiAgICBzaG9ydExhYmVsOiAnMTAwbSBTcHJpbnQnLFxuICAgIHRhZzogJ1BPV0VSIFx1MjAyMiBGQVNULVRXSVRDSCcsXG4gICAgZGVzY3JpcHRpb246ICdGaXJlIGV4cGxvc2l2ZSBteW9zaW4gcG93ZXItc3Ryb2tlcyBhY3Jvc3Mgd2lkZSBhY3RpbiBnYXBzLiBIdWdlIHByb3B1bHNpb24sIGludGVuc2UgQVRQIGJ1cm4uJyxcbiAgICByZWNvbW1lbmRlZE1peDogJ0Jlc3Q6IDY1JVx1MjAxMzk1JSBGYXN0LVR3aXRjaCcsXG4gICAgdW5pdExhYmVsOiAnbScsXG4gICAgdGFyZ2V0VmFsdWU6IDEwMCxcbiAgICB3b3JsZERpc3RhbmNlR29hbDogNTQwMCxcbiAgICByaHl0aG1QZXJpb2RTZWM6IDAuODYsXG4gICAgbGFjdGF0ZVN1cmdlSW50ZXJ2YWw6IDYuMCxcbiAgICBhdHBEcm9wSW50ZXJ2YWw6IDguNSxcbiAgICBiYXNlVHJhY2tHYXA6IDE2NSxcbiAgICBtYXhMaXZlczogMyxcbiAgfSxcbiAgcHJlY2lzaW9uOiB7XG4gICAgaWQ6ICdwcmVjaXNpb24nLFxuICAgIG5hbWU6ICdQcmVjaXNpb24gV2F0Y2htYWtpbmcnLFxuICAgIHNob3J0TGFiZWw6ICdXYXRjaG1ha2luZycsXG4gICAgdGFnOiAnQ09OVFJPTCBcdTIwMjIgTUlDUk8tUkFUQ0hFVCcsXG4gICAgZGVzY3JpcHRpb246ICdDYWxpYnJhdGUgMTAgZGVsaWNhdGUgZXNjYXBlbWVudCBnZWFycyB3aXRoIGdlbnRsZSBDYVx1MDBCMlx1MjA3QSBwdWxscy4gT3Zlci1wdWxsaW5nIG9yIG1pc3NpbmcgdGhlIHN3ZWV0IHNwb3QgcmF0dGxlcyB0aGUgZ2Vhci4nLFxuICAgIHJlY29tbWVuZGVkTWl4OiAnQmVzdDogMTAlXHUyMDEzMzUlIEZhc3QtVHdpdGNoJyxcbiAgICB1bml0TGFiZWw6ICdnZWFycycsXG4gICAgdGFyZ2V0VmFsdWU6IDEwLFxuICAgIHdvcmxkRGlzdGFuY2VHb2FsOiAzMDAwLFxuICAgIHJoeXRobVBlcmlvZFNlYzogMS4zMixcbiAgICBsYWN0YXRlU3VyZ2VJbnRlcnZhbDogOS41LFxuICAgIGF0cERyb3BJbnRlcnZhbDogMTMuMCxcbiAgICBiYXNlVHJhY2tHYXA6IDkwLFxuICAgIG1heExpdmVzOiAzLFxuICB9LFxufTtcblxuZXhwb3J0IGludGVyZmFjZSBVcGdyYWRlRGVmIHtcbiAga2V5OiBrZXlvZiBVcGdyYWRlTGV2ZWxzO1xuICBuYW1lOiBzdHJpbmc7XG4gIGRlc2NyaXB0aW9uOiBzdHJpbmc7XG4gIGJhc2VDb3N0OiBudW1iZXI7XG4gIGNvc3RTdGVwOiBudW1iZXI7XG59XG5cbmV4cG9ydCBjb25zdCBVUEdSQURFX0RFRlM6IFVwZ3JhZGVEZWZbXSA9IFtcbiAge1xuICAgIGtleTogJ2F0cEJvb3N0ZXInLFxuICAgIG5hbWU6ICdBVFAgQm9vc3RlcnMnLFxuICAgIGRlc2NyaXB0aW9uOiAnTWl0b2Nob25kcmlhbCBkZW5zaXR5IHVwZ3JhZGU6ICsyMiUgQVRQIHJlZ2VuZXJhdGlvbiAmIHN0cm9uZ2VyIEFUUCBvcmIgcmVjb3ZlcnkgcGVyIGxldmVsLicsXG4gICAgYmFzZUNvc3Q6IDM1LFxuICAgIGNvc3RTdGVwOiAzMCxcbiAgfSxcbiAge1xuICAgIGtleTogJ2NhcGlsbGFyeU5ldHdvcmsnLFxuICAgIG5hbWU6ICdDYXBpbGxhcnkgTmV0d29ya3MnLFxuICAgIGRlc2NyaXB0aW9uOiAnVmFzY3VsYXIgb3h5Z2VuYXRpb24gdXBncmFkZTogLTE0JSBsYWN0aWMgYWNpZCBidWlsZHVwICYgZmFzdGVyIENhcGlsbGFyeSBGbHVzaCBjb29sZG93bi4nLFxuICAgIGJhc2VDb3N0OiA0MCxcbiAgICBjb3N0U3RlcDogMzUsXG4gIH0sXG4gIHtcbiAgICBrZXk6ICdjYWxjaXVtQ2hhbm5lbCcsXG4gICAgbmFtZTogJ0NhbGNpdW0gQ2hhbm5lbHMnLFxuICAgIGRlc2NyaXB0aW9uOiAnU2FyY29wbGFzbWljIHJldGljdWx1bSBib29zdDogd2lkZXIgUGVyZmVjdCBTeW5jIHdpbmRvdyAmICsxMCUgcmF0Y2hldCBwcm9wdWxzaW9uIGVmZmljaWVuY3kuJyxcbiAgICBiYXNlQ29zdDogNDUsXG4gICAgY29zdFN0ZXA6IDM1LFxuICB9LFxuXTtcblxuZXhwb3J0IGZ1bmN0aW9uIGdldFVwZ3JhZGVDb3N0KGRlZjogVXBncmFkZURlZiwgY3VycmVudExldmVsOiBudW1iZXIpOiBudW1iZXIge1xuICByZXR1cm4gZGVmLmJhc2VDb3N0ICsgY3VycmVudExldmVsICogZGVmLmNvc3RTdGVwO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gY29tcHV0ZUZpYmVyU3RhdHMoZmFzdFR3aXRjaFBjdDogbnVtYmVyLCB1cGdyYWRlczogVXBncmFkZUxldmVscyk6IEZpYmVyU3RhdHMge1xuICBjb25zdCBmID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oMTAwLCBmYXN0VHdpdGNoUGN0KSkgLyAxMDA7IC8vIDAgPSBwdXJlIHNsb3csIDEgPSBwdXJlIGZhc3RcbiAgY29uc3QgcyA9IDEgLSBmO1xuXG4gIGNvbnN0IGF0cEx2bCA9IHVwZ3JhZGVzLmF0cEJvb3N0ZXI7XG4gIGNvbnN0IGNhcEx2bCA9IHVwZ3JhZGVzLmNhcGlsbGFyeU5ldHdvcms7XG4gIGNvbnN0IGNhTHZsID0gdXBncmFkZXMuY2FsY2l1bUNoYW5uZWw7XG5cbiAgLy8gQmlvbWVjaGFuaWNhbCB0cmFkZS1vZmY6XG4gIC8vIEZhc3QtdHdpdGNoID0gaGlnaGVyIGxhdW5jaCBmb3JjZSwgZmFzdGVyIHNwZWVkLCBoaWdoZXIgQVRQIGJ1cm4sIGhpZ2hlciBsYWN0YXRlIGJ1aWxkdXAsIG5hcnJvd2VyIHByZWNpc2lvblxuICAvLyBTbG93LXR3aXRjaCA9IGxvd2VyIEFUUCBidXJuLCBoaWdoZXIgcGFzc2l2ZSBBVFAgcmVnZW4sIHN0cm9uZyBsYWN0YXRlIHJlc2lzdGFuY2UsIHdpZGVyIHByZWNpc2lvbiB3aW5kb3dcbiAgY29uc3QgbGF1bmNoRm9yY2VYID0gKDI1NSArIGYgKiAyMjUpICogKDEgKyBjYUx2bCAqIDAuMDgpO1xuICBjb25zdCBsYXVuY2hGb3JjZVkgPSAzOTUgKyBmICogMTI1O1xuXG4gIGNvbnN0IGF0cENvc3RQZXJQdWxsID0gKDguNSArIGYgKiAxMi41KSAqICgxIC0gY2FMdmwgKiAwLjA0KTtcbiAgY29uc3QgYXRwUmVnZW5QZXJTZWMgPSAoMTEuNSArIHMgKiAxMC41KSAqICgxICsgYXRwTHZsICogMC4yMik7XG5cbiAgY29uc3QgbGFjdGF0ZVBlclB1bGwgPSAoMy44ICsgZiAqIDguMikgKiBNYXRoLm1heCgwLjM1LCAxIC0gY2FwTHZsICogMC4xNCk7XG4gIGNvbnN0IGxhY3RhdGVEZWNheVBlclNlYyA9ICgyLjggKyBzICogNC40KSAqICgxICsgY2FwTHZsICogMC4xNik7XG5cbiAgY29uc3QgZmx1c2hDb29sZG93blNlYyA9IE1hdGgubWF4KDIuMiwgNS4yIC0gY2FwTHZsICogMC41NSk7XG4gIGNvbnN0IHN5bmNXaW5kb3dIYWxmID0gTWF0aC5taW4oMC4yNywgMC4xMjUgKyBzICogMC4wNjUgKyBjYUx2bCAqIDAuMDE2KTtcblxuICByZXR1cm4ge1xuICAgIGZhc3RUd2l0Y2hQY3Q6IE1hdGgucm91bmQoZiAqIDEwMCksXG4gICAgc2xvd1R3aXRjaFBjdDogTWF0aC5yb3VuZChzICogMTAwKSxcbiAgICBwb3dlclJhdGluZzogTWF0aC5taW4oMTAwLCBNYXRoLnJvdW5kKDM1ICsgZiAqIDU4ICsgY2FMdmwgKiA0KSksXG4gICAgZW5kdXJhbmNlUmF0aW5nOiBNYXRoLm1pbigxMDAsIE1hdGgucm91bmQoMjggKyBzICogNjIgKyBjYXBMdmwgKiA1KSksXG4gICAgYXRwUmVnZW5SYXRpbmc6IE1hdGgubWluKDEwMCwgTWF0aC5yb3VuZCgzMCArIHMgKiA0NSArIGF0cEx2bCAqIDkpKSxcbiAgICBwcmVjaXNpb25SYXRpbmc6IE1hdGgubWluKDEwMCwgTWF0aC5yb3VuZCgzMiArIHMgKiA1NiArIGNhTHZsICogNSkpLFxuICAgIGxhdW5jaEZvcmNlWCxcbiAgICBsYXVuY2hGb3JjZVksXG4gICAgYXRwQ29zdFBlclB1bGwsXG4gICAgYXRwUmVnZW5QZXJTZWMsXG4gICAgbGFjdGF0ZVBlclB1bGwsXG4gICAgbGFjdGF0ZURlY2F5UGVyU2VjLFxuICAgIGZsdXNoQ29vbGRvd25TZWMsXG4gICAgc3luY1dpbmRvd0hhbGYsXG4gIH07XG59XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IFBsYXRmb3JtIHN0b3JhZ2UsIGF1dG8tc2F2ZSwgYW5kIHRvdWNoLWdhbWVwYWQgaGVscGVycyBmb3JcbiAqIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIFdyYXBzIGB3aW5kb3cucGlsbG93Zm9ydD8uc3RvcmFnZWAgKHdpdGggYSBzYWZlIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrIGZvclxuICogbG9jYWwgcGxheXRlc3RzIGFuZCBzdGFuZGFsb25lIHByZXZpZXdzKSBhbmQgYHdpbmRvdy5waWxsb3dmb3J0Py5nYW1lcGFkYFxuICogc28gZ2FtZXMgZG8gbm90IG5lZWQgdG8gcmUtaW1wbGVtZW50IHBlcnNpc3RlbmNlIHBsdW1iaW5nIG9yIHJlYWQgU0RLIGAuZC50c2BcbiAqIGZpbGVzIG9uIGV2ZXJ5IGJ1aWxkLlxuICovXG5cbi8qKiBBIHRvdWNoLWdhbWVwYWQgYnV0dG9uIHNwZWMgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCB0eXBlIEdhbWVwYWRCdXR0b24gPSB0cnVlIHwgc3RyaW5nIHwge2xhYmVsOiBzdHJpbmc7IGtleTogc3RyaW5nfTtcblxuLyoqIFRvdWNoLWdhbWVwYWQgY29udHJvbCBsYXlvdXQgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgR2FtZXBhZENvbnRyb2xzIHtcbiAgZHBhZD86IHRydWUgfCAnYXJyb3dzJyB8ICd3YXNkJztcbiAgYT86IEdhbWVwYWRCdXR0b247XG4gIGI/OiBHYW1lcGFkQnV0dG9uO1xuICB4PzogR2FtZXBhZEJ1dHRvbjtcbiAgeT86IEdhbWVwYWRCdXR0b247XG4gIGxvb2s/OiAoZHg6IG51bWJlciwgZHk6IG51bWJlcikgPT4gdm9pZDtcbiAgem9vbT86IHRydWU7XG59XG5cbi8qKiBPcHRpb25zIGZvciByZWdpc3RlckF1dG9TYXZlKCksIG1hdGNoaW5nIGBwaWxsb3dmb3J0L3N0b3JhZ2UuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1dG9TYXZlT3B0aW9ucyB7XG4gIC8qKiBQZXJpb2RpYyBzYXZlIGludGVydmFsIGluIG1zIChkZWZhdWx0IDEwMDAwLCBtaW4gMTAwMDsgMCBkaXNhYmxlcykuICovXG4gIGludGVydmFsTXM/OiBudW1iZXI7XG4gIC8qKiBXaGVuIHNldCwgcGVyc2lzdHMgdGhlIGNhbGxiYWNrJ3MgcmV0dXJuIHZhbHVlIHVuZGVyIHRoaXMgc2luZ2xlIGtleS4gKi9cbiAga2V5Pzogc3RyaW5nO1xufVxuXG4vKiogQ2FsbGJhY2sgcGFzc2VkIHRvIHJlZ2lzdGVyQXV0b1NhdmUoKS4gKi9cbmV4cG9ydCB0eXBlIEF1dG9TYXZlQ2FsbGJhY2sgPSAoXG4gIHJlYXNvbjogc3RyaW5nLFxuKSA9PlxuICB8IFJlY29yZDxzdHJpbmcsIHVua25vd24+XG4gIHwgdW5rbm93blxuICB8IHZvaWRcbiAgfCBQcm9taXNlPFJlY29yZDxzdHJpbmcsIHVua25vd24+IHwgdW5rbm93biB8IHZvaWQ+O1xuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydFN0b3JhZ2Uge1xuICBnZXQ8VCA9IHVua25vd24+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU/OiBUKTogUHJvbWlzZTxUIHwgbnVsbD47XG4gIHNldDxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+O1xuICBkZWxldGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+O1xuICBvbkF1dG9TYXZlKGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLCBvcHRpb25zPzogQXV0b1NhdmVPcHRpb25zKTogKCkgPT4gdm9pZDtcbn1cblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRHbG9iYWwge1xuICBzdG9yYWdlPzogUGlsbG93Zm9ydFN0b3JhZ2U7XG4gIGdhbWVwYWQ/OiB7XG4gICAgc2V0Q29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkO1xuICB9O1xufVxuXG4vKipcbiAqIE1heCB0aW1lIChtcykgdG8gd2FpdCBmb3IgdGhlIHBhcmVudC1mcmFtZSBzdG9yYWdlIGJyaWRnZSBiZWZvcmUgZmFsbGluZyBiYWNrXG4gKiB0byBgbG9jYWxTdG9yYWdlYC4gUHJldmVudHMgMTVzIGZyZWV6ZXMgd2hlbiBhIGdhbWUgaXMgZW1iZWRkZWQgaW4gYW4gaWZyYW1lXG4gKiB3aXRob3V0IFBpbGxvd2ZvcnQncyBzdG9yYWdlIGhvc3QgKGUuZy4gWmlwbGluZSBTeFMgb3IgQ3Jvd2RQaXgpLlxuICovXG5jb25zdCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyA9IDIwMDA7XG5cbi8qKiBTdG9yYWdlIGluc3RhbmNlcyB0aGF0IHRpbWVkIG91dCB3aXRoIG5vIGhvc3QgcmVzcG9uZGVyIChjaXJjdWl0IGJyZWFrZXIpLiAqL1xuY29uc3QgdGltZWRPdXRTdG9yYWdlcyA9IG5ldyBXZWFrU2V0PFBpbGxvd2ZvcnRTdG9yYWdlPigpO1xuXG5mdW5jdGlvbiBnZXRQaWxsb3dmb3J0KCk6IFBpbGxvd2ZvcnRHbG9iYWwgfCB1bmRlZmluZWQge1xuICByZXR1cm4gKGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfSkucGlsbG93Zm9ydDtcbn1cblxuZnVuY3Rpb24gY2FsbEhvc3RTdG9yYWdlPFQ+KFxuICBzdG9yYWdlOiBQaWxsb3dmb3J0U3RvcmFnZSxcbiAgZm46ICgpID0+IFByb21pc2U8VD4sXG4pOiBQcm9taXNlPFQ+IHtcbiAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIFByb21pc2UucmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgfVxuICByZXR1cm4gbmV3IFByb21pc2U8VD4oKHJlc29sdmUsIHJlamVjdCkgPT4ge1xuICAgIGxldCBzZXR0bGVkID0gZmFsc2U7XG4gICAgY29uc3QgdGltZXIgPSBzZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgIGlmIChzZXR0bGVkKSByZXR1cm47XG4gICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgIHRpbWVkT3V0U3RvcmFnZXMuYWRkKHN0b3JhZ2UpO1xuICAgICAgY29uc29sZS53YXJuKFxuICAgICAgICAnW3dlYi1raXRdIGhvc3Qgc3RvcmFnZSB0aW1lZCBvdXQ7IGZhbGxpbmcgYmFjayB0byBsb2NhbFN0b3JhZ2UgZm9yIHRoaXMgc2Vzc2lvbi4nLFxuICAgICAgKTtcbiAgICAgIHJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gICAgfSwgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMpO1xuXG4gICAgUHJvbWlzZS5yZXNvbHZlKClcbiAgICAgIC50aGVuKGZuKVxuICAgICAgLnRoZW4oXG4gICAgICAgICh2YWx1ZSkgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlc29sdmUodmFsdWUpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICAgKGVycikgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlamVjdChlcnIpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICk7XG4gIH0pO1xufVxuXG5mdW5jdGlvbiByZWFkTG9jYWxTdG9yYWdlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBUIHtcbiAgdHJ5IHtcbiAgICBjb25zdCByYXcgPSBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uZ2V0SXRlbShrZXkpO1xuICAgIGlmIChyYXcgPT09IG51bGwgfHwgcmF3ID09PSB1bmRlZmluZWQpIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gICAgcmV0dXJuIEpTT04ucGFyc2UocmF3KSBhcyBUO1xuICB9IGNhdGNoIHtcbiAgICByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICB9XG59XG5cbmZ1bmN0aW9uIHdyaXRlTG9jYWxTdG9yYWdlKGtleTogc3RyaW5nLCB2YWx1ZTogdW5rbm93bik6IHZvaWQge1xuICB0cnkge1xuICAgIGlmICh2YWx1ZSA9PT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCBzZXJpYWxpemVkID0gSlNPTi5zdHJpbmdpZnkodmFsdWUpO1xuICAgIGlmIChzZXJpYWxpemVkICE9PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5zZXRJdGVtKGtleSwgc2VyaWFsaXplZCk7XG4gICAgfVxuICB9IGNhdGNoIHtcbiAgICAvLyBPcGFxdWUgYmxvYjogaWZyYW1lcyBhbmQgcXVvdGEgZXJyb3JzIHRocm93OyBpZ25vcmUgc2FmZWx5LlxuICB9XG59XG5cbi8qKlxuICogUmVhZHMgcGVyc2lzdGVkIEpTT04gZm9yIGBrZXlgLCBmYWxsaW5nIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAgYW5kIHRoZW5cbiAqIGBkZWZhdWx0VmFsdWVgIHdoZW4gbWlzc2luZyBvciB1bnJlYWRhYmxlLlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gbG9hZFN0YXRlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmdldCkge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCB2YWx1ZSA9IGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PlxuICAgICAgICBzdG9yYWdlLmdldDxUPihrZXksIGRlZmF1bHRWYWx1ZSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHZhbHVlID09PSBudWxsIHx8IHZhbHVlID09PSB1bmRlZmluZWQgPyBkZWZhdWx0VmFsdWUgOiB2YWx1ZTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHJldHVybiByZWFkTG9jYWxTdG9yYWdlKGtleSwgZGVmYXVsdFZhbHVlKTtcbn1cblxuLyoqXG4gKiBQZXJzaXN0cyBKU09OLXNlcmlhbGl6YWJsZSBgdmFsdWVgIHVuZGVyIGBrZXlgIHZpYSBwbGF0Zm9ybSBzdG9yYWdlLCBmYWxsaW5nXG4gKiBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgLiBOZXZlciB0aHJvd3Mgb24gc3RvcmFnZSB1bmF2YWlsYWJpbGl0eS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHNhdmVTdGF0ZTxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LnNldCkge1xuICAgIHRyeSB7XG4gICAgICByZXR1cm4gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2Uuc2V0KGtleSwgdmFsdWUpKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHdyaXRlTG9jYWxTdG9yYWdlKGtleSwgdmFsdWUpO1xuICByZXR1cm4gdmFsdWU7XG59XG5cbi8qKiBEZWxldGVzIGBrZXlgIGZyb20gcGxhdGZvcm0gc3RvcmFnZSAob3IgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2spLiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGRlbGV0ZVN0YXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5kZWxldGUpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2UuZGVsZXRlKGtleSkpO1xuICAgICAgcmV0dXJuO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgdHJ5IHtcbiAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaW4gb3BhcXVlIGlmcmFtZXMuXG4gIH1cbn1cblxuZnVuY3Rpb24gbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogdm9pZCB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICB3cml0ZUxvY2FsU3RvcmFnZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgZm9yIChjb25zdCBbaywgdl0gb2YgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPikpIHtcbiAgICAgIGlmICh2ICE9PSB1bmRlZmluZWQpIHdyaXRlTG9jYWxTdG9yYWdlKGssIHYpO1xuICAgIH1cbiAgfVxufVxuXG5hc3luYyBmdW5jdGlvbiBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IFByb21pc2U8dm9pZD4ge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgYXdhaXQgc2F2ZVN0YXRlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pXG4gICAgICAgIC5maWx0ZXIoKFssIHZdKSA9PiB2ICE9PSB1bmRlZmluZWQpXG4gICAgICAgIC5tYXAoKFtrLCB2XSkgPT4gc2F2ZVN0YXRlKGssIHYpKSxcbiAgICApO1xuICB9XG59XG5cbi8qKlxuICogUmVnaXN0ZXJzIGFuIGF1dG8tc2F2ZSBjYWxsYmFjayB1c2luZyBgcGlsbG93Zm9ydC5zdG9yYWdlLm9uQXV0b1NhdmVgIHdoZW5cbiAqIGF2YWlsYWJsZSwgb3IgZmFsbHMgYmFjayB0byBgdmlzaWJpbGl0eWNoYW5nZWAsIGBwYWdlaGlkZWAsIGFuZCBhIHBlcmlvZGljXG4gKiB0aW1lciB3cml0aW5nIHRocm91Z2ggYHNhdmVTdGF0ZWAuIFJldHVybnMgYHVuc3Vic2NyaWJlKClgLlxuICovXG5leHBvcnQgZnVuY3Rpb24gcmVnaXN0ZXJBdXRvU2F2ZShcbiAgY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyA9IHt9LFxuKTogKCkgPT4gdm9pZCB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5vbkF1dG9TYXZlICYmICF0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBzdG9yYWdlLm9uQXV0b1NhdmUoYXN5bmMgKHJlYXNvbikgPT4ge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgICAgICByZXR1cm4gdW5kZWZpbmVkO1xuICAgICAgfVxuICAgICAgLy8gTWlycm9yIHRvIGxvY2FsU3RvcmFnZSAoY2F1Z2h0IG5vLW9wIGluIHJlYWwgUGlsbG93Zm9ydCBnYW1lIGlmcmFtZXMpXG4gICAgICAvLyBzbyBob3N0bGVzcyBpZnJhbWVzIHN0aWxsIHBlcnNpc3QgaWYgbm8gZWFybGllciByZWFkIHRpbWVkIG91dCwgd2hpbGVcbiAgICAgIC8vIHJldHVybmluZyBgZGF0YWAgcHJlc2VydmVzIHN0b3JhZ2UuanMncyBzZXRCYXRjaCArIGZsdXNoSW1tZWRpYXRlLlxuICAgICAgbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShkYXRhLCBvcHRpb25zKTtcbiAgICAgIHJldHVybiBkYXRhO1xuICAgIH0sIG9wdGlvbnMpO1xuICB9XG5cbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGNvbnN0IHJ1biA9IGFzeW5jIChyZWFzb246IHN0cmluZykgPT4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIHRyeSB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICB9IGNhdGNoIChlcnJvcikge1xuICAgICAgY29uc29sZS5lcnJvcignW3dlYi1raXRdIGF1dG8tc2F2ZTonLCBlcnJvcik7XG4gICAgfVxuICB9O1xuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCBsaXN0ZW5lck9wdHMgPSB7c2lnbmFsOiBhYm9ydC5zaWduYWx9O1xuICBjb25zdCBkb2MgPSAoZ2xvYmFsVGhpcyBhcyB7ZG9jdW1lbnQ/OiBEb2N1bWVudH0pLmRvY3VtZW50O1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBkb2M/LmFkZEV2ZW50TGlzdGVuZXIoXG4gICAgJ3Zpc2liaWxpdHljaGFuZ2UnLFxuICAgICgpID0+IHtcbiAgICAgIGlmIChkb2M/LnZpc2liaWxpdHlTdGF0ZSA9PT0gJ2hpZGRlbicpIHZvaWQgcnVuKCd2aXNpYmlsaXR5Y2hhbmdlJyk7XG4gICAgfSxcbiAgICBsaXN0ZW5lck9wdHMsXG4gICk7XG4gIHdpbj8uYWRkRXZlbnRMaXN0ZW5lcigncGFnZWhpZGUnLCAoKSA9PiB2b2lkIHJ1bigncGFnZWhpZGUnKSwgbGlzdGVuZXJPcHRzKTtcblxuICBjb25zdCByYXdJbnRlcnZhbCA9IG9wdGlvbnMuaW50ZXJ2YWxNcyA/PyAxMDAwMDtcbiAgbGV0IHRpbWVyOiBSZXR1cm5UeXBlPHR5cGVvZiBzZXRJbnRlcnZhbD4gfCBudWxsID0gbnVsbDtcbiAgaWYgKE51bWJlci5pc0Zpbml0ZShyYXdJbnRlcnZhbCkgJiYgcmF3SW50ZXJ2YWwgPiAwKSB7XG4gICAgY29uc3QgY2xhbXBlZE1zID0gTWF0aC5tYXgoMTAwMCwgcmF3SW50ZXJ2YWwpO1xuICAgIHRpbWVyID0gc2V0SW50ZXJ2YWwoKCkgPT4gdm9pZCBydW4oJ2ludGVydmFsJyksIGNsYW1wZWRNcyk7XG4gIH1cblxuICByZXR1cm4gKCkgPT4ge1xuICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICBhYm9ydC5hYm9ydCgpO1xuICAgIGlmICh0aW1lciAhPT0gbnVsbCkgY2xlYXJJbnRlcnZhbCh0aW1lcik7XG4gIH07XG59XG5cbi8qKlxuICogU2hvd3Mgb3IgdXBkYXRlcyB0b3VjaCBjb250cm9scyBvbiBwaG9uZXMsIG9yIGhpZGVzIHRoZW0gd2hlbiBgbnVsbGAuXG4gKiBTYWZlIG5vLW9wIHdoZW4gdGhlIHRvdWNoLWdhbWVwYWQgc2NyaXB0IGlzIG5vdCBsb2FkZWQuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBzZXRUb3VjaENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgKFxuICAgICAgZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9XG4gICAgKS5waWxsb3dmb3J0Py5nYW1lcGFkPy5zZXRDb250cm9scyhjb250cm9scyk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpZiB0b3VjaC1nYW1lcGFkIGhvc3Qgc2NyaXB0IGlzIHVuYXZhaWxhYmxlLlxuICB9XG59XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IEVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gcGx1bWJpbmcgZm9yIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIEhhbmRsZXMgZmlyc3QtZ2VzdHVyZSBBdWRpb0NvbnRleHQgdW5sb2NrLCBpZnJhbWUtc2FmZSBgZmV0Y2goc3RyaW5nKWAgYXVkaW9cbiAqIGxvYWRpbmcsIGxvb3BpbmcgQkdNIHdpdGggY3Jvc3NmYWRlL3N0b3AsIHJhdGUtbGltaXRlZCBvbmUtc2hvdCBTRlgsIHZvbHVtZVxuICogYnVzZXMsIGFuZCBvcHRpb25hbCBtdXRlIHBlcnNpc3RlbmNlLiBDb250YWlucyBubyBwcmVzZXQgc291bmRzOyBleHBvc2VzXG4gKiBgY29udGV4dGAgYW5kIGBzZnhHYWluYC9gYmdtR2FpbmAgc28gZ2FtZXMgd2l0aCBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocyBjYW5cbiAqIGNvbm5lY3QgaW50byB0aGUgc2FtZSB1bmxvY2tlZCwgbXV0ZS1hd2FyZSBidXMuXG4gKi9cblxuaW1wb3J0IHtsb2FkU3RhdGUsIHNhdmVTdGF0ZX0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5cbi8qKiBPcHRpb25zIGZvciBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb09wdGlvbnMge1xuICAvKiogSW5pdGlhbCBCR00gYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuNS4gKi9cbiAgYmdtVm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBTRlggYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuOC4gKi9cbiAgc2Z4Vm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBtdXRlIHN0YXRlIChvdmVycmlkZGVuIGlmIGBtdXRlU3RvcmFnZUtleWAgaGFzIGEgc2F2ZWQgdmFsdWUpLiAqL1xuICBtdXRlZD86IGJvb2xlYW47XG4gIC8qKiBXaGVuIHNldCwgbG9hZHMgYW5kIHBlcnNpc3RzIHRoZSBtdXRlIGJvb2xlYW4gdW5kZXIgdGhpcyBzdG9yYWdlIGtleS4gKi9cbiAgbXV0ZVN0b3JhZ2VLZXk/OiBzdHJpbmc7XG4gIC8qKiBEZWZhdWx0IG1pbmltdW0gbXMgYmV0d2VlbiBpZGVudGljYWwgU0ZYIHBsYXlzLiBEZWZhdWx0IDQwLiAqL1xuICBkZWZhdWx0U2Z4TWluR2FwTXM/OiBudW1iZXI7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHN1cHBseWluZyBhIGZha2UgQXVkaW9Db250ZXh0LiAqL1xuICBjcmVhdGVDb250ZXh0PzogKCkgPT4gQXVkaW9Db250ZXh0O1xuICAvKiogVGVzdCBob29rIGZvciB0aGUgbW9ub3RvbmljIGNsb2NrIChtcykuIERlZmF1bHRzIHRvIGBwZXJmb3JtYW5jZS5ub3dgLiAqL1xuICBub3c/OiAoKSA9PiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5QmdtKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEJnbVBsYXlPcHRpb25zIHtcbiAgbG9vcD86IGJvb2xlYW47XG4gIC8qKiBQZXItdHJhY2sgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBPcHRpb25hbCBmYWRlLWluL291dCBkdXJhdGlvbiBpbiBtcy4gRGVmYXVsdCAwLiAqL1xuICBmYWRlTXM/OiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5U2Z4KCkuICovXG5leHBvcnQgaW50ZXJmYWNlIFNmeFBsYXlPcHRpb25zIHtcbiAgLyoqIFBlci1wbGF5IGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogQmFzZSBwbGF5YmFjayByYXRlLiBEZWZhdWx0IDEuICovXG4gIHJhdGU/OiBudW1iZXI7XG4gIC8qKiBSYW5kb20gXHUwMEIxIHBsYXliYWNrIHJhdGUgc3ByZWFkIChlLmcuIDAuMDggXHUyMTkyIFtyYXRlLTAuMDgsIHJhdGUrMC4wOF0pLiAqL1xuICBqaXR0ZXI/OiBudW1iZXI7XG4gIC8qKiBNaW5pbXVtIG1zIGJldHdlZW4gcGxheXMgb2YgdGhlIHNhbWUga2V5LiBEZWZhdWx0cyB0byBgZGVmYXVsdFNmeE1pbkdhcE1zYC4gKi9cbiAgbWluR2FwTXM/OiBudW1iZXI7XG59XG5cbi8qKiBIYW5kbGUgcmV0dXJuZWQgYnkgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9NYW5hZ2VyIHtcbiAgLyoqIFVubG9ja2VkIEF1ZGlvQ29udGV4dCAobnVsbCBiZWZvcmUgZmlyc3QgdW5sb2NrIG9yIHdoZW4gdW5zdXBwb3J0ZWQpLiAqL1xuICByZWFkb25seSBjb250ZXh0OiBBdWRpb0NvbnRleHQgfCBudWxsO1xuICAvKiogQkdNIGdhaW4gYnVzIGZvciBjdXN0b20gcm91dGluZy4gKi9cbiAgcmVhZG9ubHkgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogU0ZYIGdhaW4gYnVzIGZvciBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocy4gKi9cbiAgcmVhZG9ubHkgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogTGF6aWx5IGNyZWF0ZXMgYW5kIHJlc3VtZXMgdGhlIEF1ZGlvQ29udGV4dDsgc2FmZSB0byBjYWxsIHJlcGVhdGVkbHkuICovXG4gIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+O1xuICAvKiogUHJlbG9hZHMgbmFtZWQgYXVkaW8gVVJMcyBpbiBwYXJhbGxlbDsgbmV2ZXIgcmVqZWN0cyBvbiBtaXNzaW5nIGZpbGVzLiAqL1xuICBsb2FkKFxuICAgIHRyYWNrczogUmVjb3JkPHN0cmluZywgc3RyaW5nIHwgVVJMPixcbiAgKTogUHJvbWlzZTx7bG9hZGVkOiBzdHJpbmdbXTsgZmFpbGVkOiBzdHJpbmdbXX0+O1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBsb29waW5nIEJHTS4gKi9cbiAgcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogQmdtUGxheU9wdGlvbnMpOiB2b2lkO1xuICAvKiogU3RvcHMgYWN0aXZlIEJHTSAod2l0aCBvcHRpb25hbCBmYWRlLW91dCBpbiBtcykuICovXG4gIHN0b3BCZ20oZmFkZU1zPzogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgYSBvbmUtc2hvdCBTRlguICovXG4gIHBsYXlTZngoa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IFNmeFBsYXlPcHRpb25zKTogdm9pZDtcbiAgc2V0TXV0ZWQobXV0ZWQ6IGJvb2xlYW4pOiB2b2lkO1xuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW47XG4gIGlzTXV0ZWQoKTogYm9vbGVhbjtcbiAgc2V0QmdtVm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgc2V0U2Z4Vm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFN0b3BzIGF1ZGlvLCByZW1vdmVzIGdlc3R1cmUgbGlzdGVuZXJzLCBhbmQgY2xvc2VzIHRoZSBBdWRpb0NvbnRleHQuICovXG4gIGRpc3Bvc2UoKTogdm9pZDtcbn1cblxuZnVuY3Rpb24gY2xhbXAwMSh2OiBudW1iZXIpOiBudW1iZXIge1xuICByZXR1cm4gTnVtYmVyLmlzRmluaXRlKHYpID8gTWF0aC5taW4oMSwgTWF0aC5tYXgoMCwgdikpIDogMDtcbn1cblxuYXN5bmMgZnVuY3Rpb24gcmVhZFNhdmVkTXV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8Ym9vbGVhbiB8IG51bGw+IHtcbiAgY29uc3QgdmFsID0gYXdhaXQgbG9hZFN0YXRlPGJvb2xlYW4gfCBudWxsPihrZXksIG51bGwpO1xuICByZXR1cm4gdHlwZW9mIHZhbCA9PT0gJ2Jvb2xlYW4nID8gdmFsIDogbnVsbDtcbn1cblxuZnVuY3Rpb24gd3JpdGVTYXZlZE11dGUoa2V5OiBzdHJpbmcsIG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gIHZvaWQgc2F2ZVN0YXRlKGtleSwgbXV0ZWQpO1xufVxuXG4vKiogQ3JlYXRlcyBhbiBlbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIG1hbmFnZXIgd2l0aCBhdXRvbWF0aWMgZ2VzdHVyZSB1bmxvY2suICovXG5leHBvcnQgZnVuY3Rpb24gY3JlYXRlQXVkaW8ob3B0aW9uczogQXVkaW9PcHRpb25zID0ge30pOiBBdWRpb01hbmFnZXIge1xuICBsZXQgYmdtVm9sdW1lID0gY2xhbXAwMShvcHRpb25zLmJnbVZvbHVtZSA/PyAwLjUpO1xuICBsZXQgc2Z4Vm9sdW1lID0gY2xhbXAwMShvcHRpb25zLnNmeFZvbHVtZSA/PyAwLjgpO1xuICBsZXQgbXV0ZWQgPSBCb29sZWFuKG9wdGlvbnMubXV0ZWQgPz8gZmFsc2UpO1xuICBjb25zdCBtdXRlU3RvcmFnZUtleSA9IG9wdGlvbnMubXV0ZVN0b3JhZ2VLZXk7XG4gIGNvbnN0IGRlZmF1bHRTZnhNaW5HYXBNcyA9IE1hdGgubWF4KDAsIG9wdGlvbnMuZGVmYXVsdFNmeE1pbkdhcE1zID8/IDQwKTtcbiAgY29uc3Qgbm93ID0gb3B0aW9ucy5ub3cgPz8gKCgpID0+IHBlcmZvcm1hbmNlLm5vdygpKTtcblxuICBsZXQgY3R4OiBBdWRpb0NvbnRleHQgfCBudWxsID0gbnVsbDtcbiAgbGV0IG1hc3RlckdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGxldCBtdXRlRXhwbGljaXRseVNldCA9IGZhbHNlO1xuXG4gIGNvbnN0IHJhd0J5dGVzID0gbmV3IE1hcDxzdHJpbmcsIEFycmF5QnVmZmVyPigpO1xuICBjb25zdCBkZWNvZGVkID0gbmV3IE1hcDxzdHJpbmcsIEF1ZGlvQnVmZmVyPigpO1xuICBjb25zdCBwZW5kaW5nTG9hZHMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTx2b2lkPj4oKTtcbiAgY29uc3QgcmVnaXN0ZXJlZEtleXMgPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgY29uc3QgcGVuZGluZ0RlY29kZXMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+PigpO1xuICBjb25zdCBsYXN0U2Z4QXQgPSBuZXcgTWFwPHN0cmluZywgbnVtYmVyPigpO1xuXG4gIGxldCBjdXJyZW50QmdtOiB7XG4gICAga2V5OiBzdHJpbmc7XG4gICAgc291cmNlOiBBdWRpb0J1ZmZlclNvdXJjZU5vZGU7XG4gICAgZ2FpbjogR2Fpbk5vZGU7XG4gIH0gfCBudWxsID0gbnVsbDtcbiAgbGV0IHBlbmRpbmdCZ206IHtrZXk6IHN0cmluZzsgb3B0czogQmdtUGxheU9wdGlvbnN9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBsb2FkaW5nQmdtS2V5OiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdlbmVyYXRpb24gPSAwO1xuXG4gIGlmIChtdXRlU3RvcmFnZUtleSkge1xuICAgIHZvaWQgcmVhZFNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSkudGhlbigoc2F2ZWQpID0+IHtcbiAgICAgIGlmICghZGlzcG9zZWQgJiYgIW11dGVFeHBsaWNpdGx5U2V0ICYmIHNhdmVkICE9PSBudWxsKSB7XG4gICAgICAgIG11dGVkID0gc2F2ZWQ7XG4gICAgICAgIHN5bmNHYWlucygpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gc3luY0dhaW5zKCk6IHZvaWQge1xuICAgIGlmIChtYXN0ZXJHYWluKSBtYXN0ZXJHYWluLmdhaW4udmFsdWUgPSBtdXRlZCA/IDAgOiAxO1xuICAgIGlmIChiZ21HYWluKSBiZ21HYWluLmdhaW4udmFsdWUgPSBiZ21Wb2x1bWU7XG4gICAgaWYgKHNmeEdhaW4pIHNmeEdhaW4uZ2Fpbi52YWx1ZSA9IHNmeFZvbHVtZTtcbiAgfVxuXG4gIGZ1bmN0aW9uIGVuc3VyZUNvbnRleHQoKTogQXVkaW9Db250ZXh0IHwgbnVsbCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBpZiAoY3R4KSByZXR1cm4gY3R4O1xuICAgIGNvbnN0IGN0b3IgPVxuICAgICAgb3B0aW9ucy5jcmVhdGVDb250ZXh0ID8/XG4gICAgICAoKCkgPT4ge1xuICAgICAgICBjb25zdCBBdWRpb0N0eCA9XG4gICAgICAgICAgZ2xvYmFsVGhpcy5BdWRpb0NvbnRleHQgPz9cbiAgICAgICAgICAoZ2xvYmFsVGhpcyBhcyB7d2Via2l0QXVkaW9Db250ZXh0PzogdHlwZW9mIEF1ZGlvQ29udGV4dH0pXG4gICAgICAgICAgICAud2Via2l0QXVkaW9Db250ZXh0O1xuICAgICAgICBpZiAoIUF1ZGlvQ3R4KSB0aHJvdyBuZXcgRXJyb3IoJ0F1ZGlvQ29udGV4dCB1bmF2YWlsYWJsZScpO1xuICAgICAgICByZXR1cm4gbmV3IEF1ZGlvQ3R4KCk7XG4gICAgICB9KTtcbiAgICB0cnkge1xuICAgICAgY3R4ID0gY3RvcigpO1xuICAgICAgbWFzdGVyR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIHNmeEdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgc2Z4R2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgbWFzdGVyR2Fpbi5jb25uZWN0KGN0eC5kZXN0aW5hdGlvbik7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSBjYXRjaCB7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gZmV0Y2hCeXRlcyh1cmw6IHN0cmluZyB8IFVSTCk6IFByb21pc2U8QXJyYXlCdWZmZXIgfCBudWxsPiB7XG4gICAgdHJ5IHtcbiAgICAgIC8vIFBsYWluIHN0cmluZyBmZXRjaCgpIHdvcmtzIGluc2lkZSB0aGUgYmxvYjogcHJldmlldyBpZnJhbWUgYnJpZGdlLlxuICAgICAgY29uc3QgcmVzID0gYXdhaXQgZmV0Y2goU3RyaW5nKHVybCkpO1xuICAgICAgaWYgKCFyZXMub2spIHJldHVybiBudWxsO1xuICAgICAgcmV0dXJuIGF3YWl0IHJlcy5hcnJheUJ1ZmZlcigpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gcmVzb2x2ZUJ1ZmZlcihrZXlPclVybDogc3RyaW5nKTogUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGNvbnN0IGNhY2hlZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoY2FjaGVkKSByZXR1cm4gY2FjaGVkO1xuICAgIGNvbnN0IGluZmxpZ2h0ID0gcGVuZGluZ0RlY29kZXMuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoaW5mbGlnaHQpIHJldHVybiBpbmZsaWdodDtcblxuICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgdHJ5IHtcbiAgICAgICAgY29uc3QgcGVuZGluZ0xvYWQgPSBwZW5kaW5nTG9hZHMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKHBlbmRpbmdMb2FkKSB7XG4gICAgICAgICAgYXdhaXQgcGVuZGluZ0xvYWQ7XG4gICAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBhZnRlckxvYWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgICAgICAgaWYgKGFmdGVyTG9hZCkgcmV0dXJuIGFmdGVyTG9hZDtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuIG51bGw7XG4gICAgICAgIGxldCBieXRlcyA9IHJhd0J5dGVzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmICghYnl0ZXMpIHtcbiAgICAgICAgICBpZiAocmVnaXN0ZXJlZEtleXMuaGFzKGtleU9yVXJsKSkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgZmV0Y2hlZCA9IGF3YWl0IGZldGNoQnl0ZXMoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmICghZmV0Y2hlZCB8fCBkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgYnl0ZXMgPSBmZXRjaGVkO1xuICAgICAgICB9XG4gICAgICAgIC8vIFNsaWNlIHNvIGRlY29kZUF1ZGlvRGF0YSBkZXRhY2hpbmcgdGhlIGJ1ZmZlciBkb2VzIG5vdCBjb3JydXB0IGNhY2hlLlxuICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBhdWRpb0N0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICBkZWNvZGVkLnNldChrZXlPclVybCwgYnVmKTtcbiAgICAgICAgcmV0dXJuIGJ1ZjtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgIH0gZmluYWxseSB7XG4gICAgICAgIHBlbmRpbmdEZWNvZGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICB9XG4gICAgfSkoKTtcbiAgICBwZW5kaW5nRGVjb2Rlcy5zZXQoa2V5T3JVcmwsIHRhc2spO1xuICAgIHJldHVybiB0YXNrO1xuICB9XG5cbiAgZnVuY3Rpb24gc3RvcEJnbShmYWRlTXMgPSAwKTogdm9pZCB7XG4gICAgYmdtR2VuZXJhdGlvbisrO1xuICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgIGlmICghY3VycmVudEJnbSkgcmV0dXJuO1xuICAgIGNvbnN0IGFjdGl2ZSA9IGN1cnJlbnRCZ207XG4gICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgdHJ5IHtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGN0eCAmJiBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uY2FuY2VsU2NoZWR1bGVkVmFsdWVzPy4odCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LihhY3RpdmUuZ2Fpbi5nYWluLnZhbHVlLCB0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCh0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AoKTtcbiAgICAgIH1cbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIFNvdXJjZSBtYXkgYWxyZWFkeSBoYXZlIGVuZGVkLlxuICAgIH1cbiAgfVxuXG4gIGZ1bmN0aW9uIHN0YXJ0QmdtTm93KGtleTogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucywgZ2VuOiBudW1iZXIpOiB2b2lkIHtcbiAgICBsb2FkaW5nQmdtS2V5ID0ga2V5O1xuICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXkpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgaWYgKGdlbiA9PT0gYmdtR2VuZXJhdGlvbiAmJiBsb2FkaW5nQmdtS2V5ID09PSBrZXkpIHtcbiAgICAgICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgICB9XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgZ2VuICE9PSBiZ21HZW5lcmF0aW9uIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhYmdtR2Fpbikge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAoY3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgICBwZW5kaW5nQmdtID0ge2tleSwgb3B0c307XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgY29uc3QgdGFyZ2V0Vm9sID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICBzb3VyY2UubG9vcCA9IG9wdHMubG9vcCA/PyB0cnVlO1xuICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3QoYmdtR2Fpbik7XG4gICAgICBjb25zdCBmYWRlTXMgPSBNYXRoLm1heCgwLCBvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LigwLCB0KTtcbiAgICAgICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKHRhcmdldFZvbCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gdGFyZ2V0Vm9sO1xuICAgICAgfVxuICAgICAgc291cmNlLm9uZW5kZWQgPSAoKSA9PiB7XG4gICAgICAgIGlmIChjdXJyZW50QmdtPy5zb3VyY2UgPT09IHNvdXJjZSkge1xuICAgICAgICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgICAgICB9XG4gICAgICB9O1xuICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICBjdXJyZW50QmdtID0ge2tleSwgc291cmNlLCBnYWlufTtcbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMgPSB7fSk6IHZvaWQge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGlmIChjdXJyZW50QmdtPy5rZXkgPT09IGtleU9yVXJsIHx8IGxvYWRpbmdCZ21LZXkgPT09IGtleU9yVXJsKSByZXR1cm47XG4gICAgc3RvcEJnbShvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICBjb25zdCBnZW4gPSArK2JnbUdlbmVyYXRpb247XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHBlbmRpbmdCZ20gPSB7a2V5OiBrZXlPclVybCwgb3B0c307XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHN0YXJ0QmdtTm93KGtleU9yVXJsLCBvcHRzLCBnZW4pO1xuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gdW5sb2NrKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHgpIHJldHVybjtcbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICB0cnkge1xuICAgICAgICBhd2FpdCBhdWRpb0N0eC5yZXN1bWUoKTtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgfVxuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3J1bm5pbmcnKSB7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgaWYgKHBlbmRpbmdCZ20gJiYgIWRpc3Bvc2VkKSB7XG4gICAgICAgIGNvbnN0IHtrZXksIG9wdHN9ID0gcGVuZGluZ0JnbTtcbiAgICAgICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgICAgIHN0YXJ0QmdtTm93KGtleSwgb3B0cywgYmdtR2VuZXJhdGlvbik7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGlmICh3aW4/LmFkZEV2ZW50TGlzdGVuZXIpIHtcbiAgICBjb25zdCBvbkdlc3R1cmUgPSAoKSA9PiB7XG4gICAgICB2b2lkIHVubG9jaygpO1xuICAgIH07XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gIH1cblxuICByZXR1cm4ge1xuICAgIGdldCBjb250ZXh0KCkge1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9LFxuICAgIGdldCBiZ21HYWluKCkge1xuICAgICAgcmV0dXJuIGJnbUdhaW47XG4gICAgfSxcbiAgICBnZXQgc2Z4R2FpbigpIHtcbiAgICAgIHJldHVybiBzZnhHYWluO1xuICAgIH0sXG4gICAgdW5sb2NrLFxuICAgIGFzeW5jIGxvYWQodHJhY2tzKSB7XG4gICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiB7bG9hZGVkOiBbXSwgZmFpbGVkOiBPYmplY3Qua2V5cyh0cmFja3MpfTtcbiAgICAgIGNvbnN0IGxvYWRlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGNvbnN0IGZhaWxlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgICBPYmplY3QuZW50cmllcyh0cmFja3MpLm1hcCgoW2tleSwgdXJsXSkgPT4ge1xuICAgICAgICAgIHJlZ2lzdGVyZWRLZXlzLmFkZChrZXkpO1xuICAgICAgICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgICAgICAgY29uc3QgYnl0ZXMgPSBhd2FpdCBmZXRjaEJ5dGVzKHVybCk7XG4gICAgICAgICAgICBpZiAoIWJ5dGVzIHx8IGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGlmIChjdHgpIHtcbiAgICAgICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBjdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgICAgICAgICBpZiAoZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIGRlY29kZWQuc2V0KGtleSwgYnVmKTtcbiAgICAgICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfSBjYXRjaCB7XG4gICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHJhd0J5dGVzLnNldChrZXksIGJ5dGVzKTtcbiAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgfSkoKTtcbiAgICAgICAgICBjb25zdCB0cmFja2VkID0gdGFzay5maW5hbGx5KCgpID0+IHtcbiAgICAgICAgICAgIGlmIChwZW5kaW5nTG9hZHMuZ2V0KGtleSkgPT09IHRyYWNrZWQpIHtcbiAgICAgICAgICAgICAgcGVuZGluZ0xvYWRzLmRlbGV0ZShrZXkpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH0pO1xuICAgICAgICAgIHBlbmRpbmdMb2Fkcy5zZXQoa2V5LCB0cmFja2VkKTtcbiAgICAgICAgICByZXR1cm4gdHJhY2tlZDtcbiAgICAgICAgfSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHtsb2FkZWQsIGZhaWxlZH07XG4gICAgfSxcbiAgICBwbGF5QmdtLFxuICAgIHN0b3BCZ20sXG4gICAgcGxheVNmeChrZXlPclVybCwgb3B0cyA9IHt9KSB7XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQpIHJldHVybjtcbiAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcgfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgIGNvbnN0IG1pbkdhcCA9IG9wdHMubWluR2FwTXMgPz8gZGVmYXVsdFNmeE1pbkdhcE1zO1xuICAgICAgY29uc3QgdCA9IG5vdygpO1xuICAgICAgY29uc3QgcHJldiA9IGxhc3RTZnhBdC5nZXQoa2V5T3JVcmwpO1xuICAgICAgaWYgKG1pbkdhcCA+IDAgJiYgcHJldiAhPT0gdW5kZWZpbmVkICYmIHQgLSBwcmV2IDwgbWluR2FwKSByZXR1cm47XG4gICAgICBsYXN0U2Z4QXQuc2V0KGtleU9yVXJsLCB0KTtcblxuICAgICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleU9yVXJsKS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgICBjb25zdCBiYXNlUmF0ZSA9IG9wdHMucmF0ZSA/PyAxO1xuICAgICAgICBjb25zdCBqaXR0ZXIgPSBvcHRzLmppdHRlciA/PyAwO1xuICAgICAgICBpZiAoc291cmNlLnBsYXliYWNrUmF0ZSkge1xuICAgICAgICAgIHNvdXJjZS5wbGF5YmFja1JhdGUudmFsdWUgPVxuICAgICAgICAgICAgaml0dGVyID4gMFxuICAgICAgICAgICAgICA/IE1hdGgubWF4KDAuMjUsIGJhc2VSYXRlICsgKE1hdGgucmFuZG9tKCkgKiAyIC0gMSkgKiBqaXR0ZXIpXG4gICAgICAgICAgICAgIDogYmFzZVJhdGU7XG4gICAgICAgIH1cbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICAgIGdhaW4uY29ubmVjdChzZnhHYWluKTtcbiAgICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICB9KTtcbiAgICB9LFxuICAgIHNldE11dGVkKG5leHQpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gQm9vbGVhbihuZXh0KTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgIH0sXG4gICAgdG9nZ2xlTXV0ZSgpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gIW11dGVkO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgICByZXR1cm4gbXV0ZWQ7XG4gICAgfSxcbiAgICBpc011dGVkOiAoKSA9PiBtdXRlZCxcbiAgICBzZXRCZ21Wb2x1bWUodm9sdW1lKSB7XG4gICAgICBiZ21Wb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIHNldFNmeFZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIHNmeFZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgZGlzcG9zZSgpIHtcbiAgICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICAgIHN0b3BCZ20oKTtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBjb25zdCB0b0Nsb3NlID0gY3R4O1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIG1hc3RlckdhaW4gPSBudWxsO1xuICAgICAgYmdtR2FpbiA9IG51bGw7XG4gICAgICBzZnhHYWluID0gbnVsbDtcbiAgICAgIHZvaWQgdG9DbG9zZT8uY2xvc2U/LigpLmNhdGNoKCgpID0+IHt9KTtcbiAgICB9LFxuICB9O1xufVxuIiwgImltcG9ydCB7IGNyZWF0ZUF1ZGlvLCB0eXBlIEF1ZGlvTWFuYWdlciB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvYXVkaW8nO1xuXG5jbGFzcyBHYW1lQXVkaW8ge1xuICBwcml2YXRlIG1ncjogQXVkaW9NYW5hZ2VyO1xuICBwcml2YXRlIGxvYWRlZCA9IGZhbHNlO1xuICBwcml2YXRlIGJnbVN0YXJ0ZWQgPSBmYWxzZTtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICB0aGlzLm1nciA9IGNyZWF0ZUF1ZGlvKHtcbiAgICAgIGJnbVZvbHVtZTogMC4zNCxcbiAgICAgIHNmeFZvbHVtZTogMC43MixcbiAgICAgIG11dGVTdG9yYWdlS2V5OiAnc2FyY29tZXJlX3JhdGNoZXRfbXV0ZScsXG4gICAgICBkZWZhdWx0U2Z4TWluR2FwTXM6IDQ1LFxuICAgIH0pO1xuICB9XG5cbiAgYXN5bmMgcHJlbG9hZCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAodGhpcy5sb2FkZWQpIHJldHVybjtcbiAgICB0aGlzLmxvYWRlZCA9IHRydWU7XG4gICAgYXdhaXQgdGhpcy5tZ3IubG9hZCh7XG4gICAgICBiZ206ICdhc3NldHMvYXVkaW8vYmdtX3B1bHNlLm1wMycsXG4gICAgICBjYWxjaXVtOiAnYXNzZXRzL2F1ZGlvL3NmeF9jYWxjaXVtLndhdicsXG4gICAgICByYXRjaGV0OiAnYXNzZXRzL2F1ZGlvL3NmeF9yYXRjaGV0LndhdicsXG4gICAgICBhdHA6ICdhc3NldHMvYXVkaW8vc2Z4X2F0cC53YXYnLFxuICAgICAgbGFjdGF0ZV93YXJuOiAnYXNzZXRzL2F1ZGlvL3NmeF9sYWN0YXRlX3dhcm4ud2F2JyxcbiAgICAgIGxhY3RhdGVfY2xlYXI6ICdhc3NldHMvYXVkaW8vc2Z4X2xhY3RhdGVfY2xlYXIud2F2JyxcbiAgICAgIGF0cF9kcm9wOiAnYXNzZXRzL2F1ZGlvL3NmeF9hdHBfZHJvcC53YXYnLFxuICAgICAgd2luOiAnYXNzZXRzL2F1ZGlvL3NmeF9yb3VuZF93aW4ud2F2JyxcbiAgICAgIGZhaWw6ICdhc3NldHMvYXVkaW8vc2Z4X3JvdW5kX2ZhaWwud2F2JyxcbiAgICAgIHVpOiAnYXNzZXRzL2F1ZGlvL3NmeF91aS53YXYnLFxuICAgIH0pO1xuICB9XG5cbiAgdW5sb2NrQW5kU3RhcnRCZ20oKTogdm9pZCB7XG4gICAgdGhpcy5tZ3IudW5sb2NrKCk7XG4gICAgaWYgKCF0aGlzLmJnbVN0YXJ0ZWQpIHtcbiAgICAgIHRoaXMuYmdtU3RhcnRlZCA9IHRydWU7XG4gICAgICB0aGlzLm1nci5wbGF5QmdtKCdiZ20nLCB7IGxvb3A6IHRydWUsIHZvbHVtZTogMC4zNCwgZmFkZU1zOiA2MDAgfSk7XG4gICAgfVxuICB9XG5cbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuIHtcbiAgICB0aGlzLm1nci51bmxvY2soKTtcbiAgICByZXR1cm4gdGhpcy5tZ3IudG9nZ2xlTXV0ZSgpO1xuICB9XG5cbiAgaXNNdXRlZCgpOiBib29sZWFuIHtcbiAgICByZXR1cm4gdGhpcy5tZ3IuaXNNdXRlZCgpO1xuICB9XG5cbiAgcGxheUNhbGNpdW0oKTogdm9pZCB7XG4gICAgdGhpcy5tZ3IucGxheVNmeCgnY2FsY2l1bScsIHsgdm9sdW1lOiAwLjc1LCBqaXR0ZXI6IDAuMDYgfSk7XG4gIH1cblxuICBwbGF5UGVyZmVjdFJhdGNoZXQoKTogdm9pZCB7XG4gICAgdGhpcy5tZ3IucGxheVNmeCgncmF0Y2hldCcsIHsgdm9sdW1lOiAwLjg1LCBqaXR0ZXI6IDAuMDQgfSk7XG4gIH1cblxuICBwbGF5QXRwKCk6IHZvaWQge1xuICAgIHRoaXMubWdyLnBsYXlTZngoJ2F0cCcsIHsgdm9sdW1lOiAwLjc4LCBqaXR0ZXI6IDAuMDggfSk7XG4gIH1cblxuICBwbGF5TGFjdGF0ZVdhcm4oKTogdm9pZCB7XG4gICAgdGhpcy5tZ3IucGxheVNmeCgnbGFjdGF0ZV93YXJuJywgeyB2b2x1bWU6IDAuNzIsIG1pbkdhcE1zOiA0MDAgfSk7XG4gIH1cblxuICBwbGF5TGFjdGF0ZUNsZWFyKCk6IHZvaWQge1xuICAgIHRoaXMubWdyLnBsYXlTZngoJ2xhY3RhdGVfY2xlYXInLCB7IHZvbHVtZTogMC44MiB9KTtcbiAgfVxuXG4gIHBsYXlBdHBEcm9wKCk6IHZvaWQge1xuICAgIHRoaXMubWdyLnBsYXlTZngoJ2F0cF9kcm9wJywgeyB2b2x1bWU6IDAuOCwgbWluR2FwTXM6IDUwMCB9KTtcbiAgfVxuXG4gIHBsYXlXaW4oKTogdm9pZCB7XG4gICAgdGhpcy5tZ3IucGxheVNmeCgnd2luJywgeyB2b2x1bWU6IDAuOSB9KTtcbiAgfVxuXG4gIHBsYXlGYWlsKCk6IHZvaWQge1xuICAgIHRoaXMubWdyLnBsYXlTZngoJ2ZhaWwnLCB7IHZvbHVtZTogMC44NSB9KTtcbiAgfVxuXG4gIHBsYXlVaSgpOiB2b2lkIHtcbiAgICB0aGlzLm1nci5wbGF5U2Z4KCd1aScsIHsgdm9sdW1lOiAwLjU1LCBqaXR0ZXI6IDAuMDQgfSk7XG4gIH1cbn1cblxuZXhwb3J0IGNvbnN0IGdhbWVBdWRpbyA9IG5ldyBHYW1lQXVkaW8oKTtcbiIsICJpbXBvcnQgeyBsb2FkU3RhdGUsIHNhdmVTdGF0ZSwgcmVnaXN0ZXJBdXRvU2F2ZSB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuaW1wb3J0IHsgREVGQVVMVF9TQVZFLCBNQVhfVVBHUkFERV9MRVZFTCB9IGZyb20gJy4vY29uZmlnJztcbmltcG9ydCB0eXBlIHsgQ2hhbGxlbmdlSWQsIFNhdmVEYXRhIH0gZnJvbSAnLi90eXBlcyc7XG5cbmNvbnN0IFNBVkVfS0VZID0gJ3NhcmNvbWVyZV9zYXZlX3YxJztcblxuZnVuY3Rpb24gY2xhbXBJbnQodmFsOiB1bmtub3duLCBtaW46IG51bWJlciwgbWF4OiBudW1iZXIsIGZhbGxiYWNrOiBudW1iZXIpOiBudW1iZXIge1xuICBjb25zdCBuID0gdHlwZW9mIHZhbCA9PT0gJ251bWJlcicgJiYgTnVtYmVyLmlzRmluaXRlKHZhbCkgPyBNYXRoLnJvdW5kKHZhbCkgOiBmYWxsYmFjaztcbiAgcmV0dXJuIE1hdGgubWF4KG1pbiwgTWF0aC5taW4obWF4LCBuKSk7XG59XG5cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBsb2FkUGxheWVyU2F2ZSgpOiBQcm9taXNlPFNhdmVEYXRhPiB7XG4gIGNvbnN0IHJhdyA9IGF3YWl0IGxvYWRTdGF0ZTxQYXJ0aWFsPFNhdmVEYXRhPiB8IG51bGw+KFNBVkVfS0VZLCBudWxsKTtcbiAgaWYgKCFyYXcgfHwgdHlwZW9mIHJhdyAhPT0gJ29iamVjdCcpIHtcbiAgICByZXR1cm4gc3RydWN0dXJlZENsb25lKERFRkFVTFRfU0FWRSk7XG4gIH1cbiAgY29uc3QgdSA9IChyYXcudXBncmFkZXMgJiYgdHlwZW9mIHJhdy51cGdyYWRlcyA9PT0gJ29iamVjdCcgPyByYXcudXBncmFkZXMgOiB7fSkgYXMgUGFydGlhbDxTYXZlRGF0YVsndXBncmFkZXMnXT47XG4gIGNvbnN0IGJlc3QgPSAocmF3LmJlc3RTY29yZXMgJiYgdHlwZW9mIHJhdy5iZXN0U2NvcmVzID09PSAnb2JqZWN0JyA/IHJhdy5iZXN0U2NvcmVzIDoge30pIGFzIFBhcnRpYWw8U2F2ZURhdGFbJ2Jlc3RTY29yZXMnXT47XG4gIGNvbnN0IHZhbGlkQ2hhbGxlbmdlOiBDaGFsbGVuZ2VJZCA9XG4gICAgcmF3LnNlbGVjdGVkQ2hhbGxlbmdlID09PSAnc3ByaW50JyB8fCByYXcuc2VsZWN0ZWRDaGFsbGVuZ2UgPT09ICdwcmVjaXNpb24nXG4gICAgICA/IHJhdy5zZWxlY3RlZENoYWxsZW5nZVxuICAgICAgOiAnbWFyYXRob24nO1xuXG4gIHJldHVybiB7XG4gICAgc2NoZW1hVmVyc2lvbjogMSxcbiAgICBiaW9Qb2ludHM6IGNsYW1wSW50KHJhdy5iaW9Qb2ludHMsIDAsIDk5OTk5OSwgREVGQVVMVF9TQVZFLmJpb1BvaW50cyksXG4gICAgZmFzdFR3aXRjaFBjdDogY2xhbXBJbnQocmF3LmZhc3RUd2l0Y2hQY3QsIDAsIDEwMCwgREVGQVVMVF9TQVZFLmZhc3RUd2l0Y2hQY3QpLFxuICAgIHNlbGVjdGVkQ2hhbGxlbmdlOiB2YWxpZENoYWxsZW5nZSxcbiAgICB1cGdyYWRlczoge1xuICAgICAgYXRwQm9vc3RlcjogY2xhbXBJbnQodS5hdHBCb29zdGVyLCAwLCBNQVhfVVBHUkFERV9MRVZFTCwgMCksXG4gICAgICBjYXBpbGxhcnlOZXR3b3JrOiBjbGFtcEludCh1LmNhcGlsbGFyeU5ldHdvcmssIDAsIE1BWF9VUEdSQURFX0xFVkVMLCAwKSxcbiAgICAgIGNhbGNpdW1DaGFubmVsOiBjbGFtcEludCh1LmNhbGNpdW1DaGFubmVsLCAwLCBNQVhfVVBHUkFERV9MRVZFTCwgMCksXG4gICAgfSxcbiAgICBiZXN0U2NvcmVzOiB7XG4gICAgICBtYXJhdGhvbjogY2xhbXBJbnQoYmVzdC5tYXJhdGhvbiwgMCwgOTk5OTk5LCAwKSxcbiAgICAgIHNwcmludDogY2xhbXBJbnQoYmVzdC5zcHJpbnQsIDAsIDk5OTk5OSwgMCksXG4gICAgICBwcmVjaXNpb246IGNsYW1wSW50KGJlc3QucHJlY2lzaW9uLCAwLCA5OTk5OTksIDApLFxuICAgIH0sXG4gICAgY29tcGxldGVkQ2hhbGxlbmdlczogQXJyYXkuaXNBcnJheShyYXcuY29tcGxldGVkQ2hhbGxlbmdlcylcbiAgICAgID8gcmF3LmNvbXBsZXRlZENoYWxsZW5nZXMuZmlsdGVyKChjKTogYyBpcyBDaGFsbGVuZ2VJZCA9PiBjID09PSAnbWFyYXRob24nIHx8IGMgPT09ICdzcHJpbnQnIHx8IGMgPT09ICdwcmVjaXNpb24nKVxuICAgICAgOiBbXSxcbiAgfTtcbn1cblxuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHBlcnNpc3RQbGF5ZXJTYXZlKGRhdGE6IFNhdmVEYXRhKTogUHJvbWlzZTx2b2lkPiB7XG4gIGF3YWl0IHNhdmVTdGF0ZShTQVZFX0tFWSwgZGF0YSk7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBiaW5kQXV0b1NhdmUoZ2V0U25hcHNob3Q6ICgpID0+IFNhdmVEYXRhKTogKCkgPT4gdm9pZCB7XG4gIHJldHVybiByZWdpc3RlckF1dG9TYXZlKCgpID0+ICh7IFtTQVZFX0tFWV06IGdldFNuYXBzaG90KCkgfSksIHsgaW50ZXJ2YWxNczogMTIwMDAgfSk7XG59XG4iLCAiaW1wb3J0IHsgQ0hBTExFTkdFUywgTUFYX1VQR1JBREVfTEVWRUwsIFVQR1JBREVfREVGUywgY29tcHV0ZUZpYmVyU3RhdHMsIGdldFVwZ3JhZGVDb3N0IH0gZnJvbSAnLi9jb25maWcnO1xuaW1wb3J0IHR5cGUgeyBDaGFsbGVuZ2VJZCwgSHVkU25hcHNob3QsIFJ1blN1bW1hcnksIFNhdmVEYXRhLCBVcGdyYWRlTGV2ZWxzIH0gZnJvbSAnLi90eXBlcyc7XG5cbmV4cG9ydCBpbnRlcmZhY2UgVWlDYWxsYmFja3Mge1xuICBvblN0YXJ0VHJpYWw6ICgpID0+IHZvaWQ7XG4gIG9uU2VsZWN0Q2hhbGxlbmdlOiAoaWQ6IENoYWxsZW5nZUlkKSA9PiB2b2lkO1xuICBvbkNoYW5nZUZpYmVyTWl4OiAoZmFzdFBjdDogbnVtYmVyKSA9PiB2b2lkO1xuICBvbkJ1eVVwZ3JhZGU6IChrZXk6IGtleW9mIFVwZ3JhZGVMZXZlbHMpID0+IHZvaWQ7XG4gIG9uUmV0dXJuVG9TZXR1cDogKCkgPT4gdm9pZDtcbiAgb25SZXRyeVRyaWFsOiAoKSA9PiB2b2lkO1xuICBvblRvZ2dsZU11dGU6ICgpID0+IGJvb2xlYW47XG4gIG9uUHVsbDogKCkgPT4gdm9pZDtcbiAgb25GbHVzaDogKCkgPT4gdm9pZDtcbiAgb25TdGFiaWxpemU6ICgpID0+IHZvaWQ7XG59XG5cbmV4cG9ydCBjbGFzcyBHYW1lVUkge1xuICBwcml2YXRlIGNiOiBVaUNhbGxiYWNrcztcbiAgcHJpdmF0ZSBzYXZlOiBTYXZlRGF0YTtcblxuICBwcml2YXRlIGh1ZEVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZCcpITtcbiAgcHJpdmF0ZSBvdmVybGF5VGl0bGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnb3ZlcmxheS10aXRsZScpITtcbiAgcHJpdmF0ZSBvdmVybGF5U3VtbWFyeSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdvdmVybGF5LXN1bW1hcnknKSE7XG4gIHByaXZhdGUgZmF0aWd1ZVRpbnQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZmF0aWd1ZS10aW50JykhO1xuXG4gIHByaXZhdGUgc2xpZGVyRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZmliZXItc2xpZGVyJykgYXMgSFRNTElucHV0RWxlbWVudDtcbiAgcHJpdmF0ZSBtaXhTbG93RWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbWl4LXNsb3ctcGN0JykhO1xuICBwcml2YXRlIG1peEZhc3RFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdtaXgtZmFzdC1wY3QnKSE7XG4gIHByaXZhdGUgdGl0bGVCaW9FbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0aXRsZS1iaW9wb2ludHMnKSE7XG4gIHByaXZhdGUgc3VtbWFyeUJpb0VsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N1bW1hcnktYmlvcG9pbnRzJykhO1xuICBwcml2YXRlIGNoYWxsZW5nZUdyaWQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY2hhbGxlbmdlLWdyaWQnKSE7XG4gIHByaXZhdGUgdXBncmFkZUdyaWQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndXBncmFkZS1ncmlkJykhO1xuXG4gIC8vIFN0YXQgYmFycyBvbiB0aXRsZSBzY3JlZW5cbiAgcHJpdmF0ZSBzdGF0UG93ZXJWYWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3RhdC1wb3dlci12YWwnKSE7XG4gIHByaXZhdGUgc3RhdFBvd2VyQmFyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N0YXQtcG93ZXItYmFyJykhO1xuICBwcml2YXRlIHN0YXRFbmR1clZhbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdGF0LWVuZHVyLXZhbCcpITtcbiAgcHJpdmF0ZSBzdGF0RW5kdXJCYXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3RhdC1lbmR1ci1iYXInKSE7XG4gIHByaXZhdGUgc3RhdEF0cFZhbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdGF0LWF0cC12YWwnKSE7XG4gIHByaXZhdGUgc3RhdEF0cEJhciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdGF0LWF0cC1iYXInKSE7XG4gIHByaXZhdGUgc3RhdFByZWNWYWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3RhdC1wcmVjLXZhbCcpITtcbiAgcHJpdmF0ZSBzdGF0UHJlY0JhciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdGF0LXByZWMtYmFyJykhO1xuXG4gIC8vIEhVRCBlbGVtZW50c1xuICBwcml2YXRlIGh1ZEF0cFZhbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtYXRwLXZhbCcpITtcbiAgcHJpdmF0ZSBodWRBdHBGaWxsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1hdHAtZmlsbCcpITtcbiAgcHJpdmF0ZSBodWRMYWNWYWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWxhY3RhdGUtdmFsJykhO1xuICBwcml2YXRlIGh1ZExhY0ZpbGwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWxhY3RhdGUtZmlsbCcpITtcbiAgcHJpdmF0ZSBodWRQcm9nTGFiZWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXByb2ctbGFiZWwnKSE7XG4gIHByaXZhdGUgaHVkUHJvZ1ZhbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtcHJvZy12YWwnKSE7XG4gIHByaXZhdGUgaHVkUHJvZ0ZpbGwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXByb2ctZmlsbCcpITtcbiAgcHJpdmF0ZSBodWRNaXhWYWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLW1peC12YWwnKSE7XG4gIHByaXZhdGUgaHVkQ29tYm9WYWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWNvbWJvLXZhbCcpITtcbiAgcHJpdmF0ZSBodWRTY29yZVZhbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtc2NvcmUtdmFsJykhO1xuICBwcml2YXRlIGh1ZEFsZXJ0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1hbGVydCcpITtcbiAgcHJpdmF0ZSBodWRIaW50ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1oaW50JykhO1xuXG4gIHByaXZhdGUgYnRuTXV0ZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tbXV0ZScpITtcbiAgcHJpdmF0ZSBidG5GbHVzaCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tZmx1c2gnKSE7XG4gIHByaXZhdGUgYnRuU3RhYmlsaXplID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1zdGFiaWxpemUnKSE7XG4gIHByaXZhdGUgYnRuUHVsbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tcHVsbCcpITtcbiAgcHJpdmF0ZSBzdWJGbHVzaCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdWItZmx1c2gnKSE7XG4gIHByaXZhdGUgc3ViU3RhYmlsaXplID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N1Yi1zdGFiaWxpemUnKSE7XG4gIHByaXZhdGUgc3ViUHVsbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdWItcHVsbCcpITtcblxuICAvLyBTdW1tYXJ5IGVsZW1lbnRzXG4gIHByaXZhdGUgc3VtbWFyeUhlYWRpbmcgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3VtbWFyeS1oZWFkaW5nJykhO1xuICBwcml2YXRlIHN1bW1hcnlTdWIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3VtbWFyeS1zdWInKSE7XG4gIHByaXZhdGUgc3VtbWFyeVN0YXRzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N1bW1hcnktc3RhdHMnKSE7XG4gIHByaXZhdGUgc3VtUHJvZ3Jlc3MgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3VtLXByb2dyZXNzJykhO1xuICBwcml2YXRlIHN1bVN5bmNzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N1bS1zeW5jcycpITtcbiAgcHJpdmF0ZSBzdW1MYWN0YXRlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N1bS1sYWN0YXRlJykhO1xuICBwcml2YXRlIHN1bUVhcm5lZCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdW0tZWFybmVkJykhO1xuXG4gIHByaXZhdGUgYWxlcnRUaW1lcjogbnVtYmVyIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgaXNUb3VjaERldmljZSA9IGZhbHNlO1xuXG4gIGNvbnN0cnVjdG9yKGluaXRpYWxTYXZlOiBTYXZlRGF0YSwgY2I6IFVpQ2FsbGJhY2tzKSB7XG4gICAgdGhpcy5zYXZlID0gaW5pdGlhbFNhdmU7XG4gICAgdGhpcy5jYiA9IGNiO1xuICAgIHRoaXMuaXNUb3VjaERldmljZSA9IHdpbmRvdy5tYXRjaE1lZGlhPy4oJyhwb2ludGVyOiBjb2Fyc2UpJykubWF0Y2hlcyA/PyBmYWxzZTtcbiAgICB0aGlzLmJpbmRFdmVudHMoKTtcbiAgICB0aGlzLnVwZGF0ZUNvbnRyb2xDb3B5KCk7XG4gICAgdGhpcy5zeW5jU2V0dXBGcm9tU2F2ZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBiaW5kRXZlbnRzKCk6IHZvaWQge1xuICAgIHRoaXMuc2xpZGVyRWwuYWRkRXZlbnRMaXN0ZW5lcignaW5wdXQnLCAoKSA9PiB7XG4gICAgICBjb25zdCB2YWwgPSBOdW1iZXIodGhpcy5zbGlkZXJFbC52YWx1ZSk7XG4gICAgICB0aGlzLmNiLm9uQ2hhbmdlRmliZXJNaXgodmFsKTtcbiAgICB9KTtcblxuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tc3RhcnQnKSEuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmNiLm9uU3RhcnRUcmlhbCgpO1xuICAgIH0pO1xuXG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1vcGVuLXVwZ3JhZGVzJykhLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5zaG93VXBncmFkZUxhYk9ubHkoKTtcbiAgICB9KTtcblxuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tbWVudScpIS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuY2Iub25SZXR1cm5Ub1NldHVwKCk7XG4gICAgfSk7XG5cbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWJhY2stc2V0dXAnKSEuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmNiLm9uUmV0dXJuVG9TZXR1cCgpO1xuICAgIH0pO1xuXG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1yZXRyeScpIS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuY2Iub25SZXRyeVRyaWFsKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0bk11dGUuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBjb25zdCBtdXRlZCA9IHRoaXMuY2Iub25Ub2dnbGVNdXRlKCk7XG4gICAgICB0aGlzLnNldE11dGVMYWJlbChtdXRlZCk7XG4gICAgfSk7XG5cbiAgICAvLyBQb2ludGVyZG93biBmb3IgY3Jpc3AgemVyby1sYXRlbmN5IHRvdWNoICYgbW91c2UgYWN0aW9uIGJ1dHRvbnNcbiAgICBjb25zdCBiaW5kQWN0aW9uID0gKGVsOiBIVE1MRWxlbWVudCwgZm46ICgpID0+IHZvaWQpID0+IHtcbiAgICAgIGVsLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgKGUpID0+IHtcbiAgICAgICAgZS5zdG9wUHJvcGFnYXRpb24oKTtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICBmbigpO1xuICAgICAgfSk7XG4gICAgfTtcbiAgICBiaW5kQWN0aW9uKHRoaXMuYnRuUHVsbCwgKCkgPT4gdGhpcy5jYi5vblB1bGwoKSk7XG4gICAgYmluZEFjdGlvbih0aGlzLmJ0bkZsdXNoLCAoKSA9PiB0aGlzLmNiLm9uRmx1c2goKSk7XG4gICAgYmluZEFjdGlvbih0aGlzLmJ0blN0YWJpbGl6ZSwgKCkgPT4gdGhpcy5jYi5vblN0YWJpbGl6ZSgpKTtcbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlQ29udHJvbENvcHkoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuaXNUb3VjaERldmljZSkge1xuICAgICAgdGhpcy5zdWJQdWxsLnRleHRDb250ZW50ID0gJ1RBUCc7XG4gICAgICB0aGlzLnN1YkZsdXNoLnRleHRDb250ZW50ID0gJ0NMRUFSIEZBVElHVUUnO1xuICAgICAgdGhpcy5zdWJTdGFiaWxpemUudGV4dENvbnRlbnQgPSAnRklYIEFUUCBEUk9QJztcbiAgICAgIHRoaXMuaHVkSGludC50ZXh0Q29udGVudCA9ICdUYXAgQ0FMQ0lVTSBQVUxMIG9uIGN5YW4gcHVsc2UgcmluZyc7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuc3ViUHVsbC50ZXh0Q29udGVudCA9ICdbU1BBQ0UgLyBDTElDS10nO1xuICAgICAgdGhpcy5zdWJGbHVzaC50ZXh0Q29udGVudCA9ICdbRSAvIERdJztcbiAgICAgIHRoaXMuc3ViU3RhYmlsaXplLnRleHRDb250ZW50ID0gJ1tRIC8gQV0nO1xuICAgICAgdGhpcy5odWRIaW50LnRleHRDb250ZW50ID0gJ1NQQUNFIC8gQ0xJQ0sgb24gY3lhbiBwdWxzZSByaW5nIHRvIHJhdGNoZXQgZm9yd2FyZCc7XG4gICAgfVxuICB9XG5cbiAgc2V0TXV0ZUxhYmVsKG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy5idG5NdXRlLnRleHRDb250ZW50ID0gbXV0ZWQgPyAnU0ZYIE9GRicgOiAnU0ZYIE9OJztcbiAgfVxuXG4gIHVwZGF0ZVNhdmUoc2F2ZTogU2F2ZURhdGEpOiB2b2lkIHtcbiAgICB0aGlzLnNhdmUgPSBzYXZlO1xuICAgIHRoaXMuc3luY1NldHVwRnJvbVNhdmUoKTtcbiAgICB0aGlzLnJlbmRlclVwZ3JhZGVzKCk7XG4gIH1cblxuICBwcml2YXRlIHN5bmNTZXR1cEZyb21TYXZlKCk6IHZvaWQge1xuICAgIHRoaXMuc2xpZGVyRWwudmFsdWUgPSBTdHJpbmcodGhpcy5zYXZlLmZhc3RUd2l0Y2hQY3QpO1xuICAgIGNvbnN0IHN0YXRzID0gY29tcHV0ZUZpYmVyU3RhdHModGhpcy5zYXZlLmZhc3RUd2l0Y2hQY3QsIHRoaXMuc2F2ZS51cGdyYWRlcyk7XG5cbiAgICB0aGlzLm1peFNsb3dFbC50ZXh0Q29udGVudCA9IGAke3N0YXRzLnNsb3dUd2l0Y2hQY3R9JWA7XG4gICAgdGhpcy5taXhGYXN0RWwudGV4dENvbnRlbnQgPSBgJHtzdGF0cy5mYXN0VHdpdGNoUGN0fSVgO1xuICAgIHRoaXMudGl0bGVCaW9FbC50ZXh0Q29udGVudCA9IFN0cmluZyh0aGlzLnNhdmUuYmlvUG9pbnRzKTtcbiAgICB0aGlzLnN1bW1hcnlCaW9FbC50ZXh0Q29udGVudCA9IFN0cmluZyh0aGlzLnNhdmUuYmlvUG9pbnRzKTtcblxuICAgIHRoaXMuc3RhdFBvd2VyVmFsLnRleHRDb250ZW50ID0gU3RyaW5nKHN0YXRzLnBvd2VyUmF0aW5nKTtcbiAgICB0aGlzLnN0YXRQb3dlckJhci5zdHlsZS53aWR0aCA9IGAke3N0YXRzLnBvd2VyUmF0aW5nfSVgO1xuICAgIHRoaXMuc3RhdEVuZHVyVmFsLnRleHRDb250ZW50ID0gU3RyaW5nKHN0YXRzLmVuZHVyYW5jZVJhdGluZyk7XG4gICAgdGhpcy5zdGF0RW5kdXJCYXIuc3R5bGUud2lkdGggPSBgJHtzdGF0cy5lbmR1cmFuY2VSYXRpbmd9JWA7XG4gICAgdGhpcy5zdGF0QXRwVmFsLnRleHRDb250ZW50ID0gU3RyaW5nKHN0YXRzLmF0cFJlZ2VuUmF0aW5nKTtcbiAgICB0aGlzLnN0YXRBdHBCYXIuc3R5bGUud2lkdGggPSBgJHtzdGF0cy5hdHBSZWdlblJhdGluZ30lYDtcbiAgICB0aGlzLnN0YXRQcmVjVmFsLnRleHRDb250ZW50ID0gU3RyaW5nKHN0YXRzLnByZWNpc2lvblJhdGluZyk7XG4gICAgdGhpcy5zdGF0UHJlY0Jhci5zdHlsZS53aWR0aCA9IGAke3N0YXRzLnByZWNpc2lvblJhdGluZ30lYDtcblxuICAgIHRoaXMucmVuZGVyQ2hhbGxlbmdlcygpO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJDaGFsbGVuZ2VzKCk6IHZvaWQge1xuICAgIGNvbnN0IGlkczogQ2hhbGxlbmdlSWRbXSA9IFsnbWFyYXRob24nLCAnc3ByaW50JywgJ3ByZWNpc2lvbiddO1xuICAgIHRoaXMuY2hhbGxlbmdlR3JpZC5pbm5lckhUTUwgPSAnJztcbiAgICBmb3IgKGNvbnN0IGlkIG9mIGlkcykge1xuICAgICAgY29uc3QgY2ZnID0gQ0hBTExFTkdFU1tpZF07XG4gICAgICBjb25zdCBidG4gPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdidXR0b24nKTtcbiAgICAgIGJ0bi50eXBlID0gJ2J1dHRvbic7XG4gICAgICBidG4uY2xhc3NOYW1lID0gYGNoYWxsZW5nZS1jYXJkJHt0aGlzLnNhdmUuc2VsZWN0ZWRDaGFsbGVuZ2UgPT09IGlkID8gJyBzZWxlY3RlZCcgOiAnJ31gO1xuICAgICAgY29uc3QgYmVzdCA9IHRoaXMuc2F2ZS5iZXN0U2NvcmVzW2lkXSB8fCAwO1xuICAgICAgY29uc3QgZG9uZSA9IHRoaXMuc2F2ZS5jb21wbGV0ZWRDaGFsbGVuZ2VzLmluY2x1ZGVzKGlkKTtcbiAgICAgIGJ0bi5pbm5lckhUTUwgPSBgXG4gICAgICAgIDxzcGFuIGNsYXNzPVwiY2hhbGxlbmdlLXRhZ1wiPiR7Y2ZnLnRhZ308L3NwYW4+XG4gICAgICAgIDxzcGFuIGNsYXNzPVwiY2hhbGxlbmdlLW5hbWVcIj4ke2NmZy5uYW1lfSR7ZG9uZSA/ICcgXHUyNzEzJyA6ICcnfTwvc3Bhbj5cbiAgICAgICAgPHNwYW4gY2xhc3M9XCJjaGFsbGVuZ2UtZGVzY1wiPiR7Y2ZnLmRlc2NyaXB0aW9ufTwvc3Bhbj5cbiAgICAgICAgPHNwYW4gY2xhc3M9XCJjaGFsbGVuZ2UtcmVjXCI+JHtjZmcucmVjb21tZW5kZWRNaXh9JHtiZXN0ID4gMCA/IGAgXHUyMDIyIEJlc3QgJHtiZXN0fWAgOiAnJ308L3NwYW4+XG4gICAgICBgO1xuICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICB0aGlzLmNiLm9uU2VsZWN0Q2hhbGxlbmdlKGlkKTtcbiAgICAgIH0pO1xuICAgICAgdGhpcy5jaGFsbGVuZ2VHcmlkLmFwcGVuZENoaWxkKGJ0bik7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJVcGdyYWRlcygpOiB2b2lkIHtcbiAgICB0aGlzLnVwZ3JhZGVHcmlkLmlubmVySFRNTCA9ICcnO1xuICAgIHRoaXMuc3VtbWFyeUJpb0VsLnRleHRDb250ZW50ID0gU3RyaW5nKHRoaXMuc2F2ZS5iaW9Qb2ludHMpO1xuICAgIHRoaXMudGl0bGVCaW9FbC50ZXh0Q29udGVudCA9IFN0cmluZyh0aGlzLnNhdmUuYmlvUG9pbnRzKTtcblxuICAgIGZvciAoY29uc3QgZGVmIG9mIFVQR1JBREVfREVGUykge1xuICAgICAgY29uc3QgbHZsID0gdGhpcy5zYXZlLnVwZ3JhZGVzW2RlZi5rZXldO1xuICAgICAgY29uc3QgbWF4ZWQgPSBsdmwgPj0gTUFYX1VQR1JBREVfTEVWRUw7XG4gICAgICBjb25zdCBjb3N0ID0gZ2V0VXBncmFkZUNvc3QoZGVmLCBsdmwpO1xuICAgICAgY29uc3QgY2FuQnV5ID0gIW1heGVkICYmIHRoaXMuc2F2ZS5iaW9Qb2ludHMgPj0gY29zdDtcblxuICAgICAgY29uc3QgY2FyZCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgICAgY2FyZC5jbGFzc05hbWUgPSAndXBncmFkZS1jYXJkJztcbiAgICAgIGNhcmQuaW5uZXJIVE1MID0gYFxuICAgICAgICA8ZGl2IGNsYXNzPVwidXBncmFkZS10aXRsZVwiPiR7ZGVmLm5hbWV9PC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJ1cGdyYWRlLWxldmVsXCI+TGV2ZWwgJHtsdmx9IC8gJHtNQVhfVVBHUkFERV9MRVZFTH08L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cInVwZ3JhZGUtZGVzY1wiPiR7ZGVmLmRlc2NyaXB0aW9ufTwvZGl2PlxuICAgICAgYDtcblxuICAgICAgY29uc3QgYnV5QnRuID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnYnV0dG9uJyk7XG4gICAgICBidXlCdG4udHlwZSA9ICdidXR0b24nO1xuICAgICAgYnV5QnRuLmNsYXNzTmFtZSA9ICd1cGdyYWRlLWJ1eSc7XG4gICAgICBidXlCdG4uZGlzYWJsZWQgPSAhY2FuQnV5O1xuICAgICAgYnV5QnRuLnRleHRDb250ZW50ID0gbWF4ZWQgPyAnTUFYRUQgT1VUJyA6IGBVUEdSQURFICgke2Nvc3R9IEJJTy1QVFMpYDtcbiAgICAgIGJ1eUJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgdGhpcy5jYi5vbkJ1eVVwZ3JhZGUoZGVmLmtleSk7XG4gICAgICB9KTtcbiAgICAgIGNhcmQuYXBwZW5kQ2hpbGQoYnV5QnRuKTtcbiAgICAgIHRoaXMudXBncmFkZUdyaWQuYXBwZW5kQ2hpbGQoY2FyZCk7XG4gICAgfVxuICB9XG5cbiAgc2hvd1RpdGxlKCk6IHZvaWQge1xuICAgIHRoaXMuaHVkRWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5vdmVybGF5U3VtbWFyeS5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLm92ZXJsYXlUaXRsZS5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB0aGlzLnNldEZhdGlndWVWaXN1YWwoMCk7XG4gICAgdGhpcy5zeW5jU2V0dXBGcm9tU2F2ZSgpO1xuICB9XG5cbiAgc2hvd1BsYXlpbmcoY2hhbGxlbmdlSWQ6IENoYWxsZW5nZUlkKTogdm9pZCB7XG4gICAgdGhpcy5vdmVybGF5VGl0bGUuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5vdmVybGF5U3VtbWFyeS5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLmh1ZEVsLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIGlmIChjaGFsbGVuZ2VJZCA9PT0gJ3ByZWNpc2lvbicpIHtcbiAgICAgIHRoaXMuaHVkSGludC50ZXh0Q29udGVudCA9IHRoaXMuaXNUb3VjaERldmljZVxuICAgICAgICA/ICdUYXAgQ0FMQ0lVTSBQVUxMIGluc2lkZSB0aGUgZ3JlZW4gdGVuc2lvbiB6b25lJ1xuICAgICAgICA6ICdTUEFDRSAvIENMSUNLIGluc2lkZSB0aGUgZ3JlZW4gbWljcm8tdGVuc2lvbiB6b25lJztcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy51cGRhdGVDb250cm9sQ29weSgpO1xuICAgIH1cbiAgfVxuXG4gIHNob3dVcGdyYWRlTGFiT25seSgpOiB2b2lkIHtcbiAgICB0aGlzLm92ZXJsYXlUaXRsZS5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLmh1ZEVsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMub3ZlcmxheVN1bW1hcnkuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgdGhpcy5zdW1tYXJ5SGVhZGluZy50ZXh0Q29udGVudCA9ICdDZWxsdWxhciBVcGdyYWRlIExhYic7XG4gICAgdGhpcy5zdW1tYXJ5U3ViLnRleHRDb250ZW50ID0gJ0ludmVzdCBCaW8tUG9pbnRzIGluIEFUUCBCb29zdGVycywgQ2FwaWxsYXJ5IE5ldHdvcmtzLCBhbmQgQ2FsY2l1bSBDaGFubmVscy4nO1xuICAgIHRoaXMuc3VtbWFyeVN0YXRzLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMucmVuZGVyVXBncmFkZXMoKTtcbiAgfVxuXG4gIHNob3dTdW1tYXJ5KHN1bW1hcnk6IFJ1blN1bW1hcnkpOiB2b2lkIHtcbiAgICB0aGlzLmh1ZEVsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMub3ZlcmxheVRpdGxlLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMub3ZlcmxheVN1bW1hcnkuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgdGhpcy5zdW1tYXJ5U3RhdHMuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgdGhpcy5zZXRGYXRpZ3VlVmlzdWFsKDApO1xuXG4gICAgY29uc3QgY2ZnID0gQ0hBTExFTkdFU1tzdW1tYXJ5LmNoYWxsZW5nZUlkXTtcbiAgICB0aGlzLnN1bW1hcnlIZWFkaW5nLnRleHRDb250ZW50ID0gc3VtbWFyeS52aWN0b3J5ID8gYCR7Y2ZnLnNob3J0TGFiZWx9IENsZWFyZWQhYCA6ICdNdXNjbGUgRmliZXIgU3RhbGxlZCc7XG4gICAgdGhpcy5zdW1tYXJ5U3ViLnRleHRDb250ZW50ID0gc3VtbWFyeS5yZWFzb247XG4gICAgdGhpcy5zdW1Qcm9ncmVzcy50ZXh0Q29udGVudCA9IHN1bW1hcnkucHJvZ3Jlc3NUZXh0O1xuICAgIHRoaXMuc3VtU3luY3MudGV4dENvbnRlbnQgPSBTdHJpbmcoc3VtbWFyeS5wZXJmZWN0U3luY3MpO1xuICAgIHRoaXMuc3VtTGFjdGF0ZS50ZXh0Q29udGVudCA9IGAke01hdGgucm91bmQoc3VtbWFyeS5wZWFrTGFjdGF0ZSl9JWA7XG4gICAgdGhpcy5zdW1FYXJuZWQudGV4dENvbnRlbnQgPSBgKyR7c3VtbWFyeS5lYXJuZWRCaW9Qb2ludHN9YDtcblxuICAgIHRoaXMucmVuZGVyVXBncmFkZXMoKTtcbiAgfVxuXG4gIHNob3dBbGVydCh0ZXh0OiBzdHJpbmcsIGtpbmQ6ICdub3JtYWwnIHwgJ2xhY3RhdGUnIHwgJ2F0cCcgfCAnZ29vZCcgPSAnbm9ybWFsJywgZHVyYXRpb25NcyA9IDIxMDApOiB2b2lkIHtcbiAgICB0aGlzLmh1ZEFsZXJ0LnRleHRDb250ZW50ID0gdGV4dDtcbiAgICB0aGlzLmh1ZEFsZXJ0LmNsYXNzTGlzdC5yZW1vdmUoJ2FsZXJ0LWxhY3RhdGUnLCAnYWxlcnQtYXRwJywgJ2FsZXJ0LWdvb2QnKTtcbiAgICBpZiAoa2luZCA9PT0gJ2xhY3RhdGUnKSB0aGlzLmh1ZEFsZXJ0LmNsYXNzTGlzdC5hZGQoJ2FsZXJ0LWxhY3RhdGUnKTtcbiAgICBpZiAoa2luZCA9PT0gJ2F0cCcpIHRoaXMuaHVkQWxlcnQuY2xhc3NMaXN0LmFkZCgnYWxlcnQtYXRwJyk7XG4gICAgaWYgKGtpbmQgPT09ICdnb29kJykgdGhpcy5odWRBbGVydC5jbGFzc0xpc3QuYWRkKCdhbGVydC1nb29kJyk7XG4gICAgdGhpcy5odWRBbGVydC5jbGFzc0xpc3QuYWRkKCd2aXNpYmxlJyk7XG5cbiAgICBpZiAodGhpcy5hbGVydFRpbWVyICE9PSBudWxsKSB7XG4gICAgICB3aW5kb3cuY2xlYXJUaW1lb3V0KHRoaXMuYWxlcnRUaW1lcik7XG4gICAgfVxuICAgIHRoaXMuYWxlcnRUaW1lciA9IHdpbmRvdy5zZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgIHRoaXMuaHVkQWxlcnQuY2xhc3NMaXN0LnJlbW92ZSgndmlzaWJsZScpO1xuICAgICAgdGhpcy5hbGVydFRpbWVyID0gbnVsbDtcbiAgICB9LCBkdXJhdGlvbk1zKTtcbiAgfVxuXG4gIHVwZGF0ZUh1ZChzbmFwOiBIdWRTbmFwc2hvdCk6IHZvaWQge1xuICAgIGNvbnN0IGF0cCA9IE1hdGgubWF4KDAsIE1hdGgubWluKDEwMCwgc25hcC5hdHApKTtcbiAgICBjb25zdCBsYWMgPSBNYXRoLm1heCgwLCBNYXRoLm1pbigxMDAsIHNuYXAubGFjdGF0ZSkpO1xuICAgIGNvbnN0IHByb2cgPSBNYXRoLm1heCgwLCBNYXRoLm1pbigxMDAsIHNuYXAucHJvZ3Jlc3NQY3QpKTtcblxuICAgIHRoaXMuaHVkQXRwVmFsLnRleHRDb250ZW50ID0gYCR7TWF0aC5yb3VuZChhdHApfSVgO1xuICAgIHRoaXMuaHVkQXRwRmlsbC5zdHlsZS53aWR0aCA9IGAke2F0cH0lYDtcblxuICAgIHRoaXMuaHVkTGFjVmFsLnRleHRDb250ZW50ID0gYCR7TWF0aC5yb3VuZChsYWMpfSVgO1xuICAgIHRoaXMuaHVkTGFjRmlsbC5zdHlsZS53aWR0aCA9IGAke2xhY30lYDtcblxuICAgIHRoaXMuaHVkUHJvZ0xhYmVsLnRleHRDb250ZW50ID0gc25hcC5wcm9ncmVzc0xhYmVsO1xuICAgIHRoaXMuaHVkUHJvZ1ZhbC50ZXh0Q29udGVudCA9IHNuYXAucHJvZ3Jlc3NUZXh0O1xuICAgIHRoaXMuaHVkUHJvZ0ZpbGwuc3R5bGUud2lkdGggPSBgJHtwcm9nfSVgO1xuXG4gICAgY29uc3Qgc2xvdyA9IDEwMCAtIHNuYXAuZmFzdFR3aXRjaFBjdDtcbiAgICB0aGlzLmh1ZE1peFZhbC50ZXh0Q29udGVudCA9IGAke3Nsb3d9Uy8ke3NuYXAuZmFzdFR3aXRjaFBjdH1GYDtcbiAgICB0aGlzLmh1ZENvbWJvVmFsLnRleHRDb250ZW50ID0gYHgke3NuYXAuY29tYm99YDtcbiAgICB0aGlzLmh1ZFNjb3JlVmFsLnRleHRDb250ZW50ID0gU3RyaW5nKE1hdGgucm91bmQoc25hcC5zY29yZSkpO1xuXG4gICAgLy8gQWN0aW9uIGJ1dHRvbiBzdGF0ZXNcbiAgICB0aGlzLmJ0bkZsdXNoLmNsYXNzTGlzdC50b2dnbGUoJ2Nvb2xkb3duJywgc25hcC5mbHVzaENvb2xkb3duUGN0ID4gMC4wMSk7XG4gICAgdGhpcy5idG5GbHVzaC5jbGFzc0xpc3QudG9nZ2xlKCd1cmdlbnQnLCBzbmFwLmxhY3RhdGVTdXJnZUFjdGl2ZSAmJiBzbmFwLmZsdXNoQ29vbGRvd25QY3QgPD0gMC4wMSk7XG4gICAgdGhpcy5idG5TdGFiaWxpemUuY2xhc3NMaXN0LnRvZ2dsZSgndXJnZW50Jywgc25hcC5hdHBEcm9wQWN0aXZlKTtcblxuICAgIHRoaXMuc2V0RmF0aWd1ZVZpc3VhbChsYWMgLyAxMDApO1xuICB9XG5cbiAgc2V0RmF0aWd1ZVZpc3VhbChyYXRpbzogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgY2xhbXBlZCA9IE1hdGgubWF4KDAsIE1hdGgubWluKDEsIHJhdGlvKSk7XG4gICAgLy8gU21vb3RobHkgY3JlZXAgYSBkZXNhdHVyYXRlZCB0aW50ICsgc3VidGxlIGZhdGlndWUgdmlnbmV0dGUgYXMgbGFjdGljIGFjaWQgcmlzZXNcbiAgICBjb25zdCBzYXQgPSAxIC0gY2xhbXBlZCAqIDAuNzI7XG4gICAgY29uc3QgY29udHJhc3QgPSAxIC0gY2xhbXBlZCAqIDAuMDg7XG4gICAgY29uc3QgdmlnQWxwaGEgPSBjbGFtcGVkICogMC40MjtcbiAgICB0aGlzLmZhdGlndWVUaW50LnN0eWxlLmJhY2tkcm9wRmlsdGVyID0gYHNhdHVyYXRlKCR7c2F0LnRvRml4ZWQoMil9KSBjb250cmFzdCgke2NvbnRyYXN0LnRvRml4ZWQoMil9KWA7XG4gICAgKHRoaXMuZmF0aWd1ZVRpbnQuc3R5bGUgYXMgQ1NTU3R5bGVEZWNsYXJhdGlvbiAmIHsgd2Via2l0QmFja2Ryb3BGaWx0ZXI/OiBzdHJpbmcgfSkud2Via2l0QmFja2Ryb3BGaWx0ZXIgPVxuICAgICAgYHNhdHVyYXRlKCR7c2F0LnRvRml4ZWQoMil9KSBjb250cmFzdCgke2NvbnRyYXN0LnRvRml4ZWQoMil9KWA7XG4gICAgdGhpcy5mYXRpZ3VlVGludC5zdHlsZS5iYWNrZ3JvdW5kID1cbiAgICAgIGByYWRpYWwtZ3JhZGllbnQoY2lyY2xlIGF0IDUwJSA1MCUsIHRyYW5zcGFyZW50IDM4JSwgcmdiYSg0NCwgMzgsIDYyLCAke3ZpZ0FscGhhLnRvRml4ZWQoMil9KSAxMDAlKWA7XG4gIH1cbn1cbiIsICJpbXBvcnQgUGhhc2VyIGZyb20gJ3BoYXNlcic7XG5pbXBvcnQgeyBDSEFMTEVOR0VTLCBjb21wdXRlRmliZXJTdGF0cyB9IGZyb20gJy4uL2NvbmZpZyc7XG5pbXBvcnQgeyBnYW1lQXVkaW8gfSBmcm9tICcuLi9hdWRpbyc7XG5pbXBvcnQgdHlwZSB7IENoYWxsZW5nZUNvbmZpZywgQ2hhbGxlbmdlSWQsIEZpYmVyU3RhdHMsIEdhbWVTY3JlZW4sIEh1ZFNuYXBzaG90LCBSdW5TdW1tYXJ5LCBVcGdyYWRlTGV2ZWxzIH0gZnJvbSAnLi4vdHlwZXMnO1xuXG5pbnRlcmZhY2UgQWN0aW5UcmFjayB7XG4gIHg6IG51bWJlcjsgICAgICAgIC8vIHdvcmxkIGxlZnQgWFxuICB5OiBudW1iZXI7ICAgICAgICAvLyB3b3JsZCBZXG4gIHdpZHRoOiBudW1iZXI7XG4gIGJhc2VYOiBudW1iZXI7XG4gIHNsaWRlQW1wOiBudW1iZXI7XG4gIHNsaWRlU3BlZWQ6IG51bWJlcjtcbiAgc2xpZGVQaGFzZTogbnVtYmVyO1xuICBpc1ByZWNpc2lvbk5vZGU/OiBib29sZWFuO1xuICBjYWxpYnJhdGVkPzogYm9vbGVhbjtcbn1cblxuaW50ZXJmYWNlIEF0cE9yYkVudGl0eSB7XG4gIHNwcml0ZTogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICB3b3JsZFg6IG51bWJlcjtcbiAgd29ybGRZOiBudW1iZXI7XG4gIGJhc2VZOiBudW1iZXI7XG4gIHBoYXNlOiBudW1iZXI7XG4gIGNvbGxlY3RlZDogYm9vbGVhbjtcbn1cblxuaW50ZXJmYWNlIExhY3RhdGVQb2NrZXRFbnRpdHkge1xuICBzcHJpdGU6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgd29ybGRYOiBudW1iZXI7XG4gIHdvcmxkWTogbnVtYmVyO1xuICB2eDogbnVtYmVyO1xuICBwaGFzZTogbnVtYmVyO1xuICBjbGVhcmVkOiBib29sZWFuO1xufVxuXG5pbnRlcmZhY2UgRmxvYXRpbmdUZXh0SXRlbSB7XG4gIHRleHQ6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICB2eTogbnVtYmVyO1xuICBsaWZlOiBudW1iZXI7XG4gIG1heExpZmU6IG51bWJlcjtcbn1cblxuaW50ZXJmYWNlIFB1bHNlUmluZyB7XG4gIHg6IG51bWJlcjtcbiAgeTogbnVtYmVyO1xuICByYWRpdXM6IG51bWJlcjtcbiAgbWF4UmFkaXVzOiBudW1iZXI7XG4gIGNvbG9yOiBudW1iZXI7XG4gIGFscGhhOiBudW1iZXI7XG59XG5cbmV4cG9ydCBpbnRlcmZhY2UgU2NlbmVDYWxsYmFja3Mge1xuICBvbkh1ZFVwZGF0ZTogKHNuYXA6IEh1ZFNuYXBzaG90KSA9PiB2b2lkO1xuICBvbkFsZXJ0OiAodGV4dDogc3RyaW5nLCBraW5kOiAnbm9ybWFsJyB8ICdsYWN0YXRlJyB8ICdhdHAnIHwgJ2dvb2QnLCBkdXJhdGlvbk1zPzogbnVtYmVyKSA9PiB2b2lkO1xuICBvblRyaWFsQ29tcGxldGU6IChzdW1tYXJ5OiBSdW5TdW1tYXJ5KSA9PiB2b2lkO1xuICBvblJlYWR5OiAoKSA9PiB2b2lkO1xufVxuXG5leHBvcnQgY2xhc3MgU2FyY29tZXJlU2NlbmUgZXh0ZW5kcyBQaGFzZXIuU2NlbmUge1xuICBwcml2YXRlIGNiITogU2NlbmVDYWxsYmFja3M7XG4gIHByaXZhdGUgYmdUaWxlITogUGhhc2VyLkdhbWVPYmplY3RzLlRpbGVTcHJpdGU7XG4gIHByaXZhdGUgZ2Z4V29ybGQhOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgZ2Z4TXlvc2luITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIGdmeE92ZXJsYXkhOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgd2Fsa2VyITogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuXG4gIC8vIFZpZXdwb3J0XG4gIHByaXZhdGUgdncgPSAxMjgwO1xuICBwcml2YXRlIHZoID0gNzIwO1xuXG4gIC8vIEdhbWUgc3RhdGVcbiAgcHVibGljIHNjcmVlbjogR2FtZVNjcmVlbiA9ICd0aXRsZSc7XG4gIHB1YmxpYyBjaGFsbGVuZ2VJZDogQ2hhbGxlbmdlSWQgPSAnbWFyYXRob24nO1xuICBwcml2YXRlIGNoYWxsZW5nZTogQ2hhbGxlbmdlQ29uZmlnID0gQ0hBTExFTkdFUy5tYXJhdGhvbjtcbiAgcHJpdmF0ZSB1cGdyYWRlczogVXBncmFkZUxldmVscyA9IHsgYXRwQm9vc3RlcjogMCwgY2FwaWxsYXJ5TmV0d29yazogMCwgY2FsY2l1bUNoYW5uZWw6IDAgfTtcbiAgcHJpdmF0ZSBzdGF0czogRmliZXJTdGF0cyA9IGNvbXB1dGVGaWJlclN0YXRzKDM1LCB0aGlzLnVwZ3JhZGVzKTtcblxuICAvLyBXb3JsZCAmIFBsYXllciBwaHlzaWNzXG4gIHByaXZhdGUgY2FtZXJhWCA9IDA7XG4gIHB1YmxpYyBwbGF5ZXJYID0gMTgwO1xuICBwdWJsaWMgcGxheWVyWSA9IDM2MDtcbiAgcHVibGljIHBsYXllclZ4ID0gMTYwO1xuICBwdWJsaWMgcGxheWVyVnkgPSAwO1xuICBwdWJsaWMgZ3JvdW5kZWQgPSB0cnVlO1xuXG4gIC8vIEJpb21lY2hhbmljcyBtZXRlcnNcbiAgcHVibGljIGF0cCA9IDEwMDtcbiAgcHVibGljIGxhY3RhdGUgPSAwO1xuICBwdWJsaWMgc2NvcmUgPSAwO1xuICBwdWJsaWMgbGl2ZXMgPSAzO1xuICBwcml2YXRlIGNvbWJvID0gMDtcbiAgcHJpdmF0ZSBwZXJmZWN0U3luY3MgPSAwO1xuICBwcml2YXRlIHBlYWtMYWN0YXRlID0gMDtcbiAgcHJpdmF0ZSBwcmVjaXNpb25DbGVhcmVkID0gMDtcbiAgcHJpdmF0ZSBwcmVjaXNpb25OZWVkbGUgPSAwOyAvLyAwLi4xIG9zY2lsbGF0aW5nIG5lZWRsZSBmb3Igd2F0Y2htYWtpbmdcblxuICAvLyBSaHl0aG0gJiBFdmVudHNcbiAgcHJpdmF0ZSBlbGFwc2VkID0gMDtcbiAgcHJpdmF0ZSByaHl0aG1QaGFzZSA9IDA7ICAgICAgIC8vIDAuLjEgcmVwZWF0aW5nIGNhbGNpdW0gcHVsc2UgY3ljbGVcbiAgcHJpdmF0ZSByb3dQaGFzZSA9IDA7ICAgICAgICAgIC8vIDAuLjEgbXlvc2luIGhlYWQgcG93ZXItc3Ryb2tlIGFuaW1hdGlvblxuICBwcml2YXRlIHJvd0tpY2sgPSAwOyAgICAgICAgICAgLy8gYnVyc3RzIHRvIDEgb24gY2FsY2l1bSBwdWxsLCBkZWNheXMgc21vb3RobHlcbiAgcHJpdmF0ZSBmbHVzaENvb2xkb3duID0gMDtcbiAgcHJpdmF0ZSBsYWN0YXRlU3VyZ2VUaW1lciA9IDA7XG4gIHByaXZhdGUgbGFjdGF0ZVN1cmdlQWN0aXZlID0gZmFsc2U7XG4gIHByaXZhdGUgYXRwRHJvcFRpbWVyID0gMDtcbiAgcHJpdmF0ZSBhdHBEcm9wQWN0aXZlID0gZmFsc2U7XG4gIHByaXZhdGUgYXRwRHJvcFRhcHNOZWVkZWQgPSAwO1xuICBwcml2YXRlIGh1cnRJbnZ1bG4gPSAwO1xuICBwcml2YXRlIGRlbW9UaW1lciA9IDA7XG5cbiAgLy8gRW50aXRpZXNcbiAgcHJpdmF0ZSB0cmFja3M6IEFjdGluVHJhY2tbXSA9IFtdO1xuICBwcml2YXRlIGxhc3RUcmFja0VuZFggPSAwO1xuICBwcml2YXRlIG9yYnM6IEF0cE9yYkVudGl0eVtdID0gW107XG4gIHByaXZhdGUgcG9ja2V0czogTGFjdGF0ZVBvY2tldEVudGl0eVtdID0gW107XG4gIHByaXZhdGUgcmluZ3M6IFB1bHNlUmluZ1tdID0gW107XG4gIHByaXZhdGUgZmxvYXRlcnM6IEZsb2F0aW5nVGV4dEl0ZW1bXSA9IFtdO1xuXG4gIC8vIElucHV0ICYgZ2FtZXBhZCBzdGF0ZVxuICBwcml2YXRlIHByZXZQYWRBID0gZmFsc2U7XG4gIHByaXZhdGUgcHJldlBhZFggPSBmYWxzZTtcbiAgcHJpdmF0ZSBwcmV2UGFkWSA9IGZhbHNlO1xuICBwcml2YXRlIGh1ZFRocm90dGxlID0gMDtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICBzdXBlcih7IGtleTogJ1NhcmNvbWVyZVNjZW5lJyB9KTtcbiAgfVxuXG4gIHNldENhbGxiYWNrcyhjYjogU2NlbmVDYWxsYmFja3MpOiB2b2lkIHtcbiAgICB0aGlzLmNiID0gY2I7XG4gIH1cblxuICBwcmVsb2FkKCk6IHZvaWQge1xuICAgIHRoaXMubG9hZC5pbWFnZSgnbXVzY2xlX2JnJywgJ2Fzc2V0cy9iYWNrZ3JvdW5kcy9tdXNjbGVfZmliZXJfYmcucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdteW9zaW5fd2Fsa2VyJywgJ2Fzc2V0cy9zcHJpdGVzL215b3Npbl93YWxrZXIucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdhdHBfb3JiJywgJ2Fzc2V0cy9zcHJpdGVzL2F0cF9vcmIucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdsYWN0aWNfY2xvdWQnLCAnYXNzZXRzL3Nwcml0ZXMvbGFjdGljX2Nsb3VkLnBuZycpO1xuICB9XG5cbiAgY3JlYXRlKCk6IHZvaWQge1xuICAgIHRoaXMudncgPSB0aGlzLnNjYWxlLndpZHRoO1xuICAgIHRoaXMudmggPSB0aGlzLnNjYWxlLmhlaWdodDtcblxuICAgIC8vIFNlYW1sZXNzIGhvcml6b250YWxseSB0aWxlZCBtaWNyb3Njb3BpYyBiYWNrZHJvcFxuICAgIHRoaXMuYmdUaWxlID0gdGhpcy5hZGQudGlsZVNwcml0ZSgwLCAwLCB0aGlzLnZ3LCB0aGlzLnZoLCAnbXVzY2xlX2JnJykuc2V0T3JpZ2luKDAsIDApO1xuICAgIHRoaXMuYmdUaWxlLnNldERlcHRoKDApO1xuXG4gICAgLy8gUHJvY2VkdXJhbCBzYXJjb21lcmUgZmlsYW1lbnRzLCBzbGlkaW5nIGFjdGluIHRyYWNrcywgYW5pbWF0ZWQgcm93aW5nIG15b3NpbiBoZWFkcywgYW5kIHB1bHNlIHJpbmdzXG4gICAgdGhpcy5nZnhXb3JsZCA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoMik7XG4gICAgdGhpcy5nZnhNeW9zaW4gPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDMpO1xuXG4gICAgLy8gUGxheWVyIG15b3NpbiBtb3RvciB1bml0XG4gICAgdGhpcy53YWxrZXIgPSB0aGlzLmFkZC5pbWFnZSh0aGlzLnZ3ICogMC4yNSwgdGhpcy52aCAqIDAuNTYsICdteW9zaW5fd2Fsa2VyJyk7XG4gICAgdGhpcy53YWxrZXIuc2V0T3JpZ2luKDAuNSwgMC43Mik7XG4gICAgdGhpcy53YWxrZXIuc2V0RGVwdGgoNik7XG4gICAgdGhpcy53YWxrZXIuc2V0U2NhbGUoMC4zNCk7XG5cbiAgICB0aGlzLmdmeE92ZXJsYXkgPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDgpO1xuXG4gICAgLy8gS2V5Ym9hcmQgY29udHJvbHNcbiAgICB0aGlzLmlucHV0LmtleWJvYXJkPy5vbigna2V5ZG93bi1TUEFDRScsIChlOiBLZXlib2FyZEV2ZW50KSA9PiB7XG4gICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICBpZiAodGhpcy5zY3JlZW4gPT09ICdwbGF5aW5nJykgdGhpcy50cmlnZ2VyQ2FsY2l1bVB1bGwoKTtcbiAgICB9KTtcbiAgICB0aGlzLmlucHV0LmtleWJvYXJkPy5vbigna2V5ZG93bi1XJywgKCkgPT4ge1xuICAgICAgaWYgKHRoaXMuc2NyZWVuID09PSAncGxheWluZycpIHRoaXMudHJpZ2dlckNhbGNpdW1QdWxsKCk7XG4gICAgfSk7XG4gICAgdGhpcy5pbnB1dC5rZXlib2FyZD8ub24oJ2tleWRvd24tVVAnLCAoKSA9PiB7XG4gICAgICBpZiAodGhpcy5zY3JlZW4gPT09ICdwbGF5aW5nJykgdGhpcy50cmlnZ2VyQ2FsY2l1bVB1bGwoKTtcbiAgICB9KTtcbiAgICB0aGlzLmlucHV0LmtleWJvYXJkPy5vbigna2V5ZG93bi1FJywgKCkgPT4ge1xuICAgICAgaWYgKHRoaXMuc2NyZWVuID09PSAncGxheWluZycpIHRoaXMudHJpZ2dlckNhcGlsbGFyeUZsdXNoKCk7XG4gICAgfSk7XG4gICAgdGhpcy5pbnB1dC5rZXlib2FyZD8ub24oJ2tleWRvd24tRCcsICgpID0+IHtcbiAgICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnKSB0aGlzLnRyaWdnZXJDYXBpbGxhcnlGbHVzaCgpO1xuICAgIH0pO1xuICAgIHRoaXMuaW5wdXQua2V5Ym9hcmQ/Lm9uKCdrZXlkb3duLVJJR0hUJywgKCkgPT4ge1xuICAgICAgaWYgKHRoaXMuc2NyZWVuID09PSAncGxheWluZycpIHRoaXMudHJpZ2dlckNhcGlsbGFyeUZsdXNoKCk7XG4gICAgfSk7XG4gICAgdGhpcy5pbnB1dC5rZXlib2FyZD8ub24oJ2tleWRvd24tUScsICgpID0+IHtcbiAgICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnKSB0aGlzLnRyaWdnZXJBdHBTdGFiaWxpemUoKTtcbiAgICB9KTtcbiAgICB0aGlzLmlucHV0LmtleWJvYXJkPy5vbigna2V5ZG93bi1BJywgKCkgPT4ge1xuICAgICAgaWYgKHRoaXMuc2NyZWVuID09PSAncGxheWluZycpIHRoaXMudHJpZ2dlckF0cFN0YWJpbGl6ZSgpO1xuICAgIH0pO1xuICAgIHRoaXMuaW5wdXQua2V5Ym9hcmQ/Lm9uKCdrZXlkb3duLUxFRlQnLCAoKSA9PiB7XG4gICAgICBpZiAodGhpcy5zY3JlZW4gPT09ICdwbGF5aW5nJykgdGhpcy50cmlnZ2VyQXRwU3RhYmlsaXplKCk7XG4gICAgfSk7XG5cbiAgICAvLyBDbGljayAvIHRhcCBhbnl3aGVyZSBvbiBjYW52YXMgdG8gdHJpZ2dlciBDYWxjaXVtIFB1bGwgZHVyaW5nIGdhbWVwbGF5XG4gICAgdGhpcy5pbnB1dC5vbigncG9pbnRlcmRvd24nLCAoKSA9PiB7XG4gICAgICBpZiAodGhpcy5zY3JlZW4gPT09ICdwbGF5aW5nJykge1xuICAgICAgICBnYW1lQXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgICAgdGhpcy50cmlnZ2VyQ2FsY2l1bVB1bGwoKTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIGNvbnN0IG9uUmVzaXplID0gKGdhbWVTaXplOiBQaGFzZXIuU3RydWN0cy5TaXplKSA9PiB7XG4gICAgICB0aGlzLmhhbmRsZUxheW91dChnYW1lU2l6ZS53aWR0aCwgZ2FtZVNpemUuaGVpZ2h0KTtcbiAgICB9O1xuICAgIHRoaXMuc2NhbGUub24oJ3Jlc2l6ZScsIG9uUmVzaXplKTtcbiAgICB0aGlzLmV2ZW50cy5vbmNlKCdzaHV0ZG93bicsICgpID0+IHtcbiAgICAgIHRoaXMuc2NhbGUub2ZmKCdyZXNpemUnLCBvblJlc2l6ZSk7XG4gICAgICB0aGlzLmNsZWFyRW50aXRpZXMoKTtcbiAgICB9KTtcblxuICAgIHRoaXMuaGFuZGxlTGF5b3V0KHRoaXMudncsIHRoaXMudmgpO1xuICAgIHRoaXMuc2V0dXBEZW1vVHJhY2soKTtcbiAgICB0aGlzLmNiPy5vblJlYWR5KCk7XG4gIH1cblxuICBwcml2YXRlIGhhbmRsZUxheW91dCh3OiBudW1iZXIsIGg6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMudncgPSBNYXRoLm1heCgzMjAsIHcpO1xuICAgIHRoaXMudmggPSBNYXRoLm1heCgyNDAsIGgpO1xuICAgIGlmICh0aGlzLmJnVGlsZSkge1xuICAgICAgdGhpcy5iZ1RpbGUuc2V0U2l6ZSh0aGlzLnZ3LCB0aGlzLnZoKTtcbiAgICAgIGNvbnN0IHNjYWxlWSA9IHRoaXMudmggLyAxMDI0O1xuICAgICAgdGhpcy5iZ1RpbGUuc2V0VGlsZVNjYWxlKHNjYWxlWSwgc2NhbGVZKTtcbiAgICB9XG4gICAgY29uc3Qgd2Fsa2VyU2NhbGUgPSBQaGFzZXIuTWF0aC5DbGFtcCh0aGlzLnZoIC8gNzIwLCAwLjY4LCAxLjEpICogMC4zNDtcbiAgICBpZiAodGhpcy53YWxrZXIpIHtcbiAgICAgIHRoaXMud2Fsa2VyLnNldFNjYWxlKHdhbGtlclNjYWxlKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGNsZWFyRW50aXRpZXMoKTogdm9pZCB7XG4gICAgZm9yIChjb25zdCBvIG9mIHRoaXMub3Jicykgby5zcHJpdGUuZGVzdHJveSgpO1xuICAgIGZvciAoY29uc3QgcCBvZiB0aGlzLnBvY2tldHMpIHAuc3ByaXRlLmRlc3Ryb3koKTtcbiAgICBmb3IgKGNvbnN0IGYgb2YgdGhpcy5mbG9hdGVycykgZi50ZXh0LmRlc3Ryb3koKTtcbiAgICB0aGlzLm9yYnMgPSBbXTtcbiAgICB0aGlzLnBvY2tldHMgPSBbXTtcbiAgICB0aGlzLmZsb2F0ZXJzID0gW107XG4gICAgdGhpcy5yaW5ncyA9IFtdO1xuICAgIHRoaXMudHJhY2tzID0gW107XG4gIH1cblxuICBwcml2YXRlIHNldHVwRGVtb1RyYWNrKCk6IHZvaWQge1xuICAgIHRoaXMuY2xlYXJFbnRpdGllcygpO1xuICAgIHRoaXMuY2FtZXJhWCA9IDA7XG4gICAgdGhpcy5wbGF5ZXJYID0gMTgwO1xuICAgIHRoaXMucGxheWVyWSA9IHRoaXMudmggKiAwLjU2O1xuICAgIHRoaXMucGxheWVyVnggPSAxNDA7XG4gICAgdGhpcy5wbGF5ZXJWeSA9IDA7XG4gICAgdGhpcy5ncm91bmRlZCA9IHRydWU7XG4gICAgdGhpcy5sYXN0VHJhY2tFbmRYID0gMDtcbiAgICB0aGlzLmdlbmVyYXRlVHJhY2tzVXBUbygyNjAwKTtcbiAgfVxuXG4gIHB1YmxpYyBzdGFydFRyaWFsKGNoYWxsZW5nZUlkOiBDaGFsbGVuZ2VJZCwgZmFzdFR3aXRjaFBjdDogbnVtYmVyLCB1cGdyYWRlczogVXBncmFkZUxldmVscyk6IHZvaWQge1xuICAgIHRoaXMuY2xlYXJFbnRpdGllcygpO1xuICAgIHRoaXMuY2hhbGxlbmdlSWQgPSBjaGFsbGVuZ2VJZDtcbiAgICB0aGlzLmNoYWxsZW5nZSA9IENIQUxMRU5HRVNbY2hhbGxlbmdlSWRdO1xuICAgIHRoaXMudXBncmFkZXMgPSB7IC4uLnVwZ3JhZGVzIH07XG4gICAgdGhpcy5zdGF0cyA9IGNvbXB1dGVGaWJlclN0YXRzKGZhc3RUd2l0Y2hQY3QsIHRoaXMudXBncmFkZXMpO1xuICAgIHRoaXMuc2NyZWVuID0gJ3BsYXlpbmcnO1xuXG4gICAgdGhpcy5lbGFwc2VkID0gMDtcbiAgICB0aGlzLnJoeXRobVBoYXNlID0gMC4yNTtcbiAgICB0aGlzLnJvd1BoYXNlID0gMDtcbiAgICB0aGlzLnJvd0tpY2sgPSAwO1xuICAgIHRoaXMuY2FtZXJhWCA9IDA7XG4gICAgdGhpcy5wbGF5ZXJYID0gMTYwO1xuICAgIHRoaXMucGxheWVyWSA9IHRoaXMudmggKiAwLjU2O1xuICAgIHRoaXMucGxheWVyVnggPSBjaGFsbGVuZ2VJZCA9PT0gJ3ByZWNpc2lvbicgPyA5NSA6IDE1NSArIChmYXN0VHdpdGNoUGN0IC8gMTAwKSAqIDY1O1xuICAgIHRoaXMucGxheWVyVnkgPSAwO1xuICAgIHRoaXMuZ3JvdW5kZWQgPSB0cnVlO1xuXG4gICAgdGhpcy5hdHAgPSAxMDA7XG4gICAgdGhpcy5sYWN0YXRlID0gMDtcbiAgICB0aGlzLnNjb3JlID0gMDtcbiAgICB0aGlzLmxpdmVzID0gdGhpcy5jaGFsbGVuZ2UubWF4TGl2ZXM7XG4gICAgdGhpcy5jb21ibyA9IDA7XG4gICAgdGhpcy5wZXJmZWN0U3luY3MgPSAwO1xuICAgIHRoaXMucGVha0xhY3RhdGUgPSAwO1xuICAgIHRoaXMucHJlY2lzaW9uQ2xlYXJlZCA9IDA7XG4gICAgdGhpcy5wcmVjaXNpb25OZWVkbGUgPSAwLjU7XG5cbiAgICB0aGlzLmZsdXNoQ29vbGRvd24gPSAwO1xuICAgIHRoaXMubGFjdGF0ZVN1cmdlVGltZXIgPSB0aGlzLmNoYWxsZW5nZS5sYWN0YXRlU3VyZ2VJbnRlcnZhbCAqIDAuODU7XG4gICAgdGhpcy5sYWN0YXRlU3VyZ2VBY3RpdmUgPSBmYWxzZTtcbiAgICB0aGlzLmF0cERyb3BUaW1lciA9IHRoaXMuY2hhbGxlbmdlLmF0cERyb3BJbnRlcnZhbDtcbiAgICB0aGlzLmF0cERyb3BBY3RpdmUgPSBmYWxzZTtcbiAgICB0aGlzLmF0cERyb3BUYXBzTmVlZGVkID0gMDtcbiAgICB0aGlzLmh1cnRJbnZ1bG4gPSAwO1xuXG4gICAgLy8gU3RhcnRpbmcgc2FmZSBhY3RpbiB0cmFja1xuICAgIGNvbnN0IGJhc2VZID0gdGhpcy52aCAqIDAuNTg7XG4gICAgdGhpcy50cmFja3MucHVzaCh7XG4gICAgICB4OiA0MCxcbiAgICAgIHk6IGJhc2VZLFxuICAgICAgd2lkdGg6IDUyMCxcbiAgICAgIGJhc2VYOiA0MCxcbiAgICAgIHNsaWRlQW1wOiAwLFxuICAgICAgc2xpZGVTcGVlZDogMCxcbiAgICAgIHNsaWRlUGhhc2U6IDAsXG4gICAgfSk7XG4gICAgdGhpcy5sYXN0VHJhY2tFbmRYID0gNTYwO1xuICAgIHRoaXMuZ2VuZXJhdGVUcmFja3NVcFRvKDI4MDApO1xuXG4gICAgdGhpcy5jYj8ub25BbGVydChcbiAgICAgIGNoYWxsZW5nZUlkID09PSAncHJlY2lzaW9uJ1xuICAgICAgICA/ICdQUkVDSVNJT04gTU9ERTogUFVMTCBJTiBHUkVFTiBaT05FISdcbiAgICAgICAgOiBgJHt0aGlzLmNoYWxsZW5nZS5zaG9ydExhYmVsLnRvVXBwZXJDYXNlKCl9IFx1MjAxNCBTWU5DIENBXHUwMEIyXHUyMDdBIFBVTExTIWAsXG4gICAgICAnZ29vZCcsXG4gICAgICAyMjAwLFxuICAgICk7XG4gICAgdGhpcy5lbWl0SHVkKCk7XG4gIH1cblxuICBwdWJsaWMgc3RvcFRvVGl0bGUoKTogdm9pZCB7XG4gICAgdGhpcy5zY3JlZW4gPSAndGl0bGUnO1xuICAgIHRoaXMuc2V0dXBEZW1vVHJhY2soKTtcbiAgfVxuXG4gIHByaXZhdGUgZ2VuZXJhdGVUcmFja3NVcFRvKHRhcmdldFdvcmxkWDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgbWlkWSA9IHRoaXMudmggKiAwLjU4O1xuICAgIGNvbnN0IG1pblkgPSB0aGlzLnZoICogMC40MjtcbiAgICBjb25zdCBtYXhZID0gdGhpcy52aCAqIDAuNjc7XG5cbiAgICB3aGlsZSAodGhpcy5sYXN0VHJhY2tFbmRYIDwgdGFyZ2V0V29ybGRYKSB7XG4gICAgICBjb25zdCBnYXAgPSB0aGlzLmNoYWxsZW5nZUlkID09PSAncHJlY2lzaW9uJ1xuICAgICAgICA/IDU1ICsgTWF0aC5yYW5kb20oKSAqIDM1XG4gICAgICAgIDogdGhpcy5jaGFsbGVuZ2UuYmFzZVRyYWNrR2FwICogKDAuNzggKyBNYXRoLnJhbmRvbSgpICogMC40NSk7XG4gICAgICBjb25zdCB3aWR0aCA9IHRoaXMuY2hhbGxlbmdlSWQgPT09ICdwcmVjaXNpb24nXG4gICAgICAgID8gMjUwICsgTWF0aC5yYW5kb20oKSAqIDcwXG4gICAgICAgIDogdGhpcy5jaGFsbGVuZ2VJZCA9PT0gJ3NwcmludCdcbiAgICAgICAgICA/IDI0MCArIE1hdGgucmFuZG9tKCkgKiAxNDBcbiAgICAgICAgICA6IDI4MCArIE1hdGgucmFuZG9tKCkgKiAxNjA7XG5cbiAgICAgIGNvbnN0IHggPSB0aGlzLmxhc3RUcmFja0VuZFggKyBnYXA7XG4gICAgICBjb25zdCB5ID0gUGhhc2VyLk1hdGguQ2xhbXAoXG4gICAgICAgIG1pZFkgKyAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiAodGhpcy52aCAqIDAuMjIpLFxuICAgICAgICBtaW5ZLFxuICAgICAgICBtYXhZLFxuICAgICAgKTtcblxuICAgICAgY29uc3Qgc2xpZGluZyA9IHRoaXMuc2NyZWVuID09PSAncGxheWluZycgJiYgTWF0aC5yYW5kb20oKSA8IDAuNDI7XG4gICAgICBjb25zdCB0cmFjazogQWN0aW5UcmFjayA9IHtcbiAgICAgICAgeCxcbiAgICAgICAgeSxcbiAgICAgICAgd2lkdGgsXG4gICAgICAgIGJhc2VYOiB4LFxuICAgICAgICBzbGlkZUFtcDogc2xpZGluZyA/IDI0ICsgTWF0aC5yYW5kb20oKSAqIDI0IDogMCxcbiAgICAgICAgc2xpZGVTcGVlZDogc2xpZGluZyA/IDEuNCArIE1hdGgucmFuZG9tKCkgKiAxLjEgOiAwLFxuICAgICAgICBzbGlkZVBoYXNlOiBNYXRoLnJhbmRvbSgpICogTWF0aC5QSSAqIDIsXG4gICAgICAgIGlzUHJlY2lzaW9uTm9kZTogdGhpcy5jaGFsbGVuZ2VJZCA9PT0gJ3ByZWNpc2lvbicsXG4gICAgICAgIGNhbGlicmF0ZWQ6IGZhbHNlLFxuICAgICAgfTtcbiAgICAgIHRoaXMudHJhY2tzLnB1c2godHJhY2spO1xuXG4gICAgICAvLyBTcGF3biBnb2xkZW4gQVRQIG9yYiBhYm92ZSBnYXAgb3IgdHJhY2tcbiAgICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnICYmIE1hdGgucmFuZG9tKCkgPCAwLjcpIHtcbiAgICAgICAgY29uc3Qgb3JiWCA9IHggLSBnYXAgKiAwLjQ1ICsgTWF0aC5yYW5kb20oKSAqICh3aWR0aCAqIDAuNSk7XG4gICAgICAgIGNvbnN0IG9yYlkgPSB5IC0gNjIgLSBNYXRoLnJhbmRvbSgpICogMzY7XG4gICAgICAgIGNvbnN0IHNwID0gdGhpcy5hZGQuaW1hZ2Uob3JiWCAtIHRoaXMuY2FtZXJhWCwgb3JiWSwgJ2F0cF9vcmInKS5zZXREZXB0aCg1KS5zZXRTY2FsZSgwLjE5KTtcbiAgICAgICAgdGhpcy5vcmJzLnB1c2goe1xuICAgICAgICAgIHNwcml0ZTogc3AsXG4gICAgICAgICAgd29ybGRYOiBvcmJYLFxuICAgICAgICAgIHdvcmxkWTogb3JiWSxcbiAgICAgICAgICBiYXNlWTogb3JiWSxcbiAgICAgICAgICBwaGFzZTogTWF0aC5yYW5kb20oKSAqIE1hdGguUEkgKiAyLFxuICAgICAgICAgIGNvbGxlY3RlZDogZmFsc2UsXG4gICAgICAgIH0pO1xuICAgICAgfVxuXG4gICAgICB0aGlzLmxhc3RUcmFja0VuZFggPSB4ICsgd2lkdGg7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBzcGF3bkxhY3RhdGVTdXJnZSgpOiB2b2lkIHtcbiAgICB0aGlzLmxhY3RhdGVTdXJnZUFjdGl2ZSA9IHRydWU7XG4gICAgZ2FtZUF1ZGlvLnBsYXlMYWN0YXRlV2FybigpO1xuICAgIHRoaXMuY2I/Lm9uQWxlcnQoJ0xBQ1RJQyBBQ0lEIFNVUkdFISBGTFVTSCBMQUNUQVRFIFtFXScsICdsYWN0YXRlJywgMjYwMCk7XG5cbiAgICBjb25zdCBjb3VudCA9IHRoaXMuY2hhbGxlbmdlSWQgPT09ICdtYXJhdGhvbicgPyAzIDogMjtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IGNvdW50OyBpKyspIHtcbiAgICAgIGNvbnN0IHd4ID0gdGhpcy5wbGF5ZXJYICsgNDQwICsgaSAqIDIxMCArIE1hdGgucmFuZG9tKCkgKiA2MDtcbiAgICAgIGNvbnN0IHd5ID0gdGhpcy52aCAqICgwLjQ0ICsgTWF0aC5yYW5kb20oKSAqIDAuMik7XG4gICAgICBjb25zdCBzcCA9IHRoaXMuYWRkLmltYWdlKHd4IC0gdGhpcy5jYW1lcmFYLCB3eSwgJ2xhY3RpY19jbG91ZCcpLnNldERlcHRoKDUpLnNldFNjYWxlKDAuMjQpO1xuICAgICAgdGhpcy5wb2NrZXRzLnB1c2goe1xuICAgICAgICBzcHJpdGU6IHNwLFxuICAgICAgICB3b3JsZFg6IHd4LFxuICAgICAgICB3b3JsZFk6IHd5LFxuICAgICAgICB2eDogLTI4IC0gTWF0aC5yYW5kb20oKSAqIDI0LFxuICAgICAgICBwaGFzZTogTWF0aC5yYW5kb20oKSAqIE1hdGguUEkgKiAyLFxuICAgICAgICBjbGVhcmVkOiBmYWxzZSxcbiAgICAgIH0pO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgdHJpZ2dlckF0cERyb3BFdmVudCgpOiB2b2lkIHtcbiAgICB0aGlzLmF0cERyb3BBY3RpdmUgPSB0cnVlO1xuICAgIHRoaXMuYXRwRHJvcFRhcHNOZWVkZWQgPSAyO1xuICAgIGdhbWVBdWRpby5wbGF5QXRwRHJvcCgpO1xuICAgIHRoaXMuY2I/Lm9uQWxlcnQoJ1NVRERFTiBBVFAgRFJPUCEgVEFQIEFUUCBCT09TVCBbUV0hJywgJ2F0cCcsIDI4MDApO1xuICB9XG5cbiAgcHVibGljIHRyaWdnZXJDYWxjaXVtUHVsbCgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuICAgIGdhbWVBdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuXG4gICAgaWYgKHRoaXMuYXRwIDwgNCkge1xuICAgICAgdGhpcy5zcGF3bkZsb2F0ZXIoJ0xPVyBBVFAhJywgdGhpcy53YWxrZXIueCwgdGhpcy53YWxrZXIueSAtIDQ4LCAnI2ZmNmI0YScpO1xuICAgICAgZ2FtZUF1ZGlvLnBsYXlBdHBEcm9wKCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgLy8gVHJpZ2dlciBteW9zaW4gcm93aW5nIGtpY2sgJiBjYWxjaXVtIHB1bHNlIHJpbmdcbiAgICB0aGlzLnJvd0tpY2sgPSAxLjA7XG4gICAgdGhpcy5yaW5ncy5wdXNoKHtcbiAgICAgIHg6IHRoaXMud2Fsa2VyLngsXG4gICAgICB5OiB0aGlzLndhbGtlci55IC0gMTQsXG4gICAgICByYWRpdXM6IDE0LFxuICAgICAgbWF4UmFkaXVzOiAxMTUsXG4gICAgICBjb2xvcjogMHgzOGUwZmYsXG4gICAgICBhbHBoYTogMC45NSxcbiAgICB9KTtcblxuICAgIC8vIFByZWNpc2lvbiBXYXRjaG1ha2luZyBNb2RlXG4gICAgaWYgKHRoaXMuY2hhbGxlbmdlSWQgPT09ICdwcmVjaXNpb24nKSB7XG4gICAgICBjb25zdCBoYWxmWm9uZSA9IE1hdGgubWluKDAuMjYsIDAuMDk1ICsgKHRoaXMuc3RhdHMuc2xvd1R3aXRjaFBjdCAvIDEwMCkgKiAwLjA5NSArIHRoaXMudXBncmFkZXMuY2FsY2l1bUNoYW5uZWwgKiAwLjAxOCk7XG4gICAgICBjb25zdCBkaXN0RnJvbUNlbnRlciA9IE1hdGguYWJzKHRoaXMucHJlY2lzaW9uTmVlZGxlIC0gMC41KTtcbiAgICAgIGNvbnN0IG92ZXJQdWxsUGVuYWx0eSA9IHRoaXMuc3RhdHMuZmFzdFR3aXRjaFBjdCA+IDcwID8gMC4wMzUgOiAwO1xuXG4gICAgICBpZiAoZGlzdEZyb21DZW50ZXIgPD0gaGFsZlpvbmUgLSBvdmVyUHVsbFBlbmFsdHkpIHtcbiAgICAgICAgLy8gQ2FsaWJyYXRlZCBtaWNyby1jb250cmFjdGlvbiFcbiAgICAgICAgdGhpcy5wcmVjaXNpb25DbGVhcmVkICs9IDE7XG4gICAgICAgIHRoaXMucGVyZmVjdFN5bmNzICs9IDE7XG4gICAgICAgIHRoaXMuY29tYm8gKz0gMTtcbiAgICAgICAgY29uc3QgcHRzID0gMTEwICsgdGhpcy5jb21ibyAqIDE1O1xuICAgICAgICB0aGlzLnNjb3JlICs9IHB0cztcbiAgICAgICAgdGhpcy5hdHAgPSBNYXRoLm1heCgwLCB0aGlzLmF0cCAtIHRoaXMuc3RhdHMuYXRwQ29zdFBlclB1bGwgKiAwLjY1KTtcbiAgICAgICAgdGhpcy5sYWN0YXRlID0gTWF0aC5taW4oMTAwLCB0aGlzLmxhY3RhdGUgKyB0aGlzLnN0YXRzLmxhY3RhdGVQZXJQdWxsICogMC41NSk7XG5cbiAgICAgICAgLy8gU21vb3RoIGNhbGlicmF0ZWQgaG9wIGZvcndhcmRcbiAgICAgICAgdGhpcy5wbGF5ZXJWeCA9IDIzNTtcbiAgICAgICAgdGhpcy5wbGF5ZXJWeSA9IC0zNDU7XG4gICAgICAgIHRoaXMuZ3JvdW5kZWQgPSBmYWxzZTtcblxuICAgICAgICBnYW1lQXVkaW8ucGxheVBlcmZlY3RSYXRjaGV0KCk7XG4gICAgICAgIHRoaXMuc3Bhd25GbG9hdGVyKGBDQUxJQlJBVEVEISAke3RoaXMucHJlY2lzaW9uQ2xlYXJlZH0vJHt0aGlzLmNoYWxsZW5nZS50YXJnZXRWYWx1ZX1gLCB0aGlzLndhbGtlci54LCB0aGlzLndhbGtlci55IC0gNTQsICcjMmVlNmI4Jyk7XG5cbiAgICAgICAgaWYgKHRoaXMucHJlY2lzaW9uQ2xlYXJlZCA+PSB0aGlzLmNoYWxsZW5nZS50YXJnZXRWYWx1ZSkge1xuICAgICAgICAgIHRoaXMuZmluaXNoVHJpYWwodHJ1ZSwgJ0FsbCAxMCBwcmVjaXNpb24gZXNjYXBlbWVudCBnZWFycyBjYWxpYnJhdGVkIHdpdGggbWljcm9zY29waWMgYWNjdXJhY3khJyk7XG4gICAgICAgIH1cbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIC8vIE92ZXItcHVsbCAvIG1pc3MtY2FsaWJyYXRlZCFcbiAgICAgICAgdGhpcy5jb21ibyA9IDA7XG4gICAgICAgIHRoaXMubGl2ZXMgLT0gMTtcbiAgICAgICAgdGhpcy5hdHAgPSBNYXRoLm1heCgwLCB0aGlzLmF0cCAtIHRoaXMuc3RhdHMuYXRwQ29zdFBlclB1bGwgKiAxLjE1KTtcbiAgICAgICAgdGhpcy5sYWN0YXRlID0gTWF0aC5taW4oMTAwLCB0aGlzLmxhY3RhdGUgKyB0aGlzLnN0YXRzLmxhY3RhdGVQZXJQdWxsICogMS41KTtcbiAgICAgICAgdGhpcy5jYW1lcmFzLm1haW4uc2hha2UoMTQwLCAwLjAwNik7XG4gICAgICAgIGdhbWVBdWRpby5wbGF5RmFpbCgpO1xuICAgICAgICB0aGlzLnNwYXduRmxvYXRlcignT1ZFUi1QVUxMIScsIHRoaXMud2Fsa2VyLngsIHRoaXMud2Fsa2VyLnkgLSA1NCwgJyNmZjZiNGEnKTtcblxuICAgICAgICBpZiAodGhpcy5saXZlcyA8PSAwKSB7XG4gICAgICAgICAgdGhpcy5maW5pc2hUcmlhbChmYWxzZSwgJ1dhdGNoIGVzY2FwZW1lbnQgcmF0dGxlZCEgVHJ5IGEgaGlnaGVyIFNsb3ctVHdpdGNoIG1peCBmb3Igc3RlYWRpZXIgcHJlY2lzaW9uLicpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgICB0aGlzLmVtaXRIdWQoKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICAvLyBNYXJhdGhvbiAmIDEwMG0gU3ByaW50IE1vZGU6IENoZWNrIHJoeXRobSBzeW5jIHdpbmRvd1xuICAgIGNvbnN0IHBoYXNlRGlzdCA9IE1hdGgubWluKHRoaXMucmh5dGhtUGhhc2UsIDEgLSB0aGlzLnJoeXRobVBoYXNlKTtcbiAgICBjb25zdCBpc1BlcmZlY3QgPSBwaGFzZURpc3QgPD0gdGhpcy5zdGF0cy5zeW5jV2luZG93SGFsZjtcbiAgICBjb25zdCBmYXRpZ3VlRmFjdG9yID0gMSAtICh0aGlzLmxhY3RhdGUgLyAxMDApICogMC4zMjtcblxuICAgIGlmIChpc1BlcmZlY3QpIHtcbiAgICAgIHRoaXMuY29tYm8gKz0gMTtcbiAgICAgIHRoaXMucGVyZmVjdFN5bmNzICs9IDE7XG4gICAgICB0aGlzLmF0cCA9IE1hdGgubWF4KDAsIHRoaXMuYXRwIC0gdGhpcy5zdGF0cy5hdHBDb3N0UGVyUHVsbCAqIDAuNjgpO1xuICAgICAgdGhpcy5sYWN0YXRlID0gTWF0aC5taW4oMTAwLCB0aGlzLmxhY3RhdGUgKyB0aGlzLnN0YXRzLmxhY3RhdGVQZXJQdWxsICogMC43Mik7XG5cbiAgICAgIGNvbnN0IGJvb3N0WCA9IHRoaXMuc3RhdHMubGF1bmNoRm9yY2VYICogMS4yNCAqIGZhdGlndWVGYWN0b3I7XG4gICAgICBjb25zdCBib29zdFkgPSB0aGlzLnN0YXRzLmxhdW5jaEZvcmNlWSAqIDEuMDYgKiBmYXRpZ3VlRmFjdG9yO1xuICAgICAgdGhpcy5wbGF5ZXJWeCA9IE1hdGgubWF4KHRoaXMucGxheWVyVnggKiAwLjU1ICsgYm9vc3RYICogMC43NSwgYm9vc3RYKTtcbiAgICAgIHRoaXMucGxheWVyVnkgPSAtYm9vc3RZO1xuICAgICAgdGhpcy5ncm91bmRlZCA9IGZhbHNlO1xuXG4gICAgICBjb25zdCBwdHMgPSA3NSArIHRoaXMuY29tYm8gKiAxMjtcbiAgICAgIHRoaXMuc2NvcmUgKz0gcHRzO1xuICAgICAgZ2FtZUF1ZGlvLnBsYXlQZXJmZWN0UmF0Y2hldCgpO1xuICAgICAgdGhpcy5zcGF3bkZsb2F0ZXIoYFBFUkZFQ1QgUkFUQ0hFVCArJHtwdHN9YCwgdGhpcy53YWxrZXIueCwgdGhpcy53YWxrZXIueSAtIDU2LCAnI2ZmYmUzZCcpO1xuICAgICAgdGhpcy5yaW5ncy5wdXNoKHtcbiAgICAgICAgeDogdGhpcy53YWxrZXIueCxcbiAgICAgICAgeTogdGhpcy53YWxrZXIueSAtIDE0LFxuICAgICAgICByYWRpdXM6IDE4LFxuICAgICAgICBtYXhSYWRpdXM6IDE1NSxcbiAgICAgICAgY29sb3I6IDB4ZmZiZTNkLFxuICAgICAgICBhbHBoYTogMC45LFxuICAgICAgfSk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuY29tYm8gPSAwO1xuICAgICAgdGhpcy5hdHAgPSBNYXRoLm1heCgwLCB0aGlzLmF0cCAtIHRoaXMuc3RhdHMuYXRwQ29zdFBlclB1bGwpO1xuICAgICAgdGhpcy5sYWN0YXRlID0gTWF0aC5taW4oMTAwLCB0aGlzLmxhY3RhdGUgKyB0aGlzLnN0YXRzLmxhY3RhdGVQZXJQdWxsICogMS4xNSk7XG5cbiAgICAgIGNvbnN0IGJvb3N0WCA9IHRoaXMuc3RhdHMubGF1bmNoRm9yY2VYICogMC44OCAqIGZhdGlndWVGYWN0b3I7XG4gICAgICBjb25zdCBib29zdFkgPSB0aGlzLnN0YXRzLmxhdW5jaEZvcmNlWSAqIDAuOTIgKiBmYXRpZ3VlRmFjdG9yO1xuICAgICAgdGhpcy5wbGF5ZXJWeCA9IE1hdGgubWF4KHRoaXMucGxheWVyVnggKiAwLjUgKyBib29zdFggKiAwLjY1LCBib29zdFggKiAwLjg1KTtcbiAgICAgIHRoaXMucGxheWVyVnkgPSAtYm9vc3RZO1xuICAgICAgdGhpcy5ncm91bmRlZCA9IGZhbHNlO1xuXG4gICAgICB0aGlzLnNjb3JlICs9IDIwO1xuICAgICAgZ2FtZUF1ZGlvLnBsYXlDYWxjaXVtKCk7XG4gICAgICB0aGlzLnNwYXduRmxvYXRlcignQ0FcdTAwQjJcdTIwN0EgUFVMTCcsIHRoaXMud2Fsa2VyLngsIHRoaXMud2Fsa2VyLnkgLSA1MCwgJyMzOGUwZmYnKTtcbiAgICB9XG5cbiAgICAvLyBTcXVhc2ggJiBzdHJldGNoIGltcHVsc2UganVpY2VcbiAgICB0aGlzLnR3ZWVucy5raWxsVHdlZW5zT2YodGhpcy53YWxrZXIpO1xuICAgIGNvbnN0IGJhc2VTY2FsZSA9IFBoYXNlci5NYXRoLkNsYW1wKHRoaXMudmggLyA3MjAsIDAuNjgsIDEuMSkgKiAwLjM0O1xuICAgIHRoaXMud2Fsa2VyLnNldFNjYWxlKGJhc2VTY2FsZSAqIDEuMjIsIGJhc2VTY2FsZSAqIDAuODQpO1xuICAgIHRoaXMudHdlZW5zLmFkZCh7XG4gICAgICB0YXJnZXRzOiB0aGlzLndhbGtlcixcbiAgICAgIHNjYWxlWDogYmFzZVNjYWxlLFxuICAgICAgc2NhbGVZOiBiYXNlU2NhbGUsXG4gICAgICBkdXJhdGlvbjogMTgwLFxuICAgICAgZWFzZTogJ0JhY2suZWFzZU91dCcsXG4gICAgfSk7XG5cbiAgICB0aGlzLmVtaXRIdWQoKTtcbiAgfVxuXG4gIHB1YmxpYyB0cmlnZ2VyQ2FwaWxsYXJ5Rmx1c2goKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcbiAgICBnYW1lQXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICBpZiAodGhpcy5mbHVzaENvb2xkb3duID4gMC4wNSkge1xuICAgICAgdGhpcy5zcGF3bkZsb2F0ZXIoJ0ZMVVNIIENPT0xJTkcuLi4nLCB0aGlzLndhbGtlci54LCB0aGlzLndhbGtlci55IC0gNDYsICcjOWZiNGQ0Jyk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgdGhpcy5mbHVzaENvb2xkb3duID0gdGhpcy5zdGF0cy5mbHVzaENvb2xkb3duU2VjO1xuICAgIGNvbnN0IGRyb3AgPSAzMiArIHRoaXMudXBncmFkZXMuY2FwaWxsYXJ5TmV0d29yayAqIDU7XG4gICAgdGhpcy5sYWN0YXRlID0gTWF0aC5tYXgoMCwgdGhpcy5sYWN0YXRlIC0gZHJvcCk7XG5cbiAgICBsZXQgY2xlYXJlZENvdW50ID0gMDtcbiAgICBmb3IgKGNvbnN0IHAgb2YgdGhpcy5wb2NrZXRzKSB7XG4gICAgICBpZiAoIXAuY2xlYXJlZCAmJiBNYXRoLmFicyhwLndvcmxkWCAtIHRoaXMucGxheWVyWCkgPCA1MjApIHtcbiAgICAgICAgcC5jbGVhcmVkID0gdHJ1ZTtcbiAgICAgICAgcC5zcHJpdGUuc2V0VmlzaWJsZShmYWxzZSk7XG4gICAgICAgIGNsZWFyZWRDb3VudCArPSAxO1xuICAgICAgICB0aGlzLnJpbmdzLnB1c2goe1xuICAgICAgICAgIHg6IHAud29ybGRYIC0gdGhpcy5jYW1lcmFYLFxuICAgICAgICAgIHk6IHAud29ybGRZLFxuICAgICAgICAgIHJhZGl1czogMTAsXG4gICAgICAgICAgbWF4UmFkaXVzOiA5NSxcbiAgICAgICAgICBjb2xvcjogMHgyZWU2YjgsXG4gICAgICAgICAgYWxwaGE6IDAuOSxcbiAgICAgICAgfSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgaWYgKGNsZWFyZWRDb3VudCA+IDAgfHwgdGhpcy5wb2NrZXRzLmV2ZXJ5KChwKSA9PiBwLmNsZWFyZWQpKSB7XG4gICAgICB0aGlzLmxhY3RhdGVTdXJnZUFjdGl2ZSA9IGZhbHNlO1xuICAgIH1cblxuICAgIHRoaXMuc2NvcmUgKz0gNDAgKyBjbGVhcmVkQ291bnQgKiAzNTtcbiAgICBnYW1lQXVkaW8ucGxheUxhY3RhdGVDbGVhcigpO1xuICAgIHRoaXMucmluZ3MucHVzaCh7XG4gICAgICB4OiB0aGlzLndhbGtlci54LFxuICAgICAgeTogdGhpcy53YWxrZXIueSAtIDEyLFxuICAgICAgcmFkaXVzOiAyMCxcbiAgICAgIG1heFJhZGl1czogMjYwLFxuICAgICAgY29sb3I6IDB4MmVlNmI4LFxuICAgICAgYWxwaGE6IDAuODUsXG4gICAgfSk7XG4gICAgdGhpcy5zcGF3bkZsb2F0ZXIoXG4gICAgICBjbGVhcmVkQ291bnQgPiAwID8gYENBUElMTEFSWSBGTFVTSCEgLSR7Y2xlYXJlZENvdW50fSBQT0NLRVRTYCA6ICdDQVBJTExBUlkgRkxVU0ghJyxcbiAgICAgIHRoaXMud2Fsa2VyLngsXG4gICAgICB0aGlzLndhbGtlci55IC0gNjAsXG4gICAgICAnIzJlZTZiOCcsXG4gICAgKTtcbiAgICB0aGlzLmVtaXRIdWQoKTtcbiAgfVxuXG4gIHB1YmxpYyB0cmlnZ2VyQXRwU3RhYmlsaXplKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG4gICAgZ2FtZUF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG5cbiAgICBpZiAodGhpcy5hdHBEcm9wQWN0aXZlKSB7XG4gICAgICBjb25zdCBnYWluID0gMTggKyB0aGlzLnVwZ3JhZGVzLmF0cEJvb3N0ZXIgKiA0O1xuICAgICAgdGhpcy5hdHAgPSBNYXRoLm1pbigxMDAsIHRoaXMuYXRwICsgZ2Fpbik7XG4gICAgICB0aGlzLmF0cERyb3BUYXBzTmVlZGVkIC09IDE7XG4gICAgICBnYW1lQXVkaW8ucGxheUF0cCgpO1xuICAgICAgdGhpcy5yaW5ncy5wdXNoKHtcbiAgICAgICAgeDogdGhpcy53YWxrZXIueCxcbiAgICAgICAgeTogdGhpcy53YWxrZXIueSAtIDEyLFxuICAgICAgICByYWRpdXM6IDE0LFxuICAgICAgICBtYXhSYWRpdXM6IDEyMCxcbiAgICAgICAgY29sb3I6IDB4ZmZiZTNkLFxuICAgICAgICBhbHBoYTogMC45LFxuICAgICAgfSk7XG5cbiAgICAgIGlmICh0aGlzLmF0cERyb3BUYXBzTmVlZGVkIDw9IDApIHtcbiAgICAgICAgdGhpcy5hdHBEcm9wQWN0aXZlID0gZmFsc2U7XG4gICAgICAgIHRoaXMuc2NvcmUgKz0gOTA7XG4gICAgICAgIHRoaXMuY2I/Lm9uQWxlcnQoJ0FUUCBQSE9TUEhPUllMQVRJT04gU1RBQklMSVpFRCEnLCAnZ29vZCcsIDE2MDApO1xuICAgICAgICB0aGlzLnNwYXduRmxvYXRlcignQVRQIFNUQUJJTElaRUQgKzkwJywgdGhpcy53YWxrZXIueCwgdGhpcy53YWxrZXIueSAtIDYwLCAnI2ZmYmUzZCcpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy5zcGF3bkZsb2F0ZXIoJ0FUUCBCT09TVCEgVEFQIEFHQUlOIScsIHRoaXMud2Fsa2VyLngsIHRoaXMud2Fsa2VyLnkgLSA1NCwgJyNmZmJlM2QnKTtcbiAgICAgIH1cbiAgICB9IGVsc2Uge1xuICAgICAgLy8gTWFudWFsIHNtYWxsIGVtZXJnZW5jeSBBRFAtPkFUUCBidXJzdCBhdCBzbGlnaHQgbGFjdGF0ZSBjb3N0XG4gICAgICB0aGlzLmF0cCA9IE1hdGgubWluKDEwMCwgdGhpcy5hdHAgKyAxMCArIHRoaXMudXBncmFkZXMuYXRwQm9vc3RlciAqIDIpO1xuICAgICAgdGhpcy5sYWN0YXRlID0gTWF0aC5taW4oMTAwLCB0aGlzLmxhY3RhdGUgKyA1KTtcbiAgICAgIGdhbWVBdWRpby5wbGF5QXRwKCk7XG4gICAgICB0aGlzLnNwYXduRmxvYXRlcignK0FUUCBTVVJHRScsIHRoaXMud2Fsa2VyLngsIHRoaXMud2Fsa2VyLnkgLSA1MCwgJyNmZmJlM2QnKTtcbiAgICB9XG4gICAgdGhpcy5lbWl0SHVkKCk7XG4gIH1cblxuICBwcml2YXRlIHNwYXduRmxvYXRlcihtc2c6IHN0cmluZywgeDogbnVtYmVyLCB5OiBudW1iZXIsIGNvbG9yOiBzdHJpbmcpOiB2b2lkIHtcbiAgICBjb25zdCB0eHQgPSB0aGlzLmFkZC50ZXh0KHgsIHkgLSAyMiwgbXNnLCB7XG4gICAgICBmb250RmFtaWx5OiAnXCJDaGFrcmEgUGV0Y2hcIiwgc2Fucy1zZXJpZicsXG4gICAgICBmb250U2l6ZTogJzE4cHgnLFxuICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICBjb2xvcixcbiAgICAgIHN0cm9rZTogJyMwODBiMTgnLFxuICAgICAgc3Ryb2tlVGhpY2tuZXNzOiA0LFxuICAgIH0pLnNldE9yaWdpbigwLjUpLnNldERlcHRoKDEyKTtcblxuICAgIHRoaXMuZmxvYXRlcnMucHVzaCh7IHRleHQ6IHR4dCwgdnk6IC01MiwgbGlmZTogMC44NSwgbWF4TGlmZTogMC44NSB9KTtcbiAgfVxuXG4gIHByaXZhdGUgZmluaXNoVHJpYWwodmljdG9yeTogYm9vbGVhbiwgcmVhc29uOiBzdHJpbmcpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuICAgIHRoaXMuc2NyZWVuID0gJ2dhbWVvdmVyJztcblxuICAgIGlmICh2aWN0b3J5KSB7XG4gICAgICBnYW1lQXVkaW8ucGxheVdpbigpO1xuICAgICAgdGhpcy5zY29yZSArPSAzNTAgKyBNYXRoLnJvdW5kKHRoaXMuYXRwICogMik7XG4gICAgfSBlbHNlIHtcbiAgICAgIGdhbWVBdWRpby5wbGF5RmFpbCgpO1xuICAgIH1cblxuICAgIGNvbnN0IHByb2dyZXNzUGN0ID0gdGhpcy5nZXRQcm9ncmVzc1BjdCgpO1xuICAgIGNvbnN0IGVhcm5lZEJpb1BvaW50cyA9IE1hdGgubWF4KFxuICAgICAgMTUsXG4gICAgICBNYXRoLnJvdW5kKHRoaXMuc2NvcmUgKiAwLjA4ICsgdGhpcy5wZXJmZWN0U3luY3MgKiA0ICsgKHZpY3RvcnkgPyA0NSA6IDApKSxcbiAgICApO1xuXG4gICAgY29uc3Qgc3VtbWFyeTogUnVuU3VtbWFyeSA9IHtcbiAgICAgIGNoYWxsZW5nZUlkOiB0aGlzLmNoYWxsZW5nZUlkLFxuICAgICAgdmljdG9yeSxcbiAgICAgIHJlYXNvbixcbiAgICAgIHByb2dyZXNzVGV4dDogdGhpcy5nZXRQcm9ncmVzc1RleHQoKSxcbiAgICAgIHByb2dyZXNzUGN0LFxuICAgICAgcGVyZmVjdFN5bmNzOiB0aGlzLnBlcmZlY3RTeW5jcyxcbiAgICAgIHBlYWtMYWN0YXRlOiB0aGlzLnBlYWtMYWN0YXRlLFxuICAgICAgZWFybmVkQmlvUG9pbnRzLFxuICAgICAgc2NvcmU6IE1hdGgucm91bmQodGhpcy5zY29yZSksXG4gICAgfTtcblxuICAgIHRoaXMuY2I/Lm9uVHJpYWxDb21wbGV0ZShzdW1tYXJ5KTtcbiAgfVxuXG4gIHB1YmxpYyBnZXRQcm9ncmVzc1BjdCgpOiBudW1iZXIge1xuICAgIGlmICh0aGlzLmNoYWxsZW5nZUlkID09PSAncHJlY2lzaW9uJykge1xuICAgICAgcmV0dXJuIE1hdGgubWluKDEwMCwgKHRoaXMucHJlY2lzaW9uQ2xlYXJlZCAvIHRoaXMuY2hhbGxlbmdlLnRhcmdldFZhbHVlKSAqIDEwMCk7XG4gICAgfVxuICAgIHJldHVybiBNYXRoLm1pbigxMDAsIChNYXRoLm1heCgwLCB0aGlzLnBsYXllclggLSAxNjApIC8gdGhpcy5jaGFsbGVuZ2Uud29ybGREaXN0YW5jZUdvYWwpICogMTAwKTtcbiAgfVxuXG4gIHByaXZhdGUgZ2V0UHJvZ3Jlc3NUZXh0KCk6IHN0cmluZyB7XG4gICAgaWYgKHRoaXMuY2hhbGxlbmdlSWQgPT09ICdwcmVjaXNpb24nKSB7XG4gICAgICByZXR1cm4gYCR7dGhpcy5wcmVjaXNpb25DbGVhcmVkfSAvICR7dGhpcy5jaGFsbGVuZ2UudGFyZ2V0VmFsdWV9IGdlYXJzYDtcbiAgICB9XG4gICAgY29uc3QgcmF0aW8gPSB0aGlzLmdldFByb2dyZXNzUGN0KCkgLyAxMDA7XG4gICAgY29uc3QgdmFsID0gcmF0aW8gKiB0aGlzLmNoYWxsZW5nZS50YXJnZXRWYWx1ZTtcbiAgICBpZiAodGhpcy5jaGFsbGVuZ2VJZCA9PT0gJ21hcmF0aG9uJykge1xuICAgICAgcmV0dXJuIGAke3ZhbC50b0ZpeGVkKDEpfSAvIDQyLjAga21gO1xuICAgIH1cbiAgICByZXR1cm4gYCR7TWF0aC5yb3VuZCh2YWwpfSAvIDEwMCBtYDtcbiAgfVxuXG4gIHByaXZhdGUgZW1pdEh1ZCgpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMuY2IpIHJldHVybjtcbiAgICB0aGlzLmNiLm9uSHVkVXBkYXRlKHtcbiAgICAgIGF0cDogdGhpcy5hdHAsXG4gICAgICBsYWN0YXRlOiB0aGlzLmxhY3RhdGUsXG4gICAgICBwcm9ncmVzc1BjdDogdGhpcy5nZXRQcm9ncmVzc1BjdCgpLFxuICAgICAgcHJvZ3Jlc3NUZXh0OiB0aGlzLmdldFByb2dyZXNzVGV4dCgpLFxuICAgICAgcHJvZ3Jlc3NMYWJlbDogdGhpcy5jaGFsbGVuZ2Uuc2hvcnRMYWJlbCxcbiAgICAgIGZhc3RUd2l0Y2hQY3Q6IHRoaXMuc3RhdHMuZmFzdFR3aXRjaFBjdCxcbiAgICAgIGNvbWJvOiB0aGlzLmNvbWJvLFxuICAgICAgc2NvcmU6IHRoaXMuc2NvcmUsXG4gICAgICBmbHVzaENvb2xkb3duUGN0OiB0aGlzLmZsdXNoQ29vbGRvd24gPiAwID8gdGhpcy5mbHVzaENvb2xkb3duIC8gdGhpcy5zdGF0cy5mbHVzaENvb2xkb3duU2VjIDogMCxcbiAgICAgIGF0cERyb3BBY3RpdmU6IHRoaXMuYXRwRHJvcEFjdGl2ZSxcbiAgICAgIGxhY3RhdGVTdXJnZUFjdGl2ZTogdGhpcy5sYWN0YXRlU3VyZ2VBY3RpdmUsXG4gICAgICBsaXZlczogdGhpcy5saXZlcyxcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgcG9sbEdhbWVwYWQoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgIW5hdmlnYXRvci5nZXRHYW1lcGFkcykgcmV0dXJuO1xuICAgIGNvbnN0IHBhZHMgPSBuYXZpZ2F0b3IuZ2V0R2FtZXBhZHMoKTtcbiAgICBjb25zdCBwYWQgPSBwYWRzPy5bMF07XG4gICAgaWYgKCFwYWQpIHJldHVybjtcblxuICAgIGNvbnN0IGJ0bkEgPSBCb29sZWFuKHBhZC5idXR0b25zWzBdPy5wcmVzc2VkKTtcbiAgICBjb25zdCBidG5YID0gQm9vbGVhbihwYWQuYnV0dG9uc1syXT8ucHJlc3NlZCB8fCBwYWQuYnV0dG9uc1s1XT8ucHJlc3NlZCk7XG4gICAgY29uc3QgYnRuWSA9IEJvb2xlYW4ocGFkLmJ1dHRvbnNbM10/LnByZXNzZWQgfHwgcGFkLmJ1dHRvbnNbNF0/LnByZXNzZWQpO1xuXG4gICAgaWYgKGJ0bkEgJiYgIXRoaXMucHJldlBhZEEpIHRoaXMudHJpZ2dlckNhbGNpdW1QdWxsKCk7XG4gICAgaWYgKGJ0blggJiYgIXRoaXMucHJldlBhZFgpIHRoaXMudHJpZ2dlckNhcGlsbGFyeUZsdXNoKCk7XG4gICAgaWYgKGJ0blkgJiYgIXRoaXMucHJldlBhZFkpIHRoaXMudHJpZ2dlckF0cFN0YWJpbGl6ZSgpO1xuXG4gICAgdGhpcy5wcmV2UGFkQSA9IGJ0bkE7XG4gICAgdGhpcy5wcmV2UGFkWCA9IGJ0blg7XG4gICAgdGhpcy5wcmV2UGFkWSA9IGJ0blk7XG4gIH1cblxuICBwdWJsaWMgc3RlcFNpbShkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5lbGFwc2VkICs9IGR0O1xuICAgIHRoaXMucm93UGhhc2UgPSAodGhpcy5yb3dQaGFzZSArIGR0ICogKDEuOCArIHRoaXMucm93S2ljayAqIDMuMikpICUgMTtcbiAgICB0aGlzLnJvd0tpY2sgPSBNYXRoLm1heCgwLCB0aGlzLnJvd0tpY2sgLSBkdCAqIDIuNik7XG5cbiAgICAvLyBVcGRhdGUgc2xpZGluZyBhY3RpbiB0cmFja3NcbiAgICBmb3IgKGNvbnN0IHRyIG9mIHRoaXMudHJhY2tzKSB7XG4gICAgICBpZiAodHIuc2xpZGVBbXAgPiAwKSB7XG4gICAgICAgIHRyLnggPSB0ci5iYXNlWCArIE1hdGguc2luKHRoaXMuZWxhcHNlZCAqIHRyLnNsaWRlU3BlZWQgKyB0ci5zbGlkZVBoYXNlKSAqIHRyLnNsaWRlQW1wO1xuICAgICAgfVxuICAgIH1cblxuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSB7XG4gICAgICAvLyBBbWJpZW50IGxpdmUgYW5pbWF0ZWQgc2FyY29tZXJlIHdvcmxkIGJlaGluZCBUaXRsZSAvIFVwZ3JhZGUgTGFiXG4gICAgICB0aGlzLmNhbWVyYVggKz0gNzIgKiBkdDtcbiAgICAgIHRoaXMucGxheWVyWCA9IHRoaXMuY2FtZXJhWCArIHRoaXMudncgKiAwLjI4O1xuICAgICAgdGhpcy5wbGF5ZXJZID0gdGhpcy52aCAqIDAuNTYgKyBNYXRoLnNpbih0aGlzLmVsYXBzZWQgKiAyLjQpICogMTQ7XG4gICAgICB0aGlzLmRlbW9UaW1lciArPSBkdDtcbiAgICAgIGlmICh0aGlzLmRlbW9UaW1lciA+PSAxLjM1KSB7XG4gICAgICAgIHRoaXMuZGVtb1RpbWVyID0gMDtcbiAgICAgICAgdGhpcy5yb3dLaWNrID0gMC44NTtcbiAgICAgICAgdGhpcy5yaW5ncy5wdXNoKHtcbiAgICAgICAgICB4OiB0aGlzLnZ3ICogMC4yOCxcbiAgICAgICAgICB5OiB0aGlzLnBsYXllclkgLSAxMixcbiAgICAgICAgICByYWRpdXM6IDEyLFxuICAgICAgICAgIG1heFJhZGl1czogOTYsXG4gICAgICAgICAgY29sb3I6IDB4MzhlMGZmLFxuICAgICAgICAgIGFscGhhOiAwLjY1LFxuICAgICAgICB9KTtcbiAgICAgIH1cbiAgICAgIHRoaXMuZ2VuZXJhdGVUcmFja3NVcFRvKHRoaXMuY2FtZXJhWCArIHRoaXMudncgKyA5MDApO1xuICAgICAgdGhpcy51cGRhdGVWaXN1YWxzKGR0KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICAvLyBBY3RpdmUgR2FtZXBsYXkgU2ltdWxhdGlvblxuICAgIHRoaXMucmh5dGhtUGhhc2UgPSAodGhpcy5yaHl0aG1QaGFzZSArIGR0IC8gdGhpcy5jaGFsbGVuZ2Uucmh5dGhtUGVyaW9kU2VjKSAlIDE7XG4gICAgdGhpcy5wcmVjaXNpb25OZWVkbGUgPSAwLjUgKyAwLjQ2ICogTWF0aC5zaW4odGhpcy5lbGFwc2VkICogKDIuNiArICh0aGlzLnN0YXRzLmZhc3RUd2l0Y2hQY3QgLyAxMDApICogMS40KSk7XG5cbiAgICBpZiAodGhpcy5mbHVzaENvb2xkb3duID4gMCkgdGhpcy5mbHVzaENvb2xkb3duID0gTWF0aC5tYXgoMCwgdGhpcy5mbHVzaENvb2xkb3duIC0gZHQpO1xuICAgIGlmICh0aGlzLmh1cnRJbnZ1bG4gPiAwKSB0aGlzLmh1cnRJbnZ1bG4gPSBNYXRoLm1heCgwLCB0aGlzLmh1cnRJbnZ1bG4gLSBkdCk7XG5cbiAgICAvLyBCaW9tZWNoYW5pY3MgbWV0YWJvbGlzbTogQVRQIHJlZ2VuIHZzIEFUUCBkcm9wICYgTGFjdGljIEFjaWQgZGVjYXlcbiAgICBjb25zdCBmYXRpZ3VlU2xvd2Rvd24gPSAxIC0gKHRoaXMubGFjdGF0ZSAvIDEwMCkgKiAwLjUyO1xuICAgIGlmICh0aGlzLmF0cERyb3BBY3RpdmUpIHtcbiAgICAgIHRoaXMuYXRwID0gTWF0aC5tYXgoMCwgdGhpcy5hdHAgLSAxNi41ICogZHQpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmF0cCA9IE1hdGgubWluKDEwMCwgdGhpcy5hdHAgKyB0aGlzLnN0YXRzLmF0cFJlZ2VuUGVyU2VjICogZmF0aWd1ZVNsb3dkb3duICogZHQpO1xuICAgIH1cblxuICAgIGNvbnN0IGFjdGl2ZVBvY2tldHNOZWFyYnkgPSB0aGlzLnBvY2tldHMuc29tZSgocCkgPT4gIXAuY2xlYXJlZCAmJiBNYXRoLmFicyhwLndvcmxkWCAtIHRoaXMucGxheWVyWCkgPCAzNDApO1xuICAgIGlmIChhY3RpdmVQb2NrZXRzTmVhcmJ5KSB7XG4gICAgICB0aGlzLmxhY3RhdGUgPSBNYXRoLm1pbigxMDAsIHRoaXMubGFjdGF0ZSArIDMuNSAqIGR0KTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5sYWN0YXRlID0gTWF0aC5tYXgoMCwgdGhpcy5sYWN0YXRlIC0gdGhpcy5zdGF0cy5sYWN0YXRlRGVjYXlQZXJTZWMgKiBkdCk7XG4gICAgfVxuICAgIHRoaXMucGVha0xhY3RhdGUgPSBNYXRoLm1heCh0aGlzLnBlYWtMYWN0YXRlLCB0aGlzLmxhY3RhdGUpO1xuXG4gICAgLy8gQ2hlY2sgTGFjdGljIEFjaWQgQ3JhbXAgdGhyZXNob2xkXG4gICAgaWYgKHRoaXMubGFjdGF0ZSA+PSA5OS41KSB7XG4gICAgICB0aGlzLmxpdmVzIC09IDE7XG4gICAgICB0aGlzLmxhY3RhdGUgPSA2ODtcbiAgICAgIHRoaXMuY29tYm8gPSAwO1xuICAgICAgdGhpcy5jYW1lcmFzLm1haW4uc2hha2UoMTgwLCAwLjAwOSk7XG4gICAgICBnYW1lQXVkaW8ucGxheUxhY3RhdGVXYXJuKCk7XG4gICAgICB0aGlzLmNiPy5vbkFsZXJ0KCdMQUNUSUMgQ1JBTVAhIEZMVVNIIExBQ1RBVEUgW0VdIScsICdsYWN0YXRlJywgMjIwMCk7XG4gICAgICBpZiAodGhpcy5saXZlcyA8PSAwKSB7XG4gICAgICAgIHRoaXMuZmluaXNoVHJpYWwoZmFsc2UsICdTZXZlcmUgbGFjdGljIGFjaWQgZmF0aWd1ZSBzdGFsbGVkIHRoZSBtdXNjbGUgZmliZXIhIFVwZ3JhZGUgQ2FwaWxsYXJ5IE5ldHdvcmtzIG9yIGZsdXNoIGVhcmxpZXIuJyk7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBTY2hlZHVsZWQgTGFjdGljIEFjaWQgU3VyZ2VzICYgU3VkZGVuIEFUUCBEcm9wc1xuICAgIHRoaXMubGFjdGF0ZVN1cmdlVGltZXIgLT0gZHQ7XG4gICAgaWYgKHRoaXMubGFjdGF0ZVN1cmdlVGltZXIgPD0gMCkge1xuICAgICAgdGhpcy5sYWN0YXRlU3VyZ2VUaW1lciA9IHRoaXMuY2hhbGxlbmdlLmxhY3RhdGVTdXJnZUludGVydmFsICogKDAuOSArIE1hdGgucmFuZG9tKCkgKiAwLjI1KTtcbiAgICAgIHRoaXMuc3Bhd25MYWN0YXRlU3VyZ2UoKTtcbiAgICB9XG5cbiAgICB0aGlzLmF0cERyb3BUaW1lciAtPSBkdDtcbiAgICBpZiAodGhpcy5hdHBEcm9wVGltZXIgPD0gMCkge1xuICAgICAgdGhpcy5hdHBEcm9wVGltZXIgPSB0aGlzLmNoYWxsZW5nZS5hdHBEcm9wSW50ZXJ2YWwgKiAoMC45ICsgTWF0aC5yYW5kb20oKSAqIDAuMjUpO1xuICAgICAgdGhpcy50cmlnZ2VyQXRwRHJvcEV2ZW50KCk7XG4gICAgfVxuXG4gICAgLy8gUGxheWVyIGhvcml6b250YWwgJiB2ZXJ0aWNhbCBwaHlzaWNzXG4gICAgY29uc3QgbWluQ3J1aXNlID0gdGhpcy5jaGFsbGVuZ2VJZCA9PT0gJ3ByZWNpc2lvbicgPyA3MCA6ICgxMTAgKyAodGhpcy5zdGF0cy5mYXN0VHdpdGNoUGN0IC8gMTAwKSAqIDU1KSAqIGZhdGlndWVTbG93ZG93bjtcbiAgICB0aGlzLnBsYXllclZ4ID0gTWF0aC5tYXgobWluQ3J1aXNlLCB0aGlzLnBsYXllclZ4IC0gMTI1ICogZHQpO1xuICAgIGNvbnN0IHByZXZZID0gdGhpcy5wbGF5ZXJZO1xuICAgIHRoaXMucGxheWVyWCArPSB0aGlzLnBsYXllclZ4ICogZHQ7XG4gICAgdGhpcy5wbGF5ZXJWeSArPSA5ODAgKiBkdDsgLy8gR3Jhdml0eVxuICAgIHRoaXMucGxheWVyWSArPSB0aGlzLnBsYXllclZ5ICogZHQ7XG4gICAgdGhpcy5ncm91bmRlZCA9IGZhbHNlO1xuXG4gICAgLy8gQ29sbGlkZSBkb3dud2FyZCB3aXRoIHNsaWRpbmcgYWN0aW4gdHJhY2tzXG4gICAgaWYgKHRoaXMucGxheWVyVnkgPj0gMCkge1xuICAgICAgZm9yIChjb25zdCB0ciBvZiB0aGlzLnRyYWNrcykge1xuICAgICAgICBpZiAodGhpcy5wbGF5ZXJYID49IHRyLnggLSAyNCAmJiB0aGlzLnBsYXllclggPD0gdHIueCArIHRyLndpZHRoICsgMjQpIHtcbiAgICAgICAgICBpZiAocHJldlkgPD0gdHIueSArIDE2ICYmIHRoaXMucGxheWVyWSA+PSB0ci55IC0gNikge1xuICAgICAgICAgICAgdGhpcy5wbGF5ZXJZID0gdHIueSAtIDY7XG4gICAgICAgICAgICB0aGlzLnBsYXllclZ5ID0gMDtcbiAgICAgICAgICAgIHRoaXMuZ3JvdW5kZWQgPSB0cnVlO1xuICAgICAgICAgICAgYnJlYWs7XG4gICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gTG93ZXIgc2FyY29tZXJlIHJhaWwgc2FmZXR5IGJvdW5jZSAoa2VlcHMgbW9tZW50dW0gZmxvd2luZyBpZiBwbGF5ZXIgbWlzc2VzIGEgdHJhY2sgZ2FwKVxuICAgIGNvbnN0IGZsb29yWSA9IHRoaXMudmggKiAwLjc4O1xuICAgIGlmICh0aGlzLnBsYXllclkgPiBmbG9vclkpIHtcbiAgICAgIHRoaXMucGxheWVyWSA9IGZsb29yWTtcbiAgICAgIHRoaXMucGxheWVyVnkgPSAtNDEwO1xuICAgICAgdGhpcy5wbGF5ZXJWeCA9IE1hdGgubWF4KDEwMCwgdGhpcy5wbGF5ZXJWeCAqIDAuNzIpO1xuICAgICAgdGhpcy5hdHAgPSBNYXRoLm1heCgwLCB0aGlzLmF0cCAtIDEyKTtcbiAgICAgIHRoaXMubGFjdGF0ZSA9IE1hdGgubWluKDEwMCwgdGhpcy5sYWN0YXRlICsgOSk7XG4gICAgICB0aGlzLmNvbWJvID0gMDtcbiAgICAgIHRoaXMuc3Bhd25GbG9hdGVyKCdHQVAgU0xJUCEgLUFUUCcsIHRoaXMud2Fsa2VyLngsIHRoaXMud2Fsa2VyLnkgLSA0NSwgJyNmZjZiNGEnKTtcbiAgICAgIGdhbWVBdWRpby5wbGF5TGFjdGF0ZVdhcm4oKTtcbiAgICB9XG5cbiAgICAvLyBTbW9vdGggY2FtZXJhIGxlYWRcbiAgICB0aGlzLmNhbWVyYVggPSB0aGlzLnBsYXllclggLSB0aGlzLnZ3ICogMC4yNjtcbiAgICB0aGlzLmdlbmVyYXRlVHJhY2tzVXBUbyh0aGlzLmNhbWVyYVggKyB0aGlzLnZ3ICsgOTUwKTtcblxuICAgIC8vIENvbGxlY3QgQVRQIG9yYnNcbiAgICBmb3IgKGNvbnN0IG8gb2YgdGhpcy5vcmJzKSB7XG4gICAgICBpZiAoby5jb2xsZWN0ZWQpIGNvbnRpbnVlO1xuICAgICAgby53b3JsZFkgPSBvLmJhc2VZICsgTWF0aC5zaW4odGhpcy5lbGFwc2VkICogMy40ICsgby5waGFzZSkgKiA5O1xuICAgICAgY29uc3QgZHggPSBvLndvcmxkWCAtIHRoaXMucGxheWVyWDtcbiAgICAgIGNvbnN0IGR5ID0gby53b3JsZFkgLSAodGhpcy5wbGF5ZXJZIC0gMjIpO1xuICAgICAgaWYgKGR4ICogZHggKyBkeSAqIGR5IDwgNTIgKiA1Mikge1xuICAgICAgICBvLmNvbGxlY3RlZCA9IHRydWU7XG4gICAgICAgIG8uc3ByaXRlLnNldFZpc2libGUoZmFsc2UpO1xuICAgICAgICBjb25zdCByZXN0b3JlID0gMTggKyB0aGlzLnVwZ3JhZGVzLmF0cEJvb3N0ZXIgKiA1O1xuICAgICAgICB0aGlzLmF0cCA9IE1hdGgubWluKDEwMCwgdGhpcy5hdHAgKyByZXN0b3JlKTtcbiAgICAgICAgdGhpcy5zY29yZSArPSAzNTtcbiAgICAgICAgZ2FtZUF1ZGlvLnBsYXlBdHAoKTtcbiAgICAgICAgdGhpcy5zcGF3bkZsb2F0ZXIoYCske3Jlc3RvcmV9IEFUUGAsIG8ud29ybGRYIC0gdGhpcy5jYW1lcmFYLCBvLndvcmxkWSAtIDEyLCAnI2ZmYmUzZCcpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIFVwZGF0ZSBMYWN0aWMgQWNpZCBwb2NrZXRzXG4gICAgZm9yIChjb25zdCBwIG9mIHRoaXMucG9ja2V0cykge1xuICAgICAgaWYgKHAuY2xlYXJlZCkgY29udGludWU7XG4gICAgICBwLndvcmxkWCArPSBwLnZ4ICogZHQ7XG4gICAgICBjb25zdCBweSA9IHAud29ybGRZICsgTWF0aC5zaW4odGhpcy5lbGFwc2VkICogMi41ICsgcC5waGFzZSkgKiAxNDtcbiAgICAgIGNvbnN0IGR4ID0gcC53b3JsZFggLSB0aGlzLnBsYXllclg7XG4gICAgICBjb25zdCBkeSA9IHB5IC0gKHRoaXMucGxheWVyWSAtIDIwKTtcbiAgICAgIGlmICh0aGlzLmh1cnRJbnZ1bG4gPD0gMCAmJiBkeCAqIGR4ICsgZHkgKiBkeSA8IDU2ICogNTYpIHtcbiAgICAgICAgcC5jbGVhcmVkID0gdHJ1ZTtcbiAgICAgICAgcC5zcHJpdGUuc2V0VmlzaWJsZShmYWxzZSk7XG4gICAgICAgIHRoaXMuaHVydEludnVsbiA9IDAuNzU7XG4gICAgICAgIHRoaXMubGFjdGF0ZSA9IE1hdGgubWluKDEwMCwgdGhpcy5sYWN0YXRlICsgMTgpO1xuICAgICAgICB0aGlzLnBsYXllclZ4ICo9IDAuNzI7XG4gICAgICAgIHRoaXMuY29tYm8gPSAwO1xuICAgICAgICB0aGlzLmNhbWVyYXMubWFpbi5zaGFrZSgxMjAsIDAuMDA1KTtcbiAgICAgICAgZ2FtZUF1ZGlvLnBsYXlMYWN0YXRlV2FybigpO1xuICAgICAgICB0aGlzLnNwYXduRmxvYXRlcignKzE4JSBMQUNUQVRFIScsIHRoaXMud2Fsa2VyLngsIHRoaXMud2Fsa2VyLnkgLSA1NCwgJyNkNDZiZmYnKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBQcnVuZSBmYXItYmVoaW5kIGVudGl0aWVzXG4gICAgY29uc3QgY3VsbFggPSB0aGlzLmNhbWVyYVggLSA0MjA7XG4gICAgdGhpcy50cmFja3MgPSB0aGlzLnRyYWNrcy5maWx0ZXIoKHQpID0+IHQueCArIHQud2lkdGggPiBjdWxsWCk7XG4gICAgdGhpcy5vcmJzID0gdGhpcy5vcmJzLmZpbHRlcigobykgPT4ge1xuICAgICAgaWYgKG8ud29ybGRYIDwgY3VsbFggfHwgby5jb2xsZWN0ZWQpIHtcbiAgICAgICAgby5zcHJpdGUuZGVzdHJveSgpO1xuICAgICAgICByZXR1cm4gZmFsc2U7XG4gICAgICB9XG4gICAgICByZXR1cm4gdHJ1ZTtcbiAgICB9KTtcbiAgICB0aGlzLnBvY2tldHMgPSB0aGlzLnBvY2tldHMuZmlsdGVyKChwKSA9PiB7XG4gICAgICBpZiAocC53b3JsZFggPCBjdWxsWCB8fCBwLmNsZWFyZWQpIHtcbiAgICAgICAgcC5zcHJpdGUuZGVzdHJveSgpO1xuICAgICAgICByZXR1cm4gZmFsc2U7XG4gICAgICB9XG4gICAgICByZXR1cm4gdHJ1ZTtcbiAgICB9KTtcblxuICAgIC8vIENoZWNrIGRpc3RhbmNlIHZpY3RvcnkgKE1hcmF0aG9uICYgU3ByaW50KVxuICAgIGlmICh0aGlzLmNoYWxsZW5nZUlkICE9PSAncHJlY2lzaW9uJyAmJiB0aGlzLnBsYXllclggLSAxNjAgPj0gdGhpcy5jaGFsbGVuZ2Uud29ybGREaXN0YW5jZUdvYWwpIHtcbiAgICAgIHRoaXMuZmluaXNoVHJpYWwoXG4gICAgICAgIHRydWUsXG4gICAgICAgIHRoaXMuY2hhbGxlbmdlSWQgPT09ICdtYXJhdGhvbidcbiAgICAgICAgICA/ICc0Mi4wIGttIEVuZHVyYW5jZSBUcmVrIGNvbnF1ZXJlZCEgWW91ciBzbG93LXR3aXRjaCBteW9zaW4gcmF0Y2hldHMgaGVsZCBzdHJvbmcuJ1xuICAgICAgICAgIDogJzEwMG0gRXhwbG9zaXZlIFNwcmludCBjb21wbGV0ZSEgQmxpc3RlcmluZyBmYXN0LXR3aXRjaCBwb3dlciBzdHJva2VzIScsXG4gICAgICApO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIHRoaXMudXBkYXRlVmlzdWFscyhkdCk7XG5cbiAgICB0aGlzLmh1ZFRocm90dGxlICs9IGR0O1xuICAgIGlmICh0aGlzLmh1ZFRocm90dGxlID49IDAuMDYpIHtcbiAgICAgIHRoaXMuaHVkVGhyb3R0bGUgPSAwO1xuICAgICAgdGhpcy5lbWl0SHVkKCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVWaXN1YWxzKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICAvLyBTY3JvbGwgYmFja2dyb3VuZCBwYXJhbGxheFxuICAgIHRoaXMuYmdUaWxlLnRpbGVQb3NpdGlvblggPSB0aGlzLmNhbWVyYVggKiAwLjI4O1xuXG4gICAgLy8gUG9zaXRpb24gd2Fsa2VyXG4gICAgY29uc3Qgc2NyZWVuUGxheWVyWCA9IHRoaXMucGxheWVyWCAtIHRoaXMuY2FtZXJhWDtcbiAgICB0aGlzLndhbGtlci5zZXRQb3NpdGlvbihzY3JlZW5QbGF5ZXJYLCB0aGlzLnBsYXllclkpO1xuICAgIHRoaXMud2Fsa2VyLnNldFJvdGF0aW9uKFBoYXNlci5NYXRoLkNsYW1wKHRoaXMucGxheWVyVnkgKiAwLjAwMDU1LCAtMC4yOCwgMC4yNCkpO1xuXG4gICAgLy8gUG9zaXRpb24gb3JicyAmIHBvY2tldHNcbiAgICBmb3IgKGNvbnN0IG8gb2YgdGhpcy5vcmJzKSB7XG4gICAgICBpZiAoIW8uY29sbGVjdGVkKSB7XG4gICAgICAgIG8uc3ByaXRlLnNldFBvc2l0aW9uKG8ud29ybGRYIC0gdGhpcy5jYW1lcmFYLCBvLndvcmxkWSk7XG4gICAgICAgIG8uc3ByaXRlLnNldFJvdGF0aW9uKHRoaXMuZWxhcHNlZCAqIDEuMSArIG8ucGhhc2UpO1xuICAgICAgfVxuICAgIH1cbiAgICBmb3IgKGNvbnN0IHAgb2YgdGhpcy5wb2NrZXRzKSB7XG4gICAgICBpZiAoIXAuY2xlYXJlZCkge1xuICAgICAgICBjb25zdCBweSA9IHAud29ybGRZICsgTWF0aC5zaW4odGhpcy5lbGFwc2VkICogMi41ICsgcC5waGFzZSkgKiAxNDtcbiAgICAgICAgcC5zcHJpdGUuc2V0UG9zaXRpb24ocC53b3JsZFggLSB0aGlzLmNhbWVyYVgsIHB5KTtcbiAgICAgICAgcC5zcHJpdGUuc2V0Um90YXRpb24oTWF0aC5zaW4odGhpcy5lbGFwc2VkICogMS40ICsgcC5waGFzZSkgKiAwLjIyKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBVcGRhdGUgZmxvYXRlcnNcbiAgICBmb3IgKGxldCBpID0gdGhpcy5mbG9hdGVycy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3QgZiA9IHRoaXMuZmxvYXRlcnNbaV07XG4gICAgICBmLmxpZmUgLT0gZHQ7XG4gICAgICBmLnRleHQueSArPSBmLnZ5ICogZHQ7XG4gICAgICBmLnRleHQuc2V0QWxwaGEoTWF0aC5tYXgoMCwgZi5saWZlIC8gZi5tYXhMaWZlKSk7XG4gICAgICBpZiAoZi5saWZlIDw9IDApIHtcbiAgICAgICAgZi50ZXh0LmRlc3Ryb3koKTtcbiAgICAgICAgdGhpcy5mbG9hdGVycy5zcGxpY2UoaSwgMSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gVXBkYXRlIHB1bHNlIHJpbmdzXG4gICAgZm9yIChsZXQgaSA9IHRoaXMucmluZ3MubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IHIgPSB0aGlzLnJpbmdzW2ldO1xuICAgICAgci5yYWRpdXMgKz0gKHIubWF4UmFkaXVzIC0gci5yYWRpdXMpICogTWF0aC5taW4oMSwgZHQgKiA4LjUpICsgNDAgKiBkdDtcbiAgICAgIHIuYWxwaGEgLT0gZHQgKiAxLjc1O1xuICAgICAgaWYgKHIuYWxwaGEgPD0gMC4wMiB8fCByLnJhZGl1cyA+PSByLm1heFJhZGl1cykge1xuICAgICAgICB0aGlzLnJpbmdzLnNwbGljZShpLCAxKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICB0aGlzLmRyYXdTYXJjb21lcmVXb3JsZChzY3JlZW5QbGF5ZXJYKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd1NhcmNvbWVyZVdvcmxkKHNjcmVlblBsYXllclg6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMuZ2Z4V29ybGQuY2xlYXIoKTtcbiAgICB0aGlzLmdmeE15b3Npbi5jbGVhcigpO1xuICAgIHRoaXMuZ2Z4T3ZlcmxheS5jbGVhcigpO1xuXG4gICAgY29uc3QgdyA9IHRoaXMudnc7XG4gICAgY29uc3QgaCA9IHRoaXMudmg7XG5cbiAgICAvLyAxLiBWZXJ0aWNhbCBaLURpc2NzIChzYXJjb21lcmUgc3RydWN0dXJhbCBib3VuZGFyaWVzIHNjcm9sbGluZyBpbiBiYWNrZ3JvdW5kKVxuICAgIGNvbnN0IHpTcGFjaW5nID0gNTQwO1xuICAgIGNvbnN0IHpPZmZzZXQgPSAtKHRoaXMuY2FtZXJhWCAqIDAuNTUpICUgelNwYWNpbmc7XG4gICAgdGhpcy5nZnhXb3JsZC5saW5lU3R5bGUoMywgMHgzOGUwZmYsIDAuMTYpO1xuICAgIGZvciAobGV0IHp4ID0gek9mZnNldDsgenggPCB3ICsgelNwYWNpbmc7IHp4ICs9IHpTcGFjaW5nKSB7XG4gICAgICB0aGlzLmdmeFdvcmxkLmJlZ2luUGF0aCgpO1xuICAgICAgZm9yIChsZXQgenkgPSBoICogMC4xNjsgenkgPD0gaCAqIDAuODQ7IHp5ICs9IDI2KSB7XG4gICAgICAgIGNvbnN0IHppZyA9ICgoTWF0aC5mbG9vcih6eSAvIDI2KSAlIDIpID09PSAwID8gLTcgOiA3KTtcbiAgICAgICAgaWYgKHp5ID09PSBoICogMC4xNikgdGhpcy5nZnhXb3JsZC5tb3ZlVG8oenggKyB6aWcsIHp5KTtcbiAgICAgICAgZWxzZSB0aGlzLmdmeFdvcmxkLmxpbmVUbyh6eCArIHppZywgenkpO1xuICAgICAgfVxuICAgICAgdGhpcy5nZnhXb3JsZC5zdHJva2VQYXRoKCk7XG4gICAgfVxuXG4gICAgLy8gMi4gVGhpY2sgTXlvc2luIEZpbGFtZW50IFNwaW5lICYgQW5pbWF0ZWQgUm93aW5nIE15b3NpbiBDcm9zcy1CcmlkZ2UgSGVhZHNcbiAgICBjb25zdCBteW9zaW5SYWlsWSA9IGggKiAwLjgwO1xuICAgIHRoaXMuZ2Z4TXlvc2luLmZpbGxTdHlsZSgweGZmNmI0YSwgMC4yNCk7XG4gICAgdGhpcy5nZnhNeW9zaW4uZmlsbFJvdW5kZWRSZWN0KDAsIG15b3NpblJhaWxZIC0gOCwgdywgMTYsIDgpO1xuICAgIHRoaXMuZ2Z4TXlvc2luLmxpbmVTdHlsZSgyLCAweGZmYmUzZCwgMC41NSk7XG4gICAgdGhpcy5nZnhNeW9zaW4ubGluZUJldHdlZW4oMCwgbXlvc2luUmFpbFksIHcsIG15b3NpblJhaWxZKTtcblxuICAgIC8vIERyYXcgMjIgYXJ0aWN1bGF0ZWQgcm93aW5nIG15b3NpbiBoZWFkcyBhbG9uZyB0aGUgdGhpY2sgZmlsYW1lbnRcbiAgICBjb25zdCBoZWFkU3BhY2luZyA9IDYyO1xuICAgIGNvbnN0IGhlYWRTdGFydCA9IC0oKHRoaXMuY2FtZXJhWCAqIDAuODUpICUgaGVhZFNwYWNpbmcpIC0gaGVhZFNwYWNpbmc7XG4gICAgZm9yIChsZXQgaHggPSBoZWFkU3RhcnQsIGlkeCA9IDA7IGh4IDwgdyArIGhlYWRTcGFjaW5nOyBoeCArPSBoZWFkU3BhY2luZywgaWR4KyspIHtcbiAgICAgIC8vIFN5bmNocm9uaXplZCB3YXZlICsgZHJhbWF0aWMgcG93ZXItc3Ryb2tlIGtpY2sgb24gY2FsY2l1bSBwdWxsXG4gICAgICBjb25zdCB3YXZlID0gTWF0aC5zaW4odGhpcy5yb3dQaGFzZSAqIE1hdGguUEkgKiAyIC0gaWR4ICogMC40Mik7XG4gICAgICBjb25zdCBzdHJva2VBbmdsZSA9IC1NYXRoLlBJICogMC41MiArIHdhdmUgKiAwLjQ4IC0gdGhpcy5yb3dLaWNrICogMC41NTtcbiAgICAgIGNvbnN0IG5lY2tMZW4gPSAyNCArIHRoaXMucm93S2ljayAqIDEyO1xuICAgICAgY29uc3QgdGlwWCA9IGh4ICsgTWF0aC5jb3Moc3Ryb2tlQW5nbGUpICogbmVja0xlbjtcbiAgICAgIGNvbnN0IHRpcFkgPSBteW9zaW5SYWlsWSAtIDQgKyBNYXRoLnNpbihzdHJva2VBbmdsZSkgKiBuZWNrTGVuO1xuXG4gICAgICAvLyBNeW9zaW4gaGluZ2VkIG5lY2tcbiAgICAgIHRoaXMuZ2Z4TXlvc2luLmxpbmVTdHlsZSgzLjUsIDB4ZmY3ZTU0LCAwLjgyKTtcbiAgICAgIHRoaXMuZ2Z4TXlvc2luLmxpbmVCZXR3ZWVuKGh4LCBteW9zaW5SYWlsWSAtIDQsIHRpcFgsIHRpcFkpO1xuXG4gICAgICAvLyBBcnRpY3VsYXRlZCByb3dpbmcgbXlvc2luIGhlYWQgYnVsYlxuICAgICAgdGhpcy5nZnhNeW9zaW4uZmlsbFN0eWxlKHRoaXMucm93S2ljayA+IDAuMjUgPyAweDM4ZTBmZiA6IDB4ZmZiZTNkLCAwLjkyKTtcbiAgICAgIHRoaXMuZ2Z4TXlvc2luLmZpbGxDaXJjbGUodGlwWCwgdGlwWSwgNS41ICsgdGhpcy5yb3dLaWNrICogMik7XG5cbiAgICAgIC8vIExvd2VyIG9wcG9zaW5nIG15b3NpbiBoZWFkXG4gICAgICBjb25zdCBsb3dlckFuZ2xlID0gTWF0aC5QSSAqIDAuNTIgLSB3YXZlICogMC40MiArIHRoaXMucm93S2ljayAqIDAuNDU7XG4gICAgICBjb25zdCBsVGlwWCA9IGh4ICsgTWF0aC5jb3MobG93ZXJBbmdsZSkgKiAyMDtcbiAgICAgIGNvbnN0IGxUaXBZID0gbXlvc2luUmFpbFkgKyA0ICsgTWF0aC5zaW4obG93ZXJBbmdsZSkgKiAyMDtcbiAgICAgIHRoaXMuZ2Z4TXlvc2luLmxpbmVTdHlsZSgyLjUsIDB4ZmY3ZTU0LCAwLjU1KTtcbiAgICAgIHRoaXMuZ2Z4TXlvc2luLmxpbmVCZXR3ZWVuKGh4LCBteW9zaW5SYWlsWSArIDQsIGxUaXBYLCBsVGlwWSk7XG4gICAgICB0aGlzLmdmeE15b3Npbi5maWxsU3R5bGUoMHhmZmJlM2QsIDAuNjUpO1xuICAgICAgdGhpcy5nZnhNeW9zaW4uZmlsbENpcmNsZShsVGlwWCwgbFRpcFksIDQpO1xuICAgIH1cblxuICAgIC8vIDMuIFNsaWRpbmcgQWN0aW4gRmlsYW1lbnQgVHJhY2tzIChkb3VibGUtaGVsaXggY3lhbi90ZWFsIHBsYXRmb3JtcyB3aXRoIGJpbmRpbmcgbm90Y2hlcylcbiAgICBmb3IgKGNvbnN0IHRyIG9mIHRoaXMudHJhY2tzKSB7XG4gICAgICBjb25zdCBzeCA9IHRyLnggLSB0aGlzLmNhbWVyYVg7XG4gICAgICBpZiAoc3ggKyB0ci53aWR0aCA8IC02MCB8fCBzeCA+IHcgKyA2MCkgY29udGludWU7XG5cbiAgICAgIC8vIE91dGVyIGx1bWlub3VzIGdsb3dcbiAgICAgIHRoaXMuZ2Z4V29ybGQuZmlsbFN0eWxlKDB4MmVlNmI4LCAwLjE2KTtcbiAgICAgIHRoaXMuZ2Z4V29ybGQuZmlsbFJvdW5kZWRSZWN0KHN4IC0gNCwgdHIueSAtIDYsIHRyLndpZHRoICsgOCwgMjIsIDEwKTtcblxuICAgICAgLy8gTWFpbiBhY3RpbiBiYXJcbiAgICAgIHRoaXMuZ2Z4V29ybGQuZmlsbFN0eWxlKDB4MTIzOTUyLCAwLjkyKTtcbiAgICAgIHRoaXMuZ2Z4V29ybGQuZmlsbFJvdW5kZWRSZWN0KHN4LCB0ci55LCB0ci53aWR0aCwgMTIsIDYpO1xuICAgICAgdGhpcy5nZnhXb3JsZC5saW5lU3R5bGUoMiwgdHIuc2xpZGVBbXAgPiAwID8gMHhmZmJlM2QgOiAweDM4ZTBmZiwgMC45NSk7XG4gICAgICB0aGlzLmdmeFdvcmxkLnN0cm9rZVJvdW5kZWRSZWN0KHN4LCB0ci55LCB0ci53aWR0aCwgMTIsIDYpO1xuXG4gICAgICAvLyBBY3RpbiBiaW5kaW5nIHNpdGUgbm90Y2hlcyBhbG9uZyB0aGUgZmlsYW1lbnRcbiAgICAgIGNvbnN0IG5vdGNoU3RlcCA9IDI4O1xuICAgICAgdGhpcy5nZnhXb3JsZC5maWxsU3R5bGUoMHg3ZWY0ZmYsIDAuODUpO1xuICAgICAgZm9yIChsZXQgbnggPSBzeCArIDE0OyBueCA8IHN4ICsgdHIud2lkdGggLSAxMDsgbnggKz0gbm90Y2hTdGVwKSB7XG4gICAgICAgIHRoaXMuZ2Z4V29ybGQuZmlsbENpcmNsZShueCwgdHIueSArIDYsIDMpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIDQuIEdhbWVwbGF5IE92ZXJsYXlzOiBUcmFqZWN0b3J5IEFyYywgQ2FsY2l1bSBTeW5jIFJpbmcsIG9yIFByZWNpc2lvbiBHYXVnZVxuICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnKSB7XG4gICAgICAvLyBTdWJ0bGUgdHJhamVjdG9yeSBwcmV2aWV3IGFyYyB3aGVuIG5lYXIgZ3JvdW5kXG4gICAgICBpZiAodGhpcy5jaGFsbGVuZ2VJZCAhPT0gJ3ByZWNpc2lvbicpIHtcbiAgICAgICAgY29uc3QgdnhQcmV2aWV3ID0gdGhpcy5zdGF0cy5sYXVuY2hGb3JjZVggKiAwLjk1O1xuICAgICAgICBjb25zdCB2eVByZXZpZXcgPSAtdGhpcy5zdGF0cy5sYXVuY2hGb3JjZVkgKiAwLjk1O1xuICAgICAgICB0aGlzLmdmeE92ZXJsYXkuZmlsbFN0eWxlKDB4MzhlMGZmLCAwLjQyKTtcbiAgICAgICAgZm9yIChsZXQgc3RlcCA9IDE7IHN0ZXAgPD0gNzsgc3RlcCsrKSB7XG4gICAgICAgICAgY29uc3QgdCA9IHN0ZXAgKiAwLjA4NTtcbiAgICAgICAgICBjb25zdCBweCA9IHNjcmVlblBsYXllclggKyB2eFByZXZpZXcgKiB0O1xuICAgICAgICAgIGNvbnN0IHB5ID0gdGhpcy5wbGF5ZXJZIC0gMTIgKyB2eVByZXZpZXcgKiB0ICsgMC41ICogOTgwICogdCAqIHQ7XG4gICAgICAgICAgdGhpcy5nZnhPdmVybGF5LmZpbGxDaXJjbGUocHgsIHB5LCBNYXRoLm1heCgyLCA0LjggLSBzdGVwICogMC40KSk7XG4gICAgICAgIH1cblxuICAgICAgICAvLyBSaHl0aG1pYyBDYWxjaXVtIFN5bmMgUmluZyBjb252ZXJnaW5nIG9udG8gdGhlIE15b3NpbiBXYWxrZXJcbiAgICAgICAgY29uc3QgcGhhc2VEaXN0ID0gTWF0aC5taW4odGhpcy5yaHl0aG1QaGFzZSwgMSAtIHRoaXMucmh5dGhtUGhhc2UpO1xuICAgICAgICBjb25zdCBpbldpbmRvdyA9IHBoYXNlRGlzdCA8PSB0aGlzLnN0YXRzLnN5bmNXaW5kb3dIYWxmO1xuICAgICAgICBjb25zdCB0YXJnZXRSYWRpdXMgPSAzODtcbiAgICAgICAgY29uc3QgcHVsc2VSYWRpdXMgPSB0YXJnZXRSYWRpdXMgKyAoMSAtIHRoaXMucmh5dGhtUGhhc2UpICogNDQ7XG5cbiAgICAgICAgLy8gVGFyZ2V0IGJhbmQgcmluZ1xuICAgICAgICB0aGlzLmdmeE92ZXJsYXkubGluZVN0eWxlKDMsIGluV2luZG93ID8gMHhmZmJlM2QgOiAweDJlZTZiOCwgaW5XaW5kb3cgPyAwLjk1IDogMC41KTtcbiAgICAgICAgdGhpcy5nZnhPdmVybGF5LnN0cm9rZUNpcmNsZShzY3JlZW5QbGF5ZXJYLCB0aGlzLnBsYXllclkgLSAxNCwgdGFyZ2V0UmFkaXVzKTtcblxuICAgICAgICAvLyBDb252ZXJnaW5nIGNhbGNpdW0gd2F2ZSByaW5nXG4gICAgICAgIHRoaXMuZ2Z4T3ZlcmxheS5saW5lU3R5bGUoMi41LCBpbldpbmRvdyA/IDB4ZmZiZTNkIDogMHgzOGUwZmYsIDAuODgpO1xuICAgICAgICB0aGlzLmdmeE92ZXJsYXkuc3Ryb2tlQ2lyY2xlKHNjcmVlblBsYXllclgsIHRoaXMucGxheWVyWSAtIDE0LCBwdWxzZVJhZGl1cyk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICAvLyBQcmVjaXNpb24gV2F0Y2htYWtpbmcgTWljcm8tVGVuc2lvbiBHYXVnZSBhYm92ZSB0aGUgd2Fsa2VyXG4gICAgICAgIGNvbnN0IGd3ID0gMTYwO1xuICAgICAgICBjb25zdCBnaCA9IDE0O1xuICAgICAgICBjb25zdCBneCA9IHNjcmVlblBsYXllclggLSBndyAvIDI7XG4gICAgICAgIGNvbnN0IGd5ID0gdGhpcy5wbGF5ZXJZIC0gNzg7XG5cbiAgICAgICAgdGhpcy5nZnhPdmVybGF5LmZpbGxTdHlsZSgweDBjMTAyNiwgMC45Mik7XG4gICAgICAgIHRoaXMuZ2Z4T3ZlcmxheS5maWxsUm91bmRlZFJlY3QoZ3gsIGd5LCBndywgZ2gsIDcpO1xuXG4gICAgICAgIC8vIEVtZXJhbGQgdGFyZ2V0IGNhbGlicmF0aW9uIHpvbmVcbiAgICAgICAgY29uc3QgaGFsZlpvbmUgPSBNYXRoLm1pbigwLjI2LCAwLjA5NSArICh0aGlzLnN0YXRzLnNsb3dUd2l0Y2hQY3QgLyAxMDApICogMC4wOTUgKyB0aGlzLnVwZ3JhZGVzLmNhbGNpdW1DaGFubmVsICogMC4wMTgpO1xuICAgICAgICBjb25zdCB6dyA9IGd3ICogaGFsZlpvbmUgKiAyO1xuICAgICAgICB0aGlzLmdmeE92ZXJsYXkuZmlsbFN0eWxlKDB4MmVlNmI4LCAwLjcyKTtcbiAgICAgICAgdGhpcy5nZnhPdmVybGF5LmZpbGxSb3VuZGVkUmVjdChneCArIChndyAtIHp3KSAvIDIsIGd5ICsgMiwgencsIGdoIC0gNCwgNCk7XG5cbiAgICAgICAgdGhpcy5nZnhPdmVybGF5LmxpbmVTdHlsZSgxLjUsIDB4MzhlMGZmLCAwLjgpO1xuICAgICAgICB0aGlzLmdmeE92ZXJsYXkuc3Ryb2tlUm91bmRlZFJlY3QoZ3gsIGd5LCBndywgZ2gsIDcpO1xuXG4gICAgICAgIC8vIE1vdmluZyB0ZW5zaW9uIG5lZWRsZVxuICAgICAgICBjb25zdCBuZWVkbGVYID0gZ3ggKyB0aGlzLnByZWNpc2lvbk5lZWRsZSAqIGd3O1xuICAgICAgICB0aGlzLmdmeE92ZXJsYXkuZmlsbFN0eWxlKDB4ZmZiZTNkLCAxKTtcbiAgICAgICAgdGhpcy5nZnhPdmVybGF5LmZpbGxSb3VuZGVkUmVjdChuZWVkbGVYIC0gMywgZ3kgLSA0LCA2LCBnaCArIDgsIDMpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIDUuIEV4cGFuZGluZyBDYVx1MDBCMlx1MjA3QSAmIENhcGlsbGFyeSBGbHVzaCBQdWxzZSBSaW5nc1xuICAgIGZvciAoY29uc3QgciBvZiB0aGlzLnJpbmdzKSB7XG4gICAgICB0aGlzLmdmeE92ZXJsYXkubGluZVN0eWxlKDMuNSwgci5jb2xvciwgTWF0aC5tYXgoMCwgci5hbHBoYSkpO1xuICAgICAgdGhpcy5nZnhPdmVybGF5LnN0cm9rZUNpcmNsZShyLngsIHIueSwgci5yYWRpdXMpO1xuICAgIH1cbiAgfVxuXG4gIHVwZGF0ZShfdGltZTogbnVtYmVyLCBkZWx0YTogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgZHQgPSBNYXRoLm1pbigwLjA1LCBkZWx0YSAvIDEwMDApO1xuICAgIHRoaXMucG9sbEdhbWVwYWQoKTtcbiAgICB0aGlzLnN0ZXBTaW0oZHQpO1xuICB9XG59XG4iXSwKICAibWFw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LGlCQUFhLE1BQU0sSUFBSTtBQUd2QixXQUFPLE9BQU87QUFBQSxNQUNaLElBQUksUUFBUTtBQUNWLGVBQU87QUFBQSxVQUNMLFFBQVEsTUFBTTtBQUFBLFVBQ2QsV0FBVyxNQUFNO0FBQUEsVUFDakIsT0FBTyxLQUFLLE1BQU0sTUFBTSxLQUFLO0FBQUEsVUFDN0IsT0FBTyxNQUFNO0FBQUEsVUFDYixLQUFLLEtBQUssTUFBTSxNQUFNLEdBQUc7QUFBQSxVQUN6QixTQUFTLEtBQUssTUFBTSxNQUFNLE9BQU87QUFBQSxVQUNqQyxhQUFhLEtBQUssTUFBTSxNQUFNLGVBQWUsQ0FBQztBQUFBLFVBQzlDLGVBQWUsS0FBSztBQUFBLFVBQ3BCLFdBQVcsS0FBSztBQUFBLFVBQ2hCLFFBQVE7QUFBQSxZQUNOLEdBQUcsS0FBSyxNQUFNLE1BQU0sT0FBTztBQUFBLFlBQzNCLEdBQUcsS0FBSyxNQUFNLE1BQU0sT0FBTztBQUFBLFlBQzNCLElBQUksS0FBSyxNQUFNLE1BQU0sUUFBUTtBQUFBLFlBQzdCLElBQUksS0FBSyxNQUFNLE1BQU0sUUFBUTtBQUFBLFlBQzdCLFVBQVUsTUFBTTtBQUFBLFVBQ2xCO0FBQUEsUUFDRjtBQUFBLE1BQ0Y7QUFBQSxNQUNBLElBQUksU0FBaUI7QUFDbkIsY0FBTSxRQUFRLEtBQUssSUFBSSxHQUFHLEtBQUssTUFBTSxVQUFVLEVBQUUsQ0FBQztBQUNsRCxjQUFNLEtBQUssVUFBVTtBQUNyQixpQkFBUyxJQUFJLEdBQUcsSUFBSSxPQUFPLEtBQUs7QUFDOUIsZ0JBQU0sUUFBUSxFQUFFO0FBQUEsUUFDbEI7QUFBQSxNQUNGO0FBQUEsTUFDQSxRQUFRO0FBQ04sWUFBSSxDQUFDLFFBQVE7QUFDWCxtQkFBUztBQUNULGVBQUssTUFBTSxNQUFNLGdCQUFnQjtBQUFBLFFBQ25DO0FBQUEsTUFDRjtBQUFBLE1BQ0EsU0FBUztBQUNQLFlBQUksUUFBUTtBQUNWLG1CQUFTO0FBQ1QsZUFBSyxNQUFNLE9BQU8sZ0JBQWdCO0FBQUEsUUFDcEM7QUFBQSxNQUNGO0FBQUEsTUFDQSxXQUFXLFdBQXlCO0FBQ2xDLFlBQUksVUFBVyxNQUFLLG9CQUFvQjtBQUN4QyxXQUFHLFlBQVksS0FBSyxpQkFBaUI7QUFDckMsY0FBTSxXQUFXLEtBQUssbUJBQW1CLEtBQUssZUFBZSxLQUFLLFFBQVE7QUFBQSxNQUM1RTtBQUFBLE1BQ0EsY0FBYztBQUNaLGNBQU0sbUJBQW1CO0FBQUEsTUFDM0I7QUFBQSxNQUNBLGVBQWU7QUFDYixjQUFNLHNCQUFzQjtBQUFBLE1BQzlCO0FBQUEsTUFDQSxtQkFBbUI7QUFDakIsY0FBTSxvQkFBb0I7QUFBQSxNQUM1QjtBQUFBLElBQ0Y7QUFBQSxFQUNGO0FBRUEsT0FBSyxLQUFLOyIsCiAgIm5hbWVzIjogWyJpbXBvcnRfcGhhc2VyIiwgIlBoYXNlciIsICJQaGFzZXIiXQp9Cg==
