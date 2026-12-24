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

  // ../tmp/pf-build-phaser-shim-szDjm9/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-szDjm9/phaser-global-shim.cjs"(exports, module) {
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
  var AudioController = class {
    manager;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.manager = createAudio({
        bgmVolume: 0.38,
        sfxVolume: 0.72,
        muteStorageKey: "axon_intercept_muted",
        defaultSfxMinGapMs: 45
      });
    }
    async preload() {
      if (this.loaded) return;
      this.loaded = true;
      await this.manager.load({
        bgm: "assets/audio/bgm_neural.mp3",
        click: "assets/audio/sfx_click.wav",
        deploy_ig: "assets/audio/sfx_deploy_ig.wav",
        vaccine: "assets/audio/sfx_vaccine.wav",
        precision: "assets/audio/sfx_precision.wav",
        suppress: "assets/audio/sfx_suppress.wav",
        glial: "assets/audio/sfx_glial.wav",
        debris: "assets/audio/sfx_debris.wav",
        alert: "assets/audio/sfx_alert.wav",
        win: "assets/audio/sfx_win.wav",
        lose: "assets/audio/sfx_lose.wav"
      });
    }
    unlockAndStartBgm() {
      this.manager.unlock();
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.manager.playBgm("bgm", { loop: true, volume: 0.36, fadeMs: 650 });
      }
    }
    play(key, rate = 1) {
      this.manager.playSfx(key, { rate, jitter: 0.04 });
    }
    toggleMute() {
      return this.manager.toggleMute();
    }
    isMuted() {
      return this.manager.isMuted();
    }
  };

  // src/hud.ts
  var HudController = class {
    constructor(callbacks) {
      this.callbacks = callbacks;
      const buttons = document.querySelectorAll(".treat-btn[data-treat]");
      buttons.forEach((btn) => {
        const id = btn.dataset.treat;
        this.treatButtons.set(id, btn);
        btn.addEventListener("click", (e) => {
          e.stopPropagation();
          this.callbacks.onTreatmentPress(id);
        });
      });
      this.btnStart.addEventListener("click", () => this.callbacks.onStart());
      this.btnResume.addEventListener("click", () => this.callbacks.onPauseToggle());
      this.btnRestart.addEventListener("click", () => this.callbacks.onRestart());
      this.btnPause.addEventListener("click", () => this.callbacks.onPauseToggle());
      this.btnMute.addEventListener("click", () => {
        const muted = this.callbacks.onMuteToggle();
        this.syncMuteButton(muted);
      });
      window.addEventListener("keydown", (e) => {
        if (e.repeat) return;
        if (e.key === "1") this.callbacks.onTreatmentPress("immunoglobulin");
        else if (e.key === "2") this.callbacks.onTreatmentPress("vaccine");
        else if (e.key === "3") this.callbacks.onTreatmentPress("precision");
        else if (e.key === "4") this.callbacks.onTreatmentPress("suppress");
        else if (e.key === "5") this.callbacks.onTreatmentPress("glial");
        else if (e.key === "m" || e.key === "M") {
          const muted = this.callbacks.onMuteToggle();
          this.syncMuteButton(muted);
        } else if (e.key === "p" || e.key === "P" || e.key === "Escape") {
          if (this.lastScreen === "playing" || this.lastScreen === "paused") {
            e.preventDefault();
            this.callbacks.onPauseToggle();
          }
        } else if (e.key === "Enter") {
          if (this.lastScreen === "title") this.callbacks.onStart();
          else if (this.lastScreen === "gameover") this.callbacks.onRestart();
        }
      });
    }
    callbacks;
    hudRoot = document.getElementById("hud-root");
    titleOverlay = document.getElementById("title-overlay");
    pauseOverlay = document.getElementById("pause-overlay");
    resultOverlay = document.getElementById("result-overlay");
    cardDistance = document.getElementById("card-distance");
    cardImmunity = document.getElementById("card-immunity");
    cardTissue = document.getElementById("card-tissue");
    valDistance = document.getElementById("val-distance");
    barDistance = document.getElementById("bar-distance");
    valSpeed = document.getElementById("val-speed");
    valDay = document.getElementById("val-day");
    valImmunity = document.getElementById("val-immunity");
    barImmunity = document.getElementById("bar-immunity");
    barImmunityTarget = document.getElementById("bar-immunity-target");
    valDoses = document.getElementById("val-doses");
    valImmState = document.getElementById("val-imm-state");
    valTissue = document.getElementById("val-tissue");
    barTissue = document.getElementById("bar-tissue");
    valHotspots = document.getElementById("val-hotspots");
    valTissueState = document.getElementById("val-tissue-state");
    eventBanner = document.getElementById("event-banner");
    actionHint = document.getElementById("action-hint");
    metaVaccine = document.getElementById("meta-vaccine");
    btnStart = document.getElementById("btn-start");
    btnResume = document.getElementById("btn-resume");
    btnRestart = document.getElementById("btn-restart");
    btnMute = document.getElementById("btn-mute");
    btnPause = document.getElementById("btn-pause");
    titleBest = document.getElementById("title-best");
    resultBest = document.getElementById("result-best");
    resultEyebrow = document.getElementById("result-eyebrow");
    resultTitle = document.getElementById("result-title");
    resultDesc = document.getElementById("result-desc");
    resDistance = document.getElementById("res-distance");
    resTissue = document.getElementById("res-tissue");
    resScore = document.getElementById("res-score");
    treatButtons = /* @__PURE__ */ new Map();
    isCoarse = window.matchMedia?.("(pointer: coarse)").matches ?? false;
    lastNoticeId = -1;
    lastScreen = "";
    bestRecord = { bestScore: 0, wins: 0, runs: 0 };
    setBestRecord(record) {
      this.bestRecord = record;
      const txt = record.bestScore > 0 ? `Best Protocol Score: ${record.bestScore}  \u2022  CNS Saved: ${record.wins}/${record.runs}` : "";
      this.titleBest.textContent = txt;
      this.resultBest.textContent = txt;
    }
    syncMuteButton(muted) {
      this.btnMute.textContent = muted ? "OFF" : "SFX";
      this.btnMute.style.opacity = muted ? "0.6" : "1";
    }
    render(snap) {
      if (snap.screen !== this.lastScreen) {
        this.lastScreen = snap.screen;
        this.titleOverlay.classList.toggle("hidden", snap.screen !== "title");
        this.pauseOverlay.classList.toggle("hidden", snap.screen !== "paused");
        this.resultOverlay.classList.toggle("hidden", snap.screen !== "gameover");
        this.hudRoot.classList.toggle("hidden", snap.screen === "title");
        if (snap.screen === "gameover") {
          this.populateResult(snap);
        }
      }
      if (snap.screen === "title") return;
      this.valDistance.textContent = `${snap.distanceMm} mm`;
      const travelPct = Math.max(
        0,
        Math.min(100, (snap.maxDistanceMm - snap.distanceMm) / snap.maxDistanceMm * 100)
      );
      this.barDistance.style.width = `${travelPct.toFixed(1)}%`;
      this.valSpeed.textContent = `${snap.speedMmPerDay} mm/day`;
      this.valDay.textContent = `Day ${snap.day}`;
      this.cardDistance.classList.toggle("alert", snap.distanceMm <= 240);
      this.valImmunity.textContent = `${snap.adaptiveImmunity}%`;
      this.barImmunity.style.width = `${snap.adaptiveImmunity}%`;
      this.barImmunityTarget.style.left = `${snap.immunityTarget}%`;
      this.valDoses.textContent = `Vaccine: ${Math.min(snap.vaccineDoses, snap.maxVaccineDoses)} / ${snap.maxVaccineDoses}`;
      this.valImmState.textContent = snap.suppressTimer > 0 ? `Paused (${snap.suppressTimer.toFixed(1)}s)` : snap.adaptiveImmunity < snap.immunityTarget ? "Ramping \u2191" : snap.vaccineDoses === 0 ? "Unprimed" : "Ready for Booster";
      this.cardImmunity.classList.toggle("suppressed", snap.suppressTimer > 0);
      this.valTissue.textContent = `${snap.tissueHealth}%`;
      this.barTissue.style.width = `${snap.tissueHealth}%`;
      this.barTissue.classList.toggle("low", snap.tissueHealth < 45);
      this.valHotspots.textContent = `Hotspots: ${snap.activeHotspots}`;
      this.valTissueState.textContent = snap.suppressTimer > 0 ? "Protected" : snap.overactiveImmunity ? "OVERACTIVE!" : snap.activeHotspots > 0 ? "Inflamed" : "Stable";
      this.cardTissue.classList.toggle(
        "alert",
        snap.overactiveImmunity || snap.tissueHealth < 40
      );
      this.cardTissue.classList.toggle("suppressed", snap.suppressTimer > 0);
      if (snap.notice.id !== this.lastNoticeId) {
        this.lastNoticeId = snap.notice.id;
        this.eventBanner.textContent = snap.notice.text;
        this.eventBanner.className = snap.notice.tone === "info" ? "" : snap.notice.tone;
      }
      const nextDose = Math.min(snap.vaccineDoses + 1, snap.maxVaccineDoses);
      this.metaVaccine.textContent = snap.vaccineDoses >= snap.maxVaccineDoses ? "Top-up Booster" : `Dose ${nextDose} / ${snap.maxVaccineDoses}`;
      for (const [id, btn] of this.treatButtons.entries()) {
        const cd = snap.cooldowns[id];
        const maxCd = snap.maxCooldowns[id];
        const fill = btn.querySelector(".treat-cd-fill");
        const cdTxt = btn.querySelector(".treat-cd-text");
        const isSelected = snap.selectedTreatment === id;
        btn.classList.toggle("selected", isSelected);
        btn.classList.toggle("on-cooldown", cd > 0.05);
        const pulseVaccine = id === "vaccine" && cd <= 0.05 && snap.immunityTarget < 100 && snap.adaptiveImmunity >= snap.immunityTarget - 5;
        btn.classList.toggle("pulse-ready", pulseVaccine);
        fill.style.width = cd > 0 ? `${Math.min(100, cd / maxCd * 100).toFixed(1)}%` : "0%";
        cdTxt.textContent = cd > 0.05 ? `${Math.ceil(cd)}s` : id === "vaccine" || id === "suppress" ? "CAST" : "READY";
      }
      const verb = this.isCoarse ? "Tap" : "Click";
      switch (snap.selectedTreatment) {
        case "immunoglobulin":
          this.actionHint.textContent = `${verb} any silver axon segment to deploy Immunoglobulin and slow the virus.`;
          break;
        case "precision":
          this.actionHint.textContent = `${verb} an inflamed (red) or debris-jammed (amber) axon segment to clear it.`;
          break;
        case "glial":
          this.actionHint.textContent = `${verb} any vulnerable axon segment to wrap it in protective Glial Coating.`;
          break;
        default:
          this.actionHint.textContent = `${verb} a silver axon segment to apply targeted treatments, or press Vaccine Booster [2].`;
          break;
      }
    }
    populateResult(snap) {
      this.resDistance.textContent = `${snap.distanceMm} mm`;
      this.resTissue.textContent = `${snap.tissueHealth}%`;
      this.resScore.textContent = `${snap.score}`;
      if (snap.outcome === "win") {
        this.resultEyebrow.textContent = "Central Nervous System Protected";
        this.resultTitle.className = "result-title-win";
        this.resultTitle.textContent = "VIRUS INTERCEPTED";
        this.resultDesc.textContent = `Adaptive immunity reached 100% on Day ${snap.day}, flooding the nerve pathway with neutralizing antibodies ${snap.distanceMm} mm before the Blood-Brain Barrier. Post-exposure prophylaxis succeeded!`;
      } else if (snap.outcome === "breach") {
        this.resultEyebrow.textContent = "Blood-Brain Barrier Breached";
        this.resultTitle.className = "result-title-lose";
        this.resultTitle.textContent = "CNS INFILTRATED";
        this.resultDesc.textContent = `The neurotropic virus completed its axonal journey on Day ${snap.day} with Adaptive Immunity at ${snap.adaptiveImmunity}%. Administer Vaccine Boosters earlier and slow the virus with Immunoglobulin along the nerve highway.`;
      } else {
        this.resultEyebrow.textContent = "Severe Neuro-Inflammation";
        this.resultTitle.className = "result-title-lose";
        this.resultTitle.textContent = "NERVE TISSUE COLLAPSE";
        this.resultDesc.textContent = `Unchecked inflammation hotspots and overactive immunity degraded peripheral nerve integrity on Day ${snap.day}. Combine Precision Clear, Glial Coating, and temporary Immune Suppression to safeguard tissue.`;
      }
      this.setBestRecord(this.bestRecord);
    }
  };

  // src/scenes/NeuralScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());

  // src/network.ts
  var MAX_AXON_DISTANCE_MM = 800;
  var AXON_NODES = [
    { id: 0, label: "Entry Site", nx: 0.08, ny: 0.5, distanceMm: 800, kind: "entry" },
    { id: 1, label: "Dorsal I", nx: 0.25, ny: 0.27, distanceMm: 630, kind: "peripheral" },
    { id: 2, label: "Dorsal II", nx: 0.44, ny: 0.27, distanceMm: 465, kind: "peripheral" },
    { id: 3, label: "Ventral I", nx: 0.25, ny: 0.73, distanceMm: 630, kind: "peripheral" },
    { id: 4, label: "Ventral II", nx: 0.44, ny: 0.73, distanceMm: 465, kind: "peripheral" },
    { id: 5, label: "Spinal Ganglion", nx: 0.61, ny: 0.5, distanceMm: 310, kind: "ganglion" },
    { id: 6, label: "Cervical Tract", nx: 0.76, ny: 0.5, distanceMm: 155, kind: "spinal" },
    { id: 7, label: "CNS / BBB", nx: 0.91, ny: 0.5, distanceMm: 0, kind: "cns" }
  ];
  var SEGMENT_BLUEPRINTS = [
    { id: 0, name: "Dorsal Entry Axon", from: 0, to: 1 },
    { id: 1, name: "Dorsal Mid Axon", from: 1, to: 2 },
    { id: 2, name: "Dorsal Ganglion Link", from: 2, to: 5 },
    { id: 3, name: "Ventral Entry Axon", from: 0, to: 3 },
    { id: 4, name: "Ventral Mid Axon", from: 3, to: 4 },
    { id: 5, name: "Ventral Ganglion Link", from: 4, to: 5 },
    { id: 6, name: "Spinal Ascending Tract", from: 5, to: 6 },
    { id: 7, name: "Blood-Brain Approach", from: 6, to: 7 }
  ];
  function createInitialSegments() {
    return SEGMENT_BLUEPRINTS.map((bp) => ({
      id: bp.id,
      name: bp.name,
      from: bp.from,
      to: bp.to,
      igTimer: 0,
      debrisTimer: 0,
      hotspotTimer: 0,
      glialTimer: 0
    }));
  }
  function getNextSegmentIds(segmentId) {
    const seg = SEGMENT_BLUEPRINTS[segmentId];
    if (!seg) return [];
    const nextNode = seg.to;
    return SEGMENT_BLUEPRINTS.filter((s) => s.from === nextNode).map((s) => s.id);
  }
  function computePlayfieldRect(viewWidth, viewHeight) {
    const compact = viewHeight < 460;
    const topPad = compact ? 74 : 112;
    const bottomPad = compact ? 64 : 104;
    const sidePad = Math.max(18, Math.min(48, viewWidth * 0.035));
    return {
      x: sidePad,
      y: topPad,
      width: Math.max(200, viewWidth - sidePad * 2),
      height: Math.max(140, viewHeight - topPad - bottomPad)
    };
  }
  function nodeToScreen(node, rect) {
    return {
      x: rect.x + node.nx * rect.width,
      y: rect.y + node.ny * rect.height
    };
  }
  function segmentPoint(segmentId, t, rect) {
    const bp = SEGMENT_BLUEPRINTS[segmentId];
    const a = nodeToScreen(AXON_NODES[bp.from], rect);
    const b = nodeToScreen(AXON_NODES[bp.to], rect);
    return {
      x: a.x + (b.x - a.x) * t,
      y: a.y + (b.y - a.y) * t,
      angle: Math.atan2(b.y - a.y, b.x - a.x)
    };
  }
  function distancePointToSegment(px, py, x1, y1, x2, y2) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const lenSq = dx * dx + dy * dy;
    if (lenSq < 1e-6) return Math.hypot(px - x1, py - y1);
    const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lenSq));
    const projX = x1 + t * dx;
    const projY = y1 + t * dy;
    return Math.hypot(px - projX, py - projY);
  }
  function findNearestSegment(px, py, rect, maxDistPx = 48) {
    let bestId = null;
    let bestDist = maxDistPx;
    for (const bp of SEGMENT_BLUEPRINTS) {
      const a = nodeToScreen(AXON_NODES[bp.from], rect);
      const b = nodeToScreen(AXON_NODES[bp.to], rect);
      const d = distancePointToSegment(px, py, a.x, a.y, b.x, b.y);
      if (d < bestDist) {
        bestDist = d;
        bestId = bp.id;
      }
    }
    return bestId;
  }

  // src/scenes/NeuralScene.ts
  var NeuralScene = class extends import_phaser.default.Scene {
    sim;
    onSnapshot;
    bgImage;
    bloodGfx;
    axonGfx;
    fxGfx;
    cnsSprite;
    virusSprite;
    nodeLabels = [];
    bloodLabels = [];
    segmentVisuals = [];
    activeCallouts = [];
    interceptSwarm = [];
    bloodCells = [];
    hoveredSegmentId = null;
    gamepadSegmentId = 0;
    gamepadCooldown = 0;
    animTime = 0;
    playfield = { x: 40, y: 100, width: 1200, height: 520 };
    onResizeBound;
    constructor() {
      super({ key: "NeuralScene" });
    }
    bindSimulation(sim, onSnapshot) {
      this.sim = sim;
      this.onSnapshot = onSnapshot;
    }
    spawnCallout(callout) {
      if (!this.scene || !this.scene.isActive()) return;
      const pt = segmentPoint(callout.segmentId, 0.5, this.playfield);
      const txt = this.add.text(pt.x, pt.y - 18, callout.text, {
        fontFamily: "Chakra Petch, sans-serif",
        fontSize: "14px",
        fontStyle: "bold",
        color: callout.color,
        stroke: "#060a18",
        strokeThickness: 4
      }).setOrigin(0.5).setDepth(40);
      this.activeCallouts.push({
        textObj: txt,
        age: 0,
        duration: 1.45,
        startY: pt.y - 18
      });
    }
    triggerInterceptSwarm() {
      if (!this.scene || !this.scene.isActive()) return;
      this.clearInterceptSwarm();
      const target = segmentPoint(this.sim.virus.segmentId, this.sim.virus.t, this.playfield);
      for (let i = 0; i < 14; i++) {
        const angle = i / 14 * Math.PI * 2;
        const dist = 140 + i % 3 * 55;
        const sx = target.x + Math.cos(angle) * dist;
        const sy = target.y + Math.sin(angle) * dist;
        const sp = this.add.image(sx, sy, "antibody").setDepth(32).setScale(0.16);
        this.interceptSwarm.push({
          sprite: sp,
          startX: sx,
          startY: sy,
          progress: 0,
          speed: 1.15 + i % 4 * 0.18
        });
      }
    }
    clearInterceptSwarm() {
      for (const item of this.interceptSwarm) {
        item.sprite.destroy();
      }
      this.interceptSwarm = [];
    }
    preload() {
      this.load.image("bg_neural", "assets/bg_neural.png");
      this.load.image("virus", "assets/sprites/virus.png");
      this.load.image("cns_core", "assets/sprites/cns_core.png");
      this.load.image("antibody", "assets/sprites/antibody.png");
      this.load.image("debris", "assets/sprites/debris.png");
      this.load.image("inflammation", "assets/sprites/inflammation.png");
      this.load.image("glial_shield", "assets/sprites/glial_shield.png");
    }
    create() {
      this.activeCallouts = [];
      this.interceptSwarm = [];
      this.nodeLabels = [];
      this.bloodLabels = [];
      this.segmentVisuals = [];
      this.hoveredSegmentId = null;
      this.bgImage = this.add.image(0, 0, "bg_neural").setOrigin(0.5).setDepth(0);
      this.bloodGfx = this.add.graphics().setDepth(2);
      this.axonGfx = this.add.graphics().setDepth(6);
      this.fxGfx = this.add.graphics().setDepth(26);
      this.bloodCells = [];
      for (let i = 0; i < 16; i++) {
        this.bloodCells.push({
          lane: i % 2 === 0 ? "top" : "bottom",
          t: i / 16 % 1,
          speed: 0.045 + i % 5 * 8e-3,
          offsetY: (i % 3 - 1) * 7,
          radius: 3.5 + i % 3 * 1.3
        });
      }
      const bStyle = {
        fontFamily: "Chakra Petch, sans-serif",
        fontSize: "11px",
        fontStyle: "bold",
        color: "#a389c9",
        stroke: "#070a18",
        strokeThickness: 3
      };
      this.bloodLabels.push(
        this.add.text(0, 0, "BLOODSTREAM IMMUNE PATROLS (CANNOT ENTER AXON)", bStyle).setOrigin(0.5).setDepth(4).setAlpha(0.75)
      );
      for (const bp of SEGMENT_BLUEPRINTS) {
        const ig1 = this.add.image(0, 0, "antibody").setDepth(18).setVisible(false);
        const ig2 = this.add.image(0, 0, "antibody").setDepth(18).setVisible(false);
        const debris = this.add.image(0, 0, "debris").setDepth(16).setVisible(false);
        const hotspot = this.add.image(0, 0, "inflammation").setDepth(17).setVisible(false);
        const glial = this.add.image(0, 0, "glial_shield").setDepth(12).setVisible(false);
        this.segmentVisuals.push({
          id: bp.id,
          igSprites: [ig1, ig2],
          debrisSprite: debris,
          hotspotSprite: hotspot,
          glialSprite: glial
        });
      }
      this.cnsSprite = this.add.image(0, 0, "cns_core").setDepth(15);
      this.virusSprite = this.add.image(0, 0, "virus").setDepth(24);
      const labelStyle = {
        fontFamily: "Chakra Petch, sans-serif",
        fontSize: "12px",
        fontStyle: "bold",
        color: "#cfe3ff",
        stroke: "#060a18",
        strokeThickness: 4,
        align: "center"
      };
      for (const node of AXON_NODES) {
        const show = node.kind === "entry" || node.kind === "ganglion" || node.kind === "cns";
        const txt = this.add.text(
          0,
          0,
          node.kind === "cns" ? "CNS / BBB\n0 mm" : node.kind === "entry" ? "ENTRY SITE\n800 mm" : "SPINAL GANGLION\n310 mm",
          labelStyle
        ).setOrigin(0.5).setDepth(20).setVisible(show);
        this.nodeLabels.push(txt);
      }
      this.input.on("pointermove", (pointer) => {
        if (this.sim?.screen !== "playing") {
          this.hoveredSegmentId = null;
          return;
        }
        this.hoveredSegmentId = findNearestSegment(pointer.x, pointer.y, this.playfield, 46);
      });
      this.input.on("pointerdown", (pointer) => {
        if (!this.sim || this.sim.screen !== "playing") return;
        const segId = findNearestSegment(pointer.x, pointer.y, this.playfield, 52);
        if (segId === null) return;
        this.hoveredSegmentId = segId;
        const selected = this.sim.selectedTreatment;
        if (this.sim.isGlobalTreatment(selected)) {
          const seg = this.sim.segments[segId];
          if (seg.hotspotTimer > 0 || seg.debrisTimer > 0) {
            this.sim.deployTreatment("precision", segId);
          } else {
            this.sim.deployTreatment("immunoglobulin", segId);
          }
        } else {
          this.sim.deployTreatment(selected, segId);
        }
        this.onSnapshot?.();
      });
      this.applyLayout(this.scale.width, this.scale.height);
      this.onResizeBound = (size) => {
        this.applyLayout(size.width, size.height);
      };
      this.scale.on("resize", this.onResizeBound);
      this.events.once("shutdown", () => {
        if (this.onResizeBound) {
          this.scale.off("resize", this.onResizeBound);
        }
      });
    }
    applyLayout(width, height) {
      this.playfield = computePlayfieldRect(width, height);
      const bgScale = Math.max(width / 2048, height / 1024);
      this.bgImage.setPosition(width * 0.5, height * 0.5).setScale(bgScale);
      const unitScale = Math.max(0.55, Math.min(1.05, Math.min(width / 1280, height / 720)));
      const cnsPos = nodeToScreen(AXON_NODES[7], this.playfield);
      this.cnsSprite.setPosition(cnsPos.x, cnsPos.y).setScale(0.3 * unitScale);
      for (let i = 0; i < AXON_NODES.length; i++) {
        const node = AXON_NODES[i];
        const pos = nodeToScreen(node, this.playfield);
        const lbl = this.nodeLabels[i];
        if (!lbl.visible) continue;
        const yOffset = node.kind === "cns" ? 68 * unitScale : 44 * unitScale;
        lbl.setPosition(pos.x, pos.y + yOffset);
        lbl.setFontSize(height < 460 ? "10px" : "12px");
      }
      this.bloodLabels[0]?.setPosition(
        this.playfield.x + this.playfield.width * 0.42,
        this.playfield.y + 12
      );
    }
    update(_time, deltaMs) {
      if (!this.sim) return;
      const dt = Math.min(deltaMs / 1e3, 0.05);
      this.animTime += dt;
      if (this.sim.screen === "playing") {
        this.pollGamepad(dt);
        this.sim.step(dt);
        this.onSnapshot?.();
      } else if (this.sim.screen === "title") {
      }
      this.drawBloodstream(dt);
      this.drawAxonNetwork();
      this.updateSprites(dt);
      this.updateCallouts(dt);
    }
    pollGamepad(dt) {
      if (this.gamepadCooldown > 0) {
        this.gamepadCooldown -= dt;
        return;
      }
      const pads = navigator.getGamepads?.();
      if (!pads) return;
      const pad = pads[0];
      if (!pad) return;
      const axisX = pad.axes[0] ?? 0;
      if (axisX > 0.5 || pad.buttons[15]?.pressed) {
        this.gamepadSegmentId = (this.gamepadSegmentId + 1) % SEGMENT_BLUEPRINTS.length;
        this.hoveredSegmentId = this.gamepadSegmentId;
        this.gamepadCooldown = 0.2;
      } else if (axisX < -0.5 || pad.buttons[14]?.pressed) {
        this.gamepadSegmentId = (this.gamepadSegmentId - 1 + SEGMENT_BLUEPRINTS.length) % SEGMENT_BLUEPRINTS.length;
        this.hoveredSegmentId = this.gamepadSegmentId;
        this.gamepadCooldown = 0.2;
      } else if (pad.buttons[0]?.pressed) {
        this.sim.deployTreatment(this.sim.selectedTreatment, this.gamepadSegmentId);
        this.gamepadCooldown = 0.25;
      } else if (pad.buttons[4]?.pressed || pad.buttons[5]?.pressed) {
        const order = ["immunoglobulin", "vaccine", "precision", "suppress", "glial"];
        const idx = order.indexOf(this.sim.selectedTreatment);
        const next = pad.buttons[5]?.pressed ? (idx + 1) % order.length : (idx - 1 + order.length) % order.length;
        this.sim.selectTreatment(order[next]);
        this.gamepadCooldown = 0.22;
      }
    }
    drawBloodstream(dt) {
      const g = this.bloodGfx;
      g.clear();
      const topY = this.playfield.y + 12;
      const botY = this.playfield.y + this.playfield.height - 10;
      g.lineStyle(22, 3872838, 0.24);
      g.beginPath();
      g.moveTo(0, topY);
      g.lineTo(this.scale.width, topY);
      g.moveTo(0, botY);
      g.lineTo(this.scale.width, botY);
      g.strokePath();
      for (const c of this.bloodCells) {
        c.t = (c.t + c.speed * dt) % 1;
        const x = c.t * this.scale.width;
        const y = (c.lane === "top" ? topY : botY) + c.offsetY + Math.sin(this.animTime * 2 + c.t * 12) * 2.5;
        g.fillStyle(10451690, 0.36);
        g.fillCircle(x, y, c.radius * 1.45);
        g.fillStyle(14073082, 0.58);
        g.fillCircle(x, y, c.radius * 0.72);
      }
    }
    drawAxonNetwork() {
      const g = this.axonGfx;
      const fx = this.fxGfx;
      g.clear();
      fx.clear();
      const isTargetedTool = !this.sim.isGlobalTreatment(this.sim.selectedTreatment);
      for (const seg of this.sim.segments) {
        const bp = SEGMENT_BLUEPRINTS[seg.id];
        const a = nodeToScreen(AXON_NODES[bp.from], this.playfield);
        const b = nodeToScreen(AXON_NODES[bp.to], this.playfield);
        const isHovered = this.hoveredSegmentId === seg.id && this.sim.screen === "playing";
        const isVirusSeg = this.sim.virus.segmentId === seg.id;
        g.lineStyle(isHovered ? 22 : 16, isHovered ? 3729663 : 3890139, isHovered ? 0.34 : 0.2);
        g.beginPath();
        g.moveTo(a.x, a.y);
        g.lineTo(b.x, b.y);
        g.strokePath();
        if (seg.glialTimer > 0) {
          g.lineStyle(18, 3073702, 0.35 + Math.sin(this.animTime * 4) * 0.08);
          g.beginPath();
          g.moveTo(a.x, a.y);
          g.lineTo(b.x, b.y);
          g.strokePath();
        }
        if (seg.hotspotTimer > 0) {
          g.lineStyle(18, 16729967, 0.34 + Math.sin(this.animTime * 8) * 0.14);
          g.beginPath();
          g.moveTo(a.x, a.y);
          g.lineTo(b.x, b.y);
          g.strokePath();
        }
        if (seg.igTimer > 0) {
          g.lineStyle(14, 3729663, 0.42);
          g.beginPath();
          g.moveTo(a.x, a.y);
          g.lineTo(b.x, b.y);
          g.strokePath();
        }
        const coreColor = isVirusSeg ? 15128831 : 12113151;
        g.lineStyle(5, coreColor, 0.85);
        g.beginPath();
        g.moveTo(a.x, a.y);
        g.lineTo(b.x, b.y);
        g.strokePath();
        g.lineStyle(1.8, 16777215, 0.85);
        g.beginPath();
        g.moveTo(a.x, a.y);
        g.lineTo(b.x, b.y);
        g.strokePath();
        const pulseT = (this.animTime * 0.55 + seg.id * 0.23) % 1;
        const px = a.x + (b.x - a.x) * pulseT;
        const py = a.y + (b.y - a.y) * pulseT;
        g.fillStyle(15267583, 0.92);
        g.fillCircle(px, py, 3.6);
        g.fillStyle(7651580, 0.35);
        g.fillCircle(px, py, 8.5);
        if (isHovered && isTargetedTool) {
          const mx = (a.x + b.x) * 0.5;
          const my = (a.y + b.y) * 0.5;
          fx.lineStyle(2, 3729663, 0.85);
          fx.strokeCircle(mx, my, 24 + Math.sin(this.animTime * 6) * 3);
        }
      }
      for (const node of AXON_NODES) {
        if (node.kind === "cns") continue;
        const p = nodeToScreen(node, this.playfield);
        const r = node.kind === "ganglion" ? 14 : node.kind === "entry" ? 13 : 9;
        g.fillStyle(1451087, 1);
        g.fillCircle(p.x, p.y, r);
        g.lineStyle(2.5, node.kind === "entry" ? 16739211 : 10868991, 0.95);
        g.strokeCircle(p.x, p.y, r);
        g.fillStyle(16777215, 0.85);
        g.fillCircle(p.x, p.y, r * 0.32);
      }
      if (this.sim.suppressTimer > 0) {
        fx.lineStyle(3, 11766015, 0.45);
        fx.strokeRoundedRect(
          this.playfield.x,
          this.playfield.y,
          this.playfield.width,
          this.playfield.height,
          18
        );
      }
      if (this.sim.virus.distanceMm <= 240 && this.sim.screen === "playing") {
        const cnsPos = nodeToScreen(AXON_NODES[7], this.playfield);
        const pulse = 54 + Math.sin(this.animTime * 9) * 8;
        fx.lineStyle(3, 16729967, 0.72);
        fx.strokeCircle(cnsPos.x, cnsPos.y, pulse);
      }
    }
    updateSprites(dt) {
      const unitScale = Math.max(
        0.52,
        Math.min(1, Math.min(this.scale.width / 1280, this.scale.height / 720))
      );
      this.cnsSprite.rotation = Math.sin(this.animTime * 0.65) * 0.08;
      const vp = segmentPoint(this.sim.virus.segmentId, this.sim.virus.t, this.playfield);
      const wiggle = Math.sin(this.animTime * 7.5) * 3.5;
      const perpX = -Math.sin(vp.angle) * wiggle;
      const perpY = Math.cos(vp.angle) * wiggle;
      this.virusSprite.setPosition(vp.x + perpX, vp.y + perpY).setRotation(vp.angle).setScale((this.sim.virus.intercepted ? 0.12 : 0.24) * unitScale);
      if (!this.sim.virus.intercepted) {
        this.fxGfx.lineStyle(
          2,
          this.sim.virus.slowedByIg ? 3729663 : 16729967,
          0.55 + Math.sin(this.animTime * 8) * 0.25
        );
        this.fxGfx.strokeCircle(vp.x + perpX, vp.y + perpY, 24 * unitScale);
      }
      for (const vis of this.segmentVisuals) {
        const seg = this.sim.segments[vis.id];
        const mid = segmentPoint(seg.id, 0.5, this.playfield);
        if (seg.glialTimer > 0) {
          vis.glialSprite.setVisible(true).setPosition(mid.x, mid.y).setScale(0.24 * unitScale).setAlpha(0.75 + Math.sin(this.animTime * 3.5) * 0.12).setRotation(this.animTime * 0.4);
        } else {
          vis.glialSprite.setVisible(false);
        }
        if (seg.debrisTimer > 0) {
          const dp = segmentPoint(seg.id, 0.58, this.playfield);
          vis.debrisSprite.setVisible(true).setPosition(dp.x, dp.y).setScale(0.21 * unitScale).setRotation(Math.sin(this.animTime * 1.4 + seg.id) * 0.16);
        } else {
          vis.debrisSprite.setVisible(false);
        }
        if (seg.hotspotTimer > 0) {
          const hp = segmentPoint(seg.id, 0.42, this.playfield);
          const pulse = (0.21 + Math.sin(this.animTime * 7 + seg.id) * 0.025) * unitScale;
          vis.hotspotSprite.setVisible(true).setPosition(hp.x, hp.y).setScale(pulse).setRotation(this.animTime * 0.65);
        } else {
          vis.hotspotSprite.setVisible(false);
        }
        if (seg.igTimer > 0) {
          vis.igSprites.forEach((sp, idx) => {
            const orbitT = this.animTime * 2.4 + idx * Math.PI + seg.id;
            const r = 18 * unitScale;
            sp.setVisible(true).setPosition(mid.x + Math.cos(orbitT) * r, mid.y + Math.sin(orbitT) * r).setScale(0.14 * unitScale).setRotation(orbitT + Math.PI * 0.5);
          });
        } else {
          vis.igSprites.forEach((sp) => sp.setVisible(false));
        }
      }
      if (this.interceptSwarm.length > 0) {
        const target = segmentPoint(this.sim.virus.segmentId, this.sim.virus.t, this.playfield);
        for (const ab of this.interceptSwarm) {
          ab.progress = Math.min(1, ab.progress + dt * ab.speed);
          const ease = 1 - Math.pow(1 - ab.progress, 3);
          const x = ab.startX + (target.x - ab.startX) * ease;
          const y = ab.startY + (target.y - ab.startY) * ease;
          ab.sprite.setPosition(x, y).setRotation(Math.atan2(target.y - ab.startY, target.x - ab.startX) + Math.PI * 0.5).setScale(0.15 * unitScale);
        }
      }
    }
    updateCallouts(dt) {
      for (let i = this.activeCallouts.length - 1; i >= 0; i--) {
        const c = this.activeCallouts[i];
        c.age += dt;
        const p = c.age / c.duration;
        if (p >= 1) {
          c.textObj.destroy();
          this.activeCallouts.splice(i, 1);
        } else {
          c.textObj.y = c.startY - p * 34;
          c.textObj.setAlpha(1 - Math.pow(p, 2));
        }
      }
    }
  };

  // src/simulation.ts
  var TREATMENT_COOLDOWNS = {
    immunoglobulin: 7,
    vaccine: 11.5,
    precision: 5,
    suppress: 13,
    glial: 8.5
  };
  var AxonSimulation = class {
    screen = "title";
    outcome = "none";
    segments = createInitialSegments();
    virus;
    elapsedSec = 0;
    day = 1;
    adaptiveImmunity = 0;
    immunityTarget = 0;
    vaccineDoses = 0;
    maxVaccineDoses = 4;
    tissueHealth = 100;
    suppressTimer = 0;
    overactiveImmunity = false;
    score = 0;
    selectedTreatment = "immunoglobulin";
    cooldowns = {
      immunoglobulin: 0,
      vaccine: 0,
      precision: 0,
      suppress: 0,
      glial: 0
    };
    notice = {
      id: 1,
      tone: "info",
      text: "Stealth neurotropic virus detected in peripheral nerve axon \u2014 evading bloodstream patrols."
    };
    rngState = 1337;
    nextDebrisTimer = 8.5;
    nextHotspotTimer = 11.5;
    calloutSeq = 1;
    noticeSeq = 1;
    warnedNearCns = false;
    warnedOveractive = false;
    callbacks;
    constructor(callbacks = {}) {
      this.callbacks = callbacks;
      this.virus = this.createInitialVirus();
    }
    createInitialVirus() {
      return {
        segmentId: 0,
        t: 0.04,
        distanceMm: MAX_AXON_DISTANCE_MM,
        currentSpeedMmPerDay: 16,
        slowedByIg: false,
        slowedByDebris: false,
        intercepted: false
      };
    }
    rand() {
      this.rngState = this.rngState * 1664525 + 1013904223 >>> 0;
      return this.rngState / 4294967295;
    }
    startNewRun(seed = Date.now() & 268435455) {
      this.rngState = seed || 1337;
      this.screen = "playing";
      this.outcome = "none";
      this.segments = createInitialSegments();
      const startBranch = this.rand() < 0.5 ? 0 : 3;
      this.virus = {
        segmentId: startBranch,
        t: 0.03,
        distanceMm: MAX_AXON_DISTANCE_MM,
        currentSpeedMmPerDay: 16,
        slowedByIg: false,
        slowedByDebris: false,
        intercepted: false
      };
      this.elapsedSec = 0;
      this.day = 1;
      this.adaptiveImmunity = 0;
      this.immunityTarget = 0;
      this.vaccineDoses = 0;
      this.tissueHealth = 100;
      this.suppressTimer = 0;
      this.overactiveImmunity = false;
      this.score = 0;
      this.selectedTreatment = "immunoglobulin";
      this.cooldowns = {
        immunoglobulin: 0,
        vaccine: 0,
        precision: 0,
        suppress: 0,
        glial: 0
      };
      this.nextDebrisTimer = 7.5;
      this.nextHotspotTimer = 10.5;
      this.warnedNearCns = false;
      this.warnedOveractive = false;
      this.pushNotice(
        "Virus entered peripheral axon \u2014 standard bloodstream patrols cannot reach it. Start Vaccine Boosters & deploy Immunoglobulin!",
        "info"
      );
    }
    pause() {
      if (this.screen === "playing") {
        this.screen = "paused";
      }
    }
    resume() {
      if (this.screen === "paused") {
        this.screen = "playing";
      }
    }
    selectTreatment(id) {
      this.selectedTreatment = id;
      this.callbacks.onSfx?.("click");
    }
    isGlobalTreatment(id) {
      return id === "vaccine" || id === "suppress";
    }
    deployTreatment(id, segmentId) {
      if (this.screen !== "playing") return false;
      if (this.cooldowns[id] > 0.01) {
        this.pushNotice(`${this.labelFor(id)} recharging (${Math.ceil(this.cooldowns[id])}s).`, "warn");
        return false;
      }
      if (id === "vaccine") {
        this.vaccineDoses += 1;
        const gain = 27;
        this.immunityTarget = Math.min(100, this.immunityTarget + gain);
        this.cooldowns.vaccine = TREATMENT_COOLDOWNS.vaccine;
        this.callbacks.onSfx?.("vaccine");
        this.emitCallout(
          this.virus.segmentId,
          `VACCINE DOSE ${Math.min(this.vaccineDoses, this.maxVaccineDoses)}`,
          "#ffd166"
        );
        const stageNotes = [
          "Dose 1 administered \u2014 antigen presentation priming naive B-cells.",
          "Dose 2 administered \u2014 clonal expansion accelerating adaptive immunity.",
          "Dose 3 administered \u2014 high-affinity neutralizing antibodies maturing.",
          "Final Booster administered \u2014 full seroconversion approaching 100%!"
        ];
        const msg = stageNotes[Math.min(this.vaccineDoses - 1, stageNotes.length - 1)] || "Supplemental booster active \u2014 accelerating adaptive immunity.";
        this.pushNotice(msg, "good");
        return true;
      }
      if (id === "suppress") {
        this.suppressTimer = 6;
        this.overactiveImmunity = false;
        this.cooldowns.suppress = TREATMENT_COOLDOWNS.suppress;
        this.callbacks.onSfx?.("suppress");
        this.emitCallout(5, "IMMUNE SUPPRESSED (6s)", "#b388ff");
        this.pushNotice(
          "Temporary Immune Suppression active (6s) \u2014 nerve tissue protected, adaptive ramp paused.",
          "info"
        );
        return true;
      }
      if (segmentId === void 0 || segmentId < 0 || segmentId >= this.segments.length) {
        return false;
      }
      const seg = this.segments[segmentId];
      if (id === "immunoglobulin") {
        const jammed = seg.debrisTimer > 0;
        seg.igTimer = jammed ? 7.5 : 10;
        this.cooldowns.immunoglobulin = TREATMENT_COOLDOWNS.immunoglobulin;
        this.callbacks.onSfx?.("deploy_ig");
        if (this.virus.segmentId === seg.id) {
          const pushback = jammed ? 0.04 : 0.09;
          this.virus.t = Math.max(0.02, this.virus.t - pushback);
          this.emitCallout(
            seg.id,
            jammed ? "IG SLOWED BY DEBRIS" : "VIRUS BOUND & SLOWED!",
            "#38e8ff"
          );
          this.pushNotice(
            jammed ? `Immunoglobulin deployed on ${seg.name}, but cellular debris is slowing antibody binding!` : `Immunoglobulin bound to virus on ${seg.name} \u2014 retrograde transport slowed by 68%!`,
            jammed ? "warn" : "good"
          );
        } else {
          this.emitCallout(seg.id, "IG INTERCEPT ZONE", "#38e8ff");
          this.pushNotice(`Immunoglobulin deployed along ${seg.name}.`, "info");
        }
        return true;
      }
      if (id === "precision") {
        if (seg.hotspotTimer <= 0 && seg.debrisTimer <= 0) {
          this.pushNotice(
            `No inflammation hotspot or cellular debris on ${seg.name} to clear.`,
            "warn"
          );
          return false;
        }
        const hadHotspot = seg.hotspotTimer > 0;
        const hadDebris = seg.debrisTimer > 0;
        seg.hotspotTimer = 0;
        seg.debrisTimer = 0;
        if (hadHotspot) {
          this.tissueHealth = Math.min(100, this.tissueHealth + 6);
        }
        this.cooldowns.precision = TREATMENT_COOLDOWNS.precision;
        this.callbacks.onSfx?.("precision");
        const label = hadHotspot && hadDebris ? "HOTSPOT & JAM CLEARED" : hadHotspot ? "HOTSPOT CLEARED (+6%)" : "DEBRIS JAM CLEARED";
        this.emitCallout(seg.id, label, "#ff9f96");
        this.pushNotice(`Precision treatment cleared ${seg.name}.`, "good");
        return true;
      }
      if (id === "glial") {
        seg.glialTimer = 16;
        this.cooldowns.glial = TREATMENT_COOLDOWNS.glial;
        this.callbacks.onSfx?.("glial");
        this.emitCallout(seg.id, "GLIAL SHIELD (16s)", "#2ee6a6");
        this.pushNotice(
          `Glial myelin coating wrapped around ${seg.name} \u2014 shielding nerve tissue from inflammation & debris.`,
          "good"
        );
        return true;
      }
      return false;
    }
    step(dt) {
      if (this.screen !== "playing" || dt <= 0) return;
      const clampedDt = Math.min(dt, 0.1);
      this.elapsedSec += clampedDt;
      this.day = 1 + Math.floor(this.elapsedSec / 2);
      for (const k of Object.keys(this.cooldowns)) {
        if (this.cooldowns[k] > 0) {
          this.cooldowns[k] = Math.max(0, this.cooldowns[k] - clampedDt);
        }
      }
      if (this.suppressTimer > 0) {
        this.suppressTimer = Math.max(0, this.suppressTimer - clampedDt);
      }
      let activeHotspots = 0;
      let totalDrainPerSec = 0;
      for (const seg of this.segments) {
        if (seg.igTimer > 0) seg.igTimer = Math.max(0, seg.igTimer - clampedDt);
        if (seg.debrisTimer > 0) seg.debrisTimer = Math.max(0, seg.debrisTimer - clampedDt);
        if (seg.glialTimer > 0) seg.glialTimer = Math.max(0, seg.glialTimer - clampedDt);
        if (seg.hotspotTimer > 0) {
          const coolRate = this.suppressTimer > 0 ? 2.5 : 1;
          seg.hotspotTimer = Math.max(0, seg.hotspotTimer - clampedDt * coolRate);
          if (seg.hotspotTimer > 0) {
            activeHotspots += 1;
            const baseDrain = seg.glialTimer > 0 ? 0.55 : 2.15;
            totalDrainPerSec += baseDrain;
          }
        }
      }
      if (this.suppressTimer > 0) {
        this.overactiveImmunity = false;
        totalDrainPerSec = 0;
      } else {
        const surge = this.adaptiveImmunity >= 52 && activeHotspots >= 2;
        this.overactiveImmunity = surge;
        if (surge) {
          totalDrainPerSec *= 1.65;
          if (!this.warnedOveractive) {
            this.warnedOveractive = true;
            this.callbacks.onSfx?.("alert");
            this.pushNotice(
              "OVERACTIVE IMMUNITY SPIKE! Use Immune Suppression [4] or Precision Clear [3] to protect nerve tissue!",
              "danger"
            );
          }
        } else {
          this.warnedOveractive = false;
        }
      }
      if (totalDrainPerSec > 0) {
        this.tissueHealth = Math.max(0, this.tissueHealth - totalDrainPerSec * clampedDt);
        if (this.tissueHealth <= 0) {
          this.finishRun("tissue");
          return;
        }
      }
      if (this.suppressTimer <= 0 && this.adaptiveImmunity < this.immunityTarget) {
        const rampPerSec = 4.4;
        this.adaptiveImmunity = Math.min(
          this.immunityTarget,
          this.adaptiveImmunity + rampPerSec * clampedDt
        );
      }
      if (this.adaptiveImmunity >= 100) {
        this.virus.intercepted = true;
        this.finishRun("win");
        return;
      }
      this.nextDebrisTimer -= clampedDt;
      if (this.nextDebrisTimer <= 0) {
        this.spawnDebrisEvent();
        this.nextDebrisTimer = 12.5 + this.rand() * 5;
      }
      this.nextHotspotTimer -= clampedDt;
      if (this.nextHotspotTimer <= 0) {
        this.spawnHotspotEvent();
        const accel = this.adaptiveImmunity >= 45 ? 0.78 : 1;
        this.nextHotspotTimer = (10.5 + this.rand() * 4.5) * accel;
      }
      const curSeg = this.segments[this.virus.segmentId];
      const bp = SEGMENT_BLUEPRINTS[curSeg.id];
      const fromNode = AXON_NODES[bp.from];
      const toNode = AXON_NODES[bp.to];
      const segLengthMm = Math.max(1, fromNode.distanceMm - toNode.distanceMm);
      const isSpinal = curSeg.id >= 6;
      let speedMmPerDay = isSpinal ? 21 : 16;
      const hasIg = curSeg.igTimer > 0;
      const hasDebris = curSeg.debrisTimer > 0;
      if (hasIg && hasDebris) {
        speedMmPerDay *= 0.46;
      } else if (hasIg) {
        speedMmPerDay *= 0.32;
      } else if (hasDebris) {
        speedMmPerDay *= 0.42;
      }
      this.virus.currentSpeedMmPerDay = speedMmPerDay;
      this.virus.slowedByIg = hasIg;
      this.virus.slowedByDebris = hasDebris;
      const mmMoved = speedMmPerDay / 2 * clampedDt;
      this.virus.t += mmMoved / segLengthMm;
      if (this.virus.t >= 1) {
        const nextIds = getNextSegmentIds(curSeg.id);
        if (nextIds.length === 0) {
          this.virus.t = 1;
          this.virus.distanceMm = 0;
          this.finishRun("breach");
          return;
        }
        const nextSegId = nextIds[0];
        this.virus.segmentId = nextSegId;
        this.virus.t = 0.01;
      }
      const vSeg = SEGMENT_BLUEPRINTS[this.virus.segmentId];
      const vFrom = AXON_NODES[vSeg.from];
      const vTo = AXON_NODES[vSeg.to];
      this.virus.distanceMm = Math.max(
        0,
        vFrom.distanceMm - (vFrom.distanceMm - vTo.distanceMm) * this.virus.t
      );
      if (!this.warnedNearCns && this.virus.distanceMm <= 240) {
        this.warnedNearCns = true;
        this.callbacks.onSfx?.("alert");
        this.pushNotice(
          "CRITICAL: Virus entering Cervical Spinal Tract \u2014 Blood-Brain Barrier breach imminent!",
          "danger"
        );
      }
      this.score = Math.round(
        this.adaptiveImmunity * 10 + this.tissueHealth * 4 + this.virus.distanceMm * 0.5
      );
    }
    spawnDebrisEvent() {
      const candidates = this.segments.filter((s) => s.debrisTimer <= 0 && s.glialTimer <= 0);
      if (candidates.length === 0) return;
      const preferred = candidates.filter(
        (s) => s.id === this.virus.segmentId || s.id >= 5 || getNextSegmentIds(this.virus.segmentId).includes(s.id)
      );
      const pool = preferred.length > 0 && this.rand() < 0.72 ? preferred : candidates;
      const chosen = pool[Math.floor(this.rand() * pool.length)];
      chosen.debrisTimer = 14;
      this.callbacks.onSfx?.("debris");
      this.emitCallout(chosen.id, "CELLULAR DEBRIS JAM", "#ff9f43");
      this.pushNotice(
        `Cellular debris jam on ${chosen.name} \u2014 slowing both viral transport and local antibody delivery.`,
        "warn"
      );
    }
    spawnHotspotEvent() {
      const candidates = this.segments.filter((s) => s.hotspotTimer <= 0 && s.glialTimer <= 0);
      if (candidates.length === 0) return;
      const igActive = candidates.filter((s) => s.igTimer > 0 || s.id === this.virus.segmentId);
      const pool = igActive.length > 0 && this.rand() < 0.65 ? igActive : candidates;
      const chosen = pool[Math.floor(this.rand() * pool.length)];
      chosen.hotspotTimer = 18;
      this.callbacks.onSfx?.("alert");
      this.emitCallout(chosen.id, "INFLAMMATION HOTSPOT", "#ff476f");
      this.pushNotice(
        `Inflammation hotspot flared on ${chosen.name} \u2014 clear with Precision Clear [3] or shield with Glial Coating [5]!`,
        "warn"
      );
    }
    finishRun(result) {
      this.screen = "gameover";
      this.outcome = result;
      if (result === "win") {
        this.score = Math.round(
          1e3 + this.virus.distanceMm * 2.5 + this.tissueHealth * 12
        );
        this.callbacks.onSfx?.("win");
        this.pushNotice(
          `Adaptive immunity reached 100%! Systemic antibodies intercepted the virus ${Math.round(this.virus.distanceMm)} mm from the CNS.`,
          "good"
        );
      } else if (result === "breach") {
        this.score = Math.round(this.adaptiveImmunity * 6 + this.tissueHealth * 2);
        this.callbacks.onSfx?.("lose");
        this.pushNotice("Blood-Brain Barrier breached \u2014 neurotropic virus reached the CNS.", "danger");
      } else {
        this.score = Math.round(this.adaptiveImmunity * 5 + this.virus.distanceMm * 0.6);
        this.callbacks.onSfx?.("lose");
        this.pushNotice("Nerve tissue integrity collapsed from unchecked inflammation.", "danger");
      }
      this.callbacks.onOutcome?.(result, this.score);
    }
    pushNotice(text, tone) {
      this.noticeSeq += 1;
      this.notice = { id: this.noticeSeq, text, tone };
    }
    emitCallout(segmentId, text, color) {
      this.calloutSeq += 1;
      this.callbacks.onCallout?.({
        id: this.calloutSeq,
        segmentId,
        text,
        color
      });
    }
    labelFor(id) {
      switch (id) {
        case "immunoglobulin":
          return "Immunoglobulin";
        case "vaccine":
          return "Vaccine Booster";
        case "precision":
          return "Precision Clear";
        case "suppress":
          return "Immune Suppression";
        case "glial":
          return "Glial Coating";
      }
    }
    getSnapshot() {
      let activeHotspots = 0;
      let activeDebris = 0;
      for (const seg of this.segments) {
        if (seg.hotspotTimer > 0) activeHotspots += 1;
        if (seg.debrisTimer > 0) activeDebris += 1;
      }
      const vSeg = SEGMENT_BLUEPRINTS[this.virus.segmentId];
      const fromN = AXON_NODES[vSeg.from];
      const toN = AXON_NODES[vSeg.to];
      const vx = fromN.nx + (toN.nx - fromN.nx) * this.virus.t;
      const vy = fromN.ny + (toN.ny - fromN.ny) * this.virus.t;
      return {
        screen: this.screen,
        outcome: this.outcome,
        score: this.score,
        lives: Math.ceil(this.tissueHealth / 25),
        day: this.day,
        distanceMm: Math.round(this.virus.distanceMm),
        maxDistanceMm: MAX_AXON_DISTANCE_MM,
        speedMmPerDay: Math.round(this.virus.currentSpeedMmPerDay * 10) / 10,
        adaptiveImmunity: Math.round(this.adaptiveImmunity),
        immunityTarget: Math.round(this.immunityTarget),
        vaccineDoses: this.vaccineDoses,
        maxVaccineDoses: this.maxVaccineDoses,
        tissueHealth: Math.round(this.tissueHealth),
        suppressTimer: Math.round(this.suppressTimer * 10) / 10,
        overactiveImmunity: this.overactiveImmunity,
        activeHotspots,
        activeDebris,
        selectedTreatment: this.selectedTreatment,
        cooldowns: { ...this.cooldowns },
        maxCooldowns: { ...TREATMENT_COOLDOWNS },
        notice: { ...this.notice },
        player: {
          x: Math.round(vx * 1e3) / 1e3,
          y: Math.round(vy * 1e3) / 1e3,
          selectedTreatment: this.selectedTreatment
        }
      };
    }
  };

  // src/main.ts
  var RECORD_KEY = "axon_intercept_record_v1";
  var DEFAULT_RECORD = { bestScore: 0, wins: 0, runs: 0 };
  async function bootstrap() {
    if (document.fonts?.ready) {
      await document.fonts.ready;
    }
    const audio = new AudioController();
    void audio.preload();
    let bestRecord = { ...DEFAULT_RECORD };
    try {
      const saved = await loadState(RECORD_KEY, DEFAULT_RECORD);
      bestRecord = {
        bestScore: Number.isFinite(saved?.bestScore) ? saved.bestScore : 0,
        wins: Number.isFinite(saved?.wins) ? saved.wins : 0,
        runs: Number.isFinite(saved?.runs) ? saved.runs : 0
      };
    } catch {
      bestRecord = { ...DEFAULT_RECORD };
    }
    const scene = new NeuralScene();
    const sim = new AxonSimulation({
      onSfx: (key) => audio.play(key),
      onCallout: (callout) => scene.spawnCallout(callout),
      onOutcome: (outcome, score) => {
        if (outcome === "win") {
          scene.triggerInterceptSwarm();
        }
        bestRecord = {
          bestScore: Math.max(bestRecord.bestScore, score),
          wins: bestRecord.wins + (outcome === "win" ? 1 : 0),
          runs: bestRecord.runs + 1
        };
        hud.setBestRecord(bestRecord);
        void saveState(RECORD_KEY, bestRecord);
      }
    });
    const syncHudAndHandle = () => {
      const snap = sim.getSnapshot();
      hud.render(snap);
      if (window.game) {
        window.game.state = snap;
      }
    };
    const startProtocol = () => {
      audio.unlockAndStartBgm();
      audio.play("click");
      scene.clearInterceptSwarm();
      sim.startNewRun();
      syncHudAndHandle();
    };
    const hud = new HudController({
      onStart: startProtocol,
      onRestart: startProtocol,
      onPauseToggle: () => {
        audio.unlockAndStartBgm();
        audio.play("click");
        if (sim.screen === "playing") sim.pause();
        else if (sim.screen === "paused") sim.resume();
        syncHudAndHandle();
      },
      onMuteToggle: () => {
        audio.unlockAndStartBgm();
        return audio.toggleMute();
      },
      onTreatmentPress: (id) => {
        audio.unlockAndStartBgm();
        if (sim.screen !== "playing") return;
        if (sim.isGlobalTreatment(id)) {
          sim.deployTreatment(id);
        } else {
          sim.selectTreatment(id);
        }
        syncHudAndHandle();
      }
    });
    hud.setBestRecord(bestRecord);
    hud.syncMuteButton(audio.isMuted());
    scene.bindSimulation(sim, syncHudAndHandle);
    const phaserGame = new import_phaser2.default.Game({
      type: import_phaser2.default.AUTO,
      parent: "game-container",
      backgroundColor: "#070a18",
      scale: {
        mode: import_phaser2.default.Scale.RESIZE,
        width: window.innerWidth,
        height: window.innerHeight
      },
      render: {
        antialias: true,
        mipmapFilter: "LINEAR_MIPMAP_LINEAR",
        powerPreference: "high-performance"
      },
      scene: [scene]
    });
    phaserGame.canvas?.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
    });
    window.game = {
      state: sim.getSnapshot(),
      sim: (seconds) => {
        const steps = Math.max(1, Math.round(seconds * 60));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          sim.step(dt);
        }
        syncHudAndHandle();
      },
      pause: () => {
        sim.pause();
        syncHudAndHandle();
      },
      resume: () => {
        sim.resume();
        syncHudAndHandle();
      },
      start: () => {
        startProtocol();
      },
      deployTreatment: (id, segmentId) => {
        const ok = sim.deployTreatment(id, segmentId);
        syncHudAndHandle();
        return ok;
      },
      selectTreatment: (id) => {
        sim.selectTreatment(id);
        syncHudAndHandle();
      }
    };
    syncHudAndHandle();
  }
  void bootstrap();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLXN6RGptOS9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uL3NyYy9tYWluLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0udHMiLCAiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpby50cyIsICIuLi9zcmMvYXVkaW8udHMiLCAiLi4vc3JjL2h1ZC50cyIsICIuLi9zcmMvc2NlbmVzL05ldXJhbFNjZW5lLnRzIiwgIi4uL3NyYy9uZXR3b3JrLnRzIiwgIi4uL3NyYy9zaW11bGF0aW9uLnRzIl0sCiAgInNvdXJjZXNDb250ZW50IjogWyJtb2R1bGUuZXhwb3J0cyA9IGdsb2JhbFRoaXMuUGhhc2VyO1xuIiwgImltcG9ydCBQaGFzZXIgZnJvbSAncGhhc2VyJztcbmltcG9ydCB7IGxvYWRTdGF0ZSwgc2F2ZVN0YXRlIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5pbXBvcnQgeyBBdWRpb0NvbnRyb2xsZXIgfSBmcm9tICcuL2F1ZGlvJztcbmltcG9ydCB7IEh1ZENvbnRyb2xsZXIgfSBmcm9tICcuL2h1ZCc7XG5pbXBvcnQgeyBOZXVyYWxTY2VuZSB9IGZyb20gJy4vc2NlbmVzL05ldXJhbFNjZW5lJztcbmltcG9ydCB7IEF4b25TaW11bGF0aW9uIH0gZnJvbSAnLi9zaW11bGF0aW9uJztcbmltcG9ydCB7IEJlc3RSZWNvcmQsIFRyZWF0bWVudElkIH0gZnJvbSAnLi90eXBlcyc7XG5cbmNvbnN0IFJFQ09SRF9LRVkgPSAnYXhvbl9pbnRlcmNlcHRfcmVjb3JkX3YxJztcbmNvbnN0IERFRkFVTFRfUkVDT1JEOiBCZXN0UmVjb3JkID0geyBiZXN0U2NvcmU6IDAsIHdpbnM6IDAsIHJ1bnM6IDAgfTtcblxuYXN5bmMgZnVuY3Rpb24gYm9vdHN0cmFwKCk6IFByb21pc2U8dm9pZD4ge1xuICBpZiAoZG9jdW1lbnQuZm9udHM/LnJlYWR5KSB7XG4gICAgYXdhaXQgZG9jdW1lbnQuZm9udHMucmVhZHk7XG4gIH1cblxuICBjb25zdCBhdWRpbyA9IG5ldyBBdWRpb0NvbnRyb2xsZXIoKTtcbiAgdm9pZCBhdWRpby5wcmVsb2FkKCk7XG5cbiAgbGV0IGJlc3RSZWNvcmQ6IEJlc3RSZWNvcmQgPSB7IC4uLkRFRkFVTFRfUkVDT1JEIH07XG4gIHRyeSB7XG4gICAgY29uc3Qgc2F2ZWQgPSBhd2FpdCBsb2FkU3RhdGU8QmVzdFJlY29yZD4oUkVDT1JEX0tFWSwgREVGQVVMVF9SRUNPUkQpO1xuICAgIGJlc3RSZWNvcmQgPSB7XG4gICAgICBiZXN0U2NvcmU6IE51bWJlci5pc0Zpbml0ZShzYXZlZD8uYmVzdFNjb3JlKSA/IHNhdmVkLmJlc3RTY29yZSA6IDAsXG4gICAgICB3aW5zOiBOdW1iZXIuaXNGaW5pdGUoc2F2ZWQ/LndpbnMpID8gc2F2ZWQud2lucyA6IDAsXG4gICAgICBydW5zOiBOdW1iZXIuaXNGaW5pdGUoc2F2ZWQ/LnJ1bnMpID8gc2F2ZWQucnVucyA6IDAsXG4gICAgfTtcbiAgfSBjYXRjaCB7XG4gICAgYmVzdFJlY29yZCA9IHsgLi4uREVGQVVMVF9SRUNPUkQgfTtcbiAgfVxuXG4gIGNvbnN0IHNjZW5lID0gbmV3IE5ldXJhbFNjZW5lKCk7XG5cbiAgY29uc3Qgc2ltID0gbmV3IEF4b25TaW11bGF0aW9uKHtcbiAgICBvblNmeDogKGtleSkgPT4gYXVkaW8ucGxheShrZXkpLFxuICAgIG9uQ2FsbG91dDogKGNhbGxvdXQpID0+IHNjZW5lLnNwYXduQ2FsbG91dChjYWxsb3V0KSxcbiAgICBvbk91dGNvbWU6IChvdXRjb21lLCBzY29yZSkgPT4ge1xuICAgICAgaWYgKG91dGNvbWUgPT09ICd3aW4nKSB7XG4gICAgICAgIHNjZW5lLnRyaWdnZXJJbnRlcmNlcHRTd2FybSgpO1xuICAgICAgfVxuICAgICAgYmVzdFJlY29yZCA9IHtcbiAgICAgICAgYmVzdFNjb3JlOiBNYXRoLm1heChiZXN0UmVjb3JkLmJlc3RTY29yZSwgc2NvcmUpLFxuICAgICAgICB3aW5zOiBiZXN0UmVjb3JkLndpbnMgKyAob3V0Y29tZSA9PT0gJ3dpbicgPyAxIDogMCksXG4gICAgICAgIHJ1bnM6IGJlc3RSZWNvcmQucnVucyArIDEsXG4gICAgICB9O1xuICAgICAgaHVkLnNldEJlc3RSZWNvcmQoYmVzdFJlY29yZCk7XG4gICAgICB2b2lkIHNhdmVTdGF0ZShSRUNPUkRfS0VZLCBiZXN0UmVjb3JkKTtcbiAgICB9LFxuICB9KTtcblxuICBjb25zdCBzeW5jSHVkQW5kSGFuZGxlID0gKCk6IHZvaWQgPT4ge1xuICAgIGNvbnN0IHNuYXAgPSBzaW0uZ2V0U25hcHNob3QoKTtcbiAgICBodWQucmVuZGVyKHNuYXApO1xuICAgIGlmICh3aW5kb3cuZ2FtZSkge1xuICAgICAgd2luZG93LmdhbWUuc3RhdGUgPSBzbmFwO1xuICAgIH1cbiAgfTtcblxuICBjb25zdCBzdGFydFByb3RvY29sID0gKCk6IHZvaWQgPT4ge1xuICAgIGF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgYXVkaW8ucGxheSgnY2xpY2snKTtcbiAgICBzY2VuZS5jbGVhckludGVyY2VwdFN3YXJtKCk7XG4gICAgc2ltLnN0YXJ0TmV3UnVuKCk7XG4gICAgc3luY0h1ZEFuZEhhbmRsZSgpO1xuICB9O1xuXG4gIGNvbnN0IGh1ZCA9IG5ldyBIdWRDb250cm9sbGVyKHtcbiAgICBvblN0YXJ0OiBzdGFydFByb3RvY29sLFxuICAgIG9uUmVzdGFydDogc3RhcnRQcm90b2NvbCxcbiAgICBvblBhdXNlVG9nZ2xlOiAoKSA9PiB7XG4gICAgICBhdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgYXVkaW8ucGxheSgnY2xpY2snKTtcbiAgICAgIGlmIChzaW0uc2NyZWVuID09PSAncGxheWluZycpIHNpbS5wYXVzZSgpO1xuICAgICAgZWxzZSBpZiAoc2ltLnNjcmVlbiA9PT0gJ3BhdXNlZCcpIHNpbS5yZXN1bWUoKTtcbiAgICAgIHN5bmNIdWRBbmRIYW5kbGUoKTtcbiAgICB9LFxuICAgIG9uTXV0ZVRvZ2dsZTogKCkgPT4ge1xuICAgICAgYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIHJldHVybiBhdWRpby50b2dnbGVNdXRlKCk7XG4gICAgfSxcbiAgICBvblRyZWF0bWVudFByZXNzOiAoaWQ6IFRyZWF0bWVudElkKSA9PiB7XG4gICAgICBhdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgaWYgKHNpbS5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuICAgICAgaWYgKHNpbS5pc0dsb2JhbFRyZWF0bWVudChpZCkpIHtcbiAgICAgICAgc2ltLmRlcGxveVRyZWF0bWVudChpZCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBzaW0uc2VsZWN0VHJlYXRtZW50KGlkKTtcbiAgICAgIH1cbiAgICAgIHN5bmNIdWRBbmRIYW5kbGUoKTtcbiAgICB9LFxuICB9KTtcblxuICBodWQuc2V0QmVzdFJlY29yZChiZXN0UmVjb3JkKTtcbiAgaHVkLnN5bmNNdXRlQnV0dG9uKGF1ZGlvLmlzTXV0ZWQoKSk7XG5cbiAgc2NlbmUuYmluZFNpbXVsYXRpb24oc2ltLCBzeW5jSHVkQW5kSGFuZGxlKTtcblxuICBjb25zdCBwaGFzZXJHYW1lID0gbmV3IFBoYXNlci5HYW1lKHtcbiAgICB0eXBlOiBQaGFzZXIuQVVUTyxcbiAgICBwYXJlbnQ6ICdnYW1lLWNvbnRhaW5lcicsXG4gICAgYmFja2dyb3VuZENvbG9yOiAnIzA3MGExOCcsXG4gICAgc2NhbGU6IHtcbiAgICAgIG1vZGU6IFBoYXNlci5TY2FsZS5SRVNJWkUsXG4gICAgICB3aWR0aDogd2luZG93LmlubmVyV2lkdGgsXG4gICAgICBoZWlnaHQ6IHdpbmRvdy5pbm5lckhlaWdodCxcbiAgICB9LFxuICAgIHJlbmRlcjoge1xuICAgICAgYW50aWFsaWFzOiB0cnVlLFxuICAgICAgbWlwbWFwRmlsdGVyOiAnTElORUFSX01JUE1BUF9MSU5FQVInLFxuICAgICAgcG93ZXJQcmVmZXJlbmNlOiAnaGlnaC1wZXJmb3JtYW5jZScsXG4gICAgfSxcbiAgICBzY2VuZTogW3NjZW5lXSxcbiAgfSk7XG5cbiAgLy8gSGFuZGxlIFdlYkdMIGNvbnRleHQgbG9zcyBncmFjZWZ1bGx5XG4gIHBoYXNlckdhbWUuY2FudmFzPy5hZGRFdmVudExpc3RlbmVyKCd3ZWJnbGNvbnRleHRsb3N0JywgKGUpID0+IHtcbiAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gIH0pO1xuXG4gIC8vIEV4cG9zZSBkZXRlcm1pbmlzdGljIHdpbmRvdy5nYW1lIGhhbmRsZSBmb3IgcGxheXRlc3RpbmcgJiBpbnNwZWN0aW9uXG4gIHdpbmRvdy5nYW1lID0ge1xuICAgIHN0YXRlOiBzaW0uZ2V0U25hcHNob3QoKSxcbiAgICBzaW06IChzZWNvbmRzOiBudW1iZXIpID0+IHtcbiAgICAgIGNvbnN0IHN0ZXBzID0gTWF0aC5tYXgoMSwgTWF0aC5yb3VuZChzZWNvbmRzICogNjApKTtcbiAgICAgIGNvbnN0IGR0ID0gc2Vjb25kcyAvIHN0ZXBzO1xuICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBzdGVwczsgaSsrKSB7XG4gICAgICAgIHNpbS5zdGVwKGR0KTtcbiAgICAgIH1cbiAgICAgIHN5bmNIdWRBbmRIYW5kbGUoKTtcbiAgICB9LFxuICAgIHBhdXNlOiAoKSA9PiB7XG4gICAgICBzaW0ucGF1c2UoKTtcbiAgICAgIHN5bmNIdWRBbmRIYW5kbGUoKTtcbiAgICB9LFxuICAgIHJlc3VtZTogKCkgPT4ge1xuICAgICAgc2ltLnJlc3VtZSgpO1xuICAgICAgc3luY0h1ZEFuZEhhbmRsZSgpO1xuICAgIH0sXG4gICAgc3RhcnQ6ICgpID0+IHtcbiAgICAgIHN0YXJ0UHJvdG9jb2woKTtcbiAgICB9LFxuICAgIGRlcGxveVRyZWF0bWVudDogKGlkOiBUcmVhdG1lbnRJZCwgc2VnbWVudElkPzogbnVtYmVyKSA9PiB7XG4gICAgICBjb25zdCBvayA9IHNpbS5kZXBsb3lUcmVhdG1lbnQoaWQsIHNlZ21lbnRJZCk7XG4gICAgICBzeW5jSHVkQW5kSGFuZGxlKCk7XG4gICAgICByZXR1cm4gb2s7XG4gICAgfSxcbiAgICBzZWxlY3RUcmVhdG1lbnQ6IChpZDogVHJlYXRtZW50SWQpID0+IHtcbiAgICAgIHNpbS5zZWxlY3RUcmVhdG1lbnQoaWQpO1xuICAgICAgc3luY0h1ZEFuZEhhbmRsZSgpO1xuICAgIH0sXG4gIH07XG5cbiAgc3luY0h1ZEFuZEhhbmRsZSgpO1xufVxuXG52b2lkIGJvb3RzdHJhcCgpO1xuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBQbGF0Zm9ybSBzdG9yYWdlLCBhdXRvLXNhdmUsIGFuZCB0b3VjaC1nYW1lcGFkIGhlbHBlcnMgZm9yXG4gKiBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBXcmFwcyBgd2luZG93LnBpbGxvd2ZvcnQ/LnN0b3JhZ2VgICh3aXRoIGEgc2FmZSBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjayBmb3JcbiAqIGxvY2FsIHBsYXl0ZXN0cyBhbmQgc3RhbmRhbG9uZSBwcmV2aWV3cykgYW5kIGB3aW5kb3cucGlsbG93Zm9ydD8uZ2FtZXBhZGBcbiAqIHNvIGdhbWVzIGRvIG5vdCBuZWVkIHRvIHJlLWltcGxlbWVudCBwZXJzaXN0ZW5jZSBwbHVtYmluZyBvciByZWFkIFNESyBgLmQudHNgXG4gKiBmaWxlcyBvbiBldmVyeSBidWlsZC5cbiAqL1xuXG4vKiogQSB0b3VjaC1nYW1lcGFkIGJ1dHRvbiBzcGVjIG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgdHlwZSBHYW1lcGFkQnV0dG9uID0gdHJ1ZSB8IHN0cmluZyB8IHtsYWJlbDogc3RyaW5nOyBrZXk6IHN0cmluZ307XG5cbi8qKiBUb3VjaC1nYW1lcGFkIGNvbnRyb2wgbGF5b3V0IG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEdhbWVwYWRDb250cm9scyB7XG4gIGRwYWQ/OiB0cnVlIHwgJ2Fycm93cycgfCAnd2FzZCc7XG4gIGE/OiBHYW1lcGFkQnV0dG9uO1xuICBiPzogR2FtZXBhZEJ1dHRvbjtcbiAgeD86IEdhbWVwYWRCdXR0b247XG4gIHk/OiBHYW1lcGFkQnV0dG9uO1xuICBsb29rPzogKGR4OiBudW1iZXIsIGR5OiBudW1iZXIpID0+IHZvaWQ7XG4gIHpvb20/OiB0cnVlO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcmVnaXN0ZXJBdXRvU2F2ZSgpLCBtYXRjaGluZyBgcGlsbG93Zm9ydC9zdG9yYWdlLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdXRvU2F2ZU9wdGlvbnMge1xuICAvKiogUGVyaW9kaWMgc2F2ZSBpbnRlcnZhbCBpbiBtcyAoZGVmYXVsdCAxMDAwMCwgbWluIDEwMDA7IDAgZGlzYWJsZXMpLiAqL1xuICBpbnRlcnZhbE1zPzogbnVtYmVyO1xuICAvKiogV2hlbiBzZXQsIHBlcnNpc3RzIHRoZSBjYWxsYmFjaydzIHJldHVybiB2YWx1ZSB1bmRlciB0aGlzIHNpbmdsZSBrZXkuICovXG4gIGtleT86IHN0cmluZztcbn1cblxuLyoqIENhbGxiYWNrIHBhc3NlZCB0byByZWdpc3RlckF1dG9TYXZlKCkuICovXG5leHBvcnQgdHlwZSBBdXRvU2F2ZUNhbGxiYWNrID0gKFxuICByZWFzb246IHN0cmluZyxcbikgPT5cbiAgfCBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPlxuICB8IHVua25vd25cbiAgfCB2b2lkXG4gIHwgUHJvbWlzZTxSZWNvcmQ8c3RyaW5nLCB1bmtub3duPiB8IHVua25vd24gfCB2b2lkPjtcblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRTdG9yYWdlIHtcbiAgZ2V0PFQgPSB1bmtub3duPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlPzogVCk6IFByb21pc2U8VCB8IG51bGw+O1xuICBzZXQ8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPjtcbiAgZGVsZXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPjtcbiAgb25BdXRvU2F2ZShjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjaywgb3B0aW9ucz86IEF1dG9TYXZlT3B0aW9ucyk6ICgpID0+IHZvaWQ7XG59XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0R2xvYmFsIHtcbiAgc3RvcmFnZT86IFBpbGxvd2ZvcnRTdG9yYWdlO1xuICBnYW1lcGFkPzoge1xuICAgIHNldENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZDtcbiAgfTtcbn1cblxuLyoqXG4gKiBNYXggdGltZSAobXMpIHRvIHdhaXQgZm9yIHRoZSBwYXJlbnQtZnJhbWUgc3RvcmFnZSBicmlkZ2UgYmVmb3JlIGZhbGxpbmcgYmFja1xuICogdG8gYGxvY2FsU3RvcmFnZWAuIFByZXZlbnRzIDE1cyBmcmVlemVzIHdoZW4gYSBnYW1lIGlzIGVtYmVkZGVkIGluIGFuIGlmcmFtZVxuICogd2l0aG91dCBQaWxsb3dmb3J0J3Mgc3RvcmFnZSBob3N0IChlLmcuIFppcGxpbmUgU3hTIG9yIENyb3dkUGl4KS5cbiAqL1xuY29uc3QgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMgPSAyMDAwO1xuXG4vKiogU3RvcmFnZSBpbnN0YW5jZXMgdGhhdCB0aW1lZCBvdXQgd2l0aCBubyBob3N0IHJlc3BvbmRlciAoY2lyY3VpdCBicmVha2VyKS4gKi9cbmNvbnN0IHRpbWVkT3V0U3RvcmFnZXMgPSBuZXcgV2Vha1NldDxQaWxsb3dmb3J0U3RvcmFnZT4oKTtcblxuZnVuY3Rpb24gZ2V0UGlsbG93Zm9ydCgpOiBQaWxsb3dmb3J0R2xvYmFsIHwgdW5kZWZpbmVkIHtcbiAgcmV0dXJuIChnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH0pLnBpbGxvd2ZvcnQ7XG59XG5cbmZ1bmN0aW9uIGNhbGxIb3N0U3RvcmFnZTxUPihcbiAgc3RvcmFnZTogUGlsbG93Zm9ydFN0b3JhZ2UsXG4gIGZuOiAoKSA9PiBQcm9taXNlPFQ+LFxuKTogUHJvbWlzZTxUPiB7XG4gIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBQcm9taXNlLnJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gIH1cbiAgcmV0dXJuIG5ldyBQcm9taXNlPFQ+KChyZXNvbHZlLCByZWplY3QpID0+IHtcbiAgICBsZXQgc2V0dGxlZCA9IGZhbHNlO1xuICAgIGNvbnN0IHRpbWVyID0gc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICBpZiAoc2V0dGxlZCkgcmV0dXJuO1xuICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICB0aW1lZE91dFN0b3JhZ2VzLmFkZChzdG9yYWdlKTtcbiAgICAgIGNvbnNvbGUud2FybihcbiAgICAgICAgJ1t3ZWIta2l0XSBob3N0IHN0b3JhZ2UgdGltZWQgb3V0OyBmYWxsaW5nIGJhY2sgdG8gbG9jYWxTdG9yYWdlIGZvciB0aGlzIHNlc3Npb24uJyxcbiAgICAgICk7XG4gICAgICByZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICAgIH0sIEhPU1RfU1RPUkFHRV9USU1FT1VUX01TKTtcblxuICAgIFByb21pc2UucmVzb2x2ZSgpXG4gICAgICAudGhlbihmbilcbiAgICAgIC50aGVuKFxuICAgICAgICAodmFsdWUpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZXNvbHZlKHZhbHVlKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICAgIChlcnIpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZWplY3QoZXJyKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICApO1xuICB9KTtcbn1cblxuZnVuY3Rpb24gcmVhZExvY2FsU3RvcmFnZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogVCB7XG4gIHRyeSB7XG4gICAgY29uc3QgcmF3ID0gZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LmdldEl0ZW0oa2V5KTtcbiAgICBpZiAocmF3ID09PSBudWxsIHx8IHJhdyA9PT0gdW5kZWZpbmVkKSByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICAgIHJldHVybiBKU09OLnBhcnNlKHJhdykgYXMgVDtcbiAgfSBjYXRjaCB7XG4gICAgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgfVxufVxuXG5mdW5jdGlvbiB3cml0ZUxvY2FsU3RvcmFnZShrZXk6IHN0cmluZywgdmFsdWU6IHVua25vd24pOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICBpZiAodmFsdWUgPT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgY29uc3Qgc2VyaWFsaXplZCA9IEpTT04uc3RyaW5naWZ5KHZhbHVlKTtcbiAgICBpZiAoc2VyaWFsaXplZCAhPT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uc2V0SXRlbShrZXksIHNlcmlhbGl6ZWQpO1xuICAgIH1cbiAgfSBjYXRjaCB7XG4gICAgLy8gT3BhcXVlIGJsb2I6IGlmcmFtZXMgYW5kIHF1b3RhIGVycm9ycyB0aHJvdzsgaWdub3JlIHNhZmVseS5cbiAgfVxufVxuXG4vKipcbiAqIFJlYWRzIHBlcnNpc3RlZCBKU09OIGZvciBga2V5YCwgZmFsbGluZyBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgIGFuZCB0aGVuXG4gKiBgZGVmYXVsdFZhbHVlYCB3aGVuIG1pc3Npbmcgb3IgdW5yZWFkYWJsZS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGxvYWRTdGF0ZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5nZXQpIHtcbiAgICB0cnkge1xuICAgICAgY29uc3QgdmFsdWUgPSBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT5cbiAgICAgICAgc3RvcmFnZS5nZXQ8VD4oa2V5LCBkZWZhdWx0VmFsdWUpLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB2YWx1ZSA9PT0gbnVsbCB8fCB2YWx1ZSA9PT0gdW5kZWZpbmVkID8gZGVmYXVsdFZhbHVlIDogdmFsdWU7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICByZXR1cm4gcmVhZExvY2FsU3RvcmFnZShrZXksIGRlZmF1bHRWYWx1ZSk7XG59XG5cbi8qKlxuICogUGVyc2lzdHMgSlNPTi1zZXJpYWxpemFibGUgYHZhbHVlYCB1bmRlciBga2V5YCB2aWEgcGxhdGZvcm0gc3RvcmFnZSwgZmFsbGluZ1xuICogYmFjayB0byBgbG9jYWxTdG9yYWdlYC4gTmV2ZXIgdGhyb3dzIG9uIHN0b3JhZ2UgdW5hdmFpbGFiaWxpdHkuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBzYXZlU3RhdGU8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5zZXQpIHtcbiAgICB0cnkge1xuICAgICAgcmV0dXJuIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLnNldChrZXksIHZhbHVlKSk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB3cml0ZUxvY2FsU3RvcmFnZShrZXksIHZhbHVlKTtcbiAgcmV0dXJuIHZhbHVlO1xufVxuXG4vKiogRGVsZXRlcyBga2V5YCBmcm9tIHBsYXRmb3JtIHN0b3JhZ2UgKG9yIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrKS4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBkZWxldGVTdGF0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZGVsZXRlKSB7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLmRlbGV0ZShrZXkpKTtcbiAgICAgIHJldHVybjtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHRyeSB7XG4gICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGluIG9wYXF1ZSBpZnJhbWVzLlxuICB9XG59XG5cbmZ1bmN0aW9uIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IHZvaWQge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgd3JpdGVMb2NhbFN0b3JhZ2Uob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGZvciAoY29uc3QgW2ssIHZdIG9mIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pKSB7XG4gICAgICBpZiAodiAhPT0gdW5kZWZpbmVkKSB3cml0ZUxvY2FsU3RvcmFnZShrLCB2KTtcbiAgICB9XG4gIH1cbn1cblxuYXN5bmMgZnVuY3Rpb24gcGVyc2lzdEF1dG9TYXZlUmVzdWx0KFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiBQcm9taXNlPHZvaWQ+IHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIGF3YWl0IHNhdmVTdGF0ZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KVxuICAgICAgICAuZmlsdGVyKChbLCB2XSkgPT4gdiAhPT0gdW5kZWZpbmVkKVxuICAgICAgICAubWFwKChbaywgdl0pID0+IHNhdmVTdGF0ZShrLCB2KSksXG4gICAgKTtcbiAgfVxufVxuXG4vKipcbiAqIFJlZ2lzdGVycyBhbiBhdXRvLXNhdmUgY2FsbGJhY2sgdXNpbmcgYHBpbGxvd2ZvcnQuc3RvcmFnZS5vbkF1dG9TYXZlYCB3aGVuXG4gKiBhdmFpbGFibGUsIG9yIGZhbGxzIGJhY2sgdG8gYHZpc2liaWxpdHljaGFuZ2VgLCBgcGFnZWhpZGVgLCBhbmQgYSBwZXJpb2RpY1xuICogdGltZXIgd3JpdGluZyB0aHJvdWdoIGBzYXZlU3RhdGVgLiBSZXR1cm5zIGB1bnN1YnNjcmliZSgpYC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHJlZ2lzdGVyQXV0b1NhdmUoXG4gIGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMgPSB7fSxcbik6ICgpID0+IHZvaWQge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8ub25BdXRvU2F2ZSAmJiAhdGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gc3RvcmFnZS5vbkF1dG9TYXZlKGFzeW5jIChyZWFzb24pID0+IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICAgICAgcmV0dXJuIHVuZGVmaW5lZDtcbiAgICAgIH1cbiAgICAgIC8vIE1pcnJvciB0byBsb2NhbFN0b3JhZ2UgKGNhdWdodCBuby1vcCBpbiByZWFsIFBpbGxvd2ZvcnQgZ2FtZSBpZnJhbWVzKVxuICAgICAgLy8gc28gaG9zdGxlc3MgaWZyYW1lcyBzdGlsbCBwZXJzaXN0IGlmIG5vIGVhcmxpZXIgcmVhZCB0aW1lZCBvdXQsIHdoaWxlXG4gICAgICAvLyByZXR1cm5pbmcgYGRhdGFgIHByZXNlcnZlcyBzdG9yYWdlLmpzJ3Mgc2V0QmF0Y2ggKyBmbHVzaEltbWVkaWF0ZS5cbiAgICAgIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoZGF0YSwgb3B0aW9ucyk7XG4gICAgICByZXR1cm4gZGF0YTtcbiAgICB9LCBvcHRpb25zKTtcbiAgfVxuXG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBjb25zdCBydW4gPSBhc3luYyAocmVhc29uOiBzdHJpbmcpID0+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICB0cnkge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgfSBjYXRjaCAoZXJyb3IpIHtcbiAgICAgIGNvbnNvbGUuZXJyb3IoJ1t3ZWIta2l0XSBhdXRvLXNhdmU6JywgZXJyb3IpO1xuICAgIH1cbiAgfTtcblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3QgbGlzdGVuZXJPcHRzID0ge3NpZ25hbDogYWJvcnQuc2lnbmFsfTtcbiAgY29uc3QgZG9jID0gKGdsb2JhbFRoaXMgYXMge2RvY3VtZW50PzogRG9jdW1lbnR9KS5kb2N1bWVudDtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgZG9jPy5hZGRFdmVudExpc3RlbmVyKFxuICAgICd2aXNpYmlsaXR5Y2hhbmdlJyxcbiAgICAoKSA9PiB7XG4gICAgICBpZiAoZG9jPy52aXNpYmlsaXR5U3RhdGUgPT09ICdoaWRkZW4nKSB2b2lkIHJ1bigndmlzaWJpbGl0eWNoYW5nZScpO1xuICAgIH0sXG4gICAgbGlzdGVuZXJPcHRzLFxuICApO1xuICB3aW4/LmFkZEV2ZW50TGlzdGVuZXIoJ3BhZ2VoaWRlJywgKCkgPT4gdm9pZCBydW4oJ3BhZ2VoaWRlJyksIGxpc3RlbmVyT3B0cyk7XG5cbiAgY29uc3QgcmF3SW50ZXJ2YWwgPSBvcHRpb25zLmludGVydmFsTXMgPz8gMTAwMDA7XG4gIGxldCB0aW1lcjogUmV0dXJuVHlwZTx0eXBlb2Ygc2V0SW50ZXJ2YWw+IHwgbnVsbCA9IG51bGw7XG4gIGlmIChOdW1iZXIuaXNGaW5pdGUocmF3SW50ZXJ2YWwpICYmIHJhd0ludGVydmFsID4gMCkge1xuICAgIGNvbnN0IGNsYW1wZWRNcyA9IE1hdGgubWF4KDEwMDAsIHJhd0ludGVydmFsKTtcbiAgICB0aW1lciA9IHNldEludGVydmFsKCgpID0+IHZvaWQgcnVuKCdpbnRlcnZhbCcpLCBjbGFtcGVkTXMpO1xuICB9XG5cbiAgcmV0dXJuICgpID0+IHtcbiAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgYWJvcnQuYWJvcnQoKTtcbiAgICBpZiAodGltZXIgIT09IG51bGwpIGNsZWFySW50ZXJ2YWwodGltZXIpO1xuICB9O1xufVxuXG4vKipcbiAqIFNob3dzIG9yIHVwZGF0ZXMgdG91Y2ggY29udHJvbHMgb24gcGhvbmVzLCBvciBoaWRlcyB0aGVtIHdoZW4gYG51bGxgLlxuICogU2FmZSBuby1vcCB3aGVuIHRoZSB0b3VjaC1nYW1lcGFkIHNjcmlwdCBpcyBub3QgbG9hZGVkLlxuICovXG5leHBvcnQgZnVuY3Rpb24gc2V0VG91Y2hDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQge1xuICB0cnkge1xuICAgIChcbiAgICAgIGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfVxuICAgICkucGlsbG93Zm9ydD8uZ2FtZXBhZD8uc2V0Q29udHJvbHMoY29udHJvbHMpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaWYgdG91Y2gtZ2FtZXBhZCBob3N0IHNjcmlwdCBpcyB1bmF2YWlsYWJsZS5cbiAgfVxufVxuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBFbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIHBsdW1iaW5nIGZvciBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBIYW5kbGVzIGZpcnN0LWdlc3R1cmUgQXVkaW9Db250ZXh0IHVubG9jaywgaWZyYW1lLXNhZmUgYGZldGNoKHN0cmluZylgIGF1ZGlvXG4gKiBsb2FkaW5nLCBsb29waW5nIEJHTSB3aXRoIGNyb3NzZmFkZS9zdG9wLCByYXRlLWxpbWl0ZWQgb25lLXNob3QgU0ZYLCB2b2x1bWVcbiAqIGJ1c2VzLCBhbmQgb3B0aW9uYWwgbXV0ZSBwZXJzaXN0ZW5jZS4gQ29udGFpbnMgbm8gcHJlc2V0IHNvdW5kczsgZXhwb3Nlc1xuICogYGNvbnRleHRgIGFuZCBgc2Z4R2FpbmAvYGJnbUdhaW5gIHNvIGdhbWVzIHdpdGggY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMgY2FuXG4gKiBjb25uZWN0IGludG8gdGhlIHNhbWUgdW5sb2NrZWQsIG11dGUtYXdhcmUgYnVzLlxuICovXG5cbmltcG9ydCB7bG9hZFN0YXRlLCBzYXZlU3RhdGV9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuXG4vKiogT3B0aW9ucyBmb3IgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9PcHRpb25zIHtcbiAgLyoqIEluaXRpYWwgQkdNIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjUuICovXG4gIGJnbVZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgU0ZYIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjguICovXG4gIHNmeFZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgbXV0ZSBzdGF0ZSAob3ZlcnJpZGRlbiBpZiBgbXV0ZVN0b3JhZ2VLZXlgIGhhcyBhIHNhdmVkIHZhbHVlKS4gKi9cbiAgbXV0ZWQ/OiBib29sZWFuO1xuICAvKiogV2hlbiBzZXQsIGxvYWRzIGFuZCBwZXJzaXN0cyB0aGUgbXV0ZSBib29sZWFuIHVuZGVyIHRoaXMgc3RvcmFnZSBrZXkuICovXG4gIG11dGVTdG9yYWdlS2V5Pzogc3RyaW5nO1xuICAvKiogRGVmYXVsdCBtaW5pbXVtIG1zIGJldHdlZW4gaWRlbnRpY2FsIFNGWCBwbGF5cy4gRGVmYXVsdCA0MC4gKi9cbiAgZGVmYXVsdFNmeE1pbkdhcE1zPzogbnVtYmVyO1xuICAvKiogVGVzdCBob29rIGZvciBzdXBwbHlpbmcgYSBmYWtlIEF1ZGlvQ29udGV4dC4gKi9cbiAgY3JlYXRlQ29udGV4dD86ICgpID0+IEF1ZGlvQ29udGV4dDtcbiAgLyoqIFRlc3QgaG9vayBmb3IgdGhlIG1vbm90b25pYyBjbG9jayAobXMpLiBEZWZhdWx0cyB0byBgcGVyZm9ybWFuY2Uubm93YC4gKi9cbiAgbm93PzogKCkgPT4gbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheUJnbSgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBCZ21QbGF5T3B0aW9ucyB7XG4gIGxvb3A/OiBib29sZWFuO1xuICAvKiogUGVyLXRyYWNrIGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogT3B0aW9uYWwgZmFkZS1pbi9vdXQgZHVyYXRpb24gaW4gbXMuIERlZmF1bHQgMC4gKi9cbiAgZmFkZU1zPzogbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheVNmeCgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBTZnhQbGF5T3B0aW9ucyB7XG4gIC8qKiBQZXItcGxheSBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEJhc2UgcGxheWJhY2sgcmF0ZS4gRGVmYXVsdCAxLiAqL1xuICByYXRlPzogbnVtYmVyO1xuICAvKiogUmFuZG9tIFx1MDBCMSBwbGF5YmFjayByYXRlIHNwcmVhZCAoZS5nLiAwLjA4IFx1MjE5MiBbcmF0ZS0wLjA4LCByYXRlKzAuMDhdKS4gKi9cbiAgaml0dGVyPzogbnVtYmVyO1xuICAvKiogTWluaW11bSBtcyBiZXR3ZWVuIHBsYXlzIG9mIHRoZSBzYW1lIGtleS4gRGVmYXVsdHMgdG8gYGRlZmF1bHRTZnhNaW5HYXBNc2AuICovXG4gIG1pbkdhcE1zPzogbnVtYmVyO1xufVxuXG4vKiogSGFuZGxlIHJldHVybmVkIGJ5IGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvTWFuYWdlciB7XG4gIC8qKiBVbmxvY2tlZCBBdWRpb0NvbnRleHQgKG51bGwgYmVmb3JlIGZpcnN0IHVubG9jayBvciB3aGVuIHVuc3VwcG9ydGVkKS4gKi9cbiAgcmVhZG9ubHkgY29udGV4dDogQXVkaW9Db250ZXh0IHwgbnVsbDtcbiAgLyoqIEJHTSBnYWluIGJ1cyBmb3IgY3VzdG9tIHJvdXRpbmcuICovXG4gIHJlYWRvbmx5IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIFNGWCBnYWluIGJ1cyBmb3IgY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMuICovXG4gIHJlYWRvbmx5IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIExhemlseSBjcmVhdGVzIGFuZCByZXN1bWVzIHRoZSBBdWRpb0NvbnRleHQ7IHNhZmUgdG8gY2FsbCByZXBlYXRlZGx5LiAqL1xuICB1bmxvY2soKTogUHJvbWlzZTx2b2lkPjtcbiAgLyoqIFByZWxvYWRzIG5hbWVkIGF1ZGlvIFVSTHMgaW4gcGFyYWxsZWw7IG5ldmVyIHJlamVjdHMgb24gbWlzc2luZyBmaWxlcy4gKi9cbiAgbG9hZChcbiAgICB0cmFja3M6IFJlY29yZDxzdHJpbmcsIHN0cmluZyB8IFVSTD4sXG4gICk6IFByb21pc2U8e2xvYWRlZDogc3RyaW5nW107IGZhaWxlZDogc3RyaW5nW119PjtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgbG9vcGluZyBCR00uICovXG4gIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IEJnbVBsYXlPcHRpb25zKTogdm9pZDtcbiAgLyoqIFN0b3BzIGFjdGl2ZSBCR00gKHdpdGggb3B0aW9uYWwgZmFkZS1vdXQgaW4gbXMpLiAqL1xuICBzdG9wQmdtKGZhZGVNcz86IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGEgb25lLXNob3QgU0ZYLiAqL1xuICBwbGF5U2Z4KGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBTZnhQbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIHNldE11dGVkKG11dGVkOiBib29sZWFuKTogdm9pZDtcbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuO1xuICBpc011dGVkKCk6IGJvb2xlYW47XG4gIHNldEJnbVZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIHNldFNmeFZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhdWRpbywgcmVtb3ZlcyBnZXN0dXJlIGxpc3RlbmVycywgYW5kIGNsb3NlcyB0aGUgQXVkaW9Db250ZXh0LiAqL1xuICBkaXNwb3NlKCk6IHZvaWQ7XG59XG5cbmZ1bmN0aW9uIGNsYW1wMDEodjogbnVtYmVyKTogbnVtYmVyIHtcbiAgcmV0dXJuIE51bWJlci5pc0Zpbml0ZSh2KSA/IE1hdGgubWluKDEsIE1hdGgubWF4KDAsIHYpKSA6IDA7XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHJlYWRTYXZlZE11dGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPGJvb2xlYW4gfCBudWxsPiB7XG4gIGNvbnN0IHZhbCA9IGF3YWl0IGxvYWRTdGF0ZTxib29sZWFuIHwgbnVsbD4oa2V5LCBudWxsKTtcbiAgcmV0dXJuIHR5cGVvZiB2YWwgPT09ICdib29sZWFuJyA/IHZhbCA6IG51bGw7XG59XG5cbmZ1bmN0aW9uIHdyaXRlU2F2ZWRNdXRlKGtleTogc3RyaW5nLCBtdXRlZDogYm9vbGVhbik6IHZvaWQge1xuICB2b2lkIHNhdmVTdGF0ZShrZXksIG11dGVkKTtcbn1cblxuLyoqIENyZWF0ZXMgYW4gZW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBtYW5hZ2VyIHdpdGggYXV0b21hdGljIGdlc3R1cmUgdW5sb2NrLiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGNyZWF0ZUF1ZGlvKG9wdGlvbnM6IEF1ZGlvT3B0aW9ucyA9IHt9KTogQXVkaW9NYW5hZ2VyIHtcbiAgbGV0IGJnbVZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5iZ21Wb2x1bWUgPz8gMC41KTtcbiAgbGV0IHNmeFZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5zZnhWb2x1bWUgPz8gMC44KTtcbiAgbGV0IG11dGVkID0gQm9vbGVhbihvcHRpb25zLm11dGVkID8/IGZhbHNlKTtcbiAgY29uc3QgbXV0ZVN0b3JhZ2VLZXkgPSBvcHRpb25zLm11dGVTdG9yYWdlS2V5O1xuICBjb25zdCBkZWZhdWx0U2Z4TWluR2FwTXMgPSBNYXRoLm1heCgwLCBvcHRpb25zLmRlZmF1bHRTZnhNaW5HYXBNcyA/PyA0MCk7XG4gIGNvbnN0IG5vdyA9IG9wdGlvbnMubm93ID8/ICgoKSA9PiBwZXJmb3JtYW5jZS5ub3coKSk7XG5cbiAgbGV0IGN0eDogQXVkaW9Db250ZXh0IHwgbnVsbCA9IG51bGw7XG4gIGxldCBtYXN0ZXJHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBsZXQgbXV0ZUV4cGxpY2l0bHlTZXQgPSBmYWxzZTtcblxuICBjb25zdCByYXdCeXRlcyA9IG5ldyBNYXA8c3RyaW5nLCBBcnJheUJ1ZmZlcj4oKTtcbiAgY29uc3QgZGVjb2RlZCA9IG5ldyBNYXA8c3RyaW5nLCBBdWRpb0J1ZmZlcj4oKTtcbiAgY29uc3QgcGVuZGluZ0xvYWRzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8dm9pZD4+KCk7XG4gIGNvbnN0IHJlZ2lzdGVyZWRLZXlzID0gbmV3IFNldDxzdHJpbmc+KCk7XG4gIGNvbnN0IHBlbmRpbmdEZWNvZGVzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPj4oKTtcbiAgY29uc3QgbGFzdFNmeEF0ID0gbmV3IE1hcDxzdHJpbmcsIG51bWJlcj4oKTtcblxuICBsZXQgY3VycmVudEJnbToge1xuICAgIGtleTogc3RyaW5nO1xuICAgIHNvdXJjZTogQXVkaW9CdWZmZXJTb3VyY2VOb2RlO1xuICAgIGdhaW46IEdhaW5Ob2RlO1xuICB9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBwZW5kaW5nQmdtOiB7a2V5OiBzdHJpbmc7IG9wdHM6IEJnbVBsYXlPcHRpb25zfSB8IG51bGwgPSBudWxsO1xuICBsZXQgbG9hZGluZ0JnbUtleTogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HZW5lcmF0aW9uID0gMDtcblxuICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHtcbiAgICB2b2lkIHJlYWRTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXkpLnRoZW4oKHNhdmVkKSA9PiB7XG4gICAgICBpZiAoIWRpc3Bvc2VkICYmICFtdXRlRXhwbGljaXRseVNldCAmJiBzYXZlZCAhPT0gbnVsbCkge1xuICAgICAgICBtdXRlZCA9IHNhdmVkO1xuICAgICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHN5bmNHYWlucygpOiB2b2lkIHtcbiAgICBpZiAobWFzdGVyR2FpbikgbWFzdGVyR2Fpbi5nYWluLnZhbHVlID0gbXV0ZWQgPyAwIDogMTtcbiAgICBpZiAoYmdtR2FpbikgYmdtR2Fpbi5nYWluLnZhbHVlID0gYmdtVm9sdW1lO1xuICAgIGlmIChzZnhHYWluKSBzZnhHYWluLmdhaW4udmFsdWUgPSBzZnhWb2x1bWU7XG4gIH1cblxuICBmdW5jdGlvbiBlbnN1cmVDb250ZXh0KCk6IEF1ZGlvQ29udGV4dCB8IG51bGwge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgaWYgKGN0eCkgcmV0dXJuIGN0eDtcbiAgICBjb25zdCBjdG9yID1cbiAgICAgIG9wdGlvbnMuY3JlYXRlQ29udGV4dCA/P1xuICAgICAgKCgpID0+IHtcbiAgICAgICAgY29uc3QgQXVkaW9DdHggPVxuICAgICAgICAgIGdsb2JhbFRoaXMuQXVkaW9Db250ZXh0ID8/XG4gICAgICAgICAgKGdsb2JhbFRoaXMgYXMge3dlYmtpdEF1ZGlvQ29udGV4dD86IHR5cGVvZiBBdWRpb0NvbnRleHR9KVxuICAgICAgICAgICAgLndlYmtpdEF1ZGlvQ29udGV4dDtcbiAgICAgICAgaWYgKCFBdWRpb0N0eCkgdGhyb3cgbmV3IEVycm9yKCdBdWRpb0NvbnRleHQgdW5hdmFpbGFibGUnKTtcbiAgICAgICAgcmV0dXJuIG5ldyBBdWRpb0N0eCgpO1xuICAgICAgfSk7XG4gICAgdHJ5IHtcbiAgICAgIGN0eCA9IGN0b3IoKTtcbiAgICAgIG1hc3RlckdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBzZnhHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIHNmeEdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIG1hc3RlckdhaW4uY29ubmVjdChjdHguZGVzdGluYXRpb24pO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0gY2F0Y2gge1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIGZldGNoQnl0ZXModXJsOiBzdHJpbmcgfCBVUkwpOiBQcm9taXNlPEFycmF5QnVmZmVyIHwgbnVsbD4ge1xuICAgIHRyeSB7XG4gICAgICAvLyBQbGFpbiBzdHJpbmcgZmV0Y2goKSB3b3JrcyBpbnNpZGUgdGhlIGJsb2I6IHByZXZpZXcgaWZyYW1lIGJyaWRnZS5cbiAgICAgIGNvbnN0IHJlcyA9IGF3YWl0IGZldGNoKFN0cmluZyh1cmwpKTtcbiAgICAgIGlmICghcmVzLm9rKSByZXR1cm4gbnVsbDtcbiAgICAgIHJldHVybiBhd2FpdCByZXMuYXJyYXlCdWZmZXIoKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHJlc29sdmVCdWZmZXIoa2V5T3JVcmw6IHN0cmluZyk6IFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBjb25zdCBjYWNoZWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgaWYgKGNhY2hlZCkgcmV0dXJuIGNhY2hlZDtcbiAgICBjb25zdCBpbmZsaWdodCA9IHBlbmRpbmdEZWNvZGVzLmdldChrZXlPclVybCk7XG4gICAgaWYgKGluZmxpZ2h0KSByZXR1cm4gaW5mbGlnaHQ7XG5cbiAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGNvbnN0IHBlbmRpbmdMb2FkID0gcGVuZGluZ0xvYWRzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmIChwZW5kaW5nTG9hZCkge1xuICAgICAgICAgIGF3YWl0IHBlbmRpbmdMb2FkO1xuICAgICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgYWZ0ZXJMb2FkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmIChhZnRlckxvYWQpIHJldHVybiBhZnRlckxvYWQ7XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICAgIGlmICghYXVkaW9DdHgpIHJldHVybiBudWxsO1xuICAgICAgICBsZXQgYnl0ZXMgPSByYXdCeXRlcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAoIWJ5dGVzKSB7XG4gICAgICAgICAgaWYgKHJlZ2lzdGVyZWRLZXlzLmhhcyhrZXlPclVybCkpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGZldGNoZWQgPSBhd2FpdCBmZXRjaEJ5dGVzKGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoIWZldGNoZWQgfHwgZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGJ5dGVzID0gZmV0Y2hlZDtcbiAgICAgICAgfVxuICAgICAgICAvLyBTbGljZSBzbyBkZWNvZGVBdWRpb0RhdGEgZGV0YWNoaW5nIHRoZSBidWZmZXIgZG9lcyBub3QgY29ycnVwdCBjYWNoZS5cbiAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgYXVkaW9DdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgZGVjb2RlZC5zZXQoa2V5T3JVcmwsIGJ1Zik7XG4gICAgICAgIHJldHVybiBidWY7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgICB9IGZpbmFsbHkge1xuICAgICAgICBwZW5kaW5nRGVjb2Rlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgfVxuICAgIH0pKCk7XG4gICAgcGVuZGluZ0RlY29kZXMuc2V0KGtleU9yVXJsLCB0YXNrKTtcbiAgICByZXR1cm4gdGFzaztcbiAgfVxuXG4gIGZ1bmN0aW9uIHN0b3BCZ20oZmFkZU1zID0gMCk6IHZvaWQge1xuICAgIGJnbUdlbmVyYXRpb24rKztcbiAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICBpZiAoIWN1cnJlbnRCZ20pIHJldHVybjtcbiAgICBjb25zdCBhY3RpdmUgPSBjdXJyZW50QmdtO1xuICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgIHRyeSB7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBjdHggJiYgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmNhbmNlbFNjaGVkdWxlZFZhbHVlcz8uKHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oYWN0aXZlLmdhaW4uZ2Fpbi52YWx1ZSwgdCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AodCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKCk7XG4gICAgICB9XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBTb3VyY2UgbWF5IGFscmVhZHkgaGF2ZSBlbmRlZC5cbiAgICB9XG4gIH1cblxuICBmdW5jdGlvbiBzdGFydEJnbU5vdyhrZXk6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMsIGdlbjogbnVtYmVyKTogdm9pZCB7XG4gICAgbG9hZGluZ0JnbUtleSA9IGtleTtcbiAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5KS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgIGlmIChnZW4gPT09IGJnbUdlbmVyYXRpb24gJiYgbG9hZGluZ0JnbUtleSA9PT0ga2V5KSB7XG4gICAgICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgICAgfVxuICAgICAgaWYgKGRpc3Bvc2VkIHx8IGdlbiAhPT0gYmdtR2VuZXJhdGlvbiB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIWJnbUdhaW4pIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKGN0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgICAgcGVuZGluZ0JnbSA9IHtrZXksIG9wdHN9O1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGNvbnN0IHRhcmdldFZvbCA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgc291cmNlLmxvb3AgPSBvcHRzLmxvb3AgPz8gdHJ1ZTtcbiAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgZ2Fpbi5jb25uZWN0KGJnbUdhaW4pO1xuICAgICAgY29uc3QgZmFkZU1zID0gTWF0aC5tYXgoMCwgb3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oMCwgdCk7XG4gICAgICAgIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSh0YXJnZXRWb2wsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IHRhcmdldFZvbDtcbiAgICAgIH1cbiAgICAgIHNvdXJjZS5vbmVuZGVkID0gKCkgPT4ge1xuICAgICAgICBpZiAoY3VycmVudEJnbT8uc291cmNlID09PSBzb3VyY2UpIHtcbiAgICAgICAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICAgICAgfVxuICAgICAgfTtcbiAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgY3VycmVudEJnbSA9IHtrZXksIHNvdXJjZSwgZ2Fpbn07XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zID0ge30pOiB2b2lkIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBpZiAoY3VycmVudEJnbT8ua2V5ID09PSBrZXlPclVybCB8fCBsb2FkaW5nQmdtS2V5ID09PSBrZXlPclVybCkgcmV0dXJuO1xuICAgIHN0b3BCZ20ob3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgY29uc3QgZ2VuID0gKytiZ21HZW5lcmF0aW9uO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICBwZW5kaW5nQmdtID0ge2tleToga2V5T3JVcmwsIG9wdHN9O1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBzdGFydEJnbU5vdyhrZXlPclVybCwgb3B0cywgZ2VuKTtcbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm47XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgdHJ5IHtcbiAgICAgICAgYXdhaXQgYXVkaW9DdHgucmVzdW1lKCk7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgIH1cbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdydW5uaW5nJykge1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGlmIChwZW5kaW5nQmdtICYmICFkaXNwb3NlZCkge1xuICAgICAgICBjb25zdCB7a2V5LCBvcHRzfSA9IHBlbmRpbmdCZ207XG4gICAgICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgICAgICBzdGFydEJnbU5vdyhrZXksIG9wdHMsIGJnbUdlbmVyYXRpb24pO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBpZiAod2luPy5hZGRFdmVudExpc3RlbmVyKSB7XG4gICAgY29uc3Qgb25HZXN0dXJlID0gKCkgPT4ge1xuICAgICAgdm9pZCB1bmxvY2soKTtcbiAgICB9O1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICB9XG5cbiAgcmV0dXJuIHtcbiAgICBnZXQgY29udGV4dCgpIHtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSxcbiAgICBnZXQgYmdtR2FpbigpIHtcbiAgICAgIHJldHVybiBiZ21HYWluO1xuICAgIH0sXG4gICAgZ2V0IHNmeEdhaW4oKSB7XG4gICAgICByZXR1cm4gc2Z4R2FpbjtcbiAgICB9LFxuICAgIHVubG9jayxcbiAgICBhc3luYyBsb2FkKHRyYWNrcykge1xuICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4ge2xvYWRlZDogW10sIGZhaWxlZDogT2JqZWN0LmtleXModHJhY2tzKX07XG4gICAgICBjb25zdCBsb2FkZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBjb25zdCBmYWlsZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgICAgT2JqZWN0LmVudHJpZXModHJhY2tzKS5tYXAoKFtrZXksIHVybF0pID0+IHtcbiAgICAgICAgICByZWdpc3RlcmVkS2V5cy5hZGQoa2V5KTtcbiAgICAgICAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgICAgICAgIGNvbnN0IGJ5dGVzID0gYXdhaXQgZmV0Y2hCeXRlcyh1cmwpO1xuICAgICAgICAgICAgaWYgKCFieXRlcyB8fCBkaXNwb3NlZCkge1xuICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBpZiAoY3R4KSB7XG4gICAgICAgICAgICAgIHRyeSB7XG4gICAgICAgICAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgY3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgICAgICAgICAgaWYgKGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICBkZWNvZGVkLnNldChrZXksIGJ1Zik7XG4gICAgICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH0gY2F0Y2gge1xuICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICByYXdCeXRlcy5zZXQoa2V5LCBieXRlcyk7XG4gICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgIH0pKCk7XG4gICAgICAgICAgY29uc3QgdHJhY2tlZCA9IHRhc2suZmluYWxseSgoKSA9PiB7XG4gICAgICAgICAgICBpZiAocGVuZGluZ0xvYWRzLmdldChrZXkpID09PSB0cmFja2VkKSB7XG4gICAgICAgICAgICAgIHBlbmRpbmdMb2Fkcy5kZWxldGUoa2V5KTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9KTtcbiAgICAgICAgICBwZW5kaW5nTG9hZHMuc2V0KGtleSwgdHJhY2tlZCk7XG4gICAgICAgICAgcmV0dXJuIHRyYWNrZWQ7XG4gICAgICAgIH0pLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB7bG9hZGVkLCBmYWlsZWR9O1xuICAgIH0sXG4gICAgcGxheUJnbSxcbiAgICBzdG9wQmdtLFxuICAgIHBsYXlTZngoa2V5T3JVcmwsIG9wdHMgPSB7fSkge1xuICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkKSByZXR1cm47XG4gICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnIHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICBjb25zdCBtaW5HYXAgPSBvcHRzLm1pbkdhcE1zID8/IGRlZmF1bHRTZnhNaW5HYXBNcztcbiAgICAgIGNvbnN0IHQgPSBub3coKTtcbiAgICAgIGNvbnN0IHByZXYgPSBsYXN0U2Z4QXQuZ2V0KGtleU9yVXJsKTtcbiAgICAgIGlmIChtaW5HYXAgPiAwICYmIHByZXYgIT09IHVuZGVmaW5lZCAmJiB0IC0gcHJldiA8IG1pbkdhcCkgcmV0dXJuO1xuICAgICAgbGFzdFNmeEF0LnNldChrZXlPclVybCwgdCk7XG5cbiAgICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXlPclVybCkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgICAgY29uc3QgYmFzZVJhdGUgPSBvcHRzLnJhdGUgPz8gMTtcbiAgICAgICAgY29uc3Qgaml0dGVyID0gb3B0cy5qaXR0ZXIgPz8gMDtcbiAgICAgICAgaWYgKHNvdXJjZS5wbGF5YmFja1JhdGUpIHtcbiAgICAgICAgICBzb3VyY2UucGxheWJhY2tSYXRlLnZhbHVlID1cbiAgICAgICAgICAgIGppdHRlciA+IDBcbiAgICAgICAgICAgICAgPyBNYXRoLm1heCgwLjI1LCBiYXNlUmF0ZSArIChNYXRoLnJhbmRvbSgpICogMiAtIDEpICogaml0dGVyKVxuICAgICAgICAgICAgICA6IGJhc2VSYXRlO1xuICAgICAgICB9XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgICBnYWluLmNvbm5lY3Qoc2Z4R2Fpbik7XG4gICAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgfSk7XG4gICAgfSxcbiAgICBzZXRNdXRlZChuZXh0KSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9IEJvb2xlYW4obmV4dCk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICB9LFxuICAgIHRvZ2dsZU11dGUoKSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9ICFtdXRlZDtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgICAgcmV0dXJuIG11dGVkO1xuICAgIH0sXG4gICAgaXNNdXRlZDogKCkgPT4gbXV0ZWQsXG4gICAgc2V0QmdtVm9sdW1lKHZvbHVtZSkge1xuICAgICAgYmdtVm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBzZXRTZnhWb2x1bWUodm9sdW1lKSB7XG4gICAgICBzZnhWb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIGRpc3Bvc2UoKSB7XG4gICAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgICBzdG9wQmdtKCk7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgY29uc3QgdG9DbG9zZSA9IGN0eDtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICBtYXN0ZXJHYWluID0gbnVsbDtcbiAgICAgIGJnbUdhaW4gPSBudWxsO1xuICAgICAgc2Z4R2FpbiA9IG51bGw7XG4gICAgICB2b2lkIHRvQ2xvc2U/LmNsb3NlPy4oKS5jYXRjaCgoKSA9PiB7fSk7XG4gICAgfSxcbiAgfTtcbn1cbiIsICJpbXBvcnQgeyBjcmVhdGVBdWRpbywgdHlwZSBBdWRpb01hbmFnZXIgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvJztcblxuZXhwb3J0IHR5cGUgU2Z4S2V5ID1cbiAgfCAnY2xpY2snXG4gIHwgJ2RlcGxveV9pZydcbiAgfCAndmFjY2luZSdcbiAgfCAncHJlY2lzaW9uJ1xuICB8ICdzdXBwcmVzcydcbiAgfCAnZ2xpYWwnXG4gIHwgJ2RlYnJpcydcbiAgfCAnYWxlcnQnXG4gIHwgJ3dpbidcbiAgfCAnbG9zZSc7XG5cbmV4cG9ydCBjbGFzcyBBdWRpb0NvbnRyb2xsZXIge1xuICBwcml2YXRlIHJlYWRvbmx5IG1hbmFnZXI6IEF1ZGlvTWFuYWdlcjtcbiAgcHJpdmF0ZSBsb2FkZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBiZ21TdGFydGVkID0gZmFsc2U7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgdGhpcy5tYW5hZ2VyID0gY3JlYXRlQXVkaW8oe1xuICAgICAgYmdtVm9sdW1lOiAwLjM4LFxuICAgICAgc2Z4Vm9sdW1lOiAwLjcyLFxuICAgICAgbXV0ZVN0b3JhZ2VLZXk6ICdheG9uX2ludGVyY2VwdF9tdXRlZCcsXG4gICAgICBkZWZhdWx0U2Z4TWluR2FwTXM6IDQ1LFxuICAgIH0pO1xuICB9XG5cbiAgYXN5bmMgcHJlbG9hZCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAodGhpcy5sb2FkZWQpIHJldHVybjtcbiAgICB0aGlzLmxvYWRlZCA9IHRydWU7XG4gICAgYXdhaXQgdGhpcy5tYW5hZ2VyLmxvYWQoe1xuICAgICAgYmdtOiAnYXNzZXRzL2F1ZGlvL2JnbV9uZXVyYWwubXAzJyxcbiAgICAgIGNsaWNrOiAnYXNzZXRzL2F1ZGlvL3NmeF9jbGljay53YXYnLFxuICAgICAgZGVwbG95X2lnOiAnYXNzZXRzL2F1ZGlvL3NmeF9kZXBsb3lfaWcud2F2JyxcbiAgICAgIHZhY2NpbmU6ICdhc3NldHMvYXVkaW8vc2Z4X3ZhY2NpbmUud2F2JyxcbiAgICAgIHByZWNpc2lvbjogJ2Fzc2V0cy9hdWRpby9zZnhfcHJlY2lzaW9uLndhdicsXG4gICAgICBzdXBwcmVzczogJ2Fzc2V0cy9hdWRpby9zZnhfc3VwcHJlc3Mud2F2JyxcbiAgICAgIGdsaWFsOiAnYXNzZXRzL2F1ZGlvL3NmeF9nbGlhbC53YXYnLFxuICAgICAgZGVicmlzOiAnYXNzZXRzL2F1ZGlvL3NmeF9kZWJyaXMud2F2JyxcbiAgICAgIGFsZXJ0OiAnYXNzZXRzL2F1ZGlvL3NmeF9hbGVydC53YXYnLFxuICAgICAgd2luOiAnYXNzZXRzL2F1ZGlvL3NmeF93aW4ud2F2JyxcbiAgICAgIGxvc2U6ICdhc3NldHMvYXVkaW8vc2Z4X2xvc2Uud2F2JyxcbiAgICB9KTtcbiAgfVxuXG4gIHVubG9ja0FuZFN0YXJ0QmdtKCk6IHZvaWQge1xuICAgIHRoaXMubWFuYWdlci51bmxvY2soKTtcbiAgICBpZiAoIXRoaXMuYmdtU3RhcnRlZCkge1xuICAgICAgdGhpcy5iZ21TdGFydGVkID0gdHJ1ZTtcbiAgICAgIHRoaXMubWFuYWdlci5wbGF5QmdtKCdiZ20nLCB7IGxvb3A6IHRydWUsIHZvbHVtZTogMC4zNiwgZmFkZU1zOiA2NTAgfSk7XG4gICAgfVxuICB9XG5cbiAgcGxheShrZXk6IFNmeEtleSwgcmF0ZSA9IDEpOiB2b2lkIHtcbiAgICB0aGlzLm1hbmFnZXIucGxheVNmeChrZXksIHsgcmF0ZSwgaml0dGVyOiAwLjA0IH0pO1xuICB9XG5cbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuIHtcbiAgICByZXR1cm4gdGhpcy5tYW5hZ2VyLnRvZ2dsZU11dGUoKTtcbiAgfVxuXG4gIGlzTXV0ZWQoKTogYm9vbGVhbiB7XG4gICAgcmV0dXJuIHRoaXMubWFuYWdlci5pc011dGVkKCk7XG4gIH1cbn1cbiIsICJpbXBvcnQgeyBCZXN0UmVjb3JkLCBHYW1lU3RhdGVTbmFwc2hvdCwgVHJlYXRtZW50SWQgfSBmcm9tICcuL3R5cGVzJztcblxuZXhwb3J0IGludGVyZmFjZSBIdWRDYWxsYmFja3Mge1xuICBvblN0YXJ0OiAoKSA9PiB2b2lkO1xuICBvblJlc3RhcnQ6ICgpID0+IHZvaWQ7XG4gIG9uUGF1c2VUb2dnbGU6ICgpID0+IHZvaWQ7XG4gIG9uTXV0ZVRvZ2dsZTogKCkgPT4gYm9vbGVhbjtcbiAgb25UcmVhdG1lbnRQcmVzczogKGlkOiBUcmVhdG1lbnRJZCkgPT4gdm9pZDtcbn1cblxuZXhwb3J0IGNsYXNzIEh1ZENvbnRyb2xsZXIge1xuICBwcml2YXRlIHJlYWRvbmx5IGh1ZFJvb3QgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXJvb3QnKSE7XG4gIHByaXZhdGUgcmVhZG9ubHkgdGl0bGVPdmVybGF5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RpdGxlLW92ZXJsYXknKSE7XG4gIHByaXZhdGUgcmVhZG9ubHkgcGF1c2VPdmVybGF5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3BhdXNlLW92ZXJsYXknKSE7XG4gIHByaXZhdGUgcmVhZG9ubHkgcmVzdWx0T3ZlcmxheSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdyZXN1bHQtb3ZlcmxheScpITtcblxuICBwcml2YXRlIHJlYWRvbmx5IGNhcmREaXN0YW5jZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjYXJkLWRpc3RhbmNlJykhO1xuICBwcml2YXRlIHJlYWRvbmx5IGNhcmRJbW11bml0eSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjYXJkLWltbXVuaXR5JykhO1xuICBwcml2YXRlIHJlYWRvbmx5IGNhcmRUaXNzdWUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY2FyZC10aXNzdWUnKSE7XG5cbiAgcHJpdmF0ZSByZWFkb25seSB2YWxEaXN0YW5jZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd2YWwtZGlzdGFuY2UnKSE7XG4gIHByaXZhdGUgcmVhZG9ubHkgYmFyRGlzdGFuY2UgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYmFyLWRpc3RhbmNlJykhO1xuICBwcml2YXRlIHJlYWRvbmx5IHZhbFNwZWVkID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3ZhbC1zcGVlZCcpITtcbiAgcHJpdmF0ZSByZWFkb25seSB2YWxEYXkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndmFsLWRheScpITtcblxuICBwcml2YXRlIHJlYWRvbmx5IHZhbEltbXVuaXR5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3ZhbC1pbW11bml0eScpITtcbiAgcHJpdmF0ZSByZWFkb25seSBiYXJJbW11bml0eSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdiYXItaW1tdW5pdHknKSE7XG4gIHByaXZhdGUgcmVhZG9ubHkgYmFySW1tdW5pdHlUYXJnZXQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYmFyLWltbXVuaXR5LXRhcmdldCcpITtcbiAgcHJpdmF0ZSByZWFkb25seSB2YWxEb3NlcyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd2YWwtZG9zZXMnKSE7XG4gIHByaXZhdGUgcmVhZG9ubHkgdmFsSW1tU3RhdGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndmFsLWltbS1zdGF0ZScpITtcblxuICBwcml2YXRlIHJlYWRvbmx5IHZhbFRpc3N1ZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd2YWwtdGlzc3VlJykhO1xuICBwcml2YXRlIHJlYWRvbmx5IGJhclRpc3N1ZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdiYXItdGlzc3VlJykhO1xuICBwcml2YXRlIHJlYWRvbmx5IHZhbEhvdHNwb3RzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3ZhbC1ob3RzcG90cycpITtcbiAgcHJpdmF0ZSByZWFkb25seSB2YWxUaXNzdWVTdGF0ZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd2YWwtdGlzc3VlLXN0YXRlJykhO1xuXG4gIHByaXZhdGUgcmVhZG9ubHkgZXZlbnRCYW5uZXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZXZlbnQtYmFubmVyJykhO1xuICBwcml2YXRlIHJlYWRvbmx5IGFjdGlvbkhpbnQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYWN0aW9uLWhpbnQnKSE7XG4gIHByaXZhdGUgcmVhZG9ubHkgbWV0YVZhY2NpbmUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbWV0YS12YWNjaW5lJykhO1xuXG4gIHByaXZhdGUgcmVhZG9ubHkgYnRuU3RhcnQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXN0YXJ0JykhO1xuICBwcml2YXRlIHJlYWRvbmx5IGJ0blJlc3VtZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tcmVzdW1lJykhO1xuICBwcml2YXRlIHJlYWRvbmx5IGJ0blJlc3RhcnQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXJlc3RhcnQnKSE7XG4gIHByaXZhdGUgcmVhZG9ubHkgYnRuTXV0ZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tbXV0ZScpITtcbiAgcHJpdmF0ZSByZWFkb25seSBidG5QYXVzZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tcGF1c2UnKSE7XG5cbiAgcHJpdmF0ZSByZWFkb25seSB0aXRsZUJlc3QgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndGl0bGUtYmVzdCcpITtcbiAgcHJpdmF0ZSByZWFkb25seSByZXN1bHRCZXN0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3Jlc3VsdC1iZXN0JykhO1xuICBwcml2YXRlIHJlYWRvbmx5IHJlc3VsdEV5ZWJyb3cgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncmVzdWx0LWV5ZWJyb3cnKSE7XG4gIHByaXZhdGUgcmVhZG9ubHkgcmVzdWx0VGl0bGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncmVzdWx0LXRpdGxlJykhO1xuICBwcml2YXRlIHJlYWRvbmx5IHJlc3VsdERlc2MgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncmVzdWx0LWRlc2MnKSE7XG4gIHByaXZhdGUgcmVhZG9ubHkgcmVzRGlzdGFuY2UgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncmVzLWRpc3RhbmNlJykhO1xuICBwcml2YXRlIHJlYWRvbmx5IHJlc1Rpc3N1ZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdyZXMtdGlzc3VlJykhO1xuICBwcml2YXRlIHJlYWRvbmx5IHJlc1Njb3JlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3Jlcy1zY29yZScpITtcblxuICBwcml2YXRlIHJlYWRvbmx5IHRyZWF0QnV0dG9ucyA9IG5ldyBNYXA8VHJlYXRtZW50SWQsIEhUTUxCdXR0b25FbGVtZW50PigpO1xuICBwcml2YXRlIHJlYWRvbmx5IGlzQ29hcnNlID0gd2luZG93Lm1hdGNoTWVkaWE/LignKHBvaW50ZXI6IGNvYXJzZSknKS5tYXRjaGVzID8/IGZhbHNlO1xuICBwcml2YXRlIGxhc3ROb3RpY2VJZCA9IC0xO1xuICBwcml2YXRlIGxhc3RTY3JlZW4gPSAnJztcbiAgcHJpdmF0ZSBiZXN0UmVjb3JkOiBCZXN0UmVjb3JkID0geyBiZXN0U2NvcmU6IDAsIHdpbnM6IDAsIHJ1bnM6IDAgfTtcblxuICBjb25zdHJ1Y3Rvcihwcml2YXRlIHJlYWRvbmx5IGNhbGxiYWNrczogSHVkQ2FsbGJhY2tzKSB7XG4gICAgY29uc3QgYnV0dG9ucyA9IGRvY3VtZW50LnF1ZXJ5U2VsZWN0b3JBbGw8SFRNTEJ1dHRvbkVsZW1lbnQ+KCcudHJlYXQtYnRuW2RhdGEtdHJlYXRdJyk7XG4gICAgYnV0dG9ucy5mb3JFYWNoKChidG4pID0+IHtcbiAgICAgIGNvbnN0IGlkID0gYnRuLmRhdGFzZXQudHJlYXQgYXMgVHJlYXRtZW50SWQ7XG4gICAgICB0aGlzLnRyZWF0QnV0dG9ucy5zZXQoaWQsIGJ0bik7XG4gICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoZSkgPT4ge1xuICAgICAgICBlLnN0b3BQcm9wYWdhdGlvbigpO1xuICAgICAgICB0aGlzLmNhbGxiYWNrcy5vblRyZWF0bWVudFByZXNzKGlkKTtcbiAgICAgIH0pO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5TdGFydC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY2FsbGJhY2tzLm9uU3RhcnQoKSk7XG4gICAgdGhpcy5idG5SZXN1bWUuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmNhbGxiYWNrcy5vblBhdXNlVG9nZ2xlKCkpO1xuICAgIHRoaXMuYnRuUmVzdGFydC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY2FsbGJhY2tzLm9uUmVzdGFydCgpKTtcbiAgICB0aGlzLmJ0blBhdXNlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5jYWxsYmFja3Mub25QYXVzZVRvZ2dsZSgpKTtcbiAgICB0aGlzLmJ0bk11dGUuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBjb25zdCBtdXRlZCA9IHRoaXMuY2FsbGJhY2tzLm9uTXV0ZVRvZ2dsZSgpO1xuICAgICAgdGhpcy5zeW5jTXV0ZUJ1dHRvbihtdXRlZCk7XG4gICAgfSk7XG5cbiAgICAvLyBLZXlib2FyZCBzaG9ydGN1dHMgKDEtNSwgU3BhY2UsIE0sIEVudGVyKVxuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgKGUpID0+IHtcbiAgICAgIGlmIChlLnJlcGVhdCkgcmV0dXJuO1xuICAgICAgaWYgKGUua2V5ID09PSAnMScpIHRoaXMuY2FsbGJhY2tzLm9uVHJlYXRtZW50UHJlc3MoJ2ltbXVub2dsb2J1bGluJyk7XG4gICAgICBlbHNlIGlmIChlLmtleSA9PT0gJzInKSB0aGlzLmNhbGxiYWNrcy5vblRyZWF0bWVudFByZXNzKCd2YWNjaW5lJyk7XG4gICAgICBlbHNlIGlmIChlLmtleSA9PT0gJzMnKSB0aGlzLmNhbGxiYWNrcy5vblRyZWF0bWVudFByZXNzKCdwcmVjaXNpb24nKTtcbiAgICAgIGVsc2UgaWYgKGUua2V5ID09PSAnNCcpIHRoaXMuY2FsbGJhY2tzLm9uVHJlYXRtZW50UHJlc3MoJ3N1cHByZXNzJyk7XG4gICAgICBlbHNlIGlmIChlLmtleSA9PT0gJzUnKSB0aGlzLmNhbGxiYWNrcy5vblRyZWF0bWVudFByZXNzKCdnbGlhbCcpO1xuICAgICAgZWxzZSBpZiAoZS5rZXkgPT09ICdtJyB8fCBlLmtleSA9PT0gJ00nKSB7XG4gICAgICAgIGNvbnN0IG11dGVkID0gdGhpcy5jYWxsYmFja3Mub25NdXRlVG9nZ2xlKCk7XG4gICAgICAgIHRoaXMuc3luY011dGVCdXR0b24obXV0ZWQpO1xuICAgICAgfSBlbHNlIGlmIChlLmtleSA9PT0gJ3AnIHx8IGUua2V5ID09PSAnUCcgfHwgZS5rZXkgPT09ICdFc2NhcGUnKSB7XG4gICAgICAgIGlmICh0aGlzLmxhc3RTY3JlZW4gPT09ICdwbGF5aW5nJyB8fCB0aGlzLmxhc3RTY3JlZW4gPT09ICdwYXVzZWQnKSB7XG4gICAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICAgIHRoaXMuY2FsbGJhY2tzLm9uUGF1c2VUb2dnbGUoKTtcbiAgICAgICAgfVxuICAgICAgfSBlbHNlIGlmIChlLmtleSA9PT0gJ0VudGVyJykge1xuICAgICAgICBpZiAodGhpcy5sYXN0U2NyZWVuID09PSAndGl0bGUnKSB0aGlzLmNhbGxiYWNrcy5vblN0YXJ0KCk7XG4gICAgICAgIGVsc2UgaWYgKHRoaXMubGFzdFNjcmVlbiA9PT0gJ2dhbWVvdmVyJykgdGhpcy5jYWxsYmFja3Mub25SZXN0YXJ0KCk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgc2V0QmVzdFJlY29yZChyZWNvcmQ6IEJlc3RSZWNvcmQpOiB2b2lkIHtcbiAgICB0aGlzLmJlc3RSZWNvcmQgPSByZWNvcmQ7XG4gICAgY29uc3QgdHh0ID1cbiAgICAgIHJlY29yZC5iZXN0U2NvcmUgPiAwXG4gICAgICAgID8gYEJlc3QgUHJvdG9jb2wgU2NvcmU6ICR7cmVjb3JkLmJlc3RTY29yZX0gIFx1MjAyMiAgQ05TIFNhdmVkOiAke3JlY29yZC53aW5zfS8ke3JlY29yZC5ydW5zfWBcbiAgICAgICAgOiAnJztcbiAgICB0aGlzLnRpdGxlQmVzdC50ZXh0Q29udGVudCA9IHR4dDtcbiAgICB0aGlzLnJlc3VsdEJlc3QudGV4dENvbnRlbnQgPSB0eHQ7XG4gIH1cblxuICBwdWJsaWMgc3luY011dGVCdXR0b24obXV0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLmJ0bk11dGUudGV4dENvbnRlbnQgPSBtdXRlZCA/ICdPRkYnIDogJ1NGWCc7XG4gICAgdGhpcy5idG5NdXRlLnN0eWxlLm9wYWNpdHkgPSBtdXRlZCA/ICcwLjYnIDogJzEnO1xuICB9XG5cbiAgcHVibGljIHJlbmRlcihzbmFwOiBHYW1lU3RhdGVTbmFwc2hvdCk6IHZvaWQge1xuICAgIC8vIFNjcmVlbiB2aXNpYmlsaXR5IHRyYW5zaXRpb25zXG4gICAgaWYgKHNuYXAuc2NyZWVuICE9PSB0aGlzLmxhc3RTY3JlZW4pIHtcbiAgICAgIHRoaXMubGFzdFNjcmVlbiA9IHNuYXAuc2NyZWVuO1xuICAgICAgdGhpcy50aXRsZU92ZXJsYXkuY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgc25hcC5zY3JlZW4gIT09ICd0aXRsZScpO1xuICAgICAgdGhpcy5wYXVzZU92ZXJsYXkuY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgc25hcC5zY3JlZW4gIT09ICdwYXVzZWQnKTtcbiAgICAgIHRoaXMucmVzdWx0T3ZlcmxheS5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCBzbmFwLnNjcmVlbiAhPT0gJ2dhbWVvdmVyJyk7XG4gICAgICB0aGlzLmh1ZFJvb3QuY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgc25hcC5zY3JlZW4gPT09ICd0aXRsZScpO1xuXG4gICAgICBpZiAoc25hcC5zY3JlZW4gPT09ICdnYW1lb3ZlcicpIHtcbiAgICAgICAgdGhpcy5wb3B1bGF0ZVJlc3VsdChzbmFwKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICBpZiAoc25hcC5zY3JlZW4gPT09ICd0aXRsZScpIHJldHVybjtcblxuICAgIC8vIDEuIEF4b25hbCBEaXN0YW5jZSB0ZWxlbWV0cnlcbiAgICB0aGlzLnZhbERpc3RhbmNlLnRleHRDb250ZW50ID0gYCR7c25hcC5kaXN0YW5jZU1tfSBtbWA7XG4gICAgY29uc3QgdHJhdmVsUGN0ID0gTWF0aC5tYXgoXG4gICAgICAwLFxuICAgICAgTWF0aC5taW4oMTAwLCAoKHNuYXAubWF4RGlzdGFuY2VNbSAtIHNuYXAuZGlzdGFuY2VNbSkgLyBzbmFwLm1heERpc3RhbmNlTW0pICogMTAwKVxuICAgICk7XG4gICAgdGhpcy5iYXJEaXN0YW5jZS5zdHlsZS53aWR0aCA9IGAke3RyYXZlbFBjdC50b0ZpeGVkKDEpfSVgO1xuICAgIHRoaXMudmFsU3BlZWQudGV4dENvbnRlbnQgPSBgJHtzbmFwLnNwZWVkTW1QZXJEYXl9IG1tL2RheWA7XG4gICAgdGhpcy52YWxEYXkudGV4dENvbnRlbnQgPSBgRGF5ICR7c25hcC5kYXl9YDtcbiAgICB0aGlzLmNhcmREaXN0YW5jZS5jbGFzc0xpc3QudG9nZ2xlKCdhbGVydCcsIHNuYXAuZGlzdGFuY2VNbSA8PSAyNDApO1xuXG4gICAgLy8gMi4gQWRhcHRpdmUgSW1tdW5pdHkgdGVsZW1ldHJ5XG4gICAgdGhpcy52YWxJbW11bml0eS50ZXh0Q29udGVudCA9IGAke3NuYXAuYWRhcHRpdmVJbW11bml0eX0lYDtcbiAgICB0aGlzLmJhckltbXVuaXR5LnN0eWxlLndpZHRoID0gYCR7c25hcC5hZGFwdGl2ZUltbXVuaXR5fSVgO1xuICAgIHRoaXMuYmFySW1tdW5pdHlUYXJnZXQuc3R5bGUubGVmdCA9IGAke3NuYXAuaW1tdW5pdHlUYXJnZXR9JWA7XG4gICAgdGhpcy52YWxEb3Nlcy50ZXh0Q29udGVudCA9IGBWYWNjaW5lOiAke01hdGgubWluKHNuYXAudmFjY2luZURvc2VzLCBzbmFwLm1heFZhY2NpbmVEb3Nlcyl9IC8gJHtzbmFwLm1heFZhY2NpbmVEb3Nlc31gO1xuICAgIHRoaXMudmFsSW1tU3RhdGUudGV4dENvbnRlbnQgPVxuICAgICAgc25hcC5zdXBwcmVzc1RpbWVyID4gMFxuICAgICAgICA/IGBQYXVzZWQgKCR7c25hcC5zdXBwcmVzc1RpbWVyLnRvRml4ZWQoMSl9cylgXG4gICAgICAgIDogc25hcC5hZGFwdGl2ZUltbXVuaXR5IDwgc25hcC5pbW11bml0eVRhcmdldFxuICAgICAgICAgID8gJ1JhbXBpbmcgXHUyMTkxJ1xuICAgICAgICAgIDogc25hcC52YWNjaW5lRG9zZXMgPT09IDBcbiAgICAgICAgICAgID8gJ1VucHJpbWVkJ1xuICAgICAgICAgICAgOiAnUmVhZHkgZm9yIEJvb3N0ZXInO1xuICAgIHRoaXMuY2FyZEltbXVuaXR5LmNsYXNzTGlzdC50b2dnbGUoJ3N1cHByZXNzZWQnLCBzbmFwLnN1cHByZXNzVGltZXIgPiAwKTtcblxuICAgIC8vIDMuIE5lcnZlIFRpc3N1ZSB0ZWxlbWV0cnlcbiAgICB0aGlzLnZhbFRpc3N1ZS50ZXh0Q29udGVudCA9IGAke3NuYXAudGlzc3VlSGVhbHRofSVgO1xuICAgIHRoaXMuYmFyVGlzc3VlLnN0eWxlLndpZHRoID0gYCR7c25hcC50aXNzdWVIZWFsdGh9JWA7XG4gICAgdGhpcy5iYXJUaXNzdWUuY2xhc3NMaXN0LnRvZ2dsZSgnbG93Jywgc25hcC50aXNzdWVIZWFsdGggPCA0NSk7XG4gICAgdGhpcy52YWxIb3RzcG90cy50ZXh0Q29udGVudCA9IGBIb3RzcG90czogJHtzbmFwLmFjdGl2ZUhvdHNwb3RzfWA7XG4gICAgdGhpcy52YWxUaXNzdWVTdGF0ZS50ZXh0Q29udGVudCA9XG4gICAgICBzbmFwLnN1cHByZXNzVGltZXIgPiAwXG4gICAgICAgID8gJ1Byb3RlY3RlZCdcbiAgICAgICAgOiBzbmFwLm92ZXJhY3RpdmVJbW11bml0eVxuICAgICAgICAgID8gJ09WRVJBQ1RJVkUhJ1xuICAgICAgICAgIDogc25hcC5hY3RpdmVIb3RzcG90cyA+IDBcbiAgICAgICAgICAgID8gJ0luZmxhbWVkJ1xuICAgICAgICAgICAgOiAnU3RhYmxlJztcbiAgICB0aGlzLmNhcmRUaXNzdWUuY2xhc3NMaXN0LnRvZ2dsZShcbiAgICAgICdhbGVydCcsXG4gICAgICBzbmFwLm92ZXJhY3RpdmVJbW11bml0eSB8fCBzbmFwLnRpc3N1ZUhlYWx0aCA8IDQwXG4gICAgKTtcbiAgICB0aGlzLmNhcmRUaXNzdWUuY2xhc3NMaXN0LnRvZ2dsZSgnc3VwcHJlc3NlZCcsIHNuYXAuc3VwcHJlc3NUaW1lciA+IDApO1xuXG4gICAgLy8gNC4gQ2xpbmljYWwgRXZlbnQgQmFubmVyXG4gICAgaWYgKHNuYXAubm90aWNlLmlkICE9PSB0aGlzLmxhc3ROb3RpY2VJZCkge1xuICAgICAgdGhpcy5sYXN0Tm90aWNlSWQgPSBzbmFwLm5vdGljZS5pZDtcbiAgICAgIHRoaXMuZXZlbnRCYW5uZXIudGV4dENvbnRlbnQgPSBzbmFwLm5vdGljZS50ZXh0O1xuICAgICAgdGhpcy5ldmVudEJhbm5lci5jbGFzc05hbWUgPSBzbmFwLm5vdGljZS50b25lID09PSAnaW5mbycgPyAnJyA6IHNuYXAubm90aWNlLnRvbmU7XG4gICAgfVxuXG4gICAgLy8gNS4gVHJlYXRtZW50IEJ1dHRvbnMgJiBDb29sZG93bnNcbiAgICBjb25zdCBuZXh0RG9zZSA9IE1hdGgubWluKHNuYXAudmFjY2luZURvc2VzICsgMSwgc25hcC5tYXhWYWNjaW5lRG9zZXMpO1xuICAgIHRoaXMubWV0YVZhY2NpbmUudGV4dENvbnRlbnQgPVxuICAgICAgc25hcC52YWNjaW5lRG9zZXMgPj0gc25hcC5tYXhWYWNjaW5lRG9zZXMgPyAnVG9wLXVwIEJvb3N0ZXInIDogYERvc2UgJHtuZXh0RG9zZX0gLyAke3NuYXAubWF4VmFjY2luZURvc2VzfWA7XG5cbiAgICBmb3IgKGNvbnN0IFtpZCwgYnRuXSBvZiB0aGlzLnRyZWF0QnV0dG9ucy5lbnRyaWVzKCkpIHtcbiAgICAgIGNvbnN0IGNkID0gc25hcC5jb29sZG93bnNbaWRdO1xuICAgICAgY29uc3QgbWF4Q2QgPSBzbmFwLm1heENvb2xkb3duc1tpZF07XG4gICAgICBjb25zdCBmaWxsID0gYnRuLnF1ZXJ5U2VsZWN0b3I8SFRNTEVsZW1lbnQ+KCcudHJlYXQtY2QtZmlsbCcpITtcbiAgICAgIGNvbnN0IGNkVHh0ID0gYnRuLnF1ZXJ5U2VsZWN0b3I8SFRNTEVsZW1lbnQ+KCcudHJlYXQtY2QtdGV4dCcpITtcblxuICAgICAgY29uc3QgaXNTZWxlY3RlZCA9IHNuYXAuc2VsZWN0ZWRUcmVhdG1lbnQgPT09IGlkO1xuICAgICAgYnRuLmNsYXNzTGlzdC50b2dnbGUoJ3NlbGVjdGVkJywgaXNTZWxlY3RlZCk7XG4gICAgICBidG4uY2xhc3NMaXN0LnRvZ2dsZSgnb24tY29vbGRvd24nLCBjZCA+IDAuMDUpO1xuXG4gICAgICBjb25zdCBwdWxzZVZhY2NpbmUgPVxuICAgICAgICBpZCA9PT0gJ3ZhY2NpbmUnICYmIGNkIDw9IDAuMDUgJiYgc25hcC5pbW11bml0eVRhcmdldCA8IDEwMCAmJiBzbmFwLmFkYXB0aXZlSW1tdW5pdHkgPj0gc25hcC5pbW11bml0eVRhcmdldCAtIDU7XG4gICAgICBidG4uY2xhc3NMaXN0LnRvZ2dsZSgncHVsc2UtcmVhZHknLCBwdWxzZVZhY2NpbmUpO1xuXG4gICAgICBmaWxsLnN0eWxlLndpZHRoID0gY2QgPiAwID8gYCR7TWF0aC5taW4oMTAwLCAoY2QgLyBtYXhDZCkgKiAxMDApLnRvRml4ZWQoMSl9JWAgOiAnMCUnO1xuICAgICAgY2RUeHQudGV4dENvbnRlbnQgPSBjZCA+IDAuMDUgPyBgJHtNYXRoLmNlaWwoY2QpfXNgIDogaWQgPT09ICd2YWNjaW5lJyB8fCBpZCA9PT0gJ3N1cHByZXNzJyA/ICdDQVNUJyA6ICdSRUFEWSc7XG4gICAgfVxuXG4gICAgLy8gNi4gQ29udGV4dHVhbCBBY3Rpb24gSGludFxuICAgIGNvbnN0IHZlcmIgPSB0aGlzLmlzQ29hcnNlID8gJ1RhcCcgOiAnQ2xpY2snO1xuICAgIHN3aXRjaCAoc25hcC5zZWxlY3RlZFRyZWF0bWVudCkge1xuICAgICAgY2FzZSAnaW1tdW5vZ2xvYnVsaW4nOlxuICAgICAgICB0aGlzLmFjdGlvbkhpbnQudGV4dENvbnRlbnQgPSBgJHt2ZXJifSBhbnkgc2lsdmVyIGF4b24gc2VnbWVudCB0byBkZXBsb3kgSW1tdW5vZ2xvYnVsaW4gYW5kIHNsb3cgdGhlIHZpcnVzLmA7XG4gICAgICAgIGJyZWFrO1xuICAgICAgY2FzZSAncHJlY2lzaW9uJzpcbiAgICAgICAgdGhpcy5hY3Rpb25IaW50LnRleHRDb250ZW50ID0gYCR7dmVyYn0gYW4gaW5mbGFtZWQgKHJlZCkgb3IgZGVicmlzLWphbW1lZCAoYW1iZXIpIGF4b24gc2VnbWVudCB0byBjbGVhciBpdC5gO1xuICAgICAgICBicmVhaztcbiAgICAgIGNhc2UgJ2dsaWFsJzpcbiAgICAgICAgdGhpcy5hY3Rpb25IaW50LnRleHRDb250ZW50ID0gYCR7dmVyYn0gYW55IHZ1bG5lcmFibGUgYXhvbiBzZWdtZW50IHRvIHdyYXAgaXQgaW4gcHJvdGVjdGl2ZSBHbGlhbCBDb2F0aW5nLmA7XG4gICAgICAgIGJyZWFrO1xuICAgICAgZGVmYXVsdDpcbiAgICAgICAgdGhpcy5hY3Rpb25IaW50LnRleHRDb250ZW50ID0gYCR7dmVyYn0gYSBzaWx2ZXIgYXhvbiBzZWdtZW50IHRvIGFwcGx5IHRhcmdldGVkIHRyZWF0bWVudHMsIG9yIHByZXNzIFZhY2NpbmUgQm9vc3RlciBbMl0uYDtcbiAgICAgICAgYnJlYWs7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBwb3B1bGF0ZVJlc3VsdChzbmFwOiBHYW1lU3RhdGVTbmFwc2hvdCk6IHZvaWQge1xuICAgIHRoaXMucmVzRGlzdGFuY2UudGV4dENvbnRlbnQgPSBgJHtzbmFwLmRpc3RhbmNlTW19IG1tYDtcbiAgICB0aGlzLnJlc1Rpc3N1ZS50ZXh0Q29udGVudCA9IGAke3NuYXAudGlzc3VlSGVhbHRofSVgO1xuICAgIHRoaXMucmVzU2NvcmUudGV4dENvbnRlbnQgPSBgJHtzbmFwLnNjb3JlfWA7XG5cbiAgICBpZiAoc25hcC5vdXRjb21lID09PSAnd2luJykge1xuICAgICAgdGhpcy5yZXN1bHRFeWVicm93LnRleHRDb250ZW50ID0gJ0NlbnRyYWwgTmVydm91cyBTeXN0ZW0gUHJvdGVjdGVkJztcbiAgICAgIHRoaXMucmVzdWx0VGl0bGUuY2xhc3NOYW1lID0gJ3Jlc3VsdC10aXRsZS13aW4nO1xuICAgICAgdGhpcy5yZXN1bHRUaXRsZS50ZXh0Q29udGVudCA9ICdWSVJVUyBJTlRFUkNFUFRFRCc7XG4gICAgICB0aGlzLnJlc3VsdERlc2MudGV4dENvbnRlbnQgPSBgQWRhcHRpdmUgaW1tdW5pdHkgcmVhY2hlZCAxMDAlIG9uIERheSAke3NuYXAuZGF5fSwgZmxvb2RpbmcgdGhlIG5lcnZlIHBhdGh3YXkgd2l0aCBuZXV0cmFsaXppbmcgYW50aWJvZGllcyAke3NuYXAuZGlzdGFuY2VNbX0gbW0gYmVmb3JlIHRoZSBCbG9vZC1CcmFpbiBCYXJyaWVyLiBQb3N0LWV4cG9zdXJlIHByb3BoeWxheGlzIHN1Y2NlZWRlZCFgO1xuICAgIH0gZWxzZSBpZiAoc25hcC5vdXRjb21lID09PSAnYnJlYWNoJykge1xuICAgICAgdGhpcy5yZXN1bHRFeWVicm93LnRleHRDb250ZW50ID0gJ0Jsb29kLUJyYWluIEJhcnJpZXIgQnJlYWNoZWQnO1xuICAgICAgdGhpcy5yZXN1bHRUaXRsZS5jbGFzc05hbWUgPSAncmVzdWx0LXRpdGxlLWxvc2UnO1xuICAgICAgdGhpcy5yZXN1bHRUaXRsZS50ZXh0Q29udGVudCA9ICdDTlMgSU5GSUxUUkFURUQnO1xuICAgICAgdGhpcy5yZXN1bHREZXNjLnRleHRDb250ZW50ID0gYFRoZSBuZXVyb3Ryb3BpYyB2aXJ1cyBjb21wbGV0ZWQgaXRzIGF4b25hbCBqb3VybmV5IG9uIERheSAke3NuYXAuZGF5fSB3aXRoIEFkYXB0aXZlIEltbXVuaXR5IGF0ICR7c25hcC5hZGFwdGl2ZUltbXVuaXR5fSUuIEFkbWluaXN0ZXIgVmFjY2luZSBCb29zdGVycyBlYXJsaWVyIGFuZCBzbG93IHRoZSB2aXJ1cyB3aXRoIEltbXVub2dsb2J1bGluIGFsb25nIHRoZSBuZXJ2ZSBoaWdod2F5LmA7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMucmVzdWx0RXllYnJvdy50ZXh0Q29udGVudCA9ICdTZXZlcmUgTmV1cm8tSW5mbGFtbWF0aW9uJztcbiAgICAgIHRoaXMucmVzdWx0VGl0bGUuY2xhc3NOYW1lID0gJ3Jlc3VsdC10aXRsZS1sb3NlJztcbiAgICAgIHRoaXMucmVzdWx0VGl0bGUudGV4dENvbnRlbnQgPSAnTkVSVkUgVElTU1VFIENPTExBUFNFJztcbiAgICAgIHRoaXMucmVzdWx0RGVzYy50ZXh0Q29udGVudCA9IGBVbmNoZWNrZWQgaW5mbGFtbWF0aW9uIGhvdHNwb3RzIGFuZCBvdmVyYWN0aXZlIGltbXVuaXR5IGRlZ3JhZGVkIHBlcmlwaGVyYWwgbmVydmUgaW50ZWdyaXR5IG9uIERheSAke3NuYXAuZGF5fS4gQ29tYmluZSBQcmVjaXNpb24gQ2xlYXIsIEdsaWFsIENvYXRpbmcsIGFuZCB0ZW1wb3JhcnkgSW1tdW5lIFN1cHByZXNzaW9uIHRvIHNhZmVndWFyZCB0aXNzdWUuYDtcbiAgICB9XG5cbiAgICB0aGlzLnNldEJlc3RSZWNvcmQodGhpcy5iZXN0UmVjb3JkKTtcbiAgfVxufVxuIiwgImltcG9ydCBQaGFzZXIgZnJvbSAncGhhc2VyJztcbmltcG9ydCB7XG4gIEFYT05fTk9ERVMsXG4gIFBsYXlmaWVsZFJlY3QsXG4gIFNFR01FTlRfQkxVRVBSSU5UUyxcbiAgY29tcHV0ZVBsYXlmaWVsZFJlY3QsXG4gIGZpbmROZWFyZXN0U2VnbWVudCxcbiAgbm9kZVRvU2NyZWVuLFxuICBzZWdtZW50UG9pbnQsXG59IGZyb20gJy4uL25ldHdvcmsnO1xuaW1wb3J0IHsgQXhvblNpbXVsYXRpb24gfSBmcm9tICcuLi9zaW11bGF0aW9uJztcbmltcG9ydCB7IEZsb2F0aW5nQ2FsbG91dCB9IGZyb20gJy4uL3R5cGVzJztcblxuaW50ZXJmYWNlIFNlZ21lbnRWaXN1YWxzIHtcbiAgaWQ6IG51bWJlcjtcbiAgaWdTcHJpdGVzOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2VbXTtcbiAgZGVicmlzU3ByaXRlOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIGhvdHNwb3RTcHJpdGU6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgZ2xpYWxTcHJpdGU6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbn1cblxuaW50ZXJmYWNlIEJsb29kQ2VsbCB7XG4gIGxhbmU6ICd0b3AnIHwgJ2JvdHRvbSc7XG4gIHQ6IG51bWJlcjtcbiAgc3BlZWQ6IG51bWJlcjtcbiAgb2Zmc2V0WTogbnVtYmVyO1xuICByYWRpdXM6IG51bWJlcjtcbn1cblxuaW50ZXJmYWNlIEFjdGl2ZUNhbGxvdXQge1xuICB0ZXh0T2JqOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgYWdlOiBudW1iZXI7XG4gIGR1cmF0aW9uOiBudW1iZXI7XG4gIHN0YXJ0WTogbnVtYmVyO1xufVxuXG5pbnRlcmZhY2UgSW50ZXJjZXB0QW50aWJvZHkge1xuICBzcHJpdGU6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgc3RhcnRYOiBudW1iZXI7XG4gIHN0YXJ0WTogbnVtYmVyO1xuICBwcm9ncmVzczogbnVtYmVyO1xuICBzcGVlZDogbnVtYmVyO1xufVxuXG5leHBvcnQgY2xhc3MgTmV1cmFsU2NlbmUgZXh0ZW5kcyBQaGFzZXIuU2NlbmUge1xuICBwcml2YXRlIHNpbSE6IEF4b25TaW11bGF0aW9uO1xuICBwcml2YXRlIG9uU25hcHNob3Q/OiAoKSA9PiB2b2lkO1xuXG4gIHByaXZhdGUgYmdJbWFnZSE6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSBibG9vZEdmeCE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBheG9uR2Z4ITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIGZ4R2Z4ITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuXG4gIHByaXZhdGUgY25zU3ByaXRlITogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcml2YXRlIHZpcnVzU3ByaXRlITogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcml2YXRlIG5vZGVMYWJlbHM6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0W10gPSBbXTtcbiAgcHJpdmF0ZSBibG9vZExhYmVsczogUGhhc2VyLkdhbWVPYmplY3RzLlRleHRbXSA9IFtdO1xuICBwcml2YXRlIHNlZ21lbnRWaXN1YWxzOiBTZWdtZW50VmlzdWFsc1tdID0gW107XG4gIHByaXZhdGUgYWN0aXZlQ2FsbG91dHM6IEFjdGl2ZUNhbGxvdXRbXSA9IFtdO1xuICBwcml2YXRlIGludGVyY2VwdFN3YXJtOiBJbnRlcmNlcHRBbnRpYm9keVtdID0gW107XG5cbiAgcHJpdmF0ZSBibG9vZENlbGxzOiBCbG9vZENlbGxbXSA9IFtdO1xuICBwcml2YXRlIGhvdmVyZWRTZWdtZW50SWQ6IG51bWJlciB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGdhbWVwYWRTZWdtZW50SWQgPSAwO1xuICBwcml2YXRlIGdhbWVwYWRDb29sZG93biA9IDA7XG4gIHByaXZhdGUgYW5pbVRpbWUgPSAwO1xuICBwcml2YXRlIHBsYXlmaWVsZDogUGxheWZpZWxkUmVjdCA9IHsgeDogNDAsIHk6IDEwMCwgd2lkdGg6IDEyMDAsIGhlaWdodDogNTIwIH07XG4gIHByaXZhdGUgb25SZXNpemVCb3VuZD86IChnYW1lU2l6ZTogUGhhc2VyLlN0cnVjdHMuU2l6ZSkgPT4gdm9pZDtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICBzdXBlcih7IGtleTogJ05ldXJhbFNjZW5lJyB9KTtcbiAgfVxuXG4gIHB1YmxpYyBiaW5kU2ltdWxhdGlvbihzaW06IEF4b25TaW11bGF0aW9uLCBvblNuYXBzaG90OiAoKSA9PiB2b2lkKTogdm9pZCB7XG4gICAgdGhpcy5zaW0gPSBzaW07XG4gICAgdGhpcy5vblNuYXBzaG90ID0gb25TbmFwc2hvdDtcbiAgfVxuXG4gIHB1YmxpYyBzcGF3bkNhbGxvdXQoY2FsbG91dDogRmxvYXRpbmdDYWxsb3V0KTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLnNjZW5lIHx8ICF0aGlzLnNjZW5lLmlzQWN0aXZlKCkpIHJldHVybjtcbiAgICBjb25zdCBwdCA9IHNlZ21lbnRQb2ludChjYWxsb3V0LnNlZ21lbnRJZCwgMC41LCB0aGlzLnBsYXlmaWVsZCk7XG4gICAgY29uc3QgdHh0ID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KHB0LngsIHB0LnkgLSAxOCwgY2FsbG91dC50ZXh0LCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdDaGFrcmEgUGV0Y2gsIHNhbnMtc2VyaWYnLFxuICAgICAgICBmb250U2l6ZTogJzE0cHgnLFxuICAgICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgICAgY29sb3I6IGNhbGxvdXQuY29sb3IsXG4gICAgICAgIHN0cm9rZTogJyMwNjBhMTgnLFxuICAgICAgICBzdHJva2VUaGlja25lc3M6IDQsXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUpXG4gICAgICAuc2V0RGVwdGgoNDApO1xuICAgIHRoaXMuYWN0aXZlQ2FsbG91dHMucHVzaCh7XG4gICAgICB0ZXh0T2JqOiB0eHQsXG4gICAgICBhZ2U6IDAsXG4gICAgICBkdXJhdGlvbjogMS40NSxcbiAgICAgIHN0YXJ0WTogcHQueSAtIDE4LFxuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIHRyaWdnZXJJbnRlcmNlcHRTd2FybSgpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMuc2NlbmUgfHwgIXRoaXMuc2NlbmUuaXNBY3RpdmUoKSkgcmV0dXJuO1xuICAgIHRoaXMuY2xlYXJJbnRlcmNlcHRTd2FybSgpO1xuICAgIGNvbnN0IHRhcmdldCA9IHNlZ21lbnRQb2ludCh0aGlzLnNpbS52aXJ1cy5zZWdtZW50SWQsIHRoaXMuc2ltLnZpcnVzLnQsIHRoaXMucGxheWZpZWxkKTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDE0OyBpKyspIHtcbiAgICAgIGNvbnN0IGFuZ2xlID0gKGkgLyAxNCkgKiBNYXRoLlBJICogMjtcbiAgICAgIGNvbnN0IGRpc3QgPSAxNDAgKyAoaSAlIDMpICogNTU7XG4gICAgICBjb25zdCBzeCA9IHRhcmdldC54ICsgTWF0aC5jb3MoYW5nbGUpICogZGlzdDtcbiAgICAgIGNvbnN0IHN5ID0gdGFyZ2V0LnkgKyBNYXRoLnNpbihhbmdsZSkgKiBkaXN0O1xuICAgICAgY29uc3Qgc3AgPSB0aGlzLmFkZC5pbWFnZShzeCwgc3ksICdhbnRpYm9keScpLnNldERlcHRoKDMyKS5zZXRTY2FsZSgwLjE2KTtcbiAgICAgIHRoaXMuaW50ZXJjZXB0U3dhcm0ucHVzaCh7XG4gICAgICAgIHNwcml0ZTogc3AsXG4gICAgICAgIHN0YXJ0WDogc3gsXG4gICAgICAgIHN0YXJ0WTogc3ksXG4gICAgICAgIHByb2dyZXNzOiAwLFxuICAgICAgICBzcGVlZDogMS4xNSArIChpICUgNCkgKiAwLjE4LFxuICAgICAgfSk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIGNsZWFySW50ZXJjZXB0U3dhcm0oKTogdm9pZCB7XG4gICAgZm9yIChjb25zdCBpdGVtIG9mIHRoaXMuaW50ZXJjZXB0U3dhcm0pIHtcbiAgICAgIGl0ZW0uc3ByaXRlLmRlc3Ryb3koKTtcbiAgICB9XG4gICAgdGhpcy5pbnRlcmNlcHRTd2FybSA9IFtdO1xuICB9XG5cbiAgcHJlbG9hZCgpOiB2b2lkIHtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2JnX25ldXJhbCcsICdhc3NldHMvYmdfbmV1cmFsLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgndmlydXMnLCAnYXNzZXRzL3Nwcml0ZXMvdmlydXMucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdjbnNfY29yZScsICdhc3NldHMvc3ByaXRlcy9jbnNfY29yZS5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2FudGlib2R5JywgJ2Fzc2V0cy9zcHJpdGVzL2FudGlib2R5LnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnZGVicmlzJywgJ2Fzc2V0cy9zcHJpdGVzL2RlYnJpcy5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2luZmxhbW1hdGlvbicsICdhc3NldHMvc3ByaXRlcy9pbmZsYW1tYXRpb24ucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdnbGlhbF9zaGllbGQnLCAnYXNzZXRzL3Nwcml0ZXMvZ2xpYWxfc2hpZWxkLnBuZycpO1xuICB9XG5cbiAgY3JlYXRlKCk6IHZvaWQge1xuICAgIHRoaXMuYWN0aXZlQ2FsbG91dHMgPSBbXTtcbiAgICB0aGlzLmludGVyY2VwdFN3YXJtID0gW107XG4gICAgdGhpcy5ub2RlTGFiZWxzID0gW107XG4gICAgdGhpcy5ibG9vZExhYmVscyA9IFtdO1xuICAgIHRoaXMuc2VnbWVudFZpc3VhbHMgPSBbXTtcbiAgICB0aGlzLmhvdmVyZWRTZWdtZW50SWQgPSBudWxsO1xuXG4gICAgdGhpcy5iZ0ltYWdlID0gdGhpcy5hZGQuaW1hZ2UoMCwgMCwgJ2JnX25ldXJhbCcpLnNldE9yaWdpbigwLjUpLnNldERlcHRoKDApO1xuICAgIHRoaXMuYmxvb2RHZnggPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDIpO1xuICAgIHRoaXMuYXhvbkdmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoNik7XG4gICAgdGhpcy5meEdmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoMjYpO1xuXG4gICAgLy8gQmxvb2RzdHJlYW0gcGF0cm9sIHZpc3VhbCBwYXJ0aWNsZXMgKHRvcCBhbmQgYm90dG9tIHBlcmlwaGVyYWwgdmVzc2VscylcbiAgICB0aGlzLmJsb29kQ2VsbHMgPSBbXTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDE2OyBpKyspIHtcbiAgICAgIHRoaXMuYmxvb2RDZWxscy5wdXNoKHtcbiAgICAgICAgbGFuZTogaSAlIDIgPT09IDAgPyAndG9wJyA6ICdib3R0b20nLFxuICAgICAgICB0OiAoaSAvIDE2KSAlIDEsXG4gICAgICAgIHNwZWVkOiAwLjA0NSArIChpICUgNSkgKiAwLjAwOCxcbiAgICAgICAgb2Zmc2V0WTogKChpICUgMykgLSAxKSAqIDcsXG4gICAgICAgIHJhZGl1czogMy41ICsgKGkgJSAzKSAqIDEuMyxcbiAgICAgIH0pO1xuICAgIH1cblxuICAgIC8vIFN1YnRsZSBibG9vZHN0cmVhbSBsYWJlbHMgcmVpbmZvcmNpbmcgdGhlIGJpb2xvZ3kgY29uY2VwdFxuICAgIGNvbnN0IGJTdHlsZTogUGhhc2VyLlR5cGVzLkdhbWVPYmplY3RzLlRleHQuVGV4dFN0eWxlID0ge1xuICAgICAgZm9udEZhbWlseTogJ0NoYWtyYSBQZXRjaCwgc2Fucy1zZXJpZicsXG4gICAgICBmb250U2l6ZTogJzExcHgnLFxuICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICBjb2xvcjogJyNhMzg5YzknLFxuICAgICAgc3Ryb2tlOiAnIzA3MGExOCcsXG4gICAgICBzdHJva2VUaGlja25lc3M6IDMsXG4gICAgfTtcbiAgICB0aGlzLmJsb29kTGFiZWxzLnB1c2goXG4gICAgICB0aGlzLmFkZC50ZXh0KDAsIDAsICdCTE9PRFNUUkVBTSBJTU1VTkUgUEFUUk9MUyAoQ0FOTk9UIEVOVEVSIEFYT04pJywgYlN0eWxlKS5zZXRPcmlnaW4oMC41KS5zZXREZXB0aCg0KS5zZXRBbHBoYSgwLjc1KVxuICAgICk7XG5cbiAgICAvLyBDcmVhdGUgcGVyLXNlZ21lbnQgdmlzdWFsIHNwcml0ZXNcbiAgICBmb3IgKGNvbnN0IGJwIG9mIFNFR01FTlRfQkxVRVBSSU5UUykge1xuICAgICAgY29uc3QgaWcxID0gdGhpcy5hZGQuaW1hZ2UoMCwgMCwgJ2FudGlib2R5Jykuc2V0RGVwdGgoMTgpLnNldFZpc2libGUoZmFsc2UpO1xuICAgICAgY29uc3QgaWcyID0gdGhpcy5hZGQuaW1hZ2UoMCwgMCwgJ2FudGlib2R5Jykuc2V0RGVwdGgoMTgpLnNldFZpc2libGUoZmFsc2UpO1xuICAgICAgY29uc3QgZGVicmlzID0gdGhpcy5hZGQuaW1hZ2UoMCwgMCwgJ2RlYnJpcycpLnNldERlcHRoKDE2KS5zZXRWaXNpYmxlKGZhbHNlKTtcbiAgICAgIGNvbnN0IGhvdHNwb3QgPSB0aGlzLmFkZC5pbWFnZSgwLCAwLCAnaW5mbGFtbWF0aW9uJykuc2V0RGVwdGgoMTcpLnNldFZpc2libGUoZmFsc2UpO1xuICAgICAgY29uc3QgZ2xpYWwgPSB0aGlzLmFkZC5pbWFnZSgwLCAwLCAnZ2xpYWxfc2hpZWxkJykuc2V0RGVwdGgoMTIpLnNldFZpc2libGUoZmFsc2UpO1xuICAgICAgdGhpcy5zZWdtZW50VmlzdWFscy5wdXNoKHtcbiAgICAgICAgaWQ6IGJwLmlkLFxuICAgICAgICBpZ1Nwcml0ZXM6IFtpZzEsIGlnMl0sXG4gICAgICAgIGRlYnJpc1Nwcml0ZTogZGVicmlzLFxuICAgICAgICBob3RzcG90U3ByaXRlOiBob3RzcG90LFxuICAgICAgICBnbGlhbFNwcml0ZTogZ2xpYWwsXG4gICAgICB9KTtcbiAgICB9XG5cbiAgICAvLyBDTlMgLyBCbG9vZC1CcmFpbiBCYXJyaWVyIEh1YlxuICAgIHRoaXMuY25zU3ByaXRlID0gdGhpcy5hZGQuaW1hZ2UoMCwgMCwgJ2Nuc19jb3JlJykuc2V0RGVwdGgoMTUpO1xuXG4gICAgLy8gU3RlYWx0aCBOZXVyb3Ryb3BpYyBWaXJ1c1xuICAgIHRoaXMudmlydXNTcHJpdGUgPSB0aGlzLmFkZC5pbWFnZSgwLCAwLCAndmlydXMnKS5zZXREZXB0aCgyNCk7XG5cbiAgICAvLyBLZXkgYW5hdG9taWNhbCBub2RlIGxhYmVsc1xuICAgIGNvbnN0IGxhYmVsU3R5bGU6IFBoYXNlci5UeXBlcy5HYW1lT2JqZWN0cy5UZXh0LlRleHRTdHlsZSA9IHtcbiAgICAgIGZvbnRGYW1pbHk6ICdDaGFrcmEgUGV0Y2gsIHNhbnMtc2VyaWYnLFxuICAgICAgZm9udFNpemU6ICcxMnB4JyxcbiAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgY29sb3I6ICcjY2ZlM2ZmJyxcbiAgICAgIHN0cm9rZTogJyMwNjBhMTgnLFxuICAgICAgc3Ryb2tlVGhpY2tuZXNzOiA0LFxuICAgICAgYWxpZ246ICdjZW50ZXInLFxuICAgIH07XG4gICAgZm9yIChjb25zdCBub2RlIG9mIEFYT05fTk9ERVMpIHtcbiAgICAgIGNvbnN0IHNob3cgPSBub2RlLmtpbmQgPT09ICdlbnRyeScgfHwgbm9kZS5raW5kID09PSAnZ2FuZ2xpb24nIHx8IG5vZGUua2luZCA9PT0gJ2Nucyc7XG4gICAgICBjb25zdCB0eHQgPSB0aGlzLmFkZFxuICAgICAgICAudGV4dChcbiAgICAgICAgICAwLFxuICAgICAgICAgIDAsXG4gICAgICAgICAgbm9kZS5raW5kID09PSAnY25zJyA/ICdDTlMgLyBCQkJcXG4wIG1tJyA6IG5vZGUua2luZCA9PT0gJ2VudHJ5JyA/ICdFTlRSWSBTSVRFXFxuODAwIG1tJyA6ICdTUElOQUwgR0FOR0xJT05cXG4zMTAgbW0nLFxuICAgICAgICAgIGxhYmVsU3R5bGVcbiAgICAgICAgKVxuICAgICAgICAuc2V0T3JpZ2luKDAuNSlcbiAgICAgICAgLnNldERlcHRoKDIwKVxuICAgICAgICAuc2V0VmlzaWJsZShzaG93KTtcbiAgICAgIHRoaXMubm9kZUxhYmVscy5wdXNoKHR4dCk7XG4gICAgfVxuXG4gICAgLy8gUG9pbnRlciBob3ZlciAmIGNsaWNrL3RhcCB0byBkZXBsb3kgdGFyZ2V0ZWQgdHJlYXRtZW50cyBvbiBheG9uIHNlZ21lbnRzXG4gICAgdGhpcy5pbnB1dC5vbigncG9pbnRlcm1vdmUnLCAocG9pbnRlcjogUGhhc2VyLklucHV0LlBvaW50ZXIpID0+IHtcbiAgICAgIGlmICh0aGlzLnNpbT8uc2NyZWVuICE9PSAncGxheWluZycpIHtcbiAgICAgICAgdGhpcy5ob3ZlcmVkU2VnbWVudElkID0gbnVsbDtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgdGhpcy5ob3ZlcmVkU2VnbWVudElkID0gZmluZE5lYXJlc3RTZWdtZW50KHBvaW50ZXIueCwgcG9pbnRlci55LCB0aGlzLnBsYXlmaWVsZCwgNDYpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5pbnB1dC5vbigncG9pbnRlcmRvd24nLCAocG9pbnRlcjogUGhhc2VyLklucHV0LlBvaW50ZXIpID0+IHtcbiAgICAgIGlmICghdGhpcy5zaW0gfHwgdGhpcy5zaW0uc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcbiAgICAgIGNvbnN0IHNlZ0lkID0gZmluZE5lYXJlc3RTZWdtZW50KHBvaW50ZXIueCwgcG9pbnRlci55LCB0aGlzLnBsYXlmaWVsZCwgNTIpO1xuICAgICAgaWYgKHNlZ0lkID09PSBudWxsKSByZXR1cm47XG4gICAgICB0aGlzLmhvdmVyZWRTZWdtZW50SWQgPSBzZWdJZDtcbiAgICAgIGNvbnN0IHNlbGVjdGVkID0gdGhpcy5zaW0uc2VsZWN0ZWRUcmVhdG1lbnQ7XG4gICAgICBpZiAodGhpcy5zaW0uaXNHbG9iYWxUcmVhdG1lbnQoc2VsZWN0ZWQpKSB7XG4gICAgICAgIC8vIFNtYXJ0IGNvbnRleHR1YWwgZmFsbGJhY2sgaWYgcGxheWVyIGNsaWNrcyBhbiBheG9uIHdoaWxlIGdsb2JhbCB0b29sIHdhcyBsYXN0IHByZXNzZWRcbiAgICAgICAgY29uc3Qgc2VnID0gdGhpcy5zaW0uc2VnbWVudHNbc2VnSWRdO1xuICAgICAgICBpZiAoc2VnLmhvdHNwb3RUaW1lciA+IDAgfHwgc2VnLmRlYnJpc1RpbWVyID4gMCkge1xuICAgICAgICAgIHRoaXMuc2ltLmRlcGxveVRyZWF0bWVudCgncHJlY2lzaW9uJywgc2VnSWQpO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIHRoaXMuc2ltLmRlcGxveVRyZWF0bWVudCgnaW1tdW5vZ2xvYnVsaW4nLCBzZWdJZCk7XG4gICAgICAgIH1cbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMuc2ltLmRlcGxveVRyZWF0bWVudChzZWxlY3RlZCwgc2VnSWQpO1xuICAgICAgfVxuICAgICAgdGhpcy5vblNuYXBzaG90Py4oKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYXBwbHlMYXlvdXQodGhpcy5zY2FsZS53aWR0aCwgdGhpcy5zY2FsZS5oZWlnaHQpO1xuICAgIHRoaXMub25SZXNpemVCb3VuZCA9IChzaXplOiBQaGFzZXIuU3RydWN0cy5TaXplKSA9PiB7XG4gICAgICB0aGlzLmFwcGx5TGF5b3V0KHNpemUud2lkdGgsIHNpemUuaGVpZ2h0KTtcbiAgICB9O1xuICAgIHRoaXMuc2NhbGUub24oJ3Jlc2l6ZScsIHRoaXMub25SZXNpemVCb3VuZCk7XG5cbiAgICB0aGlzLmV2ZW50cy5vbmNlKCdzaHV0ZG93bicsICgpID0+IHtcbiAgICAgIGlmICh0aGlzLm9uUmVzaXplQm91bmQpIHtcbiAgICAgICAgdGhpcy5zY2FsZS5vZmYoJ3Jlc2l6ZScsIHRoaXMub25SZXNpemVCb3VuZCk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIGFwcGx5TGF5b3V0KHdpZHRoOiBudW1iZXIsIGhlaWdodDogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5wbGF5ZmllbGQgPSBjb21wdXRlUGxheWZpZWxkUmVjdCh3aWR0aCwgaGVpZ2h0KTtcblxuICAgIC8vIENvdmVyIGJhY2tncm91bmQgc2VhbWxlc3NseVxuICAgIGNvbnN0IGJnU2NhbGUgPSBNYXRoLm1heCh3aWR0aCAvIDIwNDgsIGhlaWdodCAvIDEwMjQpO1xuICAgIHRoaXMuYmdJbWFnZS5zZXRQb3NpdGlvbih3aWR0aCAqIDAuNSwgaGVpZ2h0ICogMC41KS5zZXRTY2FsZShiZ1NjYWxlKTtcblxuICAgIGNvbnN0IHVuaXRTY2FsZSA9IE1hdGgubWF4KDAuNTUsIE1hdGgubWluKDEuMDUsIE1hdGgubWluKHdpZHRoIC8gMTI4MCwgaGVpZ2h0IC8gNzIwKSkpO1xuICAgIGNvbnN0IGNuc1BvcyA9IG5vZGVUb1NjcmVlbihBWE9OX05PREVTWzddLCB0aGlzLnBsYXlmaWVsZCk7XG4gICAgdGhpcy5jbnNTcHJpdGUuc2V0UG9zaXRpb24oY25zUG9zLngsIGNuc1Bvcy55KS5zZXRTY2FsZSgwLjMgKiB1bml0U2NhbGUpO1xuXG4gICAgLy8gUG9zaXRpb24gYW5hdG9taWNhbCBsYWJlbHNcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IEFYT05fTk9ERVMubGVuZ3RoOyBpKyspIHtcbiAgICAgIGNvbnN0IG5vZGUgPSBBWE9OX05PREVTW2ldO1xuICAgICAgY29uc3QgcG9zID0gbm9kZVRvU2NyZWVuKG5vZGUsIHRoaXMucGxheWZpZWxkKTtcbiAgICAgIGNvbnN0IGxibCA9IHRoaXMubm9kZUxhYmVsc1tpXTtcbiAgICAgIGlmICghbGJsLnZpc2libGUpIGNvbnRpbnVlO1xuICAgICAgY29uc3QgeU9mZnNldCA9IG5vZGUua2luZCA9PT0gJ2NucycgPyA2OCAqIHVuaXRTY2FsZSA6IDQ0ICogdW5pdFNjYWxlO1xuICAgICAgbGJsLnNldFBvc2l0aW9uKHBvcy54LCBwb3MueSArIHlPZmZzZXQpO1xuICAgICAgbGJsLnNldEZvbnRTaXplKGhlaWdodCA8IDQ2MCA/ICcxMHB4JyA6ICcxMnB4Jyk7XG4gICAgfVxuXG4gICAgLy8gQmxvb2RzdHJlYW0gcGF0cm9sIGJhbm5lclxuICAgIHRoaXMuYmxvb2RMYWJlbHNbMF0/LnNldFBvc2l0aW9uKFxuICAgICAgdGhpcy5wbGF5ZmllbGQueCArIHRoaXMucGxheWZpZWxkLndpZHRoICogMC40MixcbiAgICAgIHRoaXMucGxheWZpZWxkLnkgKyAxMlxuICAgICk7XG4gIH1cblxuICB1cGRhdGUoX3RpbWU6IG51bWJlciwgZGVsdGFNczogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLnNpbSkgcmV0dXJuO1xuICAgIGNvbnN0IGR0ID0gTWF0aC5taW4oZGVsdGFNcyAvIDEwMDAsIDAuMDUpO1xuICAgIHRoaXMuYW5pbVRpbWUgKz0gZHQ7XG5cbiAgICBpZiAodGhpcy5zaW0uc2NyZWVuID09PSAncGxheWluZycpIHtcbiAgICAgIHRoaXMucG9sbEdhbWVwYWQoZHQpO1xuICAgICAgdGhpcy5zaW0uc3RlcChkdCk7XG4gICAgICB0aGlzLm9uU25hcHNob3Q/LigpO1xuICAgIH0gZWxzZSBpZiAodGhpcy5zaW0uc2NyZWVuID09PSAndGl0bGUnKSB7XG4gICAgICAvLyBHZW50bGUgYmFja2dyb3VuZCBhbmltYXRpb24gb24gdGl0bGUgc2NyZWVuXG4gICAgfVxuXG4gICAgdGhpcy5kcmF3Qmxvb2RzdHJlYW0oZHQpO1xuICAgIHRoaXMuZHJhd0F4b25OZXR3b3JrKCk7XG4gICAgdGhpcy51cGRhdGVTcHJpdGVzKGR0KTtcbiAgICB0aGlzLnVwZGF0ZUNhbGxvdXRzKGR0KTtcbiAgfVxuXG4gIHByaXZhdGUgcG9sbEdhbWVwYWQoZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGlmICh0aGlzLmdhbWVwYWRDb29sZG93biA+IDApIHtcbiAgICAgIHRoaXMuZ2FtZXBhZENvb2xkb3duIC09IGR0O1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCBwYWRzID0gbmF2aWdhdG9yLmdldEdhbWVwYWRzPy4oKTtcbiAgICBpZiAoIXBhZHMpIHJldHVybjtcbiAgICBjb25zdCBwYWQgPSBwYWRzWzBdO1xuICAgIGlmICghcGFkKSByZXR1cm47XG5cbiAgICBjb25zdCBheGlzWCA9IHBhZC5heGVzWzBdID8/IDA7XG4gICAgaWYgKGF4aXNYID4gMC41IHx8IHBhZC5idXR0b25zWzE1XT8ucHJlc3NlZCkge1xuICAgICAgdGhpcy5nYW1lcGFkU2VnbWVudElkID0gKHRoaXMuZ2FtZXBhZFNlZ21lbnRJZCArIDEpICUgU0VHTUVOVF9CTFVFUFJJTlRTLmxlbmd0aDtcbiAgICAgIHRoaXMuaG92ZXJlZFNlZ21lbnRJZCA9IHRoaXMuZ2FtZXBhZFNlZ21lbnRJZDtcbiAgICAgIHRoaXMuZ2FtZXBhZENvb2xkb3duID0gMC4yO1xuICAgIH0gZWxzZSBpZiAoYXhpc1ggPCAtMC41IHx8IHBhZC5idXR0b25zWzE0XT8ucHJlc3NlZCkge1xuICAgICAgdGhpcy5nYW1lcGFkU2VnbWVudElkID1cbiAgICAgICAgKHRoaXMuZ2FtZXBhZFNlZ21lbnRJZCAtIDEgKyBTRUdNRU5UX0JMVUVQUklOVFMubGVuZ3RoKSAlIFNFR01FTlRfQkxVRVBSSU5UUy5sZW5ndGg7XG4gICAgICB0aGlzLmhvdmVyZWRTZWdtZW50SWQgPSB0aGlzLmdhbWVwYWRTZWdtZW50SWQ7XG4gICAgICB0aGlzLmdhbWVwYWRDb29sZG93biA9IDAuMjtcbiAgICB9IGVsc2UgaWYgKHBhZC5idXR0b25zWzBdPy5wcmVzc2VkKSB7XG4gICAgICB0aGlzLnNpbS5kZXBsb3lUcmVhdG1lbnQodGhpcy5zaW0uc2VsZWN0ZWRUcmVhdG1lbnQsIHRoaXMuZ2FtZXBhZFNlZ21lbnRJZCk7XG4gICAgICB0aGlzLmdhbWVwYWRDb29sZG93biA9IDAuMjU7XG4gICAgfSBlbHNlIGlmIChwYWQuYnV0dG9uc1s0XT8ucHJlc3NlZCB8fCBwYWQuYnV0dG9uc1s1XT8ucHJlc3NlZCkge1xuICAgICAgY29uc3Qgb3JkZXIgPSBbJ2ltbXVub2dsb2J1bGluJywgJ3ZhY2NpbmUnLCAncHJlY2lzaW9uJywgJ3N1cHByZXNzJywgJ2dsaWFsJ10gYXMgY29uc3Q7XG4gICAgICBjb25zdCBpZHggPSBvcmRlci5pbmRleE9mKHRoaXMuc2ltLnNlbGVjdGVkVHJlYXRtZW50KTtcbiAgICAgIGNvbnN0IG5leHQgPSBwYWQuYnV0dG9uc1s1XT8ucHJlc3NlZFxuICAgICAgICA/IChpZHggKyAxKSAlIG9yZGVyLmxlbmd0aFxuICAgICAgICA6IChpZHggLSAxICsgb3JkZXIubGVuZ3RoKSAlIG9yZGVyLmxlbmd0aDtcbiAgICAgIHRoaXMuc2ltLnNlbGVjdFRyZWF0bWVudChvcmRlcltuZXh0XSk7XG4gICAgICB0aGlzLmdhbWVwYWRDb29sZG93biA9IDAuMjI7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBkcmF3Qmxvb2RzdHJlYW0oZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGcgPSB0aGlzLmJsb29kR2Z4O1xuICAgIGcuY2xlYXIoKTtcblxuICAgIGNvbnN0IHRvcFkgPSB0aGlzLnBsYXlmaWVsZC55ICsgMTI7XG4gICAgY29uc3QgYm90WSA9IHRoaXMucGxheWZpZWxkLnkgKyB0aGlzLnBsYXlmaWVsZC5oZWlnaHQgLSAxMDtcblxuICAgIC8vIFRyYW5zbHVjZW50IG91dGVyIGNhcGlsbGFyeSBjaGFubmVsc1xuICAgIGcubGluZVN0eWxlKDIyLCAweDNiMTg0NiwgMC4yNCk7XG4gICAgZy5iZWdpblBhdGgoKTtcbiAgICBnLm1vdmVUbygwLCB0b3BZKTtcbiAgICBnLmxpbmVUbyh0aGlzLnNjYWxlLndpZHRoLCB0b3BZKTtcbiAgICBnLm1vdmVUbygwLCBib3RZKTtcbiAgICBnLmxpbmVUbyh0aGlzLnNjYWxlLndpZHRoLCBib3RZKTtcbiAgICBnLnN0cm9rZVBhdGgoKTtcblxuICAgIC8vIERyaWZ0aW5nIHN0YW5kYXJkIGltbXVuZSBjZWxscyBpbnNpZGUgYmxvb2RzdHJlYW0gKGNhbm5vdCBjcm9zcyBpbnRvIGF4b25zKVxuICAgIGZvciAoY29uc3QgYyBvZiB0aGlzLmJsb29kQ2VsbHMpIHtcbiAgICAgIGMudCA9IChjLnQgKyBjLnNwZWVkICogZHQpICUgMTtcbiAgICAgIGNvbnN0IHggPSBjLnQgKiB0aGlzLnNjYWxlLndpZHRoO1xuICAgICAgY29uc3QgeSA9IChjLmxhbmUgPT09ICd0b3AnID8gdG9wWSA6IGJvdFkpICsgYy5vZmZzZXRZICsgTWF0aC5zaW4odGhpcy5hbmltVGltZSAqIDIgKyBjLnQgKiAxMikgKiAyLjU7XG4gICAgICBnLmZpbGxTdHlsZSgweDlmN2FlYSwgMC4zNik7XG4gICAgICBnLmZpbGxDaXJjbGUoeCwgeSwgYy5yYWRpdXMgKiAxLjQ1KTtcbiAgICAgIGcuZmlsbFN0eWxlKDB4ZDZiY2ZhLCAwLjU4KTtcbiAgICAgIGcuZmlsbENpcmNsZSh4LCB5LCBjLnJhZGl1cyAqIDAuNzIpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZHJhd0F4b25OZXR3b3JrKCk6IHZvaWQge1xuICAgIGNvbnN0IGcgPSB0aGlzLmF4b25HZng7XG4gICAgY29uc3QgZnggPSB0aGlzLmZ4R2Z4O1xuICAgIGcuY2xlYXIoKTtcbiAgICBmeC5jbGVhcigpO1xuXG4gICAgY29uc3QgaXNUYXJnZXRlZFRvb2wgPSAhdGhpcy5zaW0uaXNHbG9iYWxUcmVhdG1lbnQodGhpcy5zaW0uc2VsZWN0ZWRUcmVhdG1lbnQpO1xuXG4gICAgZm9yIChjb25zdCBzZWcgb2YgdGhpcy5zaW0uc2VnbWVudHMpIHtcbiAgICAgIGNvbnN0IGJwID0gU0VHTUVOVF9CTFVFUFJJTlRTW3NlZy5pZF07XG4gICAgICBjb25zdCBhID0gbm9kZVRvU2NyZWVuKEFYT05fTk9ERVNbYnAuZnJvbV0sIHRoaXMucGxheWZpZWxkKTtcbiAgICAgIGNvbnN0IGIgPSBub2RlVG9TY3JlZW4oQVhPTl9OT0RFU1ticC50b10sIHRoaXMucGxheWZpZWxkKTtcbiAgICAgIGNvbnN0IGlzSG92ZXJlZCA9IHRoaXMuaG92ZXJlZFNlZ21lbnRJZCA9PT0gc2VnLmlkICYmIHRoaXMuc2ltLnNjcmVlbiA9PT0gJ3BsYXlpbmcnO1xuICAgICAgY29uc3QgaXNWaXJ1c1NlZyA9IHRoaXMuc2ltLnZpcnVzLnNlZ21lbnRJZCA9PT0gc2VnLmlkO1xuXG4gICAgICAvLyBPdXRlciBpbmRpZ28tY3lhbiBuZXVyYWwgZ2xvd1xuICAgICAgZy5saW5lU3R5bGUoaXNIb3ZlcmVkID8gMjIgOiAxNiwgaXNIb3ZlcmVkID8gMHgzOGU4ZmYgOiAweDNiNWJkYiwgaXNIb3ZlcmVkID8gMC4zNCA6IDAuMik7XG4gICAgICBnLmJlZ2luUGF0aCgpO1xuICAgICAgZy5tb3ZlVG8oYS54LCBhLnkpO1xuICAgICAgZy5saW5lVG8oYi54LCBiLnkpO1xuICAgICAgZy5zdHJva2VQYXRoKCk7XG5cbiAgICAgIC8vIEdsaWFsIHByb3RlY3RpdmUgY29hdGluZyBhdXJhXG4gICAgICBpZiAoc2VnLmdsaWFsVGltZXIgPiAwKSB7XG4gICAgICAgIGcubGluZVN0eWxlKDE4LCAweDJlZTZhNiwgMC4zNSArIE1hdGguc2luKHRoaXMuYW5pbVRpbWUgKiA0KSAqIDAuMDgpO1xuICAgICAgICBnLmJlZ2luUGF0aCgpO1xuICAgICAgICBnLm1vdmVUbyhhLngsIGEueSk7XG4gICAgICAgIGcubGluZVRvKGIueCwgYi55KTtcbiAgICAgICAgZy5zdHJva2VQYXRoKCk7XG4gICAgICB9XG5cbiAgICAgIC8vIEluZmxhbW1hdGlvbiByZWQgd2FybmluZyBnbG93XG4gICAgICBpZiAoc2VnLmhvdHNwb3RUaW1lciA+IDApIHtcbiAgICAgICAgZy5saW5lU3R5bGUoMTgsIDB4ZmY0NzZmLCAwLjM0ICsgTWF0aC5zaW4odGhpcy5hbmltVGltZSAqIDgpICogMC4xNCk7XG4gICAgICAgIGcuYmVnaW5QYXRoKCk7XG4gICAgICAgIGcubW92ZVRvKGEueCwgYS55KTtcbiAgICAgICAgZy5saW5lVG8oYi54LCBiLnkpO1xuICAgICAgICBnLnN0cm9rZVBhdGgoKTtcbiAgICAgIH1cblxuICAgICAgLy8gSW1tdW5vZ2xvYnVsaW4gY3lhbiBiaW5kaW5nIGdsb3dcbiAgICAgIGlmIChzZWcuaWdUaW1lciA+IDApIHtcbiAgICAgICAgZy5saW5lU3R5bGUoMTQsIDB4MzhlOGZmLCAwLjQyKTtcbiAgICAgICAgZy5iZWdpblBhdGgoKTtcbiAgICAgICAgZy5tb3ZlVG8oYS54LCBhLnkpO1xuICAgICAgICBnLmxpbmVUbyhiLngsIGIueSk7XG4gICAgICAgIGcuc3Ryb2tlUGF0aCgpO1xuICAgICAgfVxuXG4gICAgICAvLyBDb3JlIHB1bHNpbmcgc2lsdmVyIGF4b24gY29uZHVpdFxuICAgICAgY29uc3QgY29yZUNvbG9yID0gaXNWaXJ1c1NlZyA/IDB4ZTZkOGZmIDogMHhiOGQ0ZmY7XG4gICAgICBnLmxpbmVTdHlsZSg1LCBjb3JlQ29sb3IsIDAuODUpO1xuICAgICAgZy5iZWdpblBhdGgoKTtcbiAgICAgIGcubW92ZVRvKGEueCwgYS55KTtcbiAgICAgIGcubGluZVRvKGIueCwgYi55KTtcbiAgICAgIGcuc3Ryb2tlUGF0aCgpO1xuXG4gICAgICAvLyBJbm5lciBjcmlzcCB3aGl0ZS1zaWx2ZXIgZmlsYW1lbnRcbiAgICAgIGcubGluZVN0eWxlKDEuOCwgMHhmZmZmZmYsIDAuODUpO1xuICAgICAgZy5iZWdpblBhdGgoKTtcbiAgICAgIGcubW92ZVRvKGEueCwgYS55KTtcbiAgICAgIGcubGluZVRvKGIueCwgYi55KTtcbiAgICAgIGcuc3Ryb2tlUGF0aCgpO1xuXG4gICAgICAvLyBBY3Rpb24gcG90ZW50aWFsIHNpbHZlciBuZXJ2ZSBpbXB1bHNlIHRyYXZlbGluZyBhbG9uZyB0aGUgYXhvblxuICAgICAgY29uc3QgcHVsc2VUID0gKHRoaXMuYW5pbVRpbWUgKiAwLjU1ICsgc2VnLmlkICogMC4yMykgJSAxO1xuICAgICAgY29uc3QgcHggPSBhLnggKyAoYi54IC0gYS54KSAqIHB1bHNlVDtcbiAgICAgIGNvbnN0IHB5ID0gYS55ICsgKGIueSAtIGEueSkgKiBwdWxzZVQ7XG4gICAgICBnLmZpbGxTdHlsZSgweGU4ZjZmZiwgMC45Mik7XG4gICAgICBnLmZpbGxDaXJjbGUocHgsIHB5LCAzLjYpO1xuICAgICAgZy5maWxsU3R5bGUoMHg3NGMwZmMsIDAuMzUpO1xuICAgICAgZy5maWxsQ2lyY2xlKHB4LCBweSwgOC41KTtcblxuICAgICAgLy8gU3VidGxlIGNsaWNrYWJsZSB0YXJnZXQgcmluZyBhdCBzZWdtZW50IG1pZHBvaW50IHdoZW4gaG92ZXJlZCBvciByZWxldmFudFxuICAgICAgaWYgKGlzSG92ZXJlZCAmJiBpc1RhcmdldGVkVG9vbCkge1xuICAgICAgICBjb25zdCBteCA9IChhLnggKyBiLngpICogMC41O1xuICAgICAgICBjb25zdCBteSA9IChhLnkgKyBiLnkpICogMC41O1xuICAgICAgICBmeC5saW5lU3R5bGUoMiwgMHgzOGU4ZmYsIDAuODUpO1xuICAgICAgICBmeC5zdHJva2VDaXJjbGUobXgsIG15LCAyNCArIE1hdGguc2luKHRoaXMuYW5pbVRpbWUgKiA2KSAqIDMpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIERyYXcgYW5hdG9taWNhbCBzeW5hcHNlIG5vZGVzXG4gICAgZm9yIChjb25zdCBub2RlIG9mIEFYT05fTk9ERVMpIHtcbiAgICAgIGlmIChub2RlLmtpbmQgPT09ICdjbnMnKSBjb250aW51ZTtcbiAgICAgIGNvbnN0IHAgPSBub2RlVG9TY3JlZW4obm9kZSwgdGhpcy5wbGF5ZmllbGQpO1xuICAgICAgY29uc3QgciA9IG5vZGUua2luZCA9PT0gJ2dhbmdsaW9uJyA/IDE0IDogbm9kZS5raW5kID09PSAnZW50cnknID8gMTMgOiA5O1xuICAgICAgZy5maWxsU3R5bGUoMHgxNjI0NGYsIDEpO1xuICAgICAgZy5maWxsQ2lyY2xlKHAueCwgcC55LCByKTtcbiAgICAgIGcubGluZVN0eWxlKDIuNSwgbm9kZS5raW5kID09PSAnZW50cnknID8gMHhmZjZiOGIgOiAweGE1ZDhmZiwgMC45NSk7XG4gICAgICBnLnN0cm9rZUNpcmNsZShwLngsIHAueSwgcik7XG4gICAgICBnLmZpbGxTdHlsZSgweGZmZmZmZiwgMC44NSk7XG4gICAgICBnLmZpbGxDaXJjbGUocC54LCBwLnksIHIgKiAwLjMyKTtcbiAgICB9XG5cbiAgICAvLyBHbG9iYWwgSW1tdW5lIFN1cHByZXNzaW9uIHZpb2xldCBjYWxtaW5nIGZpZWxkXG4gICAgaWYgKHRoaXMuc2ltLnN1cHByZXNzVGltZXIgPiAwKSB7XG4gICAgICBmeC5saW5lU3R5bGUoMywgMHhiMzg4ZmYsIDAuNDUpO1xuICAgICAgZnguc3Ryb2tlUm91bmRlZFJlY3QoXG4gICAgICAgIHRoaXMucGxheWZpZWxkLngsXG4gICAgICAgIHRoaXMucGxheWZpZWxkLnksXG4gICAgICAgIHRoaXMucGxheWZpZWxkLndpZHRoLFxuICAgICAgICB0aGlzLnBsYXlmaWVsZC5oZWlnaHQsXG4gICAgICAgIDE4XG4gICAgICApO1xuICAgIH1cblxuICAgIC8vIERhbmdlciByaW5nIGFyb3VuZCBDTlMgd2hlbiB2aXJ1cyBnZXRzIGNsb3NlXG4gICAgaWYgKHRoaXMuc2ltLnZpcnVzLmRpc3RhbmNlTW0gPD0gMjQwICYmIHRoaXMuc2ltLnNjcmVlbiA9PT0gJ3BsYXlpbmcnKSB7XG4gICAgICBjb25zdCBjbnNQb3MgPSBub2RlVG9TY3JlZW4oQVhPTl9OT0RFU1s3XSwgdGhpcy5wbGF5ZmllbGQpO1xuICAgICAgY29uc3QgcHVsc2UgPSA1NCArIE1hdGguc2luKHRoaXMuYW5pbVRpbWUgKiA5KSAqIDg7XG4gICAgICBmeC5saW5lU3R5bGUoMywgMHhmZjQ3NmYsIDAuNzIpO1xuICAgICAgZnguc3Ryb2tlQ2lyY2xlKGNuc1Bvcy54LCBjbnNQb3MueSwgcHVsc2UpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlU3ByaXRlcyhkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgdW5pdFNjYWxlID0gTWF0aC5tYXgoXG4gICAgICAwLjUyLFxuICAgICAgTWF0aC5taW4oMS4wLCBNYXRoLm1pbih0aGlzLnNjYWxlLndpZHRoIC8gMTI4MCwgdGhpcy5zY2FsZS5oZWlnaHQgLyA3MjApKVxuICAgICk7XG5cbiAgICAvLyBHZW50bGUgQ05TIGNyeXN0YWxsaW5lIGJhcnJpZXIgcm90YXRpb25cbiAgICB0aGlzLmNuc1Nwcml0ZS5yb3RhdGlvbiA9IE1hdGguc2luKHRoaXMuYW5pbVRpbWUgKiAwLjY1KSAqIDAuMDg7XG5cbiAgICAvLyBWaXJ1cyBzcHJpdGUgYWxvbmcgaXRzIGN1cnJlbnQgYXhvbiBzZWdtZW50XG4gICAgY29uc3QgdnAgPSBzZWdtZW50UG9pbnQodGhpcy5zaW0udmlydXMuc2VnbWVudElkLCB0aGlzLnNpbS52aXJ1cy50LCB0aGlzLnBsYXlmaWVsZCk7XG4gICAgY29uc3Qgd2lnZ2xlID0gTWF0aC5zaW4odGhpcy5hbmltVGltZSAqIDcuNSkgKiAzLjU7XG4gICAgY29uc3QgcGVycFggPSAtTWF0aC5zaW4odnAuYW5nbGUpICogd2lnZ2xlO1xuICAgIGNvbnN0IHBlcnBZID0gTWF0aC5jb3ModnAuYW5nbGUpICogd2lnZ2xlO1xuXG4gICAgdGhpcy52aXJ1c1Nwcml0ZVxuICAgICAgLnNldFBvc2l0aW9uKHZwLnggKyBwZXJwWCwgdnAueSArIHBlcnBZKVxuICAgICAgLnNldFJvdGF0aW9uKHZwLmFuZ2xlKVxuICAgICAgLnNldFNjYWxlKCh0aGlzLnNpbS52aXJ1cy5pbnRlcmNlcHRlZCA/IDAuMTIgOiAwLjI0KSAqIHVuaXRTY2FsZSk7XG5cbiAgICAvLyBTdWJ0bGUgY3JpbXNvbiBzdGVhbHRoIGF1cmEgYXJvdW5kIHZpcnVzXG4gICAgaWYgKCF0aGlzLnNpbS52aXJ1cy5pbnRlcmNlcHRlZCkge1xuICAgICAgdGhpcy5meEdmeC5saW5lU3R5bGUoXG4gICAgICAgIDIsXG4gICAgICAgIHRoaXMuc2ltLnZpcnVzLnNsb3dlZEJ5SWcgPyAweDM4ZThmZiA6IDB4ZmY0NzZmLFxuICAgICAgICAwLjU1ICsgTWF0aC5zaW4odGhpcy5hbmltVGltZSAqIDgpICogMC4yNVxuICAgICAgKTtcbiAgICAgIHRoaXMuZnhHZnguc3Ryb2tlQ2lyY2xlKHZwLnggKyBwZXJwWCwgdnAueSArIHBlcnBZLCAyNCAqIHVuaXRTY2FsZSk7XG4gICAgfVxuXG4gICAgLy8gU2VnbWVudCBzdGF0dXMgc3ByaXRlcyAoSUcgYW50aWJvZGllcywgZGVicmlzIGphbXMsIGluZmxhbW1hdGlvbiBob3RzcG90cywgZ2xpYWwgc2hpZWxkcylcbiAgICBmb3IgKGNvbnN0IHZpcyBvZiB0aGlzLnNlZ21lbnRWaXN1YWxzKSB7XG4gICAgICBjb25zdCBzZWcgPSB0aGlzLnNpbS5zZWdtZW50c1t2aXMuaWRdO1xuICAgICAgY29uc3QgbWlkID0gc2VnbWVudFBvaW50KHNlZy5pZCwgMC41LCB0aGlzLnBsYXlmaWVsZCk7XG5cbiAgICAgIC8vIEdsaWFsIGNvYXRpbmcgcmluZ1xuICAgICAgaWYgKHNlZy5nbGlhbFRpbWVyID4gMCkge1xuICAgICAgICB2aXMuZ2xpYWxTcHJpdGVcbiAgICAgICAgICAuc2V0VmlzaWJsZSh0cnVlKVxuICAgICAgICAgIC5zZXRQb3NpdGlvbihtaWQueCwgbWlkLnkpXG4gICAgICAgICAgLnNldFNjYWxlKDAuMjQgKiB1bml0U2NhbGUpXG4gICAgICAgICAgLnNldEFscGhhKDAuNzUgKyBNYXRoLnNpbih0aGlzLmFuaW1UaW1lICogMy41KSAqIDAuMTIpXG4gICAgICAgICAgLnNldFJvdGF0aW9uKHRoaXMuYW5pbVRpbWUgKiAwLjQpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdmlzLmdsaWFsU3ByaXRlLnNldFZpc2libGUoZmFsc2UpO1xuICAgICAgfVxuXG4gICAgICAvLyBDZWxsdWxhciBkZWJyaXMgamFtXG4gICAgICBpZiAoc2VnLmRlYnJpc1RpbWVyID4gMCkge1xuICAgICAgICBjb25zdCBkcCA9IHNlZ21lbnRQb2ludChzZWcuaWQsIDAuNTgsIHRoaXMucGxheWZpZWxkKTtcbiAgICAgICAgdmlzLmRlYnJpc1Nwcml0ZVxuICAgICAgICAgIC5zZXRWaXNpYmxlKHRydWUpXG4gICAgICAgICAgLnNldFBvc2l0aW9uKGRwLngsIGRwLnkpXG4gICAgICAgICAgLnNldFNjYWxlKDAuMjEgKiB1bml0U2NhbGUpXG4gICAgICAgICAgLnNldFJvdGF0aW9uKE1hdGguc2luKHRoaXMuYW5pbVRpbWUgKiAxLjQgKyBzZWcuaWQpICogMC4xNik7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB2aXMuZGVicmlzU3ByaXRlLnNldFZpc2libGUoZmFsc2UpO1xuICAgICAgfVxuXG4gICAgICAvLyBJbmZsYW1tYXRpb24gaG90c3BvdFxuICAgICAgaWYgKHNlZy5ob3RzcG90VGltZXIgPiAwKSB7XG4gICAgICAgIGNvbnN0IGhwID0gc2VnbWVudFBvaW50KHNlZy5pZCwgMC40MiwgdGhpcy5wbGF5ZmllbGQpO1xuICAgICAgICBjb25zdCBwdWxzZSA9ICgwLjIxICsgTWF0aC5zaW4odGhpcy5hbmltVGltZSAqIDcgKyBzZWcuaWQpICogMC4wMjUpICogdW5pdFNjYWxlO1xuICAgICAgICB2aXMuaG90c3BvdFNwcml0ZVxuICAgICAgICAgIC5zZXRWaXNpYmxlKHRydWUpXG4gICAgICAgICAgLnNldFBvc2l0aW9uKGhwLngsIGhwLnkpXG4gICAgICAgICAgLnNldFNjYWxlKHB1bHNlKVxuICAgICAgICAgIC5zZXRSb3RhdGlvbih0aGlzLmFuaW1UaW1lICogMC42NSk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB2aXMuaG90c3BvdFNwcml0ZS5zZXRWaXNpYmxlKGZhbHNlKTtcbiAgICAgIH1cblxuICAgICAgLy8gSW1tdW5vZ2xvYnVsaW4gb3JiaXRpbmcgYW50aWJvZGllc1xuICAgICAgaWYgKHNlZy5pZ1RpbWVyID4gMCkge1xuICAgICAgICB2aXMuaWdTcHJpdGVzLmZvckVhY2goKHNwLCBpZHgpID0+IHtcbiAgICAgICAgICBjb25zdCBvcmJpdFQgPSB0aGlzLmFuaW1UaW1lICogMi40ICsgaWR4ICogTWF0aC5QSSArIHNlZy5pZDtcbiAgICAgICAgICBjb25zdCByID0gMTggKiB1bml0U2NhbGU7XG4gICAgICAgICAgc3Auc2V0VmlzaWJsZSh0cnVlKVxuICAgICAgICAgICAgLnNldFBvc2l0aW9uKG1pZC54ICsgTWF0aC5jb3Mob3JiaXRUKSAqIHIsIG1pZC55ICsgTWF0aC5zaW4ob3JiaXRUKSAqIHIpXG4gICAgICAgICAgICAuc2V0U2NhbGUoMC4xNCAqIHVuaXRTY2FsZSlcbiAgICAgICAgICAgIC5zZXRSb3RhdGlvbihvcmJpdFQgKyBNYXRoLlBJICogMC41KTtcbiAgICAgICAgfSk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB2aXMuaWdTcHJpdGVzLmZvckVhY2goKHNwKSA9PiBzcC5zZXRWaXNpYmxlKGZhbHNlKSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gVmljdG9yeSBhbnRpYm9keSBpbnRlcmNlcHQgc3dhcm1cbiAgICBpZiAodGhpcy5pbnRlcmNlcHRTd2FybS5sZW5ndGggPiAwKSB7XG4gICAgICBjb25zdCB0YXJnZXQgPSBzZWdtZW50UG9pbnQodGhpcy5zaW0udmlydXMuc2VnbWVudElkLCB0aGlzLnNpbS52aXJ1cy50LCB0aGlzLnBsYXlmaWVsZCk7XG4gICAgICBmb3IgKGNvbnN0IGFiIG9mIHRoaXMuaW50ZXJjZXB0U3dhcm0pIHtcbiAgICAgICAgYWIucHJvZ3Jlc3MgPSBNYXRoLm1pbigxLCBhYi5wcm9ncmVzcyArIGR0ICogYWIuc3BlZWQpO1xuICAgICAgICBjb25zdCBlYXNlID0gMSAtIE1hdGgucG93KDEgLSBhYi5wcm9ncmVzcywgMyk7XG4gICAgICAgIGNvbnN0IHggPSBhYi5zdGFydFggKyAodGFyZ2V0LnggLSBhYi5zdGFydFgpICogZWFzZTtcbiAgICAgICAgY29uc3QgeSA9IGFiLnN0YXJ0WSArICh0YXJnZXQueSAtIGFiLnN0YXJ0WSkgKiBlYXNlO1xuICAgICAgICBhYi5zcHJpdGVcbiAgICAgICAgICAuc2V0UG9zaXRpb24oeCwgeSlcbiAgICAgICAgICAuc2V0Um90YXRpb24oTWF0aC5hdGFuMih0YXJnZXQueSAtIGFiLnN0YXJ0WSwgdGFyZ2V0LnggLSBhYi5zdGFydFgpICsgTWF0aC5QSSAqIDAuNSlcbiAgICAgICAgICAuc2V0U2NhbGUoMC4xNSAqIHVuaXRTY2FsZSk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVDYWxsb3V0cyhkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgZm9yIChsZXQgaSA9IHRoaXMuYWN0aXZlQ2FsbG91dHMubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IGMgPSB0aGlzLmFjdGl2ZUNhbGxvdXRzW2ldO1xuICAgICAgYy5hZ2UgKz0gZHQ7XG4gICAgICBjb25zdCBwID0gYy5hZ2UgLyBjLmR1cmF0aW9uO1xuICAgICAgaWYgKHAgPj0gMSkge1xuICAgICAgICBjLnRleHRPYmouZGVzdHJveSgpO1xuICAgICAgICB0aGlzLmFjdGl2ZUNhbGxvdXRzLnNwbGljZShpLCAxKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGMudGV4dE9iai55ID0gYy5zdGFydFkgLSBwICogMzQ7XG4gICAgICAgIGMudGV4dE9iai5zZXRBbHBoYSgxIC0gTWF0aC5wb3cocCwgMikpO1xuICAgICAgfVxuICAgIH1cbiAgfVxufVxuIiwgImltcG9ydCB7IEF4b25Ob2RlLCBBeG9uU2VnbWVudCB9IGZyb20gJy4vdHlwZXMnO1xuXG5leHBvcnQgY29uc3QgTUFYX0FYT05fRElTVEFOQ0VfTU0gPSA4MDA7XG5cbmV4cG9ydCBjb25zdCBBWE9OX05PREVTOiByZWFkb25seSBBeG9uTm9kZVtdID0gW1xuICB7IGlkOiAwLCBsYWJlbDogJ0VudHJ5IFNpdGUnLCBueDogMC4wOCwgbnk6IDAuNSwgZGlzdGFuY2VNbTogODAwLCBraW5kOiAnZW50cnknIH0sXG4gIHsgaWQ6IDEsIGxhYmVsOiAnRG9yc2FsIEknLCBueDogMC4yNSwgbnk6IDAuMjcsIGRpc3RhbmNlTW06IDYzMCwga2luZDogJ3BlcmlwaGVyYWwnIH0sXG4gIHsgaWQ6IDIsIGxhYmVsOiAnRG9yc2FsIElJJywgbng6IDAuNDQsIG55OiAwLjI3LCBkaXN0YW5jZU1tOiA0NjUsIGtpbmQ6ICdwZXJpcGhlcmFsJyB9LFxuICB7IGlkOiAzLCBsYWJlbDogJ1ZlbnRyYWwgSScsIG54OiAwLjI1LCBueTogMC43MywgZGlzdGFuY2VNbTogNjMwLCBraW5kOiAncGVyaXBoZXJhbCcgfSxcbiAgeyBpZDogNCwgbGFiZWw6ICdWZW50cmFsIElJJywgbng6IDAuNDQsIG55OiAwLjczLCBkaXN0YW5jZU1tOiA0NjUsIGtpbmQ6ICdwZXJpcGhlcmFsJyB9LFxuICB7IGlkOiA1LCBsYWJlbDogJ1NwaW5hbCBHYW5nbGlvbicsIG54OiAwLjYxLCBueTogMC41LCBkaXN0YW5jZU1tOiAzMTAsIGtpbmQ6ICdnYW5nbGlvbicgfSxcbiAgeyBpZDogNiwgbGFiZWw6ICdDZXJ2aWNhbCBUcmFjdCcsIG54OiAwLjc2LCBueTogMC41LCBkaXN0YW5jZU1tOiAxNTUsIGtpbmQ6ICdzcGluYWwnIH0sXG4gIHsgaWQ6IDcsIGxhYmVsOiAnQ05TIC8gQkJCJywgbng6IDAuOTEsIG55OiAwLjUsIGRpc3RhbmNlTW06IDAsIGtpbmQ6ICdjbnMnIH0sXG5dO1xuXG5leHBvcnQgaW50ZXJmYWNlIFNlZ21lbnRCbHVlcHJpbnQge1xuICBpZDogbnVtYmVyO1xuICBuYW1lOiBzdHJpbmc7XG4gIGZyb206IG51bWJlcjtcbiAgdG86IG51bWJlcjtcbn1cblxuZXhwb3J0IGNvbnN0IFNFR01FTlRfQkxVRVBSSU5UUzogcmVhZG9ubHkgU2VnbWVudEJsdWVwcmludFtdID0gW1xuICB7IGlkOiAwLCBuYW1lOiAnRG9yc2FsIEVudHJ5IEF4b24nLCBmcm9tOiAwLCB0bzogMSB9LFxuICB7IGlkOiAxLCBuYW1lOiAnRG9yc2FsIE1pZCBBeG9uJywgZnJvbTogMSwgdG86IDIgfSxcbiAgeyBpZDogMiwgbmFtZTogJ0RvcnNhbCBHYW5nbGlvbiBMaW5rJywgZnJvbTogMiwgdG86IDUgfSxcbiAgeyBpZDogMywgbmFtZTogJ1ZlbnRyYWwgRW50cnkgQXhvbicsIGZyb206IDAsIHRvOiAzIH0sXG4gIHsgaWQ6IDQsIG5hbWU6ICdWZW50cmFsIE1pZCBBeG9uJywgZnJvbTogMywgdG86IDQgfSxcbiAgeyBpZDogNSwgbmFtZTogJ1ZlbnRyYWwgR2FuZ2xpb24gTGluaycsIGZyb206IDQsIHRvOiA1IH0sXG4gIHsgaWQ6IDYsIG5hbWU6ICdTcGluYWwgQXNjZW5kaW5nIFRyYWN0JywgZnJvbTogNSwgdG86IDYgfSxcbiAgeyBpZDogNywgbmFtZTogJ0Jsb29kLUJyYWluIEFwcHJvYWNoJywgZnJvbTogNiwgdG86IDcgfSxcbl07XG5cbmV4cG9ydCBmdW5jdGlvbiBjcmVhdGVJbml0aWFsU2VnbWVudHMoKTogQXhvblNlZ21lbnRbXSB7XG4gIHJldHVybiBTRUdNRU5UX0JMVUVQUklOVFMubWFwKChicCkgPT4gKHtcbiAgICBpZDogYnAuaWQsXG4gICAgbmFtZTogYnAubmFtZSxcbiAgICBmcm9tOiBicC5mcm9tLFxuICAgIHRvOiBicC50byxcbiAgICBpZ1RpbWVyOiAwLFxuICAgIGRlYnJpc1RpbWVyOiAwLFxuICAgIGhvdHNwb3RUaW1lcjogMCxcbiAgICBnbGlhbFRpbWVyOiAwLFxuICB9KSk7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBnZXROZXh0U2VnbWVudElkcyhzZWdtZW50SWQ6IG51bWJlcik6IG51bWJlcltdIHtcbiAgY29uc3Qgc2VnID0gU0VHTUVOVF9CTFVFUFJJTlRTW3NlZ21lbnRJZF07XG4gIGlmICghc2VnKSByZXR1cm4gW107XG4gIGNvbnN0IG5leHROb2RlID0gc2VnLnRvO1xuICByZXR1cm4gU0VHTUVOVF9CTFVFUFJJTlRTLmZpbHRlcigocykgPT4gcy5mcm9tID09PSBuZXh0Tm9kZSkubWFwKChzKSA9PiBzLmlkKTtcbn1cblxuZXhwb3J0IGludGVyZmFjZSBQbGF5ZmllbGRSZWN0IHtcbiAgeDogbnVtYmVyO1xuICB5OiBudW1iZXI7XG4gIHdpZHRoOiBudW1iZXI7XG4gIGhlaWdodDogbnVtYmVyO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gY29tcHV0ZVBsYXlmaWVsZFJlY3Qodmlld1dpZHRoOiBudW1iZXIsIHZpZXdIZWlnaHQ6IG51bWJlcik6IFBsYXlmaWVsZFJlY3Qge1xuICBjb25zdCBjb21wYWN0ID0gdmlld0hlaWdodCA8IDQ2MDtcbiAgY29uc3QgdG9wUGFkID0gY29tcGFjdCA/IDc0IDogMTEyO1xuICBjb25zdCBib3R0b21QYWQgPSBjb21wYWN0ID8gNjQgOiAxMDQ7XG4gIGNvbnN0IHNpZGVQYWQgPSBNYXRoLm1heCgxOCwgTWF0aC5taW4oNDgsIHZpZXdXaWR0aCAqIDAuMDM1KSk7XG4gIHJldHVybiB7XG4gICAgeDogc2lkZVBhZCxcbiAgICB5OiB0b3BQYWQsXG4gICAgd2lkdGg6IE1hdGgubWF4KDIwMCwgdmlld1dpZHRoIC0gc2lkZVBhZCAqIDIpLFxuICAgIGhlaWdodDogTWF0aC5tYXgoMTQwLCB2aWV3SGVpZ2h0IC0gdG9wUGFkIC0gYm90dG9tUGFkKSxcbiAgfTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIG5vZGVUb1NjcmVlbihub2RlOiBBeG9uTm9kZSwgcmVjdDogUGxheWZpZWxkUmVjdCk6IHsgeDogbnVtYmVyOyB5OiBudW1iZXIgfSB7XG4gIHJldHVybiB7XG4gICAgeDogcmVjdC54ICsgbm9kZS5ueCAqIHJlY3Qud2lkdGgsXG4gICAgeTogcmVjdC55ICsgbm9kZS5ueSAqIHJlY3QuaGVpZ2h0LFxuICB9O1xufVxuXG5leHBvcnQgZnVuY3Rpb24gc2VnbWVudFBvaW50KFxuICBzZWdtZW50SWQ6IG51bWJlcixcbiAgdDogbnVtYmVyLFxuICByZWN0OiBQbGF5ZmllbGRSZWN0XG4pOiB7IHg6IG51bWJlcjsgeTogbnVtYmVyOyBhbmdsZTogbnVtYmVyIH0ge1xuICBjb25zdCBicCA9IFNFR01FTlRfQkxVRVBSSU5UU1tzZWdtZW50SWRdO1xuICBjb25zdCBhID0gbm9kZVRvU2NyZWVuKEFYT05fTk9ERVNbYnAuZnJvbV0sIHJlY3QpO1xuICBjb25zdCBiID0gbm9kZVRvU2NyZWVuKEFYT05fTk9ERVNbYnAudG9dLCByZWN0KTtcbiAgcmV0dXJuIHtcbiAgICB4OiBhLnggKyAoYi54IC0gYS54KSAqIHQsXG4gICAgeTogYS55ICsgKGIueSAtIGEueSkgKiB0LFxuICAgIGFuZ2xlOiBNYXRoLmF0YW4yKGIueSAtIGEueSwgYi54IC0gYS54KSxcbiAgfTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGRpc3RhbmNlUG9pbnRUb1NlZ21lbnQoXG4gIHB4OiBudW1iZXIsXG4gIHB5OiBudW1iZXIsXG4gIHgxOiBudW1iZXIsXG4gIHkxOiBudW1iZXIsXG4gIHgyOiBudW1iZXIsXG4gIHkyOiBudW1iZXJcbik6IG51bWJlciB7XG4gIGNvbnN0IGR4ID0geDIgLSB4MTtcbiAgY29uc3QgZHkgPSB5MiAtIHkxO1xuICBjb25zdCBsZW5TcSA9IGR4ICogZHggKyBkeSAqIGR5O1xuICBpZiAobGVuU3EgPCAxZS02KSByZXR1cm4gTWF0aC5oeXBvdChweCAtIHgxLCBweSAtIHkxKTtcbiAgY29uc3QgdCA9IE1hdGgubWF4KDAsIE1hdGgubWluKDEsICgocHggLSB4MSkgKiBkeCArIChweSAtIHkxKSAqIGR5KSAvIGxlblNxKSk7XG4gIGNvbnN0IHByb2pYID0geDEgKyB0ICogZHg7XG4gIGNvbnN0IHByb2pZID0geTEgKyB0ICogZHk7XG4gIHJldHVybiBNYXRoLmh5cG90KHB4IC0gcHJvalgsIHB5IC0gcHJvalkpO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gZmluZE5lYXJlc3RTZWdtZW50KFxuICBweDogbnVtYmVyLFxuICBweTogbnVtYmVyLFxuICByZWN0OiBQbGF5ZmllbGRSZWN0LFxuICBtYXhEaXN0UHggPSA0OFxuKTogbnVtYmVyIHwgbnVsbCB7XG4gIGxldCBiZXN0SWQ6IG51bWJlciB8IG51bGwgPSBudWxsO1xuICBsZXQgYmVzdERpc3QgPSBtYXhEaXN0UHg7XG4gIGZvciAoY29uc3QgYnAgb2YgU0VHTUVOVF9CTFVFUFJJTlRTKSB7XG4gICAgY29uc3QgYSA9IG5vZGVUb1NjcmVlbihBWE9OX05PREVTW2JwLmZyb21dLCByZWN0KTtcbiAgICBjb25zdCBiID0gbm9kZVRvU2NyZWVuKEFYT05fTk9ERVNbYnAudG9dLCByZWN0KTtcbiAgICBjb25zdCBkID0gZGlzdGFuY2VQb2ludFRvU2VnbWVudChweCwgcHksIGEueCwgYS55LCBiLngsIGIueSk7XG4gICAgaWYgKGQgPCBiZXN0RGlzdCkge1xuICAgICAgYmVzdERpc3QgPSBkO1xuICAgICAgYmVzdElkID0gYnAuaWQ7XG4gICAgfVxuICB9XG4gIHJldHVybiBiZXN0SWQ7XG59XG4iLCAiaW1wb3J0IHtcbiAgQVhPTl9OT0RFUyxcbiAgTUFYX0FYT05fRElTVEFOQ0VfTU0sXG4gIFNFR01FTlRfQkxVRVBSSU5UUyxcbiAgY3JlYXRlSW5pdGlhbFNlZ21lbnRzLFxuICBnZXROZXh0U2VnbWVudElkcyxcbn0gZnJvbSAnLi9uZXR3b3JrJztcbmltcG9ydCB7XG4gIEF4b25TZWdtZW50LFxuICBGbG9hdGluZ0NhbGxvdXQsXG4gIEdhbWVTY3JlZW4sXG4gIEdhbWVTdGF0ZVNuYXBzaG90LFxuICBTaW1FdmVudE5vdGljZSxcbiAgVHJlYXRtZW50SWQsXG4gIFZpcnVzU3RhdGUsXG59IGZyb20gJy4vdHlwZXMnO1xuXG5leHBvcnQgY29uc3QgVFJFQVRNRU5UX0NPT0xET1dOUzogUmVjb3JkPFRyZWF0bWVudElkLCBudW1iZXI+ID0ge1xuICBpbW11bm9nbG9idWxpbjogNy4wLFxuICB2YWNjaW5lOiAxMS41LFxuICBwcmVjaXNpb246IDUuMCxcbiAgc3VwcHJlc3M6IDEzLjAsXG4gIGdsaWFsOiA4LjUsXG59O1xuXG5leHBvcnQgaW50ZXJmYWNlIFNpbUNhbGxiYWNrcyB7XG4gIG9uU2Z4PzogKFxuICAgIGtleTpcbiAgICAgIHwgJ2NsaWNrJ1xuICAgICAgfCAnZGVwbG95X2lnJ1xuICAgICAgfCAndmFjY2luZSdcbiAgICAgIHwgJ3ByZWNpc2lvbidcbiAgICAgIHwgJ3N1cHByZXNzJ1xuICAgICAgfCAnZ2xpYWwnXG4gICAgICB8ICdkZWJyaXMnXG4gICAgICB8ICdhbGVydCdcbiAgICAgIHwgJ3dpbidcbiAgICAgIHwgJ2xvc2UnXG4gICkgPT4gdm9pZDtcbiAgb25DYWxsb3V0PzogKGNhbGxvdXQ6IEZsb2F0aW5nQ2FsbG91dCkgPT4gdm9pZDtcbiAgb25PdXRjb21lPzogKG91dGNvbWU6ICd3aW4nIHwgJ2JyZWFjaCcgfCAndGlzc3VlJywgc2NvcmU6IG51bWJlcikgPT4gdm9pZDtcbn1cblxuZXhwb3J0IGNsYXNzIEF4b25TaW11bGF0aW9uIHtcbiAgcHVibGljIHNjcmVlbjogR2FtZVNjcmVlbiA9ICd0aXRsZSc7XG4gIHB1YmxpYyBvdXRjb21lOiAnbm9uZScgfCAnd2luJyB8ICdicmVhY2gnIHwgJ3Rpc3N1ZScgPSAnbm9uZSc7XG4gIHB1YmxpYyBzZWdtZW50czogQXhvblNlZ21lbnRbXSA9IGNyZWF0ZUluaXRpYWxTZWdtZW50cygpO1xuICBwdWJsaWMgdmlydXM6IFZpcnVzU3RhdGU7XG5cbiAgcHVibGljIGVsYXBzZWRTZWMgPSAwO1xuICBwdWJsaWMgZGF5ID0gMTtcbiAgcHVibGljIGFkYXB0aXZlSW1tdW5pdHkgPSAwO1xuICBwdWJsaWMgaW1tdW5pdHlUYXJnZXQgPSAwO1xuICBwdWJsaWMgdmFjY2luZURvc2VzID0gMDtcbiAgcHVibGljIHJlYWRvbmx5IG1heFZhY2NpbmVEb3NlcyA9IDQ7XG4gIHB1YmxpYyB0aXNzdWVIZWFsdGggPSAxMDA7XG4gIHB1YmxpYyBzdXBwcmVzc1RpbWVyID0gMDtcbiAgcHVibGljIG92ZXJhY3RpdmVJbW11bml0eSA9IGZhbHNlO1xuICBwdWJsaWMgc2NvcmUgPSAwO1xuXG4gIHB1YmxpYyBzZWxlY3RlZFRyZWF0bWVudDogVHJlYXRtZW50SWQgPSAnaW1tdW5vZ2xvYnVsaW4nO1xuICBwdWJsaWMgY29vbGRvd25zOiBSZWNvcmQ8VHJlYXRtZW50SWQsIG51bWJlcj4gPSB7XG4gICAgaW1tdW5vZ2xvYnVsaW46IDAsXG4gICAgdmFjY2luZTogMCxcbiAgICBwcmVjaXNpb246IDAsXG4gICAgc3VwcHJlc3M6IDAsXG4gICAgZ2xpYWw6IDAsXG4gIH07XG5cbiAgcHVibGljIG5vdGljZTogU2ltRXZlbnROb3RpY2UgPSB7XG4gICAgaWQ6IDEsXG4gICAgdG9uZTogJ2luZm8nLFxuICAgIHRleHQ6ICdTdGVhbHRoIG5ldXJvdHJvcGljIHZpcnVzIGRldGVjdGVkIGluIHBlcmlwaGVyYWwgbmVydmUgYXhvbiBcdTIwMTQgZXZhZGluZyBibG9vZHN0cmVhbSBwYXRyb2xzLicsXG4gIH07XG5cbiAgcHJpdmF0ZSBybmdTdGF0ZSA9IDEzMzc7XG4gIHByaXZhdGUgbmV4dERlYnJpc1RpbWVyID0gOC41O1xuICBwcml2YXRlIG5leHRIb3RzcG90VGltZXIgPSAxMS41O1xuICBwcml2YXRlIGNhbGxvdXRTZXEgPSAxO1xuICBwcml2YXRlIG5vdGljZVNlcSA9IDE7XG4gIHByaXZhdGUgd2FybmVkTmVhckNucyA9IGZhbHNlO1xuICBwcml2YXRlIHdhcm5lZE92ZXJhY3RpdmUgPSBmYWxzZTtcbiAgcHJpdmF0ZSBjYWxsYmFja3M6IFNpbUNhbGxiYWNrcztcblxuICBjb25zdHJ1Y3RvcihjYWxsYmFja3M6IFNpbUNhbGxiYWNrcyA9IHt9KSB7XG4gICAgdGhpcy5jYWxsYmFja3MgPSBjYWxsYmFja3M7XG4gICAgdGhpcy52aXJ1cyA9IHRoaXMuY3JlYXRlSW5pdGlhbFZpcnVzKCk7XG4gIH1cblxuICBwcml2YXRlIGNyZWF0ZUluaXRpYWxWaXJ1cygpOiBWaXJ1c1N0YXRlIHtcbiAgICByZXR1cm4ge1xuICAgICAgc2VnbWVudElkOiAwLFxuICAgICAgdDogMC4wNCxcbiAgICAgIGRpc3RhbmNlTW06IE1BWF9BWE9OX0RJU1RBTkNFX01NLFxuICAgICAgY3VycmVudFNwZWVkTW1QZXJEYXk6IDE2LFxuICAgICAgc2xvd2VkQnlJZzogZmFsc2UsXG4gICAgICBzbG93ZWRCeURlYnJpczogZmFsc2UsXG4gICAgICBpbnRlcmNlcHRlZDogZmFsc2UsXG4gICAgfTtcbiAgfVxuXG4gIHByaXZhdGUgcmFuZCgpOiBudW1iZXIge1xuICAgIHRoaXMucm5nU3RhdGUgPSAodGhpcy5ybmdTdGF0ZSAqIDE2NjQ1MjUgKyAxMDEzOTA0MjIzKSA+Pj4gMDtcbiAgICByZXR1cm4gdGhpcy5ybmdTdGF0ZSAvIDB4ZmZmZmZmZmY7XG4gIH1cblxuICBwdWJsaWMgc3RhcnROZXdSdW4oc2VlZCA9IERhdGUubm93KCkgJiAweGZmZmZmZmYpOiB2b2lkIHtcbiAgICB0aGlzLnJuZ1N0YXRlID0gc2VlZCB8fCAxMzM3O1xuICAgIHRoaXMuc2NyZWVuID0gJ3BsYXlpbmcnO1xuICAgIHRoaXMub3V0Y29tZSA9ICdub25lJztcbiAgICB0aGlzLnNlZ21lbnRzID0gY3JlYXRlSW5pdGlhbFNlZ21lbnRzKCk7XG4gICAgY29uc3Qgc3RhcnRCcmFuY2ggPSB0aGlzLnJhbmQoKSA8IDAuNSA/IDAgOiAzO1xuICAgIHRoaXMudmlydXMgPSB7XG4gICAgICBzZWdtZW50SWQ6IHN0YXJ0QnJhbmNoLFxuICAgICAgdDogMC4wMyxcbiAgICAgIGRpc3RhbmNlTW06IE1BWF9BWE9OX0RJU1RBTkNFX01NLFxuICAgICAgY3VycmVudFNwZWVkTW1QZXJEYXk6IDE2LFxuICAgICAgc2xvd2VkQnlJZzogZmFsc2UsXG4gICAgICBzbG93ZWRCeURlYnJpczogZmFsc2UsXG4gICAgICBpbnRlcmNlcHRlZDogZmFsc2UsXG4gICAgfTtcbiAgICB0aGlzLmVsYXBzZWRTZWMgPSAwO1xuICAgIHRoaXMuZGF5ID0gMTtcbiAgICB0aGlzLmFkYXB0aXZlSW1tdW5pdHkgPSAwO1xuICAgIHRoaXMuaW1tdW5pdHlUYXJnZXQgPSAwO1xuICAgIHRoaXMudmFjY2luZURvc2VzID0gMDtcbiAgICB0aGlzLnRpc3N1ZUhlYWx0aCA9IDEwMDtcbiAgICB0aGlzLnN1cHByZXNzVGltZXIgPSAwO1xuICAgIHRoaXMub3ZlcmFjdGl2ZUltbXVuaXR5ID0gZmFsc2U7XG4gICAgdGhpcy5zY29yZSA9IDA7XG4gICAgdGhpcy5zZWxlY3RlZFRyZWF0bWVudCA9ICdpbW11bm9nbG9idWxpbic7XG4gICAgdGhpcy5jb29sZG93bnMgPSB7XG4gICAgICBpbW11bm9nbG9idWxpbjogMCxcbiAgICAgIHZhY2NpbmU6IDAsXG4gICAgICBwcmVjaXNpb246IDAsXG4gICAgICBzdXBwcmVzczogMCxcbiAgICAgIGdsaWFsOiAwLFxuICAgIH07XG4gICAgdGhpcy5uZXh0RGVicmlzVGltZXIgPSA3LjU7XG4gICAgdGhpcy5uZXh0SG90c3BvdFRpbWVyID0gMTAuNTtcbiAgICB0aGlzLndhcm5lZE5lYXJDbnMgPSBmYWxzZTtcbiAgICB0aGlzLndhcm5lZE92ZXJhY3RpdmUgPSBmYWxzZTtcbiAgICB0aGlzLnB1c2hOb3RpY2UoXG4gICAgICAnVmlydXMgZW50ZXJlZCBwZXJpcGhlcmFsIGF4b24gXHUyMDE0IHN0YW5kYXJkIGJsb29kc3RyZWFtIHBhdHJvbHMgY2Fubm90IHJlYWNoIGl0LiBTdGFydCBWYWNjaW5lIEJvb3N0ZXJzICYgZGVwbG95IEltbXVub2dsb2J1bGluIScsXG4gICAgICAnaW5mbydcbiAgICApO1xuICB9XG5cbiAgcHVibGljIHBhdXNlKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnKSB7XG4gICAgICB0aGlzLnNjcmVlbiA9ICdwYXVzZWQnO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyByZXN1bWUoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuID09PSAncGF1c2VkJykge1xuICAgICAgdGhpcy5zY3JlZW4gPSAncGxheWluZyc7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHNlbGVjdFRyZWF0bWVudChpZDogVHJlYXRtZW50SWQpOiB2b2lkIHtcbiAgICB0aGlzLnNlbGVjdGVkVHJlYXRtZW50ID0gaWQ7XG4gICAgdGhpcy5jYWxsYmFja3Mub25TZng/LignY2xpY2snKTtcbiAgfVxuXG4gIHB1YmxpYyBpc0dsb2JhbFRyZWF0bWVudChpZDogVHJlYXRtZW50SWQpOiBib29sZWFuIHtcbiAgICByZXR1cm4gaWQgPT09ICd2YWNjaW5lJyB8fCBpZCA9PT0gJ3N1cHByZXNzJztcbiAgfVxuXG4gIHB1YmxpYyBkZXBsb3lUcmVhdG1lbnQoaWQ6IFRyZWF0bWVudElkLCBzZWdtZW50SWQ/OiBudW1iZXIpOiBib29sZWFuIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuIGZhbHNlO1xuICAgIGlmICh0aGlzLmNvb2xkb3duc1tpZF0gPiAwLjAxKSB7XG4gICAgICB0aGlzLnB1c2hOb3RpY2UoYCR7dGhpcy5sYWJlbEZvcihpZCl9IHJlY2hhcmdpbmcgKCR7TWF0aC5jZWlsKHRoaXMuY29vbGRvd25zW2lkXSl9cykuYCwgJ3dhcm4nKTtcbiAgICAgIHJldHVybiBmYWxzZTtcbiAgICB9XG5cbiAgICBpZiAoaWQgPT09ICd2YWNjaW5lJykge1xuICAgICAgdGhpcy52YWNjaW5lRG9zZXMgKz0gMTtcbiAgICAgIGNvbnN0IGdhaW4gPSAyNztcbiAgICAgIHRoaXMuaW1tdW5pdHlUYXJnZXQgPSBNYXRoLm1pbigxMDAsIHRoaXMuaW1tdW5pdHlUYXJnZXQgKyBnYWluKTtcbiAgICAgIHRoaXMuY29vbGRvd25zLnZhY2NpbmUgPSBUUkVBVE1FTlRfQ09PTERPV05TLnZhY2NpbmU7XG4gICAgICB0aGlzLmNhbGxiYWNrcy5vblNmeD8uKCd2YWNjaW5lJyk7XG4gICAgICB0aGlzLmVtaXRDYWxsb3V0KFxuICAgICAgICB0aGlzLnZpcnVzLnNlZ21lbnRJZCxcbiAgICAgICAgYFZBQ0NJTkUgRE9TRSAke01hdGgubWluKHRoaXMudmFjY2luZURvc2VzLCB0aGlzLm1heFZhY2NpbmVEb3Nlcyl9YCxcbiAgICAgICAgJyNmZmQxNjYnXG4gICAgICApO1xuICAgICAgY29uc3Qgc3RhZ2VOb3RlcyA9IFtcbiAgICAgICAgJ0Rvc2UgMSBhZG1pbmlzdGVyZWQgXHUyMDE0IGFudGlnZW4gcHJlc2VudGF0aW9uIHByaW1pbmcgbmFpdmUgQi1jZWxscy4nLFxuICAgICAgICAnRG9zZSAyIGFkbWluaXN0ZXJlZCBcdTIwMTQgY2xvbmFsIGV4cGFuc2lvbiBhY2NlbGVyYXRpbmcgYWRhcHRpdmUgaW1tdW5pdHkuJyxcbiAgICAgICAgJ0Rvc2UgMyBhZG1pbmlzdGVyZWQgXHUyMDE0IGhpZ2gtYWZmaW5pdHkgbmV1dHJhbGl6aW5nIGFudGlib2RpZXMgbWF0dXJpbmcuJyxcbiAgICAgICAgJ0ZpbmFsIEJvb3N0ZXIgYWRtaW5pc3RlcmVkIFx1MjAxNCBmdWxsIHNlcm9jb252ZXJzaW9uIGFwcHJvYWNoaW5nIDEwMCUhJyxcbiAgICAgIF07XG4gICAgICBjb25zdCBtc2cgPVxuICAgICAgICBzdGFnZU5vdGVzW01hdGgubWluKHRoaXMudmFjY2luZURvc2VzIC0gMSwgc3RhZ2VOb3Rlcy5sZW5ndGggLSAxKV0gfHxcbiAgICAgICAgJ1N1cHBsZW1lbnRhbCBib29zdGVyIGFjdGl2ZSBcdTIwMTQgYWNjZWxlcmF0aW5nIGFkYXB0aXZlIGltbXVuaXR5Lic7XG4gICAgICB0aGlzLnB1c2hOb3RpY2UobXNnLCAnZ29vZCcpO1xuICAgICAgcmV0dXJuIHRydWU7XG4gICAgfVxuXG4gICAgaWYgKGlkID09PSAnc3VwcHJlc3MnKSB7XG4gICAgICB0aGlzLnN1cHByZXNzVGltZXIgPSA2LjA7XG4gICAgICB0aGlzLm92ZXJhY3RpdmVJbW11bml0eSA9IGZhbHNlO1xuICAgICAgdGhpcy5jb29sZG93bnMuc3VwcHJlc3MgPSBUUkVBVE1FTlRfQ09PTERPV05TLnN1cHByZXNzO1xuICAgICAgdGhpcy5jYWxsYmFja3Mub25TZng/Lignc3VwcHJlc3MnKTtcbiAgICAgIHRoaXMuZW1pdENhbGxvdXQoNSwgJ0lNTVVORSBTVVBQUkVTU0VEICg2cyknLCAnI2IzODhmZicpO1xuICAgICAgdGhpcy5wdXNoTm90aWNlKFxuICAgICAgICAnVGVtcG9yYXJ5IEltbXVuZSBTdXBwcmVzc2lvbiBhY3RpdmUgKDZzKSBcdTIwMTQgbmVydmUgdGlzc3VlIHByb3RlY3RlZCwgYWRhcHRpdmUgcmFtcCBwYXVzZWQuJyxcbiAgICAgICAgJ2luZm8nXG4gICAgICApO1xuICAgICAgcmV0dXJuIHRydWU7XG4gICAgfVxuXG4gICAgaWYgKHNlZ21lbnRJZCA9PT0gdW5kZWZpbmVkIHx8IHNlZ21lbnRJZCA8IDAgfHwgc2VnbWVudElkID49IHRoaXMuc2VnbWVudHMubGVuZ3RoKSB7XG4gICAgICByZXR1cm4gZmFsc2U7XG4gICAgfVxuICAgIGNvbnN0IHNlZyA9IHRoaXMuc2VnbWVudHNbc2VnbWVudElkXTtcblxuICAgIGlmIChpZCA9PT0gJ2ltbXVub2dsb2J1bGluJykge1xuICAgICAgY29uc3QgamFtbWVkID0gc2VnLmRlYnJpc1RpbWVyID4gMDtcbiAgICAgIHNlZy5pZ1RpbWVyID0gamFtbWVkID8gNy41IDogMTAuMDtcbiAgICAgIHRoaXMuY29vbGRvd25zLmltbXVub2dsb2J1bGluID0gVFJFQVRNRU5UX0NPT0xET1dOUy5pbW11bm9nbG9idWxpbjtcbiAgICAgIHRoaXMuY2FsbGJhY2tzLm9uU2Z4Py4oJ2RlcGxveV9pZycpO1xuXG4gICAgICBpZiAodGhpcy52aXJ1cy5zZWdtZW50SWQgPT09IHNlZy5pZCkge1xuICAgICAgICBjb25zdCBwdXNoYmFjayA9IGphbW1lZCA/IDAuMDQgOiAwLjA5O1xuICAgICAgICB0aGlzLnZpcnVzLnQgPSBNYXRoLm1heCgwLjAyLCB0aGlzLnZpcnVzLnQgLSBwdXNoYmFjayk7XG4gICAgICAgIHRoaXMuZW1pdENhbGxvdXQoXG4gICAgICAgICAgc2VnLmlkLFxuICAgICAgICAgIGphbW1lZCA/ICdJRyBTTE9XRUQgQlkgREVCUklTJyA6ICdWSVJVUyBCT1VORCAmIFNMT1dFRCEnLFxuICAgICAgICAgICcjMzhlOGZmJ1xuICAgICAgICApO1xuICAgICAgICB0aGlzLnB1c2hOb3RpY2UoXG4gICAgICAgICAgamFtbWVkXG4gICAgICAgICAgICA/IGBJbW11bm9nbG9idWxpbiBkZXBsb3llZCBvbiAke3NlZy5uYW1lfSwgYnV0IGNlbGx1bGFyIGRlYnJpcyBpcyBzbG93aW5nIGFudGlib2R5IGJpbmRpbmchYFxuICAgICAgICAgICAgOiBgSW1tdW5vZ2xvYnVsaW4gYm91bmQgdG8gdmlydXMgb24gJHtzZWcubmFtZX0gXHUyMDE0IHJldHJvZ3JhZGUgdHJhbnNwb3J0IHNsb3dlZCBieSA2OCUhYCxcbiAgICAgICAgICBqYW1tZWQgPyAnd2FybicgOiAnZ29vZCdcbiAgICAgICAgKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMuZW1pdENhbGxvdXQoc2VnLmlkLCAnSUcgSU5URVJDRVBUIFpPTkUnLCAnIzM4ZThmZicpO1xuICAgICAgICB0aGlzLnB1c2hOb3RpY2UoYEltbXVub2dsb2J1bGluIGRlcGxveWVkIGFsb25nICR7c2VnLm5hbWV9LmAsICdpbmZvJyk7XG4gICAgICB9XG4gICAgICByZXR1cm4gdHJ1ZTtcbiAgICB9XG5cbiAgICBpZiAoaWQgPT09ICdwcmVjaXNpb24nKSB7XG4gICAgICBpZiAoc2VnLmhvdHNwb3RUaW1lciA8PSAwICYmIHNlZy5kZWJyaXNUaW1lciA8PSAwKSB7XG4gICAgICAgIHRoaXMucHVzaE5vdGljZShcbiAgICAgICAgICBgTm8gaW5mbGFtbWF0aW9uIGhvdHNwb3Qgb3IgY2VsbHVsYXIgZGVicmlzIG9uICR7c2VnLm5hbWV9IHRvIGNsZWFyLmAsXG4gICAgICAgICAgJ3dhcm4nXG4gICAgICAgICk7XG4gICAgICAgIHJldHVybiBmYWxzZTtcbiAgICAgIH1cbiAgICAgIGNvbnN0IGhhZEhvdHNwb3QgPSBzZWcuaG90c3BvdFRpbWVyID4gMDtcbiAgICAgIGNvbnN0IGhhZERlYnJpcyA9IHNlZy5kZWJyaXNUaW1lciA+IDA7XG4gICAgICBzZWcuaG90c3BvdFRpbWVyID0gMDtcbiAgICAgIHNlZy5kZWJyaXNUaW1lciA9IDA7XG4gICAgICBpZiAoaGFkSG90c3BvdCkge1xuICAgICAgICB0aGlzLnRpc3N1ZUhlYWx0aCA9IE1hdGgubWluKDEwMCwgdGhpcy50aXNzdWVIZWFsdGggKyA2KTtcbiAgICAgIH1cbiAgICAgIHRoaXMuY29vbGRvd25zLnByZWNpc2lvbiA9IFRSRUFUTUVOVF9DT09MRE9XTlMucHJlY2lzaW9uO1xuICAgICAgdGhpcy5jYWxsYmFja3Mub25TZng/LigncHJlY2lzaW9uJyk7XG4gICAgICBjb25zdCBsYWJlbCA9XG4gICAgICAgIGhhZEhvdHNwb3QgJiYgaGFkRGVicmlzXG4gICAgICAgICAgPyAnSE9UU1BPVCAmIEpBTSBDTEVBUkVEJ1xuICAgICAgICAgIDogaGFkSG90c3BvdFxuICAgICAgICAgICAgPyAnSE9UU1BPVCBDTEVBUkVEICgrNiUpJ1xuICAgICAgICAgICAgOiAnREVCUklTIEpBTSBDTEVBUkVEJztcbiAgICAgIHRoaXMuZW1pdENhbGxvdXQoc2VnLmlkLCBsYWJlbCwgJyNmZjlmOTYnKTtcbiAgICAgIHRoaXMucHVzaE5vdGljZShgUHJlY2lzaW9uIHRyZWF0bWVudCBjbGVhcmVkICR7c2VnLm5hbWV9LmAsICdnb29kJyk7XG4gICAgICByZXR1cm4gdHJ1ZTtcbiAgICB9XG5cbiAgICBpZiAoaWQgPT09ICdnbGlhbCcpIHtcbiAgICAgIHNlZy5nbGlhbFRpbWVyID0gMTYuMDtcbiAgICAgIHRoaXMuY29vbGRvd25zLmdsaWFsID0gVFJFQVRNRU5UX0NPT0xET1dOUy5nbGlhbDtcbiAgICAgIHRoaXMuY2FsbGJhY2tzLm9uU2Z4Py4oJ2dsaWFsJyk7XG4gICAgICB0aGlzLmVtaXRDYWxsb3V0KHNlZy5pZCwgJ0dMSUFMIFNISUVMRCAoMTZzKScsICcjMmVlNmE2Jyk7XG4gICAgICB0aGlzLnB1c2hOb3RpY2UoXG4gICAgICAgIGBHbGlhbCBteWVsaW4gY29hdGluZyB3cmFwcGVkIGFyb3VuZCAke3NlZy5uYW1lfSBcdTIwMTQgc2hpZWxkaW5nIG5lcnZlIHRpc3N1ZSBmcm9tIGluZmxhbW1hdGlvbiAmIGRlYnJpcy5gLFxuICAgICAgICAnZ29vZCdcbiAgICAgICk7XG4gICAgICByZXR1cm4gdHJ1ZTtcbiAgICB9XG5cbiAgICByZXR1cm4gZmFsc2U7XG4gIH1cblxuICBwdWJsaWMgc3RlcChkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgZHQgPD0gMCkgcmV0dXJuO1xuXG4gICAgY29uc3QgY2xhbXBlZER0ID0gTWF0aC5taW4oZHQsIDAuMSk7XG4gICAgdGhpcy5lbGFwc2VkU2VjICs9IGNsYW1wZWREdDtcbiAgICAvLyAxIHNpbXVsYXRlZCBjbGluaWNhbCBkYXkgZXZlcnkgMi4wIHJlYWwgc2Vjb25kc1xuICAgIHRoaXMuZGF5ID0gMSArIE1hdGguZmxvb3IodGhpcy5lbGFwc2VkU2VjIC8gMi4wKTtcblxuICAgIC8vIDEuIFRpY2sgY29vbGRvd25zIGFuZCBnbG9iYWwgc3VwcHJlc3Npb25cbiAgICBmb3IgKGNvbnN0IGsgb2YgT2JqZWN0LmtleXModGhpcy5jb29sZG93bnMpIGFzIFRyZWF0bWVudElkW10pIHtcbiAgICAgIGlmICh0aGlzLmNvb2xkb3duc1trXSA+IDApIHtcbiAgICAgICAgdGhpcy5jb29sZG93bnNba10gPSBNYXRoLm1heCgwLCB0aGlzLmNvb2xkb3duc1trXSAtIGNsYW1wZWREdCk7XG4gICAgICB9XG4gICAgfVxuICAgIGlmICh0aGlzLnN1cHByZXNzVGltZXIgPiAwKSB7XG4gICAgICB0aGlzLnN1cHByZXNzVGltZXIgPSBNYXRoLm1heCgwLCB0aGlzLnN1cHByZXNzVGltZXIgLSBjbGFtcGVkRHQpO1xuICAgIH1cblxuICAgIC8vIDIuIFRpY2sgc2VnbWVudCB0aW1lcnMgJiBjb21wdXRlIGhvdHNwb3QgdGlzc3VlIGRyYWluXG4gICAgbGV0IGFjdGl2ZUhvdHNwb3RzID0gMDtcbiAgICBsZXQgdG90YWxEcmFpblBlclNlYyA9IDA7XG5cbiAgICBmb3IgKGNvbnN0IHNlZyBvZiB0aGlzLnNlZ21lbnRzKSB7XG4gICAgICBpZiAoc2VnLmlnVGltZXIgPiAwKSBzZWcuaWdUaW1lciA9IE1hdGgubWF4KDAsIHNlZy5pZ1RpbWVyIC0gY2xhbXBlZER0KTtcbiAgICAgIGlmIChzZWcuZGVicmlzVGltZXIgPiAwKSBzZWcuZGVicmlzVGltZXIgPSBNYXRoLm1heCgwLCBzZWcuZGVicmlzVGltZXIgLSBjbGFtcGVkRHQpO1xuICAgICAgaWYgKHNlZy5nbGlhbFRpbWVyID4gMCkgc2VnLmdsaWFsVGltZXIgPSBNYXRoLm1heCgwLCBzZWcuZ2xpYWxUaW1lciAtIGNsYW1wZWREdCk7XG5cbiAgICAgIGlmIChzZWcuaG90c3BvdFRpbWVyID4gMCkge1xuICAgICAgICBjb25zdCBjb29sUmF0ZSA9IHRoaXMuc3VwcHJlc3NUaW1lciA+IDAgPyAyLjUgOiAxLjA7XG4gICAgICAgIHNlZy5ob3RzcG90VGltZXIgPSBNYXRoLm1heCgwLCBzZWcuaG90c3BvdFRpbWVyIC0gY2xhbXBlZER0ICogY29vbFJhdGUpO1xuICAgICAgICBpZiAoc2VnLmhvdHNwb3RUaW1lciA+IDApIHtcbiAgICAgICAgICBhY3RpdmVIb3RzcG90cyArPSAxO1xuICAgICAgICAgIGNvbnN0IGJhc2VEcmFpbiA9IHNlZy5nbGlhbFRpbWVyID4gMCA/IDAuNTUgOiAyLjE1O1xuICAgICAgICAgIHRvdGFsRHJhaW5QZXJTZWMgKz0gYmFzZURyYWluO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gMy4gT3ZlcmFjdGl2ZSBpbW11bml0eSBkZXRlY3Rpb25cbiAgICBpZiAodGhpcy5zdXBwcmVzc1RpbWVyID4gMCkge1xuICAgICAgdGhpcy5vdmVyYWN0aXZlSW1tdW5pdHkgPSBmYWxzZTtcbiAgICAgIHRvdGFsRHJhaW5QZXJTZWMgPSAwO1xuICAgIH0gZWxzZSB7XG4gICAgICBjb25zdCBzdXJnZSA9IHRoaXMuYWRhcHRpdmVJbW11bml0eSA+PSA1MiAmJiBhY3RpdmVIb3RzcG90cyA+PSAyO1xuICAgICAgdGhpcy5vdmVyYWN0aXZlSW1tdW5pdHkgPSBzdXJnZTtcbiAgICAgIGlmIChzdXJnZSkge1xuICAgICAgICB0b3RhbERyYWluUGVyU2VjICo9IDEuNjU7XG4gICAgICAgIGlmICghdGhpcy53YXJuZWRPdmVyYWN0aXZlKSB7XG4gICAgICAgICAgdGhpcy53YXJuZWRPdmVyYWN0aXZlID0gdHJ1ZTtcbiAgICAgICAgICB0aGlzLmNhbGxiYWNrcy5vblNmeD8uKCdhbGVydCcpO1xuICAgICAgICAgIHRoaXMucHVzaE5vdGljZShcbiAgICAgICAgICAgICdPVkVSQUNUSVZFIElNTVVOSVRZIFNQSUtFISBVc2UgSW1tdW5lIFN1cHByZXNzaW9uIFs0XSBvciBQcmVjaXNpb24gQ2xlYXIgWzNdIHRvIHByb3RlY3QgbmVydmUgdGlzc3VlIScsXG4gICAgICAgICAgICAnZGFuZ2VyJ1xuICAgICAgICAgICk7XG4gICAgICAgIH1cbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMud2FybmVkT3ZlcmFjdGl2ZSA9IGZhbHNlO1xuICAgICAgfVxuICAgIH1cblxuICAgIGlmICh0b3RhbERyYWluUGVyU2VjID4gMCkge1xuICAgICAgdGhpcy50aXNzdWVIZWFsdGggPSBNYXRoLm1heCgwLCB0aGlzLnRpc3N1ZUhlYWx0aCAtIHRvdGFsRHJhaW5QZXJTZWMgKiBjbGFtcGVkRHQpO1xuICAgICAgaWYgKHRoaXMudGlzc3VlSGVhbHRoIDw9IDApIHtcbiAgICAgICAgdGhpcy5maW5pc2hSdW4oJ3Rpc3N1ZScpO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gNC4gUmFtcCBBZGFwdGl2ZSBJbW11bml0eSAocGF1c2VkIGR1cmluZyBJbW11bmUgU3VwcHJlc3Npb24pXG4gICAgaWYgKHRoaXMuc3VwcHJlc3NUaW1lciA8PSAwICYmIHRoaXMuYWRhcHRpdmVJbW11bml0eSA8IHRoaXMuaW1tdW5pdHlUYXJnZXQpIHtcbiAgICAgIGNvbnN0IHJhbXBQZXJTZWMgPSA0LjQ7XG4gICAgICB0aGlzLmFkYXB0aXZlSW1tdW5pdHkgPSBNYXRoLm1pbihcbiAgICAgICAgdGhpcy5pbW11bml0eVRhcmdldCxcbiAgICAgICAgdGhpcy5hZGFwdGl2ZUltbXVuaXR5ICsgcmFtcFBlclNlYyAqIGNsYW1wZWREdFxuICAgICAgKTtcbiAgICB9XG5cbiAgICBpZiAodGhpcy5hZGFwdGl2ZUltbXVuaXR5ID49IDEwMCkge1xuICAgICAgdGhpcy52aXJ1cy5pbnRlcmNlcHRlZCA9IHRydWU7XG4gICAgICB0aGlzLmZpbmlzaFJ1bignd2luJyk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgLy8gNS4gRHluYW1pYyBldmVudHM6IENlbGx1bGFyIERlYnJpcyAmIEluZmxhbW1hdGlvbiBIb3RzcG90c1xuICAgIHRoaXMubmV4dERlYnJpc1RpbWVyIC09IGNsYW1wZWREdDtcbiAgICBpZiAodGhpcy5uZXh0RGVicmlzVGltZXIgPD0gMCkge1xuICAgICAgdGhpcy5zcGF3bkRlYnJpc0V2ZW50KCk7XG4gICAgICB0aGlzLm5leHREZWJyaXNUaW1lciA9IDEyLjUgKyB0aGlzLnJhbmQoKSAqIDUuMDtcbiAgICB9XG5cbiAgICB0aGlzLm5leHRIb3RzcG90VGltZXIgLT0gY2xhbXBlZER0O1xuICAgIGlmICh0aGlzLm5leHRIb3RzcG90VGltZXIgPD0gMCkge1xuICAgICAgdGhpcy5zcGF3bkhvdHNwb3RFdmVudCgpO1xuICAgICAgY29uc3QgYWNjZWwgPSB0aGlzLmFkYXB0aXZlSW1tdW5pdHkgPj0gNDUgPyAwLjc4IDogMS4wO1xuICAgICAgdGhpcy5uZXh0SG90c3BvdFRpbWVyID0gKDEwLjUgKyB0aGlzLnJhbmQoKSAqIDQuNSkgKiBhY2NlbDtcbiAgICB9XG5cbiAgICAvLyA2LiBBZHZhbmNlIFZpcnVzIGFsb25nIGN1cnJlbnQgYXhvbiBzZWdtZW50XG4gICAgY29uc3QgY3VyU2VnID0gdGhpcy5zZWdtZW50c1t0aGlzLnZpcnVzLnNlZ21lbnRJZF07XG4gICAgY29uc3QgYnAgPSBTRUdNRU5UX0JMVUVQUklOVFNbY3VyU2VnLmlkXTtcbiAgICBjb25zdCBmcm9tTm9kZSA9IEFYT05fTk9ERVNbYnAuZnJvbV07XG4gICAgY29uc3QgdG9Ob2RlID0gQVhPTl9OT0RFU1ticC50b107XG4gICAgY29uc3Qgc2VnTGVuZ3RoTW0gPSBNYXRoLm1heCgxLCBmcm9tTm9kZS5kaXN0YW5jZU1tIC0gdG9Ob2RlLmRpc3RhbmNlTW0pO1xuXG4gICAgY29uc3QgaXNTcGluYWwgPSBjdXJTZWcuaWQgPj0gNjtcbiAgICBsZXQgc3BlZWRNbVBlckRheSA9IGlzU3BpbmFsID8gMjEuMCA6IDE2LjA7XG4gICAgY29uc3QgaGFzSWcgPSBjdXJTZWcuaWdUaW1lciA+IDA7XG4gICAgY29uc3QgaGFzRGVicmlzID0gY3VyU2VnLmRlYnJpc1RpbWVyID4gMDtcblxuICAgIGlmIChoYXNJZyAmJiBoYXNEZWJyaXMpIHtcbiAgICAgIC8vIERlYnJpcyBzbG93cyBib3RoIHZpcnVzIEFORCBpbmNvbWluZyBpbW11bm9nbG9idWxpbiBlZmZpY2FjeVxuICAgICAgc3BlZWRNbVBlckRheSAqPSAwLjQ2O1xuICAgIH0gZWxzZSBpZiAoaGFzSWcpIHtcbiAgICAgIHNwZWVkTW1QZXJEYXkgKj0gMC4zMjtcbiAgICB9IGVsc2UgaWYgKGhhc0RlYnJpcykge1xuICAgICAgc3BlZWRNbVBlckRheSAqPSAwLjQyO1xuICAgIH1cblxuICAgIHRoaXMudmlydXMuY3VycmVudFNwZWVkTW1QZXJEYXkgPSBzcGVlZE1tUGVyRGF5O1xuICAgIHRoaXMudmlydXMuc2xvd2VkQnlJZyA9IGhhc0lnO1xuICAgIHRoaXMudmlydXMuc2xvd2VkQnlEZWJyaXMgPSBoYXNEZWJyaXM7XG5cbiAgICAvLyAyLjAgcmVhbCBzZWNvbmRzID0gMSBzaW11bGF0ZWQgZGF5XG4gICAgY29uc3QgbW1Nb3ZlZCA9IChzcGVlZE1tUGVyRGF5IC8gMi4wKSAqIGNsYW1wZWREdDtcbiAgICB0aGlzLnZpcnVzLnQgKz0gbW1Nb3ZlZCAvIHNlZ0xlbmd0aE1tO1xuXG4gICAgaWYgKHRoaXMudmlydXMudCA+PSAxLjApIHtcbiAgICAgIGNvbnN0IG5leHRJZHMgPSBnZXROZXh0U2VnbWVudElkcyhjdXJTZWcuaWQpO1xuICAgICAgaWYgKG5leHRJZHMubGVuZ3RoID09PSAwKSB7XG4gICAgICAgIHRoaXMudmlydXMudCA9IDEuMDtcbiAgICAgICAgdGhpcy52aXJ1cy5kaXN0YW5jZU1tID0gMDtcbiAgICAgICAgdGhpcy5maW5pc2hSdW4oJ2JyZWFjaCcpO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICAvLyBNb3ZlIGludG8gbmV4dCBzZWdtZW50IGFsb25nIGhpZ2h3YXlcbiAgICAgIGNvbnN0IG5leHRTZWdJZCA9IG5leHRJZHNbMF07XG4gICAgICB0aGlzLnZpcnVzLnNlZ21lbnRJZCA9IG5leHRTZWdJZDtcbiAgICAgIHRoaXMudmlydXMudCA9IDAuMDE7XG4gICAgfVxuXG4gICAgLy8gUmVjb21wdXRlIGV4YWN0IGFuYXRvbWljYWwgZGlzdGFuY2UgdG8gQ05TXG4gICAgY29uc3QgdlNlZyA9IFNFR01FTlRfQkxVRVBSSU5UU1t0aGlzLnZpcnVzLnNlZ21lbnRJZF07XG4gICAgY29uc3QgdkZyb20gPSBBWE9OX05PREVTW3ZTZWcuZnJvbV07XG4gICAgY29uc3QgdlRvID0gQVhPTl9OT0RFU1t2U2VnLnRvXTtcbiAgICB0aGlzLnZpcnVzLmRpc3RhbmNlTW0gPSBNYXRoLm1heChcbiAgICAgIDAsXG4gICAgICB2RnJvbS5kaXN0YW5jZU1tIC0gKHZGcm9tLmRpc3RhbmNlTW0gLSB2VG8uZGlzdGFuY2VNbSkgKiB0aGlzLnZpcnVzLnRcbiAgICApO1xuXG4gICAgaWYgKCF0aGlzLndhcm5lZE5lYXJDbnMgJiYgdGhpcy52aXJ1cy5kaXN0YW5jZU1tIDw9IDI0MCkge1xuICAgICAgdGhpcy53YXJuZWROZWFyQ25zID0gdHJ1ZTtcbiAgICAgIHRoaXMuY2FsbGJhY2tzLm9uU2Z4Py4oJ2FsZXJ0Jyk7XG4gICAgICB0aGlzLnB1c2hOb3RpY2UoXG4gICAgICAgICdDUklUSUNBTDogVmlydXMgZW50ZXJpbmcgQ2VydmljYWwgU3BpbmFsIFRyYWN0IFx1MjAxNCBCbG9vZC1CcmFpbiBCYXJyaWVyIGJyZWFjaCBpbW1pbmVudCEnLFxuICAgICAgICAnZGFuZ2VyJ1xuICAgICAgKTtcbiAgICB9XG5cbiAgICAvLyBMaXZlIHNjb3JlIHByZXZpZXdcbiAgICB0aGlzLnNjb3JlID0gTWF0aC5yb3VuZChcbiAgICAgIHRoaXMuYWRhcHRpdmVJbW11bml0eSAqIDEwICsgdGhpcy50aXNzdWVIZWFsdGggKiA0ICsgdGhpcy52aXJ1cy5kaXN0YW5jZU1tICogMC41XG4gICAgKTtcbiAgfVxuXG4gIHByaXZhdGUgc3Bhd25EZWJyaXNFdmVudCgpOiB2b2lkIHtcbiAgICAvLyBQcmVmZXIgdW5zaGllbGRlZCBzZWdtZW50cyB3aXRob3V0IGRlYnJpcywgd2VpZ2h0ZWQgdG93YXJkIHRoZSBhY3RpdmUgcGF0aFxuICAgIGNvbnN0IGNhbmRpZGF0ZXMgPSB0aGlzLnNlZ21lbnRzLmZpbHRlcigocykgPT4gcy5kZWJyaXNUaW1lciA8PSAwICYmIHMuZ2xpYWxUaW1lciA8PSAwKTtcbiAgICBpZiAoY2FuZGlkYXRlcy5sZW5ndGggPT09IDApIHJldHVybjtcblxuICAgIGNvbnN0IHByZWZlcnJlZCA9IGNhbmRpZGF0ZXMuZmlsdGVyKFxuICAgICAgKHMpID0+IHMuaWQgPT09IHRoaXMudmlydXMuc2VnbWVudElkIHx8IHMuaWQgPj0gNSB8fCBnZXROZXh0U2VnbWVudElkcyh0aGlzLnZpcnVzLnNlZ21lbnRJZCkuaW5jbHVkZXMocy5pZClcbiAgICApO1xuICAgIGNvbnN0IHBvb2wgPSBwcmVmZXJyZWQubGVuZ3RoID4gMCAmJiB0aGlzLnJhbmQoKSA8IDAuNzIgPyBwcmVmZXJyZWQgOiBjYW5kaWRhdGVzO1xuICAgIGNvbnN0IGNob3NlbiA9IHBvb2xbTWF0aC5mbG9vcih0aGlzLnJhbmQoKSAqIHBvb2wubGVuZ3RoKV07XG5cbiAgICBjaG9zZW4uZGVicmlzVGltZXIgPSAxNC4wO1xuICAgIHRoaXMuY2FsbGJhY2tzLm9uU2Z4Py4oJ2RlYnJpcycpO1xuICAgIHRoaXMuZW1pdENhbGxvdXQoY2hvc2VuLmlkLCAnQ0VMTFVMQVIgREVCUklTIEpBTScsICcjZmY5ZjQzJyk7XG4gICAgdGhpcy5wdXNoTm90aWNlKFxuICAgICAgYENlbGx1bGFyIGRlYnJpcyBqYW0gb24gJHtjaG9zZW4ubmFtZX0gXHUyMDE0IHNsb3dpbmcgYm90aCB2aXJhbCB0cmFuc3BvcnQgYW5kIGxvY2FsIGFudGlib2R5IGRlbGl2ZXJ5LmAsXG4gICAgICAnd2FybidcbiAgICApO1xuICB9XG5cbiAgcHJpdmF0ZSBzcGF3bkhvdHNwb3RFdmVudCgpOiB2b2lkIHtcbiAgICBjb25zdCBjYW5kaWRhdGVzID0gdGhpcy5zZWdtZW50cy5maWx0ZXIoKHMpID0+IHMuaG90c3BvdFRpbWVyIDw9IDAgJiYgcy5nbGlhbFRpbWVyIDw9IDApO1xuICAgIGlmIChjYW5kaWRhdGVzLmxlbmd0aCA9PT0gMCkgcmV0dXJuO1xuXG4gICAgLy8gSG90c3BvdHMgdGVuZCB0byBhcHBlYXIgbmVhciBhY3RpdmUgaW1tdW5lIGFjdGl2aXR5IG9yIHNwaW5hbCBwYXRod2F5c1xuICAgIGNvbnN0IGlnQWN0aXZlID0gY2FuZGlkYXRlcy5maWx0ZXIoKHMpID0+IHMuaWdUaW1lciA+IDAgfHwgcy5pZCA9PT0gdGhpcy52aXJ1cy5zZWdtZW50SWQpO1xuICAgIGNvbnN0IHBvb2wgPSBpZ0FjdGl2ZS5sZW5ndGggPiAwICYmIHRoaXMucmFuZCgpIDwgMC42NSA/IGlnQWN0aXZlIDogY2FuZGlkYXRlcztcbiAgICBjb25zdCBjaG9zZW4gPSBwb29sW01hdGguZmxvb3IodGhpcy5yYW5kKCkgKiBwb29sLmxlbmd0aCldO1xuXG4gICAgY2hvc2VuLmhvdHNwb3RUaW1lciA9IDE4LjA7XG4gICAgdGhpcy5jYWxsYmFja3Mub25TZng/LignYWxlcnQnKTtcbiAgICB0aGlzLmVtaXRDYWxsb3V0KGNob3Nlbi5pZCwgJ0lORkxBTU1BVElPTiBIT1RTUE9UJywgJyNmZjQ3NmYnKTtcbiAgICB0aGlzLnB1c2hOb3RpY2UoXG4gICAgICBgSW5mbGFtbWF0aW9uIGhvdHNwb3QgZmxhcmVkIG9uICR7Y2hvc2VuLm5hbWV9IFx1MjAxNCBjbGVhciB3aXRoIFByZWNpc2lvbiBDbGVhciBbM10gb3Igc2hpZWxkIHdpdGggR2xpYWwgQ29hdGluZyBbNV0hYCxcbiAgICAgICd3YXJuJ1xuICAgICk7XG4gIH1cblxuICBwcml2YXRlIGZpbmlzaFJ1bihyZXN1bHQ6ICd3aW4nIHwgJ2JyZWFjaCcgfCAndGlzc3VlJyk6IHZvaWQge1xuICAgIHRoaXMuc2NyZWVuID0gJ2dhbWVvdmVyJztcbiAgICB0aGlzLm91dGNvbWUgPSByZXN1bHQ7XG4gICAgaWYgKHJlc3VsdCA9PT0gJ3dpbicpIHtcbiAgICAgIHRoaXMuc2NvcmUgPSBNYXRoLnJvdW5kKFxuICAgICAgICAxMDAwICsgdGhpcy52aXJ1cy5kaXN0YW5jZU1tICogMi41ICsgdGhpcy50aXNzdWVIZWFsdGggKiAxMlxuICAgICAgKTtcbiAgICAgIHRoaXMuY2FsbGJhY2tzLm9uU2Z4Py4oJ3dpbicpO1xuICAgICAgdGhpcy5wdXNoTm90aWNlKFxuICAgICAgICBgQWRhcHRpdmUgaW1tdW5pdHkgcmVhY2hlZCAxMDAlISBTeXN0ZW1pYyBhbnRpYm9kaWVzIGludGVyY2VwdGVkIHRoZSB2aXJ1cyAke01hdGgucm91bmQodGhpcy52aXJ1cy5kaXN0YW5jZU1tKX0gbW0gZnJvbSB0aGUgQ05TLmAsXG4gICAgICAgICdnb29kJ1xuICAgICAgKTtcbiAgICB9IGVsc2UgaWYgKHJlc3VsdCA9PT0gJ2JyZWFjaCcpIHtcbiAgICAgIHRoaXMuc2NvcmUgPSBNYXRoLnJvdW5kKHRoaXMuYWRhcHRpdmVJbW11bml0eSAqIDYgKyB0aGlzLnRpc3N1ZUhlYWx0aCAqIDIpO1xuICAgICAgdGhpcy5jYWxsYmFja3Mub25TZng/LignbG9zZScpO1xuICAgICAgdGhpcy5wdXNoTm90aWNlKCdCbG9vZC1CcmFpbiBCYXJyaWVyIGJyZWFjaGVkIFx1MjAxNCBuZXVyb3Ryb3BpYyB2aXJ1cyByZWFjaGVkIHRoZSBDTlMuJywgJ2RhbmdlcicpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnNjb3JlID0gTWF0aC5yb3VuZCh0aGlzLmFkYXB0aXZlSW1tdW5pdHkgKiA1ICsgdGhpcy52aXJ1cy5kaXN0YW5jZU1tICogMC42KTtcbiAgICAgIHRoaXMuY2FsbGJhY2tzLm9uU2Z4Py4oJ2xvc2UnKTtcbiAgICAgIHRoaXMucHVzaE5vdGljZSgnTmVydmUgdGlzc3VlIGludGVncml0eSBjb2xsYXBzZWQgZnJvbSB1bmNoZWNrZWQgaW5mbGFtbWF0aW9uLicsICdkYW5nZXInKTtcbiAgICB9XG4gICAgdGhpcy5jYWxsYmFja3Mub25PdXRjb21lPy4ocmVzdWx0LCB0aGlzLnNjb3JlKTtcbiAgfVxuXG4gIHByaXZhdGUgcHVzaE5vdGljZSh0ZXh0OiBzdHJpbmcsIHRvbmU6IFNpbUV2ZW50Tm90aWNlWyd0b25lJ10pOiB2b2lkIHtcbiAgICB0aGlzLm5vdGljZVNlcSArPSAxO1xuICAgIHRoaXMubm90aWNlID0geyBpZDogdGhpcy5ub3RpY2VTZXEsIHRleHQsIHRvbmUgfTtcbiAgfVxuXG4gIHByaXZhdGUgZW1pdENhbGxvdXQoc2VnbWVudElkOiBudW1iZXIsIHRleHQ6IHN0cmluZywgY29sb3I6IHN0cmluZyk6IHZvaWQge1xuICAgIHRoaXMuY2FsbG91dFNlcSArPSAxO1xuICAgIHRoaXMuY2FsbGJhY2tzLm9uQ2FsbG91dD8uKHtcbiAgICAgIGlkOiB0aGlzLmNhbGxvdXRTZXEsXG4gICAgICBzZWdtZW50SWQsXG4gICAgICB0ZXh0LFxuICAgICAgY29sb3IsXG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIGxhYmVsRm9yKGlkOiBUcmVhdG1lbnRJZCk6IHN0cmluZyB7XG4gICAgc3dpdGNoIChpZCkge1xuICAgICAgY2FzZSAnaW1tdW5vZ2xvYnVsaW4nOlxuICAgICAgICByZXR1cm4gJ0ltbXVub2dsb2J1bGluJztcbiAgICAgIGNhc2UgJ3ZhY2NpbmUnOlxuICAgICAgICByZXR1cm4gJ1ZhY2NpbmUgQm9vc3Rlcic7XG4gICAgICBjYXNlICdwcmVjaXNpb24nOlxuICAgICAgICByZXR1cm4gJ1ByZWNpc2lvbiBDbGVhcic7XG4gICAgICBjYXNlICdzdXBwcmVzcyc6XG4gICAgICAgIHJldHVybiAnSW1tdW5lIFN1cHByZXNzaW9uJztcbiAgICAgIGNhc2UgJ2dsaWFsJzpcbiAgICAgICAgcmV0dXJuICdHbGlhbCBDb2F0aW5nJztcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgZ2V0U25hcHNob3QoKTogR2FtZVN0YXRlU25hcHNob3Qge1xuICAgIGxldCBhY3RpdmVIb3RzcG90cyA9IDA7XG4gICAgbGV0IGFjdGl2ZURlYnJpcyA9IDA7XG4gICAgZm9yIChjb25zdCBzZWcgb2YgdGhpcy5zZWdtZW50cykge1xuICAgICAgaWYgKHNlZy5ob3RzcG90VGltZXIgPiAwKSBhY3RpdmVIb3RzcG90cyArPSAxO1xuICAgICAgaWYgKHNlZy5kZWJyaXNUaW1lciA+IDApIGFjdGl2ZURlYnJpcyArPSAxO1xuICAgIH1cblxuICAgIGNvbnN0IHZTZWcgPSBTRUdNRU5UX0JMVUVQUklOVFNbdGhpcy52aXJ1cy5zZWdtZW50SWRdO1xuICAgIGNvbnN0IGZyb21OID0gQVhPTl9OT0RFU1t2U2VnLmZyb21dO1xuICAgIGNvbnN0IHRvTiA9IEFYT05fTk9ERVNbdlNlZy50b107XG4gICAgY29uc3QgdnggPSBmcm9tTi5ueCArICh0b04ubnggLSBmcm9tTi5ueCkgKiB0aGlzLnZpcnVzLnQ7XG4gICAgY29uc3QgdnkgPSBmcm9tTi5ueSArICh0b04ubnkgLSBmcm9tTi5ueSkgKiB0aGlzLnZpcnVzLnQ7XG5cbiAgICByZXR1cm4ge1xuICAgICAgc2NyZWVuOiB0aGlzLnNjcmVlbixcbiAgICAgIG91dGNvbWU6IHRoaXMub3V0Y29tZSxcbiAgICAgIHNjb3JlOiB0aGlzLnNjb3JlLFxuICAgICAgbGl2ZXM6IE1hdGguY2VpbCh0aGlzLnRpc3N1ZUhlYWx0aCAvIDI1KSxcbiAgICAgIGRheTogdGhpcy5kYXksXG4gICAgICBkaXN0YW5jZU1tOiBNYXRoLnJvdW5kKHRoaXMudmlydXMuZGlzdGFuY2VNbSksXG4gICAgICBtYXhEaXN0YW5jZU1tOiBNQVhfQVhPTl9ESVNUQU5DRV9NTSxcbiAgICAgIHNwZWVkTW1QZXJEYXk6IE1hdGgucm91bmQodGhpcy52aXJ1cy5jdXJyZW50U3BlZWRNbVBlckRheSAqIDEwKSAvIDEwLFxuICAgICAgYWRhcHRpdmVJbW11bml0eTogTWF0aC5yb3VuZCh0aGlzLmFkYXB0aXZlSW1tdW5pdHkpLFxuICAgICAgaW1tdW5pdHlUYXJnZXQ6IE1hdGgucm91bmQodGhpcy5pbW11bml0eVRhcmdldCksXG4gICAgICB2YWNjaW5lRG9zZXM6IHRoaXMudmFjY2luZURvc2VzLFxuICAgICAgbWF4VmFjY2luZURvc2VzOiB0aGlzLm1heFZhY2NpbmVEb3NlcyxcbiAgICAgIHRpc3N1ZUhlYWx0aDogTWF0aC5yb3VuZCh0aGlzLnRpc3N1ZUhlYWx0aCksXG4gICAgICBzdXBwcmVzc1RpbWVyOiBNYXRoLnJvdW5kKHRoaXMuc3VwcHJlc3NUaW1lciAqIDEwKSAvIDEwLFxuICAgICAgb3ZlcmFjdGl2ZUltbXVuaXR5OiB0aGlzLm92ZXJhY3RpdmVJbW11bml0eSxcbiAgICAgIGFjdGl2ZUhvdHNwb3RzLFxuICAgICAgYWN0aXZlRGVicmlzLFxuICAgICAgc2VsZWN0ZWRUcmVhdG1lbnQ6IHRoaXMuc2VsZWN0ZWRUcmVhdG1lbnQsXG4gICAgICBjb29sZG93bnM6IHsgLi4udGhpcy5jb29sZG93bnMgfSxcbiAgICAgIG1heENvb2xkb3duczogeyAuLi5UUkVBVE1FTlRfQ09PTERPV05TIH0sXG4gICAgICBub3RpY2U6IHsgLi4udGhpcy5ub3RpY2UgfSxcbiAgICAgIHBsYXllcjoge1xuICAgICAgICB4OiBNYXRoLnJvdW5kKHZ4ICogMTAwMCkgLyAxMDAwLFxuICAgICAgICB5OiBNYXRoLnJvdW5kKHZ5ICogMTAwMCkgLyAxMDAwLFxuICAgICAgICBzZWxlY3RlZFRyZWF0bWVudDogdGhpcy5zZWxlY3RlZFRyZWF0bWVudCxcbiAgICAgIH0sXG4gICAgfTtcbiAgfVxufVxuIl0sCiAgIm1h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
