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

  // ../tmp/pf-build-phaser-shim-agJaii/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-agJaii/phaser-global-shim.cjs"(exports, module) {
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
    bgm: "assets/audio/lab_bgm.mp3",
    rotate: "assets/audio/sfx_rotate.wav",
    valve: "assets/audio/sfx_valve.wav",
    pulseHit: "assets/audio/sfx_pulse_hit.wav",
    organComplete: "assets/audio/sfx_organ_complete.wav",
    hazard: "assets/audio/sfx_hazard.wav",
    tumorWarn: "assets/audio/sfx_tumor_warn.wav",
    upgrade: "assets/audio/sfx_upgrade.wav",
    gameover: "assets/audio/sfx_gameover.wav"
  };
  var LabAudio = class {
    mgr;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.mgr = createAudio({
        bgmVolume: 0.34,
        sfxVolume: 0.65,
        muteStorageKey: "stem_fate_router_muted",
        defaultSfxMinGapMs: 45
      });
    }
    async init() {
      if (this.loaded) return;
      this.loaded = true;
      try {
        await this.mgr.load(TRACKS);
      } catch {
      }
    }
    unlockAndStartBgm() {
      try {
        this.mgr.unlock();
        if (!this.bgmStarted) {
          this.bgmStarted = true;
          this.mgr.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 600 });
        }
      } catch {
      }
    }
    toggleMute() {
      const muted = this.mgr.toggleMute();
      if (!muted && !this.bgmStarted) {
        this.unlockAndStartBgm();
      }
      return muted;
    }
    isMuted() {
      return this.mgr.isMuted();
    }
    playRotate() {
      this.mgr.playSfx("rotate", { volume: 0.55, jitter: 0.08 });
    }
    playValve() {
      this.mgr.playSfx("valve", { volume: 0.65, jitter: 0.06 });
    }
    playPulseHit() {
      this.mgr.playSfx("pulseHit", { volume: 0.6, jitter: 0.05 });
    }
    playOrganComplete() {
      this.mgr.playSfx("organComplete", { volume: 0.78 });
    }
    playHazard() {
      this.mgr.playSfx("hazard", { volume: 0.62 });
    }
    playTumorWarn() {
      this.mgr.playSfx("tumorWarn", { volume: 0.65 });
    }
    playUpgrade() {
      this.mgr.playSfx("upgrade", { volume: 0.72 });
    }
    playGameOver() {
      this.mgr.playSfx("gameover", { volume: 0.75 });
    }
    dispose() {
      this.mgr.dispose();
    }
  };

  // src/scenes/GameScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());

  // src/constants.ts
  var GRID_COLS = 7;
  var GRID_ROWS = 5;
  var SOURCE_POS = { col: 3, row: 0 };
  var CHAMBER_POSITIONS = {
    cardiac: { col: 1, row: 4 },
    neural: { col: 3, row: 4 },
    blood: { col: 5, row: 4 }
  };
  var FACTOR_ORDER = ["cardiac", "neural", "blood"];
  var FACTOR_COLORS = {
    pluripotent: {
      hex: 8255231,
      css: "#7df6ff",
      soft: "rgba(125, 246, 255, 0.35)",
      label: "Pluripotent",
      short: "STEM"
    },
    cardiac: {
      hex: 16744104,
      css: "#ff7ea8",
      soft: "rgba(255, 126, 168, 0.38)",
      label: "Heart Muscle",
      short: "HEART"
    },
    neural: {
      hex: 12094719,
      css: "#b88cff",
      soft: "rgba(184, 140, 255, 0.38)",
      label: "Firing Neuron",
      short: "NEURON"
    },
    blood: {
      hex: 6222528,
      css: "#5ef2c0",
      soft: "rgba(94, 242, 192, 0.38)",
      label: "Blood Cell",
      short: "BLOOD"
    },
    tumor: {
      hex: 16726876,
      css: "#ff3b5c",
      soft: "rgba(255, 59, 92, 0.45)",
      label: "Mutated",
      short: "TUMOR"
    }
  };
  var HAZARD_META = {
    radiation: {
      label: "Radiation Flare",
      color: 16763491,
      frame: 0,
      hint: "Mutates pulses into Tumor Risk!"
    },
    enzyme: {
      label: "Enzyme Leak",
      color: 10223470,
      frame: 1,
      hint: "Blocks conduit \u2014 reroute around!"
    },
    temp: {
      label: "Temp Spike",
      color: 16739230,
      frame: 2,
      hint: "Overheats conduit & speeds pulses!"
    }
  };
  var PIPE_BASE_PORTS = {
    straight: [0, 2],
    // vertical │
    elbow: [0, 1],
    // Up + Right └
    tee: [1, 2, 3],
    // Right + Down + Left ┬
    cross: [0, 1, 2, 3]
    // all 4 ┼
  };
  var UPGRADE_CATALOG = [
    {
      id: "rapidValves",
      name: "Rapid Valves",
      desc: "Cuts growth-factor valve cooldown by 30% per level for instant fate switching.",
      baseCost: 35,
      costStep: 25,
      maxLevel: 3
    },
    {
      id: "shieldedConduits",
      name: "Shielded Conduits",
      desc: "Reduces hazard duration by 25% and lowers leak/mutation tumor penalty.",
      baseCost: 40,
      costStep: 30,
      maxLevel: 3
    },
    {
      id: "growthHormones",
      name: "Growth Hormones",
      desc: "+25% tissue growth per matched pulse and +20 Max Chemical Reserves.",
      baseCost: 45,
      costStep: 30,
      maxLevel: 3
    },
    {
      id: "tumorSuppressor",
      name: "Tumor Suppressor",
      desc: "Immediate cleanse: -30% Tumor Risk and +30 Chemical Reserves right now.",
      baseCost: 30,
      costStep: 15,
      maxLevel: 99,
      isConsumable: true
    }
  ];
  function getBatchConfig(batch) {
    const b = Math.max(1, batch);
    const baseGoal = Math.min(8, 2 + Math.floor((b + 1) / 2));
    return {
      batch: b,
      targets: {
        cardiac: baseGoal + (b % 3 === 1 ? 1 : 0),
        neural: baseGoal + (b % 3 === 2 ? 1 : 0),
        blood: baseGoal + (b >= 2 && b % 3 === 0 ? 1 : 0)
      },
      emitInterval: Math.max(1.45, 2.75 - (b - 1) * 0.18),
      pulseSpeed: Math.min(1.65, 0.92 + (b - 1) * 0.09),
      hazardInterval: Math.max(5.5, 11.5 - (b - 1) * 1.1),
      maxActiveHazards: Math.min(3, 1 + Math.floor(b / 2))
    };
  }

  // src/grid.ts
  function oppositeDir(d) {
    return (d + 2) % 4;
  }
  function dirDelta(d) {
    switch (d) {
      case 0:
        return { dc: 0, dr: -1 };
      case 1:
        return { dc: 1, dr: 0 };
      case 2:
        return { dc: 0, dr: 1 };
      case 3:
        return { dc: -1, dr: 0 };
    }
  }
  function getOpenDirs(tile) {
    if (tile.kind === "empty") return [];
    if (tile.kind === "source") return [2];
    if (tile.kind === "chamber") return [0, 1, 3];
    const base = PIPE_BASE_PORTS[tile.shape];
    const rot = (tile.rotation % 4 + 4) % 4;
    return base.map((d) => (d + rot) % 4);
  }
  function tileHasPort(tile, dir) {
    return getOpenDirs(tile).includes(dir);
  }
  function isTileBlockedByHazard(tile) {
    return Boolean(
      tile.hazard && tile.hazard.warningTime <= 0 && tile.hazard.type === "enzyme"
    );
  }
  function createBatchGrid(batch) {
    const grid = [];
    for (let row = 0; row < GRID_ROWS; row++) {
      const rowArr = [];
      for (let col = 0; col < GRID_COLS; col++) {
        rowArr.push({
          col,
          row,
          kind: "empty",
          shape: "straight",
          rotation: 0,
          visualAngle: 0,
          valveCooldown: 0,
          valveMaxCooldown: 0.7,
          teeToggle: 0,
          hazard: null,
          pulseFlash: 0
        });
      }
      grid.push(rowArr);
    }
    const setPipe = (col, row, shape, rotation) => {
      const t = grid[row][col];
      t.kind = "pipe";
      t.shape = shape;
      t.rotation = (rotation % 4 + 4) % 4;
      t.visualAngle = t.rotation * 90;
    };
    const setValve = (col, row, shape, rotation, factor) => {
      const t = grid[row][col];
      t.kind = "valve";
      t.shape = shape;
      t.rotation = (rotation % 4 + 4) % 4;
      t.visualAngle = t.rotation * 90;
      t.factor = factor;
    };
    grid[SOURCE_POS.row][SOURCE_POS.col].kind = "source";
    ["cardiac", "neural", "blood"].forEach((organ) => {
      const pos = CHAMBER_POSITIONS[organ];
      const t = grid[pos.row][pos.col];
      t.kind = "chamber";
      t.factor = organ;
    });
    setPipe(0, 1, "elbow", 1);
    setPipe(1, 1, "tee", 0);
    setValve(2, 1, "straight", 1, "cardiac");
    setPipe(3, 1, "cross", 0);
    setValve(4, 1, "straight", 1, "blood");
    setPipe(5, 1, "tee", 0);
    setPipe(6, 1, "elbow", 2);
    setPipe(0, 2, "straight", 0);
    setPipe(1, 2, "tee", 3);
    setPipe(2, 2, "elbow", 2);
    setValve(3, 2, "straight", 0, "neural");
    setPipe(4, 2, "elbow", 1);
    setPipe(5, 2, "tee", 1);
    setPipe(6, 2, "straight", 0);
    setPipe(0, 3, "elbow", 0);
    setPipe(1, 3, "tee", 0);
    setPipe(2, 3, "tee", 2);
    setPipe(3, 3, "cross", 0);
    setPipe(4, 3, "tee", 2);
    setPipe(5, 3, "tee", 0);
    setPipe(6, 3, "elbow", 3);
    setPipe(3, 1, "tee", 3);
    if (batch >= 2) {
      const scrambleCoords = [
        [2, 2],
        [4, 2],
        [2, 3],
        [4, 3],
        [1, 2],
        [5, 2]
      ];
      scrambleCoords.forEach(([c, r], idx) => {
        const tile = grid[r][c];
        if (tile.kind === "pipe") {
          tile.rotation = (tile.rotation + (batch + idx) % 3) % 4;
          tile.visualAngle = tile.rotation * 90;
        }
      });
    }
    return grid;
  }
  function isValidCoord(col, row) {
    return col >= 0 && col < GRID_COLS && row >= 0 && row < GRID_ROWS;
  }

  // src/scenes/GameScene.ts
  var DEFAULT_SAVE = {
    schemaVersion: 1,
    highScore: 0,
    bestBatch: 1,
    totalOrgans: 0
  };
  var GameScene = class extends import_phaser.default.Scene {
    audio;
    ui;
    // Layout metrics
    boardX = 0;
    boardY = 0;
    tileSize = 96;
    // Phaser layers
    bgImage;
    boardGfx;
    pulseGfx;
    fxGfx;
    sourceSprite;
    chamberSprites = {};
    chamberLabels = {};
    valveLabels = /* @__PURE__ */ new Map();
    hazardSprites = /* @__PURE__ */ new Map();
    floatingTexts = [];
    particles = [];
    // Simulation state
    screen = "title";
    grid = [];
    pulses = [];
    nextPulseId = 1;
    organs = [];
    batch = 1;
    score = 0;
    highScore = 0;
    bestBatch = 1;
    credits = 0;
    reserves = 100;
    maxReserves = 100;
    tumorRisk = 0;
    organsCompletedTotal = 0;
    paused = false;
    fastMode = false;
    gameOverReason = "";
    upgrades = {
      rapidValves: 0,
      shieldedConduits: 0,
      growthHormones: 0,
      tumorSuppressor: 0
    };
    emitTimer = 0;
    hazardTimer = 4.5;
    animTime = 0;
    hoverCol = -1;
    hoverRow = -1;
    cursorCol = 3;
    cursorRow = 1;
    gamepadCooldown = 0;
    lastGamepadA = false;
    unsubscribeAutoSave = null;
    onResizeBound;
    constructor() {
      super({ key: "GameScene" });
    }
    setDependencies(audio, ui) {
      this.audio = audio;
      this.ui = ui;
    }
    preload() {
      this.load.image("lab_backdrop", "assets/backgrounds/lab_backdrop.png");
      this.load.image("stem_cell_source", "assets/sprites/stem_cell_source.png");
      this.load.image("organ_heart", "assets/sprites/organ_heart.png");
      this.load.image("organ_neuron", "assets/sprites/organ_neuron.png");
      this.load.image("organ_blood", "assets/sprites/organ_blood.png");
      this.load.spritesheet("hazards", "assets/sprites/hazards_sheet_4x1.png", {
        frameWidth: 256,
        frameHeight: 256
      });
    }
    create() {
      this.pulses = [];
      this.nextPulseId = 1;
      this.reserves = 100;
      this.maxReserves = 100;
      this.tumorRisk = 0;
      this.score = 0;
      this.credits = 0;
      this.batch = 1;
      this.organsCompletedTotal = 0;
      this.paused = false;
      this.fastMode = false;
      this.hoverCol = -1;
      this.hoverRow = -1;
      this.cursorCol = 3;
      this.cursorRow = 1;
      this.floatingTexts = [];
      this.particles = [];
      this.valveLabels.clear();
      this.hazardSprites.clear();
      this.bgImage = this.add.image(0, 0, "lab_backdrop").setOrigin(0.5, 0.5).setDepth(0);
      this.boardGfx = this.add.graphics().setDepth(2);
      this.pulseGfx = this.add.graphics().setDepth(5);
      this.fxGfx = this.add.graphics().setDepth(8);
      this.sourceSprite = this.add.image(0, 0, "stem_cell_source").setDepth(4);
      const organKeys = {
        cardiac: "organ_heart",
        neural: "organ_neuron",
        blood: "organ_blood"
      };
      ["cardiac", "neural", "blood"].forEach((org) => {
        this.chamberSprites[org] = this.add.image(0, 0, organKeys[org]).setDepth(4);
        this.chamberLabels[org] = this.add.text(0, 0, "", {
          fontFamily: "ChakraPetch, sans-serif",
          fontSize: "13px",
          fontStyle: "bold",
          color: "#eef6ff",
          backgroundColor: "rgba(8, 13, 30, 0.82)",
          padding: { x: 6, y: 2 }
        }).setOrigin(0.5, 0).setDepth(7);
      });
      this.initBatchBoard(1);
      this.screen = "title";
      this.layoutBoard();
      this.onResizeBound = () => this.layoutBoard();
      this.scale.on("resize", this.onResizeBound);
      this.input.on("pointermove", (ptr) => {
        const cell = this.pixelToCell(ptr.x, ptr.y);
        if (cell) {
          this.hoverCol = cell.col;
          this.hoverRow = cell.row;
        } else {
          this.hoverCol = -1;
          this.hoverRow = -1;
        }
      });
      this.input.on("pointerdown", (ptr) => {
        this.audio.unlockAndStartBgm();
        if (this.screen !== "playing" || this.paused) return;
        const cell = this.pixelToCell(ptr.x, ptr.y);
        if (cell) {
          this.cursorCol = cell.col;
          this.cursorRow = cell.row;
          this.interactTile(cell.col, cell.row);
        }
      });
      this.input.keyboard?.on("keydown", (ev) => {
        if (this.screen === "title" && (ev.code === "Space" || ev.code === "Enter")) {
          this.startNewRun();
          return;
        }
        if (ev.code === "KeyM") {
          const muted = this.audio.toggleMute();
          this.ui.updateMuteButton(muted);
          return;
        }
        if (ev.code === "KeyP" && this.screen === "playing") {
          this.togglePause();
          return;
        }
        if (this.screen !== "playing" || this.paused) return;
        if (ev.code === "ArrowUp" || ev.code === "KeyW") {
          this.cursorRow = Math.max(0, this.cursorRow - 1);
        } else if (ev.code === "ArrowDown" || ev.code === "KeyS") {
          this.cursorRow = Math.min(GRID_ROWS - 1, this.cursorRow + 1);
        } else if (ev.code === "ArrowLeft" || ev.code === "KeyA") {
          this.cursorCol = Math.max(0, this.cursorCol - 1);
        } else if (ev.code === "ArrowRight" || ev.code === "KeyD") {
          this.cursorCol = Math.min(GRID_COLS - 1, this.cursorCol + 1);
        } else if (ev.code === "Space" || ev.code === "Enter") {
          this.audio.unlockAndStartBgm();
          this.interactTile(this.cursorCol, this.cursorRow);
        } else if (ev.code === "Digit1") {
          this.interactTile(2, 1);
        } else if (ev.code === "Digit2") {
          this.interactTile(3, 2);
        } else if (ev.code === "Digit3") {
          this.interactTile(4, 1);
        }
      });
      this.events.once("shutdown", () => {
        this.scale.off("resize", this.onResizeBound);
        if (this.unsubscribeAutoSave) {
          this.unsubscribeAutoSave();
          this.unsubscribeAutoSave = null;
        }
      });
      this.hydrateSave();
      this.ui.sync(this.getSnapshot());
    }
    async hydrateSave() {
      try {
        const saved = await loadState("stem_fate_save_v1", DEFAULT_SAVE);
        this.highScore = Number.isFinite(saved?.highScore) ? saved.highScore : 0;
        this.bestBatch = Number.isFinite(saved?.bestBatch) ? Math.max(1, saved.bestBatch) : 1;
      } catch {
        this.highScore = 0;
        this.bestBatch = 1;
      }
      this.ui.setReady(this.highScore, this.bestBatch);
      this.ui.updateMuteButton(this.audio.isMuted());
      this.unsubscribeAutoSave = registerAutoSave(
        () => ({
          stem_fate_save_v1: {
            schemaVersion: 1,
            highScore: Math.max(this.highScore, Math.floor(this.score)),
            bestBatch: Math.max(this.bestBatch, this.batch),
            totalOrgans: this.organsCompletedTotal
          }
        }),
        { intervalMs: 12e3 }
      );
    }
    persistRecords() {
      const newHigh = Math.max(this.highScore, Math.floor(this.score));
      const newBestBatch = Math.max(this.bestBatch, this.batch);
      this.highScore = newHigh;
      this.bestBatch = newBestBatch;
      void saveState("stem_fate_save_v1", {
        schemaVersion: 1,
        highScore: newHigh,
        bestBatch: newBestBatch,
        totalOrgans: this.organsCompletedTotal
      });
    }
    // --- Public API for UI and window.game ---
    startNewRun() {
      this.audio.unlockAndStartBgm();
      this.batch = 1;
      this.score = 0;
      this.credits = 0;
      this.maxReserves = 100;
      this.reserves = 100;
      this.tumorRisk = 0;
      this.organsCompletedTotal = 0;
      this.paused = false;
      this.fastMode = false;
      this.gameOverReason = "";
      this.upgrades = {
        rapidValves: 0,
        shieldedConduits: 0,
        growthHormones: 0,
        tumorSuppressor: 0
      };
      this.initBatchBoard(1);
      this.screen = "playing";
      this.ui.showToast("Batch 1 Started \u2014 Route pulses to target organs!", "info");
      this.ui.sync(this.getSnapshot());
    }
    nextBatch() {
      this.audio.unlockAndStartBgm();
      this.batch += 1;
      this.bestBatch = Math.max(this.bestBatch, this.batch);
      this.reserves = Math.min(this.maxReserves, this.reserves + 35);
      this.initBatchBoard(this.batch);
      this.screen = "playing";
      this.paused = false;
      this.persistRecords();
      this.ui.showToast(`Batch ${this.batch} \u2014 Watch for lab hazards!`, "info");
      this.ui.sync(this.getSnapshot());
    }
    buyUpgrade(id) {
      const def = UPGRADE_CATALOG.find((u) => u.id === id);
      if (!def) return false;
      const lvl = this.upgrades[id];
      const cost = def.baseCost + lvl * def.costStep;
      if (!def.isConsumable && lvl >= def.maxLevel || this.credits < cost) {
        return false;
      }
      this.credits -= cost;
      this.upgrades[id] += 1;
      if (id === "growthHormones") {
        this.maxReserves += 20;
        this.reserves = Math.min(this.maxReserves, this.reserves + 20);
      } else if (id === "tumorSuppressor") {
        this.tumorRisk = Math.max(0, this.tumorRisk - 30);
        this.reserves = Math.min(this.maxReserves, this.reserves + 30);
      }
      this.audio.playUpgrade();
      this.ui.showToast(`Installed: ${def.name}`, "good");
      this.ui.sync(this.getSnapshot());
      return true;
    }
    togglePause() {
      if (this.screen !== "playing") return;
      this.paused = !this.paused;
      this.ui.sync(this.getSnapshot());
    }
    setPaused(p) {
      this.paused = p;
      this.ui.sync(this.getSnapshot());
    }
    toggleSpeed() {
      this.fastMode = !this.fastMode;
      this.ui.sync(this.getSnapshot());
    }
    interactTile(col, row) {
      if (!isValidCoord(col, row)) return;
      const tile = this.grid[row][col];
      if (tile.kind === "pipe") {
        tile.rotation = (tile.rotation + 1) % 4;
        tile.pulseFlash = 0.7;
        this.audio.playRotate();
        navigator.vibrate?.(10);
      } else if (tile.kind === "valve") {
        if (tile.valveCooldown > 0) return;
        const curIdx = FACTOR_ORDER.indexOf(tile.factor ?? "cardiac");
        tile.factor = FACTOR_ORDER[(curIdx + 1) % FACTOR_ORDER.length];
        const baseCd = 0.75 * Math.pow(0.7, this.upgrades.rapidValves);
        tile.valveMaxCooldown = Math.max(0.15, baseCd);
        tile.valveCooldown = tile.valveMaxCooldown;
        tile.pulseFlash = 1;
        this.audio.playValve();
        navigator.vibrate?.(14);
        const pos = this.cellToPixel(col, row);
        this.spawnBurst(pos.x, pos.y, FACTOR_COLORS[tile.factor].hex, 10);
      }
    }
    getSnapshot() {
      return {
        screen: this.screen,
        score: Math.floor(this.score),
        highScore: Math.floor(this.highScore),
        credits: this.credits,
        batch: this.batch,
        lives: Math.max(0, Math.round(100 - this.tumorRisk)),
        reserves: Math.round(this.reserves),
        maxReserves: Math.round(this.maxReserves),
        tumorRisk: Math.round(this.tumorRisk),
        organsCompletedTotal: this.organsCompletedTotal,
        paused: this.paused,
        fastMode: this.fastMode,
        gameOverReason: this.gameOverReason,
        organs: this.organs.map((o) => ({ ...o })),
        upgrades: { ...this.upgrades },
        player: {
          cursorCol: this.cursorCol,
          cursorRow: this.cursorRow,
          activePulses: this.pulses.length
        }
      };
    }
    // Deterministic simulation step for playtest harness
    sim(seconds) {
      const step = 1 / 60;
      let remaining = Math.max(0, seconds);
      while (remaining > 0) {
        const dt = Math.min(step, remaining);
        this.stepSimulation(dt);
        remaining -= dt;
      }
      this.renderScene();
      this.ui.sync(this.getSnapshot());
    }
    // --- Board Setup & Layout ---
    initBatchBoard(batchNum) {
      this.grid = createBatchGrid(batchNum);
      this.pulses = [];
      this.emitTimer = 1;
      const cfg = getBatchConfig(batchNum);
      this.hazardTimer = batchNum === 1 ? 8.5 : Math.max(4.5, cfg.hazardInterval * 0.7);
      this.organs = ["cardiac", "neural", "blood"].map((type) => ({
        type,
        col: CHAMBER_POSITIONS[type].col,
        row: CHAMBER_POSITIONS[type].row,
        current: 0,
        target: cfg.targets[type],
        completed: false,
        pulseAnim: 0
      }));
      this.valveLabels.forEach((lbl) => lbl.destroy());
      this.valveLabels.clear();
      this.hazardSprites.forEach((spr) => spr.destroy());
      this.hazardSprites.clear();
      for (let r = 0; r < GRID_ROWS; r++) {
        for (let c = 0; c < GRID_COLS; c++) {
          const tile = this.grid[r][c];
          if (tile.kind === "valve") {
            const lbl = this.add.text(0, 0, "", {
              fontFamily: "ChakraPetch, sans-serif",
              fontSize: "11px",
              fontStyle: "bold",
              color: "#ffffff",
              stroke: "#060a18",
              strokeThickness: 3
            }).setOrigin(0.5, 0.5).setDepth(7);
            this.valveLabels.set(`${c},${r}`, lbl);
          }
        }
      }
      this.layoutBoard();
    }
    layoutBoard() {
      const w = this.scale.width;
      const h = this.scale.height;
      if (this.bgImage) {
        const scaleX = w / this.bgImage.width;
        const scaleY = h / this.bgImage.height;
        const bgScale = Math.max(scaleX, scaleY);
        this.bgImage.setPosition(w / 2, h / 2).setScale(bgScale);
      }
      const isShort = h < 460;
      const topSafe = isShort ? 58 : 82;
      const bottomSafe = isShort ? 22 : 58;
      const sideSafe = 24;
      const availW = Math.max(240, w - sideSafe * 2);
      const availH = Math.max(180, h - topSafe - bottomSafe);
      this.tileSize = Math.floor(Math.min(availW / GRID_COLS, availH / GRID_ROWS, 118));
      const boardW = this.tileSize * GRID_COLS;
      const boardH = this.tileSize * GRID_ROWS;
      this.boardX = Math.floor((w - boardW) / 2);
      this.boardY = Math.floor(topSafe + (availH - boardH) / 2);
      const srcPx = this.cellToPixel(SOURCE_POS.col, SOURCE_POS.row);
      const chamberScale = this.tileSize * 0.92 / 256;
      this.sourceSprite?.setPosition(srcPx.x, srcPx.y).setScale(chamberScale);
      ["cardiac", "neural", "blood"].forEach((org) => {
        const pos = CHAMBER_POSITIONS[org];
        const px = this.cellToPixel(pos.col, pos.row);
        this.chamberSprites[org]?.setPosition(px.x, px.y).setScale(chamberScale);
        const lbl = this.chamberLabels[org];
        if (lbl) {
          const fontSize = Math.max(11, Math.round(this.tileSize * 0.14));
          lbl.setFontSize(`${fontSize}px`);
          lbl.setPosition(px.x, px.y + this.tileSize * 0.44);
        }
      });
      this.valveLabels.forEach((lbl, key) => {
        const [cs, rs] = key.split(",");
        const px = this.cellToPixel(Number(cs), Number(rs));
        const fontSize = Math.max(10, Math.round(this.tileSize * 0.13));
        lbl.setFontSize(`${fontSize}px`);
        lbl.setPosition(px.x, px.y);
      });
      this.hazardSprites.forEach((spr, key) => {
        const [cs, rs] = key.split(",");
        const px = this.cellToPixel(Number(cs), Number(rs));
        spr.setPosition(px.x, px.y).setScale(this.tileSize * 0.62 / 256);
      });
    }
    cellToPixel(col, row) {
      return {
        x: this.boardX + (col + 0.5) * this.tileSize,
        y: this.boardY + (row + 0.5) * this.tileSize
      };
    }
    pixelToCell(x, y) {
      const col = Math.floor((x - this.boardX) / this.tileSize);
      const row = Math.floor((y - this.boardY) / this.tileSize);
      if (!isValidCoord(col, row)) return null;
      return { col, row };
    }
    // --- Main Loop ---
    update(_time, delta) {
      const dt = Math.min(0.05, delta / 1e3);
      this.pollGamepad(dt);
      this.stepSimulation(dt);
      this.renderScene();
      this.ui.sync(this.getSnapshot());
    }
    pollGamepad(dt) {
      if (this.gamepadCooldown > 0) this.gamepadCooldown -= dt;
      const pads = navigator.getGamepads?.();
      if (!pads) return;
      const pad = pads[0];
      if (!pad) return;
      const aPressed = Boolean(pad.buttons[0]?.pressed);
      if (aPressed && !this.lastGamepadA) {
        if (this.screen === "title") {
          this.startNewRun();
        } else if (this.screen === "playing" && !this.paused) {
          this.interactTile(this.cursorCol, this.cursorRow);
        } else if (this.screen === "gameover") {
          this.startNewRun();
        }
      }
      this.lastGamepadA = aPressed;
      if (this.screen !== "playing" || this.paused || this.gamepadCooldown > 0) return;
      const ax = pad.axes[0] ?? 0;
      const ay = pad.axes[1] ?? 0;
      let moved = false;
      if (ax < -0.5 || pad.buttons[14]?.pressed) {
        this.cursorCol = Math.max(0, this.cursorCol - 1);
        moved = true;
      } else if (ax > 0.5 || pad.buttons[15]?.pressed) {
        this.cursorCol = Math.min(GRID_COLS - 1, this.cursorCol + 1);
        moved = true;
      } else if (ay < -0.5 || pad.buttons[12]?.pressed) {
        this.cursorRow = Math.max(0, this.cursorRow - 1);
        moved = true;
      } else if (ay > 0.5 || pad.buttons[13]?.pressed) {
        this.cursorRow = Math.min(GRID_ROWS - 1, this.cursorRow + 1);
        moved = true;
      }
      if (moved) this.gamepadCooldown = 0.18;
    }
    stepSimulation(rawDt) {
      this.animTime += rawDt;
      for (let r = 0; r < GRID_ROWS; r++) {
        for (let c = 0; c < GRID_COLS; c++) {
          const tile = this.grid[r][c];
          const targetAngle = tile.rotation * 90;
          let diff = targetAngle - tile.visualAngle;
          while (diff < -180) diff += 360;
          while (diff > 180) diff -= 360;
          tile.visualAngle += diff * Math.min(1, rawDt * 18);
          if (Math.abs(diff) < 0.3) tile.visualAngle = targetAngle;
          if (tile.pulseFlash > 0) {
            tile.pulseFlash = Math.max(0, tile.pulseFlash - rawDt * 2.4);
          }
        }
      }
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.life -= rawDt;
        p.x += p.vx * rawDt;
        p.y += p.vy * rawDt;
        p.vx *= 0.94;
        p.vy *= 0.94;
        if (p.life <= 0) this.particles.splice(i, 1);
      }
      for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
        const ft = this.floatingTexts[i];
        ft.life -= rawDt;
        ft.y += ft.vy * rawDt;
        ft.text.setPosition(ft.x, ft.y);
        ft.text.setAlpha(Math.max(0, Math.min(1, ft.life / (ft.maxLife * 0.45))));
        if (ft.life <= 0) {
          ft.text.destroy();
          this.floatingTexts.splice(i, 1);
        }
      }
      const chamberBaseScale = this.tileSize * 0.92 / 256;
      const breath = 1 + Math.sin(this.animTime * 2.4) * 0.035;
      this.sourceSprite?.setScale(chamberBaseScale * breath);
      this.sourceSprite?.setRotation(this.animTime * 0.14);
      for (const org of this.organs) {
        if (org.pulseAnim > 0) {
          org.pulseAnim = Math.max(0, org.pulseAnim - rawDt * 3);
        }
        const pop = 1 + Math.sin(org.pulseAnim * Math.PI) * 0.16;
        const idle = 1 + Math.sin(this.animTime * 2.8 + org.col) * 0.025;
        this.chamberSprites[org.type]?.setScale(chamberBaseScale * pop * idle);
      }
      if (this.screen !== "playing" || this.paused) {
        return;
      }
      const dt = rawDt * (this.fastMode ? 1.6 : 1);
      const cfg = getBatchConfig(this.batch);
      let activeHazardCount = 0;
      for (let r = 0; r < GRID_ROWS; r++) {
        for (let c = 0; c < GRID_COLS; c++) {
          const tile = this.grid[r][c];
          if (tile.valveCooldown > 0) {
            tile.valveCooldown = Math.max(0, tile.valveCooldown - dt);
          }
          if (tile.hazard) {
            activeHazardCount++;
            if (tile.hazard.warningTime > 0) {
              tile.hazard.warningTime -= dt;
              if (tile.hazard.warningTime <= 0) {
                tile.hazard.warningTime = 0;
                this.spawnHazardSprite(c, r, tile.hazard.type);
              }
            } else {
              tile.hazard.duration -= dt;
              if (tile.hazard.duration <= 0) {
                tile.hazard = null;
                this.removeHazardSprite(c, r);
              }
            }
          }
        }
      }
      this.hazardTimer -= dt;
      if (this.hazardTimer <= 0 && activeHazardCount < cfg.maxActiveHazards) {
        this.spawnRandomHazard();
        this.hazardTimer = cfg.hazardInterval;
      }
      this.emitTimer -= dt;
      if (this.emitTimer <= 0) {
        this.emitPulse();
        this.emitTimer = cfg.emitInterval;
      }
      this.updatePulses(dt, cfg.pulseSpeed);
      if (this.tumorRisk >= 100) {
        this.triggerGameOver("Uncontrolled tumor mutations reached 100% instability.");
      } else if (this.reserves <= 0) {
        this.triggerGameOver("Chemical growth-factor reserves were completely exhausted.");
      }
    }
    emitPulse() {
      const nextCol = SOURCE_POS.col;
      const nextRow = SOURCE_POS.row + 1;
      const targetTile = this.grid[nextRow][nextCol];
      this.reserves = Math.max(0, this.reserves - 3);
      const srcPx = this.cellToPixel(SOURCE_POS.col, SOURCE_POS.row);
      if (!tileHasPort(targetTile, 0) || isTileBlockedByHazard(targetTile)) {
        this.handlePulseLeak(srcPx.x, srcPx.y + this.tileSize * 0.45, "OUTLET BLOCKED");
        return;
      }
      this.pulses.push({
        id: this.nextPulseId++,
        col: nextCol,
        row: nextRow,
        entryDir: 0,
        // entered from top
        exitDir: null,
        progress: 0,
        factor: "pluripotent",
        speedMul: 1,
        crossedCenter: false,
        trail: [{ x: srcPx.x, y: srcPx.y + this.tileSize * 0.4 }],
        age: 0
      });
      this.spawnBurst(srcPx.x, srcPx.y + this.tileSize * 0.35, FACTOR_COLORS.pluripotent.hex, 6);
    }
    updatePulses(dt, baseSpeed) {
      for (let i = this.pulses.length - 1; i >= 0; i--) {
        const p = this.pulses[i];
        p.age += dt;
        const tile = this.grid[p.row][p.col];
        if (isTileBlockedByHazard(tile)) {
          const pos = this.getPulsePixelPos(p);
          this.handlePulseLeak(pos.x, pos.y, "ENZYME BLOCK");
          this.pulses.splice(i, 1);
          continue;
        }
        const prevProgress = p.progress;
        p.progress += baseSpeed * p.speedMul * dt;
        if (!p.crossedCenter && p.progress >= 0.5 && prevProgress < 0.5) {
          p.crossedCenter = true;
          tile.pulseFlash = Math.max(tile.pulseFlash, 0.85);
          if (tile.hazard && tile.hazard.warningTime <= 0) {
            if (tile.hazard.type === "radiation") {
              p.factor = "tumor";
              const pos = this.cellToPixel(p.col, p.row);
              this.spawnFloatingText(pos.x, pos.y - 10, "IRRADIATED!", "#ffca63");
              this.audio.playTumorWarn();
            } else if (tile.hazard.type === "temp") {
              p.speedMul = 1.85;
              const pos = this.cellToPixel(p.col, p.row);
              this.spawnFloatingText(pos.x, pos.y - 10, "THERMAL SURGE!", "#ff6b9e");
            }
          }
          if (tile.kind === "valve" && tile.factor && p.factor !== "tumor") {
            p.factor = tile.factor;
            const pos = this.cellToPixel(p.col, p.row);
            this.spawnBurst(pos.x, pos.y, FACTOR_COLORS[tile.factor].hex, 8);
          }
          if (tile.kind === "chamber") {
            this.handleChamberArrival(p, tile);
            this.pulses.splice(i, 1);
            continue;
          }
          const openDirs = getOpenDirs(tile).filter((d) => d !== p.entryDir);
          if (openDirs.length === 0) {
            const pos = this.cellToPixel(p.col, p.row);
            this.handlePulseLeak(pos.x, pos.y, "DEAD END");
            this.pulses.splice(i, 1);
            continue;
          }
          const connectedDirs = openDirs.filter((d) => {
            const { dc, dr } = dirDelta(d);
            const nc = p.col + dc;
            const nr = p.row + dr;
            if (!isValidCoord(nc, nr)) return false;
            const nTile = this.grid[nr][nc];
            if (nTile.kind === "empty" || nTile.kind === "source") return false;
            if (isTileBlockedByHazard(nTile)) return false;
            return tileHasPort(nTile, oppositeDir(d));
          });
          const candidates = connectedDirs.length > 0 ? connectedDirs : openDirs;
          if (candidates.length === 1) {
            p.exitDir = candidates[0];
          } else {
            const idx = tile.teeToggle % candidates.length;
            tile.teeToggle = (tile.teeToggle + 1) % candidates.length;
            p.exitDir = candidates[idx];
          }
        }
        const pxPos = this.getPulsePixelPos(p);
        p.trail.push(pxPos);
        if (p.trail.length > 14) p.trail.shift();
        if (p.progress >= 1) {
          if (p.exitDir === null) {
            this.pulses.splice(i, 1);
            continue;
          }
          const { dc, dr } = dirDelta(p.exitDir);
          const nc = p.col + dc;
          const nr = p.row + dr;
          if (!isValidCoord(nc, nr)) {
            this.handlePulseLeak(pxPos.x, pxPos.y, "SPILL");
            this.pulses.splice(i, 1);
            continue;
          }
          const nextTile = this.grid[nr][nc];
          const nextEntry = oppositeDir(p.exitDir);
          if (nextTile.kind === "empty" || nextTile.kind === "source" || isTileBlockedByHazard(nextTile) || !tileHasPort(nextTile, nextEntry)) {
            this.handlePulseLeak(pxPos.x, pxPos.y, "LEAK");
            this.pulses.splice(i, 1);
            continue;
          }
          p.col = nc;
          p.row = nr;
          p.entryDir = nextEntry;
          p.exitDir = null;
          p.progress -= 1;
          p.crossedCenter = false;
        }
      }
    }
    handleChamberArrival(pulse, tile) {
      const organ = this.organs.find((o) => o.type === tile.factor);
      const pos = this.cellToPixel(tile.col, tile.row);
      if (!organ) return;
      organ.pulseAnim = 1;
      if (pulse.factor === organ.type) {
        const growthAmount = 1 + this.upgrades.growthHormones * 0.25;
        this.reserves = Math.min(this.maxReserves, this.reserves + 6);
        this.score += 100;
        this.credits += 8;
        if (!organ.completed) {
          organ.current = Math.min(organ.target, organ.current + growthAmount);
          this.spawnBurst(pos.x, pos.y, FACTOR_COLORS[organ.type].hex, 16);
          this.spawnFloatingText(
            pos.x,
            pos.y - 16,
            `${FACTOR_COLORS[organ.type].short} +${growthAmount.toFixed(growthAmount % 1 ? 2 : 0)}`,
            FACTOR_COLORS[organ.type].css
          );
          this.audio.playPulseHit();
          if (organ.current >= organ.target) {
            organ.completed = true;
            organ.current = organ.target;
            this.organsCompletedTotal += 1;
            this.score += 300;
            this.credits += 25;
            this.tumorRisk = Math.max(0, this.tumorRisk - 12);
            this.reserves = Math.min(this.maxReserves, this.reserves + 15);
            this.spawnBurst(pos.x, pos.y, FACTOR_COLORS[organ.type].hex, 28);
            this.spawnFloatingText(pos.x, pos.y - 28, "ORGAN GROWN!", "#5ef2c0");
            this.audio.playOrganComplete();
            this.ui.showToast(`${FACTOR_COLORS[organ.type].label} tissue complete! (-12% Tumor Risk)`, "good");
            this.checkBatchComplete();
          }
        } else {
          this.score += 40;
          this.credits += 4;
          this.spawnBurst(pos.x, pos.y, FACTOR_COLORS[organ.type].hex, 10);
          this.spawnFloatingText(pos.x, pos.y - 16, "STABILIZED +40", "#67f3ff");
          this.audio.playPulseHit();
        }
      } else {
        const shieldFactor = Math.pow(0.8, this.upgrades.shieldedConduits);
        const tumorAdd = Math.round((pulse.factor === "tumor" ? 18 : 13) * shieldFactor);
        const reserveLoss = Math.round(9 * shieldFactor);
        this.tumorRisk = Math.min(100, this.tumorRisk + tumorAdd);
        this.reserves = Math.max(0, this.reserves - reserveLoss);
        this.spawnBurst(pos.x, pos.y, FACTOR_COLORS.tumor.hex, 18);
        const msg = pulse.factor === "tumor" ? `TUMOR +${tumorAdd}%` : pulse.factor === "pluripotent" ? `UNTAGGED! +${tumorAdd}%` : `WRONG FACTOR! +${tumorAdd}%`;
        this.spawnFloatingText(pos.x, pos.y - 18, msg, "#ff4f79");
        this.audio.playTumorWarn();
        navigator.vibrate?.(25);
      }
    }
    handlePulseLeak(x, y, label) {
      const shieldFactor = Math.pow(0.8, this.upgrades.shieldedConduits);
      const tumorAdd = Math.round(9 * shieldFactor);
      const reserveLoss = Math.round(8 * shieldFactor);
      this.tumorRisk = Math.min(100, this.tumorRisk + tumorAdd);
      this.reserves = Math.max(0, this.reserves - reserveLoss);
      this.spawnBurst(x, y, 16734846, 12);
      this.spawnFloatingText(x, y - 10, `${label} +${tumorAdd}%`, "#ff7ea8");
      this.audio.playTumorWarn();
    }
    checkBatchComplete() {
      if (this.organs.every((o) => o.completed)) {
        const safetyBonus = Math.max(10, Math.round((100 - this.tumorRisk) * 0.35));
        this.credits += safetyBonus;
        this.score += safetyBonus * 10;
        this.pulses = [];
        this.screen = "shop";
        this.persistRecords();
        this.ui.showToast(`Batch ${this.batch} Complete! +${safetyBonus} Safety Bonus Credits`, "good");
        this.ui.sync(this.getSnapshot());
      }
    }
    triggerGameOver(reason) {
      if (this.screen === "gameover") return;
      this.screen = "gameover";
      this.gameOverReason = reason;
      this.pulses = [];
      this.persistRecords();
      this.audio.playGameOver();
      this.ui.sync(this.getSnapshot());
    }
    // --- Dynamic Hazards ---
    spawnRandomHazard() {
      const candidates = [];
      for (let r = 1; r <= 3; r++) {
        for (let c = 0; c < GRID_COLS; c++) {
          if (c === 3 && r === 1) continue;
          const tile = this.grid[r][c];
          if (tile.kind === "pipe" && !tile.hazard) {
            candidates.push(tile);
          }
        }
      }
      if (candidates.length === 0) return;
      const chosen = candidates[Math.floor(Math.random() * candidates.length)];
      const types = ["radiation", "enzyme", "temp"];
      const type = types[Math.floor(Math.random() * types.length)];
      const baseDur = (7.5 + Math.min(4, this.batch * 0.6)) * Math.pow(0.75, this.upgrades.shieldedConduits);
      chosen.hazard = {
        type,
        warningTime: 1.9,
        duration: baseDur,
        maxDuration: baseDur
      };
      this.audio.playHazard();
      this.ui.showToast(`${HAZARD_META[type].label}: ${HAZARD_META[type].hint}`, "warn");
    }
    spawnHazardSprite(col, row, type) {
      const key = `${col},${row}`;
      this.removeHazardSprite(col, row);
      const px = this.cellToPixel(col, row);
      const spr = this.add.sprite(px.x, px.y, "hazards", HAZARD_META[type].frame).setScale(this.tileSize * 0.62 / 256).setDepth(6);
      this.hazardSprites.set(key, spr);
    }
    removeHazardSprite(col, row) {
      const key = `${col},${row}`;
      const spr = this.hazardSprites.get(key);
      if (spr) {
        spr.destroy();
        this.hazardSprites.delete(key);
      }
    }
    // --- Rendering ---
    getPulsePixelPos(p) {
      const center = this.cellToPixel(p.col, p.row);
      const half = this.tileSize * 0.5;
      if (p.progress <= 0.5) {
        const t = p.progress / 0.5;
        const d = dirDelta(p.entryDir);
        const startX = center.x + d.dc * half;
        const startY = center.y + d.dr * half;
        return {
          x: import_phaser.default.Math.Linear(startX, center.x, t),
          y: import_phaser.default.Math.Linear(startY, center.y, t)
        };
      } else {
        const t = (p.progress - 0.5) / 0.5;
        const exitDir = p.exitDir ?? oppositeDir(p.entryDir);
        const d = dirDelta(exitDir);
        const endX = center.x + d.dc * half;
        const endY = center.y + d.dr * half;
        return {
          x: import_phaser.default.Math.Linear(center.x, endX, t),
          y: import_phaser.default.Math.Linear(center.y, endY, t)
        };
      }
    }
    renderScene() {
      this.boardGfx.clear();
      this.pulseGfx.clear();
      this.fxGfx.clear();
      const s = this.tileSize;
      const half = s * 0.5;
      this.boardGfx.fillStyle(462114, 0.58);
      this.boardGfx.fillRoundedRect(
        this.boardX - 12,
        this.boardY - 12,
        GRID_COLS * s + 24,
        GRID_ROWS * s + 34,
        18
      );
      this.boardGfx.lineStyle(1.5, 6812671, 0.22);
      this.boardGfx.strokeRoundedRect(
        this.boardX - 12,
        this.boardY - 12,
        GRID_COLS * s + 24,
        GRID_ROWS * s + 34,
        18
      );
      for (let r = 0; r < GRID_ROWS; r++) {
        for (let c = 0; c < GRID_COLS; c++) {
          const tile = this.grid[r][c];
          const px = this.cellToPixel(c, r);
          if (tile.kind === "empty") continue;
          if (tile.kind === "pipe" || tile.kind === "valve") {
            const isHovered = this.screen === "playing" && (c === this.hoverCol && r === this.hoverRow || c === this.cursorCol && r === this.cursorRow);
            this.boardGfx.fillStyle(923960, isHovered ? 0.85 : 0.55);
            this.boardGfx.fillRoundedRect(px.x - half + 4, px.y - half + 4, s - 8, s - 8, 12);
            if (isHovered) {
              this.boardGfx.lineStyle(2, 6812671, 0.85);
              this.boardGfx.strokeRoundedRect(px.x - half + 4, px.y - half + 4, s - 8, s - 8, 12);
            } else {
              this.boardGfx.lineStyle(1, 8042751, 0.14);
              this.boardGfx.strokeRoundedRect(px.x - half + 4, px.y - half + 4, s - 8, s - 8, 12);
            }
            this.drawPipeConduit(tile, px.x, px.y, s);
          }
          if (tile.kind === "source") {
            const cfg = getBatchConfig(this.batch);
            const charge = this.screen === "playing" ? Math.max(0, Math.min(1, 1 - this.emitTimer / cfg.emitInterval)) : (Math.sin(this.animTime * 2) + 1) * 0.5;
            this.boardGfx.lineStyle(Math.max(8, s * 0.16), 1451855, 1);
            this.boardGfx.lineBetween(px.x, px.y + half * 0.55, px.x, px.y + half);
            this.boardGfx.lineStyle(Math.max(4, s * 0.08), 8255231, 0.85);
            this.boardGfx.lineBetween(px.x, px.y + half * 0.55, px.x, px.y + half);
            this.fxGfx.lineStyle(3.5, 8255231, 0.9);
            this.fxGfx.beginPath();
            this.fxGfx.arc(
              px.x,
              px.y,
              s * 0.48,
              -Math.PI / 2,
              -Math.PI / 2 + Math.PI * 2 * charge,
              false
            );
            this.fxGfx.strokePath();
          }
          if (tile.kind === "chamber" && tile.factor) {
            const organ = this.organs.find((o) => o.type === tile.factor);
            if (organ) {
              const colInfo = FACTOR_COLORS[organ.type];
              const frac = Math.min(1, organ.current / Math.max(1, organ.target));
              this.boardGfx.lineStyle(Math.max(8, s * 0.16), 1451855, 1);
              this.boardGfx.lineBetween(px.x, px.y - half, px.x, px.y - half * 0.55);
              this.boardGfx.lineStyle(Math.max(4, s * 0.08), colInfo.hex, 0.85);
              this.boardGfx.lineBetween(px.x, px.y - half, px.x, px.y - half * 0.55);
              this.fxGfx.lineStyle(3, colInfo.hex, 0.22);
              this.fxGfx.strokeCircle(px.x, px.y, s * 0.48);
              if (frac > 0) {
                this.fxGfx.lineStyle(4, colInfo.hex, 0.95);
                this.fxGfx.beginPath();
                this.fxGfx.arc(
                  px.x,
                  px.y,
                  s * 0.48,
                  -Math.PI / 2,
                  -Math.PI / 2 + Math.PI * 2 * frac,
                  false
                );
                this.fxGfx.strokePath();
              }
              const lbl = this.chamberLabels[organ.type];
              if (lbl) {
                const curDisp = Number.isInteger(organ.current) ? `${organ.current}` : organ.current.toFixed(1);
                lbl.setText(
                  organ.completed ? `\u2713 ${colInfo.short}` : `${colInfo.short} ${curDisp}/${organ.target}`
                );
                lbl.setColor(organ.completed ? "#5ef2c0" : colInfo.css);
              }
            }
          }
          if (tile.hazard) {
            const meta = HAZARD_META[tile.hazard.type];
            if (tile.hazard.warningTime > 0) {
              const blink = 0.45 + 0.55 * Math.abs(Math.sin(this.animTime * 11));
              this.fxGfx.lineStyle(3, meta.color, blink);
              this.fxGfx.strokeCircle(px.x, px.y, s * 0.36);
              this.fxGfx.fillStyle(meta.color, 0.16 * blink);
              this.fxGfx.fillCircle(px.x, px.y, s * 0.36);
            } else {
              const frac = Math.max(0, tile.hazard.duration / tile.hazard.maxDuration);
              this.fxGfx.lineStyle(3, meta.color, 0.85);
              this.fxGfx.beginPath();
              this.fxGfx.arc(
                px.x,
                px.y,
                s * 0.42,
                -Math.PI / 2,
                -Math.PI / 2 + Math.PI * 2 * frac,
                false
              );
              this.fxGfx.strokePath();
              const spr = this.hazardSprites.get(`${c},${r}`);
              if (spr) {
                spr.setRotation(
                  tile.hazard.type === "radiation" ? this.animTime * 1.4 : Math.sin(this.animTime * 4) * 0.12
                );
              }
            }
          }
        }
      }
      for (const p of this.pulses) {
        this.drawPulse(p);
      }
      for (const pt of this.particles) {
        const alpha = Math.max(0, pt.life / pt.maxLife);
        this.fxGfx.fillStyle(pt.color, alpha);
        this.fxGfx.fillCircle(pt.x, pt.y, pt.radius * (0.5 + 0.5 * alpha));
      }
    }
    drawPipeConduit(tile, cx, cy, s) {
      const rad = import_phaser.default.Math.DegToRad(tile.visualAngle);
      const half = s * 0.5;
      const outerW = Math.max(12, s * 0.24);
      const innerW = Math.max(5, s * 0.1);
      const baseDirs = tile.shape === "straight" ? [0, 2] : tile.shape === "elbow" ? [0, 1] : tile.shape === "tee" ? [1, 2, 3] : [0, 1, 2, 3];
      const dirToVec = (d) => {
        const a = (d - 1) * (Math.PI / 2) + rad;
        return { x: Math.cos(a), y: Math.sin(a) };
      };
      const isValve = tile.kind === "valve";
      const glowColor = isValve && tile.factor ? FACTOR_COLORS[tile.factor].hex : 6812671;
      const glowAlpha = 0.45 + tile.pulseFlash * 0.5;
      this.boardGfx.lineStyle(outerW, 1583959, 0.95);
      for (const d of baseDirs) {
        const v = dirToVec(d);
        this.boardGfx.lineBetween(cx, cy, cx + v.x * half, cy + v.y * half);
      }
      this.boardGfx.fillStyle(1583959, 1);
      this.boardGfx.fillCircle(cx, cy, outerW * 0.55);
      this.boardGfx.lineStyle(innerW, glowColor, glowAlpha);
      for (const d of baseDirs) {
        const v = dirToVec(d);
        this.boardGfx.lineBetween(cx, cy, cx + v.x * half, cy + v.y * half);
      }
      this.boardGfx.fillStyle(glowColor, Math.min(1, glowAlpha + 0.15));
      this.boardGfx.fillCircle(cx, cy, innerW * 0.65);
      if (isValve && tile.factor) {
        const colHex = FACTOR_COLORS[tile.factor].hex;
        const rOuter = s * 0.31;
        this.boardGfx.fillStyle(726064, 0.96);
        this.boardGfx.fillCircle(cx, cy, rOuter);
        this.boardGfx.lineStyle(3, colHex, 0.95);
        this.boardGfx.strokeCircle(cx, cy, rOuter);
        if (tile.valveCooldown > 0) {
          const cdFrac = tile.valveCooldown / Math.max(0.01, tile.valveMaxCooldown);
          this.fxGfx.lineStyle(3, 16777215, 0.75);
          this.fxGfx.beginPath();
          this.fxGfx.arc(
            cx,
            cy,
            rOuter + 4,
            -Math.PI / 2,
            -Math.PI / 2 + Math.PI * 2 * cdFrac,
            false
          );
          this.fxGfx.strokePath();
        }
        const lbl = this.valveLabels.get(`${tile.col},${tile.row}`);
        if (lbl) {
          lbl.setText(FACTOR_COLORS[tile.factor].short);
          lbl.setColor(FACTOR_COLORS[tile.factor].css);
        }
      }
    }
    drawPulse(p) {
      const colHex = FACTOR_COLORS[p.factor].hex;
      const pos = this.getPulsePixelPos(p);
      const r = Math.max(7, this.tileSize * 0.115);
      for (let i = 1; i < p.trail.length; i++) {
        const t = i / p.trail.length;
        this.pulseGfx.lineStyle(r * 1.3 * t, colHex, t * 0.42);
        this.pulseGfx.lineBetween(
          p.trail[i - 1].x,
          p.trail[i - 1].y,
          p.trail[i].x,
          p.trail[i].y
        );
      }
      this.pulseGfx.fillStyle(colHex, 0.28);
      this.pulseGfx.fillCircle(pos.x, pos.y, r * 1.85);
      this.pulseGfx.fillStyle(colHex, 1);
      if (p.factor === "cardiac") {
        const pulseR = r * (1 + Math.sin(this.animTime * 14) * 0.16);
        this.pulseGfx.fillPoints(
          [
            new import_phaser.default.Math.Vector2(pos.x, pos.y - pulseR * 1.25),
            new import_phaser.default.Math.Vector2(pos.x + pulseR * 1.15, pos.y),
            new import_phaser.default.Math.Vector2(pos.x, pos.y + pulseR * 1.25),
            new import_phaser.default.Math.Vector2(pos.x - pulseR * 1.15, pos.y)
          ],
          true
        );
      } else if (p.factor === "neural") {
        const pts = [];
        const spin = this.animTime * 4;
        for (let k = 0; k < 8; k++) {
          const ang = spin + k * Math.PI / 4;
          const rad = k % 2 === 0 ? r * 1.45 : r * 0.55;
          pts.push(new import_phaser.default.Math.Vector2(pos.x + Math.cos(ang) * rad, pos.y + Math.sin(ang) * rad));
        }
        this.pulseGfx.fillPoints(pts, true);
      } else if (p.factor === "blood") {
        this.pulseGfx.fillCircle(pos.x, pos.y, r * 1.15);
        this.pulseGfx.fillStyle(726579, 0.85);
        this.pulseGfx.fillCircle(pos.x, pos.y, r * 0.45);
      } else if (p.factor === "tumor") {
        const pts = [];
        const spin = this.animTime * 8;
        for (let k = 0; k < 10; k++) {
          const ang = spin + k * Math.PI / 5;
          const rad = k % 2 === 0 ? r * 1.45 : r * 0.65;
          pts.push(new import_phaser.default.Math.Vector2(pos.x + Math.cos(ang) * rad, pos.y + Math.sin(ang) * rad));
        }
        this.pulseGfx.fillPoints(pts, true);
      } else {
        const pts = [];
        const spin = this.animTime * 2.2;
        for (let k = 0; k < 6; k++) {
          const ang = spin + k * Math.PI / 3;
          pts.push(new import_phaser.default.Math.Vector2(pos.x + Math.cos(ang) * r * 1.15, pos.y + Math.sin(ang) * r * 1.15));
        }
        this.pulseGfx.fillPoints(pts, true);
      }
      this.pulseGfx.fillStyle(16777215, 0.9);
      this.pulseGfx.fillCircle(pos.x, pos.y, r * 0.35);
    }
    spawnBurst(x, y, color, count) {
      for (let i = 0; i < count; i++) {
        const ang = Math.PI * 2 * i / count + (Math.random() - 0.5) * 0.4;
        const spd = 45 + Math.random() * 95;
        this.particles.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          radius: 2.5 + Math.random() * 3,
          color,
          life: 0.45 + Math.random() * 0.25,
          maxLife: 0.7
        });
      }
    }
    spawnFloatingText(x, y, message, colorCss) {
      const txt = this.add.text(x, y, message, {
        fontFamily: "ChakraPetch, sans-serif",
        fontSize: "14px",
        fontStyle: "bold",
        color: colorCss,
        stroke: "#060a18",
        strokeThickness: 4
      }).setOrigin(0.5, 0.5).setDepth(9);
      this.floatingTexts.push({
        x,
        y,
        vy: -36,
        life: 0.95,
        maxLife: 0.95,
        text: txt
      });
    }
  };

  // src/ui.ts
  var LabUI = class {
    hudTop = document.getElementById("hud-top");
    hudBottom = document.getElementById("hud-bottom");
    hudBatch = document.getElementById("hud-batch");
    hudScore = document.getElementById("hud-score");
    hudCredits = document.getElementById("hud-credits");
    hudReservesTxt = document.getElementById("hud-reserves-txt");
    hudReservesBar = document.getElementById("hud-reserves-bar");
    hudTumorTxt = document.getElementById("hud-tumor-txt");
    hudTumorBar = document.getElementById("hud-tumor-bar");
    btnSpeed = document.getElementById("btn-speed");
    btnPause = document.getElementById("btn-pause");
    btnMute = document.getElementById("btn-mute");
    modalTitle = document.getElementById("modal-title");
    btnStart = document.getElementById("btn-start");
    titleBest = document.getElementById("title-best");
    modalShop = document.getElementById("modal-shop");
    shopTitle = document.getElementById("shop-title");
    shopCredits = document.getElementById("shop-credits");
    shopTumor = document.getElementById("shop-tumor");
    shopReserves = document.getElementById("shop-reserves");
    upgradeList = document.getElementById("upgrade-list");
    btnNextBatch = document.getElementById("btn-next-batch");
    modalGameOver = document.getElementById("modal-gameover");
    gameoverTitle = document.getElementById("gameover-title");
    gameoverReason = document.getElementById("gameover-reason");
    goScore = document.getElementById("go-score");
    goOrgans = document.getElementById("go-organs");
    goBest = document.getElementById("go-best");
    btnRetry = document.getElementById("btn-retry");
    toastEl = document.getElementById("toast-banner");
    toastTimer = null;
    handlers;
    lastScreen = "";
    lastShopSignature = "";
    constructor(handlers) {
      this.handlers = handlers;
      this.applyDeviceCopy();
      this.btnStart.addEventListener("click", () => {
        if (!this.btnStart.disabled) {
          this.handlers.onStart();
        }
      });
      this.btnRetry.addEventListener("click", () => {
        this.handlers.onRetry();
      });
      this.btnNextBatch.addEventListener("click", () => {
        this.handlers.onNextBatch();
      });
      this.btnPause.addEventListener("click", () => {
        this.handlers.onTogglePause();
      });
      this.btnSpeed.addEventListener("click", () => {
        this.handlers.onToggleSpeed();
      });
      this.btnMute.addEventListener("click", () => {
        const muted = this.handlers.onToggleMute();
        this.updateMuteButton(muted);
      });
    }
    applyDeviceCopy() {
      const isCoarse = window.matchMedia?.("(pointer: coarse)").matches ?? false;
      const hint = document.getElementById("control-hint");
      const titlePipes = document.getElementById("title-hint-pipes");
      const titleValves = document.getElementById("title-hint-valves");
      if (isCoarse) {
        if (hint) hint.textContent = "Tap pipes to rotate \u2022 Tap valves to switch Growth Factor";
        if (titlePipes) titlePipes.textContent = "Tap pipes to rotate 90\xB0 and open branching conduits.";
        if (titleValves) titleValves.textContent = "Tap valves to cycle Cardiac, Neural, or Blood factors.";
      }
    }
    setReady(highScore, bestBatch) {
      this.btnStart.disabled = false;
      this.btnStart.textContent = "Start Lab";
      if (highScore > 0) {
        this.titleBest.textContent = `Best Score: ${highScore.toLocaleString()} \u2022 Highest Batch: ${bestBatch}`;
      } else {
        this.titleBest.textContent = "Click or tap Start Lab to begin differentiation";
      }
    }
    updateMuteButton(muted) {
      this.btnMute.textContent = muted ? "Muted" : "SFX On";
    }
    showToast(message, tone = "info") {
      this.toastEl.textContent = message;
      this.toastEl.classList.remove("warn", "good", "show");
      if (tone === "warn") this.toastEl.classList.add("warn");
      if (tone === "good") this.toastEl.classList.add("good");
      void this.toastEl.offsetWidth;
      this.toastEl.classList.add("show");
      if (this.toastTimer !== null) {
        window.clearTimeout(this.toastTimer);
      }
      this.toastTimer = window.setTimeout(() => {
        this.toastEl.classList.remove("show");
      }, 2400);
    }
    sync(state) {
      const showHud = state.screen === "playing" || state.screen === "shop";
      this.hudTop.classList.toggle("visible", showHud);
      this.hudBottom.classList.toggle("visible", state.screen === "playing");
      this.hudBatch.textContent = `${state.batch}`;
      this.hudScore.textContent = `${Math.floor(state.score).toLocaleString()}`;
      this.hudCredits.textContent = `${state.credits}`;
      const resVal = Math.max(0, Math.round(state.reserves));
      const resMax = Math.max(1, Math.round(state.maxReserves));
      const resPct = Math.max(0, Math.min(100, resVal / resMax * 100));
      this.hudReservesTxt.textContent = `${resVal} / ${resMax}`;
      this.hudReservesBar.style.width = `${resPct}%`;
      const tumorPct = Math.max(0, Math.min(100, Math.round(state.tumorRisk)));
      this.hudTumorTxt.textContent = `${tumorPct}%`;
      this.hudTumorBar.style.width = `${tumorPct}%`;
      this.btnPause.textContent = state.paused ? "Resume" : "Pause";
      this.btnSpeed.textContent = state.fastMode ? "1.6x" : "1x";
      if (state.screen !== this.lastScreen) {
        this.lastScreen = state.screen;
        this.modalTitle.classList.toggle("hidden", state.screen !== "title");
        this.modalShop.classList.toggle("hidden", state.screen !== "shop");
        this.modalGameOver.classList.toggle("hidden", state.screen !== "gameover");
        if (state.screen === "title" && state.highScore > 0) {
          this.titleBest.textContent = `Best Score: ${state.highScore.toLocaleString()}`;
        }
        if (state.screen === "gameover") {
          const isReserves = state.reserves <= 0;
          this.gameoverTitle.textContent = isReserves ? "Chemical Reserves Depleted" : "Uncontrolled Tumor Growth";
          this.gameoverReason.textContent = state.gameOverReason || "Cellular instability exceeded safe thresholds. Recalibrate and try again.";
          this.goScore.textContent = `${Math.floor(state.score).toLocaleString()}`;
          this.goOrgans.textContent = `${state.organsCompletedTotal}`;
          this.goBest.textContent = `${Math.floor(state.highScore).toLocaleString()}`;
        }
      }
      if (state.screen === "shop") {
        const sig = `${state.batch}|${state.credits}|${Math.round(state.tumorRisk)}|${Math.round(state.reserves)}|${JSON.stringify(state.upgrades)}`;
        if (sig !== this.lastShopSignature) {
          this.lastShopSignature = sig;
          this.renderShop(state);
        }
      }
    }
    renderShop(state) {
      this.shopTitle.textContent = `Batch ${state.batch} Complete`;
      this.shopCredits.textContent = `${state.credits}`;
      this.shopTumor.textContent = `${Math.round(state.tumorRisk)}%`;
      this.shopReserves.textContent = `${Math.round(state.reserves)} / ${Math.round(state.maxReserves)}`;
      this.btnNextBatch.textContent = `Start Batch ${state.batch + 1}`;
      this.upgradeList.innerHTML = "";
      for (const def of UPGRADE_CATALOG) {
        const lvl = state.upgrades[def.id];
        const cost = def.baseCost + lvl * def.costStep;
        const isMax = !def.isConsumable && lvl >= def.maxLevel;
        const canAfford = state.credits >= cost && !isMax;
        const card = document.createElement("div");
        card.className = "upgrade-card";
        card.innerHTML = `
        <div>
          <div class="upgrade-top">
            <span class="upgrade-name">${def.name}</span>
            <span class="upgrade-lvl">${def.isConsumable ? "Consumable" : `Lv ${lvl}/${def.maxLevel}`}</span>
          </div>
          <div class="upgrade-desc">${def.desc}</div>
        </div>
      `;
        const btn = document.createElement("button");
        btn.className = "buy-btn";
        btn.disabled = !canAfford;
        btn.textContent = isMax ? "MAXED" : `Buy (${cost} Credits)`;
        btn.addEventListener("click", () => {
          this.handlers.onBuyUpgrade(def.id);
        });
        card.appendChild(btn);
        this.upgradeList.appendChild(card);
      }
    }
  };

  // src/main.ts
  async function bootstrap() {
    try {
      await Promise.race([
        document.fonts.ready,
        new Promise((resolve) => window.setTimeout(resolve, 1200))
      ]);
    } catch {
    }
    const audio = new LabAudio();
    void audio.init();
    const scene = new GameScene();
    const ui = new LabUI({
      onStart: () => scene.startNewRun(),
      onRetry: () => scene.startNewRun(),
      onNextBatch: () => scene.nextBatch(),
      onBuyUpgrade: (id) => {
        scene.buyUpgrade(id);
      },
      onTogglePause: () => scene.togglePause(),
      onToggleMute: () => audio.toggleMute(),
      onToggleSpeed: () => scene.toggleSpeed()
    });
    scene.setDependencies(audio, ui);
    const game = new import_phaser2.default.Game({
      type: import_phaser2.default.AUTO,
      parent: "game-container",
      backgroundColor: "#070b1a",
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
        canvas.addEventListener("webglcontextlost", (ev) => {
          ev.preventDefault();
          scene.setPaused(true);
        });
        canvas.addEventListener("webglcontextrestored", () => {
          scene.setPaused(false);
        });
      }
    });
    const handle = {
      get state() {
        return scene.getSnapshot();
      },
      sim(seconds) {
        scene.sim(seconds);
      },
      pause() {
        scene.setPaused(true);
      },
      resume() {
        scene.setPaused(false);
      },
      startNewRun() {
        scene.startNewRun();
      },
      rotateTile(col, row) {
        scene.interactTile(col, row);
      },
      buyUpgrade(id) {
        return scene.buyUpgrade(id);
      },
      nextBatch() {
        scene.nextBatch();
      }
    };
    window.game = handle;
  }
  void bootstrap();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLWFnSmFpaS9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uL3NyYy9tYWluLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0udHMiLCAiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpby50cyIsICIuLi9zcmMvYXVkaW8udHMiLCAiLi4vc3JjL3NjZW5lcy9HYW1lU2NlbmUudHMiLCAiLi4vc3JjL2NvbnN0YW50cy50cyIsICIuLi9zcmMvZ3JpZC50cyIsICIuLi9zcmMvdWkudHMiXSwKICAic291cmNlc0NvbnRlbnQiOiBbIm1vZHVsZS5leHBvcnRzID0gZ2xvYmFsVGhpcy5QaGFzZXI7XG4iLCAiaW1wb3J0IFBoYXNlciBmcm9tICdwaGFzZXInO1xuaW1wb3J0IHsgTGFiQXVkaW8gfSBmcm9tICcuL2F1ZGlvJztcbmltcG9ydCB7IEdhbWVTY2VuZSB9IGZyb20gJy4vc2NlbmVzL0dhbWVTY2VuZSc7XG5pbXBvcnQgdHlwZSB7IEdhbWVIYW5kbGUsIFVwZ3JhZGVMZXZlbHMgfSBmcm9tICcuL3R5cGVzJztcbmltcG9ydCB7IExhYlVJIH0gZnJvbSAnLi91aSc7XG5cbmFzeW5jIGZ1bmN0aW9uIGJvb3RzdHJhcCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgLy8gV2FpdCBicmllZmx5IGZvciBvZmZsaW5lIEBmb250LWZhY2UgZm9udHMgc28gY2FudmFzIHRleHQgdXNlcyBDaGFrcmFQZXRjaFxuICB0cnkge1xuICAgIGF3YWl0IFByb21pc2UucmFjZShbXG4gICAgICBkb2N1bWVudC5mb250cy5yZWFkeSxcbiAgICAgIG5ldyBQcm9taXNlKChyZXNvbHZlKSA9PiB3aW5kb3cuc2V0VGltZW91dChyZXNvbHZlLCAxMjAwKSksXG4gICAgXSk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIFByb2NlZWQgd2l0aCBmYWxsYmFjayBmb250cyBpZiBuZWVkZWRcbiAgfVxuXG4gIGNvbnN0IGF1ZGlvID0gbmV3IExhYkF1ZGlvKCk7XG4gIHZvaWQgYXVkaW8uaW5pdCgpO1xuXG4gIGNvbnN0IHNjZW5lID0gbmV3IEdhbWVTY2VuZSgpO1xuXG4gIGNvbnN0IHVpID0gbmV3IExhYlVJKHtcbiAgICBvblN0YXJ0OiAoKSA9PiBzY2VuZS5zdGFydE5ld1J1bigpLFxuICAgIG9uUmV0cnk6ICgpID0+IHNjZW5lLnN0YXJ0TmV3UnVuKCksXG4gICAgb25OZXh0QmF0Y2g6ICgpID0+IHNjZW5lLm5leHRCYXRjaCgpLFxuICAgIG9uQnV5VXBncmFkZTogKGlkOiBrZXlvZiBVcGdyYWRlTGV2ZWxzKSA9PiB7XG4gICAgICBzY2VuZS5idXlVcGdyYWRlKGlkKTtcbiAgICB9LFxuICAgIG9uVG9nZ2xlUGF1c2U6ICgpID0+IHNjZW5lLnRvZ2dsZVBhdXNlKCksXG4gICAgb25Ub2dnbGVNdXRlOiAoKSA9PiBhdWRpby50b2dnbGVNdXRlKCksXG4gICAgb25Ub2dnbGVTcGVlZDogKCkgPT4gc2NlbmUudG9nZ2xlU3BlZWQoKSxcbiAgfSk7XG5cbiAgc2NlbmUuc2V0RGVwZW5kZW5jaWVzKGF1ZGlvLCB1aSk7XG5cbiAgY29uc3QgZ2FtZSA9IG5ldyBQaGFzZXIuR2FtZSh7XG4gICAgdHlwZTogUGhhc2VyLkFVVE8sXG4gICAgcGFyZW50OiAnZ2FtZS1jb250YWluZXInLFxuICAgIGJhY2tncm91bmRDb2xvcjogJyMwNzBiMWEnLFxuICAgIHNjYWxlOiB7XG4gICAgICBtb2RlOiBQaGFzZXIuU2NhbGUuUkVTSVpFLFxuICAgICAgd2lkdGg6IHdpbmRvdy5pbm5lcldpZHRoLFxuICAgICAgaGVpZ2h0OiB3aW5kb3cuaW5uZXJIZWlnaHQsXG4gICAgfSxcbiAgICByZW5kZXI6IHtcbiAgICAgIGFudGlhbGlhczogdHJ1ZSxcbiAgICAgIG1pcG1hcEZpbHRlcjogJ0xJTkVBUl9NSVBNQVBfTElORUFSJyxcbiAgICB9LFxuICAgIHNjZW5lOiBbc2NlbmVdLFxuICB9KTtcblxuICAvLyBIYW5kbGUgV2ViR0wgY29udGV4dCBsb3NzIGdyYWNlZnVsbHlcbiAgZ2FtZS5ldmVudHMub25jZSgncmVhZHknLCAoKSA9PiB7XG4gICAgY29uc3QgY2FudmFzID0gZ2FtZS5jYW52YXM7XG4gICAgaWYgKGNhbnZhcykge1xuICAgICAgY2FudmFzLmFkZEV2ZW50TGlzdGVuZXIoJ3dlYmdsY29udGV4dGxvc3QnLCAoZXYpID0+IHtcbiAgICAgICAgZXYucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgc2NlbmUuc2V0UGF1c2VkKHRydWUpO1xuICAgICAgfSk7XG4gICAgICBjYW52YXMuYWRkRXZlbnRMaXN0ZW5lcignd2ViZ2xjb250ZXh0cmVzdG9yZWQnLCAoKSA9PiB7XG4gICAgICAgIHNjZW5lLnNldFBhdXNlZChmYWxzZSk7XG4gICAgICB9KTtcbiAgICB9XG4gIH0pO1xuXG4gIC8vIEV4cG9zZSBkZXRlcm1pbmlzdGljIGhhbmRsZSBmb3IgYXV0b21hdGVkIHBsYXl0ZXN0aW5nXG4gIGNvbnN0IGhhbmRsZTogR2FtZUhhbmRsZSA9IHtcbiAgICBnZXQgc3RhdGUoKSB7XG4gICAgICByZXR1cm4gc2NlbmUuZ2V0U25hcHNob3QoKTtcbiAgICB9LFxuICAgIHNpbShzZWNvbmRzOiBudW1iZXIpIHtcbiAgICAgIHNjZW5lLnNpbShzZWNvbmRzKTtcbiAgICB9LFxuICAgIHBhdXNlKCkge1xuICAgICAgc2NlbmUuc2V0UGF1c2VkKHRydWUpO1xuICAgIH0sXG4gICAgcmVzdW1lKCkge1xuICAgICAgc2NlbmUuc2V0UGF1c2VkKGZhbHNlKTtcbiAgICB9LFxuICAgIHN0YXJ0TmV3UnVuKCkge1xuICAgICAgc2NlbmUuc3RhcnROZXdSdW4oKTtcbiAgICB9LFxuICAgIHJvdGF0ZVRpbGUoY29sOiBudW1iZXIsIHJvdzogbnVtYmVyKSB7XG4gICAgICBzY2VuZS5pbnRlcmFjdFRpbGUoY29sLCByb3cpO1xuICAgIH0sXG4gICAgYnV5VXBncmFkZShpZDoga2V5b2YgVXBncmFkZUxldmVscykge1xuICAgICAgcmV0dXJuIHNjZW5lLmJ1eVVwZ3JhZGUoaWQpO1xuICAgIH0sXG4gICAgbmV4dEJhdGNoKCkge1xuICAgICAgc2NlbmUubmV4dEJhdGNoKCk7XG4gICAgfSxcbiAgfTtcblxuICB3aW5kb3cuZ2FtZSA9IGhhbmRsZTtcbn1cblxudm9pZCBib290c3RyYXAoKTtcbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgUGxhdGZvcm0gc3RvcmFnZSwgYXV0by1zYXZlLCBhbmQgdG91Y2gtZ2FtZXBhZCBoZWxwZXJzIGZvclxuICogUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogV3JhcHMgYHdpbmRvdy5waWxsb3dmb3J0Py5zdG9yYWdlYCAod2l0aCBhIHNhZmUgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2sgZm9yXG4gKiBsb2NhbCBwbGF5dGVzdHMgYW5kIHN0YW5kYWxvbmUgcHJldmlld3MpIGFuZCBgd2luZG93LnBpbGxvd2ZvcnQ/LmdhbWVwYWRgXG4gKiBzbyBnYW1lcyBkbyBub3QgbmVlZCB0byByZS1pbXBsZW1lbnQgcGVyc2lzdGVuY2UgcGx1bWJpbmcgb3IgcmVhZCBTREsgYC5kLnRzYFxuICogZmlsZXMgb24gZXZlcnkgYnVpbGQuXG4gKi9cblxuLyoqIEEgdG91Y2gtZ2FtZXBhZCBidXR0b24gc3BlYyBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IHR5cGUgR2FtZXBhZEJ1dHRvbiA9IHRydWUgfCBzdHJpbmcgfCB7bGFiZWw6IHN0cmluZzsga2V5OiBzdHJpbmd9O1xuXG4vKiogVG91Y2gtZ2FtZXBhZCBjb250cm9sIGxheW91dCBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBHYW1lcGFkQ29udHJvbHMge1xuICBkcGFkPzogdHJ1ZSB8ICdhcnJvd3MnIHwgJ3dhc2QnO1xuICBhPzogR2FtZXBhZEJ1dHRvbjtcbiAgYj86IEdhbWVwYWRCdXR0b247XG4gIHg/OiBHYW1lcGFkQnV0dG9uO1xuICB5PzogR2FtZXBhZEJ1dHRvbjtcbiAgbG9vaz86IChkeDogbnVtYmVyLCBkeTogbnVtYmVyKSA9PiB2b2lkO1xuICB6b29tPzogdHJ1ZTtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHJlZ2lzdGVyQXV0b1NhdmUoKSwgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvc3RvcmFnZS5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXV0b1NhdmVPcHRpb25zIHtcbiAgLyoqIFBlcmlvZGljIHNhdmUgaW50ZXJ2YWwgaW4gbXMgKGRlZmF1bHQgMTAwMDAsIG1pbiAxMDAwOyAwIGRpc2FibGVzKS4gKi9cbiAgaW50ZXJ2YWxNcz86IG51bWJlcjtcbiAgLyoqIFdoZW4gc2V0LCBwZXJzaXN0cyB0aGUgY2FsbGJhY2sncyByZXR1cm4gdmFsdWUgdW5kZXIgdGhpcyBzaW5nbGUga2V5LiAqL1xuICBrZXk/OiBzdHJpbmc7XG59XG5cbi8qKiBDYWxsYmFjayBwYXNzZWQgdG8gcmVnaXN0ZXJBdXRvU2F2ZSgpLiAqL1xuZXhwb3J0IHR5cGUgQXV0b1NhdmVDYWxsYmFjayA9IChcbiAgcmVhc29uOiBzdHJpbmcsXG4pID0+XG4gIHwgUmVjb3JkPHN0cmluZywgdW5rbm93bj5cbiAgfCB1bmtub3duXG4gIHwgdm9pZFxuICB8IFByb21pc2U8UmVjb3JkPHN0cmluZywgdW5rbm93bj4gfCB1bmtub3duIHwgdm9pZD47XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0U3RvcmFnZSB7XG4gIGdldDxUID0gdW5rbm93bj4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZT86IFQpOiBQcm9taXNlPFQgfCBudWxsPjtcbiAgc2V0PFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD47XG4gIGRlbGV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD47XG4gIG9uQXV0b1NhdmUoY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssIG9wdGlvbnM/OiBBdXRvU2F2ZU9wdGlvbnMpOiAoKSA9PiB2b2lkO1xufVxuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydEdsb2JhbCB7XG4gIHN0b3JhZ2U/OiBQaWxsb3dmb3J0U3RvcmFnZTtcbiAgZ2FtZXBhZD86IHtcbiAgICBzZXRDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQ7XG4gIH07XG59XG5cbi8qKlxuICogTWF4IHRpbWUgKG1zKSB0byB3YWl0IGZvciB0aGUgcGFyZW50LWZyYW1lIHN0b3JhZ2UgYnJpZGdlIGJlZm9yZSBmYWxsaW5nIGJhY2tcbiAqIHRvIGBsb2NhbFN0b3JhZ2VgLiBQcmV2ZW50cyAxNXMgZnJlZXplcyB3aGVuIGEgZ2FtZSBpcyBlbWJlZGRlZCBpbiBhbiBpZnJhbWVcbiAqIHdpdGhvdXQgUGlsbG93Zm9ydCdzIHN0b3JhZ2UgaG9zdCAoZS5nLiBaaXBsaW5lIFN4UyBvciBDcm93ZFBpeCkuXG4gKi9cbmNvbnN0IEhPU1RfU1RPUkFHRV9USU1FT1VUX01TID0gMjAwMDtcblxuLyoqIFN0b3JhZ2UgaW5zdGFuY2VzIHRoYXQgdGltZWQgb3V0IHdpdGggbm8gaG9zdCByZXNwb25kZXIgKGNpcmN1aXQgYnJlYWtlcikuICovXG5jb25zdCB0aW1lZE91dFN0b3JhZ2VzID0gbmV3IFdlYWtTZXQ8UGlsbG93Zm9ydFN0b3JhZ2U+KCk7XG5cbmZ1bmN0aW9uIGdldFBpbGxvd2ZvcnQoKTogUGlsbG93Zm9ydEdsb2JhbCB8IHVuZGVmaW5lZCB7XG4gIHJldHVybiAoZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9KS5waWxsb3dmb3J0O1xufVxuXG5mdW5jdGlvbiBjYWxsSG9zdFN0b3JhZ2U8VD4oXG4gIHN0b3JhZ2U6IFBpbGxvd2ZvcnRTdG9yYWdlLFxuICBmbjogKCkgPT4gUHJvbWlzZTxUPixcbik6IFByb21pc2U8VD4ge1xuICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gUHJvbWlzZS5yZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICB9XG4gIHJldHVybiBuZXcgUHJvbWlzZTxUPigocmVzb2x2ZSwgcmVqZWN0KSA9PiB7XG4gICAgbGV0IHNldHRsZWQgPSBmYWxzZTtcbiAgICBjb25zdCB0aW1lciA9IHNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgaWYgKHNldHRsZWQpIHJldHVybjtcbiAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgdGltZWRPdXRTdG9yYWdlcy5hZGQoc3RvcmFnZSk7XG4gICAgICBjb25zb2xlLndhcm4oXG4gICAgICAgICdbd2ViLWtpdF0gaG9zdCBzdG9yYWdlIHRpbWVkIG91dDsgZmFsbGluZyBiYWNrIHRvIGxvY2FsU3RvcmFnZSBmb3IgdGhpcyBzZXNzaW9uLicsXG4gICAgICApO1xuICAgICAgcmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgICB9LCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyk7XG5cbiAgICBQcm9taXNlLnJlc29sdmUoKVxuICAgICAgLnRoZW4oZm4pXG4gICAgICAudGhlbihcbiAgICAgICAgKHZhbHVlKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVzb2x2ZSh2YWx1ZSk7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgICAoZXJyKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVqZWN0KGVycik7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgKTtcbiAgfSk7XG59XG5cbmZ1bmN0aW9uIHJlYWRMb2NhbFN0b3JhZ2U8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFQge1xuICB0cnkge1xuICAgIGNvbnN0IHJhdyA9IGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5nZXRJdGVtKGtleSk7XG4gICAgaWYgKHJhdyA9PT0gbnVsbCB8fCByYXcgPT09IHVuZGVmaW5lZCkgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgICByZXR1cm4gSlNPTi5wYXJzZShyYXcpIGFzIFQ7XG4gIH0gY2F0Y2gge1xuICAgIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gIH1cbn1cblxuZnVuY3Rpb24gd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5OiBzdHJpbmcsIHZhbHVlOiB1bmtub3duKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgaWYgKHZhbHVlID09PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGNvbnN0IHNlcmlhbGl6ZWQgPSBKU09OLnN0cmluZ2lmeSh2YWx1ZSk7XG4gICAgaWYgKHNlcmlhbGl6ZWQgIT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnNldEl0ZW0oa2V5LCBzZXJpYWxpemVkKTtcbiAgICB9XG4gIH0gY2F0Y2gge1xuICAgIC8vIE9wYXF1ZSBibG9iOiBpZnJhbWVzIGFuZCBxdW90YSBlcnJvcnMgdGhyb3c7IGlnbm9yZSBzYWZlbHkuXG4gIH1cbn1cblxuLyoqXG4gKiBSZWFkcyBwZXJzaXN0ZWQgSlNPTiBmb3IgYGtleWAsIGZhbGxpbmcgYmFjayB0byBgbG9jYWxTdG9yYWdlYCBhbmQgdGhlblxuICogYGRlZmF1bHRWYWx1ZWAgd2hlbiBtaXNzaW5nIG9yIHVucmVhZGFibGUuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBsb2FkU3RhdGU8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZ2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IHZhbHVlID0gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+XG4gICAgICAgIHN0b3JhZ2UuZ2V0PFQ+KGtleSwgZGVmYXVsdFZhbHVlKSxcbiAgICAgICk7XG4gICAgICByZXR1cm4gdmFsdWUgPT09IG51bGwgfHwgdmFsdWUgPT09IHVuZGVmaW5lZCA/IGRlZmF1bHRWYWx1ZSA6IHZhbHVlO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgcmV0dXJuIHJlYWRMb2NhbFN0b3JhZ2Uoa2V5LCBkZWZhdWx0VmFsdWUpO1xufVxuXG4vKipcbiAqIFBlcnNpc3RzIEpTT04tc2VyaWFsaXphYmxlIGB2YWx1ZWAgdW5kZXIgYGtleWAgdmlhIHBsYXRmb3JtIHN0b3JhZ2UsIGZhbGxpbmdcbiAqIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAuIE5ldmVyIHRocm93cyBvbiBzdG9yYWdlIHVuYXZhaWxhYmlsaXR5LlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gc2F2ZVN0YXRlPFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uc2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIHJldHVybiBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5zZXQoa2V5LCB2YWx1ZSkpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5LCB2YWx1ZSk7XG4gIHJldHVybiB2YWx1ZTtcbn1cblxuLyoqIERlbGV0ZXMgYGtleWAgZnJvbSBwbGF0Zm9ybSBzdG9yYWdlIChvciBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjaykuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gZGVsZXRlU3RhdGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmRlbGV0ZSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5kZWxldGUoa2V5KSk7XG4gICAgICByZXR1cm47XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB0cnkge1xuICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpbiBvcGFxdWUgaWZyYW1lcy5cbiAgfVxufVxuXG5mdW5jdGlvbiBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiB2b2lkIHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIHdyaXRlTG9jYWxTdG9yYWdlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBmb3IgKGNvbnN0IFtrLCB2XSBvZiBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KSkge1xuICAgICAgaWYgKHYgIT09IHVuZGVmaW5lZCkgd3JpdGVMb2NhbFN0b3JhZ2Uoaywgdik7XG4gICAgfVxuICB9XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogUHJvbWlzZTx2b2lkPiB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICBhd2FpdCBzYXZlU3RhdGUob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPilcbiAgICAgICAgLmZpbHRlcigoWywgdl0pID0+IHYgIT09IHVuZGVmaW5lZClcbiAgICAgICAgLm1hcCgoW2ssIHZdKSA9PiBzYXZlU3RhdGUoaywgdikpLFxuICAgICk7XG4gIH1cbn1cblxuLyoqXG4gKiBSZWdpc3RlcnMgYW4gYXV0by1zYXZlIGNhbGxiYWNrIHVzaW5nIGBwaWxsb3dmb3J0LnN0b3JhZ2Uub25BdXRvU2F2ZWAgd2hlblxuICogYXZhaWxhYmxlLCBvciBmYWxscyBiYWNrIHRvIGB2aXNpYmlsaXR5Y2hhbmdlYCwgYHBhZ2VoaWRlYCwgYW5kIGEgcGVyaW9kaWNcbiAqIHRpbWVyIHdyaXRpbmcgdGhyb3VnaCBgc2F2ZVN0YXRlYC4gUmV0dXJucyBgdW5zdWJzY3JpYmUoKWAuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiByZWdpc3RlckF1dG9TYXZlKFxuICBjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjayxcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zID0ge30sXG4pOiAoKSA9PiB2b2lkIHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/Lm9uQXV0b1NhdmUgJiYgIXRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIHN0b3JhZ2Uub25BdXRvU2F2ZShhc3luYyAocmVhc29uKSA9PiB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgICAgIHJldHVybiB1bmRlZmluZWQ7XG4gICAgICB9XG4gICAgICAvLyBNaXJyb3IgdG8gbG9jYWxTdG9yYWdlIChjYXVnaHQgbm8tb3AgaW4gcmVhbCBQaWxsb3dmb3J0IGdhbWUgaWZyYW1lcylcbiAgICAgIC8vIHNvIGhvc3RsZXNzIGlmcmFtZXMgc3RpbGwgcGVyc2lzdCBpZiBubyBlYXJsaWVyIHJlYWQgdGltZWQgb3V0LCB3aGlsZVxuICAgICAgLy8gcmV0dXJuaW5nIGBkYXRhYCBwcmVzZXJ2ZXMgc3RvcmFnZS5qcydzIHNldEJhdGNoICsgZmx1c2hJbW1lZGlhdGUuXG4gICAgICBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKGRhdGEsIG9wdGlvbnMpO1xuICAgICAgcmV0dXJuIGRhdGE7XG4gICAgfSwgb3B0aW9ucyk7XG4gIH1cblxuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgY29uc3QgcnVuID0gYXN5bmMgKHJlYXNvbjogc3RyaW5nKSA9PiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgIH0gY2F0Y2ggKGVycm9yKSB7XG4gICAgICBjb25zb2xlLmVycm9yKCdbd2ViLWtpdF0gYXV0by1zYXZlOicsIGVycm9yKTtcbiAgICB9XG4gIH07XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IGxpc3RlbmVyT3B0cyA9IHtzaWduYWw6IGFib3J0LnNpZ25hbH07XG4gIGNvbnN0IGRvYyA9IChnbG9iYWxUaGlzIGFzIHtkb2N1bWVudD86IERvY3VtZW50fSkuZG9jdW1lbnQ7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGRvYz8uYWRkRXZlbnRMaXN0ZW5lcihcbiAgICAndmlzaWJpbGl0eWNoYW5nZScsXG4gICAgKCkgPT4ge1xuICAgICAgaWYgKGRvYz8udmlzaWJpbGl0eVN0YXRlID09PSAnaGlkZGVuJykgdm9pZCBydW4oJ3Zpc2liaWxpdHljaGFuZ2UnKTtcbiAgICB9LFxuICAgIGxpc3RlbmVyT3B0cyxcbiAgKTtcbiAgd2luPy5hZGRFdmVudExpc3RlbmVyKCdwYWdlaGlkZScsICgpID0+IHZvaWQgcnVuKCdwYWdlaGlkZScpLCBsaXN0ZW5lck9wdHMpO1xuXG4gIGNvbnN0IHJhd0ludGVydmFsID0gb3B0aW9ucy5pbnRlcnZhbE1zID8/IDEwMDAwO1xuICBsZXQgdGltZXI6IFJldHVyblR5cGU8dHlwZW9mIHNldEludGVydmFsPiB8IG51bGwgPSBudWxsO1xuICBpZiAoTnVtYmVyLmlzRmluaXRlKHJhd0ludGVydmFsKSAmJiByYXdJbnRlcnZhbCA+IDApIHtcbiAgICBjb25zdCBjbGFtcGVkTXMgPSBNYXRoLm1heCgxMDAwLCByYXdJbnRlcnZhbCk7XG4gICAgdGltZXIgPSBzZXRJbnRlcnZhbCgoKSA9PiB2b2lkIHJ1bignaW50ZXJ2YWwnKSwgY2xhbXBlZE1zKTtcbiAgfVxuXG4gIHJldHVybiAoKSA9PiB7XG4gICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgIGFib3J0LmFib3J0KCk7XG4gICAgaWYgKHRpbWVyICE9PSBudWxsKSBjbGVhckludGVydmFsKHRpbWVyKTtcbiAgfTtcbn1cblxuLyoqXG4gKiBTaG93cyBvciB1cGRhdGVzIHRvdWNoIGNvbnRyb2xzIG9uIHBob25lcywgb3IgaGlkZXMgdGhlbSB3aGVuIGBudWxsYC5cbiAqIFNhZmUgbm8tb3Agd2hlbiB0aGUgdG91Y2gtZ2FtZXBhZCBzY3JpcHQgaXMgbm90IGxvYWRlZC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHNldFRvdWNoQ29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICAoXG4gICAgICBnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH1cbiAgICApLnBpbGxvd2ZvcnQ/LmdhbWVwYWQ/LnNldENvbnRyb2xzKGNvbnRyb2xzKTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGlmIHRvdWNoLWdhbWVwYWQgaG9zdCBzY3JpcHQgaXMgdW5hdmFpbGFibGUuXG4gIH1cbn1cbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgRW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBwbHVtYmluZyBmb3IgUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogSGFuZGxlcyBmaXJzdC1nZXN0dXJlIEF1ZGlvQ29udGV4dCB1bmxvY2ssIGlmcmFtZS1zYWZlIGBmZXRjaChzdHJpbmcpYCBhdWRpb1xuICogbG9hZGluZywgbG9vcGluZyBCR00gd2l0aCBjcm9zc2ZhZGUvc3RvcCwgcmF0ZS1saW1pdGVkIG9uZS1zaG90IFNGWCwgdm9sdW1lXG4gKiBidXNlcywgYW5kIG9wdGlvbmFsIG11dGUgcGVyc2lzdGVuY2UuIENvbnRhaW5zIG5vIHByZXNldCBzb3VuZHM7IGV4cG9zZXNcbiAqIGBjb250ZXh0YCBhbmQgYHNmeEdhaW5gL2BiZ21HYWluYCBzbyBnYW1lcyB3aXRoIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzIGNhblxuICogY29ubmVjdCBpbnRvIHRoZSBzYW1lIHVubG9ja2VkLCBtdXRlLWF3YXJlIGJ1cy5cbiAqL1xuXG5pbXBvcnQge2xvYWRTdGF0ZSwgc2F2ZVN0YXRlfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcblxuLyoqIE9wdGlvbnMgZm9yIGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvT3B0aW9ucyB7XG4gIC8qKiBJbml0aWFsIEJHTSBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC41LiAqL1xuICBiZ21Wb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIFNGWCBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC44LiAqL1xuICBzZnhWb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIG11dGUgc3RhdGUgKG92ZXJyaWRkZW4gaWYgYG11dGVTdG9yYWdlS2V5YCBoYXMgYSBzYXZlZCB2YWx1ZSkuICovXG4gIG11dGVkPzogYm9vbGVhbjtcbiAgLyoqIFdoZW4gc2V0LCBsb2FkcyBhbmQgcGVyc2lzdHMgdGhlIG11dGUgYm9vbGVhbiB1bmRlciB0aGlzIHN0b3JhZ2Uga2V5LiAqL1xuICBtdXRlU3RvcmFnZUtleT86IHN0cmluZztcbiAgLyoqIERlZmF1bHQgbWluaW11bSBtcyBiZXR3ZWVuIGlkZW50aWNhbCBTRlggcGxheXMuIERlZmF1bHQgNDAuICovXG4gIGRlZmF1bHRTZnhNaW5HYXBNcz86IG51bWJlcjtcbiAgLyoqIFRlc3QgaG9vayBmb3Igc3VwcGx5aW5nIGEgZmFrZSBBdWRpb0NvbnRleHQuICovXG4gIGNyZWF0ZUNvbnRleHQ/OiAoKSA9PiBBdWRpb0NvbnRleHQ7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHRoZSBtb25vdG9uaWMgY2xvY2sgKG1zKS4gRGVmYXVsdHMgdG8gYHBlcmZvcm1hbmNlLm5vd2AuICovXG4gIG5vdz86ICgpID0+IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlCZ20oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQmdtUGxheU9wdGlvbnMge1xuICBsb29wPzogYm9vbGVhbjtcbiAgLyoqIFBlci10cmFjayBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIE9wdGlvbmFsIGZhZGUtaW4vb3V0IGR1cmF0aW9uIGluIG1zLiBEZWZhdWx0IDAuICovXG4gIGZhZGVNcz86IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlTZngoKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgU2Z4UGxheU9wdGlvbnMge1xuICAvKiogUGVyLXBsYXkgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBCYXNlIHBsYXliYWNrIHJhdGUuIERlZmF1bHQgMS4gKi9cbiAgcmF0ZT86IG51bWJlcjtcbiAgLyoqIFJhbmRvbSBcdTAwQjEgcGxheWJhY2sgcmF0ZSBzcHJlYWQgKGUuZy4gMC4wOCBcdTIxOTIgW3JhdGUtMC4wOCwgcmF0ZSswLjA4XSkuICovXG4gIGppdHRlcj86IG51bWJlcjtcbiAgLyoqIE1pbmltdW0gbXMgYmV0d2VlbiBwbGF5cyBvZiB0aGUgc2FtZSBrZXkuIERlZmF1bHRzIHRvIGBkZWZhdWx0U2Z4TWluR2FwTXNgLiAqL1xuICBtaW5HYXBNcz86IG51bWJlcjtcbn1cblxuLyoqIEhhbmRsZSByZXR1cm5lZCBieSBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb01hbmFnZXIge1xuICAvKiogVW5sb2NrZWQgQXVkaW9Db250ZXh0IChudWxsIGJlZm9yZSBmaXJzdCB1bmxvY2sgb3Igd2hlbiB1bnN1cHBvcnRlZCkuICovXG4gIHJlYWRvbmx5IGNvbnRleHQ6IEF1ZGlvQ29udGV4dCB8IG51bGw7XG4gIC8qKiBCR00gZ2FpbiBidXMgZm9yIGN1c3RvbSByb3V0aW5nLiAqL1xuICByZWFkb25seSBiZ21HYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBTRlggZ2FpbiBidXMgZm9yIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzLiAqL1xuICByZWFkb25seSBzZnhHYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBMYXppbHkgY3JlYXRlcyBhbmQgcmVzdW1lcyB0aGUgQXVkaW9Db250ZXh0OyBzYWZlIHRvIGNhbGwgcmVwZWF0ZWRseS4gKi9cbiAgdW5sb2NrKCk6IFByb21pc2U8dm9pZD47XG4gIC8qKiBQcmVsb2FkcyBuYW1lZCBhdWRpbyBVUkxzIGluIHBhcmFsbGVsOyBuZXZlciByZWplY3RzIG9uIG1pc3NpbmcgZmlsZXMuICovXG4gIGxvYWQoXG4gICAgdHJhY2tzOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmcgfCBVUkw+LFxuICApOiBQcm9taXNlPHtsb2FkZWQ6IHN0cmluZ1tdOyBmYWlsZWQ6IHN0cmluZ1tdfT47XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGxvb3BpbmcgQkdNLiAqL1xuICBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBCZ21QbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhY3RpdmUgQkdNICh3aXRoIG9wdGlvbmFsIGZhZGUtb3V0IGluIG1zKS4gKi9cbiAgc3RvcEJnbShmYWRlTXM/OiBudW1iZXIpOiB2b2lkO1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBhIG9uZS1zaG90IFNGWC4gKi9cbiAgcGxheVNmeChrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogU2Z4UGxheU9wdGlvbnMpOiB2b2lkO1xuICBzZXRNdXRlZChtdXRlZDogYm9vbGVhbik6IHZvaWQ7XG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbjtcbiAgaXNNdXRlZCgpOiBib29sZWFuO1xuICBzZXRCZ21Wb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICBzZXRTZnhWb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICAvKiogU3RvcHMgYXVkaW8sIHJlbW92ZXMgZ2VzdHVyZSBsaXN0ZW5lcnMsIGFuZCBjbG9zZXMgdGhlIEF1ZGlvQ29udGV4dC4gKi9cbiAgZGlzcG9zZSgpOiB2b2lkO1xufVxuXG5mdW5jdGlvbiBjbGFtcDAxKHY6IG51bWJlcik6IG51bWJlciB7XG4gIHJldHVybiBOdW1iZXIuaXNGaW5pdGUodikgPyBNYXRoLm1pbigxLCBNYXRoLm1heCgwLCB2KSkgOiAwO1xufVxuXG5hc3luYyBmdW5jdGlvbiByZWFkU2F2ZWRNdXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTxib29sZWFuIHwgbnVsbD4ge1xuICBjb25zdCB2YWwgPSBhd2FpdCBsb2FkU3RhdGU8Ym9vbGVhbiB8IG51bGw+KGtleSwgbnVsbCk7XG4gIHJldHVybiB0eXBlb2YgdmFsID09PSAnYm9vbGVhbicgPyB2YWwgOiBudWxsO1xufVxuXG5mdW5jdGlvbiB3cml0ZVNhdmVkTXV0ZShrZXk6IHN0cmluZywgbXV0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgdm9pZCBzYXZlU3RhdGUoa2V5LCBtdXRlZCk7XG59XG5cbi8qKiBDcmVhdGVzIGFuIGVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gbWFuYWdlciB3aXRoIGF1dG9tYXRpYyBnZXN0dXJlIHVubG9jay4gKi9cbmV4cG9ydCBmdW5jdGlvbiBjcmVhdGVBdWRpbyhvcHRpb25zOiBBdWRpb09wdGlvbnMgPSB7fSk6IEF1ZGlvTWFuYWdlciB7XG4gIGxldCBiZ21Wb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuYmdtVm9sdW1lID8/IDAuNSk7XG4gIGxldCBzZnhWb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuc2Z4Vm9sdW1lID8/IDAuOCk7XG4gIGxldCBtdXRlZCA9IEJvb2xlYW4ob3B0aW9ucy5tdXRlZCA/PyBmYWxzZSk7XG4gIGNvbnN0IG11dGVTdG9yYWdlS2V5ID0gb3B0aW9ucy5tdXRlU3RvcmFnZUtleTtcbiAgY29uc3QgZGVmYXVsdFNmeE1pbkdhcE1zID0gTWF0aC5tYXgoMCwgb3B0aW9ucy5kZWZhdWx0U2Z4TWluR2FwTXMgPz8gNDApO1xuICBjb25zdCBub3cgPSBvcHRpb25zLm5vdyA/PyAoKCkgPT4gcGVyZm9ybWFuY2Uubm93KCkpO1xuXG4gIGxldCBjdHg6IEF1ZGlvQ29udGV4dCB8IG51bGwgPSBudWxsO1xuICBsZXQgbWFzdGVyR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBzZnhHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgbGV0IG11dGVFeHBsaWNpdGx5U2V0ID0gZmFsc2U7XG5cbiAgY29uc3QgcmF3Qnl0ZXMgPSBuZXcgTWFwPHN0cmluZywgQXJyYXlCdWZmZXI+KCk7XG4gIGNvbnN0IGRlY29kZWQgPSBuZXcgTWFwPHN0cmluZywgQXVkaW9CdWZmZXI+KCk7XG4gIGNvbnN0IHBlbmRpbmdMb2FkcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPHZvaWQ+PigpO1xuICBjb25zdCByZWdpc3RlcmVkS2V5cyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICBjb25zdCBwZW5kaW5nRGVjb2RlcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4+KCk7XG4gIGNvbnN0IGxhc3RTZnhBdCA9IG5ldyBNYXA8c3RyaW5nLCBudW1iZXI+KCk7XG5cbiAgbGV0IGN1cnJlbnRCZ206IHtcbiAgICBrZXk6IHN0cmluZztcbiAgICBzb3VyY2U6IEF1ZGlvQnVmZmVyU291cmNlTm9kZTtcbiAgICBnYWluOiBHYWluTm9kZTtcbiAgfSB8IG51bGwgPSBudWxsO1xuICBsZXQgcGVuZGluZ0JnbToge2tleTogc3RyaW5nOyBvcHRzOiBCZ21QbGF5T3B0aW9uc30gfCBudWxsID0gbnVsbDtcbiAgbGV0IGxvYWRpbmdCZ21LZXk6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2VuZXJhdGlvbiA9IDA7XG5cbiAgaWYgKG11dGVTdG9yYWdlS2V5KSB7XG4gICAgdm9pZCByZWFkU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5KS50aGVuKChzYXZlZCkgPT4ge1xuICAgICAgaWYgKCFkaXNwb3NlZCAmJiAhbXV0ZUV4cGxpY2l0bHlTZXQgJiYgc2F2ZWQgIT09IG51bGwpIHtcbiAgICAgICAgbXV0ZWQgPSBzYXZlZDtcbiAgICAgICAgc3luY0dhaW5zKCk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBzeW5jR2FpbnMoKTogdm9pZCB7XG4gICAgaWYgKG1hc3RlckdhaW4pIG1hc3RlckdhaW4uZ2Fpbi52YWx1ZSA9IG11dGVkID8gMCA6IDE7XG4gICAgaWYgKGJnbUdhaW4pIGJnbUdhaW4uZ2Fpbi52YWx1ZSA9IGJnbVZvbHVtZTtcbiAgICBpZiAoc2Z4R2Fpbikgc2Z4R2Fpbi5nYWluLnZhbHVlID0gc2Z4Vm9sdW1lO1xuICB9XG5cbiAgZnVuY3Rpb24gZW5zdXJlQ29udGV4dCgpOiBBdWRpb0NvbnRleHQgfCBudWxsIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGlmIChjdHgpIHJldHVybiBjdHg7XG4gICAgY29uc3QgY3RvciA9XG4gICAgICBvcHRpb25zLmNyZWF0ZUNvbnRleHQgPz9cbiAgICAgICgoKSA9PiB7XG4gICAgICAgIGNvbnN0IEF1ZGlvQ3R4ID1cbiAgICAgICAgICBnbG9iYWxUaGlzLkF1ZGlvQ29udGV4dCA/P1xuICAgICAgICAgIChnbG9iYWxUaGlzIGFzIHt3ZWJraXRBdWRpb0NvbnRleHQ/OiB0eXBlb2YgQXVkaW9Db250ZXh0fSlcbiAgICAgICAgICAgIC53ZWJraXRBdWRpb0NvbnRleHQ7XG4gICAgICAgIGlmICghQXVkaW9DdHgpIHRocm93IG5ldyBFcnJvcignQXVkaW9Db250ZXh0IHVuYXZhaWxhYmxlJyk7XG4gICAgICAgIHJldHVybiBuZXcgQXVkaW9DdHgoKTtcbiAgICAgIH0pO1xuICAgIHRyeSB7XG4gICAgICBjdHggPSBjdG9yKCk7XG4gICAgICBtYXN0ZXJHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgc2Z4R2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBzZnhHYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBtYXN0ZXJHYWluLmNvbm5lY3QoY3R4LmRlc3RpbmF0aW9uKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9IGNhdGNoIHtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiBmZXRjaEJ5dGVzKHVybDogc3RyaW5nIHwgVVJMKTogUHJvbWlzZTxBcnJheUJ1ZmZlciB8IG51bGw+IHtcbiAgICB0cnkge1xuICAgICAgLy8gUGxhaW4gc3RyaW5nIGZldGNoKCkgd29ya3MgaW5zaWRlIHRoZSBibG9iOiBwcmV2aWV3IGlmcmFtZSBicmlkZ2UuXG4gICAgICBjb25zdCByZXMgPSBhd2FpdCBmZXRjaChTdHJpbmcodXJsKSk7XG4gICAgICBpZiAoIXJlcy5vaykgcmV0dXJuIG51bGw7XG4gICAgICByZXR1cm4gYXdhaXQgcmVzLmFycmF5QnVmZmVyKCk7XG4gICAgfSBjYXRjaCB7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiByZXNvbHZlQnVmZmVyKGtleU9yVXJsOiBzdHJpbmcpOiBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgY29uc3QgY2FjaGVkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChjYWNoZWQpIHJldHVybiBjYWNoZWQ7XG4gICAgY29uc3QgaW5mbGlnaHQgPSBwZW5kaW5nRGVjb2Rlcy5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChpbmZsaWdodCkgcmV0dXJuIGluZmxpZ2h0O1xuXG4gICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICB0cnkge1xuICAgICAgICBjb25zdCBwZW5kaW5nTG9hZCA9IHBlbmRpbmdMb2Fkcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAocGVuZGluZ0xvYWQpIHtcbiAgICAgICAgICBhd2FpdCBwZW5kaW5nTG9hZDtcbiAgICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGFmdGVyTG9hZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoYWZ0ZXJMb2FkKSByZXR1cm4gYWZ0ZXJMb2FkO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm4gbnVsbDtcbiAgICAgICAgbGV0IGJ5dGVzID0gcmF3Qnl0ZXMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKCFieXRlcykge1xuICAgICAgICAgIGlmIChyZWdpc3RlcmVkS2V5cy5oYXMoa2V5T3JVcmwpKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBmZXRjaGVkID0gYXdhaXQgZmV0Y2hCeXRlcyhrZXlPclVybCk7XG4gICAgICAgICAgaWYgKCFmZXRjaGVkIHx8IGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBieXRlcyA9IGZldGNoZWQ7XG4gICAgICAgIH1cbiAgICAgICAgLy8gU2xpY2Ugc28gZGVjb2RlQXVkaW9EYXRhIGRldGFjaGluZyB0aGUgYnVmZmVyIGRvZXMgbm90IGNvcnJ1cHQgY2FjaGUuXG4gICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGF1ZGlvQ3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIGRlY29kZWQuc2V0KGtleU9yVXJsLCBidWYpO1xuICAgICAgICByZXR1cm4gYnVmO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIHJldHVybiBudWxsO1xuICAgICAgfSBmaW5hbGx5IHtcbiAgICAgICAgcGVuZGluZ0RlY29kZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgIH1cbiAgICB9KSgpO1xuICAgIHBlbmRpbmdEZWNvZGVzLnNldChrZXlPclVybCwgdGFzayk7XG4gICAgcmV0dXJuIHRhc2s7XG4gIH1cblxuICBmdW5jdGlvbiBzdG9wQmdtKGZhZGVNcyA9IDApOiB2b2lkIHtcbiAgICBiZ21HZW5lcmF0aW9uKys7XG4gICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgaWYgKCFjdXJyZW50QmdtKSByZXR1cm47XG4gICAgY29uc3QgYWN0aXZlID0gY3VycmVudEJnbTtcbiAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICB0cnkge1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgY3R4ICYmIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5jYW5jZWxTY2hlZHVsZWRWYWx1ZXM/Lih0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKGFjdGl2ZS5nYWluLmdhaW4udmFsdWUsIHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCgpO1xuICAgICAgfVxuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gU291cmNlIG1heSBhbHJlYWR5IGhhdmUgZW5kZWQuXG4gICAgfVxuICB9XG5cbiAgZnVuY3Rpb24gc3RhcnRCZ21Ob3coa2V5OiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zLCBnZW46IG51bWJlcik6IHZvaWQge1xuICAgIGxvYWRpbmdCZ21LZXkgPSBrZXk7XG4gICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleSkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICBpZiAoZ2VuID09PSBiZ21HZW5lcmF0aW9uICYmIGxvYWRpbmdCZ21LZXkgPT09IGtleSkge1xuICAgICAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICAgIH1cbiAgICAgIGlmIChkaXNwb3NlZCB8fCBnZW4gIT09IGJnbUdlbmVyYXRpb24gfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFiZ21HYWluKSB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmIChjdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICAgIHBlbmRpbmdCZ20gPSB7a2V5LCBvcHRzfTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBjb25zdCB0YXJnZXRWb2wgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgIHNvdXJjZS5sb29wID0gb3B0cy5sb29wID8/IHRydWU7XG4gICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChiZ21HYWluKTtcbiAgICAgIGNvbnN0IGZhZGVNcyA9IE1hdGgubWF4KDAsIG9wdHMuZmFkZU1zID8/IDApO1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKDAsIHQpO1xuICAgICAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUodGFyZ2V0Vm9sLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSB0YXJnZXRWb2w7XG4gICAgICB9XG4gICAgICBzb3VyY2Uub25lbmRlZCA9ICgpID0+IHtcbiAgICAgICAgaWYgKGN1cnJlbnRCZ20/LnNvdXJjZSA9PT0gc291cmNlKSB7XG4gICAgICAgICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgICAgIH1cbiAgICAgIH07XG4gICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIGN1cnJlbnRCZ20gPSB7a2V5LCBzb3VyY2UsIGdhaW59O1xuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucyA9IHt9KTogdm9pZCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgaWYgKGN1cnJlbnRCZ20/LmtleSA9PT0ga2V5T3JVcmwgfHwgbG9hZGluZ0JnbUtleSA9PT0ga2V5T3JVcmwpIHJldHVybjtcbiAgICBzdG9wQmdtKG9wdHMuZmFkZU1zID8/IDApO1xuICAgIGNvbnN0IGdlbiA9ICsrYmdtR2VuZXJhdGlvbjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgcGVuZGluZ0JnbSA9IHtrZXk6IGtleU9yVXJsLCBvcHRzfTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgc3RhcnRCZ21Ob3coa2V5T3JVcmwsIG9wdHMsIGdlbik7XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiB1bmxvY2soKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuO1xuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGF3YWl0IGF1ZGlvQ3R4LnJlc3VtZSgpO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAncnVubmluZycpIHtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBpZiAocGVuZGluZ0JnbSAmJiAhZGlzcG9zZWQpIHtcbiAgICAgICAgY29uc3Qge2tleSwgb3B0c30gPSBwZW5kaW5nQmdtO1xuICAgICAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICAgICAgc3RhcnRCZ21Ob3coa2V5LCBvcHRzLCBiZ21HZW5lcmF0aW9uKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgaWYgKHdpbj8uYWRkRXZlbnRMaXN0ZW5lcikge1xuICAgIGNvbnN0IG9uR2VzdHVyZSA9ICgpID0+IHtcbiAgICAgIHZvaWQgdW5sb2NrKCk7XG4gICAgfTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgfVxuXG4gIHJldHVybiB7XG4gICAgZ2V0IGNvbnRleHQoKSB7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0sXG4gICAgZ2V0IGJnbUdhaW4oKSB7XG4gICAgICByZXR1cm4gYmdtR2FpbjtcbiAgICB9LFxuICAgIGdldCBzZnhHYWluKCkge1xuICAgICAgcmV0dXJuIHNmeEdhaW47XG4gICAgfSxcbiAgICB1bmxvY2ssXG4gICAgYXN5bmMgbG9hZCh0cmFja3MpIHtcbiAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIHtsb2FkZWQ6IFtdLCBmYWlsZWQ6IE9iamVjdC5rZXlzKHRyYWNrcyl9O1xuICAgICAgY29uc3QgbG9hZGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgY29uc3QgZmFpbGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICAgIE9iamVjdC5lbnRyaWVzKHRyYWNrcykubWFwKChba2V5LCB1cmxdKSA9PiB7XG4gICAgICAgICAgcmVnaXN0ZXJlZEtleXMuYWRkKGtleSk7XG4gICAgICAgICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICAgICAgICBjb25zdCBieXRlcyA9IGF3YWl0IGZldGNoQnl0ZXModXJsKTtcbiAgICAgICAgICAgIGlmICghYnl0ZXMgfHwgZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgaWYgKGN0eCkge1xuICAgICAgICAgICAgICB0cnkge1xuICAgICAgICAgICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGN0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICAgICAgICAgIGlmIChkaXNwb3NlZCkge1xuICAgICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgZGVjb2RlZC5zZXQoa2V5LCBidWYpO1xuICAgICAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9IGNhdGNoIHtcbiAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICAgICAgcmF3Qnl0ZXMuc2V0KGtleSwgYnl0ZXMpO1xuICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICB9KSgpO1xuICAgICAgICAgIGNvbnN0IHRyYWNrZWQgPSB0YXNrLmZpbmFsbHkoKCkgPT4ge1xuICAgICAgICAgICAgaWYgKHBlbmRpbmdMb2Fkcy5nZXQoa2V5KSA9PT0gdHJhY2tlZCkge1xuICAgICAgICAgICAgICBwZW5kaW5nTG9hZHMuZGVsZXRlKGtleSk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfSk7XG4gICAgICAgICAgcGVuZGluZ0xvYWRzLnNldChrZXksIHRyYWNrZWQpO1xuICAgICAgICAgIHJldHVybiB0cmFja2VkO1xuICAgICAgICB9KSxcbiAgICAgICk7XG4gICAgICByZXR1cm4ge2xvYWRlZCwgZmFpbGVkfTtcbiAgICB9LFxuICAgIHBsYXlCZ20sXG4gICAgc3RvcEJnbSxcbiAgICBwbGF5U2Z4KGtleU9yVXJsLCBvcHRzID0ge30pIHtcbiAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCkgcmV0dXJuO1xuICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJyB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgY29uc3QgbWluR2FwID0gb3B0cy5taW5HYXBNcyA/PyBkZWZhdWx0U2Z4TWluR2FwTXM7XG4gICAgICBjb25zdCB0ID0gbm93KCk7XG4gICAgICBjb25zdCBwcmV2ID0gbGFzdFNmeEF0LmdldChrZXlPclVybCk7XG4gICAgICBpZiAobWluR2FwID4gMCAmJiBwcmV2ICE9PSB1bmRlZmluZWQgJiYgdCAtIHByZXYgPCBtaW5HYXApIHJldHVybjtcbiAgICAgIGxhc3RTZnhBdC5zZXQoa2V5T3JVcmwsIHQpO1xuXG4gICAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5T3JVcmwpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQgfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICAgIGNvbnN0IGJhc2VSYXRlID0gb3B0cy5yYXRlID8/IDE7XG4gICAgICAgIGNvbnN0IGppdHRlciA9IG9wdHMuaml0dGVyID8/IDA7XG4gICAgICAgIGlmIChzb3VyY2UucGxheWJhY2tSYXRlKSB7XG4gICAgICAgICAgc291cmNlLnBsYXliYWNrUmF0ZS52YWx1ZSA9XG4gICAgICAgICAgICBqaXR0ZXIgPiAwXG4gICAgICAgICAgICAgID8gTWF0aC5tYXgoMC4yNSwgYmFzZVJhdGUgKyAoTWF0aC5yYW5kb20oKSAqIDIgLSAxKSAqIGppdHRlcilcbiAgICAgICAgICAgICAgOiBiYXNlUmF0ZTtcbiAgICAgICAgfVxuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgICAgZ2Fpbi5jb25uZWN0KHNmeEdhaW4pO1xuICAgICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIH0pO1xuICAgIH0sXG4gICAgc2V0TXV0ZWQobmV4dCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSBCb29sZWFuKG5leHQpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgfSxcbiAgICB0b2dnbGVNdXRlKCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSAhbXV0ZWQ7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICAgIHJldHVybiBtdXRlZDtcbiAgICB9LFxuICAgIGlzTXV0ZWQ6ICgpID0+IG11dGVkLFxuICAgIHNldEJnbVZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIGJnbVZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgc2V0U2Z4Vm9sdW1lKHZvbHVtZSkge1xuICAgICAgc2Z4Vm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBkaXNwb3NlKCkge1xuICAgICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgICAgc3RvcEJnbSgpO1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGNvbnN0IHRvQ2xvc2UgPSBjdHg7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgbWFzdGVyR2FpbiA9IG51bGw7XG4gICAgICBiZ21HYWluID0gbnVsbDtcbiAgICAgIHNmeEdhaW4gPSBudWxsO1xuICAgICAgdm9pZCB0b0Nsb3NlPy5jbG9zZT8uKCkuY2F0Y2goKCkgPT4ge30pO1xuICAgIH0sXG4gIH07XG59XG4iLCAiaW1wb3J0IHsgY3JlYXRlQXVkaW8sIHR5cGUgQXVkaW9NYW5hZ2VyIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpbyc7XG5cbmNvbnN0IFRSQUNLUyA9IHtcbiAgYmdtOiAnYXNzZXRzL2F1ZGlvL2xhYl9iZ20ubXAzJyxcbiAgcm90YXRlOiAnYXNzZXRzL2F1ZGlvL3NmeF9yb3RhdGUud2F2JyxcbiAgdmFsdmU6ICdhc3NldHMvYXVkaW8vc2Z4X3ZhbHZlLndhdicsXG4gIHB1bHNlSGl0OiAnYXNzZXRzL2F1ZGlvL3NmeF9wdWxzZV9oaXQud2F2JyxcbiAgb3JnYW5Db21wbGV0ZTogJ2Fzc2V0cy9hdWRpby9zZnhfb3JnYW5fY29tcGxldGUud2F2JyxcbiAgaGF6YXJkOiAnYXNzZXRzL2F1ZGlvL3NmeF9oYXphcmQud2F2JyxcbiAgdHVtb3JXYXJuOiAnYXNzZXRzL2F1ZGlvL3NmeF90dW1vcl93YXJuLndhdicsXG4gIHVwZ3JhZGU6ICdhc3NldHMvYXVkaW8vc2Z4X3VwZ3JhZGUud2F2JyxcbiAgZ2FtZW92ZXI6ICdhc3NldHMvYXVkaW8vc2Z4X2dhbWVvdmVyLndhdicsXG59IGFzIGNvbnN0O1xuXG5leHBvcnQgY2xhc3MgTGFiQXVkaW8ge1xuICBwcml2YXRlIG1ncjogQXVkaW9NYW5hZ2VyO1xuICBwcml2YXRlIGxvYWRlZCA9IGZhbHNlO1xuICBwcml2YXRlIGJnbVN0YXJ0ZWQgPSBmYWxzZTtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICB0aGlzLm1nciA9IGNyZWF0ZUF1ZGlvKHtcbiAgICAgIGJnbVZvbHVtZTogMC4zNCxcbiAgICAgIHNmeFZvbHVtZTogMC42NSxcbiAgICAgIG11dGVTdG9yYWdlS2V5OiAnc3RlbV9mYXRlX3JvdXRlcl9tdXRlZCcsXG4gICAgICBkZWZhdWx0U2Z4TWluR2FwTXM6IDQ1LFxuICAgIH0pO1xuICB9XG5cbiAgYXN5bmMgaW5pdCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAodGhpcy5sb2FkZWQpIHJldHVybjtcbiAgICB0aGlzLmxvYWRlZCA9IHRydWU7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IHRoaXMubWdyLmxvYWQoVFJBQ0tTKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEF1ZGlvIGZhaWx1cmUgbXVzdCBuZXZlciBibG9jayBnYW1lcGxheVxuICAgIH1cbiAgfVxuXG4gIHVubG9ja0FuZFN0YXJ0QmdtKCk6IHZvaWQge1xuICAgIHRyeSB7XG4gICAgICB0aGlzLm1nci51bmxvY2soKTtcbiAgICAgIGlmICghdGhpcy5iZ21TdGFydGVkKSB7XG4gICAgICAgIHRoaXMuYmdtU3RhcnRlZCA9IHRydWU7XG4gICAgICAgIHRoaXMubWdyLnBsYXlCZ20oJ2JnbScsIHsgbG9vcDogdHJ1ZSwgdm9sdW1lOiAwLjM0LCBmYWRlTXM6IDYwMCB9KTtcbiAgICAgIH1cbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIElnbm9yZSBhdXRvcGxheSBlZGdlIGNhc2VzXG4gICAgfVxuICB9XG5cbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuIHtcbiAgICBjb25zdCBtdXRlZCA9IHRoaXMubWdyLnRvZ2dsZU11dGUoKTtcbiAgICBpZiAoIW11dGVkICYmICF0aGlzLmJnbVN0YXJ0ZWQpIHtcbiAgICAgIHRoaXMudW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICB9XG4gICAgcmV0dXJuIG11dGVkO1xuICB9XG5cbiAgaXNNdXRlZCgpOiBib29sZWFuIHtcbiAgICByZXR1cm4gdGhpcy5tZ3IuaXNNdXRlZCgpO1xuICB9XG5cbiAgcGxheVJvdGF0ZSgpOiB2b2lkIHtcbiAgICB0aGlzLm1nci5wbGF5U2Z4KCdyb3RhdGUnLCB7IHZvbHVtZTogMC41NSwgaml0dGVyOiAwLjA4IH0pO1xuICB9XG5cbiAgcGxheVZhbHZlKCk6IHZvaWQge1xuICAgIHRoaXMubWdyLnBsYXlTZngoJ3ZhbHZlJywgeyB2b2x1bWU6IDAuNjUsIGppdHRlcjogMC4wNiB9KTtcbiAgfVxuXG4gIHBsYXlQdWxzZUhpdCgpOiB2b2lkIHtcbiAgICB0aGlzLm1nci5wbGF5U2Z4KCdwdWxzZUhpdCcsIHsgdm9sdW1lOiAwLjYsIGppdHRlcjogMC4wNSB9KTtcbiAgfVxuXG4gIHBsYXlPcmdhbkNvbXBsZXRlKCk6IHZvaWQge1xuICAgIHRoaXMubWdyLnBsYXlTZngoJ29yZ2FuQ29tcGxldGUnLCB7IHZvbHVtZTogMC43OCB9KTtcbiAgfVxuXG4gIHBsYXlIYXphcmQoKTogdm9pZCB7XG4gICAgdGhpcy5tZ3IucGxheVNmeCgnaGF6YXJkJywgeyB2b2x1bWU6IDAuNjIgfSk7XG4gIH1cblxuICBwbGF5VHVtb3JXYXJuKCk6IHZvaWQge1xuICAgIHRoaXMubWdyLnBsYXlTZngoJ3R1bW9yV2FybicsIHsgdm9sdW1lOiAwLjY1IH0pO1xuICB9XG5cbiAgcGxheVVwZ3JhZGUoKTogdm9pZCB7XG4gICAgdGhpcy5tZ3IucGxheVNmeCgndXBncmFkZScsIHsgdm9sdW1lOiAwLjcyIH0pO1xuICB9XG5cbiAgcGxheUdhbWVPdmVyKCk6IHZvaWQge1xuICAgIHRoaXMubWdyLnBsYXlTZngoJ2dhbWVvdmVyJywgeyB2b2x1bWU6IDAuNzUgfSk7XG4gIH1cblxuICBkaXNwb3NlKCk6IHZvaWQge1xuICAgIHRoaXMubWdyLmRpc3Bvc2UoKTtcbiAgfVxufVxuIiwgImltcG9ydCBQaGFzZXIgZnJvbSAncGhhc2VyJztcbmltcG9ydCB7IGxvYWRTdGF0ZSwgcmVnaXN0ZXJBdXRvU2F2ZSwgc2F2ZVN0YXRlIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5pbXBvcnQgeyBMYWJBdWRpbyB9IGZyb20gJy4uL2F1ZGlvJztcbmltcG9ydCB7XG4gIENIQU1CRVJfUE9TSVRJT05TLFxuICBGQUNUT1JfQ09MT1JTLFxuICBGQUNUT1JfT1JERVIsXG4gIEdSSURfQ09MUyxcbiAgR1JJRF9ST1dTLFxuICBIQVpBUkRfTUVUQSxcbiAgU09VUkNFX1BPUyxcbiAgVVBHUkFERV9DQVRBTE9HLFxuICBnZXRCYXRjaENvbmZpZyxcbn0gZnJvbSAnLi4vY29uc3RhbnRzJztcbmltcG9ydCB7XG4gIGNyZWF0ZUJhdGNoR3JpZCxcbiAgZGlyRGVsdGEsXG4gIGdldE9wZW5EaXJzLFxuICBpc1RpbGVCbG9ja2VkQnlIYXphcmQsXG4gIGlzVmFsaWRDb29yZCxcbiAgb3Bwb3NpdGVEaXIsXG4gIHRpbGVIYXNQb3J0LFxufSBmcm9tICcuLi9ncmlkJztcbmltcG9ydCB0eXBlIHtcbiAgRGlyZWN0aW9uLFxuICBGYWN0b3JUeXBlLFxuICBHYW1lU3RhdGVTbmFwc2hvdCxcbiAgSGF6YXJkVHlwZSxcbiAgT3JnYW5DaGFtYmVyU3RhdGUsXG4gIE9yZ2FuVHlwZSxcbiAgUHVsc2VFbnRpdHksXG4gIFNhdmVEYXRhLFxuICBTY3JlZW5TdGF0ZSxcbiAgVGlsZURhdGEsXG4gIFVwZ3JhZGVMZXZlbHMsXG59IGZyb20gJy4uL3R5cGVzJztcbmltcG9ydCB7IExhYlVJIH0gZnJvbSAnLi4vdWknO1xuXG5pbnRlcmZhY2UgRmxvYXRpbmdUZXh0SXRlbSB7XG4gIHg6IG51bWJlcjtcbiAgeTogbnVtYmVyO1xuICB2eTogbnVtYmVyO1xuICBsaWZlOiBudW1iZXI7XG4gIG1heExpZmU6IG51bWJlcjtcbiAgdGV4dDogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG59XG5cbmludGVyZmFjZSBCdXJzdFBhcnRpY2xlIHtcbiAgeDogbnVtYmVyO1xuICB5OiBudW1iZXI7XG4gIHZ4OiBudW1iZXI7XG4gIHZ5OiBudW1iZXI7XG4gIHJhZGl1czogbnVtYmVyO1xuICBjb2xvcjogbnVtYmVyO1xuICBsaWZlOiBudW1iZXI7XG4gIG1heExpZmU6IG51bWJlcjtcbn1cblxuY29uc3QgREVGQVVMVF9TQVZFOiBTYXZlRGF0YSA9IHtcbiAgc2NoZW1hVmVyc2lvbjogMSxcbiAgaGlnaFNjb3JlOiAwLFxuICBiZXN0QmF0Y2g6IDEsXG4gIHRvdGFsT3JnYW5zOiAwLFxufTtcblxuZXhwb3J0IGNsYXNzIEdhbWVTY2VuZSBleHRlbmRzIFBoYXNlci5TY2VuZSB7XG4gIHByaXZhdGUgYXVkaW8hOiBMYWJBdWRpbztcbiAgcHJpdmF0ZSB1aSE6IExhYlVJO1xuXG4gIC8vIExheW91dCBtZXRyaWNzXG4gIHByaXZhdGUgYm9hcmRYID0gMDtcbiAgcHJpdmF0ZSBib2FyZFkgPSAwO1xuICBwcml2YXRlIHRpbGVTaXplID0gOTY7XG5cbiAgLy8gUGhhc2VyIGxheWVyc1xuICBwcml2YXRlIGJnSW1hZ2UhOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHByaXZhdGUgYm9hcmRHZnghOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgcHVsc2VHZnghOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgZnhHZnghOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG5cbiAgcHJpdmF0ZSBzb3VyY2VTcHJpdGUhOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHByaXZhdGUgY2hhbWJlclNwcml0ZXM6IFJlY29yZDxPcmdhblR5cGUsIFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZT4gPSB7fSBhcyBSZWNvcmQ8XG4gICAgT3JnYW5UeXBlLFxuICAgIFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZVxuICA+O1xuICBwcml2YXRlIGNoYW1iZXJMYWJlbHM6IFJlY29yZDxPcmdhblR5cGUsIFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0PiA9IHt9IGFzIFJlY29yZDxcbiAgICBPcmdhblR5cGUsXG4gICAgUGhhc2VyLkdhbWVPYmplY3RzLlRleHRcbiAgPjtcbiAgcHJpdmF0ZSB2YWx2ZUxhYmVsczogTWFwPHN0cmluZywgUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ+ID0gbmV3IE1hcCgpO1xuICBwcml2YXRlIGhhemFyZFNwcml0ZXM6IE1hcDxzdHJpbmcsIFBoYXNlci5HYW1lT2JqZWN0cy5TcHJpdGU+ID0gbmV3IE1hcCgpO1xuICBwcml2YXRlIGZsb2F0aW5nVGV4dHM6IEZsb2F0aW5nVGV4dEl0ZW1bXSA9IFtdO1xuICBwcml2YXRlIHBhcnRpY2xlczogQnVyc3RQYXJ0aWNsZVtdID0gW107XG5cbiAgLy8gU2ltdWxhdGlvbiBzdGF0ZVxuICBwcml2YXRlIHNjcmVlbjogU2NyZWVuU3RhdGUgPSAndGl0bGUnO1xuICBwcml2YXRlIGdyaWQ6IFRpbGVEYXRhW11bXSA9IFtdO1xuICBwcml2YXRlIHB1bHNlczogUHVsc2VFbnRpdHlbXSA9IFtdO1xuICBwcml2YXRlIG5leHRQdWxzZUlkID0gMTtcbiAgcHJpdmF0ZSBvcmdhbnM6IE9yZ2FuQ2hhbWJlclN0YXRlW10gPSBbXTtcblxuICBwcml2YXRlIGJhdGNoID0gMTtcbiAgcHJpdmF0ZSBzY29yZSA9IDA7XG4gIHByaXZhdGUgaGlnaFNjb3JlID0gMDtcbiAgcHJpdmF0ZSBiZXN0QmF0Y2ggPSAxO1xuICBwcml2YXRlIGNyZWRpdHMgPSAwO1xuICBwcml2YXRlIHJlc2VydmVzID0gMTAwO1xuICBwcml2YXRlIG1heFJlc2VydmVzID0gMTAwO1xuICBwcml2YXRlIHR1bW9yUmlzayA9IDA7XG4gIHByaXZhdGUgb3JnYW5zQ29tcGxldGVkVG90YWwgPSAwO1xuICBwcml2YXRlIHBhdXNlZCA9IGZhbHNlO1xuICBwcml2YXRlIGZhc3RNb2RlID0gZmFsc2U7XG4gIHByaXZhdGUgZ2FtZU92ZXJSZWFzb24gPSAnJztcblxuICBwcml2YXRlIHVwZ3JhZGVzOiBVcGdyYWRlTGV2ZWxzID0ge1xuICAgIHJhcGlkVmFsdmVzOiAwLFxuICAgIHNoaWVsZGVkQ29uZHVpdHM6IDAsXG4gICAgZ3Jvd3RoSG9ybW9uZXM6IDAsXG4gICAgdHVtb3JTdXBwcmVzc29yOiAwLFxuICB9O1xuXG4gIHByaXZhdGUgZW1pdFRpbWVyID0gMDtcbiAgcHJpdmF0ZSBoYXphcmRUaW1lciA9IDQuNTtcbiAgcHJpdmF0ZSBhbmltVGltZSA9IDA7XG4gIHByaXZhdGUgaG92ZXJDb2wgPSAtMTtcbiAgcHJpdmF0ZSBob3ZlclJvdyA9IC0xO1xuICBwcml2YXRlIGN1cnNvckNvbCA9IDM7XG4gIHByaXZhdGUgY3Vyc29yUm93ID0gMTtcbiAgcHJpdmF0ZSBnYW1lcGFkQ29vbGRvd24gPSAwO1xuICBwcml2YXRlIGxhc3RHYW1lcGFkQSA9IGZhbHNlO1xuXG4gIHByaXZhdGUgdW5zdWJzY3JpYmVBdXRvU2F2ZTogKCgpID0+IHZvaWQpIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgb25SZXNpemVCb3VuZCE6ICgpID0+IHZvaWQ7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgc3VwZXIoeyBrZXk6ICdHYW1lU2NlbmUnIH0pO1xuICB9XG5cbiAgc2V0RGVwZW5kZW5jaWVzKGF1ZGlvOiBMYWJBdWRpbywgdWk6IExhYlVJKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpbyA9IGF1ZGlvO1xuICAgIHRoaXMudWkgPSB1aTtcbiAgfVxuXG4gIHByZWxvYWQoKTogdm9pZCB7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdsYWJfYmFja2Ryb3AnLCAnYXNzZXRzL2JhY2tncm91bmRzL2xhYl9iYWNrZHJvcC5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ3N0ZW1fY2VsbF9zb3VyY2UnLCAnYXNzZXRzL3Nwcml0ZXMvc3RlbV9jZWxsX3NvdXJjZS5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ29yZ2FuX2hlYXJ0JywgJ2Fzc2V0cy9zcHJpdGVzL29yZ2FuX2hlYXJ0LnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnb3JnYW5fbmV1cm9uJywgJ2Fzc2V0cy9zcHJpdGVzL29yZ2FuX25ldXJvbi5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ29yZ2FuX2Jsb29kJywgJ2Fzc2V0cy9zcHJpdGVzL29yZ2FuX2Jsb29kLnBuZycpO1xuICAgIHRoaXMubG9hZC5zcHJpdGVzaGVldCgnaGF6YXJkcycsICdhc3NldHMvc3ByaXRlcy9oYXphcmRzX3NoZWV0XzR4MS5wbmcnLCB7XG4gICAgICBmcmFtZVdpZHRoOiAyNTYsXG4gICAgICBmcmFtZUhlaWdodDogMjU2LFxuICAgIH0pO1xuICB9XG5cbiAgY3JlYXRlKCk6IHZvaWQge1xuICAgIC8vIFJlc2V0IHNpbmdsZXRvbiBzY2VuZSBzdGF0ZSBjbGVhbmx5XG4gICAgdGhpcy5wdWxzZXMgPSBbXTtcbiAgICB0aGlzLm5leHRQdWxzZUlkID0gMTtcbiAgICB0aGlzLnJlc2VydmVzID0gMTAwO1xuICAgIHRoaXMubWF4UmVzZXJ2ZXMgPSAxMDA7XG4gICAgdGhpcy50dW1vclJpc2sgPSAwO1xuICAgIHRoaXMuc2NvcmUgPSAwO1xuICAgIHRoaXMuY3JlZGl0cyA9IDA7XG4gICAgdGhpcy5iYXRjaCA9IDE7XG4gICAgdGhpcy5vcmdhbnNDb21wbGV0ZWRUb3RhbCA9IDA7XG4gICAgdGhpcy5wYXVzZWQgPSBmYWxzZTtcbiAgICB0aGlzLmZhc3RNb2RlID0gZmFsc2U7XG4gICAgdGhpcy5ob3ZlckNvbCA9IC0xO1xuICAgIHRoaXMuaG92ZXJSb3cgPSAtMTtcbiAgICB0aGlzLmN1cnNvckNvbCA9IDM7XG4gICAgdGhpcy5jdXJzb3JSb3cgPSAxO1xuICAgIHRoaXMuZmxvYXRpbmdUZXh0cyA9IFtdO1xuICAgIHRoaXMucGFydGljbGVzID0gW107XG4gICAgdGhpcy52YWx2ZUxhYmVscy5jbGVhcigpO1xuICAgIHRoaXMuaGF6YXJkU3ByaXRlcy5jbGVhcigpO1xuXG4gICAgLy8gQmFja2Ryb3BcbiAgICB0aGlzLmJnSW1hZ2UgPSB0aGlzLmFkZC5pbWFnZSgwLCAwLCAnbGFiX2JhY2tkcm9wJykuc2V0T3JpZ2luKDAuNSwgMC41KS5zZXREZXB0aCgwKTtcblxuICAgIC8vIEdyYXBoaWNzIGxheWVyc1xuICAgIHRoaXMuYm9hcmRHZnggPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDIpO1xuICAgIHRoaXMucHVsc2VHZnggPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDUpO1xuICAgIHRoaXMuZnhHZnggPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDgpO1xuXG4gICAgLy8gU291cmNlICYgT3JnYW4gQ2hhbWJlciBTcHJpdGVzXG4gICAgdGhpcy5zb3VyY2VTcHJpdGUgPSB0aGlzLmFkZC5pbWFnZSgwLCAwLCAnc3RlbV9jZWxsX3NvdXJjZScpLnNldERlcHRoKDQpO1xuICAgIGNvbnN0IG9yZ2FuS2V5czogUmVjb3JkPE9yZ2FuVHlwZSwgc3RyaW5nPiA9IHtcbiAgICAgIGNhcmRpYWM6ICdvcmdhbl9oZWFydCcsXG4gICAgICBuZXVyYWw6ICdvcmdhbl9uZXVyb24nLFxuICAgICAgYmxvb2Q6ICdvcmdhbl9ibG9vZCcsXG4gICAgfTtcbiAgICAoWydjYXJkaWFjJywgJ25ldXJhbCcsICdibG9vZCddIGFzIE9yZ2FuVHlwZVtdKS5mb3JFYWNoKChvcmcpID0+IHtcbiAgICAgIHRoaXMuY2hhbWJlclNwcml0ZXNbb3JnXSA9IHRoaXMuYWRkLmltYWdlKDAsIDAsIG9yZ2FuS2V5c1tvcmddKS5zZXREZXB0aCg0KTtcbiAgICAgIHRoaXMuY2hhbWJlckxhYmVsc1tvcmddID0gdGhpcy5hZGRcbiAgICAgICAgLnRleHQoMCwgMCwgJycsIHtcbiAgICAgICAgICBmb250RmFtaWx5OiAnQ2hha3JhUGV0Y2gsIHNhbnMtc2VyaWYnLFxuICAgICAgICAgIGZvbnRTaXplOiAnMTNweCcsXG4gICAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICAgICAgY29sb3I6ICcjZWVmNmZmJyxcbiAgICAgICAgICBiYWNrZ3JvdW5kQ29sb3I6ICdyZ2JhKDgsIDEzLCAzMCwgMC44MiknLFxuICAgICAgICAgIHBhZGRpbmc6IHsgeDogNiwgeTogMiB9LFxuICAgICAgICB9KVxuICAgICAgICAuc2V0T3JpZ2luKDAuNSwgMClcbiAgICAgICAgLnNldERlcHRoKDcpO1xuICAgIH0pO1xuXG4gICAgLy8gSW5pdGlhbGl6ZSBwcmV2aWV3IGJvYXJkIGJlaGluZCBUaXRsZVxuICAgIHRoaXMuaW5pdEJhdGNoQm9hcmQoMSk7XG4gICAgdGhpcy5zY3JlZW4gPSAndGl0bGUnO1xuXG4gICAgLy8gTGF5b3V0ICYgcmVzaXplIGxpc3RlbmVyXG4gICAgdGhpcy5sYXlvdXRCb2FyZCgpO1xuICAgIHRoaXMub25SZXNpemVCb3VuZCA9ICgpID0+IHRoaXMubGF5b3V0Qm9hcmQoKTtcbiAgICB0aGlzLnNjYWxlLm9uKCdyZXNpemUnLCB0aGlzLm9uUmVzaXplQm91bmQpO1xuXG4gICAgLy8gUG9pbnRlciBpbnB1dFxuICAgIHRoaXMuaW5wdXQub24oJ3BvaW50ZXJtb3ZlJywgKHB0cjogUGhhc2VyLklucHV0LlBvaW50ZXIpID0+IHtcbiAgICAgIGNvbnN0IGNlbGwgPSB0aGlzLnBpeGVsVG9DZWxsKHB0ci54LCBwdHIueSk7XG4gICAgICBpZiAoY2VsbCkge1xuICAgICAgICB0aGlzLmhvdmVyQ29sID0gY2VsbC5jb2w7XG4gICAgICAgIHRoaXMuaG92ZXJSb3cgPSBjZWxsLnJvdztcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMuaG92ZXJDb2wgPSAtMTtcbiAgICAgICAgdGhpcy5ob3ZlclJvdyA9IC0xO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgdGhpcy5pbnB1dC5vbigncG9pbnRlcmRvd24nLCAocHRyOiBQaGFzZXIuSW5wdXQuUG9pbnRlcikgPT4ge1xuICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5wYXVzZWQpIHJldHVybjtcbiAgICAgIGNvbnN0IGNlbGwgPSB0aGlzLnBpeGVsVG9DZWxsKHB0ci54LCBwdHIueSk7XG4gICAgICBpZiAoY2VsbCkge1xuICAgICAgICB0aGlzLmN1cnNvckNvbCA9IGNlbGwuY29sO1xuICAgICAgICB0aGlzLmN1cnNvclJvdyA9IGNlbGwucm93O1xuICAgICAgICB0aGlzLmludGVyYWN0VGlsZShjZWxsLmNvbCwgY2VsbC5yb3cpO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgLy8gS2V5Ym9hcmQgY29udHJvbHNcbiAgICB0aGlzLmlucHV0LmtleWJvYXJkPy5vbigna2V5ZG93bicsIChldjogS2V5Ym9hcmRFdmVudCkgPT4ge1xuICAgICAgaWYgKHRoaXMuc2NyZWVuID09PSAndGl0bGUnICYmIChldi5jb2RlID09PSAnU3BhY2UnIHx8IGV2LmNvZGUgPT09ICdFbnRlcicpKSB7XG4gICAgICAgIHRoaXMuc3RhcnROZXdSdW4oKTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKGV2LmNvZGUgPT09ICdLZXlNJykge1xuICAgICAgICBjb25zdCBtdXRlZCA9IHRoaXMuYXVkaW8udG9nZ2xlTXV0ZSgpO1xuICAgICAgICB0aGlzLnVpLnVwZGF0ZU11dGVCdXR0b24obXV0ZWQpO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAoZXYuY29kZSA9PT0gJ0tleVAnICYmIHRoaXMuc2NyZWVuID09PSAncGxheWluZycpIHtcbiAgICAgICAgdGhpcy50b2dnbGVQYXVzZSgpO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLnBhdXNlZCkgcmV0dXJuO1xuXG4gICAgICBpZiAoZXYuY29kZSA9PT0gJ0Fycm93VXAnIHx8IGV2LmNvZGUgPT09ICdLZXlXJykge1xuICAgICAgICB0aGlzLmN1cnNvclJvdyA9IE1hdGgubWF4KDAsIHRoaXMuY3Vyc29yUm93IC0gMSk7XG4gICAgICB9IGVsc2UgaWYgKGV2LmNvZGUgPT09ICdBcnJvd0Rvd24nIHx8IGV2LmNvZGUgPT09ICdLZXlTJykge1xuICAgICAgICB0aGlzLmN1cnNvclJvdyA9IE1hdGgubWluKEdSSURfUk9XUyAtIDEsIHRoaXMuY3Vyc29yUm93ICsgMSk7XG4gICAgICB9IGVsc2UgaWYgKGV2LmNvZGUgPT09ICdBcnJvd0xlZnQnIHx8IGV2LmNvZGUgPT09ICdLZXlBJykge1xuICAgICAgICB0aGlzLmN1cnNvckNvbCA9IE1hdGgubWF4KDAsIHRoaXMuY3Vyc29yQ29sIC0gMSk7XG4gICAgICB9IGVsc2UgaWYgKGV2LmNvZGUgPT09ICdBcnJvd1JpZ2h0JyB8fCBldi5jb2RlID09PSAnS2V5RCcpIHtcbiAgICAgICAgdGhpcy5jdXJzb3JDb2wgPSBNYXRoLm1pbihHUklEX0NPTFMgLSAxLCB0aGlzLmN1cnNvckNvbCArIDEpO1xuICAgICAgfSBlbHNlIGlmIChldi5jb2RlID09PSAnU3BhY2UnIHx8IGV2LmNvZGUgPT09ICdFbnRlcicpIHtcbiAgICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgICB0aGlzLmludGVyYWN0VGlsZSh0aGlzLmN1cnNvckNvbCwgdGhpcy5jdXJzb3JSb3cpO1xuICAgICAgfSBlbHNlIGlmIChldi5jb2RlID09PSAnRGlnaXQxJykge1xuICAgICAgICB0aGlzLmludGVyYWN0VGlsZSgyLCAxKTtcbiAgICAgIH0gZWxzZSBpZiAoZXYuY29kZSA9PT0gJ0RpZ2l0MicpIHtcbiAgICAgICAgdGhpcy5pbnRlcmFjdFRpbGUoMywgMik7XG4gICAgICB9IGVsc2UgaWYgKGV2LmNvZGUgPT09ICdEaWdpdDMnKSB7XG4gICAgICAgIHRoaXMuaW50ZXJhY3RUaWxlKDQsIDEpO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgLy8gQ2xlYW51cCBvbiBzaHV0ZG93blxuICAgIHRoaXMuZXZlbnRzLm9uY2UoJ3NodXRkb3duJywgKCkgPT4ge1xuICAgICAgdGhpcy5zY2FsZS5vZmYoJ3Jlc2l6ZScsIHRoaXMub25SZXNpemVCb3VuZCk7XG4gICAgICBpZiAodGhpcy51bnN1YnNjcmliZUF1dG9TYXZlKSB7XG4gICAgICAgIHRoaXMudW5zdWJzY3JpYmVBdXRvU2F2ZSgpO1xuICAgICAgICB0aGlzLnVuc3Vic2NyaWJlQXV0b1NhdmUgPSBudWxsO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgLy8gSHlkcmF0ZSBzYXZlZCByZWNvcmRzXG4gICAgdGhpcy5oeWRyYXRlU2F2ZSgpO1xuICAgIHRoaXMudWkuc3luYyh0aGlzLmdldFNuYXBzaG90KCkpO1xuICB9XG5cbiAgcHJpdmF0ZSBhc3luYyBoeWRyYXRlU2F2ZSgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICB0cnkge1xuICAgICAgY29uc3Qgc2F2ZWQgPSBhd2FpdCBsb2FkU3RhdGU8U2F2ZURhdGE+KCdzdGVtX2ZhdGVfc2F2ZV92MScsIERFRkFVTFRfU0FWRSk7XG4gICAgICB0aGlzLmhpZ2hTY29yZSA9IE51bWJlci5pc0Zpbml0ZShzYXZlZD8uaGlnaFNjb3JlKSA/IHNhdmVkLmhpZ2hTY29yZSA6IDA7XG4gICAgICB0aGlzLmJlc3RCYXRjaCA9IE51bWJlci5pc0Zpbml0ZShzYXZlZD8uYmVzdEJhdGNoKSA/IE1hdGgubWF4KDEsIHNhdmVkLmJlc3RCYXRjaCkgOiAxO1xuICAgIH0gY2F0Y2gge1xuICAgICAgdGhpcy5oaWdoU2NvcmUgPSAwO1xuICAgICAgdGhpcy5iZXN0QmF0Y2ggPSAxO1xuICAgIH1cblxuICAgIHRoaXMudWkuc2V0UmVhZHkodGhpcy5oaWdoU2NvcmUsIHRoaXMuYmVzdEJhdGNoKTtcbiAgICB0aGlzLnVpLnVwZGF0ZU11dGVCdXR0b24odGhpcy5hdWRpby5pc011dGVkKCkpO1xuXG4gICAgdGhpcy51bnN1YnNjcmliZUF1dG9TYXZlID0gcmVnaXN0ZXJBdXRvU2F2ZShcbiAgICAgICgpID0+ICh7XG4gICAgICAgIHN0ZW1fZmF0ZV9zYXZlX3YxOiB7XG4gICAgICAgICAgc2NoZW1hVmVyc2lvbjogMSxcbiAgICAgICAgICBoaWdoU2NvcmU6IE1hdGgubWF4KHRoaXMuaGlnaFNjb3JlLCBNYXRoLmZsb29yKHRoaXMuc2NvcmUpKSxcbiAgICAgICAgICBiZXN0QmF0Y2g6IE1hdGgubWF4KHRoaXMuYmVzdEJhdGNoLCB0aGlzLmJhdGNoKSxcbiAgICAgICAgICB0b3RhbE9yZ2FuczogdGhpcy5vcmdhbnNDb21wbGV0ZWRUb3RhbCxcbiAgICAgICAgfSxcbiAgICAgIH0pLFxuICAgICAgeyBpbnRlcnZhbE1zOiAxMjAwMCB9LFxuICAgICk7XG4gIH1cblxuICBwcml2YXRlIHBlcnNpc3RSZWNvcmRzKCk6IHZvaWQge1xuICAgIGNvbnN0IG5ld0hpZ2ggPSBNYXRoLm1heCh0aGlzLmhpZ2hTY29yZSwgTWF0aC5mbG9vcih0aGlzLnNjb3JlKSk7XG4gICAgY29uc3QgbmV3QmVzdEJhdGNoID0gTWF0aC5tYXgodGhpcy5iZXN0QmF0Y2gsIHRoaXMuYmF0Y2gpO1xuICAgIHRoaXMuaGlnaFNjb3JlID0gbmV3SGlnaDtcbiAgICB0aGlzLmJlc3RCYXRjaCA9IG5ld0Jlc3RCYXRjaDtcbiAgICB2b2lkIHNhdmVTdGF0ZTxTYXZlRGF0YT4oJ3N0ZW1fZmF0ZV9zYXZlX3YxJywge1xuICAgICAgc2NoZW1hVmVyc2lvbjogMSxcbiAgICAgIGhpZ2hTY29yZTogbmV3SGlnaCxcbiAgICAgIGJlc3RCYXRjaDogbmV3QmVzdEJhdGNoLFxuICAgICAgdG90YWxPcmdhbnM6IHRoaXMub3JnYW5zQ29tcGxldGVkVG90YWwsXG4gICAgfSk7XG4gIH1cblxuICAvLyAtLS0gUHVibGljIEFQSSBmb3IgVUkgYW5kIHdpbmRvdy5nYW1lIC0tLVxuXG4gIHN0YXJ0TmV3UnVuKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICB0aGlzLmJhdGNoID0gMTtcbiAgICB0aGlzLnNjb3JlID0gMDtcbiAgICB0aGlzLmNyZWRpdHMgPSAwO1xuICAgIHRoaXMubWF4UmVzZXJ2ZXMgPSAxMDA7XG4gICAgdGhpcy5yZXNlcnZlcyA9IDEwMDtcbiAgICB0aGlzLnR1bW9yUmlzayA9IDA7XG4gICAgdGhpcy5vcmdhbnNDb21wbGV0ZWRUb3RhbCA9IDA7XG4gICAgdGhpcy5wYXVzZWQgPSBmYWxzZTtcbiAgICB0aGlzLmZhc3RNb2RlID0gZmFsc2U7XG4gICAgdGhpcy5nYW1lT3ZlclJlYXNvbiA9ICcnO1xuICAgIHRoaXMudXBncmFkZXMgPSB7XG4gICAgICByYXBpZFZhbHZlczogMCxcbiAgICAgIHNoaWVsZGVkQ29uZHVpdHM6IDAsXG4gICAgICBncm93dGhIb3Jtb25lczogMCxcbiAgICAgIHR1bW9yU3VwcHJlc3NvcjogMCxcbiAgICB9O1xuXG4gICAgdGhpcy5pbml0QmF0Y2hCb2FyZCgxKTtcbiAgICB0aGlzLnNjcmVlbiA9ICdwbGF5aW5nJztcbiAgICB0aGlzLnVpLnNob3dUb2FzdCgnQmF0Y2ggMSBTdGFydGVkIFx1MjAxNCBSb3V0ZSBwdWxzZXMgdG8gdGFyZ2V0IG9yZ2FucyEnLCAnaW5mbycpO1xuICAgIHRoaXMudWkuc3luYyh0aGlzLmdldFNuYXBzaG90KCkpO1xuICB9XG5cbiAgbmV4dEJhdGNoKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICB0aGlzLmJhdGNoICs9IDE7XG4gICAgdGhpcy5iZXN0QmF0Y2ggPSBNYXRoLm1heCh0aGlzLmJlc3RCYXRjaCwgdGhpcy5iYXRjaCk7XG4gICAgdGhpcy5yZXNlcnZlcyA9IE1hdGgubWluKHRoaXMubWF4UmVzZXJ2ZXMsIHRoaXMucmVzZXJ2ZXMgKyAzNSk7XG4gICAgdGhpcy5pbml0QmF0Y2hCb2FyZCh0aGlzLmJhdGNoKTtcbiAgICB0aGlzLnNjcmVlbiA9ICdwbGF5aW5nJztcbiAgICB0aGlzLnBhdXNlZCA9IGZhbHNlO1xuICAgIHRoaXMucGVyc2lzdFJlY29yZHMoKTtcbiAgICB0aGlzLnVpLnNob3dUb2FzdChgQmF0Y2ggJHt0aGlzLmJhdGNofSBcdTIwMTQgV2F0Y2ggZm9yIGxhYiBoYXphcmRzIWAsICdpbmZvJyk7XG4gICAgdGhpcy51aS5zeW5jKHRoaXMuZ2V0U25hcHNob3QoKSk7XG4gIH1cblxuICBidXlVcGdyYWRlKGlkOiBrZXlvZiBVcGdyYWRlTGV2ZWxzKTogYm9vbGVhbiB7XG4gICAgY29uc3QgZGVmID0gVVBHUkFERV9DQVRBTE9HLmZpbmQoKHUpID0+IHUuaWQgPT09IGlkKTtcbiAgICBpZiAoIWRlZikgcmV0dXJuIGZhbHNlO1xuICAgIGNvbnN0IGx2bCA9IHRoaXMudXBncmFkZXNbaWRdO1xuICAgIGNvbnN0IGNvc3QgPSBkZWYuYmFzZUNvc3QgKyBsdmwgKiBkZWYuY29zdFN0ZXA7XG4gICAgaWYgKCghZGVmLmlzQ29uc3VtYWJsZSAmJiBsdmwgPj0gZGVmLm1heExldmVsKSB8fCB0aGlzLmNyZWRpdHMgPCBjb3N0KSB7XG4gICAgICByZXR1cm4gZmFsc2U7XG4gICAgfVxuXG4gICAgdGhpcy5jcmVkaXRzIC09IGNvc3Q7XG4gICAgdGhpcy51cGdyYWRlc1tpZF0gKz0gMTtcblxuICAgIGlmIChpZCA9PT0gJ2dyb3d0aEhvcm1vbmVzJykge1xuICAgICAgdGhpcy5tYXhSZXNlcnZlcyArPSAyMDtcbiAgICAgIHRoaXMucmVzZXJ2ZXMgPSBNYXRoLm1pbih0aGlzLm1heFJlc2VydmVzLCB0aGlzLnJlc2VydmVzICsgMjApO1xuICAgIH0gZWxzZSBpZiAoaWQgPT09ICd0dW1vclN1cHByZXNzb3InKSB7XG4gICAgICB0aGlzLnR1bW9yUmlzayA9IE1hdGgubWF4KDAsIHRoaXMudHVtb3JSaXNrIC0gMzApO1xuICAgICAgdGhpcy5yZXNlcnZlcyA9IE1hdGgubWluKHRoaXMubWF4UmVzZXJ2ZXMsIHRoaXMucmVzZXJ2ZXMgKyAzMCk7XG4gICAgfVxuXG4gICAgdGhpcy5hdWRpby5wbGF5VXBncmFkZSgpO1xuICAgIHRoaXMudWkuc2hvd1RvYXN0KGBJbnN0YWxsZWQ6ICR7ZGVmLm5hbWV9YCwgJ2dvb2QnKTtcbiAgICB0aGlzLnVpLnN5bmModGhpcy5nZXRTbmFwc2hvdCgpKTtcbiAgICByZXR1cm4gdHJ1ZTtcbiAgfVxuXG4gIHRvZ2dsZVBhdXNlKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG4gICAgdGhpcy5wYXVzZWQgPSAhdGhpcy5wYXVzZWQ7XG4gICAgdGhpcy51aS5zeW5jKHRoaXMuZ2V0U25hcHNob3QoKSk7XG4gIH1cblxuICBzZXRQYXVzZWQocDogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMucGF1c2VkID0gcDtcbiAgICB0aGlzLnVpLnN5bmModGhpcy5nZXRTbmFwc2hvdCgpKTtcbiAgfVxuXG4gIHRvZ2dsZVNwZWVkKCk6IHZvaWQge1xuICAgIHRoaXMuZmFzdE1vZGUgPSAhdGhpcy5mYXN0TW9kZTtcbiAgICB0aGlzLnVpLnN5bmModGhpcy5nZXRTbmFwc2hvdCgpKTtcbiAgfVxuXG4gIGludGVyYWN0VGlsZShjb2w6IG51bWJlciwgcm93OiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAoIWlzVmFsaWRDb29yZChjb2wsIHJvdykpIHJldHVybjtcbiAgICBjb25zdCB0aWxlID0gdGhpcy5ncmlkW3Jvd11bY29sXTtcblxuICAgIGlmICh0aWxlLmtpbmQgPT09ICdwaXBlJykge1xuICAgICAgLy8gQmxvY2tlZCBlbnp5bWUgcGlwZSBzdGlsbCByb3RhdGVzIHNvIHBsYXllcnMgY2FuIHByZXAsIGJ1dCBmZWVkYmFjayBzaG93c1xuICAgICAgdGlsZS5yb3RhdGlvbiA9ICh0aWxlLnJvdGF0aW9uICsgMSkgJSA0O1xuICAgICAgdGlsZS5wdWxzZUZsYXNoID0gMC43O1xuICAgICAgdGhpcy5hdWRpby5wbGF5Um90YXRlKCk7XG4gICAgICBuYXZpZ2F0b3IudmlicmF0ZT8uKDEwKTtcbiAgICB9IGVsc2UgaWYgKHRpbGUua2luZCA9PT0gJ3ZhbHZlJykge1xuICAgICAgaWYgKHRpbGUudmFsdmVDb29sZG93biA+IDApIHJldHVybjtcbiAgICAgIGNvbnN0IGN1cklkeCA9IEZBQ1RPUl9PUkRFUi5pbmRleE9mKHRpbGUuZmFjdG9yID8/ICdjYXJkaWFjJyk7XG4gICAgICB0aWxlLmZhY3RvciA9IEZBQ1RPUl9PUkRFUlsoY3VySWR4ICsgMSkgJSBGQUNUT1JfT1JERVIubGVuZ3RoXTtcbiAgICAgIGNvbnN0IGJhc2VDZCA9IDAuNzUgKiBNYXRoLnBvdygwLjcsIHRoaXMudXBncmFkZXMucmFwaWRWYWx2ZXMpO1xuICAgICAgdGlsZS52YWx2ZU1heENvb2xkb3duID0gTWF0aC5tYXgoMC4xNSwgYmFzZUNkKTtcbiAgICAgIHRpbGUudmFsdmVDb29sZG93biA9IHRpbGUudmFsdmVNYXhDb29sZG93bjtcbiAgICAgIHRpbGUucHVsc2VGbGFzaCA9IDEuMDtcbiAgICAgIHRoaXMuYXVkaW8ucGxheVZhbHZlKCk7XG4gICAgICBuYXZpZ2F0b3IudmlicmF0ZT8uKDE0KTtcbiAgICAgIGNvbnN0IHBvcyA9IHRoaXMuY2VsbFRvUGl4ZWwoY29sLCByb3cpO1xuICAgICAgdGhpcy5zcGF3bkJ1cnN0KHBvcy54LCBwb3MueSwgRkFDVE9SX0NPTE9SU1t0aWxlLmZhY3Rvcl0uaGV4LCAxMCk7XG4gICAgfVxuICB9XG5cbiAgZ2V0U25hcHNob3QoKTogR2FtZVN0YXRlU25hcHNob3Qge1xuICAgIHJldHVybiB7XG4gICAgICBzY3JlZW46IHRoaXMuc2NyZWVuLFxuICAgICAgc2NvcmU6IE1hdGguZmxvb3IodGhpcy5zY29yZSksXG4gICAgICBoaWdoU2NvcmU6IE1hdGguZmxvb3IodGhpcy5oaWdoU2NvcmUpLFxuICAgICAgY3JlZGl0czogdGhpcy5jcmVkaXRzLFxuICAgICAgYmF0Y2g6IHRoaXMuYmF0Y2gsXG4gICAgICBsaXZlczogTWF0aC5tYXgoMCwgTWF0aC5yb3VuZCgxMDAgLSB0aGlzLnR1bW9yUmlzaykpLFxuICAgICAgcmVzZXJ2ZXM6IE1hdGgucm91bmQodGhpcy5yZXNlcnZlcyksXG4gICAgICBtYXhSZXNlcnZlczogTWF0aC5yb3VuZCh0aGlzLm1heFJlc2VydmVzKSxcbiAgICAgIHR1bW9yUmlzazogTWF0aC5yb3VuZCh0aGlzLnR1bW9yUmlzayksXG4gICAgICBvcmdhbnNDb21wbGV0ZWRUb3RhbDogdGhpcy5vcmdhbnNDb21wbGV0ZWRUb3RhbCxcbiAgICAgIHBhdXNlZDogdGhpcy5wYXVzZWQsXG4gICAgICBmYXN0TW9kZTogdGhpcy5mYXN0TW9kZSxcbiAgICAgIGdhbWVPdmVyUmVhc29uOiB0aGlzLmdhbWVPdmVyUmVhc29uLFxuICAgICAgb3JnYW5zOiB0aGlzLm9yZ2Fucy5tYXAoKG8pID0+ICh7IC4uLm8gfSkpLFxuICAgICAgdXBncmFkZXM6IHsgLi4udGhpcy51cGdyYWRlcyB9LFxuICAgICAgcGxheWVyOiB7XG4gICAgICAgIGN1cnNvckNvbDogdGhpcy5jdXJzb3JDb2wsXG4gICAgICAgIGN1cnNvclJvdzogdGhpcy5jdXJzb3JSb3csXG4gICAgICAgIGFjdGl2ZVB1bHNlczogdGhpcy5wdWxzZXMubGVuZ3RoLFxuICAgICAgfSxcbiAgICB9O1xuICB9XG5cbiAgLy8gRGV0ZXJtaW5pc3RpYyBzaW11bGF0aW9uIHN0ZXAgZm9yIHBsYXl0ZXN0IGhhcm5lc3NcbiAgc2ltKHNlY29uZHM6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IHN0ZXAgPSAxIC8gNjA7XG4gICAgbGV0IHJlbWFpbmluZyA9IE1hdGgubWF4KDAsIHNlY29uZHMpO1xuICAgIHdoaWxlIChyZW1haW5pbmcgPiAwKSB7XG4gICAgICBjb25zdCBkdCA9IE1hdGgubWluKHN0ZXAsIHJlbWFpbmluZyk7XG4gICAgICB0aGlzLnN0ZXBTaW11bGF0aW9uKGR0KTtcbiAgICAgIHJlbWFpbmluZyAtPSBkdDtcbiAgICB9XG4gICAgdGhpcy5yZW5kZXJTY2VuZSgpO1xuICAgIHRoaXMudWkuc3luYyh0aGlzLmdldFNuYXBzaG90KCkpO1xuICB9XG5cbiAgLy8gLS0tIEJvYXJkIFNldHVwICYgTGF5b3V0IC0tLVxuXG4gIHByaXZhdGUgaW5pdEJhdGNoQm9hcmQoYmF0Y2hOdW06IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMuZ3JpZCA9IGNyZWF0ZUJhdGNoR3JpZChiYXRjaE51bSk7XG4gICAgdGhpcy5wdWxzZXMgPSBbXTtcbiAgICB0aGlzLmVtaXRUaW1lciA9IDEuMDsgLy8gZW1pdCBmaXJzdCBwdWxzZSBxdWlja2x5IHNvIGJvYXJkIGNvbWVzIGFsaXZlIHJpZ2h0IGF3YXlcbiAgICBjb25zdCBjZmcgPSBnZXRCYXRjaENvbmZpZyhiYXRjaE51bSk7XG4gICAgdGhpcy5oYXphcmRUaW1lciA9IGJhdGNoTnVtID09PSAxID8gOC41IDogTWF0aC5tYXgoNC41LCBjZmcuaGF6YXJkSW50ZXJ2YWwgKiAwLjcpO1xuXG4gICAgdGhpcy5vcmdhbnMgPSAoWydjYXJkaWFjJywgJ25ldXJhbCcsICdibG9vZCddIGFzIE9yZ2FuVHlwZVtdKS5tYXAoKHR5cGUpID0+ICh7XG4gICAgICB0eXBlLFxuICAgICAgY29sOiBDSEFNQkVSX1BPU0lUSU9OU1t0eXBlXS5jb2wsXG4gICAgICByb3c6IENIQU1CRVJfUE9TSVRJT05TW3R5cGVdLnJvdyxcbiAgICAgIGN1cnJlbnQ6IDAsXG4gICAgICB0YXJnZXQ6IGNmZy50YXJnZXRzW3R5cGVdLFxuICAgICAgY29tcGxldGVkOiBmYWxzZSxcbiAgICAgIHB1bHNlQW5pbTogMCxcbiAgICB9KSk7XG5cbiAgICAvLyBDbGVhciBvbGQgdmFsdmUgbGFiZWxzICYgaGF6YXJkIHNwcml0ZXNcbiAgICB0aGlzLnZhbHZlTGFiZWxzLmZvckVhY2goKGxibCkgPT4gbGJsLmRlc3Ryb3koKSk7XG4gICAgdGhpcy52YWx2ZUxhYmVscy5jbGVhcigpO1xuICAgIHRoaXMuaGF6YXJkU3ByaXRlcy5mb3JFYWNoKChzcHIpID0+IHNwci5kZXN0cm95KCkpO1xuICAgIHRoaXMuaGF6YXJkU3ByaXRlcy5jbGVhcigpO1xuXG4gICAgLy8gQ3JlYXRlIHZhbHZlIGxhYmVscyBmb3IgZWFjaCB2YWx2ZSB0aWxlXG4gICAgZm9yIChsZXQgciA9IDA7IHIgPCBHUklEX1JPV1M7IHIrKykge1xuICAgICAgZm9yIChsZXQgYyA9IDA7IGMgPCBHUklEX0NPTFM7IGMrKykge1xuICAgICAgICBjb25zdCB0aWxlID0gdGhpcy5ncmlkW3JdW2NdO1xuICAgICAgICBpZiAodGlsZS5raW5kID09PSAndmFsdmUnKSB7XG4gICAgICAgICAgY29uc3QgbGJsID0gdGhpcy5hZGRcbiAgICAgICAgICAgIC50ZXh0KDAsIDAsICcnLCB7XG4gICAgICAgICAgICAgIGZvbnRGYW1pbHk6ICdDaGFrcmFQZXRjaCwgc2Fucy1zZXJpZicsXG4gICAgICAgICAgICAgIGZvbnRTaXplOiAnMTFweCcsXG4gICAgICAgICAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgICAgICAgICBjb2xvcjogJyNmZmZmZmYnLFxuICAgICAgICAgICAgICBzdHJva2U6ICcjMDYwYTE4JyxcbiAgICAgICAgICAgICAgc3Ryb2tlVGhpY2tuZXNzOiAzLFxuICAgICAgICAgICAgfSlcbiAgICAgICAgICAgIC5zZXRPcmlnaW4oMC41LCAwLjUpXG4gICAgICAgICAgICAuc2V0RGVwdGgoNyk7XG4gICAgICAgICAgdGhpcy52YWx2ZUxhYmVscy5zZXQoYCR7Y30sJHtyfWAsIGxibCk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG5cbiAgICB0aGlzLmxheW91dEJvYXJkKCk7XG4gIH1cblxuICBwcml2YXRlIGxheW91dEJvYXJkKCk6IHZvaWQge1xuICAgIGNvbnN0IHcgPSB0aGlzLnNjYWxlLndpZHRoO1xuICAgIGNvbnN0IGggPSB0aGlzLnNjYWxlLmhlaWdodDtcblxuICAgIC8vIENvdmVyIGJhY2tncm91bmRcbiAgICBpZiAodGhpcy5iZ0ltYWdlKSB7XG4gICAgICBjb25zdCBzY2FsZVggPSB3IC8gdGhpcy5iZ0ltYWdlLndpZHRoO1xuICAgICAgY29uc3Qgc2NhbGVZID0gaCAvIHRoaXMuYmdJbWFnZS5oZWlnaHQ7XG4gICAgICBjb25zdCBiZ1NjYWxlID0gTWF0aC5tYXgoc2NhbGVYLCBzY2FsZVkpO1xuICAgICAgdGhpcy5iZ0ltYWdlLnNldFBvc2l0aW9uKHcgLyAyLCBoIC8gMikuc2V0U2NhbGUoYmdTY2FsZSk7XG4gICAgfVxuXG4gICAgLy8gUmVzZXJ2ZSBzYWZlIG1hcmdpbnMgZm9yIHRvcCBIVUQgYW5kIGJvdHRvbSBsZWdlbmRcbiAgICBjb25zdCBpc1Nob3J0ID0gaCA8IDQ2MDtcbiAgICBjb25zdCB0b3BTYWZlID0gaXNTaG9ydCA/IDU4IDogODI7XG4gICAgY29uc3QgYm90dG9tU2FmZSA9IGlzU2hvcnQgPyAyMiA6IDU4O1xuICAgIGNvbnN0IHNpZGVTYWZlID0gMjQ7XG5cbiAgICBjb25zdCBhdmFpbFcgPSBNYXRoLm1heCgyNDAsIHcgLSBzaWRlU2FmZSAqIDIpO1xuICAgIGNvbnN0IGF2YWlsSCA9IE1hdGgubWF4KDE4MCwgaCAtIHRvcFNhZmUgLSBib3R0b21TYWZlKTtcblxuICAgIHRoaXMudGlsZVNpemUgPSBNYXRoLmZsb29yKE1hdGgubWluKGF2YWlsVyAvIEdSSURfQ09MUywgYXZhaWxIIC8gR1JJRF9ST1dTLCAxMTgpKTtcbiAgICBjb25zdCBib2FyZFcgPSB0aGlzLnRpbGVTaXplICogR1JJRF9DT0xTO1xuICAgIGNvbnN0IGJvYXJkSCA9IHRoaXMudGlsZVNpemUgKiBHUklEX1JPV1M7XG5cbiAgICB0aGlzLmJvYXJkWCA9IE1hdGguZmxvb3IoKHcgLSBib2FyZFcpIC8gMik7XG4gICAgdGhpcy5ib2FyZFkgPSBNYXRoLmZsb29yKHRvcFNhZmUgKyAoYXZhaWxIIC0gYm9hcmRIKSAvIDIpO1xuXG4gICAgLy8gUG9zaXRpb24gc291cmNlIHNwcml0ZVxuICAgIGNvbnN0IHNyY1B4ID0gdGhpcy5jZWxsVG9QaXhlbChTT1VSQ0VfUE9TLmNvbCwgU09VUkNFX1BPUy5yb3cpO1xuICAgIGNvbnN0IGNoYW1iZXJTY2FsZSA9ICh0aGlzLnRpbGVTaXplICogMC45MikgLyAyNTY7XG4gICAgdGhpcy5zb3VyY2VTcHJpdGU/LnNldFBvc2l0aW9uKHNyY1B4LngsIHNyY1B4LnkpLnNldFNjYWxlKGNoYW1iZXJTY2FsZSk7XG5cbiAgICAvLyBQb3NpdGlvbiBvcmdhbiBjaGFtYmVyIHNwcml0ZXMgJiBsYWJlbHNcbiAgICAoWydjYXJkaWFjJywgJ25ldXJhbCcsICdibG9vZCddIGFzIE9yZ2FuVHlwZVtdKS5mb3JFYWNoKChvcmcpID0+IHtcbiAgICAgIGNvbnN0IHBvcyA9IENIQU1CRVJfUE9TSVRJT05TW29yZ107XG4gICAgICBjb25zdCBweCA9IHRoaXMuY2VsbFRvUGl4ZWwocG9zLmNvbCwgcG9zLnJvdyk7XG4gICAgICB0aGlzLmNoYW1iZXJTcHJpdGVzW29yZ10/LnNldFBvc2l0aW9uKHB4LngsIHB4LnkpLnNldFNjYWxlKGNoYW1iZXJTY2FsZSk7XG4gICAgICBjb25zdCBsYmwgPSB0aGlzLmNoYW1iZXJMYWJlbHNbb3JnXTtcbiAgICAgIGlmIChsYmwpIHtcbiAgICAgICAgY29uc3QgZm9udFNpemUgPSBNYXRoLm1heCgxMSwgTWF0aC5yb3VuZCh0aGlzLnRpbGVTaXplICogMC4xNCkpO1xuICAgICAgICBsYmwuc2V0Rm9udFNpemUoYCR7Zm9udFNpemV9cHhgKTtcbiAgICAgICAgbGJsLnNldFBvc2l0aW9uKHB4LngsIHB4LnkgKyB0aGlzLnRpbGVTaXplICogMC40NCk7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICAvLyBQb3NpdGlvbiB2YWx2ZSBsYWJlbHNcbiAgICB0aGlzLnZhbHZlTGFiZWxzLmZvckVhY2goKGxibCwga2V5KSA9PiB7XG4gICAgICBjb25zdCBbY3MsIHJzXSA9IGtleS5zcGxpdCgnLCcpO1xuICAgICAgY29uc3QgcHggPSB0aGlzLmNlbGxUb1BpeGVsKE51bWJlcihjcyksIE51bWJlcihycykpO1xuICAgICAgY29uc3QgZm9udFNpemUgPSBNYXRoLm1heCgxMCwgTWF0aC5yb3VuZCh0aGlzLnRpbGVTaXplICogMC4xMykpO1xuICAgICAgbGJsLnNldEZvbnRTaXplKGAke2ZvbnRTaXplfXB4YCk7XG4gICAgICBsYmwuc2V0UG9zaXRpb24ocHgueCwgcHgueSk7XG4gICAgfSk7XG5cbiAgICAvLyBSZXBvc2l0aW9uIGFjdGl2ZSBoYXphcmQgc3ByaXRlc1xuICAgIHRoaXMuaGF6YXJkU3ByaXRlcy5mb3JFYWNoKChzcHIsIGtleSkgPT4ge1xuICAgICAgY29uc3QgW2NzLCByc10gPSBrZXkuc3BsaXQoJywnKTtcbiAgICAgIGNvbnN0IHB4ID0gdGhpcy5jZWxsVG9QaXhlbChOdW1iZXIoY3MpLCBOdW1iZXIocnMpKTtcbiAgICAgIHNwci5zZXRQb3NpdGlvbihweC54LCBweC55KS5zZXRTY2FsZSgodGhpcy50aWxlU2l6ZSAqIDAuNjIpIC8gMjU2KTtcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgY2VsbFRvUGl4ZWwoY29sOiBudW1iZXIsIHJvdzogbnVtYmVyKTogeyB4OiBudW1iZXI7IHk6IG51bWJlciB9IHtcbiAgICByZXR1cm4ge1xuICAgICAgeDogdGhpcy5ib2FyZFggKyAoY29sICsgMC41KSAqIHRoaXMudGlsZVNpemUsXG4gICAgICB5OiB0aGlzLmJvYXJkWSArIChyb3cgKyAwLjUpICogdGhpcy50aWxlU2l6ZSxcbiAgICB9O1xuICB9XG5cbiAgcHJpdmF0ZSBwaXhlbFRvQ2VsbCh4OiBudW1iZXIsIHk6IG51bWJlcik6IHsgY29sOiBudW1iZXI7IHJvdzogbnVtYmVyIH0gfCBudWxsIHtcbiAgICBjb25zdCBjb2wgPSBNYXRoLmZsb29yKCh4IC0gdGhpcy5ib2FyZFgpIC8gdGhpcy50aWxlU2l6ZSk7XG4gICAgY29uc3Qgcm93ID0gTWF0aC5mbG9vcigoeSAtIHRoaXMuYm9hcmRZKSAvIHRoaXMudGlsZVNpemUpO1xuICAgIGlmICghaXNWYWxpZENvb3JkKGNvbCwgcm93KSkgcmV0dXJuIG51bGw7XG4gICAgcmV0dXJuIHsgY29sLCByb3cgfTtcbiAgfVxuXG4gIC8vIC0tLSBNYWluIExvb3AgLS0tXG5cbiAgdXBkYXRlKF90aW1lOiBudW1iZXIsIGRlbHRhOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBkdCA9IE1hdGgubWluKDAuMDUsIGRlbHRhIC8gMTAwMCk7XG4gICAgdGhpcy5wb2xsR2FtZXBhZChkdCk7XG4gICAgdGhpcy5zdGVwU2ltdWxhdGlvbihkdCk7XG4gICAgdGhpcy5yZW5kZXJTY2VuZSgpO1xuICAgIHRoaXMudWkuc3luYyh0aGlzLmdldFNuYXBzaG90KCkpO1xuICB9XG5cbiAgcHJpdmF0ZSBwb2xsR2FtZXBhZChkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuZ2FtZXBhZENvb2xkb3duID4gMCkgdGhpcy5nYW1lcGFkQ29vbGRvd24gLT0gZHQ7XG4gICAgY29uc3QgcGFkcyA9IG5hdmlnYXRvci5nZXRHYW1lcGFkcz8uKCk7XG4gICAgaWYgKCFwYWRzKSByZXR1cm47XG4gICAgY29uc3QgcGFkID0gcGFkc1swXTtcbiAgICBpZiAoIXBhZCkgcmV0dXJuO1xuXG4gICAgY29uc3QgYVByZXNzZWQgPSBCb29sZWFuKHBhZC5idXR0b25zWzBdPy5wcmVzc2VkKTtcbiAgICBpZiAoYVByZXNzZWQgJiYgIXRoaXMubGFzdEdhbWVwYWRBKSB7XG4gICAgICBpZiAodGhpcy5zY3JlZW4gPT09ICd0aXRsZScpIHtcbiAgICAgICAgdGhpcy5zdGFydE5ld1J1bigpO1xuICAgICAgfSBlbHNlIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnICYmICF0aGlzLnBhdXNlZCkge1xuICAgICAgICB0aGlzLmludGVyYWN0VGlsZSh0aGlzLmN1cnNvckNvbCwgdGhpcy5jdXJzb3JSb3cpO1xuICAgICAgfSBlbHNlIGlmICh0aGlzLnNjcmVlbiA9PT0gJ2dhbWVvdmVyJykge1xuICAgICAgICB0aGlzLnN0YXJ0TmV3UnVuKCk7XG4gICAgICB9XG4gICAgfVxuICAgIHRoaXMubGFzdEdhbWVwYWRBID0gYVByZXNzZWQ7XG5cbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLnBhdXNlZCB8fCB0aGlzLmdhbWVwYWRDb29sZG93biA+IDApIHJldHVybjtcbiAgICBjb25zdCBheCA9IHBhZC5heGVzWzBdID8/IDA7XG4gICAgY29uc3QgYXkgPSBwYWQuYXhlc1sxXSA/PyAwO1xuICAgIGxldCBtb3ZlZCA9IGZhbHNlO1xuICAgIGlmIChheCA8IC0wLjUgfHwgcGFkLmJ1dHRvbnNbMTRdPy5wcmVzc2VkKSB7XG4gICAgICB0aGlzLmN1cnNvckNvbCA9IE1hdGgubWF4KDAsIHRoaXMuY3Vyc29yQ29sIC0gMSk7XG4gICAgICBtb3ZlZCA9IHRydWU7XG4gICAgfSBlbHNlIGlmIChheCA+IDAuNSB8fCBwYWQuYnV0dG9uc1sxNV0/LnByZXNzZWQpIHtcbiAgICAgIHRoaXMuY3Vyc29yQ29sID0gTWF0aC5taW4oR1JJRF9DT0xTIC0gMSwgdGhpcy5jdXJzb3JDb2wgKyAxKTtcbiAgICAgIG1vdmVkID0gdHJ1ZTtcbiAgICB9IGVsc2UgaWYgKGF5IDwgLTAuNSB8fCBwYWQuYnV0dG9uc1sxMl0/LnByZXNzZWQpIHtcbiAgICAgIHRoaXMuY3Vyc29yUm93ID0gTWF0aC5tYXgoMCwgdGhpcy5jdXJzb3JSb3cgLSAxKTtcbiAgICAgIG1vdmVkID0gdHJ1ZTtcbiAgICB9IGVsc2UgaWYgKGF5ID4gMC41IHx8IHBhZC5idXR0b25zWzEzXT8ucHJlc3NlZCkge1xuICAgICAgdGhpcy5jdXJzb3JSb3cgPSBNYXRoLm1pbihHUklEX1JPV1MgLSAxLCB0aGlzLmN1cnNvclJvdyArIDEpO1xuICAgICAgbW92ZWQgPSB0cnVlO1xuICAgIH1cbiAgICBpZiAobW92ZWQpIHRoaXMuZ2FtZXBhZENvb2xkb3duID0gMC4xODtcbiAgfVxuXG4gIHByaXZhdGUgc3RlcFNpbXVsYXRpb24ocmF3RHQ6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMuYW5pbVRpbWUgKz0gcmF3RHQ7XG5cbiAgICAvLyBTbW9vdGggdGlsZSBhbmdsZSAmIGZsYXNoIHVwZGF0ZXMgZXZlbiBvbiB0aXRsZSBzY3JlZW5cbiAgICBmb3IgKGxldCByID0gMDsgciA8IEdSSURfUk9XUzsgcisrKSB7XG4gICAgICBmb3IgKGxldCBjID0gMDsgYyA8IEdSSURfQ09MUzsgYysrKSB7XG4gICAgICAgIGNvbnN0IHRpbGUgPSB0aGlzLmdyaWRbcl1bY107XG4gICAgICAgIGNvbnN0IHRhcmdldEFuZ2xlID0gdGlsZS5yb3RhdGlvbiAqIDkwO1xuICAgICAgICAvLyBTaG9ydGVzdCBhbmd1bGFyIGludGVycG9sYXRpb24gY2xvY2t3aXNlXG4gICAgICAgIGxldCBkaWZmID0gdGFyZ2V0QW5nbGUgLSB0aWxlLnZpc3VhbEFuZ2xlO1xuICAgICAgICB3aGlsZSAoZGlmZiA8IC0xODApIGRpZmYgKz0gMzYwO1xuICAgICAgICB3aGlsZSAoZGlmZiA+IDE4MCkgZGlmZiAtPSAzNjA7XG4gICAgICAgIHRpbGUudmlzdWFsQW5nbGUgKz0gZGlmZiAqIE1hdGgubWluKDEsIHJhd0R0ICogMTgpO1xuICAgICAgICBpZiAoTWF0aC5hYnMoZGlmZikgPCAwLjMpIHRpbGUudmlzdWFsQW5nbGUgPSB0YXJnZXRBbmdsZTtcblxuICAgICAgICBpZiAodGlsZS5wdWxzZUZsYXNoID4gMCkge1xuICAgICAgICAgIHRpbGUucHVsc2VGbGFzaCA9IE1hdGgubWF4KDAsIHRpbGUucHVsc2VGbGFzaCAtIHJhd0R0ICogMi40KTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cblxuICAgIC8vIFVwZGF0ZSBwYXJ0aWNsZXMgJiBmbG9hdGluZyB0ZXh0c1xuICAgIGZvciAobGV0IGkgPSB0aGlzLnBhcnRpY2xlcy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3QgcCA9IHRoaXMucGFydGljbGVzW2ldO1xuICAgICAgcC5saWZlIC09IHJhd0R0O1xuICAgICAgcC54ICs9IHAudnggKiByYXdEdDtcbiAgICAgIHAueSArPSBwLnZ5ICogcmF3RHQ7XG4gICAgICBwLnZ4ICo9IDAuOTQ7XG4gICAgICBwLnZ5ICo9IDAuOTQ7XG4gICAgICBpZiAocC5saWZlIDw9IDApIHRoaXMucGFydGljbGVzLnNwbGljZShpLCAxKTtcbiAgICB9XG5cbiAgICBmb3IgKGxldCBpID0gdGhpcy5mbG9hdGluZ1RleHRzLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCBmdCA9IHRoaXMuZmxvYXRpbmdUZXh0c1tpXTtcbiAgICAgIGZ0LmxpZmUgLT0gcmF3RHQ7XG4gICAgICBmdC55ICs9IGZ0LnZ5ICogcmF3RHQ7XG4gICAgICBmdC50ZXh0LnNldFBvc2l0aW9uKGZ0LngsIGZ0LnkpO1xuICAgICAgZnQudGV4dC5zZXRBbHBoYShNYXRoLm1heCgwLCBNYXRoLm1pbigxLCBmdC5saWZlIC8gKGZ0Lm1heExpZmUgKiAwLjQ1KSkpKTtcbiAgICAgIGlmIChmdC5saWZlIDw9IDApIHtcbiAgICAgICAgZnQudGV4dC5kZXN0cm95KCk7XG4gICAgICAgIHRoaXMuZmxvYXRpbmdUZXh0cy5zcGxpY2UoaSwgMSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gU3VidGxlIGJyZWF0aGluZyBhbmltYXRpb24gb24gc291cmNlICYgY2hhbWJlcnNcbiAgICBjb25zdCBjaGFtYmVyQmFzZVNjYWxlID0gKHRoaXMudGlsZVNpemUgKiAwLjkyKSAvIDI1NjtcbiAgICBjb25zdCBicmVhdGggPSAxICsgTWF0aC5zaW4odGhpcy5hbmltVGltZSAqIDIuNCkgKiAwLjAzNTtcbiAgICB0aGlzLnNvdXJjZVNwcml0ZT8uc2V0U2NhbGUoY2hhbWJlckJhc2VTY2FsZSAqIGJyZWF0aCk7XG4gICAgdGhpcy5zb3VyY2VTcHJpdGU/LnNldFJvdGF0aW9uKHRoaXMuYW5pbVRpbWUgKiAwLjE0KTtcblxuICAgIGZvciAoY29uc3Qgb3JnIG9mIHRoaXMub3JnYW5zKSB7XG4gICAgICBpZiAob3JnLnB1bHNlQW5pbSA+IDApIHtcbiAgICAgICAgb3JnLnB1bHNlQW5pbSA9IE1hdGgubWF4KDAsIG9yZy5wdWxzZUFuaW0gLSByYXdEdCAqIDMuMCk7XG4gICAgICB9XG4gICAgICBjb25zdCBwb3AgPSAxICsgTWF0aC5zaW4ob3JnLnB1bHNlQW5pbSAqIE1hdGguUEkpICogMC4xNjtcbiAgICAgIGNvbnN0IGlkbGUgPSAxICsgTWF0aC5zaW4odGhpcy5hbmltVGltZSAqIDIuOCArIG9yZy5jb2wpICogMC4wMjU7XG4gICAgICB0aGlzLmNoYW1iZXJTcHJpdGVzW29yZy50eXBlXT8uc2V0U2NhbGUoY2hhbWJlckJhc2VTY2FsZSAqIHBvcCAqIGlkbGUpO1xuICAgIH1cblxuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMucGF1c2VkKSB7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgY29uc3QgZHQgPSByYXdEdCAqICh0aGlzLmZhc3RNb2RlID8gMS42IDogMS4wKTtcbiAgICBjb25zdCBjZmcgPSBnZXRCYXRjaENvbmZpZyh0aGlzLmJhdGNoKTtcblxuICAgIC8vIFVwZGF0ZSB2YWx2ZSBjb29sZG93bnMgJiBhY3RpdmUgaGF6YXJkc1xuICAgIGxldCBhY3RpdmVIYXphcmRDb3VudCA9IDA7XG4gICAgZm9yIChsZXQgciA9IDA7IHIgPCBHUklEX1JPV1M7IHIrKykge1xuICAgICAgZm9yIChsZXQgYyA9IDA7IGMgPCBHUklEX0NPTFM7IGMrKykge1xuICAgICAgICBjb25zdCB0aWxlID0gdGhpcy5ncmlkW3JdW2NdO1xuICAgICAgICBpZiAodGlsZS52YWx2ZUNvb2xkb3duID4gMCkge1xuICAgICAgICAgIHRpbGUudmFsdmVDb29sZG93biA9IE1hdGgubWF4KDAsIHRpbGUudmFsdmVDb29sZG93biAtIGR0KTtcbiAgICAgICAgfVxuICAgICAgICBpZiAodGlsZS5oYXphcmQpIHtcbiAgICAgICAgICBhY3RpdmVIYXphcmRDb3VudCsrO1xuICAgICAgICAgIGlmICh0aWxlLmhhemFyZC53YXJuaW5nVGltZSA+IDApIHtcbiAgICAgICAgICAgIHRpbGUuaGF6YXJkLndhcm5pbmdUaW1lIC09IGR0O1xuICAgICAgICAgICAgaWYgKHRpbGUuaGF6YXJkLndhcm5pbmdUaW1lIDw9IDApIHtcbiAgICAgICAgICAgICAgdGlsZS5oYXphcmQud2FybmluZ1RpbWUgPSAwO1xuICAgICAgICAgICAgICB0aGlzLnNwYXduSGF6YXJkU3ByaXRlKGMsIHIsIHRpbGUuaGF6YXJkLnR5cGUpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICB0aWxlLmhhemFyZC5kdXJhdGlvbiAtPSBkdDtcbiAgICAgICAgICAgIGlmICh0aWxlLmhhemFyZC5kdXJhdGlvbiA8PSAwKSB7XG4gICAgICAgICAgICAgIHRpbGUuaGF6YXJkID0gbnVsbDtcbiAgICAgICAgICAgICAgdGhpcy5yZW1vdmVIYXphcmRTcHJpdGUoYywgcik7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gU3Bhd24gZHluYW1pYyBsYWIgaGF6YXJkcyBwZXJpb2RpY2FsbHlcbiAgICB0aGlzLmhhemFyZFRpbWVyIC09IGR0O1xuICAgIGlmICh0aGlzLmhhemFyZFRpbWVyIDw9IDAgJiYgYWN0aXZlSGF6YXJkQ291bnQgPCBjZmcubWF4QWN0aXZlSGF6YXJkcykge1xuICAgICAgdGhpcy5zcGF3blJhbmRvbUhhemFyZCgpO1xuICAgICAgdGhpcy5oYXphcmRUaW1lciA9IGNmZy5oYXphcmRJbnRlcnZhbDtcbiAgICB9XG5cbiAgICAvLyBFbWl0IHB1bHNlcyBmcm9tIFBsdXJpcG90ZW50IFN0ZW0gQ2VsbCBTb3VyY2VcbiAgICB0aGlzLmVtaXRUaW1lciAtPSBkdDtcbiAgICBpZiAodGhpcy5lbWl0VGltZXIgPD0gMCkge1xuICAgICAgdGhpcy5lbWl0UHVsc2UoKTtcbiAgICAgIHRoaXMuZW1pdFRpbWVyID0gY2ZnLmVtaXRJbnRlcnZhbDtcbiAgICB9XG5cbiAgICAvLyBNb3ZlIHB1bHNlcyBhbG9uZyBicmFuY2hpbmcgdHJlZVxuICAgIHRoaXMudXBkYXRlUHVsc2VzKGR0LCBjZmcucHVsc2VTcGVlZCk7XG5cbiAgICAvLyBDaGVjayBmYWlsdXJlIGNvbmRpdGlvbnNcbiAgICBpZiAodGhpcy50dW1vclJpc2sgPj0gMTAwKSB7XG4gICAgICB0aGlzLnRyaWdnZXJHYW1lT3ZlcignVW5jb250cm9sbGVkIHR1bW9yIG11dGF0aW9ucyByZWFjaGVkIDEwMCUgaW5zdGFiaWxpdHkuJyk7XG4gICAgfSBlbHNlIGlmICh0aGlzLnJlc2VydmVzIDw9IDApIHtcbiAgICAgIHRoaXMudHJpZ2dlckdhbWVPdmVyKCdDaGVtaWNhbCBncm93dGgtZmFjdG9yIHJlc2VydmVzIHdlcmUgY29tcGxldGVseSBleGhhdXN0ZWQuJyk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBlbWl0UHVsc2UoKTogdm9pZCB7XG4gICAgLy8gRW1pdCBkb3duIGZyb20gKDMsMCkgaW50byAoMywxKVxuICAgIGNvbnN0IG5leHRDb2wgPSBTT1VSQ0VfUE9TLmNvbDtcbiAgICBjb25zdCBuZXh0Um93ID0gU09VUkNFX1BPUy5yb3cgKyAxO1xuICAgIGNvbnN0IHRhcmdldFRpbGUgPSB0aGlzLmdyaWRbbmV4dFJvd11bbmV4dENvbF07XG5cbiAgICB0aGlzLnJlc2VydmVzID0gTWF0aC5tYXgoMCwgdGhpcy5yZXNlcnZlcyAtIDMpO1xuICAgIGNvbnN0IHNyY1B4ID0gdGhpcy5jZWxsVG9QaXhlbChTT1VSQ0VfUE9TLmNvbCwgU09VUkNFX1BPUy5yb3cpO1xuXG4gICAgaWYgKCF0aWxlSGFzUG9ydCh0YXJnZXRUaWxlLCAwKSB8fCBpc1RpbGVCbG9ja2VkQnlIYXphcmQodGFyZ2V0VGlsZSkpIHtcbiAgICAgIC8vIFNvdXJjZSBvdXRsZXQgYmxvY2tlZCFcbiAgICAgIHRoaXMuaGFuZGxlUHVsc2VMZWFrKHNyY1B4LngsIHNyY1B4LnkgKyB0aGlzLnRpbGVTaXplICogMC40NSwgJ09VVExFVCBCTE9DS0VEJyk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgdGhpcy5wdWxzZXMucHVzaCh7XG4gICAgICBpZDogdGhpcy5uZXh0UHVsc2VJZCsrLFxuICAgICAgY29sOiBuZXh0Q29sLFxuICAgICAgcm93OiBuZXh0Um93LFxuICAgICAgZW50cnlEaXI6IDAsIC8vIGVudGVyZWQgZnJvbSB0b3BcbiAgICAgIGV4aXREaXI6IG51bGwsXG4gICAgICBwcm9ncmVzczogMCxcbiAgICAgIGZhY3RvcjogJ3BsdXJpcG90ZW50JyxcbiAgICAgIHNwZWVkTXVsOiAxLFxuICAgICAgY3Jvc3NlZENlbnRlcjogZmFsc2UsXG4gICAgICB0cmFpbDogW3sgeDogc3JjUHgueCwgeTogc3JjUHgueSArIHRoaXMudGlsZVNpemUgKiAwLjQgfV0sXG4gICAgICBhZ2U6IDAsXG4gICAgfSk7XG4gICAgdGhpcy5zcGF3bkJ1cnN0KHNyY1B4LngsIHNyY1B4LnkgKyB0aGlzLnRpbGVTaXplICogMC4zNSwgRkFDVE9SX0NPTE9SUy5wbHVyaXBvdGVudC5oZXgsIDYpO1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVQdWxzZXMoZHQ6IG51bWJlciwgYmFzZVNwZWVkOiBudW1iZXIpOiB2b2lkIHtcbiAgICBmb3IgKGxldCBpID0gdGhpcy5wdWxzZXMubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IHAgPSB0aGlzLnB1bHNlc1tpXTtcbiAgICAgIHAuYWdlICs9IGR0O1xuICAgICAgY29uc3QgdGlsZSA9IHRoaXMuZ3JpZFtwLnJvd11bcC5jb2xdO1xuXG4gICAgICAvLyBDaGVjayBlbnp5bWUgYmxvY2sgbWlkLXRpbGVcbiAgICAgIGlmIChpc1RpbGVCbG9ja2VkQnlIYXphcmQodGlsZSkpIHtcbiAgICAgICAgY29uc3QgcG9zID0gdGhpcy5nZXRQdWxzZVBpeGVsUG9zKHApO1xuICAgICAgICB0aGlzLmhhbmRsZVB1bHNlTGVhayhwb3MueCwgcG9zLnksICdFTlpZTUUgQkxPQ0snKTtcbiAgICAgICAgdGhpcy5wdWxzZXMuc3BsaWNlKGksIDEpO1xuICAgICAgICBjb250aW51ZTtcbiAgICAgIH1cblxuICAgICAgY29uc3QgcHJldlByb2dyZXNzID0gcC5wcm9ncmVzcztcbiAgICAgIHAucHJvZ3Jlc3MgKz0gYmFzZVNwZWVkICogcC5zcGVlZE11bCAqIGR0O1xuXG4gICAgICAvLyBDcm9zc2luZyBjZW50ZXIgb2YgdGlsZSAoMC41KVxuICAgICAgaWYgKCFwLmNyb3NzZWRDZW50ZXIgJiYgcC5wcm9ncmVzcyA+PSAwLjUgJiYgcHJldlByb2dyZXNzIDwgMC41KSB7XG4gICAgICAgIHAuY3Jvc3NlZENlbnRlciA9IHRydWU7XG4gICAgICAgIHRpbGUucHVsc2VGbGFzaCA9IE1hdGgubWF4KHRpbGUucHVsc2VGbGFzaCwgMC44NSk7XG5cbiAgICAgICAgLy8gQXBwbHkgYWN0aXZlIHRpbGUgaGF6YXJkIGVmZmVjdHNcbiAgICAgICAgaWYgKHRpbGUuaGF6YXJkICYmIHRpbGUuaGF6YXJkLndhcm5pbmdUaW1lIDw9IDApIHtcbiAgICAgICAgICBpZiAodGlsZS5oYXphcmQudHlwZSA9PT0gJ3JhZGlhdGlvbicpIHtcbiAgICAgICAgICAgIHAuZmFjdG9yID0gJ3R1bW9yJztcbiAgICAgICAgICAgIGNvbnN0IHBvcyA9IHRoaXMuY2VsbFRvUGl4ZWwocC5jb2wsIHAucm93KTtcbiAgICAgICAgICAgIHRoaXMuc3Bhd25GbG9hdGluZ1RleHQocG9zLngsIHBvcy55IC0gMTAsICdJUlJBRElBVEVEIScsICcjZmZjYTYzJyk7XG4gICAgICAgICAgICB0aGlzLmF1ZGlvLnBsYXlUdW1vcldhcm4oKTtcbiAgICAgICAgICB9IGVsc2UgaWYgKHRpbGUuaGF6YXJkLnR5cGUgPT09ICd0ZW1wJykge1xuICAgICAgICAgICAgcC5zcGVlZE11bCA9IDEuODU7XG4gICAgICAgICAgICBjb25zdCBwb3MgPSB0aGlzLmNlbGxUb1BpeGVsKHAuY29sLCBwLnJvdyk7XG4gICAgICAgICAgICB0aGlzLnNwYXduRmxvYXRpbmdUZXh0KHBvcy54LCBwb3MueSAtIDEwLCAnVEhFUk1BTCBTVVJHRSEnLCAnI2ZmNmI5ZScpO1xuICAgICAgICAgIH1cbiAgICAgICAgfVxuXG4gICAgICAgIC8vIEFwcGx5IEdyb3d0aC1GYWN0b3IgVmFsdmUgZGlmZmVyZW50aWF0aW9uXG4gICAgICAgIGlmICh0aWxlLmtpbmQgPT09ICd2YWx2ZScgJiYgdGlsZS5mYWN0b3IgJiYgcC5mYWN0b3IgIT09ICd0dW1vcicpIHtcbiAgICAgICAgICBwLmZhY3RvciA9IHRpbGUuZmFjdG9yO1xuICAgICAgICAgIGNvbnN0IHBvcyA9IHRoaXMuY2VsbFRvUGl4ZWwocC5jb2wsIHAucm93KTtcbiAgICAgICAgICB0aGlzLnNwYXduQnVyc3QocG9zLngsIHBvcy55LCBGQUNUT1JfQ09MT1JTW3RpbGUuZmFjdG9yXS5oZXgsIDgpO1xuICAgICAgICB9XG5cbiAgICAgICAgLy8gSWYgYXJyaXZlZCBhdCBUYXJnZXQgVGlzc3VlIENoYW1iZXJcbiAgICAgICAgaWYgKHRpbGUua2luZCA9PT0gJ2NoYW1iZXInKSB7XG4gICAgICAgICAgdGhpcy5oYW5kbGVDaGFtYmVyQXJyaXZhbChwLCB0aWxlKTtcbiAgICAgICAgICB0aGlzLnB1bHNlcy5zcGxpY2UoaSwgMSk7XG4gICAgICAgICAgY29udGludWU7XG4gICAgICAgIH1cblxuICAgICAgICAvLyBDaG9vc2UgZXhpdCBkaXJlY3Rpb24gZnJvbSBvcGVuIHBvcnRzIChleGNsdWRpbmcgZW50cnlEaXIpXG4gICAgICAgIGNvbnN0IG9wZW5EaXJzID0gZ2V0T3BlbkRpcnModGlsZSkuZmlsdGVyKChkKSA9PiBkICE9PSBwLmVudHJ5RGlyKTtcbiAgICAgICAgaWYgKG9wZW5EaXJzLmxlbmd0aCA9PT0gMCkge1xuICAgICAgICAgIGNvbnN0IHBvcyA9IHRoaXMuY2VsbFRvUGl4ZWwocC5jb2wsIHAucm93KTtcbiAgICAgICAgICB0aGlzLmhhbmRsZVB1bHNlTGVhayhwb3MueCwgcG9zLnksICdERUFEIEVORCcpO1xuICAgICAgICAgIHRoaXMucHVsc2VzLnNwbGljZShpLCAxKTtcbiAgICAgICAgICBjb250aW51ZTtcbiAgICAgICAgfVxuXG4gICAgICAgIC8vIFByZWZlciBwb3J0cyB0aGF0IGNvbm5lY3QgY2xlYW5seSB0byBhIHZhbGlkIG5laWdoYm9yaW5nIHRpbGVcbiAgICAgICAgY29uc3QgY29ubmVjdGVkRGlycyA9IG9wZW5EaXJzLmZpbHRlcigoZCkgPT4ge1xuICAgICAgICAgIGNvbnN0IHsgZGMsIGRyIH0gPSBkaXJEZWx0YShkKTtcbiAgICAgICAgICBjb25zdCBuYyA9IHAuY29sICsgZGM7XG4gICAgICAgICAgY29uc3QgbnIgPSBwLnJvdyArIGRyO1xuICAgICAgICAgIGlmICghaXNWYWxpZENvb3JkKG5jLCBucikpIHJldHVybiBmYWxzZTtcbiAgICAgICAgICBjb25zdCBuVGlsZSA9IHRoaXMuZ3JpZFtucl1bbmNdO1xuICAgICAgICAgIGlmIChuVGlsZS5raW5kID09PSAnZW1wdHknIHx8IG5UaWxlLmtpbmQgPT09ICdzb3VyY2UnKSByZXR1cm4gZmFsc2U7XG4gICAgICAgICAgaWYgKGlzVGlsZUJsb2NrZWRCeUhhemFyZChuVGlsZSkpIHJldHVybiBmYWxzZTtcbiAgICAgICAgICByZXR1cm4gdGlsZUhhc1BvcnQoblRpbGUsIG9wcG9zaXRlRGlyKGQpKTtcbiAgICAgICAgfSk7XG5cbiAgICAgICAgY29uc3QgY2FuZGlkYXRlcyA9IGNvbm5lY3RlZERpcnMubGVuZ3RoID4gMCA/IGNvbm5lY3RlZERpcnMgOiBvcGVuRGlycztcbiAgICAgICAgaWYgKGNhbmRpZGF0ZXMubGVuZ3RoID09PSAxKSB7XG4gICAgICAgICAgcC5leGl0RGlyID0gY2FuZGlkYXRlc1swXTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAvLyBBbHRlcm5hdGUgY2xlYW5seSBhY3Jvc3MgYnJhbmNoaW5nIHNwbGl0cyFcbiAgICAgICAgICBjb25zdCBpZHggPSB0aWxlLnRlZVRvZ2dsZSAlIGNhbmRpZGF0ZXMubGVuZ3RoO1xuICAgICAgICAgIHRpbGUudGVlVG9nZ2xlID0gKHRpbGUudGVlVG9nZ2xlICsgMSkgJSBjYW5kaWRhdGVzLmxlbmd0aDtcbiAgICAgICAgICBwLmV4aXREaXIgPSBjYW5kaWRhdGVzW2lkeF07XG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgLy8gUmVjb3JkIGx1bWlub3VzIGNvbWV0IHRyYWlsXG4gICAgICBjb25zdCBweFBvcyA9IHRoaXMuZ2V0UHVsc2VQaXhlbFBvcyhwKTtcbiAgICAgIHAudHJhaWwucHVzaChweFBvcyk7XG4gICAgICBpZiAocC50cmFpbC5sZW5ndGggPiAxNCkgcC50cmFpbC5zaGlmdCgpO1xuXG4gICAgICAvLyBUcmFuc2l0aW9uIHRvIG5leHQgdGlsZSB3aGVuIHByb2dyZXNzID49IDFcbiAgICAgIGlmIChwLnByb2dyZXNzID49IDEuMCkge1xuICAgICAgICBpZiAocC5leGl0RGlyID09PSBudWxsKSB7XG4gICAgICAgICAgdGhpcy5wdWxzZXMuc3BsaWNlKGksIDEpO1xuICAgICAgICAgIGNvbnRpbnVlO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IHsgZGMsIGRyIH0gPSBkaXJEZWx0YShwLmV4aXREaXIpO1xuICAgICAgICBjb25zdCBuYyA9IHAuY29sICsgZGM7XG4gICAgICAgIGNvbnN0IG5yID0gcC5yb3cgKyBkcjtcbiAgICAgICAgaWYgKCFpc1ZhbGlkQ29vcmQobmMsIG5yKSkge1xuICAgICAgICAgIHRoaXMuaGFuZGxlUHVsc2VMZWFrKHB4UG9zLngsIHB4UG9zLnksICdTUElMTCcpO1xuICAgICAgICAgIHRoaXMucHVsc2VzLnNwbGljZShpLCAxKTtcbiAgICAgICAgICBjb250aW51ZTtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBuZXh0VGlsZSA9IHRoaXMuZ3JpZFtucl1bbmNdO1xuICAgICAgICBjb25zdCBuZXh0RW50cnkgPSBvcHBvc2l0ZURpcihwLmV4aXREaXIpO1xuICAgICAgICBpZiAoXG4gICAgICAgICAgbmV4dFRpbGUua2luZCA9PT0gJ2VtcHR5JyB8fFxuICAgICAgICAgIG5leHRUaWxlLmtpbmQgPT09ICdzb3VyY2UnIHx8XG4gICAgICAgICAgaXNUaWxlQmxvY2tlZEJ5SGF6YXJkKG5leHRUaWxlKSB8fFxuICAgICAgICAgICF0aWxlSGFzUG9ydChuZXh0VGlsZSwgbmV4dEVudHJ5KVxuICAgICAgICApIHtcbiAgICAgICAgICB0aGlzLmhhbmRsZVB1bHNlTGVhayhweFBvcy54LCBweFBvcy55LCAnTEVBSycpO1xuICAgICAgICAgIHRoaXMucHVsc2VzLnNwbGljZShpLCAxKTtcbiAgICAgICAgICBjb250aW51ZTtcbiAgICAgICAgfVxuXG4gICAgICAgIHAuY29sID0gbmM7XG4gICAgICAgIHAucm93ID0gbnI7XG4gICAgICAgIHAuZW50cnlEaXIgPSBuZXh0RW50cnk7XG4gICAgICAgIHAuZXhpdERpciA9IG51bGw7XG4gICAgICAgIHAucHJvZ3Jlc3MgLT0gMS4wO1xuICAgICAgICBwLmNyb3NzZWRDZW50ZXIgPSBmYWxzZTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGhhbmRsZUNoYW1iZXJBcnJpdmFsKHB1bHNlOiBQdWxzZUVudGl0eSwgdGlsZTogVGlsZURhdGEpOiB2b2lkIHtcbiAgICBjb25zdCBvcmdhbiA9IHRoaXMub3JnYW5zLmZpbmQoKG8pID0+IG8udHlwZSA9PT0gdGlsZS5mYWN0b3IpO1xuICAgIGNvbnN0IHBvcyA9IHRoaXMuY2VsbFRvUGl4ZWwodGlsZS5jb2wsIHRpbGUucm93KTtcbiAgICBpZiAoIW9yZ2FuKSByZXR1cm47XG5cbiAgICBvcmdhbi5wdWxzZUFuaW0gPSAxLjA7XG5cbiAgICBpZiAocHVsc2UuZmFjdG9yID09PSBvcmdhbi50eXBlKSB7XG4gICAgICAvLyBNYXRjaGVkIGRpZmZlcmVudGlhdGlvbiFcbiAgICAgIGNvbnN0IGdyb3d0aEFtb3VudCA9IDEgKyB0aGlzLnVwZ3JhZGVzLmdyb3d0aEhvcm1vbmVzICogMC4yNTtcbiAgICAgIHRoaXMucmVzZXJ2ZXMgPSBNYXRoLm1pbih0aGlzLm1heFJlc2VydmVzLCB0aGlzLnJlc2VydmVzICsgNik7XG4gICAgICB0aGlzLnNjb3JlICs9IDEwMDtcbiAgICAgIHRoaXMuY3JlZGl0cyArPSA4O1xuXG4gICAgICBpZiAoIW9yZ2FuLmNvbXBsZXRlZCkge1xuICAgICAgICBvcmdhbi5jdXJyZW50ID0gTWF0aC5taW4ob3JnYW4udGFyZ2V0LCBvcmdhbi5jdXJyZW50ICsgZ3Jvd3RoQW1vdW50KTtcbiAgICAgICAgdGhpcy5zcGF3bkJ1cnN0KHBvcy54LCBwb3MueSwgRkFDVE9SX0NPTE9SU1tvcmdhbi50eXBlXS5oZXgsIDE2KTtcbiAgICAgICAgdGhpcy5zcGF3bkZsb2F0aW5nVGV4dChcbiAgICAgICAgICBwb3MueCxcbiAgICAgICAgICBwb3MueSAtIDE2LFxuICAgICAgICAgIGAke0ZBQ1RPUl9DT0xPUlNbb3JnYW4udHlwZV0uc2hvcnR9ICske2dyb3d0aEFtb3VudC50b0ZpeGVkKGdyb3d0aEFtb3VudCAlIDEgPyAyIDogMCl9YCxcbiAgICAgICAgICBGQUNUT1JfQ09MT1JTW29yZ2FuLnR5cGVdLmNzcyxcbiAgICAgICAgKTtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5UHVsc2VIaXQoKTtcblxuICAgICAgICBpZiAob3JnYW4uY3VycmVudCA+PSBvcmdhbi50YXJnZXQpIHtcbiAgICAgICAgICBvcmdhbi5jb21wbGV0ZWQgPSB0cnVlO1xuICAgICAgICAgIG9yZ2FuLmN1cnJlbnQgPSBvcmdhbi50YXJnZXQ7XG4gICAgICAgICAgdGhpcy5vcmdhbnNDb21wbGV0ZWRUb3RhbCArPSAxO1xuICAgICAgICAgIHRoaXMuc2NvcmUgKz0gMzAwO1xuICAgICAgICAgIHRoaXMuY3JlZGl0cyArPSAyNTtcbiAgICAgICAgICB0aGlzLnR1bW9yUmlzayA9IE1hdGgubWF4KDAsIHRoaXMudHVtb3JSaXNrIC0gMTIpO1xuICAgICAgICAgIHRoaXMucmVzZXJ2ZXMgPSBNYXRoLm1pbih0aGlzLm1heFJlc2VydmVzLCB0aGlzLnJlc2VydmVzICsgMTUpO1xuICAgICAgICAgIHRoaXMuc3Bhd25CdXJzdChwb3MueCwgcG9zLnksIEZBQ1RPUl9DT0xPUlNbb3JnYW4udHlwZV0uaGV4LCAyOCk7XG4gICAgICAgICAgdGhpcy5zcGF3bkZsb2F0aW5nVGV4dChwb3MueCwgcG9zLnkgLSAyOCwgJ09SR0FOIEdST1dOIScsICcjNWVmMmMwJyk7XG4gICAgICAgICAgdGhpcy5hdWRpby5wbGF5T3JnYW5Db21wbGV0ZSgpO1xuICAgICAgICAgIHRoaXMudWkuc2hvd1RvYXN0KGAke0ZBQ1RPUl9DT0xPUlNbb3JnYW4udHlwZV0ubGFiZWx9IHRpc3N1ZSBjb21wbGV0ZSEgKC0xMiUgVHVtb3IgUmlzaylgLCAnZ29vZCcpO1xuICAgICAgICAgIHRoaXMuY2hlY2tCYXRjaENvbXBsZXRlKCk7XG4gICAgICAgIH1cbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIC8vIFN1cnBsdXMgbWF0Y2hlZCBwdWxzZSBpbnRvIGFscmVhZHktZ3Jvd24gY2hhbWJlciBzdGlsbCBnaXZlcyBzbWFsbCBib251c1xuICAgICAgICB0aGlzLnNjb3JlICs9IDQwO1xuICAgICAgICB0aGlzLmNyZWRpdHMgKz0gNDtcbiAgICAgICAgdGhpcy5zcGF3bkJ1cnN0KHBvcy54LCBwb3MueSwgRkFDVE9SX0NPTE9SU1tvcmdhbi50eXBlXS5oZXgsIDEwKTtcbiAgICAgICAgdGhpcy5zcGF3bkZsb2F0aW5nVGV4dChwb3MueCwgcG9zLnkgLSAxNiwgJ1NUQUJJTElaRUQgKzQwJywgJyM2N2YzZmYnKTtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5UHVsc2VIaXQoKTtcbiAgICAgIH1cbiAgICB9IGVsc2Uge1xuICAgICAgLy8gV3JvbmcgZmFjdG9yLCB1bnRhZ2dlZCBwbHVyaXBvdGVudCwgb3IgaXJyYWRpYXRlZCB0dW1vciBwdWxzZSFcbiAgICAgIGNvbnN0IHNoaWVsZEZhY3RvciA9IE1hdGgucG93KDAuOCwgdGhpcy51cGdyYWRlcy5zaGllbGRlZENvbmR1aXRzKTtcbiAgICAgIGNvbnN0IHR1bW9yQWRkID0gTWF0aC5yb3VuZCgocHVsc2UuZmFjdG9yID09PSAndHVtb3InID8gMTggOiAxMykgKiBzaGllbGRGYWN0b3IpO1xuICAgICAgY29uc3QgcmVzZXJ2ZUxvc3MgPSBNYXRoLnJvdW5kKDkgKiBzaGllbGRGYWN0b3IpO1xuICAgICAgdGhpcy50dW1vclJpc2sgPSBNYXRoLm1pbigxMDAsIHRoaXMudHVtb3JSaXNrICsgdHVtb3JBZGQpO1xuICAgICAgdGhpcy5yZXNlcnZlcyA9IE1hdGgubWF4KDAsIHRoaXMucmVzZXJ2ZXMgLSByZXNlcnZlTG9zcyk7XG4gICAgICB0aGlzLnNwYXduQnVyc3QocG9zLngsIHBvcy55LCBGQUNUT1JfQ09MT1JTLnR1bW9yLmhleCwgMTgpO1xuICAgICAgY29uc3QgbXNnID1cbiAgICAgICAgcHVsc2UuZmFjdG9yID09PSAndHVtb3InXG4gICAgICAgICAgPyBgVFVNT1IgKyR7dHVtb3JBZGR9JWBcbiAgICAgICAgICA6IHB1bHNlLmZhY3RvciA9PT0gJ3BsdXJpcG90ZW50J1xuICAgICAgICAgICAgPyBgVU5UQUdHRUQhICske3R1bW9yQWRkfSVgXG4gICAgICAgICAgICA6IGBXUk9ORyBGQUNUT1IhICske3R1bW9yQWRkfSVgO1xuICAgICAgdGhpcy5zcGF3bkZsb2F0aW5nVGV4dChwb3MueCwgcG9zLnkgLSAxOCwgbXNnLCAnI2ZmNGY3OScpO1xuICAgICAgdGhpcy5hdWRpby5wbGF5VHVtb3JXYXJuKCk7XG4gICAgICBuYXZpZ2F0b3IudmlicmF0ZT8uKDI1KTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGhhbmRsZVB1bHNlTGVhayh4OiBudW1iZXIsIHk6IG51bWJlciwgbGFiZWw6IHN0cmluZyk6IHZvaWQge1xuICAgIGNvbnN0IHNoaWVsZEZhY3RvciA9IE1hdGgucG93KDAuOCwgdGhpcy51cGdyYWRlcy5zaGllbGRlZENvbmR1aXRzKTtcbiAgICBjb25zdCB0dW1vckFkZCA9IE1hdGgucm91bmQoOSAqIHNoaWVsZEZhY3Rvcik7XG4gICAgY29uc3QgcmVzZXJ2ZUxvc3MgPSBNYXRoLnJvdW5kKDggKiBzaGllbGRGYWN0b3IpO1xuICAgIHRoaXMudHVtb3JSaXNrID0gTWF0aC5taW4oMTAwLCB0aGlzLnR1bW9yUmlzayArIHR1bW9yQWRkKTtcbiAgICB0aGlzLnJlc2VydmVzID0gTWF0aC5tYXgoMCwgdGhpcy5yZXNlcnZlcyAtIHJlc2VydmVMb3NzKTtcbiAgICB0aGlzLnNwYXduQnVyc3QoeCwgeSwgMHhmZjVhN2UsIDEyKTtcbiAgICB0aGlzLnNwYXduRmxvYXRpbmdUZXh0KHgsIHkgLSAxMCwgYCR7bGFiZWx9ICske3R1bW9yQWRkfSVgLCAnI2ZmN2VhOCcpO1xuICAgIHRoaXMuYXVkaW8ucGxheVR1bW9yV2FybigpO1xuICB9XG5cbiAgcHJpdmF0ZSBjaGVja0JhdGNoQ29tcGxldGUoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMub3JnYW5zLmV2ZXJ5KChvKSA9PiBvLmNvbXBsZXRlZCkpIHtcbiAgICAgIC8vIEJvbnVzIGNyZWRpdHMgZm9yIGtlZXBpbmcgdHVtb3IgcmlzayBsb3dcbiAgICAgIGNvbnN0IHNhZmV0eUJvbnVzID0gTWF0aC5tYXgoMTAsIE1hdGgucm91bmQoKDEwMCAtIHRoaXMudHVtb3JSaXNrKSAqIDAuMzUpKTtcbiAgICAgIHRoaXMuY3JlZGl0cyArPSBzYWZldHlCb251cztcbiAgICAgIHRoaXMuc2NvcmUgKz0gc2FmZXR5Qm9udXMgKiAxMDtcbiAgICAgIHRoaXMucHVsc2VzID0gW107XG4gICAgICB0aGlzLnNjcmVlbiA9ICdzaG9wJztcbiAgICAgIHRoaXMucGVyc2lzdFJlY29yZHMoKTtcbiAgICAgIHRoaXMudWkuc2hvd1RvYXN0KGBCYXRjaCAke3RoaXMuYmF0Y2h9IENvbXBsZXRlISArJHtzYWZldHlCb251c30gU2FmZXR5IEJvbnVzIENyZWRpdHNgLCAnZ29vZCcpO1xuICAgICAgdGhpcy51aS5zeW5jKHRoaXMuZ2V0U25hcHNob3QoKSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSB0cmlnZ2VyR2FtZU92ZXIocmVhc29uOiBzdHJpbmcpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gPT09ICdnYW1lb3ZlcicpIHJldHVybjtcbiAgICB0aGlzLnNjcmVlbiA9ICdnYW1lb3Zlcic7XG4gICAgdGhpcy5nYW1lT3ZlclJlYXNvbiA9IHJlYXNvbjtcbiAgICB0aGlzLnB1bHNlcyA9IFtdO1xuICAgIHRoaXMucGVyc2lzdFJlY29yZHMoKTtcbiAgICB0aGlzLmF1ZGlvLnBsYXlHYW1lT3ZlcigpO1xuICAgIHRoaXMudWkuc3luYyh0aGlzLmdldFNuYXBzaG90KCkpO1xuICB9XG5cbiAgLy8gLS0tIER5bmFtaWMgSGF6YXJkcyAtLS1cblxuICBwcml2YXRlIHNwYXduUmFuZG9tSGF6YXJkKCk6IHZvaWQge1xuICAgIGNvbnN0IGNhbmRpZGF0ZXM6IFRpbGVEYXRhW10gPSBbXTtcbiAgICBmb3IgKGxldCByID0gMTsgciA8PSAzOyByKyspIHtcbiAgICAgIGZvciAobGV0IGMgPSAwOyBjIDwgR1JJRF9DT0xTOyBjKyspIHtcbiAgICAgICAgLy8gQXZvaWQgbG9ja2luZyB0aGUgc2luZ2xlIHN0ZW0tY2VsbCBlbnRyeSBhdCAoMywxKVxuICAgICAgICBpZiAoYyA9PT0gMyAmJiByID09PSAxKSBjb250aW51ZTtcbiAgICAgICAgY29uc3QgdGlsZSA9IHRoaXMuZ3JpZFtyXVtjXTtcbiAgICAgICAgaWYgKHRpbGUua2luZCA9PT0gJ3BpcGUnICYmICF0aWxlLmhhemFyZCkge1xuICAgICAgICAgIGNhbmRpZGF0ZXMucHVzaCh0aWxlKTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cbiAgICBpZiAoY2FuZGlkYXRlcy5sZW5ndGggPT09IDApIHJldHVybjtcblxuICAgIGNvbnN0IGNob3NlbiA9IGNhbmRpZGF0ZXNbTWF0aC5mbG9vcihNYXRoLnJhbmRvbSgpICogY2FuZGlkYXRlcy5sZW5ndGgpXTtcbiAgICBjb25zdCB0eXBlczogSGF6YXJkVHlwZVtdID0gWydyYWRpYXRpb24nLCAnZW56eW1lJywgJ3RlbXAnXTtcbiAgICBjb25zdCB0eXBlID0gdHlwZXNbTWF0aC5mbG9vcihNYXRoLnJhbmRvbSgpICogdHlwZXMubGVuZ3RoKV07XG4gICAgY29uc3QgYmFzZUR1ciA9ICg3LjUgKyBNYXRoLm1pbig0LCB0aGlzLmJhdGNoICogMC42KSkgKiBNYXRoLnBvdygwLjc1LCB0aGlzLnVwZ3JhZGVzLnNoaWVsZGVkQ29uZHVpdHMpO1xuXG4gICAgY2hvc2VuLmhhemFyZCA9IHtcbiAgICAgIHR5cGUsXG4gICAgICB3YXJuaW5nVGltZTogMS45LFxuICAgICAgZHVyYXRpb246IGJhc2VEdXIsXG4gICAgICBtYXhEdXJhdGlvbjogYmFzZUR1cixcbiAgICB9O1xuXG4gICAgdGhpcy5hdWRpby5wbGF5SGF6YXJkKCk7XG4gICAgdGhpcy51aS5zaG93VG9hc3QoYCR7SEFaQVJEX01FVEFbdHlwZV0ubGFiZWx9OiAke0hBWkFSRF9NRVRBW3R5cGVdLmhpbnR9YCwgJ3dhcm4nKTtcbiAgfVxuXG4gIHByaXZhdGUgc3Bhd25IYXphcmRTcHJpdGUoY29sOiBudW1iZXIsIHJvdzogbnVtYmVyLCB0eXBlOiBIYXphcmRUeXBlKTogdm9pZCB7XG4gICAgY29uc3Qga2V5ID0gYCR7Y29sfSwke3Jvd31gO1xuICAgIHRoaXMucmVtb3ZlSGF6YXJkU3ByaXRlKGNvbCwgcm93KTtcbiAgICBjb25zdCBweCA9IHRoaXMuY2VsbFRvUGl4ZWwoY29sLCByb3cpO1xuICAgIGNvbnN0IHNwciA9IHRoaXMuYWRkXG4gICAgICAuc3ByaXRlKHB4LngsIHB4LnksICdoYXphcmRzJywgSEFaQVJEX01FVEFbdHlwZV0uZnJhbWUpXG4gICAgICAuc2V0U2NhbGUoKHRoaXMudGlsZVNpemUgKiAwLjYyKSAvIDI1NilcbiAgICAgIC5zZXREZXB0aCg2KTtcbiAgICB0aGlzLmhhemFyZFNwcml0ZXMuc2V0KGtleSwgc3ByKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVtb3ZlSGF6YXJkU3ByaXRlKGNvbDogbnVtYmVyLCByb3c6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGtleSA9IGAke2NvbH0sJHtyb3d9YDtcbiAgICBjb25zdCBzcHIgPSB0aGlzLmhhemFyZFNwcml0ZXMuZ2V0KGtleSk7XG4gICAgaWYgKHNwcikge1xuICAgICAgc3ByLmRlc3Ryb3koKTtcbiAgICAgIHRoaXMuaGF6YXJkU3ByaXRlcy5kZWxldGUoa2V5KTtcbiAgICB9XG4gIH1cblxuICAvLyAtLS0gUmVuZGVyaW5nIC0tLVxuXG4gIHByaXZhdGUgZ2V0UHVsc2VQaXhlbFBvcyhwOiBQdWxzZUVudGl0eSk6IHsgeDogbnVtYmVyOyB5OiBudW1iZXIgfSB7XG4gICAgY29uc3QgY2VudGVyID0gdGhpcy5jZWxsVG9QaXhlbChwLmNvbCwgcC5yb3cpO1xuICAgIGNvbnN0IGhhbGYgPSB0aGlzLnRpbGVTaXplICogMC41O1xuICAgIGlmIChwLnByb2dyZXNzIDw9IDAuNSkge1xuICAgICAgY29uc3QgdCA9IHAucHJvZ3Jlc3MgLyAwLjU7IC8vIDAgYXQgZW50cnkgZWRnZSwgMSBhdCBjZW50ZXJcbiAgICAgIGNvbnN0IGQgPSBkaXJEZWx0YShwLmVudHJ5RGlyKTtcbiAgICAgIGNvbnN0IHN0YXJ0WCA9IGNlbnRlci54ICsgZC5kYyAqIGhhbGY7XG4gICAgICBjb25zdCBzdGFydFkgPSBjZW50ZXIueSArIGQuZHIgKiBoYWxmO1xuICAgICAgcmV0dXJuIHtcbiAgICAgICAgeDogUGhhc2VyLk1hdGguTGluZWFyKHN0YXJ0WCwgY2VudGVyLngsIHQpLFxuICAgICAgICB5OiBQaGFzZXIuTWF0aC5MaW5lYXIoc3RhcnRZLCBjZW50ZXIueSwgdCksXG4gICAgICB9O1xuICAgIH0gZWxzZSB7XG4gICAgICBjb25zdCB0ID0gKHAucHJvZ3Jlc3MgLSAwLjUpIC8gMC41OyAvLyAwIGF0IGNlbnRlciwgMSBhdCBleGl0IGVkZ2VcbiAgICAgIGNvbnN0IGV4aXREaXIgPSBwLmV4aXREaXIgPz8gb3Bwb3NpdGVEaXIocC5lbnRyeURpcik7XG4gICAgICBjb25zdCBkID0gZGlyRGVsdGEoZXhpdERpcik7XG4gICAgICBjb25zdCBlbmRYID0gY2VudGVyLnggKyBkLmRjICogaGFsZjtcbiAgICAgIGNvbnN0IGVuZFkgPSBjZW50ZXIueSArIGQuZHIgKiBoYWxmO1xuICAgICAgcmV0dXJuIHtcbiAgICAgICAgeDogUGhhc2VyLk1hdGguTGluZWFyKGNlbnRlci54LCBlbmRYLCB0KSxcbiAgICAgICAgeTogUGhhc2VyLk1hdGguTGluZWFyKGNlbnRlci55LCBlbmRZLCB0KSxcbiAgICAgIH07XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJTY2VuZSgpOiB2b2lkIHtcbiAgICB0aGlzLmJvYXJkR2Z4LmNsZWFyKCk7XG4gICAgdGhpcy5wdWxzZUdmeC5jbGVhcigpO1xuICAgIHRoaXMuZnhHZnguY2xlYXIoKTtcblxuICAgIGNvbnN0IHMgPSB0aGlzLnRpbGVTaXplO1xuICAgIGNvbnN0IGhhbGYgPSBzICogMC41O1xuXG4gICAgLy8gMS4gU3VidGxlIGdsYXNzIGJvYXJkIGJhY2tpbmcgcGxhdGUgKGV4dHJhIGJvdHRvbSBzcGFjZSBmb3IgY2hhbWJlciBwcm9ncmVzcyBiYWRnZXMpXG4gICAgdGhpcy5ib2FyZEdmeC5maWxsU3R5bGUoMHgwNzBkMjIsIDAuNTgpO1xuICAgIHRoaXMuYm9hcmRHZnguZmlsbFJvdW5kZWRSZWN0KFxuICAgICAgdGhpcy5ib2FyZFggLSAxMixcbiAgICAgIHRoaXMuYm9hcmRZIC0gMTIsXG4gICAgICBHUklEX0NPTFMgKiBzICsgMjQsXG4gICAgICBHUklEX1JPV1MgKiBzICsgMzQsXG4gICAgICAxOCxcbiAgICApO1xuICAgIHRoaXMuYm9hcmRHZngubGluZVN0eWxlKDEuNSwgMHg2N2YzZmYsIDAuMjIpO1xuICAgIHRoaXMuYm9hcmRHZnguc3Ryb2tlUm91bmRlZFJlY3QoXG4gICAgICB0aGlzLmJvYXJkWCAtIDEyLFxuICAgICAgdGhpcy5ib2FyZFkgLSAxMixcbiAgICAgIEdSSURfQ09MUyAqIHMgKyAyNCxcbiAgICAgIEdSSURfUk9XUyAqIHMgKyAzNCxcbiAgICAgIDE4LFxuICAgICk7XG5cbiAgICAvLyAyLiBSZW5kZXIgdGlsZXMgKHBpcGVzLCB2YWx2ZXMsIHNvdXJjZSByaW5nLCBjaGFtYmVyIHJpbmdzLCBoYXphcmRzKVxuICAgIGZvciAobGV0IHIgPSAwOyByIDwgR1JJRF9ST1dTOyByKyspIHtcbiAgICAgIGZvciAobGV0IGMgPSAwOyBjIDwgR1JJRF9DT0xTOyBjKyspIHtcbiAgICAgICAgY29uc3QgdGlsZSA9IHRoaXMuZ3JpZFtyXVtjXTtcbiAgICAgICAgY29uc3QgcHggPSB0aGlzLmNlbGxUb1BpeGVsKGMsIHIpO1xuXG4gICAgICAgIGlmICh0aWxlLmtpbmQgPT09ICdlbXB0eScpIGNvbnRpbnVlO1xuXG4gICAgICAgIC8vIFN1YnRsZSBpbnRlcmFjdGl2ZSBzb2NrZXQgZm9yIHBpcGVzICYgdmFsdmVzXG4gICAgICAgIGlmICh0aWxlLmtpbmQgPT09ICdwaXBlJyB8fCB0aWxlLmtpbmQgPT09ICd2YWx2ZScpIHtcbiAgICAgICAgICBjb25zdCBpc0hvdmVyZWQgPVxuICAgICAgICAgICAgdGhpcy5zY3JlZW4gPT09ICdwbGF5aW5nJyAmJlxuICAgICAgICAgICAgKChjID09PSB0aGlzLmhvdmVyQ29sICYmIHIgPT09IHRoaXMuaG92ZXJSb3cpIHx8XG4gICAgICAgICAgICAgIChjID09PSB0aGlzLmN1cnNvckNvbCAmJiByID09PSB0aGlzLmN1cnNvclJvdykpO1xuXG4gICAgICAgICAgdGhpcy5ib2FyZEdmeC5maWxsU3R5bGUoMHgwZTE5MzgsIGlzSG92ZXJlZCA/IDAuODUgOiAwLjU1KTtcbiAgICAgICAgICB0aGlzLmJvYXJkR2Z4LmZpbGxSb3VuZGVkUmVjdChweC54IC0gaGFsZiArIDQsIHB4LnkgLSBoYWxmICsgNCwgcyAtIDgsIHMgLSA4LCAxMik7XG5cbiAgICAgICAgICBpZiAoaXNIb3ZlcmVkKSB7XG4gICAgICAgICAgICB0aGlzLmJvYXJkR2Z4LmxpbmVTdHlsZSgyLCAweDY3ZjNmZiwgMC44NSk7XG4gICAgICAgICAgICB0aGlzLmJvYXJkR2Z4LnN0cm9rZVJvdW5kZWRSZWN0KHB4LnggLSBoYWxmICsgNCwgcHgueSAtIGhhbGYgKyA0LCBzIC0gOCwgcyAtIDgsIDEyKTtcbiAgICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgdGhpcy5ib2FyZEdmeC5saW5lU3R5bGUoMSwgMHg3YWI4ZmYsIDAuMTQpO1xuICAgICAgICAgICAgdGhpcy5ib2FyZEdmeC5zdHJva2VSb3VuZGVkUmVjdChweC54IC0gaGFsZiArIDQsIHB4LnkgLSBoYWxmICsgNCwgcyAtIDgsIHMgLSA4LCAxMik7XG4gICAgICAgICAgfVxuXG4gICAgICAgICAgdGhpcy5kcmF3UGlwZUNvbmR1aXQodGlsZSwgcHgueCwgcHgueSwgcyk7XG4gICAgICAgIH1cblxuICAgICAgICAvLyBTb3VyY2UgZW1pc3Npb24gY2hhcmdlIGFyY1xuICAgICAgICBpZiAodGlsZS5raW5kID09PSAnc291cmNlJykge1xuICAgICAgICAgIGNvbnN0IGNmZyA9IGdldEJhdGNoQ29uZmlnKHRoaXMuYmF0Y2gpO1xuICAgICAgICAgIGNvbnN0IGNoYXJnZSA9XG4gICAgICAgICAgICB0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnXG4gICAgICAgICAgICAgID8gTWF0aC5tYXgoMCwgTWF0aC5taW4oMSwgMSAtIHRoaXMuZW1pdFRpbWVyIC8gY2ZnLmVtaXRJbnRlcnZhbCkpXG4gICAgICAgICAgICAgIDogKE1hdGguc2luKHRoaXMuYW5pbVRpbWUgKiAyKSArIDEpICogMC41O1xuICAgICAgICAgIC8vIE91dGxldCBzdGVtIGRvd25cbiAgICAgICAgICB0aGlzLmJvYXJkR2Z4LmxpbmVTdHlsZShNYXRoLm1heCg4LCBzICogMC4xNiksIDB4MTYyNzRmLCAxKTtcbiAgICAgICAgICB0aGlzLmJvYXJkR2Z4LmxpbmVCZXR3ZWVuKHB4LngsIHB4LnkgKyBoYWxmICogMC41NSwgcHgueCwgcHgueSArIGhhbGYpO1xuICAgICAgICAgIHRoaXMuYm9hcmRHZngubGluZVN0eWxlKE1hdGgubWF4KDQsIHMgKiAwLjA4KSwgMHg3ZGY2ZmYsIDAuODUpO1xuICAgICAgICAgIHRoaXMuYm9hcmRHZngubGluZUJldHdlZW4ocHgueCwgcHgueSArIGhhbGYgKiAwLjU1LCBweC54LCBweC55ICsgaGFsZik7XG5cbiAgICAgICAgICAvLyBDaGFyZ2UgYXJjXG4gICAgICAgICAgdGhpcy5meEdmeC5saW5lU3R5bGUoMy41LCAweDdkZjZmZiwgMC45KTtcbiAgICAgICAgICB0aGlzLmZ4R2Z4LmJlZ2luUGF0aCgpO1xuICAgICAgICAgIHRoaXMuZnhHZnguYXJjKFxuICAgICAgICAgICAgcHgueCxcbiAgICAgICAgICAgIHB4LnksXG4gICAgICAgICAgICBzICogMC40OCxcbiAgICAgICAgICAgIC1NYXRoLlBJIC8gMixcbiAgICAgICAgICAgIC1NYXRoLlBJIC8gMiArIE1hdGguUEkgKiAyICogY2hhcmdlLFxuICAgICAgICAgICAgZmFsc2UsXG4gICAgICAgICAgKTtcbiAgICAgICAgICB0aGlzLmZ4R2Z4LnN0cm9rZVBhdGgoKTtcbiAgICAgICAgfVxuXG4gICAgICAgIC8vIENoYW1iZXIgcHJvZ3Jlc3MgcmluZ3MgJiBsYWJlbHNcbiAgICAgICAgaWYgKHRpbGUua2luZCA9PT0gJ2NoYW1iZXInICYmIHRpbGUuZmFjdG9yKSB7XG4gICAgICAgICAgY29uc3Qgb3JnYW4gPSB0aGlzLm9yZ2Fucy5maW5kKChvKSA9PiBvLnR5cGUgPT09IHRpbGUuZmFjdG9yKTtcbiAgICAgICAgICBpZiAob3JnYW4pIHtcbiAgICAgICAgICAgIGNvbnN0IGNvbEluZm8gPSBGQUNUT1JfQ09MT1JTW29yZ2FuLnR5cGVdO1xuICAgICAgICAgICAgY29uc3QgZnJhYyA9IE1hdGgubWluKDEsIG9yZ2FuLmN1cnJlbnQgLyBNYXRoLm1heCgxLCBvcmdhbi50YXJnZXQpKTtcblxuICAgICAgICAgICAgLy8gVG9wIGludGFrZSBzdHViXG4gICAgICAgICAgICB0aGlzLmJvYXJkR2Z4LmxpbmVTdHlsZShNYXRoLm1heCg4LCBzICogMC4xNiksIDB4MTYyNzRmLCAxKTtcbiAgICAgICAgICAgIHRoaXMuYm9hcmRHZngubGluZUJldHdlZW4ocHgueCwgcHgueSAtIGhhbGYsIHB4LngsIHB4LnkgLSBoYWxmICogMC41NSk7XG4gICAgICAgICAgICB0aGlzLmJvYXJkR2Z4LmxpbmVTdHlsZShNYXRoLm1heCg0LCBzICogMC4wOCksIGNvbEluZm8uaGV4LCAwLjg1KTtcbiAgICAgICAgICAgIHRoaXMuYm9hcmRHZngubGluZUJldHdlZW4ocHgueCwgcHgueSAtIGhhbGYsIHB4LngsIHB4LnkgLSBoYWxmICogMC41NSk7XG5cbiAgICAgICAgICAgIC8vIFByb2dyZXNzIHJpbmdcbiAgICAgICAgICAgIHRoaXMuZnhHZngubGluZVN0eWxlKDMsIGNvbEluZm8uaGV4LCAwLjIyKTtcbiAgICAgICAgICAgIHRoaXMuZnhHZnguc3Ryb2tlQ2lyY2xlKHB4LngsIHB4LnksIHMgKiAwLjQ4KTtcbiAgICAgICAgICAgIGlmIChmcmFjID4gMCkge1xuICAgICAgICAgICAgICB0aGlzLmZ4R2Z4LmxpbmVTdHlsZSg0LCBjb2xJbmZvLmhleCwgMC45NSk7XG4gICAgICAgICAgICAgIHRoaXMuZnhHZnguYmVnaW5QYXRoKCk7XG4gICAgICAgICAgICAgIHRoaXMuZnhHZnguYXJjKFxuICAgICAgICAgICAgICAgIHB4LngsXG4gICAgICAgICAgICAgICAgcHgueSxcbiAgICAgICAgICAgICAgICBzICogMC40OCxcbiAgICAgICAgICAgICAgICAtTWF0aC5QSSAvIDIsXG4gICAgICAgICAgICAgICAgLU1hdGguUEkgLyAyICsgTWF0aC5QSSAqIDIgKiBmcmFjLFxuICAgICAgICAgICAgICAgIGZhbHNlLFxuICAgICAgICAgICAgICApO1xuICAgICAgICAgICAgICB0aGlzLmZ4R2Z4LnN0cm9rZVBhdGgoKTtcbiAgICAgICAgICAgIH1cblxuICAgICAgICAgICAgY29uc3QgbGJsID0gdGhpcy5jaGFtYmVyTGFiZWxzW29yZ2FuLnR5cGVdO1xuICAgICAgICAgICAgaWYgKGxibCkge1xuICAgICAgICAgICAgICBjb25zdCBjdXJEaXNwID0gTnVtYmVyLmlzSW50ZWdlcihvcmdhbi5jdXJyZW50KVxuICAgICAgICAgICAgICAgID8gYCR7b3JnYW4uY3VycmVudH1gXG4gICAgICAgICAgICAgICAgOiBvcmdhbi5jdXJyZW50LnRvRml4ZWQoMSk7XG4gICAgICAgICAgICAgIGxibC5zZXRUZXh0KFxuICAgICAgICAgICAgICAgIG9yZ2FuLmNvbXBsZXRlZFxuICAgICAgICAgICAgICAgICAgPyBgXHUyNzEzICR7Y29sSW5mby5zaG9ydH1gXG4gICAgICAgICAgICAgICAgICA6IGAke2NvbEluZm8uc2hvcnR9ICR7Y3VyRGlzcH0vJHtvcmdhbi50YXJnZXR9YCxcbiAgICAgICAgICAgICAgKTtcbiAgICAgICAgICAgICAgbGJsLnNldENvbG9yKG9yZ2FuLmNvbXBsZXRlZCA/ICcjNWVmMmMwJyA6IGNvbEluZm8uY3NzKTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9XG4gICAgICAgIH1cblxuICAgICAgICAvLyBIYXphcmQgdGVsZWdyYXBoIG9yIGFjdGl2ZSByaW5nXG4gICAgICAgIGlmICh0aWxlLmhhemFyZCkge1xuICAgICAgICAgIGNvbnN0IG1ldGEgPSBIQVpBUkRfTUVUQVt0aWxlLmhhemFyZC50eXBlXTtcbiAgICAgICAgICBpZiAodGlsZS5oYXphcmQud2FybmluZ1RpbWUgPiAwKSB7XG4gICAgICAgICAgICBjb25zdCBibGluayA9IDAuNDUgKyAwLjU1ICogTWF0aC5hYnMoTWF0aC5zaW4odGhpcy5hbmltVGltZSAqIDExKSk7XG4gICAgICAgICAgICB0aGlzLmZ4R2Z4LmxpbmVTdHlsZSgzLCBtZXRhLmNvbG9yLCBibGluayk7XG4gICAgICAgICAgICB0aGlzLmZ4R2Z4LnN0cm9rZUNpcmNsZShweC54LCBweC55LCBzICogMC4zNik7XG4gICAgICAgICAgICB0aGlzLmZ4R2Z4LmZpbGxTdHlsZShtZXRhLmNvbG9yLCAwLjE2ICogYmxpbmspO1xuICAgICAgICAgICAgdGhpcy5meEdmeC5maWxsQ2lyY2xlKHB4LngsIHB4LnksIHMgKiAwLjM2KTtcbiAgICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgY29uc3QgZnJhYyA9IE1hdGgubWF4KDAsIHRpbGUuaGF6YXJkLmR1cmF0aW9uIC8gdGlsZS5oYXphcmQubWF4RHVyYXRpb24pO1xuICAgICAgICAgICAgdGhpcy5meEdmeC5saW5lU3R5bGUoMywgbWV0YS5jb2xvciwgMC44NSk7XG4gICAgICAgICAgICB0aGlzLmZ4R2Z4LmJlZ2luUGF0aCgpO1xuICAgICAgICAgICAgdGhpcy5meEdmeC5hcmMoXG4gICAgICAgICAgICAgIHB4LngsXG4gICAgICAgICAgICAgIHB4LnksXG4gICAgICAgICAgICAgIHMgKiAwLjQyLFxuICAgICAgICAgICAgICAtTWF0aC5QSSAvIDIsXG4gICAgICAgICAgICAgIC1NYXRoLlBJIC8gMiArIE1hdGguUEkgKiAyICogZnJhYyxcbiAgICAgICAgICAgICAgZmFsc2UsXG4gICAgICAgICAgICApO1xuICAgICAgICAgICAgdGhpcy5meEdmeC5zdHJva2VQYXRoKCk7XG4gICAgICAgICAgICBjb25zdCBzcHIgPSB0aGlzLmhhemFyZFNwcml0ZXMuZ2V0KGAke2N9LCR7cn1gKTtcbiAgICAgICAgICAgIGlmIChzcHIpIHtcbiAgICAgICAgICAgICAgc3ByLnNldFJvdGF0aW9uKFxuICAgICAgICAgICAgICAgIHRpbGUuaGF6YXJkLnR5cGUgPT09ICdyYWRpYXRpb24nXG4gICAgICAgICAgICAgICAgICA/IHRoaXMuYW5pbVRpbWUgKiAxLjRcbiAgICAgICAgICAgICAgICAgIDogTWF0aC5zaW4odGhpcy5hbmltVGltZSAqIDQpICogMC4xMixcbiAgICAgICAgICAgICAgKTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyAzLiBSZW5kZXIgZ2xvd2luZyBzaWduYWxpbmctbW9sZWN1bGUgcHVsc2VzICYgdHJhaWxzXG4gICAgZm9yIChjb25zdCBwIG9mIHRoaXMucHVsc2VzKSB7XG4gICAgICB0aGlzLmRyYXdQdWxzZShwKTtcbiAgICB9XG5cbiAgICAvLyA0LiBSZW5kZXIgYnVyc3QgcGFydGljbGVzXG4gICAgZm9yIChjb25zdCBwdCBvZiB0aGlzLnBhcnRpY2xlcykge1xuICAgICAgY29uc3QgYWxwaGEgPSBNYXRoLm1heCgwLCBwdC5saWZlIC8gcHQubWF4TGlmZSk7XG4gICAgICB0aGlzLmZ4R2Z4LmZpbGxTdHlsZShwdC5jb2xvciwgYWxwaGEpO1xuICAgICAgdGhpcy5meEdmeC5maWxsQ2lyY2xlKHB0LngsIHB0LnksIHB0LnJhZGl1cyAqICgwLjUgKyAwLjUgKiBhbHBoYSkpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZHJhd1BpcGVDb25kdWl0KHRpbGU6IFRpbGVEYXRhLCBjeDogbnVtYmVyLCBjeTogbnVtYmVyLCBzOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCByYWQgPSBQaGFzZXIuTWF0aC5EZWdUb1JhZCh0aWxlLnZpc3VhbEFuZ2xlKTtcbiAgICBjb25zdCBoYWxmID0gcyAqIDAuNTtcbiAgICBjb25zdCBvdXRlclcgPSBNYXRoLm1heCgxMiwgcyAqIDAuMjQpO1xuICAgIGNvbnN0IGlubmVyVyA9IE1hdGgubWF4KDUsIHMgKiAwLjEpO1xuXG4gICAgLy8gQmFzZSBwb3J0IHZlY3RvcnMgZm9yIHNoYXBlXG4gICAgY29uc3QgYmFzZURpcnM6IERpcmVjdGlvbltdID1cbiAgICAgIHRpbGUuc2hhcGUgPT09ICdzdHJhaWdodCdcbiAgICAgICAgPyBbMCwgMl1cbiAgICAgICAgOiB0aWxlLnNoYXBlID09PSAnZWxib3cnXG4gICAgICAgICAgPyBbMCwgMV1cbiAgICAgICAgICA6IHRpbGUuc2hhcGUgPT09ICd0ZWUnXG4gICAgICAgICAgICA/IFsxLCAyLCAzXVxuICAgICAgICAgICAgOiBbMCwgMSwgMiwgM107XG5cbiAgICBjb25zdCBkaXJUb1ZlYyA9IChkOiBEaXJlY3Rpb24pID0+IHtcbiAgICAgIGNvbnN0IGEgPSAoZCAtIDEpICogKE1hdGguUEkgLyAyKSArIHJhZDsgLy8gMD1VcCAoLVBJLzIpLCAxPVJpZ2h0ICgwKSwgMj1Eb3duIChQSS8yKSwgMz1MZWZ0IChQSSlcbiAgICAgIHJldHVybiB7IHg6IE1hdGguY29zKGEpLCB5OiBNYXRoLnNpbihhKSB9O1xuICAgIH07XG5cbiAgICBjb25zdCBpc1ZhbHZlID0gdGlsZS5raW5kID09PSAndmFsdmUnO1xuICAgIGNvbnN0IGdsb3dDb2xvciA9IGlzVmFsdmUgJiYgdGlsZS5mYWN0b3IgPyBGQUNUT1JfQ09MT1JTW3RpbGUuZmFjdG9yXS5oZXggOiAweDY3ZjNmZjtcbiAgICBjb25zdCBnbG93QWxwaGEgPSAwLjQ1ICsgdGlsZS5wdWxzZUZsYXNoICogMC41O1xuXG4gICAgLy8gT3V0ZXIgZ2xhc3MgcGlwZSBjYXNpbmdcbiAgICB0aGlzLmJvYXJkR2Z4LmxpbmVTdHlsZShvdXRlclcsIDB4MTgyYjU3LCAwLjk1KTtcbiAgICBmb3IgKGNvbnN0IGQgb2YgYmFzZURpcnMpIHtcbiAgICAgIGNvbnN0IHYgPSBkaXJUb1ZlYyhkKTtcbiAgICAgIHRoaXMuYm9hcmRHZngubGluZUJldHdlZW4oY3gsIGN5LCBjeCArIHYueCAqIGhhbGYsIGN5ICsgdi55ICogaGFsZik7XG4gICAgfVxuICAgIHRoaXMuYm9hcmRHZnguZmlsbFN0eWxlKDB4MTgyYjU3LCAxKTtcbiAgICB0aGlzLmJvYXJkR2Z4LmZpbGxDaXJjbGUoY3gsIGN5LCBvdXRlclcgKiAwLjU1KTtcblxuICAgIC8vIElubmVyIGx1bWlub3VzIGNvcmUgY2hhbm5lbFxuICAgIHRoaXMuYm9hcmRHZngubGluZVN0eWxlKGlubmVyVywgZ2xvd0NvbG9yLCBnbG93QWxwaGEpO1xuICAgIGZvciAoY29uc3QgZCBvZiBiYXNlRGlycykge1xuICAgICAgY29uc3QgdiA9IGRpclRvVmVjKGQpO1xuICAgICAgdGhpcy5ib2FyZEdmeC5saW5lQmV0d2VlbihjeCwgY3ksIGN4ICsgdi54ICogaGFsZiwgY3kgKyB2LnkgKiBoYWxmKTtcbiAgICB9XG4gICAgdGhpcy5ib2FyZEdmeC5maWxsU3R5bGUoZ2xvd0NvbG9yLCBNYXRoLm1pbigxLCBnbG93QWxwaGEgKyAwLjE1KSk7XG4gICAgdGhpcy5ib2FyZEdmeC5maWxsQ2lyY2xlKGN4LCBjeSwgaW5uZXJXICogMC42NSk7XG5cbiAgICAvLyBWYWx2ZSBjb2xsYXIgJiBjb29sZG93biByaW5nXG4gICAgaWYgKGlzVmFsdmUgJiYgdGlsZS5mYWN0b3IpIHtcbiAgICAgIGNvbnN0IGNvbEhleCA9IEZBQ1RPUl9DT0xPUlNbdGlsZS5mYWN0b3JdLmhleDtcbiAgICAgIGNvbnN0IHJPdXRlciA9IHMgKiAwLjMxO1xuICAgICAgdGhpcy5ib2FyZEdmeC5maWxsU3R5bGUoMHgwYjE0MzAsIDAuOTYpO1xuICAgICAgdGhpcy5ib2FyZEdmeC5maWxsQ2lyY2xlKGN4LCBjeSwgck91dGVyKTtcbiAgICAgIHRoaXMuYm9hcmRHZngubGluZVN0eWxlKDMsIGNvbEhleCwgMC45NSk7XG4gICAgICB0aGlzLmJvYXJkR2Z4LnN0cm9rZUNpcmNsZShjeCwgY3ksIHJPdXRlcik7XG5cbiAgICAgIGlmICh0aWxlLnZhbHZlQ29vbGRvd24gPiAwKSB7XG4gICAgICAgIGNvbnN0IGNkRnJhYyA9IHRpbGUudmFsdmVDb29sZG93biAvIE1hdGgubWF4KDAuMDEsIHRpbGUudmFsdmVNYXhDb29sZG93bik7XG4gICAgICAgIHRoaXMuZnhHZngubGluZVN0eWxlKDMsIDB4ZmZmZmZmLCAwLjc1KTtcbiAgICAgICAgdGhpcy5meEdmeC5iZWdpblBhdGgoKTtcbiAgICAgICAgdGhpcy5meEdmeC5hcmMoXG4gICAgICAgICAgY3gsXG4gICAgICAgICAgY3ksXG4gICAgICAgICAgck91dGVyICsgNCxcbiAgICAgICAgICAtTWF0aC5QSSAvIDIsXG4gICAgICAgICAgLU1hdGguUEkgLyAyICsgTWF0aC5QSSAqIDIgKiBjZEZyYWMsXG4gICAgICAgICAgZmFsc2UsXG4gICAgICAgICk7XG4gICAgICAgIHRoaXMuZnhHZnguc3Ryb2tlUGF0aCgpO1xuICAgICAgfVxuXG4gICAgICBjb25zdCBsYmwgPSB0aGlzLnZhbHZlTGFiZWxzLmdldChgJHt0aWxlLmNvbH0sJHt0aWxlLnJvd31gKTtcbiAgICAgIGlmIChsYmwpIHtcbiAgICAgICAgbGJsLnNldFRleHQoRkFDVE9SX0NPTE9SU1t0aWxlLmZhY3Rvcl0uc2hvcnQpO1xuICAgICAgICBsYmwuc2V0Q29sb3IoRkFDVE9SX0NPTE9SU1t0aWxlLmZhY3Rvcl0uY3NzKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGRyYXdQdWxzZShwOiBQdWxzZUVudGl0eSk6IHZvaWQge1xuICAgIGNvbnN0IGNvbEhleCA9IEZBQ1RPUl9DT0xPUlNbcC5mYWN0b3JdLmhleDtcbiAgICBjb25zdCBwb3MgPSB0aGlzLmdldFB1bHNlUGl4ZWxQb3MocCk7XG4gICAgY29uc3QgciA9IE1hdGgubWF4KDcsIHRoaXMudGlsZVNpemUgKiAwLjExNSk7XG5cbiAgICAvLyBMdW1pbm91cyBwYXN0ZWwgY29tZXQgdHJhaWxcbiAgICBmb3IgKGxldCBpID0gMTsgaSA8IHAudHJhaWwubGVuZ3RoOyBpKyspIHtcbiAgICAgIGNvbnN0IHQgPSBpIC8gcC50cmFpbC5sZW5ndGg7XG4gICAgICB0aGlzLnB1bHNlR2Z4LmxpbmVTdHlsZShyICogMS4zICogdCwgY29sSGV4LCB0ICogMC40Mik7XG4gICAgICB0aGlzLnB1bHNlR2Z4LmxpbmVCZXR3ZWVuKFxuICAgICAgICBwLnRyYWlsW2kgLSAxXS54LFxuICAgICAgICBwLnRyYWlsW2kgLSAxXS55LFxuICAgICAgICBwLnRyYWlsW2ldLngsXG4gICAgICAgIHAudHJhaWxbaV0ueSxcbiAgICAgICk7XG4gICAgfVxuXG4gICAgLy8gT3V0ZXIgaGFsb1xuICAgIHRoaXMucHVsc2VHZnguZmlsbFN0eWxlKGNvbEhleCwgMC4yOCk7XG4gICAgdGhpcy5wdWxzZUdmeC5maWxsQ2lyY2xlKHBvcy54LCBwb3MueSwgciAqIDEuODUpO1xuXG4gICAgLy8gTW9ycGhpbmcgZ2VvbWV0cmljIGNlbGwgc2lsaG91ZXR0ZSBieSBkaWZmZXJlbnRpYXRpb24gZmFjdG9yXG4gICAgdGhpcy5wdWxzZUdmeC5maWxsU3R5bGUoY29sSGV4LCAxKTtcbiAgICBpZiAocC5mYWN0b3IgPT09ICdjYXJkaWFjJykge1xuICAgICAgLy8gUHVsc2luZyBkaWFtb25kXG4gICAgICBjb25zdCBwdWxzZVIgPSByICogKDEgKyBNYXRoLnNpbih0aGlzLmFuaW1UaW1lICogMTQpICogMC4xNik7XG4gICAgICB0aGlzLnB1bHNlR2Z4LmZpbGxQb2ludHMoXG4gICAgICAgIFtcbiAgICAgICAgICBuZXcgUGhhc2VyLk1hdGguVmVjdG9yMihwb3MueCwgcG9zLnkgLSBwdWxzZVIgKiAxLjI1KSxcbiAgICAgICAgICBuZXcgUGhhc2VyLk1hdGguVmVjdG9yMihwb3MueCArIHB1bHNlUiAqIDEuMTUsIHBvcy55KSxcbiAgICAgICAgICBuZXcgUGhhc2VyLk1hdGguVmVjdG9yMihwb3MueCwgcG9zLnkgKyBwdWxzZVIgKiAxLjI1KSxcbiAgICAgICAgICBuZXcgUGhhc2VyLk1hdGguVmVjdG9yMihwb3MueCAtIHB1bHNlUiAqIDEuMTUsIHBvcy55KSxcbiAgICAgICAgXSxcbiAgICAgICAgdHJ1ZSxcbiAgICAgICk7XG4gICAgfSBlbHNlIGlmIChwLmZhY3RvciA9PT0gJ25ldXJhbCcpIHtcbiAgICAgIC8vIFJvdGF0aW5nIDQtcG9pbnQgc3RhclxuICAgICAgY29uc3QgcHRzOiBQaGFzZXIuTWF0aC5WZWN0b3IyW10gPSBbXTtcbiAgICAgIGNvbnN0IHNwaW4gPSB0aGlzLmFuaW1UaW1lICogNDtcbiAgICAgIGZvciAobGV0IGsgPSAwOyBrIDwgODsgaysrKSB7XG4gICAgICAgIGNvbnN0IGFuZyA9IHNwaW4gKyAoayAqIE1hdGguUEkpIC8gNDtcbiAgICAgICAgY29uc3QgcmFkID0gayAlIDIgPT09IDAgPyByICogMS40NSA6IHIgKiAwLjU1O1xuICAgICAgICBwdHMucHVzaChuZXcgUGhhc2VyLk1hdGguVmVjdG9yMihwb3MueCArIE1hdGguY29zKGFuZykgKiByYWQsIHBvcy55ICsgTWF0aC5zaW4oYW5nKSAqIHJhZCkpO1xuICAgICAgfVxuICAgICAgdGhpcy5wdWxzZUdmeC5maWxsUG9pbnRzKHB0cywgdHJ1ZSk7XG4gICAgfSBlbHNlIGlmIChwLmZhY3RvciA9PT0gJ2Jsb29kJykge1xuICAgICAgLy8gQmljb25jYXZlIHJpbmcgZGlzY1xuICAgICAgdGhpcy5wdWxzZUdmeC5maWxsQ2lyY2xlKHBvcy54LCBwb3MueSwgciAqIDEuMTUpO1xuICAgICAgdGhpcy5wdWxzZUdmeC5maWxsU3R5bGUoMHgwYjE2MzMsIDAuODUpO1xuICAgICAgdGhpcy5wdWxzZUdmeC5maWxsQ2lyY2xlKHBvcy54LCBwb3MueSwgciAqIDAuNDUpO1xuICAgIH0gZWxzZSBpZiAocC5mYWN0b3IgPT09ICd0dW1vcicpIHtcbiAgICAgIC8vIEphZ2dlZCB1bnN0YWJsZSBzcGlrZVxuICAgICAgY29uc3QgcHRzOiBQaGFzZXIuTWF0aC5WZWN0b3IyW10gPSBbXTtcbiAgICAgIGNvbnN0IHNwaW4gPSB0aGlzLmFuaW1UaW1lICogODtcbiAgICAgIGZvciAobGV0IGsgPSAwOyBrIDwgMTA7IGsrKykge1xuICAgICAgICBjb25zdCBhbmcgPSBzcGluICsgKGsgKiBNYXRoLlBJKSAvIDU7XG4gICAgICAgIGNvbnN0IHJhZCA9IGsgJSAyID09PSAwID8gciAqIDEuNDUgOiByICogMC42NTtcbiAgICAgICAgcHRzLnB1c2gobmV3IFBoYXNlci5NYXRoLlZlY3RvcjIocG9zLnggKyBNYXRoLmNvcyhhbmcpICogcmFkLCBwb3MueSArIE1hdGguc2luKGFuZykgKiByYWQpKTtcbiAgICAgIH1cbiAgICAgIHRoaXMucHVsc2VHZnguZmlsbFBvaW50cyhwdHMsIHRydWUpO1xuICAgIH0gZWxzZSB7XG4gICAgICAvLyBQbHVyaXBvdGVudCBsdW1pbm91cyBoZXhhZ29uXG4gICAgICBjb25zdCBwdHM6IFBoYXNlci5NYXRoLlZlY3RvcjJbXSA9IFtdO1xuICAgICAgY29uc3Qgc3BpbiA9IHRoaXMuYW5pbVRpbWUgKiAyLjI7XG4gICAgICBmb3IgKGxldCBrID0gMDsgayA8IDY7IGsrKykge1xuICAgICAgICBjb25zdCBhbmcgPSBzcGluICsgKGsgKiBNYXRoLlBJKSAvIDM7XG4gICAgICAgIHB0cy5wdXNoKG5ldyBQaGFzZXIuTWF0aC5WZWN0b3IyKHBvcy54ICsgTWF0aC5jb3MoYW5nKSAqIHIgKiAxLjE1LCBwb3MueSArIE1hdGguc2luKGFuZykgKiByICogMS4xNSkpO1xuICAgICAgfVxuICAgICAgdGhpcy5wdWxzZUdmeC5maWxsUG9pbnRzKHB0cywgdHJ1ZSk7XG4gICAgfVxuXG4gICAgLy8gQnJpZ2h0IHdoaXRlIGNyeXN0YWxsaW5lIG51Y2xldXMgY29yZVxuICAgIHRoaXMucHVsc2VHZnguZmlsbFN0eWxlKDB4ZmZmZmZmLCAwLjkpO1xuICAgIHRoaXMucHVsc2VHZnguZmlsbENpcmNsZShwb3MueCwgcG9zLnksIHIgKiAwLjM1KTtcbiAgfVxuXG4gIHByaXZhdGUgc3Bhd25CdXJzdCh4OiBudW1iZXIsIHk6IG51bWJlciwgY29sb3I6IG51bWJlciwgY291bnQ6IG51bWJlcik6IHZvaWQge1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgY291bnQ7IGkrKykge1xuICAgICAgY29uc3QgYW5nID0gKE1hdGguUEkgKiAyICogaSkgLyBjb3VudCArIChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDAuNDtcbiAgICAgIGNvbnN0IHNwZCA9IDQ1ICsgTWF0aC5yYW5kb20oKSAqIDk1O1xuICAgICAgdGhpcy5wYXJ0aWNsZXMucHVzaCh7XG4gICAgICAgIHgsXG4gICAgICAgIHksXG4gICAgICAgIHZ4OiBNYXRoLmNvcyhhbmcpICogc3BkLFxuICAgICAgICB2eTogTWF0aC5zaW4oYW5nKSAqIHNwZCxcbiAgICAgICAgcmFkaXVzOiAyLjUgKyBNYXRoLnJhbmRvbSgpICogMyxcbiAgICAgICAgY29sb3IsXG4gICAgICAgIGxpZmU6IDAuNDUgKyBNYXRoLnJhbmRvbSgpICogMC4yNSxcbiAgICAgICAgbWF4TGlmZTogMC43LFxuICAgICAgfSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBzcGF3bkZsb2F0aW5nVGV4dCh4OiBudW1iZXIsIHk6IG51bWJlciwgbWVzc2FnZTogc3RyaW5nLCBjb2xvckNzczogc3RyaW5nKTogdm9pZCB7XG4gICAgY29uc3QgdHh0ID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KHgsIHksIG1lc3NhZ2UsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ0NoYWtyYVBldGNoLCBzYW5zLXNlcmlmJyxcbiAgICAgICAgZm9udFNpemU6ICcxNHB4JyxcbiAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICAgIGNvbG9yOiBjb2xvckNzcyxcbiAgICAgICAgc3Ryb2tlOiAnIzA2MGExOCcsXG4gICAgICAgIHN0cm9rZVRoaWNrbmVzczogNCxcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAuNSwgMC41KVxuICAgICAgLnNldERlcHRoKDkpO1xuXG4gICAgdGhpcy5mbG9hdGluZ1RleHRzLnB1c2goe1xuICAgICAgeCxcbiAgICAgIHksXG4gICAgICB2eTogLTM2LFxuICAgICAgbGlmZTogMC45NSxcbiAgICAgIG1heExpZmU6IDAuOTUsXG4gICAgICB0ZXh0OiB0eHQsXG4gICAgfSk7XG4gIH1cbn1cbiIsICJpbXBvcnQgdHlwZSB7IERpcmVjdGlvbiwgRmFjdG9yVHlwZSwgT3JnYW5UeXBlLCBQaXBlU2hhcGUsIFVwZ3JhZGVEZWYgfSBmcm9tICcuL3R5cGVzJztcblxuZXhwb3J0IGNvbnN0IEdSSURfQ09MUyA9IDc7XG5leHBvcnQgY29uc3QgR1JJRF9ST1dTID0gNTtcblxuZXhwb3J0IGNvbnN0IFNPVVJDRV9QT1MgPSB7IGNvbDogMywgcm93OiAwIH07XG5cbmV4cG9ydCBjb25zdCBDSEFNQkVSX1BPU0lUSU9OUzogUmVjb3JkPE9yZ2FuVHlwZSwgeyBjb2w6IG51bWJlcjsgcm93OiBudW1iZXIgfT4gPSB7XG4gIGNhcmRpYWM6IHsgY29sOiAxLCByb3c6IDQgfSxcbiAgbmV1cmFsOiB7IGNvbDogMywgcm93OiA0IH0sXG4gIGJsb29kOiB7IGNvbDogNSwgcm93OiA0IH0sXG59O1xuXG5leHBvcnQgY29uc3QgRkFDVE9SX09SREVSOiBPcmdhblR5cGVbXSA9IFsnY2FyZGlhYycsICduZXVyYWwnLCAnYmxvb2QnXTtcblxuZXhwb3J0IGNvbnN0IEZBQ1RPUl9DT0xPUlM6IFJlY29yZDxcbiAgRmFjdG9yVHlwZSxcbiAgeyBoZXg6IG51bWJlcjsgY3NzOiBzdHJpbmc7IHNvZnQ6IHN0cmluZzsgbGFiZWw6IHN0cmluZzsgc2hvcnQ6IHN0cmluZyB9XG4+ID0ge1xuICBwbHVyaXBvdGVudDoge1xuICAgIGhleDogMHg3ZGY2ZmYsXG4gICAgY3NzOiAnIzdkZjZmZicsXG4gICAgc29mdDogJ3JnYmEoMTI1LCAyNDYsIDI1NSwgMC4zNSknLFxuICAgIGxhYmVsOiAnUGx1cmlwb3RlbnQnLFxuICAgIHNob3J0OiAnU1RFTScsXG4gIH0sXG4gIGNhcmRpYWM6IHtcbiAgICBoZXg6IDB4ZmY3ZWE4LFxuICAgIGNzczogJyNmZjdlYTgnLFxuICAgIHNvZnQ6ICdyZ2JhKDI1NSwgMTI2LCAxNjgsIDAuMzgpJyxcbiAgICBsYWJlbDogJ0hlYXJ0IE11c2NsZScsXG4gICAgc2hvcnQ6ICdIRUFSVCcsXG4gIH0sXG4gIG5ldXJhbDoge1xuICAgIGhleDogMHhiODhjZmYsXG4gICAgY3NzOiAnI2I4OGNmZicsXG4gICAgc29mdDogJ3JnYmEoMTg0LCAxNDAsIDI1NSwgMC4zOCknLFxuICAgIGxhYmVsOiAnRmlyaW5nIE5ldXJvbicsXG4gICAgc2hvcnQ6ICdORVVST04nLFxuICB9LFxuICBibG9vZDoge1xuICAgIGhleDogMHg1ZWYyYzAsXG4gICAgY3NzOiAnIzVlZjJjMCcsXG4gICAgc29mdDogJ3JnYmEoOTQsIDI0MiwgMTkyLCAwLjM4KScsXG4gICAgbGFiZWw6ICdCbG9vZCBDZWxsJyxcbiAgICBzaG9ydDogJ0JMT09EJyxcbiAgfSxcbiAgdHVtb3I6IHtcbiAgICBoZXg6IDB4ZmYzYjVjLFxuICAgIGNzczogJyNmZjNiNWMnLFxuICAgIHNvZnQ6ICdyZ2JhKDI1NSwgNTksIDkyLCAwLjQ1KScsXG4gICAgbGFiZWw6ICdNdXRhdGVkJyxcbiAgICBzaG9ydDogJ1RVTU9SJyxcbiAgfSxcbn07XG5cbmV4cG9ydCBjb25zdCBIQVpBUkRfTUVUQSA9IHtcbiAgcmFkaWF0aW9uOiB7XG4gICAgbGFiZWw6ICdSYWRpYXRpb24gRmxhcmUnLFxuICAgIGNvbG9yOiAweGZmY2E2MyxcbiAgICBmcmFtZTogMCxcbiAgICBoaW50OiAnTXV0YXRlcyBwdWxzZXMgaW50byBUdW1vciBSaXNrIScsXG4gIH0sXG4gIGVuenltZToge1xuICAgIGxhYmVsOiAnRW56eW1lIExlYWsnLFxuICAgIGNvbG9yOiAweDliZmY2ZSxcbiAgICBmcmFtZTogMSxcbiAgICBoaW50OiAnQmxvY2tzIGNvbmR1aXQgXHUyMDE0IHJlcm91dGUgYXJvdW5kIScsXG4gIH0sXG4gIHRlbXA6IHtcbiAgICBsYWJlbDogJ1RlbXAgU3Bpa2UnLFxuICAgIGNvbG9yOiAweGZmNmI5ZSxcbiAgICBmcmFtZTogMixcbiAgICBoaW50OiAnT3ZlcmhlYXRzIGNvbmR1aXQgJiBzcGVlZHMgcHVsc2VzIScsXG4gIH0sXG59IGFzIGNvbnN0O1xuXG4vLyBCYXNlIG9wZW4gZGlyZWN0aW9ucyBhdCByb3RhdGlvbiAwOiAwPVVwLCAxPVJpZ2h0LCAyPURvd24sIDM9TGVmdFxuZXhwb3J0IGNvbnN0IFBJUEVfQkFTRV9QT1JUUzogUmVjb3JkPFBpcGVTaGFwZSwgRGlyZWN0aW9uW10+ID0ge1xuICBzdHJhaWdodDogWzAsIDJdLCAgICAgICAvLyB2ZXJ0aWNhbCBcdTI1MDJcbiAgZWxib3c6IFswLCAxXSwgICAgICAgICAgLy8gVXAgKyBSaWdodCBcdTI1MTRcbiAgdGVlOiBbMSwgMiwgM10sICAgICAgICAgLy8gUmlnaHQgKyBEb3duICsgTGVmdCBcdTI1MkNcbiAgY3Jvc3M6IFswLCAxLCAyLCAzXSwgICAgLy8gYWxsIDQgXHUyNTNDXG59O1xuXG5leHBvcnQgY29uc3QgVVBHUkFERV9DQVRBTE9HOiBVcGdyYWRlRGVmW10gPSBbXG4gIHtcbiAgICBpZDogJ3JhcGlkVmFsdmVzJyxcbiAgICBuYW1lOiAnUmFwaWQgVmFsdmVzJyxcbiAgICBkZXNjOiAnQ3V0cyBncm93dGgtZmFjdG9yIHZhbHZlIGNvb2xkb3duIGJ5IDMwJSBwZXIgbGV2ZWwgZm9yIGluc3RhbnQgZmF0ZSBzd2l0Y2hpbmcuJyxcbiAgICBiYXNlQ29zdDogMzUsXG4gICAgY29zdFN0ZXA6IDI1LFxuICAgIG1heExldmVsOiAzLFxuICB9LFxuICB7XG4gICAgaWQ6ICdzaGllbGRlZENvbmR1aXRzJyxcbiAgICBuYW1lOiAnU2hpZWxkZWQgQ29uZHVpdHMnLFxuICAgIGRlc2M6ICdSZWR1Y2VzIGhhemFyZCBkdXJhdGlvbiBieSAyNSUgYW5kIGxvd2VycyBsZWFrL211dGF0aW9uIHR1bW9yIHBlbmFsdHkuJyxcbiAgICBiYXNlQ29zdDogNDAsXG4gICAgY29zdFN0ZXA6IDMwLFxuICAgIG1heExldmVsOiAzLFxuICB9LFxuICB7XG4gICAgaWQ6ICdncm93dGhIb3Jtb25lcycsXG4gICAgbmFtZTogJ0dyb3d0aCBIb3Jtb25lcycsXG4gICAgZGVzYzogJysyNSUgdGlzc3VlIGdyb3d0aCBwZXIgbWF0Y2hlZCBwdWxzZSBhbmQgKzIwIE1heCBDaGVtaWNhbCBSZXNlcnZlcy4nLFxuICAgIGJhc2VDb3N0OiA0NSxcbiAgICBjb3N0U3RlcDogMzAsXG4gICAgbWF4TGV2ZWw6IDMsXG4gIH0sXG4gIHtcbiAgICBpZDogJ3R1bW9yU3VwcHJlc3NvcicsXG4gICAgbmFtZTogJ1R1bW9yIFN1cHByZXNzb3InLFxuICAgIGRlc2M6ICdJbW1lZGlhdGUgY2xlYW5zZTogLTMwJSBUdW1vciBSaXNrIGFuZCArMzAgQ2hlbWljYWwgUmVzZXJ2ZXMgcmlnaHQgbm93LicsXG4gICAgYmFzZUNvc3Q6IDMwLFxuICAgIGNvc3RTdGVwOiAxNSxcbiAgICBtYXhMZXZlbDogOTksXG4gICAgaXNDb25zdW1hYmxlOiB0cnVlLFxuICB9LFxuXTtcblxuZXhwb3J0IGludGVyZmFjZSBCYXRjaENvbmZpZyB7XG4gIGJhdGNoOiBudW1iZXI7XG4gIHRhcmdldHM6IFJlY29yZDxPcmdhblR5cGUsIG51bWJlcj47XG4gIGVtaXRJbnRlcnZhbDogbnVtYmVyOyAvLyBzZWNvbmRzIGJldHdlZW4gcHVsc2VzXG4gIHB1bHNlU3BlZWQ6IG51bWJlcjsgICAvLyB0aWxlcyBwZXIgc2Vjb25kXG4gIGhhemFyZEludGVydmFsOiBudW1iZXI7IC8vIHNlY29uZHMgYmV0d2VlbiBoYXphcmRzXG4gIG1heEFjdGl2ZUhhemFyZHM6IG51bWJlcjtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGdldEJhdGNoQ29uZmlnKGJhdGNoOiBudW1iZXIpOiBCYXRjaENvbmZpZyB7XG4gIGNvbnN0IGIgPSBNYXRoLm1heCgxLCBiYXRjaCk7XG4gIGNvbnN0IGJhc2VHb2FsID0gTWF0aC5taW4oOCwgMiArIE1hdGguZmxvb3IoKGIgKyAxKSAvIDIpKTtcbiAgcmV0dXJuIHtcbiAgICBiYXRjaDogYixcbiAgICB0YXJnZXRzOiB7XG4gICAgICBjYXJkaWFjOiBiYXNlR29hbCArIChiICUgMyA9PT0gMSA/IDEgOiAwKSxcbiAgICAgIG5ldXJhbDogYmFzZUdvYWwgKyAoYiAlIDMgPT09IDIgPyAxIDogMCksXG4gICAgICBibG9vZDogYmFzZUdvYWwgKyAoYiA+PSAyICYmIGIgJSAzID09PSAwID8gMSA6IDApLFxuICAgIH0sXG4gICAgZW1pdEludGVydmFsOiBNYXRoLm1heCgxLjQ1LCAyLjc1IC0gKGIgLSAxKSAqIDAuMTgpLFxuICAgIHB1bHNlU3BlZWQ6IE1hdGgubWluKDEuNjUsIDAuOTIgKyAoYiAtIDEpICogMC4wOSksXG4gICAgaGF6YXJkSW50ZXJ2YWw6IE1hdGgubWF4KDUuNSwgMTEuNSAtIChiIC0gMSkgKiAxLjEpLFxuICAgIG1heEFjdGl2ZUhhemFyZHM6IE1hdGgubWluKDMsIDEgKyBNYXRoLmZsb29yKGIgLyAyKSksXG4gIH07XG59XG4iLCAiaW1wb3J0IHtcbiAgQ0hBTUJFUl9QT1NJVElPTlMsXG4gIEdSSURfQ09MUyxcbiAgR1JJRF9ST1dTLFxuICBQSVBFX0JBU0VfUE9SVFMsXG4gIFNPVVJDRV9QT1MsXG59IGZyb20gJy4vY29uc3RhbnRzJztcbmltcG9ydCB0eXBlIHsgRGlyZWN0aW9uLCBPcmdhblR5cGUsIFBpcGVTaGFwZSwgVGlsZURhdGEgfSBmcm9tICcuL3R5cGVzJztcblxuZXhwb3J0IGZ1bmN0aW9uIG9wcG9zaXRlRGlyKGQ6IERpcmVjdGlvbik6IERpcmVjdGlvbiB7XG4gIHJldHVybiAoKGQgKyAyKSAlIDQpIGFzIERpcmVjdGlvbjtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGRpckRlbHRhKGQ6IERpcmVjdGlvbik6IHsgZGM6IG51bWJlcjsgZHI6IG51bWJlciB9IHtcbiAgc3dpdGNoIChkKSB7XG4gICAgY2FzZSAwOlxuICAgICAgcmV0dXJuIHsgZGM6IDAsIGRyOiAtMSB9O1xuICAgIGNhc2UgMTpcbiAgICAgIHJldHVybiB7IGRjOiAxLCBkcjogMCB9O1xuICAgIGNhc2UgMjpcbiAgICAgIHJldHVybiB7IGRjOiAwLCBkcjogMSB9O1xuICAgIGNhc2UgMzpcbiAgICAgIHJldHVybiB7IGRjOiAtMSwgZHI6IDAgfTtcbiAgfVxufVxuXG5leHBvcnQgZnVuY3Rpb24gZ2V0T3BlbkRpcnModGlsZTogVGlsZURhdGEpOiBEaXJlY3Rpb25bXSB7XG4gIGlmICh0aWxlLmtpbmQgPT09ICdlbXB0eScpIHJldHVybiBbXTtcbiAgaWYgKHRpbGUua2luZCA9PT0gJ3NvdXJjZScpIHJldHVybiBbMl07IC8vIGVtaXRzIERvd25cbiAgaWYgKHRpbGUua2luZCA9PT0gJ2NoYW1iZXInKSByZXR1cm4gWzAsIDEsIDNdOyAvLyBhY2NlcHRzIGZyb20gdG9wLCBsZWZ0LCBvciByaWdodFxuICBjb25zdCBiYXNlID0gUElQRV9CQVNFX1BPUlRTW3RpbGUuc2hhcGVdO1xuICBjb25zdCByb3QgPSAoKHRpbGUucm90YXRpb24gJSA0KSArIDQpICUgNDtcbiAgcmV0dXJuIGJhc2UubWFwKChkKSA9PiAoKGQgKyByb3QpICUgNCkgYXMgRGlyZWN0aW9uKTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIHRpbGVIYXNQb3J0KHRpbGU6IFRpbGVEYXRhLCBkaXI6IERpcmVjdGlvbik6IGJvb2xlYW4ge1xuICByZXR1cm4gZ2V0T3BlbkRpcnModGlsZSkuaW5jbHVkZXMoZGlyKTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGlzVGlsZUJsb2NrZWRCeUhhemFyZCh0aWxlOiBUaWxlRGF0YSk6IGJvb2xlYW4ge1xuICByZXR1cm4gQm9vbGVhbihcbiAgICB0aWxlLmhhemFyZCAmJlxuICAgICAgdGlsZS5oYXphcmQud2FybmluZ1RpbWUgPD0gMCAmJlxuICAgICAgdGlsZS5oYXphcmQudHlwZSA9PT0gJ2VuenltZScsXG4gICk7XG59XG5cbi8qKlxuICogR2VuZXJhdGVzIGEgY2xlYW4sIHJlc3BvbnNpdmUgN3g1IGJyYW5jaGluZyBkZXZlbG9wbWVudGFsIHRyZWUgZ3JpZC5cbiAqIFJvdyAwOiBQbHVyaXBvdGVudCBTdGVtIENlbGwgU291cmNlIGF0ICgzLDApLCBzaWRlIGJ5cGFzcyBlbGJvd3Mgb24gKDEsMCktKDUsMCkgb3B0aW9uYWwgZW1wdHkuXG4gKiBSb3cgMTogQ2VudHJhbCBkaXN0cmlidXRpb24gbWFuaWZvbGQgKyAyIEdyb3d0aC1GYWN0b3IgVmFsdmVzIGF0ICgyLDEpICYgKDQsMSkgYW5kIG1haW4gdGVlIGF0ICgzLDEpLlxuICogUm93IDI6IEJyYW5jaGluZyBjb25kdWl0cyArIGNlbnRyYWwgR3Jvd3RoLUZhY3RvciBWYWx2ZSBhdCAoMywyKSwgb3V0ZXIgYWx0ZXJuYXRlIHJvdXRlcyBhdCBjb2xzIDAgJiA2LlxuICogUm93IDM6IEZpbmFsIHJvdXRpbmcgcm93IGxlYWRpbmcgaW50byB0aGUgMyBUYXJnZXQgVGlzc3VlIENoYW1iZXJzIG9uIFJvdyA0LlxuICogUm93IDQ6IENoYW1iZXJzIGF0ICgxLDQpIEhlYXJ0LCAoMyw0KSBOZXVyb24sICg1LDQpIEJsb29kLCB3aXRoIGhlbHBlciBlbGJvd3MgYXQgKDAsNCksICgyLDQpLCAoNCw0KSwgKDYsNCkuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBjcmVhdGVCYXRjaEdyaWQoYmF0Y2g6IG51bWJlcik6IFRpbGVEYXRhW11bXSB7XG4gIGNvbnN0IGdyaWQ6IFRpbGVEYXRhW11bXSA9IFtdO1xuXG4gIGZvciAobGV0IHJvdyA9IDA7IHJvdyA8IEdSSURfUk9XUzsgcm93KyspIHtcbiAgICBjb25zdCByb3dBcnI6IFRpbGVEYXRhW10gPSBbXTtcbiAgICBmb3IgKGxldCBjb2wgPSAwOyBjb2wgPCBHUklEX0NPTFM7IGNvbCsrKSB7XG4gICAgICByb3dBcnIucHVzaCh7XG4gICAgICAgIGNvbCxcbiAgICAgICAgcm93LFxuICAgICAgICBraW5kOiAnZW1wdHknLFxuICAgICAgICBzaGFwZTogJ3N0cmFpZ2h0JyxcbiAgICAgICAgcm90YXRpb246IDAsXG4gICAgICAgIHZpc3VhbEFuZ2xlOiAwLFxuICAgICAgICB2YWx2ZUNvb2xkb3duOiAwLFxuICAgICAgICB2YWx2ZU1heENvb2xkb3duOiAwLjcsXG4gICAgICAgIHRlZVRvZ2dsZTogMCxcbiAgICAgICAgaGF6YXJkOiBudWxsLFxuICAgICAgICBwdWxzZUZsYXNoOiAwLFxuICAgICAgfSk7XG4gICAgfVxuICAgIGdyaWQucHVzaChyb3dBcnIpO1xuICB9XG5cbiAgY29uc3Qgc2V0UGlwZSA9IChjb2w6IG51bWJlciwgcm93OiBudW1iZXIsIHNoYXBlOiBQaXBlU2hhcGUsIHJvdGF0aW9uOiBudW1iZXIpID0+IHtcbiAgICBjb25zdCB0ID0gZ3JpZFtyb3ddW2NvbF07XG4gICAgdC5raW5kID0gJ3BpcGUnO1xuICAgIHQuc2hhcGUgPSBzaGFwZTtcbiAgICB0LnJvdGF0aW9uID0gKChyb3RhdGlvbiAlIDQpICsgNCkgJSA0O1xuICAgIHQudmlzdWFsQW5nbGUgPSB0LnJvdGF0aW9uICogOTA7XG4gIH07XG5cbiAgY29uc3Qgc2V0VmFsdmUgPSAoXG4gICAgY29sOiBudW1iZXIsXG4gICAgcm93OiBudW1iZXIsXG4gICAgc2hhcGU6IFBpcGVTaGFwZSxcbiAgICByb3RhdGlvbjogbnVtYmVyLFxuICAgIGZhY3RvcjogT3JnYW5UeXBlLFxuICApID0+IHtcbiAgICBjb25zdCB0ID0gZ3JpZFtyb3ddW2NvbF07XG4gICAgdC5raW5kID0gJ3ZhbHZlJztcbiAgICB0LnNoYXBlID0gc2hhcGU7XG4gICAgdC5yb3RhdGlvbiA9ICgocm90YXRpb24gJSA0KSArIDQpICUgNDtcbiAgICB0LnZpc3VhbEFuZ2xlID0gdC5yb3RhdGlvbiAqIDkwO1xuICAgIHQuZmFjdG9yID0gZmFjdG9yO1xuICB9O1xuXG4gIC8vIFNvdXJjZVxuICBncmlkW1NPVVJDRV9QT1Mucm93XVtTT1VSQ0VfUE9TLmNvbF0ua2luZCA9ICdzb3VyY2UnO1xuXG4gIC8vIFRhcmdldCBDaGFtYmVyc1xuICAoWydjYXJkaWFjJywgJ25ldXJhbCcsICdibG9vZCddIGFzIE9yZ2FuVHlwZVtdKS5mb3JFYWNoKChvcmdhbikgPT4ge1xuICAgIGNvbnN0IHBvcyA9IENIQU1CRVJfUE9TSVRJT05TW29yZ2FuXTtcbiAgICBjb25zdCB0ID0gZ3JpZFtwb3Mucm93XVtwb3MuY29sXTtcbiAgICB0LmtpbmQgPSAnY2hhbWJlcic7XG4gICAgdC5mYWN0b3IgPSBvcmdhbjtcbiAgfSk7XG5cbiAgLy8gUm93IDE6IFByaW1hcnkgZGV2ZWxvcG1lbnRhbCB0cmVlIHNwbGl0IGZyb20gKDMsMCkgLT4gKDMsMSlcbiAgLy8gKDMsMSkgaXMgYSBULWp1bmN0aW9uIChpbml0aWFsbHkgb3BlbiBVcC9MZWZ0L1JpZ2h0IG9yIFVwL0Rvd24vTGVmdCBkZXBlbmRpbmcgb24gcm90YXRpb24pXG4gIC8vIE9uIEJhdGNoIDEsIHN0YXJ0IHdpdGggYW4gaW1tZWRpYXRlbHkgd29ya2luZyByb3V0ZSBpbnRvIE5ldXJvbiAoY2VudGVyKSBzbyBmaXJzdCBwdWxzZSBzdWNjZWVkcyFcbiAgc2V0UGlwZSgwLCAxLCAnZWxib3cnLCAxKTsgICAgICAgLy8gUmlnaHQgKyBEb3duXG4gIHNldFBpcGUoMSwgMSwgJ3RlZScsIDApOyAgICAgICAgIC8vIFJpZ2h0ICsgRG93biArIExlZnRcbiAgc2V0VmFsdmUoMiwgMSwgJ3N0cmFpZ2h0JywgMSwgJ2NhcmRpYWMnKTsgLy8gSG9yaXpvbnRhbCB2YWx2ZSAoQ2FyZGlhYylcbiAgc2V0UGlwZSgzLCAxLCAnY3Jvc3MnLCAwKTsgICAgICAgLy8gQ2VudHJhbCA0LXdheSBzcGxpdHRlci9qdW5jdGlvblxuICBzZXRWYWx2ZSg0LCAxLCAnc3RyYWlnaHQnLCAxLCAnYmxvb2QnKTsgICAvLyBIb3Jpem9udGFsIHZhbHZlIChCbG9vZClcbiAgc2V0UGlwZSg1LCAxLCAndGVlJywgMCk7ICAgICAgICAgLy8gUmlnaHQgKyBEb3duICsgTGVmdFxuICBzZXRQaXBlKDYsIDEsICdlbGJvdycsIDIpOyAgICAgICAvLyBEb3duICsgTGVmdFxuXG4gIC8vIFJvdyAyOiBNaWQgYnJhbmNoaW5nICsgY2VudHJhbCBOZXVyYWwgdmFsdmUgKyBhbHRlcm5hdGUgaGF6YXJkLWJ5cGFzcyBsYW5lc1xuICBzZXRQaXBlKDAsIDIsICdzdHJhaWdodCcsIDApO1xuICBzZXRQaXBlKDEsIDIsICd0ZWUnLCAzKTsgICAgICAgICAvLyBVcCArIFJpZ2h0ICsgRG93blxuICBzZXRQaXBlKDIsIDIsICdlbGJvdycsIDIpOyAgICAgICAvLyBEb3duICsgTGVmdCAocm90YXRhYmxlKVxuICBzZXRWYWx2ZSgzLCAyLCAnc3RyYWlnaHQnLCAwLCAnbmV1cmFsJyk7IC8vIFZlcnRpY2FsIHZhbHZlIChOZXVyYWwpXG4gIHNldFBpcGUoNCwgMiwgJ2VsYm93JywgMSk7ICAgICAgIC8vIFJpZ2h0ICsgRG93biAocm90YXRhYmxlKVxuICBzZXRQaXBlKDUsIDIsICd0ZWUnLCAxKTsgICAgICAgICAvLyBVcCArIERvd24gKyBMZWZ0XG4gIHNldFBpcGUoNiwgMiwgJ3N0cmFpZ2h0JywgMCk7XG5cbiAgLy8gUm93IDM6IExvd2VyIGRlbGl2ZXJ5IG1hbmlmb2xkIGludG8gY2hhbWJlcnNcbiAgc2V0UGlwZSgwLCAzLCAnZWxib3cnLCAwKTsgICAgICAgLy8gVXAgKyBSaWdodFxuICBzZXRQaXBlKDEsIDMsICd0ZWUnLCAwKTsgICAgICAgICAvLyBSaWdodCArIERvd24gKyBMZWZ0IChmZWVkcyBIZWFydCBhdCAxLDQpXG4gIHNldFBpcGUoMiwgMywgJ3RlZScsIDIpOyAgICAgICAgIC8vIFVwICsgTGVmdCArIFJpZ2h0IChjb25uZWN0cyBpbm5lciBieXBhc3MgbGFuZSEpXG4gIHNldFBpcGUoMywgMywgJ2Nyb3NzJywgMCk7ICAgICAgIC8vIEZlZWRzIE5ldXJvbiBhdCAzLDQgKyBzaWRlIG1hbmlmb2xkc1xuICBzZXRQaXBlKDQsIDMsICd0ZWUnLCAyKTsgICAgICAgICAvLyBVcCArIExlZnQgKyBSaWdodCAoY29ubmVjdHMgaW5uZXIgYnlwYXNzIGxhbmUhKVxuICBzZXRQaXBlKDUsIDMsICd0ZWUnLCAwKTsgICAgICAgICAvLyBSaWdodCArIERvd24gKyBMZWZ0IChmZWVkcyBCbG9vZCBhdCA1LDQpXG4gIHNldFBpcGUoNiwgMywgJ2VsYm93JywgMyk7ICAgICAgIC8vIFVwICsgTGVmdFxuXG4gIC8vIENlbnRyYWwgZGlzdHJpYnV0b3IgYXQgKDMsMSkgc3RhcnRzIGFzIGEgVC1qdW5jdGlvbiBvcGVuIFVwLCBSaWdodCwgRG93biAocm90YXRpb24gMylcbiAgc2V0UGlwZSgzLCAxLCAndGVlJywgMyk7XG5cbiAgLy8gU2xpZ2h0IGRldGVybWluaXN0aWMgbGF5b3V0IHNwaWNlIG9uIGhpZ2hlciBiYXRjaGVzIChleHRyYSBlbGJvd3MgLyB0ZWVzIHJvdGF0ZWQgZGlmZmVyZW50bHkpXG4gIGlmIChiYXRjaCA+PSAyKSB7XG4gICAgY29uc3Qgc2NyYW1ibGVDb29yZHM6IEFycmF5PFtudW1iZXIsIG51bWJlcl0+ID0gW1xuICAgICAgWzIsIDJdLFxuICAgICAgWzQsIDJdLFxuICAgICAgWzIsIDNdLFxuICAgICAgWzQsIDNdLFxuICAgICAgWzEsIDJdLFxuICAgICAgWzUsIDJdLFxuICAgIF07XG4gICAgc2NyYW1ibGVDb29yZHMuZm9yRWFjaCgoW2MsIHJdLCBpZHgpID0+IHtcbiAgICAgIGNvbnN0IHRpbGUgPSBncmlkW3JdW2NdO1xuICAgICAgaWYgKHRpbGUua2luZCA9PT0gJ3BpcGUnKSB7XG4gICAgICAgIHRpbGUucm90YXRpb24gPSAodGlsZS5yb3RhdGlvbiArICgoYmF0Y2ggKyBpZHgpICUgMykpICUgNDtcbiAgICAgICAgdGlsZS52aXN1YWxBbmdsZSA9IHRpbGUucm90YXRpb24gKiA5MDtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIHJldHVybiBncmlkO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gaXNWYWxpZENvb3JkKGNvbDogbnVtYmVyLCByb3c6IG51bWJlcik6IGJvb2xlYW4ge1xuICByZXR1cm4gY29sID49IDAgJiYgY29sIDwgR1JJRF9DT0xTICYmIHJvdyA+PSAwICYmIHJvdyA8IEdSSURfUk9XUztcbn1cbiIsICJpbXBvcnQgeyBVUEdSQURFX0NBVEFMT0cgfSBmcm9tICcuL2NvbnN0YW50cyc7XG5pbXBvcnQgdHlwZSB7IEdhbWVTdGF0ZVNuYXBzaG90LCBVcGdyYWRlTGV2ZWxzIH0gZnJvbSAnLi90eXBlcyc7XG5cbmV4cG9ydCBpbnRlcmZhY2UgVUlIYW5kbGVycyB7XG4gIG9uU3RhcnQ6ICgpID0+IHZvaWQ7XG4gIG9uUmV0cnk6ICgpID0+IHZvaWQ7XG4gIG9uTmV4dEJhdGNoOiAoKSA9PiB2b2lkO1xuICBvbkJ1eVVwZ3JhZGU6IChpZDoga2V5b2YgVXBncmFkZUxldmVscykgPT4gdm9pZDtcbiAgb25Ub2dnbGVQYXVzZTogKCkgPT4gdm9pZDtcbiAgb25Ub2dnbGVNdXRlOiAoKSA9PiBib29sZWFuO1xuICBvblRvZ2dsZVNwZWVkOiAoKSA9PiB2b2lkO1xufVxuXG5leHBvcnQgY2xhc3MgTGFiVUkge1xuICBwcml2YXRlIGh1ZFRvcCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtdG9wJykhO1xuICBwcml2YXRlIGh1ZEJvdHRvbSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtYm90dG9tJykhO1xuICBwcml2YXRlIGh1ZEJhdGNoID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1iYXRjaCcpITtcbiAgcHJpdmF0ZSBodWRTY29yZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtc2NvcmUnKSE7XG4gIHByaXZhdGUgaHVkQ3JlZGl0cyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtY3JlZGl0cycpITtcbiAgcHJpdmF0ZSBodWRSZXNlcnZlc1R4dCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtcmVzZXJ2ZXMtdHh0JykhO1xuICBwcml2YXRlIGh1ZFJlc2VydmVzQmFyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1yZXNlcnZlcy1iYXInKSE7XG4gIHByaXZhdGUgaHVkVHVtb3JUeHQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXR1bW9yLXR4dCcpITtcbiAgcHJpdmF0ZSBodWRUdW1vckJhciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtdHVtb3ItYmFyJykhO1xuXG4gIHByaXZhdGUgYnRuU3BlZWQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXNwZWVkJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuUGF1c2UgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXBhdXNlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuTXV0ZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tbXV0ZScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIHByaXZhdGUgbW9kYWxUaXRsZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdtb2RhbC10aXRsZScpITtcbiAgcHJpdmF0ZSBidG5TdGFydCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tc3RhcnQnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSB0aXRsZUJlc3QgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndGl0bGUtYmVzdCcpITtcblxuICBwcml2YXRlIG1vZGFsU2hvcCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdtb2RhbC1zaG9wJykhO1xuICBwcml2YXRlIHNob3BUaXRsZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzaG9wLXRpdGxlJykhO1xuICBwcml2YXRlIHNob3BDcmVkaXRzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3Nob3AtY3JlZGl0cycpITtcbiAgcHJpdmF0ZSBzaG9wVHVtb3IgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc2hvcC10dW1vcicpITtcbiAgcHJpdmF0ZSBzaG9wUmVzZXJ2ZXMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc2hvcC1yZXNlcnZlcycpITtcbiAgcHJpdmF0ZSB1cGdyYWRlTGlzdCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd1cGdyYWRlLWxpc3QnKSE7XG4gIHByaXZhdGUgYnRuTmV4dEJhdGNoID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1uZXh0LWJhdGNoJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBtb2RhbEdhbWVPdmVyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21vZGFsLWdhbWVvdmVyJykhO1xuICBwcml2YXRlIGdhbWVvdmVyVGl0bGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZ2FtZW92ZXItdGl0bGUnKSE7XG4gIHByaXZhdGUgZ2FtZW92ZXJSZWFzb24gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZ2FtZW92ZXItcmVhc29uJykhO1xuICBwcml2YXRlIGdvU2NvcmUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZ28tc2NvcmUnKSE7XG4gIHByaXZhdGUgZ29PcmdhbnMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZ28tb3JnYW5zJykhO1xuICBwcml2YXRlIGdvQmVzdCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdnby1iZXN0JykhO1xuICBwcml2YXRlIGJ0blJldHJ5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1yZXRyeScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIHByaXZhdGUgdG9hc3RFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0b2FzdC1iYW5uZXInKSE7XG4gIHByaXZhdGUgdG9hc3RUaW1lcjogbnVtYmVyIHwgbnVsbCA9IG51bGw7XG5cbiAgcHJpdmF0ZSBoYW5kbGVyczogVUlIYW5kbGVycztcbiAgcHJpdmF0ZSBsYXN0U2NyZWVuID0gJyc7XG4gIHByaXZhdGUgbGFzdFNob3BTaWduYXR1cmUgPSAnJztcblxuICBjb25zdHJ1Y3RvcihoYW5kbGVyczogVUlIYW5kbGVycykge1xuICAgIHRoaXMuaGFuZGxlcnMgPSBoYW5kbGVycztcbiAgICB0aGlzLmFwcGx5RGV2aWNlQ29weSgpO1xuXG4gICAgdGhpcy5idG5TdGFydC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIGlmICghdGhpcy5idG5TdGFydC5kaXNhYmxlZCkge1xuICAgICAgICB0aGlzLmhhbmRsZXJzLm9uU3RhcnQoKTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIHRoaXMuYnRuUmV0cnkuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmhhbmRsZXJzLm9uUmV0cnkoKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuTmV4dEJhdGNoLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5oYW5kbGVycy5vbk5leHRCYXRjaCgpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5QYXVzZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuaGFuZGxlcnMub25Ub2dnbGVQYXVzZSgpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5TcGVlZC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuaGFuZGxlcnMub25Ub2dnbGVTcGVlZCgpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5NdXRlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgY29uc3QgbXV0ZWQgPSB0aGlzLmhhbmRsZXJzLm9uVG9nZ2xlTXV0ZSgpO1xuICAgICAgdGhpcy51cGRhdGVNdXRlQnV0dG9uKG11dGVkKTtcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgYXBwbHlEZXZpY2VDb3B5KCk6IHZvaWQge1xuICAgIGNvbnN0IGlzQ29hcnNlID0gd2luZG93Lm1hdGNoTWVkaWE/LignKHBvaW50ZXI6IGNvYXJzZSknKS5tYXRjaGVzID8/IGZhbHNlO1xuICAgIGNvbnN0IGhpbnQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY29udHJvbC1oaW50Jyk7XG4gICAgY29uc3QgdGl0bGVQaXBlcyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0aXRsZS1oaW50LXBpcGVzJyk7XG4gICAgY29uc3QgdGl0bGVWYWx2ZXMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndGl0bGUtaGludC12YWx2ZXMnKTtcbiAgICBpZiAoaXNDb2Fyc2UpIHtcbiAgICAgIGlmIChoaW50KSBoaW50LnRleHRDb250ZW50ID0gJ1RhcCBwaXBlcyB0byByb3RhdGUgXHUyMDIyIFRhcCB2YWx2ZXMgdG8gc3dpdGNoIEdyb3d0aCBGYWN0b3InO1xuICAgICAgaWYgKHRpdGxlUGlwZXMpIHRpdGxlUGlwZXMudGV4dENvbnRlbnQgPSAnVGFwIHBpcGVzIHRvIHJvdGF0ZSA5MFx1MDBCMCBhbmQgb3BlbiBicmFuY2hpbmcgY29uZHVpdHMuJztcbiAgICAgIGlmICh0aXRsZVZhbHZlcykgdGl0bGVWYWx2ZXMudGV4dENvbnRlbnQgPSAnVGFwIHZhbHZlcyB0byBjeWNsZSBDYXJkaWFjLCBOZXVyYWwsIG9yIEJsb29kIGZhY3RvcnMuJztcbiAgICB9XG4gIH1cblxuICBzZXRSZWFkeShoaWdoU2NvcmU6IG51bWJlciwgYmVzdEJhdGNoOiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLmJ0blN0YXJ0LmRpc2FibGVkID0gZmFsc2U7XG4gICAgdGhpcy5idG5TdGFydC50ZXh0Q29udGVudCA9ICdTdGFydCBMYWInO1xuICAgIGlmIChoaWdoU2NvcmUgPiAwKSB7XG4gICAgICB0aGlzLnRpdGxlQmVzdC50ZXh0Q29udGVudCA9IGBCZXN0IFNjb3JlOiAke2hpZ2hTY29yZS50b0xvY2FsZVN0cmluZygpfSBcdTIwMjIgSGlnaGVzdCBCYXRjaDogJHtiZXN0QmF0Y2h9YDtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy50aXRsZUJlc3QudGV4dENvbnRlbnQgPSAnQ2xpY2sgb3IgdGFwIFN0YXJ0IExhYiB0byBiZWdpbiBkaWZmZXJlbnRpYXRpb24nO1xuICAgIH1cbiAgfVxuXG4gIHVwZGF0ZU11dGVCdXR0b24obXV0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLmJ0bk11dGUudGV4dENvbnRlbnQgPSBtdXRlZCA/ICdNdXRlZCcgOiAnU0ZYIE9uJztcbiAgfVxuXG4gIHNob3dUb2FzdChtZXNzYWdlOiBzdHJpbmcsIHRvbmU6ICdpbmZvJyB8ICd3YXJuJyB8ICdnb29kJyA9ICdpbmZvJyk6IHZvaWQge1xuICAgIHRoaXMudG9hc3RFbC50ZXh0Q29udGVudCA9IG1lc3NhZ2U7XG4gICAgdGhpcy50b2FzdEVsLmNsYXNzTGlzdC5yZW1vdmUoJ3dhcm4nLCAnZ29vZCcsICdzaG93Jyk7XG4gICAgaWYgKHRvbmUgPT09ICd3YXJuJykgdGhpcy50b2FzdEVsLmNsYXNzTGlzdC5hZGQoJ3dhcm4nKTtcbiAgICBpZiAodG9uZSA9PT0gJ2dvb2QnKSB0aGlzLnRvYXN0RWwuY2xhc3NMaXN0LmFkZCgnZ29vZCcpO1xuICAgIC8vIEZvcmNlIHJlZmxvdyBmb3IgcmUtdHJpZ2dlclxuICAgIHZvaWQgdGhpcy50b2FzdEVsLm9mZnNldFdpZHRoO1xuICAgIHRoaXMudG9hc3RFbC5jbGFzc0xpc3QuYWRkKCdzaG93Jyk7XG5cbiAgICBpZiAodGhpcy50b2FzdFRpbWVyICE9PSBudWxsKSB7XG4gICAgICB3aW5kb3cuY2xlYXJUaW1lb3V0KHRoaXMudG9hc3RUaW1lcik7XG4gICAgfVxuICAgIHRoaXMudG9hc3RUaW1lciA9IHdpbmRvdy5zZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgIHRoaXMudG9hc3RFbC5jbGFzc0xpc3QucmVtb3ZlKCdzaG93Jyk7XG4gICAgfSwgMjQwMCk7XG4gIH1cblxuICBzeW5jKHN0YXRlOiBHYW1lU3RhdGVTbmFwc2hvdCk6IHZvaWQge1xuICAgIGNvbnN0IHNob3dIdWQgPSBzdGF0ZS5zY3JlZW4gPT09ICdwbGF5aW5nJyB8fCBzdGF0ZS5zY3JlZW4gPT09ICdzaG9wJztcbiAgICB0aGlzLmh1ZFRvcC5jbGFzc0xpc3QudG9nZ2xlKCd2aXNpYmxlJywgc2hvd0h1ZCk7XG4gICAgdGhpcy5odWRCb3R0b20uY2xhc3NMaXN0LnRvZ2dsZSgndmlzaWJsZScsIHN0YXRlLnNjcmVlbiA9PT0gJ3BsYXlpbmcnKTtcblxuICAgIHRoaXMuaHVkQmF0Y2gudGV4dENvbnRlbnQgPSBgJHtzdGF0ZS5iYXRjaH1gO1xuICAgIHRoaXMuaHVkU2NvcmUudGV4dENvbnRlbnQgPSBgJHtNYXRoLmZsb29yKHN0YXRlLnNjb3JlKS50b0xvY2FsZVN0cmluZygpfWA7XG4gICAgdGhpcy5odWRDcmVkaXRzLnRleHRDb250ZW50ID0gYCR7c3RhdGUuY3JlZGl0c31gO1xuXG4gICAgY29uc3QgcmVzVmFsID0gTWF0aC5tYXgoMCwgTWF0aC5yb3VuZChzdGF0ZS5yZXNlcnZlcykpO1xuICAgIGNvbnN0IHJlc01heCA9IE1hdGgubWF4KDEsIE1hdGgucm91bmQoc3RhdGUubWF4UmVzZXJ2ZXMpKTtcbiAgICBjb25zdCByZXNQY3QgPSBNYXRoLm1heCgwLCBNYXRoLm1pbigxMDAsIChyZXNWYWwgLyByZXNNYXgpICogMTAwKSk7XG4gICAgdGhpcy5odWRSZXNlcnZlc1R4dC50ZXh0Q29udGVudCA9IGAke3Jlc1ZhbH0gLyAke3Jlc01heH1gO1xuICAgIHRoaXMuaHVkUmVzZXJ2ZXNCYXIuc3R5bGUud2lkdGggPSBgJHtyZXNQY3R9JWA7XG5cbiAgICBjb25zdCB0dW1vclBjdCA9IE1hdGgubWF4KDAsIE1hdGgubWluKDEwMCwgTWF0aC5yb3VuZChzdGF0ZS50dW1vclJpc2spKSk7XG4gICAgdGhpcy5odWRUdW1vclR4dC50ZXh0Q29udGVudCA9IGAke3R1bW9yUGN0fSVgO1xuICAgIHRoaXMuaHVkVHVtb3JCYXIuc3R5bGUud2lkdGggPSBgJHt0dW1vclBjdH0lYDtcblxuICAgIHRoaXMuYnRuUGF1c2UudGV4dENvbnRlbnQgPSBzdGF0ZS5wYXVzZWQgPyAnUmVzdW1lJyA6ICdQYXVzZSc7XG4gICAgdGhpcy5idG5TcGVlZC50ZXh0Q29udGVudCA9IHN0YXRlLmZhc3RNb2RlID8gJzEuNngnIDogJzF4JztcblxuICAgIC8vIE1vZGFsIHZpc2liaWxpdHlcbiAgICBpZiAoc3RhdGUuc2NyZWVuICE9PSB0aGlzLmxhc3RTY3JlZW4pIHtcbiAgICAgIHRoaXMubGFzdFNjcmVlbiA9IHN0YXRlLnNjcmVlbjtcbiAgICAgIHRoaXMubW9kYWxUaXRsZS5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCBzdGF0ZS5zY3JlZW4gIT09ICd0aXRsZScpO1xuICAgICAgdGhpcy5tb2RhbFNob3AuY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgc3RhdGUuc2NyZWVuICE9PSAnc2hvcCcpO1xuICAgICAgdGhpcy5tb2RhbEdhbWVPdmVyLmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsIHN0YXRlLnNjcmVlbiAhPT0gJ2dhbWVvdmVyJyk7XG5cbiAgICAgIGlmIChzdGF0ZS5zY3JlZW4gPT09ICd0aXRsZScgJiYgc3RhdGUuaGlnaFNjb3JlID4gMCkge1xuICAgICAgICB0aGlzLnRpdGxlQmVzdC50ZXh0Q29udGVudCA9IGBCZXN0IFNjb3JlOiAke3N0YXRlLmhpZ2hTY29yZS50b0xvY2FsZVN0cmluZygpfWA7XG4gICAgICB9XG5cbiAgICAgIGlmIChzdGF0ZS5zY3JlZW4gPT09ICdnYW1lb3ZlcicpIHtcbiAgICAgICAgY29uc3QgaXNSZXNlcnZlcyA9IHN0YXRlLnJlc2VydmVzIDw9IDA7XG4gICAgICAgIHRoaXMuZ2FtZW92ZXJUaXRsZS50ZXh0Q29udGVudCA9IGlzUmVzZXJ2ZXNcbiAgICAgICAgICA/ICdDaGVtaWNhbCBSZXNlcnZlcyBEZXBsZXRlZCdcbiAgICAgICAgICA6ICdVbmNvbnRyb2xsZWQgVHVtb3IgR3Jvd3RoJztcbiAgICAgICAgdGhpcy5nYW1lb3ZlclJlYXNvbi50ZXh0Q29udGVudCA9XG4gICAgICAgICAgc3RhdGUuZ2FtZU92ZXJSZWFzb24gfHxcbiAgICAgICAgICAnQ2VsbHVsYXIgaW5zdGFiaWxpdHkgZXhjZWVkZWQgc2FmZSB0aHJlc2hvbGRzLiBSZWNhbGlicmF0ZSBhbmQgdHJ5IGFnYWluLic7XG4gICAgICAgIHRoaXMuZ29TY29yZS50ZXh0Q29udGVudCA9IGAke01hdGguZmxvb3Ioc3RhdGUuc2NvcmUpLnRvTG9jYWxlU3RyaW5nKCl9YDtcbiAgICAgICAgdGhpcy5nb09yZ2Fucy50ZXh0Q29udGVudCA9IGAke3N0YXRlLm9yZ2Fuc0NvbXBsZXRlZFRvdGFsfWA7XG4gICAgICAgIHRoaXMuZ29CZXN0LnRleHRDb250ZW50ID0gYCR7TWF0aC5mbG9vcihzdGF0ZS5oaWdoU2NvcmUpLnRvTG9jYWxlU3RyaW5nKCl9YDtcbiAgICAgIH1cbiAgICB9XG5cbiAgICBpZiAoc3RhdGUuc2NyZWVuID09PSAnc2hvcCcpIHtcbiAgICAgIGNvbnN0IHNpZyA9IGAke3N0YXRlLmJhdGNofXwke3N0YXRlLmNyZWRpdHN9fCR7TWF0aC5yb3VuZChzdGF0ZS50dW1vclJpc2spfXwke01hdGgucm91bmQoc3RhdGUucmVzZXJ2ZXMpfXwke0pTT04uc3RyaW5naWZ5KHN0YXRlLnVwZ3JhZGVzKX1gO1xuICAgICAgaWYgKHNpZyAhPT0gdGhpcy5sYXN0U2hvcFNpZ25hdHVyZSkge1xuICAgICAgICB0aGlzLmxhc3RTaG9wU2lnbmF0dXJlID0gc2lnO1xuICAgICAgICB0aGlzLnJlbmRlclNob3Aoc3RhdGUpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyU2hvcChzdGF0ZTogR2FtZVN0YXRlU25hcHNob3QpOiB2b2lkIHtcbiAgICB0aGlzLnNob3BUaXRsZS50ZXh0Q29udGVudCA9IGBCYXRjaCAke3N0YXRlLmJhdGNofSBDb21wbGV0ZWA7XG4gICAgdGhpcy5zaG9wQ3JlZGl0cy50ZXh0Q29udGVudCA9IGAke3N0YXRlLmNyZWRpdHN9YDtcbiAgICB0aGlzLnNob3BUdW1vci50ZXh0Q29udGVudCA9IGAke01hdGgucm91bmQoc3RhdGUudHVtb3JSaXNrKX0lYDtcbiAgICB0aGlzLnNob3BSZXNlcnZlcy50ZXh0Q29udGVudCA9IGAke01hdGgucm91bmQoc3RhdGUucmVzZXJ2ZXMpfSAvICR7TWF0aC5yb3VuZChzdGF0ZS5tYXhSZXNlcnZlcyl9YDtcbiAgICB0aGlzLmJ0bk5leHRCYXRjaC50ZXh0Q29udGVudCA9IGBTdGFydCBCYXRjaCAke3N0YXRlLmJhdGNoICsgMX1gO1xuXG4gICAgdGhpcy51cGdyYWRlTGlzdC5pbm5lckhUTUwgPSAnJztcbiAgICBmb3IgKGNvbnN0IGRlZiBvZiBVUEdSQURFX0NBVEFMT0cpIHtcbiAgICAgIGNvbnN0IGx2bCA9IHN0YXRlLnVwZ3JhZGVzW2RlZi5pZF07XG4gICAgICBjb25zdCBjb3N0ID0gZGVmLmJhc2VDb3N0ICsgbHZsICogZGVmLmNvc3RTdGVwO1xuICAgICAgY29uc3QgaXNNYXggPSAhZGVmLmlzQ29uc3VtYWJsZSAmJiBsdmwgPj0gZGVmLm1heExldmVsO1xuICAgICAgY29uc3QgY2FuQWZmb3JkID0gc3RhdGUuY3JlZGl0cyA+PSBjb3N0ICYmICFpc01heDtcblxuICAgICAgY29uc3QgY2FyZCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgICAgY2FyZC5jbGFzc05hbWUgPSAndXBncmFkZS1jYXJkJztcbiAgICAgIGNhcmQuaW5uZXJIVE1MID0gYFxuICAgICAgICA8ZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJ1cGdyYWRlLXRvcFwiPlxuICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJ1cGdyYWRlLW5hbWVcIj4ke2RlZi5uYW1lfTwvc3Bhbj5cbiAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwidXBncmFkZS1sdmxcIj4ke2RlZi5pc0NvbnN1bWFibGUgPyAnQ29uc3VtYWJsZScgOiBgTHYgJHtsdmx9LyR7ZGVmLm1heExldmVsfWB9PC9zcGFuPlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJ1cGdyYWRlLWRlc2NcIj4ke2RlZi5kZXNjfTwvZGl2PlxuICAgICAgICA8L2Rpdj5cbiAgICAgIGA7XG5cbiAgICAgIGNvbnN0IGJ0biA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2J1dHRvbicpO1xuICAgICAgYnRuLmNsYXNzTmFtZSA9ICdidXktYnRuJztcbiAgICAgIGJ0bi5kaXNhYmxlZCA9ICFjYW5BZmZvcmQ7XG4gICAgICBidG4udGV4dENvbnRlbnQgPSBpc01heCA/ICdNQVhFRCcgOiBgQnV5ICgke2Nvc3R9IENyZWRpdHMpYDtcbiAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgdGhpcy5oYW5kbGVycy5vbkJ1eVVwZ3JhZGUoZGVmLmlkKTtcbiAgICAgIH0pO1xuXG4gICAgICBjYXJkLmFwcGVuZENoaWxkKGJ0bik7XG4gICAgICB0aGlzLnVwZ3JhZGVMaXN0LmFwcGVuZENoaWxkKGNhcmQpO1xuICAgIH1cbiAgfVxufVxuIl0sCiAgIm1hcHBpbmdzIjogIjs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7QUFBQTtBQUFBO0FBQUEsYUFBTyxVQUFVLFdBQVc7QUFBQTtBQUFBOzs7QUNBNUIsTUFBQUEsaUJBQW1COzs7QUM0RG5CLE1BQU0sMEJBQTBCO0FBR2hDLE1BQU0sbUJBQW1CLG9CQUFJLFFBQTJCO0FBRXhELFdBQVMsZ0JBQThDO0FBQ3JELFdBQVEsV0FBK0M7QUFBQSxFQUN6RDtBQUVBLFdBQVMsZ0JBQ1AsU0FDQSxJQUNZO0FBQ1osUUFBSSxpQkFBaUIsSUFBSSxPQUFPLEdBQUc7QUFDakMsYUFBTyxRQUFRLE9BQU8sSUFBSSxNQUFNLHdCQUF3QixDQUFDO0FBQUEsSUFDM0Q7QUFDQSxXQUFPLElBQUksUUFBVyxDQUFDLFNBQVMsV0FBVztBQUN6QyxVQUFJLFVBQVU7QUFDZCxZQUFNLFFBQVEsV0FBVyxNQUFNO0FBQzdCLFlBQUksUUFBUztBQUNiLGtCQUFVO0FBQ1YseUJBQWlCLElBQUksT0FBTztBQUM1QixnQkFBUTtBQUFBLFVBQ047QUFBQSxRQUNGO0FBQ0EsZUFBTyxJQUFJLE1BQU0sd0JBQXdCLENBQUM7QUFBQSxNQUM1QyxHQUFHLHVCQUF1QjtBQUUxQixjQUFRLFFBQVEsRUFDYixLQUFLLEVBQUUsRUFDUDtBQUFBLFFBQ0MsQ0FBQyxVQUFVO0FBQ1QsdUJBQWEsS0FBSztBQUNsQixjQUFJLENBQUMsU0FBUztBQUNaLHNCQUFVO0FBQ1Ysb0JBQVEsS0FBSztBQUFBLFVBQ2Y7QUFBQSxRQUNGO0FBQUEsUUFDQSxDQUFDLFFBQVE7QUFDUCx1QkFBYSxLQUFLO0FBQ2xCLGNBQUksQ0FBQyxTQUFTO0FBQ1osc0JBQVU7QUFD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QUFBQSxNQUNIO0FBQUEsSUFDRixDQUFDO0FBR0QsVUFBTSxTQUFxQjtBQUFBLE1BQ3pCLElBQUksUUFBUTtBQUNWLGVBQU8sTUFBTSxZQUFZO0FBQUEsTUFDM0I7QUFBQSxNQUNBLElBQUksU0FBaUI7QUFDbkIsY0FBTSxJQUFJLE9BQU87QUFBQSxNQUNuQjtBQUFBLE1BQ0EsUUFBUTtBQUNOLGNBQU0sVUFBVSxJQUFJO0FBQUEsTUFDdEI7QUFBQSxNQUNBLFNBQVM7QUFDUCxjQUFNLFVBQVUsS0FBSztBQUFBLE1BQ3ZCO0FBQUEsTUFDQSxjQUFjO0FBQ1osY0FBTSxZQUFZO0FBQUEsTUFDcEI7QUFBQSxNQUNBLFdBQVcsS0FBYSxLQUFhO0FBQ25DLGNBQU0sYUFBYSxLQUFLLEdBQUc7QUFBQSxNQUM3QjtBQUFBLE1BQ0EsV0FBVyxJQUF5QjtBQUNsQyxlQUFPLE1BQU0sV0FBVyxFQUFFO0FBQUEsTUFDNUI7QUFBQSxNQUNBLFlBQVk7QUFDVixjQUFNLFVBQVU7QUFBQSxNQUNsQjtBQUFBLElBQ0Y7QUFFQSxXQUFPLE9BQU87QUFBQSxFQUNoQjtBQUVBLE9BQUssVUFBVTsiLAogICJuYW1lcyI6IFsiaW1wb3J0X3BoYXNlciIsICJQaGFzZXIiLCAiUGhhc2VyIl0KfQo=
