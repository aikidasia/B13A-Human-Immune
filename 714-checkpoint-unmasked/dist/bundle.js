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

  // ../tmp/pf-build-phaser-shim-882Vjh/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-882Vjh/phaser-global-shim.cjs"(exports, module) {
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
  var LabAudio = class {
    manager;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.manager = createAudio({
        bgmVolume: 0.38,
        sfxVolume: 0.75,
        muteStorageKey: "checkpoint_unmasked_muted",
        defaultSfxMinGapMs: 35
      });
    }
    async preload() {
      if (this.loaded) return;
      this.loaded = true;
      try {
        await this.manager.load({
          bgm: "assets/audio/bgm_lab.mp3",
          click: "assets/audio/sfx_click.wav",
          alert: "assets/audio/sfx_alert.wav",
          purge: "assets/audio/sfx_purge.wav",
          mask: "assets/audio/sfx_mask.wav",
          scramble: "assets/audio/sfx_scramble.wav",
          victory: "assets/audio/sfx_victory.wav",
          defeat: "assets/audio/sfx_defeat.wav",
          ui: "assets/audio/sfx_ui.wav"
        });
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
    playClick(pitch = 1) {
      this.manager.playSfx("click", { volume: 0.85, rate: pitch, jitter: 0.04, minGapMs: 30 });
    }
    playAlert() {
      this.manager.playSfx("alert", { volume: 0.65, minGapMs: 250 });
    }
    playPurge() {
      this.manager.playSfx("purge", { volume: 0.78, jitter: 0.08, minGapMs: 45 });
    }
    playMask() {
      this.manager.playSfx("mask", { volume: 0.5, jitter: 0.06, minGapMs: 120 });
    }
    playScramble() {
      this.manager.playSfx("scramble", { volume: 0.75, minGapMs: 400 });
    }
    playVictory() {
      this.manager.playSfx("victory", { volume: 0.85, minGapMs: 200 });
    }
    playDefeat() {
      this.manager.playSfx("defeat", { volume: 0.85, minGapMs: 200 });
    }
    playUi() {
      this.manager.playSfx("ui", { volume: 0.6, minGapMs: 40 });
    }
    toggleMute() {
      this.manager.unlock();
      this.manager.toggleMute();
      return this.manager.isMuted();
    }
    isMuted() {
      return this.manager.isMuted();
    }
  };

  // src/ui.ts
  var HudController = class {
    hudEl;
    titleEl;
    endEl;
    endPanelEl;
    btnStart;
    btnRestart;
    btnMute;
    bannerEl;
    scramblePillEl;
    scrambleTimerEl;
    cardAngioEl;
    valStability;
    barStability;
    valAngio;
    barAngio;
    labelWave;
    valWave;
    valPurged;
    valScore;
    endEyebrow;
    endTitle;
    endDesc;
    endScore;
    endPurged;
    endStability;
    bannerTimer = null;
    lastScreen = "";
    constructor(callbacks) {
      this.hudEl = document.getElementById("hud");
      this.titleEl = document.getElementById("overlay-title");
      this.endEl = document.getElementById("overlay-end");
      this.endPanelEl = document.getElementById("panel-end");
      this.btnStart = document.getElementById("btn-start");
      this.btnRestart = document.getElementById("btn-restart");
      this.btnMute = document.getElementById("btn-mute");
      this.bannerEl = document.getElementById("banner");
      this.scramblePillEl = document.getElementById("scramble-pill");
      this.scrambleTimerEl = document.getElementById("scramble-timer");
      this.cardAngioEl = document.getElementById("card-angio");
      this.valStability = document.getElementById("val-stability");
      this.barStability = document.getElementById("bar-stability");
      this.valAngio = document.getElementById("val-angio");
      this.barAngio = document.getElementById("bar-angio");
      this.labelWave = document.getElementById("label-wave");
      this.valWave = document.getElementById("val-wave");
      this.valPurged = document.getElementById("val-purged");
      this.valScore = document.getElementById("val-score");
      this.endEyebrow = document.getElementById("end-eyebrow");
      this.endTitle = document.getElementById("end-title");
      this.endDesc = document.getElementById("end-desc");
      this.endScore = document.getElementById("end-score");
      this.endPurged = document.getElementById("end-purged");
      this.endStability = document.getElementById("end-stability");
      const hintEl = document.getElementById("control-hint-text");
      if (hintEl && window.matchMedia?.("(pointer: coarse)").matches) {
        hintEl.textContent = "Tap masked tumor flags to apply immunotherapy blockades";
      }
      this.btnStart.addEventListener("click", () => {
        if (this.btnStart.disabled) return;
        callbacks.onStart();
      });
      this.btnRestart.addEventListener("click", () => {
        callbacks.onRestart();
      });
      this.btnMute.addEventListener("click", (e) => {
        e.stopPropagation();
        const muted = callbacks.onToggleMute();
        this.setMuteLabel(muted);
      });
    }
    setReady() {
      this.btnStart.disabled = false;
    }
    setMuteLabel(muted) {
      this.btnMute.textContent = muted ? "MUTED" : "SFX ON";
    }
    showBanner(text, variant = "amber", durationMs = 2400) {
      this.bannerEl.textContent = text;
      this.bannerEl.classList.remove("danger", "mint", "show");
      if (variant === "danger") this.bannerEl.classList.add("danger");
      if (variant === "mint") this.bannerEl.classList.add("mint");
      void this.bannerEl.offsetWidth;
      this.bannerEl.classList.add("show");
      if (this.bannerTimer !== null) {
        window.clearTimeout(this.bannerTimer);
      }
      this.bannerTimer = window.setTimeout(() => {
        this.bannerEl.classList.remove("show");
        this.bannerTimer = null;
      }, durationMs);
    }
    sync(state) {
      if (state.screen !== this.lastScreen) {
        this.lastScreen = state.screen;
        if (state.screen === "title") {
          this.titleEl.classList.remove("hidden");
          this.endEl.classList.add("hidden");
          this.hudEl.classList.remove("visible");
        } else if (state.screen === "playing") {
          this.titleEl.classList.add("hidden");
          this.endEl.classList.add("hidden");
          this.hudEl.classList.add("visible");
        } else {
          this.titleEl.classList.add("hidden");
          this.endEl.classList.remove("hidden");
          this.hudEl.classList.remove("visible");
          this.renderEndScreen(state);
        }
      }
      const stabPct = Math.max(0, Math.min(100, Math.round(state.stability)));
      this.valStability.textContent = `${stabPct}%`;
      this.barStability.style.width = `${stabPct}%`;
      this.barStability.classList.toggle("low", stabPct < 35);
      this.valStability.className = stabPct < 35 ? "hud-val coral" : "hud-val mint";
      const angioPct = Math.max(0, Math.min(100, Math.round(state.angiogenesis)));
      this.valAngio.textContent = state.scrambleActive ? "BREACH" : `${angioPct}%`;
      this.barAngio.style.width = `${angioPct}%`;
      this.valAngio.className = state.scrambleActive || angioPct >= 70 ? "hud-val coral" : "hud-val amber";
      this.cardAngioEl.classList.toggle("scramble-active", state.scrambleActive);
      if (state.scrambleActive) {
        this.labelWave.textContent = "Rogue Left";
        this.valWave.textContent = `${state.activeTumors}`;
        this.valWave.className = "stat-num coral";
        this.scramblePillEl.classList.add("active");
        this.scrambleTimerEl.textContent = `${Math.max(0, state.scrambleTimeLeft).toFixed(1)}s`;
      } else {
        this.labelWave.textContent = "Day";
        this.valWave.textContent = `${state.day} / ${state.maxDays}`;
        this.valWave.className = "stat-num cyan";
        this.scramblePillEl.classList.remove("active");
      }
      this.valPurged.textContent = `${state.purged}`;
      this.valScore.textContent = `${state.score}`;
    }
    renderEndScreen(state) {
      this.endPanelEl.classList.remove("win", "loss");
      this.endPanelEl.classList.add(state.won ? "win" : "loss");
      if (state.won) {
        this.endEyebrow.textContent = state.scrambleActive ? "Clutch Remission" : "Protocol Complete";
        this.endEyebrow.className = "eyebrow";
        this.endTitle.innerHTML = "REMISSION <span>ACHIEVED</span>";
        this.endDesc.textContent = state.scrambleActive ? "You unmasked and purged every vascularized rogue cluster before the angiogenesis timer expired!" : "All checkpoint disguises were unmasked and T-Cell recognition restored across all 5 days.";
      } else {
        this.endEyebrow.textContent = "Immune Evasion";
        this.endEyebrow.className = "eyebrow coral";
        this.endTitle.innerHTML = "TUMOR <span>ESCAPED</span>";
        this.endDesc.textContent = state.stability <= 0 ? "Cellular stability collapsed under unchecked tumor proliferation." : "Angiogenesis fed the remaining rogue clusters before your T-Cells could finish the purge.";
      }
      this.endScore.textContent = `${state.score}`;
      this.endPurged.textContent = `${state.purged}`;
      this.endStability.textContent = `${Math.max(0, Math.round(state.stability))}%`;
    }
  };

  // src/scenes/LabScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());

  // src/config.ts
  var PALETTE = {
    navyDeep: 659752,
    navyMid: 988970,
    coral: 16735835,
    coralSoft: 16743024,
    crimson: 14427686,
    amber: 16498468,
    mint: 2943651,
    cyan: 3718648,
    silenced: 6583435,
    white: 16317180
  };
  var WAVE_CONFIGS = [
    {
      day: 1,
      durationSec: 20,
      spawnIntervalSec: 4.4,
      waveBurstCount: 2,
      maxFlags: 1,
      maskDelaySec: 1.4,
      lullRadiusMul: 2.3,
      angioRatePerMasked: 1.55
    },
    {
      day: 2,
      durationSec: 21,
      spawnIntervalSec: 3.9,
      waveBurstCount: 2,
      maxFlags: 2,
      maskDelaySec: 1.15,
      lullRadiusMul: 2.45,
      angioRatePerMasked: 1.75
    },
    {
      day: 3,
      durationSec: 22,
      spawnIntervalSec: 3.4,
      waveBurstCount: 3,
      maxFlags: 2,
      maskDelaySec: 0.95,
      lullRadiusMul: 2.6,
      angioRatePerMasked: 1.95
    },
    {
      day: 4,
      durationSec: 23,
      spawnIntervalSec: 3.1,
      waveBurstCount: 3,
      maxFlags: 3,
      maskDelaySec: 0.85,
      lullRadiusMul: 2.75,
      angioRatePerMasked: 2.15
    },
    {
      day: 5,
      durationSec: 24,
      spawnIntervalSec: 2.8,
      waveBurstCount: 4,
      maxFlags: 3,
      maskDelaySec: 0.75,
      lullRadiusMul: 2.85,
      angioRatePerMasked: 2.35
    }
  ];
  var GAME_RULES = {
    maxDays: WAVE_CONFIGS.length,
    scrambleDurationSec: 18,
    hitstopSec: 0.048,
    stabilityDrainPerMaskedPerSec: 1.45,
    stabilityDrainPerUnmaskedPerSec: 0.35,
    stabilityRecoveryOnPurge: 2.5,
    angioDecayWhenClearPerSec: 2.8,
    angioReliefOnPurge: 2.2,
    tCellCount: 7,
    nkCellCount: 3
  };
  function buildCellMatrixCoords() {
    const coords = [];
    const rows = [
      { count: 5, y: -0.58 },
      { count: 6, y: -0.18 },
      { count: 6, y: 0.24 },
      { count: 5, y: 0.64 }
    ];
    const layout = [
      { count: 4, y: -0.54 },
      { count: 5, y: -0.16 },
      { count: 5, y: 0.22 },
      { count: 4, y: 0.6 }
    ];
    void rows;
    for (let r = 0; r < layout.length; r++) {
      const row = layout[r];
      const span = row.count === 5 ? 0.76 : 0.6;
      for (let c = 0; c < row.count; c++) {
        const t = row.count > 1 ? c / (row.count - 1) : 0.5;
        const nx = -span + t * span * 2;
        const jitterX = Math.sin(r * 7 + c * 13) * 0.025;
        const jitterY = Math.cos(r * 11 + c * 5) * 0.025;
        coords.push({ normX: nx + jitterX, normY: row.y + jitterY });
      }
    }
    return coords;
  }

  // src/scenes/LabScene.ts
  var LabScene = class extends import_phaser.default.Scene {
    audio;
    hud;
    // World display objects
    bgTile;
    vesselGfx;
    fieldGfx;
    overlayGfx;
    reticleGfx;
    // Layout bounds
    viewW = 1280;
    viewH = 720;
    fieldCenterX = 640;
    fieldCenterY = 380;
    fieldHalfW = 500;
    fieldHalfH = 260;
    baseCellRadius = 34;
    // Simulation state
    screen = "title";
    paused = false;
    won = false;
    scrambleActive = false;
    scrambleTimeLeft = GAME_RULES.scrambleDurationSec;
    stability = 100;
    angiogenesis = 0;
    dayIndex = 0;
    dayElapsed = 0;
    spawnTimer = 0;
    score = 0;
    purged = 0;
    unmaskedCount = 0;
    totalTime = 0;
    hitstopTimer = 0;
    shakeTimer = 0;
    shakeIntensity = 0;
    lastPointerX = 640;
    lastPointerY = 360;
    focusedCellId = null;
    gamepadCooldown = 0;
    // Entities
    cells = [];
    immuneUnits = [];
    flights = [];
    bursts = [];
    particles = [];
    floatingTags = [];
    vesselRoots = [];
    resizeHandler;
    keySpace;
    keyEnter;
    keyMute;
    keyRestart;
    keyTab;
    constructor() {
      super("LabScene");
    }
    initServices(audio, hud) {
      this.audio = audio;
      this.hud = hud;
    }
    preload() {
      this.load.image("bg_lab", "assets/backgrounds/lab_matrix.png");
      this.load.image("cell_normal", "assets/sprites/cell_normal.png");
      this.load.image("cell_tumor", "assets/sprites/cell_tumor.png");
      this.load.image("cell_tcell", "assets/sprites/cell_tcell.png");
      this.load.image("cell_nk", "assets/sprites/cell_nk.png");
      this.load.image("blockade", "assets/sprites/blockade_antibody.png");
    }
    create() {
      this.resetInternalState();
      this.viewW = this.scale.width || window.innerWidth || 1280;
      this.viewH = this.scale.height || window.innerHeight || 720;
      this.bgTile = this.add.tileSprite(0, 0, this.viewW, this.viewH, "bg_lab").setOrigin(0, 0).setDepth(0);
      this.vesselGfx = this.add.graphics().setDepth(2);
      this.fieldGfx = this.add.graphics().setDepth(4);
      this.overlayGfx = this.add.graphics().setDepth(16);
      this.reticleGfx = this.add.graphics().setDepth(22);
      this.vesselRoots = [];
      const edges = ["top", "bottom", "left", "right"];
      for (let e = 0; e < edges.length; e++) {
        for (let i = 0; i < 4; i++) {
          this.vesselRoots.push({
            edge: edges[e],
            t: 0.14 + i * 0.24 + (e * 17 + i * 31) % 7 * 8e-3,
            seed: e * 100 + i * 29 + 7
          });
        }
      }
      this.computeLayout();
      this.spawnTissueMatrix();
      this.spawnImmunePatrol();
      this.setupTitleDemo();
      this.input.on("pointerdown", (pointer) => {
        this.lastPointerX = pointer.x;
        this.lastPointerY = pointer.y;
        if (this.screen === "playing" && !this.paused) {
          this.audio?.unlockAndStartBgm();
          this.handlePlayfieldClick(pointer.x, pointer.y);
        }
      });
      this.input.on("pointermove", (pointer) => {
        this.lastPointerX = pointer.x;
        this.lastPointerY = pointer.y;
      });
      if (this.input.keyboard) {
        this.keySpace = this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.SPACE);
        this.keyEnter = this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.ENTER);
        this.keyMute = this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.M);
        this.keyRestart = this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.R);
        this.keyTab = this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.TAB);
      }
      this.resizeHandler = (gameSize) => {
        this.viewW = Math.max(320, gameSize.width);
        this.viewH = Math.max(240, gameSize.height);
        this.applyResize();
      };
      this.scale.on("resize", this.resizeHandler);
      this.events.once("shutdown", () => {
        if (this.resizeHandler) {
          this.scale.off("resize", this.resizeHandler);
          this.resizeHandler = void 0;
        }
      });
      this.hud?.setReady();
      this.hud?.sync(this.getSnapshot());
    }
    resetInternalState() {
      this.screen = "title";
      this.paused = false;
      this.won = false;
      this.scrambleActive = false;
      this.scrambleTimeLeft = GAME_RULES.scrambleDurationSec;
      this.stability = 100;
      this.angiogenesis = 0;
      this.dayIndex = 0;
      this.dayElapsed = 0;
      this.spawnTimer = 0;
      this.score = 0;
      this.purged = 0;
      this.unmaskedCount = 0;
      this.totalTime = 0;
      this.hitstopTimer = 0;
      this.shakeTimer = 0;
      this.shakeIntensity = 0;
      this.focusedCellId = null;
      this.cells = [];
      this.immuneUnits = [];
      this.flights = [];
      this.bursts = [];
      this.particles = [];
      this.floatingTags = [];
    }
    computeLayout() {
      const topSafe = this.viewW < 760 ? 74 : 84;
      const bottomSafe = 44;
      const sideSafe = Math.max(28, this.viewW * 0.05);
      const usableW = Math.max(260, this.viewW - sideSafe * 2);
      const usableH = Math.max(180, this.viewH - topSafe - bottomSafe);
      this.fieldCenterX = this.viewW * 0.5;
      this.fieldCenterY = topSafe + usableH * 0.5;
      this.fieldHalfW = usableW * 0.48;
      this.fieldHalfH = usableH * 0.47;
      const minCellGap = Math.min(usableW / 5.4, usableH / 4.4);
      this.baseCellRadius = import_phaser.default.Math.Clamp(minCellGap * 0.34, 21, 38);
    }
    applyResize() {
      this.computeLayout();
      if (this.bgTile) {
        this.bgTile.setSize(this.viewW, this.viewH);
      }
      for (const cell of this.cells) {
        cell.x = this.fieldCenterX + cell.normX * this.fieldHalfW;
        cell.y = this.fieldCenterY + cell.normY * this.fieldHalfH;
        cell.radius = this.baseCellRadius;
        cell.sprite.setPosition(cell.x, cell.y);
        this.updateCellSpriteScale(cell);
        this.positionFlagAntibodies(cell);
      }
      for (const unit of this.immuneUnits) {
        unit.x = import_phaser.default.Math.Clamp(unit.x, 24, this.viewW - 24);
        unit.y = import_phaser.default.Math.Clamp(unit.y, 70, this.viewH - 24);
        unit.patrolX = import_phaser.default.Math.Clamp(unit.patrolX, 40, this.viewW - 40);
        unit.patrolY = import_phaser.default.Math.Clamp(unit.patrolY, 80, this.viewH - 40);
        this.updateImmuneSpriteScale(unit);
      }
    }
    spawnTissueMatrix() {
      const coords = buildCellMatrixCoords();
      this.cells = coords.map((pt, idx) => {
        const x = this.fieldCenterX + pt.normX * this.fieldHalfW;
        const y = this.fieldCenterY + pt.normY * this.fieldHalfH;
        const sprite = this.add.image(x, y, "cell_normal").setDepth(6);
        const cell = {
          id: idx,
          normX: pt.normX,
          normY: pt.normY,
          x,
          y,
          radius: this.baseCellRadius,
          status: "healthy",
          phase: idx * 0.73,
          alertTimer: 0,
          alertDuration: 1.4,
          willSelfDestruct: false,
          maskCooldown: 0,
          rearmTimer: 0,
          maxFlags: 1,
          flags: [],
          hp: 100,
          maxHp: 100,
          pulse: 0,
          sprite
        };
        this.updateCellSpriteScale(cell);
        return cell;
      });
    }
    spawnImmunePatrol() {
      this.immuneUnits = [];
      let id = 0;
      const total = GAME_RULES.tCellCount + GAME_RULES.nkCellCount;
      for (let i = 0; i < total; i++) {
        const kind = i < GAME_RULES.tCellCount ? "tcell" : "nk";
        const angle = i / total * Math.PI * 2;
        const rx = this.fieldHalfW * 0.68;
        const ry = this.fieldHalfH * 0.68;
        const x = this.fieldCenterX + Math.cos(angle) * rx;
        const y = this.fieldCenterY + Math.sin(angle) * ry;
        const sprite = this.add.image(x, y, kind === "tcell" ? "cell_tcell" : "cell_nk").setDepth(kind === "tcell" ? 12 : 11);
        const unit = {
          id: id++,
          kind,
          x,
          y,
          vx: Math.cos(angle + Math.PI / 2) * 60,
          vy: Math.sin(angle + Math.PI / 2) * 60,
          angle: angle + Math.PI / 2,
          speed: kind === "tcell" ? 132 : 155,
          silenced: false,
          silencePulse: i * 1.1,
          targetCellId: null,
          attackCooldown: 0,
          patrolX: this.fieldCenterX + Math.cos(angle + 1.2) * rx * 0.85,
          patrolY: this.fieldCenterY + Math.sin(angle + 1.2) * ry * 0.85,
          sprite
        };
        this.updateImmuneSpriteScale(unit);
        this.immuneUnits.push(unit);
      }
    }
    setupTitleDemo() {
      if (this.cells.length > 9) {
        const demo = this.cells[6];
        this.mutateToTumor(demo, 1, true);
      }
    }
    updateCellSpriteScale(cell) {
      const targetDiameter = cell.radius * (cell.status === "healthy" ? 2.05 : 2.38);
      const baseScale = targetDiameter / 256;
      const breath = 1 + Math.sin(this.totalTime * 2.2 + cell.phase) * 0.032 + cell.pulse * 0.14;
      cell.sprite.setScale(baseScale * breath);
    }
    updateImmuneSpriteScale(unit) {
      const targetSize = this.baseCellRadius * (unit.kind === "tcell" ? 1.28 : 1.14);
      unit.sprite.setScale(targetSize / 256);
    }
    // Public API invoked by UI & window.game
    startGame() {
      this.audio?.unlockAndStartBgm();
      this.audio?.playUi();
      this.beginNewRun();
    }
    restartGame() {
      this.audio?.unlockAndStartBgm();
      this.audio?.playUi();
      this.beginNewRun();
    }
    setPaused(p) {
      this.paused = p;
    }
    beginNewRun() {
      this.screen = "playing";
      this.paused = false;
      this.won = false;
      this.scrambleActive = false;
      this.scrambleTimeLeft = GAME_RULES.scrambleDurationSec;
      this.stability = 100;
      this.angiogenesis = 0;
      this.dayIndex = 0;
      this.dayElapsed = 0;
      this.spawnTimer = 2.6;
      this.score = 0;
      this.purged = 0;
      this.unmaskedCount = 0;
      this.hitstopTimer = 0;
      this.shakeTimer = 0;
      this.focusedCellId = null;
      for (const f of this.flights) f.sprite.destroy();
      this.flights = [];
      for (const tag of this.floatingTags) tag.text.destroy();
      this.floatingTags = [];
      this.bursts = [];
      this.particles = [];
      for (const cell of this.cells) {
        this.clearCellFlags(cell);
        cell.status = "healthy";
        cell.alertTimer = 0;
        cell.maskCooldown = 0;
        cell.rearmTimer = 0;
        cell.hp = 100;
        cell.pulse = 0;
        cell.sprite.setTexture("cell_normal");
        cell.sprite.clearTint().setTintMode(import_phaser.default.TintModes.MULTIPLY);
        cell.sprite.setAlpha(0.92);
        this.updateCellSpriteScale(cell);
      }
      for (const unit of this.immuneUnits) {
        unit.silenced = false;
        unit.targetCellId = null;
        unit.attackCooldown = 0;
        unit.sprite.clearTint().setTintMode(import_phaser.default.TintModes.MULTIPLY);
        unit.sprite.setAlpha(1);
      }
      this.hud?.showBanner("DAY 1 \u2014 DNA ERROR WAVE DETECTED", "amber", 2200);
      this.audio?.playAlert();
      this.triggerDnaWave(2, true);
      this.hud?.sync(this.getSnapshot());
    }
    currentWave() {
      return WAVE_CONFIGS[Math.min(this.dayIndex, WAVE_CONFIGS.length - 1)];
    }
    clearCellFlags(cell) {
      for (const flag of cell.flags) {
        flag.antibodySprite?.destroy();
      }
      cell.flags = [];
    }
    triggerDnaAlert(cell, forceRogue = false) {
      if (cell.status !== "healthy") return;
      cell.status = "dna_alert";
      cell.alertDuration = forceRogue ? 1.15 : 1.5;
      cell.alertTimer = cell.alertDuration;
      cell.willSelfDestruct = !forceRogue && Math.random() < 0.24;
      cell.pulse = 0.7;
      this.spawnBurst(cell.x, cell.y, cell.radius * 1.9, PALETTE.amber, 2.5);
    }
    mutateToTumor(cell, flagCount, immediateMask = false) {
      this.clearCellFlags(cell);
      cell.status = immediateMask ? "rogue_masked" : "rogue_unmasked";
      cell.maxFlags = flagCount;
      cell.hp = 85 + flagCount * 20;
      cell.maxHp = cell.hp;
      cell.maskCooldown = immediateMask ? 0 : this.currentWave().maskDelaySec;
      cell.rearmTimer = 0;
      cell.pulse = 1;
      cell.sprite.setTexture("cell_tumor");
      cell.sprite.setAlpha(1);
      this.updateCellSpriteScale(cell);
      if (immediateMask) {
        this.deployCheckpointFlags(cell, flagCount);
      }
    }
    deployCheckpointFlags(cell, count) {
      this.clearCellFlags(cell);
      cell.status = "rogue_masked";
      const baseAngle = Math.random() * Math.PI * 2;
      for (let i = 0; i < count; i++) {
        cell.flags.push({
          angle: baseAngle + i / count * Math.PI * 2,
          blocked: false,
          blockAnim: 0
        });
      }
      this.spawnBurst(cell.x, cell.y, cell.radius * 2.2, PALETTE.coral, 3);
      if (this.screen === "playing") {
        this.audio?.playMask();
      }
    }
    triggerDnaWave(count, forceAtLeastOneMasked = false) {
      const healthy = this.cells.filter((c) => c.status === "healthy");
      import_phaser.default.Utils.Array.Shuffle(healthy);
      const wave = this.currentWave();
      const spawnNum = Math.min(count, healthy.length);
      for (let i = 0; i < spawnNum; i++) {
        const cell = healthy[i];
        if (i === 0 && forceAtLeastOneMasked) {
          this.mutateToTumor(cell, wave.maxFlags, true);
        } else {
          this.triggerDnaAlert(cell, i < 2);
        }
      }
    }
    handlePlayfieldClick(px, py) {
      let bestCell = null;
      let bestDist = Infinity;
      for (const cell of this.cells) {
        if (cell.status !== "rogue_masked") continue;
        const hitR = Math.max(cell.radius * 1.75, 48);
        const d = import_phaser.default.Math.Distance.Between(px, py, cell.x, cell.y);
        if (d <= hitR && d < bestDist) {
          bestDist = d;
          bestCell = cell;
        }
      }
      if (bestCell) {
        this.applyImmunotherapyBlockade(bestCell, px, py);
        return;
      }
      for (const cell of this.cells) {
        if (cell.status !== "rogue_unmasked") continue;
        const hitR = Math.max(cell.radius * 1.5, 44);
        if (import_phaser.default.Math.Distance.Between(px, py, cell.x, cell.y) <= hitR) {
          this.rallyImmuneTo(cell);
          this.spawnBurst(cell.x, cell.y, cell.radius * 1.8, PALETTE.cyan, 2);
          this.audio?.playUi();
          return;
        }
      }
      this.spawnBurst(px, py, 30, PALETTE.cyan, 1.5);
    }
    applyImmunotherapyBlockade(cell, originX, originY) {
      const flagIndex = cell.flags.findIndex((f) => !f.blocked);
      if (flagIndex === -1) return;
      const flag = cell.flags[flagIndex];
      flag.blocked = true;
      flag.blockAnim = 0.01;
      const startX = originX ?? this.fieldCenterX;
      const startY = originY ?? this.viewH - 20;
      const abSprite = this.add.image(startX, startY, "blockade").setDepth(15);
      const abScale = this.baseCellRadius * 0.92 / 256;
      abSprite.setScale(abScale);
      flag.antibodySprite = abSprite;
      this.flights.push({
        startX,
        startY,
        targetCellId: cell.id,
        flagIndex,
        progress: 0,
        sprite: abSprite
      });
      const blockedCount = cell.flags.filter((f) => f.blocked).length;
      const allBlocked = blockedCount >= cell.flags.length;
      this.audio?.playClick(allBlocked ? 1.12 : 0.96 + blockedCount * 0.08);
      this.hitstopTimer = GAME_RULES.hitstopSec;
      this.shakeTimer = allBlocked ? 0.14 : 0.08;
      this.shakeIntensity = allBlocked ? 4.2 : 2.2;
      cell.pulse = 1;
      if (typeof navigator !== "undefined" && navigator.vibrate) {
        navigator.vibrate(allBlocked ? 22 : 12);
      }
      const flagPos = this.getFlagWorldPos(cell, flag);
      this.spawnBurst(flagPos.x, flagPos.y, cell.radius * 1.9, PALETTE.mint, 3);
      this.spawnParticles(flagPos.x, flagPos.y, PALETTE.mint, allBlocked ? 14 : 7);
      if (allBlocked) {
        cell.status = "rogue_unmasked";
        cell.rearmTimer = this.dayIndex >= 3 ? 7.5 : 10.5;
        this.unmaskedCount++;
        this.score += 50 * cell.flags.length;
        this.spawnBurst(cell.x, cell.y, cell.radius * 3.1, PALETTE.cyan, 3.5);
        this.spawnFloatingTag(cell.x, cell.y - cell.radius * 1.1, "UNMASKED!", "#2CEAA3");
        this.wakeNearbyTCells(cell);
        this.rallyImmuneTo(cell);
      } else {
        this.score += 20;
        const left = cell.flags.length - blockedCount;
        this.spawnFloatingTag(flagPos.x, flagPos.y - 14, `BLOCKED (${left} LEFT)`, "#38BDF8");
      }
    }
    wakeNearbyTCells(cell) {
      const wakeRadius = this.baseCellRadius * 4.5;
      for (const unit of this.immuneUnits) {
        if (unit.kind !== "tcell") continue;
        if (import_phaser.default.Math.Distance.Between(unit.x, unit.y, cell.x, cell.y) <= wakeRadius) {
          unit.silenced = false;
          unit.targetCellId = cell.id;
          unit.sprite.clearTint().setTintMode(import_phaser.default.TintModes.MULTIPLY);
          unit.sprite.setAlpha(1);
          this.spawnBurst(unit.x, unit.y, 28, PALETTE.mint, 2);
        }
      }
    }
    rallyImmuneTo(cell) {
      let assigned = 0;
      const sorted = [...this.immuneUnits].filter((u) => !u.silenced).sort(
        (a, b) => import_phaser.default.Math.Distance.Between(a.x, a.y, cell.x, cell.y) - import_phaser.default.Math.Distance.Between(b.x, b.y, cell.x, cell.y)
      );
      for (const u of sorted) {
        u.targetCellId = cell.id;
        assigned++;
        if (assigned >= 2) break;
      }
    }
    purgeCell(cell, byApoptosis = false) {
      this.clearCellFlags(cell);
      cell.status = "healthy";
      cell.hp = 100;
      cell.alertTimer = 0;
      cell.pulse = 0.9;
      cell.sprite.setTexture("cell_normal");
      cell.sprite.clearTint().setTintMode(import_phaser.default.TintModes.MULTIPLY);
      cell.sprite.setAlpha(0.92);
      this.updateCellSpriteScale(cell);
      this.spawnBurst(cell.x, cell.y, cell.radius * 2.5, PALETTE.mint, 3);
      this.spawnParticles(cell.x, cell.y, byApoptosis ? PALETTE.cyan : PALETTE.coralSoft, 14);
      if (byApoptosis) {
        this.spawnFloatingTag(cell.x, cell.y - cell.radius, "DNA REPAIRED", "#38BDF8");
        return;
      }
      this.audio?.playPurge();
      this.purged++;
      const pts = 120 + this.dayIndex * 25;
      this.score += pts;
      this.stability = Math.min(100, this.stability + GAME_RULES.stabilityRecoveryOnPurge);
      if (!this.scrambleActive) {
        this.angiogenesis = Math.max(0, this.angiogenesis - GAME_RULES.angioReliefOnPurge);
      }
      this.spawnFloatingTag(cell.x, cell.y - cell.radius, `+${pts} PURGED`, "#2CEAA3");
      for (const u of this.immuneUnits) {
        if (u.targetCellId === cell.id) {
          u.targetCellId = null;
        }
      }
    }
    enterScramble() {
      if (this.scrambleActive) return;
      this.scrambleActive = true;
      this.angiogenesis = 100;
      this.scrambleTimeLeft = GAME_RULES.scrambleDurationSec;
      this.audio?.playScramble();
      this.shakeTimer = 0.3;
      this.shakeIntensity = 6;
      this.hud?.showBanner("ANGIOGENESIS BREACH \u2014 PURGE ALL ROGUE CLUSTERS!", "danger", 3400);
      const activeTumors = this.cells.filter(
        (c) => c.status === "rogue_masked" || c.status === "rogue_unmasked"
      );
      if (activeTumors.length < 2) {
        const healthy = this.cells.filter((c) => c.status === "healthy");
        import_phaser.default.Utils.Array.Shuffle(healthy);
        const needed = Math.min(2 - activeTumors.length, healthy.length);
        for (let i = 0; i < needed; i++) {
          this.mutateToTumor(healthy[i], Math.min(3, this.currentWave().maxFlags), true);
        }
      }
    }
    finishGame(won) {
      if (this.screen === "gameover") return;
      this.screen = "gameover";
      this.won = won;
      if (won) {
        this.score += Math.round(this.stability * 5);
        this.audio?.playVictory();
      } else {
        this.audio?.playDefeat();
      }
      this.hud?.sync(this.getSnapshot());
    }
    spawnBurst(x, y, maxRadius, color, lineWidth = 2.5) {
      this.bursts.push({
        x,
        y,
        radius: 8,
        maxRadius,
        color,
        alpha: 0.95,
        lineWidth
      });
    }
    spawnParticles(x, y, color, count) {
      for (let i = 0; i < count; i++) {
        const ang = i / count * Math.PI * 2 + (Math.random() - 0.5) * 0.4;
        const spd = 45 + Math.random() * 115;
        const maxLife = 0.35 + Math.random() * 0.3;
        this.particles.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          life: maxLife,
          maxLife,
          size: 2.5 + Math.random() * 3,
          color
        });
      }
    }
    spawnFloatingTag(x, y, label, color) {
      const text = this.add.text(x, y, label, {
        fontFamily: "ChakraPetch, sans-serif",
        fontSize: "14px",
        fontStyle: "bold",
        color,
        stroke: "#0A1128",
        strokeThickness: 4
      }).setOrigin(0.5).setDepth(24);
      this.floatingTags.push({
        text,
        vy: -36,
        life: 0.85,
        maxLife: 0.85
      });
    }
    getFlagWorldPos(cell, flag) {
      const orbitR = cell.radius * 1.18;
      return {
        x: cell.x + Math.cos(flag.angle) * orbitR,
        y: cell.y + Math.sin(flag.angle) * orbitR
      };
    }
    positionFlagAntibodies(cell) {
      for (const flag of cell.flags) {
        if (flag.antibodySprite && flag.blockAnim >= 1) {
          const pos = this.getFlagWorldPos(cell, flag);
          flag.antibodySprite.setPosition(pos.x, pos.y);
          flag.antibodySprite.setRotation(flag.angle + Math.PI * 0.5);
        }
      }
    }
    // Deterministic simulation step (called from update() and window.game.sim())
    stepSimulation(dt) {
      if (this.paused) return;
      const clampedDt = Math.min(Math.max(dt, 0), 0.05);
      this.pollKeyboardAndGamepad(clampedDt);
      if (this.bgTile) {
        this.bgTile.tilePositionX += clampedDt * 8;
        this.bgTile.tilePositionY += clampedDt * 4;
      }
      if (this.hitstopTimer > 0) {
        this.hitstopTimer = Math.max(0, this.hitstopTimer - clampedDt);
        this.renderVectorLayers();
        return;
      }
      this.totalTime += clampedDt;
      if (this.shakeTimer > 0) {
        this.shakeTimer = Math.max(0, this.shakeTimer - clampedDt);
        const sx = (Math.random() - 0.5) * 2 * this.shakeIntensity;
        const sy = (Math.random() - 0.5) * 2 * this.shakeIntensity;
        this.cameras.main.setScroll(sx, sy);
      } else if (this.cameras.main.scrollX !== 0 || this.cameras.main.scrollY !== 0) {
        this.cameras.main.setScroll(0, 0);
      }
      this.updateAntibodyFlights(clampedDt);
      this.updateEffects(clampedDt);
      if (this.screen === "playing") {
        this.updateGameplay(clampedDt);
      } else {
        for (const cell of this.cells) {
          cell.pulse = Math.max(0, cell.pulse - clampedDt * 2.5);
          for (const f of cell.flags) {
            f.angle += clampedDt * 0.55;
          }
          this.updateCellSpriteScale(cell);
          this.positionFlagAntibodies(cell);
        }
        this.updateImmuneUnits(clampedDt, true);
      }
      this.renderVectorLayers();
      this.hud?.sync(this.getSnapshot());
    }
    pollKeyboardAndGamepad(dt) {
      this.gamepadCooldown = Math.max(0, this.gamepadCooldown - dt);
      if (this.keyMute && import_phaser.default.Input.Keyboard.JustDown(this.keyMute)) {
        const muted = this.audio?.toggleMute() ?? false;
        this.hud?.setMuteLabel(muted);
      }
      if (this.screen === "title") {
        if (this.keySpace && import_phaser.default.Input.Keyboard.JustDown(this.keySpace) || this.keyEnter && import_phaser.default.Input.Keyboard.JustDown(this.keyEnter)) {
          this.startGame();
        }
        return;
      }
      if (this.screen === "gameover") {
        if (this.keyRestart && import_phaser.default.Input.Keyboard.JustDown(this.keyRestart) || this.keySpace && import_phaser.default.Input.Keyboard.JustDown(this.keySpace) || this.keyEnter && import_phaser.default.Input.Keyboard.JustDown(this.keyEnter)) {
          this.restartGame();
        }
        return;
      }
      const maskedCells = this.cells.filter((c) => c.status === "rogue_masked");
      if (this.focusedCellId !== null && !maskedCells.some((c) => c.id === this.focusedCellId)) {
        this.focusedCellId = maskedCells[0]?.id ?? null;
      }
      if (this.keyTab && import_phaser.default.Input.Keyboard.JustDown(this.keyTab) && maskedCells.length > 0) {
        const idx = maskedCells.findIndex((c) => c.id === this.focusedCellId);
        this.focusedCellId = maskedCells[(idx + 1) % maskedCells.length].id;
      }
      const fireKey = this.keySpace && import_phaser.default.Input.Keyboard.JustDown(this.keySpace) || this.keyEnter && import_phaser.default.Input.Keyboard.JustDown(this.keyEnter);
      let padFire = false;
      let padNext = false;
      if (typeof navigator !== "undefined" && navigator.getGamepads && this.gamepadCooldown <= 0) {
        const pads = navigator.getGamepads();
        for (const pad of pads) {
          if (!pad) continue;
          if (pad.buttons[0]?.pressed) padFire = true;
          if (pad.buttons[14]?.pressed || pad.buttons[15]?.pressed || Math.abs(pad.axes[0] ?? 0) > 0.6) {
            padNext = true;
          }
        }
        if (padFire || padNext) this.gamepadCooldown = 0.22;
      }
      if (padNext && maskedCells.length > 0) {
        const idx = maskedCells.findIndex((c) => c.id === this.focusedCellId);
        this.focusedCellId = maskedCells[(idx + 1) % maskedCells.length].id;
      }
      if ((fireKey || padFire) && maskedCells.length > 0) {
        const target = maskedCells.find((c) => c.id === this.focusedCellId) ?? maskedCells[0];
        this.focusedCellId = target.id;
        this.applyImmunotherapyBlockade(target, this.fieldCenterX, this.viewH - 24);
      }
    }
    updateGameplay(dt) {
      const wave = this.currentWave();
      let maskedCount = 0;
      let unmaskedCount = 0;
      let alertCount = 0;
      for (const cell of this.cells) {
        cell.pulse = Math.max(0, cell.pulse - dt * 2.5);
        if (cell.status === "dna_alert") {
          alertCount++;
          cell.alertTimer -= dt;
          if (cell.alertTimer <= 0) {
            if (cell.willSelfDestruct) {
              this.purgeCell(cell, true);
            } else {
              const flagCount = Math.random() < 0.65 ? wave.maxFlags : Math.max(1, wave.maxFlags - 1);
              this.mutateToTumor(cell, flagCount, false);
            }
          }
        } else if (cell.status === "rogue_unmasked") {
          unmaskedCount++;
          if (cell.flags.length === 0) {
            cell.maskCooldown -= dt;
            if (cell.maskCooldown <= 0) {
              this.deployCheckpointFlags(cell, cell.maxFlags);
            }
          } else if (cell.rearmTimer > 0) {
            cell.rearmTimer -= dt;
            if (cell.rearmTimer <= 0) {
              this.deployCheckpointFlags(cell, Math.max(1, cell.maxFlags - 1));
            }
          }
        } else if (cell.status === "rogue_masked") {
          maskedCount++;
          for (const f of cell.flags) {
            f.angle += dt * (0.65 + this.dayIndex * 0.08);
          }
        }
        this.updateCellSpriteScale(cell);
        this.positionFlagAntibodies(cell);
      }
      this.updateImmuneUnits(dt, false);
      const stabilityDrain = maskedCount * GAME_RULES.stabilityDrainPerMaskedPerSec + unmaskedCount * GAME_RULES.stabilityDrainPerUnmaskedPerSec;
      this.stability = Math.max(0, this.stability - stabilityDrain * dt);
      if (this.stability <= 0) {
        this.finishGame(false);
        return;
      }
      if (this.scrambleActive) {
        this.scrambleTimeLeft -= dt;
        const remainingRogues = maskedCount + unmaskedCount + alertCount;
        if (remainingRogues === 0) {
          this.finishGame(true);
          return;
        }
        if (this.scrambleTimeLeft <= 0) {
          this.finishGame(false);
          return;
        }
      } else {
        if (maskedCount > 0) {
          this.angiogenesis = Math.min(
            100,
            this.angiogenesis + maskedCount * wave.angioRatePerMasked * dt
          );
        } else if (unmaskedCount === 0) {
          this.angiogenesis = Math.max(
            0,
            this.angiogenesis - GAME_RULES.angioDecayWhenClearPerSec * dt
          );
        }
        if (this.angiogenesis >= 100) {
          this.enterScramble();
          return;
        }
        this.dayElapsed += dt;
        this.spawnTimer -= dt;
        if (this.spawnTimer <= 0) {
          this.spawnTimer = wave.spawnIntervalSec;
          const activeCount = maskedCount + unmaskedCount + alertCount;
          if (activeCount < 6) {
            this.triggerDnaWave(1, false);
          }
        }
        if (this.dayElapsed >= wave.durationSec) {
          if (this.dayIndex < WAVE_CONFIGS.length - 1) {
            this.dayIndex++;
            this.dayElapsed = 0;
            const nextWave = this.currentWave();
            this.spawnTimer = nextWave.spawnIntervalSec;
            this.audio?.playAlert();
            this.hud?.showBanner(
              `DAY ${nextWave.day} \u2014 DNA ERROR WAVE (${nextWave.maxFlags}-FLAG STRAIN)`,
              "amber",
              2600
            );
            this.triggerDnaWave(nextWave.waveBurstCount, true);
          } else {
            const remaining = maskedCount + unmaskedCount + alertCount;
            if (remaining === 0) {
              this.finishGame(true);
              return;
            }
          }
        }
      }
    }
    updateImmuneUnits(dt, ambientOnly) {
      const wave = this.currentWave();
      const lullRadius = this.baseCellRadius * wave.lullRadiusMul;
      const maskedCells = this.cells.filter((c) => c.status === "rogue_masked");
      const targetableCells = this.cells.filter(
        (c) => c.status === "rogue_unmasked" || c.status === "dna_alert" && c.alertTimer < c.alertDuration * 0.7
      );
      for (const unit of this.immuneUnits) {
        unit.attackCooldown = Math.max(0, unit.attackCooldown - dt);
        unit.silencePulse += dt * 2.4;
        let isLulled = false;
        if (unit.kind === "tcell") {
          for (const m of maskedCells) {
            if (import_phaser.default.Math.Distance.Between(unit.x, unit.y, m.x, m.y) <= lullRadius) {
              isLulled = true;
              break;
            }
          }
        }
        unit.silenced = isLulled;
        if (isLulled) {
          unit.sprite.setTint(PALETTE.silenced);
          unit.sprite.setAlpha(0.52);
          unit.vx *= Math.pow(0.25, dt);
          unit.vy *= Math.pow(0.25, dt);
          unit.x += (unit.vx + Math.sin(unit.silencePulse) * 8) * dt;
          unit.y += (unit.vy + Math.cos(unit.silencePulse * 0.8) * 8) * dt;
          unit.sprite.setPosition(unit.x, unit.y);
          continue;
        }
        if (unit.sprite.isTinted) {
          unit.sprite.clearTint();
        }
        unit.sprite.setAlpha(1);
        let targetCell;
        if (!ambientOnly) {
          if (unit.targetCellId !== null) {
            targetCell = targetableCells.find((c) => c.id === unit.targetCellId);
            if (!targetCell) unit.targetCellId = null;
          }
          if (!targetCell && targetableCells.length > 0) {
            let bestScore = Infinity;
            for (const cand of targetableCells) {
              if (unit.kind === "tcell" && cand.status === "dna_alert") continue;
              const d = import_phaser.default.Math.Distance.Between(unit.x, unit.y, cand.x, cand.y);
              const bias = cand.status === "dna_alert" && unit.kind === "nk" ? 0.65 : 1;
              if (d * bias < bestScore) {
                bestScore = d * bias;
                targetCell = cand;
              }
            }
            if (targetCell) unit.targetCellId = targetCell.id;
          }
        }
        let destX = unit.patrolX;
        let destY = unit.patrolY;
        let desiredSpeed = unit.speed * 0.62;
        if (targetCell) {
          destX = targetCell.x;
          destY = targetCell.y;
          desiredSpeed = unit.speed * (unit.kind === "tcell" ? 1.48 : 1.25);
        } else {
          const distToPatrol = import_phaser.default.Math.Distance.Between(unit.x, unit.y, destX, destY);
          if (distToPatrol < 36) {
            unit.patrolX = this.fieldCenterX + (Math.random() - 0.5) * this.fieldHalfW * 1.75;
            unit.patrolY = this.fieldCenterY + (Math.random() - 0.5) * this.fieldHalfH * 1.65;
          }
        }
        const dx = destX - unit.x;
        const dy = destY - unit.y;
        const dist = Math.hypot(dx, dy) || 1;
        const steerX = dx / dist * desiredSpeed;
        const steerY = dy / dist * desiredSpeed;
        const lerp = Math.min(1, dt * 5.2);
        unit.vx = import_phaser.default.Math.Linear(unit.vx, steerX, lerp);
        unit.vy = import_phaser.default.Math.Linear(unit.vy, steerY, lerp);
        unit.x += unit.vx * dt;
        unit.y += unit.vy * dt;
        unit.x = import_phaser.default.Math.Clamp(unit.x, 22, this.viewW - 22);
        unit.y = import_phaser.default.Math.Clamp(unit.y, 72, this.viewH - 22);
        if (Math.hypot(unit.vx, unit.vy) > 6) {
          unit.angle = Math.atan2(unit.vy, unit.vx);
        }
        unit.sprite.setPosition(unit.x, unit.y);
        unit.sprite.setRotation(unit.angle);
        if (targetCell && dist <= targetCell.radius * 1.15 && unit.attackCooldown <= 0) {
          unit.attackCooldown = 0.28;
          if (targetCell.status === "dna_alert") {
            this.purgeCell(targetCell, true);
          } else {
            const dmg = unit.kind === "tcell" ? 42 : 28;
            targetCell.hp -= dmg;
            targetCell.pulse = 0.75;
            this.spawnParticles(targetCell.x, targetCell.y, PALETTE.cyan, 5);
            if (targetCell.hp <= 0) {
              this.purgeCell(targetCell, false);
            }
          }
        }
      }
    }
    updateAntibodyFlights(dt) {
      for (let i = this.flights.length - 1; i >= 0; i--) {
        const f = this.flights[i];
        f.progress = Math.min(1, f.progress + dt * 7.5);
        const cell = this.cells.find((c) => c.id === f.targetCellId);
        const flag = cell?.flags[f.flagIndex];
        if (!cell || !flag) {
          f.sprite.destroy();
          this.flights.splice(i, 1);
          continue;
        }
        const dest = this.getFlagWorldPos(cell, flag);
        const ease = 1 - Math.pow(1 - f.progress, 3);
        f.sprite.setPosition(
          import_phaser.default.Math.Linear(f.startX, dest.x, ease),
          import_phaser.default.Math.Linear(f.startY, dest.y, ease)
        );
        f.sprite.setRotation(flag.angle + Math.PI * 0.5);
        flag.blockAnim = f.progress;
        if (f.progress >= 1) {
          this.flights.splice(i, 1);
        }
      }
    }
    updateEffects(dt) {
      for (let i = this.bursts.length - 1; i >= 0; i--) {
        const b = this.bursts[i];
        b.radius = import_phaser.default.Math.Linear(b.radius, b.maxRadius, Math.min(1, dt * 11));
        b.alpha -= dt * 2.4;
        if (b.alpha <= 0.02) {
          this.bursts.splice(i, 1);
        }
      }
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.life -= dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= Math.pow(0.15, dt);
        p.vy *= Math.pow(0.15, dt);
        if (p.life <= 0) {
          this.particles.splice(i, 1);
        }
      }
      for (let i = this.floatingTags.length - 1; i >= 0; i--) {
        const tag = this.floatingTags[i];
        tag.life -= dt;
        tag.text.y += tag.vy * dt;
        tag.text.setAlpha(Math.max(0, tag.life / tag.maxLife));
        if (tag.life <= 0) {
          tag.text.destroy();
          this.floatingTags.splice(i, 1);
        }
      }
    }
    renderVectorLayers() {
      this.vesselGfx.clear();
      this.fieldGfx.clear();
      this.overlayGfx.clear();
      this.reticleGfx.clear();
      this.fieldGfx.lineStyle(1, PALETTE.cyan, 0.09);
      this.fieldGfx.strokeEllipse(
        this.fieldCenterX,
        this.fieldCenterY,
        this.fieldHalfW * 2.04,
        this.fieldHalfH * 2.04
      );
      const angioRatio = this.angiogenesis / 100;
      if (angioRatio > 0.01) {
        const tumorCells = this.cells.filter(
          (c) => c.status === "rogue_masked" || c.status === "rogue_unmasked"
        );
        const pulse = 0.72 + Math.sin(this.totalTime * (this.scrambleActive ? 9 : 4)) * 0.28;
        for (const root of this.vesselRoots) {
          const start = this.getEdgePoint(root.edge, root.t);
          let targetX = this.fieldCenterX;
          let targetY = this.fieldCenterY;
          if (tumorCells.length > 0) {
            let nearest = tumorCells[0];
            let minD = Infinity;
            for (const t of tumorCells) {
              const d = import_phaser.default.Math.Distance.Between(start.x, start.y, t.x, t.y);
              if (d < minD) {
                minD = d;
                nearest = t;
              }
            }
            targetX = nearest.x;
            targetY = nearest.y;
          }
          this.drawAngiogenesisBranch(
            start.x,
            start.y,
            targetX,
            targetY,
            angioRatio,
            root.seed,
            pulse
          );
        }
        if (this.scrambleActive) {
          this.overlayGfx.lineStyle(6, PALETTE.coral, 0.35 + pulse * 0.35);
          this.overlayGfx.strokeRect(3, 3, this.viewW - 6, this.viewH - 6);
        }
      }
      const lullRadius = this.baseCellRadius * this.currentWave().lullRadiusMul;
      for (const cell of this.cells) {
        if (cell.status === "dna_alert") {
          const pct = 1 - cell.alertTimer / cell.alertDuration;
          const ringR = cell.radius * (1.22 + Math.sin(this.totalTime * 14) * 0.08);
          this.overlayGfx.lineStyle(2.5, PALETTE.amber, 0.85);
          this.overlayGfx.strokeCircle(cell.x, cell.y, ringR);
          this.overlayGfx.lineStyle(4, PALETTE.coral, 0.9);
          this.overlayGfx.beginPath();
          this.overlayGfx.arc(
            cell.x,
            cell.y,
            cell.radius * 1.04,
            -Math.PI / 2,
            -Math.PI / 2 + pct * Math.PI * 2,
            false
          );
          this.overlayGfx.strokePath();
        } else if (cell.status === "rogue_masked") {
          const haloPulse = 0.09 + Math.sin(this.totalTime * 3.5 + cell.phase) * 0.035;
          this.fieldGfx.fillStyle(PALETTE.coral, haloPulse);
          this.fieldGfx.fillCircle(cell.x, cell.y, lullRadius);
          this.fieldGfx.lineStyle(1.5, PALETTE.coralSoft, 0.34);
          this.fieldGfx.strokeCircle(cell.x, cell.y, lullRadius);
          for (const flag of cell.flags) {
            const pos = this.getFlagWorldPos(cell, flag);
            if (!flag.blocked) {
              this.overlayGfx.lineStyle(2, PALETTE.amber, 0.75);
              this.overlayGfx.lineBetween(cell.x, cell.y, pos.x, pos.y);
              const beaconR = 10 + Math.sin(this.totalTime * 9 + flag.angle) * 2.2;
              this.overlayGfx.fillStyle(PALETTE.coral, 0.32);
              this.overlayGfx.fillCircle(pos.x, pos.y, beaconR + 5);
              this.overlayGfx.fillStyle(PALETTE.amber, 0.95);
              this.overlayGfx.fillCircle(pos.x, pos.y, beaconR * 0.72);
              this.overlayGfx.lineStyle(2, PALETTE.white, 0.95);
              this.overlayGfx.strokeCircle(pos.x, pos.y, beaconR * 0.72);
            } else {
              this.overlayGfx.lineStyle(2, PALETTE.mint, 0.6);
              this.overlayGfx.lineBetween(cell.x, cell.y, pos.x, pos.y);
            }
          }
          if (this.focusedCellId === cell.id && this.screen === "playing") {
            this.reticleGfx.lineStyle(2, PALETTE.mint, 0.85);
            this.reticleGfx.strokeCircle(cell.x, cell.y, cell.radius * 1.55);
          }
        } else if (cell.status === "rogue_unmasked") {
          const hpRatio = import_phaser.default.Math.Clamp(cell.hp / cell.maxHp, 0, 1);
          this.overlayGfx.lineStyle(2.5, PALETTE.mint, 0.85);
          this.overlayGfx.strokeCircle(cell.x, cell.y, cell.radius * 1.24);
          this.overlayGfx.lineStyle(4, PALETTE.coralSoft, 0.9);
          this.overlayGfx.beginPath();
          this.overlayGfx.arc(
            cell.x,
            cell.y,
            cell.radius * 1.38,
            -Math.PI / 2,
            -Math.PI / 2 + hpRatio * Math.PI * 2,
            false
          );
          this.overlayGfx.strokePath();
        }
      }
      for (const unit of this.immuneUnits) {
        if (unit.silenced) {
          const r = 13 + Math.sin(unit.silencePulse * 1.6) * 2.5;
          this.overlayGfx.lineStyle(1.5, PALETTE.silenced, 0.7);
          this.overlayGfx.strokeCircle(unit.x, unit.y, r);
        }
      }
      for (const b of this.bursts) {
        this.overlayGfx.lineStyle(b.lineWidth, b.color, b.alpha);
        this.overlayGfx.strokeCircle(b.x, b.y, b.radius);
      }
      for (const p of this.particles) {
        const a = Math.max(0, p.life / p.maxLife);
        this.overlayGfx.fillStyle(p.color, a);
        this.overlayGfx.fillCircle(p.x, p.y, p.size * a);
      }
    }
    getEdgePoint(edge, t) {
      switch (edge) {
        case "top":
          return { x: this.viewW * t, y: 0 };
        case "bottom":
          return { x: this.viewW * t, y: this.viewH };
        case "left":
          return { x: 0, y: this.viewH * t };
        case "right":
          return { x: this.viewW, y: this.viewH * t };
      }
    }
    drawAngiogenesisBranch(sx, sy, tx, ty, growth, seed, pulse) {
      const segments = 6;
      const reached = growth * 0.88;
      let px = sx;
      let py = sy;
      const dx = tx - sx;
      const dy = ty - sy;
      const len = Math.hypot(dx, dy) || 1;
      const perpX = -dy / len;
      const perpY = dx / len;
      for (let i = 1; i <= segments; i++) {
        const f = i / segments;
        if (f > reached + 0.14) break;
        const segProgress = import_phaser.default.Math.Clamp((reached - (i - 1) / segments) * segments, 0, 1);
        const wobble = Math.sin(seed + i * 2.1 + this.totalTime * 0.8) * 18 * (1 - f * 0.4);
        const nx = sx + dx * f + perpX * wobble;
        const ny = sy + dy * f + perpY * wobble;
        const ex = import_phaser.default.Math.Linear(px, nx, segProgress);
        const ey = import_phaser.default.Math.Linear(py, ny, segProgress);
        const width = Math.max(1.2, (1 - f * 0.65) * 4.5);
        this.vesselGfx.lineStyle(width + 2.5, PALETTE.crimson, 0.22 * pulse);
        this.vesselGfx.lineBetween(px, py, ex, ey);
        this.vesselGfx.lineStyle(width, PALETTE.coral, 0.68 * pulse);
        this.vesselGfx.lineBetween(px, py, ex, ey);
        if (i % 2 === 0 && segProgress > 0.65) {
          const side = i % 4 === 0 ? 1 : -1;
          const fx = ex + dx / len * 16 + perpX * side * 22;
          const fy = ey + dy / len * 16 + perpY * side * 22;
          this.vesselGfx.lineStyle(1.4, PALETTE.coralSoft, 0.48 * pulse);
          this.vesselGfx.lineBetween(ex, ey, fx, fy);
        }
        px = ex;
        py = ey;
      }
    }
    update(_time, delta) {
      this.stepSimulation(delta / 1e3);
    }
    getSnapshot() {
      let activeTumors = 0;
      let maskedTumors = 0;
      for (const c of this.cells) {
        if (c.status === "rogue_masked") {
          activeTumors++;
          maskedTumors++;
        } else if (c.status === "rogue_unmasked") {
          activeTumors++;
        }
      }
      const silencedTCells = this.immuneUnits.filter((u) => u.silenced).length;
      return {
        screen: this.screen,
        won: this.won,
        scrambleActive: this.scrambleActive,
        scrambleTimeLeft: Number(this.scrambleTimeLeft.toFixed(2)),
        stability: Number(this.stability.toFixed(1)),
        angiogenesis: Number(this.angiogenesis.toFixed(1)),
        day: this.dayIndex + 1,
        maxDays: GAME_RULES.maxDays,
        score: this.score,
        purged: this.purged,
        unmaskedCount: this.unmaskedCount,
        activeTumors,
        maskedTumors,
        silencedTCells,
        lives: Math.ceil(this.stability / 25),
        player: { x: Math.round(this.lastPointerX), y: Math.round(this.lastPointerY) }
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
    try {
      if (document.fonts?.ready) {
        await document.fonts.ready;
      }
    } catch {
    }
    const audio = new LabAudio();
    void audio.preload();
    const scene = new LabScene();
    const hud = new HudController({
      onStart: () => scene.startGame(),
      onRestart: () => scene.restartGame(),
      onToggleMute: () => audio.toggleMute()
    });
    hud.setMuteLabel(audio.isMuted());
    scene.initServices(audio, hud);
    const game = new import_phaser2.default.Game({
      type: import_phaser2.default.CANVAS,
      parent: "game-root",
      backgroundColor: `#${PALETTE.navyDeep.toString(16).padStart(6, "0")}`,
      scale: {
        mode: import_phaser2.default.Scale.RESIZE,
        width: window.innerWidth || 1280,
        height: window.innerHeight || 720
      },
      render: {
        antialias: true,
        mipmapFilter: "LINEAR_MIPMAP_LINEAR"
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
        return scene.getSnapshot();
      },
      sim(seconds) {
        const step = 1 / 60;
        const steps = Math.max(1, Math.round(seconds / step));
        for (let i = 0; i < steps; i++) {
          scene.stepSimulation(step);
        }
      },
      pause() {
        scene.setPaused(true);
      },
      resume() {
        scene.setPaused(false);
      },
      start() {
        scene.startGame();
      },
      restart() {
        scene.restartGame();
      }
    };
  }
  void boot();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLTg4MlZqaC9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uL3NyYy9tYWluLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0udHMiLCAiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpby50cyIsICIuLi9zcmMvYXVkaW8udHMiLCAiLi4vc3JjL3VpLnRzIiwgIi4uL3NyYy9zY2VuZXMvTGFiU2NlbmUudHMiLCAiLi4vc3JjL2NvbmZpZy50cyJdLAogICJzb3VyY2VzQ29udGVudCI6IFsibW9kdWxlLmV4cG9ydHMgPSBnbG9iYWxUaGlzLlBoYXNlcjtcbiIsICJpbXBvcnQgUGhhc2VyIGZyb20gJ3BoYXNlcic7XG5pbXBvcnQgeyBMYWJBdWRpbyB9IGZyb20gJy4vYXVkaW8nO1xuaW1wb3J0IHsgSHVkQ29udHJvbGxlciB9IGZyb20gJy4vdWknO1xuaW1wb3J0IHsgTGFiU2NlbmUgfSBmcm9tICcuL3NjZW5lcy9MYWJTY2VuZSc7XG5pbXBvcnQgeyBQQUxFVFRFIH0gZnJvbSAnLi9jb25maWcnO1xuXG5mdW5jdGlvbiBlbmFibGVUaWxlU3ByaXRlSGFyZHdhcmVSZXBlYXQoZ2FtZTogUGhhc2VyLkdhbWUpOiB2b2lkIHtcbiAgY29uc3Qgbm9kZXMgPSAoZ2FtZS5yZW5kZXJlciBhcyB1bmtub3duIGFzIHsgcmVuZGVyTm9kZXM/OiB7IGdldE5vZGU/OiAobmFtZTogc3RyaW5nKSA9PiB1bmtub3duIH0gfSk/LnJlbmRlck5vZGVzO1xuICBjb25zdCBzdWJtaXR0ZXIgPSBub2Rlcz8uZ2V0Tm9kZT8uKCdTdWJtaXR0ZXJUaWxlU3ByaXRlJykgYXNcbiAgICB8IHsgX3JlbmRlck9wdGlvbnM6IHsgd3JhcEZyYW1lOiBib29sZWFuIH0gfVxuICAgIHwgdW5kZWZpbmVkO1xuICBjb25zdCB0ZXh0dXJlciA9IG5vZGVzPy5nZXROb2RlPy4oJ1RleHR1cmVyVGlsZVNwcml0ZScpIGFzXG4gICAgfCB7XG4gICAgICAgIF9od1JlcGVhdFBhdGNoZWQ/OiBib29sZWFuO1xuICAgICAgICBydW46IChjdHg6IHVua25vd24sIGdvOiB7IGlzQ3JvcHBlZD86IGJvb2xlYW4gfSwgZWw6IHVua25vd24pID0+IHZvaWQ7XG4gICAgICAgIGZyYW1lPzoge1xuICAgICAgICAgIHUwOiBudW1iZXI7XG4gICAgICAgICAgdjA6IG51bWJlcjtcbiAgICAgICAgICB1MTogbnVtYmVyO1xuICAgICAgICAgIHYxOiBudW1iZXI7XG4gICAgICAgICAgc291cmNlPzogeyBnbFRleHR1cmU/OiB7IHdyYXBTOiBudW1iZXI7IHdyYXBUOiBudW1iZXIgfSB9O1xuICAgICAgICB9O1xuICAgICAgICB1dk1hdHJpeDogeyBxdWFkOiBudW1iZXJbXSB9O1xuICAgICAgfVxuICAgIHwgdW5kZWZpbmVkO1xuXG4gIGlmICghc3VibWl0dGVyIHx8ICF0ZXh0dXJlciB8fCB0ZXh0dXJlci5faHdSZXBlYXRQYXRjaGVkKSByZXR1cm47XG4gIHRleHR1cmVyLl9od1JlcGVhdFBhdGNoZWQgPSB0cnVlO1xuICBjb25zdCBvcmlnUnVuID0gdGV4dHVyZXIucnVuO1xuICB0ZXh0dXJlci5ydW4gPSBmdW5jdGlvbiAoY3R4LCBnbywgZWwpIHtcbiAgICBvcmlnUnVuLmNhbGwodGhpcywgY3R4LCBnbywgZWwpO1xuICAgIGNvbnN0IGYgPSB0aGlzLmZyYW1lO1xuICAgIGNvbnN0IGdsVGV4ID0gZj8uc291cmNlPy5nbFRleHR1cmU7XG4gICAgY29uc3QgaHdSZXBlYXQgPVxuICAgICAgIWdvLmlzQ3JvcHBlZCAmJlxuICAgICAgZ2xUZXg/LndyYXBTID09PSBQaGFzZXIuVGV4dHVyZXMuV3JhcE1vZGUuUkVQRUFUICYmXG4gICAgICBnbFRleD8ud3JhcFQgPT09IFBoYXNlci5UZXh0dXJlcy5XcmFwTW9kZS5SRVBFQVQgJiZcbiAgICAgIGYudTAgPT09IDAgJiZcbiAgICAgIGYudjAgPT09IDEgJiZcbiAgICAgIGYudTEgPT09IDEgJiZcbiAgICAgIGYudjEgPT09IDA7XG4gICAgc3VibWl0dGVyLl9yZW5kZXJPcHRpb25zLndyYXBGcmFtZSA9ICFod1JlcGVhdDtcbiAgICBpZiAoaHdSZXBlYXQpIHtcbiAgICAgIGNvbnN0IHEgPSB0aGlzLnV2TWF0cml4LnF1YWQ7XG4gICAgICBxWzFdID0gMSAtIHFbMV07XG4gICAgICBxWzNdID0gMSAtIHFbM107XG4gICAgICBxWzVdID0gMSAtIHFbNV07XG4gICAgICBxWzddID0gMSAtIHFbN107XG4gICAgfVxuICB9O1xufVxuXG5hc3luYyBmdW5jdGlvbiBib290KCk6IFByb21pc2U8dm9pZD4ge1xuICB0cnkge1xuICAgIGlmIChkb2N1bWVudC5mb250cz8ucmVhZHkpIHtcbiAgICAgIGF3YWl0IGRvY3VtZW50LmZvbnRzLnJlYWR5O1xuICAgIH1cbiAgfSBjYXRjaCB7XG4gICAgLy8gQ29udGludWUgaWYgRm9udEZhY2VTZXQgaXMgdW5hdmFpbGFibGVcbiAgfVxuXG4gIGNvbnN0IGF1ZGlvID0gbmV3IExhYkF1ZGlvKCk7XG4gIHZvaWQgYXVkaW8ucHJlbG9hZCgpO1xuXG4gIGNvbnN0IHNjZW5lID0gbmV3IExhYlNjZW5lKCk7XG4gIGNvbnN0IGh1ZCA9IG5ldyBIdWRDb250cm9sbGVyKHtcbiAgICBvblN0YXJ0OiAoKSA9PiBzY2VuZS5zdGFydEdhbWUoKSxcbiAgICBvblJlc3RhcnQ6ICgpID0+IHNjZW5lLnJlc3RhcnRHYW1lKCksXG4gICAgb25Ub2dnbGVNdXRlOiAoKSA9PiBhdWRpby50b2dnbGVNdXRlKCksXG4gIH0pO1xuICBodWQuc2V0TXV0ZUxhYmVsKGF1ZGlvLmlzTXV0ZWQoKSk7XG4gIHNjZW5lLmluaXRTZXJ2aWNlcyhhdWRpbywgaHVkKTtcblxuICBjb25zdCBnYW1lID0gbmV3IFBoYXNlci5HYW1lKHtcbiAgICB0eXBlOiBQaGFzZXIuQ0FOVkFTLFxuICAgIHBhcmVudDogJ2dhbWUtcm9vdCcsXG4gICAgYmFja2dyb3VuZENvbG9yOiBgIyR7UEFMRVRURS5uYXZ5RGVlcC50b1N0cmluZygxNikucGFkU3RhcnQoNiwgJzAnKX1gLFxuICAgIHNjYWxlOiB7XG4gICAgICBtb2RlOiBQaGFzZXIuU2NhbGUuUkVTSVpFLFxuICAgICAgd2lkdGg6IHdpbmRvdy5pbm5lcldpZHRoIHx8IDEyODAsXG4gICAgICBoZWlnaHQ6IHdpbmRvdy5pbm5lckhlaWdodCB8fCA3MjAsXG4gICAgfSxcbiAgICByZW5kZXI6IHtcbiAgICAgIGFudGlhbGlhczogdHJ1ZSxcbiAgICAgIG1pcG1hcEZpbHRlcjogJ0xJTkVBUl9NSVBNQVBfTElORUFSJyxcbiAgICB9LFxuICAgIGNhbGxiYWNrczoge1xuICAgICAgcG9zdEJvb3Q6IGVuYWJsZVRpbGVTcHJpdGVIYXJkd2FyZVJlcGVhdCxcbiAgICB9LFxuICAgIHNjZW5lOiBbc2NlbmVdLFxuICB9KTtcblxuICAvLyBIYW5kbGUgV2ViR0wgY29udGV4dCBsb3NzIGdyYWNlZnVsbHlcbiAgZ2FtZS5jYW52YXM/LmFkZEV2ZW50TGlzdGVuZXIoJ3dlYmdsY29udGV4dGxvc3QnLCAoZSkgPT4ge1xuICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgfSk7XG5cbiAgLy8gRGV0ZXJtaW5pc3RpYyB3aW5kb3cuZ2FtZSBoYW5kbGUgZm9yIHBsYXl0ZXN0aW5nICYgc3RhdGUgaW5zcGVjdGlvblxuICB3aW5kb3cuZ2FtZSA9IHtcbiAgICBnZXQgc3RhdGUoKSB7XG4gICAgICByZXR1cm4gc2NlbmUuZ2V0U25hcHNob3QoKTtcbiAgICB9LFxuICAgIHNpbShzZWNvbmRzOiBudW1iZXIpIHtcbiAgICAgIGNvbnN0IHN0ZXAgPSAxIC8gNjA7XG4gICAgICBjb25zdCBzdGVwcyA9IE1hdGgubWF4KDEsIE1hdGgucm91bmQoc2Vjb25kcyAvIHN0ZXApKTtcbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgc3RlcHM7IGkrKykge1xuICAgICAgICBzY2VuZS5zdGVwU2ltdWxhdGlvbihzdGVwKTtcbiAgICAgIH1cbiAgICB9LFxuICAgIHBhdXNlKCkge1xuICAgICAgc2NlbmUuc2V0UGF1c2VkKHRydWUpO1xuICAgIH0sXG4gICAgcmVzdW1lKCkge1xuICAgICAgc2NlbmUuc2V0UGF1c2VkKGZhbHNlKTtcbiAgICB9LFxuICAgIHN0YXJ0KCkge1xuICAgICAgc2NlbmUuc3RhcnRHYW1lKCk7XG4gICAgfSxcbiAgICByZXN0YXJ0KCkge1xuICAgICAgc2NlbmUucmVzdGFydEdhbWUoKTtcbiAgICB9LFxuICB9O1xufVxuXG52b2lkIGJvb3QoKTtcbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgUGxhdGZvcm0gc3RvcmFnZSwgYXV0by1zYXZlLCBhbmQgdG91Y2gtZ2FtZXBhZCBoZWxwZXJzIGZvclxuICogUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogV3JhcHMgYHdpbmRvdy5waWxsb3dmb3J0Py5zdG9yYWdlYCAod2l0aCBhIHNhZmUgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2sgZm9yXG4gKiBsb2NhbCBwbGF5dGVzdHMgYW5kIHN0YW5kYWxvbmUgcHJldmlld3MpIGFuZCBgd2luZG93LnBpbGxvd2ZvcnQ/LmdhbWVwYWRgXG4gKiBzbyBnYW1lcyBkbyBub3QgbmVlZCB0byByZS1pbXBsZW1lbnQgcGVyc2lzdGVuY2UgcGx1bWJpbmcgb3IgcmVhZCBTREsgYC5kLnRzYFxuICogZmlsZXMgb24gZXZlcnkgYnVpbGQuXG4gKi9cblxuLyoqIEEgdG91Y2gtZ2FtZXBhZCBidXR0b24gc3BlYyBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IHR5cGUgR2FtZXBhZEJ1dHRvbiA9IHRydWUgfCBzdHJpbmcgfCB7bGFiZWw6IHN0cmluZzsga2V5OiBzdHJpbmd9O1xuXG4vKiogVG91Y2gtZ2FtZXBhZCBjb250cm9sIGxheW91dCBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBHYW1lcGFkQ29udHJvbHMge1xuICBkcGFkPzogdHJ1ZSB8ICdhcnJvd3MnIHwgJ3dhc2QnO1xuICBhPzogR2FtZXBhZEJ1dHRvbjtcbiAgYj86IEdhbWVwYWRCdXR0b247XG4gIHg/OiBHYW1lcGFkQnV0dG9uO1xuICB5PzogR2FtZXBhZEJ1dHRvbjtcbiAgbG9vaz86IChkeDogbnVtYmVyLCBkeTogbnVtYmVyKSA9PiB2b2lkO1xuICB6b29tPzogdHJ1ZTtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHJlZ2lzdGVyQXV0b1NhdmUoKSwgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvc3RvcmFnZS5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXV0b1NhdmVPcHRpb25zIHtcbiAgLyoqIFBlcmlvZGljIHNhdmUgaW50ZXJ2YWwgaW4gbXMgKGRlZmF1bHQgMTAwMDAsIG1pbiAxMDAwOyAwIGRpc2FibGVzKS4gKi9cbiAgaW50ZXJ2YWxNcz86IG51bWJlcjtcbiAgLyoqIFdoZW4gc2V0LCBwZXJzaXN0cyB0aGUgY2FsbGJhY2sncyByZXR1cm4gdmFsdWUgdW5kZXIgdGhpcyBzaW5nbGUga2V5LiAqL1xuICBrZXk/OiBzdHJpbmc7XG59XG5cbi8qKiBDYWxsYmFjayBwYXNzZWQgdG8gcmVnaXN0ZXJBdXRvU2F2ZSgpLiAqL1xuZXhwb3J0IHR5cGUgQXV0b1NhdmVDYWxsYmFjayA9IChcbiAgcmVhc29uOiBzdHJpbmcsXG4pID0+XG4gIHwgUmVjb3JkPHN0cmluZywgdW5rbm93bj5cbiAgfCB1bmtub3duXG4gIHwgdm9pZFxuICB8IFByb21pc2U8UmVjb3JkPHN0cmluZywgdW5rbm93bj4gfCB1bmtub3duIHwgdm9pZD47XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0U3RvcmFnZSB7XG4gIGdldDxUID0gdW5rbm93bj4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZT86IFQpOiBQcm9taXNlPFQgfCBudWxsPjtcbiAgc2V0PFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD47XG4gIGRlbGV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD47XG4gIG9uQXV0b1NhdmUoY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssIG9wdGlvbnM/OiBBdXRvU2F2ZU9wdGlvbnMpOiAoKSA9PiB2b2lkO1xufVxuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydEdsb2JhbCB7XG4gIHN0b3JhZ2U/OiBQaWxsb3dmb3J0U3RvcmFnZTtcbiAgZ2FtZXBhZD86IHtcbiAgICBzZXRDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQ7XG4gIH07XG59XG5cbi8qKlxuICogTWF4IHRpbWUgKG1zKSB0byB3YWl0IGZvciB0aGUgcGFyZW50LWZyYW1lIHN0b3JhZ2UgYnJpZGdlIGJlZm9yZSBmYWxsaW5nIGJhY2tcbiAqIHRvIGBsb2NhbFN0b3JhZ2VgLiBQcmV2ZW50cyAxNXMgZnJlZXplcyB3aGVuIGEgZ2FtZSBpcyBlbWJlZGRlZCBpbiBhbiBpZnJhbWVcbiAqIHdpdGhvdXQgUGlsbG93Zm9ydCdzIHN0b3JhZ2UgaG9zdCAoZS5nLiBaaXBsaW5lIFN4UyBvciBDcm93ZFBpeCkuXG4gKi9cbmNvbnN0IEhPU1RfU1RPUkFHRV9USU1FT1VUX01TID0gMjAwMDtcblxuLyoqIFN0b3JhZ2UgaW5zdGFuY2VzIHRoYXQgdGltZWQgb3V0IHdpdGggbm8gaG9zdCByZXNwb25kZXIgKGNpcmN1aXQgYnJlYWtlcikuICovXG5jb25zdCB0aW1lZE91dFN0b3JhZ2VzID0gbmV3IFdlYWtTZXQ8UGlsbG93Zm9ydFN0b3JhZ2U+KCk7XG5cbmZ1bmN0aW9uIGdldFBpbGxvd2ZvcnQoKTogUGlsbG93Zm9ydEdsb2JhbCB8IHVuZGVmaW5lZCB7XG4gIHJldHVybiAoZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9KS5waWxsb3dmb3J0O1xufVxuXG5mdW5jdGlvbiBjYWxsSG9zdFN0b3JhZ2U8VD4oXG4gIHN0b3JhZ2U6IFBpbGxvd2ZvcnRTdG9yYWdlLFxuICBmbjogKCkgPT4gUHJvbWlzZTxUPixcbik6IFByb21pc2U8VD4ge1xuICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gUHJvbWlzZS5yZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICB9XG4gIHJldHVybiBuZXcgUHJvbWlzZTxUPigocmVzb2x2ZSwgcmVqZWN0KSA9PiB7XG4gICAgbGV0IHNldHRsZWQgPSBmYWxzZTtcbiAgICBjb25zdCB0aW1lciA9IHNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgaWYgKHNldHRsZWQpIHJldHVybjtcbiAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgdGltZWRPdXRTdG9yYWdlcy5hZGQoc3RvcmFnZSk7XG4gICAgICBjb25zb2xlLndhcm4oXG4gICAgICAgICdbd2ViLWtpdF0gaG9zdCBzdG9yYWdlIHRpbWVkIG91dDsgZmFsbGluZyBiYWNrIHRvIGxvY2FsU3RvcmFnZSBmb3IgdGhpcyBzZXNzaW9uLicsXG4gICAgICApO1xuICAgICAgcmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgICB9LCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyk7XG5cbiAgICBQcm9taXNlLnJlc29sdmUoKVxuICAgICAgLnRoZW4oZm4pXG4gICAgICAudGhlbihcbiAgICAgICAgKHZhbHVlKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVzb2x2ZSh2YWx1ZSk7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgICAoZXJyKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVqZWN0KGVycik7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgKTtcbiAgfSk7XG59XG5cbmZ1bmN0aW9uIHJlYWRMb2NhbFN0b3JhZ2U8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFQge1xuICB0cnkge1xuICAgIGNvbnN0IHJhdyA9IGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5nZXRJdGVtKGtleSk7XG4gICAgaWYgKHJhdyA9PT0gbnVsbCB8fCByYXcgPT09IHVuZGVmaW5lZCkgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgICByZXR1cm4gSlNPTi5wYXJzZShyYXcpIGFzIFQ7XG4gIH0gY2F0Y2gge1xuICAgIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gIH1cbn1cblxuZnVuY3Rpb24gd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5OiBzdHJpbmcsIHZhbHVlOiB1bmtub3duKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgaWYgKHZhbHVlID09PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGNvbnN0IHNlcmlhbGl6ZWQgPSBKU09OLnN0cmluZ2lmeSh2YWx1ZSk7XG4gICAgaWYgKHNlcmlhbGl6ZWQgIT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnNldEl0ZW0oa2V5LCBzZXJpYWxpemVkKTtcbiAgICB9XG4gIH0gY2F0Y2gge1xuICAgIC8vIE9wYXF1ZSBibG9iOiBpZnJhbWVzIGFuZCBxdW90YSBlcnJvcnMgdGhyb3c7IGlnbm9yZSBzYWZlbHkuXG4gIH1cbn1cblxuLyoqXG4gKiBSZWFkcyBwZXJzaXN0ZWQgSlNPTiBmb3IgYGtleWAsIGZhbGxpbmcgYmFjayB0byBgbG9jYWxTdG9yYWdlYCBhbmQgdGhlblxuICogYGRlZmF1bHRWYWx1ZWAgd2hlbiBtaXNzaW5nIG9yIHVucmVhZGFibGUuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBsb2FkU3RhdGU8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZ2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IHZhbHVlID0gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+XG4gICAgICAgIHN0b3JhZ2UuZ2V0PFQ+KGtleSwgZGVmYXVsdFZhbHVlKSxcbiAgICAgICk7XG4gICAgICByZXR1cm4gdmFsdWUgPT09IG51bGwgfHwgdmFsdWUgPT09IHVuZGVmaW5lZCA/IGRlZmF1bHRWYWx1ZSA6IHZhbHVlO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgcmV0dXJuIHJlYWRMb2NhbFN0b3JhZ2Uoa2V5LCBkZWZhdWx0VmFsdWUpO1xufVxuXG4vKipcbiAqIFBlcnNpc3RzIEpTT04tc2VyaWFsaXphYmxlIGB2YWx1ZWAgdW5kZXIgYGtleWAgdmlhIHBsYXRmb3JtIHN0b3JhZ2UsIGZhbGxpbmdcbiAqIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAuIE5ldmVyIHRocm93cyBvbiBzdG9yYWdlIHVuYXZhaWxhYmlsaXR5LlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gc2F2ZVN0YXRlPFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uc2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIHJldHVybiBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5zZXQoa2V5LCB2YWx1ZSkpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5LCB2YWx1ZSk7XG4gIHJldHVybiB2YWx1ZTtcbn1cblxuLyoqIERlbGV0ZXMgYGtleWAgZnJvbSBwbGF0Zm9ybSBzdG9yYWdlIChvciBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjaykuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gZGVsZXRlU3RhdGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmRlbGV0ZSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5kZWxldGUoa2V5KSk7XG4gICAgICByZXR1cm47XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB0cnkge1xuICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpbiBvcGFxdWUgaWZyYW1lcy5cbiAgfVxufVxuXG5mdW5jdGlvbiBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiB2b2lkIHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIHdyaXRlTG9jYWxTdG9yYWdlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBmb3IgKGNvbnN0IFtrLCB2XSBvZiBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KSkge1xuICAgICAgaWYgKHYgIT09IHVuZGVmaW5lZCkgd3JpdGVMb2NhbFN0b3JhZ2Uoaywgdik7XG4gICAgfVxuICB9XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogUHJvbWlzZTx2b2lkPiB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICBhd2FpdCBzYXZlU3RhdGUob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPilcbiAgICAgICAgLmZpbHRlcigoWywgdl0pID0+IHYgIT09IHVuZGVmaW5lZClcbiAgICAgICAgLm1hcCgoW2ssIHZdKSA9PiBzYXZlU3RhdGUoaywgdikpLFxuICAgICk7XG4gIH1cbn1cblxuLyoqXG4gKiBSZWdpc3RlcnMgYW4gYXV0by1zYXZlIGNhbGxiYWNrIHVzaW5nIGBwaWxsb3dmb3J0LnN0b3JhZ2Uub25BdXRvU2F2ZWAgd2hlblxuICogYXZhaWxhYmxlLCBvciBmYWxscyBiYWNrIHRvIGB2aXNpYmlsaXR5Y2hhbmdlYCwgYHBhZ2VoaWRlYCwgYW5kIGEgcGVyaW9kaWNcbiAqIHRpbWVyIHdyaXRpbmcgdGhyb3VnaCBgc2F2ZVN0YXRlYC4gUmV0dXJucyBgdW5zdWJzY3JpYmUoKWAuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiByZWdpc3RlckF1dG9TYXZlKFxuICBjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjayxcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zID0ge30sXG4pOiAoKSA9PiB2b2lkIHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/Lm9uQXV0b1NhdmUgJiYgIXRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIHN0b3JhZ2Uub25BdXRvU2F2ZShhc3luYyAocmVhc29uKSA9PiB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgICAgIHJldHVybiB1bmRlZmluZWQ7XG4gICAgICB9XG4gICAgICAvLyBNaXJyb3IgdG8gbG9jYWxTdG9yYWdlIChjYXVnaHQgbm8tb3AgaW4gcmVhbCBQaWxsb3dmb3J0IGdhbWUgaWZyYW1lcylcbiAgICAgIC8vIHNvIGhvc3RsZXNzIGlmcmFtZXMgc3RpbGwgcGVyc2lzdCBpZiBubyBlYXJsaWVyIHJlYWQgdGltZWQgb3V0LCB3aGlsZVxuICAgICAgLy8gcmV0dXJuaW5nIGBkYXRhYCBwcmVzZXJ2ZXMgc3RvcmFnZS5qcydzIHNldEJhdGNoICsgZmx1c2hJbW1lZGlhdGUuXG4gICAgICBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKGRhdGEsIG9wdGlvbnMpO1xuICAgICAgcmV0dXJuIGRhdGE7XG4gICAgfSwgb3B0aW9ucyk7XG4gIH1cblxuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgY29uc3QgcnVuID0gYXN5bmMgKHJlYXNvbjogc3RyaW5nKSA9PiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgIH0gY2F0Y2ggKGVycm9yKSB7XG4gICAgICBjb25zb2xlLmVycm9yKCdbd2ViLWtpdF0gYXV0by1zYXZlOicsIGVycm9yKTtcbiAgICB9XG4gIH07XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IGxpc3RlbmVyT3B0cyA9IHtzaWduYWw6IGFib3J0LnNpZ25hbH07XG4gIGNvbnN0IGRvYyA9IChnbG9iYWxUaGlzIGFzIHtkb2N1bWVudD86IERvY3VtZW50fSkuZG9jdW1lbnQ7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGRvYz8uYWRkRXZlbnRMaXN0ZW5lcihcbiAgICAndmlzaWJpbGl0eWNoYW5nZScsXG4gICAgKCkgPT4ge1xuICAgICAgaWYgKGRvYz8udmlzaWJpbGl0eVN0YXRlID09PSAnaGlkZGVuJykgdm9pZCBydW4oJ3Zpc2liaWxpdHljaGFuZ2UnKTtcbiAgICB9LFxuICAgIGxpc3RlbmVyT3B0cyxcbiAgKTtcbiAgd2luPy5hZGRFdmVudExpc3RlbmVyKCdwYWdlaGlkZScsICgpID0+IHZvaWQgcnVuKCdwYWdlaGlkZScpLCBsaXN0ZW5lck9wdHMpO1xuXG4gIGNvbnN0IHJhd0ludGVydmFsID0gb3B0aW9ucy5pbnRlcnZhbE1zID8/IDEwMDAwO1xuICBsZXQgdGltZXI6IFJldHVyblR5cGU8dHlwZW9mIHNldEludGVydmFsPiB8IG51bGwgPSBudWxsO1xuICBpZiAoTnVtYmVyLmlzRmluaXRlKHJhd0ludGVydmFsKSAmJiByYXdJbnRlcnZhbCA+IDApIHtcbiAgICBjb25zdCBjbGFtcGVkTXMgPSBNYXRoLm1heCgxMDAwLCByYXdJbnRlcnZhbCk7XG4gICAgdGltZXIgPSBzZXRJbnRlcnZhbCgoKSA9PiB2b2lkIHJ1bignaW50ZXJ2YWwnKSwgY2xhbXBlZE1zKTtcbiAgfVxuXG4gIHJldHVybiAoKSA9PiB7XG4gICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgIGFib3J0LmFib3J0KCk7XG4gICAgaWYgKHRpbWVyICE9PSBudWxsKSBjbGVhckludGVydmFsKHRpbWVyKTtcbiAgfTtcbn1cblxuLyoqXG4gKiBTaG93cyBvciB1cGRhdGVzIHRvdWNoIGNvbnRyb2xzIG9uIHBob25lcywgb3IgaGlkZXMgdGhlbSB3aGVuIGBudWxsYC5cbiAqIFNhZmUgbm8tb3Agd2hlbiB0aGUgdG91Y2gtZ2FtZXBhZCBzY3JpcHQgaXMgbm90IGxvYWRlZC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHNldFRvdWNoQ29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICAoXG4gICAgICBnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH1cbiAgICApLnBpbGxvd2ZvcnQ/LmdhbWVwYWQ/LnNldENvbnRyb2xzKGNvbnRyb2xzKTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGlmIHRvdWNoLWdhbWVwYWQgaG9zdCBzY3JpcHQgaXMgdW5hdmFpbGFibGUuXG4gIH1cbn1cbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgRW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBwbHVtYmluZyBmb3IgUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogSGFuZGxlcyBmaXJzdC1nZXN0dXJlIEF1ZGlvQ29udGV4dCB1bmxvY2ssIGlmcmFtZS1zYWZlIGBmZXRjaChzdHJpbmcpYCBhdWRpb1xuICogbG9hZGluZywgbG9vcGluZyBCR00gd2l0aCBjcm9zc2ZhZGUvc3RvcCwgcmF0ZS1saW1pdGVkIG9uZS1zaG90IFNGWCwgdm9sdW1lXG4gKiBidXNlcywgYW5kIG9wdGlvbmFsIG11dGUgcGVyc2lzdGVuY2UuIENvbnRhaW5zIG5vIHByZXNldCBzb3VuZHM7IGV4cG9zZXNcbiAqIGBjb250ZXh0YCBhbmQgYHNmeEdhaW5gL2BiZ21HYWluYCBzbyBnYW1lcyB3aXRoIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzIGNhblxuICogY29ubmVjdCBpbnRvIHRoZSBzYW1lIHVubG9ja2VkLCBtdXRlLWF3YXJlIGJ1cy5cbiAqL1xuXG5pbXBvcnQge2xvYWRTdGF0ZSwgc2F2ZVN0YXRlfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcblxuLyoqIE9wdGlvbnMgZm9yIGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvT3B0aW9ucyB7XG4gIC8qKiBJbml0aWFsIEJHTSBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC41LiAqL1xuICBiZ21Wb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIFNGWCBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC44LiAqL1xuICBzZnhWb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIG11dGUgc3RhdGUgKG92ZXJyaWRkZW4gaWYgYG11dGVTdG9yYWdlS2V5YCBoYXMgYSBzYXZlZCB2YWx1ZSkuICovXG4gIG11dGVkPzogYm9vbGVhbjtcbiAgLyoqIFdoZW4gc2V0LCBsb2FkcyBhbmQgcGVyc2lzdHMgdGhlIG11dGUgYm9vbGVhbiB1bmRlciB0aGlzIHN0b3JhZ2Uga2V5LiAqL1xuICBtdXRlU3RvcmFnZUtleT86IHN0cmluZztcbiAgLyoqIERlZmF1bHQgbWluaW11bSBtcyBiZXR3ZWVuIGlkZW50aWNhbCBTRlggcGxheXMuIERlZmF1bHQgNDAuICovXG4gIGRlZmF1bHRTZnhNaW5HYXBNcz86IG51bWJlcjtcbiAgLyoqIFRlc3QgaG9vayBmb3Igc3VwcGx5aW5nIGEgZmFrZSBBdWRpb0NvbnRleHQuICovXG4gIGNyZWF0ZUNvbnRleHQ/OiAoKSA9PiBBdWRpb0NvbnRleHQ7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHRoZSBtb25vdG9uaWMgY2xvY2sgKG1zKS4gRGVmYXVsdHMgdG8gYHBlcmZvcm1hbmNlLm5vd2AuICovXG4gIG5vdz86ICgpID0+IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlCZ20oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQmdtUGxheU9wdGlvbnMge1xuICBsb29wPzogYm9vbGVhbjtcbiAgLyoqIFBlci10cmFjayBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIE9wdGlvbmFsIGZhZGUtaW4vb3V0IGR1cmF0aW9uIGluIG1zLiBEZWZhdWx0IDAuICovXG4gIGZhZGVNcz86IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlTZngoKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgU2Z4UGxheU9wdGlvbnMge1xuICAvKiogUGVyLXBsYXkgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBCYXNlIHBsYXliYWNrIHJhdGUuIERlZmF1bHQgMS4gKi9cbiAgcmF0ZT86IG51bWJlcjtcbiAgLyoqIFJhbmRvbSBcdTAwQjEgcGxheWJhY2sgcmF0ZSBzcHJlYWQgKGUuZy4gMC4wOCBcdTIxOTIgW3JhdGUtMC4wOCwgcmF0ZSswLjA4XSkuICovXG4gIGppdHRlcj86IG51bWJlcjtcbiAgLyoqIE1pbmltdW0gbXMgYmV0d2VlbiBwbGF5cyBvZiB0aGUgc2FtZSBrZXkuIERlZmF1bHRzIHRvIGBkZWZhdWx0U2Z4TWluR2FwTXNgLiAqL1xuICBtaW5HYXBNcz86IG51bWJlcjtcbn1cblxuLyoqIEhhbmRsZSByZXR1cm5lZCBieSBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb01hbmFnZXIge1xuICAvKiogVW5sb2NrZWQgQXVkaW9Db250ZXh0IChudWxsIGJlZm9yZSBmaXJzdCB1bmxvY2sgb3Igd2hlbiB1bnN1cHBvcnRlZCkuICovXG4gIHJlYWRvbmx5IGNvbnRleHQ6IEF1ZGlvQ29udGV4dCB8IG51bGw7XG4gIC8qKiBCR00gZ2FpbiBidXMgZm9yIGN1c3RvbSByb3V0aW5nLiAqL1xuICByZWFkb25seSBiZ21HYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBTRlggZ2FpbiBidXMgZm9yIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzLiAqL1xuICByZWFkb25seSBzZnhHYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBMYXppbHkgY3JlYXRlcyBhbmQgcmVzdW1lcyB0aGUgQXVkaW9Db250ZXh0OyBzYWZlIHRvIGNhbGwgcmVwZWF0ZWRseS4gKi9cbiAgdW5sb2NrKCk6IFByb21pc2U8dm9pZD47XG4gIC8qKiBQcmVsb2FkcyBuYW1lZCBhdWRpbyBVUkxzIGluIHBhcmFsbGVsOyBuZXZlciByZWplY3RzIG9uIG1pc3NpbmcgZmlsZXMuICovXG4gIGxvYWQoXG4gICAgdHJhY2tzOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmcgfCBVUkw+LFxuICApOiBQcm9taXNlPHtsb2FkZWQ6IHN0cmluZ1tdOyBmYWlsZWQ6IHN0cmluZ1tdfT47XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGxvb3BpbmcgQkdNLiAqL1xuICBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBCZ21QbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhY3RpdmUgQkdNICh3aXRoIG9wdGlvbmFsIGZhZGUtb3V0IGluIG1zKS4gKi9cbiAgc3RvcEJnbShmYWRlTXM/OiBudW1iZXIpOiB2b2lkO1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBhIG9uZS1zaG90IFNGWC4gKi9cbiAgcGxheVNmeChrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogU2Z4UGxheU9wdGlvbnMpOiB2b2lkO1xuICBzZXRNdXRlZChtdXRlZDogYm9vbGVhbik6IHZvaWQ7XG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbjtcbiAgaXNNdXRlZCgpOiBib29sZWFuO1xuICBzZXRCZ21Wb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICBzZXRTZnhWb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICAvKiogU3RvcHMgYXVkaW8sIHJlbW92ZXMgZ2VzdHVyZSBsaXN0ZW5lcnMsIGFuZCBjbG9zZXMgdGhlIEF1ZGlvQ29udGV4dC4gKi9cbiAgZGlzcG9zZSgpOiB2b2lkO1xufVxuXG5mdW5jdGlvbiBjbGFtcDAxKHY6IG51bWJlcik6IG51bWJlciB7XG4gIHJldHVybiBOdW1iZXIuaXNGaW5pdGUodikgPyBNYXRoLm1pbigxLCBNYXRoLm1heCgwLCB2KSkgOiAwO1xufVxuXG5hc3luYyBmdW5jdGlvbiByZWFkU2F2ZWRNdXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTxib29sZWFuIHwgbnVsbD4ge1xuICBjb25zdCB2YWwgPSBhd2FpdCBsb2FkU3RhdGU8Ym9vbGVhbiB8IG51bGw+KGtleSwgbnVsbCk7XG4gIHJldHVybiB0eXBlb2YgdmFsID09PSAnYm9vbGVhbicgPyB2YWwgOiBudWxsO1xufVxuXG5mdW5jdGlvbiB3cml0ZVNhdmVkTXV0ZShrZXk6IHN0cmluZywgbXV0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgdm9pZCBzYXZlU3RhdGUoa2V5LCBtdXRlZCk7XG59XG5cbi8qKiBDcmVhdGVzIGFuIGVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gbWFuYWdlciB3aXRoIGF1dG9tYXRpYyBnZXN0dXJlIHVubG9jay4gKi9cbmV4cG9ydCBmdW5jdGlvbiBjcmVhdGVBdWRpbyhvcHRpb25zOiBBdWRpb09wdGlvbnMgPSB7fSk6IEF1ZGlvTWFuYWdlciB7XG4gIGxldCBiZ21Wb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuYmdtVm9sdW1lID8/IDAuNSk7XG4gIGxldCBzZnhWb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuc2Z4Vm9sdW1lID8/IDAuOCk7XG4gIGxldCBtdXRlZCA9IEJvb2xlYW4ob3B0aW9ucy5tdXRlZCA/PyBmYWxzZSk7XG4gIGNvbnN0IG11dGVTdG9yYWdlS2V5ID0gb3B0aW9ucy5tdXRlU3RvcmFnZUtleTtcbiAgY29uc3QgZGVmYXVsdFNmeE1pbkdhcE1zID0gTWF0aC5tYXgoMCwgb3B0aW9ucy5kZWZhdWx0U2Z4TWluR2FwTXMgPz8gNDApO1xuICBjb25zdCBub3cgPSBvcHRpb25zLm5vdyA/PyAoKCkgPT4gcGVyZm9ybWFuY2Uubm93KCkpO1xuXG4gIGxldCBjdHg6IEF1ZGlvQ29udGV4dCB8IG51bGwgPSBudWxsO1xuICBsZXQgbWFzdGVyR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBzZnhHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgbGV0IG11dGVFeHBsaWNpdGx5U2V0ID0gZmFsc2U7XG5cbiAgY29uc3QgcmF3Qnl0ZXMgPSBuZXcgTWFwPHN0cmluZywgQXJyYXlCdWZmZXI+KCk7XG4gIGNvbnN0IGRlY29kZWQgPSBuZXcgTWFwPHN0cmluZywgQXVkaW9CdWZmZXI+KCk7XG4gIGNvbnN0IHBlbmRpbmdMb2FkcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPHZvaWQ+PigpO1xuICBjb25zdCByZWdpc3RlcmVkS2V5cyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICBjb25zdCBwZW5kaW5nRGVjb2RlcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4+KCk7XG4gIGNvbnN0IGxhc3RTZnhBdCA9IG5ldyBNYXA8c3RyaW5nLCBudW1iZXI+KCk7XG5cbiAgbGV0IGN1cnJlbnRCZ206IHtcbiAgICBrZXk6IHN0cmluZztcbiAgICBzb3VyY2U6IEF1ZGlvQnVmZmVyU291cmNlTm9kZTtcbiAgICBnYWluOiBHYWluTm9kZTtcbiAgfSB8IG51bGwgPSBudWxsO1xuICBsZXQgcGVuZGluZ0JnbToge2tleTogc3RyaW5nOyBvcHRzOiBCZ21QbGF5T3B0aW9uc30gfCBudWxsID0gbnVsbDtcbiAgbGV0IGxvYWRpbmdCZ21LZXk6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2VuZXJhdGlvbiA9IDA7XG5cbiAgaWYgKG11dGVTdG9yYWdlS2V5KSB7XG4gICAgdm9pZCByZWFkU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5KS50aGVuKChzYXZlZCkgPT4ge1xuICAgICAgaWYgKCFkaXNwb3NlZCAmJiAhbXV0ZUV4cGxpY2l0bHlTZXQgJiYgc2F2ZWQgIT09IG51bGwpIHtcbiAgICAgICAgbXV0ZWQgPSBzYXZlZDtcbiAgICAgICAgc3luY0dhaW5zKCk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBzeW5jR2FpbnMoKTogdm9pZCB7XG4gICAgaWYgKG1hc3RlckdhaW4pIG1hc3RlckdhaW4uZ2Fpbi52YWx1ZSA9IG11dGVkID8gMCA6IDE7XG4gICAgaWYgKGJnbUdhaW4pIGJnbUdhaW4uZ2Fpbi52YWx1ZSA9IGJnbVZvbHVtZTtcbiAgICBpZiAoc2Z4R2Fpbikgc2Z4R2Fpbi5nYWluLnZhbHVlID0gc2Z4Vm9sdW1lO1xuICB9XG5cbiAgZnVuY3Rpb24gZW5zdXJlQ29udGV4dCgpOiBBdWRpb0NvbnRleHQgfCBudWxsIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGlmIChjdHgpIHJldHVybiBjdHg7XG4gICAgY29uc3QgY3RvciA9XG4gICAgICBvcHRpb25zLmNyZWF0ZUNvbnRleHQgPz9cbiAgICAgICgoKSA9PiB7XG4gICAgICAgIGNvbnN0IEF1ZGlvQ3R4ID1cbiAgICAgICAgICBnbG9iYWxUaGlzLkF1ZGlvQ29udGV4dCA/P1xuICAgICAgICAgIChnbG9iYWxUaGlzIGFzIHt3ZWJraXRBdWRpb0NvbnRleHQ/OiB0eXBlb2YgQXVkaW9Db250ZXh0fSlcbiAgICAgICAgICAgIC53ZWJraXRBdWRpb0NvbnRleHQ7XG4gICAgICAgIGlmICghQXVkaW9DdHgpIHRocm93IG5ldyBFcnJvcignQXVkaW9Db250ZXh0IHVuYXZhaWxhYmxlJyk7XG4gICAgICAgIHJldHVybiBuZXcgQXVkaW9DdHgoKTtcbiAgICAgIH0pO1xuICAgIHRyeSB7XG4gICAgICBjdHggPSBjdG9yKCk7XG4gICAgICBtYXN0ZXJHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgc2Z4R2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBzZnhHYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBtYXN0ZXJHYWluLmNvbm5lY3QoY3R4LmRlc3RpbmF0aW9uKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9IGNhdGNoIHtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiBmZXRjaEJ5dGVzKHVybDogc3RyaW5nIHwgVVJMKTogUHJvbWlzZTxBcnJheUJ1ZmZlciB8IG51bGw+IHtcbiAgICB0cnkge1xuICAgICAgLy8gUGxhaW4gc3RyaW5nIGZldGNoKCkgd29ya3MgaW5zaWRlIHRoZSBibG9iOiBwcmV2aWV3IGlmcmFtZSBicmlkZ2UuXG4gICAgICBjb25zdCByZXMgPSBhd2FpdCBmZXRjaChTdHJpbmcodXJsKSk7XG4gICAgICBpZiAoIXJlcy5vaykgcmV0dXJuIG51bGw7XG4gICAgICByZXR1cm4gYXdhaXQgcmVzLmFycmF5QnVmZmVyKCk7XG4gICAgfSBjYXRjaCB7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiByZXNvbHZlQnVmZmVyKGtleU9yVXJsOiBzdHJpbmcpOiBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgY29uc3QgY2FjaGVkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChjYWNoZWQpIHJldHVybiBjYWNoZWQ7XG4gICAgY29uc3QgaW5mbGlnaHQgPSBwZW5kaW5nRGVjb2Rlcy5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChpbmZsaWdodCkgcmV0dXJuIGluZmxpZ2h0O1xuXG4gICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICB0cnkge1xuICAgICAgICBjb25zdCBwZW5kaW5nTG9hZCA9IHBlbmRpbmdMb2Fkcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAocGVuZGluZ0xvYWQpIHtcbiAgICAgICAgICBhd2FpdCBwZW5kaW5nTG9hZDtcbiAgICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGFmdGVyTG9hZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoYWZ0ZXJMb2FkKSByZXR1cm4gYWZ0ZXJMb2FkO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm4gbnVsbDtcbiAgICAgICAgbGV0IGJ5dGVzID0gcmF3Qnl0ZXMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKCFieXRlcykge1xuICAgICAgICAgIGlmIChyZWdpc3RlcmVkS2V5cy5oYXMoa2V5T3JVcmwpKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBmZXRjaGVkID0gYXdhaXQgZmV0Y2hCeXRlcyhrZXlPclVybCk7XG4gICAgICAgICAgaWYgKCFmZXRjaGVkIHx8IGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBieXRlcyA9IGZldGNoZWQ7XG4gICAgICAgIH1cbiAgICAgICAgLy8gU2xpY2Ugc28gZGVjb2RlQXVkaW9EYXRhIGRldGFjaGluZyB0aGUgYnVmZmVyIGRvZXMgbm90IGNvcnJ1cHQgY2FjaGUuXG4gICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGF1ZGlvQ3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIGRlY29kZWQuc2V0KGtleU9yVXJsLCBidWYpO1xuICAgICAgICByZXR1cm4gYnVmO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIHJldHVybiBudWxsO1xuICAgICAgfSBmaW5hbGx5IHtcbiAgICAgICAgcGVuZGluZ0RlY29kZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgIH1cbiAgICB9KSgpO1xuICAgIHBlbmRpbmdEZWNvZGVzLnNldChrZXlPclVybCwgdGFzayk7XG4gICAgcmV0dXJuIHRhc2s7XG4gIH1cblxuICBmdW5jdGlvbiBzdG9wQmdtKGZhZGVNcyA9IDApOiB2b2lkIHtcbiAgICBiZ21HZW5lcmF0aW9uKys7XG4gICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgaWYgKCFjdXJyZW50QmdtKSByZXR1cm47XG4gICAgY29uc3QgYWN0aXZlID0gY3VycmVudEJnbTtcbiAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICB0cnkge1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgY3R4ICYmIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5jYW5jZWxTY2hlZHVsZWRWYWx1ZXM/Lih0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKGFjdGl2ZS5nYWluLmdhaW4udmFsdWUsIHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCgpO1xuICAgICAgfVxuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gU291cmNlIG1heSBhbHJlYWR5IGhhdmUgZW5kZWQuXG4gICAgfVxuICB9XG5cbiAgZnVuY3Rpb24gc3RhcnRCZ21Ob3coa2V5OiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zLCBnZW46IG51bWJlcik6IHZvaWQge1xuICAgIGxvYWRpbmdCZ21LZXkgPSBrZXk7XG4gICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleSkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICBpZiAoZ2VuID09PSBiZ21HZW5lcmF0aW9uICYmIGxvYWRpbmdCZ21LZXkgPT09IGtleSkge1xuICAgICAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICAgIH1cbiAgICAgIGlmIChkaXNwb3NlZCB8fCBnZW4gIT09IGJnbUdlbmVyYXRpb24gfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFiZ21HYWluKSB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmIChjdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICAgIHBlbmRpbmdCZ20gPSB7a2V5LCBvcHRzfTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBjb25zdCB0YXJnZXRWb2wgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgIHNvdXJjZS5sb29wID0gb3B0cy5sb29wID8/IHRydWU7XG4gICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChiZ21HYWluKTtcbiAgICAgIGNvbnN0IGZhZGVNcyA9IE1hdGgubWF4KDAsIG9wdHMuZmFkZU1zID8/IDApO1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKDAsIHQpO1xuICAgICAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUodGFyZ2V0Vm9sLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSB0YXJnZXRWb2w7XG4gICAgICB9XG4gICAgICBzb3VyY2Uub25lbmRlZCA9ICgpID0+IHtcbiAgICAgICAgaWYgKGN1cnJlbnRCZ20/LnNvdXJjZSA9PT0gc291cmNlKSB7XG4gICAgICAgICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgICAgIH1cbiAgICAgIH07XG4gICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIGN1cnJlbnRCZ20gPSB7a2V5LCBzb3VyY2UsIGdhaW59O1xuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucyA9IHt9KTogdm9pZCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgaWYgKGN1cnJlbnRCZ20/LmtleSA9PT0ga2V5T3JVcmwgfHwgbG9hZGluZ0JnbUtleSA9PT0ga2V5T3JVcmwpIHJldHVybjtcbiAgICBzdG9wQmdtKG9wdHMuZmFkZU1zID8/IDApO1xuICAgIGNvbnN0IGdlbiA9ICsrYmdtR2VuZXJhdGlvbjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgcGVuZGluZ0JnbSA9IHtrZXk6IGtleU9yVXJsLCBvcHRzfTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgc3RhcnRCZ21Ob3coa2V5T3JVcmwsIG9wdHMsIGdlbik7XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiB1bmxvY2soKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuO1xuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGF3YWl0IGF1ZGlvQ3R4LnJlc3VtZSgpO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAncnVubmluZycpIHtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBpZiAocGVuZGluZ0JnbSAmJiAhZGlzcG9zZWQpIHtcbiAgICAgICAgY29uc3Qge2tleSwgb3B0c30gPSBwZW5kaW5nQmdtO1xuICAgICAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICAgICAgc3RhcnRCZ21Ob3coa2V5LCBvcHRzLCBiZ21HZW5lcmF0aW9uKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgaWYgKHdpbj8uYWRkRXZlbnRMaXN0ZW5lcikge1xuICAgIGNvbnN0IG9uR2VzdHVyZSA9ICgpID0+IHtcbiAgICAgIHZvaWQgdW5sb2NrKCk7XG4gICAgfTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgfVxuXG4gIHJldHVybiB7XG4gICAgZ2V0IGNvbnRleHQoKSB7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0sXG4gICAgZ2V0IGJnbUdhaW4oKSB7XG4gICAgICByZXR1cm4gYmdtR2FpbjtcbiAgICB9LFxuICAgIGdldCBzZnhHYWluKCkge1xuICAgICAgcmV0dXJuIHNmeEdhaW47XG4gICAgfSxcbiAgICB1bmxvY2ssXG4gICAgYXN5bmMgbG9hZCh0cmFja3MpIHtcbiAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIHtsb2FkZWQ6IFtdLCBmYWlsZWQ6IE9iamVjdC5rZXlzKHRyYWNrcyl9O1xuICAgICAgY29uc3QgbG9hZGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgY29uc3QgZmFpbGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICAgIE9iamVjdC5lbnRyaWVzKHRyYWNrcykubWFwKChba2V5LCB1cmxdKSA9PiB7XG4gICAgICAgICAgcmVnaXN0ZXJlZEtleXMuYWRkKGtleSk7XG4gICAgICAgICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICAgICAgICBjb25zdCBieXRlcyA9IGF3YWl0IGZldGNoQnl0ZXModXJsKTtcbiAgICAgICAgICAgIGlmICghYnl0ZXMgfHwgZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgaWYgKGN0eCkge1xuICAgICAgICAgICAgICB0cnkge1xuICAgICAgICAgICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGN0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICAgICAgICAgIGlmIChkaXNwb3NlZCkge1xuICAgICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgZGVjb2RlZC5zZXQoa2V5LCBidWYpO1xuICAgICAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9IGNhdGNoIHtcbiAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICAgICAgcmF3Qnl0ZXMuc2V0KGtleSwgYnl0ZXMpO1xuICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICB9KSgpO1xuICAgICAgICAgIGNvbnN0IHRyYWNrZWQgPSB0YXNrLmZpbmFsbHkoKCkgPT4ge1xuICAgICAgICAgICAgaWYgKHBlbmRpbmdMb2Fkcy5nZXQoa2V5KSA9PT0gdHJhY2tlZCkge1xuICAgICAgICAgICAgICBwZW5kaW5nTG9hZHMuZGVsZXRlKGtleSk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfSk7XG4gICAgICAgICAgcGVuZGluZ0xvYWRzLnNldChrZXksIHRyYWNrZWQpO1xuICAgICAgICAgIHJldHVybiB0cmFja2VkO1xuICAgICAgICB9KSxcbiAgICAgICk7XG4gICAgICByZXR1cm4ge2xvYWRlZCwgZmFpbGVkfTtcbiAgICB9LFxuICAgIHBsYXlCZ20sXG4gICAgc3RvcEJnbSxcbiAgICBwbGF5U2Z4KGtleU9yVXJsLCBvcHRzID0ge30pIHtcbiAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCkgcmV0dXJuO1xuICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJyB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgY29uc3QgbWluR2FwID0gb3B0cy5taW5HYXBNcyA/PyBkZWZhdWx0U2Z4TWluR2FwTXM7XG4gICAgICBjb25zdCB0ID0gbm93KCk7XG4gICAgICBjb25zdCBwcmV2ID0gbGFzdFNmeEF0LmdldChrZXlPclVybCk7XG4gICAgICBpZiAobWluR2FwID4gMCAmJiBwcmV2ICE9PSB1bmRlZmluZWQgJiYgdCAtIHByZXYgPCBtaW5HYXApIHJldHVybjtcbiAgICAgIGxhc3RTZnhBdC5zZXQoa2V5T3JVcmwsIHQpO1xuXG4gICAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5T3JVcmwpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQgfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICAgIGNvbnN0IGJhc2VSYXRlID0gb3B0cy5yYXRlID8/IDE7XG4gICAgICAgIGNvbnN0IGppdHRlciA9IG9wdHMuaml0dGVyID8/IDA7XG4gICAgICAgIGlmIChzb3VyY2UucGxheWJhY2tSYXRlKSB7XG4gICAgICAgICAgc291cmNlLnBsYXliYWNrUmF0ZS52YWx1ZSA9XG4gICAgICAgICAgICBqaXR0ZXIgPiAwXG4gICAgICAgICAgICAgID8gTWF0aC5tYXgoMC4yNSwgYmFzZVJhdGUgKyAoTWF0aC5yYW5kb20oKSAqIDIgLSAxKSAqIGppdHRlcilcbiAgICAgICAgICAgICAgOiBiYXNlUmF0ZTtcbiAgICAgICAgfVxuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgICAgZ2Fpbi5jb25uZWN0KHNmeEdhaW4pO1xuICAgICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIH0pO1xuICAgIH0sXG4gICAgc2V0TXV0ZWQobmV4dCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSBCb29sZWFuKG5leHQpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgfSxcbiAgICB0b2dnbGVNdXRlKCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSAhbXV0ZWQ7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICAgIHJldHVybiBtdXRlZDtcbiAgICB9LFxuICAgIGlzTXV0ZWQ6ICgpID0+IG11dGVkLFxuICAgIHNldEJnbVZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIGJnbVZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgc2V0U2Z4Vm9sdW1lKHZvbHVtZSkge1xuICAgICAgc2Z4Vm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBkaXNwb3NlKCkge1xuICAgICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgICAgc3RvcEJnbSgpO1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGNvbnN0IHRvQ2xvc2UgPSBjdHg7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgbWFzdGVyR2FpbiA9IG51bGw7XG4gICAgICBiZ21HYWluID0gbnVsbDtcbiAgICAgIHNmeEdhaW4gPSBudWxsO1xuICAgICAgdm9pZCB0b0Nsb3NlPy5jbG9zZT8uKCkuY2F0Y2goKCkgPT4ge30pO1xuICAgIH0sXG4gIH07XG59XG4iLCAiaW1wb3J0IHsgY3JlYXRlQXVkaW8sIHR5cGUgQXVkaW9NYW5hZ2VyIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpbyc7XG5cbmV4cG9ydCBjbGFzcyBMYWJBdWRpbyB7XG4gIHByaXZhdGUgcmVhZG9ubHkgbWFuYWdlcjogQXVkaW9NYW5hZ2VyO1xuICBwcml2YXRlIGxvYWRlZCA9IGZhbHNlO1xuICBwcml2YXRlIGJnbVN0YXJ0ZWQgPSBmYWxzZTtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICB0aGlzLm1hbmFnZXIgPSBjcmVhdGVBdWRpbyh7XG4gICAgICBiZ21Wb2x1bWU6IDAuMzgsXG4gICAgICBzZnhWb2x1bWU6IDAuNzUsXG4gICAgICBtdXRlU3RvcmFnZUtleTogJ2NoZWNrcG9pbnRfdW5tYXNrZWRfbXV0ZWQnLFxuICAgICAgZGVmYXVsdFNmeE1pbkdhcE1zOiAzNSxcbiAgICB9KTtcbiAgfVxuXG4gIGFzeW5jIHByZWxvYWQoKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKHRoaXMubG9hZGVkKSByZXR1cm47XG4gICAgdGhpcy5sb2FkZWQgPSB0cnVlO1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCB0aGlzLm1hbmFnZXIubG9hZCh7XG4gICAgICAgIGJnbTogJ2Fzc2V0cy9hdWRpby9iZ21fbGFiLm1wMycsXG4gICAgICAgIGNsaWNrOiAnYXNzZXRzL2F1ZGlvL3NmeF9jbGljay53YXYnLFxuICAgICAgICBhbGVydDogJ2Fzc2V0cy9hdWRpby9zZnhfYWxlcnQud2F2JyxcbiAgICAgICAgcHVyZ2U6ICdhc3NldHMvYXVkaW8vc2Z4X3B1cmdlLndhdicsXG4gICAgICAgIG1hc2s6ICdhc3NldHMvYXVkaW8vc2Z4X21hc2sud2F2JyxcbiAgICAgICAgc2NyYW1ibGU6ICdhc3NldHMvYXVkaW8vc2Z4X3NjcmFtYmxlLndhdicsXG4gICAgICAgIHZpY3Rvcnk6ICdhc3NldHMvYXVkaW8vc2Z4X3ZpY3Rvcnkud2F2JyxcbiAgICAgICAgZGVmZWF0OiAnYXNzZXRzL2F1ZGlvL3NmeF9kZWZlYXQud2F2JyxcbiAgICAgICAgdWk6ICdhc3NldHMvYXVkaW8vc2Z4X3VpLndhdicsXG4gICAgICB9KTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIE5vbi1mYXRhbCBpZiBhdWRpbyBkZWNvZGluZyBpcyBibG9ja2VkIGJlZm9yZSBnZXN0dXJlXG4gICAgfVxuICB9XG5cbiAgdW5sb2NrQW5kU3RhcnRCZ20oKTogdm9pZCB7XG4gICAgdGhpcy5tYW5hZ2VyLnVubG9jaygpO1xuICAgIGlmICghdGhpcy5iZ21TdGFydGVkKSB7XG4gICAgICB0aGlzLmJnbVN0YXJ0ZWQgPSB0cnVlO1xuICAgICAgdGhpcy5tYW5hZ2VyLnBsYXlCZ20oJ2JnbScsIHsgbG9vcDogdHJ1ZSwgdm9sdW1lOiAwLjM2LCBmYWRlTXM6IDYwMCB9KTtcbiAgICB9XG4gIH1cblxuICBwbGF5Q2xpY2socGl0Y2ggPSAxLjApOiB2b2lkIHtcbiAgICB0aGlzLm1hbmFnZXIucGxheVNmeCgnY2xpY2snLCB7IHZvbHVtZTogMC44NSwgcmF0ZTogcGl0Y2gsIGppdHRlcjogMC4wNCwgbWluR2FwTXM6IDMwIH0pO1xuICB9XG5cbiAgcGxheUFsZXJ0KCk6IHZvaWQge1xuICAgIHRoaXMubWFuYWdlci5wbGF5U2Z4KCdhbGVydCcsIHsgdm9sdW1lOiAwLjY1LCBtaW5HYXBNczogMjUwIH0pO1xuICB9XG5cbiAgcGxheVB1cmdlKCk6IHZvaWQge1xuICAgIHRoaXMubWFuYWdlci5wbGF5U2Z4KCdwdXJnZScsIHsgdm9sdW1lOiAwLjc4LCBqaXR0ZXI6IDAuMDgsIG1pbkdhcE1zOiA0NSB9KTtcbiAgfVxuXG4gIHBsYXlNYXNrKCk6IHZvaWQge1xuICAgIHRoaXMubWFuYWdlci5wbGF5U2Z4KCdtYXNrJywgeyB2b2x1bWU6IDAuNSwgaml0dGVyOiAwLjA2LCBtaW5HYXBNczogMTIwIH0pO1xuICB9XG5cbiAgcGxheVNjcmFtYmxlKCk6IHZvaWQge1xuICAgIHRoaXMubWFuYWdlci5wbGF5U2Z4KCdzY3JhbWJsZScsIHsgdm9sdW1lOiAwLjc1LCBtaW5HYXBNczogNDAwIH0pO1xuICB9XG5cbiAgcGxheVZpY3RvcnkoKTogdm9pZCB7XG4gICAgdGhpcy5tYW5hZ2VyLnBsYXlTZngoJ3ZpY3RvcnknLCB7IHZvbHVtZTogMC44NSwgbWluR2FwTXM6IDIwMCB9KTtcbiAgfVxuXG4gIHBsYXlEZWZlYXQoKTogdm9pZCB7XG4gICAgdGhpcy5tYW5hZ2VyLnBsYXlTZngoJ2RlZmVhdCcsIHsgdm9sdW1lOiAwLjg1LCBtaW5HYXBNczogMjAwIH0pO1xuICB9XG5cbiAgcGxheVVpKCk6IHZvaWQge1xuICAgIHRoaXMubWFuYWdlci5wbGF5U2Z4KCd1aScsIHsgdm9sdW1lOiAwLjYsIG1pbkdhcE1zOiA0MCB9KTtcbiAgfVxuXG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbiB7XG4gICAgdGhpcy5tYW5hZ2VyLnVubG9jaygpO1xuICAgIHRoaXMubWFuYWdlci50b2dnbGVNdXRlKCk7XG4gICAgcmV0dXJuIHRoaXMubWFuYWdlci5pc011dGVkKCk7XG4gIH1cblxuICBpc011dGVkKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiB0aGlzLm1hbmFnZXIuaXNNdXRlZCgpO1xuICB9XG59XG4iLCAiaW1wb3J0IHR5cGUgeyBHYW1lU3RhdGVTbmFwc2hvdCB9IGZyb20gJy4vdHlwZXMnO1xuXG5leHBvcnQgaW50ZXJmYWNlIFVpQ2FsbGJhY2tzIHtcbiAgb25TdGFydDogKCkgPT4gdm9pZDtcbiAgb25SZXN0YXJ0OiAoKSA9PiB2b2lkO1xuICBvblRvZ2dsZU11dGU6ICgpID0+IGJvb2xlYW47XG59XG5cbmV4cG9ydCBjbGFzcyBIdWRDb250cm9sbGVyIHtcbiAgcHJpdmF0ZSByZWFkb25seSBodWRFbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgcmVhZG9ubHkgdGl0bGVFbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgcmVhZG9ubHkgZW5kRWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IGVuZFBhbmVsRWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IGJ0blN0YXJ0OiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSByZWFkb25seSBidG5SZXN0YXJ0OiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSByZWFkb25seSBidG5NdXRlOiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSByZWFkb25seSBiYW5uZXJFbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgcmVhZG9ubHkgc2NyYW1ibGVQaWxsRWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IHNjcmFtYmxlVGltZXJFbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgcmVhZG9ubHkgY2FyZEFuZ2lvRWw6IEhUTUxFbGVtZW50O1xuXG4gIHByaXZhdGUgcmVhZG9ubHkgdmFsU3RhYmlsaXR5OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSByZWFkb25seSBiYXJTdGFiaWxpdHk6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IHZhbEFuZ2lvOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSByZWFkb25seSBiYXJBbmdpbzogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgcmVhZG9ubHkgbGFiZWxXYXZlOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSByZWFkb25seSB2YWxXYXZlOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSByZWFkb25seSB2YWxQdXJnZWQ6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IHZhbFNjb3JlOiBIVE1MRWxlbWVudDtcblxuICBwcml2YXRlIHJlYWRvbmx5IGVuZEV5ZWJyb3c6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IGVuZFRpdGxlOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSByZWFkb25seSBlbmREZXNjOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSByZWFkb25seSBlbmRTY29yZTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgcmVhZG9ubHkgZW5kUHVyZ2VkOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSByZWFkb25seSBlbmRTdGFiaWxpdHk6IEhUTUxFbGVtZW50O1xuXG4gIHByaXZhdGUgYmFubmVyVGltZXI6IG51bWJlciB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGxhc3RTY3JlZW46IHN0cmluZyA9ICcnO1xuXG4gIGNvbnN0cnVjdG9yKGNhbGxiYWNrczogVWlDYWxsYmFja3MpIHtcbiAgICB0aGlzLmh1ZEVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZCcpITtcbiAgICB0aGlzLnRpdGxlRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnb3ZlcmxheS10aXRsZScpITtcbiAgICB0aGlzLmVuZEVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ292ZXJsYXktZW5kJykhO1xuICAgIHRoaXMuZW5kUGFuZWxFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdwYW5lbC1lbmQnKSE7XG4gICAgdGhpcy5idG5TdGFydCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tc3RhcnQnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgICB0aGlzLmJ0blJlc3RhcnQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXJlc3RhcnQnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgICB0aGlzLmJ0bk11dGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLW11dGUnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgICB0aGlzLmJhbm5lckVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2Jhbm5lcicpITtcbiAgICB0aGlzLnNjcmFtYmxlUGlsbEVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3NjcmFtYmxlLXBpbGwnKSE7XG4gICAgdGhpcy5zY3JhbWJsZVRpbWVyRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc2NyYW1ibGUtdGltZXInKSE7XG4gICAgdGhpcy5jYXJkQW5naW9FbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjYXJkLWFuZ2lvJykhO1xuXG4gICAgdGhpcy52YWxTdGFiaWxpdHkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndmFsLXN0YWJpbGl0eScpITtcbiAgICB0aGlzLmJhclN0YWJpbGl0eSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdiYXItc3RhYmlsaXR5JykhO1xuICAgIHRoaXMudmFsQW5naW8gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndmFsLWFuZ2lvJykhO1xuICAgIHRoaXMuYmFyQW5naW8gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYmFyLWFuZ2lvJykhO1xuICAgIHRoaXMubGFiZWxXYXZlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2xhYmVsLXdhdmUnKSE7XG4gICAgdGhpcy52YWxXYXZlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3ZhbC13YXZlJykhO1xuICAgIHRoaXMudmFsUHVyZ2VkID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3ZhbC1wdXJnZWQnKSE7XG4gICAgdGhpcy52YWxTY29yZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd2YWwtc2NvcmUnKSE7XG5cbiAgICB0aGlzLmVuZEV5ZWJyb3cgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZW5kLWV5ZWJyb3cnKSE7XG4gICAgdGhpcy5lbmRUaXRsZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdlbmQtdGl0bGUnKSE7XG4gICAgdGhpcy5lbmREZXNjID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2VuZC1kZXNjJykhO1xuICAgIHRoaXMuZW5kU2NvcmUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZW5kLXNjb3JlJykhO1xuICAgIHRoaXMuZW5kUHVyZ2VkID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2VuZC1wdXJnZWQnKSE7XG4gICAgdGhpcy5lbmRTdGFiaWxpdHkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZW5kLXN0YWJpbGl0eScpITtcblxuICAgIC8vIERldmljZS1hd2FyZSBjb250cm9sIGNvcHlcbiAgICBjb25zdCBoaW50RWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY29udHJvbC1oaW50LXRleHQnKTtcbiAgICBpZiAoaGludEVsICYmIHdpbmRvdy5tYXRjaE1lZGlhPy4oJyhwb2ludGVyOiBjb2Fyc2UpJykubWF0Y2hlcykge1xuICAgICAgaGludEVsLnRleHRDb250ZW50ID0gJ1RhcCBtYXNrZWQgdHVtb3IgZmxhZ3MgdG8gYXBwbHkgaW1tdW5vdGhlcmFweSBibG9ja2FkZXMnO1xuICAgIH1cblxuICAgIHRoaXMuYnRuU3RhcnQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBpZiAodGhpcy5idG5TdGFydC5kaXNhYmxlZCkgcmV0dXJuO1xuICAgICAgY2FsbGJhY2tzLm9uU3RhcnQoKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuUmVzdGFydC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIGNhbGxiYWNrcy5vblJlc3RhcnQoKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuTXV0ZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsIChlKSA9PiB7XG4gICAgICBlLnN0b3BQcm9wYWdhdGlvbigpO1xuICAgICAgY29uc3QgbXV0ZWQgPSBjYWxsYmFja3Mub25Ub2dnbGVNdXRlKCk7XG4gICAgICB0aGlzLnNldE11dGVMYWJlbChtdXRlZCk7XG4gICAgfSk7XG4gIH1cblxuICBzZXRSZWFkeSgpOiB2b2lkIHtcbiAgICB0aGlzLmJ0blN0YXJ0LmRpc2FibGVkID0gZmFsc2U7XG4gIH1cblxuICBzZXRNdXRlTGFiZWwobXV0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLmJ0bk11dGUudGV4dENvbnRlbnQgPSBtdXRlZCA/ICdNVVRFRCcgOiAnU0ZYIE9OJztcbiAgfVxuXG4gIHNob3dCYW5uZXIodGV4dDogc3RyaW5nLCB2YXJpYW50OiAnYW1iZXInIHwgJ2RhbmdlcicgfCAnbWludCcgPSAnYW1iZXInLCBkdXJhdGlvbk1zID0gMjQwMCk6IHZvaWQge1xuICAgIHRoaXMuYmFubmVyRWwudGV4dENvbnRlbnQgPSB0ZXh0O1xuICAgIHRoaXMuYmFubmVyRWwuY2xhc3NMaXN0LnJlbW92ZSgnZGFuZ2VyJywgJ21pbnQnLCAnc2hvdycpO1xuICAgIGlmICh2YXJpYW50ID09PSAnZGFuZ2VyJykgdGhpcy5iYW5uZXJFbC5jbGFzc0xpc3QuYWRkKCdkYW5nZXInKTtcbiAgICBpZiAodmFyaWFudCA9PT0gJ21pbnQnKSB0aGlzLmJhbm5lckVsLmNsYXNzTGlzdC5hZGQoJ21pbnQnKTtcbiAgICAvLyBGb3JjZSByZWZsb3cgZm9yIGNyaXNwIHJlLXRyaWdnZXJcbiAgICB2b2lkIHRoaXMuYmFubmVyRWwub2Zmc2V0V2lkdGg7XG4gICAgdGhpcy5iYW5uZXJFbC5jbGFzc0xpc3QuYWRkKCdzaG93Jyk7XG5cbiAgICBpZiAodGhpcy5iYW5uZXJUaW1lciAhPT0gbnVsbCkge1xuICAgICAgd2luZG93LmNsZWFyVGltZW91dCh0aGlzLmJhbm5lclRpbWVyKTtcbiAgICB9XG4gICAgdGhpcy5iYW5uZXJUaW1lciA9IHdpbmRvdy5zZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgIHRoaXMuYmFubmVyRWwuY2xhc3NMaXN0LnJlbW92ZSgnc2hvdycpO1xuICAgICAgdGhpcy5iYW5uZXJUaW1lciA9IG51bGw7XG4gICAgfSwgZHVyYXRpb25Ncyk7XG4gIH1cblxuICBzeW5jKHN0YXRlOiBHYW1lU3RhdGVTbmFwc2hvdCk6IHZvaWQge1xuICAgIGlmIChzdGF0ZS5zY3JlZW4gIT09IHRoaXMubGFzdFNjcmVlbikge1xuICAgICAgdGhpcy5sYXN0U2NyZWVuID0gc3RhdGUuc2NyZWVuO1xuICAgICAgaWYgKHN0YXRlLnNjcmVlbiA9PT0gJ3RpdGxlJykge1xuICAgICAgICB0aGlzLnRpdGxlRWwuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgICAgIHRoaXMuZW5kRWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICAgIHRoaXMuaHVkRWwuY2xhc3NMaXN0LnJlbW92ZSgndmlzaWJsZScpO1xuICAgICAgfSBlbHNlIGlmIChzdGF0ZS5zY3JlZW4gPT09ICdwbGF5aW5nJykge1xuICAgICAgICB0aGlzLnRpdGxlRWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICAgIHRoaXMuZW5kRWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICAgIHRoaXMuaHVkRWwuY2xhc3NMaXN0LmFkZCgndmlzaWJsZScpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy50aXRsZUVsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgICB0aGlzLmVuZEVsLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgICAgICB0aGlzLmh1ZEVsLmNsYXNzTGlzdC5yZW1vdmUoJ3Zpc2libGUnKTtcbiAgICAgICAgdGhpcy5yZW5kZXJFbmRTY3JlZW4oc3RhdGUpO1xuICAgICAgfVxuICAgIH1cblxuICAgIGNvbnN0IHN0YWJQY3QgPSBNYXRoLm1heCgwLCBNYXRoLm1pbigxMDAsIE1hdGgucm91bmQoc3RhdGUuc3RhYmlsaXR5KSkpO1xuICAgIHRoaXMudmFsU3RhYmlsaXR5LnRleHRDb250ZW50ID0gYCR7c3RhYlBjdH0lYDtcbiAgICB0aGlzLmJhclN0YWJpbGl0eS5zdHlsZS53aWR0aCA9IGAke3N0YWJQY3R9JWA7XG4gICAgdGhpcy5iYXJTdGFiaWxpdHkuY2xhc3NMaXN0LnRvZ2dsZSgnbG93Jywgc3RhYlBjdCA8IDM1KTtcbiAgICB0aGlzLnZhbFN0YWJpbGl0eS5jbGFzc05hbWUgPSBzdGFiUGN0IDwgMzUgPyAnaHVkLXZhbCBjb3JhbCcgOiAnaHVkLXZhbCBtaW50JztcblxuICAgIGNvbnN0IGFuZ2lvUGN0ID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oMTAwLCBNYXRoLnJvdW5kKHN0YXRlLmFuZ2lvZ2VuZXNpcykpKTtcbiAgICB0aGlzLnZhbEFuZ2lvLnRleHRDb250ZW50ID0gc3RhdGUuc2NyYW1ibGVBY3RpdmUgPyAnQlJFQUNIJyA6IGAke2FuZ2lvUGN0fSVgO1xuICAgIHRoaXMuYmFyQW5naW8uc3R5bGUud2lkdGggPSBgJHthbmdpb1BjdH0lYDtcbiAgICB0aGlzLnZhbEFuZ2lvLmNsYXNzTmFtZSA9IHN0YXRlLnNjcmFtYmxlQWN0aXZlIHx8IGFuZ2lvUGN0ID49IDcwID8gJ2h1ZC12YWwgY29yYWwnIDogJ2h1ZC12YWwgYW1iZXInO1xuICAgIHRoaXMuY2FyZEFuZ2lvRWwuY2xhc3NMaXN0LnRvZ2dsZSgnc2NyYW1ibGUtYWN0aXZlJywgc3RhdGUuc2NyYW1ibGVBY3RpdmUpO1xuXG4gICAgaWYgKHN0YXRlLnNjcmFtYmxlQWN0aXZlKSB7XG4gICAgICB0aGlzLmxhYmVsV2F2ZS50ZXh0Q29udGVudCA9ICdSb2d1ZSBMZWZ0JztcbiAgICAgIHRoaXMudmFsV2F2ZS50ZXh0Q29udGVudCA9IGAke3N0YXRlLmFjdGl2ZVR1bW9yc31gO1xuICAgICAgdGhpcy52YWxXYXZlLmNsYXNzTmFtZSA9ICdzdGF0LW51bSBjb3JhbCc7XG4gICAgICB0aGlzLnNjcmFtYmxlUGlsbEVsLmNsYXNzTGlzdC5hZGQoJ2FjdGl2ZScpO1xuICAgICAgdGhpcy5zY3JhbWJsZVRpbWVyRWwudGV4dENvbnRlbnQgPSBgJHtNYXRoLm1heCgwLCBzdGF0ZS5zY3JhbWJsZVRpbWVMZWZ0KS50b0ZpeGVkKDEpfXNgO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmxhYmVsV2F2ZS50ZXh0Q29udGVudCA9ICdEYXknO1xuICAgICAgdGhpcy52YWxXYXZlLnRleHRDb250ZW50ID0gYCR7c3RhdGUuZGF5fSAvICR7c3RhdGUubWF4RGF5c31gO1xuICAgICAgdGhpcy52YWxXYXZlLmNsYXNzTmFtZSA9ICdzdGF0LW51bSBjeWFuJztcbiAgICAgIHRoaXMuc2NyYW1ibGVQaWxsRWwuY2xhc3NMaXN0LnJlbW92ZSgnYWN0aXZlJyk7XG4gICAgfVxuXG4gICAgdGhpcy52YWxQdXJnZWQudGV4dENvbnRlbnQgPSBgJHtzdGF0ZS5wdXJnZWR9YDtcbiAgICB0aGlzLnZhbFNjb3JlLnRleHRDb250ZW50ID0gYCR7c3RhdGUuc2NvcmV9YDtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyRW5kU2NyZWVuKHN0YXRlOiBHYW1lU3RhdGVTbmFwc2hvdCk6IHZvaWQge1xuICAgIHRoaXMuZW5kUGFuZWxFbC5jbGFzc0xpc3QucmVtb3ZlKCd3aW4nLCAnbG9zcycpO1xuICAgIHRoaXMuZW5kUGFuZWxFbC5jbGFzc0xpc3QuYWRkKHN0YXRlLndvbiA/ICd3aW4nIDogJ2xvc3MnKTtcblxuICAgIGlmIChzdGF0ZS53b24pIHtcbiAgICAgIHRoaXMuZW5kRXllYnJvdy50ZXh0Q29udGVudCA9IHN0YXRlLnNjcmFtYmxlQWN0aXZlID8gJ0NsdXRjaCBSZW1pc3Npb24nIDogJ1Byb3RvY29sIENvbXBsZXRlJztcbiAgICAgIHRoaXMuZW5kRXllYnJvdy5jbGFzc05hbWUgPSAnZXllYnJvdyc7XG4gICAgICB0aGlzLmVuZFRpdGxlLmlubmVySFRNTCA9ICdSRU1JU1NJT04gPHNwYW4+QUNISUVWRUQ8L3NwYW4+JztcbiAgICAgIHRoaXMuZW5kRGVzYy50ZXh0Q29udGVudCA9IHN0YXRlLnNjcmFtYmxlQWN0aXZlXG4gICAgICAgID8gJ1lvdSB1bm1hc2tlZCBhbmQgcHVyZ2VkIGV2ZXJ5IHZhc2N1bGFyaXplZCByb2d1ZSBjbHVzdGVyIGJlZm9yZSB0aGUgYW5naW9nZW5lc2lzIHRpbWVyIGV4cGlyZWQhJ1xuICAgICAgICA6ICdBbGwgY2hlY2twb2ludCBkaXNndWlzZXMgd2VyZSB1bm1hc2tlZCBhbmQgVC1DZWxsIHJlY29nbml0aW9uIHJlc3RvcmVkIGFjcm9zcyBhbGwgNSBkYXlzLic7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuZW5kRXllYnJvdy50ZXh0Q29udGVudCA9ICdJbW11bmUgRXZhc2lvbic7XG4gICAgICB0aGlzLmVuZEV5ZWJyb3cuY2xhc3NOYW1lID0gJ2V5ZWJyb3cgY29yYWwnO1xuICAgICAgdGhpcy5lbmRUaXRsZS5pbm5lckhUTUwgPSAnVFVNT1IgPHNwYW4+RVNDQVBFRDwvc3Bhbj4nO1xuICAgICAgdGhpcy5lbmREZXNjLnRleHRDb250ZW50ID1cbiAgICAgICAgc3RhdGUuc3RhYmlsaXR5IDw9IDBcbiAgICAgICAgICA/ICdDZWxsdWxhciBzdGFiaWxpdHkgY29sbGFwc2VkIHVuZGVyIHVuY2hlY2tlZCB0dW1vciBwcm9saWZlcmF0aW9uLidcbiAgICAgICAgICA6ICdBbmdpb2dlbmVzaXMgZmVkIHRoZSByZW1haW5pbmcgcm9ndWUgY2x1c3RlcnMgYmVmb3JlIHlvdXIgVC1DZWxscyBjb3VsZCBmaW5pc2ggdGhlIHB1cmdlLic7XG4gICAgfVxuXG4gICAgdGhpcy5lbmRTY29yZS50ZXh0Q29udGVudCA9IGAke3N0YXRlLnNjb3JlfWA7XG4gICAgdGhpcy5lbmRQdXJnZWQudGV4dENvbnRlbnQgPSBgJHtzdGF0ZS5wdXJnZWR9YDtcbiAgICB0aGlzLmVuZFN0YWJpbGl0eS50ZXh0Q29udGVudCA9IGAke01hdGgubWF4KDAsIE1hdGgucm91bmQoc3RhdGUuc3RhYmlsaXR5KSl9JWA7XG4gIH1cbn1cbiIsICJpbXBvcnQgUGhhc2VyIGZyb20gJ3BoYXNlcic7XG5pbXBvcnQgeyBHQU1FX1JVTEVTLCBQQUxFVFRFLCBXQVZFX0NPTkZJR1MsIGJ1aWxkQ2VsbE1hdHJpeENvb3JkcywgdHlwZSBXYXZlQ29uZmlnIH0gZnJvbSAnLi4vY29uZmlnJztcbmltcG9ydCB0eXBlIHsgTGFiQXVkaW8gfSBmcm9tICcuLi9hdWRpbyc7XG5pbXBvcnQgdHlwZSB7IEh1ZENvbnRyb2xsZXIgfSBmcm9tICcuLi91aSc7XG5pbXBvcnQgdHlwZSB7XG4gIEFudGlib2R5RmxpZ2h0LFxuICBGbG9hdGluZ1RhZyxcbiAgR2FtZVN0YXRlU25hcHNob3QsXG4gIEltbXVuZVVuaXQsXG4gIFBhcnRpY2xlRG90LFxuICBTY3JlZW5TdGF0ZSxcbiAgVGlzc3VlQ2VsbCxcbiAgVmVjdG9yQnVyc3QsXG59IGZyb20gJy4uL3R5cGVzJztcblxuaW50ZXJmYWNlIFZlc3NlbFJvb3Qge1xuICBlZGdlOiAndG9wJyB8ICdib3R0b20nIHwgJ2xlZnQnIHwgJ3JpZ2h0JztcbiAgdDogbnVtYmVyOyAvLyAwLi4xIGFsb25nIGVkZ2VcbiAgc2VlZDogbnVtYmVyO1xufVxuXG5leHBvcnQgY2xhc3MgTGFiU2NlbmUgZXh0ZW5kcyBQaGFzZXIuU2NlbmUge1xuICBwcml2YXRlIGF1ZGlvITogTGFiQXVkaW87XG4gIHByaXZhdGUgaHVkITogSHVkQ29udHJvbGxlcjtcblxuICAvLyBXb3JsZCBkaXNwbGF5IG9iamVjdHNcbiAgcHJpdmF0ZSBiZ1RpbGUhOiBQaGFzZXIuR2FtZU9iamVjdHMuVGlsZVNwcml0ZTtcbiAgcHJpdmF0ZSB2ZXNzZWxHZnghOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgZmllbGRHZnghOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgb3ZlcmxheUdmeCE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSByZXRpY2xlR2Z4ITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuXG4gIC8vIExheW91dCBib3VuZHNcbiAgcHJpdmF0ZSB2aWV3VyA9IDEyODA7XG4gIHByaXZhdGUgdmlld0ggPSA3MjA7XG4gIHByaXZhdGUgZmllbGRDZW50ZXJYID0gNjQwO1xuICBwcml2YXRlIGZpZWxkQ2VudGVyWSA9IDM4MDtcbiAgcHJpdmF0ZSBmaWVsZEhhbGZXID0gNTAwO1xuICBwcml2YXRlIGZpZWxkSGFsZkggPSAyNjA7XG4gIHByaXZhdGUgYmFzZUNlbGxSYWRpdXMgPSAzNDtcblxuICAvLyBTaW11bGF0aW9uIHN0YXRlXG4gIHByaXZhdGUgc2NyZWVuOiBTY3JlZW5TdGF0ZSA9ICd0aXRsZSc7XG4gIHByaXZhdGUgcGF1c2VkID0gZmFsc2U7XG4gIHByaXZhdGUgd29uID0gZmFsc2U7XG4gIHByaXZhdGUgc2NyYW1ibGVBY3RpdmUgPSBmYWxzZTtcbiAgcHJpdmF0ZSBzY3JhbWJsZVRpbWVMZWZ0ID0gR0FNRV9SVUxFUy5zY3JhbWJsZUR1cmF0aW9uU2VjO1xuICBwcml2YXRlIHN0YWJpbGl0eSA9IDEwMDtcbiAgcHJpdmF0ZSBhbmdpb2dlbmVzaXMgPSAwO1xuICBwcml2YXRlIGRheUluZGV4ID0gMDtcbiAgcHJpdmF0ZSBkYXlFbGFwc2VkID0gMDtcbiAgcHJpdmF0ZSBzcGF3blRpbWVyID0gMDtcbiAgcHJpdmF0ZSBzY29yZSA9IDA7XG4gIHByaXZhdGUgcHVyZ2VkID0gMDtcbiAgcHJpdmF0ZSB1bm1hc2tlZENvdW50ID0gMDtcbiAgcHJpdmF0ZSB0b3RhbFRpbWUgPSAwO1xuICBwcml2YXRlIGhpdHN0b3BUaW1lciA9IDA7XG4gIHByaXZhdGUgc2hha2VUaW1lciA9IDA7XG4gIHByaXZhdGUgc2hha2VJbnRlbnNpdHkgPSAwO1xuICBwcml2YXRlIGxhc3RQb2ludGVyWCA9IDY0MDtcbiAgcHJpdmF0ZSBsYXN0UG9pbnRlclkgPSAzNjA7XG4gIHByaXZhdGUgZm9jdXNlZENlbGxJZDogbnVtYmVyIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgZ2FtZXBhZENvb2xkb3duID0gMDtcblxuICAvLyBFbnRpdGllc1xuICBwcml2YXRlIGNlbGxzOiBUaXNzdWVDZWxsW10gPSBbXTtcbiAgcHJpdmF0ZSBpbW11bmVVbml0czogSW1tdW5lVW5pdFtdID0gW107XG4gIHByaXZhdGUgZmxpZ2h0czogQW50aWJvZHlGbGlnaHRbXSA9IFtdO1xuICBwcml2YXRlIGJ1cnN0czogVmVjdG9yQnVyc3RbXSA9IFtdO1xuICBwcml2YXRlIHBhcnRpY2xlczogUGFydGljbGVEb3RbXSA9IFtdO1xuICBwcml2YXRlIGZsb2F0aW5nVGFnczogRmxvYXRpbmdUYWdbXSA9IFtdO1xuICBwcml2YXRlIHZlc3NlbFJvb3RzOiBWZXNzZWxSb290W10gPSBbXTtcblxuICBwcml2YXRlIHJlc2l6ZUhhbmRsZXI/OiAoZ2FtZVNpemU6IFBoYXNlci5TdHJ1Y3RzLlNpemUpID0+IHZvaWQ7XG4gIHByaXZhdGUga2V5U3BhY2U/OiBQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuS2V5O1xuICBwcml2YXRlIGtleUVudGVyPzogUGhhc2VyLklucHV0LktleWJvYXJkLktleTtcbiAgcHJpdmF0ZSBrZXlNdXRlPzogUGhhc2VyLklucHV0LktleWJvYXJkLktleTtcbiAgcHJpdmF0ZSBrZXlSZXN0YXJ0PzogUGhhc2VyLklucHV0LktleWJvYXJkLktleTtcbiAgcHJpdmF0ZSBrZXlUYWI/OiBQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuS2V5O1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHN1cGVyKCdMYWJTY2VuZScpO1xuICB9XG5cbiAgaW5pdFNlcnZpY2VzKGF1ZGlvOiBMYWJBdWRpbywgaHVkOiBIdWRDb250cm9sbGVyKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpbyA9IGF1ZGlvO1xuICAgIHRoaXMuaHVkID0gaHVkO1xuICB9XG5cbiAgcHJlbG9hZCgpOiB2b2lkIHtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2JnX2xhYicsICdhc3NldHMvYmFja2dyb3VuZHMvbGFiX21hdHJpeC5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2NlbGxfbm9ybWFsJywgJ2Fzc2V0cy9zcHJpdGVzL2NlbGxfbm9ybWFsLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnY2VsbF90dW1vcicsICdhc3NldHMvc3ByaXRlcy9jZWxsX3R1bW9yLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnY2VsbF90Y2VsbCcsICdhc3NldHMvc3ByaXRlcy9jZWxsX3RjZWxsLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnY2VsbF9uaycsICdhc3NldHMvc3ByaXRlcy9jZWxsX25rLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnYmxvY2thZGUnLCAnYXNzZXRzL3Nwcml0ZXMvYmxvY2thZGVfYW50aWJvZHkucG5nJyk7XG4gIH1cblxuICBjcmVhdGUoKTogdm9pZCB7XG4gICAgdGhpcy5yZXNldEludGVybmFsU3RhdGUoKTtcblxuICAgIHRoaXMudmlld1cgPSB0aGlzLnNjYWxlLndpZHRoIHx8IHdpbmRvdy5pbm5lcldpZHRoIHx8IDEyODA7XG4gICAgdGhpcy52aWV3SCA9IHRoaXMuc2NhbGUuaGVpZ2h0IHx8IHdpbmRvdy5pbm5lckhlaWdodCB8fCA3MjA7XG5cbiAgICAvLyBTZWFtbGVzcyB0aWxlZCBsYWIgYmFja2dyb3VuZFxuICAgIHRoaXMuYmdUaWxlID0gdGhpcy5hZGQudGlsZVNwcml0ZSgwLCAwLCB0aGlzLnZpZXdXLCB0aGlzLnZpZXdILCAnYmdfbGFiJykuc2V0T3JpZ2luKDAsIDApLnNldERlcHRoKDApO1xuXG4gICAgLy8gTGF5ZXJlZCB2ZWN0b3IgZ3JhcGhpY3MgZm9yIGJpb2xvZ3kgb3ZlcmxheXNcbiAgICB0aGlzLnZlc3NlbEdmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoMik7XG4gICAgdGhpcy5maWVsZEdmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoNCk7XG4gICAgdGhpcy5vdmVybGF5R2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCgxNik7XG4gICAgdGhpcy5yZXRpY2xlR2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCgyMik7XG5cbiAgICAvLyBHZW5lcmF0ZSBhbmdpb2dlbmVzaXMgdmVzc2VsIGFuY2hvciBwb2ludHMgYXJvdW5kIGFsbCA0IGJvcmRlcnNcbiAgICB0aGlzLnZlc3NlbFJvb3RzID0gW107XG4gICAgY29uc3QgZWRnZXM6IEFycmF5PCd0b3AnIHwgJ2JvdHRvbScgfCAnbGVmdCcgfCAncmlnaHQnPiA9IFsndG9wJywgJ2JvdHRvbScsICdsZWZ0JywgJ3JpZ2h0J107XG4gICAgZm9yIChsZXQgZSA9IDA7IGUgPCBlZGdlcy5sZW5ndGg7IGUrKykge1xuICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCA0OyBpKyspIHtcbiAgICAgICAgdGhpcy52ZXNzZWxSb290cy5wdXNoKHtcbiAgICAgICAgICBlZGdlOiBlZGdlc1tlXSxcbiAgICAgICAgICB0OiAwLjE0ICsgaSAqIDAuMjQgKyAoKGUgKiAxNyArIGkgKiAzMSkgJSA3KSAqIDAuMDA4LFxuICAgICAgICAgIHNlZWQ6IGUgKiAxMDAgKyBpICogMjkgKyA3LFxuICAgICAgICB9KTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICB0aGlzLmNvbXB1dGVMYXlvdXQoKTtcbiAgICB0aGlzLnNwYXduVGlzc3VlTWF0cml4KCk7XG4gICAgdGhpcy5zcGF3bkltbXVuZVBhdHJvbCgpO1xuICAgIHRoaXMuc2V0dXBUaXRsZURlbW8oKTtcblxuICAgIC8vIFBvaW50ZXIgaW5wdXRcbiAgICB0aGlzLmlucHV0Lm9uKCdwb2ludGVyZG93bicsIChwb2ludGVyOiBQaGFzZXIuSW5wdXQuUG9pbnRlcikgPT4ge1xuICAgICAgdGhpcy5sYXN0UG9pbnRlclggPSBwb2ludGVyLng7XG4gICAgICB0aGlzLmxhc3RQb2ludGVyWSA9IHBvaW50ZXIueTtcbiAgICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnICYmICF0aGlzLnBhdXNlZCkge1xuICAgICAgICB0aGlzLmF1ZGlvPy51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgICB0aGlzLmhhbmRsZVBsYXlmaWVsZENsaWNrKHBvaW50ZXIueCwgcG9pbnRlci55KTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIHRoaXMuaW5wdXQub24oJ3BvaW50ZXJtb3ZlJywgKHBvaW50ZXI6IFBoYXNlci5JbnB1dC5Qb2ludGVyKSA9PiB7XG4gICAgICB0aGlzLmxhc3RQb2ludGVyWCA9IHBvaW50ZXIueDtcbiAgICAgIHRoaXMubGFzdFBvaW50ZXJZID0gcG9pbnRlci55O1xuICAgIH0pO1xuXG4gICAgLy8gS2V5Ym9hcmQgc2hvcnRjdXRzXG4gICAgaWYgKHRoaXMuaW5wdXQua2V5Ym9hcmQpIHtcbiAgICAgIHRoaXMua2V5U3BhY2UgPSB0aGlzLmlucHV0LmtleWJvYXJkLmFkZEtleShQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuS2V5Q29kZXMuU1BBQ0UpO1xuICAgICAgdGhpcy5rZXlFbnRlciA9IHRoaXMuaW5wdXQua2V5Ym9hcmQuYWRkS2V5KFBoYXNlci5JbnB1dC5LZXlib2FyZC5LZXlDb2Rlcy5FTlRFUik7XG4gICAgICB0aGlzLmtleU11dGUgPSB0aGlzLmlucHV0LmtleWJvYXJkLmFkZEtleShQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuS2V5Q29kZXMuTSk7XG4gICAgICB0aGlzLmtleVJlc3RhcnQgPSB0aGlzLmlucHV0LmtleWJvYXJkLmFkZEtleShQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuS2V5Q29kZXMuUik7XG4gICAgICB0aGlzLmtleVRhYiA9IHRoaXMuaW5wdXQua2V5Ym9hcmQuYWRkS2V5KFBoYXNlci5JbnB1dC5LZXlib2FyZC5LZXlDb2Rlcy5UQUIpO1xuICAgIH1cblxuICAgIC8vIFJlc3BvbnNpdmUgbGF5b3V0IHJlc2l6ZSBzdWJzY3JpcHRpb25cbiAgICB0aGlzLnJlc2l6ZUhhbmRsZXIgPSAoZ2FtZVNpemU6IFBoYXNlci5TdHJ1Y3RzLlNpemUpID0+IHtcbiAgICAgIHRoaXMudmlld1cgPSBNYXRoLm1heCgzMjAsIGdhbWVTaXplLndpZHRoKTtcbiAgICAgIHRoaXMudmlld0ggPSBNYXRoLm1heCgyNDAsIGdhbWVTaXplLmhlaWdodCk7XG4gICAgICB0aGlzLmFwcGx5UmVzaXplKCk7XG4gICAgfTtcbiAgICB0aGlzLnNjYWxlLm9uKCdyZXNpemUnLCB0aGlzLnJlc2l6ZUhhbmRsZXIpO1xuXG4gICAgdGhpcy5ldmVudHMub25jZSgnc2h1dGRvd24nLCAoKSA9PiB7XG4gICAgICBpZiAodGhpcy5yZXNpemVIYW5kbGVyKSB7XG4gICAgICAgIHRoaXMuc2NhbGUub2ZmKCdyZXNpemUnLCB0aGlzLnJlc2l6ZUhhbmRsZXIpO1xuICAgICAgICB0aGlzLnJlc2l6ZUhhbmRsZXIgPSB1bmRlZmluZWQ7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICB0aGlzLmh1ZD8uc2V0UmVhZHkoKTtcbiAgICB0aGlzLmh1ZD8uc3luYyh0aGlzLmdldFNuYXBzaG90KCkpO1xuICB9XG5cbiAgcHJpdmF0ZSByZXNldEludGVybmFsU3RhdGUoKTogdm9pZCB7XG4gICAgdGhpcy5zY3JlZW4gPSAndGl0bGUnO1xuICAgIHRoaXMucGF1c2VkID0gZmFsc2U7XG4gICAgdGhpcy53b24gPSBmYWxzZTtcbiAgICB0aGlzLnNjcmFtYmxlQWN0aXZlID0gZmFsc2U7XG4gICAgdGhpcy5zY3JhbWJsZVRpbWVMZWZ0ID0gR0FNRV9SVUxFUy5zY3JhbWJsZUR1cmF0aW9uU2VjO1xuICAgIHRoaXMuc3RhYmlsaXR5ID0gMTAwO1xuICAgIHRoaXMuYW5naW9nZW5lc2lzID0gMDtcbiAgICB0aGlzLmRheUluZGV4ID0gMDtcbiAgICB0aGlzLmRheUVsYXBzZWQgPSAwO1xuICAgIHRoaXMuc3Bhd25UaW1lciA9IDA7XG4gICAgdGhpcy5zY29yZSA9IDA7XG4gICAgdGhpcy5wdXJnZWQgPSAwO1xuICAgIHRoaXMudW5tYXNrZWRDb3VudCA9IDA7XG4gICAgdGhpcy50b3RhbFRpbWUgPSAwO1xuICAgIHRoaXMuaGl0c3RvcFRpbWVyID0gMDtcbiAgICB0aGlzLnNoYWtlVGltZXIgPSAwO1xuICAgIHRoaXMuc2hha2VJbnRlbnNpdHkgPSAwO1xuICAgIHRoaXMuZm9jdXNlZENlbGxJZCA9IG51bGw7XG4gICAgdGhpcy5jZWxscyA9IFtdO1xuICAgIHRoaXMuaW1tdW5lVW5pdHMgPSBbXTtcbiAgICB0aGlzLmZsaWdodHMgPSBbXTtcbiAgICB0aGlzLmJ1cnN0cyA9IFtdO1xuICAgIHRoaXMucGFydGljbGVzID0gW107XG4gICAgdGhpcy5mbG9hdGluZ1RhZ3MgPSBbXTtcbiAgfVxuXG4gIHByaXZhdGUgY29tcHV0ZUxheW91dCgpOiB2b2lkIHtcbiAgICBjb25zdCB0b3BTYWZlID0gdGhpcy52aWV3VyA8IDc2MCA/IDc0IDogODQ7XG4gICAgY29uc3QgYm90dG9tU2FmZSA9IDQ0O1xuICAgIGNvbnN0IHNpZGVTYWZlID0gTWF0aC5tYXgoMjgsIHRoaXMudmlld1cgKiAwLjA1KTtcblxuICAgIGNvbnN0IHVzYWJsZVcgPSBNYXRoLm1heCgyNjAsIHRoaXMudmlld1cgLSBzaWRlU2FmZSAqIDIpO1xuICAgIGNvbnN0IHVzYWJsZUggPSBNYXRoLm1heCgxODAsIHRoaXMudmlld0ggLSB0b3BTYWZlIC0gYm90dG9tU2FmZSk7XG5cbiAgICB0aGlzLmZpZWxkQ2VudGVyWCA9IHRoaXMudmlld1cgKiAwLjU7XG4gICAgdGhpcy5maWVsZENlbnRlclkgPSB0b3BTYWZlICsgdXNhYmxlSCAqIDAuNTtcbiAgICB0aGlzLmZpZWxkSGFsZlcgPSB1c2FibGVXICogMC40ODtcbiAgICB0aGlzLmZpZWxkSGFsZkggPSB1c2FibGVIICogMC40NztcblxuICAgIGNvbnN0IG1pbkNlbGxHYXAgPSBNYXRoLm1pbih1c2FibGVXIC8gNS40LCB1c2FibGVIIC8gNC40KTtcbiAgICB0aGlzLmJhc2VDZWxsUmFkaXVzID0gUGhhc2VyLk1hdGguQ2xhbXAobWluQ2VsbEdhcCAqIDAuMzQsIDIxLCAzOCk7XG4gIH1cblxuICBwcml2YXRlIGFwcGx5UmVzaXplKCk6IHZvaWQge1xuICAgIHRoaXMuY29tcHV0ZUxheW91dCgpO1xuICAgIGlmICh0aGlzLmJnVGlsZSkge1xuICAgICAgdGhpcy5iZ1RpbGUuc2V0U2l6ZSh0aGlzLnZpZXdXLCB0aGlzLnZpZXdIKTtcbiAgICB9XG5cbiAgICBmb3IgKGNvbnN0IGNlbGwgb2YgdGhpcy5jZWxscykge1xuICAgICAgY2VsbC54ID0gdGhpcy5maWVsZENlbnRlclggKyBjZWxsLm5vcm1YICogdGhpcy5maWVsZEhhbGZXO1xuICAgICAgY2VsbC55ID0gdGhpcy5maWVsZENlbnRlclkgKyBjZWxsLm5vcm1ZICogdGhpcy5maWVsZEhhbGZIO1xuICAgICAgY2VsbC5yYWRpdXMgPSB0aGlzLmJhc2VDZWxsUmFkaXVzO1xuICAgICAgY2VsbC5zcHJpdGUuc2V0UG9zaXRpb24oY2VsbC54LCBjZWxsLnkpO1xuICAgICAgdGhpcy51cGRhdGVDZWxsU3ByaXRlU2NhbGUoY2VsbCk7XG4gICAgICB0aGlzLnBvc2l0aW9uRmxhZ0FudGlib2RpZXMoY2VsbCk7XG4gICAgfVxuXG4gICAgZm9yIChjb25zdCB1bml0IG9mIHRoaXMuaW1tdW5lVW5pdHMpIHtcbiAgICAgIHVuaXQueCA9IFBoYXNlci5NYXRoLkNsYW1wKHVuaXQueCwgMjQsIHRoaXMudmlld1cgLSAyNCk7XG4gICAgICB1bml0LnkgPSBQaGFzZXIuTWF0aC5DbGFtcCh1bml0LnksIDcwLCB0aGlzLnZpZXdIIC0gMjQpO1xuICAgICAgdW5pdC5wYXRyb2xYID0gUGhhc2VyLk1hdGguQ2xhbXAodW5pdC5wYXRyb2xYLCA0MCwgdGhpcy52aWV3VyAtIDQwKTtcbiAgICAgIHVuaXQucGF0cm9sWSA9IFBoYXNlci5NYXRoLkNsYW1wKHVuaXQucGF0cm9sWSwgODAsIHRoaXMudmlld0ggLSA0MCk7XG4gICAgICB0aGlzLnVwZGF0ZUltbXVuZVNwcml0ZVNjYWxlKHVuaXQpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgc3Bhd25UaXNzdWVNYXRyaXgoKTogdm9pZCB7XG4gICAgY29uc3QgY29vcmRzID0gYnVpbGRDZWxsTWF0cml4Q29vcmRzKCk7XG4gICAgdGhpcy5jZWxscyA9IGNvb3Jkcy5tYXAoKHB0LCBpZHgpID0+IHtcbiAgICAgIGNvbnN0IHggPSB0aGlzLmZpZWxkQ2VudGVyWCArIHB0Lm5vcm1YICogdGhpcy5maWVsZEhhbGZXO1xuICAgICAgY29uc3QgeSA9IHRoaXMuZmllbGRDZW50ZXJZICsgcHQubm9ybVkgKiB0aGlzLmZpZWxkSGFsZkg7XG4gICAgICBjb25zdCBzcHJpdGUgPSB0aGlzLmFkZC5pbWFnZSh4LCB5LCAnY2VsbF9ub3JtYWwnKS5zZXREZXB0aCg2KTtcbiAgICAgIGNvbnN0IGNlbGw6IFRpc3N1ZUNlbGwgPSB7XG4gICAgICAgIGlkOiBpZHgsXG4gICAgICAgIG5vcm1YOiBwdC5ub3JtWCxcbiAgICAgICAgbm9ybVk6IHB0Lm5vcm1ZLFxuICAgICAgICB4LFxuICAgICAgICB5LFxuICAgICAgICByYWRpdXM6IHRoaXMuYmFzZUNlbGxSYWRpdXMsXG4gICAgICAgIHN0YXR1czogJ2hlYWx0aHknLFxuICAgICAgICBwaGFzZTogaWR4ICogMC43MyxcbiAgICAgICAgYWxlcnRUaW1lcjogMCxcbiAgICAgICAgYWxlcnREdXJhdGlvbjogMS40LFxuICAgICAgICB3aWxsU2VsZkRlc3RydWN0OiBmYWxzZSxcbiAgICAgICAgbWFza0Nvb2xkb3duOiAwLFxuICAgICAgICByZWFybVRpbWVyOiAwLFxuICAgICAgICBtYXhGbGFnczogMSxcbiAgICAgICAgZmxhZ3M6IFtdLFxuICAgICAgICBocDogMTAwLFxuICAgICAgICBtYXhIcDogMTAwLFxuICAgICAgICBwdWxzZTogMCxcbiAgICAgICAgc3ByaXRlLFxuICAgICAgfTtcbiAgICAgIHRoaXMudXBkYXRlQ2VsbFNwcml0ZVNjYWxlKGNlbGwpO1xuICAgICAgcmV0dXJuIGNlbGw7XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIHNwYXduSW1tdW5lUGF0cm9sKCk6IHZvaWQge1xuICAgIHRoaXMuaW1tdW5lVW5pdHMgPSBbXTtcbiAgICBsZXQgaWQgPSAwO1xuICAgIGNvbnN0IHRvdGFsID0gR0FNRV9SVUxFUy50Q2VsbENvdW50ICsgR0FNRV9SVUxFUy5ua0NlbGxDb3VudDtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IHRvdGFsOyBpKyspIHtcbiAgICAgIGNvbnN0IGtpbmQgPSBpIDwgR0FNRV9SVUxFUy50Q2VsbENvdW50ID8gJ3RjZWxsJyA6ICduayc7XG4gICAgICBjb25zdCBhbmdsZSA9IChpIC8gdG90YWwpICogTWF0aC5QSSAqIDI7XG4gICAgICBjb25zdCByeCA9IHRoaXMuZmllbGRIYWxmVyAqIDAuNjg7XG4gICAgICBjb25zdCByeSA9IHRoaXMuZmllbGRIYWxmSCAqIDAuNjg7XG4gICAgICBjb25zdCB4ID0gdGhpcy5maWVsZENlbnRlclggKyBNYXRoLmNvcyhhbmdsZSkgKiByeDtcbiAgICAgIGNvbnN0IHkgPSB0aGlzLmZpZWxkQ2VudGVyWSArIE1hdGguc2luKGFuZ2xlKSAqIHJ5O1xuICAgICAgY29uc3Qgc3ByaXRlID0gdGhpcy5hZGRcbiAgICAgICAgLmltYWdlKHgsIHksIGtpbmQgPT09ICd0Y2VsbCcgPyAnY2VsbF90Y2VsbCcgOiAnY2VsbF9uaycpXG4gICAgICAgIC5zZXREZXB0aChraW5kID09PSAndGNlbGwnID8gMTIgOiAxMSk7XG5cbiAgICAgIGNvbnN0IHVuaXQ6IEltbXVuZVVuaXQgPSB7XG4gICAgICAgIGlkOiBpZCsrLFxuICAgICAgICBraW5kLFxuICAgICAgICB4LFxuICAgICAgICB5LFxuICAgICAgICB2eDogTWF0aC5jb3MoYW5nbGUgKyBNYXRoLlBJIC8gMikgKiA2MCxcbiAgICAgICAgdnk6IE1hdGguc2luKGFuZ2xlICsgTWF0aC5QSSAvIDIpICogNjAsXG4gICAgICAgIGFuZ2xlOiBhbmdsZSArIE1hdGguUEkgLyAyLFxuICAgICAgICBzcGVlZDoga2luZCA9PT0gJ3RjZWxsJyA/IDEzMiA6IDE1NSxcbiAgICAgICAgc2lsZW5jZWQ6IGZhbHNlLFxuICAgICAgICBzaWxlbmNlUHVsc2U6IGkgKiAxLjEsXG4gICAgICAgIHRhcmdldENlbGxJZDogbnVsbCxcbiAgICAgICAgYXR0YWNrQ29vbGRvd246IDAsXG4gICAgICAgIHBhdHJvbFg6IHRoaXMuZmllbGRDZW50ZXJYICsgTWF0aC5jb3MoYW5nbGUgKyAxLjIpICogcnggKiAwLjg1LFxuICAgICAgICBwYXRyb2xZOiB0aGlzLmZpZWxkQ2VudGVyWSArIE1hdGguc2luKGFuZ2xlICsgMS4yKSAqIHJ5ICogMC44NSxcbiAgICAgICAgc3ByaXRlLFxuICAgICAgfTtcbiAgICAgIHRoaXMudXBkYXRlSW1tdW5lU3ByaXRlU2NhbGUodW5pdCk7XG4gICAgICB0aGlzLmltbXVuZVVuaXRzLnB1c2godW5pdCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBzZXR1cFRpdGxlRGVtbygpOiB2b2lkIHtcbiAgICAvLyBLZWVwIHRoZSBsaXZlIHdvcmxkIGludGVyZXN0aW5nIGJlaGluZCB0aGUgdGl0bGUgb3ZlcmxheVxuICAgIGlmICh0aGlzLmNlbGxzLmxlbmd0aCA+IDkpIHtcbiAgICAgIGNvbnN0IGRlbW8gPSB0aGlzLmNlbGxzWzZdO1xuICAgICAgdGhpcy5tdXRhdGVUb1R1bW9yKGRlbW8sIDEsIHRydWUpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlQ2VsbFNwcml0ZVNjYWxlKGNlbGw6IFRpc3N1ZUNlbGwpOiB2b2lkIHtcbiAgICBjb25zdCB0YXJnZXREaWFtZXRlciA9IGNlbGwucmFkaXVzICogKGNlbGwuc3RhdHVzID09PSAnaGVhbHRoeScgPyAyLjA1IDogMi4zOCk7XG4gICAgY29uc3QgYmFzZVNjYWxlID0gdGFyZ2V0RGlhbWV0ZXIgLyAyNTY7XG4gICAgY29uc3QgYnJlYXRoID0gMSArIE1hdGguc2luKHRoaXMudG90YWxUaW1lICogMi4yICsgY2VsbC5waGFzZSkgKiAwLjAzMiArIGNlbGwucHVsc2UgKiAwLjE0O1xuICAgIGNlbGwuc3ByaXRlLnNldFNjYWxlKGJhc2VTY2FsZSAqIGJyZWF0aCk7XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZUltbXVuZVNwcml0ZVNjYWxlKHVuaXQ6IEltbXVuZVVuaXQpOiB2b2lkIHtcbiAgICBjb25zdCB0YXJnZXRTaXplID0gdGhpcy5iYXNlQ2VsbFJhZGl1cyAqICh1bml0LmtpbmQgPT09ICd0Y2VsbCcgPyAxLjI4IDogMS4xNCk7XG4gICAgdW5pdC5zcHJpdGUuc2V0U2NhbGUodGFyZ2V0U2l6ZSAvIDI1Nik7XG4gIH1cblxuICAvLyBQdWJsaWMgQVBJIGludm9rZWQgYnkgVUkgJiB3aW5kb3cuZ2FtZVxuICBzdGFydEdhbWUoKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpbz8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICB0aGlzLmF1ZGlvPy5wbGF5VWkoKTtcbiAgICB0aGlzLmJlZ2luTmV3UnVuKCk7XG4gIH1cblxuICByZXN0YXJ0R2FtZSgpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvPy51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgIHRoaXMuYXVkaW8/LnBsYXlVaSgpO1xuICAgIHRoaXMuYmVnaW5OZXdSdW4oKTtcbiAgfVxuXG4gIHNldFBhdXNlZChwOiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy5wYXVzZWQgPSBwO1xuICB9XG5cbiAgcHJpdmF0ZSBiZWdpbk5ld1J1bigpOiB2b2lkIHtcbiAgICB0aGlzLnNjcmVlbiA9ICdwbGF5aW5nJztcbiAgICB0aGlzLnBhdXNlZCA9IGZhbHNlO1xuICAgIHRoaXMud29uID0gZmFsc2U7XG4gICAgdGhpcy5zY3JhbWJsZUFjdGl2ZSA9IGZhbHNlO1xuICAgIHRoaXMuc2NyYW1ibGVUaW1lTGVmdCA9IEdBTUVfUlVMRVMuc2NyYW1ibGVEdXJhdGlvblNlYztcbiAgICB0aGlzLnN0YWJpbGl0eSA9IDEwMDtcbiAgICB0aGlzLmFuZ2lvZ2VuZXNpcyA9IDA7XG4gICAgdGhpcy5kYXlJbmRleCA9IDA7XG4gICAgdGhpcy5kYXlFbGFwc2VkID0gMDtcbiAgICB0aGlzLnNwYXduVGltZXIgPSAyLjY7XG4gICAgdGhpcy5zY29yZSA9IDA7XG4gICAgdGhpcy5wdXJnZWQgPSAwO1xuICAgIHRoaXMudW5tYXNrZWRDb3VudCA9IDA7XG4gICAgdGhpcy5oaXRzdG9wVGltZXIgPSAwO1xuICAgIHRoaXMuc2hha2VUaW1lciA9IDA7XG4gICAgdGhpcy5mb2N1c2VkQ2VsbElkID0gbnVsbDtcblxuICAgIC8vIENsZWFuIGFjdGl2ZSBmbGlnaHRzICYgZmxvYXRpbmcgdGFnc1xuICAgIGZvciAoY29uc3QgZiBvZiB0aGlzLmZsaWdodHMpIGYuc3ByaXRlLmRlc3Ryb3koKTtcbiAgICB0aGlzLmZsaWdodHMgPSBbXTtcbiAgICBmb3IgKGNvbnN0IHRhZyBvZiB0aGlzLmZsb2F0aW5nVGFncykgdGFnLnRleHQuZGVzdHJveSgpO1xuICAgIHRoaXMuZmxvYXRpbmdUYWdzID0gW107XG4gICAgdGhpcy5idXJzdHMgPSBbXTtcbiAgICB0aGlzLnBhcnRpY2xlcyA9IFtdO1xuXG4gICAgLy8gUmVzZXQgYWxsIHRpc3N1ZSBjZWxscyB0byBoZWFsdGh5XG4gICAgZm9yIChjb25zdCBjZWxsIG9mIHRoaXMuY2VsbHMpIHtcbiAgICAgIHRoaXMuY2xlYXJDZWxsRmxhZ3MoY2VsbCk7XG4gICAgICBjZWxsLnN0YXR1cyA9ICdoZWFsdGh5JztcbiAgICAgIGNlbGwuYWxlcnRUaW1lciA9IDA7XG4gICAgICBjZWxsLm1hc2tDb29sZG93biA9IDA7XG4gICAgICBjZWxsLnJlYXJtVGltZXIgPSAwO1xuICAgICAgY2VsbC5ocCA9IDEwMDtcbiAgICAgIGNlbGwucHVsc2UgPSAwO1xuICAgICAgY2VsbC5zcHJpdGUuc2V0VGV4dHVyZSgnY2VsbF9ub3JtYWwnKTtcbiAgICAgIGNlbGwuc3ByaXRlLmNsZWFyVGludCgpLnNldFRpbnRNb2RlKFBoYXNlci5UaW50TW9kZXMuTVVMVElQTFkpO1xuICAgICAgY2VsbC5zcHJpdGUuc2V0QWxwaGEoMC45Mik7XG4gICAgICB0aGlzLnVwZGF0ZUNlbGxTcHJpdGVTY2FsZShjZWxsKTtcbiAgICB9XG5cbiAgICAvLyBXYWtlIHVwIGFsbCBpbW11bmUgdW5pdHNcbiAgICBmb3IgKGNvbnN0IHVuaXQgb2YgdGhpcy5pbW11bmVVbml0cykge1xuICAgICAgdW5pdC5zaWxlbmNlZCA9IGZhbHNlO1xuICAgICAgdW5pdC50YXJnZXRDZWxsSWQgPSBudWxsO1xuICAgICAgdW5pdC5hdHRhY2tDb29sZG93biA9IDA7XG4gICAgICB1bml0LnNwcml0ZS5jbGVhclRpbnQoKS5zZXRUaW50TW9kZShQaGFzZXIuVGludE1vZGVzLk1VTFRJUExZKTtcbiAgICAgIHVuaXQuc3ByaXRlLnNldEFscGhhKDEpO1xuICAgIH1cblxuICAgIC8vIFRyaWdnZXIgaW1tZWRpYXRlIERheSAxIEROQSBFcnJvciBXYXZlIHNvIGdhbWVwbGF5IHN0YXJ0cyBicmlza2x5XG4gICAgdGhpcy5odWQ/LnNob3dCYW5uZXIoJ0RBWSAxIFx1MjAxNCBETkEgRVJST1IgV0FWRSBERVRFQ1RFRCcsICdhbWJlcicsIDIyMDApO1xuICAgIHRoaXMuYXVkaW8/LnBsYXlBbGVydCgpO1xuICAgIHRoaXMudHJpZ2dlckRuYVdhdmUoMiwgdHJ1ZSk7XG4gICAgdGhpcy5odWQ/LnN5bmModGhpcy5nZXRTbmFwc2hvdCgpKTtcbiAgfVxuXG4gIHByaXZhdGUgY3VycmVudFdhdmUoKTogV2F2ZUNvbmZpZyB7XG4gICAgcmV0dXJuIFdBVkVfQ09ORklHU1tNYXRoLm1pbih0aGlzLmRheUluZGV4LCBXQVZFX0NPTkZJR1MubGVuZ3RoIC0gMSldO1xuICB9XG5cbiAgcHJpdmF0ZSBjbGVhckNlbGxGbGFncyhjZWxsOiBUaXNzdWVDZWxsKTogdm9pZCB7XG4gICAgZm9yIChjb25zdCBmbGFnIG9mIGNlbGwuZmxhZ3MpIHtcbiAgICAgIGZsYWcuYW50aWJvZHlTcHJpdGU/LmRlc3Ryb3koKTtcbiAgICB9XG4gICAgY2VsbC5mbGFncyA9IFtdO1xuICB9XG5cbiAgcHJpdmF0ZSB0cmlnZ2VyRG5hQWxlcnQoY2VsbDogVGlzc3VlQ2VsbCwgZm9yY2VSb2d1ZSA9IGZhbHNlKTogdm9pZCB7XG4gICAgaWYgKGNlbGwuc3RhdHVzICE9PSAnaGVhbHRoeScpIHJldHVybjtcbiAgICBjZWxsLnN0YXR1cyA9ICdkbmFfYWxlcnQnO1xuICAgIGNlbGwuYWxlcnREdXJhdGlvbiA9IGZvcmNlUm9ndWUgPyAxLjE1IDogMS41O1xuICAgIGNlbGwuYWxlcnRUaW1lciA9IGNlbGwuYWxlcnREdXJhdGlvbjtcbiAgICAvLyB+MjQlIG9mIHJhbmRvbSBETkEgY29weWluZyBlcnJvcnMgc2VsZi1kZXN0cnVjdCB2aWEgYXBvcHRvc2lzIHVubGVzcyBmb3JjZWRcbiAgICBjZWxsLndpbGxTZWxmRGVzdHJ1Y3QgPSAhZm9yY2VSb2d1ZSAmJiBNYXRoLnJhbmRvbSgpIDwgMC4yNDtcbiAgICBjZWxsLnB1bHNlID0gMC43O1xuICAgIHRoaXMuc3Bhd25CdXJzdChjZWxsLngsIGNlbGwueSwgY2VsbC5yYWRpdXMgKiAxLjksIFBBTEVUVEUuYW1iZXIsIDIuNSk7XG4gIH1cblxuICBwcml2YXRlIG11dGF0ZVRvVHVtb3IoY2VsbDogVGlzc3VlQ2VsbCwgZmxhZ0NvdW50OiBudW1iZXIsIGltbWVkaWF0ZU1hc2sgPSBmYWxzZSk6IHZvaWQge1xuICAgIHRoaXMuY2xlYXJDZWxsRmxhZ3MoY2VsbCk7XG4gICAgY2VsbC5zdGF0dXMgPSBpbW1lZGlhdGVNYXNrID8gJ3JvZ3VlX21hc2tlZCcgOiAncm9ndWVfdW5tYXNrZWQnO1xuICAgIGNlbGwubWF4RmxhZ3MgPSBmbGFnQ291bnQ7XG4gICAgY2VsbC5ocCA9IDg1ICsgZmxhZ0NvdW50ICogMjA7XG4gICAgY2VsbC5tYXhIcCA9IGNlbGwuaHA7XG4gICAgY2VsbC5tYXNrQ29vbGRvd24gPSBpbW1lZGlhdGVNYXNrID8gMCA6IHRoaXMuY3VycmVudFdhdmUoKS5tYXNrRGVsYXlTZWM7XG4gICAgY2VsbC5yZWFybVRpbWVyID0gMDtcbiAgICBjZWxsLnB1bHNlID0gMS4wO1xuICAgIGNlbGwuc3ByaXRlLnNldFRleHR1cmUoJ2NlbGxfdHVtb3InKTtcbiAgICBjZWxsLnNwcml0ZS5zZXRBbHBoYSgxKTtcbiAgICB0aGlzLnVwZGF0ZUNlbGxTcHJpdGVTY2FsZShjZWxsKTtcblxuICAgIGlmIChpbW1lZGlhdGVNYXNrKSB7XG4gICAgICB0aGlzLmRlcGxveUNoZWNrcG9pbnRGbGFncyhjZWxsLCBmbGFnQ291bnQpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZGVwbG95Q2hlY2twb2ludEZsYWdzKGNlbGw6IFRpc3N1ZUNlbGwsIGNvdW50OiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLmNsZWFyQ2VsbEZsYWdzKGNlbGwpO1xuICAgIGNlbGwuc3RhdHVzID0gJ3JvZ3VlX21hc2tlZCc7XG4gICAgY29uc3QgYmFzZUFuZ2xlID0gTWF0aC5yYW5kb20oKSAqIE1hdGguUEkgKiAyO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgY291bnQ7IGkrKykge1xuICAgICAgY2VsbC5mbGFncy5wdXNoKHtcbiAgICAgICAgYW5nbGU6IGJhc2VBbmdsZSArIChpIC8gY291bnQpICogTWF0aC5QSSAqIDIsXG4gICAgICAgIGJsb2NrZWQ6IGZhbHNlLFxuICAgICAgICBibG9ja0FuaW06IDAsXG4gICAgICB9KTtcbiAgICB9XG4gICAgdGhpcy5zcGF3bkJ1cnN0KGNlbGwueCwgY2VsbC55LCBjZWxsLnJhZGl1cyAqIDIuMiwgUEFMRVRURS5jb3JhbCwgMyk7XG4gICAgaWYgKHRoaXMuc2NyZWVuID09PSAncGxheWluZycpIHtcbiAgICAgIHRoaXMuYXVkaW8/LnBsYXlNYXNrKCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSB0cmlnZ2VyRG5hV2F2ZShjb3VudDogbnVtYmVyLCBmb3JjZUF0TGVhc3RPbmVNYXNrZWQgPSBmYWxzZSk6IHZvaWQge1xuICAgIGNvbnN0IGhlYWx0aHkgPSB0aGlzLmNlbGxzLmZpbHRlcigoYykgPT4gYy5zdGF0dXMgPT09ICdoZWFsdGh5Jyk7XG4gICAgUGhhc2VyLlV0aWxzLkFycmF5LlNodWZmbGUoaGVhbHRoeSk7XG4gICAgY29uc3Qgd2F2ZSA9IHRoaXMuY3VycmVudFdhdmUoKTtcbiAgICBjb25zdCBzcGF3bk51bSA9IE1hdGgubWluKGNvdW50LCBoZWFsdGh5Lmxlbmd0aCk7XG5cbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IHNwYXduTnVtOyBpKyspIHtcbiAgICAgIGNvbnN0IGNlbGwgPSBoZWFsdGh5W2ldO1xuICAgICAgaWYgKGkgPT09IDAgJiYgZm9yY2VBdExlYXN0T25lTWFza2VkKSB7XG4gICAgICAgIHRoaXMubXV0YXRlVG9UdW1vcihjZWxsLCB3YXZlLm1heEZsYWdzLCB0cnVlKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMudHJpZ2dlckRuYUFsZXJ0KGNlbGwsIGkgPCAyKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGhhbmRsZVBsYXlmaWVsZENsaWNrKHB4OiBudW1iZXIsIHB5OiBudW1iZXIpOiB2b2lkIHtcbiAgICAvLyAxLiBDaGVjayBtYXNrZWQgdHVtb3IgY2VsbHMgb3IgdGhlaXIgY2hlY2twb2ludCBmbGFncyBmaXJzdCAoZ2VuZXJvdXMgPj0gNDRweCB0YXAgcmFkaXVzKVxuICAgIGxldCBiZXN0Q2VsbDogVGlzc3VlQ2VsbCB8IG51bGwgPSBudWxsO1xuICAgIGxldCBiZXN0RGlzdCA9IEluZmluaXR5O1xuXG4gICAgZm9yIChjb25zdCBjZWxsIG9mIHRoaXMuY2VsbHMpIHtcbiAgICAgIGlmIChjZWxsLnN0YXR1cyAhPT0gJ3JvZ3VlX21hc2tlZCcpIGNvbnRpbnVlO1xuICAgICAgY29uc3QgaGl0UiA9IE1hdGgubWF4KGNlbGwucmFkaXVzICogMS43NSwgNDgpO1xuICAgICAgY29uc3QgZCA9IFBoYXNlci5NYXRoLkRpc3RhbmNlLkJldHdlZW4ocHgsIHB5LCBjZWxsLngsIGNlbGwueSk7XG4gICAgICBpZiAoZCA8PSBoaXRSICYmIGQgPCBiZXN0RGlzdCkge1xuICAgICAgICBiZXN0RGlzdCA9IGQ7XG4gICAgICAgIGJlc3RDZWxsID0gY2VsbDtcbiAgICAgIH1cbiAgICB9XG5cbiAgICBpZiAoYmVzdENlbGwpIHtcbiAgICAgIHRoaXMuYXBwbHlJbW11bm90aGVyYXB5QmxvY2thZGUoYmVzdENlbGwsIHB4LCBweSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgLy8gMi4gSWYgcGxheWVyIGNsaWNrcyBhbiB1bm1hc2tlZCByb2d1ZSBjZWxsLCByYWxseSBuZWFyZXN0IGFjdGl2ZSBULUNlbGwgdG8gcHJpb3JpdGl6ZSBpdFxuICAgIGZvciAoY29uc3QgY2VsbCBvZiB0aGlzLmNlbGxzKSB7XG4gICAgICBpZiAoY2VsbC5zdGF0dXMgIT09ICdyb2d1ZV91bm1hc2tlZCcpIGNvbnRpbnVlO1xuICAgICAgY29uc3QgaGl0UiA9IE1hdGgubWF4KGNlbGwucmFkaXVzICogMS41LCA0NCk7XG4gICAgICBpZiAoUGhhc2VyLk1hdGguRGlzdGFuY2UuQmV0d2VlbihweCwgcHksIGNlbGwueCwgY2VsbC55KSA8PSBoaXRSKSB7XG4gICAgICAgIHRoaXMucmFsbHlJbW11bmVUbyhjZWxsKTtcbiAgICAgICAgdGhpcy5zcGF3bkJ1cnN0KGNlbGwueCwgY2VsbC55LCBjZWxsLnJhZGl1cyAqIDEuOCwgUEFMRVRURS5jeWFuLCAyKTtcbiAgICAgICAgdGhpcy5hdWRpbz8ucGxheVVpKCk7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyAzLiBTdWJ0bGUgc2Nhbm5lciByaXBwbGUgb24gZW1wdHkgbWF0cml4IGNsaWNrXG4gICAgdGhpcy5zcGF3bkJ1cnN0KHB4LCBweSwgMzAsIFBBTEVUVEUuY3lhbiwgMS41KTtcbiAgfVxuXG4gIHByaXZhdGUgYXBwbHlJbW11bm90aGVyYXB5QmxvY2thZGUoY2VsbDogVGlzc3VlQ2VsbCwgb3JpZ2luWD86IG51bWJlciwgb3JpZ2luWT86IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGZsYWdJbmRleCA9IGNlbGwuZmxhZ3MuZmluZEluZGV4KChmKSA9PiAhZi5ibG9ja2VkKTtcbiAgICBpZiAoZmxhZ0luZGV4ID09PSAtMSkgcmV0dXJuO1xuXG4gICAgY29uc3QgZmxhZyA9IGNlbGwuZmxhZ3NbZmxhZ0luZGV4XTtcbiAgICBmbGFnLmJsb2NrZWQgPSB0cnVlO1xuICAgIGZsYWcuYmxvY2tBbmltID0gMC4wMTtcblxuICAgIGNvbnN0IHN0YXJ0WCA9IG9yaWdpblggPz8gdGhpcy5maWVsZENlbnRlclg7XG4gICAgY29uc3Qgc3RhcnRZID0gb3JpZ2luWSA/PyB0aGlzLnZpZXdIIC0gMjA7XG5cbiAgICAvLyBWaXN1YWwgYW50aWJvZHkgZG9ja2luZyBzcHJpdGVcbiAgICBjb25zdCBhYlNwcml0ZSA9IHRoaXMuYWRkLmltYWdlKHN0YXJ0WCwgc3RhcnRZLCAnYmxvY2thZGUnKS5zZXREZXB0aCgxNSk7XG4gICAgY29uc3QgYWJTY2FsZSA9ICh0aGlzLmJhc2VDZWxsUmFkaXVzICogMC45MikgLyAyNTY7XG4gICAgYWJTcHJpdGUuc2V0U2NhbGUoYWJTY2FsZSk7XG4gICAgZmxhZy5hbnRpYm9keVNwcml0ZSA9IGFiU3ByaXRlO1xuXG4gICAgdGhpcy5mbGlnaHRzLnB1c2goe1xuICAgICAgc3RhcnRYLFxuICAgICAgc3RhcnRZLFxuICAgICAgdGFyZ2V0Q2VsbElkOiBjZWxsLmlkLFxuICAgICAgZmxhZ0luZGV4LFxuICAgICAgcHJvZ3Jlc3M6IDAsXG4gICAgICBzcHJpdGU6IGFiU3ByaXRlLFxuICAgIH0pO1xuXG4gICAgLy8gVGFjdGlsZSBmZWVkYmFjazogY3Jpc3AgbWVjaGFuaWNhbCBjbGljayArIGJyaWVmIDQ4bXMgY2FtZXJhIG1pY3JvLXBhdXNlICsgdmVjdG9yIGJ1cnN0XG4gICAgY29uc3QgYmxvY2tlZENvdW50ID0gY2VsbC5mbGFncy5maWx0ZXIoKGYpID0+IGYuYmxvY2tlZCkubGVuZ3RoO1xuICAgIGNvbnN0IGFsbEJsb2NrZWQgPSBibG9ja2VkQ291bnQgPj0gY2VsbC5mbGFncy5sZW5ndGg7XG5cbiAgICB0aGlzLmF1ZGlvPy5wbGF5Q2xpY2soYWxsQmxvY2tlZCA/IDEuMTIgOiAwLjk2ICsgYmxvY2tlZENvdW50ICogMC4wOCk7XG4gICAgdGhpcy5oaXRzdG9wVGltZXIgPSBHQU1FX1JVTEVTLmhpdHN0b3BTZWM7XG4gICAgdGhpcy5zaGFrZVRpbWVyID0gYWxsQmxvY2tlZCA/IDAuMTQgOiAwLjA4O1xuICAgIHRoaXMuc2hha2VJbnRlbnNpdHkgPSBhbGxCbG9ja2VkID8gNC4yIDogMi4yO1xuICAgIGNlbGwucHVsc2UgPSAxLjA7XG5cbiAgICBpZiAodHlwZW9mIG5hdmlnYXRvciAhPT0gJ3VuZGVmaW5lZCcgJiYgbmF2aWdhdG9yLnZpYnJhdGUpIHtcbiAgICAgIG5hdmlnYXRvci52aWJyYXRlKGFsbEJsb2NrZWQgPyAyMiA6IDEyKTtcbiAgICB9XG5cbiAgICBjb25zdCBmbGFnUG9zID0gdGhpcy5nZXRGbGFnV29ybGRQb3MoY2VsbCwgZmxhZyk7XG4gICAgdGhpcy5zcGF3bkJ1cnN0KGZsYWdQb3MueCwgZmxhZ1Bvcy55LCBjZWxsLnJhZGl1cyAqIDEuOSwgUEFMRVRURS5taW50LCAzKTtcbiAgICB0aGlzLnNwYXduUGFydGljbGVzKGZsYWdQb3MueCwgZmxhZ1Bvcy55LCBQQUxFVFRFLm1pbnQsIGFsbEJsb2NrZWQgPyAxNCA6IDcpO1xuXG4gICAgaWYgKGFsbEJsb2NrZWQpIHtcbiAgICAgIGNlbGwuc3RhdHVzID0gJ3JvZ3VlX3VubWFza2VkJztcbiAgICAgIGNlbGwucmVhcm1UaW1lciA9IHRoaXMuZGF5SW5kZXggPj0gMyA/IDcuNSA6IDEwLjU7XG4gICAgICB0aGlzLnVubWFza2VkQ291bnQrKztcbiAgICAgIHRoaXMuc2NvcmUgKz0gNTAgKiBjZWxsLmZsYWdzLmxlbmd0aDtcbiAgICAgIHRoaXMuc3Bhd25CdXJzdChjZWxsLngsIGNlbGwueSwgY2VsbC5yYWRpdXMgKiAzLjEsIFBBTEVUVEUuY3lhbiwgMy41KTtcbiAgICAgIHRoaXMuc3Bhd25GbG9hdGluZ1RhZyhjZWxsLngsIGNlbGwueSAtIGNlbGwucmFkaXVzICogMS4xLCAnVU5NQVNLRUQhJywgJyMyQ0VBQTMnKTtcbiAgICAgIHRoaXMud2FrZU5lYXJieVRDZWxscyhjZWxsKTtcbiAgICAgIHRoaXMucmFsbHlJbW11bmVUbyhjZWxsKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5zY29yZSArPSAyMDtcbiAgICAgIGNvbnN0IGxlZnQgPSBjZWxsLmZsYWdzLmxlbmd0aCAtIGJsb2NrZWRDb3VudDtcbiAgICAgIHRoaXMuc3Bhd25GbG9hdGluZ1RhZyhmbGFnUG9zLngsIGZsYWdQb3MueSAtIDE0LCBgQkxPQ0tFRCAoJHtsZWZ0fSBMRUZUKWAsICcjMzhCREY4Jyk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSB3YWtlTmVhcmJ5VENlbGxzKGNlbGw6IFRpc3N1ZUNlbGwpOiB2b2lkIHtcbiAgICBjb25zdCB3YWtlUmFkaXVzID0gdGhpcy5iYXNlQ2VsbFJhZGl1cyAqIDQuNTtcbiAgICBmb3IgKGNvbnN0IHVuaXQgb2YgdGhpcy5pbW11bmVVbml0cykge1xuICAgICAgaWYgKHVuaXQua2luZCAhPT0gJ3RjZWxsJykgY29udGludWU7XG4gICAgICBpZiAoUGhhc2VyLk1hdGguRGlzdGFuY2UuQmV0d2Vlbih1bml0LngsIHVuaXQueSwgY2VsbC54LCBjZWxsLnkpIDw9IHdha2VSYWRpdXMpIHtcbiAgICAgICAgdW5pdC5zaWxlbmNlZCA9IGZhbHNlO1xuICAgICAgICB1bml0LnRhcmdldENlbGxJZCA9IGNlbGwuaWQ7XG4gICAgICAgIHVuaXQuc3ByaXRlLmNsZWFyVGludCgpLnNldFRpbnRNb2RlKFBoYXNlci5UaW50TW9kZXMuTVVMVElQTFkpO1xuICAgICAgICB1bml0LnNwcml0ZS5zZXRBbHBoYSgxKTtcbiAgICAgICAgdGhpcy5zcGF3bkJ1cnN0KHVuaXQueCwgdW5pdC55LCAyOCwgUEFMRVRURS5taW50LCAyKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHJhbGx5SW1tdW5lVG8oY2VsbDogVGlzc3VlQ2VsbCk6IHZvaWQge1xuICAgIGxldCBhc3NpZ25lZCA9IDA7XG4gICAgY29uc3Qgc29ydGVkID0gWy4uLnRoaXMuaW1tdW5lVW5pdHNdXG4gICAgICAuZmlsdGVyKCh1KSA9PiAhdS5zaWxlbmNlZClcbiAgICAgIC5zb3J0KFxuICAgICAgICAoYSwgYikgPT5cbiAgICAgICAgICBQaGFzZXIuTWF0aC5EaXN0YW5jZS5CZXR3ZWVuKGEueCwgYS55LCBjZWxsLngsIGNlbGwueSkgLVxuICAgICAgICAgIFBoYXNlci5NYXRoLkRpc3RhbmNlLkJldHdlZW4oYi54LCBiLnksIGNlbGwueCwgY2VsbC55KSxcbiAgICAgICk7XG4gICAgZm9yIChjb25zdCB1IG9mIHNvcnRlZCkge1xuICAgICAgdS50YXJnZXRDZWxsSWQgPSBjZWxsLmlkO1xuICAgICAgYXNzaWduZWQrKztcbiAgICAgIGlmIChhc3NpZ25lZCA+PSAyKSBicmVhaztcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHB1cmdlQ2VsbChjZWxsOiBUaXNzdWVDZWxsLCBieUFwb3B0b3NpcyA9IGZhbHNlKTogdm9pZCB7XG4gICAgdGhpcy5jbGVhckNlbGxGbGFncyhjZWxsKTtcbiAgICBjZWxsLnN0YXR1cyA9ICdoZWFsdGh5JztcbiAgICBjZWxsLmhwID0gMTAwO1xuICAgIGNlbGwuYWxlcnRUaW1lciA9IDA7XG4gICAgY2VsbC5wdWxzZSA9IDAuOTtcbiAgICBjZWxsLnNwcml0ZS5zZXRUZXh0dXJlKCdjZWxsX25vcm1hbCcpO1xuICAgIGNlbGwuc3ByaXRlLmNsZWFyVGludCgpLnNldFRpbnRNb2RlKFBoYXNlci5UaW50TW9kZXMuTVVMVElQTFkpO1xuICAgIGNlbGwuc3ByaXRlLnNldEFscGhhKDAuOTIpO1xuICAgIHRoaXMudXBkYXRlQ2VsbFNwcml0ZVNjYWxlKGNlbGwpO1xuXG4gICAgdGhpcy5zcGF3bkJ1cnN0KGNlbGwueCwgY2VsbC55LCBjZWxsLnJhZGl1cyAqIDIuNSwgUEFMRVRURS5taW50LCAzKTtcbiAgICB0aGlzLnNwYXduUGFydGljbGVzKGNlbGwueCwgY2VsbC55LCBieUFwb3B0b3NpcyA/IFBBTEVUVEUuY3lhbiA6IFBBTEVUVEUuY29yYWxTb2Z0LCAxNCk7XG5cbiAgICBpZiAoYnlBcG9wdG9zaXMpIHtcbiAgICAgIHRoaXMuc3Bhd25GbG9hdGluZ1RhZyhjZWxsLngsIGNlbGwueSAtIGNlbGwucmFkaXVzLCAnRE5BIFJFUEFJUkVEJywgJyMzOEJERjgnKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICB0aGlzLmF1ZGlvPy5wbGF5UHVyZ2UoKTtcbiAgICB0aGlzLnB1cmdlZCsrO1xuICAgIGNvbnN0IHB0cyA9IDEyMCArIHRoaXMuZGF5SW5kZXggKiAyNTtcbiAgICB0aGlzLnNjb3JlICs9IHB0cztcbiAgICB0aGlzLnN0YWJpbGl0eSA9IE1hdGgubWluKDEwMCwgdGhpcy5zdGFiaWxpdHkgKyBHQU1FX1JVTEVTLnN0YWJpbGl0eVJlY292ZXJ5T25QdXJnZSk7XG4gICAgaWYgKCF0aGlzLnNjcmFtYmxlQWN0aXZlKSB7XG4gICAgICB0aGlzLmFuZ2lvZ2VuZXNpcyA9IE1hdGgubWF4KDAsIHRoaXMuYW5naW9nZW5lc2lzIC0gR0FNRV9SVUxFUy5hbmdpb1JlbGllZk9uUHVyZ2UpO1xuICAgIH1cbiAgICB0aGlzLnNwYXduRmxvYXRpbmdUYWcoY2VsbC54LCBjZWxsLnkgLSBjZWxsLnJhZGl1cywgYCske3B0c30gUFVSR0VEYCwgJyMyQ0VBQTMnKTtcblxuICAgIC8vIENsZWFyIHRhcmdldCByZWZlcmVuY2VzXG4gICAgZm9yIChjb25zdCB1IG9mIHRoaXMuaW1tdW5lVW5pdHMpIHtcbiAgICAgIGlmICh1LnRhcmdldENlbGxJZCA9PT0gY2VsbC5pZCkge1xuICAgICAgICB1LnRhcmdldENlbGxJZCA9IG51bGw7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBlbnRlclNjcmFtYmxlKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmFtYmxlQWN0aXZlKSByZXR1cm47XG4gICAgdGhpcy5zY3JhbWJsZUFjdGl2ZSA9IHRydWU7XG4gICAgdGhpcy5hbmdpb2dlbmVzaXMgPSAxMDA7XG4gICAgdGhpcy5zY3JhbWJsZVRpbWVMZWZ0ID0gR0FNRV9SVUxFUy5zY3JhbWJsZUR1cmF0aW9uU2VjO1xuICAgIHRoaXMuYXVkaW8/LnBsYXlTY3JhbWJsZSgpO1xuICAgIHRoaXMuc2hha2VUaW1lciA9IDAuMztcbiAgICB0aGlzLnNoYWtlSW50ZW5zaXR5ID0gNjtcbiAgICB0aGlzLmh1ZD8uc2hvd0Jhbm5lcignQU5HSU9HRU5FU0lTIEJSRUFDSCBcdTIwMTQgUFVSR0UgQUxMIFJPR1VFIENMVVNURVJTIScsICdkYW5nZXInLCAzNDAwKTtcblxuICAgIC8vIEVuc3VyZSBhdCBsZWFzdCAyIG1hc2tlZCB0dW1vcnMgZXhpc3QgZm9yIGEgdGVuc2Ugc2NyYW1ibGUgZmluYWxlXG4gICAgY29uc3QgYWN0aXZlVHVtb3JzID0gdGhpcy5jZWxscy5maWx0ZXIoXG4gICAgICAoYykgPT4gYy5zdGF0dXMgPT09ICdyb2d1ZV9tYXNrZWQnIHx8IGMuc3RhdHVzID09PSAncm9ndWVfdW5tYXNrZWQnLFxuICAgICk7XG4gICAgaWYgKGFjdGl2ZVR1bW9ycy5sZW5ndGggPCAyKSB7XG4gICAgICBjb25zdCBoZWFsdGh5ID0gdGhpcy5jZWxscy5maWx0ZXIoKGMpID0+IGMuc3RhdHVzID09PSAnaGVhbHRoeScpO1xuICAgICAgUGhhc2VyLlV0aWxzLkFycmF5LlNodWZmbGUoaGVhbHRoeSk7XG4gICAgICBjb25zdCBuZWVkZWQgPSBNYXRoLm1pbigyIC0gYWN0aXZlVHVtb3JzLmxlbmd0aCwgaGVhbHRoeS5sZW5ndGgpO1xuICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBuZWVkZWQ7IGkrKykge1xuICAgICAgICB0aGlzLm11dGF0ZVRvVHVtb3IoaGVhbHRoeVtpXSwgTWF0aC5taW4oMywgdGhpcy5jdXJyZW50V2F2ZSgpLm1heEZsYWdzKSwgdHJ1ZSk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBmaW5pc2hHYW1lKHdvbjogYm9vbGVhbik6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ2dhbWVvdmVyJykgcmV0dXJuO1xuICAgIHRoaXMuc2NyZWVuID0gJ2dhbWVvdmVyJztcbiAgICB0aGlzLndvbiA9IHdvbjtcbiAgICBpZiAod29uKSB7XG4gICAgICB0aGlzLnNjb3JlICs9IE1hdGgucm91bmQodGhpcy5zdGFiaWxpdHkgKiA1KTtcbiAgICAgIHRoaXMuYXVkaW8/LnBsYXlWaWN0b3J5KCk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuYXVkaW8/LnBsYXlEZWZlYXQoKTtcbiAgICB9XG4gICAgdGhpcy5odWQ/LnN5bmModGhpcy5nZXRTbmFwc2hvdCgpKTtcbiAgfVxuXG4gIHByaXZhdGUgc3Bhd25CdXJzdCh4OiBudW1iZXIsIHk6IG51bWJlciwgbWF4UmFkaXVzOiBudW1iZXIsIGNvbG9yOiBudW1iZXIsIGxpbmVXaWR0aCA9IDIuNSk6IHZvaWQge1xuICAgIHRoaXMuYnVyc3RzLnB1c2goe1xuICAgICAgeCxcbiAgICAgIHksXG4gICAgICByYWRpdXM6IDgsXG4gICAgICBtYXhSYWRpdXMsXG4gICAgICBjb2xvcixcbiAgICAgIGFscGhhOiAwLjk1LFxuICAgICAgbGluZVdpZHRoLFxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBzcGF3blBhcnRpY2xlcyh4OiBudW1iZXIsIHk6IG51bWJlciwgY29sb3I6IG51bWJlciwgY291bnQ6IG51bWJlcik6IHZvaWQge1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgY291bnQ7IGkrKykge1xuICAgICAgY29uc3QgYW5nID0gKGkgLyBjb3VudCkgKiBNYXRoLlBJICogMiArIChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDAuNDtcbiAgICAgIGNvbnN0IHNwZCA9IDQ1ICsgTWF0aC5yYW5kb20oKSAqIDExNTtcbiAgICAgIGNvbnN0IG1heExpZmUgPSAwLjM1ICsgTWF0aC5yYW5kb20oKSAqIDAuMztcbiAgICAgIHRoaXMucGFydGljbGVzLnB1c2goe1xuICAgICAgICB4LFxuICAgICAgICB5LFxuICAgICAgICB2eDogTWF0aC5jb3MoYW5nKSAqIHNwZCxcbiAgICAgICAgdnk6IE1hdGguc2luKGFuZykgKiBzcGQsXG4gICAgICAgIGxpZmU6IG1heExpZmUsXG4gICAgICAgIG1heExpZmUsXG4gICAgICAgIHNpemU6IDIuNSArIE1hdGgucmFuZG9tKCkgKiAzLFxuICAgICAgICBjb2xvcixcbiAgICAgIH0pO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgc3Bhd25GbG9hdGluZ1RhZyh4OiBudW1iZXIsIHk6IG51bWJlciwgbGFiZWw6IHN0cmluZywgY29sb3I6IHN0cmluZyk6IHZvaWQge1xuICAgIGNvbnN0IHRleHQgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoeCwgeSwgbGFiZWwsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ0NoYWtyYVBldGNoLCBzYW5zLXNlcmlmJyxcbiAgICAgICAgZm9udFNpemU6ICcxNHB4JyxcbiAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICAgIGNvbG9yLFxuICAgICAgICBzdHJva2U6ICcjMEExMTI4JyxcbiAgICAgICAgc3Ryb2tlVGhpY2tuZXNzOiA0LFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41KVxuICAgICAgLnNldERlcHRoKDI0KTtcblxuICAgIHRoaXMuZmxvYXRpbmdUYWdzLnB1c2goe1xuICAgICAgdGV4dCxcbiAgICAgIHZ5OiAtMzYsXG4gICAgICBsaWZlOiAwLjg1LFxuICAgICAgbWF4TGlmZTogMC44NSxcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgZ2V0RmxhZ1dvcmxkUG9zKGNlbGw6IFRpc3N1ZUNlbGwsIGZsYWc6IHsgYW5nbGU6IG51bWJlciB9KTogeyB4OiBudW1iZXI7IHk6IG51bWJlciB9IHtcbiAgICBjb25zdCBvcmJpdFIgPSBjZWxsLnJhZGl1cyAqIDEuMTg7XG4gICAgcmV0dXJuIHtcbiAgICAgIHg6IGNlbGwueCArIE1hdGguY29zKGZsYWcuYW5nbGUpICogb3JiaXRSLFxuICAgICAgeTogY2VsbC55ICsgTWF0aC5zaW4oZmxhZy5hbmdsZSkgKiBvcmJpdFIsXG4gICAgfTtcbiAgfVxuXG4gIHByaXZhdGUgcG9zaXRpb25GbGFnQW50aWJvZGllcyhjZWxsOiBUaXNzdWVDZWxsKTogdm9pZCB7XG4gICAgZm9yIChjb25zdCBmbGFnIG9mIGNlbGwuZmxhZ3MpIHtcbiAgICAgIGlmIChmbGFnLmFudGlib2R5U3ByaXRlICYmIGZsYWcuYmxvY2tBbmltID49IDEpIHtcbiAgICAgICAgY29uc3QgcG9zID0gdGhpcy5nZXRGbGFnV29ybGRQb3MoY2VsbCwgZmxhZyk7XG4gICAgICAgIGZsYWcuYW50aWJvZHlTcHJpdGUuc2V0UG9zaXRpb24ocG9zLngsIHBvcy55KTtcbiAgICAgICAgZmxhZy5hbnRpYm9keVNwcml0ZS5zZXRSb3RhdGlvbihmbGFnLmFuZ2xlICsgTWF0aC5QSSAqIDAuNSk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgLy8gRGV0ZXJtaW5pc3RpYyBzaW11bGF0aW9uIHN0ZXAgKGNhbGxlZCBmcm9tIHVwZGF0ZSgpIGFuZCB3aW5kb3cuZ2FtZS5zaW0oKSlcbiAgc3RlcFNpbXVsYXRpb24oZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGlmICh0aGlzLnBhdXNlZCkgcmV0dXJuO1xuICAgIGNvbnN0IGNsYW1wZWREdCA9IE1hdGgubWluKE1hdGgubWF4KGR0LCAwKSwgMC4wNSk7XG5cbiAgICB0aGlzLnBvbGxLZXlib2FyZEFuZEdhbWVwYWQoY2xhbXBlZER0KTtcblxuICAgIC8vIFN1YnRsZSBiYWNrZ3JvdW5kIGRyaWZ0IGV2ZW4gZHVyaW5nIGhpdHN0b3BcbiAgICBpZiAodGhpcy5iZ1RpbGUpIHtcbiAgICAgIHRoaXMuYmdUaWxlLnRpbGVQb3NpdGlvblggKz0gY2xhbXBlZER0ICogODtcbiAgICAgIHRoaXMuYmdUaWxlLnRpbGVQb3NpdGlvblkgKz0gY2xhbXBlZER0ICogNDtcbiAgICB9XG5cbiAgICBpZiAodGhpcy5oaXRzdG9wVGltZXIgPiAwKSB7XG4gICAgICB0aGlzLmhpdHN0b3BUaW1lciA9IE1hdGgubWF4KDAsIHRoaXMuaGl0c3RvcFRpbWVyIC0gY2xhbXBlZER0KTtcbiAgICAgIHRoaXMucmVuZGVyVmVjdG9yTGF5ZXJzKCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgdGhpcy50b3RhbFRpbWUgKz0gY2xhbXBlZER0O1xuXG4gICAgLy8gQ2FtZXJhIG1pY3JvLXNoYWtlXG4gICAgaWYgKHRoaXMuc2hha2VUaW1lciA+IDApIHtcbiAgICAgIHRoaXMuc2hha2VUaW1lciA9IE1hdGgubWF4KDAsIHRoaXMuc2hha2VUaW1lciAtIGNsYW1wZWREdCk7XG4gICAgICBjb25zdCBzeCA9IChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDIgKiB0aGlzLnNoYWtlSW50ZW5zaXR5O1xuICAgICAgY29uc3Qgc3kgPSAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiAyICogdGhpcy5zaGFrZUludGVuc2l0eTtcbiAgICAgIHRoaXMuY2FtZXJhcy5tYWluLnNldFNjcm9sbChzeCwgc3kpO1xuICAgIH0gZWxzZSBpZiAodGhpcy5jYW1lcmFzLm1haW4uc2Nyb2xsWCAhPT0gMCB8fCB0aGlzLmNhbWVyYXMubWFpbi5zY3JvbGxZICE9PSAwKSB7XG4gICAgICB0aGlzLmNhbWVyYXMubWFpbi5zZXRTY3JvbGwoMCwgMCk7XG4gICAgfVxuXG4gICAgdGhpcy51cGRhdGVBbnRpYm9keUZsaWdodHMoY2xhbXBlZER0KTtcbiAgICB0aGlzLnVwZGF0ZUVmZmVjdHMoY2xhbXBlZER0KTtcblxuICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnKSB7XG4gICAgICB0aGlzLnVwZGF0ZUdhbWVwbGF5KGNsYW1wZWREdCk7XG4gICAgfSBlbHNlIHtcbiAgICAgIC8vIEdlbnRsZSBhbWJpZW50IGFuaW1hdGlvbiBvbiB0aXRsZSAvIGVuZCBzY3JlZW5cbiAgICAgIGZvciAoY29uc3QgY2VsbCBvZiB0aGlzLmNlbGxzKSB7XG4gICAgICAgIGNlbGwucHVsc2UgPSBNYXRoLm1heCgwLCBjZWxsLnB1bHNlIC0gY2xhbXBlZER0ICogMi41KTtcbiAgICAgICAgZm9yIChjb25zdCBmIG9mIGNlbGwuZmxhZ3MpIHtcbiAgICAgICAgICBmLmFuZ2xlICs9IGNsYW1wZWREdCAqIDAuNTU7XG4gICAgICAgIH1cbiAgICAgICAgdGhpcy51cGRhdGVDZWxsU3ByaXRlU2NhbGUoY2VsbCk7XG4gICAgICAgIHRoaXMucG9zaXRpb25GbGFnQW50aWJvZGllcyhjZWxsKTtcbiAgICAgIH1cbiAgICAgIHRoaXMudXBkYXRlSW1tdW5lVW5pdHMoY2xhbXBlZER0LCB0cnVlKTtcbiAgICB9XG5cbiAgICB0aGlzLnJlbmRlclZlY3RvckxheWVycygpO1xuICAgIHRoaXMuaHVkPy5zeW5jKHRoaXMuZ2V0U25hcHNob3QoKSk7XG4gIH1cblxuICBwcml2YXRlIHBvbGxLZXlib2FyZEFuZEdhbWVwYWQoZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMuZ2FtZXBhZENvb2xkb3duID0gTWF0aC5tYXgoMCwgdGhpcy5nYW1lcGFkQ29vbGRvd24gLSBkdCk7XG5cbiAgICBpZiAodGhpcy5rZXlNdXRlICYmIFBoYXNlci5JbnB1dC5LZXlib2FyZC5KdXN0RG93bih0aGlzLmtleU11dGUpKSB7XG4gICAgICBjb25zdCBtdXRlZCA9IHRoaXMuYXVkaW8/LnRvZ2dsZU11dGUoKSA/PyBmYWxzZTtcbiAgICAgIHRoaXMuaHVkPy5zZXRNdXRlTGFiZWwobXV0ZWQpO1xuICAgIH1cblxuICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3RpdGxlJykge1xuICAgICAgaWYgKFxuICAgICAgICAodGhpcy5rZXlTcGFjZSAmJiBQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuSnVzdERvd24odGhpcy5rZXlTcGFjZSkpIHx8XG4gICAgICAgICh0aGlzLmtleUVudGVyICYmIFBoYXNlci5JbnB1dC5LZXlib2FyZC5KdXN0RG93bih0aGlzLmtleUVudGVyKSlcbiAgICAgICkge1xuICAgICAgICB0aGlzLnN0YXJ0R2FtZSgpO1xuICAgICAgfVxuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ2dhbWVvdmVyJykge1xuICAgICAgaWYgKFxuICAgICAgICAodGhpcy5rZXlSZXN0YXJ0ICYmIFBoYXNlci5JbnB1dC5LZXlib2FyZC5KdXN0RG93bih0aGlzLmtleVJlc3RhcnQpKSB8fFxuICAgICAgICAodGhpcy5rZXlTcGFjZSAmJiBQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuSnVzdERvd24odGhpcy5rZXlTcGFjZSkpIHx8XG4gICAgICAgICh0aGlzLmtleUVudGVyICYmIFBoYXNlci5JbnB1dC5LZXlib2FyZC5KdXN0RG93bih0aGlzLmtleUVudGVyKSlcbiAgICAgICkge1xuICAgICAgICB0aGlzLnJlc3RhcnRHYW1lKCk7XG4gICAgICB9XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgLy8gUGxheWluZyBzdGF0ZSBrZXlib2FyZCAmIGdhbWVwYWQgdGFyZ2V0aW5nXG4gICAgY29uc3QgbWFza2VkQ2VsbHMgPSB0aGlzLmNlbGxzLmZpbHRlcigoYykgPT4gYy5zdGF0dXMgPT09ICdyb2d1ZV9tYXNrZWQnKTtcbiAgICBpZiAodGhpcy5mb2N1c2VkQ2VsbElkICE9PSBudWxsICYmICFtYXNrZWRDZWxscy5zb21lKChjKSA9PiBjLmlkID09PSB0aGlzLmZvY3VzZWRDZWxsSWQpKSB7XG4gICAgICB0aGlzLmZvY3VzZWRDZWxsSWQgPSBtYXNrZWRDZWxsc1swXT8uaWQgPz8gbnVsbDtcbiAgICB9XG5cbiAgICBpZiAodGhpcy5rZXlUYWIgJiYgUGhhc2VyLklucHV0LktleWJvYXJkLkp1c3REb3duKHRoaXMua2V5VGFiKSAmJiBtYXNrZWRDZWxscy5sZW5ndGggPiAwKSB7XG4gICAgICBjb25zdCBpZHggPSBtYXNrZWRDZWxscy5maW5kSW5kZXgoKGMpID0+IGMuaWQgPT09IHRoaXMuZm9jdXNlZENlbGxJZCk7XG4gICAgICB0aGlzLmZvY3VzZWRDZWxsSWQgPSBtYXNrZWRDZWxsc1soaWR4ICsgMSkgJSBtYXNrZWRDZWxscy5sZW5ndGhdLmlkO1xuICAgIH1cblxuICAgIGNvbnN0IGZpcmVLZXkgPVxuICAgICAgKHRoaXMua2V5U3BhY2UgJiYgUGhhc2VyLklucHV0LktleWJvYXJkLkp1c3REb3duKHRoaXMua2V5U3BhY2UpKSB8fFxuICAgICAgKHRoaXMua2V5RW50ZXIgJiYgUGhhc2VyLklucHV0LktleWJvYXJkLkp1c3REb3duKHRoaXMua2V5RW50ZXIpKTtcblxuICAgIGxldCBwYWRGaXJlID0gZmFsc2U7XG4gICAgbGV0IHBhZE5leHQgPSBmYWxzZTtcbiAgICBpZiAodHlwZW9mIG5hdmlnYXRvciAhPT0gJ3VuZGVmaW5lZCcgJiYgbmF2aWdhdG9yLmdldEdhbWVwYWRzICYmIHRoaXMuZ2FtZXBhZENvb2xkb3duIDw9IDApIHtcbiAgICAgIGNvbnN0IHBhZHMgPSBuYXZpZ2F0b3IuZ2V0R2FtZXBhZHMoKTtcbiAgICAgIGZvciAoY29uc3QgcGFkIG9mIHBhZHMpIHtcbiAgICAgICAgaWYgKCFwYWQpIGNvbnRpbnVlO1xuICAgICAgICBpZiAocGFkLmJ1dHRvbnNbMF0/LnByZXNzZWQpIHBhZEZpcmUgPSB0cnVlO1xuICAgICAgICBpZiAocGFkLmJ1dHRvbnNbMTRdPy5wcmVzc2VkIHx8IHBhZC5idXR0b25zWzE1XT8ucHJlc3NlZCB8fCBNYXRoLmFicyhwYWQuYXhlc1swXSA/PyAwKSA+IDAuNikge1xuICAgICAgICAgIHBhZE5leHQgPSB0cnVlO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgICBpZiAocGFkRmlyZSB8fCBwYWROZXh0KSB0aGlzLmdhbWVwYWRDb29sZG93biA9IDAuMjI7XG4gICAgfVxuXG4gICAgaWYgKHBhZE5leHQgJiYgbWFza2VkQ2VsbHMubGVuZ3RoID4gMCkge1xuICAgICAgY29uc3QgaWR4ID0gbWFza2VkQ2VsbHMuZmluZEluZGV4KChjKSA9PiBjLmlkID09PSB0aGlzLmZvY3VzZWRDZWxsSWQpO1xuICAgICAgdGhpcy5mb2N1c2VkQ2VsbElkID0gbWFza2VkQ2VsbHNbKGlkeCArIDEpICUgbWFza2VkQ2VsbHMubGVuZ3RoXS5pZDtcbiAgICB9XG5cbiAgICBpZiAoKGZpcmVLZXkgfHwgcGFkRmlyZSkgJiYgbWFza2VkQ2VsbHMubGVuZ3RoID4gMCkge1xuICAgICAgY29uc3QgdGFyZ2V0ID1cbiAgICAgICAgbWFza2VkQ2VsbHMuZmluZCgoYykgPT4gYy5pZCA9PT0gdGhpcy5mb2N1c2VkQ2VsbElkKSA/PyBtYXNrZWRDZWxsc1swXTtcbiAgICAgIHRoaXMuZm9jdXNlZENlbGxJZCA9IHRhcmdldC5pZDtcbiAgICAgIHRoaXMuYXBwbHlJbW11bm90aGVyYXB5QmxvY2thZGUodGFyZ2V0LCB0aGlzLmZpZWxkQ2VudGVyWCwgdGhpcy52aWV3SCAtIDI0KTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZUdhbWVwbGF5KGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCB3YXZlID0gdGhpcy5jdXJyZW50V2F2ZSgpO1xuXG4gICAgLy8gVXBkYXRlIGNlbGxzXG4gICAgbGV0IG1hc2tlZENvdW50ID0gMDtcbiAgICBsZXQgdW5tYXNrZWRDb3VudCA9IDA7XG4gICAgbGV0IGFsZXJ0Q291bnQgPSAwO1xuXG4gICAgZm9yIChjb25zdCBjZWxsIG9mIHRoaXMuY2VsbHMpIHtcbiAgICAgIGNlbGwucHVsc2UgPSBNYXRoLm1heCgwLCBjZWxsLnB1bHNlIC0gZHQgKiAyLjUpO1xuXG4gICAgICBpZiAoY2VsbC5zdGF0dXMgPT09ICdkbmFfYWxlcnQnKSB7XG4gICAgICAgIGFsZXJ0Q291bnQrKztcbiAgICAgICAgY2VsbC5hbGVydFRpbWVyIC09IGR0O1xuICAgICAgICBpZiAoY2VsbC5hbGVydFRpbWVyIDw9IDApIHtcbiAgICAgICAgICBpZiAoY2VsbC53aWxsU2VsZkRlc3RydWN0KSB7XG4gICAgICAgICAgICB0aGlzLnB1cmdlQ2VsbChjZWxsLCB0cnVlKTtcbiAgICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgY29uc3QgZmxhZ0NvdW50ID0gTWF0aC5yYW5kb20oKSA8IDAuNjUgPyB3YXZlLm1heEZsYWdzIDogTWF0aC5tYXgoMSwgd2F2ZS5tYXhGbGFncyAtIDEpO1xuICAgICAgICAgICAgdGhpcy5tdXRhdGVUb1R1bW9yKGNlbGwsIGZsYWdDb3VudCwgZmFsc2UpO1xuICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgfSBlbHNlIGlmIChjZWxsLnN0YXR1cyA9PT0gJ3JvZ3VlX3VubWFza2VkJykge1xuICAgICAgICB1bm1hc2tlZENvdW50Kys7XG4gICAgICAgIGlmIChjZWxsLmZsYWdzLmxlbmd0aCA9PT0gMCkge1xuICAgICAgICAgIC8vIE5ld2x5IG11dGF0ZWQgdHVtb3Igd2FpdGluZyB0byByYWlzZSBpdHMgY2hlY2twb2ludCBmbGFnXG4gICAgICAgICAgY2VsbC5tYXNrQ29vbGRvd24gLT0gZHQ7XG4gICAgICAgICAgaWYgKGNlbGwubWFza0Nvb2xkb3duIDw9IDApIHtcbiAgICAgICAgICAgIHRoaXMuZGVwbG95Q2hlY2twb2ludEZsYWdzKGNlbGwsIGNlbGwubWF4RmxhZ3MpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSBlbHNlIGlmIChjZWxsLnJlYXJtVGltZXIgPiAwKSB7XG4gICAgICAgICAgLy8gRXZvbHZlZCB0dW1vcnMgaW4gbGF0ZXIgZGF5cyBjYW4gc2hlZCBhbnRpYm9kaWVzIGlmIGxlZnQgdW5wdXJnZWQgdG9vIGxvbmdcbiAgICAgICAgICBjZWxsLnJlYXJtVGltZXIgLT0gZHQ7XG4gICAgICAgICAgaWYgKGNlbGwucmVhcm1UaW1lciA8PSAwKSB7XG4gICAgICAgICAgICB0aGlzLmRlcGxveUNoZWNrcG9pbnRGbGFncyhjZWxsLCBNYXRoLm1heCgxLCBjZWxsLm1heEZsYWdzIC0gMSkpO1xuICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgfSBlbHNlIGlmIChjZWxsLnN0YXR1cyA9PT0gJ3JvZ3VlX21hc2tlZCcpIHtcbiAgICAgICAgbWFza2VkQ291bnQrKztcbiAgICAgICAgZm9yIChjb25zdCBmIG9mIGNlbGwuZmxhZ3MpIHtcbiAgICAgICAgICBmLmFuZ2xlICs9IGR0ICogKDAuNjUgKyB0aGlzLmRheUluZGV4ICogMC4wOCk7XG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgdGhpcy51cGRhdGVDZWxsU3ByaXRlU2NhbGUoY2VsbCk7XG4gICAgICB0aGlzLnBvc2l0aW9uRmxhZ0FudGlib2RpZXMoY2VsbCk7XG4gICAgfVxuXG4gICAgLy8gVXBkYXRlIHBhdHJvbGxpbmcgaW1tdW5lIGNlbGxzXG4gICAgdGhpcy51cGRhdGVJbW11bmVVbml0cyhkdCwgZmFsc2UpO1xuXG4gICAgLy8gU3RhYmlsaXR5ICYgQW5naW9nZW5lc2lzIHVwZGF0ZXNcbiAgICBjb25zdCBzdGFiaWxpdHlEcmFpbiA9XG4gICAgICBtYXNrZWRDb3VudCAqIEdBTUVfUlVMRVMuc3RhYmlsaXR5RHJhaW5QZXJNYXNrZWRQZXJTZWMgK1xuICAgICAgdW5tYXNrZWRDb3VudCAqIEdBTUVfUlVMRVMuc3RhYmlsaXR5RHJhaW5QZXJVbm1hc2tlZFBlclNlYztcbiAgICB0aGlzLnN0YWJpbGl0eSA9IE1hdGgubWF4KDAsIHRoaXMuc3RhYmlsaXR5IC0gc3RhYmlsaXR5RHJhaW4gKiBkdCk7XG5cbiAgICBpZiAodGhpcy5zdGFiaWxpdHkgPD0gMCkge1xuICAgICAgdGhpcy5maW5pc2hHYW1lKGZhbHNlKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBpZiAodGhpcy5zY3JhbWJsZUFjdGl2ZSkge1xuICAgICAgdGhpcy5zY3JhbWJsZVRpbWVMZWZ0IC09IGR0O1xuICAgICAgY29uc3QgcmVtYWluaW5nUm9ndWVzID0gbWFza2VkQ291bnQgKyB1bm1hc2tlZENvdW50ICsgYWxlcnRDb3VudDtcbiAgICAgIGlmIChyZW1haW5pbmdSb2d1ZXMgPT09IDApIHtcbiAgICAgICAgdGhpcy5maW5pc2hHYW1lKHRydWUpO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAodGhpcy5zY3JhbWJsZVRpbWVMZWZ0IDw9IDApIHtcbiAgICAgICAgdGhpcy5maW5pc2hHYW1lKGZhbHNlKTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgIH0gZWxzZSB7XG4gICAgICBpZiAobWFza2VkQ291bnQgPiAwKSB7XG4gICAgICAgIHRoaXMuYW5naW9nZW5lc2lzID0gTWF0aC5taW4oXG4gICAgICAgICAgMTAwLFxuICAgICAgICAgIHRoaXMuYW5naW9nZW5lc2lzICsgbWFza2VkQ291bnQgKiB3YXZlLmFuZ2lvUmF0ZVBlck1hc2tlZCAqIGR0LFxuICAgICAgICApO1xuICAgICAgfSBlbHNlIGlmICh1bm1hc2tlZENvdW50ID09PSAwKSB7XG4gICAgICAgIHRoaXMuYW5naW9nZW5lc2lzID0gTWF0aC5tYXgoXG4gICAgICAgICAgMCxcbiAgICAgICAgICB0aGlzLmFuZ2lvZ2VuZXNpcyAtIEdBTUVfUlVMRVMuYW5naW9EZWNheVdoZW5DbGVhclBlclNlYyAqIGR0LFxuICAgICAgICApO1xuICAgICAgfVxuXG4gICAgICBpZiAodGhpcy5hbmdpb2dlbmVzaXMgPj0gMTAwKSB7XG4gICAgICAgIHRoaXMuZW50ZXJTY3JhbWJsZSgpO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG5cbiAgICAgIC8vIERheSBwcm9ncmVzc2lvbiAmIEROQSBFcnJvciBXYXZlc1xuICAgICAgdGhpcy5kYXlFbGFwc2VkICs9IGR0O1xuICAgICAgdGhpcy5zcGF3blRpbWVyIC09IGR0O1xuXG4gICAgICBpZiAodGhpcy5zcGF3blRpbWVyIDw9IDApIHtcbiAgICAgICAgdGhpcy5zcGF3blRpbWVyID0gd2F2ZS5zcGF3bkludGVydmFsU2VjO1xuICAgICAgICBjb25zdCBhY3RpdmVDb3VudCA9IG1hc2tlZENvdW50ICsgdW5tYXNrZWRDb3VudCArIGFsZXJ0Q291bnQ7XG4gICAgICAgIGlmIChhY3RpdmVDb3VudCA8IDYpIHtcbiAgICAgICAgICB0aGlzLnRyaWdnZXJEbmFXYXZlKDEsIGZhbHNlKTtcbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICBpZiAodGhpcy5kYXlFbGFwc2VkID49IHdhdmUuZHVyYXRpb25TZWMpIHtcbiAgICAgICAgaWYgKHRoaXMuZGF5SW5kZXggPCBXQVZFX0NPTkZJR1MubGVuZ3RoIC0gMSkge1xuICAgICAgICAgIHRoaXMuZGF5SW5kZXgrKztcbiAgICAgICAgICB0aGlzLmRheUVsYXBzZWQgPSAwO1xuICAgICAgICAgIGNvbnN0IG5leHRXYXZlID0gdGhpcy5jdXJyZW50V2F2ZSgpO1xuICAgICAgICAgIHRoaXMuc3Bhd25UaW1lciA9IG5leHRXYXZlLnNwYXduSW50ZXJ2YWxTZWM7XG4gICAgICAgICAgdGhpcy5hdWRpbz8ucGxheUFsZXJ0KCk7XG4gICAgICAgICAgdGhpcy5odWQ/LnNob3dCYW5uZXIoXG4gICAgICAgICAgICBgREFZICR7bmV4dFdhdmUuZGF5fSBcdTIwMTQgRE5BIEVSUk9SIFdBVkUgKCR7bmV4dFdhdmUubWF4RmxhZ3N9LUZMQUcgU1RSQUlOKWAsXG4gICAgICAgICAgICAnYW1iZXInLFxuICAgICAgICAgICAgMjYwMCxcbiAgICAgICAgICApO1xuICAgICAgICAgIHRoaXMudHJpZ2dlckRuYVdhdmUobmV4dFdhdmUud2F2ZUJ1cnN0Q291bnQsIHRydWUpO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIC8vIEZpbmFsIGRheSB0aW1lciBlbGFwc2VkOiB3aW4gYXMgc29vbiBhcyBhbGwgcmVtYWluaW5nIHJvZ3VlIGNlbGxzIGFyZSBjbGVhcmVkIVxuICAgICAgICAgIGNvbnN0IHJlbWFpbmluZyA9IG1hc2tlZENvdW50ICsgdW5tYXNrZWRDb3VudCArIGFsZXJ0Q291bnQ7XG4gICAgICAgICAgaWYgKHJlbWFpbmluZyA9PT0gMCkge1xuICAgICAgICAgICAgdGhpcy5maW5pc2hHYW1lKHRydWUpO1xuICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlSW1tdW5lVW5pdHMoZHQ6IG51bWJlciwgYW1iaWVudE9ubHk6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICBjb25zdCB3YXZlID0gdGhpcy5jdXJyZW50V2F2ZSgpO1xuICAgIGNvbnN0IGx1bGxSYWRpdXMgPSB0aGlzLmJhc2VDZWxsUmFkaXVzICogd2F2ZS5sdWxsUmFkaXVzTXVsO1xuICAgIGNvbnN0IG1hc2tlZENlbGxzID0gdGhpcy5jZWxscy5maWx0ZXIoKGMpID0+IGMuc3RhdHVzID09PSAncm9ndWVfbWFza2VkJyk7XG4gICAgY29uc3QgdGFyZ2V0YWJsZUNlbGxzID0gdGhpcy5jZWxscy5maWx0ZXIoXG4gICAgICAoYykgPT5cbiAgICAgICAgYy5zdGF0dXMgPT09ICdyb2d1ZV91bm1hc2tlZCcgfHxcbiAgICAgICAgKGMuc3RhdHVzID09PSAnZG5hX2FsZXJ0JyAmJiBjLmFsZXJ0VGltZXIgPCBjLmFsZXJ0RHVyYXRpb24gKiAwLjcpLFxuICAgICk7XG5cbiAgICBmb3IgKGNvbnN0IHVuaXQgb2YgdGhpcy5pbW11bmVVbml0cykge1xuICAgICAgdW5pdC5hdHRhY2tDb29sZG93biA9IE1hdGgubWF4KDAsIHVuaXQuYXR0YWNrQ29vbGRvd24gLSBkdCk7XG4gICAgICB1bml0LnNpbGVuY2VQdWxzZSArPSBkdCAqIDIuNDtcblxuICAgICAgLy8gQ2hlY2sgaWYgVC1DZWxsIGlzIGx1bGxlZCB0byBzbGVlcCBieSBhIG5lYXJieSBtYXNrZWQgdHVtb3IncyBjaGVja3BvaW50IGZsYWdcbiAgICAgIGxldCBpc0x1bGxlZCA9IGZhbHNlO1xuICAgICAgaWYgKHVuaXQua2luZCA9PT0gJ3RjZWxsJykge1xuICAgICAgICBmb3IgKGNvbnN0IG0gb2YgbWFza2VkQ2VsbHMpIHtcbiAgICAgICAgICBpZiAoUGhhc2VyLk1hdGguRGlzdGFuY2UuQmV0d2Vlbih1bml0LngsIHVuaXQueSwgbS54LCBtLnkpIDw9IGx1bGxSYWRpdXMpIHtcbiAgICAgICAgICAgIGlzTHVsbGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIGJyZWFrO1xuICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICB1bml0LnNpbGVuY2VkID0gaXNMdWxsZWQ7XG5cbiAgICAgIGlmIChpc0x1bGxlZCkge1xuICAgICAgICAvLyBEaW0gJiBnZW50bHkgZHJpZnQvcGF1c2VcbiAgICAgICAgdW5pdC5zcHJpdGUuc2V0VGludChQQUxFVFRFLnNpbGVuY2VkKTtcbiAgICAgICAgdW5pdC5zcHJpdGUuc2V0QWxwaGEoMC41Mik7XG4gICAgICAgIHVuaXQudnggKj0gTWF0aC5wb3coMC4yNSwgZHQpO1xuICAgICAgICB1bml0LnZ5ICo9IE1hdGgucG93KDAuMjUsIGR0KTtcbiAgICAgICAgdW5pdC54ICs9ICh1bml0LnZ4ICsgTWF0aC5zaW4odW5pdC5zaWxlbmNlUHVsc2UpICogOCkgKiBkdDtcbiAgICAgICAgdW5pdC55ICs9ICh1bml0LnZ5ICsgTWF0aC5jb3ModW5pdC5zaWxlbmNlUHVsc2UgKiAwLjgpICogOCkgKiBkdDtcbiAgICAgICAgdW5pdC5zcHJpdGUuc2V0UG9zaXRpb24odW5pdC54LCB1bml0LnkpO1xuICAgICAgICBjb250aW51ZTtcbiAgICAgIH1cblxuICAgICAgaWYgKHVuaXQuc3ByaXRlLmlzVGludGVkKSB7XG4gICAgICAgIHVuaXQuc3ByaXRlLmNsZWFyVGludCgpO1xuICAgICAgfVxuICAgICAgdW5pdC5zcHJpdGUuc2V0QWxwaGEoMSk7XG5cbiAgICAgIC8vIEFjcXVpcmUgdGFyZ2V0IChOSyBjZWxscyBwcmlvcml0aXplIEROQSBhbGVydHMgJiB1bm1hc2tlZCByb2d1ZXM7IFQtQ2VsbHMgc3dhcm0gdW5tYXNrZWQgcm9ndWVzKVxuICAgICAgbGV0IHRhcmdldENlbGw6IFRpc3N1ZUNlbGwgfCB1bmRlZmluZWQ7XG4gICAgICBpZiAoIWFtYmllbnRPbmx5KSB7XG4gICAgICAgIGlmICh1bml0LnRhcmdldENlbGxJZCAhPT0gbnVsbCkge1xuICAgICAgICAgIHRhcmdldENlbGwgPSB0YXJnZXRhYmxlQ2VsbHMuZmluZCgoYykgPT4gYy5pZCA9PT0gdW5pdC50YXJnZXRDZWxsSWQpO1xuICAgICAgICAgIGlmICghdGFyZ2V0Q2VsbCkgdW5pdC50YXJnZXRDZWxsSWQgPSBudWxsO1xuICAgICAgICB9XG4gICAgICAgIGlmICghdGFyZ2V0Q2VsbCAmJiB0YXJnZXRhYmxlQ2VsbHMubGVuZ3RoID4gMCkge1xuICAgICAgICAgIGxldCBiZXN0U2NvcmUgPSBJbmZpbml0eTtcbiAgICAgICAgICBmb3IgKGNvbnN0IGNhbmQgb2YgdGFyZ2V0YWJsZUNlbGxzKSB7XG4gICAgICAgICAgICBpZiAodW5pdC5raW5kID09PSAndGNlbGwnICYmIGNhbmQuc3RhdHVzID09PSAnZG5hX2FsZXJ0JykgY29udGludWU7XG4gICAgICAgICAgICBjb25zdCBkID0gUGhhc2VyLk1hdGguRGlzdGFuY2UuQmV0d2Vlbih1bml0LngsIHVuaXQueSwgY2FuZC54LCBjYW5kLnkpO1xuICAgICAgICAgICAgY29uc3QgYmlhcyA9IGNhbmQuc3RhdHVzID09PSAnZG5hX2FsZXJ0JyAmJiB1bml0LmtpbmQgPT09ICduaycgPyAwLjY1IDogMS4wO1xuICAgICAgICAgICAgaWYgKGQgKiBiaWFzIDwgYmVzdFNjb3JlKSB7XG4gICAgICAgICAgICAgIGJlc3RTY29yZSA9IGQgKiBiaWFzO1xuICAgICAgICAgICAgICB0YXJnZXRDZWxsID0gY2FuZDtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9XG4gICAgICAgICAgaWYgKHRhcmdldENlbGwpIHVuaXQudGFyZ2V0Q2VsbElkID0gdGFyZ2V0Q2VsbC5pZDtcbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICBsZXQgZGVzdFggPSB1bml0LnBhdHJvbFg7XG4gICAgICBsZXQgZGVzdFkgPSB1bml0LnBhdHJvbFk7XG4gICAgICBsZXQgZGVzaXJlZFNwZWVkID0gdW5pdC5zcGVlZCAqIDAuNjI7XG5cbiAgICAgIGlmICh0YXJnZXRDZWxsKSB7XG4gICAgICAgIGRlc3RYID0gdGFyZ2V0Q2VsbC54O1xuICAgICAgICBkZXN0WSA9IHRhcmdldENlbGwueTtcbiAgICAgICAgZGVzaXJlZFNwZWVkID0gdW5pdC5zcGVlZCAqICh1bml0LmtpbmQgPT09ICd0Y2VsbCcgPyAxLjQ4IDogMS4yNSk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBjb25zdCBkaXN0VG9QYXRyb2wgPSBQaGFzZXIuTWF0aC5EaXN0YW5jZS5CZXR3ZWVuKHVuaXQueCwgdW5pdC55LCBkZXN0WCwgZGVzdFkpO1xuICAgICAgICBpZiAoZGlzdFRvUGF0cm9sIDwgMzYpIHtcbiAgICAgICAgICB1bml0LnBhdHJvbFggPSB0aGlzLmZpZWxkQ2VudGVyWCArIChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIHRoaXMuZmllbGRIYWxmVyAqIDEuNzU7XG4gICAgICAgICAgdW5pdC5wYXRyb2xZID0gdGhpcy5maWVsZENlbnRlclkgKyAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiB0aGlzLmZpZWxkSGFsZkggKiAxLjY1O1xuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIGNvbnN0IGR4ID0gZGVzdFggLSB1bml0Lng7XG4gICAgICBjb25zdCBkeSA9IGRlc3RZIC0gdW5pdC55O1xuICAgICAgY29uc3QgZGlzdCA9IE1hdGguaHlwb3QoZHgsIGR5KSB8fCAxO1xuICAgICAgY29uc3Qgc3RlZXJYID0gKGR4IC8gZGlzdCkgKiBkZXNpcmVkU3BlZWQ7XG4gICAgICBjb25zdCBzdGVlclkgPSAoZHkgLyBkaXN0KSAqIGRlc2lyZWRTcGVlZDtcblxuICAgICAgY29uc3QgbGVycCA9IE1hdGgubWluKDEsIGR0ICogNS4yKTtcbiAgICAgIHVuaXQudnggPSBQaGFzZXIuTWF0aC5MaW5lYXIodW5pdC52eCwgc3RlZXJYLCBsZXJwKTtcbiAgICAgIHVuaXQudnkgPSBQaGFzZXIuTWF0aC5MaW5lYXIodW5pdC52eSwgc3RlZXJZLCBsZXJwKTtcbiAgICAgIHVuaXQueCArPSB1bml0LnZ4ICogZHQ7XG4gICAgICB1bml0LnkgKz0gdW5pdC52eSAqIGR0O1xuXG4gICAgICAvLyBTb2Z0IGtlZXAgaW5zaWRlIHZpZXdwb3J0XG4gICAgICB1bml0LnggPSBQaGFzZXIuTWF0aC5DbGFtcCh1bml0LngsIDIyLCB0aGlzLnZpZXdXIC0gMjIpO1xuICAgICAgdW5pdC55ID0gUGhhc2VyLk1hdGguQ2xhbXAodW5pdC55LCA3MiwgdGhpcy52aWV3SCAtIDIyKTtcblxuICAgICAgaWYgKE1hdGguaHlwb3QodW5pdC52eCwgdW5pdC52eSkgPiA2KSB7XG4gICAgICAgIHVuaXQuYW5nbGUgPSBNYXRoLmF0YW4yKHVuaXQudnksIHVuaXQudngpO1xuICAgICAgfVxuXG4gICAgICB1bml0LnNwcml0ZS5zZXRQb3NpdGlvbih1bml0LngsIHVuaXQueSk7XG4gICAgICB1bml0LnNwcml0ZS5zZXRSb3RhdGlvbih1bml0LmFuZ2xlKTtcblxuICAgICAgLy8gQ3l0b3RveGljIGF0dGFjayB3aGVuIHJlYWNoaW5nIHVubWFza2VkIHR1bW9yIG9yIEROQSBhbGVydFxuICAgICAgaWYgKHRhcmdldENlbGwgJiYgZGlzdCA8PSB0YXJnZXRDZWxsLnJhZGl1cyAqIDEuMTUgJiYgdW5pdC5hdHRhY2tDb29sZG93biA8PSAwKSB7XG4gICAgICAgIHVuaXQuYXR0YWNrQ29vbGRvd24gPSAwLjI4O1xuICAgICAgICBpZiAodGFyZ2V0Q2VsbC5zdGF0dXMgPT09ICdkbmFfYWxlcnQnKSB7XG4gICAgICAgICAgdGhpcy5wdXJnZUNlbGwodGFyZ2V0Q2VsbCwgdHJ1ZSk7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgY29uc3QgZG1nID0gdW5pdC5raW5kID09PSAndGNlbGwnID8gNDIgOiAyODtcbiAgICAgICAgICB0YXJnZXRDZWxsLmhwIC09IGRtZztcbiAgICAgICAgICB0YXJnZXRDZWxsLnB1bHNlID0gMC43NTtcbiAgICAgICAgICB0aGlzLnNwYXduUGFydGljbGVzKHRhcmdldENlbGwueCwgdGFyZ2V0Q2VsbC55LCBQQUxFVFRFLmN5YW4sIDUpO1xuICAgICAgICAgIGlmICh0YXJnZXRDZWxsLmhwIDw9IDApIHtcbiAgICAgICAgICAgIHRoaXMucHVyZ2VDZWxsKHRhcmdldENlbGwsIGZhbHNlKTtcbiAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZUFudGlib2R5RmxpZ2h0cyhkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgZm9yIChsZXQgaSA9IHRoaXMuZmxpZ2h0cy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3QgZiA9IHRoaXMuZmxpZ2h0c1tpXTtcbiAgICAgIGYucHJvZ3Jlc3MgPSBNYXRoLm1pbigxLCBmLnByb2dyZXNzICsgZHQgKiA3LjUpO1xuICAgICAgY29uc3QgY2VsbCA9IHRoaXMuY2VsbHMuZmluZCgoYykgPT4gYy5pZCA9PT0gZi50YXJnZXRDZWxsSWQpO1xuICAgICAgY29uc3QgZmxhZyA9IGNlbGw/LmZsYWdzW2YuZmxhZ0luZGV4XTtcbiAgICAgIGlmICghY2VsbCB8fCAhZmxhZykge1xuICAgICAgICBmLnNwcml0ZS5kZXN0cm95KCk7XG4gICAgICAgIHRoaXMuZmxpZ2h0cy5zcGxpY2UoaSwgMSk7XG4gICAgICAgIGNvbnRpbnVlO1xuICAgICAgfVxuICAgICAgY29uc3QgZGVzdCA9IHRoaXMuZ2V0RmxhZ1dvcmxkUG9zKGNlbGwsIGZsYWcpO1xuICAgICAgY29uc3QgZWFzZSA9IDEgLSBNYXRoLnBvdygxIC0gZi5wcm9ncmVzcywgMyk7XG4gICAgICBmLnNwcml0ZS5zZXRQb3NpdGlvbihcbiAgICAgICAgUGhhc2VyLk1hdGguTGluZWFyKGYuc3RhcnRYLCBkZXN0LngsIGVhc2UpLFxuICAgICAgICBQaGFzZXIuTWF0aC5MaW5lYXIoZi5zdGFydFksIGRlc3QueSwgZWFzZSksXG4gICAgICApO1xuICAgICAgZi5zcHJpdGUuc2V0Um90YXRpb24oZmxhZy5hbmdsZSArIE1hdGguUEkgKiAwLjUpO1xuICAgICAgZmxhZy5ibG9ja0FuaW0gPSBmLnByb2dyZXNzO1xuXG4gICAgICBpZiAoZi5wcm9ncmVzcyA+PSAxKSB7XG4gICAgICAgIHRoaXMuZmxpZ2h0cy5zcGxpY2UoaSwgMSk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVFZmZlY3RzKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBmb3IgKGxldCBpID0gdGhpcy5idXJzdHMubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IGIgPSB0aGlzLmJ1cnN0c1tpXTtcbiAgICAgIGIucmFkaXVzID0gUGhhc2VyLk1hdGguTGluZWFyKGIucmFkaXVzLCBiLm1heFJhZGl1cywgTWF0aC5taW4oMSwgZHQgKiAxMSkpO1xuICAgICAgYi5hbHBoYSAtPSBkdCAqIDIuNDtcbiAgICAgIGlmIChiLmFscGhhIDw9IDAuMDIpIHtcbiAgICAgICAgdGhpcy5idXJzdHMuc3BsaWNlKGksIDEpO1xuICAgICAgfVxuICAgIH1cblxuICAgIGZvciAobGV0IGkgPSB0aGlzLnBhcnRpY2xlcy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3QgcCA9IHRoaXMucGFydGljbGVzW2ldO1xuICAgICAgcC5saWZlIC09IGR0O1xuICAgICAgcC54ICs9IHAudnggKiBkdDtcbiAgICAgIHAueSArPSBwLnZ5ICogZHQ7XG4gICAgICBwLnZ4ICo9IE1hdGgucG93KDAuMTUsIGR0KTtcbiAgICAgIHAudnkgKj0gTWF0aC5wb3coMC4xNSwgZHQpO1xuICAgICAgaWYgKHAubGlmZSA8PSAwKSB7XG4gICAgICAgIHRoaXMucGFydGljbGVzLnNwbGljZShpLCAxKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICBmb3IgKGxldCBpID0gdGhpcy5mbG9hdGluZ1RhZ3MubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IHRhZyA9IHRoaXMuZmxvYXRpbmdUYWdzW2ldO1xuICAgICAgdGFnLmxpZmUgLT0gZHQ7XG4gICAgICB0YWcudGV4dC55ICs9IHRhZy52eSAqIGR0O1xuICAgICAgdGFnLnRleHQuc2V0QWxwaGEoTWF0aC5tYXgoMCwgdGFnLmxpZmUgLyB0YWcubWF4TGlmZSkpO1xuICAgICAgaWYgKHRhZy5saWZlIDw9IDApIHtcbiAgICAgICAgdGFnLnRleHQuZGVzdHJveSgpO1xuICAgICAgICB0aGlzLmZsb2F0aW5nVGFncy5zcGxpY2UoaSwgMSk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJWZWN0b3JMYXllcnMoKTogdm9pZCB7XG4gICAgdGhpcy52ZXNzZWxHZnguY2xlYXIoKTtcbiAgICB0aGlzLmZpZWxkR2Z4LmNsZWFyKCk7XG4gICAgdGhpcy5vdmVybGF5R2Z4LmNsZWFyKCk7XG4gICAgdGhpcy5yZXRpY2xlR2Z4LmNsZWFyKCk7XG5cbiAgICAvLyAxLiBTdWJ0bGUgbWljcm9zY29wZSBsYWIgZnJhbWUgcmluZ1xuICAgIHRoaXMuZmllbGRHZngubGluZVN0eWxlKDEsIFBBTEVUVEUuY3lhbiwgMC4wOSk7XG4gICAgdGhpcy5maWVsZEdmeC5zdHJva2VFbGxpcHNlKFxuICAgICAgdGhpcy5maWVsZENlbnRlclgsXG4gICAgICB0aGlzLmZpZWxkQ2VudGVyWSxcbiAgICAgIHRoaXMuZmllbGRIYWxmVyAqIDIuMDQsXG4gICAgICB0aGlzLmZpZWxkSGFsZkggKiAyLjA0LFxuICAgICk7XG5cbiAgICAvLyAyLiBBbmdpb2dlbmVzaXMgYmxvb2QgdmVzc2VscyBjcmVlcGluZyBmcm9tIHZpZXdwb3J0IGVkZ2VzIHRvd2FyZCB0dW1vciBjbHVzdGVyc1xuICAgIGNvbnN0IGFuZ2lvUmF0aW8gPSB0aGlzLmFuZ2lvZ2VuZXNpcyAvIDEwMDtcbiAgICBpZiAoYW5naW9SYXRpbyA+IDAuMDEpIHtcbiAgICAgIGNvbnN0IHR1bW9yQ2VsbHMgPSB0aGlzLmNlbGxzLmZpbHRlcihcbiAgICAgICAgKGMpID0+IGMuc3RhdHVzID09PSAncm9ndWVfbWFza2VkJyB8fCBjLnN0YXR1cyA9PT0gJ3JvZ3VlX3VubWFza2VkJyxcbiAgICAgICk7XG4gICAgICBjb25zdCBwdWxzZSA9IDAuNzIgKyBNYXRoLnNpbih0aGlzLnRvdGFsVGltZSAqICh0aGlzLnNjcmFtYmxlQWN0aXZlID8gOSA6IDQpKSAqIDAuMjg7XG5cbiAgICAgIGZvciAoY29uc3Qgcm9vdCBvZiB0aGlzLnZlc3NlbFJvb3RzKSB7XG4gICAgICAgIGNvbnN0IHN0YXJ0ID0gdGhpcy5nZXRFZGdlUG9pbnQocm9vdC5lZGdlLCByb290LnQpO1xuICAgICAgICBsZXQgdGFyZ2V0WCA9IHRoaXMuZmllbGRDZW50ZXJYO1xuICAgICAgICBsZXQgdGFyZ2V0WSA9IHRoaXMuZmllbGRDZW50ZXJZO1xuICAgICAgICBpZiAodHVtb3JDZWxscy5sZW5ndGggPiAwKSB7XG4gICAgICAgICAgbGV0IG5lYXJlc3QgPSB0dW1vckNlbGxzWzBdO1xuICAgICAgICAgIGxldCBtaW5EID0gSW5maW5pdHk7XG4gICAgICAgICAgZm9yIChjb25zdCB0IG9mIHR1bW9yQ2VsbHMpIHtcbiAgICAgICAgICAgIGNvbnN0IGQgPSBQaGFzZXIuTWF0aC5EaXN0YW5jZS5CZXR3ZWVuKHN0YXJ0LngsIHN0YXJ0LnksIHQueCwgdC55KTtcbiAgICAgICAgICAgIGlmIChkIDwgbWluRCkge1xuICAgICAgICAgICAgICBtaW5EID0gZDtcbiAgICAgICAgICAgICAgbmVhcmVzdCA9IHQ7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfVxuICAgICAgICAgIHRhcmdldFggPSBuZWFyZXN0Lng7XG4gICAgICAgICAgdGFyZ2V0WSA9IG5lYXJlc3QueTtcbiAgICAgICAgfVxuICAgICAgICB0aGlzLmRyYXdBbmdpb2dlbmVzaXNCcmFuY2goXG4gICAgICAgICAgc3RhcnQueCxcbiAgICAgICAgICBzdGFydC55LFxuICAgICAgICAgIHRhcmdldFgsXG4gICAgICAgICAgdGFyZ2V0WSxcbiAgICAgICAgICBhbmdpb1JhdGlvLFxuICAgICAgICAgIHJvb3Quc2VlZCxcbiAgICAgICAgICBwdWxzZSxcbiAgICAgICAgKTtcbiAgICAgIH1cblxuICAgICAgaWYgKHRoaXMuc2NyYW1ibGVBY3RpdmUpIHtcbiAgICAgICAgdGhpcy5vdmVybGF5R2Z4LmxpbmVTdHlsZSg2LCBQQUxFVFRFLmNvcmFsLCAwLjM1ICsgcHVsc2UgKiAwLjM1KTtcbiAgICAgICAgdGhpcy5vdmVybGF5R2Z4LnN0cm9rZVJlY3QoMywgMywgdGhpcy52aWV3VyAtIDYsIHRoaXMudmlld0ggLSA2KTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyAzLiBDZWxsLXNwZWNpZmljIG92ZXJsYXlzOiBETkEgYWxlcnRzLCBsdWxsIGZpZWxkcywgY2hlY2twb2ludCBzd2l0Y2hlcywgSFAgYXJjc1xuICAgIGNvbnN0IGx1bGxSYWRpdXMgPSB0aGlzLmJhc2VDZWxsUmFkaXVzICogdGhpcy5jdXJyZW50V2F2ZSgpLmx1bGxSYWRpdXNNdWw7XG5cbiAgICBmb3IgKGNvbnN0IGNlbGwgb2YgdGhpcy5jZWxscykge1xuICAgICAgaWYgKGNlbGwuc3RhdHVzID09PSAnZG5hX2FsZXJ0Jykge1xuICAgICAgICBjb25zdCBwY3QgPSAxIC0gY2VsbC5hbGVydFRpbWVyIC8gY2VsbC5hbGVydER1cmF0aW9uO1xuICAgICAgICBjb25zdCByaW5nUiA9IGNlbGwucmFkaXVzICogKDEuMjIgKyBNYXRoLnNpbih0aGlzLnRvdGFsVGltZSAqIDE0KSAqIDAuMDgpO1xuICAgICAgICB0aGlzLm92ZXJsYXlHZngubGluZVN0eWxlKDIuNSwgUEFMRVRURS5hbWJlciwgMC44NSk7XG4gICAgICAgIHRoaXMub3ZlcmxheUdmeC5zdHJva2VDaXJjbGUoY2VsbC54LCBjZWxsLnksIHJpbmdSKTtcbiAgICAgICAgdGhpcy5vdmVybGF5R2Z4LmxpbmVTdHlsZSg0LCBQQUxFVFRFLmNvcmFsLCAwLjkpO1xuICAgICAgICB0aGlzLm92ZXJsYXlHZnguYmVnaW5QYXRoKCk7XG4gICAgICAgIHRoaXMub3ZlcmxheUdmeC5hcmMoXG4gICAgICAgICAgY2VsbC54LFxuICAgICAgICAgIGNlbGwueSxcbiAgICAgICAgICBjZWxsLnJhZGl1cyAqIDEuMDQsXG4gICAgICAgICAgLU1hdGguUEkgLyAyLFxuICAgICAgICAgIC1NYXRoLlBJIC8gMiArIHBjdCAqIE1hdGguUEkgKiAyLFxuICAgICAgICAgIGZhbHNlLFxuICAgICAgICApO1xuICAgICAgICB0aGlzLm92ZXJsYXlHZnguc3Ryb2tlUGF0aCgpO1xuICAgICAgfSBlbHNlIGlmIChjZWxsLnN0YXR1cyA9PT0gJ3JvZ3VlX21hc2tlZCcpIHtcbiAgICAgICAgLy8gTHVsbCBmaWVsZCBoYWxvIChzaWxlbmNlcyBULUNlbGxzKVxuICAgICAgICBjb25zdCBoYWxvUHVsc2UgPSAwLjA5ICsgTWF0aC5zaW4odGhpcy50b3RhbFRpbWUgKiAzLjUgKyBjZWxsLnBoYXNlKSAqIDAuMDM1O1xuICAgICAgICB0aGlzLmZpZWxkR2Z4LmZpbGxTdHlsZShQQUxFVFRFLmNvcmFsLCBoYWxvUHVsc2UpO1xuICAgICAgICB0aGlzLmZpZWxkR2Z4LmZpbGxDaXJjbGUoY2VsbC54LCBjZWxsLnksIGx1bGxSYWRpdXMpO1xuICAgICAgICB0aGlzLmZpZWxkR2Z4LmxpbmVTdHlsZSgxLjUsIFBBTEVUVEUuY29yYWxTb2Z0LCAwLjM0KTtcbiAgICAgICAgdGhpcy5maWVsZEdmeC5zdHJva2VDaXJjbGUoY2VsbC54LCBjZWxsLnksIGx1bGxSYWRpdXMpO1xuXG4gICAgICAgIC8vIEdsb3dpbmcgXCJEb24ndCBFYXQgTWVcIiBDaGVja3BvaW50IFN3aXRjaGVzXG4gICAgICAgIGZvciAoY29uc3QgZmxhZyBvZiBjZWxsLmZsYWdzKSB7XG4gICAgICAgICAgY29uc3QgcG9zID0gdGhpcy5nZXRGbGFnV29ybGRQb3MoY2VsbCwgZmxhZyk7XG4gICAgICAgICAgaWYgKCFmbGFnLmJsb2NrZWQpIHtcbiAgICAgICAgICAgIC8vIFRldGhlciBsaW5lIGZyb20gdHVtb3IgbWVtYnJhbmUgdG8gc3dpdGNoXG4gICAgICAgICAgICB0aGlzLm92ZXJsYXlHZngubGluZVN0eWxlKDIsIFBBTEVUVEUuYW1iZXIsIDAuNzUpO1xuICAgICAgICAgICAgdGhpcy5vdmVybGF5R2Z4LmxpbmVCZXR3ZWVuKGNlbGwueCwgY2VsbC55LCBwb3MueCwgcG9zLnkpO1xuXG4gICAgICAgICAgICAvLyBPdXRlciBnbG93aW5nIGNvcmFsLWFtYmVyIHN3aXRjaCBiZWFjb25cbiAgICAgICAgICAgIGNvbnN0IGJlYWNvblIgPSAxMCArIE1hdGguc2luKHRoaXMudG90YWxUaW1lICogOSArIGZsYWcuYW5nbGUpICogMi4yO1xuICAgICAgICAgICAgdGhpcy5vdmVybGF5R2Z4LmZpbGxTdHlsZShQQUxFVFRFLmNvcmFsLCAwLjMyKTtcbiAgICAgICAgICAgIHRoaXMub3ZlcmxheUdmeC5maWxsQ2lyY2xlKHBvcy54LCBwb3MueSwgYmVhY29uUiArIDUpO1xuICAgICAgICAgICAgdGhpcy5vdmVybGF5R2Z4LmZpbGxTdHlsZShQQUxFVFRFLmFtYmVyLCAwLjk1KTtcbiAgICAgICAgICAgIHRoaXMub3ZlcmxheUdmeC5maWxsQ2lyY2xlKHBvcy54LCBwb3MueSwgYmVhY29uUiAqIDAuNzIpO1xuICAgICAgICAgICAgdGhpcy5vdmVybGF5R2Z4LmxpbmVTdHlsZSgyLCBQQUxFVFRFLndoaXRlLCAwLjk1KTtcbiAgICAgICAgICAgIHRoaXMub3ZlcmxheUdmeC5zdHJva2VDaXJjbGUocG9zLngsIHBvcy55LCBiZWFjb25SICogMC43Mik7XG4gICAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgIHRoaXMub3ZlcmxheUdmeC5saW5lU3R5bGUoMiwgUEFMRVRURS5taW50LCAwLjYpO1xuICAgICAgICAgICAgdGhpcy5vdmVybGF5R2Z4LmxpbmVCZXR3ZWVuKGNlbGwueCwgY2VsbC55LCBwb3MueCwgcG9zLnkpO1xuICAgICAgICAgIH1cbiAgICAgICAgfVxuXG4gICAgICAgIC8vIEtleWJvYXJkL2dhbWVwYWQgZm9jdXMgaGlnaGxpZ2h0IHJpbmcgaWYgYWN0aXZlXG4gICAgICAgIGlmICh0aGlzLmZvY3VzZWRDZWxsSWQgPT09IGNlbGwuaWQgJiYgdGhpcy5zY3JlZW4gPT09ICdwbGF5aW5nJykge1xuICAgICAgICAgIHRoaXMucmV0aWNsZUdmeC5saW5lU3R5bGUoMiwgUEFMRVRURS5taW50LCAwLjg1KTtcbiAgICAgICAgICB0aGlzLnJldGljbGVHZnguc3Ryb2tlQ2lyY2xlKGNlbGwueCwgY2VsbC55LCBjZWxsLnJhZGl1cyAqIDEuNTUpO1xuICAgICAgICB9XG4gICAgICB9IGVsc2UgaWYgKGNlbGwuc3RhdHVzID09PSAncm9ndWVfdW5tYXNrZWQnKSB7XG4gICAgICAgIC8vIFZ1bG5lcmFibGUgY3lhbiB0YXJnZXQgbG9jayArIEhQIHJpbmdcbiAgICAgICAgY29uc3QgaHBSYXRpbyA9IFBoYXNlci5NYXRoLkNsYW1wKGNlbGwuaHAgLyBjZWxsLm1heEhwLCAwLCAxKTtcbiAgICAgICAgdGhpcy5vdmVybGF5R2Z4LmxpbmVTdHlsZSgyLjUsIFBBTEVUVEUubWludCwgMC44NSk7XG4gICAgICAgIHRoaXMub3ZlcmxheUdmeC5zdHJva2VDaXJjbGUoY2VsbC54LCBjZWxsLnksIGNlbGwucmFkaXVzICogMS4yNCk7XG4gICAgICAgIHRoaXMub3ZlcmxheUdmeC5saW5lU3R5bGUoNCwgUEFMRVRURS5jb3JhbFNvZnQsIDAuOSk7XG4gICAgICAgIHRoaXMub3ZlcmxheUdmeC5iZWdpblBhdGgoKTtcbiAgICAgICAgdGhpcy5vdmVybGF5R2Z4LmFyYyhcbiAgICAgICAgICBjZWxsLngsXG4gICAgICAgICAgY2VsbC55LFxuICAgICAgICAgIGNlbGwucmFkaXVzICogMS4zOCxcbiAgICAgICAgICAtTWF0aC5QSSAvIDIsXG4gICAgICAgICAgLU1hdGguUEkgLyAyICsgaHBSYXRpbyAqIE1hdGguUEkgKiAyLFxuICAgICAgICAgIGZhbHNlLFxuICAgICAgICApO1xuICAgICAgICB0aGlzLm92ZXJsYXlHZnguc3Ryb2tlUGF0aCgpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIDQuIFNpbGVuY2VkIFQtQ2VsbCBzbGVlcCByaW5nIGluZGljYXRvcnNcbiAgICBmb3IgKGNvbnN0IHVuaXQgb2YgdGhpcy5pbW11bmVVbml0cykge1xuICAgICAgaWYgKHVuaXQuc2lsZW5jZWQpIHtcbiAgICAgICAgY29uc3QgciA9IDEzICsgTWF0aC5zaW4odW5pdC5zaWxlbmNlUHVsc2UgKiAxLjYpICogMi41O1xuICAgICAgICB0aGlzLm92ZXJsYXlHZngubGluZVN0eWxlKDEuNSwgUEFMRVRURS5zaWxlbmNlZCwgMC43KTtcbiAgICAgICAgdGhpcy5vdmVybGF5R2Z4LnN0cm9rZUNpcmNsZSh1bml0LngsIHVuaXQueSwgcik7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gNS4gVmVjdG9yIGJ1cnN0cyAmIHBhcnRpY2xlc1xuICAgIGZvciAoY29uc3QgYiBvZiB0aGlzLmJ1cnN0cykge1xuICAgICAgdGhpcy5vdmVybGF5R2Z4LmxpbmVTdHlsZShiLmxpbmVXaWR0aCwgYi5jb2xvciwgYi5hbHBoYSk7XG4gICAgICB0aGlzLm92ZXJsYXlHZnguc3Ryb2tlQ2lyY2xlKGIueCwgYi55LCBiLnJhZGl1cyk7XG4gICAgfVxuXG4gICAgZm9yIChjb25zdCBwIG9mIHRoaXMucGFydGljbGVzKSB7XG4gICAgICBjb25zdCBhID0gTWF0aC5tYXgoMCwgcC5saWZlIC8gcC5tYXhMaWZlKTtcbiAgICAgIHRoaXMub3ZlcmxheUdmeC5maWxsU3R5bGUocC5jb2xvciwgYSk7XG4gICAgICB0aGlzLm92ZXJsYXlHZnguZmlsbENpcmNsZShwLngsIHAueSwgcC5zaXplICogYSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBnZXRFZGdlUG9pbnQoZWRnZTogJ3RvcCcgfCAnYm90dG9tJyB8ICdsZWZ0JyB8ICdyaWdodCcsIHQ6IG51bWJlcik6IHsgeDogbnVtYmVyOyB5OiBudW1iZXIgfSB7XG4gICAgc3dpdGNoIChlZGdlKSB7XG4gICAgICBjYXNlICd0b3AnOlxuICAgICAgICByZXR1cm4geyB4OiB0aGlzLnZpZXdXICogdCwgeTogMCB9O1xuICAgICAgY2FzZSAnYm90dG9tJzpcbiAgICAgICAgcmV0dXJuIHsgeDogdGhpcy52aWV3VyAqIHQsIHk6IHRoaXMudmlld0ggfTtcbiAgICAgIGNhc2UgJ2xlZnQnOlxuICAgICAgICByZXR1cm4geyB4OiAwLCB5OiB0aGlzLnZpZXdIICogdCB9O1xuICAgICAgY2FzZSAncmlnaHQnOlxuICAgICAgICByZXR1cm4geyB4OiB0aGlzLnZpZXdXLCB5OiB0aGlzLnZpZXdIICogdCB9O1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZHJhd0FuZ2lvZ2VuZXNpc0JyYW5jaChcbiAgICBzeDogbnVtYmVyLFxuICAgIHN5OiBudW1iZXIsXG4gICAgdHg6IG51bWJlcixcbiAgICB0eTogbnVtYmVyLFxuICAgIGdyb3d0aDogbnVtYmVyLFxuICAgIHNlZWQ6IG51bWJlcixcbiAgICBwdWxzZTogbnVtYmVyLFxuICApOiB2b2lkIHtcbiAgICBjb25zdCBzZWdtZW50cyA9IDY7XG4gICAgY29uc3QgcmVhY2hlZCA9IGdyb3d0aCAqIDAuODg7XG4gICAgbGV0IHB4ID0gc3g7XG4gICAgbGV0IHB5ID0gc3k7XG5cbiAgICBjb25zdCBkeCA9IHR4IC0gc3g7XG4gICAgY29uc3QgZHkgPSB0eSAtIHN5O1xuICAgIGNvbnN0IGxlbiA9IE1hdGguaHlwb3QoZHgsIGR5KSB8fCAxO1xuICAgIGNvbnN0IHBlcnBYID0gLWR5IC8gbGVuO1xuICAgIGNvbnN0IHBlcnBZID0gZHggLyBsZW47XG5cbiAgICBmb3IgKGxldCBpID0gMTsgaSA8PSBzZWdtZW50czsgaSsrKSB7XG4gICAgICBjb25zdCBmID0gaSAvIHNlZ21lbnRzO1xuICAgICAgaWYgKGYgPiByZWFjaGVkICsgMC4xNCkgYnJlYWs7XG4gICAgICBjb25zdCBzZWdQcm9ncmVzcyA9IFBoYXNlci5NYXRoLkNsYW1wKChyZWFjaGVkIC0gKGkgLSAxKSAvIHNlZ21lbnRzKSAqIHNlZ21lbnRzLCAwLCAxKTtcbiAgICAgIGNvbnN0IHdvYmJsZSA9IE1hdGguc2luKHNlZWQgKyBpICogMi4xICsgdGhpcy50b3RhbFRpbWUgKiAwLjgpICogMTggKiAoMSAtIGYgKiAwLjQpO1xuICAgICAgY29uc3QgbnggPSBzeCArIGR4ICogZiArIHBlcnBYICogd29iYmxlO1xuICAgICAgY29uc3QgbnkgPSBzeSArIGR5ICogZiArIHBlcnBZICogd29iYmxlO1xuICAgICAgY29uc3QgZXggPSBQaGFzZXIuTWF0aC5MaW5lYXIocHgsIG54LCBzZWdQcm9ncmVzcyk7XG4gICAgICBjb25zdCBleSA9IFBoYXNlci5NYXRoLkxpbmVhcihweSwgbnksIHNlZ1Byb2dyZXNzKTtcblxuICAgICAgY29uc3Qgd2lkdGggPSBNYXRoLm1heCgxLjIsICgxIC0gZiAqIDAuNjUpICogNC41KTtcbiAgICAgIHRoaXMudmVzc2VsR2Z4LmxpbmVTdHlsZSh3aWR0aCArIDIuNSwgUEFMRVRURS5jcmltc29uLCAwLjIyICogcHVsc2UpO1xuICAgICAgdGhpcy52ZXNzZWxHZngubGluZUJldHdlZW4ocHgsIHB5LCBleCwgZXkpO1xuICAgICAgdGhpcy52ZXNzZWxHZngubGluZVN0eWxlKHdpZHRoLCBQQUxFVFRFLmNvcmFsLCAwLjY4ICogcHVsc2UpO1xuICAgICAgdGhpcy52ZXNzZWxHZngubGluZUJldHdlZW4ocHgsIHB5LCBleCwgZXkpO1xuXG4gICAgICAvLyBUaW55IGNhcGlsbGFyeSBmb3JrXG4gICAgICBpZiAoaSAlIDIgPT09IDAgJiYgc2VnUHJvZ3Jlc3MgPiAwLjY1KSB7XG4gICAgICAgIGNvbnN0IHNpZGUgPSBpICUgNCA9PT0gMCA/IDEgOiAtMTtcbiAgICAgICAgY29uc3QgZnggPSBleCArIChkeCAvIGxlbikgKiAxNiArIHBlcnBYICogc2lkZSAqIDIyO1xuICAgICAgICBjb25zdCBmeSA9IGV5ICsgKGR5IC8gbGVuKSAqIDE2ICsgcGVycFkgKiBzaWRlICogMjI7XG4gICAgICAgIHRoaXMudmVzc2VsR2Z4LmxpbmVTdHlsZSgxLjQsIFBBTEVUVEUuY29yYWxTb2Z0LCAwLjQ4ICogcHVsc2UpO1xuICAgICAgICB0aGlzLnZlc3NlbEdmeC5saW5lQmV0d2VlbihleCwgZXksIGZ4LCBmeSk7XG4gICAgICB9XG5cbiAgICAgIHB4ID0gZXg7XG4gICAgICBweSA9IGV5O1xuICAgIH1cbiAgfVxuXG4gIHVwZGF0ZShfdGltZTogbnVtYmVyLCBkZWx0YTogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5zdGVwU2ltdWxhdGlvbihkZWx0YSAvIDEwMDApO1xuICB9XG5cbiAgZ2V0U25hcHNob3QoKTogR2FtZVN0YXRlU25hcHNob3Qge1xuICAgIGxldCBhY3RpdmVUdW1vcnMgPSAwO1xuICAgIGxldCBtYXNrZWRUdW1vcnMgPSAwO1xuICAgIGZvciAoY29uc3QgYyBvZiB0aGlzLmNlbGxzKSB7XG4gICAgICBpZiAoYy5zdGF0dXMgPT09ICdyb2d1ZV9tYXNrZWQnKSB7XG4gICAgICAgIGFjdGl2ZVR1bW9ycysrO1xuICAgICAgICBtYXNrZWRUdW1vcnMrKztcbiAgICAgIH0gZWxzZSBpZiAoYy5zdGF0dXMgPT09ICdyb2d1ZV91bm1hc2tlZCcpIHtcbiAgICAgICAgYWN0aXZlVHVtb3JzKys7XG4gICAgICB9XG4gICAgfVxuICAgIGNvbnN0IHNpbGVuY2VkVENlbGxzID0gdGhpcy5pbW11bmVVbml0cy5maWx0ZXIoKHUpID0+IHUuc2lsZW5jZWQpLmxlbmd0aDtcblxuICAgIHJldHVybiB7XG4gICAgICBzY3JlZW46IHRoaXMuc2NyZWVuLFxuICAgICAgd29uOiB0aGlzLndvbixcbiAgICAgIHNjcmFtYmxlQWN0aXZlOiB0aGlzLnNjcmFtYmxlQWN0aXZlLFxuICAgICAgc2NyYW1ibGVUaW1lTGVmdDogTnVtYmVyKHRoaXMuc2NyYW1ibGVUaW1lTGVmdC50b0ZpeGVkKDIpKSxcbiAgICAgIHN0YWJpbGl0eTogTnVtYmVyKHRoaXMuc3RhYmlsaXR5LnRvRml4ZWQoMSkpLFxuICAgICAgYW5naW9nZW5lc2lzOiBOdW1iZXIodGhpcy5hbmdpb2dlbmVzaXMudG9GaXhlZCgxKSksXG4gICAgICBkYXk6IHRoaXMuZGF5SW5kZXggKyAxLFxuICAgICAgbWF4RGF5czogR0FNRV9SVUxFUy5tYXhEYXlzLFxuICAgICAgc2NvcmU6IHRoaXMuc2NvcmUsXG4gICAgICBwdXJnZWQ6IHRoaXMucHVyZ2VkLFxuICAgICAgdW5tYXNrZWRDb3VudDogdGhpcy51bm1hc2tlZENvdW50LFxuICAgICAgYWN0aXZlVHVtb3JzLFxuICAgICAgbWFza2VkVHVtb3JzLFxuICAgICAgc2lsZW5jZWRUQ2VsbHMsXG4gICAgICBsaXZlczogTWF0aC5jZWlsKHRoaXMuc3RhYmlsaXR5IC8gMjUpLFxuICAgICAgcGxheWVyOiB7IHg6IE1hdGgucm91bmQodGhpcy5sYXN0UG9pbnRlclgpLCB5OiBNYXRoLnJvdW5kKHRoaXMubGFzdFBvaW50ZXJZKSB9LFxuICAgIH07XG4gIH1cbn1cbiIsICJleHBvcnQgY29uc3QgUEFMRVRURSA9IHtcbiAgbmF2eURlZXA6IDB4MGExMTI4LFxuICBuYXZ5TWlkOiAweDBmMTcyYSxcbiAgY29yYWw6IDB4ZmY1ZTViLFxuICBjb3JhbFNvZnQ6IDB4ZmY3YTcwLFxuICBjcmltc29uOiAweGRjMjYyNixcbiAgYW1iZXI6IDB4ZmJiZjI0LFxuICBtaW50OiAweDJjZWFhMyxcbiAgY3lhbjogMHgzOGJkZjgsXG4gIHNpbGVuY2VkOiAweDY0NzQ4YixcbiAgd2hpdGU6IDB4ZjhmYWZjLFxufSBhcyBjb25zdDtcblxuZXhwb3J0IGludGVyZmFjZSBXYXZlQ29uZmlnIHtcbiAgZGF5OiBudW1iZXI7XG4gIGR1cmF0aW9uU2VjOiBudW1iZXI7XG4gIHNwYXduSW50ZXJ2YWxTZWM6IG51bWJlcjtcbiAgd2F2ZUJ1cnN0Q291bnQ6IG51bWJlcjtcbiAgbWF4RmxhZ3M6IG51bWJlcjtcbiAgbWFza0RlbGF5U2VjOiBudW1iZXI7XG4gIGx1bGxSYWRpdXNNdWw6IG51bWJlcjtcbiAgYW5naW9SYXRlUGVyTWFza2VkOiBudW1iZXI7XG59XG5cbmV4cG9ydCBjb25zdCBXQVZFX0NPTkZJR1M6IFdhdmVDb25maWdbXSA9IFtcbiAge1xuICAgIGRheTogMSxcbiAgICBkdXJhdGlvblNlYzogMjAsXG4gICAgc3Bhd25JbnRlcnZhbFNlYzogNC40LFxuICAgIHdhdmVCdXJzdENvdW50OiAyLFxuICAgIG1heEZsYWdzOiAxLFxuICAgIG1hc2tEZWxheVNlYzogMS40LFxuICAgIGx1bGxSYWRpdXNNdWw6IDIuMyxcbiAgICBhbmdpb1JhdGVQZXJNYXNrZWQ6IDEuNTUsXG4gIH0sXG4gIHtcbiAgICBkYXk6IDIsXG4gICAgZHVyYXRpb25TZWM6IDIxLFxuICAgIHNwYXduSW50ZXJ2YWxTZWM6IDMuOSxcbiAgICB3YXZlQnVyc3RDb3VudDogMixcbiAgICBtYXhGbGFnczogMixcbiAgICBtYXNrRGVsYXlTZWM6IDEuMTUsXG4gICAgbHVsbFJhZGl1c011bDogMi40NSxcbiAgICBhbmdpb1JhdGVQZXJNYXNrZWQ6IDEuNzUsXG4gIH0sXG4gIHtcbiAgICBkYXk6IDMsXG4gICAgZHVyYXRpb25TZWM6IDIyLFxuICAgIHNwYXduSW50ZXJ2YWxTZWM6IDMuNCxcbiAgICB3YXZlQnVyc3RDb3VudDogMyxcbiAgICBtYXhGbGFnczogMixcbiAgICBtYXNrRGVsYXlTZWM6IDAuOTUsXG4gICAgbHVsbFJhZGl1c011bDogMi42LFxuICAgIGFuZ2lvUmF0ZVBlck1hc2tlZDogMS45NSxcbiAgfSxcbiAge1xuICAgIGRheTogNCxcbiAgICBkdXJhdGlvblNlYzogMjMsXG4gICAgc3Bhd25JbnRlcnZhbFNlYzogMy4xLFxuICAgIHdhdmVCdXJzdENvdW50OiAzLFxuICAgIG1heEZsYWdzOiAzLFxuICAgIG1hc2tEZWxheVNlYzogMC44NSxcbiAgICBsdWxsUmFkaXVzTXVsOiAyLjc1LFxuICAgIGFuZ2lvUmF0ZVBlck1hc2tlZDogMi4xNSxcbiAgfSxcbiAge1xuICAgIGRheTogNSxcbiAgICBkdXJhdGlvblNlYzogMjQsXG4gICAgc3Bhd25JbnRlcnZhbFNlYzogMi44LFxuICAgIHdhdmVCdXJzdENvdW50OiA0LFxuICAgIG1heEZsYWdzOiAzLFxuICAgIG1hc2tEZWxheVNlYzogMC43NSxcbiAgICBsdWxsUmFkaXVzTXVsOiAyLjg1LFxuICAgIGFuZ2lvUmF0ZVBlck1hc2tlZDogMi4zNSxcbiAgfSxcbl07XG5cbmV4cG9ydCBjb25zdCBHQU1FX1JVTEVTID0ge1xuICBtYXhEYXlzOiBXQVZFX0NPTkZJR1MubGVuZ3RoLFxuICBzY3JhbWJsZUR1cmF0aW9uU2VjOiAxOCxcbiAgaGl0c3RvcFNlYzogMC4wNDgsXG4gIHN0YWJpbGl0eURyYWluUGVyTWFza2VkUGVyU2VjOiAxLjQ1LFxuICBzdGFiaWxpdHlEcmFpblBlclVubWFza2VkUGVyU2VjOiAwLjM1LFxuICBzdGFiaWxpdHlSZWNvdmVyeU9uUHVyZ2U6IDIuNSxcbiAgYW5naW9EZWNheVdoZW5DbGVhclBlclNlYzogMi44LFxuICBhbmdpb1JlbGllZk9uUHVyZ2U6IDIuMixcbiAgdENlbGxDb3VudDogNyxcbiAgbmtDZWxsQ291bnQ6IDMsXG59O1xuXG4vKipcbiAqIEdlbmVyYXRlcyBhbiBvcmdhbmljIGhleC1zdGFnZ2VyZWQgbWF0cml4IG9mIDE4IG5vcm1hbGl6ZWQgY2VsbCBjb29yZGluYXRlc1xuICogd2l0aGluIFstMC44MiwgMC44Ml0geCBbLTAuNjgsIDAuNzJdIHNvIGNlbGxzIHN0YXkgbmljZWx5IGNsZWFyIG9mIEhVRCAmIGJvcmRlcnMuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBidWlsZENlbGxNYXRyaXhDb29yZHMoKTogQXJyYXk8eyBub3JtWDogbnVtYmVyOyBub3JtWTogbnVtYmVyIH0+IHtcbiAgY29uc3QgY29vcmRzOiBBcnJheTx7IG5vcm1YOiBudW1iZXI7IG5vcm1ZOiBudW1iZXIgfT4gPSBbXTtcbiAgY29uc3Qgcm93cyA9IFtcbiAgICB7IGNvdW50OiA1LCB5OiAtMC41OCB9LFxuICAgIHsgY291bnQ6IDYsIHk6IC0wLjE4IH0sXG4gICAgeyBjb3VudDogNiwgeTogMC4yNCB9LFxuICAgIHsgY291bnQ6IDUsIHk6IDAuNjQgfSxcbiAgXTtcblxuICAvLyBVc2UgMTggd2VsbC1zcGFjZWQgY2VsbHMgKDQsIDUsIDUsIDQpIGZvciBnZW5lcm91cyB0YXAgdGFyZ2V0cyBvbiBwaG9uZSAmIGRlc2t0b3BcbiAgY29uc3QgbGF5b3V0ID0gW1xuICAgIHsgY291bnQ6IDQsIHk6IC0wLjU0IH0sXG4gICAgeyBjb3VudDogNSwgeTogLTAuMTYgfSxcbiAgICB7IGNvdW50OiA1LCB5OiAwLjIyIH0sXG4gICAgeyBjb3VudDogNCwgeTogMC42MCB9LFxuICBdO1xuICB2b2lkIHJvd3M7XG5cbiAgZm9yIChsZXQgciA9IDA7IHIgPCBsYXlvdXQubGVuZ3RoOyByKyspIHtcbiAgICBjb25zdCByb3cgPSBsYXlvdXRbcl07XG4gICAgY29uc3Qgc3BhbiA9IHJvdy5jb3VudCA9PT0gNSA/IDAuNzYgOiAwLjYwO1xuICAgIGZvciAobGV0IGMgPSAwOyBjIDwgcm93LmNvdW50OyBjKyspIHtcbiAgICAgIGNvbnN0IHQgPSByb3cuY291bnQgPiAxID8gYyAvIChyb3cuY291bnQgLSAxKSA6IDAuNTtcbiAgICAgIGNvbnN0IG54ID0gLXNwYW4gKyB0ICogc3BhbiAqIDI7XG4gICAgICBjb25zdCBqaXR0ZXJYID0gTWF0aC5zaW4ociAqIDcgKyBjICogMTMpICogMC4wMjU7XG4gICAgICBjb25zdCBqaXR0ZXJZID0gTWF0aC5jb3MociAqIDExICsgYyAqIDUpICogMC4wMjU7XG4gICAgICBjb29yZHMucHVzaCh7IG5vcm1YOiBueCArIGppdHRlclgsIG5vcm1ZOiByb3cueSArIGppdHRlclkgfSk7XG4gICAgfVxuICB9XG4gIHJldHVybiBjb29yZHM7XG59XG4iXSwKICAibWFwcGluZ3MiOiAiOzs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7OztBQUFBO0FBQUE7QUFBQSxhQUFPLFVBQVUsV0FBVztBQUFBO0FBQUE7OztBQ0E1QixNQUFBQSxpQkFBbUI7OztBQzREbkIsTUFBTSwwQkFBMEI7QUFHaEMsTUFBTSxtQkFBbUIsb0JBQUksUUFBMkI7QUFFeEQsV0FBUyxnQkFBOEM7QUFDckQsV0FBUSxXQUErQztBQUFBLEVBQ3pEO0FBRUEsV0FBUyxnQkFDUCxTQUNBLElBQ1k7QUFDWixRQUFJLGlCQUFpQixJQUFJLE9BQU8sR0FBRztBQUNqQyxhQUFPLFFBQVEsT0FBTyxJQUFJLE1BQU0sd0JBQXdCLENBQUM7QUFBQSxJQUMzRDtBQUNBLFdBQU8sSUFBSSxRQUFXLENBQUMsU0FBUyxXQUFXO0FBQ3pDLFVBQUksVUFBVTtBQUNkLFlBQU0sUUFBUSxXQUFXLE1BQU07QUFDN0IsWUFBSSxRQUFTO0FBQ2Isa0JBQVU7QUFDVix5QkFBaUIsSUFBSSxPQUFPO0FBQzVCLGdCQUFRO0FBQUEsVUFDTjtBQUFBLFFBQ0Y7QUFDQSxlQUFPLElBQUksTUFBTSx3QkFBd0IsQ0FBQztBQUFBLE1BQzVDLEdBQUcsdUJBQXVCO0FBRTFCLGNBQVEsUUFBUSxFQUNiLEtBQUssRUFBRSxFQUNQO0FBQUEsUUFDQyxDQUFDLFVBQVU7QUFDVCx1QkFBYSxLQUFLO0FBQ2xCLGNBQUksQ0FBQyxTQUFTO0FBQ1osc0JBQVU7QUFDVixvQkFBUSxLQUFLO0FBQUEsVUFDZjtBQUFBLFFBQ0Y7QUFBQSxRQUNBLENBQUMsUUFBUTtBQUNQLHVCQUFhLEtBQUs7QUFDbEIsY0FBSSxDQUFDLFNBQVM7QUFDWixzQkFBVTtBQUNWLG1CQUFPLEdBQUc7QUFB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
