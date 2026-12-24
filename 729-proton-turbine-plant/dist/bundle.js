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

  // ../tmp/pf-build-phaser-shim-qRMNsg/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-qRMNsg/phaser-global-shim.cjs"(exports, module) {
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
  var PlantAudio = class {
    audio;
    loaded = false;
    bgmStarted = false;
    humOsc = null;
    humGain = null;
    constructor(initialMuted = false) {
      this.audio = createAudio({
        bgmVolume: 0.34,
        sfxVolume: 0.65,
        muted: initialMuted,
        muteStorageKey: "proton_turbine_plant_muted",
        defaultSfxMinGapMs: 45
      });
    }
    async preload() {
      if (this.loaded) return;
      this.loaded = true;
      await this.audio.load({
        bgm: "assets/audio/bgm_plant.mp3",
        fuel: "assets/audio/sfx_fuel.wav",
        turbine_boost: "assets/audio/sfx_turbine_boost.wav",
        steam: "assets/audio/sfx_steam.wav",
        coolant: "assets/audio/sfx_coolant.wav",
        antioxidant: "assets/audio/sfx_antioxidant.wav",
        spark: "assets/audio/sfx_spark.wav",
        atp_burst: "assets/audio/sfx_atp_burst.wav",
        warning: "assets/audio/sfx_warning.wav",
        shift_clear: "assets/audio/sfx_shift_clear.wav",
        gameover: "assets/audio/sfx_gameover.wav",
        click: "assets/audio/sfx_click.wav"
      });
    }
    unlockAndStartBgm() {
      this.audio.unlock();
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.audio.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 500 });
      }
      this.ensureTurbineHum();
    }
    ensureTurbineHum() {
      if (this.humOsc || !this.audio.context || !this.audio.sfxGain) return;
      try {
        const ctx = this.audio.context;
        const osc = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const gain = ctx.createGain();
        osc.type = "triangle";
        osc.frequency.value = 88;
        filter.type = "lowpass";
        filter.frequency.value = 260;
        gain.gain.value = 0;
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(this.audio.sfxGain);
        osc.start();
        this.humOsc = osc;
        this.humGain = gain;
      } catch {
      }
    }
    updateTurbineHum(avgRpm, active) {
      if (!this.humOsc || !this.humGain || !this.audio.context) return;
      const now = this.audio.context.currentTime;
      const targetFreq = 72 + avgRpm * 145;
      const targetVol = active && !this.audio.isMuted() ? Math.min(0.09, 0.015 + avgRpm * 0.075) : 0;
      this.humOsc.frequency.setTargetAtTime(targetFreq, now, 0.08);
      this.humGain.gain.setTargetAtTime(targetVol, now, 0.1);
    }
    play(key, opts) {
      this.audio.playSfx(key, opts);
    }
    toggleMute() {
      this.audio.toggleMute();
      return this.audio.isMuted();
    }
    isMuted() {
      return this.audio.isMuted();
    }
    dispose() {
      try {
        this.humOsc?.stop();
      } catch {
      }
      this.humOsc = null;
      this.humGain = null;
      this.audio.dispose();
    }
  };

  // src/hud.ts
  var PlantHud = class {
    topHud = document.getElementById("top-hud");
    bottomStrip = document.getElementById("bottom-strip");
    titleOverlay = document.getElementById("title-overlay");
    pauseOverlay = document.getElementById("pause-overlay");
    gameoverOverlay = document.getElementById("gameover-overlay");
    btnStart = document.getElementById("btn-start");
    btnRestart = document.getElementById("btn-restart");
    btnResume = document.getElementById("btn-resume");
    btnPauseRestart = document.getElementById("btn-pause-restart");
    btnMute = document.getElementById("btn-mute");
    btnPause = document.getElementById("btn-pause");
    elShift = document.getElementById("hud-shift");
    elScore = document.getElementById("hud-score");
    elGrade = document.getElementById("hud-grade");
    elWaveName = document.getElementById("hud-wave-name");
    elAtpNum = document.getElementById("hud-atp-num");
    elReqNum = document.getElementById("hud-req-num");
    elIntVal = document.getElementById("hud-int-val");
    elIntBar = document.getElementById("hud-int-bar");
    elPrsVal = document.getElementById("hud-prs-val");
    elPrsBar = document.getElementById("hud-prs-bar");
    elTmpVal = document.getElementById("hud-tmp-val");
    elTmpBar = document.getElementById("hud-tmp-bar");
    elAlert = document.getElementById("alert-banner");
    elShiftLabel = document.getElementById("hud-shift-label");
    elShiftFill = document.getElementById("shift-progress-fill");
    elBestLabel = document.getElementById("hud-best-label");
    elGoReason = document.getElementById("gameover-reason");
    elGoScore = document.getElementById("go-score");
    elGoShift = document.getElementById("go-shift");
    elGoGrade = document.getElementById("go-grade");
    elGoBest = document.getElementById("go-best");
    scopeCanvas = document.getElementById("demand-scope");
    scopeCtx = this.scopeCanvas.getContext("2d");
    lastScreen = "";
    constructor(callbacks) {
      this.btnStart.addEventListener("click", () => callbacks.onStart());
      this.btnRestart.addEventListener("click", () => callbacks.onRestart());
      this.btnResume.addEventListener("click", () => callbacks.onTogglePause());
      this.btnPauseRestart.addEventListener("click", () => callbacks.onRestart());
      this.btnPause.addEventListener("click", () => callbacks.onTogglePause());
      this.btnMute.addEventListener("click", () => callbacks.onToggleMute());
    }
    setReady() {
      this.btnStart.disabled = false;
      this.btnStart.textContent = "Start Plant";
    }
    setMuted(muted) {
      this.btnMute.textContent = muted ? "MUTED" : "SFX ON";
    }
    sync(snap, demandHistory, atpHistory) {
      if (snap.screen !== this.lastScreen) {
        this.lastScreen = snap.screen;
        this.titleOverlay.classList.toggle("hud-hidden", snap.screen !== "title");
        this.pauseOverlay.classList.toggle("hud-hidden", snap.screen !== "paused");
        this.gameoverOverlay.classList.toggle("hud-hidden", snap.screen !== "gameover");
        const showHud = snap.screen === "playing" || snap.screen === "paused";
        this.topHud.classList.toggle("hud-hidden", !showHud);
        this.bottomStrip.classList.toggle("hud-hidden", !showHud);
        if (snap.screen === "gameover") {
          this.elGoReason.textContent = snap.gameoverReason;
          this.elGoScore.textContent = String(snap.score);
          this.elGoShift.textContent = String(snap.shift);
          this.elGoGrade.textContent = snap.grade;
          this.elGoBest.textContent = `BEST SCORE: ${snap.bestScore}`;
        }
      }
      if (snap.screen !== "playing" && snap.screen !== "paused") {
        this.elAlert.classList.remove("visible");
        return;
      }
      this.elShift.textContent = String(snap.shift);
      this.elScore.textContent = String(snap.score);
      this.elGrade.textContent = snap.grade;
      this.elWaveName.textContent = snap.spikeActiveTimer > 0 ? "\u26A1 MUSCLE SPIKE" : snap.shiftName;
      this.elAtpNum.textContent = String(snap.atpOutput);
      this.elReqNum.textContent = String(snap.demand);
      this.elIntVal.textContent = `${snap.integrity}%`;
      this.elIntBar.style.width = `${snap.integrity}%`;
      this.elIntBar.style.backgroundColor = snap.integrity < 35 ? "#ff3366" : snap.integrity < 65 ? "#ffbe2e" : "#3ef2a8";
      this.elPrsVal.textContent = `${snap.pressure}%`;
      this.elPrsBar.style.width = `${snap.pressure}%`;
      this.elPrsBar.style.backgroundColor = snap.pressure >= 82 ? "#ff3366" : snap.pressure >= 65 ? "#ff7a18" : "#ffbe2e";
      this.elTmpVal.textContent = `${snap.temperature}%`;
      this.elTmpBar.style.width = `${snap.temperature}%`;
      this.elTmpBar.style.backgroundColor = snap.temperature >= 82 ? "#ff3366" : snap.temperature >= 65 ? "#ff7a18" : "#2ce6ff";
      this.elShiftLabel.textContent = `SHIFT ${snap.shift} \u2022 ${snap.shiftName}`;
      this.elShiftFill.style.width = `${Math.round(snap.shiftProgress * 100)}%`;
      this.elBestLabel.textContent = `BEST: ${snap.bestScore}`;
      if (snap.alertText) {
        this.elAlert.textContent = snap.alertText;
        this.elAlert.className = `visible ${snap.alertKind === "info" ? "info" : snap.alertKind === "spike" ? "spike" : ""}`;
      } else {
        this.elAlert.className = "";
      }
      this.drawScope(demandHistory, atpHistory, snap.spikeWarningTimer > 0);
    }
    drawScope(demandHist, atpHist, spikeWarn) {
      const ctx = this.scopeCtx;
      const w = this.scopeCanvas.width;
      const h = this.scopeCanvas.height;
      ctx.clearRect(0, 0, w, h);
      ctx.strokeStyle = "rgba(44, 230, 255, 0.12)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, h * 0.5);
      ctx.lineTo(w, h * 0.5);
      ctx.stroke();
      const maxVal = Math.max(85, ...demandHist, ...atpHist) * 1.1;
      const n = demandHist.length;
      if (n < 2) return;
      const mapY = (val) => h - 4 - Math.min(val, maxVal) / maxVal * (h - 8);
      ctx.beginPath();
      for (let i = 0; i < n; i++) {
        const x = i / (n - 1) * w;
        const y = mapY(atpHist[i]);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = "#ff7a18";
      ctx.lineWidth = 2.2;
      ctx.stroke();
      ctx.lineTo(w, h);
      ctx.lineTo(0, h);
      ctx.closePath();
      ctx.fillStyle = "rgba(255, 122, 24, 0.18)";
      ctx.fill();
      ctx.beginPath();
      for (let i = 0; i < n; i++) {
        const x = i / (n - 1) * w;
        const y = mapY(demandHist[i]);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = spikeWarn ? "#ffbe2e" : "#2ce6ff";
      ctx.lineWidth = 2.2;
      ctx.setLineDash([5, 3]);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  };

  // src/scenes/PlantScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());

  // src/shifts.ts
  var SHIFT_PRESETS = [
    {
      shift: 1,
      name: "RESTING TONE",
      duration: 36,
      baseDemand: 24,
      spikeHeight: 16,
      spikeInterval: 15,
      hazardRate: 0.45,
      pressureSpikeChance: 0.35,
      heatSurgeChance: 0.3,
      sparkChance: 0.35
    },
    {
      shift: 2,
      name: "BRISK STRIDE",
      duration: 40,
      baseDemand: 32,
      spikeHeight: 24,
      spikeInterval: 13.5,
      hazardRate: 0.65,
      pressureSpikeChance: 0.35,
      heatSurgeChance: 0.35,
      sparkChance: 0.3
    },
    {
      shift: 3,
      name: "SPRINT BURST",
      duration: 44,
      baseDemand: 40,
      spikeHeight: 32,
      spikeInterval: 12,
      hazardRate: 0.85,
      pressureSpikeChance: 0.34,
      heatSurgeChance: 0.33,
      sparkChance: 0.33
    },
    {
      shift: 4,
      name: "HEAVY LIFT",
      duration: 46,
      baseDemand: 47,
      spikeHeight: 38,
      spikeInterval: 11,
      hazardRate: 1.05,
      pressureSpikeChance: 0.34,
      heatSurgeChance: 0.33,
      sparkChance: 0.33
    },
    {
      shift: 5,
      name: "HIIT OVERLOAD",
      duration: 50,
      baseDemand: 54,
      spikeHeight: 44,
      spikeInterval: 10,
      hazardRate: 1.25,
      pressureSpikeChance: 0.33,
      heatSurgeChance: 0.34,
      sparkChance: 0.33
    }
  ];
  function getShiftConfig(shiftNumber) {
    if (shiftNumber <= SHIFT_PRESETS.length) {
      return SHIFT_PRESETS[Math.max(0, shiftNumber - 1)];
    }
    const extra = shiftNumber - SHIFT_PRESETS.length;
    return {
      shift: shiftNumber,
      name: `PEAK SURGE ${shiftNumber}`,
      duration: 52,
      baseDemand: Math.min(82, 54 + extra * 5),
      spikeHeight: Math.min(58, 44 + extra * 3.5),
      spikeInterval: Math.max(7.2, 10 - extra * 0.45),
      hazardRate: Math.min(2.2, 1.25 + extra * 0.18),
      pressureSpikeChance: 0.33,
      heatSurgeChance: 0.34,
      sparkChance: 0.33
    };
  }
  function computeEfficiencyGrade(efficiency) {
    if (efficiency >= 92) return "S";
    if (efficiency >= 80) return "A";
    if (efficiency >= 66) return "B";
    if (efficiency >= 50) return "C";
    return "D";
  }

  // src/simulation.ts
  var LOGICAL_W = 1280;
  var LOGICAL_H = 720;
  var NODE_POS = {
    glucose: { x: 160, y: 255 },
    oxygen: { x: 160, y: 495 },
    etcHub: { x: 350, y: 375 },
    turbines: [
      { x: 635, y: 195, label: "TURBINE A", hotkey: "Q" },
      { x: 635, y: 375, label: "TURBINE B", hotkey: "W" },
      { x: 635, y: 555, label: "TURBINE C", hotkey: "E" }
    ],
    steamValve: { x: 885, y: 195 },
    coolantPump: { x: 885, y: 555 },
    antioxidant: { x: 365, y: 575 },
    outputBus: { x: 895, y: 375 },
    storageCell: { x: 1095, y: 335 },
    divertSwitch: { x: 1095, y: 495 }
  };
  var SPARK_SPOTS = [
    { x: 485, y: 220 },
    { x: 485, y: 520 },
    { x: 765, y: 270 },
    { x: 765, y: 480 },
    { x: 465, y: 375 },
    { x: 775, y: 375 }
  ];
  function clamp(v, min, max) {
    return v < min ? min : v > max ? max : v;
  }
  var PlantSimulation = class {
    screen = "title";
    score = 0;
    bestScore = 0;
    shift = 1;
    shiftElapsed = 0;
    integrity = 100;
    pressure = 22;
    temperature = 26;
    glucose = 62;
    oxygen = 62;
    protonGradient = 56;
    storageAtp = 35;
    divertStorage = false;
    atpOutput = 28;
    demand = 24;
    efficiency = 92;
    burstTimer = 0;
    coolantTimer = 0;
    steamCooldown = 0;
    coolantCooldown = 0;
    antioxidantCooldown = 0;
    spikeCountdown = 11;
    spikeWarningTimer = 0;
    spikeActiveTimer = 0;
    hazardTimer = 7.5;
    simTime = 0;
    gameoverReason = "";
    alertText = "";
    alertKind = "none";
    alertHoldTimer = 0;
    turbines = [];
    sparks = [];
    events = [];
    // Rolling oscilloscope history (60 samples)
    demandHistory = [];
    atpHistory = [];
    historyAccum = 0;
    nextSparkId = 1;
    rngState = 1337;
    constructor(bestScore = 0) {
      this.bestScore = bestScore;
      this.resetRun("title");
    }
    rand() {
      this.rngState = this.rngState * 48271 % 2147483647;
      return (this.rngState - 1) / 2147483646;
    }
    resetRun(targetScreen = "playing") {
      this.screen = targetScreen;
      this.score = 0;
      this.shift = 1;
      this.shiftElapsed = 0;
      this.integrity = 100;
      this.pressure = 22;
      this.temperature = 26;
      this.glucose = 65;
      this.oxygen = 65;
      this.protonGradient = 58;
      this.storageAtp = 40;
      this.divertStorage = false;
      this.atpOutput = 28;
      this.demand = 24;
      this.efficiency = 92;
      this.burstTimer = 0;
      this.coolantTimer = 0;
      this.steamCooldown = 0;
      this.coolantCooldown = 0;
      this.antioxidantCooldown = 0;
      this.spikeCountdown = 11;
      this.spikeWarningTimer = 0;
      this.spikeActiveTimer = 0;
      this.hazardTimer = 8;
      this.simTime = 0;
      this.gameoverReason = "";
      this.alertText = "";
      this.alertKind = "none";
      this.alertHoldTimer = 0;
      this.sparks = [];
      this.events = [];
      this.nextSparkId = 1;
      this.rngState = 1337;
      this.turbines = NODE_POS.turbines.map((t, i) => ({
        id: i,
        label: t.label,
        hotkey: t.hotkey,
        enabled: true,
        rpm: 0.48,
        angle: i * 1.1,
        overdriveTimer: 0,
        atpOutput: 9,
        nx: t.x,
        ny: t.y
      }));
      this.demandHistory = new Array(64).fill(24);
      this.atpHistory = new Array(64).fill(28);
      this.historyAccum = 0;
    }
    drainEvents() {
      if (this.events.length === 0) return [];
      const out = this.events;
      this.events = [];
      return out;
    }
    emit(ev) {
      this.events.push(ev);
    }
    setBanner(text, kind, duration = 2.4) {
      this.alertText = text;
      this.alertKind = kind;
      this.alertHoldTimer = duration;
    }
    // --- Player Interactive Actions ---
    feedGlucose() {
      if (this.screen !== "playing") return false;
      this.glucose = clamp(this.glucose + 26, 0, 100);
      this.emit({
        type: "fuel_glucose",
        nx: NODE_POS.glucose.x,
        ny: NODE_POS.glucose.y,
        text: "+GLUCOSE",
        color: "#ffbe2e"
      });
      return true;
    }
    feedOxygen() {
      if (this.screen !== "playing") return false;
      this.oxygen = clamp(this.oxygen + 26, 0, 100);
      this.emit({
        type: "fuel_oxygen",
        nx: NODE_POS.oxygen.x,
        ny: NODE_POS.oxygen.y,
        text: "+OXYGEN",
        color: "#2ce6ff"
      });
      return true;
    }
    boostTurbine(index) {
      if (this.screen !== "playing") return false;
      const t = this.turbines[index];
      if (!t) return false;
      if (!t.enabled) {
        t.enabled = true;
      }
      t.overdriveTimer = 4.6;
      this.pressure = clamp(this.pressure + 4.5, 0, 100);
      this.temperature = clamp(this.temperature + 3.5, 0, 100);
      this.emit({
        type: "turbine_boost",
        nx: t.nx,
        ny: t.ny,
        text: "OVERDRIVE!",
        color: "#ff7a18"
      });
      return true;
    }
    toggleTurbine(index) {
      if (this.screen !== "playing") return false;
      const t = this.turbines[index];
      if (!t) return false;
      t.enabled = !t.enabled;
      this.emit({
        type: "turbine_toggle",
        nx: t.nx,
        ny: t.ny,
        text: t.enabled ? "GATE OPEN" : "GATE SHUT",
        color: t.enabled ? "#3ef2a8" : "#a9a4d4"
      });
      return true;
    }
    toggleDivertStorage() {
      if (this.screen !== "playing") return false;
      this.divertStorage = !this.divertStorage;
      this.emit({
        type: "turbine_toggle",
        nx: NODE_POS.divertSwitch.x,
        ny: NODE_POS.divertSwitch.y,
        text: this.divertStorage ? "STORING ATP" : "DIRECT BUS",
        color: "#2ce6ff"
      });
      return true;
    }
    triggerStorageBurst() {
      if (this.screen !== "playing") return false;
      if (this.storageAtp < 18) {
        this.setBanner("LOW STORAGE CHARGE (NEED 18%)", "info", 1.5);
        return false;
      }
      const spent = Math.min(this.storageAtp, 55);
      this.storageAtp = clamp(this.storageAtp - spent, 0, 100);
      this.burstTimer = Math.max(this.burstTimer, 2.4 + spent / 55 * 1.4);
      this.emit({
        type: "storage_burst",
        nx: NODE_POS.storageCell.x,
        ny: NODE_POS.storageCell.y,
        text: "ATP BURST!",
        color: "#ffbe2e"
      });
      return true;
    }
    releaseSteamValve() {
      if (this.screen !== "playing") return false;
      if (this.steamCooldown > 0) return false;
      const before = this.pressure;
      this.pressure = clamp(this.pressure - 38, 8, 100);
      this.steamCooldown = 1.6;
      if (before > 72) {
        this.score += 35;
      }
      this.emit({
        type: "steam_vent",
        nx: NODE_POS.steamValve.x,
        ny: NODE_POS.steamValve.y,
        text: "STEAM VENTED",
        color: "#e6f7ff"
      });
      return true;
    }
    cycleCoolant() {
      if (this.screen !== "playing") return false;
      if (this.coolantCooldown > 0) return false;
      const before = this.temperature;
      this.coolantTimer = 3.2;
      this.coolantCooldown = 2.4;
      this.temperature = clamp(this.temperature - 16, 14, 100);
      if (before > 72) {
        this.score += 35;
      }
      this.emit({
        type: "coolant_cycle",
        nx: NODE_POS.coolantPump.x,
        ny: NODE_POS.coolantPump.y,
        text: "COOLANT FLOW",
        color: "#2ce6ff"
      });
      return true;
    }
    deployAntioxidant(specificSparkId) {
      if (this.screen !== "playing") return false;
      if (specificSparkId !== void 0) {
        const idx = this.sparks.findIndex((s) => s.id === specificSparkId);
        if (idx >= 0) {
          const sp = this.sparks[idx];
          this.sparks.splice(idx, 1);
          this.score += 45;
          this.emit({
            type: "antioxidant_quench",
            nx: sp.nx,
            ny: sp.ny,
            text: "QUENCHED!",
            color: "#3ef2a8"
          });
          return true;
        }
        return false;
      }
      if (this.antioxidantCooldown > 0) return false;
      const count = this.sparks.length;
      this.sparks = [];
      this.antioxidantCooldown = 2;
      if (count > 0) {
        this.score += count * 45;
      }
      this.emit({
        type: "antioxidant_quench",
        nx: NODE_POS.antioxidant.x,
        ny: NODE_POS.antioxidant.y,
        text: count > 0 ? `QUENCHED x${count}` : "ANTIOXIDANT PULSE",
        color: "#3ef2a8"
      });
      return true;
    }
    spawnSpark() {
      if (this.sparks.length >= 4) return;
      const occupied = new Set(this.sparks.map((s) => `${s.nx},${s.ny}`));
      const free = SPARK_SPOTS.filter((p) => !occupied.has(`${p.x},${p.y}`));
      const spot = free.length > 0 ? free[Math.floor(this.rand() * free.length)] : SPARK_SPOTS[Math.floor(this.rand() * SPARK_SPOTS.length)];
      this.sparks.push({
        id: this.nextSparkId++,
        nx: spot.x,
        ny: spot.y,
        age: 0,
        intensity: 1
      });
      this.emit({
        type: "spark_spawn",
        nx: spot.x,
        ny: spot.y,
        text: "ROS SPARK!",
        color: "#ff3366"
      });
    }
    // --- Deterministic Step ---
    step(dt) {
      if (dt <= 0) return;
      const clampedDt = Math.min(dt, 0.1);
      this.simTime += clampedDt;
      if (this.screen === "title") {
        for (const t of this.turbines) {
          t.rpm = 0.45 + 0.08 * Math.sin(this.simTime * 1.4 + t.id);
          t.angle += t.rpm * 5.2 * clampedDt;
        }
        return;
      }
      if (this.screen !== "playing") return;
      const cfg = getShiftConfig(this.shift);
      this.steamCooldown = Math.max(0, this.steamCooldown - clampedDt);
      this.coolantCooldown = Math.max(0, this.coolantCooldown - clampedDt);
      this.antioxidantCooldown = Math.max(0, this.antioxidantCooldown - clampedDt);
      this.burstTimer = Math.max(0, this.burstTimer - clampedDt);
      this.coolantTimer = Math.max(0, this.coolantTimer - clampedDt);
      if (this.alertHoldTimer > 0) {
        this.alertHoldTimer = Math.max(0, this.alertHoldTimer - clampedDt);
      }
      const fuelPair = Math.min(this.glucose, this.oxygen);
      const etcRate = fuelPair > 4 ? 10.5 + fuelPair / 100 * 18.5 : fuelPair * 2.2;
      const fuelBurn = etcRate * 0.42 * clampedDt;
      this.glucose = clamp(this.glucose - fuelBurn, 0, 100);
      this.oxygen = clamp(this.oxygen - fuelBurn * 0.96, 0, 100);
      this.glucose = clamp(this.glucose - 0.6 * clampedDt, 0, 100);
      this.oxygen = clamp(this.oxygen - 0.6 * clampedDt, 0, 100);
      const protonPumped = etcRate * 1.12 * clampedDt;
      this.protonGradient = clamp(this.protonGradient + protonPumped, 0, 100);
      let totalTurbineAtp = 0;
      let totalProtonDrain = 0;
      let overdrivenCount = 0;
      for (const t of this.turbines) {
        if (t.overdriveTimer > 0) {
          t.overdriveTimer = Math.max(0, t.overdriveTimer - clampedDt);
          overdrivenCount++;
        }
        if (!t.enabled) {
          t.rpm = Math.max(0, t.rpm - 1.8 * clampedDt);
          t.atpOutput = 0;
          t.angle += t.rpm * 7.5 * clampedDt;
          continue;
        }
        const boostMult = t.overdriveTimer > 0 ? 1.68 : 1;
        const targetRpm = clamp(this.protonGradient / 82 * boostMult, 0.04, 1.35);
        t.rpm += (targetRpm - t.rpm) * Math.min(1, 5.5 * clampedDt);
        t.angle += t.rpm * 7.6 * clampedDt;
        const atp = t.rpm * 19.5;
        t.atpOutput = atp;
        totalTurbineAtp += atp;
        totalProtonDrain += t.rpm * 5.8 * clampedDt;
      }
      this.protonGradient = clamp(this.protonGradient - totalProtonDrain, 0, 100);
      this.spikeCountdown -= clampedDt;
      if (this.spikeCountdown <= 2.6 && this.spikeWarningTimer <= 0 && this.spikeActiveTimer <= 0) {
        this.spikeWarningTimer = 2.6;
        this.emit({ type: "muscle_spike_warn" });
        this.setBanner("INCOMING MUSCLE ENERGY SPIKE!", "spike", 2.5);
      }
      if (this.spikeWarningTimer > 0) {
        this.spikeWarningTimer = Math.max(0, this.spikeWarningTimer - clampedDt);
      }
      if (this.spikeCountdown <= 0) {
        this.spikeActiveTimer = 5;
        this.spikeCountdown = cfg.spikeInterval;
        this.emit({ type: "muscle_spike_hit" });
        this.setBanner("MUSCLE SPIKE ACTIVE \u2014 SURGE ATP!", "spike", 2.6);
      }
      if (this.spikeActiveTimer > 0) {
        this.spikeActiveTimer = Math.max(0, this.spikeActiveTimer - clampedDt);
      }
      const waveRipple = Math.sin(this.simTime * 1.15) * 4.5 + Math.cos(this.simTime * 0.45) * 3;
      const spikePulse = this.spikeActiveTimer > 0 ? cfg.spikeHeight * Math.sin(clamp((5 - this.spikeActiveTimer) / 5, 0, 1) * Math.PI) : 0;
      this.demand = Math.max(12, cfg.baseDemand + waveRipple + spikePulse);
      const burstBonus = this.burstTimer > 0 ? 52 : 0;
      let busAtp = totalTurbineAtp;
      if (this.divertStorage && this.burstTimer <= 0) {
        const diverted = busAtp * 0.38;
        busAtp -= diverted;
        this.storageAtp = clamp(this.storageAtp + diverted * 0.52 * clampedDt, 0, 100);
      }
      const rawTotal = busAtp + burstBonus;
      if (rawTotal > this.demand + 4 && this.burstTimer <= 0) {
        const surplus = rawTotal - this.demand;
        this.storageAtp = clamp(this.storageAtp + surplus * 0.35 * clampedDt, 0, 100);
      }
      this.atpOutput = rawTotal;
      const pressureGain = (this.protonGradient > 68 ? (this.protonGradient - 68) * 0.24 : 0) + overdrivenCount * 3.8 + (etcRate > 20 ? 1.8 : 0);
      const pressureDecay = 3.2;
      this.pressure = clamp(this.pressure + (pressureGain - pressureDecay) * clampedDt, 8, 100);
      const tempGain = etcRate * 0.14 + overdrivenCount * 3.6 + this.sparks.length * 1.4;
      const tempCooling = this.coolantTimer > 0 ? 17.5 : 3.4;
      this.temperature = clamp(this.temperature + (tempGain - tempCooling) * clampedDt, 14, 100);
      this.hazardTimer -= clampedDt * cfg.hazardRate;
      if (this.hazardTimer <= 0) {
        this.hazardTimer = 6.8 + this.rand() * 3.6;
        const roll = this.rand();
        if (roll < cfg.pressureSpikeChance) {
          this.pressure = clamp(this.pressure + 26, 0, 100);
          this.emit({ type: "pressure_spike", nx: NODE_POS.steamValve.x, ny: NODE_POS.steamValve.y });
          this.setBanner("PRESSURE SPIKE \u2014 VENT STEAM VALVE!", "danger", 2.8);
        } else if (roll < cfg.pressureSpikeChance + cfg.heatSurgeChance) {
          this.temperature = clamp(this.temperature + 26, 0, 100);
          this.emit({ type: "heat_surge", nx: NODE_POS.coolantPump.x, ny: NODE_POS.coolantPump.y });
          this.setBanner("HEAT SURGE \u2014 CYCLE COOLANT!", "danger", 2.8);
        } else {
          this.spawnSpark();
          this.setBanner("FREE-RADICAL SPARKS \u2014 DEPLOY ANTIOXIDANT!", "danger", 2.8);
        }
      }
      const fuelImbalance = this.glucose - this.oxygen;
      if ((fuelImbalance > 32 || this.temperature > 78) && this.sparks.length < 4) {
        if (this.rand() < (0.28 + (this.temperature > 78 ? 0.25 : 0)) * clampedDt) {
          this.spawnSpark();
        }
      }
      for (const s of this.sparks) {
        s.age += clampedDt;
        s.intensity = 0.85 + 0.25 * Math.sin(s.age * 14);
      }
      let damagePerSec = 0;
      let damageCause = "";
      if (this.pressure >= 88) {
        const d = (this.pressure - 84) * 0.42;
        damagePerSec += d;
        damageCause = "Membrane ruptured under extreme proton pressure.";
      }
      if (this.temperature >= 88) {
        const d = (this.temperature - 84) * 0.42;
        damagePerSec += d;
        damageCause = "Thermal overload denatured the ATP-synthase membranes.";
      }
      if (this.sparks.length > 0) {
        const d = this.sparks.length * 2.45;
        damagePerSec += d;
        if (!damageCause) damageCause = "Unquenched free-radical sparks corroded the inner membrane.";
      }
      const ratio = this.atpOutput / Math.max(1, this.demand);
      if (ratio >= 0.88) {
        const effTarget = clamp(78 + Math.min(22, (ratio - 0.88) * 55) - this.sparks.length * 6, 0, 100);
        this.efficiency += (effTarget - this.efficiency) * Math.min(1, 0.9 * clampedDt);
        const rateScore = (18 + this.shift * 5) * (this.spikeActiveTimer > 0 ? 1.8 : 1);
        this.score += rateScore * clampedDt;
        if (damagePerSec === 0 && this.integrity < 100) {
          this.integrity = clamp(this.integrity + 1.2 * clampedDt, 0, 100);
        }
      } else if (ratio < 0.72) {
        this.efficiency = clamp(this.efficiency - 9.5 * clampedDt, 0, 100);
        damagePerSec += (0.72 - ratio) * 7.2;
        if (!damageCause) damageCause = "Sustained ATP deficit caused cellular energy collapse.";
      } else {
        this.score += (8 + this.shift * 2) * clampedDt;
      }
      if (damagePerSec > 0) {
        this.integrity = clamp(this.integrity - damagePerSec * clampedDt, 0, 100);
      }
      if (this.alertHoldTimer <= 0) {
        if (this.pressure >= 78) {
          this.alertText = "HIGH PRESSURE \u2014 RELEASE STEAM VALVE [3]";
          this.alertKind = "danger";
        } else if (this.temperature >= 78) {
          this.alertText = "OVERHEATING \u2014 CYCLE COOLANT [4]";
          this.alertKind = "danger";
        } else if (this.sparks.length > 0) {
          this.alertText = `FREE-RADICAL SPARKS (${this.sparks.length}) \u2014 ANTIOXIDANT [5]`;
          this.alertKind = "danger";
        } else if (ratio < 0.75) {
          this.alertText = "LOW ATP OUTPUT \u2014 FEED FUEL [1]/[2] OR BOOST TURBINES";
          this.alertKind = "spike";
        } else {
          this.alertText = "";
          this.alertKind = "none";
        }
      }
      this.shiftElapsed += clampedDt;
      if (this.shiftElapsed >= cfg.duration) {
        this.shiftElapsed = 0;
        this.shift += 1;
        const shiftBonus = 150 + this.shift * 50;
        this.score += shiftBonus;
        this.integrity = clamp(this.integrity + 12, 0, 100);
        const nextCfg = getShiftConfig(this.shift);
        this.setBanner(`SHIFT ${this.shift}: ${nextCfg.name} (+${shiftBonus} PTS)`, "info", 3.2);
        this.emit({ type: "shift_clear", text: `SHIFT ${this.shift}` });
      }
      const roundedScore = Math.floor(this.score);
      if (roundedScore > this.bestScore) {
        this.bestScore = roundedScore;
      }
      this.historyAccum += clampedDt;
      if (this.historyAccum >= 0.12) {
        this.historyAccum -= 0.12;
        this.demandHistory.push(this.demand);
        this.atpHistory.push(this.atpOutput);
        if (this.demandHistory.length > 64) this.demandHistory.shift();
        if (this.atpHistory.length > 64) this.atpHistory.shift();
      }
      if (this.integrity <= 0) {
        this.integrity = 0;
        this.screen = "gameover";
        this.gameoverReason = damageCause || "Membrane integrity fell to critical levels.";
        this.emit({ type: "gameover" });
      }
    }
    getSnapshot() {
      const cfg = getShiftConfig(this.shift);
      const avgRpm = this.turbines.reduce((acc, t) => acc + t.rpm, 0) / Math.max(1, this.turbines.length);
      return {
        screen: this.screen,
        score: Math.floor(this.score),
        bestScore: Math.floor(this.bestScore),
        lives: Math.ceil(this.integrity / 34),
        shift: this.shift,
        shiftName: cfg.name,
        shiftProgress: clamp(this.shiftElapsed / cfg.duration, 0, 1),
        efficiency: Math.round(this.efficiency),
        grade: computeEfficiencyGrade(this.efficiency),
        integrity: Math.round(this.integrity),
        pressure: Math.round(this.pressure),
        temperature: Math.round(this.temperature),
        glucose: Math.round(this.glucose),
        oxygen: Math.round(this.oxygen),
        protonGradient: Math.round(this.protonGradient),
        atpOutput: Math.round(this.atpOutput),
        demand: Math.round(this.demand),
        storageAtp: Math.round(this.storageAtp),
        divertStorage: this.divertStorage,
        burstTimer: Number(this.burstTimer.toFixed(2)),
        coolantTimer: Number(this.coolantTimer.toFixed(2)),
        steamCooldown: Number(this.steamCooldown.toFixed(2)),
        coolantCooldown: Number(this.coolantCooldown.toFixed(2)),
        antioxidantCooldown: Number(this.antioxidantCooldown.toFixed(2)),
        spikeWarningTimer: Number(this.spikeWarningTimer.toFixed(2)),
        spikeActiveTimer: Number(this.spikeActiveTimer.toFixed(2)),
        sparksCount: this.sparks.length,
        avgRpm: Number(avgRpm.toFixed(2)),
        alertText: this.alertText,
        alertKind: this.alertKind,
        gameoverReason: this.gameoverReason,
        player: { x: NODE_POS.etcHub.x, y: NODE_POS.etcHub.y }
      };
    }
  };

  // src/scenes/PlantScene.ts
  var PlantScene = class extends import_phaser.default.Scene {
    sim;
    audio;
    onReadyCallback;
    onStateChanged;
    bgImage;
    worldContainer;
    pipeGfx;
    flowGfx;
    fxGfx;
    glucoseNode;
    oxygenNode;
    steamNode;
    coolantNode;
    antioxidantNode;
    storageNode;
    divertGfx;
    divertLabel;
    glucoseMeter;
    oxygenMeter;
    protonMeter;
    storageMeter;
    steamMeter;
    coolantMeter;
    antiMeter;
    turbineVisuals = [];
    sparkVisuals = /* @__PURE__ */ new Map();
    flowParticles = [];
    floatingLabels = [];
    pipePaths = [];
    isTouchDevice = false;
    padCooldowns = /* @__PURE__ */ new Map();
    resizeHandler;
    worldScale = 1;
    worldOffsetX = 0;
    worldOffsetY = 0;
    constructor() {
      super({ key: "PlantScene" });
    }
    configure(sim, audio, onReady, onStateChanged) {
      this.sim = sim;
      this.audio = audio;
      this.onReadyCallback = onReady;
      this.onStateChanged = onStateChanged;
    }
    preload() {
      this.load.image("mito_bg", "assets/backgrounds/mito_bg.png");
      this.load.image("turbine_housing", "assets/sprites/turbine_housing.png");
      this.load.image("turbine_rotor", "assets/sprites/turbine_rotor.png");
      this.load.image("fuel_node", "assets/sprites/fuel_node.png");
      this.load.image("storage_cell", "assets/sprites/storage_cell.png");
      this.load.image("control_valve", "assets/sprites/control_valve.png");
      this.load.image("radical_spark", "assets/sprites/radical_spark.png");
    }
    create() {
      this.isTouchDevice = typeof window !== "undefined" && window.matchMedia && window.matchMedia("(pointer: coarse)").matches;
      this.turbineVisuals = [];
      this.sparkVisuals.clear();
      this.floatingLabels = [];
      this.flowParticles = [];
      this.bgImage = this.add.image(0, 0, "mito_bg").setOrigin(0.5, 0.5).setDepth(0);
      this.worldContainer = this.add.container(0, 0).setDepth(2);
      this.pipeGfx = this.add.graphics();
      this.flowGfx = this.add.graphics();
      this.fxGfx = this.add.graphics();
      this.worldContainer.add([this.pipeGfx, this.flowGfx, this.fxGfx]);
      this.buildPipePaths();
      this.buildNodes();
      this.seedFlowParticles();
      this.bindKeyboard();
      this.applyLayout(this.scale.width, this.scale.height);
      this.resizeHandler = (gameSize) => {
        this.applyLayout(gameSize.width, gameSize.height);
      };
      this.scale.on("resize", this.resizeHandler);
      this.events.once("shutdown", () => {
        if (this.resizeHandler) {
          this.scale.off("resize", this.resizeHandler);
          this.resizeHandler = void 0;
        }
        this.sparkVisuals.clear();
        this.floatingLabels = [];
      });
      this.onReadyCallback?.();
    }
    hk(key) {
      return this.isTouchDevice ? "" : ` [${key}]`;
    }
    buildPipePaths() {
      const P = import_phaser.default.Math.Vector2;
      const etc = NODE_POS.etcHub;
      const bus = NODE_POS.outputBus;
      this.pipePaths = [
        // 0: Glucose -> ETC Hub
        new import_phaser.default.Curves.QuadraticBezier(
          new P(NODE_POS.glucose.x + 42, NODE_POS.glucose.y),
          new P(260, NODE_POS.glucose.y + 18),
          new P(etc.x - 28, etc.y - 14)
        ),
        // 1: Oxygen -> ETC Hub
        new import_phaser.default.Curves.QuadraticBezier(
          new P(NODE_POS.oxygen.x + 42, NODE_POS.oxygen.y),
          new P(260, NODE_POS.oxygen.y - 18),
          new P(etc.x - 28, etc.y + 14)
        ),
        // 2,3,4: ETC Hub -> 3 Turbines
        new import_phaser.default.Curves.QuadraticBezier(
          new P(etc.x + 26, etc.y - 14),
          new P(475, 200),
          new P(NODE_POS.turbines[0].x - 56, NODE_POS.turbines[0].y)
        ),
        new import_phaser.default.Curves.QuadraticBezier(
          new P(etc.x + 30, etc.y),
          new P(490, 375),
          new P(NODE_POS.turbines[1].x - 56, NODE_POS.turbines[1].y)
        ),
        new import_phaser.default.Curves.QuadraticBezier(
          new P(etc.x + 26, etc.y + 14),
          new P(475, 550),
          new P(NODE_POS.turbines[2].x - 56, NODE_POS.turbines[2].y)
        ),
        // 5,6,7: 3 Turbines -> Output Bus
        new import_phaser.default.Curves.QuadraticBezier(
          new P(NODE_POS.turbines[0].x + 56, NODE_POS.turbines[0].y),
          new P(785, 225),
          new P(bus.x - 24, bus.y - 14)
        ),
        new import_phaser.default.Curves.QuadraticBezier(
          new P(NODE_POS.turbines[1].x + 56, NODE_POS.turbines[1].y),
          new P(770, 375),
          new P(bus.x - 24, bus.y)
        ),
        new import_phaser.default.Curves.QuadraticBezier(
          new P(NODE_POS.turbines[2].x + 56, NODE_POS.turbines[2].y),
          new P(785, 525),
          new P(bus.x - 24, bus.y + 14)
        ),
        // 8: Output Bus -> Storage Cell
        new import_phaser.default.Curves.QuadraticBezier(
          new P(bus.x + 24, bus.y),
          new P(995, 350),
          new P(NODE_POS.storageCell.x - 58, NODE_POS.storageCell.y)
        ),
        // 9: Coolant Loop along lower membrane
        new import_phaser.default.Curves.QuadraticBezier(
          new P(NODE_POS.coolantPump.x - 42, NODE_POS.coolantPump.y + 18),
          new P(635, 675),
          new P(NODE_POS.antioxidant.x + 44, NODE_POS.antioxidant.y + 12)
        )
      ];
    }
    createNodeLabel(x, y, text, color = "#f4f3ff", size = "14px") {
      const t = this.add.text(x, y, text, {
        fontFamily: "ChakraPetch, sans-serif",
        fontSize: size,
        fontStyle: "bold",
        color,
        stroke: "#09061a",
        strokeThickness: 4
      }).setOrigin(0.5, 0.5);
      this.worldContainer.add(t);
      return t;
    }
    buildNodes() {
      this.glucoseNode = this.add.image(NODE_POS.glucose.x, NODE_POS.glucose.y, "fuel_node").setDisplaySize(108, 108).setTint(16763228).setInteractive({ useHandCursor: true });
      this.glucoseNode.on("pointerdown", () => this.handleAction("glucose"));
      this.worldContainer.add(this.glucoseNode);
      this.createNodeLabel(NODE_POS.glucose.x, NODE_POS.glucose.y - 66, `GLUCOSE${this.hk("1")}`, "#ffbe2e", "15px");
      this.glucoseMeter = this.createNodeLabel(NODE_POS.glucose.x, NODE_POS.glucose.y + 66, "65%", "#ffe8b0", "14px");
      this.oxygenNode = this.add.image(NODE_POS.oxygen.x, NODE_POS.oxygen.y, "fuel_node").setDisplaySize(108, 108).setTint(5041919).setInteractive({ useHandCursor: true });
      this.oxygenNode.on("pointerdown", () => this.handleAction("oxygen"));
      this.worldContainer.add(this.oxygenNode);
      this.createNodeLabel(NODE_POS.oxygen.x, NODE_POS.oxygen.y - 66, `OXYGEN${this.hk("2")}`, "#2ce6ff", "15px");
      this.oxygenMeter = this.createNodeLabel(NODE_POS.oxygen.x, NODE_POS.oxygen.y + 66, "65%", "#bff8ff", "14px");
      this.createNodeLabel(NODE_POS.etcHub.x, NODE_POS.etcHub.y - 44, "ETC CHAIN", "#ffb347", "13px");
      this.protonMeter = this.createNodeLabel(NODE_POS.etcHub.x, NODE_POS.etcHub.y + 44, "H+ 58%", "#ff9d3b", "14px");
      NODE_POS.turbines.forEach((pos, idx) => {
        const housing = this.add.image(pos.x, pos.y, "turbine_housing").setDisplaySize(134, 134);
        const rotor = this.add.image(pos.x, pos.y, "turbine_rotor").setDisplaySize(98, 98);
        const ring = this.add.graphics();
        const hitZone = this.add.zone(pos.x, pos.y, 136, 136).setInteractive({ useHandCursor: true });
        hitZone.on("pointerdown", (pointer) => {
          if (pointer.rightButtonDown()) {
            this.handleAction(`toggle_turbine_${idx}`);
          } else {
            this.handleAction(`turbine_${idx}`);
          }
        });
        this.worldContainer.add([housing, rotor, ring, hitZone]);
        const label = this.createNodeLabel(pos.x, pos.y - 78, `${pos.label}${this.hk(pos.hotkey)}`, "#ffd599", "13px");
        const status = this.createNodeLabel(pos.x, pos.y + 78, "9 ATP/s", "#ff9e3d", "13px");
        this.turbineVisuals.push({ housing, rotor, ring, label, status, hitZone });
      });
      this.steamNode = this.add.image(NODE_POS.steamValve.x, NODE_POS.steamValve.y, "control_valve").setDisplaySize(96, 96).setTint(16765565).setInteractive({ useHandCursor: true });
      this.steamNode.on("pointerdown", () => this.handleAction("steam"));
      this.worldContainer.add(this.steamNode);
      this.createNodeLabel(NODE_POS.steamValve.x, NODE_POS.steamValve.y - 60, `STEAM VALVE${this.hk("3")}`, "#ffbe2e", "14px");
      this.steamMeter = this.createNodeLabel(NODE_POS.steamValve.x, NODE_POS.steamValve.y + 60, "READY", "#e6f7ff", "13px");
      this.coolantNode = this.add.image(NODE_POS.coolantPump.x, NODE_POS.coolantPump.y, "control_valve").setDisplaySize(96, 96).setTint(2942719).setInteractive({ useHandCursor: true });
      this.coolantNode.on("pointerdown", () => this.handleAction("coolant"));
      this.worldContainer.add(this.coolantNode);
      this.createNodeLabel(NODE_POS.coolantPump.x, NODE_POS.coolantPump.y - 60, `COOLANT${this.hk("4")}`, "#2ce6ff", "14px");
      this.coolantMeter = this.createNodeLabel(NODE_POS.coolantPump.x, NODE_POS.coolantPump.y + 60, "READY", "#bff8ff", "13px");
      this.antioxidantNode = this.add.image(NODE_POS.antioxidant.x, NODE_POS.antioxidant.y, "control_valve").setDisplaySize(90, 90).setTint(4125352).setInteractive({ useHandCursor: true });
      this.antioxidantNode.on("pointerdown", () => this.handleAction("antioxidant"));
      this.worldContainer.add(this.antioxidantNode);
      this.createNodeLabel(NODE_POS.antioxidant.x, NODE_POS.antioxidant.y - 56, `ANTIOXIDANT${this.hk("5")}`, "#3ef2a8", "14px");
      this.antiMeter = this.createNodeLabel(NODE_POS.antioxidant.x, NODE_POS.antioxidant.y + 56, "READY", "#c8ffe8", "13px");
      this.storageNode = this.add.image(NODE_POS.storageCell.x, NODE_POS.storageCell.y, "storage_cell").setDisplaySize(124, 124).setInteractive({ useHandCursor: true });
      this.storageNode.on("pointerdown", () => this.handleAction("burst"));
      this.worldContainer.add(this.storageNode);
      this.createNodeLabel(NODE_POS.storageCell.x, NODE_POS.storageCell.y - 74, `ATP STORAGE${this.hk("SPACE")}`, "#ffbe2e", "14px");
      this.storageMeter = this.createNodeLabel(NODE_POS.storageCell.x, NODE_POS.storageCell.y + 74, "40% \u2022 TAP BURST", "#2ce6ff", "13px");
      this.divertGfx = this.add.graphics();
      this.worldContainer.add(this.divertGfx);
      const divertZone = this.add.zone(NODE_POS.divertSwitch.x, NODE_POS.divertSwitch.y, 152, 48).setInteractive({ useHandCursor: true });
      divertZone.on("pointerdown", () => this.handleAction("divert"));
      this.worldContainer.add(divertZone);
      this.divertLabel = this.createNodeLabel(
        NODE_POS.divertSwitch.x,
        NODE_POS.divertSwitch.y,
        `DIVERT: OFF${this.hk("S")}`,
        "#d8d4ff",
        "13px"
      );
    }
    seedFlowParticles() {
      const colors = [
        16760366,
        // 0 glucose
        2942719,
        // 1 oxygen
        16742936,
        // 2 proton A
        16742936,
        // 3 proton B
        16742936,
        // 4 proton C
        16765516,
        // 5 ATP A
        16765516,
        // 6 ATP B
        16765516,
        // 7 ATP C
        4125352,
        // 8 storage bus
        2942719
        // 9 coolant
      ];
      for (let pIdx = 0; pIdx < this.pipePaths.length; pIdx++) {
        const count = pIdx === 9 ? 7 : 5;
        for (let i = 0; i < count; i++) {
          this.flowParticles.push({
            pathIdx: pIdx,
            t: i / count,
            speed: 0.35 + i % 3 * 0.05,
            color: colors[pIdx] ?? 16742936,
            radius: pIdx >= 5 && pIdx <= 8 ? 4.5 : 3.8
          });
        }
      }
    }
    bindKeyboard() {
      const kb = this.input.keyboard;
      if (!kb) return;
      kb.on("keydown-ONE", () => this.handleAction("glucose"));
      kb.on("keydown-TWO", () => this.handleAction("oxygen"));
      kb.on("keydown-Q", () => this.handleAction("turbine_0"));
      kb.on("keydown-W", () => this.handleAction("turbine_1"));
      kb.on("keydown-E", () => this.handleAction("turbine_2"));
      kb.on("keydown-THREE", () => this.handleAction("steam"));
      kb.on("keydown-FOUR", () => this.handleAction("coolant"));
      kb.on("keydown-FIVE", () => this.handleAction("antioxidant"));
      kb.on("keydown-SPACE", () => this.handleAction("burst"));
      kb.on("keydown-S", () => this.handleAction("divert"));
      kb.on("keydown-P", () => this.handleAction("pause"));
      kb.on("keydown-M", () => this.handleAction("mute"));
      kb.on("keydown-R", () => {
        if (this.sim.screen === "gameover") this.handleAction("restart");
      });
    }
    handleAction(action) {
      this.audio.unlockAndStartBgm();
      if (action === "mute") {
        this.audio.toggleMute();
        this.onStateChanged?.();
        return;
      }
      if (action === "pause") {
        if (this.sim.screen === "playing") this.sim.screen = "paused";
        else if (this.sim.screen === "paused") this.sim.screen = "playing";
        this.audio.play("click");
        this.onStateChanged?.();
        return;
      }
      if (action === "restart") {
        this.sim.resetRun("playing");
        this.audio.play("click");
        this.onStateChanged?.();
        return;
      }
      let ok = false;
      switch (action) {
        case "glucose":
          ok = this.sim.feedGlucose();
          if (ok) this.pulseSprite(this.glucoseNode);
          break;
        case "oxygen":
          ok = this.sim.feedOxygen();
          if (ok) this.pulseSprite(this.oxygenNode);
          break;
        case "turbine_0":
          ok = this.sim.boostTurbine(0);
          if (ok) this.pulseSprite(this.turbineVisuals[0]?.housing);
          break;
        case "turbine_1":
          ok = this.sim.boostTurbine(1);
          if (ok) this.pulseSprite(this.turbineVisuals[1]?.housing);
          break;
        case "turbine_2":
          ok = this.sim.boostTurbine(2);
          if (ok) this.pulseSprite(this.turbineVisuals[2]?.housing);
          break;
        case "toggle_turbine_0":
          ok = this.sim.toggleTurbine(0);
          break;
        case "toggle_turbine_1":
          ok = this.sim.toggleTurbine(1);
          break;
        case "toggle_turbine_2":
          ok = this.sim.toggleTurbine(2);
          break;
        case "steam":
          ok = this.sim.releaseSteamValve();
          if (ok) {
            this.pulseSprite(this.steamNode);
            this.tweens.add({ targets: this.steamNode, angle: "+=180", duration: 360, ease: "Cubic.Out" });
          }
          break;
        case "coolant":
          ok = this.sim.cycleCoolant();
          if (ok) {
            this.pulseSprite(this.coolantNode);
            this.tweens.add({ targets: this.coolantNode, angle: "+=240", duration: 480, ease: "Cubic.Out" });
          }
          break;
        case "antioxidant":
          ok = this.sim.deployAntioxidant();
          if (ok) {
            this.pulseSprite(this.antioxidantNode);
            this.tweens.add({ targets: this.antioxidantNode, angle: "-=180", duration: 360, ease: "Cubic.Out" });
          }
          break;
        case "burst":
          ok = this.sim.triggerStorageBurst();
          if (ok) {
            this.pulseSprite(this.storageNode);
            this.cameras.main.shake(180, 4e-3);
          }
          break;
        case "divert":
          ok = this.sim.toggleDivertStorage();
          break;
      }
      if (ok) {
        navigator.vibrate?.(12);
      }
      this.processSimEvents();
      this.onStateChanged?.();
    }
    pulseSprite(sprite) {
      if (!sprite) return;
      const baseScaleX = sprite.scaleX;
      const baseScaleY = sprite.scaleY;
      this.tweens.killTweensOf(sprite);
      this.tweens.add({
        targets: sprite,
        scaleX: baseScaleX * 1.14,
        scaleY: baseScaleY * 1.14,
        duration: 90,
        yoyo: true,
        ease: "Quad.Out",
        onComplete: () => {
          sprite.setScale(baseScaleX, baseScaleY);
        }
      });
    }
    spawnFloatingText(x, y, label, color = "#ffbe2e") {
      const t = this.add.text(x, y - 16, label, {
        fontFamily: "ChakraPetch, sans-serif",
        fontSize: "16px",
        fontStyle: "bold",
        color,
        stroke: "#09061a",
        strokeThickness: 4
      }).setOrigin(0.5, 0.5).setDepth(20);
      this.worldContainer.add(t);
      this.floatingLabels.push({ text: t, vy: -36, life: 0, maxLife: 0.95 });
    }
    processSimEvents() {
      const events = this.sim.drainEvents();
      for (const ev of events) {
        if (ev.nx !== void 0 && ev.ny !== void 0 && ev.text) {
          this.spawnFloatingText(ev.nx, ev.ny, ev.text, ev.color);
        }
        switch (ev.type) {
          case "fuel_glucose":
            this.audio.play("fuel", { rate: 0.96, jitter: 0.05 });
            break;
          case "fuel_oxygen":
            this.audio.play("fuel", { rate: 1.14, jitter: 0.05 });
            break;
          case "turbine_boost":
            this.audio.play("turbine_boost", { jitter: 0.06 });
            break;
          case "turbine_toggle":
            this.audio.play("click");
            break;
          case "storage_burst":
            this.audio.play("atp_burst");
            break;
          case "steam_vent":
            this.audio.play("steam");
            break;
          case "coolant_cycle":
            this.audio.play("coolant");
            break;
          case "antioxidant_quench":
            this.audio.play("antioxidant");
            break;
          case "spark_spawn":
            this.audio.play("spark", { jitter: 0.1 });
            break;
          case "pressure_spike":
          case "heat_surge":
          case "muscle_spike_warn":
            this.audio.play("warning");
            break;
          case "shift_clear":
            this.audio.play("shift_clear");
            break;
          case "gameover":
            this.audio.play("gameover");
            break;
        }
      }
    }
    pollGamepad(dt) {
      const pads = navigator.getGamepads ? navigator.getGamepads() : [];
      const pad = pads?.[0];
      if (!pad) return;
      for (const [btn, cd] of this.padCooldowns) {
        if (cd > 0) this.padCooldowns.set(btn, Math.max(0, cd - dt));
      }
      const triggerOnce = (btnIdx, action) => {
        const pressed = pad.buttons[btnIdx]?.pressed;
        if (pressed && (this.padCooldowns.get(btnIdx) ?? 0) <= 0) {
          this.padCooldowns.set(btnIdx, 0.28);
          this.handleAction(action);
        }
      };
      triggerOnce(0, "burst");
      triggerOnce(1, "steam");
      triggerOnce(2, "coolant");
      triggerOnce(3, "antioxidant");
      triggerOnce(4, "glucose");
      triggerOnce(5, "oxygen");
    }
    applyLayout(width, height) {
      if (!this.bgImage || !this.worldContainer) return;
      const bgScale = Math.max(width / 2048, height / 1024);
      this.bgImage.setPosition(width / 2, height / 2).setScale(bgScale);
      const topSafe = height < 460 ? 58 : 82;
      const bottomSafe = height < 460 ? 28 : 42;
      const availW = Math.max(320, width - 20);
      const availH = Math.max(220, height - topSafe - bottomSafe);
      const scaleX = availW / LOGICAL_W;
      const scaleY = availH / (LOGICAL_H - 110);
      this.worldScale = Math.min(scaleX, scaleY);
      this.worldOffsetX = (width - LOGICAL_W * this.worldScale) / 2;
      this.worldOffsetY = topSafe + (availH - (LOGICAL_H - 110) * this.worldScale) / 2 - 55 * this.worldScale;
      this.worldContainer.setPosition(this.worldOffsetX, this.worldOffsetY).setScale(this.worldScale);
    }
    update(_time, delta) {
      const dt = Math.min(delta / 1e3, 0.1);
      this.sim.step(dt);
      this.processSimEvents();
      this.pollGamepad(dt);
      const snap = this.sim.getSnapshot();
      this.audio.updateTurbineHum(snap.avgRpm, snap.screen === "playing");
      this.renderPipesAndFlow(dt);
      this.renderMachinery(dt);
      this.syncSparks(dt);
      this.updateFloatingLabels(dt);
      this.onStateChanged?.();
    }
    renderPipesAndFlow(dt) {
      const g = this.pipeGfx;
      g.clear();
      this.pipePaths.forEach((curve, idx) => {
        const isCoolant = idx === 9;
        const isAtp = idx >= 5 && idx <= 8;
        const isOxy = idx === 1;
        const baseColor = isCoolant ? this.sim.coolantTimer > 0 ? 2942719 : 1725296 : isOxy ? 2942719 : isAtp ? this.sim.burstTimer > 0 ? 16773258 : 16751398 : 16742936;
        const glowAlpha = isCoolant ? this.sim.coolantTimer > 0 ? 0.55 : 0.2 : 0.3;
        g.lineStyle(18, 1183024, 0.92);
        curve.draw(g, 24);
        g.lineStyle(8, baseColor, glowAlpha);
        curve.draw(g, 24);
        g.lineStyle(3, baseColor, 0.85);
        curve.draw(g, 24);
      });
      const etc = NODE_POS.etcHub;
      const etcPulse = 0.7 + 0.3 * Math.sin(this.sim.simTime * 5);
      g.fillStyle(1445946, 0.96);
      g.fillCircle(etc.x, etc.y, 34);
      g.lineStyle(3, 16742936, 0.9);
      g.strokeCircle(etc.x, etc.y, 34);
      g.fillStyle(16760366, 0.35 + this.sim.protonGradient / 100 * 0.5 * etcPulse);
      g.fillCircle(etc.x, etc.y, 18);
      const bus = NODE_POS.outputBus;
      g.fillStyle(1445946, 0.96);
      g.fillCircle(bus.x, bus.y, 26);
      g.lineStyle(3, this.sim.burstTimer > 0 ? 16773258 : 2942719, 0.95);
      g.strokeCircle(bus.x, bus.y, 26);
      g.fillStyle(16742936, 0.75);
      g.fillCircle(bus.x, bus.y, 11);
      const fg = this.flowGfx;
      fg.clear();
      const tmp = new import_phaser.default.Math.Vector2();
      const active = this.sim.screen === "playing" || this.sim.screen === "title";
      for (const p of this.flowParticles) {
        let speedMult = 0.6;
        if (p.pathIdx === 0) speedMult = 0.25 + this.sim.glucose / 100 * 1.4;
        else if (p.pathIdx === 1) speedMult = 0.25 + this.sim.oxygen / 100 * 1.4;
        else if (p.pathIdx >= 2 && p.pathIdx <= 4) {
          const t = this.sim.turbines[p.pathIdx - 2];
          speedMult = t?.enabled ? 0.2 + t.rpm * 1.6 : 0.05;
        } else if (p.pathIdx >= 5 && p.pathIdx <= 7) {
          const t = this.sim.turbines[p.pathIdx - 5];
          speedMult = t?.enabled ? 0.2 + t.rpm * 1.8 : 0.05;
        } else if (p.pathIdx === 8) {
          speedMult = this.sim.burstTimer > 0 ? 2.4 : 0.4 + this.sim.atpOutput / 80 * 1.1;
        } else if (p.pathIdx === 9) {
          speedMult = this.sim.coolantTimer > 0 ? 2.4 : 0.18;
        }
        if (active) {
          p.t = (p.t + p.speed * speedMult * dt) % 1;
        }
        const curve = this.pipePaths[p.pathIdx];
        curve.getPoint(p.t, tmp);
        const alpha = p.pathIdx === 9 && this.sim.coolantTimer <= 0 ? 0.25 : 0.92;
        fg.fillStyle(p.color, alpha * 0.32);
        fg.fillCircle(tmp.x, tmp.y, p.radius * 2.1);
        fg.fillStyle(p.color, alpha);
        fg.fillCircle(tmp.x, tmp.y, p.radius);
      }
    }
    renderMachinery(_dt) {
      this.sim.turbines.forEach((t, idx) => {
        const vis = this.turbineVisuals[idx];
        if (!vis) return;
        vis.rotor.rotation = t.angle;
        vis.rotor.setAlpha(t.enabled ? 1 : 0.35);
        if (t.overdriveTimer > 0) {
          vis.rotor.setTint(16773286);
        } else if (!t.enabled) {
          vis.rotor.setTint(7170201);
        } else {
          vis.rotor.clearTint();
        }
        vis.ring.clear();
        if (t.overdriveTimer > 0) {
          const frac = t.overdriveTimer / 4.6;
          vis.ring.lineStyle(4, 16760366, 0.95);
          vis.ring.beginPath();
          vis.ring.arc(t.nx, t.ny, 68, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * frac, false);
          vis.ring.strokePath();
        }
        vis.status.setText(
          !t.enabled ? "BYPASSED" : t.overdriveTimer > 0 ? `BOOST ${Math.round(t.atpOutput)} ATP` : `${Math.round(t.atpOutput)} ATP/s`
        );
      });
      this.glucoseMeter.setText(`${Math.round(this.sim.glucose)}%`);
      this.oxygenMeter.setText(`${Math.round(this.sim.oxygen)}%`);
      this.protonMeter.setText(`H+ ${Math.round(this.sim.protonGradient)}%`);
      this.storageMeter.setText(
        this.sim.burstTimer > 0 ? `BURSTING!` : `${Math.round(this.sim.storageAtp)}%${this.sim.storageAtp >= 18 ? " \u2022 READY" : ""}`
      );
      this.steamMeter.setText(
        this.sim.steamCooldown > 0 ? `CD ${this.sim.steamCooldown.toFixed(1)}s` : this.sim.pressure >= 72 ? "VENT NOW!" : "READY"
      );
      this.coolantMeter.setText(
        this.sim.coolantTimer > 0 ? "COOLING..." : this.sim.coolantCooldown > 0 ? `CD ${this.sim.coolantCooldown.toFixed(1)}s` : this.sim.temperature >= 72 ? "COOL NOW!" : "READY"
      );
      this.antiMeter.setText(
        this.sim.antioxidantCooldown > 0 ? `CD ${this.sim.antioxidantCooldown.toFixed(1)}s` : this.sim.sparks.length > 0 ? `QUENCH (${this.sim.sparks.length})` : "READY"
      );
      const dPos = NODE_POS.divertSwitch;
      this.divertGfx.clear();
      this.divertGfx.fillStyle(this.sim.divertStorage ? 1460838 : 1445946, 0.92);
      this.divertGfx.fillRoundedRect(dPos.x - 76, dPos.y - 22, 152, 44, 10);
      this.divertGfx.lineStyle(2, this.sim.divertStorage ? 2942719 : 6445724, 0.95);
      this.divertGfx.strokeRoundedRect(dPos.x - 76, dPos.y - 22, 152, 44, 10);
      this.divertLabel.setText(
        `${this.sim.divertStorage ? "STORING: ON" : "DIVERT: OFF"}${this.hk("S")}`
      );
      const fx = this.fxGfx;
      fx.clear();
      const pulse = 0.5 + 0.5 * Math.sin(this.sim.simTime * 10);
      if (this.sim.pressure >= 72) {
        fx.lineStyle(4, 16724838, 0.45 + 0.5 * pulse);
        fx.strokeCircle(NODE_POS.steamValve.x, NODE_POS.steamValve.y, 54 + pulse * 8);
      }
      if (this.sim.temperature >= 72) {
        fx.lineStyle(4, 16735770, 0.45 + 0.5 * pulse);
        fx.strokeCircle(NODE_POS.coolantPump.x, NODE_POS.coolantPump.y, 54 + pulse * 8);
      }
      if (this.sim.sparks.length > 0) {
        fx.lineStyle(4, 4125352, 0.4 + 0.55 * pulse);
        fx.strokeCircle(NODE_POS.antioxidant.x, NODE_POS.antioxidant.y, 50 + pulse * 8);
      }
      if (this.sim.storageAtp >= 18 && (this.sim.spikeWarningTimer > 0 || this.sim.spikeActiveTimer > 0)) {
        fx.lineStyle(4, 16760366, 0.45 + 0.5 * pulse);
        fx.strokeCircle(NODE_POS.storageCell.x, NODE_POS.storageCell.y, 68 + pulse * 9);
      }
      if (this.sim.burstTimer > 0) {
        fx.lineStyle(5, 16773258, 0.85);
        fx.strokeCircle(NODE_POS.storageCell.x, NODE_POS.storageCell.y, 72);
      }
    }
    syncSparks(dt) {
      const activeIds = new Set(this.sim.sparks.map((s) => s.id));
      for (const [id, vis] of this.sparkVisuals) {
        if (!activeIds.has(id)) {
          vis.sprite.destroy();
          vis.hitZone.destroy();
          this.sparkVisuals.delete(id);
        }
      }
      for (const sp of this.sim.sparks) {
        let vis = this.sparkVisuals.get(sp.id);
        if (!vis) {
          const sprite = this.add.image(sp.nx, sp.ny, "radical_spark").setDisplaySize(86, 86).setDepth(15);
          const hitZone = this.add.zone(sp.nx, sp.ny, 96, 96).setDepth(16).setInteractive({ useHandCursor: true });
          hitZone.on("pointerdown", () => {
            this.audio.unlockAndStartBgm();
            if (this.sim.deployAntioxidant(sp.id)) {
              navigator.vibrate?.(15);
              this.processSimEvents();
            }
          });
          this.worldContainer.add([sprite, hitZone]);
          vis = { id: sp.id, sprite, hitZone };
          this.sparkVisuals.set(sp.id, vis);
        }
        vis.sprite.rotation += dt * 4.5;
        const s = 0.92 + 0.16 * Math.sin(sp.age * 16);
        vis.sprite.setDisplaySize(86 * s, 86 * s);
      }
    }
    updateFloatingLabels(dt) {
      for (let i = this.floatingLabels.length - 1; i >= 0; i--) {
        const fl = this.floatingLabels[i];
        fl.life += dt;
        fl.text.y += fl.vy * dt;
        fl.text.setAlpha(Math.max(0, 1 - fl.life / fl.maxLife));
        if (fl.life >= fl.maxLife) {
          fl.text.destroy();
          this.floatingLabels.splice(i, 1);
        }
      }
    }
  };

  // src/main.ts
  var DEFAULT_SAVE = {
    schemaVersion: 1,
    bestScore: 0,
    bestShift: 1,
    muted: false
  };
  async function bootstrap() {
    if (document.fonts?.ready) {
      try {
        await document.fonts.ready;
      } catch {
      }
    }
    const rawSave = await loadState("proton_turbine_records", DEFAULT_SAVE);
    const bestScore = Number.isFinite(rawSave?.bestScore) ? Number(rawSave.bestScore) : 0;
    const muted = Boolean(rawSave?.muted);
    const sim = new PlantSimulation(bestScore);
    const audio = new PlantAudio(muted);
    void audio.preload();
    let lastSavedBest = bestScore;
    let sceneRef = null;
    const hud = new PlantHud({
      onStart: () => {
        audio.unlockAndStartBgm();
        audio.play("click");
        sim.resetRun("playing");
        syncAll();
      },
      onRestart: () => {
        audio.unlockAndStartBgm();
        audio.play("click");
        sim.resetRun("playing");
        syncAll();
      },
      onTogglePause: () => {
        sceneRef?.handleAction("pause");
      },
      onToggleMute: () => {
        const isMuted = audio.toggleMute();
        hud.setMuted(isMuted);
        void saveState("proton_turbine_records", {
          schemaVersion: 1,
          bestScore: Math.floor(sim.bestScore),
          bestShift: sim.shift,
          muted: isMuted
        });
      }
    });
    hud.setMuted(audio.isMuted());
    const syncAll = () => {
      const snap = sim.getSnapshot();
      hud.sync(snap, sim.demandHistory, sim.atpHistory);
      if (window.game) {
        window.game.state = snap;
      }
      if (snap.bestScore > lastSavedBest) {
        lastSavedBest = snap.bestScore;
        void saveState("proton_turbine_records", {
          schemaVersion: 1,
          bestScore: lastSavedBest,
          bestShift: sim.shift,
          muted: audio.isMuted()
        });
      }
    };
    registerAutoSave(
      () => ({
        proton_turbine_records: {
          schemaVersion: 1,
          bestScore: Math.floor(sim.bestScore),
          bestShift: sim.shift,
          muted: audio.isMuted()
        }
      }),
      { intervalMs: 12e3 }
    );
    const plantScene = new PlantScene();
    sceneRef = plantScene;
    plantScene.configure(
      sim,
      audio,
      () => {
        hud.setReady();
        syncAll();
      },
      syncAll
    );
    const game = new import_phaser2.default.Game({
      type: import_phaser2.default.AUTO,
      parent: "game-container",
      backgroundColor: "#09061a",
      width: window.innerWidth,
      height: window.innerHeight,
      scale: {
        mode: import_phaser2.default.Scale.RESIZE,
        autoCenter: import_phaser2.default.Scale.NO_CENTER
      },
      render: {
        antialias: true,
        mipmapFilter: "LINEAR_MIPMAP_LINEAR"
      },
      scene: [plantScene]
    });
    game.canvas?.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
    });
    window.game = {
      state: sim.getSnapshot(),
      sim(seconds) {
        const stepSize = 1 / 60;
        const steps = Math.max(1, Math.round(seconds / stepSize));
        for (let i = 0; i < steps; i++) {
          sim.step(stepSize);
        }
        syncAll();
      },
      start() {
        sim.resetRun("playing");
        syncAll();
      },
      restart() {
        sim.resetRun("playing");
        syncAll();
      },
      pause() {
        if (sim.screen === "playing") {
          sim.screen = "paused";
          syncAll();
        }
      },
      resume() {
        if (sim.screen === "paused") {
          sim.screen = "playing";
          syncAll();
        }
      },
      triggerAction(action) {
        sceneRef?.handleAction(action);
      }
    };
    syncAll();
  }
  void bootstrap();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLXFSTU5zZy9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uL3NyYy9tYWluLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0udHMiLCAiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpby50cyIsICIuLi9zcmMvYXVkaW8udHMiLCAiLi4vc3JjL2h1ZC50cyIsICIuLi9zcmMvc2NlbmVzL1BsYW50U2NlbmUudHMiLCAiLi4vc3JjL3NoaWZ0cy50cyIsICIuLi9zcmMvc2ltdWxhdGlvbi50cyJdLAogICJzb3VyY2VzQ29udGVudCI6IFsibW9kdWxlLmV4cG9ydHMgPSBnbG9iYWxUaGlzLlBoYXNlcjtcbiIsICJpbXBvcnQgUGhhc2VyIGZyb20gJ3BoYXNlcic7XG5pbXBvcnQgeyBsb2FkU3RhdGUsIHJlZ2lzdGVyQXV0b1NhdmUsIHNhdmVTdGF0ZSB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuaW1wb3J0IHsgUGxhbnRBdWRpbyB9IGZyb20gJy4vYXVkaW8nO1xuaW1wb3J0IHsgUGxhbnRIdWQgfSBmcm9tICcuL2h1ZCc7XG5pbXBvcnQgeyBQbGFudFNjZW5lIH0gZnJvbSAnLi9zY2VuZXMvUGxhbnRTY2VuZSc7XG5pbXBvcnQgeyBQbGFudFNpbXVsYXRpb24gfSBmcm9tICcuL3NpbXVsYXRpb24nO1xuaW1wb3J0IHR5cGUgeyBTYXZlRGF0YSB9IGZyb20gJy4vdHlwZXMnO1xuXG5jb25zdCBERUZBVUxUX1NBVkU6IFNhdmVEYXRhID0ge1xuICBzY2hlbWFWZXJzaW9uOiAxLFxuICBiZXN0U2NvcmU6IDAsXG4gIGJlc3RTaGlmdDogMSxcbiAgbXV0ZWQ6IGZhbHNlLFxufTtcblxuYXN5bmMgZnVuY3Rpb24gYm9vdHN0cmFwKCk6IFByb21pc2U8dm9pZD4ge1xuICAvLyBXYWl0IGZvciBsb2NhbCBPRkwgZm9udHMgc28gQ2FudmFzL1BoYXNlciB0eXBvZ3JhcGh5IHJlbmRlcnMgY3Jpc3BseVxuICBpZiAoZG9jdW1lbnQuZm9udHM/LnJlYWR5KSB7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IGRvY3VtZW50LmZvbnRzLnJlYWR5O1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gaWdub3JlXG4gICAgfVxuICB9XG5cbiAgY29uc3QgcmF3U2F2ZSA9IGF3YWl0IGxvYWRTdGF0ZTxQYXJ0aWFsPFNhdmVEYXRhPj4oJ3Byb3Rvbl90dXJiaW5lX3JlY29yZHMnLCBERUZBVUxUX1NBVkUpO1xuICBjb25zdCBiZXN0U2NvcmUgPSBOdW1iZXIuaXNGaW5pdGUocmF3U2F2ZT8uYmVzdFNjb3JlKSA/IE51bWJlcihyYXdTYXZlLmJlc3RTY29yZSkgOiAwO1xuICBjb25zdCBtdXRlZCA9IEJvb2xlYW4ocmF3U2F2ZT8ubXV0ZWQpO1xuXG4gIGNvbnN0IHNpbSA9IG5ldyBQbGFudFNpbXVsYXRpb24oYmVzdFNjb3JlKTtcbiAgY29uc3QgYXVkaW8gPSBuZXcgUGxhbnRBdWRpbyhtdXRlZCk7XG4gIHZvaWQgYXVkaW8ucHJlbG9hZCgpO1xuXG4gIGxldCBsYXN0U2F2ZWRCZXN0ID0gYmVzdFNjb3JlO1xuICBsZXQgc2NlbmVSZWY6IFBsYW50U2NlbmUgfCBudWxsID0gbnVsbDtcblxuICBjb25zdCBodWQgPSBuZXcgUGxhbnRIdWQoe1xuICAgIG9uU3RhcnQ6ICgpID0+IHtcbiAgICAgIGF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICBhdWRpby5wbGF5KCdjbGljaycpO1xuICAgICAgc2ltLnJlc2V0UnVuKCdwbGF5aW5nJyk7XG4gICAgICBzeW5jQWxsKCk7XG4gICAgfSxcbiAgICBvblJlc3RhcnQ6ICgpID0+IHtcbiAgICAgIGF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICBhdWRpby5wbGF5KCdjbGljaycpO1xuICAgICAgc2ltLnJlc2V0UnVuKCdwbGF5aW5nJyk7XG4gICAgICBzeW5jQWxsKCk7XG4gICAgfSxcbiAgICBvblRvZ2dsZVBhdXNlOiAoKSA9PiB7XG4gICAgICBzY2VuZVJlZj8uaGFuZGxlQWN0aW9uKCdwYXVzZScpO1xuICAgIH0sXG4gICAgb25Ub2dnbGVNdXRlOiAoKSA9PiB7XG4gICAgICBjb25zdCBpc011dGVkID0gYXVkaW8udG9nZ2xlTXV0ZSgpO1xuICAgICAgaHVkLnNldE11dGVkKGlzTXV0ZWQpO1xuICAgICAgdm9pZCBzYXZlU3RhdGUoJ3Byb3Rvbl90dXJiaW5lX3JlY29yZHMnLCB7XG4gICAgICAgIHNjaGVtYVZlcnNpb246IDEsXG4gICAgICAgIGJlc3RTY29yZTogTWF0aC5mbG9vcihzaW0uYmVzdFNjb3JlKSxcbiAgICAgICAgYmVzdFNoaWZ0OiBzaW0uc2hpZnQsXG4gICAgICAgIG11dGVkOiBpc011dGVkLFxuICAgICAgfSk7XG4gICAgfSxcbiAgfSk7XG4gIGh1ZC5zZXRNdXRlZChhdWRpby5pc011dGVkKCkpO1xuXG4gIGNvbnN0IHN5bmNBbGwgPSAoKSA9PiB7XG4gICAgY29uc3Qgc25hcCA9IHNpbS5nZXRTbmFwc2hvdCgpO1xuICAgIGh1ZC5zeW5jKHNuYXAsIHNpbS5kZW1hbmRIaXN0b3J5LCBzaW0uYXRwSGlzdG9yeSk7XG4gICAgaWYgKHdpbmRvdy5nYW1lKSB7XG4gICAgICB3aW5kb3cuZ2FtZS5zdGF0ZSA9IHNuYXA7XG4gICAgfVxuICAgIGlmIChzbmFwLmJlc3RTY29yZSA+IGxhc3RTYXZlZEJlc3QpIHtcbiAgICAgIGxhc3RTYXZlZEJlc3QgPSBzbmFwLmJlc3RTY29yZTtcbiAgICAgIHZvaWQgc2F2ZVN0YXRlKCdwcm90b25fdHVyYmluZV9yZWNvcmRzJywge1xuICAgICAgICBzY2hlbWFWZXJzaW9uOiAxLFxuICAgICAgICBiZXN0U2NvcmU6IGxhc3RTYXZlZEJlc3QsXG4gICAgICAgIGJlc3RTaGlmdDogc2ltLnNoaWZ0LFxuICAgICAgICBtdXRlZDogYXVkaW8uaXNNdXRlZCgpLFxuICAgICAgfSk7XG4gICAgfVxuICB9O1xuXG4gIHJlZ2lzdGVyQXV0b1NhdmUoXG4gICAgKCkgPT4gKHtcbiAgICAgIHByb3Rvbl90dXJiaW5lX3JlY29yZHM6IHtcbiAgICAgICAgc2NoZW1hVmVyc2lvbjogMSxcbiAgICAgICAgYmVzdFNjb3JlOiBNYXRoLmZsb29yKHNpbS5iZXN0U2NvcmUpLFxuICAgICAgICBiZXN0U2hpZnQ6IHNpbS5zaGlmdCxcbiAgICAgICAgbXV0ZWQ6IGF1ZGlvLmlzTXV0ZWQoKSxcbiAgICAgIH0sXG4gICAgfSksXG4gICAgeyBpbnRlcnZhbE1zOiAxMjAwMCB9XG4gICk7XG5cbiAgY29uc3QgcGxhbnRTY2VuZSA9IG5ldyBQbGFudFNjZW5lKCk7XG4gIHNjZW5lUmVmID0gcGxhbnRTY2VuZTtcbiAgcGxhbnRTY2VuZS5jb25maWd1cmUoXG4gICAgc2ltLFxuICAgIGF1ZGlvLFxuICAgICgpID0+IHtcbiAgICAgIGh1ZC5zZXRSZWFkeSgpO1xuICAgICAgc3luY0FsbCgpO1xuICAgIH0sXG4gICAgc3luY0FsbFxuICApO1xuXG4gIGNvbnN0IGdhbWUgPSBuZXcgUGhhc2VyLkdhbWUoe1xuICAgIHR5cGU6IFBoYXNlci5BVVRPLFxuICAgIHBhcmVudDogJ2dhbWUtY29udGFpbmVyJyxcbiAgICBiYWNrZ3JvdW5kQ29sb3I6ICcjMDkwNjFhJyxcbiAgICB3aWR0aDogd2luZG93LmlubmVyV2lkdGgsXG4gICAgaGVpZ2h0OiB3aW5kb3cuaW5uZXJIZWlnaHQsXG4gICAgc2NhbGU6IHtcbiAgICAgIG1vZGU6IFBoYXNlci5TY2FsZS5SRVNJWkUsXG4gICAgICBhdXRvQ2VudGVyOiBQaGFzZXIuU2NhbGUuTk9fQ0VOVEVSLFxuICAgIH0sXG4gICAgcmVuZGVyOiB7XG4gICAgICBhbnRpYWxpYXM6IHRydWUsXG4gICAgICBtaXBtYXBGaWx0ZXI6ICdMSU5FQVJfTUlQTUFQX0xJTkVBUicsXG4gICAgfSxcbiAgICBzY2VuZTogW3BsYW50U2NlbmVdLFxuICB9KTtcblxuICAvLyBIYW5kbGUgV2ViR0wgY29udGV4dCBsb3NzIGdyYWNlZnVsbHlcbiAgZ2FtZS5jYW52YXM/LmFkZEV2ZW50TGlzdGVuZXIoJ3dlYmdsY29udGV4dGxvc3QnLCAoZSkgPT4ge1xuICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgfSk7XG5cbiAgLy8gRXhwb3NlIGRldGVybWluaXN0aWMgaGFuZGxlIGZvciBhdXRvbWF0ZWQgcGxheXRlc3RpbmcgJiBkZWJ1Z2dpbmdcbiAgd2luZG93LmdhbWUgPSB7XG4gICAgc3RhdGU6IHNpbS5nZXRTbmFwc2hvdCgpLFxuICAgIHNpbShzZWNvbmRzOiBudW1iZXIpIHtcbiAgICAgIGNvbnN0IHN0ZXBTaXplID0gMSAvIDYwO1xuICAgICAgY29uc3Qgc3RlcHMgPSBNYXRoLm1heCgxLCBNYXRoLnJvdW5kKHNlY29uZHMgLyBzdGVwU2l6ZSkpO1xuICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBzdGVwczsgaSsrKSB7XG4gICAgICAgIHNpbS5zdGVwKHN0ZXBTaXplKTtcbiAgICAgIH1cbiAgICAgIHN5bmNBbGwoKTtcbiAgICB9LFxuICAgIHN0YXJ0KCkge1xuICAgICAgc2ltLnJlc2V0UnVuKCdwbGF5aW5nJyk7XG4gICAgICBzeW5jQWxsKCk7XG4gICAgfSxcbiAgICByZXN0YXJ0KCkge1xuICAgICAgc2ltLnJlc2V0UnVuKCdwbGF5aW5nJyk7XG4gICAgICBzeW5jQWxsKCk7XG4gICAgfSxcbiAgICBwYXVzZSgpIHtcbiAgICAgIGlmIChzaW0uc2NyZWVuID09PSAncGxheWluZycpIHtcbiAgICAgICAgc2ltLnNjcmVlbiA9ICdwYXVzZWQnO1xuICAgICAgICBzeW5jQWxsKCk7XG4gICAgICB9XG4gICAgfSxcbiAgICByZXN1bWUoKSB7XG4gICAgICBpZiAoc2ltLnNjcmVlbiA9PT0gJ3BhdXNlZCcpIHtcbiAgICAgICAgc2ltLnNjcmVlbiA9ICdwbGF5aW5nJztcbiAgICAgICAgc3luY0FsbCgpO1xuICAgICAgfVxuICAgIH0sXG4gICAgdHJpZ2dlckFjdGlvbihhY3Rpb246IHN0cmluZykge1xuICAgICAgc2NlbmVSZWY/LmhhbmRsZUFjdGlvbihhY3Rpb24pO1xuICAgIH0sXG4gIH07XG5cbiAgc3luY0FsbCgpO1xufVxuXG52b2lkIGJvb3RzdHJhcCgpO1xuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBQbGF0Zm9ybSBzdG9yYWdlLCBhdXRvLXNhdmUsIGFuZCB0b3VjaC1nYW1lcGFkIGhlbHBlcnMgZm9yXG4gKiBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBXcmFwcyBgd2luZG93LnBpbGxvd2ZvcnQ/LnN0b3JhZ2VgICh3aXRoIGEgc2FmZSBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjayBmb3JcbiAqIGxvY2FsIHBsYXl0ZXN0cyBhbmQgc3RhbmRhbG9uZSBwcmV2aWV3cykgYW5kIGB3aW5kb3cucGlsbG93Zm9ydD8uZ2FtZXBhZGBcbiAqIHNvIGdhbWVzIGRvIG5vdCBuZWVkIHRvIHJlLWltcGxlbWVudCBwZXJzaXN0ZW5jZSBwbHVtYmluZyBvciByZWFkIFNESyBgLmQudHNgXG4gKiBmaWxlcyBvbiBldmVyeSBidWlsZC5cbiAqL1xuXG4vKiogQSB0b3VjaC1nYW1lcGFkIGJ1dHRvbiBzcGVjIG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgdHlwZSBHYW1lcGFkQnV0dG9uID0gdHJ1ZSB8IHN0cmluZyB8IHtsYWJlbDogc3RyaW5nOyBrZXk6IHN0cmluZ307XG5cbi8qKiBUb3VjaC1nYW1lcGFkIGNvbnRyb2wgbGF5b3V0IG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEdhbWVwYWRDb250cm9scyB7XG4gIGRwYWQ/OiB0cnVlIHwgJ2Fycm93cycgfCAnd2FzZCc7XG4gIGE/OiBHYW1lcGFkQnV0dG9uO1xuICBiPzogR2FtZXBhZEJ1dHRvbjtcbiAgeD86IEdhbWVwYWRCdXR0b247XG4gIHk/OiBHYW1lcGFkQnV0dG9uO1xuICBsb29rPzogKGR4OiBudW1iZXIsIGR5OiBudW1iZXIpID0+IHZvaWQ7XG4gIHpvb20/OiB0cnVlO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcmVnaXN0ZXJBdXRvU2F2ZSgpLCBtYXRjaGluZyBgcGlsbG93Zm9ydC9zdG9yYWdlLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdXRvU2F2ZU9wdGlvbnMge1xuICAvKiogUGVyaW9kaWMgc2F2ZSBpbnRlcnZhbCBpbiBtcyAoZGVmYXVsdCAxMDAwMCwgbWluIDEwMDA7IDAgZGlzYWJsZXMpLiAqL1xuICBpbnRlcnZhbE1zPzogbnVtYmVyO1xuICAvKiogV2hlbiBzZXQsIHBlcnNpc3RzIHRoZSBjYWxsYmFjaydzIHJldHVybiB2YWx1ZSB1bmRlciB0aGlzIHNpbmdsZSBrZXkuICovXG4gIGtleT86IHN0cmluZztcbn1cblxuLyoqIENhbGxiYWNrIHBhc3NlZCB0byByZWdpc3RlckF1dG9TYXZlKCkuICovXG5leHBvcnQgdHlwZSBBdXRvU2F2ZUNhbGxiYWNrID0gKFxuICByZWFzb246IHN0cmluZyxcbikgPT5cbiAgfCBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPlxuICB8IHVua25vd25cbiAgfCB2b2lkXG4gIHwgUHJvbWlzZTxSZWNvcmQ8c3RyaW5nLCB1bmtub3duPiB8IHVua25vd24gfCB2b2lkPjtcblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRTdG9yYWdlIHtcbiAgZ2V0PFQgPSB1bmtub3duPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlPzogVCk6IFByb21pc2U8VCB8IG51bGw+O1xuICBzZXQ8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPjtcbiAgZGVsZXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPjtcbiAgb25BdXRvU2F2ZShjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjaywgb3B0aW9ucz86IEF1dG9TYXZlT3B0aW9ucyk6ICgpID0+IHZvaWQ7XG59XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0R2xvYmFsIHtcbiAgc3RvcmFnZT86IFBpbGxvd2ZvcnRTdG9yYWdlO1xuICBnYW1lcGFkPzoge1xuICAgIHNldENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZDtcbiAgfTtcbn1cblxuLyoqXG4gKiBNYXggdGltZSAobXMpIHRvIHdhaXQgZm9yIHRoZSBwYXJlbnQtZnJhbWUgc3RvcmFnZSBicmlkZ2UgYmVmb3JlIGZhbGxpbmcgYmFja1xuICogdG8gYGxvY2FsU3RvcmFnZWAuIFByZXZlbnRzIDE1cyBmcmVlemVzIHdoZW4gYSBnYW1lIGlzIGVtYmVkZGVkIGluIGFuIGlmcmFtZVxuICogd2l0aG91dCBQaWxsb3dmb3J0J3Mgc3RvcmFnZSBob3N0IChlLmcuIFppcGxpbmUgU3hTIG9yIENyb3dkUGl4KS5cbiAqL1xuY29uc3QgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMgPSAyMDAwO1xuXG4vKiogU3RvcmFnZSBpbnN0YW5jZXMgdGhhdCB0aW1lZCBvdXQgd2l0aCBubyBob3N0IHJlc3BvbmRlciAoY2lyY3VpdCBicmVha2VyKS4gKi9cbmNvbnN0IHRpbWVkT3V0U3RvcmFnZXMgPSBuZXcgV2Vha1NldDxQaWxsb3dmb3J0U3RvcmFnZT4oKTtcblxuZnVuY3Rpb24gZ2V0UGlsbG93Zm9ydCgpOiBQaWxsb3dmb3J0R2xvYmFsIHwgdW5kZWZpbmVkIHtcbiAgcmV0dXJuIChnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH0pLnBpbGxvd2ZvcnQ7XG59XG5cbmZ1bmN0aW9uIGNhbGxIb3N0U3RvcmFnZTxUPihcbiAgc3RvcmFnZTogUGlsbG93Zm9ydFN0b3JhZ2UsXG4gIGZuOiAoKSA9PiBQcm9taXNlPFQ+LFxuKTogUHJvbWlzZTxUPiB7XG4gIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBQcm9taXNlLnJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gIH1cbiAgcmV0dXJuIG5ldyBQcm9taXNlPFQ+KChyZXNvbHZlLCByZWplY3QpID0+IHtcbiAgICBsZXQgc2V0dGxlZCA9IGZhbHNlO1xuICAgIGNvbnN0IHRpbWVyID0gc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICBpZiAoc2V0dGxlZCkgcmV0dXJuO1xuICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICB0aW1lZE91dFN0b3JhZ2VzLmFkZChzdG9yYWdlKTtcbiAgICAgIGNvbnNvbGUud2FybihcbiAgICAgICAgJ1t3ZWIta2l0XSBob3N0IHN0b3JhZ2UgdGltZWQgb3V0OyBmYWxsaW5nIGJhY2sgdG8gbG9jYWxTdG9yYWdlIGZvciB0aGlzIHNlc3Npb24uJyxcbiAgICAgICk7XG4gICAgICByZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICAgIH0sIEhPU1RfU1RPUkFHRV9USU1FT1VUX01TKTtcblxuICAgIFByb21pc2UucmVzb2x2ZSgpXG4gICAgICAudGhlbihmbilcbiAgICAgIC50aGVuKFxuICAgICAgICAodmFsdWUpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZXNvbHZlKHZhbHVlKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICAgIChlcnIpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZWplY3QoZXJyKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICApO1xuICB9KTtcbn1cblxuZnVuY3Rpb24gcmVhZExvY2FsU3RvcmFnZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogVCB7XG4gIHRyeSB7XG4gICAgY29uc3QgcmF3ID0gZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LmdldEl0ZW0oa2V5KTtcbiAgICBpZiAocmF3ID09PSBudWxsIHx8IHJhdyA9PT0gdW5kZWZpbmVkKSByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICAgIHJldHVybiBKU09OLnBhcnNlKHJhdykgYXMgVDtcbiAgfSBjYXRjaCB7XG4gICAgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgfVxufVxuXG5mdW5jdGlvbiB3cml0ZUxvY2FsU3RvcmFnZShrZXk6IHN0cmluZywgdmFsdWU6IHVua25vd24pOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICBpZiAodmFsdWUgPT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgY29uc3Qgc2VyaWFsaXplZCA9IEpTT04uc3RyaW5naWZ5KHZhbHVlKTtcbiAgICBpZiAoc2VyaWFsaXplZCAhPT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uc2V0SXRlbShrZXksIHNlcmlhbGl6ZWQpO1xuICAgIH1cbiAgfSBjYXRjaCB7XG4gICAgLy8gT3BhcXVlIGJsb2I6IGlmcmFtZXMgYW5kIHF1b3RhIGVycm9ycyB0aHJvdzsgaWdub3JlIHNhZmVseS5cbiAgfVxufVxuXG4vKipcbiAqIFJlYWRzIHBlcnNpc3RlZCBKU09OIGZvciBga2V5YCwgZmFsbGluZyBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgIGFuZCB0aGVuXG4gKiBgZGVmYXVsdFZhbHVlYCB3aGVuIG1pc3Npbmcgb3IgdW5yZWFkYWJsZS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGxvYWRTdGF0ZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5nZXQpIHtcbiAgICB0cnkge1xuICAgICAgY29uc3QgdmFsdWUgPSBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT5cbiAgICAgICAgc3RvcmFnZS5nZXQ8VD4oa2V5LCBkZWZhdWx0VmFsdWUpLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB2YWx1ZSA9PT0gbnVsbCB8fCB2YWx1ZSA9PT0gdW5kZWZpbmVkID8gZGVmYXVsdFZhbHVlIDogdmFsdWU7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICByZXR1cm4gcmVhZExvY2FsU3RvcmFnZShrZXksIGRlZmF1bHRWYWx1ZSk7XG59XG5cbi8qKlxuICogUGVyc2lzdHMgSlNPTi1zZXJpYWxpemFibGUgYHZhbHVlYCB1bmRlciBga2V5YCB2aWEgcGxhdGZvcm0gc3RvcmFnZSwgZmFsbGluZ1xuICogYmFjayB0byBgbG9jYWxTdG9yYWdlYC4gTmV2ZXIgdGhyb3dzIG9uIHN0b3JhZ2UgdW5hdmFpbGFiaWxpdHkuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBzYXZlU3RhdGU8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5zZXQpIHtcbiAgICB0cnkge1xuICAgICAgcmV0dXJuIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLnNldChrZXksIHZhbHVlKSk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB3cml0ZUxvY2FsU3RvcmFnZShrZXksIHZhbHVlKTtcbiAgcmV0dXJuIHZhbHVlO1xufVxuXG4vKiogRGVsZXRlcyBga2V5YCBmcm9tIHBsYXRmb3JtIHN0b3JhZ2UgKG9yIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrKS4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBkZWxldGVTdGF0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZGVsZXRlKSB7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLmRlbGV0ZShrZXkpKTtcbiAgICAgIHJldHVybjtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHRyeSB7XG4gICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGluIG9wYXF1ZSBpZnJhbWVzLlxuICB9XG59XG5cbmZ1bmN0aW9uIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IHZvaWQge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgd3JpdGVMb2NhbFN0b3JhZ2Uob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGZvciAoY29uc3QgW2ssIHZdIG9mIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pKSB7XG4gICAgICBpZiAodiAhPT0gdW5kZWZpbmVkKSB3cml0ZUxvY2FsU3RvcmFnZShrLCB2KTtcbiAgICB9XG4gIH1cbn1cblxuYXN5bmMgZnVuY3Rpb24gcGVyc2lzdEF1dG9TYXZlUmVzdWx0KFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiBQcm9taXNlPHZvaWQ+IHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIGF3YWl0IHNhdmVTdGF0ZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KVxuICAgICAgICAuZmlsdGVyKChbLCB2XSkgPT4gdiAhPT0gdW5kZWZpbmVkKVxuICAgICAgICAubWFwKChbaywgdl0pID0+IHNhdmVTdGF0ZShrLCB2KSksXG4gICAgKTtcbiAgfVxufVxuXG4vKipcbiAqIFJlZ2lzdGVycyBhbiBhdXRvLXNhdmUgY2FsbGJhY2sgdXNpbmcgYHBpbGxvd2ZvcnQuc3RvcmFnZS5vbkF1dG9TYXZlYCB3aGVuXG4gKiBhdmFpbGFibGUsIG9yIGZhbGxzIGJhY2sgdG8gYHZpc2liaWxpdHljaGFuZ2VgLCBgcGFnZWhpZGVgLCBhbmQgYSBwZXJpb2RpY1xuICogdGltZXIgd3JpdGluZyB0aHJvdWdoIGBzYXZlU3RhdGVgLiBSZXR1cm5zIGB1bnN1YnNjcmliZSgpYC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHJlZ2lzdGVyQXV0b1NhdmUoXG4gIGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMgPSB7fSxcbik6ICgpID0+IHZvaWQge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8ub25BdXRvU2F2ZSAmJiAhdGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gc3RvcmFnZS5vbkF1dG9TYXZlKGFzeW5jIChyZWFzb24pID0+IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICAgICAgcmV0dXJuIHVuZGVmaW5lZDtcbiAgICAgIH1cbiAgICAgIC8vIE1pcnJvciB0byBsb2NhbFN0b3JhZ2UgKGNhdWdodCBuby1vcCBpbiByZWFsIFBpbGxvd2ZvcnQgZ2FtZSBpZnJhbWVzKVxuICAgICAgLy8gc28gaG9zdGxlc3MgaWZyYW1lcyBzdGlsbCBwZXJzaXN0IGlmIG5vIGVhcmxpZXIgcmVhZCB0aW1lZCBvdXQsIHdoaWxlXG4gICAgICAvLyByZXR1cm5pbmcgYGRhdGFgIHByZXNlcnZlcyBzdG9yYWdlLmpzJ3Mgc2V0QmF0Y2ggKyBmbHVzaEltbWVkaWF0ZS5cbiAgICAgIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoZGF0YSwgb3B0aW9ucyk7XG4gICAgICByZXR1cm4gZGF0YTtcbiAgICB9LCBvcHRpb25zKTtcbiAgfVxuXG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBjb25zdCBydW4gPSBhc3luYyAocmVhc29uOiBzdHJpbmcpID0+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICB0cnkge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgfSBjYXRjaCAoZXJyb3IpIHtcbiAgICAgIGNvbnNvbGUuZXJyb3IoJ1t3ZWIta2l0XSBhdXRvLXNhdmU6JywgZXJyb3IpO1xuICAgIH1cbiAgfTtcblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3QgbGlzdGVuZXJPcHRzID0ge3NpZ25hbDogYWJvcnQuc2lnbmFsfTtcbiAgY29uc3QgZG9jID0gKGdsb2JhbFRoaXMgYXMge2RvY3VtZW50PzogRG9jdW1lbnR9KS5kb2N1bWVudDtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgZG9jPy5hZGRFdmVudExpc3RlbmVyKFxuICAgICd2aXNpYmlsaXR5Y2hhbmdlJyxcbiAgICAoKSA9PiB7XG4gICAgICBpZiAoZG9jPy52aXNpYmlsaXR5U3RhdGUgPT09ICdoaWRkZW4nKSB2b2lkIHJ1bigndmlzaWJpbGl0eWNoYW5nZScpO1xuICAgIH0sXG4gICAgbGlzdGVuZXJPcHRzLFxuICApO1xuICB3aW4/LmFkZEV2ZW50TGlzdGVuZXIoJ3BhZ2VoaWRlJywgKCkgPT4gdm9pZCBydW4oJ3BhZ2VoaWRlJyksIGxpc3RlbmVyT3B0cyk7XG5cbiAgY29uc3QgcmF3SW50ZXJ2YWwgPSBvcHRpb25zLmludGVydmFsTXMgPz8gMTAwMDA7XG4gIGxldCB0aW1lcjogUmV0dXJuVHlwZTx0eXBlb2Ygc2V0SW50ZXJ2YWw+IHwgbnVsbCA9IG51bGw7XG4gIGlmIChOdW1iZXIuaXNGaW5pdGUocmF3SW50ZXJ2YWwpICYmIHJhd0ludGVydmFsID4gMCkge1xuICAgIGNvbnN0IGNsYW1wZWRNcyA9IE1hdGgubWF4KDEwMDAsIHJhd0ludGVydmFsKTtcbiAgICB0aW1lciA9IHNldEludGVydmFsKCgpID0+IHZvaWQgcnVuKCdpbnRlcnZhbCcpLCBjbGFtcGVkTXMpO1xuICB9XG5cbiAgcmV0dXJuICgpID0+IHtcbiAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgYWJvcnQuYWJvcnQoKTtcbiAgICBpZiAodGltZXIgIT09IG51bGwpIGNsZWFySW50ZXJ2YWwodGltZXIpO1xuICB9O1xufVxuXG4vKipcbiAqIFNob3dzIG9yIHVwZGF0ZXMgdG91Y2ggY29udHJvbHMgb24gcGhvbmVzLCBvciBoaWRlcyB0aGVtIHdoZW4gYG51bGxgLlxuICogU2FmZSBuby1vcCB3aGVuIHRoZSB0b3VjaC1nYW1lcGFkIHNjcmlwdCBpcyBub3QgbG9hZGVkLlxuICovXG5leHBvcnQgZnVuY3Rpb24gc2V0VG91Y2hDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQge1xuICB0cnkge1xuICAgIChcbiAgICAgIGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfVxuICAgICkucGlsbG93Zm9ydD8uZ2FtZXBhZD8uc2V0Q29udHJvbHMoY29udHJvbHMpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaWYgdG91Y2gtZ2FtZXBhZCBob3N0IHNjcmlwdCBpcyB1bmF2YWlsYWJsZS5cbiAgfVxufVxuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBFbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIHBsdW1iaW5nIGZvciBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBIYW5kbGVzIGZpcnN0LWdlc3R1cmUgQXVkaW9Db250ZXh0IHVubG9jaywgaWZyYW1lLXNhZmUgYGZldGNoKHN0cmluZylgIGF1ZGlvXG4gKiBsb2FkaW5nLCBsb29waW5nIEJHTSB3aXRoIGNyb3NzZmFkZS9zdG9wLCByYXRlLWxpbWl0ZWQgb25lLXNob3QgU0ZYLCB2b2x1bWVcbiAqIGJ1c2VzLCBhbmQgb3B0aW9uYWwgbXV0ZSBwZXJzaXN0ZW5jZS4gQ29udGFpbnMgbm8gcHJlc2V0IHNvdW5kczsgZXhwb3Nlc1xuICogYGNvbnRleHRgIGFuZCBgc2Z4R2FpbmAvYGJnbUdhaW5gIHNvIGdhbWVzIHdpdGggY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMgY2FuXG4gKiBjb25uZWN0IGludG8gdGhlIHNhbWUgdW5sb2NrZWQsIG11dGUtYXdhcmUgYnVzLlxuICovXG5cbmltcG9ydCB7bG9hZFN0YXRlLCBzYXZlU3RhdGV9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuXG4vKiogT3B0aW9ucyBmb3IgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9PcHRpb25zIHtcbiAgLyoqIEluaXRpYWwgQkdNIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjUuICovXG4gIGJnbVZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgU0ZYIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjguICovXG4gIHNmeFZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgbXV0ZSBzdGF0ZSAob3ZlcnJpZGRlbiBpZiBgbXV0ZVN0b3JhZ2VLZXlgIGhhcyBhIHNhdmVkIHZhbHVlKS4gKi9cbiAgbXV0ZWQ/OiBib29sZWFuO1xuICAvKiogV2hlbiBzZXQsIGxvYWRzIGFuZCBwZXJzaXN0cyB0aGUgbXV0ZSBib29sZWFuIHVuZGVyIHRoaXMgc3RvcmFnZSBrZXkuICovXG4gIG11dGVTdG9yYWdlS2V5Pzogc3RyaW5nO1xuICAvKiogRGVmYXVsdCBtaW5pbXVtIG1zIGJldHdlZW4gaWRlbnRpY2FsIFNGWCBwbGF5cy4gRGVmYXVsdCA0MC4gKi9cbiAgZGVmYXVsdFNmeE1pbkdhcE1zPzogbnVtYmVyO1xuICAvKiogVGVzdCBob29rIGZvciBzdXBwbHlpbmcgYSBmYWtlIEF1ZGlvQ29udGV4dC4gKi9cbiAgY3JlYXRlQ29udGV4dD86ICgpID0+IEF1ZGlvQ29udGV4dDtcbiAgLyoqIFRlc3QgaG9vayBmb3IgdGhlIG1vbm90b25pYyBjbG9jayAobXMpLiBEZWZhdWx0cyB0byBgcGVyZm9ybWFuY2Uubm93YC4gKi9cbiAgbm93PzogKCkgPT4gbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheUJnbSgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBCZ21QbGF5T3B0aW9ucyB7XG4gIGxvb3A/OiBib29sZWFuO1xuICAvKiogUGVyLXRyYWNrIGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogT3B0aW9uYWwgZmFkZS1pbi9vdXQgZHVyYXRpb24gaW4gbXMuIERlZmF1bHQgMC4gKi9cbiAgZmFkZU1zPzogbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheVNmeCgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBTZnhQbGF5T3B0aW9ucyB7XG4gIC8qKiBQZXItcGxheSBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEJhc2UgcGxheWJhY2sgcmF0ZS4gRGVmYXVsdCAxLiAqL1xuICByYXRlPzogbnVtYmVyO1xuICAvKiogUmFuZG9tIFx1MDBCMSBwbGF5YmFjayByYXRlIHNwcmVhZCAoZS5nLiAwLjA4IFx1MjE5MiBbcmF0ZS0wLjA4LCByYXRlKzAuMDhdKS4gKi9cbiAgaml0dGVyPzogbnVtYmVyO1xuICAvKiogTWluaW11bSBtcyBiZXR3ZWVuIHBsYXlzIG9mIHRoZSBzYW1lIGtleS4gRGVmYXVsdHMgdG8gYGRlZmF1bHRTZnhNaW5HYXBNc2AuICovXG4gIG1pbkdhcE1zPzogbnVtYmVyO1xufVxuXG4vKiogSGFuZGxlIHJldHVybmVkIGJ5IGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvTWFuYWdlciB7XG4gIC8qKiBVbmxvY2tlZCBBdWRpb0NvbnRleHQgKG51bGwgYmVmb3JlIGZpcnN0IHVubG9jayBvciB3aGVuIHVuc3VwcG9ydGVkKS4gKi9cbiAgcmVhZG9ubHkgY29udGV4dDogQXVkaW9Db250ZXh0IHwgbnVsbDtcbiAgLyoqIEJHTSBnYWluIGJ1cyBmb3IgY3VzdG9tIHJvdXRpbmcuICovXG4gIHJlYWRvbmx5IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIFNGWCBnYWluIGJ1cyBmb3IgY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMuICovXG4gIHJlYWRvbmx5IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIExhemlseSBjcmVhdGVzIGFuZCByZXN1bWVzIHRoZSBBdWRpb0NvbnRleHQ7IHNhZmUgdG8gY2FsbCByZXBlYXRlZGx5LiAqL1xuICB1bmxvY2soKTogUHJvbWlzZTx2b2lkPjtcbiAgLyoqIFByZWxvYWRzIG5hbWVkIGF1ZGlvIFVSTHMgaW4gcGFyYWxsZWw7IG5ldmVyIHJlamVjdHMgb24gbWlzc2luZyBmaWxlcy4gKi9cbiAgbG9hZChcbiAgICB0cmFja3M6IFJlY29yZDxzdHJpbmcsIHN0cmluZyB8IFVSTD4sXG4gICk6IFByb21pc2U8e2xvYWRlZDogc3RyaW5nW107IGZhaWxlZDogc3RyaW5nW119PjtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgbG9vcGluZyBCR00uICovXG4gIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IEJnbVBsYXlPcHRpb25zKTogdm9pZDtcbiAgLyoqIFN0b3BzIGFjdGl2ZSBCR00gKHdpdGggb3B0aW9uYWwgZmFkZS1vdXQgaW4gbXMpLiAqL1xuICBzdG9wQmdtKGZhZGVNcz86IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGEgb25lLXNob3QgU0ZYLiAqL1xuICBwbGF5U2Z4KGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBTZnhQbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIHNldE11dGVkKG11dGVkOiBib29sZWFuKTogdm9pZDtcbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuO1xuICBpc011dGVkKCk6IGJvb2xlYW47XG4gIHNldEJnbVZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIHNldFNmeFZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhdWRpbywgcmVtb3ZlcyBnZXN0dXJlIGxpc3RlbmVycywgYW5kIGNsb3NlcyB0aGUgQXVkaW9Db250ZXh0LiAqL1xuICBkaXNwb3NlKCk6IHZvaWQ7XG59XG5cbmZ1bmN0aW9uIGNsYW1wMDEodjogbnVtYmVyKTogbnVtYmVyIHtcbiAgcmV0dXJuIE51bWJlci5pc0Zpbml0ZSh2KSA/IE1hdGgubWluKDEsIE1hdGgubWF4KDAsIHYpKSA6IDA7XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHJlYWRTYXZlZE11dGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPGJvb2xlYW4gfCBudWxsPiB7XG4gIGNvbnN0IHZhbCA9IGF3YWl0IGxvYWRTdGF0ZTxib29sZWFuIHwgbnVsbD4oa2V5LCBudWxsKTtcbiAgcmV0dXJuIHR5cGVvZiB2YWwgPT09ICdib29sZWFuJyA/IHZhbCA6IG51bGw7XG59XG5cbmZ1bmN0aW9uIHdyaXRlU2F2ZWRNdXRlKGtleTogc3RyaW5nLCBtdXRlZDogYm9vbGVhbik6IHZvaWQge1xuICB2b2lkIHNhdmVTdGF0ZShrZXksIG11dGVkKTtcbn1cblxuLyoqIENyZWF0ZXMgYW4gZW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBtYW5hZ2VyIHdpdGggYXV0b21hdGljIGdlc3R1cmUgdW5sb2NrLiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGNyZWF0ZUF1ZGlvKG9wdGlvbnM6IEF1ZGlvT3B0aW9ucyA9IHt9KTogQXVkaW9NYW5hZ2VyIHtcbiAgbGV0IGJnbVZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5iZ21Wb2x1bWUgPz8gMC41KTtcbiAgbGV0IHNmeFZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5zZnhWb2x1bWUgPz8gMC44KTtcbiAgbGV0IG11dGVkID0gQm9vbGVhbihvcHRpb25zLm11dGVkID8/IGZhbHNlKTtcbiAgY29uc3QgbXV0ZVN0b3JhZ2VLZXkgPSBvcHRpb25zLm11dGVTdG9yYWdlS2V5O1xuICBjb25zdCBkZWZhdWx0U2Z4TWluR2FwTXMgPSBNYXRoLm1heCgwLCBvcHRpb25zLmRlZmF1bHRTZnhNaW5HYXBNcyA/PyA0MCk7XG4gIGNvbnN0IG5vdyA9IG9wdGlvbnMubm93ID8/ICgoKSA9PiBwZXJmb3JtYW5jZS5ub3coKSk7XG5cbiAgbGV0IGN0eDogQXVkaW9Db250ZXh0IHwgbnVsbCA9IG51bGw7XG4gIGxldCBtYXN0ZXJHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBsZXQgbXV0ZUV4cGxpY2l0bHlTZXQgPSBmYWxzZTtcblxuICBjb25zdCByYXdCeXRlcyA9IG5ldyBNYXA8c3RyaW5nLCBBcnJheUJ1ZmZlcj4oKTtcbiAgY29uc3QgZGVjb2RlZCA9IG5ldyBNYXA8c3RyaW5nLCBBdWRpb0J1ZmZlcj4oKTtcbiAgY29uc3QgcGVuZGluZ0xvYWRzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8dm9pZD4+KCk7XG4gIGNvbnN0IHJlZ2lzdGVyZWRLZXlzID0gbmV3IFNldDxzdHJpbmc+KCk7XG4gIGNvbnN0IHBlbmRpbmdEZWNvZGVzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPj4oKTtcbiAgY29uc3QgbGFzdFNmeEF0ID0gbmV3IE1hcDxzdHJpbmcsIG51bWJlcj4oKTtcblxuICBsZXQgY3VycmVudEJnbToge1xuICAgIGtleTogc3RyaW5nO1xuICAgIHNvdXJjZTogQXVkaW9CdWZmZXJTb3VyY2VOb2RlO1xuICAgIGdhaW46IEdhaW5Ob2RlO1xuICB9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBwZW5kaW5nQmdtOiB7a2V5OiBzdHJpbmc7IG9wdHM6IEJnbVBsYXlPcHRpb25zfSB8IG51bGwgPSBudWxsO1xuICBsZXQgbG9hZGluZ0JnbUtleTogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HZW5lcmF0aW9uID0gMDtcblxuICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHtcbiAgICB2b2lkIHJlYWRTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXkpLnRoZW4oKHNhdmVkKSA9PiB7XG4gICAgICBpZiAoIWRpc3Bvc2VkICYmICFtdXRlRXhwbGljaXRseVNldCAmJiBzYXZlZCAhPT0gbnVsbCkge1xuICAgICAgICBtdXRlZCA9IHNhdmVkO1xuICAgICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHN5bmNHYWlucygpOiB2b2lkIHtcbiAgICBpZiAobWFzdGVyR2FpbikgbWFzdGVyR2Fpbi5nYWluLnZhbHVlID0gbXV0ZWQgPyAwIDogMTtcbiAgICBpZiAoYmdtR2FpbikgYmdtR2Fpbi5nYWluLnZhbHVlID0gYmdtVm9sdW1lO1xuICAgIGlmIChzZnhHYWluKSBzZnhHYWluLmdhaW4udmFsdWUgPSBzZnhWb2x1bWU7XG4gIH1cblxuICBmdW5jdGlvbiBlbnN1cmVDb250ZXh0KCk6IEF1ZGlvQ29udGV4dCB8IG51bGwge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgaWYgKGN0eCkgcmV0dXJuIGN0eDtcbiAgICBjb25zdCBjdG9yID1cbiAgICAgIG9wdGlvbnMuY3JlYXRlQ29udGV4dCA/P1xuICAgICAgKCgpID0+IHtcbiAgICAgICAgY29uc3QgQXVkaW9DdHggPVxuICAgICAgICAgIGdsb2JhbFRoaXMuQXVkaW9Db250ZXh0ID8/XG4gICAgICAgICAgKGdsb2JhbFRoaXMgYXMge3dlYmtpdEF1ZGlvQ29udGV4dD86IHR5cGVvZiBBdWRpb0NvbnRleHR9KVxuICAgICAgICAgICAgLndlYmtpdEF1ZGlvQ29udGV4dDtcbiAgICAgICAgaWYgKCFBdWRpb0N0eCkgdGhyb3cgbmV3IEVycm9yKCdBdWRpb0NvbnRleHQgdW5hdmFpbGFibGUnKTtcbiAgICAgICAgcmV0dXJuIG5ldyBBdWRpb0N0eCgpO1xuICAgICAgfSk7XG4gICAgdHJ5IHtcbiAgICAgIGN0eCA9IGN0b3IoKTtcbiAgICAgIG1hc3RlckdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBzZnhHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIHNmeEdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIG1hc3RlckdhaW4uY29ubmVjdChjdHguZGVzdGluYXRpb24pO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0gY2F0Y2gge1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIGZldGNoQnl0ZXModXJsOiBzdHJpbmcgfCBVUkwpOiBQcm9taXNlPEFycmF5QnVmZmVyIHwgbnVsbD4ge1xuICAgIHRyeSB7XG4gICAgICAvLyBQbGFpbiBzdHJpbmcgZmV0Y2goKSB3b3JrcyBpbnNpZGUgdGhlIGJsb2I6IHByZXZpZXcgaWZyYW1lIGJyaWRnZS5cbiAgICAgIGNvbnN0IHJlcyA9IGF3YWl0IGZldGNoKFN0cmluZyh1cmwpKTtcbiAgICAgIGlmICghcmVzLm9rKSByZXR1cm4gbnVsbDtcbiAgICAgIHJldHVybiBhd2FpdCByZXMuYXJyYXlCdWZmZXIoKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHJlc29sdmVCdWZmZXIoa2V5T3JVcmw6IHN0cmluZyk6IFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBjb25zdCBjYWNoZWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgaWYgKGNhY2hlZCkgcmV0dXJuIGNhY2hlZDtcbiAgICBjb25zdCBpbmZsaWdodCA9IHBlbmRpbmdEZWNvZGVzLmdldChrZXlPclVybCk7XG4gICAgaWYgKGluZmxpZ2h0KSByZXR1cm4gaW5mbGlnaHQ7XG5cbiAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGNvbnN0IHBlbmRpbmdMb2FkID0gcGVuZGluZ0xvYWRzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmIChwZW5kaW5nTG9hZCkge1xuICAgICAgICAgIGF3YWl0IHBlbmRpbmdMb2FkO1xuICAgICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgYWZ0ZXJMb2FkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmIChhZnRlckxvYWQpIHJldHVybiBhZnRlckxvYWQ7XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICAgIGlmICghYXVkaW9DdHgpIHJldHVybiBudWxsO1xuICAgICAgICBsZXQgYnl0ZXMgPSByYXdCeXRlcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAoIWJ5dGVzKSB7XG4gICAgICAgICAgaWYgKHJlZ2lzdGVyZWRLZXlzLmhhcyhrZXlPclVybCkpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGZldGNoZWQgPSBhd2FpdCBmZXRjaEJ5dGVzKGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoIWZldGNoZWQgfHwgZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGJ5dGVzID0gZmV0Y2hlZDtcbiAgICAgICAgfVxuICAgICAgICAvLyBTbGljZSBzbyBkZWNvZGVBdWRpb0RhdGEgZGV0YWNoaW5nIHRoZSBidWZmZXIgZG9lcyBub3QgY29ycnVwdCBjYWNoZS5cbiAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgYXVkaW9DdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgZGVjb2RlZC5zZXQoa2V5T3JVcmwsIGJ1Zik7XG4gICAgICAgIHJldHVybiBidWY7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgICB9IGZpbmFsbHkge1xuICAgICAgICBwZW5kaW5nRGVjb2Rlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgfVxuICAgIH0pKCk7XG4gICAgcGVuZGluZ0RlY29kZXMuc2V0KGtleU9yVXJsLCB0YXNrKTtcbiAgICByZXR1cm4gdGFzaztcbiAgfVxuXG4gIGZ1bmN0aW9uIHN0b3BCZ20oZmFkZU1zID0gMCk6IHZvaWQge1xuICAgIGJnbUdlbmVyYXRpb24rKztcbiAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICBpZiAoIWN1cnJlbnRCZ20pIHJldHVybjtcbiAgICBjb25zdCBhY3RpdmUgPSBjdXJyZW50QmdtO1xuICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgIHRyeSB7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBjdHggJiYgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmNhbmNlbFNjaGVkdWxlZFZhbHVlcz8uKHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oYWN0aXZlLmdhaW4uZ2Fpbi52YWx1ZSwgdCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AodCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKCk7XG4gICAgICB9XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBTb3VyY2UgbWF5IGFscmVhZHkgaGF2ZSBlbmRlZC5cbiAgICB9XG4gIH1cblxuICBmdW5jdGlvbiBzdGFydEJnbU5vdyhrZXk6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMsIGdlbjogbnVtYmVyKTogdm9pZCB7XG4gICAgbG9hZGluZ0JnbUtleSA9IGtleTtcbiAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5KS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgIGlmIChnZW4gPT09IGJnbUdlbmVyYXRpb24gJiYgbG9hZGluZ0JnbUtleSA9PT0ga2V5KSB7XG4gICAgICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgICAgfVxuICAgICAgaWYgKGRpc3Bvc2VkIHx8IGdlbiAhPT0gYmdtR2VuZXJhdGlvbiB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIWJnbUdhaW4pIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKGN0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgICAgcGVuZGluZ0JnbSA9IHtrZXksIG9wdHN9O1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGNvbnN0IHRhcmdldFZvbCA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgc291cmNlLmxvb3AgPSBvcHRzLmxvb3AgPz8gdHJ1ZTtcbiAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgZ2Fpbi5jb25uZWN0KGJnbUdhaW4pO1xuICAgICAgY29uc3QgZmFkZU1zID0gTWF0aC5tYXgoMCwgb3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oMCwgdCk7XG4gICAgICAgIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSh0YXJnZXRWb2wsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IHRhcmdldFZvbDtcbiAgICAgIH1cbiAgICAgIHNvdXJjZS5vbmVuZGVkID0gKCkgPT4ge1xuICAgICAgICBpZiAoY3VycmVudEJnbT8uc291cmNlID09PSBzb3VyY2UpIHtcbiAgICAgICAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICAgICAgfVxuICAgICAgfTtcbiAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgY3VycmVudEJnbSA9IHtrZXksIHNvdXJjZSwgZ2Fpbn07XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zID0ge30pOiB2b2lkIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBpZiAoY3VycmVudEJnbT8ua2V5ID09PSBrZXlPclVybCB8fCBsb2FkaW5nQmdtS2V5ID09PSBrZXlPclVybCkgcmV0dXJuO1xuICAgIHN0b3BCZ20ob3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgY29uc3QgZ2VuID0gKytiZ21HZW5lcmF0aW9uO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICBwZW5kaW5nQmdtID0ge2tleToga2V5T3JVcmwsIG9wdHN9O1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBzdGFydEJnbU5vdyhrZXlPclVybCwgb3B0cywgZ2VuKTtcbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm47XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgdHJ5IHtcbiAgICAgICAgYXdhaXQgYXVkaW9DdHgucmVzdW1lKCk7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgIH1cbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdydW5uaW5nJykge1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGlmIChwZW5kaW5nQmdtICYmICFkaXNwb3NlZCkge1xuICAgICAgICBjb25zdCB7a2V5LCBvcHRzfSA9IHBlbmRpbmdCZ207XG4gICAgICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgICAgICBzdGFydEJnbU5vdyhrZXksIG9wdHMsIGJnbUdlbmVyYXRpb24pO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBpZiAod2luPy5hZGRFdmVudExpc3RlbmVyKSB7XG4gICAgY29uc3Qgb25HZXN0dXJlID0gKCkgPT4ge1xuICAgICAgdm9pZCB1bmxvY2soKTtcbiAgICB9O1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICB9XG5cbiAgcmV0dXJuIHtcbiAgICBnZXQgY29udGV4dCgpIHtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSxcbiAgICBnZXQgYmdtR2FpbigpIHtcbiAgICAgIHJldHVybiBiZ21HYWluO1xuICAgIH0sXG4gICAgZ2V0IHNmeEdhaW4oKSB7XG4gICAgICByZXR1cm4gc2Z4R2FpbjtcbiAgICB9LFxuICAgIHVubG9jayxcbiAgICBhc3luYyBsb2FkKHRyYWNrcykge1xuICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4ge2xvYWRlZDogW10sIGZhaWxlZDogT2JqZWN0LmtleXModHJhY2tzKX07XG4gICAgICBjb25zdCBsb2FkZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBjb25zdCBmYWlsZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgICAgT2JqZWN0LmVudHJpZXModHJhY2tzKS5tYXAoKFtrZXksIHVybF0pID0+IHtcbiAgICAgICAgICByZWdpc3RlcmVkS2V5cy5hZGQoa2V5KTtcbiAgICAgICAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgICAgICAgIGNvbnN0IGJ5dGVzID0gYXdhaXQgZmV0Y2hCeXRlcyh1cmwpO1xuICAgICAgICAgICAgaWYgKCFieXRlcyB8fCBkaXNwb3NlZCkge1xuICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBpZiAoY3R4KSB7XG4gICAgICAgICAgICAgIHRyeSB7XG4gICAgICAgICAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgY3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgICAgICAgICAgaWYgKGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICBkZWNvZGVkLnNldChrZXksIGJ1Zik7XG4gICAgICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH0gY2F0Y2gge1xuICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICByYXdCeXRlcy5zZXQoa2V5LCBieXRlcyk7XG4gICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgIH0pKCk7XG4gICAgICAgICAgY29uc3QgdHJhY2tlZCA9IHRhc2suZmluYWxseSgoKSA9PiB7XG4gICAgICAgICAgICBpZiAocGVuZGluZ0xvYWRzLmdldChrZXkpID09PSB0cmFja2VkKSB7XG4gICAgICAgICAgICAgIHBlbmRpbmdMb2Fkcy5kZWxldGUoa2V5KTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9KTtcbiAgICAgICAgICBwZW5kaW5nTG9hZHMuc2V0KGtleSwgdHJhY2tlZCk7XG4gICAgICAgICAgcmV0dXJuIHRyYWNrZWQ7XG4gICAgICAgIH0pLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB7bG9hZGVkLCBmYWlsZWR9O1xuICAgIH0sXG4gICAgcGxheUJnbSxcbiAgICBzdG9wQmdtLFxuICAgIHBsYXlTZngoa2V5T3JVcmwsIG9wdHMgPSB7fSkge1xuICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkKSByZXR1cm47XG4gICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnIHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICBjb25zdCBtaW5HYXAgPSBvcHRzLm1pbkdhcE1zID8/IGRlZmF1bHRTZnhNaW5HYXBNcztcbiAgICAgIGNvbnN0IHQgPSBub3coKTtcbiAgICAgIGNvbnN0IHByZXYgPSBsYXN0U2Z4QXQuZ2V0KGtleU9yVXJsKTtcbiAgICAgIGlmIChtaW5HYXAgPiAwICYmIHByZXYgIT09IHVuZGVmaW5lZCAmJiB0IC0gcHJldiA8IG1pbkdhcCkgcmV0dXJuO1xuICAgICAgbGFzdFNmeEF0LnNldChrZXlPclVybCwgdCk7XG5cbiAgICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXlPclVybCkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgICAgY29uc3QgYmFzZVJhdGUgPSBvcHRzLnJhdGUgPz8gMTtcbiAgICAgICAgY29uc3Qgaml0dGVyID0gb3B0cy5qaXR0ZXIgPz8gMDtcbiAgICAgICAgaWYgKHNvdXJjZS5wbGF5YmFja1JhdGUpIHtcbiAgICAgICAgICBzb3VyY2UucGxheWJhY2tSYXRlLnZhbHVlID1cbiAgICAgICAgICAgIGppdHRlciA+IDBcbiAgICAgICAgICAgICAgPyBNYXRoLm1heCgwLjI1LCBiYXNlUmF0ZSArIChNYXRoLnJhbmRvbSgpICogMiAtIDEpICogaml0dGVyKVxuICAgICAgICAgICAgICA6IGJhc2VSYXRlO1xuICAgICAgICB9XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgICBnYWluLmNvbm5lY3Qoc2Z4R2Fpbik7XG4gICAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgfSk7XG4gICAgfSxcbiAgICBzZXRNdXRlZChuZXh0KSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9IEJvb2xlYW4obmV4dCk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICB9LFxuICAgIHRvZ2dsZU11dGUoKSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9ICFtdXRlZDtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgICAgcmV0dXJuIG11dGVkO1xuICAgIH0sXG4gICAgaXNNdXRlZDogKCkgPT4gbXV0ZWQsXG4gICAgc2V0QmdtVm9sdW1lKHZvbHVtZSkge1xuICAgICAgYmdtVm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBzZXRTZnhWb2x1bWUodm9sdW1lKSB7XG4gICAgICBzZnhWb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIGRpc3Bvc2UoKSB7XG4gICAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgICBzdG9wQmdtKCk7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgY29uc3QgdG9DbG9zZSA9IGN0eDtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICBtYXN0ZXJHYWluID0gbnVsbDtcbiAgICAgIGJnbUdhaW4gPSBudWxsO1xuICAgICAgc2Z4R2FpbiA9IG51bGw7XG4gICAgICB2b2lkIHRvQ2xvc2U/LmNsb3NlPy4oKS5jYXRjaCgoKSA9PiB7fSk7XG4gICAgfSxcbiAgfTtcbn1cbiIsICJpbXBvcnQgeyBjcmVhdGVBdWRpbywgdHlwZSBBdWRpb01hbmFnZXIgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvJztcblxuZXhwb3J0IGNsYXNzIFBsYW50QXVkaW8ge1xuICBwcml2YXRlIHJlYWRvbmx5IGF1ZGlvOiBBdWRpb01hbmFnZXI7XG4gIHByaXZhdGUgbG9hZGVkID0gZmFsc2U7XG4gIHByaXZhdGUgYmdtU3RhcnRlZCA9IGZhbHNlO1xuICBwcml2YXRlIGh1bU9zYzogT3NjaWxsYXRvck5vZGUgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBodW1HYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuXG4gIGNvbnN0cnVjdG9yKGluaXRpYWxNdXRlZCA9IGZhbHNlKSB7XG4gICAgdGhpcy5hdWRpbyA9IGNyZWF0ZUF1ZGlvKHtcbiAgICAgIGJnbVZvbHVtZTogMC4zNCxcbiAgICAgIHNmeFZvbHVtZTogMC42NSxcbiAgICAgIG11dGVkOiBpbml0aWFsTXV0ZWQsXG4gICAgICBtdXRlU3RvcmFnZUtleTogJ3Byb3Rvbl90dXJiaW5lX3BsYW50X211dGVkJyxcbiAgICAgIGRlZmF1bHRTZnhNaW5HYXBNczogNDUsXG4gICAgfSk7XG4gIH1cblxuICBhc3luYyBwcmVsb2FkKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmICh0aGlzLmxvYWRlZCkgcmV0dXJuO1xuICAgIHRoaXMubG9hZGVkID0gdHJ1ZTtcbiAgICBhd2FpdCB0aGlzLmF1ZGlvLmxvYWQoe1xuICAgICAgYmdtOiAnYXNzZXRzL2F1ZGlvL2JnbV9wbGFudC5tcDMnLFxuICAgICAgZnVlbDogJ2Fzc2V0cy9hdWRpby9zZnhfZnVlbC53YXYnLFxuICAgICAgdHVyYmluZV9ib29zdDogJ2Fzc2V0cy9hdWRpby9zZnhfdHVyYmluZV9ib29zdC53YXYnLFxuICAgICAgc3RlYW06ICdhc3NldHMvYXVkaW8vc2Z4X3N0ZWFtLndhdicsXG4gICAgICBjb29sYW50OiAnYXNzZXRzL2F1ZGlvL3NmeF9jb29sYW50LndhdicsXG4gICAgICBhbnRpb3hpZGFudDogJ2Fzc2V0cy9hdWRpby9zZnhfYW50aW94aWRhbnQud2F2JyxcbiAgICAgIHNwYXJrOiAnYXNzZXRzL2F1ZGlvL3NmeF9zcGFyay53YXYnLFxuICAgICAgYXRwX2J1cnN0OiAnYXNzZXRzL2F1ZGlvL3NmeF9hdHBfYnVyc3Qud2F2JyxcbiAgICAgIHdhcm5pbmc6ICdhc3NldHMvYXVkaW8vc2Z4X3dhcm5pbmcud2F2JyxcbiAgICAgIHNoaWZ0X2NsZWFyOiAnYXNzZXRzL2F1ZGlvL3NmeF9zaGlmdF9jbGVhci53YXYnLFxuICAgICAgZ2FtZW92ZXI6ICdhc3NldHMvYXVkaW8vc2Z4X2dhbWVvdmVyLndhdicsXG4gICAgICBjbGljazogJ2Fzc2V0cy9hdWRpby9zZnhfY2xpY2sud2F2JyxcbiAgICB9KTtcbiAgfVxuXG4gIHVubG9ja0FuZFN0YXJ0QmdtKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8udW5sb2NrKCk7XG4gICAgaWYgKCF0aGlzLmJnbVN0YXJ0ZWQpIHtcbiAgICAgIHRoaXMuYmdtU3RhcnRlZCA9IHRydWU7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlCZ20oJ2JnbScsIHsgbG9vcDogdHJ1ZSwgdm9sdW1lOiAwLjM0LCBmYWRlTXM6IDUwMCB9KTtcbiAgICB9XG4gICAgdGhpcy5lbnN1cmVUdXJiaW5lSHVtKCk7XG4gIH1cblxuICBwcml2YXRlIGVuc3VyZVR1cmJpbmVIdW0oKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuaHVtT3NjIHx8ICF0aGlzLmF1ZGlvLmNvbnRleHQgfHwgIXRoaXMuYXVkaW8uc2Z4R2FpbikgcmV0dXJuO1xuICAgIHRyeSB7XG4gICAgICBjb25zdCBjdHggPSB0aGlzLmF1ZGlvLmNvbnRleHQ7XG4gICAgICBjb25zdCBvc2MgPSBjdHguY3JlYXRlT3NjaWxsYXRvcigpO1xuICAgICAgY29uc3QgZmlsdGVyID0gY3R4LmNyZWF0ZUJpcXVhZEZpbHRlcigpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBvc2MudHlwZSA9ICd0cmlhbmdsZSc7XG4gICAgICBvc2MuZnJlcXVlbmN5LnZhbHVlID0gODg7XG4gICAgICBmaWx0ZXIudHlwZSA9ICdsb3dwYXNzJztcbiAgICAgIGZpbHRlci5mcmVxdWVuY3kudmFsdWUgPSAyNjA7XG4gICAgICBnYWluLmdhaW4udmFsdWUgPSAwLjA7XG4gICAgICBvc2MuY29ubmVjdChmaWx0ZXIpO1xuICAgICAgZmlsdGVyLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3QodGhpcy5hdWRpby5zZnhHYWluKTtcbiAgICAgIG9zYy5zdGFydCgpO1xuICAgICAgdGhpcy5odW1Pc2MgPSBvc2M7XG4gICAgICB0aGlzLmh1bUdhaW4gPSBnYWluO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gSWdub3JlIGlmIGF1ZGlvIGNvbnRleHQgaXMgc3VzcGVuZGVkIG9yIHVuYXZhaWxhYmxlIGluIGhlYWRsZXNzIG1vZGVcbiAgICB9XG4gIH1cblxuICB1cGRhdGVUdXJiaW5lSHVtKGF2Z1JwbTogbnVtYmVyLCBhY3RpdmU6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMuaHVtT3NjIHx8ICF0aGlzLmh1bUdhaW4gfHwgIXRoaXMuYXVkaW8uY29udGV4dCkgcmV0dXJuO1xuICAgIGNvbnN0IG5vdyA9IHRoaXMuYXVkaW8uY29udGV4dC5jdXJyZW50VGltZTtcbiAgICBjb25zdCB0YXJnZXRGcmVxID0gNzIgKyBhdmdScG0gKiAxNDU7XG4gICAgY29uc3QgdGFyZ2V0Vm9sID0gYWN0aXZlICYmICF0aGlzLmF1ZGlvLmlzTXV0ZWQoKSA/IE1hdGgubWluKDAuMDksIDAuMDE1ICsgYXZnUnBtICogMC4wNzUpIDogMDtcbiAgICB0aGlzLmh1bU9zYy5mcmVxdWVuY3kuc2V0VGFyZ2V0QXRUaW1lKHRhcmdldEZyZXEsIG5vdywgMC4wOCk7XG4gICAgdGhpcy5odW1HYWluLmdhaW4uc2V0VGFyZ2V0QXRUaW1lKHRhcmdldFZvbCwgbm93LCAwLjEpO1xuICB9XG5cbiAgcGxheShrZXk6IHN0cmluZywgb3B0cz86IHsgdm9sdW1lPzogbnVtYmVyOyByYXRlPzogbnVtYmVyOyBqaXR0ZXI/OiBudW1iZXIgfSk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8ucGxheVNmeChrZXksIG9wdHMpO1xuICB9XG5cbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuIHtcbiAgICB0aGlzLmF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgICByZXR1cm4gdGhpcy5hdWRpby5pc011dGVkKCk7XG4gIH1cblxuICBpc011dGVkKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiB0aGlzLmF1ZGlvLmlzTXV0ZWQoKTtcbiAgfVxuXG4gIGRpc3Bvc2UoKTogdm9pZCB7XG4gICAgdHJ5IHtcbiAgICAgIHRoaXMuaHVtT3NjPy5zdG9wKCk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBub29wXG4gICAgfVxuICAgIHRoaXMuaHVtT3NjID0gbnVsbDtcbiAgICB0aGlzLmh1bUdhaW4gPSBudWxsO1xuICAgIHRoaXMuYXVkaW8uZGlzcG9zZSgpO1xuICB9XG59XG4iLCAiaW1wb3J0IHR5cGUgeyBQbGFudFNuYXBzaG90IH0gZnJvbSAnLi90eXBlcyc7XG5cbmV4cG9ydCBpbnRlcmZhY2UgSHVkQ2FsbGJhY2tzIHtcbiAgb25TdGFydDogKCkgPT4gdm9pZDtcbiAgb25SZXN0YXJ0OiAoKSA9PiB2b2lkO1xuICBvblRvZ2dsZVBhdXNlOiAoKSA9PiB2b2lkO1xuICBvblRvZ2dsZU11dGU6ICgpID0+IHZvaWQ7XG59XG5cbmV4cG9ydCBjbGFzcyBQbGFudEh1ZCB7XG4gIHByaXZhdGUgcmVhZG9ubHkgdG9wSHVkID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RvcC1odWQnKSE7XG4gIHByaXZhdGUgcmVhZG9ubHkgYm90dG9tU3RyaXAgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYm90dG9tLXN0cmlwJykhO1xuICBwcml2YXRlIHJlYWRvbmx5IHRpdGxlT3ZlcmxheSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0aXRsZS1vdmVybGF5JykhO1xuICBwcml2YXRlIHJlYWRvbmx5IHBhdXNlT3ZlcmxheSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdwYXVzZS1vdmVybGF5JykhO1xuICBwcml2YXRlIHJlYWRvbmx5IGdhbWVvdmVyT3ZlcmxheSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdnYW1lb3Zlci1vdmVybGF5JykhO1xuXG4gIHByaXZhdGUgcmVhZG9ubHkgYnRuU3RhcnQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXN0YXJ0JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgcmVhZG9ubHkgYnRuUmVzdGFydCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tcmVzdGFydCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IGJ0blJlc3VtZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tcmVzdW1lJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgcmVhZG9ubHkgYnRuUGF1c2VSZXN0YXJ0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1wYXVzZS1yZXN0YXJ0JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgcmVhZG9ubHkgYnRuTXV0ZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tbXV0ZScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IGJ0blBhdXNlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1wYXVzZScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIHByaXZhdGUgcmVhZG9ubHkgZWxTaGlmdCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtc2hpZnQnKSE7XG4gIHByaXZhdGUgcmVhZG9ubHkgZWxTY29yZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtc2NvcmUnKSE7XG4gIHByaXZhdGUgcmVhZG9ubHkgZWxHcmFkZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtZ3JhZGUnKSE7XG4gIHByaXZhdGUgcmVhZG9ubHkgZWxXYXZlTmFtZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtd2F2ZS1uYW1lJykhO1xuICBwcml2YXRlIHJlYWRvbmx5IGVsQXRwTnVtID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1hdHAtbnVtJykhO1xuICBwcml2YXRlIHJlYWRvbmx5IGVsUmVxTnVtID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1yZXEtbnVtJykhO1xuICBwcml2YXRlIHJlYWRvbmx5IGVsSW50VmFsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1pbnQtdmFsJykhO1xuICBwcml2YXRlIHJlYWRvbmx5IGVsSW50QmFyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1pbnQtYmFyJykgYXMgSFRNTERpdkVsZW1lbnQ7XG4gIHByaXZhdGUgcmVhZG9ubHkgZWxQcnNWYWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXBycy12YWwnKSE7XG4gIHByaXZhdGUgcmVhZG9ubHkgZWxQcnNCYXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXBycy1iYXInKSBhcyBIVE1MRGl2RWxlbWVudDtcbiAgcHJpdmF0ZSByZWFkb25seSBlbFRtcFZhbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtdG1wLXZhbCcpITtcbiAgcHJpdmF0ZSByZWFkb25seSBlbFRtcEJhciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtdG1wLWJhcicpIGFzIEhUTUxEaXZFbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IGVsQWxlcnQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYWxlcnQtYmFubmVyJykhO1xuICBwcml2YXRlIHJlYWRvbmx5IGVsU2hpZnRMYWJlbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtc2hpZnQtbGFiZWwnKSE7XG4gIHByaXZhdGUgcmVhZG9ubHkgZWxTaGlmdEZpbGwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc2hpZnQtcHJvZ3Jlc3MtZmlsbCcpIGFzIEhUTUxEaXZFbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IGVsQmVzdExhYmVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1iZXN0LWxhYmVsJykhO1xuXG4gIHByaXZhdGUgcmVhZG9ubHkgZWxHb1JlYXNvbiA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdnYW1lb3Zlci1yZWFzb24nKSE7XG4gIHByaXZhdGUgcmVhZG9ubHkgZWxHb1Njb3JlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2dvLXNjb3JlJykhO1xuICBwcml2YXRlIHJlYWRvbmx5IGVsR29TaGlmdCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdnby1zaGlmdCcpITtcbiAgcHJpdmF0ZSByZWFkb25seSBlbEdvR3JhZGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZ28tZ3JhZGUnKSE7XG4gIHByaXZhdGUgcmVhZG9ubHkgZWxHb0Jlc3QgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZ28tYmVzdCcpITtcblxuICBwcml2YXRlIHJlYWRvbmx5IHNjb3BlQ2FudmFzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2RlbWFuZC1zY29wZScpIGFzIEhUTUxDYW52YXNFbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IHNjb3BlQ3R4ID0gdGhpcy5zY29wZUNhbnZhcy5nZXRDb250ZXh0KCcyZCcpITtcblxuICBwcml2YXRlIGxhc3RTY3JlZW4gPSAnJztcblxuICBjb25zdHJ1Y3RvcihjYWxsYmFja3M6IEh1ZENhbGxiYWNrcykge1xuICAgIHRoaXMuYnRuU3RhcnQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiBjYWxsYmFja3Mub25TdGFydCgpKTtcbiAgICB0aGlzLmJ0blJlc3RhcnQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiBjYWxsYmFja3Mub25SZXN0YXJ0KCkpO1xuICAgIHRoaXMuYnRuUmVzdW1lLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gY2FsbGJhY2tzLm9uVG9nZ2xlUGF1c2UoKSk7XG4gICAgdGhpcy5idG5QYXVzZVJlc3RhcnQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiBjYWxsYmFja3Mub25SZXN0YXJ0KCkpO1xuICAgIHRoaXMuYnRuUGF1c2UuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiBjYWxsYmFja3Mub25Ub2dnbGVQYXVzZSgpKTtcbiAgICB0aGlzLmJ0bk11dGUuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiBjYWxsYmFja3Mub25Ub2dnbGVNdXRlKCkpO1xuICB9XG5cbiAgc2V0UmVhZHkoKTogdm9pZCB7XG4gICAgdGhpcy5idG5TdGFydC5kaXNhYmxlZCA9IGZhbHNlO1xuICAgIHRoaXMuYnRuU3RhcnQudGV4dENvbnRlbnQgPSAnU3RhcnQgUGxhbnQnO1xuICB9XG5cbiAgc2V0TXV0ZWQobXV0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLmJ0bk11dGUudGV4dENvbnRlbnQgPSBtdXRlZCA/ICdNVVRFRCcgOiAnU0ZYIE9OJztcbiAgfVxuXG4gIHN5bmMoc25hcDogUGxhbnRTbmFwc2hvdCwgZGVtYW5kSGlzdG9yeTogbnVtYmVyW10sIGF0cEhpc3Rvcnk6IG51bWJlcltdKTogdm9pZCB7XG4gICAgaWYgKHNuYXAuc2NyZWVuICE9PSB0aGlzLmxhc3RTY3JlZW4pIHtcbiAgICAgIHRoaXMubGFzdFNjcmVlbiA9IHNuYXAuc2NyZWVuO1xuICAgICAgdGhpcy50aXRsZU92ZXJsYXkuY2xhc3NMaXN0LnRvZ2dsZSgnaHVkLWhpZGRlbicsIHNuYXAuc2NyZWVuICE9PSAndGl0bGUnKTtcbiAgICAgIHRoaXMucGF1c2VPdmVybGF5LmNsYXNzTGlzdC50b2dnbGUoJ2h1ZC1oaWRkZW4nLCBzbmFwLnNjcmVlbiAhPT0gJ3BhdXNlZCcpO1xuICAgICAgdGhpcy5nYW1lb3Zlck92ZXJsYXkuY2xhc3NMaXN0LnRvZ2dsZSgnaHVkLWhpZGRlbicsIHNuYXAuc2NyZWVuICE9PSAnZ2FtZW92ZXInKTtcbiAgICAgIGNvbnN0IHNob3dIdWQgPSBzbmFwLnNjcmVlbiA9PT0gJ3BsYXlpbmcnIHx8IHNuYXAuc2NyZWVuID09PSAncGF1c2VkJztcbiAgICAgIHRoaXMudG9wSHVkLmNsYXNzTGlzdC50b2dnbGUoJ2h1ZC1oaWRkZW4nLCAhc2hvd0h1ZCk7XG4gICAgICB0aGlzLmJvdHRvbVN0cmlwLmNsYXNzTGlzdC50b2dnbGUoJ2h1ZC1oaWRkZW4nLCAhc2hvd0h1ZCk7XG4gICAgICBpZiAoc25hcC5zY3JlZW4gPT09ICdnYW1lb3ZlcicpIHtcbiAgICAgICAgdGhpcy5lbEdvUmVhc29uLnRleHRDb250ZW50ID0gc25hcC5nYW1lb3ZlclJlYXNvbjtcbiAgICAgICAgdGhpcy5lbEdvU2NvcmUudGV4dENvbnRlbnQgPSBTdHJpbmcoc25hcC5zY29yZSk7XG4gICAgICAgIHRoaXMuZWxHb1NoaWZ0LnRleHRDb250ZW50ID0gU3RyaW5nKHNuYXAuc2hpZnQpO1xuICAgICAgICB0aGlzLmVsR29HcmFkZS50ZXh0Q29udGVudCA9IHNuYXAuZ3JhZGU7XG4gICAgICAgIHRoaXMuZWxHb0Jlc3QudGV4dENvbnRlbnQgPSBgQkVTVCBTQ09SRTogJHtzbmFwLmJlc3RTY29yZX1gO1xuICAgICAgfVxuICAgIH1cblxuICAgIGlmIChzbmFwLnNjcmVlbiAhPT0gJ3BsYXlpbmcnICYmIHNuYXAuc2NyZWVuICE9PSAncGF1c2VkJykge1xuICAgICAgdGhpcy5lbEFsZXJ0LmNsYXNzTGlzdC5yZW1vdmUoJ3Zpc2libGUnKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICB0aGlzLmVsU2hpZnQudGV4dENvbnRlbnQgPSBTdHJpbmcoc25hcC5zaGlmdCk7XG4gICAgdGhpcy5lbFNjb3JlLnRleHRDb250ZW50ID0gU3RyaW5nKHNuYXAuc2NvcmUpO1xuICAgIHRoaXMuZWxHcmFkZS50ZXh0Q29udGVudCA9IHNuYXAuZ3JhZGU7XG4gICAgdGhpcy5lbFdhdmVOYW1lLnRleHRDb250ZW50ID0gc25hcC5zcGlrZUFjdGl2ZVRpbWVyID4gMCA/ICdcdTI2QTEgTVVTQ0xFIFNQSUtFJyA6IHNuYXAuc2hpZnROYW1lO1xuICAgIHRoaXMuZWxBdHBOdW0udGV4dENvbnRlbnQgPSBTdHJpbmcoc25hcC5hdHBPdXRwdXQpO1xuICAgIHRoaXMuZWxSZXFOdW0udGV4dENvbnRlbnQgPSBTdHJpbmcoc25hcC5kZW1hbmQpO1xuXG4gICAgLy8gTWluaSBnYXVnZXNcbiAgICB0aGlzLmVsSW50VmFsLnRleHRDb250ZW50ID0gYCR7c25hcC5pbnRlZ3JpdHl9JWA7XG4gICAgdGhpcy5lbEludEJhci5zdHlsZS53aWR0aCA9IGAke3NuYXAuaW50ZWdyaXR5fSVgO1xuICAgIHRoaXMuZWxJbnRCYXIuc3R5bGUuYmFja2dyb3VuZENvbG9yID1cbiAgICAgIHNuYXAuaW50ZWdyaXR5IDwgMzUgPyAnI2ZmMzM2NicgOiBzbmFwLmludGVncml0eSA8IDY1ID8gJyNmZmJlMmUnIDogJyMzZWYyYTgnO1xuXG4gICAgdGhpcy5lbFByc1ZhbC50ZXh0Q29udGVudCA9IGAke3NuYXAucHJlc3N1cmV9JWA7XG4gICAgdGhpcy5lbFByc0Jhci5zdHlsZS53aWR0aCA9IGAke3NuYXAucHJlc3N1cmV9JWA7XG4gICAgdGhpcy5lbFByc0Jhci5zdHlsZS5iYWNrZ3JvdW5kQ29sb3IgPVxuICAgICAgc25hcC5wcmVzc3VyZSA+PSA4MiA/ICcjZmYzMzY2JyA6IHNuYXAucHJlc3N1cmUgPj0gNjUgPyAnI2ZmN2ExOCcgOiAnI2ZmYmUyZSc7XG5cbiAgICB0aGlzLmVsVG1wVmFsLnRleHRDb250ZW50ID0gYCR7c25hcC50ZW1wZXJhdHVyZX0lYDtcbiAgICB0aGlzLmVsVG1wQmFyLnN0eWxlLndpZHRoID0gYCR7c25hcC50ZW1wZXJhdHVyZX0lYDtcbiAgICB0aGlzLmVsVG1wQmFyLnN0eWxlLmJhY2tncm91bmRDb2xvciA9XG4gICAgICBzbmFwLnRlbXBlcmF0dXJlID49IDgyID8gJyNmZjMzNjYnIDogc25hcC50ZW1wZXJhdHVyZSA+PSA2NSA/ICcjZmY3YTE4JyA6ICcjMmNlNmZmJztcblxuICAgIC8vIFNoaWZ0IHByb2dyZXNzXG4gICAgdGhpcy5lbFNoaWZ0TGFiZWwudGV4dENvbnRlbnQgPSBgU0hJRlQgJHtzbmFwLnNoaWZ0fSBcdTIwMjIgJHtzbmFwLnNoaWZ0TmFtZX1gO1xuICAgIHRoaXMuZWxTaGlmdEZpbGwuc3R5bGUud2lkdGggPSBgJHtNYXRoLnJvdW5kKHNuYXAuc2hpZnRQcm9ncmVzcyAqIDEwMCl9JWA7XG4gICAgdGhpcy5lbEJlc3RMYWJlbC50ZXh0Q29udGVudCA9IGBCRVNUOiAke3NuYXAuYmVzdFNjb3JlfWA7XG5cbiAgICAvLyBBbGVydCBiYW5uZXJcbiAgICBpZiAoc25hcC5hbGVydFRleHQpIHtcbiAgICAgIHRoaXMuZWxBbGVydC50ZXh0Q29udGVudCA9IHNuYXAuYWxlcnRUZXh0O1xuICAgICAgdGhpcy5lbEFsZXJ0LmNsYXNzTmFtZSA9IGB2aXNpYmxlICR7c25hcC5hbGVydEtpbmQgPT09ICdpbmZvJyA/ICdpbmZvJyA6IHNuYXAuYWxlcnRLaW5kID09PSAnc3Bpa2UnID8gJ3NwaWtlJyA6ICcnfWA7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuZWxBbGVydC5jbGFzc05hbWUgPSAnJztcbiAgICB9XG5cbiAgICB0aGlzLmRyYXdTY29wZShkZW1hbmRIaXN0b3J5LCBhdHBIaXN0b3J5LCBzbmFwLnNwaWtlV2FybmluZ1RpbWVyID4gMCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdTY29wZShkZW1hbmRIaXN0OiBudW1iZXJbXSwgYXRwSGlzdDogbnVtYmVyW10sIHNwaWtlV2FybjogYm9vbGVhbik6IHZvaWQge1xuICAgIGNvbnN0IGN0eCA9IHRoaXMuc2NvcGVDdHg7XG4gICAgY29uc3QgdyA9IHRoaXMuc2NvcGVDYW52YXMud2lkdGg7XG4gICAgY29uc3QgaCA9IHRoaXMuc2NvcGVDYW52YXMuaGVpZ2h0O1xuICAgIGN0eC5jbGVhclJlY3QoMCwgMCwgdywgaCk7XG5cbiAgICAvLyBTdWJ0bGUgZ3JpZFxuICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDQ0LCAyMzAsIDI1NSwgMC4xMiknO1xuICAgIGN0eC5saW5lV2lkdGggPSAxO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgubW92ZVRvKDAsIGggKiAwLjUpO1xuICAgIGN0eC5saW5lVG8odywgaCAqIDAuNSk7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgY29uc3QgbWF4VmFsID0gTWF0aC5tYXgoODUsIC4uLmRlbWFuZEhpc3QsIC4uLmF0cEhpc3QpICogMS4xO1xuICAgIGNvbnN0IG4gPSBkZW1hbmRIaXN0Lmxlbmd0aDtcbiAgICBpZiAobiA8IDIpIHJldHVybjtcblxuICAgIGNvbnN0IG1hcFkgPSAodmFsOiBudW1iZXIpID0+IGggLSA0IC0gKE1hdGgubWluKHZhbCwgbWF4VmFsKSAvIG1heFZhbCkgKiAoaCAtIDgpO1xuXG4gICAgLy8gRHJhdyBBVFAgT3V0cHV0IGZpbGxlZCBjdXJ2ZSAoZWxlY3RyaWMgb3JhbmdlKVxuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IG47IGkrKykge1xuICAgICAgY29uc3QgeCA9IChpIC8gKG4gLSAxKSkgKiB3O1xuICAgICAgY29uc3QgeSA9IG1hcFkoYXRwSGlzdFtpXSk7XG4gICAgICBpZiAoaSA9PT0gMCkgY3R4Lm1vdmVUbyh4LCB5KTtcbiAgICAgIGVsc2UgY3R4LmxpbmVUbyh4LCB5KTtcbiAgICB9XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJyNmZjdhMTgnO1xuICAgIGN0eC5saW5lV2lkdGggPSAyLjI7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgY3R4LmxpbmVUbyh3LCBoKTtcbiAgICBjdHgubGluZVRvKDAsIGgpO1xuICAgIGN0eC5jbG9zZVBhdGgoKTtcbiAgICBjdHguZmlsbFN0eWxlID0gJ3JnYmEoMjU1LCAxMjIsIDI0LCAwLjE4KSc7XG4gICAgY3R4LmZpbGwoKTtcblxuICAgIC8vIERyYXcgRGVtYW5kIHRhcmdldCBjdXJ2ZSAoY3lhbiAvIGFtYmVyIG9uIHNwaWtlIHdhcm5pbmcpXG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgbjsgaSsrKSB7XG4gICAgICBjb25zdCB4ID0gKGkgLyAobiAtIDEpKSAqIHc7XG4gICAgICBjb25zdCB5ID0gbWFwWShkZW1hbmRIaXN0W2ldKTtcbiAgICAgIGlmIChpID09PSAwKSBjdHgubW92ZVRvKHgsIHkpO1xuICAgICAgZWxzZSBjdHgubGluZVRvKHgsIHkpO1xuICAgIH1cbiAgICBjdHguc3Ryb2tlU3R5bGUgPSBzcGlrZVdhcm4gPyAnI2ZmYmUyZScgOiAnIzJjZTZmZic7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDIuMjtcbiAgICBjdHguc2V0TGluZURhc2goWzUsIDNdKTtcbiAgICBjdHguc3Ryb2tlKCk7XG4gICAgY3R4LnNldExpbmVEYXNoKFtdKTtcbiAgfVxufVxuIiwgImltcG9ydCBQaGFzZXIgZnJvbSAncGhhc2VyJztcbmltcG9ydCB0eXBlIHsgUGxhbnRBdWRpbyB9IGZyb20gJy4uL2F1ZGlvJztcbmltcG9ydCB7IExPR0lDQUxfSCwgTE9HSUNBTF9XLCBOT0RFX1BPUywgUGxhbnRTaW11bGF0aW9uIH0gZnJvbSAnLi4vc2ltdWxhdGlvbic7XG5pbXBvcnQgdHlwZSB7IFBsYW50RXZlbnQgfSBmcm9tICcuLi90eXBlcyc7XG5cbmludGVyZmFjZSBGbG93UGFydGljbGUge1xuICBwYXRoSWR4OiBudW1iZXI7XG4gIHQ6IG51bWJlcjtcbiAgc3BlZWQ6IG51bWJlcjtcbiAgY29sb3I6IG51bWJlcjtcbiAgcmFkaXVzOiBudW1iZXI7XG59XG5cbmludGVyZmFjZSBGbG9hdGluZ0xhYmVsIHtcbiAgdGV4dDogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHZ5OiBudW1iZXI7XG4gIGxpZmU6IG51bWJlcjtcbiAgbWF4TGlmZTogbnVtYmVyO1xufVxuXG5pbnRlcmZhY2UgVHVyYmluZVZpc3VhbCB7XG4gIGhvdXNpbmc6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcm90b3I6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcmluZzogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBsYWJlbDogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHN0YXR1czogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIGhpdFpvbmU6IFBoYXNlci5HYW1lT2JqZWN0cy5ab25lO1xufVxuXG5pbnRlcmZhY2UgU3BhcmtWaXN1YWwge1xuICBpZDogbnVtYmVyO1xuICBzcHJpdGU6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgaGl0Wm9uZTogUGhhc2VyLkdhbWVPYmplY3RzLlpvbmU7XG59XG5cbmV4cG9ydCBjbGFzcyBQbGFudFNjZW5lIGV4dGVuZHMgUGhhc2VyLlNjZW5lIHtcbiAgcHJpdmF0ZSBzaW0hOiBQbGFudFNpbXVsYXRpb247XG4gIHByaXZhdGUgYXVkaW8hOiBQbGFudEF1ZGlvO1xuICBwcml2YXRlIG9uUmVhZHlDYWxsYmFjaz86ICgpID0+IHZvaWQ7XG4gIHByaXZhdGUgb25TdGF0ZUNoYW5nZWQ/OiAoKSA9PiB2b2lkO1xuXG4gIHByaXZhdGUgYmdJbWFnZSE6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSB3b3JsZENvbnRhaW5lciE6IFBoYXNlci5HYW1lT2JqZWN0cy5Db250YWluZXI7XG4gIHByaXZhdGUgcGlwZUdmeCE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBmbG93R2Z4ITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIGZ4R2Z4ITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuXG4gIHByaXZhdGUgZ2x1Y29zZU5vZGUhOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHByaXZhdGUgb3h5Z2VuTm9kZSE6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSBzdGVhbU5vZGUhOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHByaXZhdGUgY29vbGFudE5vZGUhOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHByaXZhdGUgYW50aW94aWRhbnROb2RlITogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcml2YXRlIHN0b3JhZ2VOb2RlITogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcml2YXRlIGRpdmVydEdmeCE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBkaXZlcnRMYWJlbCE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuXG4gIHByaXZhdGUgZ2x1Y29zZU1ldGVyITogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHByaXZhdGUgb3h5Z2VuTWV0ZXIhOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgcHJpdmF0ZSBwcm90b25NZXRlciE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBwcml2YXRlIHN0b3JhZ2VNZXRlciE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBwcml2YXRlIHN0ZWFtTWV0ZXIhOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgcHJpdmF0ZSBjb29sYW50TWV0ZXIhOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgcHJpdmF0ZSBhbnRpTWV0ZXIhOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcblxuICBwcml2YXRlIHR1cmJpbmVWaXN1YWxzOiBUdXJiaW5lVmlzdWFsW10gPSBbXTtcbiAgcHJpdmF0ZSBzcGFya1Zpc3VhbHM6IE1hcDxudW1iZXIsIFNwYXJrVmlzdWFsPiA9IG5ldyBNYXAoKTtcbiAgcHJpdmF0ZSBmbG93UGFydGljbGVzOiBGbG93UGFydGljbGVbXSA9IFtdO1xuICBwcml2YXRlIGZsb2F0aW5nTGFiZWxzOiBGbG9hdGluZ0xhYmVsW10gPSBbXTtcbiAgcHJpdmF0ZSBwaXBlUGF0aHM6IFBoYXNlci5DdXJ2ZXMuUXVhZHJhdGljQmV6aWVyW10gPSBbXTtcblxuICBwcml2YXRlIGlzVG91Y2hEZXZpY2UgPSBmYWxzZTtcbiAgcHJpdmF0ZSBwYWRDb29sZG93bnMgPSBuZXcgTWFwPG51bWJlciwgbnVtYmVyPigpO1xuICBwcml2YXRlIHJlc2l6ZUhhbmRsZXI/OiAoZ2FtZVNpemU6IFBoYXNlci5TdHJ1Y3RzLlNpemUpID0+IHZvaWQ7XG4gIHByaXZhdGUgd29ybGRTY2FsZSA9IDE7XG4gIHByaXZhdGUgd29ybGRPZmZzZXRYID0gMDtcbiAgcHJpdmF0ZSB3b3JsZE9mZnNldFkgPSAwO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHN1cGVyKHsga2V5OiAnUGxhbnRTY2VuZScgfSk7XG4gIH1cblxuICBjb25maWd1cmUoXG4gICAgc2ltOiBQbGFudFNpbXVsYXRpb24sXG4gICAgYXVkaW86IFBsYW50QXVkaW8sXG4gICAgb25SZWFkeTogKCkgPT4gdm9pZCxcbiAgICBvblN0YXRlQ2hhbmdlZDogKCkgPT4gdm9pZFxuICApOiB2b2lkIHtcbiAgICB0aGlzLnNpbSA9IHNpbTtcbiAgICB0aGlzLmF1ZGlvID0gYXVkaW87XG4gICAgdGhpcy5vblJlYWR5Q2FsbGJhY2sgPSBvblJlYWR5O1xuICAgIHRoaXMub25TdGF0ZUNoYW5nZWQgPSBvblN0YXRlQ2hhbmdlZDtcbiAgfVxuXG4gIHByZWxvYWQoKTogdm9pZCB7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdtaXRvX2JnJywgJ2Fzc2V0cy9iYWNrZ3JvdW5kcy9taXRvX2JnLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgndHVyYmluZV9ob3VzaW5nJywgJ2Fzc2V0cy9zcHJpdGVzL3R1cmJpbmVfaG91c2luZy5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ3R1cmJpbmVfcm90b3InLCAnYXNzZXRzL3Nwcml0ZXMvdHVyYmluZV9yb3Rvci5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2Z1ZWxfbm9kZScsICdhc3NldHMvc3ByaXRlcy9mdWVsX25vZGUucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdzdG9yYWdlX2NlbGwnLCAnYXNzZXRzL3Nwcml0ZXMvc3RvcmFnZV9jZWxsLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnY29udHJvbF92YWx2ZScsICdhc3NldHMvc3ByaXRlcy9jb250cm9sX3ZhbHZlLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgncmFkaWNhbF9zcGFyaycsICdhc3NldHMvc3ByaXRlcy9yYWRpY2FsX3NwYXJrLnBuZycpO1xuICB9XG5cbiAgY3JlYXRlKCk6IHZvaWQge1xuICAgIHRoaXMuaXNUb3VjaERldmljZSA9XG4gICAgICB0eXBlb2Ygd2luZG93ICE9PSAndW5kZWZpbmVkJyAmJlxuICAgICAgd2luZG93Lm1hdGNoTWVkaWEgJiZcbiAgICAgIHdpbmRvdy5tYXRjaE1lZGlhKCcocG9pbnRlcjogY29hcnNlKScpLm1hdGNoZXM7XG5cbiAgICB0aGlzLnR1cmJpbmVWaXN1YWxzID0gW107XG4gICAgdGhpcy5zcGFya1Zpc3VhbHMuY2xlYXIoKTtcbiAgICB0aGlzLmZsb2F0aW5nTGFiZWxzID0gW107XG4gICAgdGhpcy5mbG93UGFydGljbGVzID0gW107XG5cbiAgICAvLyBGdWxsLWJsZWVkIGJhY2tncm91bmRcbiAgICB0aGlzLmJnSW1hZ2UgPSB0aGlzLmFkZC5pbWFnZSgwLCAwLCAnbWl0b19iZycpLnNldE9yaWdpbigwLjUsIDAuNSkuc2V0RGVwdGgoMCk7XG5cbiAgICAvLyBMb2dpY2FsIDEyODB4NzIwIHdvcmxkIGNvbnRhaW5lciBzY2FsZWQgJiBjZW50ZXJlZCBjbGVhbmx5IGluc2lkZSB2aWV3cG9ydFxuICAgIHRoaXMud29ybGRDb250YWluZXIgPSB0aGlzLmFkZC5jb250YWluZXIoMCwgMCkuc2V0RGVwdGgoMik7XG5cbiAgICB0aGlzLnBpcGVHZnggPSB0aGlzLmFkZC5ncmFwaGljcygpO1xuICAgIHRoaXMuZmxvd0dmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCk7XG4gICAgdGhpcy5meEdmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCk7XG4gICAgdGhpcy53b3JsZENvbnRhaW5lci5hZGQoW3RoaXMucGlwZUdmeCwgdGhpcy5mbG93R2Z4LCB0aGlzLmZ4R2Z4XSk7XG5cbiAgICB0aGlzLmJ1aWxkUGlwZVBhdGhzKCk7XG4gICAgdGhpcy5idWlsZE5vZGVzKCk7XG4gICAgdGhpcy5zZWVkRmxvd1BhcnRpY2xlcygpO1xuICAgIHRoaXMuYmluZEtleWJvYXJkKCk7XG5cbiAgICB0aGlzLmFwcGx5TGF5b3V0KHRoaXMuc2NhbGUud2lkdGgsIHRoaXMuc2NhbGUuaGVpZ2h0KTtcbiAgICB0aGlzLnJlc2l6ZUhhbmRsZXIgPSAoZ2FtZVNpemU6IFBoYXNlci5TdHJ1Y3RzLlNpemUpID0+IHtcbiAgICAgIHRoaXMuYXBwbHlMYXlvdXQoZ2FtZVNpemUud2lkdGgsIGdhbWVTaXplLmhlaWdodCk7XG4gICAgfTtcbiAgICB0aGlzLnNjYWxlLm9uKCdyZXNpemUnLCB0aGlzLnJlc2l6ZUhhbmRsZXIpO1xuXG4gICAgdGhpcy5ldmVudHMub25jZSgnc2h1dGRvd24nLCAoKSA9PiB7XG4gICAgICBpZiAodGhpcy5yZXNpemVIYW5kbGVyKSB7XG4gICAgICAgIHRoaXMuc2NhbGUub2ZmKCdyZXNpemUnLCB0aGlzLnJlc2l6ZUhhbmRsZXIpO1xuICAgICAgICB0aGlzLnJlc2l6ZUhhbmRsZXIgPSB1bmRlZmluZWQ7XG4gICAgICB9XG4gICAgICB0aGlzLnNwYXJrVmlzdWFscy5jbGVhcigpO1xuICAgICAgdGhpcy5mbG9hdGluZ0xhYmVscyA9IFtdO1xuICAgIH0pO1xuXG4gICAgdGhpcy5vblJlYWR5Q2FsbGJhY2s/LigpO1xuICB9XG5cbiAgcHJpdmF0ZSBoayhrZXk6IHN0cmluZyk6IHN0cmluZyB7XG4gICAgcmV0dXJuIHRoaXMuaXNUb3VjaERldmljZSA/ICcnIDogYCBbJHtrZXl9XWA7XG4gIH1cblxuICBwcml2YXRlIGJ1aWxkUGlwZVBhdGhzKCk6IHZvaWQge1xuICAgIGNvbnN0IFAgPSBQaGFzZXIuTWF0aC5WZWN0b3IyO1xuICAgIGNvbnN0IGV0YyA9IE5PREVfUE9TLmV0Y0h1YjtcbiAgICBjb25zdCBidXMgPSBOT0RFX1BPUy5vdXRwdXRCdXM7XG5cbiAgICB0aGlzLnBpcGVQYXRocyA9IFtcbiAgICAgIC8vIDA6IEdsdWNvc2UgLT4gRVRDIEh1YlxuICAgICAgbmV3IFBoYXNlci5DdXJ2ZXMuUXVhZHJhdGljQmV6aWVyKFxuICAgICAgICBuZXcgUChOT0RFX1BPUy5nbHVjb3NlLnggKyA0MiwgTk9ERV9QT1MuZ2x1Y29zZS55KSxcbiAgICAgICAgbmV3IFAoMjYwLCBOT0RFX1BPUy5nbHVjb3NlLnkgKyAxOCksXG4gICAgICAgIG5ldyBQKGV0Yy54IC0gMjgsIGV0Yy55IC0gMTQpXG4gICAgICApLFxuICAgICAgLy8gMTogT3h5Z2VuIC0+IEVUQyBIdWJcbiAgICAgIG5ldyBQaGFzZXIuQ3VydmVzLlF1YWRyYXRpY0JlemllcihcbiAgICAgICAgbmV3IFAoTk9ERV9QT1Mub3h5Z2VuLnggKyA0MiwgTk9ERV9QT1Mub3h5Z2VuLnkpLFxuICAgICAgICBuZXcgUCgyNjAsIE5PREVfUE9TLm94eWdlbi55IC0gMTgpLFxuICAgICAgICBuZXcgUChldGMueCAtIDI4LCBldGMueSArIDE0KVxuICAgICAgKSxcbiAgICAgIC8vIDIsMyw0OiBFVEMgSHViIC0+IDMgVHVyYmluZXNcbiAgICAgIG5ldyBQaGFzZXIuQ3VydmVzLlF1YWRyYXRpY0JlemllcihcbiAgICAgICAgbmV3IFAoZXRjLnggKyAyNiwgZXRjLnkgLSAxNCksXG4gICAgICAgIG5ldyBQKDQ3NSwgMjAwKSxcbiAgICAgICAgbmV3IFAoTk9ERV9QT1MudHVyYmluZXNbMF0ueCAtIDU2LCBOT0RFX1BPUy50dXJiaW5lc1swXS55KVxuICAgICAgKSxcbiAgICAgIG5ldyBQaGFzZXIuQ3VydmVzLlF1YWRyYXRpY0JlemllcihcbiAgICAgICAgbmV3IFAoZXRjLnggKyAzMCwgZXRjLnkpLFxuICAgICAgICBuZXcgUCg0OTAsIDM3NSksXG4gICAgICAgIG5ldyBQKE5PREVfUE9TLnR1cmJpbmVzWzFdLnggLSA1NiwgTk9ERV9QT1MudHVyYmluZXNbMV0ueSlcbiAgICAgICksXG4gICAgICBuZXcgUGhhc2VyLkN1cnZlcy5RdWFkcmF0aWNCZXppZXIoXG4gICAgICAgIG5ldyBQKGV0Yy54ICsgMjYsIGV0Yy55ICsgMTQpLFxuICAgICAgICBuZXcgUCg0NzUsIDU1MCksXG4gICAgICAgIG5ldyBQKE5PREVfUE9TLnR1cmJpbmVzWzJdLnggLSA1NiwgTk9ERV9QT1MudHVyYmluZXNbMl0ueSlcbiAgICAgICksXG4gICAgICAvLyA1LDYsNzogMyBUdXJiaW5lcyAtPiBPdXRwdXQgQnVzXG4gICAgICBuZXcgUGhhc2VyLkN1cnZlcy5RdWFkcmF0aWNCZXppZXIoXG4gICAgICAgIG5ldyBQKE5PREVfUE9TLnR1cmJpbmVzWzBdLnggKyA1NiwgTk9ERV9QT1MudHVyYmluZXNbMF0ueSksXG4gICAgICAgIG5ldyBQKDc4NSwgMjI1KSxcbiAgICAgICAgbmV3IFAoYnVzLnggLSAyNCwgYnVzLnkgLSAxNClcbiAgICAgICksXG4gICAgICBuZXcgUGhhc2VyLkN1cnZlcy5RdWFkcmF0aWNCZXppZXIoXG4gICAgICAgIG5ldyBQKE5PREVfUE9TLnR1cmJpbmVzWzFdLnggKyA1NiwgTk9ERV9QT1MudHVyYmluZXNbMV0ueSksXG4gICAgICAgIG5ldyBQKDc3MCwgMzc1KSxcbiAgICAgICAgbmV3IFAoYnVzLnggLSAyNCwgYnVzLnkpXG4gICAgICApLFxuICAgICAgbmV3IFBoYXNlci5DdXJ2ZXMuUXVhZHJhdGljQmV6aWVyKFxuICAgICAgICBuZXcgUChOT0RFX1BPUy50dXJiaW5lc1syXS54ICsgNTYsIE5PREVfUE9TLnR1cmJpbmVzWzJdLnkpLFxuICAgICAgICBuZXcgUCg3ODUsIDUyNSksXG4gICAgICAgIG5ldyBQKGJ1cy54IC0gMjQsIGJ1cy55ICsgMTQpXG4gICAgICApLFxuICAgICAgLy8gODogT3V0cHV0IEJ1cyAtPiBTdG9yYWdlIENlbGxcbiAgICAgIG5ldyBQaGFzZXIuQ3VydmVzLlF1YWRyYXRpY0JlemllcihcbiAgICAgICAgbmV3IFAoYnVzLnggKyAyNCwgYnVzLnkpLFxuICAgICAgICBuZXcgUCg5OTUsIDM1MCksXG4gICAgICAgIG5ldyBQKE5PREVfUE9TLnN0b3JhZ2VDZWxsLnggLSA1OCwgTk9ERV9QT1Muc3RvcmFnZUNlbGwueSlcbiAgICAgICksXG4gICAgICAvLyA5OiBDb29sYW50IExvb3AgYWxvbmcgbG93ZXIgbWVtYnJhbmVcbiAgICAgIG5ldyBQaGFzZXIuQ3VydmVzLlF1YWRyYXRpY0JlemllcihcbiAgICAgICAgbmV3IFAoTk9ERV9QT1MuY29vbGFudFB1bXAueCAtIDQyLCBOT0RFX1BPUy5jb29sYW50UHVtcC55ICsgMTgpLFxuICAgICAgICBuZXcgUCg2MzUsIDY3NSksXG4gICAgICAgIG5ldyBQKE5PREVfUE9TLmFudGlveGlkYW50LnggKyA0NCwgTk9ERV9QT1MuYW50aW94aWRhbnQueSArIDEyKVxuICAgICAgKSxcbiAgICBdO1xuICB9XG5cbiAgcHJpdmF0ZSBjcmVhdGVOb2RlTGFiZWwoXG4gICAgeDogbnVtYmVyLFxuICAgIHk6IG51bWJlcixcbiAgICB0ZXh0OiBzdHJpbmcsXG4gICAgY29sb3IgPSAnI2Y0ZjNmZicsXG4gICAgc2l6ZSA9ICcxNHB4J1xuICApOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dCB7XG4gICAgY29uc3QgdCA9IHRoaXMuYWRkXG4gICAgICAudGV4dCh4LCB5LCB0ZXh0LCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdDaGFrcmFQZXRjaCwgc2Fucy1zZXJpZicsXG4gICAgICAgIGZvbnRTaXplOiBzaXplLFxuICAgICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgICAgY29sb3IsXG4gICAgICAgIHN0cm9rZTogJyMwOTA2MWEnLFxuICAgICAgICBzdHJva2VUaGlja25lc3M6IDQsXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUsIDAuNSk7XG4gICAgdGhpcy53b3JsZENvbnRhaW5lci5hZGQodCk7XG4gICAgcmV0dXJuIHQ7XG4gIH1cblxuICBwcml2YXRlIGJ1aWxkTm9kZXMoKTogdm9pZCB7XG4gICAgLy8gMS4gR2x1Y29zZSBGdWVsIEluamVjdG9yXG4gICAgdGhpcy5nbHVjb3NlTm9kZSA9IHRoaXMuYWRkXG4gICAgICAuaW1hZ2UoTk9ERV9QT1MuZ2x1Y29zZS54LCBOT0RFX1BPUy5nbHVjb3NlLnksICdmdWVsX25vZGUnKVxuICAgICAgLnNldERpc3BsYXlTaXplKDEwOCwgMTA4KVxuICAgICAgLnNldFRpbnQoMHhmZmM5NWMpXG4gICAgICAuc2V0SW50ZXJhY3RpdmUoeyB1c2VIYW5kQ3Vyc29yOiB0cnVlIH0pO1xuICAgIHRoaXMuZ2x1Y29zZU5vZGUub24oJ3BvaW50ZXJkb3duJywgKCkgPT4gdGhpcy5oYW5kbGVBY3Rpb24oJ2dsdWNvc2UnKSk7XG4gICAgdGhpcy53b3JsZENvbnRhaW5lci5hZGQodGhpcy5nbHVjb3NlTm9kZSk7XG4gICAgdGhpcy5jcmVhdGVOb2RlTGFiZWwoTk9ERV9QT1MuZ2x1Y29zZS54LCBOT0RFX1BPUy5nbHVjb3NlLnkgLSA2NiwgYEdMVUNPU0Uke3RoaXMuaGsoJzEnKX1gLCAnI2ZmYmUyZScsICcxNXB4Jyk7XG4gICAgdGhpcy5nbHVjb3NlTWV0ZXIgPSB0aGlzLmNyZWF0ZU5vZGVMYWJlbChOT0RFX1BPUy5nbHVjb3NlLngsIE5PREVfUE9TLmdsdWNvc2UueSArIDY2LCAnNjUlJywgJyNmZmU4YjAnLCAnMTRweCcpO1xuXG4gICAgLy8gMi4gT3h5Z2VuIEZ1ZWwgVmFsdmVcbiAgICB0aGlzLm94eWdlbk5vZGUgPSB0aGlzLmFkZFxuICAgICAgLmltYWdlKE5PREVfUE9TLm94eWdlbi54LCBOT0RFX1BPUy5veHlnZW4ueSwgJ2Z1ZWxfbm9kZScpXG4gICAgICAuc2V0RGlzcGxheVNpemUoMTA4LCAxMDgpXG4gICAgICAuc2V0VGludCgweDRjZWVmZilcbiAgICAgIC5zZXRJbnRlcmFjdGl2ZSh7IHVzZUhhbmRDdXJzb3I6IHRydWUgfSk7XG4gICAgdGhpcy5veHlnZW5Ob2RlLm9uKCdwb2ludGVyZG93bicsICgpID0+IHRoaXMuaGFuZGxlQWN0aW9uKCdveHlnZW4nKSk7XG4gICAgdGhpcy53b3JsZENvbnRhaW5lci5hZGQodGhpcy5veHlnZW5Ob2RlKTtcbiAgICB0aGlzLmNyZWF0ZU5vZGVMYWJlbChOT0RFX1BPUy5veHlnZW4ueCwgTk9ERV9QT1Mub3h5Z2VuLnkgLSA2NiwgYE9YWUdFTiR7dGhpcy5oaygnMicpfWAsICcjMmNlNmZmJywgJzE1cHgnKTtcbiAgICB0aGlzLm94eWdlbk1ldGVyID0gdGhpcy5jcmVhdGVOb2RlTGFiZWwoTk9ERV9QT1Mub3h5Z2VuLngsIE5PREVfUE9TLm94eWdlbi55ICsgNjYsICc2NSUnLCAnI2JmZjhmZicsICcxNHB4Jyk7XG5cbiAgICAvLyAzLiBFVEMgTWFuaWZvbGQgSHViIExhYmVsXG4gICAgdGhpcy5jcmVhdGVOb2RlTGFiZWwoTk9ERV9QT1MuZXRjSHViLngsIE5PREVfUE9TLmV0Y0h1Yi55IC0gNDQsICdFVEMgQ0hBSU4nLCAnI2ZmYjM0NycsICcxM3B4Jyk7XG4gICAgdGhpcy5wcm90b25NZXRlciA9IHRoaXMuY3JlYXRlTm9kZUxhYmVsKE5PREVfUE9TLmV0Y0h1Yi54LCBOT0RFX1BPUy5ldGNIdWIueSArIDQ0LCAnSCsgNTglJywgJyNmZjlkM2InLCAnMTRweCcpO1xuXG4gICAgLy8gNC4gVGhyZWUgQVRQLVN5bnRoYXNlIFR1cmJpbmVzXG4gICAgTk9ERV9QT1MudHVyYmluZXMuZm9yRWFjaCgocG9zLCBpZHgpID0+IHtcbiAgICAgIGNvbnN0IGhvdXNpbmcgPSB0aGlzLmFkZC5pbWFnZShwb3MueCwgcG9zLnksICd0dXJiaW5lX2hvdXNpbmcnKS5zZXREaXNwbGF5U2l6ZSgxMzQsIDEzNCk7XG4gICAgICBjb25zdCByb3RvciA9IHRoaXMuYWRkLmltYWdlKHBvcy54LCBwb3MueSwgJ3R1cmJpbmVfcm90b3InKS5zZXREaXNwbGF5U2l6ZSg5OCwgOTgpO1xuICAgICAgY29uc3QgcmluZyA9IHRoaXMuYWRkLmdyYXBoaWNzKCk7XG4gICAgICBjb25zdCBoaXRab25lID0gdGhpcy5hZGRcbiAgICAgICAgLnpvbmUocG9zLngsIHBvcy55LCAxMzYsIDEzNilcbiAgICAgICAgLnNldEludGVyYWN0aXZlKHsgdXNlSGFuZEN1cnNvcjogdHJ1ZSB9KTtcbiAgICAgIGhpdFpvbmUub24oJ3BvaW50ZXJkb3duJywgKHBvaW50ZXI6IFBoYXNlci5JbnB1dC5Qb2ludGVyKSA9PiB7XG4gICAgICAgIGlmIChwb2ludGVyLnJpZ2h0QnV0dG9uRG93bigpKSB7XG4gICAgICAgICAgdGhpcy5oYW5kbGVBY3Rpb24oYHRvZ2dsZV90dXJiaW5lXyR7aWR4fWApO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIHRoaXMuaGFuZGxlQWN0aW9uKGB0dXJiaW5lXyR7aWR4fWApO1xuICAgICAgICB9XG4gICAgICB9KTtcblxuICAgICAgdGhpcy53b3JsZENvbnRhaW5lci5hZGQoW2hvdXNpbmcsIHJvdG9yLCByaW5nLCBoaXRab25lXSk7XG4gICAgICBjb25zdCBsYWJlbCA9IHRoaXMuY3JlYXRlTm9kZUxhYmVsKHBvcy54LCBwb3MueSAtIDc4LCBgJHtwb3MubGFiZWx9JHt0aGlzLmhrKHBvcy5ob3RrZXkpfWAsICcjZmZkNTk5JywgJzEzcHgnKTtcbiAgICAgIGNvbnN0IHN0YXR1cyA9IHRoaXMuY3JlYXRlTm9kZUxhYmVsKHBvcy54LCBwb3MueSArIDc4LCAnOSBBVFAvcycsICcjZmY5ZTNkJywgJzEzcHgnKTtcblxuICAgICAgdGhpcy50dXJiaW5lVmlzdWFscy5wdXNoKHsgaG91c2luZywgcm90b3IsIHJpbmcsIGxhYmVsLCBzdGF0dXMsIGhpdFpvbmUgfSk7XG4gICAgfSk7XG5cbiAgICAvLyA1LiBTdGVhbSBSZWxlYXNlIFZhbHZlIChUb3AgUmlnaHQgTWVtYnJhbmUpXG4gICAgdGhpcy5zdGVhbU5vZGUgPSB0aGlzLmFkZFxuICAgICAgLmltYWdlKE5PREVfUE9TLnN0ZWFtVmFsdmUueCwgTk9ERV9QT1Muc3RlYW1WYWx2ZS55LCAnY29udHJvbF92YWx2ZScpXG4gICAgICAuc2V0RGlzcGxheVNpemUoOTYsIDk2KVxuICAgICAgLnNldFRpbnQoMHhmZmQyN2QpXG4gICAgICAuc2V0SW50ZXJhY3RpdmUoeyB1c2VIYW5kQ3Vyc29yOiB0cnVlIH0pO1xuICAgIHRoaXMuc3RlYW1Ob2RlLm9uKCdwb2ludGVyZG93bicsICgpID0+IHRoaXMuaGFuZGxlQWN0aW9uKCdzdGVhbScpKTtcbiAgICB0aGlzLndvcmxkQ29udGFpbmVyLmFkZCh0aGlzLnN0ZWFtTm9kZSk7XG4gICAgdGhpcy5jcmVhdGVOb2RlTGFiZWwoTk9ERV9QT1Muc3RlYW1WYWx2ZS54LCBOT0RFX1BPUy5zdGVhbVZhbHZlLnkgLSA2MCwgYFNURUFNIFZBTFZFJHt0aGlzLmhrKCczJyl9YCwgJyNmZmJlMmUnLCAnMTRweCcpO1xuICAgIHRoaXMuc3RlYW1NZXRlciA9IHRoaXMuY3JlYXRlTm9kZUxhYmVsKE5PREVfUE9TLnN0ZWFtVmFsdmUueCwgTk9ERV9QT1Muc3RlYW1WYWx2ZS55ICsgNjAsICdSRUFEWScsICcjZTZmN2ZmJywgJzEzcHgnKTtcblxuICAgIC8vIDYuIENvb2xhbnQgUHVtcCAoQm90dG9tIFJpZ2h0IE1lbWJyYW5lKVxuICAgIHRoaXMuY29vbGFudE5vZGUgPSB0aGlzLmFkZFxuICAgICAgLmltYWdlKE5PREVfUE9TLmNvb2xhbnRQdW1wLngsIE5PREVfUE9TLmNvb2xhbnRQdW1wLnksICdjb250cm9sX3ZhbHZlJylcbiAgICAgIC5zZXREaXNwbGF5U2l6ZSg5NiwgOTYpXG4gICAgICAuc2V0VGludCgweDJjZTZmZilcbiAgICAgIC5zZXRJbnRlcmFjdGl2ZSh7IHVzZUhhbmRDdXJzb3I6IHRydWUgfSk7XG4gICAgdGhpcy5jb29sYW50Tm9kZS5vbigncG9pbnRlcmRvd24nLCAoKSA9PiB0aGlzLmhhbmRsZUFjdGlvbignY29vbGFudCcpKTtcbiAgICB0aGlzLndvcmxkQ29udGFpbmVyLmFkZCh0aGlzLmNvb2xhbnROb2RlKTtcbiAgICB0aGlzLmNyZWF0ZU5vZGVMYWJlbChOT0RFX1BPUy5jb29sYW50UHVtcC54LCBOT0RFX1BPUy5jb29sYW50UHVtcC55IC0gNjAsIGBDT09MQU5UJHt0aGlzLmhrKCc0Jyl9YCwgJyMyY2U2ZmYnLCAnMTRweCcpO1xuICAgIHRoaXMuY29vbGFudE1ldGVyID0gdGhpcy5jcmVhdGVOb2RlTGFiZWwoTk9ERV9QT1MuY29vbGFudFB1bXAueCwgTk9ERV9QT1MuY29vbGFudFB1bXAueSArIDYwLCAnUkVBRFknLCAnI2JmZjhmZicsICcxM3B4Jyk7XG5cbiAgICAvLyA3LiBBbnRpb3hpZGFudCBEaXNwZW5zZXIgKExvd2VyIExlZnQtQ2VudGVyIE1lbWJyYW5lKVxuICAgIHRoaXMuYW50aW94aWRhbnROb2RlID0gdGhpcy5hZGRcbiAgICAgIC5pbWFnZShOT0RFX1BPUy5hbnRpb3hpZGFudC54LCBOT0RFX1BPUy5hbnRpb3hpZGFudC55LCAnY29udHJvbF92YWx2ZScpXG4gICAgICAuc2V0RGlzcGxheVNpemUoOTAsIDkwKVxuICAgICAgLnNldFRpbnQoMHgzZWYyYTgpXG4gICAgICAuc2V0SW50ZXJhY3RpdmUoeyB1c2VIYW5kQ3Vyc29yOiB0cnVlIH0pO1xuICAgIHRoaXMuYW50aW94aWRhbnROb2RlLm9uKCdwb2ludGVyZG93bicsICgpID0+IHRoaXMuaGFuZGxlQWN0aW9uKCdhbnRpb3hpZGFudCcpKTtcbiAgICB0aGlzLndvcmxkQ29udGFpbmVyLmFkZCh0aGlzLmFudGlveGlkYW50Tm9kZSk7XG4gICAgdGhpcy5jcmVhdGVOb2RlTGFiZWwoTk9ERV9QT1MuYW50aW94aWRhbnQueCwgTk9ERV9QT1MuYW50aW94aWRhbnQueSAtIDU2LCBgQU5USU9YSURBTlQke3RoaXMuaGsoJzUnKX1gLCAnIzNlZjJhOCcsICcxNHB4Jyk7XG4gICAgdGhpcy5hbnRpTWV0ZXIgPSB0aGlzLmNyZWF0ZU5vZGVMYWJlbChOT0RFX1BPUy5hbnRpb3hpZGFudC54LCBOT0RFX1BPUy5hbnRpb3hpZGFudC55ICsgNTYsICdSRUFEWScsICcjYzhmZmU4JywgJzEzcHgnKTtcblxuICAgIC8vIDguIEFUUCBTdG9yYWdlIENlbGwgUG9kIChEaXNjaGFyZ2UgQnVyc3QpXG4gICAgdGhpcy5zdG9yYWdlTm9kZSA9IHRoaXMuYWRkXG4gICAgICAuaW1hZ2UoTk9ERV9QT1Muc3RvcmFnZUNlbGwueCwgTk9ERV9QT1Muc3RvcmFnZUNlbGwueSwgJ3N0b3JhZ2VfY2VsbCcpXG4gICAgICAuc2V0RGlzcGxheVNpemUoMTI0LCAxMjQpXG4gICAgICAuc2V0SW50ZXJhY3RpdmUoeyB1c2VIYW5kQ3Vyc29yOiB0cnVlIH0pO1xuICAgIHRoaXMuc3RvcmFnZU5vZGUub24oJ3BvaW50ZXJkb3duJywgKCkgPT4gdGhpcy5oYW5kbGVBY3Rpb24oJ2J1cnN0JykpO1xuICAgIHRoaXMud29ybGRDb250YWluZXIuYWRkKHRoaXMuc3RvcmFnZU5vZGUpO1xuICAgIHRoaXMuY3JlYXRlTm9kZUxhYmVsKE5PREVfUE9TLnN0b3JhZ2VDZWxsLngsIE5PREVfUE9TLnN0b3JhZ2VDZWxsLnkgLSA3NCwgYEFUUCBTVE9SQUdFJHt0aGlzLmhrKCdTUEFDRScpfWAsICcjZmZiZTJlJywgJzE0cHgnKTtcbiAgICB0aGlzLnN0b3JhZ2VNZXRlciA9IHRoaXMuY3JlYXRlTm9kZUxhYmVsKE5PREVfUE9TLnN0b3JhZ2VDZWxsLngsIE5PREVfUE9TLnN0b3JhZ2VDZWxsLnkgKyA3NCwgJzQwJSBcdTIwMjIgVEFQIEJVUlNUJywgJyMyY2U2ZmYnLCAnMTNweCcpO1xuXG4gICAgLy8gOS4gRGl2ZXJ0IFN1cnBsdXMgU3dpdGNoXG4gICAgdGhpcy5kaXZlcnRHZnggPSB0aGlzLmFkZC5ncmFwaGljcygpO1xuICAgIHRoaXMud29ybGRDb250YWluZXIuYWRkKHRoaXMuZGl2ZXJ0R2Z4KTtcbiAgICBjb25zdCBkaXZlcnRab25lID0gdGhpcy5hZGRcbiAgICAgIC56b25lKE5PREVfUE9TLmRpdmVydFN3aXRjaC54LCBOT0RFX1BPUy5kaXZlcnRTd2l0Y2gueSwgMTUyLCA0OClcbiAgICAgIC5zZXRJbnRlcmFjdGl2ZSh7IHVzZUhhbmRDdXJzb3I6IHRydWUgfSk7XG4gICAgZGl2ZXJ0Wm9uZS5vbigncG9pbnRlcmRvd24nLCAoKSA9PiB0aGlzLmhhbmRsZUFjdGlvbignZGl2ZXJ0JykpO1xuICAgIHRoaXMud29ybGRDb250YWluZXIuYWRkKGRpdmVydFpvbmUpO1xuICAgIHRoaXMuZGl2ZXJ0TGFiZWwgPSB0aGlzLmNyZWF0ZU5vZGVMYWJlbChcbiAgICAgIE5PREVfUE9TLmRpdmVydFN3aXRjaC54LFxuICAgICAgTk9ERV9QT1MuZGl2ZXJ0U3dpdGNoLnksXG4gICAgICBgRElWRVJUOiBPRkYke3RoaXMuaGsoJ1MnKX1gLFxuICAgICAgJyNkOGQ0ZmYnLFxuICAgICAgJzEzcHgnXG4gICAgKTtcbiAgfVxuXG4gIHByaXZhdGUgc2VlZEZsb3dQYXJ0aWNsZXMoKTogdm9pZCB7XG4gICAgY29uc3QgY29sb3JzID0gW1xuICAgICAgMHhmZmJlMmUsIC8vIDAgZ2x1Y29zZVxuICAgICAgMHgyY2U2ZmYsIC8vIDEgb3h5Z2VuXG4gICAgICAweGZmN2ExOCwgLy8gMiBwcm90b24gQVxuICAgICAgMHhmZjdhMTgsIC8vIDMgcHJvdG9uIEJcbiAgICAgIDB4ZmY3YTE4LCAvLyA0IHByb3RvbiBDXG4gICAgICAweGZmZDI0YywgLy8gNSBBVFAgQVxuICAgICAgMHhmZmQyNGMsIC8vIDYgQVRQIEJcbiAgICAgIDB4ZmZkMjRjLCAvLyA3IEFUUCBDXG4gICAgICAweDNlZjJhOCwgLy8gOCBzdG9yYWdlIGJ1c1xuICAgICAgMHgyY2U2ZmYsIC8vIDkgY29vbGFudFxuICAgIF07XG4gICAgZm9yIChsZXQgcElkeCA9IDA7IHBJZHggPCB0aGlzLnBpcGVQYXRocy5sZW5ndGg7IHBJZHgrKykge1xuICAgICAgY29uc3QgY291bnQgPSBwSWR4ID09PSA5ID8gNyA6IDU7XG4gICAgICBmb3IgKGxldCBpID0gMDsgaSA8IGNvdW50OyBpKyspIHtcbiAgICAgICAgdGhpcy5mbG93UGFydGljbGVzLnB1c2goe1xuICAgICAgICAgIHBhdGhJZHg6IHBJZHgsXG4gICAgICAgICAgdDogaSAvIGNvdW50LFxuICAgICAgICAgIHNwZWVkOiAwLjM1ICsgKGkgJSAzKSAqIDAuMDUsXG4gICAgICAgICAgY29sb3I6IGNvbG9yc1twSWR4XSA/PyAweGZmN2ExOCxcbiAgICAgICAgICByYWRpdXM6IHBJZHggPj0gNSAmJiBwSWR4IDw9IDggPyA0LjUgOiAzLjgsXG4gICAgICAgIH0pO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgYmluZEtleWJvYXJkKCk6IHZvaWQge1xuICAgIGNvbnN0IGtiID0gdGhpcy5pbnB1dC5rZXlib2FyZDtcbiAgICBpZiAoIWtiKSByZXR1cm47XG4gICAga2Iub24oJ2tleWRvd24tT05FJywgKCkgPT4gdGhpcy5oYW5kbGVBY3Rpb24oJ2dsdWNvc2UnKSk7XG4gICAga2Iub24oJ2tleWRvd24tVFdPJywgKCkgPT4gdGhpcy5oYW5kbGVBY3Rpb24oJ294eWdlbicpKTtcbiAgICBrYi5vbigna2V5ZG93bi1RJywgKCkgPT4gdGhpcy5oYW5kbGVBY3Rpb24oJ3R1cmJpbmVfMCcpKTtcbiAgICBrYi5vbigna2V5ZG93bi1XJywgKCkgPT4gdGhpcy5oYW5kbGVBY3Rpb24oJ3R1cmJpbmVfMScpKTtcbiAgICBrYi5vbigna2V5ZG93bi1FJywgKCkgPT4gdGhpcy5oYW5kbGVBY3Rpb24oJ3R1cmJpbmVfMicpKTtcbiAgICBrYi5vbigna2V5ZG93bi1USFJFRScsICgpID0+IHRoaXMuaGFuZGxlQWN0aW9uKCdzdGVhbScpKTtcbiAgICBrYi5vbigna2V5ZG93bi1GT1VSJywgKCkgPT4gdGhpcy5oYW5kbGVBY3Rpb24oJ2Nvb2xhbnQnKSk7XG4gICAga2Iub24oJ2tleWRvd24tRklWRScsICgpID0+IHRoaXMuaGFuZGxlQWN0aW9uKCdhbnRpb3hpZGFudCcpKTtcbiAgICBrYi5vbigna2V5ZG93bi1TUEFDRScsICgpID0+IHRoaXMuaGFuZGxlQWN0aW9uKCdidXJzdCcpKTtcbiAgICBrYi5vbigna2V5ZG93bi1TJywgKCkgPT4gdGhpcy5oYW5kbGVBY3Rpb24oJ2RpdmVydCcpKTtcbiAgICBrYi5vbigna2V5ZG93bi1QJywgKCkgPT4gdGhpcy5oYW5kbGVBY3Rpb24oJ3BhdXNlJykpO1xuICAgIGtiLm9uKCdrZXlkb3duLU0nLCAoKSA9PiB0aGlzLmhhbmRsZUFjdGlvbignbXV0ZScpKTtcbiAgICBrYi5vbigna2V5ZG93bi1SJywgKCkgPT4ge1xuICAgICAgaWYgKHRoaXMuc2ltLnNjcmVlbiA9PT0gJ2dhbWVvdmVyJykgdGhpcy5oYW5kbGVBY3Rpb24oJ3Jlc3RhcnQnKTtcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyBoYW5kbGVBY3Rpb24oYWN0aW9uOiBzdHJpbmcpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG5cbiAgICBpZiAoYWN0aW9uID09PSAnbXV0ZScpIHtcbiAgICAgIHRoaXMuYXVkaW8udG9nZ2xlTXV0ZSgpO1xuICAgICAgdGhpcy5vblN0YXRlQ2hhbmdlZD8uKCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGlmIChhY3Rpb24gPT09ICdwYXVzZScpIHtcbiAgICAgIGlmICh0aGlzLnNpbS5zY3JlZW4gPT09ICdwbGF5aW5nJykgdGhpcy5zaW0uc2NyZWVuID0gJ3BhdXNlZCc7XG4gICAgICBlbHNlIGlmICh0aGlzLnNpbS5zY3JlZW4gPT09ICdwYXVzZWQnKSB0aGlzLnNpbS5zY3JlZW4gPSAncGxheWluZyc7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXkoJ2NsaWNrJyk7XG4gICAgICB0aGlzLm9uU3RhdGVDaGFuZ2VkPy4oKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgaWYgKGFjdGlvbiA9PT0gJ3Jlc3RhcnQnKSB7XG4gICAgICB0aGlzLnNpbS5yZXNldFJ1bigncGxheWluZycpO1xuICAgICAgdGhpcy5hdWRpby5wbGF5KCdjbGljaycpO1xuICAgICAgdGhpcy5vblN0YXRlQ2hhbmdlZD8uKCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgbGV0IG9rID0gZmFsc2U7XG4gICAgc3dpdGNoIChhY3Rpb24pIHtcbiAgICAgIGNhc2UgJ2dsdWNvc2UnOlxuICAgICAgICBvayA9IHRoaXMuc2ltLmZlZWRHbHVjb3NlKCk7XG4gICAgICAgIGlmIChvaykgdGhpcy5wdWxzZVNwcml0ZSh0aGlzLmdsdWNvc2VOb2RlKTtcbiAgICAgICAgYnJlYWs7XG4gICAgICBjYXNlICdveHlnZW4nOlxuICAgICAgICBvayA9IHRoaXMuc2ltLmZlZWRPeHlnZW4oKTtcbiAgICAgICAgaWYgKG9rKSB0aGlzLnB1bHNlU3ByaXRlKHRoaXMub3h5Z2VuTm9kZSk7XG4gICAgICAgIGJyZWFrO1xuICAgICAgY2FzZSAndHVyYmluZV8wJzpcbiAgICAgICAgb2sgPSB0aGlzLnNpbS5ib29zdFR1cmJpbmUoMCk7XG4gICAgICAgIGlmIChvaykgdGhpcy5wdWxzZVNwcml0ZSh0aGlzLnR1cmJpbmVWaXN1YWxzWzBdPy5ob3VzaW5nKTtcbiAgICAgICAgYnJlYWs7XG4gICAgICBjYXNlICd0dXJiaW5lXzEnOlxuICAgICAgICBvayA9IHRoaXMuc2ltLmJvb3N0VHVyYmluZSgxKTtcbiAgICAgICAgaWYgKG9rKSB0aGlzLnB1bHNlU3ByaXRlKHRoaXMudHVyYmluZVZpc3VhbHNbMV0/LmhvdXNpbmcpO1xuICAgICAgICBicmVhaztcbiAgICAgIGNhc2UgJ3R1cmJpbmVfMic6XG4gICAgICAgIG9rID0gdGhpcy5zaW0uYm9vc3RUdXJiaW5lKDIpO1xuICAgICAgICBpZiAob2spIHRoaXMucHVsc2VTcHJpdGUodGhpcy50dXJiaW5lVmlzdWFsc1syXT8uaG91c2luZyk7XG4gICAgICAgIGJyZWFrO1xuICAgICAgY2FzZSAndG9nZ2xlX3R1cmJpbmVfMCc6XG4gICAgICAgIG9rID0gdGhpcy5zaW0udG9nZ2xlVHVyYmluZSgwKTtcbiAgICAgICAgYnJlYWs7XG4gICAgICBjYXNlICd0b2dnbGVfdHVyYmluZV8xJzpcbiAgICAgICAgb2sgPSB0aGlzLnNpbS50b2dnbGVUdXJiaW5lKDEpO1xuICAgICAgICBicmVhaztcbiAgICAgIGNhc2UgJ3RvZ2dsZV90dXJiaW5lXzInOlxuICAgICAgICBvayA9IHRoaXMuc2ltLnRvZ2dsZVR1cmJpbmUoMik7XG4gICAgICAgIGJyZWFrO1xuICAgICAgY2FzZSAnc3RlYW0nOlxuICAgICAgICBvayA9IHRoaXMuc2ltLnJlbGVhc2VTdGVhbVZhbHZlKCk7XG4gICAgICAgIGlmIChvaykge1xuICAgICAgICAgIHRoaXMucHVsc2VTcHJpdGUodGhpcy5zdGVhbU5vZGUpO1xuICAgICAgICAgIHRoaXMudHdlZW5zLmFkZCh7IHRhcmdldHM6IHRoaXMuc3RlYW1Ob2RlLCBhbmdsZTogJys9MTgwJywgZHVyYXRpb246IDM2MCwgZWFzZTogJ0N1YmljLk91dCcgfSk7XG4gICAgICAgIH1cbiAgICAgICAgYnJlYWs7XG4gICAgICBjYXNlICdjb29sYW50JzpcbiAgICAgICAgb2sgPSB0aGlzLnNpbS5jeWNsZUNvb2xhbnQoKTtcbiAgICAgICAgaWYgKG9rKSB7XG4gICAgICAgICAgdGhpcy5wdWxzZVNwcml0ZSh0aGlzLmNvb2xhbnROb2RlKTtcbiAgICAgICAgICB0aGlzLnR3ZWVucy5hZGQoeyB0YXJnZXRzOiB0aGlzLmNvb2xhbnROb2RlLCBhbmdsZTogJys9MjQwJywgZHVyYXRpb246IDQ4MCwgZWFzZTogJ0N1YmljLk91dCcgfSk7XG4gICAgICAgIH1cbiAgICAgICAgYnJlYWs7XG4gICAgICBjYXNlICdhbnRpb3hpZGFudCc6XG4gICAgICAgIG9rID0gdGhpcy5zaW0uZGVwbG95QW50aW94aWRhbnQoKTtcbiAgICAgICAgaWYgKG9rKSB7XG4gICAgICAgICAgdGhpcy5wdWxzZVNwcml0ZSh0aGlzLmFudGlveGlkYW50Tm9kZSk7XG4gICAgICAgICAgdGhpcy50d2VlbnMuYWRkKHsgdGFyZ2V0czogdGhpcy5hbnRpb3hpZGFudE5vZGUsIGFuZ2xlOiAnLT0xODAnLCBkdXJhdGlvbjogMzYwLCBlYXNlOiAnQ3ViaWMuT3V0JyB9KTtcbiAgICAgICAgfVxuICAgICAgICBicmVhaztcbiAgICAgIGNhc2UgJ2J1cnN0JzpcbiAgICAgICAgb2sgPSB0aGlzLnNpbS50cmlnZ2VyU3RvcmFnZUJ1cnN0KCk7XG4gICAgICAgIGlmIChvaykge1xuICAgICAgICAgIHRoaXMucHVsc2VTcHJpdGUodGhpcy5zdG9yYWdlTm9kZSk7XG4gICAgICAgICAgdGhpcy5jYW1lcmFzLm1haW4uc2hha2UoMTgwLCAwLjAwNCk7XG4gICAgICAgIH1cbiAgICAgICAgYnJlYWs7XG4gICAgICBjYXNlICdkaXZlcnQnOlxuICAgICAgICBvayA9IHRoaXMuc2ltLnRvZ2dsZURpdmVydFN0b3JhZ2UoKTtcbiAgICAgICAgYnJlYWs7XG4gICAgfVxuXG4gICAgaWYgKG9rKSB7XG4gICAgICBuYXZpZ2F0b3IudmlicmF0ZT8uKDEyKTtcbiAgICB9XG4gICAgdGhpcy5wcm9jZXNzU2ltRXZlbnRzKCk7XG4gICAgdGhpcy5vblN0YXRlQ2hhbmdlZD8uKCk7XG4gIH1cblxuICBwcml2YXRlIHB1bHNlU3ByaXRlKHNwcml0ZT86IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZSk6IHZvaWQge1xuICAgIGlmICghc3ByaXRlKSByZXR1cm47XG4gICAgY29uc3QgYmFzZVNjYWxlWCA9IHNwcml0ZS5zY2FsZVg7XG4gICAgY29uc3QgYmFzZVNjYWxlWSA9IHNwcml0ZS5zY2FsZVk7XG4gICAgdGhpcy50d2VlbnMua2lsbFR3ZWVuc09mKHNwcml0ZSk7XG4gICAgdGhpcy50d2VlbnMuYWRkKHtcbiAgICAgIHRhcmdldHM6IHNwcml0ZSxcbiAgICAgIHNjYWxlWDogYmFzZVNjYWxlWCAqIDEuMTQsXG4gICAgICBzY2FsZVk6IGJhc2VTY2FsZVkgKiAxLjE0LFxuICAgICAgZHVyYXRpb246IDkwLFxuICAgICAgeW95bzogdHJ1ZSxcbiAgICAgIGVhc2U6ICdRdWFkLk91dCcsXG4gICAgICBvbkNvbXBsZXRlOiAoKSA9PiB7XG4gICAgICAgIHNwcml0ZS5zZXRTY2FsZShiYXNlU2NhbGVYLCBiYXNlU2NhbGVZKTtcbiAgICAgIH0sXG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIHNwYXduRmxvYXRpbmdUZXh0KHg6IG51bWJlciwgeTogbnVtYmVyLCBsYWJlbDogc3RyaW5nLCBjb2xvciA9ICcjZmZiZTJlJyk6IHZvaWQge1xuICAgIGNvbnN0IHQgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoeCwgeSAtIDE2LCBsYWJlbCwge1xuICAgICAgICBmb250RmFtaWx5OiAnQ2hha3JhUGV0Y2gsIHNhbnMtc2VyaWYnLFxuICAgICAgICBmb250U2l6ZTogJzE2cHgnLFxuICAgICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgICAgY29sb3IsXG4gICAgICAgIHN0cm9rZTogJyMwOTA2MWEnLFxuICAgICAgICBzdHJva2VUaGlja25lc3M6IDQsXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUsIDAuNSlcbiAgICAgIC5zZXREZXB0aCgyMCk7XG4gICAgdGhpcy53b3JsZENvbnRhaW5lci5hZGQodCk7XG4gICAgdGhpcy5mbG9hdGluZ0xhYmVscy5wdXNoKHsgdGV4dDogdCwgdnk6IC0zNiwgbGlmZTogMCwgbWF4TGlmZTogMC45NSB9KTtcbiAgfVxuXG4gIHByaXZhdGUgcHJvY2Vzc1NpbUV2ZW50cygpOiB2b2lkIHtcbiAgICBjb25zdCBldmVudHM6IFBsYW50RXZlbnRbXSA9IHRoaXMuc2ltLmRyYWluRXZlbnRzKCk7XG4gICAgZm9yIChjb25zdCBldiBvZiBldmVudHMpIHtcbiAgICAgIGlmIChldi5ueCAhPT0gdW5kZWZpbmVkICYmIGV2Lm55ICE9PSB1bmRlZmluZWQgJiYgZXYudGV4dCkge1xuICAgICAgICB0aGlzLnNwYXduRmxvYXRpbmdUZXh0KGV2Lm54LCBldi5ueSwgZXYudGV4dCwgZXYuY29sb3IpO1xuICAgICAgfVxuICAgICAgc3dpdGNoIChldi50eXBlKSB7XG4gICAgICAgIGNhc2UgJ2Z1ZWxfZ2x1Y29zZSc6XG4gICAgICAgICAgdGhpcy5hdWRpby5wbGF5KCdmdWVsJywgeyByYXRlOiAwLjk2LCBqaXR0ZXI6IDAuMDUgfSk7XG4gICAgICAgICAgYnJlYWs7XG4gICAgICAgIGNhc2UgJ2Z1ZWxfb3h5Z2VuJzpcbiAgICAgICAgICB0aGlzLmF1ZGlvLnBsYXkoJ2Z1ZWwnLCB7IHJhdGU6IDEuMTQsIGppdHRlcjogMC4wNSB9KTtcbiAgICAgICAgICBicmVhaztcbiAgICAgICAgY2FzZSAndHVyYmluZV9ib29zdCc6XG4gICAgICAgICAgdGhpcy5hdWRpby5wbGF5KCd0dXJiaW5lX2Jvb3N0JywgeyBqaXR0ZXI6IDAuMDYgfSk7XG4gICAgICAgICAgYnJlYWs7XG4gICAgICAgIGNhc2UgJ3R1cmJpbmVfdG9nZ2xlJzpcbiAgICAgICAgICB0aGlzLmF1ZGlvLnBsYXkoJ2NsaWNrJyk7XG4gICAgICAgICAgYnJlYWs7XG4gICAgICAgIGNhc2UgJ3N0b3JhZ2VfYnVyc3QnOlxuICAgICAgICAgIHRoaXMuYXVkaW8ucGxheSgnYXRwX2J1cnN0Jyk7XG4gICAgICAgICAgYnJlYWs7XG4gICAgICAgIGNhc2UgJ3N0ZWFtX3ZlbnQnOlxuICAgICAgICAgIHRoaXMuYXVkaW8ucGxheSgnc3RlYW0nKTtcbiAgICAgICAgICBicmVhaztcbiAgICAgICAgY2FzZSAnY29vbGFudF9jeWNsZSc6XG4gICAgICAgICAgdGhpcy5hdWRpby5wbGF5KCdjb29sYW50Jyk7XG4gICAgICAgICAgYnJlYWs7XG4gICAgICAgIGNhc2UgJ2FudGlveGlkYW50X3F1ZW5jaCc6XG4gICAgICAgICAgdGhpcy5hdWRpby5wbGF5KCdhbnRpb3hpZGFudCcpO1xuICAgICAgICAgIGJyZWFrO1xuICAgICAgICBjYXNlICdzcGFya19zcGF3bic6XG4gICAgICAgICAgdGhpcy5hdWRpby5wbGF5KCdzcGFyaycsIHsgaml0dGVyOiAwLjEgfSk7XG4gICAgICAgICAgYnJlYWs7XG4gICAgICAgIGNhc2UgJ3ByZXNzdXJlX3NwaWtlJzpcbiAgICAgICAgY2FzZSAnaGVhdF9zdXJnZSc6XG4gICAgICAgIGNhc2UgJ211c2NsZV9zcGlrZV93YXJuJzpcbiAgICAgICAgICB0aGlzLmF1ZGlvLnBsYXkoJ3dhcm5pbmcnKTtcbiAgICAgICAgICBicmVhaztcbiAgICAgICAgY2FzZSAnc2hpZnRfY2xlYXInOlxuICAgICAgICAgIHRoaXMuYXVkaW8ucGxheSgnc2hpZnRfY2xlYXInKTtcbiAgICAgICAgICBicmVhaztcbiAgICAgICAgY2FzZSAnZ2FtZW92ZXInOlxuICAgICAgICAgIHRoaXMuYXVkaW8ucGxheSgnZ2FtZW92ZXInKTtcbiAgICAgICAgICBicmVhaztcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHBvbGxHYW1lcGFkKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBwYWRzID0gbmF2aWdhdG9yLmdldEdhbWVwYWRzID8gbmF2aWdhdG9yLmdldEdhbWVwYWRzKCkgOiBbXTtcbiAgICBjb25zdCBwYWQgPSBwYWRzPy5bMF07XG4gICAgaWYgKCFwYWQpIHJldHVybjtcblxuICAgIGZvciAoY29uc3QgW2J0biwgY2RdIG9mIHRoaXMucGFkQ29vbGRvd25zKSB7XG4gICAgICBpZiAoY2QgPiAwKSB0aGlzLnBhZENvb2xkb3ducy5zZXQoYnRuLCBNYXRoLm1heCgwLCBjZCAtIGR0KSk7XG4gICAgfVxuXG4gICAgY29uc3QgdHJpZ2dlck9uY2UgPSAoYnRuSWR4OiBudW1iZXIsIGFjdGlvbjogc3RyaW5nKSA9PiB7XG4gICAgICBjb25zdCBwcmVzc2VkID0gcGFkLmJ1dHRvbnNbYnRuSWR4XT8ucHJlc3NlZDtcbiAgICAgIGlmIChwcmVzc2VkICYmICh0aGlzLnBhZENvb2xkb3ducy5nZXQoYnRuSWR4KSA/PyAwKSA8PSAwKSB7XG4gICAgICAgIHRoaXMucGFkQ29vbGRvd25zLnNldChidG5JZHgsIDAuMjgpO1xuICAgICAgICB0aGlzLmhhbmRsZUFjdGlvbihhY3Rpb24pO1xuICAgICAgfVxuICAgIH07XG5cbiAgICB0cmlnZ2VyT25jZSgwLCAnYnVyc3QnKTsgLy8gQVxuICAgIHRyaWdnZXJPbmNlKDEsICdzdGVhbScpOyAvLyBCXG4gICAgdHJpZ2dlck9uY2UoMiwgJ2Nvb2xhbnQnKTsgLy8gWFxuICAgIHRyaWdnZXJPbmNlKDMsICdhbnRpb3hpZGFudCcpOyAvLyBZXG4gICAgdHJpZ2dlck9uY2UoNCwgJ2dsdWNvc2UnKTsgLy8gTEJcbiAgICB0cmlnZ2VyT25jZSg1LCAnb3h5Z2VuJyk7IC8vIFJCXG4gIH1cblxuICBwcml2YXRlIGFwcGx5TGF5b3V0KHdpZHRoOiBudW1iZXIsIGhlaWdodDogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLmJnSW1hZ2UgfHwgIXRoaXMud29ybGRDb250YWluZXIpIHJldHVybjtcblxuICAgIC8vIENvdmVyIGJhY2tncm91bmQgc2VhbWxlc3NseVxuICAgIGNvbnN0IGJnU2NhbGUgPSBNYXRoLm1heCh3aWR0aCAvIDIwNDgsIGhlaWdodCAvIDEwMjQpO1xuICAgIHRoaXMuYmdJbWFnZS5zZXRQb3NpdGlvbih3aWR0aCAvIDIsIGhlaWdodCAvIDIpLnNldFNjYWxlKGJnU2NhbGUpO1xuXG4gICAgLy8gUmVzZXJ2ZSB0b3AgSFVEIGJhciBhbmQgYm90dG9tIHNoaWZ0IHN0cmlwIHNvIG1hY2hpbmVyeSBuZXZlciBjb2xsaWRlcyB3aXRoIEhVRFxuICAgIGNvbnN0IHRvcFNhZmUgPSBoZWlnaHQgPCA0NjAgPyA1OCA6IDgyO1xuICAgIGNvbnN0IGJvdHRvbVNhZmUgPSBoZWlnaHQgPCA0NjAgPyAyOCA6IDQyO1xuICAgIGNvbnN0IGF2YWlsVyA9IE1hdGgubWF4KDMyMCwgd2lkdGggLSAyMCk7XG4gICAgY29uc3QgYXZhaWxIID0gTWF0aC5tYXgoMjIwLCBoZWlnaHQgLSB0b3BTYWZlIC0gYm90dG9tU2FmZSk7XG5cbiAgICBjb25zdCBzY2FsZVggPSBhdmFpbFcgLyBMT0dJQ0FMX1c7XG4gICAgY29uc3Qgc2NhbGVZID0gYXZhaWxIIC8gKExPR0lDQUxfSCAtIDExMCk7XG4gICAgdGhpcy53b3JsZFNjYWxlID0gTWF0aC5taW4oc2NhbGVYLCBzY2FsZVkpO1xuXG4gICAgdGhpcy53b3JsZE9mZnNldFggPSAod2lkdGggLSBMT0dJQ0FMX1cgKiB0aGlzLndvcmxkU2NhbGUpIC8gMjtcbiAgICB0aGlzLndvcmxkT2Zmc2V0WSA9IHRvcFNhZmUgKyAoYXZhaWxIIC0gKExPR0lDQUxfSCAtIDExMCkgKiB0aGlzLndvcmxkU2NhbGUpIC8gMiAtIDU1ICogdGhpcy53b3JsZFNjYWxlO1xuXG4gICAgdGhpcy53b3JsZENvbnRhaW5lci5zZXRQb3NpdGlvbih0aGlzLndvcmxkT2Zmc2V0WCwgdGhpcy53b3JsZE9mZnNldFkpLnNldFNjYWxlKHRoaXMud29ybGRTY2FsZSk7XG4gIH1cblxuICB1cGRhdGUoX3RpbWU6IG51bWJlciwgZGVsdGE6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGR0ID0gTWF0aC5taW4oZGVsdGEgLyAxMDAwLCAwLjEpO1xuICAgIHRoaXMuc2ltLnN0ZXAoZHQpO1xuICAgIHRoaXMucHJvY2Vzc1NpbUV2ZW50cygpO1xuICAgIHRoaXMucG9sbEdhbWVwYWQoZHQpO1xuXG4gICAgY29uc3Qgc25hcCA9IHRoaXMuc2ltLmdldFNuYXBzaG90KCk7XG4gICAgdGhpcy5hdWRpby51cGRhdGVUdXJiaW5lSHVtKHNuYXAuYXZnUnBtLCBzbmFwLnNjcmVlbiA9PT0gJ3BsYXlpbmcnKTtcblxuICAgIHRoaXMucmVuZGVyUGlwZXNBbmRGbG93KGR0KTtcbiAgICB0aGlzLnJlbmRlck1hY2hpbmVyeShkdCk7XG4gICAgdGhpcy5zeW5jU3BhcmtzKGR0KTtcbiAgICB0aGlzLnVwZGF0ZUZsb2F0aW5nTGFiZWxzKGR0KTtcblxuICAgIHRoaXMub25TdGF0ZUNoYW5nZWQ/LigpO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJQaXBlc0FuZEZsb3coZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGcgPSB0aGlzLnBpcGVHZng7XG4gICAgZy5jbGVhcigpO1xuXG4gICAgLy8gRHJhdyBvdXRlciBkYXJrIGNvbmR1aXQgY2FzaW5ncyArIGdsb3dpbmcgaW5uZXIgcGlwZSB0cmFjZXNcbiAgICB0aGlzLnBpcGVQYXRocy5mb3JFYWNoKChjdXJ2ZSwgaWR4KSA9PiB7XG4gICAgICBjb25zdCBpc0Nvb2xhbnQgPSBpZHggPT09IDk7XG4gICAgICBjb25zdCBpc0F0cCA9IGlkeCA+PSA1ICYmIGlkeCA8PSA4O1xuICAgICAgY29uc3QgaXNPeHkgPSBpZHggPT09IDE7XG4gICAgICBjb25zdCBiYXNlQ29sb3IgPSBpc0Nvb2xhbnRcbiAgICAgICAgPyB0aGlzLnNpbS5jb29sYW50VGltZXIgPiAwXG4gICAgICAgICAgPyAweDJjZTZmZlxuICAgICAgICAgIDogMHgxYTUzNzBcbiAgICAgICAgOiBpc094eVxuICAgICAgICA/IDB4MmNlNmZmXG4gICAgICAgIDogaXNBdHBcbiAgICAgICAgPyB0aGlzLnNpbS5idXJzdFRpbWVyID4gMFxuICAgICAgICAgID8gMHhmZmYwOGFcbiAgICAgICAgICA6IDB4ZmY5YjI2XG4gICAgICAgIDogMHhmZjdhMTg7XG5cbiAgICAgIGNvbnN0IGdsb3dBbHBoYSA9IGlzQ29vbGFudCA/ICh0aGlzLnNpbS5jb29sYW50VGltZXIgPiAwID8gMC41NSA6IDAuMikgOiAwLjM7XG5cbiAgICAgIGcubGluZVN0eWxlKDE4LCAweDEyMGQzMCwgMC45Mik7XG4gICAgICBjdXJ2ZS5kcmF3KGcsIDI0KTtcbiAgICAgIGcubGluZVN0eWxlKDgsIGJhc2VDb2xvciwgZ2xvd0FscGhhKTtcbiAgICAgIGN1cnZlLmRyYXcoZywgMjQpO1xuICAgICAgZy5saW5lU3R5bGUoMywgYmFzZUNvbG9yLCAwLjg1KTtcbiAgICAgIGN1cnZlLmRyYXcoZywgMjQpO1xuICAgIH0pO1xuXG4gICAgLy8gRVRDIEh1YiBnbG93aW5nIGNvcmVcbiAgICBjb25zdCBldGMgPSBOT0RFX1BPUy5ldGNIdWI7XG4gICAgY29uc3QgZXRjUHVsc2UgPSAwLjcgKyAwLjMgKiBNYXRoLnNpbih0aGlzLnNpbS5zaW1UaW1lICogNSk7XG4gICAgZy5maWxsU3R5bGUoMHgxNjEwM2EsIDAuOTYpO1xuICAgIGcuZmlsbENpcmNsZShldGMueCwgZXRjLnksIDM0KTtcbiAgICBnLmxpbmVTdHlsZSgzLCAweGZmN2ExOCwgMC45KTtcbiAgICBnLnN0cm9rZUNpcmNsZShldGMueCwgZXRjLnksIDM0KTtcbiAgICBnLmZpbGxTdHlsZSgweGZmYmUyZSwgMC4zNSArICh0aGlzLnNpbS5wcm90b25HcmFkaWVudCAvIDEwMCkgKiAwLjUgKiBldGNQdWxzZSk7XG4gICAgZy5maWxsQ2lyY2xlKGV0Yy54LCBldGMueSwgMTgpO1xuXG4gICAgLy8gT3V0cHV0IEJ1cyBub2RlXG4gICAgY29uc3QgYnVzID0gTk9ERV9QT1Mub3V0cHV0QnVzO1xuICAgIGcuZmlsbFN0eWxlKDB4MTYxMDNhLCAwLjk2KTtcbiAgICBnLmZpbGxDaXJjbGUoYnVzLngsIGJ1cy55LCAyNik7XG4gICAgZy5saW5lU3R5bGUoMywgdGhpcy5zaW0uYnVyc3RUaW1lciA+IDAgPyAweGZmZjA4YSA6IDB4MmNlNmZmLCAwLjk1KTtcbiAgICBnLnN0cm9rZUNpcmNsZShidXMueCwgYnVzLnksIDI2KTtcbiAgICBnLmZpbGxTdHlsZSgweGZmN2ExOCwgMC43NSk7XG4gICAgZy5maWxsQ2lyY2xlKGJ1cy54LCBidXMueSwgMTEpO1xuXG4gICAgLy8gQW5pbWF0ZWQgZmxvdyBwYXJ0aWNsZXMgYWxvbmcgcGlwZXNcbiAgICBjb25zdCBmZyA9IHRoaXMuZmxvd0dmeDtcbiAgICBmZy5jbGVhcigpO1xuICAgIGNvbnN0IHRtcCA9IG5ldyBQaGFzZXIuTWF0aC5WZWN0b3IyKCk7XG4gICAgY29uc3QgYWN0aXZlID0gdGhpcy5zaW0uc2NyZWVuID09PSAncGxheWluZycgfHwgdGhpcy5zaW0uc2NyZWVuID09PSAndGl0bGUnO1xuXG4gICAgZm9yIChjb25zdCBwIG9mIHRoaXMuZmxvd1BhcnRpY2xlcykge1xuICAgICAgbGV0IHNwZWVkTXVsdCA9IDAuNjtcbiAgICAgIGlmIChwLnBhdGhJZHggPT09IDApIHNwZWVkTXVsdCA9IDAuMjUgKyAodGhpcy5zaW0uZ2x1Y29zZSAvIDEwMCkgKiAxLjQ7XG4gICAgICBlbHNlIGlmIChwLnBhdGhJZHggPT09IDEpIHNwZWVkTXVsdCA9IDAuMjUgKyAodGhpcy5zaW0ub3h5Z2VuIC8gMTAwKSAqIDEuNDtcbiAgICAgIGVsc2UgaWYgKHAucGF0aElkeCA+PSAyICYmIHAucGF0aElkeCA8PSA0KSB7XG4gICAgICAgIGNvbnN0IHQgPSB0aGlzLnNpbS50dXJiaW5lc1twLnBhdGhJZHggLSAyXTtcbiAgICAgICAgc3BlZWRNdWx0ID0gdD8uZW5hYmxlZCA/IDAuMiArIHQucnBtICogMS42IDogMC4wNTtcbiAgICAgIH0gZWxzZSBpZiAocC5wYXRoSWR4ID49IDUgJiYgcC5wYXRoSWR4IDw9IDcpIHtcbiAgICAgICAgY29uc3QgdCA9IHRoaXMuc2ltLnR1cmJpbmVzW3AucGF0aElkeCAtIDVdO1xuICAgICAgICBzcGVlZE11bHQgPSB0Py5lbmFibGVkID8gMC4yICsgdC5ycG0gKiAxLjggOiAwLjA1O1xuICAgICAgfSBlbHNlIGlmIChwLnBhdGhJZHggPT09IDgpIHtcbiAgICAgICAgc3BlZWRNdWx0ID0gdGhpcy5zaW0uYnVyc3RUaW1lciA+IDAgPyAyLjQgOiAwLjQgKyAodGhpcy5zaW0uYXRwT3V0cHV0IC8gODApICogMS4xO1xuICAgICAgfSBlbHNlIGlmIChwLnBhdGhJZHggPT09IDkpIHtcbiAgICAgICAgc3BlZWRNdWx0ID0gdGhpcy5zaW0uY29vbGFudFRpbWVyID4gMCA/IDIuNCA6IDAuMTg7XG4gICAgICB9XG5cbiAgICAgIGlmIChhY3RpdmUpIHtcbiAgICAgICAgcC50ID0gKHAudCArIHAuc3BlZWQgKiBzcGVlZE11bHQgKiBkdCkgJSAxO1xuICAgICAgfVxuXG4gICAgICBjb25zdCBjdXJ2ZSA9IHRoaXMucGlwZVBhdGhzW3AucGF0aElkeF07XG4gICAgICBjdXJ2ZS5nZXRQb2ludChwLnQsIHRtcCk7XG5cbiAgICAgIGNvbnN0IGFscGhhID0gcC5wYXRoSWR4ID09PSA5ICYmIHRoaXMuc2ltLmNvb2xhbnRUaW1lciA8PSAwID8gMC4yNSA6IDAuOTI7XG4gICAgICBmZy5maWxsU3R5bGUocC5jb2xvciwgYWxwaGEgKiAwLjMyKTtcbiAgICAgIGZnLmZpbGxDaXJjbGUodG1wLngsIHRtcC55LCBwLnJhZGl1cyAqIDIuMSk7XG4gICAgICBmZy5maWxsU3R5bGUocC5jb2xvciwgYWxwaGEpO1xuICAgICAgZmcuZmlsbENpcmNsZSh0bXAueCwgdG1wLnksIHAucmFkaXVzKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHJlbmRlck1hY2hpbmVyeShfZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIC8vIFVwZGF0ZSBUdXJiaW5lc1xuICAgIHRoaXMuc2ltLnR1cmJpbmVzLmZvckVhY2goKHQsIGlkeCkgPT4ge1xuICAgICAgY29uc3QgdmlzID0gdGhpcy50dXJiaW5lVmlzdWFsc1tpZHhdO1xuICAgICAgaWYgKCF2aXMpIHJldHVybjtcbiAgICAgIHZpcy5yb3Rvci5yb3RhdGlvbiA9IHQuYW5nbGU7XG4gICAgICB2aXMucm90b3Iuc2V0QWxwaGEodC5lbmFibGVkID8gMSA6IDAuMzUpO1xuXG4gICAgICBpZiAodC5vdmVyZHJpdmVUaW1lciA+IDApIHtcbiAgICAgICAgdmlzLnJvdG9yLnNldFRpbnQoMHhmZmYwYTYpO1xuICAgICAgfSBlbHNlIGlmICghdC5lbmFibGVkKSB7XG4gICAgICAgIHZpcy5yb3Rvci5zZXRUaW50KDB4NmQ2ODk5KTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHZpcy5yb3Rvci5jbGVhclRpbnQoKTtcbiAgICAgIH1cblxuICAgICAgdmlzLnJpbmcuY2xlYXIoKTtcbiAgICAgIGlmICh0Lm92ZXJkcml2ZVRpbWVyID4gMCkge1xuICAgICAgICBjb25zdCBmcmFjID0gdC5vdmVyZHJpdmVUaW1lciAvIDQuNjtcbiAgICAgICAgdmlzLnJpbmcubGluZVN0eWxlKDQsIDB4ZmZiZTJlLCAwLjk1KTtcbiAgICAgICAgdmlzLnJpbmcuYmVnaW5QYXRoKCk7XG4gICAgICAgIHZpcy5yaW5nLmFyYyh0Lm54LCB0Lm55LCA2OCwgLU1hdGguUEkgLyAyLCAtTWF0aC5QSSAvIDIgKyBNYXRoLlBJICogMiAqIGZyYWMsIGZhbHNlKTtcbiAgICAgICAgdmlzLnJpbmcuc3Ryb2tlUGF0aCgpO1xuICAgICAgfVxuXG4gICAgICB2aXMuc3RhdHVzLnNldFRleHQoXG4gICAgICAgICF0LmVuYWJsZWRcbiAgICAgICAgICA/ICdCWVBBU1NFRCdcbiAgICAgICAgICA6IHQub3ZlcmRyaXZlVGltZXIgPiAwXG4gICAgICAgICAgPyBgQk9PU1QgJHtNYXRoLnJvdW5kKHQuYXRwT3V0cHV0KX0gQVRQYFxuICAgICAgICAgIDogYCR7TWF0aC5yb3VuZCh0LmF0cE91dHB1dCl9IEFUUC9zYFxuICAgICAgKTtcbiAgICB9KTtcblxuICAgIC8vIFVwZGF0ZSBOb2RlIExhYmVscyAmIFdhcm5pbmcgUHVsc2VzXG4gICAgdGhpcy5nbHVjb3NlTWV0ZXIuc2V0VGV4dChgJHtNYXRoLnJvdW5kKHRoaXMuc2ltLmdsdWNvc2UpfSVgKTtcbiAgICB0aGlzLm94eWdlbk1ldGVyLnNldFRleHQoYCR7TWF0aC5yb3VuZCh0aGlzLnNpbS5veHlnZW4pfSVgKTtcbiAgICB0aGlzLnByb3Rvbk1ldGVyLnNldFRleHQoYEgrICR7TWF0aC5yb3VuZCh0aGlzLnNpbS5wcm90b25HcmFkaWVudCl9JWApO1xuXG4gICAgdGhpcy5zdG9yYWdlTWV0ZXIuc2V0VGV4dChcbiAgICAgIHRoaXMuc2ltLmJ1cnN0VGltZXIgPiAwXG4gICAgICAgID8gYEJVUlNUSU5HIWBcbiAgICAgICAgOiBgJHtNYXRoLnJvdW5kKHRoaXMuc2ltLnN0b3JhZ2VBdHApfSUke3RoaXMuc2ltLnN0b3JhZ2VBdHAgPj0gMTggPyAnIFx1MjAyMiBSRUFEWScgOiAnJ31gXG4gICAgKTtcblxuICAgIHRoaXMuc3RlYW1NZXRlci5zZXRUZXh0KFxuICAgICAgdGhpcy5zaW0uc3RlYW1Db29sZG93biA+IDBcbiAgICAgICAgPyBgQ0QgJHt0aGlzLnNpbS5zdGVhbUNvb2xkb3duLnRvRml4ZWQoMSl9c2BcbiAgICAgICAgOiB0aGlzLnNpbS5wcmVzc3VyZSA+PSA3MlxuICAgICAgICA/ICdWRU5UIE5PVyEnXG4gICAgICAgIDogJ1JFQURZJ1xuICAgICk7XG4gICAgdGhpcy5jb29sYW50TWV0ZXIuc2V0VGV4dChcbiAgICAgIHRoaXMuc2ltLmNvb2xhbnRUaW1lciA+IDBcbiAgICAgICAgPyAnQ09PTElORy4uLidcbiAgICAgICAgOiB0aGlzLnNpbS5jb29sYW50Q29vbGRvd24gPiAwXG4gICAgICAgID8gYENEICR7dGhpcy5zaW0uY29vbGFudENvb2xkb3duLnRvRml4ZWQoMSl9c2BcbiAgICAgICAgOiB0aGlzLnNpbS50ZW1wZXJhdHVyZSA+PSA3MlxuICAgICAgICA/ICdDT09MIE5PVyEnXG4gICAgICAgIDogJ1JFQURZJ1xuICAgICk7XG4gICAgdGhpcy5hbnRpTWV0ZXIuc2V0VGV4dChcbiAgICAgIHRoaXMuc2ltLmFudGlveGlkYW50Q29vbGRvd24gPiAwXG4gICAgICAgID8gYENEICR7dGhpcy5zaW0uYW50aW94aWRhbnRDb29sZG93bi50b0ZpeGVkKDEpfXNgXG4gICAgICAgIDogdGhpcy5zaW0uc3BhcmtzLmxlbmd0aCA+IDBcbiAgICAgICAgPyBgUVVFTkNIICgke3RoaXMuc2ltLnNwYXJrcy5sZW5ndGh9KWBcbiAgICAgICAgOiAnUkVBRFknXG4gICAgKTtcblxuICAgIC8vIERpdmVydCBzd2l0Y2ggdmlzdWFsXG4gICAgY29uc3QgZFBvcyA9IE5PREVfUE9TLmRpdmVydFN3aXRjaDtcbiAgICB0aGlzLmRpdmVydEdmeC5jbGVhcigpO1xuICAgIHRoaXMuZGl2ZXJ0R2Z4LmZpbGxTdHlsZSh0aGlzLnNpbS5kaXZlcnRTdG9yYWdlID8gMHgxNjRhNjYgOiAweDE2MTAzYSwgMC45Mik7XG4gICAgdGhpcy5kaXZlcnRHZnguZmlsbFJvdW5kZWRSZWN0KGRQb3MueCAtIDc2LCBkUG9zLnkgLSAyMiwgMTUyLCA0NCwgMTApO1xuICAgIHRoaXMuZGl2ZXJ0R2Z4LmxpbmVTdHlsZSgyLCB0aGlzLnNpbS5kaXZlcnRTdG9yYWdlID8gMHgyY2U2ZmYgOiAweDYyNWE5YywgMC45NSk7XG4gICAgdGhpcy5kaXZlcnRHZnguc3Ryb2tlUm91bmRlZFJlY3QoZFBvcy54IC0gNzYsIGRQb3MueSAtIDIyLCAxNTIsIDQ0LCAxMCk7XG4gICAgdGhpcy5kaXZlcnRMYWJlbC5zZXRUZXh0KFxuICAgICAgYCR7dGhpcy5zaW0uZGl2ZXJ0U3RvcmFnZSA/ICdTVE9SSU5HOiBPTicgOiAnRElWRVJUOiBPRkYnfSR7dGhpcy5oaygnUycpfWBcbiAgICApO1xuXG4gICAgLy8gVXJnZW50IGhhbG8gRlggb24gb3ZlcmxvYWRlZCB2YWx2ZXMgLyByZWFkeSBidXJzdFxuICAgIGNvbnN0IGZ4ID0gdGhpcy5meEdmeDtcbiAgICBmeC5jbGVhcigpO1xuICAgIGNvbnN0IHB1bHNlID0gMC41ICsgMC41ICogTWF0aC5zaW4odGhpcy5zaW0uc2ltVGltZSAqIDEwKTtcblxuICAgIGlmICh0aGlzLnNpbS5wcmVzc3VyZSA+PSA3Mikge1xuICAgICAgZngubGluZVN0eWxlKDQsIDB4ZmYzMzY2LCAwLjQ1ICsgMC41ICogcHVsc2UpO1xuICAgICAgZnguc3Ryb2tlQ2lyY2xlKE5PREVfUE9TLnN0ZWFtVmFsdmUueCwgTk9ERV9QT1Muc3RlYW1WYWx2ZS55LCA1NCArIHB1bHNlICogOCk7XG4gICAgfVxuICAgIGlmICh0aGlzLnNpbS50ZW1wZXJhdHVyZSA+PSA3Mikge1xuICAgICAgZngubGluZVN0eWxlKDQsIDB4ZmY1ZTFhLCAwLjQ1ICsgMC41ICogcHVsc2UpO1xuICAgICAgZnguc3Ryb2tlQ2lyY2xlKE5PREVfUE9TLmNvb2xhbnRQdW1wLngsIE5PREVfUE9TLmNvb2xhbnRQdW1wLnksIDU0ICsgcHVsc2UgKiA4KTtcbiAgICB9XG4gICAgaWYgKHRoaXMuc2ltLnNwYXJrcy5sZW5ndGggPiAwKSB7XG4gICAgICBmeC5saW5lU3R5bGUoNCwgMHgzZWYyYTgsIDAuNCArIDAuNTUgKiBwdWxzZSk7XG4gICAgICBmeC5zdHJva2VDaXJjbGUoTk9ERV9QT1MuYW50aW94aWRhbnQueCwgTk9ERV9QT1MuYW50aW94aWRhbnQueSwgNTAgKyBwdWxzZSAqIDgpO1xuICAgIH1cbiAgICBpZiAodGhpcy5zaW0uc3RvcmFnZUF0cCA+PSAxOCAmJiAodGhpcy5zaW0uc3Bpa2VXYXJuaW5nVGltZXIgPiAwIHx8IHRoaXMuc2ltLnNwaWtlQWN0aXZlVGltZXIgPiAwKSkge1xuICAgICAgZngubGluZVN0eWxlKDQsIDB4ZmZiZTJlLCAwLjQ1ICsgMC41ICogcHVsc2UpO1xuICAgICAgZnguc3Ryb2tlQ2lyY2xlKE5PREVfUE9TLnN0b3JhZ2VDZWxsLngsIE5PREVfUE9TLnN0b3JhZ2VDZWxsLnksIDY4ICsgcHVsc2UgKiA5KTtcbiAgICB9XG4gICAgaWYgKHRoaXMuc2ltLmJ1cnN0VGltZXIgPiAwKSB7XG4gICAgICBmeC5saW5lU3R5bGUoNSwgMHhmZmYwOGEsIDAuODUpO1xuICAgICAgZnguc3Ryb2tlQ2lyY2xlKE5PREVfUE9TLnN0b3JhZ2VDZWxsLngsIE5PREVfUE9TLnN0b3JhZ2VDZWxsLnksIDcyKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHN5bmNTcGFya3MoZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGFjdGl2ZUlkcyA9IG5ldyBTZXQodGhpcy5zaW0uc3BhcmtzLm1hcCgocykgPT4gcy5pZCkpO1xuXG4gICAgLy8gUmVtb3ZlIHF1ZW5jaGVkIHNwYXJrc1xuICAgIGZvciAoY29uc3QgW2lkLCB2aXNdIG9mIHRoaXMuc3BhcmtWaXN1YWxzKSB7XG4gICAgICBpZiAoIWFjdGl2ZUlkcy5oYXMoaWQpKSB7XG4gICAgICAgIHZpcy5zcHJpdGUuZGVzdHJveSgpO1xuICAgICAgICB2aXMuaGl0Wm9uZS5kZXN0cm95KCk7XG4gICAgICAgIHRoaXMuc3BhcmtWaXN1YWxzLmRlbGV0ZShpZCk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gQWRkIG9yIGFuaW1hdGUgYWN0aXZlIHNwYXJrc1xuICAgIGZvciAoY29uc3Qgc3Agb2YgdGhpcy5zaW0uc3BhcmtzKSB7XG4gICAgICBsZXQgdmlzID0gdGhpcy5zcGFya1Zpc3VhbHMuZ2V0KHNwLmlkKTtcbiAgICAgIGlmICghdmlzKSB7XG4gICAgICAgIGNvbnN0IHNwcml0ZSA9IHRoaXMuYWRkXG4gICAgICAgICAgLmltYWdlKHNwLm54LCBzcC5ueSwgJ3JhZGljYWxfc3BhcmsnKVxuICAgICAgICAgIC5zZXREaXNwbGF5U2l6ZSg4NiwgODYpXG4gICAgICAgICAgLnNldERlcHRoKDE1KTtcbiAgICAgICAgY29uc3QgaGl0Wm9uZSA9IHRoaXMuYWRkXG4gICAgICAgICAgLnpvbmUoc3AubngsIHNwLm55LCA5NiwgOTYpXG4gICAgICAgICAgLnNldERlcHRoKDE2KVxuICAgICAgICAgIC5zZXRJbnRlcmFjdGl2ZSh7IHVzZUhhbmRDdXJzb3I6IHRydWUgfSk7XG4gICAgICAgIGhpdFpvbmUub24oJ3BvaW50ZXJkb3duJywgKCkgPT4ge1xuICAgICAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgICAgICBpZiAodGhpcy5zaW0uZGVwbG95QW50aW94aWRhbnQoc3AuaWQpKSB7XG4gICAgICAgICAgICBuYXZpZ2F0b3IudmlicmF0ZT8uKDE1KTtcbiAgICAgICAgICAgIHRoaXMucHJvY2Vzc1NpbUV2ZW50cygpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSk7XG4gICAgICAgIHRoaXMud29ybGRDb250YWluZXIuYWRkKFtzcHJpdGUsIGhpdFpvbmVdKTtcbiAgICAgICAgdmlzID0geyBpZDogc3AuaWQsIHNwcml0ZSwgaGl0Wm9uZSB9O1xuICAgICAgICB0aGlzLnNwYXJrVmlzdWFscy5zZXQoc3AuaWQsIHZpcyk7XG4gICAgICB9XG5cbiAgICAgIHZpcy5zcHJpdGUucm90YXRpb24gKz0gZHQgKiA0LjU7XG4gICAgICBjb25zdCBzID0gMC45MiArIDAuMTYgKiBNYXRoLnNpbihzcC5hZ2UgKiAxNik7XG4gICAgICB2aXMuc3ByaXRlLnNldERpc3BsYXlTaXplKDg2ICogcywgODYgKiBzKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZUZsb2F0aW5nTGFiZWxzKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBmb3IgKGxldCBpID0gdGhpcy5mbG9hdGluZ0xhYmVscy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3QgZmwgPSB0aGlzLmZsb2F0aW5nTGFiZWxzW2ldO1xuICAgICAgZmwubGlmZSArPSBkdDtcbiAgICAgIGZsLnRleHQueSArPSBmbC52eSAqIGR0O1xuICAgICAgZmwudGV4dC5zZXRBbHBoYShNYXRoLm1heCgwLCAxIC0gZmwubGlmZSAvIGZsLm1heExpZmUpKTtcbiAgICAgIGlmIChmbC5saWZlID49IGZsLm1heExpZmUpIHtcbiAgICAgICAgZmwudGV4dC5kZXN0cm95KCk7XG4gICAgICAgIHRoaXMuZmxvYXRpbmdMYWJlbHMuc3BsaWNlKGksIDEpO1xuICAgICAgfVxuICAgIH1cbiAgfVxufVxuIiwgImltcG9ydCB0eXBlIHsgRWZmaWNpZW5jeUdyYWRlLCBTaGlmdENvbmZpZyB9IGZyb20gJy4vdHlwZXMnO1xuXG5jb25zdCBTSElGVF9QUkVTRVRTOiBTaGlmdENvbmZpZ1tdID0gW1xuICB7XG4gICAgc2hpZnQ6IDEsXG4gICAgbmFtZTogJ1JFU1RJTkcgVE9ORScsXG4gICAgZHVyYXRpb246IDM2LFxuICAgIGJhc2VEZW1hbmQ6IDI0LFxuICAgIHNwaWtlSGVpZ2h0OiAxNixcbiAgICBzcGlrZUludGVydmFsOiAxNSxcbiAgICBoYXphcmRSYXRlOiAwLjQ1LFxuICAgIHByZXNzdXJlU3Bpa2VDaGFuY2U6IDAuMzUsXG4gICAgaGVhdFN1cmdlQ2hhbmNlOiAwLjMsXG4gICAgc3BhcmtDaGFuY2U6IDAuMzUsXG4gIH0sXG4gIHtcbiAgICBzaGlmdDogMixcbiAgICBuYW1lOiAnQlJJU0sgU1RSSURFJyxcbiAgICBkdXJhdGlvbjogNDAsXG4gICAgYmFzZURlbWFuZDogMzIsXG4gICAgc3Bpa2VIZWlnaHQ6IDI0LFxuICAgIHNwaWtlSW50ZXJ2YWw6IDEzLjUsXG4gICAgaGF6YXJkUmF0ZTogMC42NSxcbiAgICBwcmVzc3VyZVNwaWtlQ2hhbmNlOiAwLjM1LFxuICAgIGhlYXRTdXJnZUNoYW5jZTogMC4zNSxcbiAgICBzcGFya0NoYW5jZTogMC4zLFxuICB9LFxuICB7XG4gICAgc2hpZnQ6IDMsXG4gICAgbmFtZTogJ1NQUklOVCBCVVJTVCcsXG4gICAgZHVyYXRpb246IDQ0LFxuICAgIGJhc2VEZW1hbmQ6IDQwLFxuICAgIHNwaWtlSGVpZ2h0OiAzMixcbiAgICBzcGlrZUludGVydmFsOiAxMixcbiAgICBoYXphcmRSYXRlOiAwLjg1LFxuICAgIHByZXNzdXJlU3Bpa2VDaGFuY2U6IDAuMzQsXG4gICAgaGVhdFN1cmdlQ2hhbmNlOiAwLjMzLFxuICAgIHNwYXJrQ2hhbmNlOiAwLjMzLFxuICB9LFxuICB7XG4gICAgc2hpZnQ6IDQsXG4gICAgbmFtZTogJ0hFQVZZIExJRlQnLFxuICAgIGR1cmF0aW9uOiA0NixcbiAgICBiYXNlRGVtYW5kOiA0NyxcbiAgICBzcGlrZUhlaWdodDogMzgsXG4gICAgc3Bpa2VJbnRlcnZhbDogMTEsXG4gICAgaGF6YXJkUmF0ZTogMS4wNSxcbiAgICBwcmVzc3VyZVNwaWtlQ2hhbmNlOiAwLjM0LFxuICAgIGhlYXRTdXJnZUNoYW5jZTogMC4zMyxcbiAgICBzcGFya0NoYW5jZTogMC4zMyxcbiAgfSxcbiAge1xuICAgIHNoaWZ0OiA1LFxuICAgIG5hbWU6ICdISUlUIE9WRVJMT0FEJyxcbiAgICBkdXJhdGlvbjogNTAsXG4gICAgYmFzZURlbWFuZDogNTQsXG4gICAgc3Bpa2VIZWlnaHQ6IDQ0LFxuICAgIHNwaWtlSW50ZXJ2YWw6IDEwLFxuICAgIGhhemFyZFJhdGU6IDEuMjUsXG4gICAgcHJlc3N1cmVTcGlrZUNoYW5jZTogMC4zMyxcbiAgICBoZWF0U3VyZ2VDaGFuY2U6IDAuMzQsXG4gICAgc3BhcmtDaGFuY2U6IDAuMzMsXG4gIH0sXG5dO1xuXG5leHBvcnQgZnVuY3Rpb24gZ2V0U2hpZnRDb25maWcoc2hpZnROdW1iZXI6IG51bWJlcik6IFNoaWZ0Q29uZmlnIHtcbiAgaWYgKHNoaWZ0TnVtYmVyIDw9IFNISUZUX1BSRVNFVFMubGVuZ3RoKSB7XG4gICAgcmV0dXJuIFNISUZUX1BSRVNFVFNbTWF0aC5tYXgoMCwgc2hpZnROdW1iZXIgLSAxKV07XG4gIH1cbiAgY29uc3QgZXh0cmEgPSBzaGlmdE51bWJlciAtIFNISUZUX1BSRVNFVFMubGVuZ3RoO1xuICByZXR1cm4ge1xuICAgIHNoaWZ0OiBzaGlmdE51bWJlcixcbiAgICBuYW1lOiBgUEVBSyBTVVJHRSAke3NoaWZ0TnVtYmVyfWAsXG4gICAgZHVyYXRpb246IDUyLFxuICAgIGJhc2VEZW1hbmQ6IE1hdGgubWluKDgyLCA1NCArIGV4dHJhICogNSksXG4gICAgc3Bpa2VIZWlnaHQ6IE1hdGgubWluKDU4LCA0NCArIGV4dHJhICogMy41KSxcbiAgICBzcGlrZUludGVydmFsOiBNYXRoLm1heCg3LjIsIDEwIC0gZXh0cmEgKiAwLjQ1KSxcbiAgICBoYXphcmRSYXRlOiBNYXRoLm1pbigyLjIsIDEuMjUgKyBleHRyYSAqIDAuMTgpLFxuICAgIHByZXNzdXJlU3Bpa2VDaGFuY2U6IDAuMzMsXG4gICAgaGVhdFN1cmdlQ2hhbmNlOiAwLjM0LFxuICAgIHNwYXJrQ2hhbmNlOiAwLjMzLFxuICB9O1xufVxuXG5leHBvcnQgZnVuY3Rpb24gY29tcHV0ZUVmZmljaWVuY3lHcmFkZShlZmZpY2llbmN5OiBudW1iZXIpOiBFZmZpY2llbmN5R3JhZGUge1xuICBpZiAoZWZmaWNpZW5jeSA+PSA5MikgcmV0dXJuICdTJztcbiAgaWYgKGVmZmljaWVuY3kgPj0gODApIHJldHVybiAnQSc7XG4gIGlmIChlZmZpY2llbmN5ID49IDY2KSByZXR1cm4gJ0InO1xuICBpZiAoZWZmaWNpZW5jeSA+PSA1MCkgcmV0dXJuICdDJztcbiAgcmV0dXJuICdEJztcbn1cbiIsICJpbXBvcnQgeyBjb21wdXRlRWZmaWNpZW5jeUdyYWRlLCBnZXRTaGlmdENvbmZpZyB9IGZyb20gJy4vc2hpZnRzJztcbmltcG9ydCB0eXBlIHsgR2FtZVNjcmVlbiwgUGxhbnRFdmVudCwgUGxhbnRTbmFwc2hvdCwgUmFkaWNhbFNwYXJrLCBUdXJiaW5lU3RhdGUgfSBmcm9tICcuL3R5cGVzJztcblxuZXhwb3J0IGNvbnN0IExPR0lDQUxfVyA9IDEyODA7XG5leHBvcnQgY29uc3QgTE9HSUNBTF9IID0gNzIwO1xuXG5leHBvcnQgY29uc3QgTk9ERV9QT1MgPSB7XG4gIGdsdWNvc2U6IHsgeDogMTYwLCB5OiAyNTUgfSxcbiAgb3h5Z2VuOiB7IHg6IDE2MCwgeTogNDk1IH0sXG4gIGV0Y0h1YjogeyB4OiAzNTAsIHk6IDM3NSB9LFxuICB0dXJiaW5lczogW1xuICAgIHsgeDogNjM1LCB5OiAxOTUsIGxhYmVsOiAnVFVSQklORSBBJywgaG90a2V5OiAnUScgfSxcbiAgICB7IHg6IDYzNSwgeTogMzc1LCBsYWJlbDogJ1RVUkJJTkUgQicsIGhvdGtleTogJ1cnIH0sXG4gICAgeyB4OiA2MzUsIHk6IDU1NSwgbGFiZWw6ICdUVVJCSU5FIEMnLCBob3RrZXk6ICdFJyB9LFxuICBdLFxuICBzdGVhbVZhbHZlOiB7IHg6IDg4NSwgeTogMTk1IH0sXG4gIGNvb2xhbnRQdW1wOiB7IHg6IDg4NSwgeTogNTU1IH0sXG4gIGFudGlveGlkYW50OiB7IHg6IDM2NSwgeTogNTc1IH0sXG4gIG91dHB1dEJ1czogeyB4OiA4OTUsIHk6IDM3NSB9LFxuICBzdG9yYWdlQ2VsbDogeyB4OiAxMDk1LCB5OiAzMzUgfSxcbiAgZGl2ZXJ0U3dpdGNoOiB7IHg6IDEwOTUsIHk6IDQ5NSB9LFxufSBhcyBjb25zdDtcblxuY29uc3QgU1BBUktfU1BPVFMgPSBbXG4gIHsgeDogNDg1LCB5OiAyMjAgfSxcbiAgeyB4OiA0ODUsIHk6IDUyMCB9LFxuICB7IHg6IDc2NSwgeTogMjcwIH0sXG4gIHsgeDogNzY1LCB5OiA0ODAgfSxcbiAgeyB4OiA0NjUsIHk6IDM3NSB9LFxuICB7IHg6IDc3NSwgeTogMzc1IH0sXG5dO1xuXG5mdW5jdGlvbiBjbGFtcCh2OiBudW1iZXIsIG1pbjogbnVtYmVyLCBtYXg6IG51bWJlcik6IG51bWJlciB7XG4gIHJldHVybiB2IDwgbWluID8gbWluIDogdiA+IG1heCA/IG1heCA6IHY7XG59XG5cbmV4cG9ydCBjbGFzcyBQbGFudFNpbXVsYXRpb24ge1xuICBzY3JlZW46IEdhbWVTY3JlZW4gPSAndGl0bGUnO1xuICBzY29yZSA9IDA7XG4gIGJlc3RTY29yZSA9IDA7XG4gIHNoaWZ0ID0gMTtcbiAgc2hpZnRFbGFwc2VkID0gMDtcblxuICBpbnRlZ3JpdHkgPSAxMDA7XG4gIHByZXNzdXJlID0gMjI7XG4gIHRlbXBlcmF0dXJlID0gMjY7XG4gIGdsdWNvc2UgPSA2MjtcbiAgb3h5Z2VuID0gNjI7XG4gIHByb3RvbkdyYWRpZW50ID0gNTY7XG4gIHN0b3JhZ2VBdHAgPSAzNTtcbiAgZGl2ZXJ0U3RvcmFnZSA9IGZhbHNlO1xuXG4gIGF0cE91dHB1dCA9IDI4O1xuICBkZW1hbmQgPSAyNDtcbiAgZWZmaWNpZW5jeSA9IDkyO1xuXG4gIGJ1cnN0VGltZXIgPSAwO1xuICBjb29sYW50VGltZXIgPSAwO1xuICBzdGVhbUNvb2xkb3duID0gMDtcbiAgY29vbGFudENvb2xkb3duID0gMDtcbiAgYW50aW94aWRhbnRDb29sZG93biA9IDA7XG5cbiAgc3Bpa2VDb3VudGRvd24gPSAxMTtcbiAgc3Bpa2VXYXJuaW5nVGltZXIgPSAwO1xuICBzcGlrZUFjdGl2ZVRpbWVyID0gMDtcbiAgaGF6YXJkVGltZXIgPSA3LjU7XG4gIHNpbVRpbWUgPSAwO1xuXG4gIGdhbWVvdmVyUmVhc29uID0gJyc7XG4gIGFsZXJ0VGV4dCA9ICcnO1xuICBhbGVydEtpbmQ6ICdub25lJyB8ICdkYW5nZXInIHwgJ3NwaWtlJyB8ICdpbmZvJyA9ICdub25lJztcbiAgYWxlcnRIb2xkVGltZXIgPSAwO1xuXG4gIHR1cmJpbmVzOiBUdXJiaW5lU3RhdGVbXSA9IFtdO1xuICBzcGFya3M6IFJhZGljYWxTcGFya1tdID0gW107XG4gIGV2ZW50czogUGxhbnRFdmVudFtdID0gW107XG5cbiAgLy8gUm9sbGluZyBvc2NpbGxvc2NvcGUgaGlzdG9yeSAoNjAgc2FtcGxlcylcbiAgZGVtYW5kSGlzdG9yeTogbnVtYmVyW10gPSBbXTtcbiAgYXRwSGlzdG9yeTogbnVtYmVyW10gPSBbXTtcbiAgcHJpdmF0ZSBoaXN0b3J5QWNjdW0gPSAwO1xuICBwcml2YXRlIG5leHRTcGFya0lkID0gMTtcbiAgcHJpdmF0ZSBybmdTdGF0ZSA9IDEzMzc7XG5cbiAgY29uc3RydWN0b3IoYmVzdFNjb3JlID0gMCkge1xuICAgIHRoaXMuYmVzdFNjb3JlID0gYmVzdFNjb3JlO1xuICAgIHRoaXMucmVzZXRSdW4oJ3RpdGxlJyk7XG4gIH1cblxuICBwcml2YXRlIHJhbmQoKTogbnVtYmVyIHtcbiAgICAvLyBEZXRlcm1pbmlzdGljIExlaG1lciBQUk5HIGZvciByZXByb2R1Y2libGUgcGxheXRlc3Qgc2ltdWxhdGlvbnNcbiAgICB0aGlzLnJuZ1N0YXRlID0gKHRoaXMucm5nU3RhdGUgKiA0ODI3MSkgJSAyMTQ3NDgzNjQ3O1xuICAgIHJldHVybiAodGhpcy5ybmdTdGF0ZSAtIDEpIC8gMjE0NzQ4MzY0NjtcbiAgfVxuXG4gIHJlc2V0UnVuKHRhcmdldFNjcmVlbjogR2FtZVNjcmVlbiA9ICdwbGF5aW5nJyk6IHZvaWQge1xuICAgIHRoaXMuc2NyZWVuID0gdGFyZ2V0U2NyZWVuO1xuICAgIHRoaXMuc2NvcmUgPSAwO1xuICAgIHRoaXMuc2hpZnQgPSAxO1xuICAgIHRoaXMuc2hpZnRFbGFwc2VkID0gMDtcbiAgICB0aGlzLmludGVncml0eSA9IDEwMDtcbiAgICB0aGlzLnByZXNzdXJlID0gMjI7XG4gICAgdGhpcy50ZW1wZXJhdHVyZSA9IDI2O1xuICAgIHRoaXMuZ2x1Y29zZSA9IDY1O1xuICAgIHRoaXMub3h5Z2VuID0gNjU7XG4gICAgdGhpcy5wcm90b25HcmFkaWVudCA9IDU4O1xuICAgIHRoaXMuc3RvcmFnZUF0cCA9IDQwO1xuICAgIHRoaXMuZGl2ZXJ0U3RvcmFnZSA9IGZhbHNlO1xuICAgIHRoaXMuYXRwT3V0cHV0ID0gMjg7XG4gICAgdGhpcy5kZW1hbmQgPSAyNDtcbiAgICB0aGlzLmVmZmljaWVuY3kgPSA5MjtcbiAgICB0aGlzLmJ1cnN0VGltZXIgPSAwO1xuICAgIHRoaXMuY29vbGFudFRpbWVyID0gMDtcbiAgICB0aGlzLnN0ZWFtQ29vbGRvd24gPSAwO1xuICAgIHRoaXMuY29vbGFudENvb2xkb3duID0gMDtcbiAgICB0aGlzLmFudGlveGlkYW50Q29vbGRvd24gPSAwO1xuICAgIHRoaXMuc3Bpa2VDb3VudGRvd24gPSAxMTtcbiAgICB0aGlzLnNwaWtlV2FybmluZ1RpbWVyID0gMDtcbiAgICB0aGlzLnNwaWtlQWN0aXZlVGltZXIgPSAwO1xuICAgIHRoaXMuaGF6YXJkVGltZXIgPSA4O1xuICAgIHRoaXMuc2ltVGltZSA9IDA7XG4gICAgdGhpcy5nYW1lb3ZlclJlYXNvbiA9ICcnO1xuICAgIHRoaXMuYWxlcnRUZXh0ID0gJyc7XG4gICAgdGhpcy5hbGVydEtpbmQgPSAnbm9uZSc7XG4gICAgdGhpcy5hbGVydEhvbGRUaW1lciA9IDA7XG4gICAgdGhpcy5zcGFya3MgPSBbXTtcbiAgICB0aGlzLmV2ZW50cyA9IFtdO1xuICAgIHRoaXMubmV4dFNwYXJrSWQgPSAxO1xuICAgIHRoaXMucm5nU3RhdGUgPSAxMzM3O1xuXG4gICAgdGhpcy50dXJiaW5lcyA9IE5PREVfUE9TLnR1cmJpbmVzLm1hcCgodCwgaSkgPT4gKHtcbiAgICAgIGlkOiBpLFxuICAgICAgbGFiZWw6IHQubGFiZWwsXG4gICAgICBob3RrZXk6IHQuaG90a2V5LFxuICAgICAgZW5hYmxlZDogdHJ1ZSxcbiAgICAgIHJwbTogMC40OCxcbiAgICAgIGFuZ2xlOiBpICogMS4xLFxuICAgICAgb3ZlcmRyaXZlVGltZXI6IDAsXG4gICAgICBhdHBPdXRwdXQ6IDksXG4gICAgICBueDogdC54LFxuICAgICAgbnk6IHQueSxcbiAgICB9KSk7XG5cbiAgICB0aGlzLmRlbWFuZEhpc3RvcnkgPSBuZXcgQXJyYXkoNjQpLmZpbGwoMjQpO1xuICAgIHRoaXMuYXRwSGlzdG9yeSA9IG5ldyBBcnJheSg2NCkuZmlsbCgyOCk7XG4gICAgdGhpcy5oaXN0b3J5QWNjdW0gPSAwO1xuICB9XG5cbiAgZHJhaW5FdmVudHMoKTogUGxhbnRFdmVudFtdIHtcbiAgICBpZiAodGhpcy5ldmVudHMubGVuZ3RoID09PSAwKSByZXR1cm4gW107XG4gICAgY29uc3Qgb3V0ID0gdGhpcy5ldmVudHM7XG4gICAgdGhpcy5ldmVudHMgPSBbXTtcbiAgICByZXR1cm4gb3V0O1xuICB9XG5cbiAgcHJpdmF0ZSBlbWl0KGV2OiBQbGFudEV2ZW50KTogdm9pZCB7XG4gICAgdGhpcy5ldmVudHMucHVzaChldik7XG4gIH1cblxuICBwcml2YXRlIHNldEJhbm5lcih0ZXh0OiBzdHJpbmcsIGtpbmQ6ICdkYW5nZXInIHwgJ3NwaWtlJyB8ICdpbmZvJywgZHVyYXRpb24gPSAyLjQpOiB2b2lkIHtcbiAgICB0aGlzLmFsZXJ0VGV4dCA9IHRleHQ7XG4gICAgdGhpcy5hbGVydEtpbmQgPSBraW5kO1xuICAgIHRoaXMuYWxlcnRIb2xkVGltZXIgPSBkdXJhdGlvbjtcbiAgfVxuXG4gIC8vIC0tLSBQbGF5ZXIgSW50ZXJhY3RpdmUgQWN0aW9ucyAtLS1cblxuICBmZWVkR2x1Y29zZSgpOiBib29sZWFuIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuIGZhbHNlO1xuICAgIHRoaXMuZ2x1Y29zZSA9IGNsYW1wKHRoaXMuZ2x1Y29zZSArIDI2LCAwLCAxMDApO1xuICAgIHRoaXMuZW1pdCh7XG4gICAgICB0eXBlOiAnZnVlbF9nbHVjb3NlJyxcbiAgICAgIG54OiBOT0RFX1BPUy5nbHVjb3NlLngsXG4gICAgICBueTogTk9ERV9QT1MuZ2x1Y29zZS55LFxuICAgICAgdGV4dDogJytHTFVDT1NFJyxcbiAgICAgIGNvbG9yOiAnI2ZmYmUyZScsXG4gICAgfSk7XG4gICAgcmV0dXJuIHRydWU7XG4gIH1cblxuICBmZWVkT3h5Z2VuKCk6IGJvb2xlYW4ge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm4gZmFsc2U7XG4gICAgdGhpcy5veHlnZW4gPSBjbGFtcCh0aGlzLm94eWdlbiArIDI2LCAwLCAxMDApO1xuICAgIHRoaXMuZW1pdCh7XG4gICAgICB0eXBlOiAnZnVlbF9veHlnZW4nLFxuICAgICAgbng6IE5PREVfUE9TLm94eWdlbi54LFxuICAgICAgbnk6IE5PREVfUE9TLm94eWdlbi55LFxuICAgICAgdGV4dDogJytPWFlHRU4nLFxuICAgICAgY29sb3I6ICcjMmNlNmZmJyxcbiAgICB9KTtcbiAgICByZXR1cm4gdHJ1ZTtcbiAgfVxuXG4gIGJvb3N0VHVyYmluZShpbmRleDogbnVtYmVyKTogYm9vbGVhbiB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybiBmYWxzZTtcbiAgICBjb25zdCB0ID0gdGhpcy50dXJiaW5lc1tpbmRleF07XG4gICAgaWYgKCF0KSByZXR1cm4gZmFsc2U7XG4gICAgaWYgKCF0LmVuYWJsZWQpIHtcbiAgICAgIHQuZW5hYmxlZCA9IHRydWU7XG4gICAgfVxuICAgIHQub3ZlcmRyaXZlVGltZXIgPSA0LjY7XG4gICAgdGhpcy5wcmVzc3VyZSA9IGNsYW1wKHRoaXMucHJlc3N1cmUgKyA0LjUsIDAsIDEwMCk7XG4gICAgdGhpcy50ZW1wZXJhdHVyZSA9IGNsYW1wKHRoaXMudGVtcGVyYXR1cmUgKyAzLjUsIDAsIDEwMCk7XG4gICAgdGhpcy5lbWl0KHtcbiAgICAgIHR5cGU6ICd0dXJiaW5lX2Jvb3N0JyxcbiAgICAgIG54OiB0Lm54LFxuICAgICAgbnk6IHQubnksXG4gICAgICB0ZXh0OiAnT1ZFUkRSSVZFIScsXG4gICAgICBjb2xvcjogJyNmZjdhMTgnLFxuICAgIH0pO1xuICAgIHJldHVybiB0cnVlO1xuICB9XG5cbiAgdG9nZ2xlVHVyYmluZShpbmRleDogbnVtYmVyKTogYm9vbGVhbiB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybiBmYWxzZTtcbiAgICBjb25zdCB0ID0gdGhpcy50dXJiaW5lc1tpbmRleF07XG4gICAgaWYgKCF0KSByZXR1cm4gZmFsc2U7XG4gICAgdC5lbmFibGVkID0gIXQuZW5hYmxlZDtcbiAgICB0aGlzLmVtaXQoe1xuICAgICAgdHlwZTogJ3R1cmJpbmVfdG9nZ2xlJyxcbiAgICAgIG54OiB0Lm54LFxuICAgICAgbnk6IHQubnksXG4gICAgICB0ZXh0OiB0LmVuYWJsZWQgPyAnR0FURSBPUEVOJyA6ICdHQVRFIFNIVVQnLFxuICAgICAgY29sb3I6IHQuZW5hYmxlZCA/ICcjM2VmMmE4JyA6ICcjYTlhNGQ0JyxcbiAgICB9KTtcbiAgICByZXR1cm4gdHJ1ZTtcbiAgfVxuXG4gIHRvZ2dsZURpdmVydFN0b3JhZ2UoKTogYm9vbGVhbiB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybiBmYWxzZTtcbiAgICB0aGlzLmRpdmVydFN0b3JhZ2UgPSAhdGhpcy5kaXZlcnRTdG9yYWdlO1xuICAgIHRoaXMuZW1pdCh7XG4gICAgICB0eXBlOiAndHVyYmluZV90b2dnbGUnLFxuICAgICAgbng6IE5PREVfUE9TLmRpdmVydFN3aXRjaC54LFxuICAgICAgbnk6IE5PREVfUE9TLmRpdmVydFN3aXRjaC55LFxuICAgICAgdGV4dDogdGhpcy5kaXZlcnRTdG9yYWdlID8gJ1NUT1JJTkcgQVRQJyA6ICdESVJFQ1QgQlVTJyxcbiAgICAgIGNvbG9yOiAnIzJjZTZmZicsXG4gICAgfSk7XG4gICAgcmV0dXJuIHRydWU7XG4gIH1cblxuICB0cmlnZ2VyU3RvcmFnZUJ1cnN0KCk6IGJvb2xlYW4ge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm4gZmFsc2U7XG4gICAgaWYgKHRoaXMuc3RvcmFnZUF0cCA8IDE4KSB7XG4gICAgICB0aGlzLnNldEJhbm5lcignTE9XIFNUT1JBR0UgQ0hBUkdFIChORUVEIDE4JSknLCAnaW5mbycsIDEuNSk7XG4gICAgICByZXR1cm4gZmFsc2U7XG4gICAgfVxuICAgIGNvbnN0IHNwZW50ID0gTWF0aC5taW4odGhpcy5zdG9yYWdlQXRwLCA1NSk7XG4gICAgdGhpcy5zdG9yYWdlQXRwID0gY2xhbXAodGhpcy5zdG9yYWdlQXRwIC0gc3BlbnQsIDAsIDEwMCk7XG4gICAgdGhpcy5idXJzdFRpbWVyID0gTWF0aC5tYXgodGhpcy5idXJzdFRpbWVyLCAyLjQgKyAoc3BlbnQgLyA1NSkgKiAxLjQpO1xuICAgIHRoaXMuZW1pdCh7XG4gICAgICB0eXBlOiAnc3RvcmFnZV9idXJzdCcsXG4gICAgICBueDogTk9ERV9QT1Muc3RvcmFnZUNlbGwueCxcbiAgICAgIG55OiBOT0RFX1BPUy5zdG9yYWdlQ2VsbC55LFxuICAgICAgdGV4dDogJ0FUUCBCVVJTVCEnLFxuICAgICAgY29sb3I6ICcjZmZiZTJlJyxcbiAgICB9KTtcbiAgICByZXR1cm4gdHJ1ZTtcbiAgfVxuXG4gIHJlbGVhc2VTdGVhbVZhbHZlKCk6IGJvb2xlYW4ge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm4gZmFsc2U7XG4gICAgaWYgKHRoaXMuc3RlYW1Db29sZG93biA+IDApIHJldHVybiBmYWxzZTtcbiAgICBjb25zdCBiZWZvcmUgPSB0aGlzLnByZXNzdXJlO1xuICAgIHRoaXMucHJlc3N1cmUgPSBjbGFtcCh0aGlzLnByZXNzdXJlIC0gMzgsIDgsIDEwMCk7XG4gICAgdGhpcy5zdGVhbUNvb2xkb3duID0gMS42O1xuICAgIGlmIChiZWZvcmUgPiA3Mikge1xuICAgICAgdGhpcy5zY29yZSArPSAzNTtcbiAgICB9XG4gICAgdGhpcy5lbWl0KHtcbiAgICAgIHR5cGU6ICdzdGVhbV92ZW50JyxcbiAgICAgIG54OiBOT0RFX1BPUy5zdGVhbVZhbHZlLngsXG4gICAgICBueTogTk9ERV9QT1Muc3RlYW1WYWx2ZS55LFxuICAgICAgdGV4dDogJ1NURUFNIFZFTlRFRCcsXG4gICAgICBjb2xvcjogJyNlNmY3ZmYnLFxuICAgIH0pO1xuICAgIHJldHVybiB0cnVlO1xuICB9XG5cbiAgY3ljbGVDb29sYW50KCk6IGJvb2xlYW4ge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm4gZmFsc2U7XG4gICAgaWYgKHRoaXMuY29vbGFudENvb2xkb3duID4gMCkgcmV0dXJuIGZhbHNlO1xuICAgIGNvbnN0IGJlZm9yZSA9IHRoaXMudGVtcGVyYXR1cmU7XG4gICAgdGhpcy5jb29sYW50VGltZXIgPSAzLjI7XG4gICAgdGhpcy5jb29sYW50Q29vbGRvd24gPSAyLjQ7XG4gICAgdGhpcy50ZW1wZXJhdHVyZSA9IGNsYW1wKHRoaXMudGVtcGVyYXR1cmUgLSAxNiwgMTQsIDEwMCk7XG4gICAgaWYgKGJlZm9yZSA+IDcyKSB7XG4gICAgICB0aGlzLnNjb3JlICs9IDM1O1xuICAgIH1cbiAgICB0aGlzLmVtaXQoe1xuICAgICAgdHlwZTogJ2Nvb2xhbnRfY3ljbGUnLFxuICAgICAgbng6IE5PREVfUE9TLmNvb2xhbnRQdW1wLngsXG4gICAgICBueTogTk9ERV9QT1MuY29vbGFudFB1bXAueSxcbiAgICAgIHRleHQ6ICdDT09MQU5UIEZMT1cnLFxuICAgICAgY29sb3I6ICcjMmNlNmZmJyxcbiAgICB9KTtcbiAgICByZXR1cm4gdHJ1ZTtcbiAgfVxuXG4gIGRlcGxveUFudGlveGlkYW50KHNwZWNpZmljU3BhcmtJZD86IG51bWJlcik6IGJvb2xlYW4ge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm4gZmFsc2U7XG4gICAgaWYgKHNwZWNpZmljU3BhcmtJZCAhPT0gdW5kZWZpbmVkKSB7XG4gICAgICBjb25zdCBpZHggPSB0aGlzLnNwYXJrcy5maW5kSW5kZXgoKHMpID0+IHMuaWQgPT09IHNwZWNpZmljU3BhcmtJZCk7XG4gICAgICBpZiAoaWR4ID49IDApIHtcbiAgICAgICAgY29uc3Qgc3AgPSB0aGlzLnNwYXJrc1tpZHhdO1xuICAgICAgICB0aGlzLnNwYXJrcy5zcGxpY2UoaWR4LCAxKTtcbiAgICAgICAgdGhpcy5zY29yZSArPSA0NTtcbiAgICAgICAgdGhpcy5lbWl0KHtcbiAgICAgICAgICB0eXBlOiAnYW50aW94aWRhbnRfcXVlbmNoJyxcbiAgICAgICAgICBueDogc3AubngsXG4gICAgICAgICAgbnk6IHNwLm55LFxuICAgICAgICAgIHRleHQ6ICdRVUVOQ0hFRCEnLFxuICAgICAgICAgIGNvbG9yOiAnIzNlZjJhOCcsXG4gICAgICAgIH0pO1xuICAgICAgICByZXR1cm4gdHJ1ZTtcbiAgICAgIH1cbiAgICAgIHJldHVybiBmYWxzZTtcbiAgICB9XG5cbiAgICBpZiAodGhpcy5hbnRpb3hpZGFudENvb2xkb3duID4gMCkgcmV0dXJuIGZhbHNlO1xuICAgIGNvbnN0IGNvdW50ID0gdGhpcy5zcGFya3MubGVuZ3RoO1xuICAgIHRoaXMuc3BhcmtzID0gW107XG4gICAgdGhpcy5hbnRpb3hpZGFudENvb2xkb3duID0gMi4wO1xuICAgIGlmIChjb3VudCA+IDApIHtcbiAgICAgIHRoaXMuc2NvcmUgKz0gY291bnQgKiA0NTtcbiAgICB9XG4gICAgdGhpcy5lbWl0KHtcbiAgICAgIHR5cGU6ICdhbnRpb3hpZGFudF9xdWVuY2gnLFxuICAgICAgbng6IE5PREVfUE9TLmFudGlveGlkYW50LngsXG4gICAgICBueTogTk9ERV9QT1MuYW50aW94aWRhbnQueSxcbiAgICAgIHRleHQ6IGNvdW50ID4gMCA/IGBRVUVOQ0hFRCB4JHtjb3VudH1gIDogJ0FOVElPWElEQU5UIFBVTFNFJyxcbiAgICAgIGNvbG9yOiAnIzNlZjJhOCcsXG4gICAgfSk7XG4gICAgcmV0dXJuIHRydWU7XG4gIH1cblxuICBwcml2YXRlIHNwYXduU3BhcmsoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc3BhcmtzLmxlbmd0aCA+PSA0KSByZXR1cm47XG4gICAgY29uc3Qgb2NjdXBpZWQgPSBuZXcgU2V0KHRoaXMuc3BhcmtzLm1hcCgocykgPT4gYCR7cy5ueH0sJHtzLm55fWApKTtcbiAgICBjb25zdCBmcmVlID0gU1BBUktfU1BPVFMuZmlsdGVyKChwKSA9PiAhb2NjdXBpZWQuaGFzKGAke3AueH0sJHtwLnl9YCkpO1xuICAgIGNvbnN0IHNwb3QgPVxuICAgICAgZnJlZS5sZW5ndGggPiAwXG4gICAgICAgID8gZnJlZVtNYXRoLmZsb29yKHRoaXMucmFuZCgpICogZnJlZS5sZW5ndGgpXVxuICAgICAgICA6IFNQQVJLX1NQT1RTW01hdGguZmxvb3IodGhpcy5yYW5kKCkgKiBTUEFSS19TUE9UUy5sZW5ndGgpXTtcbiAgICB0aGlzLnNwYXJrcy5wdXNoKHtcbiAgICAgIGlkOiB0aGlzLm5leHRTcGFya0lkKyssXG4gICAgICBueDogc3BvdC54LFxuICAgICAgbnk6IHNwb3QueSxcbiAgICAgIGFnZTogMCxcbiAgICAgIGludGVuc2l0eTogMSxcbiAgICB9KTtcbiAgICB0aGlzLmVtaXQoe1xuICAgICAgdHlwZTogJ3NwYXJrX3NwYXduJyxcbiAgICAgIG54OiBzcG90LngsXG4gICAgICBueTogc3BvdC55LFxuICAgICAgdGV4dDogJ1JPUyBTUEFSSyEnLFxuICAgICAgY29sb3I6ICcjZmYzMzY2JyxcbiAgICB9KTtcbiAgfVxuXG4gIC8vIC0tLSBEZXRlcm1pbmlzdGljIFN0ZXAgLS0tXG5cbiAgc3RlcChkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKGR0IDw9IDApIHJldHVybjtcbiAgICBjb25zdCBjbGFtcGVkRHQgPSBNYXRoLm1pbihkdCwgMC4xKTtcbiAgICB0aGlzLnNpbVRpbWUgKz0gY2xhbXBlZER0O1xuXG4gICAgLy8gSWRsZSBhbmltYXRpb24gb24gVGl0bGUgc2NyZWVuIHNvIHRoZSBsaXZlIG1pdG9jaG9uZHJpb24gbG9va3MgYWxpdmVcbiAgICBpZiAodGhpcy5zY3JlZW4gPT09ICd0aXRsZScpIHtcbiAgICAgIGZvciAoY29uc3QgdCBvZiB0aGlzLnR1cmJpbmVzKSB7XG4gICAgICAgIHQucnBtID0gMC40NSArIDAuMDggKiBNYXRoLnNpbih0aGlzLnNpbVRpbWUgKiAxLjQgKyB0LmlkKTtcbiAgICAgICAgdC5hbmdsZSArPSB0LnJwbSAqIDUuMiAqIGNsYW1wZWREdDtcbiAgICAgIH1cbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuXG4gICAgY29uc3QgY2ZnID0gZ2V0U2hpZnRDb25maWcodGhpcy5zaGlmdCk7XG5cbiAgICAvLyBDb29sZG93bnMgJiB0aW1lcnNcbiAgICB0aGlzLnN0ZWFtQ29vbGRvd24gPSBNYXRoLm1heCgwLCB0aGlzLnN0ZWFtQ29vbGRvd24gLSBjbGFtcGVkRHQpO1xuICAgIHRoaXMuY29vbGFudENvb2xkb3duID0gTWF0aC5tYXgoMCwgdGhpcy5jb29sYW50Q29vbGRvd24gLSBjbGFtcGVkRHQpO1xuICAgIHRoaXMuYW50aW94aWRhbnRDb29sZG93biA9IE1hdGgubWF4KDAsIHRoaXMuYW50aW94aWRhbnRDb29sZG93biAtIGNsYW1wZWREdCk7XG4gICAgdGhpcy5idXJzdFRpbWVyID0gTWF0aC5tYXgoMCwgdGhpcy5idXJzdFRpbWVyIC0gY2xhbXBlZER0KTtcbiAgICB0aGlzLmNvb2xhbnRUaW1lciA9IE1hdGgubWF4KDAsIHRoaXMuY29vbGFudFRpbWVyIC0gY2xhbXBlZER0KTtcbiAgICBpZiAodGhpcy5hbGVydEhvbGRUaW1lciA+IDApIHtcbiAgICAgIHRoaXMuYWxlcnRIb2xkVGltZXIgPSBNYXRoLm1heCgwLCB0aGlzLmFsZXJ0SG9sZFRpbWVyIC0gY2xhbXBlZER0KTtcbiAgICB9XG5cbiAgICAvLyAxLiBFbGVjdHJvbiBUcmFuc3BvcnQgQ2hhaW46IGNvbWJpbmUgR2x1Y29zZSArIE94eWdlbiAtPiBQcm90b24gR3JhZGllbnRcbiAgICBjb25zdCBmdWVsUGFpciA9IE1hdGgubWluKHRoaXMuZ2x1Y29zZSwgdGhpcy5veHlnZW4pO1xuICAgIGNvbnN0IGV0Y1JhdGUgPSBmdWVsUGFpciA+IDQgPyAxMC41ICsgKGZ1ZWxQYWlyIC8gMTAwKSAqIDE4LjUgOiBmdWVsUGFpciAqIDIuMjtcbiAgICBjb25zdCBmdWVsQnVybiA9IChldGNSYXRlICogMC40MikgKiBjbGFtcGVkRHQ7XG4gICAgdGhpcy5nbHVjb3NlID0gY2xhbXAodGhpcy5nbHVjb3NlIC0gZnVlbEJ1cm4sIDAsIDEwMCk7XG4gICAgdGhpcy5veHlnZW4gPSBjbGFtcCh0aGlzLm94eWdlbiAtIGZ1ZWxCdXJuICogMC45NiwgMCwgMTAwKTtcblxuICAgIC8vIFBhc3NpdmUgZ2VudGxlIGRlY2F5IGlmIGlkbGVcbiAgICB0aGlzLmdsdWNvc2UgPSBjbGFtcCh0aGlzLmdsdWNvc2UgLSAwLjYgKiBjbGFtcGVkRHQsIDAsIDEwMCk7XG4gICAgdGhpcy5veHlnZW4gPSBjbGFtcCh0aGlzLm94eWdlbiAtIDAuNiAqIGNsYW1wZWREdCwgMCwgMTAwKTtcblxuICAgIC8vIFB1bXAgcHJvdG9ucyBhY3Jvc3MgaW5uZXIgbWVtYnJhbmVcbiAgICBjb25zdCBwcm90b25QdW1wZWQgPSBldGNSYXRlICogMS4xMiAqIGNsYW1wZWREdDtcbiAgICB0aGlzLnByb3RvbkdyYWRpZW50ID0gY2xhbXAodGhpcy5wcm90b25HcmFkaWVudCArIHByb3RvblB1bXBlZCwgMCwgMTAwKTtcblxuICAgIC8vIDIuIEFUUC1TeW50aGFzZSBUdXJiaW5lcyBjb25zdW1lIFByb3RvbiBHcmFkaWVudCB0byBzcGluIGFuZCBnZW5lcmF0ZSBBVFBcbiAgICBsZXQgdG90YWxUdXJiaW5lQXRwID0gMDtcbiAgICBsZXQgdG90YWxQcm90b25EcmFpbiA9IDA7XG4gICAgbGV0IG92ZXJkcml2ZW5Db3VudCA9IDA7XG5cbiAgICBmb3IgKGNvbnN0IHQgb2YgdGhpcy50dXJiaW5lcykge1xuICAgICAgaWYgKHQub3ZlcmRyaXZlVGltZXIgPiAwKSB7XG4gICAgICAgIHQub3ZlcmRyaXZlVGltZXIgPSBNYXRoLm1heCgwLCB0Lm92ZXJkcml2ZVRpbWVyIC0gY2xhbXBlZER0KTtcbiAgICAgICAgb3ZlcmRyaXZlbkNvdW50Kys7XG4gICAgICB9XG4gICAgICBpZiAoIXQuZW5hYmxlZCkge1xuICAgICAgICB0LnJwbSA9IE1hdGgubWF4KDAsIHQucnBtIC0gMS44ICogY2xhbXBlZER0KTtcbiAgICAgICAgdC5hdHBPdXRwdXQgPSAwO1xuICAgICAgICB0LmFuZ2xlICs9IHQucnBtICogNy41ICogY2xhbXBlZER0O1xuICAgICAgICBjb250aW51ZTtcbiAgICAgIH1cblxuICAgICAgY29uc3QgYm9vc3RNdWx0ID0gdC5vdmVyZHJpdmVUaW1lciA+IDAgPyAxLjY4IDogMS4wO1xuICAgICAgY29uc3QgdGFyZ2V0UnBtID0gY2xhbXAoKHRoaXMucHJvdG9uR3JhZGllbnQgLyA4MikgKiBib29zdE11bHQsIDAuMDQsIDEuMzUpO1xuICAgICAgdC5ycG0gKz0gKHRhcmdldFJwbSAtIHQucnBtKSAqIE1hdGgubWluKDEsIDUuNSAqIGNsYW1wZWREdCk7XG4gICAgICB0LmFuZ2xlICs9IHQucnBtICogNy42ICogY2xhbXBlZER0O1xuXG4gICAgICBjb25zdCBhdHAgPSB0LnJwbSAqIDE5LjU7XG4gICAgICB0LmF0cE91dHB1dCA9IGF0cDtcbiAgICAgIHRvdGFsVHVyYmluZUF0cCArPSBhdHA7XG4gICAgICB0b3RhbFByb3RvbkRyYWluICs9IHQucnBtICogNS44ICogY2xhbXBlZER0O1xuICAgIH1cblxuICAgIHRoaXMucHJvdG9uR3JhZGllbnQgPSBjbGFtcCh0aGlzLnByb3RvbkdyYWRpZW50IC0gdG90YWxQcm90b25EcmFpbiwgMCwgMTAwKTtcblxuICAgIC8vIDMuIE11c2NsZSBFbmVyZ3kgRGVtYW5kIFdhdmUgJiBUZWxlZ3JhcGhlZCBTcGlrZXNcbiAgICB0aGlzLnNwaWtlQ291bnRkb3duIC09IGNsYW1wZWREdDtcbiAgICBpZiAodGhpcy5zcGlrZUNvdW50ZG93biA8PSAyLjYgJiYgdGhpcy5zcGlrZVdhcm5pbmdUaW1lciA8PSAwICYmIHRoaXMuc3Bpa2VBY3RpdmVUaW1lciA8PSAwKSB7XG4gICAgICB0aGlzLnNwaWtlV2FybmluZ1RpbWVyID0gMi42O1xuICAgICAgdGhpcy5lbWl0KHsgdHlwZTogJ211c2NsZV9zcGlrZV93YXJuJyB9KTtcbiAgICAgIHRoaXMuc2V0QmFubmVyKCdJTkNPTUlORyBNVVNDTEUgRU5FUkdZIFNQSUtFIScsICdzcGlrZScsIDIuNSk7XG4gICAgfVxuICAgIGlmICh0aGlzLnNwaWtlV2FybmluZ1RpbWVyID4gMCkge1xuICAgICAgdGhpcy5zcGlrZVdhcm5pbmdUaW1lciA9IE1hdGgubWF4KDAsIHRoaXMuc3Bpa2VXYXJuaW5nVGltZXIgLSBjbGFtcGVkRHQpO1xuICAgIH1cbiAgICBpZiAodGhpcy5zcGlrZUNvdW50ZG93biA8PSAwKSB7XG4gICAgICB0aGlzLnNwaWtlQWN0aXZlVGltZXIgPSA1LjA7XG4gICAgICB0aGlzLnNwaWtlQ291bnRkb3duID0gY2ZnLnNwaWtlSW50ZXJ2YWw7XG4gICAgICB0aGlzLmVtaXQoeyB0eXBlOiAnbXVzY2xlX3NwaWtlX2hpdCcgfSk7XG4gICAgICB0aGlzLnNldEJhbm5lcignTVVTQ0xFIFNQSUtFIEFDVElWRSBcdTIwMTQgU1VSR0UgQVRQIScsICdzcGlrZScsIDIuNik7XG4gICAgfVxuICAgIGlmICh0aGlzLnNwaWtlQWN0aXZlVGltZXIgPiAwKSB7XG4gICAgICB0aGlzLnNwaWtlQWN0aXZlVGltZXIgPSBNYXRoLm1heCgwLCB0aGlzLnNwaWtlQWN0aXZlVGltZXIgLSBjbGFtcGVkRHQpO1xuICAgIH1cblxuICAgIGNvbnN0IHdhdmVSaXBwbGUgPSBNYXRoLnNpbih0aGlzLnNpbVRpbWUgKiAxLjE1KSAqIDQuNSArIE1hdGguY29zKHRoaXMuc2ltVGltZSAqIDAuNDUpICogMy4wO1xuICAgIGNvbnN0IHNwaWtlUHVsc2UgPVxuICAgICAgdGhpcy5zcGlrZUFjdGl2ZVRpbWVyID4gMFxuICAgICAgICA/IGNmZy5zcGlrZUhlaWdodCAqIE1hdGguc2luKGNsYW1wKCg1LjAgLSB0aGlzLnNwaWtlQWN0aXZlVGltZXIpIC8gNS4wLCAwLCAxKSAqIE1hdGguUEkpXG4gICAgICAgIDogMDtcbiAgICB0aGlzLmRlbWFuZCA9IE1hdGgubWF4KDEyLCBjZmcuYmFzZURlbWFuZCArIHdhdmVSaXBwbGUgKyBzcGlrZVB1bHNlKTtcblxuICAgIC8vIDQuIFN0b3JhZ2UgQ2VsbCBDaGFyZ2luZyAmIEluc3RhbnQgQnVyc3QgRGlzY2hhcmdlXG4gICAgY29uc3QgYnVyc3RCb251cyA9IHRoaXMuYnVyc3RUaW1lciA+IDAgPyA1MiA6IDA7XG4gICAgbGV0IGJ1c0F0cCA9IHRvdGFsVHVyYmluZUF0cDtcblxuICAgIGlmICh0aGlzLmRpdmVydFN0b3JhZ2UgJiYgdGhpcy5idXJzdFRpbWVyIDw9IDApIHtcbiAgICAgIGNvbnN0IGRpdmVydGVkID0gYnVzQXRwICogMC4zODtcbiAgICAgIGJ1c0F0cCAtPSBkaXZlcnRlZDtcbiAgICAgIHRoaXMuc3RvcmFnZUF0cCA9IGNsYW1wKHRoaXMuc3RvcmFnZUF0cCArIGRpdmVydGVkICogMC41MiAqIGNsYW1wZWREdCwgMCwgMTAwKTtcbiAgICB9XG5cbiAgICAvLyBBdXRvbWF0aWMgc3VycGx1cyBjYXB0dXJlIHdoZW4gb3V0cHV0IGV4Y2VlZHMgZGVtYW5kXG4gICAgY29uc3QgcmF3VG90YWwgPSBidXNBdHAgKyBidXJzdEJvbnVzO1xuICAgIGlmIChyYXdUb3RhbCA+IHRoaXMuZGVtYW5kICsgNCAmJiB0aGlzLmJ1cnN0VGltZXIgPD0gMCkge1xuICAgICAgY29uc3Qgc3VycGx1cyA9IHJhd1RvdGFsIC0gdGhpcy5kZW1hbmQ7XG4gICAgICB0aGlzLnN0b3JhZ2VBdHAgPSBjbGFtcCh0aGlzLnN0b3JhZ2VBdHAgKyBzdXJwbHVzICogMC4zNSAqIGNsYW1wZWREdCwgMCwgMTAwKTtcbiAgICB9XG4gICAgdGhpcy5hdHBPdXRwdXQgPSByYXdUb3RhbDtcblxuICAgIC8vIDUuIFByZXNzdXJlLCBUZW1wZXJhdHVyZSAmIEZyZWUtUmFkaWNhbCBIYXphcmRzXG4gICAgY29uc3QgcHJlc3N1cmVHYWluID1cbiAgICAgICh0aGlzLnByb3RvbkdyYWRpZW50ID4gNjggPyAodGhpcy5wcm90b25HcmFkaWVudCAtIDY4KSAqIDAuMjQgOiAwKSArXG4gICAgICBvdmVyZHJpdmVuQ291bnQgKiAzLjggK1xuICAgICAgKGV0Y1JhdGUgPiAyMCA/IDEuOCA6IDApO1xuICAgIGNvbnN0IHByZXNzdXJlRGVjYXkgPSAzLjI7XG4gICAgdGhpcy5wcmVzc3VyZSA9IGNsYW1wKHRoaXMucHJlc3N1cmUgKyAocHJlc3N1cmVHYWluIC0gcHJlc3N1cmVEZWNheSkgKiBjbGFtcGVkRHQsIDgsIDEwMCk7XG5cbiAgICBjb25zdCB0ZW1wR2FpbiA9IChldGNSYXRlICogMC4xNCkgKyBvdmVyZHJpdmVuQ291bnQgKiAzLjYgKyB0aGlzLnNwYXJrcy5sZW5ndGggKiAxLjQ7XG4gICAgY29uc3QgdGVtcENvb2xpbmcgPSB0aGlzLmNvb2xhbnRUaW1lciA+IDAgPyAxNy41IDogMy40O1xuICAgIHRoaXMudGVtcGVyYXR1cmUgPSBjbGFtcCh0aGlzLnRlbXBlcmF0dXJlICsgKHRlbXBHYWluIC0gdGVtcENvb2xpbmcpICogY2xhbXBlZER0LCAxNCwgMTAwKTtcblxuICAgIC8vIFNjaGVkdWxlZCBoYXphcmQgZXZlbnRzIChwcmVzc3VyZSBzcGlrZXMsIGhlYXQgc3VyZ2VzLCBmcmVlLXJhZGljYWwgc3BhcmtzKVxuICAgIHRoaXMuaGF6YXJkVGltZXIgLT0gY2xhbXBlZER0ICogY2ZnLmhhemFyZFJhdGU7XG4gICAgaWYgKHRoaXMuaGF6YXJkVGltZXIgPD0gMCkge1xuICAgICAgdGhpcy5oYXphcmRUaW1lciA9IDYuOCArIHRoaXMucmFuZCgpICogMy42O1xuICAgICAgY29uc3Qgcm9sbCA9IHRoaXMucmFuZCgpO1xuICAgICAgaWYgKHJvbGwgPCBjZmcucHJlc3N1cmVTcGlrZUNoYW5jZSkge1xuICAgICAgICB0aGlzLnByZXNzdXJlID0gY2xhbXAodGhpcy5wcmVzc3VyZSArIDI2LCAwLCAxMDApO1xuICAgICAgICB0aGlzLmVtaXQoeyB0eXBlOiAncHJlc3N1cmVfc3Bpa2UnLCBueDogTk9ERV9QT1Muc3RlYW1WYWx2ZS54LCBueTogTk9ERV9QT1Muc3RlYW1WYWx2ZS55IH0pO1xuICAgICAgICB0aGlzLnNldEJhbm5lcignUFJFU1NVUkUgU1BJS0UgXHUyMDE0IFZFTlQgU1RFQU0gVkFMVkUhJywgJ2RhbmdlcicsIDIuOCk7XG4gICAgICB9IGVsc2UgaWYgKHJvbGwgPCBjZmcucHJlc3N1cmVTcGlrZUNoYW5jZSArIGNmZy5oZWF0U3VyZ2VDaGFuY2UpIHtcbiAgICAgICAgdGhpcy50ZW1wZXJhdHVyZSA9IGNsYW1wKHRoaXMudGVtcGVyYXR1cmUgKyAyNiwgMCwgMTAwKTtcbiAgICAgICAgdGhpcy5lbWl0KHsgdHlwZTogJ2hlYXRfc3VyZ2UnLCBueDogTk9ERV9QT1MuY29vbGFudFB1bXAueCwgbnk6IE5PREVfUE9TLmNvb2xhbnRQdW1wLnkgfSk7XG4gICAgICAgIHRoaXMuc2V0QmFubmVyKCdIRUFUIFNVUkdFIFx1MjAxNCBDWUNMRSBDT09MQU5UIScsICdkYW5nZXInLCAyLjgpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy5zcGF3blNwYXJrKCk7XG4gICAgICAgIHRoaXMuc2V0QmFubmVyKCdGUkVFLVJBRElDQUwgU1BBUktTIFx1MjAxNCBERVBMT1kgQU5USU9YSURBTlQhJywgJ2RhbmdlcicsIDIuOCk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gSW1iYWxhbmNlZCBnbHVjb3NlIChleGNlc3MgZWxlY3Ryb25zIHdpdGhvdXQgb3h5Z2VuKSBvciBvdmVyaGVhdGluZyBzcGF3bnMgc3BhcmtzXG4gICAgY29uc3QgZnVlbEltYmFsYW5jZSA9IHRoaXMuZ2x1Y29zZSAtIHRoaXMub3h5Z2VuO1xuICAgIGlmICgoZnVlbEltYmFsYW5jZSA+IDMyIHx8IHRoaXMudGVtcGVyYXR1cmUgPiA3OCkgJiYgdGhpcy5zcGFya3MubGVuZ3RoIDwgNCkge1xuICAgICAgaWYgKHRoaXMucmFuZCgpIDwgKDAuMjggKyAodGhpcy50ZW1wZXJhdHVyZSA+IDc4ID8gMC4yNSA6IDApKSAqIGNsYW1wZWREdCkge1xuICAgICAgICB0aGlzLnNwYXduU3BhcmsoKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBVcGRhdGUgZXhpc3Rpbmcgc3BhcmtzXG4gICAgZm9yIChjb25zdCBzIG9mIHRoaXMuc3BhcmtzKSB7XG4gICAgICBzLmFnZSArPSBjbGFtcGVkRHQ7XG4gICAgICBzLmludGVuc2l0eSA9IDAuODUgKyAwLjI1ICogTWF0aC5zaW4ocy5hZ2UgKiAxNCk7XG4gICAgfVxuXG4gICAgLy8gNi4gSW50ZWdyaXR5LCBFZmZpY2llbmN5LCBTY29yZSAmIFNoaWZ0IFByb2dyZXNzaW9uXG4gICAgbGV0IGRhbWFnZVBlclNlYyA9IDA7XG4gICAgbGV0IGRhbWFnZUNhdXNlID0gJyc7XG5cbiAgICBpZiAodGhpcy5wcmVzc3VyZSA+PSA4OCkge1xuICAgICAgY29uc3QgZCA9ICh0aGlzLnByZXNzdXJlIC0gODQpICogMC40MjtcbiAgICAgIGRhbWFnZVBlclNlYyArPSBkO1xuICAgICAgZGFtYWdlQ2F1c2UgPSAnTWVtYnJhbmUgcnVwdHVyZWQgdW5kZXIgZXh0cmVtZSBwcm90b24gcHJlc3N1cmUuJztcbiAgICB9XG4gICAgaWYgKHRoaXMudGVtcGVyYXR1cmUgPj0gODgpIHtcbiAgICAgIGNvbnN0IGQgPSAodGhpcy50ZW1wZXJhdHVyZSAtIDg0KSAqIDAuNDI7XG4gICAgICBkYW1hZ2VQZXJTZWMgKz0gZDtcbiAgICAgIGRhbWFnZUNhdXNlID0gJ1RoZXJtYWwgb3ZlcmxvYWQgZGVuYXR1cmVkIHRoZSBBVFAtc3ludGhhc2UgbWVtYnJhbmVzLic7XG4gICAgfVxuICAgIGlmICh0aGlzLnNwYXJrcy5sZW5ndGggPiAwKSB7XG4gICAgICBjb25zdCBkID0gdGhpcy5zcGFya3MubGVuZ3RoICogMi40NTtcbiAgICAgIGRhbWFnZVBlclNlYyArPSBkO1xuICAgICAgaWYgKCFkYW1hZ2VDYXVzZSkgZGFtYWdlQ2F1c2UgPSAnVW5xdWVuY2hlZCBmcmVlLXJhZGljYWwgc3BhcmtzIGNvcnJvZGVkIHRoZSBpbm5lciBtZW1icmFuZS4nO1xuICAgIH1cblxuICAgIGNvbnN0IHJhdGlvID0gdGhpcy5hdHBPdXRwdXQgLyBNYXRoLm1heCgxLCB0aGlzLmRlbWFuZCk7XG4gICAgaWYgKHJhdGlvID49IDAuODgpIHtcbiAgICAgIC8vIE1lZXRpbmcgbXVzY2xlIGRlbWFuZCFcbiAgICAgIGNvbnN0IGVmZlRhcmdldCA9IGNsYW1wKDc4ICsgTWF0aC5taW4oMjIsIChyYXRpbyAtIDAuODgpICogNTUpIC0gdGhpcy5zcGFya3MubGVuZ3RoICogNiwgMCwgMTAwKTtcbiAgICAgIHRoaXMuZWZmaWNpZW5jeSArPSAoZWZmVGFyZ2V0IC0gdGhpcy5lZmZpY2llbmN5KSAqIE1hdGgubWluKDEsIDAuOSAqIGNsYW1wZWREdCk7XG4gICAgICBjb25zdCByYXRlU2NvcmUgPSAoMTggKyB0aGlzLnNoaWZ0ICogNSkgKiAodGhpcy5zcGlrZUFjdGl2ZVRpbWVyID4gMCA/IDEuOCA6IDEuMCk7XG4gICAgICB0aGlzLnNjb3JlICs9IHJhdGVTY29yZSAqIGNsYW1wZWREdDtcbiAgICAgIC8vIFNsaWdodCBpbnRlZ3JpdHkgcmVjb3Zlcnkgd2hlbiBzdGFibGUgYW5kIHNhZmVcbiAgICAgIGlmIChkYW1hZ2VQZXJTZWMgPT09IDAgJiYgdGhpcy5pbnRlZ3JpdHkgPCAxMDApIHtcbiAgICAgICAgdGhpcy5pbnRlZ3JpdHkgPSBjbGFtcCh0aGlzLmludGVncml0eSArIDEuMiAqIGNsYW1wZWREdCwgMCwgMTAwKTtcbiAgICAgIH1cbiAgICB9IGVsc2UgaWYgKHJhdGlvIDwgMC43Mikge1xuICAgICAgLy8gQVRQIGRlZmljaXRcbiAgICAgIHRoaXMuZWZmaWNpZW5jeSA9IGNsYW1wKHRoaXMuZWZmaWNpZW5jeSAtIDkuNSAqIGNsYW1wZWREdCwgMCwgMTAwKTtcbiAgICAgIGRhbWFnZVBlclNlYyArPSAoMC43MiAtIHJhdGlvKSAqIDcuMjtcbiAgICAgIGlmICghZGFtYWdlQ2F1c2UpIGRhbWFnZUNhdXNlID0gJ1N1c3RhaW5lZCBBVFAgZGVmaWNpdCBjYXVzZWQgY2VsbHVsYXIgZW5lcmd5IGNvbGxhcHNlLic7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuc2NvcmUgKz0gKDggKyB0aGlzLnNoaWZ0ICogMikgKiBjbGFtcGVkRHQ7XG4gICAgfVxuXG4gICAgaWYgKGRhbWFnZVBlclNlYyA+IDApIHtcbiAgICAgIHRoaXMuaW50ZWdyaXR5ID0gY2xhbXAodGhpcy5pbnRlZ3JpdHkgLSBkYW1hZ2VQZXJTZWMgKiBjbGFtcGVkRHQsIDAsIDEwMCk7XG4gICAgfVxuXG4gICAgLy8gRHluYW1pYyBhbGVydCBiYW5uZXIgaWYgbm90aGluZyB1cmdlbnQgaXMgcGlubmVkXG4gICAgaWYgKHRoaXMuYWxlcnRIb2xkVGltZXIgPD0gMCkge1xuICAgICAgaWYgKHRoaXMucHJlc3N1cmUgPj0gNzgpIHtcbiAgICAgICAgdGhpcy5hbGVydFRleHQgPSAnSElHSCBQUkVTU1VSRSBcdTIwMTQgUkVMRUFTRSBTVEVBTSBWQUxWRSBbM10nO1xuICAgICAgICB0aGlzLmFsZXJ0S2luZCA9ICdkYW5nZXInO1xuICAgICAgfSBlbHNlIGlmICh0aGlzLnRlbXBlcmF0dXJlID49IDc4KSB7XG4gICAgICAgIHRoaXMuYWxlcnRUZXh0ID0gJ09WRVJIRUFUSU5HIFx1MjAxNCBDWUNMRSBDT09MQU5UIFs0XSc7XG4gICAgICAgIHRoaXMuYWxlcnRLaW5kID0gJ2Rhbmdlcic7XG4gICAgICB9IGVsc2UgaWYgKHRoaXMuc3BhcmtzLmxlbmd0aCA+IDApIHtcbiAgICAgICAgdGhpcy5hbGVydFRleHQgPSBgRlJFRS1SQURJQ0FMIFNQQVJLUyAoJHt0aGlzLnNwYXJrcy5sZW5ndGh9KSBcdTIwMTQgQU5USU9YSURBTlQgWzVdYDtcbiAgICAgICAgdGhpcy5hbGVydEtpbmQgPSAnZGFuZ2VyJztcbiAgICAgIH0gZWxzZSBpZiAocmF0aW8gPCAwLjc1KSB7XG4gICAgICAgIHRoaXMuYWxlcnRUZXh0ID0gJ0xPVyBBVFAgT1VUUFVUIFx1MjAxNCBGRUVEIEZVRUwgWzFdL1syXSBPUiBCT09TVCBUVVJCSU5FUyc7XG4gICAgICAgIHRoaXMuYWxlcnRLaW5kID0gJ3NwaWtlJztcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMuYWxlcnRUZXh0ID0gJyc7XG4gICAgICAgIHRoaXMuYWxlcnRLaW5kID0gJ25vbmUnO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIFNoaWZ0IHByb2dyZXNzaW9uXG4gICAgdGhpcy5zaGlmdEVsYXBzZWQgKz0gY2xhbXBlZER0O1xuICAgIGlmICh0aGlzLnNoaWZ0RWxhcHNlZCA+PSBjZmcuZHVyYXRpb24pIHtcbiAgICAgIHRoaXMuc2hpZnRFbGFwc2VkID0gMDtcbiAgICAgIHRoaXMuc2hpZnQgKz0gMTtcbiAgICAgIGNvbnN0IHNoaWZ0Qm9udXMgPSAxNTAgKyB0aGlzLnNoaWZ0ICogNTA7XG4gICAgICB0aGlzLnNjb3JlICs9IHNoaWZ0Qm9udXM7XG4gICAgICB0aGlzLmludGVncml0eSA9IGNsYW1wKHRoaXMuaW50ZWdyaXR5ICsgMTIsIDAsIDEwMCk7XG4gICAgICBjb25zdCBuZXh0Q2ZnID0gZ2V0U2hpZnRDb25maWcodGhpcy5zaGlmdCk7XG4gICAgICB0aGlzLnNldEJhbm5lcihgU0hJRlQgJHt0aGlzLnNoaWZ0fTogJHtuZXh0Q2ZnLm5hbWV9ICgrJHtzaGlmdEJvbnVzfSBQVFMpYCwgJ2luZm8nLCAzLjIpO1xuICAgICAgdGhpcy5lbWl0KHsgdHlwZTogJ3NoaWZ0X2NsZWFyJywgdGV4dDogYFNISUZUICR7dGhpcy5zaGlmdH1gIH0pO1xuICAgIH1cblxuICAgIC8vIEJlc3Qgc2NvcmUgdHJhY2tpbmdcbiAgICBjb25zdCByb3VuZGVkU2NvcmUgPSBNYXRoLmZsb29yKHRoaXMuc2NvcmUpO1xuICAgIGlmIChyb3VuZGVkU2NvcmUgPiB0aGlzLmJlc3RTY29yZSkge1xuICAgICAgdGhpcy5iZXN0U2NvcmUgPSByb3VuZGVkU2NvcmU7XG4gICAgfVxuXG4gICAgLy8gT3NjaWxsb3Njb3BlIGhpc3Rvcnkgc2FtcGxlIGV2ZXJ5IDAuMTJzXG4gICAgdGhpcy5oaXN0b3J5QWNjdW0gKz0gY2xhbXBlZER0O1xuICAgIGlmICh0aGlzLmhpc3RvcnlBY2N1bSA+PSAwLjEyKSB7XG4gICAgICB0aGlzLmhpc3RvcnlBY2N1bSAtPSAwLjEyO1xuICAgICAgdGhpcy5kZW1hbmRIaXN0b3J5LnB1c2godGhpcy5kZW1hbmQpO1xuICAgICAgdGhpcy5hdHBIaXN0b3J5LnB1c2godGhpcy5hdHBPdXRwdXQpO1xuICAgICAgaWYgKHRoaXMuZGVtYW5kSGlzdG9yeS5sZW5ndGggPiA2NCkgdGhpcy5kZW1hbmRIaXN0b3J5LnNoaWZ0KCk7XG4gICAgICBpZiAodGhpcy5hdHBIaXN0b3J5Lmxlbmd0aCA+IDY0KSB0aGlzLmF0cEhpc3Rvcnkuc2hpZnQoKTtcbiAgICB9XG5cbiAgICAvLyBDaGVjayBmYWlsdXJlIHN0YXRlXG4gICAgaWYgKHRoaXMuaW50ZWdyaXR5IDw9IDApIHtcbiAgICAgIHRoaXMuaW50ZWdyaXR5ID0gMDtcbiAgICAgIHRoaXMuc2NyZWVuID0gJ2dhbWVvdmVyJztcbiAgICAgIHRoaXMuZ2FtZW92ZXJSZWFzb24gPSBkYW1hZ2VDYXVzZSB8fCAnTWVtYnJhbmUgaW50ZWdyaXR5IGZlbGwgdG8gY3JpdGljYWwgbGV2ZWxzLic7XG4gICAgICB0aGlzLmVtaXQoeyB0eXBlOiAnZ2FtZW92ZXInIH0pO1xuICAgIH1cbiAgfVxuXG4gIGdldFNuYXBzaG90KCk6IFBsYW50U25hcHNob3Qge1xuICAgIGNvbnN0IGNmZyA9IGdldFNoaWZ0Q29uZmlnKHRoaXMuc2hpZnQpO1xuICAgIGNvbnN0IGF2Z1JwbSA9XG4gICAgICB0aGlzLnR1cmJpbmVzLnJlZHVjZSgoYWNjLCB0KSA9PiBhY2MgKyB0LnJwbSwgMCkgLyBNYXRoLm1heCgxLCB0aGlzLnR1cmJpbmVzLmxlbmd0aCk7XG4gICAgcmV0dXJuIHtcbiAgICAgIHNjcmVlbjogdGhpcy5zY3JlZW4sXG4gICAgICBzY29yZTogTWF0aC5mbG9vcih0aGlzLnNjb3JlKSxcbiAgICAgIGJlc3RTY29yZTogTWF0aC5mbG9vcih0aGlzLmJlc3RTY29yZSksXG4gICAgICBsaXZlczogTWF0aC5jZWlsKHRoaXMuaW50ZWdyaXR5IC8gMzQpLFxuICAgICAgc2hpZnQ6IHRoaXMuc2hpZnQsXG4gICAgICBzaGlmdE5hbWU6IGNmZy5uYW1lLFxuICAgICAgc2hpZnRQcm9ncmVzczogY2xhbXAodGhpcy5zaGlmdEVsYXBzZWQgLyBjZmcuZHVyYXRpb24sIDAsIDEpLFxuICAgICAgZWZmaWNpZW5jeTogTWF0aC5yb3VuZCh0aGlzLmVmZmljaWVuY3kpLFxuICAgICAgZ3JhZGU6IGNvbXB1dGVFZmZpY2llbmN5R3JhZGUodGhpcy5lZmZpY2llbmN5KSxcbiAgICAgIGludGVncml0eTogTWF0aC5yb3VuZCh0aGlzLmludGVncml0eSksXG4gICAgICBwcmVzc3VyZTogTWF0aC5yb3VuZCh0aGlzLnByZXNzdXJlKSxcbiAgICAgIHRlbXBlcmF0dXJlOiBNYXRoLnJvdW5kKHRoaXMudGVtcGVyYXR1cmUpLFxuICAgICAgZ2x1Y29zZTogTWF0aC5yb3VuZCh0aGlzLmdsdWNvc2UpLFxuICAgICAgb3h5Z2VuOiBNYXRoLnJvdW5kKHRoaXMub3h5Z2VuKSxcbiAgICAgIHByb3RvbkdyYWRpZW50OiBNYXRoLnJvdW5kKHRoaXMucHJvdG9uR3JhZGllbnQpLFxuICAgICAgYXRwT3V0cHV0OiBNYXRoLnJvdW5kKHRoaXMuYXRwT3V0cHV0KSxcbiAgICAgIGRlbWFuZDogTWF0aC5yb3VuZCh0aGlzLmRlbWFuZCksXG4gICAgICBzdG9yYWdlQXRwOiBNYXRoLnJvdW5kKHRoaXMuc3RvcmFnZUF0cCksXG4gICAgICBkaXZlcnRTdG9yYWdlOiB0aGlzLmRpdmVydFN0b3JhZ2UsXG4gICAgICBidXJzdFRpbWVyOiBOdW1iZXIodGhpcy5idXJzdFRpbWVyLnRvRml4ZWQoMikpLFxuICAgICAgY29vbGFudFRpbWVyOiBOdW1iZXIodGhpcy5jb29sYW50VGltZXIudG9GaXhlZCgyKSksXG4gICAgICBzdGVhbUNvb2xkb3duOiBOdW1iZXIodGhpcy5zdGVhbUNvb2xkb3duLnRvRml4ZWQoMikpLFxuICAgICAgY29vbGFudENvb2xkb3duOiBOdW1iZXIodGhpcy5jb29sYW50Q29vbGRvd24udG9GaXhlZCgyKSksXG4gICAgICBhbnRpb3hpZGFudENvb2xkb3duOiBOdW1iZXIodGhpcy5hbnRpb3hpZGFudENvb2xkb3duLnRvRml4ZWQoMikpLFxuICAgICAgc3Bpa2VXYXJuaW5nVGltZXI6IE51bWJlcih0aGlzLnNwaWtlV2FybmluZ1RpbWVyLnRvRml4ZWQoMikpLFxuICAgICAgc3Bpa2VBY3RpdmVUaW1lcjogTnVtYmVyKHRoaXMuc3Bpa2VBY3RpdmVUaW1lci50b0ZpeGVkKDIpKSxcbiAgICAgIHNwYXJrc0NvdW50OiB0aGlzLnNwYXJrcy5sZW5ndGgsXG4gICAgICBhdmdScG06IE51bWJlcihhdmdScG0udG9GaXhlZCgyKSksXG4gICAgICBhbGVydFRleHQ6IHRoaXMuYWxlcnRUZXh0LFxuICAgICAgYWxlcnRLaW5kOiB0aGlzLmFsZXJ0S2luZCxcbiAgICAgIGdhbWVvdmVyUmVhc29uOiB0aGlzLmdhbWVvdmVyUmVhc29uLFxuICAgICAgcGxheWVyOiB7IHg6IE5PREVfUE9TLmV0Y0h1Yi54LCB5OiBOT0RFX1BPUy5ldGNIdWIueSB9LFxuICAgIH07XG4gIH1cbn1cbiJdLAogICJtYXBwaW5ncyI6ICI7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7O0FBQUE7QUFBQTtBQUFBLGFBQU8sVUFBVSxXQUFXO0FBQUE7QUFBQTs7O0FDQTVCLE1BQUFBLGlCQUFtQjs7O0FDNERuQixNQUFNLDBCQUEwQjtBQUdoQyxNQUFNLG1CQUFtQixvQkFBSSxRQUEyQjtBQUV4RCxXQUFTLGdCQUE4QztBQUNyRCxXQUFRLFdBQStDO0FBQUEsRUFDekQ7QUFFQSxXQUFTLGdCQUNQLFNBQ0EsSUFDWTtBQUNaLFFBQUksaUJBQWlCLElBQUksT0FBTyxHQUFHO0FBQ2pDLGFBQU8sUUFBUSxPQUFPLElBQUksTUFBTSx3QkFBd0IsQ0FBQztBQUFBLElBQzNEO0FBQ0EsV0FBTyxJQUFJLFFBQVcsQ0FBQyxTQUFTLFdBQVc7QUFDekMsVUFBSSxVQUFVO0FBQ2QsWUFBTSxRQUFRLFdBQVcsTUFBTTtBQUM3QixZQUFJLFFBQVM7QUFDYixrQkFBVTtBQUNWLHlCQUFpQixJQUFJLE9BQU87QUFDNUIsZ0JBQVE7QUFBQSxVQUNOO0FBQUEsUUFDRjtBQUNBLGVBQU8sSUFBSSxNQUFNLHdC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LE1BQ0E7QUFBQSxJQUNGO0FBRUEsVUFBTSxPQUFPLElBQUksZUFBQUMsUUFBTyxLQUFLO0FBQUEsTUFDM0IsTUFBTSxlQUFBQSxRQUFPO0FBQUEsTUFDYixRQUFRO0FBQUEsTUFDUixpQkFBaUI7QUFBQSxNQUNqQixPQUFPLE9BQU87QUFBQSxNQUNkLFFBQVEsT0FBTztBQUFBLE1BQ2YsT0FBTztBQUFBLFFBQ0wsTUFBTSxlQUFBQSxRQUFPLE1BQU07QUFBQSxRQUNuQixZQUFZLGVBQUFBLFFBQU8sTUFBTTtBQUFBLE1BQzNCO0FBQUEsTUFDQSxRQUFRO0FBQUEsUUFDTixXQUFXO0FBQUEsUUFDWCxjQUFjO0FBQUEsTUFDaEI7QUFBQSxNQUNBLE9BQU8sQ0FBQyxVQUFVO0FBQUEsSUFDcEIsQ0FBQztBQUdELFNBQUssUUFBUSxpQkFBaUIsb0JBQW9CLENBQUMsTUFBTTtBQUN2RCxRQUFFLGVBQWU7QUFBQSxJQUNuQixDQUFDO0FBR0QsV0FBTyxPQUFPO0FBQUEsTUFDWixPQUFPLElBQUksWUFBWTtBQUFBLE1BQ3ZCLElBQUksU0FBaUI7QUFDbkIsY0FBTSxXQUFXLElBQUk7QUFDckIsY0FBTSxRQUFRLEtBQUssSUFBSSxHQUFHLEtBQUssTUFBTSxVQUFVLFFBQVEsQ0FBQztBQUN4RCxpQkFBUyxJQUFJLEdBQUcsSUFBSSxPQUFPLEtBQUs7QUFDOUIsY0FBSSxLQUFLLFFBQVE7QUFBQSxRQUNuQjtBQUNBLGdCQUFRO0FBQUEsTUFDVjtBQUFBLE1BQ0EsUUFBUTtBQUNOLFlBQUksU0FBUyxTQUFTO0FBQ3RCLGdCQUFRO0FBQUEsTUFDVjtBQUFBLE1BQ0EsVUFBVTtBQUNSLFlBQUksU0FBUyxTQUFTO0FBQ3RCLGdCQUFRO0FBQUEsTUFDVjtBQUFBLE1BQ0EsUUFBUTtBQUNOLFlBQUksSUFBSSxXQUFXLFdBQVc7QUFDNUIsY0FBSSxTQUFTO0FBQ2Isa0JBQVE7QUFBQSxRQUNWO0FBQUEsTUFDRjtBQUFBLE1BQ0EsU0FBUztBQUNQLFlBQUksSUFBSSxXQUFXLFVBQVU7QUFDM0IsY0FBSSxTQUFTO0FBQ2Isa0JBQVE7QUFBQSxRQUNWO0FBQUEsTUFDRjtBQUFBLE1BQ0EsY0FBYyxRQUFnQjtBQUM1QixrQkFBVSxhQUFhLE1BQU07QUFBQSxNQUMvQjtBQUFBLElBQ0Y7QUFFQSxZQUFRO0FBQUEsRUFDVjtBQUVBLE9BQUssVUFBVTsiLAogICJuYW1lcyI6IFsiaW1wb3J0X3BoYXNlciIsICJQaGFzZXIiLCAiUGhhc2VyIl0KfQo=
