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

  // ../tmp/pf-build-phaser-shim-ZYwWiM/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-ZYwWiM/phaser-global-shim.cjs"(exports, module) {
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
    pulse_down: "assets/audio/pulse_down.wav",
    pulse_up: "assets/audio/pulse_up.wav",
    deliver: "assets/audio/deliver.wav",
    clamp_on: "assets/audio/clamp_on.wav",
    clamp_off: "assets/audio/clamp_off.wav",
    rhythm_perfect: "assets/audio/rhythm_perfect.wav",
    rhythm_miss: "assets/audio/rhythm_miss.wav",
    event_alert: "assets/audio/event_alert.wav",
    stress_spike: "assets/audio/stress_spike.wav",
    warning_tick: "assets/audio/warning_tick.wav",
    ui_click: "assets/audio/ui_click.wav"
  };
  var LabAudio = class {
    manager;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.manager = createAudio({
        bgmVolume: 0.34,
        sfxVolume: 0.65,
        muteStorageKey: "endocrine_equilibrium_muted",
        defaultSfxMinGapMs: 45
      });
    }
    async preload() {
      if (this.loaded) return;
      this.loaded = true;
      try {
        await this.manager.load(TRACKS);
      } catch {
      }
    }
    unlockAndStartBgm() {
      this.manager.unlock();
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.manager.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 600 });
      }
    }
    isMuted() {
      return this.manager.isMuted();
    }
    toggleMute() {
      this.manager.unlock();
      this.manager.toggleMute();
      if (!this.manager.isMuted() && !this.bgmStarted) {
        this.bgmStarted = true;
        this.manager.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 400 });
      }
      return this.manager.isMuted();
    }
    playPulse(direction) {
      this.manager.playSfx(direction < 0 ? "pulse_down" : "pulse_up", {
        volume: 0.65,
        jitter: 0.06,
        minGapMs: 45
      });
    }
    playDeliver() {
      this.manager.playSfx("deliver", { volume: 0.45, jitter: 0.08, minGapMs: 55 });
    }
    playClamp(active) {
      this.manager.playSfx(active ? "clamp_on" : "clamp_off", {
        volume: 0.72,
        jitter: 0.04,
        minGapMs: 50
      });
    }
    playRhythm(perfect) {
      this.manager.playSfx(perfect ? "rhythm_perfect" : "rhythm_miss", {
        volume: perfect ? 0.75 : 0.5,
        rate: perfect ? 1 : 0.96,
        minGapMs: 70
      });
    }
    playEventAlert(isStress) {
      this.manager.playSfx(isStress ? "stress_spike" : "event_alert", {
        volume: isStress ? 0.82 : 0.68,
        minGapMs: 120
      });
    }
    playWarningTick() {
      this.manager.playSfx("warning_tick", { volume: 0.45, minGapMs: 650 });
    }
    playClick() {
      this.manager.playSfx("ui_click", { volume: 0.55, minGapMs: 40 });
    }
    dispose() {
      this.manager.dispose();
    }
  };

  // src/scenes/BoardScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());

  // src/config.ts
  var PALETTE = {
    creamBg: 16447214,
    cardFill: 16776439,
    cardBorder: 14012356,
    ink: 2897991,
    inkHex: "#2c3847",
    inkSoftHex: "#5c6b7d",
    safeMint: 6474922,
    safeMintLight: 14415082,
    cautionAmber: 16041082,
    cautionAmberLight: 16708316,
    dangerCoral: 15301490,
    dangerCoralLight: 16572894,
    vesselBg: 15657183,
    vesselStroke: 13156274,
    clampBrass: 14264411,
    clampActive: 15107182,
    rhythmLavender: 10193888,
    rhythmMint: 6080933,
    adrenalineRed: 15228764
  };
  var SAFE_MIN = 35;
  var SAFE_MAX = 65;
  var DANGER_MIN = 20;
  var DANGER_MAX = 80;
  var LOOP_DEFS = [
    {
      id: "glucose",
      index: 0,
      title: "Blood Glucose",
      unit: "mg/dL",
      minDisplay: 40,
      maxDisplay: 180,
      glandTexture: "gland_pancreas",
      accentHex: 15703915,
      accentCss: "#ef9f6b",
      softBgHex: 16774636,
      downHormone: {
        name: "Insulin",
        shortName: "INSULIN",
        colorHex: 6014398,
        keyHint: "Q"
      },
      upHormone: {
        name: "Glucagon",
        shortName: "GLUCAGON",
        colorHex: 15900771,
        keyHint: "A"
      },
      clampKeyHint: "1"
    },
    {
      id: "calcium",
      index: 1,
      title: "Blood Calcium",
      unit: "mg/dL",
      minDisplay: 7,
      maxDisplay: 12,
      glandTexture: "gland_parathyroid",
      accentHex: 10193888,
      accentCss: "#9b8be0",
      softBgHex: 16184318,
      downHormone: {
        name: "Calcitonin",
        shortName: "CALCITONIN",
        colorHex: 10456035,
        keyHint: "W"
      },
      upHormone: {
        name: "Parathyroid PTH",
        shortName: "PTH",
        colorHex: 7052520,
        keyHint: "S"
      },
      clampKeyHint: "2"
    },
    {
      id: "metabolism",
      index: 2,
      title: "Metabolic Rate",
      unit: "% BMR",
      minDisplay: 60,
      maxDisplay: 140,
      glandTexture: "gland_thyroid",
      accentHex: 6080419,
      accentCss: "#5cc7a3",
      softBgHex: 15858678,
      downHormone: {
        name: "Inhibit / Rest",
        shortName: "REST",
        colorHex: 6404766,
        keyHint: "E"
      },
      upHormone: {
        name: "Thyroid T3/T4",
        shortName: "T3 / T4",
        colorHex: 15433599,
        keyHint: "D"
      },
      clampKeyHint: "3"
    }
  ];
  var EVENT_META = {
    post_feast: {
      type: "post_feast",
      title: "POST-FEAST SUGAR SURGE",
      subtitle: "Glucose rising fast \u2014 send Insulin & watch Metabolic domino!",
      duration: 7.5,
      accentHex: 15703915,
      accentCss: "#e0844a"
    },
    marathon_drain: {
      type: "marathon_drain",
      title: "MARATHON DRAIN",
      subtitle: "Glucose dropping & Metabolism climbing \u2014 Glucagon + Rest!",
      duration: 8,
      accentHex: 6528230,
      accentCss: "#4a83cf"
    },
    calcium_dip: {
      type: "calcium_dip",
      title: "CALCIUM DIP",
      subtitle: "Blood Calcium falling \u2014 pulse PTH & clamp to prevent overshoot!",
      duration: 7,
      accentHex: 10193888,
      accentCss: "#7c6ac7"
    },
    adrenaline_spike: {
      type: "adrenaline_spike",
      title: "ADRENALINE STRESS SPIKE!",
      subtitle: "Surge now \u2014 prepare for sudden Energy Crash! Clamp & Sync!",
      duration: 9,
      accentHex: 15230304,
      accentCss: "#d44b46"
    }
  };
  var SIM_CONFIG = {
    shiftDurationSeconds: 28,
    pulseCooldownSeconds: 0.28,
    capsuleTravelSpeed: 1.08,
    // ~0.92s travel time for crisp slow-mail feel
    capsuleDirectImpact: 7.5,
    capsuleVelocityImpulse: 10.5,
    clampSlowFactor: 0.36,
    // slows capsules to 36% speed when pinched
    clampVelocityDamp: 4.8,
    clampDrainRate: 0.28,
    // ~3.5s full clamp duration
    clampRechargeRate: 0.24,
    clampLockoutSeconds: 2,
    baseBeatPeriod: 1.48,
    adrenalineBeatPeriod: 1.08,
    rhythmPerfectWindow: 0.14,
    rhythmGoodWindow: 0.24,
    stabilityRecoveryRate: 2.4,
    stabilityCautionDrain: 1.6,
    stabilityDangerDrain: 7.2,
    naturalDamping: 1.35
  };

  // src/scenes/BoardScene.ts
  function cubicBezier(p0, p1, p2, p3, t) {
    const u = 1 - t;
    const tt = t * t;
    const uu = u * u;
    const uuu = uu * u;
    const ttt = tt * t;
    return {
      x: uuu * p0.x + 3 * uu * t * p1.x + 3 * u * tt * p2.x + ttt * p3.x,
      y: uuu * p0.y + 3 * uu * t * p1.y + 3 * u * tt * p2.y + ttt * p3.y
    };
  }
  function cubicBezierTangent(p0, p1, p2, p3, t) {
    const u = 1 - t;
    return {
      x: 3 * u * u * (p1.x - p0.x) + 6 * u * t * (p2.x - p1.x) + 3 * t * t * (p3.x - p2.x),
      y: 3 * u * u * (p1.y - p0.y) + 6 * u * t * (p2.y - p1.y) + 3 * t * t * (p3.y - p2.y)
    };
  }
  var BoardScene = class extends import_phaser.default.Scene {
    sim;
    audio;
    onReady;
    onGameOverUI;
    onRecordUpdate;
    isCoarsePointer = false;
    layout;
    bgImage;
    boardGfx;
    fxGfx;
    loopRefs = [];
    capsuleSprites = /* @__PURE__ */ new Map();
    floatingNotes = [];
    // Top HUD text refs
    stabilityTitleText;
    stabilityValText;
    eventTitleText;
    eventSubText;
    scoreText;
    shiftText;
    muteText;
    muteZone;
    // Rhythm HUD refs
    rhythmLabelText;
    rhythmStreakText;
    rhythmFeedbackText;
    rhythmZone;
    screenShakeTimer = 0;
    rhythmPulseScale = 1;
    prevGamepadButtons = [];
    resizeHandler;
    keyHandlers = [];
    constructor() {
      super({ key: "BoardScene" });
    }
    preload() {
      this.load.image("lab_board", "assets/backgrounds/lab_board.png");
      this.load.image("gland_pancreas", "assets/sprites/gland_pancreas.png");
      this.load.image("gland_parathyroid", "assets/sprites/gland_parathyroid.png");
      this.load.image("gland_thyroid", "assets/sprites/gland_thyroid.png");
      this.load.image("clamp_valve", "assets/sprites/clamp_valve.png");
      this.load.image("capsule_letter", "assets/sprites/capsule_letter.png");
    }
    create() {
      this.isCoarsePointer = typeof window !== "undefined" && window.matchMedia?.("(pointer: coarse)").matches;
      this.capsuleSprites.clear();
      this.floatingNotes = [];
      this.loopRefs = [];
      this.screenShakeTimer = 0;
      this.rhythmPulseScale = 1;
      this.prevGamepadButtons = [];
      this.bgImage = this.add.image(0, 0, "lab_board").setOrigin(0.5, 0.5).setDepth(0);
      this.boardGfx = this.add.graphics().setDepth(2);
      this.fxGfx = this.add.graphics().setDepth(12);
      for (let i = 0; i < LOOP_DEFS.length; i++) {
        const def = LOOP_DEFS[i];
        const glandSprite = this.add.image(0, 0, def.glandTexture).setOrigin(0.5, 0.5).setDepth(6);
        const titleText = this.add.text(0, 0, def.title, {
          fontFamily: "VarelaRound, sans-serif",
          fontSize: "18px",
          color: PALETTE.inkHex,
          fontStyle: "bold"
        }).setOrigin(0, 0.5).setDepth(7);
        const valueText = this.add.text(0, 0, "100 mg/dL", {
          fontFamily: "SpaceMono, monospace",
          fontSize: "15px",
          color: PALETTE.inkHex
        }).setOrigin(1, 0.5).setDepth(7);
        const clampSprite = this.add.image(0, 0, "clamp_valve").setOrigin(0.5, 0.5).setDepth(9);
        const clampLabel = this.add.text(0, 0, "CLAMP", {
          fontFamily: "SpaceMono, monospace",
          fontSize: "11px",
          color: PALETTE.inkHex
        }).setOrigin(0.5, 0.5).setDepth(10);
        const clampZone = this.add.zone(0, 0, 64, 64).setInteractive({ useHandCursor: true }).setDepth(15);
        clampZone.on("pointerdown", () => {
          this.audio.unlockAndStartBgm();
          this.handleClampClick(i);
        });
        const downZone = this.add.zone(0, 0, 120, 54).setInteractive({ useHandCursor: true }).setDepth(15);
        downZone.on("pointerdown", () => {
          this.audio.unlockAndStartBgm();
          this.handlePulseClick(i, -1);
        });
        const upZone = this.add.zone(0, 0, 120, 54).setInteractive({ useHandCursor: true }).setDepth(15);
        upZone.on("pointerdown", () => {
          this.audio.unlockAndStartBgm();
          this.handlePulseClick(i, 1);
        });
        const downLabel = this.add.text(0, 0, `\u25BC ${def.downHormone.shortName}`, {
          fontFamily: "SpaceMono, monospace",
          fontSize: "13px",
          color: "#ffffff"
        }).setOrigin(0.5, 0.5).setDepth(11);
        const upLabel = this.add.text(0, 0, `\u25B2 ${def.upHormone.shortName}`, {
          fontFamily: "SpaceMono, monospace",
          fontSize: "13px",
          color: "#ffffff"
        }).setOrigin(0.5, 0.5).setDepth(11);
        const downSubLabel = this.add.text(0, 0, this.isCoarsePointer ? "LOWER" : `[${def.downHormone.keyHint}] LOWER`, {
          fontFamily: "VarelaRound, sans-serif",
          fontSize: "11px",
          color: "#ffffff"
        }).setOrigin(0.5, 0.5).setAlpha(0.92).setDepth(11);
        const upSubLabel = this.add.text(0, 0, this.isCoarsePointer ? "RAISE" : `[${def.upHormone.keyHint}] RAISE`, {
          fontFamily: "VarelaRound, sans-serif",
          fontSize: "11px",
          color: "#ffffff"
        }).setOrigin(0.5, 0.5).setAlpha(0.92).setDepth(11);
        this.loopRefs.push({
          glandSprite,
          titleText,
          valueText,
          clampSprite,
          clampLabel,
          clampZone,
          downZone,
          upZone,
          downLabel,
          upLabel,
          downSubLabel,
          upSubLabel,
          downPressAnim: 0,
          upPressAnim: 0,
          clampPressAnim: 0
        });
      }
      this.stabilityTitleText = this.add.text(0, 0, "HOMEOSTASIS", {
        fontFamily: "SpaceMono, monospace",
        fontSize: "11px",
        color: PALETTE.inkSoftHex
      }).setOrigin(0, 0.5).setDepth(14);
      this.stabilityValText = this.add.text(0, 0, "100%", {
        fontFamily: "SpaceMono, monospace",
        fontSize: "13px",
        color: PALETTE.inkHex
      }).setOrigin(1, 0.5).setDepth(14);
      this.eventTitleText = this.add.text(0, 0, "HOMEOSTASIS STEADY", {
        fontFamily: "SpaceMono, monospace",
        fontSize: "13px",
        color: PALETTE.inkHex
      }).setOrigin(0.5, 0.5).setDepth(14);
      this.eventSubText = this.add.text(0, 0, "Keep all 3 metrics inside the green rails", {
        fontFamily: "VarelaRound, sans-serif",
        fontSize: "12px",
        color: PALETTE.inkSoftHex
      }).setOrigin(0.5, 0.5).setDepth(14);
      this.scoreText = this.add.text(0, 0, "0", {
        fontFamily: "SpaceMono, monospace",
        fontSize: "17px",
        color: PALETTE.inkHex
      }).setOrigin(1, 0.5).setDepth(14);
      this.shiftText = this.add.text(0, 0, "SHIFT 1", {
        fontFamily: "SpaceMono, monospace",
        fontSize: "11px",
        color: "#2c775f"
      }).setOrigin(1, 0.5).setDepth(14);
      this.muteText = this.add.text(0, 0, this.audio.isMuted() ? "MUTE" : "SFX", {
        fontFamily: "SpaceMono, monospace",
        fontSize: "11px",
        color: PALETTE.inkHex
      }).setOrigin(0.5, 0.5).setDepth(14);
      this.muteZone = this.add.zone(0, 0, 48, 48).setInteractive({ useHandCursor: true }).setDepth(16);
      this.muteZone.on("pointerdown", () => {
        const muted = this.audio.toggleMute();
        this.muteText.setText(muted ? "MUTE" : "SFX");
        if (!muted) this.audio.playClick();
      });
      this.rhythmLabelText = this.add.text(0, 0, this.isCoarsePointer ? "TAP ON BEAT" : "SYNC BEAT [SPACE]", {
        fontFamily: "SpaceMono, monospace",
        fontSize: "12px",
        color: PALETTE.inkHex
      }).setOrigin(0.5, 0.5).setDepth(14);
      this.rhythmStreakText = this.add.text(0, 0, "STREAK x0", {
        fontFamily: "SpaceMono, monospace",
        fontSize: "11px",
        color: "#6757b8"
      }).setOrigin(0.5, 0.5).setDepth(14);
      this.rhythmFeedbackText = this.add.text(0, 0, "", {
        fontFamily: "SpaceMono, monospace",
        fontSize: "13px",
        color: "#238262"
      }).setOrigin(0.5, 0.5).setDepth(15);
      this.rhythmZone = this.add.zone(0, 0, 220, 64).setInteractive({ useHandCursor: true }).setDepth(16);
      this.rhythmZone.on("pointerdown", () => {
        this.audio.unlockAndStartBgm();
        this.handleRhythmTap();
      });
      this.sim.setCallbacks({
        onPulseSent: (loopIdx, dir) => {
          this.audio.playPulse(dir);
          const ref = this.loopRefs[loopIdx];
          if (ref) {
            if (dir < 0) ref.downPressAnim = 1;
            else ref.upPressAnim = 1;
          }
        },
        onCapsuleDelivered: (loopIdx, capsule) => {
          this.audio.playDeliver();
          const lay = this.layout?.loops[loopIdx];
          if (lay && !capsule.isDisturbance) {
            const sign = capsule.direction < 0 ? "\u25BC" : "\u25B2";
            this.spawnFloatingNote(
              lay.gaugeX + lay.gaugeW * 0.5,
              lay.gaugeY - 8,
              sign,
              capsule.colorHex
            );
          }
        },
        onClampToggle: (loopIdx, active) => {
          this.audio.playClamp(active);
          const ref = this.loopRefs[loopIdx];
          if (ref) ref.clampPressAnim = 1;
          const lay = this.layout?.loops[loopIdx];
          if (lay) {
            this.spawnFloatingNote(
              lay.clampX,
              lay.clampY - 22,
              active ? "PINCHED!" : "RELEASED",
              active ? PALETTE.clampActive : PALETTE.safeMint
            );
          }
        },
        onRhythmTap: (quality, streak) => {
          this.audio.playRhythm(quality === "perfect" || quality === "good");
          this.rhythmPulseScale = quality === "miss" ? 0.92 : 1.22;
          if (this.layout) {
            const msg = quality === "perfect" ? `PERFECT! +5% (x${streak})` : quality === "good" ? `SYNC! +2% (x${streak})` : "OFF BEAT";
            const col = quality === "perfect" ? PALETTE.safeMint : quality === "good" ? PALETTE.rhythmLavender : PALETTE.dangerCoral;
            this.spawnFloatingNote(
              this.layout.rhythmCenter.x,
              this.layout.rhythmCenter.y - 26,
              msg,
              col
            );
          }
        },
        onEventStart: (evt) => {
          const isStress = evt.type === "adrenaline_spike";
          this.audio.playEventAlert(isStress);
          if (isStress) this.screenShakeTimer = 0.45;
        },
        onEventPhaseChange: () => {
          this.audio.playEventAlert(true);
          this.screenShakeTimer = 0.55;
        },
        onShiftUp: (shift) => {
          this.audio.playEventAlert(false);
          this.onRecordUpdate?.(this.sim.bestScore, this.sim.bestShift);
          if (this.layout) {
            this.spawnFloatingNote(
              this.layout.w * 0.5,
              this.layout.topBarH + 24,
              `SHIFT ${shift} STARTED!`,
              PALETTE.safeMint
            );
          }
        },
        onDangerWarning: () => {
          this.audio.playWarningTick();
        },
        onGameOver: (cause) => {
          this.onRecordUpdate?.(this.sim.bestScore, this.sim.bestShift);
          this.onGameOverUI?.(cause);
        }
      });
      this.bindKeys();
      this.applyLayout(this.scale.width, this.scale.height);
      this.resizeHandler = (gameSize) => {
        this.applyLayout(gameSize.width, gameSize.height);
      };
      this.scale.on("resize", this.resizeHandler);
      this.events.once("shutdown", () => {
        if (this.resizeHandler) {
          this.scale.off("resize", this.resizeHandler);
        }
        if (this.input.keyboard) {
          for (const h of this.keyHandlers) {
            this.input.keyboard.off(h.event, h.fn);
          }
        }
        this.keyHandlers = [];
        for (const sp of this.capsuleSprites.values()) sp.destroy();
        this.capsuleSprites.clear();
      });
      this.onReady?.();
    }
    bindKeys() {
      const kb = this.input.keyboard;
      if (!kb) return;
      const addKey = (event, fn) => {
        this.keyHandlers.push({ event, fn });
        kb.on(event, fn);
      };
      addKey("keydown-Q", () => this.handlePulseClick(0, -1));
      addKey("keydown-A", () => this.handlePulseClick(0, 1));
      addKey("keydown-W", () => this.handlePulseClick(1, -1));
      addKey("keydown-S", () => this.handlePulseClick(1, 1));
      addKey("keydown-E", () => this.handlePulseClick(2, -1));
      addKey("keydown-D", () => this.handlePulseClick(2, 1));
      addKey("keydown-ONE", () => this.handleClampClick(0));
      addKey("keydown-TWO", () => this.handleClampClick(1));
      addKey("keydown-THREE", () => this.handleClampClick(2));
      addKey("keydown-SPACE", () => this.handleRhythmTap());
      addKey("keydown-M", () => {
        const muted = this.audio.toggleMute();
        this.muteText.setText(muted ? "MUTE" : "SFX");
      });
    }
    handlePulseClick(loopIndex, dir) {
      if (this.sim.screen !== "playing") return;
      this.sim.emitPulse(loopIndex, dir);
    }
    handleClampClick(loopIndex) {
      if (this.sim.screen !== "playing") return;
      this.sim.toggleClamp(loopIndex);
    }
    handleRhythmTap() {
      if (this.sim.screen !== "playing") return "none";
      return this.sim.tapRhythm();
    }
    spawnFloatingNote(x, y, label, colorHex) {
      const css = "#" + colorHex.toString(16).padStart(6, "0");
      const txt = this.add.text(x, y, label, {
        fontFamily: "SpaceMono, monospace",
        fontSize: this.layout?.compact ? "12px" : "14px",
        color: css,
        stroke: "#fffcf7",
        strokeThickness: 4
      }).setOrigin(0.5, 0.5).setDepth(18);
      this.floatingNotes.push({ text: txt, vy: -34, life: 0.75, maxLife: 0.75 });
    }
    computeLayout(w, h) {
      const compact = h < 500 || w < 720;
      const padX = Math.max(12, Math.min(24, w * 0.02));
      const padTop = compact ? 8 : 14;
      const topBarH = compact ? 48 : 66;
      const bottomBarH = compact ? 58 : 88;
      const gap = compact ? 10 : 18;
      const safeLeft = this.isCoarsePointer ? Math.max(padX, 54) : padX;
      const muteSize = 44;
      const muteCenter = { x: w - padX - muteSize * 0.5, y: padTop + topBarH * 0.5 };
      const usableTopW = w - safeLeft - padX - muteSize - 10;
      const stabW = Math.max(115, Math.min(240, usableTopW * 0.28));
      const scoreW = Math.max(90, Math.min(165, usableTopW * 0.2));
      const eventW = Math.max(160, usableTopW - stabW - scoreW - 20);
      const stabilityRect = {
        x: safeLeft,
        y: padTop,
        w: stabW,
        h: topBarH
      };
      const eventRect = {
        x: stabilityRect.x + stabilityRect.w + 10,
        y: padTop,
        w: eventW,
        h: topBarH
      };
      const scoreRect = {
        x: eventRect.x + eventRect.w + 10,
        y: padTop,
        w: scoreW,
        h: topBarH
      };
      const boardTop = padTop + topBarH + (compact ? 8 : 14);
      const boardBottom = h - bottomBarH - (compact ? 6 : 12);
      const boardH = Math.max(180, boardBottom - boardTop);
      const colW = (w - padX * 2 - gap * 2) / 3;
      const loops = [];
      for (let i = 0; i < 3; i++) {
        const cx = padX + i * (colW + gap);
        const cy = boardTop;
        const innerPad = compact ? 8 : 14;
        const headerY = cy + (compact ? 18 : 26);
        const fulcrumY = cy + (compact ? 40 : 58);
        const gaugeX = cx + innerPad;
        const gaugeW = Math.max(80, colW - innerPad * 2);
        const gaugeH = compact ? 16 : 22;
        const gaugeY = cy + (compact ? 54 : 78);
        const btnH = Math.max(44, compact ? 44 : 54);
        const btnGap = compact ? 6 : 10;
        const btnW = Math.max(48, (colW - innerPad * 2 - btnGap) / 2);
        const btnY = cy + boardH - innerPad - btnH * 0.5;
        const downBtnX = cx + innerPad + btnW * 0.5;
        const upBtnX = cx + colW - innerPad - btnW * 0.5;
        const vesselTopY = gaugeY + gaugeH + (compact ? 4 : 8);
        const vesselBotY = btnY - btnH * 0.5 - (compact ? 4 : 8);
        const clampX = cx + colW * 0.5;
        const clampY = vesselTopY + (vesselBotY - vesselTopY) * 0.52;
        const clampRadius = compact ? 22 : 28;
        const waistOffset = Math.min(18, colW * 0.065);
        const leftVesselPts = [
          { x: downBtnX, y: vesselBotY },
          { x: downBtnX, y: clampY + 26 },
          { x: clampX - waistOffset, y: clampY - 4 },
          { x: gaugeX + gaugeW * 0.28, y: vesselTopY }
        ];
        const rightVesselPts = [
          { x: upBtnX, y: vesselBotY },
          { x: upBtnX, y: clampY + 26 },
          { x: clampX + waistOffset, y: clampY - 4 },
          { x: gaugeX + gaugeW * 0.72, y: vesselTopY }
        ];
        const centerVesselPts = [
          { x: clampX, y: vesselBotY + 4 },
          { x: clampX, y: clampY + 18 },
          { x: clampX, y: clampY - 18 },
          { x: clampX, y: vesselTopY }
        ];
        loops.push({
          x: cx,
          y: cy,
          w: colW,
          h: boardH,
          headerY,
          fulcrumY,
          gaugeX,
          gaugeY,
          gaugeW,
          gaugeH,
          clampX,
          clampY,
          clampRadius,
          btnY,
          btnW,
          btnH,
          downBtnX,
          upBtnX,
          leftVesselPts,
          rightVesselPts,
          centerVesselPts
        });
      }
      const rhythmRadius = compact ? 17 : 22;
      const rhythmHitW = Math.min(390, Math.max(270, w - padX * 2));
      const rhythmHitH = Math.max(46, bottomBarH - (compact ? 8 : 16));
      const rhythmHitX = w * 0.5 - rhythmHitW * 0.5;
      const rhythmCenter = {
        x: rhythmHitX + rhythmRadius + (compact ? 20 : 28),
        y: h - bottomBarH * 0.5 - (compact ? 2 : 4)
      };
      const rhythmHitRect = {
        x: rhythmHitX,
        y: rhythmCenter.y - rhythmHitH * 0.5,
        w: rhythmHitW,
        h: rhythmHitH
      };
      return {
        w,
        h,
        compact,
        topBarH,
        bottomBarH,
        stabilityRect,
        eventRect,
        scoreRect,
        muteCenter,
        rhythmCenter,
        rhythmRadius,
        rhythmHitRect,
        loops
      };
    }
    applyLayout(w, h) {
      this.layout = this.computeLayout(w, h);
      const lay = this.layout;
      const bgTex = this.textures.get("lab_board").getSourceImage();
      const bgW = bgTex?.width || 2048;
      const bgH = bgTex?.height || 1024;
      const coverScale = Math.max(w / bgW, h / bgH);
      this.bgImage.setPosition(w * 0.5, h * 0.5).setScale(coverScale);
      const sr = lay.stabilityRect;
      this.stabilityTitleText.setPosition(sr.x + 10, sr.y + (lay.compact ? 13 : 18)).setFontSize(lay.compact ? "10px" : "11px");
      this.stabilityValText.setPosition(sr.x + sr.w - 10, sr.y + (lay.compact ? 13 : 18)).setFontSize(lay.compact ? "11px" : "13px");
      const er = lay.eventRect;
      this.eventTitleText.setPosition(er.x + er.w * 0.5, er.y + (lay.compact ? 15 : 22)).setFontSize(lay.compact ? "11px" : "14px");
      this.eventSubText.setPosition(er.x + er.w * 0.5, er.y + (lay.compact ? 32 : 44)).setFontSize(lay.compact ? "10px" : "12px").setWordWrapWidth(er.w - 16);
      const scr = lay.scoreRect;
      this.shiftText.setPosition(scr.x + scr.w - 10, scr.y + (lay.compact ? 13 : 19)).setFontSize(lay.compact ? "10px" : "11px");
      this.scoreText.setPosition(scr.x + scr.w - 10, scr.y + (lay.compact ? 32 : 43)).setFontSize(lay.compact ? "14px" : "18px");
      this.muteText.setPosition(lay.muteCenter.x, lay.muteCenter.y);
      this.muteZone.setPosition(lay.muteCenter.x, lay.muteCenter.y).setSize(46, 46);
      for (let i = 0; i < 3; i++) {
        const ll = lay.loops[i];
        const ref = this.loopRefs[i];
        const def = LOOP_DEFS[i];
        const iconSize = lay.compact ? 28 : 40;
        ref.glandSprite.setPosition(ll.x + (lay.compact ? 22 : 32), ll.headerY).setScale(iconSize / 256);
        const titleX = ll.x + (lay.compact ? 40 : 58);
        ref.titleText.setPosition(titleX, ll.headerY).setFontSize(lay.compact ? "13px" : "17px").setText(lay.compact && ll.w < 210 ? def.title.replace("Blood ", "").replace(" Rate", "") : def.title);
        ref.valueText.setPosition(ll.x + ll.w - (lay.compact ? 10 : 14), ll.headerY).setFontSize(lay.compact ? "11px" : "14px");
        const clampScale = ll.clampRadius * 1.55 / 256;
        ref.clampSprite.setPosition(ll.clampX, ll.clampY).setScale(clampScale);
        ref.clampLabel.setPosition(ll.clampX, ll.clampY + ll.clampRadius + (lay.compact ? 8 : 11)).setFontSize(lay.compact ? "9px" : "11px");
        ref.clampZone.setPosition(ll.clampX, ll.clampY).setSize(Math.max(52, ll.clampRadius * 2.2), Math.max(52, ll.clampRadius * 2.2));
        ref.downZone.setPosition(ll.downBtnX, ll.btnY).setSize(ll.btnW, ll.btnH);
        ref.upZone.setPosition(ll.upBtnX, ll.btnY).setSize(ll.btnW, ll.btnH);
        const btnFont = lay.compact ? "11px" : "13px";
        const subFont = lay.compact ? "9px" : "11px";
        const yOff = lay.compact ? 7 : 9;
        ref.downLabel.setPosition(ll.downBtnX, ll.btnY - yOff).setFontSize(btnFont);
        ref.downSubLabel.setPosition(ll.downBtnX, ll.btnY + yOff + 2).setFontSize(subFont);
        ref.upLabel.setPosition(ll.upBtnX, ll.btnY - yOff).setFontSize(btnFont);
        ref.upSubLabel.setPosition(ll.upBtnX, ll.btnY + yOff + 2).setFontSize(subFont);
      }
      const rhr = lay.rhythmHitRect;
      this.rhythmZone.setPosition(rhr.x + rhr.w * 0.5, rhr.y + rhr.h * 0.5).setSize(rhr.w, rhr.h);
      const textStartX = lay.rhythmCenter.x + lay.rhythmRadius + (lay.compact ? 18 : 24);
      this.rhythmLabelText.setOrigin(0, 0.5).setPosition(textStartX, lay.rhythmCenter.y - (lay.compact ? 8 : 10)).setFontSize(lay.compact ? "11px" : "13px");
      this.rhythmStreakText.setOrigin(0, 0.5).setPosition(textStartX, lay.rhythmCenter.y + (lay.compact ? 9 : 11)).setFontSize(lay.compact ? "10px" : "11px");
      this.rhythmFeedbackText.setPosition(lay.w * 0.5, rhr.y - 12).setFontSize(lay.compact ? "11px" : "13px");
    }
    update(_time, deltaMs) {
      const dt = Math.min(deltaMs / 1e3, 0.05);
      this.sim.step(dt);
      this.pollGamepad();
      if (this.screenShakeTimer > 0) {
        this.screenShakeTimer = Math.max(0, this.screenShakeTimer - dt);
      }
      this.rhythmPulseScale += (1 - this.rhythmPulseScale) * Math.min(1, dt * 10);
      for (const ref of this.loopRefs) {
        ref.downPressAnim = Math.max(0, ref.downPressAnim - dt * 5);
        ref.upPressAnim = Math.max(0, ref.upPressAnim - dt * 5);
        ref.clampPressAnim = Math.max(0, ref.clampPressAnim - dt * 5);
      }
      for (let i = this.floatingNotes.length - 1; i >= 0; i--) {
        const fn = this.floatingNotes[i];
        fn.life -= dt;
        fn.text.y += fn.vy * dt;
        fn.text.setAlpha(Math.max(0, fn.life / fn.maxLife));
        if (fn.life <= 0) {
          fn.text.destroy();
          this.floatingNotes.splice(i, 1);
        }
      }
      this.renderBoard();
      this.syncCapsuleSprites();
    }
    pollGamepad() {
      if (this.sim.screen !== "playing" || !navigator.getGamepads) return;
      const pads = navigator.getGamepads();
      const pad = pads?.[0];
      if (!pad) return;
      const pressed = (idx) => Boolean(pad.buttons[idx]?.pressed);
      const justPressed = (idx) => pressed(idx) && !this.prevGamepadButtons[idx];
      if (justPressed(0)) this.handleRhythmTap();
      if (justPressed(4)) this.handlePulseClick(0, -1);
      if (justPressed(5)) this.handlePulseClick(0, 1);
      if (justPressed(14)) this.handlePulseClick(1, -1);
      if (justPressed(15)) this.handlePulseClick(1, 1);
      if (justPressed(12)) this.handlePulseClick(2, 1);
      if (justPressed(13)) this.handlePulseClick(2, -1);
      if (justPressed(1)) this.handleClampClick(0);
      if (justPressed(2)) this.handleClampClick(1);
      if (justPressed(3)) this.handleClampClick(2);
      this.prevGamepadButtons = pad.buttons.map((b) => b.pressed);
    }
    renderBoard() {
      const g = this.boardGfx;
      const fx = this.fxGfx;
      g.clear();
      fx.clear();
      const lay = this.layout;
      const shakeX = this.screenShakeTimer > 0 ? Math.sin(this.sim.elapsed * 55) * 4 * this.screenShakeTimer : 0;
      this.drawTopHud(g);
      this.drawDominoArcs(fx);
      for (let i = 0; i < 3; i++) {
        this.drawLoopCard(g, fx, i, shakeX);
      }
      this.drawRhythmWidget(g, fx);
    }
    drawTopHud(g) {
      const lay = this.layout;
      const sr = lay.stabilityRect;
      g.fillStyle(PALETTE.cardFill, 0.94);
      g.fillRoundedRect(sr.x, sr.y, sr.w, sr.h, 14);
      g.lineStyle(1.8, PALETTE.cardBorder, 0.85);
      g.strokeRoundedRect(sr.x, sr.y, sr.w, sr.h, 14);
      const barX = sr.x + 10;
      const barY = sr.y + sr.h - (lay.compact ? 17 : 22);
      const barW = sr.w - 20;
      const barH = lay.compact ? 10 : 12;
      const stabRatio = Math.max(0, Math.min(1, this.sim.stability / 100));
      const stabColor = this.sim.stability > 55 ? PALETTE.safeMint : this.sim.stability > 28 ? PALETTE.cautionAmber : PALETTE.dangerCoral;
      g.fillStyle(15262424, 1);
      g.fillRoundedRect(barX, barY, barW, barH, barH * 0.5);
      if (stabRatio > 0.01) {
        g.fillStyle(stabColor, 1);
        g.fillRoundedRect(barX, barY, Math.max(barH, barW * stabRatio), barH, barH * 0.5);
      }
      this.stabilityValText.setText(`${Math.round(this.sim.stability)}%`);
      const er = lay.eventRect;
      const evt = this.sim.activeEvent;
      const evtBg = evt ? evt.phase === "crash" ? 15265532 : 16773356 : PALETTE.cardFill;
      const evtBorder = evt ? evt.accentHex : PALETTE.cardBorder;
      g.fillStyle(evtBg, 0.95);
      g.fillRoundedRect(er.x, er.y, er.w, er.h, 14);
      g.lineStyle(evt ? 2.4 : 1.8, evtBorder, evt ? 0.95 : 0.85);
      g.strokeRoundedRect(er.x, er.y, er.w, er.h, 14);
      if (evt) {
        const rem = Math.max(0, 1 - evt.elapsed / evt.duration);
        g.fillStyle(evt.accentHex, 0.25);
        g.fillRoundedRect(er.x + 8, er.y + er.h - 7, (er.w - 16) * rem, 4, 2);
        this.eventTitleText.setText(evt.title).setColor(evt.accentCss);
        this.eventSubText.setText(evt.subtitle).setColor(PALETTE.inkHex);
      } else {
        this.eventTitleText.setText(`HOMEOSTASIS STEADY \u2022 SHIFT ${this.sim.shift}`).setColor("#2c775f");
        this.eventSubText.setText("Keep Glucose, Calcium & Metabolism inside the green rails").setColor(PALETTE.inkSoftHex);
      }
      const scr = lay.scoreRect;
      g.fillStyle(PALETTE.cardFill, 0.94);
      g.fillRoundedRect(scr.x, scr.y, scr.w, scr.h, 14);
      g.lineStyle(1.8, PALETTE.cardBorder, 0.85);
      g.strokeRoundedRect(scr.x, scr.y, scr.w, scr.h, 14);
      this.shiftText.setText(`SHIFT ${this.sim.shift}`);
      this.scoreText.setText(`${Math.floor(this.sim.score)}`);
      const mc = lay.muteCenter;
      g.fillStyle(this.audio.isMuted() ? PALETTE.dangerCoralLight : PALETTE.cardFill, 0.95);
      g.fillRoundedRect(mc.x - 22, mc.y - 22, 44, 44, 12);
      g.lineStyle(1.8, this.audio.isMuted() ? PALETTE.dangerCoral : PALETTE.cardBorder, 0.9);
      g.strokeRoundedRect(mc.x - 22, mc.y - 22, 44, 44, 12);
    }
    drawDominoArcs(fx) {
      const lay = this.layout;
      const gLoop = this.sim.loops[0];
      const mLoop = this.sim.loops[2];
      const cLoop = this.sim.loops[1];
      if (!gLoop || !mLoop || !cLoop) return;
      const pulse = 0.45 + 0.45 * Math.sin(this.sim.elapsed * 9);
      if (mLoop.dominoPush !== 0 || gLoop.dominoPush !== 0) {
        const y = lay.loops[0].gaugeY + lay.loops[0].gaugeH * 0.5;
        const x1 = lay.loops[0].x + lay.loops[0].w - 6;
        const x2 = lay.loops[2].x + 6;
        fx.lineStyle(3, PALETTE.dangerCoral, pulse * 0.75);
        fx.beginPath();
        fx.moveTo(x1, y - 16);
        fx.lineTo(x2, y - 16);
        fx.strokePath();
      }
    }
    drawLoopCard(g, fx, i, shakeX) {
      const ll = this.layout.loops[i];
      const loop = this.sim.loops[i];
      const def = LOOP_DEFS[i];
      const ref = this.loopRefs[i];
      const jitterX = loop.zone === "danger" ? Math.sin(this.sim.elapsed * 42 + i) * 2.5 : 0;
      const ox = shakeX + jitterX;
      const borderCol = loop.zone === "danger" ? PALETTE.dangerCoral : loop.zone === "caution" ? PALETTE.cautionAmber : PALETTE.cardBorder;
      g.fillStyle(PALETTE.cardFill, 0.93);
      g.fillRoundedRect(ll.x + ox, ll.y, ll.w, ll.h, 20);
      g.lineStyle(loop.zone === "danger" ? 3 : 2, borderCol, 0.95);
      g.strokeRoundedRect(ll.x + ox, ll.y, ll.w, ll.h, 20);
      g.fillStyle(def.softBgHex, 0.85);
      g.fillRoundedRect(ll.x + ox + 4, ll.y + 4, ll.w - 8, this.layout.compact ? 30 : 42, 16);
      const physVal = def.minDisplay + loop.value / 100 * (def.maxDisplay - def.minDisplay);
      const formatted = def.id === "calcium" ? `${physVal.toFixed(1)} ${def.unit}` : `${Math.round(physVal)} ${def.unit}`;
      ref.valueText.setText(formatted).setColor(
        loop.zone === "danger" ? "#c4453d" : loop.zone === "caution" ? "#b87a24" : "#26785e"
      );
      const fxCenter = ll.gaugeX + ll.gaugeW * 0.5 + ox;
      const fy = ll.fulcrumY;
      const beamHalf = Math.min(ll.gaugeW * 0.34, 68);
      const tiltRad = (loop.value - 50) / 50 * 0.24;
      const dx = Math.cos(tiltRad) * beamHalf;
      const dy = Math.sin(tiltRad) * beamHalf;
      g.fillStyle(def.accentHex, 0.85);
      g.fillTriangle(fxCenter, fy + 1, fxCenter - 6, fy + 9, fxCenter + 6, fy + 9);
      g.lineStyle(3.5, PALETTE.ink, 0.72);
      g.beginPath();
      g.moveTo(fxCenter - dx, fy - dy);
      g.lineTo(fxCenter + dx, fy + dy);
      g.strokePath();
      g.fillStyle(def.downHormone.colorHex, 0.95);
      g.fillCircle(fxCenter - dx, fy - dy, 4.5);
      g.fillStyle(def.upHormone.colorHex, 0.95);
      g.fillCircle(fxCenter + dx, fy + dy, 4.5);
      const gx = ll.gaugeX + ox;
      const gy = ll.gaugeY;
      const gw = ll.gaugeW;
      const gh = ll.gaugeH;
      const r = gh * 0.5;
      g.fillStyle(PALETTE.dangerCoralLight, 1);
      g.fillRoundedRect(gx, gy, gw, gh, r);
      g.fillStyle(PALETTE.cautionAmberLight, 1);
      g.fillRect(
        gx + gw * (DANGER_MIN / 100),
        gy + 1,
        gw * ((DANGER_MAX - DANGER_MIN) / 100),
        gh - 2
      );
      const safeX = gx + gw * (SAFE_MIN / 100);
      const safeW = gw * ((SAFE_MAX - SAFE_MIN) / 100);
      g.fillStyle(PALETTE.safeMintLight, 1);
      g.fillRect(safeX, gy + 1, safeW, gh - 2);
      g.lineStyle(2.2, PALETTE.safeMint, 0.95);
      g.strokeRect(safeX, gy + 1, safeW, gh - 2);
      g.lineStyle(1.5, PALETTE.safeMint, 0.75);
      g.beginPath();
      g.moveTo(gx + gw * 0.5, gy + 2);
      g.lineTo(gx + gw * 0.5, gy + gh - 2);
      g.strokePath();
      g.lineStyle(1.8, PALETTE.ink, 0.28);
      g.strokeRoundedRect(gx, gy, gw, gh, r);
      if (loop.arrivalFlash > 0.02) {
        fx.lineStyle(4 * loop.arrivalFlash, loop.arrivalColor, loop.arrivalFlash * 0.75);
        fx.strokeRoundedRect(
          gx - 3 * (1 - loop.arrivalFlash),
          gy - 3 * (1 - loop.arrivalFlash),
          gw + 6 * (1 - loop.arrivalFlash),
          gh + 6 * (1 - loop.arrivalFlash),
          r + 2
        );
      }
      const needleX = gx + Math.max(6, Math.min(gw - 6, loop.value / 100 * gw));
      const pillCol = loop.zone === "danger" ? PALETTE.dangerCoral : loop.zone === "caution" ? PALETTE.cautionAmber : PALETTE.safeMint;
      g.fillStyle(pillCol, 1);
      g.fillRoundedRect(needleX - 6, gy - 3, 12, gh + 6, 6);
      g.lineStyle(2, 16777215, 1);
      g.strokeRoundedRect(needleX - 6, gy - 3, 12, gh + 6, 6);
      const vesselWidth = loop.clampActive ? 7 : 12;
      this.drawCurvedVessel(g, ll.leftVesselPts, def.downHormone.colorHex, vesselWidth, loop.clampActive, ox);
      this.drawCurvedVessel(g, ll.rightVesselPts, def.upHormone.colorHex, vesselWidth, loop.clampActive, ox);
      this.drawCurvedVessel(g, ll.centerVesselPts, PALETTE.vesselStroke, loop.clampActive ? 4 : 6, loop.clampActive, ox, 0.32);
      const clampScaleBase = ll.clampRadius * 1.55 / 256;
      const clampBounce = 1 + ref.clampPressAnim * 0.14;
      ref.clampSprite.setPosition(ll.clampX + ox, ll.clampY).setScale(clampScaleBase * clampBounce).setAngle(loop.clampActive ? 14 : 0).setTint(loop.clampLockout > 0 ? 12433325 : loop.clampActive ? 16764871 : 16777215);
      g.fillStyle(loop.clampActive ? PALETTE.dangerCoralLight : PALETTE.creamBg, 0.94);
      g.fillCircle(ll.clampX + ox, ll.clampY, ll.clampRadius);
      g.lineStyle(2.5, loop.clampActive ? PALETTE.clampActive : PALETTE.cardBorder, 0.9);
      g.strokeCircle(ll.clampX + ox, ll.clampY, ll.clampRadius);
      const startAngle = -Math.PI * 0.5;
      const endAngle = startAngle + Math.PI * 2 * loop.clampEnergy;
      fx.lineStyle(
        3.5,
        loop.clampLockout > 0 ? PALETTE.dangerCoral : loop.clampActive ? PALETTE.clampActive : PALETTE.safeMint,
        0.95
      );
      fx.beginPath();
      fx.arc(ll.clampX + ox, ll.clampY, ll.clampRadius + 2, startAngle, endAngle, false);
      fx.strokePath();
      const clampTxt = loop.clampLockout > 0 ? "COOLING" : loop.clampActive ? "PINCHED" : this.isCoarsePointer ? "CLAMP" : `[${def.clampKeyHint}] CLAMP`;
      ref.clampLabel.setText(clampTxt).setPosition(ll.clampX + ox, ll.clampY + ll.clampRadius + (this.layout.compact ? 9 : 12)).setColor(loop.clampActive ? "#c4453d" : PALETTE.inkSoftHex);
      this.drawHormoneButton(
        g,
        ll.downBtnX + ox,
        ll.btnY,
        ll.btnW,
        ll.btnH,
        def.downHormone.colorHex,
        loop.cooldownDown / 0.28,
        ref.downPressAnim
      );
      this.drawHormoneButton(
        g,
        ll.upBtnX + ox,
        ll.btnY,
        ll.btnW,
        ll.btnH,
        def.upHormone.colorHex,
        loop.cooldownUp / 0.28,
        ref.upPressAnim
      );
    }
    drawCurvedVessel(g, pts, tintHex, width, clamped, ox, alpha = 0.45) {
      const steps = 18;
      g.lineStyle(width + 4, PALETTE.vesselBg, 0.9);
      g.beginPath();
      for (let s = 0; s <= steps; s++) {
        const p = cubicBezier(pts[0], pts[1], pts[2], pts[3], s / steps);
        if (s === 0) g.moveTo(p.x + ox, p.y);
        else g.lineTo(p.x + ox, p.y);
      }
      g.strokePath();
      g.lineStyle(width, tintHex, alpha);
      g.beginPath();
      for (let s = 0; s <= steps; s++) {
        const p = cubicBezier(pts[0], pts[1], pts[2], pts[3], s / steps);
        if (s === 0) g.moveTo(p.x + ox, p.y);
        else g.lineTo(p.x + ox, p.y);
      }
      g.strokePath();
      const flowSpeed = clamped ? 0.16 : 0.48;
      for (let b = 0; b < 3; b++) {
        const t = (this.sim.elapsed * flowSpeed + b / 3) % 1;
        const p = cubicBezier(pts[0], pts[1], pts[2], pts[3], t);
        g.fillStyle(16777215, 0.55);
        g.fillCircle(p.x + ox, p.y, Math.max(2, width * 0.22));
      }
    }
    drawHormoneButton(g, cx, cy, w, h, colorHex, cooldownRatio, pressAnim) {
      const yOff = pressAnim * 3;
      const x = cx - w * 0.5;
      const y = cy - h * 0.5 + yOff;
      const rad = 14;
      g.fillStyle(PALETTE.ink, 0.16);
      g.fillRoundedRect(x, y + 4 - yOff * 0.6, w, h, rad);
      g.fillStyle(colorHex, cooldownRatio > 0.05 ? 0.72 : 1);
      g.fillRoundedRect(x, y, w, h, rad);
      g.fillStyle(16777215, 0.22);
      g.fillRoundedRect(x + 4, y + 3, w - 8, h * 0.36, rad * 0.6);
      g.lineStyle(2, PALETTE.ink, 0.22);
      g.strokeRoundedRect(x, y, w, h, rad);
    }
    drawRhythmWidget(g, fx) {
      const lay = this.layout;
      const rhr = lay.rhythmHitRect;
      const rc = lay.rhythmCenter;
      const rad = lay.rhythmRadius;
      g.fillStyle(PALETTE.cardFill, 0.95);
      g.fillRoundedRect(rhr.x, rhr.y, rhr.w, rhr.h, rhr.h * 0.5);
      g.lineStyle(2, PALETTE.rhythmLavender, 0.6);
      g.strokeRoundedRect(rhr.x, rhr.y, rhr.w, rhr.h, rhr.h * 0.5);
      const distToPeak = Math.min(this.sim.beatPhase, 1 - this.sim.beatPhase);
      const inSweetSpot = distToPeak <= 0.18;
      g.fillStyle(inSweetSpot ? PALETTE.safeMintLight : 15920892, 1);
      g.fillCircle(rc.x, rc.y, rad * this.rhythmPulseScale);
      g.lineStyle(3, inSweetSpot ? PALETTE.safeMint : PALETTE.rhythmLavender, 0.95);
      g.strokeCircle(rc.x, rc.y, rad * this.rhythmPulseScale);
      g.fillStyle(inSweetSpot ? PALETTE.safeMint : PALETTE.rhythmLavender, 0.9);
      g.fillCircle(rc.x, rc.y, (inSweetSpot ? 7 : 5) * this.rhythmPulseScale);
      const approachRadius = rad * (1 + (1 - this.sim.beatPhase) * 0.95);
      const approachAlpha = Math.min(0.95, 0.25 + this.sim.beatPhase * 0.75);
      fx.lineStyle(
        inSweetSpot ? 3.5 : 2.2,
        this.sim.activeEvent?.type === "adrenaline_spike" ? PALETTE.adrenalineRed : PALETTE.rhythmMint,
        approachAlpha
      );
      fx.strokeCircle(rc.x, rc.y, approachRadius);
      this.rhythmStreakText.setText(
        this.sim.rhythmStreak > 0 ? `SYNC STREAK x${this.sim.rhythmStreak} \u2022 +CALM` : "TAP RING ON BEAT TO CALM LOOPS"
      );
      if (this.sim.rhythmFeedbackTimer > 0 && this.sim.lastRhythmFeedback !== "none") {
        const txt = this.sim.lastRhythmFeedback === "perfect" ? "PERFECT SYNC!" : this.sim.lastRhythmFeedback === "good" ? "GOOD SYNC" : "TRY ON THE MINT RING";
        const col = this.sim.lastRhythmFeedback === "miss" ? "#c9534b" : "#238262";
        this.rhythmFeedbackText.setText(txt).setColor(col).setAlpha(1);
      } else {
        this.rhythmFeedbackText.setAlpha(0);
      }
    }
    syncCapsuleSprites() {
      const activeIds = /* @__PURE__ */ new Set();
      for (const c of this.sim.capsules) {
        activeIds.add(c.id);
        let sp = this.capsuleSprites.get(c.id);
        if (!sp) {
          sp = this.add.image(0, 0, "capsule_letter").setOrigin(0.5, 0.5).setDepth(10);
          this.capsuleSprites.set(c.id, sp);
        }
        const ll = this.layout.loops[c.loopIndex];
        const pts = c.direction < 0 ? ll.leftVesselPts : c.direction > 0 ? ll.rightVesselPts : ll.centerVesselPts;
        const pos = cubicBezier(pts[0], pts[1], pts[2], pts[3], c.progress);
        const tan = cubicBezierTangent(pts[0], pts[1], pts[2], pts[3], c.progress);
        const gentleTilt = Math.max(-0.28, Math.min(0.28, tan.x / Math.max(80, Math.abs(tan.y))));
        const targetPx = this.layout.compact ? 28 : 36;
        const pulseScale = 1 + Math.sin(c.progress * Math.PI) * 0.14;
        sp.setPosition(pos.x, pos.y).setRotation(gentleTilt).setScale(targetPx / 256 * pulseScale).setTint(c.colorHex);
      }
      for (const [id, sp] of this.capsuleSprites.entries()) {
        if (!activeIds.has(id)) {
          sp.destroy();
          this.capsuleSprites.delete(id);
        }
      }
    }
  };

  // src/simulation.ts
  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }
  function classifyZone(value) {
    if (value >= SAFE_MIN && value <= SAFE_MAX) return "safe";
    if (value <= DANGER_MIN || value >= DANGER_MAX) return "danger";
    return "caution";
  }
  var EndocrineSimulation = class {
    screen = "title";
    paused = false;
    loops = [];
    capsules = [];
    activeEvent = null;
    score = 0;
    bestScore = 0;
    shift = 1;
    bestShift = 1;
    elapsed = 0;
    stability = 100;
    pulsesDelivered = 0;
    beatPhase = 0;
    // 0..1
    beatPeriod = SIM_CONFIG.baseBeatPeriod;
    rhythmStreak = 0;
    rhythmSyncs = 0;
    lastRhythmFeedback = "none";
    rhythmFeedbackTimer = 0;
    rhythmTapCooldown = 0;
    gameOverCause = "";
    nextCapsuleId = 1;
    eventCooldown = 4.2;
    eventSequenceIndex = 0;
    warningTimer = 0;
    demoPulseTimer = 1.1;
    rngSeed = 1337;
    callbacks;
    constructor(callbacks = {}) {
      this.callbacks = callbacks;
      this.reset("title");
    }
    setCallbacks(callbacks) {
      this.callbacks = callbacks;
    }
    setRecords(bestScore, bestShift) {
      if (Number.isFinite(bestScore) && bestScore > this.bestScore) {
        this.bestScore = Math.floor(bestScore);
      }
      if (Number.isFinite(bestShift) && bestShift > this.bestShift) {
        this.bestShift = Math.floor(bestShift);
      }
    }
    rand() {
      this.rngSeed = this.rngSeed * 1664525 + 1013904223 >>> 0;
      return this.rngSeed / 4294967295;
    }
    reset(screen = "playing") {
      this.screen = screen;
      this.paused = false;
      this.score = 0;
      this.shift = 1;
      this.elapsed = 0;
      this.stability = 100;
      this.pulsesDelivered = 0;
      this.beatPhase = 0.25;
      this.beatPeriod = SIM_CONFIG.baseBeatPeriod;
      this.rhythmStreak = 0;
      this.rhythmSyncs = 0;
      this.lastRhythmFeedback = "none";
      this.rhythmFeedbackTimer = 0;
      this.rhythmTapCooldown = 0;
      this.activeEvent = null;
      this.capsules = [];
      this.gameOverCause = "";
      this.eventCooldown = 3.8;
      this.eventSequenceIndex = 0;
      this.warningTimer = 0;
      this.demoPulseTimer = 0.7;
      this.rngSeed = 420743;
      this.loops = LOOP_DEFS.map((def, i) => ({
        id: def.id,
        value: 50 + (i === 0 ? 4 : i === 1 ? -3 : 2),
        velocity: 0,
        clampActive: false,
        clampEnergy: 1,
        clampLockout: 0,
        cooldownDown: 0,
        cooldownUp: 0,
        arrivalFlash: 0,
        arrivalColor: def.accentHex,
        dominoPush: 0,
        zone: "safe"
      }));
    }
    emitPulse(loopIndex, direction) {
      if (this.screen !== "playing" || this.paused) return false;
      const loop = this.loops[loopIndex];
      const def = LOOP_DEFS[loopIndex];
      if (!loop || !def) return false;
      if (direction < 0 && loop.cooldownDown > 0) return false;
      if (direction > 0 && loop.cooldownUp > 0) return false;
      if (direction < 0) {
        loop.cooldownDown = SIM_CONFIG.pulseCooldownSeconds;
      } else {
        loop.cooldownUp = SIM_CONFIG.pulseCooldownSeconds;
      }
      const capsule = {
        id: this.nextCapsuleId++,
        loopIndex,
        direction,
        impact: direction * SIM_CONFIG.capsuleDirectImpact,
        progress: 0,
        speed: SIM_CONFIG.capsuleTravelSpeed,
        colorHex: direction < 0 ? def.downHormone.colorHex : def.upHormone.colorHex,
        isDisturbance: false
      };
      this.capsules.push(capsule);
      this.callbacks.onPulseSent?.(loopIndex, direction);
      return true;
    }
    toggleClamp(loopIndex) {
      if (this.screen !== "playing" || this.paused) return false;
      const loop = this.loops[loopIndex];
      if (!loop) return false;
      if (!loop.clampActive) {
        if (loop.clampLockout > 0 || loop.clampEnergy < 0.16) return false;
        loop.clampActive = true;
        this.callbacks.onClampToggle?.(loopIndex, true);
        return true;
      } else {
        loop.clampActive = false;
        this.callbacks.onClampToggle?.(loopIndex, false);
        return true;
      }
    }
    tapRhythm() {
      if (this.screen !== "playing" || this.paused) return "none";
      if (this.rhythmTapCooldown > 0) return "none";
      this.rhythmTapCooldown = 0.22;
      const dist = Math.min(this.beatPhase, 1 - this.beatPhase);
      let quality = "miss";
      if (dist <= SIM_CONFIG.rhythmPerfectWindow) {
        quality = "perfect";
        this.rhythmStreak += 1;
        this.rhythmSyncs += 1;
        this.stability = clamp(this.stability + 4.8, 0, 100);
        this.score += Math.round(35 * (1 + Math.min(this.rhythmStreak, 8) * 0.2));
        for (const loop of this.loops) {
          loop.velocity *= 0.45;
          loop.value += (50 - loop.value) * 0.1;
        }
      } else if (dist <= SIM_CONFIG.rhythmGoodWindow) {
        quality = "good";
        this.rhythmStreak += 1;
        this.rhythmSyncs += 1;
        this.stability = clamp(this.stability + 2.4, 0, 100);
        this.score += Math.round(18 * (1 + Math.min(this.rhythmStreak, 8) * 0.15));
        for (const loop of this.loops) {
          loop.velocity *= 0.68;
          loop.value += (50 - loop.value) * 0.05;
        }
      } else {
        quality = "miss";
        this.rhythmStreak = 0;
      }
      this.lastRhythmFeedback = quality;
      this.rhythmFeedbackTimer = 0.7;
      this.callbacks.onRhythmTap?.(quality, this.rhythmStreak);
      return quality;
    }
    triggerEvent(type) {
      const meta = EVENT_META[type];
      this.activeEvent = {
        type,
        title: meta.title,
        subtitle: meta.subtitle,
        elapsed: 0,
        duration: meta.duration,
        phase: "active",
        accentHex: meta.accentHex,
        accentCss: meta.accentCss,
        pulseTimer: 0.15
      };
      this.callbacks.onEventStart?.(this.activeEvent);
    }
    spawnDisturbanceCapsule(loopIndex, impact, colorHex) {
      this.capsules.push({
        id: this.nextCapsuleId++,
        loopIndex,
        direction: 0,
        impact,
        progress: 0,
        speed: 0.92,
        colorHex,
        isDisturbance: true
      });
    }
    step(dtSeconds) {
      const dt = clamp(dtSeconds, 0, 0.1);
      if (this.paused) return;
      if (this.screen === "title") {
        this.stepTitleDemo(dt);
        return;
      }
      if (this.screen !== "playing") return;
      this.elapsed += dt;
      const newShift = 1 + Math.floor(this.elapsed / SIM_CONFIG.shiftDurationSeconds);
      if (newShift > this.shift) {
        this.shift = newShift;
        if (this.shift > this.bestShift) this.bestShift = this.shift;
        this.callbacks.onShiftUp?.(this.shift);
      }
      const targetPeriod = this.activeEvent?.type === "adrenaline_spike" ? SIM_CONFIG.adrenalineBeatPeriod : Math.max(1.16, SIM_CONFIG.baseBeatPeriod - (this.shift - 1) * 0.045);
      this.beatPeriod += (targetPeriod - this.beatPeriod) * Math.min(1, dt * 4);
      this.beatPhase = (this.beatPhase + dt / this.beatPeriod) % 1;
      if (this.rhythmFeedbackTimer > 0) {
        this.rhythmFeedbackTimer = Math.max(0, this.rhythmFeedbackTimer - dt);
        if (this.rhythmFeedbackTimer === 0) this.lastRhythmFeedback = "none";
      }
      if (this.rhythmTapCooldown > 0) {
        this.rhythmTapCooldown = Math.max(0, this.rhythmTapCooldown - dt);
      }
      this.updateEvents(dt);
      for (let i = this.capsules.length - 1; i >= 0; i--) {
        const c = this.capsules[i];
        const loop = this.loops[c.loopIndex];
        const speedMult = loop.clampActive ? SIM_CONFIG.clampSlowFactor : 1;
        c.progress += c.speed * speedMult * dt;
        if (c.progress >= 1) {
          const clampImpactMult = loop.clampActive ? 0.55 : 1;
          const applied = c.impact * clampImpactMult;
          loop.value = clamp(loop.value + applied, 0, 100);
          loop.velocity += Math.sign(applied) * SIM_CONFIG.capsuleVelocityImpulse * clampImpactMult * (c.isDisturbance ? 0.85 : 0.72);
          loop.arrivalFlash = 1;
          loop.arrivalColor = c.colorHex;
          if (!c.isDisturbance) {
            this.pulsesDelivered += 1;
          }
          this.callbacks.onCapsuleDelivered?.(c.loopIndex, c);
          this.capsules.splice(i, 1);
        }
      }
      const glucose = this.loops[0];
      const calcium = this.loops[1];
      const metab = this.loops[2];
      glucose.dominoPush = 0;
      calcium.dominoPush = 0;
      metab.dominoPush = 0;
      if (glucose.value > 74) {
        metab.dominoPush = 1;
        metab.velocity += 5.2 * dt;
      } else if (glucose.value < 26) {
        metab.dominoPush = -1;
        metab.velocity -= 4.8 * dt;
      }
      if (metab.value > 76) {
        glucose.dominoPush = -1;
        glucose.velocity -= 5 * dt;
      } else if (metab.value < 24) {
        glucose.dominoPush = -1;
        glucose.velocity -= 3.8 * dt;
      }
      if (calcium.value < 24) {
        metab.dominoPush = metab.dominoPush === 0 ? 1 : metab.dominoPush;
        metab.velocity += Math.sin(this.elapsed * 9) * 9.5 * dt;
      }
      const difficultyMult = 1 + (this.shift - 1) * 0.14;
      let safeCount = 0;
      let dangerCount = 0;
      let cautionCount = 0;
      let worstLoopIdx = 0;
      let worstDist = 0;
      for (let i = 0; i < this.loops.length; i++) {
        const loop = this.loops[i];
        loop.cooldownDown = Math.max(0, loop.cooldownDown - dt);
        loop.cooldownUp = Math.max(0, loop.cooldownUp - dt);
        loop.arrivalFlash = Math.max(0, loop.arrivalFlash - dt * 2.6);
        if (loop.clampLockout > 0) {
          loop.clampLockout = Math.max(0, loop.clampLockout - dt);
          loop.clampActive = false;
        }
        if (loop.clampActive) {
          loop.clampEnergy = Math.max(0, loop.clampEnergy - SIM_CONFIG.clampDrainRate * dt);
          if (loop.clampEnergy <= 0) {
            loop.clampActive = false;
            loop.clampLockout = SIM_CONFIG.clampLockoutSeconds;
            this.callbacks.onClampToggle?.(i, false);
          }
        } else {
          loop.clampEnergy = Math.min(1, loop.clampEnergy + SIM_CONFIG.clampRechargeRate * dt);
        }
        const driftWave = Math.sin(this.elapsed * (0.55 + i * 0.21) + i * 2.1) * 4.4 * difficultyMult + Math.cos(this.elapsed * (0.29 + i * 0.14) + i) * 2.6 * difficultyMult;
        const eventForce = this.getEventForceForLoop(i) * difficultyMult;
        const clampForceMult = loop.clampActive ? 0.32 : 1;
        loop.velocity += (driftWave + eventForce) * clampForceMult * dt;
        const damp = loop.clampActive ? SIM_CONFIG.clampVelocityDamp : SIM_CONFIG.naturalDamping;
        loop.velocity *= Math.exp(-damp * dt);
        loop.velocity = clamp(loop.velocity, -42, 42);
        loop.value = clamp(loop.value + loop.velocity * dt, 0, 100);
        loop.zone = classifyZone(loop.value);
        if (loop.zone === "safe") safeCount += 1;
        else if (loop.zone === "danger") dangerCount += 1;
        else cautionCount += 1;
        const dist = Math.abs(loop.value - 50);
        if (dist > worstDist) {
          worstDist = dist;
          worstLoopIdx = i;
        }
      }
      if (dangerCount > 0) {
        this.stability = clamp(
          this.stability - dangerCount * SIM_CONFIG.stabilityDangerDrain * dt,
          0,
          100
        );
        this.warningTimer -= dt;
        if (this.warningTimer <= 0) {
          this.warningTimer = 0.85;
          this.callbacks.onDangerWarning?.();
        }
      } else if (cautionCount > 0) {
        this.stability = clamp(
          this.stability - cautionCount * SIM_CONFIG.stabilityCautionDrain * dt,
          0,
          100
        );
      } else if (safeCount === 3) {
        this.stability = clamp(this.stability + SIM_CONFIG.stabilityRecoveryRate * dt, 0, 100);
      }
      const streakMult = 1 + Math.min(this.rhythmStreak, 8) * 0.15;
      if (safeCount === 3) {
        this.score += 18 * this.shift * streakMult * dt;
      } else if (dangerCount === 0) {
        this.score += 7 * this.shift * dt;
      }
      if (Math.floor(this.score) > this.bestScore) {
        this.bestScore = Math.floor(this.score);
      }
      if (this.stability <= 0) {
        this.stability = 0;
        const def = LOOP_DEFS[worstLoopIdx];
        const highLow = this.loops[worstLoopIdx].value > 50 ? "critically high" : "critically low";
        this.gameOverCause = `${def.title} stayed ${highLow} \u2014 homeostasis lost`;
        this.screen = "gameover";
        this.callbacks.onGameOver?.(this.gameOverCause);
      }
    }
    stepTitleDemo(dt) {
      this.elapsed += dt;
      this.beatPhase = (this.beatPhase + dt / SIM_CONFIG.baseBeatPeriod) % 1;
      this.demoPulseTimer -= dt;
      if (this.demoPulseTimer <= 0) {
        this.demoPulseTimer = 0.85;
        const idx = Math.floor(this.rand() * 3);
        const dir = this.loops[idx].value > 50 ? -1 : 1;
        const def = LOOP_DEFS[idx];
        this.capsules.push({
          id: this.nextCapsuleId++,
          loopIndex: idx,
          direction: dir,
          impact: dir * 6,
          progress: 0,
          speed: 0.9,
          colorHex: dir < 0 ? def.downHormone.colorHex : def.upHormone.colorHex,
          isDisturbance: false
        });
      }
      for (let i = this.capsules.length - 1; i >= 0; i--) {
        const c = this.capsules[i];
        c.progress += c.speed * dt;
        if (c.progress >= 1) {
          const loop = this.loops[c.loopIndex];
          loop.value = clamp(loop.value + c.impact * 0.65, 36, 64);
          loop.arrivalFlash = 0.8;
          loop.arrivalColor = c.colorHex;
          this.capsules.splice(i, 1);
        }
      }
      for (let i = 0; i < this.loops.length; i++) {
        const loop = this.loops[i];
        loop.arrivalFlash = Math.max(0, loop.arrivalFlash - dt * 2.2);
        const target = 50 + Math.sin(this.elapsed * (0.9 + i * 0.3) + i * 1.7) * 11;
        loop.value += (target - loop.value) * Math.min(1, dt * 2.2);
        loop.zone = classifyZone(loop.value);
      }
    }
    updateEvents(dt) {
      if (this.activeEvent) {
        this.activeEvent.elapsed += dt;
        this.activeEvent.pulseTimer -= dt;
        if (this.activeEvent.type === "adrenaline_spike" && this.activeEvent.phase === "active" && this.activeEvent.elapsed >= 4) {
          this.activeEvent.phase = "crash";
          this.activeEvent.title = "SUDDEN ENERGY CRASH!";
          this.activeEvent.subtitle = "Adrenaline wore off \u2014 Glucose & Metabolism plummeting!";
          this.activeEvent.accentHex = 6061017;
          this.activeEvent.accentCss = "#4c6ac4";
          this.spawnDisturbanceCapsule(0, -10, 6061017);
          this.spawnDisturbanceCapsule(2, -11, 6061017);
          this.callbacks.onEventPhaseChange?.(this.activeEvent);
        }
        if (this.activeEvent.pulseTimer <= 0) {
          this.activeEvent.pulseTimer = 1.65;
          if (this.activeEvent.type === "post_feast") {
            this.spawnDisturbanceCapsule(0, 7.5, PALETTE.cautionAmber);
          } else if (this.activeEvent.type === "marathon_drain") {
            this.spawnDisturbanceCapsule(0, -6.5, 6528230);
            this.spawnDisturbanceCapsule(2, 6, PALETTE.dangerCoral);
          } else if (this.activeEvent.type === "calcium_dip") {
            this.spawnDisturbanceCapsule(1, -7.8, PALETTE.rhythmLavender);
          } else if (this.activeEvent.type === "adrenaline_spike") {
            if (this.activeEvent.phase === "active") {
              this.spawnDisturbanceCapsule(0, 6.8, PALETTE.adrenalineRed);
              this.spawnDisturbanceCapsule(2, 8.2, PALETTE.adrenalineRed);
            } else {
              this.spawnDisturbanceCapsule(0, -7.2, 6061017);
              this.spawnDisturbanceCapsule(2, -8.2, 6061017);
            }
          }
        }
        if (this.activeEvent.elapsed >= this.activeEvent.duration) {
          this.activeEvent = null;
          this.eventCooldown = Math.max(2.6, 5.2 - (this.shift - 1) * 0.45);
        }
      } else {
        this.eventCooldown -= dt;
        if (this.eventCooldown <= 0) {
          const curated = [
            "post_feast",
            "calcium_dip",
            "adrenaline_spike",
            "marathon_drain"
          ];
          let nextType;
          if (this.eventSequenceIndex < curated.length) {
            nextType = curated[this.eventSequenceIndex++];
          } else {
            const idx = Math.floor(this.rand() * curated.length);
            nextType = curated[idx];
          }
          this.triggerEvent(nextType);
        }
      }
    }
    getEventForceForLoop(loopIndex) {
      if (!this.activeEvent) return 0;
      const { type, phase } = this.activeEvent;
      if (type === "post_feast") {
        return loopIndex === 0 ? 13.5 : 0;
      }
      if (type === "marathon_drain") {
        if (loopIndex === 0) return -11.5;
        if (loopIndex === 2) return 10.5;
        return 0;
      }
      if (type === "calcium_dip") {
        return loopIndex === 1 ? -13.5 : 0;
      }
      if (type === "adrenaline_spike") {
        if (phase === "active") {
          if (loopIndex === 0) return 11.5;
          if (loopIndex === 1) return 4.5;
          if (loopIndex === 2) return 14.5;
        } else {
          if (loopIndex === 0) return -14;
          if (loopIndex === 1) return -5;
          if (loopIndex === 2) return -15;
        }
      }
      return 0;
    }
    getSnapshot() {
      return {
        screen: this.screen,
        score: Math.floor(this.score),
        bestScore: Math.floor(this.bestScore),
        shift: this.shift,
        bestShift: this.bestShift,
        elapsed: Math.round(this.elapsed * 100) / 100,
        stability: Math.round(this.stability * 10) / 10,
        lives: Math.ceil(this.stability / 34),
        rhythmStreak: this.rhythmStreak,
        rhythmSyncs: this.rhythmSyncs,
        pulsesDelivered: this.pulsesDelivered,
        activeEvent: this.activeEvent ? this.activeEvent.title : null,
        activeEventPhase: this.activeEvent ? this.activeEvent.phase : null,
        player: {
          glucose: Math.round(this.loops[0]?.value ?? 50),
          calcium: Math.round(this.loops[1]?.value ?? 50),
          metabolism: Math.round(this.loops[2]?.value ?? 50),
          clamps: [
            Boolean(this.loops[0]?.clampActive),
            Boolean(this.loops[1]?.clampActive),
            Boolean(this.loops[2]?.clampActive)
          ]
        }
      };
    }
  };

  // src/main.ts
  var DEFAULT_RECORDS = {
    bestScore: 0,
    bestShift: 1
  };
  async function bootstrap() {
    try {
      await document.fonts.ready;
    } catch {
    }
    const audio = new LabAudio();
    void audio.preload();
    const sim = new EndocrineSimulation();
    const saved = await loadState("endocrine_records_v1", DEFAULT_RECORDS);
    const bestScore = Number.isFinite(saved?.bestScore) ? saved.bestScore : 0;
    const bestShift = Number.isFinite(saved?.bestShift) ? saved.bestShift : 1;
    sim.setRecords(bestScore, bestShift);
    const titleOverlay = document.getElementById("title-overlay");
    const gameoverOverlay = document.getElementById("gameover-overlay");
    const startBtn = document.getElementById("start-btn");
    const restartBtn = document.getElementById("restart-btn");
    const titleBest = document.getElementById("title-best");
    const causeEl = document.getElementById("gameover-cause");
    const statScore = document.getElementById("stat-score");
    const statBest = document.getElementById("stat-best");
    const statShift = document.getElementById("stat-shift");
    const statSyncs = document.getElementById("stat-syncs");
    const statPulses = document.getElementById("stat-pulses");
    const updateBestLabel = () => {
      titleBest.textContent = `BEST SCORE: ${sim.bestScore}  |  BEST SHIFT: ${sim.bestShift}`;
    };
    updateBestLabel();
    const persistRecords = () => {
      void saveState("endocrine_records_v1", {
        bestScore: Math.floor(sim.bestScore),
        bestShift: sim.bestShift
      });
    };
    registerAutoSave(
      () => ({
        endocrine_records_v1: {
          bestScore: Math.floor(sim.bestScore),
          bestShift: sim.bestShift
        }
      }),
      { intervalMs: 12e3 }
    );
    const startGameplay = () => {
      audio.unlockAndStartBgm();
      audio.playClick();
      sim.reset("playing");
      titleOverlay.classList.add("hidden");
      gameoverOverlay.classList.add("hidden");
    };
    const showGameOver = (cause) => {
      persistRecords();
      updateBestLabel();
      causeEl.textContent = cause || "Homeostasis stability depleted";
      statScore.textContent = String(Math.floor(sim.score));
      statBest.textContent = String(Math.floor(sim.bestScore));
      statShift.textContent = String(sim.shift);
      statSyncs.textContent = String(sim.rhythmSyncs);
      statPulses.textContent = `Hormone Letters Delivered: ${sim.pulsesDelivered}`;
      gameoverOverlay.classList.remove("hidden");
    };
    const boardScene = new BoardScene();
    boardScene.sim = sim;
    boardScene.audio = audio;
    boardScene.onReady = () => {
      startBtn.disabled = false;
    };
    boardScene.onGameOverUI = showGameOver;
    boardScene.onRecordUpdate = () => {
      persistRecords();
      updateBestLabel();
    };
    startBtn.addEventListener("click", startGameplay);
    restartBtn.addEventListener("click", startGameplay);
    window.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && !startBtn.disabled) {
        if (sim.screen === "title" || sim.screen === "gameover") {
          startGameplay();
        }
      }
    });
    const game = new import_phaser2.default.Game({
      type: import_phaser2.default.AUTO,
      parent: "game-root",
      width: window.innerWidth,
      height: window.innerHeight,
      backgroundColor: "#faf6ee",
      scale: {
        mode: import_phaser2.default.Scale.RESIZE,
        autoCenter: import_phaser2.default.Scale.NO_CENTER
      },
      render: {
        antialias: true,
        mipmapFilter: "LINEAR_MIPMAP_LINEAR"
      },
      scene: [boardScene]
    });
    game.canvas?.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
      sim.paused = true;
    });
    game.canvas?.addEventListener("webglcontextrestored", () => {
      sim.paused = false;
    });
    const handle = {
      get state() {
        return sim.getSnapshot();
      },
      sim(seconds) {
        const steps = Math.max(1, Math.round(seconds * 60));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          sim.step(dt);
        }
      },
      pause() {
        sim.paused = true;
      },
      resume() {
        sim.paused = false;
      },
      start() {
        startGameplay();
      },
      restart() {
        startGameplay();
      },
      emitPulse(loopIndex, direction) {
        return sim.emitPulse(loopIndex, direction);
      },
      toggleClamp(loopIndex) {
        return sim.toggleClamp(loopIndex);
      },
      tapRhythm() {
        return sim.tapRhythm();
      },
      triggerEvent(type) {
        sim.triggerEvent(type);
      }
    };
    window.game = handle;
  }
  void bootstrap();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLVpZd1dpTS9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uL3NyYy9tYWluLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0udHMiLCAiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpby50cyIsICIuLi9zcmMvYXVkaW8udHMiLCAiLi4vc3JjL3NjZW5lcy9Cb2FyZFNjZW5lLnRzIiwgIi4uL3NyYy9jb25maWcudHMiLCAiLi4vc3JjL3NpbXVsYXRpb24udHMiXSwKICAic291cmNlc0NvbnRlbnQiOiBbIm1vZHVsZS5leHBvcnRzID0gZ2xvYmFsVGhpcy5QaGFzZXI7XG4iLCAiaW1wb3J0IFBoYXNlciBmcm9tICdwaGFzZXInO1xuaW1wb3J0IHsgbG9hZFN0YXRlLCBzYXZlU3RhdGUsIHJlZ2lzdGVyQXV0b1NhdmUgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcbmltcG9ydCB7IExhYkF1ZGlvIH0gZnJvbSAnLi9hdWRpbyc7XG5pbXBvcnQgeyBCb2FyZFNjZW5lIH0gZnJvbSAnLi9zY2VuZXMvQm9hcmRTY2VuZSc7XG5pbXBvcnQgeyBFbmRvY3JpbmVTaW11bGF0aW9uIH0gZnJvbSAnLi9zaW11bGF0aW9uJztcbmltcG9ydCB7IEV2ZW50VHlwZSwgR2FtZUhhbmRsZSB9IGZyb20gJy4vdHlwZXMnO1xuXG5pbnRlcmZhY2UgU2F2ZWRSZWNvcmRzIHtcbiAgYmVzdFNjb3JlOiBudW1iZXI7XG4gIGJlc3RTaGlmdDogbnVtYmVyO1xufVxuXG5jb25zdCBERUZBVUxUX1JFQ09SRFM6IFNhdmVkUmVjb3JkcyA9IHtcbiAgYmVzdFNjb3JlOiAwLFxuICBiZXN0U2hpZnQ6IDEsXG59O1xuXG5hc3luYyBmdW5jdGlvbiBib290c3RyYXAoKTogUHJvbWlzZTx2b2lkPiB7XG4gIC8vIFdhaXQgZm9yIGxvY2FsIE9GTCBmb250cyBzbyBDYW52YXMvUGhhc2VyIHRleHQgdXNlcyBWYXJlbGFSb3VuZCAmIFNwYWNlTW9ubyBpbW1lZGlhdGVseVxuICB0cnkge1xuICAgIGF3YWl0IGRvY3VtZW50LmZvbnRzLnJlYWR5O1xuICB9IGNhdGNoIHtcbiAgICAvLyBGYWxsYmFjayBpZiBmb250cyBBUEkgdW5hdmFpbGFibGVcbiAgfVxuXG4gIGNvbnN0IGF1ZGlvID0gbmV3IExhYkF1ZGlvKCk7XG4gIHZvaWQgYXVkaW8ucHJlbG9hZCgpO1xuXG4gIGNvbnN0IHNpbSA9IG5ldyBFbmRvY3JpbmVTaW11bGF0aW9uKCk7XG5cbiAgLy8gSHlkcmF0ZSBwZXJzaXN0ZW50IGJlc3Qgc2NvcmUgJiBiZXN0IHNoaWZ0IHZpYSBQaWxsb3dmb3J0IHN0b3JhZ2VcbiAgY29uc3Qgc2F2ZWQgPSBhd2FpdCBsb2FkU3RhdGU8U2F2ZWRSZWNvcmRzPignZW5kb2NyaW5lX3JlY29yZHNfdjEnLCBERUZBVUxUX1JFQ09SRFMpO1xuICBjb25zdCBiZXN0U2NvcmUgPSBOdW1iZXIuaXNGaW5pdGUoc2F2ZWQ/LmJlc3RTY29yZSkgPyBzYXZlZC5iZXN0U2NvcmUgOiAwO1xuICBjb25zdCBiZXN0U2hpZnQgPSBOdW1iZXIuaXNGaW5pdGUoc2F2ZWQ/LmJlc3RTaGlmdCkgPyBzYXZlZC5iZXN0U2hpZnQgOiAxO1xuICBzaW0uc2V0UmVjb3JkcyhiZXN0U2NvcmUsIGJlc3RTaGlmdCk7XG5cbiAgY29uc3QgdGl0bGVPdmVybGF5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RpdGxlLW92ZXJsYXknKSBhcyBIVE1MRWxlbWVudDtcbiAgY29uc3QgZ2FtZW92ZXJPdmVybGF5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2dhbWVvdmVyLW92ZXJsYXknKSBhcyBIVE1MRWxlbWVudDtcbiAgY29uc3Qgc3RhcnRCdG4gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3RhcnQtYnRuJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIGNvbnN0IHJlc3RhcnRCdG4gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncmVzdGFydC1idG4nKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgY29uc3QgdGl0bGVCZXN0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RpdGxlLWJlc3QnKSBhcyBIVE1MRWxlbWVudDtcbiAgY29uc3QgY2F1c2VFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdnYW1lb3Zlci1jYXVzZScpIGFzIEhUTUxFbGVtZW50O1xuICBjb25zdCBzdGF0U2NvcmUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3RhdC1zY29yZScpIGFzIEhUTUxFbGVtZW50O1xuICBjb25zdCBzdGF0QmVzdCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdGF0LWJlc3QnKSBhcyBIVE1MRWxlbWVudDtcbiAgY29uc3Qgc3RhdFNoaWZ0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N0YXQtc2hpZnQnKSBhcyBIVE1MRWxlbWVudDtcbiAgY29uc3Qgc3RhdFN5bmNzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N0YXQtc3luY3MnKSBhcyBIVE1MRWxlbWVudDtcbiAgY29uc3Qgc3RhdFB1bHNlcyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdGF0LXB1bHNlcycpIGFzIEhUTUxFbGVtZW50O1xuXG4gIGNvbnN0IHVwZGF0ZUJlc3RMYWJlbCA9ICgpID0+IHtcbiAgICB0aXRsZUJlc3QudGV4dENvbnRlbnQgPSBgQkVTVCBTQ09SRTogJHtzaW0uYmVzdFNjb3JlfSAgfCAgQkVTVCBTSElGVDogJHtzaW0uYmVzdFNoaWZ0fWA7XG4gIH07XG4gIHVwZGF0ZUJlc3RMYWJlbCgpO1xuXG4gIGNvbnN0IHBlcnNpc3RSZWNvcmRzID0gKCkgPT4ge1xuICAgIHZvaWQgc2F2ZVN0YXRlKCdlbmRvY3JpbmVfcmVjb3Jkc192MScsIHtcbiAgICAgIGJlc3RTY29yZTogTWF0aC5mbG9vcihzaW0uYmVzdFNjb3JlKSxcbiAgICAgIGJlc3RTaGlmdDogc2ltLmJlc3RTaGlmdCxcbiAgICB9KTtcbiAgfTtcblxuICByZWdpc3RlckF1dG9TYXZlKFxuICAgICgpID0+ICh7XG4gICAgICBlbmRvY3JpbmVfcmVjb3Jkc192MToge1xuICAgICAgICBiZXN0U2NvcmU6IE1hdGguZmxvb3Ioc2ltLmJlc3RTY29yZSksXG4gICAgICAgIGJlc3RTaGlmdDogc2ltLmJlc3RTaGlmdCxcbiAgICAgIH0sXG4gICAgfSksXG4gICAgeyBpbnRlcnZhbE1zOiAxMjAwMCB9XG4gICk7XG5cbiAgY29uc3Qgc3RhcnRHYW1lcGxheSA9ICgpID0+IHtcbiAgICBhdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgIGF1ZGlvLnBsYXlDbGljaygpO1xuICAgIHNpbS5yZXNldCgncGxheWluZycpO1xuICAgIHRpdGxlT3ZlcmxheS5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICBnYW1lb3Zlck92ZXJsYXkuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gIH07XG5cbiAgY29uc3Qgc2hvd0dhbWVPdmVyID0gKGNhdXNlOiBzdHJpbmcpID0+IHtcbiAgICBwZXJzaXN0UmVjb3JkcygpO1xuICAgIHVwZGF0ZUJlc3RMYWJlbCgpO1xuICAgIGNhdXNlRWwudGV4dENvbnRlbnQgPSBjYXVzZSB8fCAnSG9tZW9zdGFzaXMgc3RhYmlsaXR5IGRlcGxldGVkJztcbiAgICBzdGF0U2NvcmUudGV4dENvbnRlbnQgPSBTdHJpbmcoTWF0aC5mbG9vcihzaW0uc2NvcmUpKTtcbiAgICBzdGF0QmVzdC50ZXh0Q29udGVudCA9IFN0cmluZyhNYXRoLmZsb29yKHNpbS5iZXN0U2NvcmUpKTtcbiAgICBzdGF0U2hpZnQudGV4dENvbnRlbnQgPSBTdHJpbmcoc2ltLnNoaWZ0KTtcbiAgICBzdGF0U3luY3MudGV4dENvbnRlbnQgPSBTdHJpbmcoc2ltLnJoeXRobVN5bmNzKTtcbiAgICBzdGF0UHVsc2VzLnRleHRDb250ZW50ID0gYEhvcm1vbmUgTGV0dGVycyBEZWxpdmVyZWQ6ICR7c2ltLnB1bHNlc0RlbGl2ZXJlZH1gO1xuICAgIGdhbWVvdmVyT3ZlcmxheS5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgfTtcblxuICBjb25zdCBib2FyZFNjZW5lID0gbmV3IEJvYXJkU2NlbmUoKTtcbiAgYm9hcmRTY2VuZS5zaW0gPSBzaW07XG4gIGJvYXJkU2NlbmUuYXVkaW8gPSBhdWRpbztcbiAgYm9hcmRTY2VuZS5vblJlYWR5ID0gKCkgPT4ge1xuICAgIHN0YXJ0QnRuLmRpc2FibGVkID0gZmFsc2U7XG4gIH07XG4gIGJvYXJkU2NlbmUub25HYW1lT3ZlclVJID0gc2hvd0dhbWVPdmVyO1xuICBib2FyZFNjZW5lLm9uUmVjb3JkVXBkYXRlID0gKCkgPT4ge1xuICAgIHBlcnNpc3RSZWNvcmRzKCk7XG4gICAgdXBkYXRlQmVzdExhYmVsKCk7XG4gIH07XG5cbiAgc3RhcnRCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCBzdGFydEdhbWVwbGF5KTtcbiAgcmVzdGFydEJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsIHN0YXJ0R2FtZXBsYXkpO1xuXG4gIC8vIEFsc28gYWxsb3cgRW50ZXIgLyBTcGFjZSBvbiBUaXRsZSBvciBHYW1lIE92ZXIgb3ZlcmxheSB0byBzdGFydCBxdWlja2x5XG4gIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgKGUpID0+IHtcbiAgICBpZiAoZS5rZXkgPT09ICdFbnRlcicgJiYgIXN0YXJ0QnRuLmRpc2FibGVkKSB7XG4gICAgICBpZiAoc2ltLnNjcmVlbiA9PT0gJ3RpdGxlJyB8fCBzaW0uc2NyZWVuID09PSAnZ2FtZW92ZXInKSB7XG4gICAgICAgIHN0YXJ0R2FtZXBsYXkoKTtcbiAgICAgIH1cbiAgICB9XG4gIH0pO1xuXG4gIGNvbnN0IGdhbWUgPSBuZXcgUGhhc2VyLkdhbWUoe1xuICAgIHR5cGU6IFBoYXNlci5BVVRPLFxuICAgIHBhcmVudDogJ2dhbWUtcm9vdCcsXG4gICAgd2lkdGg6IHdpbmRvdy5pbm5lcldpZHRoLFxuICAgIGhlaWdodDogd2luZG93LmlubmVySGVpZ2h0LFxuICAgIGJhY2tncm91bmRDb2xvcjogJyNmYWY2ZWUnLFxuICAgIHNjYWxlOiB7XG4gICAgICBtb2RlOiBQaGFzZXIuU2NhbGUuUkVTSVpFLFxuICAgICAgYXV0b0NlbnRlcjogUGhhc2VyLlNjYWxlLk5PX0NFTlRFUixcbiAgICB9LFxuICAgIHJlbmRlcjoge1xuICAgICAgYW50aWFsaWFzOiB0cnVlLFxuICAgICAgbWlwbWFwRmlsdGVyOiAnTElORUFSX01JUE1BUF9MSU5FQVInLFxuICAgIH0sXG4gICAgc2NlbmU6IFtib2FyZFNjZW5lXSxcbiAgfSk7XG5cbiAgLy8gSGFuZGxlIFdlYkdMIGNvbnRleHQgbG9zcyBncmFjZWZ1bGx5XG4gIGdhbWUuY2FudmFzPy5hZGRFdmVudExpc3RlbmVyKCd3ZWJnbGNvbnRleHRsb3N0JywgKGUpID0+IHtcbiAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgc2ltLnBhdXNlZCA9IHRydWU7XG4gIH0pO1xuICBnYW1lLmNhbnZhcz8uYWRkRXZlbnRMaXN0ZW5lcignd2ViZ2xjb250ZXh0cmVzdG9yZWQnLCAoKSA9PiB7XG4gICAgc2ltLnBhdXNlZCA9IGZhbHNlO1xuICB9KTtcblxuICAvLyBFeHBvc2UgZGV0ZXJtaW5pc3RpYyB3aW5kb3cuZ2FtZSBoYW5kbGUgZm9yIHBsYXl0ZXN0aW5nICYgaW5zcGVjdGlvblxuICBjb25zdCBoYW5kbGU6IEdhbWVIYW5kbGUgPSB7XG4gICAgZ2V0IHN0YXRlKCkge1xuICAgICAgcmV0dXJuIHNpbS5nZXRTbmFwc2hvdCgpO1xuICAgIH0sXG4gICAgc2ltKHNlY29uZHM6IG51bWJlcikge1xuICAgICAgY29uc3Qgc3RlcHMgPSBNYXRoLm1heCgxLCBNYXRoLnJvdW5kKHNlY29uZHMgKiA2MCkpO1xuICAgICAgY29uc3QgZHQgPSBzZWNvbmRzIC8gc3RlcHM7XG4gICAgICBmb3IgKGxldCBpID0gMDsgaSA8IHN0ZXBzOyBpKyspIHtcbiAgICAgICAgc2ltLnN0ZXAoZHQpO1xuICAgICAgfVxuICAgIH0sXG4gICAgcGF1c2UoKSB7XG4gICAgICBzaW0ucGF1c2VkID0gdHJ1ZTtcbiAgICB9LFxuICAgIHJlc3VtZSgpIHtcbiAgICAgIHNpbS5wYXVzZWQgPSBmYWxzZTtcbiAgICB9LFxuICAgIHN0YXJ0KCkge1xuICAgICAgc3RhcnRHYW1lcGxheSgpO1xuICAgIH0sXG4gICAgcmVzdGFydCgpIHtcbiAgICAgIHN0YXJ0R2FtZXBsYXkoKTtcbiAgICB9LFxuICAgIGVtaXRQdWxzZShsb29wSW5kZXg6IG51bWJlciwgZGlyZWN0aW9uOiAtMSB8IDEpIHtcbiAgICAgIHJldHVybiBzaW0uZW1pdFB1bHNlKGxvb3BJbmRleCwgZGlyZWN0aW9uKTtcbiAgICB9LFxuICAgIHRvZ2dsZUNsYW1wKGxvb3BJbmRleDogbnVtYmVyKSB7XG4gICAgICByZXR1cm4gc2ltLnRvZ2dsZUNsYW1wKGxvb3BJbmRleCk7XG4gICAgfSxcbiAgICB0YXBSaHl0aG0oKSB7XG4gICAgICByZXR1cm4gc2ltLnRhcFJoeXRobSgpO1xuICAgIH0sXG4gICAgdHJpZ2dlckV2ZW50KHR5cGU6IEV2ZW50VHlwZSkge1xuICAgICAgc2ltLnRyaWdnZXJFdmVudCh0eXBlKTtcbiAgICB9LFxuICB9O1xuXG4gIHdpbmRvdy5nYW1lID0gaGFuZGxlO1xufVxuXG52b2lkIGJvb3RzdHJhcCgpO1xuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBQbGF0Zm9ybSBzdG9yYWdlLCBhdXRvLXNhdmUsIGFuZCB0b3VjaC1nYW1lcGFkIGhlbHBlcnMgZm9yXG4gKiBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBXcmFwcyBgd2luZG93LnBpbGxvd2ZvcnQ/LnN0b3JhZ2VgICh3aXRoIGEgc2FmZSBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjayBmb3JcbiAqIGxvY2FsIHBsYXl0ZXN0cyBhbmQgc3RhbmRhbG9uZSBwcmV2aWV3cykgYW5kIGB3aW5kb3cucGlsbG93Zm9ydD8uZ2FtZXBhZGBcbiAqIHNvIGdhbWVzIGRvIG5vdCBuZWVkIHRvIHJlLWltcGxlbWVudCBwZXJzaXN0ZW5jZSBwbHVtYmluZyBvciByZWFkIFNESyBgLmQudHNgXG4gKiBmaWxlcyBvbiBldmVyeSBidWlsZC5cbiAqL1xuXG4vKiogQSB0b3VjaC1nYW1lcGFkIGJ1dHRvbiBzcGVjIG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgdHlwZSBHYW1lcGFkQnV0dG9uID0gdHJ1ZSB8IHN0cmluZyB8IHtsYWJlbDogc3RyaW5nOyBrZXk6IHN0cmluZ307XG5cbi8qKiBUb3VjaC1nYW1lcGFkIGNvbnRyb2wgbGF5b3V0IG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEdhbWVwYWRDb250cm9scyB7XG4gIGRwYWQ/OiB0cnVlIHwgJ2Fycm93cycgfCAnd2FzZCc7XG4gIGE/OiBHYW1lcGFkQnV0dG9uO1xuICBiPzogR2FtZXBhZEJ1dHRvbjtcbiAgeD86IEdhbWVwYWRCdXR0b247XG4gIHk/OiBHYW1lcGFkQnV0dG9uO1xuICBsb29rPzogKGR4OiBudW1iZXIsIGR5OiBudW1iZXIpID0+IHZvaWQ7XG4gIHpvb20/OiB0cnVlO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcmVnaXN0ZXJBdXRvU2F2ZSgpLCBtYXRjaGluZyBgcGlsbG93Zm9ydC9zdG9yYWdlLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdXRvU2F2ZU9wdGlvbnMge1xuICAvKiogUGVyaW9kaWMgc2F2ZSBpbnRlcnZhbCBpbiBtcyAoZGVmYXVsdCAxMDAwMCwgbWluIDEwMDA7IDAgZGlzYWJsZXMpLiAqL1xuICBpbnRlcnZhbE1zPzogbnVtYmVyO1xuICAvKiogV2hlbiBzZXQsIHBlcnNpc3RzIHRoZSBjYWxsYmFjaydzIHJldHVybiB2YWx1ZSB1bmRlciB0aGlzIHNpbmdsZSBrZXkuICovXG4gIGtleT86IHN0cmluZztcbn1cblxuLyoqIENhbGxiYWNrIHBhc3NlZCB0byByZWdpc3RlckF1dG9TYXZlKCkuICovXG5leHBvcnQgdHlwZSBBdXRvU2F2ZUNhbGxiYWNrID0gKFxuICByZWFzb246IHN0cmluZyxcbikgPT5cbiAgfCBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPlxuICB8IHVua25vd25cbiAgfCB2b2lkXG4gIHwgUHJvbWlzZTxSZWNvcmQ8c3RyaW5nLCB1bmtub3duPiB8IHVua25vd24gfCB2b2lkPjtcblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRTdG9yYWdlIHtcbiAgZ2V0PFQgPSB1bmtub3duPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlPzogVCk6IFByb21pc2U8VCB8IG51bGw+O1xuICBzZXQ8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPjtcbiAgZGVsZXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPjtcbiAgb25BdXRvU2F2ZShjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjaywgb3B0aW9ucz86IEF1dG9TYXZlT3B0aW9ucyk6ICgpID0+IHZvaWQ7XG59XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0R2xvYmFsIHtcbiAgc3RvcmFnZT86IFBpbGxvd2ZvcnRTdG9yYWdlO1xuICBnYW1lcGFkPzoge1xuICAgIHNldENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZDtcbiAgfTtcbn1cblxuLyoqXG4gKiBNYXggdGltZSAobXMpIHRvIHdhaXQgZm9yIHRoZSBwYXJlbnQtZnJhbWUgc3RvcmFnZSBicmlkZ2UgYmVmb3JlIGZhbGxpbmcgYmFja1xuICogdG8gYGxvY2FsU3RvcmFnZWAuIFByZXZlbnRzIDE1cyBmcmVlemVzIHdoZW4gYSBnYW1lIGlzIGVtYmVkZGVkIGluIGFuIGlmcmFtZVxuICogd2l0aG91dCBQaWxsb3dmb3J0J3Mgc3RvcmFnZSBob3N0IChlLmcuIFppcGxpbmUgU3hTIG9yIENyb3dkUGl4KS5cbiAqL1xuY29uc3QgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMgPSAyMDAwO1xuXG4vKiogU3RvcmFnZSBpbnN0YW5jZXMgdGhhdCB0aW1lZCBvdXQgd2l0aCBubyBob3N0IHJlc3BvbmRlciAoY2lyY3VpdCBicmVha2VyKS4gKi9cbmNvbnN0IHRpbWVkT3V0U3RvcmFnZXMgPSBuZXcgV2Vha1NldDxQaWxsb3dmb3J0U3RvcmFnZT4oKTtcblxuZnVuY3Rpb24gZ2V0UGlsbG93Zm9ydCgpOiBQaWxsb3dmb3J0R2xvYmFsIHwgdW5kZWZpbmVkIHtcbiAgcmV0dXJuIChnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH0pLnBpbGxvd2ZvcnQ7XG59XG5cbmZ1bmN0aW9uIGNhbGxIb3N0U3RvcmFnZTxUPihcbiAgc3RvcmFnZTogUGlsbG93Zm9ydFN0b3JhZ2UsXG4gIGZuOiAoKSA9PiBQcm9taXNlPFQ+LFxuKTogUHJvbWlzZTxUPiB7XG4gIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBQcm9taXNlLnJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gIH1cbiAgcmV0dXJuIG5ldyBQcm9taXNlPFQ+KChyZXNvbHZlLCByZWplY3QpID0+IHtcbiAgICBsZXQgc2V0dGxlZCA9IGZhbHNlO1xuICAgIGNvbnN0IHRpbWVyID0gc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICBpZiAoc2V0dGxlZCkgcmV0dXJuO1xuICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICB0aW1lZE91dFN0b3JhZ2VzLmFkZChzdG9yYWdlKTtcbiAgICAgIGNvbnNvbGUud2FybihcbiAgICAgICAgJ1t3ZWIta2l0XSBob3N0IHN0b3JhZ2UgdGltZWQgb3V0OyBmYWxsaW5nIGJhY2sgdG8gbG9jYWxTdG9yYWdlIGZvciB0aGlzIHNlc3Npb24uJyxcbiAgICAgICk7XG4gICAgICByZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICAgIH0sIEhPU1RfU1RPUkFHRV9USU1FT1VUX01TKTtcblxuICAgIFByb21pc2UucmVzb2x2ZSgpXG4gICAgICAudGhlbihmbilcbiAgICAgIC50aGVuKFxuICAgICAgICAodmFsdWUpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZXNvbHZlKHZhbHVlKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICAgIChlcnIpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZWplY3QoZXJyKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICApO1xuICB9KTtcbn1cblxuZnVuY3Rpb24gcmVhZExvY2FsU3RvcmFnZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogVCB7XG4gIHRyeSB7XG4gICAgY29uc3QgcmF3ID0gZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LmdldEl0ZW0oa2V5KTtcbiAgICBpZiAocmF3ID09PSBudWxsIHx8IHJhdyA9PT0gdW5kZWZpbmVkKSByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICAgIHJldHVybiBKU09OLnBhcnNlKHJhdykgYXMgVDtcbiAgfSBjYXRjaCB7XG4gICAgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgfVxufVxuXG5mdW5jdGlvbiB3cml0ZUxvY2FsU3RvcmFnZShrZXk6IHN0cmluZywgdmFsdWU6IHVua25vd24pOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICBpZiAodmFsdWUgPT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgY29uc3Qgc2VyaWFsaXplZCA9IEpTT04uc3RyaW5naWZ5KHZhbHVlKTtcbiAgICBpZiAoc2VyaWFsaXplZCAhPT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uc2V0SXRlbShrZXksIHNlcmlhbGl6ZWQpO1xuICAgIH1cbiAgfSBjYXRjaCB7XG4gICAgLy8gT3BhcXVlIGJsb2I6IGlmcmFtZXMgYW5kIHF1b3RhIGVycm9ycyB0aHJvdzsgaWdub3JlIHNhZmVseS5cbiAgfVxufVxuXG4vKipcbiAqIFJlYWRzIHBlcnNpc3RlZCBKU09OIGZvciBga2V5YCwgZmFsbGluZyBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgIGFuZCB0aGVuXG4gKiBgZGVmYXVsdFZhbHVlYCB3aGVuIG1pc3Npbmcgb3IgdW5yZWFkYWJsZS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGxvYWRTdGF0ZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5nZXQpIHtcbiAgICB0cnkge1xuICAgICAgY29uc3QgdmFsdWUgPSBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT5cbiAgICAgICAgc3RvcmFnZS5nZXQ8VD4oa2V5LCBkZWZhdWx0VmFsdWUpLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB2YWx1ZSA9PT0gbnVsbCB8fCB2YWx1ZSA9PT0gdW5kZWZpbmVkID8gZGVmYXVsdFZhbHVlIDogdmFsdWU7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICByZXR1cm4gcmVhZExvY2FsU3RvcmFnZShrZXksIGRlZmF1bHRWYWx1ZSk7XG59XG5cbi8qKlxuICogUGVyc2lzdHMgSlNPTi1zZXJpYWxpemFibGUgYHZhbHVlYCB1bmRlciBga2V5YCB2aWEgcGxhdGZvcm0gc3RvcmFnZSwgZmFsbGluZ1xuICogYmFjayB0byBgbG9jYWxTdG9yYWdlYC4gTmV2ZXIgdGhyb3dzIG9uIHN0b3JhZ2UgdW5hdmFpbGFiaWxpdHkuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBzYXZlU3RhdGU8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5zZXQpIHtcbiAgICB0cnkge1xuICAgICAgcmV0dXJuIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLnNldChrZXksIHZhbHVlKSk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB3cml0ZUxvY2FsU3RvcmFnZShrZXksIHZhbHVlKTtcbiAgcmV0dXJuIHZhbHVlO1xufVxuXG4vKiogRGVsZXRlcyBga2V5YCBmcm9tIHBsYXRmb3JtIHN0b3JhZ2UgKG9yIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrKS4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBkZWxldGVTdGF0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZGVsZXRlKSB7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLmRlbGV0ZShrZXkpKTtcbiAgICAgIHJldHVybjtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHRyeSB7XG4gICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGluIG9wYXF1ZSBpZnJhbWVzLlxuICB9XG59XG5cbmZ1bmN0aW9uIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IHZvaWQge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgd3JpdGVMb2NhbFN0b3JhZ2Uob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGZvciAoY29uc3QgW2ssIHZdIG9mIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pKSB7XG4gICAgICBpZiAodiAhPT0gdW5kZWZpbmVkKSB3cml0ZUxvY2FsU3RvcmFnZShrLCB2KTtcbiAgICB9XG4gIH1cbn1cblxuYXN5bmMgZnVuY3Rpb24gcGVyc2lzdEF1dG9TYXZlUmVzdWx0KFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiBQcm9taXNlPHZvaWQ+IHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIGF3YWl0IHNhdmVTdGF0ZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KVxuICAgICAgICAuZmlsdGVyKChbLCB2XSkgPT4gdiAhPT0gdW5kZWZpbmVkKVxuICAgICAgICAubWFwKChbaywgdl0pID0+IHNhdmVTdGF0ZShrLCB2KSksXG4gICAgKTtcbiAgfVxufVxuXG4vKipcbiAqIFJlZ2lzdGVycyBhbiBhdXRvLXNhdmUgY2FsbGJhY2sgdXNpbmcgYHBpbGxvd2ZvcnQuc3RvcmFnZS5vbkF1dG9TYXZlYCB3aGVuXG4gKiBhdmFpbGFibGUsIG9yIGZhbGxzIGJhY2sgdG8gYHZpc2liaWxpdHljaGFuZ2VgLCBgcGFnZWhpZGVgLCBhbmQgYSBwZXJpb2RpY1xuICogdGltZXIgd3JpdGluZyB0aHJvdWdoIGBzYXZlU3RhdGVgLiBSZXR1cm5zIGB1bnN1YnNjcmliZSgpYC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHJlZ2lzdGVyQXV0b1NhdmUoXG4gIGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMgPSB7fSxcbik6ICgpID0+IHZvaWQge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8ub25BdXRvU2F2ZSAmJiAhdGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gc3RvcmFnZS5vbkF1dG9TYXZlKGFzeW5jIChyZWFzb24pID0+IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICAgICAgcmV0dXJuIHVuZGVmaW5lZDtcbiAgICAgIH1cbiAgICAgIC8vIE1pcnJvciB0byBsb2NhbFN0b3JhZ2UgKGNhdWdodCBuby1vcCBpbiByZWFsIFBpbGxvd2ZvcnQgZ2FtZSBpZnJhbWVzKVxuICAgICAgLy8gc28gaG9zdGxlc3MgaWZyYW1lcyBzdGlsbCBwZXJzaXN0IGlmIG5vIGVhcmxpZXIgcmVhZCB0aW1lZCBvdXQsIHdoaWxlXG4gICAgICAvLyByZXR1cm5pbmcgYGRhdGFgIHByZXNlcnZlcyBzdG9yYWdlLmpzJ3Mgc2V0QmF0Y2ggKyBmbHVzaEltbWVkaWF0ZS5cbiAgICAgIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoZGF0YSwgb3B0aW9ucyk7XG4gICAgICByZXR1cm4gZGF0YTtcbiAgICB9LCBvcHRpb25zKTtcbiAgfVxuXG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBjb25zdCBydW4gPSBhc3luYyAocmVhc29uOiBzdHJpbmcpID0+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICB0cnkge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgfSBjYXRjaCAoZXJyb3IpIHtcbiAgICAgIGNvbnNvbGUuZXJyb3IoJ1t3ZWIta2l0XSBhdXRvLXNhdmU6JywgZXJyb3IpO1xuICAgIH1cbiAgfTtcblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3QgbGlzdGVuZXJPcHRzID0ge3NpZ25hbDogYWJvcnQuc2lnbmFsfTtcbiAgY29uc3QgZG9jID0gKGdsb2JhbFRoaXMgYXMge2RvY3VtZW50PzogRG9jdW1lbnR9KS5kb2N1bWVudDtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgZG9jPy5hZGRFdmVudExpc3RlbmVyKFxuICAgICd2aXNpYmlsaXR5Y2hhbmdlJyxcbiAgICAoKSA9PiB7XG4gICAgICBpZiAoZG9jPy52aXNpYmlsaXR5U3RhdGUgPT09ICdoaWRkZW4nKSB2b2lkIHJ1bigndmlzaWJpbGl0eWNoYW5nZScpO1xuICAgIH0sXG4gICAgbGlzdGVuZXJPcHRzLFxuICApO1xuICB3aW4/LmFkZEV2ZW50TGlzdGVuZXIoJ3BhZ2VoaWRlJywgKCkgPT4gdm9pZCBydW4oJ3BhZ2VoaWRlJyksIGxpc3RlbmVyT3B0cyk7XG5cbiAgY29uc3QgcmF3SW50ZXJ2YWwgPSBvcHRpb25zLmludGVydmFsTXMgPz8gMTAwMDA7XG4gIGxldCB0aW1lcjogUmV0dXJuVHlwZTx0eXBlb2Ygc2V0SW50ZXJ2YWw+IHwgbnVsbCA9IG51bGw7XG4gIGlmIChOdW1iZXIuaXNGaW5pdGUocmF3SW50ZXJ2YWwpICYmIHJhd0ludGVydmFsID4gMCkge1xuICAgIGNvbnN0IGNsYW1wZWRNcyA9IE1hdGgubWF4KDEwMDAsIHJhd0ludGVydmFsKTtcbiAgICB0aW1lciA9IHNldEludGVydmFsKCgpID0+IHZvaWQgcnVuKCdpbnRlcnZhbCcpLCBjbGFtcGVkTXMpO1xuICB9XG5cbiAgcmV0dXJuICgpID0+IHtcbiAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgYWJvcnQuYWJvcnQoKTtcbiAgICBpZiAodGltZXIgIT09IG51bGwpIGNsZWFySW50ZXJ2YWwodGltZXIpO1xuICB9O1xufVxuXG4vKipcbiAqIFNob3dzIG9yIHVwZGF0ZXMgdG91Y2ggY29udHJvbHMgb24gcGhvbmVzLCBvciBoaWRlcyB0aGVtIHdoZW4gYG51bGxgLlxuICogU2FmZSBuby1vcCB3aGVuIHRoZSB0b3VjaC1nYW1lcGFkIHNjcmlwdCBpcyBub3QgbG9hZGVkLlxuICovXG5leHBvcnQgZnVuY3Rpb24gc2V0VG91Y2hDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQge1xuICB0cnkge1xuICAgIChcbiAgICAgIGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfVxuICAgICkucGlsbG93Zm9ydD8uZ2FtZXBhZD8uc2V0Q29udHJvbHMoY29udHJvbHMpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaWYgdG91Y2gtZ2FtZXBhZCBob3N0IHNjcmlwdCBpcyB1bmF2YWlsYWJsZS5cbiAgfVxufVxuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBFbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIHBsdW1iaW5nIGZvciBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBIYW5kbGVzIGZpcnN0LWdlc3R1cmUgQXVkaW9Db250ZXh0IHVubG9jaywgaWZyYW1lLXNhZmUgYGZldGNoKHN0cmluZylgIGF1ZGlvXG4gKiBsb2FkaW5nLCBsb29waW5nIEJHTSB3aXRoIGNyb3NzZmFkZS9zdG9wLCByYXRlLWxpbWl0ZWQgb25lLXNob3QgU0ZYLCB2b2x1bWVcbiAqIGJ1c2VzLCBhbmQgb3B0aW9uYWwgbXV0ZSBwZXJzaXN0ZW5jZS4gQ29udGFpbnMgbm8gcHJlc2V0IHNvdW5kczsgZXhwb3Nlc1xuICogYGNvbnRleHRgIGFuZCBgc2Z4R2FpbmAvYGJnbUdhaW5gIHNvIGdhbWVzIHdpdGggY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMgY2FuXG4gKiBjb25uZWN0IGludG8gdGhlIHNhbWUgdW5sb2NrZWQsIG11dGUtYXdhcmUgYnVzLlxuICovXG5cbmltcG9ydCB7bG9hZFN0YXRlLCBzYXZlU3RhdGV9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuXG4vKiogT3B0aW9ucyBmb3IgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9PcHRpb25zIHtcbiAgLyoqIEluaXRpYWwgQkdNIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjUuICovXG4gIGJnbVZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgU0ZYIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjguICovXG4gIHNmeFZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgbXV0ZSBzdGF0ZSAob3ZlcnJpZGRlbiBpZiBgbXV0ZVN0b3JhZ2VLZXlgIGhhcyBhIHNhdmVkIHZhbHVlKS4gKi9cbiAgbXV0ZWQ/OiBib29sZWFuO1xuICAvKiogV2hlbiBzZXQsIGxvYWRzIGFuZCBwZXJzaXN0cyB0aGUgbXV0ZSBib29sZWFuIHVuZGVyIHRoaXMgc3RvcmFnZSBrZXkuICovXG4gIG11dGVTdG9yYWdlS2V5Pzogc3RyaW5nO1xuICAvKiogRGVmYXVsdCBtaW5pbXVtIG1zIGJldHdlZW4gaWRlbnRpY2FsIFNGWCBwbGF5cy4gRGVmYXVsdCA0MC4gKi9cbiAgZGVmYXVsdFNmeE1pbkdhcE1zPzogbnVtYmVyO1xuICAvKiogVGVzdCBob29rIGZvciBzdXBwbHlpbmcgYSBmYWtlIEF1ZGlvQ29udGV4dC4gKi9cbiAgY3JlYXRlQ29udGV4dD86ICgpID0+IEF1ZGlvQ29udGV4dDtcbiAgLyoqIFRlc3QgaG9vayBmb3IgdGhlIG1vbm90b25pYyBjbG9jayAobXMpLiBEZWZhdWx0cyB0byBgcGVyZm9ybWFuY2Uubm93YC4gKi9cbiAgbm93PzogKCkgPT4gbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheUJnbSgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBCZ21QbGF5T3B0aW9ucyB7XG4gIGxvb3A/OiBib29sZWFuO1xuICAvKiogUGVyLXRyYWNrIGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogT3B0aW9uYWwgZmFkZS1pbi9vdXQgZHVyYXRpb24gaW4gbXMuIERlZmF1bHQgMC4gKi9cbiAgZmFkZU1zPzogbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheVNmeCgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBTZnhQbGF5T3B0aW9ucyB7XG4gIC8qKiBQZXItcGxheSBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEJhc2UgcGxheWJhY2sgcmF0ZS4gRGVmYXVsdCAxLiAqL1xuICByYXRlPzogbnVtYmVyO1xuICAvKiogUmFuZG9tIFx1MDBCMSBwbGF5YmFjayByYXRlIHNwcmVhZCAoZS5nLiAwLjA4IFx1MjE5MiBbcmF0ZS0wLjA4LCByYXRlKzAuMDhdKS4gKi9cbiAgaml0dGVyPzogbnVtYmVyO1xuICAvKiogTWluaW11bSBtcyBiZXR3ZWVuIHBsYXlzIG9mIHRoZSBzYW1lIGtleS4gRGVmYXVsdHMgdG8gYGRlZmF1bHRTZnhNaW5HYXBNc2AuICovXG4gIG1pbkdhcE1zPzogbnVtYmVyO1xufVxuXG4vKiogSGFuZGxlIHJldHVybmVkIGJ5IGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvTWFuYWdlciB7XG4gIC8qKiBVbmxvY2tlZCBBdWRpb0NvbnRleHQgKG51bGwgYmVmb3JlIGZpcnN0IHVubG9jayBvciB3aGVuIHVuc3VwcG9ydGVkKS4gKi9cbiAgcmVhZG9ubHkgY29udGV4dDogQXVkaW9Db250ZXh0IHwgbnVsbDtcbiAgLyoqIEJHTSBnYWluIGJ1cyBmb3IgY3VzdG9tIHJvdXRpbmcuICovXG4gIHJlYWRvbmx5IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIFNGWCBnYWluIGJ1cyBmb3IgY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMuICovXG4gIHJlYWRvbmx5IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIExhemlseSBjcmVhdGVzIGFuZCByZXN1bWVzIHRoZSBBdWRpb0NvbnRleHQ7IHNhZmUgdG8gY2FsbCByZXBlYXRlZGx5LiAqL1xuICB1bmxvY2soKTogUHJvbWlzZTx2b2lkPjtcbiAgLyoqIFByZWxvYWRzIG5hbWVkIGF1ZGlvIFVSTHMgaW4gcGFyYWxsZWw7IG5ldmVyIHJlamVjdHMgb24gbWlzc2luZyBmaWxlcy4gKi9cbiAgbG9hZChcbiAgICB0cmFja3M6IFJlY29yZDxzdHJpbmcsIHN0cmluZyB8IFVSTD4sXG4gICk6IFByb21pc2U8e2xvYWRlZDogc3RyaW5nW107IGZhaWxlZDogc3RyaW5nW119PjtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgbG9vcGluZyBCR00uICovXG4gIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IEJnbVBsYXlPcHRpb25zKTogdm9pZDtcbiAgLyoqIFN0b3BzIGFjdGl2ZSBCR00gKHdpdGggb3B0aW9uYWwgZmFkZS1vdXQgaW4gbXMpLiAqL1xuICBzdG9wQmdtKGZhZGVNcz86IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGEgb25lLXNob3QgU0ZYLiAqL1xuICBwbGF5U2Z4KGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBTZnhQbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIHNldE11dGVkKG11dGVkOiBib29sZWFuKTogdm9pZDtcbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuO1xuICBpc011dGVkKCk6IGJvb2xlYW47XG4gIHNldEJnbVZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIHNldFNmeFZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhdWRpbywgcmVtb3ZlcyBnZXN0dXJlIGxpc3RlbmVycywgYW5kIGNsb3NlcyB0aGUgQXVkaW9Db250ZXh0LiAqL1xuICBkaXNwb3NlKCk6IHZvaWQ7XG59XG5cbmZ1bmN0aW9uIGNsYW1wMDEodjogbnVtYmVyKTogbnVtYmVyIHtcbiAgcmV0dXJuIE51bWJlci5pc0Zpbml0ZSh2KSA/IE1hdGgubWluKDEsIE1hdGgubWF4KDAsIHYpKSA6IDA7XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHJlYWRTYXZlZE11dGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPGJvb2xlYW4gfCBudWxsPiB7XG4gIGNvbnN0IHZhbCA9IGF3YWl0IGxvYWRTdGF0ZTxib29sZWFuIHwgbnVsbD4oa2V5LCBudWxsKTtcbiAgcmV0dXJuIHR5cGVvZiB2YWwgPT09ICdib29sZWFuJyA/IHZhbCA6IG51bGw7XG59XG5cbmZ1bmN0aW9uIHdyaXRlU2F2ZWRNdXRlKGtleTogc3RyaW5nLCBtdXRlZDogYm9vbGVhbik6IHZvaWQge1xuICB2b2lkIHNhdmVTdGF0ZShrZXksIG11dGVkKTtcbn1cblxuLyoqIENyZWF0ZXMgYW4gZW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBtYW5hZ2VyIHdpdGggYXV0b21hdGljIGdlc3R1cmUgdW5sb2NrLiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGNyZWF0ZUF1ZGlvKG9wdGlvbnM6IEF1ZGlvT3B0aW9ucyA9IHt9KTogQXVkaW9NYW5hZ2VyIHtcbiAgbGV0IGJnbVZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5iZ21Wb2x1bWUgPz8gMC41KTtcbiAgbGV0IHNmeFZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5zZnhWb2x1bWUgPz8gMC44KTtcbiAgbGV0IG11dGVkID0gQm9vbGVhbihvcHRpb25zLm11dGVkID8/IGZhbHNlKTtcbiAgY29uc3QgbXV0ZVN0b3JhZ2VLZXkgPSBvcHRpb25zLm11dGVTdG9yYWdlS2V5O1xuICBjb25zdCBkZWZhdWx0U2Z4TWluR2FwTXMgPSBNYXRoLm1heCgwLCBvcHRpb25zLmRlZmF1bHRTZnhNaW5HYXBNcyA/PyA0MCk7XG4gIGNvbnN0IG5vdyA9IG9wdGlvbnMubm93ID8/ICgoKSA9PiBwZXJmb3JtYW5jZS5ub3coKSk7XG5cbiAgbGV0IGN0eDogQXVkaW9Db250ZXh0IHwgbnVsbCA9IG51bGw7XG4gIGxldCBtYXN0ZXJHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBsZXQgbXV0ZUV4cGxpY2l0bHlTZXQgPSBmYWxzZTtcblxuICBjb25zdCByYXdCeXRlcyA9IG5ldyBNYXA8c3RyaW5nLCBBcnJheUJ1ZmZlcj4oKTtcbiAgY29uc3QgZGVjb2RlZCA9IG5ldyBNYXA8c3RyaW5nLCBBdWRpb0J1ZmZlcj4oKTtcbiAgY29uc3QgcGVuZGluZ0xvYWRzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8dm9pZD4+KCk7XG4gIGNvbnN0IHJlZ2lzdGVyZWRLZXlzID0gbmV3IFNldDxzdHJpbmc+KCk7XG4gIGNvbnN0IHBlbmRpbmdEZWNvZGVzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPj4oKTtcbiAgY29uc3QgbGFzdFNmeEF0ID0gbmV3IE1hcDxzdHJpbmcsIG51bWJlcj4oKTtcblxuICBsZXQgY3VycmVudEJnbToge1xuICAgIGtleTogc3RyaW5nO1xuICAgIHNvdXJjZTogQXVkaW9CdWZmZXJTb3VyY2VOb2RlO1xuICAgIGdhaW46IEdhaW5Ob2RlO1xuICB9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBwZW5kaW5nQmdtOiB7a2V5OiBzdHJpbmc7IG9wdHM6IEJnbVBsYXlPcHRpb25zfSB8IG51bGwgPSBudWxsO1xuICBsZXQgbG9hZGluZ0JnbUtleTogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HZW5lcmF0aW9uID0gMDtcblxuICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHtcbiAgICB2b2lkIHJlYWRTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXkpLnRoZW4oKHNhdmVkKSA9PiB7XG4gICAgICBpZiAoIWRpc3Bvc2VkICYmICFtdXRlRXhwbGljaXRseVNldCAmJiBzYXZlZCAhPT0gbnVsbCkge1xuICAgICAgICBtdXRlZCA9IHNhdmVkO1xuICAgICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHN5bmNHYWlucygpOiB2b2lkIHtcbiAgICBpZiAobWFzdGVyR2FpbikgbWFzdGVyR2Fpbi5nYWluLnZhbHVlID0gbXV0ZWQgPyAwIDogMTtcbiAgICBpZiAoYmdtR2FpbikgYmdtR2Fpbi5nYWluLnZhbHVlID0gYmdtVm9sdW1lO1xuICAgIGlmIChzZnhHYWluKSBzZnhHYWluLmdhaW4udmFsdWUgPSBzZnhWb2x1bWU7XG4gIH1cblxuICBmdW5jdGlvbiBlbnN1cmVDb250ZXh0KCk6IEF1ZGlvQ29udGV4dCB8IG51bGwge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgaWYgKGN0eCkgcmV0dXJuIGN0eDtcbiAgICBjb25zdCBjdG9yID1cbiAgICAgIG9wdGlvbnMuY3JlYXRlQ29udGV4dCA/P1xuICAgICAgKCgpID0+IHtcbiAgICAgICAgY29uc3QgQXVkaW9DdHggPVxuICAgICAgICAgIGdsb2JhbFRoaXMuQXVkaW9Db250ZXh0ID8/XG4gICAgICAgICAgKGdsb2JhbFRoaXMgYXMge3dlYmtpdEF1ZGlvQ29udGV4dD86IHR5cGVvZiBBdWRpb0NvbnRleHR9KVxuICAgICAgICAgICAgLndlYmtpdEF1ZGlvQ29udGV4dDtcbiAgICAgICAgaWYgKCFBdWRpb0N0eCkgdGhyb3cgbmV3IEVycm9yKCdBdWRpb0NvbnRleHQgdW5hdmFpbGFibGUnKTtcbiAgICAgICAgcmV0dXJuIG5ldyBBdWRpb0N0eCgpO1xuICAgICAgfSk7XG4gICAgdHJ5IHtcbiAgICAgIGN0eCA9IGN0b3IoKTtcbiAgICAgIG1hc3RlckdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBzZnhHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIHNmeEdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIG1hc3RlckdhaW4uY29ubmVjdChjdHguZGVzdGluYXRpb24pO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0gY2F0Y2gge1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIGZldGNoQnl0ZXModXJsOiBzdHJpbmcgfCBVUkwpOiBQcm9taXNlPEFycmF5QnVmZmVyIHwgbnVsbD4ge1xuICAgIHRyeSB7XG4gICAgICAvLyBQbGFpbiBzdHJpbmcgZmV0Y2goKSB3b3JrcyBpbnNpZGUgdGhlIGJsb2I6IHByZXZpZXcgaWZyYW1lIGJyaWRnZS5cbiAgICAgIGNvbnN0IHJlcyA9IGF3YWl0IGZldGNoKFN0cmluZyh1cmwpKTtcbiAgICAgIGlmICghcmVzLm9rKSByZXR1cm4gbnVsbDtcbiAgICAgIHJldHVybiBhd2FpdCByZXMuYXJyYXlCdWZmZXIoKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHJlc29sdmVCdWZmZXIoa2V5T3JVcmw6IHN0cmluZyk6IFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBjb25zdCBjYWNoZWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgaWYgKGNhY2hlZCkgcmV0dXJuIGNhY2hlZDtcbiAgICBjb25zdCBpbmZsaWdodCA9IHBlbmRpbmdEZWNvZGVzLmdldChrZXlPclVybCk7XG4gICAgaWYgKGluZmxpZ2h0KSByZXR1cm4gaW5mbGlnaHQ7XG5cbiAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGNvbnN0IHBlbmRpbmdMb2FkID0gcGVuZGluZ0xvYWRzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmIChwZW5kaW5nTG9hZCkge1xuICAgICAgICAgIGF3YWl0IHBlbmRpbmdMb2FkO1xuICAgICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgYWZ0ZXJMb2FkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmIChhZnRlckxvYWQpIHJldHVybiBhZnRlckxvYWQ7XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICAgIGlmICghYXVkaW9DdHgpIHJldHVybiBudWxsO1xuICAgICAgICBsZXQgYnl0ZXMgPSByYXdCeXRlcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAoIWJ5dGVzKSB7XG4gICAgICAgICAgaWYgKHJlZ2lzdGVyZWRLZXlzLmhhcyhrZXlPclVybCkpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGZldGNoZWQgPSBhd2FpdCBmZXRjaEJ5dGVzKGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoIWZldGNoZWQgfHwgZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGJ5dGVzID0gZmV0Y2hlZDtcbiAgICAgICAgfVxuICAgICAgICAvLyBTbGljZSBzbyBkZWNvZGVBdWRpb0RhdGEgZGV0YWNoaW5nIHRoZSBidWZmZXIgZG9lcyBub3QgY29ycnVwdCBjYWNoZS5cbiAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgYXVkaW9DdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgZGVjb2RlZC5zZXQoa2V5T3JVcmwsIGJ1Zik7XG4gICAgICAgIHJldHVybiBidWY7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgICB9IGZpbmFsbHkge1xuICAgICAgICBwZW5kaW5nRGVjb2Rlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgfVxuICAgIH0pKCk7XG4gICAgcGVuZGluZ0RlY29kZXMuc2V0KGtleU9yVXJsLCB0YXNrKTtcbiAgICByZXR1cm4gdGFzaztcbiAgfVxuXG4gIGZ1bmN0aW9uIHN0b3BCZ20oZmFkZU1zID0gMCk6IHZvaWQge1xuICAgIGJnbUdlbmVyYXRpb24rKztcbiAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICBpZiAoIWN1cnJlbnRCZ20pIHJldHVybjtcbiAgICBjb25zdCBhY3RpdmUgPSBjdXJyZW50QmdtO1xuICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgIHRyeSB7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBjdHggJiYgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmNhbmNlbFNjaGVkdWxlZFZhbHVlcz8uKHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oYWN0aXZlLmdhaW4uZ2Fpbi52YWx1ZSwgdCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AodCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKCk7XG4gICAgICB9XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBTb3VyY2UgbWF5IGFscmVhZHkgaGF2ZSBlbmRlZC5cbiAgICB9XG4gIH1cblxuICBmdW5jdGlvbiBzdGFydEJnbU5vdyhrZXk6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMsIGdlbjogbnVtYmVyKTogdm9pZCB7XG4gICAgbG9hZGluZ0JnbUtleSA9IGtleTtcbiAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5KS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgIGlmIChnZW4gPT09IGJnbUdlbmVyYXRpb24gJiYgbG9hZGluZ0JnbUtleSA9PT0ga2V5KSB7XG4gICAgICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgICAgfVxuICAgICAgaWYgKGRpc3Bvc2VkIHx8IGdlbiAhPT0gYmdtR2VuZXJhdGlvbiB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIWJnbUdhaW4pIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKGN0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgICAgcGVuZGluZ0JnbSA9IHtrZXksIG9wdHN9O1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGNvbnN0IHRhcmdldFZvbCA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgc291cmNlLmxvb3AgPSBvcHRzLmxvb3AgPz8gdHJ1ZTtcbiAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgZ2Fpbi5jb25uZWN0KGJnbUdhaW4pO1xuICAgICAgY29uc3QgZmFkZU1zID0gTWF0aC5tYXgoMCwgb3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oMCwgdCk7XG4gICAgICAgIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSh0YXJnZXRWb2wsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IHRhcmdldFZvbDtcbiAgICAgIH1cbiAgICAgIHNvdXJjZS5vbmVuZGVkID0gKCkgPT4ge1xuICAgICAgICBpZiAoY3VycmVudEJnbT8uc291cmNlID09PSBzb3VyY2UpIHtcbiAgICAgICAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICAgICAgfVxuICAgICAgfTtcbiAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgY3VycmVudEJnbSA9IHtrZXksIHNvdXJjZSwgZ2Fpbn07XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zID0ge30pOiB2b2lkIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBpZiAoY3VycmVudEJnbT8ua2V5ID09PSBrZXlPclVybCB8fCBsb2FkaW5nQmdtS2V5ID09PSBrZXlPclVybCkgcmV0dXJuO1xuICAgIHN0b3BCZ20ob3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgY29uc3QgZ2VuID0gKytiZ21HZW5lcmF0aW9uO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICBwZW5kaW5nQmdtID0ge2tleToga2V5T3JVcmwsIG9wdHN9O1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBzdGFydEJnbU5vdyhrZXlPclVybCwgb3B0cywgZ2VuKTtcbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm47XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgdHJ5IHtcbiAgICAgICAgYXdhaXQgYXVkaW9DdHgucmVzdW1lKCk7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgIH1cbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdydW5uaW5nJykge1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGlmIChwZW5kaW5nQmdtICYmICFkaXNwb3NlZCkge1xuICAgICAgICBjb25zdCB7a2V5LCBvcHRzfSA9IHBlbmRpbmdCZ207XG4gICAgICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgICAgICBzdGFydEJnbU5vdyhrZXksIG9wdHMsIGJnbUdlbmVyYXRpb24pO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBpZiAod2luPy5hZGRFdmVudExpc3RlbmVyKSB7XG4gICAgY29uc3Qgb25HZXN0dXJlID0gKCkgPT4ge1xuICAgICAgdm9pZCB1bmxvY2soKTtcbiAgICB9O1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICB9XG5cbiAgcmV0dXJuIHtcbiAgICBnZXQgY29udGV4dCgpIHtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSxcbiAgICBnZXQgYmdtR2FpbigpIHtcbiAgICAgIHJldHVybiBiZ21HYWluO1xuICAgIH0sXG4gICAgZ2V0IHNmeEdhaW4oKSB7XG4gICAgICByZXR1cm4gc2Z4R2FpbjtcbiAgICB9LFxuICAgIHVubG9jayxcbiAgICBhc3luYyBsb2FkKHRyYWNrcykge1xuICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4ge2xvYWRlZDogW10sIGZhaWxlZDogT2JqZWN0LmtleXModHJhY2tzKX07XG4gICAgICBjb25zdCBsb2FkZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBjb25zdCBmYWlsZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgICAgT2JqZWN0LmVudHJpZXModHJhY2tzKS5tYXAoKFtrZXksIHVybF0pID0+IHtcbiAgICAgICAgICByZWdpc3RlcmVkS2V5cy5hZGQoa2V5KTtcbiAgICAgICAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgICAgICAgIGNvbnN0IGJ5dGVzID0gYXdhaXQgZmV0Y2hCeXRlcyh1cmwpO1xuICAgICAgICAgICAgaWYgKCFieXRlcyB8fCBkaXNwb3NlZCkge1xuICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBpZiAoY3R4KSB7XG4gICAgICAgICAgICAgIHRyeSB7XG4gICAgICAgICAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgY3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgICAgICAgICAgaWYgKGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICBkZWNvZGVkLnNldChrZXksIGJ1Zik7XG4gICAgICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH0gY2F0Y2gge1xuICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICByYXdCeXRlcy5zZXQoa2V5LCBieXRlcyk7XG4gICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgIH0pKCk7XG4gICAgICAgICAgY29uc3QgdHJhY2tlZCA9IHRhc2suZmluYWxseSgoKSA9PiB7XG4gICAgICAgICAgICBpZiAocGVuZGluZ0xvYWRzLmdldChrZXkpID09PSB0cmFja2VkKSB7XG4gICAgICAgICAgICAgIHBlbmRpbmdMb2Fkcy5kZWxldGUoa2V5KTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9KTtcbiAgICAgICAgICBwZW5kaW5nTG9hZHMuc2V0KGtleSwgdHJhY2tlZCk7XG4gICAgICAgICAgcmV0dXJuIHRyYWNrZWQ7XG4gICAgICAgIH0pLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB7bG9hZGVkLCBmYWlsZWR9O1xuICAgIH0sXG4gICAgcGxheUJnbSxcbiAgICBzdG9wQmdtLFxuICAgIHBsYXlTZngoa2V5T3JVcmwsIG9wdHMgPSB7fSkge1xuICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkKSByZXR1cm47XG4gICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnIHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICBjb25zdCBtaW5HYXAgPSBvcHRzLm1pbkdhcE1zID8/IGRlZmF1bHRTZnhNaW5HYXBNcztcbiAgICAgIGNvbnN0IHQgPSBub3coKTtcbiAgICAgIGNvbnN0IHByZXYgPSBsYXN0U2Z4QXQuZ2V0KGtleU9yVXJsKTtcbiAgICAgIGlmIChtaW5HYXAgPiAwICYmIHByZXYgIT09IHVuZGVmaW5lZCAmJiB0IC0gcHJldiA8IG1pbkdhcCkgcmV0dXJuO1xuICAgICAgbGFzdFNmeEF0LnNldChrZXlPclVybCwgdCk7XG5cbiAgICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXlPclVybCkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgICAgY29uc3QgYmFzZVJhdGUgPSBvcHRzLnJhdGUgPz8gMTtcbiAgICAgICAgY29uc3Qgaml0dGVyID0gb3B0cy5qaXR0ZXIgPz8gMDtcbiAgICAgICAgaWYgKHNvdXJjZS5wbGF5YmFja1JhdGUpIHtcbiAgICAgICAgICBzb3VyY2UucGxheWJhY2tSYXRlLnZhbHVlID1cbiAgICAgICAgICAgIGppdHRlciA+IDBcbiAgICAgICAgICAgICAgPyBNYXRoLm1heCgwLjI1LCBiYXNlUmF0ZSArIChNYXRoLnJhbmRvbSgpICogMiAtIDEpICogaml0dGVyKVxuICAgICAgICAgICAgICA6IGJhc2VSYXRlO1xuICAgICAgICB9XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgICBnYWluLmNvbm5lY3Qoc2Z4R2Fpbik7XG4gICAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgfSk7XG4gICAgfSxcbiAgICBzZXRNdXRlZChuZXh0KSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9IEJvb2xlYW4obmV4dCk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICB9LFxuICAgIHRvZ2dsZU11dGUoKSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9ICFtdXRlZDtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgICAgcmV0dXJuIG11dGVkO1xuICAgIH0sXG4gICAgaXNNdXRlZDogKCkgPT4gbXV0ZWQsXG4gICAgc2V0QmdtVm9sdW1lKHZvbHVtZSkge1xuICAgICAgYmdtVm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBzZXRTZnhWb2x1bWUodm9sdW1lKSB7XG4gICAgICBzZnhWb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIGRpc3Bvc2UoKSB7XG4gICAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgICBzdG9wQmdtKCk7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgY29uc3QgdG9DbG9zZSA9IGN0eDtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICBtYXN0ZXJHYWluID0gbnVsbDtcbiAgICAgIGJnbUdhaW4gPSBudWxsO1xuICAgICAgc2Z4R2FpbiA9IG51bGw7XG4gICAgICB2b2lkIHRvQ2xvc2U/LmNsb3NlPy4oKS5jYXRjaCgoKSA9PiB7fSk7XG4gICAgfSxcbiAgfTtcbn1cbiIsICJpbXBvcnQgeyBjcmVhdGVBdWRpbywgQXVkaW9NYW5hZ2VyIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpbyc7XG5cbmNvbnN0IFRSQUNLUzogUmVjb3JkPHN0cmluZywgc3RyaW5nPiA9IHtcbiAgYmdtOiAnYXNzZXRzL2F1ZGlvL2xhYl9iZ20ubXAzJyxcbiAgcHVsc2VfZG93bjogJ2Fzc2V0cy9hdWRpby9wdWxzZV9kb3duLndhdicsXG4gIHB1bHNlX3VwOiAnYXNzZXRzL2F1ZGlvL3B1bHNlX3VwLndhdicsXG4gIGRlbGl2ZXI6ICdhc3NldHMvYXVkaW8vZGVsaXZlci53YXYnLFxuICBjbGFtcF9vbjogJ2Fzc2V0cy9hdWRpby9jbGFtcF9vbi53YXYnLFxuICBjbGFtcF9vZmY6ICdhc3NldHMvYXVkaW8vY2xhbXBfb2ZmLndhdicsXG4gIHJoeXRobV9wZXJmZWN0OiAnYXNzZXRzL2F1ZGlvL3JoeXRobV9wZXJmZWN0LndhdicsXG4gIHJoeXRobV9taXNzOiAnYXNzZXRzL2F1ZGlvL3JoeXRobV9taXNzLndhdicsXG4gIGV2ZW50X2FsZXJ0OiAnYXNzZXRzL2F1ZGlvL2V2ZW50X2FsZXJ0LndhdicsXG4gIHN0cmVzc19zcGlrZTogJ2Fzc2V0cy9hdWRpby9zdHJlc3Nfc3Bpa2Uud2F2JyxcbiAgd2FybmluZ190aWNrOiAnYXNzZXRzL2F1ZGlvL3dhcm5pbmdfdGljay53YXYnLFxuICB1aV9jbGljazogJ2Fzc2V0cy9hdWRpby91aV9jbGljay53YXYnLFxufTtcblxuZXhwb3J0IGNsYXNzIExhYkF1ZGlvIHtcbiAgcHJpdmF0ZSByZWFkb25seSBtYW5hZ2VyOiBBdWRpb01hbmFnZXI7XG4gIHByaXZhdGUgbG9hZGVkID0gZmFsc2U7XG4gIHByaXZhdGUgYmdtU3RhcnRlZCA9IGZhbHNlO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHRoaXMubWFuYWdlciA9IGNyZWF0ZUF1ZGlvKHtcbiAgICAgIGJnbVZvbHVtZTogMC4zNCxcbiAgICAgIHNmeFZvbHVtZTogMC42NSxcbiAgICAgIG11dGVTdG9yYWdlS2V5OiAnZW5kb2NyaW5lX2VxdWlsaWJyaXVtX211dGVkJyxcbiAgICAgIGRlZmF1bHRTZnhNaW5HYXBNczogNDUsXG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgYXN5bmMgcHJlbG9hZCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAodGhpcy5sb2FkZWQpIHJldHVybjtcbiAgICB0aGlzLmxvYWRlZCA9IHRydWU7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IHRoaXMubWFuYWdlci5sb2FkKFRSQUNLUyk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBOb24tZmF0YWwgaW4gaGVhZGxlc3Mgb3IgcmVzdHJpY3RlZCBlbnZpcm9ubWVudHNcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgdW5sb2NrQW5kU3RhcnRCZ20oKTogdm9pZCB7XG4gICAgdGhpcy5tYW5hZ2VyLnVubG9jaygpO1xuICAgIGlmICghdGhpcy5iZ21TdGFydGVkKSB7XG4gICAgICB0aGlzLmJnbVN0YXJ0ZWQgPSB0cnVlO1xuICAgICAgdGhpcy5tYW5hZ2VyLnBsYXlCZ20oJ2JnbScsIHsgbG9vcDogdHJ1ZSwgdm9sdW1lOiAwLjM0LCBmYWRlTXM6IDYwMCB9KTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgaXNNdXRlZCgpOiBib29sZWFuIHtcbiAgICByZXR1cm4gdGhpcy5tYW5hZ2VyLmlzTXV0ZWQoKTtcbiAgfVxuXG4gIHB1YmxpYyB0b2dnbGVNdXRlKCk6IGJvb2xlYW4ge1xuICAgIHRoaXMubWFuYWdlci51bmxvY2soKTtcbiAgICB0aGlzLm1hbmFnZXIudG9nZ2xlTXV0ZSgpO1xuICAgIGlmICghdGhpcy5tYW5hZ2VyLmlzTXV0ZWQoKSAmJiAhdGhpcy5iZ21TdGFydGVkKSB7XG4gICAgICB0aGlzLmJnbVN0YXJ0ZWQgPSB0cnVlO1xuICAgICAgdGhpcy5tYW5hZ2VyLnBsYXlCZ20oJ2JnbScsIHsgbG9vcDogdHJ1ZSwgdm9sdW1lOiAwLjM0LCBmYWRlTXM6IDQwMCB9KTtcbiAgICB9XG4gICAgcmV0dXJuIHRoaXMubWFuYWdlci5pc011dGVkKCk7XG4gIH1cblxuICBwdWJsaWMgcGxheVB1bHNlKGRpcmVjdGlvbjogLTEgfCAxKTogdm9pZCB7XG4gICAgdGhpcy5tYW5hZ2VyLnBsYXlTZngoZGlyZWN0aW9uIDwgMCA/ICdwdWxzZV9kb3duJyA6ICdwdWxzZV91cCcsIHtcbiAgICAgIHZvbHVtZTogMC42NSxcbiAgICAgIGppdHRlcjogMC4wNixcbiAgICAgIG1pbkdhcE1zOiA0NSxcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5RGVsaXZlcigpOiB2b2lkIHtcbiAgICB0aGlzLm1hbmFnZXIucGxheVNmeCgnZGVsaXZlcicsIHsgdm9sdW1lOiAwLjQ1LCBqaXR0ZXI6IDAuMDgsIG1pbkdhcE1zOiA1NSB9KTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5Q2xhbXAoYWN0aXZlOiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy5tYW5hZ2VyLnBsYXlTZngoYWN0aXZlID8gJ2NsYW1wX29uJyA6ICdjbGFtcF9vZmYnLCB7XG4gICAgICB2b2x1bWU6IDAuNzIsXG4gICAgICBqaXR0ZXI6IDAuMDQsXG4gICAgICBtaW5HYXBNczogNTAsXG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgcGxheVJoeXRobShwZXJmZWN0OiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy5tYW5hZ2VyLnBsYXlTZngocGVyZmVjdCA/ICdyaHl0aG1fcGVyZmVjdCcgOiAncmh5dGhtX21pc3MnLCB7XG4gICAgICB2b2x1bWU6IHBlcmZlY3QgPyAwLjc1IDogMC41LFxuICAgICAgcmF0ZTogcGVyZmVjdCA/IDEuMCA6IDAuOTYsXG4gICAgICBtaW5HYXBNczogNzAsXG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgcGxheUV2ZW50QWxlcnQoaXNTdHJlc3M6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLm1hbmFnZXIucGxheVNmeChpc1N0cmVzcyA/ICdzdHJlc3Nfc3Bpa2UnIDogJ2V2ZW50X2FsZXJ0Jywge1xuICAgICAgdm9sdW1lOiBpc1N0cmVzcyA/IDAuODIgOiAwLjY4LFxuICAgICAgbWluR2FwTXM6IDEyMCxcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5V2FybmluZ1RpY2soKTogdm9pZCB7XG4gICAgdGhpcy5tYW5hZ2VyLnBsYXlTZngoJ3dhcm5pbmdfdGljaycsIHsgdm9sdW1lOiAwLjQ1LCBtaW5HYXBNczogNjUwIH0pO1xuICB9XG5cbiAgcHVibGljIHBsYXlDbGljaygpOiB2b2lkIHtcbiAgICB0aGlzLm1hbmFnZXIucGxheVNmeCgndWlfY2xpY2snLCB7IHZvbHVtZTogMC41NSwgbWluR2FwTXM6IDQwIH0pO1xuICB9XG5cbiAgcHVibGljIGRpc3Bvc2UoKTogdm9pZCB7XG4gICAgdGhpcy5tYW5hZ2VyLmRpc3Bvc2UoKTtcbiAgfVxufVxuIiwgImltcG9ydCBQaGFzZXIgZnJvbSAncGhhc2VyJztcbmltcG9ydCB7XG4gIERBTkdFUl9NQVgsXG4gIERBTkdFUl9NSU4sXG4gIExPT1BfREVGUyxcbiAgUEFMRVRURSxcbiAgU0FGRV9NQVgsXG4gIFNBRkVfTUlOLFxufSBmcm9tICcuLi9jb25maWcnO1xuaW1wb3J0IHsgTGFiQXVkaW8gfSBmcm9tICcuLi9hdWRpbyc7XG5pbXBvcnQgeyBFbmRvY3JpbmVTaW11bGF0aW9uIH0gZnJvbSAnLi4vc2ltdWxhdGlvbic7XG5pbXBvcnQgeyBIb3Jtb25lQ2Fwc3VsZSwgUmh5dGhtRmVlZGJhY2sgfSBmcm9tICcuLi90eXBlcyc7XG5cbmludGVyZmFjZSBWZWMyIHtcbiAgeDogbnVtYmVyO1xuICB5OiBudW1iZXI7XG59XG5cbmludGVyZmFjZSBMb29wTGF5b3V0IHtcbiAgeDogbnVtYmVyO1xuICB5OiBudW1iZXI7XG4gIHc6IG51bWJlcjtcbiAgaDogbnVtYmVyO1xuICBoZWFkZXJZOiBudW1iZXI7XG4gIGZ1bGNydW1ZOiBudW1iZXI7XG4gIGdhdWdlWDogbnVtYmVyO1xuICBnYXVnZVk6IG51bWJlcjtcbiAgZ2F1Z2VXOiBudW1iZXI7XG4gIGdhdWdlSDogbnVtYmVyO1xuICBjbGFtcFg6IG51bWJlcjtcbiAgY2xhbXBZOiBudW1iZXI7XG4gIGNsYW1wUmFkaXVzOiBudW1iZXI7XG4gIGJ0blk6IG51bWJlcjtcbiAgYnRuVzogbnVtYmVyO1xuICBidG5IOiBudW1iZXI7XG4gIGRvd25CdG5YOiBudW1iZXI7XG4gIHVwQnRuWDogbnVtYmVyO1xuICBsZWZ0VmVzc2VsUHRzOiBbVmVjMiwgVmVjMiwgVmVjMiwgVmVjMl07XG4gIHJpZ2h0VmVzc2VsUHRzOiBbVmVjMiwgVmVjMiwgVmVjMiwgVmVjMl07XG4gIGNlbnRlclZlc3NlbFB0czogW1ZlYzIsIFZlYzIsIFZlYzIsIFZlYzJdO1xufVxuXG5pbnRlcmZhY2UgQm9hcmRMYXlvdXQge1xuICB3OiBudW1iZXI7XG4gIGg6IG51bWJlcjtcbiAgY29tcGFjdDogYm9vbGVhbjtcbiAgdG9wQmFySDogbnVtYmVyO1xuICBib3R0b21CYXJIOiBudW1iZXI7XG4gIHN0YWJpbGl0eVJlY3Q6IHsgeDogbnVtYmVyOyB5OiBudW1iZXI7IHc6IG51bWJlcjsgaDogbnVtYmVyIH07XG4gIGV2ZW50UmVjdDogeyB4OiBudW1iZXI7IHk6IG51bWJlcjsgdzogbnVtYmVyOyBoOiBudW1iZXIgfTtcbiAgc2NvcmVSZWN0OiB7IHg6IG51bWJlcjsgeTogbnVtYmVyOyB3OiBudW1iZXI7IGg6IG51bWJlciB9O1xuICBtdXRlQ2VudGVyOiBWZWMyO1xuICByaHl0aG1DZW50ZXI6IFZlYzI7XG4gIHJoeXRobVJhZGl1czogbnVtYmVyO1xuICByaHl0aG1IaXRSZWN0OiB7IHg6IG51bWJlcjsgeTogbnVtYmVyOyB3OiBudW1iZXI7IGg6IG51bWJlciB9O1xuICBsb29wczogTG9vcExheW91dFtdO1xufVxuXG5pbnRlcmZhY2UgTG9vcFZpc3VhbFJlZnMge1xuICBnbGFuZFNwcml0ZTogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICB0aXRsZVRleHQ6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICB2YWx1ZVRleHQ6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBjbGFtcFNwcml0ZTogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBjbGFtcExhYmVsOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgY2xhbXBab25lOiBQaGFzZXIuR2FtZU9iamVjdHMuWm9uZTtcbiAgZG93blpvbmU6IFBoYXNlci5HYW1lT2JqZWN0cy5ab25lO1xuICB1cFpvbmU6IFBoYXNlci5HYW1lT2JqZWN0cy5ab25lO1xuICBkb3duTGFiZWw6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICB1cExhYmVsOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgZG93blN1YkxhYmVsOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgdXBTdWJMYWJlbDogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIGRvd25QcmVzc0FuaW06IG51bWJlcjtcbiAgdXBQcmVzc0FuaW06IG51bWJlcjtcbiAgY2xhbXBQcmVzc0FuaW06IG51bWJlcjtcbn1cblxuaW50ZXJmYWNlIEZsb2F0aW5nTm90ZSB7XG4gIHRleHQ6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICB2eTogbnVtYmVyO1xuICBsaWZlOiBudW1iZXI7XG4gIG1heExpZmU6IG51bWJlcjtcbn1cblxuZnVuY3Rpb24gY3ViaWNCZXppZXIocDA6IFZlYzIsIHAxOiBWZWMyLCBwMjogVmVjMiwgcDM6IFZlYzIsIHQ6IG51bWJlcik6IFZlYzIge1xuICBjb25zdCB1ID0gMSAtIHQ7XG4gIGNvbnN0IHR0ID0gdCAqIHQ7XG4gIGNvbnN0IHV1ID0gdSAqIHU7XG4gIGNvbnN0IHV1dSA9IHV1ICogdTtcbiAgY29uc3QgdHR0ID0gdHQgKiB0O1xuICByZXR1cm4ge1xuICAgIHg6IHV1dSAqIHAwLnggKyAzICogdXUgKiB0ICogcDEueCArIDMgKiB1ICogdHQgKiBwMi54ICsgdHR0ICogcDMueCxcbiAgICB5OiB1dXUgKiBwMC55ICsgMyAqIHV1ICogdCAqIHAxLnkgKyAzICogdSAqIHR0ICogcDIueSArIHR0dCAqIHAzLnksXG4gIH07XG59XG5cbmZ1bmN0aW9uIGN1YmljQmV6aWVyVGFuZ2VudChwMDogVmVjMiwgcDE6IFZlYzIsIHAyOiBWZWMyLCBwMzogVmVjMiwgdDogbnVtYmVyKTogVmVjMiB7XG4gIGNvbnN0IHUgPSAxIC0gdDtcbiAgcmV0dXJuIHtcbiAgICB4OlxuICAgICAgMyAqIHUgKiB1ICogKHAxLnggLSBwMC54KSArXG4gICAgICA2ICogdSAqIHQgKiAocDIueCAtIHAxLngpICtcbiAgICAgIDMgKiB0ICogdCAqIChwMy54IC0gcDIueCksXG4gICAgeTpcbiAgICAgIDMgKiB1ICogdSAqIChwMS55IC0gcDAueSkgK1xuICAgICAgNiAqIHUgKiB0ICogKHAyLnkgLSBwMS55KSArXG4gICAgICAzICogdCAqIHQgKiAocDMueSAtIHAyLnkpLFxuICB9O1xufVxuXG5leHBvcnQgY2xhc3MgQm9hcmRTY2VuZSBleHRlbmRzIFBoYXNlci5TY2VuZSB7XG4gIHB1YmxpYyBzaW0hOiBFbmRvY3JpbmVTaW11bGF0aW9uO1xuICBwdWJsaWMgYXVkaW8hOiBMYWJBdWRpbztcbiAgcHVibGljIG9uUmVhZHk/OiAoKSA9PiB2b2lkO1xuICBwdWJsaWMgb25HYW1lT3ZlclVJPzogKGNhdXNlOiBzdHJpbmcpID0+IHZvaWQ7XG4gIHB1YmxpYyBvblJlY29yZFVwZGF0ZT86IChiZXN0U2NvcmU6IG51bWJlciwgYmVzdFNoaWZ0OiBudW1iZXIpID0+IHZvaWQ7XG5cbiAgcHJpdmF0ZSBpc0NvYXJzZVBvaW50ZXIgPSBmYWxzZTtcbiAgcHJpdmF0ZSBsYXlvdXQhOiBCb2FyZExheW91dDtcblxuICBwcml2YXRlIGJnSW1hZ2UhOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHByaXZhdGUgYm9hcmRHZnghOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgZnhHZnghOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG5cbiAgcHJpdmF0ZSBsb29wUmVmczogTG9vcFZpc3VhbFJlZnNbXSA9IFtdO1xuICBwcml2YXRlIGNhcHN1bGVTcHJpdGVzID0gbmV3IE1hcDxudW1iZXIsIFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZT4oKTtcbiAgcHJpdmF0ZSBmbG9hdGluZ05vdGVzOiBGbG9hdGluZ05vdGVbXSA9IFtdO1xuXG4gIC8vIFRvcCBIVUQgdGV4dCByZWZzXG4gIHByaXZhdGUgc3RhYmlsaXR5VGl0bGVUZXh0ITogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHByaXZhdGUgc3RhYmlsaXR5VmFsVGV4dCE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBwcml2YXRlIGV2ZW50VGl0bGVUZXh0ITogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHByaXZhdGUgZXZlbnRTdWJUZXh0ITogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHByaXZhdGUgc2NvcmVUZXh0ITogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHByaXZhdGUgc2hpZnRUZXh0ITogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHByaXZhdGUgbXV0ZVRleHQhOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgcHJpdmF0ZSBtdXRlWm9uZSE6IFBoYXNlci5HYW1lT2JqZWN0cy5ab25lO1xuXG4gIC8vIFJoeXRobSBIVUQgcmVmc1xuICBwcml2YXRlIHJoeXRobUxhYmVsVGV4dCE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBwcml2YXRlIHJoeXRobVN0cmVha1RleHQhOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgcHJpdmF0ZSByaHl0aG1GZWVkYmFja1RleHQhOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgcHJpdmF0ZSByaHl0aG1ab25lITogUGhhc2VyLkdhbWVPYmplY3RzLlpvbmU7XG5cbiAgcHJpdmF0ZSBzY3JlZW5TaGFrZVRpbWVyID0gMDtcbiAgcHJpdmF0ZSByaHl0aG1QdWxzZVNjYWxlID0gMTtcbiAgcHJpdmF0ZSBwcmV2R2FtZXBhZEJ1dHRvbnM6IGJvb2xlYW5bXSA9IFtdO1xuXG4gIHByaXZhdGUgcmVzaXplSGFuZGxlcj86IChnYW1lU2l6ZTogUGhhc2VyLlN0cnVjdHMuU2l6ZSkgPT4gdm9pZDtcbiAgcHJpdmF0ZSBrZXlIYW5kbGVyczogQXJyYXk8eyBldmVudDogc3RyaW5nOyBmbjogKCkgPT4gdm9pZCB9PiA9IFtdO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHN1cGVyKHsga2V5OiAnQm9hcmRTY2VuZScgfSk7XG4gIH1cblxuICBwdWJsaWMgcHJlbG9hZCgpOiB2b2lkIHtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2xhYl9ib2FyZCcsICdhc3NldHMvYmFja2dyb3VuZHMvbGFiX2JvYXJkLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnZ2xhbmRfcGFuY3JlYXMnLCAnYXNzZXRzL3Nwcml0ZXMvZ2xhbmRfcGFuY3JlYXMucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdnbGFuZF9wYXJhdGh5cm9pZCcsICdhc3NldHMvc3ByaXRlcy9nbGFuZF9wYXJhdGh5cm9pZC5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2dsYW5kX3RoeXJvaWQnLCAnYXNzZXRzL3Nwcml0ZXMvZ2xhbmRfdGh5cm9pZC5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2NsYW1wX3ZhbHZlJywgJ2Fzc2V0cy9zcHJpdGVzL2NsYW1wX3ZhbHZlLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnY2Fwc3VsZV9sZXR0ZXInLCAnYXNzZXRzL3Nwcml0ZXMvY2Fwc3VsZV9sZXR0ZXIucG5nJyk7XG4gIH1cblxuICBwdWJsaWMgY3JlYXRlKCk6IHZvaWQge1xuICAgIHRoaXMuaXNDb2Fyc2VQb2ludGVyID1cbiAgICAgIHR5cGVvZiB3aW5kb3cgIT09ICd1bmRlZmluZWQnICYmXG4gICAgICB3aW5kb3cubWF0Y2hNZWRpYT8uKCcocG9pbnRlcjogY29hcnNlKScpLm1hdGNoZXM7XG5cbiAgICB0aGlzLmNhcHN1bGVTcHJpdGVzLmNsZWFyKCk7XG4gICAgdGhpcy5mbG9hdGluZ05vdGVzID0gW107XG4gICAgdGhpcy5sb29wUmVmcyA9IFtdO1xuICAgIHRoaXMuc2NyZWVuU2hha2VUaW1lciA9IDA7XG4gICAgdGhpcy5yaHl0aG1QdWxzZVNjYWxlID0gMTtcbiAgICB0aGlzLnByZXZHYW1lcGFkQnV0dG9ucyA9IFtdO1xuXG4gICAgLy8gQmFja2dyb3VuZCBpbWFnZVxuICAgIHRoaXMuYmdJbWFnZSA9IHRoaXMuYWRkLmltYWdlKDAsIDAsICdsYWJfYm9hcmQnKS5zZXRPcmlnaW4oMC41LCAwLjUpLnNldERlcHRoKDApO1xuXG4gICAgLy8gTWFpbiB2ZWN0b3IgbGF5ZXIgKGNhcmRzLCBnYXVnZXMsIGN1cnZlZCB2ZXNzZWxzLCBmdWxjcnVtIGJlYW1zLCBIVUQgYmFycylcbiAgICB0aGlzLmJvYXJkR2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCgyKTtcblxuICAgIC8vIFRvcCBGWCBsYXllciAocmlwcGxlcywgZG9taW5vIGFyY3MsIGFycml2YWwgcmluZ3MsIHJoeXRobSByaW5nKVxuICAgIHRoaXMuZnhHZnggPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDEyKTtcblxuICAgIC8vIENyZWF0ZSBpbnRlcmFjdGl2ZSBvYmplY3RzICYgbGFiZWxzIGZvciBlYWNoIG9mIHRoZSAzIGxvb3BzXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBMT09QX0RFRlMubGVuZ3RoOyBpKyspIHtcbiAgICAgIGNvbnN0IGRlZiA9IExPT1BfREVGU1tpXTtcblxuICAgICAgY29uc3QgZ2xhbmRTcHJpdGUgPSB0aGlzLmFkZFxuICAgICAgICAuaW1hZ2UoMCwgMCwgZGVmLmdsYW5kVGV4dHVyZSlcbiAgICAgICAgLnNldE9yaWdpbigwLjUsIDAuNSlcbiAgICAgICAgLnNldERlcHRoKDYpO1xuXG4gICAgICBjb25zdCB0aXRsZVRleHQgPSB0aGlzLmFkZFxuICAgICAgICAudGV4dCgwLCAwLCBkZWYudGl0bGUsIHtcbiAgICAgICAgICBmb250RmFtaWx5OiAnVmFyZWxhUm91bmQsIHNhbnMtc2VyaWYnLFxuICAgICAgICAgIGZvbnRTaXplOiAnMThweCcsXG4gICAgICAgICAgY29sb3I6IFBBTEVUVEUuaW5rSGV4LFxuICAgICAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgICB9KVxuICAgICAgICAuc2V0T3JpZ2luKDAsIDAuNSlcbiAgICAgICAgLnNldERlcHRoKDcpO1xuXG4gICAgICBjb25zdCB2YWx1ZVRleHQgPSB0aGlzLmFkZFxuICAgICAgICAudGV4dCgwLCAwLCAnMTAwIG1nL2RMJywge1xuICAgICAgICAgIGZvbnRGYW1pbHk6ICdTcGFjZU1vbm8sIG1vbm9zcGFjZScsXG4gICAgICAgICAgZm9udFNpemU6ICcxNXB4JyxcbiAgICAgICAgICBjb2xvcjogUEFMRVRURS5pbmtIZXgsXG4gICAgICAgIH0pXG4gICAgICAgIC5zZXRPcmlnaW4oMSwgMC41KVxuICAgICAgICAuc2V0RGVwdGgoNyk7XG5cbiAgICAgIGNvbnN0IGNsYW1wU3ByaXRlID0gdGhpcy5hZGRcbiAgICAgICAgLmltYWdlKDAsIDAsICdjbGFtcF92YWx2ZScpXG4gICAgICAgIC5zZXRPcmlnaW4oMC41LCAwLjUpXG4gICAgICAgIC5zZXREZXB0aCg5KTtcblxuICAgICAgY29uc3QgY2xhbXBMYWJlbCA9IHRoaXMuYWRkXG4gICAgICAgIC50ZXh0KDAsIDAsICdDTEFNUCcsIHtcbiAgICAgICAgICBmb250RmFtaWx5OiAnU3BhY2VNb25vLCBtb25vc3BhY2UnLFxuICAgICAgICAgIGZvbnRTaXplOiAnMTFweCcsXG4gICAgICAgICAgY29sb3I6IFBBTEVUVEUuaW5rSGV4LFxuICAgICAgICB9KVxuICAgICAgICAuc2V0T3JpZ2luKDAuNSwgMC41KVxuICAgICAgICAuc2V0RGVwdGgoMTApO1xuXG4gICAgICBjb25zdCBjbGFtcFpvbmUgPSB0aGlzLmFkZFxuICAgICAgICAuem9uZSgwLCAwLCA2NCwgNjQpXG4gICAgICAgIC5zZXRJbnRlcmFjdGl2ZSh7IHVzZUhhbmRDdXJzb3I6IHRydWUgfSlcbiAgICAgICAgLnNldERlcHRoKDE1KTtcbiAgICAgIGNsYW1wWm9uZS5vbigncG9pbnRlcmRvd24nLCAoKSA9PiB7XG4gICAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgICAgdGhpcy5oYW5kbGVDbGFtcENsaWNrKGkpO1xuICAgICAgfSk7XG5cbiAgICAgIGNvbnN0IGRvd25ab25lID0gdGhpcy5hZGRcbiAgICAgICAgLnpvbmUoMCwgMCwgMTIwLCA1NClcbiAgICAgICAgLnNldEludGVyYWN0aXZlKHsgdXNlSGFuZEN1cnNvcjogdHJ1ZSB9KVxuICAgICAgICAuc2V0RGVwdGgoMTUpO1xuICAgICAgZG93blpvbmUub24oJ3BvaW50ZXJkb3duJywgKCkgPT4ge1xuICAgICAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICAgIHRoaXMuaGFuZGxlUHVsc2VDbGljayhpLCAtMSk7XG4gICAgICB9KTtcblxuICAgICAgY29uc3QgdXBab25lID0gdGhpcy5hZGRcbiAgICAgICAgLnpvbmUoMCwgMCwgMTIwLCA1NClcbiAgICAgICAgLnNldEludGVyYWN0aXZlKHsgdXNlSGFuZEN1cnNvcjogdHJ1ZSB9KVxuICAgICAgICAuc2V0RGVwdGgoMTUpO1xuICAgICAgdXBab25lLm9uKCdwb2ludGVyZG93bicsICgpID0+IHtcbiAgICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgICB0aGlzLmhhbmRsZVB1bHNlQ2xpY2soaSwgMSk7XG4gICAgICB9KTtcblxuICAgICAgY29uc3QgZG93bkxhYmVsID0gdGhpcy5hZGRcbiAgICAgICAgLnRleHQoMCwgMCwgYFx1MjVCQyAke2RlZi5kb3duSG9ybW9uZS5zaG9ydE5hbWV9YCwge1xuICAgICAgICAgIGZvbnRGYW1pbHk6ICdTcGFjZU1vbm8sIG1vbm9zcGFjZScsXG4gICAgICAgICAgZm9udFNpemU6ICcxM3B4JyxcbiAgICAgICAgICBjb2xvcjogJyNmZmZmZmYnLFxuICAgICAgICB9KVxuICAgICAgICAuc2V0T3JpZ2luKDAuNSwgMC41KVxuICAgICAgICAuc2V0RGVwdGgoMTEpO1xuXG4gICAgICBjb25zdCB1cExhYmVsID0gdGhpcy5hZGRcbiAgICAgICAgLnRleHQoMCwgMCwgYFx1MjVCMiAke2RlZi51cEhvcm1vbmUuc2hvcnROYW1lfWAsIHtcbiAgICAgICAgICBmb250RmFtaWx5OiAnU3BhY2VNb25vLCBtb25vc3BhY2UnLFxuICAgICAgICAgIGZvbnRTaXplOiAnMTNweCcsXG4gICAgICAgICAgY29sb3I6ICcjZmZmZmZmJyxcbiAgICAgICAgfSlcbiAgICAgICAgLnNldE9yaWdpbigwLjUsIDAuNSlcbiAgICAgICAgLnNldERlcHRoKDExKTtcblxuICAgICAgY29uc3QgZG93blN1YkxhYmVsID0gdGhpcy5hZGRcbiAgICAgICAgLnRleHQoMCwgMCwgdGhpcy5pc0NvYXJzZVBvaW50ZXIgPyAnTE9XRVInIDogYFske2RlZi5kb3duSG9ybW9uZS5rZXlIaW50fV0gTE9XRVJgLCB7XG4gICAgICAgICAgZm9udEZhbWlseTogJ1ZhcmVsYVJvdW5kLCBzYW5zLXNlcmlmJyxcbiAgICAgICAgICBmb250U2l6ZTogJzExcHgnLFxuICAgICAgICAgIGNvbG9yOiAnI2ZmZmZmZicsXG4gICAgICAgIH0pXG4gICAgICAgIC5zZXRPcmlnaW4oMC41LCAwLjUpXG4gICAgICAgIC5zZXRBbHBoYSgwLjkyKVxuICAgICAgICAuc2V0RGVwdGgoMTEpO1xuXG4gICAgICBjb25zdCB1cFN1YkxhYmVsID0gdGhpcy5hZGRcbiAgICAgICAgLnRleHQoMCwgMCwgdGhpcy5pc0NvYXJzZVBvaW50ZXIgPyAnUkFJU0UnIDogYFske2RlZi51cEhvcm1vbmUua2V5SGludH1dIFJBSVNFYCwge1xuICAgICAgICAgIGZvbnRGYW1pbHk6ICdWYXJlbGFSb3VuZCwgc2Fucy1zZXJpZicsXG4gICAgICAgICAgZm9udFNpemU6ICcxMXB4JyxcbiAgICAgICAgICBjb2xvcjogJyNmZmZmZmYnLFxuICAgICAgICB9KVxuICAgICAgICAuc2V0T3JpZ2luKDAuNSwgMC41KVxuICAgICAgICAuc2V0QWxwaGEoMC45MilcbiAgICAgICAgLnNldERlcHRoKDExKTtcblxuICAgICAgdGhpcy5sb29wUmVmcy5wdXNoKHtcbiAgICAgICAgZ2xhbmRTcHJpdGUsXG4gICAgICAgIHRpdGxlVGV4dCxcbiAgICAgICAgdmFsdWVUZXh0LFxuICAgICAgICBjbGFtcFNwcml0ZSxcbiAgICAgICAgY2xhbXBMYWJlbCxcbiAgICAgICAgY2xhbXBab25lLFxuICAgICAgICBkb3duWm9uZSxcbiAgICAgICAgdXBab25lLFxuICAgICAgICBkb3duTGFiZWwsXG4gICAgICAgIHVwTGFiZWwsXG4gICAgICAgIGRvd25TdWJMYWJlbCxcbiAgICAgICAgdXBTdWJMYWJlbCxcbiAgICAgICAgZG93blByZXNzQW5pbTogMCxcbiAgICAgICAgdXBQcmVzc0FuaW06IDAsXG4gICAgICAgIGNsYW1wUHJlc3NBbmltOiAwLFxuICAgICAgfSk7XG4gICAgfVxuXG4gICAgLy8gVG9wIEhVRCB0ZXh0IGVsZW1lbnRzXG4gICAgdGhpcy5zdGFiaWxpdHlUaXRsZVRleHQgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoMCwgMCwgJ0hPTUVPU1RBU0lTJywge1xuICAgICAgICBmb250RmFtaWx5OiAnU3BhY2VNb25vLCBtb25vc3BhY2UnLFxuICAgICAgICBmb250U2l6ZTogJzExcHgnLFxuICAgICAgICBjb2xvcjogUEFMRVRURS5pbmtTb2Z0SGV4LFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMCwgMC41KVxuICAgICAgLnNldERlcHRoKDE0KTtcblxuICAgIHRoaXMuc3RhYmlsaXR5VmFsVGV4dCA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgwLCAwLCAnMTAwJScsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ1NwYWNlTW9ubywgbW9ub3NwYWNlJyxcbiAgICAgICAgZm9udFNpemU6ICcxM3B4JyxcbiAgICAgICAgY29sb3I6IFBBTEVUVEUuaW5rSGV4LFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMSwgMC41KVxuICAgICAgLnNldERlcHRoKDE0KTtcblxuICAgIHRoaXMuZXZlbnRUaXRsZVRleHQgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoMCwgMCwgJ0hPTUVPU1RBU0lTIFNURUFEWScsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ1NwYWNlTW9ubywgbW9ub3NwYWNlJyxcbiAgICAgICAgZm9udFNpemU6ICcxM3B4JyxcbiAgICAgICAgY29sb3I6IFBBTEVUVEUuaW5rSGV4LFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41LCAwLjUpXG4gICAgICAuc2V0RGVwdGgoMTQpO1xuXG4gICAgdGhpcy5ldmVudFN1YlRleHQgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoMCwgMCwgJ0tlZXAgYWxsIDMgbWV0cmljcyBpbnNpZGUgdGhlIGdyZWVuIHJhaWxzJywge1xuICAgICAgICBmb250RmFtaWx5OiAnVmFyZWxhUm91bmQsIHNhbnMtc2VyaWYnLFxuICAgICAgICBmb250U2l6ZTogJzEycHgnLFxuICAgICAgICBjb2xvcjogUEFMRVRURS5pbmtTb2Z0SGV4LFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41LCAwLjUpXG4gICAgICAuc2V0RGVwdGgoMTQpO1xuXG4gICAgdGhpcy5zY29yZVRleHQgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoMCwgMCwgJzAnLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdTcGFjZU1vbm8sIG1vbm9zcGFjZScsXG4gICAgICAgIGZvbnRTaXplOiAnMTdweCcsXG4gICAgICAgIGNvbG9yOiBQQUxFVFRFLmlua0hleCxcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDEsIDAuNSlcbiAgICAgIC5zZXREZXB0aCgxNCk7XG5cbiAgICB0aGlzLnNoaWZ0VGV4dCA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgwLCAwLCAnU0hJRlQgMScsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ1NwYWNlTW9ubywgbW9ub3NwYWNlJyxcbiAgICAgICAgZm9udFNpemU6ICcxMXB4JyxcbiAgICAgICAgY29sb3I6ICcjMmM3NzVmJyxcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDEsIDAuNSlcbiAgICAgIC5zZXREZXB0aCgxNCk7XG5cbiAgICB0aGlzLm11dGVUZXh0ID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KDAsIDAsIHRoaXMuYXVkaW8uaXNNdXRlZCgpID8gJ01VVEUnIDogJ1NGWCcsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ1NwYWNlTW9ubywgbW9ub3NwYWNlJyxcbiAgICAgICAgZm9udFNpemU6ICcxMXB4JyxcbiAgICAgICAgY29sb3I6IFBBTEVUVEUuaW5rSGV4LFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41LCAwLjUpXG4gICAgICAuc2V0RGVwdGgoMTQpO1xuXG4gICAgdGhpcy5tdXRlWm9uZSA9IHRoaXMuYWRkXG4gICAgICAuem9uZSgwLCAwLCA0OCwgNDgpXG4gICAgICAuc2V0SW50ZXJhY3RpdmUoeyB1c2VIYW5kQ3Vyc29yOiB0cnVlIH0pXG4gICAgICAuc2V0RGVwdGgoMTYpO1xuICAgIHRoaXMubXV0ZVpvbmUub24oJ3BvaW50ZXJkb3duJywgKCkgPT4ge1xuICAgICAgY29uc3QgbXV0ZWQgPSB0aGlzLmF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgICAgIHRoaXMubXV0ZVRleHQuc2V0VGV4dChtdXRlZCA/ICdNVVRFJyA6ICdTRlgnKTtcbiAgICAgIGlmICghbXV0ZWQpIHRoaXMuYXVkaW8ucGxheUNsaWNrKCk7XG4gICAgfSk7XG5cbiAgICAvLyBSaHl0aG0gQmVhdCBSaW5nIGludGVyYWN0aXZlIHdpZGdldFxuICAgIHRoaXMucmh5dGhtTGFiZWxUZXh0ID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KDAsIDAsIHRoaXMuaXNDb2Fyc2VQb2ludGVyID8gJ1RBUCBPTiBCRUFUJyA6ICdTWU5DIEJFQVQgW1NQQUNFXScsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ1NwYWNlTW9ubywgbW9ub3NwYWNlJyxcbiAgICAgICAgZm9udFNpemU6ICcxMnB4JyxcbiAgICAgICAgY29sb3I6IFBBTEVUVEUuaW5rSGV4LFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41LCAwLjUpXG4gICAgICAuc2V0RGVwdGgoMTQpO1xuXG4gICAgdGhpcy5yaHl0aG1TdHJlYWtUZXh0ID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KDAsIDAsICdTVFJFQUsgeDAnLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdTcGFjZU1vbm8sIG1vbm9zcGFjZScsXG4gICAgICAgIGZvbnRTaXplOiAnMTFweCcsXG4gICAgICAgIGNvbG9yOiAnIzY3NTdiOCcsXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUsIDAuNSlcbiAgICAgIC5zZXREZXB0aCgxNCk7XG5cbiAgICB0aGlzLnJoeXRobUZlZWRiYWNrVGV4dCA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgwLCAwLCAnJywge1xuICAgICAgICBmb250RmFtaWx5OiAnU3BhY2VNb25vLCBtb25vc3BhY2UnLFxuICAgICAgICBmb250U2l6ZTogJzEzcHgnLFxuICAgICAgICBjb2xvcjogJyMyMzgyNjInLFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41LCAwLjUpXG4gICAgICAuc2V0RGVwdGgoMTUpO1xuXG4gICAgdGhpcy5yaHl0aG1ab25lID0gdGhpcy5hZGRcbiAgICAgIC56b25lKDAsIDAsIDIyMCwgNjQpXG4gICAgICAuc2V0SW50ZXJhY3RpdmUoeyB1c2VIYW5kQ3Vyc29yOiB0cnVlIH0pXG4gICAgICAuc2V0RGVwdGgoMTYpO1xuICAgIHRoaXMucmh5dGhtWm9uZS5vbigncG9pbnRlcmRvd24nLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICB0aGlzLmhhbmRsZVJoeXRobVRhcCgpO1xuICAgIH0pO1xuXG4gICAgLy8gQmluZCBzaW11bGF0aW9uIGF1ZGlvL3Zpc3VhbCBjYWxsYmFja3NcbiAgICB0aGlzLnNpbS5zZXRDYWxsYmFja3Moe1xuICAgICAgb25QdWxzZVNlbnQ6IChsb29wSWR4LCBkaXIpID0+IHtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5UHVsc2UoZGlyKTtcbiAgICAgICAgY29uc3QgcmVmID0gdGhpcy5sb29wUmVmc1tsb29wSWR4XTtcbiAgICAgICAgaWYgKHJlZikge1xuICAgICAgICAgIGlmIChkaXIgPCAwKSByZWYuZG93blByZXNzQW5pbSA9IDE7XG4gICAgICAgICAgZWxzZSByZWYudXBQcmVzc0FuaW0gPSAxO1xuICAgICAgICB9XG4gICAgICB9LFxuICAgICAgb25DYXBzdWxlRGVsaXZlcmVkOiAobG9vcElkeCwgY2Fwc3VsZSkgPT4ge1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXlEZWxpdmVyKCk7XG4gICAgICAgIGNvbnN0IGxheSA9IHRoaXMubGF5b3V0Py5sb29wc1tsb29wSWR4XTtcbiAgICAgICAgaWYgKGxheSAmJiAhY2Fwc3VsZS5pc0Rpc3R1cmJhbmNlKSB7XG4gICAgICAgICAgY29uc3Qgc2lnbiA9IGNhcHN1bGUuZGlyZWN0aW9uIDwgMCA/ICdcdTI1QkMnIDogJ1x1MjVCMic7XG4gICAgICAgICAgdGhpcy5zcGF3bkZsb2F0aW5nTm90ZShcbiAgICAgICAgICAgIGxheS5nYXVnZVggKyBsYXkuZ2F1Z2VXICogMC41LFxuICAgICAgICAgICAgbGF5LmdhdWdlWSAtIDgsXG4gICAgICAgICAgICBzaWduLFxuICAgICAgICAgICAgY2Fwc3VsZS5jb2xvckhleFxuICAgICAgICAgICk7XG4gICAgICAgIH1cbiAgICAgIH0sXG4gICAgICBvbkNsYW1wVG9nZ2xlOiAobG9vcElkeCwgYWN0aXZlKSA9PiB7XG4gICAgICAgIHRoaXMuYXVkaW8ucGxheUNsYW1wKGFjdGl2ZSk7XG4gICAgICAgIGNvbnN0IHJlZiA9IHRoaXMubG9vcFJlZnNbbG9vcElkeF07XG4gICAgICAgIGlmIChyZWYpIHJlZi5jbGFtcFByZXNzQW5pbSA9IDE7XG4gICAgICAgIGNvbnN0IGxheSA9IHRoaXMubGF5b3V0Py5sb29wc1tsb29wSWR4XTtcbiAgICAgICAgaWYgKGxheSkge1xuICAgICAgICAgIHRoaXMuc3Bhd25GbG9hdGluZ05vdGUoXG4gICAgICAgICAgICBsYXkuY2xhbXBYLFxuICAgICAgICAgICAgbGF5LmNsYW1wWSAtIDIyLFxuICAgICAgICAgICAgYWN0aXZlID8gJ1BJTkNIRUQhJyA6ICdSRUxFQVNFRCcsXG4gICAgICAgICAgICBhY3RpdmUgPyBQQUxFVFRFLmNsYW1wQWN0aXZlIDogUEFMRVRURS5zYWZlTWludFxuICAgICAgICAgICk7XG4gICAgICAgIH1cbiAgICAgIH0sXG4gICAgICBvblJoeXRobVRhcDogKHF1YWxpdHksIHN0cmVhaykgPT4ge1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXlSaHl0aG0ocXVhbGl0eSA9PT0gJ3BlcmZlY3QnIHx8IHF1YWxpdHkgPT09ICdnb29kJyk7XG4gICAgICAgIHRoaXMucmh5dGhtUHVsc2VTY2FsZSA9IHF1YWxpdHkgPT09ICdtaXNzJyA/IDAuOTIgOiAxLjIyO1xuICAgICAgICBpZiAodGhpcy5sYXlvdXQpIHtcbiAgICAgICAgICBjb25zdCBtc2cgPVxuICAgICAgICAgICAgcXVhbGl0eSA9PT0gJ3BlcmZlY3QnXG4gICAgICAgICAgICAgID8gYFBFUkZFQ1QhICs1JSAoeCR7c3RyZWFrfSlgXG4gICAgICAgICAgICAgIDogcXVhbGl0eSA9PT0gJ2dvb2QnXG4gICAgICAgICAgICAgID8gYFNZTkMhICsyJSAoeCR7c3RyZWFrfSlgXG4gICAgICAgICAgICAgIDogJ09GRiBCRUFUJztcbiAgICAgICAgICBjb25zdCBjb2wgPVxuICAgICAgICAgICAgcXVhbGl0eSA9PT0gJ3BlcmZlY3QnXG4gICAgICAgICAgICAgID8gUEFMRVRURS5zYWZlTWludFxuICAgICAgICAgICAgICA6IHF1YWxpdHkgPT09ICdnb29kJ1xuICAgICAgICAgICAgICA/IFBBTEVUVEUucmh5dGhtTGF2ZW5kZXJcbiAgICAgICAgICAgICAgOiBQQUxFVFRFLmRhbmdlckNvcmFsO1xuICAgICAgICAgIHRoaXMuc3Bhd25GbG9hdGluZ05vdGUoXG4gICAgICAgICAgICB0aGlzLmxheW91dC5yaHl0aG1DZW50ZXIueCxcbiAgICAgICAgICAgIHRoaXMubGF5b3V0LnJoeXRobUNlbnRlci55IC0gMjYsXG4gICAgICAgICAgICBtc2csXG4gICAgICAgICAgICBjb2xcbiAgICAgICAgICApO1xuICAgICAgICB9XG4gICAgICB9LFxuICAgICAgb25FdmVudFN0YXJ0OiAoZXZ0KSA9PiB7XG4gICAgICAgIGNvbnN0IGlzU3RyZXNzID0gZXZ0LnR5cGUgPT09ICdhZHJlbmFsaW5lX3NwaWtlJztcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5RXZlbnRBbGVydChpc1N0cmVzcyk7XG4gICAgICAgIGlmIChpc1N0cmVzcykgdGhpcy5zY3JlZW5TaGFrZVRpbWVyID0gMC40NTtcbiAgICAgIH0sXG4gICAgICBvbkV2ZW50UGhhc2VDaGFuZ2U6ICgpID0+IHtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5RXZlbnRBbGVydCh0cnVlKTtcbiAgICAgICAgdGhpcy5zY3JlZW5TaGFrZVRpbWVyID0gMC41NTtcbiAgICAgIH0sXG4gICAgICBvblNoaWZ0VXA6IChzaGlmdCkgPT4ge1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXlFdmVudEFsZXJ0KGZhbHNlKTtcbiAgICAgICAgdGhpcy5vblJlY29yZFVwZGF0ZT8uKHRoaXMuc2ltLmJlc3RTY29yZSwgdGhpcy5zaW0uYmVzdFNoaWZ0KTtcbiAgICAgICAgaWYgKHRoaXMubGF5b3V0KSB7XG4gICAgICAgICAgdGhpcy5zcGF3bkZsb2F0aW5nTm90ZShcbiAgICAgICAgICAgIHRoaXMubGF5b3V0LncgKiAwLjUsXG4gICAgICAgICAgICB0aGlzLmxheW91dC50b3BCYXJIICsgMjQsXG4gICAgICAgICAgICBgU0hJRlQgJHtzaGlmdH0gU1RBUlRFRCFgLFxuICAgICAgICAgICAgUEFMRVRURS5zYWZlTWludFxuICAgICAgICAgICk7XG4gICAgICAgIH1cbiAgICAgIH0sXG4gICAgICBvbkRhbmdlcldhcm5pbmc6ICgpID0+IHtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5V2FybmluZ1RpY2soKTtcbiAgICAgIH0sXG4gICAgICBvbkdhbWVPdmVyOiAoY2F1c2UpID0+IHtcbiAgICAgICAgdGhpcy5vblJlY29yZFVwZGF0ZT8uKHRoaXMuc2ltLmJlc3RTY29yZSwgdGhpcy5zaW0uYmVzdFNoaWZ0KTtcbiAgICAgICAgdGhpcy5vbkdhbWVPdmVyVUk/LihjYXVzZSk7XG4gICAgICB9LFxuICAgIH0pO1xuXG4gICAgLy8gS2V5Ym9hcmQgYmluZGluZ3NcbiAgICB0aGlzLmJpbmRLZXlzKCk7XG5cbiAgICAvLyBJbml0aWFsIHJlc3BvbnNpdmUgbGF5b3V0ICsgcmVzaXplIGxpc3RlbmVyXG4gICAgdGhpcy5hcHBseUxheW91dCh0aGlzLnNjYWxlLndpZHRoLCB0aGlzLnNjYWxlLmhlaWdodCk7XG4gICAgdGhpcy5yZXNpemVIYW5kbGVyID0gKGdhbWVTaXplOiBQaGFzZXIuU3RydWN0cy5TaXplKSA9PiB7XG4gICAgICB0aGlzLmFwcGx5TGF5b3V0KGdhbWVTaXplLndpZHRoLCBnYW1lU2l6ZS5oZWlnaHQpO1xuICAgIH07XG4gICAgdGhpcy5zY2FsZS5vbigncmVzaXplJywgdGhpcy5yZXNpemVIYW5kbGVyKTtcblxuICAgIHRoaXMuZXZlbnRzLm9uY2UoJ3NodXRkb3duJywgKCkgPT4ge1xuICAgICAgaWYgKHRoaXMucmVzaXplSGFuZGxlcikge1xuICAgICAgICB0aGlzLnNjYWxlLm9mZigncmVzaXplJywgdGhpcy5yZXNpemVIYW5kbGVyKTtcbiAgICAgIH1cbiAgICAgIGlmICh0aGlzLmlucHV0LmtleWJvYXJkKSB7XG4gICAgICAgIGZvciAoY29uc3QgaCBvZiB0aGlzLmtleUhhbmRsZXJzKSB7XG4gICAgICAgICAgdGhpcy5pbnB1dC5rZXlib2FyZC5vZmYoaC5ldmVudCwgaC5mbik7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICAgIHRoaXMua2V5SGFuZGxlcnMgPSBbXTtcbiAgICAgIGZvciAoY29uc3Qgc3Agb2YgdGhpcy5jYXBzdWxlU3ByaXRlcy52YWx1ZXMoKSkgc3AuZGVzdHJveSgpO1xuICAgICAgdGhpcy5jYXBzdWxlU3ByaXRlcy5jbGVhcigpO1xuICAgIH0pO1xuXG4gICAgLy8gTm90aWZ5IGhvc3QgdGhhdCBzY2VuZSBpcyByZWFkeSBzbyBTdGFydCBidXR0b24gZW5hYmxlc1xuICAgIHRoaXMub25SZWFkeT8uKCk7XG4gIH1cblxuICBwcml2YXRlIGJpbmRLZXlzKCk6IHZvaWQge1xuICAgIGNvbnN0IGtiID0gdGhpcy5pbnB1dC5rZXlib2FyZDtcbiAgICBpZiAoIWtiKSByZXR1cm47XG5cbiAgICBjb25zdCBhZGRLZXkgPSAoZXZlbnQ6IHN0cmluZywgZm46ICgpID0+IHZvaWQpID0+IHtcbiAgICAgIHRoaXMua2V5SGFuZGxlcnMucHVzaCh7IGV2ZW50LCBmbiB9KTtcbiAgICAgIGtiLm9uKGV2ZW50LCBmbik7XG4gICAgfTtcblxuICAgIGFkZEtleSgna2V5ZG93bi1RJywgKCkgPT4gdGhpcy5oYW5kbGVQdWxzZUNsaWNrKDAsIC0xKSk7XG4gICAgYWRkS2V5KCdrZXlkb3duLUEnLCAoKSA9PiB0aGlzLmhhbmRsZVB1bHNlQ2xpY2soMCwgMSkpO1xuICAgIGFkZEtleSgna2V5ZG93bi1XJywgKCkgPT4gdGhpcy5oYW5kbGVQdWxzZUNsaWNrKDEsIC0xKSk7XG4gICAgYWRkS2V5KCdrZXlkb3duLVMnLCAoKSA9PiB0aGlzLmhhbmRsZVB1bHNlQ2xpY2soMSwgMSkpO1xuICAgIGFkZEtleSgna2V5ZG93bi1FJywgKCkgPT4gdGhpcy5oYW5kbGVQdWxzZUNsaWNrKDIsIC0xKSk7XG4gICAgYWRkS2V5KCdrZXlkb3duLUQnLCAoKSA9PiB0aGlzLmhhbmRsZVB1bHNlQ2xpY2soMiwgMSkpO1xuICAgIGFkZEtleSgna2V5ZG93bi1PTkUnLCAoKSA9PiB0aGlzLmhhbmRsZUNsYW1wQ2xpY2soMCkpO1xuICAgIGFkZEtleSgna2V5ZG93bi1UV08nLCAoKSA9PiB0aGlzLmhhbmRsZUNsYW1wQ2xpY2soMSkpO1xuICAgIGFkZEtleSgna2V5ZG93bi1USFJFRScsICgpID0+IHRoaXMuaGFuZGxlQ2xhbXBDbGljaygyKSk7XG4gICAgYWRkS2V5KCdrZXlkb3duLVNQQUNFJywgKCkgPT4gdGhpcy5oYW5kbGVSaHl0aG1UYXAoKSk7XG4gICAgYWRkS2V5KCdrZXlkb3duLU0nLCAoKSA9PiB7XG4gICAgICBjb25zdCBtdXRlZCA9IHRoaXMuYXVkaW8udG9nZ2xlTXV0ZSgpO1xuICAgICAgdGhpcy5tdXRlVGV4dC5zZXRUZXh0KG11dGVkID8gJ01VVEUnIDogJ1NGWCcpO1xuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBoYW5kbGVQdWxzZUNsaWNrKGxvb3BJbmRleDogbnVtYmVyLCBkaXI6IC0xIHwgMSk6IHZvaWQge1xuICAgIGlmICh0aGlzLnNpbS5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuICAgIHRoaXMuc2ltLmVtaXRQdWxzZShsb29wSW5kZXgsIGRpcik7XG4gIH1cblxuICBwcml2YXRlIGhhbmRsZUNsYW1wQ2xpY2sobG9vcEluZGV4OiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zaW0uc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcbiAgICB0aGlzLnNpbS50b2dnbGVDbGFtcChsb29wSW5kZXgpO1xuICB9XG5cbiAgcHJpdmF0ZSBoYW5kbGVSaHl0aG1UYXAoKTogUmh5dGhtRmVlZGJhY2sge1xuICAgIGlmICh0aGlzLnNpbS5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuICdub25lJztcbiAgICByZXR1cm4gdGhpcy5zaW0udGFwUmh5dGhtKCk7XG4gIH1cblxuICBwcml2YXRlIHNwYXduRmxvYXRpbmdOb3RlKHg6IG51bWJlciwgeTogbnVtYmVyLCBsYWJlbDogc3RyaW5nLCBjb2xvckhleDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgY3NzID0gJyMnICsgY29sb3JIZXgudG9TdHJpbmcoMTYpLnBhZFN0YXJ0KDYsICcwJyk7XG4gICAgY29uc3QgdHh0ID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KHgsIHksIGxhYmVsLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdTcGFjZU1vbm8sIG1vbm9zcGFjZScsXG4gICAgICAgIGZvbnRTaXplOiB0aGlzLmxheW91dD8uY29tcGFjdCA/ICcxMnB4JyA6ICcxNHB4JyxcbiAgICAgICAgY29sb3I6IGNzcyxcbiAgICAgICAgc3Ryb2tlOiAnI2ZmZmNmNycsXG4gICAgICAgIHN0cm9rZVRoaWNrbmVzczogNCxcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAuNSwgMC41KVxuICAgICAgLnNldERlcHRoKDE4KTtcbiAgICB0aGlzLmZsb2F0aW5nTm90ZXMucHVzaCh7IHRleHQ6IHR4dCwgdnk6IC0zNCwgbGlmZTogMC43NSwgbWF4TGlmZTogMC43NSB9KTtcbiAgfVxuXG4gIHByaXZhdGUgY29tcHV0ZUxheW91dCh3OiBudW1iZXIsIGg6IG51bWJlcik6IEJvYXJkTGF5b3V0IHtcbiAgICBjb25zdCBjb21wYWN0ID0gaCA8IDUwMCB8fCB3IDwgNzIwO1xuICAgIGNvbnN0IHBhZFggPSBNYXRoLm1heCgxMiwgTWF0aC5taW4oMjQsIHcgKiAwLjAyKSk7XG4gICAgY29uc3QgcGFkVG9wID0gY29tcGFjdCA/IDggOiAxNDtcbiAgICBjb25zdCB0b3BCYXJIID0gY29tcGFjdCA/IDQ4IDogNjY7XG4gICAgY29uc3QgYm90dG9tQmFySCA9IGNvbXBhY3QgPyA1OCA6IDg4O1xuICAgIGNvbnN0IGdhcCA9IGNvbXBhY3QgPyAxMCA6IDE4O1xuXG4gICAgLy8gTGVhdmUgc2FmZSB0b3AtbGVmdCByb29tIG9uIHRvdWNoIGRldmljZXMgZm9yIGhvc3QgUGxheSBtZW51XG4gICAgY29uc3Qgc2FmZUxlZnQgPSB0aGlzLmlzQ29hcnNlUG9pbnRlciA/IE1hdGgubWF4KHBhZFgsIDU0KSA6IHBhZFg7XG4gICAgY29uc3QgbXV0ZVNpemUgPSA0NDtcbiAgICBjb25zdCBtdXRlQ2VudGVyID0geyB4OiB3IC0gcGFkWCAtIG11dGVTaXplICogMC41LCB5OiBwYWRUb3AgKyB0b3BCYXJIICogMC41IH07XG5cbiAgICBjb25zdCB1c2FibGVUb3BXID0gdyAtIHNhZmVMZWZ0IC0gcGFkWCAtIG11dGVTaXplIC0gMTA7XG4gICAgY29uc3Qgc3RhYlcgPSBNYXRoLm1heCgxMTUsIE1hdGgubWluKDI0MCwgdXNhYmxlVG9wVyAqIDAuMjgpKTtcbiAgICBjb25zdCBzY29yZVcgPSBNYXRoLm1heCg5MCwgTWF0aC5taW4oMTY1LCB1c2FibGVUb3BXICogMC4yKSk7XG4gICAgY29uc3QgZXZlbnRXID0gTWF0aC5tYXgoMTYwLCB1c2FibGVUb3BXIC0gc3RhYlcgLSBzY29yZVcgLSAyMCk7XG5cbiAgICBjb25zdCBzdGFiaWxpdHlSZWN0ID0ge1xuICAgICAgeDogc2FmZUxlZnQsXG4gICAgICB5OiBwYWRUb3AsXG4gICAgICB3OiBzdGFiVyxcbiAgICAgIGg6IHRvcEJhckgsXG4gICAgfTtcblxuICAgIGNvbnN0IGV2ZW50UmVjdCA9IHtcbiAgICAgIHg6IHN0YWJpbGl0eVJlY3QueCArIHN0YWJpbGl0eVJlY3QudyArIDEwLFxuICAgICAgeTogcGFkVG9wLFxuICAgICAgdzogZXZlbnRXLFxuICAgICAgaDogdG9wQmFySCxcbiAgICB9O1xuXG4gICAgY29uc3Qgc2NvcmVSZWN0ID0ge1xuICAgICAgeDogZXZlbnRSZWN0LnggKyBldmVudFJlY3QudyArIDEwLFxuICAgICAgeTogcGFkVG9wLFxuICAgICAgdzogc2NvcmVXLFxuICAgICAgaDogdG9wQmFySCxcbiAgICB9O1xuXG4gICAgLy8gMyBFbmRvY3JpbmUgTG9vcCBDb2x1bW5zIGluIHRoZSBtaWRkbGUgcGxheWZpZWxkXG4gICAgY29uc3QgYm9hcmRUb3AgPSBwYWRUb3AgKyB0b3BCYXJIICsgKGNvbXBhY3QgPyA4IDogMTQpO1xuICAgIGNvbnN0IGJvYXJkQm90dG9tID0gaCAtIGJvdHRvbUJhckggLSAoY29tcGFjdCA/IDYgOiAxMik7XG4gICAgY29uc3QgYm9hcmRIID0gTWF0aC5tYXgoMTgwLCBib2FyZEJvdHRvbSAtIGJvYXJkVG9wKTtcbiAgICBjb25zdCBjb2xXID0gKHcgLSBwYWRYICogMiAtIGdhcCAqIDIpIC8gMztcblxuICAgIGNvbnN0IGxvb3BzOiBMb29wTGF5b3V0W10gPSBbXTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDM7IGkrKykge1xuICAgICAgY29uc3QgY3ggPSBwYWRYICsgaSAqIChjb2xXICsgZ2FwKTtcbiAgICAgIGNvbnN0IGN5ID0gYm9hcmRUb3A7XG4gICAgICBjb25zdCBpbm5lclBhZCA9IGNvbXBhY3QgPyA4IDogMTQ7XG5cbiAgICAgIGNvbnN0IGhlYWRlclkgPSBjeSArIChjb21wYWN0ID8gMTggOiAyNik7XG4gICAgICBjb25zdCBmdWxjcnVtWSA9IGN5ICsgKGNvbXBhY3QgPyA0MCA6IDU4KTtcbiAgICAgIGNvbnN0IGdhdWdlWCA9IGN4ICsgaW5uZXJQYWQ7XG4gICAgICBjb25zdCBnYXVnZVcgPSBNYXRoLm1heCg4MCwgY29sVyAtIGlubmVyUGFkICogMik7XG4gICAgICBjb25zdCBnYXVnZUggPSBjb21wYWN0ID8gMTYgOiAyMjtcbiAgICAgIGNvbnN0IGdhdWdlWSA9IGN5ICsgKGNvbXBhY3QgPyA1NCA6IDc4KTtcblxuICAgICAgY29uc3QgYnRuSCA9IE1hdGgubWF4KDQ0LCBjb21wYWN0ID8gNDQgOiA1NCk7XG4gICAgICBjb25zdCBidG5HYXAgPSBjb21wYWN0ID8gNiA6IDEwO1xuICAgICAgY29uc3QgYnRuVyA9IE1hdGgubWF4KDQ4LCAoY29sVyAtIGlubmVyUGFkICogMiAtIGJ0bkdhcCkgLyAyKTtcbiAgICAgIGNvbnN0IGJ0blkgPSBjeSArIGJvYXJkSCAtIGlubmVyUGFkIC0gYnRuSCAqIDAuNTtcbiAgICAgIGNvbnN0IGRvd25CdG5YID0gY3ggKyBpbm5lclBhZCArIGJ0blcgKiAwLjU7XG4gICAgICBjb25zdCB1cEJ0blggPSBjeCArIGNvbFcgLSBpbm5lclBhZCAtIGJ0blcgKiAwLjU7XG5cbiAgICAgIGNvbnN0IHZlc3NlbFRvcFkgPSBnYXVnZVkgKyBnYXVnZUggKyAoY29tcGFjdCA/IDQgOiA4KTtcbiAgICAgIGNvbnN0IHZlc3NlbEJvdFkgPSBidG5ZIC0gYnRuSCAqIDAuNSAtIChjb21wYWN0ID8gNCA6IDgpO1xuICAgICAgY29uc3QgY2xhbXBYID0gY3ggKyBjb2xXICogMC41O1xuICAgICAgY29uc3QgY2xhbXBZID0gdmVzc2VsVG9wWSArICh2ZXNzZWxCb3RZIC0gdmVzc2VsVG9wWSkgKiAwLjUyO1xuICAgICAgY29uc3QgY2xhbXBSYWRpdXMgPSBjb21wYWN0ID8gMjIgOiAyODtcblxuICAgICAgY29uc3Qgd2Fpc3RPZmZzZXQgPSBNYXRoLm1pbigxOCwgY29sVyAqIDAuMDY1KTtcbiAgICAgIGNvbnN0IGxlZnRWZXNzZWxQdHM6IFtWZWMyLCBWZWMyLCBWZWMyLCBWZWMyXSA9IFtcbiAgICAgICAgeyB4OiBkb3duQnRuWCwgeTogdmVzc2VsQm90WSB9LFxuICAgICAgICB7IHg6IGRvd25CdG5YLCB5OiBjbGFtcFkgKyAyNiB9LFxuICAgICAgICB7IHg6IGNsYW1wWCAtIHdhaXN0T2Zmc2V0LCB5OiBjbGFtcFkgLSA0IH0sXG4gICAgICAgIHsgeDogZ2F1Z2VYICsgZ2F1Z2VXICogMC4yOCwgeTogdmVzc2VsVG9wWSB9LFxuICAgICAgXTtcblxuICAgICAgY29uc3QgcmlnaHRWZXNzZWxQdHM6IFtWZWMyLCBWZWMyLCBWZWMyLCBWZWMyXSA9IFtcbiAgICAgICAgeyB4OiB1cEJ0blgsIHk6IHZlc3NlbEJvdFkgfSxcbiAgICAgICAgeyB4OiB1cEJ0blgsIHk6IGNsYW1wWSArIDI2IH0sXG4gICAgICAgIHsgeDogY2xhbXBYICsgd2Fpc3RPZmZzZXQsIHk6IGNsYW1wWSAtIDQgfSxcbiAgICAgICAgeyB4OiBnYXVnZVggKyBnYXVnZVcgKiAwLjcyLCB5OiB2ZXNzZWxUb3BZIH0sXG4gICAgICBdO1xuXG4gICAgICBjb25zdCBjZW50ZXJWZXNzZWxQdHM6IFtWZWMyLCBWZWMyLCBWZWMyLCBWZWMyXSA9IFtcbiAgICAgICAgeyB4OiBjbGFtcFgsIHk6IHZlc3NlbEJvdFkgKyA0IH0sXG4gICAgICAgIHsgeDogY2xhbXBYLCB5OiBjbGFtcFkgKyAxOCB9LFxuICAgICAgICB7IHg6IGNsYW1wWCwgeTogY2xhbXBZIC0gMTggfSxcbiAgICAgICAgeyB4OiBjbGFtcFgsIHk6IHZlc3NlbFRvcFkgfSxcbiAgICAgIF07XG5cbiAgICAgIGxvb3BzLnB1c2goe1xuICAgICAgICB4OiBjeCxcbiAgICAgICAgeTogY3ksXG4gICAgICAgIHc6IGNvbFcsXG4gICAgICAgIGg6IGJvYXJkSCxcbiAgICAgICAgaGVhZGVyWSxcbiAgICAgICAgZnVsY3J1bVksXG4gICAgICAgIGdhdWdlWCxcbiAgICAgICAgZ2F1Z2VZLFxuICAgICAgICBnYXVnZVcsXG4gICAgICAgIGdhdWdlSCxcbiAgICAgICAgY2xhbXBYLFxuICAgICAgICBjbGFtcFksXG4gICAgICAgIGNsYW1wUmFkaXVzLFxuICAgICAgICBidG5ZLFxuICAgICAgICBidG5XLFxuICAgICAgICBidG5ILFxuICAgICAgICBkb3duQnRuWCxcbiAgICAgICAgdXBCdG5YLFxuICAgICAgICBsZWZ0VmVzc2VsUHRzLFxuICAgICAgICByaWdodFZlc3NlbFB0cyxcbiAgICAgICAgY2VudGVyVmVzc2VsUHRzLFxuICAgICAgfSk7XG4gICAgfVxuXG4gICAgY29uc3Qgcmh5dGhtUmFkaXVzID0gY29tcGFjdCA/IDE3IDogMjI7XG4gICAgY29uc3Qgcmh5dGhtSGl0VyA9IE1hdGgubWluKDM5MCwgTWF0aC5tYXgoMjcwLCB3IC0gcGFkWCAqIDIpKTtcbiAgICBjb25zdCByaHl0aG1IaXRIID0gTWF0aC5tYXgoNDYsIGJvdHRvbUJhckggLSAoY29tcGFjdCA/IDggOiAxNikpO1xuICAgIGNvbnN0IHJoeXRobUhpdFggPSB3ICogMC41IC0gcmh5dGhtSGl0VyAqIDAuNTtcbiAgICBjb25zdCByaHl0aG1DZW50ZXIgPSB7XG4gICAgICB4OiByaHl0aG1IaXRYICsgcmh5dGhtUmFkaXVzICsgKGNvbXBhY3QgPyAyMCA6IDI4KSxcbiAgICAgIHk6IGggLSBib3R0b21CYXJIICogMC41IC0gKGNvbXBhY3QgPyAyIDogNCksXG4gICAgfTtcbiAgICBjb25zdCByaHl0aG1IaXRSZWN0ID0ge1xuICAgICAgeDogcmh5dGhtSGl0WCxcbiAgICAgIHk6IHJoeXRobUNlbnRlci55IC0gcmh5dGhtSGl0SCAqIDAuNSxcbiAgICAgIHc6IHJoeXRobUhpdFcsXG4gICAgICBoOiByaHl0aG1IaXRILFxuICAgIH07XG5cbiAgICByZXR1cm4ge1xuICAgICAgdyxcbiAgICAgIGgsXG4gICAgICBjb21wYWN0LFxuICAgICAgdG9wQmFySCxcbiAgICAgIGJvdHRvbUJhckgsXG4gICAgICBzdGFiaWxpdHlSZWN0LFxuICAgICAgZXZlbnRSZWN0LFxuICAgICAgc2NvcmVSZWN0LFxuICAgICAgbXV0ZUNlbnRlcixcbiAgICAgIHJoeXRobUNlbnRlcixcbiAgICAgIHJoeXRobVJhZGl1cyxcbiAgICAgIHJoeXRobUhpdFJlY3QsXG4gICAgICBsb29wcyxcbiAgICB9O1xuICB9XG5cbiAgcHJpdmF0ZSBhcHBseUxheW91dCh3OiBudW1iZXIsIGg6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMubGF5b3V0ID0gdGhpcy5jb21wdXRlTGF5b3V0KHcsIGgpO1xuICAgIGNvbnN0IGxheSA9IHRoaXMubGF5b3V0O1xuXG4gICAgLy8gQ292ZXItc2NhbGUgYmFja2dyb3VuZFxuICAgIGNvbnN0IGJnVGV4ID0gdGhpcy50ZXh0dXJlcy5nZXQoJ2xhYl9ib2FyZCcpLmdldFNvdXJjZUltYWdlKCk7XG4gICAgY29uc3QgYmdXID0gYmdUZXg/LndpZHRoIHx8IDIwNDg7XG4gICAgY29uc3QgYmdIID0gYmdUZXg/LmhlaWdodCB8fCAxMDI0O1xuICAgIGNvbnN0IGNvdmVyU2NhbGUgPSBNYXRoLm1heCh3IC8gYmdXLCBoIC8gYmdIKTtcbiAgICB0aGlzLmJnSW1hZ2Uuc2V0UG9zaXRpb24odyAqIDAuNSwgaCAqIDAuNSkuc2V0U2NhbGUoY292ZXJTY2FsZSk7XG5cbiAgICAvLyBQb3NpdGlvbiB0b3AgSFVEIGVsZW1lbnRzXG4gICAgY29uc3Qgc3IgPSBsYXkuc3RhYmlsaXR5UmVjdDtcbiAgICB0aGlzLnN0YWJpbGl0eVRpdGxlVGV4dFxuICAgICAgLnNldFBvc2l0aW9uKHNyLnggKyAxMCwgc3IueSArIChsYXkuY29tcGFjdCA/IDEzIDogMTgpKVxuICAgICAgLnNldEZvbnRTaXplKGxheS5jb21wYWN0ID8gJzEwcHgnIDogJzExcHgnKTtcbiAgICB0aGlzLnN0YWJpbGl0eVZhbFRleHRcbiAgICAgIC5zZXRQb3NpdGlvbihzci54ICsgc3IudyAtIDEwLCBzci55ICsgKGxheS5jb21wYWN0ID8gMTMgOiAxOCkpXG4gICAgICAuc2V0Rm9udFNpemUobGF5LmNvbXBhY3QgPyAnMTFweCcgOiAnMTNweCcpO1xuXG4gICAgY29uc3QgZXIgPSBsYXkuZXZlbnRSZWN0O1xuICAgIHRoaXMuZXZlbnRUaXRsZVRleHRcbiAgICAgIC5zZXRQb3NpdGlvbihlci54ICsgZXIudyAqIDAuNSwgZXIueSArIChsYXkuY29tcGFjdCA/IDE1IDogMjIpKVxuICAgICAgLnNldEZvbnRTaXplKGxheS5jb21wYWN0ID8gJzExcHgnIDogJzE0cHgnKTtcbiAgICB0aGlzLmV2ZW50U3ViVGV4dFxuICAgICAgLnNldFBvc2l0aW9uKGVyLnggKyBlci53ICogMC41LCBlci55ICsgKGxheS5jb21wYWN0ID8gMzIgOiA0NCkpXG4gICAgICAuc2V0Rm9udFNpemUobGF5LmNvbXBhY3QgPyAnMTBweCcgOiAnMTJweCcpXG4gICAgICAuc2V0V29yZFdyYXBXaWR0aChlci53IC0gMTYpO1xuXG4gICAgY29uc3Qgc2NyID0gbGF5LnNjb3JlUmVjdDtcbiAgICB0aGlzLnNoaWZ0VGV4dFxuICAgICAgLnNldFBvc2l0aW9uKHNjci54ICsgc2NyLncgLSAxMCwgc2NyLnkgKyAobGF5LmNvbXBhY3QgPyAxMyA6IDE5KSlcbiAgICAgIC5zZXRGb250U2l6ZShsYXkuY29tcGFjdCA/ICcxMHB4JyA6ICcxMXB4Jyk7XG4gICAgdGhpcy5zY29yZVRleHRcbiAgICAgIC5zZXRQb3NpdGlvbihzY3IueCArIHNjci53IC0gMTAsIHNjci55ICsgKGxheS5jb21wYWN0ID8gMzIgOiA0MykpXG4gICAgICAuc2V0Rm9udFNpemUobGF5LmNvbXBhY3QgPyAnMTRweCcgOiAnMThweCcpO1xuXG4gICAgdGhpcy5tdXRlVGV4dC5zZXRQb3NpdGlvbihsYXkubXV0ZUNlbnRlci54LCBsYXkubXV0ZUNlbnRlci55KTtcbiAgICB0aGlzLm11dGVab25lLnNldFBvc2l0aW9uKGxheS5tdXRlQ2VudGVyLngsIGxheS5tdXRlQ2VudGVyLnkpLnNldFNpemUoNDYsIDQ2KTtcblxuICAgIC8vIFBvc2l0aW9uIGxvb3AgY2FyZHNcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDM7IGkrKykge1xuICAgICAgY29uc3QgbGwgPSBsYXkubG9vcHNbaV07XG4gICAgICBjb25zdCByZWYgPSB0aGlzLmxvb3BSZWZzW2ldO1xuICAgICAgY29uc3QgZGVmID0gTE9PUF9ERUZTW2ldO1xuXG4gICAgICBjb25zdCBpY29uU2l6ZSA9IGxheS5jb21wYWN0ID8gMjggOiA0MDtcbiAgICAgIHJlZi5nbGFuZFNwcml0ZVxuICAgICAgICAuc2V0UG9zaXRpb24obGwueCArIChsYXkuY29tcGFjdCA/IDIyIDogMzIpLCBsbC5oZWFkZXJZKVxuICAgICAgICAuc2V0U2NhbGUoaWNvblNpemUgLyAyNTYpO1xuXG4gICAgICBjb25zdCB0aXRsZVggPSBsbC54ICsgKGxheS5jb21wYWN0ID8gNDAgOiA1OCk7XG4gICAgICByZWYudGl0bGVUZXh0XG4gICAgICAgIC5zZXRQb3NpdGlvbih0aXRsZVgsIGxsLmhlYWRlclkpXG4gICAgICAgIC5zZXRGb250U2l6ZShsYXkuY29tcGFjdCA/ICcxM3B4JyA6ICcxN3B4JylcbiAgICAgICAgLnNldFRleHQobGF5LmNvbXBhY3QgJiYgbGwudyA8IDIxMCA/IGRlZi50aXRsZS5yZXBsYWNlKCdCbG9vZCAnLCAnJykucmVwbGFjZSgnIFJhdGUnLCAnJykgOiBkZWYudGl0bGUpO1xuXG4gICAgICByZWYudmFsdWVUZXh0XG4gICAgICAgIC5zZXRQb3NpdGlvbihsbC54ICsgbGwudyAtIChsYXkuY29tcGFjdCA/IDEwIDogMTQpLCBsbC5oZWFkZXJZKVxuICAgICAgICAuc2V0Rm9udFNpemUobGF5LmNvbXBhY3QgPyAnMTFweCcgOiAnMTRweCcpO1xuXG4gICAgICBjb25zdCBjbGFtcFNjYWxlID0gKGxsLmNsYW1wUmFkaXVzICogMS41NSkgLyAyNTY7XG4gICAgICByZWYuY2xhbXBTcHJpdGUuc2V0UG9zaXRpb24obGwuY2xhbXBYLCBsbC5jbGFtcFkpLnNldFNjYWxlKGNsYW1wU2NhbGUpO1xuICAgICAgcmVmLmNsYW1wTGFiZWxcbiAgICAgICAgLnNldFBvc2l0aW9uKGxsLmNsYW1wWCwgbGwuY2xhbXBZICsgbGwuY2xhbXBSYWRpdXMgKyAobGF5LmNvbXBhY3QgPyA4IDogMTEpKVxuICAgICAgICAuc2V0Rm9udFNpemUobGF5LmNvbXBhY3QgPyAnOXB4JyA6ICcxMXB4Jyk7XG4gICAgICByZWYuY2xhbXBab25lXG4gICAgICAgIC5zZXRQb3NpdGlvbihsbC5jbGFtcFgsIGxsLmNsYW1wWSlcbiAgICAgICAgLnNldFNpemUoTWF0aC5tYXgoNTIsIGxsLmNsYW1wUmFkaXVzICogMi4yKSwgTWF0aC5tYXgoNTIsIGxsLmNsYW1wUmFkaXVzICogMi4yKSk7XG5cbiAgICAgIHJlZi5kb3duWm9uZS5zZXRQb3NpdGlvbihsbC5kb3duQnRuWCwgbGwuYnRuWSkuc2V0U2l6ZShsbC5idG5XLCBsbC5idG5IKTtcbiAgICAgIHJlZi51cFpvbmUuc2V0UG9zaXRpb24obGwudXBCdG5YLCBsbC5idG5ZKS5zZXRTaXplKGxsLmJ0blcsIGxsLmJ0bkgpO1xuXG4gICAgICBjb25zdCBidG5Gb250ID0gbGF5LmNvbXBhY3QgPyAnMTFweCcgOiAnMTNweCc7XG4gICAgICBjb25zdCBzdWJGb250ID0gbGF5LmNvbXBhY3QgPyAnOXB4JyA6ICcxMXB4JztcbiAgICAgIGNvbnN0IHlPZmYgPSBsYXkuY29tcGFjdCA/IDcgOiA5O1xuXG4gICAgICByZWYuZG93bkxhYmVsXG4gICAgICAgIC5zZXRQb3NpdGlvbihsbC5kb3duQnRuWCwgbGwuYnRuWSAtIHlPZmYpXG4gICAgICAgIC5zZXRGb250U2l6ZShidG5Gb250KTtcbiAgICAgIHJlZi5kb3duU3ViTGFiZWxcbiAgICAgICAgLnNldFBvc2l0aW9uKGxsLmRvd25CdG5YLCBsbC5idG5ZICsgeU9mZiArIDIpXG4gICAgICAgIC5zZXRGb250U2l6ZShzdWJGb250KTtcblxuICAgICAgcmVmLnVwTGFiZWxcbiAgICAgICAgLnNldFBvc2l0aW9uKGxsLnVwQnRuWCwgbGwuYnRuWSAtIHlPZmYpXG4gICAgICAgIC5zZXRGb250U2l6ZShidG5Gb250KTtcbiAgICAgIHJlZi51cFN1YkxhYmVsXG4gICAgICAgIC5zZXRQb3NpdGlvbihsbC51cEJ0blgsIGxsLmJ0blkgKyB5T2ZmICsgMilcbiAgICAgICAgLnNldEZvbnRTaXplKHN1YkZvbnQpO1xuICAgIH1cblxuICAgIC8vIFBvc2l0aW9uIFJoeXRobSBCZWF0IFJpbmcgd2lkZ2V0XG4gICAgY29uc3QgcmhyID0gbGF5LnJoeXRobUhpdFJlY3Q7XG4gICAgdGhpcy5yaHl0aG1ab25lXG4gICAgICAuc2V0UG9zaXRpb24ocmhyLnggKyByaHIudyAqIDAuNSwgcmhyLnkgKyByaHIuaCAqIDAuNSlcbiAgICAgIC5zZXRTaXplKHJoci53LCByaHIuaCk7XG5cbiAgICBjb25zdCB0ZXh0U3RhcnRYID0gbGF5LnJoeXRobUNlbnRlci54ICsgbGF5LnJoeXRobVJhZGl1cyArIChsYXkuY29tcGFjdCA/IDE4IDogMjQpO1xuICAgIHRoaXMucmh5dGhtTGFiZWxUZXh0XG4gICAgICAuc2V0T3JpZ2luKDAsIDAuNSlcbiAgICAgIC5zZXRQb3NpdGlvbih0ZXh0U3RhcnRYLCBsYXkucmh5dGhtQ2VudGVyLnkgLSAobGF5LmNvbXBhY3QgPyA4IDogMTApKVxuICAgICAgLnNldEZvbnRTaXplKGxheS5jb21wYWN0ID8gJzExcHgnIDogJzEzcHgnKTtcbiAgICB0aGlzLnJoeXRobVN0cmVha1RleHRcbiAgICAgIC5zZXRPcmlnaW4oMCwgMC41KVxuICAgICAgLnNldFBvc2l0aW9uKHRleHRTdGFydFgsIGxheS5yaHl0aG1DZW50ZXIueSArIChsYXkuY29tcGFjdCA/IDkgOiAxMSkpXG4gICAgICAuc2V0Rm9udFNpemUobGF5LmNvbXBhY3QgPyAnMTBweCcgOiAnMTFweCcpO1xuICAgIHRoaXMucmh5dGhtRmVlZGJhY2tUZXh0XG4gICAgICAuc2V0UG9zaXRpb24obGF5LncgKiAwLjUsIHJoci55IC0gMTIpXG4gICAgICAuc2V0Rm9udFNpemUobGF5LmNvbXBhY3QgPyAnMTFweCcgOiAnMTNweCcpO1xuICB9XG5cbiAgcHVibGljIHVwZGF0ZShfdGltZTogbnVtYmVyLCBkZWx0YU1zOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBkdCA9IE1hdGgubWluKGRlbHRhTXMgLyAxMDAwLCAwLjA1KTtcbiAgICB0aGlzLnNpbS5zdGVwKGR0KTtcbiAgICB0aGlzLnBvbGxHYW1lcGFkKCk7XG5cbiAgICBpZiAodGhpcy5zY3JlZW5TaGFrZVRpbWVyID4gMCkge1xuICAgICAgdGhpcy5zY3JlZW5TaGFrZVRpbWVyID0gTWF0aC5tYXgoMCwgdGhpcy5zY3JlZW5TaGFrZVRpbWVyIC0gZHQpO1xuICAgIH1cbiAgICB0aGlzLnJoeXRobVB1bHNlU2NhbGUgKz0gKDEgLSB0aGlzLnJoeXRobVB1bHNlU2NhbGUpICogTWF0aC5taW4oMSwgZHQgKiAxMCk7XG5cbiAgICBmb3IgKGNvbnN0IHJlZiBvZiB0aGlzLmxvb3BSZWZzKSB7XG4gICAgICByZWYuZG93blByZXNzQW5pbSA9IE1hdGgubWF4KDAsIHJlZi5kb3duUHJlc3NBbmltIC0gZHQgKiA1KTtcbiAgICAgIHJlZi51cFByZXNzQW5pbSA9IE1hdGgubWF4KDAsIHJlZi51cFByZXNzQW5pbSAtIGR0ICogNSk7XG4gICAgICByZWYuY2xhbXBQcmVzc0FuaW0gPSBNYXRoLm1heCgwLCByZWYuY2xhbXBQcmVzc0FuaW0gLSBkdCAqIDUpO1xuICAgIH1cblxuICAgIC8vIFVwZGF0ZSBmbG9hdGluZyBmZWVkYmFjayBub3Rlc1xuICAgIGZvciAobGV0IGkgPSB0aGlzLmZsb2F0aW5nTm90ZXMubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IGZuID0gdGhpcy5mbG9hdGluZ05vdGVzW2ldO1xuICAgICAgZm4ubGlmZSAtPSBkdDtcbiAgICAgIGZuLnRleHQueSArPSBmbi52eSAqIGR0O1xuICAgICAgZm4udGV4dC5zZXRBbHBoYShNYXRoLm1heCgwLCBmbi5saWZlIC8gZm4ubWF4TGlmZSkpO1xuICAgICAgaWYgKGZuLmxpZmUgPD0gMCkge1xuICAgICAgICBmbi50ZXh0LmRlc3Ryb3koKTtcbiAgICAgICAgdGhpcy5mbG9hdGluZ05vdGVzLnNwbGljZShpLCAxKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICB0aGlzLnJlbmRlckJvYXJkKCk7XG4gICAgdGhpcy5zeW5jQ2Fwc3VsZVNwcml0ZXMoKTtcbiAgfVxuXG4gIHByaXZhdGUgcG9sbEdhbWVwYWQoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2ltLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8ICFuYXZpZ2F0b3IuZ2V0R2FtZXBhZHMpIHJldHVybjtcbiAgICBjb25zdCBwYWRzID0gbmF2aWdhdG9yLmdldEdhbWVwYWRzKCk7XG4gICAgY29uc3QgcGFkID0gcGFkcz8uWzBdO1xuICAgIGlmICghcGFkKSByZXR1cm47XG5cbiAgICBjb25zdCBwcmVzc2VkID0gKGlkeDogbnVtYmVyKSA9PiBCb29sZWFuKHBhZC5idXR0b25zW2lkeF0/LnByZXNzZWQpO1xuICAgIGNvbnN0IGp1c3RQcmVzc2VkID0gKGlkeDogbnVtYmVyKSA9PiBwcmVzc2VkKGlkeCkgJiYgIXRoaXMucHJldkdhbWVwYWRCdXR0b25zW2lkeF07XG5cbiAgICBpZiAoanVzdFByZXNzZWQoMCkpIHRoaXMuaGFuZGxlUmh5dGhtVGFwKCk7IC8vIEEgLyBDcm9zcyAtPiBSaHl0aG0gU3luY1xuICAgIGlmIChqdXN0UHJlc3NlZCg0KSkgdGhpcy5oYW5kbGVQdWxzZUNsaWNrKDAsIC0xKTsgLy8gTEJcbiAgICBpZiAoanVzdFByZXNzZWQoNSkpIHRoaXMuaGFuZGxlUHVsc2VDbGljaygwLCAxKTsgLy8gUkJcbiAgICBpZiAoanVzdFByZXNzZWQoMTQpKSB0aGlzLmhhbmRsZVB1bHNlQ2xpY2soMSwgLTEpOyAvLyBELUxlZnRcbiAgICBpZiAoanVzdFByZXNzZWQoMTUpKSB0aGlzLmhhbmRsZVB1bHNlQ2xpY2soMSwgMSk7IC8vIEQtUmlnaHRcbiAgICBpZiAoanVzdFByZXNzZWQoMTIpKSB0aGlzLmhhbmRsZVB1bHNlQ2xpY2soMiwgMSk7IC8vIEQtVXBcbiAgICBpZiAoanVzdFByZXNzZWQoMTMpKSB0aGlzLmhhbmRsZVB1bHNlQ2xpY2soMiwgLTEpOyAvLyBELURvd25cbiAgICBpZiAoanVzdFByZXNzZWQoMSkpIHRoaXMuaGFuZGxlQ2xhbXBDbGljaygwKTsgLy8gQlxuICAgIGlmIChqdXN0UHJlc3NlZCgyKSkgdGhpcy5oYW5kbGVDbGFtcENsaWNrKDEpOyAvLyBYXG4gICAgaWYgKGp1c3RQcmVzc2VkKDMpKSB0aGlzLmhhbmRsZUNsYW1wQ2xpY2soMik7IC8vIFlcblxuICAgIHRoaXMucHJldkdhbWVwYWRCdXR0b25zID0gcGFkLmJ1dHRvbnMubWFwKChiKSA9PiBiLnByZXNzZWQpO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJCb2FyZCgpOiB2b2lkIHtcbiAgICBjb25zdCBnID0gdGhpcy5ib2FyZEdmeDtcbiAgICBjb25zdCBmeCA9IHRoaXMuZnhHZng7XG4gICAgZy5jbGVhcigpO1xuICAgIGZ4LmNsZWFyKCk7XG5cbiAgICBjb25zdCBsYXkgPSB0aGlzLmxheW91dDtcbiAgICBjb25zdCBzaGFrZVggPVxuICAgICAgdGhpcy5zY3JlZW5TaGFrZVRpbWVyID4gMFxuICAgICAgICA/IE1hdGguc2luKHRoaXMuc2ltLmVsYXBzZWQgKiA1NSkgKiA0ICogdGhpcy5zY3JlZW5TaGFrZVRpbWVyXG4gICAgICAgIDogMDtcblxuICAgIC8vIDEuIFRvcCBIVUQgQ2FyZHNcbiAgICB0aGlzLmRyYXdUb3BIdWQoZyk7XG5cbiAgICAvLyAyLiBEcmF3IERvbWlubyBDYXNjYWRlIGFyY3MgYmV0d2VlbiBsb29wcyB3aGVuIGFjdGl2ZVxuICAgIHRoaXMuZHJhd0RvbWlub0FyY3MoZngpO1xuXG4gICAgLy8gMy4gRHJhdyBlYWNoIG9mIHRoZSAzIEVuZG9jcmluZSBMb29wIENhcmRzXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCAzOyBpKyspIHtcbiAgICAgIHRoaXMuZHJhd0xvb3BDYXJkKGcsIGZ4LCBpLCBzaGFrZVgpO1xuICAgIH1cblxuICAgIC8vIDQuIERyYXcgUmh5dGhtIEJlYXQgUmluZyB3aWRnZXQgYXQgYm90dG9tXG4gICAgdGhpcy5kcmF3Umh5dGhtV2lkZ2V0KGcsIGZ4KTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd1RvcEh1ZChnOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3MpOiB2b2lkIHtcbiAgICBjb25zdCBsYXkgPSB0aGlzLmxheW91dDtcblxuICAgIC8vIFN0YWJpbGl0eSBjYXJkXG4gICAgY29uc3Qgc3IgPSBsYXkuc3RhYmlsaXR5UmVjdDtcbiAgICBnLmZpbGxTdHlsZShQQUxFVFRFLmNhcmRGaWxsLCAwLjk0KTtcbiAgICBnLmZpbGxSb3VuZGVkUmVjdChzci54LCBzci55LCBzci53LCBzci5oLCAxNCk7XG4gICAgZy5saW5lU3R5bGUoMS44LCBQQUxFVFRFLmNhcmRCb3JkZXIsIDAuODUpO1xuICAgIGcuc3Ryb2tlUm91bmRlZFJlY3Qoc3IueCwgc3IueSwgc3Iudywgc3IuaCwgMTQpO1xuXG4gICAgY29uc3QgYmFyWCA9IHNyLnggKyAxMDtcbiAgICBjb25zdCBiYXJZID0gc3IueSArIHNyLmggLSAobGF5LmNvbXBhY3QgPyAxNyA6IDIyKTtcbiAgICBjb25zdCBiYXJXID0gc3IudyAtIDIwO1xuICAgIGNvbnN0IGJhckggPSBsYXkuY29tcGFjdCA/IDEwIDogMTI7XG4gICAgY29uc3Qgc3RhYlJhdGlvID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oMSwgdGhpcy5zaW0uc3RhYmlsaXR5IC8gMTAwKSk7XG4gICAgY29uc3Qgc3RhYkNvbG9yID1cbiAgICAgIHRoaXMuc2ltLnN0YWJpbGl0eSA+IDU1XG4gICAgICAgID8gUEFMRVRURS5zYWZlTWludFxuICAgICAgICA6IHRoaXMuc2ltLnN0YWJpbGl0eSA+IDI4XG4gICAgICAgID8gUEFMRVRURS5jYXV0aW9uQW1iZXJcbiAgICAgICAgOiBQQUxFVFRFLmRhbmdlckNvcmFsO1xuXG4gICAgZy5maWxsU3R5bGUoMHhlOGUyZDgsIDEpO1xuICAgIGcuZmlsbFJvdW5kZWRSZWN0KGJhclgsIGJhclksIGJhclcsIGJhckgsIGJhckggKiAwLjUpO1xuICAgIGlmIChzdGFiUmF0aW8gPiAwLjAxKSB7XG4gICAgICBnLmZpbGxTdHlsZShzdGFiQ29sb3IsIDEpO1xuICAgICAgZy5maWxsUm91bmRlZFJlY3QoYmFyWCwgYmFyWSwgTWF0aC5tYXgoYmFySCwgYmFyVyAqIHN0YWJSYXRpbyksIGJhckgsIGJhckggKiAwLjUpO1xuICAgIH1cbiAgICB0aGlzLnN0YWJpbGl0eVZhbFRleHQuc2V0VGV4dChgJHtNYXRoLnJvdW5kKHRoaXMuc2ltLnN0YWJpbGl0eSl9JWApO1xuXG4gICAgLy8gRXZlbnQgQmFubmVyIGNhcmRcbiAgICBjb25zdCBlciA9IGxheS5ldmVudFJlY3Q7XG4gICAgY29uc3QgZXZ0ID0gdGhpcy5zaW0uYWN0aXZlRXZlbnQ7XG4gICAgY29uc3QgZXZ0QmcgPSBldnQgPyAoZXZ0LnBoYXNlID09PSAnY3Jhc2gnID8gMHhlOGVlZmMgOiAweGZmZjBlYykgOiBQQUxFVFRFLmNhcmRGaWxsO1xuICAgIGNvbnN0IGV2dEJvcmRlciA9IGV2dCA/IGV2dC5hY2NlbnRIZXggOiBQQUxFVFRFLmNhcmRCb3JkZXI7XG4gICAgZy5maWxsU3R5bGUoZXZ0QmcsIDAuOTUpO1xuICAgIGcuZmlsbFJvdW5kZWRSZWN0KGVyLngsIGVyLnksIGVyLncsIGVyLmgsIDE0KTtcbiAgICBnLmxpbmVTdHlsZShldnQgPyAyLjQgOiAxLjgsIGV2dEJvcmRlciwgZXZ0ID8gMC45NSA6IDAuODUpO1xuICAgIGcuc3Ryb2tlUm91bmRlZFJlY3QoZXIueCwgZXIueSwgZXIudywgZXIuaCwgMTQpO1xuXG4gICAgaWYgKGV2dCkge1xuICAgICAgY29uc3QgcmVtID0gTWF0aC5tYXgoMCwgMSAtIGV2dC5lbGFwc2VkIC8gZXZ0LmR1cmF0aW9uKTtcbiAgICAgIGcuZmlsbFN0eWxlKGV2dC5hY2NlbnRIZXgsIDAuMjUpO1xuICAgICAgZy5maWxsUm91bmRlZFJlY3QoZXIueCArIDgsIGVyLnkgKyBlci5oIC0gNywgKGVyLncgLSAxNikgKiByZW0sIDQsIDIpO1xuICAgICAgdGhpcy5ldmVudFRpdGxlVGV4dC5zZXRUZXh0KGV2dC50aXRsZSkuc2V0Q29sb3IoZXZ0LmFjY2VudENzcyk7XG4gICAgICB0aGlzLmV2ZW50U3ViVGV4dC5zZXRUZXh0KGV2dC5zdWJ0aXRsZSkuc2V0Q29sb3IoUEFMRVRURS5pbmtIZXgpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmV2ZW50VGl0bGVUZXh0XG4gICAgICAgIC5zZXRUZXh0KGBIT01FT1NUQVNJUyBTVEVBRFkgXHUyMDIyIFNISUZUICR7dGhpcy5zaW0uc2hpZnR9YClcbiAgICAgICAgLnNldENvbG9yKCcjMmM3NzVmJyk7XG4gICAgICB0aGlzLmV2ZW50U3ViVGV4dFxuICAgICAgICAuc2V0VGV4dCgnS2VlcCBHbHVjb3NlLCBDYWxjaXVtICYgTWV0YWJvbGlzbSBpbnNpZGUgdGhlIGdyZWVuIHJhaWxzJylcbiAgICAgICAgLnNldENvbG9yKFBBTEVUVEUuaW5rU29mdEhleCk7XG4gICAgfVxuXG4gICAgLy8gU2NvcmUgJiBTaGlmdCBjYXJkXG4gICAgY29uc3Qgc2NyID0gbGF5LnNjb3JlUmVjdDtcbiAgICBnLmZpbGxTdHlsZShQQUxFVFRFLmNhcmRGaWxsLCAwLjk0KTtcbiAgICBnLmZpbGxSb3VuZGVkUmVjdChzY3IueCwgc2NyLnksIHNjci53LCBzY3IuaCwgMTQpO1xuICAgIGcubGluZVN0eWxlKDEuOCwgUEFMRVRURS5jYXJkQm9yZGVyLCAwLjg1KTtcbiAgICBnLnN0cm9rZVJvdW5kZWRSZWN0KHNjci54LCBzY3IueSwgc2NyLncsIHNjci5oLCAxNCk7XG5cbiAgICB0aGlzLnNoaWZ0VGV4dC5zZXRUZXh0KGBTSElGVCAke3RoaXMuc2ltLnNoaWZ0fWApO1xuICAgIHRoaXMuc2NvcmVUZXh0LnNldFRleHQoYCR7TWF0aC5mbG9vcih0aGlzLnNpbS5zY29yZSl9YCk7XG5cbiAgICAvLyBNdXRlIGJ1dHRvblxuICAgIGNvbnN0IG1jID0gbGF5Lm11dGVDZW50ZXI7XG4gICAgZy5maWxsU3R5bGUodGhpcy5hdWRpby5pc011dGVkKCkgPyBQQUxFVFRFLmRhbmdlckNvcmFsTGlnaHQgOiBQQUxFVFRFLmNhcmRGaWxsLCAwLjk1KTtcbiAgICBnLmZpbGxSb3VuZGVkUmVjdChtYy54IC0gMjIsIG1jLnkgLSAyMiwgNDQsIDQ0LCAxMik7XG4gICAgZy5saW5lU3R5bGUoMS44LCB0aGlzLmF1ZGlvLmlzTXV0ZWQoKSA/IFBBTEVUVEUuZGFuZ2VyQ29yYWwgOiBQQUxFVFRFLmNhcmRCb3JkZXIsIDAuOSk7XG4gICAgZy5zdHJva2VSb3VuZGVkUmVjdChtYy54IC0gMjIsIG1jLnkgLSAyMiwgNDQsIDQ0LCAxMik7XG4gIH1cblxuICBwcml2YXRlIGRyYXdEb21pbm9BcmNzKGZ4OiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3MpOiB2b2lkIHtcbiAgICBjb25zdCBsYXkgPSB0aGlzLmxheW91dDtcbiAgICBjb25zdCBnTG9vcCA9IHRoaXMuc2ltLmxvb3BzWzBdO1xuICAgIGNvbnN0IG1Mb29wID0gdGhpcy5zaW0ubG9vcHNbMl07XG4gICAgY29uc3QgY0xvb3AgPSB0aGlzLnNpbS5sb29wc1sxXTtcbiAgICBpZiAoIWdMb29wIHx8ICFtTG9vcCB8fCAhY0xvb3ApIHJldHVybjtcblxuICAgIGNvbnN0IHB1bHNlID0gMC40NSArIDAuNDUgKiBNYXRoLnNpbih0aGlzLnNpbS5lbGFwc2VkICogOSk7XG4gICAgaWYgKG1Mb29wLmRvbWlub1B1c2ggIT09IDAgfHwgZ0xvb3AuZG9taW5vUHVzaCAhPT0gMCkge1xuICAgICAgY29uc3QgeSA9IGxheS5sb29wc1swXS5nYXVnZVkgKyBsYXkubG9vcHNbMF0uZ2F1Z2VIICogMC41O1xuICAgICAgY29uc3QgeDEgPSBsYXkubG9vcHNbMF0ueCArIGxheS5sb29wc1swXS53IC0gNjtcbiAgICAgIGNvbnN0IHgyID0gbGF5Lmxvb3BzWzJdLnggKyA2O1xuICAgICAgZngubGluZVN0eWxlKDMsIFBBTEVUVEUuZGFuZ2VyQ29yYWwsIHB1bHNlICogMC43NSk7XG4gICAgICBmeC5iZWdpblBhdGgoKTtcbiAgICAgIGZ4Lm1vdmVUbyh4MSwgeSAtIDE2KTtcbiAgICAgIGZ4LmxpbmVUbyh4MiwgeSAtIDE2KTtcbiAgICAgIGZ4LnN0cm9rZVBhdGgoKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGRyYXdMb29wQ2FyZChcbiAgICBnOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3MsXG4gICAgZng6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcyxcbiAgICBpOiBudW1iZXIsXG4gICAgc2hha2VYOiBudW1iZXJcbiAgKTogdm9pZCB7XG4gICAgY29uc3QgbGwgPSB0aGlzLmxheW91dC5sb29wc1tpXTtcbiAgICBjb25zdCBsb29wID0gdGhpcy5zaW0ubG9vcHNbaV07XG4gICAgY29uc3QgZGVmID0gTE9PUF9ERUZTW2ldO1xuICAgIGNvbnN0IHJlZiA9IHRoaXMubG9vcFJlZnNbaV07XG5cbiAgICBjb25zdCBqaXR0ZXJYID0gbG9vcC56b25lID09PSAnZGFuZ2VyJyA/IE1hdGguc2luKHRoaXMuc2ltLmVsYXBzZWQgKiA0MiArIGkpICogMi41IDogMDtcbiAgICBjb25zdCBveCA9IHNoYWtlWCArIGppdHRlclg7XG5cbiAgICAvLyBDYXJkIGJhY2tncm91bmRcbiAgICBjb25zdCBib3JkZXJDb2wgPVxuICAgICAgbG9vcC56b25lID09PSAnZGFuZ2VyJ1xuICAgICAgICA/IFBBTEVUVEUuZGFuZ2VyQ29yYWxcbiAgICAgICAgOiBsb29wLnpvbmUgPT09ICdjYXV0aW9uJ1xuICAgICAgICA/IFBBTEVUVEUuY2F1dGlvbkFtYmVyXG4gICAgICAgIDogUEFMRVRURS5jYXJkQm9yZGVyO1xuICAgIGcuZmlsbFN0eWxlKFBBTEVUVEUuY2FyZEZpbGwsIDAuOTMpO1xuICAgIGcuZmlsbFJvdW5kZWRSZWN0KGxsLnggKyBveCwgbGwueSwgbGwudywgbGwuaCwgMjApO1xuICAgIGcubGluZVN0eWxlKGxvb3Auem9uZSA9PT0gJ2RhbmdlcicgPyAzIDogMiwgYm9yZGVyQ29sLCAwLjk1KTtcbiAgICBnLnN0cm9rZVJvdW5kZWRSZWN0KGxsLnggKyBveCwgbGwueSwgbGwudywgbGwuaCwgMjApO1xuXG4gICAgLy8gU3VidGxlIHBhc3RlbCBoZWFkZXIgdGludCBiYW5kXG4gICAgZy5maWxsU3R5bGUoZGVmLnNvZnRCZ0hleCwgMC44NSk7XG4gICAgZy5maWxsUm91bmRlZFJlY3QobGwueCArIG94ICsgNCwgbGwueSArIDQsIGxsLncgLSA4LCB0aGlzLmxheW91dC5jb21wYWN0ID8gMzAgOiA0MiwgMTYpO1xuXG4gICAgLy8gTGl2ZSBwaHlzaW9sb2dpY2FsIGRpc3BsYXkgcmVhZG91dFxuICAgIGNvbnN0IHBoeXNWYWwgPVxuICAgICAgZGVmLm1pbkRpc3BsYXkgKyAobG9vcC52YWx1ZSAvIDEwMCkgKiAoZGVmLm1heERpc3BsYXkgLSBkZWYubWluRGlzcGxheSk7XG4gICAgY29uc3QgZm9ybWF0dGVkID1cbiAgICAgIGRlZi5pZCA9PT0gJ2NhbGNpdW0nID8gYCR7cGh5c1ZhbC50b0ZpeGVkKDEpfSAke2RlZi51bml0fWAgOiBgJHtNYXRoLnJvdW5kKHBoeXNWYWwpfSAke2RlZi51bml0fWA7XG4gICAgcmVmLnZhbHVlVGV4dFxuICAgICAgLnNldFRleHQoZm9ybWF0dGVkKVxuICAgICAgLnNldENvbG9yKFxuICAgICAgICBsb29wLnpvbmUgPT09ICdkYW5nZXInXG4gICAgICAgICAgPyAnI2M0NDUzZCdcbiAgICAgICAgICA6IGxvb3Auem9uZSA9PT0gJ2NhdXRpb24nXG4gICAgICAgICAgPyAnI2I4N2EyNCdcbiAgICAgICAgICA6ICcjMjY3ODVlJ1xuICAgICAgKTtcblxuICAgIC8vIFRpbHRpbmcgQmFsYW5jZSBTY2FsZSBGdWxjcnVtIEJlYW0gYWJvdmUgZ2F1Z2VcbiAgICBjb25zdCBmeENlbnRlciA9IGxsLmdhdWdlWCArIGxsLmdhdWdlVyAqIDAuNSArIG94O1xuICAgIGNvbnN0IGZ5ID0gbGwuZnVsY3J1bVk7XG4gICAgY29uc3QgYmVhbUhhbGYgPSBNYXRoLm1pbihsbC5nYXVnZVcgKiAwLjM0LCA2OCk7XG4gICAgY29uc3QgdGlsdFJhZCA9ICgobG9vcC52YWx1ZSAtIDUwKSAvIDUwKSAqIDAuMjQ7XG4gICAgY29uc3QgZHggPSBNYXRoLmNvcyh0aWx0UmFkKSAqIGJlYW1IYWxmO1xuICAgIGNvbnN0IGR5ID0gTWF0aC5zaW4odGlsdFJhZCkgKiBiZWFtSGFsZjtcblxuICAgIC8vIEZ1bGNydW0gdHJpYW5nbGVcbiAgICBnLmZpbGxTdHlsZShkZWYuYWNjZW50SGV4LCAwLjg1KTtcbiAgICBnLmZpbGxUcmlhbmdsZShmeENlbnRlciwgZnkgKyAxLCBmeENlbnRlciAtIDYsIGZ5ICsgOSwgZnhDZW50ZXIgKyA2LCBmeSArIDkpO1xuICAgIC8vIEZ1bGNydW0gYmVhbVxuICAgIGcubGluZVN0eWxlKDMuNSwgUEFMRVRURS5pbmssIDAuNzIpO1xuICAgIGcuYmVnaW5QYXRoKCk7XG4gICAgZy5tb3ZlVG8oZnhDZW50ZXIgLSBkeCwgZnkgLSBkeSk7XG4gICAgZy5saW5lVG8oZnhDZW50ZXIgKyBkeCwgZnkgKyBkeSk7XG4gICAgZy5zdHJva2VQYXRoKCk7XG4gICAgLy8gQmVhbSBlbmQgcGFuc1xuICAgIGcuZmlsbFN0eWxlKGRlZi5kb3duSG9ybW9uZS5jb2xvckhleCwgMC45NSk7XG4gICAgZy5maWxsQ2lyY2xlKGZ4Q2VudGVyIC0gZHgsIGZ5IC0gZHksIDQuNSk7XG4gICAgZy5maWxsU3R5bGUoZGVmLnVwSG9ybW9uZS5jb2xvckhleCwgMC45NSk7XG4gICAgZy5maWxsQ2lyY2xlKGZ4Q2VudGVyICsgZHgsIGZ5ICsgZHksIDQuNSk7XG5cbiAgICAvLyBEdWFsLUdhdWdlIEhvcm1vbmUgRmVlZGJhY2sgTWV0ZXJcbiAgICBjb25zdCBneCA9IGxsLmdhdWdlWCArIG94O1xuICAgIGNvbnN0IGd5ID0gbGwuZ2F1Z2VZO1xuICAgIGNvbnN0IGd3ID0gbGwuZ2F1Z2VXO1xuICAgIGNvbnN0IGdoID0gbGwuZ2F1Z2VIO1xuICAgIGNvbnN0IHIgPSBnaCAqIDAuNTtcblxuICAgIC8vIEZ1bGwgdHJhY2sgYmFzZSAoY29yYWwgZGFuZ2VyIGV4dHJlbWVzKVxuICAgIGcuZmlsbFN0eWxlKFBBTEVUVEUuZGFuZ2VyQ29yYWxMaWdodCwgMSk7XG4gICAgZy5maWxsUm91bmRlZFJlY3QoZ3gsIGd5LCBndywgZ2gsIHIpO1xuXG4gICAgLy8gQ2F1dGlvbiBhbWJlciByZWdpb24gKDIwLi44MClcbiAgICBnLmZpbGxTdHlsZShQQUxFVFRFLmNhdXRpb25BbWJlckxpZ2h0LCAxKTtcbiAgICBnLmZpbGxSZWN0KFxuICAgICAgZ3ggKyBndyAqIChEQU5HRVJfTUlOIC8gMTAwKSxcbiAgICAgIGd5ICsgMSxcbiAgICAgIGd3ICogKChEQU5HRVJfTUFYIC0gREFOR0VSX01JTikgLyAxMDApLFxuICAgICAgZ2ggLSAyXG4gICAgKTtcblxuICAgIC8vIFNhZmUgaG9tZW9zdGF0aWMgZ3JlZW4vbWludCByYWlsICgzNS4uNjUpXG4gICAgY29uc3Qgc2FmZVggPSBneCArIGd3ICogKFNBRkVfTUlOIC8gMTAwKTtcbiAgICBjb25zdCBzYWZlVyA9IGd3ICogKChTQUZFX01BWCAtIFNBRkVfTUlOKSAvIDEwMCk7XG4gICAgZy5maWxsU3R5bGUoUEFMRVRURS5zYWZlTWludExpZ2h0LCAxKTtcbiAgICBnLmZpbGxSZWN0KHNhZmVYLCBneSArIDEsIHNhZmVXLCBnaCAtIDIpO1xuICAgIGcubGluZVN0eWxlKDIuMiwgUEFMRVRURS5zYWZlTWludCwgMC45NSk7XG4gICAgZy5zdHJva2VSZWN0KHNhZmVYLCBneSArIDEsIHNhZmVXLCBnaCAtIDIpO1xuXG4gICAgLy8gQ2VudGVyIGVxdWlsaWJyaXVtIHRpY2tcbiAgICBnLmxpbmVTdHlsZSgxLjUsIFBBTEVUVEUuc2FmZU1pbnQsIDAuNzUpO1xuICAgIGcuYmVnaW5QYXRoKCk7XG4gICAgZy5tb3ZlVG8oZ3ggKyBndyAqIDAuNSwgZ3kgKyAyKTtcbiAgICBnLmxpbmVUbyhneCArIGd3ICogMC41LCBneSArIGdoIC0gMik7XG4gICAgZy5zdHJva2VQYXRoKCk7XG5cbiAgICAvLyBPdXRlciByb3VuZGVkIGdhdWdlIGZyYW1lXG4gICAgZy5saW5lU3R5bGUoMS44LCBQQUxFVFRFLmluaywgMC4yOCk7XG4gICAgZy5zdHJva2VSb3VuZGVkUmVjdChneCwgZ3ksIGd3LCBnaCwgcik7XG5cbiAgICAvLyBBcnJpdmFsIGZsYXNoIGhhbG9cbiAgICBpZiAobG9vcC5hcnJpdmFsRmxhc2ggPiAwLjAyKSB7XG4gICAgICBmeC5saW5lU3R5bGUoNCAqIGxvb3AuYXJyaXZhbEZsYXNoLCBsb29wLmFycml2YWxDb2xvciwgbG9vcC5hcnJpdmFsRmxhc2ggKiAwLjc1KTtcbiAgICAgIGZ4LnN0cm9rZVJvdW5kZWRSZWN0KFxuICAgICAgICBneCAtIDMgKiAoMSAtIGxvb3AuYXJyaXZhbEZsYXNoKSxcbiAgICAgICAgZ3kgLSAzICogKDEgLSBsb29wLmFycml2YWxGbGFzaCksXG4gICAgICAgIGd3ICsgNiAqICgxIC0gbG9vcC5hcnJpdmFsRmxhc2gpLFxuICAgICAgICBnaCArIDYgKiAoMSAtIGxvb3AuYXJyaXZhbEZsYXNoKSxcbiAgICAgICAgciArIDJcbiAgICAgICk7XG4gICAgfVxuXG4gICAgLy8gQ3VycmVudCBsZXZlbCBpbmRpY2F0b3IgcGlsbFxuICAgIGNvbnN0IG5lZWRsZVggPSBneCArIE1hdGgubWF4KDYsIE1hdGgubWluKGd3IC0gNiwgKGxvb3AudmFsdWUgLyAxMDApICogZ3cpKTtcbiAgICBjb25zdCBwaWxsQ29sID1cbiAgICAgIGxvb3Auem9uZSA9PT0gJ2RhbmdlcidcbiAgICAgICAgPyBQQUxFVFRFLmRhbmdlckNvcmFsXG4gICAgICAgIDogbG9vcC56b25lID09PSAnY2F1dGlvbidcbiAgICAgICAgPyBQQUxFVFRFLmNhdXRpb25BbWJlclxuICAgICAgICA6IFBBTEVUVEUuc2FmZU1pbnQ7XG4gICAgZy5maWxsU3R5bGUocGlsbENvbCwgMSk7XG4gICAgZy5maWxsUm91bmRlZFJlY3QobmVlZGxlWCAtIDYsIGd5IC0gMywgMTIsIGdoICsgNiwgNik7XG4gICAgZy5saW5lU3R5bGUoMiwgMHhmZmZmZmYsIDEpO1xuICAgIGcuc3Ryb2tlUm91bmRlZFJlY3QobmVlZGxlWCAtIDYsIGd5IC0gMywgMTIsIGdoICsgNiwgNik7XG5cbiAgICAvLyBDdXJ2ZWQgQmxvb2RzdHJlYW0gVmVzc2VscyAoXCJTbG93LU1haWxcIiBQYXRod2F5cylcbiAgICBjb25zdCB2ZXNzZWxXaWR0aCA9IGxvb3AuY2xhbXBBY3RpdmUgPyA3IDogMTI7XG4gICAgdGhpcy5kcmF3Q3VydmVkVmVzc2VsKGcsIGxsLmxlZnRWZXNzZWxQdHMsIGRlZi5kb3duSG9ybW9uZS5jb2xvckhleCwgdmVzc2VsV2lkdGgsIGxvb3AuY2xhbXBBY3RpdmUsIG94KTtcbiAgICB0aGlzLmRyYXdDdXJ2ZWRWZXNzZWwoZywgbGwucmlnaHRWZXNzZWxQdHMsIGRlZi51cEhvcm1vbmUuY29sb3JIZXgsIHZlc3NlbFdpZHRoLCBsb29wLmNsYW1wQWN0aXZlLCBveCk7XG5cbiAgICAvLyBTdWJ0bGUgY2VudGVyIGRpc3R1cmJhbmNlIHBhdGh3YXlcbiAgICB0aGlzLmRyYXdDdXJ2ZWRWZXNzZWwoZywgbGwuY2VudGVyVmVzc2VsUHRzLCBQQUxFVFRFLnZlc3NlbFN0cm9rZSwgbG9vcC5jbGFtcEFjdGl2ZSA/IDQgOiA2LCBsb29wLmNsYW1wQWN0aXZlLCBveCwgMC4zMik7XG5cbiAgICAvLyBWZXNzZWwgQ2xhbXAgVmFsdmUgUmluZyAmIFN0YXR1c1xuICAgIGNvbnN0IGNsYW1wU2NhbGVCYXNlID0gKGxsLmNsYW1wUmFkaXVzICogMS41NSkgLyAyNTY7XG4gICAgY29uc3QgY2xhbXBCb3VuY2UgPSAxICsgcmVmLmNsYW1wUHJlc3NBbmltICogMC4xNDtcbiAgICByZWYuY2xhbXBTcHJpdGVcbiAgICAgIC5zZXRQb3NpdGlvbihsbC5jbGFtcFggKyBveCwgbGwuY2xhbXBZKVxuICAgICAgLnNldFNjYWxlKGNsYW1wU2NhbGVCYXNlICogY2xhbXBCb3VuY2UpXG4gICAgICAuc2V0QW5nbGUobG9vcC5jbGFtcEFjdGl2ZSA/IDE0IDogMClcbiAgICAgIC5zZXRUaW50KGxvb3AuY2xhbXBMb2Nrb3V0ID4gMCA/IDB4YmRiN2FkIDogbG9vcC5jbGFtcEFjdGl2ZSA/IDB4ZmZjZmM3IDogMHhmZmZmZmYpO1xuXG4gICAgLy8gQ2xhbXAgYmFja2luZyBoYWxvICsgZW5lcmd5IGFyY1xuICAgIGcuZmlsbFN0eWxlKGxvb3AuY2xhbXBBY3RpdmUgPyBQQUxFVFRFLmRhbmdlckNvcmFsTGlnaHQgOiBQQUxFVFRFLmNyZWFtQmcsIDAuOTQpO1xuICAgIGcuZmlsbENpcmNsZShsbC5jbGFtcFggKyBveCwgbGwuY2xhbXBZLCBsbC5jbGFtcFJhZGl1cyk7XG4gICAgZy5saW5lU3R5bGUoMi41LCBsb29wLmNsYW1wQWN0aXZlID8gUEFMRVRURS5jbGFtcEFjdGl2ZSA6IFBBTEVUVEUuY2FyZEJvcmRlciwgMC45KTtcbiAgICBnLnN0cm9rZUNpcmNsZShsbC5jbGFtcFggKyBveCwgbGwuY2xhbXBZLCBsbC5jbGFtcFJhZGl1cyk7XG5cbiAgICAvLyBDaGFyZ2UgYXJjIGFyb3VuZCBjbGFtcFxuICAgIGNvbnN0IHN0YXJ0QW5nbGUgPSAtTWF0aC5QSSAqIDAuNTtcbiAgICBjb25zdCBlbmRBbmdsZSA9IHN0YXJ0QW5nbGUgKyBNYXRoLlBJICogMiAqIGxvb3AuY2xhbXBFbmVyZ3k7XG4gICAgZngubGluZVN0eWxlKFxuICAgICAgMy41LFxuICAgICAgbG9vcC5jbGFtcExvY2tvdXQgPiAwXG4gICAgICAgID8gUEFMRVRURS5kYW5nZXJDb3JhbFxuICAgICAgICA6IGxvb3AuY2xhbXBBY3RpdmVcbiAgICAgICAgPyBQQUxFVFRFLmNsYW1wQWN0aXZlXG4gICAgICAgIDogUEFMRVRURS5zYWZlTWludCxcbiAgICAgIDAuOTVcbiAgICApO1xuICAgIGZ4LmJlZ2luUGF0aCgpO1xuICAgIGZ4LmFyYyhsbC5jbGFtcFggKyBveCwgbGwuY2xhbXBZLCBsbC5jbGFtcFJhZGl1cyArIDIsIHN0YXJ0QW5nbGUsIGVuZEFuZ2xlLCBmYWxzZSk7XG4gICAgZnguc3Ryb2tlUGF0aCgpO1xuXG4gICAgY29uc3QgY2xhbXBUeHQgPVxuICAgICAgbG9vcC5jbGFtcExvY2tvdXQgPiAwXG4gICAgICAgID8gJ0NPT0xJTkcnXG4gICAgICAgIDogbG9vcC5jbGFtcEFjdGl2ZVxuICAgICAgICA/ICdQSU5DSEVEJ1xuICAgICAgICA6IHRoaXMuaXNDb2Fyc2VQb2ludGVyXG4gICAgICAgID8gJ0NMQU1QJ1xuICAgICAgICA6IGBbJHtkZWYuY2xhbXBLZXlIaW50fV0gQ0xBTVBgO1xuICAgIHJlZi5jbGFtcExhYmVsXG4gICAgICAuc2V0VGV4dChjbGFtcFR4dClcbiAgICAgIC5zZXRQb3NpdGlvbihsbC5jbGFtcFggKyBveCwgbGwuY2xhbXBZICsgbGwuY2xhbXBSYWRpdXMgKyAodGhpcy5sYXlvdXQuY29tcGFjdCA/IDkgOiAxMikpXG4gICAgICAuc2V0Q29sb3IobG9vcC5jbGFtcEFjdGl2ZSA/ICcjYzQ0NTNkJyA6IFBBTEVUVEUuaW5rU29mdEhleCk7XG5cbiAgICAvLyBPcHBvc2luZyBIb3Jtb25lIEVtaXR0ZXIgQnV0dG9uc1xuICAgIHRoaXMuZHJhd0hvcm1vbmVCdXR0b24oXG4gICAgICBnLFxuICAgICAgbGwuZG93bkJ0blggKyBveCxcbiAgICAgIGxsLmJ0blksXG4gICAgICBsbC5idG5XLFxuICAgICAgbGwuYnRuSCxcbiAgICAgIGRlZi5kb3duSG9ybW9uZS5jb2xvckhleCxcbiAgICAgIGxvb3AuY29vbGRvd25Eb3duIC8gMC4yOCxcbiAgICAgIHJlZi5kb3duUHJlc3NBbmltXG4gICAgKTtcbiAgICB0aGlzLmRyYXdIb3Jtb25lQnV0dG9uKFxuICAgICAgZyxcbiAgICAgIGxsLnVwQnRuWCArIG94LFxuICAgICAgbGwuYnRuWSxcbiAgICAgIGxsLmJ0blcsXG4gICAgICBsbC5idG5ILFxuICAgICAgZGVmLnVwSG9ybW9uZS5jb2xvckhleCxcbiAgICAgIGxvb3AuY29vbGRvd25VcCAvIDAuMjgsXG4gICAgICByZWYudXBQcmVzc0FuaW1cbiAgICApO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3Q3VydmVkVmVzc2VsKFxuICAgIGc6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcyxcbiAgICBwdHM6IFtWZWMyLCBWZWMyLCBWZWMyLCBWZWMyXSxcbiAgICB0aW50SGV4OiBudW1iZXIsXG4gICAgd2lkdGg6IG51bWJlcixcbiAgICBjbGFtcGVkOiBib29sZWFuLFxuICAgIG94OiBudW1iZXIsXG4gICAgYWxwaGEgPSAwLjQ1XG4gICk6IHZvaWQge1xuICAgIGNvbnN0IHN0ZXBzID0gMTg7XG4gICAgLy8gT3V0ZXIgdHJhbnNsdWNlbnQgdmVzc2VsIHdhbGxcbiAgICBnLmxpbmVTdHlsZSh3aWR0aCArIDQsIFBBTEVUVEUudmVzc2VsQmcsIDAuOSk7XG4gICAgZy5iZWdpblBhdGgoKTtcbiAgICBmb3IgKGxldCBzID0gMDsgcyA8PSBzdGVwczsgcysrKSB7XG4gICAgICBjb25zdCBwID0gY3ViaWNCZXppZXIocHRzWzBdLCBwdHNbMV0sIHB0c1syXSwgcHRzWzNdLCBzIC8gc3RlcHMpO1xuICAgICAgaWYgKHMgPT09IDApIGcubW92ZVRvKHAueCArIG94LCBwLnkpO1xuICAgICAgZWxzZSBnLmxpbmVUbyhwLnggKyBveCwgcC55KTtcbiAgICB9XG4gICAgZy5zdHJva2VQYXRoKCk7XG5cbiAgICAvLyBJbm5lciB0aW50ZWQgcGxhc21hIGNoYW5uZWxcbiAgICBnLmxpbmVTdHlsZSh3aWR0aCwgdGludEhleCwgYWxwaGEpO1xuICAgIGcuYmVnaW5QYXRoKCk7XG4gICAgZm9yIChsZXQgcyA9IDA7IHMgPD0gc3RlcHM7IHMrKykge1xuICAgICAgY29uc3QgcCA9IGN1YmljQmV6aWVyKHB0c1swXSwgcHRzWzFdLCBwdHNbMl0sIHB0c1szXSwgcyAvIHN0ZXBzKTtcbiAgICAgIGlmIChzID09PSAwKSBnLm1vdmVUbyhwLnggKyBveCwgcC55KTtcbiAgICAgIGVsc2UgZy5saW5lVG8ocC54ICsgb3gsIHAueSk7XG4gICAgfVxuICAgIGcuc3Ryb2tlUGF0aCgpO1xuXG4gICAgLy8gU29mdCBhbmltYXRlZCBmbG93IGJ1YmJsZXNcbiAgICBjb25zdCBmbG93U3BlZWQgPSBjbGFtcGVkID8gMC4xNiA6IDAuNDg7XG4gICAgZm9yIChsZXQgYiA9IDA7IGIgPCAzOyBiKyspIHtcbiAgICAgIGNvbnN0IHQgPSAodGhpcy5zaW0uZWxhcHNlZCAqIGZsb3dTcGVlZCArIGIgLyAzKSAlIDE7XG4gICAgICBjb25zdCBwID0gY3ViaWNCZXppZXIocHRzWzBdLCBwdHNbMV0sIHB0c1syXSwgcHRzWzNdLCB0KTtcbiAgICAgIGcuZmlsbFN0eWxlKDB4ZmZmZmZmLCAwLjU1KTtcbiAgICAgIGcuZmlsbENpcmNsZShwLnggKyBveCwgcC55LCBNYXRoLm1heCgyLCB3aWR0aCAqIDAuMjIpKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGRyYXdIb3Jtb25lQnV0dG9uKFxuICAgIGc6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcyxcbiAgICBjeDogbnVtYmVyLFxuICAgIGN5OiBudW1iZXIsXG4gICAgdzogbnVtYmVyLFxuICAgIGg6IG51bWJlcixcbiAgICBjb2xvckhleDogbnVtYmVyLFxuICAgIGNvb2xkb3duUmF0aW86IG51bWJlcixcbiAgICBwcmVzc0FuaW06IG51bWJlclxuICApOiB2b2lkIHtcbiAgICBjb25zdCB5T2ZmID0gcHJlc3NBbmltICogMztcbiAgICBjb25zdCB4ID0gY3ggLSB3ICogMC41O1xuICAgIGNvbnN0IHkgPSBjeSAtIGggKiAwLjUgKyB5T2ZmO1xuICAgIGNvbnN0IHJhZCA9IDE0O1xuXG4gICAgLy8gVGFjdGlsZSBkcm9wIHNoYWRvd1xuICAgIGcuZmlsbFN0eWxlKFBBTEVUVEUuaW5rLCAwLjE2KTtcbiAgICBnLmZpbGxSb3VuZGVkUmVjdCh4LCB5ICsgNCAtIHlPZmYgKiAwLjYsIHcsIGgsIHJhZCk7XG5cbiAgICAvLyBCdXR0b24gYm9keVxuICAgIGcuZmlsbFN0eWxlKGNvbG9ySGV4LCBjb29sZG93blJhdGlvID4gMC4wNSA/IDAuNzIgOiAxKTtcbiAgICBnLmZpbGxSb3VuZGVkUmVjdCh4LCB5LCB3LCBoLCByYWQpO1xuXG4gICAgLy8gVG9wIGhpZ2hsaWdodCBzaGVlblxuICAgIGcuZmlsbFN0eWxlKDB4ZmZmZmZmLCAwLjIyKTtcbiAgICBnLmZpbGxSb3VuZGVkUmVjdCh4ICsgNCwgeSArIDMsIHcgLSA4LCBoICogMC4zNiwgcmFkICogMC42KTtcblxuICAgIC8vIENyaXNwIG91dGxpbmVcbiAgICBnLmxpbmVTdHlsZSgyLCBQQUxFVFRFLmluaywgMC4yMik7XG4gICAgZy5zdHJva2VSb3VuZGVkUmVjdCh4LCB5LCB3LCBoLCByYWQpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3Umh5dGhtV2lkZ2V0KFxuICAgIGc6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcyxcbiAgICBmeDogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzXG4gICk6IHZvaWQge1xuICAgIGNvbnN0IGxheSA9IHRoaXMubGF5b3V0O1xuICAgIGNvbnN0IHJociA9IGxheS5yaHl0aG1IaXRSZWN0O1xuICAgIGNvbnN0IHJjID0gbGF5LnJoeXRobUNlbnRlcjtcbiAgICBjb25zdCByYWQgPSBsYXkucmh5dGhtUmFkaXVzO1xuXG4gICAgLy8gQmFja2luZyBwaWxsIGNvbnRhaW5lclxuICAgIGcuZmlsbFN0eWxlKFBBTEVUVEUuY2FyZEZpbGwsIDAuOTUpO1xuICAgIGcuZmlsbFJvdW5kZWRSZWN0KHJoci54LCByaHIueSwgcmhyLncsIHJoci5oLCByaHIuaCAqIDAuNSk7XG4gICAgZy5saW5lU3R5bGUoMiwgUEFMRVRURS5yaHl0aG1MYXZlbmRlciwgMC42KTtcbiAgICBnLnN0cm9rZVJvdW5kZWRSZWN0KHJoci54LCByaHIueSwgcmhyLncsIHJoci5oLCByaHIuaCAqIDAuNSk7XG5cbiAgICAvLyBUYXJnZXQgc3dlZXQtc3BvdCByaW5nXG4gICAgY29uc3QgZGlzdFRvUGVhayA9IE1hdGgubWluKHRoaXMuc2ltLmJlYXRQaGFzZSwgMSAtIHRoaXMuc2ltLmJlYXRQaGFzZSk7XG4gICAgY29uc3QgaW5Td2VldFNwb3QgPSBkaXN0VG9QZWFrIDw9IDAuMTg7XG5cbiAgICBnLmZpbGxTdHlsZShpblN3ZWV0U3BvdCA/IFBBTEVUVEUuc2FmZU1pbnRMaWdodCA6IDB4ZjJlZWZjLCAxKTtcbiAgICBnLmZpbGxDaXJjbGUocmMueCwgcmMueSwgcmFkICogdGhpcy5yaHl0aG1QdWxzZVNjYWxlKTtcbiAgICBnLmxpbmVTdHlsZSgzLCBpblN3ZWV0U3BvdCA/IFBBTEVUVEUuc2FmZU1pbnQgOiBQQUxFVFRFLnJoeXRobUxhdmVuZGVyLCAwLjk1KTtcbiAgICBnLnN0cm9rZUNpcmNsZShyYy54LCByYy55LCByYWQgKiB0aGlzLnJoeXRobVB1bHNlU2NhbGUpO1xuXG4gICAgLy8gSW5uZXIgaGVhcnRiZWF0IGRvdFxuICAgIGcuZmlsbFN0eWxlKGluU3dlZXRTcG90ID8gUEFMRVRURS5zYWZlTWludCA6IFBBTEVUVEUucmh5dGhtTGF2ZW5kZXIsIDAuOSk7XG4gICAgZy5maWxsQ2lyY2xlKHJjLngsIHJjLnksIChpblN3ZWV0U3BvdCA/IDcgOiA1KSAqIHRoaXMucmh5dGhtUHVsc2VTY2FsZSk7XG5cbiAgICAvLyBTaHJpbmtpbmcgYXBwcm9hY2hpbmcgYmVhdCByaW5nIChwcm9ncmVzcyAwLi4xIC0+IHNocmlua3MgZnJvbSAxLjkqcmFkIGRvd24gdG8gMS4wKnJhZClcbiAgICBjb25zdCBhcHByb2FjaFJhZGl1cyA9IHJhZCAqICgxLjAgKyAoMSAtIHRoaXMuc2ltLmJlYXRQaGFzZSkgKiAwLjk1KTtcbiAgICBjb25zdCBhcHByb2FjaEFscGhhID0gTWF0aC5taW4oMC45NSwgMC4yNSArIHRoaXMuc2ltLmJlYXRQaGFzZSAqIDAuNzUpO1xuICAgIGZ4LmxpbmVTdHlsZShcbiAgICAgIGluU3dlZXRTcG90ID8gMy41IDogMi4yLFxuICAgICAgdGhpcy5zaW0uYWN0aXZlRXZlbnQ/LnR5cGUgPT09ICdhZHJlbmFsaW5lX3NwaWtlJ1xuICAgICAgICA/IFBBTEVUVEUuYWRyZW5hbGluZVJlZFxuICAgICAgICA6IFBBTEVUVEUucmh5dGhtTWludCxcbiAgICAgIGFwcHJvYWNoQWxwaGFcbiAgICApO1xuICAgIGZ4LnN0cm9rZUNpcmNsZShyYy54LCByYy55LCBhcHByb2FjaFJhZGl1cyk7XG5cbiAgICAvLyBVcGRhdGUgcmh5dGhtIGxhYmVsc1xuICAgIHRoaXMucmh5dGhtU3RyZWFrVGV4dC5zZXRUZXh0KFxuICAgICAgdGhpcy5zaW0ucmh5dGhtU3RyZWFrID4gMFxuICAgICAgICA/IGBTWU5DIFNUUkVBSyB4JHt0aGlzLnNpbS5yaHl0aG1TdHJlYWt9IFx1MjAyMiArQ0FMTWBcbiAgICAgICAgOiAnVEFQIFJJTkcgT04gQkVBVCBUTyBDQUxNIExPT1BTJ1xuICAgICk7XG5cbiAgICBpZiAodGhpcy5zaW0ucmh5dGhtRmVlZGJhY2tUaW1lciA+IDAgJiYgdGhpcy5zaW0ubGFzdFJoeXRobUZlZWRiYWNrICE9PSAnbm9uZScpIHtcbiAgICAgIGNvbnN0IHR4dCA9XG4gICAgICAgIHRoaXMuc2ltLmxhc3RSaHl0aG1GZWVkYmFjayA9PT0gJ3BlcmZlY3QnXG4gICAgICAgICAgPyAnUEVSRkVDVCBTWU5DISdcbiAgICAgICAgICA6IHRoaXMuc2ltLmxhc3RSaHl0aG1GZWVkYmFjayA9PT0gJ2dvb2QnXG4gICAgICAgICAgPyAnR09PRCBTWU5DJ1xuICAgICAgICAgIDogJ1RSWSBPTiBUSEUgTUlOVCBSSU5HJztcbiAgICAgIGNvbnN0IGNvbCA9XG4gICAgICAgIHRoaXMuc2ltLmxhc3RSaHl0aG1GZWVkYmFjayA9PT0gJ21pc3MnID8gJyNjOTUzNGInIDogJyMyMzgyNjInO1xuICAgICAgdGhpcy5yaHl0aG1GZWVkYmFja1RleHQuc2V0VGV4dCh0eHQpLnNldENvbG9yKGNvbCkuc2V0QWxwaGEoMSk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMucmh5dGhtRmVlZGJhY2tUZXh0LnNldEFscGhhKDApO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgc3luY0NhcHN1bGVTcHJpdGVzKCk6IHZvaWQge1xuICAgIGNvbnN0IGFjdGl2ZUlkcyA9IG5ldyBTZXQ8bnVtYmVyPigpO1xuXG4gICAgZm9yIChjb25zdCBjIG9mIHRoaXMuc2ltLmNhcHN1bGVzKSB7XG4gICAgICBhY3RpdmVJZHMuYWRkKGMuaWQpO1xuICAgICAgbGV0IHNwID0gdGhpcy5jYXBzdWxlU3ByaXRlcy5nZXQoYy5pZCk7XG4gICAgICBpZiAoIXNwKSB7XG4gICAgICAgIHNwID0gdGhpcy5hZGRcbiAgICAgICAgICAuaW1hZ2UoMCwgMCwgJ2NhcHN1bGVfbGV0dGVyJylcbiAgICAgICAgICAuc2V0T3JpZ2luKDAuNSwgMC41KVxuICAgICAgICAgIC5zZXREZXB0aCgxMCk7XG4gICAgICAgIHRoaXMuY2Fwc3VsZVNwcml0ZXMuc2V0KGMuaWQsIHNwKTtcbiAgICAgIH1cblxuICAgICAgY29uc3QgbGwgPSB0aGlzLmxheW91dC5sb29wc1tjLmxvb3BJbmRleF07XG4gICAgICBjb25zdCBwdHMgPVxuICAgICAgICBjLmRpcmVjdGlvbiA8IDBcbiAgICAgICAgICA/IGxsLmxlZnRWZXNzZWxQdHNcbiAgICAgICAgICA6IGMuZGlyZWN0aW9uID4gMFxuICAgICAgICAgID8gbGwucmlnaHRWZXNzZWxQdHNcbiAgICAgICAgICA6IGxsLmNlbnRlclZlc3NlbFB0cztcblxuICAgICAgY29uc3QgcG9zID0gY3ViaWNCZXppZXIocHRzWzBdLCBwdHNbMV0sIHB0c1syXSwgcHRzWzNdLCBjLnByb2dyZXNzKTtcbiAgICAgIGNvbnN0IHRhbiA9IGN1YmljQmV6aWVyVGFuZ2VudChwdHNbMF0sIHB0c1sxXSwgcHRzWzJdLCBwdHNbM10sIGMucHJvZ3Jlc3MpO1xuICAgICAgY29uc3QgZ2VudGxlVGlsdCA9IE1hdGgubWF4KC0wLjI4LCBNYXRoLm1pbigwLjI4LCB0YW4ueCAvIE1hdGgubWF4KDgwLCBNYXRoLmFicyh0YW4ueSkpKSk7XG5cbiAgICAgIGNvbnN0IHRhcmdldFB4ID0gdGhpcy5sYXlvdXQuY29tcGFjdCA/IDI4IDogMzY7XG4gICAgICBjb25zdCBwdWxzZVNjYWxlID0gMSArIE1hdGguc2luKGMucHJvZ3Jlc3MgKiBNYXRoLlBJKSAqIDAuMTQ7XG4gICAgICBzcC5zZXRQb3NpdGlvbihwb3MueCwgcG9zLnkpXG4gICAgICAgIC5zZXRSb3RhdGlvbihnZW50bGVUaWx0KVxuICAgICAgICAuc2V0U2NhbGUoKHRhcmdldFB4IC8gMjU2KSAqIHB1bHNlU2NhbGUpXG4gICAgICAgIC5zZXRUaW50KGMuY29sb3JIZXgpO1xuICAgIH1cblxuICAgIC8vIFJlbW92ZSBkZWxpdmVyZWQgY2Fwc3VsZXNcbiAgICBmb3IgKGNvbnN0IFtpZCwgc3BdIG9mIHRoaXMuY2Fwc3VsZVNwcml0ZXMuZW50cmllcygpKSB7XG4gICAgICBpZiAoIWFjdGl2ZUlkcy5oYXMoaWQpKSB7XG4gICAgICAgIHNwLmRlc3Ryb3koKTtcbiAgICAgICAgdGhpcy5jYXBzdWxlU3ByaXRlcy5kZWxldGUoaWQpO1xuICAgICAgfVxuICAgIH1cbiAgfVxufVxuIiwgImltcG9ydCB7IEV2ZW50VHlwZSwgTG9vcERlZmluaXRpb24gfSBmcm9tICcuL3R5cGVzJztcblxuZXhwb3J0IGNvbnN0IFBBTEVUVEUgPSB7XG4gIGNyZWFtQmc6IDB4ZmFmNmVlLFxuICBjYXJkRmlsbDogMHhmZmZjZjcsXG4gIGNhcmRCb3JkZXI6IDB4ZDVjZmM0LFxuICBpbms6IDB4MmMzODQ3LFxuICBpbmtIZXg6ICcjMmMzODQ3JyxcbiAgaW5rU29mdEhleDogJyM1YzZiN2QnLFxuICBzYWZlTWludDogMHg2MmNjYWEsXG4gIHNhZmVNaW50TGlnaHQ6IDB4ZGJmNGVhLFxuICBjYXV0aW9uQW1iZXI6IDB4ZjRjNDdhLFxuICBjYXV0aW9uQW1iZXJMaWdodDogMHhmZWYyZGMsXG4gIGRhbmdlckNvcmFsOiAweGU5N2I3MixcbiAgZGFuZ2VyQ29yYWxMaWdodDogMHhmY2UxZGUsXG4gIHZlc3NlbEJnOiAweGVlZThkZixcbiAgdmVzc2VsU3Ryb2tlOiAweGM4YmZiMixcbiAgY2xhbXBCcmFzczogMHhkOWE4NWIsXG4gIGNsYW1wQWN0aXZlOiAweGU2ODQ2ZSxcbiAgcmh5dGhtTGF2ZW5kZXI6IDB4OWI4YmUwLFxuICByaHl0aG1NaW50OiAweDVjYzlhNSxcbiAgYWRyZW5hbGluZVJlZDogMHhlODVmNWMsXG59O1xuXG5leHBvcnQgY29uc3QgU0FGRV9NSU4gPSAzNTtcbmV4cG9ydCBjb25zdCBTQUZFX01BWCA9IDY1O1xuZXhwb3J0IGNvbnN0IERBTkdFUl9NSU4gPSAyMDtcbmV4cG9ydCBjb25zdCBEQU5HRVJfTUFYID0gODA7XG5cbmV4cG9ydCBjb25zdCBMT09QX0RFRlM6IExvb3BEZWZpbml0aW9uW10gPSBbXG4gIHtcbiAgICBpZDogJ2dsdWNvc2UnLFxuICAgIGluZGV4OiAwLFxuICAgIHRpdGxlOiAnQmxvb2QgR2x1Y29zZScsXG4gICAgdW5pdDogJ21nL2RMJyxcbiAgICBtaW5EaXNwbGF5OiA0MCxcbiAgICBtYXhEaXNwbGF5OiAxODAsXG4gICAgZ2xhbmRUZXh0dXJlOiAnZ2xhbmRfcGFuY3JlYXMnLFxuICAgIGFjY2VudEhleDogMHhlZjlmNmIsXG4gICAgYWNjZW50Q3NzOiAnI2VmOWY2YicsXG4gICAgc29mdEJnSGV4OiAweGZmZjVlYyxcbiAgICBkb3duSG9ybW9uZToge1xuICAgICAgbmFtZTogJ0luc3VsaW4nLFxuICAgICAgc2hvcnROYW1lOiAnSU5TVUxJTicsXG4gICAgICBjb2xvckhleDogMHg1YmM1YmUsXG4gICAgICBrZXlIaW50OiAnUScsXG4gICAgfSxcbiAgICB1cEhvcm1vbmU6IHtcbiAgICAgIG5hbWU6ICdHbHVjYWdvbicsXG4gICAgICBzaG9ydE5hbWU6ICdHTFVDQUdPTicsXG4gICAgICBjb2xvckhleDogMHhmMmEwNjMsXG4gICAgICBrZXlIaW50OiAnQScsXG4gICAgfSxcbiAgICBjbGFtcEtleUhpbnQ6ICcxJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnY2FsY2l1bScsXG4gICAgaW5kZXg6IDEsXG4gICAgdGl0bGU6ICdCbG9vZCBDYWxjaXVtJyxcbiAgICB1bml0OiAnbWcvZEwnLFxuICAgIG1pbkRpc3BsYXk6IDcuMCxcbiAgICBtYXhEaXNwbGF5OiAxMi4wLFxuICAgIGdsYW5kVGV4dHVyZTogJ2dsYW5kX3BhcmF0aHlyb2lkJyxcbiAgICBhY2NlbnRIZXg6IDB4OWI4YmUwLFxuICAgIGFjY2VudENzczogJyM5YjhiZTAnLFxuICAgIHNvZnRCZ0hleDogMHhmNmYzZmUsXG4gICAgZG93bkhvcm1vbmU6IHtcbiAgICAgIG5hbWU6ICdDYWxjaXRvbmluJyxcbiAgICAgIHNob3J0TmFtZTogJ0NBTENJVE9OSU4nLFxuICAgICAgY29sb3JIZXg6IDB4OWY4YmUzLFxuICAgICAga2V5SGludDogJ1cnLFxuICAgIH0sXG4gICAgdXBIb3Jtb25lOiB7XG4gICAgICBuYW1lOiAnUGFyYXRoeXJvaWQgUFRIJyxcbiAgICAgIHNob3J0TmFtZTogJ1BUSCcsXG4gICAgICBjb2xvckhleDogMHg2YjljZTgsXG4gICAgICBrZXlIaW50OiAnUycsXG4gICAgfSxcbiAgICBjbGFtcEtleUhpbnQ6ICcyJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnbWV0YWJvbGlzbScsXG4gICAgaW5kZXg6IDIsXG4gICAgdGl0bGU6ICdNZXRhYm9saWMgUmF0ZScsXG4gICAgdW5pdDogJyUgQk1SJyxcbiAgICBtaW5EaXNwbGF5OiA2MCxcbiAgICBtYXhEaXNwbGF5OiAxNDAsXG4gICAgZ2xhbmRUZXh0dXJlOiAnZ2xhbmRfdGh5cm9pZCcsXG4gICAgYWNjZW50SGV4OiAweDVjYzdhMyxcbiAgICBhY2NlbnRDc3M6ICcjNWNjN2EzJyxcbiAgICBzb2Z0QmdIZXg6IDB4ZjFmYmY2LFxuICAgIGRvd25Ib3Jtb25lOiB7XG4gICAgICBuYW1lOiAnSW5oaWJpdCAvIFJlc3QnLFxuICAgICAgc2hvcnROYW1lOiAnUkVTVCcsXG4gICAgICBjb2xvckhleDogMHg2MWJhOWUsXG4gICAgICBrZXlIaW50OiAnRScsXG4gICAgfSxcbiAgICB1cEhvcm1vbmU6IHtcbiAgICAgIG5hbWU6ICdUaHlyb2lkIFQzL1Q0JyxcbiAgICAgIHNob3J0TmFtZTogJ1QzIC8gVDQnLFxuICAgICAgY29sb3JIZXg6IDB4ZWI3ZjdmLFxuICAgICAga2V5SGludDogJ0QnLFxuICAgIH0sXG4gICAgY2xhbXBLZXlIaW50OiAnMycsXG4gIH0sXG5dO1xuXG5leHBvcnQgaW50ZXJmYWNlIEV2ZW50TWV0YSB7XG4gIHR5cGU6IEV2ZW50VHlwZTtcbiAgdGl0bGU6IHN0cmluZztcbiAgc3VidGl0bGU6IHN0cmluZztcbiAgZHVyYXRpb246IG51bWJlcjtcbiAgYWNjZW50SGV4OiBudW1iZXI7XG4gIGFjY2VudENzczogc3RyaW5nO1xufVxuXG5leHBvcnQgY29uc3QgRVZFTlRfTUVUQTogUmVjb3JkPEV2ZW50VHlwZSwgRXZlbnRNZXRhPiA9IHtcbiAgcG9zdF9mZWFzdDoge1xuICAgIHR5cGU6ICdwb3N0X2ZlYXN0JyxcbiAgICB0aXRsZTogJ1BPU1QtRkVBU1QgU1VHQVIgU1VSR0UnLFxuICAgIHN1YnRpdGxlOiAnR2x1Y29zZSByaXNpbmcgZmFzdCBcdTIwMTQgc2VuZCBJbnN1bGluICYgd2F0Y2ggTWV0YWJvbGljIGRvbWlubyEnLFxuICAgIGR1cmF0aW9uOiA3LjUsXG4gICAgYWNjZW50SGV4OiAweGVmOWY2YixcbiAgICBhY2NlbnRDc3M6ICcjZTA4NDRhJyxcbiAgfSxcbiAgbWFyYXRob25fZHJhaW46IHtcbiAgICB0eXBlOiAnbWFyYXRob25fZHJhaW4nLFxuICAgIHRpdGxlOiAnTUFSQVRIT04gRFJBSU4nLFxuICAgIHN1YnRpdGxlOiAnR2x1Y29zZSBkcm9wcGluZyAmIE1ldGFib2xpc20gY2xpbWJpbmcgXHUyMDE0IEdsdWNhZ29uICsgUmVzdCEnLFxuICAgIGR1cmF0aW9uOiA4LjAsXG4gICAgYWNjZW50SGV4OiAweDYzOWNlNixcbiAgICBhY2NlbnRDc3M6ICcjNGE4M2NmJyxcbiAgfSxcbiAgY2FsY2l1bV9kaXA6IHtcbiAgICB0eXBlOiAnY2FsY2l1bV9kaXAnLFxuICAgIHRpdGxlOiAnQ0FMQ0lVTSBESVAnLFxuICAgIHN1YnRpdGxlOiAnQmxvb2QgQ2FsY2l1bSBmYWxsaW5nIFx1MjAxNCBwdWxzZSBQVEggJiBjbGFtcCB0byBwcmV2ZW50IG92ZXJzaG9vdCEnLFxuICAgIGR1cmF0aW9uOiA3LjAsXG4gICAgYWNjZW50SGV4OiAweDliOGJlMCxcbiAgICBhY2NlbnRDc3M6ICcjN2M2YWM3JyxcbiAgfSxcbiAgYWRyZW5hbGluZV9zcGlrZToge1xuICAgIHR5cGU6ICdhZHJlbmFsaW5lX3NwaWtlJyxcbiAgICB0aXRsZTogJ0FEUkVOQUxJTkUgU1RSRVNTIFNQSUtFIScsXG4gICAgc3VidGl0bGU6ICdTdXJnZSBub3cgXHUyMDE0IHByZXBhcmUgZm9yIHN1ZGRlbiBFbmVyZ3kgQ3Jhc2ghIENsYW1wICYgU3luYyEnLFxuICAgIGR1cmF0aW9uOiA5LjAsXG4gICAgYWNjZW50SGV4OiAweGU4NjU2MCxcbiAgICBhY2NlbnRDc3M6ICcjZDQ0YjQ2JyxcbiAgfSxcbn07XG5cbmV4cG9ydCBjb25zdCBTSU1fQ09ORklHID0ge1xuICBzaGlmdER1cmF0aW9uU2Vjb25kczogMjgsXG4gIHB1bHNlQ29vbGRvd25TZWNvbmRzOiAwLjI4LFxuICBjYXBzdWxlVHJhdmVsU3BlZWQ6IDEuMDgsIC8vIH4wLjkycyB0cmF2ZWwgdGltZSBmb3IgY3Jpc3Agc2xvdy1tYWlsIGZlZWxcbiAgY2Fwc3VsZURpcmVjdEltcGFjdDogNy41LFxuICBjYXBzdWxlVmVsb2NpdHlJbXB1bHNlOiAxMC41LFxuICBjbGFtcFNsb3dGYWN0b3I6IDAuMzYsIC8vIHNsb3dzIGNhcHN1bGVzIHRvIDM2JSBzcGVlZCB3aGVuIHBpbmNoZWRcbiAgY2xhbXBWZWxvY2l0eURhbXA6IDQuOCxcbiAgY2xhbXBEcmFpblJhdGU6IDAuMjgsIC8vIH4zLjVzIGZ1bGwgY2xhbXAgZHVyYXRpb25cbiAgY2xhbXBSZWNoYXJnZVJhdGU6IDAuMjQsXG4gIGNsYW1wTG9ja291dFNlY29uZHM6IDIuMCxcbiAgYmFzZUJlYXRQZXJpb2Q6IDEuNDgsXG4gIGFkcmVuYWxpbmVCZWF0UGVyaW9kOiAxLjA4LFxuICByaHl0aG1QZXJmZWN0V2luZG93OiAwLjE0LFxuICByaHl0aG1Hb29kV2luZG93OiAwLjI0LFxuICBzdGFiaWxpdHlSZWNvdmVyeVJhdGU6IDIuNCxcbiAgc3RhYmlsaXR5Q2F1dGlvbkRyYWluOiAxLjYsXG4gIHN0YWJpbGl0eURhbmdlckRyYWluOiA3LjIsXG4gIG5hdHVyYWxEYW1waW5nOiAxLjM1LFxufTtcbiIsICJpbXBvcnQge1xuICBEQU5HRVJfTUFYLFxuICBEQU5HRVJfTUlOLFxuICBFVkVOVF9NRVRBLFxuICBMT09QX0RFRlMsXG4gIFBBTEVUVEUsXG4gIFNBRkVfTUFYLFxuICBTQUZFX01JTixcbiAgU0lNX0NPTkZJRyxcbn0gZnJvbSAnLi9jb25maWcnO1xuaW1wb3J0IHtcbiAgQWN0aXZlUGh5c2lvbG9naWNhbEV2ZW50LFxuICBFdmVudFR5cGUsXG4gIEdhbWVTY3JlZW4sXG4gIEdhbWVTdGF0ZVNuYXBzaG90LFxuICBIb3Jtb25lQ2Fwc3VsZSxcbiAgSG9ybW9uZUxvb3BTdGF0ZSxcbiAgUmh5dGhtRmVlZGJhY2ssXG4gIFNpbUV2ZW50Q2FsbGJhY2tzLFxufSBmcm9tICcuL3R5cGVzJztcblxuZnVuY3Rpb24gY2xhbXAodjogbnVtYmVyLCBtaW46IG51bWJlciwgbWF4OiBudW1iZXIpOiBudW1iZXIge1xuICByZXR1cm4gTWF0aC5tYXgobWluLCBNYXRoLm1pbihtYXgsIHYpKTtcbn1cblxuZnVuY3Rpb24gY2xhc3NpZnlab25lKHZhbHVlOiBudW1iZXIpOiAnc2FmZScgfCAnY2F1dGlvbicgfCAnZGFuZ2VyJyB7XG4gIGlmICh2YWx1ZSA+PSBTQUZFX01JTiAmJiB2YWx1ZSA8PSBTQUZFX01BWCkgcmV0dXJuICdzYWZlJztcbiAgaWYgKHZhbHVlIDw9IERBTkdFUl9NSU4gfHwgdmFsdWUgPj0gREFOR0VSX01BWCkgcmV0dXJuICdkYW5nZXInO1xuICByZXR1cm4gJ2NhdXRpb24nO1xufVxuXG5leHBvcnQgY2xhc3MgRW5kb2NyaW5lU2ltdWxhdGlvbiB7XG4gIHB1YmxpYyBzY3JlZW46IEdhbWVTY3JlZW4gPSAndGl0bGUnO1xuICBwdWJsaWMgcGF1c2VkID0gZmFsc2U7XG5cbiAgcHVibGljIGxvb3BzOiBIb3Jtb25lTG9vcFN0YXRlW10gPSBbXTtcbiAgcHVibGljIGNhcHN1bGVzOiBIb3Jtb25lQ2Fwc3VsZVtdID0gW107XG4gIHB1YmxpYyBhY3RpdmVFdmVudDogQWN0aXZlUGh5c2lvbG9naWNhbEV2ZW50IHwgbnVsbCA9IG51bGw7XG5cbiAgcHVibGljIHNjb3JlID0gMDtcbiAgcHVibGljIGJlc3RTY29yZSA9IDA7XG4gIHB1YmxpYyBzaGlmdCA9IDE7XG4gIHB1YmxpYyBiZXN0U2hpZnQgPSAxO1xuICBwdWJsaWMgZWxhcHNlZCA9IDA7XG4gIHB1YmxpYyBzdGFiaWxpdHkgPSAxMDA7XG4gIHB1YmxpYyBwdWxzZXNEZWxpdmVyZWQgPSAwO1xuXG4gIHB1YmxpYyBiZWF0UGhhc2UgPSAwOyAvLyAwLi4xXG4gIHB1YmxpYyBiZWF0UGVyaW9kID0gU0lNX0NPTkZJRy5iYXNlQmVhdFBlcmlvZDtcbiAgcHVibGljIHJoeXRobVN0cmVhayA9IDA7XG4gIHB1YmxpYyByaHl0aG1TeW5jcyA9IDA7XG4gIHB1YmxpYyBsYXN0Umh5dGhtRmVlZGJhY2s6IFJoeXRobUZlZWRiYWNrID0gJ25vbmUnO1xuICBwdWJsaWMgcmh5dGhtRmVlZGJhY2tUaW1lciA9IDA7XG4gIHB1YmxpYyByaHl0aG1UYXBDb29sZG93biA9IDA7XG5cbiAgcHVibGljIGdhbWVPdmVyQ2F1c2UgPSAnJztcblxuICBwcml2YXRlIG5leHRDYXBzdWxlSWQgPSAxO1xuICBwcml2YXRlIGV2ZW50Q29vbGRvd24gPSA0LjI7XG4gIHByaXZhdGUgZXZlbnRTZXF1ZW5jZUluZGV4ID0gMDtcbiAgcHJpdmF0ZSB3YXJuaW5nVGltZXIgPSAwO1xuICBwcml2YXRlIGRlbW9QdWxzZVRpbWVyID0gMS4xO1xuICBwcml2YXRlIHJuZ1NlZWQgPSAxMzM3O1xuICBwcml2YXRlIGNhbGxiYWNrczogU2ltRXZlbnRDYWxsYmFja3M7XG5cbiAgY29uc3RydWN0b3IoY2FsbGJhY2tzOiBTaW1FdmVudENhbGxiYWNrcyA9IHt9KSB7XG4gICAgdGhpcy5jYWxsYmFja3MgPSBjYWxsYmFja3M7XG4gICAgdGhpcy5yZXNldCgndGl0bGUnKTtcbiAgfVxuXG4gIHB1YmxpYyBzZXRDYWxsYmFja3MoY2FsbGJhY2tzOiBTaW1FdmVudENhbGxiYWNrcyk6IHZvaWQge1xuICAgIHRoaXMuY2FsbGJhY2tzID0gY2FsbGJhY2tzO1xuICB9XG5cbiAgcHVibGljIHNldFJlY29yZHMoYmVzdFNjb3JlOiBudW1iZXIsIGJlc3RTaGlmdDogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKE51bWJlci5pc0Zpbml0ZShiZXN0U2NvcmUpICYmIGJlc3RTY29yZSA+IHRoaXMuYmVzdFNjb3JlKSB7XG4gICAgICB0aGlzLmJlc3RTY29yZSA9IE1hdGguZmxvb3IoYmVzdFNjb3JlKTtcbiAgICB9XG4gICAgaWYgKE51bWJlci5pc0Zpbml0ZShiZXN0U2hpZnQpICYmIGJlc3RTaGlmdCA+IHRoaXMuYmVzdFNoaWZ0KSB7XG4gICAgICB0aGlzLmJlc3RTaGlmdCA9IE1hdGguZmxvb3IoYmVzdFNoaWZ0KTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHJhbmQoKTogbnVtYmVyIHtcbiAgICAvLyBEZXRlcm1pbmlzdGljIExDRyBmb3IgcmVwcm9kdWNpYmxlIHdpbmRvdy5nYW1lLnNpbSgpIHRlc3RzXG4gICAgdGhpcy5ybmdTZWVkID0gKHRoaXMucm5nU2VlZCAqIDE2NjQ1MjUgKyAxMDEzOTA0MjIzKSA+Pj4gMDtcbiAgICByZXR1cm4gdGhpcy5ybmdTZWVkIC8gMHhmZmZmZmZmZjtcbiAgfVxuXG4gIHB1YmxpYyByZXNldChzY3JlZW46IEdhbWVTY3JlZW4gPSAncGxheWluZycpOiB2b2lkIHtcbiAgICB0aGlzLnNjcmVlbiA9IHNjcmVlbjtcbiAgICB0aGlzLnBhdXNlZCA9IGZhbHNlO1xuICAgIHRoaXMuc2NvcmUgPSAwO1xuICAgIHRoaXMuc2hpZnQgPSAxO1xuICAgIHRoaXMuZWxhcHNlZCA9IDA7XG4gICAgdGhpcy5zdGFiaWxpdHkgPSAxMDA7XG4gICAgdGhpcy5wdWxzZXNEZWxpdmVyZWQgPSAwO1xuICAgIHRoaXMuYmVhdFBoYXNlID0gMC4yNTtcbiAgICB0aGlzLmJlYXRQZXJpb2QgPSBTSU1fQ09ORklHLmJhc2VCZWF0UGVyaW9kO1xuICAgIHRoaXMucmh5dGhtU3RyZWFrID0gMDtcbiAgICB0aGlzLnJoeXRobVN5bmNzID0gMDtcbiAgICB0aGlzLmxhc3RSaHl0aG1GZWVkYmFjayA9ICdub25lJztcbiAgICB0aGlzLnJoeXRobUZlZWRiYWNrVGltZXIgPSAwO1xuICAgIHRoaXMucmh5dGhtVGFwQ29vbGRvd24gPSAwO1xuICAgIHRoaXMuYWN0aXZlRXZlbnQgPSBudWxsO1xuICAgIHRoaXMuY2Fwc3VsZXMgPSBbXTtcbiAgICB0aGlzLmdhbWVPdmVyQ2F1c2UgPSAnJztcbiAgICB0aGlzLmV2ZW50Q29vbGRvd24gPSAzLjg7XG4gICAgdGhpcy5ldmVudFNlcXVlbmNlSW5kZXggPSAwO1xuICAgIHRoaXMud2FybmluZ1RpbWVyID0gMDtcbiAgICB0aGlzLmRlbW9QdWxzZVRpbWVyID0gMC43O1xuICAgIHRoaXMucm5nU2VlZCA9IDQyMDc0MztcblxuICAgIHRoaXMubG9vcHMgPSBMT09QX0RFRlMubWFwKChkZWYsIGkpID0+ICh7XG4gICAgICBpZDogZGVmLmlkLFxuICAgICAgdmFsdWU6IDUwICsgKGkgPT09IDAgPyA0IDogaSA9PT0gMSA/IC0zIDogMiksXG4gICAgICB2ZWxvY2l0eTogMCxcbiAgICAgIGNsYW1wQWN0aXZlOiBmYWxzZSxcbiAgICAgIGNsYW1wRW5lcmd5OiAxLFxuICAgICAgY2xhbXBMb2Nrb3V0OiAwLFxuICAgICAgY29vbGRvd25Eb3duOiAwLFxuICAgICAgY29vbGRvd25VcDogMCxcbiAgICAgIGFycml2YWxGbGFzaDogMCxcbiAgICAgIGFycml2YWxDb2xvcjogZGVmLmFjY2VudEhleCxcbiAgICAgIGRvbWlub1B1c2g6IDAsXG4gICAgICB6b25lOiAnc2FmZScsXG4gICAgfSkpO1xuICB9XG5cbiAgcHVibGljIGVtaXRQdWxzZShsb29wSW5kZXg6IG51bWJlciwgZGlyZWN0aW9uOiAtMSB8IDEpOiBib29sZWFuIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLnBhdXNlZCkgcmV0dXJuIGZhbHNlO1xuICAgIGNvbnN0IGxvb3AgPSB0aGlzLmxvb3BzW2xvb3BJbmRleF07XG4gICAgY29uc3QgZGVmID0gTE9PUF9ERUZTW2xvb3BJbmRleF07XG4gICAgaWYgKCFsb29wIHx8ICFkZWYpIHJldHVybiBmYWxzZTtcblxuICAgIGlmIChkaXJlY3Rpb24gPCAwICYmIGxvb3AuY29vbGRvd25Eb3duID4gMCkgcmV0dXJuIGZhbHNlO1xuICAgIGlmIChkaXJlY3Rpb24gPiAwICYmIGxvb3AuY29vbGRvd25VcCA+IDApIHJldHVybiBmYWxzZTtcblxuICAgIGlmIChkaXJlY3Rpb24gPCAwKSB7XG4gICAgICBsb29wLmNvb2xkb3duRG93biA9IFNJTV9DT05GSUcucHVsc2VDb29sZG93blNlY29uZHM7XG4gICAgfSBlbHNlIHtcbiAgICAgIGxvb3AuY29vbGRvd25VcCA9IFNJTV9DT05GSUcucHVsc2VDb29sZG93blNlY29uZHM7XG4gICAgfVxuXG4gICAgY29uc3QgY2Fwc3VsZTogSG9ybW9uZUNhcHN1bGUgPSB7XG4gICAgICBpZDogdGhpcy5uZXh0Q2Fwc3VsZUlkKyssXG4gICAgICBsb29wSW5kZXgsXG4gICAgICBkaXJlY3Rpb24sXG4gICAgICBpbXBhY3Q6IGRpcmVjdGlvbiAqIFNJTV9DT05GSUcuY2Fwc3VsZURpcmVjdEltcGFjdCxcbiAgICAgIHByb2dyZXNzOiAwLFxuICAgICAgc3BlZWQ6IFNJTV9DT05GSUcuY2Fwc3VsZVRyYXZlbFNwZWVkLFxuICAgICAgY29sb3JIZXg6IGRpcmVjdGlvbiA8IDAgPyBkZWYuZG93bkhvcm1vbmUuY29sb3JIZXggOiBkZWYudXBIb3Jtb25lLmNvbG9ySGV4LFxuICAgICAgaXNEaXN0dXJiYW5jZTogZmFsc2UsXG4gICAgfTtcbiAgICB0aGlzLmNhcHN1bGVzLnB1c2goY2Fwc3VsZSk7XG4gICAgdGhpcy5jYWxsYmFja3Mub25QdWxzZVNlbnQ/Lihsb29wSW5kZXgsIGRpcmVjdGlvbik7XG4gICAgcmV0dXJuIHRydWU7XG4gIH1cblxuICBwdWJsaWMgdG9nZ2xlQ2xhbXAobG9vcEluZGV4OiBudW1iZXIpOiBib29sZWFuIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLnBhdXNlZCkgcmV0dXJuIGZhbHNlO1xuICAgIGNvbnN0IGxvb3AgPSB0aGlzLmxvb3BzW2xvb3BJbmRleF07XG4gICAgaWYgKCFsb29wKSByZXR1cm4gZmFsc2U7XG5cbiAgICBpZiAoIWxvb3AuY2xhbXBBY3RpdmUpIHtcbiAgICAgIGlmIChsb29wLmNsYW1wTG9ja291dCA+IDAgfHwgbG9vcC5jbGFtcEVuZXJneSA8IDAuMTYpIHJldHVybiBmYWxzZTtcbiAgICAgIGxvb3AuY2xhbXBBY3RpdmUgPSB0cnVlO1xuICAgICAgdGhpcy5jYWxsYmFja3Mub25DbGFtcFRvZ2dsZT8uKGxvb3BJbmRleCwgdHJ1ZSk7XG4gICAgICByZXR1cm4gdHJ1ZTtcbiAgICB9IGVsc2Uge1xuICAgICAgbG9vcC5jbGFtcEFjdGl2ZSA9IGZhbHNlO1xuICAgICAgdGhpcy5jYWxsYmFja3Mub25DbGFtcFRvZ2dsZT8uKGxvb3BJbmRleCwgZmFsc2UpO1xuICAgICAgcmV0dXJuIHRydWU7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHRhcFJoeXRobSgpOiBSaHl0aG1GZWVkYmFjayB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5wYXVzZWQpIHJldHVybiAnbm9uZSc7XG4gICAgaWYgKHRoaXMucmh5dGhtVGFwQ29vbGRvd24gPiAwKSByZXR1cm4gJ25vbmUnO1xuICAgIHRoaXMucmh5dGhtVGFwQ29vbGRvd24gPSAwLjIyO1xuXG4gICAgLy8gRGlzdGFuY2UgdG8gYmVhdCBwZWFrICgwLjAgb3IgMS4wKVxuICAgIGNvbnN0IGRpc3QgPSBNYXRoLm1pbih0aGlzLmJlYXRQaGFzZSwgMSAtIHRoaXMuYmVhdFBoYXNlKTtcbiAgICBsZXQgcXVhbGl0eTogUmh5dGhtRmVlZGJhY2sgPSAnbWlzcyc7XG5cbiAgICBpZiAoZGlzdCA8PSBTSU1fQ09ORklHLnJoeXRobVBlcmZlY3RXaW5kb3cpIHtcbiAgICAgIHF1YWxpdHkgPSAncGVyZmVjdCc7XG4gICAgICB0aGlzLnJoeXRobVN0cmVhayArPSAxO1xuICAgICAgdGhpcy5yaHl0aG1TeW5jcyArPSAxO1xuICAgICAgdGhpcy5zdGFiaWxpdHkgPSBjbGFtcCh0aGlzLnN0YWJpbGl0eSArIDQuOCwgMCwgMTAwKTtcbiAgICAgIHRoaXMuc2NvcmUgKz0gTWF0aC5yb3VuZCgzNSAqICgxICsgTWF0aC5taW4odGhpcy5yaHl0aG1TdHJlYWssIDgpICogMC4yKSk7XG4gICAgICAvLyBDYWxtaW5nIGhvbWVvc3RhdGljIG51ZGdlICYgdmVsb2NpdHkgZGFtcGluZyBhY3Jvc3MgYWxsIDMgbG9vcHNcbiAgICAgIGZvciAoY29uc3QgbG9vcCBvZiB0aGlzLmxvb3BzKSB7XG4gICAgICAgIGxvb3AudmVsb2NpdHkgKj0gMC40NTtcbiAgICAgICAgbG9vcC52YWx1ZSArPSAoNTAgLSBsb29wLnZhbHVlKSAqIDAuMTtcbiAgICAgIH1cbiAgICB9IGVsc2UgaWYgKGRpc3QgPD0gU0lNX0NPTkZJRy5yaHl0aG1Hb29kV2luZG93KSB7XG4gICAgICBxdWFsaXR5ID0gJ2dvb2QnO1xuICAgICAgdGhpcy5yaHl0aG1TdHJlYWsgKz0gMTtcbiAgICAgIHRoaXMucmh5dGhtU3luY3MgKz0gMTtcbiAgICAgIHRoaXMuc3RhYmlsaXR5ID0gY2xhbXAodGhpcy5zdGFiaWxpdHkgKyAyLjQsIDAsIDEwMCk7XG4gICAgICB0aGlzLnNjb3JlICs9IE1hdGgucm91bmQoMTggKiAoMSArIE1hdGgubWluKHRoaXMucmh5dGhtU3RyZWFrLCA4KSAqIDAuMTUpKTtcbiAgICAgIGZvciAoY29uc3QgbG9vcCBvZiB0aGlzLmxvb3BzKSB7XG4gICAgICAgIGxvb3AudmVsb2NpdHkgKj0gMC42ODtcbiAgICAgICAgbG9vcC52YWx1ZSArPSAoNTAgLSBsb29wLnZhbHVlKSAqIDAuMDU7XG4gICAgICB9XG4gICAgfSBlbHNlIHtcbiAgICAgIHF1YWxpdHkgPSAnbWlzcyc7XG4gICAgICB0aGlzLnJoeXRobVN0cmVhayA9IDA7XG4gICAgfVxuXG4gICAgdGhpcy5sYXN0Umh5dGhtRmVlZGJhY2sgPSBxdWFsaXR5O1xuICAgIHRoaXMucmh5dGhtRmVlZGJhY2tUaW1lciA9IDAuNztcbiAgICB0aGlzLmNhbGxiYWNrcy5vblJoeXRobVRhcD8uKHF1YWxpdHksIHRoaXMucmh5dGhtU3RyZWFrKTtcbiAgICByZXR1cm4gcXVhbGl0eTtcbiAgfVxuXG4gIHB1YmxpYyB0cmlnZ2VyRXZlbnQodHlwZTogRXZlbnRUeXBlKTogdm9pZCB7XG4gICAgY29uc3QgbWV0YSA9IEVWRU5UX01FVEFbdHlwZV07XG4gICAgdGhpcy5hY3RpdmVFdmVudCA9IHtcbiAgICAgIHR5cGUsXG4gICAgICB0aXRsZTogbWV0YS50aXRsZSxcbiAgICAgIHN1YnRpdGxlOiBtZXRhLnN1YnRpdGxlLFxuICAgICAgZWxhcHNlZDogMCxcbiAgICAgIGR1cmF0aW9uOiBtZXRhLmR1cmF0aW9uLFxuICAgICAgcGhhc2U6ICdhY3RpdmUnLFxuICAgICAgYWNjZW50SGV4OiBtZXRhLmFjY2VudEhleCxcbiAgICAgIGFjY2VudENzczogbWV0YS5hY2NlbnRDc3MsXG4gICAgICBwdWxzZVRpbWVyOiAwLjE1LFxuICAgIH07XG4gICAgdGhpcy5jYWxsYmFja3Mub25FdmVudFN0YXJ0Py4odGhpcy5hY3RpdmVFdmVudCk7XG4gIH1cblxuICBwcml2YXRlIHNwYXduRGlzdHVyYmFuY2VDYXBzdWxlKGxvb3BJbmRleDogbnVtYmVyLCBpbXBhY3Q6IG51bWJlciwgY29sb3JIZXg6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMuY2Fwc3VsZXMucHVzaCh7XG4gICAgICBpZDogdGhpcy5uZXh0Q2Fwc3VsZUlkKyssXG4gICAgICBsb29wSW5kZXgsXG4gICAgICBkaXJlY3Rpb246IDAsXG4gICAgICBpbXBhY3QsXG4gICAgICBwcm9ncmVzczogMCxcbiAgICAgIHNwZWVkOiAwLjkyLFxuICAgICAgY29sb3JIZXgsXG4gICAgICBpc0Rpc3R1cmJhbmNlOiB0cnVlLFxuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIHN0ZXAoZHRTZWNvbmRzOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBkdCA9IGNsYW1wKGR0U2Vjb25kcywgMCwgMC4xKTtcbiAgICBpZiAodGhpcy5wYXVzZWQpIHJldHVybjtcblxuICAgIC8vIEdlbnRsZSBsaXZpbmcgZGVtbyBhbmltYXRpb24gYmVoaW5kIHRoZSBUaXRsZSBzY3JlZW5cbiAgICBpZiAodGhpcy5zY3JlZW4gPT09ICd0aXRsZScpIHtcbiAgICAgIHRoaXMuc3RlcFRpdGxlRGVtbyhkdCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcblxuICAgIHRoaXMuZWxhcHNlZCArPSBkdDtcblxuICAgIC8vIEVzY2FsYXRpbmcgc2hpZnRzXG4gICAgY29uc3QgbmV3U2hpZnQgPSAxICsgTWF0aC5mbG9vcih0aGlzLmVsYXBzZWQgLyBTSU1fQ09ORklHLnNoaWZ0RHVyYXRpb25TZWNvbmRzKTtcbiAgICBpZiAobmV3U2hpZnQgPiB0aGlzLnNoaWZ0KSB7XG4gICAgICB0aGlzLnNoaWZ0ID0gbmV3U2hpZnQ7XG4gICAgICBpZiAodGhpcy5zaGlmdCA+IHRoaXMuYmVzdFNoaWZ0KSB0aGlzLmJlc3RTaGlmdCA9IHRoaXMuc2hpZnQ7XG4gICAgICB0aGlzLmNhbGxiYWNrcy5vblNoaWZ0VXA/Lih0aGlzLnNoaWZ0KTtcbiAgICB9XG5cbiAgICAvLyBSaHl0aG0gYmVhdCBjbG9jayAoc3BlZWRzIHVwIGR1cmluZyBBZHJlbmFsaW5lIHNwaWtlISlcbiAgICBjb25zdCB0YXJnZXRQZXJpb2QgPVxuICAgICAgdGhpcy5hY3RpdmVFdmVudD8udHlwZSA9PT0gJ2FkcmVuYWxpbmVfc3Bpa2UnXG4gICAgICAgID8gU0lNX0NPTkZJRy5hZHJlbmFsaW5lQmVhdFBlcmlvZFxuICAgICAgICA6IE1hdGgubWF4KDEuMTYsIFNJTV9DT05GSUcuYmFzZUJlYXRQZXJpb2QgLSAodGhpcy5zaGlmdCAtIDEpICogMC4wNDUpO1xuICAgIHRoaXMuYmVhdFBlcmlvZCArPSAodGFyZ2V0UGVyaW9kIC0gdGhpcy5iZWF0UGVyaW9kKSAqIE1hdGgubWluKDEsIGR0ICogNCk7XG4gICAgdGhpcy5iZWF0UGhhc2UgPSAodGhpcy5iZWF0UGhhc2UgKyBkdCAvIHRoaXMuYmVhdFBlcmlvZCkgJSAxO1xuXG4gICAgaWYgKHRoaXMucmh5dGhtRmVlZGJhY2tUaW1lciA+IDApIHtcbiAgICAgIHRoaXMucmh5dGhtRmVlZGJhY2tUaW1lciA9IE1hdGgubWF4KDAsIHRoaXMucmh5dGhtRmVlZGJhY2tUaW1lciAtIGR0KTtcbiAgICAgIGlmICh0aGlzLnJoeXRobUZlZWRiYWNrVGltZXIgPT09IDApIHRoaXMubGFzdFJoeXRobUZlZWRiYWNrID0gJ25vbmUnO1xuICAgIH1cbiAgICBpZiAodGhpcy5yaHl0aG1UYXBDb29sZG93biA+IDApIHtcbiAgICAgIHRoaXMucmh5dGhtVGFwQ29vbGRvd24gPSBNYXRoLm1heCgwLCB0aGlzLnJoeXRobVRhcENvb2xkb3duIC0gZHQpO1xuICAgIH1cblxuICAgIC8vIE1hbmFnZSBwaHlzaW9sb2dpY2FsIGV2ZW50c1xuICAgIHRoaXMudXBkYXRlRXZlbnRzKGR0KTtcblxuICAgIC8vIFVwZGF0ZSBjYXBzdWxlcyB0cmF2ZWxpbmcgdGhyb3VnaCBibG9vZHN0cmVhbSAoXCJTbG93LU1haWxcIilcbiAgICBmb3IgKGxldCBpID0gdGhpcy5jYXBzdWxlcy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3QgYyA9IHRoaXMuY2Fwc3VsZXNbaV07XG4gICAgICBjb25zdCBsb29wID0gdGhpcy5sb29wc1tjLmxvb3BJbmRleF07XG4gICAgICBjb25zdCBzcGVlZE11bHQgPSBsb29wLmNsYW1wQWN0aXZlID8gU0lNX0NPTkZJRy5jbGFtcFNsb3dGYWN0b3IgOiAxLjA7XG4gICAgICBjLnByb2dyZXNzICs9IGMuc3BlZWQgKiBzcGVlZE11bHQgKiBkdDtcblxuICAgICAgaWYgKGMucHJvZ3Jlc3MgPj0gMSkge1xuICAgICAgICAvLyBEZWxpdmVyIGhvcm1vbmUgb3IgZGlzdHVyYmFuY2UhXG4gICAgICAgIGNvbnN0IGNsYW1wSW1wYWN0TXVsdCA9IGxvb3AuY2xhbXBBY3RpdmUgPyAwLjU1IDogMS4wO1xuICAgICAgICBjb25zdCBhcHBsaWVkID0gYy5pbXBhY3QgKiBjbGFtcEltcGFjdE11bHQ7XG4gICAgICAgIGxvb3AudmFsdWUgPSBjbGFtcChsb29wLnZhbHVlICsgYXBwbGllZCwgMCwgMTAwKTtcbiAgICAgICAgbG9vcC52ZWxvY2l0eSArPSBNYXRoLnNpZ24oYXBwbGllZCkgKiBTSU1fQ09ORklHLmNhcHN1bGVWZWxvY2l0eUltcHVsc2UgKiBjbGFtcEltcGFjdE11bHQgKiAoYy5pc0Rpc3R1cmJhbmNlID8gMC44NSA6IDAuNzIpO1xuICAgICAgICBsb29wLmFycml2YWxGbGFzaCA9IDEuMDtcbiAgICAgICAgbG9vcC5hcnJpdmFsQ29sb3IgPSBjLmNvbG9ySGV4O1xuICAgICAgICBpZiAoIWMuaXNEaXN0dXJiYW5jZSkge1xuICAgICAgICAgIHRoaXMucHVsc2VzRGVsaXZlcmVkICs9IDE7XG4gICAgICAgIH1cbiAgICAgICAgdGhpcy5jYWxsYmFja3Mub25DYXBzdWxlRGVsaXZlcmVkPy4oYy5sb29wSW5kZXgsIGMpO1xuICAgICAgICB0aGlzLmNhcHN1bGVzLnNwbGljZShpLCAxKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBDb21wdXRlIGRvbWlubyBjcm9zcy10YWxrIGJldHdlZW4gaG9ybW9uZSBsb29wc1xuICAgIGNvbnN0IGdsdWNvc2UgPSB0aGlzLmxvb3BzWzBdO1xuICAgIGNvbnN0IGNhbGNpdW0gPSB0aGlzLmxvb3BzWzFdO1xuICAgIGNvbnN0IG1ldGFiID0gdGhpcy5sb29wc1syXTtcbiAgICBnbHVjb3NlLmRvbWlub1B1c2ggPSAwO1xuICAgIGNhbGNpdW0uZG9taW5vUHVzaCA9IDA7XG4gICAgbWV0YWIuZG9taW5vUHVzaCA9IDA7XG5cbiAgICAvLyBIaWdoIGdsdWNvc2UgcHVzaGVzIG1ldGFib2xpYyByYXRlIHVwOyBjcmFzaGluZyBtZXRhYm9saXNtIGRyYWdzIGdsdWNvc2UgZG93blxuICAgIGlmIChnbHVjb3NlLnZhbHVlID4gNzQpIHtcbiAgICAgIG1ldGFiLmRvbWlub1B1c2ggPSAxO1xuICAgICAgbWV0YWIudmVsb2NpdHkgKz0gNS4yICogZHQ7XG4gICAgfSBlbHNlIGlmIChnbHVjb3NlLnZhbHVlIDwgMjYpIHtcbiAgICAgIG1ldGFiLmRvbWlub1B1c2ggPSAtMTtcbiAgICAgIG1ldGFiLnZlbG9jaXR5IC09IDQuOCAqIGR0O1xuICAgIH1cblxuICAgIGlmIChtZXRhYi52YWx1ZSA+IDc2KSB7XG4gICAgICBnbHVjb3NlLmRvbWlub1B1c2ggPSAtMTtcbiAgICAgIGdsdWNvc2UudmVsb2NpdHkgLT0gNS4wICogZHQ7XG4gICAgfSBlbHNlIGlmIChtZXRhYi52YWx1ZSA8IDI0KSB7XG4gICAgICBnbHVjb3NlLmRvbWlub1B1c2ggPSAtMTtcbiAgICAgIGdsdWNvc2UudmVsb2NpdHkgLT0gMy44ICogZHQ7XG4gICAgfVxuXG4gICAgLy8gTG93IGNhbGNpdW0gY3JlYXRlcyBtZXRhYm9saWMgZXhjaXRhYmlsaXR5L2ppdHRlclxuICAgIGlmIChjYWxjaXVtLnZhbHVlIDwgMjQpIHtcbiAgICAgIG1ldGFiLmRvbWlub1B1c2ggPSBtZXRhYi5kb21pbm9QdXNoID09PSAwID8gMSA6IG1ldGFiLmRvbWlub1B1c2g7XG4gICAgICBtZXRhYi52ZWxvY2l0eSArPSBNYXRoLnNpbih0aGlzLmVsYXBzZWQgKiA5KSAqIDkuNSAqIGR0O1xuICAgIH1cblxuICAgIC8vIFVwZGF0ZSBlYWNoIGxvb3AgcGh5c2ljcywgY2xhbXAgZW5lcmd5LCBuYXR1cmFsIG9yZ2FuaWMgZHJpZnQsIGFuZCBzdGFiaWxpdHlcbiAgICBjb25zdCBkaWZmaWN1bHR5TXVsdCA9IDEgKyAodGhpcy5zaGlmdCAtIDEpICogMC4xNDtcbiAgICBsZXQgc2FmZUNvdW50ID0gMDtcbiAgICBsZXQgZGFuZ2VyQ291bnQgPSAwO1xuICAgIGxldCBjYXV0aW9uQ291bnQgPSAwO1xuICAgIGxldCB3b3JzdExvb3BJZHggPSAwO1xuICAgIGxldCB3b3JzdERpc3QgPSAwO1xuXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCB0aGlzLmxvb3BzLmxlbmd0aDsgaSsrKSB7XG4gICAgICBjb25zdCBsb29wID0gdGhpcy5sb29wc1tpXTtcbiAgICAgIGxvb3AuY29vbGRvd25Eb3duID0gTWF0aC5tYXgoMCwgbG9vcC5jb29sZG93bkRvd24gLSBkdCk7XG4gICAgICBsb29wLmNvb2xkb3duVXAgPSBNYXRoLm1heCgwLCBsb29wLmNvb2xkb3duVXAgLSBkdCk7XG4gICAgICBsb29wLmFycml2YWxGbGFzaCA9IE1hdGgubWF4KDAsIGxvb3AuYXJyaXZhbEZsYXNoIC0gZHQgKiAyLjYpO1xuXG4gICAgICAvLyBDbGFtcCBlbmVyZ3kgJiBsb2Nrb3V0XG4gICAgICBpZiAobG9vcC5jbGFtcExvY2tvdXQgPiAwKSB7XG4gICAgICAgIGxvb3AuY2xhbXBMb2Nrb3V0ID0gTWF0aC5tYXgoMCwgbG9vcC5jbGFtcExvY2tvdXQgLSBkdCk7XG4gICAgICAgIGxvb3AuY2xhbXBBY3RpdmUgPSBmYWxzZTtcbiAgICAgIH1cbiAgICAgIGlmIChsb29wLmNsYW1wQWN0aXZlKSB7XG4gICAgICAgIGxvb3AuY2xhbXBFbmVyZ3kgPSBNYXRoLm1heCgwLCBsb29wLmNsYW1wRW5lcmd5IC0gU0lNX0NPTkZJRy5jbGFtcERyYWluUmF0ZSAqIGR0KTtcbiAgICAgICAgaWYgKGxvb3AuY2xhbXBFbmVyZ3kgPD0gMCkge1xuICAgICAgICAgIGxvb3AuY2xhbXBBY3RpdmUgPSBmYWxzZTtcbiAgICAgICAgICBsb29wLmNsYW1wTG9ja291dCA9IFNJTV9DT05GSUcuY2xhbXBMb2Nrb3V0U2Vjb25kcztcbiAgICAgICAgICB0aGlzLmNhbGxiYWNrcy5vbkNsYW1wVG9nZ2xlPy4oaSwgZmFsc2UpO1xuICAgICAgICB9XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBsb29wLmNsYW1wRW5lcmd5ID0gTWF0aC5taW4oMSwgbG9vcC5jbGFtcEVuZXJneSArIFNJTV9DT05GSUcuY2xhbXBSZWNoYXJnZVJhdGUgKiBkdCk7XG4gICAgICB9XG5cbiAgICAgIC8vIEdlbnRsZSBiaW9sb2dpY2FsIGRyaWZ0IHdhdmUgc28gYm9hcmQgZmVlbHMgYWxpdmUgZXZlbiBiZXR3ZWVuIGV2ZW50c1xuICAgICAgY29uc3QgZHJpZnRXYXZlID1cbiAgICAgICAgTWF0aC5zaW4odGhpcy5lbGFwc2VkICogKDAuNTUgKyBpICogMC4yMSkgKyBpICogMi4xKSAqIDQuNCAqIGRpZmZpY3VsdHlNdWx0ICtcbiAgICAgICAgTWF0aC5jb3ModGhpcy5lbGFwc2VkICogKDAuMjkgKyBpICogMC4xNCkgKyBpKSAqIDIuNiAqIGRpZmZpY3VsdHlNdWx0O1xuXG4gICAgICBjb25zdCBldmVudEZvcmNlID0gdGhpcy5nZXRFdmVudEZvcmNlRm9yTG9vcChpKSAqIGRpZmZpY3VsdHlNdWx0O1xuICAgICAgY29uc3QgY2xhbXBGb3JjZU11bHQgPSBsb29wLmNsYW1wQWN0aXZlID8gMC4zMiA6IDEuMDtcblxuICAgICAgbG9vcC52ZWxvY2l0eSArPSAoZHJpZnRXYXZlICsgZXZlbnRGb3JjZSkgKiBjbGFtcEZvcmNlTXVsdCAqIGR0O1xuXG4gICAgICAvLyBEYW1waW5nIChzdHJvbmdlciB3aGVuIGNsYW1wZWQpXG4gICAgICBjb25zdCBkYW1wID0gbG9vcC5jbGFtcEFjdGl2ZSA/IFNJTV9DT05GSUcuY2xhbXBWZWxvY2l0eURhbXAgOiBTSU1fQ09ORklHLm5hdHVyYWxEYW1waW5nO1xuICAgICAgbG9vcC52ZWxvY2l0eSAqPSBNYXRoLmV4cCgtZGFtcCAqIGR0KTtcbiAgICAgIGxvb3AudmVsb2NpdHkgPSBjbGFtcChsb29wLnZlbG9jaXR5LCAtNDIsIDQyKTtcblxuICAgICAgbG9vcC52YWx1ZSA9IGNsYW1wKGxvb3AudmFsdWUgKyBsb29wLnZlbG9jaXR5ICogZHQsIDAsIDEwMCk7XG4gICAgICBsb29wLnpvbmUgPSBjbGFzc2lmeVpvbmUobG9vcC52YWx1ZSk7XG5cbiAgICAgIGlmIChsb29wLnpvbmUgPT09ICdzYWZlJykgc2FmZUNvdW50ICs9IDE7XG4gICAgICBlbHNlIGlmIChsb29wLnpvbmUgPT09ICdkYW5nZXInKSBkYW5nZXJDb3VudCArPSAxO1xuICAgICAgZWxzZSBjYXV0aW9uQ291bnQgKz0gMTtcblxuICAgICAgY29uc3QgZGlzdCA9IE1hdGguYWJzKGxvb3AudmFsdWUgLSA1MCk7XG4gICAgICBpZiAoZGlzdCA+IHdvcnN0RGlzdCkge1xuICAgICAgICB3b3JzdERpc3QgPSBkaXN0O1xuICAgICAgICB3b3JzdExvb3BJZHggPSBpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIFVwZGF0ZSBIb21lb3N0YXNpcyBTdGFiaWxpdHkgJiBTY29yZVxuICAgIGlmIChkYW5nZXJDb3VudCA+IDApIHtcbiAgICAgIHRoaXMuc3RhYmlsaXR5ID0gY2xhbXAoXG4gICAgICAgIHRoaXMuc3RhYmlsaXR5IC0gZGFuZ2VyQ291bnQgKiBTSU1fQ09ORklHLnN0YWJpbGl0eURhbmdlckRyYWluICogZHQsXG4gICAgICAgIDAsXG4gICAgICAgIDEwMFxuICAgICAgKTtcbiAgICAgIHRoaXMud2FybmluZ1RpbWVyIC09IGR0O1xuICAgICAgaWYgKHRoaXMud2FybmluZ1RpbWVyIDw9IDApIHtcbiAgICAgICAgdGhpcy53YXJuaW5nVGltZXIgPSAwLjg1O1xuICAgICAgICB0aGlzLmNhbGxiYWNrcy5vbkRhbmdlcldhcm5pbmc/LigpO1xuICAgICAgfVxuICAgIH0gZWxzZSBpZiAoY2F1dGlvbkNvdW50ID4gMCkge1xuICAgICAgdGhpcy5zdGFiaWxpdHkgPSBjbGFtcChcbiAgICAgICAgdGhpcy5zdGFiaWxpdHkgLSBjYXV0aW9uQ291bnQgKiBTSU1fQ09ORklHLnN0YWJpbGl0eUNhdXRpb25EcmFpbiAqIGR0LFxuICAgICAgICAwLFxuICAgICAgICAxMDBcbiAgICAgICk7XG4gICAgfSBlbHNlIGlmIChzYWZlQ291bnQgPT09IDMpIHtcbiAgICAgIHRoaXMuc3RhYmlsaXR5ID0gY2xhbXAodGhpcy5zdGFiaWxpdHkgKyBTSU1fQ09ORklHLnN0YWJpbGl0eVJlY292ZXJ5UmF0ZSAqIGR0LCAwLCAxMDApO1xuICAgIH1cblxuICAgIC8vIFNjb3JlIGFjY3J1YWxcbiAgICBjb25zdCBzdHJlYWtNdWx0ID0gMSArIE1hdGgubWluKHRoaXMucmh5dGhtU3RyZWFrLCA4KSAqIDAuMTU7XG4gICAgaWYgKHNhZmVDb3VudCA9PT0gMykge1xuICAgICAgdGhpcy5zY29yZSArPSAxOCAqIHRoaXMuc2hpZnQgKiBzdHJlYWtNdWx0ICogZHQ7XG4gICAgfSBlbHNlIGlmIChkYW5nZXJDb3VudCA9PT0gMCkge1xuICAgICAgdGhpcy5zY29yZSArPSA3ICogdGhpcy5zaGlmdCAqIGR0O1xuICAgIH1cbiAgICBpZiAoTWF0aC5mbG9vcih0aGlzLnNjb3JlKSA+IHRoaXMuYmVzdFNjb3JlKSB7XG4gICAgICB0aGlzLmJlc3RTY29yZSA9IE1hdGguZmxvb3IodGhpcy5zY29yZSk7XG4gICAgfVxuXG4gICAgaWYgKHRoaXMuc3RhYmlsaXR5IDw9IDApIHtcbiAgICAgIHRoaXMuc3RhYmlsaXR5ID0gMDtcbiAgICAgIGNvbnN0IGRlZiA9IExPT1BfREVGU1t3b3JzdExvb3BJZHhdO1xuICAgICAgY29uc3QgaGlnaExvdyA9IHRoaXMubG9vcHNbd29yc3RMb29wSWR4XS52YWx1ZSA+IDUwID8gJ2NyaXRpY2FsbHkgaGlnaCcgOiAnY3JpdGljYWxseSBsb3cnO1xuICAgICAgdGhpcy5nYW1lT3ZlckNhdXNlID0gYCR7ZGVmLnRpdGxlfSBzdGF5ZWQgJHtoaWdoTG93fSBcdTIwMTQgaG9tZW9zdGFzaXMgbG9zdGA7XG4gICAgICB0aGlzLnNjcmVlbiA9ICdnYW1lb3Zlcic7XG4gICAgICB0aGlzLmNhbGxiYWNrcy5vbkdhbWVPdmVyPy4odGhpcy5nYW1lT3ZlckNhdXNlKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHN0ZXBUaXRsZURlbW8oZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMuZWxhcHNlZCArPSBkdDtcbiAgICB0aGlzLmJlYXRQaGFzZSA9ICh0aGlzLmJlYXRQaGFzZSArIGR0IC8gU0lNX0NPTkZJRy5iYXNlQmVhdFBlcmlvZCkgJSAxO1xuICAgIHRoaXMuZGVtb1B1bHNlVGltZXIgLT0gZHQ7XG5cbiAgICBpZiAodGhpcy5kZW1vUHVsc2VUaW1lciA8PSAwKSB7XG4gICAgICB0aGlzLmRlbW9QdWxzZVRpbWVyID0gMC44NTtcbiAgICAgIGNvbnN0IGlkeCA9IE1hdGguZmxvb3IodGhpcy5yYW5kKCkgKiAzKTtcbiAgICAgIGNvbnN0IGRpcjogLTEgfCAxID0gdGhpcy5sb29wc1tpZHhdLnZhbHVlID4gNTAgPyAtMSA6IDE7XG4gICAgICBjb25zdCBkZWYgPSBMT09QX0RFRlNbaWR4XTtcbiAgICAgIHRoaXMuY2Fwc3VsZXMucHVzaCh7XG4gICAgICAgIGlkOiB0aGlzLm5leHRDYXBzdWxlSWQrKyxcbiAgICAgICAgbG9vcEluZGV4OiBpZHgsXG4gICAgICAgIGRpcmVjdGlvbjogZGlyLFxuICAgICAgICBpbXBhY3Q6IGRpciAqIDYsXG4gICAgICAgIHByb2dyZXNzOiAwLFxuICAgICAgICBzcGVlZDogMC45LFxuICAgICAgICBjb2xvckhleDogZGlyIDwgMCA/IGRlZi5kb3duSG9ybW9uZS5jb2xvckhleCA6IGRlZi51cEhvcm1vbmUuY29sb3JIZXgsXG4gICAgICAgIGlzRGlzdHVyYmFuY2U6IGZhbHNlLFxuICAgICAgfSk7XG4gICAgfVxuXG4gICAgZm9yIChsZXQgaSA9IHRoaXMuY2Fwc3VsZXMubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IGMgPSB0aGlzLmNhcHN1bGVzW2ldO1xuICAgICAgYy5wcm9ncmVzcyArPSBjLnNwZWVkICogZHQ7XG4gICAgICBpZiAoYy5wcm9ncmVzcyA+PSAxKSB7XG4gICAgICAgIGNvbnN0IGxvb3AgPSB0aGlzLmxvb3BzW2MubG9vcEluZGV4XTtcbiAgICAgICAgbG9vcC52YWx1ZSA9IGNsYW1wKGxvb3AudmFsdWUgKyBjLmltcGFjdCAqIDAuNjUsIDM2LCA2NCk7XG4gICAgICAgIGxvb3AuYXJyaXZhbEZsYXNoID0gMC44O1xuICAgICAgICBsb29wLmFycml2YWxDb2xvciA9IGMuY29sb3JIZXg7XG4gICAgICAgIHRoaXMuY2Fwc3VsZXMuc3BsaWNlKGksIDEpO1xuICAgICAgfVxuICAgIH1cblxuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgdGhpcy5sb29wcy5sZW5ndGg7IGkrKykge1xuICAgICAgY29uc3QgbG9vcCA9IHRoaXMubG9vcHNbaV07XG4gICAgICBsb29wLmFycml2YWxGbGFzaCA9IE1hdGgubWF4KDAsIGxvb3AuYXJyaXZhbEZsYXNoIC0gZHQgKiAyLjIpO1xuICAgICAgY29uc3QgdGFyZ2V0ID0gNTAgKyBNYXRoLnNpbih0aGlzLmVsYXBzZWQgKiAoMC45ICsgaSAqIDAuMykgKyBpICogMS43KSAqIDExO1xuICAgICAgbG9vcC52YWx1ZSArPSAodGFyZ2V0IC0gbG9vcC52YWx1ZSkgKiBNYXRoLm1pbigxLCBkdCAqIDIuMik7XG4gICAgICBsb29wLnpvbmUgPSBjbGFzc2lmeVpvbmUobG9vcC52YWx1ZSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVFdmVudHMoZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGlmICh0aGlzLmFjdGl2ZUV2ZW50KSB7XG4gICAgICB0aGlzLmFjdGl2ZUV2ZW50LmVsYXBzZWQgKz0gZHQ7XG4gICAgICB0aGlzLmFjdGl2ZUV2ZW50LnB1bHNlVGltZXIgLT0gZHQ7XG5cbiAgICAgIC8vIEFkcmVuYWxpbmUgU3Bpa2UgdHJhbnNpdGlvbnMgaW50byBTdWRkZW4gRW5lcmd5IENyYXNoIGF0IDQuMHMhXG4gICAgICBpZiAoXG4gICAgICAgIHRoaXMuYWN0aXZlRXZlbnQudHlwZSA9PT0gJ2FkcmVuYWxpbmVfc3Bpa2UnICYmXG4gICAgICAgIHRoaXMuYWN0aXZlRXZlbnQucGhhc2UgPT09ICdhY3RpdmUnICYmXG4gICAgICAgIHRoaXMuYWN0aXZlRXZlbnQuZWxhcHNlZCA+PSA0LjBcbiAgICAgICkge1xuICAgICAgICB0aGlzLmFjdGl2ZUV2ZW50LnBoYXNlID0gJ2NyYXNoJztcbiAgICAgICAgdGhpcy5hY3RpdmVFdmVudC50aXRsZSA9ICdTVURERU4gRU5FUkdZIENSQVNIISc7XG4gICAgICAgIHRoaXMuYWN0aXZlRXZlbnQuc3VidGl0bGUgPSAnQWRyZW5hbGluZSB3b3JlIG9mZiBcdTIwMTQgR2x1Y29zZSAmIE1ldGFib2xpc20gcGx1bW1ldGluZyEnO1xuICAgICAgICB0aGlzLmFjdGl2ZUV2ZW50LmFjY2VudEhleCA9IDB4NWM3YmQ5O1xuICAgICAgICB0aGlzLmFjdGl2ZUV2ZW50LmFjY2VudENzcyA9ICcjNGM2YWM0JztcbiAgICAgICAgLy8gSW1tZWRpYXRlIGNyYXNoIHNob2Nrd2F2ZVxuICAgICAgICB0aGlzLnNwYXduRGlzdHVyYmFuY2VDYXBzdWxlKDAsIC0xMCwgMHg1YzdiZDkpO1xuICAgICAgICB0aGlzLnNwYXduRGlzdHVyYmFuY2VDYXBzdWxlKDIsIC0xMSwgMHg1YzdiZDkpO1xuICAgICAgICB0aGlzLmNhbGxiYWNrcy5vbkV2ZW50UGhhc2VDaGFuZ2U/Lih0aGlzLmFjdGl2ZUV2ZW50KTtcbiAgICAgIH1cblxuICAgICAgLy8gUGVyaW9kaWNhbGx5IHNlbmQgdmlzaWJsZSBkaXN0dXJiYW5jZSBjYXBzdWxlcyBhbG9uZyB2ZXNzZWxzIGR1cmluZyBhY3RpdmUgZXZlbnRzXG4gICAgICBpZiAodGhpcy5hY3RpdmVFdmVudC5wdWxzZVRpbWVyIDw9IDApIHtcbiAgICAgICAgdGhpcy5hY3RpdmVFdmVudC5wdWxzZVRpbWVyID0gMS42NTtcbiAgICAgICAgaWYgKHRoaXMuYWN0aXZlRXZlbnQudHlwZSA9PT0gJ3Bvc3RfZmVhc3QnKSB7XG4gICAgICAgICAgdGhpcy5zcGF3bkRpc3R1cmJhbmNlQ2Fwc3VsZSgwLCA3LjUsIFBBTEVUVEUuY2F1dGlvbkFtYmVyKTtcbiAgICAgICAgfSBlbHNlIGlmICh0aGlzLmFjdGl2ZUV2ZW50LnR5cGUgPT09ICdtYXJhdGhvbl9kcmFpbicpIHtcbiAgICAgICAgICB0aGlzLnNwYXduRGlzdHVyYmFuY2VDYXBzdWxlKDAsIC02LjUsIDB4NjM5Y2U2KTtcbiAgICAgICAgICB0aGlzLnNwYXduRGlzdHVyYmFuY2VDYXBzdWxlKDIsIDYuMCwgUEFMRVRURS5kYW5nZXJDb3JhbCk7XG4gICAgICAgIH0gZWxzZSBpZiAodGhpcy5hY3RpdmVFdmVudC50eXBlID09PSAnY2FsY2l1bV9kaXAnKSB7XG4gICAgICAgICAgdGhpcy5zcGF3bkRpc3R1cmJhbmNlQ2Fwc3VsZSgxLCAtNy44LCBQQUxFVFRFLnJoeXRobUxhdmVuZGVyKTtcbiAgICAgICAgfSBlbHNlIGlmICh0aGlzLmFjdGl2ZUV2ZW50LnR5cGUgPT09ICdhZHJlbmFsaW5lX3NwaWtlJykge1xuICAgICAgICAgIGlmICh0aGlzLmFjdGl2ZUV2ZW50LnBoYXNlID09PSAnYWN0aXZlJykge1xuICAgICAgICAgICAgdGhpcy5zcGF3bkRpc3R1cmJhbmNlQ2Fwc3VsZSgwLCA2LjgsIFBBTEVUVEUuYWRyZW5hbGluZVJlZCk7XG4gICAgICAgICAgICB0aGlzLnNwYXduRGlzdHVyYmFuY2VDYXBzdWxlKDIsIDguMiwgUEFMRVRURS5hZHJlbmFsaW5lUmVkKTtcbiAgICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgdGhpcy5zcGF3bkRpc3R1cmJhbmNlQ2Fwc3VsZSgwLCAtNy4yLCAweDVjN2JkOSk7XG4gICAgICAgICAgICB0aGlzLnNwYXduRGlzdHVyYmFuY2VDYXBzdWxlKDIsIC04LjIsIDB4NWM3YmQ5KTtcbiAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgaWYgKHRoaXMuYWN0aXZlRXZlbnQuZWxhcHNlZCA+PSB0aGlzLmFjdGl2ZUV2ZW50LmR1cmF0aW9uKSB7XG4gICAgICAgIHRoaXMuYWN0aXZlRXZlbnQgPSBudWxsO1xuICAgICAgICB0aGlzLmV2ZW50Q29vbGRvd24gPSBNYXRoLm1heCgyLjYsIDUuMiAtICh0aGlzLnNoaWZ0IC0gMSkgKiAwLjQ1KTtcbiAgICAgIH1cbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5ldmVudENvb2xkb3duIC09IGR0O1xuICAgICAgaWYgKHRoaXMuZXZlbnRDb29sZG93biA8PSAwKSB7XG4gICAgICAgIC8vIEN1cmF0ZWQgZmlyc3QgNCBldmVudHMgc28gZXZlcnkgcGxheWVyIGV4cGVyaWVuY2VzIGFsbCBtZWNoYW5pY3MgaW5jbHVkaW5nIEFkcmVuYWxpbmUgQ3Jhc2hcbiAgICAgICAgY29uc3QgY3VyYXRlZDogRXZlbnRUeXBlW10gPSBbXG4gICAgICAgICAgJ3Bvc3RfZmVhc3QnLFxuICAgICAgICAgICdjYWxjaXVtX2RpcCcsXG4gICAgICAgICAgJ2FkcmVuYWxpbmVfc3Bpa2UnLFxuICAgICAgICAgICdtYXJhdGhvbl9kcmFpbicsXG4gICAgICAgIF07XG4gICAgICAgIGxldCBuZXh0VHlwZTogRXZlbnRUeXBlO1xuICAgICAgICBpZiAodGhpcy5ldmVudFNlcXVlbmNlSW5kZXggPCBjdXJhdGVkLmxlbmd0aCkge1xuICAgICAgICAgIG5leHRUeXBlID0gY3VyYXRlZFt0aGlzLmV2ZW50U2VxdWVuY2VJbmRleCsrXTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICBjb25zdCBpZHggPSBNYXRoLmZsb29yKHRoaXMucmFuZCgpICogY3VyYXRlZC5sZW5ndGgpO1xuICAgICAgICAgIG5leHRUeXBlID0gY3VyYXRlZFtpZHhdO1xuICAgICAgICB9XG4gICAgICAgIHRoaXMudHJpZ2dlckV2ZW50KG5leHRUeXBlKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGdldEV2ZW50Rm9yY2VGb3JMb29wKGxvb3BJbmRleDogbnVtYmVyKTogbnVtYmVyIHtcbiAgICBpZiAoIXRoaXMuYWN0aXZlRXZlbnQpIHJldHVybiAwO1xuICAgIGNvbnN0IHsgdHlwZSwgcGhhc2UgfSA9IHRoaXMuYWN0aXZlRXZlbnQ7XG4gICAgaWYgKHR5cGUgPT09ICdwb3N0X2ZlYXN0Jykge1xuICAgICAgcmV0dXJuIGxvb3BJbmRleCA9PT0gMCA/IDEzLjUgOiAwO1xuICAgIH1cbiAgICBpZiAodHlwZSA9PT0gJ21hcmF0aG9uX2RyYWluJykge1xuICAgICAgaWYgKGxvb3BJbmRleCA9PT0gMCkgcmV0dXJuIC0xMS41O1xuICAgICAgaWYgKGxvb3BJbmRleCA9PT0gMikgcmV0dXJuIDEwLjU7XG4gICAgICByZXR1cm4gMDtcbiAgICB9XG4gICAgaWYgKHR5cGUgPT09ICdjYWxjaXVtX2RpcCcpIHtcbiAgICAgIHJldHVybiBsb29wSW5kZXggPT09IDEgPyAtMTMuNSA6IDA7XG4gICAgfVxuICAgIGlmICh0eXBlID09PSAnYWRyZW5hbGluZV9zcGlrZScpIHtcbiAgICAgIGlmIChwaGFzZSA9PT0gJ2FjdGl2ZScpIHtcbiAgICAgICAgaWYgKGxvb3BJbmRleCA9PT0gMCkgcmV0dXJuIDExLjU7XG4gICAgICAgIGlmIChsb29wSW5kZXggPT09IDEpIHJldHVybiA0LjU7XG4gICAgICAgIGlmIChsb29wSW5kZXggPT09IDIpIHJldHVybiAxNC41O1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgLy8gU3VkZGVuIEVuZXJneSBDcmFzaCFcbiAgICAgICAgaWYgKGxvb3BJbmRleCA9PT0gMCkgcmV0dXJuIC0xNC4wO1xuICAgICAgICBpZiAobG9vcEluZGV4ID09PSAxKSByZXR1cm4gLTUuMDtcbiAgICAgICAgaWYgKGxvb3BJbmRleCA9PT0gMikgcmV0dXJuIC0xNS4wO1xuICAgICAgfVxuICAgIH1cbiAgICByZXR1cm4gMDtcbiAgfVxuXG4gIHB1YmxpYyBnZXRTbmFwc2hvdCgpOiBHYW1lU3RhdGVTbmFwc2hvdCB7XG4gICAgcmV0dXJuIHtcbiAgICAgIHNjcmVlbjogdGhpcy5zY3JlZW4sXG4gICAgICBzY29yZTogTWF0aC5mbG9vcih0aGlzLnNjb3JlKSxcbiAgICAgIGJlc3RTY29yZTogTWF0aC5mbG9vcih0aGlzLmJlc3RTY29yZSksXG4gICAgICBzaGlmdDogdGhpcy5zaGlmdCxcbiAgICAgIGJlc3RTaGlmdDogdGhpcy5iZXN0U2hpZnQsXG4gICAgICBlbGFwc2VkOiBNYXRoLnJvdW5kKHRoaXMuZWxhcHNlZCAqIDEwMCkgLyAxMDAsXG4gICAgICBzdGFiaWxpdHk6IE1hdGgucm91bmQodGhpcy5zdGFiaWxpdHkgKiAxMCkgLyAxMCxcbiAgICAgIGxpdmVzOiBNYXRoLmNlaWwodGhpcy5zdGFiaWxpdHkgLyAzNCksXG4gICAgICByaHl0aG1TdHJlYWs6IHRoaXMucmh5dGhtU3RyZWFrLFxuICAgICAgcmh5dGhtU3luY3M6IHRoaXMucmh5dGhtU3luY3MsXG4gICAgICBwdWxzZXNEZWxpdmVyZWQ6IHRoaXMucHVsc2VzRGVsaXZlcmVkLFxuICAgICAgYWN0aXZlRXZlbnQ6IHRoaXMuYWN0aXZlRXZlbnQgPyB0aGlzLmFjdGl2ZUV2ZW50LnRpdGxlIDogbnVsbCxcbiAgICAgIGFjdGl2ZUV2ZW50UGhhc2U6IHRoaXMuYWN0aXZlRXZlbnQgPyB0aGlzLmFjdGl2ZUV2ZW50LnBoYXNlIDogbnVsbCxcbiAgICAgIHBsYXllcjoge1xuICAgICAgICBnbHVjb3NlOiBNYXRoLnJvdW5kKHRoaXMubG9vcHNbMF0/LnZhbHVlID8/IDUwKSxcbiAgICAgICAgY2FsY2l1bTogTWF0aC5yb3VuZCh0aGlzLmxvb3BzWzFdPy52YWx1ZSA/PyA1MCksXG4gICAgICAgIG1ldGFib2xpc206IE1hdGgucm91bmQodGhpcy5sb29wc1syXT8udmFsdWUgPz8gNTApLFxuICAgICAgICBjbGFtcHM6IFtcbiAgICAgICAgICBCb29sZWFuKHRoaXMubG9vcHNbMF0/LmNsYW1wQWN0aXZlKSxcbiAgICAgICAgICBCb29sZWFuKHRoaXMubG9vcHNbMV0/LmNsYW1wQWN0aXZlKSxcbiAgICAgICAgICBCb29sZWFuKHRoaXMubG9vcHNbMl0/LmNsYW1wQWN0aXZlKSxcbiAgICAgICAgXSxcbiAgICAgIH0sXG4gICAgfTtcbiAgfVxufVxuIl0sCiAgIm1hcHBpbmdzIjogIjs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7QUFBQTtBQUFBO0FBQUEsYUFBTyxVQUFVLFdBQVc7QUFBQTtBQUFBOzs7QUNBNUIsTUFBQUEsaUJBQW1COzs7QUM0RG5CLE1BQU0sMEJBQTBCO0FBR2hDLE1BQU0sbUJBQW1CLG9CQUFJLFFBQTJCO0FBRXhELFdBQVMsZ0JBQThDO0FBQ3JELFdBQVEsV0FBK0M7QUFBQSxFQUN6RDtBQUVBLFdBQVMsZ0JBQ1AsU0FDQSxJQUNZO0FBQ1osUUFBSSxpQkFBaUIsSUFBSSxPQUFPLEdBQUc7QUFDakMsYUFBTyxRQUFRLE9BQU8sSUFBSSxNQUFNLHdCQUF3QixDQUFDO0FBQUEsSUFDM0Q7QUFDQSxXQUFPLElBQUksUUFBVyxDQUFDLFNBQVMsV0FBVztBQUN6QyxVQUFJLFVBQVU7QUFDZCxZQUFNLFFBQVEsV0FBVyxNQUFNO0FBQzdCLFlBQUksUUFBUztBQUNiLGtCQUFVO0FBQ1YseUJBQWlCLElBQUksT0FBTztBQUM1QixnQkFBUTtBQUFBLFVBQ047QUFBQSxRQUNGO0FBQ0EsZUFBTyxJQUFJLE1BQU0sd0JBQXdCLENBQUM7QUFBQSxNQUM1QyxHQUFHLHVCQUF1QjtBQUUxQixjQUFRLFFBQVEsRUFDYixLQUFLLEVBQUUsRUFDUDtBQUFBLFFBQ0MsQ0FBQyxVQUFVO0FBQ1QsdUJBQWEsS0FBSztBQUNsQixjQUFJLENBQUMsU0FBUztBQUNaLHNCQUFVO0FBQ1Ysb0JBQVEsS0FBSztBQUFBLFVBQ2Y7QUFBQSxRQUNGO0FBQUEsUUFDQSxDQUFDLFFBQVE7QUFDUCx1QkFBYSxLQUFLO0FBQ2xCLGNBQUksQ0FBQyxTQUFTO0FBQ1osc0JBQVU7QUFDVixtQkFBTyxHQUFHO0FBQUEsVUFDWjtBQUFBLFFBQ0Y7QUFBQSxNQUNGO0FBQUEsSUFDSixDQUFDO0FBQUEsRUFDSDtBQUVBLFdBQVMsaUJBQW9CLEtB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TUFDRjtBQUFBLElBQ0YsQ0FBQztBQUVELFVBQU0sT0FBTyxJQUFJLGVBQUFDLFFBQU8sS0FBSztBQUFBLE1BQzNCLE1BQU0sZUFBQUEsUUFBTztBQUFBLE1BQ2IsUUFBUTtBQUFBLE1BQ1IsT0FBTyxPQUFPO0FBQUEsTUFDZCxRQUFRLE9BQU87QUFBQSxNQUNmLGlCQUFpQjtBQUFBLE1BQ2pCLE9BQU87QUFBQSxRQUNMLE1BQU0sZUFBQUEsUUFBTyxNQUFNO0FBQUEsUUFDbkIsWUFBWSxlQUFBQSxRQUFPLE1BQU07QUFBQSxNQUMzQjtBQUFBLE1BQ0EsUUFBUTtBQUFBLFFBQ04sV0FBVztBQUFBLFFBQ1gsY0FBYztBQUFBLE1BQ2hCO0FBQUEsTUFDQSxPQUFPLENBQUMsVUFBVTtBQUFBLElBQ3BCLENBQUM7QUFHRCxTQUFLLFFBQVEsaUJBQWlCLG9CQUFvQixDQUFDLE1BQU07QUFDdkQsUUFBRSxlQUFlO0FBQ2pCLFVBQUksU0FBUztBQUFBLElBQ2YsQ0FBQztBQUNELFNBQUssUUFBUSxpQkFBaUIsd0JBQXdCLE1BQU07QUFDMUQsVUFBSSxTQUFTO0FBQUEsSUFDZixDQUFDO0FBR0QsVUFBTSxTQUFxQjtBQUFBLE1BQ3pCLElBQUksUUFBUTtBQUNWLGVBQU8sSUFBSSxZQUFZO0FBQUEsTUFDekI7QUFBQSxNQUNBLElBQUksU0FBaUI7QUFDbkIsY0FBTSxRQUFRLEtBQUssSUFBSSxHQUFHLEtBQUssTUFBTSxVQUFVLEVBQUUsQ0FBQztBQUNsRCxjQUFNLEtBQUssVUFBVTtBQUNyQixpQkFBUyxJQUFJLEdBQUcsSUFBSSxPQUFPLEtBQUs7QUFDOUIsY0FBSSxLQUFLLEVBQUU7QUFBQSxRQUNiO0FBQUEsTUFDRjtBQUFBLE1BQ0EsUUFBUTtBQUNOLFlBQUksU0FBUztBQUFBLE1BQ2Y7QUFBQSxNQUNBLFNBQVM7QUFDUCxZQUFJLFNBQVM7QUFBQSxNQUNmO0FBQUEsTUFDQSxRQUFRO0FBQ04sc0JBQWM7QUFBQSxNQUNoQjtBQUFBLE1BQ0EsVUFBVTtBQUNSLHNCQUFjO0FBQUEsTUFDaEI7QUFBQSxNQUNBLFVBQVUsV0FBbUIsV0FBbUI7QUFDOUMsZUFBTyxJQUFJLFVBQVUsV0FBVyxTQUFTO0FBQUEsTUFDM0M7QUFBQSxNQUNBLFlBQVksV0FBbUI7QUFDN0IsZUFBTyxJQUFJLFlBQVksU0FBUztBQUFBLE1BQ2xDO0FBQUEsTUFDQSxZQUFZO0FBQ1YsZUFBTyxJQUFJLFVBQVU7QUFBQSxNQUN2QjtBQUFBLE1BQ0EsYUFBYSxNQUFpQjtBQUM1QixZQUFJLGFBQWEsSUFBSTtBQUFBLE1BQ3ZCO0FBQUEsSUFDRjtBQUVBLFdBQU8sT0FBTztBQUFBLEVBQ2hCO0FBRUEsT0FBSyxVQUFVOyIsCiAgIm5hbWVzIjogWyJpbXBvcnRfcGhhc2VyIiwgIlBoYXNlciIsICJQaGFzZXIiXQp9Cg==
