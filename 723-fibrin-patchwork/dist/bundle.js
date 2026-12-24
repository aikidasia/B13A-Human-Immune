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

  // ../tmp/pf-build-phaser-shim-5jB94N/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-5jB94N/phaser-global-shim.cjs"(exports, module) {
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
  var AUDIO_TRACKS = {
    bgm: "assets/audio/bgm_vascular.mp3",
    platelet: "assets/audio/sfx_platelet.wav",
    weave: "assets/audio/sfx_weave.wav",
    truss: "assets/audio/sfx_truss.wav",
    snap: "assets/audio/sfx_snap.wav",
    pulse_warn: "assets/audio/sfx_pulse_warn.wav",
    plasmin: "assets/audio/sfx_plasmin.wav",
    bonus: "assets/audio/sfx_bonus.wav",
    shoo: "assets/audio/sfx_shoo.wav",
    adrenaline: "assets/audio/sfx_adrenaline.wav"
  };
  var VascularAudio = class {
    manager;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.manager = createAudio({
        bgmVolume: 0.36,
        sfxVolume: 0.72,
        muteStorageKey: "fibrin_patchwork_muted",
        defaultSfxMinGapMs: 45
      });
    }
    async init() {
      if (this.loaded) return;
      this.loaded = true;
      try {
        await this.manager.load(AUDIO_TRACKS);
      } catch {
      }
    }
    unlockAndStartBgm() {
      this.manager.unlock();
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.manager.playBgm("bgm", { loop: true, volume: 0.36, fadeMs: 600 });
      }
    }
    playSfx(key, volume = 0.8, jitter = 0.06) {
      this.manager.playSfx(key, { volume, jitter });
    }
    toggleMute() {
      this.manager.unlock();
      return this.manager.toggleMute();
    }
    isMuted() {
      return this.manager.isMuted();
    }
    dispose() {
      this.manager.dispose();
    }
  };

  // src/scenes/VascularScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());

  // src/storage.ts
  var DEFAULT_RECORDS = {
    highScore: 0,
    bestShift: 1,
    totalHealed: 0
  };
  async function loadRecords() {
    const raw = await loadState("fibrin_records", DEFAULT_RECORDS);
    return {
      highScore: Number.isFinite(raw?.highScore) ? Math.max(0, raw.highScore) : 0,
      bestShift: Number.isFinite(raw?.bestShift) ? Math.max(1, raw.bestShift) : 1,
      totalHealed: Number.isFinite(raw?.totalHealed) ? Math.max(0, raw.totalHealed) : 0
    };
  }
  async function saveRecords(records) {
    await saveState("fibrin_records", {
      highScore: Math.floor(records.highScore),
      bestShift: Math.floor(records.bestShift),
      totalHealed: Math.floor(records.totalHealed)
    });
  }

  // src/systems/Simulation.ts
  var WORLD_W = 1280;
  var WORLD_H = 720;
  var TOP_WALL_Y = 178;
  var BOT_WALL_Y = 542;
  var CONSTRICTION_X = 1070;
  var PLATELET_COST = 12;
  var STRAND_COST = 8;
  var MAX_STRAND_LEN = 250;
  var SEAL_THRESHOLD = 0.72;
  var VascularSimulation = class {
    screen = "title";
    paused = false;
    tool = "weave";
    bloodVolume = 100;
    pressure = 22;
    ruptureTimer = 0;
    energy = 100;
    score = 0;
    highScore = 0;
    bestShift = 1;
    shift = 1;
    shiftsCleared = 0;
    breachesHealedInShift = 0;
    breachesTargetInShift = 2;
    totalBreachesHealed = 0;
    combo = 1;
    comboTimer = 0;
    time = 0;
    pulsePhase = 0;
    pulseIntensity = 0;
    scrollOffset = 0;
    adrenalineTimer = 0;
    nextAdrenalineIn = 18;
    nextWbcIn = 14;
    nextBreachSpawnIn = 0;
    pressureWarnCooldown = 0;
    leakFlash = 0;
    alertText = "";
    alertKind = "normal";
    alertTimer = 0;
    gameOverReason = "";
    cursorWorld = { x: WORLD_W * 0.5, y: WORLD_H * 0.5 };
    breaches = [];
    platelets = [];
    strands = [];
    triangles = [];
    rbcs = [];
    rogueClots = [];
    wbcs = [];
    particles = [];
    callouts = [];
    events = [];
    nextId = 1;
    lastBreachSide = "bottom";
    rngState = 133791;
    constructor() {
      this.seedAmbientWorld();
    }
    rand() {
      this.rngState = this.rngState * 1664525 + 1013904223 >>> 0;
      return this.rngState / 4294967296;
    }
    randRange(min, max) {
      return min + this.rand() * (max - min);
    }
    setRecords(highScore, bestShift) {
      this.highScore = Math.max(this.highScore, highScore);
      this.bestShift = Math.max(this.bestShift, bestShift);
    }
    seedAmbientWorld() {
      this.breaches = [];
      this.platelets = [];
      this.strands = [];
      this.triangles = [];
      this.rogueClots = [];
      this.wbcs = [];
      this.particles = [];
      this.callouts = [];
      this.rbcs = [];
      for (let i = 0; i < 42; i++) {
        this.rbcs.push(this.createRbc(this.randRange(0, WORLD_W)));
      }
    }
    startNewRun() {
      this.screen = "playing";
      this.paused = false;
      this.tool = "weave";
      this.bloodVolume = 100;
      this.pressure = 22;
      this.ruptureTimer = 0;
      this.energy = 100;
      this.score = 0;
      this.shift = 1;
      this.shiftsCleared = 0;
      this.breachesHealedInShift = 0;
      this.breachesTargetInShift = 2;
      this.totalBreachesHealed = 0;
      this.combo = 1;
      this.comboTimer = 0;
      this.adrenalineTimer = 0;
      this.nextAdrenalineIn = 20;
      this.nextWbcIn = 15;
      this.nextBreachSpawnIn = 0;
      this.pressureWarnCooldown = 0;
      this.leakFlash = 0;
      this.gameOverReason = "";
      this.alertText = "";
      this.alertTimer = 0;
      this.seedAmbientWorld();
      const first = this.spawnBreach("top", 580, 175);
      if (first) {
        this.forceAddPlatelet(first.x - first.width * 0.44, TOP_WALL_Y + 4, first.id);
        this.forceAddPlatelet(first.x + first.width * 0.44, TOP_WALL_Y + 4, first.id);
      }
      this.showAlert("SHIFT 1 \u2022 SEAL THE BREACH!", "normal", 2.6);
    }
    createRbc(x) {
      const laneY = this.randRange(TOP_WALL_Y + 26, BOT_WALL_Y - 26);
      const centerDist = Math.abs(laneY - WORLD_H * 0.5) / ((BOT_WALL_Y - TOP_WALL_Y) * 0.5);
      const speedFactor = 1.15 - 0.35 * centerDist * centerDist;
      const scale = this.randRange(0.145, 0.19);
      return {
        id: this.nextId++,
        x,
        y: laneY,
        vx: this.randRange(118, 165) * speedFactor,
        vy: this.randRange(-8, 8),
        radius: 256 * scale * 0.42,
        angle: this.randRange(0, Math.PI * 2),
        spin: this.randRange(-1.8, 1.8),
        scale,
        leakingBreachId: null,
        escaped: false
      };
    }
    spawnBreach(forcedSide, forcedX, forcedWidth) {
      const side = forcedSide ?? (this.lastBreachSide === "top" ? "bottom" : "top");
      this.lastBreachSide = side;
      const width = forcedWidth ?? Math.min(225, 165 + this.shift * 10 + this.randRange(-10, 16));
      let x = forcedX ?? this.randRange(320, 820);
      for (let attempt = 0; attempt < 10 && forcedX === void 0; attempt++) {
        const candidate = this.randRange(300, 840);
        const conflict = this.breaches.some(
          (b) => b.side === side && Math.abs(b.x - candidate) < (b.width + width) * 0.65 + 45
        );
        if (!conflict) {
          x = candidate;
          break;
        }
      }
      const breach = {
        id: this.nextId++,
        side,
        x,
        width,
        depth: 62,
        sealCoverage: 0,
        regenProgress: 0,
        state: "open",
        triangleCount: 0,
        leakRate: 1,
        pulseGlow: 1,
        dissolveFlash: 0
      };
      this.breaches.push(breach);
      this.events.push({ type: "breach_open", x: breach.x, y: side === "top" ? TOP_WALL_Y : BOT_WALL_Y });
      return breach;
    }
    forceAddPlatelet(x, y, breachId) {
      const p = {
        id: this.nextId++,
        x,
        y,
        breachId,
        radius: 17,
        pulsePhase: this.randRange(0, Math.PI * 2),
        bornAt: this.time
      };
      this.platelets.push(p);
      return p;
    }
    showAlert(text, kind = "normal", duration = 2.6) {
      this.alertText = text;
      this.alertKind = kind;
      this.alertTimer = duration;
    }
    addCallout(x, y, text, color = "#ffe598") {
      this.callouts.push({ x, y, text, color, life: 1.15, maxLife: 1.15 });
    }
    spawnParticles(x, y, count, color, speed = 110) {
      for (let i = 0; i < count; i++) {
        const a = this.randRange(0, Math.PI * 2);
        const sp = this.randRange(speed * 0.35, speed);
        const life = this.randRange(0.28, 0.65);
        this.particles.push({
          x,
          y,
          vx: Math.cos(a) * sp,
          vy: Math.sin(a) * sp,
          life,
          maxLife: life,
          size: this.randRange(2.5, 6.5),
          color
        });
      }
      if (this.particles.length > 260) {
        this.particles.splice(0, this.particles.length - 260);
      }
    }
    getAdrenalineOffset() {
      if (this.adrenalineTimer <= 0 || this.screen !== "playing") {
        return { dx: 0, dy: 0 };
      }
      return {
        dx: Math.sin(this.time * 29) * 9 + Math.cos(this.time * 43) * 5,
        dy: Math.cos(this.time * 33) * 9 + Math.sin(this.time * 47) * 5
      };
    }
    findPlateletAt(x, y, extraRadius = 18) {
      let best = null;
      let bestDist = Infinity;
      for (const p of this.platelets) {
        const d = Math.hypot(p.x - x, p.y - y);
        if (d <= p.radius + extraRadius && d < bestDist) {
          best = p;
          bestDist = d;
        }
      }
      return best;
    }
    findBreachForAnchor(x, y) {
      for (const b of this.breaches) {
        const wallY = b.side === "top" ? TOP_WALL_Y : BOT_WALL_Y;
        const halfW = b.width * 0.5 + 54;
        if (x < b.x - halfW || x > b.x + halfW) continue;
        const minY = b.side === "top" ? wallY - b.depth - 14 : wallY - 46;
        const maxY = b.side === "top" ? wallY + 46 : wallY + b.depth + 14;
        if (y >= minY && y <= maxY) {
          const clampedX = Math.max(b.x - halfW + 6, Math.min(b.x + halfW - 6, x));
          const clampedY = Math.max(minY + 6, Math.min(maxY - 6, y));
          return { breach: b, clampedX, clampedY };
        }
      }
      return null;
    }
    findHealedBreachAt(x, y) {
      for (const b of this.breaches) {
        if (b.state !== "healed") continue;
        const wallY = b.side === "top" ? TOP_WALL_Y : BOT_WALL_Y;
        const cy = b.side === "top" ? wallY - 12 : wallY + 12;
        if (Math.abs(x - b.x) <= b.width * 0.68 + 30 && Math.abs(y - cy) <= 95) {
          return b;
        }
      }
      return null;
    }
    tryInteractHazardAt(x, y, isPlasmin) {
      for (let i = this.rogueClots.length - 1; i >= 0; i--) {
        const c = this.rogueClots[i];
        if (Math.hypot(c.x - x, c.y - y) <= c.radius + 26) {
          c.hp -= isPlasmin ? 2 : 1;
          c.hitFlash = 0.22;
          if (c.hp <= 0) {
            this.rogueClots.splice(i, 1);
            this.pressure = Math.max(18, this.pressure - (c.lodged ? 20 : 8));
            const pts = 60;
            this.addScore(pts);
            this.energy = Math.min(100, this.energy + 6);
            this.spawnParticles(c.x, c.y, 18, isPlasmin ? 5173970 : 16743252, 140);
            this.addCallout(c.x, c.y - 16, `CLOT CLEARED +${pts}`, isPlasmin ? "#7cfce5" : "#ffd166");
            this.events.push({ type: isPlasmin ? "plasmin" : "shoo", x: c.x, y: c.y });
          } else {
            this.spawnParticles(c.x, c.y, 8, 16755021, 90);
            this.addCallout(c.x, c.y - 14, "CRACKED!", "#ffb76b");
            this.events.push({ type: "shoo", x: c.x, y: c.y });
          }
          return true;
        }
      }
      for (const w of this.wbcs) {
        if (Math.hypot(w.x - x, w.y - y) <= w.radius + 24) {
          w.shooedTimer = 3.2;
          w.targetStrandId = null;
          w.hitFlash = 0.25;
          const pushAngle = Math.atan2(w.y - y, w.x - x);
          w.vx = Math.cos(pushAngle) * 190 + 130;
          w.vy = Math.sin(pushAngle) * 160;
          this.addScore(35);
          this.spawnParticles(w.x, w.y, 12, 12121087, 120);
          this.addCallout(w.x, w.y - 20, "WBC SHOOED +35", "#c4f6ff");
          this.events.push({ type: "shoo", x: w.x, y: w.y });
          return true;
        }
      }
      return false;
    }
    tryPlacePlatelet(x, y) {
      if (this.screen !== "playing" || this.paused) return null;
      const existing = this.findPlateletAt(x, y, 10);
      if (existing) return existing;
      const spot = this.findBreachForAnchor(x, y);
      if (!spot) return null;
      if (this.energy < PLATELET_COST) {
        this.addCallout(x, y - 16, "LOW ATP ENERGY", "#ff8c7a");
        return null;
      }
      this.energy -= PLATELET_COST;
      const p = this.forceAddPlatelet(spot.clampedX, spot.clampedY, spot.breach.id);
      this.spawnParticles(p.x, p.y, 10, 16238940, 85);
      this.events.push({ type: "platelet", x: p.x, y: p.y });
      return p;
    }
    tryWeaveStrand(aId, bId) {
      if (this.screen !== "playing" || this.paused) return null;
      if (aId === bId) return null;
      const a = this.platelets.find((p) => p.id === aId);
      const b = this.platelets.find((p) => p.id === bId);
      if (!a || !b) return null;
      const dist = Math.hypot(a.x - b.x, a.y - b.y);
      if (dist > MAX_STRAND_LEN || dist < 18) {
        this.addCallout((a.x + b.x) * 0.5, (a.y + b.y) * 0.5, "TOO FAR TO WEAVE", "#ffb478");
        return null;
      }
      const exists = this.strands.some(
        (s) => s.aId === aId && s.bId === bId || s.aId === bId && s.bId === aId
      );
      if (exists) return null;
      if (this.energy < STRAND_COST) {
        this.addCallout((a.x + b.x) * 0.5, (a.y + b.y) * 0.5, "LOW ATP ENERGY", "#ff8c7a");
        return null;
      }
      this.energy -= STRAND_COST;
      const breachId = a.breachId;
      const prevTriangles = this.triangles.length;
      const strand = {
        id: this.nextId++,
        aId,
        bId,
        breachId,
        health: 100,
        maxHealth: 100,
        tension: 0,
        triangulated: false,
        vibration: 1,
        wbcNibbled: 0
      };
      this.strands.push(strand);
      this.recomputeTrusses();
      const midX = (a.x + b.x) * 0.5;
      const midY = (a.y + b.y) * 0.5;
      this.spawnParticles(midX, midY, 12, 16770456, 95);
      if (this.triangles.length > prevTriangles) {
        this.addScore(45);
        this.addCallout(midX, midY - 14, "TRUSS LOCK! +45", "#ffe598");
        this.events.push({ type: "truss", x: midX, y: midY });
      } else {
        this.addScore(15);
        this.events.push({ type: "weave", x: midX, y: midY });
      }
      return strand;
    }
    tryApplyPlasminAt(x, y) {
      if (this.screen !== "playing" || this.paused) return false;
      if (this.tryInteractHazardAt(x, y, true)) {
        return true;
      }
      const healed = this.findHealedBreachAt(x, y);
      if (healed) {
        this.dissolveBreach(healed);
        return true;
      }
      for (const b of this.breaches) {
        const wallY = b.side === "top" ? TOP_WALL_Y : BOT_WALL_Y;
        if (Math.abs(x - b.x) <= b.width * 0.65 && Math.abs(y - wallY) <= 90) {
          if (b.state === "sealed") {
            this.addCallout(b.x, wallY, `HEALING ${Math.round(b.regenProgress * 100)}%`, "#98f5e1");
            return true;
          }
        }
      }
      return false;
    }
    dissolveBreach(breach) {
      const wallY = breach.side === "top" ? TOP_WALL_Y : BOT_WALL_Y;
      for (const p of this.platelets) {
        if (p.breachId === breach.id) {
          this.spawnParticles(p.x, p.y, 10, 5173970, 110);
        }
      }
      this.platelets = this.platelets.filter((p) => p.breachId !== breach.id);
      this.strands = this.strands.filter((s) => s.breachId !== breach.id);
      this.breaches = this.breaches.filter((b) => b.id !== breach.id);
      this.recomputeTrusses();
      const pts = Math.round(250 * this.combo);
      this.addScore(pts);
      this.combo = Math.min(4, this.combo + 0.5);
      this.comboTimer = 14;
      this.energy = Math.min(100, this.energy + 34);
      this.bloodVolume = Math.min(100, this.bloodVolume + 8);
      this.pressure = Math.max(18, this.pressure - 12);
      this.breachesHealedInShift += 1;
      this.totalBreachesHealed += 1;
      this.spawnParticles(breach.x, wallY, 28, 5173970, 165);
      this.spawnParticles(breach.x, wallY, 16, 16770456, 120);
      this.addCallout(breach.x, wallY + (breach.side === "top" ? 28 : -28), `CLEAN DISSOLVE +${pts}`, "#7cfce5");
      this.events.push({ type: "plasmin", x: breach.x, y: wallY });
      this.events.push({ type: "bonus", x: breach.x, y: wallY });
      if (this.breachesHealedInShift >= this.breachesTargetInShift) {
        this.advanceShift();
      } else if (this.breaches.length === 0) {
        this.nextBreachSpawnIn = 1.2;
      }
    }
    advanceShift() {
      this.shiftsCleared += 1;
      this.shift += 1;
      this.bestShift = Math.max(this.bestShift, this.shift);
      this.breachesHealedInShift = 0;
      this.breachesTargetInShift = Math.min(6, 2 + this.shift);
      const bonus = 200 * this.shiftsCleared;
      this.addScore(bonus);
      this.energy = Math.min(100, this.energy + 25);
      this.bloodVolume = Math.min(100, this.bloodVolume + 12);
      this.showAlert(`SHIFT ${this.shift} \u2022 +${bonus} SHIFT BONUS!`, "teal", 3);
      this.events.push({ type: "shift_clear" });
      this.nextBreachSpawnIn = 1.5;
    }
    addScore(points) {
      this.score += points;
      if (this.score > this.highScore) {
        this.highScore = this.score;
      }
    }
    recomputeTrusses() {
      const adj = /* @__PURE__ */ new Map();
      for (const s of this.strands) {
        s.triangulated = false;
        if (!adj.has(s.aId)) adj.set(s.aId, /* @__PURE__ */ new Set());
        if (!adj.has(s.bId)) adj.set(s.bId, /* @__PURE__ */ new Set());
        adj.get(s.aId).add(s.bId);
        adj.get(s.bId).add(s.aId);
      }
      const plateletMap = /* @__PURE__ */ new Map();
      for (const p of this.platelets) plateletMap.set(p.id, p);
      const triKeys = /* @__PURE__ */ new Set();
      const newTriangles = [];
      const breachTriCounts = /* @__PURE__ */ new Map();
      for (const s of this.strands) {
        const neighborsA = adj.get(s.aId);
        const neighborsB = adj.get(s.bId);
        if (!neighborsA || !neighborsB) continue;
        for (const cId of neighborsA) {
          if (cId !== s.bId && neighborsB.has(cId)) {
            s.triangulated = true;
            const sorted = [s.aId, s.bId, cId].sort((u, v) => u - v);
            const key = `${sorted[0]}_${sorted[1]}_${sorted[2]}`;
            if (!triKeys.has(key)) {
              triKeys.add(key);
              const pa = plateletMap.get(sorted[0]);
              const pb = plateletMap.get(sorted[1]);
              const pc = plateletMap.get(sorted[2]);
              if (pa && pb && pc) {
                const breach = this.breaches.find((b) => b.id === s.breachId);
                newTriangles.push({
                  ax: pa.x,
                  ay: pa.y,
                  bx: pb.x,
                  by: pb.y,
                  cx: pc.x,
                  cy: pc.y,
                  breachId: s.breachId,
                  healed: breach?.state === "healed"
                });
                breachTriCounts.set(s.breachId, (breachTriCounts.get(s.breachId) ?? 0) + 1);
              }
            }
          }
        }
      }
      this.triangles = newTriangles;
      for (const b of this.breaches) {
        b.triangleCount = breachTriCounts.get(b.id) ?? 0;
        const wallY = b.side === "top" ? TOP_WALL_Y : BOT_WALL_Y;
        const breachStrands = this.strands.filter((s) => s.breachId === b.id);
        if (breachStrands.length === 0) {
          b.sealCoverage = 0;
          if (b.state === "sealed") b.state = "open";
          continue;
        }
        const samples = 14;
        let covered = 0;
        for (let i = 0; i < samples; i++) {
          const sx = b.x - b.width * 0.46 + i / (samples - 1) * (b.width * 0.92);
          let sampleWeight = 0;
          for (const s of breachStrands) {
            const pa = plateletMap.get(s.aId);
            const pb = plateletMap.get(s.bId);
            if (!pa || !pb) continue;
            const d = pointToSegmentDist(sx, wallY, pa.x, pa.y, pb.x, pb.y);
            if (d < 42) {
              sampleWeight = Math.max(sampleWeight, s.triangulated ? 1.25 : 0.92);
            }
          }
          covered += Math.min(1, sampleWeight);
        }
        const triBonus = Math.min(0.24, b.triangleCount * 0.12);
        b.sealCoverage = Math.min(1, covered / samples + triBonus);
        if (b.state === "open" && b.sealCoverage >= SEAL_THRESHOLD) {
          b.state = "sealed";
          this.addCallout(b.x, wallY + (b.side === "top" ? 28 : -28), "BREACH SEALED! HEALING...", "#ffe598");
        } else if (b.state === "sealed" && b.sealCoverage < SEAL_THRESHOLD * 0.72) {
          b.state = "open";
        }
      }
    }
    step(rawDt) {
      const dt = Math.min(0.05, Math.max(0, rawDt));
      if (dt <= 0) return;
      this.time += dt;
      const bpm = this.adrenalineTimer > 0 ? 116 : 74 + Math.min(26, (this.shift - 1) * 5);
      this.pulsePhase += dt * bpm / 60;
      const beatFrac = this.pulsePhase % 1;
      const peak1 = Math.exp(-Math.pow((beatFrac - 0.14) / 0.065, 2));
      const peak2 = 0.55 * Math.exp(-Math.pow((beatFrac - 0.3) / 0.08, 2));
      this.pulseIntensity = Math.min(1, peak1 + peak2);
      const flowSpeed = 1 + this.pulseIntensity * 0.75 + (this.adrenalineTimer > 0 ? 0.3 : 0);
      this.scrollOffset = (this.scrollOffset + dt * 52 * flowSpeed) % 2048;
      this.updateParticlesAndCallouts(dt);
      if (this.screen !== "playing" || this.paused) {
        this.updateRbcs(dt, flowSpeed, false);
        return;
      }
      if (this.alertTimer > 0) this.alertTimer = Math.max(0, this.alertTimer - dt);
      if (this.leakFlash > 0) this.leakFlash = Math.max(0, this.leakFlash - dt * 2.5);
      if (this.pressureWarnCooldown > 0) this.pressureWarnCooldown = Math.max(0, this.pressureWarnCooldown - dt);
      if (this.comboTimer > 0) {
        this.comboTimer -= dt;
        if (this.comboTimer <= 0) this.combo = 1;
      }
      const energyRegen = 6.2 + (this.shift > 2 ? 1 : 0);
      this.energy = Math.min(100, this.energy + energyRegen * dt);
      const maxConcurrent = this.shift === 1 ? 1 : this.shift === 2 ? 2 : Math.min(3, 2 + Math.floor((this.shift - 2) / 2));
      const remainingToSpawn = this.breachesTargetInShift - this.breachesHealedInShift - this.breaches.length;
      if (remainingToSpawn > 0 && this.breaches.length < maxConcurrent) {
        this.nextBreachSpawnIn -= dt;
        if (this.nextBreachSpawnIn <= 0) {
          this.spawnBreach();
          this.nextBreachSpawnIn = Math.max(5.5, 10.5 - this.shift * 0.8);
        }
      }
      if (this.shift >= 2) {
        if (this.adrenalineTimer > 0) {
          this.adrenalineTimer = Math.max(0, this.adrenalineTimer - dt);
        } else {
          this.nextAdrenalineIn -= dt;
          if (this.nextAdrenalineIn <= 0) {
            this.adrenalineTimer = 4.5;
            this.nextAdrenalineIn = Math.max(15, 24 - this.shift * 1.4);
            this.showAlert("ADRENALINE SURGE! AIM ERRATIC", "danger", 3.4);
            this.events.push({ type: "adrenaline" });
          }
        }
      }
      if (this.shift >= 2 || this.breachesHealedInShift >= 1) {
        this.nextWbcIn -= dt;
        if (this.nextWbcIn <= 0 && this.wbcs.length < (this.shift >= 3 ? 2 : 1) && this.strands.length > 0) {
          this.spawnWbc();
          this.nextWbcIn = Math.max(10, 18 - this.shift * 1.3);
        }
      }
      let healedCount = 0;
      for (const b of this.breaches) {
        if (b.state === "sealed") {
          const regenSpeed = 0.135 + Math.min(0.05, b.triangleCount * 0.02);
          b.regenProgress = Math.min(1, b.regenProgress + regenSpeed * dt);
          if (b.regenProgress >= 1) {
            b.state = "healed";
            for (const tri of this.triangles) {
              if (tri.breachId === b.id) tri.healed = true;
            }
            const wallY = b.side === "top" ? TOP_WALL_Y : BOT_WALL_Y;
            this.addCallout(b.x, wallY + (b.side === "top" ? 30 : -30), "HEALED! APPLY PLASMIN", "#7cfce5");
            this.showAlert("TISSUE HEALED \u2022 APPLY PLASMIN [E / RIGHT-CLICK]", "teal", 3.2);
            this.events.push({ type: "bonus", x: b.x, y: wallY });
          }
        } else if (b.state === "healed") {
          healedCount += 1;
        }
      }
      this.updateStrands(dt);
      this.updateRbcs(dt, flowSpeed, true);
      this.updateRogueClotsAndPressure(dt, flowSpeed, healedCount);
      this.updateWbcs(dt);
      if (this.bloodVolume <= 0) {
        this.bloodVolume = 0;
        this.triggerGameOver("Critical blood loss from unsealed vascular breaches.");
      } else if (this.ruptureTimer >= 1) {
        this.triggerGameOver("Vessel ruptured under extreme downstream clot pressure!");
      }
    }
    updateStrands(dt) {
      const plateletMap = /* @__PURE__ */ new Map();
      for (const p of this.platelets) plateletMap.set(p.id, p);
      const snapped = [];
      for (const s of this.strands) {
        const breach = this.breaches.find((b) => b.id === s.breachId);
        const isHealed = breach?.state === "healed";
        s.vibration = Math.max(0, s.vibration - dt * 2.8);
        s.wbcNibbled = Math.max(0, s.wbcNibbled - dt * 2.5);
        if (!isHealed) {
          const resistance = s.triangulated ? 0.48 : 1;
          const pressureMult = 0.6 + this.pressure / 100 * 1.45;
          const adrenalineMult = this.adrenalineTimer > 0 ? 1.45 : 1;
          const wear = (0.7 + this.pulseIntensity * 3.8) * resistance * pressureMult * adrenalineMult;
          s.health -= wear * dt;
          s.tension = Math.min(1, (1 - s.health / s.maxHealth) * 0.85 + this.pulseIntensity * 0.25);
          if (s.health <= 0) {
            snapped.push(s);
          }
        } else {
          s.tension = 0.08;
        }
      }
      if (snapped.length > 0) {
        const snappedIds = new Set(snapped.map((s) => s.id));
        this.strands = this.strands.filter((s) => !snappedIds.has(s.id));
        for (const s of snapped) {
          const pa = plateletMap.get(s.aId);
          const pb = plateletMap.get(s.bId);
          if (pa && pb) {
            const mx = (pa.x + pb.x) * 0.5;
            const my = (pa.y + pb.y) * 0.5;
            this.spawnParticles(mx, my, 16, 16734815, 130);
            this.addCallout(mx, my - 10, "STRAND SNAPPED!", "#ff7675");
            this.events.push({ type: "snap", x: mx, y: my });
            this.spawnRogueClot(mx, Math.max(TOP_WALL_Y + 35, Math.min(BOT_WALL_Y - 35, my)));
          }
        }
        this.recomputeTrusses();
      }
    }
    spawnRogueClot(x, y) {
      if (this.rogueClots.length >= 4) return;
      this.rogueClots.push({
        id: this.nextId++,
        x,
        y,
        vx: this.randRange(68, 92),
        vy: (WORLD_H * 0.5 - y) * 0.25,
        radius: 26,
        hp: 2,
        maxHp: 2,
        lodged: false,
        angle: this.randRange(0, Math.PI * 2),
        hitFlash: 0
      });
      this.showAlert("ROGUE CLOT DRIFTING! CLICK TO BREAK UP", "danger", 2.6);
    }
    spawnWbc() {
      const y = this.randRange(TOP_WALL_Y + 60, BOT_WALL_Y - 60);
      this.wbcs.push({
        id: this.nextId++,
        x: -40,
        y,
        vx: 72,
        vy: 0,
        radius: 28,
        targetStrandId: null,
        shooedTimer: 0,
        wobblePhase: this.randRange(0, Math.PI * 2),
        hitFlash: 0
      });
      this.showAlert("WHITE BLOOD CELL PATROL \u2022 CLICK TO SHOO!", "normal", 2.5);
    }
    updateRbcs(dt, flowSpeed, interactive) {
      const plateletMap = /* @__PURE__ */ new Map();
      if (interactive) {
        for (const p of this.platelets) plateletMap.set(p.id, p);
      }
      for (const r of this.rbcs) {
        r.angle += r.spin * dt;
        const prevX = r.x;
        const prevY = r.y;
        r.x += r.vx * flowSpeed * dt;
        r.y += r.vy * dt;
        if (interactive) {
          let pulled = false;
          for (const b of this.breaches) {
            if (b.state !== "open") continue;
            const wallY = b.side === "top" ? TOP_WALL_Y : BOT_WALL_Y;
            const dx = Math.abs(r.x - b.x);
            const dy = Math.abs(r.y - wallY);
            if (dx < b.width * 0.52 && dy < 155) {
              const suction = (1 - dy / 155) * (1 - b.sealCoverage * 0.88) * 320;
              const dir = b.side === "top" ? -1 : 1;
              r.vy += dir * suction * dt;
              r.leakingBreachId = b.id;
              pulled = true;
              break;
            }
          }
          if (!pulled) {
            r.vy *= 0.94;
            r.leakingBreachId = null;
          }
          if (r.leakingBreachId !== null) {
            for (const s of this.strands) {
              if (s.breachId !== r.leakingBreachId) continue;
              const pa = plateletMap.get(s.aId);
              const pb = plateletMap.get(s.bId);
              if (!pa || !pb) continue;
              const d = pointToSegmentDist(r.x, r.y, pa.x, pa.y, pb.x, pb.y);
              if (d < r.radius + 7) {
                const b = this.breaches.find((br) => br.id === s.breachId);
                const bounceDir = b?.side === "top" ? 1 : -1;
                r.vy = bounceDir * Math.max(95, Math.abs(r.vy) * 0.9);
                r.y = prevY + bounceDir * 6;
                s.vibration = Math.min(1, s.vibration + 0.55);
                s.health -= s.triangulated ? 0.55 : 1.25;
                break;
              }
            }
          }
          if (r.y < TOP_WALL_Y + r.radius * 0.6) {
            const openTop = this.breaches.find(
              (b) => b.side === "top" && b.state === "open" && Math.abs(r.x - b.x) < b.width * 0.45
            );
            if (openTop) {
              if (r.y < TOP_WALL_Y - openTop.depth) {
                this.bloodVolume = Math.max(0, this.bloodVolume - 2.4);
                this.leakFlash = 1;
                this.spawnParticles(r.x, TOP_WALL_Y - openTop.depth + 8, 5, 16726092, 70);
                this.respawnRbc(r);
                continue;
              }
            } else {
              r.y = TOP_WALL_Y + r.radius * 0.6;
              r.vy = Math.abs(r.vy) * 0.5;
            }
          } else if (r.y > BOT_WALL_Y - r.radius * 0.6) {
            const openBot = this.breaches.find(
              (b) => b.side === "bottom" && b.state === "open" && Math.abs(r.x - b.x) < b.width * 0.45
            );
            if (openBot) {
              if (r.y > BOT_WALL_Y + openBot.depth) {
                this.bloodVolume = Math.max(0, this.bloodVolume - 2.4);
                this.leakFlash = 1;
                this.spawnParticles(r.x, BOT_WALL_Y + openBot.depth - 8, 5, 16726092, 70);
                this.respawnRbc(r);
                continue;
              }
            } else {
              r.y = BOT_WALL_Y - r.radius * 0.6;
              r.vy = -Math.abs(r.vy) * 0.5;
            }
          }
        } else {
          r.y += Math.sin(this.time * 2 + r.id) * 14 * dt;
          r.y = Math.max(TOP_WALL_Y + 24, Math.min(BOT_WALL_Y - 24, r.y));
        }
        if (r.x > WORLD_W + 40) {
          this.respawnRbc(r);
        } else if (Number.isNaN(r.x) || Number.isNaN(r.y)) {
          r.x = prevX;
          r.y = WORLD_H * 0.5;
        }
      }
    }
    respawnRbc(r) {
      r.x = -this.randRange(20, 75);
      r.y = this.randRange(TOP_WALL_Y + 26, BOT_WALL_Y - 26);
      r.vy = this.randRange(-10, 10);
      r.leakingBreachId = null;
    }
    updateRogueClotsAndPressure(dt, flowSpeed, healedCount) {
      let lodgedCount = 0;
      for (const c of this.rogueClots) {
        c.hitFlash = Math.max(0, c.hitFlash - dt);
        if (!c.lodged) {
          c.angle += dt * 1.4;
          c.x += c.vx * flowSpeed * dt;
          c.y += c.vy * dt;
          c.y += (WORLD_H * 0.5 - c.y) * 0.5 * dt;
          if (c.x >= CONSTRICTION_X) {
            c.lodged = true;
            c.x = CONSTRICTION_X + this.randRange(-14, 24);
            this.showAlert("DOWNSTREAM BLOCKAGE! PRESSURE SPIKING!", "danger", 3);
            this.events.push({ type: "pulse_warn" });
          }
        } else {
          lodgedCount += 1;
          c.angle += Math.sin(this.time * 18) * 0.04;
        }
      }
      const basePressure = 22 + this.shift * 3 + (this.adrenalineTimer > 0 ? 14 : 0) + healedCount * 7;
      if (lodgedCount > 0) {
        this.pressure = Math.min(100, this.pressure + 10.5 * lodgedCount * dt);
      } else {
        this.pressure += (basePressure - this.pressure) * Math.min(1, dt * 1.6);
      }
      if (this.pressure >= 78 && this.pressureWarnCooldown <= 0) {
        this.events.push({ type: "pulse_warn" });
        this.pressureWarnCooldown = 1.05;
      }
      if (this.pressure >= 96) {
        this.ruptureTimer = Math.min(1, this.ruptureTimer + dt * 0.28);
      } else {
        this.ruptureTimer = Math.max(0, this.ruptureTimer - dt * 0.45);
      }
    }
    updateWbcs(dt) {
      const plateletMap = /* @__PURE__ */ new Map();
      for (const p of this.platelets) plateletMap.set(p.id, p);
      for (let i = this.wbcs.length - 1; i >= 0; i--) {
        const w = this.wbcs[i];
        w.wobblePhase += dt * 4.5;
        w.hitFlash = Math.max(0, w.hitFlash - dt);
        if (w.shooedTimer > 0) {
          w.shooedTimer -= dt;
          w.x += w.vx * dt;
          w.y += w.vy * dt;
          w.vx *= 0.97;
          w.vy *= 0.96;
          if (w.x > WORLD_W + 70 || w.y < -60 || w.y > WORLD_H + 60) {
            this.wbcs.splice(i, 1);
          }
          continue;
        }
        let target = null;
        let targetX = WORLD_W + 120;
        let targetY = w.y;
        let bestDist = Infinity;
        for (const s of this.strands) {
          const pa = plateletMap.get(s.aId);
          const pb = plateletMap.get(s.bId);
          if (!pa || !pb) continue;
          const mx = (pa.x + pb.x) * 0.5;
          const my = (pa.y + pb.y) * 0.5;
          const d = Math.hypot(mx - w.x, my - w.y);
          if (d < bestDist) {
            bestDist = d;
            target = s;
            targetX = mx;
            targetY = my;
          }
        }
        if (target) {
          w.targetStrandId = target.id;
          const dx = targetX - w.x;
          const dy = targetY - w.y;
          const dist = Math.hypot(dx, dy);
          if (dist > 34) {
            const speed = 78;
            w.vx += (dx / dist * speed - w.vx) * Math.min(1, dt * 3.5);
            w.vy += (dy / dist * speed - w.vy) * Math.min(1, dt * 3.5);
            w.x += w.vx * dt;
            w.y += w.vy * dt;
          } else {
            target.health -= 18 * dt;
            target.wbcNibbled = 1;
            target.vibration = 0.85;
            w.x += Math.sin(w.wobblePhase * 2) * 14 * dt;
            w.y += Math.cos(w.wobblePhase * 2) * 14 * dt;
          }
        } else {
          w.x += 85 * dt;
          w.y += Math.sin(w.wobblePhase) * 20 * dt;
        }
        if (w.x > WORLD_W + 80) {
          this.wbcs.splice(i, 1);
        }
      }
    }
    updateParticlesAndCallouts(dt) {
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= 0.94;
        p.vy *= 0.94;
        p.life -= dt;
        if (p.life <= 0) this.particles.splice(i, 1);
      }
      for (let i = this.callouts.length - 1; i >= 0; i--) {
        const c = this.callouts[i];
        c.y -= 28 * dt;
        c.life -= dt;
        if (c.life <= 0) this.callouts.splice(i, 1);
      }
    }
    triggerGameOver(reason) {
      this.screen = "gameover";
      this.gameOverReason = reason;
      this.events.push({ type: "gameover" });
    }
    consumeEvents() {
      if (this.events.length === 0) return [];
      const copy = this.events;
      this.events = [];
      return copy;
    }
    getContextualHint(isTouch) {
      const tapVerb = isTouch ? "Tap" : "Click";
      const hasLodgedClot = this.rogueClots.some((c) => c.lodged);
      if (hasLodgedClot) {
        return `URGENT: ${tapVerb} the lodged Rogue Clot on the right to relieve pressure!`;
      }
      if (this.rogueClots.length > 0) {
        return `${tapVerb} the drifting Rogue Clot before it blocks the downstream vessel!`;
      }
      if (this.wbcs.length > 0) {
        return `Overzealous WBC patrolling! ${tapVerb} it to shoo it away from your Fibrin mesh.`;
      }
      const hasHealed = this.breaches.some((b) => b.state === "healed");
      if (hasHealed) {
        return isTouch ? "Tissue healed! Switch to PLASMIN and tap the glowing teal patch to dissolve it." : "Tissue healed! Press [E] or Right-Click the glowing teal patch to dissolve with Plasmin.";
      }
      const open = this.breaches.find((b) => b.state === "open");
      if (open) {
        if (this.strands.length === 0) {
          return `Drag between golden Platelets\u2014or ${tapVerb.toLowerCase()} breach edges to anchor more\u2014to weave Fibrin!`;
        }
        if (open.triangleCount === 0) {
          return "Triangulate 3 Fibrin strands across the breach to lock a reinforced Truss!";
        }
        return `Weave more Fibrin across the breach (${Math.round(open.sealCoverage * 100)}% sealed) to stop blood loss.`;
      }
      return "Breach sealed! Watch endothelial tissue regenerate, then dissolve with Plasmin.";
    }
    getHudSnapshot(isTouch) {
      return {
        screen: this.screen,
        paused: this.paused,
        tool: this.tool,
        bloodVolume: this.bloodVolume,
        pressure: this.pressure,
        ruptureTimer: this.ruptureTimer,
        energy: this.energy,
        score: this.score,
        highScore: this.highScore,
        shift: this.shift,
        bestShift: this.bestShift,
        breachesHealedInShift: this.breachesHealedInShift,
        breachesTargetInShift: this.breachesTargetInShift,
        totalBreachesHealed: this.totalBreachesHealed,
        shiftsCleared: this.shiftsCleared,
        combo: this.combo,
        adrenalineActive: this.adrenalineTimer > 0,
        hasHealedBreach: this.breaches.some((b) => b.state === "healed"),
        hasRogueClot: this.rogueClots.length > 0,
        hasWbc: this.wbcs.length > 0,
        alertText: this.alertTimer > 0 ? this.alertText : "",
        alertKind: this.alertKind,
        hintText: this.getContextualHint(isTouch),
        gameOverReason: this.gameOverReason
      };
    }
  };
  function pointToSegmentDist(px, py, ax, ay, bx, by) {
    const dx = bx - ax;
    const dy = by - ay;
    const lenSq = dx * dx + dy * dy;
    if (lenSq < 1e-4) return Math.hypot(px - ax, py - ay);
    const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / lenSq));
    return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
  }

  // src/scenes/VascularScene.ts
  var VascularScene = class extends import_phaser.default.Scene {
    sim = new VascularSimulation();
    audio;
    onHudUpdate;
    bgTile;
    vesselGfx;
    meshGfx;
    fxGfx;
    rbcSprites = /* @__PURE__ */ new Map();
    plateletSprites = /* @__PURE__ */ new Map();
    clotSprites = /* @__PURE__ */ new Map();
    wbcSprites = /* @__PURE__ */ new Map();
    breachLabels = /* @__PURE__ */ new Map();
    calloutPool = [];
    dragStartPlateletId = null;
    pointerWorld = { x: WORLD_W * 0.5, y: WORLD_H * 0.5 };
    pointerDown = false;
    isTouch = false;
    hudEmitAccum = 0;
    cameraShake = 0;
    onResizeBound;
    constructor() {
      super({ key: "VascularScene" });
    }
    configure(audio, onHudUpdate) {
      this.audio = audio;
      this.onHudUpdate = onHudUpdate;
    }
    preload() {
      this.load.image("vascular_bg", "assets/backgrounds/vascular_bg.png");
      this.load.image("rbc", "assets/sprites/rbc.png");
      this.load.image("platelet", "assets/sprites/platelet.png");
      this.load.image("wbc", "assets/sprites/wbc.png");
      this.load.image("rogue_clot", "assets/sprites/rogue_clot.png");
    }
    create() {
      this.isTouch = window.matchMedia?.("(pointer: coarse)").matches ?? false;
      this.rbcSprites.clear();
      this.plateletSprites.clear();
      this.clotSprites.clear();
      this.wbcSprites.clear();
      this.breachLabels.clear();
      this.calloutPool = [];
      this.dragStartPlateletId = null;
      this.pointerDown = false;
      this.bgTile = this.add.tileSprite(WORLD_W * 0.5, WORLD_H * 0.5, WORLD_W + 400, WORLD_H + 300, "vascular_bg");
      this.bgTile.setDepth(0);
      this.bgTile.setTint(13138040);
      this.vesselGfx = this.add.graphics().setDepth(2);
      this.meshGfx = this.add.graphics().setDepth(12);
      this.fxGfx = this.add.graphics().setDepth(24);
      for (let i = 0; i < 14; i++) {
        const txt = this.add.text(0, 0, "", {
          fontFamily: "ChakraPetch, sans-serif",
          fontSize: "18px",
          color: "#ffe598",
          stroke: "#24060c",
          strokeThickness: 4
        }).setOrigin(0.5).setDepth(30).setVisible(false);
        this.calloutPool.push(txt);
      }
      loadRecords().then((rec) => {
        this.sim.setRecords(rec.highScore, rec.bestShift);
        this.emitHud();
      });
      this.input.mouse?.disableContextMenu();
      this.input.on("pointerdown", (pointer) => {
        if (pointer.wasTouch) this.isTouch = true;
        this.audio?.unlockAndStartBgm();
        this.updatePointerWorld(pointer);
        this.pointerDown = true;
        if (this.sim.screen !== "playing" || this.sim.paused) return;
        const aim = this.getAimPoint();
        if (pointer.rightButtonDown() || this.sim.tool === "plasmin") {
          this.sim.tryApplyPlasminAt(aim.x, aim.y);
          this.emitHud();
          return;
        }
        if (this.sim.tryInteractHazardAt(aim.x, aim.y, false)) {
          this.emitHud();
          return;
        }
        const existing = this.sim.findPlateletAt(aim.x, aim.y, 20);
        if (existing) {
          this.dragStartPlateletId = existing.id;
          return;
        }
        const placed = this.sim.tryPlacePlatelet(aim.x, aim.y);
        if (placed) {
          this.dragStartPlateletId = placed.id;
          this.emitHud();
        }
      });
      this.input.on("pointermove", (pointer) => {
        this.updatePointerWorld(pointer);
      });
      this.input.on("pointerup", (pointer) => {
        this.updatePointerWorld(pointer);
        this.pointerDown = false;
        if (this.sim.screen !== "playing" || this.sim.paused) {
          this.dragStartPlateletId = null;
          return;
        }
        if (this.dragStartPlateletId !== null) {
          const startId = this.dragStartPlateletId;
          this.dragStartPlateletId = null;
          const aim = this.getAimPoint();
          const startP = this.sim.platelets.find((p) => p.id === startId);
          if (!startP) return;
          if (Math.hypot(aim.x - startP.x, aim.y - startP.y) >= 26) {
            let targetP = this.sim.findPlateletAt(aim.x, aim.y, 26);
            if (!targetP) {
              targetP = this.sim.tryPlacePlatelet(aim.x, aim.y);
            }
            if (targetP && targetP.id !== startId) {
              this.sim.tryWeaveStrand(startId, targetP.id);
              this.emitHud();
            }
          }
        }
      });
      this.input.keyboard?.on("keydown", (ev) => {
        if (ev.key === "1") this.setTool("weave");
        else if (ev.key === "2" || ev.key === "e" || ev.key === "E" || ev.key === " ") {
          if (this.sim.screen === "playing" && !this.sim.paused) {
            this.setTool(this.sim.tool === "plasmin" && ev.key === " " ? "weave" : "plasmin");
          }
        } else if (ev.key === "m" || ev.key === "M") {
          this.toggleMute();
        } else if (ev.key === "h" || ev.key === "H" || ev.key === "Escape") {
          if (this.sim.screen === "playing") {
            this.setPaused(!this.sim.paused);
          }
        } else if ((ev.key === "r" || ev.key === "R") && this.sim.screen === "gameover") {
          this.startNewGame();
        }
      });
      this.onResizeBound = () => this.applyCameraLayout();
      this.scale.on("resize", this.onResizeBound);
      this.applyCameraLayout();
      this.events.once("shutdown", () => {
        if (this.onResizeBound) {
          this.scale.off("resize", this.onResizeBound);
        }
      });
      this.emitHud();
    }
    applyCameraLayout() {
      const cam = this.cameras.main;
      if (!cam) return;
      const vw = Math.max(1, this.scale.width);
      const vh = Math.max(1, this.scale.height);
      const zoom = Math.min(vw / WORLD_W, vh / WORLD_H);
      cam.setZoom(zoom);
      cam.centerOn(WORLD_W * 0.5, WORLD_H * 0.5);
    }
    updatePointerWorld(pointer) {
      const cam = this.cameras.main;
      if (!cam) return;
      const pt = cam.getWorldPoint(pointer.x, pointer.y);
      this.pointerWorld.x = pt.x;
      this.pointerWorld.y = pt.y;
      this.sim.cursorWorld.x = pt.x;
      this.sim.cursorWorld.y = pt.y;
    }
    getAimPoint() {
      const off = this.sim.getAdrenalineOffset();
      return {
        x: this.pointerWorld.x + off.dx,
        y: this.pointerWorld.y + off.dy
      };
    }
    startNewGame() {
      this.audio?.unlockAndStartBgm();
      this.dragStartPlateletId = null;
      this.sim.startNewRun();
      this.emitHud();
    }
    setTool(tool) {
      this.sim.tool = tool;
      this.dragStartPlateletId = null;
      this.emitHud();
    }
    setPaused(paused) {
      this.sim.paused = paused;
      this.emitHud();
    }
    toggleMute() {
      const muted = this.audio?.toggleMute() ?? false;
      this.emitHud();
      return muted;
    }
    stepDeterministic(seconds) {
      const stepSize = 1 / 60;
      let remaining = Math.max(0, seconds);
      while (remaining > 0) {
        const dt = Math.min(stepSize, remaining);
        this.sim.step(dt);
        this.processSimEvents();
        remaining -= dt;
      }
      this.syncVisuals();
      this.emitHud();
    }
    update(_time, delta) {
      const dt = Math.min(0.05, delta / 1e3);
      this.sim.step(dt);
      this.processSimEvents();
      if (this.cameraShake > 0) {
        this.cameraShake = Math.max(0, this.cameraShake - dt * 3.2);
        const cam = this.cameras.main;
        const shakeAmt = this.cameraShake * 7;
        cam.centerOn(
          WORLD_W * 0.5 + (Math.random() - 0.5) * shakeAmt,
          WORLD_H * 0.5 + (Math.random() - 0.5) * shakeAmt
        );
      } else {
        this.cameras.main?.centerOn(WORLD_W * 0.5, WORLD_H * 0.5);
      }
      this.syncVisuals();
      this.hudEmitAccum += dt;
      if (this.hudEmitAccum >= 0.08) {
        this.hudEmitAccum = 0;
        this.emitHud();
      }
    }
    processSimEvents() {
      const events = this.sim.consumeEvents();
      if (events.length === 0) return;
      let shouldSave = false;
      for (const ev of events) {
        switch (ev.type) {
          case "platelet":
            this.audio?.playSfx("platelet", 0.78);
            break;
          case "weave":
            this.audio?.playSfx("weave", 0.78);
            break;
          case "truss":
            this.audio?.playSfx("truss", 0.85);
            break;
          case "snap":
            this.audio?.playSfx("snap", 0.9);
            this.cameraShake = Math.max(this.cameraShake, 0.7);
            break;
          case "plasmin":
            this.audio?.playSfx("plasmin", 0.82);
            shouldSave = true;
            break;
          case "bonus":
            this.audio?.playSfx("bonus", 0.72);
            break;
          case "shoo":
            this.audio?.playSfx("shoo", 0.82);
            break;
          case "adrenaline":
            this.audio?.playSfx("adrenaline", 0.82);
            this.cameraShake = Math.max(this.cameraShake, 0.55);
            break;
          case "pulse_warn":
            this.audio?.playSfx("pulse_warn", 0.88);
            break;
          case "shift_clear":
            this.audio?.playSfx("bonus", 0.9);
            shouldSave = true;
            break;
          case "gameover":
            this.audio?.playSfx("snap", 0.95);
            this.cameraShake = 1;
            shouldSave = true;
            this.emitHud();
            break;
        }
      }
      if (shouldSave) {
        saveRecords({
          highScore: this.sim.highScore,
          bestShift: this.sim.bestShift,
          totalHealed: this.sim.totalBreachesHealed
        }).catch(() => {
        });
      }
    }
    emitHud() {
      this.onHudUpdate?.(this.sim.getHudSnapshot(this.isTouch));
    }
    syncVisuals() {
      this.bgTile.tilePositionX = -this.sim.scrollOffset;
      this.drawVesselAndBreaches();
      this.syncSprites();
      this.drawFibrinMesh();
      this.drawParticlesAndReticle();
      this.syncCallouts();
    }
    drawVesselAndBreaches() {
      const g = this.vesselGfx;
      g.clear();
      const pulseExpand = this.sim.pulseIntensity * 5.5;
      const topY = TOP_WALL_Y - pulseExpand;
      const botY = BOT_WALL_Y + pulseExpand;
      g.fillStyle(1967371, 0.84);
      g.fillRect(-100, -100, WORLD_W + 200, topY + 100);
      g.fillRect(-100, botY, WORLD_W + 200, WORLD_H - botY + 140);
      g.lineStyle(2, 16234837, 0.1);
      for (let i = 0; i < 9; i++) {
        const y = topY + 34 + i / 8 * (botY - topY - 68);
        const offset = (this.sim.scrollOffset * (1.2 + i % 3 * 0.35) + i * 190) % (WORLD_W + 240) - 120;
        g.beginPath();
        g.moveTo(offset, y);
        g.lineTo(offset + 125, y);
        g.strokePath();
      }
      const pressureNorm = Math.max(0, (this.sim.pressure - 42) / 58);
      const dangerPulse = 0.5 + 0.5 * Math.sin(this.sim.time * 10);
      g.fillStyle(4852502, 0.42 + pressureNorm * 0.28);
      g.beginPath();
      g.moveTo(CONSTRICTION_X - 40, topY);
      g.lineTo(WORLD_W + 40, topY);
      g.lineTo(WORLD_W + 40, topY + 46);
      g.closePath();
      g.fillPath();
      g.beginPath();
      g.moveTo(CONSTRICTION_X - 40, botY);
      g.lineTo(WORLD_W + 40, botY);
      g.lineTo(WORLD_W + 40, botY - 46);
      g.closePath();
      g.fillPath();
      g.lineStyle(2.5, pressureNorm > 0.25 ? 16731486 : 15049805, 0.32 + pressureNorm * 0.55);
      g.beginPath();
      g.moveTo(CONSTRICTION_X - 40, topY);
      g.lineTo(WORLD_W + 40, topY + 46);
      g.moveTo(CONSTRICTION_X - 40, botY);
      g.lineTo(WORLD_W + 40, botY - 46);
      g.strokePath();
      const drawWall = (side) => {
        const y = side === "top" ? topY : botY;
        const dir = side === "top" ? -1 : 1;
        const sideBreaches = this.sim.breaches.filter((b) => b.side === side).sort((a, b) => a.x - b.x);
        const segments = [];
        let cursor = -80;
        for (const b of sideBreaches) {
          const left = b.x - b.width * 0.5;
          const right = b.x + b.width * 0.5;
          if (left > cursor) segments.push([cursor, left]);
          cursor = Math.max(cursor, right);
        }
        segments.push([cursor, WORLD_W + 80]);
        for (const [x0, x1] of segments) {
          g.fillStyle(7213858, 0.96);
          g.fillRect(x0, side === "top" ? y - 24 : y, x1 - x0, 24);
          g.fillStyle(11019572, 0.92);
          g.fillRect(x0, side === "top" ? y - 10 : y, x1 - x0, 10);
          g.lineStyle(3, 15906903, 0.72);
          g.beginPath();
          g.moveTo(x0, y);
          g.lineTo(x1, y);
          g.strokePath();
        }
        for (const b of sideBreaches) {
          const left = b.x - b.width * 0.5;
          const right = b.x + b.width * 0.5;
          const pocketY = y + dir * b.depth;
          g.fillStyle(b.state === "healed" ? 1456186 : 3868175, 0.92);
          g.beginPath();
          g.moveTo(left, y);
          g.lineTo(left + 18, pocketY);
          g.lineTo(right - 18, pocketY);
          g.lineTo(right, y);
          g.closePath();
          g.fillPath();
          if (b.regenProgress > 0) {
            const regenH = 26 * b.regenProgress;
            g.fillStyle(b.state === "healed" ? 5173970 : 16029582, b.state === "healed" ? 0.45 : 0.65);
            g.fillRect(left + 4, side === "top" ? y - regenH : y, b.width - 8, regenH);
            const cellCount = Math.max(3, Math.floor(b.width / 26 * b.regenProgress));
            for (let i = 0; i < cellCount; i++) {
              const cx = left + 18 + i / Math.max(1, cellCount - 1) * (b.width - 36);
              const cy = y + dir * (10 + i % 2 * 5);
              g.fillStyle(b.state === "healed" ? 8191205 : 16762552, 0.85);
              g.fillCircle(cx, cy, 6.5);
            }
          }
          const rimColor = b.state === "healed" ? 5173970 : b.state === "sealed" ? 16238940 : 16731486;
          g.lineStyle(3.5, rimColor, 0.85 + 0.15 * Math.sin(this.sim.time * 7));
          g.beginPath();
          g.moveTo(left - 12, y);
          g.lineTo(left, y);
          g.lineTo(left + 18, pocketY);
          g.lineTo(right - 18, pocketY);
          g.lineTo(right, y);
          g.lineTo(right + 12, y);
          g.strokePath();
          if (b.state === "open") {
            g.lineStyle(1.5, 16238940, 0.35 + 0.2 * Math.sin(this.sim.time * 5));
            g.strokeRoundedRect(left - 34, side === "top" ? pocketY - 8 : y - 28, b.width + 68, b.depth + 36, 14);
          }
          const barW = Math.min(136, b.width * 0.76);
          const barX = b.x - barW * 0.5;
          const barY = side === "top" ? pocketY + 8 : pocketY - 18;
          const pct = b.state === "open" ? b.sealCoverage : b.regenProgress;
          const barColor = b.state === "healed" ? 5173970 : b.state === "sealed" ? 16238940 : 16735852;
          g.fillStyle(1442824, 0.9);
          g.fillRoundedRect(barX, barY, barW, 10, 5);
          g.fillStyle(barColor, 0.95);
          g.fillRoundedRect(barX + 1, barY + 1, Math.max(0, (barW - 2) * pct), 8, 4);
        }
      };
      drawWall("top");
      drawWall("bottom");
      if (pressureNorm > 0.08 || this.sim.leakFlash > 0.05) {
        const glowAlpha = Math.min(0.68, pressureNorm * (0.28 + 0.34 * dangerPulse) + this.sim.leakFlash * 0.25);
        g.fillStyle(16719416, glowAlpha);
        g.fillRect(0, topY - 12, WORLD_W, 24);
        g.fillRect(0, botY - 12, WORLD_W, 24);
      }
      const activeBreachIds = /* @__PURE__ */ new Set();
      for (const b of this.sim.breaches) {
        activeBreachIds.add(b.id);
        let lbl = this.breachLabels.get(b.id);
        if (!lbl) {
          lbl = this.add.text(0, 0, "", {
            fontFamily: "ChakraPetch, sans-serif",
            fontSize: "13px",
            color: "#fff5e4",
            stroke: "#1d0409",
            strokeThickness: 4
          }).setOrigin(0.5).setDepth(22);
          this.breachLabels.set(b.id, lbl);
        }
        const wallY = b.side === "top" ? topY : botY;
        const pocketY = wallY + (b.side === "top" ? -b.depth : b.depth);
        lbl.setPosition(b.x, b.side === "top" ? pocketY + 29 : pocketY - 29);
        if (b.state === "healed") {
          lbl.setText("HEALED \u2022 APPLY PLASMIN!");
          lbl.setColor("#7cfce5");
        } else if (b.state === "sealed") {
          lbl.setText(`REGENERATING ${Math.round(b.regenProgress * 100)}%`);
          lbl.setColor("#ffe598");
        } else {
          lbl.setText(`SEAL ${Math.round(b.sealCoverage * 100)}%`);
          lbl.setColor("#ff9aa2");
        }
      }
      for (const [id, lbl] of this.breachLabels.entries()) {
        if (!activeBreachIds.has(id)) {
          lbl.destroy();
          this.breachLabels.delete(id);
        }
      }
    }
    drawFibrinMesh() {
      const g = this.meshGfx;
      g.clear();
      for (const tri of this.sim.triangles) {
        g.fillStyle(tri.healed ? 5173970 : 16238940, tri.healed ? 0.22 : 0.18);
        g.beginPath();
        g.moveTo(tri.ax, tri.ay);
        g.lineTo(tri.bx, tri.by);
        g.lineTo(tri.cx, tri.cy);
        g.closePath();
        g.fillPath();
      }
      const plateletMap = new Map(this.sim.platelets.map((p) => [p.id, p]));
      for (const s of this.sim.strands) {
        const a = plateletMap.get(s.aId);
        const b = plateletMap.get(s.bId);
        if (!a || !b) continue;
        const breach = this.sim.breaches.find((br) => br.id === s.breachId);
        const isHealed = breach?.state === "healed";
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const len = Math.max(1, Math.hypot(dx, dy));
        const nx = -dy / len;
        const ny = dx / len;
        const wobble = Math.sin(this.sim.time * 28 + s.id * 2.1) * (2.5 + s.vibration * 7.5 + this.sim.pulseIntensity * 3.5);
        const midX = (a.x + b.x) * 0.5 + nx * wobble;
        const midY = (a.y + b.y) * 0.5 + ny * wobble;
        let coreColor = 16771491;
        let glowColor = 16103489;
        if (isHealed) {
          coreColor = 11075568;
          glowColor = 5173970;
        } else if (s.wbcNibbled > 0.1) {
          coreColor = 14219519;
          glowColor = 8118258;
        } else if (s.health < 35) {
          coreColor = 16747136;
          glowColor = 16726855;
        } else if (s.triangulated) {
          coreColor = 16774084;
          glowColor = 16762941;
        }
        const width = s.triangulated ? 4.4 : 3.2;
        g.lineStyle(width + 5, glowColor, 0.28);
        this.strokeQuad(g, a.x, a.y, midX, midY, b.x, b.y);
        g.lineStyle(width, coreColor, 0.95);
        this.strokeQuad(g, a.x, a.y, midX, midY, b.x, b.y);
      }
    }
    strokeQuad(g, ax, ay, cx, cy, bx, by) {
      g.beginPath();
      g.moveTo(ax, ay);
      const steps = 8;
      for (let i = 1; i <= steps; i++) {
        const t = i / steps;
        const omt = 1 - t;
        const x = omt * omt * ax + 2 * omt * t * cx + t * t * bx;
        const y = omt * omt * ay + 2 * omt * t * cy + t * t * by;
        g.lineTo(x, y);
      }
      g.strokePath();
    }
    syncSprites() {
      const rbcIds = /* @__PURE__ */ new Set();
      for (const r of this.sim.rbcs) {
        rbcIds.add(r.id);
        let sp = this.rbcSprites.get(r.id);
        if (!sp) {
          sp = this.add.image(r.x, r.y, "rbc").setDepth(6);
          this.rbcSprites.set(r.id, sp);
        }
        sp.setPosition(r.x, r.y);
        sp.setRotation(r.angle);
        sp.setScale(r.scale * (1 + this.sim.pulseIntensity * 0.05));
      }
      for (const [id, sp] of this.rbcSprites.entries()) {
        if (!rbcIds.has(id)) {
          sp.destroy();
          this.rbcSprites.delete(id);
        }
      }
      const plateletIds = /* @__PURE__ */ new Set();
      for (const p of this.sim.platelets) {
        plateletIds.add(p.id);
        let sp = this.plateletSprites.get(p.id);
        if (!sp) {
          sp = this.add.image(p.x, p.y, "platelet").setDepth(15);
          this.plateletSprites.set(p.id, sp);
        }
        const pop = Math.min(1, (this.sim.time - p.bornAt) * 6);
        const pulse = 1 + Math.sin(this.sim.time * 4.5 + p.pulsePhase) * 0.06;
        sp.setPosition(p.x, p.y);
        sp.setScale(0.165 * (0.4 + 0.6 * pop) * pulse);
        const breach = this.sim.breaches.find((b) => b.id === p.breachId);
        if (breach?.state === "healed") {
          sp.setTint(8191205);
        } else {
          sp.clearTint();
        }
      }
      for (const [id, sp] of this.plateletSprites.entries()) {
        if (!plateletIds.has(id)) {
          sp.destroy();
          this.plateletSprites.delete(id);
        }
      }
      const clotIds = /* @__PURE__ */ new Set();
      for (const c of this.sim.rogueClots) {
        clotIds.add(c.id);
        let sp = this.clotSprites.get(c.id);
        if (!sp) {
          sp = this.add.image(c.x, c.y, "rogue_clot").setDepth(18);
          this.clotSprites.set(c.id, sp);
        }
        sp.setPosition(c.x, c.y);
        sp.setRotation(c.angle);
        const scalePulse = c.lodged ? 1 + Math.sin(this.sim.time * 12) * 0.09 : 1;
        sp.setScale(0.24 * scalePulse);
        if (c.hitFlash > 0) {
          sp.setTint(16777215).setTintMode(import_phaser.default.TintModes.FILL);
        } else {
          sp.clearTint().setTintMode(import_phaser.default.TintModes.MULTIPLY);
        }
      }
      for (const [id, sp] of this.clotSprites.entries()) {
        if (!clotIds.has(id)) {
          sp.destroy();
          this.clotSprites.delete(id);
        }
      }
      const wbcIds = /* @__PURE__ */ new Set();
      for (const w of this.sim.wbcs) {
        wbcIds.add(w.id);
        let sp = this.wbcSprites.get(w.id);
        if (!sp) {
          sp = this.add.image(w.x, w.y, "wbc").setDepth(19);
          this.wbcSprites.set(w.id, sp);
        }
        sp.setPosition(w.x, w.y);
        sp.setScale(0.24 + Math.sin(w.wobblePhase) * 0.012);
        sp.setRotation(w.shooedTimer > 0 ? this.sim.time * 10 : Math.sin(w.wobblePhase * 0.6) * 0.14);
        if (w.hitFlash > 0) {
          sp.setTint(16777215).setTintMode(import_phaser.default.TintModes.FILL);
        } else {
          sp.clearTint().setTintMode(import_phaser.default.TintModes.MULTIPLY);
        }
      }
      for (const [id, sp] of this.wbcSprites.entries()) {
        if (!wbcIds.has(id)) {
          sp.destroy();
          this.wbcSprites.delete(id);
        }
      }
    }
    drawParticlesAndReticle() {
      const g = this.fxGfx;
      g.clear();
      for (const p of this.sim.particles) {
        const alpha = Math.max(0, p.life / p.maxLife);
        g.fillStyle(p.color, alpha);
        g.fillCircle(p.x, p.y, p.size * alpha);
      }
      if (this.sim.screen !== "playing" || this.sim.paused) return;
      const aim = this.getAimPoint();
      if (this.dragStartPlateletId !== null && this.pointerDown) {
        const startP = this.sim.platelets.find((p) => p.id === this.dragStartPlateletId);
        if (startP) {
          const snapTarget = this.sim.findPlateletAt(aim.x, aim.y, 26);
          const endX = snapTarget && snapTarget.id !== startP.id ? snapTarget.x : aim.x;
          const endY = snapTarget && snapTarget.id !== startP.id ? snapTarget.y : aim.y;
          const dist = Math.hypot(endX - startP.x, endY - startP.y);
          const valid = dist <= MAX_STRAND_LEN && dist >= 22;
          g.lineStyle(5, valid ? 16770456 : 16734815, 0.35);
          g.beginPath();
          g.moveTo(startP.x, startP.y);
          g.lineTo(endX, endY);
          g.strokePath();
          g.lineStyle(2.5, valid ? 16774865 : 16743298, 0.92);
          g.beginPath();
          g.moveTo(startP.x, startP.y);
          g.lineTo(endX, endY);
          g.strokePath();
          if (snapTarget && snapTarget.id !== startP.id) {
            g.lineStyle(3, 16770456, 0.95);
            g.strokeCircle(snapTarget.x, snapTarget.y, 24);
          }
        }
      }
      if (this.sim.tool === "plasmin") {
        g.lineStyle(2.5, 5173970, 0.85);
        g.strokeCircle(aim.x, aim.y, 22 + Math.sin(this.sim.time * 8) * 3);
        g.fillStyle(5173970, 0.14);
        g.fillCircle(aim.x, aim.y, 20);
      } else {
        const validRim = this.sim.findBreachForAnchor(aim.x, aim.y);
        const hoveredPlatelet = this.sim.findPlateletAt(aim.x, aim.y, 20);
        if (hoveredPlatelet) {
          g.lineStyle(2.5, 16770456, 0.9);
          g.strokeCircle(hoveredPlatelet.x, hoveredPlatelet.y, 23);
        } else if (validRim) {
          g.lineStyle(2, 16238940, 0.72);
          g.strokeCircle(validRim.clampedX, validRim.clampedY, 15);
        }
      }
      for (const c of this.sim.rogueClots) {
        if (c.lodged) {
          g.lineStyle(3, 16729943, 0.55 + 0.45 * Math.sin(this.sim.time * 12));
          g.strokeCircle(c.x, c.y, c.radius + 10);
        }
      }
    }
    syncCallouts() {
      for (let i = 0; i < this.calloutPool.length; i++) {
        const txt = this.calloutPool[i];
        const item = this.sim.callouts[i];
        if (item) {
          txt.setVisible(true);
          txt.setPosition(item.x, item.y);
          txt.setText(item.text);
          txt.setColor(item.color);
          txt.setAlpha(Math.min(1, item.life / item.maxLife * 1.4));
        } else {
          txt.setVisible(false);
        }
      }
    }
  };

  // src/ui/HudController.ts
  var HudController = class {
    hudLayer = document.getElementById("hud-layer");
    titleOverlay = document.getElementById("title-overlay");
    helpOverlay = document.getElementById("help-overlay");
    gameoverOverlay = document.getElementById("gameover-overlay");
    pillBlood = document.getElementById("pill-blood");
    pillPressure = document.getElementById("pill-pressure");
    valBlood = document.getElementById("val-blood");
    barBlood = document.getElementById("bar-blood");
    valPressure = document.getElementById("val-pressure");
    barPressure = document.getElementById("bar-pressure");
    valEnergy = document.getElementById("val-energy");
    barEnergy = document.getElementById("bar-energy");
    valShift = document.getElementById("val-shift");
    valScore = document.getElementById("val-score");
    alertBanner = document.getElementById("alert-banner");
    hudHint = document.getElementById("hud-hint");
    btnStart = document.getElementById("btn-start");
    btnResume = document.getElementById("btn-resume");
    btnRestartPause = document.getElementById("btn-restart-pause");
    btnPlayAgain = document.getElementById("btn-play-again");
    btnHelp = document.getElementById("btn-help");
    btnMute = document.getElementById("btn-mute");
    btnToolWeave = document.getElementById("btn-tool-weave");
    btnToolPlasmin = document.getElementById("btn-tool-plasmin");
    lblToolWeave = document.getElementById("lbl-tool-weave");
    lblToolPlasmin = document.getElementById("lbl-tool-plasmin");
    titleRecord = document.getElementById("title-record");
    gameoverReason = document.getElementById("gameover-reason");
    overScore = document.getElementById("over-score");
    overShifts = document.getElementById("over-shifts");
    overHealed = document.getElementById("over-healed");
    overRecord = document.getElementById("over-record");
    scene;
    isCoarse = window.matchMedia?.("(pointer: coarse)").matches ?? false;
    constructor(scene) {
      this.scene = scene;
      this.applyDeviceCopy();
      this.bindControls();
    }
    applyDeviceCopy() {
      if (!this.isCoarse) return;
      this.lblToolWeave.textContent = "WEAVE";
      this.lblToolPlasmin.textContent = "PLASMIN";
      const step1 = document.getElementById("copy-step-1");
      const step2 = document.getElementById("copy-step-2");
      const step3 = document.getElementById("copy-step-3");
      if (step1) step1.textContent = "Tap breach walls to anchor Platelets, then drag between them to weave Fibrin ropes. Triangles lock into reinforced trusses!";
      if (step2) step2.textContent = "Tap drifting Rogue Clots before they jam downstream and spike pressure. Tap meddling White Blood Cells to shoo them away.";
      if (step3) step3.textContent = "Once tissue regenerates under a sealed breach, tap PLASMIN then tap the healed patch to dissolve it for bonus energy.";
    }
    bindControls() {
      this.btnStart.addEventListener("click", () => {
        if (this.btnStart.disabled) return;
        this.scene.startNewGame();
      });
      window.addEventListener("keydown", (ev) => {
        if ((ev.key === "Enter" || ev.key === " ") && this.scene.sim.screen === "title" && !this.btnStart.disabled) {
          ev.preventDefault();
          this.scene.startNewGame();
        }
      });
      this.btnPlayAgain.addEventListener("click", () => {
        this.scene.startNewGame();
      });
      this.btnHelp.addEventListener("click", () => {
        if (this.scene.sim.screen === "playing") {
          this.scene.setPaused(!this.scene.sim.paused);
        }
      });
      this.btnResume.addEventListener("click", () => {
        this.scene.setPaused(false);
      });
      this.btnRestartPause.addEventListener("click", () => {
        this.scene.startNewGame();
      });
      this.btnMute.addEventListener("click", () => {
        const muted = this.scene.toggleMute();
        this.btnMute.textContent = muted ? "\u2715" : "\u266A";
      });
      this.btnToolWeave.addEventListener("click", () => {
        this.scene.setTool("weave");
      });
      this.btnToolPlasmin.addEventListener("click", () => {
        this.scene.setTool("plasmin");
      });
    }
    render(s) {
      this.btnStart.disabled = false;
      this.titleOverlay.classList.toggle("hidden", s.screen !== "title");
      this.gameoverOverlay.classList.toggle("hidden", s.screen !== "gameover");
      this.helpOverlay.classList.toggle("hidden", !(s.screen === "playing" && s.paused));
      this.hudLayer.classList.toggle("visible", s.screen === "playing");
      this.titleRecord.textContent = `BEST SCORE: ${Math.floor(s.highScore)} \u2022 BEST SHIFT: ${s.bestShift}`;
      const bloodPct = Math.max(0, Math.min(100, Math.round(s.bloodVolume)));
      const pressPct = Math.max(0, Math.min(100, Math.round(s.pressure)));
      const energyVal = Math.max(0, Math.min(100, Math.round(s.energy)));
      this.valBlood.textContent = `${bloodPct}%`;
      this.barBlood.style.width = `${bloodPct}%`;
      this.pillBlood.classList.toggle("danger", bloodPct <= 30);
      this.valPressure.textContent = `${pressPct}%`;
      this.barPressure.style.width = `${pressPct}%`;
      this.pillPressure.classList.toggle("danger", pressPct >= 75);
      this.valEnergy.textContent = `${energyVal}`;
      this.barEnergy.style.width = `${energyVal}%`;
      this.valShift.textContent = `SHIFT ${s.shift} \u2022 ${s.breachesHealedInShift}/${s.breachesTargetInShift}`;
      const comboSuffix = s.combo > 1 ? ` (${s.combo.toFixed(1)}\xD7)` : "";
      this.valScore.textContent = `${Math.floor(s.score)} PTS${comboSuffix}`;
      if (s.alertText) {
        this.alertBanner.textContent = s.alertText;
        this.alertBanner.className = `show ${s.alertKind !== "normal" ? s.alertKind : ""}`.trim();
      } else {
        this.alertBanner.className = "";
      }
      this.btnToolWeave.classList.toggle("active", s.tool === "weave");
      this.btnToolPlasmin.classList.toggle("active", s.tool === "plasmin");
      this.btnToolPlasmin.classList.toggle("ready-pulse", s.hasHealedBreach && s.tool !== "plasmin");
      this.hudHint.textContent = s.hintText;
      if (s.screen === "gameover") {
        this.gameoverReason.textContent = s.gameOverReason || "Vascular stability lost.";
        this.overScore.textContent = `${Math.floor(s.score)}`;
        this.overShifts.textContent = `${s.shiftsCleared}`;
        this.overHealed.textContent = `${s.totalBreachesHealed}`;
        this.overRecord.textContent = `BEST SCORE: ${Math.floor(s.highScore)} \u2022 BEST SHIFT: ${s.bestShift}`;
      }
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
  function boot() {
    const audio = new VascularAudio();
    audio.init();
    const scene = new VascularScene();
    const hud = new HudController(scene);
    scene.configure(audio, (snapshot) => hud.render(snapshot));
    document.fonts?.ready?.then(() => {
      hud.render(scene.sim.getHudSnapshot(window.matchMedia?.("(pointer: coarse)").matches ?? false));
    });
    const game = new import_phaser2.default.Game({
      type: import_phaser2.default.AUTO,
      parent: "game-container",
      width: window.innerWidth,
      height: window.innerHeight,
      backgroundColor: "#1b050a",
      scale: {
        mode: import_phaser2.default.Scale.RESIZE,
        autoCenter: import_phaser2.default.Scale.NO_CENTER
      },
      render: {
        antialias: true,
        mipmapFilter: "LINEAR_MIPMAP_LINEAR",
        roundPixels: false
      },
      callbacks: {
        postBoot: enableTileSpriteHardwareRepeat
      },
      scene: [scene]
    });
    game.canvas?.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
    });
    window.game = {
      get state() {
        const s = scene.sim;
        return {
          screen: s.screen,
          score: s.score,
          lives: Math.ceil(s.bloodVolume / 25),
          shift: s.shift,
          bloodVolume: Math.round(s.bloodVolume * 10) / 10,
          pressure: Math.round(s.pressure * 10) / 10,
          energy: Math.round(s.energy * 10) / 10,
          tool: s.tool,
          breaches: s.breaches.length,
          platelets: s.platelets.length,
          strands: s.strands.length,
          rogueClots: s.rogueClots.length,
          wbcs: s.wbcs.length,
          player: {
            x: Math.round(s.cursorWorld.x),
            y: Math.round(s.cursorWorld.y)
          }
        };
      },
      sim(seconds) {
        scene.stepDeterministic(seconds);
      },
      pause() {
        scene.setPaused(true);
      },
      resume() {
        scene.setPaused(false);
      },
      startGame() {
        scene.startNewGame();
      },
      restart() {
        scene.startNewGame();
      },
      setTool(tool) {
        scene.setTool(tool);
      }
    };
  }
  boot();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLTVqQjk0Ti9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uL3NyYy9tYWluLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0udHMiLCAiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpby50cyIsICIuLi9zcmMvYXVkaW8udHMiLCAiLi4vc3JjL3NjZW5lcy9WYXNjdWxhclNjZW5lLnRzIiwgIi4uL3NyYy9zdG9yYWdlLnRzIiwgIi4uL3NyYy9zeXN0ZW1zL1NpbXVsYXRpb24udHMiLCAiLi4vc3JjL3VpL0h1ZENvbnRyb2xsZXIudHMiXSwKICAic291cmNlc0NvbnRlbnQiOiBbIm1vZHVsZS5leHBvcnRzID0gZ2xvYmFsVGhpcy5QaGFzZXI7XG4iLCAiaW1wb3J0IFBoYXNlciBmcm9tICdwaGFzZXInO1xuaW1wb3J0IHsgVmFzY3VsYXJBdWRpbyB9IGZyb20gJy4vYXVkaW8nO1xuaW1wb3J0IHsgVmFzY3VsYXJTY2VuZSB9IGZyb20gJy4vc2NlbmVzL1Zhc2N1bGFyU2NlbmUnO1xuaW1wb3J0IHsgSHVkQ29udHJvbGxlciB9IGZyb20gJy4vdWkvSHVkQ29udHJvbGxlcic7XG5pbXBvcnQgdHlwZSB7IFRvb2xNb2RlIH0gZnJvbSAnLi90eXBlcyc7XG5cbmZ1bmN0aW9uIGVuYWJsZVRpbGVTcHJpdGVIYXJkd2FyZVJlcGVhdChnYW1lOiBQaGFzZXIuR2FtZSk6IHZvaWQge1xuICBjb25zdCBub2RlcyA9IChnYW1lLnJlbmRlcmVyIGFzIGFueSk/LnJlbmRlck5vZGVzO1xuICBjb25zdCBzdWJtaXR0ZXIgPSBub2Rlcz8uZ2V0Tm9kZT8uKCdTdWJtaXR0ZXJUaWxlU3ByaXRlJyk7XG4gIGNvbnN0IHRleHR1cmVyID0gbm9kZXM/LmdldE5vZGU/LignVGV4dHVyZXJUaWxlU3ByaXRlJyk7XG4gIGlmICghc3VibWl0dGVyIHx8ICF0ZXh0dXJlciB8fCB0ZXh0dXJlci5faHdSZXBlYXRQYXRjaGVkKSByZXR1cm47XG4gIHRleHR1cmVyLl9od1JlcGVhdFBhdGNoZWQgPSB0cnVlO1xuICBjb25zdCBvcmlnUnVuID0gdGV4dHVyZXIucnVuO1xuICB0ZXh0dXJlci5ydW4gPSBmdW5jdGlvbiAodGhpczogYW55LCBjdHg6IGFueSwgZ286IGFueSwgZWw6IGFueSkge1xuICAgIG9yaWdSdW4uY2FsbCh0aGlzLCBjdHgsIGdvLCBlbCk7XG4gICAgY29uc3QgZiA9IHRoaXMuZnJhbWU7XG4gICAgY29uc3QgZ2xUZXggPSBmPy5zb3VyY2U/LmdsVGV4dHVyZTtcbiAgICBjb25zdCBod1JlcGVhdCA9XG4gICAgICAhZ28uaXNDcm9wcGVkICYmXG4gICAgICBnbFRleD8ud3JhcFMgPT09IFBoYXNlci5UZXh0dXJlcy5XcmFwTW9kZS5SRVBFQVQgJiZcbiAgICAgIGdsVGV4Py53cmFwVCA9PT0gUGhhc2VyLlRleHR1cmVzLldyYXBNb2RlLlJFUEVBVCAmJlxuICAgICAgZi51MCA9PT0gMCAmJlxuICAgICAgZi52MCA9PT0gMSAmJlxuICAgICAgZi51MSA9PT0gMSAmJlxuICAgICAgZi52MSA9PT0gMDtcbiAgICBzdWJtaXR0ZXIuX3JlbmRlck9wdGlvbnMud3JhcEZyYW1lID0gIWh3UmVwZWF0O1xuICAgIGlmIChod1JlcGVhdCkge1xuICAgICAgY29uc3QgcSA9IHRoaXMudXZNYXRyaXgucXVhZDtcbiAgICAgIHFbMV0gPSAxIC0gcVsxXTtcbiAgICAgIHFbM10gPSAxIC0gcVszXTtcbiAgICAgIHFbNV0gPSAxIC0gcVs1XTtcbiAgICAgIHFbN10gPSAxIC0gcVs3XTtcbiAgICB9XG4gIH07XG59XG5cbmZ1bmN0aW9uIGJvb3QoKTogdm9pZCB7XG4gIGNvbnN0IGF1ZGlvID0gbmV3IFZhc2N1bGFyQXVkaW8oKTtcbiAgYXVkaW8uaW5pdCgpO1xuXG4gIGNvbnN0IHNjZW5lID0gbmV3IFZhc2N1bGFyU2NlbmUoKTtcbiAgY29uc3QgaHVkID0gbmV3IEh1ZENvbnRyb2xsZXIoc2NlbmUpO1xuICBzY2VuZS5jb25maWd1cmUoYXVkaW8sIChzbmFwc2hvdCkgPT4gaHVkLnJlbmRlcihzbmFwc2hvdCkpO1xuXG4gIGRvY3VtZW50LmZvbnRzPy5yZWFkeT8udGhlbigoKSA9PiB7XG4gICAgaHVkLnJlbmRlcihzY2VuZS5zaW0uZ2V0SHVkU25hcHNob3Qod2luZG93Lm1hdGNoTWVkaWE/LignKHBvaW50ZXI6IGNvYXJzZSknKS5tYXRjaGVzID8/IGZhbHNlKSk7XG4gIH0pO1xuXG4gIGNvbnN0IGdhbWUgPSBuZXcgUGhhc2VyLkdhbWUoe1xuICAgIHR5cGU6IFBoYXNlci5BVVRPLFxuICAgIHBhcmVudDogJ2dhbWUtY29udGFpbmVyJyxcbiAgICB3aWR0aDogd2luZG93LmlubmVyV2lkdGgsXG4gICAgaGVpZ2h0OiB3aW5kb3cuaW5uZXJIZWlnaHQsXG4gICAgYmFja2dyb3VuZENvbG9yOiAnIzFiMDUwYScsXG4gICAgc2NhbGU6IHtcbiAgICAgIG1vZGU6IFBoYXNlci5TY2FsZS5SRVNJWkUsXG4gICAgICBhdXRvQ2VudGVyOiBQaGFzZXIuU2NhbGUuTk9fQ0VOVEVSLFxuICAgIH0sXG4gICAgcmVuZGVyOiB7XG4gICAgICBhbnRpYWxpYXM6IHRydWUsXG4gICAgICBtaXBtYXBGaWx0ZXI6ICdMSU5FQVJfTUlQTUFQX0xJTkVBUicsXG4gICAgICByb3VuZFBpeGVsczogZmFsc2UsXG4gICAgfSxcbiAgICBjYWxsYmFja3M6IHtcbiAgICAgIHBvc3RCb290OiBlbmFibGVUaWxlU3ByaXRlSGFyZHdhcmVSZXBlYXQsXG4gICAgfSxcbiAgICBzY2VuZTogW3NjZW5lXSxcbiAgfSk7XG5cbiAgLy8gSGFuZGxlIFdlYkdMIGNvbnRleHQgbG9zcyBncmFjZWZ1bGx5XG4gIGdhbWUuY2FudmFzPy5hZGRFdmVudExpc3RlbmVyKCd3ZWJnbGNvbnRleHRsb3N0JywgKGUpID0+IHtcbiAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gIH0pO1xuXG4gIC8vIEV4cG9zZSBkZXRlcm1pbmlzdGljIHdpbmRvdy5nYW1lIGRlYnVnICYgcGxheXRlc3QgaGFuZGxlXG4gIHdpbmRvdy5nYW1lID0ge1xuICAgIGdldCBzdGF0ZSgpIHtcbiAgICAgIGNvbnN0IHMgPSBzY2VuZS5zaW07XG4gICAgICByZXR1cm4ge1xuICAgICAgICBzY3JlZW46IHMuc2NyZWVuLFxuICAgICAgICBzY29yZTogcy5zY29yZSxcbiAgICAgICAgbGl2ZXM6IE1hdGguY2VpbChzLmJsb29kVm9sdW1lIC8gMjUpLFxuICAgICAgICBzaGlmdDogcy5zaGlmdCxcbiAgICAgICAgYmxvb2RWb2x1bWU6IE1hdGgucm91bmQocy5ibG9vZFZvbHVtZSAqIDEwKSAvIDEwLFxuICAgICAgICBwcmVzc3VyZTogTWF0aC5yb3VuZChzLnByZXNzdXJlICogMTApIC8gMTAsXG4gICAgICAgIGVuZXJneTogTWF0aC5yb3VuZChzLmVuZXJneSAqIDEwKSAvIDEwLFxuICAgICAgICB0b29sOiBzLnRvb2wsXG4gICAgICAgIGJyZWFjaGVzOiBzLmJyZWFjaGVzLmxlbmd0aCxcbiAgICAgICAgcGxhdGVsZXRzOiBzLnBsYXRlbGV0cy5sZW5ndGgsXG4gICAgICAgIHN0cmFuZHM6IHMuc3RyYW5kcy5sZW5ndGgsXG4gICAgICAgIHJvZ3VlQ2xvdHM6IHMucm9ndWVDbG90cy5sZW5ndGgsXG4gICAgICAgIHdiY3M6IHMud2Jjcy5sZW5ndGgsXG4gICAgICAgIHBsYXllcjoge1xuICAgICAgICAgIHg6IE1hdGgucm91bmQocy5jdXJzb3JXb3JsZC54KSxcbiAgICAgICAgICB5OiBNYXRoLnJvdW5kKHMuY3Vyc29yV29ybGQueSksXG4gICAgICAgIH0sXG4gICAgICB9O1xuICAgIH0sXG4gICAgc2ltKHNlY29uZHM6IG51bWJlcikge1xuICAgICAgc2NlbmUuc3RlcERldGVybWluaXN0aWMoc2Vjb25kcyk7XG4gICAgfSxcbiAgICBwYXVzZSgpIHtcbiAgICAgIHNjZW5lLnNldFBhdXNlZCh0cnVlKTtcbiAgICB9LFxuICAgIHJlc3VtZSgpIHtcbiAgICAgIHNjZW5lLnNldFBhdXNlZChmYWxzZSk7XG4gICAgfSxcbiAgICBzdGFydEdhbWUoKSB7XG4gICAgICBzY2VuZS5zdGFydE5ld0dhbWUoKTtcbiAgICB9LFxuICAgIHJlc3RhcnQoKSB7XG4gICAgICBzY2VuZS5zdGFydE5ld0dhbWUoKTtcbiAgICB9LFxuICAgIHNldFRvb2wodG9vbDogVG9vbE1vZGUpIHtcbiAgICAgIHNjZW5lLnNldFRvb2wodG9vbCk7XG4gICAgfSxcbiAgfTtcbn1cblxuYm9vdCgpO1xuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBQbGF0Zm9ybSBzdG9yYWdlLCBhdXRvLXNhdmUsIGFuZCB0b3VjaC1nYW1lcGFkIGhlbHBlcnMgZm9yXG4gKiBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBXcmFwcyBgd2luZG93LnBpbGxvd2ZvcnQ/LnN0b3JhZ2VgICh3aXRoIGEgc2FmZSBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjayBmb3JcbiAqIGxvY2FsIHBsYXl0ZXN0cyBhbmQgc3RhbmRhbG9uZSBwcmV2aWV3cykgYW5kIGB3aW5kb3cucGlsbG93Zm9ydD8uZ2FtZXBhZGBcbiAqIHNvIGdhbWVzIGRvIG5vdCBuZWVkIHRvIHJlLWltcGxlbWVudCBwZXJzaXN0ZW5jZSBwbHVtYmluZyBvciByZWFkIFNESyBgLmQudHNgXG4gKiBmaWxlcyBvbiBldmVyeSBidWlsZC5cbiAqL1xuXG4vKiogQSB0b3VjaC1nYW1lcGFkIGJ1dHRvbiBzcGVjIG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgdHlwZSBHYW1lcGFkQnV0dG9uID0gdHJ1ZSB8IHN0cmluZyB8IHtsYWJlbDogc3RyaW5nOyBrZXk6IHN0cmluZ307XG5cbi8qKiBUb3VjaC1nYW1lcGFkIGNvbnRyb2wgbGF5b3V0IG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEdhbWVwYWRDb250cm9scyB7XG4gIGRwYWQ/OiB0cnVlIHwgJ2Fycm93cycgfCAnd2FzZCc7XG4gIGE/OiBHYW1lcGFkQnV0dG9uO1xuICBiPzogR2FtZXBhZEJ1dHRvbjtcbiAgeD86IEdhbWVwYWRCdXR0b247XG4gIHk/OiBHYW1lcGFkQnV0dG9uO1xuICBsb29rPzogKGR4OiBudW1iZXIsIGR5OiBudW1iZXIpID0+IHZvaWQ7XG4gIHpvb20/OiB0cnVlO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcmVnaXN0ZXJBdXRvU2F2ZSgpLCBtYXRjaGluZyBgcGlsbG93Zm9ydC9zdG9yYWdlLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdXRvU2F2ZU9wdGlvbnMge1xuICAvKiogUGVyaW9kaWMgc2F2ZSBpbnRlcnZhbCBpbiBtcyAoZGVmYXVsdCAxMDAwMCwgbWluIDEwMDA7IDAgZGlzYWJsZXMpLiAqL1xuICBpbnRlcnZhbE1zPzogbnVtYmVyO1xuICAvKiogV2hlbiBzZXQsIHBlcnNpc3RzIHRoZSBjYWxsYmFjaydzIHJldHVybiB2YWx1ZSB1bmRlciB0aGlzIHNpbmdsZSBrZXkuICovXG4gIGtleT86IHN0cmluZztcbn1cblxuLyoqIENhbGxiYWNrIHBhc3NlZCB0byByZWdpc3RlckF1dG9TYXZlKCkuICovXG5leHBvcnQgdHlwZSBBdXRvU2F2ZUNhbGxiYWNrID0gKFxuICByZWFzb246IHN0cmluZyxcbikgPT5cbiAgfCBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPlxuICB8IHVua25vd25cbiAgfCB2b2lkXG4gIHwgUHJvbWlzZTxSZWNvcmQ8c3RyaW5nLCB1bmtub3duPiB8IHVua25vd24gfCB2b2lkPjtcblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRTdG9yYWdlIHtcbiAgZ2V0PFQgPSB1bmtub3duPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlPzogVCk6IFByb21pc2U8VCB8IG51bGw+O1xuICBzZXQ8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPjtcbiAgZGVsZXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPjtcbiAgb25BdXRvU2F2ZShjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjaywgb3B0aW9ucz86IEF1dG9TYXZlT3B0aW9ucyk6ICgpID0+IHZvaWQ7XG59XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0R2xvYmFsIHtcbiAgc3RvcmFnZT86IFBpbGxvd2ZvcnRTdG9yYWdlO1xuICBnYW1lcGFkPzoge1xuICAgIHNldENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZDtcbiAgfTtcbn1cblxuLyoqXG4gKiBNYXggdGltZSAobXMpIHRvIHdhaXQgZm9yIHRoZSBwYXJlbnQtZnJhbWUgc3RvcmFnZSBicmlkZ2UgYmVmb3JlIGZhbGxpbmcgYmFja1xuICogdG8gYGxvY2FsU3RvcmFnZWAuIFByZXZlbnRzIDE1cyBmcmVlemVzIHdoZW4gYSBnYW1lIGlzIGVtYmVkZGVkIGluIGFuIGlmcmFtZVxuICogd2l0aG91dCBQaWxsb3dmb3J0J3Mgc3RvcmFnZSBob3N0IChlLmcuIFppcGxpbmUgU3hTIG9yIENyb3dkUGl4KS5cbiAqL1xuY29uc3QgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMgPSAyMDAwO1xuXG4vKiogU3RvcmFnZSBpbnN0YW5jZXMgdGhhdCB0aW1lZCBvdXQgd2l0aCBubyBob3N0IHJlc3BvbmRlciAoY2lyY3VpdCBicmVha2VyKS4gKi9cbmNvbnN0IHRpbWVkT3V0U3RvcmFnZXMgPSBuZXcgV2Vha1NldDxQaWxsb3dmb3J0U3RvcmFnZT4oKTtcblxuZnVuY3Rpb24gZ2V0UGlsbG93Zm9ydCgpOiBQaWxsb3dmb3J0R2xvYmFsIHwgdW5kZWZpbmVkIHtcbiAgcmV0dXJuIChnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH0pLnBpbGxvd2ZvcnQ7XG59XG5cbmZ1bmN0aW9uIGNhbGxIb3N0U3RvcmFnZTxUPihcbiAgc3RvcmFnZTogUGlsbG93Zm9ydFN0b3JhZ2UsXG4gIGZuOiAoKSA9PiBQcm9taXNlPFQ+LFxuKTogUHJvbWlzZTxUPiB7XG4gIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBQcm9taXNlLnJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gIH1cbiAgcmV0dXJuIG5ldyBQcm9taXNlPFQ+KChyZXNvbHZlLCByZWplY3QpID0+IHtcbiAgICBsZXQgc2V0dGxlZCA9IGZhbHNlO1xuICAgIGNvbnN0IHRpbWVyID0gc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICBpZiAoc2V0dGxlZCkgcmV0dXJuO1xuICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICB0aW1lZE91dFN0b3JhZ2VzLmFkZChzdG9yYWdlKTtcbiAgICAgIGNvbnNvbGUud2FybihcbiAgICAgICAgJ1t3ZWIta2l0XSBob3N0IHN0b3JhZ2UgdGltZWQgb3V0OyBmYWxsaW5nIGJhY2sgdG8gbG9jYWxTdG9yYWdlIGZvciB0aGlzIHNlc3Npb24uJyxcbiAgICAgICk7XG4gICAgICByZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICAgIH0sIEhPU1RfU1RPUkFHRV9USU1FT1VUX01TKTtcblxuICAgIFByb21pc2UucmVzb2x2ZSgpXG4gICAgICAudGhlbihmbilcbiAgICAgIC50aGVuKFxuICAgICAgICAodmFsdWUpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZXNvbHZlKHZhbHVlKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICAgIChlcnIpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZWplY3QoZXJyKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICApO1xuICB9KTtcbn1cblxuZnVuY3Rpb24gcmVhZExvY2FsU3RvcmFnZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogVCB7XG4gIHRyeSB7XG4gICAgY29uc3QgcmF3ID0gZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LmdldEl0ZW0oa2V5KTtcbiAgICBpZiAocmF3ID09PSBudWxsIHx8IHJhdyA9PT0gdW5kZWZpbmVkKSByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICAgIHJldHVybiBKU09OLnBhcnNlKHJhdykgYXMgVDtcbiAgfSBjYXRjaCB7XG4gICAgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgfVxufVxuXG5mdW5jdGlvbiB3cml0ZUxvY2FsU3RvcmFnZShrZXk6IHN0cmluZywgdmFsdWU6IHVua25vd24pOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICBpZiAodmFsdWUgPT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgY29uc3Qgc2VyaWFsaXplZCA9IEpTT04uc3RyaW5naWZ5KHZhbHVlKTtcbiAgICBpZiAoc2VyaWFsaXplZCAhPT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uc2V0SXRlbShrZXksIHNlcmlhbGl6ZWQpO1xuICAgIH1cbiAgfSBjYXRjaCB7XG4gICAgLy8gT3BhcXVlIGJsb2I6IGlmcmFtZXMgYW5kIHF1b3RhIGVycm9ycyB0aHJvdzsgaWdub3JlIHNhZmVseS5cbiAgfVxufVxuXG4vKipcbiAqIFJlYWRzIHBlcnNpc3RlZCBKU09OIGZvciBga2V5YCwgZmFsbGluZyBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgIGFuZCB0aGVuXG4gKiBgZGVmYXVsdFZhbHVlYCB3aGVuIG1pc3Npbmcgb3IgdW5yZWFkYWJsZS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGxvYWRTdGF0ZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5nZXQpIHtcbiAgICB0cnkge1xuICAgICAgY29uc3QgdmFsdWUgPSBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT5cbiAgICAgICAgc3RvcmFnZS5nZXQ8VD4oa2V5LCBkZWZhdWx0VmFsdWUpLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB2YWx1ZSA9PT0gbnVsbCB8fCB2YWx1ZSA9PT0gdW5kZWZpbmVkID8gZGVmYXVsdFZhbHVlIDogdmFsdWU7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICByZXR1cm4gcmVhZExvY2FsU3RvcmFnZShrZXksIGRlZmF1bHRWYWx1ZSk7XG59XG5cbi8qKlxuICogUGVyc2lzdHMgSlNPTi1zZXJpYWxpemFibGUgYHZhbHVlYCB1bmRlciBga2V5YCB2aWEgcGxhdGZvcm0gc3RvcmFnZSwgZmFsbGluZ1xuICogYmFjayB0byBgbG9jYWxTdG9yYWdlYC4gTmV2ZXIgdGhyb3dzIG9uIHN0b3JhZ2UgdW5hdmFpbGFiaWxpdHkuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBzYXZlU3RhdGU8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5zZXQpIHtcbiAgICB0cnkge1xuICAgICAgcmV0dXJuIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLnNldChrZXksIHZhbHVlKSk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB3cml0ZUxvY2FsU3RvcmFnZShrZXksIHZhbHVlKTtcbiAgcmV0dXJuIHZhbHVlO1xufVxuXG4vKiogRGVsZXRlcyBga2V5YCBmcm9tIHBsYXRmb3JtIHN0b3JhZ2UgKG9yIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrKS4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBkZWxldGVTdGF0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZGVsZXRlKSB7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLmRlbGV0ZShrZXkpKTtcbiAgICAgIHJldHVybjtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHRyeSB7XG4gICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGluIG9wYXF1ZSBpZnJhbWVzLlxuICB9XG59XG5cbmZ1bmN0aW9uIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IHZvaWQge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgd3JpdGVMb2NhbFN0b3JhZ2Uob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGZvciAoY29uc3QgW2ssIHZdIG9mIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pKSB7XG4gICAgICBpZiAodiAhPT0gdW5kZWZpbmVkKSB3cml0ZUxvY2FsU3RvcmFnZShrLCB2KTtcbiAgICB9XG4gIH1cbn1cblxuYXN5bmMgZnVuY3Rpb24gcGVyc2lzdEF1dG9TYXZlUmVzdWx0KFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiBQcm9taXNlPHZvaWQ+IHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIGF3YWl0IHNhdmVTdGF0ZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KVxuICAgICAgICAuZmlsdGVyKChbLCB2XSkgPT4gdiAhPT0gdW5kZWZpbmVkKVxuICAgICAgICAubWFwKChbaywgdl0pID0+IHNhdmVTdGF0ZShrLCB2KSksXG4gICAgKTtcbiAgfVxufVxuXG4vKipcbiAqIFJlZ2lzdGVycyBhbiBhdXRvLXNhdmUgY2FsbGJhY2sgdXNpbmcgYHBpbGxvd2ZvcnQuc3RvcmFnZS5vbkF1dG9TYXZlYCB3aGVuXG4gKiBhdmFpbGFibGUsIG9yIGZhbGxzIGJhY2sgdG8gYHZpc2liaWxpdHljaGFuZ2VgLCBgcGFnZWhpZGVgLCBhbmQgYSBwZXJpb2RpY1xuICogdGltZXIgd3JpdGluZyB0aHJvdWdoIGBzYXZlU3RhdGVgLiBSZXR1cm5zIGB1bnN1YnNjcmliZSgpYC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHJlZ2lzdGVyQXV0b1NhdmUoXG4gIGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMgPSB7fSxcbik6ICgpID0+IHZvaWQge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8ub25BdXRvU2F2ZSAmJiAhdGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gc3RvcmFnZS5vbkF1dG9TYXZlKGFzeW5jIChyZWFzb24pID0+IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICAgICAgcmV0dXJuIHVuZGVmaW5lZDtcbiAgICAgIH1cbiAgICAgIC8vIE1pcnJvciB0byBsb2NhbFN0b3JhZ2UgKGNhdWdodCBuby1vcCBpbiByZWFsIFBpbGxvd2ZvcnQgZ2FtZSBpZnJhbWVzKVxuICAgICAgLy8gc28gaG9zdGxlc3MgaWZyYW1lcyBzdGlsbCBwZXJzaXN0IGlmIG5vIGVhcmxpZXIgcmVhZCB0aW1lZCBvdXQsIHdoaWxlXG4gICAgICAvLyByZXR1cm5pbmcgYGRhdGFgIHByZXNlcnZlcyBzdG9yYWdlLmpzJ3Mgc2V0QmF0Y2ggKyBmbHVzaEltbWVkaWF0ZS5cbiAgICAgIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoZGF0YSwgb3B0aW9ucyk7XG4gICAgICByZXR1cm4gZGF0YTtcbiAgICB9LCBvcHRpb25zKTtcbiAgfVxuXG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBjb25zdCBydW4gPSBhc3luYyAocmVhc29uOiBzdHJpbmcpID0+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICB0cnkge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgfSBjYXRjaCAoZXJyb3IpIHtcbiAgICAgIGNvbnNvbGUuZXJyb3IoJ1t3ZWIta2l0XSBhdXRvLXNhdmU6JywgZXJyb3IpO1xuICAgIH1cbiAgfTtcblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3QgbGlzdGVuZXJPcHRzID0ge3NpZ25hbDogYWJvcnQuc2lnbmFsfTtcbiAgY29uc3QgZG9jID0gKGdsb2JhbFRoaXMgYXMge2RvY3VtZW50PzogRG9jdW1lbnR9KS5kb2N1bWVudDtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgZG9jPy5hZGRFdmVudExpc3RlbmVyKFxuICAgICd2aXNpYmlsaXR5Y2hhbmdlJyxcbiAgICAoKSA9PiB7XG4gICAgICBpZiAoZG9jPy52aXNpYmlsaXR5U3RhdGUgPT09ICdoaWRkZW4nKSB2b2lkIHJ1bigndmlzaWJpbGl0eWNoYW5nZScpO1xuICAgIH0sXG4gICAgbGlzdGVuZXJPcHRzLFxuICApO1xuICB3aW4/LmFkZEV2ZW50TGlzdGVuZXIoJ3BhZ2VoaWRlJywgKCkgPT4gdm9pZCBydW4oJ3BhZ2VoaWRlJyksIGxpc3RlbmVyT3B0cyk7XG5cbiAgY29uc3QgcmF3SW50ZXJ2YWwgPSBvcHRpb25zLmludGVydmFsTXMgPz8gMTAwMDA7XG4gIGxldCB0aW1lcjogUmV0dXJuVHlwZTx0eXBlb2Ygc2V0SW50ZXJ2YWw+IHwgbnVsbCA9IG51bGw7XG4gIGlmIChOdW1iZXIuaXNGaW5pdGUocmF3SW50ZXJ2YWwpICYmIHJhd0ludGVydmFsID4gMCkge1xuICAgIGNvbnN0IGNsYW1wZWRNcyA9IE1hdGgubWF4KDEwMDAsIHJhd0ludGVydmFsKTtcbiAgICB0aW1lciA9IHNldEludGVydmFsKCgpID0+IHZvaWQgcnVuKCdpbnRlcnZhbCcpLCBjbGFtcGVkTXMpO1xuICB9XG5cbiAgcmV0dXJuICgpID0+IHtcbiAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgYWJvcnQuYWJvcnQoKTtcbiAgICBpZiAodGltZXIgIT09IG51bGwpIGNsZWFySW50ZXJ2YWwodGltZXIpO1xuICB9O1xufVxuXG4vKipcbiAqIFNob3dzIG9yIHVwZGF0ZXMgdG91Y2ggY29udHJvbHMgb24gcGhvbmVzLCBvciBoaWRlcyB0aGVtIHdoZW4gYG51bGxgLlxuICogU2FmZSBuby1vcCB3aGVuIHRoZSB0b3VjaC1nYW1lcGFkIHNjcmlwdCBpcyBub3QgbG9hZGVkLlxuICovXG5leHBvcnQgZnVuY3Rpb24gc2V0VG91Y2hDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQge1xuICB0cnkge1xuICAgIChcbiAgICAgIGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfVxuICAgICkucGlsbG93Zm9ydD8uZ2FtZXBhZD8uc2V0Q29udHJvbHMoY29udHJvbHMpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaWYgdG91Y2gtZ2FtZXBhZCBob3N0IHNjcmlwdCBpcyB1bmF2YWlsYWJsZS5cbiAgfVxufVxuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBFbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIHBsdW1iaW5nIGZvciBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBIYW5kbGVzIGZpcnN0LWdlc3R1cmUgQXVkaW9Db250ZXh0IHVubG9jaywgaWZyYW1lLXNhZmUgYGZldGNoKHN0cmluZylgIGF1ZGlvXG4gKiBsb2FkaW5nLCBsb29waW5nIEJHTSB3aXRoIGNyb3NzZmFkZS9zdG9wLCByYXRlLWxpbWl0ZWQgb25lLXNob3QgU0ZYLCB2b2x1bWVcbiAqIGJ1c2VzLCBhbmQgb3B0aW9uYWwgbXV0ZSBwZXJzaXN0ZW5jZS4gQ29udGFpbnMgbm8gcHJlc2V0IHNvdW5kczsgZXhwb3Nlc1xuICogYGNvbnRleHRgIGFuZCBgc2Z4R2FpbmAvYGJnbUdhaW5gIHNvIGdhbWVzIHdpdGggY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMgY2FuXG4gKiBjb25uZWN0IGludG8gdGhlIHNhbWUgdW5sb2NrZWQsIG11dGUtYXdhcmUgYnVzLlxuICovXG5cbmltcG9ydCB7bG9hZFN0YXRlLCBzYXZlU3RhdGV9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuXG4vKiogT3B0aW9ucyBmb3IgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9PcHRpb25zIHtcbiAgLyoqIEluaXRpYWwgQkdNIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjUuICovXG4gIGJnbVZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgU0ZYIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjguICovXG4gIHNmeFZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgbXV0ZSBzdGF0ZSAob3ZlcnJpZGRlbiBpZiBgbXV0ZVN0b3JhZ2VLZXlgIGhhcyBhIHNhdmVkIHZhbHVlKS4gKi9cbiAgbXV0ZWQ/OiBib29sZWFuO1xuICAvKiogV2hlbiBzZXQsIGxvYWRzIGFuZCBwZXJzaXN0cyB0aGUgbXV0ZSBib29sZWFuIHVuZGVyIHRoaXMgc3RvcmFnZSBrZXkuICovXG4gIG11dGVTdG9yYWdlS2V5Pzogc3RyaW5nO1xuICAvKiogRGVmYXVsdCBtaW5pbXVtIG1zIGJldHdlZW4gaWRlbnRpY2FsIFNGWCBwbGF5cy4gRGVmYXVsdCA0MC4gKi9cbiAgZGVmYXVsdFNmeE1pbkdhcE1zPzogbnVtYmVyO1xuICAvKiogVGVzdCBob29rIGZvciBzdXBwbHlpbmcgYSBmYWtlIEF1ZGlvQ29udGV4dC4gKi9cbiAgY3JlYXRlQ29udGV4dD86ICgpID0+IEF1ZGlvQ29udGV4dDtcbiAgLyoqIFRlc3QgaG9vayBmb3IgdGhlIG1vbm90b25pYyBjbG9jayAobXMpLiBEZWZhdWx0cyB0byBgcGVyZm9ybWFuY2Uubm93YC4gKi9cbiAgbm93PzogKCkgPT4gbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheUJnbSgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBCZ21QbGF5T3B0aW9ucyB7XG4gIGxvb3A/OiBib29sZWFuO1xuICAvKiogUGVyLXRyYWNrIGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogT3B0aW9uYWwgZmFkZS1pbi9vdXQgZHVyYXRpb24gaW4gbXMuIERlZmF1bHQgMC4gKi9cbiAgZmFkZU1zPzogbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheVNmeCgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBTZnhQbGF5T3B0aW9ucyB7XG4gIC8qKiBQZXItcGxheSBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEJhc2UgcGxheWJhY2sgcmF0ZS4gRGVmYXVsdCAxLiAqL1xuICByYXRlPzogbnVtYmVyO1xuICAvKiogUmFuZG9tIFx1MDBCMSBwbGF5YmFjayByYXRlIHNwcmVhZCAoZS5nLiAwLjA4IFx1MjE5MiBbcmF0ZS0wLjA4LCByYXRlKzAuMDhdKS4gKi9cbiAgaml0dGVyPzogbnVtYmVyO1xuICAvKiogTWluaW11bSBtcyBiZXR3ZWVuIHBsYXlzIG9mIHRoZSBzYW1lIGtleS4gRGVmYXVsdHMgdG8gYGRlZmF1bHRTZnhNaW5HYXBNc2AuICovXG4gIG1pbkdhcE1zPzogbnVtYmVyO1xufVxuXG4vKiogSGFuZGxlIHJldHVybmVkIGJ5IGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvTWFuYWdlciB7XG4gIC8qKiBVbmxvY2tlZCBBdWRpb0NvbnRleHQgKG51bGwgYmVmb3JlIGZpcnN0IHVubG9jayBvciB3aGVuIHVuc3VwcG9ydGVkKS4gKi9cbiAgcmVhZG9ubHkgY29udGV4dDogQXVkaW9Db250ZXh0IHwgbnVsbDtcbiAgLyoqIEJHTSBnYWluIGJ1cyBmb3IgY3VzdG9tIHJvdXRpbmcuICovXG4gIHJlYWRvbmx5IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIFNGWCBnYWluIGJ1cyBmb3IgY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMuICovXG4gIHJlYWRvbmx5IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIExhemlseSBjcmVhdGVzIGFuZCByZXN1bWVzIHRoZSBBdWRpb0NvbnRleHQ7IHNhZmUgdG8gY2FsbCByZXBlYXRlZGx5LiAqL1xuICB1bmxvY2soKTogUHJvbWlzZTx2b2lkPjtcbiAgLyoqIFByZWxvYWRzIG5hbWVkIGF1ZGlvIFVSTHMgaW4gcGFyYWxsZWw7IG5ldmVyIHJlamVjdHMgb24gbWlzc2luZyBmaWxlcy4gKi9cbiAgbG9hZChcbiAgICB0cmFja3M6IFJlY29yZDxzdHJpbmcsIHN0cmluZyB8IFVSTD4sXG4gICk6IFByb21pc2U8e2xvYWRlZDogc3RyaW5nW107IGZhaWxlZDogc3RyaW5nW119PjtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgbG9vcGluZyBCR00uICovXG4gIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IEJnbVBsYXlPcHRpb25zKTogdm9pZDtcbiAgLyoqIFN0b3BzIGFjdGl2ZSBCR00gKHdpdGggb3B0aW9uYWwgZmFkZS1vdXQgaW4gbXMpLiAqL1xuICBzdG9wQmdtKGZhZGVNcz86IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGEgb25lLXNob3QgU0ZYLiAqL1xuICBwbGF5U2Z4KGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBTZnhQbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIHNldE11dGVkKG11dGVkOiBib29sZWFuKTogdm9pZDtcbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuO1xuICBpc011dGVkKCk6IGJvb2xlYW47XG4gIHNldEJnbVZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIHNldFNmeFZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhdWRpbywgcmVtb3ZlcyBnZXN0dXJlIGxpc3RlbmVycywgYW5kIGNsb3NlcyB0aGUgQXVkaW9Db250ZXh0LiAqL1xuICBkaXNwb3NlKCk6IHZvaWQ7XG59XG5cbmZ1bmN0aW9uIGNsYW1wMDEodjogbnVtYmVyKTogbnVtYmVyIHtcbiAgcmV0dXJuIE51bWJlci5pc0Zpbml0ZSh2KSA/IE1hdGgubWluKDEsIE1hdGgubWF4KDAsIHYpKSA6IDA7XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHJlYWRTYXZlZE11dGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPGJvb2xlYW4gfCBudWxsPiB7XG4gIGNvbnN0IHZhbCA9IGF3YWl0IGxvYWRTdGF0ZTxib29sZWFuIHwgbnVsbD4oa2V5LCBudWxsKTtcbiAgcmV0dXJuIHR5cGVvZiB2YWwgPT09ICdib29sZWFuJyA/IHZhbCA6IG51bGw7XG59XG5cbmZ1bmN0aW9uIHdyaXRlU2F2ZWRNdXRlKGtleTogc3RyaW5nLCBtdXRlZDogYm9vbGVhbik6IHZvaWQge1xuICB2b2lkIHNhdmVTdGF0ZShrZXksIG11dGVkKTtcbn1cblxuLyoqIENyZWF0ZXMgYW4gZW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBtYW5hZ2VyIHdpdGggYXV0b21hdGljIGdlc3R1cmUgdW5sb2NrLiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGNyZWF0ZUF1ZGlvKG9wdGlvbnM6IEF1ZGlvT3B0aW9ucyA9IHt9KTogQXVkaW9NYW5hZ2VyIHtcbiAgbGV0IGJnbVZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5iZ21Wb2x1bWUgPz8gMC41KTtcbiAgbGV0IHNmeFZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5zZnhWb2x1bWUgPz8gMC44KTtcbiAgbGV0IG11dGVkID0gQm9vbGVhbihvcHRpb25zLm11dGVkID8/IGZhbHNlKTtcbiAgY29uc3QgbXV0ZVN0b3JhZ2VLZXkgPSBvcHRpb25zLm11dGVTdG9yYWdlS2V5O1xuICBjb25zdCBkZWZhdWx0U2Z4TWluR2FwTXMgPSBNYXRoLm1heCgwLCBvcHRpb25zLmRlZmF1bHRTZnhNaW5HYXBNcyA/PyA0MCk7XG4gIGNvbnN0IG5vdyA9IG9wdGlvbnMubm93ID8/ICgoKSA9PiBwZXJmb3JtYW5jZS5ub3coKSk7XG5cbiAgbGV0IGN0eDogQXVkaW9Db250ZXh0IHwgbnVsbCA9IG51bGw7XG4gIGxldCBtYXN0ZXJHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBsZXQgbXV0ZUV4cGxpY2l0bHlTZXQgPSBmYWxzZTtcblxuICBjb25zdCByYXdCeXRlcyA9IG5ldyBNYXA8c3RyaW5nLCBBcnJheUJ1ZmZlcj4oKTtcbiAgY29uc3QgZGVjb2RlZCA9IG5ldyBNYXA8c3RyaW5nLCBBdWRpb0J1ZmZlcj4oKTtcbiAgY29uc3QgcGVuZGluZ0xvYWRzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8dm9pZD4+KCk7XG4gIGNvbnN0IHJlZ2lzdGVyZWRLZXlzID0gbmV3IFNldDxzdHJpbmc+KCk7XG4gIGNvbnN0IHBlbmRpbmdEZWNvZGVzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPj4oKTtcbiAgY29uc3QgbGFzdFNmeEF0ID0gbmV3IE1hcDxzdHJpbmcsIG51bWJlcj4oKTtcblxuICBsZXQgY3VycmVudEJnbToge1xuICAgIGtleTogc3RyaW5nO1xuICAgIHNvdXJjZTogQXVkaW9CdWZmZXJTb3VyY2VOb2RlO1xuICAgIGdhaW46IEdhaW5Ob2RlO1xuICB9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBwZW5kaW5nQmdtOiB7a2V5OiBzdHJpbmc7IG9wdHM6IEJnbVBsYXlPcHRpb25zfSB8IG51bGwgPSBudWxsO1xuICBsZXQgbG9hZGluZ0JnbUtleTogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HZW5lcmF0aW9uID0gMDtcblxuICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHtcbiAgICB2b2lkIHJlYWRTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXkpLnRoZW4oKHNhdmVkKSA9PiB7XG4gICAgICBpZiAoIWRpc3Bvc2VkICYmICFtdXRlRXhwbGljaXRseVNldCAmJiBzYXZlZCAhPT0gbnVsbCkge1xuICAgICAgICBtdXRlZCA9IHNhdmVkO1xuICAgICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHN5bmNHYWlucygpOiB2b2lkIHtcbiAgICBpZiAobWFzdGVyR2FpbikgbWFzdGVyR2Fpbi5nYWluLnZhbHVlID0gbXV0ZWQgPyAwIDogMTtcbiAgICBpZiAoYmdtR2FpbikgYmdtR2Fpbi5nYWluLnZhbHVlID0gYmdtVm9sdW1lO1xuICAgIGlmIChzZnhHYWluKSBzZnhHYWluLmdhaW4udmFsdWUgPSBzZnhWb2x1bWU7XG4gIH1cblxuICBmdW5jdGlvbiBlbnN1cmVDb250ZXh0KCk6IEF1ZGlvQ29udGV4dCB8IG51bGwge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgaWYgKGN0eCkgcmV0dXJuIGN0eDtcbiAgICBjb25zdCBjdG9yID1cbiAgICAgIG9wdGlvbnMuY3JlYXRlQ29udGV4dCA/P1xuICAgICAgKCgpID0+IHtcbiAgICAgICAgY29uc3QgQXVkaW9DdHggPVxuICAgICAgICAgIGdsb2JhbFRoaXMuQXVkaW9Db250ZXh0ID8/XG4gICAgICAgICAgKGdsb2JhbFRoaXMgYXMge3dlYmtpdEF1ZGlvQ29udGV4dD86IHR5cGVvZiBBdWRpb0NvbnRleHR9KVxuICAgICAgICAgICAgLndlYmtpdEF1ZGlvQ29udGV4dDtcbiAgICAgICAgaWYgKCFBdWRpb0N0eCkgdGhyb3cgbmV3IEVycm9yKCdBdWRpb0NvbnRleHQgdW5hdmFpbGFibGUnKTtcbiAgICAgICAgcmV0dXJuIG5ldyBBdWRpb0N0eCgpO1xuICAgICAgfSk7XG4gICAgdHJ5IHtcbiAgICAgIGN0eCA9IGN0b3IoKTtcbiAgICAgIG1hc3RlckdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBzZnhHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIHNmeEdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIG1hc3RlckdhaW4uY29ubmVjdChjdHguZGVzdGluYXRpb24pO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0gY2F0Y2gge1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIGZldGNoQnl0ZXModXJsOiBzdHJpbmcgfCBVUkwpOiBQcm9taXNlPEFycmF5QnVmZmVyIHwgbnVsbD4ge1xuICAgIHRyeSB7XG4gICAgICAvLyBQbGFpbiBzdHJpbmcgZmV0Y2goKSB3b3JrcyBpbnNpZGUgdGhlIGJsb2I6IHByZXZpZXcgaWZyYW1lIGJyaWRnZS5cbiAgICAgIGNvbnN0IHJlcyA9IGF3YWl0IGZldGNoKFN0cmluZyh1cmwpKTtcbiAgICAgIGlmICghcmVzLm9rKSByZXR1cm4gbnVsbDtcbiAgICAgIHJldHVybiBhd2FpdCByZXMuYXJyYXlCdWZmZXIoKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHJlc29sdmVCdWZmZXIoa2V5T3JVcmw6IHN0cmluZyk6IFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBjb25zdCBjYWNoZWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgaWYgKGNhY2hlZCkgcmV0dXJuIGNhY2hlZDtcbiAgICBjb25zdCBpbmZsaWdodCA9IHBlbmRpbmdEZWNvZGVzLmdldChrZXlPclVybCk7XG4gICAgaWYgKGluZmxpZ2h0KSByZXR1cm4gaW5mbGlnaHQ7XG5cbiAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGNvbnN0IHBlbmRpbmdMb2FkID0gcGVuZGluZ0xvYWRzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmIChwZW5kaW5nTG9hZCkge1xuICAgICAgICAgIGF3YWl0IHBlbmRpbmdMb2FkO1xuICAgICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgYWZ0ZXJMb2FkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmIChhZnRlckxvYWQpIHJldHVybiBhZnRlckxvYWQ7XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICAgIGlmICghYXVkaW9DdHgpIHJldHVybiBudWxsO1xuICAgICAgICBsZXQgYnl0ZXMgPSByYXdCeXRlcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAoIWJ5dGVzKSB7XG4gICAgICAgICAgaWYgKHJlZ2lzdGVyZWRLZXlzLmhhcyhrZXlPclVybCkpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGZldGNoZWQgPSBhd2FpdCBmZXRjaEJ5dGVzKGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoIWZldGNoZWQgfHwgZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGJ5dGVzID0gZmV0Y2hlZDtcbiAgICAgICAgfVxuICAgICAgICAvLyBTbGljZSBzbyBkZWNvZGVBdWRpb0RhdGEgZGV0YWNoaW5nIHRoZSBidWZmZXIgZG9lcyBub3QgY29ycnVwdCBjYWNoZS5cbiAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgYXVkaW9DdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgZGVjb2RlZC5zZXQoa2V5T3JVcmwsIGJ1Zik7XG4gICAgICAgIHJldHVybiBidWY7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgICB9IGZpbmFsbHkge1xuICAgICAgICBwZW5kaW5nRGVjb2Rlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgfVxuICAgIH0pKCk7XG4gICAgcGVuZGluZ0RlY29kZXMuc2V0KGtleU9yVXJsLCB0YXNrKTtcbiAgICByZXR1cm4gdGFzaztcbiAgfVxuXG4gIGZ1bmN0aW9uIHN0b3BCZ20oZmFkZU1zID0gMCk6IHZvaWQge1xuICAgIGJnbUdlbmVyYXRpb24rKztcbiAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICBpZiAoIWN1cnJlbnRCZ20pIHJldHVybjtcbiAgICBjb25zdCBhY3RpdmUgPSBjdXJyZW50QmdtO1xuICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgIHRyeSB7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBjdHggJiYgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmNhbmNlbFNjaGVkdWxlZFZhbHVlcz8uKHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oYWN0aXZlLmdhaW4uZ2Fpbi52YWx1ZSwgdCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AodCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKCk7XG4gICAgICB9XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBTb3VyY2UgbWF5IGFscmVhZHkgaGF2ZSBlbmRlZC5cbiAgICB9XG4gIH1cblxuICBmdW5jdGlvbiBzdGFydEJnbU5vdyhrZXk6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMsIGdlbjogbnVtYmVyKTogdm9pZCB7XG4gICAgbG9hZGluZ0JnbUtleSA9IGtleTtcbiAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5KS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgIGlmIChnZW4gPT09IGJnbUdlbmVyYXRpb24gJiYgbG9hZGluZ0JnbUtleSA9PT0ga2V5KSB7XG4gICAgICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgICAgfVxuICAgICAgaWYgKGRpc3Bvc2VkIHx8IGdlbiAhPT0gYmdtR2VuZXJhdGlvbiB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIWJnbUdhaW4pIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKGN0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgICAgcGVuZGluZ0JnbSA9IHtrZXksIG9wdHN9O1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGNvbnN0IHRhcmdldFZvbCA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgc291cmNlLmxvb3AgPSBvcHRzLmxvb3AgPz8gdHJ1ZTtcbiAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgZ2Fpbi5jb25uZWN0KGJnbUdhaW4pO1xuICAgICAgY29uc3QgZmFkZU1zID0gTWF0aC5tYXgoMCwgb3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oMCwgdCk7XG4gICAgICAgIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSh0YXJnZXRWb2wsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IHRhcmdldFZvbDtcbiAgICAgIH1cbiAgICAgIHNvdXJjZS5vbmVuZGVkID0gKCkgPT4ge1xuICAgICAgICBpZiAoY3VycmVudEJnbT8uc291cmNlID09PSBzb3VyY2UpIHtcbiAgICAgICAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICAgICAgfVxuICAgICAgfTtcbiAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgY3VycmVudEJnbSA9IHtrZXksIHNvdXJjZSwgZ2Fpbn07XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zID0ge30pOiB2b2lkIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBpZiAoY3VycmVudEJnbT8ua2V5ID09PSBrZXlPclVybCB8fCBsb2FkaW5nQmdtS2V5ID09PSBrZXlPclVybCkgcmV0dXJuO1xuICAgIHN0b3BCZ20ob3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgY29uc3QgZ2VuID0gKytiZ21HZW5lcmF0aW9uO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICBwZW5kaW5nQmdtID0ge2tleToga2V5T3JVcmwsIG9wdHN9O1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBzdGFydEJnbU5vdyhrZXlPclVybCwgb3B0cywgZ2VuKTtcbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm47XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgdHJ5IHtcbiAgICAgICAgYXdhaXQgYXVkaW9DdHgucmVzdW1lKCk7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgIH1cbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdydW5uaW5nJykge1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGlmIChwZW5kaW5nQmdtICYmICFkaXNwb3NlZCkge1xuICAgICAgICBjb25zdCB7a2V5LCBvcHRzfSA9IHBlbmRpbmdCZ207XG4gICAgICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgICAgICBzdGFydEJnbU5vdyhrZXksIG9wdHMsIGJnbUdlbmVyYXRpb24pO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBpZiAod2luPy5hZGRFdmVudExpc3RlbmVyKSB7XG4gICAgY29uc3Qgb25HZXN0dXJlID0gKCkgPT4ge1xuICAgICAgdm9pZCB1bmxvY2soKTtcbiAgICB9O1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICB9XG5cbiAgcmV0dXJuIHtcbiAgICBnZXQgY29udGV4dCgpIHtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSxcbiAgICBnZXQgYmdtR2FpbigpIHtcbiAgICAgIHJldHVybiBiZ21HYWluO1xuICAgIH0sXG4gICAgZ2V0IHNmeEdhaW4oKSB7XG4gICAgICByZXR1cm4gc2Z4R2FpbjtcbiAgICB9LFxuICAgIHVubG9jayxcbiAgICBhc3luYyBsb2FkKHRyYWNrcykge1xuICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4ge2xvYWRlZDogW10sIGZhaWxlZDogT2JqZWN0LmtleXModHJhY2tzKX07XG4gICAgICBjb25zdCBsb2FkZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBjb25zdCBmYWlsZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgICAgT2JqZWN0LmVudHJpZXModHJhY2tzKS5tYXAoKFtrZXksIHVybF0pID0+IHtcbiAgICAgICAgICByZWdpc3RlcmVkS2V5cy5hZGQoa2V5KTtcbiAgICAgICAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgICAgICAgIGNvbnN0IGJ5dGVzID0gYXdhaXQgZmV0Y2hCeXRlcyh1cmwpO1xuICAgICAgICAgICAgaWYgKCFieXRlcyB8fCBkaXNwb3NlZCkge1xuICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBpZiAoY3R4KSB7XG4gICAgICAgICAgICAgIHRyeSB7XG4gICAgICAgICAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgY3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgICAgICAgICAgaWYgKGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICBkZWNvZGVkLnNldChrZXksIGJ1Zik7XG4gICAgICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH0gY2F0Y2gge1xuICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICByYXdCeXRlcy5zZXQoa2V5LCBieXRlcyk7XG4gICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgIH0pKCk7XG4gICAgICAgICAgY29uc3QgdHJhY2tlZCA9IHRhc2suZmluYWxseSgoKSA9PiB7XG4gICAgICAgICAgICBpZiAocGVuZGluZ0xvYWRzLmdldChrZXkpID09PSB0cmFja2VkKSB7XG4gICAgICAgICAgICAgIHBlbmRpbmdMb2Fkcy5kZWxldGUoa2V5KTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9KTtcbiAgICAgICAgICBwZW5kaW5nTG9hZHMuc2V0KGtleSwgdHJhY2tlZCk7XG4gICAgICAgICAgcmV0dXJuIHRyYWNrZWQ7XG4gICAgICAgIH0pLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB7bG9hZGVkLCBmYWlsZWR9O1xuICAgIH0sXG4gICAgcGxheUJnbSxcbiAgICBzdG9wQmdtLFxuICAgIHBsYXlTZngoa2V5T3JVcmwsIG9wdHMgPSB7fSkge1xuICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkKSByZXR1cm47XG4gICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnIHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICBjb25zdCBtaW5HYXAgPSBvcHRzLm1pbkdhcE1zID8/IGRlZmF1bHRTZnhNaW5HYXBNcztcbiAgICAgIGNvbnN0IHQgPSBub3coKTtcbiAgICAgIGNvbnN0IHByZXYgPSBsYXN0U2Z4QXQuZ2V0KGtleU9yVXJsKTtcbiAgICAgIGlmIChtaW5HYXAgPiAwICYmIHByZXYgIT09IHVuZGVmaW5lZCAmJiB0IC0gcHJldiA8IG1pbkdhcCkgcmV0dXJuO1xuICAgICAgbGFzdFNmeEF0LnNldChrZXlPclVybCwgdCk7XG5cbiAgICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXlPclVybCkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgICAgY29uc3QgYmFzZVJhdGUgPSBvcHRzLnJhdGUgPz8gMTtcbiAgICAgICAgY29uc3Qgaml0dGVyID0gb3B0cy5qaXR0ZXIgPz8gMDtcbiAgICAgICAgaWYgKHNvdXJjZS5wbGF5YmFja1JhdGUpIHtcbiAgICAgICAgICBzb3VyY2UucGxheWJhY2tSYXRlLnZhbHVlID1cbiAgICAgICAgICAgIGppdHRlciA+IDBcbiAgICAgICAgICAgICAgPyBNYXRoLm1heCgwLjI1LCBiYXNlUmF0ZSArIChNYXRoLnJhbmRvbSgpICogMiAtIDEpICogaml0dGVyKVxuICAgICAgICAgICAgICA6IGJhc2VSYXRlO1xuICAgICAgICB9XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgICBnYWluLmNvbm5lY3Qoc2Z4R2Fpbik7XG4gICAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgfSk7XG4gICAgfSxcbiAgICBzZXRNdXRlZChuZXh0KSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9IEJvb2xlYW4obmV4dCk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICB9LFxuICAgIHRvZ2dsZU11dGUoKSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9ICFtdXRlZDtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgICAgcmV0dXJuIG11dGVkO1xuICAgIH0sXG4gICAgaXNNdXRlZDogKCkgPT4gbXV0ZWQsXG4gICAgc2V0QmdtVm9sdW1lKHZvbHVtZSkge1xuICAgICAgYmdtVm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBzZXRTZnhWb2x1bWUodm9sdW1lKSB7XG4gICAgICBzZnhWb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIGRpc3Bvc2UoKSB7XG4gICAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgICBzdG9wQmdtKCk7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgY29uc3QgdG9DbG9zZSA9IGN0eDtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICBtYXN0ZXJHYWluID0gbnVsbDtcbiAgICAgIGJnbUdhaW4gPSBudWxsO1xuICAgICAgc2Z4R2FpbiA9IG51bGw7XG4gICAgICB2b2lkIHRvQ2xvc2U/LmNsb3NlPy4oKS5jYXRjaCgoKSA9PiB7fSk7XG4gICAgfSxcbiAgfTtcbn1cbiIsICJpbXBvcnQgeyBjcmVhdGVBdWRpbywgdHlwZSBBdWRpb01hbmFnZXIgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvJztcblxuZXhwb3J0IHR5cGUgU2Z4S2V5ID1cbiAgfCAncGxhdGVsZXQnXG4gIHwgJ3dlYXZlJ1xuICB8ICd0cnVzcydcbiAgfCAnc25hcCdcbiAgfCAncHVsc2Vfd2FybidcbiAgfCAncGxhc21pbidcbiAgfCAnYm9udXMnXG4gIHwgJ3Nob28nXG4gIHwgJ2FkcmVuYWxpbmUnO1xuXG5jb25zdCBBVURJT19UUkFDS1M6IFJlY29yZDxzdHJpbmcsIHN0cmluZz4gPSB7XG4gIGJnbTogJ2Fzc2V0cy9hdWRpby9iZ21fdmFzY3VsYXIubXAzJyxcbiAgcGxhdGVsZXQ6ICdhc3NldHMvYXVkaW8vc2Z4X3BsYXRlbGV0LndhdicsXG4gIHdlYXZlOiAnYXNzZXRzL2F1ZGlvL3NmeF93ZWF2ZS53YXYnLFxuICB0cnVzczogJ2Fzc2V0cy9hdWRpby9zZnhfdHJ1c3Mud2F2JyxcbiAgc25hcDogJ2Fzc2V0cy9hdWRpby9zZnhfc25hcC53YXYnLFxuICBwdWxzZV93YXJuOiAnYXNzZXRzL2F1ZGlvL3NmeF9wdWxzZV93YXJuLndhdicsXG4gIHBsYXNtaW46ICdhc3NldHMvYXVkaW8vc2Z4X3BsYXNtaW4ud2F2JyxcbiAgYm9udXM6ICdhc3NldHMvYXVkaW8vc2Z4X2JvbnVzLndhdicsXG4gIHNob286ICdhc3NldHMvYXVkaW8vc2Z4X3Nob28ud2F2JyxcbiAgYWRyZW5hbGluZTogJ2Fzc2V0cy9hdWRpby9zZnhfYWRyZW5hbGluZS53YXYnLFxufTtcblxuZXhwb3J0IGNsYXNzIFZhc2N1bGFyQXVkaW8ge1xuICBwcml2YXRlIG1hbmFnZXI6IEF1ZGlvTWFuYWdlcjtcbiAgcHJpdmF0ZSBsb2FkZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBiZ21TdGFydGVkID0gZmFsc2U7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgdGhpcy5tYW5hZ2VyID0gY3JlYXRlQXVkaW8oe1xuICAgICAgYmdtVm9sdW1lOiAwLjM2LFxuICAgICAgc2Z4Vm9sdW1lOiAwLjcyLFxuICAgICAgbXV0ZVN0b3JhZ2VLZXk6ICdmaWJyaW5fcGF0Y2h3b3JrX211dGVkJyxcbiAgICAgIGRlZmF1bHRTZnhNaW5HYXBNczogNDUsXG4gICAgfSk7XG4gIH1cblxuICBhc3luYyBpbml0KCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmICh0aGlzLmxvYWRlZCkgcmV0dXJuO1xuICAgIHRoaXMubG9hZGVkID0gdHJ1ZTtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgdGhpcy5tYW5hZ2VyLmxvYWQoQVVESU9fVFJBQ0tTKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIE5vbi1mYXRhbCBpZiBhdWRpbyBkZWNvZGUgZmFpbHMgaW4gaGVhZGxlc3MgZW52aXJvbm1lbnRzXG4gICAgfVxuICB9XG5cbiAgdW5sb2NrQW5kU3RhcnRCZ20oKTogdm9pZCB7XG4gICAgdGhpcy5tYW5hZ2VyLnVubG9jaygpO1xuICAgIGlmICghdGhpcy5iZ21TdGFydGVkKSB7XG4gICAgICB0aGlzLmJnbVN0YXJ0ZWQgPSB0cnVlO1xuICAgICAgdGhpcy5tYW5hZ2VyLnBsYXlCZ20oJ2JnbScsIHsgbG9vcDogdHJ1ZSwgdm9sdW1lOiAwLjM2LCBmYWRlTXM6IDYwMCB9KTtcbiAgICB9XG4gIH1cblxuICBwbGF5U2Z4KGtleTogU2Z4S2V5LCB2b2x1bWUgPSAwLjgsIGppdHRlciA9IDAuMDYpOiB2b2lkIHtcbiAgICB0aGlzLm1hbmFnZXIucGxheVNmeChrZXksIHsgdm9sdW1lLCBqaXR0ZXIgfSk7XG4gIH1cblxuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW4ge1xuICAgIHRoaXMubWFuYWdlci51bmxvY2soKTtcbiAgICByZXR1cm4gdGhpcy5tYW5hZ2VyLnRvZ2dsZU11dGUoKTtcbiAgfVxuXG4gIGlzTXV0ZWQoKTogYm9vbGVhbiB7XG4gICAgcmV0dXJuIHRoaXMubWFuYWdlci5pc011dGVkKCk7XG4gIH1cblxuICBkaXNwb3NlKCk6IHZvaWQge1xuICAgIHRoaXMubWFuYWdlci5kaXNwb3NlKCk7XG4gIH1cbn1cbiIsICJpbXBvcnQgUGhhc2VyIGZyb20gJ3BoYXNlcic7XG5pbXBvcnQgdHlwZSB7IFZhc2N1bGFyQXVkaW8gfSBmcm9tICcuLi9hdWRpbyc7XG5pbXBvcnQgeyBsb2FkUmVjb3Jkcywgc2F2ZVJlY29yZHMgfSBmcm9tICcuLi9zdG9yYWdlJztcbmltcG9ydCB7XG4gIEJPVF9XQUxMX1ksXG4gIENPTlNUUklDVElPTl9YLFxuICBNQVhfU1RSQU5EX0xFTixcbiAgVE9QX1dBTExfWSxcbiAgVmFzY3VsYXJTaW11bGF0aW9uLFxuICBXT1JMRF9ILFxuICBXT1JMRF9XLFxufSBmcm9tICcuLi9zeXN0ZW1zL1NpbXVsYXRpb24nO1xuaW1wb3J0IHR5cGUgeyBIdWRTbmFwc2hvdCwgVG9vbE1vZGUgfSBmcm9tICcuLi90eXBlcyc7XG5cbmV4cG9ydCBjbGFzcyBWYXNjdWxhclNjZW5lIGV4dGVuZHMgUGhhc2VyLlNjZW5lIHtcbiAgcmVhZG9ubHkgc2ltID0gbmV3IFZhc2N1bGFyU2ltdWxhdGlvbigpO1xuICBwcml2YXRlIGF1ZGlvITogVmFzY3VsYXJBdWRpbztcbiAgcHJpdmF0ZSBvbkh1ZFVwZGF0ZT86IChzbmFwc2hvdDogSHVkU25hcHNob3QpID0+IHZvaWQ7XG5cbiAgcHJpdmF0ZSBiZ1RpbGUhOiBQaGFzZXIuR2FtZU9iamVjdHMuVGlsZVNwcml0ZTtcbiAgcHJpdmF0ZSB2ZXNzZWxHZnghOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgbWVzaEdmeCE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBmeEdmeCE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcblxuICBwcml2YXRlIHJiY1Nwcml0ZXMgPSBuZXcgTWFwPG51bWJlciwgUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlPigpO1xuICBwcml2YXRlIHBsYXRlbGV0U3ByaXRlcyA9IG5ldyBNYXA8bnVtYmVyLCBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U+KCk7XG4gIHByaXZhdGUgY2xvdFNwcml0ZXMgPSBuZXcgTWFwPG51bWJlciwgUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlPigpO1xuICBwcml2YXRlIHdiY1Nwcml0ZXMgPSBuZXcgTWFwPG51bWJlciwgUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlPigpO1xuICBwcml2YXRlIGJyZWFjaExhYmVscyA9IG5ldyBNYXA8bnVtYmVyLCBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dD4oKTtcbiAgcHJpdmF0ZSBjYWxsb3V0UG9vbDogUGhhc2VyLkdhbWVPYmplY3RzLlRleHRbXSA9IFtdO1xuXG4gIHByaXZhdGUgZHJhZ1N0YXJ0UGxhdGVsZXRJZDogbnVtYmVyIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgcG9pbnRlcldvcmxkID0geyB4OiBXT1JMRF9XICogMC41LCB5OiBXT1JMRF9IICogMC41IH07XG4gIHByaXZhdGUgcG9pbnRlckRvd24gPSBmYWxzZTtcbiAgcHJpdmF0ZSBpc1RvdWNoID0gZmFsc2U7XG4gIHByaXZhdGUgaHVkRW1pdEFjY3VtID0gMDtcbiAgcHJpdmF0ZSBjYW1lcmFTaGFrZSA9IDA7XG5cbiAgcHJpdmF0ZSBvblJlc2l6ZUJvdW5kPzogKCkgPT4gdm9pZDtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICBzdXBlcih7IGtleTogJ1Zhc2N1bGFyU2NlbmUnIH0pO1xuICB9XG5cbiAgY29uZmlndXJlKGF1ZGlvOiBWYXNjdWxhckF1ZGlvLCBvbkh1ZFVwZGF0ZTogKHNuYXBzaG90OiBIdWRTbmFwc2hvdCkgPT4gdm9pZCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8gPSBhdWRpbztcbiAgICB0aGlzLm9uSHVkVXBkYXRlID0gb25IdWRVcGRhdGU7XG4gIH1cblxuICBwcmVsb2FkKCk6IHZvaWQge1xuICAgIHRoaXMubG9hZC5pbWFnZSgndmFzY3VsYXJfYmcnLCAnYXNzZXRzL2JhY2tncm91bmRzL3Zhc2N1bGFyX2JnLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgncmJjJywgJ2Fzc2V0cy9zcHJpdGVzL3JiYy5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ3BsYXRlbGV0JywgJ2Fzc2V0cy9zcHJpdGVzL3BsYXRlbGV0LnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnd2JjJywgJ2Fzc2V0cy9zcHJpdGVzL3diYy5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ3JvZ3VlX2Nsb3QnLCAnYXNzZXRzL3Nwcml0ZXMvcm9ndWVfY2xvdC5wbmcnKTtcbiAgfVxuXG4gIGNyZWF0ZSgpOiB2b2lkIHtcbiAgICB0aGlzLmlzVG91Y2ggPSB3aW5kb3cubWF0Y2hNZWRpYT8uKCcocG9pbnRlcjogY29hcnNlKScpLm1hdGNoZXMgPz8gZmFsc2U7XG5cbiAgICAvLyBSZXNldCBkaXNwbGF5IG9iamVjdCBwb29scyBvbiBzY2VuZSBjcmVhdGUvcmVzdGFydFxuICAgIHRoaXMucmJjU3ByaXRlcy5jbGVhcigpO1xuICAgIHRoaXMucGxhdGVsZXRTcHJpdGVzLmNsZWFyKCk7XG4gICAgdGhpcy5jbG90U3ByaXRlcy5jbGVhcigpO1xuICAgIHRoaXMud2JjU3ByaXRlcy5jbGVhcigpO1xuICAgIHRoaXMuYnJlYWNoTGFiZWxzLmNsZWFyKCk7XG4gICAgdGhpcy5jYWxsb3V0UG9vbCA9IFtdO1xuICAgIHRoaXMuZHJhZ1N0YXJ0UGxhdGVsZXRJZCA9IG51bGw7XG4gICAgdGhpcy5wb2ludGVyRG93biA9IGZhbHNlO1xuXG4gICAgLy8gQmFja2dyb3VuZCBzZWFtbGVzcyBzY3JvbGxpbmcgdGlsZVxuICAgIHRoaXMuYmdUaWxlID0gdGhpcy5hZGQudGlsZVNwcml0ZShXT1JMRF9XICogMC41LCBXT1JMRF9IICogMC41LCBXT1JMRF9XICsgNDAwLCBXT1JMRF9IICsgMzAwLCAndmFzY3VsYXJfYmcnKTtcbiAgICB0aGlzLmJnVGlsZS5zZXREZXB0aCgwKTtcbiAgICB0aGlzLmJnVGlsZS5zZXRUaW50KDB4Yzg3ODc4KTtcblxuICAgIC8vIExheWVyZWQgZ3JhcGhpY3NcbiAgICB0aGlzLnZlc3NlbEdmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoMik7XG4gICAgdGhpcy5tZXNoR2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCgxMik7XG4gICAgdGhpcy5meEdmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoMjQpO1xuXG4gICAgLy8gUHJlLWFsbG9jYXRlIGNhbGxvdXQgdGV4dCBwb29sXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCAxNDsgaSsrKSB7XG4gICAgICBjb25zdCB0eHQgPSB0aGlzLmFkZFxuICAgICAgICAudGV4dCgwLCAwLCAnJywge1xuICAgICAgICAgIGZvbnRGYW1pbHk6ICdDaGFrcmFQZXRjaCwgc2Fucy1zZXJpZicsXG4gICAgICAgICAgZm9udFNpemU6ICcxOHB4JyxcbiAgICAgICAgICBjb2xvcjogJyNmZmU1OTgnLFxuICAgICAgICAgIHN0cm9rZTogJyMyNDA2MGMnLFxuICAgICAgICAgIHN0cm9rZVRoaWNrbmVzczogNCxcbiAgICAgICAgfSlcbiAgICAgICAgLnNldE9yaWdpbigwLjUpXG4gICAgICAgIC5zZXREZXB0aCgzMClcbiAgICAgICAgLnNldFZpc2libGUoZmFsc2UpO1xuICAgICAgdGhpcy5jYWxsb3V0UG9vbC5wdXNoKHR4dCk7XG4gICAgfVxuXG4gICAgLy8gTG9hZCBwZXJzaXN0ZW50IHJlY29yZHNcbiAgICBsb2FkUmVjb3JkcygpLnRoZW4oKHJlYykgPT4ge1xuICAgICAgdGhpcy5zaW0uc2V0UmVjb3JkcyhyZWMuaGlnaFNjb3JlLCByZWMuYmVzdFNoaWZ0KTtcbiAgICAgIHRoaXMuZW1pdEh1ZCgpO1xuICAgIH0pO1xuXG4gICAgLy8gUHJldmVudCBicm93c2VyIGNvbnRleHQgbWVudSBzbyByaWdodC1jbGljayB3b3JrcyBjbGVhbmx5IGZvciBQbGFzbWluXG4gICAgdGhpcy5pbnB1dC5tb3VzZT8uZGlzYWJsZUNvbnRleHRNZW51KCk7XG5cbiAgICAvLyBQb2ludGVyIGlucHV0XG4gICAgdGhpcy5pbnB1dC5vbigncG9pbnRlcmRvd24nLCAocG9pbnRlcjogUGhhc2VyLklucHV0LlBvaW50ZXIpID0+IHtcbiAgICAgIGlmIChwb2ludGVyLndhc1RvdWNoKSB0aGlzLmlzVG91Y2ggPSB0cnVlO1xuICAgICAgdGhpcy5hdWRpbz8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIHRoaXMudXBkYXRlUG9pbnRlcldvcmxkKHBvaW50ZXIpO1xuICAgICAgdGhpcy5wb2ludGVyRG93biA9IHRydWU7XG5cbiAgICAgIGlmICh0aGlzLnNpbS5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLnNpbS5wYXVzZWQpIHJldHVybjtcblxuICAgICAgY29uc3QgYWltID0gdGhpcy5nZXRBaW1Qb2ludCgpO1xuXG4gICAgICAvLyBSaWdodC1jbGljayB0cmlnZ2VycyBxdWljayBQbGFzbWluIGFueXdoZXJlIVxuICAgICAgaWYgKHBvaW50ZXIucmlnaHRCdXR0b25Eb3duKCkgfHwgdGhpcy5zaW0udG9vbCA9PT0gJ3BsYXNtaW4nKSB7XG4gICAgICAgIHRoaXMuc2ltLnRyeUFwcGx5UGxhc21pbkF0KGFpbS54LCBhaW0ueSk7XG4gICAgICAgIHRoaXMuZW1pdEh1ZCgpO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG5cbiAgICAgIC8vIFByaW9yaXR5IDE6IENsaWNrL3RhcCByb2d1ZSBjbG90cyBvciBXQkNzIHRvIGNsZWFyL3Nob28gdGhlbVxuICAgICAgaWYgKHRoaXMuc2ltLnRyeUludGVyYWN0SGF6YXJkQXQoYWltLngsIGFpbS55LCBmYWxzZSkpIHtcbiAgICAgICAgdGhpcy5lbWl0SHVkKCk7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cblxuICAgICAgLy8gUHJpb3JpdHkgMjogU3RhcnQgZHJhZ2dpbmcgZnJvbSBhbiBleGlzdGluZyBwbGF0ZWxldFxuICAgICAgY29uc3QgZXhpc3RpbmcgPSB0aGlzLnNpbS5maW5kUGxhdGVsZXRBdChhaW0ueCwgYWltLnksIDIwKTtcbiAgICAgIGlmIChleGlzdGluZykge1xuICAgICAgICB0aGlzLmRyYWdTdGFydFBsYXRlbGV0SWQgPSBleGlzdGluZy5pZDtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuXG4gICAgICAvLyBQcmlvcml0eSAzOiBBbmNob3IgYSBuZXcgcGxhdGVsZXQgb24gYSBicmVhY2ggcmltIGFuZCBpbW1lZGlhdGVseSBhbGxvdyBkcmFnZ2luZyBmcm9tIGl0IVxuICAgICAgY29uc3QgcGxhY2VkID0gdGhpcy5zaW0udHJ5UGxhY2VQbGF0ZWxldChhaW0ueCwgYWltLnkpO1xuICAgICAgaWYgKHBsYWNlZCkge1xuICAgICAgICB0aGlzLmRyYWdTdGFydFBsYXRlbGV0SWQgPSBwbGFjZWQuaWQ7XG4gICAgICAgIHRoaXMuZW1pdEh1ZCgpO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgdGhpcy5pbnB1dC5vbigncG9pbnRlcm1vdmUnLCAocG9pbnRlcjogUGhhc2VyLklucHV0LlBvaW50ZXIpID0+IHtcbiAgICAgIHRoaXMudXBkYXRlUG9pbnRlcldvcmxkKHBvaW50ZXIpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5pbnB1dC5vbigncG9pbnRlcnVwJywgKHBvaW50ZXI6IFBoYXNlci5JbnB1dC5Qb2ludGVyKSA9PiB7XG4gICAgICB0aGlzLnVwZGF0ZVBvaW50ZXJXb3JsZChwb2ludGVyKTtcbiAgICAgIHRoaXMucG9pbnRlckRvd24gPSBmYWxzZTtcblxuICAgICAgaWYgKHRoaXMuc2ltLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMuc2ltLnBhdXNlZCkge1xuICAgICAgICB0aGlzLmRyYWdTdGFydFBsYXRlbGV0SWQgPSBudWxsO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG5cbiAgICAgIGlmICh0aGlzLmRyYWdTdGFydFBsYXRlbGV0SWQgIT09IG51bGwpIHtcbiAgICAgICAgY29uc3Qgc3RhcnRJZCA9IHRoaXMuZHJhZ1N0YXJ0UGxhdGVsZXRJZDtcbiAgICAgICAgdGhpcy5kcmFnU3RhcnRQbGF0ZWxldElkID0gbnVsbDtcbiAgICAgICAgY29uc3QgYWltID0gdGhpcy5nZXRBaW1Qb2ludCgpO1xuICAgICAgICBjb25zdCBzdGFydFAgPSB0aGlzLnNpbS5wbGF0ZWxldHMuZmluZCgocCkgPT4gcC5pZCA9PT0gc3RhcnRJZCk7XG4gICAgICAgIGlmICghc3RhcnRQKSByZXR1cm47XG5cbiAgICAgICAgLy8gSWYgZHJhZ2dlZCBmYXIgZW5vdWdoIGZyb20gc3RhcnQgcGxhdGVsZXQsIHdlYXZlIHRvIHRhcmdldCBwbGF0ZWxldCAob3IgYXV0by1wbGFjZSB0YXJnZXQgcGxhdGVsZXQgb24gcmltISlcbiAgICAgICAgaWYgKE1hdGguaHlwb3QoYWltLnggLSBzdGFydFAueCwgYWltLnkgLSBzdGFydFAueSkgPj0gMjYpIHtcbiAgICAgICAgICBsZXQgdGFyZ2V0UCA9IHRoaXMuc2ltLmZpbmRQbGF0ZWxldEF0KGFpbS54LCBhaW0ueSwgMjYpO1xuICAgICAgICAgIGlmICghdGFyZ2V0UCkge1xuICAgICAgICAgICAgdGFyZ2V0UCA9IHRoaXMuc2ltLnRyeVBsYWNlUGxhdGVsZXQoYWltLngsIGFpbS55KTtcbiAgICAgICAgICB9XG4gICAgICAgICAgaWYgKHRhcmdldFAgJiYgdGFyZ2V0UC5pZCAhPT0gc3RhcnRJZCkge1xuICAgICAgICAgICAgdGhpcy5zaW0udHJ5V2VhdmVTdHJhbmQoc3RhcnRJZCwgdGFyZ2V0UC5pZCk7XG4gICAgICAgICAgICB0aGlzLmVtaXRIdWQoKTtcbiAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9KTtcblxuICAgIC8vIEtleWJvYXJkIGNvbnRyb2xzXG4gICAgdGhpcy5pbnB1dC5rZXlib2FyZD8ub24oJ2tleWRvd24nLCAoZXY6IEtleWJvYXJkRXZlbnQpID0+IHtcbiAgICAgIGlmIChldi5rZXkgPT09ICcxJykgdGhpcy5zZXRUb29sKCd3ZWF2ZScpO1xuICAgICAgZWxzZSBpZiAoZXYua2V5ID09PSAnMicgfHwgZXYua2V5ID09PSAnZScgfHwgZXYua2V5ID09PSAnRScgfHwgZXYua2V5ID09PSAnICcpIHtcbiAgICAgICAgaWYgKHRoaXMuc2ltLnNjcmVlbiA9PT0gJ3BsYXlpbmcnICYmICF0aGlzLnNpbS5wYXVzZWQpIHtcbiAgICAgICAgICB0aGlzLnNldFRvb2wodGhpcy5zaW0udG9vbCA9PT0gJ3BsYXNtaW4nICYmIGV2LmtleSA9PT0gJyAnID8gJ3dlYXZlJyA6ICdwbGFzbWluJyk7XG4gICAgICAgIH1cbiAgICAgIH0gZWxzZSBpZiAoZXYua2V5ID09PSAnbScgfHwgZXYua2V5ID09PSAnTScpIHtcbiAgICAgICAgdGhpcy50b2dnbGVNdXRlKCk7XG4gICAgICB9IGVsc2UgaWYgKGV2LmtleSA9PT0gJ2gnIHx8IGV2LmtleSA9PT0gJ0gnIHx8IGV2LmtleSA9PT0gJ0VzY2FwZScpIHtcbiAgICAgICAgaWYgKHRoaXMuc2ltLnNjcmVlbiA9PT0gJ3BsYXlpbmcnKSB7XG4gICAgICAgICAgdGhpcy5zZXRQYXVzZWQoIXRoaXMuc2ltLnBhdXNlZCk7XG4gICAgICAgIH1cbiAgICAgIH0gZWxzZSBpZiAoKGV2LmtleSA9PT0gJ3InIHx8IGV2LmtleSA9PT0gJ1InKSAmJiB0aGlzLnNpbS5zY3JlZW4gPT09ICdnYW1lb3ZlcicpIHtcbiAgICAgICAgdGhpcy5zdGFydE5ld0dhbWUoKTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIC8vIFJlc3BvbnNpdmUgY2FtZXJhIGZyYW1pbmdcbiAgICB0aGlzLm9uUmVzaXplQm91bmQgPSAoKSA9PiB0aGlzLmFwcGx5Q2FtZXJhTGF5b3V0KCk7XG4gICAgdGhpcy5zY2FsZS5vbigncmVzaXplJywgdGhpcy5vblJlc2l6ZUJvdW5kKTtcbiAgICB0aGlzLmFwcGx5Q2FtZXJhTGF5b3V0KCk7XG5cbiAgICB0aGlzLmV2ZW50cy5vbmNlKCdzaHV0ZG93bicsICgpID0+IHtcbiAgICAgIGlmICh0aGlzLm9uUmVzaXplQm91bmQpIHtcbiAgICAgICAgdGhpcy5zY2FsZS5vZmYoJ3Jlc2l6ZScsIHRoaXMub25SZXNpemVCb3VuZCk7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICB0aGlzLmVtaXRIdWQoKTtcbiAgfVxuXG4gIHByaXZhdGUgYXBwbHlDYW1lcmFMYXlvdXQoKTogdm9pZCB7XG4gICAgY29uc3QgY2FtID0gdGhpcy5jYW1lcmFzLm1haW47XG4gICAgaWYgKCFjYW0pIHJldHVybjtcbiAgICBjb25zdCB2dyA9IE1hdGgubWF4KDEsIHRoaXMuc2NhbGUud2lkdGgpO1xuICAgIGNvbnN0IHZoID0gTWF0aC5tYXgoMSwgdGhpcy5zY2FsZS5oZWlnaHQpO1xuICAgIGNvbnN0IHpvb20gPSBNYXRoLm1pbih2dyAvIFdPUkxEX1csIHZoIC8gV09STERfSCk7XG4gICAgY2FtLnNldFpvb20oem9vbSk7XG4gICAgY2FtLmNlbnRlck9uKFdPUkxEX1cgKiAwLjUsIFdPUkxEX0ggKiAwLjUpO1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVQb2ludGVyV29ybGQocG9pbnRlcjogUGhhc2VyLklucHV0LlBvaW50ZXIpOiB2b2lkIHtcbiAgICBjb25zdCBjYW0gPSB0aGlzLmNhbWVyYXMubWFpbjtcbiAgICBpZiAoIWNhbSkgcmV0dXJuO1xuICAgIGNvbnN0IHB0ID0gY2FtLmdldFdvcmxkUG9pbnQocG9pbnRlci54LCBwb2ludGVyLnkpO1xuICAgIHRoaXMucG9pbnRlcldvcmxkLnggPSBwdC54O1xuICAgIHRoaXMucG9pbnRlcldvcmxkLnkgPSBwdC55O1xuICAgIHRoaXMuc2ltLmN1cnNvcldvcmxkLnggPSBwdC54O1xuICAgIHRoaXMuc2ltLmN1cnNvcldvcmxkLnkgPSBwdC55O1xuICB9XG5cbiAgcHJpdmF0ZSBnZXRBaW1Qb2ludCgpOiB7IHg6IG51bWJlcjsgeTogbnVtYmVyIH0ge1xuICAgIGNvbnN0IG9mZiA9IHRoaXMuc2ltLmdldEFkcmVuYWxpbmVPZmZzZXQoKTtcbiAgICByZXR1cm4ge1xuICAgICAgeDogdGhpcy5wb2ludGVyV29ybGQueCArIG9mZi5keCxcbiAgICAgIHk6IHRoaXMucG9pbnRlcldvcmxkLnkgKyBvZmYuZHksXG4gICAgfTtcbiAgfVxuXG4gIHN0YXJ0TmV3R2FtZSgpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvPy51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgIHRoaXMuZHJhZ1N0YXJ0UGxhdGVsZXRJZCA9IG51bGw7XG4gICAgdGhpcy5zaW0uc3RhcnROZXdSdW4oKTtcbiAgICB0aGlzLmVtaXRIdWQoKTtcbiAgfVxuXG4gIHNldFRvb2wodG9vbDogVG9vbE1vZGUpOiB2b2lkIHtcbiAgICB0aGlzLnNpbS50b29sID0gdG9vbDtcbiAgICB0aGlzLmRyYWdTdGFydFBsYXRlbGV0SWQgPSBudWxsO1xuICAgIHRoaXMuZW1pdEh1ZCgpO1xuICB9XG5cbiAgc2V0UGF1c2VkKHBhdXNlZDogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMuc2ltLnBhdXNlZCA9IHBhdXNlZDtcbiAgICB0aGlzLmVtaXRIdWQoKTtcbiAgfVxuXG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbiB7XG4gICAgY29uc3QgbXV0ZWQgPSB0aGlzLmF1ZGlvPy50b2dnbGVNdXRlKCkgPz8gZmFsc2U7XG4gICAgdGhpcy5lbWl0SHVkKCk7XG4gICAgcmV0dXJuIG11dGVkO1xuICB9XG5cbiAgc3RlcERldGVybWluaXN0aWMoc2Vjb25kczogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3Qgc3RlcFNpemUgPSAxIC8gNjA7XG4gICAgbGV0IHJlbWFpbmluZyA9IE1hdGgubWF4KDAsIHNlY29uZHMpO1xuICAgIHdoaWxlIChyZW1haW5pbmcgPiAwKSB7XG4gICAgICBjb25zdCBkdCA9IE1hdGgubWluKHN0ZXBTaXplLCByZW1haW5pbmcpO1xuICAgICAgdGhpcy5zaW0uc3RlcChkdCk7XG4gICAgICB0aGlzLnByb2Nlc3NTaW1FdmVudHMoKTtcbiAgICAgIHJlbWFpbmluZyAtPSBkdDtcbiAgICB9XG4gICAgdGhpcy5zeW5jVmlzdWFscygpO1xuICAgIHRoaXMuZW1pdEh1ZCgpO1xuICB9XG5cbiAgdXBkYXRlKF90aW1lOiBudW1iZXIsIGRlbHRhOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBkdCA9IE1hdGgubWluKDAuMDUsIGRlbHRhIC8gMTAwMCk7XG4gICAgdGhpcy5zaW0uc3RlcChkdCk7XG4gICAgdGhpcy5wcm9jZXNzU2ltRXZlbnRzKCk7XG5cbiAgICBpZiAodGhpcy5jYW1lcmFTaGFrZSA+IDApIHtcbiAgICAgIHRoaXMuY2FtZXJhU2hha2UgPSBNYXRoLm1heCgwLCB0aGlzLmNhbWVyYVNoYWtlIC0gZHQgKiAzLjIpO1xuICAgICAgY29uc3QgY2FtID0gdGhpcy5jYW1lcmFzLm1haW47XG4gICAgICBjb25zdCBzaGFrZUFtdCA9IHRoaXMuY2FtZXJhU2hha2UgKiA3O1xuICAgICAgY2FtLmNlbnRlck9uKFxuICAgICAgICBXT1JMRF9XICogMC41ICsgKE1hdGgucmFuZG9tKCkgLSAwLjUpICogc2hha2VBbXQsXG4gICAgICAgIFdPUkxEX0ggKiAwLjUgKyAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiBzaGFrZUFtdFxuICAgICAgKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5jYW1lcmFzLm1haW4/LmNlbnRlck9uKFdPUkxEX1cgKiAwLjUsIFdPUkxEX0ggKiAwLjUpO1xuICAgIH1cblxuICAgIHRoaXMuc3luY1Zpc3VhbHMoKTtcblxuICAgIHRoaXMuaHVkRW1pdEFjY3VtICs9IGR0O1xuICAgIGlmICh0aGlzLmh1ZEVtaXRBY2N1bSA+PSAwLjA4KSB7XG4gICAgICB0aGlzLmh1ZEVtaXRBY2N1bSA9IDA7XG4gICAgICB0aGlzLmVtaXRIdWQoKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHByb2Nlc3NTaW1FdmVudHMoKTogdm9pZCB7XG4gICAgY29uc3QgZXZlbnRzID0gdGhpcy5zaW0uY29uc3VtZUV2ZW50cygpO1xuICAgIGlmIChldmVudHMubGVuZ3RoID09PSAwKSByZXR1cm47XG5cbiAgICBsZXQgc2hvdWxkU2F2ZSA9IGZhbHNlO1xuICAgIGZvciAoY29uc3QgZXYgb2YgZXZlbnRzKSB7XG4gICAgICBzd2l0Y2ggKGV2LnR5cGUpIHtcbiAgICAgICAgY2FzZSAncGxhdGVsZXQnOlxuICAgICAgICAgIHRoaXMuYXVkaW8/LnBsYXlTZngoJ3BsYXRlbGV0JywgMC43OCk7XG4gICAgICAgICAgYnJlYWs7XG4gICAgICAgIGNhc2UgJ3dlYXZlJzpcbiAgICAgICAgICB0aGlzLmF1ZGlvPy5wbGF5U2Z4KCd3ZWF2ZScsIDAuNzgpO1xuICAgICAgICAgIGJyZWFrO1xuICAgICAgICBjYXNlICd0cnVzcyc6XG4gICAgICAgICAgdGhpcy5hdWRpbz8ucGxheVNmeCgndHJ1c3MnLCAwLjg1KTtcbiAgICAgICAgICBicmVhaztcbiAgICAgICAgY2FzZSAnc25hcCc6XG4gICAgICAgICAgdGhpcy5hdWRpbz8ucGxheVNmeCgnc25hcCcsIDAuOSk7XG4gICAgICAgICAgdGhpcy5jYW1lcmFTaGFrZSA9IE1hdGgubWF4KHRoaXMuY2FtZXJhU2hha2UsIDAuNyk7XG4gICAgICAgICAgYnJlYWs7XG4gICAgICAgIGNhc2UgJ3BsYXNtaW4nOlxuICAgICAgICAgIHRoaXMuYXVkaW8/LnBsYXlTZngoJ3BsYXNtaW4nLCAwLjgyKTtcbiAgICAgICAgICBzaG91bGRTYXZlID0gdHJ1ZTtcbiAgICAgICAgICBicmVhaztcbiAgICAgICAgY2FzZSAnYm9udXMnOlxuICAgICAgICAgIHRoaXMuYXVkaW8/LnBsYXlTZngoJ2JvbnVzJywgMC43Mik7XG4gICAgICAgICAgYnJlYWs7XG4gICAgICAgIGNhc2UgJ3Nob28nOlxuICAgICAgICAgIHRoaXMuYXVkaW8/LnBsYXlTZngoJ3Nob28nLCAwLjgyKTtcbiAgICAgICAgICBicmVhaztcbiAgICAgICAgY2FzZSAnYWRyZW5hbGluZSc6XG4gICAgICAgICAgdGhpcy5hdWRpbz8ucGxheVNmeCgnYWRyZW5hbGluZScsIDAuODIpO1xuICAgICAgICAgIHRoaXMuY2FtZXJhU2hha2UgPSBNYXRoLm1heCh0aGlzLmNhbWVyYVNoYWtlLCAwLjU1KTtcbiAgICAgICAgICBicmVhaztcbiAgICAgICAgY2FzZSAncHVsc2Vfd2Fybic6XG4gICAgICAgICAgdGhpcy5hdWRpbz8ucGxheVNmeCgncHVsc2Vfd2FybicsIDAuODgpO1xuICAgICAgICAgIGJyZWFrO1xuICAgICAgICBjYXNlICdzaGlmdF9jbGVhcic6XG4gICAgICAgICAgdGhpcy5hdWRpbz8ucGxheVNmeCgnYm9udXMnLCAwLjkpO1xuICAgICAgICAgIHNob3VsZFNhdmUgPSB0cnVlO1xuICAgICAgICAgIGJyZWFrO1xuICAgICAgICBjYXNlICdnYW1lb3Zlcic6XG4gICAgICAgICAgdGhpcy5hdWRpbz8ucGxheVNmeCgnc25hcCcsIDAuOTUpO1xuICAgICAgICAgIHRoaXMuY2FtZXJhU2hha2UgPSAxO1xuICAgICAgICAgIHNob3VsZFNhdmUgPSB0cnVlO1xuICAgICAgICAgIHRoaXMuZW1pdEh1ZCgpO1xuICAgICAgICAgIGJyZWFrO1xuICAgICAgfVxuICAgIH1cblxuICAgIGlmIChzaG91bGRTYXZlKSB7XG4gICAgICBzYXZlUmVjb3Jkcyh7XG4gICAgICAgIGhpZ2hTY29yZTogdGhpcy5zaW0uaGlnaFNjb3JlLFxuICAgICAgICBiZXN0U2hpZnQ6IHRoaXMuc2ltLmJlc3RTaGlmdCxcbiAgICAgICAgdG90YWxIZWFsZWQ6IHRoaXMuc2ltLnRvdGFsQnJlYWNoZXNIZWFsZWQsXG4gICAgICB9KS5jYXRjaCgoKSA9PiB7fSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBlbWl0SHVkKCk6IHZvaWQge1xuICAgIHRoaXMub25IdWRVcGRhdGU/Lih0aGlzLnNpbS5nZXRIdWRTbmFwc2hvdCh0aGlzLmlzVG91Y2gpKTtcbiAgfVxuXG4gIHByaXZhdGUgc3luY1Zpc3VhbHMoKTogdm9pZCB7XG4gICAgLy8gU2Nyb2xsIHNlYW1sZXNzIHZhc2N1bGFyIGJhY2tncm91bmRcbiAgICB0aGlzLmJnVGlsZS50aWxlUG9zaXRpb25YID0gLXRoaXMuc2ltLnNjcm9sbE9mZnNldDtcblxuICAgIHRoaXMuZHJhd1Zlc3NlbEFuZEJyZWFjaGVzKCk7XG4gICAgdGhpcy5zeW5jU3ByaXRlcygpO1xuICAgIHRoaXMuZHJhd0ZpYnJpbk1lc2goKTtcbiAgICB0aGlzLmRyYXdQYXJ0aWNsZXNBbmRSZXRpY2xlKCk7XG4gICAgdGhpcy5zeW5jQ2FsbG91dHMoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd1Zlc3NlbEFuZEJyZWFjaGVzKCk6IHZvaWQge1xuICAgIGNvbnN0IGcgPSB0aGlzLnZlc3NlbEdmeDtcbiAgICBnLmNsZWFyKCk7XG5cbiAgICBjb25zdCBwdWxzZUV4cGFuZCA9IHRoaXMuc2ltLnB1bHNlSW50ZW5zaXR5ICogNS41O1xuICAgIGNvbnN0IHRvcFkgPSBUT1BfV0FMTF9ZIC0gcHVsc2VFeHBhbmQ7XG4gICAgY29uc3QgYm90WSA9IEJPVF9XQUxMX1kgKyBwdWxzZUV4cGFuZDtcblxuICAgIC8vIDEuIERhcmsgZXh0ZXJpb3IgdGlzc3VlIGFib3ZlIHRvcCB3YWxsIGFuZCBiZWxvdyBib3R0b20gd2FsbFxuICAgIGcuZmlsbFN0eWxlKDB4MWUwNTBiLCAwLjg0KTtcbiAgICBnLmZpbGxSZWN0KC0xMDAsIC0xMDAsIFdPUkxEX1cgKyAyMDAsIHRvcFkgKyAxMDApO1xuICAgIGcuZmlsbFJlY3QoLTEwMCwgYm90WSwgV09STERfVyArIDIwMCwgV09STERfSCAtIGJvdFkgKyAxNDApO1xuXG4gICAgLy8gMi4gU3VidGxlIGx1bWlub3VzIHBsYXNtYSBmbG93IHN0cmVha3MgaW5zaWRlIHRoZSBsdW1lblxuICAgIGcubGluZVN0eWxlKDIsIDB4ZjdiOTU1LCAwLjEpO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgOTsgaSsrKSB7XG4gICAgICBjb25zdCB5ID0gdG9wWSArIDM0ICsgKGkgLyA4KSAqIChib3RZIC0gdG9wWSAtIDY4KTtcbiAgICAgIGNvbnN0IG9mZnNldCA9ICgodGhpcy5zaW0uc2Nyb2xsT2Zmc2V0ICogKDEuMiArIChpICUgMykgKiAwLjM1KSArIGkgKiAxOTApICUgKFdPUkxEX1cgKyAyNDApKSAtIDEyMDtcbiAgICAgIGcuYmVnaW5QYXRoKCk7XG4gICAgICBnLm1vdmVUbyhvZmZzZXQsIHkpO1xuICAgICAgZy5saW5lVG8ob2Zmc2V0ICsgMTI1LCB5KTtcbiAgICAgIGcuc3Ryb2tlUGF0aCgpO1xuICAgIH1cblxuICAgIC8vIDMuIERvd25zdHJlYW0gbmFycm93aW5nIGluZGljYXRvciB6b25lICh3aGVyZSByb2d1ZSBjbG90cyBsb2RnZSEpXG4gICAgY29uc3QgcHJlc3N1cmVOb3JtID0gTWF0aC5tYXgoMCwgKHRoaXMuc2ltLnByZXNzdXJlIC0gNDIpIC8gNTgpO1xuICAgIGNvbnN0IGRhbmdlclB1bHNlID0gMC41ICsgMC41ICogTWF0aC5zaW4odGhpcy5zaW0udGltZSAqIDEwKTtcbiAgICAvLyBTb2Z0IG9yZ2FuaWMgdGFwZXIgYWxvbmcgdG9wIGFuZCBib3R0b20gcmlnaHQgZWRnZXNcbiAgICBnLmZpbGxTdHlsZSgweDRhMGIxNiwgMC40MiArIHByZXNzdXJlTm9ybSAqIDAuMjgpO1xuICAgIGcuYmVnaW5QYXRoKCk7XG4gICAgZy5tb3ZlVG8oQ09OU1RSSUNUSU9OX1ggLSA0MCwgdG9wWSk7XG4gICAgZy5saW5lVG8oV09STERfVyArIDQwLCB0b3BZKTtcbiAgICBnLmxpbmVUbyhXT1JMRF9XICsgNDAsIHRvcFkgKyA0Nik7XG4gICAgZy5jbG9zZVBhdGgoKTtcbiAgICBnLmZpbGxQYXRoKCk7XG5cbiAgICBnLmJlZ2luUGF0aCgpO1xuICAgIGcubW92ZVRvKENPTlNUUklDVElPTl9YIC0gNDAsIGJvdFkpO1xuICAgIGcubGluZVRvKFdPUkxEX1cgKyA0MCwgYm90WSk7XG4gICAgZy5saW5lVG8oV09STERfVyArIDQwLCBib3RZIC0gNDYpO1xuICAgIGcuY2xvc2VQYXRoKCk7XG4gICAgZy5maWxsUGF0aCgpO1xuXG4gICAgLy8gU3VidGxlIG5hcnJvd2luZyBmdW5uZWwgbGluZXMgYXQgZG93bnN0cmVhbSBlbmRcbiAgICBnLmxpbmVTdHlsZSgyLjUsIHByZXNzdXJlTm9ybSA+IDAuMjUgPyAweGZmNGQ1ZSA6IDB4ZTVhNDRkLCAwLjMyICsgcHJlc3N1cmVOb3JtICogMC41NSk7XG4gICAgZy5iZWdpblBhdGgoKTtcbiAgICBnLm1vdmVUbyhDT05TVFJJQ1RJT05fWCAtIDQwLCB0b3BZKTtcbiAgICBnLmxpbmVUbyhXT1JMRF9XICsgNDAsIHRvcFkgKyA0Nik7XG4gICAgZy5tb3ZlVG8oQ09OU1RSSUNUSU9OX1ggLSA0MCwgYm90WSk7XG4gICAgZy5saW5lVG8oV09STERfVyArIDQwLCBib3RZIC0gNDYpO1xuICAgIGcuc3Ryb2tlUGF0aCgpO1xuXG4gICAgLy8gNC4gTXVzY3VsYXIgY3JpbXNvbi1hbmQtZ29sZCBlbmRvdGhlbGlhbCB2ZXNzZWwgd2FsbHNcbiAgICBjb25zdCBkcmF3V2FsbCA9IChzaWRlOiAndG9wJyB8ICdib3R0b20nKSA9PiB7XG4gICAgICBjb25zdCB5ID0gc2lkZSA9PT0gJ3RvcCcgPyB0b3BZIDogYm90WTtcbiAgICAgIGNvbnN0IGRpciA9IHNpZGUgPT09ICd0b3AnID8gLTEgOiAxO1xuICAgICAgY29uc3Qgc2lkZUJyZWFjaGVzID0gdGhpcy5zaW0uYnJlYWNoZXNcbiAgICAgICAgLmZpbHRlcigoYikgPT4gYi5zaWRlID09PSBzaWRlKVxuICAgICAgICAuc29ydCgoYSwgYikgPT4gYS54IC0gYi54KTtcblxuICAgICAgLy8gQnVpbGQgY29udGludW91cyB3YWxsIHNlZ21lbnRzIGJyb2tlbiBieSBicmVhY2hlc1xuICAgICAgY29uc3Qgc2VnbWVudHM6IEFycmF5PFtudW1iZXIsIG51bWJlcl0+ID0gW107XG4gICAgICBsZXQgY3Vyc29yID0gLTgwO1xuICAgICAgZm9yIChjb25zdCBiIG9mIHNpZGVCcmVhY2hlcykge1xuICAgICAgICBjb25zdCBsZWZ0ID0gYi54IC0gYi53aWR0aCAqIDAuNTtcbiAgICAgICAgY29uc3QgcmlnaHQgPSBiLnggKyBiLndpZHRoICogMC41O1xuICAgICAgICBpZiAobGVmdCA+IGN1cnNvcikgc2VnbWVudHMucHVzaChbY3Vyc29yLCBsZWZ0XSk7XG4gICAgICAgIGN1cnNvciA9IE1hdGgubWF4KGN1cnNvciwgcmlnaHQpO1xuICAgICAgfVxuICAgICAgc2VnbWVudHMucHVzaChbY3Vyc29yLCBXT1JMRF9XICsgODBdKTtcblxuICAgICAgLy8gT3V0ZXIgY3JpbXNvbiBtdXNjbGUgbGF5ZXIgKyBpbm5lciBnb2xkZW4gZW5kb3RoZWxpYWwgbGluaW5nXG4gICAgICBmb3IgKGNvbnN0IFt4MCwgeDFdIG9mIHNlZ21lbnRzKSB7XG4gICAgICAgIGcuZmlsbFN0eWxlKDB4NmUxMzIyLCAwLjk2KTtcbiAgICAgICAgZy5maWxsUmVjdCh4MCwgc2lkZSA9PT0gJ3RvcCcgPyB5IC0gMjQgOiB5LCB4MSAtIHgwLCAyNCk7XG4gICAgICAgIGcuZmlsbFN0eWxlKDB4YTgyNTM0LCAwLjkyKTtcbiAgICAgICAgZy5maWxsUmVjdCh4MCwgc2lkZSA9PT0gJ3RvcCcgPyB5IC0gMTAgOiB5LCB4MSAtIHgwLCAxMCk7XG4gICAgICAgIGcubGluZVN0eWxlKDMsIDB4ZjJiODU3LCAwLjcyKTtcbiAgICAgICAgZy5iZWdpblBhdGgoKTtcbiAgICAgICAgZy5tb3ZlVG8oeDAsIHkpO1xuICAgICAgICBnLmxpbmVUbyh4MSwgeSk7XG4gICAgICAgIGcuc3Ryb2tlUGF0aCgpO1xuICAgICAgfVxuXG4gICAgICAvLyBEcmF3IGVhY2ggYnJlYWNoIHBvY2tldCwgamFnZ2VkIHRlYXIgZWRnZXMsIGFuY2hvciB6b25lIGhhbG8sIGFuZCByZWdlbmVyYXRpbmcgdGlzc3VlIVxuICAgICAgZm9yIChjb25zdCBiIG9mIHNpZGVCcmVhY2hlcykge1xuICAgICAgICBjb25zdCBsZWZ0ID0gYi54IC0gYi53aWR0aCAqIDAuNTtcbiAgICAgICAgY29uc3QgcmlnaHQgPSBiLnggKyBiLndpZHRoICogMC41O1xuICAgICAgICBjb25zdCBwb2NrZXRZID0geSArIGRpciAqIGIuZGVwdGg7XG5cbiAgICAgICAgLy8gVG9ybiB3b3VuZCBwb2NrZXQgYmFja2dyb3VuZFxuICAgICAgICBnLmZpbGxTdHlsZShiLnN0YXRlID09PSAnaGVhbGVkJyA/IDB4MTYzODNhIDogMHgzYjA2MGYsIDAuOTIpO1xuICAgICAgICBnLmJlZ2luUGF0aCgpO1xuICAgICAgICBnLm1vdmVUbyhsZWZ0LCB5KTtcbiAgICAgICAgZy5saW5lVG8obGVmdCArIDE4LCBwb2NrZXRZKTtcbiAgICAgICAgZy5saW5lVG8ocmlnaHQgLSAxOCwgcG9ja2V0WSk7XG4gICAgICAgIGcubGluZVRvKHJpZ2h0LCB5KTtcbiAgICAgICAgZy5jbG9zZVBhdGgoKTtcbiAgICAgICAgZy5maWxsUGF0aCgpO1xuXG4gICAgICAgIC8vIFJlZ2VuZXJhdGluZyBuZXcgZW5kb3RoZWxpYWwgc2tpbiBjZWxscyB1bmRlcm5lYXRoIVxuICAgICAgICBpZiAoYi5yZWdlblByb2dyZXNzID4gMCkge1xuICAgICAgICAgIGNvbnN0IHJlZ2VuSCA9IDI2ICogYi5yZWdlblByb2dyZXNzO1xuICAgICAgICAgIGcuZmlsbFN0eWxlKGIuc3RhdGUgPT09ICdoZWFsZWQnID8gMHg0ZWYyZDIgOiAweGY0OTc4ZSwgYi5zdGF0ZSA9PT0gJ2hlYWxlZCcgPyAwLjQ1IDogMC42NSk7XG4gICAgICAgICAgZy5maWxsUmVjdChsZWZ0ICsgNCwgc2lkZSA9PT0gJ3RvcCcgPyB5IC0gcmVnZW5IIDogeSwgYi53aWR0aCAtIDgsIHJlZ2VuSCk7XG5cbiAgICAgICAgICAvLyBHbG93aW5nIGVuZG90aGVsaWFsIGNlbGwgYmVhZHNcbiAgICAgICAgICBjb25zdCBjZWxsQ291bnQgPSBNYXRoLm1heCgzLCBNYXRoLmZsb29yKChiLndpZHRoIC8gMjYpICogYi5yZWdlblByb2dyZXNzKSk7XG4gICAgICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBjZWxsQ291bnQ7IGkrKykge1xuICAgICAgICAgICAgY29uc3QgY3ggPSBsZWZ0ICsgMTggKyAoaSAvIE1hdGgubWF4KDEsIGNlbGxDb3VudCAtIDEpKSAqIChiLndpZHRoIC0gMzYpO1xuICAgICAgICAgICAgY29uc3QgY3kgPSB5ICsgZGlyICogKDEwICsgKGkgJSAyKSAqIDUpO1xuICAgICAgICAgICAgZy5maWxsU3R5bGUoYi5zdGF0ZSA9PT0gJ2hlYWxlZCcgPyAweDdjZmNlNSA6IDB4ZmZjNmI4LCAwLjg1KTtcbiAgICAgICAgICAgIGcuZmlsbENpcmNsZShjeCwgY3ksIDYuNSk7XG4gICAgICAgICAgfVxuICAgICAgICB9XG5cbiAgICAgICAgLy8gQnJlYWNoIHJpbSBvdXRsaW5lIChnbG93cyBjcmltc29uIHdoZW4gbGVha2luZywgZ29sZCB3aGVuIHNlYWxlZCwgdGVhbCB3aGVuIGhlYWxlZCEpXG4gICAgICAgIGNvbnN0IHJpbUNvbG9yID1cbiAgICAgICAgICBiLnN0YXRlID09PSAnaGVhbGVkJyA/IDB4NGVmMmQyIDogYi5zdGF0ZSA9PT0gJ3NlYWxlZCcgPyAweGY3Yzk1YyA6IDB4ZmY0ZDVlO1xuICAgICAgICBnLmxpbmVTdHlsZSgzLjUsIHJpbUNvbG9yLCAwLjg1ICsgMC4xNSAqIE1hdGguc2luKHRoaXMuc2ltLnRpbWUgKiA3KSk7XG4gICAgICAgIGcuYmVnaW5QYXRoKCk7XG4gICAgICAgIGcubW92ZVRvKGxlZnQgLSAxMiwgeSk7XG4gICAgICAgIGcubGluZVRvKGxlZnQsIHkpO1xuICAgICAgICBnLmxpbmVUbyhsZWZ0ICsgMTgsIHBvY2tldFkpO1xuICAgICAgICBnLmxpbmVUbyhyaWdodCAtIDE4LCBwb2NrZXRZKTtcbiAgICAgICAgZy5saW5lVG8ocmlnaHQsIHkpO1xuICAgICAgICBnLmxpbmVUbyhyaWdodCArIDEyLCB5KTtcbiAgICAgICAgZy5zdHJva2VQYXRoKCk7XG5cbiAgICAgICAgLy8gU3VidGxlIGFuY2hvciBndWlkZSBkb3RzIG9uIGJyZWFjaCBsaXBzIHdoZW4gb3BlbiBhbmQgZmV3IHBsYXRlbGV0cyBleGlzdFxuICAgICAgICBpZiAoYi5zdGF0ZSA9PT0gJ29wZW4nKSB7XG4gICAgICAgICAgZy5saW5lU3R5bGUoMS41LCAweGY3Yzk1YywgMC4zNSArIDAuMiAqIE1hdGguc2luKHRoaXMuc2ltLnRpbWUgKiA1KSk7XG4gICAgICAgICAgZy5zdHJva2VSb3VuZGVkUmVjdChsZWZ0IC0gMzQsIHNpZGUgPT09ICd0b3AnID8gcG9ja2V0WSAtIDggOiB5IC0gMjgsIGIud2lkdGggKyA2OCwgYi5kZXB0aCArIDM2LCAxNCk7XG4gICAgICAgIH1cblxuICAgICAgICAvLyBQcm9ncmVzcyBiYXIgbmVzdGxlZCBjbGVhbmx5IGluc2lkZSB0aGUgb3V0ZXIgcG9ja2V0XG4gICAgICAgIGNvbnN0IGJhclcgPSBNYXRoLm1pbigxMzYsIGIud2lkdGggKiAwLjc2KTtcbiAgICAgICAgY29uc3QgYmFyWCA9IGIueCAtIGJhclcgKiAwLjU7XG4gICAgICAgIGNvbnN0IGJhclkgPSBzaWRlID09PSAndG9wJyA/IHBvY2tldFkgKyA4IDogcG9ja2V0WSAtIDE4O1xuICAgICAgICBjb25zdCBwY3QgPSBiLnN0YXRlID09PSAnb3BlbicgPyBiLnNlYWxDb3ZlcmFnZSA6IGIucmVnZW5Qcm9ncmVzcztcbiAgICAgICAgY29uc3QgYmFyQ29sb3IgPVxuICAgICAgICAgIGIuc3RhdGUgPT09ICdoZWFsZWQnID8gMHg0ZWYyZDIgOiBiLnN0YXRlID09PSAnc2VhbGVkJyA/IDB4ZjdjOTVjIDogMHhmZjVlNmM7XG5cbiAgICAgICAgZy5maWxsU3R5bGUoMHgxNjA0MDgsIDAuOSk7XG4gICAgICAgIGcuZmlsbFJvdW5kZWRSZWN0KGJhclgsIGJhclksIGJhclcsIDEwLCA1KTtcbiAgICAgICAgZy5maWxsU3R5bGUoYmFyQ29sb3IsIDAuOTUpO1xuICAgICAgICBnLmZpbGxSb3VuZGVkUmVjdChiYXJYICsgMSwgYmFyWSArIDEsIE1hdGgubWF4KDAsIChiYXJXIC0gMikgKiBwY3QpLCA4LCA0KTtcbiAgICAgIH1cbiAgICB9O1xuXG4gICAgZHJhd1dhbGwoJ3RvcCcpO1xuICAgIGRyYXdXYWxsKCdib3R0b20nKTtcblxuICAgIC8vIDUuIFB1bHNpbmcgY3JpbXNvbiBkYW5nZXIgZ2xvdyBhbG9uZyB2ZXNzZWwgd2FsbHMgd2hlbiBwcmVzc3VyZSBzcGlrZXMhXG4gICAgaWYgKHByZXNzdXJlTm9ybSA+IDAuMDggfHwgdGhpcy5zaW0ubGVha0ZsYXNoID4gMC4wNSkge1xuICAgICAgY29uc3QgZ2xvd0FscGhhID0gTWF0aC5taW4oMC42OCwgcHJlc3N1cmVOb3JtICogKDAuMjggKyAwLjM0ICogZGFuZ2VyUHVsc2UpICsgdGhpcy5zaW0ubGVha0ZsYXNoICogMC4yNSk7XG4gICAgICBnLmZpbGxTdHlsZSgweGZmMWUzOCwgZ2xvd0FscGhhKTtcbiAgICAgIGcuZmlsbFJlY3QoMCwgdG9wWSAtIDEyLCBXT1JMRF9XLCAyNCk7XG4gICAgICBnLmZpbGxSZWN0KDAsIGJvdFkgLSAxMiwgV09STERfVywgMjQpO1xuICAgIH1cblxuICAgIC8vIFVwZGF0ZSBicmVhY2ggc3RhdHVzIHRleHQgbGFiZWxzIChuZWF0bHkgY2VudGVyZWQgaW5zaWRlIHBvY2tldCwgY2xlYXIgb2YgSFVEL2Jhbm5lcilcbiAgICBjb25zdCBhY3RpdmVCcmVhY2hJZHMgPSBuZXcgU2V0PG51bWJlcj4oKTtcbiAgICBmb3IgKGNvbnN0IGIgb2YgdGhpcy5zaW0uYnJlYWNoZXMpIHtcbiAgICAgIGFjdGl2ZUJyZWFjaElkcy5hZGQoYi5pZCk7XG4gICAgICBsZXQgbGJsID0gdGhpcy5icmVhY2hMYWJlbHMuZ2V0KGIuaWQpO1xuICAgICAgaWYgKCFsYmwpIHtcbiAgICAgICAgbGJsID0gdGhpcy5hZGRcbiAgICAgICAgICAudGV4dCgwLCAwLCAnJywge1xuICAgICAgICAgICAgZm9udEZhbWlseTogJ0NoYWtyYVBldGNoLCBzYW5zLXNlcmlmJyxcbiAgICAgICAgICAgIGZvbnRTaXplOiAnMTNweCcsXG4gICAgICAgICAgICBjb2xvcjogJyNmZmY1ZTQnLFxuICAgICAgICAgICAgc3Ryb2tlOiAnIzFkMDQwOScsXG4gICAgICAgICAgICBzdHJva2VUaGlja25lc3M6IDQsXG4gICAgICAgICAgfSlcbiAgICAgICAgICAuc2V0T3JpZ2luKDAuNSlcbiAgICAgICAgICAuc2V0RGVwdGgoMjIpO1xuICAgICAgICB0aGlzLmJyZWFjaExhYmVscy5zZXQoYi5pZCwgbGJsKTtcbiAgICAgIH1cbiAgICAgIGNvbnN0IHdhbGxZID0gYi5zaWRlID09PSAndG9wJyA/IHRvcFkgOiBib3RZO1xuICAgICAgY29uc3QgcG9ja2V0WSA9IHdhbGxZICsgKGIuc2lkZSA9PT0gJ3RvcCcgPyAtYi5kZXB0aCA6IGIuZGVwdGgpO1xuICAgICAgbGJsLnNldFBvc2l0aW9uKGIueCwgYi5zaWRlID09PSAndG9wJyA/IHBvY2tldFkgKyAyOSA6IHBvY2tldFkgLSAyOSk7XG4gICAgICBpZiAoYi5zdGF0ZSA9PT0gJ2hlYWxlZCcpIHtcbiAgICAgICAgbGJsLnNldFRleHQoJ0hFQUxFRCBcdTIwMjIgQVBQTFkgUExBU01JTiEnKTtcbiAgICAgICAgbGJsLnNldENvbG9yKCcjN2NmY2U1Jyk7XG4gICAgICB9IGVsc2UgaWYgKGIuc3RhdGUgPT09ICdzZWFsZWQnKSB7XG4gICAgICAgIGxibC5zZXRUZXh0KGBSRUdFTkVSQVRJTkcgJHtNYXRoLnJvdW5kKGIucmVnZW5Qcm9ncmVzcyAqIDEwMCl9JWApO1xuICAgICAgICBsYmwuc2V0Q29sb3IoJyNmZmU1OTgnKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGxibC5zZXRUZXh0KGBTRUFMICR7TWF0aC5yb3VuZChiLnNlYWxDb3ZlcmFnZSAqIDEwMCl9JWApO1xuICAgICAgICBsYmwuc2V0Q29sb3IoJyNmZjlhYTInKTtcbiAgICAgIH1cbiAgICB9XG4gICAgZm9yIChjb25zdCBbaWQsIGxibF0gb2YgdGhpcy5icmVhY2hMYWJlbHMuZW50cmllcygpKSB7XG4gICAgICBpZiAoIWFjdGl2ZUJyZWFjaElkcy5oYXMoaWQpKSB7XG4gICAgICAgIGxibC5kZXN0cm95KCk7XG4gICAgICAgIHRoaXMuYnJlYWNoTGFiZWxzLmRlbGV0ZShpZCk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBkcmF3RmlicmluTWVzaCgpOiB2b2lkIHtcbiAgICBjb25zdCBnID0gdGhpcy5tZXNoR2Z4O1xuICAgIGcuY2xlYXIoKTtcblxuICAgIC8vIDEuIFRyaWFuZ3VsYXRlZCBUcnVzcyBsdW1pbm91cyBmaWxsc1xuICAgIGZvciAoY29uc3QgdHJpIG9mIHRoaXMuc2ltLnRyaWFuZ2xlcykge1xuICAgICAgZy5maWxsU3R5bGUodHJpLmhlYWxlZCA/IDB4NGVmMmQyIDogMHhmN2M5NWMsIHRyaS5oZWFsZWQgPyAwLjIyIDogMC4xOCk7XG4gICAgICBnLmJlZ2luUGF0aCgpO1xuICAgICAgZy5tb3ZlVG8odHJpLmF4LCB0cmkuYXkpO1xuICAgICAgZy5saW5lVG8odHJpLmJ4LCB0cmkuYnkpO1xuICAgICAgZy5saW5lVG8odHJpLmN4LCB0cmkuY3kpO1xuICAgICAgZy5jbG9zZVBhdGgoKTtcbiAgICAgIGcuZmlsbFBhdGgoKTtcbiAgICB9XG5cbiAgICAvLyAyLiBFbGFzdGljIGdsb3dpbmcgRmlicmluIHByb3RlaW4gc3RyYW5kc1xuICAgIGNvbnN0IHBsYXRlbGV0TWFwID0gbmV3IE1hcCh0aGlzLnNpbS5wbGF0ZWxldHMubWFwKChwKSA9PiBbcC5pZCwgcF0pKTtcbiAgICBmb3IgKGNvbnN0IHMgb2YgdGhpcy5zaW0uc3RyYW5kcykge1xuICAgICAgY29uc3QgYSA9IHBsYXRlbGV0TWFwLmdldChzLmFJZCk7XG4gICAgICBjb25zdCBiID0gcGxhdGVsZXRNYXAuZ2V0KHMuYklkKTtcbiAgICAgIGlmICghYSB8fCAhYikgY29udGludWU7XG5cbiAgICAgIGNvbnN0IGJyZWFjaCA9IHRoaXMuc2ltLmJyZWFjaGVzLmZpbmQoKGJyKSA9PiBici5pZCA9PT0gcy5icmVhY2hJZCk7XG4gICAgICBjb25zdCBpc0hlYWxlZCA9IGJyZWFjaD8uc3RhdGUgPT09ICdoZWFsZWQnO1xuXG4gICAgICAvLyBFbGFzdGljIG1pZHBvaW50IGRlZmxlY3Rpb24gZnJvbSBibG9vZCBmbG93ICsgdmlicmF0aW9uXG4gICAgICBjb25zdCBkeCA9IGIueCAtIGEueDtcbiAgICAgIGNvbnN0IGR5ID0gYi55IC0gYS55O1xuICAgICAgY29uc3QgbGVuID0gTWF0aC5tYXgoMSwgTWF0aC5oeXBvdChkeCwgZHkpKTtcbiAgICAgIGNvbnN0IG54ID0gLWR5IC8gbGVuO1xuICAgICAgY29uc3QgbnkgPSBkeCAvIGxlbjtcbiAgICAgIGNvbnN0IHdvYmJsZSA9XG4gICAgICAgIE1hdGguc2luKHRoaXMuc2ltLnRpbWUgKiAyOCArIHMuaWQgKiAyLjEpICogKDIuNSArIHMudmlicmF0aW9uICogNy41ICsgdGhpcy5zaW0ucHVsc2VJbnRlbnNpdHkgKiAzLjUpO1xuICAgICAgY29uc3QgbWlkWCA9IChhLnggKyBiLngpICogMC41ICsgbnggKiB3b2JibGU7XG4gICAgICBjb25zdCBtaWRZID0gKGEueSArIGIueSkgKiAwLjUgKyBueSAqIHdvYmJsZTtcblxuICAgICAgbGV0IGNvcmVDb2xvciA9IDB4ZmZlOWEzO1xuICAgICAgbGV0IGdsb3dDb2xvciA9IDB4ZjViODQxO1xuICAgICAgaWYgKGlzSGVhbGVkKSB7XG4gICAgICAgIGNvcmVDb2xvciA9IDB4YThmZmYwO1xuICAgICAgICBnbG93Q29sb3IgPSAweDRlZjJkMjtcbiAgICAgIH0gZWxzZSBpZiAocy53YmNOaWJibGVkID4gMC4xKSB7XG4gICAgICAgIGNvcmVDb2xvciA9IDB4ZDhmOGZmO1xuICAgICAgICBnbG93Q29sb3IgPSAweDdiZGZmMjtcbiAgICAgIH0gZWxzZSBpZiAocy5oZWFsdGggPCAzNSkge1xuICAgICAgICBjb3JlQ29sb3IgPSAweGZmOGE4MDtcbiAgICAgICAgZ2xvd0NvbG9yID0gMHhmZjNiNDc7XG4gICAgICB9IGVsc2UgaWYgKHMudHJpYW5ndWxhdGVkKSB7XG4gICAgICAgIGNvcmVDb2xvciA9IDB4ZmZmM2M0O1xuICAgICAgICBnbG93Q29sb3IgPSAweGZmYzgzZDtcbiAgICAgIH1cblxuICAgICAgLy8gU29mdCBvdXRlciBnbG93ICsgYnJpZ2h0IGVsYXN0aWMgY29yZSAoMi1zZWdtZW50IHF1YWRyYXRpYyBhcHByb3hpbWF0aW9uKVxuICAgICAgY29uc3Qgd2lkdGggPSBzLnRyaWFuZ3VsYXRlZCA/IDQuNCA6IDMuMjtcbiAgICAgIGcubGluZVN0eWxlKHdpZHRoICsgNSwgZ2xvd0NvbG9yLCAwLjI4KTtcbiAgICAgIHRoaXMuc3Ryb2tlUXVhZChnLCBhLngsIGEueSwgbWlkWCwgbWlkWSwgYi54LCBiLnkpO1xuXG4gICAgICBnLmxpbmVTdHlsZSh3aWR0aCwgY29yZUNvbG9yLCAwLjk1KTtcbiAgICAgIHRoaXMuc3Ryb2tlUXVhZChnLCBhLngsIGEueSwgbWlkWCwgbWlkWSwgYi54LCBiLnkpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgc3Ryb2tlUXVhZChcbiAgICBnOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3MsXG4gICAgYXg6IG51bWJlcixcbiAgICBheTogbnVtYmVyLFxuICAgIGN4OiBudW1iZXIsXG4gICAgY3k6IG51bWJlcixcbiAgICBieDogbnVtYmVyLFxuICAgIGJ5OiBudW1iZXJcbiAgKTogdm9pZCB7XG4gICAgZy5iZWdpblBhdGgoKTtcbiAgICBnLm1vdmVUbyhheCwgYXkpO1xuICAgIGNvbnN0IHN0ZXBzID0gODtcbiAgICBmb3IgKGxldCBpID0gMTsgaSA8PSBzdGVwczsgaSsrKSB7XG4gICAgICBjb25zdCB0ID0gaSAvIHN0ZXBzO1xuICAgICAgY29uc3Qgb210ID0gMSAtIHQ7XG4gICAgICBjb25zdCB4ID0gb210ICogb210ICogYXggKyAyICogb210ICogdCAqIGN4ICsgdCAqIHQgKiBieDtcbiAgICAgIGNvbnN0IHkgPSBvbXQgKiBvbXQgKiBheSArIDIgKiBvbXQgKiB0ICogY3kgKyB0ICogdCAqIGJ5O1xuICAgICAgZy5saW5lVG8oeCwgeSk7XG4gICAgfVxuICAgIGcuc3Ryb2tlUGF0aCgpO1xuICB9XG5cbiAgcHJpdmF0ZSBzeW5jU3ByaXRlcygpOiB2b2lkIHtcbiAgICAvLyBSQkNzIChkZXB0aCA2KVxuICAgIGNvbnN0IHJiY0lkcyA9IG5ldyBTZXQ8bnVtYmVyPigpO1xuICAgIGZvciAoY29uc3QgciBvZiB0aGlzLnNpbS5yYmNzKSB7XG4gICAgICByYmNJZHMuYWRkKHIuaWQpO1xuICAgICAgbGV0IHNwID0gdGhpcy5yYmNTcHJpdGVzLmdldChyLmlkKTtcbiAgICAgIGlmICghc3ApIHtcbiAgICAgICAgc3AgPSB0aGlzLmFkZC5pbWFnZShyLngsIHIueSwgJ3JiYycpLnNldERlcHRoKDYpO1xuICAgICAgICB0aGlzLnJiY1Nwcml0ZXMuc2V0KHIuaWQsIHNwKTtcbiAgICAgIH1cbiAgICAgIHNwLnNldFBvc2l0aW9uKHIueCwgci55KTtcbiAgICAgIHNwLnNldFJvdGF0aW9uKHIuYW5nbGUpO1xuICAgICAgc3Auc2V0U2NhbGUoci5zY2FsZSAqICgxICsgdGhpcy5zaW0ucHVsc2VJbnRlbnNpdHkgKiAwLjA1KSk7XG4gICAgfVxuICAgIGZvciAoY29uc3QgW2lkLCBzcF0gb2YgdGhpcy5yYmNTcHJpdGVzLmVudHJpZXMoKSkge1xuICAgICAgaWYgKCFyYmNJZHMuaGFzKGlkKSkge1xuICAgICAgICBzcC5kZXN0cm95KCk7XG4gICAgICAgIHRoaXMucmJjU3ByaXRlcy5kZWxldGUoaWQpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIFBsYXRlbGV0cyAoZGVwdGggMTUpXG4gICAgY29uc3QgcGxhdGVsZXRJZHMgPSBuZXcgU2V0PG51bWJlcj4oKTtcbiAgICBmb3IgKGNvbnN0IHAgb2YgdGhpcy5zaW0ucGxhdGVsZXRzKSB7XG4gICAgICBwbGF0ZWxldElkcy5hZGQocC5pZCk7XG4gICAgICBsZXQgc3AgPSB0aGlzLnBsYXRlbGV0U3ByaXRlcy5nZXQocC5pZCk7XG4gICAgICBpZiAoIXNwKSB7XG4gICAgICAgIHNwID0gdGhpcy5hZGQuaW1hZ2UocC54LCBwLnksICdwbGF0ZWxldCcpLnNldERlcHRoKDE1KTtcbiAgICAgICAgdGhpcy5wbGF0ZWxldFNwcml0ZXMuc2V0KHAuaWQsIHNwKTtcbiAgICAgIH1cbiAgICAgIGNvbnN0IHBvcCA9IE1hdGgubWluKDEsICh0aGlzLnNpbS50aW1lIC0gcC5ib3JuQXQpICogNik7XG4gICAgICBjb25zdCBwdWxzZSA9IDEgKyBNYXRoLnNpbih0aGlzLnNpbS50aW1lICogNC41ICsgcC5wdWxzZVBoYXNlKSAqIDAuMDY7XG4gICAgICBzcC5zZXRQb3NpdGlvbihwLngsIHAueSk7XG4gICAgICBzcC5zZXRTY2FsZSgwLjE2NSAqICgwLjQgKyAwLjYgKiBwb3ApICogcHVsc2UpO1xuICAgICAgY29uc3QgYnJlYWNoID0gdGhpcy5zaW0uYnJlYWNoZXMuZmluZCgoYikgPT4gYi5pZCA9PT0gcC5icmVhY2hJZCk7XG4gICAgICBpZiAoYnJlYWNoPy5zdGF0ZSA9PT0gJ2hlYWxlZCcpIHtcbiAgICAgICAgc3Auc2V0VGludCgweDdjZmNlNSk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBzcC5jbGVhclRpbnQoKTtcbiAgICAgIH1cbiAgICB9XG4gICAgZm9yIChjb25zdCBbaWQsIHNwXSBvZiB0aGlzLnBsYXRlbGV0U3ByaXRlcy5lbnRyaWVzKCkpIHtcbiAgICAgIGlmICghcGxhdGVsZXRJZHMuaGFzKGlkKSkge1xuICAgICAgICBzcC5kZXN0cm95KCk7XG4gICAgICAgIHRoaXMucGxhdGVsZXRTcHJpdGVzLmRlbGV0ZShpZCk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gUm9ndWUgQ2xvdHMgKGRlcHRoIDE4KVxuICAgIGNvbnN0IGNsb3RJZHMgPSBuZXcgU2V0PG51bWJlcj4oKTtcbiAgICBmb3IgKGNvbnN0IGMgb2YgdGhpcy5zaW0ucm9ndWVDbG90cykge1xuICAgICAgY2xvdElkcy5hZGQoYy5pZCk7XG4gICAgICBsZXQgc3AgPSB0aGlzLmNsb3RTcHJpdGVzLmdldChjLmlkKTtcbiAgICAgIGlmICghc3ApIHtcbiAgICAgICAgc3AgPSB0aGlzLmFkZC5pbWFnZShjLngsIGMueSwgJ3JvZ3VlX2Nsb3QnKS5zZXREZXB0aCgxOCk7XG4gICAgICAgIHRoaXMuY2xvdFNwcml0ZXMuc2V0KGMuaWQsIHNwKTtcbiAgICAgIH1cbiAgICAgIHNwLnNldFBvc2l0aW9uKGMueCwgYy55KTtcbiAgICAgIHNwLnNldFJvdGF0aW9uKGMuYW5nbGUpO1xuICAgICAgY29uc3Qgc2NhbGVQdWxzZSA9IGMubG9kZ2VkID8gMSArIE1hdGguc2luKHRoaXMuc2ltLnRpbWUgKiAxMikgKiAwLjA5IDogMTtcbiAgICAgIHNwLnNldFNjYWxlKDAuMjQgKiBzY2FsZVB1bHNlKTtcbiAgICAgIGlmIChjLmhpdEZsYXNoID4gMCkge1xuICAgICAgICBzcC5zZXRUaW50KDB4ZmZmZmZmKS5zZXRUaW50TW9kZShQaGFzZXIuVGludE1vZGVzLkZJTEwpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgc3AuY2xlYXJUaW50KCkuc2V0VGludE1vZGUoUGhhc2VyLlRpbnRNb2Rlcy5NVUxUSVBMWSk7XG4gICAgICB9XG4gICAgfVxuICAgIGZvciAoY29uc3QgW2lkLCBzcF0gb2YgdGhpcy5jbG90U3ByaXRlcy5lbnRyaWVzKCkpIHtcbiAgICAgIGlmICghY2xvdElkcy5oYXMoaWQpKSB7XG4gICAgICAgIHNwLmRlc3Ryb3koKTtcbiAgICAgICAgdGhpcy5jbG90U3ByaXRlcy5kZWxldGUoaWQpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIFdoaXRlIEJsb29kIENlbGxzIChkZXB0aCAxOSlcbiAgICBjb25zdCB3YmNJZHMgPSBuZXcgU2V0PG51bWJlcj4oKTtcbiAgICBmb3IgKGNvbnN0IHcgb2YgdGhpcy5zaW0ud2Jjcykge1xuICAgICAgd2JjSWRzLmFkZCh3LmlkKTtcbiAgICAgIGxldCBzcCA9IHRoaXMud2JjU3ByaXRlcy5nZXQody5pZCk7XG4gICAgICBpZiAoIXNwKSB7XG4gICAgICAgIHNwID0gdGhpcy5hZGQuaW1hZ2Uody54LCB3LnksICd3YmMnKS5zZXREZXB0aCgxOSk7XG4gICAgICAgIHRoaXMud2JjU3ByaXRlcy5zZXQody5pZCwgc3ApO1xuICAgICAgfVxuICAgICAgc3Auc2V0UG9zaXRpb24ody54LCB3LnkpO1xuICAgICAgc3Auc2V0U2NhbGUoMC4yNCArIE1hdGguc2luKHcud29iYmxlUGhhc2UpICogMC4wMTIpO1xuICAgICAgc3Auc2V0Um90YXRpb24ody5zaG9vZWRUaW1lciA+IDAgPyB0aGlzLnNpbS50aW1lICogMTAgOiBNYXRoLnNpbih3LndvYmJsZVBoYXNlICogMC42KSAqIDAuMTQpO1xuICAgICAgaWYgKHcuaGl0Rmxhc2ggPiAwKSB7XG4gICAgICAgIHNwLnNldFRpbnQoMHhmZmZmZmYpLnNldFRpbnRNb2RlKFBoYXNlci5UaW50TW9kZXMuRklMTCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBzcC5jbGVhclRpbnQoKS5zZXRUaW50TW9kZShQaGFzZXIuVGludE1vZGVzLk1VTFRJUExZKTtcbiAgICAgIH1cbiAgICB9XG4gICAgZm9yIChjb25zdCBbaWQsIHNwXSBvZiB0aGlzLndiY1Nwcml0ZXMuZW50cmllcygpKSB7XG4gICAgICBpZiAoIXdiY0lkcy5oYXMoaWQpKSB7XG4gICAgICAgIHNwLmRlc3Ryb3koKTtcbiAgICAgICAgdGhpcy53YmNTcHJpdGVzLmRlbGV0ZShpZCk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBkcmF3UGFydGljbGVzQW5kUmV0aWNsZSgpOiB2b2lkIHtcbiAgICBjb25zdCBnID0gdGhpcy5meEdmeDtcbiAgICBnLmNsZWFyKCk7XG5cbiAgICAvLyBQYXJ0aWNsZXNcbiAgICBmb3IgKGNvbnN0IHAgb2YgdGhpcy5zaW0ucGFydGljbGVzKSB7XG4gICAgICBjb25zdCBhbHBoYSA9IE1hdGgubWF4KDAsIHAubGlmZSAvIHAubWF4TGlmZSk7XG4gICAgICBnLmZpbGxTdHlsZShwLmNvbG9yLCBhbHBoYSk7XG4gICAgICBnLmZpbGxDaXJjbGUocC54LCBwLnksIHAuc2l6ZSAqIGFscGhhKTtcbiAgICB9XG5cbiAgICBpZiAodGhpcy5zaW0uc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5zaW0ucGF1c2VkKSByZXR1cm47XG5cbiAgICBjb25zdCBhaW0gPSB0aGlzLmdldEFpbVBvaW50KCk7XG5cbiAgICAvLyBEcmFnZ2luZyBlbGFzdGljIHByZXZpZXcgbGluZSBmcm9tIHN0YXJ0aW5nIHBsYXRlbGV0XG4gICAgaWYgKHRoaXMuZHJhZ1N0YXJ0UGxhdGVsZXRJZCAhPT0gbnVsbCAmJiB0aGlzLnBvaW50ZXJEb3duKSB7XG4gICAgICBjb25zdCBzdGFydFAgPSB0aGlzLnNpbS5wbGF0ZWxldHMuZmluZCgocCkgPT4gcC5pZCA9PT0gdGhpcy5kcmFnU3RhcnRQbGF0ZWxldElkKTtcbiAgICAgIGlmIChzdGFydFApIHtcbiAgICAgICAgY29uc3Qgc25hcFRhcmdldCA9IHRoaXMuc2ltLmZpbmRQbGF0ZWxldEF0KGFpbS54LCBhaW0ueSwgMjYpO1xuICAgICAgICBjb25zdCBlbmRYID0gc25hcFRhcmdldCAmJiBzbmFwVGFyZ2V0LmlkICE9PSBzdGFydFAuaWQgPyBzbmFwVGFyZ2V0LnggOiBhaW0ueDtcbiAgICAgICAgY29uc3QgZW5kWSA9IHNuYXBUYXJnZXQgJiYgc25hcFRhcmdldC5pZCAhPT0gc3RhcnRQLmlkID8gc25hcFRhcmdldC55IDogYWltLnk7XG4gICAgICAgIGNvbnN0IGRpc3QgPSBNYXRoLmh5cG90KGVuZFggLSBzdGFydFAueCwgZW5kWSAtIHN0YXJ0UC55KTtcbiAgICAgICAgY29uc3QgdmFsaWQgPSBkaXN0IDw9IE1BWF9TVFJBTkRfTEVOICYmIGRpc3QgPj0gMjI7XG5cbiAgICAgICAgZy5saW5lU3R5bGUoNSwgdmFsaWQgPyAweGZmZTU5OCA6IDB4ZmY1YTVmLCAwLjM1KTtcbiAgICAgICAgZy5iZWdpblBhdGgoKTtcbiAgICAgICAgZy5tb3ZlVG8oc3RhcnRQLngsIHN0YXJ0UC55KTtcbiAgICAgICAgZy5saW5lVG8oZW5kWCwgZW5kWSk7XG4gICAgICAgIGcuc3Ryb2tlUGF0aCgpO1xuXG4gICAgICAgIGcubGluZVN0eWxlKDIuNSwgdmFsaWQgPyAweGZmZjZkMSA6IDB4ZmY3YjgyLCAwLjkyKTtcbiAgICAgICAgZy5iZWdpblBhdGgoKTtcbiAgICAgICAgZy5tb3ZlVG8oc3RhcnRQLngsIHN0YXJ0UC55KTtcbiAgICAgICAgZy5saW5lVG8oZW5kWCwgZW5kWSk7XG4gICAgICAgIGcuc3Ryb2tlUGF0aCgpO1xuXG4gICAgICAgIGlmIChzbmFwVGFyZ2V0ICYmIHNuYXBUYXJnZXQuaWQgIT09IHN0YXJ0UC5pZCkge1xuICAgICAgICAgIGcubGluZVN0eWxlKDMsIDB4ZmZlNTk4LCAwLjk1KTtcbiAgICAgICAgICBnLnN0cm9rZUNpcmNsZShzbmFwVGFyZ2V0LngsIHNuYXBUYXJnZXQueSwgMjQpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gU3VidGxlIHRvb2wgY3Vyc29yIHJpbmcgKHNob3dzIGFkcmVuYWxpbmUgdHdpdGNoIHZpc3VhbGx5ISlcbiAgICBpZiAodGhpcy5zaW0udG9vbCA9PT0gJ3BsYXNtaW4nKSB7XG4gICAgICBnLmxpbmVTdHlsZSgyLjUsIDB4NGVmMmQyLCAwLjg1KTtcbiAgICAgIGcuc3Ryb2tlQ2lyY2xlKGFpbS54LCBhaW0ueSwgMjIgKyBNYXRoLnNpbih0aGlzLnNpbS50aW1lICogOCkgKiAzKTtcbiAgICAgIGcuZmlsbFN0eWxlKDB4NGVmMmQyLCAwLjE0KTtcbiAgICAgIGcuZmlsbENpcmNsZShhaW0ueCwgYWltLnksIDIwKTtcbiAgICB9IGVsc2Uge1xuICAgICAgY29uc3QgdmFsaWRSaW0gPSB0aGlzLnNpbS5maW5kQnJlYWNoRm9yQW5jaG9yKGFpbS54LCBhaW0ueSk7XG4gICAgICBjb25zdCBob3ZlcmVkUGxhdGVsZXQgPSB0aGlzLnNpbS5maW5kUGxhdGVsZXRBdChhaW0ueCwgYWltLnksIDIwKTtcbiAgICAgIGlmIChob3ZlcmVkUGxhdGVsZXQpIHtcbiAgICAgICAgZy5saW5lU3R5bGUoMi41LCAweGZmZTU5OCwgMC45KTtcbiAgICAgICAgZy5zdHJva2VDaXJjbGUoaG92ZXJlZFBsYXRlbGV0LngsIGhvdmVyZWRQbGF0ZWxldC55LCAyMyk7XG4gICAgICB9IGVsc2UgaWYgKHZhbGlkUmltKSB7XG4gICAgICAgIGcubGluZVN0eWxlKDIsIDB4ZjdjOTVjLCAwLjcyKTtcbiAgICAgICAgZy5zdHJva2VDaXJjbGUodmFsaWRSaW0uY2xhbXBlZFgsIHZhbGlkUmltLmNsYW1wZWRZLCAxNSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gRHJhdyBkYW5nZXIgcmluZ3MgYXJvdW5kIGxvZGdlZCByb2d1ZSBjbG90cyB0byBndWlkZSBjbGlja3NcbiAgICBmb3IgKGNvbnN0IGMgb2YgdGhpcy5zaW0ucm9ndWVDbG90cykge1xuICAgICAgaWYgKGMubG9kZ2VkKSB7XG4gICAgICAgIGcubGluZVN0eWxlKDMsIDB4ZmY0NzU3LCAwLjU1ICsgMC40NSAqIE1hdGguc2luKHRoaXMuc2ltLnRpbWUgKiAxMikpO1xuICAgICAgICBnLnN0cm9rZUNpcmNsZShjLngsIGMueSwgYy5yYWRpdXMgKyAxMCk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBzeW5jQ2FsbG91dHMoKTogdm9pZCB7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCB0aGlzLmNhbGxvdXRQb29sLmxlbmd0aDsgaSsrKSB7XG4gICAgICBjb25zdCB0eHQgPSB0aGlzLmNhbGxvdXRQb29sW2ldO1xuICAgICAgY29uc3QgaXRlbSA9IHRoaXMuc2ltLmNhbGxvdXRzW2ldO1xuICAgICAgaWYgKGl0ZW0pIHtcbiAgICAgICAgdHh0LnNldFZpc2libGUodHJ1ZSk7XG4gICAgICAgIHR4dC5zZXRQb3NpdGlvbihpdGVtLngsIGl0ZW0ueSk7XG4gICAgICAgIHR4dC5zZXRUZXh0KGl0ZW0udGV4dCk7XG4gICAgICAgIHR4dC5zZXRDb2xvcihpdGVtLmNvbG9yKTtcbiAgICAgICAgdHh0LnNldEFscGhhKE1hdGgubWluKDEsIChpdGVtLmxpZmUgLyBpdGVtLm1heExpZmUpICogMS40KSk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0eHQuc2V0VmlzaWJsZShmYWxzZSk7XG4gICAgICB9XG4gICAgfVxuICB9XG59XG4iLCAiaW1wb3J0IHsgbG9hZFN0YXRlLCBzYXZlU3RhdGUgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcblxuZXhwb3J0IGludGVyZmFjZSBMaWZldGltZVJlY29yZHMge1xuICBoaWdoU2NvcmU6IG51bWJlcjtcbiAgYmVzdFNoaWZ0OiBudW1iZXI7XG4gIHRvdGFsSGVhbGVkOiBudW1iZXI7XG59XG5cbmNvbnN0IERFRkFVTFRfUkVDT1JEUzogTGlmZXRpbWVSZWNvcmRzID0ge1xuICBoaWdoU2NvcmU6IDAsXG4gIGJlc3RTaGlmdDogMSxcbiAgdG90YWxIZWFsZWQ6IDAsXG59O1xuXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gbG9hZFJlY29yZHMoKTogUHJvbWlzZTxMaWZldGltZVJlY29yZHM+IHtcbiAgY29uc3QgcmF3ID0gYXdhaXQgbG9hZFN0YXRlPFBhcnRpYWw8TGlmZXRpbWVSZWNvcmRzPj4oJ2ZpYnJpbl9yZWNvcmRzJywgREVGQVVMVF9SRUNPUkRTKTtcbiAgcmV0dXJuIHtcbiAgICBoaWdoU2NvcmU6IE51bWJlci5pc0Zpbml0ZShyYXc/LmhpZ2hTY29yZSkgPyBNYXRoLm1heCgwLCByYXcuaGlnaFNjb3JlISkgOiAwLFxuICAgIGJlc3RTaGlmdDogTnVtYmVyLmlzRmluaXRlKHJhdz8uYmVzdFNoaWZ0KSA/IE1hdGgubWF4KDEsIHJhdy5iZXN0U2hpZnQhKSA6IDEsXG4gICAgdG90YWxIZWFsZWQ6IE51bWJlci5pc0Zpbml0ZShyYXc/LnRvdGFsSGVhbGVkKSA/IE1hdGgubWF4KDAsIHJhdy50b3RhbEhlYWxlZCEpIDogMCxcbiAgfTtcbn1cblxuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHNhdmVSZWNvcmRzKHJlY29yZHM6IExpZmV0aW1lUmVjb3Jkcyk6IFByb21pc2U8dm9pZD4ge1xuICBhd2FpdCBzYXZlU3RhdGUoJ2ZpYnJpbl9yZWNvcmRzJywge1xuICAgIGhpZ2hTY29yZTogTWF0aC5mbG9vcihyZWNvcmRzLmhpZ2hTY29yZSksXG4gICAgYmVzdFNoaWZ0OiBNYXRoLmZsb29yKHJlY29yZHMuYmVzdFNoaWZ0KSxcbiAgICB0b3RhbEhlYWxlZDogTWF0aC5mbG9vcihyZWNvcmRzLnRvdGFsSGVhbGVkKSxcbiAgfSk7XG59XG4iLCAiaW1wb3J0IHR5cGUge1xuICBCcmVhY2gsXG4gIEJyZWFjaFNpZGUsXG4gIEZpYnJpblN0cmFuZCxcbiAgRmxvYXRpbmdDYWxsb3V0LFxuICBHYW1lU2NyZWVuLFxuICBIdWRTbmFwc2hvdCxcbiAgUGxhdGVsZXQsXG4gIFJlZEJsb29kQ2VsbCxcbiAgUm9ndWVDbG90LFxuICBTaW1FdmVudCxcbiAgU2ltUGFydGljbGUsXG4gIFRvb2xNb2RlLFxuICBXaGl0ZUJsb29kQ2VsbCxcbn0gZnJvbSAnLi4vdHlwZXMnO1xuXG5leHBvcnQgY29uc3QgV09STERfVyA9IDEyODA7XG5leHBvcnQgY29uc3QgV09STERfSCA9IDcyMDtcbmV4cG9ydCBjb25zdCBUT1BfV0FMTF9ZID0gMTc4O1xuZXhwb3J0IGNvbnN0IEJPVF9XQUxMX1kgPSA1NDI7XG5leHBvcnQgY29uc3QgQ09OU1RSSUNUSU9OX1ggPSAxMDcwO1xuXG5leHBvcnQgY29uc3QgUExBVEVMRVRfQ09TVCA9IDEyO1xuZXhwb3J0IGNvbnN0IFNUUkFORF9DT1NUID0gODtcbmV4cG9ydCBjb25zdCBNQVhfU1RSQU5EX0xFTiA9IDI1MDtcbmV4cG9ydCBjb25zdCBTRUFMX1RIUkVTSE9MRCA9IDAuNzI7XG5cbmV4cG9ydCBpbnRlcmZhY2UgVHJpYW5nbGVGaWxsIHtcbiAgYXg6IG51bWJlcjtcbiAgYXk6IG51bWJlcjtcbiAgYng6IG51bWJlcjtcbiAgYnk6IG51bWJlcjtcbiAgY3g6IG51bWJlcjtcbiAgY3k6IG51bWJlcjtcbiAgYnJlYWNoSWQ6IG51bWJlcjtcbiAgaGVhbGVkOiBib29sZWFuO1xufVxuXG5leHBvcnQgY2xhc3MgVmFzY3VsYXJTaW11bGF0aW9uIHtcbiAgc2NyZWVuOiBHYW1lU2NyZWVuID0gJ3RpdGxlJztcbiAgcGF1c2VkID0gZmFsc2U7XG4gIHRvb2w6IFRvb2xNb2RlID0gJ3dlYXZlJztcblxuICBibG9vZFZvbHVtZSA9IDEwMDtcbiAgcHJlc3N1cmUgPSAyMjtcbiAgcnVwdHVyZVRpbWVyID0gMDtcbiAgZW5lcmd5ID0gMTAwO1xuICBzY29yZSA9IDA7XG4gIGhpZ2hTY29yZSA9IDA7XG4gIGJlc3RTaGlmdCA9IDE7XG4gIHNoaWZ0ID0gMTtcbiAgc2hpZnRzQ2xlYXJlZCA9IDA7XG4gIGJyZWFjaGVzSGVhbGVkSW5TaGlmdCA9IDA7XG4gIGJyZWFjaGVzVGFyZ2V0SW5TaGlmdCA9IDI7XG4gIHRvdGFsQnJlYWNoZXNIZWFsZWQgPSAwO1xuICBjb21ibyA9IDE7XG4gIGNvbWJvVGltZXIgPSAwO1xuXG4gIHRpbWUgPSAwO1xuICBwdWxzZVBoYXNlID0gMDtcbiAgcHVsc2VJbnRlbnNpdHkgPSAwO1xuICBzY3JvbGxPZmZzZXQgPSAwO1xuICBhZHJlbmFsaW5lVGltZXIgPSAwO1xuICBuZXh0QWRyZW5hbGluZUluID0gMTg7XG4gIG5leHRXYmNJbiA9IDE0O1xuICBuZXh0QnJlYWNoU3Bhd25JbiA9IDA7XG4gIHByZXNzdXJlV2FybkNvb2xkb3duID0gMDtcbiAgbGVha0ZsYXNoID0gMDtcblxuICBhbGVydFRleHQgPSAnJztcbiAgYWxlcnRLaW5kOiAnbm9ybWFsJyB8ICd0ZWFsJyB8ICdkYW5nZXInID0gJ25vcm1hbCc7XG4gIGFsZXJ0VGltZXIgPSAwO1xuICBnYW1lT3ZlclJlYXNvbiA9ICcnO1xuXG4gIGN1cnNvcldvcmxkID0geyB4OiBXT1JMRF9XICogMC41LCB5OiBXT1JMRF9IICogMC41IH07XG5cbiAgYnJlYWNoZXM6IEJyZWFjaFtdID0gW107XG4gIHBsYXRlbGV0czogUGxhdGVsZXRbXSA9IFtdO1xuICBzdHJhbmRzOiBGaWJyaW5TdHJhbmRbXSA9IFtdO1xuICB0cmlhbmdsZXM6IFRyaWFuZ2xlRmlsbFtdID0gW107XG4gIHJiY3M6IFJlZEJsb29kQ2VsbFtdID0gW107XG4gIHJvZ3VlQ2xvdHM6IFJvZ3VlQ2xvdFtdID0gW107XG4gIHdiY3M6IFdoaXRlQmxvb2RDZWxsW10gPSBbXTtcbiAgcGFydGljbGVzOiBTaW1QYXJ0aWNsZVtdID0gW107XG4gIGNhbGxvdXRzOiBGbG9hdGluZ0NhbGxvdXRbXSA9IFtdO1xuICBldmVudHM6IFNpbUV2ZW50W10gPSBbXTtcblxuICBwcml2YXRlIG5leHRJZCA9IDE7XG4gIHByaXZhdGUgbGFzdEJyZWFjaFNpZGU6IEJyZWFjaFNpZGUgPSAnYm90dG9tJztcbiAgcHJpdmF0ZSBybmdTdGF0ZSA9IDEzMzc5MTtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICB0aGlzLnNlZWRBbWJpZW50V29ybGQoKTtcbiAgfVxuXG4gIHByaXZhdGUgcmFuZCgpOiBudW1iZXIge1xuICAgIHRoaXMucm5nU3RhdGUgPSAodGhpcy5ybmdTdGF0ZSAqIDE2NjQ1MjUgKyAxMDEzOTA0MjIzKSA+Pj4gMDtcbiAgICByZXR1cm4gdGhpcy5ybmdTdGF0ZSAvIDQyOTQ5NjcyOTY7XG4gIH1cblxuICBwcml2YXRlIHJhbmRSYW5nZShtaW46IG51bWJlciwgbWF4OiBudW1iZXIpOiBudW1iZXIge1xuICAgIHJldHVybiBtaW4gKyB0aGlzLnJhbmQoKSAqIChtYXggLSBtaW4pO1xuICB9XG5cbiAgc2V0UmVjb3JkcyhoaWdoU2NvcmU6IG51bWJlciwgYmVzdFNoaWZ0OiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLmhpZ2hTY29yZSA9IE1hdGgubWF4KHRoaXMuaGlnaFNjb3JlLCBoaWdoU2NvcmUpO1xuICAgIHRoaXMuYmVzdFNoaWZ0ID0gTWF0aC5tYXgodGhpcy5iZXN0U2hpZnQsIGJlc3RTaGlmdCk7XG4gIH1cblxuICBzZWVkQW1iaWVudFdvcmxkKCk6IHZvaWQge1xuICAgIHRoaXMuYnJlYWNoZXMgPSBbXTtcbiAgICB0aGlzLnBsYXRlbGV0cyA9IFtdO1xuICAgIHRoaXMuc3RyYW5kcyA9IFtdO1xuICAgIHRoaXMudHJpYW5nbGVzID0gW107XG4gICAgdGhpcy5yb2d1ZUNsb3RzID0gW107XG4gICAgdGhpcy53YmNzID0gW107XG4gICAgdGhpcy5wYXJ0aWNsZXMgPSBbXTtcbiAgICB0aGlzLmNhbGxvdXRzID0gW107XG4gICAgdGhpcy5yYmNzID0gW107XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCA0MjsgaSsrKSB7XG4gICAgICB0aGlzLnJiY3MucHVzaCh0aGlzLmNyZWF0ZVJiYyh0aGlzLnJhbmRSYW5nZSgwLCBXT1JMRF9XKSkpO1xuICAgIH1cbiAgfVxuXG4gIHN0YXJ0TmV3UnVuKCk6IHZvaWQge1xuICAgIHRoaXMuc2NyZWVuID0gJ3BsYXlpbmcnO1xuICAgIHRoaXMucGF1c2VkID0gZmFsc2U7XG4gICAgdGhpcy50b29sID0gJ3dlYXZlJztcbiAgICB0aGlzLmJsb29kVm9sdW1lID0gMTAwO1xuICAgIHRoaXMucHJlc3N1cmUgPSAyMjtcbiAgICB0aGlzLnJ1cHR1cmVUaW1lciA9IDA7XG4gICAgdGhpcy5lbmVyZ3kgPSAxMDA7XG4gICAgdGhpcy5zY29yZSA9IDA7XG4gICAgdGhpcy5zaGlmdCA9IDE7XG4gICAgdGhpcy5zaGlmdHNDbGVhcmVkID0gMDtcbiAgICB0aGlzLmJyZWFjaGVzSGVhbGVkSW5TaGlmdCA9IDA7XG4gICAgdGhpcy5icmVhY2hlc1RhcmdldEluU2hpZnQgPSAyO1xuICAgIHRoaXMudG90YWxCcmVhY2hlc0hlYWxlZCA9IDA7XG4gICAgdGhpcy5jb21ibyA9IDE7XG4gICAgdGhpcy5jb21ib1RpbWVyID0gMDtcbiAgICB0aGlzLmFkcmVuYWxpbmVUaW1lciA9IDA7XG4gICAgdGhpcy5uZXh0QWRyZW5hbGluZUluID0gMjA7XG4gICAgdGhpcy5uZXh0V2JjSW4gPSAxNTtcbiAgICB0aGlzLm5leHRCcmVhY2hTcGF3bkluID0gMDtcbiAgICB0aGlzLnByZXNzdXJlV2FybkNvb2xkb3duID0gMDtcbiAgICB0aGlzLmxlYWtGbGFzaCA9IDA7XG4gICAgdGhpcy5nYW1lT3ZlclJlYXNvbiA9ICcnO1xuICAgIHRoaXMuYWxlcnRUZXh0ID0gJyc7XG4gICAgdGhpcy5hbGVydFRpbWVyID0gMDtcblxuICAgIHRoaXMuc2VlZEFtYmllbnRXb3JsZCgpO1xuICAgIC8vIFNwYXduIGluaXRpYWwgYnJlYWNoIHdpdGggMiBzdGFydGVyIGFuY2hvciBwbGF0ZWxldHMgc28gcGxheWVyIGNhbiBpbW1lZGlhdGVseSB3ZWF2ZVxuICAgIGNvbnN0IGZpcnN0ID0gdGhpcy5zcGF3bkJyZWFjaCgndG9wJywgNTgwLCAxNzUpO1xuICAgIGlmIChmaXJzdCkge1xuICAgICAgdGhpcy5mb3JjZUFkZFBsYXRlbGV0KGZpcnN0LnggLSBmaXJzdC53aWR0aCAqIDAuNDQsIFRPUF9XQUxMX1kgKyA0LCBmaXJzdC5pZCk7XG4gICAgICB0aGlzLmZvcmNlQWRkUGxhdGVsZXQoZmlyc3QueCArIGZpcnN0LndpZHRoICogMC40NCwgVE9QX1dBTExfWSArIDQsIGZpcnN0LmlkKTtcbiAgICB9XG4gICAgdGhpcy5zaG93QWxlcnQoJ1NISUZUIDEgXHUyMDIyIFNFQUwgVEhFIEJSRUFDSCEnLCAnbm9ybWFsJywgMi42KTtcbiAgfVxuXG4gIHByaXZhdGUgY3JlYXRlUmJjKHg6IG51bWJlcik6IFJlZEJsb29kQ2VsbCB7XG4gICAgY29uc3QgbGFuZVkgPSB0aGlzLnJhbmRSYW5nZShUT1BfV0FMTF9ZICsgMjYsIEJPVF9XQUxMX1kgLSAyNik7XG4gICAgY29uc3QgY2VudGVyRGlzdCA9IE1hdGguYWJzKGxhbmVZIC0gV09STERfSCAqIDAuNSkgLyAoKEJPVF9XQUxMX1kgLSBUT1BfV0FMTF9ZKSAqIDAuNSk7XG4gICAgY29uc3Qgc3BlZWRGYWN0b3IgPSAxLjE1IC0gMC4zNSAqIGNlbnRlckRpc3QgKiBjZW50ZXJEaXN0O1xuICAgIGNvbnN0IHNjYWxlID0gdGhpcy5yYW5kUmFuZ2UoMC4xNDUsIDAuMTkpO1xuICAgIHJldHVybiB7XG4gICAgICBpZDogdGhpcy5uZXh0SWQrKyxcbiAgICAgIHgsXG4gICAgICB5OiBsYW5lWSxcbiAgICAgIHZ4OiB0aGlzLnJhbmRSYW5nZSgxMTgsIDE2NSkgKiBzcGVlZEZhY3RvcixcbiAgICAgIHZ5OiB0aGlzLnJhbmRSYW5nZSgtOCwgOCksXG4gICAgICByYWRpdXM6IDI1NiAqIHNjYWxlICogMC40MixcbiAgICAgIGFuZ2xlOiB0aGlzLnJhbmRSYW5nZSgwLCBNYXRoLlBJICogMiksXG4gICAgICBzcGluOiB0aGlzLnJhbmRSYW5nZSgtMS44LCAxLjgpLFxuICAgICAgc2NhbGUsXG4gICAgICBsZWFraW5nQnJlYWNoSWQ6IG51bGwsXG4gICAgICBlc2NhcGVkOiBmYWxzZSxcbiAgICB9O1xuICB9XG5cbiAgcHJpdmF0ZSBzcGF3bkJyZWFjaChmb3JjZWRTaWRlPzogQnJlYWNoU2lkZSwgZm9yY2VkWD86IG51bWJlciwgZm9yY2VkV2lkdGg/OiBudW1iZXIpOiBCcmVhY2ggfCBudWxsIHtcbiAgICBjb25zdCBzaWRlOiBCcmVhY2hTaWRlID0gZm9yY2VkU2lkZSA/PyAodGhpcy5sYXN0QnJlYWNoU2lkZSA9PT0gJ3RvcCcgPyAnYm90dG9tJyA6ICd0b3AnKTtcbiAgICB0aGlzLmxhc3RCcmVhY2hTaWRlID0gc2lkZTtcblxuICAgIGNvbnN0IHdpZHRoID0gZm9yY2VkV2lkdGggPz8gTWF0aC5taW4oMjI1LCAxNjUgKyB0aGlzLnNoaWZ0ICogMTAgKyB0aGlzLnJhbmRSYW5nZSgtMTAsIDE2KSk7XG4gICAgbGV0IHggPSBmb3JjZWRYID8/IHRoaXMucmFuZFJhbmdlKDMyMCwgODIwKTtcblxuICAgIC8vIEF2b2lkIG92ZXJsYXBwaW5nIGV4aXN0aW5nIGJyZWFjaGVzIG9uIHRoZSBzYW1lIHNpZGVcbiAgICBmb3IgKGxldCBhdHRlbXB0ID0gMDsgYXR0ZW1wdCA8IDEwICYmIGZvcmNlZFggPT09IHVuZGVmaW5lZDsgYXR0ZW1wdCsrKSB7XG4gICAgICBjb25zdCBjYW5kaWRhdGUgPSB0aGlzLnJhbmRSYW5nZSgzMDAsIDg0MCk7XG4gICAgICBjb25zdCBjb25mbGljdCA9IHRoaXMuYnJlYWNoZXMuc29tZShcbiAgICAgICAgKGIpID0+IGIuc2lkZSA9PT0gc2lkZSAmJiBNYXRoLmFicyhiLnggLSBjYW5kaWRhdGUpIDwgKGIud2lkdGggKyB3aWR0aCkgKiAwLjY1ICsgNDVcbiAgICAgICk7XG4gICAgICBpZiAoIWNvbmZsaWN0KSB7XG4gICAgICAgIHggPSBjYW5kaWRhdGU7XG4gICAgICAgIGJyZWFrO1xuICAgICAgfVxuICAgIH1cblxuICAgIGNvbnN0IGJyZWFjaDogQnJlYWNoID0ge1xuICAgICAgaWQ6IHRoaXMubmV4dElkKyssXG4gICAgICBzaWRlLFxuICAgICAgeCxcbiAgICAgIHdpZHRoLFxuICAgICAgZGVwdGg6IDYyLFxuICAgICAgc2VhbENvdmVyYWdlOiAwLFxuICAgICAgcmVnZW5Qcm9ncmVzczogMCxcbiAgICAgIHN0YXRlOiAnb3BlbicsXG4gICAgICB0cmlhbmdsZUNvdW50OiAwLFxuICAgICAgbGVha1JhdGU6IDEsXG4gICAgICBwdWxzZUdsb3c6IDEsXG4gICAgICBkaXNzb2x2ZUZsYXNoOiAwLFxuICAgIH07XG4gICAgdGhpcy5icmVhY2hlcy5wdXNoKGJyZWFjaCk7XG4gICAgdGhpcy5ldmVudHMucHVzaCh7IHR5cGU6ICdicmVhY2hfb3BlbicsIHg6IGJyZWFjaC54LCB5OiBzaWRlID09PSAndG9wJyA/IFRPUF9XQUxMX1kgOiBCT1RfV0FMTF9ZIH0pO1xuICAgIHJldHVybiBicmVhY2g7XG4gIH1cblxuICBwcml2YXRlIGZvcmNlQWRkUGxhdGVsZXQoeDogbnVtYmVyLCB5OiBudW1iZXIsIGJyZWFjaElkOiBudW1iZXIpOiBQbGF0ZWxldCB7XG4gICAgY29uc3QgcDogUGxhdGVsZXQgPSB7XG4gICAgICBpZDogdGhpcy5uZXh0SWQrKyxcbiAgICAgIHgsXG4gICAgICB5LFxuICAgICAgYnJlYWNoSWQsXG4gICAgICByYWRpdXM6IDE3LFxuICAgICAgcHVsc2VQaGFzZTogdGhpcy5yYW5kUmFuZ2UoMCwgTWF0aC5QSSAqIDIpLFxuICAgICAgYm9ybkF0OiB0aGlzLnRpbWUsXG4gICAgfTtcbiAgICB0aGlzLnBsYXRlbGV0cy5wdXNoKHApO1xuICAgIHJldHVybiBwO1xuICB9XG5cbiAgc2hvd0FsZXJ0KHRleHQ6IHN0cmluZywga2luZDogJ25vcm1hbCcgfCAndGVhbCcgfCAnZGFuZ2VyJyA9ICdub3JtYWwnLCBkdXJhdGlvbiA9IDIuNik6IHZvaWQge1xuICAgIHRoaXMuYWxlcnRUZXh0ID0gdGV4dDtcbiAgICB0aGlzLmFsZXJ0S2luZCA9IGtpbmQ7XG4gICAgdGhpcy5hbGVydFRpbWVyID0gZHVyYXRpb247XG4gIH1cblxuICBhZGRDYWxsb3V0KHg6IG51bWJlciwgeTogbnVtYmVyLCB0ZXh0OiBzdHJpbmcsIGNvbG9yID0gJyNmZmU1OTgnKTogdm9pZCB7XG4gICAgdGhpcy5jYWxsb3V0cy5wdXNoKHsgeCwgeSwgdGV4dCwgY29sb3IsIGxpZmU6IDEuMTUsIG1heExpZmU6IDEuMTUgfSk7XG4gIH1cblxuICBzcGF3blBhcnRpY2xlcyh4OiBudW1iZXIsIHk6IG51bWJlciwgY291bnQ6IG51bWJlciwgY29sb3I6IG51bWJlciwgc3BlZWQgPSAxMTApOiB2b2lkIHtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IGNvdW50OyBpKyspIHtcbiAgICAgIGNvbnN0IGEgPSB0aGlzLnJhbmRSYW5nZSgwLCBNYXRoLlBJICogMik7XG4gICAgICBjb25zdCBzcCA9IHRoaXMucmFuZFJhbmdlKHNwZWVkICogMC4zNSwgc3BlZWQpO1xuICAgICAgY29uc3QgbGlmZSA9IHRoaXMucmFuZFJhbmdlKDAuMjgsIDAuNjUpO1xuICAgICAgdGhpcy5wYXJ0aWNsZXMucHVzaCh7XG4gICAgICAgIHgsXG4gICAgICAgIHksXG4gICAgICAgIHZ4OiBNYXRoLmNvcyhhKSAqIHNwLFxuICAgICAgICB2eTogTWF0aC5zaW4oYSkgKiBzcCxcbiAgICAgICAgbGlmZSxcbiAgICAgICAgbWF4TGlmZTogbGlmZSxcbiAgICAgICAgc2l6ZTogdGhpcy5yYW5kUmFuZ2UoMi41LCA2LjUpLFxuICAgICAgICBjb2xvcixcbiAgICAgIH0pO1xuICAgIH1cbiAgICBpZiAodGhpcy5wYXJ0aWNsZXMubGVuZ3RoID4gMjYwKSB7XG4gICAgICB0aGlzLnBhcnRpY2xlcy5zcGxpY2UoMCwgdGhpcy5wYXJ0aWNsZXMubGVuZ3RoIC0gMjYwKTtcbiAgICB9XG4gIH1cblxuICBnZXRBZHJlbmFsaW5lT2Zmc2V0KCk6IHsgZHg6IG51bWJlcjsgZHk6IG51bWJlciB9IHtcbiAgICBpZiAodGhpcy5hZHJlbmFsaW5lVGltZXIgPD0gMCB8fCB0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSB7XG4gICAgICByZXR1cm4geyBkeDogMCwgZHk6IDAgfTtcbiAgICB9XG4gICAgcmV0dXJuIHtcbiAgICAgIGR4OiBNYXRoLnNpbih0aGlzLnRpbWUgKiAyOSkgKiA5ICsgTWF0aC5jb3ModGhpcy50aW1lICogNDMpICogNSxcbiAgICAgIGR5OiBNYXRoLmNvcyh0aGlzLnRpbWUgKiAzMykgKiA5ICsgTWF0aC5zaW4odGhpcy50aW1lICogNDcpICogNSxcbiAgICB9O1xuICB9XG5cbiAgZmluZFBsYXRlbGV0QXQoeDogbnVtYmVyLCB5OiBudW1iZXIsIGV4dHJhUmFkaXVzID0gMTgpOiBQbGF0ZWxldCB8IG51bGwge1xuICAgIGxldCBiZXN0OiBQbGF0ZWxldCB8IG51bGwgPSBudWxsO1xuICAgIGxldCBiZXN0RGlzdCA9IEluZmluaXR5O1xuICAgIGZvciAoY29uc3QgcCBvZiB0aGlzLnBsYXRlbGV0cykge1xuICAgICAgY29uc3QgZCA9IE1hdGguaHlwb3QocC54IC0geCwgcC55IC0geSk7XG4gICAgICBpZiAoZCA8PSBwLnJhZGl1cyArIGV4dHJhUmFkaXVzICYmIGQgPCBiZXN0RGlzdCkge1xuICAgICAgICBiZXN0ID0gcDtcbiAgICAgICAgYmVzdERpc3QgPSBkO1xuICAgICAgfVxuICAgIH1cbiAgICByZXR1cm4gYmVzdDtcbiAgfVxuXG4gIGZpbmRCcmVhY2hGb3JBbmNob3IoeDogbnVtYmVyLCB5OiBudW1iZXIpOiB7IGJyZWFjaDogQnJlYWNoOyBjbGFtcGVkWDogbnVtYmVyOyBjbGFtcGVkWTogbnVtYmVyIH0gfCBudWxsIHtcbiAgICBmb3IgKGNvbnN0IGIgb2YgdGhpcy5icmVhY2hlcykge1xuICAgICAgY29uc3Qgd2FsbFkgPSBiLnNpZGUgPT09ICd0b3AnID8gVE9QX1dBTExfWSA6IEJPVF9XQUxMX1k7XG4gICAgICBjb25zdCBoYWxmVyA9IGIud2lkdGggKiAwLjUgKyA1NDtcbiAgICAgIGlmICh4IDwgYi54IC0gaGFsZlcgfHwgeCA+IGIueCArIGhhbGZXKSBjb250aW51ZTtcblxuICAgICAgY29uc3QgbWluWSA9IGIuc2lkZSA9PT0gJ3RvcCcgPyB3YWxsWSAtIGIuZGVwdGggLSAxNCA6IHdhbGxZIC0gNDY7XG4gICAgICBjb25zdCBtYXhZID0gYi5zaWRlID09PSAndG9wJyA/IHdhbGxZICsgNDYgOiB3YWxsWSArIGIuZGVwdGggKyAxNDtcbiAgICAgIGlmICh5ID49IG1pblkgJiYgeSA8PSBtYXhZKSB7XG4gICAgICAgIGNvbnN0IGNsYW1wZWRYID0gTWF0aC5tYXgoYi54IC0gaGFsZlcgKyA2LCBNYXRoLm1pbihiLnggKyBoYWxmVyAtIDYsIHgpKTtcbiAgICAgICAgY29uc3QgY2xhbXBlZFkgPSBNYXRoLm1heChtaW5ZICsgNiwgTWF0aC5taW4obWF4WSAtIDYsIHkpKTtcbiAgICAgICAgcmV0dXJuIHsgYnJlYWNoOiBiLCBjbGFtcGVkWCwgY2xhbXBlZFkgfTtcbiAgICAgIH1cbiAgICB9XG4gICAgcmV0dXJuIG51bGw7XG4gIH1cblxuICBmaW5kSGVhbGVkQnJlYWNoQXQoeDogbnVtYmVyLCB5OiBudW1iZXIpOiBCcmVhY2ggfCBudWxsIHtcbiAgICBmb3IgKGNvbnN0IGIgb2YgdGhpcy5icmVhY2hlcykge1xuICAgICAgaWYgKGIuc3RhdGUgIT09ICdoZWFsZWQnKSBjb250aW51ZTtcbiAgICAgIGNvbnN0IHdhbGxZID0gYi5zaWRlID09PSAndG9wJyA/IFRPUF9XQUxMX1kgOiBCT1RfV0FMTF9ZO1xuICAgICAgY29uc3QgY3kgPSBiLnNpZGUgPT09ICd0b3AnID8gd2FsbFkgLSAxMiA6IHdhbGxZICsgMTI7XG4gICAgICBpZiAoTWF0aC5hYnMoeCAtIGIueCkgPD0gYi53aWR0aCAqIDAuNjggKyAzMCAmJiBNYXRoLmFicyh5IC0gY3kpIDw9IDk1KSB7XG4gICAgICAgIHJldHVybiBiO1xuICAgICAgfVxuICAgIH1cbiAgICByZXR1cm4gbnVsbDtcbiAgfVxuXG4gIHRyeUludGVyYWN0SGF6YXJkQXQoeDogbnVtYmVyLCB5OiBudW1iZXIsIGlzUGxhc21pbjogYm9vbGVhbik6IGJvb2xlYW4ge1xuICAgIC8vIDEuIENoZWNrIFJvZ3VlIENsb3RzIGZpcnN0IChoaWdoIHByaW9yaXR5ISlcbiAgICBmb3IgKGxldCBpID0gdGhpcy5yb2d1ZUNsb3RzLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCBjID0gdGhpcy5yb2d1ZUNsb3RzW2ldO1xuICAgICAgaWYgKE1hdGguaHlwb3QoYy54IC0geCwgYy55IC0geSkgPD0gYy5yYWRpdXMgKyAyNikge1xuICAgICAgICBjLmhwIC09IGlzUGxhc21pbiA/IDIgOiAxO1xuICAgICAgICBjLmhpdEZsYXNoID0gMC4yMjtcbiAgICAgICAgaWYgKGMuaHAgPD0gMCkge1xuICAgICAgICAgIHRoaXMucm9ndWVDbG90cy5zcGxpY2UoaSwgMSk7XG4gICAgICAgICAgdGhpcy5wcmVzc3VyZSA9IE1hdGgubWF4KDE4LCB0aGlzLnByZXNzdXJlIC0gKGMubG9kZ2VkID8gMjAgOiA4KSk7XG4gICAgICAgICAgY29uc3QgcHRzID0gNjA7XG4gICAgICAgICAgdGhpcy5hZGRTY29yZShwdHMpO1xuICAgICAgICAgIHRoaXMuZW5lcmd5ID0gTWF0aC5taW4oMTAwLCB0aGlzLmVuZXJneSArIDYpO1xuICAgICAgICAgIHRoaXMuc3Bhd25QYXJ0aWNsZXMoYy54LCBjLnksIDE4LCBpc1BsYXNtaW4gPyAweDRlZjJkMiA6IDB4ZmY3YjU0LCAxNDApO1xuICAgICAgICAgIHRoaXMuYWRkQ2FsbG91dChjLngsIGMueSAtIDE2LCBgQ0xPVCBDTEVBUkVEICske3B0c31gLCBpc1BsYXNtaW4gPyAnIzdjZmNlNScgOiAnI2ZmZDE2NicpO1xuICAgICAgICAgIHRoaXMuZXZlbnRzLnB1c2goeyB0eXBlOiBpc1BsYXNtaW4gPyAncGxhc21pbicgOiAnc2hvbycsIHg6IGMueCwgeTogYy55IH0pO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIHRoaXMuc3Bhd25QYXJ0aWNsZXMoYy54LCBjLnksIDgsIDB4ZmZhOTRkLCA5MCk7XG4gICAgICAgICAgdGhpcy5hZGRDYWxsb3V0KGMueCwgYy55IC0gMTQsICdDUkFDS0VEIScsICcjZmZiNzZiJyk7XG4gICAgICAgICAgdGhpcy5ldmVudHMucHVzaCh7IHR5cGU6ICdzaG9vJywgeDogYy54LCB5OiBjLnkgfSk7XG4gICAgICAgIH1cbiAgICAgICAgcmV0dXJuIHRydWU7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gMi4gQ2hlY2sgV2hpdGUgQmxvb2QgQ2VsbHMgKHNob28vZGVmbGVjdCEpXG4gICAgZm9yIChjb25zdCB3IG9mIHRoaXMud2Jjcykge1xuICAgICAgaWYgKE1hdGguaHlwb3Qody54IC0geCwgdy55IC0geSkgPD0gdy5yYWRpdXMgKyAyNCkge1xuICAgICAgICB3LnNob29lZFRpbWVyID0gMy4yO1xuICAgICAgICB3LnRhcmdldFN0cmFuZElkID0gbnVsbDtcbiAgICAgICAgdy5oaXRGbGFzaCA9IDAuMjU7XG4gICAgICAgIGNvbnN0IHB1c2hBbmdsZSA9IE1hdGguYXRhbjIody55IC0geSwgdy54IC0geCk7XG4gICAgICAgIHcudnggPSBNYXRoLmNvcyhwdXNoQW5nbGUpICogMTkwICsgMTMwO1xuICAgICAgICB3LnZ5ID0gTWF0aC5zaW4ocHVzaEFuZ2xlKSAqIDE2MDtcbiAgICAgICAgdGhpcy5hZGRTY29yZSgzNSk7XG4gICAgICAgIHRoaXMuc3Bhd25QYXJ0aWNsZXMody54LCB3LnksIDEyLCAweGI4ZjNmZiwgMTIwKTtcbiAgICAgICAgdGhpcy5hZGRDYWxsb3V0KHcueCwgdy55IC0gMjAsICdXQkMgU0hPT0VEICszNScsICcjYzRmNmZmJyk7XG4gICAgICAgIHRoaXMuZXZlbnRzLnB1c2goeyB0eXBlOiAnc2hvbycsIHg6IHcueCwgeTogdy55IH0pO1xuICAgICAgICByZXR1cm4gdHJ1ZTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICByZXR1cm4gZmFsc2U7XG4gIH1cblxuICB0cnlQbGFjZVBsYXRlbGV0KHg6IG51bWJlciwgeTogbnVtYmVyKTogUGxhdGVsZXQgfCBudWxsIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLnBhdXNlZCkgcmV0dXJuIG51bGw7XG4gICAgY29uc3QgZXhpc3RpbmcgPSB0aGlzLmZpbmRQbGF0ZWxldEF0KHgsIHksIDEwKTtcbiAgICBpZiAoZXhpc3RpbmcpIHJldHVybiBleGlzdGluZztcblxuICAgIGNvbnN0IHNwb3QgPSB0aGlzLmZpbmRCcmVhY2hGb3JBbmNob3IoeCwgeSk7XG4gICAgaWYgKCFzcG90KSByZXR1cm4gbnVsbDtcblxuICAgIGlmICh0aGlzLmVuZXJneSA8IFBMQVRFTEVUX0NPU1QpIHtcbiAgICAgIHRoaXMuYWRkQ2FsbG91dCh4LCB5IC0gMTYsICdMT1cgQVRQIEVORVJHWScsICcjZmY4YzdhJyk7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG5cbiAgICB0aGlzLmVuZXJneSAtPSBQTEFURUxFVF9DT1NUO1xuICAgIGNvbnN0IHAgPSB0aGlzLmZvcmNlQWRkUGxhdGVsZXQoc3BvdC5jbGFtcGVkWCwgc3BvdC5jbGFtcGVkWSwgc3BvdC5icmVhY2guaWQpO1xuICAgIHRoaXMuc3Bhd25QYXJ0aWNsZXMocC54LCBwLnksIDEwLCAweGY3Yzk1YywgODUpO1xuICAgIHRoaXMuZXZlbnRzLnB1c2goeyB0eXBlOiAncGxhdGVsZXQnLCB4OiBwLngsIHk6IHAueSB9KTtcbiAgICByZXR1cm4gcDtcbiAgfVxuXG4gIHRyeVdlYXZlU3RyYW5kKGFJZDogbnVtYmVyLCBiSWQ6IG51bWJlcik6IEZpYnJpblN0cmFuZCB8IG51bGwge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMucGF1c2VkKSByZXR1cm4gbnVsbDtcbiAgICBpZiAoYUlkID09PSBiSWQpIHJldHVybiBudWxsO1xuXG4gICAgY29uc3QgYSA9IHRoaXMucGxhdGVsZXRzLmZpbmQoKHApID0+IHAuaWQgPT09IGFJZCk7XG4gICAgY29uc3QgYiA9IHRoaXMucGxhdGVsZXRzLmZpbmQoKHApID0+IHAuaWQgPT09IGJJZCk7XG4gICAgaWYgKCFhIHx8ICFiKSByZXR1cm4gbnVsbDtcblxuICAgIGNvbnN0IGRpc3QgPSBNYXRoLmh5cG90KGEueCAtIGIueCwgYS55IC0gYi55KTtcbiAgICBpZiAoZGlzdCA+IE1BWF9TVFJBTkRfTEVOIHx8IGRpc3QgPCAxOCkge1xuICAgICAgdGhpcy5hZGRDYWxsb3V0KChhLnggKyBiLngpICogMC41LCAoYS55ICsgYi55KSAqIDAuNSwgJ1RPTyBGQVIgVE8gV0VBVkUnLCAnI2ZmYjQ3OCcpO1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuXG4gICAgY29uc3QgZXhpc3RzID0gdGhpcy5zdHJhbmRzLnNvbWUoXG4gICAgICAocykgPT4gKHMuYUlkID09PSBhSWQgJiYgcy5iSWQgPT09IGJJZCkgfHwgKHMuYUlkID09PSBiSWQgJiYgcy5iSWQgPT09IGFJZClcbiAgICApO1xuICAgIGlmIChleGlzdHMpIHJldHVybiBudWxsO1xuXG4gICAgaWYgKHRoaXMuZW5lcmd5IDwgU1RSQU5EX0NPU1QpIHtcbiAgICAgIHRoaXMuYWRkQ2FsbG91dCgoYS54ICsgYi54KSAqIDAuNSwgKGEueSArIGIueSkgKiAwLjUsICdMT1cgQVRQIEVORVJHWScsICcjZmY4YzdhJyk7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG5cbiAgICB0aGlzLmVuZXJneSAtPSBTVFJBTkRfQ09TVDtcbiAgICBjb25zdCBicmVhY2hJZCA9IGEuYnJlYWNoSWQ7XG4gICAgY29uc3QgcHJldlRyaWFuZ2xlcyA9IHRoaXMudHJpYW5nbGVzLmxlbmd0aDtcblxuICAgIGNvbnN0IHN0cmFuZDogRmlicmluU3RyYW5kID0ge1xuICAgICAgaWQ6IHRoaXMubmV4dElkKyssXG4gICAgICBhSWQsXG4gICAgICBiSWQsXG4gICAgICBicmVhY2hJZCxcbiAgICAgIGhlYWx0aDogMTAwLFxuICAgICAgbWF4SGVhbHRoOiAxMDAsXG4gICAgICB0ZW5zaW9uOiAwLFxuICAgICAgdHJpYW5ndWxhdGVkOiBmYWxzZSxcbiAgICAgIHZpYnJhdGlvbjogMSxcbiAgICAgIHdiY05pYmJsZWQ6IDAsXG4gICAgfTtcbiAgICB0aGlzLnN0cmFuZHMucHVzaChzdHJhbmQpO1xuICAgIHRoaXMucmVjb21wdXRlVHJ1c3NlcygpO1xuXG4gICAgY29uc3QgbWlkWCA9IChhLnggKyBiLngpICogMC41O1xuICAgIGNvbnN0IG1pZFkgPSAoYS55ICsgYi55KSAqIDAuNTtcbiAgICB0aGlzLnNwYXduUGFydGljbGVzKG1pZFgsIG1pZFksIDEyLCAweGZmZTU5OCwgOTUpO1xuXG4gICAgaWYgKHRoaXMudHJpYW5nbGVzLmxlbmd0aCA+IHByZXZUcmlhbmdsZXMpIHtcbiAgICAgIHRoaXMuYWRkU2NvcmUoNDUpO1xuICAgICAgdGhpcy5hZGRDYWxsb3V0KG1pZFgsIG1pZFkgLSAxNCwgJ1RSVVNTIExPQ0shICs0NScsICcjZmZlNTk4Jyk7XG4gICAgICB0aGlzLmV2ZW50cy5wdXNoKHsgdHlwZTogJ3RydXNzJywgeDogbWlkWCwgeTogbWlkWSB9KTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5hZGRTY29yZSgxNSk7XG4gICAgICB0aGlzLmV2ZW50cy5wdXNoKHsgdHlwZTogJ3dlYXZlJywgeDogbWlkWCwgeTogbWlkWSB9KTtcbiAgICB9XG5cbiAgICByZXR1cm4gc3RyYW5kO1xuICB9XG5cbiAgdHJ5QXBwbHlQbGFzbWluQXQoeDogbnVtYmVyLCB5OiBudW1iZXIpOiBib29sZWFuIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLnBhdXNlZCkgcmV0dXJuIGZhbHNlO1xuXG4gICAgLy8gUGxhc21pbiBjYW4gZGlzc29sdmUgYSByb2d1ZSBjbG90IGluIG9uZSBjbGljayFcbiAgICBpZiAodGhpcy50cnlJbnRlcmFjdEhhemFyZEF0KHgsIHksIHRydWUpKSB7XG4gICAgICByZXR1cm4gdHJ1ZTtcbiAgICB9XG5cbiAgICBjb25zdCBoZWFsZWQgPSB0aGlzLmZpbmRIZWFsZWRCcmVhY2hBdCh4LCB5KTtcbiAgICBpZiAoaGVhbGVkKSB7XG4gICAgICB0aGlzLmRpc3NvbHZlQnJlYWNoKGhlYWxlZCk7XG4gICAgICByZXR1cm4gdHJ1ZTtcbiAgICB9XG5cbiAgICAvLyBDaGVjayBpZiBwbGF5ZXIgdGFwcGVkIGEgc2VhbGVkLWJ1dC1zdGlsbC1oZWFsaW5nIGJyZWFjaFxuICAgIGZvciAoY29uc3QgYiBvZiB0aGlzLmJyZWFjaGVzKSB7XG4gICAgICBjb25zdCB3YWxsWSA9IGIuc2lkZSA9PT0gJ3RvcCcgPyBUT1BfV0FMTF9ZIDogQk9UX1dBTExfWTtcbiAgICAgIGlmIChNYXRoLmFicyh4IC0gYi54KSA8PSBiLndpZHRoICogMC42NSAmJiBNYXRoLmFicyh5IC0gd2FsbFkpIDw9IDkwKSB7XG4gICAgICAgIGlmIChiLnN0YXRlID09PSAnc2VhbGVkJykge1xuICAgICAgICAgIHRoaXMuYWRkQ2FsbG91dChiLngsIHdhbGxZLCBgSEVBTElORyAke01hdGgucm91bmQoYi5yZWdlblByb2dyZXNzICogMTAwKX0lYCwgJyM5OGY1ZTEnKTtcbiAgICAgICAgICByZXR1cm4gdHJ1ZTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cbiAgICByZXR1cm4gZmFsc2U7XG4gIH1cblxuICBwcml2YXRlIGRpc3NvbHZlQnJlYWNoKGJyZWFjaDogQnJlYWNoKTogdm9pZCB7XG4gICAgY29uc3Qgd2FsbFkgPSBicmVhY2guc2lkZSA9PT0gJ3RvcCcgPyBUT1BfV0FMTF9ZIDogQk9UX1dBTExfWTtcbiAgICAvLyBSZW1vdmUgYWxsIHBsYXRlbGV0cyBhbmQgc3RyYW5kcyBiZWxvbmdpbmcgdG8gdGhpcyBicmVhY2ggd2l0aCBzcGFya2xpbmcgcGxhc21pbiBwYXJ0aWNsZXNcbiAgICBmb3IgKGNvbnN0IHAgb2YgdGhpcy5wbGF0ZWxldHMpIHtcbiAgICAgIGlmIChwLmJyZWFjaElkID09PSBicmVhY2guaWQpIHtcbiAgICAgICAgdGhpcy5zcGF3blBhcnRpY2xlcyhwLngsIHAueSwgMTAsIDB4NGVmMmQyLCAxMTApO1xuICAgICAgfVxuICAgIH1cbiAgICB0aGlzLnBsYXRlbGV0cyA9IHRoaXMucGxhdGVsZXRzLmZpbHRlcigocCkgPT4gcC5icmVhY2hJZCAhPT0gYnJlYWNoLmlkKTtcbiAgICB0aGlzLnN0cmFuZHMgPSB0aGlzLnN0cmFuZHMuZmlsdGVyKChzKSA9PiBzLmJyZWFjaElkICE9PSBicmVhY2guaWQpO1xuICAgIHRoaXMuYnJlYWNoZXMgPSB0aGlzLmJyZWFjaGVzLmZpbHRlcigoYikgPT4gYi5pZCAhPT0gYnJlYWNoLmlkKTtcbiAgICB0aGlzLnJlY29tcHV0ZVRydXNzZXMoKTtcblxuICAgIC8vIFJld2FyZHNcbiAgICBjb25zdCBwdHMgPSBNYXRoLnJvdW5kKDI1MCAqIHRoaXMuY29tYm8pO1xuICAgIHRoaXMuYWRkU2NvcmUocHRzKTtcbiAgICB0aGlzLmNvbWJvID0gTWF0aC5taW4oNCwgdGhpcy5jb21ibyArIDAuNSk7XG4gICAgdGhpcy5jb21ib1RpbWVyID0gMTQ7XG4gICAgdGhpcy5lbmVyZ3kgPSBNYXRoLm1pbigxMDAsIHRoaXMuZW5lcmd5ICsgMzQpO1xuICAgIHRoaXMuYmxvb2RWb2x1bWUgPSBNYXRoLm1pbigxMDAsIHRoaXMuYmxvb2RWb2x1bWUgKyA4KTtcbiAgICB0aGlzLnByZXNzdXJlID0gTWF0aC5tYXgoMTgsIHRoaXMucHJlc3N1cmUgLSAxMik7XG5cbiAgICB0aGlzLmJyZWFjaGVzSGVhbGVkSW5TaGlmdCArPSAxO1xuICAgIHRoaXMudG90YWxCcmVhY2hlc0hlYWxlZCArPSAxO1xuXG4gICAgdGhpcy5zcGF3blBhcnRpY2xlcyhicmVhY2gueCwgd2FsbFksIDI4LCAweDRlZjJkMiwgMTY1KTtcbiAgICB0aGlzLnNwYXduUGFydGljbGVzKGJyZWFjaC54LCB3YWxsWSwgMTYsIDB4ZmZlNTk4LCAxMjApO1xuICAgIHRoaXMuYWRkQ2FsbG91dChicmVhY2gueCwgd2FsbFkgKyAoYnJlYWNoLnNpZGUgPT09ICd0b3AnID8gMjggOiAtMjgpLCBgQ0xFQU4gRElTU09MVkUgKyR7cHRzfWAsICcjN2NmY2U1Jyk7XG4gICAgdGhpcy5ldmVudHMucHVzaCh7IHR5cGU6ICdwbGFzbWluJywgeDogYnJlYWNoLngsIHk6IHdhbGxZIH0pO1xuICAgIHRoaXMuZXZlbnRzLnB1c2goeyB0eXBlOiAnYm9udXMnLCB4OiBicmVhY2gueCwgeTogd2FsbFkgfSk7XG5cbiAgICAvLyBDaGVjayBzaGlmdCBhZHZhbmNlbWVudFxuICAgIGlmICh0aGlzLmJyZWFjaGVzSGVhbGVkSW5TaGlmdCA+PSB0aGlzLmJyZWFjaGVzVGFyZ2V0SW5TaGlmdCkge1xuICAgICAgdGhpcy5hZHZhbmNlU2hpZnQoKTtcbiAgICB9IGVsc2UgaWYgKHRoaXMuYnJlYWNoZXMubGVuZ3RoID09PSAwKSB7XG4gICAgICB0aGlzLm5leHRCcmVhY2hTcGF3bkluID0gMS4yO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgYWR2YW5jZVNoaWZ0KCk6IHZvaWQge1xuICAgIHRoaXMuc2hpZnRzQ2xlYXJlZCArPSAxO1xuICAgIHRoaXMuc2hpZnQgKz0gMTtcbiAgICB0aGlzLmJlc3RTaGlmdCA9IE1hdGgubWF4KHRoaXMuYmVzdFNoaWZ0LCB0aGlzLnNoaWZ0KTtcbiAgICB0aGlzLmJyZWFjaGVzSGVhbGVkSW5TaGlmdCA9IDA7XG4gICAgdGhpcy5icmVhY2hlc1RhcmdldEluU2hpZnQgPSBNYXRoLm1pbig2LCAyICsgdGhpcy5zaGlmdCk7XG4gICAgY29uc3QgYm9udXMgPSAyMDAgKiB0aGlzLnNoaWZ0c0NsZWFyZWQ7XG4gICAgdGhpcy5hZGRTY29yZShib251cyk7XG4gICAgdGhpcy5lbmVyZ3kgPSBNYXRoLm1pbigxMDAsIHRoaXMuZW5lcmd5ICsgMjUpO1xuICAgIHRoaXMuYmxvb2RWb2x1bWUgPSBNYXRoLm1pbigxMDAsIHRoaXMuYmxvb2RWb2x1bWUgKyAxMik7XG4gICAgdGhpcy5zaG93QWxlcnQoYFNISUZUICR7dGhpcy5zaGlmdH0gXHUyMDIyICske2JvbnVzfSBTSElGVCBCT05VUyFgLCAndGVhbCcsIDMuMCk7XG4gICAgdGhpcy5ldmVudHMucHVzaCh7IHR5cGU6ICdzaGlmdF9jbGVhcicgfSk7XG4gICAgdGhpcy5uZXh0QnJlYWNoU3Bhd25JbiA9IDEuNTtcbiAgfVxuXG4gIHByaXZhdGUgYWRkU2NvcmUocG9pbnRzOiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLnNjb3JlICs9IHBvaW50cztcbiAgICBpZiAodGhpcy5zY29yZSA+IHRoaXMuaGlnaFNjb3JlKSB7XG4gICAgICB0aGlzLmhpZ2hTY29yZSA9IHRoaXMuc2NvcmU7XG4gICAgfVxuICB9XG5cbiAgcmVjb21wdXRlVHJ1c3NlcygpOiB2b2lkIHtcbiAgICBjb25zdCBhZGogPSBuZXcgTWFwPG51bWJlciwgU2V0PG51bWJlcj4+KCk7XG4gICAgZm9yIChjb25zdCBzIG9mIHRoaXMuc3RyYW5kcykge1xuICAgICAgcy50cmlhbmd1bGF0ZWQgPSBmYWxzZTtcbiAgICAgIGlmICghYWRqLmhhcyhzLmFJZCkpIGFkai5zZXQocy5hSWQsIG5ldyBTZXQoKSk7XG4gICAgICBpZiAoIWFkai5oYXMocy5iSWQpKSBhZGouc2V0KHMuYklkLCBuZXcgU2V0KCkpO1xuICAgICAgYWRqLmdldChzLmFJZCkhLmFkZChzLmJJZCk7XG4gICAgICBhZGouZ2V0KHMuYklkKSEuYWRkKHMuYUlkKTtcbiAgICB9XG5cbiAgICBjb25zdCBwbGF0ZWxldE1hcCA9IG5ldyBNYXA8bnVtYmVyLCBQbGF0ZWxldD4oKTtcbiAgICBmb3IgKGNvbnN0IHAgb2YgdGhpcy5wbGF0ZWxldHMpIHBsYXRlbGV0TWFwLnNldChwLmlkLCBwKTtcblxuICAgIGNvbnN0IHRyaUtleXMgPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgICBjb25zdCBuZXdUcmlhbmdsZXM6IFRyaWFuZ2xlRmlsbFtdID0gW107XG4gICAgY29uc3QgYnJlYWNoVHJpQ291bnRzID0gbmV3IE1hcDxudW1iZXIsIG51bWJlcj4oKTtcblxuICAgIGZvciAoY29uc3QgcyBvZiB0aGlzLnN0cmFuZHMpIHtcbiAgICAgIGNvbnN0IG5laWdoYm9yc0EgPSBhZGouZ2V0KHMuYUlkKTtcbiAgICAgIGNvbnN0IG5laWdoYm9yc0IgPSBhZGouZ2V0KHMuYklkKTtcbiAgICAgIGlmICghbmVpZ2hib3JzQSB8fCAhbmVpZ2hib3JzQikgY29udGludWU7XG5cbiAgICAgIGZvciAoY29uc3QgY0lkIG9mIG5laWdoYm9yc0EpIHtcbiAgICAgICAgaWYgKGNJZCAhPT0gcy5iSWQgJiYgbmVpZ2hib3JzQi5oYXMoY0lkKSkge1xuICAgICAgICAgIHMudHJpYW5ndWxhdGVkID0gdHJ1ZTtcbiAgICAgICAgICBjb25zdCBzb3J0ZWQgPSBbcy5hSWQsIHMuYklkLCBjSWRdLnNvcnQoKHUsIHYpID0+IHUgLSB2KTtcbiAgICAgICAgICBjb25zdCBrZXkgPSBgJHtzb3J0ZWRbMF19XyR7c29ydGVkWzFdfV8ke3NvcnRlZFsyXX1gO1xuICAgICAgICAgIGlmICghdHJpS2V5cy5oYXMoa2V5KSkge1xuICAgICAgICAgICAgdHJpS2V5cy5hZGQoa2V5KTtcbiAgICAgICAgICAgIGNvbnN0IHBhID0gcGxhdGVsZXRNYXAuZ2V0KHNvcnRlZFswXSk7XG4gICAgICAgICAgICBjb25zdCBwYiA9IHBsYXRlbGV0TWFwLmdldChzb3J0ZWRbMV0pO1xuICAgICAgICAgICAgY29uc3QgcGMgPSBwbGF0ZWxldE1hcC5nZXQoc29ydGVkWzJdKTtcbiAgICAgICAgICAgIGlmIChwYSAmJiBwYiAmJiBwYykge1xuICAgICAgICAgICAgICBjb25zdCBicmVhY2ggPSB0aGlzLmJyZWFjaGVzLmZpbmQoKGIpID0+IGIuaWQgPT09IHMuYnJlYWNoSWQpO1xuICAgICAgICAgICAgICBuZXdUcmlhbmdsZXMucHVzaCh7XG4gICAgICAgICAgICAgICAgYXg6IHBhLngsXG4gICAgICAgICAgICAgICAgYXk6IHBhLnksXG4gICAgICAgICAgICAgICAgYng6IHBiLngsXG4gICAgICAgICAgICAgICAgYnk6IHBiLnksXG4gICAgICAgICAgICAgICAgY3g6IHBjLngsXG4gICAgICAgICAgICAgICAgY3k6IHBjLnksXG4gICAgICAgICAgICAgICAgYnJlYWNoSWQ6IHMuYnJlYWNoSWQsXG4gICAgICAgICAgICAgICAgaGVhbGVkOiBicmVhY2g/LnN0YXRlID09PSAnaGVhbGVkJyxcbiAgICAgICAgICAgICAgfSk7XG4gICAgICAgICAgICAgIGJyZWFjaFRyaUNvdW50cy5zZXQocy5icmVhY2hJZCwgKGJyZWFjaFRyaUNvdW50cy5nZXQocy5icmVhY2hJZCkgPz8gMCkgKyAxKTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG5cbiAgICB0aGlzLnRyaWFuZ2xlcyA9IG5ld1RyaWFuZ2xlcztcblxuICAgIC8vIFJlY29tcHV0ZSBicmVhY2ggc2VhbCBjb3ZlcmFnZVxuICAgIGZvciAoY29uc3QgYiBvZiB0aGlzLmJyZWFjaGVzKSB7XG4gICAgICBiLnRyaWFuZ2xlQ291bnQgPSBicmVhY2hUcmlDb3VudHMuZ2V0KGIuaWQpID8/IDA7XG4gICAgICBjb25zdCB3YWxsWSA9IGIuc2lkZSA9PT0gJ3RvcCcgPyBUT1BfV0FMTF9ZIDogQk9UX1dBTExfWTtcbiAgICAgIGNvbnN0IGJyZWFjaFN0cmFuZHMgPSB0aGlzLnN0cmFuZHMuZmlsdGVyKChzKSA9PiBzLmJyZWFjaElkID09PSBiLmlkKTtcbiAgICAgIGlmIChicmVhY2hTdHJhbmRzLmxlbmd0aCA9PT0gMCkge1xuICAgICAgICBiLnNlYWxDb3ZlcmFnZSA9IDA7XG4gICAgICAgIGlmIChiLnN0YXRlID09PSAnc2VhbGVkJykgYi5zdGF0ZSA9ICdvcGVuJztcbiAgICAgICAgY29udGludWU7XG4gICAgICB9XG5cbiAgICAgIGNvbnN0IHNhbXBsZXMgPSAxNDtcbiAgICAgIGxldCBjb3ZlcmVkID0gMDtcbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgc2FtcGxlczsgaSsrKSB7XG4gICAgICAgIGNvbnN0IHN4ID0gYi54IC0gYi53aWR0aCAqIDAuNDYgKyAoaSAvIChzYW1wbGVzIC0gMSkpICogKGIud2lkdGggKiAwLjkyKTtcbiAgICAgICAgbGV0IHNhbXBsZVdlaWdodCA9IDA7XG4gICAgICAgIGZvciAoY29uc3QgcyBvZiBicmVhY2hTdHJhbmRzKSB7XG4gICAgICAgICAgY29uc3QgcGEgPSBwbGF0ZWxldE1hcC5nZXQocy5hSWQpO1xuICAgICAgICAgIGNvbnN0IHBiID0gcGxhdGVsZXRNYXAuZ2V0KHMuYklkKTtcbiAgICAgICAgICBpZiAoIXBhIHx8ICFwYikgY29udGludWU7XG4gICAgICAgICAgY29uc3QgZCA9IHBvaW50VG9TZWdtZW50RGlzdChzeCwgd2FsbFksIHBhLngsIHBhLnksIHBiLngsIHBiLnkpO1xuICAgICAgICAgIGlmIChkIDwgNDIpIHtcbiAgICAgICAgICAgIHNhbXBsZVdlaWdodCA9IE1hdGgubWF4KHNhbXBsZVdlaWdodCwgcy50cmlhbmd1bGF0ZWQgPyAxLjI1IDogMC45Mik7XG4gICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICAgIGNvdmVyZWQgKz0gTWF0aC5taW4oMSwgc2FtcGxlV2VpZ2h0KTtcbiAgICAgIH1cblxuICAgICAgY29uc3QgdHJpQm9udXMgPSBNYXRoLm1pbigwLjI0LCBiLnRyaWFuZ2xlQ291bnQgKiAwLjEyKTtcbiAgICAgIGIuc2VhbENvdmVyYWdlID0gTWF0aC5taW4oMSwgY292ZXJlZCAvIHNhbXBsZXMgKyB0cmlCb251cyk7XG5cbiAgICAgIGlmIChiLnN0YXRlID09PSAnb3BlbicgJiYgYi5zZWFsQ292ZXJhZ2UgPj0gU0VBTF9USFJFU0hPTEQpIHtcbiAgICAgICAgYi5zdGF0ZSA9ICdzZWFsZWQnO1xuICAgICAgICB0aGlzLmFkZENhbGxvdXQoYi54LCB3YWxsWSArIChiLnNpZGUgPT09ICd0b3AnID8gMjggOiAtMjgpLCAnQlJFQUNIIFNFQUxFRCEgSEVBTElORy4uLicsICcjZmZlNTk4Jyk7XG4gICAgICB9IGVsc2UgaWYgKGIuc3RhdGUgPT09ICdzZWFsZWQnICYmIGIuc2VhbENvdmVyYWdlIDwgU0VBTF9USFJFU0hPTEQgKiAwLjcyKSB7XG4gICAgICAgIGIuc3RhdGUgPSAnb3Blbic7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgc3RlcChyYXdEdDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgZHQgPSBNYXRoLm1pbigwLjA1LCBNYXRoLm1heCgwLCByYXdEdCkpO1xuICAgIGlmIChkdCA8PSAwKSByZXR1cm47XG5cbiAgICAvLyBFdmVuIG9uIHRpdGxlIHNjcmVlbiwgYW5pbWF0ZSBoZWFydGJlYXQgJiBmbG93aW5nIFJCQ3MhXG4gICAgdGhpcy50aW1lICs9IGR0O1xuICAgIGNvbnN0IGJwbSA9ICh0aGlzLmFkcmVuYWxpbmVUaW1lciA+IDAgPyAxMTYgOiA3NCArIE1hdGgubWluKDI2LCAodGhpcy5zaGlmdCAtIDEpICogNSkpO1xuICAgIHRoaXMucHVsc2VQaGFzZSArPSAoZHQgKiBicG0pIC8gNjA7XG4gICAgY29uc3QgYmVhdEZyYWMgPSB0aGlzLnB1bHNlUGhhc2UgJSAxO1xuICAgIC8vIERvdWJsZS1wZWFrIHN5c3RvbGljIGhlYXJ0YmVhdCBjdXJ2ZVxuICAgIGNvbnN0IHBlYWsxID0gTWF0aC5leHAoLU1hdGgucG93KChiZWF0RnJhYyAtIDAuMTQpIC8gMC4wNjUsIDIpKTtcbiAgICBjb25zdCBwZWFrMiA9IDAuNTUgKiBNYXRoLmV4cCgtTWF0aC5wb3coKGJlYXRGcmFjIC0gMC4zMCkgLyAwLjA4LCAyKSk7XG4gICAgdGhpcy5wdWxzZUludGVuc2l0eSA9IE1hdGgubWluKDEsIHBlYWsxICsgcGVhazIpO1xuXG4gICAgY29uc3QgZmxvd1NwZWVkID0gMSArIHRoaXMucHVsc2VJbnRlbnNpdHkgKiAwLjc1ICsgKHRoaXMuYWRyZW5hbGluZVRpbWVyID4gMCA/IDAuMyA6IDApO1xuICAgIHRoaXMuc2Nyb2xsT2Zmc2V0ID0gKHRoaXMuc2Nyb2xsT2Zmc2V0ICsgZHQgKiA1MiAqIGZsb3dTcGVlZCkgJSAyMDQ4O1xuXG4gICAgdGhpcy51cGRhdGVQYXJ0aWNsZXNBbmRDYWxsb3V0cyhkdCk7XG5cbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLnBhdXNlZCkge1xuICAgICAgdGhpcy51cGRhdGVSYmNzKGR0LCBmbG93U3BlZWQsIGZhbHNlKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICAvLyBBbGVydCB0aW1lciAmIGNvbWJvIGRlY2F5XG4gICAgaWYgKHRoaXMuYWxlcnRUaW1lciA+IDApIHRoaXMuYWxlcnRUaW1lciA9IE1hdGgubWF4KDAsIHRoaXMuYWxlcnRUaW1lciAtIGR0KTtcbiAgICBpZiAodGhpcy5sZWFrRmxhc2ggPiAwKSB0aGlzLmxlYWtGbGFzaCA9IE1hdGgubWF4KDAsIHRoaXMubGVha0ZsYXNoIC0gZHQgKiAyLjUpO1xuICAgIGlmICh0aGlzLnByZXNzdXJlV2FybkNvb2xkb3duID4gMCkgdGhpcy5wcmVzc3VyZVdhcm5Db29sZG93biA9IE1hdGgubWF4KDAsIHRoaXMucHJlc3N1cmVXYXJuQ29vbGRvd24gLSBkdCk7XG4gICAgaWYgKHRoaXMuY29tYm9UaW1lciA+IDApIHtcbiAgICAgIHRoaXMuY29tYm9UaW1lciAtPSBkdDtcbiAgICAgIGlmICh0aGlzLmNvbWJvVGltZXIgPD0gMCkgdGhpcy5jb21ibyA9IDE7XG4gICAgfVxuXG4gICAgLy8gUmVnZW5lcmF0ZSBBVFAgZW5lcmd5IHNtb290aGx5XG4gICAgY29uc3QgZW5lcmd5UmVnZW4gPSA2LjIgKyAodGhpcy5zaGlmdCA+IDIgPyAxLjAgOiAwKTtcbiAgICB0aGlzLmVuZXJneSA9IE1hdGgubWluKDEwMCwgdGhpcy5lbmVyZ3kgKyBlbmVyZ3lSZWdlbiAqIGR0KTtcblxuICAgIC8vIFNwYXduIGJyZWFjaGVzIGFjY29yZGluZyB0byBzaGlmdCBjYWRlbmNlXG4gICAgY29uc3QgbWF4Q29uY3VycmVudCA9IHRoaXMuc2hpZnQgPT09IDEgPyAxIDogdGhpcy5zaGlmdCA9PT0gMiA/IDIgOiBNYXRoLm1pbigzLCAyICsgTWF0aC5mbG9vcigodGhpcy5zaGlmdCAtIDIpIC8gMikpO1xuICAgIGNvbnN0IHJlbWFpbmluZ1RvU3Bhd24gPSB0aGlzLmJyZWFjaGVzVGFyZ2V0SW5TaGlmdCAtIHRoaXMuYnJlYWNoZXNIZWFsZWRJblNoaWZ0IC0gdGhpcy5icmVhY2hlcy5sZW5ndGg7XG4gICAgaWYgKHJlbWFpbmluZ1RvU3Bhd24gPiAwICYmIHRoaXMuYnJlYWNoZXMubGVuZ3RoIDwgbWF4Q29uY3VycmVudCkge1xuICAgICAgdGhpcy5uZXh0QnJlYWNoU3Bhd25JbiAtPSBkdDtcbiAgICAgIGlmICh0aGlzLm5leHRCcmVhY2hTcGF3bkluIDw9IDApIHtcbiAgICAgICAgdGhpcy5zcGF3bkJyZWFjaCgpO1xuICAgICAgICB0aGlzLm5leHRCcmVhY2hTcGF3bkluID0gTWF0aC5tYXgoNS41LCAxMC41IC0gdGhpcy5zaGlmdCAqIDAuOCk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gTWlkLXNoaWZ0IGRpc3J1cHRpb24gMTogQWRyZW5hbGluZSBzdXJnZXMgKFNoaWZ0IDIrKVxuICAgIGlmICh0aGlzLnNoaWZ0ID49IDIpIHtcbiAgICAgIGlmICh0aGlzLmFkcmVuYWxpbmVUaW1lciA+IDApIHtcbiAgICAgICAgdGhpcy5hZHJlbmFsaW5lVGltZXIgPSBNYXRoLm1heCgwLCB0aGlzLmFkcmVuYWxpbmVUaW1lciAtIGR0KTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMubmV4dEFkcmVuYWxpbmVJbiAtPSBkdDtcbiAgICAgICAgaWYgKHRoaXMubmV4dEFkcmVuYWxpbmVJbiA8PSAwKSB7XG4gICAgICAgICAgdGhpcy5hZHJlbmFsaW5lVGltZXIgPSA0LjU7XG4gICAgICAgICAgdGhpcy5uZXh0QWRyZW5hbGluZUluID0gTWF0aC5tYXgoMTUsIDI0IC0gdGhpcy5zaGlmdCAqIDEuNCk7XG4gICAgICAgICAgdGhpcy5zaG93QWxlcnQoJ0FEUkVOQUxJTkUgU1VSR0UhIEFJTSBFUlJBVElDJywgJ2RhbmdlcicsIDMuNCk7XG4gICAgICAgICAgdGhpcy5ldmVudHMucHVzaCh7IHR5cGU6ICdhZHJlbmFsaW5lJyB9KTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cblxuICAgIC8vIE1pZC1zaGlmdCBkaXNydXB0aW9uIDI6IE92ZXJ6ZWFsb3VzIFdCQyBwYXRyb2xzXG4gICAgaWYgKHRoaXMuc2hpZnQgPj0gMiB8fCB0aGlzLmJyZWFjaGVzSGVhbGVkSW5TaGlmdCA+PSAxKSB7XG4gICAgICB0aGlzLm5leHRXYmNJbiAtPSBkdDtcbiAgICAgIGlmICh0aGlzLm5leHRXYmNJbiA8PSAwICYmIHRoaXMud2Jjcy5sZW5ndGggPCAodGhpcy5zaGlmdCA+PSAzID8gMiA6IDEpICYmIHRoaXMuc3RyYW5kcy5sZW5ndGggPiAwKSB7XG4gICAgICAgIHRoaXMuc3Bhd25XYmMoKTtcbiAgICAgICAgdGhpcy5uZXh0V2JjSW4gPSBNYXRoLm1heCgxMCwgMTggLSB0aGlzLnNoaWZ0ICogMS4zKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBVcGRhdGUgYnJlYWNoZXMgKHJlZ2VuZXJhdGlvbiAmIGhlYWxlZCBzdGF0ZSlcbiAgICBsZXQgaGVhbGVkQ291bnQgPSAwO1xuICAgIGZvciAoY29uc3QgYiBvZiB0aGlzLmJyZWFjaGVzKSB7XG4gICAgICBpZiAoYi5zdGF0ZSA9PT0gJ3NlYWxlZCcpIHtcbiAgICAgICAgY29uc3QgcmVnZW5TcGVlZCA9IDAuMTM1ICsgTWF0aC5taW4oMC4wNSwgYi50cmlhbmdsZUNvdW50ICogMC4wMik7XG4gICAgICAgIGIucmVnZW5Qcm9ncmVzcyA9IE1hdGgubWluKDEsIGIucmVnZW5Qcm9ncmVzcyArIHJlZ2VuU3BlZWQgKiBkdCk7XG4gICAgICAgIGlmIChiLnJlZ2VuUHJvZ3Jlc3MgPj0gMSkge1xuICAgICAgICAgIGIuc3RhdGUgPSAnaGVhbGVkJztcbiAgICAgICAgICBmb3IgKGNvbnN0IHRyaSBvZiB0aGlzLnRyaWFuZ2xlcykge1xuICAgICAgICAgICAgaWYgKHRyaS5icmVhY2hJZCA9PT0gYi5pZCkgdHJpLmhlYWxlZCA9IHRydWU7XG4gICAgICAgICAgfVxuICAgICAgICAgIGNvbnN0IHdhbGxZID0gYi5zaWRlID09PSAndG9wJyA/IFRPUF9XQUxMX1kgOiBCT1RfV0FMTF9ZO1xuICAgICAgICAgIHRoaXMuYWRkQ2FsbG91dChiLngsIHdhbGxZICsgKGIuc2lkZSA9PT0gJ3RvcCcgPyAzMCA6IC0zMCksICdIRUFMRUQhIEFQUExZIFBMQVNNSU4nLCAnIzdjZmNlNScpO1xuICAgICAgICAgIHRoaXMuc2hvd0FsZXJ0KCdUSVNTVUUgSEVBTEVEIFx1MjAyMiBBUFBMWSBQTEFTTUlOIFtFIC8gUklHSFQtQ0xJQ0tdJywgJ3RlYWwnLCAzLjIpO1xuICAgICAgICAgIHRoaXMuZXZlbnRzLnB1c2goeyB0eXBlOiAnYm9udXMnLCB4OiBiLngsIHk6IHdhbGxZIH0pO1xuICAgICAgICB9XG4gICAgICB9IGVsc2UgaWYgKGIuc3RhdGUgPT09ICdoZWFsZWQnKSB7XG4gICAgICAgIGhlYWxlZENvdW50ICs9IDE7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gVXBkYXRlIEZpYnJpbiBzdHJhbmQgc3RyZXNzIGZyb20gc3lzdG9saWMgcHVsc2VcbiAgICB0aGlzLnVwZGF0ZVN0cmFuZHMoZHQpO1xuXG4gICAgLy8gVXBkYXRlIFJCQ3MgKGZsb3csIGxlYWssIGRlZmxlY3QpXG4gICAgdGhpcy51cGRhdGVSYmNzKGR0LCBmbG93U3BlZWQsIHRydWUpO1xuXG4gICAgLy8gVXBkYXRlIFJvZ3VlIENsb3RzICYgVmVzc2VsIFByZXNzdXJlXG4gICAgdGhpcy51cGRhdGVSb2d1ZUNsb3RzQW5kUHJlc3N1cmUoZHQsIGZsb3dTcGVlZCwgaGVhbGVkQ291bnQpO1xuXG4gICAgLy8gVXBkYXRlIFdCQyBwYXRyb2xzXG4gICAgdGhpcy51cGRhdGVXYmNzKGR0KTtcblxuICAgIC8vIENoZWNrIGxvc3MgY29uZGl0aW9uc1xuICAgIGlmICh0aGlzLmJsb29kVm9sdW1lIDw9IDApIHtcbiAgICAgIHRoaXMuYmxvb2RWb2x1bWUgPSAwO1xuICAgICAgdGhpcy50cmlnZ2VyR2FtZU92ZXIoJ0NyaXRpY2FsIGJsb29kIGxvc3MgZnJvbSB1bnNlYWxlZCB2YXNjdWxhciBicmVhY2hlcy4nKTtcbiAgICB9IGVsc2UgaWYgKHRoaXMucnVwdHVyZVRpbWVyID49IDEpIHtcbiAgICAgIHRoaXMudHJpZ2dlckdhbWVPdmVyKCdWZXNzZWwgcnVwdHVyZWQgdW5kZXIgZXh0cmVtZSBkb3duc3RyZWFtIGNsb3QgcHJlc3N1cmUhJyk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVTdHJhbmRzKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBwbGF0ZWxldE1hcCA9IG5ldyBNYXA8bnVtYmVyLCBQbGF0ZWxldD4oKTtcbiAgICBmb3IgKGNvbnN0IHAgb2YgdGhpcy5wbGF0ZWxldHMpIHBsYXRlbGV0TWFwLnNldChwLmlkLCBwKTtcblxuICAgIGNvbnN0IHNuYXBwZWQ6IEZpYnJpblN0cmFuZFtdID0gW107XG4gICAgZm9yIChjb25zdCBzIG9mIHRoaXMuc3RyYW5kcykge1xuICAgICAgY29uc3QgYnJlYWNoID0gdGhpcy5icmVhY2hlcy5maW5kKChiKSA9PiBiLmlkID09PSBzLmJyZWFjaElkKTtcbiAgICAgIGNvbnN0IGlzSGVhbGVkID0gYnJlYWNoPy5zdGF0ZSA9PT0gJ2hlYWxlZCc7XG4gICAgICBzLnZpYnJhdGlvbiA9IE1hdGgubWF4KDAsIHMudmlicmF0aW9uIC0gZHQgKiAyLjgpO1xuICAgICAgcy53YmNOaWJibGVkID0gTWF0aC5tYXgoMCwgcy53YmNOaWJibGVkIC0gZHQgKiAyLjUpO1xuXG4gICAgICBpZiAoIWlzSGVhbGVkKSB7XG4gICAgICAgIC8vIFN5c3RvbGljIHB1bHNlICsgcHJlc3N1cmUgc3RyZXNzOyB0cmlhbmd1bGF0ZWQgdHJ1c3NlcyByZXNpc3QgNDUlIG1vcmUhXG4gICAgICAgIGNvbnN0IHJlc2lzdGFuY2UgPSBzLnRyaWFuZ3VsYXRlZCA/IDAuNDggOiAxLjA7XG4gICAgICAgIGNvbnN0IHByZXNzdXJlTXVsdCA9IDAuNiArICh0aGlzLnByZXNzdXJlIC8gMTAwKSAqIDEuNDU7XG4gICAgICAgIGNvbnN0IGFkcmVuYWxpbmVNdWx0ID0gdGhpcy5hZHJlbmFsaW5lVGltZXIgPiAwID8gMS40NSA6IDEuMDtcbiAgICAgICAgY29uc3Qgd2VhciA9ICgwLjcgKyB0aGlzLnB1bHNlSW50ZW5zaXR5ICogMy44KSAqIHJlc2lzdGFuY2UgKiBwcmVzc3VyZU11bHQgKiBhZHJlbmFsaW5lTXVsdDtcbiAgICAgICAgcy5oZWFsdGggLT0gd2VhciAqIGR0O1xuICAgICAgICBzLnRlbnNpb24gPSBNYXRoLm1pbigxLCAoMSAtIHMuaGVhbHRoIC8gcy5tYXhIZWFsdGgpICogMC44NSArIHRoaXMucHVsc2VJbnRlbnNpdHkgKiAwLjI1KTtcbiAgICAgICAgaWYgKHMuaGVhbHRoIDw9IDApIHtcbiAgICAgICAgICBzbmFwcGVkLnB1c2gocyk7XG4gICAgICAgIH1cbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHMudGVuc2lvbiA9IDAuMDg7XG4gICAgICB9XG4gICAgfVxuXG4gICAgaWYgKHNuYXBwZWQubGVuZ3RoID4gMCkge1xuICAgICAgY29uc3Qgc25hcHBlZElkcyA9IG5ldyBTZXQoc25hcHBlZC5tYXAoKHMpID0+IHMuaWQpKTtcbiAgICAgIHRoaXMuc3RyYW5kcyA9IHRoaXMuc3RyYW5kcy5maWx0ZXIoKHMpID0+ICFzbmFwcGVkSWRzLmhhcyhzLmlkKSk7XG4gICAgICBmb3IgKGNvbnN0IHMgb2Ygc25hcHBlZCkge1xuICAgICAgICBjb25zdCBwYSA9IHBsYXRlbGV0TWFwLmdldChzLmFJZCk7XG4gICAgICAgIGNvbnN0IHBiID0gcGxhdGVsZXRNYXAuZ2V0KHMuYklkKTtcbiAgICAgICAgaWYgKHBhICYmIHBiKSB7XG4gICAgICAgICAgY29uc3QgbXggPSAocGEueCArIHBiLngpICogMC41O1xuICAgICAgICAgIGNvbnN0IG15ID0gKHBhLnkgKyBwYi55KSAqIDAuNTtcbiAgICAgICAgICB0aGlzLnNwYXduUGFydGljbGVzKG14LCBteSwgMTYsIDB4ZmY1YTVmLCAxMzApO1xuICAgICAgICAgIHRoaXMuYWRkQ2FsbG91dChteCwgbXkgLSAxMCwgJ1NUUkFORCBTTkFQUEVEIScsICcjZmY3Njc1Jyk7XG4gICAgICAgICAgdGhpcy5ldmVudHMucHVzaCh7IHR5cGU6ICdzbmFwJywgeDogbXgsIHk6IG15IH0pO1xuICAgICAgICAgIC8vIFNwYXduIGEgcm9ndWUgY2xvdCBkcmlmdGluZyBkb3duc3RyZWFtIVxuICAgICAgICAgIHRoaXMuc3Bhd25Sb2d1ZUNsb3QobXgsIE1hdGgubWF4KFRPUF9XQUxMX1kgKyAzNSwgTWF0aC5taW4oQk9UX1dBTExfWSAtIDM1LCBteSkpKTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgICAgdGhpcy5yZWNvbXB1dGVUcnVzc2VzKCk7XG4gICAgfVxuICB9XG5cbiAgc3Bhd25Sb2d1ZUNsb3QoeDogbnVtYmVyLCB5OiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5yb2d1ZUNsb3RzLmxlbmd0aCA+PSA0KSByZXR1cm47XG4gICAgdGhpcy5yb2d1ZUNsb3RzLnB1c2goe1xuICAgICAgaWQ6IHRoaXMubmV4dElkKyssXG4gICAgICB4LFxuICAgICAgeSxcbiAgICAgIHZ4OiB0aGlzLnJhbmRSYW5nZSg2OCwgOTIpLFxuICAgICAgdnk6IChXT1JMRF9IICogMC41IC0geSkgKiAwLjI1LFxuICAgICAgcmFkaXVzOiAyNixcbiAgICAgIGhwOiAyLFxuICAgICAgbWF4SHA6IDIsXG4gICAgICBsb2RnZWQ6IGZhbHNlLFxuICAgICAgYW5nbGU6IHRoaXMucmFuZFJhbmdlKDAsIE1hdGguUEkgKiAyKSxcbiAgICAgIGhpdEZsYXNoOiAwLFxuICAgIH0pO1xuICAgIHRoaXMuc2hvd0FsZXJ0KCdST0dVRSBDTE9UIERSSUZUSU5HISBDTElDSyBUTyBCUkVBSyBVUCcsICdkYW5nZXInLCAyLjYpO1xuICB9XG5cbiAgcHJpdmF0ZSBzcGF3bldiYygpOiB2b2lkIHtcbiAgICBjb25zdCB5ID0gdGhpcy5yYW5kUmFuZ2UoVE9QX1dBTExfWSArIDYwLCBCT1RfV0FMTF9ZIC0gNjApO1xuICAgIHRoaXMud2Jjcy5wdXNoKHtcbiAgICAgIGlkOiB0aGlzLm5leHRJZCsrLFxuICAgICAgeDogLTQwLFxuICAgICAgeSxcbiAgICAgIHZ4OiA3MixcbiAgICAgIHZ5OiAwLFxuICAgICAgcmFkaXVzOiAyOCxcbiAgICAgIHRhcmdldFN0cmFuZElkOiBudWxsLFxuICAgICAgc2hvb2VkVGltZXI6IDAsXG4gICAgICB3b2JibGVQaGFzZTogdGhpcy5yYW5kUmFuZ2UoMCwgTWF0aC5QSSAqIDIpLFxuICAgICAgaGl0Rmxhc2g6IDAsXG4gICAgfSk7XG4gICAgdGhpcy5zaG93QWxlcnQoJ1dISVRFIEJMT09EIENFTEwgUEFUUk9MIFx1MjAyMiBDTElDSyBUTyBTSE9PIScsICdub3JtYWwnLCAyLjUpO1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVSYmNzKGR0OiBudW1iZXIsIGZsb3dTcGVlZDogbnVtYmVyLCBpbnRlcmFjdGl2ZTogYm9vbGVhbik6IHZvaWQge1xuICAgIGNvbnN0IHBsYXRlbGV0TWFwID0gbmV3IE1hcDxudW1iZXIsIFBsYXRlbGV0PigpO1xuICAgIGlmIChpbnRlcmFjdGl2ZSkge1xuICAgICAgZm9yIChjb25zdCBwIG9mIHRoaXMucGxhdGVsZXRzKSBwbGF0ZWxldE1hcC5zZXQocC5pZCwgcCk7XG4gICAgfVxuXG4gICAgZm9yIChjb25zdCByIG9mIHRoaXMucmJjcykge1xuICAgICAgci5hbmdsZSArPSByLnNwaW4gKiBkdDtcbiAgICAgIGNvbnN0IHByZXZYID0gci54O1xuICAgICAgY29uc3QgcHJldlkgPSByLnk7XG5cbiAgICAgIC8vIEJhc2UgbGFtaW5hciBmbG93ICsgaGVhcnRiZWF0IHN1cmdlXG4gICAgICByLnggKz0gci52eCAqIGZsb3dTcGVlZCAqIGR0O1xuICAgICAgci55ICs9IHIudnkgKiBkdDtcblxuICAgICAgaWYgKGludGVyYWN0aXZlKSB7XG4gICAgICAgIC8vIENoZWNrIHByb3hpbWl0eSB0byBvcGVuIGJyZWFjaGVzXG4gICAgICAgIGxldCBwdWxsZWQgPSBmYWxzZTtcbiAgICAgICAgZm9yIChjb25zdCBiIG9mIHRoaXMuYnJlYWNoZXMpIHtcbiAgICAgICAgICBpZiAoYi5zdGF0ZSAhPT0gJ29wZW4nKSBjb250aW51ZTtcbiAgICAgICAgICBjb25zdCB3YWxsWSA9IGIuc2lkZSA9PT0gJ3RvcCcgPyBUT1BfV0FMTF9ZIDogQk9UX1dBTExfWTtcbiAgICAgICAgICBjb25zdCBkeCA9IE1hdGguYWJzKHIueCAtIGIueCk7XG4gICAgICAgICAgY29uc3QgZHkgPSBNYXRoLmFicyhyLnkgLSB3YWxsWSk7XG4gICAgICAgICAgaWYgKGR4IDwgYi53aWR0aCAqIDAuNTIgJiYgZHkgPCAxNTUpIHtcbiAgICAgICAgICAgIGNvbnN0IHN1Y3Rpb24gPSAoMSAtIGR5IC8gMTU1KSAqICgxIC0gYi5zZWFsQ292ZXJhZ2UgKiAwLjg4KSAqIDMyMDtcbiAgICAgICAgICAgIGNvbnN0IGRpciA9IGIuc2lkZSA9PT0gJ3RvcCcgPyAtMSA6IDE7XG4gICAgICAgICAgICByLnZ5ICs9IGRpciAqIHN1Y3Rpb24gKiBkdDtcbiAgICAgICAgICAgIHIubGVha2luZ0JyZWFjaElkID0gYi5pZDtcbiAgICAgICAgICAgIHB1bGxlZCA9IHRydWU7XG4gICAgICAgICAgICBicmVhaztcbiAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgICAgaWYgKCFwdWxsZWQpIHtcbiAgICAgICAgICAvLyBHZW50bGUgY2VudGVyaW5nIGJhY2sgaW50byBsdW1lblxuICAgICAgICAgIHIudnkgKj0gMC45NDtcbiAgICAgICAgICByLmxlYWtpbmdCcmVhY2hJZCA9IG51bGw7XG4gICAgICAgIH1cblxuICAgICAgICAvLyBEZWZsZWN0IG9mZiBGaWJyaW4gc3RyYW5kcyFcbiAgICAgICAgaWYgKHIubGVha2luZ0JyZWFjaElkICE9PSBudWxsKSB7XG4gICAgICAgICAgZm9yIChjb25zdCBzIG9mIHRoaXMuc3RyYW5kcykge1xuICAgICAgICAgICAgaWYgKHMuYnJlYWNoSWQgIT09IHIubGVha2luZ0JyZWFjaElkKSBjb250aW51ZTtcbiAgICAgICAgICAgIGNvbnN0IHBhID0gcGxhdGVsZXRNYXAuZ2V0KHMuYUlkKTtcbiAgICAgICAgICAgIGNvbnN0IHBiID0gcGxhdGVsZXRNYXAuZ2V0KHMuYklkKTtcbiAgICAgICAgICAgIGlmICghcGEgfHwgIXBiKSBjb250aW51ZTtcbiAgICAgICAgICAgIGNvbnN0IGQgPSBwb2ludFRvU2VnbWVudERpc3Qoci54LCByLnksIHBhLngsIHBhLnksIHBiLngsIHBiLnkpO1xuICAgICAgICAgICAgaWYgKGQgPCByLnJhZGl1cyArIDcpIHtcbiAgICAgICAgICAgICAgY29uc3QgYiA9IHRoaXMuYnJlYWNoZXMuZmluZCgoYnIpID0+IGJyLmlkID09PSBzLmJyZWFjaElkKTtcbiAgICAgICAgICAgICAgY29uc3QgYm91bmNlRGlyID0gYj8uc2lkZSA9PT0gJ3RvcCcgPyAxIDogLTE7XG4gICAgICAgICAgICAgIHIudnkgPSBib3VuY2VEaXIgKiBNYXRoLm1heCg5NSwgTWF0aC5hYnMoci52eSkgKiAwLjkpO1xuICAgICAgICAgICAgICByLnkgPSBwcmV2WSArIGJvdW5jZURpciAqIDY7XG4gICAgICAgICAgICAgIHMudmlicmF0aW9uID0gTWF0aC5taW4oMSwgcy52aWJyYXRpb24gKyAwLjU1KTtcbiAgICAgICAgICAgICAgcy5oZWFsdGggLT0gcy50cmlhbmd1bGF0ZWQgPyAwLjU1IDogMS4yNTtcbiAgICAgICAgICAgICAgYnJlYWs7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfVxuICAgICAgICB9XG5cbiAgICAgICAgLy8gV2FsbCBjb250YWlubWVudCB2cyBCcmVhY2ggZXNjYXBlXG4gICAgICAgIGlmIChyLnkgPCBUT1BfV0FMTF9ZICsgci5yYWRpdXMgKiAwLjYpIHtcbiAgICAgICAgICBjb25zdCBvcGVuVG9wID0gdGhpcy5icmVhY2hlcy5maW5kKFxuICAgICAgICAgICAgKGIpID0+IGIuc2lkZSA9PT0gJ3RvcCcgJiYgYi5zdGF0ZSA9PT0gJ29wZW4nICYmIE1hdGguYWJzKHIueCAtIGIueCkgPCBiLndpZHRoICogMC40NVxuICAgICAgICAgICk7XG4gICAgICAgICAgaWYgKG9wZW5Ub3ApIHtcbiAgICAgICAgICAgIGlmIChyLnkgPCBUT1BfV0FMTF9ZIC0gb3BlblRvcC5kZXB0aCkge1xuICAgICAgICAgICAgICAvLyBFc2NhcGVkISBCbG9vZCBsb3NzIVxuICAgICAgICAgICAgICB0aGlzLmJsb29kVm9sdW1lID0gTWF0aC5tYXgoMCwgdGhpcy5ibG9vZFZvbHVtZSAtIDIuNCk7XG4gICAgICAgICAgICAgIHRoaXMubGVha0ZsYXNoID0gMTtcbiAgICAgICAgICAgICAgdGhpcy5zcGF3blBhcnRpY2xlcyhyLngsIFRPUF9XQUxMX1kgLSBvcGVuVG9wLmRlcHRoICsgOCwgNSwgMHhmZjM4NGMsIDcwKTtcbiAgICAgICAgICAgICAgdGhpcy5yZXNwYXduUmJjKHIpO1xuICAgICAgICAgICAgICBjb250aW51ZTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgci55ID0gVE9QX1dBTExfWSArIHIucmFkaXVzICogMC42O1xuICAgICAgICAgICAgci52eSA9IE1hdGguYWJzKHIudnkpICogMC41O1xuICAgICAgICAgIH1cbiAgICAgICAgfSBlbHNlIGlmIChyLnkgPiBCT1RfV0FMTF9ZIC0gci5yYWRpdXMgKiAwLjYpIHtcbiAgICAgICAgICBjb25zdCBvcGVuQm90ID0gdGhpcy5icmVhY2hlcy5maW5kKFxuICAgICAgICAgICAgKGIpID0+IGIuc2lkZSA9PT0gJ2JvdHRvbScgJiYgYi5zdGF0ZSA9PT0gJ29wZW4nICYmIE1hdGguYWJzKHIueCAtIGIueCkgPCBiLndpZHRoICogMC40NVxuICAgICAgICAgICk7XG4gICAgICAgICAgaWYgKG9wZW5Cb3QpIHtcbiAgICAgICAgICAgIGlmIChyLnkgPiBCT1RfV0FMTF9ZICsgb3BlbkJvdC5kZXB0aCkge1xuICAgICAgICAgICAgICB0aGlzLmJsb29kVm9sdW1lID0gTWF0aC5tYXgoMCwgdGhpcy5ibG9vZFZvbHVtZSAtIDIuNCk7XG4gICAgICAgICAgICAgIHRoaXMubGVha0ZsYXNoID0gMTtcbiAgICAgICAgICAgICAgdGhpcy5zcGF3blBhcnRpY2xlcyhyLngsIEJPVF9XQUxMX1kgKyBvcGVuQm90LmRlcHRoIC0gOCwgNSwgMHhmZjM4NGMsIDcwKTtcbiAgICAgICAgICAgICAgdGhpcy5yZXNwYXduUmJjKHIpO1xuICAgICAgICAgICAgICBjb250aW51ZTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgci55ID0gQk9UX1dBTExfWSAtIHIucmFkaXVzICogMC42O1xuICAgICAgICAgICAgci52eSA9IC1NYXRoLmFicyhyLnZ5KSAqIDAuNTtcbiAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIC8vIFRpdGxlIHNjcmVlbiBnZW50bGUgd2F2ZVxuICAgICAgICByLnkgKz0gTWF0aC5zaW4odGhpcy50aW1lICogMiArIHIuaWQpICogMTQgKiBkdDtcbiAgICAgICAgci55ID0gTWF0aC5tYXgoVE9QX1dBTExfWSArIDI0LCBNYXRoLm1pbihCT1RfV0FMTF9ZIC0gMjQsIHIueSkpO1xuICAgICAgfVxuXG4gICAgICBpZiAoci54ID4gV09STERfVyArIDQwKSB7XG4gICAgICAgIHRoaXMucmVzcGF3blJiYyhyKTtcbiAgICAgIH0gZWxzZSBpZiAoTnVtYmVyLmlzTmFOKHIueCkgfHwgTnVtYmVyLmlzTmFOKHIueSkpIHtcbiAgICAgICAgci54ID0gcHJldlg7XG4gICAgICAgIHIueSA9IFdPUkxEX0ggKiAwLjU7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSByZXNwYXduUmJjKHI6IFJlZEJsb29kQ2VsbCk6IHZvaWQge1xuICAgIHIueCA9IC10aGlzLnJhbmRSYW5nZSgyMCwgNzUpO1xuICAgIHIueSA9IHRoaXMucmFuZFJhbmdlKFRPUF9XQUxMX1kgKyAyNiwgQk9UX1dBTExfWSAtIDI2KTtcbiAgICByLnZ5ID0gdGhpcy5yYW5kUmFuZ2UoLTEwLCAxMCk7XG4gICAgci5sZWFraW5nQnJlYWNoSWQgPSBudWxsO1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVSb2d1ZUNsb3RzQW5kUHJlc3N1cmUoZHQ6IG51bWJlciwgZmxvd1NwZWVkOiBudW1iZXIsIGhlYWxlZENvdW50OiBudW1iZXIpOiB2b2lkIHtcbiAgICBsZXQgbG9kZ2VkQ291bnQgPSAwO1xuICAgIGZvciAoY29uc3QgYyBvZiB0aGlzLnJvZ3VlQ2xvdHMpIHtcbiAgICAgIGMuaGl0Rmxhc2ggPSBNYXRoLm1heCgwLCBjLmhpdEZsYXNoIC0gZHQpO1xuICAgICAgaWYgKCFjLmxvZGdlZCkge1xuICAgICAgICBjLmFuZ2xlICs9IGR0ICogMS40O1xuICAgICAgICBjLnggKz0gYy52eCAqIGZsb3dTcGVlZCAqIGR0O1xuICAgICAgICBjLnkgKz0gYy52eSAqIGR0O1xuICAgICAgICBjLnkgKz0gKFdPUkxEX0ggKiAwLjUgLSBjLnkpICogMC41ICogZHQ7XG4gICAgICAgIGlmIChjLnggPj0gQ09OU1RSSUNUSU9OX1gpIHtcbiAgICAgICAgICBjLmxvZGdlZCA9IHRydWU7XG4gICAgICAgICAgYy54ID0gQ09OU1RSSUNUSU9OX1ggKyB0aGlzLnJhbmRSYW5nZSgtMTQsIDI0KTtcbiAgICAgICAgICB0aGlzLnNob3dBbGVydCgnRE9XTlNUUkVBTSBCTE9DS0FHRSEgUFJFU1NVUkUgU1BJS0lORyEnLCAnZGFuZ2VyJywgMy4wKTtcbiAgICAgICAgICB0aGlzLmV2ZW50cy5wdXNoKHsgdHlwZTogJ3B1bHNlX3dhcm4nIH0pO1xuICAgICAgICB9XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBsb2RnZWRDb3VudCArPSAxO1xuICAgICAgICBjLmFuZ2xlICs9IE1hdGguc2luKHRoaXMudGltZSAqIDE4KSAqIDAuMDQ7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gQ29tcHV0ZSB0YXJnZXQgYmFzZWxpbmUgcHJlc3N1cmVcbiAgICBjb25zdCBiYXNlUHJlc3N1cmUgPSAyMiArIHRoaXMuc2hpZnQgKiAzICsgKHRoaXMuYWRyZW5hbGluZVRpbWVyID4gMCA/IDE0IDogMCkgKyBoZWFsZWRDb3VudCAqIDc7XG4gICAgaWYgKGxvZGdlZENvdW50ID4gMCkge1xuICAgICAgdGhpcy5wcmVzc3VyZSA9IE1hdGgubWluKDEwMCwgdGhpcy5wcmVzc3VyZSArICgxMC41ICogbG9kZ2VkQ291bnQpICogZHQpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnByZXNzdXJlICs9IChiYXNlUHJlc3N1cmUgLSB0aGlzLnByZXNzdXJlKSAqIE1hdGgubWluKDEsIGR0ICogMS42KTtcbiAgICB9XG5cbiAgICAvLyBDcml0aWNhbCBwcmVzc3VyZSBydXB0dXJlIGNvdW50ZG93biArIGhlYXJ0YmVhdCB3YXJuaW5nXG4gICAgaWYgKHRoaXMucHJlc3N1cmUgPj0gNzggJiYgdGhpcy5wcmVzc3VyZVdhcm5Db29sZG93biA8PSAwKSB7XG4gICAgICB0aGlzLmV2ZW50cy5wdXNoKHsgdHlwZTogJ3B1bHNlX3dhcm4nIH0pO1xuICAgICAgdGhpcy5wcmVzc3VyZVdhcm5Db29sZG93biA9IDEuMDU7XG4gICAgfVxuXG4gICAgaWYgKHRoaXMucHJlc3N1cmUgPj0gOTYpIHtcbiAgICAgIHRoaXMucnVwdHVyZVRpbWVyID0gTWF0aC5taW4oMSwgdGhpcy5ydXB0dXJlVGltZXIgKyBkdCAqIDAuMjgpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnJ1cHR1cmVUaW1lciA9IE1hdGgubWF4KDAsIHRoaXMucnVwdHVyZVRpbWVyIC0gZHQgKiAwLjQ1KTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZVdiY3MoZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IHBsYXRlbGV0TWFwID0gbmV3IE1hcDxudW1iZXIsIFBsYXRlbGV0PigpO1xuICAgIGZvciAoY29uc3QgcCBvZiB0aGlzLnBsYXRlbGV0cykgcGxhdGVsZXRNYXAuc2V0KHAuaWQsIHApO1xuXG4gICAgZm9yIChsZXQgaSA9IHRoaXMud2Jjcy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3QgdyA9IHRoaXMud2Jjc1tpXTtcbiAgICAgIHcud29iYmxlUGhhc2UgKz0gZHQgKiA0LjU7XG4gICAgICB3LmhpdEZsYXNoID0gTWF0aC5tYXgoMCwgdy5oaXRGbGFzaCAtIGR0KTtcblxuICAgICAgaWYgKHcuc2hvb2VkVGltZXIgPiAwKSB7XG4gICAgICAgIHcuc2hvb2VkVGltZXIgLT0gZHQ7XG4gICAgICAgIHcueCArPSB3LnZ4ICogZHQ7XG4gICAgICAgIHcueSArPSB3LnZ5ICogZHQ7XG4gICAgICAgIHcudnggKj0gMC45NztcbiAgICAgICAgdy52eSAqPSAwLjk2O1xuICAgICAgICBpZiAody54ID4gV09STERfVyArIDcwIHx8IHcueSA8IC02MCB8fCB3LnkgPiBXT1JMRF9IICsgNjApIHtcbiAgICAgICAgICB0aGlzLndiY3Muc3BsaWNlKGksIDEpO1xuICAgICAgICB9XG4gICAgICAgIGNvbnRpbnVlO1xuICAgICAgfVxuXG4gICAgICAvLyBTZWVrIG5lYXJlc3QgYWN0aXZlIGZpYnJpbiBzdHJhbmRcbiAgICAgIGxldCB0YXJnZXQ6IEZpYnJpblN0cmFuZCB8IG51bGwgPSBudWxsO1xuICAgICAgbGV0IHRhcmdldFggPSBXT1JMRF9XICsgMTIwO1xuICAgICAgbGV0IHRhcmdldFkgPSB3Lnk7XG4gICAgICBsZXQgYmVzdERpc3QgPSBJbmZpbml0eTtcblxuICAgICAgZm9yIChjb25zdCBzIG9mIHRoaXMuc3RyYW5kcykge1xuICAgICAgICBjb25zdCBwYSA9IHBsYXRlbGV0TWFwLmdldChzLmFJZCk7XG4gICAgICAgIGNvbnN0IHBiID0gcGxhdGVsZXRNYXAuZ2V0KHMuYklkKTtcbiAgICAgICAgaWYgKCFwYSB8fCAhcGIpIGNvbnRpbnVlO1xuICAgICAgICBjb25zdCBteCA9IChwYS54ICsgcGIueCkgKiAwLjU7XG4gICAgICAgIGNvbnN0IG15ID0gKHBhLnkgKyBwYi55KSAqIDAuNTtcbiAgICAgICAgY29uc3QgZCA9IE1hdGguaHlwb3QobXggLSB3LngsIG15IC0gdy55KTtcbiAgICAgICAgaWYgKGQgPCBiZXN0RGlzdCkge1xuICAgICAgICAgIGJlc3REaXN0ID0gZDtcbiAgICAgICAgICB0YXJnZXQgPSBzO1xuICAgICAgICAgIHRhcmdldFggPSBteDtcbiAgICAgICAgICB0YXJnZXRZID0gbXk7XG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgaWYgKHRhcmdldCkge1xuICAgICAgICB3LnRhcmdldFN0cmFuZElkID0gdGFyZ2V0LmlkO1xuICAgICAgICBjb25zdCBkeCA9IHRhcmdldFggLSB3Lng7XG4gICAgICAgIGNvbnN0IGR5ID0gdGFyZ2V0WSAtIHcueTtcbiAgICAgICAgY29uc3QgZGlzdCA9IE1hdGguaHlwb3QoZHgsIGR5KTtcbiAgICAgICAgaWYgKGRpc3QgPiAzNCkge1xuICAgICAgICAgIGNvbnN0IHNwZWVkID0gNzg7XG4gICAgICAgICAgdy52eCArPSAoKGR4IC8gZGlzdCkgKiBzcGVlZCAtIHcudngpICogTWF0aC5taW4oMSwgZHQgKiAzLjUpO1xuICAgICAgICAgIHcudnkgKz0gKChkeSAvIGRpc3QpICogc3BlZWQgLSB3LnZ5KSAqIE1hdGgubWluKDEsIGR0ICogMy41KTtcbiAgICAgICAgICB3LnggKz0gdy52eCAqIGR0O1xuICAgICAgICAgIHcueSArPSB3LnZ5ICogZHQ7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgLy8gTmliYmxpbmcgc2NhZmZvbGRpbmchXG4gICAgICAgICAgdGFyZ2V0LmhlYWx0aCAtPSAxOCAqIGR0O1xuICAgICAgICAgIHRhcmdldC53YmNOaWJibGVkID0gMTtcbiAgICAgICAgICB0YXJnZXQudmlicmF0aW9uID0gMC44NTtcbiAgICAgICAgICB3LnggKz0gTWF0aC5zaW4ody53b2JibGVQaGFzZSAqIDIpICogMTQgKiBkdDtcbiAgICAgICAgICB3LnkgKz0gTWF0aC5jb3Mody53b2JibGVQaGFzZSAqIDIpICogMTQgKiBkdDtcbiAgICAgICAgfVxuICAgICAgfSBlbHNlIHtcbiAgICAgICAgLy8gRHJpZnQgZG93bnN0cmVhbSBwZWFjZWZ1bGx5XG4gICAgICAgIHcueCArPSA4NSAqIGR0O1xuICAgICAgICB3LnkgKz0gTWF0aC5zaW4ody53b2JibGVQaGFzZSkgKiAyMCAqIGR0O1xuICAgICAgfVxuXG4gICAgICBpZiAody54ID4gV09STERfVyArIDgwKSB7XG4gICAgICAgIHRoaXMud2Jjcy5zcGxpY2UoaSwgMSk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVQYXJ0aWNsZXNBbmRDYWxsb3V0cyhkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgZm9yIChsZXQgaSA9IHRoaXMucGFydGljbGVzLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCBwID0gdGhpcy5wYXJ0aWNsZXNbaV07XG4gICAgICBwLnggKz0gcC52eCAqIGR0O1xuICAgICAgcC55ICs9IHAudnkgKiBkdDtcbiAgICAgIHAudnggKj0gMC45NDtcbiAgICAgIHAudnkgKj0gMC45NDtcbiAgICAgIHAubGlmZSAtPSBkdDtcbiAgICAgIGlmIChwLmxpZmUgPD0gMCkgdGhpcy5wYXJ0aWNsZXMuc3BsaWNlKGksIDEpO1xuICAgIH1cblxuICAgIGZvciAobGV0IGkgPSB0aGlzLmNhbGxvdXRzLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCBjID0gdGhpcy5jYWxsb3V0c1tpXTtcbiAgICAgIGMueSAtPSAyOCAqIGR0O1xuICAgICAgYy5saWZlIC09IGR0O1xuICAgICAgaWYgKGMubGlmZSA8PSAwKSB0aGlzLmNhbGxvdXRzLnNwbGljZShpLCAxKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHRyaWdnZXJHYW1lT3ZlcihyZWFzb246IHN0cmluZyk6IHZvaWQge1xuICAgIHRoaXMuc2NyZWVuID0gJ2dhbWVvdmVyJztcbiAgICB0aGlzLmdhbWVPdmVyUmVhc29uID0gcmVhc29uO1xuICAgIHRoaXMuZXZlbnRzLnB1c2goeyB0eXBlOiAnZ2FtZW92ZXInIH0pO1xuICB9XG5cbiAgY29uc3VtZUV2ZW50cygpOiBTaW1FdmVudFtdIHtcbiAgICBpZiAodGhpcy5ldmVudHMubGVuZ3RoID09PSAwKSByZXR1cm4gW107XG4gICAgY29uc3QgY29weSA9IHRoaXMuZXZlbnRzO1xuICAgIHRoaXMuZXZlbnRzID0gW107XG4gICAgcmV0dXJuIGNvcHk7XG4gIH1cblxuICBnZXRDb250ZXh0dWFsSGludChpc1RvdWNoOiBib29sZWFuKTogc3RyaW5nIHtcbiAgICBjb25zdCB0YXBWZXJiID0gaXNUb3VjaCA/ICdUYXAnIDogJ0NsaWNrJztcbiAgICBjb25zdCBoYXNMb2RnZWRDbG90ID0gdGhpcy5yb2d1ZUNsb3RzLnNvbWUoKGMpID0+IGMubG9kZ2VkKTtcbiAgICBpZiAoaGFzTG9kZ2VkQ2xvdCkge1xuICAgICAgcmV0dXJuIGBVUkdFTlQ6ICR7dGFwVmVyYn0gdGhlIGxvZGdlZCBSb2d1ZSBDbG90IG9uIHRoZSByaWdodCB0byByZWxpZXZlIHByZXNzdXJlIWA7XG4gICAgfVxuICAgIGlmICh0aGlzLnJvZ3VlQ2xvdHMubGVuZ3RoID4gMCkge1xuICAgICAgcmV0dXJuIGAke3RhcFZlcmJ9IHRoZSBkcmlmdGluZyBSb2d1ZSBDbG90IGJlZm9yZSBpdCBibG9ja3MgdGhlIGRvd25zdHJlYW0gdmVzc2VsIWA7XG4gICAgfVxuICAgIGlmICh0aGlzLndiY3MubGVuZ3RoID4gMCkge1xuICAgICAgcmV0dXJuIGBPdmVyemVhbG91cyBXQkMgcGF0cm9sbGluZyEgJHt0YXBWZXJifSBpdCB0byBzaG9vIGl0IGF3YXkgZnJvbSB5b3VyIEZpYnJpbiBtZXNoLmA7XG4gICAgfVxuICAgIGNvbnN0IGhhc0hlYWxlZCA9IHRoaXMuYnJlYWNoZXMuc29tZSgoYikgPT4gYi5zdGF0ZSA9PT0gJ2hlYWxlZCcpO1xuICAgIGlmIChoYXNIZWFsZWQpIHtcbiAgICAgIHJldHVybiBpc1RvdWNoXG4gICAgICAgID8gJ1Rpc3N1ZSBoZWFsZWQhIFN3aXRjaCB0byBQTEFTTUlOIGFuZCB0YXAgdGhlIGdsb3dpbmcgdGVhbCBwYXRjaCB0byBkaXNzb2x2ZSBpdC4nXG4gICAgICAgIDogJ1Rpc3N1ZSBoZWFsZWQhIFByZXNzIFtFXSBvciBSaWdodC1DbGljayB0aGUgZ2xvd2luZyB0ZWFsIHBhdGNoIHRvIGRpc3NvbHZlIHdpdGggUGxhc21pbi4nO1xuICAgIH1cbiAgICBjb25zdCBvcGVuID0gdGhpcy5icmVhY2hlcy5maW5kKChiKSA9PiBiLnN0YXRlID09PSAnb3BlbicpO1xuICAgIGlmIChvcGVuKSB7XG4gICAgICBpZiAodGhpcy5zdHJhbmRzLmxlbmd0aCA9PT0gMCkge1xuICAgICAgICByZXR1cm4gYERyYWcgYmV0d2VlbiBnb2xkZW4gUGxhdGVsZXRzXHUyMDE0b3IgJHt0YXBWZXJiLnRvTG93ZXJDYXNlKCl9IGJyZWFjaCBlZGdlcyB0byBhbmNob3IgbW9yZVx1MjAxNHRvIHdlYXZlIEZpYnJpbiFgO1xuICAgICAgfVxuICAgICAgaWYgKG9wZW4udHJpYW5nbGVDb3VudCA9PT0gMCkge1xuICAgICAgICByZXR1cm4gJ1RyaWFuZ3VsYXRlIDMgRmlicmluIHN0cmFuZHMgYWNyb3NzIHRoZSBicmVhY2ggdG8gbG9jayBhIHJlaW5mb3JjZWQgVHJ1c3MhJztcbiAgICAgIH1cbiAgICAgIHJldHVybiBgV2VhdmUgbW9yZSBGaWJyaW4gYWNyb3NzIHRoZSBicmVhY2ggKCR7TWF0aC5yb3VuZChvcGVuLnNlYWxDb3ZlcmFnZSAqIDEwMCl9JSBzZWFsZWQpIHRvIHN0b3AgYmxvb2QgbG9zcy5gO1xuICAgIH1cbiAgICByZXR1cm4gJ0JyZWFjaCBzZWFsZWQhIFdhdGNoIGVuZG90aGVsaWFsIHRpc3N1ZSByZWdlbmVyYXRlLCB0aGVuIGRpc3NvbHZlIHdpdGggUGxhc21pbi4nO1xuICB9XG5cbiAgZ2V0SHVkU25hcHNob3QoaXNUb3VjaDogYm9vbGVhbik6IEh1ZFNuYXBzaG90IHtcbiAgICByZXR1cm4ge1xuICAgICAgc2NyZWVuOiB0aGlzLnNjcmVlbixcbiAgICAgIHBhdXNlZDogdGhpcy5wYXVzZWQsXG4gICAgICB0b29sOiB0aGlzLnRvb2wsXG4gICAgICBibG9vZFZvbHVtZTogdGhpcy5ibG9vZFZvbHVtZSxcbiAgICAgIHByZXNzdXJlOiB0aGlzLnByZXNzdXJlLFxuICAgICAgcnVwdHVyZVRpbWVyOiB0aGlzLnJ1cHR1cmVUaW1lcixcbiAgICAgIGVuZXJneTogdGhpcy5lbmVyZ3ksXG4gICAgICBzY29yZTogdGhpcy5zY29yZSxcbiAgICAgIGhpZ2hTY29yZTogdGhpcy5oaWdoU2NvcmUsXG4gICAgICBzaGlmdDogdGhpcy5zaGlmdCxcbiAgICAgIGJlc3RTaGlmdDogdGhpcy5iZXN0U2hpZnQsXG4gICAgICBicmVhY2hlc0hlYWxlZEluU2hpZnQ6IHRoaXMuYnJlYWNoZXNIZWFsZWRJblNoaWZ0LFxuICAgICAgYnJlYWNoZXNUYXJnZXRJblNoaWZ0OiB0aGlzLmJyZWFjaGVzVGFyZ2V0SW5TaGlmdCxcbiAgICAgIHRvdGFsQnJlYWNoZXNIZWFsZWQ6IHRoaXMudG90YWxCcmVhY2hlc0hlYWxlZCxcbiAgICAgIHNoaWZ0c0NsZWFyZWQ6IHRoaXMuc2hpZnRzQ2xlYXJlZCxcbiAgICAgIGNvbWJvOiB0aGlzLmNvbWJvLFxuICAgICAgYWRyZW5hbGluZUFjdGl2ZTogdGhpcy5hZHJlbmFsaW5lVGltZXIgPiAwLFxuICAgICAgaGFzSGVhbGVkQnJlYWNoOiB0aGlzLmJyZWFjaGVzLnNvbWUoKGIpID0+IGIuc3RhdGUgPT09ICdoZWFsZWQnKSxcbiAgICAgIGhhc1JvZ3VlQ2xvdDogdGhpcy5yb2d1ZUNsb3RzLmxlbmd0aCA+IDAsXG4gICAgICBoYXNXYmM6IHRoaXMud2Jjcy5sZW5ndGggPiAwLFxuICAgICAgYWxlcnRUZXh0OiB0aGlzLmFsZXJ0VGltZXIgPiAwID8gdGhpcy5hbGVydFRleHQgOiAnJyxcbiAgICAgIGFsZXJ0S2luZDogdGhpcy5hbGVydEtpbmQsXG4gICAgICBoaW50VGV4dDogdGhpcy5nZXRDb250ZXh0dWFsSGludChpc1RvdWNoKSxcbiAgICAgIGdhbWVPdmVyUmVhc29uOiB0aGlzLmdhbWVPdmVyUmVhc29uLFxuICAgIH07XG4gIH1cbn1cblxuZnVuY3Rpb24gcG9pbnRUb1NlZ21lbnREaXN0KHB4OiBudW1iZXIsIHB5OiBudW1iZXIsIGF4OiBudW1iZXIsIGF5OiBudW1iZXIsIGJ4OiBudW1iZXIsIGJ5OiBudW1iZXIpOiBudW1iZXIge1xuICBjb25zdCBkeCA9IGJ4IC0gYXg7XG4gIGNvbnN0IGR5ID0gYnkgLSBheTtcbiAgY29uc3QgbGVuU3EgPSBkeCAqIGR4ICsgZHkgKiBkeTtcbiAgaWYgKGxlblNxIDwgMWUtNCkgcmV0dXJuIE1hdGguaHlwb3QocHggLSBheCwgcHkgLSBheSk7XG4gIGNvbnN0IHQgPSBNYXRoLm1heCgwLCBNYXRoLm1pbigxLCAoKHB4IC0gYXgpICogZHggKyAocHkgLSBheSkgKiBkeSkgLyBsZW5TcSkpO1xuICByZXR1cm4gTWF0aC5oeXBvdChweCAtIChheCArIHQgKiBkeCksIHB5IC0gKGF5ICsgdCAqIGR5KSk7XG59XG4iLCAiaW1wb3J0IHR5cGUgeyBWYXNjdWxhclNjZW5lIH0gZnJvbSAnLi4vc2NlbmVzL1Zhc2N1bGFyU2NlbmUnO1xuaW1wb3J0IHR5cGUgeyBIdWRTbmFwc2hvdCB9IGZyb20gJy4uL3R5cGVzJztcblxuZXhwb3J0IGNsYXNzIEh1ZENvbnRyb2xsZXIge1xuICBwcml2YXRlIGh1ZExheWVyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1sYXllcicpITtcbiAgcHJpdmF0ZSB0aXRsZU92ZXJsYXkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndGl0bGUtb3ZlcmxheScpITtcbiAgcHJpdmF0ZSBoZWxwT3ZlcmxheSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdoZWxwLW92ZXJsYXknKSE7XG4gIHByaXZhdGUgZ2FtZW92ZXJPdmVybGF5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2dhbWVvdmVyLW92ZXJsYXknKSE7XG5cbiAgcHJpdmF0ZSBwaWxsQmxvb2QgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncGlsbC1ibG9vZCcpITtcbiAgcHJpdmF0ZSBwaWxsUHJlc3N1cmUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncGlsbC1wcmVzc3VyZScpITtcbiAgcHJpdmF0ZSB2YWxCbG9vZCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd2YWwtYmxvb2QnKSE7XG4gIHByaXZhdGUgYmFyQmxvb2QgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYmFyLWJsb29kJykhO1xuICBwcml2YXRlIHZhbFByZXNzdXJlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3ZhbC1wcmVzc3VyZScpITtcbiAgcHJpdmF0ZSBiYXJQcmVzc3VyZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdiYXItcHJlc3N1cmUnKSE7XG4gIHByaXZhdGUgdmFsRW5lcmd5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3ZhbC1lbmVyZ3knKSE7XG4gIHByaXZhdGUgYmFyRW5lcmd5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2Jhci1lbmVyZ3knKSE7XG5cbiAgcHJpdmF0ZSB2YWxTaGlmdCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd2YWwtc2hpZnQnKSE7XG4gIHByaXZhdGUgdmFsU2NvcmUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndmFsLXNjb3JlJykhO1xuICBwcml2YXRlIGFsZXJ0QmFubmVyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2FsZXJ0LWJhbm5lcicpITtcbiAgcHJpdmF0ZSBodWRIaW50ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1oaW50JykhO1xuXG4gIHByaXZhdGUgYnRuU3RhcnQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXN0YXJ0JykhO1xuICBwcml2YXRlIGJ0blJlc3VtZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tcmVzdW1lJykhO1xuICBwcml2YXRlIGJ0blJlc3RhcnRQYXVzZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tcmVzdGFydC1wYXVzZScpITtcbiAgcHJpdmF0ZSBidG5QbGF5QWdhaW4gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXBsYXktYWdhaW4nKSE7XG4gIHByaXZhdGUgYnRuSGVscCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4taGVscCcpITtcbiAgcHJpdmF0ZSBidG5NdXRlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1tdXRlJykhO1xuICBwcml2YXRlIGJ0blRvb2xXZWF2ZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tdG9vbC13ZWF2ZScpITtcbiAgcHJpdmF0ZSBidG5Ub29sUGxhc21pbiA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tdG9vbC1wbGFzbWluJykhO1xuICBwcml2YXRlIGxibFRvb2xXZWF2ZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdsYmwtdG9vbC13ZWF2ZScpITtcbiAgcHJpdmF0ZSBsYmxUb29sUGxhc21pbiA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdsYmwtdG9vbC1wbGFzbWluJykhO1xuXG4gIHByaXZhdGUgdGl0bGVSZWNvcmQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndGl0bGUtcmVjb3JkJykhO1xuICBwcml2YXRlIGdhbWVvdmVyUmVhc29uID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2dhbWVvdmVyLXJlYXNvbicpITtcbiAgcHJpdmF0ZSBvdmVyU2NvcmUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnb3Zlci1zY29yZScpITtcbiAgcHJpdmF0ZSBvdmVyU2hpZnRzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ292ZXItc2hpZnRzJykhO1xuICBwcml2YXRlIG92ZXJIZWFsZWQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnb3Zlci1oZWFsZWQnKSE7XG4gIHByaXZhdGUgb3ZlclJlY29yZCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdvdmVyLXJlY29yZCcpITtcblxuICBwcml2YXRlIHNjZW5lOiBWYXNjdWxhclNjZW5lO1xuICBwcml2YXRlIGlzQ29hcnNlID0gd2luZG93Lm1hdGNoTWVkaWE/LignKHBvaW50ZXI6IGNvYXJzZSknKS5tYXRjaGVzID8/IGZhbHNlO1xuXG4gIGNvbnN0cnVjdG9yKHNjZW5lOiBWYXNjdWxhclNjZW5lKSB7XG4gICAgdGhpcy5zY2VuZSA9IHNjZW5lO1xuICAgIHRoaXMuYXBwbHlEZXZpY2VDb3B5KCk7XG4gICAgdGhpcy5iaW5kQ29udHJvbHMoKTtcbiAgfVxuXG4gIHByaXZhdGUgYXBwbHlEZXZpY2VDb3B5KCk6IHZvaWQge1xuICAgIGlmICghdGhpcy5pc0NvYXJzZSkgcmV0dXJuO1xuICAgIHRoaXMubGJsVG9vbFdlYXZlLnRleHRDb250ZW50ID0gJ1dFQVZFJztcbiAgICB0aGlzLmxibFRvb2xQbGFzbWluLnRleHRDb250ZW50ID0gJ1BMQVNNSU4nO1xuICAgIGNvbnN0IHN0ZXAxID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NvcHktc3RlcC0xJyk7XG4gICAgY29uc3Qgc3RlcDIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY29weS1zdGVwLTInKTtcbiAgICBjb25zdCBzdGVwMyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjb3B5LXN0ZXAtMycpO1xuICAgIGlmIChzdGVwMSkgc3RlcDEudGV4dENvbnRlbnQgPSAnVGFwIGJyZWFjaCB3YWxscyB0byBhbmNob3IgUGxhdGVsZXRzLCB0aGVuIGRyYWcgYmV0d2VlbiB0aGVtIHRvIHdlYXZlIEZpYnJpbiByb3Blcy4gVHJpYW5nbGVzIGxvY2sgaW50byByZWluZm9yY2VkIHRydXNzZXMhJztcbiAgICBpZiAoc3RlcDIpIHN0ZXAyLnRleHRDb250ZW50ID0gJ1RhcCBkcmlmdGluZyBSb2d1ZSBDbG90cyBiZWZvcmUgdGhleSBqYW0gZG93bnN0cmVhbSBhbmQgc3Bpa2UgcHJlc3N1cmUuIFRhcCBtZWRkbGluZyBXaGl0ZSBCbG9vZCBDZWxscyB0byBzaG9vIHRoZW0gYXdheS4nO1xuICAgIGlmIChzdGVwMykgc3RlcDMudGV4dENvbnRlbnQgPSAnT25jZSB0aXNzdWUgcmVnZW5lcmF0ZXMgdW5kZXIgYSBzZWFsZWQgYnJlYWNoLCB0YXAgUExBU01JTiB0aGVuIHRhcCB0aGUgaGVhbGVkIHBhdGNoIHRvIGRpc3NvbHZlIGl0IGZvciBib251cyBlbmVyZ3kuJztcbiAgfVxuXG4gIHByaXZhdGUgYmluZENvbnRyb2xzKCk6IHZvaWQge1xuICAgIHRoaXMuYnRuU3RhcnQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBpZiAoKHRoaXMuYnRuU3RhcnQgYXMgSFRNTEJ1dHRvbkVsZW1lbnQpLmRpc2FibGVkKSByZXR1cm47XG4gICAgICB0aGlzLnNjZW5lLnN0YXJ0TmV3R2FtZSgpO1xuICAgIH0pO1xuXG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCAoZXYpID0+IHtcbiAgICAgIGlmICgoZXYua2V5ID09PSAnRW50ZXInIHx8IGV2LmtleSA9PT0gJyAnKSAmJiB0aGlzLnNjZW5lLnNpbS5zY3JlZW4gPT09ICd0aXRsZScgJiYgISh0aGlzLmJ0blN0YXJ0IGFzIEhUTUxCdXR0b25FbGVtZW50KS5kaXNhYmxlZCkge1xuICAgICAgICBldi5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICB0aGlzLnNjZW5lLnN0YXJ0TmV3R2FtZSgpO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgdGhpcy5idG5QbGF5QWdhaW4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLnNjZW5lLnN0YXJ0TmV3R2FtZSgpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5IZWxwLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgaWYgKHRoaXMuc2NlbmUuc2ltLnNjcmVlbiA9PT0gJ3BsYXlpbmcnKSB7XG4gICAgICAgIHRoaXMuc2NlbmUuc2V0UGF1c2VkKCF0aGlzLnNjZW5lLnNpbS5wYXVzZWQpO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgdGhpcy5idG5SZXN1bWUuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLnNjZW5lLnNldFBhdXNlZChmYWxzZSk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0blJlc3RhcnRQYXVzZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuc2NlbmUuc3RhcnROZXdHYW1lKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0bk11dGUuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBjb25zdCBtdXRlZCA9IHRoaXMuc2NlbmUudG9nZ2xlTXV0ZSgpO1xuICAgICAgdGhpcy5idG5NdXRlLnRleHRDb250ZW50ID0gbXV0ZWQgPyAnXHUyNzE1JyA6ICdcdTI2NkEnO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5Ub29sV2VhdmUuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLnNjZW5lLnNldFRvb2woJ3dlYXZlJyk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0blRvb2xQbGFzbWluLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5zY2VuZS5zZXRUb29sKCdwbGFzbWluJyk7XG4gICAgfSk7XG4gIH1cblxuICByZW5kZXIoczogSHVkU25hcHNob3QpOiB2b2lkIHtcbiAgICAvLyBFbmFibGUgU3RhcnQgQ1RBIG9uY2Ugc2NlbmUgaGFzIGJvb3RlZCBhbmQgZW1pdHRlZCBpdHMgZmlyc3QgSFVEIHNuYXBzaG90XG4gICAgKHRoaXMuYnRuU3RhcnQgYXMgSFRNTEJ1dHRvbkVsZW1lbnQpLmRpc2FibGVkID0gZmFsc2U7XG5cbiAgICAvLyBTY3JlZW4gdmlzaWJpbGl0eVxuICAgIHRoaXMudGl0bGVPdmVybGF5LmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsIHMuc2NyZWVuICE9PSAndGl0bGUnKTtcbiAgICB0aGlzLmdhbWVvdmVyT3ZlcmxheS5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCBzLnNjcmVlbiAhPT0gJ2dhbWVvdmVyJyk7XG4gICAgdGhpcy5oZWxwT3ZlcmxheS5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCAhKHMuc2NyZWVuID09PSAncGxheWluZycgJiYgcy5wYXVzZWQpKTtcbiAgICB0aGlzLmh1ZExheWVyLmNsYXNzTGlzdC50b2dnbGUoJ3Zpc2libGUnLCBzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnKTtcblxuICAgIC8vIFRpdGxlIHJlY29yZHNcbiAgICB0aGlzLnRpdGxlUmVjb3JkLnRleHRDb250ZW50ID0gYEJFU1QgU0NPUkU6ICR7TWF0aC5mbG9vcihzLmhpZ2hTY29yZSl9IFx1MjAyMiBCRVNUIFNISUZUOiAke3MuYmVzdFNoaWZ0fWA7XG5cbiAgICAvLyBWaXRhbHNcbiAgICBjb25zdCBibG9vZFBjdCA9IE1hdGgubWF4KDAsIE1hdGgubWluKDEwMCwgTWF0aC5yb3VuZChzLmJsb29kVm9sdW1lKSkpO1xuICAgIGNvbnN0IHByZXNzUGN0ID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oMTAwLCBNYXRoLnJvdW5kKHMucHJlc3N1cmUpKSk7XG4gICAgY29uc3QgZW5lcmd5VmFsID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oMTAwLCBNYXRoLnJvdW5kKHMuZW5lcmd5KSkpO1xuXG4gICAgdGhpcy52YWxCbG9vZC50ZXh0Q29udGVudCA9IGAke2Jsb29kUGN0fSVgO1xuICAgIHRoaXMuYmFyQmxvb2Quc3R5bGUud2lkdGggPSBgJHtibG9vZFBjdH0lYDtcbiAgICB0aGlzLnBpbGxCbG9vZC5jbGFzc0xpc3QudG9nZ2xlKCdkYW5nZXInLCBibG9vZFBjdCA8PSAzMCk7XG5cbiAgICB0aGlzLnZhbFByZXNzdXJlLnRleHRDb250ZW50ID0gYCR7cHJlc3NQY3R9JWA7XG4gICAgdGhpcy5iYXJQcmVzc3VyZS5zdHlsZS53aWR0aCA9IGAke3ByZXNzUGN0fSVgO1xuICAgIHRoaXMucGlsbFByZXNzdXJlLmNsYXNzTGlzdC50b2dnbGUoJ2RhbmdlcicsIHByZXNzUGN0ID49IDc1KTtcblxuICAgIHRoaXMudmFsRW5lcmd5LnRleHRDb250ZW50ID0gYCR7ZW5lcmd5VmFsfWA7XG4gICAgdGhpcy5iYXJFbmVyZ3kuc3R5bGUud2lkdGggPSBgJHtlbmVyZ3lWYWx9JWA7XG5cbiAgICAvLyBTaGlmdCAmIFNjb3JlXG4gICAgdGhpcy52YWxTaGlmdC50ZXh0Q29udGVudCA9IGBTSElGVCAke3Muc2hpZnR9IFx1MjAyMiAke3MuYnJlYWNoZXNIZWFsZWRJblNoaWZ0fS8ke3MuYnJlYWNoZXNUYXJnZXRJblNoaWZ0fWA7XG4gICAgY29uc3QgY29tYm9TdWZmaXggPSBzLmNvbWJvID4gMSA/IGAgKCR7cy5jb21iby50b0ZpeGVkKDEpfVx1MDBENylgIDogJyc7XG4gICAgdGhpcy52YWxTY29yZS50ZXh0Q29udGVudCA9IGAke01hdGguZmxvb3Iocy5zY29yZSl9IFBUUyR7Y29tYm9TdWZmaXh9YDtcblxuICAgIC8vIEFsZXJ0IGJhbm5lclxuICAgIGlmIChzLmFsZXJ0VGV4dCkge1xuICAgICAgdGhpcy5hbGVydEJhbm5lci50ZXh0Q29udGVudCA9IHMuYWxlcnRUZXh0O1xuICAgICAgdGhpcy5hbGVydEJhbm5lci5jbGFzc05hbWUgPSBgc2hvdyAke3MuYWxlcnRLaW5kICE9PSAnbm9ybWFsJyA/IHMuYWxlcnRLaW5kIDogJyd9YC50cmltKCk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuYWxlcnRCYW5uZXIuY2xhc3NOYW1lID0gJyc7XG4gICAgfVxuXG4gICAgLy8gVG9vbCBkb2NrXG4gICAgdGhpcy5idG5Ub29sV2VhdmUuY2xhc3NMaXN0LnRvZ2dsZSgnYWN0aXZlJywgcy50b29sID09PSAnd2VhdmUnKTtcbiAgICB0aGlzLmJ0blRvb2xQbGFzbWluLmNsYXNzTGlzdC50b2dnbGUoJ2FjdGl2ZScsIHMudG9vbCA9PT0gJ3BsYXNtaW4nKTtcbiAgICB0aGlzLmJ0blRvb2xQbGFzbWluLmNsYXNzTGlzdC50b2dnbGUoJ3JlYWR5LXB1bHNlJywgcy5oYXNIZWFsZWRCcmVhY2ggJiYgcy50b29sICE9PSAncGxhc21pbicpO1xuXG4gICAgLy8gSGludCBzdHJpcFxuICAgIHRoaXMuaHVkSGludC50ZXh0Q29udGVudCA9IHMuaGludFRleHQ7XG5cbiAgICAvLyBHYW1lIE92ZXIgc3VtbWFyeVxuICAgIGlmIChzLnNjcmVlbiA9PT0gJ2dhbWVvdmVyJykge1xuICAgICAgdGhpcy5nYW1lb3ZlclJlYXNvbi50ZXh0Q29udGVudCA9IHMuZ2FtZU92ZXJSZWFzb24gfHwgJ1Zhc2N1bGFyIHN0YWJpbGl0eSBsb3N0Lic7XG4gICAgICB0aGlzLm92ZXJTY29yZS50ZXh0Q29udGVudCA9IGAke01hdGguZmxvb3Iocy5zY29yZSl9YDtcbiAgICAgIHRoaXMub3ZlclNoaWZ0cy50ZXh0Q29udGVudCA9IGAke3Muc2hpZnRzQ2xlYXJlZH1gO1xuICAgICAgdGhpcy5vdmVySGVhbGVkLnRleHRDb250ZW50ID0gYCR7cy50b3RhbEJyZWFjaGVzSGVhbGVkfWA7XG4gICAgICB0aGlzLm92ZXJSZWNvcmQudGV4dENvbnRlbnQgPSBgQkVTVCBTQ09SRTogJHtNYXRoLmZsb29yKHMuaGlnaFNjb3JlKX0gXHUyMDIyIEJFU1QgU0hJRlQ6ICR7cy5iZXN0U2hpZnR9YDtcbiAgICB9XG4gIH1cbn1cbiJdLAogICJtYXBwaW5ncyI6ICI7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7O0FBQUE7QUFBQTtBQUFBLGFBQU8sVUFBVSxXQUFXO0FBQUE7QUFBQTs7O0FDQTVCLE1BQUFBLGlCQUFtQjs7O0FDNERuQixNQUFNLDBCQUEwQjtBQUdoQyxNQUFNLG1CQUFtQixvQkFBSSxRQUEyQjtBQUV4RCxXQUFTLGdCQUE4QztBQUNyRCxXQUFRLFdBQStDO0FBQUEsRUFDekQ7QUFFQSxXQUFTLGdCQUNQLFNBQ0EsSUFDWTtBQUNaLFFBQUksaUJBQWlCLElBQUksT0FBTyxHQUFHO0FBQ2pDLGFBQU8sUUFBUSxPQUFPLElBQUksTUFBTSx3QkFBd0IsQ0FBQztBQUFBLElBQzNEO0FBQ0EsV0FBTyxJQUFJLFFBQVcsQ0FBQyxTQUFTLFdBQVc7QUFDekMsVUFBSSxVQUFVO0FBQ2QsWUFBTSxRQUFRLFdBQVcsTUFBTTtBQUM3QixZQUFJLFFBQVM7QUFDYixrQkFBVTtBQUNWLHlCQUFpQixJQUFJLE9BQU87QUFDNUIsZ0JBQVE7QUFBQSxVQUNOO0FBQUEsUUFDRjtBQUNBLGVBQU8sSUFBSSxNQUFNLHdCQUF3QixDQUFDO0FBQUEsTUFDNUMsR0FBRyx1QkFBdUI7QUFFMUIsY0FBUSxRQUFRLEVBQ2IsS0FBSyxFQUFFLEVBQ1A7QUFBQSxRQUNDLENBQUMsVUFBVTtBQUNULHVCQUFhLEtBQUs7QUFDbEIsY0FBSSxDQUFDLFNBQVM7QUFDWixzQkFBVTtBQUNWLG9CQUFRLEtBQUs7QUFBQSxVQUNmO0FBQUEsUUFDRjtBQUFBLFFBQ0EsQ0FBQyxRQUFRO0FBQ1AsdUJBQWEsS0FBSztBQUNsQixjQUFJLENBQUMsU0FBUztBQUNaLHNCQUFVO0FBQ1YsbUJBQU8sR0FBRztBQUFBLFVBQ1o7QUFBQSxRQUNGO0FBQUEsTUFDRjtBQUFBLElBQ0osQ0FBQztBQUFBLEVBQ0g7QUFFQSxXQUFTLGlCQUFvQixLQUFhLGNBQW9CO0FBQzVELFFBQUk7QUFDRixZQUFNLE1BQU0sV0FBVyxjQUFjLFFBQVEsR0FBRztBQUNoRCxVQUFJLFFBQVEsUUFBUSxRQUFRLE9BQVcsUUFBTztBQUM5QyxhQUFPLEtBQUssTUFBTSxHQUFHO0FBQUEsSUFDdkIsUUFBUTtBQUNOLGFBQU87QUFBQSxJQUNUO0FBQUEsRUFDRjtBQUVBLFdBQVMsa0JBQWtCLEtBQWEsT0FBc0I7QUFDNUQsUUFBSTtBQUNGLFVBQUksVUFBVSxRQUFXO0FBQ3ZCLG1CQUFXLGNBQWMsV0FBVyxHQUFHO0FBQ3ZDO0FBQUEsTUFDRjtBQUNBLFlBQU0sYUFBYSxLQUFLLFVBQVUsS0FBSztBQUN2QyxVQUFJLGVBQWUsUUFBVztBQUM1QixtQkFBVyxjQUFjLFFBQVEsS0FBSyxVQUFVO0FBQUEsTUFDbEQ7QUFBQSxJQUNGLFFBQVE7QUFBQSxJQUVSO0FBQUEsRUFDRjtBQU1BLGlCQUFzQixVQUFhLEtBQWEsY0FBNkI7QUFDM0UsVUFBTSxVQUFVLGNBQWMsR0FBRztBQUNqQyxRQUFJLFNBQVMsS0FBSztBQUNoQixVQUFJO0FBQ0YsY0FBTSxRQUFRLE1BQU07QUFBQSxVQUFnQjtBQUFBLFVBQVMsTUFDM0MsUUFBUSxJQUFPLEtBQUssWUFBWTtBQUFBLFFBQ2xDO0FBQ0EsZUFBTyxVQUFVLFFBQVEsVUFBVSxTQUFZLGVBQWU7QUFBQSxNQUNoRSxRQUFRO0FBQUEsTUFFUjtBQUFBLElBQ0Y7QUFDQSxXQUFPLGlCQUFpQixLQUFLLFlBQVk7QUFBQSxFQUMzQztBQU1BLGlCQUFzQixVQUFhLEtBQWEsT0FBc0I7QUFDcEUsVUFBTSxVQUFVLGNBQWMsR0FBRztBQUNqQyxRQUFJLFNBQVMsS0FBSztBQUNoQixVQUFJO0FBQ0YsZUFBTyxNQUFNLGdCQUFnQixTQUFTLE1BQU0sUUFBUSxJQUFJLEtBQUssS0FBSyxDQUFDO0FBQUEsTUFDckUsUUFBUTtBQUFBLE1BRVI7QUFBQSxJQUNGO0FBQ0Esc0JBQWtCLEtBQUssS0FBSztBQUM1QixXQUFPO0FBQUEsRUFDVDs7O0FDeEZBLFdBQVMsUUFBUSxHQUFtQjtBQUNsQyxXQUFPLE9BQU8sU0FBUyxDQUFDLElBQUksS0FBSyxJQUFJLEdBQUcsS0FBSyxJQUFJLEdBQUcsQ0FBQyxDQUFDLElBQUk7QUFBQSxFQUM1RDtBQUVBLGlCQUFlLGNBQWMsS0FBc0M7QUFDakUsVUFBTSxNQUFNLE1BQU0sVUFBMEIsS0FBSyxJQUFJO0FBQ3JELFdBQU8sT0FBTyxRQUFRLFlBQVksTUFBTTtBQUFBLEVBQzFDO0FBRUEsV0FBUyxlQUFlLEtBQWEsT0FBc0I7QUFDekQsU0FBSyxVQUFVLEtBQUssS0FBSztBQUFBLEVBQzNCO0FBR08sV0FBUyxZQUFZLFVBQXdCLENBQUMsR0FBaUI7QUFDcEUsUUFBSSxZQUFZLFFBQVEsUUFBUSxhQUFhLEdBQUc7QUFDaEQsUUFBSSxZQUFZLFFBQVEsUUFBUSxhQUFhLEdBQUc7QUFDaEQsUUFBSSxRQUFRLFFBQVEsUUFBUSxTQUFTLEtBQUs7QUFDMUMsVUFBTSxpQkFBaUIsUUFBUTtBQUMvQixVQUFNLHFCQUFxQixLQUFLLElBQUksR0FBRyxRQUFRLHNCQUFzQixFQUFFO0FBQ3ZFLFVBQU0sTUFBTSxRQUFRLFFBQVEsTUFBTSxZQUFZLElBQUk7QUFFbEQsUUFBSSxNQUEyQjtBQUMvQixRQUFJLGFBQThCO0FBQ2xDLFFBQUksVUFBMkI7QUFDL0IsUUFBSSxVQUEyQjtBQUMvQixRQUFJLFdBQVc7QUFDZixRQUFJLG9CQUFvQjtBQUV4QixVQUFNLFdBQVcsb0JBQUksSUFBeUI7QUFDOUMsVUFBTSxVQUFVLG9CQUFJLElBQXlCO0FBQzdDLFVBQU0sZUFBZSxvQkFBSSxJQUEyQjtBQUNwRCxVQUFNLGlCQUFpQixvQkFBSSxJQUFZO0FBQ3ZDLFVBQU0saUJBQWlCLG9CQUFJLElBQXlDO0FBQ3BFLFVBQU0sWUFBWSxvQkFBSSxJQUFvQjtBQUUxQyxRQUFJLGFBSU87QUFDWCxRQUFJLGFBQXlEO0FBQzdELFFBQUksZ0JBQStCO0FBQ25DLFFBQUksZ0JBQWdCO0FBRXBCLFFBQUksZ0JBQWdCO0FBQ2xCLFdBQUssY0FBYyxjQUFjLEVBQUUsS0FBSyxDQUFDLFVBQVU7QUFDakQsWUFBSSxDQUFDLFlBQVksQ0FBQyxxQkFBcUIsVUFBVSxNQUFNO0FBQ3JELGtCQUFRO0FBQ1Isb0JBQVU7QUFBQSxRQUNaO0FBQUEsTUFDRixDQUFDO0FBQUEsSUFDSDtBQUVBLGFBQVMsWUFBa0I7QUFDekIsVUFBSSxXQUFZLFlBQVcsS0FBSyxRQUFRLFFBQVEsSUFBSTtBQUNwRCxVQUFJLFFBQVMsU0FBUSxLQUFLLFFBQVE7QUFDbEMsVUFBSSxRQUFTLFNBQVEsS0FBSyxRQUFRO0FBQUEsSUFDcEM7QUFFQSxhQUFTLGdCQUFxQztBQUM1QyxVQUFJLFNBQVUsUUFBTztBQUNyQixVQUFJLElBQUssUUFBTztBQUNoQixZQUFNLE9BQ0osUUFBUSxrQkFDUCxNQUFNO0FBQ0wsY0FBTSxXQUNKLFdBQVcsZ0JBQ1YsV0FDRTtBQUNMLFlBQUksQ0FBQyxTQUFVLE9BQU0sSUFBSSxNQUFNLDBCQUEwQjtBQUN6RCxlQUFPLElBQUksU0FBUztBQUFBLE1BQ3RCO0FBQ0YsVUFBSTtBQUNGLGNBQU0sS0FBSztBQUNYLHFCQUFhLElBQUksV0FBVztBQUM1QixrQkFBVSxJQUFJLFdBQVc7QUFDekIsa0JBQVUsSUFBSSxXQUFXO0FBQ3pCLGdCQUFRLFFBQVEsVUFBVTtBQUMxQixnQkFBUSxRQUFRLFVBQVU7QUFDMUIsbUJBQVcsUUFBUSxJQUFJLFdBQVc7QUFDbEMsa0JBQVU7QUFDVixlQUFPO0FBQUEsTUFDVCxRQUFRO0FBQ04sY0FBTTtBQUNOLGVBQU87QUFBQSxNQUNUO0FBQUEsSUFDRjtBQUVBLG1CQUFlLFdBQVcsS0FBZ0Q7QUFDeEUsVUFBSTtBQUVGLGNBQU0sTUFBTSxNQUFNLE1BQU0sT0FBTyxHQUFHLENBQUM7QUFDbkMsWUFBSSxDQUFDLElBQUksR0FBSSxRQUFPO0FBQ3BCLGVBQU8sTUFBTSxJQUFJLFlBQVk7QUFBQSxNQUMvQixRQUFRO0FBQ04sZUFBTztBQUFBLE1BQ1Q7QUFBQSxJQUNGO0FBRUEsbUJBQWUsY0FBYyxVQUErQztBQUMxRSxVQUFJLFNBQVUsUUFBTztBQUNyQixZQUFNLFNBQVMsUUFBUSxJQUFJLFFBQVE7QUFDbkMsVUFBSSxPQUFRLFFBQU87QUFDbkIsWUFBTSxXQUFXLGVBQWUsSUFBSSxRQUFRO0FBQzVDLFVBQUksU0FBVSxRQUFPO0FBRXJCLFlBQU0sUUFBUSxZQUFZO0FBQ3hCLFlBQUk7QUFDRixnQkFBTSxjQUFjLGFBQWEsSUFBSSxRQUFRO0FBQzdDLGNBQUksYUFBYTtBQUNmLGtCQUFNO0FBQ04sZ0JBQUksU0FBVSxRQUFPO0FBQ3JCLGtCQUFNLFlBQVksUUFBUSxJQUFJLFFBQVE7QUFDdEMsZ0JBQUksVUFBVyxRQUFPO0FBQUEsVUFDeEI7QUFDQSxnQkFBTSxXQUFXLGNBQWM7QUFDL0IsY0FBSSxDQUFDLFNBQVUsUUFBTztBQUN0QixjQUFJLFFBQVEsU0FBUyxJQUFJLFFBQVE7QUFDakMsY0FBSSxDQUFDLE9BQU87QUFDVixnQkFBSSxlQUFlLElBQUksUUFBUSxFQUFHLFFBQU87QUFDekMsa0JBQU0sVUFBVSxNQUFNLFdBQVcsUUFBUTtBQUN6QyxnQkFBSSxDQUFDLFdBQVcsU0FBVSxRQUFPO0FBQ2pDLG9CQUFRO0FBQUEsVUFDVjtBQUVBLGdCQUFNLE1BQU0sTUFBTSxTQUFTLGdCQUFnQixNQUFNLE1BQU0sQ0FBQyxDQUFDO0FBQ3pELGNBQUksU0FBVSxRQUFPO0FBQ3JCLG1CQUFTLE9BQU8sUUFBUTtBQUN4QixrQkFBUSxJQUFJLFVBQVUsR0FBRztBQUN6QixpQkFBTztBQUFBLFFBQ1QsUUFBUTtBQUNOLG1CQUFTLE9BQU8sUUFBUTtBQUN4QixpQkFBTztBQUFBLFFBQ1QsVUFBRTtBQUNBLHlCQUFlLE9BQU8sUUFBUTtBQUFBLFFBQ2hDO0FBQUEsTUFDRixHQUFHO0FBQ0gscUJBQWUsSUFBSSxVQUFVLElBQUk7QUFDakMsYUFBTztBQUFBLElBQ1Q7QUFFQSxhQUFTLFFBQVEsU0FBUyxHQUFTO0FBQ2pDO0FBQ0EsbUJBQWE7QUFDYixzQkFBZ0I7QUFDaEIsVUFBSSxDQUFDLFdBQVk7QUFDakIsWUFBTSxTQUFTO0FBQ2YsbUJBQWE7QUFDYixVQUFJO0FBQ0YsWUFBSSxTQUFTLEtBQUssT0FBTyxPQUFPLEtBQUssS0FBSyx5QkFBeUI7QUFDakUsZ0JBQU0sSUFBSSxJQUFJO0FBQ2QsaUJBQU8sS0FBSyxLQUFLLHdCQUF3QixDQUFDO0FBQzFDLGlCQUFPLEtBQUssS0FBSyxpQkFBaUIsT0FBTyxLQUFLLEtBQUssT0FBTyxDQUFDO0FBQzNELGlCQUFPLEtBQUssS0FBSyx3QkFBd0IsR0FBRyxJQUFJLFNBQVMsR0FBSTtBQUM3RCxpQkFBTyxPQUFPLEtBQUssSUFBSSxTQUFTLEdBQUk7QUFBQSxRQUN0QyxPQUFPO0FBQ0wsaUJBQU8sT0FBTyxLQUFLO0FBQUEsUUFDckI7QUFBQSxNQUNGLFFBQVE7QUFBQSxNQUVSO0FBQUEsSUFDRjtBQUVBLGFBQVMsWUFBWSxLQUFhLE1BQXNCLEtBQW1CO0FBQ3pFLHNCQUFnQjtBQUNoQixXQUFLLGNBQWMsR0FBRyxFQUFFLEtBQUssQ0FBQyxXQUFXO0FBQ3ZDLFlBQUksUUFBUSxpQkFBaUIsa0JBQWtCLEtBQUs7QUFDbEQsMEJBQWdCO0FBQUEsUUFDbEI7QUFDQSxZQUFJLFlBQVksUUFBUSxpQkFBaUIsQ0FBQyxVQUFVLENBQUMsT0FBTyxDQUFDLFNBQVM7QUFDcEU7QUFBQSxRQUNGO0FBQ0EsWUFBSSxJQUFJLFVBQVUsYUFBYTtBQUM3Qix1QkFBYSxFQUFDLEtBQUssS0FBSTtBQUN2QjtBQUFBLFFBQ0Y7QUFDQSxjQUFNLFNBQVMsSUFBSSxtQkFBbUI7QUFDdEMsY0FBTSxPQUFPLElBQUksV0FBVztBQUM1QixjQUFNLFlBQVksUUFBUSxLQUFLLFVBQVUsQ0FBQztBQUMxQyxlQUFPLFNBQVM7QUFDaEIsZUFBTyxPQUFPLEtBQUssUUFBUTtBQUMzQixlQUFPLFFBQVEsSUFBSTtBQUNuQixhQUFLLFFBQVEsT0FBTztBQUNwQixjQUFNLFNBQVMsS0FBSyxJQUFJLEdBQUcsS0FBSyxVQUFVLENBQUM7QUFDM0MsWUFBSSxTQUFTLEtBQUssS0FBSyxLQUFLLHlCQUF5QjtBQUNuRCxnQkFBTSxJQUFJLElBQUk7QUFDZCxlQUFLLEtBQUssaUJBQWlCLEdBQUcsQ0FBQztBQUMvQixlQUFLLEtBQUssd0JBQXdCLFdBQVcsSUFBSSxTQUFTLEdBQUk7QUFBQSxRQUNoRSxPQUFPO0FBQ0wsZUFBSyxLQUFLLFFBQVE7QUFBQSxRQUNwQjtBQUNBLGVBQU8sVUFBVSxNQUFNO0FBQ3JCLGNBQUksWUFBWSxXQUFXLFFBQVE7QUFDakMseUJBQWE7QUFBQSxVQUNmO0FBQUEsUUFDRjtBQUNBLGVBQU8sTUFBTTtBQUNiLHFCQUFhLEVBQUMsS0FBSyxRQUFRLEtBQUk7QUFBQSxNQUNqQyxDQUFDO0FBQUEsSUFDSDtBQUVBLGFBQVMsUUFBUSxVQUFrQixPQUF1QixDQUFDLEdBQVM7QUFDbEUsVUFBSSxTQUFVO0FBQ2QsVUFBSSxZQUFZLFFBQVEsWUFBWSxrQkFBa0IsU0FBVTtBQUNoRSxjQUFRLEtBQUssVUFBVSxDQUFDO0FBQ3hCLFlBQU0sTUFBTSxFQUFFO0FBQ2QsWUFBTSxXQUFXLGNBQWM7QUFDL0IsVUFBSSxDQUFDLFlBQVksU0FBUyxVQUFVLGFBQWE7QUFDL0MscUJBQWEsRUFBQyxLQUFLLFVBQVUsS0FBSTtBQUNqQztBQUFBLE1BQ0Y7QUFDQSxrQkFBWSxVQUFVLE1BQU0sR0FBRztBQUFBLElBQ2pDO0FBRUEsbUJBQWUsU0FBd0I7QUFDckMsVUFBSSxTQUFVO0FBQ2QsWUFBTSxXQUFXLGNBQWM7QUFDL0IsVUFBSSxDQUFDLFNBQVU7QUFDZixVQUFJLFNBQVMsVUFBVSxhQUFhO0FBQ2xDLFlBQUk7QUFDRixnQkFBTSxTQUFTLE9BQU87QUFBQSxRQUN4QixRQUFRO0FBQ047QUFBQSxRQUNGO0FBQUEsTUFDRjtBQUNBLFVBQUksU0FBUyxVQUFVLFdBQVc7QUFDaEMsY0FBTSxNQUFNO0FBQ1osWUFBSSxjQUFjLENBQUMsVUFBVTtBQUMzQixnQkFBTSxFQUFDLEtBQUssS0FBSSxJQUFJO0FBQ3BCLHVCQUFhO0FBQ2Isc0JBQVksS0FBSyxNQUFNLGFBQWE7QUFBQSxRQUN0QztBQUFBLE1BQ0Y7QUFBQSxJQUNGO0FBRUEsVUFBTSxRQUFRLElBQUksZ0JBQWdCO0FBQ2xDLFVBQU0sTUFBTyxXQUFpQztBQUM5QyxRQUFJLEtBQUssa0JBQWtCO0FBQ3pCLFlBQU0sWUFBWSxNQUFNO0FBQ3RCLGFBQUssT0FBTztBQUFBLE1BQ2Q7QUFDQSxVQUFJLGlCQUFpQixlQUFlLFdBQVcsRUFBQyxRQUFRLE1BQU0sT0FBTSxDQUFDO0FBQ3JFLFVBQUksaUJBQWlCLFdBQVcsV0FBVyxFQUFDLFFBQVEsTUFBTSxPQUFNLENBQUM7QUFBQSxJQUNuRTtBQUVBLFdBQU87QUFBQSxNQUNMLElBQUksVUFBVTtBQUNaLGVBQU87QUFBQSxNQUNUO0FBQUEsTUFDQSxJQUFJLFVBQVU7QUFDWixlQUFPO0FBQUEsTUFDVDtBQUFBLE1BQ0EsSUFBSSxVQUFVO0FBQ1osZUFBTztBQUFBLE1BQ1Q7QUFBQSxNQUNBO0FBQUEsTUFDQSxNQUFNLEtBQUssUUFBUTtBQUNqQixZQUFJLFNBQVUsUUFBTyxFQUFDLFFBQVEsQ0FBQyxHQUFHLFFBQVEsT0FBTyxLQUFLLE1BQU0sRUFBQztBQUM3RCxjQUFNLFNBQW1CLENBQUM7QUFDMUIsY0FBTSxTQUFtQixDQUFDO0FBQzFCLGNBQU0sUUFBUTtBQUFBLFVBQ1osT0FBTyxRQUFRLE1BQU0sRUFBRSxJQUFJLENBQUMsQ0FBQyxLQUFLLEdBQUcsTUFBTTtBQUN6QywyQkFBZSxJQUFJLEdBQUc7QUFDdEIsa0JBQU0sUUFBUSxZQUFZO0FBQ3hCLG9CQUFNLFFBQVEsTUFBTSxXQUFXLEdBQUc7QUFDbEMsa0JBQUksQ0FBQyxTQUFTLFVBQVU7QUFDdEIsdUJBQU8sS0FBSyxHQUFHO0FBQ2Y7QUFBQSxjQUNGO0FBQ0Esa0JBQUksS0FBSztBQUNQLG9CQUFJO0FBQ0Ysd0JBQU0sTUFBTSxNQUFNLElBQUksZ0JBQWdCLE1BQU0sTUFBTSxDQUFDLENBQUM7QUFDcEQsc0JBQUksVUFBVTtBQUNaLDJCQUFPLEtBQUssR0FBRztBQUNmO0FBQUEsa0JBQ0Y7QUFDQSwwQkFBUSxJQUFJLEtBQUssR0FBRztBQUNwQix5QkFBTyxLQUFLLEdBQUc7QUFDZjtBQUFBLGdCQUNGLFFBQVE7QUFDTix5QkFBTyxLQUFLLEdBQUc7QUFDZjtBQUFBLGdCQUNGO0FBQUEsY0FDRjtBQUNBLHVCQUFTLElBQUksS0FBSyxLQUFLO0FBQ3ZCLHFCQUFPLEtBQUssR0FBRztBQUFBLFlBQ2pCLEdBQUc7QUFDSCxrQkFBTSxVQUFVLEtBQUssUUFBUSxNQUFNO0FBQ2pDLGtCQUFJLGFBQWEsSUFBSSxHQUFHLE1BQU0sU0FBUztBQUNyQyw2QkFBYSxPQUFPLEdBQUc7QUFBQSxjQUN6QjtBQUFBLFlBQ0YsQ0FBQztBQUNELHlCQUFhLElBQUksS0FBSyxPQUFPO0FBQzdCLG1CQUFPO0FBQUEsVUFDVCxDQUFDO0FBQUEsUUFDSDtBQUNBLGVBQU8sRUFBQyxRQUFRLE9BQU07QUFBQSxNQUN4QjtBQUFBLE1BQ0E7QUFBQSxNQUNBO0FBQUEsTUFDQSxRQUFRLFVBQVUsT0FBTyxDQUFDLEdBQUc7QUFDM0IsWUFBSSxZQUFZLE1BQU87QUFDdkIsY0FBTSxXQUFXLGNBQWM7QUFDL0IsWUFBSSxDQUFDLFlBQVksU0FBUyxVQUFVLGVBQWUsQ0FBQyxRQUFTO0FBQzdELGNBQU0sU0FBUyxLQUFLLFlBQVk7QUFDaEMsY0FBTSxJQUFJLElBQUk7QUFDZCxjQUFNLE9BQU8sVUFBVSxJQUFJLFFBQVE7QUFDbkMsWUFBSSxTQUFTLEtBQUssU0FBUyxVQUFhLElBQUksT0FBTyxPQUFRO0FBQzNELGtCQUFVLElBQUksVUFBVSxDQUFDO0FBRXpCLGFBQUssY0FBYyxRQUFRLEVBQUUsS0FBSyxDQUFDLFdBQVc7QUFDNUMsY0FBSSxZQUFZLFNBQVMsQ0FBQyxVQUFVLENBQUMsT0FBTyxDQUFDLFFBQVM7QUFDdEQsZ0JBQU0sU0FBUyxJQUFJLG1CQUFtQjtBQUN0QyxnQkFBTSxPQUFPLElBQUksV0FBVztBQUM1QixpQkFBTyxTQUFTO0FBQ2hCLGdCQUFNLFdBQVcsS0FBSyxRQUFRO0FBQzlCLGdCQUFNLFNBQVMsS0FBSyxVQUFVO0FBQzlCLGNBQUksT0FBTyxjQUFjO0FBQ3ZCLG1CQUFPLGFBQWEsUUFDbEIsU0FBUyxJQUNMLEtBQUssSUFBSSxNQUFNLFlBQVksS0FBSyxPQUFPLElBQUksSUFBSSxLQUFLLE1BQU0sSUFDMUQ7QUFBQSxVQUNSO0FBQ0EsZUFBSyxLQUFLLFFBQVEsUUFBUSxLQUFLLFVBQVUsQ0FBQztBQUMxQyxpQkFBTyxRQUFRLElBQUk7QUFDbkIsZUFBSyxRQUFRLE9BQU87QUFDcEIsaUJBQU8sTUFBTTtBQUFBLFFBQ2YsQ0FBQztBQUFBLE1BQ0g7QUFBQSxNQUNBLFNBQVMsTUFBTTtBQUNiLDRCQUFvQjtBQUNwQixnQkFBUSxRQUFRLElBQUk7QUFDcEIsa0JBQVU7QUFDVixZQUFJLGVBQWdCLGdCQUFlLGdCQUFnQixLQUFLO0FBQUEsTUFDMUQ7QUFBQSxNQUNBLGFBQWE7QUFDWCw0QkFBb0I7QUFDcEIsZ0JBQVEsQ0FBQztBQUNULGtCQUFVO0FBQ1YsWUFBSSxlQUFnQixnQkFBZSxnQkFBZ0IsS0FBSztBQUN4RCxlQUFPO0FBQUEsTUFDVDtBQUFBLE1BQ0EsU0FBUyxNQUFNO0FBQUEsTUFDZixhQUFhLFFBQVE7QUFDbkIsb0JBQVksUUFBUSxNQUFNO0FBQzFCLGtCQUFVO0FBQUEsTUFDWjtBQUFBLE1BQ0EsYUFBYSxRQUFRO0FBQ25CLG9CQUFZLFFBQVEsTUFBTTtBQUMxQixrQkFBVTtBQUFBLE1BQ1o7QUFBQSxNQUNBLFVBQVU7QUFDUixtQkFBVztBQUNYLGdCQUFRO0FBQ1IsY0FBTSxNQUFNO0FBQ1osY0FBTSxVQUFVO0FBQ2hCLGNBQU07QUFDTixxQkFBYTtBQUNiLGtCQUFVO0FBQ1Ysa0JBQVU7QUFDVixhQUFLLFNBQVMsUUFBUSxFQUFFLE1BQU0sTUFBTTtBQUFBLFFBQUMsQ0FBQztBQUFBLE1BQ3hDO0FBQUEsSUFDRjtBQUFBLEVBQ0Y7OztBQy9hQSxNQUFNLGVBQXVDO0FBQUEsSUFDM0MsS0FBSztBQUFBLElBQ0wsVUFBVTtBQUFBLElBQ1YsT0FBTztBQUFBLElBQ1AsT0FBTztBQUFBLElBQ1AsTUFBTTtBQUFBLElBQ04sWUFBWTtBQUFBLElBQ1osU0FBUztBQUFBLElBQ1QsT0FBTztBQUFBLElBQ1AsTUFBTTtBQUFBLElBQ04sWUFBWTtBQUFBLEVBQ2Q7QUFFTyxNQUFNLGdCQUFOLE1BQW9CO0FBQUEsSUFDakI7QUFBQSxJQUNBLFNBQVM7QUFBQSxJQUNULGFBQWE7QUFBQSxJQUVyQixjQUFjO0FBQ1osV0FBSyxVQUFVLFlBQVk7QUFBQSxRQUN6QixXQUFXO0FBQUEsUUFDWCxXQUFXO0FBQUEsUUFDWCxnQkFBZ0I7QUFBQSxRQUNoQixvQkFBb0I7QUFBQSxNQUN0QixDQUFDO0FBQUEsSUFDSDtBQUFBLElBRUEsTUFBTSxPQUFzQjtBQUMxQixVQUFJLEtBQUssT0FBUTtBQUNqQixXQUFLLFNBQVM7QUFDZCxVQUFJO0FBQ0YsY0FBTSxLQUFLLFFBQVEsS0FBSyxZQUFZO0FBQUEsTUFDdEMsUUFBUTtBQUFBLE1BRVI7QUFBQSxJQUNGO0FBQUEsSUFFQSxvQkFBMEI7QUFDeEIsV0FBSyxRQUFRLE9BQU87QUFDcEIsVUFBSSxDQUFDLEtBQUssWUFBWTtBQUNwQixhQUFLLGFBQWE7QUFDbEIsYUFBSyxRQUFRLFFBQVEsT0FBTyxFQUFFLE1BQU0sTUFBTSxRQUFRLE1BQU0sUUFBUSxJQUFJLENBQUM7QUFBQSxNQUN2RTtBQUFBLElBQ0Y7QUFBQSxJQUVBLFFBQVEsS0FBYSxTQUFTLEtBQUssU0FBUyxNQUFZO0FBQ3RELFdBQUssUUFBUSxRQUFRLEtBQUssRUFBRSxRQUFRLE9BQU8sQ0FBQztBQUFBLElBQzlDO0FBQUEsSUFFQSxhQUFzQjtBQUNwQixXQUFLLFFBQVEsT0FBTztBQUNwQixhQUFPLEtBQUssUUFBUSxXQUFXO0FBQUEsSUFDakM7QUFBQSxJQUVBLFVBQW1CO0FBQ2pCLGFBQU8sS0FBSyxRQUFRLFFBQVE7QUFBQSxJQUM5QjtBQUFBLElBRUEsVUFBZ0I7QUFDZCxXQUFLLFFBQVEsUUFBUTtBQUFBLElBQ3ZCO0FBQUEsRUFDRjs7O0FDMUVBLHNCQUFtQjs7O0FDUW5CLE1BQU0sa0JBQW1DO0FBQUEsSUFDdkMsV0FBVztBQUFBLElBQ1gsV0FBVztBQUFBLElBQ1gsYUFBYTtBQUFBLEVBQ2Y7QUFFQSxpQkFBc0IsY0FBd0M7QUFDNUQsVUFBTSxNQUFNLE1BQU0sVUFBb0Msa0JBQWtCLGVBQWU7QUFDdkYsV0FBTztBQUFBLE1BQ0wsV0FBVyxPQUFPLFNBQVMsS0FBSyxTQUFTLElBQUksS0FBSyxJQUFJLEdBQUcsSUFBSSxTQUFVLElBQUk7QUFBQSxNQUMzRSxXQUFXLE9BQU8sU0FBUyxLQUFLLFNBQVMsSUFBSSxLQUFLLElBQUksR0FBRyxJQUFJLFNBQVUsSUFBSTtBQUFBLE1BQzNFLGFBQWEsT0FBTyxTQUFTLEtBQUssV0FBVyxJQUFJLEtBQUssSUFBSSxHQUFHLElBQUksV0FBWSxJQUFJO0FBQUEsSUFDbkY7QUFBQSxFQUNGO0FBRUEsaUJBQXNCLFlBQVksU0FBeUM7QUFDekUsVUFBTSxVQUFVLGtCQUFrQjtBQUFBLE1BQ2hDLFdBQVcsS0FBSyxNQUFNLFFBQVEsU0FBUztBQUFBLE1BQ3ZDLFdBQVcsS0FBSyxNQUFNLFFBQVEsU0FBUztBQUFBLE1BQ3ZDLGFBQWEsS0FBSyxNQUFNLFFBQVEsV0FBVztBQUFBLElBQzdDLENBQUM7QUFBQSxFQUNIOzs7QUNiTyxNQUFNLFVBQVU7QUFDaEIsTUFBTSxVQUFVO0FBQ2hCLE1BQU0sYUFBYTtBQUNuQixNQUFNLGFBQWE7QUFDbkIsTUFBTSxpQkFBaUI7QUFFdkIsTUFBTSxnQkFBZ0I7QUFDdEIsTUFBTSxjQUFjO0FBQ3BCLE1BQU0saUJBQWlCO0FBQ3ZCLE1BQU0saUJBQWlCO0FBYXZCLE1BQU0scUJBQU4sTUFBeUI7QUFBQSxJQUM5QixTQUFxQjtBQUFBLElBQ3JCLFNBQVM7QUFBQSxJQUNULE9BQWlCO0FBQUEsSUFFakIsY0FBYztBQUFBLElBQ2QsV0FBVztBQUFBLElBQ1gsZUFBZTtBQUFBLElBQ2YsU0FBUztBQUFBLElBQ1QsUUFBUTtBQUFBLElBQ1IsWUFBWTtBQUFBLElBQ1osWUFBWTtBQUFBLElBQ1osUUFBUTtBQUFBLElBQ1IsZ0JBQWdCO0FBQUEsSUFDaEIsd0JBQXdCO0FBQUEsSUFDeEIsd0JBQXdCO0FBQUEsSUFDeEIsc0JBQXNCO0FBQUEsSUFDdEIsUUFBUTtBQUFBLElBQ1IsYUFBYTtBQUFBLElBRWIsT0FBTztBQUFBLElBQ1AsYUFBYTtBQUFBLElBQ2IsaUJBQWlCO0FBQUEsSUFDakIsZUFBZTtBQUFBLElBQ2Ysa0JBQWtCO0FBQUEsSUFDbEIsbUJBQW1CO0FBQUEsSUFDbkIsWUFBWTtBQUFBLElBQ1osb0JBQW9CO0FBQUEsSUFDcEIsdUJBQXVCO0FBQUEsSUFDdkIsWUFBWTtBQUFBLElBRVosWUFBWTtBQUFBLElBQ1osWUFBMEM7QUFBQSxJQUMxQyxhQUFhO0FBQUEsSUFDYixpQkFBaUI7QUFBQSxJQUVqQixjQUFjLEVBQUUsR0FBRyxVQUFVLEtBQUssR0FBRyxVQUFVLElBQUk7QUFBQSxJQUVuRCxXQUFxQixDQUFDO0FBQUEsSUFDdEIsWUFBd0IsQ0FBQztBQUFBLElBQ3pCLFVBQTBCLENBQUM7QUFBQSxJQUMzQixZQUE0QixDQUFDO0FBQUEsSUFDN0IsT0FBdUIsQ0FBQztBQUFBLElBQ3hCLGFBQTBCLENBQUM7QUFBQSxJQUMzQixPQUF5QixDQUFDO0FBQUEsSUFDMUIsWUFBMkIsQ0FBQztBQUFBLElBQzVCLFdBQThCLENBQUM7QUFBQSxJQUMvQixTQUFxQixDQUFDO0FBQUEsSUFFZCxTQUFTO0FBQUEsSUFDVCxpQkFBNkI7QUFBQSxJQUM3QixXQUFXO0FBQUEsSUFFbkIsY0FBYztBQUNaLFdBQUssaUJBQWlCO0FBQUEsSUFDeEI7QUFBQSxJQUVRLE9BQWU7QUFDckIsV0FBSyxXQUFZLEtBQUssV0FBVyxVQUFVLGVBQWdCO0FBQzNELGFBQU8sS0FBSyxXQUFXO0FBQUEsSUFDekI7QUFBQSxJQUVRLFVBQVUsS0FBYSxLQUFxQjtBQUNsRCxhQUFPLE1BQU0sS0FBSyxLQUFLLEtBQUssTUFBTTtBQUFBLElBQ3BDO0FBQUEsSUFFQSxXQUFXLFdBQW1CLFdBQXlCO0FBQ3JELFdBQUssWUFBWSxLQUFLLElBQUksS0FBSyxXQUFXLFNBQVM7QUFDbkQsV0FBSyxZQUFZLEtBQUssSUFBSSxLQUFLLFdBQVcsU0FBUztBQUFBLElBQ3JEO0FBQUEsSUFFQSxtQkFBeUI7QUFDdkIsV0FBSyxXQUFXLENBQUM7QUFDakIsV0FBSyxZQUFZLENBQUM7QUFDbEIsV0FBSyxVQUFVLENBQUM7QUFDaEIsV0FBSyxZQUFZLENBQUM7QUFDbEIsV0FBSyxhQUFhLENBQUM7QUFDbkIsV0FBSyxPQUFPLENBQUM7QUFDYixXQUFLLFlBQVksQ0FBQztBQUNsQixXQUFLLFdBQVcsQ0FBQztBQUNqQixXQUFLLE9BQU8sQ0FBQztBQUNiLGVBQVMsSUFBSSxHQUFHLElBQUksSUFBSSxLQUFLO0FBQzNCLGFBQUssS0FBSyxLQUFLLEtBQUssVUFBVSxLQUFLLFVBQVUsR0FBRyxPQUFPLENBQUMsQ0FBQztBQUFBLE1BQzNEO0FBQUEsSUFDRjtBQUFBLElBRUEsY0FBb0I7QUFDbEIsV0FBSyxTQUFTO0FBQ2QsV0FBSyxTQUFTO0FBQ2QsV0FBSyxPQUFPO0FBQ1osV0FBSyxjQUFjO0FBQ25CLFdBQUssV0FBVztBQUNoQixXQUFLLGVBQWU7QUFDcEIsV0FBSyxTQUFTO0FBQ2QsV0FBSyxRQUFRO0FBQ2IsV0FBSyxRQUFRO0FBQ2IsV0FBSyxnQkFBZ0I7QUFDckIsV0FBSyx3QkFBd0I7QUFDN0IsV0FBSyx3QkFBd0I7QUFDN0IsV0FBSyxzQkFBc0I7QUFDM0IsV0FBSyxRQUFRO0FBQ2IsV0FBSyxhQUFhO0FBQ2xCLFdBQUssa0JBQWtCO0FBQ3ZCLFdBQUssbUJBQW1CO0FBQ3hCLFdBQUssWUFBWTtBQUNqQixXQUFLLG9CQUFvQjtBQUN6QixXQUFLLHVCQUF1QjtBQUM1QixXQUFLLFlBQVk7QUFDakIsV0FBSyxpQkFBaUI7QUFDdEIsV0FBSyxZQUFZO0FBQ2pCLFdBQUssYUFBYTtBQUVsQixXQUFLLGlCQUFpQjtBQUV0QixZQUFNLFFBQVEsS0FBSyxZQUFZLE9BQU8sS0FBSyxHQUFHO0FBQzlDLFVBQUksT0FBTztBQUNULGFBQUssaUJBQWlCLE1BQU0sSUFBSSxNQUFNLFFBQVEsTUFBTSxhQUFhLEdBQUcsTUFBTSxFQUFFO0FBQzVFLGFBQUssaUJBQWlCLE1BQU0sSUFBSSxNQUFNLFFBQVEsTUFBTSxhQUFhLEdBQUcsTUFBTSxFQUFFO0FBQUEsTUFDOUU7QUFDQSxXQUFLLFVBQVUsbUNBQThCLFVBQVUsR0FBRztBQUFBLElBQzVEO0FBQUEsSUFFUSxVQUFVLEdBQXlCO0FBQ3pDLFlBQU0sUUFBUSxLQUFLLFVBQVUsYUFBYSxJQUFJLGFBQWEsRUFBRTtBQUM3RCxZQUFNLGFBQWEsS0FBSyxJQUFJLFFBQVEsVUFBVSxHQUFHLE1BQU0sYUFBYSxjQUFjO0FBQ2xGLFlBQU0sY0FBYyxPQUFPLE9BQU8sYUFBYTtBQUMvQyxZQUFNLFFBQVEsS0FBSyxVQUFVLE9BQU8sSUFBSTtBQUN4QyxhQUFPO0FBQUEsUUFDTCxJQUFJLEtBQUs7QUFBQSxRQUNUO0FBQUEsUUFDQSxHQUFHO0FBQUEsUUFDSCxJQUFJLEtBQUssVUFBVSxLQUFLLEdBQUcsSUFBSTtBQUFBLFFBQy9CLElBQUksS0FBSyxVQUFVLElBQUksQ0FBQztBQUFBLFFBQ3hCLFFBQVEsTUFBTSxRQUFRO0FBQUEsUUFDdEIsT0FBTyxLQUFLLFVBQVUsR0FBRyxLQUFLLEtBQUssQ0FBQztBQUFBLFFBQ3BDLE1BQU0sS0FBSyxVQUFVLE1BQU0sR0FBRztBQUFBLFFBQzlCO0FBQUEsUUFDQSxpQkFBaUI7QUFBQSxRQUNqQixTQUFTO0FBQUEsTUFDWDtBQUFBLElBQ0Y7QUFBQSxJQUVRLFlBQVksWUFBeUIsU0FBa0IsYUFBcUM7QUFDbEcsWUFBTSxPQUFtQixlQUFlLEtBQUssbUJBQW1CLFFBQVEsV0FBVztBQUNuRixXQUFLLGlCQUFpQjtBQUV0QixZQUFNLFFBQVEsZUFBZSxLQUFLLElBQUksS0FBSyxNQUFNLEtBQUssUUFBUSxLQUFLLEtBQUssVUFBVSxLQUFLLEVBQUUsQ0FBQztBQUMxRixVQUFJLElBQUksV0FBVyxLQUFLLFVBQVUsS0FBSyxHQUFHO0FBRzFDLGVBQVMsVUFBVSxHQUFHLFVBQVUsTUFBTSxZQUFZLFFBQVcsV0FBVztBQUN0RSxjQUFNLFlBQVksS0FBSyxVQUFVLEtBQUssR0FBRztBQUN6QyxjQUFNLFdBQVcsS0FBSyxTQUFTO0FBQUEsVUFDN0IsQ0FBQyxNQUFNLEVBQUUsU0FBUyxRQUFRLEtBQUssSUFBSSxFQUFFLElBQUksU0FBUyxLQUFLLEVBQUUsUUFBUSxTQUFTLE9BQU87QUFBQSxRQUNuRjtBQUNBLFlBQUksQ0FBQyxVQUFVO0FBQ2IsY0FBSTtBQUNKO0FBQUEsUUFDRjtBQUFBLE1BQ0Y7QUFFQSxZQUFNLFNBQWlCO0FBQUEsUUFDckIsSUFBSSxLQUFLO0FBQUEsUUFDVDtBQUFBLFFBQ0E7QUFBQSxRQUNBO0FBQUEsUUFDQSxPQUFPO0FBQUEsUUFDUCxjQUFjO0FBQUEsUUFDZCxlQUFlO0FBQUEsUUFDZixPQUFPO0FBQUEsUUFDUCxlQUFlO0FBQUEsUUFDZixVQUFVO0FBQUEsUUFDVixXQUFXO0FBQUEsUUFDWCxlQUFlO0FBQUEsTUFDakI7QUFDQSxXQUFLLFNBQVMsS0FBSyxNQUFNO0FBQ3pCLFdBQUssT0FBTyxLQUFLLEVBQUUsTUFBTSxlQUFlLEdBQUcsT0FBTyxHQUFHLEdBQUcsU0FBUyxRQUFRLGFBQWEsV0FBVyxDQUFDO0FBQ2xHLGFBQU87QUFBQSxJQUNUO0FBQUEsSUFFUSxpQkFBaUIsR0FBVyxHQUFXLFVBQTRCO0FBQ3pFLFlBQU0sSUFBYztBQUFBLFFBQ2xCLElBQUksS0FBSztBQUFBLFFBQ1Q7QUFBQSxRQUNBO0FBQUEsUUFDQTtBQUFBLFFBQ0EsUUFBUTtBQUFBLFFBQ1IsWUFBWSxLQUFLLFVBQVUsR0FBRyxLQUFLLEtBQUssQ0FBQztBQUFBLFFBQ3pDLFFBQVEsS0FBSztBQUFBLE1BQ2Y7QUFDQSxXQUFLLFVBQVUsS0FBSyxDQUFDO0FBQ3JCLGFBQU87QUFBQSxJQUNUO0FBQUEsSUFFQSxVQUFVLE1BQWMsT0FBcUMsVUFBVSxXQUFXLEtBQVc7QUFDM0YsV0FBSyxZQUFZO0FBQ2pCLFdBQUssWUFBWTtBQUNqQixXQUFLLGFBQWE7QUFBQSxJQUNwQjtBQUFBLElBRUEsV0FBVyxHQUFXLEdBQVcsTUFBYyxRQUFRLFdBQWlCO0FBQ3RFLFdBQUssU0FBUyxLQUFLLEVBQUUsR0FBRyxHQUFHLE1BQU0sT0FBTyxNQUFNLE1BQU0sU0FBUyxLQUFLLENBQUM7QUFBQSxJQUNyRTtBQUFBLElBRUEsZUFBZSxHQUFXLEdBQVcsT0FBZSxPQUFlLFFBQVEsS0FBVztBQUNwRixlQUFTLElBQUksR0FBRyxJQUFJLE9BQU8sS0FBSztBQUM5QixjQUFNLElBQUksS0FBSyxVQUFVLEdBQUcsS0FBSyxLQUFLLENBQUM7QUFDdkMsY0FBTSxLQUFLLEtBQUssVUFBVSxRQUFRLE1BQU0sS0FBSztBQUM3QyxjQUFNLE9BQU8sS0FBSyxVQUFVLE1BQU0sSUFBSTtBQUN0QyxhQUFLLFVBQVUsS0FBSztBQUFBLFVBQ2xCO0FBQUEsVUFDQTtBQUFBLFVBQ0EsSUFBSSxLQUFLLElBQUksQ0FBQyxJQUFJO0FBQUEsVUFDbEIsSUFBSSxLQUFLLElBQUksQ0FBQyxJQUFJO0FBQUEsVUFDbEI7QUFBQSxVQUNBLFNBQVM7QUFBQSxVQUNULE1BQU0sS0FBSyxVQUFVLEtBQUssR0FBRztBQUFBLFVBQzdCO0FBQUEsUUFDRixDQUFDO0FBQUEsTUFDSDtBQUNBLFVBQUksS0FBSyxVQUFVLFNBQVMsS0FBSztBQUMvQixhQUFLLFVBQVUsT0FBTyxHQUFHLEtBQUssVUFBVSxTQUFTLEdBQUc7QUFBQSxNQUN0RDtBQUFBLElBQ0Y7QUFBQSxJQUVBLHNCQUFrRDtBQUNoRCxVQUFJLEtBQUssbUJBQW1CLEtBQUssS0FBSyxXQUFXLFdBQVc7QUFDMUQsZUFBTyxFQUFFLElBQUksR0FBRyxJQUFJLEVBQUU7QUFBQSxNQUN4QjtBQUNBLGFBQU87QUFBQSxRQUNMLElBQUksS0FBSyxJQUFJLEtBQUssT0FBTyxFQUFFLElBQUksSUFBSSxLQUFLLElBQUksS0FBSyxPQUFPLEVBQUUsSUFBSTtBQUFBLFFBQzlELElBQUksS0FBSyxJQUFJLEtBQUssT0FBTyxFQUFFLElBQUksSUFBSSxLQUFLLElBQUksS0FBSyxPQUFPLEVBQUUsSUFBSTtBQUFBLE1BQ2hFO0FBQUEsSUFDRjtBQUFBLElBRUEsZUFBZSxHQUFXLEdBQVcsY0FBYyxJQUFxQjtBQUN0RSxVQUFJLE9BQXdCO0FBQzVCLFVBQUksV0FBVztBQUNmLGlCQUFXLEtBQUssS0FBSyxXQUFXO0FBQzlCLGNBQU0sSUFBSSxLQUFLLE1BQU0sRUFBRSxJQUFJLEdBQUcsRUFBRSxJQUFJLENBQUM7QUFDckMsWUFBSSxLQUFLLEVBQUUsU0FBUyxlQUFlLElBQUksVUFBVTtBQUMvQyxpQkFBTztBQUNQLHFCQUFXO0FBQUEsUUFDYjtBQUFBLE1BQ0Y7QUFDQSxhQUFPO0FBQUEsSUFDVDtBQUFBLElBRUEsb0JBQW9CLEdBQVcsR0FBMEU7QUFDdkcsaUJBQVcsS0FBSyxLQUFLLFVBQVU7QUFDN0IsY0FBTSxRQUFRLEVBQUUsU0FBUyxRQUFRLGFBQWE7QUFDOUMsY0FBTSxRQUFRLEVBQUUsUUFBUSxNQUFNO0FBQzlCLFlBQUksSUFBSSxFQUFFLElBQUksU0FBUyxJQUFJLEVBQUUsSUFBSSxNQUFPO0FBRXhDLGNBQU0sT0FBTyxFQUFFLFNBQVMsUUFBUSxRQUFRLEVBQUUsUUFBUSxLQUFLLFFBQVE7QUFDL0QsY0FBTSxPQUFPLEVBQUUsU0FBUyxRQUFRLFFBQVEsS0FBSyxRQUFRLEVBQUUsUUFBUTtBQUMvRCxZQUFJLEtBQUssUUFBUSxLQUFLLE1BQU07QUFDMUIsZ0JBQU0sV0FBVyxLQUFLLElBQUksRUFBRSxJQUFJLFFBQVEsR0FBRyxLQUFLLElBQUksRUFBRSxJQUFJLFFBQVEsR0FBRyxDQUFDLENBQUM7QUFDdkUsZ0JBQU0sV0FBVyxLQUFLLElBQUksT0FBTyxHQUFHLEtBQUssSUFBSSxPQUFPLEdBQUcsQ0FBQyxDQUFDO0FBQ3pELGlCQUFPLEVBQUUsUUFBUSxHQUFHLFVBQVUsU0FBUztBQUFBLFFBQ3pDO0FBQUEsTUFDRjtBQUNBLGFBQU87QUFBQSxJQUNUO0FBQUEsSUFFQSxtQkFBbUIsR0FBVyxHQUEwQjtBQUN0RCxpQkFBVyxLQUFLLEtBQUssVUFBVTtBQUM3QixZQUFJLEVBQUUsVUFBVSxTQUFVO0FBQzFCLGNBQU0sUUFBUSxFQUFFLFNBQVMsUUFBUSxhQUFhO0FBQzlDLGNBQU0sS0FBSyxFQUFFLFNBQVMsUUFBUSxRQUFRLEtBQUssUUFBUTtBQUNuRCxZQUFJLEtBQUssSUFBSSxJQUFJLEVBQUUsQ0FBQyxLQUFLLEVBQUUsUUFBUSxPQUFPLE1BQU0sS0FBSyxJQUFJLElBQUksRUFBRSxLQUFLLElBQUk7QUFDdEUsaUJBQU87QUFBQSxRQUNUO0FBQUEsTUFDRjtBQUNBLGFBQU87QUFBQSxJQUNUO0FBQUEsSUFFQSxvQkFBb0IsR0FBVyxHQUFXLFdBQTZCO0FBRXJFLGVBQVMsSUFBSSxLQUFLLFdBQVcsU0FBUyxHQUFHLEtBQUssR0FBRyxLQUFLO0FBQ3BELGNBQU0sSUFBSSxLQUFLLFdBQVcsQ0FBQztBQUMzQixZQUFJLEtBQUssTUFBTSxFQUFFLElBQUksR0FBRyxFQUFFLElBQUksQ0FBQyxLQUFLLEVBQUUsU0FBUyxJQUFJO0FBQ2pELFlBQUUsTUFBTSxZQUFZLElBQUk7QUFDeEIsWUFBRSxXQUFXO0FBQ2IsY0FBSSxFQUFFLE1BQU0sR0FBRztBQUNiLGlCQUFLLFdBQVcsT0FBTyxHQUFHLENBQUM7QUFDM0IsaUJBQUssV0FBVyxLQUFLLElBQUksSUFBSSxLQUFLLFlBQVksRUFBRSxTQUFTLEtBQUssRUFBRTtBQUNoRSxrQkFBTSxNQUFNO0FBQ1osaUJBQUssU0FBUyxHQUFHO0FBQ2pCLGlCQUFLLFNBQVMsS0FBSyxJQUFJLEtBQUssS0FBSyxTQUFTLENBQUM7QUFDM0MsaUJBQUssZUFBZSxFQUFFLEdBQUcsRUFBRSxHQUFHLElBQUksWUFBWSxVQUFXLFVBQVUsR0FBRztBQUN0RSxpQkFBSyxXQUFXLEVBQUUsR0FBRyxFQUFFLElBQUksSUFBSSxpQkFBaUIsR0FBRyxJQUFJLFlBQVksWUFBWSxTQUFTO0FBQ3hGLGlCQUFLLE9BQU8sS0FBSyxFQUFFLE1BQU0sWUFBWSxZQUFZLFFBQVEsR0FBRyxFQUFFLEdBQUcsR0FBRyxFQUFFLEVBQUUsQ0FBQztBQUFBLFVBQzNFLE9BQU87QUFDTCxpQkFBSyxlQUFlLEVBQUUsR0FBRyxFQUFFLEdBQUcsR0FBRyxVQUFVLEVBQUU7QUFDN0MsaUJBQUssV0FBVyxFQUFFLEdBQUcsRUFBRSxJQUFJLElBQUksWUFBWSxTQUFTO0FBQ3BELGlCQUFLLE9BQU8sS0FBSyxFQUFFLE1BQU0sUUFBUSxHQUFHLEVBQUUsR0FBRyxHQUFHLEVBQUUsRUFBRSxDQUFDO0FBQUEsVUFDbkQ7QUFDQSxpQkFBTztBQUFBLFFBQ1Q7QUFBQSxNQUNGO0FBR0EsaUJBQVcsS0FBSyxLQUFLLE1BQU07QUFDekIsWUFBSSxLQUFLLE1BQU0sRUFBRSxJQUFJLEdBQUcsRUFBRSxJQUFJLENBQUMsS0FBSyxFQUFFLFNBQVMsSUFBSTtBQUNqRCxZQUFFLGNBQWM7QUFDaEIsWUFBRSxpQkFBaUI7QUFDbkIsWUFBRSxXQUFXO0FBQ2IsZ0JBQU0sWUFBWSxLQUFLLE1BQU0sRUFBRSxJQUFJLEdBQUcsRUFBRSxJQUFJLENBQUM7QUFDN0MsWUFBRSxLQUFLLEtBQUssSUFBSSxTQUFTLElBQUksTUFBTTtBQUNuQyxZQUFFLEtBQUssS0FBSyxJQUFJLFNBQVMsSUFBSTtBQUM3QixlQUFLLFNBQVMsRUFBRTtBQUNoQixlQUFLLGVBQWUsRUFBRSxHQUFHLEVBQUUsR0FBRyxJQUFJLFVBQVUsR0FBRztBQUMvQyxlQUFLLFdBQVcsRUFBRSxHQUFHLEVBQUUsSUFBSSxJQUFJLGtCQUFrQixTQUFTO0FBQzFELGVBQUssT0FBTyxLQUFLLEVBQUUsTUFBTSxRQUFRLEdBQUcsRUFBRSxHQUFHLEdBQUcsRUFBRSxFQUFFLENBQUM7QUFDakQsaUJBQU87QUFBQSxRQUNUO0FBQUEsTUFDRjtBQUVBLGFBQU87QUFBQSxJQUNUO0FBQUEsSUFFQSxpQkFBaUIsR0FBVyxHQUE0QjtBQUN0RCxVQUFJLEtBQUssV0FBVyxhQUFhLEtBQUssT0FBUSxRQUFPO0FBQ3JELFlBQU0sV0FBVyxLQUFLLGVBQWUsR0FBRyxHQUFHLEVBQUU7QUFDN0MsVUFBSSxTQUFVLFFBQU87QUFFckIsWUFBTSxPQUFPLEtBQUssb0JBQW9CLEdBQUcsQ0FBQztBQUMxQyxVQUFJLENBQUMsS0FBTSxRQUFPO0FBRWxCLFVBQUksS0FBSyxTQUFTLGVBQWU7QUFDL0IsYUFBSyxXQUFXLEdBQUcsSUFBSSxJQUFJLGtCQUFrQixTQUFTO0FBQ3RELGVBQU87QUFBQSxNQUNUO0FBRUEsV0FBSyxVQUFVO0FBQ2YsWUFBTSxJQUFJLEtBQUssaUJBQWlCLEtBQUssVUFBVSxLQUFLLFVBQVUsS0FBSyxPQUFPLEVBQUU7QUFDNUUsV0FBSyxlQUFlLEVBQUUsR0FBRyxFQUFFLEdBQUcsSUFBSSxVQUFVLEVBQUU7QUFDOUMsV0FBSyxPQUFPLEtBQUssRUFBRSxNQUFNLFlBQVksR0FBRyxFQUFFLEdBQUcsR0FBRyxFQUFFLEVBQUUsQ0FBQztBQUNyRCxhQUFPO0FBQUEsSUFDVDtBQUFBLElBRUEsZUFBZSxLQUFhLEtBQWtDO0FBQzVELFVBQUksS0FBSyxXQUFXLGFBQWEsS0FBSyxPQUFRLFFBQU87QUFDckQsVUFBSSxRQUFRLElBQUssUUFBTztBQUV4QixZQUFNLElBQUksS0FBSyxVQUFVLEtBQUssQ0FBQyxNQUFNLEVBQUUsT0FBTyxHQUFHO0FBQ2pELFlBQU0sSUFBSSxLQUFLLFVBQVUsS0FBSyxDQUFDLE1BQU0sRUFBRSxPQUFPLEdBQUc7QUFDakQsVUFBSSxDQUFDLEtBQUssQ0FBQyxFQUFHLFFBQU87QUFFckIsWUFBTSxPQUFPLEtBQUssTUFBTSxFQUFFLElBQUksRUFBRSxHQUFHLEVBQUUsSUFBSSxFQUFFLENBQUM7QUFDNUMsVUFBSSxPQUFPLGtCQUFrQixPQUFPLElBQUk7QUFDdEMsYUFBSyxZQUFZLEVBQUUsSUFBSSxFQUFFLEtBQUssTUFBTSxFQUFFLElBQUksRUFBRSxLQUFLLEtBQUssb0JBQW9CLFNBQVM7QUFDbkYsZUFBTztBQUFBLE1BQ1Q7QUFFQSxZQUFNLFNBQVMsS0FBSyxRQUFRO0FBQUEsUUFDMUIsQ0FBQyxNQUFPLEVBQUUsUUFBUSxPQUFPLEVBQUUsUUFBUSxPQUFTLEVBQUUsUUFBUSxPQUFPLEVBQUUsUUFBUTtBQUFBLE1BQ3pFO0FBQ0EsVUFBSSxPQUFRLFFBQU87QUFFbkIsVUFBSSxLQUFLLFNBQVMsYUFBYTtBQUM3QixhQUFLLFlBQVksRUFBRSxJQUFJLEVBQUUsS0FBSyxNQUFNLEVBQUUsSUFBSSxFQUFFLEtBQUssS0FBSyxrQkFBa0IsU0FBUztBQUNqRixlQUFPO0FBQUEsTUFDVDtBQUVBLFdBQUssVUFBVTtBQUNmLFlBQU0sV0FBVyxFQUFFO0FBQ25CLFlBQU0sZ0JBQWdCLEtBQUssVUFBVTtBQUVyQyxZQUFNLFNBQXVCO0FBQUEsUUFDM0IsSUFBSSxLQUFLO0FBQUEsUUFDVDtBQUFBLFFBQ0E7QUFBQSxRQUNBO0FBQUEsUUFDQSxRQUFRO0FBQUEsUUFDUixXQUFXO0FBQUEsUUFDWCxTQUFTO0FBQUEsUUFDVCxjQUFjO0FBQUEsUUFDZCxXQUFXO0FBQUEsUUFDWCxZQUFZO0FBQUEsTUFDZDtBQUNBLFdBQUssUUFBUSxLQUFLLE1BQU07QUFDeEIsV0FBSyxpQkFBaUI7QUFFdEIsWUFBTSxRQUFRLEVBQUUsSUFBSSxFQUFFLEtBQUs7QUFDM0IsWUFBTSxRQUFRLEVBQUUsSUFBSSxFQUFFLEtBQUs7QUFDM0IsV0FBSyxlQUFlLE1BQU0sTUFBTSxJQUFJLFVBQVUsRUFBRTtBQUVoRCxVQUFJLEtBQUssVUFBVSxTQUFTLGVBQWU7QUFDekMsYUFBSyxTQUFTLEVBQUU7QUFDaEIsYUFBSyxXQUFXLE1BQU0sT0FBTyxJQUFJLG1CQUFtQixTQUFTO0FBQzdELGFBQUssT0FBTyxLQUFLLEVBQUUsTUFBTSxTQUFTLEdBQUcsTUFBTSxHQUFHLEtBQUssQ0FBQztBQUFBLE1BQ3RELE9BQU87QUFDTCxhQUFLLFNBQVMsRUFBRTtBQUNoQixhQUFLLE9BQU8sS0FBSyxFQUFFLE1BQU0sU0FBUyxHQUFHLE1BQU0sR0FBRyxLQUFLLENBQUM7QUFBQSxNQUN0RDtBQUVBLGFBQU87QUFBQSxJQUNUO0FBQUEsSUFFQSxrQkFBa0IsR0FBVyxHQUFvQjtBQUMvQyxVQUFJLEtBQUssV0FBVyxhQUFhLEtBQUssT0FBUSxRQUFPO0FBR3JELFVBQUksS0FBSyxvQkFBb0IsR0FBRyxHQUFHLElBQUksR0FBRztBQUN4QyxlQUFPO0FBQUEsTUFDVDtBQUVBLFlBQU0sU0FBUyxLQUFLLG1CQUFtQixHQUFHLENBQUM7QUFDM0MsVUFBSSxRQUFRO0FBQ1YsYUFBSyxlQUFlLE1BQU07QUFDMUIsZUFBTztBQUFBLE1BQ1Q7QUFHQSxpQkFBVyxLQUFLLEtBQUssVUFBVTtBQUM3QixjQUFNLFFBQVEsRUFBRSxTQUFTLFFBQVEsYUFBYTtBQUM5QyxZQUFJLEtBQUssSUFBSSxJQUFJLEVBQUUsQ0FBQyxLQUFLLEVBQUUsUUFBUSxRQUFRLEtBQUssSUFBSSxJQUFJLEtBQUssS0FBSyxJQUFJO0FBQ3BFLGNBQUksRUFBRSxVQUFVLFVBQVU7QUFDeEIsaUJBQUssV0FBVyxFQUFFLEdBQUcsT0FBTyxXQUFXLEtBQUssTUFBTSxFQUFFLGdCQUFnQixHQUFHLENBQUMsS0FBSyxTQUFTO0FBQ3RGLG1CQUFPO0FBQUEsVUFDVDtBQUFBLFFBQ0Y7QUFBQSxNQUNGO0FBQ0EsYUFBTztBQUFBLElBQ1Q7QUFBQSxJQUVRLGVBQWUsUUFBc0I7QUFDM0MsWUFBTSxRQUFRLE9BQU8sU0FBUyxRQUFRLGFBQWE7QUFFbkQsaUJBQVcsS0FBSyxLQUFLLFdBQVc7QUFDOUIsWUFBSSxFQUFFLGFBQWEsT0FBTyxJQUFJO0FBQzVCLGVBQUssZUFBZSxFQUFFLEdBQUcsRUFBRSxHQUFHLElBQUksU0FBVSxHQUFHO0FBQUEsUUFDakQ7QUFBQSxNQUNGO0FBQ0EsV0FBSyxZQUFZLEtBQUssVUFBVSxPQUFPLENBQUMsTUFBTSxFQUFFLGFBQWEsT0FBTyxFQUFFO0FBQ3RFLFdBQUssVUFBVSxLQUFLLFFBQVEsT0FBTyxDQUFDLE1BQU0sRUFBRSxhQUFhLE9BQU8sRUFBRTtBQUNsRSxXQUFLLFdBQVcsS0FBSyxTQUFTLE9BQU8sQ0FBQyxNQUFNLEVBQUUsT0FBTyxPQUFPLEVBQUU7QUFDOUQsV0FBSyxpQkFBaUI7QUFHdEIsWUFBTSxNQUFNLEtBQUssTUFBTSxNQUFNLEtBQUssS0FBSztBQUN2QyxXQUFLLFNBQVMsR0FBRztBQUNqQixXQUFLLFFBQVEsS0FBSyxJQUFJLEdBQUcsS0FBSyxRQUFRLEdBQUc7QUFDekMsV0FBSyxhQUFhO0FBQ2xCLFdBQUssU0FBUyxLQUFLLElBQUksS0FBSyxLQUFLLFNBQVMsRUFBRTtBQUM1QyxXQUFLLGNBQWMsS0FBSyxJQUFJLEtBQUssS0FBSyxjQUFjLENBQUM7QUFDckQsV0FBSyxXQUFXLEtBQUssSUFBSSxJQUFJLEtBQUssV0FBVyxFQUFFO0FBRS9DLFdBQUsseUJBQXlCO0FBQzlCLFdBQUssdUJBQXVCO0FBRTVCLFdBQUssZUFBZSxPQUFPLEdBQUcsT0FBTyxJQUFJLFNBQVUsR0FBRztBQUN0RCxXQUFLLGVBQWUsT0FBTyxHQUFHLE9BQU8sSUFBSSxVQUFVLEdBQUc7QUFDdEQsV0FBSyxXQUFXLE9BQU8sR0FBRyxTQUFTLE9BQU8sU0FBUyxRQUFRLEtBQUssTUFBTSxtQkFBbUIsR0FBRyxJQUFJLFNBQVM7QUFDekcsV0FBSyxPQUFPLEtBQUssRUFBRSxNQUFNLFdBQVcsR0FBRyxPQUFPLEdBQUcsR0FBRyxNQUFNLENBQUM7QUFDM0QsV0FBSyxPQUFPLEtBQUssRUFBRSxNQUFNLFNBQVMsR0FBRyxPQUFPLEdBQUcsR0FBRyxNQUFNLENBQUM7QUFHekQsVUFBSSxLQUFLLHlCQUF5QixLQUFLLHVCQUF1QjtBQUM1RCxhQUFLLGFBQWE7QUFBQSxNQUNwQixXQUFXLEtBQUssU0FBUyxXQUFXLEdBQUc7QUFDckMsYUFBSyxvQkFBb0I7QUFBQSxNQUMzQjtBQUFBLElBQ0Y7QUFBQSxJQUVRLGVBQXFCO0FBQzNCLFdBQUssaUJBQWlCO0FBQ3RCLFdBQUssU0FBUztBQUNkLFdBQUssWUFBWSxLQUFLLElBQUksS0FBSyxXQUFXLEtBQUssS0FBSztBQUNwRCxXQUFLLHdCQUF3QjtBQUM3QixXQUFLLHdCQUF3QixLQUFLLElBQUksR0FBRyxJQUFJLEtBQUssS0FBSztBQUN2RCxZQUFNLFFBQVEsTUFBTSxLQUFLO0FBQ3pCLFdBQUssU0FBUyxLQUFLO0FBQ25CLFdBQUssU0FBUyxLQUFLLElBQUksS0FBSyxLQUFLLFNBQVMsRUFBRTtBQUM1QyxXQUFLLGNBQWMsS0FBSyxJQUFJLEtBQUssS0FBSyxjQUFjLEVBQUU7QUFDdEQsV0FBSyxVQUFVLFNBQVMsS0FBSyxLQUFLLFlBQU8sS0FBSyxpQkFBaUIsUUFBUSxDQUFHO0FBQzFFLFdBQUssT0FBTyxLQUFLLEVBQUUsTUFBTSxjQUFjLENBQUM7QUFDeEMsV0FBSyxvQkFBb0I7QUFBQSxJQUMzQjtBQUFBLElBRVEsU0FBUyxRQUFzQjtBQUNyQyxXQUFLLFNBQVM7QUFDZCxVQUFJLEtBQUssUUFBUSxLQUFLLFdBQVc7QUFDL0IsYUFBSyxZQUFZLEtBQUs7QUFBQSxNQUN4QjtBQUFBLElBQ0Y7QUFBQSxJQUVBLG1CQUF5QjtBQUN2QixZQUFNLE1BQU0sb0JBQUksSUFBeUI7QUFDekMsaUJBQVcsS0FBSyxLQUFLLFNBQVM7QUFDNUIsVUFBRSxlQUFlO0FBQ2pCLFlBQUksQ0FBQyxJQUFJLElBQUksRUFBRSxHQUFHLEVBQUcsS0FBSSxJQUFJLEVBQUUsS0FBSyxvQkFBSSxJQUFJLENBQUM7QUFDN0MsWUFBSSxDQUFDLElBQUksSUFBSSxFQUFFLEdBQUcsRUFBRyxLQUFJLElBQUksRUFBRSxLQUFLLG9CQUFJLElBQUksQ0FBQztBQUM3QyxZQUFJLElBQUksRUFBRSxHQUFHLEVBQUcsSUFBSSxFQUFFLEdBQUc7QUFDekIsWUFBSSxJQUFJLEVBQUUsR0FBRyxFQUFHLElBQUksRUFBRSxHQUFHO0FBQUEsTUFDM0I7QUFFQSxZQUFNLGNBQWMsb0JBQUksSUFBc0I7QUFDOUMsaUJBQVcsS0FBSyxLQUFLLFVBQVcsYUFBWSxJQUFJLEVBQUUsSUFBSSxDQUFDO0FBRXZELFlBQU0sVUFBVSxvQkFBSSxJQUFZO0FBQ2hDLFlBQU0sZUFBK0IsQ0FBQztBQUN0QyxZQUFNLGtCQUFrQixvQkFBSSxJQUFvQjtBQUVoRCxpQkFBVyxLQUFLLEtBQUssU0FBUztBQUM1QixjQUFNLGFBQWEsSUFBSSxJQUFJLEVBQUUsR0FBRztBQUNoQyxjQUFNLGFBQWEsSUFBSSxJQUFJLEVBQUUsR0FBRztBQUNoQyxZQUFJLENBQUMsY0FBYyxDQUFDLFdBQVk7QUFFaEMsbUJBQVcsT0FBTyxZQUFZO0FBQzVCLGNBQUksUUFBUSxFQUFFLE9BQU8sV0FBVyxJQUFJLEdBQUcsR0FBRztBQUN4QyxjQUFFLGVBQWU7QUFDakIsa0JBQU0sU0FBUyxDQUFDLEVBQUUsS0FBSyxFQUFFLEtBQUssR0FBRyxFQUFFLEtBQUssQ0FBQyxHQUFHLE1BQU0sSUFBSSxDQUFDO0FBQ3ZELGtCQUFNLE1BQU0sR0FBRyxPQUFPLENBQUMsQ0FBQyxJQUFJLE9BQU8sQ0FBQyxDQUFDLElBQUksT0FBTyxDQUFDLENBQUM7QUFDbEQsZ0JBQUksQ0FBQyxRQUFRLElBQUksR0FBRyxHQUFHO0FBQ3JCLHNCQUFRLElBQUksR0FBRztBQUNmLG9CQUFNLEtBQUssWUFBWSxJQUFJLE9BQU8sQ0FBQyxDQUFDO0FBQ3BDLG9CQUFNLEtBQUssWUFBWSxJQUFJLE9BQU8sQ0FBQyxDQUFDO0FBQ3BDLG9CQUFNLEtBQUssWUFBWSxJQUFJLE9BQU8sQ0FBQyxDQUFDO0FBQ3BDLGtCQUFJLE1BQU0sTUFBTSxJQUFJO0FBQ2xCLHNCQUFNLFNBQVMsS0FBSyxTQUFTLEtBQUssQ0FBQyxNQUFNLEVBQUUsT0FBTyxFQUFFLFFBQVE7QUFDNUQsNkJBQWEsS0FBSztBQUFBLGtCQUNoQixJQUFJLEdBQUc7QUFBQSxrQkFDUCxJQUFJLEdBQUc7QUFBQSxrQkFDUCxJQUFJLEdBQUc7QUFBQSxrQkFDUCxJQUFJLEdBQUc7QUFBQSxrQkFDUCxJQUFJLEdBQUc7QUFBQSxrQkFDUCxJQUFJLEdBQUc7QUFBQSxrQkFDUCxVQUFVLEVBQUU7QUFBQSxrQkFDWixRQUFRLFFBQVEsVUFBVTtBQUFBLGdCQUM1QixDQUFDO0FBQ0QsZ0NBQWdCLElBQUksRUFBRSxXQUFXLGdCQUFnQixJQUFJLEVBQUUsUUFBUSxLQUFLLEtBQUssQ0FBQztBQUFBLGNBQzVFO0FBQUEsWUFDRjtBQUFBLFVBQ0Y7QUFBQSxRQUNGO0FBQUEsTUFDRjtBQUVBLFdBQUssWUFBWTtBQUdqQixpQkFBVyxLQUFLLEtBQUssVUFBVTtBQUM3QixVQUFFLGdCQUFnQixnQkFBZ0IsSUFBSSxFQUFFLEVBQUUsS0FBSztBQUMvQyxjQUFNLFFBQVEsRUFBRSxTQUFTLFFBQVEsYUFBYTtBQUM5QyxjQUFNLGdCQUFnQixLQUFLLFFBQVEsT0FBTyxDQUFDLE1BQU0sRUFBRSxhQUFhLEVBQUUsRUFBRTtBQUNwRSxZQUFJLGNBQWMsV0FBVyxHQUFHO0FBQzlCLFlBQUUsZUFBZTtBQUNqQixjQUFJLEVBQUUsVUFBVSxTQUFVLEdBQUUsUUFBUTtBQUNwQztBQUFBLFFBQ0Y7QUFFQSxjQUFNLFVBQVU7QUFDaEIsWUFBSSxVQUFVO0FBQ2QsaUJBQVMsSUFBSSxHQUFHLElBQUksU0FBUyxLQUFLO0FBQ2hDLGdCQUFNLEtBQUssRUFBRSxJQUFJLEVBQUUsUUFBUSxPQUFRLEtBQUssVUFBVSxNQUFPLEVBQUUsUUFBUTtBQUNuRSxjQUFJLGVBQWU7QUFDbkIscUJBQVcsS0FBSyxlQUFlO0FBQzdCLGtCQUFNLEtBQUssWUFBWSxJQUFJLEVBQUUsR0FBRztBQUNoQyxrQkFBTSxLQUFLLFlBQVksSUFBSSxFQUFFLEdBQUc7QUFDaEMsZ0JBQUksQ0FBQyxNQUFNLENBQUMsR0FBSTtBQUNoQixrQkFBTSxJQUFJLG1CQUFtQixJQUFJLE9BQU8sR0FBRyxHQUFHLEdBQUcsR0FBRyxHQUFHLEdBQUcsR0FBRyxDQUFDO0FBQzlELGdCQUFJLElBQUksSUFBSTtBQUNWLDZCQUFlLEtBQUssSUFBSSxjQUFjLEVBQUUsZUFBZSxPQUFPLElBQUk7QUFBQSxZQUNwRTtBQUFBLFVBQ0Y7QUFDQSxxQkFBVyxLQUFLLElBQUksR0FBRyxZQUFZO0FBQUEsUUFDckM7QUFFQSxjQUFNLFdBQVcsS0FBSyxJQUFJLE1BQU0sRUFBRSxnQkFBZ0IsSUFBSTtBQUN0RCxVQUFFLGVBQWUsS0FBSyxJQUFJLEdBQUcsVUFBVSxVQUFVLFFBQVE7QUFFekQsWUFBSSxFQUFFLFVBQVUsVUFBVSxFQUFFLGdCQUFnQixnQkFBZ0I7QUFDMUQsWUFBRSxRQUFRO0FBQ1YsZUFBSyxXQUFXLEVBQUUsR0FBRyxTQUFTLEVBQUUsU0FBUyxRQUFRLEtBQUssTUFBTSw2QkFBNkIsU0FBUztBQUFBLFFBQ3BHLFdBQVcsRUFBRSxVQUFVLFlBQVksRUFBRSxlQUFlLGlCQUFpQixNQUFNO0FBQ3pFLFlBQUUsUUFBUTtBQUFBLFFBQ1o7QUFBQSxNQUNGO0FBQUEsSUFDRjtBQUFBLElBRUEsS0FBSyxPQUFxQjtBQUN4QixZQUFNLEtBQUssS0FBSyxJQUFJLE1BQU0sS0FBSyxJQUFJLEdBQUcsS0FBSyxDQUFDO0FBQzVDLFVBQUksTUFBTSxFQUFHO0FBR2IsV0FBSyxRQUFRO0FBQ2IsWUFBTSxNQUFPLEtBQUssa0JBQWtCLElBQUksTUFBTSxLQUFLLEtBQUssSUFBSSxLQUFLLEtBQUssUUFBUSxLQUFLLENBQUM7QUFDcEYsV0FBSyxjQUFlLEtBQUssTUFBTztBQUNoQyxZQUFNLFdBQVcsS0FBSyxhQUFhO0FBRW5DLFlBQU0sUUFBUSxLQUFLLElBQUksQ0FBQyxLQUFLLEtBQUssV0FBVyxRQUFRLE9BQU8sQ0FBQyxDQUFDO0FBQzlELFlBQU0sUUFBUSxPQUFPLEtBQUssSUFBSSxDQUFDLEtBQUssS0FBSyxXQUFXLE9BQVEsTUFBTSxDQUFDLENBQUM7QUFDcEUsV0FBSyxpQkFBaUIsS0FBSyxJQUFJLEdBQUcsUUFBUSxLQUFLO0FBRS9DLFlBQU0sWUFBWSxJQUFJLEtBQUssaUJBQWlCLFFBQVEsS0FBSyxrQkFBa0IsSUFBSSxNQUFNO0FBQ3JGLFdBQUssZ0JBQWdCLEtBQUssZUFBZSxLQUFLLEtBQUssYUFBYTtBQUVoRSxXQUFLLDJCQUEyQixFQUFFO0FBRWxDLFVBQUksS0FBSyxXQUFXLGFBQWEsS0FBSyxRQUFRO0FBQzVDLGFBQUssV0FBVyxJQUFJLFdBQVcsS0FBSztBQUNwQztBQUFBLE1BQ0Y7QUFHQSxVQUFJLEtBQUssYUFBYSxFQUFHLE1BQUssYUFBYSxLQUFLLElBQUksR0FBRyxLQUFLLGFBQWEsRUFBRTtBQUMzRSxVQUFJLEtBQUssWUFBWSxFQUFHLE1BQUssWUFBWSxLQUFLLElBQUksR0FBRyxLQUFLLFlBQVksS0FBSyxHQUFHO0FBQzlFLFVBQUksS0FBSyx1QkFBdUIsRUFBRyxNQUFLLHVCQUF1QixLQUFLLElBQUksR0FBRyxLQUFLLHVCQUF1QixFQUFFO0FBQ3pHLFVBQUksS0FBSyxhQUFhLEdBQUc7QUFDdkIsYUFBSyxjQUFjO0FBQ25CLFlBQUksS0FBSyxjQUFjLEVBQUcsTUFBSyxRQUFRO0FBQUEsTUFDekM7QUFHQSxZQUFNLGNBQWMsT0FBTyxLQUFLLFFBQVEsSUFBSSxJQUFNO0FBQ2xELFdBQUssU0FBUyxLQUFLLElBQUksS0FBSyxLQUFLLFNBQVMsY0FBYyxFQUFFO0FBRzFELFlBQU0sZ0JBQWdCLEtBQUssVUFBVSxJQUFJLElBQUksS0FBSyxVQUFVLElBQUksSUFBSSxLQUFLLElBQUksR0FBRyxJQUFJLEtBQUssT0FBTyxLQUFLLFFBQVEsS0FBSyxDQUFDLENBQUM7QUFDcEgsWUFBTSxtQkFBbUIsS0FBSyx3QkFBd0IsS0FBSyx3QkFBd0IsS0FBSyxTQUFTO0FBQ2pHLFVBQUksbUJBQW1CLEtBQUssS0FBSyxTQUFTLFNBQVMsZUFBZTtBQUNoRSxhQUFLLHFCQUFxQjtBQUMxQixZQUFJLEtBQUsscUJBQXFCLEdBQUc7QUFDL0IsZUFBSyxZQUFZO0FBQ2pCLGVBQUssb0JBQW9CLEtBQUssSUFBSSxLQUFLLE9BQU8sS0FBSyxRQUFRLEdBQUc7QUFBQSxRQUNoRTtBQUFBLE1BQ0Y7QUFHQSxVQUFJLEtBQUssU0FBUyxHQUFHO0FBQ25CLFlBQUksS0FBSyxrQkFBa0IsR0FBRztBQUM1QixlQUFLLGtCQUFrQixLQUFLLElBQUksR0FBRyxLQUFLLGtCQUFrQixFQUFFO0FBQUEsUUFDOUQsT0FBTztBQUNMLGVBQUssb0JBQW9CO0FBQ3pCLGNBQUksS0FBSyxvQkFBb0IsR0FBRztBQUM5QixpQkFBSyxrQkFBa0I7QUFDdkIsaUJBQUssbUJBQW1CLEtBQUssSUFBSSxJQUFJLEtBQUssS0FBSyxRQUFRLEdBQUc7QUFDMUQsaUJBQUssVUFBVSxpQ0FBaUMsVUFBVSxHQUFHO0FBQzdELGlCQUFLLE9BQU8sS0FBSyxFQUFFLE1BQU0sYUFBYSxDQUFDO0FBQUEsVUFDekM7QUFBQSxRQUNGO0FBQUEsTUFDRjtBQUdBLFVBQUksS0FBSyxTQUFTLEtBQUssS0FBSyx5QkFBeUIsR0FBRztBQUN0RCxhQUFLLGFBQWE7QUFDbEIsWUFBSSxLQUFLLGFBQWEsS0FBSyxLQUFLLEtBQUssVUFBVSxLQUFLLFNBQVMsSUFBSSxJQUFJLE1BQU0sS0FBSyxRQUFRLFNBQVMsR0FBRztBQUNsRyxlQUFLLFNBQVM7QUFDZCxlQUFLLFlBQVksS0FBSyxJQUFJLElBQUksS0FBSyxLQUFLLFFBQVEsR0FBRztBQUFBLFFBQ3JEO0FBQUEsTUFDRjtBQUdBLFVBQUksY0FBYztBQUNsQixpQkFBVyxLQUFLLEtBQUssVUFBVTtBQUM3QixZQUFJLEVBQUUsVUFBVSxVQUFVO0FBQ3hCLGdCQUFNLGFBQWEsUUFBUSxLQUFLLElBQUksTUFBTSxFQUFFLGdCQUFnQixJQUFJO0FBQ2hFLFlBQUUsZ0JBQWdCLEtBQUssSUFBSSxHQUFHLEVBQUUsZ0JBQWdCLGFBQWEsRUFBRTtBQUMvRCxjQUFJLEVBQUUsaUJBQWlCLEdBQUc7QUFDeEIsY0FBRSxRQUFRO0FBQ1YsdUJBQVcsT0FBTyxLQUFLLFdBQVc7QUFDaEMsa0JBQUksSUFBSSxhQUFhLEVBQUUsR0FBSSxLQUFJLFNBQVM7QUFBQSxZQUMxQztBQUNBLGtCQUFNLFFBQVEsRUFBRSxTQUFTLFFBQVEsYUFBYTtBQUM5QyxpQkFBSyxXQUFXLEVBQUUsR0FBRyxTQUFTLEVBQUUsU0FBUyxRQUFRLEtBQUssTUFBTSx5QkFBeUIsU0FBUztBQUM5RixpQkFBSyxVQUFVLHdEQUFtRCxRQUFRLEdBQUc7QUFDN0UsaUJBQUssT0FBTyxLQUFLLEVBQUUsTUFBTSxTQUFTLEdBQUcsRUFBRSxHQUFHLEdBQUcsTUFBTSxDQUFDO0FBQUEsVUFDdEQ7QUFBQSxRQUNGLFdBQVcsRUFBRSxVQUFVLFVBQVU7QUFDL0IseUJBQWU7QUFBQSxRQUNqQjtBQUFBLE1BQ0Y7QUFHQSxXQUFLLGNBQWMsRUFBRTtBQUdyQixXQUFLLFdBQVcsSUFBSSxXQUFXLElBQUk7QUFHbkMsV0FBSyw0QkFBNEIsSUFBSSxXQUFXLFdBQVc7QUFHM0QsV0FBSyxXQUFXLEVBQUU7QUFHbEIsVUFBSSxLQUFLLGVBQWUsR0FBRztBQUN6QixhQUFLLGNBQWM7QUFDbkIsYUFBSyxnQkFBZ0Isc0RBQXNEO0FBQUEsTUFDN0UsV0FBVyxLQUFLLGdCQUFnQixHQUFHO0FBQ2pDLGFBQUssZ0JBQWdCLHlEQUF5RDtBQUFBLE1BQ2hGO0FBQUEsSUFDRjtBQUFBLElBRVEsY0FBYyxJQUFrQjtBQUN0QyxZQUFNLGNBQWMsb0JBQUksSUFBc0I7QUFDOUMsaUJBQVcsS0FBSyxLQUFLLFVBQVcsYUFBWSxJQUFJLEVBQUUsSUFBSSxDQUFDO0FBRXZELFlBQU0sVUFBMEIsQ0FBQztBQUNqQyxpQkFBVyxLQUFLLEtBQUssU0FBUztBQUM1QixjQUFNLFNBQVMsS0FBSyxTQUFTLEtBQUssQ0FBQyxNQUFNLEVBQUUsT0FBTyxFQUFFLFFBQVE7QUFDNUQsY0FBTSxXQUFXLFFBQVEsVUFBVTtBQUNuQyxVQUFFLFlBQVksS0FBSyxJQUFJLEdBQUcsRUFBRSxZQUFZLEtBQUssR0FBRztBQUNoRCxVQUFFLGFBQWEsS0FBSyxJQUFJLEdBQUcsRUFBRSxhQUFhLEtBQUssR0FBRztBQUVsRCxZQUFJLENBQUMsVUFBVTtBQUViLGdCQUFNLGFBQWEsRUFBRSxlQUFlLE9BQU87QUFDM0MsZ0JBQU0sZUFBZSxNQUFPLEtBQUssV0FBVyxNQUFPO0FBQ25ELGdCQUFNLGlCQUFpQixLQUFLLGtCQUFrQixJQUFJLE9BQU87QUFDekQsZ0JBQU0sUUFBUSxNQUFNLEtBQUssaUJBQWlCLE9BQU8sYUFBYSxlQUFlO0FBQzdFLFlBQUUsVUFBVSxPQUFPO0FBQ25CLFlBQUUsVUFBVSxLQUFLLElBQUksSUFBSSxJQUFJLEVBQUUsU0FBUyxFQUFFLGFBQWEsT0FBTyxLQUFLLGlCQUFpQixJQUFJO0FBQ3hGLGNBQUksRUFBRSxVQUFVLEdBQUc7QUFDakIsb0JBQVEsS0FBSyxDQUFDO0FBQUEsVUFDaEI7QUFBQSxRQUNGLE9BQU87QUFDTCxZQUFFLFVBQVU7QUFBQSxRQUNkO0FBQUEsTUFDRjtBQUVBLFVBQUksUUFBUSxTQUFTLEdBQUc7QUFDdEIsY0FBTSxhQUFhLElBQUksSUFBSSxRQUFRLElBQUksQ0FBQyxNQUFNLEVBQUUsRUFBRSxDQUFDO0FBQ25ELGFBQUssVUFBVSxLQUFLLFFBQVEsT0FBTyxDQUFDLE1BQU0sQ0FBQyxXQUFXLElBQUksRUFBRSxFQUFFLENBQUM7QUFDL0QsbUJBQVcsS0FBSyxTQUFTO0FBQ3ZCLGdCQUFNLEtBQUssWUFBWSxJQUFJLEVBQUUsR0FBRztBQUNoQyxnQkFBTSxLQUFLLFlBQVksSUFBSSxFQUFFLEdBQUc7QUFDaEMsY0FBSSxNQUFNLElBQUk7QUFDWixrQkFBTSxNQUFNLEdBQUcsSUFBSSxHQUFHLEtBQUs7QUFDM0Isa0JBQU0sTUFBTSxHQUFHLElBQUksR0FBRyxLQUFLO0FBQzNCLGlCQUFLLGVBQWUsSUFBSSxJQUFJLElBQUksVUFBVSxHQUFHO0FBQzdDLGlCQUFLLFdBQVcsSUFBSSxLQUFLLElBQUksbUJBQW1CLFNBQVM7QUFDekQsaUJBQUssT0FBTyxLQUFLLEVBQUUsTUFBTSxRQUFRLEdBQUcsSUFBSSxHQUFHLEdBQUcsQ0FBQztBQUUvQyxpQkFBSyxlQUFlLElBQUksS0FBSyxJQUFJLGFBQWEsSUFBSSxLQUFLLElBQUksYUFBYSxJQUFJLEVBQUUsQ0FBQyxDQUFDO0FBQUEsVUFDbEY7QUFBQSxRQUNGO0FBQ0EsYUFBSyxpQkFBaUI7QUFBQSxNQUN4QjtBQUFBLElBQ0Y7QUFBQSxJQUVBLGVBQWUsR0FBVyxHQUFpQjtBQUN6QyxVQUFJLEtBQUssV0FBVyxVQUFVLEVBQUc7QUFDakMsV0FBSyxXQUFXLEtBQUs7QUFBQSxRQUNuQixJQUFJLEtBQUs7QUFBQSxRQUNUO0FBQUEsUUFDQTtBQUFBLFFBQ0EsSUFBSSxLQUFLLFVBQVUsSUFBSSxFQUFFO0FBQUEsUUFDekIsS0FBSyxVQUFVLE1BQU0sS0FBSztBQUFBLFFBQzFCLFFBQVE7QUFBQSxRQUNSLElBQUk7QUFBQSxRQUNKLE9BQU87QUFBQSxRQUNQLFFBQVE7QUFBQSxRQUNSLE9BQU8sS0FBSyxVQUFVLEdBQUcsS0FBSyxLQUFLLENBQUM7QUFBQSxRQUNwQyxVQUFVO0FBQUEsTUFDWixDQUFDO0FBQ0QsV0FBSyxVQUFVLDBDQUEwQyxVQUFVLEdBQUc7QUFBQSxJQUN4RTtBQUFBLElBRVEsV0FBaUI7QUFDdkIsWUFBTSxJQUFJLEtBQUssVUFBVSxhQUFhLElBQUksYUFBYSxFQUFFO0FBQ3pELFdBQUssS0FBSyxLQUFLO0FBQUEsUUFDYixJQUFJLEtBQUs7QUFBQSxRQUNULEdBQUc7QUFBQSxRQUNIO0FBQUEsUUFDQSxJQUFJO0FBQUEsUUFDSixJQUFJO0FBQUEsUUFDSixRQUFRO0FBQUEsUUFDUixnQkFBZ0I7QUFBQSxRQUNoQixhQUFhO0FBQUEsUUFDYixhQUFhLEtBQUssVUFBVSxHQUFHLEtBQUssS0FBSyxDQUFDO0FBQUEsUUFDMUMsVUFBVTtBQUFBLE1BQ1osQ0FBQztBQUNELFdBQUssVUFBVSxpREFBNEMsVUFBVSxHQUFHO0FBQUEsSUFDMUU7QUFBQSxJQUVRLFdBQVcsSUFBWSxXQUFtQixhQUE0QjtBQUM1RSxZQUFNLGNBQWMsb0JBQUksSUFBc0I7QUFDOUMsVUFBSSxhQUFhO0FBQ2YsbUJBQVcsS0FBSyxLQUFLLFVBQVcsYUFBWSxJQUFJLEVBQUUsSUFBSSxDQUFDO0FBQUEsTUFDekQ7QUFFQSxpQkFBVyxLQUFLLEtBQUssTUFBTTtBQUN6QixVQUFFLFNBQVMsRUFBRSxPQUFPO0FBQ3BCLGNBQU0sUUFBUSxFQUFFO0FBQ2hCLGNBQU0sUUFBUSxFQUFFO0FBR2hCLFVBQUUsS0FBSyxFQUFFLEtBQUssWUFBWTtBQUMxQixVQUFFLEtBQUssRUFBRSxLQUFLO0FBRWQsWUFBSSxhQUFhO0FBRWYsY0FBSSxTQUFTO0FBQ2IscUJBQVcsS0FBSyxLQUFLLFVBQVU7QUFDN0IsZ0JBQUksRUFBRSxVQUFVLE9BQVE7QUFDeEIsa0JBQU0sUUFBUSxFQUFFLFNBQVMsUUFBUSxhQUFhO0FBQzlDLGtCQUFNLEtBQUssS0FBSyxJQUFJLEVBQUUsSUFBSSxFQUFFLENBQUM7QUFDN0Isa0JBQU0sS0FBSyxLQUFLLElBQUksRUFBRSxJQUFJLEtBQUs7QUFDL0IsZ0JBQUksS0FBSyxFQUFFLFFBQVEsUUFBUSxLQUFLLEtBQUs7QUFDbkMsb0JBQU0sV0FBVyxJQUFJLEtBQUssUUFBUSxJQUFJLEVBQUUsZUFBZSxRQUFRO0FBQy9ELG9CQUFNLE1BQU0sRUFBRSxTQUFTLFFBQVEsS0FBSztBQUNwQyxnQkFBRSxNQUFNLE1BQU0sVUFBVTtBQUN4QixnQkFBRSxrQkFBa0IsRUFBRTtBQUN0Qix1QkFBUztBQUNUO0FBQUEsWUFDRjtBQUFBLFVBQ0Y7QUFDQSxjQUFJLENBQUMsUUFBUTtBQUVYLGNBQUUsTUFBTTtBQUNSLGNBQUUsa0JBQWtCO0FBQUEsVUFDdEI7QUFHQSxjQUFJLEVBQUUsb0JBQW9CLE1BQU07QUFDOUIsdUJBQVcsS0FBSyxLQUFLLFNBQVM7QUFDNUIsa0JBQUksRUFBRSxhQUFhLEVBQUUsZ0JBQWlCO0FBQ3RDLG9CQUFNLEtBQUssWUFBWSxJQUFJLEVBQUUsR0FBRztBQUNoQyxvQkFBTSxLQUFLLFlBQVksSUFBSSxFQUFFLEdBQUc7QUFDaEMsa0JBQUksQ0FBQyxNQUFNLENBQUMsR0FBSTtBQUNoQixvQkFBTSxJQUFJLG1CQUFtQixFQUFFLEdBQUcsRUFBRSxHQUFHLEdBQUcsR0FBRyxHQUFHLEdBQUcsR0FBRyxHQUFHLEdBQUcsQ0FBQztBQUM3RCxrQkFBSSxJQUFJLEVBQUUsU0FBUyxHQUFHO0FBQ3BCLHNCQUFNLElBQUksS0FBSyxTQUFTLEtBQUssQ0FBQyxPQUFPLEdBQUcsT0FBTyxFQUFFLFFBQVE7QUFDekQsc0JBQU0sWUFBWSxHQUFHLFNBQVMsUUFBUSxJQUFJO0FBQzFDLGtCQUFFLEtBQUssWUFBWSxLQUFLLElBQUksSUFBSSxLQUFLLElBQUksRUFBRSxFQUFFLElBQUksR0FBRztBQUNwRCxrQkFBRSxJQUFJLFFBQVEsWUFBWTtBQUMxQixrQkFBRSxZQUFZLEtBQUssSUFBSSxHQUFHLEVBQUUsWUFBWSxJQUFJO0FBQzVDLGtCQUFFLFVBQVUsRUFBRSxlQUFlLE9BQU87QUFDcEM7QUFBQSxjQUNGO0FBQUEsWUFDRjtBQUFBLFVBQ0Y7QUFHQSxjQUFJLEVBQUUsSUFBSSxhQUFhLEVBQUUsU0FBUyxLQUFLO0FBQ3JDLGtCQUFNLFVBQVUsS0FBSyxTQUFTO0FBQUEsY0FDNUIsQ0FBQyxNQUFNLEVBQUUsU0FBUyxTQUFTLEVBQUUsVUFBVSxVQUFVLEtBQUssSUFBSSxFQUFFLElBQUksRUFBRSxDQUFDLElBQUksRUFBRSxRQUFRO0FBQUEsWUFDbkY7QUFDQSxnQkFBSSxTQUFTO0FBQ1gsa0JBQUksRUFBRSxJQUFJLGFBQWEsUUFBUSxPQUFPO0FBRXBDLHFCQUFLLGNBQWMsS0FBSyxJQUFJLEdBQUcsS0FBSyxjQUFjLEdBQUc7QUFDckQscUJBQUssWUFBWTtBQUNqQixxQkFBSyxlQUFlLEVBQUUsR0FBRyxhQUFhLFFBQVEsUUFBUSxHQUFHLEdBQUcsVUFBVSxFQUFFO0FBQ3hFLHFCQUFLLFdBQVcsQ0FBQztBQUNqQjtBQUFBLGNBQ0Y7QUFBQSxZQUNGLE9BQU87QUFDTCxnQkFBRSxJQUFJLGFBQWEsRUFBRSxTQUFTO0FBQzlCLGdCQUFFLEtBQUssS0FBSyxJQUFJLEVBQUUsRUFBRSxJQUFJO0FBQUEsWUFDMUI7QUFBQSxVQUNGLFdBQVcsRUFBRSxJQUFJLGFBQWEsRUFBRSxTQUFTLEtBQUs7QUFDNUMsa0JBQU0sVUFBVSxLQUFLLFNBQVM7QUFBQSxjQUM1QixDQUFDLE1BQU0sRUFBRSxTQUFTLFlBQVksRUFBRSxVQUFVLFVBQVUsS0FBSyxJQUFJLEVBQUUsSUFBSSxFQUFFLENBQUMsSUFBSSxFQUFFLFFBQVE7QUFBQSxZQUN0RjtBQUNBLGdCQUFJLFNBQVM7QUFDWCxrQkFBSSxFQUFFLElBQUksYUFBYSxRQUFRLE9BQU87QUFDcEMscUJBQUssY0FBYyxLQUFLLElBQUksR0FBRyxLQUFLLGNBQWMsR0FBRztBQUNyRCxxQkFBSyxZQUFZO0FBQ2pCLHFCQUFLLGVBQWUsRUFBRSxHQUFHLGFBQWEsUUFBUSxRQUFRLEdBQUcsR0FBRyxVQUFVLEVBQUU7QUFDeEUscUJBQUssV0FBVyxDQUFDO0FBQ2pCO0FBQUEsY0FDRjtBQUFBLFlBQ0YsT0FBTztBQUNMLGdCQUFFLElBQUksYUFBYSxFQUFFLFNBQVM7QUFDOUIsZ0JBQUUsS0FBSyxDQUFDLEtBQUssSUFBSSxFQUFFLEVBQUUsSUFBSTtBQUFBLFlBQzNCO0FBQUEsVUFDRjtBQUFBLFFBQ0YsT0FBTztBQUVMLFlBQUUsS0FBSyxLQUFLLElBQUksS0FBSyxPQUFPLElBQUksRUFBRSxFQUFFLElBQUksS0FBSztBQUM3QyxZQUFFLElBQUksS0FBSyxJQUFJLGFBQWEsSUFBSSxLQUFLLElBQUksYUFBYSxJQUFJLEVBQUUsQ0FBQyxDQUFDO0FBQUEsUUFDaEU7QUFFQSxZQUFJLEVBQUUsSUFBSSxVQUFVLElBQUk7QUFDdEIsZUFBSyxXQUFXLENBQUM7QUFBQSxRQUNuQixXQUFXLE9BQU8sTUFBTSxFQUFFLENBQUMsS0FBSyxPQUFPLE1BQU0sRUFBRSxDQUFDLEdBQUc7QUFDakQsWUFBRSxJQUFJO0FBQ04sWUFBRSxJQUFJLFVBQVU7QUFBQSxRQUNsQjtBQUFBLE1BQ0Y7QUFBQSxJQUNGO0FBQUEsSUFFUSxXQUFXLEdBQXVCO0FBQ3hDLFFBQUUsSUFBSSxDQUFDLEtBQUssVUFBVSxJQUFJLEVBQUU7QUFDNUIsUUFBRSxJQUFJLEtBQUssVUFBVSxhQUFhLElBQUksYUFBYSxFQUFFO0FBQ3JELFFBQUUsS0FBSyxLQUFLLFVBQVUsS0FBSyxFQUFFO0FBQzdCLFFBQUUsa0JBQWtCO0FBQUEsSUFDdEI7QUFBQSxJQUVRLDRCQUE0QixJQUFZLFdBQW1CLGFBQTJCO0FBQzVGLFVBQUksY0FBYztBQUNsQixpQkFBVyxLQUFLLEtBQUssWUFBWTtBQUMvQixVQUFFLFdBQVcsS0FBSyxJQUFJLEdBQUcsRUFBRSxXQUFXLEVBQUU7QUFDeEMsWUFBSSxDQUFDLEVBQUUsUUFBUTtBQUNiLFlBQUUsU0FBUyxLQUFLO0FBQ2hCLFlBQUUsS0FBSyxFQUFFLEtBQUssWUFBWTtBQUMxQixZQUFFLEtBQUssRUFBRSxLQUFLO0FBQ2QsWUFBRSxNQUFNLFVBQVUsTUFBTSxFQUFFLEtBQUssTUFBTTtBQUNyQyxjQUFJLEVBQUUsS0FBSyxnQkFBZ0I7QUFDekIsY0FBRSxTQUFTO0FBQ1gsY0FBRSxJQUFJLGlCQUFpQixLQUFLLFVBQVUsS0FBSyxFQUFFO0FBQzdDLGlCQUFLLFVBQVUsMENBQTBDLFVBQVUsQ0FBRztBQUN0RSxpQkFBSyxPQUFPLEtBQUssRUFBRSxNQUFNLGFBQWEsQ0FBQztBQUFBLFVBQ3pDO0FBQUEsUUFDRixPQUFPO0FBQ0wseUJBQWU7QUFDZixZQUFFLFNBQVMsS0FBSyxJQUFJLEtBQUssT0FBTyxFQUFFLElBQUk7QUFBQSxRQUN4QztBQUFBLE1BQ0Y7QUFHQSxZQUFNLGVBQWUsS0FBSyxLQUFLLFFBQVEsS0FBSyxLQUFLLGtCQUFrQixJQUFJLEtBQUssS0FBSyxjQUFjO0FBQy9GLFVBQUksY0FBYyxHQUFHO0FBQ25CLGFBQUssV0FBVyxLQUFLLElBQUksS0FBSyxLQUFLLFdBQVksT0FBTyxjQUFlLEVBQUU7QUFBQSxNQUN6RSxPQUFPO0FBQ0wsYUFBSyxhQUFhLGVBQWUsS0FBSyxZQUFZLEtBQUssSUFBSSxHQUFHLEtBQUssR0FBRztBQUFBLE1BQ3hFO0FBR0EsVUFBSSxLQUFLLFlBQVksTUFBTSxLQUFLLHdCQUF3QixHQUFHO0FBQ3pELGFBQUssT0FBTyxLQUFLLEVBQUUsTUFBTSxhQUFhLENBQUM7QUFDdkMsYUFBSyx1QkFBdUI7QUFBQSxNQUM5QjtBQUVBLFVBQUksS0FBSyxZQUFZLElBQUk7QUFDdkIsYUFBSyxlQUFlLEtBQUssSUFBSSxHQUFHLEtBQUssZUFBZSxLQUFLLElBQUk7QUFBQSxNQUMvRCxPQUFPO0FBQ0wsYUFBSyxlQUFlLEtBQUssSUFBSSxHQUFHLEtBQUssZUFBZSxLQUFLLElBQUk7QUFBQSxNQUMvRDtBQUFBLElBQ0Y7QUFBQSxJQUVRLFdBQVcsSUFBa0I7QUFDbkMsWUFBTSxjQUFjLG9CQUFJLElBQXNCO0FBQzlDLGlCQUFXLEtBQUssS0FBSyxVQUFXLGFBQVksSUFBSSxFQUFFLElBQUksQ0FBQztBQUV2RCxlQUFTLElBQUksS0FBSyxLQUFLLFNBQVMsR0FBRyxLQUFLLEdBQUcsS0FBSztBQUM5QyxjQUFNLElBQUksS0FBSyxLQUFLLENBQUM7QUFDckIsVUFBRSxlQUFlLEtBQUs7QUFDdEIsVUFBRSxXQUFXLEtBQUssSUFBSSxHQUFHLEVBQUUsV0FBVyxFQUFFO0FBRXhDLFlBQUksRUFBRSxjQUFjLEdBQUc7QUFDckIsWUFBRSxlQUFlO0FBQ2pCLFlBQUUsS0FBSyxFQUFFLEtBQUs7QUFDZCxZQUFFLEtBQUssRUFBRSxLQUFLO0FBQ2QsWUFBRSxNQUFNO0FBQ1IsWUFBRSxNQUFNO0FBQ1IsY0FBSSxFQUFFLElBQUksVUFBVSxNQUFNLEVBQUUsSUFBSSxPQUFPLEVBQUUsSUFBSSxVQUFVLElBQUk7QUFDekQsaUJBQUssS0FBSyxPQUFPLEdBQUcsQ0FBQztBQUFBLFVBQ3ZCO0FBQ0E7QUFBQSxRQUNGO0FBR0EsWUFBSSxTQUE4QjtBQUNsQyxZQUFJLFVBQVUsVUFBVTtBQUN4QixZQUFJLFVBQVUsRUFBRTtBQUNoQixZQUFJLFdBQVc7QUFFZixtQkFBVyxLQUFLLEtBQUssU0FBUztBQUM1QixnQkFBTSxLQUFLLFlBQVksSUFBSSxFQUFFLEdBQUc7QUFDaEMsZ0JBQU0sS0FBSyxZQUFZLElBQUksRUFBRSxHQUFHO0FBQ2hDLGNBQUksQ0FBQyxNQUFNLENBQUMsR0FBSTtBQUNoQixnQkFBTSxNQUFNLEdBQUcsSUFBSSxHQUFHLEtBQUs7QUFDM0IsZ0JBQU0sTUFBTSxHQUFHLElBQUksR0FBRyxLQUFLO0FBQzNCLGdCQUFNLElBQUksS0FBSyxNQUFNLEtBQUssRUFBRSxHQUFHLEtBQUssRUFBRSxDQUFDO0FBQ3ZDLGNBQUksSUFBSSxVQUFVO0FBQ2hCLHVCQUFXO0FBQ1gscUJBQVM7QUFDVCxzQkFBVTtBQUNWLHNCQUFVO0FBQUEsVUFDWjtBQUFBLFFBQ0Y7QUFFQSxZQUFJLFFBQVE7QUFDVixZQUFFLGlCQUFpQixPQUFPO0FBQzFCLGdCQUFNLEtBQUssVUFBVSxFQUFFO0FBQ3ZCLGdCQUFNLEtBQUssVUFBVSxFQUFFO0FBQ3ZCLGdCQUFNLE9BQU8sS0FBSyxNQUFNLElBQUksRUFBRTtBQUM5QixjQUFJLE9BQU8sSUFBSTtBQUNiLGtCQUFNLFFBQVE7QUFDZCxjQUFFLE9BQVEsS0FBSyxPQUFRLFFBQVEsRUFBRSxNQUFNLEtBQUssSUFBSSxHQUFHLEtBQUssR0FBRztBQUMzRCxjQUFFLE9BQVEsS0FBSyxPQUFRLFFBQVEsRUFBRSxNQUFNLEtBQUssSUFBSSxHQUFHLEtBQUssR0FBRztBQUMzRCxjQUFFLEtBQUssRUFBRSxLQUFLO0FBQ2QsY0FBRSxLQUFLLEVBQUUsS0FBSztBQUFBLFVBQ2hCLE9BQU87QUFFTCxtQkFBTyxVQUFVLEtBQUs7QUFDdEIsbUJBQU8sYUFBYTtBQUNwQixtQkFBTyxZQUFZO0FBQ25CLGNBQUUsS0FBSyxLQUFLLElBQUksRUFBRSxjQUFjLENBQUMsSUFBSSxLQUFLO0FBQzFDLGNBQUUsS0FBSyxLQUFLLElBQUksRUFBRSxjQUFjLENBQUMsSUFBSSxLQUFLO0FBQUEsVUFDNUM7QUFBQSxRQUNGLE9BQU87QUFFTCxZQUFFLEtBQUssS0FBSztBQUNaLFlBQUUsS0FBSyxLQUFLLElBQUksRUFBRSxXQUFXLElBQUksS0FBSztBQUFBLFFBQ3hDO0FBRUEsWUFBSSxFQUFFLElBQUksVUFBVSxJQUFJO0FBQ3RCLGVBQUssS0FBSyxPQUFPLEdBQUcsQ0FBQztBQUFBLFFBQ3ZCO0FBQUEsTUFDRjtBQUFBLElBQ0Y7QUFBQSxJQUVRLDJCQUEyQixJQUFrQjtBQUNuRCxlQUFTLElBQUksS0FBSyxVQUFVLFNBQVMsR0FBRyxLQUFLLEdBQUcsS0FBSztBQUNuRCxjQUFNLElBQUksS0FBSyxVQUFVLENBQUM7QUFDMUIsVUFBRSxLQUFLLEVBQUUsS0FBSztBQUNkLFVBQUUsS0FBSyxFQUFFLEtBQUs7QUFDZCxVQUFFLE1BQU07QUFDUixVQUFFLE1BQU07QUFDUixVQUFFLFFBQVE7QUFDVixZQUFJLEVBQUUsUUFBUSxFQUFHLE1BQUssVUFBVSxPQUFPLEdBQUcsQ0FBQztBQUFBLE1BQzdDO0FBRUEsZUFBUyxJQUFJLEtBQUssU0FBUyxTQUFTLEdBQUcsS0FBSyxHQUFHLEtBQUs7QUFDbEQsY0FBTSxJQUFJLEtBQUssU0FBUyxDQUFDO0FBQ3pCLFVBQUUsS0FBSyxLQUFLO0FBQ1osVUFBRSxRQUFRO0FBQ1YsWUFBSSxFQUFFLFFBQVEsRUFBRyxNQUFLLFNBQVMsT0FBTyxHQUFHLENBQUM7QUFBQSxNQUM1QztBQUFBLElBQ0Y7QUFBQSxJQUVRLGdCQUFnQixRQUFzQjtBQUM1QyxXQUFLLFNBQVM7QUFDZCxXQUFLLGlCQUFpQjtBQUN0QixXQUFLLE9BQU8sS0FBSyxFQUFFLE1BQU0sV0FBVyxDQUFDO0FBQUEsSUFDdkM7QUFBQSxJQUVBLGdCQUE0QjtBQUMxQixVQUFJLEtBQUssT0FBTyxXQUFXLEVBQUcsUUFBTyxDQUFDO0FBQ3RDLFlBQU0sT0FBTyxLQUFLO0FBQ2xCLFdBQUssU0FBUyxDQUFDO0FBQ2YsYUFBTztBQUFBLElBQ1Q7QUFBQSxJQUVBLGtCQUFrQixTQUEwQjtBQUMxQyxZQUFNLFVBQVUsVUFBVSxRQUFRO0FBQ2xDLFlBQU0sZ0JBQWdCLEtBQUssV0FBVyxLQUFLLENBQUMsTUFBTSxFQUFFLE1BQU07QUFDMUQsVUFBSSxlQUFlO0FBQ2pCLGVBQU8sV0FBVyxPQUFPO0FBQUEsTUFDM0I7QUFDQSxVQUFJLEtBQUssV0FBVyxTQUFTLEdBQUc7QUFDOUIsZUFBTyxHQUFHLE9BQU87QUFBQSxNQUNuQjtBQUNBLFVBQUksS0FBSyxLQUFLLFNBQVMsR0FBRztBQUN4QixlQUFPLCtCQUErQixPQUFPO0FBQUEsTUFDL0M7QUFDQSxZQUFNLFlBQVksS0FBSyxTQUFTLEtBQUssQ0FBQyxNQUFNLEVBQUUsVUFBVSxRQUFRO0FBQ2hFLFVBQUksV0FBVztBQUNiLGVBQU8sVUFDSCxvRkFDQTtBQUFBLE1BQ047QUFDQSxZQUFNLE9BQU8sS0FBSyxTQUFTLEtBQUssQ0FBQyxNQUFNLEVBQUUsVUFBVSxNQUFNO0FBQ3pELFVBQUksTUFBTTtBQUNSLFlBQUksS0FBSyxRQUFRLFdBQVcsR0FBRztBQUM3QixpQkFBTyx5Q0FBb0MsUUFBUSxZQUFZLENBQUM7QUFBQSxRQUNsRTtBQUNBLFlBQUksS0FBSyxrQkFBa0IsR0FBRztBQUM1QixpQkFBTztBQUFBLFFBQ1Q7QUFDQSxlQUFPLHdDQUF3QyxLQUFLLE1BQU0sS0FBSyxlQUFlLEdBQUcsQ0FBQztBQUFBLE1BQ3BGO0FBQ0EsYUFBTztBQUFBLElBQ1Q7QUFBQSxJQUVBLGVBQWUsU0FBK0I7QUFDNUMsYUFBTztBQUFBLFFBQ0wsUUFBUSxLQUFLO0FBQUEsUUFDYixRQUFRLEtBQUs7QUFBQSxRQUNiLE1BQU0sS0FBSztBQUFBLFFBQ1gsYUFBYSxLQUFLO0FBQUEsUUFDbEIsVUFBVSxLQUFLO0FBQUEsUUFDZixjQUFjLEtBQUs7QUFBQSxRQUNuQixRQUFRLEtBQUs7QUFBQSxRQUNiLE9BQU8sS0FBSztBQUFBLFFBQ1osV0FBVyxLQUFLO0FBQUEsUUFDaEIsT0FBTyxLQUFLO0FBQUEsUUFDWixXQUFXLEtBQUs7QUFBQSxRQUNoQix1QkFBdUIsS0FBSztBQUFBLFFBQzVCLHVCQUF1QixLQUFLO0FBQUEsUUFDNUIscUJBQXFCLEtBQUs7QUFBQSxRQUMxQixlQUFlLEtBQUs7QUFBQSxRQUNwQixPQUFPLEtBQUs7QUFBQSxRQUNaLGtCQUFrQixLQUFLLGtCQUFrQjtBQUFBLFFBQ3pDLGlCQUFpQixLQUFLLFNBQVMsS0FBSyxDQUFDLE1BQU0sRUFBRSxVQUFVLFFBQVE7QUFBQSxRQUMvRCxjQUFjLEtBQUssV0FBVyxTQUFTO0FBQUEsUUFDdkMsUUFBUSxLQUFLLEtBQUssU0FBUztBQUFBLFFBQzNCLFdBQVcsS0FBSyxhQUFhLElBQUksS0FBSyxZQUFZO0FBQUEsUUFDbEQsV0FBVyxLQUFLO0FBQUEsUUFDaEIsVUFBVSxLQUFLLGtCQUFrQixPQUFPO0FBQUEsUUFDeEMsZ0JBQWdCLEtBQUs7QUFBQSxNQUN2QjtBQUFBLElBQ0Y7QUFBQSxFQUNGO0FBRUEsV0FBUyxtQkFBbUIsSUFBWSxJQUFZLElBQVksSUFBWSxJQUFZLElBQW9CO0FBQzFHLFVBQU0sS0FBSyxLQUFLO0FBQ2hCLFVBQU0sS0FBSyxLQUFLO0FBQ2hCLFVBQU0sUUFBUSxLQUFLLEtBQUssS0FBSztBQUM3QixRQUFJLFFBQVEsS0FBTSxRQUFPLEtBQUssTUFBTSxLQUFLLElBQUksS0FBSyxFQUFFO0FBQ3BELFVBQU0sSUFBSSxLQUFLLElBQUksR0FBRyxLQUFLLElBQUksS0FBSyxLQUFLLE1BQU0sTUFBTSxLQUFLLE1BQU0sTUFBTSxLQUFLLENBQUM7QUFDNUUsV0FBTyxLQUFLLE1BQU0sTUFBTSxLQUFLLElBQUksS0FBSyxNQUFNLEtBQUssSUFBSSxHQUFHO0FBQUEsRUFDMUQ7OztBRjVtQ08sTUFBTSxnQkFBTixjQUE0QixjQUFBQyxRQUFPLE1BQU07QUFBQSxJQUNyQyxNQUFNLElBQUksbUJBQW1CO0FBQUEsSUFDOUI7QUFBQSxJQUNBO0FBQUEsSUFFQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBRUEsYUFBYSxvQkFBSSxJQUFzQztBQUFBLElBQ3ZELGtCQUFrQixvQkFBSSxJQUFzQztBQUFBLElBQzVELGNBQWMsb0JBQUksSUFBc0M7QUFBQSxJQUN4RCxhQUFhLG9CQUFJLElBQXNDO0FBQUEsSUFDdkQsZUFBZSxvQkFBSSxJQUFxQztBQUFBLElBQ3hELGNBQXlDLENBQUM7QUFBQSxJQUUxQyxzQkFBcUM7QUFBQSxJQUNyQyxlQUFlLEVBQUUsR0FBRyxVQUFVLEtBQUssR0FBRyxVQUFVLElBQUk7QUFBQSxJQUNwRCxjQUFjO0FBQUEsSUFDZCxVQUFVO0FBQUEsSUFDVixlQUFlO0FBQUEsSUFDZixjQUFjO0FBQUEsSUFFZDtBQUFBLElBRVIsY0FBYztBQUNaLFlBQU0sRUFBRSxLQUFLLGdCQUFnQixDQUFDO0FBQUEsSUFDaEM7QUFBQSxJQUVBLFVBQVUsT0FBc0IsYUFBb0Q7QUFDbEYsV0FBSyxRQUFRO0FBQ2IsV0FBSyxjQUFjO0FBQUEsSUFDckI7QUFBQSxJQUVBLFVBQWdCO0FBQ2QsV0FBSyxLQUFLLE1BQU0sZUFBZSxvQ0FBb0M7QUFDbkUsV0FBSyxLQUFLLE1BQU0sT0FBTyx3QkFBd0I7QUFDL0MsV0FBSyxLQUFLLE1BQU0sWUFBWSw2QkFBNkI7QUFDekQsV0FBSyxLQUFLLE1BQU0sT0FBTyx3QkFBd0I7QUFDL0MsV0FBSyxLQUFLLE1BQU0sY0FBYywrQkFBK0I7QUFBQSxJQUMvRDtBQUFBLElBRUEsU0FBZTtBQUNiLFdBQUssVUFBVSxPQUFPLGFBQWEsbUJBQW1CLEVBQUUsV0FBVztBQUduRSxXQUFLLFdBQVcsTUFBTTtBQUN0QixXQUFLLGdCQUFnQixNQUFNO0FBQzNCLFdBQUssWUFBWSxNQUFNO0FBQ3ZCLFdBQUssV0FBVyxNQUFNO0FBQ3RCLFdBQUssYUFBYSxNQUFNO0FBQ3hCLFdBQUssY0FBYyxDQUFDO0FBQ3BCLFdBQUssc0JBQXNCO0FBQzNCLFdBQUssY0FBYztBQUduQixXQUFLLFNBQVMsS0FBSyxJQUFJLFdBQVcsVUFBVSxLQUFLLFVBQVUsS0FBSyxVQUFVLEtBQUssVUFBVSxLQUFLLGFBQWE7QUFDM0csV0FBSyxPQUFPLFNBQVMsQ0FBQztBQUN0QixXQUFLLE9BQU8sUUFBUSxRQUFRO0FBRzVCLFdBQUssWUFBWSxLQUFLLElBQUksU0FBUyxFQUFFLFNBQVMsQ0FBQztBQUMvQyxXQUFLLFVBQVUsS0FBSyxJQUFJLFNBQVMsRUFBRSxTQUFTLEVBQUU7QUFDOUMsV0FBSyxRQUFRLEtBQUssSUFBSSxTQUFTLEVBQUUsU0FBUyxFQUFFO0FBRzVDLGVBQVMsSUFBSSxHQUFHLElBQUksSUFBSSxLQUFLO0FBQzNCLGNBQU0sTUFBTSxLQUFLLElBQ2QsS0FBSyxHQUFHLEdBQUcsSUFBSTtBQUFBLFVBQ2QsWUFBWTtBQUFBLFVBQ1osVUFBVTtBQUFBLFVBQ1YsT0FBTztBQUFBLFVBQ1AsUUFBUTtBQUFBLFVBQ1IsaUJBQWlCO0FBQUEsUUFDbkIsQ0FBQyxFQUNBLFVBQVUsR0FBRyxFQUNiLFNBQVMsRUFBRSxFQUNYLFdBQVcsS0FBSztBQUNuQixhQUFLLFlBQVksS0FBSyxHQUFHO0FBQUEsTUFDM0I7QUFHQSxrQkFBWSxFQUFFLEtBQUssQ0FBQyxRQUFRO0FBQzFCLGFBQUssSUFBSSxXQUFXLElBQUksV0FBVyxJQUFJLFNBQVM7QUFDaEQsYUFBSyxRQUFRO0FBQUEsTUFDZixDQUFDO0FBR0QsV0FBSyxNQUFNLE9BQU8sbUJBQW1CO0FBR3JDLFdBQUssTUFBTSxHQUFHLGVBQWUsQ0FBQyxZQUFrQztBQUM5RCxZQUFJLFFBQVEsU0FBVSxNQUFLLFVBQVU7QUFDckMsYUFBSyxPQUFPLGtCQUFrQjtBQUM5QixhQUFLLG1CQUFtQixPQUFPO0FBQy9CLGFBQUssY0FBYztBQUVuQixZQUFJLEtBQUssSUFBSSxXQUFXLGFBQWEsS0FBSyxJQUFJLE9BQVE7QUFFdEQsY0FBTSxNQUFNLEtBQUssWUFBWTtBQUc3QixZQUFJLFFBQVEsZ0JBQWdCLEtBQUssS0FBSyxJQUFJLFNBQVMsV0FBVztBQUM1RCxlQUFLLElBQUksa0JBQWtCLElBQUksR0FBRyxJQUFJLENBQUM7QUFDdkMsZUFBSyxRQUFRO0FBQ2I7QUFBQSxRQUNGO0FBR0EsWUFBSSxLQUFLLElBQUksb0JBQW9CLElBQUksR0FBRyxJQUFJLEdBQUcsS0FBSyxHQUFHO0FBQ3JELGVBQUssUUFBUTtBQUNiO0FBQUEsUUFDRjtBQUdBLGNBQU0sV0FBVyxLQUFLLElBQUksZUFBZSxJQUFJLEdBQUcsSUFBSSxHQUFHLEVBQUU7QUFDekQsWUFBSSxVQUFVO0FBQ1osZUFBSyxzQkFBc0IsU0FBUztBQUNwQztBQUFBLFFBQ0Y7QUFHQSxjQUFNLFNBQVMsS0FBSyxJQUFJLGlCQUFpQixJQUFJLEdBQUcsSUFBSSxDQUFDO0FBQ3JELFlBQUksUUFBUTtBQUNWLGVBQUssc0JBQXNCLE9BQU87QUFDbEMsZUFBSyxRQUFRO0FBQUEsUUFDZjtBQUFBLE1BQ0YsQ0FBQztBQUVELFdBQUssTUFBTSxHQUFHLGVBQWUsQ0FBQyxZQUFrQztBQUM5RCxhQUFLLG1CQUFtQixPQUFPO0FBQUEsTUFDakMsQ0FBQztBQUVELFdBQUssTUFBTSxHQUFHLGFBQWEsQ0FBQyxZQUFrQztBQUM1RCxhQUFLLG1CQUFtQixPQUFPO0FBQy9CLGFBQUssY0FBYztBQUVuQixZQUFJLEtBQUssSUFBSSxXQUFXLGFBQWEsS0FBSyxJQUFJLFFBQVE7QUFDcEQsZUFBSyxzQkFBc0I7QUFDM0I7QUFBQSxRQUNGO0FBRUEsWUFBSSxLQUFLLHdCQUF3QixNQUFNO0FBQ3JDLGdCQUFNLFVBQVUsS0FBSztBQUNyQixlQUFLLHNCQUFzQjtBQUMzQixnQkFBTSxNQUFNLEtBQUssWUFBWTtBQUM3QixnQkFBTSxTQUFTLEtBQUssSUFBSSxVQUFVLEtBQUssQ0FBQyxNQUFNLEVBQUUsT0FBTyxPQUFPO0FBQzlELGNBQUksQ0FBQyxPQUFRO0FBR2IsY0FBSSxLQUFLLE1BQU0sSUFBSSxJQUFJLE9BQU8sR0FBRyxJQUFJLElBQUksT0FBTyxDQUFDLEtBQUssSUFBSTtBQUN4RCxnQkFBSSxVQUFVLEtBQUssSUFBSSxlQUFlLElBQUksR0FBRyxJQUFJLEdBQUcsRUFBRTtBQUN0RCxnQkFBSSxDQUFDLFNBQVM7QUFDWix3QkFBVSxLQUFLLElBQUksaUJBQWlCLElBQUksR0FBRyxJQUFJLENBQUM7QUFBQSxZQUNsRDtBQUNBLGdCQUFJLFdBQVcsUUFBUSxPQUFPLFNBQVM7QUFDckMsbUJBQUssSUFBSSxlQUFlLFNBQVMsUUFBUSxFQUFFO0FBQzNDLG1CQUFLLFFBQVE7QUFBQSxZQUNmO0FBQUEsVUFDRjtBQUFBLFFBQ0Y7QUFBQSxNQUNGLENBQUM7QUFHRCxXQUFLLE1BQU0sVUFBVSxHQUFHLFdBQVcsQ0FBQyxPQUFzQjtBQUN4RCxZQUFJLEdBQUcsUUFBUSxJQUFLLE1BQUssUUFBUSxPQUFPO0FBQUEsaUJBQy9CLEdBQUcsUUFBUSxPQUFPLEdBQUcsUUFBUSxPQUFPLEdBQUcsUUFBUSxPQUFPLEdBQUcsUUFBUSxLQUFLO0FBQzdFLGNBQUksS0FBSyxJQUFJLFdBQVcsYUFBYSxDQUFDLEtBQUssSUFBSSxRQUFRO0FBQ3JELGlCQUFLLFFBQVEsS0FBSyxJQUFJLFNBQVMsYUFBYSxHQUFHLFFBQVEsTUFBTSxVQUFVLFNBQVM7QUFBQSxVQUNsRjtBQUFBLFFBQ0YsV0FBVyxHQUFHLFFBQVEsT0FBTyxHQUFHLFFBQVEsS0FBSztBQUMzQyxlQUFLLFdBQVc7QUFBQSxRQUNsQixXQUFXLEdBQUcsUUFBUSxPQUFPLEdBQUcsUUFBUSxPQUFPLEdBQUcsUUFBUSxVQUFVO0FBQ2xFLGNBQUksS0FBSyxJQUFJLFdBQVcsV0FBVztBQUNqQyxpQkFBSyxVQUFVLENBQUMsS0FBSyxJQUFJLE1BQU07QUFBQSxVQUNqQztBQUFBLFFBQ0YsWUFBWSxHQUFHLFFBQVEsT0FBTyxHQUFHLFFBQVEsUUFBUSxLQUFLLElBQUksV0FBVyxZQUFZO0FBQy9FLGVBQUssYUFBYTtBQUFBLFFBQ3BCO0FBQUEsTUFDRixDQUFDO0FBR0QsV0FBSyxnQkFBZ0IsTUFBTSxLQUFLLGtCQUFrQjtBQUNsRCxXQUFLLE1BQU0sR0FBRyxVQUFVLEtBQUssYUFBYTtBQUMxQyxXQUFLLGtCQUFrQjtBQUV2QixXQUFLLE9BQU8sS0FBSyxZQUFZLE1BQU07QUFDakMsWUFBSSxLQUFLLGVBQWU7QUFDdEIsZUFBSyxNQUFNLElBQUksVUFBVSxLQUFLLGFBQWE7QUFBQSxRQUM3QztBQUFBLE1BQ0YsQ0FBQztBQUVELFdBQUssUUFBUTtBQUFBLElBQ2Y7QUFBQSxJQUVRLG9CQUEwQjtBQUNoQyxZQUFNLE1BQU0sS0FBSyxRQUFRO0FBQ3pCLFVBQUksQ0FBQyxJQUFLO0FBQ1YsWUFBTSxLQUFLLEtBQUssSUFBSSxHQUFHLEtBQUssTUFBTSxLQUFLO0FBQ3ZDLFlBQU0sS0FBSyxLQUFLLElBQUksR0FBRyxLQUFLLE1BQU0sTUFBTTtBQUN4QyxZQUFNLE9BQU8sS0FBSyxJQUFJLEtBQUssU0FBUyxLQUFLLE9BQU87QUFDaEQsVUFBSSxRQUFRLElBQUk7QUFDaEIsVUFBSSxTQUFTLFVBQVUsS0FBSyxVQUFVLEdBQUc7QUFBQSxJQUMzQztBQUFBLElBRVEsbUJBQW1CLFNBQXFDO0FBQzlELFlBQU0sTUFBTSxLQUFLLFFBQVE7QUFDekIsVUFBSSxDQUFDLElBQUs7QUFDVixZQUFNLEtBQUssSUFBSSxjQUFjLFFBQVEsR0FBRyxRQUFRLENBQUM7QUFDakQsV0FBSyxhQUFhLElBQUksR0FBRztBQUN6QixXQUFLLGFBQWEsSUFBSSxHQUFHO0FBQ3pCLFdBQUssSUFBSSxZQUFZLElBQUksR0FBRztBQUM1QixXQUFLLElBQUksWUFBWSxJQUFJLEdBQUc7QUFBQSxJQUM5QjtBQUFBLElBRVEsY0FBd0M7QUFDOUMsWUFBTSxNQUFNLEtBQUssSUFBSSxvQkFBb0I7QUFDekMsYUFBTztBQUFBLFFBQ0wsR0FBRyxLQUFLLGFBQWEsSUFBSSxJQUFJO0FBQUEsUUFDN0IsR0FBRyxLQUFLLGFBQWEsSUFBSSxJQUFJO0FBQUEsTUFDL0I7QUFBQSxJQUNGO0FBQUEsSUFFQSxlQUFxQjtBQUNuQixXQUFLLE9BQU8sa0JBQWtCO0FBQzlCLFdBQUssc0JBQXNCO0FBQzNCLFdBQUssSUFBSSxZQUFZO0FBQ3JCLFdBQUssUUFBUTtBQUFBLElBQ2Y7QUFBQSxJQUVBLFFBQVEsTUFBc0I7QUFDNUIsV0FBSyxJQUFJLE9BQU87QUFDaEIsV0FBSyxzQkFBc0I7QUFDM0IsV0FBSyxRQUFRO0FBQUEsSUFDZjtBQUFBLElBRUEsVUFBVSxRQUF1QjtBQUMvQixXQUFLLElBQUksU0FBUztBQUNsQixXQUFLLFFBQVE7QUFBQSxJQUNmO0FBQUEsSUFFQSxhQUFzQjtBQUNwQixZQUFNLFFBQVEsS0FBSyxPQUFPLFdBQVcsS0FBSztBQUMxQyxXQUFLLFFBQVE7QUFDYixhQUFPO0FBQUEsSUFDVDtBQUFBLElBRUEsa0JBQWtCLFNBQXVCO0FBQ3ZDLFlBQU0sV0FBVyxJQUFJO0FBQ3JCLFVBQUksWUFBWSxLQUFLLElBQUksR0FBRyxPQUFPO0FBQ25DLGFBQU8sWUFBWSxHQUFHO0FBQ3BCLGNBQU0sS0FBSyxLQUFLLElBQUksVUFBVSxTQUFTO0FBQ3ZDLGFBQUssSUFBSSxLQUFLLEVBQUU7QUFDaEIsYUFBSyxpQkFBaUI7QUFDdEIscUJBQWE7QUFBQSxNQUNmO0FBQ0EsV0FBSyxZQUFZO0FBQ2pCLFdBQUssUUFBUTtBQUFBLElBQ2Y7QUFBQSxJQUVBLE9BQU8sT0FBZSxPQUFxQjtBQUN6QyxZQUFNLEtBQUssS0FBSyxJQUFJLE1BQU0sUUFBUSxHQUFJO0FBQ3RDLFdBQUssSUFBSSxLQUFLLEVBQUU7QUFDaEIsV0FBSyxpQkFBaUI7QUFFdEIsVUFBSSxLQUFLLGNBQWMsR0FBRztBQUN4QixhQUFLLGNBQWMsS0FBSyxJQUFJLEdBQUcsS0FBSyxjQUFjLEtBQUssR0FBRztBQUMxRCxjQUFNLE1BQU0sS0FBSyxRQUFRO0FBQ3pCLGNBQU0sV0FBVyxLQUFLLGNBQWM7QUFDcEMsWUFBSTtBQUFBLFVBQ0YsVUFBVSxPQUFPLEtBQUssT0FBTyxJQUFJLE9BQU87QUFBQSxVQUN4QyxVQUFVLE9BQU8sS0FBSyxPQUFPLElBQUksT0FBTztBQUFBLFFBQzFDO0FBQUEsTUFDRixPQUFPO0FBQ0wsYUFBSyxRQUFRLE1BQU0sU0FBUyxVQUFVLEtBQUssVUFBVSxHQUFHO0FBQUEsTUFDMUQ7QUFFQSxXQUFLLFlBQVk7QUFFakIsV0FBSyxnQkFBZ0I7QUFDckIsVUFBSSxLQUFLLGdCQUFnQixNQUFNO0FBQzdCLGFBQUssZUFBZTtBQUNwQixhQUFLLFFBQVE7QUFBQSxNQUNmO0FBQUEsSUFDRjtBQUFBLElBRVEsbUJBQXlCO0FBQy9CLFlBQU0sU0FBUyxLQUFLLElBQUksY0FBYztBQUN0QyxVQUFJLE9BQU8sV0FBVyxFQUFHO0FBRXpCLFVBQUksYUFBYTtBQUNqQixpQkFBVyxNQUFNLFFBQVE7QUFDdkIsZ0JBQVEsR0FBRyxNQUFNO0FBQUEsVUFDZixLQUFLO0FBQ0gsaUJBQUssT0FBTyxRQUFRLFlBQVksSUFBSTtBQUNwQztBQUFBLFVBQ0YsS0FBSztBQUNILGlCQUFLLE9BQU8sUUFBUSxTQUFTLElBQUk7QUFDakM7QUFBQSxVQUNGLEtBQUs7QUFDSCxpQkFBSyxPQUFPLFFBQVEsU0FBUyxJQUFJO0FBQ2pDO0FBQUEsVUFDRixLQUFLO0FBQ0gsaUJBQUssT0FBTyxRQUFRLFFBQVEsR0FBRztBQUMvQixpQkFBSyxjQUFjLEtBQUssSUFBSSxLQUFLLGFBQWEsR0FBRztBQUNqRDtBQUFBLFVBQ0YsS0FBSztBQUNILGlCQUFLLE9BQU8sUUFBUSxXQUFXLElBQUk7QUFDbkMseUJBQWE7QUFDYjtBQUFBLFVBQ0YsS0FBSztBQUNILGlCQUFLLE9BQU8sUUFBUSxTQUFTLElBQUk7QUFDakM7QUFBQSxVQUNGLEtBQUs7QUFDSCxpQkFBSyxPQUFPLFFBQVEsUUFBUSxJQUFJO0FBQ2hDO0FBQUEsVUFDRixLQUFLO0FBQ0gsaUJBQUssT0FBTyxRQUFRLGNBQWMsSUFBSTtBQUN0QyxpQkFBSyxjQUFjLEtBQUssSUFBSSxLQUFLLGFBQWEsSUFBSTtBQUNsRDtBQUFBLFVBQ0YsS0FBSztBQUNILGlCQUFLLE9BQU8sUUFBUSxjQUFjLElBQUk7QUFDdEM7QUFBQSxVQUNGLEtBQUs7QUFDSCxpQkFBSyxPQUFPLFFBQVEsU0FBUyxHQUFHO0FBQ2hDLHlCQUFhO0FBQ2I7QUFBQSxVQUNGLEtBQUs7QUFDSCxpQkFBSyxPQUFPLFFBQVEsUUFBUSxJQUFJO0FBQ2hDLGlCQUFLLGNBQWM7QUFDbkIseUJBQWE7QUFDYixpQkFBSyxRQUFRO0FBQ2I7QUFBQSxRQUNKO0FBQUEsTUFDRjtBQUVBLFVBQUksWUFBWTtBQUNkLG9CQUFZO0FBQUEsVUFDVixXQUFXLEtBQUssSUFBSTtBQUFBLFVBQ3BCLFdBQVcsS0FBSyxJQUFJO0FBQUEsVUFDcEIsYUFBYSxLQUFLLElBQUk7QUFBQSxRQUN4QixDQUFDLEVBQUUsTUFBTSxNQUFNO0FBQUEsUUFBQyxDQUFDO0FBQUEsTUFDbkI7QUFBQSxJQUNGO0FBQUEsSUFFUSxVQUFnQjtBQUN0QixXQUFLLGNBQWMsS0FBSyxJQUFJLGVBQWUsS0FBSyxPQUFPLENBQUM7QUFBQSxJQUMxRDtBQUFBLElBRVEsY0FBb0I7QUFFMUIsV0FBSyxPQUFPLGdCQUFnQixDQUFDLEtBQUssSUFBSTtBQUV0QyxXQUFLLHNCQUFzQjtBQUMzQixXQUFLLFlBQVk7QUFDakIsV0FBSyxlQUFlO0FBQ3BCLFdBQUssd0JBQXdCO0FBQzdCLFdBQUssYUFBYTtBQUFBLElBQ3BCO0FBQUEsSUFFUSx3QkFBOEI7QUFDcEMsWUFBTSxJQUFJLEtBQUs7QUFDZixRQUFFLE1BQU07QUFFUixZQUFNLGNBQWMsS0FBSyxJQUFJLGlCQUFpQjtBQUM5QyxZQUFNLE9BQU8sYUFBYTtBQUMxQixZQUFNLE9BQU8sYUFBYTtBQUcxQixRQUFFLFVBQVUsU0FBVSxJQUFJO0FBQzFCLFFBQUUsU0FBUyxNQUFNLE1BQU0sVUFBVSxLQUFLLE9BQU8sR0FBRztBQUNoRCxRQUFFLFNBQVMsTUFBTSxNQUFNLFVBQVUsS0FBSyxVQUFVLE9BQU8sR0FBRztBQUcxRCxRQUFFLFVBQVUsR0FBRyxVQUFVLEdBQUc7QUFDNUIsZUFBUyxJQUFJLEdBQUcsSUFBSSxHQUFHLEtBQUs7QUFDMUIsY0FBTSxJQUFJLE9BQU8sS0FBTSxJQUFJLEtBQU0sT0FBTyxPQUFPO0FBQy9DLGNBQU0sVUFBVyxLQUFLLElBQUksZ0JBQWdCLE1BQU8sSUFBSSxJQUFLLFFBQVEsSUFBSSxRQUFRLFVBQVUsT0FBUTtBQUNoRyxVQUFFLFVBQVU7QUFDWixVQUFFLE9BQU8sUUFBUSxDQUFDO0FBQ2xCLFVBQUUsT0FBTyxTQUFTLEtBQUssQ0FBQztBQUN4QixVQUFFLFdBQVc7QUFBQSxNQUNmO0FBR0EsWUFBTSxlQUFlLEtBQUssSUFBSSxJQUFJLEtBQUssSUFBSSxXQUFXLE1BQU0sRUFBRTtBQUM5RCxZQUFNLGNBQWMsTUFBTSxNQUFNLEtBQUssSUFBSSxLQUFLLElBQUksT0FBTyxFQUFFO0FBRTNELFFBQUUsVUFBVSxTQUFVLE9BQU8sZUFBZSxJQUFJO0FBQ2hELFFBQUUsVUFBVTtBQUNaLFFBQUUsT0FBTyxpQkFBaUIsSUFBSSxJQUFJO0FBQ2xDLFFBQUUsT0FBTyxVQUFVLElBQUksSUFBSTtBQUMzQixRQUFFLE9BQU8sVUFBVSxJQUFJLE9BQU8sRUFBRTtBQUNoQyxRQUFFLFVBQVU7QUFDWixRQUFFLFNBQVM7QUFFWCxRQUFFLFVBQVU7QUFDWixRQUFFLE9BQU8saUJBQWlCLElBQUksSUFBSTtBQUNsQyxRQUFFLE9BQU8sVUFBVSxJQUFJLElBQUk7QUFDM0IsUUFBRSxPQUFPLFVBQVUsSUFBSSxPQUFPLEVBQUU7QUFDaEMsUUFBRSxVQUFVO0FBQ1osUUFBRSxTQUFTO0FBR1gsUUFBRSxVQUFVLEtBQUssZUFBZSxPQUFPLFdBQVcsVUFBVSxPQUFPLGVBQWUsSUFBSTtBQUN0RixRQUFFLFVBQVU7QUFDWixRQUFFLE9BQU8saUJBQWlCLElBQUksSUFBSTtBQUNsQyxRQUFFLE9BQU8sVUFBVSxJQUFJLE9BQU8sRUFBRTtBQUNoQyxRQUFFLE9BQU8saUJBQWlCLElBQUksSUFBSTtBQUNsQyxRQUFFLE9BQU8sVUFBVSxJQUFJLE9BQU8sRUFBRTtBQUNoQyxRQUFFLFdBQVc7QUFHYixZQUFNLFdBQVcsQ0FBQyxTQUEyQjtBQUMzQyxjQUFNLElBQUksU0FBUyxRQUFRLE9BQU87QUFDbEMsY0FBTSxNQUFNLFNBQVMsUUFBUSxLQUFLO0FBQ2xDLGNBQU0sZUFBZSxLQUFLLElBQUksU0FDM0IsT0FBTyxDQUFDLE1BQU0sRUFBRSxTQUFTLElBQUksRUFDN0IsS0FBSyxDQUFDLEdBQUcsTUFBTSxFQUFFLElBQUksRUFBRSxDQUFDO0FBRzNCLGNBQU0sV0FBb0MsQ0FBQztBQUMzQyxZQUFJLFNBQVM7QUFDYixtQkFBVyxLQUFLLGNBQWM7QUFDNUIsZ0JBQU0sT0FBTyxFQUFFLElBQUksRUFBRSxRQUFRO0FBQzdCLGdCQUFNLFFBQVEsRUFBRSxJQUFJLEVBQUUsUUFBUTtBQUM5QixjQUFJLE9BQU8sT0FBUSxVQUFTLEtBQUssQ0FBQyxRQUFRLElBQUksQ0FBQztBQUMvQyxtQkFBUyxLQUFLLElBQUksUUFBUSxLQUFLO0FBQUEsUUFDakM7QUFDQSxpQkFBUyxLQUFLLENBQUMsUUFBUSxVQUFVLEVBQUUsQ0FBQztBQUdwQyxtQkFBVyxDQUFDLElBQUksRUFBRSxLQUFLLFVBQVU7QUFDL0IsWUFBRSxVQUFVLFNBQVUsSUFBSTtBQUMxQixZQUFFLFNBQVMsSUFBSSxTQUFTLFFBQVEsSUFBSSxLQUFLLEdBQUcsS0FBSyxJQUFJLEVBQUU7QUFDdkQsWUFBRSxVQUFVLFVBQVUsSUFBSTtBQUMxQixZQUFFLFNBQVMsSUFBSSxTQUFTLFFBQVEsSUFBSSxLQUFLLEdBQUcsS0FBSyxJQUFJLEVBQUU7QUFDdkQsWUFBRSxVQUFVLEdBQUcsVUFBVSxJQUFJO0FBQzdCLFlBQUUsVUFBVTtBQUNaLFlBQUUsT0FBTyxJQUFJLENBQUM7QUFDZCxZQUFFLE9BQU8sSUFBSSxDQUFDO0FBQ2QsWUFBRSxXQUFXO0FBQUEsUUFDZjtBQUdBLG1CQUFXLEtBQUssY0FBYztBQUM1QixnQkFBTSxPQUFPLEVBQUUsSUFBSSxFQUFFLFFBQVE7QUFDN0IsZ0JBQU0sUUFBUSxFQUFFLElBQUksRUFBRSxRQUFRO0FBQzlCLGdCQUFNLFVBQVUsSUFBSSxNQUFNLEVBQUU7QUFHNUIsWUFBRSxVQUFVLEVBQUUsVUFBVSxXQUFXLFVBQVcsU0FBVSxJQUFJO0FBQzVELFlBQUUsVUFBVTtBQUNaLFlBQUUsT0FBTyxNQUFNLENBQUM7QUFDaEIsWUFBRSxPQUFPLE9BQU8sSUFBSSxPQUFPO0FBQzNCLFlBQUUsT0FBTyxRQUFRLElBQUksT0FBTztBQUM1QixZQUFFLE9BQU8sT0FBTyxDQUFDO0FBQ2pCLFlBQUUsVUFBVTtBQUNaLFlBQUUsU0FBUztBQUdYLGNBQUksRUFBRSxnQkFBZ0IsR0FBRztBQUN2QixrQkFBTSxTQUFTLEtBQUssRUFBRTtBQUN0QixjQUFFLFVBQVUsRUFBRSxVQUFVLFdBQVcsVUFBVyxVQUFVLEVBQUUsVUFBVSxXQUFXLE9BQU8sSUFBSTtBQUMxRixjQUFFLFNBQVMsT0FBTyxHQUFHLFNBQVMsUUFBUSxJQUFJLFNBQVMsR0FBRyxFQUFFLFFBQVEsR0FBRyxNQUFNO0FBR3pFLGtCQUFNLFlBQVksS0FBSyxJQUFJLEdBQUcsS0FBSyxNQUFPLEVBQUUsUUFBUSxLQUFNLEVBQUUsYUFBYSxDQUFDO0FBQzFFLHFCQUFTLElBQUksR0FBRyxJQUFJLFdBQVcsS0FBSztBQUNsQyxvQkFBTSxLQUFLLE9BQU8sS0FBTSxJQUFJLEtBQUssSUFBSSxHQUFHLFlBQVksQ0FBQyxLQUFNLEVBQUUsUUFBUTtBQUNyRSxvQkFBTSxLQUFLLElBQUksT0FBTyxLQUFNLElBQUksSUFBSztBQUNyQyxnQkFBRSxVQUFVLEVBQUUsVUFBVSxXQUFXLFVBQVcsVUFBVSxJQUFJO0FBQzVELGdCQUFFLFdBQVcsSUFBSSxJQUFJLEdBQUc7QUFBQSxZQUMxQjtBQUFBLFVBQ0Y7QUFHQSxnQkFBTSxXQUNKLEVBQUUsVUFBVSxXQUFXLFVBQVcsRUFBRSxVQUFVLFdBQVcsV0FBVztBQUN0RSxZQUFFLFVBQVUsS0FBSyxVQUFVLE9BQU8sT0FBTyxLQUFLLElBQUksS0FBSyxJQUFJLE9BQU8sQ0FBQyxDQUFDO0FBQ3BFLFlBQUUsVUFBVTtBQUNaLFlBQUUsT0FBTyxPQUFPLElBQUksQ0FBQztBQUNyQixZQUFFLE9BQU8sTUFBTSxDQUFDO0FBQ2hCLFlBQUUsT0FBTyxPQUFPLElBQUksT0FBTztBQUMzQixZQUFFLE9BQU8sUUFBUSxJQUFJLE9BQU87QUFDNUIsWUFBRSxPQUFPLE9BQU8sQ0FBQztBQUNqQixZQUFFLE9BQU8sUUFBUSxJQUFJLENBQUM7QUFDdEIsWUFBRSxXQUFXO0FBR2IsY0FBSSxFQUFFLFVBQVUsUUFBUTtBQUN0QixjQUFFLFVBQVUsS0FBSyxVQUFVLE9BQU8sTUFBTSxLQUFLLElBQUksS0FBSyxJQUFJLE9BQU8sQ0FBQyxDQUFDO0FBQ25FLGNBQUUsa0JBQWtCLE9BQU8sSUFBSSxTQUFTLFFBQVEsVUFBVSxJQUFJLElBQUksSUFBSSxFQUFFLFFBQVEsSUFBSSxFQUFFLFFBQVEsSUFBSSxFQUFFO0FBQUEsVUFDdEc7QUFHQSxnQkFBTSxPQUFPLEtBQUssSUFBSSxLQUFLLEVBQUUsUUFBUSxJQUFJO0FBQ3pDLGdCQUFNLE9BQU8sRUFBRSxJQUFJLE9BQU87QUFDMUIsZ0JBQU0sT0FBTyxTQUFTLFFBQVEsVUFBVSxJQUFJLFVBQVU7QUFDdEQsZ0JBQU0sTUFBTSxFQUFFLFVBQVUsU0FBUyxFQUFFLGVBQWUsRUFBRTtBQUNwRCxnQkFBTSxXQUNKLEVBQUUsVUFBVSxXQUFXLFVBQVcsRUFBRSxVQUFVLFdBQVcsV0FBVztBQUV0RSxZQUFFLFVBQVUsU0FBVSxHQUFHO0FBQ3pCLFlBQUUsZ0JBQWdCLE1BQU0sTUFBTSxNQUFNLElBQUksQ0FBQztBQUN6QyxZQUFFLFVBQVUsVUFBVSxJQUFJO0FBQzFCLFlBQUUsZ0JBQWdCLE9BQU8sR0FBRyxPQUFPLEdBQUcsS0FBSyxJQUFJLElBQUksT0FBTyxLQUFLLEdBQUcsR0FBRyxHQUFHLENBQUM7QUFBQSxRQUMzRTtBQUFBLE1BQ0Y7QUFFQSxlQUFTLEtBQUs7QUFDZCxlQUFTLFFBQVE7QUFHakIsVUFBSSxlQUFlLFFBQVEsS0FBSyxJQUFJLFlBQVksTUFBTTtBQUNwRCxjQUFNLFlBQVksS0FBSyxJQUFJLE1BQU0sZ0JBQWdCLE9BQU8sT0FBTyxlQUFlLEtBQUssSUFBSSxZQUFZLElBQUk7QUFDdkcsVUFBRSxVQUFVLFVBQVUsU0FBUztBQUMvQixVQUFFLFNBQVMsR0FBRyxPQUFPLElBQUksU0FBUyxFQUFFO0FBQ3BDLFVBQUUsU0FBUyxHQUFHLE9BQU8sSUFBSSxTQUFTLEVBQUU7QUFBQSxNQUN0QztBQUdBLFlBQU0sa0JBQWtCLG9CQUFJLElBQVk7QUFDeEMsaUJBQVcsS0FBSyxLQUFLLElBQUksVUFBVTtBQUNqQyx3QkFBZ0IsSUFBSSxFQUFFLEVBQUU7QUFDeEIsWUFBSSxNQUFNLEtBQUssYUFBYSxJQUFJLEVBQUUsRUFBRTtBQUNwQyxZQUFJLENBQUMsS0FBSztBQUNSLGdCQUFNLEtBQUssSUFDUixLQUFLLEdBQUcsR0FBRyxJQUFJO0FBQUEsWUFDZCxZQUFZO0FBQUEsWUFDWixVQUFVO0FBQUEsWUFDVixPQUFPO0FBQUEsWUFDUCxRQUFRO0FBQUEsWUFDUixpQkFBaUI7QUFBQSxVQUNuQixDQUFDLEVBQ0EsVUFBVSxHQUFHLEVBQ2IsU0FBUyxFQUFFO0FBQ2QsZUFBSyxhQUFhLElBQUksRUFBRSxJQUFJLEdBQUc7QUFBQSxRQUNqQztBQUNBLGNBQU0sUUFBUSxFQUFFLFNBQVMsUUFBUSxPQUFPO0FBQ3hDLGNBQU0sVUFBVSxTQUFTLEVBQUUsU0FBUyxRQUFRLENBQUMsRUFBRSxRQUFRLEVBQUU7QUFDekQsWUFBSSxZQUFZLEVBQUUsR0FBRyxFQUFFLFNBQVMsUUFBUSxVQUFVLEtBQUssVUFBVSxFQUFFO0FBQ25FLFlBQUksRUFBRSxVQUFVLFVBQVU7QUFDeEIsY0FBSSxRQUFRLDhCQUF5QjtBQUNyQyxjQUFJLFNBQVMsU0FBUztBQUFBLFFBQ3hCLFdBQVcsRUFBRSxVQUFVLFVBQVU7QUFDL0IsY0FBSSxRQUFRLGdCQUFnQixLQUFLLE1BQU0sRUFBRSxnQkFBZ0IsR0FBRyxDQUFDLEdBQUc7QUFDaEUsY0FBSSxTQUFTLFNBQVM7QUFBQSxRQUN4QixPQUFPO0FBQ0wsY0FBSSxRQUFRLFFBQVEsS0FBSyxNQUFNLEVBQUUsZUFBZSxHQUFHLENBQUMsR0FBRztBQUN2RCxjQUFJLFNBQVMsU0FBUztBQUFBLFFBQ3hCO0FBQUEsTUFDRjtBQUNBLGlCQUFXLENBQUMsSUFBSSxHQUFHLEtBQUssS0FBSyxhQUFhLFFBQVEsR0FBRztBQUNuRCxZQUFJLENBQUMsZ0JBQWdCLElBQUksRUFBRSxHQUFHO0FBQzVCLGNBQUksUUFBUTtBQUNaLGVBQUssYUFBYSxPQUFPLEVBQUU7QUFBQSxRQUM3QjtBQUFBLE1BQ0Y7QUFBQSxJQUNGO0FBQUEsSUFFUSxpQkFBdUI7QUFDN0IsWUFBTSxJQUFJLEtBQUs7QUFDZixRQUFFLE1BQU07QUFHUixpQkFBVyxPQUFPLEtBQUssSUFBSSxXQUFXO0FBQ3BDLFVBQUUsVUFBVSxJQUFJLFNBQVMsVUFBVyxVQUFVLElBQUksU0FBUyxPQUFPLElBQUk7QUFDdEUsVUFBRSxVQUFVO0FBQ1osVUFBRSxPQUFPLElBQUksSUFBSSxJQUFJLEVBQUU7QUFDdkIsVUFBRSxPQUFPLElBQUksSUFBSSxJQUFJLEVBQUU7QUFDdkIsVUFBRSxPQUFPLElBQUksSUFBSSxJQUFJLEVBQUU7QUFDdkIsVUFBRSxVQUFVO0FBQ1osVUFBRSxTQUFTO0FBQUEsTUFDYjtBQUdBLFlBQU0sY0FBYyxJQUFJLElBQUksS0FBSyxJQUFJLFVBQVUsSUFBSSxDQUFDLE1BQU0sQ0FBQyxFQUFFLElBQUksQ0FBQyxDQUFDLENBQUM7QUFDcEUsaUJBQVcsS0FBSyxLQUFLLElBQUksU0FBUztBQUNoQyxjQUFNLElBQUksWUFBWSxJQUFJLEVBQUUsR0FBRztBQUMvQixjQUFNLElBQUksWUFBWSxJQUFJLEVBQUUsR0FBRztBQUMvQixZQUFJLENBQUMsS0FBSyxDQUFDLEVBQUc7QUFFZCxjQUFNLFNBQVMsS0FBSyxJQUFJLFNBQVMsS0FBSyxDQUFDLE9BQU8sR0FBRyxPQUFPLEVBQUUsUUFBUTtBQUNsRSxjQUFNLFdBQVcsUUFBUSxVQUFVO0FBR25DLGNBQU0sS0FBSyxFQUFFLElBQUksRUFBRTtBQUNuQixjQUFNLEtBQUssRUFBRSxJQUFJLEVBQUU7QUFDbkIsY0FBTSxNQUFNLEtBQUssSUFBSSxHQUFHLEtBQUssTUFBTSxJQUFJLEVBQUUsQ0FBQztBQUMxQyxjQUFNLEtBQUssQ0FBQyxLQUFLO0FBQ2pCLGNBQU0sS0FBSyxLQUFLO0FBQ2hCLGNBQU0sU0FDSixLQUFLLElBQUksS0FBSyxJQUFJLE9BQU8sS0FBSyxFQUFFLEtBQUssR0FBRyxLQUFLLE1BQU0sRUFBRSxZQUFZLE1BQU0sS0FBSyxJQUFJLGlCQUFpQjtBQUNuRyxjQUFNLFFBQVEsRUFBRSxJQUFJLEVBQUUsS0FBSyxNQUFNLEtBQUs7QUFDdEMsY0FBTSxRQUFRLEVBQUUsSUFBSSxFQUFFLEtBQUssTUFBTSxLQUFLO0FBRXRDLFlBQUksWUFBWTtBQUNoQixZQUFJLFlBQVk7QUFDaEIsWUFBSSxVQUFVO0FBQ1osc0JBQVk7QUFDWixzQkFBWTtBQUFBLFFBQ2QsV0FBVyxFQUFFLGFBQWEsS0FBSztBQUM3QixzQkFBWTtBQUNaLHNCQUFZO0FBQUEsUUFDZCxXQUFXLEVBQUUsU0FBUyxJQUFJO0FBQ3hCLHNCQUFZO0FBQ1osc0JBQVk7QUFBQSxRQUNkLFdBQVcsRUFBRSxjQUFjO0FBQ3pCLHNCQUFZO0FBQ1osc0JBQVk7QUFBQSxRQUNkO0FBR0EsY0FBTSxRQUFRLEVBQUUsZUFBZSxNQUFNO0FBQ3JDLFVBQUUsVUFBVSxRQUFRLEdBQUcsV0FBVyxJQUFJO0FBQ3RDLGFBQUssV0FBVyxHQUFHLEVBQUUsR0FBRyxFQUFFLEdBQUcsTUFBTSxNQUFNLEVBQUUsR0FBRyxFQUFFLENBQUM7QUFFakQsVUFBRSxVQUFVLE9BQU8sV0FBVyxJQUFJO0FBQ2xDLGFBQUssV0FBVyxHQUFHLEVBQUUsR0FBRyxFQUFFLEdBQUcsTUFBTSxNQUFNLEVBQUUsR0FBRyxFQUFFLENBQUM7QUFBQSxNQUNuRDtBQUFBLElBQ0Y7QUFBQSxJQUVRLFdBQ04sR0FDQSxJQUNBLElBQ0EsSUFDQSxJQUNBLElBQ0EsSUFDTTtBQUNOLFFBQUUsVUFBVTtBQUNaLFFBQUUsT0FBTyxJQUFJLEVBQUU7QUFDZixZQUFNLFFBQVE7QUFDZCxlQUFTLElBQUksR0FBRyxLQUFLLE9BQU8sS0FBSztBQUMvQixjQUFNLElBQUksSUFBSTtBQUNkLGNBQU0sTUFBTSxJQUFJO0FBQ2hCLGNBQU0sSUFBSSxNQUFNLE1BQU0sS0FBSyxJQUFJLE1BQU0sSUFBSSxLQUFLLElBQUksSUFBSTtBQUN0RCxjQUFNLElBQUksTUFBTSxNQUFNLEtBQUssSUFBSSxNQUFNLElBQUksS0FBSyxJQUFJLElBQUk7QUFDdEQsVUFBRSxPQUFPLEdBQUcsQ0FBQztBQUFBLE1BQ2Y7QUFDQSxRQUFFLFdBQVc7QUFBQSxJQUNmO0FBQUEsSUFFUSxjQUFvQjtBQUUxQixZQUFNLFNBQVMsb0JBQUksSUFBWTtBQUMvQixpQkFBVyxLQUFLLEtBQUssSUFBSSxNQUFNO0FBQzdCLGVBQU8sSUFBSSxFQUFFLEVBQUU7QUFDZixZQUFJLEtBQUssS0FBSyxXQUFXLElBQUksRUFBRSxFQUFFO0FBQ2pDLFlBQUksQ0FBQyxJQUFJO0FBQ1AsZUFBSyxLQUFLLElBQUksTUFBTSxFQUFFLEdBQUcsRUFBRSxHQUFHLEtBQUssRUFBRSxTQUFTLENBQUM7QUFDL0MsZUFBSyxXQUFXLElBQUksRUFBRSxJQUFJLEVBQUU7QUFBQSxRQUM5QjtBQUNBLFdBQUcsWUFBWSxFQUFFLEdBQUcsRUFBRSxDQUFDO0FBQ3ZCLFdBQUcsWUFBWSxFQUFFLEtBQUs7QUFDdEIsV0FBRyxTQUFTLEVBQUUsU0FBUyxJQUFJLEtBQUssSUFBSSxpQkFBaUIsS0FBSztBQUFBLE1BQzVEO0FBQ0EsaUJBQVcsQ0FBQyxJQUFJLEVBQUUsS0FBSyxLQUFLLFdBQVcsUUFBUSxHQUFHO0FBQ2hELFlBQUksQ0FBQyxPQUFPLElBQUksRUFBRSxHQUFHO0FBQ25CLGFBQUcsUUFBUTtBQUNYLGVBQUssV0FBVyxPQUFPLEVBQUU7QUFBQSxRQUMzQjtBQUFBLE1BQ0Y7QUFHQSxZQUFNLGNBQWMsb0JBQUksSUFBWTtBQUNwQyxpQkFBVyxLQUFLLEtBQUssSUFBSSxXQUFXO0FBQ2xDLG9CQUFZLElBQUksRUFBRSxFQUFFO0FBQ3BCLFlBQUksS0FBSyxLQUFLLGdCQUFnQixJQUFJLEVBQUUsRUFBRTtBQUN0QyxZQUFJLENBQUMsSUFBSTtBQUNQLGVBQUssS0FBSyxJQUFJLE1BQU0sRUFBRSxHQUFHLEVBQUUsR0FBRyxVQUFVLEVBQUUsU0FBUyxFQUFFO0FBQ3JELGVBQUssZ0JBQWdCLElBQUksRUFBRSxJQUFJLEVBQUU7QUFBQSxRQUNuQztBQUNBLGNBQU0sTUFBTSxLQUFLLElBQUksSUFBSSxLQUFLLElBQUksT0FBTyxFQUFFLFVBQVUsQ0FBQztBQUN0RCxjQUFNLFFBQVEsSUFBSSxLQUFLLElBQUksS0FBSyxJQUFJLE9BQU8sTUFBTSxFQUFFLFVBQVUsSUFBSTtBQUNqRSxXQUFHLFlBQVksRUFBRSxHQUFHLEVBQUUsQ0FBQztBQUN2QixXQUFHLFNBQVMsU0FBUyxNQUFNLE1BQU0sT0FBTyxLQUFLO0FBQzdDLGNBQU0sU0FBUyxLQUFLLElBQUksU0FBUyxLQUFLLENBQUMsTUFBTSxFQUFFLE9BQU8sRUFBRSxRQUFRO0FBQ2hFLFlBQUksUUFBUSxVQUFVLFVBQVU7QUFDOUIsYUFBRyxRQUFRLE9BQVE7QUFBQSxRQUNyQixPQUFPO0FBQ0wsYUFBRyxVQUFVO0FBQUEsUUFDZjtBQUFBLE1BQ0Y7QUFDQSxpQkFBVyxDQUFDLElBQUksRUFBRSxLQUFLLEtBQUssZ0JBQWdCLFFBQVEsR0FBRztBQUNyRCxZQUFJLENBQUMsWUFBWSxJQUFJLEVBQUUsR0FBRztBQUN4QixhQUFHLFFBQVE7QUFDWCxlQUFLLGdCQUFnQixPQUFPLEVBQUU7QUFBQSxRQUNoQztBQUFBLE1BQ0Y7QUFHQSxZQUFNLFVBQVUsb0JBQUksSUFBWTtBQUNoQyxpQkFBVyxLQUFLLEtBQUssSUFBSSxZQUFZO0FBQ25DLGdCQUFRLElBQUksRUFBRSxFQUFFO0FBQ2hCLFlBQUksS0FBSyxLQUFLLFlBQVksSUFBSSxFQUFFLEVBQUU7QUFDbEMsWUFBSSxDQUFDLElBQUk7QUFDUCxlQUFLLEtBQUssSUFBSSxNQUFNLEVBQUUsR0FBRyxFQUFFLEdBQUcsWUFBWSxFQUFFLFNBQVMsRUFBRTtBQUN2RCxlQUFLLFlBQVksSUFBSSxFQUFFLElBQUksRUFBRTtBQUFBLFFBQy9CO0FBQ0EsV0FBRyxZQUFZLEVBQUUsR0FBRyxFQUFFLENBQUM7QUFDdkIsV0FBRyxZQUFZLEVBQUUsS0FBSztBQUN0QixjQUFNLGFBQWEsRUFBRSxTQUFTLElBQUksS0FBSyxJQUFJLEtBQUssSUFBSSxPQUFPLEVBQUUsSUFBSSxPQUFPO0FBQ3hFLFdBQUcsU0FBUyxPQUFPLFVBQVU7QUFDN0IsWUFBSSxFQUFFLFdBQVcsR0FBRztBQUNsQixhQUFHLFFBQVEsUUFBUSxFQUFFLFlBQVksY0FBQUEsUUFBTyxVQUFVLElBQUk7QUFBQSxRQUN4RCxPQUFPO0FBQ0wsYUFBRyxVQUFVLEVBQUUsWUFBWSxjQUFBQSxRQUFPLFVBQVUsUUFBUTtBQUFBLFFBQ3REO0FBQUEsTUFDRjtBQUNBLGlCQUFXLENBQUMsSUFBSSxFQUFFLEtBQUssS0FBSyxZQUFZLFFBQVEsR0FBRztBQUNqRCxZQUFJLENBQUMsUUFBUSxJQUFJLEVBQUUsR0FBRztBQUNwQixhQUFHLFFBQVE7QUFDWCxlQUFLLFlBQVksT0FBTyxFQUFFO0FBQUEsUUFDNUI7QUFBQSxNQUNGO0FBR0EsWUFBTSxTQUFTLG9CQUFJLElBQVk7QUFDL0IsaUJBQVcsS0FBSyxLQUFLLElBQUksTUFBTTtBQUM3QixlQUFPLElBQUksRUFBRSxFQUFFO0FBQ2YsWUFBSSxLQUFLLEtBQUssV0FBVyxJQUFJLEVBQUUsRUFBRTtBQUNqQyxZQUFJLENBQUMsSUFBSTtBQUNQLGVBQUssS0FBSyxJQUFJLE1BQU0sRUFBRSxHQUFHLEVBQUUsR0FBRyxLQUFLLEVBQUUsU0FBUyxFQUFFO0FBQ2hELGVBQUssV0FBVyxJQUFJLEVBQUUsSUFBSSxFQUFFO0FBQUEsUUFDOUI7QUFDQSxXQUFHLFlBQVksRUFBRSxHQUFHLEVBQUUsQ0FBQztBQUN2QixXQUFHLFNBQVMsT0FBTyxLQUFLLElBQUksRUFBRSxXQUFXLElBQUksS0FBSztBQUNsRCxXQUFHLFlBQVksRUFBRSxjQUFjLElBQUksS0FBSyxJQUFJLE9BQU8sS0FBSyxLQUFLLElBQUksRUFBRSxjQUFjLEdBQUcsSUFBSSxJQUFJO0FBQzVGLFlBQUksRUFBRSxXQUFXLEdBQUc7QUFDbEIsYUFBRyxRQUFRLFFBQVEsRUFBRSxZQUFZLGNBQUFBLFFBQU8sVUFBVSxJQUFJO0FBQUEsUUFDeEQsT0FBTztBQUNMLGFBQUcsVUFBVSxFQUFFLFlBQVksY0FBQUEsUUFBTyxVQUFVLFFBQVE7QUFBQSxRQUN0RDtBQUFBLE1BQ0Y7QUFDQSxpQkFBVyxDQUFDLElBQUksRUFBRSxLQUFLLEtBQUssV0FBVyxRQUFRLEdBQUc7QUFDaEQsWUFBSSxDQUFDLE9BQU8sSUFBSSxFQUFFLEdBQUc7QUFDbkIsYUFBRyxRQUFRO0FBQ1gsZUFBSyxXQUFXLE9BQU8sRUFBRTtBQUFBLFFBQzNCO0FBQUEsTUFDRjtBQUFBLElBQ0Y7QUFBQSxJQUVRLDBCQUFnQztBQUN0QyxZQUFNLElBQUksS0FBSztBQUNmLFFBQUUsTUFBTTtBQUdSLGlCQUFXLEtBQUssS0FBSyxJQUFJLFdBQVc7QUFDbEMsY0FBTSxRQUFRLEtBQUssSUFBSSxHQUFHLEVBQUUsT0FBTyxFQUFFLE9BQU87QUFDNUMsVUFBRSxVQUFVLEVBQUUsT0FBTyxLQUFLO0FBQzFCLFVBQUUsV0FBVyxFQUFFLEdBQUcsRUFBRSxHQUFHLEVBQUUsT0FBTyxLQUFLO0FBQUEsTUFDdkM7QUFFQSxVQUFJLEtBQUssSUFBSSxXQUFXLGFBQWEsS0FBSyxJQUFJLE9BQVE7QUFFdEQsWUFBTSxNQUFNLEtBQUssWUFBWTtBQUc3QixVQUFJLEtBQUssd0JBQXdCLFFBQVEsS0FBSyxhQUFhO0FBQ3pELGNBQU0sU0FBUyxLQUFLLElBQUksVUFBVSxLQUFLLENBQUMsTUFBTSxFQUFFLE9BQU8sS0FBSyxtQkFBbUI7QUFDL0UsWUFBSSxRQUFRO0FBQ1YsZ0JBQU0sYUFBYSxLQUFLLElBQUksZUFBZSxJQUFJLEdBQUcsSUFBSSxHQUFHLEVBQUU7QUFDM0QsZ0JBQU0sT0FBTyxjQUFjLFdBQVcsT0FBTyxPQUFPLEtBQUssV0FBVyxJQUFJLElBQUk7QUFDNUUsZ0JBQU0sT0FBTyxjQUFjLFdBQVcsT0FBTyxPQUFPLEtBQUssV0FBVyxJQUFJLElBQUk7QUFDNUUsZ0JBQU0sT0FBTyxLQUFLLE1BQU0sT0FBTyxPQUFPLEdBQUcsT0FBTyxPQUFPLENBQUM7QUFDeEQsZ0JBQU0sUUFBUSxRQUFRLGtCQUFrQixRQUFRO0FBRWhELFlBQUUsVUFBVSxHQUFHLFFBQVEsV0FBVyxVQUFVLElBQUk7QUFDaEQsWUFBRSxVQUFVO0FBQ1osWUFBRSxPQUFPLE9BQU8sR0FBRyxPQUFPLENBQUM7QUFDM0IsWUFBRSxPQUFPLE1BQU0sSUFBSTtBQUNuQixZQUFFLFdBQVc7QUFFYixZQUFFLFVBQVUsS0FBSyxRQUFRLFdBQVcsVUFBVSxJQUFJO0FBQ2xELFlBQUUsVUFBVTtBQUNaLFlBQUUsT0FBTyxPQUFPLEdBQUcsT0FBTyxDQUFDO0FBQzNCLFlBQUUsT0FBTyxNQUFNLElBQUk7QUFDbkIsWUFBRSxXQUFXO0FBRWIsY0FBSSxjQUFjLFdBQVcsT0FBTyxPQUFPLElBQUk7QUFDN0MsY0FBRSxVQUFVLEdBQUcsVUFBVSxJQUFJO0FBQzdCLGNBQUUsYUFBYSxXQUFXLEdBQUcsV0FBVyxHQUFHLEVBQUU7QUFBQSxVQUMvQztBQUFBLFFBQ0Y7QUFBQSxNQUNGO0FBR0EsVUFBSSxLQUFLLElBQUksU0FBUyxXQUFXO0FBQy9CLFVBQUUsVUFBVSxLQUFLLFNBQVUsSUFBSTtBQUMvQixVQUFFLGFBQWEsSUFBSSxHQUFHLElBQUksR0FBRyxLQUFLLEtBQUssSUFBSSxLQUFLLElBQUksT0FBTyxDQUFDLElBQUksQ0FBQztBQUNqRSxVQUFFLFVBQVUsU0FBVSxJQUFJO0FBQzFCLFVBQUUsV0FBVyxJQUFJLEdBQUcsSUFBSSxHQUFHLEVBQUU7QUFBQSxNQUMvQixPQUFPO0FBQ0wsY0FBTSxXQUFXLEtBQUssSUFBSSxvQkFBb0IsSUFBSSxHQUFHLElBQUksQ0FBQztBQUMxRCxjQUFNLGtCQUFrQixLQUFLLElBQUksZUFBZSxJQUFJLEdBQUcsSUFBSSxHQUFHLEVBQUU7QUFDaEUsWUFBSSxpQkFBaUI7QUFDbkIsWUFBRSxVQUFVLEtBQUssVUFBVSxHQUFHO0FBQzlCLFlBQUUsYUFBYSxnQkFBZ0IsR0FBRyxnQkFBZ0IsR0FBRyxFQUFFO0FBQUEsUUFDekQsV0FBVyxVQUFVO0FBQ25CLFlBQUUsVUFBVSxHQUFHLFVBQVUsSUFBSTtBQUM3QixZQUFFLGFBQWEsU0FBUyxVQUFVLFNBQVMsVUFBVSxFQUFFO0FBQUEsUUFDekQ7QUFBQSxNQUNGO0FBR0EsaUJBQVcsS0FBSyxLQUFLLElBQUksWUFBWTtBQUNuQyxZQUFJLEVBQUUsUUFBUTtBQUNaLFlBQUUsVUFBVSxHQUFHLFVBQVUsT0FBTyxPQUFPLEtBQUssSUFBSSxLQUFLLElBQUksT0FBTyxFQUFFLENBQUM7QUFDbkUsWUFBRSxhQUFhLEVBQUUsR0FBRyxFQUFFLEdBQUcsRUFBRSxTQUFTLEVBQUU7QUFBQSxRQUN4QztBQUFBLE1BQ0Y7QUFBQSxJQUNGO0FBQUEsSUFFUSxlQUFxQjtBQUMzQixlQUFTLElBQUksR0FBRyxJQUFJLEtBQUssWUFBWSxRQUFRLEtBQUs7QUFDaEQsY0FBTSxNQUFNLEtBQUssWUFBWSxDQUFDO0FBQzlCLGNBQU0sT0FBTyxLQUFLLElBQUksU0FBUyxDQUFDO0FBQ2hDLFlBQUksTUFBTTtBQUNSLGNBQUksV0FBVyxJQUFJO0FBQ25CLGNBQUksWUFBWSxLQUFLLEdBQUcsS0FBSyxDQUFDO0FBQzlCLGNBQUksUUFBUSxLQUFLLElBQUk7QUFDckIsY0FBSSxTQUFTLEtBQUssS0FBSztBQUN2QixjQUFJLFNBQVMsS0FBSyxJQUFJLEdBQUksS0FBSyxPQUFPLEtBQUssVUFBVyxHQUFHLENBQUM7QUFBQSxRQUM1RCxPQUFPO0FBQ0wsY0FBSSxXQUFXLEtBQUs7QUFBQSxRQUN0QjtBQUFBLE1BQ0Y7QUFBQSxJQUNGO0FBQUEsRUFDRjs7O0FHMzBCTyxNQUFNLGdCQUFOLE1BQW9CO0FBQUEsSUFDakIsV0FBVyxTQUFTLGVBQWUsV0FBVztBQUFBLElBQzlDLGVBQWUsU0FBUyxlQUFlLGVBQWU7QUFBQSxJQUN0RCxjQUFjLFNBQVMsZUFBZSxjQUFjO0FBQUEsSUFDcEQsa0JBQWtCLFNBQVMsZUFBZSxrQkFBa0I7QUFBQSxJQUU1RCxZQUFZLFNBQVMsZUFBZSxZQUFZO0FBQUEsSUFDaEQsZUFBZSxTQUFTLGVBQWUsZUFBZTtBQUFBLElBQ3RELFdBQVcsU0FBUyxlQUFlLFdBQVc7QUFBQSxJQUM5QyxXQUFXLFNBQVMsZUFBZSxXQUFXO0FBQUEsSUFDOUMsY0FBYyxTQUFTLGVBQWUsY0FBYztBQUFBLElBQ3BELGNBQWMsU0FBUyxlQUFlLGNBQWM7QUFBQSxJQUNwRCxZQUFZLFNBQVMsZUFBZSxZQUFZO0FBQUEsSUFDaEQsWUFBWSxTQUFTLGVBQWUsWUFBWTtBQUFBLElBRWhELFdBQVcsU0FBUyxlQUFlLFdBQVc7QUFBQSxJQUM5QyxXQUFXLFNBQVMsZUFBZSxXQUFXO0FBQUEsSUFDOUMsY0FBYyxTQUFTLGVBQWUsY0FBYztBQUFBLElBQ3BELFVBQVUsU0FBUyxlQUFlLFVBQVU7QUFBQSxJQUU1QyxXQUFXLFNBQVMsZUFBZSxXQUFXO0FBQUEsSUFDOUMsWUFBWSxTQUFTLGVBQWUsWUFBWTtBQUFBLElBQ2hELGtCQUFrQixTQUFTLGVBQWUsbUJBQW1CO0FBQUEsSUFDN0QsZUFBZSxTQUFTLGVBQWUsZ0JBQWdCO0FBQUEsSUFDdkQsVUFBVSxTQUFTLGVBQWUsVUFBVTtBQUFBLElBQzVDLFVBQVUsU0FBUyxlQUFlLFVBQVU7QUFBQSxJQUM1QyxlQUFlLFNBQVMsZUFBZSxnQkFBZ0I7QUFBQSxJQUN2RCxpQkFBaUIsU0FBUyxlQUFlLGtCQUFrQjtBQUFBLElBQzNELGVBQWUsU0FBUyxlQUFlLGdCQUFnQjtBQUFBLElBQ3ZELGlCQUFpQixTQUFTLGVBQWUsa0JBQWtCO0FBQUEsSUFFM0QsY0FBYyxTQUFTLGVBQWUsY0FBYztBQUFBLElBQ3BELGlCQUFpQixTQUFTLGVBQWUsaUJBQWlCO0FBQUEsSUFDMUQsWUFBWSxTQUFTLGVBQWUsWUFBWTtBQUFBLElBQ2hELGFBQWEsU0FBUyxlQUFlLGFBQWE7QUFBQSxJQUNsRCxhQUFhLFNBQVMsZUFBZSxhQUFhO0FBQUEsSUFDbEQsYUFBYSxTQUFTLGVBQWUsYUFBYTtBQUFBLElBRWxEO0FBQUEsSUFDQSxXQUFXLE9BQU8sYUFBYSxtQkFBbUIsRUFBRSxXQUFXO0FBQUEsSUFFdkUsWUFBWSxPQUFzQjtBQUNoQyxXQUFLLFFBQVE7QUFDYixXQUFLLGdCQUFnQjtBQUNyQixXQUFLLGFBQWE7QUFBQSxJQUNwQjtBQUFBLElBRVEsa0JBQXdCO0FBQzlCLFVBQUksQ0FBQyxLQUFLLFNBQVU7QUFDcEIsV0FBSyxhQUFhLGNBQWM7QUFDaEMsV0FBSyxlQUFlLGNBQWM7QUFDbEMsWUFBTSxRQUFRLFNBQVMsZUFBZSxhQUFhO0FBQ25ELFlBQU0sUUFBUSxTQUFTLGVBQWUsYUFBYTtBQUNuRCxZQUFNLFFBQVEsU0FBUyxlQUFlLGFBQWE7QUFDbkQsVUFBSSxNQUFPLE9BQU0sY0FBYztBQUMvQixVQUFJLE1BQU8sT0FBTSxjQUFjO0FBQy9CLFVBQUksTUFBTyxPQUFNLGNBQWM7QUFBQSxJQUNqQztBQUFBLElBRVEsZUFBcUI7QUFDM0IsV0FBSyxTQUFTLGlCQUFpQixTQUFTLE1BQU07QUFDNUMsWUFBSyxLQUFLLFNBQStCLFNBQVU7QUFDbkQsYUFBSyxNQUFNLGFBQWE7QUFBQSxNQUMxQixDQUFDO0FBRUQsYUFBTyxpQkFBaUIsV0FBVyxDQUFDLE9BQU87QUFDekMsYUFBSyxHQUFHLFFBQVEsV0FBVyxHQUFHLFFBQVEsUUFBUSxLQUFLLE1BQU0sSUFBSSxXQUFXLFdBQVcsQ0FBRSxLQUFLLFNBQStCLFVBQVU7QUFDakksYUFBRyxlQUFlO0FBQ2xCLGVBQUssTUFBTSxhQUFhO0FBQUEsUUFDMUI7QUFBQSxNQUNGLENBQUM7QUFFRCxXQUFLLGFBQWEsaUJBQWlCLFNBQVMsTUFBTTtBQUNoRCxhQUFLLE1BQU0sYUFBYTtBQUFBLE1BQzFCLENBQUM7QUFFRCxXQUFLLFFBQVEsaUJBQWlCLFNBQVMsTUFBTTtBQUMzQyxZQUFJLEtBQUssTUFBTSxJQUFJLFdBQVcsV0FBVztBQUN2QyxlQUFLLE1BQU0sVUFBVSxDQUFDLEtBQUssTUFBTSxJQUFJLE1BQU07QUFBQSxRQUM3QztBQUFBLE1BQ0YsQ0FBQztBQUVELFdBQUssVUFBVSxpQkFBaUIsU0FBUyxNQUFNO0FBQzdDLGFBQUssTUFBTSxVQUFVLEtBQUs7QUFBQSxNQUM1QixDQUFDO0FBRUQsV0FBSyxnQkFBZ0IsaUJBQWlCLFNBQVMsTUFBTTtBQUNuRCxhQUFLLE1BQU0sYUFBYTtBQUFBLE1BQzFCLENBQUM7QUFFRCxXQUFLLFFBQVEsaUJBQWlCLFNBQVMsTUFBTTtBQUMzQyxjQUFNLFFBQVEsS0FBSyxNQUFNLFdBQVc7QUFDcEMsYUFBSyxRQUFRLGNBQWMsUUFBUSxXQUFNO0FBQUEsTUFDM0MsQ0FBQztBQUVELFdBQUssYUFBYSxpQkFBaUIsU0FBUyxNQUFNO0FBQ2hELGFBQUssTUFBTSxRQUFRLE9BQU87QUFBQSxNQUM1QixDQUFDO0FBRUQsV0FBSyxlQUFlLGlCQUFpQixTQUFTLE1BQU07QUFDbEQsYUFBSyxNQUFNLFFBQVEsU0FBUztBQUFBLE1BQzlCLENBQUM7QUFBQSxJQUNIO0FBQUEsSUFFQSxPQUFPLEdBQXNCO0FBRTNCLE1BQUMsS0FBSyxTQUErQixXQUFXO0FBR2hELFdBQUssYUFBYSxVQUFVLE9BQU8sVUFBVSxFQUFFLFdBQVcsT0FBTztBQUNqRSxXQUFLLGdCQUFnQixVQUFVLE9BQU8sVUFBVSxFQUFFLFdBQVcsVUFBVTtBQUN2RSxXQUFLLFlBQVksVUFBVSxPQUFPLFVBQVUsRUFBRSxFQUFFLFdBQVcsYUFBYSxFQUFFLE9BQU87QUFDakYsV0FBSyxTQUFTLFVBQVUsT0FBTyxXQUFXLEVBQUUsV0FBVyxTQUFTO0FBR2hFLFdBQUssWUFBWSxjQUFjLGVBQWUsS0FBSyxNQUFNLEVBQUUsU0FBUyxDQUFDLHVCQUFrQixFQUFFLFNBQVM7QUFHbEcsWUFBTSxXQUFXLEtBQUssSUFBSSxHQUFHLEtBQUssSUFBSSxLQUFLLEtBQUssTUFBTSxFQUFFLFdBQVcsQ0FBQyxDQUFDO0FBQ3JFLFlBQU0sV0FBVyxLQUFLLElBQUksR0FBRyxLQUFLLElBQUksS0FBSyxLQUFLLE1BQU0sRUFBRSxRQUFRLENBQUMsQ0FBQztBQUNsRSxZQUFNLFlBQVksS0FBSyxJQUFJLEdBQUcsS0FBSyxJQUFJLEtBQUssS0FBSyxNQUFNLEVBQUUsTUFBTSxDQUFDLENBQUM7QUFFakUsV0FBSyxTQUFTLGNBQWMsR0FBRyxRQUFRO0FBQ3ZDLFdBQUssU0FBUyxNQUFNLFFBQVEsR0FBRyxRQUFRO0FBQ3ZDLFdBQUssVUFBVSxVQUFVLE9BQU8sVUFBVSxZQUFZLEVBQUU7QUFFeEQsV0FBSyxZQUFZLGNBQWMsR0FBRyxRQUFRO0FBQzFDLFdBQUssWUFBWSxNQUFNLFFBQVEsR0FBRyxRQUFRO0FBQzFDLFdBQUssYUFBYSxVQUFVLE9BQU8sVUFBVSxZQUFZLEVBQUU7QUFFM0QsV0FBSyxVQUFVLGNBQWMsR0FBRyxTQUFTO0FBQ3pDLFdBQUssVUFBVSxNQUFNLFFBQVEsR0FBRyxTQUFTO0FBR3pDLFdBQUssU0FBUyxjQUFjLFNBQVMsRUFBRSxLQUFLLFdBQU0sRUFBRSxxQkFBcUIsSUFBSSxFQUFFLHFCQUFxQjtBQUNwRyxZQUFNLGNBQWMsRUFBRSxRQUFRLElBQUksS0FBSyxFQUFFLE1BQU0sUUFBUSxDQUFDLENBQUMsVUFBTztBQUNoRSxXQUFLLFNBQVMsY0FBYyxHQUFHLEtBQUssTUFBTSxFQUFFLEtBQUssQ0FBQyxPQUFPLFdBQVc7QUFHcEUsVUFBSSxFQUFFLFdBQVc7QUFDZixhQUFLLFlBQVksY0FBYyxFQUFFO0FBQ2pDLGFBQUssWUFBWSxZQUFZLFFBQVEsRUFBRSxjQUFjLFdBQVcsRUFBRSxZQUFZLEVBQUUsR0FBRyxLQUFLO0FBQUEsTUFDMUYsT0FBTztBQUNMLGFBQUssWUFBWSxZQUFZO0FBQUEsTUFDL0I7QUFHQSxXQUFLLGFBQWEsVUFBVSxPQUFPLFVBQVUsRUFBRSxTQUFTLE9BQU87QUFDL0QsV0FBSyxlQUFlLFVBQVUsT0FBTyxVQUFVLEVBQUUsU0FBUyxTQUFTO0FBQ25FLFdBQUssZUFBZSxVQUFVLE9BQU8sZUFBZSxFQUFFLG1CQUFtQixFQUFFLFNBQVMsU0FBUztBQUc3RixXQUFLLFFBQVEsY0FBYyxFQUFFO0FBRzdCLFVBQUksRUFBRSxXQUFXLFlBQVk7QUFDM0IsYUFBSyxlQUFlLGNBQWMsRUFBRSxrQkFBa0I7QUFDdEQsYUFBSyxVQUFVLGNBQWMsR0FBRyxLQUFLLE1BQU0sRUFBRSxLQUFLLENBQUM7QUFDbkQsYUFBSyxXQUFXLGNBQWMsR0FBRyxFQUFFLGFBQWE7QUFDaEQsYUFBSyxXQUFXLGNBQWMsR0FBRyxFQUFFLG1CQUFtQjtBQUN0RCxhQUFLLFdBQVcsY0FBYyxlQUFlLEtBQUssTUFBTSxFQUFFLFNBQVMsQ0FBQyx1QkFBa0IsRUFBRSxTQUFTO0FBQUEsTUFDbkc7QUFBQSxJQUNGO0FBQUEsRUFDRjs7O0FQaEtBLFdBQVMsK0JBQStCLE1BQXlCO0FBQy9ELFVBQU0sUUFBUyxLQUFLLFVBQWtCO0FBQ3RDLFVBQU0sWUFBWSxPQUFPLFVBQVUscUJBQXFCO0FBQ3hELFVBQU0sV0FBVyxPQUFPLFVBQVUsb0JBQW9CO0FBQ3RELFFBQUksQ0FBQyxhQUFhLENBQUMsWUFBWSxTQUFTLGlCQUFrQjtBQUMxRCxhQUFTLG1CQUFtQjtBQUM1QixVQUFNLFVBQVUsU0FBUztBQUN6QixhQUFTLE1BQU0sU0FBcUIsS0FBVSxJQUFTLElBQVM7QUFDOUQsY0FBUSxLQUFLLE1BQU0sS0FBSyxJQUFJLEVBQUU7QUFDOUIsWUFBTSxJQUFJLEtBQUs7QUFDZixZQUFNLFFBQVEsR0FBRyxRQUFRO0FBQ3pCLFlBQU0sV0FDSixDQUFDLEdBQUcsYUFDSixPQUFPLFVBQVUsZUFBQUMsUUFBTyxTQUFTLFNBQVMsVUFDMUMsT0FBTyxVQUFVLGVBQUFBLFFBQU8sU0FBUyxTQUFTLFVBQzFDLEVBQUUsT0FBTyxLQUNULEVBQUUsT0FBTyxLQUNULEVBQUUsT0FBTyxLQUNULEVBQUUsT0FBTztBQUNYLGdCQUFVLGVBQWUsWUFBWSxDQUFDO0FBQ3RDLFVBQUksVUFBVTtBQUNaLGNBQU0sSUFBSSxLQUFLLFNBQVM7QUFDeEIsVUFBRSxDQUFDLElBQUksSUFBSSxFQUFFLENBQUM7QUFDZCxVQUFFLENBQUMsSUFBSSxJQUFJLEVBQUUsQ0FBQztBQUNkLFVBQUUsQ0FBQyxJQUFJLElBQUksRUFBRSxDQUFDO0FBQ2QsVUFBRSxDQUFDLElBQUksSUFBSSxFQUFFLENBQUM7QUFBQSxNQUNoQjtBQUFBLElBQ0Y7QUFBQSxFQUNGO0FBRUEsV0FBUyxPQUFhO0FBQ3BCLFVBQU0sUUFBUSxJQUFJLGNBQWM7QUFDaEMsVUFBTSxLQUFLO0FBRVgsVUFBTSxRQUFRLElBQUksY0FBYztBQUNoQyxVQUFNLE1BQU0sSUFBSSxjQUFjLEtBQUs7QUFDbkMsVUFBTSxVQUFVLE9BQU8sQ0FBQyxhQUFhLElBQUksT0FBTyxRQUFRLENBQUM7QUFFekQsYUFBUyxPQUFPLE9BQU8sS0FBSyxNQUFNO0FBQ2hDLFVBQUksT0FBTyxNQUFNLElBQUksZUFBZSxPQUFPLGFBQWEsbUJBQW1CLEVBQUUsV0FBVyxLQUFLLENBQUM7QUFBQSxJQUNoRyxDQUFDO0FBRUQsVUFBTSxPQUFPLElBQUksZUFBQUEsUUFBTyxLQUFLO0FBQUEsTUFDM0IsTUFBTSxlQUFBQSxRQUFPO0FBQUEsTUFDYixRQUFRO0FBQUEsTUFDUixPQUFPLE9BQU87QUFBQSxNQUNkLFFBQVEsT0FBTztBQUFBLE1BQ2YsaUJBQWlCO0FBQUEsTUFDakIsT0FBTztBQUFBLFFBQ0wsTUFBTSxlQUFBQSxRQUFPLE1BQU07QUFBQSxRQUNuQixZQUFZLGVBQUFBLFFBQU8sTUFBTTtBQUFBLE1BQzNCO0FBQUEsTUFDQSxRQUFRO0FBQUEsUUFDTixXQUFXO0FBQUEsUUFDWCxjQUFjO0FBQUEsUUFDZCxhQUFhO0FBQUEsTUFDZjtBQUFBLE1BQ0EsV0FBVztBQUFBLFFBQ1QsVUFBVTtBQUFBLE1BQ1o7QUFBQSxNQUNBLE9BQU8sQ0FBQyxLQUFLO0FBQUEsSUFDZixDQUFDO0FBR0QsU0FBSyxRQUFRLGlCQUFpQixvQkFBb0IsQ0FBQyxNQUFNO0FBQ3ZELFFBQUUsZUFBZTtBQUFBLElBQ25CLENBQUM7QUFHRCxXQUFPLE9BQU87QUFBQSxNQUNaLElBQUksUUFBUTtBQUNWLGNBQU0sSUFBSSxNQUFNO0FBQ2hCLGVBQU87QUFBQSxVQUNMLFFBQVEsRUFBRTtBQUFBLFVBQ1YsT0FBTyxFQUFFO0FBQUEsVUFDVCxPQUFPLEtBQUssS0FBSyxFQUFFLGNBQWMsRUFBRTtBQUFBLFVBQ25DLE9BQU8sRUFBRTtBQUFBLFVBQ1QsYUFBYSxLQUFLLE1BQU0sRUFBRSxjQUFjLEVBQUUsSUFBSTtBQUFBLFVBQzlDLFVBQVUsS0FBSyxNQUFNLEVBQUUsV0FBVyxFQUFFLElBQUk7QUFBQSxVQUN4QyxRQUFRLEtBQUssTUFBTSxFQUFFLFNBQVMsRUFBRSxJQUFJO0FBQUEsVUFDcEMsTUFBTSxFQUFFO0FBQUEsVUFDUixVQUFVLEVBQUUsU0FBUztBQUFBLFVBQ3JCLFdBQVcsRUFBRSxVQUFVO0FBQUEsVUFDdkIsU0FBUyxFQUFFLFFBQVE7QUFBQSxVQUNuQixZQUFZLEVBQUUsV0FBVztBQUFBLFVBQ3pCLE1BQU0sRUFBRSxLQUFLO0FBQUEsVUFDYixRQUFRO0FBQUEsWUFDTixHQUFHLEtBQUssTUFBTSxFQUFFLFlBQVksQ0FBQztBQUFBLFlBQzdCLEdBQUcsS0FBSyxNQUFNLEVBQUUsWUFBWSxDQUFDO0FBQUEsVUFDL0I7QUFBQSxRQUNGO0FBQUEsTUFDRjtBQUFBLE1BQ0EsSUFBSSxTQUFpQjtBQUNuQixjQUFNLGtCQUFrQixPQUFPO0FBQUEsTUFDakM7QUFBQSxNQUNBLFFBQVE7QUFDTixjQUFNLFVBQVUsSUFBSTtBQUFBLE1BQ3RCO0FBQUEsTUFDQSxTQUFTO0FBQ1AsY0FBTSxVQUFVLEtBQUs7QUFBQSxNQUN2QjtBQUFBLE1BQ0EsWUFBWTtBQUNWLGNBQU0sYUFBYTtBQUFBLE1BQ3JCO0FBQUEsTUFDQSxVQUFVO0FBQ1IsY0FBTSxhQUFhO0FBQUEsTUFDckI7QUFBQSxNQUNBLFFBQVEsTUFBZ0I7QUFDdEIsY0FBTSxRQUFRLElBQUk7QUFBQSxNQUNwQjtBQUFBLElBQ0Y7QUFBQSxFQUNGO0FBRUEsT0FBSzsiLAogICJuYW1lcyI6IFsiaW1wb3J0X3BoYXNlciIsICJQaGFzZXIiLCAiUGhhc2VyIl0KfQo=
