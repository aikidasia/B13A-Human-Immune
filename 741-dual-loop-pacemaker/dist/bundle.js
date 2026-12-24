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

  // ../tmp/pf-build-phaser-shim-6kwi87/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-6kwi87/phaser-global-shim.cjs"(exports, module) {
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
  var CardiacAudio = class {
    mgr;
    bgmLoaded = false;
    bgmStarted = false;
    constructor() {
      this.mgr = createAudio({
        bgmVolume: 0.32,
        sfxVolume: 0.72,
        muteStorageKey: "dual_loop_pacemaker_mute",
        defaultSfxMinGapMs: 35
      });
    }
    async preload() {
      try {
        const res = await this.mgr.load({ bgm: "assets/audio/bgm_pulse.mp3" });
        this.bgmLoaded = res.loaded.includes("bgm");
      } catch {
        this.bgmLoaded = false;
      }
    }
    unlockAndStartBgm() {
      this.mgr.unlock();
      if (this.bgmLoaded && !this.bgmStarted) {
        this.bgmStarted = true;
        this.mgr.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 600 });
      }
    }
    toggleMute() {
      this.mgr.unlock();
      this.mgr.toggleMute();
      return this.mgr.isMuted();
    }
    isMuted() {
      return this.mgr.isMuted();
    }
    getBus() {
      if (this.mgr.isMuted()) return null;
      const ctx = this.mgr.context;
      const out = this.mgr.sfxGain;
      if (!ctx || !out) return null;
      if (ctx.state === "suspended") {
        ctx.resume().catch(() => {
        });
      }
      return { ctx, out };
    }
    /** SA Node: crisp electrical bio-pulse + soft atrial "lub" */
    playSA(perfect) {
      const bus = this.getBus();
      if (!bus) return;
      const { ctx, out } = bus;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(perfect ? 660 : 540, now);
      osc.frequency.exponentialRampToValueAtTime(perfect ? 980 : 720, now + 0.065);
      gain.gain.setValueAtTime(1e-3, now);
      gain.gain.linearRampToValueAtTime(perfect ? 0.22 : 0.16, now + 0.01);
      gain.gain.exponentialRampToValueAtTime(1e-3, now + 0.09);
      osc.connect(gain);
      gain.connect(out);
      osc.start(now);
      osc.stop(now + 0.1);
      const thump = ctx.createOscillator();
      const tGain = ctx.createGain();
      thump.type = "sine";
      thump.frequency.setValueAtTime(118, now);
      thump.frequency.exponentialRampToValueAtTime(52, now + 0.11);
      tGain.gain.setValueAtTime(0.28, now);
      tGain.gain.exponentialRampToValueAtTime(1e-3, now + 0.12);
      thump.connect(tGain);
      tGain.connect(out);
      thump.start(now);
      thump.stop(now + 0.13);
    }
    /** AV Node: muscular ventricular "dub" + crisp one-way valve snap */
    playAV(perfect) {
      const bus = this.getBus();
      if (!bus) return;
      const { ctx, out } = bus;
      const now = ctx.currentTime;
      const bass = ctx.createOscillator();
      const bGain = ctx.createGain();
      bass.type = "sine";
      bass.frequency.setValueAtTime(perfect ? 148 : 132, now);
      bass.frequency.exponentialRampToValueAtTime(42, now + 0.16);
      bGain.gain.setValueAtTime(perfect ? 0.42 : 0.32, now);
      bGain.gain.exponentialRampToValueAtTime(1e-3, now + 0.17);
      bass.connect(bGain);
      bGain.connect(out);
      bass.start(now);
      bass.stop(now + 0.18);
      const click = ctx.createOscillator();
      const cGain = ctx.createGain();
      click.type = "square";
      click.frequency.setValueAtTime(perfect ? 1240 : 940, now + 0.015);
      click.frequency.exponentialRampToValueAtTime(320, now + 0.055);
      cGain.gain.setValueAtTime(1e-3, now);
      cGain.gain.linearRampToValueAtTime(perfect ? 0.14 : 0.1, now + 0.018);
      cGain.gain.exponentialRampToValueAtTime(1e-3, now + 0.06);
      click.connect(cGain);
      cGain.connect(out);
      click.start(now);
      click.stop(now + 0.07);
    }
    /** Backflow warning buzz */
    playBackflow() {
      const bus = this.getBus();
      if (!bus) return;
      const { ctx, out } = bus;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(165, now);
      osc.frequency.linearRampToValueAtTime(112, now + 0.22);
      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(580, now);
      gain.gain.setValueAtTime(1e-3, now);
      gain.gain.linearRampToValueAtTime(0.24, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(1e-3, now + 0.24);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(out);
      osc.start(now);
      osc.stop(now + 0.25);
    }
    /** Ectopic fibrillation static alert */
    playFibAlert() {
      const bus = this.getBus();
      if (!bus) return;
      const { ctx, out } = bus;
      const now = ctx.currentTime;
      for (let i = 0; i < 2; i++) {
        const t = now + i * 0.06;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "square";
        osc.frequency.setValueAtTime(880 + i * 320, t);
        osc.frequency.exponentialRampToValueAtTime(1480, t + 0.045);
        gain.gain.setValueAtTime(0.11, t);
        gain.gain.exponentialRampToValueAtTime(1e-3, t + 0.05);
        osc.connect(gain);
        gain.connect(out);
        osc.start(t);
        osc.stop(t + 0.055);
      }
    }
    /** Fibrillation pulse stabilized chime */
    playFibClear() {
      const bus = this.getBus();
      if (!bus) return;
      const { ctx, out } = bus;
      const now = ctx.currentTime;
      const notes = [587.33, 880, 1174.66];
      notes.forEach((freq, idx) => {
        const t = now + idx * 0.035;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.16, t);
        gain.gain.exponentialRampToValueAtTime(1e-3, t + 0.14);
        osc.connect(gain);
        gain.connect(out);
        osc.start(t);
        osc.stop(t + 0.15);
      });
    }
    /** Phase transition / Sprint surge chime */
    playPhaseChime() {
      const bus = this.getBus();
      if (!bus) return;
      const { ctx, out } = bus;
      const now = ctx.currentTime;
      const notes = [440, 554.37, 659.25, 880];
      notes.forEach((freq, idx) => {
        const t = now + idx * 0.055;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.14, t);
        gain.gain.exponentialRampToValueAtTime(1e-3, t + 0.22);
        osc.connect(gain);
        gain.connect(out);
        osc.start(t);
        osc.stop(t + 0.24);
      });
    }
    /** Flatline game over tone */
    playGameOver() {
      const bus = this.getBus();
      if (!bus) return;
      const { ctx, out } = bus;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(420, now);
      osc.frequency.linearRampToValueAtTime(220, now + 0.55);
      gain.gain.setValueAtTime(0.22, now);
      gain.gain.exponentialRampToValueAtTime(1e-3, now + 0.65);
      osc.connect(gain);
      gain.connect(out);
      osc.start(now);
      osc.stop(now + 0.68);
    }
  };

  // src/hud.ts
  var HudController = class {
    constructor(callbacks) {
      this.callbacks = callbacks;
      this.hudLayer = document.getElementById("hud-layer");
      this.titleOverlay = document.getElementById("title-overlay");
      this.gameoverOverlay = document.getElementById("gameover-overlay");
      this.btnPlay = document.getElementById("btn-play");
      this.btnRestart = document.getElementById("btn-restart");
      this.btnSA = document.getElementById("btn-sa");
      this.btnAV = document.getElementById("btn-av");
      this.btnFib = document.getElementById("btn-fib");
      this.btnMute = document.getElementById("btn-mute");
      this.staminaVal = document.getElementById("hud-stamina-val");
      this.staminaFill = document.getElementById("hud-stamina-fill");
      this.phaseBadge = document.getElementById("hud-phase-badge");
      this.bpmActual = document.getElementById("hud-bpm-actual");
      this.bpmTarget = document.getElementById("hud-bpm-target");
      this.strokeVol = document.getElementById("hud-stroke-vol");
      this.scoreEl = document.getElementById("hud-score");
      this.streakEl = document.getElementById("hud-streak");
      this.alertBanner = document.getElementById("alert-banner");
      this.goScore = document.getElementById("go-score");
      this.goBest = document.getElementById("go-best");
      this.goStreak = document.getElementById("go-streak");
      this.goReason = document.getElementById("gameover-reason");
      this.saSub = document.getElementById("sa-sub");
      this.avSub = document.getElementById("av-sub");
      this.fibSub = document.getElementById("fib-sub");
      this.controlHint = document.getElementById("control-hint");
      this.legendSaCopy = document.getElementById("legend-sa-copy");
      this.legendAvCopy = document.getElementById("legend-av-copy");
      this.applyDeviceCopy();
      this.bindEvents();
    }
    callbacks;
    hudLayer;
    titleOverlay;
    gameoverOverlay;
    btnPlay;
    btnRestart;
    btnSA;
    btnAV;
    btnFib;
    btnMute;
    staminaVal;
    staminaFill;
    phaseBadge;
    bpmActual;
    bpmTarget;
    strokeVol;
    scoreEl;
    streakEl;
    alertBanner;
    goScore;
    goBest;
    goStreak;
    goReason;
    saSub;
    avSub;
    fibSub;
    controlHint;
    legendSaCopy;
    legendAvCopy;
    lastScreen = "";
    applyDeviceCopy() {
      const isTouch = typeof window !== "undefined" && window.matchMedia && window.matchMedia("(pointer: coarse)").matches;
      if (isTouch) {
        this.saSub.textContent = "TAP \xB7 ATRIA";
        this.avSub.textContent = "TAP \xB7 VENTRICLES";
        this.fibSub.textContent = "TAP SPARK";
        this.controlHint.textContent = "Tap SA then AV Node in rhythm \xB7 Tap erratic sparks";
        this.legendSaCopy.textContent = "Tap SA Node as the cyan timing ring converges.";
        this.legendAvCopy.textContent = "Follow by tapping AV Node on the crimson ring.";
      }
    }
    bindEvents() {
      this.btnPlay.addEventListener("click", (e) => {
        e.stopPropagation();
        this.callbacks.onPlay();
      });
      this.btnRestart.addEventListener("click", (e) => {
        e.stopPropagation();
        this.callbacks.onRestart();
      });
      this.btnSA.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        e.stopPropagation();
        this.flashPad(this.btnSA);
        this.callbacks.onSA();
      });
      this.btnAV.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        e.stopPropagation();
        this.flashPad(this.btnAV);
        this.callbacks.onAV();
      });
      this.btnFib.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        e.stopPropagation();
        this.flashPad(this.btnFib);
        this.callbacks.onFib();
      });
      this.btnMute.addEventListener("click", (e) => {
        e.stopPropagation();
        const muted = this.callbacks.onToggleMute();
        this.setMutedVisual(muted);
      });
    }
    setReady(muted) {
      this.btnPlay.disabled = false;
      this.btnPlay.textContent = "START PACEMAKER";
      this.setMutedVisual(muted);
    }
    setMutedVisual(muted) {
      this.btnMute.textContent = muted ? "MUTED" : "SFX ON";
      this.btnMute.style.borderColor = muted ? "rgba(248, 113, 113, 0.5)" : "rgba(96, 165, 250, 0.35)";
    }
    flashSA() {
      this.flashPad(this.btnSA);
    }
    flashAV() {
      this.flashPad(this.btnAV);
    }
    flashPad(el) {
      el.classList.add("pressed");
      window.setTimeout(() => el.classList.remove("pressed"), 110);
    }
    sync(sim) {
      if (sim.screen !== this.lastScreen) {
        this.lastScreen = sim.screen;
        this.titleOverlay.classList.toggle("hidden", sim.screen !== "title");
        this.hudLayer.classList.toggle("hidden", sim.screen !== "playing");
        this.gameoverOverlay.classList.toggle("hidden", sim.screen !== "gameover");
        if (sim.screen === "gameover") {
          this.goScore.textContent = String(sim.score);
          this.goBest.textContent = String(sim.highScore);
          this.goStreak.textContent = String(sim.bestStreak);
          this.goReason.textContent = sim.gameOverReason;
        }
      }
      if (sim.screen !== "playing") return;
      const stam = Math.round(sim.stamina);
      this.staminaVal.textContent = `${stam}%`;
      this.staminaFill.style.width = `${Math.max(0, Math.min(100, sim.stamina))}%`;
      const phase = sim.currentPhase;
      const cycleTag = sim.cycleNumber > 1 ? ` \xB7 C${sim.cycleNumber}` : "";
      this.phaseBadge.textContent = `${phase.label}${cycleTag}`;
      this.phaseBadge.classList.toggle("ramp", phase.isRamp);
      this.phaseBadge.classList.toggle("sprint", phase.hasFibrillation);
      this.bpmActual.textContent = String(Math.round(sim.actualBpm));
      this.bpmTarget.textContent = String(Math.round(sim.targetBpm));
      this.strokeVol.textContent = `${Math.round(sim.strokeVolume)}mL`;
      this.scoreEl.textContent = String(sim.score);
      this.streakEl.textContent = `STREAK ${sim.streak}`;
      this.btnSA.classList.toggle("cue", sim.getSaApproach() > 0.72 && !sim.saFiredThisCycle);
      this.btnAV.classList.toggle("cue", sim.getAvApproach() > 0.72 && !sim.avFiredThisCycle);
      this.btnFib.classList.toggle("active", sim.fibSparks.length > 0);
      if (sim.alertTimer > 0 && sim.alertText) {
        this.alertBanner.textContent = sim.alertText;
        this.alertBanner.className = `visible ${sim.alertKind}`;
      } else {
        this.alertBanner.className = "";
      }
    }
  };

  // src/scenes/PacemakerScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());
  var PacemakerScene = class extends import_phaser.default.Scene {
    sim;
    audio;
    hud;
    bgImage;
    bgDimmer;
    lungsSprite;
    bodySprite;
    heartSprite;
    pipesGfx;
    heartOverlayGfx;
    particlesGfx;
    ecgGfx;
    lungsLabel;
    bodyLabel;
    rightLoopLabel;
    leftLoopLabel;
    saTag;
    avTag;
    cuePool = /* @__PURE__ */ new Map();
    layout;
    pulmPath = [];
    sysPath = [];
    gpPrevSA = false;
    gpPrevAV = false;
    gpPrevFib = false;
    shakeTimer = 0;
    constructor() {
      super({ key: "PacemakerScene" });
    }
    preload() {
      this.load.image("schematic_bg", "assets/backgrounds/schematic_bg.png");
      this.load.image("heart_chassis", "assets/sprites/heart_chassis.png");
      this.load.image("lungs_node", "assets/sprites/lungs_node.png");
      this.load.image("body_node", "assets/sprites/body_node.png");
    }
    create() {
      this.sim = this.registry.get("sim");
      this.audio = this.registry.get("audio");
      this.hud = this.registry.get("hud");
      this.cuePool.clear();
      this.shakeTimer = 0;
      this.bgImage = this.add.image(0, 0, "schematic_bg").setOrigin(0.5, 0.5).setDepth(0);
      this.bgDimmer = this.add.rectangle(0, 0, 100, 100, 330260, 0.58).setOrigin(0.5, 0.5).setDepth(1);
      this.pipesGfx = this.add.graphics().setDepth(2);
      this.lungsSprite = this.add.image(0, 0, "lungs_node").setOrigin(0.5, 0.5).setDepth(3);
      this.bodySprite = this.add.image(0, 0, "body_node").setOrigin(0.5, 0.5).setDepth(3);
      this.heartSprite = this.add.image(0, 0, "heart_chassis").setOrigin(0.5, 0.5).setDepth(4);
      this.particlesGfx = this.add.graphics().setDepth(5);
      this.heartOverlayGfx = this.add.graphics().setDepth(6);
      this.ecgGfx = this.add.graphics().setDepth(7);
      const labelStyle = {
        fontFamily: '"Chakra Petch", sans-serif',
        fontSize: "13px",
        fontStyle: "bold",
        color: "#e2e8f0",
        stroke: "#040812",
        strokeThickness: 4,
        align: "center"
      };
      this.lungsLabel = this.add.text(0, 0, "LUNGS\nLOW-PRESSURE O\u2082", { ...labelStyle, color: "#7dd3fc" }).setOrigin(0.5, 0).setDepth(8);
      this.bodyLabel = this.add.text(0, 0, "BODY\nHIGH-PRESSURE LOOP", { ...labelStyle, color: "#fda4af" }).setOrigin(0.5, 0).setDepth(8);
      this.rightLoopLabel = this.add.text(0, 0, "RIGHT PUMP (COBALT)", {
        ...labelStyle,
        fontSize: "11px",
        color: "#38bdf8"
      }).setOrigin(0.5, 1).setDepth(8);
      this.leftLoopLabel = this.add.text(0, 0, "LEFT PUMP (CRIMSON)", {
        ...labelStyle,
        fontSize: "11px",
        color: "#fb7185"
      }).setOrigin(0.5, 1).setDepth(8);
      this.saTag = this.add.text(0, 0, "SA", {
        fontFamily: '"Space Mono", monospace',
        fontSize: "11px",
        fontStyle: "bold",
        color: "#ecfeff",
        stroke: "#021526",
        strokeThickness: 4
      }).setOrigin(0.5, 0.5).setDepth(9);
      this.avTag = this.add.text(0, 0, "AV", {
        fontFamily: '"Space Mono", monospace',
        fontSize: "11px",
        fontStyle: "bold",
        color: "#fffbeb",
        stroke: "#2b090f",
        strokeThickness: 4
      }).setOrigin(0.5, 0.5).setDepth(9);
      this.applyLayout(this.scale.width, this.scale.height);
      const onResize = (gameSize) => {
        this.applyLayout(gameSize.width, gameSize.height);
      };
      this.scale.on("resize", onResize);
      this.input.mouse?.disableContextMenu();
      const onKeyDown = (event) => {
        if (event.repeat) return;
        const code = event.code;
        if (code === "KeyM") {
          const muted = this.audio.toggleMute();
          this.hud.setMutedVisual(muted);
          return;
        }
        if (this.sim.screen !== "playing") {
          if (code === "Space" || code === "Enter") {
            this.audio.unlockAndStartBgm();
            this.sim.resetRun();
            this.hud.sync(this.sim);
          }
          return;
        }
        if (code === "KeyJ" || code === "Space") {
          event.preventDefault();
          this.audio.unlockAndStartBgm();
          this.hud.flashSA();
          this.sim.triggerSA();
        } else if (code === "KeyK" || code === "Enter") {
          event.preventDefault();
          this.audio.unlockAndStartBgm();
          this.hud.flashAV();
          this.sim.triggerAV();
        } else if (code === "KeyF" || code === "ShiftLeft" || code === "ShiftRight") {
          event.preventDefault();
          this.audio.unlockAndStartBgm();
          this.sim.clearFibrillation();
        }
      };
      window.addEventListener("keydown", onKeyDown);
      this.input.on("pointerdown", (pointer) => {
        if (this.sim.screen !== "playing") return;
        this.audio.unlockAndStartBgm();
        const hitSpark = this.findSparkAt(pointer.x, pointer.y);
        if (hitSpark !== null) {
          this.sim.clearFibrillation(hitSpark);
          return;
        }
        if (pointer.rightButtonDown()) {
          this.hud.flashAV();
          this.sim.triggerAV();
        } else {
          if (pointer.wasTouch && pointer.x > this.layout.cx + this.layout.heartSize * 0.08) {
            this.hud.flashAV();
            this.sim.triggerAV();
          } else {
            this.hud.flashSA();
            this.sim.triggerSA();
          }
        }
      });
      this.events.once("shutdown", () => {
        this.scale.off("resize", onResize);
        window.removeEventListener("keydown", onKeyDown);
        for (const t of this.cuePool.values()) t.destroy();
        this.cuePool.clear();
      });
      this.hud.setReady(this.audio.isMuted());
      this.hud.sync(this.sim);
    }
    findSparkAt(px, py) {
      const { cx, cy, heartSize } = this.layout;
      const hitRadius = Math.max(44, heartSize * 0.14);
      for (const sp of this.sim.fibSparks) {
        const sx = cx + sp.nx * heartSize;
        const sy = cy + sp.ny * heartSize;
        const d = Math.hypot(px - sx, py - sy);
        if (d <= hitRadius) return sp.id;
      }
      return null;
    }
    applyLayout(w, h) {
      const safeW = Math.max(320, w);
      const safeH = Math.max(260, h);
      const cx = safeW * 0.5;
      const cy = safeH * 0.49;
      const heartSize = Math.min(safeH * 0.52, safeW * 0.32, 340);
      const organSize = Math.min(heartSize * 0.52, safeW * 0.16, 156);
      const sideOffset = Math.min(safeW * 0.34, heartSize * 1.18 + organSize * 0.35);
      const ecgW = Math.min(340, safeW * 0.34);
      const ecgH = Math.min(44, safeH * 0.075);
      this.layout = {
        w: safeW,
        h: safeH,
        cx,
        cy,
        heartSize,
        lungsX: cx - sideOffset,
        lungsY: cy,
        bodyX: cx + sideOffset,
        bodyY: cy,
        organSize,
        ecgX: cx - ecgW * 0.5,
        ecgY: safeH < 460 ? safeH - ecgH - 12 : safeH - ecgH - 88,
        ecgW,
        ecgH
      };
      if (this.bgImage && this.bgDimmer) {
        const scaleX = safeW / 2048;
        const scaleY = safeH / 1024;
        const cover = Math.max(scaleX, scaleY);
        this.bgImage.setPosition(cx, cy).setScale(cover);
        this.bgDimmer.setPosition(cx, cy).setSize(safeW, safeH);
      }
      this.heartSprite?.setPosition(cx, cy).setDisplaySize(heartSize, heartSize);
      this.lungsSprite?.setPosition(this.layout.lungsX, this.layout.lungsY).setDisplaySize(organSize, organSize);
      this.bodySprite?.setPosition(this.layout.bodyX, this.layout.bodyY).setDisplaySize(organSize, organSize);
      const fontSize = safeH < 460 ? "11px" : "13px";
      this.lungsLabel?.setFontSize(fontSize).setPosition(this.layout.lungsX, this.layout.lungsY + organSize * 0.54);
      this.bodyLabel?.setFontSize(fontSize).setPosition(this.layout.bodyX, this.layout.bodyY + organSize * 0.54);
      const showPumpLabels = safeH >= 460;
      this.rightLoopLabel?.setVisible(showPumpLabels).setPosition(cx - heartSize * 0.28, cy - heartSize * 0.52);
      this.leftLoopLabel?.setVisible(showPumpLabels).setPosition(cx + heartSize * 0.28, cy - heartSize * 0.52);
      this.saTag?.setPosition(cx - 0.3 * heartSize, cy - 0.25 * heartSize);
      this.avTag?.setPosition(cx - 0.02 * heartSize, cy - 0.04 * heartSize);
      this.rebuildCirculationPaths();
    }
    sampleCubic(p0, p1, p2, p3, steps, out) {
      for (let i = 0; i < steps; i++) {
        const t = i / steps;
        const mt = 1 - t;
        const x = mt * mt * mt * p0.x + 3 * mt * mt * t * p1.x + 3 * mt * t * t * p2.x + t * t * t * p3.x;
        const y = mt * mt * mt * p0.y + 3 * mt * mt * t * p1.y + 3 * mt * t * t * p2.y + t * t * t * p3.y;
        out.push({ x, y });
      }
    }
    rebuildCirculationPaths() {
      const { cx, cy, heartSize: hs, lungsX, lungsY, bodyX, bodyY, organSize: os } = this.layout;
      const ra = { x: cx - 0.24 * hs, y: cy - 0.2 * hs };
      const rv = { x: cx - 0.14 * hs, y: cy + 0.19 * hs };
      const pulmOut = { x: cx - 0.08 * hs, y: cy - 0.37 * hs };
      const la = { x: cx + 0.18 * hs, y: cy - 0.21 * hs };
      const lv = { x: cx + 0.17 * hs, y: cy + 0.18 * hs };
      const aortaOut = { x: cx + 0.2 * hs, y: cy - 0.36 * hs };
      const lTop = { x: lungsX, y: lungsY - os * 0.42 };
      const lLeft = { x: lungsX - os * 0.38, y: lungsY };
      const lBot = { x: lungsX, y: lungsY + os * 0.42 };
      const bTop = { x: bodyX, y: bodyY - os * 0.42 };
      const bRight = { x: bodyX + os * 0.38, y: bodyY };
      const bBot = { x: bodyX, y: bodyY + os * 0.42 };
      this.pulmPath = [];
      this.sampleCubic(
        ra,
        { x: cx - 0.25 * hs, y: cy - 0.04 * hs },
        { x: cx - 0.22 * hs, y: cy + 0.12 * hs },
        rv,
        14,
        this.pulmPath
      );
      this.sampleCubic(
        rv,
        { x: cx - 0.08 * hs, y: cy - 0.1 * hs },
        { x: pulmOut.x - 0.06 * hs, y: pulmOut.y - 0.14 * hs },
        lTop,
        24,
        this.pulmPath
      );
      this.sampleCubic(
        lTop,
        { x: lLeft.x, y: lTop.y },
        { x: lLeft.x, y: lBot.y },
        lBot,
        16,
        this.pulmPath
      );
      this.sampleCubic(
        lBot,
        { x: (lBot.x + cx) * 0.5, y: cy + hs * 0.48 },
        { x: cx + 0.05 * hs, y: cy - 0.45 * hs },
        la,
        26,
        this.pulmPath
      );
      this.sampleCubic(
        la,
        { x: cx + 0.2 * hs, y: cy - 0.04 * hs },
        { x: cx + 0.2 * hs, y: cy + 0.1 * hs },
        lv,
        14,
        this.pulmPath
      );
      this.sampleCubic(
        lv,
        { x: cx + 0.07 * hs, y: cy - 0.12 * hs },
        { x: aortaOut.x + 0.08 * hs, y: aortaOut.y - 0.14 * hs },
        bTop,
        24,
        this.pulmPath
      );
      this.sampleCubic(
        bTop,
        { x: bRight.x, y: bTop.y },
        { x: bRight.x, y: bBot.y },
        bBot,
        16,
        this.pulmPath
      );
      this.sampleCubic(
        bBot,
        { x: (bBot.x + cx) * 0.5, y: cy + hs * 0.52 },
        { x: cx - 0.34 * hs, y: cy + hs * 0.44 },
        ra,
        26,
        this.pulmPath
      );
      this.sysPath = this.pulmPath;
    }
    sampleLoopPoint(path, t) {
      const n = path.length;
      if (n === 0) return { pt: { x: 0, y: 0 }, nx: 0, ny: -1 };
      const f = (t % 1 + 1) % 1 * n;
      const i0 = Math.floor(f) % n;
      const i1 = (i0 + 1) % n;
      const frac = f - Math.floor(f);
      const a = path[i0];
      const b = path[i1];
      const x = a.x + (b.x - a.x) * frac;
      const y = a.y + (b.y - a.y) * frac;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const len = Math.hypot(dx, dy) || 1;
      return { pt: { x, y }, nx: -dy / len, ny: dx / len };
    }
    update(_time, delta) {
      const dt = Math.min(delta / 1e3, 0.05);
      this.pollGamepad();
      this.sim.step(dt);
      this.processSimEvents();
      this.renderSchematic(dt);
      this.hud.sync(this.sim);
    }
    pollGamepad() {
      if (this.sim.screen !== "playing" || typeof navigator === "undefined" || !navigator.getGamepads) {
        return;
      }
      const pads = navigator.getGamepads();
      const gp = pads && pads[0];
      if (!gp) return;
      const saDown = Boolean(gp.buttons[0]?.pressed || gp.buttons[2]?.pressed || gp.buttons[4]?.pressed);
      const avDown = Boolean(gp.buttons[1]?.pressed || gp.buttons[3]?.pressed || gp.buttons[5]?.pressed);
      const fibDown = Boolean(gp.buttons[6]?.pressed || gp.buttons[7]?.pressed);
      if (saDown && !this.gpPrevSA) {
        this.audio.unlockAndStartBgm();
        this.hud.flashSA();
        this.sim.triggerSA();
      }
      if (avDown && !this.gpPrevAV) {
        this.audio.unlockAndStartBgm();
        this.hud.flashAV();
        this.sim.triggerAV();
      }
      if (fibDown && !this.gpPrevFib) {
        this.audio.unlockAndStartBgm();
        this.sim.clearFibrillation();
      }
      this.gpPrevSA = saDown;
      this.gpPrevAV = avDown;
      this.gpPrevFib = fibDown;
    }
    processSimEvents() {
      const events = this.sim.drainEvents();
      for (const ev of events) {
        switch (ev.type) {
          case "sa_perfect":
            this.audio.playSA(true);
            navigator.vibrate?.(10);
            break;
          case "sa_good":
            this.audio.playSA(false);
            break;
          case "av_perfect":
            this.audio.playAV(true);
            navigator.vibrate?.(16);
            break;
          case "av_good":
            this.audio.playAV(false);
            break;
          case "backflow":
          case "fib_expire":
            this.audio.playBackflow();
            this.shakeTimer = 0.22;
            navigator.vibrate?.([20, 30, 20]);
            break;
          case "fib_spawn":
            this.audio.playFibAlert();
            break;
          case "fib_clear":
            this.audio.playFibClear();
            navigator.vibrate?.(12);
            break;
          case "phase_change":
            this.audio.playPhaseChime();
            break;
          case "gameover":
            this.audio.playGameOver();
            saveState("dual_loop_pacemaker_best", {
              highScore: this.sim.highScore,
              bestStreak: this.sim.bestStreak
            }).catch(() => {
            });
            break;
        }
      }
    }
    renderSchematic(dt) {
      if (!this.pipesGfx || !this.particlesGfx || !this.heartOverlayGfx || !this.ecgGfx) return;
      const { cx, cy, heartSize: hs, organSize: os, lungsX, lungsY, bodyX, bodyY } = this.layout;
      let shakeX = 0;
      let shakeY = 0;
      if (this.shakeTimer > 0) {
        this.shakeTimer = Math.max(0, this.shakeTimer - dt);
        const amp = this.shakeTimer / 0.22 * 5;
        shakeX = (Math.random() - 0.5) * 2 * amp;
        shakeY = (Math.random() - 0.5) * 2 * amp;
      }
      const scaleX = 1 + this.sim.atrialSqueeze * 0.035 - this.sim.ventricularSqueeze * 0.055;
      const scaleY = 1 - this.sim.atrialSqueeze * 0.025 + this.sim.ventricularSqueeze * 0.045;
      this.heartSprite?.setPosition(cx + shakeX, cy + shakeY).setDisplaySize(hs * scaleX, hs * scaleY);
      const organPulse = 1 + this.sim.ventricularSqueeze * 0.05;
      this.lungsSprite?.setDisplaySize(os * organPulse, os * organPulse);
      this.bodySprite?.setDisplaySize(os * (1 + this.sim.ventricularSqueeze * 0.07), os * (1 + this.sim.ventricularSqueeze * 0.07));
      this.drawCirculationPipes();
      this.drawBloodParticles();
      this.drawHeartOverlays(cx + shakeX, cy + shakeY, hs);
      this.drawEcgStrip();
      this.syncFloatingCues(cx, cy, hs);
    }
    drawCirculationPipes() {
      const g = this.pipesGfx;
      g.clear();
      const pipeW = Math.max(10, this.layout.heartSize * 0.045);
      const backflow = this.sim.backflowTimer > 0;
      const strokeSlice = (path, startIdx, endIdx, color, alpha, width) => {
        if (path.length < 2) return;
        g.lineStyle(width, color, alpha);
        g.beginPath();
        const first = path[startIdx % path.length];
        g.moveTo(first.x, first.y);
        for (let i = startIdx + 1; i <= endIdx; i++) {
          const p = path[i % path.length];
          g.lineTo(p.x, p.y);
        }
        g.strokePath();
      };
      strokeSlice(this.pulmPath, 14, 38, 1920728, 0.34, pipeW * 1.45);
      strokeSlice(this.pulmPath, 14, 38, backflow ? 16347926 : 3718648, 0.82, pipeW * 0.55);
      strokeSlice(this.pulmPath, 54, 80, 12456508, 0.34, pipeW * 1.45);
      strokeSlice(this.pulmPath, 54, 80, backflow ? 16347926 : 16478597, 0.82, pipeW * 0.55);
      strokeSlice(this.pulmPath, 94, 118, 14753096, 0.38, pipeW * 1.65);
      strokeSlice(this.pulmPath, 94, 118, backflow ? 16347926 : 16007006, 0.9, pipeW * 0.65);
      strokeSlice(this.pulmPath, 134, 159, 1982639, 0.34, pipeW * 1.45);
      strokeSlice(this.pulmPath, 134, 159, backflow ? 16347926 : 6333946, 0.82, pipeW * 0.55);
    }
    drawBloodParticles() {
      const g = this.particlesGfx;
      g.clear();
      const pipeSpread = Math.max(5, this.layout.heartSize * 0.024);
      const backflow = this.sim.backflowTimer > 0;
      for (const p of this.sim.blood) {
        const u = (p.t + (p.loop === "systemic" ? 0.5 : 0)) % 1;
        const sample = this.sampleLoopPoint(this.pulmPath, u);
        const x = sample.pt.x + sample.nx * p.laneOffset * pipeSpread;
        const y = sample.pt.y + sample.ny * p.laneOffset * pipeSpread;
        let color;
        if (backflow) {
          color = 16498468;
        } else {
          color = u >= 0.29 && u < 0.79 ? 16007006 : 3718648;
        }
        g.fillStyle(color, 0.92);
        g.fillCircle(x, y, p.size);
        g.fillStyle(16777215, 0.55);
        g.fillCircle(x - p.size * 0.2, y - p.size * 0.2, p.size * 0.38);
      }
    }
    drawHeartOverlays(cx, cy, hs) {
      const g = this.heartOverlayGfx;
      g.clear();
      if (this.sim.atrialSqueeze > 0.02) {
        const a = this.sim.atrialSqueeze * 0.42;
        g.fillStyle(3718648, a);
        g.fillCircle(cx - 0.23 * hs, cy - 0.2 * hs, hs * 0.13);
        g.fillStyle(16478597, a);
        g.fillCircle(cx + 0.18 * hs, cy - 0.21 * hs, hs * 0.13);
      }
      if (this.sim.ventricularSqueeze > 0.02) {
        const a = this.sim.ventricularSqueeze * 0.46;
        g.fillStyle(3718648, a);
        g.fillCircle(cx - 0.14 * hs, cy + 0.17 * hs, hs * 0.15);
        g.fillStyle(16007006, a);
        g.fillCircle(cx + 0.16 * hs, cy + 0.16 * hs, hs * 0.16);
      }
      if (this.sim.purkinjeGlow > 0.02) {
        const a = this.sim.purkinjeGlow * 0.85;
        g.lineStyle(3.5, 16498468, a);
        g.beginPath();
        g.moveTo(cx - 0.02 * hs, cy - 0.04 * hs);
        g.lineTo(cx + 0.01 * hs, cy + 0.33 * hs);
        g.strokePath();
        g.lineStyle(2.5, 16639626, a * 0.8);
        g.beginPath();
        g.moveTo(cx + 0.01 * hs, cy + 0.33 * hs);
        g.lineTo(cx - 0.26 * hs, cy + 0.15 * hs);
        g.moveTo(cx + 0.01 * hs, cy + 0.33 * hs);
        g.lineTo(cx + 0.31 * hs, cy + 0.13 * hs);
        g.strokePath();
      }
      const drawValve = (vx, vy, angleRad, openVal, backflowFlash, baseColor) => {
        const leafLen = hs * 0.068;
        const spread = hs * 0.056;
        const color = backflowFlash > 0.1 ? 16498468 : baseColor;
        const cos = Math.cos(angleRad);
        const sin = Math.sin(angleRad);
        const lx = vx - cos * spread;
        const ly = vy - sin * spread;
        const rx = vx + cos * spread;
        const ry = vy + sin * spread;
        const fx = -sin;
        const fy = cos;
        const tipDist = openVal * leafLen * 0.95;
        const gap = Math.max(0, openVal) * spread * 0.65;
        const lTipX = vx - cos * gap + fx * tipDist;
        const lTipY = vy - sin * gap + fy * tipDist;
        const rTipX = vx + cos * gap + fx * tipDist;
        const rTipY = vy + sin * gap + fy * tipDist;
        g.lineStyle(4, 330260, 0.85);
        g.beginPath();
        g.moveTo(lx, ly);
        g.lineTo(lTipX, lTipY);
        g.moveTo(rx, ry);
        g.lineTo(rTipX, rTipY);
        g.strokePath();
        g.lineStyle(2.8, color, 0.96);
        g.beginPath();
        g.moveTo(lx, ly);
        g.lineTo(lTipX, lTipY);
        g.moveTo(rx, ry);
        g.lineTo(rTipX, rTipY);
        g.strokePath();
        g.fillStyle(16777215, 0.9);
        g.fillCircle(lx, ly, 2.5);
        g.fillCircle(rx, ry, 2.5);
      };
      drawValve(
        cx - 0.22 * hs,
        cy - 0.02 * hs,
        0.18,
        this.sim.valves.tricuspid.open,
        this.sim.valves.tricuspid.backflowFlash,
        8246268
      );
      drawValve(
        cx - 0.08 * hs,
        cy - 0.08 * hs,
        Math.PI,
        this.sim.valves.pulmonary.open,
        this.sim.valves.pulmonary.backflowFlash,
        3718648
      );
      drawValve(
        cx + 0.18 * hs,
        cy - 0.03 * hs,
        -0.15,
        this.sim.valves.mitral.open,
        this.sim.valves.mitral.backflowFlash,
        16622767
      );
      drawValve(
        cx + 0.06 * hs,
        cy - 0.09 * hs,
        Math.PI,
        this.sim.valves.aortic.open,
        this.sim.valves.aortic.backflowFlash,
        16007006
      );
      const saX = cx - 0.3 * hs;
      const saY = cy - 0.25 * hs;
      const avX = cx - 0.02 * hs;
      const avY = cy - 0.04 * hs;
      const nodeR = hs * 0.046;
      const saApproach = this.sim.getSaApproach();
      const avApproach = this.sim.getAvApproach();
      if (this.sim.screen === "playing" && saApproach > 0 && !this.sim.saFiredThisCycle) {
        const r = nodeR + (1 - saApproach) * hs * 0.16;
        g.lineStyle(3.2, 3718648, 0.35 + saApproach * 0.65);
        g.strokeCircle(saX, saY, r);
      }
      if (this.sim.screen === "playing" && avApproach > 0 && !this.sim.avFiredThisCycle) {
        const r = nodeR + (1 - avApproach) * hs * 0.16;
        g.lineStyle(3.2, 16478597, 0.35 + avApproach * 0.65);
        g.strokeCircle(avX, avY, r);
      }
      g.fillStyle(959977, 0.35 + this.sim.atrialSqueeze * 0.4);
      g.fillCircle(saX, saY, nodeR * 1.55);
      g.fillStyle(3718648, 0.95);
      g.fillCircle(saX, saY, nodeR);
      g.lineStyle(2, 14742270, 0.95);
      g.strokeCircle(saX, saY, nodeR);
      g.fillStyle(14753096, 0.35 + this.sim.ventricularSqueeze * 0.45);
      g.fillCircle(avX, avY, nodeR * 1.55);
      g.fillStyle(16498468, 0.95);
      g.fillCircle(avX, avY, nodeR);
      g.lineStyle(2, 16776171, 0.95);
      g.strokeCircle(avX, avY, nodeR);
      for (const ring of this.sim.rings) {
        const p = ring.age / ring.maxAge;
        const radius = (0.04 + p * ring.maxRadius) * hs;
        const alpha = (1 - p) * 0.85;
        const color = ring.kind === "sa" ? 3718648 : ring.kind === "av" ? 16498468 : ring.kind === "fib" ? 16020150 : 16007006;
        g.lineStyle(3.5 * (1 - p * 0.5), color, alpha);
        g.strokeCircle(cx + ring.nx * hs, cy + ring.ny * hs, radius);
      }
      for (const sp of this.sim.fibSparks) {
        const sx = cx + sp.nx * hs;
        const sy = cy + sp.ny * hs;
        const remain = 1 - sp.age / sp.maxAge;
        const pulse = 1 + Math.sin(sp.pulsePhase) * 0.16;
        const baseR = hs * 0.052 * pulse;
        g.lineStyle(3.5, 16020150, 0.95);
        g.beginPath();
        g.arc(sx, sy, baseR * 1.65, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * remain, false);
        g.strokePath();
        g.fillStyle(16020150, 0.45);
        g.fillCircle(sx, sy, baseR * 1.25);
        g.fillStyle(16707722, 0.96);
        g.fillCircle(sx, sy, baseR * 0.55);
        g.lineStyle(2, 16707722, 0.9);
        for (let k = 0; k < 6; k++) {
          const ang = k / 6 * Math.PI * 2 + sp.pulsePhase * 0.35;
          g.beginPath();
          g.moveTo(sx + Math.cos(ang) * baseR * 0.5, sy + Math.sin(ang) * baseR * 0.5);
          g.lineTo(sx + Math.cos(ang) * baseR * 1.45, sy + Math.sin(ang) * baseR * 1.45);
          g.strokePath();
        }
      }
    }
    drawEcgStrip() {
      const g = this.ecgGfx;
      g.clear();
      if (this.sim.screen !== "playing") return;
      const { ecgX, ecgY, ecgW, ecgH } = this.layout;
      g.fillStyle(396570, 0.82);
      g.fillRoundedRect(ecgX, ecgY, ecgW, ecgH, 8);
      g.lineStyle(1, 3718648, 0.3);
      g.strokeRoundedRect(ecgX, ecgY, ecgW, ecgH, 8);
      const midY = ecgY + ecgH * 0.58;
      g.lineStyle(1, 3359061, 0.45);
      g.beginPath();
      g.moveTo(ecgX + 8, midY);
      g.lineTo(ecgX + ecgW - 8, midY);
      g.strokePath();
      const samples = this.sim.ecgSamples;
      const color = this.sim.fibSparks.length > 0 ? 16020150 : this.sim.backflowTimer > 0 ? 16478597 : 3462041;
      g.lineStyle(2.2, color, 0.95);
      g.beginPath();
      const innerW = ecgW - 16;
      const amp = ecgH * 0.44;
      for (let i = 0; i < samples.length; i++) {
        const x = ecgX + 8 + i / (samples.length - 1) * innerW;
        const y = midY - samples[i] * amp;
        if (i === 0) g.moveTo(x, y);
        else g.lineTo(x, y);
      }
      g.strokePath();
    }
    syncFloatingCues(cx, cy, hs) {
      const activeIds = /* @__PURE__ */ new Set();
      for (const c of this.sim.cues) {
        activeIds.add(c.id);
        let txt = this.cuePool.get(c.id);
        if (!txt) {
          txt = this.add.text(0, 0, c.text, {
            fontFamily: '"Chakra Petch", sans-serif',
            fontSize: "15px",
            fontStyle: "bold",
            color: c.color,
            stroke: "#040812",
            strokeThickness: 4
          }).setOrigin(0.5, 0.5).setDepth(12);
          this.cuePool.set(c.id, txt);
        }
        const p = c.age / c.maxAge;
        txt.setPosition(cx + c.nx * hs, cy + c.ny * hs - p * 34);
        txt.setAlpha(Math.max(0, 1 - p * p));
      }
      for (const [id, txt] of this.cuePool.entries()) {
        if (!activeIds.has(id)) {
          txt.destroy();
          this.cuePool.delete(id);
        }
      }
    }
  };

  // src/simulation.ts
  var EXERTION_PHASES = [
    {
      id: "resting",
      label: "RESTING SLEEP",
      startBpm: 62,
      endBpm: 62,
      durationSec: 15,
      strokeBaseMl: 68,
      isRamp: false,
      hasFibrillation: false
    },
    {
      id: "ramp_walk",
      label: "RAMP UP \xB7 WAKE",
      startBpm: 62,
      endBpm: 96,
      durationSec: 11,
      strokeBaseMl: 84,
      isRamp: true,
      hasFibrillation: false
    },
    {
      id: "walk",
      label: "BRISK WALK",
      startBpm: 96,
      endBpm: 96,
      durationSec: 14,
      strokeBaseMl: 95,
      isRamp: false,
      hasFibrillation: false
    },
    {
      id: "ramp_sprint",
      label: "SPRINT SURGE \xB7 MATCH BEAT",
      startBpm: 96,
      endBpm: 132,
      durationSec: 10,
      strokeBaseMl: 112,
      isRamp: true,
      hasFibrillation: false
    },
    {
      id: "sprint",
      label: "FULL SPRINT \xB7 FIB ALERT",
      startBpm: 132,
      endBpm: 136,
      durationSec: 19,
      strokeBaseMl: 128,
      isRamp: false,
      hasFibrillation: true
    },
    {
      id: "cooldown",
      label: "RECOVERY COOL-DOWN",
      startBpm: 132,
      endBpm: 66,
      durationSec: 9,
      strokeBaseMl: 80,
      isRamp: true,
      hasFibrillation: false
    }
  ];
  var AV_TARGET_PHASE = 0.29;
  var CardiacSim = class {
    screen = "title";
    stamina = 100;
    score = 0;
    highScore = 0;
    streak = 0;
    bestStreak = 0;
    totalBeats = 0;
    cycleNumber = 1;
    phaseIndex = 0;
    phaseElapsed = 0;
    targetBpm = 62;
    actualBpm = 62;
    strokeVolume = 68;
    /** Beat phase in [0, 1); SA fires around 0.0, AV fires around AV_TARGET_PHASE */
    beatPhase = 0.72;
    saFiredThisCycle = false;
    avFiredThisCycle = false;
    saMissChecked = false;
    avMissChecked = false;
    lastSaTime = -1;
    simTime = 0;
    /** Visual / physiological feedback timers */
    atrialSqueeze = 0;
    ventricularSqueeze = 0;
    purkinjeGlow = 0;
    backflowTimer = 0;
    flowVelocity = 0.28;
    alertText = "";
    alertKind = "info";
    alertTimer = 0;
    gameOverReason = "Valve backflow and arrhythmia drained systemic oxygen. Recalibrate the pacemaker and restart circulation.";
    valves = {
      tricuspid: { id: "tricuspid", open: 0, targetOpen: 0, backflowFlash: 0 },
      pulmonary: { id: "pulmonary", open: 0, targetOpen: 0, backflowFlash: 0 },
      mitral: { id: "mitral", open: 0, targetOpen: 0, backflowFlash: 0 },
      aortic: { id: "aortic", open: 0, targetOpen: 0, backflowFlash: 0 }
    };
    rings = [];
    fibSparks = [];
    cues = [];
    blood = [];
    /** Real-time ECG oscilloscope buffer (120 samples in -1..1) */
    ecgSamples = new Array(120).fill(0);
    ecgAccum = 0;
    ecgImpulseQueue = 0;
    ecgPWave = 0;
    ecgQrs = 0;
    ecgTWave = 0;
    nextId = 1;
    fibCooldown = 2.4;
    pendingEvents = [];
    constructor() {
      this.initBloodParticles();
    }
    initBloodParticles() {
      this.blood = [];
      const perLoop = 42;
      for (let i = 0; i < perLoop; i++) {
        this.blood.push({
          loop: "pulmonary",
          t: i / perLoop,
          laneOffset: (i % 3 - 1) * 0.28,
          size: 3.5 + i % 3 * 0.85,
          speedMul: 0.92 + i % 4 * 0.05
        });
        this.blood.push({
          loop: "systemic",
          t: i / perLoop,
          laneOffset: (i % 3 - 1) * 0.28,
          size: 3.8 + i % 3 * 0.9,
          speedMul: 0.95 + i % 4 * 0.05
        });
      }
    }
    get currentPhase() {
      return EXERTION_PHASES[this.phaseIndex] ?? EXERTION_PHASES[0];
    }
    resetRun() {
      this.screen = "playing";
      this.stamina = 100;
      this.score = 0;
      this.streak = 0;
      this.bestStreak = 0;
      this.totalBeats = 0;
      this.cycleNumber = 1;
      this.phaseIndex = 0;
      this.phaseElapsed = 0;
      this.targetBpm = EXERTION_PHASES[0].startBpm;
      this.actualBpm = this.targetBpm;
      this.strokeVolume = EXERTION_PHASES[0].strokeBaseMl;
      this.beatPhase = 0.62;
      this.saFiredThisCycle = false;
      this.avFiredThisCycle = false;
      this.saMissChecked = false;
      this.avMissChecked = false;
      this.lastSaTime = -1;
      this.simTime = 0;
      this.atrialSqueeze = 0;
      this.ventricularSqueeze = 0;
      this.purkinjeGlow = 0;
      this.backflowTimer = 0;
      this.flowVelocity = 0.34;
      this.rings = [];
      this.fibSparks = [];
      this.cues = [];
      this.fibCooldown = 2.2;
      this.ecgSamples.fill(0);
      this.setAlert("SYNC SA -> AV ON THE CONVERGING RINGS", "info", 3);
      for (const v of Object.values(this.valves)) {
        v.open = 0;
        v.targetOpen = 0;
        v.backflowFlash = 0;
      }
    }
    setAlert(text, kind, durationSec) {
      this.alertText = text;
      this.alertKind = kind;
      this.alertTimer = durationSec;
    }
    drainEvents() {
      if (this.pendingEvents.length === 0) return [];
      const copy = this.pendingEvents;
      this.pendingEvents = [];
      return copy;
    }
    emit(ev) {
      this.pendingEvents.push(ev);
    }
    addCue(text, color, nx, ny) {
      this.cues.push({
        id: this.nextId++,
        text,
        color,
        nx,
        ny,
        age: 0,
        maxAge: 0.85
      });
    }
    step(dtRaw) {
      const dt = Math.min(Math.max(dtRaw, 0), 0.05);
      this.simTime += dt;
      if (this.screen === "title") {
        this.stepTitleAmbient(dt);
        return;
      }
      if (this.screen === "gameover") {
        this.stepVisualDecays(dt);
        this.stepEcg(dt, true);
        return;
      }
      const phase = this.currentPhase;
      this.phaseElapsed += dt;
      const phaseT = Math.min(1, this.phaseElapsed / phase.durationSec);
      const cycleBpmBonus = Math.min(16, (this.cycleNumber - 1) * 6);
      const startBpm = phase.startBpm + (phase.id === "sprint" ? cycleBpmBonus : 0);
      const endBpm = phase.endBpm + (phase.id === "sprint" ? cycleBpmBonus : 0);
      this.targetBpm = startBpm + (endBpm - startBpm) * phaseT;
      const desiredStroke = phase.strokeBaseMl + (this.streak > 4 ? 8 : 0) - (this.backflowTimer > 0 ? 18 : 0);
      this.strokeVolume += (desiredStroke - this.strokeVolume) * Math.min(1, dt * 3.5);
      if (this.phaseElapsed >= phase.durationSec) {
        this.phaseElapsed = 0;
        this.phaseIndex = (this.phaseIndex + 1) % EXERTION_PHASES.length;
        if (this.phaseIndex === 0) {
          this.cycleNumber += 1;
        }
        const next = this.currentPhase;
        this.emit({ type: "phase_change", label: next.label });
        if (next.hasFibrillation) {
          this.fibCooldown = 1.6;
          this.setAlert("FULL SPRINT \xB7 TAP ERRATIC FIBRILLATION SPARKS!", "fib", 3.4);
        } else if (next.isRamp) {
          this.setAlert(`${next.label} \xB7 MATCH ACCELERATING BEAT`, "ramp", 2.8);
        } else {
          this.setAlert(`${next.label} \xB7 ${Math.round(next.startBpm)} BPM`, "info", 2.4);
        }
      }
      const periodSec = 60 / Math.max(40, this.targetBpm);
      const prevPhase = this.beatPhase;
      this.beatPhase += dt / periodSec;
      if (!this.saMissChecked && this.beatPhase > 0.21 && this.beatPhase < 0.55) {
        this.saMissChecked = true;
        if (!this.saFiredThisCycle) {
          this.handleMiss("MISSED SA", -0.26, -0.26);
        }
      }
      if (!this.avMissChecked && this.beatPhase > AV_TARGET_PHASE + 0.22) {
        this.avMissChecked = true;
        if (!this.avFiredThisCycle) {
          this.handleMiss("MISSED AV", 0.02, -0.02);
        }
      }
      if (this.beatPhase >= 1) {
        this.beatPhase -= 1;
        if (prevPhase < 0.82 || !this.saFiredThisCycle) {
          this.saFiredThisCycle = false;
        }
        this.avFiredThisCycle = false;
        this.saMissChecked = false;
        this.avMissChecked = false;
      }
      if (phase.hasFibrillation) {
        this.fibCooldown -= dt;
        if (this.fibCooldown <= 0 && this.fibSparks.length < 2) {
          this.spawnFibrillationSpark();
          this.fibCooldown = Math.max(1.8, 3.2 - this.cycleNumber * 0.25);
        }
      }
      for (let i = this.fibSparks.length - 1; i >= 0; i--) {
        const sp = this.fibSparks[i];
        sp.age += dt;
        sp.pulsePhase += dt * 16;
        if (sp.age >= sp.maxAge) {
          this.fibSparks.splice(i, 1);
          this.triggerBackflow("FIBRILLATION SURGE!", sp.nx, sp.ny, 11);
          this.emit({ type: "fib_expire" });
        }
      }
      if (this.backflowTimer > 0) {
        this.stamina = Math.max(0, this.stamina - dt * 5.2);
      }
      if (this.stamina <= 0) {
        this.stamina = 0;
        this.screen = "gameover";
        this.highScore = Math.max(this.highScore, this.score);
        this.emit({ type: "gameover" });
        return;
      }
      this.stepVisualDecays(dt);
      this.stepEcg(dt, false);
    }
    stepTitleAmbient(dt) {
      const periodSec = 60 / 64;
      const prev = this.beatPhase;
      this.beatPhase = (this.beatPhase + dt / periodSec) % 1;
      if (prev > this.beatPhase) {
        this.atrialSqueeze = 1;
        this.valves.tricuspid.targetOpen = 0.9;
        this.valves.mitral.targetOpen = 0.9;
        this.rings.push({
          kind: "sa",
          nx: -0.3,
          ny: -0.25,
          age: 0,
          maxAge: 0.65,
          maxRadius: 0.44
        });
        this.ecgPWave = 1;
      }
      if (prev < AV_TARGET_PHASE && this.beatPhase >= AV_TARGET_PHASE) {
        this.ventricularSqueeze = 1;
        this.purkinjeGlow = 1;
        this.valves.tricuspid.targetOpen = 0;
        this.valves.mitral.targetOpen = 0;
        this.valves.pulmonary.targetOpen = 1;
        this.valves.aortic.targetOpen = 1;
        this.flowVelocity = 0.56;
        this.rings.push({
          kind: "av",
          nx: -0.02,
          ny: -0.04,
          age: 0,
          maxAge: 0.7,
          maxRadius: 0.54
        });
        this.ecgQrs = 1;
      }
      this.stepVisualDecays(dt);
      this.stepEcg(dt, false);
    }
    stepVisualDecays(dt) {
      this.atrialSqueeze = Math.max(0, this.atrialSqueeze - dt * 4.5);
      this.ventricularSqueeze = Math.max(0, this.ventricularSqueeze - dt * 3.8);
      this.purkinjeGlow = Math.max(0, this.purkinjeGlow - dt * 3.2);
      this.backflowTimer = Math.max(0, this.backflowTimer - dt);
      if (this.alertTimer > 0) {
        this.alertTimer = Math.max(0, this.alertTimer - dt);
      }
      if (this.atrialSqueeze < 0.15 && this.backflowTimer <= 0) {
        this.valves.tricuspid.targetOpen = 0;
        this.valves.mitral.targetOpen = 0;
      }
      if (this.ventricularSqueeze < 0.15 && this.backflowTimer <= 0) {
        this.valves.pulmonary.targetOpen = 0;
        this.valves.aortic.targetOpen = 0;
      }
      for (const v of Object.values(this.valves)) {
        v.open += (v.targetOpen - v.open) * Math.min(1, dt * 16);
        v.backflowFlash = Math.max(0, v.backflowFlash - dt * 2.4);
      }
      const baseVel = 0.16 + this.targetBpm / 140 * 0.22;
      const targetVel = this.backflowTimer > 0 ? -0.38 : baseVel;
      this.flowVelocity += (targetVel - this.flowVelocity) * Math.min(1, dt * 4.2);
      for (const p of this.blood) {
        p.t = (p.t + this.flowVelocity * p.speedMul * 0.52 * dt + 1) % 1;
      }
      for (let i = this.rings.length - 1; i >= 0; i--) {
        this.rings[i].age += dt;
        if (this.rings[i].age >= this.rings[i].maxAge) {
          this.rings.splice(i, 1);
        }
      }
      for (let i = this.cues.length - 1; i >= 0; i--) {
        this.cues[i].age += dt;
        if (this.cues[i].age >= this.cues[i].maxAge) {
          this.cues.splice(i, 1);
        }
      }
    }
    stepEcg(dt, flatline) {
      this.ecgAccum += dt;
      const sampleInterval = 1 / 60;
      while (this.ecgAccum >= sampleInterval) {
        this.ecgAccum -= sampleInterval;
        let val = 0;
        if (!flatline) {
          if (this.ecgPWave > 0) {
            val += Math.sin(this.ecgPWave * Math.PI) * 0.28;
            this.ecgPWave = Math.max(0, this.ecgPWave - 0.16);
          }
          if (this.ecgQrs > 0) {
            const phase = 1 - this.ecgQrs;
            if (phase < 0.2) val -= 0.22;
            else if (phase < 0.55) val += 0.98;
            else val -= 0.35;
            this.ecgQrs = Math.max(0, this.ecgQrs - 0.14);
            if (this.ecgQrs === 0) this.ecgTWave = 1;
          } else if (this.ecgTWave > 0) {
            val += Math.sin(this.ecgTWave * Math.PI) * 0.22;
            this.ecgTWave = Math.max(0, this.ecgTWave - 0.1);
          }
          if (this.fibSparks.length > 0) {
            val += Math.sin(this.simTime * 54) * 0.24 + Math.cos(this.simTime * 83) * 0.18;
          }
          if (this.backflowTimer > 0) {
            val -= Math.sin(this.simTime * 36) * 0.28;
          }
          if (this.ecgImpulseQueue !== 0) {
            val += this.ecgImpulseQueue;
            this.ecgImpulseQueue = 0;
          }
        }
        this.ecgSamples.shift();
        this.ecgSamples.push(Math.max(-1, Math.min(1, val)));
      }
    }
    /** Player triggers SA Node (Atrial contraction) */
    triggerSA() {
      if (this.screen !== "playing") return;
      const periodSec = 60 / Math.max(40, this.targetBpm);
      let phaseErr = this.beatPhase;
      if (phaseErr > 0.5) phaseErr -= 1;
      const dtErr = Math.abs(phaseErr * periodSec);
      if (this.saFiredThisCycle && this.beatPhase < 0.72) {
        this.triggerBackflow("DOUBLE SA \xB7 BACKFLOW!", -0.26, -0.25, 6);
        return;
      }
      const perfectWin = 0.125;
      const goodWin = 0.235;
      if (dtErr <= goodWin) {
        const isPerfect = dtErr <= perfectWin;
        this.saFiredThisCycle = true;
        this.saMissChecked = true;
        this.atrialSqueeze = 1;
        this.ecgPWave = 1;
        if (this.lastSaTime > 0) {
          const delta = this.simTime - this.lastSaTime;
          if (delta > 0.25 && delta < 1.8) {
            const instBpm = 60 / delta;
            this.actualBpm = this.actualBpm * 0.65 + instBpm * 0.35;
          }
        }
        this.lastSaTime = this.simTime;
        this.valves.tricuspid.targetOpen = 1;
        this.valves.mitral.targetOpen = 1;
        this.flowVelocity = Math.max(this.flowVelocity, 0.42);
        this.backflowTimer = Math.max(0, this.backflowTimer - 0.35);
        const pts = (isPerfect ? 100 : 60) * (1 + Math.min(2, Math.floor(this.streak / 5) * 0.25));
        this.score += Math.round(pts);
        this.stamina = Math.min(100, this.stamina + (isPerfect ? 1.8 : 0.9));
        this.rings.push({
          kind: "sa",
          nx: -0.3,
          ny: -0.25,
          age: 0,
          maxAge: 0.58,
          maxRadius: 0.46
        });
        this.addCue(isPerfect ? "SA SYNC!" : "SA GOOD", "#38bdf8", -0.28, -0.34);
        this.emit({ type: isPerfect ? "sa_perfect" : "sa_good" });
      } else {
        this.triggerBackflow("OFF-BEAT SA \xB7 BACKFLOW!", -0.26, -0.25, 7);
      }
    }
    /** Player triggers AV Node (Ventricular contraction) */
    triggerAV() {
      if (this.screen !== "playing") return;
      const periodSec = 60 / Math.max(40, this.targetBpm);
      let phaseErr = this.beatPhase - AV_TARGET_PHASE;
      if (phaseErr > 0.5) phaseErr -= 1;
      if (phaseErr < -0.5) phaseErr += 1;
      const dtErr = Math.abs(phaseErr * periodSec);
      if (this.avFiredThisCycle) {
        this.triggerBackflow("DOUBLE AV \xB7 BACKFLOW!", 0.04, -0.02, 6);
        return;
      }
      const perfectWin = 0.13;
      const goodWin = 0.24;
      if (dtErr <= goodWin) {
        const isPerfect = dtErr <= perfectWin && this.saFiredThisCycle;
        this.avFiredThisCycle = true;
        this.avMissChecked = true;
        this.ventricularSqueeze = 1;
        this.purkinjeGlow = 1;
        this.ecgQrs = 1;
        this.totalBeats += 1;
        this.valves.tricuspid.targetOpen = 0;
        this.valves.mitral.targetOpen = 0;
        this.valves.pulmonary.targetOpen = 1;
        this.valves.aortic.targetOpen = 1;
        this.flowVelocity = 0.72 + this.targetBpm / 140 * 0.26;
        this.backflowTimer = 0;
        this.streak += 1;
        this.bestStreak = Math.max(this.bestStreak, this.streak);
        const mult = 1 + Math.min(2.5, Math.floor(this.streak / 4) * 0.25);
        const pts = (isPerfect ? 130 : 80) * mult;
        this.score += Math.round(pts);
        this.highScore = Math.max(this.highScore, this.score);
        this.stamina = Math.min(100, this.stamina + (isPerfect ? 2.8 : 1.4));
        this.rings.push({
          kind: "av",
          nx: -0.02,
          ny: -0.04,
          age: 0,
          maxAge: 0.64,
          maxRadius: 0.56
        });
        this.addCue(
          isPerfect ? `PERFECT! \xD7${this.streak}` : "AV PUMP",
          isPerfect ? "#fbbf24" : "#fb7185",
          0.14,
          -0.14
        );
        this.emit({ type: isPerfect ? "av_perfect" : "av_good" });
      } else {
        this.triggerBackflow("VALVE BACKFLOW!", 0.04, -0.02, 8);
      }
    }
    /** Stabilize an active ectopic fibrillation spark (by ID or oldest spark) */
    clearFibrillation(sparkId) {
      if (this.screen !== "playing" || this.fibSparks.length === 0) return false;
      const idx = sparkId !== void 0 ? this.fibSparks.findIndex((s) => s.id === sparkId) : 0;
      if (idx < 0) return false;
      const sp = this.fibSparks[idx];
      this.fibSparks.splice(idx, 1);
      this.score += 180;
      this.highScore = Math.max(this.highScore, this.score);
      this.stamina = Math.min(100, this.stamina + 3.5);
      this.rings.push({
        kind: "fib",
        nx: sp.nx,
        ny: sp.ny,
        age: 0,
        maxAge: 0.5,
        maxRadius: 0.32
      });
      this.addCue("STABILIZED +180", "#f472b6", sp.nx, sp.ny - 0.06);
      this.emit({ type: "fib_clear" });
      return true;
    }
    spawnFibrillationSpark() {
      const spots = [
        [-0.32, 0.12],
        [0.3, 0.14],
        [0.24, -0.22],
        [-0.22, 0.28],
        [0.18, 0.3]
      ];
      const pick = spots[Math.floor(Math.random() * spots.length)];
      this.fibSparks.push({
        id: this.nextId++,
        nx: pick[0],
        ny: pick[1],
        age: 0,
        maxAge: 2.35,
        pulsePhase: 0
      });
      this.setAlert("IRRITABLE FIBRILLATION \xB7 TAP SPARK OR PRESS F!", "fib", 2.4);
      this.emit({ type: "fib_spawn" });
    }
    handleMiss(label, nx, ny) {
      this.stamina = Math.max(0, this.stamina - 4.8);
      this.streak = 0;
      this.backflowTimer = Math.max(this.backflowTimer, 0.45);
      this.addCue(label, "#f97316", nx, ny);
      this.emit({ type: "miss", label });
    }
    triggerBackflow(reason, nx, ny, staminaCost) {
      this.stamina = Math.max(0, this.stamina - staminaCost);
      this.streak = 0;
      this.backflowTimer = 0.75;
      this.flowVelocity = -0.46;
      this.ecgImpulseQueue = -0.65;
      for (const v of Object.values(this.valves)) {
        v.targetOpen = -0.52;
        v.backflowFlash = 1;
      }
      this.rings.push({
        kind: "backflow",
        nx,
        ny,
        age: 0,
        maxAge: 0.55,
        maxRadius: 0.45
      });
      this.addCue(reason, "#fb7185", nx, ny - 0.04);
      this.setAlert(`${reason} \xB7 RECOVER SA -> AV RHYTHM`, "warn", 1.8);
      this.emit({ type: "backflow", label: reason });
    }
    /** Normalized convergence [0..1] for SA approach ring (1.0 right at beat 0) */
    getSaApproach() {
      const dist = this.beatPhase > 0.5 ? 1 - this.beatPhase : 0;
      if (this.beatPhase < 0.16 && !this.saFiredThisCycle) return 1;
      if (dist > 0 && dist < 0.42) return 1 - dist / 0.42;
      return 0;
    }
    /** Normalized convergence [0..1] for AV approach ring (1.0 right at AV_TARGET_PHASE) */
    getAvApproach() {
      const dist = AV_TARGET_PHASE - this.beatPhase;
      if (this.beatPhase >= AV_TARGET_PHASE && this.beatPhase < AV_TARGET_PHASE + 0.16 && !this.avFiredThisCycle) {
        return 1;
      }
      if (dist > 0 && dist < 0.34) return 1 - dist / 0.34;
      return 0;
    }
    getPublicState() {
      return {
        screen: this.screen,
        score: this.score,
        highScore: this.highScore,
        lives: Math.ceil(this.stamina / 25),
        stamina: Math.round(this.stamina * 10) / 10,
        streak: this.streak,
        bestStreak: this.bestStreak,
        actualBpm: Math.round(this.actualBpm),
        targetBpm: Math.round(this.targetBpm),
        strokeVolume: Math.round(this.strokeVolume),
        phase: this.currentPhase.id,
        phaseLabel: this.currentPhase.label,
        cycleNumber: this.cycleNumber,
        backflowActive: this.backflowTimer > 0,
        fibrillationCount: this.fibSparks.length,
        player: {
          x: 0,
          y: 0,
          streak: this.streak,
          stamina: Math.round(this.stamina)
        }
      };
    }
  };

  // src/main.ts
  async function boot() {
    if (document.fonts && document.fonts.ready) {
      try {
        await document.fonts.ready;
      } catch {
      }
    }
    const sim = new CardiacSim();
    const audio = new CardiacAudio();
    audio.preload().catch(() => {
    });
    try {
      const saved = await loadState("dual_loop_pacemaker_best", {
        highScore: 0,
        bestStreak: 0
      });
      if (saved && Number.isFinite(saved.highScore)) {
        sim.highScore = Math.max(0, saved.highScore);
      }
      if (saved && Number.isFinite(saved.bestStreak)) {
        sim.bestStreak = Math.max(0, saved.bestStreak);
      }
    } catch {
    }
    const startOrRestart = () => {
      audio.unlockAndStartBgm();
      sim.resetRun();
      hud.sync(sim);
    };
    const hud = new HudController({
      onPlay: startOrRestart,
      onRestart: startOrRestart,
      onSA: () => {
        audio.unlockAndStartBgm();
        sim.triggerSA();
      },
      onAV: () => {
        audio.unlockAndStartBgm();
        sim.triggerAV();
      },
      onFib: () => {
        audio.unlockAndStartBgm();
        sim.clearFibrillation();
      },
      onToggleMute: () => audio.toggleMute()
    });
    const config = {
      type: import_phaser2.default.AUTO,
      parent: "game-root",
      width: window.innerWidth,
      height: window.innerHeight,
      backgroundColor: "#060b14",
      scale: {
        mode: import_phaser2.default.Scale.RESIZE,
        width: "100%",
        height: "100%"
      },
      render: {
        antialias: true,
        mipmapFilter: "LINEAR_MIPMAP_LINEAR"
      },
      scene: [PacemakerScene],
      callbacks: {
        preBoot: (game2) => {
          game2.registry.set("sim", sim);
          game2.registry.set("audio", audio);
          game2.registry.set("hud", hud);
        }
      }
    };
    const game = new import_phaser2.default.Game(config);
    game.events.once("ready", () => {
      const canvas = game.canvas;
      if (canvas) {
        canvas.addEventListener("webglcontextlost", (e) => {
          e.preventDefault();
        });
      }
    });
    window.game = {
      get state() {
        return sim.getPublicState();
      },
      sim(seconds) {
        const steps = Math.max(1, Math.round(seconds * 60));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          sim.step(dt);
        }
        hud.sync(sim);
      },
      pause() {
        game.scene.pause("PacemakerScene");
      },
      resume() {
        game.scene.resume("PacemakerScene");
      },
      triggerSA() {
        sim.triggerSA();
        hud.sync(sim);
      },
      triggerAV() {
        sim.triggerAV();
        hud.sync(sim);
      },
      triggerFib() {
        const ok = sim.clearFibrillation();
        hud.sync(sim);
        return ok;
      },
      startGame() {
        startOrRestart();
      },
      restartGame() {
        startOrRestart();
      }
    };
    window.addEventListener("pagehide", () => {
      if (sim.highScore > 0) {
        saveState("dual_loop_pacemaker_best", {
          highScore: sim.highScore,
          bestStreak: sim.bestStreak
        }).catch(() => {
        });
      }
    });
  }
  boot();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLTZrd2k4Ny9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uL3NyYy9tYWluLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0udHMiLCAiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpby50cyIsICIuLi9zcmMvYXVkaW8udHMiLCAiLi4vc3JjL2h1ZC50cyIsICIuLi9zcmMvc2NlbmVzL1BhY2VtYWtlclNjZW5lLnRzIiwgIi4uL3NyYy9zaW11bGF0aW9uLnRzIl0sCiAgInNvdXJjZXNDb250ZW50IjogWyJtb2R1bGUuZXhwb3J0cyA9IGdsb2JhbFRoaXMuUGhhc2VyO1xuIiwgImltcG9ydCBQaGFzZXIgZnJvbSAncGhhc2VyJztcbmltcG9ydCB7IGxvYWRTdGF0ZSwgc2F2ZVN0YXRlIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5pbXBvcnQgeyBDYXJkaWFjQXVkaW8gfSBmcm9tICcuL2F1ZGlvJztcbmltcG9ydCB7IEh1ZENvbnRyb2xsZXIgfSBmcm9tICcuL2h1ZCc7XG5pbXBvcnQgeyBQYWNlbWFrZXJTY2VuZSB9IGZyb20gJy4vc2NlbmVzL1BhY2VtYWtlclNjZW5lJztcbmltcG9ydCB7IENhcmRpYWNTaW0gfSBmcm9tICcuL3NpbXVsYXRpb24nO1xuXG5pbnRlcmZhY2UgU2F2ZWRSZWNvcmQge1xuICBoaWdoU2NvcmU6IG51bWJlcjtcbiAgYmVzdFN0cmVhazogbnVtYmVyO1xufVxuXG5hc3luYyBmdW5jdGlvbiBib290KCk6IFByb21pc2U8dm9pZD4ge1xuICBpZiAoZG9jdW1lbnQuZm9udHMgJiYgZG9jdW1lbnQuZm9udHMucmVhZHkpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgZG9jdW1lbnQuZm9udHMucmVhZHk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBDb250aW51ZSB3aXRoIGZhbGxiYWNrIGZvbnRzIGlmIGJyb3dzZXIgZm9udCBBUEkgcmVqZWN0c1xuICAgIH1cbiAgfVxuXG4gIGNvbnN0IHNpbSA9IG5ldyBDYXJkaWFjU2ltKCk7XG4gIGNvbnN0IGF1ZGlvID0gbmV3IENhcmRpYWNBdWRpbygpO1xuICBhdWRpby5wcmVsb2FkKCkuY2F0Y2goKCkgPT4ge30pO1xuXG4gIC8vIEh5ZHJhdGUgcGVyc2lzdGVudCBoaWdoIHNjb3JlIHNhZmVseVxuICB0cnkge1xuICAgIGNvbnN0IHNhdmVkID0gYXdhaXQgbG9hZFN0YXRlPFNhdmVkUmVjb3JkPignZHVhbF9sb29wX3BhY2VtYWtlcl9iZXN0Jywge1xuICAgICAgaGlnaFNjb3JlOiAwLFxuICAgICAgYmVzdFN0cmVhazogMCxcbiAgICB9KTtcbiAgICBpZiAoc2F2ZWQgJiYgTnVtYmVyLmlzRmluaXRlKHNhdmVkLmhpZ2hTY29yZSkpIHtcbiAgICAgIHNpbS5oaWdoU2NvcmUgPSBNYXRoLm1heCgwLCBzYXZlZC5oaWdoU2NvcmUpO1xuICAgIH1cbiAgICBpZiAoc2F2ZWQgJiYgTnVtYmVyLmlzRmluaXRlKHNhdmVkLmJlc3RTdHJlYWspKSB7XG4gICAgICBzaW0uYmVzdFN0cmVhayA9IE1hdGgubWF4KDAsIHNhdmVkLmJlc3RTdHJlYWspO1xuICAgIH1cbiAgfSBjYXRjaCB7XG4gICAgLy8gTm9uLWZhdGFsIHN0b3JhZ2UgZmFsbGJhY2tcbiAgfVxuXG4gIGNvbnN0IHN0YXJ0T3JSZXN0YXJ0ID0gKCkgPT4ge1xuICAgIGF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgc2ltLnJlc2V0UnVuKCk7XG4gICAgaHVkLnN5bmMoc2ltKTtcbiAgfTtcblxuICBjb25zdCBodWQgPSBuZXcgSHVkQ29udHJvbGxlcih7XG4gICAgb25QbGF5OiBzdGFydE9yUmVzdGFydCxcbiAgICBvblJlc3RhcnQ6IHN0YXJ0T3JSZXN0YXJ0LFxuICAgIG9uU0E6ICgpID0+IHtcbiAgICAgIGF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICBzaW0udHJpZ2dlclNBKCk7XG4gICAgfSxcbiAgICBvbkFWOiAoKSA9PiB7XG4gICAgICBhdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgc2ltLnRyaWdnZXJBVigpO1xuICAgIH0sXG4gICAgb25GaWI6ICgpID0+IHtcbiAgICAgIGF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICBzaW0uY2xlYXJGaWJyaWxsYXRpb24oKTtcbiAgICB9LFxuICAgIG9uVG9nZ2xlTXV0ZTogKCkgPT4gYXVkaW8udG9nZ2xlTXV0ZSgpLFxuICB9KTtcblxuICBjb25zdCBjb25maWc6IFBoYXNlci5UeXBlcy5Db3JlLkdhbWVDb25maWcgPSB7XG4gICAgdHlwZTogUGhhc2VyLkFVVE8sXG4gICAgcGFyZW50OiAnZ2FtZS1yb290JyxcbiAgICB3aWR0aDogd2luZG93LmlubmVyV2lkdGgsXG4gICAgaGVpZ2h0OiB3aW5kb3cuaW5uZXJIZWlnaHQsXG4gICAgYmFja2dyb3VuZENvbG9yOiAnIzA2MGIxNCcsXG4gICAgc2NhbGU6IHtcbiAgICAgIG1vZGU6IFBoYXNlci5TY2FsZS5SRVNJWkUsXG4gICAgICB3aWR0aDogJzEwMCUnLFxuICAgICAgaGVpZ2h0OiAnMTAwJScsXG4gICAgfSxcbiAgICByZW5kZXI6IHtcbiAgICAgIGFudGlhbGlhczogdHJ1ZSxcbiAgICAgIG1pcG1hcEZpbHRlcjogJ0xJTkVBUl9NSVBNQVBfTElORUFSJyxcbiAgICB9LFxuICAgIHNjZW5lOiBbUGFjZW1ha2VyU2NlbmVdLFxuICAgIGNhbGxiYWNrczoge1xuICAgICAgcHJlQm9vdDogKGdhbWUpID0+IHtcbiAgICAgICAgZ2FtZS5yZWdpc3RyeS5zZXQoJ3NpbScsIHNpbSk7XG4gICAgICAgIGdhbWUucmVnaXN0cnkuc2V0KCdhdWRpbycsIGF1ZGlvKTtcbiAgICAgICAgZ2FtZS5yZWdpc3RyeS5zZXQoJ2h1ZCcsIGh1ZCk7XG4gICAgICB9LFxuICAgIH0sXG4gIH07XG5cbiAgY29uc3QgZ2FtZSA9IG5ldyBQaGFzZXIuR2FtZShjb25maWcpO1xuXG4gIC8vIEhhbmRsZSBXZWJHTCBjb250ZXh0IGxvc3MgZ3JhY2VmdWxseVxuICBnYW1lLmV2ZW50cy5vbmNlKCdyZWFkeScsICgpID0+IHtcbiAgICBjb25zdCBjYW52YXMgPSBnYW1lLmNhbnZhcztcbiAgICBpZiAoY2FudmFzKSB7XG4gICAgICBjYW52YXMuYWRkRXZlbnRMaXN0ZW5lcignd2ViZ2xjb250ZXh0bG9zdCcsIChlKSA9PiB7XG4gICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgIH0pO1xuICAgIH1cbiAgfSk7XG5cbiAgLy8gRXhwb3NlIHR5cGVkIHdpbmRvdy5nYW1lIGhhbmRsZSBmb3IgZGV0ZXJtaW5pc3RpYyB0ZXN0aW5nICYgZGVidWdnaW5nXG4gIHdpbmRvdy5nYW1lID0ge1xuICAgIGdldCBzdGF0ZSgpIHtcbiAgICAgIHJldHVybiBzaW0uZ2V0UHVibGljU3RhdGUoKTtcbiAgICB9LFxuICAgIHNpbShzZWNvbmRzOiBudW1iZXIpIHtcbiAgICAgIGNvbnN0IHN0ZXBzID0gTWF0aC5tYXgoMSwgTWF0aC5yb3VuZChzZWNvbmRzICogNjApKTtcbiAgICAgIGNvbnN0IGR0ID0gc2Vjb25kcyAvIHN0ZXBzO1xuICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBzdGVwczsgaSsrKSB7XG4gICAgICAgIHNpbS5zdGVwKGR0KTtcbiAgICAgIH1cbiAgICAgIGh1ZC5zeW5jKHNpbSk7XG4gICAgfSxcbiAgICBwYXVzZSgpIHtcbiAgICAgIGdhbWUuc2NlbmUucGF1c2UoJ1BhY2VtYWtlclNjZW5lJyk7XG4gICAgfSxcbiAgICByZXN1bWUoKSB7XG4gICAgICBnYW1lLnNjZW5lLnJlc3VtZSgnUGFjZW1ha2VyU2NlbmUnKTtcbiAgICB9LFxuICAgIHRyaWdnZXJTQSgpIHtcbiAgICAgIHNpbS50cmlnZ2VyU0EoKTtcbiAgICAgIGh1ZC5zeW5jKHNpbSk7XG4gICAgfSxcbiAgICB0cmlnZ2VyQVYoKSB7XG4gICAgICBzaW0udHJpZ2dlckFWKCk7XG4gICAgICBodWQuc3luYyhzaW0pO1xuICAgIH0sXG4gICAgdHJpZ2dlckZpYigpIHtcbiAgICAgIGNvbnN0IG9rID0gc2ltLmNsZWFyRmlicmlsbGF0aW9uKCk7XG4gICAgICBodWQuc3luYyhzaW0pO1xuICAgICAgcmV0dXJuIG9rO1xuICAgIH0sXG4gICAgc3RhcnRHYW1lKCkge1xuICAgICAgc3RhcnRPclJlc3RhcnQoKTtcbiAgICB9LFxuICAgIHJlc3RhcnRHYW1lKCkge1xuICAgICAgc3RhcnRPclJlc3RhcnQoKTtcbiAgICB9LFxuICB9O1xuXG4gIC8vIFBlcnNpc3QgaGlnaCBzY29yZSBvbiB0YWIgaGlkZVxuICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigncGFnZWhpZGUnLCAoKSA9PiB7XG4gICAgaWYgKHNpbS5oaWdoU2NvcmUgPiAwKSB7XG4gICAgICBzYXZlU3RhdGUoJ2R1YWxfbG9vcF9wYWNlbWFrZXJfYmVzdCcsIHtcbiAgICAgICAgaGlnaFNjb3JlOiBzaW0uaGlnaFNjb3JlLFxuICAgICAgICBiZXN0U3RyZWFrOiBzaW0uYmVzdFN0cmVhayxcbiAgICAgIH0pLmNhdGNoKCgpID0+IHt9KTtcbiAgICB9XG4gIH0pO1xufVxuXG5ib290KCk7XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IFBsYXRmb3JtIHN0b3JhZ2UsIGF1dG8tc2F2ZSwgYW5kIHRvdWNoLWdhbWVwYWQgaGVscGVycyBmb3JcbiAqIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIFdyYXBzIGB3aW5kb3cucGlsbG93Zm9ydD8uc3RvcmFnZWAgKHdpdGggYSBzYWZlIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrIGZvclxuICogbG9jYWwgcGxheXRlc3RzIGFuZCBzdGFuZGFsb25lIHByZXZpZXdzKSBhbmQgYHdpbmRvdy5waWxsb3dmb3J0Py5nYW1lcGFkYFxuICogc28gZ2FtZXMgZG8gbm90IG5lZWQgdG8gcmUtaW1wbGVtZW50IHBlcnNpc3RlbmNlIHBsdW1iaW5nIG9yIHJlYWQgU0RLIGAuZC50c2BcbiAqIGZpbGVzIG9uIGV2ZXJ5IGJ1aWxkLlxuICovXG5cbi8qKiBBIHRvdWNoLWdhbWVwYWQgYnV0dG9uIHNwZWMgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCB0eXBlIEdhbWVwYWRCdXR0b24gPSB0cnVlIHwgc3RyaW5nIHwge2xhYmVsOiBzdHJpbmc7IGtleTogc3RyaW5nfTtcblxuLyoqIFRvdWNoLWdhbWVwYWQgY29udHJvbCBsYXlvdXQgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgR2FtZXBhZENvbnRyb2xzIHtcbiAgZHBhZD86IHRydWUgfCAnYXJyb3dzJyB8ICd3YXNkJztcbiAgYT86IEdhbWVwYWRCdXR0b247XG4gIGI/OiBHYW1lcGFkQnV0dG9uO1xuICB4PzogR2FtZXBhZEJ1dHRvbjtcbiAgeT86IEdhbWVwYWRCdXR0b247XG4gIGxvb2s/OiAoZHg6IG51bWJlciwgZHk6IG51bWJlcikgPT4gdm9pZDtcbiAgem9vbT86IHRydWU7XG59XG5cbi8qKiBPcHRpb25zIGZvciByZWdpc3RlckF1dG9TYXZlKCksIG1hdGNoaW5nIGBwaWxsb3dmb3J0L3N0b3JhZ2UuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1dG9TYXZlT3B0aW9ucyB7XG4gIC8qKiBQZXJpb2RpYyBzYXZlIGludGVydmFsIGluIG1zIChkZWZhdWx0IDEwMDAwLCBtaW4gMTAwMDsgMCBkaXNhYmxlcykuICovXG4gIGludGVydmFsTXM/OiBudW1iZXI7XG4gIC8qKiBXaGVuIHNldCwgcGVyc2lzdHMgdGhlIGNhbGxiYWNrJ3MgcmV0dXJuIHZhbHVlIHVuZGVyIHRoaXMgc2luZ2xlIGtleS4gKi9cbiAga2V5Pzogc3RyaW5nO1xufVxuXG4vKiogQ2FsbGJhY2sgcGFzc2VkIHRvIHJlZ2lzdGVyQXV0b1NhdmUoKS4gKi9cbmV4cG9ydCB0eXBlIEF1dG9TYXZlQ2FsbGJhY2sgPSAoXG4gIHJlYXNvbjogc3RyaW5nLFxuKSA9PlxuICB8IFJlY29yZDxzdHJpbmcsIHVua25vd24+XG4gIHwgdW5rbm93blxuICB8IHZvaWRcbiAgfCBQcm9taXNlPFJlY29yZDxzdHJpbmcsIHVua25vd24+IHwgdW5rbm93biB8IHZvaWQ+O1xuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydFN0b3JhZ2Uge1xuICBnZXQ8VCA9IHVua25vd24+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU/OiBUKTogUHJvbWlzZTxUIHwgbnVsbD47XG4gIHNldDxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+O1xuICBkZWxldGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+O1xuICBvbkF1dG9TYXZlKGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLCBvcHRpb25zPzogQXV0b1NhdmVPcHRpb25zKTogKCkgPT4gdm9pZDtcbn1cblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRHbG9iYWwge1xuICBzdG9yYWdlPzogUGlsbG93Zm9ydFN0b3JhZ2U7XG4gIGdhbWVwYWQ/OiB7XG4gICAgc2V0Q29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkO1xuICB9O1xufVxuXG4vKipcbiAqIE1heCB0aW1lIChtcykgdG8gd2FpdCBmb3IgdGhlIHBhcmVudC1mcmFtZSBzdG9yYWdlIGJyaWRnZSBiZWZvcmUgZmFsbGluZyBiYWNrXG4gKiB0byBgbG9jYWxTdG9yYWdlYC4gUHJldmVudHMgMTVzIGZyZWV6ZXMgd2hlbiBhIGdhbWUgaXMgZW1iZWRkZWQgaW4gYW4gaWZyYW1lXG4gKiB3aXRob3V0IFBpbGxvd2ZvcnQncyBzdG9yYWdlIGhvc3QgKGUuZy4gWmlwbGluZSBTeFMgb3IgQ3Jvd2RQaXgpLlxuICovXG5jb25zdCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyA9IDIwMDA7XG5cbi8qKiBTdG9yYWdlIGluc3RhbmNlcyB0aGF0IHRpbWVkIG91dCB3aXRoIG5vIGhvc3QgcmVzcG9uZGVyIChjaXJjdWl0IGJyZWFrZXIpLiAqL1xuY29uc3QgdGltZWRPdXRTdG9yYWdlcyA9IG5ldyBXZWFrU2V0PFBpbGxvd2ZvcnRTdG9yYWdlPigpO1xuXG5mdW5jdGlvbiBnZXRQaWxsb3dmb3J0KCk6IFBpbGxvd2ZvcnRHbG9iYWwgfCB1bmRlZmluZWQge1xuICByZXR1cm4gKGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfSkucGlsbG93Zm9ydDtcbn1cblxuZnVuY3Rpb24gY2FsbEhvc3RTdG9yYWdlPFQ+KFxuICBzdG9yYWdlOiBQaWxsb3dmb3J0U3RvcmFnZSxcbiAgZm46ICgpID0+IFByb21pc2U8VD4sXG4pOiBQcm9taXNlPFQ+IHtcbiAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIFByb21pc2UucmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgfVxuICByZXR1cm4gbmV3IFByb21pc2U8VD4oKHJlc29sdmUsIHJlamVjdCkgPT4ge1xuICAgIGxldCBzZXR0bGVkID0gZmFsc2U7XG4gICAgY29uc3QgdGltZXIgPSBzZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgIGlmIChzZXR0bGVkKSByZXR1cm47XG4gICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgIHRpbWVkT3V0U3RvcmFnZXMuYWRkKHN0b3JhZ2UpO1xuICAgICAgY29uc29sZS53YXJuKFxuICAgICAgICAnW3dlYi1raXRdIGhvc3Qgc3RvcmFnZSB0aW1lZCBvdXQ7IGZhbGxpbmcgYmFjayB0byBsb2NhbFN0b3JhZ2UgZm9yIHRoaXMgc2Vzc2lvbi4nLFxuICAgICAgKTtcbiAgICAgIHJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gICAgfSwgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMpO1xuXG4gICAgUHJvbWlzZS5yZXNvbHZlKClcbiAgICAgIC50aGVuKGZuKVxuICAgICAgLnRoZW4oXG4gICAgICAgICh2YWx1ZSkgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlc29sdmUodmFsdWUpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICAgKGVycikgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlamVjdChlcnIpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICk7XG4gIH0pO1xufVxuXG5mdW5jdGlvbiByZWFkTG9jYWxTdG9yYWdlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBUIHtcbiAgdHJ5IHtcbiAgICBjb25zdCByYXcgPSBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uZ2V0SXRlbShrZXkpO1xuICAgIGlmIChyYXcgPT09IG51bGwgfHwgcmF3ID09PSB1bmRlZmluZWQpIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gICAgcmV0dXJuIEpTT04ucGFyc2UocmF3KSBhcyBUO1xuICB9IGNhdGNoIHtcbiAgICByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICB9XG59XG5cbmZ1bmN0aW9uIHdyaXRlTG9jYWxTdG9yYWdlKGtleTogc3RyaW5nLCB2YWx1ZTogdW5rbm93bik6IHZvaWQge1xuICB0cnkge1xuICAgIGlmICh2YWx1ZSA9PT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCBzZXJpYWxpemVkID0gSlNPTi5zdHJpbmdpZnkodmFsdWUpO1xuICAgIGlmIChzZXJpYWxpemVkICE9PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5zZXRJdGVtKGtleSwgc2VyaWFsaXplZCk7XG4gICAgfVxuICB9IGNhdGNoIHtcbiAgICAvLyBPcGFxdWUgYmxvYjogaWZyYW1lcyBhbmQgcXVvdGEgZXJyb3JzIHRocm93OyBpZ25vcmUgc2FmZWx5LlxuICB9XG59XG5cbi8qKlxuICogUmVhZHMgcGVyc2lzdGVkIEpTT04gZm9yIGBrZXlgLCBmYWxsaW5nIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAgYW5kIHRoZW5cbiAqIGBkZWZhdWx0VmFsdWVgIHdoZW4gbWlzc2luZyBvciB1bnJlYWRhYmxlLlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gbG9hZFN0YXRlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmdldCkge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCB2YWx1ZSA9IGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PlxuICAgICAgICBzdG9yYWdlLmdldDxUPihrZXksIGRlZmF1bHRWYWx1ZSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHZhbHVlID09PSBudWxsIHx8IHZhbHVlID09PSB1bmRlZmluZWQgPyBkZWZhdWx0VmFsdWUgOiB2YWx1ZTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHJldHVybiByZWFkTG9jYWxTdG9yYWdlKGtleSwgZGVmYXVsdFZhbHVlKTtcbn1cblxuLyoqXG4gKiBQZXJzaXN0cyBKU09OLXNlcmlhbGl6YWJsZSBgdmFsdWVgIHVuZGVyIGBrZXlgIHZpYSBwbGF0Zm9ybSBzdG9yYWdlLCBmYWxsaW5nXG4gKiBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgLiBOZXZlciB0aHJvd3Mgb24gc3RvcmFnZSB1bmF2YWlsYWJpbGl0eS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHNhdmVTdGF0ZTxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LnNldCkge1xuICAgIHRyeSB7XG4gICAgICByZXR1cm4gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2Uuc2V0KGtleSwgdmFsdWUpKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHdyaXRlTG9jYWxTdG9yYWdlKGtleSwgdmFsdWUpO1xuICByZXR1cm4gdmFsdWU7XG59XG5cbi8qKiBEZWxldGVzIGBrZXlgIGZyb20gcGxhdGZvcm0gc3RvcmFnZSAob3IgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2spLiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGRlbGV0ZVN0YXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5kZWxldGUpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2UuZGVsZXRlKGtleSkpO1xuICAgICAgcmV0dXJuO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgdHJ5IHtcbiAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaW4gb3BhcXVlIGlmcmFtZXMuXG4gIH1cbn1cblxuZnVuY3Rpb24gbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogdm9pZCB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICB3cml0ZUxvY2FsU3RvcmFnZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgZm9yIChjb25zdCBbaywgdl0gb2YgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPikpIHtcbiAgICAgIGlmICh2ICE9PSB1bmRlZmluZWQpIHdyaXRlTG9jYWxTdG9yYWdlKGssIHYpO1xuICAgIH1cbiAgfVxufVxuXG5hc3luYyBmdW5jdGlvbiBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IFByb21pc2U8dm9pZD4ge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgYXdhaXQgc2F2ZVN0YXRlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pXG4gICAgICAgIC5maWx0ZXIoKFssIHZdKSA9PiB2ICE9PSB1bmRlZmluZWQpXG4gICAgICAgIC5tYXAoKFtrLCB2XSkgPT4gc2F2ZVN0YXRlKGssIHYpKSxcbiAgICApO1xuICB9XG59XG5cbi8qKlxuICogUmVnaXN0ZXJzIGFuIGF1dG8tc2F2ZSBjYWxsYmFjayB1c2luZyBgcGlsbG93Zm9ydC5zdG9yYWdlLm9uQXV0b1NhdmVgIHdoZW5cbiAqIGF2YWlsYWJsZSwgb3IgZmFsbHMgYmFjayB0byBgdmlzaWJpbGl0eWNoYW5nZWAsIGBwYWdlaGlkZWAsIGFuZCBhIHBlcmlvZGljXG4gKiB0aW1lciB3cml0aW5nIHRocm91Z2ggYHNhdmVTdGF0ZWAuIFJldHVybnMgYHVuc3Vic2NyaWJlKClgLlxuICovXG5leHBvcnQgZnVuY3Rpb24gcmVnaXN0ZXJBdXRvU2F2ZShcbiAgY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyA9IHt9LFxuKTogKCkgPT4gdm9pZCB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5vbkF1dG9TYXZlICYmICF0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBzdG9yYWdlLm9uQXV0b1NhdmUoYXN5bmMgKHJlYXNvbikgPT4ge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgICAgICByZXR1cm4gdW5kZWZpbmVkO1xuICAgICAgfVxuICAgICAgLy8gTWlycm9yIHRvIGxvY2FsU3RvcmFnZSAoY2F1Z2h0IG5vLW9wIGluIHJlYWwgUGlsbG93Zm9ydCBnYW1lIGlmcmFtZXMpXG4gICAgICAvLyBzbyBob3N0bGVzcyBpZnJhbWVzIHN0aWxsIHBlcnNpc3QgaWYgbm8gZWFybGllciByZWFkIHRpbWVkIG91dCwgd2hpbGVcbiAgICAgIC8vIHJldHVybmluZyBgZGF0YWAgcHJlc2VydmVzIHN0b3JhZ2UuanMncyBzZXRCYXRjaCArIGZsdXNoSW1tZWRpYXRlLlxuICAgICAgbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShkYXRhLCBvcHRpb25zKTtcbiAgICAgIHJldHVybiBkYXRhO1xuICAgIH0sIG9wdGlvbnMpO1xuICB9XG5cbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGNvbnN0IHJ1biA9IGFzeW5jIChyZWFzb246IHN0cmluZykgPT4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIHRyeSB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICB9IGNhdGNoIChlcnJvcikge1xuICAgICAgY29uc29sZS5lcnJvcignW3dlYi1raXRdIGF1dG8tc2F2ZTonLCBlcnJvcik7XG4gICAgfVxuICB9O1xuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCBsaXN0ZW5lck9wdHMgPSB7c2lnbmFsOiBhYm9ydC5zaWduYWx9O1xuICBjb25zdCBkb2MgPSAoZ2xvYmFsVGhpcyBhcyB7ZG9jdW1lbnQ/OiBEb2N1bWVudH0pLmRvY3VtZW50O1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBkb2M/LmFkZEV2ZW50TGlzdGVuZXIoXG4gICAgJ3Zpc2liaWxpdHljaGFuZ2UnLFxuICAgICgpID0+IHtcbiAgICAgIGlmIChkb2M/LnZpc2liaWxpdHlTdGF0ZSA9PT0gJ2hpZGRlbicpIHZvaWQgcnVuKCd2aXNpYmlsaXR5Y2hhbmdlJyk7XG4gICAgfSxcbiAgICBsaXN0ZW5lck9wdHMsXG4gICk7XG4gIHdpbj8uYWRkRXZlbnRMaXN0ZW5lcigncGFnZWhpZGUnLCAoKSA9PiB2b2lkIHJ1bigncGFnZWhpZGUnKSwgbGlzdGVuZXJPcHRzKTtcblxuICBjb25zdCByYXdJbnRlcnZhbCA9IG9wdGlvbnMuaW50ZXJ2YWxNcyA/PyAxMDAwMDtcbiAgbGV0IHRpbWVyOiBSZXR1cm5UeXBlPHR5cGVvZiBzZXRJbnRlcnZhbD4gfCBudWxsID0gbnVsbDtcbiAgaWYgKE51bWJlci5pc0Zpbml0ZShyYXdJbnRlcnZhbCkgJiYgcmF3SW50ZXJ2YWwgPiAwKSB7XG4gICAgY29uc3QgY2xhbXBlZE1zID0gTWF0aC5tYXgoMTAwMCwgcmF3SW50ZXJ2YWwpO1xuICAgIHRpbWVyID0gc2V0SW50ZXJ2YWwoKCkgPT4gdm9pZCBydW4oJ2ludGVydmFsJyksIGNsYW1wZWRNcyk7XG4gIH1cblxuICByZXR1cm4gKCkgPT4ge1xuICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICBhYm9ydC5hYm9ydCgpO1xuICAgIGlmICh0aW1lciAhPT0gbnVsbCkgY2xlYXJJbnRlcnZhbCh0aW1lcik7XG4gIH07XG59XG5cbi8qKlxuICogU2hvd3Mgb3IgdXBkYXRlcyB0b3VjaCBjb250cm9scyBvbiBwaG9uZXMsIG9yIGhpZGVzIHRoZW0gd2hlbiBgbnVsbGAuXG4gKiBTYWZlIG5vLW9wIHdoZW4gdGhlIHRvdWNoLWdhbWVwYWQgc2NyaXB0IGlzIG5vdCBsb2FkZWQuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBzZXRUb3VjaENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgKFxuICAgICAgZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9XG4gICAgKS5waWxsb3dmb3J0Py5nYW1lcGFkPy5zZXRDb250cm9scyhjb250cm9scyk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpZiB0b3VjaC1nYW1lcGFkIGhvc3Qgc2NyaXB0IGlzIHVuYXZhaWxhYmxlLlxuICB9XG59XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IEVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gcGx1bWJpbmcgZm9yIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIEhhbmRsZXMgZmlyc3QtZ2VzdHVyZSBBdWRpb0NvbnRleHQgdW5sb2NrLCBpZnJhbWUtc2FmZSBgZmV0Y2goc3RyaW5nKWAgYXVkaW9cbiAqIGxvYWRpbmcsIGxvb3BpbmcgQkdNIHdpdGggY3Jvc3NmYWRlL3N0b3AsIHJhdGUtbGltaXRlZCBvbmUtc2hvdCBTRlgsIHZvbHVtZVxuICogYnVzZXMsIGFuZCBvcHRpb25hbCBtdXRlIHBlcnNpc3RlbmNlLiBDb250YWlucyBubyBwcmVzZXQgc291bmRzOyBleHBvc2VzXG4gKiBgY29udGV4dGAgYW5kIGBzZnhHYWluYC9gYmdtR2FpbmAgc28gZ2FtZXMgd2l0aCBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocyBjYW5cbiAqIGNvbm5lY3QgaW50byB0aGUgc2FtZSB1bmxvY2tlZCwgbXV0ZS1hd2FyZSBidXMuXG4gKi9cblxuaW1wb3J0IHtsb2FkU3RhdGUsIHNhdmVTdGF0ZX0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5cbi8qKiBPcHRpb25zIGZvciBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb09wdGlvbnMge1xuICAvKiogSW5pdGlhbCBCR00gYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuNS4gKi9cbiAgYmdtVm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBTRlggYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuOC4gKi9cbiAgc2Z4Vm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBtdXRlIHN0YXRlIChvdmVycmlkZGVuIGlmIGBtdXRlU3RvcmFnZUtleWAgaGFzIGEgc2F2ZWQgdmFsdWUpLiAqL1xuICBtdXRlZD86IGJvb2xlYW47XG4gIC8qKiBXaGVuIHNldCwgbG9hZHMgYW5kIHBlcnNpc3RzIHRoZSBtdXRlIGJvb2xlYW4gdW5kZXIgdGhpcyBzdG9yYWdlIGtleS4gKi9cbiAgbXV0ZVN0b3JhZ2VLZXk/OiBzdHJpbmc7XG4gIC8qKiBEZWZhdWx0IG1pbmltdW0gbXMgYmV0d2VlbiBpZGVudGljYWwgU0ZYIHBsYXlzLiBEZWZhdWx0IDQwLiAqL1xuICBkZWZhdWx0U2Z4TWluR2FwTXM/OiBudW1iZXI7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHN1cHBseWluZyBhIGZha2UgQXVkaW9Db250ZXh0LiAqL1xuICBjcmVhdGVDb250ZXh0PzogKCkgPT4gQXVkaW9Db250ZXh0O1xuICAvKiogVGVzdCBob29rIGZvciB0aGUgbW9ub3RvbmljIGNsb2NrIChtcykuIERlZmF1bHRzIHRvIGBwZXJmb3JtYW5jZS5ub3dgLiAqL1xuICBub3c/OiAoKSA9PiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5QmdtKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEJnbVBsYXlPcHRpb25zIHtcbiAgbG9vcD86IGJvb2xlYW47XG4gIC8qKiBQZXItdHJhY2sgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBPcHRpb25hbCBmYWRlLWluL291dCBkdXJhdGlvbiBpbiBtcy4gRGVmYXVsdCAwLiAqL1xuICBmYWRlTXM/OiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5U2Z4KCkuICovXG5leHBvcnQgaW50ZXJmYWNlIFNmeFBsYXlPcHRpb25zIHtcbiAgLyoqIFBlci1wbGF5IGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogQmFzZSBwbGF5YmFjayByYXRlLiBEZWZhdWx0IDEuICovXG4gIHJhdGU/OiBudW1iZXI7XG4gIC8qKiBSYW5kb20gXHUwMEIxIHBsYXliYWNrIHJhdGUgc3ByZWFkIChlLmcuIDAuMDggXHUyMTkyIFtyYXRlLTAuMDgsIHJhdGUrMC4wOF0pLiAqL1xuICBqaXR0ZXI/OiBudW1iZXI7XG4gIC8qKiBNaW5pbXVtIG1zIGJldHdlZW4gcGxheXMgb2YgdGhlIHNhbWUga2V5LiBEZWZhdWx0cyB0byBgZGVmYXVsdFNmeE1pbkdhcE1zYC4gKi9cbiAgbWluR2FwTXM/OiBudW1iZXI7XG59XG5cbi8qKiBIYW5kbGUgcmV0dXJuZWQgYnkgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9NYW5hZ2VyIHtcbiAgLyoqIFVubG9ja2VkIEF1ZGlvQ29udGV4dCAobnVsbCBiZWZvcmUgZmlyc3QgdW5sb2NrIG9yIHdoZW4gdW5zdXBwb3J0ZWQpLiAqL1xuICByZWFkb25seSBjb250ZXh0OiBBdWRpb0NvbnRleHQgfCBudWxsO1xuICAvKiogQkdNIGdhaW4gYnVzIGZvciBjdXN0b20gcm91dGluZy4gKi9cbiAgcmVhZG9ubHkgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogU0ZYIGdhaW4gYnVzIGZvciBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocy4gKi9cbiAgcmVhZG9ubHkgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogTGF6aWx5IGNyZWF0ZXMgYW5kIHJlc3VtZXMgdGhlIEF1ZGlvQ29udGV4dDsgc2FmZSB0byBjYWxsIHJlcGVhdGVkbHkuICovXG4gIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+O1xuICAvKiogUHJlbG9hZHMgbmFtZWQgYXVkaW8gVVJMcyBpbiBwYXJhbGxlbDsgbmV2ZXIgcmVqZWN0cyBvbiBtaXNzaW5nIGZpbGVzLiAqL1xuICBsb2FkKFxuICAgIHRyYWNrczogUmVjb3JkPHN0cmluZywgc3RyaW5nIHwgVVJMPixcbiAgKTogUHJvbWlzZTx7bG9hZGVkOiBzdHJpbmdbXTsgZmFpbGVkOiBzdHJpbmdbXX0+O1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBsb29waW5nIEJHTS4gKi9cbiAgcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogQmdtUGxheU9wdGlvbnMpOiB2b2lkO1xuICAvKiogU3RvcHMgYWN0aXZlIEJHTSAod2l0aCBvcHRpb25hbCBmYWRlLW91dCBpbiBtcykuICovXG4gIHN0b3BCZ20oZmFkZU1zPzogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgYSBvbmUtc2hvdCBTRlguICovXG4gIHBsYXlTZngoa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IFNmeFBsYXlPcHRpb25zKTogdm9pZDtcbiAgc2V0TXV0ZWQobXV0ZWQ6IGJvb2xlYW4pOiB2b2lkO1xuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW47XG4gIGlzTXV0ZWQoKTogYm9vbGVhbjtcbiAgc2V0QmdtVm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgc2V0U2Z4Vm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFN0b3BzIGF1ZGlvLCByZW1vdmVzIGdlc3R1cmUgbGlzdGVuZXJzLCBhbmQgY2xvc2VzIHRoZSBBdWRpb0NvbnRleHQuICovXG4gIGRpc3Bvc2UoKTogdm9pZDtcbn1cblxuZnVuY3Rpb24gY2xhbXAwMSh2OiBudW1iZXIpOiBudW1iZXIge1xuICByZXR1cm4gTnVtYmVyLmlzRmluaXRlKHYpID8gTWF0aC5taW4oMSwgTWF0aC5tYXgoMCwgdikpIDogMDtcbn1cblxuYXN5bmMgZnVuY3Rpb24gcmVhZFNhdmVkTXV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8Ym9vbGVhbiB8IG51bGw+IHtcbiAgY29uc3QgdmFsID0gYXdhaXQgbG9hZFN0YXRlPGJvb2xlYW4gfCBudWxsPihrZXksIG51bGwpO1xuICByZXR1cm4gdHlwZW9mIHZhbCA9PT0gJ2Jvb2xlYW4nID8gdmFsIDogbnVsbDtcbn1cblxuZnVuY3Rpb24gd3JpdGVTYXZlZE11dGUoa2V5OiBzdHJpbmcsIG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gIHZvaWQgc2F2ZVN0YXRlKGtleSwgbXV0ZWQpO1xufVxuXG4vKiogQ3JlYXRlcyBhbiBlbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIG1hbmFnZXIgd2l0aCBhdXRvbWF0aWMgZ2VzdHVyZSB1bmxvY2suICovXG5leHBvcnQgZnVuY3Rpb24gY3JlYXRlQXVkaW8ob3B0aW9uczogQXVkaW9PcHRpb25zID0ge30pOiBBdWRpb01hbmFnZXIge1xuICBsZXQgYmdtVm9sdW1lID0gY2xhbXAwMShvcHRpb25zLmJnbVZvbHVtZSA/PyAwLjUpO1xuICBsZXQgc2Z4Vm9sdW1lID0gY2xhbXAwMShvcHRpb25zLnNmeFZvbHVtZSA/PyAwLjgpO1xuICBsZXQgbXV0ZWQgPSBCb29sZWFuKG9wdGlvbnMubXV0ZWQgPz8gZmFsc2UpO1xuICBjb25zdCBtdXRlU3RvcmFnZUtleSA9IG9wdGlvbnMubXV0ZVN0b3JhZ2VLZXk7XG4gIGNvbnN0IGRlZmF1bHRTZnhNaW5HYXBNcyA9IE1hdGgubWF4KDAsIG9wdGlvbnMuZGVmYXVsdFNmeE1pbkdhcE1zID8/IDQwKTtcbiAgY29uc3Qgbm93ID0gb3B0aW9ucy5ub3cgPz8gKCgpID0+IHBlcmZvcm1hbmNlLm5vdygpKTtcblxuICBsZXQgY3R4OiBBdWRpb0NvbnRleHQgfCBudWxsID0gbnVsbDtcbiAgbGV0IG1hc3RlckdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGxldCBtdXRlRXhwbGljaXRseVNldCA9IGZhbHNlO1xuXG4gIGNvbnN0IHJhd0J5dGVzID0gbmV3IE1hcDxzdHJpbmcsIEFycmF5QnVmZmVyPigpO1xuICBjb25zdCBkZWNvZGVkID0gbmV3IE1hcDxzdHJpbmcsIEF1ZGlvQnVmZmVyPigpO1xuICBjb25zdCBwZW5kaW5nTG9hZHMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTx2b2lkPj4oKTtcbiAgY29uc3QgcmVnaXN0ZXJlZEtleXMgPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgY29uc3QgcGVuZGluZ0RlY29kZXMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+PigpO1xuICBjb25zdCBsYXN0U2Z4QXQgPSBuZXcgTWFwPHN0cmluZywgbnVtYmVyPigpO1xuXG4gIGxldCBjdXJyZW50QmdtOiB7XG4gICAga2V5OiBzdHJpbmc7XG4gICAgc291cmNlOiBBdWRpb0J1ZmZlclNvdXJjZU5vZGU7XG4gICAgZ2FpbjogR2Fpbk5vZGU7XG4gIH0gfCBudWxsID0gbnVsbDtcbiAgbGV0IHBlbmRpbmdCZ206IHtrZXk6IHN0cmluZzsgb3B0czogQmdtUGxheU9wdGlvbnN9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBsb2FkaW5nQmdtS2V5OiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdlbmVyYXRpb24gPSAwO1xuXG4gIGlmIChtdXRlU3RvcmFnZUtleSkge1xuICAgIHZvaWQgcmVhZFNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSkudGhlbigoc2F2ZWQpID0+IHtcbiAgICAgIGlmICghZGlzcG9zZWQgJiYgIW11dGVFeHBsaWNpdGx5U2V0ICYmIHNhdmVkICE9PSBudWxsKSB7XG4gICAgICAgIG11dGVkID0gc2F2ZWQ7XG4gICAgICAgIHN5bmNHYWlucygpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gc3luY0dhaW5zKCk6IHZvaWQge1xuICAgIGlmIChtYXN0ZXJHYWluKSBtYXN0ZXJHYWluLmdhaW4udmFsdWUgPSBtdXRlZCA/IDAgOiAxO1xuICAgIGlmIChiZ21HYWluKSBiZ21HYWluLmdhaW4udmFsdWUgPSBiZ21Wb2x1bWU7XG4gICAgaWYgKHNmeEdhaW4pIHNmeEdhaW4uZ2Fpbi52YWx1ZSA9IHNmeFZvbHVtZTtcbiAgfVxuXG4gIGZ1bmN0aW9uIGVuc3VyZUNvbnRleHQoKTogQXVkaW9Db250ZXh0IHwgbnVsbCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBpZiAoY3R4KSByZXR1cm4gY3R4O1xuICAgIGNvbnN0IGN0b3IgPVxuICAgICAgb3B0aW9ucy5jcmVhdGVDb250ZXh0ID8/XG4gICAgICAoKCkgPT4ge1xuICAgICAgICBjb25zdCBBdWRpb0N0eCA9XG4gICAgICAgICAgZ2xvYmFsVGhpcy5BdWRpb0NvbnRleHQgPz9cbiAgICAgICAgICAoZ2xvYmFsVGhpcyBhcyB7d2Via2l0QXVkaW9Db250ZXh0PzogdHlwZW9mIEF1ZGlvQ29udGV4dH0pXG4gICAgICAgICAgICAud2Via2l0QXVkaW9Db250ZXh0O1xuICAgICAgICBpZiAoIUF1ZGlvQ3R4KSB0aHJvdyBuZXcgRXJyb3IoJ0F1ZGlvQ29udGV4dCB1bmF2YWlsYWJsZScpO1xuICAgICAgICByZXR1cm4gbmV3IEF1ZGlvQ3R4KCk7XG4gICAgICB9KTtcbiAgICB0cnkge1xuICAgICAgY3R4ID0gY3RvcigpO1xuICAgICAgbWFzdGVyR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIHNmeEdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgc2Z4R2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgbWFzdGVyR2Fpbi5jb25uZWN0KGN0eC5kZXN0aW5hdGlvbik7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSBjYXRjaCB7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gZmV0Y2hCeXRlcyh1cmw6IHN0cmluZyB8IFVSTCk6IFByb21pc2U8QXJyYXlCdWZmZXIgfCBudWxsPiB7XG4gICAgdHJ5IHtcbiAgICAgIC8vIFBsYWluIHN0cmluZyBmZXRjaCgpIHdvcmtzIGluc2lkZSB0aGUgYmxvYjogcHJldmlldyBpZnJhbWUgYnJpZGdlLlxuICAgICAgY29uc3QgcmVzID0gYXdhaXQgZmV0Y2goU3RyaW5nKHVybCkpO1xuICAgICAgaWYgKCFyZXMub2spIHJldHVybiBudWxsO1xuICAgICAgcmV0dXJuIGF3YWl0IHJlcy5hcnJheUJ1ZmZlcigpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gcmVzb2x2ZUJ1ZmZlcihrZXlPclVybDogc3RyaW5nKTogUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGNvbnN0IGNhY2hlZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoY2FjaGVkKSByZXR1cm4gY2FjaGVkO1xuICAgIGNvbnN0IGluZmxpZ2h0ID0gcGVuZGluZ0RlY29kZXMuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoaW5mbGlnaHQpIHJldHVybiBpbmZsaWdodDtcblxuICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgdHJ5IHtcbiAgICAgICAgY29uc3QgcGVuZGluZ0xvYWQgPSBwZW5kaW5nTG9hZHMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKHBlbmRpbmdMb2FkKSB7XG4gICAgICAgICAgYXdhaXQgcGVuZGluZ0xvYWQ7XG4gICAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBhZnRlckxvYWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgICAgICAgaWYgKGFmdGVyTG9hZCkgcmV0dXJuIGFmdGVyTG9hZDtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuIG51bGw7XG4gICAgICAgIGxldCBieXRlcyA9IHJhd0J5dGVzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmICghYnl0ZXMpIHtcbiAgICAgICAgICBpZiAocmVnaXN0ZXJlZEtleXMuaGFzKGtleU9yVXJsKSkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgZmV0Y2hlZCA9IGF3YWl0IGZldGNoQnl0ZXMoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmICghZmV0Y2hlZCB8fCBkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgYnl0ZXMgPSBmZXRjaGVkO1xuICAgICAgICB9XG4gICAgICAgIC8vIFNsaWNlIHNvIGRlY29kZUF1ZGlvRGF0YSBkZXRhY2hpbmcgdGhlIGJ1ZmZlciBkb2VzIG5vdCBjb3JydXB0IGNhY2hlLlxuICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBhdWRpb0N0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICBkZWNvZGVkLnNldChrZXlPclVybCwgYnVmKTtcbiAgICAgICAgcmV0dXJuIGJ1ZjtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgIH0gZmluYWxseSB7XG4gICAgICAgIHBlbmRpbmdEZWNvZGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICB9XG4gICAgfSkoKTtcbiAgICBwZW5kaW5nRGVjb2Rlcy5zZXQoa2V5T3JVcmwsIHRhc2spO1xuICAgIHJldHVybiB0YXNrO1xuICB9XG5cbiAgZnVuY3Rpb24gc3RvcEJnbShmYWRlTXMgPSAwKTogdm9pZCB7XG4gICAgYmdtR2VuZXJhdGlvbisrO1xuICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgIGlmICghY3VycmVudEJnbSkgcmV0dXJuO1xuICAgIGNvbnN0IGFjdGl2ZSA9IGN1cnJlbnRCZ207XG4gICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgdHJ5IHtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGN0eCAmJiBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uY2FuY2VsU2NoZWR1bGVkVmFsdWVzPy4odCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LihhY3RpdmUuZ2Fpbi5nYWluLnZhbHVlLCB0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCh0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AoKTtcbiAgICAgIH1cbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIFNvdXJjZSBtYXkgYWxyZWFkeSBoYXZlIGVuZGVkLlxuICAgIH1cbiAgfVxuXG4gIGZ1bmN0aW9uIHN0YXJ0QmdtTm93KGtleTogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucywgZ2VuOiBudW1iZXIpOiB2b2lkIHtcbiAgICBsb2FkaW5nQmdtS2V5ID0ga2V5O1xuICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXkpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgaWYgKGdlbiA9PT0gYmdtR2VuZXJhdGlvbiAmJiBsb2FkaW5nQmdtS2V5ID09PSBrZXkpIHtcbiAgICAgICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgICB9XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgZ2VuICE9PSBiZ21HZW5lcmF0aW9uIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhYmdtR2Fpbikge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAoY3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgICBwZW5kaW5nQmdtID0ge2tleSwgb3B0c307XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgY29uc3QgdGFyZ2V0Vm9sID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICBzb3VyY2UubG9vcCA9IG9wdHMubG9vcCA/PyB0cnVlO1xuICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3QoYmdtR2Fpbik7XG4gICAgICBjb25zdCBmYWRlTXMgPSBNYXRoLm1heCgwLCBvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LigwLCB0KTtcbiAgICAgICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKHRhcmdldFZvbCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gdGFyZ2V0Vm9sO1xuICAgICAgfVxuICAgICAgc291cmNlLm9uZW5kZWQgPSAoKSA9PiB7XG4gICAgICAgIGlmIChjdXJyZW50QmdtPy5zb3VyY2UgPT09IHNvdXJjZSkge1xuICAgICAgICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgICAgICB9XG4gICAgICB9O1xuICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICBjdXJyZW50QmdtID0ge2tleSwgc291cmNlLCBnYWlufTtcbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMgPSB7fSk6IHZvaWQge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGlmIChjdXJyZW50QmdtPy5rZXkgPT09IGtleU9yVXJsIHx8IGxvYWRpbmdCZ21LZXkgPT09IGtleU9yVXJsKSByZXR1cm47XG4gICAgc3RvcEJnbShvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICBjb25zdCBnZW4gPSArK2JnbUdlbmVyYXRpb247XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHBlbmRpbmdCZ20gPSB7a2V5OiBrZXlPclVybCwgb3B0c307XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHN0YXJ0QmdtTm93KGtleU9yVXJsLCBvcHRzLCBnZW4pO1xuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gdW5sb2NrKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHgpIHJldHVybjtcbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICB0cnkge1xuICAgICAgICBhd2FpdCBhdWRpb0N0eC5yZXN1bWUoKTtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgfVxuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3J1bm5pbmcnKSB7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgaWYgKHBlbmRpbmdCZ20gJiYgIWRpc3Bvc2VkKSB7XG4gICAgICAgIGNvbnN0IHtrZXksIG9wdHN9ID0gcGVuZGluZ0JnbTtcbiAgICAgICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgICAgIHN0YXJ0QmdtTm93KGtleSwgb3B0cywgYmdtR2VuZXJhdGlvbik7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGlmICh3aW4/LmFkZEV2ZW50TGlzdGVuZXIpIHtcbiAgICBjb25zdCBvbkdlc3R1cmUgPSAoKSA9PiB7XG4gICAgICB2b2lkIHVubG9jaygpO1xuICAgIH07XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gIH1cblxuICByZXR1cm4ge1xuICAgIGdldCBjb250ZXh0KCkge1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9LFxuICAgIGdldCBiZ21HYWluKCkge1xuICAgICAgcmV0dXJuIGJnbUdhaW47XG4gICAgfSxcbiAgICBnZXQgc2Z4R2FpbigpIHtcbiAgICAgIHJldHVybiBzZnhHYWluO1xuICAgIH0sXG4gICAgdW5sb2NrLFxuICAgIGFzeW5jIGxvYWQodHJhY2tzKSB7XG4gICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiB7bG9hZGVkOiBbXSwgZmFpbGVkOiBPYmplY3Qua2V5cyh0cmFja3MpfTtcbiAgICAgIGNvbnN0IGxvYWRlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGNvbnN0IGZhaWxlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgICBPYmplY3QuZW50cmllcyh0cmFja3MpLm1hcCgoW2tleSwgdXJsXSkgPT4ge1xuICAgICAgICAgIHJlZ2lzdGVyZWRLZXlzLmFkZChrZXkpO1xuICAgICAgICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgICAgICAgY29uc3QgYnl0ZXMgPSBhd2FpdCBmZXRjaEJ5dGVzKHVybCk7XG4gICAgICAgICAgICBpZiAoIWJ5dGVzIHx8IGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGlmIChjdHgpIHtcbiAgICAgICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBjdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgICAgICAgICBpZiAoZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIGRlY29kZWQuc2V0KGtleSwgYnVmKTtcbiAgICAgICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfSBjYXRjaCB7XG4gICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHJhd0J5dGVzLnNldChrZXksIGJ5dGVzKTtcbiAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgfSkoKTtcbiAgICAgICAgICBjb25zdCB0cmFja2VkID0gdGFzay5maW5hbGx5KCgpID0+IHtcbiAgICAgICAgICAgIGlmIChwZW5kaW5nTG9hZHMuZ2V0KGtleSkgPT09IHRyYWNrZWQpIHtcbiAgICAgICAgICAgICAgcGVuZGluZ0xvYWRzLmRlbGV0ZShrZXkpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH0pO1xuICAgICAgICAgIHBlbmRpbmdMb2Fkcy5zZXQoa2V5LCB0cmFja2VkKTtcbiAgICAgICAgICByZXR1cm4gdHJhY2tlZDtcbiAgICAgICAgfSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHtsb2FkZWQsIGZhaWxlZH07XG4gICAgfSxcbiAgICBwbGF5QmdtLFxuICAgIHN0b3BCZ20sXG4gICAgcGxheVNmeChrZXlPclVybCwgb3B0cyA9IHt9KSB7XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQpIHJldHVybjtcbiAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcgfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgIGNvbnN0IG1pbkdhcCA9IG9wdHMubWluR2FwTXMgPz8gZGVmYXVsdFNmeE1pbkdhcE1zO1xuICAgICAgY29uc3QgdCA9IG5vdygpO1xuICAgICAgY29uc3QgcHJldiA9IGxhc3RTZnhBdC5nZXQoa2V5T3JVcmwpO1xuICAgICAgaWYgKG1pbkdhcCA+IDAgJiYgcHJldiAhPT0gdW5kZWZpbmVkICYmIHQgLSBwcmV2IDwgbWluR2FwKSByZXR1cm47XG4gICAgICBsYXN0U2Z4QXQuc2V0KGtleU9yVXJsLCB0KTtcblxuICAgICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleU9yVXJsKS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgICBjb25zdCBiYXNlUmF0ZSA9IG9wdHMucmF0ZSA/PyAxO1xuICAgICAgICBjb25zdCBqaXR0ZXIgPSBvcHRzLmppdHRlciA/PyAwO1xuICAgICAgICBpZiAoc291cmNlLnBsYXliYWNrUmF0ZSkge1xuICAgICAgICAgIHNvdXJjZS5wbGF5YmFja1JhdGUudmFsdWUgPVxuICAgICAgICAgICAgaml0dGVyID4gMFxuICAgICAgICAgICAgICA/IE1hdGgubWF4KDAuMjUsIGJhc2VSYXRlICsgKE1hdGgucmFuZG9tKCkgKiAyIC0gMSkgKiBqaXR0ZXIpXG4gICAgICAgICAgICAgIDogYmFzZVJhdGU7XG4gICAgICAgIH1cbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICAgIGdhaW4uY29ubmVjdChzZnhHYWluKTtcbiAgICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICB9KTtcbiAgICB9LFxuICAgIHNldE11dGVkKG5leHQpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gQm9vbGVhbihuZXh0KTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgIH0sXG4gICAgdG9nZ2xlTXV0ZSgpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gIW11dGVkO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgICByZXR1cm4gbXV0ZWQ7XG4gICAgfSxcbiAgICBpc011dGVkOiAoKSA9PiBtdXRlZCxcbiAgICBzZXRCZ21Wb2x1bWUodm9sdW1lKSB7XG4gICAgICBiZ21Wb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIHNldFNmeFZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIHNmeFZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgZGlzcG9zZSgpIHtcbiAgICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICAgIHN0b3BCZ20oKTtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBjb25zdCB0b0Nsb3NlID0gY3R4O1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIG1hc3RlckdhaW4gPSBudWxsO1xuICAgICAgYmdtR2FpbiA9IG51bGw7XG4gICAgICBzZnhHYWluID0gbnVsbDtcbiAgICAgIHZvaWQgdG9DbG9zZT8uY2xvc2U/LigpLmNhdGNoKCgpID0+IHt9KTtcbiAgICB9LFxuICB9O1xufVxuIiwgImltcG9ydCB7IGNyZWF0ZUF1ZGlvLCB0eXBlIEF1ZGlvTWFuYWdlciB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvYXVkaW8nO1xuXG5leHBvcnQgY2xhc3MgQ2FyZGlhY0F1ZGlvIHtcbiAgcHJpdmF0ZSBtZ3I6IEF1ZGlvTWFuYWdlcjtcbiAgcHJpdmF0ZSBiZ21Mb2FkZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBiZ21TdGFydGVkID0gZmFsc2U7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgdGhpcy5tZ3IgPSBjcmVhdGVBdWRpbyh7XG4gICAgICBiZ21Wb2x1bWU6IDAuMzIsXG4gICAgICBzZnhWb2x1bWU6IDAuNzIsXG4gICAgICBtdXRlU3RvcmFnZUtleTogJ2R1YWxfbG9vcF9wYWNlbWFrZXJfbXV0ZScsXG4gICAgICBkZWZhdWx0U2Z4TWluR2FwTXM6IDM1LFxuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIGFzeW5jIHByZWxvYWQoKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IHJlcyA9IGF3YWl0IHRoaXMubWdyLmxvYWQoeyBiZ206ICdhc3NldHMvYXVkaW8vYmdtX3B1bHNlLm1wMycgfSk7XG4gICAgICB0aGlzLmJnbUxvYWRlZCA9IHJlcy5sb2FkZWQuaW5jbHVkZXMoJ2JnbScpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgdGhpcy5iZ21Mb2FkZWQgPSBmYWxzZTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgdW5sb2NrQW5kU3RhcnRCZ20oKTogdm9pZCB7XG4gICAgdGhpcy5tZ3IudW5sb2NrKCk7XG4gICAgaWYgKHRoaXMuYmdtTG9hZGVkICYmICF0aGlzLmJnbVN0YXJ0ZWQpIHtcbiAgICAgIHRoaXMuYmdtU3RhcnRlZCA9IHRydWU7XG4gICAgICB0aGlzLm1nci5wbGF5QmdtKCdiZ20nLCB7IGxvb3A6IHRydWUsIHZvbHVtZTogMC4zNCwgZmFkZU1zOiA2MDAgfSk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHRvZ2dsZU11dGUoKTogYm9vbGVhbiB7XG4gICAgdGhpcy5tZ3IudW5sb2NrKCk7XG4gICAgdGhpcy5tZ3IudG9nZ2xlTXV0ZSgpO1xuICAgIHJldHVybiB0aGlzLm1nci5pc011dGVkKCk7XG4gIH1cblxuICBwdWJsaWMgaXNNdXRlZCgpOiBib29sZWFuIHtcbiAgICByZXR1cm4gdGhpcy5tZ3IuaXNNdXRlZCgpO1xuICB9XG5cbiAgcHJpdmF0ZSBnZXRCdXMoKTogeyBjdHg6IEF1ZGlvQ29udGV4dDsgb3V0OiBHYWluTm9kZSB9IHwgbnVsbCB7XG4gICAgaWYgKHRoaXMubWdyLmlzTXV0ZWQoKSkgcmV0dXJuIG51bGw7XG4gICAgY29uc3QgY3R4ID0gdGhpcy5tZ3IuY29udGV4dDtcbiAgICBjb25zdCBvdXQgPSB0aGlzLm1nci5zZnhHYWluO1xuICAgIGlmICghY3R4IHx8ICFvdXQpIHJldHVybiBudWxsO1xuICAgIGlmIChjdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICBjdHgucmVzdW1lKCkuY2F0Y2goKCkgPT4ge30pO1xuICAgIH1cbiAgICByZXR1cm4geyBjdHgsIG91dCB9O1xuICB9XG5cbiAgLyoqIFNBIE5vZGU6IGNyaXNwIGVsZWN0cmljYWwgYmlvLXB1bHNlICsgc29mdCBhdHJpYWwgXCJsdWJcIiAqL1xuICBwdWJsaWMgcGxheVNBKHBlcmZlY3Q6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICBjb25zdCBidXMgPSB0aGlzLmdldEJ1cygpO1xuICAgIGlmICghYnVzKSByZXR1cm47XG4gICAgY29uc3QgeyBjdHgsIG91dCB9ID0gYnVzO1xuICAgIGNvbnN0IG5vdyA9IGN0eC5jdXJyZW50VGltZTtcblxuICAgIC8vIEVsZWN0cmljIGltcHVsc2UgY2hpcnBcbiAgICBjb25zdCBvc2MgPSBjdHguY3JlYXRlT3NjaWxsYXRvcigpO1xuICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgIG9zYy50eXBlID0gJ3RyaWFuZ2xlJztcbiAgICBvc2MuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKHBlcmZlY3QgPyA2NjAgOiA1NDAsIG5vdyk7XG4gICAgb3NjLmZyZXF1ZW5jeS5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKHBlcmZlY3QgPyA5ODAgOiA3MjAsIG5vdyArIDAuMDY1KTtcbiAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWUoMC4wMDEsIG5vdyk7XG4gICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKHBlcmZlY3QgPyAwLjIyIDogMC4xNiwgbm93ICsgMC4wMSk7XG4gICAgZ2Fpbi5nYWluLmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMC4wMDEsIG5vdyArIDAuMDkpO1xuICAgIG9zYy5jb25uZWN0KGdhaW4pO1xuICAgIGdhaW4uY29ubmVjdChvdXQpO1xuICAgIG9zYy5zdGFydChub3cpO1xuICAgIG9zYy5zdG9wKG5vdyArIDAuMSk7XG5cbiAgICAvLyBTb2Z0IGF0cmlhbCBcImx1YlwiIGxvdyB0aHVtcFxuICAgIGNvbnN0IHRodW1wID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICBjb25zdCB0R2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgdGh1bXAudHlwZSA9ICdzaW5lJztcbiAgICB0aHVtcC5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoMTE4LCBub3cpO1xuICAgIHRodW1wLmZyZXF1ZW5jeS5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDUyLCBub3cgKyAwLjExKTtcbiAgICB0R2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lKDAuMjgsIG5vdyk7XG4gICAgdEdhaW4uZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAxLCBub3cgKyAwLjEyKTtcbiAgICB0aHVtcC5jb25uZWN0KHRHYWluKTtcbiAgICB0R2Fpbi5jb25uZWN0KG91dCk7XG4gICAgdGh1bXAuc3RhcnQobm93KTtcbiAgICB0aHVtcC5zdG9wKG5vdyArIDAuMTMpO1xuICB9XG5cbiAgLyoqIEFWIE5vZGU6IG11c2N1bGFyIHZlbnRyaWN1bGFyIFwiZHViXCIgKyBjcmlzcCBvbmUtd2F5IHZhbHZlIHNuYXAgKi9cbiAgcHVibGljIHBsYXlBVihwZXJmZWN0OiBib29sZWFuKTogdm9pZCB7XG4gICAgY29uc3QgYnVzID0gdGhpcy5nZXRCdXMoKTtcbiAgICBpZiAoIWJ1cykgcmV0dXJuO1xuICAgIGNvbnN0IHsgY3R4LCBvdXQgfSA9IGJ1cztcbiAgICBjb25zdCBub3cgPSBjdHguY3VycmVudFRpbWU7XG5cbiAgICAvLyBEZWVwIG11c2N1bGFyIHZlbnRyaWN1bGFyIHRodW1wXG4gICAgY29uc3QgYmFzcyA9IGN0eC5jcmVhdGVPc2NpbGxhdG9yKCk7XG4gICAgY29uc3QgYkdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgIGJhc3MudHlwZSA9ICdzaW5lJztcbiAgICBiYXNzLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZShwZXJmZWN0ID8gMTQ4IDogMTMyLCBub3cpO1xuICAgIGJhc3MuZnJlcXVlbmN5LmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoNDIsIG5vdyArIDAuMTYpO1xuICAgIGJHYWluLmdhaW4uc2V0VmFsdWVBdFRpbWUocGVyZmVjdCA/IDAuNDIgOiAwLjMyLCBub3cpO1xuICAgIGJHYWluLmdhaW4uZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgwLjAwMSwgbm93ICsgMC4xNyk7XG4gICAgYmFzcy5jb25uZWN0KGJHYWluKTtcbiAgICBiR2Fpbi5jb25uZWN0KG91dCk7XG4gICAgYmFzcy5zdGFydChub3cpO1xuICAgIGJhc3Muc3RvcChub3cgKyAwLjE4KTtcblxuICAgIC8vIFZhbHZlIHNuYXAgY2xpY2tcbiAgICBjb25zdCBjbGljayA9IGN0eC5jcmVhdGVPc2NpbGxhdG9yKCk7XG4gICAgY29uc3QgY0dhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgIGNsaWNrLnR5cGUgPSAnc3F1YXJlJztcbiAgICBjbGljay5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUocGVyZmVjdCA/IDEyNDAgOiA5NDAsIG5vdyArIDAuMDE1KTtcbiAgICBjbGljay5mcmVxdWVuY3kuZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgzMjAsIG5vdyArIDAuMDU1KTtcbiAgICBjR2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lKDAuMDAxLCBub3cpO1xuICAgIGNHYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUocGVyZmVjdCA/IDAuMTQgOiAwLjEsIG5vdyArIDAuMDE4KTtcbiAgICBjR2Fpbi5nYWluLmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMC4wMDEsIG5vdyArIDAuMDYpO1xuICAgIGNsaWNrLmNvbm5lY3QoY0dhaW4pO1xuICAgIGNHYWluLmNvbm5lY3Qob3V0KTtcbiAgICBjbGljay5zdGFydChub3cpO1xuICAgIGNsaWNrLnN0b3Aobm93ICsgMC4wNyk7XG4gIH1cblxuICAvKiogQmFja2Zsb3cgd2FybmluZyBidXp6ICovXG4gIHB1YmxpYyBwbGF5QmFja2Zsb3coKTogdm9pZCB7XG4gICAgY29uc3QgYnVzID0gdGhpcy5nZXRCdXMoKTtcbiAgICBpZiAoIWJ1cykgcmV0dXJuO1xuICAgIGNvbnN0IHsgY3R4LCBvdXQgfSA9IGJ1cztcbiAgICBjb25zdCBub3cgPSBjdHguY3VycmVudFRpbWU7XG5cbiAgICBjb25zdCBvc2MgPSBjdHguY3JlYXRlT3NjaWxsYXRvcigpO1xuICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgIG9zYy50eXBlID0gJ3Nhd3Rvb3RoJztcbiAgICBvc2MuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKDE2NSwgbm93KTtcbiAgICBvc2MuZnJlcXVlbmN5LmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDExMiwgbm93ICsgMC4yMik7XG5cbiAgICBjb25zdCBmaWx0ZXIgPSBjdHguY3JlYXRlQmlxdWFkRmlsdGVyKCk7XG4gICAgZmlsdGVyLnR5cGUgPSAnbG93cGFzcyc7XG4gICAgZmlsdGVyLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZSg1ODAsIG5vdyk7XG5cbiAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWUoMC4wMDEsIG5vdyk7XG4gICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAuMjQsIG5vdyArIDAuMDIpO1xuICAgIGdhaW4uZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAxLCBub3cgKyAwLjI0KTtcblxuICAgIG9zYy5jb25uZWN0KGZpbHRlcik7XG4gICAgZmlsdGVyLmNvbm5lY3QoZ2Fpbik7XG4gICAgZ2Fpbi5jb25uZWN0KG91dCk7XG4gICAgb3NjLnN0YXJ0KG5vdyk7XG4gICAgb3NjLnN0b3Aobm93ICsgMC4yNSk7XG4gIH1cblxuICAvKiogRWN0b3BpYyBmaWJyaWxsYXRpb24gc3RhdGljIGFsZXJ0ICovXG4gIHB1YmxpYyBwbGF5RmliQWxlcnQoKTogdm9pZCB7XG4gICAgY29uc3QgYnVzID0gdGhpcy5nZXRCdXMoKTtcbiAgICBpZiAoIWJ1cykgcmV0dXJuO1xuICAgIGNvbnN0IHsgY3R4LCBvdXQgfSA9IGJ1cztcbiAgICBjb25zdCBub3cgPSBjdHguY3VycmVudFRpbWU7XG5cbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDI7IGkrKykge1xuICAgICAgY29uc3QgdCA9IG5vdyArIGkgKiAwLjA2O1xuICAgICAgY29uc3Qgb3NjID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgb3NjLnR5cGUgPSAnc3F1YXJlJztcbiAgICAgIG9zYy5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoODgwICsgaSAqIDMyMCwgdCk7XG4gICAgICBvc2MuZnJlcXVlbmN5LmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMTQ4MCwgdCArIDAuMDQ1KTtcbiAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZSgwLjExLCB0KTtcbiAgICAgIGdhaW4uZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAxLCB0ICsgMC4wNSk7XG4gICAgICBvc2MuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChvdXQpO1xuICAgICAgb3NjLnN0YXJ0KHQpO1xuICAgICAgb3NjLnN0b3AodCArIDAuMDU1KTtcbiAgICB9XG4gIH1cblxuICAvKiogRmlicmlsbGF0aW9uIHB1bHNlIHN0YWJpbGl6ZWQgY2hpbWUgKi9cbiAgcHVibGljIHBsYXlGaWJDbGVhcigpOiB2b2lkIHtcbiAgICBjb25zdCBidXMgPSB0aGlzLmdldEJ1cygpO1xuICAgIGlmICghYnVzKSByZXR1cm47XG4gICAgY29uc3QgeyBjdHgsIG91dCB9ID0gYnVzO1xuICAgIGNvbnN0IG5vdyA9IGN0eC5jdXJyZW50VGltZTtcblxuICAgIGNvbnN0IG5vdGVzID0gWzU4Ny4zMywgODgwLCAxMTc0LjY2XTtcbiAgICBub3Rlcy5mb3JFYWNoKChmcmVxLCBpZHgpID0+IHtcbiAgICAgIGNvbnN0IHQgPSBub3cgKyBpZHggKiAwLjAzNTtcbiAgICAgIGNvbnN0IG9zYyA9IGN0eC5jcmVhdGVPc2NpbGxhdG9yKCk7XG4gICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIG9zYy50eXBlID0gJ3NpbmUnO1xuICAgICAgb3NjLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZShmcmVxLCB0KTtcbiAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZSgwLjE2LCB0KTtcbiAgICAgIGdhaW4uZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAxLCB0ICsgMC4xNCk7XG4gICAgICBvc2MuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChvdXQpO1xuICAgICAgb3NjLnN0YXJ0KHQpO1xuICAgICAgb3NjLnN0b3AodCArIDAuMTUpO1xuICAgIH0pO1xuICB9XG5cbiAgLyoqIFBoYXNlIHRyYW5zaXRpb24gLyBTcHJpbnQgc3VyZ2UgY2hpbWUgKi9cbiAgcHVibGljIHBsYXlQaGFzZUNoaW1lKCk6IHZvaWQge1xuICAgIGNvbnN0IGJ1cyA9IHRoaXMuZ2V0QnVzKCk7XG4gICAgaWYgKCFidXMpIHJldHVybjtcbiAgICBjb25zdCB7IGN0eCwgb3V0IH0gPSBidXM7XG4gICAgY29uc3Qgbm93ID0gY3R4LmN1cnJlbnRUaW1lO1xuXG4gICAgY29uc3Qgbm90ZXMgPSBbNDQwLCA1NTQuMzcsIDY1OS4yNSwgODgwXTtcbiAgICBub3Rlcy5mb3JFYWNoKChmcmVxLCBpZHgpID0+IHtcbiAgICAgIGNvbnN0IHQgPSBub3cgKyBpZHggKiAwLjA1NTtcbiAgICAgIGNvbnN0IG9zYyA9IGN0eC5jcmVhdGVPc2NpbGxhdG9yKCk7XG4gICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIG9zYy50eXBlID0gJ3RyaWFuZ2xlJztcbiAgICAgIG9zYy5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoZnJlcSwgdCk7XG4gICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWUoMC4xNCwgdCk7XG4gICAgICBnYWluLmdhaW4uZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgwLjAwMSwgdCArIDAuMjIpO1xuICAgICAgb3NjLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3Qob3V0KTtcbiAgICAgIG9zYy5zdGFydCh0KTtcbiAgICAgIG9zYy5zdG9wKHQgKyAwLjI0KTtcbiAgICB9KTtcbiAgfVxuXG4gIC8qKiBGbGF0bGluZSBnYW1lIG92ZXIgdG9uZSAqL1xuICBwdWJsaWMgcGxheUdhbWVPdmVyKCk6IHZvaWQge1xuICAgIGNvbnN0IGJ1cyA9IHRoaXMuZ2V0QnVzKCk7XG4gICAgaWYgKCFidXMpIHJldHVybjtcbiAgICBjb25zdCB7IGN0eCwgb3V0IH0gPSBidXM7XG4gICAgY29uc3Qgbm93ID0gY3R4LmN1cnJlbnRUaW1lO1xuXG4gICAgY29uc3Qgb3NjID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICBvc2MudHlwZSA9ICdzaW5lJztcbiAgICBvc2MuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKDQyMCwgbm93KTtcbiAgICBvc2MuZnJlcXVlbmN5LmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDIyMCwgbm93ICsgMC41NSk7XG4gICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lKDAuMjIsIG5vdyk7XG4gICAgZ2Fpbi5nYWluLmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMC4wMDEsIG5vdyArIDAuNjUpO1xuICAgIG9zYy5jb25uZWN0KGdhaW4pO1xuICAgIGdhaW4uY29ubmVjdChvdXQpO1xuICAgIG9zYy5zdGFydChub3cpO1xuICAgIG9zYy5zdG9wKG5vdyArIDAuNjgpO1xuICB9XG59XG4iLCAiaW1wb3J0IHR5cGUgeyBDYXJkaWFjU2ltIH0gZnJvbSAnLi9zaW11bGF0aW9uJztcblxuZXhwb3J0IGludGVyZmFjZSBIdWRDYWxsYmFja3Mge1xuICBvblBsYXk6ICgpID0+IHZvaWQ7XG4gIG9uUmVzdGFydDogKCkgPT4gdm9pZDtcbiAgb25TQTogKCkgPT4gdm9pZDtcbiAgb25BVjogKCkgPT4gdm9pZDtcbiAgb25GaWI6ICgpID0+IHZvaWQ7XG4gIG9uVG9nZ2xlTXV0ZTogKCkgPT4gYm9vbGVhbjtcbn1cblxuZXhwb3J0IGNsYXNzIEh1ZENvbnRyb2xsZXIge1xuICBwcml2YXRlIGh1ZExheWVyOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSB0aXRsZU92ZXJsYXk6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGdhbWVvdmVyT3ZlcmxheTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuUGxheTogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuUmVzdGFydDogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuU0E6IEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGJ0bkFWOiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5GaWI6IEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGJ0bk11dGU6IEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIHByaXZhdGUgc3RhbWluYVZhbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgc3RhbWluYUZpbGw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHBoYXNlQmFkZ2U6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGJwbUFjdHVhbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgYnBtVGFyZ2V0OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBzdHJva2VWb2w6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHNjb3JlRWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHN0cmVha0VsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBhbGVydEJhbm5lcjogSFRNTEVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBnb1Njb3JlOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBnb0Jlc3Q6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGdvU3RyZWFrOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBnb1JlYXNvbjogSFRNTEVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBzYVN1YjogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgYXZTdWI6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGZpYlN1YjogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgY29udHJvbEhpbnQ6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGxlZ2VuZFNhQ29weTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgbGVnZW5kQXZDb3B5OiBIVE1MRWxlbWVudDtcblxuICBwcml2YXRlIGxhc3RTY3JlZW46IHN0cmluZyA9ICcnO1xuXG4gIGNvbnN0cnVjdG9yKHByaXZhdGUgY2FsbGJhY2tzOiBIdWRDYWxsYmFja3MpIHtcbiAgICB0aGlzLmh1ZExheWVyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1sYXllcicpITtcbiAgICB0aGlzLnRpdGxlT3ZlcmxheSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0aXRsZS1vdmVybGF5JykhO1xuICAgIHRoaXMuZ2FtZW92ZXJPdmVybGF5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2dhbWVvdmVyLW92ZXJsYXknKSE7XG4gICAgdGhpcy5idG5QbGF5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1wbGF5JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gICAgdGhpcy5idG5SZXN0YXJ0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1yZXN0YXJ0JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gICAgdGhpcy5idG5TQSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tc2EnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgICB0aGlzLmJ0bkFWID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1hdicpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICAgIHRoaXMuYnRuRmliID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1maWInKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgICB0aGlzLmJ0bk11dGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLW11dGUnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcblxuICAgIHRoaXMuc3RhbWluYVZhbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtc3RhbWluYS12YWwnKSE7XG4gICAgdGhpcy5zdGFtaW5hRmlsbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtc3RhbWluYS1maWxsJykhO1xuICAgIHRoaXMucGhhc2VCYWRnZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtcGhhc2UtYmFkZ2UnKSE7XG4gICAgdGhpcy5icG1BY3R1YWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWJwbS1hY3R1YWwnKSE7XG4gICAgdGhpcy5icG1UYXJnZXQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWJwbS10YXJnZXQnKSE7XG4gICAgdGhpcy5zdHJva2VWb2wgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXN0cm9rZS12b2wnKSE7XG4gICAgdGhpcy5zY29yZUVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1zY29yZScpITtcbiAgICB0aGlzLnN0cmVha0VsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1zdHJlYWsnKSE7XG4gICAgdGhpcy5hbGVydEJhbm5lciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdhbGVydC1iYW5uZXInKSE7XG5cbiAgICB0aGlzLmdvU2NvcmUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZ28tc2NvcmUnKSE7XG4gICAgdGhpcy5nb0Jlc3QgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZ28tYmVzdCcpITtcbiAgICB0aGlzLmdvU3RyZWFrID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2dvLXN0cmVhaycpITtcbiAgICB0aGlzLmdvUmVhc29uID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2dhbWVvdmVyLXJlYXNvbicpITtcblxuICAgIHRoaXMuc2FTdWIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc2Etc3ViJykhO1xuICAgIHRoaXMuYXZTdWIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYXYtc3ViJykhO1xuICAgIHRoaXMuZmliU3ViID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2ZpYi1zdWInKSE7XG4gICAgdGhpcy5jb250cm9sSGludCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjb250cm9sLWhpbnQnKSE7XG4gICAgdGhpcy5sZWdlbmRTYUNvcHkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbGVnZW5kLXNhLWNvcHknKSE7XG4gICAgdGhpcy5sZWdlbmRBdkNvcHkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbGVnZW5kLWF2LWNvcHknKSE7XG5cbiAgICB0aGlzLmFwcGx5RGV2aWNlQ29weSgpO1xuICAgIHRoaXMuYmluZEV2ZW50cygpO1xuICB9XG5cbiAgcHJpdmF0ZSBhcHBseURldmljZUNvcHkoKTogdm9pZCB7XG4gICAgY29uc3QgaXNUb3VjaCA9XG4gICAgICB0eXBlb2Ygd2luZG93ICE9PSAndW5kZWZpbmVkJyAmJlxuICAgICAgd2luZG93Lm1hdGNoTWVkaWEgJiZcbiAgICAgIHdpbmRvdy5tYXRjaE1lZGlhKCcocG9pbnRlcjogY29hcnNlKScpLm1hdGNoZXM7XG4gICAgaWYgKGlzVG91Y2gpIHtcbiAgICAgIHRoaXMuc2FTdWIudGV4dENvbnRlbnQgPSAnVEFQIFx1MDBCNyBBVFJJQSc7XG4gICAgICB0aGlzLmF2U3ViLnRleHRDb250ZW50ID0gJ1RBUCBcdTAwQjcgVkVOVFJJQ0xFUyc7XG4gICAgICB0aGlzLmZpYlN1Yi50ZXh0Q29udGVudCA9ICdUQVAgU1BBUksnO1xuICAgICAgdGhpcy5jb250cm9sSGludC50ZXh0Q29udGVudCA9ICdUYXAgU0EgdGhlbiBBViBOb2RlIGluIHJoeXRobSBcdTAwQjcgVGFwIGVycmF0aWMgc3BhcmtzJztcbiAgICAgIHRoaXMubGVnZW5kU2FDb3B5LnRleHRDb250ZW50ID0gJ1RhcCBTQSBOb2RlIGFzIHRoZSBjeWFuIHRpbWluZyByaW5nIGNvbnZlcmdlcy4nO1xuICAgICAgdGhpcy5sZWdlbmRBdkNvcHkudGV4dENvbnRlbnQgPSAnRm9sbG93IGJ5IHRhcHBpbmcgQVYgTm9kZSBvbiB0aGUgY3JpbXNvbiByaW5nLic7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBiaW5kRXZlbnRzKCk6IHZvaWQge1xuICAgIHRoaXMuYnRuUGxheS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsIChlKSA9PiB7XG4gICAgICBlLnN0b3BQcm9wYWdhdGlvbigpO1xuICAgICAgdGhpcy5jYWxsYmFja3Mub25QbGF5KCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0blJlc3RhcnQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoZSkgPT4ge1xuICAgICAgZS5zdG9wUHJvcGFnYXRpb24oKTtcbiAgICAgIHRoaXMuY2FsbGJhY2tzLm9uUmVzdGFydCgpO1xuICAgIH0pO1xuXG4gICAgLy8gVXNlIHBvaW50ZXJkb3duIGZvciB6ZXJvLWxhdGVuY3kgcmh5dGhtIHJlc3BvbnNlIG9uIGJvdGggbW91c2UgJiB0b3VjaFxuICAgIHRoaXMuYnRuU0EuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCAoZSkgPT4ge1xuICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgZS5zdG9wUHJvcGFnYXRpb24oKTtcbiAgICAgIHRoaXMuZmxhc2hQYWQodGhpcy5idG5TQSk7XG4gICAgICB0aGlzLmNhbGxiYWNrcy5vblNBKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0bkFWLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgKGUpID0+IHtcbiAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgIGUuc3RvcFByb3BhZ2F0aW9uKCk7XG4gICAgICB0aGlzLmZsYXNoUGFkKHRoaXMuYnRuQVYpO1xuICAgICAgdGhpcy5jYWxsYmFja3Mub25BVigpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5GaWIuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCAoZSkgPT4ge1xuICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgZS5zdG9wUHJvcGFnYXRpb24oKTtcbiAgICAgIHRoaXMuZmxhc2hQYWQodGhpcy5idG5GaWIpO1xuICAgICAgdGhpcy5jYWxsYmFja3Mub25GaWIoKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuTXV0ZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsIChlKSA9PiB7XG4gICAgICBlLnN0b3BQcm9wYWdhdGlvbigpO1xuICAgICAgY29uc3QgbXV0ZWQgPSB0aGlzLmNhbGxiYWNrcy5vblRvZ2dsZU11dGUoKTtcbiAgICAgIHRoaXMuc2V0TXV0ZWRWaXN1YWwobXV0ZWQpO1xuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIHNldFJlYWR5KG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy5idG5QbGF5LmRpc2FibGVkID0gZmFsc2U7XG4gICAgdGhpcy5idG5QbGF5LnRleHRDb250ZW50ID0gJ1NUQVJUIFBBQ0VNQUtFUic7XG4gICAgdGhpcy5zZXRNdXRlZFZpc3VhbChtdXRlZCk7XG4gIH1cblxuICBwdWJsaWMgc2V0TXV0ZWRWaXN1YWwobXV0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLmJ0bk11dGUudGV4dENvbnRlbnQgPSBtdXRlZCA/ICdNVVRFRCcgOiAnU0ZYIE9OJztcbiAgICB0aGlzLmJ0bk11dGUuc3R5bGUuYm9yZGVyQ29sb3IgPSBtdXRlZFxuICAgICAgPyAncmdiYSgyNDgsIDExMywgMTEzLCAwLjUpJ1xuICAgICAgOiAncmdiYSg5NiwgMTY1LCAyNTAsIDAuMzUpJztcbiAgfVxuXG4gIHB1YmxpYyBmbGFzaFNBKCk6IHZvaWQge1xuICAgIHRoaXMuZmxhc2hQYWQodGhpcy5idG5TQSk7XG4gIH1cblxuICBwdWJsaWMgZmxhc2hBVigpOiB2b2lkIHtcbiAgICB0aGlzLmZsYXNoUGFkKHRoaXMuYnRuQVYpO1xuICB9XG5cbiAgcHJpdmF0ZSBmbGFzaFBhZChlbDogSFRNTEVsZW1lbnQpOiB2b2lkIHtcbiAgICBlbC5jbGFzc0xpc3QuYWRkKCdwcmVzc2VkJyk7XG4gICAgd2luZG93LnNldFRpbWVvdXQoKCkgPT4gZWwuY2xhc3NMaXN0LnJlbW92ZSgncHJlc3NlZCcpLCAxMTApO1xuICB9XG5cbiAgcHVibGljIHN5bmMoc2ltOiBDYXJkaWFjU2ltKTogdm9pZCB7XG4gICAgaWYgKHNpbS5zY3JlZW4gIT09IHRoaXMubGFzdFNjcmVlbikge1xuICAgICAgdGhpcy5sYXN0U2NyZWVuID0gc2ltLnNjcmVlbjtcbiAgICAgIHRoaXMudGl0bGVPdmVybGF5LmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsIHNpbS5zY3JlZW4gIT09ICd0aXRsZScpO1xuICAgICAgdGhpcy5odWRMYXllci5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCBzaW0uc2NyZWVuICE9PSAncGxheWluZycpO1xuICAgICAgdGhpcy5nYW1lb3Zlck92ZXJsYXkuY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgc2ltLnNjcmVlbiAhPT0gJ2dhbWVvdmVyJyk7XG5cbiAgICAgIGlmIChzaW0uc2NyZWVuID09PSAnZ2FtZW92ZXInKSB7XG4gICAgICAgIHRoaXMuZ29TY29yZS50ZXh0Q29udGVudCA9IFN0cmluZyhzaW0uc2NvcmUpO1xuICAgICAgICB0aGlzLmdvQmVzdC50ZXh0Q29udGVudCA9IFN0cmluZyhzaW0uaGlnaFNjb3JlKTtcbiAgICAgICAgdGhpcy5nb1N0cmVhay50ZXh0Q29udGVudCA9IFN0cmluZyhzaW0uYmVzdFN0cmVhayk7XG4gICAgICAgIHRoaXMuZ29SZWFzb24udGV4dENvbnRlbnQgPSBzaW0uZ2FtZU92ZXJSZWFzb247XG4gICAgICB9XG4gICAgfVxuXG4gICAgaWYgKHNpbS5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuXG4gICAgY29uc3Qgc3RhbSA9IE1hdGgucm91bmQoc2ltLnN0YW1pbmEpO1xuICAgIHRoaXMuc3RhbWluYVZhbC50ZXh0Q29udGVudCA9IGAke3N0YW19JWA7XG4gICAgdGhpcy5zdGFtaW5hRmlsbC5zdHlsZS53aWR0aCA9IGAke01hdGgubWF4KDAsIE1hdGgubWluKDEwMCwgc2ltLnN0YW1pbmEpKX0lYDtcblxuICAgIGNvbnN0IHBoYXNlID0gc2ltLmN1cnJlbnRQaGFzZTtcbiAgICBjb25zdCBjeWNsZVRhZyA9IHNpbS5jeWNsZU51bWJlciA+IDEgPyBgIFx1MDBCNyBDJHtzaW0uY3ljbGVOdW1iZXJ9YCA6ICcnO1xuICAgIHRoaXMucGhhc2VCYWRnZS50ZXh0Q29udGVudCA9IGAke3BoYXNlLmxhYmVsfSR7Y3ljbGVUYWd9YDtcbiAgICB0aGlzLnBoYXNlQmFkZ2UuY2xhc3NMaXN0LnRvZ2dsZSgncmFtcCcsIHBoYXNlLmlzUmFtcCk7XG4gICAgdGhpcy5waGFzZUJhZGdlLmNsYXNzTGlzdC50b2dnbGUoJ3NwcmludCcsIHBoYXNlLmhhc0ZpYnJpbGxhdGlvbik7XG5cbiAgICB0aGlzLmJwbUFjdHVhbC50ZXh0Q29udGVudCA9IFN0cmluZyhNYXRoLnJvdW5kKHNpbS5hY3R1YWxCcG0pKTtcbiAgICB0aGlzLmJwbVRhcmdldC50ZXh0Q29udGVudCA9IFN0cmluZyhNYXRoLnJvdW5kKHNpbS50YXJnZXRCcG0pKTtcbiAgICB0aGlzLnN0cm9rZVZvbC50ZXh0Q29udGVudCA9IGAke01hdGgucm91bmQoc2ltLnN0cm9rZVZvbHVtZSl9bUxgO1xuXG4gICAgdGhpcy5zY29yZUVsLnRleHRDb250ZW50ID0gU3RyaW5nKHNpbS5zY29yZSk7XG4gICAgdGhpcy5zdHJlYWtFbC50ZXh0Q29udGVudCA9IGBTVFJFQUsgJHtzaW0uc3RyZWFrfWA7XG5cbiAgICAvLyBDdWUgaGlnaGxpZ2h0IG9uIFNBIC8gQVYgYnV0dG9ucyByaWdodCB3aGVuIHRoZWlyIHRpbWluZyB3aW5kb3cgaXMgYWN0aXZlXG4gICAgdGhpcy5idG5TQS5jbGFzc0xpc3QudG9nZ2xlKCdjdWUnLCBzaW0uZ2V0U2FBcHByb2FjaCgpID4gMC43MiAmJiAhc2ltLnNhRmlyZWRUaGlzQ3ljbGUpO1xuICAgIHRoaXMuYnRuQVYuY2xhc3NMaXN0LnRvZ2dsZSgnY3VlJywgc2ltLmdldEF2QXBwcm9hY2goKSA+IDAuNzIgJiYgIXNpbS5hdkZpcmVkVGhpc0N5Y2xlKTtcbiAgICB0aGlzLmJ0bkZpYi5jbGFzc0xpc3QudG9nZ2xlKCdhY3RpdmUnLCBzaW0uZmliU3BhcmtzLmxlbmd0aCA+IDApO1xuXG4gICAgLy8gQ29udGV4dHVhbCBhbGVydCBiYW5uZXJcbiAgICBpZiAoc2ltLmFsZXJ0VGltZXIgPiAwICYmIHNpbS5hbGVydFRleHQpIHtcbiAgICAgIHRoaXMuYWxlcnRCYW5uZXIudGV4dENvbnRlbnQgPSBzaW0uYWxlcnRUZXh0O1xuICAgICAgdGhpcy5hbGVydEJhbm5lci5jbGFzc05hbWUgPSBgdmlzaWJsZSAke3NpbS5hbGVydEtpbmR9YDtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5hbGVydEJhbm5lci5jbGFzc05hbWUgPSAnJztcbiAgICB9XG4gIH1cbn1cbiIsICJpbXBvcnQgUGhhc2VyIGZyb20gJ3BoYXNlcic7XG5pbXBvcnQgeyBzYXZlU3RhdGUgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcbmltcG9ydCB0eXBlIHsgQ2FyZGlhY0F1ZGlvIH0gZnJvbSAnLi4vYXVkaW8nO1xuaW1wb3J0IHR5cGUgeyBIdWRDb250cm9sbGVyIH0gZnJvbSAnLi4vaHVkJztcbmltcG9ydCB0eXBlIHsgQ2FyZGlhY1NpbSB9IGZyb20gJy4uL3NpbXVsYXRpb24nO1xuXG5pbnRlcmZhY2UgU2NoZW1hdGljTGF5b3V0IHtcbiAgdzogbnVtYmVyO1xuICBoOiBudW1iZXI7XG4gIGN4OiBudW1iZXI7XG4gIGN5OiBudW1iZXI7XG4gIGhlYXJ0U2l6ZTogbnVtYmVyO1xuICBsdW5nc1g6IG51bWJlcjtcbiAgbHVuZ3NZOiBudW1iZXI7XG4gIGJvZHlYOiBudW1iZXI7XG4gIGJvZHlZOiBudW1iZXI7XG4gIG9yZ2FuU2l6ZTogbnVtYmVyO1xuICBlY2dYOiBudW1iZXI7XG4gIGVjZ1k6IG51bWJlcjtcbiAgZWNnVzogbnVtYmVyO1xuICBlY2dIOiBudW1iZXI7XG59XG5cbmludGVyZmFjZSBQdCB7XG4gIHg6IG51bWJlcjtcbiAgeTogbnVtYmVyO1xufVxuXG5leHBvcnQgY2xhc3MgUGFjZW1ha2VyU2NlbmUgZXh0ZW5kcyBQaGFzZXIuU2NlbmUge1xuICBwdWJsaWMgc2ltITogQ2FyZGlhY1NpbTtcbiAgcHVibGljIGF1ZGlvITogQ2FyZGlhY0F1ZGlvO1xuICBwdWJsaWMgaHVkITogSHVkQ29udHJvbGxlcjtcblxuICBwcml2YXRlIGJnSW1hZ2U/OiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHByaXZhdGUgYmdEaW1tZXI/OiBQaGFzZXIuR2FtZU9iamVjdHMuUmVjdGFuZ2xlO1xuICBwcml2YXRlIGx1bmdzU3ByaXRlPzogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcml2YXRlIGJvZHlTcHJpdGU/OiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHByaXZhdGUgaGVhcnRTcHJpdGU/OiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG5cbiAgcHJpdmF0ZSBwaXBlc0dmeD86IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBoZWFydE92ZXJsYXlHZng/OiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgcGFydGljbGVzR2Z4PzogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIGVjZ0dmeD86IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcblxuICBwcml2YXRlIGx1bmdzTGFiZWw/OiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgcHJpdmF0ZSBib2R5TGFiZWw/OiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgcHJpdmF0ZSByaWdodExvb3BMYWJlbD86IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBwcml2YXRlIGxlZnRMb29wTGFiZWw/OiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgcHJpdmF0ZSBzYVRhZz86IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBwcml2YXRlIGF2VGFnPzogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHByaXZhdGUgY3VlUG9vbDogTWFwPG51bWJlciwgUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ+ID0gbmV3IE1hcCgpO1xuXG4gIHByaXZhdGUgbGF5b3V0ITogU2NoZW1hdGljTGF5b3V0O1xuICBwcml2YXRlIHB1bG1QYXRoOiBQdFtdID0gW107XG4gIHByaXZhdGUgc3lzUGF0aDogUHRbXSA9IFtdO1xuXG4gIHByaXZhdGUgZ3BQcmV2U0EgPSBmYWxzZTtcbiAgcHJpdmF0ZSBncFByZXZBViA9IGZhbHNlO1xuICBwcml2YXRlIGdwUHJldkZpYiA9IGZhbHNlO1xuICBwcml2YXRlIHNoYWtlVGltZXIgPSAwO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHN1cGVyKHsga2V5OiAnUGFjZW1ha2VyU2NlbmUnIH0pO1xuICB9XG5cbiAgcHVibGljIHByZWxvYWQoKTogdm9pZCB7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdzY2hlbWF0aWNfYmcnLCAnYXNzZXRzL2JhY2tncm91bmRzL3NjaGVtYXRpY19iZy5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2hlYXJ0X2NoYXNzaXMnLCAnYXNzZXRzL3Nwcml0ZXMvaGVhcnRfY2hhc3Npcy5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2x1bmdzX25vZGUnLCAnYXNzZXRzL3Nwcml0ZXMvbHVuZ3Nfbm9kZS5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2JvZHlfbm9kZScsICdhc3NldHMvc3ByaXRlcy9ib2R5X25vZGUucG5nJyk7XG4gIH1cblxuICBwdWJsaWMgY3JlYXRlKCk6IHZvaWQge1xuICAgIHRoaXMuc2ltID0gdGhpcy5yZWdpc3RyeS5nZXQoJ3NpbScpIGFzIENhcmRpYWNTaW07XG4gICAgdGhpcy5hdWRpbyA9IHRoaXMucmVnaXN0cnkuZ2V0KCdhdWRpbycpIGFzIENhcmRpYWNBdWRpbztcbiAgICB0aGlzLmh1ZCA9IHRoaXMucmVnaXN0cnkuZ2V0KCdodWQnKSBhcyBIdWRDb250cm9sbGVyO1xuICAgIHRoaXMuY3VlUG9vbC5jbGVhcigpO1xuICAgIHRoaXMuc2hha2VUaW1lciA9IDA7XG5cbiAgICAvLyAxLiBCYWNrZ3JvdW5kICsgZGFyayBjb250cmFzdCB2ZWlsXG4gICAgdGhpcy5iZ0ltYWdlID0gdGhpcy5hZGQuaW1hZ2UoMCwgMCwgJ3NjaGVtYXRpY19iZycpLnNldE9yaWdpbigwLjUsIDAuNSkuc2V0RGVwdGgoMCk7XG4gICAgdGhpcy5iZ0RpbW1lciA9IHRoaXMuYWRkXG4gICAgICAucmVjdGFuZ2xlKDAsIDAsIDEwMCwgMTAwLCAweDA1MGExNCwgMC41OClcbiAgICAgIC5zZXRPcmlnaW4oMC41LCAwLjUpXG4gICAgICAuc2V0RGVwdGgoMSk7XG5cbiAgICAvLyAyLiBHcmFwaGljcyBsYXllcnNcbiAgICB0aGlzLnBpcGVzR2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCgyKTtcbiAgICB0aGlzLmx1bmdzU3ByaXRlID0gdGhpcy5hZGQuaW1hZ2UoMCwgMCwgJ2x1bmdzX25vZGUnKS5zZXRPcmlnaW4oMC41LCAwLjUpLnNldERlcHRoKDMpO1xuICAgIHRoaXMuYm9keVNwcml0ZSA9IHRoaXMuYWRkLmltYWdlKDAsIDAsICdib2R5X25vZGUnKS5zZXRPcmlnaW4oMC41LCAwLjUpLnNldERlcHRoKDMpO1xuICAgIHRoaXMuaGVhcnRTcHJpdGUgPSB0aGlzLmFkZC5pbWFnZSgwLCAwLCAnaGVhcnRfY2hhc3NpcycpLnNldE9yaWdpbigwLjUsIDAuNSkuc2V0RGVwdGgoNCk7XG5cbiAgICB0aGlzLnBhcnRpY2xlc0dmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoNSk7XG4gICAgdGhpcy5oZWFydE92ZXJsYXlHZnggPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDYpO1xuICAgIHRoaXMuZWNnR2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCg3KTtcblxuICAgIC8vIDMuIENyaXNwIHNjaGVtYXRpYyBhbm5vdGF0aW9uc1xuICAgIGNvbnN0IGxhYmVsU3R5bGU6IFBoYXNlci5UeXBlcy5HYW1lT2JqZWN0cy5UZXh0LlRleHRTdHlsZSA9IHtcbiAgICAgIGZvbnRGYW1pbHk6ICdcIkNoYWtyYSBQZXRjaFwiLCBzYW5zLXNlcmlmJyxcbiAgICAgIGZvbnRTaXplOiAnMTNweCcsXG4gICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgIGNvbG9yOiAnI2UyZThmMCcsXG4gICAgICBzdHJva2U6ICcjMDQwODEyJyxcbiAgICAgIHN0cm9rZVRoaWNrbmVzczogNCxcbiAgICAgIGFsaWduOiAnY2VudGVyJyxcbiAgICB9O1xuXG4gICAgdGhpcy5sdW5nc0xhYmVsID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KDAsIDAsICdMVU5HU1xcbkxPVy1QUkVTU1VSRSBPXHUyMDgyJywgeyAuLi5sYWJlbFN0eWxlLCBjb2xvcjogJyM3ZGQzZmMnIH0pXG4gICAgICAuc2V0T3JpZ2luKDAuNSwgMClcbiAgICAgIC5zZXREZXB0aCg4KTtcblxuICAgIHRoaXMuYm9keUxhYmVsID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KDAsIDAsICdCT0RZXFxuSElHSC1QUkVTU1VSRSBMT09QJywgeyAuLi5sYWJlbFN0eWxlLCBjb2xvcjogJyNmZGE0YWYnIH0pXG4gICAgICAuc2V0T3JpZ2luKDAuNSwgMClcbiAgICAgIC5zZXREZXB0aCg4KTtcblxuICAgIHRoaXMucmlnaHRMb29wTGFiZWwgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoMCwgMCwgJ1JJR0hUIFBVTVAgKENPQkFMVCknLCB7XG4gICAgICAgIC4uLmxhYmVsU3R5bGUsXG4gICAgICAgIGZvbnRTaXplOiAnMTFweCcsXG4gICAgICAgIGNvbG9yOiAnIzM4YmRmOCcsXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUsIDEpXG4gICAgICAuc2V0RGVwdGgoOCk7XG5cbiAgICB0aGlzLmxlZnRMb29wTGFiZWwgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoMCwgMCwgJ0xFRlQgUFVNUCAoQ1JJTVNPTiknLCB7XG4gICAgICAgIC4uLmxhYmVsU3R5bGUsXG4gICAgICAgIGZvbnRTaXplOiAnMTFweCcsXG4gICAgICAgIGNvbG9yOiAnI2ZiNzE4NScsXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUsIDEpXG4gICAgICAuc2V0RGVwdGgoOCk7XG5cbiAgICB0aGlzLnNhVGFnID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KDAsIDAsICdTQScsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ1wiU3BhY2UgTW9ub1wiLCBtb25vc3BhY2UnLFxuICAgICAgICBmb250U2l6ZTogJzExcHgnLFxuICAgICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgICAgY29sb3I6ICcjZWNmZWZmJyxcbiAgICAgICAgc3Ryb2tlOiAnIzAyMTUyNicsXG4gICAgICAgIHN0cm9rZVRoaWNrbmVzczogNCxcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAuNSwgMC41KVxuICAgICAgLnNldERlcHRoKDkpO1xuXG4gICAgdGhpcy5hdlRhZyA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgwLCAwLCAnQVYnLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdcIlNwYWNlIE1vbm9cIiwgbW9ub3NwYWNlJyxcbiAgICAgICAgZm9udFNpemU6ICcxMXB4JyxcbiAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICAgIGNvbG9yOiAnI2ZmZmJlYicsXG4gICAgICAgIHN0cm9rZTogJyMyYjA5MGYnLFxuICAgICAgICBzdHJva2VUaGlja25lc3M6IDQsXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUsIDAuNSlcbiAgICAgIC5zZXREZXB0aCg5KTtcblxuICAgIC8vIDQuIExheW91dCBhbmQgcmVzaXplIGhhbmRsaW5nXG4gICAgdGhpcy5hcHBseUxheW91dCh0aGlzLnNjYWxlLndpZHRoLCB0aGlzLnNjYWxlLmhlaWdodCk7XG4gICAgY29uc3Qgb25SZXNpemUgPSAoZ2FtZVNpemU6IFBoYXNlci5TdHJ1Y3RzLlNpemUpID0+IHtcbiAgICAgIHRoaXMuYXBwbHlMYXlvdXQoZ2FtZVNpemUud2lkdGgsIGdhbWVTaXplLmhlaWdodCk7XG4gICAgfTtcbiAgICB0aGlzLnNjYWxlLm9uKCdyZXNpemUnLCBvblJlc2l6ZSk7XG5cbiAgICAvLyA1LiBJbnB1dCBiaW5kaW5ncyAoS2V5Ym9hcmQgKyBDYW52YXMgUG9pbnRlcilcbiAgICB0aGlzLmlucHV0Lm1vdXNlPy5kaXNhYmxlQ29udGV4dE1lbnUoKTtcblxuICAgIGNvbnN0IG9uS2V5RG93biA9IChldmVudDogS2V5Ym9hcmRFdmVudCkgPT4ge1xuICAgICAgaWYgKGV2ZW50LnJlcGVhdCkgcmV0dXJuO1xuICAgICAgY29uc3QgY29kZSA9IGV2ZW50LmNvZGU7XG4gICAgICBpZiAoY29kZSA9PT0gJ0tleU0nKSB7XG4gICAgICAgIGNvbnN0IG11dGVkID0gdGhpcy5hdWRpby50b2dnbGVNdXRlKCk7XG4gICAgICAgIHRoaXMuaHVkLnNldE11dGVkVmlzdWFsKG11dGVkKTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKHRoaXMuc2ltLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSB7XG4gICAgICAgIGlmIChjb2RlID09PSAnU3BhY2UnIHx8IGNvZGUgPT09ICdFbnRlcicpIHtcbiAgICAgICAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICAgICAgdGhpcy5zaW0ucmVzZXRSdW4oKTtcbiAgICAgICAgICB0aGlzLmh1ZC5zeW5jKHRoaXMuc2ltKTtcbiAgICAgICAgfVxuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAoY29kZSA9PT0gJ0tleUonIHx8IGNvZGUgPT09ICdTcGFjZScpIHtcbiAgICAgICAgZXZlbnQucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgICB0aGlzLmh1ZC5mbGFzaFNBKCk7XG4gICAgICAgIHRoaXMuc2ltLnRyaWdnZXJTQSgpO1xuICAgICAgfSBlbHNlIGlmIChjb2RlID09PSAnS2V5SycgfHwgY29kZSA9PT0gJ0VudGVyJykge1xuICAgICAgICBldmVudC5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICAgIHRoaXMuaHVkLmZsYXNoQVYoKTtcbiAgICAgICAgdGhpcy5zaW0udHJpZ2dlckFWKCk7XG4gICAgICB9IGVsc2UgaWYgKGNvZGUgPT09ICdLZXlGJyB8fCBjb2RlID09PSAnU2hpZnRMZWZ0JyB8fCBjb2RlID09PSAnU2hpZnRSaWdodCcpIHtcbiAgICAgICAgZXZlbnQucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgICB0aGlzLnNpbS5jbGVhckZpYnJpbGxhdGlvbigpO1xuICAgICAgfVxuICAgIH07XG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCBvbktleURvd24pO1xuXG4gICAgdGhpcy5pbnB1dC5vbigncG9pbnRlcmRvd24nLCAocG9pbnRlcjogUGhhc2VyLklucHV0LlBvaW50ZXIpID0+IHtcbiAgICAgIGlmICh0aGlzLnNpbS5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuXG4gICAgICAvLyBGaXJzdCBjaGVjayBpZiBwbGF5ZXIgdGFwcGVkIGFuIGFjdGl2ZSBGaWJyaWxsYXRpb24gc3Bhcmsgb24gdGhlIGhlYXJ0XG4gICAgICBjb25zdCBoaXRTcGFyayA9IHRoaXMuZmluZFNwYXJrQXQocG9pbnRlci54LCBwb2ludGVyLnkpO1xuICAgICAgaWYgKGhpdFNwYXJrICE9PSBudWxsKSB7XG4gICAgICAgIHRoaXMuc2ltLmNsZWFyRmlicmlsbGF0aW9uKGhpdFNwYXJrKTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuXG4gICAgICBpZiAocG9pbnRlci5yaWdodEJ1dHRvbkRvd24oKSkge1xuICAgICAgICB0aGlzLmh1ZC5mbGFzaEFWKCk7XG4gICAgICAgIHRoaXMuc2ltLnRyaWdnZXJBVigpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgLy8gTGVmdCBjbGljayAvIHRhcCBvbiByaWdodCBoYWxmIG9mIGhlYXJ0IHRyaWdnZXJzIEFWLCBsZWZ0IGhhbGYgdHJpZ2dlcnMgU0EgKG9yIEwtY2xpY2sgPSBTQSBvbiBkZXNrdG9wKVxuICAgICAgICBpZiAocG9pbnRlci53YXNUb3VjaCAmJiBwb2ludGVyLnggPiB0aGlzLmxheW91dC5jeCArIHRoaXMubGF5b3V0LmhlYXJ0U2l6ZSAqIDAuMDgpIHtcbiAgICAgICAgICB0aGlzLmh1ZC5mbGFzaEFWKCk7XG4gICAgICAgICAgdGhpcy5zaW0udHJpZ2dlckFWKCk7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgdGhpcy5odWQuZmxhc2hTQSgpO1xuICAgICAgICAgIHRoaXMuc2ltLnRyaWdnZXJTQSgpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICB0aGlzLmV2ZW50cy5vbmNlKCdzaHV0ZG93bicsICgpID0+IHtcbiAgICAgIHRoaXMuc2NhbGUub2ZmKCdyZXNpemUnLCBvblJlc2l6ZSk7XG4gICAgICB3aW5kb3cucmVtb3ZlRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIG9uS2V5RG93bik7XG4gICAgICBmb3IgKGNvbnN0IHQgb2YgdGhpcy5jdWVQb29sLnZhbHVlcygpKSB0LmRlc3Ryb3koKTtcbiAgICAgIHRoaXMuY3VlUG9vbC5jbGVhcigpO1xuICAgIH0pO1xuXG4gICAgLy8gU2lnbmFsIEhVRCB0aGF0IFBoYXNlciBzY2VuZSBpcyByZWFkeVxuICAgIHRoaXMuaHVkLnNldFJlYWR5KHRoaXMuYXVkaW8uaXNNdXRlZCgpKTtcbiAgICB0aGlzLmh1ZC5zeW5jKHRoaXMuc2ltKTtcbiAgfVxuXG4gIHByaXZhdGUgZmluZFNwYXJrQXQocHg6IG51bWJlciwgcHk6IG51bWJlcik6IG51bWJlciB8IG51bGwge1xuICAgIGNvbnN0IHsgY3gsIGN5LCBoZWFydFNpemUgfSA9IHRoaXMubGF5b3V0O1xuICAgIGNvbnN0IGhpdFJhZGl1cyA9IE1hdGgubWF4KDQ0LCBoZWFydFNpemUgKiAwLjE0KTtcbiAgICBmb3IgKGNvbnN0IHNwIG9mIHRoaXMuc2ltLmZpYlNwYXJrcykge1xuICAgICAgY29uc3Qgc3ggPSBjeCArIHNwLm54ICogaGVhcnRTaXplO1xuICAgICAgY29uc3Qgc3kgPSBjeSArIHNwLm55ICogaGVhcnRTaXplO1xuICAgICAgY29uc3QgZCA9IE1hdGguaHlwb3QocHggLSBzeCwgcHkgLSBzeSk7XG4gICAgICBpZiAoZCA8PSBoaXRSYWRpdXMpIHJldHVybiBzcC5pZDtcbiAgICB9XG4gICAgcmV0dXJuIG51bGw7XG4gIH1cblxuICBwcml2YXRlIGFwcGx5TGF5b3V0KHc6IG51bWJlciwgaDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3Qgc2FmZVcgPSBNYXRoLm1heCgzMjAsIHcpO1xuICAgIGNvbnN0IHNhZmVIID0gTWF0aC5tYXgoMjYwLCBoKTtcbiAgICBjb25zdCBjeCA9IHNhZmVXICogMC41O1xuICAgIGNvbnN0IGN5ID0gc2FmZUggKiAwLjQ5O1xuXG4gICAgY29uc3QgaGVhcnRTaXplID0gTWF0aC5taW4oc2FmZUggKiAwLjUyLCBzYWZlVyAqIDAuMzIsIDM0MCk7XG4gICAgY29uc3Qgb3JnYW5TaXplID0gTWF0aC5taW4oaGVhcnRTaXplICogMC41Miwgc2FmZVcgKiAwLjE2LCAxNTYpO1xuICAgIGNvbnN0IHNpZGVPZmZzZXQgPSBNYXRoLm1pbihzYWZlVyAqIDAuMzQsIGhlYXJ0U2l6ZSAqIDEuMTggKyBvcmdhblNpemUgKiAwLjM1KTtcblxuICAgIGNvbnN0IGVjZ1cgPSBNYXRoLm1pbigzNDAsIHNhZmVXICogMC4zNCk7XG4gICAgY29uc3QgZWNnSCA9IE1hdGgubWluKDQ0LCBzYWZlSCAqIDAuMDc1KTtcblxuICAgIHRoaXMubGF5b3V0ID0ge1xuICAgICAgdzogc2FmZVcsXG4gICAgICBoOiBzYWZlSCxcbiAgICAgIGN4LFxuICAgICAgY3ksXG4gICAgICBoZWFydFNpemUsXG4gICAgICBsdW5nc1g6IGN4IC0gc2lkZU9mZnNldCxcbiAgICAgIGx1bmdzWTogY3ksXG4gICAgICBib2R5WDogY3ggKyBzaWRlT2Zmc2V0LFxuICAgICAgYm9keVk6IGN5LFxuICAgICAgb3JnYW5TaXplLFxuICAgICAgZWNnWDogY3ggLSBlY2dXICogMC41LFxuICAgICAgZWNnWTogc2FmZUggPCA0NjAgPyBzYWZlSCAtIGVjZ0ggLSAxMiA6IHNhZmVIIC0gZWNnSCAtIDg4LFxuICAgICAgZWNnVyxcbiAgICAgIGVjZ0gsXG4gICAgfTtcblxuICAgIGlmICh0aGlzLmJnSW1hZ2UgJiYgdGhpcy5iZ0RpbW1lcikge1xuICAgICAgY29uc3Qgc2NhbGVYID0gc2FmZVcgLyAyMDQ4O1xuICAgICAgY29uc3Qgc2NhbGVZID0gc2FmZUggLyAxMDI0O1xuICAgICAgY29uc3QgY292ZXIgPSBNYXRoLm1heChzY2FsZVgsIHNjYWxlWSk7XG4gICAgICB0aGlzLmJnSW1hZ2Uuc2V0UG9zaXRpb24oY3gsIGN5KS5zZXRTY2FsZShjb3Zlcik7XG4gICAgICB0aGlzLmJnRGltbWVyLnNldFBvc2l0aW9uKGN4LCBjeSkuc2V0U2l6ZShzYWZlVywgc2FmZUgpO1xuICAgIH1cblxuICAgIHRoaXMuaGVhcnRTcHJpdGU/LnNldFBvc2l0aW9uKGN4LCBjeSkuc2V0RGlzcGxheVNpemUoaGVhcnRTaXplLCBoZWFydFNpemUpO1xuICAgIHRoaXMubHVuZ3NTcHJpdGVcbiAgICAgID8uc2V0UG9zaXRpb24odGhpcy5sYXlvdXQubHVuZ3NYLCB0aGlzLmxheW91dC5sdW5nc1kpXG4gICAgICAuc2V0RGlzcGxheVNpemUob3JnYW5TaXplLCBvcmdhblNpemUpO1xuICAgIHRoaXMuYm9keVNwcml0ZVxuICAgICAgPy5zZXRQb3NpdGlvbih0aGlzLmxheW91dC5ib2R5WCwgdGhpcy5sYXlvdXQuYm9keVkpXG4gICAgICAuc2V0RGlzcGxheVNpemUob3JnYW5TaXplLCBvcmdhblNpemUpO1xuXG4gICAgY29uc3QgZm9udFNpemUgPSBzYWZlSCA8IDQ2MCA/ICcxMXB4JyA6ICcxM3B4JztcbiAgICB0aGlzLmx1bmdzTGFiZWxcbiAgICAgID8uc2V0Rm9udFNpemUoZm9udFNpemUpXG4gICAgICAuc2V0UG9zaXRpb24odGhpcy5sYXlvdXQubHVuZ3NYLCB0aGlzLmxheW91dC5sdW5nc1kgKyBvcmdhblNpemUgKiAwLjU0KTtcbiAgICB0aGlzLmJvZHlMYWJlbFxuICAgICAgPy5zZXRGb250U2l6ZShmb250U2l6ZSlcbiAgICAgIC5zZXRQb3NpdGlvbih0aGlzLmxheW91dC5ib2R5WCwgdGhpcy5sYXlvdXQuYm9keVkgKyBvcmdhblNpemUgKiAwLjU0KTtcblxuICAgIGNvbnN0IHNob3dQdW1wTGFiZWxzID0gc2FmZUggPj0gNDYwO1xuICAgIHRoaXMucmlnaHRMb29wTGFiZWxcbiAgICAgID8uc2V0VmlzaWJsZShzaG93UHVtcExhYmVscylcbiAgICAgIC5zZXRQb3NpdGlvbihjeCAtIGhlYXJ0U2l6ZSAqIDAuMjgsIGN5IC0gaGVhcnRTaXplICogMC41Mik7XG4gICAgdGhpcy5sZWZ0TG9vcExhYmVsXG4gICAgICA/LnNldFZpc2libGUoc2hvd1B1bXBMYWJlbHMpXG4gICAgICAuc2V0UG9zaXRpb24oY3ggKyBoZWFydFNpemUgKiAwLjI4LCBjeSAtIGhlYXJ0U2l6ZSAqIDAuNTIpO1xuXG4gICAgdGhpcy5zYVRhZz8uc2V0UG9zaXRpb24oY3ggLSAwLjMwICogaGVhcnRTaXplLCBjeSAtIDAuMjUgKiBoZWFydFNpemUpO1xuICAgIHRoaXMuYXZUYWc/LnNldFBvc2l0aW9uKGN4IC0gMC4wMiAqIGhlYXJ0U2l6ZSwgY3kgLSAwLjA0ICogaGVhcnRTaXplKTtcblxuICAgIHRoaXMucmVidWlsZENpcmN1bGF0aW9uUGF0aHMoKTtcbiAgfVxuXG4gIHByaXZhdGUgc2FtcGxlQ3ViaWMocDA6IFB0LCBwMTogUHQsIHAyOiBQdCwgcDM6IFB0LCBzdGVwczogbnVtYmVyLCBvdXQ6IFB0W10pOiB2b2lkIHtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IHN0ZXBzOyBpKyspIHtcbiAgICAgIGNvbnN0IHQgPSBpIC8gc3RlcHM7XG4gICAgICBjb25zdCBtdCA9IDEgLSB0O1xuICAgICAgY29uc3QgeCA9XG4gICAgICAgIG10ICogbXQgKiBtdCAqIHAwLnggK1xuICAgICAgICAzICogbXQgKiBtdCAqIHQgKiBwMS54ICtcbiAgICAgICAgMyAqIG10ICogdCAqIHQgKiBwMi54ICtcbiAgICAgICAgdCAqIHQgKiB0ICogcDMueDtcbiAgICAgIGNvbnN0IHkgPVxuICAgICAgICBtdCAqIG10ICogbXQgKiBwMC55ICtcbiAgICAgICAgMyAqIG10ICogbXQgKiB0ICogcDEueSArXG4gICAgICAgIDMgKiBtdCAqIHQgKiB0ICogcDIueSArXG4gICAgICAgIHQgKiB0ICogdCAqIHAzLnk7XG4gICAgICBvdXQucHVzaCh7IHgsIHkgfSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSByZWJ1aWxkQ2lyY3VsYXRpb25QYXRocygpOiB2b2lkIHtcbiAgICBjb25zdCB7IGN4LCBjeSwgaGVhcnRTaXplOiBocywgbHVuZ3NYLCBsdW5nc1ksIGJvZHlYLCBib2R5WSwgb3JnYW5TaXplOiBvcyB9ID0gdGhpcy5sYXlvdXQ7XG5cbiAgICAvLyBLZXkgYW5hdG9taWNhbCBqdW5jdGlvbnMgb24gaGVhcnRfY2hhc3Npc1xuICAgIGNvbnN0IHJhOiBQdCA9IHsgeDogY3ggLSAwLjI0ICogaHMsIHk6IGN5IC0gMC4yMCAqIGhzIH07XG4gICAgY29uc3QgcnY6IFB0ID0geyB4OiBjeCAtIDAuMTQgKiBocywgeTogY3kgKyAwLjE5ICogaHMgfTtcbiAgICBjb25zdCBwdWxtT3V0OiBQdCA9IHsgeDogY3ggLSAwLjA4ICogaHMsIHk6IGN5IC0gMC4zNyAqIGhzIH07XG5cbiAgICBjb25zdCBsYTogUHQgPSB7IHg6IGN4ICsgMC4xOCAqIGhzLCB5OiBjeSAtIDAuMjEgKiBocyB9O1xuICAgIGNvbnN0IGx2OiBQdCA9IHsgeDogY3ggKyAwLjE3ICogaHMsIHk6IGN5ICsgMC4xOCAqIGhzIH07XG4gICAgY29uc3QgYW9ydGFPdXQ6IFB0ID0geyB4OiBjeCArIDAuMjAgKiBocywgeTogY3kgLSAwLjM2ICogaHMgfTtcblxuICAgIGNvbnN0IGxUb3A6IFB0ID0geyB4OiBsdW5nc1gsIHk6IGx1bmdzWSAtIG9zICogMC40MiB9O1xuICAgIGNvbnN0IGxMZWZ0OiBQdCA9IHsgeDogbHVuZ3NYIC0gb3MgKiAwLjM4LCB5OiBsdW5nc1kgfTtcbiAgICBjb25zdCBsQm90OiBQdCA9IHsgeDogbHVuZ3NYLCB5OiBsdW5nc1kgKyBvcyAqIDAuNDIgfTtcblxuICAgIGNvbnN0IGJUb3A6IFB0ID0geyB4OiBib2R5WCwgeTogYm9keVkgLSBvcyAqIDAuNDIgfTtcbiAgICBjb25zdCBiUmlnaHQ6IFB0ID0geyB4OiBib2R5WCArIG9zICogMC4zOCwgeTogYm9keVkgfTtcbiAgICBjb25zdCBiQm90OiBQdCA9IHsgeDogYm9keVgsIHk6IGJvZHlZICsgb3MgKiAwLjQyIH07XG5cbiAgICAvLyBDb250aW51b3VzIGFuYXRvbWljYWxseSBhY2N1cmF0ZSBmaWd1cmUtOCBkb3VibGUtbG9vcCBjaXJjdWxhdGlvbiAoMTYwIHNhbXBsZXMpOlxuICAgIC8vIDAuLjE0ICAgKHQgMC4wMDAuLjAuMDg4KTogUkEgLT4gVHJpY3VzcGlkIC0+IFJWIChDb2JhbHQpXG4gICAgLy8gMTQuLjM4ICAodCAwLjA4OC4uMC4yMzgpOiBSViAtPiBQdWxtb25hcnkgQXJ0ZXJ5IC0+IEx1bmdzIFRvcCAoQ29iYWx0KVxuICAgIC8vIDM4Li41NCAgKHQgMC4yMzguLjAuMzM4KTogTHVuZ3MgQ2FwaWxsYXJ5IEV4Y2hhbmdlIChDb2JhbHQgLT4gQ3JpbXNvbilcbiAgICAvLyA1NC4uODAgICh0IDAuMzM4Li4wLjUwMCk6IEx1bmdzIEJvdCAtPiBQdWxtb25hcnkgVmVpbiAtPiBMQSAoQ3JpbXNvbilcbiAgICAvLyA4MC4uOTQgICh0IDAuNTAwLi4wLjU4OCk6IExBIC0+IE1pdHJhbCAtPiBMViAoQ3JpbXNvbilcbiAgICAvLyA5NC4uMTE4ICh0IDAuNTg4Li4wLjczOCk6IExWIC0+IEFvcnRhIC0+IEJvZHkgVG9wIChDcmltc29uKVxuICAgIC8vIDExOC4uMTM0KHQgMC43MzguLjAuODM4KTogQm9keSBTeXN0ZW1pYyBDYXBpbGxhcmllcyAoQ3JpbXNvbiAtPiBDb2JhbHQpXG4gICAgLy8gMTM0Li4xNjAodCAwLjgzOC4uMS4wMDApOiBCb2R5IEJvdCAtPiBWZW5hIENhdmEgLT4gUkEgKENvYmFsdClcbiAgICB0aGlzLnB1bG1QYXRoID0gW107XG4gICAgdGhpcy5zYW1wbGVDdWJpYyhcbiAgICAgIHJhLFxuICAgICAgeyB4OiBjeCAtIDAuMjUgKiBocywgeTogY3kgLSAwLjA0ICogaHMgfSxcbiAgICAgIHsgeDogY3ggLSAwLjIyICogaHMsIHk6IGN5ICsgMC4xMiAqIGhzIH0sXG4gICAgICBydixcbiAgICAgIDE0LFxuICAgICAgdGhpcy5wdWxtUGF0aCxcbiAgICApO1xuICAgIHRoaXMuc2FtcGxlQ3ViaWMoXG4gICAgICBydixcbiAgICAgIHsgeDogY3ggLSAwLjA4ICogaHMsIHk6IGN5IC0gMC4xMCAqIGhzIH0sXG4gICAgICB7IHg6IHB1bG1PdXQueCAtIDAuMDYgKiBocywgeTogcHVsbU91dC55IC0gMC4xNCAqIGhzIH0sXG4gICAgICBsVG9wLFxuICAgICAgMjQsXG4gICAgICB0aGlzLnB1bG1QYXRoLFxuICAgICk7XG4gICAgdGhpcy5zYW1wbGVDdWJpYyhcbiAgICAgIGxUb3AsXG4gICAgICB7IHg6IGxMZWZ0LngsIHk6IGxUb3AueSB9LFxuICAgICAgeyB4OiBsTGVmdC54LCB5OiBsQm90LnkgfSxcbiAgICAgIGxCb3QsXG4gICAgICAxNixcbiAgICAgIHRoaXMucHVsbVBhdGgsXG4gICAgKTtcbiAgICB0aGlzLnNhbXBsZUN1YmljKFxuICAgICAgbEJvdCxcbiAgICAgIHsgeDogKGxCb3QueCArIGN4KSAqIDAuNSwgeTogY3kgKyBocyAqIDAuNDggfSxcbiAgICAgIHsgeDogY3ggKyAwLjA1ICogaHMsIHk6IGN5IC0gMC40NSAqIGhzIH0sXG4gICAgICBsYSxcbiAgICAgIDI2LFxuICAgICAgdGhpcy5wdWxtUGF0aCxcbiAgICApO1xuICAgIHRoaXMuc2FtcGxlQ3ViaWMoXG4gICAgICBsYSxcbiAgICAgIHsgeDogY3ggKyAwLjIwICogaHMsIHk6IGN5IC0gMC4wNCAqIGhzIH0sXG4gICAgICB7IHg6IGN4ICsgMC4yMCAqIGhzLCB5OiBjeSArIDAuMTAgKiBocyB9LFxuICAgICAgbHYsXG4gICAgICAxNCxcbiAgICAgIHRoaXMucHVsbVBhdGgsXG4gICAgKTtcbiAgICB0aGlzLnNhbXBsZUN1YmljKFxuICAgICAgbHYsXG4gICAgICB7IHg6IGN4ICsgMC4wNyAqIGhzLCB5OiBjeSAtIDAuMTIgKiBocyB9LFxuICAgICAgeyB4OiBhb3J0YU91dC54ICsgMC4wOCAqIGhzLCB5OiBhb3J0YU91dC55IC0gMC4xNCAqIGhzIH0sXG4gICAgICBiVG9wLFxuICAgICAgMjQsXG4gICAgICB0aGlzLnB1bG1QYXRoLFxuICAgICk7XG4gICAgdGhpcy5zYW1wbGVDdWJpYyhcbiAgICAgIGJUb3AsXG4gICAgICB7IHg6IGJSaWdodC54LCB5OiBiVG9wLnkgfSxcbiAgICAgIHsgeDogYlJpZ2h0LngsIHk6IGJCb3QueSB9LFxuICAgICAgYkJvdCxcbiAgICAgIDE2LFxuICAgICAgdGhpcy5wdWxtUGF0aCxcbiAgICApO1xuICAgIHRoaXMuc2FtcGxlQ3ViaWMoXG4gICAgICBiQm90LFxuICAgICAgeyB4OiAoYkJvdC54ICsgY3gpICogMC41LCB5OiBjeSArIGhzICogMC41MiB9LFxuICAgICAgeyB4OiBjeCAtIDAuMzQgKiBocywgeTogY3kgKyBocyAqIDAuNDQgfSxcbiAgICAgIHJhLFxuICAgICAgMjYsXG4gICAgICB0aGlzLnB1bG1QYXRoLFxuICAgICk7XG5cbiAgICAvLyBLZWVwIHN5c1BhdGggYXMgYW4gYWxpYXMgZm9yIGNvbXBhdGliaWxpdHlcbiAgICB0aGlzLnN5c1BhdGggPSB0aGlzLnB1bG1QYXRoO1xuICB9XG5cbiAgcHJpdmF0ZSBzYW1wbGVMb29wUG9pbnQocGF0aDogUHRbXSwgdDogbnVtYmVyKTogeyBwdDogUHQ7IG54OiBudW1iZXI7IG55OiBudW1iZXIgfSB7XG4gICAgY29uc3QgbiA9IHBhdGgubGVuZ3RoO1xuICAgIGlmIChuID09PSAwKSByZXR1cm4geyBwdDogeyB4OiAwLCB5OiAwIH0sIG54OiAwLCBueTogLTEgfTtcbiAgICBjb25zdCBmID0gKCh0ICUgMSkgKyAxKSAlIDEgKiBuO1xuICAgIGNvbnN0IGkwID0gTWF0aC5mbG9vcihmKSAlIG47XG4gICAgY29uc3QgaTEgPSAoaTAgKyAxKSAlIG47XG4gICAgY29uc3QgZnJhYyA9IGYgLSBNYXRoLmZsb29yKGYpO1xuICAgIGNvbnN0IGEgPSBwYXRoW2kwXTtcbiAgICBjb25zdCBiID0gcGF0aFtpMV07XG4gICAgY29uc3QgeCA9IGEueCArIChiLnggLSBhLngpICogZnJhYztcbiAgICBjb25zdCB5ID0gYS55ICsgKGIueSAtIGEueSkgKiBmcmFjO1xuICAgIGNvbnN0IGR4ID0gYi54IC0gYS54O1xuICAgIGNvbnN0IGR5ID0gYi55IC0gYS55O1xuICAgIGNvbnN0IGxlbiA9IE1hdGguaHlwb3QoZHgsIGR5KSB8fCAxO1xuICAgIHJldHVybiB7IHB0OiB7IHgsIHkgfSwgbng6IC1keSAvIGxlbiwgbnk6IGR4IC8gbGVuIH07XG4gIH1cblxuICBwdWJsaWMgdXBkYXRlKF90aW1lOiBudW1iZXIsIGRlbHRhOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBkdCA9IE1hdGgubWluKGRlbHRhIC8gMTAwMCwgMC4wNSk7XG4gICAgdGhpcy5wb2xsR2FtZXBhZCgpO1xuICAgIHRoaXMuc2ltLnN0ZXAoZHQpO1xuICAgIHRoaXMucHJvY2Vzc1NpbUV2ZW50cygpO1xuICAgIHRoaXMucmVuZGVyU2NoZW1hdGljKGR0KTtcbiAgICB0aGlzLmh1ZC5zeW5jKHRoaXMuc2ltKTtcbiAgfVxuXG4gIHByaXZhdGUgcG9sbEdhbWVwYWQoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2ltLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHR5cGVvZiBuYXZpZ2F0b3IgPT09ICd1bmRlZmluZWQnIHx8ICFuYXZpZ2F0b3IuZ2V0R2FtZXBhZHMpIHtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgY29uc3QgcGFkcyA9IG5hdmlnYXRvci5nZXRHYW1lcGFkcygpO1xuICAgIGNvbnN0IGdwID0gcGFkcyAmJiBwYWRzWzBdO1xuICAgIGlmICghZ3ApIHJldHVybjtcblxuICAgIGNvbnN0IHNhRG93biA9IEJvb2xlYW4oZ3AuYnV0dG9uc1swXT8ucHJlc3NlZCB8fCBncC5idXR0b25zWzJdPy5wcmVzc2VkIHx8IGdwLmJ1dHRvbnNbNF0/LnByZXNzZWQpO1xuICAgIGNvbnN0IGF2RG93biA9IEJvb2xlYW4oZ3AuYnV0dG9uc1sxXT8ucHJlc3NlZCB8fCBncC5idXR0b25zWzNdPy5wcmVzc2VkIHx8IGdwLmJ1dHRvbnNbNV0/LnByZXNzZWQpO1xuICAgIGNvbnN0IGZpYkRvd24gPSBCb29sZWFuKGdwLmJ1dHRvbnNbNl0/LnByZXNzZWQgfHwgZ3AuYnV0dG9uc1s3XT8ucHJlc3NlZCk7XG5cbiAgICBpZiAoc2FEb3duICYmICF0aGlzLmdwUHJldlNBKSB7XG4gICAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICB0aGlzLmh1ZC5mbGFzaFNBKCk7XG4gICAgICB0aGlzLnNpbS50cmlnZ2VyU0EoKTtcbiAgICB9XG4gICAgaWYgKGF2RG93biAmJiAhdGhpcy5ncFByZXZBVikge1xuICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgdGhpcy5odWQuZmxhc2hBVigpO1xuICAgICAgdGhpcy5zaW0udHJpZ2dlckFWKCk7XG4gICAgfVxuICAgIGlmIChmaWJEb3duICYmICF0aGlzLmdwUHJldkZpYikge1xuICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgdGhpcy5zaW0uY2xlYXJGaWJyaWxsYXRpb24oKTtcbiAgICB9XG5cbiAgICB0aGlzLmdwUHJldlNBID0gc2FEb3duO1xuICAgIHRoaXMuZ3BQcmV2QVYgPSBhdkRvd247XG4gICAgdGhpcy5ncFByZXZGaWIgPSBmaWJEb3duO1xuICB9XG5cbiAgcHJpdmF0ZSBwcm9jZXNzU2ltRXZlbnRzKCk6IHZvaWQge1xuICAgIGNvbnN0IGV2ZW50cyA9IHRoaXMuc2ltLmRyYWluRXZlbnRzKCk7XG4gICAgZm9yIChjb25zdCBldiBvZiBldmVudHMpIHtcbiAgICAgIHN3aXRjaCAoZXYudHlwZSkge1xuICAgICAgICBjYXNlICdzYV9wZXJmZWN0JzpcbiAgICAgICAgICB0aGlzLmF1ZGlvLnBsYXlTQSh0cnVlKTtcbiAgICAgICAgICBuYXZpZ2F0b3IudmlicmF0ZT8uKDEwKTtcbiAgICAgICAgICBicmVhaztcbiAgICAgICAgY2FzZSAnc2FfZ29vZCc6XG4gICAgICAgICAgdGhpcy5hdWRpby5wbGF5U0EoZmFsc2UpO1xuICAgICAgICAgIGJyZWFrO1xuICAgICAgICBjYXNlICdhdl9wZXJmZWN0JzpcbiAgICAgICAgICB0aGlzLmF1ZGlvLnBsYXlBVih0cnVlKTtcbiAgICAgICAgICBuYXZpZ2F0b3IudmlicmF0ZT8uKDE2KTtcbiAgICAgICAgICBicmVhaztcbiAgICAgICAgY2FzZSAnYXZfZ29vZCc6XG4gICAgICAgICAgdGhpcy5hdWRpby5wbGF5QVYoZmFsc2UpO1xuICAgICAgICAgIGJyZWFrO1xuICAgICAgICBjYXNlICdiYWNrZmxvdyc6XG4gICAgICAgIGNhc2UgJ2ZpYl9leHBpcmUnOlxuICAgICAgICAgIHRoaXMuYXVkaW8ucGxheUJhY2tmbG93KCk7XG4gICAgICAgICAgdGhpcy5zaGFrZVRpbWVyID0gMC4yMjtcbiAgICAgICAgICBuYXZpZ2F0b3IudmlicmF0ZT8uKFsyMCwgMzAsIDIwXSk7XG4gICAgICAgICAgYnJlYWs7XG4gICAgICAgIGNhc2UgJ2ZpYl9zcGF3bic6XG4gICAgICAgICAgdGhpcy5hdWRpby5wbGF5RmliQWxlcnQoKTtcbiAgICAgICAgICBicmVhaztcbiAgICAgICAgY2FzZSAnZmliX2NsZWFyJzpcbiAgICAgICAgICB0aGlzLmF1ZGlvLnBsYXlGaWJDbGVhcigpO1xuICAgICAgICAgIG5hdmlnYXRvci52aWJyYXRlPy4oMTIpO1xuICAgICAgICAgIGJyZWFrO1xuICAgICAgICBjYXNlICdwaGFzZV9jaGFuZ2UnOlxuICAgICAgICAgIHRoaXMuYXVkaW8ucGxheVBoYXNlQ2hpbWUoKTtcbiAgICAgICAgICBicmVhaztcbiAgICAgICAgY2FzZSAnZ2FtZW92ZXInOlxuICAgICAgICAgIHRoaXMuYXVkaW8ucGxheUdhbWVPdmVyKCk7XG4gICAgICAgICAgc2F2ZVN0YXRlKCdkdWFsX2xvb3BfcGFjZW1ha2VyX2Jlc3QnLCB7XG4gICAgICAgICAgICBoaWdoU2NvcmU6IHRoaXMuc2ltLmhpZ2hTY29yZSxcbiAgICAgICAgICAgIGJlc3RTdHJlYWs6IHRoaXMuc2ltLmJlc3RTdHJlYWssXG4gICAgICAgICAgfSkuY2F0Y2goKCkgPT4ge30pO1xuICAgICAgICAgIGJyZWFrO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyU2NoZW1hdGljKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMucGlwZXNHZnggfHwgIXRoaXMucGFydGljbGVzR2Z4IHx8ICF0aGlzLmhlYXJ0T3ZlcmxheUdmeCB8fCAhdGhpcy5lY2dHZngpIHJldHVybjtcblxuICAgIGNvbnN0IHsgY3gsIGN5LCBoZWFydFNpemU6IGhzLCBvcmdhblNpemU6IG9zLCBsdW5nc1gsIGx1bmdzWSwgYm9keVgsIGJvZHlZIH0gPSB0aGlzLmxheW91dDtcblxuICAgIC8vIFN1YnRsZSBjYW1lcmEvaGVhcnQgc2hha2Ugb24gYmFja2Zsb3dcbiAgICBsZXQgc2hha2VYID0gMDtcbiAgICBsZXQgc2hha2VZID0gMDtcbiAgICBpZiAodGhpcy5zaGFrZVRpbWVyID4gMCkge1xuICAgICAgdGhpcy5zaGFrZVRpbWVyID0gTWF0aC5tYXgoMCwgdGhpcy5zaGFrZVRpbWVyIC0gZHQpO1xuICAgICAgY29uc3QgYW1wID0gKHRoaXMuc2hha2VUaW1lciAvIDAuMjIpICogNTtcbiAgICAgIHNoYWtlWCA9IChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDIgKiBhbXA7XG4gICAgICBzaGFrZVkgPSAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiAyICogYW1wO1xuICAgIH1cblxuICAgIC8vIEhlYXJ0IHN5c3RvbGljL2RpYXN0b2xpYyBzcXVlZXplXG4gICAgY29uc3Qgc2NhbGVYID0gMSArIHRoaXMuc2ltLmF0cmlhbFNxdWVlemUgKiAwLjAzNSAtIHRoaXMuc2ltLnZlbnRyaWN1bGFyU3F1ZWV6ZSAqIDAuMDU1O1xuICAgIGNvbnN0IHNjYWxlWSA9IDEgLSB0aGlzLnNpbS5hdHJpYWxTcXVlZXplICogMC4wMjUgKyB0aGlzLnNpbS52ZW50cmljdWxhclNxdWVlemUgKiAwLjA0NTtcbiAgICB0aGlzLmhlYXJ0U3ByaXRlXG4gICAgICA/LnNldFBvc2l0aW9uKGN4ICsgc2hha2VYLCBjeSArIHNoYWtlWSlcbiAgICAgIC5zZXREaXNwbGF5U2l6ZShocyAqIHNjYWxlWCwgaHMgKiBzY2FsZVkpO1xuXG4gICAgLy8gU3VidGxlIG9yZ2FuIHB1bHNlIHdpdGggYmxvb2Qgc3VyZ2VcbiAgICBjb25zdCBvcmdhblB1bHNlID0gMSArIHRoaXMuc2ltLnZlbnRyaWN1bGFyU3F1ZWV6ZSAqIDAuMDU7XG4gICAgdGhpcy5sdW5nc1Nwcml0ZT8uc2V0RGlzcGxheVNpemUob3MgKiBvcmdhblB1bHNlLCBvcyAqIG9yZ2FuUHVsc2UpO1xuICAgIHRoaXMuYm9keVNwcml0ZT8uc2V0RGlzcGxheVNpemUob3MgKiAoMSArIHRoaXMuc2ltLnZlbnRyaWN1bGFyU3F1ZWV6ZSAqIDAuMDcpLCBvcyAqICgxICsgdGhpcy5zaW0udmVudHJpY3VsYXJTcXVlZXplICogMC4wNykpO1xuXG4gICAgLy8gMS4gRHJhdyBEdWFsLUxvb3AgQ2lyY3VsYXRpb24gUGlwZXNcbiAgICB0aGlzLmRyYXdDaXJjdWxhdGlvblBpcGVzKCk7XG5cbiAgICAvLyAyLiBEcmF3IEZsb3dpbmcgQmxvb2QgQ29ycHVzY2xlc1xuICAgIHRoaXMuZHJhd0Jsb29kUGFydGljbGVzKCk7XG5cbiAgICAvLyAzLiBEcmF3IENoYW1iZXJzIEdsb3csIE9uZS1XYXkgVmFsdmVzLCBTQS9BViBQYWNlbWFrZXIgTm9kZXMsIFB1bHNlIFJpbmdzLCBGaWJyaWxsYXRpb24gU3BhcmtzXG4gICAgdGhpcy5kcmF3SGVhcnRPdmVybGF5cyhjeCArIHNoYWtlWCwgY3kgKyBzaGFrZVksIGhzKTtcblxuICAgIC8vIDQuIERyYXcgUmVhbC10aW1lIEVDRyBPc2NpbGxvc2NvcGVcbiAgICB0aGlzLmRyYXdFY2dTdHJpcCgpO1xuXG4gICAgLy8gNS4gVXBkYXRlIEZsb2F0aW5nIFRpbWluZyBDdWVzXG4gICAgdGhpcy5zeW5jRmxvYXRpbmdDdWVzKGN4LCBjeSwgaHMpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3Q2lyY3VsYXRpb25QaXBlcygpOiB2b2lkIHtcbiAgICBjb25zdCBnID0gdGhpcy5waXBlc0dmeCE7XG4gICAgZy5jbGVhcigpO1xuXG4gICAgY29uc3QgcGlwZVcgPSBNYXRoLm1heCgxMCwgdGhpcy5sYXlvdXQuaGVhcnRTaXplICogMC4wNDUpO1xuICAgIGNvbnN0IGJhY2tmbG93ID0gdGhpcy5zaW0uYmFja2Zsb3dUaW1lciA+IDA7XG5cbiAgICAvLyBIZWxwZXIgdG8gc3Ryb2tlIGEgc2xpY2Ugb2YgYSBwYXRoXG4gICAgY29uc3Qgc3Ryb2tlU2xpY2UgPSAocGF0aDogUHRbXSwgc3RhcnRJZHg6IG51bWJlciwgZW5kSWR4OiBudW1iZXIsIGNvbG9yOiBudW1iZXIsIGFscGhhOiBudW1iZXIsIHdpZHRoOiBudW1iZXIpID0+IHtcbiAgICAgIGlmIChwYXRoLmxlbmd0aCA8IDIpIHJldHVybjtcbiAgICAgIGcubGluZVN0eWxlKHdpZHRoLCBjb2xvciwgYWxwaGEpO1xuICAgICAgZy5iZWdpblBhdGgoKTtcbiAgICAgIGNvbnN0IGZpcnN0ID0gcGF0aFtzdGFydElkeCAlIHBhdGgubGVuZ3RoXTtcbiAgICAgIGcubW92ZVRvKGZpcnN0LngsIGZpcnN0LnkpO1xuICAgICAgZm9yIChsZXQgaSA9IHN0YXJ0SWR4ICsgMTsgaSA8PSBlbmRJZHg7IGkrKykge1xuICAgICAgICBjb25zdCBwID0gcGF0aFtpICUgcGF0aC5sZW5ndGhdO1xuICAgICAgICBnLmxpbmVUbyhwLngsIHAueSk7XG4gICAgICB9XG4gICAgICBnLnN0cm9rZVBhdGgoKTtcbiAgICB9O1xuXG4gICAgLy8gUHVsbW9uYXJ5IEFydGVyeSAoUlYgLT4gTHVuZ3MpOiBDb2JhbHQgYmx1ZSAoaW5kaWNlcyAxNC4uMzgpXG4gICAgc3Ryb2tlU2xpY2UodGhpcy5wdWxtUGF0aCwgMTQsIDM4LCAweDFkNGVkOCwgMC4zNCwgcGlwZVcgKiAxLjQ1KTtcbiAgICBzdHJva2VTbGljZSh0aGlzLnB1bG1QYXRoLCAxNCwgMzgsIGJhY2tmbG93ID8gMHhmOTczMTYgOiAweDM4YmRmOCwgMC44MiwgcGlwZVcgKiAwLjU1KTtcblxuICAgIC8vIFB1bG1vbmFyeSBWZWluIChMdW5ncyAtPiBMQSk6IE94eWdlbmF0ZWQgY3JpbXNvbiEgKGluZGljZXMgNTQuLjgwKVxuICAgIHN0cm9rZVNsaWNlKHRoaXMucHVsbVBhdGgsIDU0LCA4MCwgMHhiZTEyM2MsIDAuMzQsIHBpcGVXICogMS40NSk7XG4gICAgc3Ryb2tlU2xpY2UodGhpcy5wdWxtUGF0aCwgNTQsIDgwLCBiYWNrZmxvdyA/IDB4Zjk3MzE2IDogMHhmYjcxODUsIDAuODIsIHBpcGVXICogMC41NSk7XG5cbiAgICAvLyBTeXN0ZW1pYyBBb3J0YSAoTFYgLT4gQm9keSk6IEhpZ2gtcHJlc3N1cmUgY3JpbXNvbiEgKGluZGljZXMgOTQuLjExOClcbiAgICBzdHJva2VTbGljZSh0aGlzLnB1bG1QYXRoLCA5NCwgMTE4LCAweGUxMWQ0OCwgMC4zOCwgcGlwZVcgKiAxLjY1KTtcbiAgICBzdHJva2VTbGljZSh0aGlzLnB1bG1QYXRoLCA5NCwgMTE4LCBiYWNrZmxvdyA/IDB4Zjk3MzE2IDogMHhmNDNmNWUsIDAuOSwgcGlwZVcgKiAwLjY1KTtcblxuICAgIC8vIFZlbmEgQ2F2YSBSZXR1cm4gKEJvZHkgLT4gUkEpOiBEZW94eWdlbmF0ZWQgY29iYWx0ISAoaW5kaWNlcyAxMzQuLjE2MClcbiAgICBzdHJva2VTbGljZSh0aGlzLnB1bG1QYXRoLCAxMzQsIDE1OSwgMHgxZTQwYWYsIDAuMzQsIHBpcGVXICogMS40NSk7XG4gICAgc3Ryb2tlU2xpY2UodGhpcy5wdWxtUGF0aCwgMTM0LCAxNTksIGJhY2tmbG93ID8gMHhmOTczMTYgOiAweDYwYTVmYSwgMC44MiwgcGlwZVcgKiAwLjU1KTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd0Jsb29kUGFydGljbGVzKCk6IHZvaWQge1xuICAgIGNvbnN0IGcgPSB0aGlzLnBhcnRpY2xlc0dmeCE7XG4gICAgZy5jbGVhcigpO1xuXG4gICAgY29uc3QgcGlwZVNwcmVhZCA9IE1hdGgubWF4KDUsIHRoaXMubGF5b3V0LmhlYXJ0U2l6ZSAqIDAuMDI0KTtcbiAgICBjb25zdCBiYWNrZmxvdyA9IHRoaXMuc2ltLmJhY2tmbG93VGltZXIgPiAwO1xuXG4gICAgZm9yIChjb25zdCBwIG9mIHRoaXMuc2ltLmJsb29kKSB7XG4gICAgICAvLyBPZmZzZXQgc3lzdGVtaWMtdGFnZ2VkIHBhcnRpY2xlcyBieSAwLjUgc28gYm90aCBsb29wcyBzdGF5IGV2ZW5seSBwb3B1bGF0ZWRcbiAgICAgIGNvbnN0IHUgPSAocC50ICsgKHAubG9vcCA9PT0gJ3N5c3RlbWljJyA/IDAuNSA6IDApKSAlIDE7XG4gICAgICBjb25zdCBzYW1wbGUgPSB0aGlzLnNhbXBsZUxvb3BQb2ludCh0aGlzLnB1bG1QYXRoLCB1KTtcbiAgICAgIGNvbnN0IHggPSBzYW1wbGUucHQueCArIHNhbXBsZS5ueCAqIHAubGFuZU9mZnNldCAqIHBpcGVTcHJlYWQ7XG4gICAgICBjb25zdCB5ID0gc2FtcGxlLnB0LnkgKyBzYW1wbGUubnkgKiBwLmxhbmVPZmZzZXQgKiBwaXBlU3ByZWFkO1xuXG4gICAgICBsZXQgY29sb3I6IG51bWJlcjtcbiAgICAgIGlmIChiYWNrZmxvdykge1xuICAgICAgICBjb2xvciA9IDB4ZmJiZjI0O1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgLy8gT3h5Z2VuYXRlZCBjcmltc29uIGZyb20gTHVuZ3MgbWlkcG9pbnQgKDAuMjkpIHRocm91Z2ggTEEsIExWLCBBb3J0YSB0byBCb2R5IG1pZHBvaW50ICgwLjc5KVxuICAgICAgICBjb2xvciA9IHUgPj0gMC4yOSAmJiB1IDwgMC43OSA/IDB4ZjQzZjVlIDogMHgzOGJkZjg7XG4gICAgICB9XG5cbiAgICAgIGcuZmlsbFN0eWxlKGNvbG9yLCAwLjkyKTtcbiAgICAgIGcuZmlsbENpcmNsZSh4LCB5LCBwLnNpemUpO1xuICAgICAgZy5maWxsU3R5bGUoMHhmZmZmZmYsIDAuNTUpO1xuICAgICAgZy5maWxsQ2lyY2xlKHggLSBwLnNpemUgKiAwLjIsIHkgLSBwLnNpemUgKiAwLjIsIHAuc2l6ZSAqIDAuMzgpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZHJhd0hlYXJ0T3ZlcmxheXMoY3g6IG51bWJlciwgY3k6IG51bWJlciwgaHM6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGcgPSB0aGlzLmhlYXJ0T3ZlcmxheUdmeCE7XG4gICAgZy5jbGVhcigpO1xuXG4gICAgLy8gMS4gQ2hhbWJlciBjb250cmFjdGlvbiBnbG93IGZsYXNoZXNcbiAgICBpZiAodGhpcy5zaW0uYXRyaWFsU3F1ZWV6ZSA+IDAuMDIpIHtcbiAgICAgIGNvbnN0IGEgPSB0aGlzLnNpbS5hdHJpYWxTcXVlZXplICogMC40MjtcbiAgICAgIGcuZmlsbFN0eWxlKDB4MzhiZGY4LCBhKTtcbiAgICAgIGcuZmlsbENpcmNsZShjeCAtIDAuMjMgKiBocywgY3kgLSAwLjIwICogaHMsIGhzICogMC4xMyk7XG4gICAgICBnLmZpbGxTdHlsZSgweGZiNzE4NSwgYSk7XG4gICAgICBnLmZpbGxDaXJjbGUoY3ggKyAwLjE4ICogaHMsIGN5IC0gMC4yMSAqIGhzLCBocyAqIDAuMTMpO1xuICAgIH1cbiAgICBpZiAodGhpcy5zaW0udmVudHJpY3VsYXJTcXVlZXplID4gMC4wMikge1xuICAgICAgY29uc3QgYSA9IHRoaXMuc2ltLnZlbnRyaWN1bGFyU3F1ZWV6ZSAqIDAuNDY7XG4gICAgICBnLmZpbGxTdHlsZSgweDM4YmRmOCwgYSk7XG4gICAgICBnLmZpbGxDaXJjbGUoY3ggLSAwLjE0ICogaHMsIGN5ICsgMC4xNyAqIGhzLCBocyAqIDAuMTUpO1xuICAgICAgZy5maWxsU3R5bGUoMHhmNDNmNWUsIGEpO1xuICAgICAgZy5maWxsQ2lyY2xlKGN4ICsgMC4xNiAqIGhzLCBjeSArIDAuMTYgKiBocywgaHMgKiAwLjE2KTtcbiAgICB9XG5cbiAgICAvLyAyLiBQdXJraW5qZSBjb25kdWN0aW9uIHBhdGh3YXkgZ2xvdyBhbG9uZyBzZXB0dW0gb24gQVYgY29udHJhY3Rpb25cbiAgICBpZiAodGhpcy5zaW0ucHVya2luamVHbG93ID4gMC4wMikge1xuICAgICAgY29uc3QgYSA9IHRoaXMuc2ltLnB1cmtpbmplR2xvdyAqIDAuODU7XG4gICAgICBnLmxpbmVTdHlsZSgzLjUsIDB4ZmJiZjI0LCBhKTtcbiAgICAgIGcuYmVnaW5QYXRoKCk7XG4gICAgICBnLm1vdmVUbyhjeCAtIDAuMDIgKiBocywgY3kgLSAwLjA0ICogaHMpO1xuICAgICAgZy5saW5lVG8oY3ggKyAwLjAxICogaHMsIGN5ICsgMC4zMyAqIGhzKTtcbiAgICAgIGcuc3Ryb2tlUGF0aCgpO1xuICAgICAgLy8gTGVmdCAmIHJpZ2h0IHZlbnRyaWN1bGFyIGJyYW5jaGVzXG4gICAgICBnLmxpbmVTdHlsZSgyLjUsIDB4ZmRlNjhhLCBhICogMC44KTtcbiAgICAgIGcuYmVnaW5QYXRoKCk7XG4gICAgICBnLm1vdmVUbyhjeCArIDAuMDEgKiBocywgY3kgKyAwLjMzICogaHMpO1xuICAgICAgZy5saW5lVG8oY3ggLSAwLjI2ICogaHMsIGN5ICsgMC4xNSAqIGhzKTtcbiAgICAgIGcubW92ZVRvKGN4ICsgMC4wMSAqIGhzLCBjeSArIDAuMzMgKiBocyk7XG4gICAgICBnLmxpbmVUbyhjeCArIDAuMzEgKiBocywgY3kgKyAwLjEzICogaHMpO1xuICAgICAgZy5zdHJva2VQYXRoKCk7XG4gICAgfVxuXG4gICAgLy8gMy4gRm91ciBBbmltYXRlZCBPbmUtV2F5IFZhbHZlc1xuICAgIGNvbnN0IGRyYXdWYWx2ZSA9IChcbiAgICAgIHZ4OiBudW1iZXIsXG4gICAgICB2eTogbnVtYmVyLFxuICAgICAgYW5nbGVSYWQ6IG51bWJlcixcbiAgICAgIG9wZW5WYWw6IG51bWJlcixcbiAgICAgIGJhY2tmbG93Rmxhc2g6IG51bWJlcixcbiAgICAgIGJhc2VDb2xvcjogbnVtYmVyLFxuICAgICkgPT4ge1xuICAgICAgY29uc3QgbGVhZkxlbiA9IGhzICogMC4wNjg7XG4gICAgICBjb25zdCBzcHJlYWQgPSBocyAqIDAuMDU2O1xuICAgICAgY29uc3QgY29sb3IgPSBiYWNrZmxvd0ZsYXNoID4gMC4xID8gMHhmYmJmMjQgOiBiYXNlQ29sb3I7XG4gICAgICBjb25zdCBjb3MgPSBNYXRoLmNvcyhhbmdsZVJhZCk7XG4gICAgICBjb25zdCBzaW4gPSBNYXRoLnNpbihhbmdsZVJhZCk7XG5cbiAgICAgIC8vIEhpbmdlcyBvbiBsZWZ0IGFuZCByaWdodCBvZiB2YWx2ZSB0aHJvYXRcbiAgICAgIGNvbnN0IGx4ID0gdnggLSBjb3MgKiBzcHJlYWQ7XG4gICAgICBjb25zdCBseSA9IHZ5IC0gc2luICogc3ByZWFkO1xuICAgICAgY29uc3QgcnggPSB2eCArIGNvcyAqIHNwcmVhZDtcbiAgICAgIGNvbnN0IHJ5ID0gdnkgKyBzaW4gKiBzcHJlYWQ7XG5cbiAgICAgIC8vIE5vcm1hbCBwb2ludGluZyBpbiBmb3J3YXJkIGZsb3cgZGlyZWN0aW9uXG4gICAgICBjb25zdCBmeCA9IC1zaW47XG4gICAgICBjb25zdCBmeSA9IGNvcztcblxuICAgICAgLy8gVGlwcyBzd2luZyBvcGVuIGluIGZvcndhcmQgZGlyZWN0aW9uIChvcGVuVmFsID4gMCkgb3IgYnVja2xlIGJhY2t3YXJkIChvcGVuVmFsIDwgMClcbiAgICAgIGNvbnN0IHRpcERpc3QgPSBvcGVuVmFsICogbGVhZkxlbiAqIDAuOTU7XG4gICAgICBjb25zdCBnYXAgPSBNYXRoLm1heCgwLCBvcGVuVmFsKSAqIHNwcmVhZCAqIDAuNjU7XG5cbiAgICAgIGNvbnN0IGxUaXBYID0gdnggLSBjb3MgKiBnYXAgKyBmeCAqIHRpcERpc3Q7XG4gICAgICBjb25zdCBsVGlwWSA9IHZ5IC0gc2luICogZ2FwICsgZnkgKiB0aXBEaXN0O1xuICAgICAgY29uc3QgclRpcFggPSB2eCArIGNvcyAqIGdhcCArIGZ4ICogdGlwRGlzdDtcbiAgICAgIGNvbnN0IHJUaXBZID0gdnkgKyBzaW4gKiBnYXAgKyBmeSAqIHRpcERpc3Q7XG5cbiAgICAgIGcubGluZVN0eWxlKDQsIDB4MDUwYTE0LCAwLjg1KTtcbiAgICAgIGcuYmVnaW5QYXRoKCk7XG4gICAgICBnLm1vdmVUbyhseCwgbHkpO1xuICAgICAgZy5saW5lVG8obFRpcFgsIGxUaXBZKTtcbiAgICAgIGcubW92ZVRvKHJ4LCByeSk7XG4gICAgICBnLmxpbmVUbyhyVGlwWCwgclRpcFkpO1xuICAgICAgZy5zdHJva2VQYXRoKCk7XG5cbiAgICAgIGcubGluZVN0eWxlKDIuOCwgY29sb3IsIDAuOTYpO1xuICAgICAgZy5iZWdpblBhdGgoKTtcbiAgICAgIGcubW92ZVRvKGx4LCBseSk7XG4gICAgICBnLmxpbmVUbyhsVGlwWCwgbFRpcFkpO1xuICAgICAgZy5tb3ZlVG8ocngsIHJ5KTtcbiAgICAgIGcubGluZVRvKHJUaXBYLCByVGlwWSk7XG4gICAgICBnLnN0cm9rZVBhdGgoKTtcblxuICAgICAgLy8gSGluZ2UgZG90c1xuICAgICAgZy5maWxsU3R5bGUoMHhmZmZmZmYsIDAuOSk7XG4gICAgICBnLmZpbGxDaXJjbGUobHgsIGx5LCAyLjUpO1xuICAgICAgZy5maWxsQ2lyY2xlKHJ4LCByeSwgMi41KTtcbiAgICB9O1xuXG4gICAgLy8gVHJpY3VzcGlkIChSQSAtPiBSViwgZmxvdyBkb3dud2FyZClcbiAgICBkcmF3VmFsdmUoXG4gICAgICBjeCAtIDAuMjIgKiBocyxcbiAgICAgIGN5IC0gMC4wMiAqIGhzLFxuICAgICAgMC4xOCxcbiAgICAgIHRoaXMuc2ltLnZhbHZlcy50cmljdXNwaWQub3BlbixcbiAgICAgIHRoaXMuc2ltLnZhbHZlcy50cmljdXNwaWQuYmFja2Zsb3dGbGFzaCxcbiAgICAgIDB4N2RkM2ZjLFxuICAgICk7XG4gICAgLy8gUHVsbW9uYXJ5IChSViAtPiBQdWxtb25hcnkgQXJ0ZXJ5LCBmbG93IHVwd2FyZClcbiAgICBkcmF3VmFsdmUoXG4gICAgICBjeCAtIDAuMDggKiBocyxcbiAgICAgIGN5IC0gMC4wOCAqIGhzLFxuICAgICAgTWF0aC5QSSxcbiAgICAgIHRoaXMuc2ltLnZhbHZlcy5wdWxtb25hcnkub3BlbixcbiAgICAgIHRoaXMuc2ltLnZhbHZlcy5wdWxtb25hcnkuYmFja2Zsb3dGbGFzaCxcbiAgICAgIDB4MzhiZGY4LFxuICAgICk7XG4gICAgLy8gTWl0cmFsIChMQSAtPiBMViwgZmxvdyBkb3dud2FyZClcbiAgICBkcmF3VmFsdmUoXG4gICAgICBjeCArIDAuMTggKiBocyxcbiAgICAgIGN5IC0gMC4wMyAqIGhzLFxuICAgICAgLTAuMTUsXG4gICAgICB0aGlzLnNpbS52YWx2ZXMubWl0cmFsLm9wZW4sXG4gICAgICB0aGlzLnNpbS52YWx2ZXMubWl0cmFsLmJhY2tmbG93Rmxhc2gsXG4gICAgICAweGZkYTRhZixcbiAgICApO1xuICAgIC8vIEFvcnRpYyAoTFYgLT4gQW9ydGEsIGZsb3cgdXB3YXJkKVxuICAgIGRyYXdWYWx2ZShcbiAgICAgIGN4ICsgMC4wNiAqIGhzLFxuICAgICAgY3kgLSAwLjA5ICogaHMsXG4gICAgICBNYXRoLlBJLFxuICAgICAgdGhpcy5zaW0udmFsdmVzLmFvcnRpYy5vcGVuLFxuICAgICAgdGhpcy5zaW0udmFsdmVzLmFvcnRpYy5iYWNrZmxvd0ZsYXNoLFxuICAgICAgMHhmNDNmNWUsXG4gICAgKTtcblxuICAgIC8vIDQuIFNBIE5vZGUgJiBBViBOb2RlIEVsZWN0cmljYWwgUGFjZW1ha2VycyArIENvbnZlcmdpbmcgVGltaW5nIFJpbmdzXG4gICAgY29uc3Qgc2FYID0gY3ggLSAwLjMwICogaHM7XG4gICAgY29uc3Qgc2FZID0gY3kgLSAwLjI1ICogaHM7XG4gICAgY29uc3QgYXZYID0gY3ggLSAwLjAyICogaHM7XG4gICAgY29uc3QgYXZZID0gY3kgLSAwLjA0ICogaHM7XG5cbiAgICBjb25zdCBub2RlUiA9IGhzICogMC4wNDY7XG4gICAgY29uc3Qgc2FBcHByb2FjaCA9IHRoaXMuc2ltLmdldFNhQXBwcm9hY2goKTtcbiAgICBjb25zdCBhdkFwcHJvYWNoID0gdGhpcy5zaW0uZ2V0QXZBcHByb2FjaCgpO1xuXG4gICAgLy8gU0EgY29udmVyZ2luZyBhcHByb2FjaCByaW5nXG4gICAgaWYgKHRoaXMuc2ltLnNjcmVlbiA9PT0gJ3BsYXlpbmcnICYmIHNhQXBwcm9hY2ggPiAwICYmICF0aGlzLnNpbS5zYUZpcmVkVGhpc0N5Y2xlKSB7XG4gICAgICBjb25zdCByID0gbm9kZVIgKyAoMSAtIHNhQXBwcm9hY2gpICogaHMgKiAwLjE2O1xuICAgICAgZy5saW5lU3R5bGUoMy4yLCAweDM4YmRmOCwgMC4zNSArIHNhQXBwcm9hY2ggKiAwLjY1KTtcbiAgICAgIGcuc3Ryb2tlQ2lyY2xlKHNhWCwgc2FZLCByKTtcbiAgICB9XG5cbiAgICAvLyBBViBjb252ZXJnaW5nIGFwcHJvYWNoIHJpbmdcbiAgICBpZiAodGhpcy5zaW0uc2NyZWVuID09PSAncGxheWluZycgJiYgYXZBcHByb2FjaCA+IDAgJiYgIXRoaXMuc2ltLmF2RmlyZWRUaGlzQ3ljbGUpIHtcbiAgICAgIGNvbnN0IHIgPSBub2RlUiArICgxIC0gYXZBcHByb2FjaCkgKiBocyAqIDAuMTY7XG4gICAgICBnLmxpbmVTdHlsZSgzLjIsIDB4ZmI3MTg1LCAwLjM1ICsgYXZBcHByb2FjaCAqIDAuNjUpO1xuICAgICAgZy5zdHJva2VDaXJjbGUoYXZYLCBhdlksIHIpO1xuICAgIH1cblxuICAgIC8vIFNBIE5vZGUgZ2xvd2luZyBjb3JlXG4gICAgZy5maWxsU3R5bGUoMHgwZWE1ZTksIDAuMzUgKyB0aGlzLnNpbS5hdHJpYWxTcXVlZXplICogMC40KTtcbiAgICBnLmZpbGxDaXJjbGUoc2FYLCBzYVksIG5vZGVSICogMS41NSk7XG4gICAgZy5maWxsU3R5bGUoMHgzOGJkZjgsIDAuOTUpO1xuICAgIGcuZmlsbENpcmNsZShzYVgsIHNhWSwgbm9kZVIpO1xuICAgIGcubGluZVN0eWxlKDIsIDB4ZTBmMmZlLCAwLjk1KTtcbiAgICBnLnN0cm9rZUNpcmNsZShzYVgsIHNhWSwgbm9kZVIpO1xuXG4gICAgLy8gQVYgTm9kZSBnbG93aW5nIGNvcmVcbiAgICBnLmZpbGxTdHlsZSgweGUxMWQ0OCwgMC4zNSArIHRoaXMuc2ltLnZlbnRyaWN1bGFyU3F1ZWV6ZSAqIDAuNDUpO1xuICAgIGcuZmlsbENpcmNsZShhdlgsIGF2WSwgbm9kZVIgKiAxLjU1KTtcbiAgICBnLmZpbGxTdHlsZSgweGZiYmYyNCwgMC45NSk7XG4gICAgZy5maWxsQ2lyY2xlKGF2WCwgYXZZLCBub2RlUik7XG4gICAgZy5saW5lU3R5bGUoMiwgMHhmZmZiZWIsIDAuOTUpO1xuICAgIGcuc3Ryb2tlQ2lyY2xlKGF2WCwgYXZZLCBub2RlUik7XG5cbiAgICAvLyA1LiBFeHBhbmRpbmcgRWxlY3RyaWNhbCBQdWxzZSBSaW5nc1xuICAgIGZvciAoY29uc3QgcmluZyBvZiB0aGlzLnNpbS5yaW5ncykge1xuICAgICAgY29uc3QgcCA9IHJpbmcuYWdlIC8gcmluZy5tYXhBZ2U7XG4gICAgICBjb25zdCByYWRpdXMgPSAoMC4wNCArIHAgKiByaW5nLm1heFJhZGl1cykgKiBocztcbiAgICAgIGNvbnN0IGFscGhhID0gKDEgLSBwKSAqIDAuODU7XG4gICAgICBjb25zdCBjb2xvciA9XG4gICAgICAgIHJpbmcua2luZCA9PT0gJ3NhJ1xuICAgICAgICAgID8gMHgzOGJkZjhcbiAgICAgICAgICA6IHJpbmcua2luZCA9PT0gJ2F2J1xuICAgICAgICAgICAgPyAweGZiYmYyNFxuICAgICAgICAgICAgOiByaW5nLmtpbmQgPT09ICdmaWInXG4gICAgICAgICAgICAgID8gMHhmNDcyYjZcbiAgICAgICAgICAgICAgOiAweGY0M2Y1ZTtcbiAgICAgIGcubGluZVN0eWxlKDMuNSAqICgxIC0gcCAqIDAuNSksIGNvbG9yLCBhbHBoYSk7XG4gICAgICBnLnN0cm9rZUNpcmNsZShjeCArIHJpbmcubnggKiBocywgY3kgKyByaW5nLm55ICogaHMsIHJhZGl1cyk7XG4gICAgfVxuXG4gICAgLy8gNi4gSXJyaXRhYmxlIEZpYnJpbGxhdGlvbiBFY3RvcGljIFNwYXJrc1xuICAgIGZvciAoY29uc3Qgc3Agb2YgdGhpcy5zaW0uZmliU3BhcmtzKSB7XG4gICAgICBjb25zdCBzeCA9IGN4ICsgc3AubnggKiBocztcbiAgICAgIGNvbnN0IHN5ID0gY3kgKyBzcC5ueSAqIGhzO1xuICAgICAgY29uc3QgcmVtYWluID0gMSAtIHNwLmFnZSAvIHNwLm1heEFnZTtcbiAgICAgIGNvbnN0IHB1bHNlID0gMSArIE1hdGguc2luKHNwLnB1bHNlUGhhc2UpICogMC4xNjtcbiAgICAgIGNvbnN0IGJhc2VSID0gaHMgKiAwLjA1MiAqIHB1bHNlO1xuXG4gICAgICAvLyBPdXRlciBjb3VudGRvd24gcmluZ1xuICAgICAgZy5saW5lU3R5bGUoMy41LCAweGY0NzJiNiwgMC45NSk7XG4gICAgICBnLmJlZ2luUGF0aCgpO1xuICAgICAgZy5hcmMoc3gsIHN5LCBiYXNlUiAqIDEuNjUsIC1NYXRoLlBJIC8gMiwgLU1hdGguUEkgLyAyICsgTWF0aC5QSSAqIDIgKiByZW1haW4sIGZhbHNlKTtcbiAgICAgIGcuc3Ryb2tlUGF0aCgpO1xuXG4gICAgICAvLyBDcmFja2xpbmcgZWxlY3RyaWMgc3RhcmJ1cnN0XG4gICAgICBnLmZpbGxTdHlsZSgweGY0NzJiNiwgMC40NSk7XG4gICAgICBnLmZpbGxDaXJjbGUoc3gsIHN5LCBiYXNlUiAqIDEuMjUpO1xuICAgICAgZy5maWxsU3R5bGUoMHhmZWYwOGEsIDAuOTYpO1xuICAgICAgZy5maWxsQ2lyY2xlKHN4LCBzeSwgYmFzZVIgKiAwLjU1KTtcblxuICAgICAgZy5saW5lU3R5bGUoMiwgMHhmZWYwOGEsIDAuOSk7XG4gICAgICBmb3IgKGxldCBrID0gMDsgayA8IDY7IGsrKykge1xuICAgICAgICBjb25zdCBhbmcgPSAoayAvIDYpICogTWF0aC5QSSAqIDIgKyBzcC5wdWxzZVBoYXNlICogMC4zNTtcbiAgICAgICAgZy5iZWdpblBhdGgoKTtcbiAgICAgICAgZy5tb3ZlVG8oc3ggKyBNYXRoLmNvcyhhbmcpICogYmFzZVIgKiAwLjUsIHN5ICsgTWF0aC5zaW4oYW5nKSAqIGJhc2VSICogMC41KTtcbiAgICAgICAgZy5saW5lVG8oc3ggKyBNYXRoLmNvcyhhbmcpICogYmFzZVIgKiAxLjQ1LCBzeSArIE1hdGguc2luKGFuZykgKiBiYXNlUiAqIDEuNDUpO1xuICAgICAgICBnLnN0cm9rZVBhdGgoKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGRyYXdFY2dTdHJpcCgpOiB2b2lkIHtcbiAgICBjb25zdCBnID0gdGhpcy5lY2dHZnghO1xuICAgIGcuY2xlYXIoKTtcbiAgICBpZiAodGhpcy5zaW0uc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcblxuICAgIGNvbnN0IHsgZWNnWCwgZWNnWSwgZWNnVywgZWNnSCB9ID0gdGhpcy5sYXlvdXQ7XG4gICAgLy8gT3NjaWxsb3Njb3BlIGJhY2tpbmcgcGxhdGVcbiAgICBnLmZpbGxTdHlsZSgweDA2MGQxYSwgMC44Mik7XG4gICAgZy5maWxsUm91bmRlZFJlY3QoZWNnWCwgZWNnWSwgZWNnVywgZWNnSCwgOCk7XG4gICAgZy5saW5lU3R5bGUoMSwgMHgzOGJkZjgsIDAuMyk7XG4gICAgZy5zdHJva2VSb3VuZGVkUmVjdChlY2dYLCBlY2dZLCBlY2dXLCBlY2dILCA4KTtcblxuICAgIC8vIFN1YnRsZSBiYXNlbGluZVxuICAgIGNvbnN0IG1pZFkgPSBlY2dZICsgZWNnSCAqIDAuNTg7XG4gICAgZy5saW5lU3R5bGUoMSwgMHgzMzQxNTUsIDAuNDUpO1xuICAgIGcuYmVnaW5QYXRoKCk7XG4gICAgZy5tb3ZlVG8oZWNnWCArIDgsIG1pZFkpO1xuICAgIGcubGluZVRvKGVjZ1ggKyBlY2dXIC0gOCwgbWlkWSk7XG4gICAgZy5zdHJva2VQYXRoKCk7XG5cbiAgICAvLyBXYXZlZm9ybSB0cmFjZVxuICAgIGNvbnN0IHNhbXBsZXMgPSB0aGlzLnNpbS5lY2dTYW1wbGVzO1xuICAgIGNvbnN0IGNvbG9yID1cbiAgICAgIHRoaXMuc2ltLmZpYlNwYXJrcy5sZW5ndGggPiAwXG4gICAgICAgID8gMHhmNDcyYjZcbiAgICAgICAgOiB0aGlzLnNpbS5iYWNrZmxvd1RpbWVyID4gMFxuICAgICAgICAgID8gMHhmYjcxODVcbiAgICAgICAgICA6IDB4MzRkMzk5O1xuICAgIGcubGluZVN0eWxlKDIuMiwgY29sb3IsIDAuOTUpO1xuICAgIGcuYmVnaW5QYXRoKCk7XG4gICAgY29uc3QgaW5uZXJXID0gZWNnVyAtIDE2O1xuICAgIGNvbnN0IGFtcCA9IGVjZ0ggKiAwLjQ0O1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgc2FtcGxlcy5sZW5ndGg7IGkrKykge1xuICAgICAgY29uc3QgeCA9IGVjZ1ggKyA4ICsgKGkgLyAoc2FtcGxlcy5sZW5ndGggLSAxKSkgKiBpbm5lclc7XG4gICAgICBjb25zdCB5ID0gbWlkWSAtIHNhbXBsZXNbaV0gKiBhbXA7XG4gICAgICBpZiAoaSA9PT0gMCkgZy5tb3ZlVG8oeCwgeSk7XG4gICAgICBlbHNlIGcubGluZVRvKHgsIHkpO1xuICAgIH1cbiAgICBnLnN0cm9rZVBhdGgoKTtcbiAgfVxuXG4gIHByaXZhdGUgc3luY0Zsb2F0aW5nQ3VlcyhjeDogbnVtYmVyLCBjeTogbnVtYmVyLCBoczogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgYWN0aXZlSWRzID0gbmV3IFNldDxudW1iZXI+KCk7XG4gICAgZm9yIChjb25zdCBjIG9mIHRoaXMuc2ltLmN1ZXMpIHtcbiAgICAgIGFjdGl2ZUlkcy5hZGQoYy5pZCk7XG4gICAgICBsZXQgdHh0ID0gdGhpcy5jdWVQb29sLmdldChjLmlkKTtcbiAgICAgIGlmICghdHh0KSB7XG4gICAgICAgIHR4dCA9IHRoaXMuYWRkXG4gICAgICAgICAgLnRleHQoMCwgMCwgYy50ZXh0LCB7XG4gICAgICAgICAgICBmb250RmFtaWx5OiAnXCJDaGFrcmEgUGV0Y2hcIiwgc2Fucy1zZXJpZicsXG4gICAgICAgICAgICBmb250U2l6ZTogJzE1cHgnLFxuICAgICAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICAgICAgICBjb2xvcjogYy5jb2xvcixcbiAgICAgICAgICAgIHN0cm9rZTogJyMwNDA4MTInLFxuICAgICAgICAgICAgc3Ryb2tlVGhpY2tuZXNzOiA0LFxuICAgICAgICAgIH0pXG4gICAgICAgICAgLnNldE9yaWdpbigwLjUsIDAuNSlcbiAgICAgICAgICAuc2V0RGVwdGgoMTIpO1xuICAgICAgICB0aGlzLmN1ZVBvb2wuc2V0KGMuaWQsIHR4dCk7XG4gICAgICB9XG4gICAgICBjb25zdCBwID0gYy5hZ2UgLyBjLm1heEFnZTtcbiAgICAgIHR4dC5zZXRQb3NpdGlvbihjeCArIGMubnggKiBocywgY3kgKyBjLm55ICogaHMgLSBwICogMzQpO1xuICAgICAgdHh0LnNldEFscGhhKE1hdGgubWF4KDAsIDEgLSBwICogcCkpO1xuICAgIH1cblxuICAgIGZvciAoY29uc3QgW2lkLCB0eHRdIG9mIHRoaXMuY3VlUG9vbC5lbnRyaWVzKCkpIHtcbiAgICAgIGlmICghYWN0aXZlSWRzLmhhcyhpZCkpIHtcbiAgICAgICAgdHh0LmRlc3Ryb3koKTtcbiAgICAgICAgdGhpcy5jdWVQb29sLmRlbGV0ZShpZCk7XG4gICAgICB9XG4gICAgfVxuICB9XG59XG4iLCAiaW1wb3J0IHR5cGUge1xuICBCbG9vZFBhcnRpY2xlLFxuICBFeGVydGlvblBoYXNlQ29uZmlnLFxuICBGaWJyaWxsYXRpb25TcGFyayxcbiAgRmxvYXRpbmdDdWUsXG4gIEdhbWVQdWJsaWNTdGF0ZSxcbiAgR2FtZVNjcmVlbixcbiAgUHVsc2VSaW5nLFxuICBTaW1FdmVudCxcbiAgVmFsdmVTdGF0ZSxcbn0gZnJvbSAnLi90eXBlcyc7XG5cbmV4cG9ydCBjb25zdCBFWEVSVElPTl9QSEFTRVM6IEV4ZXJ0aW9uUGhhc2VDb25maWdbXSA9IFtcbiAge1xuICAgIGlkOiAncmVzdGluZycsXG4gICAgbGFiZWw6ICdSRVNUSU5HIFNMRUVQJyxcbiAgICBzdGFydEJwbTogNjIsXG4gICAgZW5kQnBtOiA2MixcbiAgICBkdXJhdGlvblNlYzogMTUsXG4gICAgc3Ryb2tlQmFzZU1sOiA2OCxcbiAgICBpc1JhbXA6IGZhbHNlLFxuICAgIGhhc0ZpYnJpbGxhdGlvbjogZmFsc2UsXG4gIH0sXG4gIHtcbiAgICBpZDogJ3JhbXBfd2FsaycsXG4gICAgbGFiZWw6ICdSQU1QIFVQIFx1MDBCNyBXQUtFJyxcbiAgICBzdGFydEJwbTogNjIsXG4gICAgZW5kQnBtOiA5NixcbiAgICBkdXJhdGlvblNlYzogMTEsXG4gICAgc3Ryb2tlQmFzZU1sOiA4NCxcbiAgICBpc1JhbXA6IHRydWUsXG4gICAgaGFzRmlicmlsbGF0aW9uOiBmYWxzZSxcbiAgfSxcbiAge1xuICAgIGlkOiAnd2FsaycsXG4gICAgbGFiZWw6ICdCUklTSyBXQUxLJyxcbiAgICBzdGFydEJwbTogOTYsXG4gICAgZW5kQnBtOiA5NixcbiAgICBkdXJhdGlvblNlYzogMTQsXG4gICAgc3Ryb2tlQmFzZU1sOiA5NSxcbiAgICBpc1JhbXA6IGZhbHNlLFxuICAgIGhhc0ZpYnJpbGxhdGlvbjogZmFsc2UsXG4gIH0sXG4gIHtcbiAgICBpZDogJ3JhbXBfc3ByaW50JyxcbiAgICBsYWJlbDogJ1NQUklOVCBTVVJHRSBcdTAwQjcgTUFUQ0ggQkVBVCcsXG4gICAgc3RhcnRCcG06IDk2LFxuICAgIGVuZEJwbTogMTMyLFxuICAgIGR1cmF0aW9uU2VjOiAxMCxcbiAgICBzdHJva2VCYXNlTWw6IDExMixcbiAgICBpc1JhbXA6IHRydWUsXG4gICAgaGFzRmlicmlsbGF0aW9uOiBmYWxzZSxcbiAgfSxcbiAge1xuICAgIGlkOiAnc3ByaW50JyxcbiAgICBsYWJlbDogJ0ZVTEwgU1BSSU5UIFx1MDBCNyBGSUIgQUxFUlQnLFxuICAgIHN0YXJ0QnBtOiAxMzIsXG4gICAgZW5kQnBtOiAxMzYsXG4gICAgZHVyYXRpb25TZWM6IDE5LFxuICAgIHN0cm9rZUJhc2VNbDogMTI4LFxuICAgIGlzUmFtcDogZmFsc2UsXG4gICAgaGFzRmlicmlsbGF0aW9uOiB0cnVlLFxuICB9LFxuICB7XG4gICAgaWQ6ICdjb29sZG93bicsXG4gICAgbGFiZWw6ICdSRUNPVkVSWSBDT09MLURPV04nLFxuICAgIHN0YXJ0QnBtOiAxMzIsXG4gICAgZW5kQnBtOiA2NixcbiAgICBkdXJhdGlvblNlYzogOSxcbiAgICBzdHJva2VCYXNlTWw6IDgwLFxuICAgIGlzUmFtcDogdHJ1ZSxcbiAgICBoYXNGaWJyaWxsYXRpb246IGZhbHNlLFxuICB9LFxuXTtcblxuLyoqIFBoeXNpb2xvZ2ljYWwgQVYgdGFyZ2V0IG9mZnNldCBpbnNpZGUgYSAwLi4xIGNhcmRpYWMgY3ljbGUgKi9cbmV4cG9ydCBjb25zdCBBVl9UQVJHRVRfUEhBU0UgPSAwLjI5O1xuXG5leHBvcnQgY2xhc3MgQ2FyZGlhY1NpbSB7XG4gIHB1YmxpYyBzY3JlZW46IEdhbWVTY3JlZW4gPSAndGl0bGUnO1xuICBwdWJsaWMgc3RhbWluYSA9IDEwMDtcbiAgcHVibGljIHNjb3JlID0gMDtcbiAgcHVibGljIGhpZ2hTY29yZSA9IDA7XG4gIHB1YmxpYyBzdHJlYWsgPSAwO1xuICBwdWJsaWMgYmVzdFN0cmVhayA9IDA7XG4gIHB1YmxpYyB0b3RhbEJlYXRzID0gMDtcbiAgcHVibGljIGN5Y2xlTnVtYmVyID0gMTtcblxuICBwdWJsaWMgcGhhc2VJbmRleCA9IDA7XG4gIHB1YmxpYyBwaGFzZUVsYXBzZWQgPSAwO1xuICBwdWJsaWMgdGFyZ2V0QnBtID0gNjI7XG4gIHB1YmxpYyBhY3R1YWxCcG0gPSA2MjtcbiAgcHVibGljIHN0cm9rZVZvbHVtZSA9IDY4O1xuXG4gIC8qKiBCZWF0IHBoYXNlIGluIFswLCAxKTsgU0EgZmlyZXMgYXJvdW5kIDAuMCwgQVYgZmlyZXMgYXJvdW5kIEFWX1RBUkdFVF9QSEFTRSAqL1xuICBwdWJsaWMgYmVhdFBoYXNlID0gMC43MjtcbiAgcHVibGljIHNhRmlyZWRUaGlzQ3ljbGUgPSBmYWxzZTtcbiAgcHVibGljIGF2RmlyZWRUaGlzQ3ljbGUgPSBmYWxzZTtcbiAgcHJpdmF0ZSBzYU1pc3NDaGVja2VkID0gZmFsc2U7XG4gIHByaXZhdGUgYXZNaXNzQ2hlY2tlZCA9IGZhbHNlO1xuICBwcml2YXRlIGxhc3RTYVRpbWUgPSAtMTtcbiAgcHVibGljIHNpbVRpbWUgPSAwO1xuXG4gIC8qKiBWaXN1YWwgLyBwaHlzaW9sb2dpY2FsIGZlZWRiYWNrIHRpbWVycyAqL1xuICBwdWJsaWMgYXRyaWFsU3F1ZWV6ZSA9IDA7XG4gIHB1YmxpYyB2ZW50cmljdWxhclNxdWVlemUgPSAwO1xuICBwdWJsaWMgcHVya2luamVHbG93ID0gMDtcbiAgcHVibGljIGJhY2tmbG93VGltZXIgPSAwO1xuICBwdWJsaWMgZmxvd1ZlbG9jaXR5ID0gMC4yODtcbiAgcHVibGljIGFsZXJ0VGV4dCA9ICcnO1xuICBwdWJsaWMgYWxlcnRLaW5kOiAnaW5mbycgfCAnd2FybicgfCAnZmliJyB8ICdyYW1wJyA9ICdpbmZvJztcbiAgcHVibGljIGFsZXJ0VGltZXIgPSAwO1xuICBwdWJsaWMgZ2FtZU92ZXJSZWFzb24gPVxuICAgICdWYWx2ZSBiYWNrZmxvdyBhbmQgYXJyaHl0aG1pYSBkcmFpbmVkIHN5c3RlbWljIG94eWdlbi4gUmVjYWxpYnJhdGUgdGhlIHBhY2VtYWtlciBhbmQgcmVzdGFydCBjaXJjdWxhdGlvbi4nO1xuXG4gIHB1YmxpYyB2YWx2ZXM6IFJlY29yZDxWYWx2ZVN0YXRlWydpZCddLCBWYWx2ZVN0YXRlPiA9IHtcbiAgICB0cmljdXNwaWQ6IHsgaWQ6ICd0cmljdXNwaWQnLCBvcGVuOiAwLCB0YXJnZXRPcGVuOiAwLCBiYWNrZmxvd0ZsYXNoOiAwIH0sXG4gICAgcHVsbW9uYXJ5OiB7IGlkOiAncHVsbW9uYXJ5Jywgb3BlbjogMCwgdGFyZ2V0T3BlbjogMCwgYmFja2Zsb3dGbGFzaDogMCB9LFxuICAgIG1pdHJhbDogeyBpZDogJ21pdHJhbCcsIG9wZW46IDAsIHRhcmdldE9wZW46IDAsIGJhY2tmbG93Rmxhc2g6IDAgfSxcbiAgICBhb3J0aWM6IHsgaWQ6ICdhb3J0aWMnLCBvcGVuOiAwLCB0YXJnZXRPcGVuOiAwLCBiYWNrZmxvd0ZsYXNoOiAwIH0sXG4gIH07XG5cbiAgcHVibGljIHJpbmdzOiBQdWxzZVJpbmdbXSA9IFtdO1xuICBwdWJsaWMgZmliU3BhcmtzOiBGaWJyaWxsYXRpb25TcGFya1tdID0gW107XG4gIHB1YmxpYyBjdWVzOiBGbG9hdGluZ0N1ZVtdID0gW107XG4gIHB1YmxpYyBibG9vZDogQmxvb2RQYXJ0aWNsZVtdID0gW107XG5cbiAgLyoqIFJlYWwtdGltZSBFQ0cgb3NjaWxsb3Njb3BlIGJ1ZmZlciAoMTIwIHNhbXBsZXMgaW4gLTEuLjEpICovXG4gIHB1YmxpYyBlY2dTYW1wbGVzOiBudW1iZXJbXSA9IG5ldyBBcnJheSgxMjApLmZpbGwoMCk7XG4gIHByaXZhdGUgZWNnQWNjdW0gPSAwO1xuICBwcml2YXRlIGVjZ0ltcHVsc2VRdWV1ZSA9IDA7XG4gIHByaXZhdGUgZWNnUFdhdmUgPSAwO1xuICBwcml2YXRlIGVjZ1FycyA9IDA7XG4gIHByaXZhdGUgZWNnVFdhdmUgPSAwO1xuXG4gIHByaXZhdGUgbmV4dElkID0gMTtcbiAgcHJpdmF0ZSBmaWJDb29sZG93biA9IDIuNDtcbiAgcHJpdmF0ZSBwZW5kaW5nRXZlbnRzOiBTaW1FdmVudFtdID0gW107XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgdGhpcy5pbml0Qmxvb2RQYXJ0aWNsZXMoKTtcbiAgfVxuXG4gIHByaXZhdGUgaW5pdEJsb29kUGFydGljbGVzKCk6IHZvaWQge1xuICAgIHRoaXMuYmxvb2QgPSBbXTtcbiAgICBjb25zdCBwZXJMb29wID0gNDI7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBwZXJMb29wOyBpKyspIHtcbiAgICAgIHRoaXMuYmxvb2QucHVzaCh7XG4gICAgICAgIGxvb3A6ICdwdWxtb25hcnknLFxuICAgICAgICB0OiBpIC8gcGVyTG9vcCxcbiAgICAgICAgbGFuZU9mZnNldDogKChpICUgMykgLSAxKSAqIDAuMjgsXG4gICAgICAgIHNpemU6IDMuNSArIChpICUgMykgKiAwLjg1LFxuICAgICAgICBzcGVlZE11bDogMC45MiArIChpICUgNCkgKiAwLjA1LFxuICAgICAgfSk7XG4gICAgICB0aGlzLmJsb29kLnB1c2goe1xuICAgICAgICBsb29wOiAnc3lzdGVtaWMnLFxuICAgICAgICB0OiBpIC8gcGVyTG9vcCxcbiAgICAgICAgbGFuZU9mZnNldDogKChpICUgMykgLSAxKSAqIDAuMjgsXG4gICAgICAgIHNpemU6IDMuOCArIChpICUgMykgKiAwLjksXG4gICAgICAgIHNwZWVkTXVsOiAwLjk1ICsgKGkgJSA0KSAqIDAuMDUsXG4gICAgICB9KTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgZ2V0IGN1cnJlbnRQaGFzZSgpOiBFeGVydGlvblBoYXNlQ29uZmlnIHtcbiAgICByZXR1cm4gRVhFUlRJT05fUEhBU0VTW3RoaXMucGhhc2VJbmRleF0gPz8gRVhFUlRJT05fUEhBU0VTWzBdO1xuICB9XG5cbiAgcHVibGljIHJlc2V0UnVuKCk6IHZvaWQge1xuICAgIHRoaXMuc2NyZWVuID0gJ3BsYXlpbmcnO1xuICAgIHRoaXMuc3RhbWluYSA9IDEwMDtcbiAgICB0aGlzLnNjb3JlID0gMDtcbiAgICB0aGlzLnN0cmVhayA9IDA7XG4gICAgdGhpcy5iZXN0U3RyZWFrID0gMDtcbiAgICB0aGlzLnRvdGFsQmVhdHMgPSAwO1xuICAgIHRoaXMuY3ljbGVOdW1iZXIgPSAxO1xuICAgIHRoaXMucGhhc2VJbmRleCA9IDA7XG4gICAgdGhpcy5waGFzZUVsYXBzZWQgPSAwO1xuICAgIHRoaXMudGFyZ2V0QnBtID0gRVhFUlRJT05fUEhBU0VTWzBdLnN0YXJ0QnBtO1xuICAgIHRoaXMuYWN0dWFsQnBtID0gdGhpcy50YXJnZXRCcG07XG4gICAgdGhpcy5zdHJva2VWb2x1bWUgPSBFWEVSVElPTl9QSEFTRVNbMF0uc3Ryb2tlQmFzZU1sO1xuXG4gICAgLy8gU3RhcnQgYmVhdFBoYXNlIGF0IDAuNjIgc28gdGhlIHBsYXllciBnZXRzIGEgY2xlYW4gfjAuMzdzIGxlYWQtaW4gdG8gdGhlIGZpcnN0IFNBIGJlYXRcbiAgICB0aGlzLmJlYXRQaGFzZSA9IDAuNjI7XG4gICAgdGhpcy5zYUZpcmVkVGhpc0N5Y2xlID0gZmFsc2U7XG4gICAgdGhpcy5hdkZpcmVkVGhpc0N5Y2xlID0gZmFsc2U7XG4gICAgdGhpcy5zYU1pc3NDaGVja2VkID0gZmFsc2U7XG4gICAgdGhpcy5hdk1pc3NDaGVja2VkID0gZmFsc2U7XG4gICAgdGhpcy5sYXN0U2FUaW1lID0gLTE7XG4gICAgdGhpcy5zaW1UaW1lID0gMDtcblxuICAgIHRoaXMuYXRyaWFsU3F1ZWV6ZSA9IDA7XG4gICAgdGhpcy52ZW50cmljdWxhclNxdWVlemUgPSAwO1xuICAgIHRoaXMucHVya2luamVHbG93ID0gMDtcbiAgICB0aGlzLmJhY2tmbG93VGltZXIgPSAwO1xuICAgIHRoaXMuZmxvd1ZlbG9jaXR5ID0gMC4zNDtcblxuICAgIHRoaXMucmluZ3MgPSBbXTtcbiAgICB0aGlzLmZpYlNwYXJrcyA9IFtdO1xuICAgIHRoaXMuY3VlcyA9IFtdO1xuICAgIHRoaXMuZmliQ29vbGRvd24gPSAyLjI7XG4gICAgdGhpcy5lY2dTYW1wbGVzLmZpbGwoMCk7XG4gICAgdGhpcy5zZXRBbGVydCgnU1lOQyBTQSAtPiBBViBPTiBUSEUgQ09OVkVSR0lORyBSSU5HUycsICdpbmZvJywgMy4wKTtcblxuICAgIGZvciAoY29uc3QgdiBvZiBPYmplY3QudmFsdWVzKHRoaXMudmFsdmVzKSkge1xuICAgICAgdi5vcGVuID0gMDtcbiAgICAgIHYudGFyZ2V0T3BlbiA9IDA7XG4gICAgICB2LmJhY2tmbG93Rmxhc2ggPSAwO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBzZXRBbGVydChcbiAgICB0ZXh0OiBzdHJpbmcsXG4gICAga2luZDogJ2luZm8nIHwgJ3dhcm4nIHwgJ2ZpYicgfCAncmFtcCcsXG4gICAgZHVyYXRpb25TZWM6IG51bWJlcixcbiAgKTogdm9pZCB7XG4gICAgdGhpcy5hbGVydFRleHQgPSB0ZXh0O1xuICAgIHRoaXMuYWxlcnRLaW5kID0ga2luZDtcbiAgICB0aGlzLmFsZXJ0VGltZXIgPSBkdXJhdGlvblNlYztcbiAgfVxuXG4gIHB1YmxpYyBkcmFpbkV2ZW50cygpOiBTaW1FdmVudFtdIHtcbiAgICBpZiAodGhpcy5wZW5kaW5nRXZlbnRzLmxlbmd0aCA9PT0gMCkgcmV0dXJuIFtdO1xuICAgIGNvbnN0IGNvcHkgPSB0aGlzLnBlbmRpbmdFdmVudHM7XG4gICAgdGhpcy5wZW5kaW5nRXZlbnRzID0gW107XG4gICAgcmV0dXJuIGNvcHk7XG4gIH1cblxuICBwcml2YXRlIGVtaXQoZXY6IFNpbUV2ZW50KTogdm9pZCB7XG4gICAgdGhpcy5wZW5kaW5nRXZlbnRzLnB1c2goZXYpO1xuICB9XG5cbiAgcHJpdmF0ZSBhZGRDdWUodGV4dDogc3RyaW5nLCBjb2xvcjogc3RyaW5nLCBueDogbnVtYmVyLCBueTogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5jdWVzLnB1c2goe1xuICAgICAgaWQ6IHRoaXMubmV4dElkKyssXG4gICAgICB0ZXh0LFxuICAgICAgY29sb3IsXG4gICAgICBueCxcbiAgICAgIG55LFxuICAgICAgYWdlOiAwLFxuICAgICAgbWF4QWdlOiAwLjg1LFxuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIHN0ZXAoZHRSYXc6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGR0ID0gTWF0aC5taW4oTWF0aC5tYXgoZHRSYXcsIDApLCAwLjA1KTtcbiAgICB0aGlzLnNpbVRpbWUgKz0gZHQ7XG5cbiAgICAvLyBUaXRsZSBzY3JlZW4gZ2VudGxlIGFtYmllbnQgYXV0by1iZWF0aW5nIHByZXZpZXdcbiAgICBpZiAodGhpcy5zY3JlZW4gPT09ICd0aXRsZScpIHtcbiAgICAgIHRoaXMuc3RlcFRpdGxlQW1iaWVudChkdCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgaWYgKHRoaXMuc2NyZWVuID09PSAnZ2FtZW92ZXInKSB7XG4gICAgICB0aGlzLnN0ZXBWaXN1YWxEZWNheXMoZHQpO1xuICAgICAgdGhpcy5zdGVwRWNnKGR0LCB0cnVlKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICAvLyAxLiBBZHZhbmNlIGV4ZXJ0aW9uIHBoYXNlICYgdGFyZ2V0IEJQTVxuICAgIGNvbnN0IHBoYXNlID0gdGhpcy5jdXJyZW50UGhhc2U7XG4gICAgdGhpcy5waGFzZUVsYXBzZWQgKz0gZHQ7XG4gICAgY29uc3QgcGhhc2VUID0gTWF0aC5taW4oMSwgdGhpcy5waGFzZUVsYXBzZWQgLyBwaGFzZS5kdXJhdGlvblNlYyk7XG4gICAgY29uc3QgY3ljbGVCcG1Cb251cyA9IE1hdGgubWluKDE2LCAodGhpcy5jeWNsZU51bWJlciAtIDEpICogNik7XG4gICAgY29uc3Qgc3RhcnRCcG0gPSBwaGFzZS5zdGFydEJwbSArIChwaGFzZS5pZCA9PT0gJ3NwcmludCcgPyBjeWNsZUJwbUJvbnVzIDogMCk7XG4gICAgY29uc3QgZW5kQnBtID0gcGhhc2UuZW5kQnBtICsgKHBoYXNlLmlkID09PSAnc3ByaW50JyA/IGN5Y2xlQnBtQm9udXMgOiAwKTtcbiAgICB0aGlzLnRhcmdldEJwbSA9IHN0YXJ0QnBtICsgKGVuZEJwbSAtIHN0YXJ0QnBtKSAqIHBoYXNlVDtcblxuICAgIGNvbnN0IGRlc2lyZWRTdHJva2UgPVxuICAgICAgcGhhc2Uuc3Ryb2tlQmFzZU1sICsgKHRoaXMuc3RyZWFrID4gNCA/IDggOiAwKSAtICh0aGlzLmJhY2tmbG93VGltZXIgPiAwID8gMTggOiAwKTtcbiAgICB0aGlzLnN0cm9rZVZvbHVtZSArPSAoZGVzaXJlZFN0cm9rZSAtIHRoaXMuc3Ryb2tlVm9sdW1lKSAqIE1hdGgubWluKDEsIGR0ICogMy41KTtcblxuICAgIGlmICh0aGlzLnBoYXNlRWxhcHNlZCA+PSBwaGFzZS5kdXJhdGlvblNlYykge1xuICAgICAgdGhpcy5waGFzZUVsYXBzZWQgPSAwO1xuICAgICAgdGhpcy5waGFzZUluZGV4ID0gKHRoaXMucGhhc2VJbmRleCArIDEpICUgRVhFUlRJT05fUEhBU0VTLmxlbmd0aDtcbiAgICAgIGlmICh0aGlzLnBoYXNlSW5kZXggPT09IDApIHtcbiAgICAgICAgdGhpcy5jeWNsZU51bWJlciArPSAxO1xuICAgICAgfVxuICAgICAgY29uc3QgbmV4dCA9IHRoaXMuY3VycmVudFBoYXNlO1xuICAgICAgdGhpcy5lbWl0KHsgdHlwZTogJ3BoYXNlX2NoYW5nZScsIGxhYmVsOiBuZXh0LmxhYmVsIH0pO1xuICAgICAgaWYgKG5leHQuaGFzRmlicmlsbGF0aW9uKSB7XG4gICAgICAgIHRoaXMuZmliQ29vbGRvd24gPSAxLjY7XG4gICAgICAgIHRoaXMuc2V0QWxlcnQoJ0ZVTEwgU1BSSU5UIFx1MDBCNyBUQVAgRVJSQVRJQyBGSUJSSUxMQVRJT04gU1BBUktTIScsICdmaWInLCAzLjQpO1xuICAgICAgfSBlbHNlIGlmIChuZXh0LmlzUmFtcCkge1xuICAgICAgICB0aGlzLnNldEFsZXJ0KGAke25leHQubGFiZWx9IFx1MDBCNyBNQVRDSCBBQ0NFTEVSQVRJTkcgQkVBVGAsICdyYW1wJywgMi44KTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMuc2V0QWxlcnQoYCR7bmV4dC5sYWJlbH0gXHUwMEI3ICR7TWF0aC5yb3VuZChuZXh0LnN0YXJ0QnBtKX0gQlBNYCwgJ2luZm8nLCAyLjQpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIDIuIEFkdmFuY2UgY2FyZGlhYyBjeWNsZSBiZWF0IHBoYXNlXG4gICAgY29uc3QgcGVyaW9kU2VjID0gNjAgLyBNYXRoLm1heCg0MCwgdGhpcy50YXJnZXRCcG0pO1xuICAgIGNvbnN0IHByZXZQaGFzZSA9IHRoaXMuYmVhdFBoYXNlO1xuICAgIHRoaXMuYmVhdFBoYXNlICs9IGR0IC8gcGVyaW9kU2VjO1xuXG4gICAgLy8gQ2hlY2sgbWlzc2VkIFNBIHdpbmRvdyAocGFzc2VkIDAuMjEgd2l0aG91dCBmaXJpbmcgU0EpXG4gICAgaWYgKCF0aGlzLnNhTWlzc0NoZWNrZWQgJiYgdGhpcy5iZWF0UGhhc2UgPiAwLjIxICYmIHRoaXMuYmVhdFBoYXNlIDwgMC41NSkge1xuICAgICAgdGhpcy5zYU1pc3NDaGVja2VkID0gdHJ1ZTtcbiAgICAgIGlmICghdGhpcy5zYUZpcmVkVGhpc0N5Y2xlKSB7XG4gICAgICAgIHRoaXMuaGFuZGxlTWlzcygnTUlTU0VEIFNBJywgLTAuMjYsIC0wLjI2KTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBDaGVjayBtaXNzZWQgQVYgd2luZG93IChwYXNzZWQgQVZfVEFSR0VUX1BIQVNFICsgMC4yMiB3aXRob3V0IGZpcmluZyBBVilcbiAgICBpZiAoIXRoaXMuYXZNaXNzQ2hlY2tlZCAmJiB0aGlzLmJlYXRQaGFzZSA+IEFWX1RBUkdFVF9QSEFTRSArIDAuMjIpIHtcbiAgICAgIHRoaXMuYXZNaXNzQ2hlY2tlZCA9IHRydWU7XG4gICAgICBpZiAoIXRoaXMuYXZGaXJlZFRoaXNDeWNsZSkge1xuICAgICAgICB0aGlzLmhhbmRsZU1pc3MoJ01JU1NFRCBBVicsIDAuMDIsIC0wLjAyKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBXcmFwIGN5Y2xlXG4gICAgaWYgKHRoaXMuYmVhdFBoYXNlID49IDEpIHtcbiAgICAgIHRoaXMuYmVhdFBoYXNlIC09IDE7XG4gICAgICAvLyBQcmVzZXJ2ZSBlYXJseSBTQSBmaXJlIGlmIHBsYXllciBoaXQganVzdCBiZWZvcmUgd3JhcCAoaGFuZGxlZCBpbiB0cmlnZ2VyU0EpXG4gICAgICBpZiAocHJldlBoYXNlIDwgMC44MiB8fCAhdGhpcy5zYUZpcmVkVGhpc0N5Y2xlKSB7XG4gICAgICAgIHRoaXMuc2FGaXJlZFRoaXNDeWNsZSA9IGZhbHNlO1xuICAgICAgfVxuICAgICAgdGhpcy5hdkZpcmVkVGhpc0N5Y2xlID0gZmFsc2U7XG4gICAgICB0aGlzLnNhTWlzc0NoZWNrZWQgPSBmYWxzZTtcbiAgICAgIHRoaXMuYXZNaXNzQ2hlY2tlZCA9IGZhbHNlO1xuICAgIH1cblxuICAgIC8vIDMuIEZpYnJpbGxhdGlvbiBldmVudHMgZHVyaW5nIEZ1bGwgU3ByaW50XG4gICAgaWYgKHBoYXNlLmhhc0ZpYnJpbGxhdGlvbikge1xuICAgICAgdGhpcy5maWJDb29sZG93biAtPSBkdDtcbiAgICAgIGlmICh0aGlzLmZpYkNvb2xkb3duIDw9IDAgJiYgdGhpcy5maWJTcGFya3MubGVuZ3RoIDwgMikge1xuICAgICAgICB0aGlzLnNwYXduRmlicmlsbGF0aW9uU3BhcmsoKTtcbiAgICAgICAgdGhpcy5maWJDb29sZG93biA9IE1hdGgubWF4KDEuOCwgMy4yIC0gdGhpcy5jeWNsZU51bWJlciAqIDAuMjUpO1xuICAgICAgfVxuICAgIH1cblxuICAgIGZvciAobGV0IGkgPSB0aGlzLmZpYlNwYXJrcy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3Qgc3AgPSB0aGlzLmZpYlNwYXJrc1tpXTtcbiAgICAgIHNwLmFnZSArPSBkdDtcbiAgICAgIHNwLnB1bHNlUGhhc2UgKz0gZHQgKiAxNjtcbiAgICAgIGlmIChzcC5hZ2UgPj0gc3AubWF4QWdlKSB7XG4gICAgICAgIHRoaXMuZmliU3BhcmtzLnNwbGljZShpLCAxKTtcbiAgICAgICAgdGhpcy50cmlnZ2VyQmFja2Zsb3coJ0ZJQlJJTExBVElPTiBTVVJHRSEnLCBzcC5ueCwgc3AubnksIDExKTtcbiAgICAgICAgdGhpcy5lbWl0KHsgdHlwZTogJ2ZpYl9leHBpcmUnIH0pO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIDQuIFN0YW1pbmEgY2xhbXBpbmcgJiBnYW1lIG92ZXIgY2hlY2tcbiAgICBpZiAodGhpcy5iYWNrZmxvd1RpbWVyID4gMCkge1xuICAgICAgdGhpcy5zdGFtaW5hID0gTWF0aC5tYXgoMCwgdGhpcy5zdGFtaW5hIC0gZHQgKiA1LjIpO1xuICAgIH1cbiAgICBpZiAodGhpcy5zdGFtaW5hIDw9IDApIHtcbiAgICAgIHRoaXMuc3RhbWluYSA9IDA7XG4gICAgICB0aGlzLnNjcmVlbiA9ICdnYW1lb3Zlcic7XG4gICAgICB0aGlzLmhpZ2hTY29yZSA9IE1hdGgubWF4KHRoaXMuaGlnaFNjb3JlLCB0aGlzLnNjb3JlKTtcbiAgICAgIHRoaXMuZW1pdCh7IHR5cGU6ICdnYW1lb3ZlcicgfSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgLy8gNS4gVmlzdWFsIGRlY2F5cywgdmFsdmVzLCBibG9vZCBwYXJ0aWNsZXMsIEVDR1xuICAgIHRoaXMuc3RlcFZpc3VhbERlY2F5cyhkdCk7XG4gICAgdGhpcy5zdGVwRWNnKGR0LCBmYWxzZSk7XG4gIH1cblxuICBwcml2YXRlIHN0ZXBUaXRsZUFtYmllbnQoZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IHBlcmlvZFNlYyA9IDYwIC8gNjQ7XG4gICAgY29uc3QgcHJldiA9IHRoaXMuYmVhdFBoYXNlO1xuICAgIHRoaXMuYmVhdFBoYXNlID0gKHRoaXMuYmVhdFBoYXNlICsgZHQgLyBwZXJpb2RTZWMpICUgMTtcbiAgICBpZiAocHJldiA+IHRoaXMuYmVhdFBoYXNlKSB7XG4gICAgICB0aGlzLmF0cmlhbFNxdWVlemUgPSAxO1xuICAgICAgdGhpcy52YWx2ZXMudHJpY3VzcGlkLnRhcmdldE9wZW4gPSAwLjk7XG4gICAgICB0aGlzLnZhbHZlcy5taXRyYWwudGFyZ2V0T3BlbiA9IDAuOTtcbiAgICAgIHRoaXMucmluZ3MucHVzaCh7XG4gICAgICAgIGtpbmQ6ICdzYScsXG4gICAgICAgIG54OiAtMC4zMCxcbiAgICAgICAgbnk6IC0wLjI1LFxuICAgICAgICBhZ2U6IDAsXG4gICAgICAgIG1heEFnZTogMC42NSxcbiAgICAgICAgbWF4UmFkaXVzOiAwLjQ0LFxuICAgICAgfSk7XG4gICAgICB0aGlzLmVjZ1BXYXZlID0gMTtcbiAgICB9XG4gICAgaWYgKHByZXYgPCBBVl9UQVJHRVRfUEhBU0UgJiYgdGhpcy5iZWF0UGhhc2UgPj0gQVZfVEFSR0VUX1BIQVNFKSB7XG4gICAgICB0aGlzLnZlbnRyaWN1bGFyU3F1ZWV6ZSA9IDE7XG4gICAgICB0aGlzLnB1cmtpbmplR2xvdyA9IDE7XG4gICAgICB0aGlzLnZhbHZlcy50cmljdXNwaWQudGFyZ2V0T3BlbiA9IDA7XG4gICAgICB0aGlzLnZhbHZlcy5taXRyYWwudGFyZ2V0T3BlbiA9IDA7XG4gICAgICB0aGlzLnZhbHZlcy5wdWxtb25hcnkudGFyZ2V0T3BlbiA9IDE7XG4gICAgICB0aGlzLnZhbHZlcy5hb3J0aWMudGFyZ2V0T3BlbiA9IDE7XG4gICAgICB0aGlzLmZsb3dWZWxvY2l0eSA9IDAuNTY7XG4gICAgICB0aGlzLnJpbmdzLnB1c2goe1xuICAgICAgICBraW5kOiAnYXYnLFxuICAgICAgICBueDogLTAuMDIsXG4gICAgICAgIG55OiAtMC4wNCxcbiAgICAgICAgYWdlOiAwLFxuICAgICAgICBtYXhBZ2U6IDAuNyxcbiAgICAgICAgbWF4UmFkaXVzOiAwLjU0LFxuICAgICAgfSk7XG4gICAgICB0aGlzLmVjZ1FycyA9IDE7XG4gICAgfVxuICAgIHRoaXMuc3RlcFZpc3VhbERlY2F5cyhkdCk7XG4gICAgdGhpcy5zdGVwRWNnKGR0LCBmYWxzZSk7XG4gIH1cblxuICBwcml2YXRlIHN0ZXBWaXN1YWxEZWNheXMoZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMuYXRyaWFsU3F1ZWV6ZSA9IE1hdGgubWF4KDAsIHRoaXMuYXRyaWFsU3F1ZWV6ZSAtIGR0ICogNC41KTtcbiAgICB0aGlzLnZlbnRyaWN1bGFyU3F1ZWV6ZSA9IE1hdGgubWF4KDAsIHRoaXMudmVudHJpY3VsYXJTcXVlZXplIC0gZHQgKiAzLjgpO1xuICAgIHRoaXMucHVya2luamVHbG93ID0gTWF0aC5tYXgoMCwgdGhpcy5wdXJraW5qZUdsb3cgLSBkdCAqIDMuMik7XG4gICAgdGhpcy5iYWNrZmxvd1RpbWVyID0gTWF0aC5tYXgoMCwgdGhpcy5iYWNrZmxvd1RpbWVyIC0gZHQpO1xuICAgIGlmICh0aGlzLmFsZXJ0VGltZXIgPiAwKSB7XG4gICAgICB0aGlzLmFsZXJ0VGltZXIgPSBNYXRoLm1heCgwLCB0aGlzLmFsZXJ0VGltZXIgLSBkdCk7XG4gICAgfVxuXG4gICAgLy8gU21vb3RoIHZhbHZlcyBiYWNrIHRvd2FyZCBuZXV0cmFsIGNsb3NlZCBhZnRlciBpbXB1bHNlIGRlY2F5c1xuICAgIGlmICh0aGlzLmF0cmlhbFNxdWVlemUgPCAwLjE1ICYmIHRoaXMuYmFja2Zsb3dUaW1lciA8PSAwKSB7XG4gICAgICB0aGlzLnZhbHZlcy50cmljdXNwaWQudGFyZ2V0T3BlbiA9IDA7XG4gICAgICB0aGlzLnZhbHZlcy5taXRyYWwudGFyZ2V0T3BlbiA9IDA7XG4gICAgfVxuICAgIGlmICh0aGlzLnZlbnRyaWN1bGFyU3F1ZWV6ZSA8IDAuMTUgJiYgdGhpcy5iYWNrZmxvd1RpbWVyIDw9IDApIHtcbiAgICAgIHRoaXMudmFsdmVzLnB1bG1vbmFyeS50YXJnZXRPcGVuID0gMDtcbiAgICAgIHRoaXMudmFsdmVzLmFvcnRpYy50YXJnZXRPcGVuID0gMDtcbiAgICB9XG5cbiAgICBmb3IgKGNvbnN0IHYgb2YgT2JqZWN0LnZhbHVlcyh0aGlzLnZhbHZlcykpIHtcbiAgICAgIHYub3BlbiArPSAodi50YXJnZXRPcGVuIC0gdi5vcGVuKSAqIE1hdGgubWluKDEsIGR0ICogMTYpO1xuICAgICAgdi5iYWNrZmxvd0ZsYXNoID0gTWF0aC5tYXgoMCwgdi5iYWNrZmxvd0ZsYXNoIC0gZHQgKiAyLjQpO1xuICAgIH1cblxuICAgIC8vIEJsb29kIHZlbG9jaXR5IHJlbGF4ZXMgdG93YXJkIHN0ZWFkeSBiYXNlbGluZSAob3IgcmV2ZXJzZXMgZHVyaW5nIGJhY2tmbG93KVxuICAgIGNvbnN0IGJhc2VWZWwgPSAwLjE2ICsgKHRoaXMudGFyZ2V0QnBtIC8gMTQwKSAqIDAuMjI7XG4gICAgY29uc3QgdGFyZ2V0VmVsID0gdGhpcy5iYWNrZmxvd1RpbWVyID4gMCA/IC0wLjM4IDogYmFzZVZlbDtcbiAgICB0aGlzLmZsb3dWZWxvY2l0eSArPSAodGFyZ2V0VmVsIC0gdGhpcy5mbG93VmVsb2NpdHkpICogTWF0aC5taW4oMSwgZHQgKiA0LjIpO1xuXG4gICAgZm9yIChjb25zdCBwIG9mIHRoaXMuYmxvb2QpIHtcbiAgICAgIHAudCA9IChwLnQgKyB0aGlzLmZsb3dWZWxvY2l0eSAqIHAuc3BlZWRNdWwgKiAwLjUyICogZHQgKyAxKSAlIDE7XG4gICAgfVxuXG4gICAgZm9yIChsZXQgaSA9IHRoaXMucmluZ3MubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIHRoaXMucmluZ3NbaV0uYWdlICs9IGR0O1xuICAgICAgaWYgKHRoaXMucmluZ3NbaV0uYWdlID49IHRoaXMucmluZ3NbaV0ubWF4QWdlKSB7XG4gICAgICAgIHRoaXMucmluZ3Muc3BsaWNlKGksIDEpO1xuICAgICAgfVxuICAgIH1cblxuICAgIGZvciAobGV0IGkgPSB0aGlzLmN1ZXMubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIHRoaXMuY3Vlc1tpXS5hZ2UgKz0gZHQ7XG4gICAgICBpZiAodGhpcy5jdWVzW2ldLmFnZSA+PSB0aGlzLmN1ZXNbaV0ubWF4QWdlKSB7XG4gICAgICAgIHRoaXMuY3Vlcy5zcGxpY2UoaSwgMSk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBzdGVwRWNnKGR0OiBudW1iZXIsIGZsYXRsaW5lOiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy5lY2dBY2N1bSArPSBkdDtcbiAgICBjb25zdCBzYW1wbGVJbnRlcnZhbCA9IDEgLyA2MDtcbiAgICB3aGlsZSAodGhpcy5lY2dBY2N1bSA+PSBzYW1wbGVJbnRlcnZhbCkge1xuICAgICAgdGhpcy5lY2dBY2N1bSAtPSBzYW1wbGVJbnRlcnZhbDtcbiAgICAgIGxldCB2YWwgPSAwO1xuICAgICAgaWYgKCFmbGF0bGluZSkge1xuICAgICAgICBpZiAodGhpcy5lY2dQV2F2ZSA+IDApIHtcbiAgICAgICAgICB2YWwgKz0gTWF0aC5zaW4odGhpcy5lY2dQV2F2ZSAqIE1hdGguUEkpICogMC4yODtcbiAgICAgICAgICB0aGlzLmVjZ1BXYXZlID0gTWF0aC5tYXgoMCwgdGhpcy5lY2dQV2F2ZSAtIDAuMTYpO1xuICAgICAgICB9XG4gICAgICAgIGlmICh0aGlzLmVjZ1FycyA+IDApIHtcbiAgICAgICAgICBjb25zdCBwaGFzZSA9IDEgLSB0aGlzLmVjZ1FycztcbiAgICAgICAgICBpZiAocGhhc2UgPCAwLjIpIHZhbCAtPSAwLjIyO1xuICAgICAgICAgIGVsc2UgaWYgKHBoYXNlIDwgMC41NSkgdmFsICs9IDAuOTg7XG4gICAgICAgICAgZWxzZSB2YWwgLT0gMC4zNTtcbiAgICAgICAgICB0aGlzLmVjZ1FycyA9IE1hdGgubWF4KDAsIHRoaXMuZWNnUXJzIC0gMC4xNCk7XG4gICAgICAgICAgaWYgKHRoaXMuZWNnUXJzID09PSAwKSB0aGlzLmVjZ1RXYXZlID0gMTtcbiAgICAgICAgfSBlbHNlIGlmICh0aGlzLmVjZ1RXYXZlID4gMCkge1xuICAgICAgICAgIHZhbCArPSBNYXRoLnNpbih0aGlzLmVjZ1RXYXZlICogTWF0aC5QSSkgKiAwLjIyO1xuICAgICAgICAgIHRoaXMuZWNnVFdhdmUgPSBNYXRoLm1heCgwLCB0aGlzLmVjZ1RXYXZlIC0gMC4xKTtcbiAgICAgICAgfVxuICAgICAgICBpZiAodGhpcy5maWJTcGFya3MubGVuZ3RoID4gMCkge1xuICAgICAgICAgIHZhbCArPSAoTWF0aC5zaW4odGhpcy5zaW1UaW1lICogNTQpICogMC4yNCArIE1hdGguY29zKHRoaXMuc2ltVGltZSAqIDgzKSAqIDAuMTgpO1xuICAgICAgICB9XG4gICAgICAgIGlmICh0aGlzLmJhY2tmbG93VGltZXIgPiAwKSB7XG4gICAgICAgICAgdmFsIC09IE1hdGguc2luKHRoaXMuc2ltVGltZSAqIDM2KSAqIDAuMjg7XG4gICAgICAgIH1cbiAgICAgICAgaWYgKHRoaXMuZWNnSW1wdWxzZVF1ZXVlICE9PSAwKSB7XG4gICAgICAgICAgdmFsICs9IHRoaXMuZWNnSW1wdWxzZVF1ZXVlO1xuICAgICAgICAgIHRoaXMuZWNnSW1wdWxzZVF1ZXVlID0gMDtcbiAgICAgICAgfVxuICAgICAgfVxuICAgICAgdGhpcy5lY2dTYW1wbGVzLnNoaWZ0KCk7XG4gICAgICB0aGlzLmVjZ1NhbXBsZXMucHVzaChNYXRoLm1heCgtMSwgTWF0aC5taW4oMSwgdmFsKSkpO1xuICAgIH1cbiAgfVxuXG4gIC8qKiBQbGF5ZXIgdHJpZ2dlcnMgU0EgTm9kZSAoQXRyaWFsIGNvbnRyYWN0aW9uKSAqL1xuICBwdWJsaWMgdHJpZ2dlclNBKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG5cbiAgICBjb25zdCBwZXJpb2RTZWMgPSA2MCAvIE1hdGgubWF4KDQwLCB0aGlzLnRhcmdldEJwbSk7XG4gICAgLy8gU2lnbmVkIGRpc3RhbmNlIHRvIHBoYXNlIDAuMCAod3JhcHBlZCB0byBbLTAuNSwgMC41XSlcbiAgICBsZXQgcGhhc2VFcnIgPSB0aGlzLmJlYXRQaGFzZTtcbiAgICBpZiAocGhhc2VFcnIgPiAwLjUpIHBoYXNlRXJyIC09IDE7XG4gICAgY29uc3QgZHRFcnIgPSBNYXRoLmFicyhwaGFzZUVyciAqIHBlcmlvZFNlYyk7XG5cbiAgICAvLyBQcmV2ZW50IGRvdWJsZS1maXJpbmcgU0EgaW4gdGhlIHNhbWUgY3ljbGVcbiAgICBpZiAodGhpcy5zYUZpcmVkVGhpc0N5Y2xlICYmIHRoaXMuYmVhdFBoYXNlIDwgMC43Mikge1xuICAgICAgdGhpcy50cmlnZ2VyQmFja2Zsb3coJ0RPVUJMRSBTQSBcdTAwQjcgQkFDS0ZMT1chJywgLTAuMjYsIC0wLjI1LCA2KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBjb25zdCBwZXJmZWN0V2luID0gMC4xMjU7XG4gICAgY29uc3QgZ29vZFdpbiA9IDAuMjM1O1xuXG4gICAgaWYgKGR0RXJyIDw9IGdvb2RXaW4pIHtcbiAgICAgIGNvbnN0IGlzUGVyZmVjdCA9IGR0RXJyIDw9IHBlcmZlY3RXaW47XG4gICAgICB0aGlzLnNhRmlyZWRUaGlzQ3ljbGUgPSB0cnVlO1xuICAgICAgdGhpcy5zYU1pc3NDaGVja2VkID0gdHJ1ZTtcbiAgICAgIHRoaXMuYXRyaWFsU3F1ZWV6ZSA9IDE7XG4gICAgICB0aGlzLmVjZ1BXYXZlID0gMTtcblxuICAgICAgLy8gVXBkYXRlIGFjdHVhbCBtZWFzdXJlZCBCUE0gZnJvbSBTQSBpbnRlcnZhbHNcbiAgICAgIGlmICh0aGlzLmxhc3RTYVRpbWUgPiAwKSB7XG4gICAgICAgIGNvbnN0IGRlbHRhID0gdGhpcy5zaW1UaW1lIC0gdGhpcy5sYXN0U2FUaW1lO1xuICAgICAgICBpZiAoZGVsdGEgPiAwLjI1ICYmIGRlbHRhIDwgMS44KSB7XG4gICAgICAgICAgY29uc3QgaW5zdEJwbSA9IDYwIC8gZGVsdGE7XG4gICAgICAgICAgdGhpcy5hY3R1YWxCcG0gPSB0aGlzLmFjdHVhbEJwbSAqIDAuNjUgKyBpbnN0QnBtICogMC4zNTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgICAgdGhpcy5sYXN0U2FUaW1lID0gdGhpcy5zaW1UaW1lO1xuXG4gICAgICAvLyBPcGVuIFRyaWN1c3BpZCAmIE1pdHJhbCB2YWx2ZXMgY2xlYW5seSB0byBmaWxsIHZlbnRyaWNsZXNcbiAgICAgIHRoaXMudmFsdmVzLnRyaWN1c3BpZC50YXJnZXRPcGVuID0gMTtcbiAgICAgIHRoaXMudmFsdmVzLm1pdHJhbC50YXJnZXRPcGVuID0gMTtcbiAgICAgIHRoaXMuZmxvd1ZlbG9jaXR5ID0gTWF0aC5tYXgodGhpcy5mbG93VmVsb2NpdHksIDAuNDIpO1xuICAgICAgdGhpcy5iYWNrZmxvd1RpbWVyID0gTWF0aC5tYXgoMCwgdGhpcy5iYWNrZmxvd1RpbWVyIC0gMC4zNSk7XG5cbiAgICAgIGNvbnN0IHB0cyA9IChpc1BlcmZlY3QgPyAxMDAgOiA2MCkgKiAoMSArIE1hdGgubWluKDIsIE1hdGguZmxvb3IodGhpcy5zdHJlYWsgLyA1KSAqIDAuMjUpKTtcbiAgICAgIHRoaXMuc2NvcmUgKz0gTWF0aC5yb3VuZChwdHMpO1xuICAgICAgdGhpcy5zdGFtaW5hID0gTWF0aC5taW4oMTAwLCB0aGlzLnN0YW1pbmEgKyAoaXNQZXJmZWN0ID8gMS44IDogMC45KSk7XG5cbiAgICAgIHRoaXMucmluZ3MucHVzaCh7XG4gICAgICAgIGtpbmQ6ICdzYScsXG4gICAgICAgIG54OiAtMC4zMCxcbiAgICAgICAgbnk6IC0wLjI1LFxuICAgICAgICBhZ2U6IDAsXG4gICAgICAgIG1heEFnZTogMC41OCxcbiAgICAgICAgbWF4UmFkaXVzOiAwLjQ2LFxuICAgICAgfSk7XG4gICAgICB0aGlzLmFkZEN1ZShpc1BlcmZlY3QgPyAnU0EgU1lOQyEnIDogJ1NBIEdPT0QnLCAnIzM4YmRmOCcsIC0wLjI4LCAtMC4zNCk7XG4gICAgICB0aGlzLmVtaXQoeyB0eXBlOiBpc1BlcmZlY3QgPyAnc2FfcGVyZmVjdCcgOiAnc2FfZ29vZCcgfSk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMudHJpZ2dlckJhY2tmbG93KCdPRkYtQkVBVCBTQSBcdTAwQjcgQkFDS0ZMT1chJywgLTAuMjYsIC0wLjI1LCA3KTtcbiAgICB9XG4gIH1cblxuICAvKiogUGxheWVyIHRyaWdnZXJzIEFWIE5vZGUgKFZlbnRyaWN1bGFyIGNvbnRyYWN0aW9uKSAqL1xuICBwdWJsaWMgdHJpZ2dlckFWKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG5cbiAgICBjb25zdCBwZXJpb2RTZWMgPSA2MCAvIE1hdGgubWF4KDQwLCB0aGlzLnRhcmdldEJwbSk7XG4gICAgbGV0IHBoYXNlRXJyID0gdGhpcy5iZWF0UGhhc2UgLSBBVl9UQVJHRVRfUEhBU0U7XG4gICAgaWYgKHBoYXNlRXJyID4gMC41KSBwaGFzZUVyciAtPSAxO1xuICAgIGlmIChwaGFzZUVyciA8IC0wLjUpIHBoYXNlRXJyICs9IDE7XG4gICAgY29uc3QgZHRFcnIgPSBNYXRoLmFicyhwaGFzZUVyciAqIHBlcmlvZFNlYyk7XG5cbiAgICBpZiAodGhpcy5hdkZpcmVkVGhpc0N5Y2xlKSB7XG4gICAgICB0aGlzLnRyaWdnZXJCYWNrZmxvdygnRE9VQkxFIEFWIFx1MDBCNyBCQUNLRkxPVyEnLCAwLjA0LCAtMC4wMiwgNik7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgY29uc3QgcGVyZmVjdFdpbiA9IDAuMTM7XG4gICAgY29uc3QgZ29vZFdpbiA9IDAuMjQ7XG5cbiAgICBpZiAoZHRFcnIgPD0gZ29vZFdpbikge1xuICAgICAgY29uc3QgaXNQZXJmZWN0ID0gZHRFcnIgPD0gcGVyZmVjdFdpbiAmJiB0aGlzLnNhRmlyZWRUaGlzQ3ljbGU7XG4gICAgICB0aGlzLmF2RmlyZWRUaGlzQ3ljbGUgPSB0cnVlO1xuICAgICAgdGhpcy5hdk1pc3NDaGVja2VkID0gdHJ1ZTtcbiAgICAgIHRoaXMudmVudHJpY3VsYXJTcXVlZXplID0gMTtcbiAgICAgIHRoaXMucHVya2luamVHbG93ID0gMTtcbiAgICAgIHRoaXMuZWNnUXJzID0gMTtcbiAgICAgIHRoaXMudG90YWxCZWF0cyArPSAxO1xuXG4gICAgICAvLyBTbmFwIFRyaWN1c3BpZCAmIE1pdHJhbCB2YWx2ZXMgc2h1dCwgYmxhc3QgUHVsbW9uYXJ5ICYgQW9ydGljIG9wZW4hXG4gICAgICB0aGlzLnZhbHZlcy50cmljdXNwaWQudGFyZ2V0T3BlbiA9IDA7XG4gICAgICB0aGlzLnZhbHZlcy5taXRyYWwudGFyZ2V0T3BlbiA9IDA7XG4gICAgICB0aGlzLnZhbHZlcy5wdWxtb25hcnkudGFyZ2V0T3BlbiA9IDE7XG4gICAgICB0aGlzLnZhbHZlcy5hb3J0aWMudGFyZ2V0T3BlbiA9IDE7XG4gICAgICB0aGlzLmZsb3dWZWxvY2l0eSA9IDAuNzIgKyAodGhpcy50YXJnZXRCcG0gLyAxNDApICogMC4yNjtcbiAgICAgIHRoaXMuYmFja2Zsb3dUaW1lciA9IDA7XG5cbiAgICAgIHRoaXMuc3RyZWFrICs9IDE7XG4gICAgICB0aGlzLmJlc3RTdHJlYWsgPSBNYXRoLm1heCh0aGlzLmJlc3RTdHJlYWssIHRoaXMuc3RyZWFrKTtcblxuICAgICAgY29uc3QgbXVsdCA9IDEgKyBNYXRoLm1pbigyLjUsIE1hdGguZmxvb3IodGhpcy5zdHJlYWsgLyA0KSAqIDAuMjUpO1xuICAgICAgY29uc3QgcHRzID0gKGlzUGVyZmVjdCA/IDEzMCA6IDgwKSAqIG11bHQ7XG4gICAgICB0aGlzLnNjb3JlICs9IE1hdGgucm91bmQocHRzKTtcbiAgICAgIHRoaXMuaGlnaFNjb3JlID0gTWF0aC5tYXgodGhpcy5oaWdoU2NvcmUsIHRoaXMuc2NvcmUpO1xuICAgICAgdGhpcy5zdGFtaW5hID0gTWF0aC5taW4oMTAwLCB0aGlzLnN0YW1pbmEgKyAoaXNQZXJmZWN0ID8gMi44IDogMS40KSk7XG5cbiAgICAgIHRoaXMucmluZ3MucHVzaCh7XG4gICAgICAgIGtpbmQ6ICdhdicsXG4gICAgICAgIG54OiAtMC4wMixcbiAgICAgICAgbnk6IC0wLjA0LFxuICAgICAgICBhZ2U6IDAsXG4gICAgICAgIG1heEFnZTogMC42NCxcbiAgICAgICAgbWF4UmFkaXVzOiAwLjU2LFxuICAgICAgfSk7XG4gICAgICB0aGlzLmFkZEN1ZShcbiAgICAgICAgaXNQZXJmZWN0ID8gYFBFUkZFQ1QhIFx1MDBENyR7dGhpcy5zdHJlYWt9YCA6ICdBViBQVU1QJyxcbiAgICAgICAgaXNQZXJmZWN0ID8gJyNmYmJmMjQnIDogJyNmYjcxODUnLFxuICAgICAgICAwLjE0LFxuICAgICAgICAtMC4xNCxcbiAgICAgICk7XG4gICAgICB0aGlzLmVtaXQoeyB0eXBlOiBpc1BlcmZlY3QgPyAnYXZfcGVyZmVjdCcgOiAnYXZfZ29vZCcgfSk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMudHJpZ2dlckJhY2tmbG93KCdWQUxWRSBCQUNLRkxPVyEnLCAwLjA0LCAtMC4wMiwgOCk7XG4gICAgfVxuICB9XG5cbiAgLyoqIFN0YWJpbGl6ZSBhbiBhY3RpdmUgZWN0b3BpYyBmaWJyaWxsYXRpb24gc3BhcmsgKGJ5IElEIG9yIG9sZGVzdCBzcGFyaykgKi9cbiAgcHVibGljIGNsZWFyRmlicmlsbGF0aW9uKHNwYXJrSWQ/OiBudW1iZXIpOiBib29sZWFuIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLmZpYlNwYXJrcy5sZW5ndGggPT09IDApIHJldHVybiBmYWxzZTtcbiAgICBjb25zdCBpZHggPVxuICAgICAgc3BhcmtJZCAhPT0gdW5kZWZpbmVkXG4gICAgICAgID8gdGhpcy5maWJTcGFya3MuZmluZEluZGV4KChzKSA9PiBzLmlkID09PSBzcGFya0lkKVxuICAgICAgICA6IDA7XG4gICAgaWYgKGlkeCA8IDApIHJldHVybiBmYWxzZTtcblxuICAgIGNvbnN0IHNwID0gdGhpcy5maWJTcGFya3NbaWR4XTtcbiAgICB0aGlzLmZpYlNwYXJrcy5zcGxpY2UoaWR4LCAxKTtcblxuICAgIHRoaXMuc2NvcmUgKz0gMTgwO1xuICAgIHRoaXMuaGlnaFNjb3JlID0gTWF0aC5tYXgodGhpcy5oaWdoU2NvcmUsIHRoaXMuc2NvcmUpO1xuICAgIHRoaXMuc3RhbWluYSA9IE1hdGgubWluKDEwMCwgdGhpcy5zdGFtaW5hICsgMy41KTtcbiAgICB0aGlzLnJpbmdzLnB1c2goe1xuICAgICAga2luZDogJ2ZpYicsXG4gICAgICBueDogc3AubngsXG4gICAgICBueTogc3AubnksXG4gICAgICBhZ2U6IDAsXG4gICAgICBtYXhBZ2U6IDAuNSxcbiAgICAgIG1heFJhZGl1czogMC4zMixcbiAgICB9KTtcbiAgICB0aGlzLmFkZEN1ZSgnU1RBQklMSVpFRCArMTgwJywgJyNmNDcyYjYnLCBzcC5ueCwgc3AubnkgLSAwLjA2KTtcbiAgICB0aGlzLmVtaXQoeyB0eXBlOiAnZmliX2NsZWFyJyB9KTtcbiAgICByZXR1cm4gdHJ1ZTtcbiAgfVxuXG4gIHByaXZhdGUgc3Bhd25GaWJyaWxsYXRpb25TcGFyaygpOiB2b2lkIHtcbiAgICAvLyBFY3RvcGljIGZvY2kgb24gdmVudHJpY3VsYXIvYXRyaWFsIG91dGVyIHdhbGxzXG4gICAgY29uc3Qgc3BvdHM6IEFycmF5PFtudW1iZXIsIG51bWJlcl0+ID0gW1xuICAgICAgWy0wLjMyLCAwLjEyXSxcbiAgICAgIFswLjMwLCAwLjE0XSxcbiAgICAgIFswLjI0LCAtMC4yMl0sXG4gICAgICBbLTAuMjIsIDAuMjhdLFxuICAgICAgWzAuMTgsIDAuMzBdLFxuICAgIF07XG4gICAgY29uc3QgcGljayA9IHNwb3RzW01hdGguZmxvb3IoTWF0aC5yYW5kb20oKSAqIHNwb3RzLmxlbmd0aCldO1xuICAgIHRoaXMuZmliU3BhcmtzLnB1c2goe1xuICAgICAgaWQ6IHRoaXMubmV4dElkKyssXG4gICAgICBueDogcGlja1swXSxcbiAgICAgIG55OiBwaWNrWzFdLFxuICAgICAgYWdlOiAwLFxuICAgICAgbWF4QWdlOiAyLjM1LFxuICAgICAgcHVsc2VQaGFzZTogMCxcbiAgICB9KTtcbiAgICB0aGlzLnNldEFsZXJ0KCdJUlJJVEFCTEUgRklCUklMTEFUSU9OIFx1MDBCNyBUQVAgU1BBUksgT1IgUFJFU1MgRiEnLCAnZmliJywgMi40KTtcbiAgICB0aGlzLmVtaXQoeyB0eXBlOiAnZmliX3NwYXduJyB9KTtcbiAgfVxuXG4gIHByaXZhdGUgaGFuZGxlTWlzcyhsYWJlbDogc3RyaW5nLCBueDogbnVtYmVyLCBueTogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5zdGFtaW5hID0gTWF0aC5tYXgoMCwgdGhpcy5zdGFtaW5hIC0gNC44KTtcbiAgICB0aGlzLnN0cmVhayA9IDA7XG4gICAgdGhpcy5iYWNrZmxvd1RpbWVyID0gTWF0aC5tYXgodGhpcy5iYWNrZmxvd1RpbWVyLCAwLjQ1KTtcbiAgICB0aGlzLmFkZEN1ZShsYWJlbCwgJyNmOTczMTYnLCBueCwgbnkpO1xuICAgIHRoaXMuZW1pdCh7IHR5cGU6ICdtaXNzJywgbGFiZWwgfSk7XG4gIH1cblxuICBwcml2YXRlIHRyaWdnZXJCYWNrZmxvdyhcbiAgICByZWFzb246IHN0cmluZyxcbiAgICBueDogbnVtYmVyLFxuICAgIG55OiBudW1iZXIsXG4gICAgc3RhbWluYUNvc3Q6IG51bWJlcixcbiAgKTogdm9pZCB7XG4gICAgdGhpcy5zdGFtaW5hID0gTWF0aC5tYXgoMCwgdGhpcy5zdGFtaW5hIC0gc3RhbWluYUNvc3QpO1xuICAgIHRoaXMuc3RyZWFrID0gMDtcbiAgICB0aGlzLmJhY2tmbG93VGltZXIgPSAwLjc1O1xuICAgIHRoaXMuZmxvd1ZlbG9jaXR5ID0gLTAuNDY7XG4gICAgdGhpcy5lY2dJbXB1bHNlUXVldWUgPSAtMC42NTtcblxuICAgIC8vIFZhbHZlcyBidWNrbGUgYmFja3dhcmRcbiAgICBmb3IgKGNvbnN0IHYgb2YgT2JqZWN0LnZhbHVlcyh0aGlzLnZhbHZlcykpIHtcbiAgICAgIHYudGFyZ2V0T3BlbiA9IC0wLjUyO1xuICAgICAgdi5iYWNrZmxvd0ZsYXNoID0gMTtcbiAgICB9XG5cbiAgICB0aGlzLnJpbmdzLnB1c2goe1xuICAgICAga2luZDogJ2JhY2tmbG93JyxcbiAgICAgIG54LFxuICAgICAgbnksXG4gICAgICBhZ2U6IDAsXG4gICAgICBtYXhBZ2U6IDAuNTUsXG4gICAgICBtYXhSYWRpdXM6IDAuNDUsXG4gICAgfSk7XG4gICAgdGhpcy5hZGRDdWUocmVhc29uLCAnI2ZiNzE4NScsIG54LCBueSAtIDAuMDQpO1xuICAgIHRoaXMuc2V0QWxlcnQoYCR7cmVhc29ufSBcdTAwQjcgUkVDT1ZFUiBTQSAtPiBBViBSSFlUSE1gLCAnd2FybicsIDEuOCk7XG4gICAgdGhpcy5lbWl0KHsgdHlwZTogJ2JhY2tmbG93JywgbGFiZWw6IHJlYXNvbiB9KTtcbiAgfVxuXG4gIC8qKiBOb3JtYWxpemVkIGNvbnZlcmdlbmNlIFswLi4xXSBmb3IgU0EgYXBwcm9hY2ggcmluZyAoMS4wIHJpZ2h0IGF0IGJlYXQgMCkgKi9cbiAgcHVibGljIGdldFNhQXBwcm9hY2goKTogbnVtYmVyIHtcbiAgICBjb25zdCBkaXN0ID0gdGhpcy5iZWF0UGhhc2UgPiAwLjUgPyAxIC0gdGhpcy5iZWF0UGhhc2UgOiAwO1xuICAgIGlmICh0aGlzLmJlYXRQaGFzZSA8IDAuMTYgJiYgIXRoaXMuc2FGaXJlZFRoaXNDeWNsZSkgcmV0dXJuIDE7XG4gICAgaWYgKGRpc3QgPiAwICYmIGRpc3QgPCAwLjQyKSByZXR1cm4gMSAtIGRpc3QgLyAwLjQyO1xuICAgIHJldHVybiAwO1xuICB9XG5cbiAgLyoqIE5vcm1hbGl6ZWQgY29udmVyZ2VuY2UgWzAuLjFdIGZvciBBViBhcHByb2FjaCByaW5nICgxLjAgcmlnaHQgYXQgQVZfVEFSR0VUX1BIQVNFKSAqL1xuICBwdWJsaWMgZ2V0QXZBcHByb2FjaCgpOiBudW1iZXIge1xuICAgIGNvbnN0IGRpc3QgPSBBVl9UQVJHRVRfUEhBU0UgLSB0aGlzLmJlYXRQaGFzZTtcbiAgICBpZiAodGhpcy5iZWF0UGhhc2UgPj0gQVZfVEFSR0VUX1BIQVNFICYmIHRoaXMuYmVhdFBoYXNlIDwgQVZfVEFSR0VUX1BIQVNFICsgMC4xNiAmJiAhdGhpcy5hdkZpcmVkVGhpc0N5Y2xlKSB7XG4gICAgICByZXR1cm4gMTtcbiAgICB9XG4gICAgaWYgKGRpc3QgPiAwICYmIGRpc3QgPCAwLjM0KSByZXR1cm4gMSAtIGRpc3QgLyAwLjM0O1xuICAgIHJldHVybiAwO1xuICB9XG5cbiAgcHVibGljIGdldFB1YmxpY1N0YXRlKCk6IEdhbWVQdWJsaWNTdGF0ZSB7XG4gICAgcmV0dXJuIHtcbiAgICAgIHNjcmVlbjogdGhpcy5zY3JlZW4sXG4gICAgICBzY29yZTogdGhpcy5zY29yZSxcbiAgICAgIGhpZ2hTY29yZTogdGhpcy5oaWdoU2NvcmUsXG4gICAgICBsaXZlczogTWF0aC5jZWlsKHRoaXMuc3RhbWluYSAvIDI1KSxcbiAgICAgIHN0YW1pbmE6IE1hdGgucm91bmQodGhpcy5zdGFtaW5hICogMTApIC8gMTAsXG4gICAgICBzdHJlYWs6IHRoaXMuc3RyZWFrLFxuICAgICAgYmVzdFN0cmVhazogdGhpcy5iZXN0U3RyZWFrLFxuICAgICAgYWN0dWFsQnBtOiBNYXRoLnJvdW5kKHRoaXMuYWN0dWFsQnBtKSxcbiAgICAgIHRhcmdldEJwbTogTWF0aC5yb3VuZCh0aGlzLnRhcmdldEJwbSksXG4gICAgICBzdHJva2VWb2x1bWU6IE1hdGgucm91bmQodGhpcy5zdHJva2VWb2x1bWUpLFxuICAgICAgcGhhc2U6IHRoaXMuY3VycmVudFBoYXNlLmlkLFxuICAgICAgcGhhc2VMYWJlbDogdGhpcy5jdXJyZW50UGhhc2UubGFiZWwsXG4gICAgICBjeWNsZU51bWJlcjogdGhpcy5jeWNsZU51bWJlcixcbiAgICAgIGJhY2tmbG93QWN0aXZlOiB0aGlzLmJhY2tmbG93VGltZXIgPiAwLFxuICAgICAgZmlicmlsbGF0aW9uQ291bnQ6IHRoaXMuZmliU3BhcmtzLmxlbmd0aCxcbiAgICAgIHBsYXllcjoge1xuICAgICAgICB4OiAwLFxuICAgICAgICB5OiAwLFxuICAgICAgICBzdHJlYWs6IHRoaXMuc3RyZWFrLFxuICAgICAgICBzdGFtaW5hOiBNYXRoLnJvdW5kKHRoaXMuc3RhbWluYSksXG4gICAgICB9LFxuICAgIH07XG4gIH1cbn1cbiJdLAogICJtYXBwaW5ncyI6ICI7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7O0FBQUE7QUFBQTtBQUFBLGFBQU8sVUFBVSxXQUFXO0FBQUE7QUFBQTs7O0FDQTVCLE1BQUFBLGlCQUFtQjs7O0FDNERuQixNQUFNLDBCQUEwQjtBQUdoQyxNQUFNLG1CQUFtQixvQkFBSSxRQUEyQjtBQUV4RCxXQUFTLGdCQUE4QztBQUNyRCxXQUFRLFdBQStDO0FBQUEsRUFDekQ7QUFFQSxXQUFTLGdCQUNQLFNBQ0EsSUFDWTtBQUNaLFFBQUksaUJBQWlCLElBQUksT0FBTyxHQUFHO0FBQ2pDLGFBQU8sUUFBUSxPQUFPLElBQUksTUFBTSx3QkFBd0IsQ0FBQztBQUFBLElBQzNEO0FBQ0EsV0FBTyxJQUFJLFFBQVcsQ0FBQyxTQUFTLFdBQVc7QUFDekMsVUFBSSxVQUFVO0FBQ2QsWUFBTSxRQUFRLFdBQVcsTUFBTTtBQUM3QixZQUFJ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
