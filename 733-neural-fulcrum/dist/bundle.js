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

  // ../tmp/pf-build-phaser-shim-mVoR9s/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-mVoR9s/phaser-global-shim.cjs"(exports, module) {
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
  var SFX_TRACKS = {
    bgm: "assets/audio/bgm_neural.mp3",
    recovery: "assets/audio/sfx_recovery.wav",
    deflect: "assets/audio/sfx_deflect.wav",
    stress_hit: "assets/audio/sfx_stress_hit.wav",
    notify: "assets/audio/sfx_notify.wav",
    dismiss: "assets/audio/sfx_dismiss.wav",
    caffeine: "assets/audio/sfx_caffeine.wav",
    freeze: "assets/audio/sfx_freeze.wav",
    breath: "assets/audio/sfx_breath.wav",
    win: "assets/audio/sfx_win.wav",
    gameover: "assets/audio/sfx_gameover.wav"
  };
  var NeuralAudio = class {
    manager;
    loaded = false;
    bgmStarted = false;
    tensionOsc1 = null;
    tensionOsc2 = null;
    tensionGain = null;
    tensionFilter = null;
    constructor() {
      this.manager = createAudio({
        bgmVolume: 0.42,
        sfxVolume: 0.68,
        muteStorageKey: "neural_fulcrum_muted",
        defaultSfxMinGapMs: 45
      });
    }
    async unlockAndStart() {
      this.manager.unlock();
      if (!this.loaded) {
        this.loaded = true;
        await this.manager.load(SFX_TRACKS);
      }
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.manager.playBgm("bgm", { loop: true, volume: 0.45, fadeMs: 600 });
        this.initTensionLayer();
      }
    }
    initTensionLayer() {
      const ctx = this.manager.context;
      const bgmBus = this.manager.bgmGain;
      if (!ctx || !bgmBus || this.tensionGain) return;
      try {
        const filter = ctx.createBiquadFilter();
        filter.type = "lowpass";
        filter.frequency.value = 240;
        filter.Q.value = 2.5;
        const gain = ctx.createGain();
        gain.gain.value = 1e-4;
        const osc1 = ctx.createOscillator();
        osc1.type = "sawtooth";
        osc1.frequency.value = 73.42;
        const osc2 = ctx.createOscillator();
        osc2.type = "triangle";
        osc2.frequency.value = 110;
        osc1.connect(filter);
        osc2.connect(filter);
        filter.connect(gain);
        gain.connect(bgmBus);
        osc1.start();
        osc2.start();
        this.tensionOsc1 = osc1;
        this.tensionOsc2 = osc2;
        this.tensionFilter = filter;
        this.tensionGain = gain;
      } catch {
      }
    }
    /** Smoothly layers subtle harmonic tension as stress rises above 45% */
    setStressTension(stress01, brainFreeze) {
      const ctx = this.manager.context;
      if (!ctx || !this.tensionGain || !this.tensionFilter) return;
      const now = ctx.currentTime;
      const intensity = Math.max(0, (stress01 - 0.42) / 0.58);
      const targetGain = brainFreeze ? 0.14 : intensity * 0.095;
      const targetCutoff = brainFreeze ? 620 : 180 + intensity * 380;
      this.tensionGain.gain.setTargetAtTime(Math.max(1e-4, targetGain), now, 0.18);
      this.tensionFilter.frequency.setTargetAtTime(targetCutoff, now, 0.18);
    }
    play(key, opts) {
      if (!this.loaded) return;
      this.manager.playSfx(key, opts);
    }
    toggleMute() {
      return this.manager.toggleMute();
    }
    isMuted() {
      return this.manager.isMuted();
    }
    dispose() {
      try {
        this.tensionOsc1?.stop();
        this.tensionOsc2?.stop();
      } catch {
      }
      this.tensionOsc1 = null;
      this.tensionOsc2 = null;
      this.tensionGain = null;
      this.tensionFilter = null;
      this.manager.dispose();
    }
  };

  // src/simulation.ts
  var NOTIFICATION_POOL = [
    { title: "99+ Unread Pings", subtitle: "Draining Prefrontal Calm" },
    { title: "Urgent Work Alert", subtitle: "Cortisol Spike Active" },
    { title: "Late-Night Email", subtitle: "Tap to Silence Loop" },
    { title: "Breaking News Feed", subtitle: "Amygdala Triggered" },
    { title: "Missed Deadline Ping", subtitle: "Tap or Press X" }
  ];
  var ACTION_COOLDOWNS = {
    sleep: 9,
    move: 7.5,
    social: 8
  };
  var BREATH_COOLDOWN = 5.5;
  var NeuralSimulation = class {
    screen = "title";
    outcome = "none";
    // Core balance values
    stress = 28;
    // 0..100 (left sympathetic pan)
    calm = 64;
    // 0..100 (right parasympathetic pan)
    chronicLoad = 0;
    // 0..40 (persistent cortisol loop multiplier)
    loopProgress = 0;
    // 0..100 (win at 100)
    resilience = 100;
    // 0..100 (loss at 0)
    score = 0;
    phase = 1;
    // Fulcrum physics
    beamAngle = -0.06;
    // radians: negative = tilted left (stress), positive = right (calm)
    beamVel = 0;
    // Player Focus Ring (-1..+1 horizontal)
    playerX = 0;
    playerY = 0.68;
    // Special states
    brainFreeze = false;
    breathHold = 0;
    // 0..1 when clearing Brain Freeze
    breathCooldown = 0;
    caffeineTimer = 0;
    socialShieldTimer = 0;
    tunnelVision = 0;
    // 0..1
    freezePulseGrace = 0;
    // Cooldowns for on-demand recovery actions
    cooldowns = {
      sleep: 0,
      move: 0,
      social: 0
    };
    // Entities
    pulses = [];
    notifications = [];
    events = [];
    // Stats
    stats = {
      deflected: 0,
      recoveries: 0,
      notifsDismissed: 0,
      breaths: 0,
      elapsed: 0
    };
    // Input state
    moveAxis = 0;
    // -1..+1 keyboard/gamepad
    pointerTargetX = null;
    breathHeld = false;
    // Internal timers & deterministic PRNG
    nextId = 1;
    spawnTimer = 0.7;
    recoveryOrbTimer = 2.4;
    notifTimer = 7;
    rngState = 1369948382;
    reset(startPlaying) {
      this.screen = startPlaying ? "playing" : "title";
      this.outcome = "none";
      this.stress = 28;
      this.calm = 64;
      this.chronicLoad = 0;
      this.loopProgress = 0;
      this.resilience = 100;
      this.score = 0;
      this.phase = 1;
      this.beamAngle = 0.08;
      this.beamVel = 0;
      this.playerX = 0;
      this.brainFreeze = false;
      this.breathHold = 0;
      this.breathCooldown = 0;
      this.caffeineTimer = 0;
      this.socialShieldTimer = 0;
      this.tunnelVision = 0;
      this.freezePulseGrace = 0;
      this.cooldowns = { sleep: 0, move: 0, social: 0 };
      this.pulses = [];
      this.notifications = [];
      this.events = [];
      this.stats = {
        deflected: 0,
        recoveries: 0,
        notifsDismissed: 0,
        breaths: 0,
        elapsed: 0
      };
      this.moveAxis = 0;
      this.pointerTargetX = null;
      this.breathHeld = false;
      this.spawnTimer = 0.85;
      this.recoveryOrbTimer = 2;
      this.notifTimer = 6.5;
      this.rngState = 1369948382;
    }
    rand() {
      let t = this.rngState += 1831565813;
      t = Math.imul(t ^ t >>> 15, t | 1);
      t ^= t + Math.imul(t ^ t >>> 7, t | 61);
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    }
    consumeEvents() {
      if (this.events.length === 0) return [];
      const out = this.events;
      this.events = [];
      return out;
    }
    triggerAction(action) {
      if (this.screen !== "playing") return false;
      if (this.cooldowns[action] > 0) return false;
      this.cooldowns[action] = ACTION_COOLDOWNS[action];
      this.stats.recoveries += 1;
      if (action === "sleep") {
        this.calm = Math.min(100, this.calm + 18);
        this.stress = Math.max(0, this.stress - 11);
        this.chronicLoad = Math.max(0, this.chronicLoad * 0.45 - 3);
        this.beamVel += 0.42;
        this.score += 120;
        this.events.push({ type: "recovery_action", x: 0.55, y: 0.72, label: "SLEEP \xB7 LOOP CLEARED", color: "teal" });
      } else if (action === "move") {
        this.calm = Math.min(100, this.calm + 13);
        this.stress = Math.max(0, this.stress - 16);
        this.caffeineTimer = 0;
        this.beamVel += 0.48;
        this.score += 120;
        this.events.push({ type: "recovery_action", x: 0.55, y: 0.72, label: "MOVEMENT \xB7 CORTISOL BURNED", color: "teal" });
      } else if (action === "social") {
        this.calm = Math.min(100, this.calm + 15);
        this.stress = Math.max(0, this.stress - 9);
        this.socialShieldTimer = 5.5;
        const cleared = this.notifications.length;
        if (cleared > 0) {
          this.notifications = [];
          this.stats.notifsDismissed += cleared;
          this.score += cleared * 75;
        }
        this.beamVel += 0.36;
        this.score += 120;
        this.events.push({ type: "recovery_action", x: 0.55, y: 0.72, label: "SOCIAL \xB7 CALM SHIELD", color: "teal" });
      }
      return true;
    }
    dismissNotification(id) {
      if (this.screen !== "playing" || this.notifications.length === 0) return false;
      const idx = id !== void 0 ? this.notifications.findIndex((n) => n.id === id) : 0;
      if (idx < 0) return false;
      this.notifications.splice(idx, 1);
      this.stats.notifsDismissed += 1;
      this.calm = Math.min(100, this.calm + 4);
      this.score += 85;
      this.events.push({ type: "notify_dismiss", x: 0.65, y: 0.25, label: "PING SILENCED +85", color: "teal" });
      return true;
    }
    triggerBreathTap() {
      if (this.screen !== "playing") return;
      if (this.brainFreeze) {
        this.breathHold = Math.min(1, this.breathHold + 0.38);
        if (this.breathHold >= 1) {
          this.completeDeepBreath(true);
        }
      } else if (this.breathCooldown <= 0) {
        this.completeDeepBreath(false);
      }
    }
    completeDeepBreath(fromFreeze) {
      this.stats.breaths += 1;
      this.breathHold = 0;
      this.breathCooldown = BREATH_COOLDOWN;
      if (fromFreeze) {
        this.brainFreeze = false;
        this.freezePulseGrace = 2;
        this.stress = Math.max(20, this.stress - 32);
        this.calm = Math.min(100, this.calm + 16);
        this.chronicLoad = Math.max(0, this.chronicLoad - 6);
        this.score += 180;
      } else {
        this.stress = Math.max(0, this.stress - 16);
        this.calm = Math.min(100, this.calm + 11);
        this.chronicLoad = Math.max(0, this.chronicLoad - 3);
        this.score += 90;
      }
      for (const p of this.pulses) {
        if (p.isThreat) {
          p.y = Math.max(0.05, p.y - 0.16);
        }
      }
      this.beamVel += 0.65;
      this.events.push({
        type: "breath_release",
        x: 0,
        y: 0.72,
        label: fromFreeze ? "DEEP BREATH \xB7 FREEZE CLEARED" : "DEEP BREATH \xB7 STABILIZED",
        color: "teal"
      });
    }
    step(dt) {
      const clampedDt = Math.min(Math.max(dt, 0), 0.05);
      if (this.screen === "title") {
        this.stats.elapsed += clampedDt;
        this.beamAngle = Math.sin(this.stats.elapsed * 0.9) * 0.12;
        this.playerX = Math.sin(this.stats.elapsed * 0.65) * 0.35;
        return;
      }
      if (this.screen !== "playing") {
        return;
      }
      this.stats.elapsed += clampedDt;
      this.cooldowns.sleep = Math.max(0, this.cooldowns.sleep - clampedDt);
      this.cooldowns.move = Math.max(0, this.cooldowns.move - clampedDt);
      this.cooldowns.social = Math.max(0, this.cooldowns.social - clampedDt);
      this.breathCooldown = Math.max(0, this.breathCooldown - clampedDt);
      this.caffeineTimer = Math.max(0, this.caffeineTimer - clampedDt);
      this.socialShieldTimer = Math.max(0, this.socialShieldTimer - clampedDt);
      this.freezePulseGrace = Math.max(0, this.freezePulseGrace - clampedDt);
      if (this.breathHeld) {
        if (this.brainFreeze) {
          this.breathHold = Math.min(1, this.breathHold + clampedDt / 0.95);
          if (this.breathHold >= 1) {
            this.completeDeepBreath(true);
          }
        } else if (this.breathCooldown <= 0) {
          this.completeDeepBreath(false);
        }
      } else if (this.brainFreeze) {
        this.breathHold = Math.max(0, this.breathHold - clampedDt * 0.45);
      }
      const invertSign = this.brainFreeze ? -1 : 1;
      const speed = 1.95;
      if (this.pointerTargetX !== null) {
        const target = this.pointerTargetX * invertSign;
        const diff = target - this.playerX;
        this.playerX += Math.sign(diff) * Math.min(Math.abs(diff), speed * 2.4 * clampedDt);
      } else if (Math.abs(this.moveAxis) > 0.04) {
        this.playerX += this.moveAxis * invertSign * speed * clampedDt;
      }
      this.playerX = Math.max(-0.88, Math.min(0.88, this.playerX));
      const nextPhase = this.loopProgress >= 66 ? 3 : this.loopProgress >= 33 ? 2 : 1;
      if (nextPhase > this.phase) {
        this.phase = nextPhase;
        this.events.push({
          type: "phase_up",
          x: 0,
          y: 0.35,
          label: this.phase === 2 ? "PHASE 2 \xB7 CHRONIC LOOP" : "PHASE 3 \xB7 DIGITAL OVERLOAD",
          color: "amber"
        });
      }
      const caffeineMult = this.caffeineTimer > 0 ? 2.15 : 1;
      const notifCount = this.notifications.length;
      const chronicDrift = (0.9 + this.phase * 0.55 + this.chronicLoad * 0.16) * (this.caffeineTimer > 0 ? 1.35 : 1);
      const notifStress = notifCount * 1.85;
      const notifCalmDrain = notifCount * 2.6;
      const calmDecay = (1.65 + (this.stress > 65 ? 1.3 : 0)) * caffeineMult + notifCalmDrain;
      const selfRegulation = this.calm > 60 && !this.brainFreeze ? 1.15 : 0;
      this.stress = Math.max(0, Math.min(100, this.stress + (chronicDrift + notifStress - selfRegulation) * clampedDt));
      this.calm = Math.max(0, Math.min(100, this.calm - calmDecay * clampedDt));
      this.chronicLoad = Math.max(0, this.chronicLoad - 0.35 * clampedDt);
      if (this.stress >= 99.5 && !this.brainFreeze && this.freezePulseGrace <= 0) {
        this.brainFreeze = true;
        this.breathHold = 0;
        this.events.push({
          type: "brain_freeze",
          x: 0,
          y: 0.45,
          label: "BRAIN FREEZE \xB7 CONTROLS INVERTED!",
          color: "crimson"
        });
      }
      const targetTunnel = this.brainFreeze ? 0.92 : Math.max(0, Math.min(0.85, (this.stress - 52) / 48));
      this.tunnelVision += (targetTunnel - this.tunnelVision) * Math.min(1, clampedDt * 5);
      this.spawnTimer -= clampedDt;
      if (this.spawnTimer <= 0) {
        this.spawnThreatPulse();
        const baseInterval = this.phase === 1 ? 1.65 : this.phase === 2 ? 1.32 : 1.08;
        this.spawnTimer = baseInterval * (0.82 + this.rand() * 0.36);
      }
      this.recoveryOrbTimer -= clampedDt;
      if (this.recoveryOrbTimer <= 0) {
        this.spawnRecoveryOrb();
        this.recoveryOrbTimer = (this.phase === 1 ? 2.8 : 2.55) * (0.85 + this.rand() * 0.3);
      }
      if (this.socialShieldTimer <= 0) {
        this.notifTimer -= clampedDt;
        if (this.notifTimer <= 0) {
          if (this.notifications.length < 2) {
            this.spawnNotification();
          }
          this.notifTimer = (this.phase === 1 ? 9.5 : this.phase === 2 ? 7.8 : 6.4) * (0.85 + this.rand() * 0.3);
        }
      }
      for (let i = this.notifications.length - 1; i >= 0; i--) {
        const n = this.notifications[i];
        n.age += clampedDt;
        if (n.age >= n.maxAge) {
          this.notifications.splice(i, 1);
        }
      }
      const catchHalfWidth = 0.175;
      for (let i = this.pulses.length - 1; i >= 0; i--) {
        const p = this.pulses[i];
        p.age += clampedDt;
        p.y += p.vy * clampedDt;
        if (p.kind === "alarm") {
          p.x += Math.sin(p.age * 4.5 + p.phaseOffset) * 0.18 * clampedDt;
        } else {
          p.x += p.vx * clampedDt;
        }
        p.x = Math.max(-0.88, Math.min(0.88, p.x));
        if (Math.abs(p.y - this.playerY) < 0.068 && Math.abs(p.x - this.playerX) < catchHalfWidth) {
          if (p.isThreat) {
            this.handleThreatDeflect(p);
          } else {
            this.handleRecoveryCatch(p);
          }
          this.pulses.splice(i, 1);
          continue;
        }
        if (p.y >= 0.84) {
          if (p.isThreat) {
            this.handleThreatImpact(p);
          }
          this.pulses.splice(i, 1);
        }
      }
      const balanceDelta = (this.calm - this.stress) / 100;
      const targetAngle = Math.max(-0.36, Math.min(0.28, balanceDelta * 0.42));
      const springK = 22;
      const damping = 5.6;
      const accel = (targetAngle - this.beamAngle) * springK - this.beamVel * damping;
      this.beamVel += accel * clampedDt;
      this.beamAngle = Math.max(-0.44, Math.min(0.36, this.beamAngle + this.beamVel * clampedDt));
      if (!this.brainFreeze && this.stress <= 52 && this.calm >= 42) {
        const rate = this.stress <= 36 && this.calm >= 60 ? 5.6 : 3.8;
        this.loopProgress = Math.min(100, this.loopProgress + rate * clampedDt);
        this.score += 24 * clampedDt;
      } else if (!this.brainFreeze && this.stress <= 66 && this.calm >= 28) {
        this.loopProgress = Math.min(100, this.loopProgress + 1.35 * clampedDt);
      }
      if (this.brainFreeze) {
        this.resilience = Math.max(0, this.resilience - 8.5 * clampedDt);
      } else if (this.stress >= 90) {
        this.resilience = Math.max(0, this.resilience - 5.2 * clampedDt);
      } else if (this.stress <= 40 && this.calm >= 55) {
        this.resilience = Math.min(100, this.resilience + 2.2 * clampedDt);
      }
      if (this.loopProgress >= 100) {
        this.screen = "gameover";
        this.outcome = "win";
        this.score += 500;
        this.events.push({ type: "win", x: 0, y: 0.5, label: "CORTISOL LOOP BROKEN!", color: "teal" });
      } else if (this.resilience <= 0) {
        this.screen = "gameover";
        this.outcome = "loss";
        this.events.push({ type: "loss", x: 0, y: 0.5, label: "SYMPATHETIC BURNOUT", color: "crimson" });
      }
    }
    spawnThreatPulse() {
      const roll = this.rand();
      let kind = "sabertooth";
      if (this.phase >= 2 && roll > 0.78) {
        kind = "caffeine";
      } else if (roll > 0.42) {
        kind = "alarm";
      }
      const x = -0.8 + this.rand() * 1.48;
      const speedBase = kind === "sabertooth" ? 0.38 : kind === "caffeine" ? 0.34 : 0.25;
      const phaseBoost = 1 + (this.phase - 1) * 0.14;
      this.pulses.push({
        id: this.nextId++,
        kind,
        isThreat: true,
        x,
        y: 0.06,
        vx: (this.rand() - 0.5) * 0.08,
        vy: speedBase * phaseBoost,
        radius: 0.055,
        age: 0,
        phaseOffset: this.rand() * Math.PI * 2
      });
    }
    spawnRecoveryOrb() {
      const kinds = ["sleep", "move", "social"];
      const kind = kinds[Math.floor(this.rand() * kinds.length)];
      const x = -0.62 + this.rand() * 1.42;
      this.pulses.push({
        id: this.nextId++,
        kind,
        isThreat: false,
        x,
        y: 0.06,
        vx: (this.rand() - 0.5) * 0.06,
        vy: 0.24 + this.rand() * 0.05,
        radius: 0.058,
        age: 0,
        phaseOffset: this.rand() * Math.PI * 2
      });
    }
    spawnNotification() {
      const tpl = NOTIFICATION_POOL[Math.floor(this.rand() * NOTIFICATION_POOL.length)];
      this.notifications.push({
        id: this.nextId++,
        title: tpl.title,
        subtitle: tpl.subtitle,
        age: 0,
        maxAge: 12
      });
      this.events.push({
        type: "notify_spawn",
        x: 0.72,
        y: 0.22,
        label: tpl.title,
        color: "amber"
      });
    }
    handleThreatDeflect(p) {
      this.stats.deflected += 1;
      if (p.kind === "sabertooth") {
        this.stress = Math.max(0, this.stress - 4);
        this.score += 110;
        this.loopProgress = Math.min(100, this.loopProgress + 1.8);
        this.events.push({ type: "deflect", x: p.x, y: p.y, label: "ACUTE SPIKE DEFLECTED", color: "teal" });
      } else if (p.kind === "alarm") {
        this.stress = Math.max(0, this.stress - 5);
        this.chronicLoad = Math.max(0, this.chronicLoad - 4);
        this.score += 150;
        this.loopProgress = Math.min(100, this.loopProgress + 2.8);
        this.events.push({ type: "deflect", x: p.x, y: p.y, label: "ALARM LOOP BROKEN", color: "teal" });
      } else {
        this.score += 140;
        this.loopProgress = Math.min(100, this.loopProgress + 2.2);
        this.events.push({ type: "deflect", x: p.x, y: p.y, label: "CAFFEINE BLOCKED", color: "teal" });
      }
      this.beamVel += 0.22;
    }
    handleThreatImpact(p) {
      if (p.kind === "sabertooth") {
        this.stress = Math.min(100, this.stress + 15);
        this.calm = Math.max(0, this.calm - 5);
        this.beamVel -= 0.55;
        this.events.push({ type: "stress_hit", x: -0.5, y: 0.78, label: "ADRENALINE BURST +15", color: "amber" });
      } else if (p.kind === "alarm") {
        this.stress = Math.min(100, this.stress + 12);
        this.chronicLoad = Math.min(40, this.chronicLoad + 7);
        this.calm = Math.max(0, this.calm - 6);
        this.beamVel -= 0.48;
        this.events.push({ type: "stress_hit", x: -0.5, y: 0.78, label: "CHRONIC CORTISOL +LOOP", color: "crimson" });
      } else if (p.kind === "caffeine") {
        this.caffeineTimer = 5.5;
        this.stress = Math.min(100, this.stress + 9);
        this.beamVel -= 0.35;
        this.events.push({ type: "caffeine_start", x: -0.35, y: 0.76, label: "CAFFEINE SPIKE \xB7 FAST DECAY!", color: "amber" });
      }
    }
    handleRecoveryCatch(p) {
      this.stats.recoveries += 1;
      this.score += 135;
      this.loopProgress = Math.min(100, this.loopProgress + 2.6);
      this.beamVel += 0.38;
      if (p.kind === "sleep") {
        this.calm = Math.min(100, this.calm + 16);
        this.stress = Math.max(0, this.stress - 9);
        this.chronicLoad = Math.max(0, this.chronicLoad - 6);
        this.events.push({ type: "recovery_catch", x: p.x, y: p.y, label: "SLEEP \xB7 +CALM", color: "teal" });
      } else if (p.kind === "move") {
        this.calm = Math.min(100, this.calm + 13);
        this.stress = Math.max(0, this.stress - 13);
        this.caffeineTimer = Math.max(0, this.caffeineTimer - 3.5);
        this.events.push({ type: "recovery_catch", x: p.x, y: p.y, label: "MOVEMENT \xB7 -STRESS", color: "teal" });
      } else {
        this.calm = Math.min(100, this.calm + 15);
        this.stress = Math.max(0, this.stress - 8);
        if (this.notifications.length > 0) {
          this.notifications.shift();
          this.stats.notifsDismissed += 1;
        }
        this.events.push({ type: "recovery_catch", x: p.x, y: p.y, label: "SOCIAL \xB7 HARMONY", color: "teal" });
      }
    }
    getSnapshot() {
      return {
        screen: this.screen,
        outcome: this.outcome,
        score: Math.round(this.score),
        lives: Math.ceil(this.resilience / 100 * 3),
        stress: Math.round(this.stress),
        calm: Math.round(this.calm),
        chronicLoad: Math.round(this.chronicLoad),
        loopProgress: Math.round(this.loopProgress),
        resilience: Math.round(this.resilience),
        phase: this.phase,
        beamAngle: Number(this.beamAngle.toFixed(3)),
        brainFreeze: this.brainFreeze,
        controlsInverted: this.brainFreeze,
        breathHold: Number(this.breathHold.toFixed(2)),
        caffeineTimer: Number(this.caffeineTimer.toFixed(1)),
        socialShieldTimer: Number(this.socialShieldTimer.toFixed(1)),
        tunnelVision: Number(this.tunnelVision.toFixed(2)),
        activeNotifications: this.notifications.length,
        stats: { ...this.stats },
        player: {
          x: Number(this.playerX.toFixed(3)),
          y: this.playerY
        }
      };
    }
  };

  // src/hud.ts
  var PHASE_NAMES = [
    "PHASE 1 \xB7 ACUTE ALARM",
    "PHASE 2 \xB7 CHRONIC LOOP",
    "PHASE 3 \xB7 DIGITAL OVERLOAD"
  ];
  var HudController = class {
    constructor(callbacks) {
      this.callbacks = callbacks;
      this.isCoarse = typeof window !== "undefined" && window.matchMedia?.("(pointer: coarse)").matches;
      this.hudTop = document.getElementById("hud-top");
      this.hudBottom = document.getElementById("hud-bottom");
      this.statusStrip = document.getElementById("status-strip");
      this.notifLayer = document.getElementById("notif-layer");
      this.titleOverlay = document.getElementById("title-overlay");
      this.endOverlay = document.getElementById("end-overlay");
      this.endPanel = document.getElementById("end-panel");
      this.btnStart = document.getElementById("btn-start");
      this.btnRestart = document.getElementById("btn-restart");
      this.btnMute = document.getElementById("btn-mute");
      this.stressVal = document.getElementById("hud-stress-val");
      this.stressBar = document.getElementById("hud-stress-bar");
      this.chronicVal = document.getElementById("hud-chronic-val");
      this.loopVal = document.getElementById("hud-loop-val");
      this.loopBar = document.getElementById("hud-loop-bar");
      this.phasePill = document.getElementById("hud-phase-pill");
      this.scoreVal = document.getElementById("hud-score-val");
      this.calmVal = document.getElementById("hud-calm-val");
      this.calmBar = document.getElementById("hud-calm-bar");
      this.resPips = [
        document.getElementById("res-pip-0"),
        document.getElementById("res-pip-1"),
        document.getElementById("res-pip-2")
      ];
      this.actionBtns = {
        sleep: {
          btn: document.getElementById("btn-sleep"),
          cd: document.getElementById("cd-sleep")
        },
        move: {
          btn: document.getElementById("btn-move"),
          cd: document.getElementById("cd-move")
        },
        social: {
          btn: document.getElementById("btn-social"),
          cd: document.getElementById("cd-social")
        }
      };
      this.breathBtn = document.getElementById("btn-breath");
      this.breathCd = document.getElementById("cd-breath");
      this.breathProg = document.getElementById("breath-progress");
      this.breathTitle = document.getElementById("breath-title");
      this.breathSub = document.getElementById("breath-sub");
      this.endEyebrow = document.getElementById("end-eyebrow");
      this.endTitle = document.getElementById("end-title");
      this.endDesc = document.getElementById("end-desc");
      this.statScore = document.getElementById("stat-score");
      this.statDeflected = document.getElementById("stat-deflected");
      this.statRecoveries = document.getElementById("stat-recoveries");
      this.statBreaths = document.getElementById("stat-breaths");
      this.applyDeviceCopy();
      this.bindEvents();
    }
    callbacks;
    hudTop;
    hudBottom;
    statusStrip;
    notifLayer;
    titleOverlay;
    endOverlay;
    endPanel;
    btnStart;
    btnRestart;
    btnMute;
    stressVal;
    stressBar;
    chronicVal;
    loopVal;
    loopBar;
    phasePill;
    scoreVal;
    calmVal;
    calmBar;
    resPips;
    actionBtns;
    breathBtn;
    breathCd;
    breathProg;
    breathTitle;
    breathSub;
    endEyebrow;
    endTitle;
    endDesc;
    statScore;
    statDeflected;
    statRecoveries;
    statBreaths;
    lastScreen = "";
    lastNotifKey = "";
    lastChipKey = "";
    isCoarse = false;
    applyDeviceCopy() {
      if (!this.isCoarse) return;
      const controls = document.getElementById("title-controls");
      if (controls) {
        controls.innerHTML = `
        <div class="control-item"><strong>Drag Stabilizer</strong>Slide thumb to deflect stress &amp; catch calm orbs</div>
        <div class="control-item"><strong>Recovery Nodes</strong>Tap Sleep, Movement &amp; Social buttons below</div>
        <div class="control-item"><strong>Deep Breath</strong>Hold Breathe button to calm spikes &amp; clear Freeze</div>
        <div class="control-item"><strong>Phone Pings</strong>Tap glowing alerts before they drain calm</div>
      `;
      }
      this.actionBtns.sleep.btn.querySelector(".btn-title").textContent = "SLEEP";
      this.actionBtns.move.btn.querySelector(".btn-title").textContent = "MOVEMENT";
      this.actionBtns.social.btn.querySelector(".btn-title").textContent = "SOCIAL";
      this.breathTitle.textContent = "BREATHE";
    }
    bindEvents() {
      this.btnStart.addEventListener("click", () => {
        if (!this.btnStart.disabled) this.callbacks.onStart();
      });
      this.btnRestart.addEventListener("click", () => this.callbacks.onRestart());
      this.btnMute.addEventListener("click", () => {
        const muted = this.callbacks.onToggleMute();
        this.setMuteIcon(muted);
      });
      ["sleep", "move", "social"].forEach((id) => {
        this.actionBtns[id].btn.addEventListener("pointerdown", (e) => {
          e.stopPropagation();
          this.callbacks.onTriggerAction(id);
        });
      });
      this.breathBtn.addEventListener("pointerdown", (e) => {
        e.stopPropagation();
        this.callbacks.onBreathDown();
      });
      const releaseBreath = () => this.callbacks.onBreathUp();
      this.breathBtn.addEventListener("pointerup", releaseBreath);
      this.breathBtn.addEventListener("pointerleave", releaseBreath);
      this.breathBtn.addEventListener("pointercancel", releaseBreath);
    }
    setReady() {
      this.btnStart.disabled = false;
      this.btnStart.textContent = "START BALANCE";
    }
    setMuteIcon(muted) {
      this.btnMute.textContent = muted ? "\u{1F507}" : "\u{1F50A}";
    }
    sync(sim) {
      if (sim.screen !== this.lastScreen) {
        this.lastScreen = sim.screen;
        const playing = sim.screen === "playing";
        this.hudTop.classList.toggle("hidden", !playing);
        this.hudBottom.classList.toggle("hidden", !playing);
        this.titleOverlay.classList.toggle("hidden", sim.screen !== "title");
        this.endOverlay.classList.toggle("hidden", sim.screen !== "gameover");
        if (sim.screen === "gameover") {
          this.renderEndSummary(sim);
        }
        if (!playing) {
          this.statusStrip.innerHTML = "";
          this.notifLayer.innerHTML = "";
          this.lastChipKey = "";
          this.lastNotifKey = "";
        }
      }
      if (sim.screen !== "playing") return;
      const stressPct = Math.round(sim.stress);
      const calmPct = Math.round(sim.calm);
      const loopPct = Math.round(sim.loopProgress);
      this.stressVal.textContent = `${stressPct}%`;
      this.stressBar.style.width = `${stressPct}%`;
      this.chronicVal.textContent = `Loop: ${Math.round(sim.chronicLoad)}`;
      this.loopVal.textContent = `${loopPct}%`;
      this.loopBar.style.width = `${loopPct}%`;
      this.phasePill.textContent = PHASE_NAMES[Math.min(2, sim.phase - 1)];
      this.scoreVal.textContent = `SCORE ${Math.round(sim.score)}`;
      this.calmVal.textContent = `${calmPct}%`;
      this.calmBar.style.width = `${calmPct}%`;
      for (let i = 0; i < 3; i++) {
        const segStart = i * 33.33;
        const fill = Math.max(0, Math.min(100, (sim.resilience - segStart) / 33.33 * 100));
        this.resPips[i].style.width = `${fill}%`;
        this.resPips[i].style.background = sim.resilience < 35 ? "#ff3b4e" : "#14e3c9";
      }
      ["sleep", "move", "social"].forEach((id) => {
        const cd = sim.cooldowns[id];
        const maxCd = ACTION_COOLDOWNS[id];
        const ratio = Math.max(0, Math.min(1, cd / maxCd));
        this.actionBtns[id].btn.disabled = cd > 0;
        this.actionBtns[id].cd.style.transform = `scaleY(${ratio})`;
      });
      if (sim.brainFreeze) {
        this.breathBtn.disabled = false;
        this.breathBtn.classList.add("urgent");
        this.breathCd.style.transform = "scaleY(0)";
        this.breathProg.style.width = `${Math.round(sim.breathHold * 100)}%`;
        this.breathTitle.textContent = this.isCoarse ? "HOLD BREATHE!" : "HOLD [SPACE]!";
        this.breathSub.textContent = "Clear Brain Freeze";
      } else {
        this.breathBtn.classList.remove("urgent");
        this.breathProg.style.width = "0%";
        const ratio = Math.max(0, Math.min(1, sim.breathCooldown / BREATH_COOLDOWN));
        this.breathBtn.disabled = sim.breathCooldown > 0;
        this.breathCd.style.transform = `scaleY(${ratio})`;
        this.breathTitle.textContent = this.isCoarse ? "BREATHE" : "[SPACE] BREATHE";
        this.breathSub.textContent = sim.breathCooldown > 0 ? `${sim.breathCooldown.toFixed(1)}s` : "Stabilize Fulcrum";
      }
      const chips = [];
      if (sim.brainFreeze) {
        chips.push({ text: "BRAIN FREEZE \xB7 CONTROLS INVERTED", cls: "status-chip freeze" });
      }
      if (sim.caffeineTimer > 0) {
        chips.push({ text: `CAFFEINE SPIKE ${sim.caffeineTimer.toFixed(1)}s`, cls: "status-chip" });
      }
      if (sim.chronicLoad >= 15) {
        chips.push({ text: "CHRONIC CORTISOL LOOP", cls: "status-chip" });
      }
      if (sim.socialShieldTimer > 0) {
        chips.push({ text: `SOCIAL SHIELD ${sim.socialShieldTimer.toFixed(1)}s`, cls: "status-chip teal" });
      }
      if (!sim.brainFreeze && sim.stress <= 45 && sim.calm >= 50) {
        chips.push({ text: "TEAL EQUILIBRIUM \xB7 CHARGING", cls: "status-chip teal" });
      }
      const chipKey = chips.map((c) => c.text).join("|");
      if (chipKey !== this.lastChipKey) {
        this.lastChipKey = chipKey;
        this.statusStrip.innerHTML = chips.map((c) => `<span class="${c.cls}">${c.text}</span>`).join("");
      }
      const notifKey = sim.notifications.map((n) => n.id).join(",");
      if (notifKey !== this.lastNotifKey) {
        this.lastNotifKey = notifKey;
        this.notifLayer.innerHTML = "";
        for (const n of sim.notifications) {
          const el = document.createElement("button");
          el.type = "button";
          el.className = "phone-notif";
          el.innerHTML = `
          <span class="notif-dot"></span>
          <span class="notif-body">
            <span class="notif-title">${n.title}</span>
            <span class="notif-sub">${n.subtitle}</span>
          </span>
          <span class="notif-dismiss">${this.isCoarse ? "TAP" : "X"}</span>
        `;
          el.addEventListener("pointerdown", (e) => {
            e.stopPropagation();
            this.callbacks.onDismissNotif(n.id);
          });
          this.notifLayer.appendChild(el);
        }
      }
    }
    renderEndSummary(sim) {
      const won = sim.outcome === "win";
      this.endPanel.classList.toggle("burnout", !won);
      this.endEyebrow.textContent = won ? "Equilibrium Restored" : "Amygdala Overdrive";
      this.endTitle.textContent = won ? "LOOP BROKEN" : "BURNOUT";
      this.endDesc.textContent = won ? "You regulated sympathetic spikes and restored executive prefrontal calm, breaking the chronic cortisol feedback loop." : "Chronic cortisol alarms overwhelmed prefrontal integrity. Use Deep Breath and parasympathetic recovery to reset the loop.";
      this.statScore.textContent = String(Math.round(sim.score));
      this.statDeflected.textContent = String(sim.stats.deflected);
      this.statRecoveries.textContent = String(sim.stats.recoveries);
      this.statBreaths.textContent = String(sim.stats.breaths);
    }
  };

  // src/scenes/NeuralScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());
  var SPRITE_KEYS = {
    sabertooth: "stress_sabertooth",
    alarm: "stress_alarm",
    caffeine: "caffeine_spike",
    sleep: "recovery_sleep",
    move: "recovery_move",
    social: "recovery_social"
  };
  var NeuralScene = class extends import_phaser.default.Scene {
    sim;
    audio;
    hud;
    // Layout geometry (updated on create + resize)
    viewW = 1280;
    viewH = 720;
    playLeft = 180;
    playRight = 1100;
    playTop = 90;
    playBottom = 600;
    fulcrumX = 640;
    fulcrumY = 500;
    beamHalfLen = 220;
    spriteScale = 0.24;
    // Display objects
    bgImage;
    circuitGfx;
    scaleGfx;
    fxGfx;
    vignetteGfx;
    amygdalaSprite;
    prefrontalSprite;
    amygdalaLabel;
    prefrontalLabel;
    fulcrumStatusText;
    freezeBannerText;
    pulseSprites = /* @__PURE__ */ new Map();
    floatingTexts = [];
    particles = [];
    breathWaves = [];
    // Keyboard & pointer
    cursors;
    keyA;
    keyD;
    keySpace;
    key1;
    key2;
    key3;
    keyQ;
    keyW;
    keyE;
    keyX;
    pointerDown = false;
    paused = false;
    animTime = 0;
    onResizeBound;
    constructor() {
      super({ key: "NeuralScene" });
    }
    init(data) {
      this.sim = data.sim;
      this.audio = data.audio;
      this.hud = data.hud;
      this.paused = false;
      this.pointerDown = false;
      this.pulseSprites.clear();
      this.floatingTexts = [];
      this.particles = [];
      this.breathWaves = [];
    }
    preload() {
      this.load.image("neural_bg", "assets/backgrounds/neural_bg.png");
      this.load.image("amygdala_node", "assets/sprites/amygdala_node.png");
      this.load.image("prefrontal_node", "assets/sprites/prefrontal_node.png");
      this.load.image("stress_sabertooth", "assets/sprites/stress_sabertooth.png");
      this.load.image("stress_alarm", "assets/sprites/stress_alarm.png");
      this.load.image("caffeine_spike", "assets/sprites/caffeine_spike.png");
      this.load.image("recovery_sleep", "assets/sprites/recovery_sleep.png");
      this.load.image("recovery_move", "assets/sprites/recovery_move.png");
      this.load.image("recovery_social", "assets/sprites/recovery_social.png");
    }
    create() {
      this.bgImage = this.add.image(0, 0, "neural_bg").setOrigin(0.5, 0.5).setDepth(0);
      this.circuitGfx = this.add.graphics().setDepth(2);
      this.scaleGfx = this.add.graphics().setDepth(4);
      this.fxGfx = this.add.graphics().setDepth(12);
      this.vignetteGfx = this.add.graphics().setDepth(20);
      this.amygdalaSprite = this.add.image(0, 0, "amygdala_node").setDepth(6);
      this.prefrontalSprite = this.add.image(0, 0, "prefrontal_node").setDepth(6);
      const fontFamily = '"Chakra Petch", sans-serif';
      this.amygdalaLabel = this.add.text(0, 0, "AMYGDALA\nSYMPATHETIC", {
        fontFamily,
        fontSize: "12px",
        fontStyle: "bold",
        color: "#ffb74d",
        align: "center",
        stroke: "#070f1a",
        strokeThickness: 4
      }).setOrigin(0.5, 0).setDepth(8);
      this.prefrontalLabel = this.add.text(0, 0, "PREFRONTAL\nPARASYMPATHETIC", {
        fontFamily,
        fontSize: "12px",
        fontStyle: "bold",
        color: "#5cead8",
        align: "center",
        stroke: "#070f1a",
        strokeThickness: 4
      }).setOrigin(0.5, 0).setDepth(8);
      this.fulcrumStatusText = this.add.text(0, 0, "EQUILIBRIUM", {
        fontFamily,
        fontSize: "13px",
        fontStyle: "bold",
        color: "#7ff5e6",
        stroke: "#070f1a",
        strokeThickness: 4
      }).setOrigin(0.5, 0.5).setDepth(8);
      this.freezeBannerText = this.add.text(0, 0, "BRAIN FREEZE \xB7 CONTROLS INVERTED\nHOLD [SPACE] OR BREATHE", {
        fontFamily,
        fontSize: "20px",
        fontStyle: "bold",
        color: "#ffd6dc",
        align: "center",
        stroke: "#2a0710",
        strokeThickness: 6
      }).setOrigin(0.5, 0.5).setDepth(22).setVisible(false);
      this.bindInput();
      this.applyLayout(this.scale.width, this.scale.height);
      this.onResizeBound = (gameSize) => {
        this.applyLayout(gameSize.width, gameSize.height);
      };
      this.scale.on("resize", this.onResizeBound);
      this.events.once("shutdown", () => {
        if (this.onResizeBound) {
          this.scale.off("resize", this.onResizeBound);
          this.onResizeBound = void 0;
        }
      });
      this.hud.setReady();
      this.hud.sync(this.sim);
    }
    bindInput() {
      const kb = this.input.keyboard;
      if (kb) {
        this.cursors = kb.createCursorKeys();
        this.keyA = kb.addKey(import_phaser.default.Input.Keyboard.KeyCodes.A);
        this.keyD = kb.addKey(import_phaser.default.Input.Keyboard.KeyCodes.D);
        this.keySpace = kb.addKey(import_phaser.default.Input.Keyboard.KeyCodes.SPACE);
        this.key1 = kb.addKey(import_phaser.default.Input.Keyboard.KeyCodes.ONE);
        this.key2 = kb.addKey(import_phaser.default.Input.Keyboard.KeyCodes.TWO);
        this.key3 = kb.addKey(import_phaser.default.Input.Keyboard.KeyCodes.THREE);
        this.keyQ = kb.addKey(import_phaser.default.Input.Keyboard.KeyCodes.Q);
        this.keyW = kb.addKey(import_phaser.default.Input.Keyboard.KeyCodes.W);
        this.keyE = kb.addKey(import_phaser.default.Input.Keyboard.KeyCodes.E);
        this.keyX = kb.addKey(import_phaser.default.Input.Keyboard.KeyCodes.X);
        this.key1.on("down", () => this.sim.triggerAction("sleep"));
        this.keyQ.on("down", () => this.sim.triggerAction("sleep"));
        this.key2.on("down", () => this.sim.triggerAction("move"));
        this.keyW.on("down", () => this.sim.triggerAction("move"));
        this.key3.on("down", () => this.sim.triggerAction("social"));
        this.keyE.on("down", () => this.sim.triggerAction("social"));
        this.keyX.on("down", () => this.sim.dismissNotification());
        this.keySpace.on("down", () => {
          if (this.sim.screen === "playing") {
            this.sim.breathHeld = true;
            this.sim.triggerBreathTap();
          } else if (this.sim.screen === "title" || this.sim.screen === "gameover") {
            window.game?.start();
          }
        });
        this.keySpace.on("up", () => {
          this.sim.breathHeld = false;
        });
        kb.on("keydown-ENTER", () => {
          if (this.sim.screen === "title" || this.sim.screen === "gameover") {
            window.game?.start();
          }
        });
      }
      this.input.on("pointerdown", (pointer) => {
        if (this.sim.screen !== "playing") return;
        this.pointerDown = true;
        this.sim.pointerTargetX = this.screenXToNorm(pointer.x);
      });
      this.input.on("pointermove", (pointer) => {
        if (this.sim.screen !== "playing") return;
        if (this.pointerDown || !pointer.wasTouch) {
          this.sim.pointerTargetX = this.screenXToNorm(pointer.x);
        }
      });
      this.input.on("pointerup", () => {
        this.pointerDown = false;
      });
    }
    applyLayout(width, height) {
      this.viewW = Math.max(320, width);
      this.viewH = Math.max(240, height);
      this.bgImage.setPosition(this.viewW * 0.5, this.viewH * 0.5);
      const bgScale = Math.max(this.viewW / 2048, this.viewH / 1024);
      this.bgImage.setScale(bgScale);
      const compact = this.viewH < 480;
      const marginX = Math.max(36, this.viewW * 0.11);
      this.playLeft = marginX;
      this.playRight = this.viewW - marginX;
      this.playTop = compact ? 64 : 104;
      this.playBottom = this.viewH - (compact ? 72 : 96);
      this.fulcrumX = this.viewW * 0.5;
      this.fulcrumY = this.playTop + (this.playBottom - this.playTop) * (compact ? 0.64 : 0.7);
      this.beamHalfLen = Math.min((this.playRight - this.playLeft) * 0.36, compact ? 150 : 240);
      this.spriteScale = Math.max(0.16, Math.min(0.28, this.viewH / 2800));
      this.freezeBannerText.setPosition(this.viewW * 0.5, this.playTop + (this.playBottom - this.playTop) * 0.34);
      this.freezeBannerText.setFontSize(compact ? "15px" : "20px");
    }
    normXToScreen(nx) {
      const half = (this.playRight - this.playLeft) * 0.5;
      return this.fulcrumX + nx * half;
    }
    screenXToNorm(sx) {
      const half = Math.max(1, (this.playRight - this.playLeft) * 0.5);
      return Math.max(-0.9, Math.min(0.9, (sx - this.fulcrumX) / half));
    }
    normYToScreen(ny) {
      return this.playTop + ny * (this.fulcrumY - this.playTop);
    }
    setPaused(p) {
      this.paused = p;
    }
    /** Called by window.game.sim(seconds) for deterministic stepping */
    stepSimulation(seconds) {
      const stepDt = 1 / 60;
      let remaining = Math.max(0, seconds);
      while (remaining > 0) {
        const dt = Math.min(stepDt, remaining);
        this.sim.step(dt);
        this.processSimEvents(false);
        remaining -= dt;
      }
      this.renderFrame(0.016);
      this.hud.sync(this.sim);
    }
    update(_time, deltaMs) {
      const dt = Math.min(deltaMs / 1e3, 0.05);
      if (!this.paused) {
        this.pollKeyboardAndGamepad();
        this.sim.step(dt);
        this.processSimEvents(true);
      }
      this.renderFrame(dt);
      this.hud.sync(this.sim);
    }
    pollKeyboardAndGamepad() {
      if (this.sim.screen !== "playing") return;
      let axis = 0;
      if (this.cursors?.left?.isDown || this.keyA?.isDown) axis -= 1;
      if (this.cursors?.right?.isDown || this.keyD?.isDown) axis += 1;
      const pads = navigator.getGamepads ? navigator.getGamepads() : [];
      const pad = pads?.[0];
      if (pad) {
        const stickX = pad.axes[0] ?? 0;
        if (Math.abs(stickX) > 0.18) axis = stickX;
        if (pad.buttons[0]?.pressed) {
          if (!this.sim.breathHeld) this.sim.triggerBreathTap();
          this.sim.breathHeld = true;
        }
        if (pad.buttons[2]?.pressed) this.sim.triggerAction("sleep");
        if (pad.buttons[3]?.pressed) this.sim.triggerAction("move");
        if (pad.buttons[1]?.pressed) this.sim.triggerAction("social");
      }
      if (Math.abs(axis) > 0.05) {
        this.sim.pointerTargetX = null;
      }
      this.sim.moveAxis = axis;
    }
    processSimEvents(playAudio) {
      const events = this.sim.consumeEvents();
      for (const ev of events) {
        this.handleSimEvent(ev, playAudio);
      }
      if (playAudio) {
        this.audio.setStressTension(this.sim.stress / 100, this.sim.brainFreeze);
      }
    }
    handleSimEvent(ev, playAudio) {
      const sx = ev.x !== void 0 ? this.normXToScreen(ev.x) : this.fulcrumX;
      const sy = ev.y !== void 0 ? this.normYToScreen(ev.y) : this.fulcrumY;
      const colorHex = ev.color === "crimson" ? 16726862 : ev.color === "amber" ? 16752412 : 1369033;
      const cssColor = ev.color === "crimson" ? "#ff6b78" : ev.color === "amber" ? "#ffbe55" : "#7ff5e6";
      if (ev.label) {
        this.spawnFloatingText(sx, sy - 16, ev.label, cssColor);
      }
      switch (ev.type) {
        case "deflect":
          this.spawnBurst(sx, sy, colorHex, 12);
          if (playAudio) this.audio.play("deflect", { jitter: 0.08 });
          break;
        case "stress_hit":
          this.spawnBurst(this.fulcrumX - this.beamHalfLen, this.fulcrumY, colorHex, 14);
          this.cameras.main.shake(150, 5e-3);
          if (playAudio) this.audio.play("stress_hit", { jitter: 0.06 });
          break;
        case "recovery_catch":
        case "recovery_action":
          this.spawnBurst(sx, sy, 1369033, 14);
          if (playAudio) this.audio.play("recovery", { jitter: 0.06 });
          break;
        case "caffeine_start":
          this.spawnBurst(sx, sy, 16765286, 16);
          this.cameras.main.shake(180, 6e-3);
          if (playAudio) this.audio.play("caffeine");
          break;
        case "notify_spawn":
          if (playAudio) this.audio.play("notify");
          break;
        case "notify_dismiss":
          this.spawnBurst(this.viewW - 100, 120, 1369033, 10);
          if (playAudio) this.audio.play("dismiss");
          break;
        case "brain_freeze":
          this.cameras.main.shake(280, 0.01);
          if (playAudio) this.audio.play("freeze");
          break;
        case "breath_release":
          this.breathWaves.push({
            radius: 26,
            maxRadius: Math.max(this.viewW, this.viewH) * 0.55,
            alpha: 0.9
          });
          this.spawnBurst(this.fulcrumX, this.fulcrumY, 1369033, 22);
          if (playAudio) this.audio.play("breath");
          break;
        case "win":
          this.breathWaves.push({
            radius: 30,
            maxRadius: Math.max(this.viewW, this.viewH) * 0.7,
            alpha: 0.95
          });
          if (playAudio) this.audio.play("win");
          break;
        case "loss":
          this.cameras.main.shake(320, 0.012);
          if (playAudio) this.audio.play("gameover");
          break;
      }
    }
    spawnFloatingText(x, y, label, color) {
      const t = this.add.text(x, y, label, {
        fontFamily: '"Chakra Petch", sans-serif',
        fontSize: "14px",
        fontStyle: "bold",
        color,
        stroke: "#070f1a",
        strokeThickness: 4
      }).setOrigin(0.5, 0.5).setDepth(16);
      this.floatingTexts.push({ text: t, vy: -42, life: 0, maxLife: 1.05 });
    }
    spawnBurst(x, y, color, count) {
      for (let i = 0; i < count; i++) {
        const a = Math.PI * 2 * i / count + Math.random() * 0.35;
        const spd = 70 + Math.random() * 140;
        this.particles.push({
          x,
          y,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd,
          radius: 2.5 + Math.random() * 3.5,
          color,
          life: 0,
          maxLife: 0.42 + Math.random() * 0.25
        });
      }
    }
    renderFrame(dt) {
      this.animTime += dt;
      this.drawNeuralCircuits();
      this.drawBalanceScale();
      this.syncPulseSprites();
      this.drawFocusRingAndFx(dt);
      this.drawTunnelVision();
    }
    drawNeuralCircuits() {
      const g = this.circuitGfx;
      g.clear();
      const stress01 = this.sim.stress / 100;
      const pulseSpeed = 1.2 + stress01 * 3.8;
      const laneCount = 5;
      for (let i = 0; i < laneCount; i++) {
        const nx = -0.72 + i / (laneCount - 1) * 1.44;
        const lx = this.normXToScreen(nx);
        const isLeft = nx < 0;
        const col = isLeft ? 16752412 : 1369033;
        g.lineStyle(1.2, col, 0.1 + (isLeft ? stress01 * 0.12 : 0.04));
        g.beginPath();
        g.moveTo(lx, this.playTop);
        g.lineTo(lx, this.fulcrumY - 22);
        g.strokePath();
        const t = (this.animTime * 0.28 * (isLeft ? pulseSpeed : 1) + i * 0.23) % 1;
        const dy = this.playTop + t * (this.fulcrumY - this.playTop - 24);
        g.fillStyle(col, 0.42);
        g.fillCircle(lx, dy, 2.5);
      }
      const railY = this.normYToScreen(this.sim.playerY);
      const railCol = this.sim.brainFreeze ? 16726862 : 1369033;
      g.lineStyle(2, railCol, 0.24);
      g.beginPath();
      g.moveTo(this.normXToScreen(-0.88), railY);
      g.lineTo(this.normXToScreen(0.88), railY);
      g.strokePath();
    }
    drawBalanceScale() {
      const g = this.scaleGfx;
      g.clear();
      const cx = this.fulcrumX;
      const cy = this.fulcrumY;
      const angle = this.sim.beamAngle;
      const half = this.beamHalfLen;
      const stress01 = this.sim.stress / 100;
      const calm01 = this.sim.calm / 100;
      const inTealZone = !this.sim.brainFreeze && this.sim.stress <= 52 && this.sim.calm >= 42;
      const arcR = half * 0.62;
      g.lineStyle(4, 1979468, 0.55);
      g.beginPath();
      g.arc(cx, cy, arcR, import_phaser.default.Math.DegToRad(200), import_phaser.default.Math.DegToRad(340), false);
      g.strokePath();
      g.lineStyle(4, 16734774, 0.45 + stress01 * 0.45);
      g.beginPath();
      g.arc(cx, cy, arcR, import_phaser.default.Math.DegToRad(200), import_phaser.default.Math.DegToRad(252), false);
      g.strokePath();
      g.lineStyle(5, 1369033, inTealZone ? 0.9 : 0.4);
      g.beginPath();
      g.arc(cx, cy, arcR, import_phaser.default.Math.DegToRad(256), import_phaser.default.Math.DegToRad(316), false);
      g.strokePath();
      g.fillStyle(858924, 0.92);
      g.lineStyle(2, inTealZone ? 1369033 : 16752412, 0.75);
      g.beginPath();
      g.moveTo(cx - 26, cy + 44);
      g.lineTo(cx, cy + 4);
      g.lineTo(cx + 26, cy + 44);
      g.closePath();
      g.fillPath();
      g.strokePath();
      const cosA = Math.cos(angle);
      const sinA = Math.sin(angle);
      const leftX = cx - cosA * half;
      const leftY = cy - sinA * half;
      const rightX = cx + cosA * half;
      const rightY = cy + sinA * half;
      const beamColor = this.sim.brainFreeze ? 16726862 : stress01 > 0.65 ? 16747563 : 1369033;
      g.lineStyle(12, beamColor, 0.18);
      g.beginPath();
      g.moveTo(leftX, leftY);
      g.lineTo(rightX, rightY);
      g.strokePath();
      g.lineStyle(5, beamColor, 0.92);
      g.beginPath();
      g.moveTo(leftX, leftY);
      g.lineTo(rightX, rightY);
      g.strokePath();
      g.fillStyle(726566, 1);
      g.lineStyle(3, beamColor, 0.95);
      g.fillCircle(cx, cy, 16);
      g.strokeCircle(cx, cy, 16);
      g.fillStyle(beamColor, 0.9);
      g.fillCircle(cx, cy, 6);
      const amygPulse = 1 + Math.sin(this.animTime * (4 + stress01 * 14)) * (0.04 + stress01 * 0.08);
      const amygScale = this.spriteScale * (0.95 + stress01 * 0.35) * amygPulse;
      const panR = Math.max(30, this.spriteScale * 175);
      g.fillStyle(2626068, 0.75);
      g.lineStyle(2.5, stress01 > 0.7 ? 16726862 : 16752412, 0.88);
      g.fillCircle(leftX, leftY, panR * (0.95 + stress01 * 0.16));
      g.strokeCircle(leftX, leftY, panR * (0.95 + stress01 * 0.16));
      if (this.sim.chronicLoad > 4) {
        const rot = this.animTime * 2.5;
        g.lineStyle(2.5, 16726862, Math.min(0.9, this.sim.chronicLoad / 25));
        g.beginPath();
        g.arc(leftX, leftY, panR * 1.24, rot, rot + Math.PI * 1.35);
        g.strokePath();
      }
      this.amygdalaSprite.setPosition(leftX, leftY).setScale(amygScale);
      this.amygdalaLabel.setPosition(leftX, leftY + panR + 8);
      const preScaleFactor = Math.max(0.56, 1.14 - stress01 * 0.52 + calm01 * 0.16);
      const prePulse = 1 + Math.sin(this.animTime * 2.6) * 0.035;
      const preScale = this.spriteScale * preScaleFactor * prePulse;
      g.fillStyle(795696, 0.78);
      g.lineStyle(2.5, 1369033, 0.45 + calm01 * 0.5);
      g.fillCircle(rightX, rightY, panR * Math.max(0.75, preScaleFactor * 0.92));
      g.strokeCircle(rightX, rightY, panR * Math.max(0.75, preScaleFactor * 0.92));
      this.prefrontalSprite.setPosition(rightX, rightY).setScale(preScale);
      this.prefrontalLabel.setPosition(rightX, rightY + panR + 8);
      this.fulcrumStatusText.setPosition(cx, cy + 56);
      if (this.sim.brainFreeze) {
        this.fulcrumStatusText.setText("OVERLOAD").setColor("#ff6b78");
      } else if (inTealZone) {
        this.fulcrumStatusText.setText("TEAL EQUILIBRIUM").setColor("#14e3c9");
      } else if (this.sim.stress > 65) {
        this.fulcrumStatusText.setText("SYMPATHETIC SPIKE").setColor("#ff9f1c");
      } else {
        this.fulcrumStatusText.setText("STABILIZING").setColor("#93b0c4");
      }
    }
    syncPulseSprites() {
      const activeIds = /* @__PURE__ */ new Set();
      for (const p of this.sim.pulses) {
        activeIds.add(p.id);
        let sprite = this.pulseSprites.get(p.id);
        if (!sprite) {
          sprite = this.add.image(0, 0, SPRITE_KEYS[p.kind]).setDepth(9);
          this.pulseSprites.set(p.id, sprite);
        }
        const sx = this.normXToScreen(p.x);
        const sy = this.normYToScreen(p.y);
        const pulseBob = 1 + Math.sin(p.age * 7 + p.phaseOffset) * 0.06;
        sprite.setPosition(sx, sy);
        sprite.setScale(this.spriteScale * 0.82 * pulseBob);
        if (p.kind === "alarm") {
          sprite.setRotation(Math.sin(p.age * 6) * 0.22);
        } else {
          sprite.setRotation(0);
        }
      }
      for (const [id, sprite] of this.pulseSprites.entries()) {
        if (!activeIds.has(id)) {
          sprite.destroy();
          this.pulseSprites.delete(id);
        }
      }
    }
    drawFocusRingAndFx(dt) {
      const g = this.fxGfx;
      g.clear();
      const px = this.normXToScreen(this.sim.playerX);
      const py = this.normYToScreen(this.sim.playerY);
      const ringW = Math.max(54, (this.playRight - this.playLeft) * 0.145);
      const ringH = 22;
      const isFrozen = this.sim.brainFreeze;
      const col = isFrozen ? 16726862 : this.sim.caffeineTimer > 0 ? 16765286 : 1369033;
      g.fillStyle(col, 0.16);
      g.fillRoundedRect(px - ringW * 0.5, py - ringH * 0.5, ringW, ringH, 11);
      g.lineStyle(3, col, 0.95);
      g.strokeRoundedRect(px - ringW * 0.5, py - ringH * 0.5, ringW, ringH, 11);
      g.fillStyle(15267064, 0.9);
      g.fillCircle(px, py, 4.5);
      if (isFrozen) {
        const jitter = Math.sin(this.animTime * 28) * 3;
        g.lineStyle(2.5, 16766684, 0.85);
        g.strokeCircle(px + jitter, py, ringW * 0.34);
      }
      for (let i = this.breathWaves.length - 1; i >= 0; i--) {
        const w = this.breathWaves[i];
        w.radius += dt * 480;
        w.alpha = Math.max(0, 1 - w.radius / w.maxRadius);
        g.lineStyle(6 * w.alpha, 1369033, w.alpha * 0.75);
        g.strokeCircle(this.fulcrumX, this.fulcrumY, w.radius);
        if (w.radius >= w.maxRadius) {
          this.breathWaves.splice(i, 1);
        }
      }
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const pt = this.particles[i];
        pt.life += dt;
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.vx *= 0.94;
        pt.vy *= 0.94;
        const a = Math.max(0, 1 - pt.life / pt.maxLife);
        g.fillStyle(pt.color, a);
        g.fillCircle(pt.x, pt.y, pt.radius * a);
        if (pt.life >= pt.maxLife) {
          this.particles.splice(i, 1);
        }
      }
      for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
        const ft = this.floatingTexts[i];
        ft.life += dt;
        ft.text.y += ft.vy * dt;
        ft.text.setAlpha(Math.max(0, 1 - ft.life / ft.maxLife));
        if (ft.life >= ft.maxLife) {
          ft.text.destroy();
          this.floatingTexts.splice(i, 1);
        }
      }
    }
    drawTunnelVision() {
      const g = this.vignetteGfx;
      g.clear();
      const tv = this.sim.tunnelVision;
      this.freezeBannerText.setVisible(this.sim.screen === "playing" && this.sim.brainFreeze);
      if (this.sim.brainFreeze) {
        const s = 1 + Math.sin(this.animTime * 8) * 0.04;
        this.freezeBannerText.setScale(s);
      }
      if (tv <= 0.02 || this.sim.screen !== "playing") return;
      const w = this.viewW;
      const h = this.viewH;
      const pulse = 0.85 + Math.sin(this.animTime * (5 + tv * 8)) * 0.15;
      const borderDepth = Math.min(w, h) * (0.12 + tv * 0.24);
      const steps = 6;
      for (let i = 0; i < steps; i++) {
        const frac = (i + 1) / steps;
        const alpha = tv * 0.16 * frac * pulse;
        const inset = borderDepth * (1 - frac * 0.85);
        const tint = this.sim.brainFreeze ? 2754064 : 1707016;
        g.fillStyle(tint, alpha);
        g.fillRect(0, 0, w, inset);
        g.fillRect(0, h - inset, w, inset);
        g.fillRect(0, inset, inset * 1.15, h - inset * 2);
        g.fillRect(w - inset * 1.15, inset, inset * 1.15, h - inset * 2);
      }
      const edgeColor = this.sim.brainFreeze ? 16726862 : 16752412;
      g.lineStyle(4, edgeColor, tv * 0.65 * pulse);
      g.strokeRect(4, 4, w - 8, h - 8);
    }
  };

  // src/main.ts
  async function bootstrap() {
    if (document.fonts?.ready) {
      try {
        await document.fonts.ready;
      } catch {
      }
    }
    const sim = new NeuralSimulation();
    sim.reset(false);
    const audio = new NeuralAudio();
    let sceneRef = null;
    const startGame = () => {
      audio.unlockAndStart();
      sim.reset(true);
      hud.sync(sim);
    };
    const hud = new HudController({
      onStart: startGame,
      onRestart: startGame,
      onTriggerAction: (action) => {
        audio.unlockAndStart();
        sim.triggerAction(action);
      },
      onBreathDown: () => {
        audio.unlockAndStart();
        sim.breathHeld = true;
        sim.triggerBreathTap();
      },
      onBreathUp: () => {
        sim.breathHeld = false;
      },
      onDismissNotif: (id) => {
        audio.unlockAndStart();
        sim.dismissNotification(id);
      },
      onToggleMute: () => {
        audio.unlockAndStart();
        return audio.toggleMute();
      }
    });
    hud.setMuteIcon(audio.isMuted());
    const neuralScene = new NeuralScene();
    sceneRef = neuralScene;
    const container = document.getElementById("game-container");
    const game = new import_phaser2.default.Game({
      type: import_phaser2.default.AUTO,
      parent: container,
      width: window.innerWidth,
      height: window.innerHeight,
      backgroundColor: "#09111d",
      render: {
        antialias: true,
        mipmapFilter: "LINEAR_MIPMAP_LINEAR"
      },
      scale: {
        mode: import_phaser2.default.Scale.RESIZE,
        autoCenter: import_phaser2.default.Scale.NO_CENTER
      },
      scene: []
    });
    game.scene.add("NeuralScene", neuralScene, true, { sim, audio, hud });
    game.canvas?.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
    });
    const handle = {
      get state() {
        return sim.getSnapshot();
      },
      sim(seconds) {
        sceneRef?.stepSimulation(seconds);
      },
      pause() {
        sceneRef?.setPaused(true);
      },
      resume() {
        sceneRef?.setPaused(false);
      },
      start() {
        startGame();
      },
      restart() {
        startGame();
      },
      triggerAction(action) {
        return sim.triggerAction(action);
      },
      dismissNotification(id) {
        return sim.dismissNotification(id);
      },
      setBreathHeld(held) {
        sim.breathHeld = held;
        if (held) sim.triggerBreathTap();
      }
    };
    window.game = handle;
  }
  bootstrap();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLW1Wb1I5cy9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uL3NyYy9tYWluLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0udHMiLCAiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpby50cyIsICIuLi9zcmMvYXVkaW8udHMiLCAiLi4vc3JjL3NpbXVsYXRpb24udHMiLCAiLi4vc3JjL2h1ZC50cyIsICIuLi9zcmMvc2NlbmVzL05ldXJhbFNjZW5lLnRzIl0sCiAgInNvdXJjZXNDb250ZW50IjogWyJtb2R1bGUuZXhwb3J0cyA9IGdsb2JhbFRoaXMuUGhhc2VyO1xuIiwgImltcG9ydCBQaGFzZXIgZnJvbSAncGhhc2VyJztcbmltcG9ydCB7IE5ldXJhbEF1ZGlvIH0gZnJvbSAnLi9hdWRpbyc7XG5pbXBvcnQgeyBIdWRDb250cm9sbGVyIH0gZnJvbSAnLi9odWQnO1xuaW1wb3J0IHsgTmV1cmFsU2NlbmUgfSBmcm9tICcuL3NjZW5lcy9OZXVyYWxTY2VuZSc7XG5pbXBvcnQgeyBOZXVyYWxTaW11bGF0aW9uIH0gZnJvbSAnLi9zaW11bGF0aW9uJztcbmltcG9ydCB0eXBlIHsgR2FtZUhhbmRsZSwgUmVjb3ZlcnlBY3Rpb25JZCB9IGZyb20gJy4vdHlwZXMnO1xuXG5hc3luYyBmdW5jdGlvbiBib290c3RyYXAoKTogUHJvbWlzZTx2b2lkPiB7XG4gIGlmIChkb2N1bWVudC5mb250cz8ucmVhZHkpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgZG9jdW1lbnQuZm9udHMucmVhZHk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBQcm9jZWVkIGV2ZW4gaWYgZm9udCByZWFkaW5lc3MgcmVqZWN0c1xuICAgIH1cbiAgfVxuXG4gIGNvbnN0IHNpbSA9IG5ldyBOZXVyYWxTaW11bGF0aW9uKCk7XG4gIHNpbS5yZXNldChmYWxzZSk7XG5cbiAgY29uc3QgYXVkaW8gPSBuZXcgTmV1cmFsQXVkaW8oKTtcbiAgbGV0IHNjZW5lUmVmOiBOZXVyYWxTY2VuZSB8IG51bGwgPSBudWxsO1xuXG4gIGNvbnN0IHN0YXJ0R2FtZSA9ICgpID0+IHtcbiAgICBhdWRpby51bmxvY2tBbmRTdGFydCgpO1xuICAgIHNpbS5yZXNldCh0cnVlKTtcbiAgICBodWQuc3luYyhzaW0pO1xuICB9O1xuXG4gIGNvbnN0IGh1ZCA9IG5ldyBIdWRDb250cm9sbGVyKHtcbiAgICBvblN0YXJ0OiBzdGFydEdhbWUsXG4gICAgb25SZXN0YXJ0OiBzdGFydEdhbWUsXG4gICAgb25UcmlnZ2VyQWN0aW9uOiAoYWN0aW9uOiBSZWNvdmVyeUFjdGlvbklkKSA9PiB7XG4gICAgICBhdWRpby51bmxvY2tBbmRTdGFydCgpO1xuICAgICAgc2ltLnRyaWdnZXJBY3Rpb24oYWN0aW9uKTtcbiAgICB9LFxuICAgIG9uQnJlYXRoRG93bjogKCkgPT4ge1xuICAgICAgYXVkaW8udW5sb2NrQW5kU3RhcnQoKTtcbiAgICAgIHNpbS5icmVhdGhIZWxkID0gdHJ1ZTtcbiAgICAgIHNpbS50cmlnZ2VyQnJlYXRoVGFwKCk7XG4gICAgfSxcbiAgICBvbkJyZWF0aFVwOiAoKSA9PiB7XG4gICAgICBzaW0uYnJlYXRoSGVsZCA9IGZhbHNlO1xuICAgIH0sXG4gICAgb25EaXNtaXNzTm90aWY6IChpZDogbnVtYmVyKSA9PiB7XG4gICAgICBhdWRpby51bmxvY2tBbmRTdGFydCgpO1xuICAgICAgc2ltLmRpc21pc3NOb3RpZmljYXRpb24oaWQpO1xuICAgIH0sXG4gICAgb25Ub2dnbGVNdXRlOiAoKSA9PiB7XG4gICAgICBhdWRpby51bmxvY2tBbmRTdGFydCgpO1xuICAgICAgcmV0dXJuIGF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgICB9LFxuICB9KTtcblxuICBodWQuc2V0TXV0ZUljb24oYXVkaW8uaXNNdXRlZCgpKTtcblxuICBjb25zdCBuZXVyYWxTY2VuZSA9IG5ldyBOZXVyYWxTY2VuZSgpO1xuICBzY2VuZVJlZiA9IG5ldXJhbFNjZW5lO1xuXG4gIGNvbnN0IGNvbnRhaW5lciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdnYW1lLWNvbnRhaW5lcicpITtcbiAgY29uc3QgZ2FtZSA9IG5ldyBQaGFzZXIuR2FtZSh7XG4gICAgdHlwZTogUGhhc2VyLkFVVE8sXG4gICAgcGFyZW50OiBjb250YWluZXIsXG4gICAgd2lkdGg6IHdpbmRvdy5pbm5lcldpZHRoLFxuICAgIGhlaWdodDogd2luZG93LmlubmVySGVpZ2h0LFxuICAgIGJhY2tncm91bmRDb2xvcjogJyMwOTExMWQnLFxuICAgIHJlbmRlcjoge1xuICAgICAgYW50aWFsaWFzOiB0cnVlLFxuICAgICAgbWlwbWFwRmlsdGVyOiAnTElORUFSX01JUE1BUF9MSU5FQVInLFxuICAgIH0sXG4gICAgc2NhbGU6IHtcbiAgICAgIG1vZGU6IFBoYXNlci5TY2FsZS5SRVNJWkUsXG4gICAgICBhdXRvQ2VudGVyOiBQaGFzZXIuU2NhbGUuTk9fQ0VOVEVSLFxuICAgIH0sXG4gICAgc2NlbmU6IFtdLFxuICB9KTtcblxuICBnYW1lLnNjZW5lLmFkZCgnTmV1cmFsU2NlbmUnLCBuZXVyYWxTY2VuZSwgdHJ1ZSwgeyBzaW0sIGF1ZGlvLCBodWQgfSk7XG5cbiAgLy8gSGFuZGxlIFdlYkdMIGNvbnRleHQgbG9zcyBncmFjZWZ1bGx5XG4gIGdhbWUuY2FudmFzPy5hZGRFdmVudExpc3RlbmVyKCd3ZWJnbGNvbnRleHRsb3N0JywgKGUpID0+IHtcbiAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gIH0pO1xuXG4gIC8vIEV4cG9zZSBkZXRlcm1pbmlzdGljIHdpbmRvdy5nYW1lIGhhbmRsZSBmb3IgcGxheXRlc3RpbmcgJiBkZWJ1Z2dpbmdcbiAgY29uc3QgaGFuZGxlOiBHYW1lSGFuZGxlID0ge1xuICAgIGdldCBzdGF0ZSgpIHtcbiAgICAgIHJldHVybiBzaW0uZ2V0U25hcHNob3QoKTtcbiAgICB9LFxuICAgIHNpbShzZWNvbmRzOiBudW1iZXIpIHtcbiAgICAgIHNjZW5lUmVmPy5zdGVwU2ltdWxhdGlvbihzZWNvbmRzKTtcbiAgICB9LFxuICAgIHBhdXNlKCkge1xuICAgICAgc2NlbmVSZWY/LnNldFBhdXNlZCh0cnVlKTtcbiAgICB9LFxuICAgIHJlc3VtZSgpIHtcbiAgICAgIHNjZW5lUmVmPy5zZXRQYXVzZWQoZmFsc2UpO1xuICAgIH0sXG4gICAgc3RhcnQoKSB7XG4gICAgICBzdGFydEdhbWUoKTtcbiAgICB9LFxuICAgIHJlc3RhcnQoKSB7XG4gICAgICBzdGFydEdhbWUoKTtcbiAgICB9LFxuICAgIHRyaWdnZXJBY3Rpb24oYWN0aW9uOiBSZWNvdmVyeUFjdGlvbklkKSB7XG4gICAgICByZXR1cm4gc2ltLnRyaWdnZXJBY3Rpb24oYWN0aW9uKTtcbiAgICB9LFxuICAgIGRpc21pc3NOb3RpZmljYXRpb24oaWQ/OiBudW1iZXIpIHtcbiAgICAgIHJldHVybiBzaW0uZGlzbWlzc05vdGlmaWNhdGlvbihpZCk7XG4gICAgfSxcbiAgICBzZXRCcmVhdGhIZWxkKGhlbGQ6IGJvb2xlYW4pIHtcbiAgICAgIHNpbS5icmVhdGhIZWxkID0gaGVsZDtcbiAgICAgIGlmIChoZWxkKSBzaW0udHJpZ2dlckJyZWF0aFRhcCgpO1xuICAgIH0sXG4gIH07XG5cbiAgd2luZG93LmdhbWUgPSBoYW5kbGU7XG59XG5cbmJvb3RzdHJhcCgpO1xuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBQbGF0Zm9ybSBzdG9yYWdlLCBhdXRvLXNhdmUsIGFuZCB0b3VjaC1nYW1lcGFkIGhlbHBlcnMgZm9yXG4gKiBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBXcmFwcyBgd2luZG93LnBpbGxvd2ZvcnQ/LnN0b3JhZ2VgICh3aXRoIGEgc2FmZSBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjayBmb3JcbiAqIGxvY2FsIHBsYXl0ZXN0cyBhbmQgc3RhbmRhbG9uZSBwcmV2aWV3cykgYW5kIGB3aW5kb3cucGlsbG93Zm9ydD8uZ2FtZXBhZGBcbiAqIHNvIGdhbWVzIGRvIG5vdCBuZWVkIHRvIHJlLWltcGxlbWVudCBwZXJzaXN0ZW5jZSBwbHVtYmluZyBvciByZWFkIFNESyBgLmQudHNgXG4gKiBmaWxlcyBvbiBldmVyeSBidWlsZC5cbiAqL1xuXG4vKiogQSB0b3VjaC1nYW1lcGFkIGJ1dHRvbiBzcGVjIG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgdHlwZSBHYW1lcGFkQnV0dG9uID0gdHJ1ZSB8IHN0cmluZyB8IHtsYWJlbDogc3RyaW5nOyBrZXk6IHN0cmluZ307XG5cbi8qKiBUb3VjaC1nYW1lcGFkIGNvbnRyb2wgbGF5b3V0IG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEdhbWVwYWRDb250cm9scyB7XG4gIGRwYWQ/OiB0cnVlIHwgJ2Fycm93cycgfCAnd2FzZCc7XG4gIGE/OiBHYW1lcGFkQnV0dG9uO1xuICBiPzogR2FtZXBhZEJ1dHRvbjtcbiAgeD86IEdhbWVwYWRCdXR0b247XG4gIHk/OiBHYW1lcGFkQnV0dG9uO1xuICBsb29rPzogKGR4OiBudW1iZXIsIGR5OiBudW1iZXIpID0+IHZvaWQ7XG4gIHpvb20/OiB0cnVlO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcmVnaXN0ZXJBdXRvU2F2ZSgpLCBtYXRjaGluZyBgcGlsbG93Zm9ydC9zdG9yYWdlLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdXRvU2F2ZU9wdGlvbnMge1xuICAvKiogUGVyaW9kaWMgc2F2ZSBpbnRlcnZhbCBpbiBtcyAoZGVmYXVsdCAxMDAwMCwgbWluIDEwMDA7IDAgZGlzYWJsZXMpLiAqL1xuICBpbnRlcnZhbE1zPzogbnVtYmVyO1xuICAvKiogV2hlbiBzZXQsIHBlcnNpc3RzIHRoZSBjYWxsYmFjaydzIHJldHVybiB2YWx1ZSB1bmRlciB0aGlzIHNpbmdsZSBrZXkuICovXG4gIGtleT86IHN0cmluZztcbn1cblxuLyoqIENhbGxiYWNrIHBhc3NlZCB0byByZWdpc3RlckF1dG9TYXZlKCkuICovXG5leHBvcnQgdHlwZSBBdXRvU2F2ZUNhbGxiYWNrID0gKFxuICByZWFzb246IHN0cmluZyxcbikgPT5cbiAgfCBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPlxuICB8IHVua25vd25cbiAgfCB2b2lkXG4gIHwgUHJvbWlzZTxSZWNvcmQ8c3RyaW5nLCB1bmtub3duPiB8IHVua25vd24gfCB2b2lkPjtcblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRTdG9yYWdlIHtcbiAgZ2V0PFQgPSB1bmtub3duPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlPzogVCk6IFByb21pc2U8VCB8IG51bGw+O1xuICBzZXQ8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPjtcbiAgZGVsZXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPjtcbiAgb25BdXRvU2F2ZShjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjaywgb3B0aW9ucz86IEF1dG9TYXZlT3B0aW9ucyk6ICgpID0+IHZvaWQ7XG59XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0R2xvYmFsIHtcbiAgc3RvcmFnZT86IFBpbGxvd2ZvcnRTdG9yYWdlO1xuICBnYW1lcGFkPzoge1xuICAgIHNldENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZDtcbiAgfTtcbn1cblxuLyoqXG4gKiBNYXggdGltZSAobXMpIHRvIHdhaXQgZm9yIHRoZSBwYXJlbnQtZnJhbWUgc3RvcmFnZSBicmlkZ2UgYmVmb3JlIGZhbGxpbmcgYmFja1xuICogdG8gYGxvY2FsU3RvcmFnZWAuIFByZXZlbnRzIDE1cyBmcmVlemVzIHdoZW4gYSBnYW1lIGlzIGVtYmVkZGVkIGluIGFuIGlmcmFtZVxuICogd2l0aG91dCBQaWxsb3dmb3J0J3Mgc3RvcmFnZSBob3N0IChlLmcuIFppcGxpbmUgU3hTIG9yIENyb3dkUGl4KS5cbiAqL1xuY29uc3QgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMgPSAyMDAwO1xuXG4vKiogU3RvcmFnZSBpbnN0YW5jZXMgdGhhdCB0aW1lZCBvdXQgd2l0aCBubyBob3N0IHJlc3BvbmRlciAoY2lyY3VpdCBicmVha2VyKS4gKi9cbmNvbnN0IHRpbWVkT3V0U3RvcmFnZXMgPSBuZXcgV2Vha1NldDxQaWxsb3dmb3J0U3RvcmFnZT4oKTtcblxuZnVuY3Rpb24gZ2V0UGlsbG93Zm9ydCgpOiBQaWxsb3dmb3J0R2xvYmFsIHwgdW5kZWZpbmVkIHtcbiAgcmV0dXJuIChnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH0pLnBpbGxvd2ZvcnQ7XG59XG5cbmZ1bmN0aW9uIGNhbGxIb3N0U3RvcmFnZTxUPihcbiAgc3RvcmFnZTogUGlsbG93Zm9ydFN0b3JhZ2UsXG4gIGZuOiAoKSA9PiBQcm9taXNlPFQ+LFxuKTogUHJvbWlzZTxUPiB7XG4gIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBQcm9taXNlLnJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gIH1cbiAgcmV0dXJuIG5ldyBQcm9taXNlPFQ+KChyZXNvbHZlLCByZWplY3QpID0+IHtcbiAgICBsZXQgc2V0dGxlZCA9IGZhbHNlO1xuICAgIGNvbnN0IHRpbWVyID0gc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICBpZiAoc2V0dGxlZCkgcmV0dXJuO1xuICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICB0aW1lZE91dFN0b3JhZ2VzLmFkZChzdG9yYWdlKTtcbiAgICAgIGNvbnNvbGUud2FybihcbiAgICAgICAgJ1t3ZWIta2l0XSBob3N0IHN0b3JhZ2UgdGltZWQgb3V0OyBmYWxsaW5nIGJhY2sgdG8gbG9jYWxTdG9yYWdlIGZvciB0aGlzIHNlc3Npb24uJyxcbiAgICAgICk7XG4gICAgICByZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICAgIH0sIEhPU1RfU1RPUkFHRV9USU1FT1VUX01TKTtcblxuICAgIFByb21pc2UucmVzb2x2ZSgpXG4gICAgICAudGhlbihmbilcbiAgICAgIC50aGVuKFxuICAgICAgICAodmFsdWUpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZXNvbHZlKHZhbHVlKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICAgIChlcnIpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZWplY3QoZXJyKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICApO1xuICB9KTtcbn1cblxuZnVuY3Rpb24gcmVhZExvY2FsU3RvcmFnZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogVCB7XG4gIHRyeSB7XG4gICAgY29uc3QgcmF3ID0gZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LmdldEl0ZW0oa2V5KTtcbiAgICBpZiAocmF3ID09PSBudWxsIHx8IHJhdyA9PT0gdW5kZWZpbmVkKSByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICAgIHJldHVybiBKU09OLnBhcnNlKHJhdykgYXMgVDtcbiAgfSBjYXRjaCB7XG4gICAgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgfVxufVxuXG5mdW5jdGlvbiB3cml0ZUxvY2FsU3RvcmFnZShrZXk6IHN0cmluZywgdmFsdWU6IHVua25vd24pOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICBpZiAodmFsdWUgPT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgY29uc3Qgc2VyaWFsaXplZCA9IEpTT04uc3RyaW5naWZ5KHZhbHVlKTtcbiAgICBpZiAoc2VyaWFsaXplZCAhPT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uc2V0SXRlbShrZXksIHNlcmlhbGl6ZWQpO1xuICAgIH1cbiAgfSBjYXRjaCB7XG4gICAgLy8gT3BhcXVlIGJsb2I6IGlmcmFtZXMgYW5kIHF1b3RhIGVycm9ycyB0aHJvdzsgaWdub3JlIHNhZmVseS5cbiAgfVxufVxuXG4vKipcbiAqIFJlYWRzIHBlcnNpc3RlZCBKU09OIGZvciBga2V5YCwgZmFsbGluZyBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgIGFuZCB0aGVuXG4gKiBgZGVmYXVsdFZhbHVlYCB3aGVuIG1pc3Npbmcgb3IgdW5yZWFkYWJsZS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGxvYWRTdGF0ZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5nZXQpIHtcbiAgICB0cnkge1xuICAgICAgY29uc3QgdmFsdWUgPSBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT5cbiAgICAgICAgc3RvcmFnZS5nZXQ8VD4oa2V5LCBkZWZhdWx0VmFsdWUpLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB2YWx1ZSA9PT0gbnVsbCB8fCB2YWx1ZSA9PT0gdW5kZWZpbmVkID8gZGVmYXVsdFZhbHVlIDogdmFsdWU7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICByZXR1cm4gcmVhZExvY2FsU3RvcmFnZShrZXksIGRlZmF1bHRWYWx1ZSk7XG59XG5cbi8qKlxuICogUGVyc2lzdHMgSlNPTi1zZXJpYWxpemFibGUgYHZhbHVlYCB1bmRlciBga2V5YCB2aWEgcGxhdGZvcm0gc3RvcmFnZSwgZmFsbGluZ1xuICogYmFjayB0byBgbG9jYWxTdG9yYWdlYC4gTmV2ZXIgdGhyb3dzIG9uIHN0b3JhZ2UgdW5hdmFpbGFiaWxpdHkuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBzYXZlU3RhdGU8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5zZXQpIHtcbiAgICB0cnkge1xuICAgICAgcmV0dXJuIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLnNldChrZXksIHZhbHVlKSk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB3cml0ZUxvY2FsU3RvcmFnZShrZXksIHZhbHVlKTtcbiAgcmV0dXJuIHZhbHVlO1xufVxuXG4vKiogRGVsZXRlcyBga2V5YCBmcm9tIHBsYXRmb3JtIHN0b3JhZ2UgKG9yIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrKS4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBkZWxldGVTdGF0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZGVsZXRlKSB7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLmRlbGV0ZShrZXkpKTtcbiAgICAgIHJldHVybjtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHRyeSB7XG4gICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGluIG9wYXF1ZSBpZnJhbWVzLlxuICB9XG59XG5cbmZ1bmN0aW9uIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IHZvaWQge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgd3JpdGVMb2NhbFN0b3JhZ2Uob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGZvciAoY29uc3QgW2ssIHZdIG9mIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pKSB7XG4gICAgICBpZiAodiAhPT0gdW5kZWZpbmVkKSB3cml0ZUxvY2FsU3RvcmFnZShrLCB2KTtcbiAgICB9XG4gIH1cbn1cblxuYXN5bmMgZnVuY3Rpb24gcGVyc2lzdEF1dG9TYXZlUmVzdWx0KFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiBQcm9taXNlPHZvaWQ+IHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIGF3YWl0IHNhdmVTdGF0ZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KVxuICAgICAgICAuZmlsdGVyKChbLCB2XSkgPT4gdiAhPT0gdW5kZWZpbmVkKVxuICAgICAgICAubWFwKChbaywgdl0pID0+IHNhdmVTdGF0ZShrLCB2KSksXG4gICAgKTtcbiAgfVxufVxuXG4vKipcbiAqIFJlZ2lzdGVycyBhbiBhdXRvLXNhdmUgY2FsbGJhY2sgdXNpbmcgYHBpbGxvd2ZvcnQuc3RvcmFnZS5vbkF1dG9TYXZlYCB3aGVuXG4gKiBhdmFpbGFibGUsIG9yIGZhbGxzIGJhY2sgdG8gYHZpc2liaWxpdHljaGFuZ2VgLCBgcGFnZWhpZGVgLCBhbmQgYSBwZXJpb2RpY1xuICogdGltZXIgd3JpdGluZyB0aHJvdWdoIGBzYXZlU3RhdGVgLiBSZXR1cm5zIGB1bnN1YnNjcmliZSgpYC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHJlZ2lzdGVyQXV0b1NhdmUoXG4gIGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMgPSB7fSxcbik6ICgpID0+IHZvaWQge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8ub25BdXRvU2F2ZSAmJiAhdGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gc3RvcmFnZS5vbkF1dG9TYXZlKGFzeW5jIChyZWFzb24pID0+IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICAgICAgcmV0dXJuIHVuZGVmaW5lZDtcbiAgICAgIH1cbiAgICAgIC8vIE1pcnJvciB0byBsb2NhbFN0b3JhZ2UgKGNhdWdodCBuby1vcCBpbiByZWFsIFBpbGxvd2ZvcnQgZ2FtZSBpZnJhbWVzKVxuICAgICAgLy8gc28gaG9zdGxlc3MgaWZyYW1lcyBzdGlsbCBwZXJzaXN0IGlmIG5vIGVhcmxpZXIgcmVhZCB0aW1lZCBvdXQsIHdoaWxlXG4gICAgICAvLyByZXR1cm5pbmcgYGRhdGFgIHByZXNlcnZlcyBzdG9yYWdlLmpzJ3Mgc2V0QmF0Y2ggKyBmbHVzaEltbWVkaWF0ZS5cbiAgICAgIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoZGF0YSwgb3B0aW9ucyk7XG4gICAgICByZXR1cm4gZGF0YTtcbiAgICB9LCBvcHRpb25zKTtcbiAgfVxuXG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBjb25zdCBydW4gPSBhc3luYyAocmVhc29uOiBzdHJpbmcpID0+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICB0cnkge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgfSBjYXRjaCAoZXJyb3IpIHtcbiAgICAgIGNvbnNvbGUuZXJyb3IoJ1t3ZWIta2l0XSBhdXRvLXNhdmU6JywgZXJyb3IpO1xuICAgIH1cbiAgfTtcblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3QgbGlzdGVuZXJPcHRzID0ge3NpZ25hbDogYWJvcnQuc2lnbmFsfTtcbiAgY29uc3QgZG9jID0gKGdsb2JhbFRoaXMgYXMge2RvY3VtZW50PzogRG9jdW1lbnR9KS5kb2N1bWVudDtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgZG9jPy5hZGRFdmVudExpc3RlbmVyKFxuICAgICd2aXNpYmlsaXR5Y2hhbmdlJyxcbiAgICAoKSA9PiB7XG4gICAgICBpZiAoZG9jPy52aXNpYmlsaXR5U3RhdGUgPT09ICdoaWRkZW4nKSB2b2lkIHJ1bigndmlzaWJpbGl0eWNoYW5nZScpO1xuICAgIH0sXG4gICAgbGlzdGVuZXJPcHRzLFxuICApO1xuICB3aW4/LmFkZEV2ZW50TGlzdGVuZXIoJ3BhZ2VoaWRlJywgKCkgPT4gdm9pZCBydW4oJ3BhZ2VoaWRlJyksIGxpc3RlbmVyT3B0cyk7XG5cbiAgY29uc3QgcmF3SW50ZXJ2YWwgPSBvcHRpb25zLmludGVydmFsTXMgPz8gMTAwMDA7XG4gIGxldCB0aW1lcjogUmV0dXJuVHlwZTx0eXBlb2Ygc2V0SW50ZXJ2YWw+IHwgbnVsbCA9IG51bGw7XG4gIGlmIChOdW1iZXIuaXNGaW5pdGUocmF3SW50ZXJ2YWwpICYmIHJhd0ludGVydmFsID4gMCkge1xuICAgIGNvbnN0IGNsYW1wZWRNcyA9IE1hdGgubWF4KDEwMDAsIHJhd0ludGVydmFsKTtcbiAgICB0aW1lciA9IHNldEludGVydmFsKCgpID0+IHZvaWQgcnVuKCdpbnRlcnZhbCcpLCBjbGFtcGVkTXMpO1xuICB9XG5cbiAgcmV0dXJuICgpID0+IHtcbiAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgYWJvcnQuYWJvcnQoKTtcbiAgICBpZiAodGltZXIgIT09IG51bGwpIGNsZWFySW50ZXJ2YWwodGltZXIpO1xuICB9O1xufVxuXG4vKipcbiAqIFNob3dzIG9yIHVwZGF0ZXMgdG91Y2ggY29udHJvbHMgb24gcGhvbmVzLCBvciBoaWRlcyB0aGVtIHdoZW4gYG51bGxgLlxuICogU2FmZSBuby1vcCB3aGVuIHRoZSB0b3VjaC1nYW1lcGFkIHNjcmlwdCBpcyBub3QgbG9hZGVkLlxuICovXG5leHBvcnQgZnVuY3Rpb24gc2V0VG91Y2hDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQge1xuICB0cnkge1xuICAgIChcbiAgICAgIGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfVxuICAgICkucGlsbG93Zm9ydD8uZ2FtZXBhZD8uc2V0Q29udHJvbHMoY29udHJvbHMpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaWYgdG91Y2gtZ2FtZXBhZCBob3N0IHNjcmlwdCBpcyB1bmF2YWlsYWJsZS5cbiAgfVxufVxuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBFbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIHBsdW1iaW5nIGZvciBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBIYW5kbGVzIGZpcnN0LWdlc3R1cmUgQXVkaW9Db250ZXh0IHVubG9jaywgaWZyYW1lLXNhZmUgYGZldGNoKHN0cmluZylgIGF1ZGlvXG4gKiBsb2FkaW5nLCBsb29waW5nIEJHTSB3aXRoIGNyb3NzZmFkZS9zdG9wLCByYXRlLWxpbWl0ZWQgb25lLXNob3QgU0ZYLCB2b2x1bWVcbiAqIGJ1c2VzLCBhbmQgb3B0aW9uYWwgbXV0ZSBwZXJzaXN0ZW5jZS4gQ29udGFpbnMgbm8gcHJlc2V0IHNvdW5kczsgZXhwb3Nlc1xuICogYGNvbnRleHRgIGFuZCBgc2Z4R2FpbmAvYGJnbUdhaW5gIHNvIGdhbWVzIHdpdGggY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMgY2FuXG4gKiBjb25uZWN0IGludG8gdGhlIHNhbWUgdW5sb2NrZWQsIG11dGUtYXdhcmUgYnVzLlxuICovXG5cbmltcG9ydCB7bG9hZFN0YXRlLCBzYXZlU3RhdGV9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuXG4vKiogT3B0aW9ucyBmb3IgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9PcHRpb25zIHtcbiAgLyoqIEluaXRpYWwgQkdNIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjUuICovXG4gIGJnbVZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgU0ZYIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjguICovXG4gIHNmeFZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgbXV0ZSBzdGF0ZSAob3ZlcnJpZGRlbiBpZiBgbXV0ZVN0b3JhZ2VLZXlgIGhhcyBhIHNhdmVkIHZhbHVlKS4gKi9cbiAgbXV0ZWQ/OiBib29sZWFuO1xuICAvKiogV2hlbiBzZXQsIGxvYWRzIGFuZCBwZXJzaXN0cyB0aGUgbXV0ZSBib29sZWFuIHVuZGVyIHRoaXMgc3RvcmFnZSBrZXkuICovXG4gIG11dGVTdG9yYWdlS2V5Pzogc3RyaW5nO1xuICAvKiogRGVmYXVsdCBtaW5pbXVtIG1zIGJldHdlZW4gaWRlbnRpY2FsIFNGWCBwbGF5cy4gRGVmYXVsdCA0MC4gKi9cbiAgZGVmYXVsdFNmeE1pbkdhcE1zPzogbnVtYmVyO1xuICAvKiogVGVzdCBob29rIGZvciBzdXBwbHlpbmcgYSBmYWtlIEF1ZGlvQ29udGV4dC4gKi9cbiAgY3JlYXRlQ29udGV4dD86ICgpID0+IEF1ZGlvQ29udGV4dDtcbiAgLyoqIFRlc3QgaG9vayBmb3IgdGhlIG1vbm90b25pYyBjbG9jayAobXMpLiBEZWZhdWx0cyB0byBgcGVyZm9ybWFuY2Uubm93YC4gKi9cbiAgbm93PzogKCkgPT4gbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheUJnbSgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBCZ21QbGF5T3B0aW9ucyB7XG4gIGxvb3A/OiBib29sZWFuO1xuICAvKiogUGVyLXRyYWNrIGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogT3B0aW9uYWwgZmFkZS1pbi9vdXQgZHVyYXRpb24gaW4gbXMuIERlZmF1bHQgMC4gKi9cbiAgZmFkZU1zPzogbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheVNmeCgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBTZnhQbGF5T3B0aW9ucyB7XG4gIC8qKiBQZXItcGxheSBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEJhc2UgcGxheWJhY2sgcmF0ZS4gRGVmYXVsdCAxLiAqL1xuICByYXRlPzogbnVtYmVyO1xuICAvKiogUmFuZG9tIFx1MDBCMSBwbGF5YmFjayByYXRlIHNwcmVhZCAoZS5nLiAwLjA4IFx1MjE5MiBbcmF0ZS0wLjA4LCByYXRlKzAuMDhdKS4gKi9cbiAgaml0dGVyPzogbnVtYmVyO1xuICAvKiogTWluaW11bSBtcyBiZXR3ZWVuIHBsYXlzIG9mIHRoZSBzYW1lIGtleS4gRGVmYXVsdHMgdG8gYGRlZmF1bHRTZnhNaW5HYXBNc2AuICovXG4gIG1pbkdhcE1zPzogbnVtYmVyO1xufVxuXG4vKiogSGFuZGxlIHJldHVybmVkIGJ5IGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvTWFuYWdlciB7XG4gIC8qKiBVbmxvY2tlZCBBdWRpb0NvbnRleHQgKG51bGwgYmVmb3JlIGZpcnN0IHVubG9jayBvciB3aGVuIHVuc3VwcG9ydGVkKS4gKi9cbiAgcmVhZG9ubHkgY29udGV4dDogQXVkaW9Db250ZXh0IHwgbnVsbDtcbiAgLyoqIEJHTSBnYWluIGJ1cyBmb3IgY3VzdG9tIHJvdXRpbmcuICovXG4gIHJlYWRvbmx5IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIFNGWCBnYWluIGJ1cyBmb3IgY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMuICovXG4gIHJlYWRvbmx5IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIExhemlseSBjcmVhdGVzIGFuZCByZXN1bWVzIHRoZSBBdWRpb0NvbnRleHQ7IHNhZmUgdG8gY2FsbCByZXBlYXRlZGx5LiAqL1xuICB1bmxvY2soKTogUHJvbWlzZTx2b2lkPjtcbiAgLyoqIFByZWxvYWRzIG5hbWVkIGF1ZGlvIFVSTHMgaW4gcGFyYWxsZWw7IG5ldmVyIHJlamVjdHMgb24gbWlzc2luZyBmaWxlcy4gKi9cbiAgbG9hZChcbiAgICB0cmFja3M6IFJlY29yZDxzdHJpbmcsIHN0cmluZyB8IFVSTD4sXG4gICk6IFByb21pc2U8e2xvYWRlZDogc3RyaW5nW107IGZhaWxlZDogc3RyaW5nW119PjtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgbG9vcGluZyBCR00uICovXG4gIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IEJnbVBsYXlPcHRpb25zKTogdm9pZDtcbiAgLyoqIFN0b3BzIGFjdGl2ZSBCR00gKHdpdGggb3B0aW9uYWwgZmFkZS1vdXQgaW4gbXMpLiAqL1xuICBzdG9wQmdtKGZhZGVNcz86IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGEgb25lLXNob3QgU0ZYLiAqL1xuICBwbGF5U2Z4KGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBTZnhQbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIHNldE11dGVkKG11dGVkOiBib29sZWFuKTogdm9pZDtcbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuO1xuICBpc011dGVkKCk6IGJvb2xlYW47XG4gIHNldEJnbVZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIHNldFNmeFZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhdWRpbywgcmVtb3ZlcyBnZXN0dXJlIGxpc3RlbmVycywgYW5kIGNsb3NlcyB0aGUgQXVkaW9Db250ZXh0LiAqL1xuICBkaXNwb3NlKCk6IHZvaWQ7XG59XG5cbmZ1bmN0aW9uIGNsYW1wMDEodjogbnVtYmVyKTogbnVtYmVyIHtcbiAgcmV0dXJuIE51bWJlci5pc0Zpbml0ZSh2KSA/IE1hdGgubWluKDEsIE1hdGgubWF4KDAsIHYpKSA6IDA7XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHJlYWRTYXZlZE11dGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPGJvb2xlYW4gfCBudWxsPiB7XG4gIGNvbnN0IHZhbCA9IGF3YWl0IGxvYWRTdGF0ZTxib29sZWFuIHwgbnVsbD4oa2V5LCBudWxsKTtcbiAgcmV0dXJuIHR5cGVvZiB2YWwgPT09ICdib29sZWFuJyA/IHZhbCA6IG51bGw7XG59XG5cbmZ1bmN0aW9uIHdyaXRlU2F2ZWRNdXRlKGtleTogc3RyaW5nLCBtdXRlZDogYm9vbGVhbik6IHZvaWQge1xuICB2b2lkIHNhdmVTdGF0ZShrZXksIG11dGVkKTtcbn1cblxuLyoqIENyZWF0ZXMgYW4gZW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBtYW5hZ2VyIHdpdGggYXV0b21hdGljIGdlc3R1cmUgdW5sb2NrLiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGNyZWF0ZUF1ZGlvKG9wdGlvbnM6IEF1ZGlvT3B0aW9ucyA9IHt9KTogQXVkaW9NYW5hZ2VyIHtcbiAgbGV0IGJnbVZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5iZ21Wb2x1bWUgPz8gMC41KTtcbiAgbGV0IHNmeFZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5zZnhWb2x1bWUgPz8gMC44KTtcbiAgbGV0IG11dGVkID0gQm9vbGVhbihvcHRpb25zLm11dGVkID8/IGZhbHNlKTtcbiAgY29uc3QgbXV0ZVN0b3JhZ2VLZXkgPSBvcHRpb25zLm11dGVTdG9yYWdlS2V5O1xuICBjb25zdCBkZWZhdWx0U2Z4TWluR2FwTXMgPSBNYXRoLm1heCgwLCBvcHRpb25zLmRlZmF1bHRTZnhNaW5HYXBNcyA/PyA0MCk7XG4gIGNvbnN0IG5vdyA9IG9wdGlvbnMubm93ID8/ICgoKSA9PiBwZXJmb3JtYW5jZS5ub3coKSk7XG5cbiAgbGV0IGN0eDogQXVkaW9Db250ZXh0IHwgbnVsbCA9IG51bGw7XG4gIGxldCBtYXN0ZXJHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBsZXQgbXV0ZUV4cGxpY2l0bHlTZXQgPSBmYWxzZTtcblxuICBjb25zdCByYXdCeXRlcyA9IG5ldyBNYXA8c3RyaW5nLCBBcnJheUJ1ZmZlcj4oKTtcbiAgY29uc3QgZGVjb2RlZCA9IG5ldyBNYXA8c3RyaW5nLCBBdWRpb0J1ZmZlcj4oKTtcbiAgY29uc3QgcGVuZGluZ0xvYWRzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8dm9pZD4+KCk7XG4gIGNvbnN0IHJlZ2lzdGVyZWRLZXlzID0gbmV3IFNldDxzdHJpbmc+KCk7XG4gIGNvbnN0IHBlbmRpbmdEZWNvZGVzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPj4oKTtcbiAgY29uc3QgbGFzdFNmeEF0ID0gbmV3IE1hcDxzdHJpbmcsIG51bWJlcj4oKTtcblxuICBsZXQgY3VycmVudEJnbToge1xuICAgIGtleTogc3RyaW5nO1xuICAgIHNvdXJjZTogQXVkaW9CdWZmZXJTb3VyY2VOb2RlO1xuICAgIGdhaW46IEdhaW5Ob2RlO1xuICB9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBwZW5kaW5nQmdtOiB7a2V5OiBzdHJpbmc7IG9wdHM6IEJnbVBsYXlPcHRpb25zfSB8IG51bGwgPSBudWxsO1xuICBsZXQgbG9hZGluZ0JnbUtleTogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HZW5lcmF0aW9uID0gMDtcblxuICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHtcbiAgICB2b2lkIHJlYWRTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXkpLnRoZW4oKHNhdmVkKSA9PiB7XG4gICAgICBpZiAoIWRpc3Bvc2VkICYmICFtdXRlRXhwbGljaXRseVNldCAmJiBzYXZlZCAhPT0gbnVsbCkge1xuICAgICAgICBtdXRlZCA9IHNhdmVkO1xuICAgICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHN5bmNHYWlucygpOiB2b2lkIHtcbiAgICBpZiAobWFzdGVyR2FpbikgbWFzdGVyR2Fpbi5nYWluLnZhbHVlID0gbXV0ZWQgPyAwIDogMTtcbiAgICBpZiAoYmdtR2FpbikgYmdtR2Fpbi5nYWluLnZhbHVlID0gYmdtVm9sdW1lO1xuICAgIGlmIChzZnhHYWluKSBzZnhHYWluLmdhaW4udmFsdWUgPSBzZnhWb2x1bWU7XG4gIH1cblxuICBmdW5jdGlvbiBlbnN1cmVDb250ZXh0KCk6IEF1ZGlvQ29udGV4dCB8IG51bGwge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgaWYgKGN0eCkgcmV0dXJuIGN0eDtcbiAgICBjb25zdCBjdG9yID1cbiAgICAgIG9wdGlvbnMuY3JlYXRlQ29udGV4dCA/P1xuICAgICAgKCgpID0+IHtcbiAgICAgICAgY29uc3QgQXVkaW9DdHggPVxuICAgICAgICAgIGdsb2JhbFRoaXMuQXVkaW9Db250ZXh0ID8/XG4gICAgICAgICAgKGdsb2JhbFRoaXMgYXMge3dlYmtpdEF1ZGlvQ29udGV4dD86IHR5cGVvZiBBdWRpb0NvbnRleHR9KVxuICAgICAgICAgICAgLndlYmtpdEF1ZGlvQ29udGV4dDtcbiAgICAgICAgaWYgKCFBdWRpb0N0eCkgdGhyb3cgbmV3IEVycm9yKCdBdWRpb0NvbnRleHQgdW5hdmFpbGFibGUnKTtcbiAgICAgICAgcmV0dXJuIG5ldyBBdWRpb0N0eCgpO1xuICAgICAgfSk7XG4gICAgdHJ5IHtcbiAgICAgIGN0eCA9IGN0b3IoKTtcbiAgICAgIG1hc3RlckdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBzZnhHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIHNmeEdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIG1hc3RlckdhaW4uY29ubmVjdChjdHguZGVzdGluYXRpb24pO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0gY2F0Y2gge1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIGZldGNoQnl0ZXModXJsOiBzdHJpbmcgfCBVUkwpOiBQcm9taXNlPEFycmF5QnVmZmVyIHwgbnVsbD4ge1xuICAgIHRyeSB7XG4gICAgICAvLyBQbGFpbiBzdHJpbmcgZmV0Y2goKSB3b3JrcyBpbnNpZGUgdGhlIGJsb2I6IHByZXZpZXcgaWZyYW1lIGJyaWRnZS5cbiAgICAgIGNvbnN0IHJlcyA9IGF3YWl0IGZldGNoKFN0cmluZyh1cmwpKTtcbiAgICAgIGlmICghcmVzLm9rKSByZXR1cm4gbnVsbDtcbiAgICAgIHJldHVybiBhd2FpdCByZXMuYXJyYXlCdWZmZXIoKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHJlc29sdmVCdWZmZXIoa2V5T3JVcmw6IHN0cmluZyk6IFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBjb25zdCBjYWNoZWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgaWYgKGNhY2hlZCkgcmV0dXJuIGNhY2hlZDtcbiAgICBjb25zdCBpbmZsaWdodCA9IHBlbmRpbmdEZWNvZGVzLmdldChrZXlPclVybCk7XG4gICAgaWYgKGluZmxpZ2h0KSByZXR1cm4gaW5mbGlnaHQ7XG5cbiAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGNvbnN0IHBlbmRpbmdMb2FkID0gcGVuZGluZ0xvYWRzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmIChwZW5kaW5nTG9hZCkge1xuICAgICAgICAgIGF3YWl0IHBlbmRpbmdMb2FkO1xuICAgICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgYWZ0ZXJMb2FkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmIChhZnRlckxvYWQpIHJldHVybiBhZnRlckxvYWQ7XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICAgIGlmICghYXVkaW9DdHgpIHJldHVybiBudWxsO1xuICAgICAgICBsZXQgYnl0ZXMgPSByYXdCeXRlcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAoIWJ5dGVzKSB7XG4gICAgICAgICAgaWYgKHJlZ2lzdGVyZWRLZXlzLmhhcyhrZXlPclVybCkpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGZldGNoZWQgPSBhd2FpdCBmZXRjaEJ5dGVzKGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoIWZldGNoZWQgfHwgZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGJ5dGVzID0gZmV0Y2hlZDtcbiAgICAgICAgfVxuICAgICAgICAvLyBTbGljZSBzbyBkZWNvZGVBdWRpb0RhdGEgZGV0YWNoaW5nIHRoZSBidWZmZXIgZG9lcyBub3QgY29ycnVwdCBjYWNoZS5cbiAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgYXVkaW9DdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgZGVjb2RlZC5zZXQoa2V5T3JVcmwsIGJ1Zik7XG4gICAgICAgIHJldHVybiBidWY7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgICB9IGZpbmFsbHkge1xuICAgICAgICBwZW5kaW5nRGVjb2Rlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgfVxuICAgIH0pKCk7XG4gICAgcGVuZGluZ0RlY29kZXMuc2V0KGtleU9yVXJsLCB0YXNrKTtcbiAgICByZXR1cm4gdGFzaztcbiAgfVxuXG4gIGZ1bmN0aW9uIHN0b3BCZ20oZmFkZU1zID0gMCk6IHZvaWQge1xuICAgIGJnbUdlbmVyYXRpb24rKztcbiAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICBpZiAoIWN1cnJlbnRCZ20pIHJldHVybjtcbiAgICBjb25zdCBhY3RpdmUgPSBjdXJyZW50QmdtO1xuICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgIHRyeSB7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBjdHggJiYgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmNhbmNlbFNjaGVkdWxlZFZhbHVlcz8uKHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oYWN0aXZlLmdhaW4uZ2Fpbi52YWx1ZSwgdCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AodCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKCk7XG4gICAgICB9XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBTb3VyY2UgbWF5IGFscmVhZHkgaGF2ZSBlbmRlZC5cbiAgICB9XG4gIH1cblxuICBmdW5jdGlvbiBzdGFydEJnbU5vdyhrZXk6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMsIGdlbjogbnVtYmVyKTogdm9pZCB7XG4gICAgbG9hZGluZ0JnbUtleSA9IGtleTtcbiAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5KS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgIGlmIChnZW4gPT09IGJnbUdlbmVyYXRpb24gJiYgbG9hZGluZ0JnbUtleSA9PT0ga2V5KSB7XG4gICAgICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgICAgfVxuICAgICAgaWYgKGRpc3Bvc2VkIHx8IGdlbiAhPT0gYmdtR2VuZXJhdGlvbiB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIWJnbUdhaW4pIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKGN0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgICAgcGVuZGluZ0JnbSA9IHtrZXksIG9wdHN9O1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGNvbnN0IHRhcmdldFZvbCA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgc291cmNlLmxvb3AgPSBvcHRzLmxvb3AgPz8gdHJ1ZTtcbiAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgZ2Fpbi5jb25uZWN0KGJnbUdhaW4pO1xuICAgICAgY29uc3QgZmFkZU1zID0gTWF0aC5tYXgoMCwgb3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oMCwgdCk7XG4gICAgICAgIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSh0YXJnZXRWb2wsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IHRhcmdldFZvbDtcbiAgICAgIH1cbiAgICAgIHNvdXJjZS5vbmVuZGVkID0gKCkgPT4ge1xuICAgICAgICBpZiAoY3VycmVudEJnbT8uc291cmNlID09PSBzb3VyY2UpIHtcbiAgICAgICAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICAgICAgfVxuICAgICAgfTtcbiAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgY3VycmVudEJnbSA9IHtrZXksIHNvdXJjZSwgZ2Fpbn07XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zID0ge30pOiB2b2lkIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBpZiAoY3VycmVudEJnbT8ua2V5ID09PSBrZXlPclVybCB8fCBsb2FkaW5nQmdtS2V5ID09PSBrZXlPclVybCkgcmV0dXJuO1xuICAgIHN0b3BCZ20ob3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgY29uc3QgZ2VuID0gKytiZ21HZW5lcmF0aW9uO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICBwZW5kaW5nQmdtID0ge2tleToga2V5T3JVcmwsIG9wdHN9O1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBzdGFydEJnbU5vdyhrZXlPclVybCwgb3B0cywgZ2VuKTtcbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm47XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgdHJ5IHtcbiAgICAgICAgYXdhaXQgYXVkaW9DdHgucmVzdW1lKCk7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgIH1cbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdydW5uaW5nJykge1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGlmIChwZW5kaW5nQmdtICYmICFkaXNwb3NlZCkge1xuICAgICAgICBjb25zdCB7a2V5LCBvcHRzfSA9IHBlbmRpbmdCZ207XG4gICAgICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgICAgICBzdGFydEJnbU5vdyhrZXksIG9wdHMsIGJnbUdlbmVyYXRpb24pO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBpZiAod2luPy5hZGRFdmVudExpc3RlbmVyKSB7XG4gICAgY29uc3Qgb25HZXN0dXJlID0gKCkgPT4ge1xuICAgICAgdm9pZCB1bmxvY2soKTtcbiAgICB9O1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICB9XG5cbiAgcmV0dXJuIHtcbiAgICBnZXQgY29udGV4dCgpIHtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSxcbiAgICBnZXQgYmdtR2FpbigpIHtcbiAgICAgIHJldHVybiBiZ21HYWluO1xuICAgIH0sXG4gICAgZ2V0IHNmeEdhaW4oKSB7XG4gICAgICByZXR1cm4gc2Z4R2FpbjtcbiAgICB9LFxuICAgIHVubG9jayxcbiAgICBhc3luYyBsb2FkKHRyYWNrcykge1xuICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4ge2xvYWRlZDogW10sIGZhaWxlZDogT2JqZWN0LmtleXModHJhY2tzKX07XG4gICAgICBjb25zdCBsb2FkZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBjb25zdCBmYWlsZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgICAgT2JqZWN0LmVudHJpZXModHJhY2tzKS5tYXAoKFtrZXksIHVybF0pID0+IHtcbiAgICAgICAgICByZWdpc3RlcmVkS2V5cy5hZGQoa2V5KTtcbiAgICAgICAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgICAgICAgIGNvbnN0IGJ5dGVzID0gYXdhaXQgZmV0Y2hCeXRlcyh1cmwpO1xuICAgICAgICAgICAgaWYgKCFieXRlcyB8fCBkaXNwb3NlZCkge1xuICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBpZiAoY3R4KSB7XG4gICAgICAgICAgICAgIHRyeSB7XG4gICAgICAgICAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgY3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgICAgICAgICAgaWYgKGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICBkZWNvZGVkLnNldChrZXksIGJ1Zik7XG4gICAgICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH0gY2F0Y2gge1xuICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICByYXdCeXRlcy5zZXQoa2V5LCBieXRlcyk7XG4gICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgIH0pKCk7XG4gICAgICAgICAgY29uc3QgdHJhY2tlZCA9IHRhc2suZmluYWxseSgoKSA9PiB7XG4gICAgICAgICAgICBpZiAocGVuZGluZ0xvYWRzLmdldChrZXkpID09PSB0cmFja2VkKSB7XG4gICAgICAgICAgICAgIHBlbmRpbmdMb2Fkcy5kZWxldGUoa2V5KTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9KTtcbiAgICAgICAgICBwZW5kaW5nTG9hZHMuc2V0KGtleSwgdHJhY2tlZCk7XG4gICAgICAgICAgcmV0dXJuIHRyYWNrZWQ7XG4gICAgICAgIH0pLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB7bG9hZGVkLCBmYWlsZWR9O1xuICAgIH0sXG4gICAgcGxheUJnbSxcbiAgICBzdG9wQmdtLFxuICAgIHBsYXlTZngoa2V5T3JVcmwsIG9wdHMgPSB7fSkge1xuICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkKSByZXR1cm47XG4gICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnIHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICBjb25zdCBtaW5HYXAgPSBvcHRzLm1pbkdhcE1zID8/IGRlZmF1bHRTZnhNaW5HYXBNcztcbiAgICAgIGNvbnN0IHQgPSBub3coKTtcbiAgICAgIGNvbnN0IHByZXYgPSBsYXN0U2Z4QXQuZ2V0KGtleU9yVXJsKTtcbiAgICAgIGlmIChtaW5HYXAgPiAwICYmIHByZXYgIT09IHVuZGVmaW5lZCAmJiB0IC0gcHJldiA8IG1pbkdhcCkgcmV0dXJuO1xuICAgICAgbGFzdFNmeEF0LnNldChrZXlPclVybCwgdCk7XG5cbiAgICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXlPclVybCkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgICAgY29uc3QgYmFzZVJhdGUgPSBvcHRzLnJhdGUgPz8gMTtcbiAgICAgICAgY29uc3Qgaml0dGVyID0gb3B0cy5qaXR0ZXIgPz8gMDtcbiAgICAgICAgaWYgKHNvdXJjZS5wbGF5YmFja1JhdGUpIHtcbiAgICAgICAgICBzb3VyY2UucGxheWJhY2tSYXRlLnZhbHVlID1cbiAgICAgICAgICAgIGppdHRlciA+IDBcbiAgICAgICAgICAgICAgPyBNYXRoLm1heCgwLjI1LCBiYXNlUmF0ZSArIChNYXRoLnJhbmRvbSgpICogMiAtIDEpICogaml0dGVyKVxuICAgICAgICAgICAgICA6IGJhc2VSYXRlO1xuICAgICAgICB9XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgICBnYWluLmNvbm5lY3Qoc2Z4R2Fpbik7XG4gICAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgfSk7XG4gICAgfSxcbiAgICBzZXRNdXRlZChuZXh0KSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9IEJvb2xlYW4obmV4dCk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICB9LFxuICAgIHRvZ2dsZU11dGUoKSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9ICFtdXRlZDtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgICAgcmV0dXJuIG11dGVkO1xuICAgIH0sXG4gICAgaXNNdXRlZDogKCkgPT4gbXV0ZWQsXG4gICAgc2V0QmdtVm9sdW1lKHZvbHVtZSkge1xuICAgICAgYmdtVm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBzZXRTZnhWb2x1bWUodm9sdW1lKSB7XG4gICAgICBzZnhWb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIGRpc3Bvc2UoKSB7XG4gICAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgICBzdG9wQmdtKCk7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgY29uc3QgdG9DbG9zZSA9IGN0eDtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICBtYXN0ZXJHYWluID0gbnVsbDtcbiAgICAgIGJnbUdhaW4gPSBudWxsO1xuICAgICAgc2Z4R2FpbiA9IG51bGw7XG4gICAgICB2b2lkIHRvQ2xvc2U/LmNsb3NlPy4oKS5jYXRjaCgoKSA9PiB7fSk7XG4gICAgfSxcbiAgfTtcbn1cbiIsICJpbXBvcnQgeyBjcmVhdGVBdWRpbywgdHlwZSBBdWRpb01hbmFnZXIgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvJztcblxuY29uc3QgU0ZYX1RSQUNLUzogUmVjb3JkPHN0cmluZywgc3RyaW5nPiA9IHtcbiAgYmdtOiAnYXNzZXRzL2F1ZGlvL2JnbV9uZXVyYWwubXAzJyxcbiAgcmVjb3Zlcnk6ICdhc3NldHMvYXVkaW8vc2Z4X3JlY292ZXJ5LndhdicsXG4gIGRlZmxlY3Q6ICdhc3NldHMvYXVkaW8vc2Z4X2RlZmxlY3Qud2F2JyxcbiAgc3RyZXNzX2hpdDogJ2Fzc2V0cy9hdWRpby9zZnhfc3RyZXNzX2hpdC53YXYnLFxuICBub3RpZnk6ICdhc3NldHMvYXVkaW8vc2Z4X25vdGlmeS53YXYnLFxuICBkaXNtaXNzOiAnYXNzZXRzL2F1ZGlvL3NmeF9kaXNtaXNzLndhdicsXG4gIGNhZmZlaW5lOiAnYXNzZXRzL2F1ZGlvL3NmeF9jYWZmZWluZS53YXYnLFxuICBmcmVlemU6ICdhc3NldHMvYXVkaW8vc2Z4X2ZyZWV6ZS53YXYnLFxuICBicmVhdGg6ICdhc3NldHMvYXVkaW8vc2Z4X2JyZWF0aC53YXYnLFxuICB3aW46ICdhc3NldHMvYXVkaW8vc2Z4X3dpbi53YXYnLFxuICBnYW1lb3ZlcjogJ2Fzc2V0cy9hdWRpby9zZnhfZ2FtZW92ZXIud2F2Jyxcbn07XG5cbmV4cG9ydCBjbGFzcyBOZXVyYWxBdWRpbyB7XG4gIHByaXZhdGUgbWFuYWdlcjogQXVkaW9NYW5hZ2VyO1xuICBwcml2YXRlIGxvYWRlZCA9IGZhbHNlO1xuICBwcml2YXRlIGJnbVN0YXJ0ZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSB0ZW5zaW9uT3NjMTogT3NjaWxsYXRvck5vZGUgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSB0ZW5zaW9uT3NjMjogT3NjaWxsYXRvck5vZGUgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSB0ZW5zaW9uR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSB0ZW5zaW9uRmlsdGVyOiBCaXF1YWRGaWx0ZXJOb2RlIHwgbnVsbCA9IG51bGw7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgdGhpcy5tYW5hZ2VyID0gY3JlYXRlQXVkaW8oe1xuICAgICAgYmdtVm9sdW1lOiAwLjQyLFxuICAgICAgc2Z4Vm9sdW1lOiAwLjY4LFxuICAgICAgbXV0ZVN0b3JhZ2VLZXk6ICduZXVyYWxfZnVsY3J1bV9tdXRlZCcsXG4gICAgICBkZWZhdWx0U2Z4TWluR2FwTXM6IDQ1LFxuICAgIH0pO1xuICB9XG5cbiAgYXN5bmMgdW5sb2NrQW5kU3RhcnQoKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgdGhpcy5tYW5hZ2VyLnVubG9jaygpO1xuICAgIGlmICghdGhpcy5sb2FkZWQpIHtcbiAgICAgIHRoaXMubG9hZGVkID0gdHJ1ZTtcbiAgICAgIGF3YWl0IHRoaXMubWFuYWdlci5sb2FkKFNGWF9UUkFDS1MpO1xuICAgIH1cbiAgICBpZiAoIXRoaXMuYmdtU3RhcnRlZCkge1xuICAgICAgdGhpcy5iZ21TdGFydGVkID0gdHJ1ZTtcbiAgICAgIHRoaXMubWFuYWdlci5wbGF5QmdtKCdiZ20nLCB7IGxvb3A6IHRydWUsIHZvbHVtZTogMC40NSwgZmFkZU1zOiA2MDAgfSk7XG4gICAgICB0aGlzLmluaXRUZW5zaW9uTGF5ZXIoKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGluaXRUZW5zaW9uTGF5ZXIoKTogdm9pZCB7XG4gICAgY29uc3QgY3R4ID0gdGhpcy5tYW5hZ2VyLmNvbnRleHQ7XG4gICAgY29uc3QgYmdtQnVzID0gdGhpcy5tYW5hZ2VyLmJnbUdhaW47XG4gICAgaWYgKCFjdHggfHwgIWJnbUJ1cyB8fCB0aGlzLnRlbnNpb25HYWluKSByZXR1cm47XG5cbiAgICB0cnkge1xuICAgICAgY29uc3QgZmlsdGVyID0gY3R4LmNyZWF0ZUJpcXVhZEZpbHRlcigpO1xuICAgICAgZmlsdGVyLnR5cGUgPSAnbG93cGFzcyc7XG4gICAgICBmaWx0ZXIuZnJlcXVlbmN5LnZhbHVlID0gMjQwO1xuICAgICAgZmlsdGVyLlEudmFsdWUgPSAyLjU7XG5cbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gMC4wMDAxO1xuXG4gICAgICBjb25zdCBvc2MxID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICAgIG9zYzEudHlwZSA9ICdzYXd0b290aCc7XG4gICAgICBvc2MxLmZyZXF1ZW5jeS52YWx1ZSA9IDczLjQyOyAvLyBEMlxuXG4gICAgICBjb25zdCBvc2MyID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICAgIG9zYzIudHlwZSA9ICd0cmlhbmdsZSc7XG4gICAgICBvc2MyLmZyZXF1ZW5jeS52YWx1ZSA9IDExMC4wOyAvLyBBMiBzdWJ0bGUgZmlmdGggdGVuc2lvblxuXG4gICAgICBvc2MxLmNvbm5lY3QoZmlsdGVyKTtcbiAgICAgIG9zYzIuY29ubmVjdChmaWx0ZXIpO1xuICAgICAgZmlsdGVyLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3QoYmdtQnVzKTtcblxuICAgICAgb3NjMS5zdGFydCgpO1xuICAgICAgb3NjMi5zdGFydCgpO1xuXG4gICAgICB0aGlzLnRlbnNpb25Pc2MxID0gb3NjMTtcbiAgICAgIHRoaXMudGVuc2lvbk9zYzIgPSBvc2MyO1xuICAgICAgdGhpcy50ZW5zaW9uRmlsdGVyID0gZmlsdGVyO1xuICAgICAgdGhpcy50ZW5zaW9uR2FpbiA9IGdhaW47XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBJZ25vcmUgV2ViQXVkaW8gY29udGV4dCBsaW1pdGF0aW9ucyBpbiBoZWFkbGVzcyBlbnZpcm9ubWVudHNcbiAgICB9XG4gIH1cblxuICAvKiogU21vb3RobHkgbGF5ZXJzIHN1YnRsZSBoYXJtb25pYyB0ZW5zaW9uIGFzIHN0cmVzcyByaXNlcyBhYm92ZSA0NSUgKi9cbiAgc2V0U3RyZXNzVGVuc2lvbihzdHJlc3MwMTogbnVtYmVyLCBicmFpbkZyZWV6ZTogYm9vbGVhbik6IHZvaWQge1xuICAgIGNvbnN0IGN0eCA9IHRoaXMubWFuYWdlci5jb250ZXh0O1xuICAgIGlmICghY3R4IHx8ICF0aGlzLnRlbnNpb25HYWluIHx8ICF0aGlzLnRlbnNpb25GaWx0ZXIpIHJldHVybjtcbiAgICBjb25zdCBub3cgPSBjdHguY3VycmVudFRpbWU7XG4gICAgY29uc3QgaW50ZW5zaXR5ID0gTWF0aC5tYXgoMCwgKHN0cmVzczAxIC0gMC40MikgLyAwLjU4KTtcbiAgICBjb25zdCB0YXJnZXRHYWluID0gYnJhaW5GcmVlemUgPyAwLjE0IDogaW50ZW5zaXR5ICogMC4wOTU7XG4gICAgY29uc3QgdGFyZ2V0Q3V0b2ZmID0gYnJhaW5GcmVlemUgPyA2MjAgOiAxODAgKyBpbnRlbnNpdHkgKiAzODA7XG4gICAgdGhpcy50ZW5zaW9uR2Fpbi5nYWluLnNldFRhcmdldEF0VGltZShNYXRoLm1heCgwLjAwMDEsIHRhcmdldEdhaW4pLCBub3csIDAuMTgpO1xuICAgIHRoaXMudGVuc2lvbkZpbHRlci5mcmVxdWVuY3kuc2V0VGFyZ2V0QXRUaW1lKHRhcmdldEN1dG9mZiwgbm93LCAwLjE4KTtcbiAgfVxuXG4gIHBsYXkoa2V5OiBrZXlvZiB0eXBlb2YgU0ZYX1RSQUNLUywgb3B0cz86IHsgdm9sdW1lPzogbnVtYmVyOyByYXRlPzogbnVtYmVyOyBqaXR0ZXI/OiBudW1iZXIgfSk6IHZvaWQge1xuICAgIGlmICghdGhpcy5sb2FkZWQpIHJldHVybjtcbiAgICB0aGlzLm1hbmFnZXIucGxheVNmeChrZXksIG9wdHMpO1xuICB9XG5cbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuIHtcbiAgICByZXR1cm4gdGhpcy5tYW5hZ2VyLnRvZ2dsZU11dGUoKTtcbiAgfVxuXG4gIGlzTXV0ZWQoKTogYm9vbGVhbiB7XG4gICAgcmV0dXJuIHRoaXMubWFuYWdlci5pc011dGVkKCk7XG4gIH1cblxuICBkaXNwb3NlKCk6IHZvaWQge1xuICAgIHRyeSB7XG4gICAgICB0aGlzLnRlbnNpb25Pc2MxPy5zdG9wKCk7XG4gICAgICB0aGlzLnRlbnNpb25Pc2MyPy5zdG9wKCk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBub29wXG4gICAgfVxuICAgIHRoaXMudGVuc2lvbk9zYzEgPSBudWxsO1xuICAgIHRoaXMudGVuc2lvbk9zYzIgPSBudWxsO1xuICAgIHRoaXMudGVuc2lvbkdhaW4gPSBudWxsO1xuICAgIHRoaXMudGVuc2lvbkZpbHRlciA9IG51bGw7XG4gICAgdGhpcy5tYW5hZ2VyLmRpc3Bvc2UoKTtcbiAgfVxufVxuIiwgImltcG9ydCB0eXBlIHtcbiAgR2FtZVNjcmVlbixcbiAgR2FtZVN0YXRlU25hcHNob3QsXG4gIFBob25lTm90aWZpY2F0aW9uLFxuICBQdWxzZUtpbmQsXG4gIFJlY292ZXJ5QWN0aW9uSWQsXG4gIFNpbUV2ZW50LFxuICBTeW5hcHRpY1B1bHNlLFxufSBmcm9tICcuL3R5cGVzJztcblxuY29uc3QgTk9USUZJQ0FUSU9OX1BPT0w6IEFycmF5PHsgdGl0bGU6IHN0cmluZzsgc3VidGl0bGU6IHN0cmluZyB9PiA9IFtcbiAgeyB0aXRsZTogJzk5KyBVbnJlYWQgUGluZ3MnLCBzdWJ0aXRsZTogJ0RyYWluaW5nIFByZWZyb250YWwgQ2FsbScgfSxcbiAgeyB0aXRsZTogJ1VyZ2VudCBXb3JrIEFsZXJ0Jywgc3VidGl0bGU6ICdDb3J0aXNvbCBTcGlrZSBBY3RpdmUnIH0sXG4gIHsgdGl0bGU6ICdMYXRlLU5pZ2h0IEVtYWlsJywgc3VidGl0bGU6ICdUYXAgdG8gU2lsZW5jZSBMb29wJyB9LFxuICB7IHRpdGxlOiAnQnJlYWtpbmcgTmV3cyBGZWVkJywgc3VidGl0bGU6ICdBbXlnZGFsYSBUcmlnZ2VyZWQnIH0sXG4gIHsgdGl0bGU6ICdNaXNzZWQgRGVhZGxpbmUgUGluZycsIHN1YnRpdGxlOiAnVGFwIG9yIFByZXNzIFgnIH0sXG5dO1xuXG5leHBvcnQgY29uc3QgQUNUSU9OX0NPT0xET1dOUzogUmVjb3JkPFJlY292ZXJ5QWN0aW9uSWQsIG51bWJlcj4gPSB7XG4gIHNsZWVwOiA5LjAsXG4gIG1vdmU6IDcuNSxcbiAgc29jaWFsOiA4LjAsXG59O1xuXG5leHBvcnQgY29uc3QgQlJFQVRIX0NPT0xET1dOID0gNS41O1xuXG5leHBvcnQgY2xhc3MgTmV1cmFsU2ltdWxhdGlvbiB7XG4gIHNjcmVlbjogR2FtZVNjcmVlbiA9ICd0aXRsZSc7XG4gIG91dGNvbWU6ICdub25lJyB8ICd3aW4nIHwgJ2xvc3MnID0gJ25vbmUnO1xuXG4gIC8vIENvcmUgYmFsYW5jZSB2YWx1ZXNcbiAgc3RyZXNzID0gMjg7IC8vIDAuLjEwMCAobGVmdCBzeW1wYXRoZXRpYyBwYW4pXG4gIGNhbG0gPSA2NDsgLy8gMC4uMTAwIChyaWdodCBwYXJhc3ltcGF0aGV0aWMgcGFuKVxuICBjaHJvbmljTG9hZCA9IDA7IC8vIDAuLjQwIChwZXJzaXN0ZW50IGNvcnRpc29sIGxvb3AgbXVsdGlwbGllcilcbiAgbG9vcFByb2dyZXNzID0gMDsgLy8gMC4uMTAwICh3aW4gYXQgMTAwKVxuICByZXNpbGllbmNlID0gMTAwOyAvLyAwLi4xMDAgKGxvc3MgYXQgMClcbiAgc2NvcmUgPSAwO1xuICBwaGFzZSA9IDE7XG5cbiAgLy8gRnVsY3J1bSBwaHlzaWNzXG4gIGJlYW1BbmdsZSA9IC0wLjA2OyAvLyByYWRpYW5zOiBuZWdhdGl2ZSA9IHRpbHRlZCBsZWZ0IChzdHJlc3MpLCBwb3NpdGl2ZSA9IHJpZ2h0IChjYWxtKVxuICBiZWFtVmVsID0gMDtcblxuICAvLyBQbGF5ZXIgRm9jdXMgUmluZyAoLTEuLisxIGhvcml6b250YWwpXG4gIHBsYXllclggPSAwO1xuICByZWFkb25seSBwbGF5ZXJZID0gMC42ODtcblxuICAvLyBTcGVjaWFsIHN0YXRlc1xuICBicmFpbkZyZWV6ZSA9IGZhbHNlO1xuICBicmVhdGhIb2xkID0gMDsgLy8gMC4uMSB3aGVuIGNsZWFyaW5nIEJyYWluIEZyZWV6ZVxuICBicmVhdGhDb29sZG93biA9IDA7XG4gIGNhZmZlaW5lVGltZXIgPSAwO1xuICBzb2NpYWxTaGllbGRUaW1lciA9IDA7XG4gIHR1bm5lbFZpc2lvbiA9IDA7IC8vIDAuLjFcbiAgZnJlZXplUHVsc2VHcmFjZSA9IDA7XG5cbiAgLy8gQ29vbGRvd25zIGZvciBvbi1kZW1hbmQgcmVjb3ZlcnkgYWN0aW9uc1xuICBjb29sZG93bnM6IFJlY29yZDxSZWNvdmVyeUFjdGlvbklkLCBudW1iZXI+ID0ge1xuICAgIHNsZWVwOiAwLFxuICAgIG1vdmU6IDAsXG4gICAgc29jaWFsOiAwLFxuICB9O1xuXG4gIC8vIEVudGl0aWVzXG4gIHB1bHNlczogU3luYXB0aWNQdWxzZVtdID0gW107XG4gIG5vdGlmaWNhdGlvbnM6IFBob25lTm90aWZpY2F0aW9uW10gPSBbXTtcbiAgZXZlbnRzOiBTaW1FdmVudFtdID0gW107XG5cbiAgLy8gU3RhdHNcbiAgc3RhdHMgPSB7XG4gICAgZGVmbGVjdGVkOiAwLFxuICAgIHJlY292ZXJpZXM6IDAsXG4gICAgbm90aWZzRGlzbWlzc2VkOiAwLFxuICAgIGJyZWF0aHM6IDAsXG4gICAgZWxhcHNlZDogMCxcbiAgfTtcblxuICAvLyBJbnB1dCBzdGF0ZVxuICBtb3ZlQXhpcyA9IDA7IC8vIC0xLi4rMSBrZXlib2FyZC9nYW1lcGFkXG4gIHBvaW50ZXJUYXJnZXRYOiBudW1iZXIgfCBudWxsID0gbnVsbDtcbiAgYnJlYXRoSGVsZCA9IGZhbHNlO1xuXG4gIC8vIEludGVybmFsIHRpbWVycyAmIGRldGVybWluaXN0aWMgUFJOR1xuICBwcml2YXRlIG5leHRJZCA9IDE7XG4gIHByaXZhdGUgc3Bhd25UaW1lciA9IDAuNztcbiAgcHJpdmF0ZSByZWNvdmVyeU9yYlRpbWVyID0gMi40O1xuICBwcml2YXRlIG5vdGlmVGltZXIgPSA3LjA7XG4gIHByaXZhdGUgcm5nU3RhdGUgPSAweDUxYTdjMGRlO1xuXG4gIHJlc2V0KHN0YXJ0UGxheWluZzogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMuc2NyZWVuID0gc3RhcnRQbGF5aW5nID8gJ3BsYXlpbmcnIDogJ3RpdGxlJztcbiAgICB0aGlzLm91dGNvbWUgPSAnbm9uZSc7XG4gICAgdGhpcy5zdHJlc3MgPSAyODtcbiAgICB0aGlzLmNhbG0gPSA2NDtcbiAgICB0aGlzLmNocm9uaWNMb2FkID0gMDtcbiAgICB0aGlzLmxvb3BQcm9ncmVzcyA9IDA7XG4gICAgdGhpcy5yZXNpbGllbmNlID0gMTAwO1xuICAgIHRoaXMuc2NvcmUgPSAwO1xuICAgIHRoaXMucGhhc2UgPSAxO1xuICAgIHRoaXMuYmVhbUFuZ2xlID0gMC4wODtcbiAgICB0aGlzLmJlYW1WZWwgPSAwO1xuICAgIHRoaXMucGxheWVyWCA9IDA7XG4gICAgdGhpcy5icmFpbkZyZWV6ZSA9IGZhbHNlO1xuICAgIHRoaXMuYnJlYXRoSG9sZCA9IDA7XG4gICAgdGhpcy5icmVhdGhDb29sZG93biA9IDA7XG4gICAgdGhpcy5jYWZmZWluZVRpbWVyID0gMDtcbiAgICB0aGlzLnNvY2lhbFNoaWVsZFRpbWVyID0gMDtcbiAgICB0aGlzLnR1bm5lbFZpc2lvbiA9IDA7XG4gICAgdGhpcy5mcmVlemVQdWxzZUdyYWNlID0gMDtcbiAgICB0aGlzLmNvb2xkb3ducyA9IHsgc2xlZXA6IDAsIG1vdmU6IDAsIHNvY2lhbDogMCB9O1xuICAgIHRoaXMucHVsc2VzID0gW107XG4gICAgdGhpcy5ub3RpZmljYXRpb25zID0gW107XG4gICAgdGhpcy5ldmVudHMgPSBbXTtcbiAgICB0aGlzLnN0YXRzID0ge1xuICAgICAgZGVmbGVjdGVkOiAwLFxuICAgICAgcmVjb3ZlcmllczogMCxcbiAgICAgIG5vdGlmc0Rpc21pc3NlZDogMCxcbiAgICAgIGJyZWF0aHM6IDAsXG4gICAgICBlbGFwc2VkOiAwLFxuICAgIH07XG4gICAgdGhpcy5tb3ZlQXhpcyA9IDA7XG4gICAgdGhpcy5wb2ludGVyVGFyZ2V0WCA9IG51bGw7XG4gICAgdGhpcy5icmVhdGhIZWxkID0gZmFsc2U7XG4gICAgdGhpcy5zcGF3blRpbWVyID0gMC44NTtcbiAgICB0aGlzLnJlY292ZXJ5T3JiVGltZXIgPSAyLjA7XG4gICAgdGhpcy5ub3RpZlRpbWVyID0gNi41O1xuICAgIHRoaXMucm5nU3RhdGUgPSAweDUxYTdjMGRlO1xuICB9XG5cbiAgcHJpdmF0ZSByYW5kKCk6IG51bWJlciB7XG4gICAgLy8gTXVsYmVycnkzMiBkZXRlcm1pbmlzdGljIFBSTkdcbiAgICBsZXQgdCA9ICh0aGlzLnJuZ1N0YXRlICs9IDB4NmQyYjc5ZjUpO1xuICAgIHQgPSBNYXRoLmltdWwodCBeICh0ID4+PiAxNSksIHQgfCAxKTtcbiAgICB0IF49IHQgKyBNYXRoLmltdWwodCBeICh0ID4+PiA3KSwgdCB8IDYxKTtcbiAgICByZXR1cm4gKCh0IF4gKHQgPj4+IDE0KSkgPj4+IDApIC8gNDI5NDk2NzI5NjtcbiAgfVxuXG4gIGNvbnN1bWVFdmVudHMoKTogU2ltRXZlbnRbXSB7XG4gICAgaWYgKHRoaXMuZXZlbnRzLmxlbmd0aCA9PT0gMCkgcmV0dXJuIFtdO1xuICAgIGNvbnN0IG91dCA9IHRoaXMuZXZlbnRzO1xuICAgIHRoaXMuZXZlbnRzID0gW107XG4gICAgcmV0dXJuIG91dDtcbiAgfVxuXG4gIHRyaWdnZXJBY3Rpb24oYWN0aW9uOiBSZWNvdmVyeUFjdGlvbklkKTogYm9vbGVhbiB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybiBmYWxzZTtcbiAgICBpZiAodGhpcy5jb29sZG93bnNbYWN0aW9uXSA+IDApIHJldHVybiBmYWxzZTtcblxuICAgIHRoaXMuY29vbGRvd25zW2FjdGlvbl0gPSBBQ1RJT05fQ09PTERPV05TW2FjdGlvbl07XG4gICAgdGhpcy5zdGF0cy5yZWNvdmVyaWVzICs9IDE7XG5cbiAgICBpZiAoYWN0aW9uID09PSAnc2xlZXAnKSB7XG4gICAgICB0aGlzLmNhbG0gPSBNYXRoLm1pbigxMDAsIHRoaXMuY2FsbSArIDE4KTtcbiAgICAgIHRoaXMuc3RyZXNzID0gTWF0aC5tYXgoMCwgdGhpcy5zdHJlc3MgLSAxMSk7XG4gICAgICB0aGlzLmNocm9uaWNMb2FkID0gTWF0aC5tYXgoMCwgdGhpcy5jaHJvbmljTG9hZCAqIDAuNDUgLSAzKTtcbiAgICAgIHRoaXMuYmVhbVZlbCArPSAwLjQyO1xuICAgICAgdGhpcy5zY29yZSArPSAxMjA7XG4gICAgICB0aGlzLmV2ZW50cy5wdXNoKHsgdHlwZTogJ3JlY292ZXJ5X2FjdGlvbicsIHg6IDAuNTUsIHk6IDAuNzIsIGxhYmVsOiAnU0xFRVAgXHUwMEI3IExPT1AgQ0xFQVJFRCcsIGNvbG9yOiAndGVhbCcgfSk7XG4gICAgfSBlbHNlIGlmIChhY3Rpb24gPT09ICdtb3ZlJykge1xuICAgICAgdGhpcy5jYWxtID0gTWF0aC5taW4oMTAwLCB0aGlzLmNhbG0gKyAxMyk7XG4gICAgICB0aGlzLnN0cmVzcyA9IE1hdGgubWF4KDAsIHRoaXMuc3RyZXNzIC0gMTYpO1xuICAgICAgdGhpcy5jYWZmZWluZVRpbWVyID0gMDtcbiAgICAgIHRoaXMuYmVhbVZlbCArPSAwLjQ4O1xuICAgICAgdGhpcy5zY29yZSArPSAxMjA7XG4gICAgICB0aGlzLmV2ZW50cy5wdXNoKHsgdHlwZTogJ3JlY292ZXJ5X2FjdGlvbicsIHg6IDAuNTUsIHk6IDAuNzIsIGxhYmVsOiAnTU9WRU1FTlQgXHUwMEI3IENPUlRJU09MIEJVUk5FRCcsIGNvbG9yOiAndGVhbCcgfSk7XG4gICAgfSBlbHNlIGlmIChhY3Rpb24gPT09ICdzb2NpYWwnKSB7XG4gICAgICB0aGlzLmNhbG0gPSBNYXRoLm1pbigxMDAsIHRoaXMuY2FsbSArIDE1KTtcbiAgICAgIHRoaXMuc3RyZXNzID0gTWF0aC5tYXgoMCwgdGhpcy5zdHJlc3MgLSA5KTtcbiAgICAgIHRoaXMuc29jaWFsU2hpZWxkVGltZXIgPSA1LjU7XG4gICAgICBjb25zdCBjbGVhcmVkID0gdGhpcy5ub3RpZmljYXRpb25zLmxlbmd0aDtcbiAgICAgIGlmIChjbGVhcmVkID4gMCkge1xuICAgICAgICB0aGlzLm5vdGlmaWNhdGlvbnMgPSBbXTtcbiAgICAgICAgdGhpcy5zdGF0cy5ub3RpZnNEaXNtaXNzZWQgKz0gY2xlYXJlZDtcbiAgICAgICAgdGhpcy5zY29yZSArPSBjbGVhcmVkICogNzU7XG4gICAgICB9XG4gICAgICB0aGlzLmJlYW1WZWwgKz0gMC4zNjtcbiAgICAgIHRoaXMuc2NvcmUgKz0gMTIwO1xuICAgICAgdGhpcy5ldmVudHMucHVzaCh7IHR5cGU6ICdyZWNvdmVyeV9hY3Rpb24nLCB4OiAwLjU1LCB5OiAwLjcyLCBsYWJlbDogJ1NPQ0lBTCBcdTAwQjcgQ0FMTSBTSElFTEQnLCBjb2xvcjogJ3RlYWwnIH0pO1xuICAgIH1cblxuICAgIHJldHVybiB0cnVlO1xuICB9XG5cbiAgZGlzbWlzc05vdGlmaWNhdGlvbihpZD86IG51bWJlcik6IGJvb2xlYW4ge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMubm90aWZpY2F0aW9ucy5sZW5ndGggPT09IDApIHJldHVybiBmYWxzZTtcbiAgICBjb25zdCBpZHggPSBpZCAhPT0gdW5kZWZpbmVkID8gdGhpcy5ub3RpZmljYXRpb25zLmZpbmRJbmRleCgobikgPT4gbi5pZCA9PT0gaWQpIDogMDtcbiAgICBpZiAoaWR4IDwgMCkgcmV0dXJuIGZhbHNlO1xuICAgIHRoaXMubm90aWZpY2F0aW9ucy5zcGxpY2UoaWR4LCAxKTtcbiAgICB0aGlzLnN0YXRzLm5vdGlmc0Rpc21pc3NlZCArPSAxO1xuICAgIHRoaXMuY2FsbSA9IE1hdGgubWluKDEwMCwgdGhpcy5jYWxtICsgNCk7XG4gICAgdGhpcy5zY29yZSArPSA4NTtcbiAgICB0aGlzLmV2ZW50cy5wdXNoKHsgdHlwZTogJ25vdGlmeV9kaXNtaXNzJywgeDogMC42NSwgeTogMC4yNSwgbGFiZWw6ICdQSU5HIFNJTEVOQ0VEICs4NScsIGNvbG9yOiAndGVhbCcgfSk7XG4gICAgcmV0dXJuIHRydWU7XG4gIH1cblxuICB0cmlnZ2VyQnJlYXRoVGFwKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG4gICAgaWYgKHRoaXMuYnJhaW5GcmVlemUpIHtcbiAgICAgIC8vIFRhcHBpbmcgYWxzbyBhZHZhbmNlcyBicmVhdGggaG9sZCBzbyBib3RoIGhvbGQgYW5kIHRhcCBmZWVsIHJlc3BvbnNpdmVcbiAgICAgIHRoaXMuYnJlYXRoSG9sZCA9IE1hdGgubWluKDEsIHRoaXMuYnJlYXRoSG9sZCArIDAuMzgpO1xuICAgICAgaWYgKHRoaXMuYnJlYXRoSG9sZCA+PSAxKSB7XG4gICAgICAgIHRoaXMuY29tcGxldGVEZWVwQnJlYXRoKHRydWUpO1xuICAgICAgfVxuICAgIH0gZWxzZSBpZiAodGhpcy5icmVhdGhDb29sZG93biA8PSAwKSB7XG4gICAgICB0aGlzLmNvbXBsZXRlRGVlcEJyZWF0aChmYWxzZSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBjb21wbGV0ZURlZXBCcmVhdGgoZnJvbUZyZWV6ZTogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMuc3RhdHMuYnJlYXRocyArPSAxO1xuICAgIHRoaXMuYnJlYXRoSG9sZCA9IDA7XG4gICAgdGhpcy5icmVhdGhDb29sZG93biA9IEJSRUFUSF9DT09MRE9XTjtcblxuICAgIGlmIChmcm9tRnJlZXplKSB7XG4gICAgICB0aGlzLmJyYWluRnJlZXplID0gZmFsc2U7XG4gICAgICB0aGlzLmZyZWV6ZVB1bHNlR3JhY2UgPSAyLjA7XG4gICAgICB0aGlzLnN0cmVzcyA9IE1hdGgubWF4KDIwLCB0aGlzLnN0cmVzcyAtIDMyKTtcbiAgICAgIHRoaXMuY2FsbSA9IE1hdGgubWluKDEwMCwgdGhpcy5jYWxtICsgMTYpO1xuICAgICAgdGhpcy5jaHJvbmljTG9hZCA9IE1hdGgubWF4KDAsIHRoaXMuY2hyb25pY0xvYWQgLSA2KTtcbiAgICAgIHRoaXMuc2NvcmUgKz0gMTgwO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnN0cmVzcyA9IE1hdGgubWF4KDAsIHRoaXMuc3RyZXNzIC0gMTYpO1xuICAgICAgdGhpcy5jYWxtID0gTWF0aC5taW4oMTAwLCB0aGlzLmNhbG0gKyAxMSk7XG4gICAgICB0aGlzLmNocm9uaWNMb2FkID0gTWF0aC5tYXgoMCwgdGhpcy5jaHJvbmljTG9hZCAtIDMpO1xuICAgICAgdGhpcy5zY29yZSArPSA5MDtcbiAgICB9XG5cbiAgICAvLyBQdXNoIGJhY2sgJiBzbG93IGluY29taW5nIHRocmVhdHMgc2xpZ2h0bHlcbiAgICBmb3IgKGNvbnN0IHAgb2YgdGhpcy5wdWxzZXMpIHtcbiAgICAgIGlmIChwLmlzVGhyZWF0KSB7XG4gICAgICAgIHAueSA9IE1hdGgubWF4KDAuMDUsIHAueSAtIDAuMTYpO1xuICAgICAgfVxuICAgIH1cblxuICAgIHRoaXMuYmVhbVZlbCArPSAwLjY1O1xuICAgIHRoaXMuZXZlbnRzLnB1c2goe1xuICAgICAgdHlwZTogJ2JyZWF0aF9yZWxlYXNlJyxcbiAgICAgIHg6IDAsXG4gICAgICB5OiAwLjcyLFxuICAgICAgbGFiZWw6IGZyb21GcmVlemUgPyAnREVFUCBCUkVBVEggXHUwMEI3IEZSRUVaRSBDTEVBUkVEJyA6ICdERUVQIEJSRUFUSCBcdTAwQjcgU1RBQklMSVpFRCcsXG4gICAgICBjb2xvcjogJ3RlYWwnLFxuICAgIH0pO1xuICB9XG5cbiAgc3RlcChkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgY2xhbXBlZER0ID0gTWF0aC5taW4oTWF0aC5tYXgoZHQsIDApLCAwLjA1KTtcblxuICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3RpdGxlJykge1xuICAgICAgLy8gR2VudGxlIGxpdmluZyBhdHRyYWN0IGFuaW1hdGlvbiBvbiB0aGUgZnVsY3J1bVxuICAgICAgdGhpcy5zdGF0cy5lbGFwc2VkICs9IGNsYW1wZWREdDtcbiAgICAgIHRoaXMuYmVhbUFuZ2xlID0gTWF0aC5zaW4odGhpcy5zdGF0cy5lbGFwc2VkICogMC45KSAqIDAuMTI7XG4gICAgICB0aGlzLnBsYXllclggPSBNYXRoLnNpbih0aGlzLnN0YXRzLmVsYXBzZWQgKiAwLjY1KSAqIDAuMzU7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICB0aGlzLnN0YXRzLmVsYXBzZWQgKz0gY2xhbXBlZER0O1xuXG4gICAgLy8gQ29vbGRvd25zICYgdGltZXJzXG4gICAgdGhpcy5jb29sZG93bnMuc2xlZXAgPSBNYXRoLm1heCgwLCB0aGlzLmNvb2xkb3ducy5zbGVlcCAtIGNsYW1wZWREdCk7XG4gICAgdGhpcy5jb29sZG93bnMubW92ZSA9IE1hdGgubWF4KDAsIHRoaXMuY29vbGRvd25zLm1vdmUgLSBjbGFtcGVkRHQpO1xuICAgIHRoaXMuY29vbGRvd25zLnNvY2lhbCA9IE1hdGgubWF4KDAsIHRoaXMuY29vbGRvd25zLnNvY2lhbCAtIGNsYW1wZWREdCk7XG4gICAgdGhpcy5icmVhdGhDb29sZG93biA9IE1hdGgubWF4KDAsIHRoaXMuYnJlYXRoQ29vbGRvd24gLSBjbGFtcGVkRHQpO1xuICAgIHRoaXMuY2FmZmVpbmVUaW1lciA9IE1hdGgubWF4KDAsIHRoaXMuY2FmZmVpbmVUaW1lciAtIGNsYW1wZWREdCk7XG4gICAgdGhpcy5zb2NpYWxTaGllbGRUaW1lciA9IE1hdGgubWF4KDAsIHRoaXMuc29jaWFsU2hpZWxkVGltZXIgLSBjbGFtcGVkRHQpO1xuICAgIHRoaXMuZnJlZXplUHVsc2VHcmFjZSA9IE1hdGgubWF4KDAsIHRoaXMuZnJlZXplUHVsc2VHcmFjZSAtIGNsYW1wZWREdCk7XG5cbiAgICAvLyBIYW5kbGUgRGVlcCBCcmVhdGggaG9sZFxuICAgIGlmICh0aGlzLmJyZWF0aEhlbGQpIHtcbiAgICAgIGlmICh0aGlzLmJyYWluRnJlZXplKSB7XG4gICAgICAgIHRoaXMuYnJlYXRoSG9sZCA9IE1hdGgubWluKDEsIHRoaXMuYnJlYXRoSG9sZCArIGNsYW1wZWREdCAvIDAuOTUpO1xuICAgICAgICBpZiAodGhpcy5icmVhdGhIb2xkID49IDEpIHtcbiAgICAgICAgICB0aGlzLmNvbXBsZXRlRGVlcEJyZWF0aCh0cnVlKTtcbiAgICAgICAgfVxuICAgICAgfSBlbHNlIGlmICh0aGlzLmJyZWF0aENvb2xkb3duIDw9IDApIHtcbiAgICAgICAgdGhpcy5jb21wbGV0ZURlZXBCcmVhdGgoZmFsc2UpO1xuICAgICAgfVxuICAgIH0gZWxzZSBpZiAodGhpcy5icmFpbkZyZWV6ZSkge1xuICAgICAgdGhpcy5icmVhdGhIb2xkID0gTWF0aC5tYXgoMCwgdGhpcy5icmVhdGhIb2xkIC0gY2xhbXBlZER0ICogMC40NSk7XG4gICAgfVxuXG4gICAgLy8gUGxheWVyIEZvY3VzIFJpbmcgbW92ZW1lbnQgKGNvbnRyb2xzIGludmVydCBkdXJpbmcgQnJhaW4gRnJlZXplISlcbiAgICBjb25zdCBpbnZlcnRTaWduID0gdGhpcy5icmFpbkZyZWV6ZSA/IC0xIDogMTtcbiAgICBjb25zdCBzcGVlZCA9IDEuOTU7XG4gICAgaWYgKHRoaXMucG9pbnRlclRhcmdldFggIT09IG51bGwpIHtcbiAgICAgIGNvbnN0IHRhcmdldCA9IHRoaXMucG9pbnRlclRhcmdldFggKiBpbnZlcnRTaWduO1xuICAgICAgY29uc3QgZGlmZiA9IHRhcmdldCAtIHRoaXMucGxheWVyWDtcbiAgICAgIHRoaXMucGxheWVyWCArPSBNYXRoLnNpZ24oZGlmZikgKiBNYXRoLm1pbihNYXRoLmFicyhkaWZmKSwgc3BlZWQgKiAyLjQgKiBjbGFtcGVkRHQpO1xuICAgIH0gZWxzZSBpZiAoTWF0aC5hYnModGhpcy5tb3ZlQXhpcykgPiAwLjA0KSB7XG4gICAgICB0aGlzLnBsYXllclggKz0gdGhpcy5tb3ZlQXhpcyAqIGludmVydFNpZ24gKiBzcGVlZCAqIGNsYW1wZWREdDtcbiAgICB9XG4gICAgdGhpcy5wbGF5ZXJYID0gTWF0aC5tYXgoLTAuODgsIE1hdGgubWluKDAuODgsIHRoaXMucGxheWVyWCkpO1xuXG4gICAgLy8gUGhhc2UgcHJvZ3Jlc3Npb24gKDEuLjMpXG4gICAgY29uc3QgbmV4dFBoYXNlID0gdGhpcy5sb29wUHJvZ3Jlc3MgPj0gNjYgPyAzIDogdGhpcy5sb29wUHJvZ3Jlc3MgPj0gMzMgPyAyIDogMTtcbiAgICBpZiAobmV4dFBoYXNlID4gdGhpcy5waGFzZSkge1xuICAgICAgdGhpcy5waGFzZSA9IG5leHRQaGFzZTtcbiAgICAgIHRoaXMuZXZlbnRzLnB1c2goe1xuICAgICAgICB0eXBlOiAncGhhc2VfdXAnLFxuICAgICAgICB4OiAwLFxuICAgICAgICB5OiAwLjM1LFxuICAgICAgICBsYWJlbDogdGhpcy5waGFzZSA9PT0gMiA/ICdQSEFTRSAyIFx1MDBCNyBDSFJPTklDIExPT1AnIDogJ1BIQVNFIDMgXHUwMEI3IERJR0lUQUwgT1ZFUkxPQUQnLFxuICAgICAgICBjb2xvcjogJ2FtYmVyJyxcbiAgICAgIH0pO1xuICAgIH1cblxuICAgIC8vIFN0cmVzcyAmIGNhbG0gY29udGludW91cyBkeW5hbWljc1xuICAgIGNvbnN0IGNhZmZlaW5lTXVsdCA9IHRoaXMuY2FmZmVpbmVUaW1lciA+IDAgPyAyLjE1IDogMS4wO1xuICAgIGNvbnN0IG5vdGlmQ291bnQgPSB0aGlzLm5vdGlmaWNhdGlvbnMubGVuZ3RoO1xuXG4gICAgLy8gQ2hyb25pYyBjb3J0aXNvbCBmZWVkYmFjayBsb29wOiBoaWdoIGNocm9uaWNMb2FkIGFjY2VsZXJhdGVzIHN0cmVzcyByaXNlXG4gICAgY29uc3QgY2hyb25pY0RyaWZ0ID0gKDAuOSArIHRoaXMucGhhc2UgKiAwLjU1ICsgdGhpcy5jaHJvbmljTG9hZCAqIDAuMTYpICogKHRoaXMuY2FmZmVpbmVUaW1lciA+IDAgPyAxLjM1IDogMS4wKTtcbiAgICBjb25zdCBub3RpZlN0cmVzcyA9IG5vdGlmQ291bnQgKiAxLjg1O1xuICAgIGNvbnN0IG5vdGlmQ2FsbURyYWluID0gbm90aWZDb3VudCAqIDIuNjtcblxuICAgIC8vIE5hdHVyYWwgY2FsbSBkZWNheSAoZmFzdGVyIHVuZGVyIGNhZmZlaW5lIG9yIGhpZ2ggc3RyZXNzKVxuICAgIGNvbnN0IGNhbG1EZWNheSA9ICgxLjY1ICsgKHRoaXMuc3RyZXNzID4gNjUgPyAxLjMgOiAwKSkgKiBjYWZmZWluZU11bHQgKyBub3RpZkNhbG1EcmFpbjtcblxuICAgIC8vIFNsaWdodCBleGVjdXRpdmUgc2VsZi1yZWd1bGF0aW9uIHdoZW4gY2FsbSBkb21pbmF0ZXNcbiAgICBjb25zdCBzZWxmUmVndWxhdGlvbiA9IHRoaXMuY2FsbSA+IDYwICYmICF0aGlzLmJyYWluRnJlZXplID8gMS4xNSA6IDA7XG5cbiAgICB0aGlzLnN0cmVzcyA9IE1hdGgubWF4KDAsIE1hdGgubWluKDEwMCwgdGhpcy5zdHJlc3MgKyAoY2hyb25pY0RyaWZ0ICsgbm90aWZTdHJlc3MgLSBzZWxmUmVndWxhdGlvbikgKiBjbGFtcGVkRHQpKTtcbiAgICB0aGlzLmNhbG0gPSBNYXRoLm1heCgwLCBNYXRoLm1pbigxMDAsIHRoaXMuY2FsbSAtIGNhbG1EZWNheSAqIGNsYW1wZWREdCkpO1xuICAgIHRoaXMuY2hyb25pY0xvYWQgPSBNYXRoLm1heCgwLCB0aGlzLmNocm9uaWNMb2FkIC0gMC4zNSAqIGNsYW1wZWREdCk7XG5cbiAgICAvLyBDaGVjayBCcmFpbiBGcmVlemUgdHJpZ2dlciBhdCBtYXggc3RyZXNzXG4gICAgaWYgKHRoaXMuc3RyZXNzID49IDk5LjUgJiYgIXRoaXMuYnJhaW5GcmVlemUgJiYgdGhpcy5mcmVlemVQdWxzZUdyYWNlIDw9IDApIHtcbiAgICAgIHRoaXMuYnJhaW5GcmVlemUgPSB0cnVlO1xuICAgICAgdGhpcy5icmVhdGhIb2xkID0gMDtcbiAgICAgIHRoaXMuZXZlbnRzLnB1c2goe1xuICAgICAgICB0eXBlOiAnYnJhaW5fZnJlZXplJyxcbiAgICAgICAgeDogMCxcbiAgICAgICAgeTogMC40NSxcbiAgICAgICAgbGFiZWw6ICdCUkFJTiBGUkVFWkUgXHUwMEI3IENPTlRST0xTIElOVkVSVEVEIScsXG4gICAgICAgIGNvbG9yOiAnY3JpbXNvbicsXG4gICAgICB9KTtcbiAgICB9XG5cbiAgICAvLyBUdW5uZWwgdmlzaW9uIHNtb290aGx5IHRyYWNrcyBoaWdoIHN0cmVzcyAoPiA1MiUpXG4gICAgY29uc3QgdGFyZ2V0VHVubmVsID0gdGhpcy5icmFpbkZyZWV6ZVxuICAgICAgPyAwLjkyXG4gICAgICA6IE1hdGgubWF4KDAsIE1hdGgubWluKDAuODUsICh0aGlzLnN0cmVzcyAtIDUyKSAvIDQ4KSk7XG4gICAgdGhpcy50dW5uZWxWaXNpb24gKz0gKHRhcmdldFR1bm5lbCAtIHRoaXMudHVubmVsVmlzaW9uKSAqIE1hdGgubWluKDEsIGNsYW1wZWREdCAqIDUpO1xuXG4gICAgLy8gU3Bhd24gdGhyZWF0c1xuICAgIHRoaXMuc3Bhd25UaW1lciAtPSBjbGFtcGVkRHQ7XG4gICAgaWYgKHRoaXMuc3Bhd25UaW1lciA8PSAwKSB7XG4gICAgICB0aGlzLnNwYXduVGhyZWF0UHVsc2UoKTtcbiAgICAgIGNvbnN0IGJhc2VJbnRlcnZhbCA9IHRoaXMucGhhc2UgPT09IDEgPyAxLjY1IDogdGhpcy5waGFzZSA9PT0gMiA/IDEuMzIgOiAxLjA4O1xuICAgICAgdGhpcy5zcGF3blRpbWVyID0gYmFzZUludGVydmFsICogKDAuODIgKyB0aGlzLnJhbmQoKSAqIDAuMzYpO1xuICAgIH1cblxuICAgIC8vIFNwYXduIHBhcmFzeW1wYXRoZXRpYyByZWNvdmVyeSBvcmJzXG4gICAgdGhpcy5yZWNvdmVyeU9yYlRpbWVyIC09IGNsYW1wZWREdDtcbiAgICBpZiAodGhpcy5yZWNvdmVyeU9yYlRpbWVyIDw9IDApIHtcbiAgICAgIHRoaXMuc3Bhd25SZWNvdmVyeU9yYigpO1xuICAgICAgdGhpcy5yZWNvdmVyeU9yYlRpbWVyID0gKHRoaXMucGhhc2UgPT09IDEgPyAyLjggOiAyLjU1KSAqICgwLjg1ICsgdGhpcy5yYW5kKCkgKiAwLjMpO1xuICAgIH1cblxuICAgIC8vIFNwYXduIHBob25lIG5vdGlmaWNhdGlvbnNcbiAgICBpZiAodGhpcy5zb2NpYWxTaGllbGRUaW1lciA8PSAwKSB7XG4gICAgICB0aGlzLm5vdGlmVGltZXIgLT0gY2xhbXBlZER0O1xuICAgICAgaWYgKHRoaXMubm90aWZUaW1lciA8PSAwKSB7XG4gICAgICAgIGlmICh0aGlzLm5vdGlmaWNhdGlvbnMubGVuZ3RoIDwgMikge1xuICAgICAgICAgIHRoaXMuc3Bhd25Ob3RpZmljYXRpb24oKTtcbiAgICAgICAgfVxuICAgICAgICB0aGlzLm5vdGlmVGltZXIgPSAodGhpcy5waGFzZSA9PT0gMSA/IDkuNSA6IHRoaXMucGhhc2UgPT09IDIgPyA3LjggOiA2LjQpICogKDAuODUgKyB0aGlzLnJhbmQoKSAqIDAuMyk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gQWdlIG5vdGlmaWNhdGlvbnMgKGF1dG8tZXhwaXJlIGFmdGVyIDEycyBhZnRlciBkcmFpbmluZyBjYWxtKVxuICAgIGZvciAobGV0IGkgPSB0aGlzLm5vdGlmaWNhdGlvbnMubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IG4gPSB0aGlzLm5vdGlmaWNhdGlvbnNbaV07XG4gICAgICBuLmFnZSArPSBjbGFtcGVkRHQ7XG4gICAgICBpZiAobi5hZ2UgPj0gbi5tYXhBZ2UpIHtcbiAgICAgICAgdGhpcy5ub3RpZmljYXRpb25zLnNwbGljZShpLCAxKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBVcGRhdGUgc3luYXB0aWMgcHVsc2VzICYgY2hlY2sgaW50ZXJjZXB0aW9uIC8gcGFuIGltcGFjdFxuICAgIGNvbnN0IGNhdGNoSGFsZldpZHRoID0gMC4xNzU7XG4gICAgZm9yIChsZXQgaSA9IHRoaXMucHVsc2VzLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCBwID0gdGhpcy5wdWxzZXNbaV07XG4gICAgICBwLmFnZSArPSBjbGFtcGVkRHQ7XG4gICAgICBwLnkgKz0gcC52eSAqIGNsYW1wZWREdDtcblxuICAgICAgLy8gU3VidGxlIHNpbnVzb2lkYWwgbmV1cmFsIGRyaWZ0IGZvciBhbGFybXMvcmVjb3Zlcnkgb3Jic1xuICAgICAgaWYgKHAua2luZCA9PT0gJ2FsYXJtJykge1xuICAgICAgICBwLnggKz0gTWF0aC5zaW4ocC5hZ2UgKiA0LjUgKyBwLnBoYXNlT2Zmc2V0KSAqIDAuMTggKiBjbGFtcGVkRHQ7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBwLnggKz0gcC52eCAqIGNsYW1wZWREdDtcbiAgICAgIH1cbiAgICAgIHAueCA9IE1hdGgubWF4KC0wLjg4LCBNYXRoLm1pbigwLjg4LCBwLngpKTtcblxuICAgICAgLy8gQ2hlY2sgaW50ZXJjZXB0aW9uIGJ5IHBsYXllciBGb2N1cyBSaW5nXG4gICAgICBpZiAoTWF0aC5hYnMocC55IC0gdGhpcy5wbGF5ZXJZKSA8IDAuMDY4ICYmIE1hdGguYWJzKHAueCAtIHRoaXMucGxheWVyWCkgPCBjYXRjaEhhbGZXaWR0aCkge1xuICAgICAgICBpZiAocC5pc1RocmVhdCkge1xuICAgICAgICAgIHRoaXMuaGFuZGxlVGhyZWF0RGVmbGVjdChwKTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICB0aGlzLmhhbmRsZVJlY292ZXJ5Q2F0Y2gocCk7XG4gICAgICAgIH1cbiAgICAgICAgdGhpcy5wdWxzZXMuc3BsaWNlKGksIDEpO1xuICAgICAgICBjb250aW51ZTtcbiAgICAgIH1cblxuICAgICAgLy8gQ2hlY2sgaW1wYWN0IG9uIHRoZSBCYWxhbmNlIFNjYWxlIHBhbnNcbiAgICAgIGlmIChwLnkgPj0gMC44NCkge1xuICAgICAgICBpZiAocC5pc1RocmVhdCkge1xuICAgICAgICAgIHRoaXMuaGFuZGxlVGhyZWF0SW1wYWN0KHApO1xuICAgICAgICB9XG4gICAgICAgIHRoaXMucHVsc2VzLnNwbGljZShpLCAxKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBGdWxjcnVtIGJlYW0gcGh5c2ljcyAoZGFtcGVkIHNwcmluZyB0b3dhcmQgdGFyZ2V0IHRpbHQpXG4gICAgLy8gTmVnYXRpdmUgYW5nbGUgPSBsZWZ0IHBhbiAoc3RyZXNzKSBkcm9wcyBkb3duOyBQb3NpdGl2ZSA9IHJpZ2h0IHBhbiAoY2FsbSkgc3RlYWR5L2Zhdm9yZWRcbiAgICBjb25zdCBiYWxhbmNlRGVsdGEgPSAodGhpcy5jYWxtIC0gdGhpcy5zdHJlc3MpIC8gMTAwOyAvLyAtMS4uKzFcbiAgICBjb25zdCB0YXJnZXRBbmdsZSA9IE1hdGgubWF4KC0wLjM2LCBNYXRoLm1pbigwLjI4LCBiYWxhbmNlRGVsdGEgKiAwLjQyKSk7XG4gICAgY29uc3Qgc3ByaW5nSyA9IDIyLjA7XG4gICAgY29uc3QgZGFtcGluZyA9IDUuNjtcbiAgICBjb25zdCBhY2NlbCA9ICh0YXJnZXRBbmdsZSAtIHRoaXMuYmVhbUFuZ2xlKSAqIHNwcmluZ0sgLSB0aGlzLmJlYW1WZWwgKiBkYW1waW5nO1xuICAgIHRoaXMuYmVhbVZlbCArPSBhY2NlbCAqIGNsYW1wZWREdDtcbiAgICB0aGlzLmJlYW1BbmdsZSA9IE1hdGgubWF4KC0wLjQ0LCBNYXRoLm1pbigwLjM2LCB0aGlzLmJlYW1BbmdsZSArIHRoaXMuYmVhbVZlbCAqIGNsYW1wZWREdCkpO1xuXG4gICAgLy8gTG9vcC1CcmVhayBFcXVpbGlicml1bSBQcm9ncmVzcyAmIFJlc2lsaWVuY2VcbiAgICBpZiAoIXRoaXMuYnJhaW5GcmVlemUgJiYgdGhpcy5zdHJlc3MgPD0gNTIgJiYgdGhpcy5jYWxtID49IDQyKSB7XG4gICAgICAvLyBTdHJvbmcgdGVhbCBlcXVpbGlicml1bSB6b25lIVxuICAgICAgY29uc3QgcmF0ZSA9IHRoaXMuc3RyZXNzIDw9IDM2ICYmIHRoaXMuY2FsbSA+PSA2MCA/IDUuNiA6IDMuODtcbiAgICAgIHRoaXMubG9vcFByb2dyZXNzID0gTWF0aC5taW4oMTAwLCB0aGlzLmxvb3BQcm9ncmVzcyArIHJhdGUgKiBjbGFtcGVkRHQpO1xuICAgICAgdGhpcy5zY29yZSArPSAyNCAqIGNsYW1wZWREdDtcbiAgICB9IGVsc2UgaWYgKCF0aGlzLmJyYWluRnJlZXplICYmIHRoaXMuc3RyZXNzIDw9IDY2ICYmIHRoaXMuY2FsbSA+PSAyOCkge1xuICAgICAgdGhpcy5sb29wUHJvZ3Jlc3MgPSBNYXRoLm1pbigxMDAsIHRoaXMubG9vcFByb2dyZXNzICsgMS4zNSAqIGNsYW1wZWREdCk7XG4gICAgfVxuXG4gICAgLy8gUmVzaWxpZW5jZSBkcmFpbnMgd2hlbiBzdHJlc3MgaXMgY3JpdGljYWxseSBoaWdoIG9yIEJyYWluIEZyZWV6ZSBpcyB1bnJlc29sdmVkXG4gICAgaWYgKHRoaXMuYnJhaW5GcmVlemUpIHtcbiAgICAgIHRoaXMucmVzaWxpZW5jZSA9IE1hdGgubWF4KDAsIHRoaXMucmVzaWxpZW5jZSAtIDguNSAqIGNsYW1wZWREdCk7XG4gICAgfSBlbHNlIGlmICh0aGlzLnN0cmVzcyA+PSA5MCkge1xuICAgICAgdGhpcy5yZXNpbGllbmNlID0gTWF0aC5tYXgoMCwgdGhpcy5yZXNpbGllbmNlIC0gNS4yICogY2xhbXBlZER0KTtcbiAgICB9IGVsc2UgaWYgKHRoaXMuc3RyZXNzIDw9IDQwICYmIHRoaXMuY2FsbSA+PSA1NSkge1xuICAgICAgdGhpcy5yZXNpbGllbmNlID0gTWF0aC5taW4oMTAwLCB0aGlzLnJlc2lsaWVuY2UgKyAyLjIgKiBjbGFtcGVkRHQpO1xuICAgIH1cblxuICAgIC8vIFdpbiAvIExvc3MgY2hlY2tzXG4gICAgaWYgKHRoaXMubG9vcFByb2dyZXNzID49IDEwMCkge1xuICAgICAgdGhpcy5zY3JlZW4gPSAnZ2FtZW92ZXInO1xuICAgICAgdGhpcy5vdXRjb21lID0gJ3dpbic7XG4gICAgICB0aGlzLnNjb3JlICs9IDUwMDtcbiAgICAgIHRoaXMuZXZlbnRzLnB1c2goeyB0eXBlOiAnd2luJywgeDogMCwgeTogMC41LCBsYWJlbDogJ0NPUlRJU09MIExPT1AgQlJPS0VOIScsIGNvbG9yOiAndGVhbCcgfSk7XG4gICAgfSBlbHNlIGlmICh0aGlzLnJlc2lsaWVuY2UgPD0gMCkge1xuICAgICAgdGhpcy5zY3JlZW4gPSAnZ2FtZW92ZXInO1xuICAgICAgdGhpcy5vdXRjb21lID0gJ2xvc3MnO1xuICAgICAgdGhpcy5ldmVudHMucHVzaCh7IHR5cGU6ICdsb3NzJywgeDogMCwgeTogMC41LCBsYWJlbDogJ1NZTVBBVEhFVElDIEJVUk5PVVQnLCBjb2xvcjogJ2NyaW1zb24nIH0pO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgc3Bhd25UaHJlYXRQdWxzZSgpOiB2b2lkIHtcbiAgICBjb25zdCByb2xsID0gdGhpcy5yYW5kKCk7XG4gICAgbGV0IGtpbmQ6IFB1bHNlS2luZCA9ICdzYWJlcnRvb3RoJztcbiAgICBpZiAodGhpcy5waGFzZSA+PSAyICYmIHJvbGwgPiAwLjc4KSB7XG4gICAgICBraW5kID0gJ2NhZmZlaW5lJztcbiAgICB9IGVsc2UgaWYgKHJvbGwgPiAwLjQyKSB7XG4gICAgICBraW5kID0gJ2FsYXJtJztcbiAgICB9XG5cbiAgICAvLyBUaHJlYXRzIGJpYXMgdG93YXJkIHRoZSBsZWZ0L2NlbnRlciBzeW1wYXRoZXRpYyBwYXRod2F5c1xuICAgIGNvbnN0IHggPSAtMC44ICsgdGhpcy5yYW5kKCkgKiAxLjQ4O1xuICAgIGNvbnN0IHNwZWVkQmFzZSA9XG4gICAgICBraW5kID09PSAnc2FiZXJ0b290aCcgPyAwLjM4IDoga2luZCA9PT0gJ2NhZmZlaW5lJyA/IDAuMzQgOiAwLjI1O1xuICAgIGNvbnN0IHBoYXNlQm9vc3QgPSAxICsgKHRoaXMucGhhc2UgLSAxKSAqIDAuMTQ7XG5cbiAgICB0aGlzLnB1bHNlcy5wdXNoKHtcbiAgICAgIGlkOiB0aGlzLm5leHRJZCsrLFxuICAgICAga2luZCxcbiAgICAgIGlzVGhyZWF0OiB0cnVlLFxuICAgICAgeCxcbiAgICAgIHk6IDAuMDYsXG4gICAgICB2eDogKHRoaXMucmFuZCgpIC0gMC41KSAqIDAuMDgsXG4gICAgICB2eTogc3BlZWRCYXNlICogcGhhc2VCb29zdCxcbiAgICAgIHJhZGl1czogMC4wNTUsXG4gICAgICBhZ2U6IDAsXG4gICAgICBwaGFzZU9mZnNldDogdGhpcy5yYW5kKCkgKiBNYXRoLlBJICogMixcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgc3Bhd25SZWNvdmVyeU9yYigpOiB2b2lkIHtcbiAgICBjb25zdCBraW5kczogUHVsc2VLaW5kW10gPSBbJ3NsZWVwJywgJ21vdmUnLCAnc29jaWFsJ107XG4gICAgY29uc3Qga2luZCA9IGtpbmRzW01hdGguZmxvb3IodGhpcy5yYW5kKCkgKiBraW5kcy5sZW5ndGgpXTtcbiAgICAvLyBSZWNvdmVyeSBvcmJzIGJpYXMgc2xpZ2h0bHkgdG93YXJkIGNlbnRlci9yaWdodCBwcmVmcm9udGFsIHBhdGh3YXlzXG4gICAgY29uc3QgeCA9IC0wLjYyICsgdGhpcy5yYW5kKCkgKiAxLjQyO1xuICAgIHRoaXMucHVsc2VzLnB1c2goe1xuICAgICAgaWQ6IHRoaXMubmV4dElkKyssXG4gICAgICBraW5kLFxuICAgICAgaXNUaHJlYXQ6IGZhbHNlLFxuICAgICAgeCxcbiAgICAgIHk6IDAuMDYsXG4gICAgICB2eDogKHRoaXMucmFuZCgpIC0gMC41KSAqIDAuMDYsXG4gICAgICB2eTogMC4yNCArIHRoaXMucmFuZCgpICogMC4wNSxcbiAgICAgIHJhZGl1czogMC4wNTgsXG4gICAgICBhZ2U6IDAsXG4gICAgICBwaGFzZU9mZnNldDogdGhpcy5yYW5kKCkgKiBNYXRoLlBJICogMixcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgc3Bhd25Ob3RpZmljYXRpb24oKTogdm9pZCB7XG4gICAgY29uc3QgdHBsID0gTk9USUZJQ0FUSU9OX1BPT0xbTWF0aC5mbG9vcih0aGlzLnJhbmQoKSAqIE5PVElGSUNBVElPTl9QT09MLmxlbmd0aCldO1xuICAgIHRoaXMubm90aWZpY2F0aW9ucy5wdXNoKHtcbiAgICAgIGlkOiB0aGlzLm5leHRJZCsrLFxuICAgICAgdGl0bGU6IHRwbC50aXRsZSxcbiAgICAgIHN1YnRpdGxlOiB0cGwuc3VidGl0bGUsXG4gICAgICBhZ2U6IDAsXG4gICAgICBtYXhBZ2U6IDEyLFxuICAgIH0pO1xuICAgIHRoaXMuZXZlbnRzLnB1c2goe1xuICAgICAgdHlwZTogJ25vdGlmeV9zcGF3bicsXG4gICAgICB4OiAwLjcyLFxuICAgICAgeTogMC4yMixcbiAgICAgIGxhYmVsOiB0cGwudGl0bGUsXG4gICAgICBjb2xvcjogJ2FtYmVyJyxcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgaGFuZGxlVGhyZWF0RGVmbGVjdChwOiBTeW5hcHRpY1B1bHNlKTogdm9pZCB7XG4gICAgdGhpcy5zdGF0cy5kZWZsZWN0ZWQgKz0gMTtcbiAgICBpZiAocC5raW5kID09PSAnc2FiZXJ0b290aCcpIHtcbiAgICAgIHRoaXMuc3RyZXNzID0gTWF0aC5tYXgoMCwgdGhpcy5zdHJlc3MgLSA0KTtcbiAgICAgIHRoaXMuc2NvcmUgKz0gMTEwO1xuICAgICAgdGhpcy5sb29wUHJvZ3Jlc3MgPSBNYXRoLm1pbigxMDAsIHRoaXMubG9vcFByb2dyZXNzICsgMS44KTtcbiAgICAgIHRoaXMuZXZlbnRzLnB1c2goeyB0eXBlOiAnZGVmbGVjdCcsIHg6IHAueCwgeTogcC55LCBsYWJlbDogJ0FDVVRFIFNQSUtFIERFRkxFQ1RFRCcsIGNvbG9yOiAndGVhbCcgfSk7XG4gICAgfSBlbHNlIGlmIChwLmtpbmQgPT09ICdhbGFybScpIHtcbiAgICAgIHRoaXMuc3RyZXNzID0gTWF0aC5tYXgoMCwgdGhpcy5zdHJlc3MgLSA1KTtcbiAgICAgIHRoaXMuY2hyb25pY0xvYWQgPSBNYXRoLm1heCgwLCB0aGlzLmNocm9uaWNMb2FkIC0gNCk7XG4gICAgICB0aGlzLnNjb3JlICs9IDE1MDtcbiAgICAgIHRoaXMubG9vcFByb2dyZXNzID0gTWF0aC5taW4oMTAwLCB0aGlzLmxvb3BQcm9ncmVzcyArIDIuOCk7XG4gICAgICB0aGlzLmV2ZW50cy5wdXNoKHsgdHlwZTogJ2RlZmxlY3QnLCB4OiBwLngsIHk6IHAueSwgbGFiZWw6ICdBTEFSTSBMT09QIEJST0tFTicsIGNvbG9yOiAndGVhbCcgfSk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuc2NvcmUgKz0gMTQwO1xuICAgICAgdGhpcy5sb29wUHJvZ3Jlc3MgPSBNYXRoLm1pbigxMDAsIHRoaXMubG9vcFByb2dyZXNzICsgMi4yKTtcbiAgICAgIHRoaXMuZXZlbnRzLnB1c2goeyB0eXBlOiAnZGVmbGVjdCcsIHg6IHAueCwgeTogcC55LCBsYWJlbDogJ0NBRkZFSU5FIEJMT0NLRUQnLCBjb2xvcjogJ3RlYWwnIH0pO1xuICAgIH1cbiAgICB0aGlzLmJlYW1WZWwgKz0gMC4yMjtcbiAgfVxuXG4gIHByaXZhdGUgaGFuZGxlVGhyZWF0SW1wYWN0KHA6IFN5bmFwdGljUHVsc2UpOiB2b2lkIHtcbiAgICBpZiAocC5raW5kID09PSAnc2FiZXJ0b290aCcpIHtcbiAgICAgIHRoaXMuc3RyZXNzID0gTWF0aC5taW4oMTAwLCB0aGlzLnN0cmVzcyArIDE1KTtcbiAgICAgIHRoaXMuY2FsbSA9IE1hdGgubWF4KDAsIHRoaXMuY2FsbSAtIDUpO1xuICAgICAgdGhpcy5iZWFtVmVsIC09IDAuNTU7XG4gICAgICB0aGlzLmV2ZW50cy5wdXNoKHsgdHlwZTogJ3N0cmVzc19oaXQnLCB4OiAtMC41LCB5OiAwLjc4LCBsYWJlbDogJ0FEUkVOQUxJTkUgQlVSU1QgKzE1JywgY29sb3I6ICdhbWJlcicgfSk7XG4gICAgfSBlbHNlIGlmIChwLmtpbmQgPT09ICdhbGFybScpIHtcbiAgICAgIHRoaXMuc3RyZXNzID0gTWF0aC5taW4oMTAwLCB0aGlzLnN0cmVzcyArIDEyKTtcbiAgICAgIHRoaXMuY2hyb25pY0xvYWQgPSBNYXRoLm1pbig0MCwgdGhpcy5jaHJvbmljTG9hZCArIDcpO1xuICAgICAgdGhpcy5jYWxtID0gTWF0aC5tYXgoMCwgdGhpcy5jYWxtIC0gNik7XG4gICAgICB0aGlzLmJlYW1WZWwgLT0gMC40ODtcbiAgICAgIHRoaXMuZXZlbnRzLnB1c2goeyB0eXBlOiAnc3RyZXNzX2hpdCcsIHg6IC0wLjUsIHk6IDAuNzgsIGxhYmVsOiAnQ0hST05JQyBDT1JUSVNPTCArTE9PUCcsIGNvbG9yOiAnY3JpbXNvbicgfSk7XG4gICAgfSBlbHNlIGlmIChwLmtpbmQgPT09ICdjYWZmZWluZScpIHtcbiAgICAgIHRoaXMuY2FmZmVpbmVUaW1lciA9IDUuNTtcbiAgICAgIHRoaXMuc3RyZXNzID0gTWF0aC5taW4oMTAwLCB0aGlzLnN0cmVzcyArIDkpO1xuICAgICAgdGhpcy5iZWFtVmVsIC09IDAuMzU7XG4gICAgICB0aGlzLmV2ZW50cy5wdXNoKHsgdHlwZTogJ2NhZmZlaW5lX3N0YXJ0JywgeDogLTAuMzUsIHk6IDAuNzYsIGxhYmVsOiAnQ0FGRkVJTkUgU1BJS0UgXHUwMEI3IEZBU1QgREVDQVkhJywgY29sb3I6ICdhbWJlcicgfSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBoYW5kbGVSZWNvdmVyeUNhdGNoKHA6IFN5bmFwdGljUHVsc2UpOiB2b2lkIHtcbiAgICB0aGlzLnN0YXRzLnJlY292ZXJpZXMgKz0gMTtcbiAgICB0aGlzLnNjb3JlICs9IDEzNTtcbiAgICB0aGlzLmxvb3BQcm9ncmVzcyA9IE1hdGgubWluKDEwMCwgdGhpcy5sb29wUHJvZ3Jlc3MgKyAyLjYpO1xuICAgIHRoaXMuYmVhbVZlbCArPSAwLjM4O1xuXG4gICAgaWYgKHAua2luZCA9PT0gJ3NsZWVwJykge1xuICAgICAgdGhpcy5jYWxtID0gTWF0aC5taW4oMTAwLCB0aGlzLmNhbG0gKyAxNik7XG4gICAgICB0aGlzLnN0cmVzcyA9IE1hdGgubWF4KDAsIHRoaXMuc3RyZXNzIC0gOSk7XG4gICAgICB0aGlzLmNocm9uaWNMb2FkID0gTWF0aC5tYXgoMCwgdGhpcy5jaHJvbmljTG9hZCAtIDYpO1xuICAgICAgdGhpcy5ldmVudHMucHVzaCh7IHR5cGU6ICdyZWNvdmVyeV9jYXRjaCcsIHg6IHAueCwgeTogcC55LCBsYWJlbDogJ1NMRUVQIFx1MDBCNyArQ0FMTScsIGNvbG9yOiAndGVhbCcgfSk7XG4gICAgfSBlbHNlIGlmIChwLmtpbmQgPT09ICdtb3ZlJykge1xuICAgICAgdGhpcy5jYWxtID0gTWF0aC5taW4oMTAwLCB0aGlzLmNhbG0gKyAxMyk7XG4gICAgICB0aGlzLnN0cmVzcyA9IE1hdGgubWF4KDAsIHRoaXMuc3RyZXNzIC0gMTMpO1xuICAgICAgdGhpcy5jYWZmZWluZVRpbWVyID0gTWF0aC5tYXgoMCwgdGhpcy5jYWZmZWluZVRpbWVyIC0gMy41KTtcbiAgICAgIHRoaXMuZXZlbnRzLnB1c2goeyB0eXBlOiAncmVjb3ZlcnlfY2F0Y2gnLCB4OiBwLngsIHk6IHAueSwgbGFiZWw6ICdNT1ZFTUVOVCBcdTAwQjcgLVNUUkVTUycsIGNvbG9yOiAndGVhbCcgfSk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuY2FsbSA9IE1hdGgubWluKDEwMCwgdGhpcy5jYWxtICsgMTUpO1xuICAgICAgdGhpcy5zdHJlc3MgPSBNYXRoLm1heCgwLCB0aGlzLnN0cmVzcyAtIDgpO1xuICAgICAgaWYgKHRoaXMubm90aWZpY2F0aW9ucy5sZW5ndGggPiAwKSB7XG4gICAgICAgIHRoaXMubm90aWZpY2F0aW9ucy5zaGlmdCgpO1xuICAgICAgICB0aGlzLnN0YXRzLm5vdGlmc0Rpc21pc3NlZCArPSAxO1xuICAgICAgfVxuICAgICAgdGhpcy5ldmVudHMucHVzaCh7IHR5cGU6ICdyZWNvdmVyeV9jYXRjaCcsIHg6IHAueCwgeTogcC55LCBsYWJlbDogJ1NPQ0lBTCBcdTAwQjcgSEFSTU9OWScsIGNvbG9yOiAndGVhbCcgfSk7XG4gICAgfVxuICB9XG5cbiAgZ2V0U25hcHNob3QoKTogR2FtZVN0YXRlU25hcHNob3Qge1xuICAgIHJldHVybiB7XG4gICAgICBzY3JlZW46IHRoaXMuc2NyZWVuLFxuICAgICAgb3V0Y29tZTogdGhpcy5vdXRjb21lLFxuICAgICAgc2NvcmU6IE1hdGgucm91bmQodGhpcy5zY29yZSksXG4gICAgICBsaXZlczogTWF0aC5jZWlsKCh0aGlzLnJlc2lsaWVuY2UgLyAxMDApICogMyksXG4gICAgICBzdHJlc3M6IE1hdGgucm91bmQodGhpcy5zdHJlc3MpLFxuICAgICAgY2FsbTogTWF0aC5yb3VuZCh0aGlzLmNhbG0pLFxuICAgICAgY2hyb25pY0xvYWQ6IE1hdGgucm91bmQodGhpcy5jaHJvbmljTG9hZCksXG4gICAgICBsb29wUHJvZ3Jlc3M6IE1hdGgucm91bmQodGhpcy5sb29wUHJvZ3Jlc3MpLFxuICAgICAgcmVzaWxpZW5jZTogTWF0aC5yb3VuZCh0aGlzLnJlc2lsaWVuY2UpLFxuICAgICAgcGhhc2U6IHRoaXMucGhhc2UsXG4gICAgICBiZWFtQW5nbGU6IE51bWJlcih0aGlzLmJlYW1BbmdsZS50b0ZpeGVkKDMpKSxcbiAgICAgIGJyYWluRnJlZXplOiB0aGlzLmJyYWluRnJlZXplLFxuICAgICAgY29udHJvbHNJbnZlcnRlZDogdGhpcy5icmFpbkZyZWV6ZSxcbiAgICAgIGJyZWF0aEhvbGQ6IE51bWJlcih0aGlzLmJyZWF0aEhvbGQudG9GaXhlZCgyKSksXG4gICAgICBjYWZmZWluZVRpbWVyOiBOdW1iZXIodGhpcy5jYWZmZWluZVRpbWVyLnRvRml4ZWQoMSkpLFxuICAgICAgc29jaWFsU2hpZWxkVGltZXI6IE51bWJlcih0aGlzLnNvY2lhbFNoaWVsZFRpbWVyLnRvRml4ZWQoMSkpLFxuICAgICAgdHVubmVsVmlzaW9uOiBOdW1iZXIodGhpcy50dW5uZWxWaXNpb24udG9GaXhlZCgyKSksXG4gICAgICBhY3RpdmVOb3RpZmljYXRpb25zOiB0aGlzLm5vdGlmaWNhdGlvbnMubGVuZ3RoLFxuICAgICAgc3RhdHM6IHsgLi4udGhpcy5zdGF0cyB9LFxuICAgICAgcGxheWVyOiB7XG4gICAgICAgIHg6IE51bWJlcih0aGlzLnBsYXllclgudG9GaXhlZCgzKSksXG4gICAgICAgIHk6IHRoaXMucGxheWVyWSxcbiAgICAgIH0sXG4gICAgfTtcbiAgfVxufVxuIiwgImltcG9ydCB7IEFDVElPTl9DT09MRE9XTlMsIEJSRUFUSF9DT09MRE9XTiwgdHlwZSBOZXVyYWxTaW11bGF0aW9uIH0gZnJvbSAnLi9zaW11bGF0aW9uJztcbmltcG9ydCB0eXBlIHsgUmVjb3ZlcnlBY3Rpb25JZCB9IGZyb20gJy4vdHlwZXMnO1xuXG5leHBvcnQgaW50ZXJmYWNlIEh1ZENhbGxiYWNrcyB7XG4gIG9uU3RhcnQ6ICgpID0+IHZvaWQ7XG4gIG9uUmVzdGFydDogKCkgPT4gdm9pZDtcbiAgb25UcmlnZ2VyQWN0aW9uOiAoYWN0aW9uOiBSZWNvdmVyeUFjdGlvbklkKSA9PiB2b2lkO1xuICBvbkJyZWF0aERvd246ICgpID0+IHZvaWQ7XG4gIG9uQnJlYXRoVXA6ICgpID0+IHZvaWQ7XG4gIG9uRGlzbWlzc05vdGlmOiAoaWQ6IG51bWJlcikgPT4gdm9pZDtcbiAgb25Ub2dnbGVNdXRlOiAoKSA9PiBib29sZWFuO1xufVxuXG5jb25zdCBQSEFTRV9OQU1FUyA9IFtcbiAgJ1BIQVNFIDEgXHUwMEI3IEFDVVRFIEFMQVJNJyxcbiAgJ1BIQVNFIDIgXHUwMEI3IENIUk9OSUMgTE9PUCcsXG4gICdQSEFTRSAzIFx1MDBCNyBESUdJVEFMIE9WRVJMT0FEJyxcbl07XG5cbmV4cG9ydCBjbGFzcyBIdWRDb250cm9sbGVyIHtcbiAgcHJpdmF0ZSBodWRUb3A6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGh1ZEJvdHRvbTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgc3RhdHVzU3RyaXA6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIG5vdGlmTGF5ZXI6IEhUTUxFbGVtZW50O1xuXG4gIHByaXZhdGUgdGl0bGVPdmVybGF5OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbmRPdmVybGF5OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbmRQYW5lbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuU3RhcnQ6IEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGJ0blJlc3RhcnQ6IEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGJ0bk11dGU6IEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIHByaXZhdGUgc3RyZXNzVmFsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBzdHJlc3NCYXI6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGNocm9uaWNWYWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGxvb3BWYWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGxvb3BCYXI6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHBoYXNlUGlsbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgc2NvcmVWYWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGNhbG1WYWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGNhbG1CYXI6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHJlc1BpcHM6IEhUTUxFbGVtZW50W107XG5cbiAgcHJpdmF0ZSBhY3Rpb25CdG5zOiBSZWNvcmQ8UmVjb3ZlcnlBY3Rpb25JZCwgeyBidG46IEhUTUxCdXR0b25FbGVtZW50OyBjZDogSFRNTEVsZW1lbnQgfT47XG4gIHByaXZhdGUgYnJlYXRoQnRuOiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBicmVhdGhDZDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgYnJlYXRoUHJvZzogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgYnJlYXRoVGl0bGU6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGJyZWF0aFN1YjogSFRNTEVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBlbmRFeWVicm93OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbmRUaXRsZTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZW5kRGVzYzogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgc3RhdFNjb3JlOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBzdGF0RGVmbGVjdGVkOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBzdGF0UmVjb3ZlcmllczogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgc3RhdEJyZWF0aHM6IEhUTUxFbGVtZW50O1xuXG4gIHByaXZhdGUgbGFzdFNjcmVlbiA9ICcnO1xuICBwcml2YXRlIGxhc3ROb3RpZktleSA9ICcnO1xuICBwcml2YXRlIGxhc3RDaGlwS2V5ID0gJyc7XG4gIHByaXZhdGUgaXNDb2Fyc2UgPSBmYWxzZTtcblxuICBjb25zdHJ1Y3Rvcihwcml2YXRlIGNhbGxiYWNrczogSHVkQ2FsbGJhY2tzKSB7XG4gICAgdGhpcy5pc0NvYXJzZSA9XG4gICAgICB0eXBlb2Ygd2luZG93ICE9PSAndW5kZWZpbmVkJyAmJlxuICAgICAgd2luZG93Lm1hdGNoTWVkaWE/LignKHBvaW50ZXI6IGNvYXJzZSknKS5tYXRjaGVzO1xuXG4gICAgdGhpcy5odWRUb3AgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXRvcCcpITtcbiAgICB0aGlzLmh1ZEJvdHRvbSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtYm90dG9tJykhO1xuICAgIHRoaXMuc3RhdHVzU3RyaXAgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3RhdHVzLXN0cmlwJykhO1xuICAgIHRoaXMubm90aWZMYXllciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdub3RpZi1sYXllcicpITtcblxuICAgIHRoaXMudGl0bGVPdmVybGF5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RpdGxlLW92ZXJsYXknKSE7XG4gICAgdGhpcy5lbmRPdmVybGF5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2VuZC1vdmVybGF5JykhO1xuICAgIHRoaXMuZW5kUGFuZWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZW5kLXBhbmVsJykhO1xuICAgIHRoaXMuYnRuU3RhcnQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXN0YXJ0JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gICAgdGhpcy5idG5SZXN0YXJ0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1yZXN0YXJ0JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gICAgdGhpcy5idG5NdXRlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1tdXRlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgICB0aGlzLnN0cmVzc1ZhbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtc3RyZXNzLXZhbCcpITtcbiAgICB0aGlzLnN0cmVzc0JhciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtc3RyZXNzLWJhcicpITtcbiAgICB0aGlzLmNocm9uaWNWYWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWNocm9uaWMtdmFsJykhO1xuICAgIHRoaXMubG9vcFZhbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtbG9vcC12YWwnKSE7XG4gICAgdGhpcy5sb29wQmFyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1sb29wLWJhcicpITtcbiAgICB0aGlzLnBoYXNlUGlsbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtcGhhc2UtcGlsbCcpITtcbiAgICB0aGlzLnNjb3JlVmFsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1zY29yZS12YWwnKSE7XG4gICAgdGhpcy5jYWxtVmFsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1jYWxtLXZhbCcpITtcbiAgICB0aGlzLmNhbG1CYXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWNhbG0tYmFyJykhO1xuICAgIHRoaXMucmVzUGlwcyA9IFtcbiAgICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdyZXMtcGlwLTAnKSEsXG4gICAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncmVzLXBpcC0xJykhLFxuICAgICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3Jlcy1waXAtMicpISxcbiAgICBdO1xuXG4gICAgdGhpcy5hY3Rpb25CdG5zID0ge1xuICAgICAgc2xlZXA6IHtcbiAgICAgICAgYnRuOiBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXNsZWVwJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQsXG4gICAgICAgIGNkOiBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY2Qtc2xlZXAnKSEsXG4gICAgICB9LFxuICAgICAgbW92ZToge1xuICAgICAgICBidG46IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tbW92ZScpIGFzIEhUTUxCdXR0b25FbGVtZW50LFxuICAgICAgICBjZDogZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NkLW1vdmUnKSEsXG4gICAgICB9LFxuICAgICAgc29jaWFsOiB7XG4gICAgICAgIGJ0bjogZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1zb2NpYWwnKSBhcyBIVE1MQnV0dG9uRWxlbWVudCxcbiAgICAgICAgY2Q6IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjZC1zb2NpYWwnKSEsXG4gICAgICB9LFxuICAgIH07XG5cbiAgICB0aGlzLmJyZWF0aEJ0biA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tYnJlYXRoJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gICAgdGhpcy5icmVhdGhDZCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjZC1icmVhdGgnKSE7XG4gICAgdGhpcy5icmVhdGhQcm9nID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2JyZWF0aC1wcm9ncmVzcycpITtcbiAgICB0aGlzLmJyZWF0aFRpdGxlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2JyZWF0aC10aXRsZScpITtcbiAgICB0aGlzLmJyZWF0aFN1YiA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdicmVhdGgtc3ViJykhO1xuXG4gICAgdGhpcy5lbmRFeWVicm93ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2VuZC1leWVicm93JykhO1xuICAgIHRoaXMuZW5kVGl0bGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZW5kLXRpdGxlJykhO1xuICAgIHRoaXMuZW5kRGVzYyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdlbmQtZGVzYycpITtcbiAgICB0aGlzLnN0YXRTY29yZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdGF0LXNjb3JlJykhO1xuICAgIHRoaXMuc3RhdERlZmxlY3RlZCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdGF0LWRlZmxlY3RlZCcpITtcbiAgICB0aGlzLnN0YXRSZWNvdmVyaWVzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N0YXQtcmVjb3ZlcmllcycpITtcbiAgICB0aGlzLnN0YXRCcmVhdGhzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N0YXQtYnJlYXRocycpITtcblxuICAgIHRoaXMuYXBwbHlEZXZpY2VDb3B5KCk7XG4gICAgdGhpcy5iaW5kRXZlbnRzKCk7XG4gIH1cblxuICBwcml2YXRlIGFwcGx5RGV2aWNlQ29weSgpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMuaXNDb2Fyc2UpIHJldHVybjtcbiAgICBjb25zdCBjb250cm9scyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0aXRsZS1jb250cm9scycpO1xuICAgIGlmIChjb250cm9scykge1xuICAgICAgY29udHJvbHMuaW5uZXJIVE1MID0gYFxuICAgICAgICA8ZGl2IGNsYXNzPVwiY29udHJvbC1pdGVtXCI+PHN0cm9uZz5EcmFnIFN0YWJpbGl6ZXI8L3N0cm9uZz5TbGlkZSB0aHVtYiB0byBkZWZsZWN0IHN0cmVzcyAmYW1wOyBjYXRjaCBjYWxtIG9yYnM8L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cImNvbnRyb2wtaXRlbVwiPjxzdHJvbmc+UmVjb3ZlcnkgTm9kZXM8L3N0cm9uZz5UYXAgU2xlZXAsIE1vdmVtZW50ICZhbXA7IFNvY2lhbCBidXR0b25zIGJlbG93PC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJjb250cm9sLWl0ZW1cIj48c3Ryb25nPkRlZXAgQnJlYXRoPC9zdHJvbmc+SG9sZCBCcmVhdGhlIGJ1dHRvbiB0byBjYWxtIHNwaWtlcyAmYW1wOyBjbGVhciBGcmVlemU8L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cImNvbnRyb2wtaXRlbVwiPjxzdHJvbmc+UGhvbmUgUGluZ3M8L3N0cm9uZz5UYXAgZ2xvd2luZyBhbGVydHMgYmVmb3JlIHRoZXkgZHJhaW4gY2FsbTwvZGl2PlxuICAgICAgYDtcbiAgICB9XG4gICAgdGhpcy5hY3Rpb25CdG5zLnNsZWVwLmJ0bi5xdWVyeVNlbGVjdG9yKCcuYnRuLXRpdGxlJykhLnRleHRDb250ZW50ID0gJ1NMRUVQJztcbiAgICB0aGlzLmFjdGlvbkJ0bnMubW92ZS5idG4ucXVlcnlTZWxlY3RvcignLmJ0bi10aXRsZScpIS50ZXh0Q29udGVudCA9ICdNT1ZFTUVOVCc7XG4gICAgdGhpcy5hY3Rpb25CdG5zLnNvY2lhbC5idG4ucXVlcnlTZWxlY3RvcignLmJ0bi10aXRsZScpIS50ZXh0Q29udGVudCA9ICdTT0NJQUwnO1xuICAgIHRoaXMuYnJlYXRoVGl0bGUudGV4dENvbnRlbnQgPSAnQlJFQVRIRSc7XG4gIH1cblxuICBwcml2YXRlIGJpbmRFdmVudHMoKTogdm9pZCB7XG4gICAgdGhpcy5idG5TdGFydC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIGlmICghdGhpcy5idG5TdGFydC5kaXNhYmxlZCkgdGhpcy5jYWxsYmFja3Mub25TdGFydCgpO1xuICAgIH0pO1xuICAgIHRoaXMuYnRuUmVzdGFydC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY2FsbGJhY2tzLm9uUmVzdGFydCgpKTtcblxuICAgIHRoaXMuYnRuTXV0ZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIGNvbnN0IG11dGVkID0gdGhpcy5jYWxsYmFja3Mub25Ub2dnbGVNdXRlKCk7XG4gICAgICB0aGlzLnNldE11dGVJY29uKG11dGVkKTtcbiAgICB9KTtcblxuICAgIChbJ3NsZWVwJywgJ21vdmUnLCAnc29jaWFsJ10gYXMgUmVjb3ZlcnlBY3Rpb25JZFtdKS5mb3JFYWNoKChpZCkgPT4ge1xuICAgICAgdGhpcy5hY3Rpb25CdG5zW2lkXS5idG4uYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCAoZSkgPT4ge1xuICAgICAgICBlLnN0b3BQcm9wYWdhdGlvbigpO1xuICAgICAgICB0aGlzLmNhbGxiYWNrcy5vblRyaWdnZXJBY3Rpb24oaWQpO1xuICAgICAgfSk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJyZWF0aEJ0bi5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIChlKSA9PiB7XG4gICAgICBlLnN0b3BQcm9wYWdhdGlvbigpO1xuICAgICAgdGhpcy5jYWxsYmFja3Mub25CcmVhdGhEb3duKCk7XG4gICAgfSk7XG4gICAgY29uc3QgcmVsZWFzZUJyZWF0aCA9ICgpID0+IHRoaXMuY2FsbGJhY2tzLm9uQnJlYXRoVXAoKTtcbiAgICB0aGlzLmJyZWF0aEJ0bi5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVydXAnLCByZWxlYXNlQnJlYXRoKTtcbiAgICB0aGlzLmJyZWF0aEJ0bi5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVybGVhdmUnLCByZWxlYXNlQnJlYXRoKTtcbiAgICB0aGlzLmJyZWF0aEJ0bi5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyY2FuY2VsJywgcmVsZWFzZUJyZWF0aCk7XG4gIH1cblxuICBzZXRSZWFkeSgpOiB2b2lkIHtcbiAgICB0aGlzLmJ0blN0YXJ0LmRpc2FibGVkID0gZmFsc2U7XG4gICAgdGhpcy5idG5TdGFydC50ZXh0Q29udGVudCA9ICdTVEFSVCBCQUxBTkNFJztcbiAgfVxuXG4gIHNldE11dGVJY29uKG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy5idG5NdXRlLnRleHRDb250ZW50ID0gbXV0ZWQgPyAnXHVEODNEXHVERDA3JyA6ICdcdUQ4M0RcdUREMEEnO1xuICB9XG5cbiAgc3luYyhzaW06IE5ldXJhbFNpbXVsYXRpb24pOiB2b2lkIHtcbiAgICAvLyBTY3JlZW4gdHJhbnNpdGlvbnNcbiAgICBpZiAoc2ltLnNjcmVlbiAhPT0gdGhpcy5sYXN0U2NyZWVuKSB7XG4gICAgICB0aGlzLmxhc3RTY3JlZW4gPSBzaW0uc2NyZWVuO1xuICAgICAgY29uc3QgcGxheWluZyA9IHNpbS5zY3JlZW4gPT09ICdwbGF5aW5nJztcbiAgICAgIHRoaXMuaHVkVG9wLmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsICFwbGF5aW5nKTtcbiAgICAgIHRoaXMuaHVkQm90dG9tLmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsICFwbGF5aW5nKTtcbiAgICAgIHRoaXMudGl0bGVPdmVybGF5LmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsIHNpbS5zY3JlZW4gIT09ICd0aXRsZScpO1xuICAgICAgdGhpcy5lbmRPdmVybGF5LmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsIHNpbS5zY3JlZW4gIT09ICdnYW1lb3ZlcicpO1xuXG4gICAgICBpZiAoc2ltLnNjcmVlbiA9PT0gJ2dhbWVvdmVyJykge1xuICAgICAgICB0aGlzLnJlbmRlckVuZFN1bW1hcnkoc2ltKTtcbiAgICAgIH1cbiAgICAgIGlmICghcGxheWluZykge1xuICAgICAgICB0aGlzLnN0YXR1c1N0cmlwLmlubmVySFRNTCA9ICcnO1xuICAgICAgICB0aGlzLm5vdGlmTGF5ZXIuaW5uZXJIVE1MID0gJyc7XG4gICAgICAgIHRoaXMubGFzdENoaXBLZXkgPSAnJztcbiAgICAgICAgdGhpcy5sYXN0Tm90aWZLZXkgPSAnJztcbiAgICAgIH1cbiAgICB9XG5cbiAgICBpZiAoc2ltLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG5cbiAgICAvLyBUb3AgbWV0ZXJzXG4gICAgY29uc3Qgc3RyZXNzUGN0ID0gTWF0aC5yb3VuZChzaW0uc3RyZXNzKTtcbiAgICBjb25zdCBjYWxtUGN0ID0gTWF0aC5yb3VuZChzaW0uY2FsbSk7XG4gICAgY29uc3QgbG9vcFBjdCA9IE1hdGgucm91bmQoc2ltLmxvb3BQcm9ncmVzcyk7XG5cbiAgICB0aGlzLnN0cmVzc1ZhbC50ZXh0Q29udGVudCA9IGAke3N0cmVzc1BjdH0lYDtcbiAgICB0aGlzLnN0cmVzc0Jhci5zdHlsZS53aWR0aCA9IGAke3N0cmVzc1BjdH0lYDtcbiAgICB0aGlzLmNocm9uaWNWYWwudGV4dENvbnRlbnQgPSBgTG9vcDogJHtNYXRoLnJvdW5kKHNpbS5jaHJvbmljTG9hZCl9YDtcblxuICAgIHRoaXMubG9vcFZhbC50ZXh0Q29udGVudCA9IGAke2xvb3BQY3R9JWA7XG4gICAgdGhpcy5sb29wQmFyLnN0eWxlLndpZHRoID0gYCR7bG9vcFBjdH0lYDtcbiAgICB0aGlzLnBoYXNlUGlsbC50ZXh0Q29udGVudCA9IFBIQVNFX05BTUVTW01hdGgubWluKDIsIHNpbS5waGFzZSAtIDEpXTtcbiAgICB0aGlzLnNjb3JlVmFsLnRleHRDb250ZW50ID0gYFNDT1JFICR7TWF0aC5yb3VuZChzaW0uc2NvcmUpfWA7XG5cbiAgICB0aGlzLmNhbG1WYWwudGV4dENvbnRlbnQgPSBgJHtjYWxtUGN0fSVgO1xuICAgIHRoaXMuY2FsbUJhci5zdHlsZS53aWR0aCA9IGAke2NhbG1QY3R9JWA7XG5cbiAgICAvLyAzIFJlc2lsaWVuY2UgcGlwc1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgMzsgaSsrKSB7XG4gICAgICBjb25zdCBzZWdTdGFydCA9IGkgKiAzMy4zMztcbiAgICAgIGNvbnN0IGZpbGwgPSBNYXRoLm1heCgwLCBNYXRoLm1pbigxMDAsICgoc2ltLnJlc2lsaWVuY2UgLSBzZWdTdGFydCkgLyAzMy4zMykgKiAxMDApKTtcbiAgICAgIHRoaXMucmVzUGlwc1tpXS5zdHlsZS53aWR0aCA9IGAke2ZpbGx9JWA7XG4gICAgICB0aGlzLnJlc1BpcHNbaV0uc3R5bGUuYmFja2dyb3VuZCA9IHNpbS5yZXNpbGllbmNlIDwgMzUgPyAnI2ZmM2I0ZScgOiAnIzE0ZTNjOSc7XG4gICAgfVxuXG4gICAgLy8gUmVjb3ZlcnkgYWN0aW9uIGNvb2xkb3duc1xuICAgIChbJ3NsZWVwJywgJ21vdmUnLCAnc29jaWFsJ10gYXMgUmVjb3ZlcnlBY3Rpb25JZFtdKS5mb3JFYWNoKChpZCkgPT4ge1xuICAgICAgY29uc3QgY2QgPSBzaW0uY29vbGRvd25zW2lkXTtcbiAgICAgIGNvbnN0IG1heENkID0gQUNUSU9OX0NPT0xET1dOU1tpZF07XG4gICAgICBjb25zdCByYXRpbyA9IE1hdGgubWF4KDAsIE1hdGgubWluKDEsIGNkIC8gbWF4Q2QpKTtcbiAgICAgIHRoaXMuYWN0aW9uQnRuc1tpZF0uYnRuLmRpc2FibGVkID0gY2QgPiAwO1xuICAgICAgdGhpcy5hY3Rpb25CdG5zW2lkXS5jZC5zdHlsZS50cmFuc2Zvcm0gPSBgc2NhbGVZKCR7cmF0aW99KWA7XG4gICAgfSk7XG5cbiAgICAvLyBEZWVwIEJyZWF0aCBidXR0b24gc3RhdGVcbiAgICBpZiAoc2ltLmJyYWluRnJlZXplKSB7XG4gICAgICB0aGlzLmJyZWF0aEJ0bi5kaXNhYmxlZCA9IGZhbHNlO1xuICAgICAgdGhpcy5icmVhdGhCdG4uY2xhc3NMaXN0LmFkZCgndXJnZW50Jyk7XG4gICAgICB0aGlzLmJyZWF0aENkLnN0eWxlLnRyYW5zZm9ybSA9ICdzY2FsZVkoMCknO1xuICAgICAgdGhpcy5icmVhdGhQcm9nLnN0eWxlLndpZHRoID0gYCR7TWF0aC5yb3VuZChzaW0uYnJlYXRoSG9sZCAqIDEwMCl9JWA7XG4gICAgICB0aGlzLmJyZWF0aFRpdGxlLnRleHRDb250ZW50ID0gdGhpcy5pc0NvYXJzZSA/ICdIT0xEIEJSRUFUSEUhJyA6ICdIT0xEIFtTUEFDRV0hJztcbiAgICAgIHRoaXMuYnJlYXRoU3ViLnRleHRDb250ZW50ID0gJ0NsZWFyIEJyYWluIEZyZWV6ZSc7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuYnJlYXRoQnRuLmNsYXNzTGlzdC5yZW1vdmUoJ3VyZ2VudCcpO1xuICAgICAgdGhpcy5icmVhdGhQcm9nLnN0eWxlLndpZHRoID0gJzAlJztcbiAgICAgIGNvbnN0IHJhdGlvID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oMSwgc2ltLmJyZWF0aENvb2xkb3duIC8gQlJFQVRIX0NPT0xET1dOKSk7XG4gICAgICB0aGlzLmJyZWF0aEJ0bi5kaXNhYmxlZCA9IHNpbS5icmVhdGhDb29sZG93biA+IDA7XG4gICAgICB0aGlzLmJyZWF0aENkLnN0eWxlLnRyYW5zZm9ybSA9IGBzY2FsZVkoJHtyYXRpb30pYDtcbiAgICAgIHRoaXMuYnJlYXRoVGl0bGUudGV4dENvbnRlbnQgPSB0aGlzLmlzQ29hcnNlID8gJ0JSRUFUSEUnIDogJ1tTUEFDRV0gQlJFQVRIRSc7XG4gICAgICB0aGlzLmJyZWF0aFN1Yi50ZXh0Q29udGVudCA9IHNpbS5icmVhdGhDb29sZG93biA+IDAgPyBgJHtzaW0uYnJlYXRoQ29vbGRvd24udG9GaXhlZCgxKX1zYCA6ICdTdGFiaWxpemUgRnVsY3J1bSc7XG4gICAgfVxuXG4gICAgLy8gU3RhdHVzIGNoaXBzXG4gICAgY29uc3QgY2hpcHM6IEFycmF5PHsgdGV4dDogc3RyaW5nOyBjbHM6IHN0cmluZyB9PiA9IFtdO1xuICAgIGlmIChzaW0uYnJhaW5GcmVlemUpIHtcbiAgICAgIGNoaXBzLnB1c2goeyB0ZXh0OiAnQlJBSU4gRlJFRVpFIFx1MDBCNyBDT05UUk9MUyBJTlZFUlRFRCcsIGNsczogJ3N0YXR1cy1jaGlwIGZyZWV6ZScgfSk7XG4gICAgfVxuICAgIGlmIChzaW0uY2FmZmVpbmVUaW1lciA+IDApIHtcbiAgICAgIGNoaXBzLnB1c2goeyB0ZXh0OiBgQ0FGRkVJTkUgU1BJS0UgJHtzaW0uY2FmZmVpbmVUaW1lci50b0ZpeGVkKDEpfXNgLCBjbHM6ICdzdGF0dXMtY2hpcCcgfSk7XG4gICAgfVxuICAgIGlmIChzaW0uY2hyb25pY0xvYWQgPj0gMTUpIHtcbiAgICAgIGNoaXBzLnB1c2goeyB0ZXh0OiAnQ0hST05JQyBDT1JUSVNPTCBMT09QJywgY2xzOiAnc3RhdHVzLWNoaXAnIH0pO1xuICAgIH1cbiAgICBpZiAoc2ltLnNvY2lhbFNoaWVsZFRpbWVyID4gMCkge1xuICAgICAgY2hpcHMucHVzaCh7IHRleHQ6IGBTT0NJQUwgU0hJRUxEICR7c2ltLnNvY2lhbFNoaWVsZFRpbWVyLnRvRml4ZWQoMSl9c2AsIGNsczogJ3N0YXR1cy1jaGlwIHRlYWwnIH0pO1xuICAgIH1cbiAgICBpZiAoIXNpbS5icmFpbkZyZWV6ZSAmJiBzaW0uc3RyZXNzIDw9IDQ1ICYmIHNpbS5jYWxtID49IDUwKSB7XG4gICAgICBjaGlwcy5wdXNoKHsgdGV4dDogJ1RFQUwgRVFVSUxJQlJJVU0gXHUwMEI3IENIQVJHSU5HJywgY2xzOiAnc3RhdHVzLWNoaXAgdGVhbCcgfSk7XG4gICAgfVxuXG4gICAgY29uc3QgY2hpcEtleSA9IGNoaXBzLm1hcCgoYykgPT4gYy50ZXh0KS5qb2luKCd8Jyk7XG4gICAgaWYgKGNoaXBLZXkgIT09IHRoaXMubGFzdENoaXBLZXkpIHtcbiAgICAgIHRoaXMubGFzdENoaXBLZXkgPSBjaGlwS2V5O1xuICAgICAgdGhpcy5zdGF0dXNTdHJpcC5pbm5lckhUTUwgPSBjaGlwc1xuICAgICAgICAubWFwKChjKSA9PiBgPHNwYW4gY2xhc3M9XCIke2MuY2xzfVwiPiR7Yy50ZXh0fTwvc3Bhbj5gKVxuICAgICAgICAuam9pbignJyk7XG4gICAgfVxuXG4gICAgLy8gRmxvYXRpbmcgcGhvbmUgbm90aWZpY2F0aW9uc1xuICAgIGNvbnN0IG5vdGlmS2V5ID0gc2ltLm5vdGlmaWNhdGlvbnMubWFwKChuKSA9PiBuLmlkKS5qb2luKCcsJyk7XG4gICAgaWYgKG5vdGlmS2V5ICE9PSB0aGlzLmxhc3ROb3RpZktleSkge1xuICAgICAgdGhpcy5sYXN0Tm90aWZLZXkgPSBub3RpZktleTtcbiAgICAgIHRoaXMubm90aWZMYXllci5pbm5lckhUTUwgPSAnJztcbiAgICAgIGZvciAoY29uc3QgbiBvZiBzaW0ubm90aWZpY2F0aW9ucykge1xuICAgICAgICBjb25zdCBlbCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2J1dHRvbicpO1xuICAgICAgICBlbC50eXBlID0gJ2J1dHRvbic7XG4gICAgICAgIGVsLmNsYXNzTmFtZSA9ICdwaG9uZS1ub3RpZic7XG4gICAgICAgIGVsLmlubmVySFRNTCA9IGBcbiAgICAgICAgICA8c3BhbiBjbGFzcz1cIm5vdGlmLWRvdFwiPjwvc3Bhbj5cbiAgICAgICAgICA8c3BhbiBjbGFzcz1cIm5vdGlmLWJvZHlcIj5cbiAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwibm90aWYtdGl0bGVcIj4ke24udGl0bGV9PC9zcGFuPlxuICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJub3RpZi1zdWJcIj4ke24uc3VidGl0bGV9PC9zcGFuPlxuICAgICAgICAgIDwvc3Bhbj5cbiAgICAgICAgICA8c3BhbiBjbGFzcz1cIm5vdGlmLWRpc21pc3NcIj4ke3RoaXMuaXNDb2Fyc2UgPyAnVEFQJyA6ICdYJ308L3NwYW4+XG4gICAgICAgIGA7XG4gICAgICAgIGVsLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgKGUpID0+IHtcbiAgICAgICAgICBlLnN0b3BQcm9wYWdhdGlvbigpO1xuICAgICAgICAgIHRoaXMuY2FsbGJhY2tzLm9uRGlzbWlzc05vdGlmKG4uaWQpO1xuICAgICAgICB9KTtcbiAgICAgICAgdGhpcy5ub3RpZkxheWVyLmFwcGVuZENoaWxkKGVsKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHJlbmRlckVuZFN1bW1hcnkoc2ltOiBOZXVyYWxTaW11bGF0aW9uKTogdm9pZCB7XG4gICAgY29uc3Qgd29uID0gc2ltLm91dGNvbWUgPT09ICd3aW4nO1xuICAgIHRoaXMuZW5kUGFuZWwuY2xhc3NMaXN0LnRvZ2dsZSgnYnVybm91dCcsICF3b24pO1xuICAgIHRoaXMuZW5kRXllYnJvdy50ZXh0Q29udGVudCA9IHdvbiA/ICdFcXVpbGlicml1bSBSZXN0b3JlZCcgOiAnQW15Z2RhbGEgT3ZlcmRyaXZlJztcbiAgICB0aGlzLmVuZFRpdGxlLnRleHRDb250ZW50ID0gd29uID8gJ0xPT1AgQlJPS0VOJyA6ICdCVVJOT1VUJztcbiAgICB0aGlzLmVuZERlc2MudGV4dENvbnRlbnQgPSB3b25cbiAgICAgID8gJ1lvdSByZWd1bGF0ZWQgc3ltcGF0aGV0aWMgc3Bpa2VzIGFuZCByZXN0b3JlZCBleGVjdXRpdmUgcHJlZnJvbnRhbCBjYWxtLCBicmVha2luZyB0aGUgY2hyb25pYyBjb3J0aXNvbCBmZWVkYmFjayBsb29wLidcbiAgICAgIDogJ0Nocm9uaWMgY29ydGlzb2wgYWxhcm1zIG92ZXJ3aGVsbWVkIHByZWZyb250YWwgaW50ZWdyaXR5LiBVc2UgRGVlcCBCcmVhdGggYW5kIHBhcmFzeW1wYXRoZXRpYyByZWNvdmVyeSB0byByZXNldCB0aGUgbG9vcC4nO1xuXG4gICAgdGhpcy5zdGF0U2NvcmUudGV4dENvbnRlbnQgPSBTdHJpbmcoTWF0aC5yb3VuZChzaW0uc2NvcmUpKTtcbiAgICB0aGlzLnN0YXREZWZsZWN0ZWQudGV4dENvbnRlbnQgPSBTdHJpbmcoc2ltLnN0YXRzLmRlZmxlY3RlZCk7XG4gICAgdGhpcy5zdGF0UmVjb3Zlcmllcy50ZXh0Q29udGVudCA9IFN0cmluZyhzaW0uc3RhdHMucmVjb3Zlcmllcyk7XG4gICAgdGhpcy5zdGF0QnJlYXRocy50ZXh0Q29udGVudCA9IFN0cmluZyhzaW0uc3RhdHMuYnJlYXRocyk7XG4gIH1cbn1cbiIsICJpbXBvcnQgUGhhc2VyIGZyb20gJ3BoYXNlcic7XG5pbXBvcnQgdHlwZSB7IE5ldXJhbEF1ZGlvIH0gZnJvbSAnLi4vYXVkaW8nO1xuaW1wb3J0IHR5cGUgeyBIdWRDb250cm9sbGVyIH0gZnJvbSAnLi4vaHVkJztcbmltcG9ydCB0eXBlIHsgTmV1cmFsU2ltdWxhdGlvbiB9IGZyb20gJy4uL3NpbXVsYXRpb24nO1xuaW1wb3J0IHR5cGUgeyBQdWxzZUtpbmQsIFNpbUV2ZW50IH0gZnJvbSAnLi4vdHlwZXMnO1xuXG5pbnRlcmZhY2UgRmxvYXRpbmdUZXh0SXRlbSB7XG4gIHRleHQ6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICB2eTogbnVtYmVyO1xuICBsaWZlOiBudW1iZXI7XG4gIG1heExpZmU6IG51bWJlcjtcbn1cblxuaW50ZXJmYWNlIEJ1cnN0UGFydGljbGUge1xuICB4OiBudW1iZXI7XG4gIHk6IG51bWJlcjtcbiAgdng6IG51bWJlcjtcbiAgdnk6IG51bWJlcjtcbiAgcmFkaXVzOiBudW1iZXI7XG4gIGNvbG9yOiBudW1iZXI7XG4gIGxpZmU6IG51bWJlcjtcbiAgbWF4TGlmZTogbnVtYmVyO1xufVxuXG5pbnRlcmZhY2UgQnJlYXRoV2F2ZSB7XG4gIHJhZGl1czogbnVtYmVyO1xuICBtYXhSYWRpdXM6IG51bWJlcjtcbiAgYWxwaGE6IG51bWJlcjtcbn1cblxuY29uc3QgU1BSSVRFX0tFWVM6IFJlY29yZDxQdWxzZUtpbmQsIHN0cmluZz4gPSB7XG4gIHNhYmVydG9vdGg6ICdzdHJlc3Nfc2FiZXJ0b290aCcsXG4gIGFsYXJtOiAnc3RyZXNzX2FsYXJtJyxcbiAgY2FmZmVpbmU6ICdjYWZmZWluZV9zcGlrZScsXG4gIHNsZWVwOiAncmVjb3Zlcnlfc2xlZXAnLFxuICBtb3ZlOiAncmVjb3ZlcnlfbW92ZScsXG4gIHNvY2lhbDogJ3JlY292ZXJ5X3NvY2lhbCcsXG59O1xuXG5leHBvcnQgY2xhc3MgTmV1cmFsU2NlbmUgZXh0ZW5kcyBQaGFzZXIuU2NlbmUge1xuICBwcml2YXRlIHNpbSE6IE5ldXJhbFNpbXVsYXRpb247XG4gIHByaXZhdGUgYXVkaW8hOiBOZXVyYWxBdWRpbztcbiAgcHJpdmF0ZSBodWQhOiBIdWRDb250cm9sbGVyO1xuXG4gIC8vIExheW91dCBnZW9tZXRyeSAodXBkYXRlZCBvbiBjcmVhdGUgKyByZXNpemUpXG4gIHByaXZhdGUgdmlld1cgPSAxMjgwO1xuICBwcml2YXRlIHZpZXdIID0gNzIwO1xuICBwcml2YXRlIHBsYXlMZWZ0ID0gMTgwO1xuICBwcml2YXRlIHBsYXlSaWdodCA9IDExMDA7XG4gIHByaXZhdGUgcGxheVRvcCA9IDkwO1xuICBwcml2YXRlIHBsYXlCb3R0b20gPSA2MDA7XG4gIHByaXZhdGUgZnVsY3J1bVggPSA2NDA7XG4gIHByaXZhdGUgZnVsY3J1bVkgPSA1MDA7XG4gIHByaXZhdGUgYmVhbUhhbGZMZW4gPSAyMjA7XG4gIHByaXZhdGUgc3ByaXRlU2NhbGUgPSAwLjI0O1xuXG4gIC8vIERpc3BsYXkgb2JqZWN0c1xuICBwcml2YXRlIGJnSW1hZ2UhOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHByaXZhdGUgY2lyY3VpdEdmeCE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBzY2FsZUdmeCE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBmeEdmeCE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSB2aWduZXR0ZUdmeCE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcblxuICBwcml2YXRlIGFteWdkYWxhU3ByaXRlITogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcml2YXRlIHByZWZyb250YWxTcHJpdGUhOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHByaXZhdGUgYW15Z2RhbGFMYWJlbCE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBwcml2YXRlIHByZWZyb250YWxMYWJlbCE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBwcml2YXRlIGZ1bGNydW1TdGF0dXNUZXh0ITogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHByaXZhdGUgZnJlZXplQmFubmVyVGV4dCE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuXG4gIHByaXZhdGUgcHVsc2VTcHJpdGVzID0gbmV3IE1hcDxudW1iZXIsIFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZT4oKTtcbiAgcHJpdmF0ZSBmbG9hdGluZ1RleHRzOiBGbG9hdGluZ1RleHRJdGVtW10gPSBbXTtcbiAgcHJpdmF0ZSBwYXJ0aWNsZXM6IEJ1cnN0UGFydGljbGVbXSA9IFtdO1xuICBwcml2YXRlIGJyZWF0aFdhdmVzOiBCcmVhdGhXYXZlW10gPSBbXTtcblxuICAvLyBLZXlib2FyZCAmIHBvaW50ZXJcbiAgcHJpdmF0ZSBjdXJzb3JzITogUGhhc2VyLlR5cGVzLklucHV0LktleWJvYXJkLkN1cnNvcktleXM7XG4gIHByaXZhdGUga2V5QSE6IFBoYXNlci5JbnB1dC5LZXlib2FyZC5LZXk7XG4gIHByaXZhdGUga2V5RCE6IFBoYXNlci5JbnB1dC5LZXlib2FyZC5LZXk7XG4gIHByaXZhdGUga2V5U3BhY2UhOiBQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuS2V5O1xuICBwcml2YXRlIGtleTEhOiBQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuS2V5O1xuICBwcml2YXRlIGtleTIhOiBQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuS2V5O1xuICBwcml2YXRlIGtleTMhOiBQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuS2V5O1xuICBwcml2YXRlIGtleVEhOiBQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuS2V5O1xuICBwcml2YXRlIGtleVchOiBQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuS2V5O1xuICBwcml2YXRlIGtleUUhOiBQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuS2V5O1xuICBwcml2YXRlIGtleVghOiBQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuS2V5O1xuXG4gIHByaXZhdGUgcG9pbnRlckRvd24gPSBmYWxzZTtcbiAgcHJpdmF0ZSBwYXVzZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBhbmltVGltZSA9IDA7XG4gIHByaXZhdGUgb25SZXNpemVCb3VuZD86IChnYW1lU2l6ZTogUGhhc2VyLlN0cnVjdHMuU2l6ZSkgPT4gdm9pZDtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICBzdXBlcih7IGtleTogJ05ldXJhbFNjZW5lJyB9KTtcbiAgfVxuXG4gIGluaXQoZGF0YTogeyBzaW06IE5ldXJhbFNpbXVsYXRpb247IGF1ZGlvOiBOZXVyYWxBdWRpbzsgaHVkOiBIdWRDb250cm9sbGVyIH0pOiB2b2lkIHtcbiAgICB0aGlzLnNpbSA9IGRhdGEuc2ltO1xuICAgIHRoaXMuYXVkaW8gPSBkYXRhLmF1ZGlvO1xuICAgIHRoaXMuaHVkID0gZGF0YS5odWQ7XG4gICAgdGhpcy5wYXVzZWQgPSBmYWxzZTtcbiAgICB0aGlzLnBvaW50ZXJEb3duID0gZmFsc2U7XG4gICAgdGhpcy5wdWxzZVNwcml0ZXMuY2xlYXIoKTtcbiAgICB0aGlzLmZsb2F0aW5nVGV4dHMgPSBbXTtcbiAgICB0aGlzLnBhcnRpY2xlcyA9IFtdO1xuICAgIHRoaXMuYnJlYXRoV2F2ZXMgPSBbXTtcbiAgfVxuXG4gIHByZWxvYWQoKTogdm9pZCB7XG4gICAgdGhpcy5sb2FkLmltYWdlKCduZXVyYWxfYmcnLCAnYXNzZXRzL2JhY2tncm91bmRzL25ldXJhbF9iZy5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2FteWdkYWxhX25vZGUnLCAnYXNzZXRzL3Nwcml0ZXMvYW15Z2RhbGFfbm9kZS5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ3ByZWZyb250YWxfbm9kZScsICdhc3NldHMvc3ByaXRlcy9wcmVmcm9udGFsX25vZGUucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdzdHJlc3Nfc2FiZXJ0b290aCcsICdhc3NldHMvc3ByaXRlcy9zdHJlc3Nfc2FiZXJ0b290aC5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ3N0cmVzc19hbGFybScsICdhc3NldHMvc3ByaXRlcy9zdHJlc3NfYWxhcm0ucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdjYWZmZWluZV9zcGlrZScsICdhc3NldHMvc3ByaXRlcy9jYWZmZWluZV9zcGlrZS5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ3JlY292ZXJ5X3NsZWVwJywgJ2Fzc2V0cy9zcHJpdGVzL3JlY292ZXJ5X3NsZWVwLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgncmVjb3ZlcnlfbW92ZScsICdhc3NldHMvc3ByaXRlcy9yZWNvdmVyeV9tb3ZlLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgncmVjb3Zlcnlfc29jaWFsJywgJ2Fzc2V0cy9zcHJpdGVzL3JlY292ZXJ5X3NvY2lhbC5wbmcnKTtcbiAgfVxuXG4gIGNyZWF0ZSgpOiB2b2lkIHtcbiAgICAvLyBCYWNrZ3JvdW5kIGltYWdlXG4gICAgdGhpcy5iZ0ltYWdlID0gdGhpcy5hZGQuaW1hZ2UoMCwgMCwgJ25ldXJhbF9iZycpLnNldE9yaWdpbigwLjUsIDAuNSkuc2V0RGVwdGgoMCk7XG5cbiAgICAvLyBMYXllcmVkIGdyYXBoaWNzXG4gICAgdGhpcy5jaXJjdWl0R2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCgyKTtcbiAgICB0aGlzLnNjYWxlR2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCg0KTtcbiAgICB0aGlzLmZ4R2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCgxMik7XG4gICAgdGhpcy52aWduZXR0ZUdmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoMjApO1xuXG4gICAgLy8gQ29yZSBiYWxhbmNlLXBhbiBicmFpbiBub2Rlc1xuICAgIHRoaXMuYW15Z2RhbGFTcHJpdGUgPSB0aGlzLmFkZC5pbWFnZSgwLCAwLCAnYW15Z2RhbGFfbm9kZScpLnNldERlcHRoKDYpO1xuICAgIHRoaXMucHJlZnJvbnRhbFNwcml0ZSA9IHRoaXMuYWRkLmltYWdlKDAsIDAsICdwcmVmcm9udGFsX25vZGUnKS5zZXREZXB0aCg2KTtcblxuICAgIGNvbnN0IGZvbnRGYW1pbHkgPSAnXCJDaGFrcmEgUGV0Y2hcIiwgc2Fucy1zZXJpZic7XG4gICAgdGhpcy5hbXlnZGFsYUxhYmVsID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KDAsIDAsICdBTVlHREFMQVxcblNZTVBBVEhFVElDJywge1xuICAgICAgICBmb250RmFtaWx5LFxuICAgICAgICBmb250U2l6ZTogJzEycHgnLFxuICAgICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgICAgY29sb3I6ICcjZmZiNzRkJyxcbiAgICAgICAgYWxpZ246ICdjZW50ZXInLFxuICAgICAgICBzdHJva2U6ICcjMDcwZjFhJyxcbiAgICAgICAgc3Ryb2tlVGhpY2tuZXNzOiA0LFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41LCAwKVxuICAgICAgLnNldERlcHRoKDgpO1xuXG4gICAgdGhpcy5wcmVmcm9udGFsTGFiZWwgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoMCwgMCwgJ1BSRUZST05UQUxcXG5QQVJBU1lNUEFUSEVUSUMnLCB7XG4gICAgICAgIGZvbnRGYW1pbHksXG4gICAgICAgIGZvbnRTaXplOiAnMTJweCcsXG4gICAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgICBjb2xvcjogJyM1Y2VhZDgnLFxuICAgICAgICBhbGlnbjogJ2NlbnRlcicsXG4gICAgICAgIHN0cm9rZTogJyMwNzBmMWEnLFxuICAgICAgICBzdHJva2VUaGlja25lc3M6IDQsXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUsIDApXG4gICAgICAuc2V0RGVwdGgoOCk7XG5cbiAgICB0aGlzLmZ1bGNydW1TdGF0dXNUZXh0ID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KDAsIDAsICdFUVVJTElCUklVTScsIHtcbiAgICAgICAgZm9udEZhbWlseSxcbiAgICAgICAgZm9udFNpemU6ICcxM3B4JyxcbiAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICAgIGNvbG9yOiAnIzdmZjVlNicsXG4gICAgICAgIHN0cm9rZTogJyMwNzBmMWEnLFxuICAgICAgICBzdHJva2VUaGlja25lc3M6IDQsXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUsIDAuNSlcbiAgICAgIC5zZXREZXB0aCg4KTtcblxuICAgIHRoaXMuZnJlZXplQmFubmVyVGV4dCA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgwLCAwLCAnQlJBSU4gRlJFRVpFIFx1MDBCNyBDT05UUk9MUyBJTlZFUlRFRFxcbkhPTEQgW1NQQUNFXSBPUiBCUkVBVEhFJywge1xuICAgICAgICBmb250RmFtaWx5LFxuICAgICAgICBmb250U2l6ZTogJzIwcHgnLFxuICAgICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgICAgY29sb3I6ICcjZmZkNmRjJyxcbiAgICAgICAgYWxpZ246ICdjZW50ZXInLFxuICAgICAgICBzdHJva2U6ICcjMmEwNzEwJyxcbiAgICAgICAgc3Ryb2tlVGhpY2tuZXNzOiA2LFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41LCAwLjUpXG4gICAgICAuc2V0RGVwdGgoMjIpXG4gICAgICAuc2V0VmlzaWJsZShmYWxzZSk7XG5cbiAgICAvLyBCaW5kIGlucHV0XG4gICAgdGhpcy5iaW5kSW5wdXQoKTtcblxuICAgIC8vIFJlc3BvbnNpdmUgbGF5b3V0XG4gICAgdGhpcy5hcHBseUxheW91dCh0aGlzLnNjYWxlLndpZHRoLCB0aGlzLnNjYWxlLmhlaWdodCk7XG4gICAgdGhpcy5vblJlc2l6ZUJvdW5kID0gKGdhbWVTaXplOiBQaGFzZXIuU3RydWN0cy5TaXplKSA9PiB7XG4gICAgICB0aGlzLmFwcGx5TGF5b3V0KGdhbWVTaXplLndpZHRoLCBnYW1lU2l6ZS5oZWlnaHQpO1xuICAgIH07XG4gICAgdGhpcy5zY2FsZS5vbigncmVzaXplJywgdGhpcy5vblJlc2l6ZUJvdW5kKTtcblxuICAgIHRoaXMuZXZlbnRzLm9uY2UoJ3NodXRkb3duJywgKCkgPT4ge1xuICAgICAgaWYgKHRoaXMub25SZXNpemVCb3VuZCkge1xuICAgICAgICB0aGlzLnNjYWxlLm9mZigncmVzaXplJywgdGhpcy5vblJlc2l6ZUJvdW5kKTtcbiAgICAgICAgdGhpcy5vblJlc2l6ZUJvdW5kID0gdW5kZWZpbmVkO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgLy8gTm90aWZ5IEhVRCB0aGF0IHNjZW5lIGlzIHJlYWR5IGZvciBTdGFydCBDVEFcbiAgICB0aGlzLmh1ZC5zZXRSZWFkeSgpO1xuICAgIHRoaXMuaHVkLnN5bmModGhpcy5zaW0pO1xuICB9XG5cbiAgcHJpdmF0ZSBiaW5kSW5wdXQoKTogdm9pZCB7XG4gICAgY29uc3Qga2IgPSB0aGlzLmlucHV0LmtleWJvYXJkO1xuICAgIGlmIChrYikge1xuICAgICAgdGhpcy5jdXJzb3JzID0ga2IuY3JlYXRlQ3Vyc29yS2V5cygpO1xuICAgICAgdGhpcy5rZXlBID0ga2IuYWRkS2V5KFBoYXNlci5JbnB1dC5LZXlib2FyZC5LZXlDb2Rlcy5BKTtcbiAgICAgIHRoaXMua2V5RCA9IGtiLmFkZEtleShQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuS2V5Q29kZXMuRCk7XG4gICAgICB0aGlzLmtleVNwYWNlID0ga2IuYWRkS2V5KFBoYXNlci5JbnB1dC5LZXlib2FyZC5LZXlDb2Rlcy5TUEFDRSk7XG4gICAgICB0aGlzLmtleTEgPSBrYi5hZGRLZXkoUGhhc2VyLklucHV0LktleWJvYXJkLktleUNvZGVzLk9ORSk7XG4gICAgICB0aGlzLmtleTIgPSBrYi5hZGRLZXkoUGhhc2VyLklucHV0LktleWJvYXJkLktleUNvZGVzLlRXTyk7XG4gICAgICB0aGlzLmtleTMgPSBrYi5hZGRLZXkoUGhhc2VyLklucHV0LktleWJvYXJkLktleUNvZGVzLlRIUkVFKTtcbiAgICAgIHRoaXMua2V5USA9IGtiLmFkZEtleShQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuS2V5Q29kZXMuUSk7XG4gICAgICB0aGlzLmtleVcgPSBrYi5hZGRLZXkoUGhhc2VyLklucHV0LktleWJvYXJkLktleUNvZGVzLlcpO1xuICAgICAgdGhpcy5rZXlFID0ga2IuYWRkS2V5KFBoYXNlci5JbnB1dC5LZXlib2FyZC5LZXlDb2Rlcy5FKTtcbiAgICAgIHRoaXMua2V5WCA9IGtiLmFkZEtleShQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuS2V5Q29kZXMuWCk7XG5cbiAgICAgIHRoaXMua2V5MS5vbignZG93bicsICgpID0+IHRoaXMuc2ltLnRyaWdnZXJBY3Rpb24oJ3NsZWVwJykpO1xuICAgICAgdGhpcy5rZXlRLm9uKCdkb3duJywgKCkgPT4gdGhpcy5zaW0udHJpZ2dlckFjdGlvbignc2xlZXAnKSk7XG4gICAgICB0aGlzLmtleTIub24oJ2Rvd24nLCAoKSA9PiB0aGlzLnNpbS50cmlnZ2VyQWN0aW9uKCdtb3ZlJykpO1xuICAgICAgdGhpcy5rZXlXLm9uKCdkb3duJywgKCkgPT4gdGhpcy5zaW0udHJpZ2dlckFjdGlvbignbW92ZScpKTtcbiAgICAgIHRoaXMua2V5My5vbignZG93bicsICgpID0+IHRoaXMuc2ltLnRyaWdnZXJBY3Rpb24oJ3NvY2lhbCcpKTtcbiAgICAgIHRoaXMua2V5RS5vbignZG93bicsICgpID0+IHRoaXMuc2ltLnRyaWdnZXJBY3Rpb24oJ3NvY2lhbCcpKTtcbiAgICAgIHRoaXMua2V5WC5vbignZG93bicsICgpID0+IHRoaXMuc2ltLmRpc21pc3NOb3RpZmljYXRpb24oKSk7XG4gICAgICB0aGlzLmtleVNwYWNlLm9uKCdkb3duJywgKCkgPT4ge1xuICAgICAgICBpZiAodGhpcy5zaW0uc2NyZWVuID09PSAncGxheWluZycpIHtcbiAgICAgICAgICB0aGlzLnNpbS5icmVhdGhIZWxkID0gdHJ1ZTtcbiAgICAgICAgICB0aGlzLnNpbS50cmlnZ2VyQnJlYXRoVGFwKCk7XG4gICAgICAgIH0gZWxzZSBpZiAodGhpcy5zaW0uc2NyZWVuID09PSAndGl0bGUnIHx8IHRoaXMuc2ltLnNjcmVlbiA9PT0gJ2dhbWVvdmVyJykge1xuICAgICAgICAgIHdpbmRvdy5nYW1lPy5zdGFydCgpO1xuICAgICAgICB9XG4gICAgICB9KTtcbiAgICAgIHRoaXMua2V5U3BhY2Uub24oJ3VwJywgKCkgPT4ge1xuICAgICAgICB0aGlzLnNpbS5icmVhdGhIZWxkID0gZmFsc2U7XG4gICAgICB9KTtcbiAgICAgIGtiLm9uKCdrZXlkb3duLUVOVEVSJywgKCkgPT4ge1xuICAgICAgICBpZiAodGhpcy5zaW0uc2NyZWVuID09PSAndGl0bGUnIHx8IHRoaXMuc2ltLnNjcmVlbiA9PT0gJ2dhbWVvdmVyJykge1xuICAgICAgICAgIHdpbmRvdy5nYW1lPy5zdGFydCgpO1xuICAgICAgICB9XG4gICAgICB9KTtcbiAgICB9XG5cbiAgICB0aGlzLmlucHV0Lm9uKCdwb2ludGVyZG93bicsIChwb2ludGVyOiBQaGFzZXIuSW5wdXQuUG9pbnRlcikgPT4ge1xuICAgICAgaWYgKHRoaXMuc2ltLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG4gICAgICB0aGlzLnBvaW50ZXJEb3duID0gdHJ1ZTtcbiAgICAgIHRoaXMuc2ltLnBvaW50ZXJUYXJnZXRYID0gdGhpcy5zY3JlZW5YVG9Ob3JtKHBvaW50ZXIueCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmlucHV0Lm9uKCdwb2ludGVybW92ZScsIChwb2ludGVyOiBQaGFzZXIuSW5wdXQuUG9pbnRlcikgPT4ge1xuICAgICAgaWYgKHRoaXMuc2ltLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG4gICAgICBpZiAodGhpcy5wb2ludGVyRG93biB8fCAhcG9pbnRlci53YXNUb3VjaCkge1xuICAgICAgICB0aGlzLnNpbS5wb2ludGVyVGFyZ2V0WCA9IHRoaXMuc2NyZWVuWFRvTm9ybShwb2ludGVyLngpO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgdGhpcy5pbnB1dC5vbigncG9pbnRlcnVwJywgKCkgPT4ge1xuICAgICAgdGhpcy5wb2ludGVyRG93biA9IGZhbHNlO1xuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBhcHBseUxheW91dCh3aWR0aDogbnVtYmVyLCBoZWlnaHQ6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMudmlld1cgPSBNYXRoLm1heCgzMjAsIHdpZHRoKTtcbiAgICB0aGlzLnZpZXdIID0gTWF0aC5tYXgoMjQwLCBoZWlnaHQpO1xuXG4gICAgLy8gQ292ZXIgYmFja2dyb3VuZCBjbGVhbmx5XG4gICAgdGhpcy5iZ0ltYWdlLnNldFBvc2l0aW9uKHRoaXMudmlld1cgKiAwLjUsIHRoaXMudmlld0ggKiAwLjUpO1xuICAgIGNvbnN0IGJnU2NhbGUgPSBNYXRoLm1heCh0aGlzLnZpZXdXIC8gMjA0OCwgdGhpcy52aWV3SCAvIDEwMjQpO1xuICAgIHRoaXMuYmdJbWFnZS5zZXRTY2FsZShiZ1NjYWxlKTtcblxuICAgIGNvbnN0IGNvbXBhY3QgPSB0aGlzLnZpZXdIIDwgNDgwO1xuICAgIGNvbnN0IG1hcmdpblggPSBNYXRoLm1heCgzNiwgdGhpcy52aWV3VyAqIDAuMTEpO1xuICAgIHRoaXMucGxheUxlZnQgPSBtYXJnaW5YO1xuICAgIHRoaXMucGxheVJpZ2h0ID0gdGhpcy52aWV3VyAtIG1hcmdpblg7XG4gICAgdGhpcy5wbGF5VG9wID0gY29tcGFjdCA/IDY0IDogMTA0O1xuICAgIHRoaXMucGxheUJvdHRvbSA9IHRoaXMudmlld0ggLSAoY29tcGFjdCA/IDcyIDogOTYpO1xuXG4gICAgdGhpcy5mdWxjcnVtWCA9IHRoaXMudmlld1cgKiAwLjU7XG4gICAgdGhpcy5mdWxjcnVtWSA9IHRoaXMucGxheVRvcCArICh0aGlzLnBsYXlCb3R0b20gLSB0aGlzLnBsYXlUb3ApICogKGNvbXBhY3QgPyAwLjY0IDogMC43MCk7XG4gICAgdGhpcy5iZWFtSGFsZkxlbiA9IE1hdGgubWluKCh0aGlzLnBsYXlSaWdodCAtIHRoaXMucGxheUxlZnQpICogMC4zNiwgY29tcGFjdCA/IDE1MCA6IDI0MCk7XG4gICAgdGhpcy5zcHJpdGVTY2FsZSA9IE1hdGgubWF4KDAuMTYsIE1hdGgubWluKDAuMjgsIHRoaXMudmlld0ggLyAyODAwKSk7XG5cbiAgICB0aGlzLmZyZWV6ZUJhbm5lclRleHQuc2V0UG9zaXRpb24odGhpcy52aWV3VyAqIDAuNSwgdGhpcy5wbGF5VG9wICsgKHRoaXMucGxheUJvdHRvbSAtIHRoaXMucGxheVRvcCkgKiAwLjM0KTtcbiAgICB0aGlzLmZyZWV6ZUJhbm5lclRleHQuc2V0Rm9udFNpemUoY29tcGFjdCA/ICcxNXB4JyA6ICcyMHB4Jyk7XG4gIH1cblxuICBwcml2YXRlIG5vcm1YVG9TY3JlZW4obng6IG51bWJlcik6IG51bWJlciB7XG4gICAgY29uc3QgaGFsZiA9ICh0aGlzLnBsYXlSaWdodCAtIHRoaXMucGxheUxlZnQpICogMC41O1xuICAgIHJldHVybiB0aGlzLmZ1bGNydW1YICsgbnggKiBoYWxmO1xuICB9XG5cbiAgcHJpdmF0ZSBzY3JlZW5YVG9Ob3JtKHN4OiBudW1iZXIpOiBudW1iZXIge1xuICAgIGNvbnN0IGhhbGYgPSBNYXRoLm1heCgxLCAodGhpcy5wbGF5UmlnaHQgLSB0aGlzLnBsYXlMZWZ0KSAqIDAuNSk7XG4gICAgcmV0dXJuIE1hdGgubWF4KC0wLjksIE1hdGgubWluKDAuOSwgKHN4IC0gdGhpcy5mdWxjcnVtWCkgLyBoYWxmKSk7XG4gIH1cblxuICBwcml2YXRlIG5vcm1ZVG9TY3JlZW4obnk6IG51bWJlcik6IG51bWJlciB7XG4gICAgcmV0dXJuIHRoaXMucGxheVRvcCArIG55ICogKHRoaXMuZnVsY3J1bVkgLSB0aGlzLnBsYXlUb3ApO1xuICB9XG5cbiAgc2V0UGF1c2VkKHA6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLnBhdXNlZCA9IHA7XG4gIH1cblxuICAvKiogQ2FsbGVkIGJ5IHdpbmRvdy5nYW1lLnNpbShzZWNvbmRzKSBmb3IgZGV0ZXJtaW5pc3RpYyBzdGVwcGluZyAqL1xuICBzdGVwU2ltdWxhdGlvbihzZWNvbmRzOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBzdGVwRHQgPSAxIC8gNjA7XG4gICAgbGV0IHJlbWFpbmluZyA9IE1hdGgubWF4KDAsIHNlY29uZHMpO1xuICAgIHdoaWxlIChyZW1haW5pbmcgPiAwKSB7XG4gICAgICBjb25zdCBkdCA9IE1hdGgubWluKHN0ZXBEdCwgcmVtYWluaW5nKTtcbiAgICAgIHRoaXMuc2ltLnN0ZXAoZHQpO1xuICAgICAgdGhpcy5wcm9jZXNzU2ltRXZlbnRzKGZhbHNlKTtcbiAgICAgIHJlbWFpbmluZyAtPSBkdDtcbiAgICB9XG4gICAgdGhpcy5yZW5kZXJGcmFtZSgwLjAxNik7XG4gICAgdGhpcy5odWQuc3luYyh0aGlzLnNpbSk7XG4gIH1cblxuICBvdmVycmlkZSB1cGRhdGUoX3RpbWU6IG51bWJlciwgZGVsdGFNczogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgZHQgPSBNYXRoLm1pbihkZWx0YU1zIC8gMTAwMCwgMC4wNSk7XG4gICAgaWYgKCF0aGlzLnBhdXNlZCkge1xuICAgICAgdGhpcy5wb2xsS2V5Ym9hcmRBbmRHYW1lcGFkKCk7XG4gICAgICB0aGlzLnNpbS5zdGVwKGR0KTtcbiAgICAgIHRoaXMucHJvY2Vzc1NpbUV2ZW50cyh0cnVlKTtcbiAgICB9XG4gICAgdGhpcy5yZW5kZXJGcmFtZShkdCk7XG4gICAgdGhpcy5odWQuc3luYyh0aGlzLnNpbSk7XG4gIH1cblxuICBwcml2YXRlIHBvbGxLZXlib2FyZEFuZEdhbWVwYWQoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2ltLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG5cbiAgICBsZXQgYXhpcyA9IDA7XG4gICAgaWYgKHRoaXMuY3Vyc29ycz8ubGVmdD8uaXNEb3duIHx8IHRoaXMua2V5QT8uaXNEb3duKSBheGlzIC09IDE7XG4gICAgaWYgKHRoaXMuY3Vyc29ycz8ucmlnaHQ/LmlzRG93biB8fCB0aGlzLmtleUQ/LmlzRG93bikgYXhpcyArPSAxO1xuXG4gICAgLy8gSGFyZHdhcmUgZ2FtZXBhZCBzdXBwb3J0XG4gICAgY29uc3QgcGFkcyA9IG5hdmlnYXRvci5nZXRHYW1lcGFkcyA/IG5hdmlnYXRvci5nZXRHYW1lcGFkcygpIDogW107XG4gICAgY29uc3QgcGFkID0gcGFkcz8uWzBdO1xuICAgIGlmIChwYWQpIHtcbiAgICAgIGNvbnN0IHN0aWNrWCA9IHBhZC5heGVzWzBdID8/IDA7XG4gICAgICBpZiAoTWF0aC5hYnMoc3RpY2tYKSA+IDAuMTgpIGF4aXMgPSBzdGlja1g7XG4gICAgICBpZiAocGFkLmJ1dHRvbnNbMF0/LnByZXNzZWQpIHtcbiAgICAgICAgaWYgKCF0aGlzLnNpbS5icmVhdGhIZWxkKSB0aGlzLnNpbS50cmlnZ2VyQnJlYXRoVGFwKCk7XG4gICAgICAgIHRoaXMuc2ltLmJyZWF0aEhlbGQgPSB0cnVlO1xuICAgICAgfVxuICAgICAgaWYgKHBhZC5idXR0b25zWzJdPy5wcmVzc2VkKSB0aGlzLnNpbS50cmlnZ2VyQWN0aW9uKCdzbGVlcCcpO1xuICAgICAgaWYgKHBhZC5idXR0b25zWzNdPy5wcmVzc2VkKSB0aGlzLnNpbS50cmlnZ2VyQWN0aW9uKCdtb3ZlJyk7XG4gICAgICBpZiAocGFkLmJ1dHRvbnNbMV0/LnByZXNzZWQpIHRoaXMuc2ltLnRyaWdnZXJBY3Rpb24oJ3NvY2lhbCcpO1xuICAgIH1cblxuICAgIGlmIChNYXRoLmFicyhheGlzKSA+IDAuMDUpIHtcbiAgICAgIHRoaXMuc2ltLnBvaW50ZXJUYXJnZXRYID0gbnVsbDtcbiAgICB9XG4gICAgdGhpcy5zaW0ubW92ZUF4aXMgPSBheGlzO1xuICB9XG5cbiAgcHJpdmF0ZSBwcm9jZXNzU2ltRXZlbnRzKHBsYXlBdWRpbzogYm9vbGVhbik6IHZvaWQge1xuICAgIGNvbnN0IGV2ZW50cyA9IHRoaXMuc2ltLmNvbnN1bWVFdmVudHMoKTtcbiAgICBmb3IgKGNvbnN0IGV2IG9mIGV2ZW50cykge1xuICAgICAgdGhpcy5oYW5kbGVTaW1FdmVudChldiwgcGxheUF1ZGlvKTtcbiAgICB9XG4gICAgaWYgKHBsYXlBdWRpbykge1xuICAgICAgdGhpcy5hdWRpby5zZXRTdHJlc3NUZW5zaW9uKHRoaXMuc2ltLnN0cmVzcyAvIDEwMCwgdGhpcy5zaW0uYnJhaW5GcmVlemUpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgaGFuZGxlU2ltRXZlbnQoZXY6IFNpbUV2ZW50LCBwbGF5QXVkaW86IGJvb2xlYW4pOiB2b2lkIHtcbiAgICBjb25zdCBzeCA9IGV2LnggIT09IHVuZGVmaW5lZCA/IHRoaXMubm9ybVhUb1NjcmVlbihldi54KSA6IHRoaXMuZnVsY3J1bVg7XG4gICAgY29uc3Qgc3kgPSBldi55ICE9PSB1bmRlZmluZWQgPyB0aGlzLm5vcm1ZVG9TY3JlZW4oZXYueSkgOiB0aGlzLmZ1bGNydW1ZO1xuXG4gICAgY29uc3QgY29sb3JIZXggPVxuICAgICAgZXYuY29sb3IgPT09ICdjcmltc29uJyA/IDB4ZmYzYjRlIDogZXYuY29sb3IgPT09ICdhbWJlcicgPyAweGZmOWYxYyA6IDB4MTRlM2M5O1xuICAgIGNvbnN0IGNzc0NvbG9yID1cbiAgICAgIGV2LmNvbG9yID09PSAnY3JpbXNvbicgPyAnI2ZmNmI3OCcgOiBldi5jb2xvciA9PT0gJ2FtYmVyJyA/ICcjZmZiZTU1JyA6ICcjN2ZmNWU2JztcblxuICAgIGlmIChldi5sYWJlbCkge1xuICAgICAgdGhpcy5zcGF3bkZsb2F0aW5nVGV4dChzeCwgc3kgLSAxNiwgZXYubGFiZWwsIGNzc0NvbG9yKTtcbiAgICB9XG5cbiAgICBzd2l0Y2ggKGV2LnR5cGUpIHtcbiAgICAgIGNhc2UgJ2RlZmxlY3QnOlxuICAgICAgICB0aGlzLnNwYXduQnVyc3Qoc3gsIHN5LCBjb2xvckhleCwgMTIpO1xuICAgICAgICBpZiAocGxheUF1ZGlvKSB0aGlzLmF1ZGlvLnBsYXkoJ2RlZmxlY3QnLCB7IGppdHRlcjogMC4wOCB9KTtcbiAgICAgICAgYnJlYWs7XG4gICAgICBjYXNlICdzdHJlc3NfaGl0JzpcbiAgICAgICAgdGhpcy5zcGF3bkJ1cnN0KHRoaXMuZnVsY3J1bVggLSB0aGlzLmJlYW1IYWxmTGVuLCB0aGlzLmZ1bGNydW1ZLCBjb2xvckhleCwgMTQpO1xuICAgICAgICB0aGlzLmNhbWVyYXMubWFpbi5zaGFrZSgxNTAsIDAuMDA1KTtcbiAgICAgICAgaWYgKHBsYXlBdWRpbykgdGhpcy5hdWRpby5wbGF5KCdzdHJlc3NfaGl0JywgeyBqaXR0ZXI6IDAuMDYgfSk7XG4gICAgICAgIGJyZWFrO1xuICAgICAgY2FzZSAncmVjb3ZlcnlfY2F0Y2gnOlxuICAgICAgY2FzZSAncmVjb3ZlcnlfYWN0aW9uJzpcbiAgICAgICAgdGhpcy5zcGF3bkJ1cnN0KHN4LCBzeSwgMHgxNGUzYzksIDE0KTtcbiAgICAgICAgaWYgKHBsYXlBdWRpbykgdGhpcy5hdWRpby5wbGF5KCdyZWNvdmVyeScsIHsgaml0dGVyOiAwLjA2IH0pO1xuICAgICAgICBicmVhaztcbiAgICAgIGNhc2UgJ2NhZmZlaW5lX3N0YXJ0JzpcbiAgICAgICAgdGhpcy5zcGF3bkJ1cnN0KHN4LCBzeSwgMHhmZmQxNjYsIDE2KTtcbiAgICAgICAgdGhpcy5jYW1lcmFzLm1haW4uc2hha2UoMTgwLCAwLjAwNik7XG4gICAgICAgIGlmIChwbGF5QXVkaW8pIHRoaXMuYXVkaW8ucGxheSgnY2FmZmVpbmUnKTtcbiAgICAgICAgYnJlYWs7XG4gICAgICBjYXNlICdub3RpZnlfc3Bhd24nOlxuICAgICAgICBpZiAocGxheUF1ZGlvKSB0aGlzLmF1ZGlvLnBsYXkoJ25vdGlmeScpO1xuICAgICAgICBicmVhaztcbiAgICAgIGNhc2UgJ25vdGlmeV9kaXNtaXNzJzpcbiAgICAgICAgdGhpcy5zcGF3bkJ1cnN0KHRoaXMudmlld1cgLSAxMDAsIDEyMCwgMHgxNGUzYzksIDEwKTtcbiAgICAgICAgaWYgKHBsYXlBdWRpbykgdGhpcy5hdWRpby5wbGF5KCdkaXNtaXNzJyk7XG4gICAgICAgIGJyZWFrO1xuICAgICAgY2FzZSAnYnJhaW5fZnJlZXplJzpcbiAgICAgICAgdGhpcy5jYW1lcmFzLm1haW4uc2hha2UoMjgwLCAwLjAxKTtcbiAgICAgICAgaWYgKHBsYXlBdWRpbykgdGhpcy5hdWRpby5wbGF5KCdmcmVlemUnKTtcbiAgICAgICAgYnJlYWs7XG4gICAgICBjYXNlICdicmVhdGhfcmVsZWFzZSc6XG4gICAgICAgIHRoaXMuYnJlYXRoV2F2ZXMucHVzaCh7XG4gICAgICAgICAgcmFkaXVzOiAyNixcbiAgICAgICAgICBtYXhSYWRpdXM6IE1hdGgubWF4KHRoaXMudmlld1csIHRoaXMudmlld0gpICogMC41NSxcbiAgICAgICAgICBhbHBoYTogMC45LFxuICAgICAgICB9KTtcbiAgICAgICAgdGhpcy5zcGF3bkJ1cnN0KHRoaXMuZnVsY3J1bVgsIHRoaXMuZnVsY3J1bVksIDB4MTRlM2M5LCAyMik7XG4gICAgICAgIGlmIChwbGF5QXVkaW8pIHRoaXMuYXVkaW8ucGxheSgnYnJlYXRoJyk7XG4gICAgICAgIGJyZWFrO1xuICAgICAgY2FzZSAnd2luJzpcbiAgICAgICAgdGhpcy5icmVhdGhXYXZlcy5wdXNoKHtcbiAgICAgICAgICByYWRpdXM6IDMwLFxuICAgICAgICAgIG1heFJhZGl1czogTWF0aC5tYXgodGhpcy52aWV3VywgdGhpcy52aWV3SCkgKiAwLjcsXG4gICAgICAgICAgYWxwaGE6IDAuOTUsXG4gICAgICAgIH0pO1xuICAgICAgICBpZiAocGxheUF1ZGlvKSB0aGlzLmF1ZGlvLnBsYXkoJ3dpbicpO1xuICAgICAgICBicmVhaztcbiAgICAgIGNhc2UgJ2xvc3MnOlxuICAgICAgICB0aGlzLmNhbWVyYXMubWFpbi5zaGFrZSgzMjAsIDAuMDEyKTtcbiAgICAgICAgaWYgKHBsYXlBdWRpbykgdGhpcy5hdWRpby5wbGF5KCdnYW1lb3ZlcicpO1xuICAgICAgICBicmVhaztcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHNwYXduRmxvYXRpbmdUZXh0KHg6IG51bWJlciwgeTogbnVtYmVyLCBsYWJlbDogc3RyaW5nLCBjb2xvcjogc3RyaW5nKTogdm9pZCB7XG4gICAgY29uc3QgdCA9IHRoaXMuYWRkXG4gICAgICAudGV4dCh4LCB5LCBsYWJlbCwge1xuICAgICAgICBmb250RmFtaWx5OiAnXCJDaGFrcmEgUGV0Y2hcIiwgc2Fucy1zZXJpZicsXG4gICAgICAgIGZvbnRTaXplOiAnMTRweCcsXG4gICAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgICBjb2xvcixcbiAgICAgICAgc3Ryb2tlOiAnIzA3MGYxYScsXG4gICAgICAgIHN0cm9rZVRoaWNrbmVzczogNCxcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAuNSwgMC41KVxuICAgICAgLnNldERlcHRoKDE2KTtcbiAgICB0aGlzLmZsb2F0aW5nVGV4dHMucHVzaCh7IHRleHQ6IHQsIHZ5OiAtNDIsIGxpZmU6IDAsIG1heExpZmU6IDEuMDUgfSk7XG4gIH1cblxuICBwcml2YXRlIHNwYXduQnVyc3QoeDogbnVtYmVyLCB5OiBudW1iZXIsIGNvbG9yOiBudW1iZXIsIGNvdW50OiBudW1iZXIpOiB2b2lkIHtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IGNvdW50OyBpKyspIHtcbiAgICAgIGNvbnN0IGEgPSAoTWF0aC5QSSAqIDIgKiBpKSAvIGNvdW50ICsgTWF0aC5yYW5kb20oKSAqIDAuMzU7XG4gICAgICBjb25zdCBzcGQgPSA3MCArIE1hdGgucmFuZG9tKCkgKiAxNDA7XG4gICAgICB0aGlzLnBhcnRpY2xlcy5wdXNoKHtcbiAgICAgICAgeCxcbiAgICAgICAgeSxcbiAgICAgICAgdng6IE1hdGguY29zKGEpICogc3BkLFxuICAgICAgICB2eTogTWF0aC5zaW4oYSkgKiBzcGQsXG4gICAgICAgIHJhZGl1czogMi41ICsgTWF0aC5yYW5kb20oKSAqIDMuNSxcbiAgICAgICAgY29sb3IsXG4gICAgICAgIGxpZmU6IDAsXG4gICAgICAgIG1heExpZmU6IDAuNDIgKyBNYXRoLnJhbmRvbSgpICogMC4yNSxcbiAgICAgIH0pO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyRnJhbWUoZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMuYW5pbVRpbWUgKz0gZHQ7XG4gICAgdGhpcy5kcmF3TmV1cmFsQ2lyY3VpdHMoKTtcbiAgICB0aGlzLmRyYXdCYWxhbmNlU2NhbGUoKTtcbiAgICB0aGlzLnN5bmNQdWxzZVNwcml0ZXMoKTtcbiAgICB0aGlzLmRyYXdGb2N1c1JpbmdBbmRGeChkdCk7XG4gICAgdGhpcy5kcmF3VHVubmVsVmlzaW9uKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdOZXVyYWxDaXJjdWl0cygpOiB2b2lkIHtcbiAgICBjb25zdCBnID0gdGhpcy5jaXJjdWl0R2Z4O1xuICAgIGcuY2xlYXIoKTtcblxuICAgIGNvbnN0IHN0cmVzczAxID0gdGhpcy5zaW0uc3RyZXNzIC8gMTAwO1xuICAgIGNvbnN0IHB1bHNlU3BlZWQgPSAxLjIgKyBzdHJlc3MwMSAqIDMuODtcbiAgICBjb25zdCBsYW5lQ291bnQgPSA1O1xuXG4gICAgLy8gU3VidGxlIHZlcnRpY2FsIHN5bmFwdGljIGd1aWRlIGxhbmVzXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBsYW5lQ291bnQ7IGkrKykge1xuICAgICAgY29uc3QgbnggPSAtMC43MiArIChpIC8gKGxhbmVDb3VudCAtIDEpKSAqIDEuNDQ7XG4gICAgICBjb25zdCBseCA9IHRoaXMubm9ybVhUb1NjcmVlbihueCk7XG4gICAgICBjb25zdCBpc0xlZnQgPSBueCA8IDA7XG4gICAgICBjb25zdCBjb2wgPSBpc0xlZnQgPyAweGZmOWYxYyA6IDB4MTRlM2M5O1xuICAgICAgZy5saW5lU3R5bGUoMS4yLCBjb2wsIDAuMSArIChpc0xlZnQgPyBzdHJlc3MwMSAqIDAuMTIgOiAwLjA0KSk7XG4gICAgICBnLmJlZ2luUGF0aCgpO1xuICAgICAgZy5tb3ZlVG8obHgsIHRoaXMucGxheVRvcCk7XG4gICAgICBnLmxpbmVUbyhseCwgdGhpcy5mdWxjcnVtWSAtIDIyKTtcbiAgICAgIGcuc3Ryb2tlUGF0aCgpO1xuXG4gICAgICAvLyBUcmF2ZWxpbmcgc2lnbmFsIGRvdCBhbG9uZyBjaXJjdWl0IHRyYWNlXG4gICAgICBjb25zdCB0ID0gKHRoaXMuYW5pbVRpbWUgKiAwLjI4ICogKGlzTGVmdCA/IHB1bHNlU3BlZWQgOiAxLjApICsgaSAqIDAuMjMpICUgMTtcbiAgICAgIGNvbnN0IGR5ID0gdGhpcy5wbGF5VG9wICsgdCAqICh0aGlzLmZ1bGNydW1ZIC0gdGhpcy5wbGF5VG9wIC0gMjQpO1xuICAgICAgZy5maWxsU3R5bGUoY29sLCAwLjQyKTtcbiAgICAgIGcuZmlsbENpcmNsZShseCwgZHksIDIuNSk7XG4gICAgfVxuXG4gICAgLy8gSG9yaXpvbnRhbCBwbGF5ZXIgc3RhYmlsaXplciByYWlsXG4gICAgY29uc3QgcmFpbFkgPSB0aGlzLm5vcm1ZVG9TY3JlZW4odGhpcy5zaW0ucGxheWVyWSk7XG4gICAgY29uc3QgcmFpbENvbCA9IHRoaXMuc2ltLmJyYWluRnJlZXplID8gMHhmZjNiNGUgOiAweDE0ZTNjOTtcbiAgICBnLmxpbmVTdHlsZSgyLCByYWlsQ29sLCAwLjI0KTtcbiAgICBnLmJlZ2luUGF0aCgpO1xuICAgIGcubW92ZVRvKHRoaXMubm9ybVhUb1NjcmVlbigtMC44OCksIHJhaWxZKTtcbiAgICBnLmxpbmVUbyh0aGlzLm5vcm1YVG9TY3JlZW4oMC44OCksIHJhaWxZKTtcbiAgICBnLnN0cm9rZVBhdGgoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd0JhbGFuY2VTY2FsZSgpOiB2b2lkIHtcbiAgICBjb25zdCBnID0gdGhpcy5zY2FsZUdmeDtcbiAgICBnLmNsZWFyKCk7XG5cbiAgICBjb25zdCBjeCA9IHRoaXMuZnVsY3J1bVg7XG4gICAgY29uc3QgY3kgPSB0aGlzLmZ1bGNydW1ZO1xuICAgIGNvbnN0IGFuZ2xlID0gdGhpcy5zaW0uYmVhbUFuZ2xlO1xuICAgIGNvbnN0IGhhbGYgPSB0aGlzLmJlYW1IYWxmTGVuO1xuICAgIGNvbnN0IHN0cmVzczAxID0gdGhpcy5zaW0uc3RyZXNzIC8gMTAwO1xuICAgIGNvbnN0IGNhbG0wMSA9IHRoaXMuc2ltLmNhbG0gLyAxMDA7XG4gICAgY29uc3QgaW5UZWFsWm9uZSA9ICF0aGlzLnNpbS5icmFpbkZyZWV6ZSAmJiB0aGlzLnNpbS5zdHJlc3MgPD0gNTIgJiYgdGhpcy5zaW0uY2FsbSA+PSA0MjtcblxuICAgIC8vIEluZm9ncmFwaGljIGVxdWlsaWJyaXVtIGFyYyBiZWhpbmQgZnVsY3J1bVxuICAgIGNvbnN0IGFyY1IgPSBoYWxmICogMC42MjtcbiAgICBnLmxpbmVTdHlsZSg0LCAweDFlMzQ0YywgMC41NSk7XG4gICAgZy5iZWdpblBhdGgoKTtcbiAgICBnLmFyYyhjeCwgY3ksIGFyY1IsIFBoYXNlci5NYXRoLkRlZ1RvUmFkKDIwMCksIFBoYXNlci5NYXRoLkRlZ1RvUmFkKDM0MCksIGZhbHNlKTtcbiAgICBnLnN0cm9rZVBhdGgoKTtcblxuICAgIC8vIExlZnQgYW1iZXIgZGFuZ2VyIGFyY1xuICAgIGcubGluZVN0eWxlKDQsIDB4ZmY1YTM2LCAwLjQ1ICsgc3RyZXNzMDEgKiAwLjQ1KTtcbiAgICBnLmJlZ2luUGF0aCgpO1xuICAgIGcuYXJjKGN4LCBjeSwgYXJjUiwgUGhhc2VyLk1hdGguRGVnVG9SYWQoMjAwKSwgUGhhc2VyLk1hdGguRGVnVG9SYWQoMjUyKSwgZmFsc2UpO1xuICAgIGcuc3Ryb2tlUGF0aCgpO1xuXG4gICAgLy8gQ2VudGVyLXJpZ2h0IHRlYWwgZXF1aWxpYnJpdW0gYXJjXG4gICAgZy5saW5lU3R5bGUoNSwgMHgxNGUzYzksIGluVGVhbFpvbmUgPyAwLjkgOiAwLjQpO1xuICAgIGcuYmVnaW5QYXRoKCk7XG4gICAgZy5hcmMoY3gsIGN5LCBhcmNSLCBQaGFzZXIuTWF0aC5EZWdUb1JhZCgyNTYpLCBQaGFzZXIuTWF0aC5EZWdUb1JhZCgzMTYpLCBmYWxzZSk7XG4gICAgZy5zdHJva2VQYXRoKCk7XG5cbiAgICAvLyBQZWRlc3RhbCBiYXNlIHVuZGVyIGZ1bGNydW1cbiAgICBnLmZpbGxTdHlsZSgweDBkMWIyYywgMC45Mik7XG4gICAgZy5saW5lU3R5bGUoMiwgaW5UZWFsWm9uZSA/IDB4MTRlM2M5IDogMHhmZjlmMWMsIDAuNzUpO1xuICAgIGcuYmVnaW5QYXRoKCk7XG4gICAgZy5tb3ZlVG8oY3ggLSAyNiwgY3kgKyA0NCk7XG4gICAgZy5saW5lVG8oY3gsIGN5ICsgNCk7XG4gICAgZy5saW5lVG8oY3ggKyAyNiwgY3kgKyA0NCk7XG4gICAgZy5jbG9zZVBhdGgoKTtcbiAgICBnLmZpbGxQYXRoKCk7XG4gICAgZy5zdHJva2VQYXRoKCk7XG5cbiAgICAvLyBDb21wdXRlIGxlZnQgKEFteWdkYWxhKSBhbmQgcmlnaHQgKFByZWZyb250YWwpIHBhbiBwb3NpdGlvbnNcbiAgICBjb25zdCBjb3NBID0gTWF0aC5jb3MoYW5nbGUpO1xuICAgIGNvbnN0IHNpbkEgPSBNYXRoLnNpbihhbmdsZSk7XG4gICAgY29uc3QgbGVmdFggPSBjeCAtIGNvc0EgKiBoYWxmO1xuICAgIGNvbnN0IGxlZnRZID0gY3kgLSBzaW5BICogaGFsZjtcbiAgICBjb25zdCByaWdodFggPSBjeCArIGNvc0EgKiBoYWxmO1xuICAgIGNvbnN0IHJpZ2h0WSA9IGN5ICsgc2luQSAqIGhhbGY7XG5cbiAgICAvLyBHbG93aW5nIGJlYW0gc2hhZG93ICsgbWFpbiBiZWFtXG4gICAgY29uc3QgYmVhbUNvbG9yID0gdGhpcy5zaW0uYnJhaW5GcmVlemVcbiAgICAgID8gMHhmZjNiNGVcbiAgICAgIDogc3RyZXNzMDEgPiAwLjY1XG4gICAgICA/IDB4ZmY4YzJiXG4gICAgICA6IDB4MTRlM2M5O1xuXG4gICAgZy5saW5lU3R5bGUoMTIsIGJlYW1Db2xvciwgMC4xOCk7XG4gICAgZy5iZWdpblBhdGgoKTtcbiAgICBnLm1vdmVUbyhsZWZ0WCwgbGVmdFkpO1xuICAgIGcubGluZVRvKHJpZ2h0WCwgcmlnaHRZKTtcbiAgICBnLnN0cm9rZVBhdGgoKTtcblxuICAgIGcubGluZVN0eWxlKDUsIGJlYW1Db2xvciwgMC45Mik7XG4gICAgZy5iZWdpblBhdGgoKTtcbiAgICBnLm1vdmVUbyhsZWZ0WCwgbGVmdFkpO1xuICAgIGcubGluZVRvKHJpZ2h0WCwgcmlnaHRZKTtcbiAgICBnLnN0cm9rZVBhdGgoKTtcblxuICAgIC8vIENlbnRlciBmdWxjcnVtIGh1YlxuICAgIGcuZmlsbFN0eWxlKDB4MGIxNjI2LCAxKTtcbiAgICBnLmxpbmVTdHlsZSgzLCBiZWFtQ29sb3IsIDAuOTUpO1xuICAgIGcuZmlsbENpcmNsZShjeCwgY3ksIDE2KTtcbiAgICBnLnN0cm9rZUNpcmNsZShjeCwgY3ksIDE2KTtcbiAgICBnLmZpbGxTdHlsZShiZWFtQ29sb3IsIDAuOSk7XG4gICAgZy5maWxsQ2lyY2xlKGN4LCBjeSwgNik7XG5cbiAgICAvLyBMZWZ0IFBhbiAoU3ltcGF0aGV0aWMgQW15Z2RhbGEpXG4gICAgY29uc3QgYW15Z1B1bHNlID0gMSArIE1hdGguc2luKHRoaXMuYW5pbVRpbWUgKiAoNCArIHN0cmVzczAxICogMTQpKSAqICgwLjA0ICsgc3RyZXNzMDEgKiAwLjA4KTtcbiAgICBjb25zdCBhbXlnU2NhbGUgPSB0aGlzLnNwcml0ZVNjYWxlICogKDAuOTUgKyBzdHJlc3MwMSAqIDAuMzUpICogYW15Z1B1bHNlO1xuICAgIGNvbnN0IHBhblIgPSBNYXRoLm1heCgzMCwgdGhpcy5zcHJpdGVTY2FsZSAqIDE3NSk7XG5cbiAgICBnLmZpbGxTdHlsZSgweDI4MTIxNCwgMC43NSk7XG4gICAgZy5saW5lU3R5bGUoMi41LCBzdHJlc3MwMSA+IDAuNyA/IDB4ZmYzYjRlIDogMHhmZjlmMWMsIDAuODgpO1xuICAgIGcuZmlsbENpcmNsZShsZWZ0WCwgbGVmdFksIHBhblIgKiAoMC45NSArIHN0cmVzczAxICogMC4xNikpO1xuICAgIGcuc3Ryb2tlQ2lyY2xlKGxlZnRYLCBsZWZ0WSwgcGFuUiAqICgwLjk1ICsgc3RyZXNzMDEgKiAwLjE2KSk7XG5cbiAgICAvLyBDaHJvbmljIGxvb3Agc3Bpbm5pbmcgcmluZyBhcm91bmQgQW15Z2RhbGEgaWYgY2hyb25pY0xvYWQgPiA1XG4gICAgaWYgKHRoaXMuc2ltLmNocm9uaWNMb2FkID4gNCkge1xuICAgICAgY29uc3Qgcm90ID0gdGhpcy5hbmltVGltZSAqIDIuNTtcbiAgICAgIGcubGluZVN0eWxlKDIuNSwgMHhmZjNiNGUsIE1hdGgubWluKDAuOSwgdGhpcy5zaW0uY2hyb25pY0xvYWQgLyAyNSkpO1xuICAgICAgZy5iZWdpblBhdGgoKTtcbiAgICAgIGcuYXJjKGxlZnRYLCBsZWZ0WSwgcGFuUiAqIDEuMjQsIHJvdCwgcm90ICsgTWF0aC5QSSAqIDEuMzUpO1xuICAgICAgZy5zdHJva2VQYXRoKCk7XG4gICAgfVxuXG4gICAgdGhpcy5hbXlnZGFsYVNwcml0ZS5zZXRQb3NpdGlvbihsZWZ0WCwgbGVmdFkpLnNldFNjYWxlKGFteWdTY2FsZSk7XG4gICAgdGhpcy5hbXlnZGFsYUxhYmVsLnNldFBvc2l0aW9uKGxlZnRYLCBsZWZ0WSArIHBhblIgKyA4KTtcblxuICAgIC8vIFJpZ2h0IFBhbiAoUGFyYXN5bXBhdGhldGljIFByZWZyb250YWwgQ29ydGV4IFx1MjAxNCBzaHJpbmtzIHdoZW4gc3RyZXNzIGRvbWluYXRlcyEpXG4gICAgY29uc3QgcHJlU2NhbGVGYWN0b3IgPSBNYXRoLm1heCgwLjU2LCAxLjE0IC0gc3RyZXNzMDEgKiAwLjUyICsgY2FsbTAxICogMC4xNik7XG4gICAgY29uc3QgcHJlUHVsc2UgPSAxICsgTWF0aC5zaW4odGhpcy5hbmltVGltZSAqIDIuNikgKiAwLjAzNTtcbiAgICBjb25zdCBwcmVTY2FsZSA9IHRoaXMuc3ByaXRlU2NhbGUgKiBwcmVTY2FsZUZhY3RvciAqIHByZVB1bHNlO1xuXG4gICAgZy5maWxsU3R5bGUoMHgwYzI0MzAsIDAuNzgpO1xuICAgIGcubGluZVN0eWxlKDIuNSwgMHgxNGUzYzksIDAuNDUgKyBjYWxtMDEgKiAwLjUpO1xuICAgIGcuZmlsbENpcmNsZShyaWdodFgsIHJpZ2h0WSwgcGFuUiAqIE1hdGgubWF4KDAuNzUsIHByZVNjYWxlRmFjdG9yICogMC45MikpO1xuICAgIGcuc3Ryb2tlQ2lyY2xlKHJpZ2h0WCwgcmlnaHRZLCBwYW5SICogTWF0aC5tYXgoMC43NSwgcHJlU2NhbGVGYWN0b3IgKiAwLjkyKSk7XG5cbiAgICB0aGlzLnByZWZyb250YWxTcHJpdGUuc2V0UG9zaXRpb24ocmlnaHRYLCByaWdodFkpLnNldFNjYWxlKHByZVNjYWxlKTtcbiAgICB0aGlzLnByZWZyb250YWxMYWJlbC5zZXRQb3NpdGlvbihyaWdodFgsIHJpZ2h0WSArIHBhblIgKyA4KTtcblxuICAgIC8vIEZ1bGNydW0gc3RhdHVzIGNhcHRpb25cbiAgICB0aGlzLmZ1bGNydW1TdGF0dXNUZXh0LnNldFBvc2l0aW9uKGN4LCBjeSArIDU2KTtcbiAgICBpZiAodGhpcy5zaW0uYnJhaW5GcmVlemUpIHtcbiAgICAgIHRoaXMuZnVsY3J1bVN0YXR1c1RleHQuc2V0VGV4dCgnT1ZFUkxPQUQnKS5zZXRDb2xvcignI2ZmNmI3OCcpO1xuICAgIH0gZWxzZSBpZiAoaW5UZWFsWm9uZSkge1xuICAgICAgdGhpcy5mdWxjcnVtU3RhdHVzVGV4dC5zZXRUZXh0KCdURUFMIEVRVUlMSUJSSVVNJykuc2V0Q29sb3IoJyMxNGUzYzknKTtcbiAgICB9IGVsc2UgaWYgKHRoaXMuc2ltLnN0cmVzcyA+IDY1KSB7XG4gICAgICB0aGlzLmZ1bGNydW1TdGF0dXNUZXh0LnNldFRleHQoJ1NZTVBBVEhFVElDIFNQSUtFJykuc2V0Q29sb3IoJyNmZjlmMWMnKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5mdWxjcnVtU3RhdHVzVGV4dC5zZXRUZXh0KCdTVEFCSUxJWklORycpLnNldENvbG9yKCcjOTNiMGM0Jyk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBzeW5jUHVsc2VTcHJpdGVzKCk6IHZvaWQge1xuICAgIGNvbnN0IGFjdGl2ZUlkcyA9IG5ldyBTZXQ8bnVtYmVyPigpO1xuXG4gICAgZm9yIChjb25zdCBwIG9mIHRoaXMuc2ltLnB1bHNlcykge1xuICAgICAgYWN0aXZlSWRzLmFkZChwLmlkKTtcbiAgICAgIGxldCBzcHJpdGUgPSB0aGlzLnB1bHNlU3ByaXRlcy5nZXQocC5pZCk7XG4gICAgICBpZiAoIXNwcml0ZSkge1xuICAgICAgICBzcHJpdGUgPSB0aGlzLmFkZC5pbWFnZSgwLCAwLCBTUFJJVEVfS0VZU1twLmtpbmRdKS5zZXREZXB0aCg5KTtcbiAgICAgICAgdGhpcy5wdWxzZVNwcml0ZXMuc2V0KHAuaWQsIHNwcml0ZSk7XG4gICAgICB9XG4gICAgICBjb25zdCBzeCA9IHRoaXMubm9ybVhUb1NjcmVlbihwLngpO1xuICAgICAgY29uc3Qgc3kgPSB0aGlzLm5vcm1ZVG9TY3JlZW4ocC55KTtcbiAgICAgIGNvbnN0IHB1bHNlQm9iID0gMSArIE1hdGguc2luKHAuYWdlICogNyArIHAucGhhc2VPZmZzZXQpICogMC4wNjtcbiAgICAgIHNwcml0ZS5zZXRQb3NpdGlvbihzeCwgc3kpO1xuICAgICAgc3ByaXRlLnNldFNjYWxlKHRoaXMuc3ByaXRlU2NhbGUgKiAwLjgyICogcHVsc2VCb2IpO1xuICAgICAgaWYgKHAua2luZCA9PT0gJ2FsYXJtJykge1xuICAgICAgICBzcHJpdGUuc2V0Um90YXRpb24oTWF0aC5zaW4ocC5hZ2UgKiA2KSAqIDAuMjIpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgc3ByaXRlLnNldFJvdGF0aW9uKDApO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIFJlbW92ZSBleHBpcmVkIHNwcml0ZXNcbiAgICBmb3IgKGNvbnN0IFtpZCwgc3ByaXRlXSBvZiB0aGlzLnB1bHNlU3ByaXRlcy5lbnRyaWVzKCkpIHtcbiAgICAgIGlmICghYWN0aXZlSWRzLmhhcyhpZCkpIHtcbiAgICAgICAgc3ByaXRlLmRlc3Ryb3koKTtcbiAgICAgICAgdGhpcy5wdWxzZVNwcml0ZXMuZGVsZXRlKGlkKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGRyYXdGb2N1c1JpbmdBbmRGeChkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgZyA9IHRoaXMuZnhHZng7XG4gICAgZy5jbGVhcigpO1xuXG4gICAgLy8gUGxheWVyIEZvY3VzIFJpbmcgLyBOZXVyby1TdGFiaWxpemVyXG4gICAgY29uc3QgcHggPSB0aGlzLm5vcm1YVG9TY3JlZW4odGhpcy5zaW0ucGxheWVyWCk7XG4gICAgY29uc3QgcHkgPSB0aGlzLm5vcm1ZVG9TY3JlZW4odGhpcy5zaW0ucGxheWVyWSk7XG4gICAgY29uc3QgcmluZ1cgPSBNYXRoLm1heCg1NCwgKHRoaXMucGxheVJpZ2h0IC0gdGhpcy5wbGF5TGVmdCkgKiAwLjE0NSk7XG4gICAgY29uc3QgcmluZ0ggPSAyMjtcbiAgICBjb25zdCBpc0Zyb3plbiA9IHRoaXMuc2ltLmJyYWluRnJlZXplO1xuICAgIGNvbnN0IGNvbCA9IGlzRnJvemVuID8gMHhmZjNiNGUgOiB0aGlzLnNpbS5jYWZmZWluZVRpbWVyID4gMCA/IDB4ZmZkMTY2IDogMHgxNGUzYzk7XG5cbiAgICAvLyBPdXRlciBnbG93IHBsYXRlXG4gICAgZy5maWxsU3R5bGUoY29sLCAwLjE2KTtcbiAgICBnLmZpbGxSb3VuZGVkUmVjdChweCAtIHJpbmdXICogMC41LCBweSAtIHJpbmdIICogMC41LCByaW5nVywgcmluZ0gsIDExKTtcbiAgICBnLmxpbmVTdHlsZSgzLCBjb2wsIDAuOTUpO1xuICAgIGcuc3Ryb2tlUm91bmRlZFJlY3QocHggLSByaW5nVyAqIDAuNSwgcHkgLSByaW5nSCAqIDAuNSwgcmluZ1csIHJpbmdILCAxMSk7XG5cbiAgICAvLyBDZW50ZXIgZm9jdXMgcmV0aWNsZVxuICAgIGcuZmlsbFN0eWxlKDB4ZThmNGY4LCAwLjkpO1xuICAgIGcuZmlsbENpcmNsZShweCwgcHksIDQuNSk7XG5cbiAgICAvLyBJbnZlcnRlZCBpbmRpY2F0b3IgY2hldnJvbnMgZHVyaW5nIEJyYWluIEZyZWV6ZVxuICAgIGlmIChpc0Zyb3plbikge1xuICAgICAgY29uc3Qgaml0dGVyID0gTWF0aC5zaW4odGhpcy5hbmltVGltZSAqIDI4KSAqIDM7XG4gICAgICBnLmxpbmVTdHlsZSgyLjUsIDB4ZmZkNmRjLCAwLjg1KTtcbiAgICAgIGcuc3Ryb2tlQ2lyY2xlKHB4ICsgaml0dGVyLCBweSwgcmluZ1cgKiAwLjM0KTtcbiAgICB9XG5cbiAgICAvLyBFeHBhbmRpbmcgRGVlcCBCcmVhdGggd2F2ZXNcbiAgICBmb3IgKGxldCBpID0gdGhpcy5icmVhdGhXYXZlcy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3QgdyA9IHRoaXMuYnJlYXRoV2F2ZXNbaV07XG4gICAgICB3LnJhZGl1cyArPSBkdCAqIDQ4MDtcbiAgICAgIHcuYWxwaGEgPSBNYXRoLm1heCgwLCAxIC0gdy5yYWRpdXMgLyB3Lm1heFJhZGl1cyk7XG4gICAgICBnLmxpbmVTdHlsZSg2ICogdy5hbHBoYSwgMHgxNGUzYzksIHcuYWxwaGEgKiAwLjc1KTtcbiAgICAgIGcuc3Ryb2tlQ2lyY2xlKHRoaXMuZnVsY3J1bVgsIHRoaXMuZnVsY3J1bVksIHcucmFkaXVzKTtcbiAgICAgIGlmICh3LnJhZGl1cyA+PSB3Lm1heFJhZGl1cykge1xuICAgICAgICB0aGlzLmJyZWF0aFdhdmVzLnNwbGljZShpLCAxKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBCdXJzdCBwYXJ0aWNsZXNcbiAgICBmb3IgKGxldCBpID0gdGhpcy5wYXJ0aWNsZXMubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IHB0ID0gdGhpcy5wYXJ0aWNsZXNbaV07XG4gICAgICBwdC5saWZlICs9IGR0O1xuICAgICAgcHQueCArPSBwdC52eCAqIGR0O1xuICAgICAgcHQueSArPSBwdC52eSAqIGR0O1xuICAgICAgcHQudnggKj0gMC45NDtcbiAgICAgIHB0LnZ5ICo9IDAuOTQ7XG4gICAgICBjb25zdCBhID0gTWF0aC5tYXgoMCwgMSAtIHB0LmxpZmUgLyBwdC5tYXhMaWZlKTtcbiAgICAgIGcuZmlsbFN0eWxlKHB0LmNvbG9yLCBhKTtcbiAgICAgIGcuZmlsbENpcmNsZShwdC54LCBwdC55LCBwdC5yYWRpdXMgKiBhKTtcbiAgICAgIGlmIChwdC5saWZlID49IHB0Lm1heExpZmUpIHtcbiAgICAgICAgdGhpcy5wYXJ0aWNsZXMuc3BsaWNlKGksIDEpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIEZsb2F0aW5nIGNhbGxvdXQgdGV4dHNcbiAgICBmb3IgKGxldCBpID0gdGhpcy5mbG9hdGluZ1RleHRzLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCBmdCA9IHRoaXMuZmxvYXRpbmdUZXh0c1tpXTtcbiAgICAgIGZ0LmxpZmUgKz0gZHQ7XG4gICAgICBmdC50ZXh0LnkgKz0gZnQudnkgKiBkdDtcbiAgICAgIGZ0LnRleHQuc2V0QWxwaGEoTWF0aC5tYXgoMCwgMSAtIGZ0LmxpZmUgLyBmdC5tYXhMaWZlKSk7XG4gICAgICBpZiAoZnQubGlmZSA+PSBmdC5tYXhMaWZlKSB7XG4gICAgICAgIGZ0LnRleHQuZGVzdHJveSgpO1xuICAgICAgICB0aGlzLmZsb2F0aW5nVGV4dHMuc3BsaWNlKGksIDEpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZHJhd1R1bm5lbFZpc2lvbigpOiB2b2lkIHtcbiAgICBjb25zdCBnID0gdGhpcy52aWduZXR0ZUdmeDtcbiAgICBnLmNsZWFyKCk7XG5cbiAgICBjb25zdCB0diA9IHRoaXMuc2ltLnR1bm5lbFZpc2lvbjtcbiAgICB0aGlzLmZyZWV6ZUJhbm5lclRleHQuc2V0VmlzaWJsZSh0aGlzLnNpbS5zY3JlZW4gPT09ICdwbGF5aW5nJyAmJiB0aGlzLnNpbS5icmFpbkZyZWV6ZSk7XG4gICAgaWYgKHRoaXMuc2ltLmJyYWluRnJlZXplKSB7XG4gICAgICBjb25zdCBzID0gMSArIE1hdGguc2luKHRoaXMuYW5pbVRpbWUgKiA4KSAqIDAuMDQ7XG4gICAgICB0aGlzLmZyZWV6ZUJhbm5lclRleHQuc2V0U2NhbGUocyk7XG4gICAgfVxuXG4gICAgaWYgKHR2IDw9IDAuMDIgfHwgdGhpcy5zaW0uc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcblxuICAgIGNvbnN0IHcgPSB0aGlzLnZpZXdXO1xuICAgIGNvbnN0IGggPSB0aGlzLnZpZXdIO1xuICAgIGNvbnN0IHB1bHNlID0gMC44NSArIE1hdGguc2luKHRoaXMuYW5pbVRpbWUgKiAoNSArIHR2ICogOCkpICogMC4xNTtcbiAgICBjb25zdCBib3JkZXJEZXB0aCA9IE1hdGgubWluKHcsIGgpICogKDAuMTIgKyB0diAqIDAuMjQpO1xuICAgIGNvbnN0IHN0ZXBzID0gNjtcblxuICAgIC8vIExheWVyZWQgZGFyay1hbWJlciB2aWduZXR0ZSBiYXJzIGZyYW1pbmcgdGhlIG5hcnJvd2VkIHR1bm5lbCB2aXNpb25cbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IHN0ZXBzOyBpKyspIHtcbiAgICAgIGNvbnN0IGZyYWMgPSAoaSArIDEpIC8gc3RlcHM7XG4gICAgICBjb25zdCBhbHBoYSA9IHR2ICogMC4xNiAqIGZyYWMgKiBwdWxzZTtcbiAgICAgIGNvbnN0IGluc2V0ID0gYm9yZGVyRGVwdGggKiAoMSAtIGZyYWMgKiAwLjg1KTtcbiAgICAgIGNvbnN0IHRpbnQgPSB0aGlzLnNpbS5icmFpbkZyZWV6ZSA/IDB4MmEwNjEwIDogMHgxYTBjMDg7XG4gICAgICBnLmZpbGxTdHlsZSh0aW50LCBhbHBoYSk7XG4gICAgICBnLmZpbGxSZWN0KDAsIDAsIHcsIGluc2V0KTsgLy8gdG9wXG4gICAgICBnLmZpbGxSZWN0KDAsIGggLSBpbnNldCwgdywgaW5zZXQpOyAvLyBib3R0b21cbiAgICAgIGcuZmlsbFJlY3QoMCwgaW5zZXQsIGluc2V0ICogMS4xNSwgaCAtIGluc2V0ICogMik7IC8vIGxlZnRcbiAgICAgIGcuZmlsbFJlY3QodyAtIGluc2V0ICogMS4xNSwgaW5zZXQsIGluc2V0ICogMS4xNSwgaCAtIGluc2V0ICogMik7IC8vIHJpZ2h0XG4gICAgfVxuXG4gICAgLy8gUHVsc2luZyBhbWJlci9jcmltc29uIHBlcmltZXRlciBjaXJjdWl0IGZyYW1lXG4gICAgY29uc3QgZWRnZUNvbG9yID0gdGhpcy5zaW0uYnJhaW5GcmVlemUgPyAweGZmM2I0ZSA6IDB4ZmY5ZjFjO1xuICAgIGcubGluZVN0eWxlKDQsIGVkZ2VDb2xvciwgdHYgKiAwLjY1ICogcHVsc2UpO1xuICAgIGcuc3Ryb2tlUmVjdCg0LCA0LCB3IC0gOCwgaCAtIDgpO1xuICB9XG59XG4iXSwKICAibWFwcGluZ3MiOiAiOzs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7OztBQUFBO0FBQUE7QUFBQSxhQUFPLFVBQVUsV0FBVztBQUFBO0FBQUE7OztBQ0E1QixNQUFBQSxpQkFBbUI7OztBQzREbkIsTUFBTSwwQkFBMEI7QUFHaEMsTUFBTSxtQkFBbUIsb0JBQUksUUFBMkI7QUFFeEQsV0FBUyxnQkFBOEM7QUFDckQsV0FBUSxXQUErQztBQUFBLEVBQ3pEO0FBRUEsV0FBUyxnQkFDUCxTQUNBLElBQ1k7QUFDWixRQUFJLGlCQUFpQixJQUFJLE9BQU8sR0FBRztBQUNqQyxhQUFPLFFBQVEsT0FBTyxJQUFJLE1BQU0sd0JBQXdCLENBQUM7QUFBQSxJQUMzRDtBQUNBLFdBQU8sSUFBSSxRQUFXLENBQUMsU0FBUyxXQUFXO0FBQ3pDLFVBQUksVUFBVTtBQUNkLFlBQU0sUUFBUSxXQUFXLE1BQU07QUFDN0IsWUFBSSxRQUFTO0FBQ2Isa0JBQVU7QUFDVix5QkFBaUIsSUFBSSxPQUFPO0FBQzVCLGdCQUFRO0FBQUEsVUFDTjtBQUFBLFFBQ0Y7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
