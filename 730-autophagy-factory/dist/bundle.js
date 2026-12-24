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

  // ../tmp/pf-build-phaser-shim-kzK2I7/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-kzK2I7/phaser-global-shim.cjs"(exports, module) {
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
    bgm: "assets/audio/bgm_factory.mp3",
    bubble_pop: "assets/audio/sfx_bubble_pop.wav",
    acid_fizz: "assets/audio/sfx_acid_fizz.wav",
    shield: "assets/audio/sfx_shield.wav",
    pulse_zap: "assets/audio/sfx_pulse_zap.wav",
    healthy_pass: "assets/audio/sfx_healthy_pass.wav",
    error: "assets/audio/sfx_error.wav",
    upgrade: "assets/audio/sfx_upgrade.wav",
    fasting: "assets/audio/sfx_fasting.wav",
    clump_hit: "assets/audio/sfx_clump_hit.wav",
    click: "assets/audio/sfx_click.wav"
  };
  var FactoryAudio = class {
    mgr;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.mgr = createAudio({
        bgmVolume: 0.38,
        sfxVolume: 0.72,
        muteStorageKey: "autophagy_factory_muted",
        defaultSfxMinGapMs: 45
      });
    }
    async preload() {
      if (this.loaded) return;
      this.loaded = true;
      try {
        await this.mgr.load(TRACKS);
      } catch {
      }
    }
    unlockAndStartBgm() {
      this.mgr.unlock();
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.mgr.playBgm("bgm", { loop: true, volume: 0.36, fadeMs: 450 });
      }
    }
    play(key, opts) {
      this.mgr.unlock();
      this.mgr.playSfx(key, {
        volume: opts?.volume ?? 0.85,
        jitter: opts?.jitter ?? 0.06
      });
    }
    toggleMute() {
      this.mgr.toggleMute();
      return this.mgr.isMuted();
    }
    isMuted() {
      return this.mgr.isMuted();
    }
  };

  // src/gameScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());

  // src/ui.ts
  var UPGRADE_COSTS = {
    arms: [25, 50, 85],
    acid: [35, 65],
    scanner: [40, 75],
    repair: [30]
  };
  var FactoryUI = class {
    hudLayer;
    titleOverlay;
    gameoverOverlay;
    effVal;
    effFill;
    aaVal;
    waveVal;
    scoreVal;
    fastingBanner;
    muteBtn;
    titleHighScore;
    goScore;
    goBest;
    goRecycled;
    goViruses;
    toolButtons;
    upgButtons;
    callbacks;
    currentScreen = "title";
    constructor(callbacks) {
      this.callbacks = callbacks;
      this.hudLayer = document.getElementById("hud-layer");
      this.titleOverlay = document.getElementById("title-overlay");
      this.gameoverOverlay = document.getElementById("gameover-overlay");
      this.effVal = document.getElementById("hud-eff-val");
      this.effFill = document.getElementById("hud-eff-fill");
      this.aaVal = document.getElementById("hud-aa-val");
      this.waveVal = document.getElementById("hud-wave-val");
      this.scoreVal = document.getElementById("hud-score-val");
      this.fastingBanner = document.getElementById("fasting-banner");
      this.muteBtn = document.getElementById("btn-mute");
      this.titleHighScore = document.getElementById("title-highscore");
      this.goScore = document.getElementById("go-score");
      this.goBest = document.getElementById("go-best");
      this.goRecycled = document.getElementById("go-recycled");
      this.goViruses = document.getElementById("go-viruses");
      this.toolButtons = document.querySelectorAll(".tool-btn");
      this.upgButtons = {
        arms: document.getElementById("upg-arms"),
        acid: document.getElementById("upg-acid"),
        scanner: document.getElementById("upg-scanner"),
        repair: document.getElementById("upg-repair")
      };
      this.bindEvents();
    }
    bindEvents() {
      const startBtn = document.getElementById("btn-start");
      const replayBtn = document.getElementById("btn-replay");
      startBtn.addEventListener("click", () => this.callbacks.onStart());
      replayBtn.addEventListener("click", () => this.callbacks.onReplay());
      this.muteBtn.addEventListener("click", () => {
        const muted = this.callbacks.onToggleMute();
        this.setMuteIcon(muted);
      });
      this.toolButtons.forEach((btn) => {
        btn.addEventListener("click", () => {
          const tool = btn.dataset.tool;
          if (tool) this.callbacks.onSelectTool(tool);
        });
      });
      Object.keys(this.upgButtons).forEach((id) => {
        this.upgButtons[id].addEventListener("click", () => {
          this.callbacks.onBuyUpgrade(id);
        });
      });
      window.addEventListener("keydown", (e) => {
        if (e.repeat) return;
        if (e.key === "1") this.callbacks.onSelectTool("tag");
        else if (e.key === "2") this.callbacks.onSelectTool("shield");
        else if (e.key === "3") this.callbacks.onSelectTool("pulse");
        else if (e.key === "m" || e.key === "M") {
          const muted = this.callbacks.onToggleMute();
          this.setMuteIcon(muted);
        } else if (e.key === "Enter" || e.key === " ") {
          if (this.currentScreen === "title") {
            e.preventDefault();
            this.callbacks.onStart();
          } else if (this.currentScreen === "gameover") {
            e.preventDefault();
            this.callbacks.onReplay();
          }
        }
      });
    }
    setMuteIcon(muted) {
      this.muteBtn.innerHTML = muted ? '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#ff5d6c" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><line x1="23" y1="9" x2="17" y2="15"></line><line x1="17" y1="9" x2="23" y2="15"></line></svg>' : '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#4af2c8" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path><path d="M19.07 4.93a10 10 0 0 1 0 14.14"></path></svg>';
    }
    update(snap) {
      this.currentScreen = snap.screen;
      this.hudLayer.classList.toggle("hidden", snap.screen !== "playing");
      this.titleOverlay.classList.toggle("hidden", snap.screen !== "title");
      this.gameoverOverlay.classList.toggle("hidden", snap.screen !== "gameover");
      const eff = Math.max(0, Math.min(100, Math.round(snap.efficiency)));
      this.effVal.textContent = `${eff}%`;
      this.effFill.style.width = `${eff}%`;
      this.effFill.classList.toggle("warn", eff <= 55 && eff > 28);
      this.effFill.classList.toggle("crit", eff <= 28);
      this.aaVal.textContent = `${Math.floor(snap.aminoAcids)}`;
      this.waveVal.textContent = `${snap.wave}`;
      this.scoreVal.textContent = `${Math.floor(snap.score)}`;
      if (snap.fastingActive) {
        this.fastingBanner.classList.add("active");
        this.fastingBanner.textContent = `FASTING 2\xD7 AA \u2022 ${Math.ceil(snap.fastingRemaining)}s`;
      } else {
        this.fastingBanner.classList.remove("active");
      }
      this.toolButtons.forEach((btn) => {
        btn.classList.toggle("active", btn.dataset.tool === snap.activeTool);
      });
      this.updateUpgradeButton("arms", snap.upgrades.arms, UPGRADE_COSTS.arms, snap.aminoAcids, false);
      this.updateUpgradeButton("acid", snap.upgrades.acid, UPGRADE_COSTS.acid, snap.aminoAcids, false);
      this.updateUpgradeButton("scanner", snap.upgrades.scanner, UPGRADE_COSTS.scanner, snap.aminoAcids, false);
      this.updateUpgradeButton("repair", 0, UPGRADE_COSTS.repair, snap.aminoAcids, snap.efficiency >= 99);
      this.titleHighScore.textContent = `BEST SCORE: ${Math.floor(snap.bestScore)}`;
      if (snap.screen === "gameover") {
        this.goScore.textContent = `${Math.floor(snap.score)}`;
        this.goBest.textContent = `${Math.floor(snap.bestScore)}`;
        this.goRecycled.textContent = `${snap.recycledCount}`;
        this.goViruses.textContent = `${snap.virusesNeutralized}`;
      }
    }
    updateUpgradeButton(id, level, costs, aa, fullBlock) {
      const btn = this.upgButtons[id];
      const costEl = btn.querySelector(".upgrade-cost");
      const lvlEl = btn.querySelector(".upgrade-lvl");
      if (id === "repair") {
        const cost = costs[0];
        costEl.textContent = `${cost} AA`;
        lvlEl.textContent = fullBlock ? "FULL" : "+18% EFF";
        const canBuy = !fullBlock && aa >= cost;
        btn.disabled = !canBuy;
        btn.classList.toggle("affordable", canBuy);
        return;
      }
      const maxLvl = costs.length;
      if (level >= maxLvl) {
        costEl.textContent = "MAX";
        lvlEl.textContent = `LVL ${maxLvl}/${maxLvl}`;
        btn.disabled = true;
        btn.classList.remove("affordable");
      } else {
        const cost = costs[level];
        costEl.textContent = `${cost} AA`;
        lvlEl.textContent = `LVL ${level}/${maxLvl}`;
        const canBuy = aa >= cost;
        btn.disabled = !canBuy;
        btn.classList.toggle("affordable", canBuy);
      }
    }
  };

  // src/gameScene.ts
  var FactoryScene = class extends import_phaser.default.Scene {
    audio;
    callbacks;
    screen = "title";
    score = 0;
    bestScore = 0;
    efficiency = 100;
    aminoAcids = 0;
    wave = 1;
    elapsedSec = 0;
    activeTool = "tag";
    recycledCount = 0;
    virusesNeutralized = 0;
    combo = 0;
    upgrades = { arms: 0, acid: 0, scanner: 0 };
    // Fasting / Maintenance window
    fastingActive = false;
    fastingTimer = 22;
    // time until next fasting window or remaining
    fastingInterval = 26;
    fastingDuration = 10;
    // Spawners
    spawnTimer = 0.8;
    acidSpawnTimer = 14;
    nextItemId = 1;
    beltOffset = 0;
    // Layout geometry
    viewW = 1280;
    viewH = 720;
    beltLeft = 90;
    beltRight = 1190;
    laneYs = [240, 360, 480];
    laneHeight = 82;
    vatPositions = [
      { x: 640, y: 120 },
      { x: 640, y: 600 }
    ];
    // Display objects
    bgImage;
    trackGfx;
    fxGfx;
    armGfx;
    fastingVignette;
    vatSprites = [];
    // Entities
    items = [];
    acidZones = [];
    particles = [];
    arm = {
      x: 640,
      targetX: 640,
      reachX: 640,
      reachY: 130,
      reachProgress: 0,
      extending: false,
      cooldown: 0,
      beamColor: 4911816,
      beamAlpha: 0,
      beamToX: 640,
      beamToY: 360
    };
    hudSyncAccum = 0;
    isPausedSim = false;
    resizeHandler;
    constructor() {
      super({ key: "FactoryScene" });
    }
    configure(audio, callbacks, bestScore) {
      this.audio = audio;
      this.callbacks = callbacks;
      this.bestScore = bestScore;
    }
    preload() {
      this.load.image("cell_floor", "assets/backgrounds/cell_floor.png");
      this.load.image("damaged_protein", "assets/sprites/damaged_protein.png");
      this.load.image("worn_organelle", "assets/sprites/worn_organelle.png");
      this.load.image("healthy_enzyme", "assets/sprites/healthy_enzyme.png");
      this.load.image("healthy_ribosome", "assets/sprites/healthy_ribosome.png");
      this.load.image("toxic_clump", "assets/sprites/toxic_clump.png");
      this.load.image("viral_intruder", "assets/sprites/viral_intruder.png");
      this.load.image("lysosome_vat", "assets/sprites/lysosome_vat.png");
    }
    create() {
      this.clearEntities();
      this.bgImage = this.add.image(0, 0, "cell_floor").setOrigin(0.5, 0.5).setDepth(0);
      this.trackGfx = this.add.graphics().setDepth(2);
      this.vatSprites = [
        this.add.image(0, 0, "lysosome_vat").setOrigin(0.5, 0.5).setDepth(4),
        this.add.image(0, 0, "lysosome_vat").setOrigin(0.5, 0.5).setDepth(4)
      ];
      this.fxGfx = this.add.graphics().setDepth(18);
      this.armGfx = this.add.graphics().setDepth(22);
      this.fastingVignette = this.add.graphics().setDepth(24);
      this.updateLayout(this.scale.width, this.scale.height);
      this.resizeHandler = (gameSize) => {
        this.updateLayout(gameSize.width, gameSize.height);
      };
      this.scale.on("resize", this.resizeHandler);
      this.input.on("pointerdown", (pointer) => {
        if (this.screen !== "playing" || this.isPausedSim) return;
        this.handleBoardTap(pointer.x, pointer.y);
      });
      this.events.once("shutdown", () => {
        if (this.resizeHandler) {
          this.scale.off("resize", this.resizeHandler);
        }
        this.clearEntities();
      });
      this.spawnDemoItems();
      this.emitHud();
    }
    clearEntities() {
      for (const item of this.items) {
        item.sprite.destroy();
        item.overlayGfx.destroy();
      }
      this.items = [];
      for (const z of this.acidZones) {
        z.gfx.destroy();
      }
      this.acidZones = [];
      this.particles = [];
    }
    spawnDemoItems() {
      this.spawnComponent("healthy_enzyme", 0, this.beltLeft + 180);
      this.spawnComponent("damaged_protein", 1, this.beltLeft + 340);
      this.spawnComponent("healthy_ribosome", 2, this.beltLeft + 120);
      this.spawnComponent("worn_organelle", 0, this.beltLeft + 460);
    }
    startNewShift() {
      this.audio.unlockAndStartBgm();
      this.audio.play("click");
      this.clearEntities();
      this.screen = "playing";
      this.score = 0;
      this.efficiency = 100;
      this.aminoAcids = 0;
      this.wave = 1;
      this.elapsedSec = 0;
      this.activeTool = "tag";
      this.recycledCount = 0;
      this.virusesNeutralized = 0;
      this.combo = 0;
      this.upgrades = { arms: 0, acid: 0, scanner: 0 };
      this.fastingActive = false;
      this.fastingTimer = 20;
      this.spawnTimer = 0.55;
      this.acidSpawnTimer = 15;
      this.isPausedSim = false;
      this.spawnComponent("damaged_protein", 1, this.beltLeft + 40);
      this.spawnComponent("healthy_enzyme", 0, this.beltLeft - 40);
      this.emitHud();
    }
    setTool(tool) {
      if (this.activeTool === tool) return;
      this.activeTool = tool;
      this.audio.play("click", { volume: 0.55 });
      this.emitHud();
    }
    buyUpgrade(id) {
      if (this.screen !== "playing") return false;
      if (id === "repair") {
        const cost2 = UPGRADE_COSTS.repair[0];
        if (this.aminoAcids < cost2 || this.efficiency >= 99) return false;
        this.aminoAcids -= cost2;
        this.efficiency = Math.min(100, this.efficiency + 18);
        this.audio.play("upgrade");
        this.spawnPopup(this.viewW * 0.5, this.laneYs[1], "+18% CELL REPAIR", "#a7ff3d");
        this.emitHud();
        return true;
      }
      const lvl = this.upgrades[id];
      const costs = UPGRADE_COSTS[id];
      if (lvl >= costs.length) return false;
      const cost = costs[lvl];
      if (this.aminoAcids < cost) return false;
      this.aminoAcids -= cost;
      this.upgrades[id] = lvl + 1;
      this.audio.play("upgrade");
      const labelMap = {
        arms: `FAST ARMS LVL ${lvl + 1}!`,
        acid: `ACID CLEAR LVL ${lvl + 1}!`,
        scanner: `BIO-SCAN LVL ${lvl + 1}!`
      };
      this.spawnPopup(this.viewW * 0.5, this.laneYs[0] - 20, labelMap[id], "#a7ff3d");
      this.emitHud();
      return true;
    }
    setPaused(paused) {
      this.isPausedSim = paused;
    }
    getDebugState() {
      return {
        screen: this.screen,
        score: Math.floor(this.score),
        lives: Math.max(0, Math.ceil(this.efficiency / 20)),
        efficiency: Math.round(this.efficiency),
        aminoAcids: Math.floor(this.aminoAcids),
        wave: this.wave,
        activeTool: this.activeTool,
        fastingActive: this.fastingActive,
        player: {
          x: Math.round(this.arm.x),
          y: Math.round(this.laneYs[0] - this.laneHeight * 0.8),
          tool: this.activeTool
        }
      };
    }
    stepSim(seconds) {
      const dt = 1 / 60;
      const steps = Math.max(1, Math.round(seconds / dt));
      for (let i = 0; i < steps; i++) {
        this.tickSimulation(dt);
      }
      this.renderDynamicLayers();
      this.emitHud();
    }
    updateLayout(w, h) {
      this.viewW = Math.max(320, w);
      this.viewH = Math.max(280, h);
      if (this.bgImage) {
        this.bgImage.setPosition(this.viewW * 0.5, this.viewH * 0.5);
        const scaleX = this.viewW / this.bgImage.width;
        const scaleY = this.viewH / this.bgImage.height;
        const scale = Math.max(scaleX, scaleY);
        this.bgImage.setScale(scale);
      }
      const compact = this.viewH < 460;
      const topSafe = compact ? 64 : 88;
      const bottomSafe = compact ? 70 : 92;
      const usableH = Math.max(160, this.viewH - topSafe - bottomSafe);
      this.beltLeft = Math.round(Math.max(48, this.viewW * 0.065));
      this.beltRight = Math.round(Math.min(this.viewW - 56, this.viewW * 0.925));
      const centerY = topSafe + usableH * 0.5;
      const laneGap = Math.min(118, usableH * 0.285);
      this.laneHeight = Math.round(Math.min(82, laneGap * 0.72));
      this.laneYs = [
        Math.round(centerY - laneGap),
        Math.round(centerY),
        Math.round(centerY + laneGap)
      ];
      if (compact) {
        this.vatPositions = [
          { x: Math.round(this.viewW * 0.32), y: Math.round(topSafe + 18) },
          { x: Math.round(this.viewW * 0.68), y: Math.round(this.viewH - bottomSafe - 16) }
        ];
      } else {
        this.vatPositions = [
          { x: Math.round(this.viewW * 0.34), y: Math.round(Math.max(topSafe + 22, this.laneYs[0] - this.laneHeight * 1.18)) },
          { x: Math.round(this.viewW * 0.66), y: Math.round(Math.min(this.viewH - bottomSafe - 22, this.laneYs[2] + this.laneHeight * 1.05)) }
        ];
      }
      const vatScale = Math.min(0.32, Math.max(0.16, this.laneHeight * 1.42 / 512));
      this.vatSprites.forEach((vat, idx) => {
        vat.setPosition(this.vatPositions[idx].x, this.vatPositions[idx].y);
        vat.setScale(vatScale);
      });
      for (const item of this.items) {
        if (item.state === "moving") {
          item.y = this.laneYs[item.lane];
          item.sprite.setPosition(item.x, item.y);
          item.sprite.setScale(this.getSpriteScale(item.kind));
        }
      }
      for (const z of this.acidZones) {
        z.y = this.laneYs[z.lane];
        z.radius = Math.max(38, this.laneHeight * 0.62);
      }
      this.arm.x = import_phaser.default.Math.Clamp(this.arm.x, this.beltLeft, this.beltRight);
      this.arm.targetX = import_phaser.default.Math.Clamp(this.arm.targetX, this.beltLeft, this.beltRight);
    }
    getSpriteScale(kind) {
      const baseSize = this.laneHeight * 0.86;
      if (kind === "toxic_clump") {
        return baseSize * 1.48 / 285;
      }
      return baseSize / 245;
    }
    update(_time, delta) {
      if (this.isPausedSim) return;
      const dt = Math.min(0.05, delta / 1e3);
      this.tickSimulation(dt);
      this.renderDynamicLayers();
      this.hudSyncAccum += dt;
      if (this.hudSyncAccum >= 0.1) {
        this.hudSyncAccum = 0;
        this.emitHud();
      }
    }
    tickSimulation(dt) {
      const baseBeltSpeed = this.screen === "playing" ? Math.min(235, 84 + (this.wave - 1) * 14) : 68;
      this.beltOffset = (this.beltOffset + baseBeltSpeed * dt) % 44;
      for (let i = 0; i < this.vatSprites.length; i++) {
        this.vatSprites[i].rotation += (i === 0 ? 0.35 : -0.35) * dt;
      }
      const armSpeedMult = 1 + this.upgrades.arms * 0.34;
      if (this.arm.cooldown > 0) {
        this.arm.cooldown = Math.max(0, this.arm.cooldown - dt * armSpeedMult);
      }
      const lerpRate = Math.min(1, dt * 14 * armSpeedMult);
      this.arm.x += (this.arm.targetX - this.arm.x) * lerpRate;
      if (this.arm.extending) {
        this.arm.reachProgress = Math.min(1, this.arm.reachProgress + dt * 9.5 * armSpeedMult);
        if (this.arm.reachProgress >= 1) {
          this.arm.extending = false;
        }
      } else if (this.arm.reachProgress > 0) {
        this.arm.reachProgress = Math.max(0, this.arm.reachProgress - dt * 5.2 * armSpeedMult);
      }
      if (this.arm.beamAlpha > 0) {
        this.arm.beamAlpha = Math.max(0, this.arm.beamAlpha - dt * 3.8);
      }
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.life -= dt;
        if (p.life <= 0) {
          this.particles.splice(i, 1);
          continue;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= 0.94;
        p.vy *= 0.94;
      }
      if (this.screen === "title") {
        this.spawnTimer -= dt;
        if (this.spawnTimer <= 0 && this.items.length < 7) {
          this.spawnTimer = 1.6;
          const kinds = ["damaged_protein", "worn_organelle", "healthy_enzyme", "healthy_ribosome"];
          const k = kinds[Math.floor(Math.random() * kinds.length)];
          const lane = Math.floor(Math.random() * 3);
          this.spawnComponent(k, lane, this.beltLeft - 24);
        }
        for (let i = this.items.length - 1; i >= 0; i--) {
          const it = this.items[i];
          it.x += baseBeltSpeed * dt;
          it.wobblePhase += dt * 3;
          it.sprite.setPosition(it.x, it.y + Math.sin(it.wobblePhase) * 2);
          if (it.x > this.beltRight + 30) {
            this.removeItemAt(i);
          }
        }
        return;
      }
      if (this.screen !== "playing") return;
      this.elapsedSec += dt;
      const newWave = 1 + Math.floor(this.elapsedSec / 24);
      if (newWave > this.wave) {
        this.wave = newWave;
        this.spawnPopup(this.viewW * 0.5, this.laneYs[1] - 32, `WAVE ${this.wave} \u2022 STRESS RISING`, "#4cd7ff");
        this.emitHud();
      }
      this.fastingTimer -= dt;
      if (this.fastingTimer <= 0) {
        this.fastingActive = !this.fastingActive;
        this.fastingTimer = this.fastingActive ? this.fastingDuration : this.fastingInterval;
        if (this.fastingActive) {
          this.audio.play("fasting");
          this.spawnPopup(this.viewW * 0.5, this.laneYs[0] - 26, "FASTING WINDOW \u2022 2\xD7 AMINO ACIDS!", "#a7ff3d");
        }
        this.emitHud();
      }
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0) {
        const interval = Math.max(0.72, 1.85 - (this.wave - 1) * 0.14);
        this.spawnTimer = interval * (0.85 + Math.random() * 0.3);
        this.spawnWaveComponent();
      }
      if (this.wave >= 2) {
        this.acidSpawnTimer -= dt;
        if (this.acidSpawnTimer <= 0 && this.acidZones.length < 2) {
          this.acidSpawnTimer = Math.max(8.5, 15 - this.wave * 0.9);
          this.spawnAcidZone();
        }
      }
      const acidClearMult = 1 + this.upgrades.acid * 0.45;
      for (let i = this.acidZones.length - 1; i >= 0; i--) {
        const z = this.acidZones[i];
        z.remaining -= dt * acidClearMult;
        z.phase += dt * 4.5;
        if (z.remaining <= 0) {
          z.gfx.destroy();
          this.acidZones.splice(i, 1);
        }
      }
      for (let i = this.items.length - 1; i >= 0; i--) {
        const it = this.items[i];
        it.wobblePhase += dt * 3.5;
        if (it.state === "bagged") {
          it.bagProgress += dt * (2.1 + this.upgrades.arms * 0.35);
          const vat = this.vatPositions[it.targetVatIndex];
          const t = Math.min(1, it.bagProgress);
          const ease = 1 - Math.pow(1 - t, 3);
          const arcLift = Math.sin(t * Math.PI) * 34;
          it.x = import_phaser.default.Math.Linear(it.bagStartX, vat.x, ease);
          it.y = import_phaser.default.Math.Linear(it.bagStartY, vat.y, ease) - arcLift;
          it.sprite.setPosition(it.x, it.y);
          it.sprite.setScale(this.getSpriteScale(it.kind) * (1 - t * 0.45));
          it.sprite.rotation += dt * 3.2;
          if (it.bagProgress >= 1) {
            this.completeLysosomeFusion(it);
            this.removeItemAt(i);
          }
          continue;
        }
        let moveFactor = 1;
        if (it.kind === "toxic_clump") moveFactor = 0.62;
        if (it.quarantined) {
          moveFactor = 0.14;
          it.quarantineTimer -= dt;
          if (it.quarantineTimer <= 0) {
            it.quarantined = false;
          }
        }
        it.x += it.speed * moveFactor * dt;
        let jitterX = 0;
        let jitterY = Math.sin(it.wobblePhase) * 2;
        if (it.kind === "toxic_clump" && it.tagCount > 0) {
          it.tagDecayTimer -= dt;
          if (it.tagDecayTimer <= 0) {
            it.tagCount = Math.max(0, it.tagCount - 1);
            it.tagDecayTimer = 2.6;
            this.spawnBurst(it.x, it.y, 4911816, 6);
          }
        }
        if (it.kind === "viral_intruder" && !it.quarantined) {
          it.glitchTimer -= dt;
          const scanRate = 1.25 - this.upgrades.scanner * 0.28;
          if (it.glitchTimer <= 0) {
            it.glitchTimer = Math.max(0.55, scanRate);
            it.glitchFlash = 0.28 + this.upgrades.scanner * 0.12;
          }
          if (it.glitchFlash > 0) {
            it.glitchFlash = Math.max(0, it.glitchFlash - dt);
            jitterX = (Math.random() - 0.5) * (5 + this.upgrades.scanner * 2);
            jitterY += (Math.random() - 0.5) * 4;
          }
        }
        it.sprite.setPosition(it.x + jitterX, it.y + jitterY);
        if (it.kind === "toxic_clump") {
          it.sprite.rotation += dt * 0.45;
        }
        if (it.x >= this.beltRight - 10) {
          this.handleGateExit(it);
          this.removeItemAt(i);
        }
      }
      if (this.efficiency <= 0) {
        this.triggerGameOver();
      }
    }
    spawnWaveComponent() {
      const candidateLanes = [0, 1, 2].filter((lane2) => {
        return !this.items.some(
          (it) => it.state === "moving" && it.lane === lane2 && it.x < this.beltLeft + 115
        );
      });
      if (candidateLanes.length === 0) return;
      const lane = candidateLanes[Math.floor(Math.random() * candidateLanes.length)];
      const r = Math.random();
      let kind;
      if (this.wave === 1) {
        if (r < 0.32) kind = "damaged_protein";
        else if (r < 0.6) kind = "worn_organelle";
        else if (r < 0.8) kind = "healthy_enzyme";
        else kind = "healthy_ribosome";
      } else {
        const clumpChance = Math.min(0.18, 0.08 + (this.wave - 2) * 0.025);
        const virusChance = Math.min(0.22, 0.11 + (this.wave - 2) * 0.025);
        if (r < clumpChance) kind = "toxic_clump";
        else if (r < clumpChance + virusChance) kind = "viral_intruder";
        else if (r < clumpChance + virusChance + 0.25) kind = "damaged_protein";
        else if (r < clumpChance + virusChance + 0.47) kind = "worn_organelle";
        else if (r < clumpChance + virusChance + 0.74) kind = "healthy_enzyme";
        else kind = "healthy_ribosome";
      }
      this.spawnComponent(kind, lane, this.beltLeft - 18);
    }
    spawnComponent(kind, lane, x) {
      const y = this.laneYs[lane];
      const disguiseKey = Math.random() < 0.5 ? "healthy_enzyme" : "healthy_ribosome";
      const textureKey = kind === "viral_intruder" ? disguiseKey : kind;
      const sprite = this.add.image(x, y, textureKey).setOrigin(0.5, 0.5).setScale(this.getSpriteScale(kind)).setDepth(8);
      const overlayGfx = this.add.graphics().setDepth(12);
      const speed = Math.min(235, 84 + (this.wave - 1) * 14) * (0.94 + Math.random() * 0.12);
      this.items.push({
        id: this.nextItemId++,
        kind,
        lane,
        x,
        y,
        speed,
        sprite,
        overlayGfx,
        state: "moving",
        tagCount: 0,
        tagsNeeded: kind === "toxic_clump" ? 3 : 1,
        tagDecayTimer: 0,
        disguiseKey,
        quarantined: false,
        quarantineTimer: 0,
        glitchTimer: 0.7 + Math.random() * 0.6,
        glitchFlash: 0,
        bagProgress: 0,
        bagStartX: x,
        bagStartY: y,
        targetVatIndex: lane === 2 ? 1 : 0,
        wobblePhase: Math.random() * Math.PI * 2
      });
    }
    spawnAcidZone() {
      const lane = Math.floor(Math.random() * 3);
      const margin = Math.max(120, (this.beltRight - this.beltLeft) * 0.22);
      const x = import_phaser.default.Math.Between(Math.round(this.beltLeft + margin), Math.round(this.beltRight - margin));
      const y = this.laneYs[lane];
      const radius = Math.max(40, this.laneHeight * 0.64);
      const maxDuration = 8.5;
      const gfx = this.add.graphics().setDepth(6);
      this.acidZones.push({
        id: this.nextItemId++,
        lane,
        x,
        y,
        radius,
        remaining: maxDuration,
        maxDuration,
        gfx,
        phase: 0
      });
      this.audio.play("acid_fizz", { volume: 0.55 });
      this.spawnPopup(x, y - 34, "ACID SPILL!", "#a7ff3d");
    }
    handleBoardTap(px, py) {
      this.audio.unlockAndStartBgm();
      for (const z of this.acidZones) {
        const dist = import_phaser.default.Math.Distance.Between(px, py, z.x, z.y);
        if (dist <= z.radius * 0.92) {
          this.aimArmAt(z.x, z.y, 11009853);
          this.audio.play("error", { volume: 0.75 });
          this.spawnBurst(px, py, 11009853, 10);
          this.spawnPopup(z.x, z.y - 28, "ACID HAZARD BLOCKED!", "#a7ff3d");
          return;
        }
      }
      const hitRadius = Math.max(44, this.laneHeight * 0.72);
      let target = null;
      let bestDist = hitRadius;
      for (const it of this.items) {
        if (it.state !== "moving") continue;
        const rBoost = it.kind === "toxic_clump" ? 1.25 : 1;
        const d = import_phaser.default.Math.Distance.Between(px, py, it.x, it.y);
        if (d <= bestDist * rBoost) {
          bestDist = d;
          target = it;
        }
      }
      if (!target) return;
      for (const z of this.acidZones) {
        if (import_phaser.default.Math.Distance.Between(target.x, target.y, z.x, z.y) <= z.radius * 0.85) {
          this.aimArmAt(target.x, target.y, 11009853);
          this.audio.play("error", { volume: 0.75 });
          this.spawnBurst(target.x, target.y, 11009853, 10);
          this.spawnPopup(target.x, target.y - 28, "BLOCKED BY ACID!", "#a7ff3d");
          return;
        }
      }
      if (this.arm.cooldown > 0) return;
      this.arm.cooldown = 0.24;
      if (this.activeTool === "tag") {
        this.applyAutophagosomeTag(target);
      } else if (this.activeTool === "shield") {
        this.applyQuarantineShield(target);
      } else {
        this.applyNeutralizingPulse(target);
      }
    }
    aimArmAt(x, y, color) {
      this.arm.targetX = import_phaser.default.Math.Clamp(x, this.beltLeft, this.beltRight);
      this.arm.reachX = x;
      this.arm.reachY = y;
      this.arm.extending = true;
      this.arm.beamColor = color;
      this.arm.beamAlpha = 1;
      this.arm.beamToX = x;
      this.arm.beamToY = y;
    }
    applyAutophagosomeTag(it) {
      this.aimArmAt(it.x, it.y, 4911816);
      if (it.kind === "damaged_protein" || it.kind === "worn_organelle") {
        this.bagItemForLysosome(it);
        this.audio.play("bubble_pop");
        return;
      }
      if (it.kind === "toxic_clump") {
        it.tagCount += 1;
        it.tagDecayTimer = 2.8;
        this.spawnBurst(it.x, it.y, 4911816, 10);
        this.flashSprite(it.sprite, 4911816);
        if (it.tagCount >= it.tagsNeeded) {
          this.bagItemForLysosome(it);
          this.audio.play("bubble_pop");
          this.spawnPopup(it.x, it.y - 34, "MULTI-BUBBLE LOCK!", "#4af2c8");
        } else {
          this.audio.play("clump_hit");
          this.spawnPopup(it.x, it.y - 30, `TAG ${it.tagCount}/${it.tagsNeeded}`, "#4af2c8");
        }
        return;
      }
      if (it.kind === "viral_intruder") {
        this.audio.play("error");
        this.flashSprite(it.sprite, 15750855);
        this.spawnBurst(it.x, it.y, 15750855, 10);
        this.efficiency = Math.max(0, this.efficiency - 5);
        this.combo = 0;
        this.spawnPopup(it.x, it.y - 30, "USE SHIELD + PULSE!", "#f056c7");
        this.emitHud();
        return;
      }
      this.audio.play("error");
      this.flashSprite(it.sprite, 16735596);
      this.spawnBurst(it.x, it.y, 16735596, 12);
      this.efficiency = Math.max(0, this.efficiency - 8);
      this.combo = 0;
      this.spawnPopup(it.x, it.y - 30, "HEALTHY PART! -8%", "#ff5d6c");
      this.emitHud();
    }
    applyQuarantineShield(it) {
      this.aimArmAt(it.x, it.y, 5036031);
      if (it.kind === "viral_intruder") {
        it.quarantined = true;
        it.quarantineTimer = 8;
        it.sprite.setTexture("viral_intruder");
        this.audio.play("shield");
        this.spawnBurst(it.x, it.y, 5036031, 14);
        this.spawnPopup(it.x, it.y - 32, "QUARANTINED! USE PULSE", "#4cd7ff");
        return;
      }
      if (it.kind === "healthy_enzyme" || it.kind === "healthy_ribosome") {
        this.audio.play("click", { volume: 0.7 });
        this.spawnBurst(it.x, it.y, 4911816, 6);
        this.spawnPopup(it.x, it.y - 26, "SCAN: HEALTHY", "#4af2c8");
        return;
      }
      this.audio.play("click", { volume: 0.5 });
      this.spawnPopup(it.x, it.y - 26, "TAG WITH TOOL 1", "#ffaa33");
    }
    applyNeutralizingPulse(it) {
      this.aimArmAt(it.x, it.y, 15750855);
      if (it.kind === "viral_intruder") {
        const bonus = it.quarantined ? 1.5 : 1;
        const aaGain = Math.round((this.fastingActive ? 2 : 1) * 16 * bonus);
        const scoreGain = Math.round((this.fastingActive ? 1.5 : 1) * 140 * bonus);
        this.aminoAcids += aaGain;
        this.score += scoreGain;
        this.efficiency = Math.min(100, this.efficiency + (it.quarantined ? 6 : 3));
        this.virusesNeutralized += 1;
        this.combo += 1;
        this.checkBestScore();
        this.audio.play("pulse_zap");
        this.spawnBurst(it.x, it.y, 15750855, 22);
        this.spawnBurst(it.x, it.y, 5036031, 12);
        this.spawnPopup(it.x, it.y - 32, `VIRUS DISSOLVED +${aaGain} AA`, "#f056c7");
        const idx = this.items.indexOf(it);
        if (idx >= 0) this.removeItemAt(idx);
        this.emitHud();
        return;
      }
      if (it.kind === "healthy_enzyme" || it.kind === "healthy_ribosome") {
        this.audio.play("error");
        this.flashSprite(it.sprite, 16735596);
        this.efficiency = Math.max(0, this.efficiency - 9);
        this.combo = 0;
        this.spawnPopup(it.x, it.y - 30, "HEALTHY ZAPPED! -9%", "#ff5d6c");
        this.emitHud();
        return;
      }
      this.audio.play("error", { volume: 0.65 });
      this.spawnPopup(it.x, it.y - 28, "USE AUTOPHAGOSOME (1)", "#ffaa33");
    }
    bagItemForLysosome(it) {
      it.state = "bagged";
      it.bagProgress = 0;
      it.bagStartX = it.x;
      it.bagStartY = it.y;
      let bestIdx = 0;
      let bestD = Infinity;
      for (let v = 0; v < this.vatPositions.length; v++) {
        const d = import_phaser.default.Math.Distance.Between(it.x, it.y, this.vatPositions[v].x, this.vatPositions[v].y);
        if (d < bestD) {
          bestD = d;
          bestIdx = v;
        }
      }
      it.targetVatIndex = bestIdx;
      this.spawnBurst(it.x, it.y, 4911816, 12);
    }
    completeLysosomeFusion(it) {
      const vat = this.vatPositions[it.targetVatIndex];
      const isClump = it.kind === "toxic_clump";
      const baseAA = isClump ? 24 : 10;
      const baseScore = isClump ? 220 : 85;
      const aaGain = baseAA * (this.fastingActive ? 2 : 1);
      const scoreGain = Math.round(baseScore * (this.fastingActive ? 1.5 : 1) + Math.min(60, this.combo * 8));
      this.aminoAcids += aaGain;
      this.score += scoreGain;
      this.efficiency = Math.min(100, this.efficiency + (isClump ? 7 : 3));
      this.recycledCount += 1;
      this.combo += 1;
      this.checkBestScore();
      this.audio.play("acid_fizz");
      this.spawnBurst(vat.x, vat.y, 11009853, isClump ? 26 : 16);
      this.spawnBurst(vat.x, vat.y, 4911816, 10);
      const vatSprite = this.vatSprites[it.targetVatIndex];
      if (vatSprite) {
        const baseScale = vatSprite.scaleX;
        this.tweens.add({
          targets: vatSprite,
          scaleX: baseScale * 1.16,
          scaleY: baseScale * 1.16,
          duration: 110,
          yoyo: true,
          ease: "Quad.easeOut"
        });
      }
      this.spawnPopup(vat.x, vat.y - 26, `+${aaGain} AA`, "#a7ff3d");
      this.emitHud();
    }
    handleGateExit(it) {
      if (it.kind === "healthy_enzyme" || it.kind === "healthy_ribosome") {
        const scoreGain = Math.round(50 * (this.fastingActive ? 1.5 : 1));
        this.score += scoreGain;
        this.efficiency = Math.min(100, this.efficiency + 2);
        this.combo += 1;
        this.checkBestScore();
        this.audio.play("healthy_pass", { volume: 0.65 });
        this.spawnBurst(this.beltRight - 10, it.y, 4911816, 10);
        this.spawnPopup(this.beltRight - 46, it.y - 22, `+${scoreGain}`, "#4af2c8");
      } else if (it.kind === "viral_intruder") {
        this.efficiency = Math.max(0, this.efficiency - 14);
        this.combo = 0;
        this.audio.play("error");
        this.spawnBurst(this.beltRight - 10, it.y, 15750855, 16);
        this.spawnPopup(this.beltRight - 64, it.y - 24, "VIRUS BREACH! -14%", "#f056c7");
      } else if (it.kind === "toxic_clump") {
        this.efficiency = Math.max(0, this.efficiency - 15);
        this.combo = 0;
        this.audio.play("error");
        this.spawnBurst(this.beltRight - 10, it.y, 16755251, 18);
        this.spawnPopup(this.beltRight - 64, it.y - 24, "TOXIC CLOG! -15%", "#ff5d6c");
      } else {
        this.efficiency = Math.max(0, this.efficiency - 7);
        this.combo = 0;
        this.audio.play("error", { volume: 0.7 });
        this.spawnBurst(this.beltRight - 10, it.y, 16735596, 12);
        this.spawnPopup(this.beltRight - 58, it.y - 22, "JUNK LEAK -7%", "#ff5d6c");
      }
      this.emitHud();
    }
    triggerGameOver() {
      if (this.screen === "gameover") return;
      this.screen = "gameover";
      this.efficiency = 0;
      this.checkBestScore();
      this.audio.play("error");
      this.emitHud();
    }
    checkBestScore() {
      if (this.score > this.bestScore) {
        this.bestScore = Math.floor(this.score);
        this.callbacks.onBestScore(this.bestScore);
      }
    }
    removeItemAt(index) {
      const it = this.items[index];
      it.sprite.destroy();
      it.overlayGfx.destroy();
      this.items.splice(index, 1);
    }
    flashSprite(sprite, color) {
      sprite.setTint(color).setTintMode(import_phaser.default.TintModes.FILL);
      this.time.delayedCall(120, () => {
        if (sprite && sprite.active) {
          sprite.clearTint().setTintMode(import_phaser.default.TintModes.MULTIPLY);
        }
      });
    }
    spawnBurst(x, y, color, count) {
      for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 45 + Math.random() * 145;
        const maxLife = 0.28 + Math.random() * 0.28;
        this.particles.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          life: maxLife,
          maxLife,
          color,
          size: 3 + Math.random() * 4.5
        });
      }
    }
    spawnPopup(x, y, text, color) {
      const clampedX = import_phaser.default.Math.Clamp(x, 80, this.viewW - 80);
      const clampedY = import_phaser.default.Math.Clamp(y, 64, this.viewH - 64);
      const txt = this.add.text(clampedX, clampedY, text, {
        fontFamily: "ChakraPetch, sans-serif",
        fontSize: this.viewH < 460 ? "14px" : "17px",
        fontStyle: "bold",
        color,
        stroke: "#052027",
        strokeThickness: 4
      }).setOrigin(0.5, 0.5).setDepth(30);
      this.tweens.add({
        targets: txt,
        y: clampedY - 34,
        alpha: 0,
        duration: 780,
        ease: "Cubic.easeOut",
        onComplete: () => txt.destroy()
      });
    }
    renderDynamicLayers() {
      this.drawConveyors();
      this.drawAcidZones();
      this.drawItemOverlays();
      this.drawSortingArm();
      this.drawParticlesAndVignette();
    }
    drawConveyors() {
      const g = this.trackGfx;
      g.clear();
      const trackW = this.beltRight - this.beltLeft;
      const halfH = this.laneHeight * 0.44;
      for (let lane = 0; lane < 3; lane++) {
        const y = this.laneYs[lane];
        g.fillStyle(734272, 0.86);
        g.fillRoundedRect(this.beltLeft - 6, y - halfH - 5, trackW + 12, halfH * 2 + 10, 14);
        g.fillStyle(1461338, 0.92);
        g.fillRoundedRect(this.beltLeft, y - halfH, trackW, halfH * 2, 10);
        g.lineStyle(2.5, this.fastingActive ? 11009853 : 5957848, 0.85);
        g.strokeRoundedRect(this.beltLeft, y - halfH, trackW, halfH * 2, 10);
        g.lineStyle(2.5, this.fastingActive ? 11009853 : 4911816, 0.34);
        const step = 44;
        for (let cx = this.beltLeft + this.beltOffset % step; cx < this.beltRight - 14; cx += step) {
          g.beginPath();
          g.moveTo(cx - 8, y - halfH * 0.52);
          g.lineTo(cx + 6, y);
          g.lineTo(cx - 8, y + halfH * 0.52);
          g.strokePath();
        }
        g.fillStyle(932422, 1);
        g.fillRoundedRect(this.beltLeft - 14, y - halfH - 4, 22, halfH * 2 + 8, 6);
        g.lineStyle(2, 5036031, 0.9);
        g.strokeRoundedRect(this.beltLeft - 14, y - halfH - 4, 22, halfH * 2 + 8, 6);
        g.fillStyle(872265, 0.95);
        g.fillRoundedRect(this.beltRight - 10, y - halfH - 6, 22, halfH * 2 + 12, 8);
        g.lineStyle(3, 4911816, 0.95);
        g.strokeRoundedRect(this.beltRight - 10, y - halfH - 6, 22, halfH * 2 + 12, 8);
      }
      const railY = this.laneYs[0] - this.laneHeight * 0.78;
      g.fillStyle(865858, 0.9);
      g.fillRoundedRect(this.beltLeft, railY - 4, trackW, 8, 4);
      g.lineStyle(1.5, 5036031, 0.7);
      g.strokeRoundedRect(this.beltLeft, railY - 4, trackW, 8, 4);
    }
    drawAcidZones() {
      for (const z of this.acidZones) {
        const g = z.gfx;
        g.clear();
        const fade = Math.min(1, z.remaining / 1.2);
        const pulse = 1 + Math.sin(z.phase) * 0.05;
        const r = z.radius * pulse;
        g.fillStyle(9830187, 0.24 * fade);
        g.fillCircle(z.x, z.y, r);
        g.fillStyle(13172567, 0.22 * fade);
        g.fillCircle(z.x - r * 0.18, z.y + r * 0.1, r * 0.62);
        g.lineStyle(3, 11009853, 0.85 * fade);
        g.strokeCircle(z.x, z.y, r);
        for (let b = 0; b < 4; b++) {
          const ang = z.phase * 0.7 + b * 1.57;
          const bx = z.x + Math.cos(ang) * r * 0.48;
          const by = z.y + Math.sin(ang * 1.3) * r * 0.36;
          g.fillStyle(15269785, 0.7 * fade);
          g.fillCircle(bx, by, 3.5 + b % 2 * 2);
        }
      }
    }
    drawItemOverlays() {
      for (const it of this.items) {
        const g = it.overlayGfx;
        g.clear();
        if (it.state === "bagged") {
          const rad = this.laneHeight * (it.kind === "toxic_clump" ? 0.62 : 0.48) * (1 - it.bagProgress * 0.25);
          g.fillStyle(4911816, 0.32);
          g.fillCircle(it.x, it.y, rad);
          g.lineStyle(3, 11010032, 0.95);
          g.strokeCircle(it.x, it.y, rad);
          g.lineStyle(3, 16777215, 0.75);
          g.beginPath();
          g.arc(it.x, it.y, rad * 0.72, -Math.PI * 0.78, -Math.PI * 0.32);
          g.strokePath();
          continue;
        }
        if (it.kind === "toxic_clump") {
          const rad = this.laneHeight * 0.56;
          for (let t = 0; t < it.tagCount; t++) {
            const r = rad + t * 5;
            g.fillStyle(4911816, 0.16);
            g.fillCircle(it.x, it.y, r);
            g.lineStyle(2.5, 4911816, 0.88);
            g.strokeCircle(it.x, it.y, r);
          }
          for (let p = 0; p < it.tagsNeeded; p++) {
            const px = it.x + (p - 1) * 14;
            const py = it.y - rad - 10;
            g.fillStyle(p < it.tagCount ? 4911816 : 1456194, 0.95);
            g.fillCircle(px, py, 4.5);
            g.lineStyle(1.5, 16777215, 0.85);
            g.strokeCircle(px, py, 4.5);
          }
        }
        if (it.kind === "viral_intruder" && !it.quarantined) {
          if (it.glitchFlash > 0) {
            const r = this.laneHeight * 0.44;
            g.lineStyle(2.5, 15750855, 0.78);
            g.strokeCircle(it.x, it.y, r);
            g.lineStyle(1.5, 5036031, 0.7);
            g.strokeCircle(it.x + 3, it.y - 2, r * 0.86);
          }
          if (this.upgrades.scanner >= 1) {
            const alpha = this.upgrades.scanner >= 2 ? 0.52 : 0.26;
            g.lineStyle(2, 15750855, alpha);
            g.strokeCircle(it.x, it.y, this.laneHeight * 0.48);
          }
        }
        if (it.quarantined) {
          const r = this.laneHeight * 0.52;
          g.fillStyle(5036031, 0.24);
          g.fillCircle(it.x, it.y, r);
          g.lineStyle(3, 5036031, 0.95);
          g.beginPath();
          for (let s = 0; s <= 6; s++) {
            const a = s * Math.PI / 3 + this.elapsedSec * 0.6;
            const vx = it.x + Math.cos(a) * r;
            const vy = it.y + Math.sin(a) * r;
            if (s === 0) g.moveTo(vx, vy);
            else g.lineTo(vx, vy);
          }
          g.strokePath();
        }
      }
    }
    drawSortingArm() {
      const g = this.armGfx;
      g.clear();
      const railY = this.laneYs[0] - this.laneHeight * 0.78;
      const toolColor = this.activeTool === "tag" ? 4911816 : this.activeTool === "shield" ? 5036031 : 15750855;
      g.fillStyle(15662329, 1);
      g.fillRoundedRect(this.arm.x - 18, railY - 10, 36, 20, 6);
      g.lineStyle(2.5, toolColor, 1);
      g.strokeRoundedRect(this.arm.x - 18, railY - 10, 36, 20, 6);
      g.fillStyle(toolColor, 1);
      g.fillCircle(this.arm.x, railY, 5);
      if (this.arm.reachProgress > 0.02) {
        const tipX = import_phaser.default.Math.Linear(this.arm.x, this.arm.reachX, this.arm.reachProgress);
        const tipY = import_phaser.default.Math.Linear(railY + 8, this.arm.reachY, this.arm.reachProgress);
        g.lineStyle(6, 799808, 0.9);
        g.lineBetween(this.arm.x, railY + 6, tipX, tipY);
        g.lineStyle(3, toolColor, 0.95);
        g.lineBetween(this.arm.x, railY + 6, tipX, tipY);
        g.fillStyle(toolColor, 0.95);
        g.fillCircle(tipX, tipY, 7);
      }
      if (this.arm.beamAlpha > 0.05) {
        g.lineStyle(4, this.arm.beamColor, this.arm.beamAlpha * 0.75);
        g.lineBetween(this.arm.x, railY + 8, this.arm.beamToX, this.arm.beamToY);
      }
    }
    drawParticlesAndVignette() {
      const g = this.fxGfx;
      g.clear();
      for (const p of this.particles) {
        const a = Math.max(0, p.life / p.maxLife);
        g.fillStyle(p.color, a);
        g.fillCircle(p.x, p.y, p.size * a);
      }
      const v = this.fastingVignette;
      v.clear();
      if (this.fastingActive && this.screen === "playing") {
        const pulse = 0.28 + Math.sin(this.elapsedSec * 6) * 0.12;
        v.lineStyle(10, 11009853, pulse);
        v.strokeRect(5, 5, this.viewW - 10, this.viewH - 10);
      }
    }
    emitHud() {
      if (!this.callbacks) return;
      this.callbacks.onHudUpdate({
        screen: this.screen,
        score: this.score,
        bestScore: this.bestScore,
        efficiency: this.efficiency,
        aminoAcids: this.aminoAcids,
        wave: this.wave,
        activeTool: this.activeTool,
        fastingActive: this.fastingActive,
        fastingRemaining: this.fastingActive ? this.fastingTimer : 0,
        recycledCount: this.recycledCount,
        virusesNeutralized: this.virusesNeutralized,
        upgrades: { ...this.upgrades }
      });
    }
  };

  // src/main.ts
  async function bootstrap() {
    try {
      await Promise.race([
        document.fonts.ready,
        new Promise((resolve) => setTimeout(resolve, 600))
      ]);
    } catch {
    }
    const savedBest = await loadState("autophagy_best_score", 0);
    let bestScore = Number.isFinite(savedBest) ? Math.max(0, savedBest) : 0;
    const audio = new FactoryAudio();
    void audio.preload();
    const scene = new FactoryScene();
    const ui = new FactoryUI({
      onStart: () => scene.startNewShift(),
      onReplay: () => scene.startNewShift(),
      onSelectTool: (tool) => scene.setTool(tool),
      onBuyUpgrade: (id) => scene.buyUpgrade(id),
      onToggleMute: () => audio.toggleMute()
    });
    ui.setMuteIcon(audio.isMuted());
    scene.configure(
      audio,
      {
        onHudUpdate: (snap) => {
          ui.update(snap);
        },
        onBestScore: (newBest) => {
          if (newBest > bestScore) {
            bestScore = newBest;
            void saveState("autophagy_best_score", bestScore);
          }
        }
      },
      bestScore
    );
    registerAutoSave(() => ({ autophagy_best_score: bestScore }), {
      intervalMs: 12e3
    });
    const game = new import_phaser2.default.Game({
      type: import_phaser2.default.AUTO,
      parent: "game-root",
      width: window.innerWidth,
      height: window.innerHeight,
      backgroundColor: "#07222b",
      scale: {
        mode: import_phaser2.default.Scale.RESIZE,
        autoCenter: import_phaser2.default.Scale.NO_CENTER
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
    window.game = {
      get state() {
        return scene.getDebugState();
      },
      sim(seconds) {
        scene.stepSim(seconds);
      },
      pause() {
        scene.setPaused(true);
      },
      resume() {
        scene.setPaused(false);
      },
      setTool(tool) {
        scene.setTool(tool);
      },
      startGame() {
        scene.startNewShift();
      }
    };
  }
  void bootstrap();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLWt6SzJJNy9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uL3NyYy9tYWluLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0udHMiLCAiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpby50cyIsICIuLi9zcmMvYXVkaW8udHMiLCAiLi4vc3JjL2dhbWVTY2VuZS50cyIsICIuLi9zcmMvdWkudHMiXSwKICAic291cmNlc0NvbnRlbnQiOiBbIm1vZHVsZS5leHBvcnRzID0gZ2xvYmFsVGhpcy5QaGFzZXI7XG4iLCAiaW1wb3J0IFBoYXNlciBmcm9tICdwaGFzZXInO1xuaW1wb3J0IHsgbG9hZFN0YXRlLCBzYXZlU3RhdGUsIHJlZ2lzdGVyQXV0b1NhdmUgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcbmltcG9ydCB7IEZhY3RvcnlBdWRpbyB9IGZyb20gJy4vYXVkaW8nO1xuaW1wb3J0IHsgRmFjdG9yeVNjZW5lIH0gZnJvbSAnLi9nYW1lU2NlbmUnO1xuaW1wb3J0IHsgRmFjdG9yeVVJIH0gZnJvbSAnLi91aSc7XG5pbXBvcnQgdHlwZSB7IFRvb2xUeXBlLCBVcGdyYWRlSWQgfSBmcm9tICcuL3R5cGVzJztcblxuYXN5bmMgZnVuY3Rpb24gYm9vdHN0cmFwKCk6IFByb21pc2U8dm9pZD4ge1xuICAvLyBXYWl0IGJyaWVmbHkgZm9yIG9mZmxpbmUgT0ZMIGZvbnRzIHNvIENhbnZhcyB0ZXh0IHVzZXMgQ2hha3JhUGV0Y2ggY2xlYW5seVxuICB0cnkge1xuICAgIGF3YWl0IFByb21pc2UucmFjZShbXG4gICAgICBkb2N1bWVudC5mb250cy5yZWFkeSxcbiAgICAgIG5ldyBQcm9taXNlKChyZXNvbHZlKSA9PiBzZXRUaW1lb3V0KHJlc29sdmUsIDYwMCkpLFxuICAgIF0pO1xuICB9IGNhdGNoIHtcbiAgICAvLyBDb250aW51ZSBldmVuIGlmIGRvY3VtZW50LmZvbnRzIGlzIHVuYXZhaWxhYmxlXG4gIH1cblxuICBjb25zdCBzYXZlZEJlc3QgPSBhd2FpdCBsb2FkU3RhdGU8bnVtYmVyPignYXV0b3BoYWd5X2Jlc3Rfc2NvcmUnLCAwKTtcbiAgbGV0IGJlc3RTY29yZSA9IE51bWJlci5pc0Zpbml0ZShzYXZlZEJlc3QpID8gTWF0aC5tYXgoMCwgc2F2ZWRCZXN0KSA6IDA7XG5cbiAgY29uc3QgYXVkaW8gPSBuZXcgRmFjdG9yeUF1ZGlvKCk7XG4gIHZvaWQgYXVkaW8ucHJlbG9hZCgpO1xuXG4gIGNvbnN0IHNjZW5lID0gbmV3IEZhY3RvcnlTY2VuZSgpO1xuXG4gIGNvbnN0IHVpID0gbmV3IEZhY3RvcnlVSSh7XG4gICAgb25TdGFydDogKCkgPT4gc2NlbmUuc3RhcnROZXdTaGlmdCgpLFxuICAgIG9uUmVwbGF5OiAoKSA9PiBzY2VuZS5zdGFydE5ld1NoaWZ0KCksXG4gICAgb25TZWxlY3RUb29sOiAodG9vbDogVG9vbFR5cGUpID0+IHNjZW5lLnNldFRvb2wodG9vbCksXG4gICAgb25CdXlVcGdyYWRlOiAoaWQ6IFVwZ3JhZGVJZCkgPT4gc2NlbmUuYnV5VXBncmFkZShpZCksXG4gICAgb25Ub2dnbGVNdXRlOiAoKSA9PiBhdWRpby50b2dnbGVNdXRlKCksXG4gIH0pO1xuXG4gIHVpLnNldE11dGVJY29uKGF1ZGlvLmlzTXV0ZWQoKSk7XG5cbiAgc2NlbmUuY29uZmlndXJlKFxuICAgIGF1ZGlvLFxuICAgIHtcbiAgICAgIG9uSHVkVXBkYXRlOiAoc25hcCkgPT4ge1xuICAgICAgICB1aS51cGRhdGUoc25hcCk7XG4gICAgICB9LFxuICAgICAgb25CZXN0U2NvcmU6IChuZXdCZXN0KSA9PiB7XG4gICAgICAgIGlmIChuZXdCZXN0ID4gYmVzdFNjb3JlKSB7XG4gICAgICAgICAgYmVzdFNjb3JlID0gbmV3QmVzdDtcbiAgICAgICAgICB2b2lkIHNhdmVTdGF0ZSgnYXV0b3BoYWd5X2Jlc3Rfc2NvcmUnLCBiZXN0U2NvcmUpO1xuICAgICAgICB9XG4gICAgICB9LFxuICAgIH0sXG4gICAgYmVzdFNjb3JlLFxuICApO1xuXG4gIHJlZ2lzdGVyQXV0b1NhdmUoKCkgPT4gKHsgYXV0b3BoYWd5X2Jlc3Rfc2NvcmU6IGJlc3RTY29yZSB9KSwge1xuICAgIGludGVydmFsTXM6IDEyMDAwLFxuICB9KTtcblxuICBjb25zdCBnYW1lID0gbmV3IFBoYXNlci5HYW1lKHtcbiAgICB0eXBlOiBQaGFzZXIuQVVUTyxcbiAgICBwYXJlbnQ6ICdnYW1lLXJvb3QnLFxuICAgIHdpZHRoOiB3aW5kb3cuaW5uZXJXaWR0aCxcbiAgICBoZWlnaHQ6IHdpbmRvdy5pbm5lckhlaWdodCxcbiAgICBiYWNrZ3JvdW5kQ29sb3I6ICcjMDcyMjJiJyxcbiAgICBzY2FsZToge1xuICAgICAgbW9kZTogUGhhc2VyLlNjYWxlLlJFU0laRSxcbiAgICAgIGF1dG9DZW50ZXI6IFBoYXNlci5TY2FsZS5OT19DRU5URVIsXG4gICAgfSxcbiAgICByZW5kZXI6IHtcbiAgICAgIGFudGlhbGlhczogdHJ1ZSxcbiAgICAgIG1pcG1hcEZpbHRlcjogJ0xJTkVBUl9NSVBNQVBfTElORUFSJyxcbiAgICB9LFxuICAgIHNjZW5lOiBbc2NlbmVdLFxuICB9KTtcblxuICAvLyBIYW5kbGUgV2ViR0wgY29udGV4dCBsb3NzIGdyYWNlZnVsbHlcbiAgZ2FtZS5ldmVudHMub25jZSgncmVhZHknLCAoKSA9PiB7XG4gICAgY29uc3QgY2FudmFzID0gZ2FtZS5jYW52YXM7XG4gICAgaWYgKGNhbnZhcykge1xuICAgICAgY2FudmFzLmFkZEV2ZW50TGlzdGVuZXIoJ3dlYmdsY29udGV4dGxvc3QnLCAoZXYpID0+IHtcbiAgICAgICAgZXYucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgc2NlbmUuc2V0UGF1c2VkKHRydWUpO1xuICAgICAgfSk7XG4gICAgICBjYW52YXMuYWRkRXZlbnRMaXN0ZW5lcignd2ViZ2xjb250ZXh0cmVzdG9yZWQnLCAoKSA9PiB7XG4gICAgICAgIHNjZW5lLnNldFBhdXNlZChmYWxzZSk7XG4gICAgICB9KTtcbiAgICB9XG4gIH0pO1xuXG4gIC8vIERldGVybWluaXN0aWMgd2luZG93LmdhbWUgaGFuZGxlIGZvciBwbGF5dGVzdGluZyAmIHN0YXRlIGluc3BlY3Rpb25cbiAgd2luZG93LmdhbWUgPSB7XG4gICAgZ2V0IHN0YXRlKCkge1xuICAgICAgcmV0dXJuIHNjZW5lLmdldERlYnVnU3RhdGUoKTtcbiAgICB9LFxuICAgIHNpbShzZWNvbmRzOiBudW1iZXIpIHtcbiAgICAgIHNjZW5lLnN0ZXBTaW0oc2Vjb25kcyk7XG4gICAgfSxcbiAgICBwYXVzZSgpIHtcbiAgICAgIHNjZW5lLnNldFBhdXNlZCh0cnVlKTtcbiAgICB9LFxuICAgIHJlc3VtZSgpIHtcbiAgICAgIHNjZW5lLnNldFBhdXNlZChmYWxzZSk7XG4gICAgfSxcbiAgICBzZXRUb29sKHRvb2w6IFRvb2xUeXBlKSB7XG4gICAgICBzY2VuZS5zZXRUb29sKHRvb2wpO1xuICAgIH0sXG4gICAgc3RhcnRHYW1lKCkge1xuICAgICAgc2NlbmUuc3RhcnROZXdTaGlmdCgpO1xuICAgIH0sXG4gIH07XG59XG5cbnZvaWQgYm9vdHN0cmFwKCk7XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IFBsYXRmb3JtIHN0b3JhZ2UsIGF1dG8tc2F2ZSwgYW5kIHRvdWNoLWdhbWVwYWQgaGVscGVycyBmb3JcbiAqIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIFdyYXBzIGB3aW5kb3cucGlsbG93Zm9ydD8uc3RvcmFnZWAgKHdpdGggYSBzYWZlIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrIGZvclxuICogbG9jYWwgcGxheXRlc3RzIGFuZCBzdGFuZGFsb25lIHByZXZpZXdzKSBhbmQgYHdpbmRvdy5waWxsb3dmb3J0Py5nYW1lcGFkYFxuICogc28gZ2FtZXMgZG8gbm90IG5lZWQgdG8gcmUtaW1wbGVtZW50IHBlcnNpc3RlbmNlIHBsdW1iaW5nIG9yIHJlYWQgU0RLIGAuZC50c2BcbiAqIGZpbGVzIG9uIGV2ZXJ5IGJ1aWxkLlxuICovXG5cbi8qKiBBIHRvdWNoLWdhbWVwYWQgYnV0dG9uIHNwZWMgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCB0eXBlIEdhbWVwYWRCdXR0b24gPSB0cnVlIHwgc3RyaW5nIHwge2xhYmVsOiBzdHJpbmc7IGtleTogc3RyaW5nfTtcblxuLyoqIFRvdWNoLWdhbWVwYWQgY29udHJvbCBsYXlvdXQgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgR2FtZXBhZENvbnRyb2xzIHtcbiAgZHBhZD86IHRydWUgfCAnYXJyb3dzJyB8ICd3YXNkJztcbiAgYT86IEdhbWVwYWRCdXR0b247XG4gIGI/OiBHYW1lcGFkQnV0dG9uO1xuICB4PzogR2FtZXBhZEJ1dHRvbjtcbiAgeT86IEdhbWVwYWRCdXR0b247XG4gIGxvb2s/OiAoZHg6IG51bWJlciwgZHk6IG51bWJlcikgPT4gdm9pZDtcbiAgem9vbT86IHRydWU7XG59XG5cbi8qKiBPcHRpb25zIGZvciByZWdpc3RlckF1dG9TYXZlKCksIG1hdGNoaW5nIGBwaWxsb3dmb3J0L3N0b3JhZ2UuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1dG9TYXZlT3B0aW9ucyB7XG4gIC8qKiBQZXJpb2RpYyBzYXZlIGludGVydmFsIGluIG1zIChkZWZhdWx0IDEwMDAwLCBtaW4gMTAwMDsgMCBkaXNhYmxlcykuICovXG4gIGludGVydmFsTXM/OiBudW1iZXI7XG4gIC8qKiBXaGVuIHNldCwgcGVyc2lzdHMgdGhlIGNhbGxiYWNrJ3MgcmV0dXJuIHZhbHVlIHVuZGVyIHRoaXMgc2luZ2xlIGtleS4gKi9cbiAga2V5Pzogc3RyaW5nO1xufVxuXG4vKiogQ2FsbGJhY2sgcGFzc2VkIHRvIHJlZ2lzdGVyQXV0b1NhdmUoKS4gKi9cbmV4cG9ydCB0eXBlIEF1dG9TYXZlQ2FsbGJhY2sgPSAoXG4gIHJlYXNvbjogc3RyaW5nLFxuKSA9PlxuICB8IFJlY29yZDxzdHJpbmcsIHVua25vd24+XG4gIHwgdW5rbm93blxuICB8IHZvaWRcbiAgfCBQcm9taXNlPFJlY29yZDxzdHJpbmcsIHVua25vd24+IHwgdW5rbm93biB8IHZvaWQ+O1xuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydFN0b3JhZ2Uge1xuICBnZXQ8VCA9IHVua25vd24+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU/OiBUKTogUHJvbWlzZTxUIHwgbnVsbD47XG4gIHNldDxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+O1xuICBkZWxldGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+O1xuICBvbkF1dG9TYXZlKGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLCBvcHRpb25zPzogQXV0b1NhdmVPcHRpb25zKTogKCkgPT4gdm9pZDtcbn1cblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRHbG9iYWwge1xuICBzdG9yYWdlPzogUGlsbG93Zm9ydFN0b3JhZ2U7XG4gIGdhbWVwYWQ/OiB7XG4gICAgc2V0Q29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkO1xuICB9O1xufVxuXG4vKipcbiAqIE1heCB0aW1lIChtcykgdG8gd2FpdCBmb3IgdGhlIHBhcmVudC1mcmFtZSBzdG9yYWdlIGJyaWRnZSBiZWZvcmUgZmFsbGluZyBiYWNrXG4gKiB0byBgbG9jYWxTdG9yYWdlYC4gUHJldmVudHMgMTVzIGZyZWV6ZXMgd2hlbiBhIGdhbWUgaXMgZW1iZWRkZWQgaW4gYW4gaWZyYW1lXG4gKiB3aXRob3V0IFBpbGxvd2ZvcnQncyBzdG9yYWdlIGhvc3QgKGUuZy4gWmlwbGluZSBTeFMgb3IgQ3Jvd2RQaXgpLlxuICovXG5jb25zdCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyA9IDIwMDA7XG5cbi8qKiBTdG9yYWdlIGluc3RhbmNlcyB0aGF0IHRpbWVkIG91dCB3aXRoIG5vIGhvc3QgcmVzcG9uZGVyIChjaXJjdWl0IGJyZWFrZXIpLiAqL1xuY29uc3QgdGltZWRPdXRTdG9yYWdlcyA9IG5ldyBXZWFrU2V0PFBpbGxvd2ZvcnRTdG9yYWdlPigpO1xuXG5mdW5jdGlvbiBnZXRQaWxsb3dmb3J0KCk6IFBpbGxvd2ZvcnRHbG9iYWwgfCB1bmRlZmluZWQge1xuICByZXR1cm4gKGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfSkucGlsbG93Zm9ydDtcbn1cblxuZnVuY3Rpb24gY2FsbEhvc3RTdG9yYWdlPFQ+KFxuICBzdG9yYWdlOiBQaWxsb3dmb3J0U3RvcmFnZSxcbiAgZm46ICgpID0+IFByb21pc2U8VD4sXG4pOiBQcm9taXNlPFQ+IHtcbiAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIFByb21pc2UucmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgfVxuICByZXR1cm4gbmV3IFByb21pc2U8VD4oKHJlc29sdmUsIHJlamVjdCkgPT4ge1xuICAgIGxldCBzZXR0bGVkID0gZmFsc2U7XG4gICAgY29uc3QgdGltZXIgPSBzZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgIGlmIChzZXR0bGVkKSByZXR1cm47XG4gICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgIHRpbWVkT3V0U3RvcmFnZXMuYWRkKHN0b3JhZ2UpO1xuICAgICAgY29uc29sZS53YXJuKFxuICAgICAgICAnW3dlYi1raXRdIGhvc3Qgc3RvcmFnZSB0aW1lZCBvdXQ7IGZhbGxpbmcgYmFjayB0byBsb2NhbFN0b3JhZ2UgZm9yIHRoaXMgc2Vzc2lvbi4nLFxuICAgICAgKTtcbiAgICAgIHJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gICAgfSwgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMpO1xuXG4gICAgUHJvbWlzZS5yZXNvbHZlKClcbiAgICAgIC50aGVuKGZuKVxuICAgICAgLnRoZW4oXG4gICAgICAgICh2YWx1ZSkgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlc29sdmUodmFsdWUpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICAgKGVycikgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlamVjdChlcnIpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICk7XG4gIH0pO1xufVxuXG5mdW5jdGlvbiByZWFkTG9jYWxTdG9yYWdlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBUIHtcbiAgdHJ5IHtcbiAgICBjb25zdCByYXcgPSBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uZ2V0SXRlbShrZXkpO1xuICAgIGlmIChyYXcgPT09IG51bGwgfHwgcmF3ID09PSB1bmRlZmluZWQpIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gICAgcmV0dXJuIEpTT04ucGFyc2UocmF3KSBhcyBUO1xuICB9IGNhdGNoIHtcbiAgICByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICB9XG59XG5cbmZ1bmN0aW9uIHdyaXRlTG9jYWxTdG9yYWdlKGtleTogc3RyaW5nLCB2YWx1ZTogdW5rbm93bik6IHZvaWQge1xuICB0cnkge1xuICAgIGlmICh2YWx1ZSA9PT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCBzZXJpYWxpemVkID0gSlNPTi5zdHJpbmdpZnkodmFsdWUpO1xuICAgIGlmIChzZXJpYWxpemVkICE9PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5zZXRJdGVtKGtleSwgc2VyaWFsaXplZCk7XG4gICAgfVxuICB9IGNhdGNoIHtcbiAgICAvLyBPcGFxdWUgYmxvYjogaWZyYW1lcyBhbmQgcXVvdGEgZXJyb3JzIHRocm93OyBpZ25vcmUgc2FmZWx5LlxuICB9XG59XG5cbi8qKlxuICogUmVhZHMgcGVyc2lzdGVkIEpTT04gZm9yIGBrZXlgLCBmYWxsaW5nIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAgYW5kIHRoZW5cbiAqIGBkZWZhdWx0VmFsdWVgIHdoZW4gbWlzc2luZyBvciB1bnJlYWRhYmxlLlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gbG9hZFN0YXRlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmdldCkge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCB2YWx1ZSA9IGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PlxuICAgICAgICBzdG9yYWdlLmdldDxUPihrZXksIGRlZmF1bHRWYWx1ZSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHZhbHVlID09PSBudWxsIHx8IHZhbHVlID09PSB1bmRlZmluZWQgPyBkZWZhdWx0VmFsdWUgOiB2YWx1ZTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHJldHVybiByZWFkTG9jYWxTdG9yYWdlKGtleSwgZGVmYXVsdFZhbHVlKTtcbn1cblxuLyoqXG4gKiBQZXJzaXN0cyBKU09OLXNlcmlhbGl6YWJsZSBgdmFsdWVgIHVuZGVyIGBrZXlgIHZpYSBwbGF0Zm9ybSBzdG9yYWdlLCBmYWxsaW5nXG4gKiBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgLiBOZXZlciB0aHJvd3Mgb24gc3RvcmFnZSB1bmF2YWlsYWJpbGl0eS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHNhdmVTdGF0ZTxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LnNldCkge1xuICAgIHRyeSB7XG4gICAgICByZXR1cm4gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2Uuc2V0KGtleSwgdmFsdWUpKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHdyaXRlTG9jYWxTdG9yYWdlKGtleSwgdmFsdWUpO1xuICByZXR1cm4gdmFsdWU7XG59XG5cbi8qKiBEZWxldGVzIGBrZXlgIGZyb20gcGxhdGZvcm0gc3RvcmFnZSAob3IgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2spLiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGRlbGV0ZVN0YXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5kZWxldGUpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2UuZGVsZXRlKGtleSkpO1xuICAgICAgcmV0dXJuO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgdHJ5IHtcbiAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaW4gb3BhcXVlIGlmcmFtZXMuXG4gIH1cbn1cblxuZnVuY3Rpb24gbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogdm9pZCB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICB3cml0ZUxvY2FsU3RvcmFnZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgZm9yIChjb25zdCBbaywgdl0gb2YgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPikpIHtcbiAgICAgIGlmICh2ICE9PSB1bmRlZmluZWQpIHdyaXRlTG9jYWxTdG9yYWdlKGssIHYpO1xuICAgIH1cbiAgfVxufVxuXG5hc3luYyBmdW5jdGlvbiBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IFByb21pc2U8dm9pZD4ge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgYXdhaXQgc2F2ZVN0YXRlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pXG4gICAgICAgIC5maWx0ZXIoKFssIHZdKSA9PiB2ICE9PSB1bmRlZmluZWQpXG4gICAgICAgIC5tYXAoKFtrLCB2XSkgPT4gc2F2ZVN0YXRlKGssIHYpKSxcbiAgICApO1xuICB9XG59XG5cbi8qKlxuICogUmVnaXN0ZXJzIGFuIGF1dG8tc2F2ZSBjYWxsYmFjayB1c2luZyBgcGlsbG93Zm9ydC5zdG9yYWdlLm9uQXV0b1NhdmVgIHdoZW5cbiAqIGF2YWlsYWJsZSwgb3IgZmFsbHMgYmFjayB0byBgdmlzaWJpbGl0eWNoYW5nZWAsIGBwYWdlaGlkZWAsIGFuZCBhIHBlcmlvZGljXG4gKiB0aW1lciB3cml0aW5nIHRocm91Z2ggYHNhdmVTdGF0ZWAuIFJldHVybnMgYHVuc3Vic2NyaWJlKClgLlxuICovXG5leHBvcnQgZnVuY3Rpb24gcmVnaXN0ZXJBdXRvU2F2ZShcbiAgY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyA9IHt9LFxuKTogKCkgPT4gdm9pZCB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5vbkF1dG9TYXZlICYmICF0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBzdG9yYWdlLm9uQXV0b1NhdmUoYXN5bmMgKHJlYXNvbikgPT4ge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgICAgICByZXR1cm4gdW5kZWZpbmVkO1xuICAgICAgfVxuICAgICAgLy8gTWlycm9yIHRvIGxvY2FsU3RvcmFnZSAoY2F1Z2h0IG5vLW9wIGluIHJlYWwgUGlsbG93Zm9ydCBnYW1lIGlmcmFtZXMpXG4gICAgICAvLyBzbyBob3N0bGVzcyBpZnJhbWVzIHN0aWxsIHBlcnNpc3QgaWYgbm8gZWFybGllciByZWFkIHRpbWVkIG91dCwgd2hpbGVcbiAgICAgIC8vIHJldHVybmluZyBgZGF0YWAgcHJlc2VydmVzIHN0b3JhZ2UuanMncyBzZXRCYXRjaCArIGZsdXNoSW1tZWRpYXRlLlxuICAgICAgbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShkYXRhLCBvcHRpb25zKTtcbiAgICAgIHJldHVybiBkYXRhO1xuICAgIH0sIG9wdGlvbnMpO1xuICB9XG5cbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGNvbnN0IHJ1biA9IGFzeW5jIChyZWFzb246IHN0cmluZykgPT4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIHRyeSB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICB9IGNhdGNoIChlcnJvcikge1xuICAgICAgY29uc29sZS5lcnJvcignW3dlYi1raXRdIGF1dG8tc2F2ZTonLCBlcnJvcik7XG4gICAgfVxuICB9O1xuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCBsaXN0ZW5lck9wdHMgPSB7c2lnbmFsOiBhYm9ydC5zaWduYWx9O1xuICBjb25zdCBkb2MgPSAoZ2xvYmFsVGhpcyBhcyB7ZG9jdW1lbnQ/OiBEb2N1bWVudH0pLmRvY3VtZW50O1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBkb2M/LmFkZEV2ZW50TGlzdGVuZXIoXG4gICAgJ3Zpc2liaWxpdHljaGFuZ2UnLFxuICAgICgpID0+IHtcbiAgICAgIGlmIChkb2M/LnZpc2liaWxpdHlTdGF0ZSA9PT0gJ2hpZGRlbicpIHZvaWQgcnVuKCd2aXNpYmlsaXR5Y2hhbmdlJyk7XG4gICAgfSxcbiAgICBsaXN0ZW5lck9wdHMsXG4gICk7XG4gIHdpbj8uYWRkRXZlbnRMaXN0ZW5lcigncGFnZWhpZGUnLCAoKSA9PiB2b2lkIHJ1bigncGFnZWhpZGUnKSwgbGlzdGVuZXJPcHRzKTtcblxuICBjb25zdCByYXdJbnRlcnZhbCA9IG9wdGlvbnMuaW50ZXJ2YWxNcyA/PyAxMDAwMDtcbiAgbGV0IHRpbWVyOiBSZXR1cm5UeXBlPHR5cGVvZiBzZXRJbnRlcnZhbD4gfCBudWxsID0gbnVsbDtcbiAgaWYgKE51bWJlci5pc0Zpbml0ZShyYXdJbnRlcnZhbCkgJiYgcmF3SW50ZXJ2YWwgPiAwKSB7XG4gICAgY29uc3QgY2xhbXBlZE1zID0gTWF0aC5tYXgoMTAwMCwgcmF3SW50ZXJ2YWwpO1xuICAgIHRpbWVyID0gc2V0SW50ZXJ2YWwoKCkgPT4gdm9pZCBydW4oJ2ludGVydmFsJyksIGNsYW1wZWRNcyk7XG4gIH1cblxuICByZXR1cm4gKCkgPT4ge1xuICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICBhYm9ydC5hYm9ydCgpO1xuICAgIGlmICh0aW1lciAhPT0gbnVsbCkgY2xlYXJJbnRlcnZhbCh0aW1lcik7XG4gIH07XG59XG5cbi8qKlxuICogU2hvd3Mgb3IgdXBkYXRlcyB0b3VjaCBjb250cm9scyBvbiBwaG9uZXMsIG9yIGhpZGVzIHRoZW0gd2hlbiBgbnVsbGAuXG4gKiBTYWZlIG5vLW9wIHdoZW4gdGhlIHRvdWNoLWdhbWVwYWQgc2NyaXB0IGlzIG5vdCBsb2FkZWQuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBzZXRUb3VjaENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgKFxuICAgICAgZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9XG4gICAgKS5waWxsb3dmb3J0Py5nYW1lcGFkPy5zZXRDb250cm9scyhjb250cm9scyk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpZiB0b3VjaC1nYW1lcGFkIGhvc3Qgc2NyaXB0IGlzIHVuYXZhaWxhYmxlLlxuICB9XG59XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IEVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gcGx1bWJpbmcgZm9yIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIEhhbmRsZXMgZmlyc3QtZ2VzdHVyZSBBdWRpb0NvbnRleHQgdW5sb2NrLCBpZnJhbWUtc2FmZSBgZmV0Y2goc3RyaW5nKWAgYXVkaW9cbiAqIGxvYWRpbmcsIGxvb3BpbmcgQkdNIHdpdGggY3Jvc3NmYWRlL3N0b3AsIHJhdGUtbGltaXRlZCBvbmUtc2hvdCBTRlgsIHZvbHVtZVxuICogYnVzZXMsIGFuZCBvcHRpb25hbCBtdXRlIHBlcnNpc3RlbmNlLiBDb250YWlucyBubyBwcmVzZXQgc291bmRzOyBleHBvc2VzXG4gKiBgY29udGV4dGAgYW5kIGBzZnhHYWluYC9gYmdtR2FpbmAgc28gZ2FtZXMgd2l0aCBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocyBjYW5cbiAqIGNvbm5lY3QgaW50byB0aGUgc2FtZSB1bmxvY2tlZCwgbXV0ZS1hd2FyZSBidXMuXG4gKi9cblxuaW1wb3J0IHtsb2FkU3RhdGUsIHNhdmVTdGF0ZX0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5cbi8qKiBPcHRpb25zIGZvciBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb09wdGlvbnMge1xuICAvKiogSW5pdGlhbCBCR00gYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuNS4gKi9cbiAgYmdtVm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBTRlggYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuOC4gKi9cbiAgc2Z4Vm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBtdXRlIHN0YXRlIChvdmVycmlkZGVuIGlmIGBtdXRlU3RvcmFnZUtleWAgaGFzIGEgc2F2ZWQgdmFsdWUpLiAqL1xuICBtdXRlZD86IGJvb2xlYW47XG4gIC8qKiBXaGVuIHNldCwgbG9hZHMgYW5kIHBlcnNpc3RzIHRoZSBtdXRlIGJvb2xlYW4gdW5kZXIgdGhpcyBzdG9yYWdlIGtleS4gKi9cbiAgbXV0ZVN0b3JhZ2VLZXk/OiBzdHJpbmc7XG4gIC8qKiBEZWZhdWx0IG1pbmltdW0gbXMgYmV0d2VlbiBpZGVudGljYWwgU0ZYIHBsYXlzLiBEZWZhdWx0IDQwLiAqL1xuICBkZWZhdWx0U2Z4TWluR2FwTXM/OiBudW1iZXI7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHN1cHBseWluZyBhIGZha2UgQXVkaW9Db250ZXh0LiAqL1xuICBjcmVhdGVDb250ZXh0PzogKCkgPT4gQXVkaW9Db250ZXh0O1xuICAvKiogVGVzdCBob29rIGZvciB0aGUgbW9ub3RvbmljIGNsb2NrIChtcykuIERlZmF1bHRzIHRvIGBwZXJmb3JtYW5jZS5ub3dgLiAqL1xuICBub3c/OiAoKSA9PiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5QmdtKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEJnbVBsYXlPcHRpb25zIHtcbiAgbG9vcD86IGJvb2xlYW47XG4gIC8qKiBQZXItdHJhY2sgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBPcHRpb25hbCBmYWRlLWluL291dCBkdXJhdGlvbiBpbiBtcy4gRGVmYXVsdCAwLiAqL1xuICBmYWRlTXM/OiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5U2Z4KCkuICovXG5leHBvcnQgaW50ZXJmYWNlIFNmeFBsYXlPcHRpb25zIHtcbiAgLyoqIFBlci1wbGF5IGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogQmFzZSBwbGF5YmFjayByYXRlLiBEZWZhdWx0IDEuICovXG4gIHJhdGU/OiBudW1iZXI7XG4gIC8qKiBSYW5kb20gXHUwMEIxIHBsYXliYWNrIHJhdGUgc3ByZWFkIChlLmcuIDAuMDggXHUyMTkyIFtyYXRlLTAuMDgsIHJhdGUrMC4wOF0pLiAqL1xuICBqaXR0ZXI/OiBudW1iZXI7XG4gIC8qKiBNaW5pbXVtIG1zIGJldHdlZW4gcGxheXMgb2YgdGhlIHNhbWUga2V5LiBEZWZhdWx0cyB0byBgZGVmYXVsdFNmeE1pbkdhcE1zYC4gKi9cbiAgbWluR2FwTXM/OiBudW1iZXI7XG59XG5cbi8qKiBIYW5kbGUgcmV0dXJuZWQgYnkgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9NYW5hZ2VyIHtcbiAgLyoqIFVubG9ja2VkIEF1ZGlvQ29udGV4dCAobnVsbCBiZWZvcmUgZmlyc3QgdW5sb2NrIG9yIHdoZW4gdW5zdXBwb3J0ZWQpLiAqL1xuICByZWFkb25seSBjb250ZXh0OiBBdWRpb0NvbnRleHQgfCBudWxsO1xuICAvKiogQkdNIGdhaW4gYnVzIGZvciBjdXN0b20gcm91dGluZy4gKi9cbiAgcmVhZG9ubHkgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogU0ZYIGdhaW4gYnVzIGZvciBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocy4gKi9cbiAgcmVhZG9ubHkgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogTGF6aWx5IGNyZWF0ZXMgYW5kIHJlc3VtZXMgdGhlIEF1ZGlvQ29udGV4dDsgc2FmZSB0byBjYWxsIHJlcGVhdGVkbHkuICovXG4gIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+O1xuICAvKiogUHJlbG9hZHMgbmFtZWQgYXVkaW8gVVJMcyBpbiBwYXJhbGxlbDsgbmV2ZXIgcmVqZWN0cyBvbiBtaXNzaW5nIGZpbGVzLiAqL1xuICBsb2FkKFxuICAgIHRyYWNrczogUmVjb3JkPHN0cmluZywgc3RyaW5nIHwgVVJMPixcbiAgKTogUHJvbWlzZTx7bG9hZGVkOiBzdHJpbmdbXTsgZmFpbGVkOiBzdHJpbmdbXX0+O1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBsb29waW5nIEJHTS4gKi9cbiAgcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogQmdtUGxheU9wdGlvbnMpOiB2b2lkO1xuICAvKiogU3RvcHMgYWN0aXZlIEJHTSAod2l0aCBvcHRpb25hbCBmYWRlLW91dCBpbiBtcykuICovXG4gIHN0b3BCZ20oZmFkZU1zPzogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgYSBvbmUtc2hvdCBTRlguICovXG4gIHBsYXlTZngoa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IFNmeFBsYXlPcHRpb25zKTogdm9pZDtcbiAgc2V0TXV0ZWQobXV0ZWQ6IGJvb2xlYW4pOiB2b2lkO1xuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW47XG4gIGlzTXV0ZWQoKTogYm9vbGVhbjtcbiAgc2V0QmdtVm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgc2V0U2Z4Vm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFN0b3BzIGF1ZGlvLCByZW1vdmVzIGdlc3R1cmUgbGlzdGVuZXJzLCBhbmQgY2xvc2VzIHRoZSBBdWRpb0NvbnRleHQuICovXG4gIGRpc3Bvc2UoKTogdm9pZDtcbn1cblxuZnVuY3Rpb24gY2xhbXAwMSh2OiBudW1iZXIpOiBudW1iZXIge1xuICByZXR1cm4gTnVtYmVyLmlzRmluaXRlKHYpID8gTWF0aC5taW4oMSwgTWF0aC5tYXgoMCwgdikpIDogMDtcbn1cblxuYXN5bmMgZnVuY3Rpb24gcmVhZFNhdmVkTXV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8Ym9vbGVhbiB8IG51bGw+IHtcbiAgY29uc3QgdmFsID0gYXdhaXQgbG9hZFN0YXRlPGJvb2xlYW4gfCBudWxsPihrZXksIG51bGwpO1xuICByZXR1cm4gdHlwZW9mIHZhbCA9PT0gJ2Jvb2xlYW4nID8gdmFsIDogbnVsbDtcbn1cblxuZnVuY3Rpb24gd3JpdGVTYXZlZE11dGUoa2V5OiBzdHJpbmcsIG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gIHZvaWQgc2F2ZVN0YXRlKGtleSwgbXV0ZWQpO1xufVxuXG4vKiogQ3JlYXRlcyBhbiBlbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIG1hbmFnZXIgd2l0aCBhdXRvbWF0aWMgZ2VzdHVyZSB1bmxvY2suICovXG5leHBvcnQgZnVuY3Rpb24gY3JlYXRlQXVkaW8ob3B0aW9uczogQXVkaW9PcHRpb25zID0ge30pOiBBdWRpb01hbmFnZXIge1xuICBsZXQgYmdtVm9sdW1lID0gY2xhbXAwMShvcHRpb25zLmJnbVZvbHVtZSA/PyAwLjUpO1xuICBsZXQgc2Z4Vm9sdW1lID0gY2xhbXAwMShvcHRpb25zLnNmeFZvbHVtZSA/PyAwLjgpO1xuICBsZXQgbXV0ZWQgPSBCb29sZWFuKG9wdGlvbnMubXV0ZWQgPz8gZmFsc2UpO1xuICBjb25zdCBtdXRlU3RvcmFnZUtleSA9IG9wdGlvbnMubXV0ZVN0b3JhZ2VLZXk7XG4gIGNvbnN0IGRlZmF1bHRTZnhNaW5HYXBNcyA9IE1hdGgubWF4KDAsIG9wdGlvbnMuZGVmYXVsdFNmeE1pbkdhcE1zID8/IDQwKTtcbiAgY29uc3Qgbm93ID0gb3B0aW9ucy5ub3cgPz8gKCgpID0+IHBlcmZvcm1hbmNlLm5vdygpKTtcblxuICBsZXQgY3R4OiBBdWRpb0NvbnRleHQgfCBudWxsID0gbnVsbDtcbiAgbGV0IG1hc3RlckdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGxldCBtdXRlRXhwbGljaXRseVNldCA9IGZhbHNlO1xuXG4gIGNvbnN0IHJhd0J5dGVzID0gbmV3IE1hcDxzdHJpbmcsIEFycmF5QnVmZmVyPigpO1xuICBjb25zdCBkZWNvZGVkID0gbmV3IE1hcDxzdHJpbmcsIEF1ZGlvQnVmZmVyPigpO1xuICBjb25zdCBwZW5kaW5nTG9hZHMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTx2b2lkPj4oKTtcbiAgY29uc3QgcmVnaXN0ZXJlZEtleXMgPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgY29uc3QgcGVuZGluZ0RlY29kZXMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+PigpO1xuICBjb25zdCBsYXN0U2Z4QXQgPSBuZXcgTWFwPHN0cmluZywgbnVtYmVyPigpO1xuXG4gIGxldCBjdXJyZW50QmdtOiB7XG4gICAga2V5OiBzdHJpbmc7XG4gICAgc291cmNlOiBBdWRpb0J1ZmZlclNvdXJjZU5vZGU7XG4gICAgZ2FpbjogR2Fpbk5vZGU7XG4gIH0gfCBudWxsID0gbnVsbDtcbiAgbGV0IHBlbmRpbmdCZ206IHtrZXk6IHN0cmluZzsgb3B0czogQmdtUGxheU9wdGlvbnN9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBsb2FkaW5nQmdtS2V5OiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdlbmVyYXRpb24gPSAwO1xuXG4gIGlmIChtdXRlU3RvcmFnZUtleSkge1xuICAgIHZvaWQgcmVhZFNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSkudGhlbigoc2F2ZWQpID0+IHtcbiAgICAgIGlmICghZGlzcG9zZWQgJiYgIW11dGVFeHBsaWNpdGx5U2V0ICYmIHNhdmVkICE9PSBudWxsKSB7XG4gICAgICAgIG11dGVkID0gc2F2ZWQ7XG4gICAgICAgIHN5bmNHYWlucygpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gc3luY0dhaW5zKCk6IHZvaWQge1xuICAgIGlmIChtYXN0ZXJHYWluKSBtYXN0ZXJHYWluLmdhaW4udmFsdWUgPSBtdXRlZCA/IDAgOiAxO1xuICAgIGlmIChiZ21HYWluKSBiZ21HYWluLmdhaW4udmFsdWUgPSBiZ21Wb2x1bWU7XG4gICAgaWYgKHNmeEdhaW4pIHNmeEdhaW4uZ2Fpbi52YWx1ZSA9IHNmeFZvbHVtZTtcbiAgfVxuXG4gIGZ1bmN0aW9uIGVuc3VyZUNvbnRleHQoKTogQXVkaW9Db250ZXh0IHwgbnVsbCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBpZiAoY3R4KSByZXR1cm4gY3R4O1xuICAgIGNvbnN0IGN0b3IgPVxuICAgICAgb3B0aW9ucy5jcmVhdGVDb250ZXh0ID8/XG4gICAgICAoKCkgPT4ge1xuICAgICAgICBjb25zdCBBdWRpb0N0eCA9XG4gICAgICAgICAgZ2xvYmFsVGhpcy5BdWRpb0NvbnRleHQgPz9cbiAgICAgICAgICAoZ2xvYmFsVGhpcyBhcyB7d2Via2l0QXVkaW9Db250ZXh0PzogdHlwZW9mIEF1ZGlvQ29udGV4dH0pXG4gICAgICAgICAgICAud2Via2l0QXVkaW9Db250ZXh0O1xuICAgICAgICBpZiAoIUF1ZGlvQ3R4KSB0aHJvdyBuZXcgRXJyb3IoJ0F1ZGlvQ29udGV4dCB1bmF2YWlsYWJsZScpO1xuICAgICAgICByZXR1cm4gbmV3IEF1ZGlvQ3R4KCk7XG4gICAgICB9KTtcbiAgICB0cnkge1xuICAgICAgY3R4ID0gY3RvcigpO1xuICAgICAgbWFzdGVyR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIHNmeEdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgc2Z4R2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgbWFzdGVyR2Fpbi5jb25uZWN0KGN0eC5kZXN0aW5hdGlvbik7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSBjYXRjaCB7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gZmV0Y2hCeXRlcyh1cmw6IHN0cmluZyB8IFVSTCk6IFByb21pc2U8QXJyYXlCdWZmZXIgfCBudWxsPiB7XG4gICAgdHJ5IHtcbiAgICAgIC8vIFBsYWluIHN0cmluZyBmZXRjaCgpIHdvcmtzIGluc2lkZSB0aGUgYmxvYjogcHJldmlldyBpZnJhbWUgYnJpZGdlLlxuICAgICAgY29uc3QgcmVzID0gYXdhaXQgZmV0Y2goU3RyaW5nKHVybCkpO1xuICAgICAgaWYgKCFyZXMub2spIHJldHVybiBudWxsO1xuICAgICAgcmV0dXJuIGF3YWl0IHJlcy5hcnJheUJ1ZmZlcigpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gcmVzb2x2ZUJ1ZmZlcihrZXlPclVybDogc3RyaW5nKTogUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGNvbnN0IGNhY2hlZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoY2FjaGVkKSByZXR1cm4gY2FjaGVkO1xuICAgIGNvbnN0IGluZmxpZ2h0ID0gcGVuZGluZ0RlY29kZXMuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoaW5mbGlnaHQpIHJldHVybiBpbmZsaWdodDtcblxuICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgdHJ5IHtcbiAgICAgICAgY29uc3QgcGVuZGluZ0xvYWQgPSBwZW5kaW5nTG9hZHMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKHBlbmRpbmdMb2FkKSB7XG4gICAgICAgICAgYXdhaXQgcGVuZGluZ0xvYWQ7XG4gICAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBhZnRlckxvYWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgICAgICAgaWYgKGFmdGVyTG9hZCkgcmV0dXJuIGFmdGVyTG9hZDtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuIG51bGw7XG4gICAgICAgIGxldCBieXRlcyA9IHJhd0J5dGVzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmICghYnl0ZXMpIHtcbiAgICAgICAgICBpZiAocmVnaXN0ZXJlZEtleXMuaGFzKGtleU9yVXJsKSkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgZmV0Y2hlZCA9IGF3YWl0IGZldGNoQnl0ZXMoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmICghZmV0Y2hlZCB8fCBkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgYnl0ZXMgPSBmZXRjaGVkO1xuICAgICAgICB9XG4gICAgICAgIC8vIFNsaWNlIHNvIGRlY29kZUF1ZGlvRGF0YSBkZXRhY2hpbmcgdGhlIGJ1ZmZlciBkb2VzIG5vdCBjb3JydXB0IGNhY2hlLlxuICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBhdWRpb0N0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICBkZWNvZGVkLnNldChrZXlPclVybCwgYnVmKTtcbiAgICAgICAgcmV0dXJuIGJ1ZjtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgIH0gZmluYWxseSB7XG4gICAgICAgIHBlbmRpbmdEZWNvZGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICB9XG4gICAgfSkoKTtcbiAgICBwZW5kaW5nRGVjb2Rlcy5zZXQoa2V5T3JVcmwsIHRhc2spO1xuICAgIHJldHVybiB0YXNrO1xuICB9XG5cbiAgZnVuY3Rpb24gc3RvcEJnbShmYWRlTXMgPSAwKTogdm9pZCB7XG4gICAgYmdtR2VuZXJhdGlvbisrO1xuICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgIGlmICghY3VycmVudEJnbSkgcmV0dXJuO1xuICAgIGNvbnN0IGFjdGl2ZSA9IGN1cnJlbnRCZ207XG4gICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgdHJ5IHtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGN0eCAmJiBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uY2FuY2VsU2NoZWR1bGVkVmFsdWVzPy4odCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LihhY3RpdmUuZ2Fpbi5nYWluLnZhbHVlLCB0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCh0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AoKTtcbiAgICAgIH1cbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIFNvdXJjZSBtYXkgYWxyZWFkeSBoYXZlIGVuZGVkLlxuICAgIH1cbiAgfVxuXG4gIGZ1bmN0aW9uIHN0YXJ0QmdtTm93KGtleTogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucywgZ2VuOiBudW1iZXIpOiB2b2lkIHtcbiAgICBsb2FkaW5nQmdtS2V5ID0ga2V5O1xuICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXkpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgaWYgKGdlbiA9PT0gYmdtR2VuZXJhdGlvbiAmJiBsb2FkaW5nQmdtS2V5ID09PSBrZXkpIHtcbiAgICAgICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgICB9XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgZ2VuICE9PSBiZ21HZW5lcmF0aW9uIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhYmdtR2Fpbikge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAoY3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgICBwZW5kaW5nQmdtID0ge2tleSwgb3B0c307XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgY29uc3QgdGFyZ2V0Vm9sID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICBzb3VyY2UubG9vcCA9IG9wdHMubG9vcCA/PyB0cnVlO1xuICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3QoYmdtR2Fpbik7XG4gICAgICBjb25zdCBmYWRlTXMgPSBNYXRoLm1heCgwLCBvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LigwLCB0KTtcbiAgICAgICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKHRhcmdldFZvbCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gdGFyZ2V0Vm9sO1xuICAgICAgfVxuICAgICAgc291cmNlLm9uZW5kZWQgPSAoKSA9PiB7XG4gICAgICAgIGlmIChjdXJyZW50QmdtPy5zb3VyY2UgPT09IHNvdXJjZSkge1xuICAgICAgICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgICAgICB9XG4gICAgICB9O1xuICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICBjdXJyZW50QmdtID0ge2tleSwgc291cmNlLCBnYWlufTtcbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMgPSB7fSk6IHZvaWQge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGlmIChjdXJyZW50QmdtPy5rZXkgPT09IGtleU9yVXJsIHx8IGxvYWRpbmdCZ21LZXkgPT09IGtleU9yVXJsKSByZXR1cm47XG4gICAgc3RvcEJnbShvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICBjb25zdCBnZW4gPSArK2JnbUdlbmVyYXRpb247XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHBlbmRpbmdCZ20gPSB7a2V5OiBrZXlPclVybCwgb3B0c307XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHN0YXJ0QmdtTm93KGtleU9yVXJsLCBvcHRzLCBnZW4pO1xuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gdW5sb2NrKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHgpIHJldHVybjtcbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICB0cnkge1xuICAgICAgICBhd2FpdCBhdWRpb0N0eC5yZXN1bWUoKTtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgfVxuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3J1bm5pbmcnKSB7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgaWYgKHBlbmRpbmdCZ20gJiYgIWRpc3Bvc2VkKSB7XG4gICAgICAgIGNvbnN0IHtrZXksIG9wdHN9ID0gcGVuZGluZ0JnbTtcbiAgICAgICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgICAgIHN0YXJ0QmdtTm93KGtleSwgb3B0cywgYmdtR2VuZXJhdGlvbik7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGlmICh3aW4/LmFkZEV2ZW50TGlzdGVuZXIpIHtcbiAgICBjb25zdCBvbkdlc3R1cmUgPSAoKSA9PiB7XG4gICAgICB2b2lkIHVubG9jaygpO1xuICAgIH07XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gIH1cblxuICByZXR1cm4ge1xuICAgIGdldCBjb250ZXh0KCkge1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9LFxuICAgIGdldCBiZ21HYWluKCkge1xuICAgICAgcmV0dXJuIGJnbUdhaW47XG4gICAgfSxcbiAgICBnZXQgc2Z4R2FpbigpIHtcbiAgICAgIHJldHVybiBzZnhHYWluO1xuICAgIH0sXG4gICAgdW5sb2NrLFxuICAgIGFzeW5jIGxvYWQodHJhY2tzKSB7XG4gICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiB7bG9hZGVkOiBbXSwgZmFpbGVkOiBPYmplY3Qua2V5cyh0cmFja3MpfTtcbiAgICAgIGNvbnN0IGxvYWRlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGNvbnN0IGZhaWxlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgICBPYmplY3QuZW50cmllcyh0cmFja3MpLm1hcCgoW2tleSwgdXJsXSkgPT4ge1xuICAgICAgICAgIHJlZ2lzdGVyZWRLZXlzLmFkZChrZXkpO1xuICAgICAgICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgICAgICAgY29uc3QgYnl0ZXMgPSBhd2FpdCBmZXRjaEJ5dGVzKHVybCk7XG4gICAgICAgICAgICBpZiAoIWJ5dGVzIHx8IGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGlmIChjdHgpIHtcbiAgICAgICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBjdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgICAgICAgICBpZiAoZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIGRlY29kZWQuc2V0KGtleSwgYnVmKTtcbiAgICAgICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfSBjYXRjaCB7XG4gICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHJhd0J5dGVzLnNldChrZXksIGJ5dGVzKTtcbiAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgfSkoKTtcbiAgICAgICAgICBjb25zdCB0cmFja2VkID0gdGFzay5maW5hbGx5KCgpID0+IHtcbiAgICAgICAgICAgIGlmIChwZW5kaW5nTG9hZHMuZ2V0KGtleSkgPT09IHRyYWNrZWQpIHtcbiAgICAgICAgICAgICAgcGVuZGluZ0xvYWRzLmRlbGV0ZShrZXkpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH0pO1xuICAgICAgICAgIHBlbmRpbmdMb2Fkcy5zZXQoa2V5LCB0cmFja2VkKTtcbiAgICAgICAgICByZXR1cm4gdHJhY2tlZDtcbiAgICAgICAgfSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHtsb2FkZWQsIGZhaWxlZH07XG4gICAgfSxcbiAgICBwbGF5QmdtLFxuICAgIHN0b3BCZ20sXG4gICAgcGxheVNmeChrZXlPclVybCwgb3B0cyA9IHt9KSB7XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQpIHJldHVybjtcbiAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcgfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgIGNvbnN0IG1pbkdhcCA9IG9wdHMubWluR2FwTXMgPz8gZGVmYXVsdFNmeE1pbkdhcE1zO1xuICAgICAgY29uc3QgdCA9IG5vdygpO1xuICAgICAgY29uc3QgcHJldiA9IGxhc3RTZnhBdC5nZXQoa2V5T3JVcmwpO1xuICAgICAgaWYgKG1pbkdhcCA+IDAgJiYgcHJldiAhPT0gdW5kZWZpbmVkICYmIHQgLSBwcmV2IDwgbWluR2FwKSByZXR1cm47XG4gICAgICBsYXN0U2Z4QXQuc2V0KGtleU9yVXJsLCB0KTtcblxuICAgICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleU9yVXJsKS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgICBjb25zdCBiYXNlUmF0ZSA9IG9wdHMucmF0ZSA/PyAxO1xuICAgICAgICBjb25zdCBqaXR0ZXIgPSBvcHRzLmppdHRlciA/PyAwO1xuICAgICAgICBpZiAoc291cmNlLnBsYXliYWNrUmF0ZSkge1xuICAgICAgICAgIHNvdXJjZS5wbGF5YmFja1JhdGUudmFsdWUgPVxuICAgICAgICAgICAgaml0dGVyID4gMFxuICAgICAgICAgICAgICA/IE1hdGgubWF4KDAuMjUsIGJhc2VSYXRlICsgKE1hdGgucmFuZG9tKCkgKiAyIC0gMSkgKiBqaXR0ZXIpXG4gICAgICAgICAgICAgIDogYmFzZVJhdGU7XG4gICAgICAgIH1cbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICAgIGdhaW4uY29ubmVjdChzZnhHYWluKTtcbiAgICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICB9KTtcbiAgICB9LFxuICAgIHNldE11dGVkKG5leHQpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gQm9vbGVhbihuZXh0KTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgIH0sXG4gICAgdG9nZ2xlTXV0ZSgpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gIW11dGVkO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgICByZXR1cm4gbXV0ZWQ7XG4gICAgfSxcbiAgICBpc011dGVkOiAoKSA9PiBtdXRlZCxcbiAgICBzZXRCZ21Wb2x1bWUodm9sdW1lKSB7XG4gICAgICBiZ21Wb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIHNldFNmeFZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIHNmeFZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgZGlzcG9zZSgpIHtcbiAgICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICAgIHN0b3BCZ20oKTtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBjb25zdCB0b0Nsb3NlID0gY3R4O1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIG1hc3RlckdhaW4gPSBudWxsO1xuICAgICAgYmdtR2FpbiA9IG51bGw7XG4gICAgICBzZnhHYWluID0gbnVsbDtcbiAgICAgIHZvaWQgdG9DbG9zZT8uY2xvc2U/LigpLmNhdGNoKCgpID0+IHt9KTtcbiAgICB9LFxuICB9O1xufVxuIiwgImltcG9ydCB7IGNyZWF0ZUF1ZGlvLCB0eXBlIEF1ZGlvTWFuYWdlciB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvYXVkaW8nO1xuXG5leHBvcnQgdHlwZSBTZnhLZXkgPVxuICB8ICdidWJibGVfcG9wJ1xuICB8ICdhY2lkX2ZpenonXG4gIHwgJ3NoaWVsZCdcbiAgfCAncHVsc2VfemFwJ1xuICB8ICdoZWFsdGh5X3Bhc3MnXG4gIHwgJ2Vycm9yJ1xuICB8ICd1cGdyYWRlJ1xuICB8ICdmYXN0aW5nJ1xuICB8ICdjbHVtcF9oaXQnXG4gIHwgJ2NsaWNrJztcblxuY29uc3QgVFJBQ0tTOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmc+ID0ge1xuICBiZ206ICdhc3NldHMvYXVkaW8vYmdtX2ZhY3RvcnkubXAzJyxcbiAgYnViYmxlX3BvcDogJ2Fzc2V0cy9hdWRpby9zZnhfYnViYmxlX3BvcC53YXYnLFxuICBhY2lkX2Zpeno6ICdhc3NldHMvYXVkaW8vc2Z4X2FjaWRfZml6ei53YXYnLFxuICBzaGllbGQ6ICdhc3NldHMvYXVkaW8vc2Z4X3NoaWVsZC53YXYnLFxuICBwdWxzZV96YXA6ICdhc3NldHMvYXVkaW8vc2Z4X3B1bHNlX3phcC53YXYnLFxuICBoZWFsdGh5X3Bhc3M6ICdhc3NldHMvYXVkaW8vc2Z4X2hlYWx0aHlfcGFzcy53YXYnLFxuICBlcnJvcjogJ2Fzc2V0cy9hdWRpby9zZnhfZXJyb3Iud2F2JyxcbiAgdXBncmFkZTogJ2Fzc2V0cy9hdWRpby9zZnhfdXBncmFkZS53YXYnLFxuICBmYXN0aW5nOiAnYXNzZXRzL2F1ZGlvL3NmeF9mYXN0aW5nLndhdicsXG4gIGNsdW1wX2hpdDogJ2Fzc2V0cy9hdWRpby9zZnhfY2x1bXBfaGl0LndhdicsXG4gIGNsaWNrOiAnYXNzZXRzL2F1ZGlvL3NmeF9jbGljay53YXYnLFxufTtcblxuZXhwb3J0IGNsYXNzIEZhY3RvcnlBdWRpbyB7XG4gIHByaXZhdGUgbWdyOiBBdWRpb01hbmFnZXI7XG4gIHByaXZhdGUgbG9hZGVkID0gZmFsc2U7XG4gIHByaXZhdGUgYmdtU3RhcnRlZCA9IGZhbHNlO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHRoaXMubWdyID0gY3JlYXRlQXVkaW8oe1xuICAgICAgYmdtVm9sdW1lOiAwLjM4LFxuICAgICAgc2Z4Vm9sdW1lOiAwLjcyLFxuICAgICAgbXV0ZVN0b3JhZ2VLZXk6ICdhdXRvcGhhZ3lfZmFjdG9yeV9tdXRlZCcsXG4gICAgICBkZWZhdWx0U2Z4TWluR2FwTXM6IDQ1LFxuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIGFzeW5jIHByZWxvYWQoKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKHRoaXMubG9hZGVkKSByZXR1cm47XG4gICAgdGhpcy5sb2FkZWQgPSB0cnVlO1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCB0aGlzLm1nci5sb2FkKFRSQUNLUyk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBOb24tZmF0YWwgaW4gaGVhZGxlc3MgZW52aXJvbm1lbnRzIHdpdGhvdXQgYXVkaW8gZGV2aWNlXG4gICAgfVxuICB9XG5cbiAgcHVibGljIHVubG9ja0FuZFN0YXJ0QmdtKCk6IHZvaWQge1xuICAgIHRoaXMubWdyLnVubG9jaygpO1xuICAgIGlmICghdGhpcy5iZ21TdGFydGVkKSB7XG4gICAgICB0aGlzLmJnbVN0YXJ0ZWQgPSB0cnVlO1xuICAgICAgdGhpcy5tZ3IucGxheUJnbSgnYmdtJywgeyBsb29wOiB0cnVlLCB2b2x1bWU6IDAuMzYsIGZhZGVNczogNDUwIH0pO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBwbGF5KGtleTogU2Z4S2V5LCBvcHRzPzogeyB2b2x1bWU/OiBudW1iZXI7IGppdHRlcj86IG51bWJlciB9KTogdm9pZCB7XG4gICAgdGhpcy5tZ3IudW5sb2NrKCk7XG4gICAgdGhpcy5tZ3IucGxheVNmeChrZXksIHtcbiAgICAgIHZvbHVtZTogb3B0cz8udm9sdW1lID8/IDAuODUsXG4gICAgICBqaXR0ZXI6IG9wdHM/LmppdHRlciA/PyAwLjA2LFxuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIHRvZ2dsZU11dGUoKTogYm9vbGVhbiB7XG4gICAgdGhpcy5tZ3IudG9nZ2xlTXV0ZSgpO1xuICAgIHJldHVybiB0aGlzLm1nci5pc011dGVkKCk7XG4gIH1cblxuICBwdWJsaWMgaXNNdXRlZCgpOiBib29sZWFuIHtcbiAgICByZXR1cm4gdGhpcy5tZ3IuaXNNdXRlZCgpO1xuICB9XG59XG4iLCAiaW1wb3J0IFBoYXNlciBmcm9tICdwaGFzZXInO1xuaW1wb3J0IHR5cGUge1xuICBDb21wb25lbnRLaW5kLFxuICBIdWRTbmFwc2hvdCxcbiAgU2NyZWVuU3RhdGUsXG4gIFRvb2xUeXBlLFxuICBVcGdyYWRlSWQsXG4gIFVwZ3JhZGVTdGF0ZSxcbn0gZnJvbSAnLi90eXBlcyc7XG5pbXBvcnQgeyBGYWN0b3J5QXVkaW8gfSBmcm9tICcuL2F1ZGlvJztcbmltcG9ydCB7IFVQR1JBREVfQ09TVFMgfSBmcm9tICcuL3VpJztcblxuaW50ZXJmYWNlIENvbnZleW9ySXRlbSB7XG4gIGlkOiBudW1iZXI7XG4gIGtpbmQ6IENvbXBvbmVudEtpbmQ7XG4gIGxhbmU6IG51bWJlcjtcbiAgeDogbnVtYmVyO1xuICB5OiBudW1iZXI7XG4gIHNwZWVkOiBudW1iZXI7XG4gIHNwcml0ZTogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBvdmVybGF5R2Z4OiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHN0YXRlOiAnbW92aW5nJyB8ICdiYWdnZWQnIHwgJ2Rpc3NvbHZpbmcnO1xuICAvLyBGb3IgdG94aWNfY2x1bXAgbXVsdGktYnViYmxlIHRhZyB0ZWFtXG4gIHRhZ0NvdW50OiBudW1iZXI7XG4gIHRhZ3NOZWVkZWQ6IG51bWJlcjtcbiAgdGFnRGVjYXlUaW1lcjogbnVtYmVyO1xuICAvLyBGb3IgdmlyYWxfaW50cnVkZXIgZGlzZ3Vpc2UgJiBxdWFyYW50aW5lXG4gIGRpc2d1aXNlS2V5OiAnaGVhbHRoeV9lbnp5bWUnIHwgJ2hlYWx0aHlfcmlib3NvbWUnO1xuICBxdWFyYW50aW5lZDogYm9vbGVhbjtcbiAgcXVhcmFudGluZVRpbWVyOiBudW1iZXI7XG4gIGdsaXRjaFRpbWVyOiBudW1iZXI7XG4gIGdsaXRjaEZsYXNoOiBudW1iZXI7XG4gIC8vIEZvciBiYWdnZWQgZmVycnlpbmcgdG8gbHlzb3NvbWVcbiAgYmFnUHJvZ3Jlc3M6IG51bWJlcjtcbiAgYmFnU3RhcnRYOiBudW1iZXI7XG4gIGJhZ1N0YXJ0WTogbnVtYmVyO1xuICB0YXJnZXRWYXRJbmRleDogbnVtYmVyO1xuICB3b2JibGVQaGFzZTogbnVtYmVyO1xufVxuXG5pbnRlcmZhY2UgQWNpZFpvbmUge1xuICBpZDogbnVtYmVyO1xuICBsYW5lOiBudW1iZXI7XG4gIHg6IG51bWJlcjtcbiAgeTogbnVtYmVyO1xuICByYWRpdXM6IG51bWJlcjtcbiAgcmVtYWluaW5nOiBudW1iZXI7XG4gIG1heER1cmF0aW9uOiBudW1iZXI7XG4gIGdmeDogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwaGFzZTogbnVtYmVyO1xufVxuXG5pbnRlcmZhY2UgRmxvYXRpbmdQYXJ0aWNsZSB7XG4gIHg6IG51bWJlcjtcbiAgeTogbnVtYmVyO1xuICB2eDogbnVtYmVyO1xuICB2eTogbnVtYmVyO1xuICBsaWZlOiBudW1iZXI7XG4gIG1heExpZmU6IG51bWJlcjtcbiAgY29sb3I6IG51bWJlcjtcbiAgc2l6ZTogbnVtYmVyO1xufVxuXG5pbnRlcmZhY2UgU29ydGluZ0FybVN0YXRlIHtcbiAgeDogbnVtYmVyO1xuICB0YXJnZXRYOiBudW1iZXI7XG4gIHJlYWNoWDogbnVtYmVyO1xuICByZWFjaFk6IG51bWJlcjtcbiAgcmVhY2hQcm9ncmVzczogbnVtYmVyOyAvLyAwID0gcmV0cmFjdGVkLCAxID0gZXh0ZW5kZWRcbiAgZXh0ZW5kaW5nOiBib29sZWFuO1xuICBjb29sZG93bjogbnVtYmVyO1xuICBiZWFtQ29sb3I6IG51bWJlcjtcbiAgYmVhbUFscGhhOiBudW1iZXI7XG4gIGJlYW1Ub1g6IG51bWJlcjtcbiAgYmVhbVRvWTogbnVtYmVyO1xufVxuXG5leHBvcnQgaW50ZXJmYWNlIFNjZW5lQ2FsbGJhY2tzIHtcbiAgb25IdWRVcGRhdGU6IChzbmFwOiBIdWRTbmFwc2hvdCkgPT4gdm9pZDtcbiAgb25CZXN0U2NvcmU6IChiZXN0OiBudW1iZXIpID0+IHZvaWQ7XG59XG5cbmV4cG9ydCBjbGFzcyBGYWN0b3J5U2NlbmUgZXh0ZW5kcyBQaGFzZXIuU2NlbmUge1xuICBwcml2YXRlIGF1ZGlvITogRmFjdG9yeUF1ZGlvO1xuICBwcml2YXRlIGNhbGxiYWNrcyE6IFNjZW5lQ2FsbGJhY2tzO1xuXG4gIHByaXZhdGUgc2NyZWVuOiBTY3JlZW5TdGF0ZSA9ICd0aXRsZSc7XG4gIHByaXZhdGUgc2NvcmUgPSAwO1xuICBwcml2YXRlIGJlc3RTY29yZSA9IDA7XG4gIHByaXZhdGUgZWZmaWNpZW5jeSA9IDEwMDtcbiAgcHJpdmF0ZSBhbWlub0FjaWRzID0gMDtcbiAgcHJpdmF0ZSB3YXZlID0gMTtcbiAgcHJpdmF0ZSBlbGFwc2VkU2VjID0gMDtcbiAgcHJpdmF0ZSBhY3RpdmVUb29sOiBUb29sVHlwZSA9ICd0YWcnO1xuICBwcml2YXRlIHJlY3ljbGVkQ291bnQgPSAwO1xuICBwcml2YXRlIHZpcnVzZXNOZXV0cmFsaXplZCA9IDA7XG4gIHByaXZhdGUgY29tYm8gPSAwO1xuICBwcml2YXRlIHVwZ3JhZGVzOiBVcGdyYWRlU3RhdGUgPSB7IGFybXM6IDAsIGFjaWQ6IDAsIHNjYW5uZXI6IDAgfTtcblxuICAvLyBGYXN0aW5nIC8gTWFpbnRlbmFuY2Ugd2luZG93XG4gIHByaXZhdGUgZmFzdGluZ0FjdGl2ZSA9IGZhbHNlO1xuICBwcml2YXRlIGZhc3RpbmdUaW1lciA9IDIyOyAvLyB0aW1lIHVudGlsIG5leHQgZmFzdGluZyB3aW5kb3cgb3IgcmVtYWluaW5nXG4gIHByaXZhdGUgcmVhZG9ubHkgZmFzdGluZ0ludGVydmFsID0gMjY7XG4gIHByaXZhdGUgcmVhZG9ubHkgZmFzdGluZ0R1cmF0aW9uID0gMTA7XG5cbiAgLy8gU3Bhd25lcnNcbiAgcHJpdmF0ZSBzcGF3blRpbWVyID0gMC44O1xuICBwcml2YXRlIGFjaWRTcGF3blRpbWVyID0gMTQ7XG4gIHByaXZhdGUgbmV4dEl0ZW1JZCA9IDE7XG4gIHByaXZhdGUgYmVsdE9mZnNldCA9IDA7XG5cbiAgLy8gTGF5b3V0IGdlb21ldHJ5XG4gIHByaXZhdGUgdmlld1cgPSAxMjgwO1xuICBwcml2YXRlIHZpZXdIID0gNzIwO1xuICBwcml2YXRlIGJlbHRMZWZ0ID0gOTA7XG4gIHByaXZhdGUgYmVsdFJpZ2h0ID0gMTE5MDtcbiAgcHJpdmF0ZSBsYW5lWXM6IG51bWJlcltdID0gWzI0MCwgMzYwLCA0ODBdO1xuICBwcml2YXRlIGxhbmVIZWlnaHQgPSA4MjtcbiAgcHJpdmF0ZSB2YXRQb3NpdGlvbnM6IHsgeDogbnVtYmVyOyB5OiBudW1iZXIgfVtdID0gW1xuICAgIHsgeDogNjQwLCB5OiAxMjAgfSxcbiAgICB7IHg6IDY0MCwgeTogNjAwIH0sXG4gIF07XG5cbiAgLy8gRGlzcGxheSBvYmplY3RzXG4gIHByaXZhdGUgYmdJbWFnZSE6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSB0cmFja0dmeCE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBmeEdmeCE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBhcm1HZnghOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgZmFzdGluZ1ZpZ25ldHRlITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIHZhdFNwcml0ZXM6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZVtdID0gW107XG5cbiAgLy8gRW50aXRpZXNcbiAgcHJpdmF0ZSBpdGVtczogQ29udmV5b3JJdGVtW10gPSBbXTtcbiAgcHJpdmF0ZSBhY2lkWm9uZXM6IEFjaWRab25lW10gPSBbXTtcbiAgcHJpdmF0ZSBwYXJ0aWNsZXM6IEZsb2F0aW5nUGFydGljbGVbXSA9IFtdO1xuICBwcml2YXRlIGFybTogU29ydGluZ0FybVN0YXRlID0ge1xuICAgIHg6IDY0MCxcbiAgICB0YXJnZXRYOiA2NDAsXG4gICAgcmVhY2hYOiA2NDAsXG4gICAgcmVhY2hZOiAxMzAsXG4gICAgcmVhY2hQcm9ncmVzczogMCxcbiAgICBleHRlbmRpbmc6IGZhbHNlLFxuICAgIGNvb2xkb3duOiAwLFxuICAgIGJlYW1Db2xvcjogMHg0YWYyYzgsXG4gICAgYmVhbUFscGhhOiAwLFxuICAgIGJlYW1Ub1g6IDY0MCxcbiAgICBiZWFtVG9ZOiAzNjAsXG4gIH07XG5cbiAgcHJpdmF0ZSBodWRTeW5jQWNjdW0gPSAwO1xuICBwcml2YXRlIGlzUGF1c2VkU2ltID0gZmFsc2U7XG4gIHByaXZhdGUgcmVzaXplSGFuZGxlcj86IChnYW1lU2l6ZTogUGhhc2VyLlN0cnVjdHMuU2l6ZSkgPT4gdm9pZDtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICBzdXBlcih7IGtleTogJ0ZhY3RvcnlTY2VuZScgfSk7XG4gIH1cblxuICBwdWJsaWMgY29uZmlndXJlKGF1ZGlvOiBGYWN0b3J5QXVkaW8sIGNhbGxiYWNrczogU2NlbmVDYWxsYmFja3MsIGJlc3RTY29yZTogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpbyA9IGF1ZGlvO1xuICAgIHRoaXMuY2FsbGJhY2tzID0gY2FsbGJhY2tzO1xuICAgIHRoaXMuYmVzdFNjb3JlID0gYmVzdFNjb3JlO1xuICB9XG5cbiAgcHVibGljIHByZWxvYWQoKTogdm9pZCB7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdjZWxsX2Zsb29yJywgJ2Fzc2V0cy9iYWNrZ3JvdW5kcy9jZWxsX2Zsb29yLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnZGFtYWdlZF9wcm90ZWluJywgJ2Fzc2V0cy9zcHJpdGVzL2RhbWFnZWRfcHJvdGVpbi5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ3dvcm5fb3JnYW5lbGxlJywgJ2Fzc2V0cy9zcHJpdGVzL3dvcm5fb3JnYW5lbGxlLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnaGVhbHRoeV9lbnp5bWUnLCAnYXNzZXRzL3Nwcml0ZXMvaGVhbHRoeV9lbnp5bWUucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdoZWFsdGh5X3JpYm9zb21lJywgJ2Fzc2V0cy9zcHJpdGVzL2hlYWx0aHlfcmlib3NvbWUucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCd0b3hpY19jbHVtcCcsICdhc3NldHMvc3ByaXRlcy90b3hpY19jbHVtcC5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ3ZpcmFsX2ludHJ1ZGVyJywgJ2Fzc2V0cy9zcHJpdGVzL3ZpcmFsX2ludHJ1ZGVyLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnbHlzb3NvbWVfdmF0JywgJ2Fzc2V0cy9zcHJpdGVzL2x5c29zb21lX3ZhdC5wbmcnKTtcbiAgfVxuXG4gIHB1YmxpYyBjcmVhdGUoKTogdm9pZCB7XG4gICAgdGhpcy5jbGVhckVudGl0aWVzKCk7XG5cbiAgICB0aGlzLmJnSW1hZ2UgPSB0aGlzLmFkZC5pbWFnZSgwLCAwLCAnY2VsbF9mbG9vcicpLnNldE9yaWdpbigwLjUsIDAuNSkuc2V0RGVwdGgoMCk7XG4gICAgdGhpcy50cmFja0dmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoMik7XG5cbiAgICB0aGlzLnZhdFNwcml0ZXMgPSBbXG4gICAgICB0aGlzLmFkZC5pbWFnZSgwLCAwLCAnbHlzb3NvbWVfdmF0Jykuc2V0T3JpZ2luKDAuNSwgMC41KS5zZXREZXB0aCg0KSxcbiAgICAgIHRoaXMuYWRkLmltYWdlKDAsIDAsICdseXNvc29tZV92YXQnKS5zZXRPcmlnaW4oMC41LCAwLjUpLnNldERlcHRoKDQpLFxuICAgIF07XG5cbiAgICB0aGlzLmZ4R2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCgxOCk7XG4gICAgdGhpcy5hcm1HZnggPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDIyKTtcbiAgICB0aGlzLmZhc3RpbmdWaWduZXR0ZSA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoMjQpO1xuXG4gICAgdGhpcy51cGRhdGVMYXlvdXQodGhpcy5zY2FsZS53aWR0aCwgdGhpcy5zY2FsZS5oZWlnaHQpO1xuXG4gICAgdGhpcy5yZXNpemVIYW5kbGVyID0gKGdhbWVTaXplOiBQaGFzZXIuU3RydWN0cy5TaXplKSA9PiB7XG4gICAgICB0aGlzLnVwZGF0ZUxheW91dChnYW1lU2l6ZS53aWR0aCwgZ2FtZVNpemUuaGVpZ2h0KTtcbiAgICB9O1xuICAgIHRoaXMuc2NhbGUub24oJ3Jlc2l6ZScsIHRoaXMucmVzaXplSGFuZGxlcik7XG5cbiAgICB0aGlzLmlucHV0Lm9uKCdwb2ludGVyZG93bicsIChwb2ludGVyOiBQaGFzZXIuSW5wdXQuUG9pbnRlcikgPT4ge1xuICAgICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5pc1BhdXNlZFNpbSkgcmV0dXJuO1xuICAgICAgdGhpcy5oYW5kbGVCb2FyZFRhcChwb2ludGVyLngsIHBvaW50ZXIueSk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmV2ZW50cy5vbmNlKCdzaHV0ZG93bicsICgpID0+IHtcbiAgICAgIGlmICh0aGlzLnJlc2l6ZUhhbmRsZXIpIHtcbiAgICAgICAgdGhpcy5zY2FsZS5vZmYoJ3Jlc2l6ZScsIHRoaXMucmVzaXplSGFuZGxlcik7XG4gICAgICB9XG4gICAgICB0aGlzLmNsZWFyRW50aXRpZXMoKTtcbiAgICB9KTtcblxuICAgIC8vIFNlZWQgYSBjb3VwbGUgYW1iaWVudCBjb21wb25lbnRzIHNvIHRoZSB0aXRsZSBzY3JlZW4gaXMgaW1tZWRpYXRlbHkgYWxpdmVcbiAgICB0aGlzLnNwYXduRGVtb0l0ZW1zKCk7XG4gICAgdGhpcy5lbWl0SHVkKCk7XG4gIH1cblxuICBwcml2YXRlIGNsZWFyRW50aXRpZXMoKTogdm9pZCB7XG4gICAgZm9yIChjb25zdCBpdGVtIG9mIHRoaXMuaXRlbXMpIHtcbiAgICAgIGl0ZW0uc3ByaXRlLmRlc3Ryb3koKTtcbiAgICAgIGl0ZW0ub3ZlcmxheUdmeC5kZXN0cm95KCk7XG4gICAgfVxuICAgIHRoaXMuaXRlbXMgPSBbXTtcbiAgICBmb3IgKGNvbnN0IHogb2YgdGhpcy5hY2lkWm9uZXMpIHtcbiAgICAgIHouZ2Z4LmRlc3Ryb3koKTtcbiAgICB9XG4gICAgdGhpcy5hY2lkWm9uZXMgPSBbXTtcbiAgICB0aGlzLnBhcnRpY2xlcyA9IFtdO1xuICB9XG5cbiAgcHJpdmF0ZSBzcGF3bkRlbW9JdGVtcygpOiB2b2lkIHtcbiAgICB0aGlzLnNwYXduQ29tcG9uZW50KCdoZWFsdGh5X2VuenltZScsIDAsIHRoaXMuYmVsdExlZnQgKyAxODApO1xuICAgIHRoaXMuc3Bhd25Db21wb25lbnQoJ2RhbWFnZWRfcHJvdGVpbicsIDEsIHRoaXMuYmVsdExlZnQgKyAzNDApO1xuICAgIHRoaXMuc3Bhd25Db21wb25lbnQoJ2hlYWx0aHlfcmlib3NvbWUnLCAyLCB0aGlzLmJlbHRMZWZ0ICsgMTIwKTtcbiAgICB0aGlzLnNwYXduQ29tcG9uZW50KCd3b3JuX29yZ2FuZWxsZScsIDAsIHRoaXMuYmVsdExlZnQgKyA0NjApO1xuICB9XG5cbiAgcHVibGljIHN0YXJ0TmV3U2hpZnQoKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgIHRoaXMuYXVkaW8ucGxheSgnY2xpY2snKTtcbiAgICB0aGlzLmNsZWFyRW50aXRpZXMoKTtcblxuICAgIHRoaXMuc2NyZWVuID0gJ3BsYXlpbmcnO1xuICAgIHRoaXMuc2NvcmUgPSAwO1xuICAgIHRoaXMuZWZmaWNpZW5jeSA9IDEwMDtcbiAgICB0aGlzLmFtaW5vQWNpZHMgPSAwO1xuICAgIHRoaXMud2F2ZSA9IDE7XG4gICAgdGhpcy5lbGFwc2VkU2VjID0gMDtcbiAgICB0aGlzLmFjdGl2ZVRvb2wgPSAndGFnJztcbiAgICB0aGlzLnJlY3ljbGVkQ291bnQgPSAwO1xuICAgIHRoaXMudmlydXNlc05ldXRyYWxpemVkID0gMDtcbiAgICB0aGlzLmNvbWJvID0gMDtcbiAgICB0aGlzLnVwZ3JhZGVzID0geyBhcm1zOiAwLCBhY2lkOiAwLCBzY2FubmVyOiAwIH07XG4gICAgdGhpcy5mYXN0aW5nQWN0aXZlID0gZmFsc2U7XG4gICAgdGhpcy5mYXN0aW5nVGltZXIgPSAyMDtcbiAgICB0aGlzLnNwYXduVGltZXIgPSAwLjU1O1xuICAgIHRoaXMuYWNpZFNwYXduVGltZXIgPSAxNTtcbiAgICB0aGlzLmlzUGF1c2VkU2ltID0gZmFsc2U7XG5cbiAgICAvLyBJbW1lZGlhdGUgb3BlbmluZyB3YXZlIHNvIGFjdGlvbiBiZWdpbnMgcmlnaHQgYXdheVxuICAgIHRoaXMuc3Bhd25Db21wb25lbnQoJ2RhbWFnZWRfcHJvdGVpbicsIDEsIHRoaXMuYmVsdExlZnQgKyA0MCk7XG4gICAgdGhpcy5zcGF3bkNvbXBvbmVudCgnaGVhbHRoeV9lbnp5bWUnLCAwLCB0aGlzLmJlbHRMZWZ0IC0gNDApO1xuXG4gICAgdGhpcy5lbWl0SHVkKCk7XG4gIH1cblxuICBwdWJsaWMgc2V0VG9vbCh0b29sOiBUb29sVHlwZSk6IHZvaWQge1xuICAgIGlmICh0aGlzLmFjdGl2ZVRvb2wgPT09IHRvb2wpIHJldHVybjtcbiAgICB0aGlzLmFjdGl2ZVRvb2wgPSB0b29sO1xuICAgIHRoaXMuYXVkaW8ucGxheSgnY2xpY2snLCB7IHZvbHVtZTogMC41NSB9KTtcbiAgICB0aGlzLmVtaXRIdWQoKTtcbiAgfVxuXG4gIHB1YmxpYyBidXlVcGdyYWRlKGlkOiBVcGdyYWRlSWQpOiBib29sZWFuIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuIGZhbHNlO1xuXG4gICAgaWYgKGlkID09PSAncmVwYWlyJykge1xuICAgICAgY29uc3QgY29zdCA9IFVQR1JBREVfQ09TVFMucmVwYWlyWzBdO1xuICAgICAgaWYgKHRoaXMuYW1pbm9BY2lkcyA8IGNvc3QgfHwgdGhpcy5lZmZpY2llbmN5ID49IDk5KSByZXR1cm4gZmFsc2U7XG4gICAgICB0aGlzLmFtaW5vQWNpZHMgLT0gY29zdDtcbiAgICAgIHRoaXMuZWZmaWNpZW5jeSA9IE1hdGgubWluKDEwMCwgdGhpcy5lZmZpY2llbmN5ICsgMTgpO1xuICAgICAgdGhpcy5hdWRpby5wbGF5KCd1cGdyYWRlJyk7XG4gICAgICB0aGlzLnNwYXduUG9wdXAodGhpcy52aWV3VyAqIDAuNSwgdGhpcy5sYW5lWXNbMV0sICcrMTglIENFTEwgUkVQQUlSJywgJyNhN2ZmM2QnKTtcbiAgICAgIHRoaXMuZW1pdEh1ZCgpO1xuICAgICAgcmV0dXJuIHRydWU7XG4gICAgfVxuXG4gICAgY29uc3QgbHZsID0gdGhpcy51cGdyYWRlc1tpZF07XG4gICAgY29uc3QgY29zdHMgPSBVUEdSQURFX0NPU1RTW2lkXTtcbiAgICBpZiAobHZsID49IGNvc3RzLmxlbmd0aCkgcmV0dXJuIGZhbHNlO1xuICAgIGNvbnN0IGNvc3QgPSBjb3N0c1tsdmxdO1xuICAgIGlmICh0aGlzLmFtaW5vQWNpZHMgPCBjb3N0KSByZXR1cm4gZmFsc2U7XG5cbiAgICB0aGlzLmFtaW5vQWNpZHMgLT0gY29zdDtcbiAgICB0aGlzLnVwZ3JhZGVzW2lkXSA9IGx2bCArIDE7XG4gICAgdGhpcy5hdWRpby5wbGF5KCd1cGdyYWRlJyk7XG5cbiAgICBjb25zdCBsYWJlbE1hcDogUmVjb3JkPEV4Y2x1ZGU8VXBncmFkZUlkLCAncmVwYWlyJz4sIHN0cmluZz4gPSB7XG4gICAgICBhcm1zOiBgRkFTVCBBUk1TIExWTCAke2x2bCArIDF9IWAsXG4gICAgICBhY2lkOiBgQUNJRCBDTEVBUiBMVkwgJHtsdmwgKyAxfSFgLFxuICAgICAgc2Nhbm5lcjogYEJJTy1TQ0FOIExWTCAke2x2bCArIDF9IWAsXG4gICAgfTtcbiAgICB0aGlzLnNwYXduUG9wdXAodGhpcy52aWV3VyAqIDAuNSwgdGhpcy5sYW5lWXNbMF0gLSAyMCwgbGFiZWxNYXBbaWRdLCAnI2E3ZmYzZCcpO1xuICAgIHRoaXMuZW1pdEh1ZCgpO1xuICAgIHJldHVybiB0cnVlO1xuICB9XG5cbiAgcHVibGljIHNldFBhdXNlZChwYXVzZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLmlzUGF1c2VkU2ltID0gcGF1c2VkO1xuICB9XG5cbiAgcHVibGljIGdldERlYnVnU3RhdGUoKSB7XG4gICAgcmV0dXJuIHtcbiAgICAgIHNjcmVlbjogdGhpcy5zY3JlZW4sXG4gICAgICBzY29yZTogTWF0aC5mbG9vcih0aGlzLnNjb3JlKSxcbiAgICAgIGxpdmVzOiBNYXRoLm1heCgwLCBNYXRoLmNlaWwodGhpcy5lZmZpY2llbmN5IC8gMjApKSxcbiAgICAgIGVmZmljaWVuY3k6IE1hdGgucm91bmQodGhpcy5lZmZpY2llbmN5KSxcbiAgICAgIGFtaW5vQWNpZHM6IE1hdGguZmxvb3IodGhpcy5hbWlub0FjaWRzKSxcbiAgICAgIHdhdmU6IHRoaXMud2F2ZSxcbiAgICAgIGFjdGl2ZVRvb2w6IHRoaXMuYWN0aXZlVG9vbCxcbiAgICAgIGZhc3RpbmdBY3RpdmU6IHRoaXMuZmFzdGluZ0FjdGl2ZSxcbiAgICAgIHBsYXllcjoge1xuICAgICAgICB4OiBNYXRoLnJvdW5kKHRoaXMuYXJtLngpLFxuICAgICAgICB5OiBNYXRoLnJvdW5kKHRoaXMubGFuZVlzWzBdIC0gdGhpcy5sYW5lSGVpZ2h0ICogMC44KSxcbiAgICAgICAgdG9vbDogdGhpcy5hY3RpdmVUb29sLFxuICAgICAgfSxcbiAgICB9O1xuICB9XG5cbiAgcHVibGljIHN0ZXBTaW0oc2Vjb25kczogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgZHQgPSAxIC8gNjA7XG4gICAgY29uc3Qgc3RlcHMgPSBNYXRoLm1heCgxLCBNYXRoLnJvdW5kKHNlY29uZHMgLyBkdCkpO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgc3RlcHM7IGkrKykge1xuICAgICAgdGhpcy50aWNrU2ltdWxhdGlvbihkdCk7XG4gICAgfVxuICAgIHRoaXMucmVuZGVyRHluYW1pY0xheWVycygpO1xuICAgIHRoaXMuZW1pdEh1ZCgpO1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVMYXlvdXQodzogbnVtYmVyLCBoOiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLnZpZXdXID0gTWF0aC5tYXgoMzIwLCB3KTtcbiAgICB0aGlzLnZpZXdIID0gTWF0aC5tYXgoMjgwLCBoKTtcblxuICAgIC8vIENvdmVyLXNjYWxlIGJhY2tncm91bmRcbiAgICBpZiAodGhpcy5iZ0ltYWdlKSB7XG4gICAgICB0aGlzLmJnSW1hZ2Uuc2V0UG9zaXRpb24odGhpcy52aWV3VyAqIDAuNSwgdGhpcy52aWV3SCAqIDAuNSk7XG4gICAgICBjb25zdCBzY2FsZVggPSB0aGlzLnZpZXdXIC8gdGhpcy5iZ0ltYWdlLndpZHRoO1xuICAgICAgY29uc3Qgc2NhbGVZID0gdGhpcy52aWV3SCAvIHRoaXMuYmdJbWFnZS5oZWlnaHQ7XG4gICAgICBjb25zdCBzY2FsZSA9IE1hdGgubWF4KHNjYWxlWCwgc2NhbGVZKTtcbiAgICAgIHRoaXMuYmdJbWFnZS5zZXRTY2FsZShzY2FsZSk7XG4gICAgfVxuXG4gICAgY29uc3QgY29tcGFjdCA9IHRoaXMudmlld0ggPCA0NjA7XG4gICAgY29uc3QgdG9wU2FmZSA9IGNvbXBhY3QgPyA2NCA6IDg4O1xuICAgIGNvbnN0IGJvdHRvbVNhZmUgPSBjb21wYWN0ID8gNzAgOiA5MjtcbiAgICBjb25zdCB1c2FibGVIID0gTWF0aC5tYXgoMTYwLCB0aGlzLnZpZXdIIC0gdG9wU2FmZSAtIGJvdHRvbVNhZmUpO1xuXG4gICAgdGhpcy5iZWx0TGVmdCA9IE1hdGgucm91bmQoTWF0aC5tYXgoNDgsIHRoaXMudmlld1cgKiAwLjA2NSkpO1xuICAgIHRoaXMuYmVsdFJpZ2h0ID0gTWF0aC5yb3VuZChNYXRoLm1pbih0aGlzLnZpZXdXIC0gNTYsIHRoaXMudmlld1cgKiAwLjkyNSkpO1xuXG4gICAgY29uc3QgY2VudGVyWSA9IHRvcFNhZmUgKyB1c2FibGVIICogMC41O1xuICAgIGNvbnN0IGxhbmVHYXAgPSBNYXRoLm1pbigxMTgsIHVzYWJsZUggKiAwLjI4NSk7XG4gICAgdGhpcy5sYW5lSGVpZ2h0ID0gTWF0aC5yb3VuZChNYXRoLm1pbig4MiwgbGFuZUdhcCAqIDAuNzIpKTtcbiAgICB0aGlzLmxhbmVZcyA9IFtcbiAgICAgIE1hdGgucm91bmQoY2VudGVyWSAtIGxhbmVHYXApLFxuICAgICAgTWF0aC5yb3VuZChjZW50ZXJZKSxcbiAgICAgIE1hdGgucm91bmQoY2VudGVyWSArIGxhbmVHYXApLFxuICAgIF07XG5cbiAgICBpZiAoY29tcGFjdCkge1xuICAgICAgdGhpcy52YXRQb3NpdGlvbnMgPSBbXG4gICAgICAgIHsgeDogTWF0aC5yb3VuZCh0aGlzLnZpZXdXICogMC4zMiksIHk6IE1hdGgucm91bmQodG9wU2FmZSArIDE4KSB9LFxuICAgICAgICB7IHg6IE1hdGgucm91bmQodGhpcy52aWV3VyAqIDAuNjgpLCB5OiBNYXRoLnJvdW5kKHRoaXMudmlld0ggLSBib3R0b21TYWZlIC0gMTYpIH0sXG4gICAgICBdO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnZhdFBvc2l0aW9ucyA9IFtcbiAgICAgICAgeyB4OiBNYXRoLnJvdW5kKHRoaXMudmlld1cgKiAwLjM0KSwgeTogTWF0aC5yb3VuZChNYXRoLm1heCh0b3BTYWZlICsgMjIsIHRoaXMubGFuZVlzWzBdIC0gdGhpcy5sYW5lSGVpZ2h0ICogMS4xOCkpIH0sXG4gICAgICAgIHsgeDogTWF0aC5yb3VuZCh0aGlzLnZpZXdXICogMC42NiksIHk6IE1hdGgucm91bmQoTWF0aC5taW4odGhpcy52aWV3SCAtIGJvdHRvbVNhZmUgLSAyMiwgdGhpcy5sYW5lWXNbMl0gKyB0aGlzLmxhbmVIZWlnaHQgKiAxLjA1KSkgfSxcbiAgICAgIF07XG4gICAgfVxuXG4gICAgY29uc3QgdmF0U2NhbGUgPSBNYXRoLm1pbigwLjMyLCBNYXRoLm1heCgwLjE2LCAodGhpcy5sYW5lSGVpZ2h0ICogMS40MikgLyA1MTIpKTtcbiAgICB0aGlzLnZhdFNwcml0ZXMuZm9yRWFjaCgodmF0LCBpZHgpID0+IHtcbiAgICAgIHZhdC5zZXRQb3NpdGlvbih0aGlzLnZhdFBvc2l0aW9uc1tpZHhdLngsIHRoaXMudmF0UG9zaXRpb25zW2lkeF0ueSk7XG4gICAgICB2YXQuc2V0U2NhbGUodmF0U2NhbGUpO1xuICAgIH0pO1xuXG4gICAgLy8gUmVwb3NpdGlvbiBleGlzdGluZyBtb3ZpbmcgaXRlbXMgdG8gdGhlaXIgdXBkYXRlZCBsYW5lIFlcbiAgICBmb3IgKGNvbnN0IGl0ZW0gb2YgdGhpcy5pdGVtcykge1xuICAgICAgaWYgKGl0ZW0uc3RhdGUgPT09ICdtb3ZpbmcnKSB7XG4gICAgICAgIGl0ZW0ueSA9IHRoaXMubGFuZVlzW2l0ZW0ubGFuZV07XG4gICAgICAgIGl0ZW0uc3ByaXRlLnNldFBvc2l0aW9uKGl0ZW0ueCwgaXRlbS55KTtcbiAgICAgICAgaXRlbS5zcHJpdGUuc2V0U2NhbGUodGhpcy5nZXRTcHJpdGVTY2FsZShpdGVtLmtpbmQpKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICBmb3IgKGNvbnN0IHogb2YgdGhpcy5hY2lkWm9uZXMpIHtcbiAgICAgIHoueSA9IHRoaXMubGFuZVlzW3oubGFuZV07XG4gICAgICB6LnJhZGl1cyA9IE1hdGgubWF4KDM4LCB0aGlzLmxhbmVIZWlnaHQgKiAwLjYyKTtcbiAgICB9XG5cbiAgICB0aGlzLmFybS54ID0gUGhhc2VyLk1hdGguQ2xhbXAodGhpcy5hcm0ueCwgdGhpcy5iZWx0TGVmdCwgdGhpcy5iZWx0UmlnaHQpO1xuICAgIHRoaXMuYXJtLnRhcmdldFggPSBQaGFzZXIuTWF0aC5DbGFtcCh0aGlzLmFybS50YXJnZXRYLCB0aGlzLmJlbHRMZWZ0LCB0aGlzLmJlbHRSaWdodCk7XG4gIH1cblxuICBwcml2YXRlIGdldFNwcml0ZVNjYWxlKGtpbmQ6IENvbXBvbmVudEtpbmQpOiBudW1iZXIge1xuICAgIGNvbnN0IGJhc2VTaXplID0gdGhpcy5sYW5lSGVpZ2h0ICogMC44NjtcbiAgICBpZiAoa2luZCA9PT0gJ3RveGljX2NsdW1wJykge1xuICAgICAgLy8gNTEyeDUxMiB0ZXh0dXJlIHdpdGggMjg1cHggYm9keSAtPiBtYWtlIGl0IG5vdGljZWFibHkgbGFyZ2VyIHRoYW4gbm9ybWFsIHBhcnRzXG4gICAgICByZXR1cm4gKGJhc2VTaXplICogMS40OCkgLyAyODU7XG4gICAgfVxuICAgIHJldHVybiBiYXNlU2l6ZSAvIDI0NTtcbiAgfVxuXG4gIHB1YmxpYyB1cGRhdGUoX3RpbWU6IG51bWJlciwgZGVsdGE6IG51bWJlcik6IHZvaWQge1xuICAgIGlmICh0aGlzLmlzUGF1c2VkU2ltKSByZXR1cm47XG4gICAgY29uc3QgZHQgPSBNYXRoLm1pbigwLjA1LCBkZWx0YSAvIDEwMDApO1xuICAgIHRoaXMudGlja1NpbXVsYXRpb24oZHQpO1xuICAgIHRoaXMucmVuZGVyRHluYW1pY0xheWVycygpO1xuXG4gICAgdGhpcy5odWRTeW5jQWNjdW0gKz0gZHQ7XG4gICAgaWYgKHRoaXMuaHVkU3luY0FjY3VtID49IDAuMSkge1xuICAgICAgdGhpcy5odWRTeW5jQWNjdW0gPSAwO1xuICAgICAgdGhpcy5lbWl0SHVkKCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSB0aWNrU2ltdWxhdGlvbihkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgYmFzZUJlbHRTcGVlZCA9IHRoaXMuc2NyZWVuID09PSAncGxheWluZydcbiAgICAgID8gTWF0aC5taW4oMjM1LCA4NCArICh0aGlzLndhdmUgLSAxKSAqIDE0KVxuICAgICAgOiA2ODtcbiAgICB0aGlzLmJlbHRPZmZzZXQgPSAodGhpcy5iZWx0T2Zmc2V0ICsgYmFzZUJlbHRTcGVlZCAqIGR0KSAlIDQ0O1xuXG4gICAgLy8gR2VudGxlIHZhdCByb3RhdGlvblxuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgdGhpcy52YXRTcHJpdGVzLmxlbmd0aDsgaSsrKSB7XG4gICAgICB0aGlzLnZhdFNwcml0ZXNbaV0ucm90YXRpb24gKz0gKGkgPT09IDAgPyAwLjM1IDogLTAuMzUpICogZHQ7XG4gICAgfVxuXG4gICAgLy8gVXBkYXRlIHNvcnRpbmcgYXJtIGtpbmVtYXRpY3NcbiAgICBjb25zdCBhcm1TcGVlZE11bHQgPSAxICsgdGhpcy51cGdyYWRlcy5hcm1zICogMC4zNDtcbiAgICBpZiAodGhpcy5hcm0uY29vbGRvd24gPiAwKSB7XG4gICAgICB0aGlzLmFybS5jb29sZG93biA9IE1hdGgubWF4KDAsIHRoaXMuYXJtLmNvb2xkb3duIC0gZHQgKiBhcm1TcGVlZE11bHQpO1xuICAgIH1cbiAgICBjb25zdCBsZXJwUmF0ZSA9IE1hdGgubWluKDEsIGR0ICogMTQgKiBhcm1TcGVlZE11bHQpO1xuICAgIHRoaXMuYXJtLnggKz0gKHRoaXMuYXJtLnRhcmdldFggLSB0aGlzLmFybS54KSAqIGxlcnBSYXRlO1xuXG4gICAgaWYgKHRoaXMuYXJtLmV4dGVuZGluZykge1xuICAgICAgdGhpcy5hcm0ucmVhY2hQcm9ncmVzcyA9IE1hdGgubWluKDEsIHRoaXMuYXJtLnJlYWNoUHJvZ3Jlc3MgKyBkdCAqIDkuNSAqIGFybVNwZWVkTXVsdCk7XG4gICAgICBpZiAodGhpcy5hcm0ucmVhY2hQcm9ncmVzcyA+PSAxKSB7XG4gICAgICAgIHRoaXMuYXJtLmV4dGVuZGluZyA9IGZhbHNlO1xuICAgICAgfVxuICAgIH0gZWxzZSBpZiAodGhpcy5hcm0ucmVhY2hQcm9ncmVzcyA+IDApIHtcbiAgICAgIHRoaXMuYXJtLnJlYWNoUHJvZ3Jlc3MgPSBNYXRoLm1heCgwLCB0aGlzLmFybS5yZWFjaFByb2dyZXNzIC0gZHQgKiA1LjIgKiBhcm1TcGVlZE11bHQpO1xuICAgIH1cbiAgICBpZiAodGhpcy5hcm0uYmVhbUFscGhhID4gMCkge1xuICAgICAgdGhpcy5hcm0uYmVhbUFscGhhID0gTWF0aC5tYXgoMCwgdGhpcy5hcm0uYmVhbUFscGhhIC0gZHQgKiAzLjgpO1xuICAgIH1cblxuICAgIC8vIFVwZGF0ZSBwYXJ0aWNsZXNcbiAgICBmb3IgKGxldCBpID0gdGhpcy5wYXJ0aWNsZXMubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IHAgPSB0aGlzLnBhcnRpY2xlc1tpXTtcbiAgICAgIHAubGlmZSAtPSBkdDtcbiAgICAgIGlmIChwLmxpZmUgPD0gMCkge1xuICAgICAgICB0aGlzLnBhcnRpY2xlcy5zcGxpY2UoaSwgMSk7XG4gICAgICAgIGNvbnRpbnVlO1xuICAgICAgfVxuICAgICAgcC54ICs9IHAudnggKiBkdDtcbiAgICAgIHAueSArPSBwLnZ5ICogZHQ7XG4gICAgICBwLnZ4ICo9IDAuOTQ7XG4gICAgICBwLnZ5ICo9IDAuOTQ7XG4gICAgfVxuXG4gICAgaWYgKHRoaXMuc2NyZWVuID09PSAndGl0bGUnKSB7XG4gICAgICB0aGlzLnNwYXduVGltZXIgLT0gZHQ7XG4gICAgICBpZiAodGhpcy5zcGF3blRpbWVyIDw9IDAgJiYgdGhpcy5pdGVtcy5sZW5ndGggPCA3KSB7XG4gICAgICAgIHRoaXMuc3Bhd25UaW1lciA9IDEuNjtcbiAgICAgICAgY29uc3Qga2luZHM6IENvbXBvbmVudEtpbmRbXSA9IFsnZGFtYWdlZF9wcm90ZWluJywgJ3dvcm5fb3JnYW5lbGxlJywgJ2hlYWx0aHlfZW56eW1lJywgJ2hlYWx0aHlfcmlib3NvbWUnXTtcbiAgICAgICAgY29uc3QgayA9IGtpbmRzW01hdGguZmxvb3IoTWF0aC5yYW5kb20oKSAqIGtpbmRzLmxlbmd0aCldO1xuICAgICAgICBjb25zdCBsYW5lID0gTWF0aC5mbG9vcihNYXRoLnJhbmRvbSgpICogMyk7XG4gICAgICAgIHRoaXMuc3Bhd25Db21wb25lbnQoaywgbGFuZSwgdGhpcy5iZWx0TGVmdCAtIDI0KTtcbiAgICAgIH1cbiAgICAgIGZvciAobGV0IGkgPSB0aGlzLml0ZW1zLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICAgIGNvbnN0IGl0ID0gdGhpcy5pdGVtc1tpXTtcbiAgICAgICAgaXQueCArPSBiYXNlQmVsdFNwZWVkICogZHQ7XG4gICAgICAgIGl0LndvYmJsZVBoYXNlICs9IGR0ICogMztcbiAgICAgICAgaXQuc3ByaXRlLnNldFBvc2l0aW9uKGl0LngsIGl0LnkgKyBNYXRoLnNpbihpdC53b2JibGVQaGFzZSkgKiAyKTtcbiAgICAgICAgaWYgKGl0LnggPiB0aGlzLmJlbHRSaWdodCArIDMwKSB7XG4gICAgICAgICAgdGhpcy5yZW1vdmVJdGVtQXQoaSk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuXG4gICAgdGhpcy5lbGFwc2VkU2VjICs9IGR0O1xuICAgIGNvbnN0IG5ld1dhdmUgPSAxICsgTWF0aC5mbG9vcih0aGlzLmVsYXBzZWRTZWMgLyAyNCk7XG4gICAgaWYgKG5ld1dhdmUgPiB0aGlzLndhdmUpIHtcbiAgICAgIHRoaXMud2F2ZSA9IG5ld1dhdmU7XG4gICAgICB0aGlzLnNwYXduUG9wdXAodGhpcy52aWV3VyAqIDAuNSwgdGhpcy5sYW5lWXNbMV0gLSAzMiwgYFdBVkUgJHt0aGlzLndhdmV9IFx1MjAyMiBTVFJFU1MgUklTSU5HYCwgJyM0Y2Q3ZmYnKTtcbiAgICAgIHRoaXMuZW1pdEh1ZCgpO1xuICAgIH1cblxuICAgIC8vIEZhc3RpbmcgLyBNYWludGVuYW5jZSBXaW5kb3cgdGltZXJcbiAgICB0aGlzLmZhc3RpbmdUaW1lciAtPSBkdDtcbiAgICBpZiAodGhpcy5mYXN0aW5nVGltZXIgPD0gMCkge1xuICAgICAgdGhpcy5mYXN0aW5nQWN0aXZlID0gIXRoaXMuZmFzdGluZ0FjdGl2ZTtcbiAgICAgIHRoaXMuZmFzdGluZ1RpbWVyID0gdGhpcy5mYXN0aW5nQWN0aXZlID8gdGhpcy5mYXN0aW5nRHVyYXRpb24gOiB0aGlzLmZhc3RpbmdJbnRlcnZhbDtcbiAgICAgIGlmICh0aGlzLmZhc3RpbmdBY3RpdmUpIHtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5KCdmYXN0aW5nJyk7XG4gICAgICAgIHRoaXMuc3Bhd25Qb3B1cCh0aGlzLnZpZXdXICogMC41LCB0aGlzLmxhbmVZc1swXSAtIDI2LCAnRkFTVElORyBXSU5ET1cgXHUyMDIyIDJcdTAwRDcgQU1JTk8gQUNJRFMhJywgJyNhN2ZmM2QnKTtcbiAgICAgIH1cbiAgICAgIHRoaXMuZW1pdEh1ZCgpO1xuICAgIH1cblxuICAgIC8vIFNwYXduIGNvbnZleW9yIGl0ZW1zXG4gICAgdGhpcy5zcGF3blRpbWVyIC09IGR0O1xuICAgIGlmICh0aGlzLnNwYXduVGltZXIgPD0gMCkge1xuICAgICAgY29uc3QgaW50ZXJ2YWwgPSBNYXRoLm1heCgwLjcyLCAxLjg1IC0gKHRoaXMud2F2ZSAtIDEpICogMC4xNCk7XG4gICAgICB0aGlzLnNwYXduVGltZXIgPSBpbnRlcnZhbCAqICgwLjg1ICsgTWF0aC5yYW5kb20oKSAqIDAuMyk7XG4gICAgICB0aGlzLnNwYXduV2F2ZUNvbXBvbmVudCgpO1xuICAgIH1cblxuICAgIC8vIFNwYXduIEFjaWQgSGF6YXJkIFpvbmVzIChXYXZlIDIrKVxuICAgIGlmICh0aGlzLndhdmUgPj0gMikge1xuICAgICAgdGhpcy5hY2lkU3Bhd25UaW1lciAtPSBkdDtcbiAgICAgIGlmICh0aGlzLmFjaWRTcGF3blRpbWVyIDw9IDAgJiYgdGhpcy5hY2lkWm9uZXMubGVuZ3RoIDwgMikge1xuICAgICAgICB0aGlzLmFjaWRTcGF3blRpbWVyID0gTWF0aC5tYXgoOC41LCAxNSAtIHRoaXMud2F2ZSAqIDAuOSk7XG4gICAgICAgIHRoaXMuc3Bhd25BY2lkWm9uZSgpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIFVwZGF0ZSBBY2lkIFpvbmVzXG4gICAgY29uc3QgYWNpZENsZWFyTXVsdCA9IDEgKyB0aGlzLnVwZ3JhZGVzLmFjaWQgKiAwLjQ1O1xuICAgIGZvciAobGV0IGkgPSB0aGlzLmFjaWRab25lcy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3QgeiA9IHRoaXMuYWNpZFpvbmVzW2ldO1xuICAgICAgei5yZW1haW5pbmcgLT0gZHQgKiBhY2lkQ2xlYXJNdWx0O1xuICAgICAgei5waGFzZSArPSBkdCAqIDQuNTtcbiAgICAgIGlmICh6LnJlbWFpbmluZyA8PSAwKSB7XG4gICAgICAgIHouZ2Z4LmRlc3Ryb3koKTtcbiAgICAgICAgdGhpcy5hY2lkWm9uZXMuc3BsaWNlKGksIDEpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIFVwZGF0ZSBDb252ZXlvciBJdGVtc1xuICAgIGZvciAobGV0IGkgPSB0aGlzLml0ZW1zLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCBpdCA9IHRoaXMuaXRlbXNbaV07XG4gICAgICBpdC53b2JibGVQaGFzZSArPSBkdCAqIDMuNTtcblxuICAgICAgaWYgKGl0LnN0YXRlID09PSAnYmFnZ2VkJykge1xuICAgICAgICBpdC5iYWdQcm9ncmVzcyArPSBkdCAqICgyLjEgKyB0aGlzLnVwZ3JhZGVzLmFybXMgKiAwLjM1KTtcbiAgICAgICAgY29uc3QgdmF0ID0gdGhpcy52YXRQb3NpdGlvbnNbaXQudGFyZ2V0VmF0SW5kZXhdO1xuICAgICAgICBjb25zdCB0ID0gTWF0aC5taW4oMSwgaXQuYmFnUHJvZ3Jlc3MpO1xuICAgICAgICBjb25zdCBlYXNlID0gMSAtIE1hdGgucG93KDEgLSB0LCAzKTtcbiAgICAgICAgY29uc3QgYXJjTGlmdCA9IE1hdGguc2luKHQgKiBNYXRoLlBJKSAqIDM0O1xuICAgICAgICBpdC54ID0gUGhhc2VyLk1hdGguTGluZWFyKGl0LmJhZ1N0YXJ0WCwgdmF0LngsIGVhc2UpO1xuICAgICAgICBpdC55ID0gUGhhc2VyLk1hdGguTGluZWFyKGl0LmJhZ1N0YXJ0WSwgdmF0LnksIGVhc2UpIC0gYXJjTGlmdDtcbiAgICAgICAgaXQuc3ByaXRlLnNldFBvc2l0aW9uKGl0LngsIGl0LnkpO1xuICAgICAgICBpdC5zcHJpdGUuc2V0U2NhbGUodGhpcy5nZXRTcHJpdGVTY2FsZShpdC5raW5kKSAqICgxIC0gdCAqIDAuNDUpKTtcbiAgICAgICAgaXQuc3ByaXRlLnJvdGF0aW9uICs9IGR0ICogMy4yO1xuXG4gICAgICAgIGlmIChpdC5iYWdQcm9ncmVzcyA+PSAxKSB7XG4gICAgICAgICAgdGhpcy5jb21wbGV0ZUx5c29zb21lRnVzaW9uKGl0KTtcbiAgICAgICAgICB0aGlzLnJlbW92ZUl0ZW1BdChpKTtcbiAgICAgICAgfVxuICAgICAgICBjb250aW51ZTtcbiAgICAgIH1cblxuICAgICAgLy8gTW92aW5nIGFsb25nIGJlbHRcbiAgICAgIGxldCBtb3ZlRmFjdG9yID0gMTtcbiAgICAgIGlmIChpdC5raW5kID09PSAndG94aWNfY2x1bXAnKSBtb3ZlRmFjdG9yID0gMC42MjtcbiAgICAgIGlmIChpdC5xdWFyYW50aW5lZCkge1xuICAgICAgICBtb3ZlRmFjdG9yID0gMC4xNDtcbiAgICAgICAgaXQucXVhcmFudGluZVRpbWVyIC09IGR0O1xuICAgICAgICBpZiAoaXQucXVhcmFudGluZVRpbWVyIDw9IDApIHtcbiAgICAgICAgICBpdC5xdWFyYW50aW5lZCA9IGZhbHNlO1xuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIGl0LnggKz0gaXQuc3BlZWQgKiBtb3ZlRmFjdG9yICogZHQ7XG4gICAgICBsZXQgaml0dGVyWCA9IDA7XG4gICAgICBsZXQgaml0dGVyWSA9IE1hdGguc2luKGl0LndvYmJsZVBoYXNlKSAqIDI7XG5cbiAgICAgIC8vIFRveGljIGNsdW1wIHRhZy10ZWFtIGRlY2F5XG4gICAgICBpZiAoaXQua2luZCA9PT0gJ3RveGljX2NsdW1wJyAmJiBpdC50YWdDb3VudCA+IDApIHtcbiAgICAgICAgaXQudGFnRGVjYXlUaW1lciAtPSBkdDtcbiAgICAgICAgaWYgKGl0LnRhZ0RlY2F5VGltZXIgPD0gMCkge1xuICAgICAgICAgIGl0LnRhZ0NvdW50ID0gTWF0aC5tYXgoMCwgaXQudGFnQ291bnQgLSAxKTtcbiAgICAgICAgICBpdC50YWdEZWNheVRpbWVyID0gMi42O1xuICAgICAgICAgIHRoaXMuc3Bhd25CdXJzdChpdC54LCBpdC55LCAweDRhZjJjOCwgNik7XG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgLy8gRGlzZ3Vpc2VkIHZpcmFsIGludHJ1ZGVyIHN1YnRsZSBnbGl0Y2ggc2hpbW1lclxuICAgICAgaWYgKGl0LmtpbmQgPT09ICd2aXJhbF9pbnRydWRlcicgJiYgIWl0LnF1YXJhbnRpbmVkKSB7XG4gICAgICAgIGl0LmdsaXRjaFRpbWVyIC09IGR0O1xuICAgICAgICBjb25zdCBzY2FuUmF0ZSA9IDEuMjUgLSB0aGlzLnVwZ3JhZGVzLnNjYW5uZXIgKiAwLjI4O1xuICAgICAgICBpZiAoaXQuZ2xpdGNoVGltZXIgPD0gMCkge1xuICAgICAgICAgIGl0LmdsaXRjaFRpbWVyID0gTWF0aC5tYXgoMC41NSwgc2NhblJhdGUpO1xuICAgICAgICAgIGl0LmdsaXRjaEZsYXNoID0gMC4yOCArIHRoaXMudXBncmFkZXMuc2Nhbm5lciAqIDAuMTI7XG4gICAgICAgIH1cbiAgICAgICAgaWYgKGl0LmdsaXRjaEZsYXNoID4gMCkge1xuICAgICAgICAgIGl0LmdsaXRjaEZsYXNoID0gTWF0aC5tYXgoMCwgaXQuZ2xpdGNoRmxhc2ggLSBkdCk7XG4gICAgICAgICAgaml0dGVyWCA9IChNYXRoLnJhbmRvbSgpIC0gMC41KSAqICg1ICsgdGhpcy51cGdyYWRlcy5zY2FubmVyICogMik7XG4gICAgICAgICAgaml0dGVyWSArPSAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiA0O1xuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIGl0LnNwcml0ZS5zZXRQb3NpdGlvbihpdC54ICsgaml0dGVyWCwgaXQueSArIGppdHRlclkpO1xuICAgICAgaWYgKGl0LmtpbmQgPT09ICd0b3hpY19jbHVtcCcpIHtcbiAgICAgICAgaXQuc3ByaXRlLnJvdGF0aW9uICs9IGR0ICogMC40NTtcbiAgICAgIH1cblxuICAgICAgLy8gQ2hlY2sgQ2VsbCBHYXRlIGV4aXQgb24gcmlnaHRcbiAgICAgIGlmIChpdC54ID49IHRoaXMuYmVsdFJpZ2h0IC0gMTApIHtcbiAgICAgICAgdGhpcy5oYW5kbGVHYXRlRXhpdChpdCk7XG4gICAgICAgIHRoaXMucmVtb3ZlSXRlbUF0KGkpO1xuICAgICAgfVxuICAgIH1cblxuICAgIGlmICh0aGlzLmVmZmljaWVuY3kgPD0gMCkge1xuICAgICAgdGhpcy50cmlnZ2VyR2FtZU92ZXIoKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHNwYXduV2F2ZUNvbXBvbmVudCgpOiB2b2lkIHtcbiAgICAvLyBQaWNrIGEgbGFuZSB3aXRob3V0IGEgdmVyeSByZWNlbnQgc3Bhd24gbmVhciBiZWx0TGVmdFxuICAgIGNvbnN0IGNhbmRpZGF0ZUxhbmVzID0gWzAsIDEsIDJdLmZpbHRlcigobGFuZSkgPT4ge1xuICAgICAgcmV0dXJuICF0aGlzLml0ZW1zLnNvbWUoXG4gICAgICAgIChpdCkgPT4gaXQuc3RhdGUgPT09ICdtb3ZpbmcnICYmIGl0LmxhbmUgPT09IGxhbmUgJiYgaXQueCA8IHRoaXMuYmVsdExlZnQgKyAxMTUsXG4gICAgICApO1xuICAgIH0pO1xuICAgIGlmIChjYW5kaWRhdGVMYW5lcy5sZW5ndGggPT09IDApIHJldHVybjtcbiAgICBjb25zdCBsYW5lID0gY2FuZGlkYXRlTGFuZXNbTWF0aC5mbG9vcihNYXRoLnJhbmRvbSgpICogY2FuZGlkYXRlTGFuZXMubGVuZ3RoKV07XG5cbiAgICBjb25zdCByID0gTWF0aC5yYW5kb20oKTtcbiAgICBsZXQga2luZDogQ29tcG9uZW50S2luZDtcblxuICAgIGlmICh0aGlzLndhdmUgPT09IDEpIHtcbiAgICAgIGlmIChyIDwgMC4zMikga2luZCA9ICdkYW1hZ2VkX3Byb3RlaW4nO1xuICAgICAgZWxzZSBpZiAociA8IDAuNjApIGtpbmQgPSAnd29ybl9vcmdhbmVsbGUnO1xuICAgICAgZWxzZSBpZiAociA8IDAuODApIGtpbmQgPSAnaGVhbHRoeV9lbnp5bWUnO1xuICAgICAgZWxzZSBraW5kID0gJ2hlYWx0aHlfcmlib3NvbWUnO1xuICAgIH0gZWxzZSB7XG4gICAgICBjb25zdCBjbHVtcENoYW5jZSA9IE1hdGgubWluKDAuMTgsIDAuMDggKyAodGhpcy53YXZlIC0gMikgKiAwLjAyNSk7XG4gICAgICBjb25zdCB2aXJ1c0NoYW5jZSA9IE1hdGgubWluKDAuMjIsIDAuMTEgKyAodGhpcy53YXZlIC0gMikgKiAwLjAyNSk7XG4gICAgICBpZiAociA8IGNsdW1wQ2hhbmNlKSBraW5kID0gJ3RveGljX2NsdW1wJztcbiAgICAgIGVsc2UgaWYgKHIgPCBjbHVtcENoYW5jZSArIHZpcnVzQ2hhbmNlKSBraW5kID0gJ3ZpcmFsX2ludHJ1ZGVyJztcbiAgICAgIGVsc2UgaWYgKHIgPCBjbHVtcENoYW5jZSArIHZpcnVzQ2hhbmNlICsgMC4yNSkga2luZCA9ICdkYW1hZ2VkX3Byb3RlaW4nO1xuICAgICAgZWxzZSBpZiAociA8IGNsdW1wQ2hhbmNlICsgdmlydXNDaGFuY2UgKyAwLjQ3KSBraW5kID0gJ3dvcm5fb3JnYW5lbGxlJztcbiAgICAgIGVsc2UgaWYgKHIgPCBjbHVtcENoYW5jZSArIHZpcnVzQ2hhbmNlICsgMC43NCkga2luZCA9ICdoZWFsdGh5X2VuenltZSc7XG4gICAgICBlbHNlIGtpbmQgPSAnaGVhbHRoeV9yaWJvc29tZSc7XG4gICAgfVxuXG4gICAgdGhpcy5zcGF3bkNvbXBvbmVudChraW5kLCBsYW5lLCB0aGlzLmJlbHRMZWZ0IC0gMTgpO1xuICB9XG5cbiAgcHJpdmF0ZSBzcGF3bkNvbXBvbmVudChraW5kOiBDb21wb25lbnRLaW5kLCBsYW5lOiBudW1iZXIsIHg6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IHkgPSB0aGlzLmxhbmVZc1tsYW5lXTtcbiAgICBjb25zdCBkaXNndWlzZUtleTogJ2hlYWx0aHlfZW56eW1lJyB8ICdoZWFsdGh5X3JpYm9zb21lJyA9XG4gICAgICBNYXRoLnJhbmRvbSgpIDwgMC41ID8gJ2hlYWx0aHlfZW56eW1lJyA6ICdoZWFsdGh5X3JpYm9zb21lJztcbiAgICBjb25zdCB0ZXh0dXJlS2V5ID0ga2luZCA9PT0gJ3ZpcmFsX2ludHJ1ZGVyJyA/IGRpc2d1aXNlS2V5IDoga2luZDtcblxuICAgIGNvbnN0IHNwcml0ZSA9IHRoaXMuYWRkLmltYWdlKHgsIHksIHRleHR1cmVLZXkpXG4gICAgICAuc2V0T3JpZ2luKDAuNSwgMC41KVxuICAgICAgLnNldFNjYWxlKHRoaXMuZ2V0U3ByaXRlU2NhbGUoa2luZCkpXG4gICAgICAuc2V0RGVwdGgoOCk7XG5cbiAgICBjb25zdCBvdmVybGF5R2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCgxMik7XG4gICAgY29uc3Qgc3BlZWQgPSBNYXRoLm1pbigyMzUsIDg0ICsgKHRoaXMud2F2ZSAtIDEpICogMTQpICogKDAuOTQgKyBNYXRoLnJhbmRvbSgpICogMC4xMik7XG5cbiAgICB0aGlzLml0ZW1zLnB1c2goe1xuICAgICAgaWQ6IHRoaXMubmV4dEl0ZW1JZCsrLFxuICAgICAga2luZCxcbiAgICAgIGxhbmUsXG4gICAgICB4LFxuICAgICAgeSxcbiAgICAgIHNwZWVkLFxuICAgICAgc3ByaXRlLFxuICAgICAgb3ZlcmxheUdmeCxcbiAgICAgIHN0YXRlOiAnbW92aW5nJyxcbiAgICAgIHRhZ0NvdW50OiAwLFxuICAgICAgdGFnc05lZWRlZDoga2luZCA9PT0gJ3RveGljX2NsdW1wJyA/IDMgOiAxLFxuICAgICAgdGFnRGVjYXlUaW1lcjogMCxcbiAgICAgIGRpc2d1aXNlS2V5LFxuICAgICAgcXVhcmFudGluZWQ6IGZhbHNlLFxuICAgICAgcXVhcmFudGluZVRpbWVyOiAwLFxuICAgICAgZ2xpdGNoVGltZXI6IDAuNyArIE1hdGgucmFuZG9tKCkgKiAwLjYsXG4gICAgICBnbGl0Y2hGbGFzaDogMCxcbiAgICAgIGJhZ1Byb2dyZXNzOiAwLFxuICAgICAgYmFnU3RhcnRYOiB4LFxuICAgICAgYmFnU3RhcnRZOiB5LFxuICAgICAgdGFyZ2V0VmF0SW5kZXg6IGxhbmUgPT09IDIgPyAxIDogMCxcbiAgICAgIHdvYmJsZVBoYXNlOiBNYXRoLnJhbmRvbSgpICogTWF0aC5QSSAqIDIsXG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIHNwYXduQWNpZFpvbmUoKTogdm9pZCB7XG4gICAgY29uc3QgbGFuZSA9IE1hdGguZmxvb3IoTWF0aC5yYW5kb20oKSAqIDMpO1xuICAgIGNvbnN0IG1hcmdpbiA9IE1hdGgubWF4KDEyMCwgKHRoaXMuYmVsdFJpZ2h0IC0gdGhpcy5iZWx0TGVmdCkgKiAwLjIyKTtcbiAgICBjb25zdCB4ID0gUGhhc2VyLk1hdGguQmV0d2VlbihNYXRoLnJvdW5kKHRoaXMuYmVsdExlZnQgKyBtYXJnaW4pLCBNYXRoLnJvdW5kKHRoaXMuYmVsdFJpZ2h0IC0gbWFyZ2luKSk7XG4gICAgY29uc3QgeSA9IHRoaXMubGFuZVlzW2xhbmVdO1xuICAgIGNvbnN0IHJhZGl1cyA9IE1hdGgubWF4KDQwLCB0aGlzLmxhbmVIZWlnaHQgKiAwLjY0KTtcbiAgICBjb25zdCBtYXhEdXJhdGlvbiA9IDguNTtcblxuICAgIGNvbnN0IGdmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoNik7XG4gICAgdGhpcy5hY2lkWm9uZXMucHVzaCh7XG4gICAgICBpZDogdGhpcy5uZXh0SXRlbUlkKyssXG4gICAgICBsYW5lLFxuICAgICAgeCxcbiAgICAgIHksXG4gICAgICByYWRpdXMsXG4gICAgICByZW1haW5pbmc6IG1heER1cmF0aW9uLFxuICAgICAgbWF4RHVyYXRpb24sXG4gICAgICBnZngsXG4gICAgICBwaGFzZTogMCxcbiAgICB9KTtcblxuICAgIHRoaXMuYXVkaW8ucGxheSgnYWNpZF9maXp6JywgeyB2b2x1bWU6IDAuNTUgfSk7XG4gICAgdGhpcy5zcGF3blBvcHVwKHgsIHkgLSAzNCwgJ0FDSUQgU1BJTEwhJywgJyNhN2ZmM2QnKTtcbiAgfVxuXG4gIHByaXZhdGUgaGFuZGxlQm9hcmRUYXAocHg6IG51bWJlciwgcHk6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcblxuICAgIC8vIENoZWNrIGlmIGNsaWNrIGlzIGJsb2NrZWQgYnkgYW4gYWN0aXZlIEFjaWQgSGF6YXJkIFpvbmVcbiAgICBmb3IgKGNvbnN0IHogb2YgdGhpcy5hY2lkWm9uZXMpIHtcbiAgICAgIGNvbnN0IGRpc3QgPSBQaGFzZXIuTWF0aC5EaXN0YW5jZS5CZXR3ZWVuKHB4LCBweSwgei54LCB6LnkpO1xuICAgICAgaWYgKGRpc3QgPD0gei5yYWRpdXMgKiAwLjkyKSB7XG4gICAgICAgIHRoaXMuYWltQXJtQXQoei54LCB6LnksIDB4YTdmZjNkKTtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5KCdlcnJvcicsIHsgdm9sdW1lOiAwLjc1IH0pO1xuICAgICAgICB0aGlzLnNwYXduQnVyc3QocHgsIHB5LCAweGE3ZmYzZCwgMTApO1xuICAgICAgICB0aGlzLnNwYXduUG9wdXAoei54LCB6LnkgLSAyOCwgJ0FDSUQgSEFaQVJEIEJMT0NLRUQhJywgJyNhN2ZmM2QnKTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIEZpbmQgY2xvc2VzdCBtb3ZpbmcgY29tcG9uZW50IHdpdGhpbiBnZW5lcm91cyB0YXAgcmFkaXVzXG4gICAgY29uc3QgaGl0UmFkaXVzID0gTWF0aC5tYXgoNDQsIHRoaXMubGFuZUhlaWdodCAqIDAuNzIpO1xuICAgIGxldCB0YXJnZXQ6IENvbnZleW9ySXRlbSB8IG51bGwgPSBudWxsO1xuICAgIGxldCBiZXN0RGlzdCA9IGhpdFJhZGl1cztcblxuICAgIGZvciAoY29uc3QgaXQgb2YgdGhpcy5pdGVtcykge1xuICAgICAgaWYgKGl0LnN0YXRlICE9PSAnbW92aW5nJykgY29udGludWU7XG4gICAgICBjb25zdCByQm9vc3QgPSBpdC5raW5kID09PSAndG94aWNfY2x1bXAnID8gMS4yNSA6IDEuMDtcbiAgICAgIGNvbnN0IGQgPSBQaGFzZXIuTWF0aC5EaXN0YW5jZS5CZXR3ZWVuKHB4LCBweSwgaXQueCwgaXQueSk7XG4gICAgICBpZiAoZCA8PSBiZXN0RGlzdCAqIHJCb29zdCkge1xuICAgICAgICBiZXN0RGlzdCA9IGQ7XG4gICAgICAgIHRhcmdldCA9IGl0O1xuICAgICAgfVxuICAgIH1cblxuICAgIGlmICghdGFyZ2V0KSByZXR1cm47XG5cbiAgICAvLyBBbHNvIGNoZWNrIGlmIHRhcmdldCBpdHNlbGYgaXMgY3VycmVudGx5IGluc2lkZSBhbiBhY2lkIHNwaWxsIHpvbmVcbiAgICBmb3IgKGNvbnN0IHogb2YgdGhpcy5hY2lkWm9uZXMpIHtcbiAgICAgIGlmIChQaGFzZXIuTWF0aC5EaXN0YW5jZS5CZXR3ZWVuKHRhcmdldC54LCB0YXJnZXQueSwgei54LCB6LnkpIDw9IHoucmFkaXVzICogMC44NSkge1xuICAgICAgICB0aGlzLmFpbUFybUF0KHRhcmdldC54LCB0YXJnZXQueSwgMHhhN2ZmM2QpO1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXkoJ2Vycm9yJywgeyB2b2x1bWU6IDAuNzUgfSk7XG4gICAgICAgIHRoaXMuc3Bhd25CdXJzdCh0YXJnZXQueCwgdGFyZ2V0LnksIDB4YTdmZjNkLCAxMCk7XG4gICAgICAgIHRoaXMuc3Bhd25Qb3B1cCh0YXJnZXQueCwgdGFyZ2V0LnkgLSAyOCwgJ0JMT0NLRUQgQlkgQUNJRCEnLCAnI2E3ZmYzZCcpO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgfVxuXG4gICAgaWYgKHRoaXMuYXJtLmNvb2xkb3duID4gMCkgcmV0dXJuO1xuICAgIHRoaXMuYXJtLmNvb2xkb3duID0gMC4yNDtcblxuICAgIGlmICh0aGlzLmFjdGl2ZVRvb2wgPT09ICd0YWcnKSB7XG4gICAgICB0aGlzLmFwcGx5QXV0b3BoYWdvc29tZVRhZyh0YXJnZXQpO1xuICAgIH0gZWxzZSBpZiAodGhpcy5hY3RpdmVUb29sID09PSAnc2hpZWxkJykge1xuICAgICAgdGhpcy5hcHBseVF1YXJhbnRpbmVTaGllbGQodGFyZ2V0KTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5hcHBseU5ldXRyYWxpemluZ1B1bHNlKHRhcmdldCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBhaW1Bcm1BdCh4OiBudW1iZXIsIHk6IG51bWJlciwgY29sb3I6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMuYXJtLnRhcmdldFggPSBQaGFzZXIuTWF0aC5DbGFtcCh4LCB0aGlzLmJlbHRMZWZ0LCB0aGlzLmJlbHRSaWdodCk7XG4gICAgdGhpcy5hcm0ucmVhY2hYID0geDtcbiAgICB0aGlzLmFybS5yZWFjaFkgPSB5O1xuICAgIHRoaXMuYXJtLmV4dGVuZGluZyA9IHRydWU7XG4gICAgdGhpcy5hcm0uYmVhbUNvbG9yID0gY29sb3I7XG4gICAgdGhpcy5hcm0uYmVhbUFscGhhID0gMTtcbiAgICB0aGlzLmFybS5iZWFtVG9YID0geDtcbiAgICB0aGlzLmFybS5iZWFtVG9ZID0geTtcbiAgfVxuXG4gIHByaXZhdGUgYXBwbHlBdXRvcGhhZ29zb21lVGFnKGl0OiBDb252ZXlvckl0ZW0pOiB2b2lkIHtcbiAgICB0aGlzLmFpbUFybUF0KGl0LngsIGl0LnksIDB4NGFmMmM4KTtcblxuICAgIGlmIChpdC5raW5kID09PSAnZGFtYWdlZF9wcm90ZWluJyB8fCBpdC5raW5kID09PSAnd29ybl9vcmdhbmVsbGUnKSB7XG4gICAgICB0aGlzLmJhZ0l0ZW1Gb3JMeXNvc29tZShpdCk7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXkoJ2J1YmJsZV9wb3AnKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBpZiAoaXQua2luZCA9PT0gJ3RveGljX2NsdW1wJykge1xuICAgICAgaXQudGFnQ291bnQgKz0gMTtcbiAgICAgIGl0LnRhZ0RlY2F5VGltZXIgPSAyLjg7XG4gICAgICB0aGlzLnNwYXduQnVyc3QoaXQueCwgaXQueSwgMHg0YWYyYzgsIDEwKTtcbiAgICAgIHRoaXMuZmxhc2hTcHJpdGUoaXQuc3ByaXRlLCAweDRhZjJjOCk7XG5cbiAgICAgIGlmIChpdC50YWdDb3VudCA+PSBpdC50YWdzTmVlZGVkKSB7XG4gICAgICAgIHRoaXMuYmFnSXRlbUZvckx5c29zb21lKGl0KTtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5KCdidWJibGVfcG9wJyk7XG4gICAgICAgIHRoaXMuc3Bhd25Qb3B1cChpdC54LCBpdC55IC0gMzQsICdNVUxUSS1CVUJCTEUgTE9DSyEnLCAnIzRhZjJjOCcpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5KCdjbHVtcF9oaXQnKTtcbiAgICAgICAgdGhpcy5zcGF3blBvcHVwKGl0LngsIGl0LnkgLSAzMCwgYFRBRyAke2l0LnRhZ0NvdW50fS8ke2l0LnRhZ3NOZWVkZWR9YCwgJyM0YWYyYzgnKTtcbiAgICAgIH1cbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBpZiAoaXQua2luZCA9PT0gJ3ZpcmFsX2ludHJ1ZGVyJykge1xuICAgICAgdGhpcy5hdWRpby5wbGF5KCdlcnJvcicpO1xuICAgICAgdGhpcy5mbGFzaFNwcml0ZShpdC5zcHJpdGUsIDB4ZjA1NmM3KTtcbiAgICAgIHRoaXMuc3Bhd25CdXJzdChpdC54LCBpdC55LCAweGYwNTZjNywgMTApO1xuICAgICAgdGhpcy5lZmZpY2llbmN5ID0gTWF0aC5tYXgoMCwgdGhpcy5lZmZpY2llbmN5IC0gNSk7XG4gICAgICB0aGlzLmNvbWJvID0gMDtcbiAgICAgIHRoaXMuc3Bhd25Qb3B1cChpdC54LCBpdC55IC0gMzAsICdVU0UgU0hJRUxEICsgUFVMU0UhJywgJyNmMDU2YzcnKTtcbiAgICAgIHRoaXMuZW1pdEh1ZCgpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIC8vIEhlYWx0aHkgbWFjaGluZXJ5IGFjY2lkZW50YWxseSB0YWdnZWQhXG4gICAgdGhpcy5hdWRpby5wbGF5KCdlcnJvcicpO1xuICAgIHRoaXMuZmxhc2hTcHJpdGUoaXQuc3ByaXRlLCAweGZmNWQ2Yyk7XG4gICAgdGhpcy5zcGF3bkJ1cnN0KGl0LngsIGl0LnksIDB4ZmY1ZDZjLCAxMik7XG4gICAgdGhpcy5lZmZpY2llbmN5ID0gTWF0aC5tYXgoMCwgdGhpcy5lZmZpY2llbmN5IC0gOCk7XG4gICAgdGhpcy5jb21ibyA9IDA7XG4gICAgdGhpcy5zcGF3blBvcHVwKGl0LngsIGl0LnkgLSAzMCwgJ0hFQUxUSFkgUEFSVCEgLTglJywgJyNmZjVkNmMnKTtcbiAgICB0aGlzLmVtaXRIdWQoKTtcbiAgfVxuXG4gIHByaXZhdGUgYXBwbHlRdWFyYW50aW5lU2hpZWxkKGl0OiBDb252ZXlvckl0ZW0pOiB2b2lkIHtcbiAgICB0aGlzLmFpbUFybUF0KGl0LngsIGl0LnksIDB4NGNkN2ZmKTtcblxuICAgIGlmIChpdC5raW5kID09PSAndmlyYWxfaW50cnVkZXInKSB7XG4gICAgICBpdC5xdWFyYW50aW5lZCA9IHRydWU7XG4gICAgICBpdC5xdWFyYW50aW5lVGltZXIgPSA4LjA7XG4gICAgICBpdC5zcHJpdGUuc2V0VGV4dHVyZSgndmlyYWxfaW50cnVkZXInKTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheSgnc2hpZWxkJyk7XG4gICAgICB0aGlzLnNwYXduQnVyc3QoaXQueCwgaXQueSwgMHg0Y2Q3ZmYsIDE0KTtcbiAgICAgIHRoaXMuc3Bhd25Qb3B1cChpdC54LCBpdC55IC0gMzIsICdRVUFSQU5USU5FRCEgVVNFIFBVTFNFJywgJyM0Y2Q3ZmYnKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBpZiAoaXQua2luZCA9PT0gJ2hlYWx0aHlfZW56eW1lJyB8fCBpdC5raW5kID09PSAnaGVhbHRoeV9yaWJvc29tZScpIHtcbiAgICAgIC8vIFNhZmUgZGlhZ25vc3RpYyBzY2FuIVxuICAgICAgdGhpcy5hdWRpby5wbGF5KCdjbGljaycsIHsgdm9sdW1lOiAwLjcgfSk7XG4gICAgICB0aGlzLnNwYXduQnVyc3QoaXQueCwgaXQueSwgMHg0YWYyYzgsIDYpO1xuICAgICAgdGhpcy5zcGF3blBvcHVwKGl0LngsIGl0LnkgLSAyNiwgJ1NDQU46IEhFQUxUSFknLCAnIzRhZjJjOCcpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIHRoaXMuYXVkaW8ucGxheSgnY2xpY2snLCB7IHZvbHVtZTogMC41IH0pO1xuICAgIHRoaXMuc3Bhd25Qb3B1cChpdC54LCBpdC55IC0gMjYsICdUQUcgV0lUSCBUT09MIDEnLCAnI2ZmYWEzMycpO1xuICB9XG5cbiAgcHJpdmF0ZSBhcHBseU5ldXRyYWxpemluZ1B1bHNlKGl0OiBDb252ZXlvckl0ZW0pOiB2b2lkIHtcbiAgICB0aGlzLmFpbUFybUF0KGl0LngsIGl0LnksIDB4ZjA1NmM3KTtcblxuICAgIGlmIChpdC5raW5kID09PSAndmlyYWxfaW50cnVkZXInKSB7XG4gICAgICBjb25zdCBib251cyA9IGl0LnF1YXJhbnRpbmVkID8gMS41IDogMS4wO1xuICAgICAgY29uc3QgYWFHYWluID0gTWF0aC5yb3VuZCgodGhpcy5mYXN0aW5nQWN0aXZlID8gMiA6IDEpICogMTYgKiBib251cyk7XG4gICAgICBjb25zdCBzY29yZUdhaW4gPSBNYXRoLnJvdW5kKCh0aGlzLmZhc3RpbmdBY3RpdmUgPyAxLjUgOiAxKSAqIDE0MCAqIGJvbnVzKTtcbiAgICAgIHRoaXMuYW1pbm9BY2lkcyArPSBhYUdhaW47XG4gICAgICB0aGlzLnNjb3JlICs9IHNjb3JlR2FpbjtcbiAgICAgIHRoaXMuZWZmaWNpZW5jeSA9IE1hdGgubWluKDEwMCwgdGhpcy5lZmZpY2llbmN5ICsgKGl0LnF1YXJhbnRpbmVkID8gNiA6IDMpKTtcbiAgICAgIHRoaXMudmlydXNlc05ldXRyYWxpemVkICs9IDE7XG4gICAgICB0aGlzLmNvbWJvICs9IDE7XG4gICAgICB0aGlzLmNoZWNrQmVzdFNjb3JlKCk7XG5cbiAgICAgIHRoaXMuYXVkaW8ucGxheSgncHVsc2VfemFwJyk7XG4gICAgICB0aGlzLnNwYXduQnVyc3QoaXQueCwgaXQueSwgMHhmMDU2YzcsIDIyKTtcbiAgICAgIHRoaXMuc3Bhd25CdXJzdChpdC54LCBpdC55LCAweDRjZDdmZiwgMTIpO1xuICAgICAgdGhpcy5zcGF3blBvcHVwKGl0LngsIGl0LnkgLSAzMiwgYFZJUlVTIERJU1NPTFZFRCArJHthYUdhaW59IEFBYCwgJyNmMDU2YzcnKTtcblxuICAgICAgY29uc3QgaWR4ID0gdGhpcy5pdGVtcy5pbmRleE9mKGl0KTtcbiAgICAgIGlmIChpZHggPj0gMCkgdGhpcy5yZW1vdmVJdGVtQXQoaWR4KTtcbiAgICAgIHRoaXMuZW1pdEh1ZCgpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIC8vIFphcHBpbmcgaGVhbHRoeSBtYWNoaW5lcnkgaHVydHMgZWZmaWNpZW5jeVxuICAgIGlmIChpdC5raW5kID09PSAnaGVhbHRoeV9lbnp5bWUnIHx8IGl0LmtpbmQgPT09ICdoZWFsdGh5X3JpYm9zb21lJykge1xuICAgICAgdGhpcy5hdWRpby5wbGF5KCdlcnJvcicpO1xuICAgICAgdGhpcy5mbGFzaFNwcml0ZShpdC5zcHJpdGUsIDB4ZmY1ZDZjKTtcbiAgICAgIHRoaXMuZWZmaWNpZW5jeSA9IE1hdGgubWF4KDAsIHRoaXMuZWZmaWNpZW5jeSAtIDkpO1xuICAgICAgdGhpcy5jb21ibyA9IDA7XG4gICAgICB0aGlzLnNwYXduUG9wdXAoaXQueCwgaXQueSAtIDMwLCAnSEVBTFRIWSBaQVBQRUQhIC05JScsICcjZmY1ZDZjJyk7XG4gICAgICB0aGlzLmVtaXRIdWQoKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICB0aGlzLmF1ZGlvLnBsYXkoJ2Vycm9yJywgeyB2b2x1bWU6IDAuNjUgfSk7XG4gICAgdGhpcy5zcGF3blBvcHVwKGl0LngsIGl0LnkgLSAyOCwgJ1VTRSBBVVRPUEhBR09TT01FICgxKScsICcjZmZhYTMzJyk7XG4gIH1cblxuICBwcml2YXRlIGJhZ0l0ZW1Gb3JMeXNvc29tZShpdDogQ29udmV5b3JJdGVtKTogdm9pZCB7XG4gICAgaXQuc3RhdGUgPSAnYmFnZ2VkJztcbiAgICBpdC5iYWdQcm9ncmVzcyA9IDA7XG4gICAgaXQuYmFnU3RhcnRYID0gaXQueDtcbiAgICBpdC5iYWdTdGFydFkgPSBpdC55O1xuICAgIC8vIENob29zZSBuZWFyZXN0IGx5c29zb21lIHZhdFxuICAgIGxldCBiZXN0SWR4ID0gMDtcbiAgICBsZXQgYmVzdEQgPSBJbmZpbml0eTtcbiAgICBmb3IgKGxldCB2ID0gMDsgdiA8IHRoaXMudmF0UG9zaXRpb25zLmxlbmd0aDsgdisrKSB7XG4gICAgICBjb25zdCBkID0gUGhhc2VyLk1hdGguRGlzdGFuY2UuQmV0d2VlbihpdC54LCBpdC55LCB0aGlzLnZhdFBvc2l0aW9uc1t2XS54LCB0aGlzLnZhdFBvc2l0aW9uc1t2XS55KTtcbiAgICAgIGlmIChkIDwgYmVzdEQpIHtcbiAgICAgICAgYmVzdEQgPSBkO1xuICAgICAgICBiZXN0SWR4ID0gdjtcbiAgICAgIH1cbiAgICB9XG4gICAgaXQudGFyZ2V0VmF0SW5kZXggPSBiZXN0SWR4O1xuICAgIHRoaXMuc3Bhd25CdXJzdChpdC54LCBpdC55LCAweDRhZjJjOCwgMTIpO1xuICB9XG5cbiAgcHJpdmF0ZSBjb21wbGV0ZUx5c29zb21lRnVzaW9uKGl0OiBDb252ZXlvckl0ZW0pOiB2b2lkIHtcbiAgICBjb25zdCB2YXQgPSB0aGlzLnZhdFBvc2l0aW9uc1tpdC50YXJnZXRWYXRJbmRleF07XG4gICAgY29uc3QgaXNDbHVtcCA9IGl0LmtpbmQgPT09ICd0b3hpY19jbHVtcCc7XG4gICAgY29uc3QgYmFzZUFBID0gaXNDbHVtcCA/IDI0IDogMTA7XG4gICAgY29uc3QgYmFzZVNjb3JlID0gaXNDbHVtcCA/IDIyMCA6IDg1O1xuICAgIGNvbnN0IGFhR2FpbiA9IGJhc2VBQSAqICh0aGlzLmZhc3RpbmdBY3RpdmUgPyAyIDogMSk7XG4gICAgY29uc3Qgc2NvcmVHYWluID0gTWF0aC5yb3VuZChiYXNlU2NvcmUgKiAodGhpcy5mYXN0aW5nQWN0aXZlID8gMS41IDogMSkgKyBNYXRoLm1pbig2MCwgdGhpcy5jb21ibyAqIDgpKTtcblxuICAgIHRoaXMuYW1pbm9BY2lkcyArPSBhYUdhaW47XG4gICAgdGhpcy5zY29yZSArPSBzY29yZUdhaW47XG4gICAgdGhpcy5lZmZpY2llbmN5ID0gTWF0aC5taW4oMTAwLCB0aGlzLmVmZmljaWVuY3kgKyAoaXNDbHVtcCA/IDcgOiAzKSk7XG4gICAgdGhpcy5yZWN5Y2xlZENvdW50ICs9IDE7XG4gICAgdGhpcy5jb21ibyArPSAxO1xuICAgIHRoaXMuY2hlY2tCZXN0U2NvcmUoKTtcblxuICAgIHRoaXMuYXVkaW8ucGxheSgnYWNpZF9maXp6Jyk7XG4gICAgdGhpcy5zcGF3bkJ1cnN0KHZhdC54LCB2YXQueSwgMHhhN2ZmM2QsIGlzQ2x1bXAgPyAyNiA6IDE2KTtcbiAgICB0aGlzLnNwYXduQnVyc3QodmF0LngsIHZhdC55LCAweDRhZjJjOCwgMTApO1xuXG4gICAgLy8gUXVpY2sganVpY3kgcHVsc2Ugb24gdmF0IHNwcml0ZVxuICAgIGNvbnN0IHZhdFNwcml0ZSA9IHRoaXMudmF0U3ByaXRlc1tpdC50YXJnZXRWYXRJbmRleF07XG4gICAgaWYgKHZhdFNwcml0ZSkge1xuICAgICAgY29uc3QgYmFzZVNjYWxlID0gdmF0U3ByaXRlLnNjYWxlWDtcbiAgICAgIHRoaXMudHdlZW5zLmFkZCh7XG4gICAgICAgIHRhcmdldHM6IHZhdFNwcml0ZSxcbiAgICAgICAgc2NhbGVYOiBiYXNlU2NhbGUgKiAxLjE2LFxuICAgICAgICBzY2FsZVk6IGJhc2VTY2FsZSAqIDEuMTYsXG4gICAgICAgIGR1cmF0aW9uOiAxMTAsXG4gICAgICAgIHlveW86IHRydWUsXG4gICAgICAgIGVhc2U6ICdRdWFkLmVhc2VPdXQnLFxuICAgICAgfSk7XG4gICAgfVxuXG4gICAgdGhpcy5zcGF3blBvcHVwKHZhdC54LCB2YXQueSAtIDI2LCBgKyR7YWFHYWlufSBBQWAsICcjYTdmZjNkJyk7XG4gICAgdGhpcy5lbWl0SHVkKCk7XG4gIH1cblxuICBwcml2YXRlIGhhbmRsZUdhdGVFeGl0KGl0OiBDb252ZXlvckl0ZW0pOiB2b2lkIHtcbiAgICBpZiAoaXQua2luZCA9PT0gJ2hlYWx0aHlfZW56eW1lJyB8fCBpdC5raW5kID09PSAnaGVhbHRoeV9yaWJvc29tZScpIHtcbiAgICAgIGNvbnN0IHNjb3JlR2FpbiA9IE1hdGgucm91bmQoNTAgKiAodGhpcy5mYXN0aW5nQWN0aXZlID8gMS41IDogMSkpO1xuICAgICAgdGhpcy5zY29yZSArPSBzY29yZUdhaW47XG4gICAgICB0aGlzLmVmZmljaWVuY3kgPSBNYXRoLm1pbigxMDAsIHRoaXMuZWZmaWNpZW5jeSArIDIpO1xuICAgICAgdGhpcy5jb21ibyArPSAxO1xuICAgICAgdGhpcy5jaGVja0Jlc3RTY29yZSgpO1xuICAgICAgdGhpcy5hdWRpby5wbGF5KCdoZWFsdGh5X3Bhc3MnLCB7IHZvbHVtZTogMC42NSB9KTtcbiAgICAgIHRoaXMuc3Bhd25CdXJzdCh0aGlzLmJlbHRSaWdodCAtIDEwLCBpdC55LCAweDRhZjJjOCwgMTApO1xuICAgICAgdGhpcy5zcGF3blBvcHVwKHRoaXMuYmVsdFJpZ2h0IC0gNDYsIGl0LnkgLSAyMiwgYCske3Njb3JlR2Fpbn1gLCAnIzRhZjJjOCcpO1xuICAgIH0gZWxzZSBpZiAoaXQua2luZCA9PT0gJ3ZpcmFsX2ludHJ1ZGVyJykge1xuICAgICAgdGhpcy5lZmZpY2llbmN5ID0gTWF0aC5tYXgoMCwgdGhpcy5lZmZpY2llbmN5IC0gMTQpO1xuICAgICAgdGhpcy5jb21ibyA9IDA7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXkoJ2Vycm9yJyk7XG4gICAgICB0aGlzLnNwYXduQnVyc3QodGhpcy5iZWx0UmlnaHQgLSAxMCwgaXQueSwgMHhmMDU2YzcsIDE2KTtcbiAgICAgIHRoaXMuc3Bhd25Qb3B1cCh0aGlzLmJlbHRSaWdodCAtIDY0LCBpdC55IC0gMjQsICdWSVJVUyBCUkVBQ0ghIC0xNCUnLCAnI2YwNTZjNycpO1xuICAgIH0gZWxzZSBpZiAoaXQua2luZCA9PT0gJ3RveGljX2NsdW1wJykge1xuICAgICAgdGhpcy5lZmZpY2llbmN5ID0gTWF0aC5tYXgoMCwgdGhpcy5lZmZpY2llbmN5IC0gMTUpO1xuICAgICAgdGhpcy5jb21ibyA9IDA7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXkoJ2Vycm9yJyk7XG4gICAgICB0aGlzLnNwYXduQnVyc3QodGhpcy5iZWx0UmlnaHQgLSAxMCwgaXQueSwgMHhmZmFhMzMsIDE4KTtcbiAgICAgIHRoaXMuc3Bhd25Qb3B1cCh0aGlzLmJlbHRSaWdodCAtIDY0LCBpdC55IC0gMjQsICdUT1hJQyBDTE9HISAtMTUlJywgJyNmZjVkNmMnKTtcbiAgICB9IGVsc2Uge1xuICAgICAgLy8gRGFtYWdlZCBwcm90ZWluIG9yIHdvcm4gb3JnYW5lbGxlIG1pc3NlZFxuICAgICAgdGhpcy5lZmZpY2llbmN5ID0gTWF0aC5tYXgoMCwgdGhpcy5lZmZpY2llbmN5IC0gNyk7XG4gICAgICB0aGlzLmNvbWJvID0gMDtcbiAgICAgIHRoaXMuYXVkaW8ucGxheSgnZXJyb3InLCB7IHZvbHVtZTogMC43IH0pO1xuICAgICAgdGhpcy5zcGF3bkJ1cnN0KHRoaXMuYmVsdFJpZ2h0IC0gMTAsIGl0LnksIDB4ZmY1ZDZjLCAxMik7XG4gICAgICB0aGlzLnNwYXduUG9wdXAodGhpcy5iZWx0UmlnaHQgLSA1OCwgaXQueSAtIDIyLCAnSlVOSyBMRUFLIC03JScsICcjZmY1ZDZjJyk7XG4gICAgfVxuICAgIHRoaXMuZW1pdEh1ZCgpO1xuICB9XG5cbiAgcHJpdmF0ZSB0cmlnZ2VyR2FtZU92ZXIoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuID09PSAnZ2FtZW92ZXInKSByZXR1cm47XG4gICAgdGhpcy5zY3JlZW4gPSAnZ2FtZW92ZXInO1xuICAgIHRoaXMuZWZmaWNpZW5jeSA9IDA7XG4gICAgdGhpcy5jaGVja0Jlc3RTY29yZSgpO1xuICAgIHRoaXMuYXVkaW8ucGxheSgnZXJyb3InKTtcbiAgICB0aGlzLmVtaXRIdWQoKTtcbiAgfVxuXG4gIHByaXZhdGUgY2hlY2tCZXN0U2NvcmUoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NvcmUgPiB0aGlzLmJlc3RTY29yZSkge1xuICAgICAgdGhpcy5iZXN0U2NvcmUgPSBNYXRoLmZsb29yKHRoaXMuc2NvcmUpO1xuICAgICAgdGhpcy5jYWxsYmFja3Mub25CZXN0U2NvcmUodGhpcy5iZXN0U2NvcmUpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgcmVtb3ZlSXRlbUF0KGluZGV4OiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBpdCA9IHRoaXMuaXRlbXNbaW5kZXhdO1xuICAgIGl0LnNwcml0ZS5kZXN0cm95KCk7XG4gICAgaXQub3ZlcmxheUdmeC5kZXN0cm95KCk7XG4gICAgdGhpcy5pdGVtcy5zcGxpY2UoaW5kZXgsIDEpO1xuICB9XG5cbiAgcHJpdmF0ZSBmbGFzaFNwcml0ZShzcHJpdGU6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZSwgY29sb3I6IG51bWJlcik6IHZvaWQge1xuICAgIHNwcml0ZS5zZXRUaW50KGNvbG9yKS5zZXRUaW50TW9kZShQaGFzZXIuVGludE1vZGVzLkZJTEwpO1xuICAgIHRoaXMudGltZS5kZWxheWVkQ2FsbCgxMjAsICgpID0+IHtcbiAgICAgIGlmIChzcHJpdGUgJiYgc3ByaXRlLmFjdGl2ZSkge1xuICAgICAgICBzcHJpdGUuY2xlYXJUaW50KCkuc2V0VGludE1vZGUoUGhhc2VyLlRpbnRNb2Rlcy5NVUxUSVBMWSk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIHNwYXduQnVyc3QoeDogbnVtYmVyLCB5OiBudW1iZXIsIGNvbG9yOiBudW1iZXIsIGNvdW50OiBudW1iZXIpOiB2b2lkIHtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IGNvdW50OyBpKyspIHtcbiAgICAgIGNvbnN0IGFuZyA9IE1hdGgucmFuZG9tKCkgKiBNYXRoLlBJICogMjtcbiAgICAgIGNvbnN0IHNwZCA9IDQ1ICsgTWF0aC5yYW5kb20oKSAqIDE0NTtcbiAgICAgIGNvbnN0IG1heExpZmUgPSAwLjI4ICsgTWF0aC5yYW5kb20oKSAqIDAuMjg7XG4gICAgICB0aGlzLnBhcnRpY2xlcy5wdXNoKHtcbiAgICAgICAgeCxcbiAgICAgICAgeSxcbiAgICAgICAgdng6IE1hdGguY29zKGFuZykgKiBzcGQsXG4gICAgICAgIHZ5OiBNYXRoLnNpbihhbmcpICogc3BkLFxuICAgICAgICBsaWZlOiBtYXhMaWZlLFxuICAgICAgICBtYXhMaWZlLFxuICAgICAgICBjb2xvcixcbiAgICAgICAgc2l6ZTogMyArIE1hdGgucmFuZG9tKCkgKiA0LjUsXG4gICAgICB9KTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHNwYXduUG9wdXAoeDogbnVtYmVyLCB5OiBudW1iZXIsIHRleHQ6IHN0cmluZywgY29sb3I6IHN0cmluZyk6IHZvaWQge1xuICAgIGNvbnN0IGNsYW1wZWRYID0gUGhhc2VyLk1hdGguQ2xhbXAoeCwgODAsIHRoaXMudmlld1cgLSA4MCk7XG4gICAgY29uc3QgY2xhbXBlZFkgPSBQaGFzZXIuTWF0aC5DbGFtcCh5LCA2NCwgdGhpcy52aWV3SCAtIDY0KTtcbiAgICBjb25zdCB0eHQgPSB0aGlzLmFkZC50ZXh0KGNsYW1wZWRYLCBjbGFtcGVkWSwgdGV4dCwge1xuICAgICAgZm9udEZhbWlseTogJ0NoYWtyYVBldGNoLCBzYW5zLXNlcmlmJyxcbiAgICAgIGZvbnRTaXplOiB0aGlzLnZpZXdIIDwgNDYwID8gJzE0cHgnIDogJzE3cHgnLFxuICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICBjb2xvcixcbiAgICAgIHN0cm9rZTogJyMwNTIwMjcnLFxuICAgICAgc3Ryb2tlVGhpY2tuZXNzOiA0LFxuICAgIH0pLnNldE9yaWdpbigwLjUsIDAuNSkuc2V0RGVwdGgoMzApO1xuXG4gICAgdGhpcy50d2VlbnMuYWRkKHtcbiAgICAgIHRhcmdldHM6IHR4dCxcbiAgICAgIHk6IGNsYW1wZWRZIC0gMzQsXG4gICAgICBhbHBoYTogMCxcbiAgICAgIGR1cmF0aW9uOiA3ODAsXG4gICAgICBlYXNlOiAnQ3ViaWMuZWFzZU91dCcsXG4gICAgICBvbkNvbXBsZXRlOiAoKSA9PiB0eHQuZGVzdHJveSgpLFxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJEeW5hbWljTGF5ZXJzKCk6IHZvaWQge1xuICAgIHRoaXMuZHJhd0NvbnZleW9ycygpO1xuICAgIHRoaXMuZHJhd0FjaWRab25lcygpO1xuICAgIHRoaXMuZHJhd0l0ZW1PdmVybGF5cygpO1xuICAgIHRoaXMuZHJhd1NvcnRpbmdBcm0oKTtcbiAgICB0aGlzLmRyYXdQYXJ0aWNsZXNBbmRWaWduZXR0ZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3Q29udmV5b3JzKCk6IHZvaWQge1xuICAgIGNvbnN0IGcgPSB0aGlzLnRyYWNrR2Z4O1xuICAgIGcuY2xlYXIoKTtcblxuICAgIGNvbnN0IHRyYWNrVyA9IHRoaXMuYmVsdFJpZ2h0IC0gdGhpcy5iZWx0TGVmdDtcbiAgICBjb25zdCBoYWxmSCA9IHRoaXMubGFuZUhlaWdodCAqIDAuNDQ7XG5cbiAgICBmb3IgKGxldCBsYW5lID0gMDsgbGFuZSA8IDM7IGxhbmUrKykge1xuICAgICAgY29uc3QgeSA9IHRoaXMubGFuZVlzW2xhbmVdO1xuXG4gICAgICAvLyBPdXRlciBtZXRhbGxpYyByYWlsIHNoYWRvd1xuICAgICAgZy5maWxsU3R5bGUoMHgwYjM0NDAsIDAuODYpO1xuICAgICAgZy5maWxsUm91bmRlZFJlY3QodGhpcy5iZWx0TGVmdCAtIDYsIHkgLSBoYWxmSCAtIDUsIHRyYWNrVyArIDEyLCBoYWxmSCAqIDIgKyAxMCwgMTQpO1xuXG4gICAgICAvLyBDb252ZXlvciBiZWx0IHN1cmZhY2VcbiAgICAgIGcuZmlsbFN0eWxlKDB4MTY0YzVhLCAwLjkyKTtcbiAgICAgIGcuZmlsbFJvdW5kZWRSZWN0KHRoaXMuYmVsdExlZnQsIHkgLSBoYWxmSCwgdHJhY2tXLCBoYWxmSCAqIDIsIDEwKTtcblxuICAgICAgLy8gSGlnaGxpZ2h0ZWQgY2xlYW4gZWRnZSByYWlsc1xuICAgICAgZy5saW5lU3R5bGUoMi41LCB0aGlzLmZhc3RpbmdBY3RpdmUgPyAweGE3ZmYzZCA6IDB4NWFlOGQ4LCAwLjg1KTtcbiAgICAgIGcuc3Ryb2tlUm91bmRlZFJlY3QodGhpcy5iZWx0TGVmdCwgeSAtIGhhbGZILCB0cmFja1csIGhhbGZIICogMiwgMTApO1xuXG4gICAgICAvLyBBbmltYXRlZCBzY3JvbGxpbmcgY2hldnJvbnNcbiAgICAgIGcubGluZVN0eWxlKDIuNSwgdGhpcy5mYXN0aW5nQWN0aXZlID8gMHhhN2ZmM2QgOiAweDRhZjJjOCwgMC4zNCk7XG4gICAgICBjb25zdCBzdGVwID0gNDQ7XG4gICAgICBmb3IgKGxldCBjeCA9IHRoaXMuYmVsdExlZnQgKyAodGhpcy5iZWx0T2Zmc2V0ICUgc3RlcCk7IGN4IDwgdGhpcy5iZWx0UmlnaHQgLSAxNDsgY3ggKz0gc3RlcCkge1xuICAgICAgICBnLmJlZ2luUGF0aCgpO1xuICAgICAgICBnLm1vdmVUbyhjeCAtIDgsIHkgLSBoYWxmSCAqIDAuNTIpO1xuICAgICAgICBnLmxpbmVUbyhjeCArIDYsIHkpO1xuICAgICAgICBnLmxpbmVUbyhjeCAtIDgsIHkgKyBoYWxmSCAqIDAuNTIpO1xuICAgICAgICBnLnN0cm9rZVBhdGgoKTtcbiAgICAgIH1cblxuICAgICAgLy8gTGVmdCBpbnRha2UgcG9ydFxuICAgICAgZy5maWxsU3R5bGUoMHgwZTNhNDYsIDEpO1xuICAgICAgZy5maWxsUm91bmRlZFJlY3QodGhpcy5iZWx0TGVmdCAtIDE0LCB5IC0gaGFsZkggLSA0LCAyMiwgaGFsZkggKiAyICsgOCwgNik7XG4gICAgICBnLmxpbmVTdHlsZSgyLCAweDRjZDdmZiwgMC45KTtcbiAgICAgIGcuc3Ryb2tlUm91bmRlZFJlY3QodGhpcy5iZWx0TGVmdCAtIDE0LCB5IC0gaGFsZkggLSA0LCAyMiwgaGFsZkggKiAyICsgOCwgNik7XG5cbiAgICAgIC8vIFJpZ2h0IENlbGwgTWFjaGluZXJ5IEdhdGUgKGVtZXJhbGQgZ2xvd2luZyBhcmNoKVxuICAgICAgZy5maWxsU3R5bGUoMHgwZDRmNDksIDAuOTUpO1xuICAgICAgZy5maWxsUm91bmRlZFJlY3QodGhpcy5iZWx0UmlnaHQgLSAxMCwgeSAtIGhhbGZIIC0gNiwgMjIsIGhhbGZIICogMiArIDEyLCA4KTtcbiAgICAgIGcubGluZVN0eWxlKDMsIDB4NGFmMmM4LCAwLjk1KTtcbiAgICAgIGcuc3Ryb2tlUm91bmRlZFJlY3QodGhpcy5iZWx0UmlnaHQgLSAxMCwgeSAtIGhhbGZIIC0gNiwgMjIsIGhhbGZIICogMiArIDEyLCA4KTtcbiAgICB9XG5cbiAgICAvLyBVcHBlciBnYW50cnkgcmFpbCBmb3Igc29ydGluZyBhcm1cbiAgICBjb25zdCByYWlsWSA9IHRoaXMubGFuZVlzWzBdIC0gdGhpcy5sYW5lSGVpZ2h0ICogMC43ODtcbiAgICBnLmZpbGxTdHlsZSgweDBkMzY0MiwgMC45KTtcbiAgICBnLmZpbGxSb3VuZGVkUmVjdCh0aGlzLmJlbHRMZWZ0LCByYWlsWSAtIDQsIHRyYWNrVywgOCwgNCk7XG4gICAgZy5saW5lU3R5bGUoMS41LCAweDRjZDdmZiwgMC43KTtcbiAgICBnLnN0cm9rZVJvdW5kZWRSZWN0KHRoaXMuYmVsdExlZnQsIHJhaWxZIC0gNCwgdHJhY2tXLCA4LCA0KTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd0FjaWRab25lcygpOiB2b2lkIHtcbiAgICBmb3IgKGNvbnN0IHogb2YgdGhpcy5hY2lkWm9uZXMpIHtcbiAgICAgIGNvbnN0IGcgPSB6LmdmeDtcbiAgICAgIGcuY2xlYXIoKTtcbiAgICAgIGNvbnN0IGZhZGUgPSBNYXRoLm1pbigxLCB6LnJlbWFpbmluZyAvIDEuMik7XG4gICAgICBjb25zdCBwdWxzZSA9IDEgKyBNYXRoLnNpbih6LnBoYXNlKSAqIDAuMDU7XG4gICAgICBjb25zdCByID0gei5yYWRpdXMgKiBwdWxzZTtcblxuICAgICAgLy8gVHJhbnNsdWNlbnQgY29ycm9zaXZlIHB1ZGRsZVxuICAgICAgZy5maWxsU3R5bGUoMHg5NWZmMmIsIDAuMjQgKiBmYWRlKTtcbiAgICAgIGcuZmlsbENpcmNsZSh6LngsIHoueSwgcik7XG4gICAgICBnLmZpbGxTdHlsZSgweGM4ZmY1NywgMC4yMiAqIGZhZGUpO1xuICAgICAgZy5maWxsQ2lyY2xlKHoueCAtIHIgKiAwLjE4LCB6LnkgKyByICogMC4xLCByICogMC42Mik7XG5cbiAgICAgIC8vIFdhcm5pbmcgcmluZ1xuICAgICAgZy5saW5lU3R5bGUoMywgMHhhN2ZmM2QsIDAuODUgKiBmYWRlKTtcbiAgICAgIGcuc3Ryb2tlQ2lyY2xlKHoueCwgei55LCByKTtcblxuICAgICAgLy8gQW5pbWF0ZWQgcmlzaW5nIGFjaWQgZHJvcGxldHNcbiAgICAgIGZvciAobGV0IGIgPSAwOyBiIDwgNDsgYisrKSB7XG4gICAgICAgIGNvbnN0IGFuZyA9IHoucGhhc2UgKiAwLjcgKyBiICogMS41NztcbiAgICAgICAgY29uc3QgYnggPSB6LnggKyBNYXRoLmNvcyhhbmcpICogciAqIDAuNDg7XG4gICAgICAgIGNvbnN0IGJ5ID0gei55ICsgTWF0aC5zaW4oYW5nICogMS4zKSAqIHIgKiAwLjM2O1xuICAgICAgICBnLmZpbGxTdHlsZSgweGU4ZmY5OSwgMC43ICogZmFkZSk7XG4gICAgICAgIGcuZmlsbENpcmNsZShieCwgYnksIDMuNSArIChiICUgMikgKiAyKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGRyYXdJdGVtT3ZlcmxheXMoKTogdm9pZCB7XG4gICAgZm9yIChjb25zdCBpdCBvZiB0aGlzLml0ZW1zKSB7XG4gICAgICBjb25zdCBnID0gaXQub3ZlcmxheUdmeDtcbiAgICAgIGcuY2xlYXIoKTtcblxuICAgICAgLy8gVHJhbnNsdWNlbnQgZ2xvd2luZyBhdXRvcGhhZ29zb21lIGJ1YmJsZSB3aGVuIGJhZ2dlZFxuICAgICAgaWYgKGl0LnN0YXRlID09PSAnYmFnZ2VkJykge1xuICAgICAgICBjb25zdCByYWQgPSB0aGlzLmxhbmVIZWlnaHQgKiAoaXQua2luZCA9PT0gJ3RveGljX2NsdW1wJyA/IDAuNjIgOiAwLjQ4KSAqICgxIC0gaXQuYmFnUHJvZ3Jlc3MgKiAwLjI1KTtcbiAgICAgICAgZy5maWxsU3R5bGUoMHg0YWYyYzgsIDAuMzIpO1xuICAgICAgICBnLmZpbGxDaXJjbGUoaXQueCwgaXQueSwgcmFkKTtcbiAgICAgICAgZy5saW5lU3R5bGUoMywgMHhhN2ZmZjAsIDAuOTUpO1xuICAgICAgICBnLnN0cm9rZUNpcmNsZShpdC54LCBpdC55LCByYWQpO1xuICAgICAgICAvLyBHbG9zc3kgc3BlY3VsYXIgY3Jlc2NlbnRcbiAgICAgICAgZy5saW5lU3R5bGUoMywgMHhmZmZmZmYsIDAuNzUpO1xuICAgICAgICBnLmJlZ2luUGF0aCgpO1xuICAgICAgICBnLmFyYyhpdC54LCBpdC55LCByYWQgKiAwLjcyLCAtTWF0aC5QSSAqIDAuNzgsIC1NYXRoLlBJICogMC4zMik7XG4gICAgICAgIGcuc3Ryb2tlUGF0aCgpO1xuICAgICAgICBjb250aW51ZTtcbiAgICAgIH1cblxuICAgICAgLy8gVG94aWMgY2x1bXAgbXVsdGktYnViYmxlIHRhZyBpbmRpY2F0b3JzXG4gICAgICBpZiAoaXQua2luZCA9PT0gJ3RveGljX2NsdW1wJykge1xuICAgICAgICBjb25zdCByYWQgPSB0aGlzLmxhbmVIZWlnaHQgKiAwLjU2O1xuICAgICAgICAvLyBEcmF3IHN0YWNrZWQgdHJhbnNsdWNlbnQgYnViYmxlcyBmb3IgZWFjaCBhY3RpdmUgdGFnXG4gICAgICAgIGZvciAobGV0IHQgPSAwOyB0IDwgaXQudGFnQ291bnQ7IHQrKykge1xuICAgICAgICAgIGNvbnN0IHIgPSByYWQgKyB0ICogNTtcbiAgICAgICAgICBnLmZpbGxTdHlsZSgweDRhZjJjOCwgMC4xNik7XG4gICAgICAgICAgZy5maWxsQ2lyY2xlKGl0LngsIGl0LnksIHIpO1xuICAgICAgICAgIGcubGluZVN0eWxlKDIuNSwgMHg0YWYyYzgsIDAuODgpO1xuICAgICAgICAgIGcuc3Ryb2tlQ2lyY2xlKGl0LngsIGl0LnksIHIpO1xuICAgICAgICB9XG4gICAgICAgIC8vIDMgcGlwIGRvdHMgYWJvdmUgY2x1bXBcbiAgICAgICAgZm9yIChsZXQgcCA9IDA7IHAgPCBpdC50YWdzTmVlZGVkOyBwKyspIHtcbiAgICAgICAgICBjb25zdCBweCA9IGl0LnggKyAocCAtIDEpICogMTQ7XG4gICAgICAgICAgY29uc3QgcHkgPSBpdC55IC0gcmFkIC0gMTA7XG4gICAgICAgICAgZy5maWxsU3R5bGUocCA8IGl0LnRhZ0NvdW50ID8gMHg0YWYyYzggOiAweDE2Mzg0MiwgMC45NSk7XG4gICAgICAgICAgZy5maWxsQ2lyY2xlKHB4LCBweSwgNC41KTtcbiAgICAgICAgICBnLmxpbmVTdHlsZSgxLjUsIDB4ZmZmZmZmLCAwLjg1KTtcbiAgICAgICAgICBnLnN0cm9rZUNpcmNsZShweCwgcHksIDQuNSk7XG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgLy8gRGlzZ3Vpc2VkIHZpcmFsIGludHJ1ZGVyIHN1YnRsZSBnbGl0Y2ggY3VlIChvciBCaW8tU2NhbiByaW5nKVxuICAgICAgaWYgKGl0LmtpbmQgPT09ICd2aXJhbF9pbnRydWRlcicgJiYgIWl0LnF1YXJhbnRpbmVkKSB7XG4gICAgICAgIGlmIChpdC5nbGl0Y2hGbGFzaCA+IDApIHtcbiAgICAgICAgICBjb25zdCByID0gdGhpcy5sYW5lSGVpZ2h0ICogMC40NDtcbiAgICAgICAgICBnLmxpbmVTdHlsZSgyLjUsIDB4ZjA1NmM3LCAwLjc4KTtcbiAgICAgICAgICBnLnN0cm9rZUNpcmNsZShpdC54LCBpdC55LCByKTtcbiAgICAgICAgICBnLmxpbmVTdHlsZSgxLjUsIDB4NGNkN2ZmLCAwLjcpO1xuICAgICAgICAgIGcuc3Ryb2tlQ2lyY2xlKGl0LnggKyAzLCBpdC55IC0gMiwgciAqIDAuODYpO1xuICAgICAgICB9XG4gICAgICAgIGlmICh0aGlzLnVwZ3JhZGVzLnNjYW5uZXIgPj0gMSkge1xuICAgICAgICAgIGNvbnN0IGFscGhhID0gdGhpcy51cGdyYWRlcy5zY2FubmVyID49IDIgPyAwLjUyIDogMC4yNjtcbiAgICAgICAgICBnLmxpbmVTdHlsZSgyLCAweGYwNTZjNywgYWxwaGEpO1xuICAgICAgICAgIGcuc3Ryb2tlQ2lyY2xlKGl0LngsIGl0LnksIHRoaXMubGFuZUhlaWdodCAqIDAuNDgpO1xuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIC8vIFF1YXJhbnRpbmVkIHZpcmFsIGludHJ1ZGVyIGhleGFnb25hbCBjb250YWlubWVudCBkb21lXG4gICAgICBpZiAoaXQucXVhcmFudGluZWQpIHtcbiAgICAgICAgY29uc3QgciA9IHRoaXMubGFuZUhlaWdodCAqIDAuNTI7XG4gICAgICAgIGcuZmlsbFN0eWxlKDB4NGNkN2ZmLCAwLjI0KTtcbiAgICAgICAgZy5maWxsQ2lyY2xlKGl0LngsIGl0LnksIHIpO1xuICAgICAgICBnLmxpbmVTdHlsZSgzLCAweDRjZDdmZiwgMC45NSk7XG4gICAgICAgIGcuYmVnaW5QYXRoKCk7XG4gICAgICAgIGZvciAobGV0IHMgPSAwOyBzIDw9IDY7IHMrKykge1xuICAgICAgICAgIGNvbnN0IGEgPSAocyAqIE1hdGguUEkpIC8gMyArIHRoaXMuZWxhcHNlZFNlYyAqIDAuNjtcbiAgICAgICAgICBjb25zdCB2eCA9IGl0LnggKyBNYXRoLmNvcyhhKSAqIHI7XG4gICAgICAgICAgY29uc3QgdnkgPSBpdC55ICsgTWF0aC5zaW4oYSkgKiByO1xuICAgICAgICAgIGlmIChzID09PSAwKSBnLm1vdmVUbyh2eCwgdnkpO1xuICAgICAgICAgIGVsc2UgZy5saW5lVG8odngsIHZ5KTtcbiAgICAgICAgfVxuICAgICAgICBnLnN0cm9rZVBhdGgoKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGRyYXdTb3J0aW5nQXJtKCk6IHZvaWQge1xuICAgIGNvbnN0IGcgPSB0aGlzLmFybUdmeDtcbiAgICBnLmNsZWFyKCk7XG5cbiAgICBjb25zdCByYWlsWSA9IHRoaXMubGFuZVlzWzBdIC0gdGhpcy5sYW5lSGVpZ2h0ICogMC43ODtcbiAgICBjb25zdCB0b29sQ29sb3IgPVxuICAgICAgdGhpcy5hY3RpdmVUb29sID09PSAndGFnJ1xuICAgICAgICA/IDB4NGFmMmM4XG4gICAgICAgIDogdGhpcy5hY3RpdmVUb29sID09PSAnc2hpZWxkJ1xuICAgICAgICAgID8gMHg0Y2Q3ZmZcbiAgICAgICAgICA6IDB4ZjA1NmM3O1xuXG4gICAgLy8gR2FudHJ5IGNhcnJpYWdlXG4gICAgZy5maWxsU3R5bGUoMHhlZWZjZjksIDEpO1xuICAgIGcuZmlsbFJvdW5kZWRSZWN0KHRoaXMuYXJtLnggLSAxOCwgcmFpbFkgLSAxMCwgMzYsIDIwLCA2KTtcbiAgICBnLmxpbmVTdHlsZSgyLjUsIHRvb2xDb2xvciwgMSk7XG4gICAgZy5zdHJva2VSb3VuZGVkUmVjdCh0aGlzLmFybS54IC0gMTgsIHJhaWxZIC0gMTAsIDM2LCAyMCwgNik7XG5cbiAgICAvLyBFbWl0dGVyIGluZGljYXRvciBsaWdodFxuICAgIGcuZmlsbFN0eWxlKHRvb2xDb2xvciwgMSk7XG4gICAgZy5maWxsQ2lyY2xlKHRoaXMuYXJtLngsIHJhaWxZLCA1KTtcblxuICAgIC8vIEFjdGl2ZSB0ZWxlc2NvcGluZyBhcm0gKyBlbmVyZ3kgYmVhbVxuICAgIGlmICh0aGlzLmFybS5yZWFjaFByb2dyZXNzID4gMC4wMikge1xuICAgICAgY29uc3QgdGlwWCA9IFBoYXNlci5NYXRoLkxpbmVhcih0aGlzLmFybS54LCB0aGlzLmFybS5yZWFjaFgsIHRoaXMuYXJtLnJlYWNoUHJvZ3Jlc3MpO1xuICAgICAgY29uc3QgdGlwWSA9IFBoYXNlci5NYXRoLkxpbmVhcihyYWlsWSArIDgsIHRoaXMuYXJtLnJlYWNoWSwgdGhpcy5hcm0ucmVhY2hQcm9ncmVzcyk7XG5cbiAgICAgIGcubGluZVN0eWxlKDYsIDB4MGMzNDQwLCAwLjkpO1xuICAgICAgZy5saW5lQmV0d2Vlbih0aGlzLmFybS54LCByYWlsWSArIDYsIHRpcFgsIHRpcFkpO1xuICAgICAgZy5saW5lU3R5bGUoMywgdG9vbENvbG9yLCAwLjk1KTtcbiAgICAgIGcubGluZUJldHdlZW4odGhpcy5hcm0ueCwgcmFpbFkgKyA2LCB0aXBYLCB0aXBZKTtcblxuICAgICAgZy5maWxsU3R5bGUodG9vbENvbG9yLCAwLjk1KTtcbiAgICAgIGcuZmlsbENpcmNsZSh0aXBYLCB0aXBZLCA3KTtcbiAgICB9XG5cbiAgICBpZiAodGhpcy5hcm0uYmVhbUFscGhhID4gMC4wNSkge1xuICAgICAgZy5saW5lU3R5bGUoNCwgdGhpcy5hcm0uYmVhbUNvbG9yLCB0aGlzLmFybS5iZWFtQWxwaGEgKiAwLjc1KTtcbiAgICAgIGcubGluZUJldHdlZW4odGhpcy5hcm0ueCwgcmFpbFkgKyA4LCB0aGlzLmFybS5iZWFtVG9YLCB0aGlzLmFybS5iZWFtVG9ZKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGRyYXdQYXJ0aWNsZXNBbmRWaWduZXR0ZSgpOiB2b2lkIHtcbiAgICBjb25zdCBnID0gdGhpcy5meEdmeDtcbiAgICBnLmNsZWFyKCk7XG4gICAgZm9yIChjb25zdCBwIG9mIHRoaXMucGFydGljbGVzKSB7XG4gICAgICBjb25zdCBhID0gTWF0aC5tYXgoMCwgcC5saWZlIC8gcC5tYXhMaWZlKTtcbiAgICAgIGcuZmlsbFN0eWxlKHAuY29sb3IsIGEpO1xuICAgICAgZy5maWxsQ2lyY2xlKHAueCwgcC55LCBwLnNpemUgKiBhKTtcbiAgICB9XG5cbiAgICBjb25zdCB2ID0gdGhpcy5mYXN0aW5nVmlnbmV0dGU7XG4gICAgdi5jbGVhcigpO1xuICAgIGlmICh0aGlzLmZhc3RpbmdBY3RpdmUgJiYgdGhpcy5zY3JlZW4gPT09ICdwbGF5aW5nJykge1xuICAgICAgY29uc3QgcHVsc2UgPSAwLjI4ICsgTWF0aC5zaW4odGhpcy5lbGFwc2VkU2VjICogNikgKiAwLjEyO1xuICAgICAgdi5saW5lU3R5bGUoMTAsIDB4YTdmZjNkLCBwdWxzZSk7XG4gICAgICB2LnN0cm9rZVJlY3QoNSwgNSwgdGhpcy52aWV3VyAtIDEwLCB0aGlzLnZpZXdIIC0gMTApO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZW1pdEh1ZCgpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMuY2FsbGJhY2tzKSByZXR1cm47XG4gICAgdGhpcy5jYWxsYmFja3Mub25IdWRVcGRhdGUoe1xuICAgICAgc2NyZWVuOiB0aGlzLnNjcmVlbixcbiAgICAgIHNjb3JlOiB0aGlzLnNjb3JlLFxuICAgICAgYmVzdFNjb3JlOiB0aGlzLmJlc3RTY29yZSxcbiAgICAgIGVmZmljaWVuY3k6IHRoaXMuZWZmaWNpZW5jeSxcbiAgICAgIGFtaW5vQWNpZHM6IHRoaXMuYW1pbm9BY2lkcyxcbiAgICAgIHdhdmU6IHRoaXMud2F2ZSxcbiAgICAgIGFjdGl2ZVRvb2w6IHRoaXMuYWN0aXZlVG9vbCxcbiAgICAgIGZhc3RpbmdBY3RpdmU6IHRoaXMuZmFzdGluZ0FjdGl2ZSxcbiAgICAgIGZhc3RpbmdSZW1haW5pbmc6IHRoaXMuZmFzdGluZ0FjdGl2ZSA/IHRoaXMuZmFzdGluZ1RpbWVyIDogMCxcbiAgICAgIHJlY3ljbGVkQ291bnQ6IHRoaXMucmVjeWNsZWRDb3VudCxcbiAgICAgIHZpcnVzZXNOZXV0cmFsaXplZDogdGhpcy52aXJ1c2VzTmV1dHJhbGl6ZWQsXG4gICAgICB1cGdyYWRlczogeyAuLi50aGlzLnVwZ3JhZGVzIH0sXG4gICAgfSk7XG4gIH1cbn1cbiIsICJpbXBvcnQgdHlwZSB7IEh1ZFNuYXBzaG90LCBUb29sVHlwZSwgVXBncmFkZUlkIH0gZnJvbSAnLi90eXBlcyc7XG5cbmV4cG9ydCBpbnRlcmZhY2UgVWlDYWxsYmFja3Mge1xuICBvblN0YXJ0OiAoKSA9PiB2b2lkO1xuICBvblJlcGxheTogKCkgPT4gdm9pZDtcbiAgb25TZWxlY3RUb29sOiAodG9vbDogVG9vbFR5cGUpID0+IHZvaWQ7XG4gIG9uQnV5VXBncmFkZTogKGlkOiBVcGdyYWRlSWQpID0+IHZvaWQ7XG4gIG9uVG9nZ2xlTXV0ZTogKCkgPT4gYm9vbGVhbjtcbn1cblxuZXhwb3J0IGNvbnN0IFVQR1JBREVfQ09TVFM6IFJlY29yZDxVcGdyYWRlSWQsIG51bWJlcltdPiA9IHtcbiAgYXJtczogWzI1LCA1MCwgODVdLFxuICBhY2lkOiBbMzUsIDY1XSxcbiAgc2Nhbm5lcjogWzQwLCA3NV0sXG4gIHJlcGFpcjogWzMwXSxcbn07XG5cbmV4cG9ydCBjbGFzcyBGYWN0b3J5VUkge1xuICBwcml2YXRlIGh1ZExheWVyOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSB0aXRsZU92ZXJsYXk6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGdhbWVvdmVyT3ZlcmxheTogSFRNTEVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBlZmZWYWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVmZkZpbGw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGFhVmFsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSB3YXZlVmFsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBzY29yZVZhbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZmFzdGluZ0Jhbm5lcjogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgbXV0ZUJ0bjogSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSB0aXRsZUhpZ2hTY29yZTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZ29TY29yZTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZ29CZXN0OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBnb1JlY3ljbGVkOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBnb1ZpcnVzZXM6IEhUTUxFbGVtZW50O1xuXG4gIHByaXZhdGUgdG9vbEJ1dHRvbnM6IE5vZGVMaXN0T2Y8SFRNTEJ1dHRvbkVsZW1lbnQ+O1xuICBwcml2YXRlIHVwZ0J1dHRvbnM6IFJlY29yZDxVcGdyYWRlSWQsIEhUTUxCdXR0b25FbGVtZW50PjtcblxuICBwcml2YXRlIGNhbGxiYWNrczogVWlDYWxsYmFja3M7XG4gIHByaXZhdGUgY3VycmVudFNjcmVlbjogSHVkU25hcHNob3RbJ3NjcmVlbiddID0gJ3RpdGxlJztcblxuICBjb25zdHJ1Y3RvcihjYWxsYmFja3M6IFVpQ2FsbGJhY2tzKSB7XG4gICAgdGhpcy5jYWxsYmFja3MgPSBjYWxsYmFja3M7XG5cbiAgICB0aGlzLmh1ZExheWVyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1sYXllcicpITtcbiAgICB0aGlzLnRpdGxlT3ZlcmxheSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0aXRsZS1vdmVybGF5JykhO1xuICAgIHRoaXMuZ2FtZW92ZXJPdmVybGF5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2dhbWVvdmVyLW92ZXJsYXknKSE7XG5cbiAgICB0aGlzLmVmZlZhbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtZWZmLXZhbCcpITtcbiAgICB0aGlzLmVmZkZpbGwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWVmZi1maWxsJykhO1xuICAgIHRoaXMuYWFWYWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWFhLXZhbCcpITtcbiAgICB0aGlzLndhdmVWYWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXdhdmUtdmFsJykhO1xuICAgIHRoaXMuc2NvcmVWYWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXNjb3JlLXZhbCcpITtcbiAgICB0aGlzLmZhc3RpbmdCYW5uZXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZmFzdGluZy1iYW5uZXInKSE7XG4gICAgdGhpcy5tdXRlQnRuID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1tdXRlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgICB0aGlzLnRpdGxlSGlnaFNjb3JlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RpdGxlLWhpZ2hzY29yZScpITtcbiAgICB0aGlzLmdvU2NvcmUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZ28tc2NvcmUnKSE7XG4gICAgdGhpcy5nb0Jlc3QgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZ28tYmVzdCcpITtcbiAgICB0aGlzLmdvUmVjeWNsZWQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZ28tcmVjeWNsZWQnKSE7XG4gICAgdGhpcy5nb1ZpcnVzZXMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZ28tdmlydXNlcycpITtcblxuICAgIHRoaXMudG9vbEJ1dHRvbnMgPSBkb2N1bWVudC5xdWVyeVNlbGVjdG9yQWxsPEhUTUxCdXR0b25FbGVtZW50PignLnRvb2wtYnRuJyk7XG4gICAgdGhpcy51cGdCdXR0b25zID0ge1xuICAgICAgYXJtczogZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3VwZy1hcm1zJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQsXG4gICAgICBhY2lkOiBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndXBnLWFjaWQnKSBhcyBIVE1MQnV0dG9uRWxlbWVudCxcbiAgICAgIHNjYW5uZXI6IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd1cGctc2Nhbm5lcicpIGFzIEhUTUxCdXR0b25FbGVtZW50LFxuICAgICAgcmVwYWlyOiBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndXBnLXJlcGFpcicpIGFzIEhUTUxCdXR0b25FbGVtZW50LFxuICAgIH07XG5cbiAgICB0aGlzLmJpbmRFdmVudHMoKTtcbiAgfVxuXG4gIHByaXZhdGUgYmluZEV2ZW50cygpOiB2b2lkIHtcbiAgICBjb25zdCBzdGFydEJ0biA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tc3RhcnQnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgICBjb25zdCByZXBsYXlCdG4gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXJlcGxheScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gICAgc3RhcnRCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmNhbGxiYWNrcy5vblN0YXJ0KCkpO1xuICAgIHJlcGxheUJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY2FsbGJhY2tzLm9uUmVwbGF5KCkpO1xuXG4gICAgdGhpcy5tdXRlQnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgY29uc3QgbXV0ZWQgPSB0aGlzLmNhbGxiYWNrcy5vblRvZ2dsZU11dGUoKTtcbiAgICAgIHRoaXMuc2V0TXV0ZUljb24obXV0ZWQpO1xuICAgIH0pO1xuXG4gICAgdGhpcy50b29sQnV0dG9ucy5mb3JFYWNoKChidG4pID0+IHtcbiAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgY29uc3QgdG9vbCA9IGJ0bi5kYXRhc2V0LnRvb2wgYXMgVG9vbFR5cGU7XG4gICAgICAgIGlmICh0b29sKSB0aGlzLmNhbGxiYWNrcy5vblNlbGVjdFRvb2wodG9vbCk7XG4gICAgICB9KTtcbiAgICB9KTtcblxuICAgIChPYmplY3Qua2V5cyh0aGlzLnVwZ0J1dHRvbnMpIGFzIFVwZ3JhZGVJZFtdKS5mb3JFYWNoKChpZCkgPT4ge1xuICAgICAgdGhpcy51cGdCdXR0b25zW2lkXS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgdGhpcy5jYWxsYmFja3Mub25CdXlVcGdyYWRlKGlkKTtcbiAgICAgIH0pO1xuICAgIH0pO1xuXG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCAoZSkgPT4ge1xuICAgICAgaWYgKGUucmVwZWF0KSByZXR1cm47XG4gICAgICBpZiAoZS5rZXkgPT09ICcxJykgdGhpcy5jYWxsYmFja3Mub25TZWxlY3RUb29sKCd0YWcnKTtcbiAgICAgIGVsc2UgaWYgKGUua2V5ID09PSAnMicpIHRoaXMuY2FsbGJhY2tzLm9uU2VsZWN0VG9vbCgnc2hpZWxkJyk7XG4gICAgICBlbHNlIGlmIChlLmtleSA9PT0gJzMnKSB0aGlzLmNhbGxiYWNrcy5vblNlbGVjdFRvb2woJ3B1bHNlJyk7XG4gICAgICBlbHNlIGlmIChlLmtleSA9PT0gJ20nIHx8IGUua2V5ID09PSAnTScpIHtcbiAgICAgICAgY29uc3QgbXV0ZWQgPSB0aGlzLmNhbGxiYWNrcy5vblRvZ2dsZU11dGUoKTtcbiAgICAgICAgdGhpcy5zZXRNdXRlSWNvbihtdXRlZCk7XG4gICAgICB9IGVsc2UgaWYgKGUua2V5ID09PSAnRW50ZXInIHx8IGUua2V5ID09PSAnICcpIHtcbiAgICAgICAgaWYgKHRoaXMuY3VycmVudFNjcmVlbiA9PT0gJ3RpdGxlJykge1xuICAgICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgICB0aGlzLmNhbGxiYWNrcy5vblN0YXJ0KCk7XG4gICAgICAgIH0gZWxzZSBpZiAodGhpcy5jdXJyZW50U2NyZWVuID09PSAnZ2FtZW92ZXInKSB7XG4gICAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICAgIHRoaXMuY2FsbGJhY2tzLm9uUmVwbGF5KCk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyBzZXRNdXRlSWNvbihtdXRlZDogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMubXV0ZUJ0bi5pbm5lckhUTUwgPSBtdXRlZFxuICAgICAgPyAnPHN2ZyB3aWR0aD1cIjIwXCIgaGVpZ2h0PVwiMjBcIiB2aWV3Qm94PVwiMCAwIDI0IDI0XCIgZmlsbD1cIm5vbmVcIiBzdHJva2U9XCIjZmY1ZDZjXCIgc3Ryb2tlLXdpZHRoPVwiMi4yXCIgc3Ryb2tlLWxpbmVjYXA9XCJyb3VuZFwiIHN0cm9rZS1saW5lam9pbj1cInJvdW5kXCI+PHBvbHlnb24gcG9pbnRzPVwiMTEgNSA2IDkgMiA5IDIgMTUgNiAxNSAxMSAxOSAxMSA1XCI+PC9wb2x5Z29uPjxsaW5lIHgxPVwiMjNcIiB5MT1cIjlcIiB4Mj1cIjE3XCIgeTI9XCIxNVwiPjwvbGluZT48bGluZSB4MT1cIjE3XCIgeTE9XCI5XCIgeDI9XCIyM1wiIHkyPVwiMTVcIj48L2xpbmU+PC9zdmc+J1xuICAgICAgOiAnPHN2ZyB3aWR0aD1cIjIwXCIgaGVpZ2h0PVwiMjBcIiB2aWV3Qm94PVwiMCAwIDI0IDI0XCIgZmlsbD1cIm5vbmVcIiBzdHJva2U9XCIjNGFmMmM4XCIgc3Ryb2tlLXdpZHRoPVwiMi4yXCIgc3Ryb2tlLWxpbmVjYXA9XCJyb3VuZFwiIHN0cm9rZS1saW5lam9pbj1cInJvdW5kXCI+PHBvbHlnb24gcG9pbnRzPVwiMTEgNSA2IDkgMiA5IDIgMTUgNiAxNSAxMSAxOSAxMSA1XCI+PC9wb2x5Z29uPjxwYXRoIGQ9XCJNMTUuNTQgOC40NmE1IDUgMCAwIDEgMCA3LjA3XCI+PC9wYXRoPjxwYXRoIGQ9XCJNMTkuMDcgNC45M2ExMCAxMCAwIDAgMSAwIDE0LjE0XCI+PC9wYXRoPjwvc3ZnPic7XG4gIH1cblxuICBwdWJsaWMgdXBkYXRlKHNuYXA6IEh1ZFNuYXBzaG90KTogdm9pZCB7XG4gICAgdGhpcy5jdXJyZW50U2NyZWVuID0gc25hcC5zY3JlZW47XG5cbiAgICB0aGlzLmh1ZExheWVyLmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsIHNuYXAuc2NyZWVuICE9PSAncGxheWluZycpO1xuICAgIHRoaXMudGl0bGVPdmVybGF5LmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsIHNuYXAuc2NyZWVuICE9PSAndGl0bGUnKTtcbiAgICB0aGlzLmdhbWVvdmVyT3ZlcmxheS5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCBzbmFwLnNjcmVlbiAhPT0gJ2dhbWVvdmVyJyk7XG5cbiAgICBjb25zdCBlZmYgPSBNYXRoLm1heCgwLCBNYXRoLm1pbigxMDAsIE1hdGgucm91bmQoc25hcC5lZmZpY2llbmN5KSkpO1xuICAgIHRoaXMuZWZmVmFsLnRleHRDb250ZW50ID0gYCR7ZWZmfSVgO1xuICAgIHRoaXMuZWZmRmlsbC5zdHlsZS53aWR0aCA9IGAke2VmZn0lYDtcbiAgICB0aGlzLmVmZkZpbGwuY2xhc3NMaXN0LnRvZ2dsZSgnd2FybicsIGVmZiA8PSA1NSAmJiBlZmYgPiAyOCk7XG4gICAgdGhpcy5lZmZGaWxsLmNsYXNzTGlzdC50b2dnbGUoJ2NyaXQnLCBlZmYgPD0gMjgpO1xuXG4gICAgdGhpcy5hYVZhbC50ZXh0Q29udGVudCA9IGAke01hdGguZmxvb3Ioc25hcC5hbWlub0FjaWRzKX1gO1xuICAgIHRoaXMud2F2ZVZhbC50ZXh0Q29udGVudCA9IGAke3NuYXAud2F2ZX1gO1xuICAgIHRoaXMuc2NvcmVWYWwudGV4dENvbnRlbnQgPSBgJHtNYXRoLmZsb29yKHNuYXAuc2NvcmUpfWA7XG5cbiAgICBpZiAoc25hcC5mYXN0aW5nQWN0aXZlKSB7XG4gICAgICB0aGlzLmZhc3RpbmdCYW5uZXIuY2xhc3NMaXN0LmFkZCgnYWN0aXZlJyk7XG4gICAgICB0aGlzLmZhc3RpbmdCYW5uZXIudGV4dENvbnRlbnQgPSBgRkFTVElORyAyXHUwMEQ3IEFBIFx1MjAyMiAke01hdGguY2VpbChzbmFwLmZhc3RpbmdSZW1haW5pbmcpfXNgO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmZhc3RpbmdCYW5uZXIuY2xhc3NMaXN0LnJlbW92ZSgnYWN0aXZlJyk7XG4gICAgfVxuXG4gICAgdGhpcy50b29sQnV0dG9ucy5mb3JFYWNoKChidG4pID0+IHtcbiAgICAgIGJ0bi5jbGFzc0xpc3QudG9nZ2xlKCdhY3RpdmUnLCBidG4uZGF0YXNldC50b29sID09PSBzbmFwLmFjdGl2ZVRvb2wpO1xuICAgIH0pO1xuXG4gICAgdGhpcy51cGRhdGVVcGdyYWRlQnV0dG9uKCdhcm1zJywgc25hcC51cGdyYWRlcy5hcm1zLCBVUEdSQURFX0NPU1RTLmFybXMsIHNuYXAuYW1pbm9BY2lkcywgZmFsc2UpO1xuICAgIHRoaXMudXBkYXRlVXBncmFkZUJ1dHRvbignYWNpZCcsIHNuYXAudXBncmFkZXMuYWNpZCwgVVBHUkFERV9DT1NUUy5hY2lkLCBzbmFwLmFtaW5vQWNpZHMsIGZhbHNlKTtcbiAgICB0aGlzLnVwZGF0ZVVwZ3JhZGVCdXR0b24oJ3NjYW5uZXInLCBzbmFwLnVwZ3JhZGVzLnNjYW5uZXIsIFVQR1JBREVfQ09TVFMuc2Nhbm5lciwgc25hcC5hbWlub0FjaWRzLCBmYWxzZSk7XG4gICAgdGhpcy51cGRhdGVVcGdyYWRlQnV0dG9uKCdyZXBhaXInLCAwLCBVUEdSQURFX0NPU1RTLnJlcGFpciwgc25hcC5hbWlub0FjaWRzLCBzbmFwLmVmZmljaWVuY3kgPj0gOTkpO1xuXG4gICAgdGhpcy50aXRsZUhpZ2hTY29yZS50ZXh0Q29udGVudCA9IGBCRVNUIFNDT1JFOiAke01hdGguZmxvb3Ioc25hcC5iZXN0U2NvcmUpfWA7XG5cbiAgICBpZiAoc25hcC5zY3JlZW4gPT09ICdnYW1lb3ZlcicpIHtcbiAgICAgIHRoaXMuZ29TY29yZS50ZXh0Q29udGVudCA9IGAke01hdGguZmxvb3Ioc25hcC5zY29yZSl9YDtcbiAgICAgIHRoaXMuZ29CZXN0LnRleHRDb250ZW50ID0gYCR7TWF0aC5mbG9vcihzbmFwLmJlc3RTY29yZSl9YDtcbiAgICAgIHRoaXMuZ29SZWN5Y2xlZC50ZXh0Q29udGVudCA9IGAke3NuYXAucmVjeWNsZWRDb3VudH1gO1xuICAgICAgdGhpcy5nb1ZpcnVzZXMudGV4dENvbnRlbnQgPSBgJHtzbmFwLnZpcnVzZXNOZXV0cmFsaXplZH1gO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlVXBncmFkZUJ1dHRvbihcbiAgICBpZDogVXBncmFkZUlkLFxuICAgIGxldmVsOiBudW1iZXIsXG4gICAgY29zdHM6IG51bWJlcltdLFxuICAgIGFhOiBudW1iZXIsXG4gICAgZnVsbEJsb2NrOiBib29sZWFuLFxuICApOiB2b2lkIHtcbiAgICBjb25zdCBidG4gPSB0aGlzLnVwZ0J1dHRvbnNbaWRdO1xuICAgIGNvbnN0IGNvc3RFbCA9IGJ0bi5xdWVyeVNlbGVjdG9yKCcudXBncmFkZS1jb3N0JykhO1xuICAgIGNvbnN0IGx2bEVsID0gYnRuLnF1ZXJ5U2VsZWN0b3IoJy51cGdyYWRlLWx2bCcpITtcblxuICAgIGlmIChpZCA9PT0gJ3JlcGFpcicpIHtcbiAgICAgIGNvbnN0IGNvc3QgPSBjb3N0c1swXTtcbiAgICAgIGNvc3RFbC50ZXh0Q29udGVudCA9IGAke2Nvc3R9IEFBYDtcbiAgICAgIGx2bEVsLnRleHRDb250ZW50ID0gZnVsbEJsb2NrID8gJ0ZVTEwnIDogJysxOCUgRUZGJztcbiAgICAgIGNvbnN0IGNhbkJ1eSA9ICFmdWxsQmxvY2sgJiYgYWEgPj0gY29zdDtcbiAgICAgIGJ0bi5kaXNhYmxlZCA9ICFjYW5CdXk7XG4gICAgICBidG4uY2xhc3NMaXN0LnRvZ2dsZSgnYWZmb3JkYWJsZScsIGNhbkJ1eSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgY29uc3QgbWF4THZsID0gY29zdHMubGVuZ3RoO1xuICAgIGlmIChsZXZlbCA+PSBtYXhMdmwpIHtcbiAgICAgIGNvc3RFbC50ZXh0Q29udGVudCA9ICdNQVgnO1xuICAgICAgbHZsRWwudGV4dENvbnRlbnQgPSBgTFZMICR7bWF4THZsfS8ke21heEx2bH1gO1xuICAgICAgYnRuLmRpc2FibGVkID0gdHJ1ZTtcbiAgICAgIGJ0bi5jbGFzc0xpc3QucmVtb3ZlKCdhZmZvcmRhYmxlJyk7XG4gICAgfSBlbHNlIHtcbiAgICAgIGNvbnN0IGNvc3QgPSBjb3N0c1tsZXZlbF07XG4gICAgICBjb3N0RWwudGV4dENvbnRlbnQgPSBgJHtjb3N0fSBBQWA7XG4gICAgICBsdmxFbC50ZXh0Q29udGVudCA9IGBMVkwgJHtsZXZlbH0vJHttYXhMdmx9YDtcbiAgICAgIGNvbnN0IGNhbkJ1eSA9IGFhID49IGNvc3Q7XG4gICAgICBidG4uZGlzYWJsZWQgPSAhY2FuQnV5O1xuICAgICAgYnRuLmNsYXNzTGlzdC50b2dnbGUoJ2FmZm9yZGFibGUnLCBjYW5CdXkpO1xuICAgIH1cbiAgfVxufVxuIl0sCiAgIm1hcHBpbmdzIjogIjs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7QUFBQTtBQUFBO0FBQUEsYUFBTyxVQUFVLFdBQVc7QUFBQTtBQUFBOzs7QUNBNUIsTUFBQUEsaUJBQW1COzs7QUM0RG5CLE1BQU0sMEJBQTBCO0FBR2hDLE1BQU0sbUJBQW1CLG9CQUFJLFFBQTJCO0FBRXhELFdBQVMsZ0JBQThDO0FBQ3JELFdBQVEsV0FBK0M7QUFBQSxFQUN6RDtBQUVBLFdBQVMsZ0JBQ1AsU0FDQSxJQUNZO0FBQ1osUUFBSSxpQkFBaUIsSUFBSSxPQUFPLEdBQUc7QUFDakMsYUFBTyxRQUFRLE9BQU8sSUFBSSxNQUFNLHdCQUF3QixDQUFDO0FBQUEsSUFDM0Q7QUFDQSxXQUFPLElBQUksUUFBVyxDQUFDLFNBQVMsV0FBVztBQUN6QyxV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QUFTLEtBQUs7QUFDcEIsVUFBSSxRQUFRO0FBQ1YsZUFBTyxpQkFBaUIsb0JBQW9CLENBQUMsT0FBTztBQUNsRCxhQUFHLGVBQWU7QUFDbEIsZ0JBQU0sVUFBVSxJQUFJO0FBQUEsUUFDdEIsQ0FBQztBQUNELGVBQU8saUJBQWlCLHdCQUF3QixNQUFNO0FBQ3BELGdCQUFNLFVBQVUsS0FBSztBQUFBLFFBQ3ZCLENBQUM7QUFBQSxNQUNIO0FBQUEsSUFDRixDQUFDO0FBR0QsV0FBTyxPQUFPO0FBQUEsTUFDWixJQUFJLFFBQVE7QUFDVixlQUFPLE1BQU0sY0FBYztBQUFBLE1BQzdCO0FBQUEsTUFDQSxJQUFJLFNBQWlCO0FBQ25CLGNBQU0sUUFBUSxPQUFPO0FBQUEsTUFDdkI7QUFBQSxNQUNBLFFBQVE7QUFDTixjQUFNLFVBQVUsSUFBSTtBQUFBLE1BQ3RCO0FBQUEsTUFDQSxTQUFTO0FBQ1AsY0FBTSxVQUFVLEtBQUs7QUFBQSxNQUN2QjtBQUFBLE1BQ0EsUUFBUSxNQUFnQjtBQUN0QixjQUFNLFFBQVEsSUFBSTtBQUFBLE1BQ3BCO0FBQUEsTUFDQSxZQUFZO0FBQ1YsY0FBTSxjQUFjO0FBQUEsTUFDdEI7QUFBQSxJQUNGO0FBQUEsRUFDRjtBQUVBLE9BQUssVUFBVTsiLAogICJuYW1lcyI6IFsiaW1wb3J0X3BoYXNlciIsICJQaGFzZXIiLCAiY29zdCIsICJsYW5lIiwgIlBoYXNlciJdCn0K
