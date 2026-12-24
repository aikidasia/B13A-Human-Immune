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

  // ../tmp/pf-build-phaser-shim-XuvPNk/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-XuvPNk/phaser-global-shim.cjs"(exports, module) {
      module.exports = globalThis.Phaser;
    }
  });

  // src/main.ts
  var import_phaser2 = __toESM(require_phaser_global_shim());

  // src/scenes/HelixScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());

  // src/data/genes.ts
  var GEAR_CONFIGS = {
    booster: {
      id: "booster",
      name: "Catalytic Booster",
      tag: "SPEED",
      perk: "Faster base locks, wider PAM cut window, 1-pulse blocker shatter.",
      lockAnimSpeed: 1.45,
      pamWindowBonusPx: 28,
      blockerHitsToClear: 1,
      startingShields: 0
    },
    shield: {
      id: "shield",
      name: "Shielded Probe",
      tag: "GUARD",
      perk: "3 Bio-Shield charges block off-target penalties & auto-clear viral blockers.",
      lockAnimSpeed: 1,
      pamWindowBonusPx: 0,
      blockerHitsToClear: 2,
      startingShields: 3
    }
  };
  var GENE_STAGES = [
    {
      id: 1,
      code: "HBB-\u03B2",
      name: "HBB-\u03B2 POINT MUTATION",
      description: "Hemoglobin beta-chain single-base defect",
      sequence20: ["G", "A", "C", "T", "C", "C", "T", "G", "A", "G", "G", "A", "G", "A", "A", "G", "T", "C", "T", "G"],
      mutatedIndices: [4, 7, 10, 14, 17],
      pamTag: ["A", "G", "G"],
      scrollSpeed: 74,
      blockerInterval: 9.5,
      maxBlockers: 1
    },
    {
      id: 2,
      code: "CFTR-\u0394",
      name: "CFTR CHANNEL DEFECT",
      description: "Chloride ion transporter deletion locus",
      sequence20: ["A", "T", "C", "A", "T", "C", "T", "T", "T", "G", "G", "T", "G", "T", "T", "T", "C", "C", "T", "A"],
      mutatedIndices: [2, 5, 8, 11, 14, 18],
      pamTag: ["T", "G", "G"],
      scrollSpeed: 88,
      blockerInterval: 6.8,
      maxBlockers: 1
    },
    {
      id: 3,
      code: "RHO-23",
      name: "RHODOPSIN SHIFT",
      description: "Retinal photoreceptor misfolding codon",
      sequence20: ["C", "G", "T", "A", "C", "G", "A", "T", "C", "G", "A", "T", "G", "C", "T", "A", "C", "G", "A", "T"],
      mutatedIndices: [1, 4, 7, 10, 12, 15, 18],
      pamTag: ["C", "G", "G"],
      scrollSpeed: 100,
      blockerInterval: 5.5,
      maxBlockers: 2
    },
    {
      id: 4,
      code: "DMD-51",
      name: "DYSTROPHIN FRAME FAULT",
      description: "Exon-51 reading frame restoration site",
      sequence20: ["T", "G", "A", "C", "G", "T", "A", "C", "T", "G", "G", "A", "C", "T", "A", "G", "C", "T", "A", "C"],
      mutatedIndices: [1, 3, 6, 9, 11, 14, 16, 19],
      pamTag: ["G", "G", "G"],
      scrollSpeed: 112,
      blockerInterval: 4.8,
      maxBlockers: 2
    },
    {
      id: 5,
      code: "BRCA-1",
      name: "BRCA1 REPAIR BREAK",
      description: "High-precision double-strand checkpoint repair",
      sequence20: ["A", "G", "C", "T", "G", "A", "C", "T", "A", "C", "G", "T", "C", "A", "G", "T", "G", "A", "C", "A"],
      mutatedIndices: [0, 2, 4, 7, 9, 11, 13, 15, 17, 19],
      pamTag: ["T", "G", "G"],
      scrollSpeed: 124,
      blockerInterval: 4.2,
      maxBlockers: 2
    }
  ];
  function dnaToRnaComplement(dna) {
    switch (dna) {
      case "A":
        return "U";
      case "T":
        return "A";
      case "C":
        return "G";
      case "G":
        return "C";
    }
  }
  function rnaMatchesDna(rna, dna) {
    return dnaToRnaComplement(dna) === rna;
  }
  function getDnaBaseColor(base) {
    switch (base) {
      case "A":
        return 61695;
      case "T":
        return 16722589;
      case "C":
        return 65446;
      case "G":
        return 16756768;
    }
  }
  function computePurityRank(purity, offTargetCuts, victory) {
    if (!victory) {
      return {
        rank: "C",
        title: "MUTATION CASCADE",
        summary: "Genetic purity collapsed. Equip Shielded Probe or time your PAM cuts carefully."
      };
    }
    if (purity >= 95 && offTargetCuts === 0) {
      return {
        rank: "S",
        title: "MASTER GENETICIST",
        summary: "Zero off-target cuts! Flawless CRISPR precision \u2014 cellular applause!"
      };
    }
    if (purity >= 85) {
      return {
        rank: "A",
        title: "PRECISION SURGEON",
        summary: "Clean molecular splices with high genetic purity across the genome."
      };
    }
    if (purity >= 70) {
      return {
        rank: "B",
        title: "LAB SPECIALIST",
        summary: "Hereditary mutations patched. Tighten PAM timing to push for S-Rank."
      };
    }
    return {
      rank: "C",
      title: "FIELD TRAINEE",
      summary: "Mutations repaired with notable off-target collateral. Try another run!"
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
    bgm: "assets/audio/bgm_helix.mp3",
    lock: "assets/audio/sfx_lock.wav",
    pam: "assets/audio/sfx_pam.wav",
    cut: "assets/audio/sfx_cut.wav",
    repair: "assets/audio/sfx_repair.wav",
    offtarget: "assets/audio/sfx_offtarget.wav",
    blocker_hit: "assets/audio/sfx_blocker_hit.wav",
    blocker_clear: "assets/audio/sfx_blocker_clear.wav",
    applause: "assets/audio/sfx_applause.wav",
    ui: "assets/audio/sfx_ui.wav"
  };
  var SoundController = class {
    audio;
    loaded = false;
    loadingPromise = null;
    bgmStarted = false;
    constructor() {
      this.audio = createAudio({
        bgmVolume: 0.34,
        sfxVolume: 0.72,
        muteStorageKey: "crispr_gene_scalpel_muted",
        defaultSfxMinGapMs: 35
      });
    }
    async preload() {
      if (this.loaded) return;
      if (!this.loadingPromise) {
        this.loadingPromise = this.audio.load(TRACKS).then(() => {
          this.loaded = true;
        }).catch(() => {
          this.loaded = true;
        });
      }
      await this.loadingPromise;
    }
    unlockAndStartBgm() {
      this.audio.unlock();
      void this.preload().then(() => {
        if (!this.bgmStarted) {
          this.bgmStarted = true;
          this.audio.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 600 });
        }
      });
    }
    playLock(combo) {
      const rate = Math.min(1.55, 0.94 + combo * 0.055);
      this.audio.playSfx("lock", { volume: 0.72, rate, minGapMs: 25 });
    }
    playPamPing() {
      this.audio.playSfx("pam", { volume: 0.78, minGapMs: 300 });
    }
    playCut() {
      this.audio.playSfx("cut", { volume: 0.85, minGapMs: 80 });
    }
    playRepair() {
      this.audio.playSfx("repair", { volume: 0.8, minGapMs: 120 });
    }
    playOffTarget() {
      this.audio.playSfx("offtarget", { volume: 0.8, minGapMs: 120 });
    }
    playBlockerLatch() {
      this.audio.playSfx("blocker_hit", { volume: 0.72, minGapMs: 180 });
    }
    playBlockerClear() {
      this.audio.playSfx("blocker_clear", { volume: 0.78, minGapMs: 80 });
    }
    playApplause() {
      this.audio.playSfx("applause", { volume: 0.82, minGapMs: 400 });
    }
    playUi() {
      this.audio.playSfx("ui", { volume: 0.55, minGapMs: 40 });
    }
    toggleMute() {
      this.audio.unlock();
      return this.audio.toggleMute();
    }
    isMuted() {
      return this.audio.isMuted();
    }
  };
  var sound = new SoundController();

  // src/scenes/HelixScene.ts
  var FLANK_BASES = ["A", "T", "C", "G"];
  var HelixScene = class extends import_phaser.default.Scene {
    callbacks;
    // Layout metrics
    viewW = 1280;
    viewH = 720;
    helixY = 360;
    helixAmp = 68;
    slotSpacing = 48;
    reticleX = 420;
    reticleHalfW = 78;
    // Display objects
    bgTile;
    helixGfx;
    fxGfx;
    cas9Sprite;
    repairSprite;
    pamBracketLabel;
    reticleHintLabel;
    baseLabelPool = [];
    blockerSprites = /* @__PURE__ */ new Map();
    callouts = [];
    // Simulation state
    phase = "title";
    gearId = "booster";
    gear = GEAR_CONFIGS.booster;
    stageIndex = 0;
    stage = GENE_STAGES[0];
    score = 0;
    purity = 100;
    combo = 0;
    maxCombo = 0;
    genesRepaired = 0;
    offTargetCuts = 0;
    blockersCleared = 0;
    shields = 0;
    simTime = 0;
    strandOffsetX = 0;
    strandPeriodPx = 2200;
    slots = [];
    targetSlotStartIdx = 0;
    pamStartIdx = 0;
    // Cut & splice animation state
    cas9CutAnim = 0;
    // 0..1
    spliceTimer = 0;
    spliceDuration = 3.8;
    stageClearTimer = 0;
    cutGapWidth = 0;
    pamWasAligned = false;
    screenShake = 0;
    damageFlash = 0;
    magentaSurge = 0;
    statusToast = "";
    statusToastTone = "normal";
    statusToastTimer = 0;
    // Viral blockers
    blockers = [];
    nextBlockerId = 1;
    blockerSpawnTimer = 5;
    // VFX pools
    projectiles = [];
    energyWaves = [];
    particles = [];
    // Input / Gamepad
    prevGamepadButtons = [];
    hudEmitAccum = 0;
    // Bound listeners for cleanup
    resizeHandler;
    keydownHandler;
    constructor(callbacks) {
      super({ key: "HelixScene" });
      this.callbacks = callbacks;
    }
    preload() {
      this.load.image("cell_backdrop", "assets/backgrounds/cell_backdrop.png");
      this.load.image("cas9_scalpel", "assets/sprites/cas9_scalpel.png");
      this.load.image("viral_blocker", "assets/sprites/viral_blocker.png");
      this.load.image("repair_template", "assets/sprites/repair_template.png");
    }
    create() {
      this.baseLabelPool = [];
      this.blockerSprites.clear();
      this.callouts = [];
      this.projectiles = [];
      this.energyWaves = [];
      this.particles = [];
      this.blockers = [];
      this.viewW = this.scale.width;
      this.viewH = this.scale.height;
      this.bgTile = this.add.tileSprite(0, 0, this.viewW, this.viewH, "cell_backdrop");
      this.bgTile.setOrigin(0, 0);
      this.bgTile.setDepth(0);
      this.helixGfx = this.add.graphics();
      this.helixGfx.setDepth(10);
      for (let i = 0; i < 48; i++) {
        const txt = this.add.text(0, 0, "A", {
          fontFamily: "ChakraPetch, sans-serif",
          fontSize: "18px",
          fontStyle: "bold",
          color: "#ffffff",
          stroke: "#03121c",
          strokeThickness: 4
        });
        txt.setOrigin(0.5, 0.5);
        txt.setDepth(14);
        txt.setVisible(false);
        this.baseLabelPool.push(txt);
      }
      this.pamBracketLabel = this.add.text(0, 0, "PAM \u2022 NGG", {
        fontFamily: "ChakraPetch, sans-serif",
        fontSize: "13px",
        fontStyle: "bold",
        color: "#ffe39b",
        backgroundColor: "#3a2404cc",
        padding: { x: 6, y: 2 }
      });
      this.pamBracketLabel.setOrigin(0.5, 1);
      this.pamBracketLabel.setDepth(18);
      this.pamBracketLabel.setVisible(false);
      this.reticleHintLabel = this.add.text(0, 0, "CAS9 PAM RETICLE", {
        fontFamily: "ChakraPetch, sans-serif",
        fontSize: "12px",
        fontStyle: "bold",
        color: "#00f0ff",
        stroke: "#03121c",
        strokeThickness: 3
      });
      this.reticleHintLabel.setOrigin(0.5, 0);
      this.reticleHintLabel.setDepth(18);
      this.cas9Sprite = this.add.image(this.reticleX, this.helixY - 110, "cas9_scalpel");
      this.cas9Sprite.setDepth(22);
      this.cas9Sprite.setOrigin(0.5, 0.65);
      this.repairSprite = this.add.image(this.reticleX, this.helixY - 120, "repair_template");
      this.repairSprite.setDepth(21);
      this.repairSprite.setVisible(false);
      this.fxGfx = this.add.graphics();
      this.fxGfx.setDepth(25);
      this.input.on("pointerdown", (pointer) => {
        if (this.phase === "title" || this.phase === "paused" || this.phase === "gameover") return;
        sound.unlockAndStartBgm();
        for (const blk of this.blockers) {
          if (!blk.alive) continue;
          const dist = import_phaser.default.Math.Distance.Between(pointer.x, pointer.y, blk.x, blk.y);
          if (dist <= 62) {
            this.damageBlocker(blk);
            return;
          }
        }
        if (this.phase === "splicing" && Math.abs(pointer.y - this.helixY) < 130) {
          this.completeSplice();
        }
      });
      this.keydownHandler = (e) => {
        if (e.repeat) return;
        const key = e.key.toLowerCase();
        if (this.phase === "title") {
          if (key === "enter" || key === " ") {
            e.preventDefault();
            this.startRun(this.gearId);
          }
          return;
        }
        if (key === "p" || key === "escape") {
          if (this.phase === "playing" || this.phase === "splicing") {
            this.setPaused(true);
          } else if (this.phase === "paused") {
            this.setPaused(false);
          }
          return;
        }
        if (this.phase === "paused" || this.phase === "gameover") return;
        if (key === "a" || key === "1") {
          this.inputBase("A");
        } else if (key === "u" || key === "t" || key === "2") {
          this.inputBase("U");
        } else if (key === "c" || key === "3") {
          this.inputBase("C");
        } else if (key === "g" || key === "4") {
          this.inputBase("G");
        } else if (key === " " || key === "enter") {
          e.preventDefault();
          this.triggerCutOrSplice();
        } else if (key === "e" || key === "shift") {
          e.preventDefault();
          this.triggerPulseClear();
        }
      };
      window.addEventListener("keydown", this.keydownHandler);
      this.applyLayout(this.viewW, this.viewH);
      this.resizeHandler = (gameSize) => {
        this.applyLayout(gameSize.width, gameSize.height);
      };
      this.scale.on("resize", this.resizeHandler);
      this.events.once("shutdown", () => {
        if (this.resizeHandler) {
          this.scale.off("resize", this.resizeHandler);
        }
        if (this.keydownHandler) {
          window.removeEventListener("keydown", this.keydownHandler);
        }
      });
      this.loadStage(0, true);
      this.phase = "title";
      this.emitHud();
      this.callbacks.onReady();
    }
    applyLayout(width, height) {
      this.viewW = Math.max(320, width);
      this.viewH = Math.max(240, height);
      if (this.bgTile) {
        this.bgTile.setSize(this.viewW, this.viewH);
        const texScale = Math.max(this.viewH / 1024, 0.5);
        this.bgTile.setTileScale(texScale, texScale);
      }
      const compact = this.viewH < 500 || this.viewW < 860;
      this.helixY = compact ? this.viewH * 0.53 : this.viewH * 0.5;
      this.helixAmp = import_phaser.default.Math.Clamp(this.viewH * (compact ? 0.12 : 0.115), 36, 76);
      this.slotSpacing = import_phaser.default.Math.Clamp(this.viewW * 0.042, 34, 52);
      this.reticleX = this.viewW * 0.34;
      this.reticleHalfW = (compact ? 58 : 74) + this.gear.pamWindowBonusPx;
      const cas9Scale = compact ? 0.38 : 0.56;
      if (this.cas9Sprite) {
        this.cas9Sprite.setScale(cas9Scale);
      }
      if (this.repairSprite) {
        this.repairSprite.setScale(compact ? 0.42 : 0.55);
      }
      if (this.reticleHintLabel) {
        this.reticleHintLabel.setPosition(this.reticleX, this.helixY + this.helixAmp + (compact ? 24 : 34));
      }
    }
    setGear(gearId) {
      this.gearId = gearId;
      this.gear = GEAR_CONFIGS[gearId];
      this.applyLayout(this.viewW, this.viewH);
    }
    startRun(gearId) {
      if (gearId) {
        this.setGear(gearId);
      }
      sound.unlockAndStartBgm();
      sound.playUi();
      this.score = 0;
      this.purity = 100;
      this.combo = 0;
      this.maxCombo = 0;
      this.genesRepaired = 0;
      this.offTargetCuts = 0;
      this.blockersCleared = 0;
      this.shields = this.gear.startingShields;
      this.stageIndex = 0;
      this.phase = "playing";
      this.damageFlash = 0;
      this.screenShake = 0;
      this.magentaSurge = 0.6;
      this.statusToast = "";
      this.statusToastTimer = 0;
      this.loadStage(0, false);
      this.callbacks.onPauseChanged(false);
      this.emitHud();
    }
    returnToTitle() {
      this.phase = "title";
      this.clearBlockers();
      this.repairSprite.setVisible(false);
      this.callbacks.onPauseChanged(false);
      this.emitHud();
    }
    setPaused(paused) {
      if (paused && (this.phase === "playing" || this.phase === "splicing")) {
        this.phase = "paused";
        this.callbacks.onPauseChanged(true);
      } else if (!paused && this.phase === "paused") {
        this.phase = this.cutGapWidth > 0 ? "splicing" : "playing";
        this.callbacks.onPauseChanged(false);
      }
      this.emitHud();
    }
    loadStage(index, isTitlePreview) {
      this.stageIndex = index;
      this.stage = GENE_STAGES[index % GENE_STAGES.length];
      this.clearBlockers();
      this.projectiles = [];
      this.cutGapWidth = 0;
      this.cas9CutAnim = 0;
      this.pamWasAligned = false;
      this.repairSprite.setVisible(false);
      const flankBefore = 8;
      const flankAfter = 11;
      const mutatedSet = new Set(this.stage.mutatedIndices);
      this.slots = [];
      let cursor = 0;
      for (let i = 0; i < flankBefore; i++) {
        this.slots.push({
          slotIndex: cursor,
          localX: cursor * this.slotSpacing,
          dnaBase: FLANK_BASES[(i * 7 + index * 3) % 4],
          kind: "flank",
          grnaIndex: -1,
          matched: false,
          lockFlash: 0,
          repaired: false
        });
        cursor++;
      }
      this.targetSlotStartIdx = cursor;
      for (let i = 0; i < 20; i++) {
        const isMut = mutatedSet.has(i);
        this.slots.push({
          slotIndex: cursor,
          localX: cursor * this.slotSpacing,
          dnaBase: this.stage.sequence20[i],
          kind: isMut ? "mutated" : "scaffold",
          grnaIndex: i,
          matched: !isMut,
          // Conserved scaffold bases are pre-primed; mutated loci need player lock!
          lockFlash: 0,
          repaired: false
        });
        cursor++;
      }
      this.pamStartIdx = cursor;
      for (let i = 0; i < 3; i++) {
        this.slots.push({
          slotIndex: cursor,
          localX: cursor * this.slotSpacing,
          dnaBase: this.stage.pamTag[i],
          kind: "pam",
          grnaIndex: -1,
          matched: false,
          lockFlash: 0,
          repaired: false
        });
        cursor++;
      }
      for (let i = 0; i < flankAfter; i++) {
        this.slots.push({
          slotIndex: cursor,
          localX: cursor * this.slotSpacing,
          dnaBase: FLANK_BASES[(i * 5 + index * 2 + 1) % 4],
          kind: "flank",
          grnaIndex: -1,
          matched: false,
          lockFlash: 0,
          repaired: false
        });
        cursor++;
      }
      this.strandPeriodPx = cursor * this.slotSpacing;
      const firstTargetLocalX = this.targetSlotStartIdx * this.slotSpacing;
      this.strandOffsetX = isTitlePreview ? this.viewW * 0.2 - firstTargetLocalX : this.reticleX + this.viewW * 0.14 - firstTargetLocalX;
      this.blockerSpawnTimer = this.stage.blockerInterval > 0 ? Math.max(3.5, this.stage.blockerInterval * 0.7) : 999;
      this.triggerEnergyWave(this.reticleX, 16722589, 1);
    }
    getSlotWorldX(slot) {
      let x = slot.localX + this.strandOffsetX;
      while (x < -this.slotSpacing * 6) x += this.strandPeriodPx;
      while (x > this.strandPeriodPx - this.slotSpacing * 6) x -= this.strandPeriodPx;
      return x;
    }
    getNextUnmatchedSlot() {
      for (let i = this.targetSlotStartIdx; i < this.targetSlotStartIdx + 20; i++) {
        const s = this.slots[i];
        if (s && s.kind === "mutated" && !s.matched) {
          return s;
        }
      }
      return null;
    }
    isAllMatched() {
      return this.getNextUnmatchedSlot() === null;
    }
    getPamCenterWorldX() {
      const midPam = this.slots[this.pamStartIdx + 1];
      return midPam ? this.getSlotWorldX(midPam) : -999;
    }
    isPamAligned() {
      const pamX = this.getPamCenterWorldX();
      return Math.abs(pamX - this.reticleX) <= this.reticleHalfW;
    }
    getActiveBlockers() {
      return this.blockers.filter((b) => b.alive);
    }
    inputBase(rnaBase) {
      if (this.phase !== "playing") return;
      sound.unlockAndStartBgm();
      const nextSlot = this.getNextUnmatchedSlot();
      if (!nextSlot) {
        this.showToast("GUIDE-RNA LOCKED \u2014 FIRE CAS9 AT PAM TAG!", "pam-ready", 1.4);
        sound.playUi();
        return;
      }
      if (rnaMatchesDna(rnaBase, nextSlot.dnaBase)) {
        nextSlot.matched = true;
        nextSlot.lockFlash = 1;
        this.combo++;
        this.maxCombo = Math.max(this.maxCombo, this.combo);
        this.score += 120 + this.combo * 25;
        this.magentaSurge = Math.min(1.4, this.magentaSurge + 0.45);
        sound.playLock(this.combo);
        const targetX = this.getSlotWorldX(nextSlot);
        this.projectiles.push({
          startX: this.viewW * 0.32,
          startY: this.viewH - 72,
          targetSlotIndex: nextSlot.slotIndex,
          rnaBase,
          color: getDnaBaseColor(nextSlot.dnaBase),
          t: 0,
          duration: 0.22 / this.gear.lockAnimSpeed
        });
        this.triggerEnergyWave(targetX, 16722589, 0.85);
        this.spawnBurst(targetX, this.helixY, 61695, 10);
        if (this.isAllMatched()) {
          this.showToast("GUIDE-RNA COMPLETE! ALIGN PAM (NGG) & CUT!", "pam-ready", 2.4);
          sound.playPamPing();
          this.triggerEnergyWave(targetX, 65446, 1.15);
        }
      } else {
        this.combo = 0;
        sound.playOffTarget();
        this.screenShake = 0.22;
        if (this.shields > 0) {
          this.shields--;
          this.showToast("MISMATCH ABSORBED BY SHIELDED PROBE!", "normal", 1.6);
          this.spawnBurst(this.reticleX, this.helixY, 61695, 14);
        } else {
          this.purity = Math.max(0, this.purity - 5);
          this.damageFlash = 0.35;
          const expected = dnaToRnaComplement(nextSlot.dnaBase);
          this.showToast(`BASE MISMATCH! DNA ${nextSlot.dnaBase} PAIRS WITH ${expected}`, "alert", 1.7);
          this.checkPurityFailure();
        }
      }
      this.emitHud();
    }
    triggerCutOrSplice() {
      sound.unlockAndStartBgm();
      if (this.phase === "splicing") {
        this.completeSplice();
        return;
      }
      if (this.phase !== "playing") return;
      const activeBlockers = this.getActiveBlockers();
      if (activeBlockers.length > 0 && activeBlockers.some((b) => Math.abs(b.x - this.reticleX) < 170)) {
        if (this.shields > 0) {
          this.shields--;
          for (const b of activeBlockers) {
            this.shatterBlocker(b);
          }
          this.showToast("SHIELDED PROBE DEFLECTED VIRAL BLOCKER!", "normal", 1.6);
          this.emitHud();
          return;
        }
        sound.playBlockerLatch();
        this.screenShake = 0.28;
        this.showToast("SITE SHIELDED BY VIRAL BLOCKER! PULSE CLEAR (E)", "alert", 1.8);
        this.emitHud();
        return;
      }
      this.cas9CutAnim = 1;
      if (this.isAllMatched() && this.isPamAligned()) {
        sound.playCut();
        this.phase = "splicing";
        this.spliceTimer = this.spliceDuration;
        this.cutGapWidth = 76;
        this.score += 500 + this.combo * 40;
        this.magentaSurge = 1.6;
        this.screenShake = 0.25;
        this.triggerEnergyWave(this.reticleX, 16722589, 1.5);
        this.spawnBurst(this.reticleX, this.helixY, 16722589, 22);
        this.spawnBurst(this.reticleX, this.helixY, 61695, 18);
        this.spawnCallout(this.reticleX, this.helixY - 82, "CLEAN CAS9 CUT!", "#00f0ff");
        this.showToast("DOUBLE-STRAND BREAK CLEAN! INSERT REPAIR TEMPLATE (SPACE)", "splice-ready", 3.5);
        this.repairSprite.setVisible(true);
        this.repairSprite.setPosition(this.reticleX, this.helixY - 125);
        this.repairSprite.setAlpha(1);
      } else {
        sound.playOffTarget();
        this.combo = 0;
        this.screenShake = 0.42;
        if (this.shields > 0) {
          this.shields--;
          this.showToast("OFF-TARGET SLIP BLOCKED BY SHIELDED PROBE!", "normal", 1.8);
          this.spawnCallout(this.reticleX, this.helixY - 76, "SHIELDED!", "#00f0ff");
          this.spawnBurst(this.reticleX, this.helixY, 61695, 16);
        } else {
          this.offTargetCuts++;
          this.purity = Math.max(0, this.purity - 18);
          this.damageFlash = 0.65;
          const reason = !this.isAllMatched() ? "GUIDE-RNA INCOMPLETE" : "PAM TAG NOT ALIGNED";
          this.showToast(`OFF-TARGET CUT! (${reason}) -18% PURITY`, "alert", 2);
          this.spawnCallout(this.reticleX, this.helixY - 76, "OFF-TARGET CUT!", "#ff3b5c");
          this.spawnBurst(this.reticleX, this.helixY, 16726876, 22);
          this.checkPurityFailure();
        }
      }
      this.emitHud();
    }
    completeSplice() {
      if (this.phase !== "splicing") return;
      sound.playRepair();
      sound.playApplause();
      this.phase = "stage_clear";
      this.stageClearTimer = 2;
      this.genesRepaired++;
      this.cutGapWidth = 0;
      for (let i = this.targetSlotStartIdx; i < this.targetSlotStartIdx + 20; i++) {
        if (this.slots[i]) {
          this.slots[i].repaired = true;
          this.slots[i].lockFlash = 1;
        }
      }
      const timingBonus = Math.round(Math.max(100, this.spliceTimer / this.spliceDuration * 350));
      this.score += 800 + timingBonus + this.combo * 50;
      this.purity = Math.min(100, this.purity + 4);
      this.magentaSurge = 2;
      this.repairSprite.setPosition(this.reticleX, this.helixY);
      this.triggerEnergyWave(this.reticleX, 65446, 1.8);
      this.triggerEnergyWave(this.reticleX, 16722589, 1.6);
      this.spawnBurst(this.reticleX, this.helixY, 65446, 30);
      this.spawnBurst(this.reticleX, this.helixY, 16722589, 24);
      this.spawnBurst(this.reticleX, this.helixY, 61695, 22);
      for (let i = 0; i < 4; i++) {
        this.particles.push({
          x: this.reticleX + import_phaser.default.Math.Between(-90, 90),
          y: this.helixY + import_phaser.default.Math.Between(-60, 60),
          vx: 0,
          vy: -12,
          life: 0.9 + i * 0.15,
          maxLife: 0.9 + i * 0.15,
          size: 16 + i * 10,
          color: i % 2 === 0 ? 65446 : 16722589,
          ring: true
        });
      }
      this.spawnCallout(this.reticleX, this.helixY - 96, "CLEAN SPLICE!", "#00ffa6");
      this.spawnCallout(this.reticleX + 40, this.helixY - 56, "CELLULAR APPLAUSE!", "#ff6ec0");
      this.showToast(`GENE ${this.stage.code} REPAIRED! CELLULAR APPLAUSE!`, "splice-ready", 2);
      this.clearBlockers();
      this.emitHud();
    }
    triggerPulseClear() {
      if (this.phase !== "playing") return;
      sound.unlockAndStartBgm();
      const active = this.getActiveBlockers();
      if (active.length === 0) {
        sound.playUi();
        return;
      }
      active.sort((a, b) => Math.abs(a.x - this.reticleX) - Math.abs(b.x - this.reticleX));
      this.damageBlocker(active[0]);
    }
    damageBlocker(blk) {
      if (!blk.alive) return;
      blk.hp -= 1;
      blk.hitFlash = 1;
      this.spawnBurst(blk.x, blk.y, 61695, 12);
      if (blk.hp <= 0) {
        this.shatterBlocker(blk);
      } else {
        sound.playBlockerLatch();
        this.showToast("VIRAL BLOCKER CRACKED \u2014 PULSE AGAIN!", "normal", 1.2);
      }
      this.emitHud();
    }
    shatterBlocker(blk) {
      if (!blk.alive) return;
      blk.alive = false;
      this.blockersCleared++;
      this.score += 220;
      sound.playBlockerClear();
      this.spawnBurst(blk.x, blk.y, 16756768, 20);
      this.spawnBurst(blk.x, blk.y, 16722589, 14);
      this.spawnCallout(blk.x, blk.y - 36, "BLOCKER CLEARED +220", "#ffb020");
      const spr = this.blockerSprites.get(blk.id);
      if (spr) {
        spr.destroy();
        this.blockerSprites.delete(blk.id);
      }
    }
    clearBlockers() {
      for (const spr of this.blockerSprites.values()) {
        spr.destroy();
      }
      this.blockerSprites.clear();
      this.blockers = [];
    }
    spawnViralBlocker() {
      if (this.getActiveBlockers().length >= this.stage.maxBlockers) return;
      const attachSlot = this.slots[this.pamStartIdx] ?? this.slots[this.targetSlotStartIdx + 10];
      if (!attachSlot) return;
      const worldX = this.getSlotWorldX(attachSlot);
      if (this.shields > 0 && Math.abs(worldX - this.reticleX) < 340) {
        this.shields--;
        this.blockersCleared++;
        this.score += 180;
        sound.playBlockerClear();
        this.spawnBurst(worldX, this.helixY, 61695, 18);
        this.spawnCallout(worldX, this.helixY - 60, "PROBE DEFLECTED BLOCKER!", "#00f0ff");
        this.emitHud();
        return;
      }
      const id = this.nextBlockerId++;
      const hp = this.gear.blockerHitsToClear;
      const blk = {
        id,
        localX: attachSlot.localX + import_phaser.default.Math.Between(-24, 24),
        x: worldX,
        y: this.helixY - 190,
        latchProgress: 0,
        hp,
        maxHp: hp,
        hitFlash: 0,
        alive: true
      };
      this.blockers.push(blk);
      const spr = this.add.image(blk.x, blk.y, "viral_blocker");
      spr.setDepth(20);
      spr.setScale(this.viewH < 500 ? 0.34 : 0.42);
      this.blockerSprites.set(id, spr);
      sound.playBlockerLatch();
      this.showToast("VIRAL DEFENSE BLOCKER DETECTED! PRESS E OR TAP TO CLEAR", "alert", 2.2);
      this.emitHud();
    }
    checkPurityFailure() {
      if (this.purity <= 0 && this.phase !== "gameover") {
        this.purity = 0;
        this.finishRun(false);
      }
    }
    finishRun(victory) {
      this.phase = "gameover";
      this.clearBlockers();
      this.repairSprite.setVisible(false);
      const { rank } = computePurityRank(this.purity, this.offTargetCuts, victory);
      const stats = {
        score: Math.round(this.score),
        purity: Math.round(this.purity),
        combo: this.combo,
        maxCombo: this.maxCombo,
        stageIndex: this.stageIndex,
        totalStages: GENE_STAGES.length,
        genesRepaired: this.genesRepaired,
        offTargetCuts: this.offTargetCuts,
        blockersCleared: this.blockersCleared,
        shieldsRemaining: this.shields,
        gear: this.gearId,
        victory,
        rank
      };
      if (victory) {
        sound.playApplause();
      }
      this.emitHud();
      this.callbacks.onGameOver(stats);
    }
    showToast(text, tone, duration) {
      this.statusToast = text;
      this.statusToastTone = tone;
      this.statusToastTimer = duration;
    }
    triggerEnergyWave(x, color, intensity) {
      this.energyWaves.push({
        x,
        radius: 12,
        speed: 520,
        intensity,
        color
      });
    }
    spawnBurst(x, y, color, count) {
      for (let i = 0; i < count; i++) {
        const ang = Math.PI * 2 * i / count + import_phaser.default.Math.FloatBetween(-0.25, 0.25);
        const spd = import_phaser.default.Math.FloatBetween(65, 240);
        const life = import_phaser.default.Math.FloatBetween(0.35, 0.75);
        this.particles.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          life,
          maxLife: life,
          size: import_phaser.default.Math.FloatBetween(3, 7),
          color
        });
      }
    }
    spawnCallout(x, y, msg, color) {
      const txt = this.add.text(x, y, msg, {
        fontFamily: "ChakraPetch, sans-serif",
        fontSize: "18px",
        fontStyle: "bold",
        color,
        stroke: "#03121c",
        strokeThickness: 5
      });
      txt.setOrigin(0.5, 0.5);
      txt.setDepth(30);
      this.callouts.push({
        text: txt,
        vy: -42,
        life: 1.25,
        maxLife: 1.25
      });
    }
    update(_time, delta) {
      const dt = Math.min(0.05, delta / 1e3);
      this.pollGamepad();
      this.stepSimulation(dt);
      this.renderScene();
    }
    /** Deterministic simulation step usable by both Phaser update() and window.game.sim() */
    stepSimulation(dt) {
      if (this.phase === "paused") return;
      this.simTime += dt;
      this.magentaSurge = Math.max(0, this.magentaSurge - dt * 1.15);
      this.screenShake = Math.max(0, this.screenShake - dt * 1.8);
      this.damageFlash = Math.max(0, this.damageFlash - dt * 1.4);
      this.cas9CutAnim = Math.max(0, this.cas9CutAnim - dt * 3.4);
      if (this.statusToastTimer > 0) {
        this.statusToastTimer = Math.max(0, this.statusToastTimer - dt);
      }
      if (this.bgTile) {
        const bgSpeed = this.phase === "title" ? 18 : this.stage.scrollSpeed * 0.22;
        this.bgTile.tilePositionX += bgSpeed * dt;
      }
      if (this.phase === "title") {
        this.strandOffsetX -= 46 * dt;
      } else if (this.phase === "playing") {
        this.strandOffsetX -= this.stage.scrollSpeed * dt;
        const aligned = this.isPamAligned();
        if (aligned && !this.pamWasAligned && this.isAllMatched()) {
          sound.playPamPing();
          this.triggerEnergyWave(this.reticleX, 16756768, 1);
        }
        this.pamWasAligned = aligned;
        this.blockerSpawnTimer -= dt;
        if (this.blockerSpawnTimer <= 0 && this.stage.blockerInterval > 0) {
          this.blockerSpawnTimer = this.stage.blockerInterval;
          this.spawnViralBlocker();
        }
      } else if (this.phase === "splicing") {
        const targetY = this.helixY - 58;
        this.repairSprite.y = import_phaser.default.Math.Linear(this.repairSprite.y, targetY, Math.min(1, dt * 7));
        this.repairSprite.x = this.reticleX;
        this.spliceTimer -= dt;
        if (this.spliceTimer <= 0) {
          this.completeSplice();
        }
      } else if (this.phase === "stage_clear") {
        this.strandOffsetX -= this.stage.scrollSpeed * 1.45 * dt;
        this.repairSprite.setAlpha(Math.max(0, this.repairSprite.alpha - dt * 1.8));
        this.stageClearTimer -= dt;
        if (this.stageClearTimer <= 0) {
          if (this.stageIndex + 1 < GENE_STAGES.length) {
            this.phase = "playing";
            this.loadStage(this.stageIndex + 1, false);
            this.showToast(`NEXT TARGET: ${this.stage.name}`, "normal", 2);
            this.emitHud();
          } else {
            this.finishRun(true);
          }
        }
      }
      if (this.strandOffsetX < -this.strandPeriodPx) {
        this.strandOffsetX += this.strandPeriodPx;
      }
      for (const s of this.slots) {
        if (s.lockFlash > 0) {
          s.lockFlash = Math.max(0, s.lockFlash - dt * 2.4);
        }
      }
      for (const blk of this.blockers) {
        if (!blk.alive) continue;
        blk.latchProgress = Math.min(1, blk.latchProgress + dt * 2.2);
        blk.hitFlash = Math.max(0, blk.hitFlash - dt * 4);
        let bx = blk.localX + this.strandOffsetX;
        while (bx < -this.slotSpacing * 6) bx += this.strandPeriodPx;
        while (bx > this.strandPeriodPx - this.slotSpacing * 6) bx -= this.strandPeriodPx;
        blk.x = bx;
        const bob = Math.sin(this.simTime * 5 + blk.id) * 6;
        blk.y = import_phaser.default.Math.Linear(this.helixY - 190, this.helixY + bob, blk.latchProgress);
        const spr = this.blockerSprites.get(blk.id);
        if (spr) {
          spr.setPosition(blk.x, blk.y);
          spr.setRotation(Math.sin(this.simTime * 3 + blk.id) * 0.14);
          if (blk.hitFlash > 0.1) {
            spr.setTint(16777215).setTintMode(import_phaser.default.TintModes.FILL);
          } else {
            spr.clearTint().setTintMode(import_phaser.default.TintModes.MULTIPLY);
          }
        }
      }
      for (let i = this.projectiles.length - 1; i >= 0; i--) {
        const p = this.projectiles[i];
        p.t += dt / p.duration;
        if (p.t >= 1) {
          this.projectiles.splice(i, 1);
        }
      }
      for (let i = this.energyWaves.length - 1; i >= 0; i--) {
        const w = this.energyWaves[i];
        w.radius += w.speed * dt;
        w.intensity -= dt * 1.25;
        if (w.intensity <= 0) {
          this.energyWaves.splice(i, 1);
        }
      }
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const pt = this.particles[i];
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.life -= dt;
        if (pt.life <= 0) {
          this.particles.splice(i, 1);
        }
      }
      for (let i = this.callouts.length - 1; i >= 0; i--) {
        const c = this.callouts[i];
        c.life -= dt;
        c.text.y += c.vy * dt;
        c.text.setAlpha(import_phaser.default.Math.Clamp(c.life / (c.maxLife * 0.5), 0, 1));
        if (c.life <= 0) {
          c.text.destroy();
          this.callouts.splice(i, 1);
        }
      }
      this.hudEmitAccum += dt;
      if (this.hudEmitAccum >= 0.08) {
        this.hudEmitAccum = 0;
        if (this.phase === "playing" || this.phase === "splicing" || this.phase === "stage_clear") {
          this.emitHud();
        }
      }
    }
    renderScene() {
      this.helixGfx.clear();
      this.fxGfx.clear();
      const shakeX = this.screenShake > 0 ? import_phaser.default.Math.FloatBetween(-6, 6) * this.screenShake : 0;
      const shakeY = this.screenShake > 0 ? import_phaser.default.Math.FloatBetween(-6, 6) * this.screenShake : 0;
      const baseY = this.helixY + shakeY;
      const allMatched = this.isAllMatched();
      const pamAligned = this.isPamAligned();
      const readyToCut = this.phase === "playing" && allMatched && pamAligned;
      const reticleColor = this.phase === "splicing" ? 65446 : readyToCut ? 16756768 : allMatched ? 16722589 : 61695;
      if (this.phase !== "title") {
        const rx = this.reticleX - this.reticleHalfW + shakeX;
        const rw = this.reticleHalfW * 2;
        const rh = this.helixAmp * 2 + 54;
        const ry = baseY - rh * 0.5;
        this.helixGfx.fillStyle(reticleColor, readyToCut ? 0.16 : 0.07);
        this.helixGfx.fillRoundedRect(rx, ry, rw, rh, 14);
        this.helixGfx.lineStyle(readyToCut ? 3 : 2, reticleColor, readyToCut ? 0.95 : 0.5);
        this.helixGfx.strokeRoundedRect(rx, ry, rw, rh, 14);
        this.helixGfx.lineStyle(1.5, reticleColor, 0.45);
        this.helixGfx.beginPath();
        this.helixGfx.moveTo(this.reticleX + shakeX, ry - 12);
        this.helixGfx.lineTo(this.reticleX + shakeX, ry + rh + 12);
        this.helixGfx.strokePath();
      }
      const waveFreq = 0.0115;
      const twistPhase = this.simTime * 2.1;
      const stepX = 12;
      const pulseWavePos = this.simTime * 320 % (this.viewW + 260) - 130;
      const drawBackbone = (phaseOffset, coreColor, glowColor) => {
        const magentaPulse = 0.38 + 0.25 * Math.sin(this.simTime * 4.5) + this.magentaSurge * 0.35;
        this.helixGfx.lineStyle(13 + this.magentaSurge * 6, 16722589, Math.min(0.65, magentaPulse * 0.42));
        this.helixGfx.beginPath();
        let started = false;
        for (let x = -20; x <= this.viewW + 20; x += stepX) {
          if (this.cutGapWidth > 0 && Math.abs(x - this.reticleX) < this.cutGapWidth * 0.5) {
            started = false;
            continue;
          }
          const y = baseY + Math.sin(x * waveFreq + twistPhase + phaseOffset) * this.helixAmp;
          if (!started) {
            this.helixGfx.moveTo(x + shakeX, y);
            started = true;
          } else {
            this.helixGfx.lineTo(x + shakeX, y);
          }
        }
        this.helixGfx.strokePath();
        this.helixGfx.lineStyle(5, glowColor, 0.9);
        this.helixGfx.beginPath();
        started = false;
        for (let x = -20; x <= this.viewW + 20; x += stepX) {
          if (this.cutGapWidth > 0 && Math.abs(x - this.reticleX) < this.cutGapWidth * 0.5) {
            started = false;
            continue;
          }
          const y = baseY + Math.sin(x * waveFreq + twistPhase + phaseOffset) * this.helixAmp;
          if (!started) {
            this.helixGfx.moveTo(x + shakeX, y);
            started = true;
          } else {
            this.helixGfx.lineTo(x + shakeX, y);
          }
        }
        this.helixGfx.strokePath();
        this.helixGfx.lineStyle(2.2, coreColor, 0.95);
        this.helixGfx.beginPath();
        started = false;
        for (let x = -20; x <= this.viewW + 20; x += stepX) {
          if (this.cutGapWidth > 0 && Math.abs(x - this.reticleX) < this.cutGapWidth * 0.5) {
            started = false;
            continue;
          }
          const y = baseY + Math.sin(x * waveFreq + twistPhase + phaseOffset) * this.helixAmp;
          if (!started) {
            this.helixGfx.moveTo(x + shakeX, y);
            started = true;
          } else {
            this.helixGfx.lineTo(x + shakeX, y);
          }
        }
        this.helixGfx.strokePath();
      };
      const nextUnmatched = this.getNextUnmatchedSlot();
      let poolIdx = 0;
      for (const slot of this.slots) {
        const wx = this.getSlotWorldX(slot);
        if (wx < -40 || wx > this.viewW + 40) continue;
        if (this.cutGapWidth > 0 && Math.abs(wx - this.reticleX) < this.cutGapWidth * 0.55) continue;
        const s1 = Math.sin(wx * waveFreq + twistPhase);
        const s2 = Math.sin(wx * waveFreq + twistPhase + Math.PI);
        const yTop = baseY + s1 * this.helixAmp;
        const yBot = baseY + s2 * this.helixAmp;
        const isActiveTarget = nextUnmatched && slot.slotIndex === nextUnmatched.slotIndex && this.phase === "playing";
        const isMutatedPending = slot.kind === "mutated" && !slot.matched;
        const isPam = slot.kind === "pam";
        const isLockedTarget = slot.kind === "mutated" && slot.matched;
        const pulseDist = Math.abs(wx - pulseWavePos);
        const localPulse = Math.max(0, 1 - pulseDist / 160);
        let rungColor = 1994632;
        let rungAlpha = 0.55 + localPulse * 0.35;
        let rungWidth = 2.5;
        if (slot.repaired) {
          rungColor = 65446;
          rungAlpha = 0.95;
          rungWidth = 4;
        } else if (isPam) {
          rungColor = 16756768;
          rungAlpha = 0.95;
          rungWidth = 4;
        } else if (isActiveTarget) {
          rungColor = 16722589;
          rungAlpha = 1;
          rungWidth = 5;
        } else if (isMutatedPending) {
          rungColor = 16722589;
          rungAlpha = 0.85;
          rungWidth = 3.5;
        } else if (isLockedTarget) {
          rungColor = 61695;
          rungAlpha = 0.95;
          rungWidth = 4;
        } else if (slot.kind === "scaffold") {
          rungColor = 51416;
          rungAlpha = 0.65;
          rungWidth = 3;
        }
        this.helixGfx.lineStyle(rungWidth, rungColor, rungAlpha);
        this.helixGfx.beginPath();
        this.helixGfx.moveTo(wx + shakeX, yTop);
        this.helixGfx.lineTo(wx + shakeX, yBot);
        this.helixGfx.strokePath();
        const showBadge = slot.kind === "mutated" || slot.kind === "pam" || slot.kind === "scaffold" && this.phase !== "title";
        if (showBadge && poolIdx < this.baseLabelPool.length) {
          const badgeR = isActiveTarget ? 18 : isMutatedPending || isPam ? 15 : 11;
          const fillCol = slot.repaired ? 410164 : isPam ? 4664580 : isMutatedPending ? 5179954 : isLockedTarget ? 408906 : 468019;
          const strokeCol = slot.repaired ? 65446 : isPam ? 16756768 : isActiveTarget ? 16777215 : isMutatedPending ? 16722589 : isLockedTarget ? 61695 : 1862016;
          if (isActiveTarget || slot.lockFlash > 0.05) {
            const haloR = badgeR + 6 + Math.sin(this.simTime * 10) * 2.5 + slot.lockFlash * 10;
            this.helixGfx.lineStyle(2.5, isActiveTarget ? 16722589 : 65446, 0.85);
            this.helixGfx.strokeCircle(wx + shakeX, baseY, haloR);
          }
          this.helixGfx.fillStyle(fillCol, 0.94);
          this.helixGfx.fillCircle(wx + shakeX, baseY, badgeR);
          this.helixGfx.lineStyle(isActiveTarget ? 2.5 : 1.8, strokeCol, 1);
          this.helixGfx.strokeCircle(wx + shakeX, baseY, badgeR);
          const lbl = this.baseLabelPool[poolIdx++];
          lbl.setVisible(true);
          lbl.setPosition(wx + shakeX, baseY);
          lbl.setText(slot.dnaBase);
          lbl.setFontSize(isActiveTarget ? "19px" : isMutatedPending || isPam ? "16px" : "12px");
          lbl.setColor(
            slot.repaired ? "#a8ffe0" : isPam ? "#ffe39b" : isActiveTarget ? "#ffffff" : isMutatedPending ? "#ff9dd5" : isLockedTarget ? "#7ef7ff" : "#6ea8bc"
          );
          if (isActiveTarget) {
            const arrowY = baseY - this.helixAmp - 26 + Math.sin(this.simTime * 9) * 4;
            this.fxGfx.fillStyle(16722589, 1);
            this.fxGfx.fillTriangle(
              wx + shakeX,
              arrowY + 11,
              wx + shakeX - 8,
              arrowY - 3,
              wx + shakeX + 8,
              arrowY - 3
            );
          }
        }
      }
      for (let i = poolIdx; i < this.baseLabelPool.length; i++) {
        this.baseLabelPool[i].setVisible(false);
      }
      drawBackbone(0, 12123135, 61695);
      drawBackbone(Math.PI, 16754392, 16722589);
      const pamCenterX = this.getPamCenterWorldX();
      if (this.phase !== "title" && pamCenterX > 40 && pamCenterX < this.viewW - 40) {
        this.pamBracketLabel.setVisible(true);
        this.pamBracketLabel.setText(`PAM \u2022 ${this.stage.pamTag.join("")}`);
        this.pamBracketLabel.setPosition(pamCenterX + shakeX, baseY - this.helixAmp - 18);
      } else {
        this.pamBracketLabel.setVisible(false);
      }
      const cas9IdleY = baseY - this.helixAmp - (this.viewH < 500 ? 38 : 66) + Math.sin(this.simTime * 3.2) * 5;
      const swoopOffset = this.cas9CutAnim > 0 ? Math.sin(this.cas9CutAnim * Math.PI) * (this.helixAmp + 32) : 0;
      this.cas9Sprite.setPosition(this.reticleX + shakeX, cas9IdleY + swoopOffset);
      this.cas9Sprite.setRotation(this.cas9CutAnim > 0 ? Math.sin(this.cas9CutAnim * Math.PI) * -0.18 : 0);
      this.cas9Sprite.setVisible(this.phase !== "title");
      this.reticleHintLabel.setVisible(this.phase !== "title");
      if (this.cas9CutAnim > 0.25) {
        this.fxGfx.lineStyle(6 * this.cas9CutAnim, 16722589, this.cas9CutAnim);
        this.fxGfx.beginPath();
        this.fxGfx.moveTo(this.reticleX + shakeX, baseY - this.helixAmp - 30);
        this.fxGfx.lineTo(this.reticleX + shakeX, baseY + this.helixAmp + 30);
        this.fxGfx.strokePath();
        this.fxGfx.lineStyle(2.5 * this.cas9CutAnim, 16777215, this.cas9CutAnim);
        this.fxGfx.beginPath();
        this.fxGfx.moveTo(this.reticleX + shakeX, baseY - this.helixAmp - 30);
        this.fxGfx.lineTo(this.reticleX + shakeX, baseY + this.helixAmp + 30);
        this.fxGfx.strokePath();
      }
      for (const p of this.projectiles) {
        const slot = this.slots[p.targetSlotIndex];
        const tx = slot ? this.getSlotWorldX(slot) : this.reticleX;
        const ease = 1 - Math.pow(1 - p.t, 3);
        const cx = import_phaser.default.Math.Linear(p.startX, tx, ease);
        const cy = import_phaser.default.Math.Linear(p.startY, baseY, ease);
        this.fxGfx.lineStyle(3, p.color, 0.7);
        this.fxGfx.beginPath();
        this.fxGfx.moveTo(p.startX, p.startY);
        this.fxGfx.lineTo(cx, cy);
        this.fxGfx.strokePath();
        this.fxGfx.fillStyle(16777215, 1);
        this.fxGfx.fillCircle(cx, cy, 7);
        this.fxGfx.lineStyle(3, p.color, 1);
        this.fxGfx.strokeCircle(cx, cy, 11);
      }
      for (const w of this.energyWaves) {
        this.fxGfx.lineStyle(3, w.color, import_phaser.default.Math.Clamp(w.intensity * 0.7, 0, 0.9));
        this.fxGfx.strokeCircle(w.x + shakeX, baseY, w.radius);
      }
      for (const pt of this.particles) {
        const alpha = import_phaser.default.Math.Clamp(pt.life / pt.maxLife, 0, 1);
        if (pt.ring) {
          const expand = (1 - alpha) * 44;
          this.fxGfx.lineStyle(2.5, pt.color, alpha * 0.85);
          this.fxGfx.strokeCircle(pt.x, pt.y, pt.size + expand);
        } else {
          this.fxGfx.fillStyle(pt.color, alpha);
          this.fxGfx.fillCircle(pt.x, pt.y, pt.size * alpha);
        }
      }
      for (const blk of this.blockers) {
        if (!blk.alive) continue;
        const pulseR = 38 + Math.sin(this.simTime * 8) * 5;
        this.fxGfx.lineStyle(2.5, 16756768, 0.75);
        this.fxGfx.strokeCircle(blk.x, blk.y, pulseR);
      }
      if (this.damageFlash > 0) {
        this.fxGfx.fillStyle(16720452, this.damageFlash * 0.22);
        this.fxGfx.fillRect(0, 0, this.viewW, this.viewH);
      }
    }
    pollGamepad() {
      const pads = navigator.getGamepads?.();
      if (!pads) return;
      const pad = pads[0];
      if (!pad) return;
      const pressedNow = pad.buttons.map((b) => b.pressed);
      const justPressed = (idx) => Boolean(pressedNow[idx] && !this.prevGamepadButtons[idx]);
      if (this.phase === "title") {
        if (justPressed(0) || justPressed(9)) {
          this.startRun(this.gearId);
        }
      } else if (this.phase === "playing" || this.phase === "splicing") {
        if (justPressed(0)) this.inputBase("A");
        if (justPressed(1)) this.inputBase("U");
        if (justPressed(2)) this.inputBase("C");
        if (justPressed(3)) this.inputBase("G");
        if (justPressed(5) || justPressed(7)) this.triggerCutOrSplice();
        if (justPressed(4) || justPressed(6)) this.triggerPulseClear();
        if (justPressed(9)) this.setPaused(true);
      } else if (this.phase === "paused" && justPressed(9)) {
        this.setPaused(false);
      }
      this.prevGamepadButtons = pressedNow;
    }
    getHudSnapshot() {
      const nextSlot = this.getNextUnmatchedSlot();
      const allMatched = nextSlot === null;
      const pamAligned = this.isPamAligned();
      const hasBlocker = this.getActiveBlockers().length > 0;
      let matchedCount = 0;
      const requiredCount = this.stage.mutatedIndices.length;
      const grnaCells = [];
      for (let i = this.targetSlotStartIdx; i < this.targetSlotStartIdx + 20; i++) {
        const s = this.slots[i];
        if (!s) continue;
        if (s.kind === "mutated" && s.matched) matchedCount++;
        grnaCells.push({
          base: s.dnaBase,
          kind: s.kind === "mutated" ? "mutated" : "scaffold",
          matched: s.matched,
          active: Boolean(nextSlot && nextSlot.slotIndex === s.slotIndex)
        });
      }
      let statusText = "MATCH COMPLEMENTARY GUIDE-RNA BASES (A\u2194U, C\u2194G)";
      let statusTone = "normal";
      if (this.statusToastTimer > 0 && this.statusToast) {
        statusText = this.statusToast;
        statusTone = this.statusToastTone;
      } else if (this.phase === "splicing") {
        statusText = "CLEAN BREAK! PRESS SPACE OR TAP TO SPLICE REPAIR TEMPLATE!";
        statusTone = "splice-ready";
      } else if (hasBlocker) {
        statusText = "VIRAL BLOCKER SHIELDING STRAND \u2014 PRESS E OR TAP TO CLEAR!";
        statusTone = "alert";
      } else if (allMatched && pamAligned) {
        statusText = "PAM TAG (NGG) LOCKED IN RETICLE \u2014 FIRE CAS9 CUT NOW!";
        statusTone = "pam-ready";
      } else if (allMatched) {
        statusText = "GUIDE-RNA LOCKED \u2014 WAIT FOR GOLDEN PAM (NGG) IN RETICLE";
        statusTone = "pam-ready";
      } else if (nextSlot) {
        statusText = `NEXT MUTATED BASE: DNA ${nextSlot.dnaBase} \u2192 MATCH WITH ${dnaToRnaComplement(nextSlot.dnaBase)}`;
        statusTone = "normal";
      }
      return {
        phase: this.phase,
        stageIndex: this.stageIndex,
        totalStages: GENE_STAGES.length,
        geneCode: this.stage.code,
        geneName: this.stage.name,
        purity: Math.round(this.purity),
        score: Math.round(this.score),
        combo: this.combo,
        shields: this.shields,
        gear: this.gearId,
        grnaCells,
        pamTag: this.stage.pamTag.join(""),
        matchedCount,
        requiredCount,
        nextExpectedRna: nextSlot ? dnaToRnaComplement(nextSlot.dnaBase) : null,
        pamAligned,
        allMatched,
        hasActiveBlocker: hasBlocker,
        statusText,
        statusTone
      };
    }
    emitHud() {
      this.callbacks.onHudUpdate(this.getHudSnapshot());
    }
    getDebugState() {
      const nextSlot = this.getNextUnmatchedSlot();
      const screen = this.phase === "title" ? "title" : this.phase === "gameover" ? "gameover" : "playing";
      return {
        screen,
        phase: this.phase,
        score: Math.round(this.score),
        lives: Math.max(0, Math.ceil(this.purity / 20)),
        purity: Math.round(this.purity),
        combo: this.combo,
        stage: this.stageIndex + 1,
        pamAligned: this.isPamAligned(),
        allMatched: this.isAllMatched(),
        nextExpectedRna: nextSlot ? dnaToRnaComplement(nextSlot.dnaBase) : null,
        activeBlockers: this.getActiveBlockers().length,
        gear: this.gearId,
        player: {
          x: Math.round(this.reticleX),
          y: Math.round(this.helixY)
        }
      };
    }
  };

  // src/ui.ts
  var GameUi = class {
    constructor(handlers) {
      this.handlers = handlers;
      this.isTouchDevice = window.matchMedia?.("(pointer: coarse)").matches ?? false;
      this.applyControlCopy();
      this.bindEvents();
      this.updateMuteLabel();
    }
    handlers;
    titleOverlay = document.getElementById("title-overlay");
    hudOverlay = document.getElementById("hud-overlay");
    pauseOverlay = document.getElementById("pause-overlay");
    gameoverOverlay = document.getElementById("gameover-overlay");
    btnStart = document.getElementById("btn-start");
    btnResume = document.getElementById("btn-resume");
    btnRestartPause = document.getElementById("btn-restart-pause");
    btnGearPause = document.getElementById("btn-gear-pause");
    btnPlayAgain = document.getElementById("btn-play-again");
    btnChangeGear = document.getElementById("btn-change-gear");
    btnPause = document.getElementById("btn-pause");
    btnMute = document.getElementById("btn-mute");
    btnCut = document.getElementById("btn-cut");
    btnPulse = document.getElementById("btn-pulse");
    cutMain = document.getElementById("cut-main");
    cutSub = document.getElementById("cut-sub");
    pulseSub = document.getElementById("pulse-sub");
    titleControlsStrip = document.getElementById("title-controls-strip");
    titleBestBadge = document.getElementById("title-best-badge");
    hudStageLabel = document.getElementById("hud-stage-label");
    hudGeneName = document.getElementById("hud-gene-name");
    hudPurityVal = document.getElementById("hud-purity-val");
    hudPurityFill = document.getElementById("hud-purity-fill");
    hudShieldPlate = document.getElementById("hud-shield-plate");
    hudShieldVal = document.getElementById("hud-shield-val");
    hudScoreVal = document.getElementById("hud-score-val");
    hudComboVal = document.getElementById("hud-combo-val");
    hudGrnaCount = document.getElementById("hud-grna-count");
    hudGrnaCells = document.getElementById("hud-grna-cells");
    hudStatusBanner = document.getElementById("hud-status-banner");
    gearCards = Array.from(document.querySelectorAll(".gear-card"));
    baseButtons = Array.from(document.querySelectorAll(".base-btn"));
    isTouchDevice = false;
    applyControlCopy() {
      if (this.isTouchDevice) {
        this.titleControlsStrip.innerHTML = "<span><strong>TAP A / U / C / G</strong> Match Base</span><span><strong>TAP CAS9 CUT</strong> Cut &amp; Splice</span><span><strong>TAP BLOCKER</strong> Clear Viral Shield</span>";
        this.pulseSub.textContent = "TAP BLOCKER";
      } else {
        this.titleControlsStrip.innerHTML = "<span><strong>A / U(T) / C / G</strong> Match Base</span><span><strong>SPACE</strong> Cas9 Cut &amp; Splice</span><span><strong>E / Click</strong> Clear Viral Blocker</span>";
        this.pulseSub.textContent = "KEY E / CLICK";
      }
    }
    bindEvents() {
      this.gearCards.forEach((card) => {
        card.addEventListener("click", () => {
          const gear = card.dataset.gear === "shield" ? "shield" : "booster";
          this.setSelectedGear(gear);
          sound.playUi();
          this.handlers.onSelectGear(gear);
        });
      });
      this.btnStart.addEventListener("click", () => {
        this.handlers.onStartRun();
      });
      this.btnPlayAgain.addEventListener("click", () => {
        this.gameoverOverlay.classList.add("hidden");
        this.handlers.onStartRun();
      });
      this.btnChangeGear.addEventListener("click", () => {
        this.gameoverOverlay.classList.add("hidden");
        this.titleOverlay.classList.remove("hidden");
        this.hudOverlay.classList.add("hidden");
        sound.playUi();
        this.handlers.onReturnToGearLab();
      });
      this.btnPause.addEventListener("click", () => {
        sound.playUi();
        this.handlers.onTogglePause();
      });
      this.btnResume.addEventListener("click", () => {
        sound.playUi();
        this.handlers.onTogglePause();
      });
      this.btnRestartPause.addEventListener("click", () => {
        this.pauseOverlay.classList.add("hidden");
        this.handlers.onStartRun();
      });
      this.btnGearPause.addEventListener("click", () => {
        this.pauseOverlay.classList.add("hidden");
        this.titleOverlay.classList.remove("hidden");
        this.hudOverlay.classList.add("hidden");
        sound.playUi();
        this.handlers.onReturnToGearLab();
      });
      this.btnMute.addEventListener("click", () => {
        sound.toggleMute();
        this.updateMuteLabel();
      });
      window.addEventListener("keydown", (e) => {
        if (e.key.toLowerCase() === "m" && !e.repeat) {
          sound.toggleMute();
          this.updateMuteLabel();
        }
      });
      this.baseButtons.forEach((btn) => {
        const base = btn.dataset.rna;
        btn.addEventListener("pointerdown", (e) => {
          e.preventDefault();
          btn.classList.add("pressed");
          setTimeout(() => btn.classList.remove("pressed"), 100);
          this.handlers.onInputBase(base);
        });
      });
      this.btnCut.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        this.handlers.onCutOrSplice();
      });
      this.btnPulse.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        this.handlers.onPulseClear();
      });
    }
    setReady() {
      this.btnStart.disabled = false;
    }
    setSelectedGear(gear) {
      this.gearCards.forEach((c) => {
        c.classList.toggle("selected", c.dataset.gear === gear);
      });
    }
    updateRecords(save) {
      if (save.bestScore > 0) {
        this.titleBestBadge.textContent = `BEST: ${save.bestScore.toLocaleString()} \u2022 RANK ${save.bestRank ?? "C"}`;
      } else {
        this.titleBestBadge.textContent = "BEST: -- \u2022 RANK --";
      }
    }
    updateMuteLabel() {
      this.btnMute.textContent = sound.isMuted() ? "OFF" : "SFX";
    }
    setPaused(paused) {
      this.pauseOverlay.classList.toggle("hidden", !paused);
    }
    updateHud(snap) {
      const inGame = snap.phase === "playing" || snap.phase === "splicing" || snap.phase === "stage_clear" || snap.phase === "paused";
      this.titleOverlay.classList.toggle("hidden", snap.phase !== "title");
      this.hudOverlay.classList.toggle("hidden", !inGame);
      if (!inGame) return;
      this.hudStageLabel.textContent = `GENE ${snap.stageIndex + 1} / ${snap.totalStages}`;
      this.hudGeneName.textContent = snap.geneName;
      this.hudPurityVal.textContent = `${snap.purity}%`;
      this.hudPurityFill.style.width = `${snap.purity}%`;
      this.hudPurityFill.classList.toggle("low", snap.purity < 40);
      this.hudShieldPlate.classList.toggle("hidden", snap.gear !== "shield");
      this.hudShieldVal.textContent = `${snap.shields}`;
      this.hudScoreVal.textContent = snap.score.toLocaleString();
      this.hudComboVal.textContent = `x${Math.max(1, snap.combo)}`;
      this.hudGrnaCount.textContent = `${snap.matchedCount} / ${snap.requiredCount} LOCKED`;
      const totalCells = snap.grnaCells.length + 1;
      if (this.hudGrnaCells.childElementCount !== totalCells) {
        this.hudGrnaCells.innerHTML = "";
        for (let i = 0; i < totalCells; i++) {
          const div = document.createElement("div");
          div.className = "grna-cell";
          this.hudGrnaCells.appendChild(div);
        }
      }
      for (let i = 0; i < snap.grnaCells.length; i++) {
        const cell = snap.grnaCells[i];
        const el = this.hudGrnaCells.children[i];
        el.textContent = cell.base;
        el.className = "grna-cell";
        if (cell.kind === "mutated") {
          if (cell.matched) {
            el.classList.add("target-locked");
          } else if (cell.active) {
            el.classList.add("target-active");
          } else {
            el.classList.add("target-pending");
          }
        }
      }
      const pamEl = this.hudGrnaCells.children[snap.grnaCells.length];
      pamEl.textContent = snap.pamTag;
      pamEl.className = "grna-cell pam-cell";
      pamEl.style.flex = "2.4 1 0";
      this.hudStatusBanner.textContent = snap.statusText;
      this.hudStatusBanner.className = "status-banner";
      if (snap.statusTone !== "normal") {
        this.hudStatusBanner.classList.add(snap.statusTone);
      }
      this.baseButtons.forEach((btn) => {
        const rna = btn.dataset.rna;
        btn.classList.toggle("hint-glow", snap.phase === "playing" && snap.nextExpectedRna === rna);
      });
      this.btnCut.classList.remove("ready", "splice");
      if (snap.phase === "splicing") {
        this.btnCut.classList.add("splice");
        this.cutMain.textContent = "SPLICE REPAIR!";
        this.cutSub.textContent = this.isTouchDevice ? "TAP TO INSERT" : "PRESS SPACE";
      } else if (snap.allMatched && snap.pamAligned) {
        this.btnCut.classList.add("ready");
        this.cutMain.textContent = "PAM LOCK \u2014 CUT!";
        this.cutSub.textContent = this.isTouchDevice ? "TAP NOW!" : "PRESS SPACE NOW!";
      } else {
        this.cutMain.textContent = "CAS9 CUT";
        this.cutSub.textContent = this.isTouchDevice ? "AT PAM TAG" : "SPACE AT PAM TAG";
      }
      this.btnPulse.classList.toggle("blocker-active", snap.hasActiveBlocker);
    }
    showGameOver(stats) {
      this.hudOverlay.classList.add("hidden");
      this.pauseOverlay.classList.add("hidden");
      this.gameoverOverlay.classList.remove("hidden");
      const { rank, title, summary } = computePurityRank(stats.purity, stats.offTargetCuts, stats.victory);
      document.getElementById("report-kicker").textContent = stats.victory ? "GENETIC PURITY REPORT" : "SEQUENCE ABORTED";
      document.getElementById("report-title").textContent = stats.victory ? "GENOME RESTORED" : "MUTATION CASCADE";
      document.getElementById("report-rank-title").textContent = title;
      document.getElementById("report-summary").textContent = summary;
      document.getElementById("report-rank-letter").textContent = rank;
      const circle = document.getElementById("report-rank-circle");
      const rankColor = rank === "S" ? "#00ffa6" : rank === "A" ? "#00f0ff" : rank === "B" ? "#ffb020" : "#ff3b5c";
      circle.style.borderColor = rankColor;
      circle.style.boxShadow = `0 0 26px ${rankColor}88`;
      document.getElementById("stat-score").textContent = stats.score.toLocaleString();
      document.getElementById("stat-purity").textContent = `${stats.purity}%`;
      document.getElementById("stat-offtarget").textContent = `${stats.offTargetCuts}`;
      document.getElementById("stat-blockers").textContent = `${stats.blockersCleared}`;
    }
  };

  // src/storage.ts
  var SAVE_KEY = "crispr_gene_scalpel_records_v1";
  var RANK_ORDER = {
    C: 1,
    B: 2,
    A: 3,
    S: 4
  };
  var DEFAULT_SAVE = {
    schemaVersion: 1,
    bestScore: 0,
    bestPurity: 0,
    bestRank: null,
    totalGenesRepaired: 0,
    preferredGear: "booster"
  };
  async function loadRecords() {
    const raw = await loadState(SAVE_KEY, DEFAULT_SAVE);
    if (!raw || typeof raw !== "object") {
      return { ...DEFAULT_SAVE };
    }
    const gear = raw.preferredGear === "shield" ? "shield" : "booster";
    const validRank = raw.bestRank === "S" || raw.bestRank === "A" || raw.bestRank === "B" || raw.bestRank === "C" ? raw.bestRank : null;
    return {
      schemaVersion: 1,
      bestScore: Number.isFinite(raw.bestScore) ? Math.max(0, Number(raw.bestScore)) : 0,
      bestPurity: Number.isFinite(raw.bestPurity) ? Math.max(0, Math.min(100, Number(raw.bestPurity))) : 0,
      bestRank: validRank,
      totalGenesRepaired: Number.isFinite(raw.totalGenesRepaired) ? Math.max(0, Number(raw.totalGenesRepaired)) : 0,
      preferredGear: gear
    };
  }
  async function savePreferredGear(current, gear) {
    const next = { ...current, preferredGear: gear };
    await saveState(SAVE_KEY, next);
    return next;
  }
  async function recordRunOutcome(current, score, purity, rank, genesRepaired, victory) {
    let nextRank = current.bestRank;
    if (victory) {
      if (!nextRank || RANK_ORDER[rank] > RANK_ORDER[nextRank]) {
        nextRank = rank;
      }
    }
    const next = {
      ...current,
      bestScore: Math.max(current.bestScore, Math.round(score)),
      bestPurity: victory ? Math.max(current.bestPurity, Math.round(purity)) : current.bestPurity,
      bestRank: nextRank,
      totalGenesRepaired: current.totalGenesRepaired + genesRepaired
    };
    await saveState(SAVE_KEY, next);
    return next;
  }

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
    try {
      await document.fonts.ready;
    } catch {
    }
    let records = { ...DEFAULT_SAVE };
    let selectedGear = records.preferredGear;
    let sceneRef;
    const ui = new GameUi({
      onSelectGear: (gear) => {
        selectedGear = gear;
        sceneRef?.setGear(gear);
        void savePreferredGear(records, gear).then((next) => {
          records = next;
        });
      },
      onStartRun: () => {
        sceneRef?.startRun(selectedGear);
      },
      onInputBase: (base) => {
        sceneRef?.inputBase(base);
      },
      onCutOrSplice: () => {
        sceneRef?.triggerCutOrSplice();
      },
      onPulseClear: () => {
        sceneRef?.triggerPulseClear();
      },
      onTogglePause: () => {
        const phase = sceneRef?.getDebugState().phase;
        sceneRef?.setPaused(phase !== "paused");
      },
      onReturnToGearLab: () => {
        sceneRef?.returnToTitle();
      }
    });
    void loadRecords().then((loaded) => {
      records = loaded;
      selectedGear = loaded.preferredGear;
      ui.setSelectedGear(selectedGear);
      ui.updateRecords(records);
      sceneRef?.setGear(selectedGear);
    });
    void sound.preload();
    sceneRef = new HelixScene({
      onReady: () => {
        sceneRef.setGear(selectedGear);
        ui.setReady();
      },
      onHudUpdate: (snap) => {
        ui.updateHud(snap);
      },
      onGameOver: (stats) => {
        ui.showGameOver(stats);
        void recordRunOutcome(
          records,
          stats.score,
          stats.purity,
          stats.rank,
          stats.genesRepaired,
          stats.victory
        ).then((next) => {
          records = next;
          ui.updateRecords(records);
        });
      },
      onPauseChanged: (paused) => {
        ui.setPaused(paused);
      }
    });
    const config = {
      type: import_phaser2.default.AUTO,
      parent: "game-container",
      width: window.innerWidth,
      height: window.innerHeight,
      backgroundColor: "#041019",
      scale: {
        mode: import_phaser2.default.Scale.RESIZE,
        autoCenter: import_phaser2.default.Scale.NO_CENTER
      },
      render: {
        antialias: true,
        mipmapFilter: "LINEAR_MIPMAP_LINEAR"
      },
      callbacks: {
        postBoot: (game) => {
          enableTileSpriteHardwareRepeat(game);
          const canvas = game.canvas;
          if (canvas) {
            canvas.addEventListener("webglcontextlost", (ev) => {
              ev.preventDefault();
            });
          }
        }
      },
      scene: [sceneRef]
    };
    new import_phaser2.default.Game(config);
    window.game = {
      get state() {
        return sceneRef.getDebugState();
      },
      sim(seconds) {
        const step = 1 / 60;
        let remaining = Math.max(0, seconds);
        while (remaining > 0) {
          const dt = Math.min(step, remaining);
          sceneRef.stepSimulation(dt);
          remaining -= dt;
        }
      },
      pause() {
        sceneRef.setPaused(true);
      },
      resume() {
        sceneRef.setPaused(false);
      },
      startRun(gear) {
        if (gear) {
          selectedGear = gear;
          ui.setSelectedGear(gear);
        }
        sceneRef.startRun(selectedGear);
      },
      inputBase(base) {
        sceneRef.inputBase(base);
      },
      triggerCutOrSplice() {
        sceneRef.triggerCutOrSplice();
      },
      triggerPulseClear() {
        sceneRef.triggerPulseClear();
      }
    };
  }
  void boot();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLVh1dlBOay9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uL3NyYy9tYWluLnRzIiwgIi4uL3NyYy9zY2VuZXMvSGVsaXhTY2VuZS50cyIsICIuLi9zcmMvZGF0YS9nZW5lcy50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvYXVkaW8udHMiLCAiLi4vc3JjL2F1ZGlvLnRzIiwgIi4uL3NyYy91aS50cyIsICIuLi9zcmMvc3RvcmFnZS50cyJdLAogICJzb3VyY2VzQ29udGVudCI6IFsibW9kdWxlLmV4cG9ydHMgPSBnbG9iYWxUaGlzLlBoYXNlcjtcbiIsICJpbXBvcnQgUGhhc2VyIGZyb20gJ3BoYXNlcic7XG5pbXBvcnQgeyBIZWxpeFNjZW5lIH0gZnJvbSAnLi9zY2VuZXMvSGVsaXhTY2VuZSc7XG5pbXBvcnQgeyBHYW1lVWkgfSBmcm9tICcuL3VpJztcbmltcG9ydCB7IHNvdW5kIH0gZnJvbSAnLi9hdWRpbyc7XG5pbXBvcnQgeyBERUZBVUxUX1NBVkUsIGxvYWRSZWNvcmRzLCByZWNvcmRSdW5PdXRjb21lLCBzYXZlUHJlZmVycmVkR2VhciB9IGZyb20gJy4vc3RvcmFnZSc7XG5pbXBvcnQgdHlwZSB7IEdlYXJJZCwgU2F2ZURhdGEgfSBmcm9tICcuL3R5cGVzJztcblxuZnVuY3Rpb24gZW5hYmxlVGlsZVNwcml0ZUhhcmR3YXJlUmVwZWF0KGdhbWU6IFBoYXNlci5HYW1lKTogdm9pZCB7XG4gIGNvbnN0IG5vZGVzID0gKGdhbWUucmVuZGVyZXIgYXMgYW55KT8ucmVuZGVyTm9kZXM7XG4gIGNvbnN0IHN1Ym1pdHRlciA9IG5vZGVzPy5nZXROb2RlPy4oJ1N1Ym1pdHRlclRpbGVTcHJpdGUnKTtcbiAgY29uc3QgdGV4dHVyZXIgPSBub2Rlcz8uZ2V0Tm9kZT8uKCdUZXh0dXJlclRpbGVTcHJpdGUnKTtcbiAgaWYgKCFzdWJtaXR0ZXIgfHwgIXRleHR1cmVyIHx8IHRleHR1cmVyLl9od1JlcGVhdFBhdGNoZWQpIHJldHVybjtcbiAgdGV4dHVyZXIuX2h3UmVwZWF0UGF0Y2hlZCA9IHRydWU7XG4gIGNvbnN0IG9yaWdSdW4gPSB0ZXh0dXJlci5ydW47XG4gIHRleHR1cmVyLnJ1biA9IGZ1bmN0aW9uICh0aGlzOiBhbnksIGN0eDogYW55LCBnbzogYW55LCBlbDogYW55KSB7XG4gICAgb3JpZ1J1bi5jYWxsKHRoaXMsIGN0eCwgZ28sIGVsKTtcbiAgICBjb25zdCBmID0gdGhpcy5mcmFtZTtcbiAgICBjb25zdCBnbFRleCA9IGY/LnNvdXJjZT8uZ2xUZXh0dXJlO1xuICAgIGNvbnN0IGh3UmVwZWF0ID1cbiAgICAgICFnby5pc0Nyb3BwZWQgJiZcbiAgICAgIGdsVGV4Py53cmFwUyA9PT0gUGhhc2VyLlRleHR1cmVzLldyYXBNb2RlLlJFUEVBVCAmJlxuICAgICAgZ2xUZXg/LndyYXBUID09PSBQaGFzZXIuVGV4dHVyZXMuV3JhcE1vZGUuUkVQRUFUICYmXG4gICAgICBmLnUwID09PSAwICYmXG4gICAgICBmLnYwID09PSAxICYmXG4gICAgICBmLnUxID09PSAxICYmXG4gICAgICBmLnYxID09PSAwO1xuICAgIHN1Ym1pdHRlci5fcmVuZGVyT3B0aW9ucy53cmFwRnJhbWUgPSAhaHdSZXBlYXQ7XG4gICAgaWYgKGh3UmVwZWF0KSB7XG4gICAgICBjb25zdCBxID0gdGhpcy51dk1hdHJpeC5xdWFkO1xuICAgICAgcVsxXSA9IDEgLSBxWzFdO1xuICAgICAgcVszXSA9IDEgLSBxWzNdO1xuICAgICAgcVs1XSA9IDEgLSBxWzVdO1xuICAgICAgcVs3XSA9IDEgLSBxWzddO1xuICAgIH1cbiAgfTtcbn1cblxuYXN5bmMgZnVuY3Rpb24gYm9vdCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgLy8gRW5zdXJlIG9mZmxpbmUgQ2hha3JhUGV0Y2ggZm9udCBpcyBsb2FkZWQgYmVmb3JlIFBoYXNlciBkcmF3cyBjYW52YXMgdGV4dFxuICB0cnkge1xuICAgIGF3YWl0IGRvY3VtZW50LmZvbnRzLnJlYWR5O1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaWYgRm9udEZhY2VTZXQgaXMgdW5hdmFpbGFibGVcbiAgfVxuXG4gIGxldCByZWNvcmRzOiBTYXZlRGF0YSA9IHsgLi4uREVGQVVMVF9TQVZFIH07XG4gIGxldCBzZWxlY3RlZEdlYXI6IEdlYXJJZCA9IHJlY29yZHMucHJlZmVycmVkR2VhcjtcbiAgbGV0IHNjZW5lUmVmITogSGVsaXhTY2VuZTtcblxuICBjb25zdCB1aSA9IG5ldyBHYW1lVWkoe1xuICAgIG9uU2VsZWN0R2VhcjogKGdlYXIpID0+IHtcbiAgICAgIHNlbGVjdGVkR2VhciA9IGdlYXI7XG4gICAgICBzY2VuZVJlZj8uc2V0R2VhcihnZWFyKTtcbiAgICAgIHZvaWQgc2F2ZVByZWZlcnJlZEdlYXIocmVjb3JkcywgZ2VhcikudGhlbigobmV4dCkgPT4ge1xuICAgICAgICByZWNvcmRzID0gbmV4dDtcbiAgICAgIH0pO1xuICAgIH0sXG4gICAgb25TdGFydFJ1bjogKCkgPT4ge1xuICAgICAgc2NlbmVSZWY/LnN0YXJ0UnVuKHNlbGVjdGVkR2Vhcik7XG4gICAgfSxcbiAgICBvbklucHV0QmFzZTogKGJhc2UpID0+IHtcbiAgICAgIHNjZW5lUmVmPy5pbnB1dEJhc2UoYmFzZSk7XG4gICAgfSxcbiAgICBvbkN1dE9yU3BsaWNlOiAoKSA9PiB7XG4gICAgICBzY2VuZVJlZj8udHJpZ2dlckN1dE9yU3BsaWNlKCk7XG4gICAgfSxcbiAgICBvblB1bHNlQ2xlYXI6ICgpID0+IHtcbiAgICAgIHNjZW5lUmVmPy50cmlnZ2VyUHVsc2VDbGVhcigpO1xuICAgIH0sXG4gICAgb25Ub2dnbGVQYXVzZTogKCkgPT4ge1xuICAgICAgY29uc3QgcGhhc2UgPSBzY2VuZVJlZj8uZ2V0RGVidWdTdGF0ZSgpLnBoYXNlO1xuICAgICAgc2NlbmVSZWY/LnNldFBhdXNlZChwaGFzZSAhPT0gJ3BhdXNlZCcpO1xuICAgIH0sXG4gICAgb25SZXR1cm5Ub0dlYXJMYWI6ICgpID0+IHtcbiAgICAgIHNjZW5lUmVmPy5yZXR1cm5Ub1RpdGxlKCk7XG4gICAgfSxcbiAgfSk7XG5cbiAgLy8gTG9hZCBwZXJzaXN0ZW50IHJlY29yZHMgYXN5bmNocm9ub3VzbHlcbiAgdm9pZCBsb2FkUmVjb3JkcygpLnRoZW4oKGxvYWRlZCkgPT4ge1xuICAgIHJlY29yZHMgPSBsb2FkZWQ7XG4gICAgc2VsZWN0ZWRHZWFyID0gbG9hZGVkLnByZWZlcnJlZEdlYXI7XG4gICAgdWkuc2V0U2VsZWN0ZWRHZWFyKHNlbGVjdGVkR2Vhcik7XG4gICAgdWkudXBkYXRlUmVjb3JkcyhyZWNvcmRzKTtcbiAgICBzY2VuZVJlZj8uc2V0R2VhcihzZWxlY3RlZEdlYXIpO1xuICB9KTtcblxuICAvLyBQcmVsb2FkIGF1ZGlvIGJ1ZmZlcnMgaW4gYmFja2dyb3VuZFxuICB2b2lkIHNvdW5kLnByZWxvYWQoKTtcblxuICBzY2VuZVJlZiA9IG5ldyBIZWxpeFNjZW5lKHtcbiAgICBvblJlYWR5OiAoKSA9PiB7XG4gICAgICBzY2VuZVJlZi5zZXRHZWFyKHNlbGVjdGVkR2Vhcik7XG4gICAgICB1aS5zZXRSZWFkeSgpO1xuICAgIH0sXG4gICAgb25IdWRVcGRhdGU6IChzbmFwKSA9PiB7XG4gICAgICB1aS51cGRhdGVIdWQoc25hcCk7XG4gICAgfSxcbiAgICBvbkdhbWVPdmVyOiAoc3RhdHMpID0+IHtcbiAgICAgIHVpLnNob3dHYW1lT3ZlcihzdGF0cyk7XG4gICAgICB2b2lkIHJlY29yZFJ1bk91dGNvbWUoXG4gICAgICAgIHJlY29yZHMsXG4gICAgICAgIHN0YXRzLnNjb3JlLFxuICAgICAgICBzdGF0cy5wdXJpdHksXG4gICAgICAgIHN0YXRzLnJhbmssXG4gICAgICAgIHN0YXRzLmdlbmVzUmVwYWlyZWQsXG4gICAgICAgIHN0YXRzLnZpY3RvcnksXG4gICAgICApLnRoZW4oKG5leHQpID0+IHtcbiAgICAgICAgcmVjb3JkcyA9IG5leHQ7XG4gICAgICAgIHVpLnVwZGF0ZVJlY29yZHMocmVjb3Jkcyk7XG4gICAgICB9KTtcbiAgICB9LFxuICAgIG9uUGF1c2VDaGFuZ2VkOiAocGF1c2VkKSA9PiB7XG4gICAgICB1aS5zZXRQYXVzZWQocGF1c2VkKTtcbiAgICB9LFxuICB9KTtcblxuICBjb25zdCBjb25maWc6IFBoYXNlci5UeXBlcy5Db3JlLkdhbWVDb25maWcgPSB7XG4gICAgdHlwZTogUGhhc2VyLkFVVE8sXG4gICAgcGFyZW50OiAnZ2FtZS1jb250YWluZXInLFxuICAgIHdpZHRoOiB3aW5kb3cuaW5uZXJXaWR0aCxcbiAgICBoZWlnaHQ6IHdpbmRvdy5pbm5lckhlaWdodCxcbiAgICBiYWNrZ3JvdW5kQ29sb3I6ICcjMDQxMDE5JyxcbiAgICBzY2FsZToge1xuICAgICAgbW9kZTogUGhhc2VyLlNjYWxlLlJFU0laRSxcbiAgICAgIGF1dG9DZW50ZXI6IFBoYXNlci5TY2FsZS5OT19DRU5URVIsXG4gICAgfSxcbiAgICByZW5kZXI6IHtcbiAgICAgIGFudGlhbGlhczogdHJ1ZSxcbiAgICAgIG1pcG1hcEZpbHRlcjogJ0xJTkVBUl9NSVBNQVBfTElORUFSJyxcbiAgICB9LFxuICAgIGNhbGxiYWNrczoge1xuICAgICAgcG9zdEJvb3Q6IChnYW1lKSA9PiB7XG4gICAgICAgIGVuYWJsZVRpbGVTcHJpdGVIYXJkd2FyZVJlcGVhdChnYW1lKTtcbiAgICAgICAgY29uc3QgY2FudmFzID0gZ2FtZS5jYW52YXM7XG4gICAgICAgIGlmIChjYW52YXMpIHtcbiAgICAgICAgICBjYW52YXMuYWRkRXZlbnRMaXN0ZW5lcignd2ViZ2xjb250ZXh0bG9zdCcsIChldikgPT4ge1xuICAgICAgICAgICAgZXYucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgICB9KTtcbiAgICAgICAgfVxuICAgICAgfSxcbiAgICB9LFxuICAgIHNjZW5lOiBbc2NlbmVSZWZdLFxuICB9O1xuXG4gIG5ldyBQaGFzZXIuR2FtZShjb25maWcpO1xuXG4gIC8vIFJlZ2lzdGVyIGRldGVybWluaXN0aWMgd2luZG93LmdhbWUgZGVidWcgJiBwbGF5dGVzdCBoYW5kbGVcbiAgd2luZG93LmdhbWUgPSB7XG4gICAgZ2V0IHN0YXRlKCkge1xuICAgICAgcmV0dXJuIHNjZW5lUmVmLmdldERlYnVnU3RhdGUoKTtcbiAgICB9LFxuICAgIHNpbShzZWNvbmRzOiBudW1iZXIpIHtcbiAgICAgIGNvbnN0IHN0ZXAgPSAxIC8gNjA7XG4gICAgICBsZXQgcmVtYWluaW5nID0gTWF0aC5tYXgoMCwgc2Vjb25kcyk7XG4gICAgICB3aGlsZSAocmVtYWluaW5nID4gMCkge1xuICAgICAgICBjb25zdCBkdCA9IE1hdGgubWluKHN0ZXAsIHJlbWFpbmluZyk7XG4gICAgICAgIHNjZW5lUmVmLnN0ZXBTaW11bGF0aW9uKGR0KTtcbiAgICAgICAgcmVtYWluaW5nIC09IGR0O1xuICAgICAgfVxuICAgIH0sXG4gICAgcGF1c2UoKSB7XG4gICAgICBzY2VuZVJlZi5zZXRQYXVzZWQodHJ1ZSk7XG4gICAgfSxcbiAgICByZXN1bWUoKSB7XG4gICAgICBzY2VuZVJlZi5zZXRQYXVzZWQoZmFsc2UpO1xuICAgIH0sXG4gICAgc3RhcnRSdW4oZ2Vhcj86IEdlYXJJZCkge1xuICAgICAgaWYgKGdlYXIpIHtcbiAgICAgICAgc2VsZWN0ZWRHZWFyID0gZ2VhcjtcbiAgICAgICAgdWkuc2V0U2VsZWN0ZWRHZWFyKGdlYXIpO1xuICAgICAgfVxuICAgICAgc2NlbmVSZWYuc3RhcnRSdW4oc2VsZWN0ZWRHZWFyKTtcbiAgICB9LFxuICAgIGlucHV0QmFzZShiYXNlKSB7XG4gICAgICBzY2VuZVJlZi5pbnB1dEJhc2UoYmFzZSk7XG4gICAgfSxcbiAgICB0cmlnZ2VyQ3V0T3JTcGxpY2UoKSB7XG4gICAgICBzY2VuZVJlZi50cmlnZ2VyQ3V0T3JTcGxpY2UoKTtcbiAgICB9LFxuICAgIHRyaWdnZXJQdWxzZUNsZWFyKCkge1xuICAgICAgc2NlbmVSZWYudHJpZ2dlclB1bHNlQ2xlYXIoKTtcbiAgICB9LFxuICB9O1xufVxuXG52b2lkIGJvb3QoKTtcbiIsICJpbXBvcnQgUGhhc2VyIGZyb20gJ3BoYXNlcic7XG5pbXBvcnQge1xuICBHRUFSX0NPTkZJR1MsXG4gIEdFTkVfU1RBR0VTLFxuICBjb21wdXRlUHVyaXR5UmFuayxcbiAgZG5hVG9SbmFDb21wbGVtZW50LFxuICBnZXREbmFCYXNlQ29sb3IsXG4gIHJuYU1hdGNoZXNEbmEsXG59IGZyb20gJy4uL2RhdGEvZ2VuZXMnO1xuaW1wb3J0IHsgc291bmQgfSBmcm9tICcuLi9hdWRpbyc7XG5pbXBvcnQgdHlwZSB7XG4gIERuYUJhc2UsXG4gIEdhbWVQaGFzZSxcbiAgR2VhckNvbmZpZyxcbiAgR2VhcklkLFxuICBHZW5lU3RhZ2VDb25maWcsXG4gIEh1ZFNuYXBzaG90LFxuICBSbmFCYXNlLFxuICBSdW5TdGF0cyxcbiAgU3RyYW5kU2xvdCxcbiAgVmlyYWxCbG9ja2VyRW50aXR5LFxufSBmcm9tICcuLi90eXBlcyc7XG5cbmludGVyZmFjZSBMb2NrUHJvamVjdGlsZSB7XG4gIHN0YXJ0WDogbnVtYmVyO1xuICBzdGFydFk6IG51bWJlcjtcbiAgdGFyZ2V0U2xvdEluZGV4OiBudW1iZXI7XG4gIHJuYUJhc2U6IFJuYUJhc2U7XG4gIGNvbG9yOiBudW1iZXI7XG4gIHQ6IG51bWJlcjtcbiAgZHVyYXRpb246IG51bWJlcjtcbn1cblxuaW50ZXJmYWNlIEVuZXJneVdhdmUge1xuICAvKiogV29ybGQgWCBjZW50ZXIgb2YgdGhlIHB1bHNlIHdhdmUgKi9cbiAgeDogbnVtYmVyO1xuICByYWRpdXM6IG51bWJlcjtcbiAgc3BlZWQ6IG51bWJlcjtcbiAgaW50ZW5zaXR5OiBudW1iZXI7XG4gIGNvbG9yOiBudW1iZXI7XG59XG5cbmludGVyZmFjZSBGbG9hdGluZ1BhcnRpY2xlIHtcbiAgeDogbnVtYmVyO1xuICB5OiBudW1iZXI7XG4gIHZ4OiBudW1iZXI7XG4gIHZ5OiBudW1iZXI7XG4gIGxpZmU6IG51bWJlcjtcbiAgbWF4TGlmZTogbnVtYmVyO1xuICBzaXplOiBudW1iZXI7XG4gIGNvbG9yOiBudW1iZXI7XG4gIHJpbmc/OiBib29sZWFuO1xufVxuXG5pbnRlcmZhY2UgRmxvYXRpbmdDYWxsb3V0IHtcbiAgdGV4dDogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHZ5OiBudW1iZXI7XG4gIGxpZmU6IG51bWJlcjtcbiAgbWF4TGlmZTogbnVtYmVyO1xufVxuXG5leHBvcnQgaW50ZXJmYWNlIFNjZW5lQ2FsbGJhY2tzIHtcbiAgb25SZWFkeTogKCkgPT4gdm9pZDtcbiAgb25IdWRVcGRhdGU6IChzbmFwc2hvdDogSHVkU25hcHNob3QpID0+IHZvaWQ7XG4gIG9uR2FtZU92ZXI6IChzdGF0czogUnVuU3RhdHMpID0+IHZvaWQ7XG4gIG9uUGF1c2VDaGFuZ2VkOiAocGF1c2VkOiBib29sZWFuKSA9PiB2b2lkO1xufVxuXG5jb25zdCBGTEFOS19CQVNFUzogRG5hQmFzZVtdID0gWydBJywgJ1QnLCAnQycsICdHJ107XG5cbmV4cG9ydCBjbGFzcyBIZWxpeFNjZW5lIGV4dGVuZHMgUGhhc2VyLlNjZW5lIHtcbiAgcHJpdmF0ZSBjYWxsYmFja3M6IFNjZW5lQ2FsbGJhY2tzO1xuXG4gIC8vIExheW91dCBtZXRyaWNzXG4gIHByaXZhdGUgdmlld1cgPSAxMjgwO1xuICBwcml2YXRlIHZpZXdIID0gNzIwO1xuICBwcml2YXRlIGhlbGl4WSA9IDM2MDtcbiAgcHJpdmF0ZSBoZWxpeEFtcCA9IDY4O1xuICBwcml2YXRlIHNsb3RTcGFjaW5nID0gNDg7XG4gIHByaXZhdGUgcmV0aWNsZVggPSA0MjA7XG4gIHByaXZhdGUgcmV0aWNsZUhhbGZXID0gNzg7XG5cbiAgLy8gRGlzcGxheSBvYmplY3RzXG4gIHByaXZhdGUgYmdUaWxlITogUGhhc2VyLkdhbWVPYmplY3RzLlRpbGVTcHJpdGU7XG4gIHByaXZhdGUgaGVsaXhHZnghOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgZnhHZnghOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgY2FzOVNwcml0ZSE6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSByZXBhaXJTcHJpdGUhOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHByaXZhdGUgcGFtQnJhY2tldExhYmVsITogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHByaXZhdGUgcmV0aWNsZUhpbnRMYWJlbCE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBwcml2YXRlIGJhc2VMYWJlbFBvb2w6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0W10gPSBbXTtcbiAgcHJpdmF0ZSBibG9ja2VyU3ByaXRlcyA9IG5ldyBNYXA8bnVtYmVyLCBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U+KCk7XG4gIHByaXZhdGUgY2FsbG91dHM6IEZsb2F0aW5nQ2FsbG91dFtdID0gW107XG5cbiAgLy8gU2ltdWxhdGlvbiBzdGF0ZVxuICBwcml2YXRlIHBoYXNlOiBHYW1lUGhhc2UgPSAndGl0bGUnO1xuICBwcml2YXRlIGdlYXJJZDogR2VhcklkID0gJ2Jvb3N0ZXInO1xuICBwcml2YXRlIGdlYXI6IEdlYXJDb25maWcgPSBHRUFSX0NPTkZJR1MuYm9vc3RlcjtcbiAgcHJpdmF0ZSBzdGFnZUluZGV4ID0gMDtcbiAgcHJpdmF0ZSBzdGFnZTogR2VuZVN0YWdlQ29uZmlnID0gR0VORV9TVEFHRVNbMF07XG5cbiAgcHJpdmF0ZSBzY29yZSA9IDA7XG4gIHByaXZhdGUgcHVyaXR5ID0gMTAwO1xuICBwcml2YXRlIGNvbWJvID0gMDtcbiAgcHJpdmF0ZSBtYXhDb21ibyA9IDA7XG4gIHByaXZhdGUgZ2VuZXNSZXBhaXJlZCA9IDA7XG4gIHByaXZhdGUgb2ZmVGFyZ2V0Q3V0cyA9IDA7XG4gIHByaXZhdGUgYmxvY2tlcnNDbGVhcmVkID0gMDtcbiAgcHJpdmF0ZSBzaGllbGRzID0gMDtcblxuICBwcml2YXRlIHNpbVRpbWUgPSAwO1xuICBwcml2YXRlIHN0cmFuZE9mZnNldFggPSAwO1xuICBwcml2YXRlIHN0cmFuZFBlcmlvZFB4ID0gMjIwMDtcbiAgcHJpdmF0ZSBzbG90czogU3RyYW5kU2xvdFtdID0gW107XG4gIHByaXZhdGUgdGFyZ2V0U2xvdFN0YXJ0SWR4ID0gMDtcbiAgcHJpdmF0ZSBwYW1TdGFydElkeCA9IDA7XG5cbiAgLy8gQ3V0ICYgc3BsaWNlIGFuaW1hdGlvbiBzdGF0ZVxuICBwcml2YXRlIGNhczlDdXRBbmltID0gMDsgLy8gMC4uMVxuICBwcml2YXRlIHNwbGljZVRpbWVyID0gMDtcbiAgcHJpdmF0ZSBzcGxpY2VEdXJhdGlvbiA9IDMuODtcbiAgcHJpdmF0ZSBzdGFnZUNsZWFyVGltZXIgPSAwO1xuICBwcml2YXRlIGN1dEdhcFdpZHRoID0gMDtcbiAgcHJpdmF0ZSBwYW1XYXNBbGlnbmVkID0gZmFsc2U7XG4gIHByaXZhdGUgc2NyZWVuU2hha2UgPSAwO1xuICBwcml2YXRlIGRhbWFnZUZsYXNoID0gMDtcbiAgcHJpdmF0ZSBtYWdlbnRhU3VyZ2UgPSAwO1xuICBwcml2YXRlIHN0YXR1c1RvYXN0ID0gJyc7XG4gIHByaXZhdGUgc3RhdHVzVG9hc3RUb25lOiAnbm9ybWFsJyB8ICdwYW0tcmVhZHknIHwgJ3NwbGljZS1yZWFkeScgfCAnYWxlcnQnID0gJ25vcm1hbCc7XG4gIHByaXZhdGUgc3RhdHVzVG9hc3RUaW1lciA9IDA7XG5cbiAgLy8gVmlyYWwgYmxvY2tlcnNcbiAgcHJpdmF0ZSBibG9ja2VyczogVmlyYWxCbG9ja2VyRW50aXR5W10gPSBbXTtcbiAgcHJpdmF0ZSBuZXh0QmxvY2tlcklkID0gMTtcbiAgcHJpdmF0ZSBibG9ja2VyU3Bhd25UaW1lciA9IDUuMDtcblxuICAvLyBWRlggcG9vbHNcbiAgcHJpdmF0ZSBwcm9qZWN0aWxlczogTG9ja1Byb2plY3RpbGVbXSA9IFtdO1xuICBwcml2YXRlIGVuZXJneVdhdmVzOiBFbmVyZ3lXYXZlW10gPSBbXTtcbiAgcHJpdmF0ZSBwYXJ0aWNsZXM6IEZsb2F0aW5nUGFydGljbGVbXSA9IFtdO1xuXG4gIC8vIElucHV0IC8gR2FtZXBhZFxuICBwcml2YXRlIHByZXZHYW1lcGFkQnV0dG9uczogYm9vbGVhbltdID0gW107XG4gIHByaXZhdGUgaHVkRW1pdEFjY3VtID0gMDtcblxuICAvLyBCb3VuZCBsaXN0ZW5lcnMgZm9yIGNsZWFudXBcbiAgcHJpdmF0ZSByZXNpemVIYW5kbGVyPzogKGdhbWVTaXplOiBQaGFzZXIuU3RydWN0cy5TaXplKSA9PiB2b2lkO1xuICBwcml2YXRlIGtleWRvd25IYW5kbGVyPzogKGU6IEtleWJvYXJkRXZlbnQpID0+IHZvaWQ7XG5cbiAgY29uc3RydWN0b3IoY2FsbGJhY2tzOiBTY2VuZUNhbGxiYWNrcykge1xuICAgIHN1cGVyKHsga2V5OiAnSGVsaXhTY2VuZScgfSk7XG4gICAgdGhpcy5jYWxsYmFja3MgPSBjYWxsYmFja3M7XG4gIH1cblxuICBwdWJsaWMgcHJlbG9hZCgpOiB2b2lkIHtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2NlbGxfYmFja2Ryb3AnLCAnYXNzZXRzL2JhY2tncm91bmRzL2NlbGxfYmFja2Ryb3AucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdjYXM5X3NjYWxwZWwnLCAnYXNzZXRzL3Nwcml0ZXMvY2FzOV9zY2FscGVsLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgndmlyYWxfYmxvY2tlcicsICdhc3NldHMvc3ByaXRlcy92aXJhbF9ibG9ja2VyLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgncmVwYWlyX3RlbXBsYXRlJywgJ2Fzc2V0cy9zcHJpdGVzL3JlcGFpcl90ZW1wbGF0ZS5wbmcnKTtcbiAgfVxuXG4gIHB1YmxpYyBjcmVhdGUoKTogdm9pZCB7XG4gICAgLy8gUmVzZXQgcGVyLWNyZWF0ZSBzdGF0ZSBzYWZlbHlcbiAgICB0aGlzLmJhc2VMYWJlbFBvb2wgPSBbXTtcbiAgICB0aGlzLmJsb2NrZXJTcHJpdGVzLmNsZWFyKCk7XG4gICAgdGhpcy5jYWxsb3V0cyA9IFtdO1xuICAgIHRoaXMucHJvamVjdGlsZXMgPSBbXTtcbiAgICB0aGlzLmVuZXJneVdhdmVzID0gW107XG4gICAgdGhpcy5wYXJ0aWNsZXMgPSBbXTtcbiAgICB0aGlzLmJsb2NrZXJzID0gW107XG5cbiAgICB0aGlzLnZpZXdXID0gdGhpcy5zY2FsZS53aWR0aDtcbiAgICB0aGlzLnZpZXdIID0gdGhpcy5zY2FsZS5oZWlnaHQ7XG5cbiAgICAvLyBTZWFtbGVzcyBob3Jpem9udGFsbHkgdGlsZWQgYmFja2dyb3VuZFxuICAgIHRoaXMuYmdUaWxlID0gdGhpcy5hZGQudGlsZVNwcml0ZSgwLCAwLCB0aGlzLnZpZXdXLCB0aGlzLnZpZXdILCAnY2VsbF9iYWNrZHJvcCcpO1xuICAgIHRoaXMuYmdUaWxlLnNldE9yaWdpbigwLCAwKTtcbiAgICB0aGlzLmJnVGlsZS5zZXREZXB0aCgwKTtcblxuICAgIC8vIE1haW4gZG91YmxlLWhlbGl4IHZlY3RvciBncmFwaGljcyBsYXllclxuICAgIHRoaXMuaGVsaXhHZnggPSB0aGlzLmFkZC5ncmFwaGljcygpO1xuICAgIHRoaXMuaGVsaXhHZnguc2V0RGVwdGgoMTApO1xuXG4gICAgLy8gUG9vbGVkIG51Y2xlb3RpZGUgbGFiZWxzICh1cCB0byA0OCB2aXNpYmxlIGJhc2VzIGF0IG9uY2UpXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCA0ODsgaSsrKSB7XG4gICAgICBjb25zdCB0eHQgPSB0aGlzLmFkZC50ZXh0KDAsIDAsICdBJywge1xuICAgICAgICBmb250RmFtaWx5OiAnQ2hha3JhUGV0Y2gsIHNhbnMtc2VyaWYnLFxuICAgICAgICBmb250U2l6ZTogJzE4cHgnLFxuICAgICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgICAgY29sb3I6ICcjZmZmZmZmJyxcbiAgICAgICAgc3Ryb2tlOiAnIzAzMTIxYycsXG4gICAgICAgIHN0cm9rZVRoaWNrbmVzczogNCxcbiAgICAgIH0pO1xuICAgICAgdHh0LnNldE9yaWdpbigwLjUsIDAuNSk7XG4gICAgICB0eHQuc2V0RGVwdGgoMTQpO1xuICAgICAgdHh0LnNldFZpc2libGUoZmFsc2UpO1xuICAgICAgdGhpcy5iYXNlTGFiZWxQb29sLnB1c2godHh0KTtcbiAgICB9XG5cbiAgICAvLyBQQU0gZmxvYXRpbmcgYnJhY2tldCBsYWJlbFxuICAgIHRoaXMucGFtQnJhY2tldExhYmVsID0gdGhpcy5hZGQudGV4dCgwLCAwLCAnUEFNIFx1MjAyMiBOR0cnLCB7XG4gICAgICBmb250RmFtaWx5OiAnQ2hha3JhUGV0Y2gsIHNhbnMtc2VyaWYnLFxuICAgICAgZm9udFNpemU6ICcxM3B4JyxcbiAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgY29sb3I6ICcjZmZlMzliJyxcbiAgICAgIGJhY2tncm91bmRDb2xvcjogJyMzYTI0MDRjYycsXG4gICAgICBwYWRkaW5nOiB7IHg6IDYsIHk6IDIgfSxcbiAgICB9KTtcbiAgICB0aGlzLnBhbUJyYWNrZXRMYWJlbC5zZXRPcmlnaW4oMC41LCAxKTtcbiAgICB0aGlzLnBhbUJyYWNrZXRMYWJlbC5zZXREZXB0aCgxOCk7XG4gICAgdGhpcy5wYW1CcmFja2V0TGFiZWwuc2V0VmlzaWJsZShmYWxzZSk7XG5cbiAgICAvLyBSZXRpY2xlIGd1aWRlIGxhYmVsXG4gICAgdGhpcy5yZXRpY2xlSGludExhYmVsID0gdGhpcy5hZGQudGV4dCgwLCAwLCAnQ0FTOSBQQU0gUkVUSUNMRScsIHtcbiAgICAgIGZvbnRGYW1pbHk6ICdDaGFrcmFQZXRjaCwgc2Fucy1zZXJpZicsXG4gICAgICBmb250U2l6ZTogJzEycHgnLFxuICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICBjb2xvcjogJyMwMGYwZmYnLFxuICAgICAgc3Ryb2tlOiAnIzAzMTIxYycsXG4gICAgICBzdHJva2VUaGlja25lc3M6IDMsXG4gICAgfSk7XG4gICAgdGhpcy5yZXRpY2xlSGludExhYmVsLnNldE9yaWdpbigwLjUsIDApO1xuICAgIHRoaXMucmV0aWNsZUhpbnRMYWJlbC5zZXREZXB0aCgxOCk7XG5cbiAgICAvLyBDYXM5IE1vbGVjdWxhciBTY2lzc29ycyBzcHJpdGVcbiAgICB0aGlzLmNhczlTcHJpdGUgPSB0aGlzLmFkZC5pbWFnZSh0aGlzLnJldGljbGVYLCB0aGlzLmhlbGl4WSAtIDExMCwgJ2Nhczlfc2NhbHBlbCcpO1xuICAgIHRoaXMuY2FzOVNwcml0ZS5zZXREZXB0aCgyMik7XG4gICAgdGhpcy5jYXM5U3ByaXRlLnNldE9yaWdpbigwLjUsIDAuNjUpO1xuXG4gICAgLy8gRG9ub3IgUmVwYWlyIFRlbXBsYXRlIHNwcml0ZSAodmlzaWJsZSBkdXJpbmcgc3BsaWNlIHBoYXNlKVxuICAgIHRoaXMucmVwYWlyU3ByaXRlID0gdGhpcy5hZGQuaW1hZ2UodGhpcy5yZXRpY2xlWCwgdGhpcy5oZWxpeFkgLSAxMjAsICdyZXBhaXJfdGVtcGxhdGUnKTtcbiAgICB0aGlzLnJlcGFpclNwcml0ZS5zZXREZXB0aCgyMSk7XG4gICAgdGhpcy5yZXBhaXJTcHJpdGUuc2V0VmlzaWJsZShmYWxzZSk7XG5cbiAgICAvLyBGb3JlZ3JvdW5kIFZGWCBsYXllciAocmV0aWNsZSBsYXNlcnMsIGxvY2sgcHJvamVjdGlsZXMsIHBhcnRpY2xlcywgY2VsbHVsYXIgYXBwbGF1c2UpXG4gICAgdGhpcy5meEdmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCk7XG4gICAgdGhpcy5meEdmeC5zZXREZXB0aCgyNSk7XG5cbiAgICAvLyBQb2ludGVyIGludGVyYWN0aW9uIG9uIGNhbnZhczogdGFwIGJsb2NrZXJzIGRpcmVjdGx5IG9yIHRhcCBjdXQgZ2FwIHRvIHNwbGljZVxuICAgIHRoaXMuaW5wdXQub24oJ3BvaW50ZXJkb3duJywgKHBvaW50ZXI6IFBoYXNlci5JbnB1dC5Qb2ludGVyKSA9PiB7XG4gICAgICBpZiAodGhpcy5waGFzZSA9PT0gJ3RpdGxlJyB8fCB0aGlzLnBoYXNlID09PSAncGF1c2VkJyB8fCB0aGlzLnBoYXNlID09PSAnZ2FtZW92ZXInKSByZXR1cm47XG4gICAgICBzb3VuZC51bmxvY2tBbmRTdGFydEJnbSgpO1xuXG4gICAgICAvLyBDaGVjayBkaXJlY3QgY2xpY2svdGFwIG9uIGFueSBhY3RpdmUgdmlyYWwgYmxvY2tlclxuICAgICAgZm9yIChjb25zdCBibGsgb2YgdGhpcy5ibG9ja2Vycykge1xuICAgICAgICBpZiAoIWJsay5hbGl2ZSkgY29udGludWU7XG4gICAgICAgIGNvbnN0IGRpc3QgPSBQaGFzZXIuTWF0aC5EaXN0YW5jZS5CZXR3ZWVuKHBvaW50ZXIueCwgcG9pbnRlci55LCBibGsueCwgYmxrLnkpO1xuICAgICAgICBpZiAoZGlzdCA8PSA2Mikge1xuICAgICAgICAgIHRoaXMuZGFtYWdlQmxvY2tlcihibGspO1xuICAgICAgICAgIHJldHVybjtcbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICAvLyBJZiBzcGxpY2luZywgdGFwcGluZyBuZWFyIHRoZSBoZWxpeCBjb21wbGV0ZXMgdGhlIHJlcGFpciBzcGxpY2UhXG4gICAgICBpZiAodGhpcy5waGFzZSA9PT0gJ3NwbGljaW5nJyAmJiBNYXRoLmFicyhwb2ludGVyLnkgLSB0aGlzLmhlbGl4WSkgPCAxMzApIHtcbiAgICAgICAgdGhpcy5jb21wbGV0ZVNwbGljZSgpO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgLy8gS2V5Ym9hcmQgY29udHJvbHNcbiAgICB0aGlzLmtleWRvd25IYW5kbGVyID0gKGU6IEtleWJvYXJkRXZlbnQpID0+IHtcbiAgICAgIGlmIChlLnJlcGVhdCkgcmV0dXJuO1xuICAgICAgY29uc3Qga2V5ID0gZS5rZXkudG9Mb3dlckNhc2UoKTtcblxuICAgICAgaWYgKHRoaXMucGhhc2UgPT09ICd0aXRsZScpIHtcbiAgICAgICAgaWYgKGtleSA9PT0gJ2VudGVyJyB8fCBrZXkgPT09ICcgJykge1xuICAgICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgICB0aGlzLnN0YXJ0UnVuKHRoaXMuZ2VhcklkKTtcbiAgICAgICAgfVxuICAgICAgICByZXR1cm47XG4gICAgICB9XG5cbiAgICAgIGlmIChrZXkgPT09ICdwJyB8fCBrZXkgPT09ICdlc2NhcGUnKSB7XG4gICAgICAgIGlmICh0aGlzLnBoYXNlID09PSAncGxheWluZycgfHwgdGhpcy5waGFzZSA9PT0gJ3NwbGljaW5nJykge1xuICAgICAgICAgIHRoaXMuc2V0UGF1c2VkKHRydWUpO1xuICAgICAgICB9IGVsc2UgaWYgKHRoaXMucGhhc2UgPT09ICdwYXVzZWQnKSB7XG4gICAgICAgICAgdGhpcy5zZXRQYXVzZWQoZmFsc2UpO1xuICAgICAgICB9XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cblxuICAgICAgaWYgKHRoaXMucGhhc2UgPT09ICdwYXVzZWQnIHx8IHRoaXMucGhhc2UgPT09ICdnYW1lb3ZlcicpIHJldHVybjtcblxuICAgICAgaWYgKGtleSA9PT0gJ2EnIHx8IGtleSA9PT0gJzEnKSB7XG4gICAgICAgIHRoaXMuaW5wdXRCYXNlKCdBJyk7XG4gICAgICB9IGVsc2UgaWYgKGtleSA9PT0gJ3UnIHx8IGtleSA9PT0gJ3QnIHx8IGtleSA9PT0gJzInKSB7XG4gICAgICAgIHRoaXMuaW5wdXRCYXNlKCdVJyk7XG4gICAgICB9IGVsc2UgaWYgKGtleSA9PT0gJ2MnIHx8IGtleSA9PT0gJzMnKSB7XG4gICAgICAgIHRoaXMuaW5wdXRCYXNlKCdDJyk7XG4gICAgICB9IGVsc2UgaWYgKGtleSA9PT0gJ2cnIHx8IGtleSA9PT0gJzQnKSB7XG4gICAgICAgIHRoaXMuaW5wdXRCYXNlKCdHJyk7XG4gICAgICB9IGVsc2UgaWYgKGtleSA9PT0gJyAnIHx8IGtleSA9PT0gJ2VudGVyJykge1xuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIHRoaXMudHJpZ2dlckN1dE9yU3BsaWNlKCk7XG4gICAgICB9IGVsc2UgaWYgKGtleSA9PT0gJ2UnIHx8IGtleSA9PT0gJ3NoaWZ0Jykge1xuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIHRoaXMudHJpZ2dlclB1bHNlQ2xlYXIoKTtcbiAgICAgIH1cbiAgICB9O1xuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgdGhpcy5rZXlkb3duSGFuZGxlcik7XG5cbiAgICAvLyBSZXNwb25zaXZlIGxheW91dFxuICAgIHRoaXMuYXBwbHlMYXlvdXQodGhpcy52aWV3VywgdGhpcy52aWV3SCk7XG4gICAgdGhpcy5yZXNpemVIYW5kbGVyID0gKGdhbWVTaXplOiBQaGFzZXIuU3RydWN0cy5TaXplKSA9PiB7XG4gICAgICB0aGlzLmFwcGx5TGF5b3V0KGdhbWVTaXplLndpZHRoLCBnYW1lU2l6ZS5oZWlnaHQpO1xuICAgIH07XG4gICAgdGhpcy5zY2FsZS5vbigncmVzaXplJywgdGhpcy5yZXNpemVIYW5kbGVyKTtcblxuICAgIC8vIENsZWFuIHVwIGxpc3RlbmVycyBvbiBzaHV0ZG93blxuICAgIHRoaXMuZXZlbnRzLm9uY2UoJ3NodXRkb3duJywgKCkgPT4ge1xuICAgICAgaWYgKHRoaXMucmVzaXplSGFuZGxlcikge1xuICAgICAgICB0aGlzLnNjYWxlLm9mZigncmVzaXplJywgdGhpcy5yZXNpemVIYW5kbGVyKTtcbiAgICAgIH1cbiAgICAgIGlmICh0aGlzLmtleWRvd25IYW5kbGVyKSB7XG4gICAgICAgIHdpbmRvdy5yZW1vdmVFdmVudExpc3RlbmVyKCdrZXlkb3duJywgdGhpcy5rZXlkb3duSGFuZGxlcik7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICAvLyBCdWlsZCBhbiBhdHRyYWN0aXZlIGxpdmUgYW5pbWF0ZWQgc3RyYW5kIGZvciB0aGUgdGl0bGUgYmFja2Ryb3BcbiAgICB0aGlzLmxvYWRTdGFnZSgwLCB0cnVlKTtcbiAgICB0aGlzLnBoYXNlID0gJ3RpdGxlJztcbiAgICB0aGlzLmVtaXRIdWQoKTtcbiAgICB0aGlzLmNhbGxiYWNrcy5vblJlYWR5KCk7XG4gIH1cblxuICBwcml2YXRlIGFwcGx5TGF5b3V0KHdpZHRoOiBudW1iZXIsIGhlaWdodDogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy52aWV3VyA9IE1hdGgubWF4KDMyMCwgd2lkdGgpO1xuICAgIHRoaXMudmlld0ggPSBNYXRoLm1heCgyNDAsIGhlaWdodCk7XG5cbiAgICBpZiAodGhpcy5iZ1RpbGUpIHtcbiAgICAgIHRoaXMuYmdUaWxlLnNldFNpemUodGhpcy52aWV3VywgdGhpcy52aWV3SCk7XG4gICAgICBjb25zdCB0ZXhTY2FsZSA9IE1hdGgubWF4KHRoaXMudmlld0ggLyAxMDI0LCAwLjUpO1xuICAgICAgdGhpcy5iZ1RpbGUuc2V0VGlsZVNjYWxlKHRleFNjYWxlLCB0ZXhTY2FsZSk7XG4gICAgfVxuXG4gICAgY29uc3QgY29tcGFjdCA9IHRoaXMudmlld0ggPCA1MDAgfHwgdGhpcy52aWV3VyA8IDg2MDtcbiAgICB0aGlzLmhlbGl4WSA9IGNvbXBhY3QgPyB0aGlzLnZpZXdIICogMC41MyA6IHRoaXMudmlld0ggKiAwLjU7XG4gICAgdGhpcy5oZWxpeEFtcCA9IFBoYXNlci5NYXRoLkNsYW1wKHRoaXMudmlld0ggKiAoY29tcGFjdCA/IDAuMTIgOiAwLjExNSksIDM2LCA3Nik7XG4gICAgdGhpcy5zbG90U3BhY2luZyA9IFBoYXNlci5NYXRoLkNsYW1wKHRoaXMudmlld1cgKiAwLjA0MiwgMzQsIDUyKTtcbiAgICB0aGlzLnJldGljbGVYID0gdGhpcy52aWV3VyAqIDAuMzQ7XG4gICAgdGhpcy5yZXRpY2xlSGFsZlcgPSAoY29tcGFjdCA/IDU4IDogNzQpICsgdGhpcy5nZWFyLnBhbVdpbmRvd0JvbnVzUHg7XG5cbiAgICBjb25zdCBjYXM5U2NhbGUgPSBjb21wYWN0ID8gMC4zOCA6IDAuNTY7XG4gICAgaWYgKHRoaXMuY2FzOVNwcml0ZSkge1xuICAgICAgdGhpcy5jYXM5U3ByaXRlLnNldFNjYWxlKGNhczlTY2FsZSk7XG4gICAgfVxuICAgIGlmICh0aGlzLnJlcGFpclNwcml0ZSkge1xuICAgICAgdGhpcy5yZXBhaXJTcHJpdGUuc2V0U2NhbGUoY29tcGFjdCA/IDAuNDIgOiAwLjU1KTtcbiAgICB9XG4gICAgaWYgKHRoaXMucmV0aWNsZUhpbnRMYWJlbCkge1xuICAgICAgdGhpcy5yZXRpY2xlSGludExhYmVsLnNldFBvc2l0aW9uKHRoaXMucmV0aWNsZVgsIHRoaXMuaGVsaXhZICsgdGhpcy5oZWxpeEFtcCArIChjb21wYWN0ID8gMjQgOiAzNCkpO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBzZXRHZWFyKGdlYXJJZDogR2VhcklkKTogdm9pZCB7XG4gICAgdGhpcy5nZWFySWQgPSBnZWFySWQ7XG4gICAgdGhpcy5nZWFyID0gR0VBUl9DT05GSUdTW2dlYXJJZF07XG4gICAgdGhpcy5hcHBseUxheW91dCh0aGlzLnZpZXdXLCB0aGlzLnZpZXdIKTtcbiAgfVxuXG4gIHB1YmxpYyBzdGFydFJ1bihnZWFySWQ/OiBHZWFySWQpOiB2b2lkIHtcbiAgICBpZiAoZ2VhcklkKSB7XG4gICAgICB0aGlzLnNldEdlYXIoZ2VhcklkKTtcbiAgICB9XG4gICAgc291bmQudW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICBzb3VuZC5wbGF5VWkoKTtcblxuICAgIHRoaXMuc2NvcmUgPSAwO1xuICAgIHRoaXMucHVyaXR5ID0gMTAwO1xuICAgIHRoaXMuY29tYm8gPSAwO1xuICAgIHRoaXMubWF4Q29tYm8gPSAwO1xuICAgIHRoaXMuZ2VuZXNSZXBhaXJlZCA9IDA7XG4gICAgdGhpcy5vZmZUYXJnZXRDdXRzID0gMDtcbiAgICB0aGlzLmJsb2NrZXJzQ2xlYXJlZCA9IDA7XG4gICAgdGhpcy5zaGllbGRzID0gdGhpcy5nZWFyLnN0YXJ0aW5nU2hpZWxkcztcbiAgICB0aGlzLnN0YWdlSW5kZXggPSAwO1xuICAgIHRoaXMucGhhc2UgPSAncGxheWluZyc7XG4gICAgdGhpcy5kYW1hZ2VGbGFzaCA9IDA7XG4gICAgdGhpcy5zY3JlZW5TaGFrZSA9IDA7XG4gICAgdGhpcy5tYWdlbnRhU3VyZ2UgPSAwLjY7XG4gICAgdGhpcy5zdGF0dXNUb2FzdCA9ICcnO1xuICAgIHRoaXMuc3RhdHVzVG9hc3RUaW1lciA9IDA7XG5cbiAgICB0aGlzLmxvYWRTdGFnZSgwLCBmYWxzZSk7XG4gICAgdGhpcy5jYWxsYmFja3Mub25QYXVzZUNoYW5nZWQoZmFsc2UpO1xuICAgIHRoaXMuZW1pdEh1ZCgpO1xuICB9XG5cbiAgcHVibGljIHJldHVyblRvVGl0bGUoKTogdm9pZCB7XG4gICAgdGhpcy5waGFzZSA9ICd0aXRsZSc7XG4gICAgdGhpcy5jbGVhckJsb2NrZXJzKCk7XG4gICAgdGhpcy5yZXBhaXJTcHJpdGUuc2V0VmlzaWJsZShmYWxzZSk7XG4gICAgdGhpcy5jYWxsYmFja3Mub25QYXVzZUNoYW5nZWQoZmFsc2UpO1xuICAgIHRoaXMuZW1pdEh1ZCgpO1xuICB9XG5cbiAgcHVibGljIHNldFBhdXNlZChwYXVzZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICBpZiAocGF1c2VkICYmICh0aGlzLnBoYXNlID09PSAncGxheWluZycgfHwgdGhpcy5waGFzZSA9PT0gJ3NwbGljaW5nJykpIHtcbiAgICAgIHRoaXMucGhhc2UgPSAncGF1c2VkJztcbiAgICAgIHRoaXMuY2FsbGJhY2tzLm9uUGF1c2VDaGFuZ2VkKHRydWUpO1xuICAgIH0gZWxzZSBpZiAoIXBhdXNlZCAmJiB0aGlzLnBoYXNlID09PSAncGF1c2VkJykge1xuICAgICAgdGhpcy5waGFzZSA9IHRoaXMuY3V0R2FwV2lkdGggPiAwID8gJ3NwbGljaW5nJyA6ICdwbGF5aW5nJztcbiAgICAgIHRoaXMuY2FsbGJhY2tzLm9uUGF1c2VDaGFuZ2VkKGZhbHNlKTtcbiAgICB9XG4gICAgdGhpcy5lbWl0SHVkKCk7XG4gIH1cblxuICBwcml2YXRlIGxvYWRTdGFnZShpbmRleDogbnVtYmVyLCBpc1RpdGxlUHJldmlldzogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMuc3RhZ2VJbmRleCA9IGluZGV4O1xuICAgIHRoaXMuc3RhZ2UgPSBHRU5FX1NUQUdFU1tpbmRleCAlIEdFTkVfU1RBR0VTLmxlbmd0aF07XG4gICAgdGhpcy5jbGVhckJsb2NrZXJzKCk7XG4gICAgdGhpcy5wcm9qZWN0aWxlcyA9IFtdO1xuICAgIHRoaXMuY3V0R2FwV2lkdGggPSAwO1xuICAgIHRoaXMuY2FzOUN1dEFuaW0gPSAwO1xuICAgIHRoaXMucGFtV2FzQWxpZ25lZCA9IGZhbHNlO1xuICAgIHRoaXMucmVwYWlyU3ByaXRlLnNldFZpc2libGUoZmFsc2UpO1xuXG4gICAgLy8gQnVpbGQgcmVwZWF0aW5nIHN0cmFuZCBsYXlvdXQ6XG4gICAgLy8gWzggZmxhbmtdICsgWzIwLW50IGd1aWRlLVJOQSB0YXJnZXQgc2VnbWVudF0gKyBbMy1udCBQQU0gdGFnXSArIFsxMSBmbGFua10gPSA0MiBiYXNlcyBwZXIgbG9vcFxuICAgIGNvbnN0IGZsYW5rQmVmb3JlID0gODtcbiAgICBjb25zdCBmbGFua0FmdGVyID0gMTE7XG4gICAgY29uc3QgbXV0YXRlZFNldCA9IG5ldyBTZXQodGhpcy5zdGFnZS5tdXRhdGVkSW5kaWNlcyk7XG4gICAgdGhpcy5zbG90cyA9IFtdO1xuXG4gICAgbGV0IGN1cnNvciA9IDA7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBmbGFua0JlZm9yZTsgaSsrKSB7XG4gICAgICB0aGlzLnNsb3RzLnB1c2goe1xuICAgICAgICBzbG90SW5kZXg6IGN1cnNvcixcbiAgICAgICAgbG9jYWxYOiBjdXJzb3IgKiB0aGlzLnNsb3RTcGFjaW5nLFxuICAgICAgICBkbmFCYXNlOiBGTEFOS19CQVNFU1soaSAqIDcgKyBpbmRleCAqIDMpICUgNF0sXG4gICAgICAgIGtpbmQ6ICdmbGFuaycsXG4gICAgICAgIGdybmFJbmRleDogLTEsXG4gICAgICAgIG1hdGNoZWQ6IGZhbHNlLFxuICAgICAgICBsb2NrRmxhc2g6IDAsXG4gICAgICAgIHJlcGFpcmVkOiBmYWxzZSxcbiAgICAgIH0pO1xuICAgICAgY3Vyc29yKys7XG4gICAgfVxuXG4gICAgdGhpcy50YXJnZXRTbG90U3RhcnRJZHggPSBjdXJzb3I7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCAyMDsgaSsrKSB7XG4gICAgICBjb25zdCBpc011dCA9IG11dGF0ZWRTZXQuaGFzKGkpO1xuICAgICAgdGhpcy5zbG90cy5wdXNoKHtcbiAgICAgICAgc2xvdEluZGV4OiBjdXJzb3IsXG4gICAgICAgIGxvY2FsWDogY3Vyc29yICogdGhpcy5zbG90U3BhY2luZyxcbiAgICAgICAgZG5hQmFzZTogdGhpcy5zdGFnZS5zZXF1ZW5jZTIwW2ldLFxuICAgICAgICBraW5kOiBpc011dCA/ICdtdXRhdGVkJyA6ICdzY2FmZm9sZCcsXG4gICAgICAgIGdybmFJbmRleDogaSxcbiAgICAgICAgbWF0Y2hlZDogIWlzTXV0LCAvLyBDb25zZXJ2ZWQgc2NhZmZvbGQgYmFzZXMgYXJlIHByZS1wcmltZWQ7IG11dGF0ZWQgbG9jaSBuZWVkIHBsYXllciBsb2NrIVxuICAgICAgICBsb2NrRmxhc2g6IDAsXG4gICAgICAgIHJlcGFpcmVkOiBmYWxzZSxcbiAgICAgIH0pO1xuICAgICAgY3Vyc29yKys7XG4gICAgfVxuXG4gICAgdGhpcy5wYW1TdGFydElkeCA9IGN1cnNvcjtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDM7IGkrKykge1xuICAgICAgdGhpcy5zbG90cy5wdXNoKHtcbiAgICAgICAgc2xvdEluZGV4OiBjdXJzb3IsXG4gICAgICAgIGxvY2FsWDogY3Vyc29yICogdGhpcy5zbG90U3BhY2luZyxcbiAgICAgICAgZG5hQmFzZTogdGhpcy5zdGFnZS5wYW1UYWdbaV0sXG4gICAgICAgIGtpbmQ6ICdwYW0nLFxuICAgICAgICBncm5hSW5kZXg6IC0xLFxuICAgICAgICBtYXRjaGVkOiBmYWxzZSxcbiAgICAgICAgbG9ja0ZsYXNoOiAwLFxuICAgICAgICByZXBhaXJlZDogZmFsc2UsXG4gICAgICB9KTtcbiAgICAgIGN1cnNvcisrO1xuICAgIH1cblxuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgZmxhbmtBZnRlcjsgaSsrKSB7XG4gICAgICB0aGlzLnNsb3RzLnB1c2goe1xuICAgICAgICBzbG90SW5kZXg6IGN1cnNvcixcbiAgICAgICAgbG9jYWxYOiBjdXJzb3IgKiB0aGlzLnNsb3RTcGFjaW5nLFxuICAgICAgICBkbmFCYXNlOiBGTEFOS19CQVNFU1soaSAqIDUgKyBpbmRleCAqIDIgKyAxKSAlIDRdLFxuICAgICAgICBraW5kOiAnZmxhbmsnLFxuICAgICAgICBncm5hSW5kZXg6IC0xLFxuICAgICAgICBtYXRjaGVkOiBmYWxzZSxcbiAgICAgICAgbG9ja0ZsYXNoOiAwLFxuICAgICAgICByZXBhaXJlZDogZmFsc2UsXG4gICAgICB9KTtcbiAgICAgIGN1cnNvcisrO1xuICAgIH1cblxuICAgIHRoaXMuc3RyYW5kUGVyaW9kUHggPSBjdXJzb3IgKiB0aGlzLnNsb3RTcGFjaW5nO1xuXG4gICAgLy8gUG9zaXRpb24gdGhlIHRhcmdldCBzZWdtZW50IHNvIGl0IGVudGVycyBzbW9vdGhseSBmcm9tIHRoZSByaWdodC1jZW50ZXJcbiAgICAvLyBnaXZpbmcgdGhlIHBsYXllciBpbW1lZGlhdGUgdmlzaWJpbGl0eSBvZiB0aGUgZmlyc3QgbXV0YXRlZCBiYXNlc1xuICAgIGNvbnN0IGZpcnN0VGFyZ2V0TG9jYWxYID0gdGhpcy50YXJnZXRTbG90U3RhcnRJZHggKiB0aGlzLnNsb3RTcGFjaW5nO1xuICAgIHRoaXMuc3RyYW5kT2Zmc2V0WCA9IGlzVGl0bGVQcmV2aWV3XG4gICAgICA/IHRoaXMudmlld1cgKiAwLjIgLSBmaXJzdFRhcmdldExvY2FsWFxuICAgICAgOiB0aGlzLnJldGljbGVYICsgdGhpcy52aWV3VyAqIDAuMTQgLSBmaXJzdFRhcmdldExvY2FsWDtcblxuICAgIHRoaXMuYmxvY2tlclNwYXduVGltZXIgPSB0aGlzLnN0YWdlLmJsb2NrZXJJbnRlcnZhbCA+IDAgPyBNYXRoLm1heCgzLjUsIHRoaXMuc3RhZ2UuYmxvY2tlckludGVydmFsICogMC43KSA6IDk5OTtcbiAgICB0aGlzLnRyaWdnZXJFbmVyZ3lXYXZlKHRoaXMucmV0aWNsZVgsIDB4ZmYyYTlkLCAxLjApO1xuICB9XG5cbiAgcHJpdmF0ZSBnZXRTbG90V29ybGRYKHNsb3Q6IFN0cmFuZFNsb3QpOiBudW1iZXIge1xuICAgIGxldCB4ID0gc2xvdC5sb2NhbFggKyB0aGlzLnN0cmFuZE9mZnNldFg7XG4gICAgLy8gV3JhcCBzZWFtbGVzc2x5IGFyb3VuZCBzdHJhbmRQZXJpb2RQeCBzbyB0aGUgZ2Vub21lIHNjcm9sbHMgZm9yZXZlclxuICAgIHdoaWxlICh4IDwgLXRoaXMuc2xvdFNwYWNpbmcgKiA2KSB4ICs9IHRoaXMuc3RyYW5kUGVyaW9kUHg7XG4gICAgd2hpbGUgKHggPiB0aGlzLnN0cmFuZFBlcmlvZFB4IC0gdGhpcy5zbG90U3BhY2luZyAqIDYpIHggLT0gdGhpcy5zdHJhbmRQZXJpb2RQeDtcbiAgICByZXR1cm4geDtcbiAgfVxuXG4gIHByaXZhdGUgZ2V0TmV4dFVubWF0Y2hlZFNsb3QoKTogU3RyYW5kU2xvdCB8IG51bGwge1xuICAgIGZvciAobGV0IGkgPSB0aGlzLnRhcmdldFNsb3RTdGFydElkeDsgaSA8IHRoaXMudGFyZ2V0U2xvdFN0YXJ0SWR4ICsgMjA7IGkrKykge1xuICAgICAgY29uc3QgcyA9IHRoaXMuc2xvdHNbaV07XG4gICAgICBpZiAocyAmJiBzLmtpbmQgPT09ICdtdXRhdGVkJyAmJiAhcy5tYXRjaGVkKSB7XG4gICAgICAgIHJldHVybiBzO1xuICAgICAgfVxuICAgIH1cbiAgICByZXR1cm4gbnVsbDtcbiAgfVxuXG4gIHByaXZhdGUgaXNBbGxNYXRjaGVkKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiB0aGlzLmdldE5leHRVbm1hdGNoZWRTbG90KCkgPT09IG51bGw7XG4gIH1cblxuICBwcml2YXRlIGdldFBhbUNlbnRlcldvcmxkWCgpOiBudW1iZXIge1xuICAgIGNvbnN0IG1pZFBhbSA9IHRoaXMuc2xvdHNbdGhpcy5wYW1TdGFydElkeCArIDFdO1xuICAgIHJldHVybiBtaWRQYW0gPyB0aGlzLmdldFNsb3RXb3JsZFgobWlkUGFtKSA6IC05OTk7XG4gIH1cblxuICBwcml2YXRlIGlzUGFtQWxpZ25lZCgpOiBib29sZWFuIHtcbiAgICBjb25zdCBwYW1YID0gdGhpcy5nZXRQYW1DZW50ZXJXb3JsZFgoKTtcbiAgICByZXR1cm4gTWF0aC5hYnMocGFtWCAtIHRoaXMucmV0aWNsZVgpIDw9IHRoaXMucmV0aWNsZUhhbGZXO1xuICB9XG5cbiAgcHJpdmF0ZSBnZXRBY3RpdmVCbG9ja2VycygpOiBWaXJhbEJsb2NrZXJFbnRpdHlbXSB7XG4gICAgcmV0dXJuIHRoaXMuYmxvY2tlcnMuZmlsdGVyKChiKSA9PiBiLmFsaXZlKTtcbiAgfVxuXG4gIHB1YmxpYyBpbnB1dEJhc2Uocm5hQmFzZTogUm5hQmFzZSk6IHZvaWQge1xuICAgIGlmICh0aGlzLnBoYXNlICE9PSAncGxheWluZycpIHJldHVybjtcbiAgICBzb3VuZC51bmxvY2tBbmRTdGFydEJnbSgpO1xuXG4gICAgY29uc3QgbmV4dFNsb3QgPSB0aGlzLmdldE5leHRVbm1hdGNoZWRTbG90KCk7XG4gICAgaWYgKCFuZXh0U2xvdCkge1xuICAgICAgLy8gQWxsIGd1aWRlLVJOQSBiYXNlcyBhbHJlYWR5IGxvY2tlZDsgZ2VudGx5IHJlbWluZCBwbGF5ZXIgdG8gY3V0IGF0IFBBTVxuICAgICAgdGhpcy5zaG93VG9hc3QoJ0dVSURFLVJOQSBMT0NLRUQgXHUyMDE0IEZJUkUgQ0FTOSBBVCBQQU0gVEFHIScsICdwYW0tcmVhZHknLCAxLjQpO1xuICAgICAgc291bmQucGxheVVpKCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgaWYgKHJuYU1hdGNoZXNEbmEocm5hQmFzZSwgbmV4dFNsb3QuZG5hQmFzZSkpIHtcbiAgICAgIG5leHRTbG90Lm1hdGNoZWQgPSB0cnVlO1xuICAgICAgbmV4dFNsb3QubG9ja0ZsYXNoID0gMS4wO1xuICAgICAgdGhpcy5jb21ibysrO1xuICAgICAgdGhpcy5tYXhDb21ibyA9IE1hdGgubWF4KHRoaXMubWF4Q29tYm8sIHRoaXMuY29tYm8pO1xuICAgICAgdGhpcy5zY29yZSArPSAxMjAgKyB0aGlzLmNvbWJvICogMjU7XG4gICAgICB0aGlzLm1hZ2VudGFTdXJnZSA9IE1hdGgubWluKDEuNCwgdGhpcy5tYWdlbnRhU3VyZ2UgKyAwLjQ1KTtcblxuICAgICAgc291bmQucGxheUxvY2sodGhpcy5jb21ibyk7XG5cbiAgICAgIC8vIExhdW5jaCBtYWduZXRpYyBiYXNlLXBhaXIgbG9jayBwcm9qZWN0aWxlIGZyb20gYm90dG9tIGNvbnNvbGUgdG8gdGhlIEROQSBzbG90XG4gICAgICBjb25zdCB0YXJnZXRYID0gdGhpcy5nZXRTbG90V29ybGRYKG5leHRTbG90KTtcbiAgICAgIHRoaXMucHJvamVjdGlsZXMucHVzaCh7XG4gICAgICAgIHN0YXJ0WDogdGhpcy52aWV3VyAqIDAuMzIsXG4gICAgICAgIHN0YXJ0WTogdGhpcy52aWV3SCAtIDcyLFxuICAgICAgICB0YXJnZXRTbG90SW5kZXg6IG5leHRTbG90LnNsb3RJbmRleCxcbiAgICAgICAgcm5hQmFzZSxcbiAgICAgICAgY29sb3I6IGdldERuYUJhc2VDb2xvcihuZXh0U2xvdC5kbmFCYXNlKSxcbiAgICAgICAgdDogMCxcbiAgICAgICAgZHVyYXRpb246IDAuMjIgLyB0aGlzLmdlYXIubG9ja0FuaW1TcGVlZCxcbiAgICAgIH0pO1xuXG4gICAgICB0aGlzLnRyaWdnZXJFbmVyZ3lXYXZlKHRhcmdldFgsIDB4ZmYyYTlkLCAwLjg1KTtcbiAgICAgIHRoaXMuc3Bhd25CdXJzdCh0YXJnZXRYLCB0aGlzLmhlbGl4WSwgMHgwMGYwZmYsIDEwKTtcblxuICAgICAgaWYgKHRoaXMuaXNBbGxNYXRjaGVkKCkpIHtcbiAgICAgICAgdGhpcy5zaG93VG9hc3QoJ0dVSURFLVJOQSBDT01QTEVURSEgQUxJR04gUEFNIChOR0cpICYgQ1VUIScsICdwYW0tcmVhZHknLCAyLjQpO1xuICAgICAgICBzb3VuZC5wbGF5UGFtUGluZygpO1xuICAgICAgICB0aGlzLnRyaWdnZXJFbmVyZ3lXYXZlKHRhcmdldFgsIDB4MDBmZmE2LCAxLjE1KTtcbiAgICAgIH1cbiAgICB9IGVsc2Uge1xuICAgICAgLy8gV3JvbmcgY29tcGxlbWVudGFyeSBiYXNlIVxuICAgICAgdGhpcy5jb21ibyA9IDA7XG4gICAgICBzb3VuZC5wbGF5T2ZmVGFyZ2V0KCk7XG4gICAgICB0aGlzLnNjcmVlblNoYWtlID0gMC4yMjtcblxuICAgICAgaWYgKHRoaXMuc2hpZWxkcyA+IDApIHtcbiAgICAgICAgdGhpcy5zaGllbGRzLS07XG4gICAgICAgIHRoaXMuc2hvd1RvYXN0KCdNSVNNQVRDSCBBQlNPUkJFRCBCWSBTSElFTERFRCBQUk9CRSEnLCAnbm9ybWFsJywgMS42KTtcbiAgICAgICAgdGhpcy5zcGF3bkJ1cnN0KHRoaXMucmV0aWNsZVgsIHRoaXMuaGVsaXhZLCAweDAwZjBmZiwgMTQpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy5wdXJpdHkgPSBNYXRoLm1heCgwLCB0aGlzLnB1cml0eSAtIDUpO1xuICAgICAgICB0aGlzLmRhbWFnZUZsYXNoID0gMC4zNTtcbiAgICAgICAgY29uc3QgZXhwZWN0ZWQgPSBkbmFUb1JuYUNvbXBsZW1lbnQobmV4dFNsb3QuZG5hQmFzZSk7XG4gICAgICAgIHRoaXMuc2hvd1RvYXN0KGBCQVNFIE1JU01BVENIISBETkEgJHtuZXh0U2xvdC5kbmFCYXNlfSBQQUlSUyBXSVRIICR7ZXhwZWN0ZWR9YCwgJ2FsZXJ0JywgMS43KTtcbiAgICAgICAgdGhpcy5jaGVja1B1cml0eUZhaWx1cmUoKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICB0aGlzLmVtaXRIdWQoKTtcbiAgfVxuXG4gIHB1YmxpYyB0cmlnZ2VyQ3V0T3JTcGxpY2UoKTogdm9pZCB7XG4gICAgc291bmQudW5sb2NrQW5kU3RhcnRCZ20oKTtcblxuICAgIGlmICh0aGlzLnBoYXNlID09PSAnc3BsaWNpbmcnKSB7XG4gICAgICB0aGlzLmNvbXBsZXRlU3BsaWNlKCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgaWYgKHRoaXMucGhhc2UgIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuXG4gICAgY29uc3QgYWN0aXZlQmxvY2tlcnMgPSB0aGlzLmdldEFjdGl2ZUJsb2NrZXJzKCk7XG4gICAgaWYgKGFjdGl2ZUJsb2NrZXJzLmxlbmd0aCA+IDAgJiYgYWN0aXZlQmxvY2tlcnMuc29tZSgoYikgPT4gTWF0aC5hYnMoYi54IC0gdGhpcy5yZXRpY2xlWCkgPCAxNzApKSB7XG4gICAgICAvLyBWaXJhbCBibG9ja2VyIHNoaWVsZGluZyB0aGUgY3V0IHNpdGUhXG4gICAgICBpZiAodGhpcy5zaGllbGRzID4gMCkge1xuICAgICAgICB0aGlzLnNoaWVsZHMtLTtcbiAgICAgICAgZm9yIChjb25zdCBiIG9mIGFjdGl2ZUJsb2NrZXJzKSB7XG4gICAgICAgICAgdGhpcy5zaGF0dGVyQmxvY2tlcihiKTtcbiAgICAgICAgfVxuICAgICAgICB0aGlzLnNob3dUb2FzdCgnU0hJRUxERUQgUFJPQkUgREVGTEVDVEVEIFZJUkFMIEJMT0NLRVIhJywgJ25vcm1hbCcsIDEuNik7XG4gICAgICAgIHRoaXMuZW1pdEh1ZCgpO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBzb3VuZC5wbGF5QmxvY2tlckxhdGNoKCk7XG4gICAgICB0aGlzLnNjcmVlblNoYWtlID0gMC4yODtcbiAgICAgIHRoaXMuc2hvd1RvYXN0KCdTSVRFIFNISUVMREVEIEJZIFZJUkFMIEJMT0NLRVIhIFBVTFNFIENMRUFSIChFKScsICdhbGVydCcsIDEuOCk7XG4gICAgICB0aGlzLmVtaXRIdWQoKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICB0aGlzLmNhczlDdXRBbmltID0gMS4wO1xuXG4gICAgaWYgKHRoaXMuaXNBbGxNYXRjaGVkKCkgJiYgdGhpcy5pc1BhbUFsaWduZWQoKSkge1xuICAgICAgLy8gQ0xFQU4gQ0FTOSBDVVQhXG4gICAgICBzb3VuZC5wbGF5Q3V0KCk7XG4gICAgICB0aGlzLnBoYXNlID0gJ3NwbGljaW5nJztcbiAgICAgIHRoaXMuc3BsaWNlVGltZXIgPSB0aGlzLnNwbGljZUR1cmF0aW9uO1xuICAgICAgdGhpcy5jdXRHYXBXaWR0aCA9IDc2O1xuICAgICAgdGhpcy5zY29yZSArPSA1MDAgKyB0aGlzLmNvbWJvICogNDA7XG4gICAgICB0aGlzLm1hZ2VudGFTdXJnZSA9IDEuNjtcbiAgICAgIHRoaXMuc2NyZWVuU2hha2UgPSAwLjI1O1xuXG4gICAgICB0aGlzLnRyaWdnZXJFbmVyZ3lXYXZlKHRoaXMucmV0aWNsZVgsIDB4ZmYyYTlkLCAxLjUpO1xuICAgICAgdGhpcy5zcGF3bkJ1cnN0KHRoaXMucmV0aWNsZVgsIHRoaXMuaGVsaXhZLCAweGZmMmE5ZCwgMjIpO1xuICAgICAgdGhpcy5zcGF3bkJ1cnN0KHRoaXMucmV0aWNsZVgsIHRoaXMuaGVsaXhZLCAweDAwZjBmZiwgMTgpO1xuICAgICAgdGhpcy5zcGF3bkNhbGxvdXQodGhpcy5yZXRpY2xlWCwgdGhpcy5oZWxpeFkgLSA4MiwgJ0NMRUFOIENBUzkgQ1VUIScsICcjMDBmMGZmJyk7XG4gICAgICB0aGlzLnNob3dUb2FzdCgnRE9VQkxFLVNUUkFORCBCUkVBSyBDTEVBTiEgSU5TRVJUIFJFUEFJUiBURU1QTEFURSAoU1BBQ0UpJywgJ3NwbGljZS1yZWFkeScsIDMuNSk7XG5cbiAgICAgIC8vIFNob3cgZG9ub3IgcmVwYWlyIHRlbXBsYXRlIGdsaWRpbmcgaW4gYWJvdmUgdGhlIGdhcFxuICAgICAgdGhpcy5yZXBhaXJTcHJpdGUuc2V0VmlzaWJsZSh0cnVlKTtcbiAgICAgIHRoaXMucmVwYWlyU3ByaXRlLnNldFBvc2l0aW9uKHRoaXMucmV0aWNsZVgsIHRoaXMuaGVsaXhZIC0gMTI1KTtcbiAgICAgIHRoaXMucmVwYWlyU3ByaXRlLnNldEFscGhhKDEpO1xuICAgIH0gZWxzZSB7XG4gICAgICAvLyBPRkYtVEFSR0VUIENVVCBQRU5BTFRZIVxuICAgICAgc291bmQucGxheU9mZlRhcmdldCgpO1xuICAgICAgdGhpcy5jb21ibyA9IDA7XG4gICAgICB0aGlzLnNjcmVlblNoYWtlID0gMC40MjtcblxuICAgICAgaWYgKHRoaXMuc2hpZWxkcyA+IDApIHtcbiAgICAgICAgdGhpcy5zaGllbGRzLS07XG4gICAgICAgIHRoaXMuc2hvd1RvYXN0KCdPRkYtVEFSR0VUIFNMSVAgQkxPQ0tFRCBCWSBTSElFTERFRCBQUk9CRSEnLCAnbm9ybWFsJywgMS44KTtcbiAgICAgICAgdGhpcy5zcGF3bkNhbGxvdXQodGhpcy5yZXRpY2xlWCwgdGhpcy5oZWxpeFkgLSA3NiwgJ1NISUVMREVEIScsICcjMDBmMGZmJyk7XG4gICAgICAgIHRoaXMuc3Bhd25CdXJzdCh0aGlzLnJldGljbGVYLCB0aGlzLmhlbGl4WSwgMHgwMGYwZmYsIDE2KTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMub2ZmVGFyZ2V0Q3V0cysrO1xuICAgICAgICB0aGlzLnB1cml0eSA9IE1hdGgubWF4KDAsIHRoaXMucHVyaXR5IC0gMTgpO1xuICAgICAgICB0aGlzLmRhbWFnZUZsYXNoID0gMC42NTtcbiAgICAgICAgY29uc3QgcmVhc29uID0gIXRoaXMuaXNBbGxNYXRjaGVkKCkgPyAnR1VJREUtUk5BIElOQ09NUExFVEUnIDogJ1BBTSBUQUcgTk9UIEFMSUdORUQnO1xuICAgICAgICB0aGlzLnNob3dUb2FzdChgT0ZGLVRBUkdFVCBDVVQhICgke3JlYXNvbn0pIC0xOCUgUFVSSVRZYCwgJ2FsZXJ0JywgMi4wKTtcbiAgICAgICAgdGhpcy5zcGF3bkNhbGxvdXQodGhpcy5yZXRpY2xlWCwgdGhpcy5oZWxpeFkgLSA3NiwgJ09GRi1UQVJHRVQgQ1VUIScsICcjZmYzYjVjJyk7XG4gICAgICAgIHRoaXMuc3Bhd25CdXJzdCh0aGlzLnJldGljbGVYLCB0aGlzLmhlbGl4WSwgMHhmZjNiNWMsIDIyKTtcbiAgICAgICAgdGhpcy5jaGVja1B1cml0eUZhaWx1cmUoKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICB0aGlzLmVtaXRIdWQoKTtcbiAgfVxuXG4gIHByaXZhdGUgY29tcGxldGVTcGxpY2UoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMucGhhc2UgIT09ICdzcGxpY2luZycpIHJldHVybjtcblxuICAgIHNvdW5kLnBsYXlSZXBhaXIoKTtcbiAgICBzb3VuZC5wbGF5QXBwbGF1c2UoKTtcblxuICAgIHRoaXMucGhhc2UgPSAnc3RhZ2VfY2xlYXInO1xuICAgIHRoaXMuc3RhZ2VDbGVhclRpbWVyID0gMi4wO1xuICAgIHRoaXMuZ2VuZXNSZXBhaXJlZCsrO1xuICAgIHRoaXMuY3V0R2FwV2lkdGggPSAwO1xuXG4gICAgLy8gTWFyayBhbGwgdGFyZ2V0IHNsb3RzIHJlcGFpcmVkXG4gICAgZm9yIChsZXQgaSA9IHRoaXMudGFyZ2V0U2xvdFN0YXJ0SWR4OyBpIDwgdGhpcy50YXJnZXRTbG90U3RhcnRJZHggKyAyMDsgaSsrKSB7XG4gICAgICBpZiAodGhpcy5zbG90c1tpXSkge1xuICAgICAgICB0aGlzLnNsb3RzW2ldLnJlcGFpcmVkID0gdHJ1ZTtcbiAgICAgICAgdGhpcy5zbG90c1tpXS5sb2NrRmxhc2ggPSAxLjA7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gUmVwYWlyIGJvbnVzICsgc2xpZ2h0IHB1cml0eSByZXN0b3JhdGlvbiBmb3IgY2xlYW4gcmVwYWlyXG4gICAgY29uc3QgdGltaW5nQm9udXMgPSBNYXRoLnJvdW5kKE1hdGgubWF4KDEwMCwgKHRoaXMuc3BsaWNlVGltZXIgLyB0aGlzLnNwbGljZUR1cmF0aW9uKSAqIDM1MCkpO1xuICAgIHRoaXMuc2NvcmUgKz0gODAwICsgdGltaW5nQm9udXMgKyB0aGlzLmNvbWJvICogNTA7XG4gICAgdGhpcy5wdXJpdHkgPSBNYXRoLm1pbigxMDAsIHRoaXMucHVyaXR5ICsgNCk7XG4gICAgdGhpcy5tYWdlbnRhU3VyZ2UgPSAyLjA7XG5cbiAgICAvLyBTbmFwIHJlcGFpciB0ZW1wbGF0ZSBpbnRvIHN0cmFuZCB0aGVuIGZhZGUgb3V0XG4gICAgdGhpcy5yZXBhaXJTcHJpdGUuc2V0UG9zaXRpb24odGhpcy5yZXRpY2xlWCwgdGhpcy5oZWxpeFkpO1xuXG4gICAgLy8gQ2VsbHVsYXIgQXBwbGF1c2UgVkZYIVxuICAgIHRoaXMudHJpZ2dlckVuZXJneVdhdmUodGhpcy5yZXRpY2xlWCwgMHgwMGZmYTYsIDEuOCk7XG4gICAgdGhpcy50cmlnZ2VyRW5lcmd5V2F2ZSh0aGlzLnJldGljbGVYLCAweGZmMmE5ZCwgMS42KTtcbiAgICB0aGlzLnNwYXduQnVyc3QodGhpcy5yZXRpY2xlWCwgdGhpcy5oZWxpeFksIDB4MDBmZmE2LCAzMCk7XG4gICAgdGhpcy5zcGF3bkJ1cnN0KHRoaXMucmV0aWNsZVgsIHRoaXMuaGVsaXhZLCAweGZmMmE5ZCwgMjQpO1xuICAgIHRoaXMuc3Bhd25CdXJzdCh0aGlzLnJldGljbGVYLCB0aGlzLmhlbGl4WSwgMHgwMGYwZmYsIDIyKTtcbiAgICAvLyBDZWxlYnJhdG9yeSBleHBhbmRpbmcgY2VsbHVsYXIgYXBwbGF1c2UgcmluZ3NcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDQ7IGkrKykge1xuICAgICAgdGhpcy5wYXJ0aWNsZXMucHVzaCh7XG4gICAgICAgIHg6IHRoaXMucmV0aWNsZVggKyBQaGFzZXIuTWF0aC5CZXR3ZWVuKC05MCwgOTApLFxuICAgICAgICB5OiB0aGlzLmhlbGl4WSArIFBoYXNlci5NYXRoLkJldHdlZW4oLTYwLCA2MCksXG4gICAgICAgIHZ4OiAwLFxuICAgICAgICB2eTogLTEyLFxuICAgICAgICBsaWZlOiAwLjkgKyBpICogMC4xNSxcbiAgICAgICAgbWF4TGlmZTogMC45ICsgaSAqIDAuMTUsXG4gICAgICAgIHNpemU6IDE2ICsgaSAqIDEwLFxuICAgICAgICBjb2xvcjogaSAlIDIgPT09IDAgPyAweDAwZmZhNiA6IDB4ZmYyYTlkLFxuICAgICAgICByaW5nOiB0cnVlLFxuICAgICAgfSk7XG4gICAgfVxuXG4gICAgdGhpcy5zcGF3bkNhbGxvdXQodGhpcy5yZXRpY2xlWCwgdGhpcy5oZWxpeFkgLSA5NiwgJ0NMRUFOIFNQTElDRSEnLCAnIzAwZmZhNicpO1xuICAgIHRoaXMuc3Bhd25DYWxsb3V0KHRoaXMucmV0aWNsZVggKyA0MCwgdGhpcy5oZWxpeFkgLSA1NiwgJ0NFTExVTEFSIEFQUExBVVNFIScsICcjZmY2ZWMwJyk7XG4gICAgdGhpcy5zaG93VG9hc3QoYEdFTkUgJHt0aGlzLnN0YWdlLmNvZGV9IFJFUEFJUkVEISBDRUxMVUxBUiBBUFBMQVVTRSFgLCAnc3BsaWNlLXJlYWR5JywgMi4wKTtcbiAgICB0aGlzLmNsZWFyQmxvY2tlcnMoKTtcbiAgICB0aGlzLmVtaXRIdWQoKTtcbiAgfVxuXG4gIHB1YmxpYyB0cmlnZ2VyUHVsc2VDbGVhcigpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5waGFzZSAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG4gICAgc291bmQudW5sb2NrQW5kU3RhcnRCZ20oKTtcblxuICAgIGNvbnN0IGFjdGl2ZSA9IHRoaXMuZ2V0QWN0aXZlQmxvY2tlcnMoKTtcbiAgICBpZiAoYWN0aXZlLmxlbmd0aCA9PT0gMCkge1xuICAgICAgc291bmQucGxheVVpKCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgLy8gSGl0IHRoZSBjbG9zZXN0IGJsb2NrZXIgdG8gdGhlIHJldGljbGVcbiAgICBhY3RpdmUuc29ydCgoYSwgYikgPT4gTWF0aC5hYnMoYS54IC0gdGhpcy5yZXRpY2xlWCkgLSBNYXRoLmFicyhiLnggLSB0aGlzLnJldGljbGVYKSk7XG4gICAgdGhpcy5kYW1hZ2VCbG9ja2VyKGFjdGl2ZVswXSk7XG4gIH1cblxuICBwcml2YXRlIGRhbWFnZUJsb2NrZXIoYmxrOiBWaXJhbEJsb2NrZXJFbnRpdHkpOiB2b2lkIHtcbiAgICBpZiAoIWJsay5hbGl2ZSkgcmV0dXJuO1xuICAgIGJsay5ocCAtPSAxO1xuICAgIGJsay5oaXRGbGFzaCA9IDEuMDtcbiAgICB0aGlzLnNwYXduQnVyc3QoYmxrLngsIGJsay55LCAweDAwZjBmZiwgMTIpO1xuXG4gICAgaWYgKGJsay5ocCA8PSAwKSB7XG4gICAgICB0aGlzLnNoYXR0ZXJCbG9ja2VyKGJsayk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHNvdW5kLnBsYXlCbG9ja2VyTGF0Y2goKTtcbiAgICAgIHRoaXMuc2hvd1RvYXN0KCdWSVJBTCBCTE9DS0VSIENSQUNLRUQgXHUyMDE0IFBVTFNFIEFHQUlOIScsICdub3JtYWwnLCAxLjIpO1xuICAgIH1cbiAgICB0aGlzLmVtaXRIdWQoKTtcbiAgfVxuXG4gIHByaXZhdGUgc2hhdHRlckJsb2NrZXIoYmxrOiBWaXJhbEJsb2NrZXJFbnRpdHkpOiB2b2lkIHtcbiAgICBpZiAoIWJsay5hbGl2ZSkgcmV0dXJuO1xuICAgIGJsay5hbGl2ZSA9IGZhbHNlO1xuICAgIHRoaXMuYmxvY2tlcnNDbGVhcmVkKys7XG4gICAgdGhpcy5zY29yZSArPSAyMjA7XG4gICAgc291bmQucGxheUJsb2NrZXJDbGVhcigpO1xuICAgIHRoaXMuc3Bhd25CdXJzdChibGsueCwgYmxrLnksIDB4ZmZiMDIwLCAyMCk7XG4gICAgdGhpcy5zcGF3bkJ1cnN0KGJsay54LCBibGsueSwgMHhmZjJhOWQsIDE0KTtcbiAgICB0aGlzLnNwYXduQ2FsbG91dChibGsueCwgYmxrLnkgLSAzNiwgJ0JMT0NLRVIgQ0xFQVJFRCArMjIwJywgJyNmZmIwMjAnKTtcblxuICAgIGNvbnN0IHNwciA9IHRoaXMuYmxvY2tlclNwcml0ZXMuZ2V0KGJsay5pZCk7XG4gICAgaWYgKHNwcikge1xuICAgICAgc3ByLmRlc3Ryb3koKTtcbiAgICAgIHRoaXMuYmxvY2tlclNwcml0ZXMuZGVsZXRlKGJsay5pZCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBjbGVhckJsb2NrZXJzKCk6IHZvaWQge1xuICAgIGZvciAoY29uc3Qgc3ByIG9mIHRoaXMuYmxvY2tlclNwcml0ZXMudmFsdWVzKCkpIHtcbiAgICAgIHNwci5kZXN0cm95KCk7XG4gICAgfVxuICAgIHRoaXMuYmxvY2tlclNwcml0ZXMuY2xlYXIoKTtcbiAgICB0aGlzLmJsb2NrZXJzID0gW107XG4gIH1cblxuICBwcml2YXRlIHNwYXduVmlyYWxCbG9ja2VyKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLmdldEFjdGl2ZUJsb2NrZXJzKCkubGVuZ3RoID49IHRoaXMuc3RhZ2UubWF4QmxvY2tlcnMpIHJldHVybjtcblxuICAgIC8vIEF0dGFjaCBuZWFyIHRoZSBQQU0gb3IgdGFyZ2V0IHNlZ21lbnRcbiAgICBjb25zdCBhdHRhY2hTbG90ID0gdGhpcy5zbG90c1t0aGlzLnBhbVN0YXJ0SWR4XSA/PyB0aGlzLnNsb3RzW3RoaXMudGFyZ2V0U2xvdFN0YXJ0SWR4ICsgMTBdO1xuICAgIGlmICghYXR0YWNoU2xvdCkgcmV0dXJuO1xuXG4gICAgLy8gSWYgU2hpZWxkZWQgUHJvYmUgaGFzIGNoYXJnZXMgYW5kIGJsb2NrZXIgdHJpZXMgdG8gbGF0Y2ggbmVhciByZXRpY2xlLCBhdXRvLWRlZmxlY3QhXG4gICAgY29uc3Qgd29ybGRYID0gdGhpcy5nZXRTbG90V29ybGRYKGF0dGFjaFNsb3QpO1xuICAgIGlmICh0aGlzLnNoaWVsZHMgPiAwICYmIE1hdGguYWJzKHdvcmxkWCAtIHRoaXMucmV0aWNsZVgpIDwgMzQwKSB7XG4gICAgICB0aGlzLnNoaWVsZHMtLTtcbiAgICAgIHRoaXMuYmxvY2tlcnNDbGVhcmVkKys7XG4gICAgICB0aGlzLnNjb3JlICs9IDE4MDtcbiAgICAgIHNvdW5kLnBsYXlCbG9ja2VyQ2xlYXIoKTtcbiAgICAgIHRoaXMuc3Bhd25CdXJzdCh3b3JsZFgsIHRoaXMuaGVsaXhZLCAweDAwZjBmZiwgMTgpO1xuICAgICAgdGhpcy5zcGF3bkNhbGxvdXQod29ybGRYLCB0aGlzLmhlbGl4WSAtIDYwLCAnUFJPQkUgREVGTEVDVEVEIEJMT0NLRVIhJywgJyMwMGYwZmYnKTtcbiAgICAgIHRoaXMuZW1pdEh1ZCgpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGNvbnN0IGlkID0gdGhpcy5uZXh0QmxvY2tlcklkKys7XG4gICAgY29uc3QgaHAgPSB0aGlzLmdlYXIuYmxvY2tlckhpdHNUb0NsZWFyO1xuICAgIGNvbnN0IGJsazogVmlyYWxCbG9ja2VyRW50aXR5ID0ge1xuICAgICAgaWQsXG4gICAgICBsb2NhbFg6IGF0dGFjaFNsb3QubG9jYWxYICsgUGhhc2VyLk1hdGguQmV0d2VlbigtMjQsIDI0KSxcbiAgICAgIHg6IHdvcmxkWCxcbiAgICAgIHk6IHRoaXMuaGVsaXhZIC0gMTkwLFxuICAgICAgbGF0Y2hQcm9ncmVzczogMCxcbiAgICAgIGhwLFxuICAgICAgbWF4SHA6IGhwLFxuICAgICAgaGl0Rmxhc2g6IDAsXG4gICAgICBhbGl2ZTogdHJ1ZSxcbiAgICB9O1xuXG4gICAgdGhpcy5ibG9ja2Vycy5wdXNoKGJsayk7XG5cbiAgICBjb25zdCBzcHIgPSB0aGlzLmFkZC5pbWFnZShibGsueCwgYmxrLnksICd2aXJhbF9ibG9ja2VyJyk7XG4gICAgc3ByLnNldERlcHRoKDIwKTtcbiAgICBzcHIuc2V0U2NhbGUodGhpcy52aWV3SCA8IDUwMCA/IDAuMzQgOiAwLjQyKTtcbiAgICB0aGlzLmJsb2NrZXJTcHJpdGVzLnNldChpZCwgc3ByKTtcblxuICAgIHNvdW5kLnBsYXlCbG9ja2VyTGF0Y2goKTtcbiAgICB0aGlzLnNob3dUb2FzdCgnVklSQUwgREVGRU5TRSBCTE9DS0VSIERFVEVDVEVEISBQUkVTUyBFIE9SIFRBUCBUTyBDTEVBUicsICdhbGVydCcsIDIuMik7XG4gICAgdGhpcy5lbWl0SHVkKCk7XG4gIH1cblxuICBwcml2YXRlIGNoZWNrUHVyaXR5RmFpbHVyZSgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5wdXJpdHkgPD0gMCAmJiB0aGlzLnBoYXNlICE9PSAnZ2FtZW92ZXInKSB7XG4gICAgICB0aGlzLnB1cml0eSA9IDA7XG4gICAgICB0aGlzLmZpbmlzaFJ1bihmYWxzZSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBmaW5pc2hSdW4odmljdG9yeTogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMucGhhc2UgPSAnZ2FtZW92ZXInO1xuICAgIHRoaXMuY2xlYXJCbG9ja2VycygpO1xuICAgIHRoaXMucmVwYWlyU3ByaXRlLnNldFZpc2libGUoZmFsc2UpO1xuXG4gICAgY29uc3QgeyByYW5rIH0gPSBjb21wdXRlUHVyaXR5UmFuayh0aGlzLnB1cml0eSwgdGhpcy5vZmZUYXJnZXRDdXRzLCB2aWN0b3J5KTtcbiAgICBjb25zdCBzdGF0czogUnVuU3RhdHMgPSB7XG4gICAgICBzY29yZTogTWF0aC5yb3VuZCh0aGlzLnNjb3JlKSxcbiAgICAgIHB1cml0eTogTWF0aC5yb3VuZCh0aGlzLnB1cml0eSksXG4gICAgICBjb21ibzogdGhpcy5jb21ibyxcbiAgICAgIG1heENvbWJvOiB0aGlzLm1heENvbWJvLFxuICAgICAgc3RhZ2VJbmRleDogdGhpcy5zdGFnZUluZGV4LFxuICAgICAgdG90YWxTdGFnZXM6IEdFTkVfU1RBR0VTLmxlbmd0aCxcbiAgICAgIGdlbmVzUmVwYWlyZWQ6IHRoaXMuZ2VuZXNSZXBhaXJlZCxcbiAgICAgIG9mZlRhcmdldEN1dHM6IHRoaXMub2ZmVGFyZ2V0Q3V0cyxcbiAgICAgIGJsb2NrZXJzQ2xlYXJlZDogdGhpcy5ibG9ja2Vyc0NsZWFyZWQsXG4gICAgICBzaGllbGRzUmVtYWluaW5nOiB0aGlzLnNoaWVsZHMsXG4gICAgICBnZWFyOiB0aGlzLmdlYXJJZCxcbiAgICAgIHZpY3RvcnksXG4gICAgICByYW5rLFxuICAgIH07XG5cbiAgICBpZiAodmljdG9yeSkge1xuICAgICAgc291bmQucGxheUFwcGxhdXNlKCk7XG4gICAgfVxuICAgIHRoaXMuZW1pdEh1ZCgpO1xuICAgIHRoaXMuY2FsbGJhY2tzLm9uR2FtZU92ZXIoc3RhdHMpO1xuICB9XG5cbiAgcHJpdmF0ZSBzaG93VG9hc3QoXG4gICAgdGV4dDogc3RyaW5nLFxuICAgIHRvbmU6ICdub3JtYWwnIHwgJ3BhbS1yZWFkeScgfCAnc3BsaWNlLXJlYWR5JyB8ICdhbGVydCcsXG4gICAgZHVyYXRpb246IG51bWJlcixcbiAgKTogdm9pZCB7XG4gICAgdGhpcy5zdGF0dXNUb2FzdCA9IHRleHQ7XG4gICAgdGhpcy5zdGF0dXNUb2FzdFRvbmUgPSB0b25lO1xuICAgIHRoaXMuc3RhdHVzVG9hc3RUaW1lciA9IGR1cmF0aW9uO1xuICB9XG5cbiAgcHJpdmF0ZSB0cmlnZ2VyRW5lcmd5V2F2ZSh4OiBudW1iZXIsIGNvbG9yOiBudW1iZXIsIGludGVuc2l0eTogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5lbmVyZ3lXYXZlcy5wdXNoKHtcbiAgICAgIHgsXG4gICAgICByYWRpdXM6IDEyLFxuICAgICAgc3BlZWQ6IDUyMCxcbiAgICAgIGludGVuc2l0eSxcbiAgICAgIGNvbG9yLFxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBzcGF3bkJ1cnN0KHg6IG51bWJlciwgeTogbnVtYmVyLCBjb2xvcjogbnVtYmVyLCBjb3VudDogbnVtYmVyKTogdm9pZCB7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBjb3VudDsgaSsrKSB7XG4gICAgICBjb25zdCBhbmcgPSAoTWF0aC5QSSAqIDIgKiBpKSAvIGNvdW50ICsgUGhhc2VyLk1hdGguRmxvYXRCZXR3ZWVuKC0wLjI1LCAwLjI1KTtcbiAgICAgIGNvbnN0IHNwZCA9IFBoYXNlci5NYXRoLkZsb2F0QmV0d2Vlbig2NSwgMjQwKTtcbiAgICAgIGNvbnN0IGxpZmUgPSBQaGFzZXIuTWF0aC5GbG9hdEJldHdlZW4oMC4zNSwgMC43NSk7XG4gICAgICB0aGlzLnBhcnRpY2xlcy5wdXNoKHtcbiAgICAgICAgeCxcbiAgICAgICAgeSxcbiAgICAgICAgdng6IE1hdGguY29zKGFuZykgKiBzcGQsXG4gICAgICAgIHZ5OiBNYXRoLnNpbihhbmcpICogc3BkLFxuICAgICAgICBsaWZlLFxuICAgICAgICBtYXhMaWZlOiBsaWZlLFxuICAgICAgICBzaXplOiBQaGFzZXIuTWF0aC5GbG9hdEJldHdlZW4oMywgNyksXG4gICAgICAgIGNvbG9yLFxuICAgICAgfSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBzcGF3bkNhbGxvdXQoeDogbnVtYmVyLCB5OiBudW1iZXIsIG1zZzogc3RyaW5nLCBjb2xvcjogc3RyaW5nKTogdm9pZCB7XG4gICAgY29uc3QgdHh0ID0gdGhpcy5hZGQudGV4dCh4LCB5LCBtc2csIHtcbiAgICAgIGZvbnRGYW1pbHk6ICdDaGFrcmFQZXRjaCwgc2Fucy1zZXJpZicsXG4gICAgICBmb250U2l6ZTogJzE4cHgnLFxuICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICBjb2xvcixcbiAgICAgIHN0cm9rZTogJyMwMzEyMWMnLFxuICAgICAgc3Ryb2tlVGhpY2tuZXNzOiA1LFxuICAgIH0pO1xuICAgIHR4dC5zZXRPcmlnaW4oMC41LCAwLjUpO1xuICAgIHR4dC5zZXREZXB0aCgzMCk7XG4gICAgdGhpcy5jYWxsb3V0cy5wdXNoKHtcbiAgICAgIHRleHQ6IHR4dCxcbiAgICAgIHZ5OiAtNDIsXG4gICAgICBsaWZlOiAxLjI1LFxuICAgICAgbWF4TGlmZTogMS4yNSxcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyB1cGRhdGUoX3RpbWU6IG51bWJlciwgZGVsdGE6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGR0ID0gTWF0aC5taW4oMC4wNSwgZGVsdGEgLyAxMDAwKTtcbiAgICB0aGlzLnBvbGxHYW1lcGFkKCk7XG4gICAgdGhpcy5zdGVwU2ltdWxhdGlvbihkdCk7XG4gICAgdGhpcy5yZW5kZXJTY2VuZSgpO1xuICB9XG5cbiAgLyoqIERldGVybWluaXN0aWMgc2ltdWxhdGlvbiBzdGVwIHVzYWJsZSBieSBib3RoIFBoYXNlciB1cGRhdGUoKSBhbmQgd2luZG93LmdhbWUuc2ltKCkgKi9cbiAgcHVibGljIHN0ZXBTaW11bGF0aW9uKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5waGFzZSA9PT0gJ3BhdXNlZCcpIHJldHVybjtcblxuICAgIHRoaXMuc2ltVGltZSArPSBkdDtcbiAgICB0aGlzLm1hZ2VudGFTdXJnZSA9IE1hdGgubWF4KDAsIHRoaXMubWFnZW50YVN1cmdlIC0gZHQgKiAxLjE1KTtcbiAgICB0aGlzLnNjcmVlblNoYWtlID0gTWF0aC5tYXgoMCwgdGhpcy5zY3JlZW5TaGFrZSAtIGR0ICogMS44KTtcbiAgICB0aGlzLmRhbWFnZUZsYXNoID0gTWF0aC5tYXgoMCwgdGhpcy5kYW1hZ2VGbGFzaCAtIGR0ICogMS40KTtcbiAgICB0aGlzLmNhczlDdXRBbmltID0gTWF0aC5tYXgoMCwgdGhpcy5jYXM5Q3V0QW5pbSAtIGR0ICogMy40KTtcblxuICAgIGlmICh0aGlzLnN0YXR1c1RvYXN0VGltZXIgPiAwKSB7XG4gICAgICB0aGlzLnN0YXR1c1RvYXN0VGltZXIgPSBNYXRoLm1heCgwLCB0aGlzLnN0YXR1c1RvYXN0VGltZXIgLSBkdCk7XG4gICAgfVxuXG4gICAgLy8gUGFyYWxsYXggY2VsbHVsYXIgYmFja2Ryb3AgZHJpZnRcbiAgICBpZiAodGhpcy5iZ1RpbGUpIHtcbiAgICAgIGNvbnN0IGJnU3BlZWQgPSB0aGlzLnBoYXNlID09PSAndGl0bGUnID8gMTggOiB0aGlzLnN0YWdlLnNjcm9sbFNwZWVkICogMC4yMjtcbiAgICAgIHRoaXMuYmdUaWxlLnRpbGVQb3NpdGlvblggKz0gYmdTcGVlZCAqIGR0O1xuICAgIH1cblxuICAgIC8vIFNjcm9sbCB0aGUgZG91YmxlLWhlbGl4IEROQSBzdHJhbmRcbiAgICBpZiAodGhpcy5waGFzZSA9PT0gJ3RpdGxlJykge1xuICAgICAgdGhpcy5zdHJhbmRPZmZzZXRYIC09IDQ2ICogZHQ7XG4gICAgfSBlbHNlIGlmICh0aGlzLnBoYXNlID09PSAncGxheWluZycpIHtcbiAgICAgIHRoaXMuc3RyYW5kT2Zmc2V0WCAtPSB0aGlzLnN0YWdlLnNjcm9sbFNwZWVkICogZHQ7XG5cbiAgICAgIC8vIENoZWNrIFBBTSBlbnRyeSBwaW5nIHdoZW4gYWxsIGJhc2VzIGFyZSBtYXRjaGVkXG4gICAgICBjb25zdCBhbGlnbmVkID0gdGhpcy5pc1BhbUFsaWduZWQoKTtcbiAgICAgIGlmIChhbGlnbmVkICYmICF0aGlzLnBhbVdhc0FsaWduZWQgJiYgdGhpcy5pc0FsbE1hdGNoZWQoKSkge1xuICAgICAgICBzb3VuZC5wbGF5UGFtUGluZygpO1xuICAgICAgICB0aGlzLnRyaWdnZXJFbmVyZ3lXYXZlKHRoaXMucmV0aWNsZVgsIDB4ZmZiMDIwLCAxLjApO1xuICAgICAgfVxuICAgICAgdGhpcy5wYW1XYXNBbGlnbmVkID0gYWxpZ25lZDtcblxuICAgICAgLy8gVmlyYWwgZGVmZW5zZSBibG9ja2VyIHNwYXduZXJcbiAgICAgIHRoaXMuYmxvY2tlclNwYXduVGltZXIgLT0gZHQ7XG4gICAgICBpZiAodGhpcy5ibG9ja2VyU3Bhd25UaW1lciA8PSAwICYmIHRoaXMuc3RhZ2UuYmxvY2tlckludGVydmFsID4gMCkge1xuICAgICAgICB0aGlzLmJsb2NrZXJTcGF3blRpbWVyID0gdGhpcy5zdGFnZS5ibG9ja2VySW50ZXJ2YWw7XG4gICAgICAgIHRoaXMuc3Bhd25WaXJhbEJsb2NrZXIoKTtcbiAgICAgIH1cbiAgICB9IGVsc2UgaWYgKHRoaXMucGhhc2UgPT09ICdzcGxpY2luZycpIHtcbiAgICAgIC8vIEdlbnRseSBnbGlkZSByZXBhaXIgdGVtcGxhdGUgdG93YXJkIHRoZSBjdXQgZ2FwXG4gICAgICBjb25zdCB0YXJnZXRZID0gdGhpcy5oZWxpeFkgLSA1ODtcbiAgICAgIHRoaXMucmVwYWlyU3ByaXRlLnkgPSBQaGFzZXIuTWF0aC5MaW5lYXIodGhpcy5yZXBhaXJTcHJpdGUueSwgdGFyZ2V0WSwgTWF0aC5taW4oMSwgZHQgKiA3KSk7XG4gICAgICB0aGlzLnJlcGFpclNwcml0ZS54ID0gdGhpcy5yZXRpY2xlWDtcblxuICAgICAgdGhpcy5zcGxpY2VUaW1lciAtPSBkdDtcbiAgICAgIGlmICh0aGlzLnNwbGljZVRpbWVyIDw9IDApIHtcbiAgICAgICAgLy8gQXV0by1jb21wbGV0ZSBzcGxpY2UgZ2VudGx5IGlmIHBsYXllciB3YWl0ZWQsIHdpdGggcmVkdWNlZCBib251c1xuICAgICAgICB0aGlzLmNvbXBsZXRlU3BsaWNlKCk7XG4gICAgICB9XG4gICAgfSBlbHNlIGlmICh0aGlzLnBoYXNlID09PSAnc3RhZ2VfY2xlYXInKSB7XG4gICAgICB0aGlzLnN0cmFuZE9mZnNldFggLT0gdGhpcy5zdGFnZS5zY3JvbGxTcGVlZCAqIDEuNDUgKiBkdDtcbiAgICAgIHRoaXMucmVwYWlyU3ByaXRlLnNldEFscGhhKE1hdGgubWF4KDAsIHRoaXMucmVwYWlyU3ByaXRlLmFscGhhIC0gZHQgKiAxLjgpKTtcbiAgICAgIHRoaXMuc3RhZ2VDbGVhclRpbWVyIC09IGR0O1xuICAgICAgaWYgKHRoaXMuc3RhZ2VDbGVhclRpbWVyIDw9IDApIHtcbiAgICAgICAgaWYgKHRoaXMuc3RhZ2VJbmRleCArIDEgPCBHRU5FX1NUQUdFUy5sZW5ndGgpIHtcbiAgICAgICAgICB0aGlzLnBoYXNlID0gJ3BsYXlpbmcnO1xuICAgICAgICAgIHRoaXMubG9hZFN0YWdlKHRoaXMuc3RhZ2VJbmRleCArIDEsIGZhbHNlKTtcbiAgICAgICAgICB0aGlzLnNob3dUb2FzdChgTkVYVCBUQVJHRVQ6ICR7dGhpcy5zdGFnZS5uYW1lfWAsICdub3JtYWwnLCAyLjApO1xuICAgICAgICAgIHRoaXMuZW1pdEh1ZCgpO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIHRoaXMuZmluaXNoUnVuKHRydWUpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gS2VlcCBzdHJhbmRPZmZzZXRYIGJvdW5kZWQgdG8gYXZvaWQgZmxvYXQgZHJpZnRcbiAgICBpZiAodGhpcy5zdHJhbmRPZmZzZXRYIDwgLXRoaXMuc3RyYW5kUGVyaW9kUHgpIHtcbiAgICAgIHRoaXMuc3RyYW5kT2Zmc2V0WCArPSB0aGlzLnN0cmFuZFBlcmlvZFB4O1xuICAgIH1cblxuICAgIC8vIERlY2F5IHNsb3QgbG9jayBmbGFzaGVzXG4gICAgZm9yIChjb25zdCBzIG9mIHRoaXMuc2xvdHMpIHtcbiAgICAgIGlmIChzLmxvY2tGbGFzaCA+IDApIHtcbiAgICAgICAgcy5sb2NrRmxhc2ggPSBNYXRoLm1heCgwLCBzLmxvY2tGbGFzaCAtIGR0ICogMi40KTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBVcGRhdGUgdmlyYWwgYmxvY2tlcnNcbiAgICBmb3IgKGNvbnN0IGJsayBvZiB0aGlzLmJsb2NrZXJzKSB7XG4gICAgICBpZiAoIWJsay5hbGl2ZSkgY29udGludWU7XG4gICAgICBibGsubGF0Y2hQcm9ncmVzcyA9IE1hdGgubWluKDEsIGJsay5sYXRjaFByb2dyZXNzICsgZHQgKiAyLjIpO1xuICAgICAgYmxrLmhpdEZsYXNoID0gTWF0aC5tYXgoMCwgYmxrLmhpdEZsYXNoIC0gZHQgKiA0KTtcblxuICAgICAgbGV0IGJ4ID0gYmxrLmxvY2FsWCArIHRoaXMuc3RyYW5kT2Zmc2V0WDtcbiAgICAgIHdoaWxlIChieCA8IC10aGlzLnNsb3RTcGFjaW5nICogNikgYnggKz0gdGhpcy5zdHJhbmRQZXJpb2RQeDtcbiAgICAgIHdoaWxlIChieCA+IHRoaXMuc3RyYW5kUGVyaW9kUHggLSB0aGlzLnNsb3RTcGFjaW5nICogNikgYnggLT0gdGhpcy5zdHJhbmRQZXJpb2RQeDtcbiAgICAgIGJsay54ID0gYng7XG4gICAgICBjb25zdCBib2IgPSBNYXRoLnNpbih0aGlzLnNpbVRpbWUgKiA1ICsgYmxrLmlkKSAqIDY7XG4gICAgICBibGsueSA9IFBoYXNlci5NYXRoLkxpbmVhcih0aGlzLmhlbGl4WSAtIDE5MCwgdGhpcy5oZWxpeFkgKyBib2IsIGJsay5sYXRjaFByb2dyZXNzKTtcblxuICAgICAgY29uc3Qgc3ByID0gdGhpcy5ibG9ja2VyU3ByaXRlcy5nZXQoYmxrLmlkKTtcbiAgICAgIGlmIChzcHIpIHtcbiAgICAgICAgc3ByLnNldFBvc2l0aW9uKGJsay54LCBibGsueSk7XG4gICAgICAgIHNwci5zZXRSb3RhdGlvbihNYXRoLnNpbih0aGlzLnNpbVRpbWUgKiAzICsgYmxrLmlkKSAqIDAuMTQpO1xuICAgICAgICBpZiAoYmxrLmhpdEZsYXNoID4gMC4xKSB7XG4gICAgICAgICAgc3ByLnNldFRpbnQoMHhmZmZmZmYpLnNldFRpbnRNb2RlKFBoYXNlci5UaW50TW9kZXMuRklMTCk7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgc3ByLmNsZWFyVGludCgpLnNldFRpbnRNb2RlKFBoYXNlci5UaW50TW9kZXMuTVVMVElQTFkpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gVXBkYXRlIGxvY2sgcHJvamVjdGlsZXNcbiAgICBmb3IgKGxldCBpID0gdGhpcy5wcm9qZWN0aWxlcy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3QgcCA9IHRoaXMucHJvamVjdGlsZXNbaV07XG4gICAgICBwLnQgKz0gZHQgLyBwLmR1cmF0aW9uO1xuICAgICAgaWYgKHAudCA+PSAxKSB7XG4gICAgICAgIHRoaXMucHJvamVjdGlsZXMuc3BsaWNlKGksIDEpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIFVwZGF0ZSBlbmVyZ3kgd2F2ZXNcbiAgICBmb3IgKGxldCBpID0gdGhpcy5lbmVyZ3lXYXZlcy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3QgdyA9IHRoaXMuZW5lcmd5V2F2ZXNbaV07XG4gICAgICB3LnJhZGl1cyArPSB3LnNwZWVkICogZHQ7XG4gICAgICB3LmludGVuc2l0eSAtPSBkdCAqIDEuMjU7XG4gICAgICBpZiAody5pbnRlbnNpdHkgPD0gMCkge1xuICAgICAgICB0aGlzLmVuZXJneVdhdmVzLnNwbGljZShpLCAxKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBVcGRhdGUgcGFydGljbGVzXG4gICAgZm9yIChsZXQgaSA9IHRoaXMucGFydGljbGVzLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCBwdCA9IHRoaXMucGFydGljbGVzW2ldO1xuICAgICAgcHQueCArPSBwdC52eCAqIGR0O1xuICAgICAgcHQueSArPSBwdC52eSAqIGR0O1xuICAgICAgcHQubGlmZSAtPSBkdDtcbiAgICAgIGlmIChwdC5saWZlIDw9IDApIHtcbiAgICAgICAgdGhpcy5wYXJ0aWNsZXMuc3BsaWNlKGksIDEpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIFVwZGF0ZSBmbG9hdGluZyBjYWxsb3V0c1xuICAgIGZvciAobGV0IGkgPSB0aGlzLmNhbGxvdXRzLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCBjID0gdGhpcy5jYWxsb3V0c1tpXTtcbiAgICAgIGMubGlmZSAtPSBkdDtcbiAgICAgIGMudGV4dC55ICs9IGMudnkgKiBkdDtcbiAgICAgIGMudGV4dC5zZXRBbHBoYShQaGFzZXIuTWF0aC5DbGFtcChjLmxpZmUgLyAoYy5tYXhMaWZlICogMC41KSwgMCwgMSkpO1xuICAgICAgaWYgKGMubGlmZSA8PSAwKSB7XG4gICAgICAgIGMudGV4dC5kZXN0cm95KCk7XG4gICAgICAgIHRoaXMuY2FsbG91dHMuc3BsaWNlKGksIDEpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIFBlcmlvZGljIEhVRCBzeW5jICh+MTIgSHogZHVyaW5nIGFjdGl2ZSBwbGF5KVxuICAgIHRoaXMuaHVkRW1pdEFjY3VtICs9IGR0O1xuICAgIGlmICh0aGlzLmh1ZEVtaXRBY2N1bSA+PSAwLjA4KSB7XG4gICAgICB0aGlzLmh1ZEVtaXRBY2N1bSA9IDA7XG4gICAgICBpZiAodGhpcy5waGFzZSA9PT0gJ3BsYXlpbmcnIHx8IHRoaXMucGhhc2UgPT09ICdzcGxpY2luZycgfHwgdGhpcy5waGFzZSA9PT0gJ3N0YWdlX2NsZWFyJykge1xuICAgICAgICB0aGlzLmVtaXRIdWQoKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHJlbmRlclNjZW5lKCk6IHZvaWQge1xuICAgIHRoaXMuaGVsaXhHZnguY2xlYXIoKTtcbiAgICB0aGlzLmZ4R2Z4LmNsZWFyKCk7XG5cbiAgICBjb25zdCBzaGFrZVggPSB0aGlzLnNjcmVlblNoYWtlID4gMCA/IFBoYXNlci5NYXRoLkZsb2F0QmV0d2VlbigtNiwgNikgKiB0aGlzLnNjcmVlblNoYWtlIDogMDtcbiAgICBjb25zdCBzaGFrZVkgPSB0aGlzLnNjcmVlblNoYWtlID4gMCA/IFBoYXNlci5NYXRoLkZsb2F0QmV0d2VlbigtNiwgNikgKiB0aGlzLnNjcmVlblNoYWtlIDogMDtcbiAgICBjb25zdCBiYXNlWSA9IHRoaXMuaGVsaXhZICsgc2hha2VZO1xuXG4gICAgLy8gMS4gU3VidGxlIENhczkgUmV0aWNsZSBab25lIChiZWhpbmQgRE5BIHN0cmFuZClcbiAgICBjb25zdCBhbGxNYXRjaGVkID0gdGhpcy5pc0FsbE1hdGNoZWQoKTtcbiAgICBjb25zdCBwYW1BbGlnbmVkID0gdGhpcy5pc1BhbUFsaWduZWQoKTtcbiAgICBjb25zdCByZWFkeVRvQ3V0ID0gdGhpcy5waGFzZSA9PT0gJ3BsYXlpbmcnICYmIGFsbE1hdGNoZWQgJiYgcGFtQWxpZ25lZDtcbiAgICBjb25zdCByZXRpY2xlQ29sb3IgPVxuICAgICAgdGhpcy5waGFzZSA9PT0gJ3NwbGljaW5nJ1xuICAgICAgICA/IDB4MDBmZmE2XG4gICAgICAgIDogcmVhZHlUb0N1dFxuICAgICAgICAgID8gMHhmZmIwMjBcbiAgICAgICAgICA6IGFsbE1hdGNoZWRcbiAgICAgICAgICAgID8gMHhmZjJhOWRcbiAgICAgICAgICAgIDogMHgwMGYwZmY7XG5cbiAgICBpZiAodGhpcy5waGFzZSAhPT0gJ3RpdGxlJykge1xuICAgICAgY29uc3QgcnggPSB0aGlzLnJldGljbGVYIC0gdGhpcy5yZXRpY2xlSGFsZlcgKyBzaGFrZVg7XG4gICAgICBjb25zdCBydyA9IHRoaXMucmV0aWNsZUhhbGZXICogMjtcbiAgICAgIGNvbnN0IHJoID0gdGhpcy5oZWxpeEFtcCAqIDIgKyA1NDtcbiAgICAgIGNvbnN0IHJ5ID0gYmFzZVkgLSByaCAqIDAuNTtcblxuICAgICAgdGhpcy5oZWxpeEdmeC5maWxsU3R5bGUocmV0aWNsZUNvbG9yLCByZWFkeVRvQ3V0ID8gMC4xNiA6IDAuMDcpO1xuICAgICAgdGhpcy5oZWxpeEdmeC5maWxsUm91bmRlZFJlY3QocngsIHJ5LCBydywgcmgsIDE0KTtcbiAgICAgIHRoaXMuaGVsaXhHZngubGluZVN0eWxlKHJlYWR5VG9DdXQgPyAzIDogMiwgcmV0aWNsZUNvbG9yLCByZWFkeVRvQ3V0ID8gMC45NSA6IDAuNSk7XG4gICAgICB0aGlzLmhlbGl4R2Z4LnN0cm9rZVJvdW5kZWRSZWN0KHJ4LCByeSwgcncsIHJoLCAxNCk7XG5cbiAgICAgIC8vIENlbnRlciBwcmVjaXNpb24gc2hlYXIgZ3VpZGUgbGluZVxuICAgICAgdGhpcy5oZWxpeEdmeC5saW5lU3R5bGUoMS41LCByZXRpY2xlQ29sb3IsIDAuNDUpO1xuICAgICAgdGhpcy5oZWxpeEdmeC5iZWdpblBhdGgoKTtcbiAgICAgIHRoaXMuaGVsaXhHZngubW92ZVRvKHRoaXMucmV0aWNsZVggKyBzaGFrZVgsIHJ5IC0gMTIpO1xuICAgICAgdGhpcy5oZWxpeEdmeC5saW5lVG8odGhpcy5yZXRpY2xlWCArIHNoYWtlWCwgcnkgKyByaCArIDEyKTtcbiAgICAgIHRoaXMuaGVsaXhHZnguc3Ryb2tlUGF0aCgpO1xuICAgIH1cblxuICAgIC8vIDIuIENvbnRpbnVvdXMgVmlicmFudCBNYWdlbnRhICsgVHVycXVvaXNlIERvdWJsZS1IZWxpeCBCYWNrYm9uZXNcbiAgICBjb25zdCB3YXZlRnJlcSA9IDAuMDExNTtcbiAgICBjb25zdCB0d2lzdFBoYXNlID0gdGhpcy5zaW1UaW1lICogMi4xO1xuICAgIGNvbnN0IHN0ZXBYID0gMTI7XG4gICAgY29uc3QgcHVsc2VXYXZlUG9zID0gKCh0aGlzLnNpbVRpbWUgKiAzMjApICUgKHRoaXMudmlld1cgKyAyNjApKSAtIDEzMDtcblxuICAgIC8vIEhlbHBlciB0byBkcmF3IG9uZSBjb250aW51b3VzIGdsb3dpbmcgYmFja2JvbmUgc3RyYW5kXG4gICAgY29uc3QgZHJhd0JhY2tib25lID0gKHBoYXNlT2Zmc2V0OiBudW1iZXIsIGNvcmVDb2xvcjogbnVtYmVyLCBnbG93Q29sb3I6IG51bWJlcikgPT4ge1xuICAgICAgLy8gT3V0ZXIgdmlicmFudCBtYWdlbnRhIGVuZXJneSBhdXJhIHB1bHNpbmcgYWxvbmcgdGhlIGVudGlyZSBzdHJhbmRcbiAgICAgIGNvbnN0IG1hZ2VudGFQdWxzZSA9IDAuMzggKyAwLjI1ICogTWF0aC5zaW4odGhpcy5zaW1UaW1lICogNC41KSArIHRoaXMubWFnZW50YVN1cmdlICogMC4zNTtcbiAgICAgIHRoaXMuaGVsaXhHZngubGluZVN0eWxlKDEzICsgdGhpcy5tYWdlbnRhU3VyZ2UgKiA2LCAweGZmMmE5ZCwgTWF0aC5taW4oMC42NSwgbWFnZW50YVB1bHNlICogMC40MikpO1xuICAgICAgdGhpcy5oZWxpeEdmeC5iZWdpblBhdGgoKTtcbiAgICAgIGxldCBzdGFydGVkID0gZmFsc2U7XG4gICAgICBmb3IgKGxldCB4ID0gLTIwOyB4IDw9IHRoaXMudmlld1cgKyAyMDsgeCArPSBzdGVwWCkge1xuICAgICAgICBpZiAodGhpcy5jdXRHYXBXaWR0aCA+IDAgJiYgTWF0aC5hYnMoeCAtIHRoaXMucmV0aWNsZVgpIDwgdGhpcy5jdXRHYXBXaWR0aCAqIDAuNSkge1xuICAgICAgICAgIHN0YXJ0ZWQgPSBmYWxzZTtcbiAgICAgICAgICBjb250aW51ZTtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCB5ID0gYmFzZVkgKyBNYXRoLnNpbih4ICogd2F2ZUZyZXEgKyB0d2lzdFBoYXNlICsgcGhhc2VPZmZzZXQpICogdGhpcy5oZWxpeEFtcDtcbiAgICAgICAgaWYgKCFzdGFydGVkKSB7XG4gICAgICAgICAgdGhpcy5oZWxpeEdmeC5tb3ZlVG8oeCArIHNoYWtlWCwgeSk7XG4gICAgICAgICAgc3RhcnRlZCA9IHRydWU7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgdGhpcy5oZWxpeEdmeC5saW5lVG8oeCArIHNoYWtlWCwgeSk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICAgIHRoaXMuaGVsaXhHZnguc3Ryb2tlUGF0aCgpO1xuXG4gICAgICAvLyBJbm5lciBjcmlzcCBiYWNrYm9uZSByaWJib25cbiAgICAgIHRoaXMuaGVsaXhHZngubGluZVN0eWxlKDUsIGdsb3dDb2xvciwgMC45KTtcbiAgICAgIHRoaXMuaGVsaXhHZnguYmVnaW5QYXRoKCk7XG4gICAgICBzdGFydGVkID0gZmFsc2U7XG4gICAgICBmb3IgKGxldCB4ID0gLTIwOyB4IDw9IHRoaXMudmlld1cgKyAyMDsgeCArPSBzdGVwWCkge1xuICAgICAgICBpZiAodGhpcy5jdXRHYXBXaWR0aCA+IDAgJiYgTWF0aC5hYnMoeCAtIHRoaXMucmV0aWNsZVgpIDwgdGhpcy5jdXRHYXBXaWR0aCAqIDAuNSkge1xuICAgICAgICAgIHN0YXJ0ZWQgPSBmYWxzZTtcbiAgICAgICAgICBjb250aW51ZTtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCB5ID0gYmFzZVkgKyBNYXRoLnNpbih4ICogd2F2ZUZyZXEgKyB0d2lzdFBoYXNlICsgcGhhc2VPZmZzZXQpICogdGhpcy5oZWxpeEFtcDtcbiAgICAgICAgaWYgKCFzdGFydGVkKSB7XG4gICAgICAgICAgdGhpcy5oZWxpeEdmeC5tb3ZlVG8oeCArIHNoYWtlWCwgeSk7XG4gICAgICAgICAgc3RhcnRlZCA9IHRydWU7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgdGhpcy5oZWxpeEdmeC5saW5lVG8oeCArIHNoYWtlWCwgeSk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICAgIHRoaXMuaGVsaXhHZnguc3Ryb2tlUGF0aCgpO1xuXG4gICAgICAvLyBCcmlnaHQgdHJhdmVsaW5nIG1hZ2VudGEtd2hpdGUgZW5lcmd5IGNvcmUgcHVsc2UgYWxvbmcgdGhlIHN0cmFuZFxuICAgICAgdGhpcy5oZWxpeEdmeC5saW5lU3R5bGUoMi4yLCBjb3JlQ29sb3IsIDAuOTUpO1xuICAgICAgdGhpcy5oZWxpeEdmeC5iZWdpblBhdGgoKTtcbiAgICAgIHN0YXJ0ZWQgPSBmYWxzZTtcbiAgICAgIGZvciAobGV0IHggPSAtMjA7IHggPD0gdGhpcy52aWV3VyArIDIwOyB4ICs9IHN0ZXBYKSB7XG4gICAgICAgIGlmICh0aGlzLmN1dEdhcFdpZHRoID4gMCAmJiBNYXRoLmFicyh4IC0gdGhpcy5yZXRpY2xlWCkgPCB0aGlzLmN1dEdhcFdpZHRoICogMC41KSB7XG4gICAgICAgICAgc3RhcnRlZCA9IGZhbHNlO1xuICAgICAgICAgIGNvbnRpbnVlO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IHkgPSBiYXNlWSArIE1hdGguc2luKHggKiB3YXZlRnJlcSArIHR3aXN0UGhhc2UgKyBwaGFzZU9mZnNldCkgKiB0aGlzLmhlbGl4QW1wO1xuICAgICAgICBpZiAoIXN0YXJ0ZWQpIHtcbiAgICAgICAgICB0aGlzLmhlbGl4R2Z4Lm1vdmVUbyh4ICsgc2hha2VYLCB5KTtcbiAgICAgICAgICBzdGFydGVkID0gdHJ1ZTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICB0aGlzLmhlbGl4R2Z4LmxpbmVUbyh4ICsgc2hha2VYLCB5KTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgICAgdGhpcy5oZWxpeEdmeC5zdHJva2VQYXRoKCk7XG4gICAgfTtcblxuICAgIC8vIERyYXcgYmFzZS1wYWlyIHJ1bmdzICYgbnVjbGVvdGlkZSBub2Rlc1xuICAgIGNvbnN0IG5leHRVbm1hdGNoZWQgPSB0aGlzLmdldE5leHRVbm1hdGNoZWRTbG90KCk7XG4gICAgbGV0IHBvb2xJZHggPSAwO1xuXG4gICAgZm9yIChjb25zdCBzbG90IG9mIHRoaXMuc2xvdHMpIHtcbiAgICAgIGNvbnN0IHd4ID0gdGhpcy5nZXRTbG90V29ybGRYKHNsb3QpO1xuICAgICAgaWYgKHd4IDwgLTQwIHx8IHd4ID4gdGhpcy52aWV3VyArIDQwKSBjb250aW51ZTtcbiAgICAgIGlmICh0aGlzLmN1dEdhcFdpZHRoID4gMCAmJiBNYXRoLmFicyh3eCAtIHRoaXMucmV0aWNsZVgpIDwgdGhpcy5jdXRHYXBXaWR0aCAqIDAuNTUpIGNvbnRpbnVlO1xuXG4gICAgICBjb25zdCBzMSA9IE1hdGguc2luKHd4ICogd2F2ZUZyZXEgKyB0d2lzdFBoYXNlKTtcbiAgICAgIGNvbnN0IHMyID0gTWF0aC5zaW4od3ggKiB3YXZlRnJlcSArIHR3aXN0UGhhc2UgKyBNYXRoLlBJKTtcbiAgICAgIGNvbnN0IHlUb3AgPSBiYXNlWSArIHMxICogdGhpcy5oZWxpeEFtcDtcbiAgICAgIGNvbnN0IHlCb3QgPSBiYXNlWSArIHMyICogdGhpcy5oZWxpeEFtcDtcblxuICAgICAgY29uc3QgaXNBY3RpdmVUYXJnZXQgPSBuZXh0VW5tYXRjaGVkICYmIHNsb3Quc2xvdEluZGV4ID09PSBuZXh0VW5tYXRjaGVkLnNsb3RJbmRleCAmJiB0aGlzLnBoYXNlID09PSAncGxheWluZyc7XG4gICAgICBjb25zdCBpc011dGF0ZWRQZW5kaW5nID0gc2xvdC5raW5kID09PSAnbXV0YXRlZCcgJiYgIXNsb3QubWF0Y2hlZDtcbiAgICAgIGNvbnN0IGlzUGFtID0gc2xvdC5raW5kID09PSAncGFtJztcbiAgICAgIGNvbnN0IGlzTG9ja2VkVGFyZ2V0ID0gc2xvdC5raW5kID09PSAnbXV0YXRlZCcgJiYgc2xvdC5tYXRjaGVkO1xuXG4gICAgICAvLyBEaXN0YW5jZSBmcm9tIHRyYXZlbGluZyBtYWdlbnRhIGVuZXJneSBwdWxzZVxuICAgICAgY29uc3QgcHVsc2VEaXN0ID0gTWF0aC5hYnMod3ggLSBwdWxzZVdhdmVQb3MpO1xuICAgICAgY29uc3QgbG9jYWxQdWxzZSA9IE1hdGgubWF4KDAsIDEgLSBwdWxzZURpc3QgLyAxNjApO1xuXG4gICAgICAvLyBSdW5nIGNvbG9yXG4gICAgICBsZXQgcnVuZ0NvbG9yID0gMHgxZTZmODg7XG4gICAgICBsZXQgcnVuZ0FscGhhID0gMC41NSArIGxvY2FsUHVsc2UgKiAwLjM1O1xuICAgICAgbGV0IHJ1bmdXaWR0aCA9IDIuNTtcblxuICAgICAgaWYgKHNsb3QucmVwYWlyZWQpIHtcbiAgICAgICAgcnVuZ0NvbG9yID0gMHgwMGZmYTY7XG4gICAgICAgIHJ1bmdBbHBoYSA9IDAuOTU7XG4gICAgICAgIHJ1bmdXaWR0aCA9IDQ7XG4gICAgICB9IGVsc2UgaWYgKGlzUGFtKSB7XG4gICAgICAgIHJ1bmdDb2xvciA9IDB4ZmZiMDIwO1xuICAgICAgICBydW5nQWxwaGEgPSAwLjk1O1xuICAgICAgICBydW5nV2lkdGggPSA0O1xuICAgICAgfSBlbHNlIGlmIChpc0FjdGl2ZVRhcmdldCkge1xuICAgICAgICBydW5nQ29sb3IgPSAweGZmMmE5ZDtcbiAgICAgICAgcnVuZ0FscGhhID0gMS4wO1xuICAgICAgICBydW5nV2lkdGggPSA1O1xuICAgICAgfSBlbHNlIGlmIChpc011dGF0ZWRQZW5kaW5nKSB7XG4gICAgICAgIHJ1bmdDb2xvciA9IDB4ZmYyYTlkO1xuICAgICAgICBydW5nQWxwaGEgPSAwLjg1O1xuICAgICAgICBydW5nV2lkdGggPSAzLjU7XG4gICAgICB9IGVsc2UgaWYgKGlzTG9ja2VkVGFyZ2V0KSB7XG4gICAgICAgIHJ1bmdDb2xvciA9IDB4MDBmMGZmO1xuICAgICAgICBydW5nQWxwaGEgPSAwLjk1O1xuICAgICAgICBydW5nV2lkdGggPSA0O1xuICAgICAgfSBlbHNlIGlmIChzbG90LmtpbmQgPT09ICdzY2FmZm9sZCcpIHtcbiAgICAgICAgcnVuZ0NvbG9yID0gMHgwMGM4ZDg7XG4gICAgICAgIHJ1bmdBbHBoYSA9IDAuNjU7XG4gICAgICAgIHJ1bmdXaWR0aCA9IDM7XG4gICAgICB9XG5cbiAgICAgIC8vIERyYXcgY29ubmVjdGluZyBiYXNlLXBhaXIgcnVuZ1xuICAgICAgdGhpcy5oZWxpeEdmeC5saW5lU3R5bGUocnVuZ1dpZHRoLCBydW5nQ29sb3IsIHJ1bmdBbHBoYSk7XG4gICAgICB0aGlzLmhlbGl4R2Z4LmJlZ2luUGF0aCgpO1xuICAgICAgdGhpcy5oZWxpeEdmeC5tb3ZlVG8od3ggKyBzaGFrZVgsIHlUb3ApO1xuICAgICAgdGhpcy5oZWxpeEdmeC5saW5lVG8od3ggKyBzaGFrZVgsIHlCb3QpO1xuICAgICAgdGhpcy5oZWxpeEdmeC5zdHJva2VQYXRoKCk7XG5cbiAgICAgIC8vIERyYXcgbnVjbGVvdGlkZSBiYWRnZSBhdCBjZW50ZXIgb2YgcnVuZyBmb3IgdGFyZ2V0L1BBTS9zY2FmZm9sZCBiYXNlc1xuICAgICAgY29uc3Qgc2hvd0JhZGdlID1cbiAgICAgICAgc2xvdC5raW5kID09PSAnbXV0YXRlZCcgfHxcbiAgICAgICAgc2xvdC5raW5kID09PSAncGFtJyB8fFxuICAgICAgICAoc2xvdC5raW5kID09PSAnc2NhZmZvbGQnICYmIHRoaXMucGhhc2UgIT09ICd0aXRsZScpO1xuXG4gICAgICBpZiAoc2hvd0JhZGdlICYmIHBvb2xJZHggPCB0aGlzLmJhc2VMYWJlbFBvb2wubGVuZ3RoKSB7XG4gICAgICAgIGNvbnN0IGJhZGdlUiA9IGlzQWN0aXZlVGFyZ2V0ID8gMTggOiBpc011dGF0ZWRQZW5kaW5nIHx8IGlzUGFtID8gMTUgOiAxMTtcbiAgICAgICAgY29uc3QgZmlsbENvbCA9IHNsb3QucmVwYWlyZWRcbiAgICAgICAgICA/IDB4MDY0MjM0XG4gICAgICAgICAgOiBpc1BhbVxuICAgICAgICAgICAgPyAweDQ3MmQwNFxuICAgICAgICAgICAgOiBpc011dGF0ZWRQZW5kaW5nXG4gICAgICAgICAgICAgID8gMHg0ZjBhMzJcbiAgICAgICAgICAgICAgOiBpc0xvY2tlZFRhcmdldFxuICAgICAgICAgICAgICAgID8gMHgwNjNkNGFcbiAgICAgICAgICAgICAgICA6IDB4MDcyNDMzO1xuICAgICAgICBjb25zdCBzdHJva2VDb2wgPSBzbG90LnJlcGFpcmVkXG4gICAgICAgICAgPyAweDAwZmZhNlxuICAgICAgICAgIDogaXNQYW1cbiAgICAgICAgICAgID8gMHhmZmIwMjBcbiAgICAgICAgICAgIDogaXNBY3RpdmVUYXJnZXRcbiAgICAgICAgICAgICAgPyAweGZmZmZmZlxuICAgICAgICAgICAgICA6IGlzTXV0YXRlZFBlbmRpbmdcbiAgICAgICAgICAgICAgICA/IDB4ZmYyYTlkXG4gICAgICAgICAgICAgICAgOiBpc0xvY2tlZFRhcmdldFxuICAgICAgICAgICAgICAgICAgPyAweDAwZjBmZlxuICAgICAgICAgICAgICAgICAgOiAweDFjNjk4MDtcblxuICAgICAgICBpZiAoaXNBY3RpdmVUYXJnZXQgfHwgc2xvdC5sb2NrRmxhc2ggPiAwLjA1KSB7XG4gICAgICAgICAgY29uc3QgaGFsb1IgPSBiYWRnZVIgKyA2ICsgTWF0aC5zaW4odGhpcy5zaW1UaW1lICogMTApICogMi41ICsgc2xvdC5sb2NrRmxhc2ggKiAxMDtcbiAgICAgICAgICB0aGlzLmhlbGl4R2Z4LmxpbmVTdHlsZSgyLjUsIGlzQWN0aXZlVGFyZ2V0ID8gMHhmZjJhOWQgOiAweDAwZmZhNiwgMC44NSk7XG4gICAgICAgICAgdGhpcy5oZWxpeEdmeC5zdHJva2VDaXJjbGUod3ggKyBzaGFrZVgsIGJhc2VZLCBoYWxvUik7XG4gICAgICAgIH1cblxuICAgICAgICB0aGlzLmhlbGl4R2Z4LmZpbGxTdHlsZShmaWxsQ29sLCAwLjk0KTtcbiAgICAgICAgdGhpcy5oZWxpeEdmeC5maWxsQ2lyY2xlKHd4ICsgc2hha2VYLCBiYXNlWSwgYmFkZ2VSKTtcbiAgICAgICAgdGhpcy5oZWxpeEdmeC5saW5lU3R5bGUoaXNBY3RpdmVUYXJnZXQgPyAyLjUgOiAxLjgsIHN0cm9rZUNvbCwgMSk7XG4gICAgICAgIHRoaXMuaGVsaXhHZnguc3Ryb2tlQ2lyY2xlKHd4ICsgc2hha2VYLCBiYXNlWSwgYmFkZ2VSKTtcblxuICAgICAgICBjb25zdCBsYmwgPSB0aGlzLmJhc2VMYWJlbFBvb2xbcG9vbElkeCsrXTtcbiAgICAgICAgbGJsLnNldFZpc2libGUodHJ1ZSk7XG4gICAgICAgIGxibC5zZXRQb3NpdGlvbih3eCArIHNoYWtlWCwgYmFzZVkpO1xuICAgICAgICBsYmwuc2V0VGV4dChzbG90LmRuYUJhc2UpO1xuICAgICAgICBsYmwuc2V0Rm9udFNpemUoaXNBY3RpdmVUYXJnZXQgPyAnMTlweCcgOiBpc011dGF0ZWRQZW5kaW5nIHx8IGlzUGFtID8gJzE2cHgnIDogJzEycHgnKTtcbiAgICAgICAgbGJsLnNldENvbG9yKFxuICAgICAgICAgIHNsb3QucmVwYWlyZWRcbiAgICAgICAgICAgID8gJyNhOGZmZTAnXG4gICAgICAgICAgICA6IGlzUGFtXG4gICAgICAgICAgICAgID8gJyNmZmUzOWInXG4gICAgICAgICAgICAgIDogaXNBY3RpdmVUYXJnZXRcbiAgICAgICAgICAgICAgICA/ICcjZmZmZmZmJ1xuICAgICAgICAgICAgICAgIDogaXNNdXRhdGVkUGVuZGluZ1xuICAgICAgICAgICAgICAgICAgPyAnI2ZmOWRkNSdcbiAgICAgICAgICAgICAgICAgIDogaXNMb2NrZWRUYXJnZXRcbiAgICAgICAgICAgICAgICAgICAgPyAnIzdlZjdmZidcbiAgICAgICAgICAgICAgICAgICAgOiAnIzZlYThiYycsXG4gICAgICAgICk7XG5cbiAgICAgICAgLy8gRHJhdyBhY3RpdmUgdGFyZ2V0IGN1cnNvciBhcnJvdyBhYm92ZSB0aGUgbmV4dCBiYXNlIHRvIG1hdGNoXG4gICAgICAgIGlmIChpc0FjdGl2ZVRhcmdldCkge1xuICAgICAgICAgIGNvbnN0IGFycm93WSA9IGJhc2VZIC0gdGhpcy5oZWxpeEFtcCAtIDI2ICsgTWF0aC5zaW4odGhpcy5zaW1UaW1lICogOSkgKiA0O1xuICAgICAgICAgIHRoaXMuZnhHZnguZmlsbFN0eWxlKDB4ZmYyYTlkLCAxKTtcbiAgICAgICAgICB0aGlzLmZ4R2Z4LmZpbGxUcmlhbmdsZShcbiAgICAgICAgICAgIHd4ICsgc2hha2VYLFxuICAgICAgICAgICAgYXJyb3dZICsgMTEsXG4gICAgICAgICAgICB3eCArIHNoYWtlWCAtIDgsXG4gICAgICAgICAgICBhcnJvd1kgLSAzLFxuICAgICAgICAgICAgd3ggKyBzaGFrZVggKyA4LFxuICAgICAgICAgICAgYXJyb3dZIC0gMyxcbiAgICAgICAgICApO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gSGlkZSB1bnVzZWQgcG9vbGVkIGJhc2UgbGFiZWxzXG4gICAgZm9yIChsZXQgaSA9IHBvb2xJZHg7IGkgPCB0aGlzLmJhc2VMYWJlbFBvb2wubGVuZ3RoOyBpKyspIHtcbiAgICAgIHRoaXMuYmFzZUxhYmVsUG9vbFtpXS5zZXRWaXNpYmxlKGZhbHNlKTtcbiAgICB9XG5cbiAgICAvLyBEcmF3IHR3aW4gYmFja2JvbmVzIG9uIHRvcCBvZiBydW5ncyBmb3Igc2xlZWsgZG91YmxlLWhlbGl4IGxvb2tcbiAgICBkcmF3QmFja2JvbmUoMCwgMHhiOGZiZmYsIDB4MDBmMGZmKTtcbiAgICBkcmF3QmFja2JvbmUoTWF0aC5QSSwgMHhmZmE2ZDgsIDB4ZmYyYTlkKTtcblxuICAgIC8vIDMuIFBvc2l0aW9uIFBBTSBmbG9hdGluZyBicmFja2V0IGxhYmVsXG4gICAgY29uc3QgcGFtQ2VudGVyWCA9IHRoaXMuZ2V0UGFtQ2VudGVyV29ybGRYKCk7XG4gICAgaWYgKHRoaXMucGhhc2UgIT09ICd0aXRsZScgJiYgcGFtQ2VudGVyWCA+IDQwICYmIHBhbUNlbnRlclggPCB0aGlzLnZpZXdXIC0gNDApIHtcbiAgICAgIHRoaXMucGFtQnJhY2tldExhYmVsLnNldFZpc2libGUodHJ1ZSk7XG4gICAgICB0aGlzLnBhbUJyYWNrZXRMYWJlbC5zZXRUZXh0KGBQQU0gXHUyMDIyICR7dGhpcy5zdGFnZS5wYW1UYWcuam9pbignJyl9YCk7XG4gICAgICB0aGlzLnBhbUJyYWNrZXRMYWJlbC5zZXRQb3NpdGlvbihwYW1DZW50ZXJYICsgc2hha2VYLCBiYXNlWSAtIHRoaXMuaGVsaXhBbXAgLSAxOCk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMucGFtQnJhY2tldExhYmVsLnNldFZpc2libGUoZmFsc2UpO1xuICAgIH1cblxuICAgIC8vIDQuIFBvc2l0aW9uIENhczkgTW9sZWN1bGFyIFNjaXNzb3JzIHNwcml0ZVxuICAgIGNvbnN0IGNhczlJZGxlWSA9IGJhc2VZIC0gdGhpcy5oZWxpeEFtcCAtICh0aGlzLnZpZXdIIDwgNTAwID8gMzggOiA2NikgKyBNYXRoLnNpbih0aGlzLnNpbVRpbWUgKiAzLjIpICogNTtcbiAgICBjb25zdCBzd29vcE9mZnNldCA9IHRoaXMuY2FzOUN1dEFuaW0gPiAwID8gTWF0aC5zaW4odGhpcy5jYXM5Q3V0QW5pbSAqIE1hdGguUEkpICogKHRoaXMuaGVsaXhBbXAgKyAzMikgOiAwO1xuICAgIHRoaXMuY2FzOVNwcml0ZS5zZXRQb3NpdGlvbih0aGlzLnJldGljbGVYICsgc2hha2VYLCBjYXM5SWRsZVkgKyBzd29vcE9mZnNldCk7XG4gICAgdGhpcy5jYXM5U3ByaXRlLnNldFJvdGF0aW9uKHRoaXMuY2FzOUN1dEFuaW0gPiAwID8gTWF0aC5zaW4odGhpcy5jYXM5Q3V0QW5pbSAqIE1hdGguUEkpICogLTAuMTggOiAwKTtcbiAgICB0aGlzLmNhczlTcHJpdGUuc2V0VmlzaWJsZSh0aGlzLnBoYXNlICE9PSAndGl0bGUnKTtcbiAgICB0aGlzLnJldGljbGVIaW50TGFiZWwuc2V0VmlzaWJsZSh0aGlzLnBoYXNlICE9PSAndGl0bGUnKTtcblxuICAgIC8vIExhc2VyIHNoZWFyIGZsYXNoIGR1cmluZyBDYXM5IGN1dFxuICAgIGlmICh0aGlzLmNhczlDdXRBbmltID4gMC4yNSkge1xuICAgICAgdGhpcy5meEdmeC5saW5lU3R5bGUoNiAqIHRoaXMuY2FzOUN1dEFuaW0sIDB4ZmYyYTlkLCB0aGlzLmNhczlDdXRBbmltKTtcbiAgICAgIHRoaXMuZnhHZnguYmVnaW5QYXRoKCk7XG4gICAgICB0aGlzLmZ4R2Z4Lm1vdmVUbyh0aGlzLnJldGljbGVYICsgc2hha2VYLCBiYXNlWSAtIHRoaXMuaGVsaXhBbXAgLSAzMCk7XG4gICAgICB0aGlzLmZ4R2Z4LmxpbmVUbyh0aGlzLnJldGljbGVYICsgc2hha2VYLCBiYXNlWSArIHRoaXMuaGVsaXhBbXAgKyAzMCk7XG4gICAgICB0aGlzLmZ4R2Z4LnN0cm9rZVBhdGgoKTtcbiAgICAgIHRoaXMuZnhHZngubGluZVN0eWxlKDIuNSAqIHRoaXMuY2FzOUN1dEFuaW0sIDB4ZmZmZmZmLCB0aGlzLmNhczlDdXRBbmltKTtcbiAgICAgIHRoaXMuZnhHZnguYmVnaW5QYXRoKCk7XG4gICAgICB0aGlzLmZ4R2Z4Lm1vdmVUbyh0aGlzLnJldGljbGVYICsgc2hha2VYLCBiYXNlWSAtIHRoaXMuaGVsaXhBbXAgLSAzMCk7XG4gICAgICB0aGlzLmZ4R2Z4LmxpbmVUbyh0aGlzLnJldGljbGVYICsgc2hha2VYLCBiYXNlWSArIHRoaXMuaGVsaXhBbXAgKyAzMCk7XG4gICAgICB0aGlzLmZ4R2Z4LnN0cm9rZVBhdGgoKTtcbiAgICB9XG5cbiAgICAvLyA1LiBSZW5kZXIgbWFnbmV0aWMgYmFzZS1wYWlyIGxvY2sgcHJvamVjdGlsZXNcbiAgICBmb3IgKGNvbnN0IHAgb2YgdGhpcy5wcm9qZWN0aWxlcykge1xuICAgICAgY29uc3Qgc2xvdCA9IHRoaXMuc2xvdHNbcC50YXJnZXRTbG90SW5kZXhdO1xuICAgICAgY29uc3QgdHggPSBzbG90ID8gdGhpcy5nZXRTbG90V29ybGRYKHNsb3QpIDogdGhpcy5yZXRpY2xlWDtcbiAgICAgIGNvbnN0IGVhc2UgPSAxIC0gTWF0aC5wb3coMSAtIHAudCwgMyk7XG4gICAgICBjb25zdCBjeCA9IFBoYXNlci5NYXRoLkxpbmVhcihwLnN0YXJ0WCwgdHgsIGVhc2UpO1xuICAgICAgY29uc3QgY3kgPSBQaGFzZXIuTWF0aC5MaW5lYXIocC5zdGFydFksIGJhc2VZLCBlYXNlKTtcblxuICAgICAgdGhpcy5meEdmeC5saW5lU3R5bGUoMywgcC5jb2xvciwgMC43KTtcbiAgICAgIHRoaXMuZnhHZnguYmVnaW5QYXRoKCk7XG4gICAgICB0aGlzLmZ4R2Z4Lm1vdmVUbyhwLnN0YXJ0WCwgcC5zdGFydFkpO1xuICAgICAgdGhpcy5meEdmeC5saW5lVG8oY3gsIGN5KTtcbiAgICAgIHRoaXMuZnhHZnguc3Ryb2tlUGF0aCgpO1xuXG4gICAgICB0aGlzLmZ4R2Z4LmZpbGxTdHlsZSgweGZmZmZmZiwgMSk7XG4gICAgICB0aGlzLmZ4R2Z4LmZpbGxDaXJjbGUoY3gsIGN5LCA3KTtcbiAgICAgIHRoaXMuZnhHZngubGluZVN0eWxlKDMsIHAuY29sb3IsIDEpO1xuICAgICAgdGhpcy5meEdmeC5zdHJva2VDaXJjbGUoY3gsIGN5LCAxMSk7XG4gICAgfVxuXG4gICAgLy8gNi4gUmVuZGVyIGV4cGFuZGluZyBlbmVyZ3kgd2F2ZXNcbiAgICBmb3IgKGNvbnN0IHcgb2YgdGhpcy5lbmVyZ3lXYXZlcykge1xuICAgICAgdGhpcy5meEdmeC5saW5lU3R5bGUoMywgdy5jb2xvciwgUGhhc2VyLk1hdGguQ2xhbXAody5pbnRlbnNpdHkgKiAwLjcsIDAsIDAuOSkpO1xuICAgICAgdGhpcy5meEdmeC5zdHJva2VDaXJjbGUody54ICsgc2hha2VYLCBiYXNlWSwgdy5yYWRpdXMpO1xuICAgIH1cblxuICAgIC8vIDcuIFJlbmRlciBwYXJ0aWNsZXMgJiBjZWxsdWxhciBhcHBsYXVzZSByaW5nc1xuICAgIGZvciAoY29uc3QgcHQgb2YgdGhpcy5wYXJ0aWNsZXMpIHtcbiAgICAgIGNvbnN0IGFscGhhID0gUGhhc2VyLk1hdGguQ2xhbXAocHQubGlmZSAvIHB0Lm1heExpZmUsIDAsIDEpO1xuICAgICAgaWYgKHB0LnJpbmcpIHtcbiAgICAgICAgY29uc3QgZXhwYW5kID0gKDEgLSBhbHBoYSkgKiA0NDtcbiAgICAgICAgdGhpcy5meEdmeC5saW5lU3R5bGUoMi41LCBwdC5jb2xvciwgYWxwaGEgKiAwLjg1KTtcbiAgICAgICAgdGhpcy5meEdmeC5zdHJva2VDaXJjbGUocHQueCwgcHQueSwgcHQuc2l6ZSArIGV4cGFuZCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLmZ4R2Z4LmZpbGxTdHlsZShwdC5jb2xvciwgYWxwaGEpO1xuICAgICAgICB0aGlzLmZ4R2Z4LmZpbGxDaXJjbGUocHQueCwgcHQueSwgcHQuc2l6ZSAqIGFscGhhKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyA4LiBWaXJhbCBibG9ja2VyIHN0aWNreSB3YXJuaW5nIHJpbmdcbiAgICBmb3IgKGNvbnN0IGJsayBvZiB0aGlzLmJsb2NrZXJzKSB7XG4gICAgICBpZiAoIWJsay5hbGl2ZSkgY29udGludWU7XG4gICAgICBjb25zdCBwdWxzZVIgPSAzOCArIE1hdGguc2luKHRoaXMuc2ltVGltZSAqIDgpICogNTtcbiAgICAgIHRoaXMuZnhHZngubGluZVN0eWxlKDIuNSwgMHhmZmIwMjAsIDAuNzUpO1xuICAgICAgdGhpcy5meEdmeC5zdHJva2VDaXJjbGUoYmxrLngsIGJsay55LCBwdWxzZVIpO1xuICAgIH1cblxuICAgIC8vIDkuIEJyaWVmIG9mZi10YXJnZXQgY3JpbXNvbiBlZGdlIHZpZ25ldHRlXG4gICAgaWYgKHRoaXMuZGFtYWdlRmxhc2ggPiAwKSB7XG4gICAgICB0aGlzLmZ4R2Z4LmZpbGxTdHlsZSgweGZmMjI0NCwgdGhpcy5kYW1hZ2VGbGFzaCAqIDAuMjIpO1xuICAgICAgdGhpcy5meEdmeC5maWxsUmVjdCgwLCAwLCB0aGlzLnZpZXdXLCB0aGlzLnZpZXdIKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHBvbGxHYW1lcGFkKCk6IHZvaWQge1xuICAgIGNvbnN0IHBhZHMgPSBuYXZpZ2F0b3IuZ2V0R2FtZXBhZHM/LigpO1xuICAgIGlmICghcGFkcykgcmV0dXJuO1xuICAgIGNvbnN0IHBhZCA9IHBhZHNbMF07XG4gICAgaWYgKCFwYWQpIHJldHVybjtcblxuICAgIGNvbnN0IHByZXNzZWROb3cgPSBwYWQuYnV0dG9ucy5tYXAoKGIpID0+IGIucHJlc3NlZCk7XG4gICAgY29uc3QganVzdFByZXNzZWQgPSAoaWR4OiBudW1iZXIpID0+IEJvb2xlYW4ocHJlc3NlZE5vd1tpZHhdICYmICF0aGlzLnByZXZHYW1lcGFkQnV0dG9uc1tpZHhdKTtcblxuICAgIGlmICh0aGlzLnBoYXNlID09PSAndGl0bGUnKSB7XG4gICAgICBpZiAoanVzdFByZXNzZWQoMCkgfHwganVzdFByZXNzZWQoOSkpIHtcbiAgICAgICAgdGhpcy5zdGFydFJ1bih0aGlzLmdlYXJJZCk7XG4gICAgICB9XG4gICAgfSBlbHNlIGlmICh0aGlzLnBoYXNlID09PSAncGxheWluZycgfHwgdGhpcy5waGFzZSA9PT0gJ3NwbGljaW5nJykge1xuICAgICAgaWYgKGp1c3RQcmVzc2VkKDApKSB0aGlzLmlucHV0QmFzZSgnQScpOyAvLyBBIC8gQ3Jvc3NcbiAgICAgIGlmIChqdXN0UHJlc3NlZCgxKSkgdGhpcy5pbnB1dEJhc2UoJ1UnKTsgLy8gQiAvIENpcmNsZVxuICAgICAgaWYgKGp1c3RQcmVzc2VkKDIpKSB0aGlzLmlucHV0QmFzZSgnQycpOyAvLyBYIC8gU3F1YXJlXG4gICAgICBpZiAoanVzdFByZXNzZWQoMykpIHRoaXMuaW5wdXRCYXNlKCdHJyk7IC8vIFkgLyBUcmlhbmdsZVxuICAgICAgaWYgKGp1c3RQcmVzc2VkKDUpIHx8IGp1c3RQcmVzc2VkKDcpKSB0aGlzLnRyaWdnZXJDdXRPclNwbGljZSgpOyAvLyBSQiAvIFJUXG4gICAgICBpZiAoanVzdFByZXNzZWQoNCkgfHwganVzdFByZXNzZWQoNikpIHRoaXMudHJpZ2dlclB1bHNlQ2xlYXIoKTsgLy8gTEIgLyBMVFxuICAgICAgaWYgKGp1c3RQcmVzc2VkKDkpKSB0aGlzLnNldFBhdXNlZCh0cnVlKTtcbiAgICB9IGVsc2UgaWYgKHRoaXMucGhhc2UgPT09ICdwYXVzZWQnICYmIGp1c3RQcmVzc2VkKDkpKSB7XG4gICAgICB0aGlzLnNldFBhdXNlZChmYWxzZSk7XG4gICAgfVxuXG4gICAgdGhpcy5wcmV2R2FtZXBhZEJ1dHRvbnMgPSBwcmVzc2VkTm93O1xuICB9XG5cbiAgcHVibGljIGdldEh1ZFNuYXBzaG90KCk6IEh1ZFNuYXBzaG90IHtcbiAgICBjb25zdCBuZXh0U2xvdCA9IHRoaXMuZ2V0TmV4dFVubWF0Y2hlZFNsb3QoKTtcbiAgICBjb25zdCBhbGxNYXRjaGVkID0gbmV4dFNsb3QgPT09IG51bGw7XG4gICAgY29uc3QgcGFtQWxpZ25lZCA9IHRoaXMuaXNQYW1BbGlnbmVkKCk7XG4gICAgY29uc3QgaGFzQmxvY2tlciA9IHRoaXMuZ2V0QWN0aXZlQmxvY2tlcnMoKS5sZW5ndGggPiAwO1xuXG4gICAgbGV0IG1hdGNoZWRDb3VudCA9IDA7XG4gICAgY29uc3QgcmVxdWlyZWRDb3VudCA9IHRoaXMuc3RhZ2UubXV0YXRlZEluZGljZXMubGVuZ3RoO1xuICAgIGNvbnN0IGdybmFDZWxsczogSHVkU25hcHNob3RbJ2dybmFDZWxscyddID0gW107XG5cbiAgICBmb3IgKGxldCBpID0gdGhpcy50YXJnZXRTbG90U3RhcnRJZHg7IGkgPCB0aGlzLnRhcmdldFNsb3RTdGFydElkeCArIDIwOyBpKyspIHtcbiAgICAgIGNvbnN0IHMgPSB0aGlzLnNsb3RzW2ldO1xuICAgICAgaWYgKCFzKSBjb250aW51ZTtcbiAgICAgIGlmIChzLmtpbmQgPT09ICdtdXRhdGVkJyAmJiBzLm1hdGNoZWQpIG1hdGNoZWRDb3VudCsrO1xuICAgICAgZ3JuYUNlbGxzLnB1c2goe1xuICAgICAgICBiYXNlOiBzLmRuYUJhc2UsXG4gICAgICAgIGtpbmQ6IHMua2luZCA9PT0gJ211dGF0ZWQnID8gJ211dGF0ZWQnIDogJ3NjYWZmb2xkJyxcbiAgICAgICAgbWF0Y2hlZDogcy5tYXRjaGVkLFxuICAgICAgICBhY3RpdmU6IEJvb2xlYW4obmV4dFNsb3QgJiYgbmV4dFNsb3Quc2xvdEluZGV4ID09PSBzLnNsb3RJbmRleCksXG4gICAgICB9KTtcbiAgICB9XG5cbiAgICBsZXQgc3RhdHVzVGV4dCA9ICdNQVRDSCBDT01QTEVNRU5UQVJZIEdVSURFLVJOQSBCQVNFUyAoQVx1MjE5NFUsIENcdTIxOTRHKSc7XG4gICAgbGV0IHN0YXR1c1RvbmU6IEh1ZFNuYXBzaG90WydzdGF0dXNUb25lJ10gPSAnbm9ybWFsJztcblxuICAgIGlmICh0aGlzLnN0YXR1c1RvYXN0VGltZXIgPiAwICYmIHRoaXMuc3RhdHVzVG9hc3QpIHtcbiAgICAgIHN0YXR1c1RleHQgPSB0aGlzLnN0YXR1c1RvYXN0O1xuICAgICAgc3RhdHVzVG9uZSA9IHRoaXMuc3RhdHVzVG9hc3RUb25lO1xuICAgIH0gZWxzZSBpZiAodGhpcy5waGFzZSA9PT0gJ3NwbGljaW5nJykge1xuICAgICAgc3RhdHVzVGV4dCA9ICdDTEVBTiBCUkVBSyEgUFJFU1MgU1BBQ0UgT1IgVEFQIFRPIFNQTElDRSBSRVBBSVIgVEVNUExBVEUhJztcbiAgICAgIHN0YXR1c1RvbmUgPSAnc3BsaWNlLXJlYWR5JztcbiAgICB9IGVsc2UgaWYgKGhhc0Jsb2NrZXIpIHtcbiAgICAgIHN0YXR1c1RleHQgPSAnVklSQUwgQkxPQ0tFUiBTSElFTERJTkcgU1RSQU5EIFx1MjAxNCBQUkVTUyBFIE9SIFRBUCBUTyBDTEVBUiEnO1xuICAgICAgc3RhdHVzVG9uZSA9ICdhbGVydCc7XG4gICAgfSBlbHNlIGlmIChhbGxNYXRjaGVkICYmIHBhbUFsaWduZWQpIHtcbiAgICAgIHN0YXR1c1RleHQgPSAnUEFNIFRBRyAoTkdHKSBMT0NLRUQgSU4gUkVUSUNMRSBcdTIwMTQgRklSRSBDQVM5IENVVCBOT1chJztcbiAgICAgIHN0YXR1c1RvbmUgPSAncGFtLXJlYWR5JztcbiAgICB9IGVsc2UgaWYgKGFsbE1hdGNoZWQpIHtcbiAgICAgIHN0YXR1c1RleHQgPSAnR1VJREUtUk5BIExPQ0tFRCBcdTIwMTQgV0FJVCBGT1IgR09MREVOIFBBTSAoTkdHKSBJTiBSRVRJQ0xFJztcbiAgICAgIHN0YXR1c1RvbmUgPSAncGFtLXJlYWR5JztcbiAgICB9IGVsc2UgaWYgKG5leHRTbG90KSB7XG4gICAgICBzdGF0dXNUZXh0ID0gYE5FWFQgTVVUQVRFRCBCQVNFOiBETkEgJHtuZXh0U2xvdC5kbmFCYXNlfSBcdTIxOTIgTUFUQ0ggV0lUSCAke2RuYVRvUm5hQ29tcGxlbWVudChuZXh0U2xvdC5kbmFCYXNlKX1gO1xuICAgICAgc3RhdHVzVG9uZSA9ICdub3JtYWwnO1xuICAgIH1cblxuICAgIHJldHVybiB7XG4gICAgICBwaGFzZTogdGhpcy5waGFzZSxcbiAgICAgIHN0YWdlSW5kZXg6IHRoaXMuc3RhZ2VJbmRleCxcbiAgICAgIHRvdGFsU3RhZ2VzOiBHRU5FX1NUQUdFUy5sZW5ndGgsXG4gICAgICBnZW5lQ29kZTogdGhpcy5zdGFnZS5jb2RlLFxuICAgICAgZ2VuZU5hbWU6IHRoaXMuc3RhZ2UubmFtZSxcbiAgICAgIHB1cml0eTogTWF0aC5yb3VuZCh0aGlzLnB1cml0eSksXG4gICAgICBzY29yZTogTWF0aC5yb3VuZCh0aGlzLnNjb3JlKSxcbiAgICAgIGNvbWJvOiB0aGlzLmNvbWJvLFxuICAgICAgc2hpZWxkczogdGhpcy5zaGllbGRzLFxuICAgICAgZ2VhcjogdGhpcy5nZWFySWQsXG4gICAgICBncm5hQ2VsbHMsXG4gICAgICBwYW1UYWc6IHRoaXMuc3RhZ2UucGFtVGFnLmpvaW4oJycpLFxuICAgICAgbWF0Y2hlZENvdW50LFxuICAgICAgcmVxdWlyZWRDb3VudCxcbiAgICAgIG5leHRFeHBlY3RlZFJuYTogbmV4dFNsb3QgPyBkbmFUb1JuYUNvbXBsZW1lbnQobmV4dFNsb3QuZG5hQmFzZSkgOiBudWxsLFxuICAgICAgcGFtQWxpZ25lZCxcbiAgICAgIGFsbE1hdGNoZWQsXG4gICAgICBoYXNBY3RpdmVCbG9ja2VyOiBoYXNCbG9ja2VyLFxuICAgICAgc3RhdHVzVGV4dCxcbiAgICAgIHN0YXR1c1RvbmUsXG4gICAgfTtcbiAgfVxuXG4gIHByaXZhdGUgZW1pdEh1ZCgpOiB2b2lkIHtcbiAgICB0aGlzLmNhbGxiYWNrcy5vbkh1ZFVwZGF0ZSh0aGlzLmdldEh1ZFNuYXBzaG90KCkpO1xuICB9XG5cbiAgcHVibGljIGdldERlYnVnU3RhdGUoKSB7XG4gICAgY29uc3QgbmV4dFNsb3QgPSB0aGlzLmdldE5leHRVbm1hdGNoZWRTbG90KCk7XG4gICAgY29uc3Qgc2NyZWVuOiAndGl0bGUnIHwgJ3BsYXlpbmcnIHwgJ2dhbWVvdmVyJyA9XG4gICAgICB0aGlzLnBoYXNlID09PSAndGl0bGUnID8gJ3RpdGxlJyA6IHRoaXMucGhhc2UgPT09ICdnYW1lb3ZlcicgPyAnZ2FtZW92ZXInIDogJ3BsYXlpbmcnO1xuICAgIHJldHVybiB7XG4gICAgICBzY3JlZW4sXG4gICAgICBwaGFzZTogdGhpcy5waGFzZSxcbiAgICAgIHNjb3JlOiBNYXRoLnJvdW5kKHRoaXMuc2NvcmUpLFxuICAgICAgbGl2ZXM6IE1hdGgubWF4KDAsIE1hdGguY2VpbCh0aGlzLnB1cml0eSAvIDIwKSksXG4gICAgICBwdXJpdHk6IE1hdGgucm91bmQodGhpcy5wdXJpdHkpLFxuICAgICAgY29tYm86IHRoaXMuY29tYm8sXG4gICAgICBzdGFnZTogdGhpcy5zdGFnZUluZGV4ICsgMSxcbiAgICAgIHBhbUFsaWduZWQ6IHRoaXMuaXNQYW1BbGlnbmVkKCksXG4gICAgICBhbGxNYXRjaGVkOiB0aGlzLmlzQWxsTWF0Y2hlZCgpLFxuICAgICAgbmV4dEV4cGVjdGVkUm5hOiBuZXh0U2xvdCA/IGRuYVRvUm5hQ29tcGxlbWVudChuZXh0U2xvdC5kbmFCYXNlKSA6IG51bGwsXG4gICAgICBhY3RpdmVCbG9ja2VyczogdGhpcy5nZXRBY3RpdmVCbG9ja2VycygpLmxlbmd0aCxcbiAgICAgIGdlYXI6IHRoaXMuZ2VhcklkLFxuICAgICAgcGxheWVyOiB7XG4gICAgICAgIHg6IE1hdGgucm91bmQodGhpcy5yZXRpY2xlWCksXG4gICAgICAgIHk6IE1hdGgucm91bmQodGhpcy5oZWxpeFkpLFxuICAgICAgfSxcbiAgICB9O1xuICB9XG59XG4iLCAiaW1wb3J0IHR5cGUgeyBEbmFCYXNlLCBHZWFyQ29uZmlnLCBHZWFySWQsIEdlbmVTdGFnZUNvbmZpZywgUHVyaXR5UmFuaywgUm5hQmFzZSB9IGZyb20gJy4uL3R5cGVzJztcblxuZXhwb3J0IGNvbnN0IEdFQVJfQ09ORklHUzogUmVjb3JkPEdlYXJJZCwgR2VhckNvbmZpZz4gPSB7XG4gIGJvb3N0ZXI6IHtcbiAgICBpZDogJ2Jvb3N0ZXInLFxuICAgIG5hbWU6ICdDYXRhbHl0aWMgQm9vc3RlcicsXG4gICAgdGFnOiAnU1BFRUQnLFxuICAgIHBlcms6ICdGYXN0ZXIgYmFzZSBsb2Nrcywgd2lkZXIgUEFNIGN1dCB3aW5kb3csIDEtcHVsc2UgYmxvY2tlciBzaGF0dGVyLicsXG4gICAgbG9ja0FuaW1TcGVlZDogMS40NSxcbiAgICBwYW1XaW5kb3dCb251c1B4OiAyOCxcbiAgICBibG9ja2VySGl0c1RvQ2xlYXI6IDEsXG4gICAgc3RhcnRpbmdTaGllbGRzOiAwLFxuICB9LFxuICBzaGllbGQ6IHtcbiAgICBpZDogJ3NoaWVsZCcsXG4gICAgbmFtZTogJ1NoaWVsZGVkIFByb2JlJyxcbiAgICB0YWc6ICdHVUFSRCcsXG4gICAgcGVyazogJzMgQmlvLVNoaWVsZCBjaGFyZ2VzIGJsb2NrIG9mZi10YXJnZXQgcGVuYWx0aWVzICYgYXV0by1jbGVhciB2aXJhbCBibG9ja2Vycy4nLFxuICAgIGxvY2tBbmltU3BlZWQ6IDEuMCxcbiAgICBwYW1XaW5kb3dCb251c1B4OiAwLFxuICAgIGJsb2NrZXJIaXRzVG9DbGVhcjogMixcbiAgICBzdGFydGluZ1NoaWVsZHM6IDMsXG4gIH0sXG59O1xuXG5leHBvcnQgY29uc3QgR0VORV9TVEFHRVM6IEdlbmVTdGFnZUNvbmZpZ1tdID0gW1xuICB7XG4gICAgaWQ6IDEsXG4gICAgY29kZTogJ0hCQi1cdTAzQjInLFxuICAgIG5hbWU6ICdIQkItXHUwM0IyIFBPSU5UIE1VVEFUSU9OJyxcbiAgICBkZXNjcmlwdGlvbjogJ0hlbW9nbG9iaW4gYmV0YS1jaGFpbiBzaW5nbGUtYmFzZSBkZWZlY3QnLFxuICAgIHNlcXVlbmNlMjA6IFsnRycsICdBJywgJ0MnLCAnVCcsICdDJywgJ0MnLCAnVCcsICdHJywgJ0EnLCAnRycsICdHJywgJ0EnLCAnRycsICdBJywgJ0EnLCAnRycsICdUJywgJ0MnLCAnVCcsICdHJ10sXG4gICAgbXV0YXRlZEluZGljZXM6IFs0LCA3LCAxMCwgMTQsIDE3XSxcbiAgICBwYW1UYWc6IFsnQScsICdHJywgJ0cnXSxcbiAgICBzY3JvbGxTcGVlZDogNzQsXG4gICAgYmxvY2tlckludGVydmFsOiA5LjUsXG4gICAgbWF4QmxvY2tlcnM6IDEsXG4gIH0sXG4gIHtcbiAgICBpZDogMixcbiAgICBjb2RlOiAnQ0ZUUi1cdTAzOTQnLFxuICAgIG5hbWU6ICdDRlRSIENIQU5ORUwgREVGRUNUJyxcbiAgICBkZXNjcmlwdGlvbjogJ0NobG9yaWRlIGlvbiB0cmFuc3BvcnRlciBkZWxldGlvbiBsb2N1cycsXG4gICAgc2VxdWVuY2UyMDogWydBJywgJ1QnLCAnQycsICdBJywgJ1QnLCAnQycsICdUJywgJ1QnLCAnVCcsICdHJywgJ0cnLCAnVCcsICdHJywgJ1QnLCAnVCcsICdUJywgJ0MnLCAnQycsICdUJywgJ0EnXSxcbiAgICBtdXRhdGVkSW5kaWNlczogWzIsIDUsIDgsIDExLCAxNCwgMThdLFxuICAgIHBhbVRhZzogWydUJywgJ0cnLCAnRyddLFxuICAgIHNjcm9sbFNwZWVkOiA4OCxcbiAgICBibG9ja2VySW50ZXJ2YWw6IDYuOCxcbiAgICBtYXhCbG9ja2VyczogMSxcbiAgfSxcbiAge1xuICAgIGlkOiAzLFxuICAgIGNvZGU6ICdSSE8tMjMnLFxuICAgIG5hbWU6ICdSSE9ET1BTSU4gU0hJRlQnLFxuICAgIGRlc2NyaXB0aW9uOiAnUmV0aW5hbCBwaG90b3JlY2VwdG9yIG1pc2ZvbGRpbmcgY29kb24nLFxuICAgIHNlcXVlbmNlMjA6IFsnQycsICdHJywgJ1QnLCAnQScsICdDJywgJ0cnLCAnQScsICdUJywgJ0MnLCAnRycsICdBJywgJ1QnLCAnRycsICdDJywgJ1QnLCAnQScsICdDJywgJ0cnLCAnQScsICdUJ10sXG4gICAgbXV0YXRlZEluZGljZXM6IFsxLCA0LCA3LCAxMCwgMTIsIDE1LCAxOF0sXG4gICAgcGFtVGFnOiBbJ0MnLCAnRycsICdHJ10sXG4gICAgc2Nyb2xsU3BlZWQ6IDEwMCxcbiAgICBibG9ja2VySW50ZXJ2YWw6IDUuNSxcbiAgICBtYXhCbG9ja2VyczogMixcbiAgfSxcbiAge1xuICAgIGlkOiA0LFxuICAgIGNvZGU6ICdETUQtNTEnLFxuICAgIG5hbWU6ICdEWVNUUk9QSElOIEZSQU1FIEZBVUxUJyxcbiAgICBkZXNjcmlwdGlvbjogJ0V4b24tNTEgcmVhZGluZyBmcmFtZSByZXN0b3JhdGlvbiBzaXRlJyxcbiAgICBzZXF1ZW5jZTIwOiBbJ1QnLCAnRycsICdBJywgJ0MnLCAnRycsICdUJywgJ0EnLCAnQycsICdUJywgJ0cnLCAnRycsICdBJywgJ0MnLCAnVCcsICdBJywgJ0cnLCAnQycsICdUJywgJ0EnLCAnQyddLFxuICAgIG11dGF0ZWRJbmRpY2VzOiBbMSwgMywgNiwgOSwgMTEsIDE0LCAxNiwgMTldLFxuICAgIHBhbVRhZzogWydHJywgJ0cnLCAnRyddLFxuICAgIHNjcm9sbFNwZWVkOiAxMTIsXG4gICAgYmxvY2tlckludGVydmFsOiA0LjgsXG4gICAgbWF4QmxvY2tlcnM6IDIsXG4gIH0sXG4gIHtcbiAgICBpZDogNSxcbiAgICBjb2RlOiAnQlJDQS0xJyxcbiAgICBuYW1lOiAnQlJDQTEgUkVQQUlSIEJSRUFLJyxcbiAgICBkZXNjcmlwdGlvbjogJ0hpZ2gtcHJlY2lzaW9uIGRvdWJsZS1zdHJhbmQgY2hlY2twb2ludCByZXBhaXInLFxuICAgIHNlcXVlbmNlMjA6IFsnQScsICdHJywgJ0MnLCAnVCcsICdHJywgJ0EnLCAnQycsICdUJywgJ0EnLCAnQycsICdHJywgJ1QnLCAnQycsICdBJywgJ0cnLCAnVCcsICdHJywgJ0EnLCAnQycsICdBJ10sXG4gICAgbXV0YXRlZEluZGljZXM6IFswLCAyLCA0LCA3LCA5LCAxMSwgMTMsIDE1LCAxNywgMTldLFxuICAgIHBhbVRhZzogWydUJywgJ0cnLCAnRyddLFxuICAgIHNjcm9sbFNwZWVkOiAxMjQsXG4gICAgYmxvY2tlckludGVydmFsOiA0LjIsXG4gICAgbWF4QmxvY2tlcnM6IDIsXG4gIH0sXG5dO1xuXG5leHBvcnQgZnVuY3Rpb24gZG5hVG9SbmFDb21wbGVtZW50KGRuYTogRG5hQmFzZSk6IFJuYUJhc2Uge1xuICBzd2l0Y2ggKGRuYSkge1xuICAgIGNhc2UgJ0EnOiByZXR1cm4gJ1UnO1xuICAgIGNhc2UgJ1QnOiByZXR1cm4gJ0EnO1xuICAgIGNhc2UgJ0MnOiByZXR1cm4gJ0cnO1xuICAgIGNhc2UgJ0cnOiByZXR1cm4gJ0MnO1xuICB9XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBybmFNYXRjaGVzRG5hKHJuYTogUm5hQmFzZSwgZG5hOiBEbmFCYXNlKTogYm9vbGVhbiB7XG4gIHJldHVybiBkbmFUb1JuYUNvbXBsZW1lbnQoZG5hKSA9PT0gcm5hO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gZ2V0RG5hQmFzZUNvbG9yKGJhc2U6IERuYUJhc2UpOiBudW1iZXIge1xuICBzd2l0Y2ggKGJhc2UpIHtcbiAgICBjYXNlICdBJzogcmV0dXJuIDB4MDBmMGZmO1xuICAgIGNhc2UgJ1QnOiByZXR1cm4gMHhmZjJhOWQ7XG4gICAgY2FzZSAnQyc6IHJldHVybiAweDAwZmZhNjtcbiAgICBjYXNlICdHJzogcmV0dXJuIDB4ZmZiMDIwO1xuICB9XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBjb21wdXRlUHVyaXR5UmFuayhwdXJpdHk6IG51bWJlciwgb2ZmVGFyZ2V0Q3V0czogbnVtYmVyLCB2aWN0b3J5OiBib29sZWFuKToge1xuICByYW5rOiBQdXJpdHlSYW5rO1xuICB0aXRsZTogc3RyaW5nO1xuICBzdW1tYXJ5OiBzdHJpbmc7XG59IHtcbiAgaWYgKCF2aWN0b3J5KSB7XG4gICAgcmV0dXJuIHtcbiAgICAgIHJhbms6ICdDJyxcbiAgICAgIHRpdGxlOiAnTVVUQVRJT04gQ0FTQ0FERScsXG4gICAgICBzdW1tYXJ5OiAnR2VuZXRpYyBwdXJpdHkgY29sbGFwc2VkLiBFcXVpcCBTaGllbGRlZCBQcm9iZSBvciB0aW1lIHlvdXIgUEFNIGN1dHMgY2FyZWZ1bGx5LicsXG4gICAgfTtcbiAgfVxuICBpZiAocHVyaXR5ID49IDk1ICYmIG9mZlRhcmdldEN1dHMgPT09IDApIHtcbiAgICByZXR1cm4ge1xuICAgICAgcmFuazogJ1MnLFxuICAgICAgdGl0bGU6ICdNQVNURVIgR0VORVRJQ0lTVCcsXG4gICAgICBzdW1tYXJ5OiAnWmVybyBvZmYtdGFyZ2V0IGN1dHMhIEZsYXdsZXNzIENSSVNQUiBwcmVjaXNpb24gXHUyMDE0IGNlbGx1bGFyIGFwcGxhdXNlIScsXG4gICAgfTtcbiAgfVxuICBpZiAocHVyaXR5ID49IDg1KSB7XG4gICAgcmV0dXJuIHtcbiAgICAgIHJhbms6ICdBJyxcbiAgICAgIHRpdGxlOiAnUFJFQ0lTSU9OIFNVUkdFT04nLFxuICAgICAgc3VtbWFyeTogJ0NsZWFuIG1vbGVjdWxhciBzcGxpY2VzIHdpdGggaGlnaCBnZW5ldGljIHB1cml0eSBhY3Jvc3MgdGhlIGdlbm9tZS4nLFxuICAgIH07XG4gIH1cbiAgaWYgKHB1cml0eSA+PSA3MCkge1xuICAgIHJldHVybiB7XG4gICAgICByYW5rOiAnQicsXG4gICAgICB0aXRsZTogJ0xBQiBTUEVDSUFMSVNUJyxcbiAgICAgIHN1bW1hcnk6ICdIZXJlZGl0YXJ5IG11dGF0aW9ucyBwYXRjaGVkLiBUaWdodGVuIFBBTSB0aW1pbmcgdG8gcHVzaCBmb3IgUy1SYW5rLicsXG4gICAgfTtcbiAgfVxuICByZXR1cm4ge1xuICAgIHJhbms6ICdDJyxcbiAgICB0aXRsZTogJ0ZJRUxEIFRSQUlORUUnLFxuICAgIHN1bW1hcnk6ICdNdXRhdGlvbnMgcmVwYWlyZWQgd2l0aCBub3RhYmxlIG9mZi10YXJnZXQgY29sbGF0ZXJhbC4gVHJ5IGFub3RoZXIgcnVuIScsXG4gIH07XG59XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IFBsYXRmb3JtIHN0b3JhZ2UsIGF1dG8tc2F2ZSwgYW5kIHRvdWNoLWdhbWVwYWQgaGVscGVycyBmb3JcbiAqIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIFdyYXBzIGB3aW5kb3cucGlsbG93Zm9ydD8uc3RvcmFnZWAgKHdpdGggYSBzYWZlIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrIGZvclxuICogbG9jYWwgcGxheXRlc3RzIGFuZCBzdGFuZGFsb25lIHByZXZpZXdzKSBhbmQgYHdpbmRvdy5waWxsb3dmb3J0Py5nYW1lcGFkYFxuICogc28gZ2FtZXMgZG8gbm90IG5lZWQgdG8gcmUtaW1wbGVtZW50IHBlcnNpc3RlbmNlIHBsdW1iaW5nIG9yIHJlYWQgU0RLIGAuZC50c2BcbiAqIGZpbGVzIG9uIGV2ZXJ5IGJ1aWxkLlxuICovXG5cbi8qKiBBIHRvdWNoLWdhbWVwYWQgYnV0dG9uIHNwZWMgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCB0eXBlIEdhbWVwYWRCdXR0b24gPSB0cnVlIHwgc3RyaW5nIHwge2xhYmVsOiBzdHJpbmc7IGtleTogc3RyaW5nfTtcblxuLyoqIFRvdWNoLWdhbWVwYWQgY29udHJvbCBsYXlvdXQgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgR2FtZXBhZENvbnRyb2xzIHtcbiAgZHBhZD86IHRydWUgfCAnYXJyb3dzJyB8ICd3YXNkJztcbiAgYT86IEdhbWVwYWRCdXR0b247XG4gIGI/OiBHYW1lcGFkQnV0dG9uO1xuICB4PzogR2FtZXBhZEJ1dHRvbjtcbiAgeT86IEdhbWVwYWRCdXR0b247XG4gIGxvb2s/OiAoZHg6IG51bWJlciwgZHk6IG51bWJlcikgPT4gdm9pZDtcbiAgem9vbT86IHRydWU7XG59XG5cbi8qKiBPcHRpb25zIGZvciByZWdpc3RlckF1dG9TYXZlKCksIG1hdGNoaW5nIGBwaWxsb3dmb3J0L3N0b3JhZ2UuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1dG9TYXZlT3B0aW9ucyB7XG4gIC8qKiBQZXJpb2RpYyBzYXZlIGludGVydmFsIGluIG1zIChkZWZhdWx0IDEwMDAwLCBtaW4gMTAwMDsgMCBkaXNhYmxlcykuICovXG4gIGludGVydmFsTXM/OiBudW1iZXI7XG4gIC8qKiBXaGVuIHNldCwgcGVyc2lzdHMgdGhlIGNhbGxiYWNrJ3MgcmV0dXJuIHZhbHVlIHVuZGVyIHRoaXMgc2luZ2xlIGtleS4gKi9cbiAga2V5Pzogc3RyaW5nO1xufVxuXG4vKiogQ2FsbGJhY2sgcGFzc2VkIHRvIHJlZ2lzdGVyQXV0b1NhdmUoKS4gKi9cbmV4cG9ydCB0eXBlIEF1dG9TYXZlQ2FsbGJhY2sgPSAoXG4gIHJlYXNvbjogc3RyaW5nLFxuKSA9PlxuICB8IFJlY29yZDxzdHJpbmcsIHVua25vd24+XG4gIHwgdW5rbm93blxuICB8IHZvaWRcbiAgfCBQcm9taXNlPFJlY29yZDxzdHJpbmcsIHVua25vd24+IHwgdW5rbm93biB8IHZvaWQ+O1xuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydFN0b3JhZ2Uge1xuICBnZXQ8VCA9IHVua25vd24+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU/OiBUKTogUHJvbWlzZTxUIHwgbnVsbD47XG4gIHNldDxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+O1xuICBkZWxldGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+O1xuICBvbkF1dG9TYXZlKGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLCBvcHRpb25zPzogQXV0b1NhdmVPcHRpb25zKTogKCkgPT4gdm9pZDtcbn1cblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRHbG9iYWwge1xuICBzdG9yYWdlPzogUGlsbG93Zm9ydFN0b3JhZ2U7XG4gIGdhbWVwYWQ/OiB7XG4gICAgc2V0Q29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkO1xuICB9O1xufVxuXG4vKipcbiAqIE1heCB0aW1lIChtcykgdG8gd2FpdCBmb3IgdGhlIHBhcmVudC1mcmFtZSBzdG9yYWdlIGJyaWRnZSBiZWZvcmUgZmFsbGluZyBiYWNrXG4gKiB0byBgbG9jYWxTdG9yYWdlYC4gUHJldmVudHMgMTVzIGZyZWV6ZXMgd2hlbiBhIGdhbWUgaXMgZW1iZWRkZWQgaW4gYW4gaWZyYW1lXG4gKiB3aXRob3V0IFBpbGxvd2ZvcnQncyBzdG9yYWdlIGhvc3QgKGUuZy4gWmlwbGluZSBTeFMgb3IgQ3Jvd2RQaXgpLlxuICovXG5jb25zdCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyA9IDIwMDA7XG5cbi8qKiBTdG9yYWdlIGluc3RhbmNlcyB0aGF0IHRpbWVkIG91dCB3aXRoIG5vIGhvc3QgcmVzcG9uZGVyIChjaXJjdWl0IGJyZWFrZXIpLiAqL1xuY29uc3QgdGltZWRPdXRTdG9yYWdlcyA9IG5ldyBXZWFrU2V0PFBpbGxvd2ZvcnRTdG9yYWdlPigpO1xuXG5mdW5jdGlvbiBnZXRQaWxsb3dmb3J0KCk6IFBpbGxvd2ZvcnRHbG9iYWwgfCB1bmRlZmluZWQge1xuICByZXR1cm4gKGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfSkucGlsbG93Zm9ydDtcbn1cblxuZnVuY3Rpb24gY2FsbEhvc3RTdG9yYWdlPFQ+KFxuICBzdG9yYWdlOiBQaWxsb3dmb3J0U3RvcmFnZSxcbiAgZm46ICgpID0+IFByb21pc2U8VD4sXG4pOiBQcm9taXNlPFQ+IHtcbiAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIFByb21pc2UucmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgfVxuICByZXR1cm4gbmV3IFByb21pc2U8VD4oKHJlc29sdmUsIHJlamVjdCkgPT4ge1xuICAgIGxldCBzZXR0bGVkID0gZmFsc2U7XG4gICAgY29uc3QgdGltZXIgPSBzZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgIGlmIChzZXR0bGVkKSByZXR1cm47XG4gICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgIHRpbWVkT3V0U3RvcmFnZXMuYWRkKHN0b3JhZ2UpO1xuICAgICAgY29uc29sZS53YXJuKFxuICAgICAgICAnW3dlYi1raXRdIGhvc3Qgc3RvcmFnZSB0aW1lZCBvdXQ7IGZhbGxpbmcgYmFjayB0byBsb2NhbFN0b3JhZ2UgZm9yIHRoaXMgc2Vzc2lvbi4nLFxuICAgICAgKTtcbiAgICAgIHJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gICAgfSwgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMpO1xuXG4gICAgUHJvbWlzZS5yZXNvbHZlKClcbiAgICAgIC50aGVuKGZuKVxuICAgICAgLnRoZW4oXG4gICAgICAgICh2YWx1ZSkgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlc29sdmUodmFsdWUpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICAgKGVycikgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlamVjdChlcnIpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICk7XG4gIH0pO1xufVxuXG5mdW5jdGlvbiByZWFkTG9jYWxTdG9yYWdlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBUIHtcbiAgdHJ5IHtcbiAgICBjb25zdCByYXcgPSBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uZ2V0SXRlbShrZXkpO1xuICAgIGlmIChyYXcgPT09IG51bGwgfHwgcmF3ID09PSB1bmRlZmluZWQpIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gICAgcmV0dXJuIEpTT04ucGFyc2UocmF3KSBhcyBUO1xuICB9IGNhdGNoIHtcbiAgICByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICB9XG59XG5cbmZ1bmN0aW9uIHdyaXRlTG9jYWxTdG9yYWdlKGtleTogc3RyaW5nLCB2YWx1ZTogdW5rbm93bik6IHZvaWQge1xuICB0cnkge1xuICAgIGlmICh2YWx1ZSA9PT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCBzZXJpYWxpemVkID0gSlNPTi5zdHJpbmdpZnkodmFsdWUpO1xuICAgIGlmIChzZXJpYWxpemVkICE9PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5zZXRJdGVtKGtleSwgc2VyaWFsaXplZCk7XG4gICAgfVxuICB9IGNhdGNoIHtcbiAgICAvLyBPcGFxdWUgYmxvYjogaWZyYW1lcyBhbmQgcXVvdGEgZXJyb3JzIHRocm93OyBpZ25vcmUgc2FmZWx5LlxuICB9XG59XG5cbi8qKlxuICogUmVhZHMgcGVyc2lzdGVkIEpTT04gZm9yIGBrZXlgLCBmYWxsaW5nIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAgYW5kIHRoZW5cbiAqIGBkZWZhdWx0VmFsdWVgIHdoZW4gbWlzc2luZyBvciB1bnJlYWRhYmxlLlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gbG9hZFN0YXRlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmdldCkge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCB2YWx1ZSA9IGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PlxuICAgICAgICBzdG9yYWdlLmdldDxUPihrZXksIGRlZmF1bHRWYWx1ZSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHZhbHVlID09PSBudWxsIHx8IHZhbHVlID09PSB1bmRlZmluZWQgPyBkZWZhdWx0VmFsdWUgOiB2YWx1ZTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHJldHVybiByZWFkTG9jYWxTdG9yYWdlKGtleSwgZGVmYXVsdFZhbHVlKTtcbn1cblxuLyoqXG4gKiBQZXJzaXN0cyBKU09OLXNlcmlhbGl6YWJsZSBgdmFsdWVgIHVuZGVyIGBrZXlgIHZpYSBwbGF0Zm9ybSBzdG9yYWdlLCBmYWxsaW5nXG4gKiBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgLiBOZXZlciB0aHJvd3Mgb24gc3RvcmFnZSB1bmF2YWlsYWJpbGl0eS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHNhdmVTdGF0ZTxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LnNldCkge1xuICAgIHRyeSB7XG4gICAgICByZXR1cm4gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2Uuc2V0KGtleSwgdmFsdWUpKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHdyaXRlTG9jYWxTdG9yYWdlKGtleSwgdmFsdWUpO1xuICByZXR1cm4gdmFsdWU7XG59XG5cbi8qKiBEZWxldGVzIGBrZXlgIGZyb20gcGxhdGZvcm0gc3RvcmFnZSAob3IgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2spLiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGRlbGV0ZVN0YXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5kZWxldGUpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2UuZGVsZXRlKGtleSkpO1xuICAgICAgcmV0dXJuO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgdHJ5IHtcbiAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaW4gb3BhcXVlIGlmcmFtZXMuXG4gIH1cbn1cblxuZnVuY3Rpb24gbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogdm9pZCB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICB3cml0ZUxvY2FsU3RvcmFnZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgZm9yIChjb25zdCBbaywgdl0gb2YgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPikpIHtcbiAgICAgIGlmICh2ICE9PSB1bmRlZmluZWQpIHdyaXRlTG9jYWxTdG9yYWdlKGssIHYpO1xuICAgIH1cbiAgfVxufVxuXG5hc3luYyBmdW5jdGlvbiBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IFByb21pc2U8dm9pZD4ge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgYXdhaXQgc2F2ZVN0YXRlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pXG4gICAgICAgIC5maWx0ZXIoKFssIHZdKSA9PiB2ICE9PSB1bmRlZmluZWQpXG4gICAgICAgIC5tYXAoKFtrLCB2XSkgPT4gc2F2ZVN0YXRlKGssIHYpKSxcbiAgICApO1xuICB9XG59XG5cbi8qKlxuICogUmVnaXN0ZXJzIGFuIGF1dG8tc2F2ZSBjYWxsYmFjayB1c2luZyBgcGlsbG93Zm9ydC5zdG9yYWdlLm9uQXV0b1NhdmVgIHdoZW5cbiAqIGF2YWlsYWJsZSwgb3IgZmFsbHMgYmFjayB0byBgdmlzaWJpbGl0eWNoYW5nZWAsIGBwYWdlaGlkZWAsIGFuZCBhIHBlcmlvZGljXG4gKiB0aW1lciB3cml0aW5nIHRocm91Z2ggYHNhdmVTdGF0ZWAuIFJldHVybnMgYHVuc3Vic2NyaWJlKClgLlxuICovXG5leHBvcnQgZnVuY3Rpb24gcmVnaXN0ZXJBdXRvU2F2ZShcbiAgY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyA9IHt9LFxuKTogKCkgPT4gdm9pZCB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5vbkF1dG9TYXZlICYmICF0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBzdG9yYWdlLm9uQXV0b1NhdmUoYXN5bmMgKHJlYXNvbikgPT4ge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgICAgICByZXR1cm4gdW5kZWZpbmVkO1xuICAgICAgfVxuICAgICAgLy8gTWlycm9yIHRvIGxvY2FsU3RvcmFnZSAoY2F1Z2h0IG5vLW9wIGluIHJlYWwgUGlsbG93Zm9ydCBnYW1lIGlmcmFtZXMpXG4gICAgICAvLyBzbyBob3N0bGVzcyBpZnJhbWVzIHN0aWxsIHBlcnNpc3QgaWYgbm8gZWFybGllciByZWFkIHRpbWVkIG91dCwgd2hpbGVcbiAgICAgIC8vIHJldHVybmluZyBgZGF0YWAgcHJlc2VydmVzIHN0b3JhZ2UuanMncyBzZXRCYXRjaCArIGZsdXNoSW1tZWRpYXRlLlxuICAgICAgbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShkYXRhLCBvcHRpb25zKTtcbiAgICAgIHJldHVybiBkYXRhO1xuICAgIH0sIG9wdGlvbnMpO1xuICB9XG5cbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGNvbnN0IHJ1biA9IGFzeW5jIChyZWFzb246IHN0cmluZykgPT4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIHRyeSB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICB9IGNhdGNoIChlcnJvcikge1xuICAgICAgY29uc29sZS5lcnJvcignW3dlYi1raXRdIGF1dG8tc2F2ZTonLCBlcnJvcik7XG4gICAgfVxuICB9O1xuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCBsaXN0ZW5lck9wdHMgPSB7c2lnbmFsOiBhYm9ydC5zaWduYWx9O1xuICBjb25zdCBkb2MgPSAoZ2xvYmFsVGhpcyBhcyB7ZG9jdW1lbnQ/OiBEb2N1bWVudH0pLmRvY3VtZW50O1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBkb2M/LmFkZEV2ZW50TGlzdGVuZXIoXG4gICAgJ3Zpc2liaWxpdHljaGFuZ2UnLFxuICAgICgpID0+IHtcbiAgICAgIGlmIChkb2M/LnZpc2liaWxpdHlTdGF0ZSA9PT0gJ2hpZGRlbicpIHZvaWQgcnVuKCd2aXNpYmlsaXR5Y2hhbmdlJyk7XG4gICAgfSxcbiAgICBsaXN0ZW5lck9wdHMsXG4gICk7XG4gIHdpbj8uYWRkRXZlbnRMaXN0ZW5lcigncGFnZWhpZGUnLCAoKSA9PiB2b2lkIHJ1bigncGFnZWhpZGUnKSwgbGlzdGVuZXJPcHRzKTtcblxuICBjb25zdCByYXdJbnRlcnZhbCA9IG9wdGlvbnMuaW50ZXJ2YWxNcyA/PyAxMDAwMDtcbiAgbGV0IHRpbWVyOiBSZXR1cm5UeXBlPHR5cGVvZiBzZXRJbnRlcnZhbD4gfCBudWxsID0gbnVsbDtcbiAgaWYgKE51bWJlci5pc0Zpbml0ZShyYXdJbnRlcnZhbCkgJiYgcmF3SW50ZXJ2YWwgPiAwKSB7XG4gICAgY29uc3QgY2xhbXBlZE1zID0gTWF0aC5tYXgoMTAwMCwgcmF3SW50ZXJ2YWwpO1xuICAgIHRpbWVyID0gc2V0SW50ZXJ2YWwoKCkgPT4gdm9pZCBydW4oJ2ludGVydmFsJyksIGNsYW1wZWRNcyk7XG4gIH1cblxuICByZXR1cm4gKCkgPT4ge1xuICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICBhYm9ydC5hYm9ydCgpO1xuICAgIGlmICh0aW1lciAhPT0gbnVsbCkgY2xlYXJJbnRlcnZhbCh0aW1lcik7XG4gIH07XG59XG5cbi8qKlxuICogU2hvd3Mgb3IgdXBkYXRlcyB0b3VjaCBjb250cm9scyBvbiBwaG9uZXMsIG9yIGhpZGVzIHRoZW0gd2hlbiBgbnVsbGAuXG4gKiBTYWZlIG5vLW9wIHdoZW4gdGhlIHRvdWNoLWdhbWVwYWQgc2NyaXB0IGlzIG5vdCBsb2FkZWQuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBzZXRUb3VjaENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgKFxuICAgICAgZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9XG4gICAgKS5waWxsb3dmb3J0Py5nYW1lcGFkPy5zZXRDb250cm9scyhjb250cm9scyk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpZiB0b3VjaC1nYW1lcGFkIGhvc3Qgc2NyaXB0IGlzIHVuYXZhaWxhYmxlLlxuICB9XG59XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IEVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gcGx1bWJpbmcgZm9yIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIEhhbmRsZXMgZmlyc3QtZ2VzdHVyZSBBdWRpb0NvbnRleHQgdW5sb2NrLCBpZnJhbWUtc2FmZSBgZmV0Y2goc3RyaW5nKWAgYXVkaW9cbiAqIGxvYWRpbmcsIGxvb3BpbmcgQkdNIHdpdGggY3Jvc3NmYWRlL3N0b3AsIHJhdGUtbGltaXRlZCBvbmUtc2hvdCBTRlgsIHZvbHVtZVxuICogYnVzZXMsIGFuZCBvcHRpb25hbCBtdXRlIHBlcnNpc3RlbmNlLiBDb250YWlucyBubyBwcmVzZXQgc291bmRzOyBleHBvc2VzXG4gKiBgY29udGV4dGAgYW5kIGBzZnhHYWluYC9gYmdtR2FpbmAgc28gZ2FtZXMgd2l0aCBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocyBjYW5cbiAqIGNvbm5lY3QgaW50byB0aGUgc2FtZSB1bmxvY2tlZCwgbXV0ZS1hd2FyZSBidXMuXG4gKi9cblxuaW1wb3J0IHtsb2FkU3RhdGUsIHNhdmVTdGF0ZX0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5cbi8qKiBPcHRpb25zIGZvciBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb09wdGlvbnMge1xuICAvKiogSW5pdGlhbCBCR00gYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuNS4gKi9cbiAgYmdtVm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBTRlggYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuOC4gKi9cbiAgc2Z4Vm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBtdXRlIHN0YXRlIChvdmVycmlkZGVuIGlmIGBtdXRlU3RvcmFnZUtleWAgaGFzIGEgc2F2ZWQgdmFsdWUpLiAqL1xuICBtdXRlZD86IGJvb2xlYW47XG4gIC8qKiBXaGVuIHNldCwgbG9hZHMgYW5kIHBlcnNpc3RzIHRoZSBtdXRlIGJvb2xlYW4gdW5kZXIgdGhpcyBzdG9yYWdlIGtleS4gKi9cbiAgbXV0ZVN0b3JhZ2VLZXk/OiBzdHJpbmc7XG4gIC8qKiBEZWZhdWx0IG1pbmltdW0gbXMgYmV0d2VlbiBpZGVudGljYWwgU0ZYIHBsYXlzLiBEZWZhdWx0IDQwLiAqL1xuICBkZWZhdWx0U2Z4TWluR2FwTXM/OiBudW1iZXI7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHN1cHBseWluZyBhIGZha2UgQXVkaW9Db250ZXh0LiAqL1xuICBjcmVhdGVDb250ZXh0PzogKCkgPT4gQXVkaW9Db250ZXh0O1xuICAvKiogVGVzdCBob29rIGZvciB0aGUgbW9ub3RvbmljIGNsb2NrIChtcykuIERlZmF1bHRzIHRvIGBwZXJmb3JtYW5jZS5ub3dgLiAqL1xuICBub3c/OiAoKSA9PiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5QmdtKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEJnbVBsYXlPcHRpb25zIHtcbiAgbG9vcD86IGJvb2xlYW47XG4gIC8qKiBQZXItdHJhY2sgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBPcHRpb25hbCBmYWRlLWluL291dCBkdXJhdGlvbiBpbiBtcy4gRGVmYXVsdCAwLiAqL1xuICBmYWRlTXM/OiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5U2Z4KCkuICovXG5leHBvcnQgaW50ZXJmYWNlIFNmeFBsYXlPcHRpb25zIHtcbiAgLyoqIFBlci1wbGF5IGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogQmFzZSBwbGF5YmFjayByYXRlLiBEZWZhdWx0IDEuICovXG4gIHJhdGU/OiBudW1iZXI7XG4gIC8qKiBSYW5kb20gXHUwMEIxIHBsYXliYWNrIHJhdGUgc3ByZWFkIChlLmcuIDAuMDggXHUyMTkyIFtyYXRlLTAuMDgsIHJhdGUrMC4wOF0pLiAqL1xuICBqaXR0ZXI/OiBudW1iZXI7XG4gIC8qKiBNaW5pbXVtIG1zIGJldHdlZW4gcGxheXMgb2YgdGhlIHNhbWUga2V5LiBEZWZhdWx0cyB0byBgZGVmYXVsdFNmeE1pbkdhcE1zYC4gKi9cbiAgbWluR2FwTXM/OiBudW1iZXI7XG59XG5cbi8qKiBIYW5kbGUgcmV0dXJuZWQgYnkgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9NYW5hZ2VyIHtcbiAgLyoqIFVubG9ja2VkIEF1ZGlvQ29udGV4dCAobnVsbCBiZWZvcmUgZmlyc3QgdW5sb2NrIG9yIHdoZW4gdW5zdXBwb3J0ZWQpLiAqL1xuICByZWFkb25seSBjb250ZXh0OiBBdWRpb0NvbnRleHQgfCBudWxsO1xuICAvKiogQkdNIGdhaW4gYnVzIGZvciBjdXN0b20gcm91dGluZy4gKi9cbiAgcmVhZG9ubHkgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogU0ZYIGdhaW4gYnVzIGZvciBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocy4gKi9cbiAgcmVhZG9ubHkgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogTGF6aWx5IGNyZWF0ZXMgYW5kIHJlc3VtZXMgdGhlIEF1ZGlvQ29udGV4dDsgc2FmZSB0byBjYWxsIHJlcGVhdGVkbHkuICovXG4gIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+O1xuICAvKiogUHJlbG9hZHMgbmFtZWQgYXVkaW8gVVJMcyBpbiBwYXJhbGxlbDsgbmV2ZXIgcmVqZWN0cyBvbiBtaXNzaW5nIGZpbGVzLiAqL1xuICBsb2FkKFxuICAgIHRyYWNrczogUmVjb3JkPHN0cmluZywgc3RyaW5nIHwgVVJMPixcbiAgKTogUHJvbWlzZTx7bG9hZGVkOiBzdHJpbmdbXTsgZmFpbGVkOiBzdHJpbmdbXX0+O1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBsb29waW5nIEJHTS4gKi9cbiAgcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogQmdtUGxheU9wdGlvbnMpOiB2b2lkO1xuICAvKiogU3RvcHMgYWN0aXZlIEJHTSAod2l0aCBvcHRpb25hbCBmYWRlLW91dCBpbiBtcykuICovXG4gIHN0b3BCZ20oZmFkZU1zPzogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgYSBvbmUtc2hvdCBTRlguICovXG4gIHBsYXlTZngoa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IFNmeFBsYXlPcHRpb25zKTogdm9pZDtcbiAgc2V0TXV0ZWQobXV0ZWQ6IGJvb2xlYW4pOiB2b2lkO1xuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW47XG4gIGlzTXV0ZWQoKTogYm9vbGVhbjtcbiAgc2V0QmdtVm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgc2V0U2Z4Vm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFN0b3BzIGF1ZGlvLCByZW1vdmVzIGdlc3R1cmUgbGlzdGVuZXJzLCBhbmQgY2xvc2VzIHRoZSBBdWRpb0NvbnRleHQuICovXG4gIGRpc3Bvc2UoKTogdm9pZDtcbn1cblxuZnVuY3Rpb24gY2xhbXAwMSh2OiBudW1iZXIpOiBudW1iZXIge1xuICByZXR1cm4gTnVtYmVyLmlzRmluaXRlKHYpID8gTWF0aC5taW4oMSwgTWF0aC5tYXgoMCwgdikpIDogMDtcbn1cblxuYXN5bmMgZnVuY3Rpb24gcmVhZFNhdmVkTXV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8Ym9vbGVhbiB8IG51bGw+IHtcbiAgY29uc3QgdmFsID0gYXdhaXQgbG9hZFN0YXRlPGJvb2xlYW4gfCBudWxsPihrZXksIG51bGwpO1xuICByZXR1cm4gdHlwZW9mIHZhbCA9PT0gJ2Jvb2xlYW4nID8gdmFsIDogbnVsbDtcbn1cblxuZnVuY3Rpb24gd3JpdGVTYXZlZE11dGUoa2V5OiBzdHJpbmcsIG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gIHZvaWQgc2F2ZVN0YXRlKGtleSwgbXV0ZWQpO1xufVxuXG4vKiogQ3JlYXRlcyBhbiBlbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIG1hbmFnZXIgd2l0aCBhdXRvbWF0aWMgZ2VzdHVyZSB1bmxvY2suICovXG5leHBvcnQgZnVuY3Rpb24gY3JlYXRlQXVkaW8ob3B0aW9uczogQXVkaW9PcHRpb25zID0ge30pOiBBdWRpb01hbmFnZXIge1xuICBsZXQgYmdtVm9sdW1lID0gY2xhbXAwMShvcHRpb25zLmJnbVZvbHVtZSA/PyAwLjUpO1xuICBsZXQgc2Z4Vm9sdW1lID0gY2xhbXAwMShvcHRpb25zLnNmeFZvbHVtZSA/PyAwLjgpO1xuICBsZXQgbXV0ZWQgPSBCb29sZWFuKG9wdGlvbnMubXV0ZWQgPz8gZmFsc2UpO1xuICBjb25zdCBtdXRlU3RvcmFnZUtleSA9IG9wdGlvbnMubXV0ZVN0b3JhZ2VLZXk7XG4gIGNvbnN0IGRlZmF1bHRTZnhNaW5HYXBNcyA9IE1hdGgubWF4KDAsIG9wdGlvbnMuZGVmYXVsdFNmeE1pbkdhcE1zID8/IDQwKTtcbiAgY29uc3Qgbm93ID0gb3B0aW9ucy5ub3cgPz8gKCgpID0+IHBlcmZvcm1hbmNlLm5vdygpKTtcblxuICBsZXQgY3R4OiBBdWRpb0NvbnRleHQgfCBudWxsID0gbnVsbDtcbiAgbGV0IG1hc3RlckdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGxldCBtdXRlRXhwbGljaXRseVNldCA9IGZhbHNlO1xuXG4gIGNvbnN0IHJhd0J5dGVzID0gbmV3IE1hcDxzdHJpbmcsIEFycmF5QnVmZmVyPigpO1xuICBjb25zdCBkZWNvZGVkID0gbmV3IE1hcDxzdHJpbmcsIEF1ZGlvQnVmZmVyPigpO1xuICBjb25zdCBwZW5kaW5nTG9hZHMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTx2b2lkPj4oKTtcbiAgY29uc3QgcmVnaXN0ZXJlZEtleXMgPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgY29uc3QgcGVuZGluZ0RlY29kZXMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+PigpO1xuICBjb25zdCBsYXN0U2Z4QXQgPSBuZXcgTWFwPHN0cmluZywgbnVtYmVyPigpO1xuXG4gIGxldCBjdXJyZW50QmdtOiB7XG4gICAga2V5OiBzdHJpbmc7XG4gICAgc291cmNlOiBBdWRpb0J1ZmZlclNvdXJjZU5vZGU7XG4gICAgZ2FpbjogR2Fpbk5vZGU7XG4gIH0gfCBudWxsID0gbnVsbDtcbiAgbGV0IHBlbmRpbmdCZ206IHtrZXk6IHN0cmluZzsgb3B0czogQmdtUGxheU9wdGlvbnN9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBsb2FkaW5nQmdtS2V5OiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdlbmVyYXRpb24gPSAwO1xuXG4gIGlmIChtdXRlU3RvcmFnZUtleSkge1xuICAgIHZvaWQgcmVhZFNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSkudGhlbigoc2F2ZWQpID0+IHtcbiAgICAgIGlmICghZGlzcG9zZWQgJiYgIW11dGVFeHBsaWNpdGx5U2V0ICYmIHNhdmVkICE9PSBudWxsKSB7XG4gICAgICAgIG11dGVkID0gc2F2ZWQ7XG4gICAgICAgIHN5bmNHYWlucygpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gc3luY0dhaW5zKCk6IHZvaWQge1xuICAgIGlmIChtYXN0ZXJHYWluKSBtYXN0ZXJHYWluLmdhaW4udmFsdWUgPSBtdXRlZCA/IDAgOiAxO1xuICAgIGlmIChiZ21HYWluKSBiZ21HYWluLmdhaW4udmFsdWUgPSBiZ21Wb2x1bWU7XG4gICAgaWYgKHNmeEdhaW4pIHNmeEdhaW4uZ2Fpbi52YWx1ZSA9IHNmeFZvbHVtZTtcbiAgfVxuXG4gIGZ1bmN0aW9uIGVuc3VyZUNvbnRleHQoKTogQXVkaW9Db250ZXh0IHwgbnVsbCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBpZiAoY3R4KSByZXR1cm4gY3R4O1xuICAgIGNvbnN0IGN0b3IgPVxuICAgICAgb3B0aW9ucy5jcmVhdGVDb250ZXh0ID8/XG4gICAgICAoKCkgPT4ge1xuICAgICAgICBjb25zdCBBdWRpb0N0eCA9XG4gICAgICAgICAgZ2xvYmFsVGhpcy5BdWRpb0NvbnRleHQgPz9cbiAgICAgICAgICAoZ2xvYmFsVGhpcyBhcyB7d2Via2l0QXVkaW9Db250ZXh0PzogdHlwZW9mIEF1ZGlvQ29udGV4dH0pXG4gICAgICAgICAgICAud2Via2l0QXVkaW9Db250ZXh0O1xuICAgICAgICBpZiAoIUF1ZGlvQ3R4KSB0aHJvdyBuZXcgRXJyb3IoJ0F1ZGlvQ29udGV4dCB1bmF2YWlsYWJsZScpO1xuICAgICAgICByZXR1cm4gbmV3IEF1ZGlvQ3R4KCk7XG4gICAgICB9KTtcbiAgICB0cnkge1xuICAgICAgY3R4ID0gY3RvcigpO1xuICAgICAgbWFzdGVyR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIHNmeEdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgc2Z4R2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgbWFzdGVyR2Fpbi5jb25uZWN0KGN0eC5kZXN0aW5hdGlvbik7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSBjYXRjaCB7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gZmV0Y2hCeXRlcyh1cmw6IHN0cmluZyB8IFVSTCk6IFByb21pc2U8QXJyYXlCdWZmZXIgfCBudWxsPiB7XG4gICAgdHJ5IHtcbiAgICAgIC8vIFBsYWluIHN0cmluZyBmZXRjaCgpIHdvcmtzIGluc2lkZSB0aGUgYmxvYjogcHJldmlldyBpZnJhbWUgYnJpZGdlLlxuICAgICAgY29uc3QgcmVzID0gYXdhaXQgZmV0Y2goU3RyaW5nKHVybCkpO1xuICAgICAgaWYgKCFyZXMub2spIHJldHVybiBudWxsO1xuICAgICAgcmV0dXJuIGF3YWl0IHJlcy5hcnJheUJ1ZmZlcigpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gcmVzb2x2ZUJ1ZmZlcihrZXlPclVybDogc3RyaW5nKTogUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGNvbnN0IGNhY2hlZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoY2FjaGVkKSByZXR1cm4gY2FjaGVkO1xuICAgIGNvbnN0IGluZmxpZ2h0ID0gcGVuZGluZ0RlY29kZXMuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoaW5mbGlnaHQpIHJldHVybiBpbmZsaWdodDtcblxuICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgdHJ5IHtcbiAgICAgICAgY29uc3QgcGVuZGluZ0xvYWQgPSBwZW5kaW5nTG9hZHMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKHBlbmRpbmdMb2FkKSB7XG4gICAgICAgICAgYXdhaXQgcGVuZGluZ0xvYWQ7XG4gICAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBhZnRlckxvYWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgICAgICAgaWYgKGFmdGVyTG9hZCkgcmV0dXJuIGFmdGVyTG9hZDtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuIG51bGw7XG4gICAgICAgIGxldCBieXRlcyA9IHJhd0J5dGVzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmICghYnl0ZXMpIHtcbiAgICAgICAgICBpZiAocmVnaXN0ZXJlZEtleXMuaGFzKGtleU9yVXJsKSkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgZmV0Y2hlZCA9IGF3YWl0IGZldGNoQnl0ZXMoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmICghZmV0Y2hlZCB8fCBkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgYnl0ZXMgPSBmZXRjaGVkO1xuICAgICAgICB9XG4gICAgICAgIC8vIFNsaWNlIHNvIGRlY29kZUF1ZGlvRGF0YSBkZXRhY2hpbmcgdGhlIGJ1ZmZlciBkb2VzIG5vdCBjb3JydXB0IGNhY2hlLlxuICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBhdWRpb0N0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICBkZWNvZGVkLnNldChrZXlPclVybCwgYnVmKTtcbiAgICAgICAgcmV0dXJuIGJ1ZjtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgIH0gZmluYWxseSB7XG4gICAgICAgIHBlbmRpbmdEZWNvZGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICB9XG4gICAgfSkoKTtcbiAgICBwZW5kaW5nRGVjb2Rlcy5zZXQoa2V5T3JVcmwsIHRhc2spO1xuICAgIHJldHVybiB0YXNrO1xuICB9XG5cbiAgZnVuY3Rpb24gc3RvcEJnbShmYWRlTXMgPSAwKTogdm9pZCB7XG4gICAgYmdtR2VuZXJhdGlvbisrO1xuICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgIGlmICghY3VycmVudEJnbSkgcmV0dXJuO1xuICAgIGNvbnN0IGFjdGl2ZSA9IGN1cnJlbnRCZ207XG4gICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgdHJ5IHtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGN0eCAmJiBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uY2FuY2VsU2NoZWR1bGVkVmFsdWVzPy4odCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LihhY3RpdmUuZ2Fpbi5nYWluLnZhbHVlLCB0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCh0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AoKTtcbiAgICAgIH1cbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIFNvdXJjZSBtYXkgYWxyZWFkeSBoYXZlIGVuZGVkLlxuICAgIH1cbiAgfVxuXG4gIGZ1bmN0aW9uIHN0YXJ0QmdtTm93KGtleTogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucywgZ2VuOiBudW1iZXIpOiB2b2lkIHtcbiAgICBsb2FkaW5nQmdtS2V5ID0ga2V5O1xuICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXkpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgaWYgKGdlbiA9PT0gYmdtR2VuZXJhdGlvbiAmJiBsb2FkaW5nQmdtS2V5ID09PSBrZXkpIHtcbiAgICAgICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgICB9XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgZ2VuICE9PSBiZ21HZW5lcmF0aW9uIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhYmdtR2Fpbikge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAoY3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgICBwZW5kaW5nQmdtID0ge2tleSwgb3B0c307XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgY29uc3QgdGFyZ2V0Vm9sID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICBzb3VyY2UubG9vcCA9IG9wdHMubG9vcCA/PyB0cnVlO1xuICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3QoYmdtR2Fpbik7XG4gICAgICBjb25zdCBmYWRlTXMgPSBNYXRoLm1heCgwLCBvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LigwLCB0KTtcbiAgICAgICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKHRhcmdldFZvbCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gdGFyZ2V0Vm9sO1xuICAgICAgfVxuICAgICAgc291cmNlLm9uZW5kZWQgPSAoKSA9PiB7XG4gICAgICAgIGlmIChjdXJyZW50QmdtPy5zb3VyY2UgPT09IHNvdXJjZSkge1xuICAgICAgICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgICAgICB9XG4gICAgICB9O1xuICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICBjdXJyZW50QmdtID0ge2tleSwgc291cmNlLCBnYWlufTtcbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMgPSB7fSk6IHZvaWQge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGlmIChjdXJyZW50QmdtPy5rZXkgPT09IGtleU9yVXJsIHx8IGxvYWRpbmdCZ21LZXkgPT09IGtleU9yVXJsKSByZXR1cm47XG4gICAgc3RvcEJnbShvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICBjb25zdCBnZW4gPSArK2JnbUdlbmVyYXRpb247XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHBlbmRpbmdCZ20gPSB7a2V5OiBrZXlPclVybCwgb3B0c307XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHN0YXJ0QmdtTm93KGtleU9yVXJsLCBvcHRzLCBnZW4pO1xuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gdW5sb2NrKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHgpIHJldHVybjtcbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICB0cnkge1xuICAgICAgICBhd2FpdCBhdWRpb0N0eC5yZXN1bWUoKTtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgfVxuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3J1bm5pbmcnKSB7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgaWYgKHBlbmRpbmdCZ20gJiYgIWRpc3Bvc2VkKSB7XG4gICAgICAgIGNvbnN0IHtrZXksIG9wdHN9ID0gcGVuZGluZ0JnbTtcbiAgICAgICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgICAgIHN0YXJ0QmdtTm93KGtleSwgb3B0cywgYmdtR2VuZXJhdGlvbik7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGlmICh3aW4/LmFkZEV2ZW50TGlzdGVuZXIpIHtcbiAgICBjb25zdCBvbkdlc3R1cmUgPSAoKSA9PiB7XG4gICAgICB2b2lkIHVubG9jaygpO1xuICAgIH07XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gIH1cblxuICByZXR1cm4ge1xuICAgIGdldCBjb250ZXh0KCkge1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9LFxuICAgIGdldCBiZ21HYWluKCkge1xuICAgICAgcmV0dXJuIGJnbUdhaW47XG4gICAgfSxcbiAgICBnZXQgc2Z4R2FpbigpIHtcbiAgICAgIHJldHVybiBzZnhHYWluO1xuICAgIH0sXG4gICAgdW5sb2NrLFxuICAgIGFzeW5jIGxvYWQodHJhY2tzKSB7XG4gICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiB7bG9hZGVkOiBbXSwgZmFpbGVkOiBPYmplY3Qua2V5cyh0cmFja3MpfTtcbiAgICAgIGNvbnN0IGxvYWRlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGNvbnN0IGZhaWxlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgICBPYmplY3QuZW50cmllcyh0cmFja3MpLm1hcCgoW2tleSwgdXJsXSkgPT4ge1xuICAgICAgICAgIHJlZ2lzdGVyZWRLZXlzLmFkZChrZXkpO1xuICAgICAgICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgICAgICAgY29uc3QgYnl0ZXMgPSBhd2FpdCBmZXRjaEJ5dGVzKHVybCk7XG4gICAgICAgICAgICBpZiAoIWJ5dGVzIHx8IGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGlmIChjdHgpIHtcbiAgICAgICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBjdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgICAgICAgICBpZiAoZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIGRlY29kZWQuc2V0KGtleSwgYnVmKTtcbiAgICAgICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfSBjYXRjaCB7XG4gICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHJhd0J5dGVzLnNldChrZXksIGJ5dGVzKTtcbiAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgfSkoKTtcbiAgICAgICAgICBjb25zdCB0cmFja2VkID0gdGFzay5maW5hbGx5KCgpID0+IHtcbiAgICAgICAgICAgIGlmIChwZW5kaW5nTG9hZHMuZ2V0KGtleSkgPT09IHRyYWNrZWQpIHtcbiAgICAgICAgICAgICAgcGVuZGluZ0xvYWRzLmRlbGV0ZShrZXkpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH0pO1xuICAgICAgICAgIHBlbmRpbmdMb2Fkcy5zZXQoa2V5LCB0cmFja2VkKTtcbiAgICAgICAgICByZXR1cm4gdHJhY2tlZDtcbiAgICAgICAgfSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHtsb2FkZWQsIGZhaWxlZH07XG4gICAgfSxcbiAgICBwbGF5QmdtLFxuICAgIHN0b3BCZ20sXG4gICAgcGxheVNmeChrZXlPclVybCwgb3B0cyA9IHt9KSB7XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQpIHJldHVybjtcbiAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcgfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgIGNvbnN0IG1pbkdhcCA9IG9wdHMubWluR2FwTXMgPz8gZGVmYXVsdFNmeE1pbkdhcE1zO1xuICAgICAgY29uc3QgdCA9IG5vdygpO1xuICAgICAgY29uc3QgcHJldiA9IGxhc3RTZnhBdC5nZXQoa2V5T3JVcmwpO1xuICAgICAgaWYgKG1pbkdhcCA+IDAgJiYgcHJldiAhPT0gdW5kZWZpbmVkICYmIHQgLSBwcmV2IDwgbWluR2FwKSByZXR1cm47XG4gICAgICBsYXN0U2Z4QXQuc2V0KGtleU9yVXJsLCB0KTtcblxuICAgICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleU9yVXJsKS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgICBjb25zdCBiYXNlUmF0ZSA9IG9wdHMucmF0ZSA/PyAxO1xuICAgICAgICBjb25zdCBqaXR0ZXIgPSBvcHRzLmppdHRlciA/PyAwO1xuICAgICAgICBpZiAoc291cmNlLnBsYXliYWNrUmF0ZSkge1xuICAgICAgICAgIHNvdXJjZS5wbGF5YmFja1JhdGUudmFsdWUgPVxuICAgICAgICAgICAgaml0dGVyID4gMFxuICAgICAgICAgICAgICA/IE1hdGgubWF4KDAuMjUsIGJhc2VSYXRlICsgKE1hdGgucmFuZG9tKCkgKiAyIC0gMSkgKiBqaXR0ZXIpXG4gICAgICAgICAgICAgIDogYmFzZVJhdGU7XG4gICAgICAgIH1cbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICAgIGdhaW4uY29ubmVjdChzZnhHYWluKTtcbiAgICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICB9KTtcbiAgICB9LFxuICAgIHNldE11dGVkKG5leHQpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gQm9vbGVhbihuZXh0KTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgIH0sXG4gICAgdG9nZ2xlTXV0ZSgpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gIW11dGVkO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgICByZXR1cm4gbXV0ZWQ7XG4gICAgfSxcbiAgICBpc011dGVkOiAoKSA9PiBtdXRlZCxcbiAgICBzZXRCZ21Wb2x1bWUodm9sdW1lKSB7XG4gICAgICBiZ21Wb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIHNldFNmeFZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIHNmeFZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgZGlzcG9zZSgpIHtcbiAgICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICAgIHN0b3BCZ20oKTtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBjb25zdCB0b0Nsb3NlID0gY3R4O1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIG1hc3RlckdhaW4gPSBudWxsO1xuICAgICAgYmdtR2FpbiA9IG51bGw7XG4gICAgICBzZnhHYWluID0gbnVsbDtcbiAgICAgIHZvaWQgdG9DbG9zZT8uY2xvc2U/LigpLmNhdGNoKCgpID0+IHt9KTtcbiAgICB9LFxuICB9O1xufVxuIiwgImltcG9ydCB7IGNyZWF0ZUF1ZGlvLCB0eXBlIEF1ZGlvTWFuYWdlciB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvYXVkaW8nO1xuXG5jb25zdCBUUkFDS1M6IFJlY29yZDxzdHJpbmcsIHN0cmluZz4gPSB7XG4gIGJnbTogJ2Fzc2V0cy9hdWRpby9iZ21faGVsaXgubXAzJyxcbiAgbG9jazogJ2Fzc2V0cy9hdWRpby9zZnhfbG9jay53YXYnLFxuICBwYW06ICdhc3NldHMvYXVkaW8vc2Z4X3BhbS53YXYnLFxuICBjdXQ6ICdhc3NldHMvYXVkaW8vc2Z4X2N1dC53YXYnLFxuICByZXBhaXI6ICdhc3NldHMvYXVkaW8vc2Z4X3JlcGFpci53YXYnLFxuICBvZmZ0YXJnZXQ6ICdhc3NldHMvYXVkaW8vc2Z4X29mZnRhcmdldC53YXYnLFxuICBibG9ja2VyX2hpdDogJ2Fzc2V0cy9hdWRpby9zZnhfYmxvY2tlcl9oaXQud2F2JyxcbiAgYmxvY2tlcl9jbGVhcjogJ2Fzc2V0cy9hdWRpby9zZnhfYmxvY2tlcl9jbGVhci53YXYnLFxuICBhcHBsYXVzZTogJ2Fzc2V0cy9hdWRpby9zZnhfYXBwbGF1c2Uud2F2JyxcbiAgdWk6ICdhc3NldHMvYXVkaW8vc2Z4X3VpLndhdicsXG59O1xuXG5jbGFzcyBTb3VuZENvbnRyb2xsZXIge1xuICBwcml2YXRlIGF1ZGlvOiBBdWRpb01hbmFnZXI7XG4gIHByaXZhdGUgbG9hZGVkID0gZmFsc2U7XG4gIHByaXZhdGUgbG9hZGluZ1Byb21pc2U6IFByb21pc2U8dm9pZD4gfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBiZ21TdGFydGVkID0gZmFsc2U7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgdGhpcy5hdWRpbyA9IGNyZWF0ZUF1ZGlvKHtcbiAgICAgIGJnbVZvbHVtZTogMC4zNCxcbiAgICAgIHNmeFZvbHVtZTogMC43MixcbiAgICAgIG11dGVTdG9yYWdlS2V5OiAnY3Jpc3ByX2dlbmVfc2NhbHBlbF9tdXRlZCcsXG4gICAgICBkZWZhdWx0U2Z4TWluR2FwTXM6IDM1LFxuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIGFzeW5jIHByZWxvYWQoKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKHRoaXMubG9hZGVkKSByZXR1cm47XG4gICAgaWYgKCF0aGlzLmxvYWRpbmdQcm9taXNlKSB7XG4gICAgICB0aGlzLmxvYWRpbmdQcm9taXNlID0gdGhpcy5hdWRpb1xuICAgICAgICAubG9hZChUUkFDS1MpXG4gICAgICAgIC50aGVuKCgpID0+IHtcbiAgICAgICAgICB0aGlzLmxvYWRlZCA9IHRydWU7XG4gICAgICAgIH0pXG4gICAgICAgIC5jYXRjaCgoKSA9PiB7XG4gICAgICAgICAgdGhpcy5sb2FkZWQgPSB0cnVlO1xuICAgICAgICB9KTtcbiAgICB9XG4gICAgYXdhaXQgdGhpcy5sb2FkaW5nUHJvbWlzZTtcbiAgfVxuXG4gIHB1YmxpYyB1bmxvY2tBbmRTdGFydEJnbSgpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnVubG9jaygpO1xuICAgIHZvaWQgdGhpcy5wcmVsb2FkKCkudGhlbigoKSA9PiB7XG4gICAgICBpZiAoIXRoaXMuYmdtU3RhcnRlZCkge1xuICAgICAgICB0aGlzLmJnbVN0YXJ0ZWQgPSB0cnVlO1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXlCZ20oJ2JnbScsIHsgbG9vcDogdHJ1ZSwgdm9sdW1lOiAwLjM0LCBmYWRlTXM6IDYwMCB9KTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5TG9jayhjb21ibzogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgcmF0ZSA9IE1hdGgubWluKDEuNTUsIDAuOTQgKyBjb21ibyAqIDAuMDU1KTtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ2xvY2snLCB7IHZvbHVtZTogMC43MiwgcmF0ZSwgbWluR2FwTXM6IDI1IH0pO1xuICB9XG5cbiAgcHVibGljIHBsYXlQYW1QaW5nKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8ucGxheVNmeCgncGFtJywgeyB2b2x1bWU6IDAuNzgsIG1pbkdhcE1zOiAzMDAgfSk7XG4gIH1cblxuICBwdWJsaWMgcGxheUN1dCgpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ2N1dCcsIHsgdm9sdW1lOiAwLjg1LCBtaW5HYXBNczogODAgfSk7XG4gIH1cblxuICBwdWJsaWMgcGxheVJlcGFpcigpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ3JlcGFpcicsIHsgdm9sdW1lOiAwLjgsIG1pbkdhcE1zOiAxMjAgfSk7XG4gIH1cblxuICBwdWJsaWMgcGxheU9mZlRhcmdldCgpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ29mZnRhcmdldCcsIHsgdm9sdW1lOiAwLjgsIG1pbkdhcE1zOiAxMjAgfSk7XG4gIH1cblxuICBwdWJsaWMgcGxheUJsb2NrZXJMYXRjaCgpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ2Jsb2NrZXJfaGl0JywgeyB2b2x1bWU6IDAuNzIsIG1pbkdhcE1zOiAxODAgfSk7XG4gIH1cblxuICBwdWJsaWMgcGxheUJsb2NrZXJDbGVhcigpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ2Jsb2NrZXJfY2xlYXInLCB7IHZvbHVtZTogMC43OCwgbWluR2FwTXM6IDgwIH0pO1xuICB9XG5cbiAgcHVibGljIHBsYXlBcHBsYXVzZSgpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ2FwcGxhdXNlJywgeyB2b2x1bWU6IDAuODIsIG1pbkdhcE1zOiA0MDAgfSk7XG4gIH1cblxuICBwdWJsaWMgcGxheVVpKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8ucGxheVNmeCgndWknLCB7IHZvbHVtZTogMC41NSwgbWluR2FwTXM6IDQwIH0pO1xuICB9XG5cbiAgcHVibGljIHRvZ2dsZU11dGUoKTogYm9vbGVhbiB7XG4gICAgdGhpcy5hdWRpby51bmxvY2soKTtcbiAgICByZXR1cm4gdGhpcy5hdWRpby50b2dnbGVNdXRlKCk7XG4gIH1cblxuICBwdWJsaWMgaXNNdXRlZCgpOiBib29sZWFuIHtcbiAgICByZXR1cm4gdGhpcy5hdWRpby5pc011dGVkKCk7XG4gIH1cbn1cblxuZXhwb3J0IGNvbnN0IHNvdW5kID0gbmV3IFNvdW5kQ29udHJvbGxlcigpO1xuIiwgImltcG9ydCB7IGNvbXB1dGVQdXJpdHlSYW5rIH0gZnJvbSAnLi9kYXRhL2dlbmVzJztcbmltcG9ydCB7IHNvdW5kIH0gZnJvbSAnLi9hdWRpbyc7XG5pbXBvcnQgdHlwZSB7IEdlYXJJZCwgSHVkU25hcHNob3QsIFJuYUJhc2UsIFJ1blN0YXRzLCBTYXZlRGF0YSB9IGZyb20gJy4vdHlwZXMnO1xuXG5leHBvcnQgaW50ZXJmYWNlIFVpSGFuZGxlcnMge1xuICBvblNlbGVjdEdlYXI6IChnZWFyOiBHZWFySWQpID0+IHZvaWQ7XG4gIG9uU3RhcnRSdW46ICgpID0+IHZvaWQ7XG4gIG9uSW5wdXRCYXNlOiAoYmFzZTogUm5hQmFzZSkgPT4gdm9pZDtcbiAgb25DdXRPclNwbGljZTogKCkgPT4gdm9pZDtcbiAgb25QdWxzZUNsZWFyOiAoKSA9PiB2b2lkO1xuICBvblRvZ2dsZVBhdXNlOiAoKSA9PiB2b2lkO1xuICBvblJldHVyblRvR2VhckxhYjogKCkgPT4gdm9pZDtcbn1cblxuZXhwb3J0IGNsYXNzIEdhbWVVaSB7XG4gIHByaXZhdGUgdGl0bGVPdmVybGF5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RpdGxlLW92ZXJsYXknKSE7XG4gIHByaXZhdGUgaHVkT3ZlcmxheSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtb3ZlcmxheScpITtcbiAgcHJpdmF0ZSBwYXVzZU92ZXJsYXkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncGF1c2Utb3ZlcmxheScpITtcbiAgcHJpdmF0ZSBnYW1lb3Zlck92ZXJsYXkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZ2FtZW92ZXItb3ZlcmxheScpITtcblxuICBwcml2YXRlIGJ0blN0YXJ0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1zdGFydCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGJ0blJlc3VtZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tcmVzdW1lJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuUmVzdGFydFBhdXNlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1yZXN0YXJ0LXBhdXNlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuR2VhclBhdXNlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1nZWFyLXBhdXNlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuUGxheUFnYWluID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1wbGF5LWFnYWluJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuQ2hhbmdlR2VhciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tY2hhbmdlLWdlYXInKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5QYXVzZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tcGF1c2UnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5NdXRlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1tdXRlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuQ3V0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1jdXQnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5QdWxzZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tcHVsc2UnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcblxuICBwcml2YXRlIGN1dE1haW4gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY3V0LW1haW4nKSE7XG4gIHByaXZhdGUgY3V0U3ViID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2N1dC1zdWInKSE7XG4gIHByaXZhdGUgcHVsc2VTdWIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncHVsc2Utc3ViJykhO1xuICBwcml2YXRlIHRpdGxlQ29udHJvbHNTdHJpcCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0aXRsZS1jb250cm9scy1zdHJpcCcpITtcbiAgcHJpdmF0ZSB0aXRsZUJlc3RCYWRnZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0aXRsZS1iZXN0LWJhZGdlJykhO1xuXG4gIHByaXZhdGUgaHVkU3RhZ2VMYWJlbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtc3RhZ2UtbGFiZWwnKSE7XG4gIHByaXZhdGUgaHVkR2VuZU5hbWUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWdlbmUtbmFtZScpITtcbiAgcHJpdmF0ZSBodWRQdXJpdHlWYWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXB1cml0eS12YWwnKSE7XG4gIHByaXZhdGUgaHVkUHVyaXR5RmlsbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtcHVyaXR5LWZpbGwnKSE7XG4gIHByaXZhdGUgaHVkU2hpZWxkUGxhdGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXNoaWVsZC1wbGF0ZScpITtcbiAgcHJpdmF0ZSBodWRTaGllbGRWYWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXNoaWVsZC12YWwnKSE7XG4gIHByaXZhdGUgaHVkU2NvcmVWYWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXNjb3JlLXZhbCcpITtcbiAgcHJpdmF0ZSBodWRDb21ib1ZhbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtY29tYm8tdmFsJykhO1xuICBwcml2YXRlIGh1ZEdybmFDb3VudCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtZ3JuYS1jb3VudCcpITtcbiAgcHJpdmF0ZSBodWRHcm5hQ2VsbHMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWdybmEtY2VsbHMnKSE7XG4gIHByaXZhdGUgaHVkU3RhdHVzQmFubmVyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1zdGF0dXMtYmFubmVyJykhO1xuXG4gIHByaXZhdGUgZ2VhckNhcmRzID0gQXJyYXkuZnJvbShkb2N1bWVudC5xdWVyeVNlbGVjdG9yQWxsPEhUTUxCdXR0b25FbGVtZW50PignLmdlYXItY2FyZCcpKTtcbiAgcHJpdmF0ZSBiYXNlQnV0dG9ucyA9IEFycmF5LmZyb20oZG9jdW1lbnQucXVlcnlTZWxlY3RvckFsbDxIVE1MQnV0dG9uRWxlbWVudD4oJy5iYXNlLWJ0bicpKTtcblxuICBwcml2YXRlIGlzVG91Y2hEZXZpY2UgPSBmYWxzZTtcblxuICBjb25zdHJ1Y3Rvcihwcml2YXRlIGhhbmRsZXJzOiBVaUhhbmRsZXJzKSB7XG4gICAgdGhpcy5pc1RvdWNoRGV2aWNlID0gd2luZG93Lm1hdGNoTWVkaWE/LignKHBvaW50ZXI6IGNvYXJzZSknKS5tYXRjaGVzID8/IGZhbHNlO1xuICAgIHRoaXMuYXBwbHlDb250cm9sQ29weSgpO1xuICAgIHRoaXMuYmluZEV2ZW50cygpO1xuICAgIHRoaXMudXBkYXRlTXV0ZUxhYmVsKCk7XG4gIH1cblxuICBwcml2YXRlIGFwcGx5Q29udHJvbENvcHkoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuaXNUb3VjaERldmljZSkge1xuICAgICAgdGhpcy50aXRsZUNvbnRyb2xzU3RyaXAuaW5uZXJIVE1MID1cbiAgICAgICAgJzxzcGFuPjxzdHJvbmc+VEFQIEEgLyBVIC8gQyAvIEc8L3N0cm9uZz4gTWF0Y2ggQmFzZTwvc3Bhbj4nICtcbiAgICAgICAgJzxzcGFuPjxzdHJvbmc+VEFQIENBUzkgQ1VUPC9zdHJvbmc+IEN1dCAmYW1wOyBTcGxpY2U8L3NwYW4+JyArXG4gICAgICAgICc8c3Bhbj48c3Ryb25nPlRBUCBCTE9DS0VSPC9zdHJvbmc+IENsZWFyIFZpcmFsIFNoaWVsZDwvc3Bhbj4nO1xuICAgICAgdGhpcy5wdWxzZVN1Yi50ZXh0Q29udGVudCA9ICdUQVAgQkxPQ0tFUic7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMudGl0bGVDb250cm9sc1N0cmlwLmlubmVySFRNTCA9XG4gICAgICAgICc8c3Bhbj48c3Ryb25nPkEgLyBVKFQpIC8gQyAvIEc8L3N0cm9uZz4gTWF0Y2ggQmFzZTwvc3Bhbj4nICtcbiAgICAgICAgJzxzcGFuPjxzdHJvbmc+U1BBQ0U8L3N0cm9uZz4gQ2FzOSBDdXQgJmFtcDsgU3BsaWNlPC9zcGFuPicgK1xuICAgICAgICAnPHNwYW4+PHN0cm9uZz5FIC8gQ2xpY2s8L3N0cm9uZz4gQ2xlYXIgVmlyYWwgQmxvY2tlcjwvc3Bhbj4nO1xuICAgICAgdGhpcy5wdWxzZVN1Yi50ZXh0Q29udGVudCA9ICdLRVkgRSAvIENMSUNLJztcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGJpbmRFdmVudHMoKTogdm9pZCB7XG4gICAgdGhpcy5nZWFyQ2FyZHMuZm9yRWFjaCgoY2FyZCkgPT4ge1xuICAgICAgY2FyZC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgY29uc3QgZ2VhciA9IChjYXJkLmRhdGFzZXQuZ2VhciA9PT0gJ3NoaWVsZCcgPyAnc2hpZWxkJyA6ICdib29zdGVyJykgYXMgR2VhcklkO1xuICAgICAgICB0aGlzLnNldFNlbGVjdGVkR2VhcihnZWFyKTtcbiAgICAgICAgc291bmQucGxheVVpKCk7XG4gICAgICAgIHRoaXMuaGFuZGxlcnMub25TZWxlY3RHZWFyKGdlYXIpO1xuICAgICAgfSk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0blN0YXJ0LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5oYW5kbGVycy5vblN0YXJ0UnVuKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0blBsYXlBZ2Fpbi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuZ2FtZW92ZXJPdmVybGF5LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgdGhpcy5oYW5kbGVycy5vblN0YXJ0UnVuKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0bkNoYW5nZUdlYXIuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmdhbWVvdmVyT3ZlcmxheS5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMudGl0bGVPdmVybGF5LmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgICAgdGhpcy5odWRPdmVybGF5LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgc291bmQucGxheVVpKCk7XG4gICAgICB0aGlzLmhhbmRsZXJzLm9uUmV0dXJuVG9HZWFyTGFiKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0blBhdXNlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgc291bmQucGxheVVpKCk7XG4gICAgICB0aGlzLmhhbmRsZXJzLm9uVG9nZ2xlUGF1c2UoKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuUmVzdW1lLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgc291bmQucGxheVVpKCk7XG4gICAgICB0aGlzLmhhbmRsZXJzLm9uVG9nZ2xlUGF1c2UoKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuUmVzdGFydFBhdXNlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5wYXVzZU92ZXJsYXkuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICB0aGlzLmhhbmRsZXJzLm9uU3RhcnRSdW4oKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuR2VhclBhdXNlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5wYXVzZU92ZXJsYXkuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICB0aGlzLnRpdGxlT3ZlcmxheS5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMuaHVkT3ZlcmxheS5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIHNvdW5kLnBsYXlVaSgpO1xuICAgICAgdGhpcy5oYW5kbGVycy5vblJldHVyblRvR2VhckxhYigpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5NdXRlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgc291bmQudG9nZ2xlTXV0ZSgpO1xuICAgICAgdGhpcy51cGRhdGVNdXRlTGFiZWwoKTtcbiAgICB9KTtcblxuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgKGUpID0+IHtcbiAgICAgIGlmIChlLmtleS50b0xvd2VyQ2FzZSgpID09PSAnbScgJiYgIWUucmVwZWF0KSB7XG4gICAgICAgIHNvdW5kLnRvZ2dsZU11dGUoKTtcbiAgICAgICAgdGhpcy51cGRhdGVNdXRlTGFiZWwoKTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIHRoaXMuYmFzZUJ1dHRvbnMuZm9yRWFjaCgoYnRuKSA9PiB7XG4gICAgICBjb25zdCBiYXNlID0gYnRuLmRhdGFzZXQucm5hIGFzIFJuYUJhc2U7XG4gICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCAoZSkgPT4ge1xuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIGJ0bi5jbGFzc0xpc3QuYWRkKCdwcmVzc2VkJyk7XG4gICAgICAgIHNldFRpbWVvdXQoKCkgPT4gYnRuLmNsYXNzTGlzdC5yZW1vdmUoJ3ByZXNzZWQnKSwgMTAwKTtcbiAgICAgICAgdGhpcy5oYW5kbGVycy5vbklucHV0QmFzZShiYXNlKTtcbiAgICAgIH0pO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5DdXQuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCAoZSkgPT4ge1xuICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgdGhpcy5oYW5kbGVycy5vbkN1dE9yU3BsaWNlKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0blB1bHNlLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgKGUpID0+IHtcbiAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgIHRoaXMuaGFuZGxlcnMub25QdWxzZUNsZWFyKCk7XG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgc2V0UmVhZHkoKTogdm9pZCB7XG4gICAgdGhpcy5idG5TdGFydC5kaXNhYmxlZCA9IGZhbHNlO1xuICB9XG5cbiAgcHVibGljIHNldFNlbGVjdGVkR2VhcihnZWFyOiBHZWFySWQpOiB2b2lkIHtcbiAgICB0aGlzLmdlYXJDYXJkcy5mb3JFYWNoKChjKSA9PiB7XG4gICAgICBjLmNsYXNzTGlzdC50b2dnbGUoJ3NlbGVjdGVkJywgYy5kYXRhc2V0LmdlYXIgPT09IGdlYXIpO1xuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIHVwZGF0ZVJlY29yZHMoc2F2ZTogU2F2ZURhdGEpOiB2b2lkIHtcbiAgICBpZiAoc2F2ZS5iZXN0U2NvcmUgPiAwKSB7XG4gICAgICB0aGlzLnRpdGxlQmVzdEJhZGdlLnRleHRDb250ZW50ID0gYEJFU1Q6ICR7c2F2ZS5iZXN0U2NvcmUudG9Mb2NhbGVTdHJpbmcoKX0gXHUyMDIyIFJBTksgJHtzYXZlLmJlc3RSYW5rID8/ICdDJ31gO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnRpdGxlQmVzdEJhZGdlLnRleHRDb250ZW50ID0gJ0JFU1Q6IC0tIFx1MjAyMiBSQU5LIC0tJztcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZU11dGVMYWJlbCgpOiB2b2lkIHtcbiAgICB0aGlzLmJ0bk11dGUudGV4dENvbnRlbnQgPSBzb3VuZC5pc011dGVkKCkgPyAnT0ZGJyA6ICdTRlgnO1xuICB9XG5cbiAgcHVibGljIHNldFBhdXNlZChwYXVzZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLnBhdXNlT3ZlcmxheS5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCAhcGF1c2VkKTtcbiAgfVxuXG4gIHB1YmxpYyB1cGRhdGVIdWQoc25hcDogSHVkU25hcHNob3QpOiB2b2lkIHtcbiAgICBjb25zdCBpbkdhbWUgPVxuICAgICAgc25hcC5waGFzZSA9PT0gJ3BsYXlpbmcnIHx8XG4gICAgICBzbmFwLnBoYXNlID09PSAnc3BsaWNpbmcnIHx8XG4gICAgICBzbmFwLnBoYXNlID09PSAnc3RhZ2VfY2xlYXInIHx8XG4gICAgICBzbmFwLnBoYXNlID09PSAncGF1c2VkJztcblxuICAgIHRoaXMudGl0bGVPdmVybGF5LmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsIHNuYXAucGhhc2UgIT09ICd0aXRsZScpO1xuICAgIHRoaXMuaHVkT3ZlcmxheS5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCAhaW5HYW1lKTtcblxuICAgIGlmICghaW5HYW1lKSByZXR1cm47XG5cbiAgICB0aGlzLmh1ZFN0YWdlTGFiZWwudGV4dENvbnRlbnQgPSBgR0VORSAke3NuYXAuc3RhZ2VJbmRleCArIDF9IC8gJHtzbmFwLnRvdGFsU3RhZ2VzfWA7XG4gICAgdGhpcy5odWRHZW5lTmFtZS50ZXh0Q29udGVudCA9IHNuYXAuZ2VuZU5hbWU7XG4gICAgdGhpcy5odWRQdXJpdHlWYWwudGV4dENvbnRlbnQgPSBgJHtzbmFwLnB1cml0eX0lYDtcbiAgICB0aGlzLmh1ZFB1cml0eUZpbGwuc3R5bGUud2lkdGggPSBgJHtzbmFwLnB1cml0eX0lYDtcbiAgICB0aGlzLmh1ZFB1cml0eUZpbGwuY2xhc3NMaXN0LnRvZ2dsZSgnbG93Jywgc25hcC5wdXJpdHkgPCA0MCk7XG5cbiAgICB0aGlzLmh1ZFNoaWVsZFBsYXRlLmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsIHNuYXAuZ2VhciAhPT0gJ3NoaWVsZCcpO1xuICAgIHRoaXMuaHVkU2hpZWxkVmFsLnRleHRDb250ZW50ID0gYCR7c25hcC5zaGllbGRzfWA7XG5cbiAgICB0aGlzLmh1ZFNjb3JlVmFsLnRleHRDb250ZW50ID0gc25hcC5zY29yZS50b0xvY2FsZVN0cmluZygpO1xuICAgIHRoaXMuaHVkQ29tYm9WYWwudGV4dENvbnRlbnQgPSBgeCR7TWF0aC5tYXgoMSwgc25hcC5jb21ibyl9YDtcbiAgICB0aGlzLmh1ZEdybmFDb3VudC50ZXh0Q29udGVudCA9IGAke3NuYXAubWF0Y2hlZENvdW50fSAvICR7c25hcC5yZXF1aXJlZENvdW50fSBMT0NLRURgO1xuXG4gICAgLy8gQnVpbGQgLyB1cGRhdGUgMjAtbnQgZ3VpZGUtUk5BIGNlbGxzICsgUEFNIG1hcmtlclxuICAgIGNvbnN0IHRvdGFsQ2VsbHMgPSBzbmFwLmdybmFDZWxscy5sZW5ndGggKyAxO1xuICAgIGlmICh0aGlzLmh1ZEdybmFDZWxscy5jaGlsZEVsZW1lbnRDb3VudCAhPT0gdG90YWxDZWxscykge1xuICAgICAgdGhpcy5odWRHcm5hQ2VsbHMuaW5uZXJIVE1MID0gJyc7XG4gICAgICBmb3IgKGxldCBpID0gMDsgaSA8IHRvdGFsQ2VsbHM7IGkrKykge1xuICAgICAgICBjb25zdCBkaXYgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICAgICAgZGl2LmNsYXNzTmFtZSA9ICdncm5hLWNlbGwnO1xuICAgICAgICB0aGlzLmh1ZEdybmFDZWxscy5hcHBlbmRDaGlsZChkaXYpO1xuICAgICAgfVxuICAgIH1cbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IHNuYXAuZ3JuYUNlbGxzLmxlbmd0aDsgaSsrKSB7XG4gICAgICBjb25zdCBjZWxsID0gc25hcC5ncm5hQ2VsbHNbaV07XG4gICAgICBjb25zdCBlbCA9IHRoaXMuaHVkR3JuYUNlbGxzLmNoaWxkcmVuW2ldIGFzIEhUTUxFbGVtZW50O1xuICAgICAgZWwudGV4dENvbnRlbnQgPSBjZWxsLmJhc2U7XG4gICAgICBlbC5jbGFzc05hbWUgPSAnZ3JuYS1jZWxsJztcbiAgICAgIGlmIChjZWxsLmtpbmQgPT09ICdtdXRhdGVkJykge1xuICAgICAgICBpZiAoY2VsbC5tYXRjaGVkKSB7XG4gICAgICAgICAgZWwuY2xhc3NMaXN0LmFkZCgndGFyZ2V0LWxvY2tlZCcpO1xuICAgICAgICB9IGVsc2UgaWYgKGNlbGwuYWN0aXZlKSB7XG4gICAgICAgICAgZWwuY2xhc3NMaXN0LmFkZCgndGFyZ2V0LWFjdGl2ZScpO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIGVsLmNsYXNzTGlzdC5hZGQoJ3RhcmdldC1wZW5kaW5nJyk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG4gICAgY29uc3QgcGFtRWwgPSB0aGlzLmh1ZEdybmFDZWxscy5jaGlsZHJlbltzbmFwLmdybmFDZWxscy5sZW5ndGhdIGFzIEhUTUxFbGVtZW50O1xuICAgIHBhbUVsLnRleHRDb250ZW50ID0gc25hcC5wYW1UYWc7XG4gICAgcGFtRWwuY2xhc3NOYW1lID0gJ2dybmEtY2VsbCBwYW0tY2VsbCc7XG4gICAgcGFtRWwuc3R5bGUuZmxleCA9ICcyLjQgMSAwJztcblxuICAgIC8vIFN0YXR1cyBiYW5uZXJcbiAgICB0aGlzLmh1ZFN0YXR1c0Jhbm5lci50ZXh0Q29udGVudCA9IHNuYXAuc3RhdHVzVGV4dDtcbiAgICB0aGlzLmh1ZFN0YXR1c0Jhbm5lci5jbGFzc05hbWUgPSAnc3RhdHVzLWJhbm5lcic7XG4gICAgaWYgKHNuYXAuc3RhdHVzVG9uZSAhPT0gJ25vcm1hbCcpIHtcbiAgICAgIHRoaXMuaHVkU3RhdHVzQmFubmVyLmNsYXNzTGlzdC5hZGQoc25hcC5zdGF0dXNUb25lKTtcbiAgICB9XG5cbiAgICAvLyBIaWdobGlnaHQgbmV4dCBjb21wbGVtZW50YXJ5IGJhc2UgYnV0dG9uIHN1YnRseSB0byBrZWVwIG1hdGNoaW5nIHNuYXBweSAmIHJlYWRhYmxlXG4gICAgdGhpcy5iYXNlQnV0dG9ucy5mb3JFYWNoKChidG4pID0+IHtcbiAgICAgIGNvbnN0IHJuYSA9IGJ0bi5kYXRhc2V0LnJuYSBhcyBSbmFCYXNlO1xuICAgICAgYnRuLmNsYXNzTGlzdC50b2dnbGUoJ2hpbnQtZ2xvdycsIHNuYXAucGhhc2UgPT09ICdwbGF5aW5nJyAmJiBzbmFwLm5leHRFeHBlY3RlZFJuYSA9PT0gcm5hKTtcbiAgICB9KTtcblxuICAgIC8vIER5bmFtaWMgQ2FzOSBDdXQgLyBTcGxpY2UgYnV0dG9uXG4gICAgdGhpcy5idG5DdXQuY2xhc3NMaXN0LnJlbW92ZSgncmVhZHknLCAnc3BsaWNlJyk7XG4gICAgaWYgKHNuYXAucGhhc2UgPT09ICdzcGxpY2luZycpIHtcbiAgICAgIHRoaXMuYnRuQ3V0LmNsYXNzTGlzdC5hZGQoJ3NwbGljZScpO1xuICAgICAgdGhpcy5jdXRNYWluLnRleHRDb250ZW50ID0gJ1NQTElDRSBSRVBBSVIhJztcbiAgICAgIHRoaXMuY3V0U3ViLnRleHRDb250ZW50ID0gdGhpcy5pc1RvdWNoRGV2aWNlID8gJ1RBUCBUTyBJTlNFUlQnIDogJ1BSRVNTIFNQQUNFJztcbiAgICB9IGVsc2UgaWYgKHNuYXAuYWxsTWF0Y2hlZCAmJiBzbmFwLnBhbUFsaWduZWQpIHtcbiAgICAgIHRoaXMuYnRuQ3V0LmNsYXNzTGlzdC5hZGQoJ3JlYWR5Jyk7XG4gICAgICB0aGlzLmN1dE1haW4udGV4dENvbnRlbnQgPSAnUEFNIExPQ0sgXHUyMDE0IENVVCEnO1xuICAgICAgdGhpcy5jdXRTdWIudGV4dENvbnRlbnQgPSB0aGlzLmlzVG91Y2hEZXZpY2UgPyAnVEFQIE5PVyEnIDogJ1BSRVNTIFNQQUNFIE5PVyEnO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmN1dE1haW4udGV4dENvbnRlbnQgPSAnQ0FTOSBDVVQnO1xuICAgICAgdGhpcy5jdXRTdWIudGV4dENvbnRlbnQgPSB0aGlzLmlzVG91Y2hEZXZpY2UgPyAnQVQgUEFNIFRBRycgOiAnU1BBQ0UgQVQgUEFNIFRBRyc7XG4gICAgfVxuXG4gICAgLy8gVmlyYWwgYmxvY2tlciBwdWxzZSBjbGVhciBidXR0b24gZ2xvd1xuICAgIHRoaXMuYnRuUHVsc2UuY2xhc3NMaXN0LnRvZ2dsZSgnYmxvY2tlci1hY3RpdmUnLCBzbmFwLmhhc0FjdGl2ZUJsb2NrZXIpO1xuICB9XG5cbiAgcHVibGljIHNob3dHYW1lT3ZlcihzdGF0czogUnVuU3RhdHMpOiB2b2lkIHtcbiAgICB0aGlzLmh1ZE92ZXJsYXkuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5wYXVzZU92ZXJsYXkuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5nYW1lb3Zlck92ZXJsYXkuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG5cbiAgICBjb25zdCB7IHJhbmssIHRpdGxlLCBzdW1tYXJ5IH0gPSBjb21wdXRlUHVyaXR5UmFuayhzdGF0cy5wdXJpdHksIHN0YXRzLm9mZlRhcmdldEN1dHMsIHN0YXRzLnZpY3RvcnkpO1xuXG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3JlcG9ydC1raWNrZXInKSEudGV4dENvbnRlbnQgPSBzdGF0cy52aWN0b3J5ID8gJ0dFTkVUSUMgUFVSSVRZIFJFUE9SVCcgOiAnU0VRVUVOQ0UgQUJPUlRFRCc7XG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3JlcG9ydC10aXRsZScpIS50ZXh0Q29udGVudCA9IHN0YXRzLnZpY3RvcnkgPyAnR0VOT01FIFJFU1RPUkVEJyA6ICdNVVRBVElPTiBDQVNDQURFJztcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncmVwb3J0LXJhbmstdGl0bGUnKSEudGV4dENvbnRlbnQgPSB0aXRsZTtcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncmVwb3J0LXN1bW1hcnknKSEudGV4dENvbnRlbnQgPSBzdW1tYXJ5O1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdyZXBvcnQtcmFuay1sZXR0ZXInKSEudGV4dENvbnRlbnQgPSByYW5rO1xuXG4gICAgY29uc3QgY2lyY2xlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3JlcG9ydC1yYW5rLWNpcmNsZScpITtcbiAgICBjb25zdCByYW5rQ29sb3IgPSByYW5rID09PSAnUycgPyAnIzAwZmZhNicgOiByYW5rID09PSAnQScgPyAnIzAwZjBmZicgOiByYW5rID09PSAnQicgPyAnI2ZmYjAyMCcgOiAnI2ZmM2I1Yyc7XG4gICAgY2lyY2xlLnN0eWxlLmJvcmRlckNvbG9yID0gcmFua0NvbG9yO1xuICAgIGNpcmNsZS5zdHlsZS5ib3hTaGFkb3cgPSBgMCAwIDI2cHggJHtyYW5rQ29sb3J9ODhgO1xuXG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N0YXQtc2NvcmUnKSEudGV4dENvbnRlbnQgPSBzdGF0cy5zY29yZS50b0xvY2FsZVN0cmluZygpO1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdGF0LXB1cml0eScpIS50ZXh0Q29udGVudCA9IGAke3N0YXRzLnB1cml0eX0lYDtcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3RhdC1vZmZ0YXJnZXQnKSEudGV4dENvbnRlbnQgPSBgJHtzdGF0cy5vZmZUYXJnZXRDdXRzfWA7XG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N0YXQtYmxvY2tlcnMnKSEudGV4dENvbnRlbnQgPSBgJHtzdGF0cy5ibG9ja2Vyc0NsZWFyZWR9YDtcbiAgfVxufVxuIiwgImltcG9ydCB7IGxvYWRTdGF0ZSwgc2F2ZVN0YXRlIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5pbXBvcnQgdHlwZSB7IEdlYXJJZCwgUHVyaXR5UmFuaywgU2F2ZURhdGEgfSBmcm9tICcuL3R5cGVzJztcblxuY29uc3QgU0FWRV9LRVkgPSAnY3Jpc3ByX2dlbmVfc2NhbHBlbF9yZWNvcmRzX3YxJztcblxuY29uc3QgUkFOS19PUkRFUjogUmVjb3JkPFB1cml0eVJhbmssIG51bWJlcj4gPSB7XG4gIEM6IDEsXG4gIEI6IDIsXG4gIEE6IDMsXG4gIFM6IDQsXG59O1xuXG5leHBvcnQgY29uc3QgREVGQVVMVF9TQVZFOiBTYXZlRGF0YSA9IHtcbiAgc2NoZW1hVmVyc2lvbjogMSxcbiAgYmVzdFNjb3JlOiAwLFxuICBiZXN0UHVyaXR5OiAwLFxuICBiZXN0UmFuazogbnVsbCxcbiAgdG90YWxHZW5lc1JlcGFpcmVkOiAwLFxuICBwcmVmZXJyZWRHZWFyOiAnYm9vc3RlcicsXG59O1xuXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gbG9hZFJlY29yZHMoKTogUHJvbWlzZTxTYXZlRGF0YT4ge1xuICBjb25zdCByYXcgPSBhd2FpdCBsb2FkU3RhdGU8UGFydGlhbDxTYXZlRGF0YT4+KFNBVkVfS0VZLCBERUZBVUxUX1NBVkUpO1xuICBpZiAoIXJhdyB8fCB0eXBlb2YgcmF3ICE9PSAnb2JqZWN0Jykge1xuICAgIHJldHVybiB7IC4uLkRFRkFVTFRfU0FWRSB9O1xuICB9XG4gIGNvbnN0IGdlYXI6IEdlYXJJZCA9IHJhdy5wcmVmZXJyZWRHZWFyID09PSAnc2hpZWxkJyA/ICdzaGllbGQnIDogJ2Jvb3N0ZXInO1xuICBjb25zdCB2YWxpZFJhbms6IFB1cml0eVJhbmsgfCBudWxsID1cbiAgICByYXcuYmVzdFJhbmsgPT09ICdTJyB8fCByYXcuYmVzdFJhbmsgPT09ICdBJyB8fCByYXcuYmVzdFJhbmsgPT09ICdCJyB8fCByYXcuYmVzdFJhbmsgPT09ICdDJ1xuICAgICAgPyByYXcuYmVzdFJhbmtcbiAgICAgIDogbnVsbDtcblxuICByZXR1cm4ge1xuICAgIHNjaGVtYVZlcnNpb246IDEsXG4gICAgYmVzdFNjb3JlOiBOdW1iZXIuaXNGaW5pdGUocmF3LmJlc3RTY29yZSkgPyBNYXRoLm1heCgwLCBOdW1iZXIocmF3LmJlc3RTY29yZSkpIDogMCxcbiAgICBiZXN0UHVyaXR5OiBOdW1iZXIuaXNGaW5pdGUocmF3LmJlc3RQdXJpdHkpID8gTWF0aC5tYXgoMCwgTWF0aC5taW4oMTAwLCBOdW1iZXIocmF3LmJlc3RQdXJpdHkpKSkgOiAwLFxuICAgIGJlc3RSYW5rOiB2YWxpZFJhbmssXG4gICAgdG90YWxHZW5lc1JlcGFpcmVkOiBOdW1iZXIuaXNGaW5pdGUocmF3LnRvdGFsR2VuZXNSZXBhaXJlZCkgPyBNYXRoLm1heCgwLCBOdW1iZXIocmF3LnRvdGFsR2VuZXNSZXBhaXJlZCkpIDogMCxcbiAgICBwcmVmZXJyZWRHZWFyOiBnZWFyLFxuICB9O1xufVxuXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gc2F2ZVByZWZlcnJlZEdlYXIoY3VycmVudDogU2F2ZURhdGEsIGdlYXI6IEdlYXJJZCk6IFByb21pc2U8U2F2ZURhdGE+IHtcbiAgY29uc3QgbmV4dDogU2F2ZURhdGEgPSB7IC4uLmN1cnJlbnQsIHByZWZlcnJlZEdlYXI6IGdlYXIgfTtcbiAgYXdhaXQgc2F2ZVN0YXRlKFNBVkVfS0VZLCBuZXh0KTtcbiAgcmV0dXJuIG5leHQ7XG59XG5cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiByZWNvcmRSdW5PdXRjb21lKFxuICBjdXJyZW50OiBTYXZlRGF0YSxcbiAgc2NvcmU6IG51bWJlcixcbiAgcHVyaXR5OiBudW1iZXIsXG4gIHJhbms6IFB1cml0eVJhbmssXG4gIGdlbmVzUmVwYWlyZWQ6IG51bWJlcixcbiAgdmljdG9yeTogYm9vbGVhbixcbik6IFByb21pc2U8U2F2ZURhdGE+IHtcbiAgbGV0IG5leHRSYW5rID0gY3VycmVudC5iZXN0UmFuaztcbiAgaWYgKHZpY3RvcnkpIHtcbiAgICBpZiAoIW5leHRSYW5rIHx8IFJBTktfT1JERVJbcmFua10gPiBSQU5LX09SREVSW25leHRSYW5rXSkge1xuICAgICAgbmV4dFJhbmsgPSByYW5rO1xuICAgIH1cbiAgfVxuICBjb25zdCBuZXh0OiBTYXZlRGF0YSA9IHtcbiAgICAuLi5jdXJyZW50LFxuICAgIGJlc3RTY29yZTogTWF0aC5tYXgoY3VycmVudC5iZXN0U2NvcmUsIE1hdGgucm91bmQoc2NvcmUpKSxcbiAgICBiZXN0UHVyaXR5OiB2aWN0b3J5ID8gTWF0aC5tYXgoY3VycmVudC5iZXN0UHVyaXR5LCBNYXRoLnJvdW5kKHB1cml0eSkpIDogY3VycmVudC5iZXN0UHVyaXR5LFxuICAgIGJlc3RSYW5rOiBuZXh0UmFuayxcbiAgICB0b3RhbEdlbmVzUmVwYWlyZWQ6IGN1cnJlbnQudG90YWxHZW5lc1JlcGFpcmVkICsgZ2VuZXNSZXBhaXJlZCxcbiAgfTtcbiAgYXdhaXQgc2F2ZVN0YXRlKFNBVkVfS0VZLCBuZXh0KTtcbiAgcmV0dXJuIG5leHQ7XG59XG4iXSwKICAibWFwcGluZ3MiOiAiOzs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7OztBQUFBO0FBQUE7QUFBQSxhQUFPLFVBQVUsV0FBVztBQUFBO0FBQUE7OztBQ0E1QixNQUFBQSxpQkFBbUI7OztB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
