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

  // ../tmp/pf-build-phaser-shim-ODaIQY/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-ODaIQY/phaser-global-shim.cjs"(exports, module) {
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

  // src/audioManager.ts
  var GameAudio = class {
    manager;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.manager = createAudio({
        bgmVolume: 0.34,
        sfxVolume: 0.65,
        muteStorageKey: "transfusion_vault_muted",
        defaultSfxMinGapMs: 45
      });
    }
    async init() {
      if (this.loaded) return;
      this.loaded = true;
      await this.manager.load({
        bgm: "assets/audio/bgm_trauma_pulse.mp3",
        gate: "assets/audio/sfx_gate_click.wav",
        ok: "assets/audio/sfx_transfuse_ok.wav",
        stabilized: "assets/audio/sfx_patient_stabilized.wav",
        reject: "assets/audio/sfx_reject_safe.wav",
        splat: "assets/audio/sfx_antibody_splat.wav",
        alarm: "assets/audio/sfx_alarm_pulse.wav",
        gameover: "assets/audio/sfx_gameover.wav"
      });
    }
    unlockAndStartBgm() {
      this.manager.unlock();
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.manager.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 600 });
      }
    }
    toggleMute() {
      this.manager.unlock();
      const muted = this.manager.toggleMute();
      if (!muted && !this.bgmStarted) {
        this.bgmStarted = true;
        this.manager.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 400 });
      }
      return muted;
    }
    isMuted() {
      return this.manager.isMuted();
    }
    playGateClick() {
      this.manager.playSfx("gate", { volume: 0.55, rate: 1, jitter: 0.05 });
    }
    playTransfuseOk(combo) {
      const rate = Math.min(1.32, 0.98 + combo * 0.045);
      this.manager.playSfx("ok", { volume: 0.72, rate, jitter: 0.02 });
    }
    playPatientStabilized() {
      this.manager.playSfx("stabilized", { volume: 0.8, rate: 1 });
    }
    playSafeReject() {
      this.manager.playSfx("reject", { volume: 0.55, rate: 1, jitter: 0.04 });
    }
    playAntibodySplat() {
      this.manager.playSfx("splat", { volume: 0.82, rate: 1, jitter: 0.03 });
    }
    playAlarmPulse() {
      this.manager.playSfx("alarm", { volume: 0.42, rate: 1, minGapMs: 750 });
    }
    playGameOver() {
      this.manager.playSfx("gameover", { volume: 0.75, rate: 1 });
    }
  };

  // src/scenes/GameScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());

  // src/bloodLogic.ts
  var ALL_BLOOD_TYPES = [
    "O-",
    "O+",
    "A-",
    "A+",
    "B-",
    "B+",
    "AB-",
    "AB+"
  ];
  var BLOOD_PROFILES = {
    "O-": { type: "O-", abo: "O", rh: "-", hasA: false, hasB: false, hasRh: false, accentColor: 14872312, accentHex: "#e2eef8" },
    "O+": { type: "O+", abo: "O", rh: "+", hasA: false, hasB: false, hasRh: true, accentColor: 16317180, accentHex: "#f8fafc" },
    "A-": { type: "A-", abo: "A", rh: "-", hasA: true, hasB: false, hasRh: false, accentColor: 16731501, accentHex: "#ff4d6d" },
    "A+": { type: "A+", abo: "A", rh: "+", hasA: true, hasB: false, hasRh: true, accentColor: 16731501, accentHex: "#ff4d6d" },
    "B-": { type: "B-", abo: "B", rh: "-", hasA: false, hasB: true, hasRh: false, accentColor: 3065014, accentHex: "#2ec4b6" },
    "B+": { type: "B+", abo: "B", rh: "+", hasA: false, hasB: true, hasRh: true, accentColor: 3065014, accentHex: "#2ec4b6" },
    "AB-": { type: "AB-", abo: "AB", rh: "-", hasA: true, hasB: true, hasRh: false, accentColor: 10182117, accentHex: "#9b5de5" },
    "AB+": { type: "AB+", abo: "AB", rh: "+", hasA: true, hasB: true, hasRh: true, accentColor: 10182117, accentHex: "#9b5de5" }
  };
  function isCompatible(donor, recipient) {
    const d = BLOOD_PROFILES[donor];
    const r = BLOOD_PROFILES[recipient];
    if (d.hasA && !r.hasA) return false;
    if (d.hasB && !r.hasB) return false;
    if (d.hasRh && !r.hasRh) return false;
    return true;
  }
  function getIncompatibilityReason(donor, recipient) {
    const d = BLOOD_PROFILES[donor];
    const r = BLOOD_PROFILES[recipient];
    const foreign = [];
    if (d.hasA && !r.hasA) foreign.push("\u25B2A");
    if (d.hasB && !r.hasB) foreign.push("\u25C6B");
    if (d.hasRh && !r.hasRh) foreign.push("+Rh");
    if (foreign.length === 0) return "COMPATIBLE";
    return `CLUMP! Foreign ${foreign.join(" ")} flag`;
  }
  function getCompatibleDonors(recipient) {
    return ALL_BLOOD_TYPES.filter((donor) => isCompatible(donor, recipient));
  }
  function getIncompatibleDonors(recipient) {
    return ALL_BLOOD_TYPES.filter((donor) => !isCompatible(donor, recipient));
  }
  function formatShortAcceptsHint(recipient) {
    if (recipient === "AB+") return "UNIVERSAL RECIPIENT (ALL)";
    if (recipient === "O-") return "ONLY O\u2212 SAFE";
    const r = BLOOD_PROFILES[recipient];
    const aboText = r.abo === "AB" ? "A/B/AB/O" : r.abo === "O" ? "O" : `${r.abo}/O`;
    const rhText = r.rh === "+" ? "\xB1" : "\u2212 only";
    return `Accepts: ${aboText} (${rhText})`;
  }
  var WARD_CODES = [
    "TRAUMA-01",
    "ER-BAY 2",
    "OR-ALPHA",
    "ICU-WEST",
    "MEDEVAC-4",
    "SHOCK-03",
    "CARDIO-7",
    "SURG-09"
  ];
  function createPatientOrder(patientNumber, rng) {
    let pool;
    if (patientNumber === 1) {
      pool = ["A+", "B+"];
    } else if (patientNumber === 2) {
      pool = ["AB+", "A+", "B+"];
    } else if (patientNumber === 3) {
      pool = ["O+", "A-", "B-"];
    } else if (patientNumber === 4) {
      pool = ["O-", "A-", "B-", "AB-"];
    } else {
      pool = [...ALL_BLOOD_TYPES];
    }
    const bloodType = pool[Math.floor(rng() * pool.length)];
    const unitsNeeded = patientNumber <= 2 ? 2 : patientNumber <= 6 ? 3 : 4;
    const basePerUnit = Math.max(5.2, 8.8 - (patientNumber - 1) * 0.35);
    const maxTimer = Math.round((unitsNeeded * basePerUnit + 3) * 10) / 10;
    const codeName = WARD_CODES[(patientNumber - 1) % WARD_CODES.length];
    return {
      id: patientNumber,
      bloodType,
      unitsNeeded,
      unitsDelivered: 0,
      maxTimer,
      timer: maxTimer,
      inOvertime: false,
      codeName
    };
  }
  function pickNextDonorBag(recipient, consecutiveIncompatible, rng) {
    const compatible = getCompatibleDonors(recipient);
    const incompatible = getIncompatibleDonors(recipient);
    if (incompatible.length === 0) {
      return compatible[Math.floor(rng() * compatible.length)];
    }
    const wantCompatible = consecutiveIncompatible >= 2 || rng() < 0.54;
    if (wantCompatible) {
      if (recipient !== "O-" && rng() < 0.24) {
        return "O-";
      }
      return compatible[Math.floor(rng() * compatible.length)];
    }
    return incompatible[Math.floor(rng() * incompatible.length)];
  }

  // src/tokenRenderer.ts
  function badgeTextureKey(type) {
    return `badge_${type}`;
  }
  function ensureBloodBadgeTextures(scene) {
    for (const bloodType of ALL_BLOOD_TYPES) {
      const key = badgeTextureKey(bloodType);
      if (scene.textures.exists(key)) continue;
      const size = 256;
      const canvasTex = scene.textures.createCanvas(key, size, size);
      if (!canvasTex) continue;
      const ctx = canvasTex.getContext();
      const profile = BLOOD_PROFILES[bloodType];
      ctx.clearRect(0, 0, size, size);
      const pad = 12;
      const r = 28;
      const w = size - pad * 2;
      const h = size - pad * 2;
      roundRectPath(ctx, pad, pad, w, h, r);
      ctx.fillStyle = "#0e1b29";
      ctx.fill();
      ctx.lineWidth = 10;
      ctx.strokeStyle = profile.accentHex;
      ctx.stroke();
      roundRectPath(ctx, pad + 8, pad + 8, w - 16, h - 16, r - 6);
      ctx.lineWidth = 2;
      ctx.strokeStyle = "rgba(255,255,255,0.16)";
      ctx.stroke();
      const displayLabel = bloodType.replace("-", "\u2212");
      ctx.font = '700 84px "ChakraPetch", system-ui, sans-serif';
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "#ffffff";
      ctx.fillText(displayLabel, size * 0.5, 86);
      ctx.beginPath();
      ctx.moveTo(36, 138);
      ctx.lineTo(size - 36, 138);
      ctx.lineWidth = 3;
      ctx.strokeStyle = "rgba(180, 210, 232, 0.25)";
      ctx.stroke();
      const iconY = 186;
      if (profile.hasA && profile.hasB) {
        drawTriangleFlag(ctx, 68, iconY, 26, "#ff4d6d");
        drawDiamondFlag(ctx, 122, iconY, 25, "#2ec4b6");
      } else if (profile.hasA) {
        drawTriangleFlag(ctx, 94, iconY, 30, "#ff4d6d");
      } else if (profile.hasB) {
        drawDiamondFlag(ctx, 94, iconY, 29, "#2ec4b6");
      } else {
        drawOpenRing(ctx, 94, iconY, 24, "#e2eef8");
      }
      drawRhBadge(ctx, 184, iconY, 28, profile.hasRh);
      canvasTex.refresh();
    }
  }
  function roundRectPath(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }
  function drawTriangleFlag(ctx, cx, cy, radius, color) {
    ctx.beginPath();
    ctx.moveTo(cx, cy - radius);
    ctx.lineTo(cx + radius * 0.96, cy + radius * 0.82);
    ctx.lineTo(cx - radius * 0.96, cy + radius * 0.82);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = "#ffffff";
    ctx.stroke();
  }
  function drawDiamondFlag(ctx, cx, cy, radius, color) {
    ctx.beginPath();
    ctx.moveTo(cx, cy - radius);
    ctx.lineTo(cx + radius, cy);
    ctx.lineTo(cx, cy + radius);
    ctx.lineTo(cx - radius, cy);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = "#ffffff";
    ctx.stroke();
  }
  function drawOpenRing(ctx, cx, cy, radius, color) {
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(226, 238, 248, 0.15)";
    ctx.fill();
    ctx.lineWidth = 8;
    ctx.strokeStyle = color;
    ctx.stroke();
  }
  function drawRhBadge(ctx, cx, cy, radius, isPositive) {
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.fillStyle = isPositive ? "#ffb703" : "#1e3a52";
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = isPositive ? "#fff3c4" : "#7bdff2";
    ctx.stroke();
    ctx.strokeStyle = isPositive ? "#0b1622" : "#9be8f8";
    ctx.lineWidth = 7;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(cx - 12, cy);
    ctx.lineTo(cx + 12, cy);
    ctx.stroke();
    if (isPositive) {
      ctx.beginPath();
      ctx.moveTo(cx, cy - 12);
      ctx.lineTo(cx, cy + 12);
      ctx.stroke();
    }
  }

  // src/scenes/GameScene.ts
  var GameScene = class extends import_phaser.default.Scene {
    audio;
    callbacks;
    // Deterministic PRNG for clean simulation
    rngSeed = 133742;
    // Core game state
    screen = "title";
    paused = false;
    score = 0;
    bestScore = 0;
    stability = 100;
    combo = 0;
    bestCombo = 0;
    wave = 1;
    patientsStabilized = 0;
    patientCounter = 0;
    activePatient = null;
    nextPatient = null;
    gateRoute = "transfuse";
    beltSpeedMult = 1;
    clogRemaining = 0;
    clogDuration = 2.4;
    spawnTimer = 0;
    consecutiveIncompatible = 0;
    bagIdCounter = 0;
    beltScrollOffset = 0;
    alarmPulseTimer = 0;
    ecgPhase = 0;
    shakeTimer = 0;
    shakeIntensity = 0;
    gamepadPrevUp = false;
    gamepadPrevDown = false;
    // Layout
    layout;
    // Display objects
    bgImage;
    trackGfx;
    dynamicBeltGfx;
    hudGfx;
    emergencyGfx;
    ecgGfx;
    baySprite;
    chuteSprite;
    gateArmSprite;
    bayHitZone;
    chuteHitZone;
    bayBtnLabel;
    chuteBtnLabel;
    // HUD texts
    hudStabilityLabel;
    hudStabilityVal;
    hudScoreLabel;
    hudScoreVal;
    hudComboVal;
    hudWaveVal;
    hudSpeedVal;
    clogText;
    // Patient monitor UI
    patientHeaderTxt;
    patientNextTxt;
    patientBadgeImg;
    patientHintTxt;
    patientUnitsTxt;
    patientTimerTxt;
    scannerLabelTxt;
    // Active entities
    bags = [];
    gooSplats = [];
    callouts = [];
    // Keyboard bindings
    keyUp;
    keyDown;
    keyLeft;
    keyRight;
    keyW;
    keyS;
    keyA;
    keyD;
    keySpace;
    constructor() {
      super({ key: "GameScene" });
    }
    configure(audio, callbacks, initialBestScore) {
      this.audio = audio;
      this.callbacks = callbacks;
      this.bestScore = initialBestScore;
    }
    setBestScore(best) {
      if (best > this.bestScore) this.bestScore = best;
    }
    preload() {
      this.load.image("lab_floor", "assets/backgrounds/lab_floor.png");
      this.load.image("blood_bag", "assets/sprites/blood_bag.png");
      this.load.image("antibody_goo", "assets/sprites/antibody_goo.png");
      this.load.image("transfusion_bay", "assets/sprites/transfusion_bay.png");
      this.load.image("reject_chute", "assets/sprites/reject_chute.png");
      this.load.image("gate_arm", "assets/sprites/gate_arm.png");
    }
    create() {
      this.bags = [];
      this.gooSplats = [];
      this.callouts = [];
      this.paused = false;
      ensureBloodBadgeTextures(this);
      this.bgImage = this.add.image(0, 0, "lab_floor").setOrigin(0.5, 0.5).setDepth(0);
      this.trackGfx = this.add.graphics().setDepth(2);
      this.dynamicBeltGfx = this.add.graphics().setDepth(3);
      this.baySprite = this.add.image(0, 0, "transfusion_bay").setDepth(4);
      this.chuteSprite = this.add.image(0, 0, "reject_chute").setDepth(4);
      this.gateArmSprite = this.add.image(0, 0, "gate_arm").setOrigin(0.16, 0.5).setDepth(12);
      this.bayHitZone = this.add.zone(0, 0, 180, 140).setInteractive({ useHandCursor: true }).setDepth(18);
      this.chuteHitZone = this.add.zone(0, 0, 180, 140).setInteractive({ useHandCursor: true }).setDepth(18);
      this.bayHitZone.on("pointerdown", () => {
        if (this.screen === "playing" && !this.paused) {
          this.routeAction("transfuse");
        }
      });
      this.chuteHitZone.on("pointerdown", () => {
        if (this.screen === "playing" && !this.paused) {
          this.routeAction("divert");
        }
      });
      this.bayBtnLabel = this.add.text(0, 0, "\u25B2 TRANSFUSE", {
        fontFamily: "ChakraPetch, sans-serif",
        fontSize: "15px",
        fontStyle: "bold",
        color: "#061a1e",
        backgroundColor: "#36e2d2",
        padding: { left: 10, right: 10, top: 5, bottom: 5 }
      }).setOrigin(0.5).setDepth(16);
      this.chuteBtnLabel = this.add.text(0, 0, "\u25BC DIVERT", {
        fontFamily: "ChakraPetch, sans-serif",
        fontSize: "15px",
        fontStyle: "bold",
        color: "#1b1404",
        backgroundColor: "#ffb703",
        padding: { left: 12, right: 12, top: 5, bottom: 5 }
      }).setOrigin(0.5).setDepth(16);
      this.scannerLabelTxt = this.add.text(0, 0, "GATE SCANNER", {
        fontFamily: "SpaceMono, monospace",
        fontSize: "12px",
        fontStyle: "bold",
        color: "#63f5e7"
      }).setOrigin(0.5).setDepth(14);
      this.hudGfx = this.add.graphics().setDepth(15);
      this.ecgGfx = this.add.graphics().setDepth(16);
      this.emergencyGfx = this.add.graphics().setDepth(25);
      this.patientHeaderTxt = this.add.text(0, 0, "TRAUMA-01", {
        fontFamily: "SpaceMono, monospace",
        fontSize: "13px",
        fontStyle: "bold",
        color: "#52f0e0"
      }).setOrigin(0, 0.5).setDepth(17);
      this.patientNextTxt = this.add.text(0, 0, "NEXT: O\u2212", {
        fontFamily: "SpaceMono, monospace",
        fontSize: "12px",
        fontStyle: "bold",
        color: "#b8d4e8"
      }).setOrigin(1, 0.5).setDepth(17);
      this.patientBadgeImg = this.add.image(0, 0, badgeTextureKey("A+")).setDepth(17);
      this.patientHintTxt = this.add.text(0, 0, "Accepts: A/O (\xB1)", {
        fontFamily: "ChakraPetch, sans-serif",
        fontSize: "13px",
        fontStyle: "bold",
        color: "#dbe9f4",
        align: "center"
      }).setOrigin(0.5).setDepth(17);
      this.patientUnitsTxt = this.add.text(0, 0, "UNITS: 0 / 2", {
        fontFamily: "SpaceMono, monospace",
        fontSize: "13px",
        fontStyle: "bold",
        color: "#ffffff"
      }).setOrigin(0.5).setDepth(17);
      this.patientTimerTxt = this.add.text(0, 0, "18.0s", {
        fontFamily: "SpaceMono, monospace",
        fontSize: "15px",
        fontStyle: "bold",
        color: "#ffffff"
      }).setOrigin(0.5).setDepth(17);
      this.hudStabilityLabel = this.add.text(0, 0, "STABILITY", {
        fontFamily: "ChakraPetch, sans-serif",
        fontSize: "12px",
        fontStyle: "bold",
        color: "#9ec5de"
      }).setOrigin(0, 0.5).setDepth(17);
      this.hudStabilityVal = this.add.text(0, 0, "100%", {
        fontFamily: "SpaceMono, monospace",
        fontSize: "14px",
        fontStyle: "bold",
        color: "#4ef2e1"
      }).setOrigin(1, 0.5).setDepth(17);
      this.hudScoreLabel = this.add.text(0, 0, "SCORE", {
        fontFamily: "ChakraPetch, sans-serif",
        fontSize: "12px",
        fontStyle: "bold",
        color: "#9ec5de"
      }).setOrigin(0, 0.5).setDepth(17);
      this.hudScoreVal = this.add.text(0, 0, "0", {
        fontFamily: "SpaceMono, monospace",
        fontSize: "18px",
        fontStyle: "bold",
        color: "#ffffff"
      }).setOrigin(0, 0.5).setDepth(17);
      this.hudComboVal = this.add.text(0, 0, "COMBO x1", {
        fontFamily: "SpaceMono, monospace",
        fontSize: "14px",
        fontStyle: "bold",
        color: "#ffb703"
      }).setOrigin(0, 0.5).setDepth(17);
      this.hudWaveVal = this.add.text(0, 0, "SHIFT 1", {
        fontFamily: "SpaceMono, monospace",
        fontSize: "14px",
        fontStyle: "bold",
        color: "#52f0e0"
      }).setOrigin(0, 0.5).setDepth(17);
      this.hudSpeedVal = this.add.text(0, 0, "BELT 1.0x", {
        fontFamily: "SpaceMono, monospace",
        fontSize: "12px",
        fontStyle: "bold",
        color: "#a8cbe0"
      }).setOrigin(0.5).setDepth(17);
      this.clogText = this.add.text(0, 0, "ANTIBODY CLUMP \u2014 CLEARING BELT...", {
        fontFamily: "ChakraPetch, sans-serif",
        fontSize: "14px",
        fontStyle: "bold",
        color: "#ffe5ec",
        backgroundColor: "#b5173c",
        padding: { left: 10, right: 10, top: 4, bottom: 4 }
      }).setOrigin(0.5).setDepth(24).setVisible(false);
      if (this.input.keyboard) {
        this.keyUp = this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.UP);
        this.keyDown = this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.DOWN);
        this.keyLeft = this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.LEFT);
        this.keyRight = this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.RIGHT);
        this.keyW = this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.W);
        this.keyS = this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.S);
        this.keyA = this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.A);
        this.keyD = this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.D);
        this.keySpace = this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.SPACE);
      }
      this.layoutScene(this.scale.width, this.scale.height);
      const onResize = (gameSize) => {
        this.layoutScene(gameSize.width, gameSize.height);
      };
      this.scale.on("resize", onResize);
      this.events.once("shutdown", () => {
        this.scale.off("resize", onResize);
      });
      this.prepareTitleBackdrop();
      this.callbacks?.onReady();
    }
    nextRandom() {
      this.rngSeed |= 0;
      this.rngSeed = this.rngSeed + 1831565813 | 0;
      let t = Math.imul(this.rngSeed ^ this.rngSeed >>> 15, 1 | this.rngSeed);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    }
    prepareTitleBackdrop() {
      this.screen = "title";
      this.clearBagsAndGoo();
      this.patientCounter = 1;
      this.activePatient = createPatientOrder(1, () => this.nextRandom());
      this.nextPatient = createPatientOrder(2, () => this.nextRandom());
      this.gateRoute = "transfuse";
      this.beltSpeedMult = 1;
      this.stability = 100;
      this.score = 0;
      this.combo = 0;
      this.wave = 1;
      this.patientsStabilized = 0;
      this.clogRemaining = 0;
      this.spawnBag("O-", 0.25);
      this.spawnBag("A+", 0.65);
      this.syncPatientPanelUI();
      this.redrawDynamicFrame();
    }
    startNewShift() {
      this.audio?.unlockAndStartBgm();
      this.clearBagsAndGoo();
      this.screen = "playing";
      this.paused = false;
      this.score = 0;
      this.stability = 100;
      this.combo = 0;
      this.bestCombo = 0;
      this.wave = 1;
      this.patientsStabilized = 0;
      this.patientCounter = 1;
      this.activePatient = createPatientOrder(1, () => this.nextRandom());
      this.nextPatient = createPatientOrder(2, () => this.nextRandom());
      this.gateRoute = "transfuse";
      this.beltSpeedMult = 1;
      this.clogRemaining = 0;
      this.consecutiveIncompatible = 0;
      this.spawnTimer = 0.6;
      this.alarmPulseTimer = 0;
      this.shakeTimer = 0;
      const firstBag = pickNextDonorBag(this.activePatient.bloodType, 0, () => this.nextRandom());
      this.spawnBag(firstBag, 0.22);
      this.syncPatientPanelUI();
      this.callbacks?.onScreenChange("playing", this.getStateSnapshot());
    }
    setPaused(isPaused) {
      this.paused = isPaused;
    }
    routeAction(route) {
      if (this.screen !== "playing" || this.paused) return;
      this.audio?.unlockAndStartBgm();
      const changed = this.gateRoute !== route;
      this.gateRoute = route;
      if (changed) {
        this.audio?.playGateClick();
      }
      const candidate = this.findActiveGateBag();
      if (candidate) {
        this.dispatchBag(candidate, route);
      } else if (!changed) {
        this.audio?.playGateClick();
      }
    }
    findActiveGateBag() {
      let best = null;
      let bestProg = -1;
      for (const bag of this.bags) {
        if (bag.state === "belt" && bag.progress >= 0.62 && bag.progress <= 1.02) {
          if (bag.progress > bestProg) {
            bestProg = bag.progress;
            best = bag;
          }
        }
      }
      return best;
    }
    dispatchBag(bag, route) {
      bag.state = route === "transfuse" ? "routing_transfuse" : "routing_divert";
      bag.progress = 0;
      bag.startX = bag.container.x;
      bag.startY = bag.container.y;
      this.audio?.playGateClick();
    }
    clearBagsAndGoo() {
      for (const b of this.bags) {
        b.container.destroy();
      }
      this.bags = [];
      for (const g of this.gooSplats) {
        g.sprite.destroy();
      }
      this.gooSplats = [];
      for (const c of this.callouts) {
        c.text.destroy();
      }
      this.callouts = [];
      this.clogText?.setVisible(false);
    }
    layoutScene(width, height) {
      const w = Math.max(320, width);
      const h = Math.max(240, height);
      const compact = h < 460 || w < 780;
      const hudH = compact ? 52 : 66;
      const beltY = h * (compact ? 0.56 : 0.54);
      const beltH = import_phaser.default.Math.Clamp(h * 0.18, 68, 120);
      const beltStartX = -20;
      const gateX = w * 0.45;
      const bayX = w * 0.64;
      const bayY = hudH + (h - hudH) * 0.27;
      const chuteX = w * 0.64;
      const chuteY = hudH + (h - hudH) * 0.75;
      const patientW = import_phaser.default.Math.Clamp(w * 0.22, 175, 250);
      const patientH = import_phaser.default.Math.Clamp((h - hudH) * 0.66, 200, 340);
      const patientX = w - patientW * 0.5 - (compact ? 10 : 20);
      const patientY = hudH + (h - hudH) * 0.52;
      const bagScale = import_phaser.default.Math.Clamp(beltH / 205, 0.34, 0.56);
      const bayScale = import_phaser.default.Math.Clamp(Math.min(w * 0.14, (h - hudH) * 0.34) / 360, 0.22, 0.38);
      this.layout = {
        w,
        h,
        compact,
        hudH,
        beltY,
        beltH,
        beltStartX,
        gateX,
        bayX,
        bayY,
        chuteX,
        chuteY,
        patientX,
        patientY,
        patientW,
        patientH,
        bagScale,
        bayScale
      };
      const bgScale = Math.max(w / 2048, h / 1024);
      this.bgImage.setPosition(w * 0.5, h * 0.5).setScale(bgScale);
      this.baySprite.setPosition(bayX, bayY).setScale(bayScale);
      this.chuteSprite.setPosition(chuteX, chuteY).setScale(bayScale * 1.15);
      const armScale = import_phaser.default.Math.Clamp(beltH / 140, 0.48, 0.8);
      this.gateArmSprite.setPosition(gateX, beltY).setScale(armScale);
      const hitW = Math.max(150, w * 0.19);
      const hitH = Math.max(100, (h - hudH) * 0.42);
      this.bayHitZone.setPosition(bayX, bayY).setSize(hitW, hitH);
      this.chuteHitZone.setPosition(chuteX, chuteY).setSize(hitW, hitH);
      const isCoarse = typeof window !== "undefined" && window.matchMedia?.("(pointer: coarse)").matches;
      this.bayBtnLabel.setText(isCoarse ? "\u25B2 TRANSFUSE" : "\u25B2 TRANSFUSE [W/\u2191]").setFontSize(compact ? "12px" : "14px").setPosition(bayX, bayY + bayScale * 225);
      this.chuteBtnLabel.setText(isCoarse ? "\u25BC DIVERT" : "\u25BC DIVERT [S/\u2193]").setFontSize(compact ? "12px" : "14px").setPosition(chuteX, Math.min(h - 18, chuteY + bayScale * 155));
      this.scannerLabelTxt.setFontSize(compact ? "10px" : "12px").setStroke("#07111a", 3).setPosition(gateX - beltH * 0.36, beltY - beltH * 0.68);
      this.hudSpeedVal.setFontSize(compact ? "11px" : "12px").setStroke("#07111a", 3).setPosition(gateX * 0.44, beltY + beltH * 0.68);
      this.clogText.setFontSize(compact ? "12px" : "14px").setPosition(gateX * 0.72, beltY - beltH * 0.98);
      const px = patientX;
      const py = patientY;
      const pw = patientW;
      const ph = patientH;
      this.patientHeaderTxt.setFontSize(compact ? "11px" : "13px").setPosition(px - pw * 0.44, py - ph * 0.42);
      this.patientNextTxt.setFontSize(compact ? "10px" : "12px").setPosition(px + pw * 0.44, py - ph * 0.42);
      const badgeScale = import_phaser.default.Math.Clamp(Math.min(pw * 0.56, ph * 0.38) / 256, 0.28, 0.5);
      this.patientBadgeImg.setPosition(px, py - ph * 0.1).setScale(badgeScale);
      this.patientHintTxt.setFontSize(compact ? "11px" : "13px").setPosition(px, py + ph * 0.16);
      this.patientUnitsTxt.setFontSize(compact ? "11px" : "13px").setPosition(px, py + ph * 0.27);
      this.patientTimerTxt.setFontSize(compact ? "13px" : "16px").setPosition(px, py + ph * 0.4);
      const hudY = hudH * 0.5;
      const stabX = compact ? 12 : 18;
      const stabW = compact ? 124 : 176;
      this.hudStabilityLabel.setPosition(stabX, hudY - 12);
      this.hudStabilityVal.setPosition(stabX + stabW, hudY - 12);
      const scoreX = stabX + stabW + (compact ? 18 : 28);
      this.hudScoreLabel.setPosition(scoreX, hudY - 12);
      this.hudScoreVal.setFontSize(compact ? "16px" : "19px").setPosition(scoreX, hudY + 8);
      const comboX = scoreX + (compact ? 86 : 112);
      this.hudComboVal.setFontSize(compact ? "12px" : "14px").setPosition(comboX, hudY - 9);
      this.hudWaveVal.setFontSize(compact ? "12px" : "14px").setPosition(comboX, hudY + 10);
      for (const bag of this.bags) {
        bag.container.setScale(bagScale);
      }
      this.drawStaticTracks();
      this.redrawDynamicFrame();
    }
    drawStaticTracks() {
      const g = this.trackGfx;
      const { beltY, beltH, gateX, bayX, bayY, chuteX, chuteY, patientX, patientY, patientW, patientH } = this.layout;
      g.clear();
      g.fillStyle(462873, 0.85);
      g.fillRoundedRect(-10, beltY - beltH * 0.58, gateX + 26, beltH * 1.16, 12);
      g.lineStyle(4, 6059661, 1);
      g.strokeRoundedRect(-10, beltY - beltH * 0.56, gateX + 24, beltH * 1.12, 10);
      g.fillStyle(1253936, 1);
      g.fillRect(0, beltY - beltH * 0.44, gateX + 6, beltH * 0.88);
      const drawBranch = (tx, ty, color) => {
        g.lineStyle(beltH * 0.62, 726562, 0.9);
        g.beginPath();
        g.moveTo(gateX, beltY);
        g.lineTo(tx, ty);
        g.strokePath();
        g.lineStyle(beltH * 0.52, 1452088, 1);
        g.beginPath();
        g.moveTo(gateX, beltY);
        g.lineTo(tx, ty);
        g.strokePath();
        g.lineStyle(3, color, 0.65);
        g.beginPath();
        g.moveTo(gateX, beltY);
        g.lineTo(tx, ty);
        g.strokePath();
      };
      drawBranch(bayX, bayY, 3065014);
      drawBranch(chuteX, chuteY, 16758531);
      g.lineStyle(8, 1057329, 1);
      g.beginPath();
      g.moveTo(bayX + 24, bayY);
      g.lineTo(patientX - patientW * 0.5, bayY);
      g.strokePath();
      g.lineStyle(3, 3597010, 0.85);
      g.beginPath();
      g.moveTo(bayX + 24, bayY);
      g.lineTo(patientX - patientW * 0.5, bayY);
      g.strokePath();
      g.fillStyle(792870, 0.94);
      g.fillRoundedRect(
        patientX - patientW * 0.5,
        patientY - patientH * 0.5,
        patientW,
        patientH,
        14
      );
      g.lineStyle(2.5, 3065014, 0.85);
      g.strokeRoundedRect(
        patientX - patientW * 0.5,
        patientY - patientH * 0.5,
        patientW,
        patientH,
        14
      );
    }
    spawnBag(bloodType, initialProgress = 0) {
      const container = this.add.container(0, this.layout.beltY).setDepth(10);
      container.setScale(this.layout.bagScale);
      const glowRing = this.add.circle(0, 0, 118, 3597010, 0).setStrokeStyle(6, 3597010, 0);
      const bagSprite = this.add.image(0, 0, "blood_bag");
      const badgeSprite = this.add.image(0, -8, badgeTextureKey(bloodType)).setScale(0.56);
      container.add([glowRing, bagSprite, badgeSprite]);
      const bag = {
        id: ++this.bagIdCounter,
        bloodType,
        container,
        bagSprite,
        badgeSprite,
        glowRing,
        state: "belt",
        progress: initialProgress,
        startX: 0,
        startY: this.layout.beltY
      };
      this.updateBagTransform(bag);
      this.bags.push(bag);
    }
    updateBagTransform(bag) {
      const { beltStartX, gateX, beltY, bayX, bayY, chuteX, chuteY } = this.layout;
      if (bag.state === "belt") {
        const x = import_phaser.default.Math.Linear(beltStartX, gateX - 10, bag.progress);
        bag.container.setPosition(x, beltY);
        const inZone = bag.progress >= 0.62;
        bag.glowRing.setStrokeStyle(6, this.gateRoute === "transfuse" ? 3597010 : 16758531, inZone ? 0.9 : 0);
      } else if (bag.state === "routing_transfuse") {
        const t = import_phaser.default.Math.Easing.Cubic.Out(bag.progress);
        bag.container.setPosition(
          import_phaser.default.Math.Linear(bag.startX, bayX, t),
          import_phaser.default.Math.Linear(bag.startY, bayY, t)
        );
        bag.container.setScale(this.layout.bagScale * (1 - 0.35 * t));
        bag.glowRing.setStrokeStyle(6, 3597010, 0);
      } else {
        const t = import_phaser.default.Math.Easing.Cubic.Out(bag.progress);
        bag.container.setPosition(
          import_phaser.default.Math.Linear(bag.startX, chuteX, t),
          import_phaser.default.Math.Linear(bag.startY, chuteY, t)
        );
        bag.container.setScale(this.layout.bagScale * (1 - 0.4 * t));
        bag.glowRing.setStrokeStyle(6, 16758531, 0);
      }
    }
    update(_time, delta) {
      const dt = Math.min(0.05, delta / 1e3);
      this.pollInputs();
      this.stepSimulation(dt);
    }
    pollInputs() {
      if (this.screen !== "playing" || this.paused) return;
      const transfusePressed = this.keyUp && import_phaser.default.Input.Keyboard.JustDown(this.keyUp) || this.keyW && import_phaser.default.Input.Keyboard.JustDown(this.keyW) || this.keyRight && import_phaser.default.Input.Keyboard.JustDown(this.keyRight) || this.keyD && import_phaser.default.Input.Keyboard.JustDown(this.keyD) || this.keySpace && import_phaser.default.Input.Keyboard.JustDown(this.keySpace);
      const divertPressed = this.keyDown && import_phaser.default.Input.Keyboard.JustDown(this.keyDown) || this.keyS && import_phaser.default.Input.Keyboard.JustDown(this.keyS) || this.keyLeft && import_phaser.default.Input.Keyboard.JustDown(this.keyLeft) || this.keyA && import_phaser.default.Input.Keyboard.JustDown(this.keyA);
      if (transfusePressed) {
        this.routeAction("transfuse");
      } else if (divertPressed) {
        this.routeAction("divert");
      }
      const pads = navigator.getGamepads ? navigator.getGamepads() : [];
      const pad = pads?.[0];
      if (pad) {
        const upNow = Boolean(pad.buttons[12]?.pressed || pad.buttons[15]?.pressed || pad.buttons[0]?.pressed || (pad.axes[1] ?? 0) < -0.5);
        const downNow = Boolean(pad.buttons[13]?.pressed || pad.buttons[14]?.pressed || pad.buttons[1]?.pressed || (pad.axes[1] ?? 0) > 0.5);
        if (upNow && !this.gamepadPrevUp) this.routeAction("transfuse");
        if (downNow && !this.gamepadPrevDown) this.routeAction("divert");
        this.gamepadPrevUp = upNow;
        this.gamepadPrevDown = downNow;
      }
    }
    /**
     * Deterministic simulation step (also invoked by window.game.sim(seconds)).
     */
    stepSimulation(dt) {
      if (this.paused) return;
      this.ecgPhase += dt * (this.activePatient?.inOvertime ? 7.5 : 3.4);
      const tx = this.gateRoute === "transfuse" ? this.layout.bayX : this.layout.chuteX;
      const ty = this.gateRoute === "transfuse" ? this.layout.bayY : this.layout.chuteY;
      const targetDeg = import_phaser.default.Math.RadToDeg(Math.atan2(ty - this.layout.beltY, tx - this.layout.gateX));
      const currentDeg = this.gateArmSprite.angle;
      this.gateArmSprite.setAngle(import_phaser.default.Math.Linear(currentDeg, targetDeg, Math.min(1, dt * 18)));
      if (this.shakeTimer > 0) {
        this.shakeTimer = Math.max(0, this.shakeTimer - dt);
        const mag = this.shakeIntensity * (this.shakeTimer / 0.35);
        this.cameras.main.setScroll(
          Math.sin(this.ecgPhase * 19) * mag,
          Math.cos(this.ecgPhase * 23) * mag
        );
      } else if (this.cameras.main.scrollX !== 0 || this.cameras.main.scrollY !== 0) {
        this.cameras.main.setScroll(0, 0);
      }
      if (this.screen === "title") {
        this.beltScrollOffset = (this.beltScrollOffset + dt * 65) % 44;
        for (const bag of this.bags) {
          bag.progress += dt * 0.14;
          if (bag.progress > 0.96) bag.progress = 0.04;
          this.updateBagTransform(bag);
        }
        this.redrawDynamicFrame();
        return;
      }
      if (this.screen !== "playing") {
        this.redrawDynamicFrame();
        return;
      }
      let clogSpeedFactor = 1;
      if (this.clogRemaining > 0) {
        this.clogRemaining = Math.max(0, this.clogRemaining - dt);
        clogSpeedFactor = 0.16;
        this.clogText.setVisible(true);
        for (const g of this.gooSplats) {
          g.phase += dt * 6.5;
          const pulse = 1 + Math.sin(g.phase) * 0.07;
          g.sprite.setScale(g.baseScale * pulse);
          g.sprite.setAlpha(Math.min(1, this.clogRemaining / 0.55));
        }
        if (this.clogRemaining <= 0) {
          this.clearGooSplats();
          this.clogText.setVisible(false);
        }
      }
      const baseRate = 0.155 + Math.min(0.11, (this.wave - 1) * 0.014);
      const effectiveBeltRate = baseRate * this.beltSpeedMult * clogSpeedFactor;
      this.beltScrollOffset = (this.beltScrollOffset + dt * 440 * effectiveBeltRate) % 44;
      this.spawnTimer -= dt * this.beltSpeedMult * (this.clogRemaining > 0 ? 0.25 : 1);
      const leftmostProgress = this.getLeftmostBeltBagProgress();
      if (this.spawnTimer <= 0 && leftmostProgress > 0.28 && this.activePatient) {
        const donorType = pickNextDonorBag(
          this.activePatient.bloodType,
          this.consecutiveIncompatible,
          () => this.nextRandom()
        );
        if (isCompatible(donorType, this.activePatient.bloodType)) {
          this.consecutiveIncompatible = 0;
        } else {
          this.consecutiveIncompatible++;
        }
        this.spawnBag(donorType, 0);
        this.spawnTimer = Math.max(1.25, 2.35 - (this.wave - 1) * 0.08);
      }
      for (let i = this.bags.length - 1; i >= 0; i--) {
        const bag = this.bags[i];
        if (bag.state === "belt") {
          bag.progress += dt * effectiveBeltRate;
          if (bag.progress >= 1) {
            this.dispatchBag(bag, this.gateRoute);
          } else {
            this.updateBagTransform(bag);
          }
        } else {
          bag.progress += dt * 3.6;
          if (bag.progress >= 1) {
            this.resolveBagArrival(bag);
            bag.container.destroy();
            this.bags.splice(i, 1);
          } else {
            this.updateBagTransform(bag);
          }
        }
      }
      if (this.activePatient) {
        if (this.activePatient.timer > 0) {
          this.activePatient.timer = Math.max(0, this.activePatient.timer - dt);
          if (this.activePatient.timer <= 0) {
            this.activePatient.inOvertime = true;
            this.alarmPulseTimer = 0;
          }
        } else {
          this.activePatient.inOvertime = true;
          this.stability = Math.max(0, this.stability - dt * 6.5);
          this.alarmPulseTimer -= dt;
          if (this.alarmPulseTimer <= 0) {
            this.alarmPulseTimer = 0.85;
            this.audio?.playAlarmPulse();
          }
          if (this.stability <= 0) {
            this.triggerGameOver("Trauma bay stability reached 0% during critical overtime.");
            return;
          }
        }
      }
      for (let i = this.callouts.length - 1; i >= 0; i--) {
        const c = this.callouts[i];
        c.life -= dt;
        c.text.y += c.vy * dt;
        c.text.setAlpha(import_phaser.default.Math.Clamp(c.life / (c.maxLife * 0.4), 0, 1));
        if (c.life <= 0) {
          c.text.destroy();
          this.callouts.splice(i, 1);
        }
      }
      this.syncPatientPanelUI();
      this.redrawDynamicFrame();
    }
    getLeftmostBeltBagProgress() {
      let minProg = 1;
      for (const b of this.bags) {
        if (b.state === "belt" && b.progress < minProg) {
          minProg = b.progress;
        }
      }
      return minProg;
    }
    resolveBagArrival(bag) {
      if (!this.activePatient) return;
      const compatible = isCompatible(bag.bloodType, this.activePatient.bloodType);
      if (bag.state === "routing_transfuse") {
        if (compatible) {
          this.combo++;
          if (this.combo > this.bestCombo) this.bestCombo = this.combo;
          const mult = Math.min(5, 1 + Math.floor(this.combo / 3));
          const pts = 100 * mult;
          this.score += pts;
          this.checkBestScore();
          this.beltSpeedMult = Math.min(1.75, this.beltSpeedMult + 0.08);
          this.activePatient.unitsDelivered++;
          this.audio?.playTransfuseOk(this.combo);
          this.pulseSprite(this.baySprite, 5173985);
          const universalBonus = bag.bloodType === "O-" ? " (UNIVERSAL O\u2212!)" : "";
          this.spawnCallout(
            this.layout.bayX,
            this.layout.bayY - 40,
            `+${pts} SAFE MATCH${universalBonus}`,
            "#4ef2e1"
          );
          if (this.activePatient.unitsDelivered >= this.activePatient.unitsNeeded) {
            this.completeActivePatient();
          }
        } else {
          this.combo = 0;
          this.beltSpeedMult = Math.max(1, this.beltSpeedMult - 0.25);
          this.stability = Math.max(0, this.stability - 18);
          this.clogRemaining = this.clogDuration;
          this.shakeTimer = 0.35;
          this.shakeIntensity = 7;
          const reason = getIncompatibilityReason(bag.bloodType, this.activePatient.bloodType);
          this.audio?.playAntibodySplat();
          this.pulseSprite(this.baySprite, 16731501);
          this.spawnGooSplats();
          this.spawnCallout(this.layout.bayX, this.layout.bayY - 42, reason, "#ff5c7a");
          if (this.stability <= 0) {
            this.triggerGameOver(`Incompatible ${bag.bloodType} transfusion caused fatal antibody clumping!`);
            return;
          }
        }
      } else {
        if (!compatible) {
          this.combo++;
          if (this.combo > this.bestCombo) this.bestCombo = this.combo;
          const pts = 25 * Math.min(4, 1 + Math.floor(this.combo / 4));
          this.score += pts;
          this.checkBestScore();
          this.beltSpeedMult = Math.min(1.75, this.beltSpeedMult + 0.03);
          this.audio?.playSafeReject();
          this.pulseSprite(this.chuteSprite, 16765286);
          this.spawnCallout(this.layout.chuteX, this.layout.chuteY - 36, `+${pts} SAFE DIVERT`, "#ffd166");
        } else {
          this.combo = 0;
          this.audio?.playGateClick();
          this.spawnCallout(this.layout.chuteX, this.layout.chuteY - 36, "COMPATIBLE DIVERTED", "#94b8d4");
        }
      }
    }
    completeActivePatient() {
      this.patientsStabilized++;
      const bonus = 250 + this.wave * 50;
      this.score += bonus;
      this.checkBestScore();
      this.stability = Math.min(100, this.stability + 10);
      this.wave = 1 + Math.floor(this.patientsStabilized / 2);
      this.audio?.playPatientStabilized();
      this.spawnCallout(
        this.layout.patientX,
        this.layout.patientY - this.layout.patientH * 0.42,
        `PATIENT STABILIZED +${bonus}!`,
        "#7ef7ea"
      );
      this.activePatient = this.nextPatient ?? createPatientOrder(++this.patientCounter, () => this.nextRandom());
      this.patientCounter = Math.max(this.patientCounter, this.activePatient.id) + 1;
      this.nextPatient = createPatientOrder(this.patientCounter, () => this.nextRandom());
      this.consecutiveIncompatible = 0;
      this.syncPatientPanelUI();
    }
    checkBestScore() {
      if (this.score > this.bestScore) {
        this.bestScore = this.score;
        this.callbacks?.onScoreMilestone(this.bestScore);
      }
    }
    triggerGameOver(reason) {
      this.screen = "gameover";
      this.audio?.playGameOver();
      this.clearGooSplats();
      this.clogText.setVisible(false);
      const snap = this.getStateSnapshot();
      const reasonEl = document.getElementById("gameover-reason");
      if (reasonEl) reasonEl.textContent = reason;
      this.callbacks?.onScreenChange("gameover", snap);
    }
    pulseSprite(sprite, tintColor) {
      sprite.setTint(tintColor);
      this.time.delayedCall(180, () => {
        if (sprite.active) sprite.clearTint();
      });
    }
    spawnGooSplats() {
      this.clearGooSplats();
      const { gateX, beltY, beltH } = this.layout;
      const spots = [
        { x: gateX - 6, y: beltY, s: beltH / 230 },
        { x: gateX - beltH * 0.72, y: beltY - beltH * 0.14, s: beltH / 270 },
        { x: gateX - beltH * 1.28, y: beltY + beltH * 0.12, s: beltH / 290 }
      ];
      for (let i = 0; i < spots.length; i++) {
        const sp = spots[i];
        const img = this.add.image(sp.x, sp.y, "antibody_goo").setDepth(13).setScale(sp.s);
        img.setAngle(i * 47 - 20);
        this.gooSplats.push({ sprite: img, baseScale: sp.s, phase: i * 1.4 });
      }
    }
    clearGooSplats() {
      for (const g of this.gooSplats) {
        g.sprite.destroy();
      }
      this.gooSplats = [];
    }
    spawnCallout(x, y, message, color) {
      const txt = this.add.text(x, y, message, {
        fontFamily: "ChakraPetch, sans-serif",
        fontSize: this.layout.compact ? "13px" : "16px",
        fontStyle: "bold",
        color,
        stroke: "#07111a",
        strokeThickness: 4
      }).setOrigin(0.5).setDepth(26);
      this.callouts.push({ text: txt, life: 1.35, maxLife: 1.35, vy: -34 });
    }
    syncPatientPanelUI() {
      if (!this.activePatient) return;
      this.patientHeaderTxt.setText(this.activePatient.codeName);
      const nextLabel = this.nextPatient ? this.nextPatient.bloodType.replace("-", "\u2212") : "---";
      this.patientNextTxt.setText(`NEXT: ${nextLabel}`);
      this.patientBadgeImg.setTexture(badgeTextureKey(this.activePatient.bloodType));
      if (this.wave <= 2 || this.activePatient.bloodType === "O-" || this.activePatient.bloodType === "AB+") {
        this.patientHintTxt.setText(formatShortAcceptsHint(this.activePatient.bloodType));
      } else {
        this.patientHintTxt.setText("Match sugar flags safely");
      }
      const filled = "\u25CF ".repeat(this.activePatient.unitsDelivered);
      const empty = "\u25CB ".repeat(Math.max(0, this.activePatient.unitsNeeded - this.activePatient.unitsDelivered));
      this.patientUnitsTxt.setText(`UNITS: ${(filled + empty).trim()}`);
      if (this.activePatient.inOvertime) {
        this.patientTimerTxt.setText("CRITICAL! 0.0s").setColor("#ff5c7a");
      } else {
        const t = this.activePatient.timer;
        this.patientTimerTxt.setText(`${t.toFixed(1)}s`).setColor(t < 4.5 ? "#ffb703" : "#ffffff");
      }
    }
    redrawDynamicFrame() {
      const {
        w,
        h,
        compact,
        hudH,
        beltY,
        beltH,
        gateX,
        bayX,
        bayY,
        chuteX,
        chuteY,
        patientX,
        patientY,
        patientW,
        patientH
      } = this.layout;
      const bg = this.dynamicBeltGfx;
      bg.clear();
      bg.lineStyle(3, 2506580, 0.9);
      for (let x = this.beltScrollOffset; x < gateX; x += 44) {
        bg.beginPath();
        bg.moveTo(x, beltY - beltH * 0.42);
        bg.lineTo(x, beltY + beltH * 0.42);
        bg.strokePath();
      }
      bg.lineStyle(2, this.clogRemaining > 0 ? 16731501 : 3065014, 0.45);
      bg.beginPath();
      bg.moveTo(0, beltY);
      bg.lineTo(gateX - 8, beltY);
      bg.strokePath();
      const activeTargetX = this.gateRoute === "transfuse" ? bayX : chuteX;
      const activeTargetY = this.gateRoute === "transfuse" ? bayY : chuteY;
      const activeColor = this.gateRoute === "transfuse" ? 5173985 : 16758531;
      bg.lineStyle(6, activeColor, 0.45);
      bg.beginPath();
      bg.moveTo(gateX, beltY);
      bg.lineTo(activeTargetX, activeTargetY);
      bg.strokePath();
      const scanW = beltH * 0.95;
      const scanH = beltH * 1.06;
      const scanX = gateX - beltH * 0.84;
      const scanY = beltY - scanH * 0.5;
      bg.lineStyle(3, activeColor, 0.95);
      const corner = 14;
      const drawCorner = (x1, y1, x2, y2, x3, y3) => {
        bg.beginPath();
        bg.moveTo(x1, y1);
        bg.lineTo(x2, y2);
        bg.lineTo(x3, y3);
        bg.strokePath();
      };
      drawCorner(scanX, scanY + corner, scanX, scanY, scanX + corner, scanY);
      drawCorner(scanX + scanW - corner, scanY, scanX + scanW, scanY, scanX + scanW, scanY + corner);
      drawCorner(scanX, scanY + scanH - corner, scanX, scanY + scanH, scanX + corner, scanY + scanH);
      drawCorner(scanX + scanW - corner, scanY + scanH, scanX + scanW, scanY + scanH, scanX + scanW, scanY + scanH - corner);
      const hg = this.hudGfx;
      hg.clear();
      hg.fillStyle(594718, 0.88);
      hg.fillRect(0, 0, w, hudH);
      hg.lineStyle(2, 3065014, 0.45);
      hg.beginPath();
      hg.moveTo(0, hudH);
      hg.lineTo(w, hudH);
      hg.strokePath();
      const stabX = compact ? 12 : 18;
      const stabW = compact ? 124 : 176;
      const stabY = hudH * 0.5 + 4;
      const stabH = 12;
      hg.fillStyle(1583933, 1);
      hg.fillRoundedRect(stabX, stabY, stabW, stabH, 5);
      const stabFrac = import_phaser.default.Math.Clamp(this.stability / 100, 0, 1);
      const stabCol = this.stability > 50 ? 3065014 : this.stability > 25 ? 16758531 : 16731501;
      hg.fillStyle(stabCol, 1);
      hg.fillRoundedRect(stabX, stabY, Math.max(4, stabW * stabFrac), stabH, 5);
      this.hudStabilityVal.setText(`${Math.ceil(this.stability)}%`).setColor(this.stability > 50 ? "#4ef2e1" : this.stability > 25 ? "#ffb703" : "#ff5c7a");
      this.hudScoreVal.setText(`${this.score}`);
      this.hudComboVal.setText(`COMBO x${Math.max(1, this.combo)}`);
      this.hudWaveVal.setText(`SHIFT ${this.wave}`);
      this.hudSpeedVal.setText(`BELT ${this.beltSpeedMult.toFixed(2)}x`);
      if (this.activePatient) {
        const barW = patientW * 0.82;
        const barH = 10;
        const barX = patientX - barW * 0.5;
        const barY = patientY + patientH * 0.32;
        const frac = import_phaser.default.Math.Clamp(this.activePatient.timer / this.activePatient.maxTimer, 0, 1);
        hg.fillStyle(1452347, 1);
        hg.fillRoundedRect(barX, barY, barW, barH, 4);
        const tCol = this.activePatient.inOvertime ? 16731501 : frac < 0.28 ? 16758531 : 3597010;
        hg.fillStyle(tCol, 1);
        hg.fillRoundedRect(barX, barY, barW * frac, barH, 4);
      }
      if (this.clogRemaining > 0) {
        const cw = 180;
        const cx = gateX * 0.72 - cw * 0.5;
        const cy = beltY - beltH * 0.78;
        hg.fillStyle(2624534, 0.9);
        hg.fillRoundedRect(cx, cy, cw, 8, 4);
        hg.fillStyle(16731501, 1);
        hg.fillRoundedRect(cx, cy, cw * (this.clogRemaining / this.clogDuration), 8, 4);
      }
      const eg = this.ecgGfx;
      eg.clear();
      const ecgX = patientX - patientW * 0.4;
      const ecgW = patientW * 0.8;
      const ecgY = patientY - patientH * 0.33;
      const ecgCol = this.activePatient?.inOvertime ? 16731501 : 3597010;
      eg.lineStyle(2, ecgCol, 0.85);
      eg.beginPath();
      const steps = 28;
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const px = ecgX + t * ecgW;
        const wavePos = ((t * 2.2 - this.ecgPhase * 0.35) % 1 + 1) % 1;
        let offset = 0;
        if (wavePos > 0.42 && wavePos < 0.47) offset = -10;
        else if (wavePos >= 0.47 && wavePos < 0.51) offset = 7;
        else if (wavePos >= 0.51 && wavePos < 0.56) offset = -4;
        if (i === 0) eg.moveTo(px, ecgY + offset);
        else eg.lineTo(px, ecgY + offset);
      }
      eg.strokePath();
      const em = this.emergencyGfx;
      em.clear();
      if (this.screen === "playing" && this.activePatient?.inOvertime) {
        const pulse = 0.5 + 0.5 * Math.sin(this.ecgPhase * 1.4);
        const alpha = 0.14 + pulse * 0.24;
        em.lineStyle(14, 16722516, alpha + 0.18);
        em.strokeRect(7, hudH + 7, w - 14, h - hudH - 14);
        em.lineStyle(5, 16722516, 0.4 + pulse * 0.55);
        em.strokeRoundedRect(
          patientX - patientW * 0.5 - 4,
          patientY - patientH * 0.5 - 4,
          patientW + 8,
          patientH + 8,
          16
        );
      }
    }
    getStateSnapshot() {
      const gateBag = this.findActiveGateBag();
      const activeBag = gateBag && this.activePatient ? {
        bloodType: gateBag.bloodType,
        compatible: isCompatible(gateBag.bloodType, this.activePatient.bloodType)
      } : null;
      return {
        screen: this.screen,
        score: this.score,
        bestScore: this.bestScore,
        lives: Math.ceil(this.stability / 20),
        stability: Math.round(this.stability),
        combo: this.combo,
        bestCombo: this.bestCombo,
        wave: this.wave,
        patientsStabilized: this.patientsStabilized,
        gateRoute: this.gateRoute,
        beltSpeedMultiplier: Number(this.beltSpeedMult.toFixed(2)),
        clogRemaining: Number(this.clogRemaining.toFixed(2)),
        activePatient: this.activePatient ? {
          bloodType: this.activePatient.bloodType,
          unitsDelivered: this.activePatient.unitsDelivered,
          unitsNeeded: this.activePatient.unitsNeeded,
          timer: Number(this.activePatient.timer.toFixed(2)),
          inOvertime: this.activePatient.inOvertime
        } : null,
        activeBag,
        player: {
          gateRoute: this.gateRoute,
          stability: Math.round(this.stability)
        }
      };
    }
  };

  // src/main.ts
  var SAVE_KEY = "transfusion_vault_save_v1";
  async function bootstrap() {
    if (document.fonts?.ready) {
      try {
        await Promise.race([
          document.fonts.ready,
          new Promise((resolve) => setTimeout(resolve, 1200))
        ]);
      } catch {
      }
    }
    const audio = new GameAudio();
    void audio.init();
    const saved = await loadState(SAVE_KEY, { bestScore: 0 });
    const initialBest = typeof saved?.bestScore === "number" ? saved.bestScore : 0;
    const titleOverlay = document.getElementById("title-overlay");
    const rulesOverlay = document.getElementById("rules-overlay");
    const gameoverOverlay = document.getElementById("gameover-overlay");
    const miniLegend = document.getElementById("mini-legend");
    const btnStart = document.getElementById("btn-start");
    const btnRetry = document.getElementById("btn-retry");
    const btnLegend = document.getElementById("btn-legend");
    const btnCloseRules = document.getElementById("btn-close-rules");
    const btnMute = document.getElementById("btn-mute");
    const titleControlsHint = document.getElementById("title-controls-hint");
    const statScore = document.getElementById("stat-score");
    const statBest = document.getElementById("stat-best");
    const statPatients = document.getElementById("stat-patients");
    const statCombo = document.getElementById("stat-combo");
    const isCoarse = window.matchMedia?.("(pointer: coarse)").matches;
    if (isCoarse && titleControlsHint) {
      titleControlsHint.innerHTML = "Touch Controls: Tap <strong>TRANSFUSE</strong> (top pad) for compatible bags or <strong>DIVERT</strong> (bottom pad) for incompatible bags.";
    }
    const syncMuteLabel = () => {
      btnMute.textContent = audio.isMuted() ? "SFX OFF" : "SFX ON";
    };
    syncMuteLabel();
    const scene = new GameScene();
    let sceneReady = false;
    let rulesOpen = false;
    const applyScreenUI = (screen, snap) => {
      titleOverlay.classList.toggle("open", screen === "title");
      gameoverOverlay.classList.toggle("open", screen === "gameover");
      miniLegend.classList.toggle("visible", screen === "playing");
      if (screen === "gameover") {
        statScore.textContent = String(snap.score);
        statBest.textContent = String(snap.bestScore);
        statPatients.textContent = String(snap.patientsStabilized);
        statCombo.textContent = `${snap.bestCombo}x`;
      }
    };
    scene.configure(
      audio,
      {
        onReady: () => {
          sceneReady = true;
          btnStart.disabled = false;
          btnStart.textContent = "START SHIFT";
        },
        onScreenChange: (screen, snap) => {
          applyScreenUI(screen, snap);
        },
        onScoreMilestone: (best) => {
          void saveState(SAVE_KEY, { bestScore: best });
        }
      },
      initialBest
    );
    const container = document.getElementById("game-container");
    const phaserGame = new import_phaser2.default.Game({
      type: import_phaser2.default.AUTO,
      parent: container,
      width: container.clientWidth || window.innerWidth,
      height: container.clientHeight || window.innerHeight,
      backgroundColor: "#0d1721",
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
    phaserGame.canvas?.addEventListener("webglcontextlost", (ev) => {
      ev.preventDefault();
    });
    const startShift = () => {
      if (!sceneReady) return;
      rulesOpen = false;
      rulesOverlay.classList.remove("open");
      scene.startNewShift();
    };
    btnStart.addEventListener("click", startShift);
    btnRetry.addEventListener("click", startShift);
    const toggleRules = () => {
      rulesOpen = !rulesOpen;
      rulesOverlay.classList.toggle("open", rulesOpen);
      scene.setPaused(rulesOpen);
    };
    btnLegend.addEventListener("click", () => {
      audio.unlockAndStartBgm();
      toggleRules();
    });
    btnCloseRules.addEventListener("click", () => {
      rulesOpen = false;
      rulesOverlay.classList.remove("open");
      scene.setPaused(false);
    });
    btnMute.addEventListener("click", () => {
      audio.toggleMute();
      syncMuteLabel();
    });
    window.addEventListener("keydown", (e) => {
      if (e.key === "h" || e.key === "H" || e.key === "?") {
        if (scene.getStateSnapshot().screen === "playing") {
          toggleRules();
        }
        return;
      }
      if (e.key === "Escape" && rulesOpen) {
        rulesOpen = false;
        rulesOverlay.classList.remove("open");
        scene.setPaused(false);
        return;
      }
      if ((e.key === "Enter" || e.key === " ") && sceneReady) {
        const current = scene.getStateSnapshot().screen;
        if (current === "title" || current === "gameover") {
          e.preventDefault();
          startShift();
        }
      }
    });
    window.game = {
      get state() {
        return scene.getStateSnapshot();
      },
      sim(seconds) {
        const step = 1 / 60;
        let remaining = Math.max(0, seconds);
        while (remaining > 1e-6) {
          const dt = Math.min(step, remaining);
          scene.stepSimulation(dt);
          remaining -= dt;
        }
      },
      pause() {
        scene.setPaused(true);
      },
      resume() {
        scene.setPaused(false);
      },
      startGame() {
        startShift();
      },
      routeAction(route) {
        scene.routeAction(route);
      }
    };
  }
  void bootstrap();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLU9EYUlRWS9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uL3NyYy9tYWluLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0udHMiLCAiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpby50cyIsICIuLi9zcmMvYXVkaW9NYW5hZ2VyLnRzIiwgIi4uL3NyYy9zY2VuZXMvR2FtZVNjZW5lLnRzIiwgIi4uL3NyYy9ibG9vZExvZ2ljLnRzIiwgIi4uL3NyYy90b2tlblJlbmRlcmVyLnRzIl0sCiAgInNvdXJjZXNDb250ZW50IjogWyJtb2R1bGUuZXhwb3J0cyA9IGdsb2JhbFRoaXMuUGhhc2VyO1xuIiwgImltcG9ydCBQaGFzZXIgZnJvbSAncGhhc2VyJztcbmltcG9ydCB7IGxvYWRTdGF0ZSwgc2F2ZVN0YXRlIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5pbXBvcnQgeyBHYW1lQXVkaW8gfSBmcm9tICcuL2F1ZGlvTWFuYWdlcic7XG5pbXBvcnQgeyBHYW1lU2NlbmUgfSBmcm9tICcuL3NjZW5lcy9HYW1lU2NlbmUnO1xuaW1wb3J0IHR5cGUgeyBHYW1lU2NyZWVuLCBHYW1lU3RhdGVTbmFwc2hvdCwgR2F0ZVJvdXRlIH0gZnJvbSAnLi90eXBlcyc7XG5cbmludGVyZmFjZSBTYXZlZFByb2dyZXNzIHtcbiAgYmVzdFNjb3JlOiBudW1iZXI7XG59XG5cbmNvbnN0IFNBVkVfS0VZID0gJ3RyYW5zZnVzaW9uX3ZhdWx0X3NhdmVfdjEnO1xuXG5hc3luYyBmdW5jdGlvbiBib290c3RyYXAoKTogUHJvbWlzZTx2b2lkPiB7XG4gIC8vIFdhaXQgZm9yIGN1cmF0ZWQgb2ZmbGluZSBPRkwgZm9udHMgYmVmb3JlIHJlbmRlcmluZyBQaGFzZXIgY2FudmFzIHRleHRcbiAgaWYgKGRvY3VtZW50LmZvbnRzPy5yZWFkeSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBQcm9taXNlLnJhY2UoW1xuICAgICAgICBkb2N1bWVudC5mb250cy5yZWFkeSxcbiAgICAgICAgbmV3IFByb21pc2UoKHJlc29sdmUpID0+IHNldFRpbWVvdXQocmVzb2x2ZSwgMTIwMCkpLFxuICAgICAgXSk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBQcm9jZWVkIGV2ZW4gaWYgZm9udCByZWFkaW5lc3MgcmVqZWN0c1xuICAgIH1cbiAgfVxuXG4gIGNvbnN0IGF1ZGlvID0gbmV3IEdhbWVBdWRpbygpO1xuICB2b2lkIGF1ZGlvLmluaXQoKTtcblxuICBjb25zdCBzYXZlZCA9IGF3YWl0IGxvYWRTdGF0ZTxTYXZlZFByb2dyZXNzPihTQVZFX0tFWSwgeyBiZXN0U2NvcmU6IDAgfSk7XG4gIGNvbnN0IGluaXRpYWxCZXN0ID0gdHlwZW9mIHNhdmVkPy5iZXN0U2NvcmUgPT09ICdudW1iZXInID8gc2F2ZWQuYmVzdFNjb3JlIDogMDtcblxuICAvLyBET00gb3ZlcmxheSBoYW5kbGVzXG4gIGNvbnN0IHRpdGxlT3ZlcmxheSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0aXRsZS1vdmVybGF5JykgYXMgSFRNTERpdkVsZW1lbnQ7XG4gIGNvbnN0IHJ1bGVzT3ZlcmxheSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdydWxlcy1vdmVybGF5JykgYXMgSFRNTERpdkVsZW1lbnQ7XG4gIGNvbnN0IGdhbWVvdmVyT3ZlcmxheSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdnYW1lb3Zlci1vdmVybGF5JykgYXMgSFRNTERpdkVsZW1lbnQ7XG4gIGNvbnN0IG1pbmlMZWdlbmQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbWluaS1sZWdlbmQnKSBhcyBIVE1MRGl2RWxlbWVudDtcbiAgY29uc3QgYnRuU3RhcnQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXN0YXJ0JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIGNvbnN0IGJ0blJldHJ5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1yZXRyeScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBjb25zdCBidG5MZWdlbmQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWxlZ2VuZCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBjb25zdCBidG5DbG9zZVJ1bGVzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1jbG9zZS1ydWxlcycpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBjb25zdCBidG5NdXRlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1tdXRlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIGNvbnN0IHRpdGxlQ29udHJvbHNIaW50ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RpdGxlLWNvbnRyb2xzLWhpbnQnKSBhcyBIVE1MRGl2RWxlbWVudDtcblxuICBjb25zdCBzdGF0U2NvcmUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3RhdC1zY29yZScpIGFzIEhUTUxEaXZFbGVtZW50O1xuICBjb25zdCBzdGF0QmVzdCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdGF0LWJlc3QnKSBhcyBIVE1MRGl2RWxlbWVudDtcbiAgY29uc3Qgc3RhdFBhdGllbnRzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N0YXQtcGF0aWVudHMnKSBhcyBIVE1MRGl2RWxlbWVudDtcbiAgY29uc3Qgc3RhdENvbWJvID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N0YXQtY29tYm8nKSBhcyBIVE1MRGl2RWxlbWVudDtcblxuICAvLyBEZXZpY2UtYXdhcmUgY29udHJvbCBoaW50IGNvcHlcbiAgY29uc3QgaXNDb2Fyc2UgPSB3aW5kb3cubWF0Y2hNZWRpYT8uKCcocG9pbnRlcjogY29hcnNlKScpLm1hdGNoZXM7XG4gIGlmIChpc0NvYXJzZSAmJiB0aXRsZUNvbnRyb2xzSGludCkge1xuICAgIHRpdGxlQ29udHJvbHNIaW50LmlubmVySFRNTCA9XG4gICAgICAnVG91Y2ggQ29udHJvbHM6IFRhcCA8c3Ryb25nPlRSQU5TRlVTRTwvc3Ryb25nPiAodG9wIHBhZCkgZm9yIGNvbXBhdGlibGUgYmFncyBvciA8c3Ryb25nPkRJVkVSVDwvc3Ryb25nPiAoYm90dG9tIHBhZCkgZm9yIGluY29tcGF0aWJsZSBiYWdzLic7XG4gIH1cblxuICBjb25zdCBzeW5jTXV0ZUxhYmVsID0gKCkgPT4ge1xuICAgIGJ0bk11dGUudGV4dENvbnRlbnQgPSBhdWRpby5pc011dGVkKCkgPyAnU0ZYIE9GRicgOiAnU0ZYIE9OJztcbiAgfTtcbiAgc3luY011dGVMYWJlbCgpO1xuXG4gIGNvbnN0IHNjZW5lID0gbmV3IEdhbWVTY2VuZSgpO1xuICBsZXQgc2NlbmVSZWFkeSA9IGZhbHNlO1xuICBsZXQgcnVsZXNPcGVuID0gZmFsc2U7XG5cbiAgY29uc3QgYXBwbHlTY3JlZW5VSSA9IChzY3JlZW46IEdhbWVTY3JlZW4sIHNuYXA6IEdhbWVTdGF0ZVNuYXBzaG90KSA9PiB7XG4gICAgdGl0bGVPdmVybGF5LmNsYXNzTGlzdC50b2dnbGUoJ29wZW4nLCBzY3JlZW4gPT09ICd0aXRsZScpO1xuICAgIGdhbWVvdmVyT3ZlcmxheS5jbGFzc0xpc3QudG9nZ2xlKCdvcGVuJywgc2NyZWVuID09PSAnZ2FtZW92ZXInKTtcbiAgICBtaW5pTGVnZW5kLmNsYXNzTGlzdC50b2dnbGUoJ3Zpc2libGUnLCBzY3JlZW4gPT09ICdwbGF5aW5nJyk7XG5cbiAgICBpZiAoc2NyZWVuID09PSAnZ2FtZW92ZXInKSB7XG4gICAgICBzdGF0U2NvcmUudGV4dENvbnRlbnQgPSBTdHJpbmcoc25hcC5zY29yZSk7XG4gICAgICBzdGF0QmVzdC50ZXh0Q29udGVudCA9IFN0cmluZyhzbmFwLmJlc3RTY29yZSk7XG4gICAgICBzdGF0UGF0aWVudHMudGV4dENvbnRlbnQgPSBTdHJpbmcoc25hcC5wYXRpZW50c1N0YWJpbGl6ZWQpO1xuICAgICAgc3RhdENvbWJvLnRleHRDb250ZW50ID0gYCR7c25hcC5iZXN0Q29tYm99eGA7XG4gICAgfVxuICB9O1xuXG4gIHNjZW5lLmNvbmZpZ3VyZShcbiAgICBhdWRpbyxcbiAgICB7XG4gICAgICBvblJlYWR5OiAoKSA9PiB7XG4gICAgICAgIHNjZW5lUmVhZHkgPSB0cnVlO1xuICAgICAgICBidG5TdGFydC5kaXNhYmxlZCA9IGZhbHNlO1xuICAgICAgICBidG5TdGFydC50ZXh0Q29udGVudCA9ICdTVEFSVCBTSElGVCc7XG4gICAgICB9LFxuICAgICAgb25TY3JlZW5DaGFuZ2U6IChzY3JlZW4sIHNuYXApID0+IHtcbiAgICAgICAgYXBwbHlTY3JlZW5VSShzY3JlZW4sIHNuYXApO1xuICAgICAgfSxcbiAgICAgIG9uU2NvcmVNaWxlc3RvbmU6IChiZXN0KSA9PiB7XG4gICAgICAgIHZvaWQgc2F2ZVN0YXRlPFNhdmVkUHJvZ3Jlc3M+KFNBVkVfS0VZLCB7IGJlc3RTY29yZTogYmVzdCB9KTtcbiAgICAgIH0sXG4gICAgfSxcbiAgICBpbml0aWFsQmVzdCxcbiAgKTtcblxuICBjb25zdCBjb250YWluZXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZ2FtZS1jb250YWluZXInKSBhcyBIVE1MRGl2RWxlbWVudDtcblxuICBjb25zdCBwaGFzZXJHYW1lID0gbmV3IFBoYXNlci5HYW1lKHtcbiAgICB0eXBlOiBQaGFzZXIuQVVUTyxcbiAgICBwYXJlbnQ6IGNvbnRhaW5lcixcbiAgICB3aWR0aDogY29udGFpbmVyLmNsaWVudFdpZHRoIHx8IHdpbmRvdy5pbm5lcldpZHRoLFxuICAgIGhlaWdodDogY29udGFpbmVyLmNsaWVudEhlaWdodCB8fCB3aW5kb3cuaW5uZXJIZWlnaHQsXG4gICAgYmFja2dyb3VuZENvbG9yOiAnIzBkMTcyMScsXG4gICAgc2NhbGU6IHtcbiAgICAgIG1vZGU6IFBoYXNlci5TY2FsZS5SRVNJWkUsXG4gICAgICBhdXRvQ2VudGVyOiBQaGFzZXIuU2NhbGUuTk9fQ0VOVEVSLFxuICAgIH0sXG4gICAgcmVuZGVyOiB7XG4gICAgICBhbnRpYWxpYXM6IHRydWUsXG4gICAgICBtaXBtYXBGaWx0ZXI6ICdMSU5FQVJfTUlQTUFQX0xJTkVBUicsXG4gICAgfSxcbiAgICBzY2VuZTogW3NjZW5lXSxcbiAgfSk7XG5cbiAgLy8gSGFuZGxlIFdlYkdMIGNvbnRleHQgbG9zcyBncmFjZWZ1bGx5XG4gIHBoYXNlckdhbWUuY2FudmFzPy5hZGRFdmVudExpc3RlbmVyKCd3ZWJnbGNvbnRleHRsb3N0JywgKGV2KSA9PiB7XG4gICAgZXYucHJldmVudERlZmF1bHQoKTtcbiAgfSk7XG5cbiAgY29uc3Qgc3RhcnRTaGlmdCA9ICgpID0+IHtcbiAgICBpZiAoIXNjZW5lUmVhZHkpIHJldHVybjtcbiAgICBydWxlc09wZW4gPSBmYWxzZTtcbiAgICBydWxlc092ZXJsYXkuY2xhc3NMaXN0LnJlbW92ZSgnb3BlbicpO1xuICAgIHNjZW5lLnN0YXJ0TmV3U2hpZnQoKTtcbiAgfTtcblxuICBidG5TdGFydC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsIHN0YXJ0U2hpZnQpO1xuICBidG5SZXRyeS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsIHN0YXJ0U2hpZnQpO1xuXG4gIGNvbnN0IHRvZ2dsZVJ1bGVzID0gKCkgPT4ge1xuICAgIHJ1bGVzT3BlbiA9ICFydWxlc09wZW47XG4gICAgcnVsZXNPdmVybGF5LmNsYXNzTGlzdC50b2dnbGUoJ29wZW4nLCBydWxlc09wZW4pO1xuICAgIHNjZW5lLnNldFBhdXNlZChydWxlc09wZW4pO1xuICB9O1xuXG4gIGJ0bkxlZ2VuZC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICBhdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgIHRvZ2dsZVJ1bGVzKCk7XG4gIH0pO1xuXG4gIGJ0bkNsb3NlUnVsZXMuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgcnVsZXNPcGVuID0gZmFsc2U7XG4gICAgcnVsZXNPdmVybGF5LmNsYXNzTGlzdC5yZW1vdmUoJ29wZW4nKTtcbiAgICBzY2VuZS5zZXRQYXVzZWQoZmFsc2UpO1xuICB9KTtcblxuICBidG5NdXRlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgIGF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgICBzeW5jTXV0ZUxhYmVsKCk7XG4gIH0pO1xuXG4gIC8vIEtleWJvYXJkIHNob3J0Y3V0cyBmb3IgU3RhcnQvUmV0cnkgYW5kIFJ1bGVzIG1vZGFsXG4gIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgKGUpID0+IHtcbiAgICBpZiAoZS5rZXkgPT09ICdoJyB8fCBlLmtleSA9PT0gJ0gnIHx8IGUua2V5ID09PSAnPycpIHtcbiAgICAgIGlmIChzY2VuZS5nZXRTdGF0ZVNuYXBzaG90KCkuc2NyZWVuID09PSAncGxheWluZycpIHtcbiAgICAgICAgdG9nZ2xlUnVsZXMoKTtcbiAgICAgIH1cbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgaWYgKGUua2V5ID09PSAnRXNjYXBlJyAmJiBydWxlc09wZW4pIHtcbiAgICAgIHJ1bGVzT3BlbiA9IGZhbHNlO1xuICAgICAgcnVsZXNPdmVybGF5LmNsYXNzTGlzdC5yZW1vdmUoJ29wZW4nKTtcbiAgICAgIHNjZW5lLnNldFBhdXNlZChmYWxzZSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGlmICgoZS5rZXkgPT09ICdFbnRlcicgfHwgZS5rZXkgPT09ICcgJykgJiYgc2NlbmVSZWFkeSkge1xuICAgICAgY29uc3QgY3VycmVudCA9IHNjZW5lLmdldFN0YXRlU25hcHNob3QoKS5zY3JlZW47XG4gICAgICBpZiAoY3VycmVudCA9PT0gJ3RpdGxlJyB8fCBjdXJyZW50ID09PSAnZ2FtZW92ZXInKSB7XG4gICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgc3RhcnRTaGlmdCgpO1xuICAgICAgfVxuICAgIH1cbiAgfSk7XG5cbiAgLy8gRXhwb3NlIGRldGVybWluaXN0aWMgd2luZG93LmdhbWUgaGFuZGxlIGZvciBwbGF5dGVzdGluZyBhbmQgaW5zcGVjdGlvblxuICB3aW5kb3cuZ2FtZSA9IHtcbiAgICBnZXQgc3RhdGUoKTogR2FtZVN0YXRlU25hcHNob3Qge1xuICAgICAgcmV0dXJuIHNjZW5lLmdldFN0YXRlU25hcHNob3QoKTtcbiAgICB9LFxuICAgIHNpbShzZWNvbmRzOiBudW1iZXIpOiB2b2lkIHtcbiAgICAgIGNvbnN0IHN0ZXAgPSAxIC8gNjA7XG4gICAgICBsZXQgcmVtYWluaW5nID0gTWF0aC5tYXgoMCwgc2Vjb25kcyk7XG4gICAgICB3aGlsZSAocmVtYWluaW5nID4gMWUtNikge1xuICAgICAgICBjb25zdCBkdCA9IE1hdGgubWluKHN0ZXAsIHJlbWFpbmluZyk7XG4gICAgICAgIHNjZW5lLnN0ZXBTaW11bGF0aW9uKGR0KTtcbiAgICAgICAgcmVtYWluaW5nIC09IGR0O1xuICAgICAgfVxuICAgIH0sXG4gICAgcGF1c2UoKTogdm9pZCB7XG4gICAgICBzY2VuZS5zZXRQYXVzZWQodHJ1ZSk7XG4gICAgfSxcbiAgICByZXN1bWUoKTogdm9pZCB7XG4gICAgICBzY2VuZS5zZXRQYXVzZWQoZmFsc2UpO1xuICAgIH0sXG4gICAgc3RhcnRHYW1lKCk6IHZvaWQge1xuICAgICAgc3RhcnRTaGlmdCgpO1xuICAgIH0sXG4gICAgcm91dGVBY3Rpb24ocm91dGU6IEdhdGVSb3V0ZSk6IHZvaWQge1xuICAgICAgc2NlbmUucm91dGVBY3Rpb24ocm91dGUpO1xuICAgIH0sXG4gIH07XG59XG5cbnZvaWQgYm9vdHN0cmFwKCk7XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IFBsYXRmb3JtIHN0b3JhZ2UsIGF1dG8tc2F2ZSwgYW5kIHRvdWNoLWdhbWVwYWQgaGVscGVycyBmb3JcbiAqIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIFdyYXBzIGB3aW5kb3cucGlsbG93Zm9ydD8uc3RvcmFnZWAgKHdpdGggYSBzYWZlIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrIGZvclxuICogbG9jYWwgcGxheXRlc3RzIGFuZCBzdGFuZGFsb25lIHByZXZpZXdzKSBhbmQgYHdpbmRvdy5waWxsb3dmb3J0Py5nYW1lcGFkYFxuICogc28gZ2FtZXMgZG8gbm90IG5lZWQgdG8gcmUtaW1wbGVtZW50IHBlcnNpc3RlbmNlIHBsdW1iaW5nIG9yIHJlYWQgU0RLIGAuZC50c2BcbiAqIGZpbGVzIG9uIGV2ZXJ5IGJ1aWxkLlxuICovXG5cbi8qKiBBIHRvdWNoLWdhbWVwYWQgYnV0dG9uIHNwZWMgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCB0eXBlIEdhbWVwYWRCdXR0b24gPSB0cnVlIHwgc3RyaW5nIHwge2xhYmVsOiBzdHJpbmc7IGtleTogc3RyaW5nfTtcblxuLyoqIFRvdWNoLWdhbWVwYWQgY29udHJvbCBsYXlvdXQgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgR2FtZXBhZENvbnRyb2xzIHtcbiAgZHBhZD86IHRydWUgfCAnYXJyb3dzJyB8ICd3YXNkJztcbiAgYT86IEdhbWVwYWRCdXR0b247XG4gIGI/OiBHYW1lcGFkQnV0dG9uO1xuICB4PzogR2FtZXBhZEJ1dHRvbjtcbiAgeT86IEdhbWVwYWRCdXR0b247XG4gIGxvb2s/OiAoZHg6IG51bWJlciwgZHk6IG51bWJlcikgPT4gdm9pZDtcbiAgem9vbT86IHRydWU7XG59XG5cbi8qKiBPcHRpb25zIGZvciByZWdpc3RlckF1dG9TYXZlKCksIG1hdGNoaW5nIGBwaWxsb3dmb3J0L3N0b3JhZ2UuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1dG9TYXZlT3B0aW9ucyB7XG4gIC8qKiBQZXJpb2RpYyBzYXZlIGludGVydmFsIGluIG1zIChkZWZhdWx0IDEwMDAwLCBtaW4gMTAwMDsgMCBkaXNhYmxlcykuICovXG4gIGludGVydmFsTXM/OiBudW1iZXI7XG4gIC8qKiBXaGVuIHNldCwgcGVyc2lzdHMgdGhlIGNhbGxiYWNrJ3MgcmV0dXJuIHZhbHVlIHVuZGVyIHRoaXMgc2luZ2xlIGtleS4gKi9cbiAga2V5Pzogc3RyaW5nO1xufVxuXG4vKiogQ2FsbGJhY2sgcGFzc2VkIHRvIHJlZ2lzdGVyQXV0b1NhdmUoKS4gKi9cbmV4cG9ydCB0eXBlIEF1dG9TYXZlQ2FsbGJhY2sgPSAoXG4gIHJlYXNvbjogc3RyaW5nLFxuKSA9PlxuICB8IFJlY29yZDxzdHJpbmcsIHVua25vd24+XG4gIHwgdW5rbm93blxuICB8IHZvaWRcbiAgfCBQcm9taXNlPFJlY29yZDxzdHJpbmcsIHVua25vd24+IHwgdW5rbm93biB8IHZvaWQ+O1xuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydFN0b3JhZ2Uge1xuICBnZXQ8VCA9IHVua25vd24+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU/OiBUKTogUHJvbWlzZTxUIHwgbnVsbD47XG4gIHNldDxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+O1xuICBkZWxldGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+O1xuICBvbkF1dG9TYXZlKGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLCBvcHRpb25zPzogQXV0b1NhdmVPcHRpb25zKTogKCkgPT4gdm9pZDtcbn1cblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRHbG9iYWwge1xuICBzdG9yYWdlPzogUGlsbG93Zm9ydFN0b3JhZ2U7XG4gIGdhbWVwYWQ/OiB7XG4gICAgc2V0Q29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkO1xuICB9O1xufVxuXG4vKipcbiAqIE1heCB0aW1lIChtcykgdG8gd2FpdCBmb3IgdGhlIHBhcmVudC1mcmFtZSBzdG9yYWdlIGJyaWRnZSBiZWZvcmUgZmFsbGluZyBiYWNrXG4gKiB0byBgbG9jYWxTdG9yYWdlYC4gUHJldmVudHMgMTVzIGZyZWV6ZXMgd2hlbiBhIGdhbWUgaXMgZW1iZWRkZWQgaW4gYW4gaWZyYW1lXG4gKiB3aXRob3V0IFBpbGxvd2ZvcnQncyBzdG9yYWdlIGhvc3QgKGUuZy4gWmlwbGluZSBTeFMgb3IgQ3Jvd2RQaXgpLlxuICovXG5jb25zdCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyA9IDIwMDA7XG5cbi8qKiBTdG9yYWdlIGluc3RhbmNlcyB0aGF0IHRpbWVkIG91dCB3aXRoIG5vIGhvc3QgcmVzcG9uZGVyIChjaXJjdWl0IGJyZWFrZXIpLiAqL1xuY29uc3QgdGltZWRPdXRTdG9yYWdlcyA9IG5ldyBXZWFrU2V0PFBpbGxvd2ZvcnRTdG9yYWdlPigpO1xuXG5mdW5jdGlvbiBnZXRQaWxsb3dmb3J0KCk6IFBpbGxvd2ZvcnRHbG9iYWwgfCB1bmRlZmluZWQge1xuICByZXR1cm4gKGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfSkucGlsbG93Zm9ydDtcbn1cblxuZnVuY3Rpb24gY2FsbEhvc3RTdG9yYWdlPFQ+KFxuICBzdG9yYWdlOiBQaWxsb3dmb3J0U3RvcmFnZSxcbiAgZm46ICgpID0+IFByb21pc2U8VD4sXG4pOiBQcm9taXNlPFQ+IHtcbiAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIFByb21pc2UucmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgfVxuICByZXR1cm4gbmV3IFByb21pc2U8VD4oKHJlc29sdmUsIHJlamVjdCkgPT4ge1xuICAgIGxldCBzZXR0bGVkID0gZmFsc2U7XG4gICAgY29uc3QgdGltZXIgPSBzZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgIGlmIChzZXR0bGVkKSByZXR1cm47XG4gICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgIHRpbWVkT3V0U3RvcmFnZXMuYWRkKHN0b3JhZ2UpO1xuICAgICAgY29uc29sZS53YXJuKFxuICAgICAgICAnW3dlYi1raXRdIGhvc3Qgc3RvcmFnZSB0aW1lZCBvdXQ7IGZhbGxpbmcgYmFjayB0byBsb2NhbFN0b3JhZ2UgZm9yIHRoaXMgc2Vzc2lvbi4nLFxuICAgICAgKTtcbiAgICAgIHJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gICAgfSwgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMpO1xuXG4gICAgUHJvbWlzZS5yZXNvbHZlKClcbiAgICAgIC50aGVuKGZuKVxuICAgICAgLnRoZW4oXG4gICAgICAgICh2YWx1ZSkgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlc29sdmUodmFsdWUpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICAgKGVycikgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlamVjdChlcnIpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICk7XG4gIH0pO1xufVxuXG5mdW5jdGlvbiByZWFkTG9jYWxTdG9yYWdlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBUIHtcbiAgdHJ5IHtcbiAgICBjb25zdCByYXcgPSBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uZ2V0SXRlbShrZXkpO1xuICAgIGlmIChyYXcgPT09IG51bGwgfHwgcmF3ID09PSB1bmRlZmluZWQpIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gICAgcmV0dXJuIEpTT04ucGFyc2UocmF3KSBhcyBUO1xuICB9IGNhdGNoIHtcbiAgICByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICB9XG59XG5cbmZ1bmN0aW9uIHdyaXRlTG9jYWxTdG9yYWdlKGtleTogc3RyaW5nLCB2YWx1ZTogdW5rbm93bik6IHZvaWQge1xuICB0cnkge1xuICAgIGlmICh2YWx1ZSA9PT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCBzZXJpYWxpemVkID0gSlNPTi5zdHJpbmdpZnkodmFsdWUpO1xuICAgIGlmIChzZXJpYWxpemVkICE9PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5zZXRJdGVtKGtleSwgc2VyaWFsaXplZCk7XG4gICAgfVxuICB9IGNhdGNoIHtcbiAgICAvLyBPcGFxdWUgYmxvYjogaWZyYW1lcyBhbmQgcXVvdGEgZXJyb3JzIHRocm93OyBpZ25vcmUgc2FmZWx5LlxuICB9XG59XG5cbi8qKlxuICogUmVhZHMgcGVyc2lzdGVkIEpTT04gZm9yIGBrZXlgLCBmYWxsaW5nIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAgYW5kIHRoZW5cbiAqIGBkZWZhdWx0VmFsdWVgIHdoZW4gbWlzc2luZyBvciB1bnJlYWRhYmxlLlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gbG9hZFN0YXRlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmdldCkge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCB2YWx1ZSA9IGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PlxuICAgICAgICBzdG9yYWdlLmdldDxUPihrZXksIGRlZmF1bHRWYWx1ZSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHZhbHVlID09PSBudWxsIHx8IHZhbHVlID09PSB1bmRlZmluZWQgPyBkZWZhdWx0VmFsdWUgOiB2YWx1ZTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHJldHVybiByZWFkTG9jYWxTdG9yYWdlKGtleSwgZGVmYXVsdFZhbHVlKTtcbn1cblxuLyoqXG4gKiBQZXJzaXN0cyBKU09OLXNlcmlhbGl6YWJsZSBgdmFsdWVgIHVuZGVyIGBrZXlgIHZpYSBwbGF0Zm9ybSBzdG9yYWdlLCBmYWxsaW5nXG4gKiBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgLiBOZXZlciB0aHJvd3Mgb24gc3RvcmFnZSB1bmF2YWlsYWJpbGl0eS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHNhdmVTdGF0ZTxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LnNldCkge1xuICAgIHRyeSB7XG4gICAgICByZXR1cm4gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2Uuc2V0KGtleSwgdmFsdWUpKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHdyaXRlTG9jYWxTdG9yYWdlKGtleSwgdmFsdWUpO1xuICByZXR1cm4gdmFsdWU7XG59XG5cbi8qKiBEZWxldGVzIGBrZXlgIGZyb20gcGxhdGZvcm0gc3RvcmFnZSAob3IgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2spLiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGRlbGV0ZVN0YXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5kZWxldGUpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2UuZGVsZXRlKGtleSkpO1xuICAgICAgcmV0dXJuO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgdHJ5IHtcbiAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaW4gb3BhcXVlIGlmcmFtZXMuXG4gIH1cbn1cblxuZnVuY3Rpb24gbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogdm9pZCB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICB3cml0ZUxvY2FsU3RvcmFnZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgZm9yIChjb25zdCBbaywgdl0gb2YgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPikpIHtcbiAgICAgIGlmICh2ICE9PSB1bmRlZmluZWQpIHdyaXRlTG9jYWxTdG9yYWdlKGssIHYpO1xuICAgIH1cbiAgfVxufVxuXG5hc3luYyBmdW5jdGlvbiBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IFByb21pc2U8dm9pZD4ge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgYXdhaXQgc2F2ZVN0YXRlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pXG4gICAgICAgIC5maWx0ZXIoKFssIHZdKSA9PiB2ICE9PSB1bmRlZmluZWQpXG4gICAgICAgIC5tYXAoKFtrLCB2XSkgPT4gc2F2ZVN0YXRlKGssIHYpKSxcbiAgICApO1xuICB9XG59XG5cbi8qKlxuICogUmVnaXN0ZXJzIGFuIGF1dG8tc2F2ZSBjYWxsYmFjayB1c2luZyBgcGlsbG93Zm9ydC5zdG9yYWdlLm9uQXV0b1NhdmVgIHdoZW5cbiAqIGF2YWlsYWJsZSwgb3IgZmFsbHMgYmFjayB0byBgdmlzaWJpbGl0eWNoYW5nZWAsIGBwYWdlaGlkZWAsIGFuZCBhIHBlcmlvZGljXG4gKiB0aW1lciB3cml0aW5nIHRocm91Z2ggYHNhdmVTdGF0ZWAuIFJldHVybnMgYHVuc3Vic2NyaWJlKClgLlxuICovXG5leHBvcnQgZnVuY3Rpb24gcmVnaXN0ZXJBdXRvU2F2ZShcbiAgY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyA9IHt9LFxuKTogKCkgPT4gdm9pZCB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5vbkF1dG9TYXZlICYmICF0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBzdG9yYWdlLm9uQXV0b1NhdmUoYXN5bmMgKHJlYXNvbikgPT4ge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgICAgICByZXR1cm4gdW5kZWZpbmVkO1xuICAgICAgfVxuICAgICAgLy8gTWlycm9yIHRvIGxvY2FsU3RvcmFnZSAoY2F1Z2h0IG5vLW9wIGluIHJlYWwgUGlsbG93Zm9ydCBnYW1lIGlmcmFtZXMpXG4gICAgICAvLyBzbyBob3N0bGVzcyBpZnJhbWVzIHN0aWxsIHBlcnNpc3QgaWYgbm8gZWFybGllciByZWFkIHRpbWVkIG91dCwgd2hpbGVcbiAgICAgIC8vIHJldHVybmluZyBgZGF0YWAgcHJlc2VydmVzIHN0b3JhZ2UuanMncyBzZXRCYXRjaCArIGZsdXNoSW1tZWRpYXRlLlxuICAgICAgbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShkYXRhLCBvcHRpb25zKTtcbiAgICAgIHJldHVybiBkYXRhO1xuICAgIH0sIG9wdGlvbnMpO1xuICB9XG5cbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGNvbnN0IHJ1biA9IGFzeW5jIChyZWFzb246IHN0cmluZykgPT4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIHRyeSB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICB9IGNhdGNoIChlcnJvcikge1xuICAgICAgY29uc29sZS5lcnJvcignW3dlYi1raXRdIGF1dG8tc2F2ZTonLCBlcnJvcik7XG4gICAgfVxuICB9O1xuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCBsaXN0ZW5lck9wdHMgPSB7c2lnbmFsOiBhYm9ydC5zaWduYWx9O1xuICBjb25zdCBkb2MgPSAoZ2xvYmFsVGhpcyBhcyB7ZG9jdW1lbnQ/OiBEb2N1bWVudH0pLmRvY3VtZW50O1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBkb2M/LmFkZEV2ZW50TGlzdGVuZXIoXG4gICAgJ3Zpc2liaWxpdHljaGFuZ2UnLFxuICAgICgpID0+IHtcbiAgICAgIGlmIChkb2M/LnZpc2liaWxpdHlTdGF0ZSA9PT0gJ2hpZGRlbicpIHZvaWQgcnVuKCd2aXNpYmlsaXR5Y2hhbmdlJyk7XG4gICAgfSxcbiAgICBsaXN0ZW5lck9wdHMsXG4gICk7XG4gIHdpbj8uYWRkRXZlbnRMaXN0ZW5lcigncGFnZWhpZGUnLCAoKSA9PiB2b2lkIHJ1bigncGFnZWhpZGUnKSwgbGlzdGVuZXJPcHRzKTtcblxuICBjb25zdCByYXdJbnRlcnZhbCA9IG9wdGlvbnMuaW50ZXJ2YWxNcyA/PyAxMDAwMDtcbiAgbGV0IHRpbWVyOiBSZXR1cm5UeXBlPHR5cGVvZiBzZXRJbnRlcnZhbD4gfCBudWxsID0gbnVsbDtcbiAgaWYgKE51bWJlci5pc0Zpbml0ZShyYXdJbnRlcnZhbCkgJiYgcmF3SW50ZXJ2YWwgPiAwKSB7XG4gICAgY29uc3QgY2xhbXBlZE1zID0gTWF0aC5tYXgoMTAwMCwgcmF3SW50ZXJ2YWwpO1xuICAgIHRpbWVyID0gc2V0SW50ZXJ2YWwoKCkgPT4gdm9pZCBydW4oJ2ludGVydmFsJyksIGNsYW1wZWRNcyk7XG4gIH1cblxuICByZXR1cm4gKCkgPT4ge1xuICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICBhYm9ydC5hYm9ydCgpO1xuICAgIGlmICh0aW1lciAhPT0gbnVsbCkgY2xlYXJJbnRlcnZhbCh0aW1lcik7XG4gIH07XG59XG5cbi8qKlxuICogU2hvd3Mgb3IgdXBkYXRlcyB0b3VjaCBjb250cm9scyBvbiBwaG9uZXMsIG9yIGhpZGVzIHRoZW0gd2hlbiBgbnVsbGAuXG4gKiBTYWZlIG5vLW9wIHdoZW4gdGhlIHRvdWNoLWdhbWVwYWQgc2NyaXB0IGlzIG5vdCBsb2FkZWQuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBzZXRUb3VjaENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgKFxuICAgICAgZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9XG4gICAgKS5waWxsb3dmb3J0Py5nYW1lcGFkPy5zZXRDb250cm9scyhjb250cm9scyk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpZiB0b3VjaC1nYW1lcGFkIGhvc3Qgc2NyaXB0IGlzIHVuYXZhaWxhYmxlLlxuICB9XG59XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IEVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gcGx1bWJpbmcgZm9yIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIEhhbmRsZXMgZmlyc3QtZ2VzdHVyZSBBdWRpb0NvbnRleHQgdW5sb2NrLCBpZnJhbWUtc2FmZSBgZmV0Y2goc3RyaW5nKWAgYXVkaW9cbiAqIGxvYWRpbmcsIGxvb3BpbmcgQkdNIHdpdGggY3Jvc3NmYWRlL3N0b3AsIHJhdGUtbGltaXRlZCBvbmUtc2hvdCBTRlgsIHZvbHVtZVxuICogYnVzZXMsIGFuZCBvcHRpb25hbCBtdXRlIHBlcnNpc3RlbmNlLiBDb250YWlucyBubyBwcmVzZXQgc291bmRzOyBleHBvc2VzXG4gKiBgY29udGV4dGAgYW5kIGBzZnhHYWluYC9gYmdtR2FpbmAgc28gZ2FtZXMgd2l0aCBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocyBjYW5cbiAqIGNvbm5lY3QgaW50byB0aGUgc2FtZSB1bmxvY2tlZCwgbXV0ZS1hd2FyZSBidXMuXG4gKi9cblxuaW1wb3J0IHtsb2FkU3RhdGUsIHNhdmVTdGF0ZX0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5cbi8qKiBPcHRpb25zIGZvciBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb09wdGlvbnMge1xuICAvKiogSW5pdGlhbCBCR00gYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuNS4gKi9cbiAgYmdtVm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBTRlggYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuOC4gKi9cbiAgc2Z4Vm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBtdXRlIHN0YXRlIChvdmVycmlkZGVuIGlmIGBtdXRlU3RvcmFnZUtleWAgaGFzIGEgc2F2ZWQgdmFsdWUpLiAqL1xuICBtdXRlZD86IGJvb2xlYW47XG4gIC8qKiBXaGVuIHNldCwgbG9hZHMgYW5kIHBlcnNpc3RzIHRoZSBtdXRlIGJvb2xlYW4gdW5kZXIgdGhpcyBzdG9yYWdlIGtleS4gKi9cbiAgbXV0ZVN0b3JhZ2VLZXk/OiBzdHJpbmc7XG4gIC8qKiBEZWZhdWx0IG1pbmltdW0gbXMgYmV0d2VlbiBpZGVudGljYWwgU0ZYIHBsYXlzLiBEZWZhdWx0IDQwLiAqL1xuICBkZWZhdWx0U2Z4TWluR2FwTXM/OiBudW1iZXI7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHN1cHBseWluZyBhIGZha2UgQXVkaW9Db250ZXh0LiAqL1xuICBjcmVhdGVDb250ZXh0PzogKCkgPT4gQXVkaW9Db250ZXh0O1xuICAvKiogVGVzdCBob29rIGZvciB0aGUgbW9ub3RvbmljIGNsb2NrIChtcykuIERlZmF1bHRzIHRvIGBwZXJmb3JtYW5jZS5ub3dgLiAqL1xuICBub3c/OiAoKSA9PiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5QmdtKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEJnbVBsYXlPcHRpb25zIHtcbiAgbG9vcD86IGJvb2xlYW47XG4gIC8qKiBQZXItdHJhY2sgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBPcHRpb25hbCBmYWRlLWluL291dCBkdXJhdGlvbiBpbiBtcy4gRGVmYXVsdCAwLiAqL1xuICBmYWRlTXM/OiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5U2Z4KCkuICovXG5leHBvcnQgaW50ZXJmYWNlIFNmeFBsYXlPcHRpb25zIHtcbiAgLyoqIFBlci1wbGF5IGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogQmFzZSBwbGF5YmFjayByYXRlLiBEZWZhdWx0IDEuICovXG4gIHJhdGU/OiBudW1iZXI7XG4gIC8qKiBSYW5kb20gXHUwMEIxIHBsYXliYWNrIHJhdGUgc3ByZWFkIChlLmcuIDAuMDggXHUyMTkyIFtyYXRlLTAuMDgsIHJhdGUrMC4wOF0pLiAqL1xuICBqaXR0ZXI/OiBudW1iZXI7XG4gIC8qKiBNaW5pbXVtIG1zIGJldHdlZW4gcGxheXMgb2YgdGhlIHNhbWUga2V5LiBEZWZhdWx0cyB0byBgZGVmYXVsdFNmeE1pbkdhcE1zYC4gKi9cbiAgbWluR2FwTXM/OiBudW1iZXI7XG59XG5cbi8qKiBIYW5kbGUgcmV0dXJuZWQgYnkgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9NYW5hZ2VyIHtcbiAgLyoqIFVubG9ja2VkIEF1ZGlvQ29udGV4dCAobnVsbCBiZWZvcmUgZmlyc3QgdW5sb2NrIG9yIHdoZW4gdW5zdXBwb3J0ZWQpLiAqL1xuICByZWFkb25seSBjb250ZXh0OiBBdWRpb0NvbnRleHQgfCBudWxsO1xuICAvKiogQkdNIGdhaW4gYnVzIGZvciBjdXN0b20gcm91dGluZy4gKi9cbiAgcmVhZG9ubHkgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogU0ZYIGdhaW4gYnVzIGZvciBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocy4gKi9cbiAgcmVhZG9ubHkgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogTGF6aWx5IGNyZWF0ZXMgYW5kIHJlc3VtZXMgdGhlIEF1ZGlvQ29udGV4dDsgc2FmZSB0byBjYWxsIHJlcGVhdGVkbHkuICovXG4gIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+O1xuICAvKiogUHJlbG9hZHMgbmFtZWQgYXVkaW8gVVJMcyBpbiBwYXJhbGxlbDsgbmV2ZXIgcmVqZWN0cyBvbiBtaXNzaW5nIGZpbGVzLiAqL1xuICBsb2FkKFxuICAgIHRyYWNrczogUmVjb3JkPHN0cmluZywgc3RyaW5nIHwgVVJMPixcbiAgKTogUHJvbWlzZTx7bG9hZGVkOiBzdHJpbmdbXTsgZmFpbGVkOiBzdHJpbmdbXX0+O1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBsb29waW5nIEJHTS4gKi9cbiAgcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogQmdtUGxheU9wdGlvbnMpOiB2b2lkO1xuICAvKiogU3RvcHMgYWN0aXZlIEJHTSAod2l0aCBvcHRpb25hbCBmYWRlLW91dCBpbiBtcykuICovXG4gIHN0b3BCZ20oZmFkZU1zPzogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgYSBvbmUtc2hvdCBTRlguICovXG4gIHBsYXlTZngoa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IFNmeFBsYXlPcHRpb25zKTogdm9pZDtcbiAgc2V0TXV0ZWQobXV0ZWQ6IGJvb2xlYW4pOiB2b2lkO1xuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW47XG4gIGlzTXV0ZWQoKTogYm9vbGVhbjtcbiAgc2V0QmdtVm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgc2V0U2Z4Vm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFN0b3BzIGF1ZGlvLCByZW1vdmVzIGdlc3R1cmUgbGlzdGVuZXJzLCBhbmQgY2xvc2VzIHRoZSBBdWRpb0NvbnRleHQuICovXG4gIGRpc3Bvc2UoKTogdm9pZDtcbn1cblxuZnVuY3Rpb24gY2xhbXAwMSh2OiBudW1iZXIpOiBudW1iZXIge1xuICByZXR1cm4gTnVtYmVyLmlzRmluaXRlKHYpID8gTWF0aC5taW4oMSwgTWF0aC5tYXgoMCwgdikpIDogMDtcbn1cblxuYXN5bmMgZnVuY3Rpb24gcmVhZFNhdmVkTXV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8Ym9vbGVhbiB8IG51bGw+IHtcbiAgY29uc3QgdmFsID0gYXdhaXQgbG9hZFN0YXRlPGJvb2xlYW4gfCBudWxsPihrZXksIG51bGwpO1xuICByZXR1cm4gdHlwZW9mIHZhbCA9PT0gJ2Jvb2xlYW4nID8gdmFsIDogbnVsbDtcbn1cblxuZnVuY3Rpb24gd3JpdGVTYXZlZE11dGUoa2V5OiBzdHJpbmcsIG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gIHZvaWQgc2F2ZVN0YXRlKGtleSwgbXV0ZWQpO1xufVxuXG4vKiogQ3JlYXRlcyBhbiBlbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIG1hbmFnZXIgd2l0aCBhdXRvbWF0aWMgZ2VzdHVyZSB1bmxvY2suICovXG5leHBvcnQgZnVuY3Rpb24gY3JlYXRlQXVkaW8ob3B0aW9uczogQXVkaW9PcHRpb25zID0ge30pOiBBdWRpb01hbmFnZXIge1xuICBsZXQgYmdtVm9sdW1lID0gY2xhbXAwMShvcHRpb25zLmJnbVZvbHVtZSA/PyAwLjUpO1xuICBsZXQgc2Z4Vm9sdW1lID0gY2xhbXAwMShvcHRpb25zLnNmeFZvbHVtZSA/PyAwLjgpO1xuICBsZXQgbXV0ZWQgPSBCb29sZWFuKG9wdGlvbnMubXV0ZWQgPz8gZmFsc2UpO1xuICBjb25zdCBtdXRlU3RvcmFnZUtleSA9IG9wdGlvbnMubXV0ZVN0b3JhZ2VLZXk7XG4gIGNvbnN0IGRlZmF1bHRTZnhNaW5HYXBNcyA9IE1hdGgubWF4KDAsIG9wdGlvbnMuZGVmYXVsdFNmeE1pbkdhcE1zID8/IDQwKTtcbiAgY29uc3Qgbm93ID0gb3B0aW9ucy5ub3cgPz8gKCgpID0+IHBlcmZvcm1hbmNlLm5vdygpKTtcblxuICBsZXQgY3R4OiBBdWRpb0NvbnRleHQgfCBudWxsID0gbnVsbDtcbiAgbGV0IG1hc3RlckdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGxldCBtdXRlRXhwbGljaXRseVNldCA9IGZhbHNlO1xuXG4gIGNvbnN0IHJhd0J5dGVzID0gbmV3IE1hcDxzdHJpbmcsIEFycmF5QnVmZmVyPigpO1xuICBjb25zdCBkZWNvZGVkID0gbmV3IE1hcDxzdHJpbmcsIEF1ZGlvQnVmZmVyPigpO1xuICBjb25zdCBwZW5kaW5nTG9hZHMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTx2b2lkPj4oKTtcbiAgY29uc3QgcmVnaXN0ZXJlZEtleXMgPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgY29uc3QgcGVuZGluZ0RlY29kZXMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+PigpO1xuICBjb25zdCBsYXN0U2Z4QXQgPSBuZXcgTWFwPHN0cmluZywgbnVtYmVyPigpO1xuXG4gIGxldCBjdXJyZW50QmdtOiB7XG4gICAga2V5OiBzdHJpbmc7XG4gICAgc291cmNlOiBBdWRpb0J1ZmZlclNvdXJjZU5vZGU7XG4gICAgZ2FpbjogR2Fpbk5vZGU7XG4gIH0gfCBudWxsID0gbnVsbDtcbiAgbGV0IHBlbmRpbmdCZ206IHtrZXk6IHN0cmluZzsgb3B0czogQmdtUGxheU9wdGlvbnN9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBsb2FkaW5nQmdtS2V5OiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdlbmVyYXRpb24gPSAwO1xuXG4gIGlmIChtdXRlU3RvcmFnZUtleSkge1xuICAgIHZvaWQgcmVhZFNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSkudGhlbigoc2F2ZWQpID0+IHtcbiAgICAgIGlmICghZGlzcG9zZWQgJiYgIW11dGVFeHBsaWNpdGx5U2V0ICYmIHNhdmVkICE9PSBudWxsKSB7XG4gICAgICAgIG11dGVkID0gc2F2ZWQ7XG4gICAgICAgIHN5bmNHYWlucygpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gc3luY0dhaW5zKCk6IHZvaWQge1xuICAgIGlmIChtYXN0ZXJHYWluKSBtYXN0ZXJHYWluLmdhaW4udmFsdWUgPSBtdXRlZCA/IDAgOiAxO1xuICAgIGlmIChiZ21HYWluKSBiZ21HYWluLmdhaW4udmFsdWUgPSBiZ21Wb2x1bWU7XG4gICAgaWYgKHNmeEdhaW4pIHNmeEdhaW4uZ2Fpbi52YWx1ZSA9IHNmeFZvbHVtZTtcbiAgfVxuXG4gIGZ1bmN0aW9uIGVuc3VyZUNvbnRleHQoKTogQXVkaW9Db250ZXh0IHwgbnVsbCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBpZiAoY3R4KSByZXR1cm4gY3R4O1xuICAgIGNvbnN0IGN0b3IgPVxuICAgICAgb3B0aW9ucy5jcmVhdGVDb250ZXh0ID8/XG4gICAgICAoKCkgPT4ge1xuICAgICAgICBjb25zdCBBdWRpb0N0eCA9XG4gICAgICAgICAgZ2xvYmFsVGhpcy5BdWRpb0NvbnRleHQgPz9cbiAgICAgICAgICAoZ2xvYmFsVGhpcyBhcyB7d2Via2l0QXVkaW9Db250ZXh0PzogdHlwZW9mIEF1ZGlvQ29udGV4dH0pXG4gICAgICAgICAgICAud2Via2l0QXVkaW9Db250ZXh0O1xuICAgICAgICBpZiAoIUF1ZGlvQ3R4KSB0aHJvdyBuZXcgRXJyb3IoJ0F1ZGlvQ29udGV4dCB1bmF2YWlsYWJsZScpO1xuICAgICAgICByZXR1cm4gbmV3IEF1ZGlvQ3R4KCk7XG4gICAgICB9KTtcbiAgICB0cnkge1xuICAgICAgY3R4ID0gY3RvcigpO1xuICAgICAgbWFzdGVyR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIHNmeEdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgc2Z4R2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgbWFzdGVyR2Fpbi5jb25uZWN0KGN0eC5kZXN0aW5hdGlvbik7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSBjYXRjaCB7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gZmV0Y2hCeXRlcyh1cmw6IHN0cmluZyB8IFVSTCk6IFByb21pc2U8QXJyYXlCdWZmZXIgfCBudWxsPiB7XG4gICAgdHJ5IHtcbiAgICAgIC8vIFBsYWluIHN0cmluZyBmZXRjaCgpIHdvcmtzIGluc2lkZSB0aGUgYmxvYjogcHJldmlldyBpZnJhbWUgYnJpZGdlLlxuICAgICAgY29uc3QgcmVzID0gYXdhaXQgZmV0Y2goU3RyaW5nKHVybCkpO1xuICAgICAgaWYgKCFyZXMub2spIHJldHVybiBudWxsO1xuICAgICAgcmV0dXJuIGF3YWl0IHJlcy5hcnJheUJ1ZmZlcigpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gcmVzb2x2ZUJ1ZmZlcihrZXlPclVybDogc3RyaW5nKTogUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGNvbnN0IGNhY2hlZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoY2FjaGVkKSByZXR1cm4gY2FjaGVkO1xuICAgIGNvbnN0IGluZmxpZ2h0ID0gcGVuZGluZ0RlY29kZXMuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoaW5mbGlnaHQpIHJldHVybiBpbmZsaWdodDtcblxuICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgdHJ5IHtcbiAgICAgICAgY29uc3QgcGVuZGluZ0xvYWQgPSBwZW5kaW5nTG9hZHMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKHBlbmRpbmdMb2FkKSB7XG4gICAgICAgICAgYXdhaXQgcGVuZGluZ0xvYWQ7XG4gICAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBhZnRlckxvYWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgICAgICAgaWYgKGFmdGVyTG9hZCkgcmV0dXJuIGFmdGVyTG9hZDtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuIG51bGw7XG4gICAgICAgIGxldCBieXRlcyA9IHJhd0J5dGVzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmICghYnl0ZXMpIHtcbiAgICAgICAgICBpZiAocmVnaXN0ZXJlZEtleXMuaGFzKGtleU9yVXJsKSkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgZmV0Y2hlZCA9IGF3YWl0IGZldGNoQnl0ZXMoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmICghZmV0Y2hlZCB8fCBkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgYnl0ZXMgPSBmZXRjaGVkO1xuICAgICAgICB9XG4gICAgICAgIC8vIFNsaWNlIHNvIGRlY29kZUF1ZGlvRGF0YSBkZXRhY2hpbmcgdGhlIGJ1ZmZlciBkb2VzIG5vdCBjb3JydXB0IGNhY2hlLlxuICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBhdWRpb0N0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICBkZWNvZGVkLnNldChrZXlPclVybCwgYnVmKTtcbiAgICAgICAgcmV0dXJuIGJ1ZjtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgIH0gZmluYWxseSB7XG4gICAgICAgIHBlbmRpbmdEZWNvZGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICB9XG4gICAgfSkoKTtcbiAgICBwZW5kaW5nRGVjb2Rlcy5zZXQoa2V5T3JVcmwsIHRhc2spO1xuICAgIHJldHVybiB0YXNrO1xuICB9XG5cbiAgZnVuY3Rpb24gc3RvcEJnbShmYWRlTXMgPSAwKTogdm9pZCB7XG4gICAgYmdtR2VuZXJhdGlvbisrO1xuICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgIGlmICghY3VycmVudEJnbSkgcmV0dXJuO1xuICAgIGNvbnN0IGFjdGl2ZSA9IGN1cnJlbnRCZ207XG4gICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgdHJ5IHtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGN0eCAmJiBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uY2FuY2VsU2NoZWR1bGVkVmFsdWVzPy4odCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LihhY3RpdmUuZ2Fpbi5nYWluLnZhbHVlLCB0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCh0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AoKTtcbiAgICAgIH1cbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIFNvdXJjZSBtYXkgYWxyZWFkeSBoYXZlIGVuZGVkLlxuICAgIH1cbiAgfVxuXG4gIGZ1bmN0aW9uIHN0YXJ0QmdtTm93KGtleTogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucywgZ2VuOiBudW1iZXIpOiB2b2lkIHtcbiAgICBsb2FkaW5nQmdtS2V5ID0ga2V5O1xuICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXkpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgaWYgKGdlbiA9PT0gYmdtR2VuZXJhdGlvbiAmJiBsb2FkaW5nQmdtS2V5ID09PSBrZXkpIHtcbiAgICAgICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgICB9XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgZ2VuICE9PSBiZ21HZW5lcmF0aW9uIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhYmdtR2Fpbikge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAoY3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgICBwZW5kaW5nQmdtID0ge2tleSwgb3B0c307XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgY29uc3QgdGFyZ2V0Vm9sID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICBzb3VyY2UubG9vcCA9IG9wdHMubG9vcCA/PyB0cnVlO1xuICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3QoYmdtR2Fpbik7XG4gICAgICBjb25zdCBmYWRlTXMgPSBNYXRoLm1heCgwLCBvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LigwLCB0KTtcbiAgICAgICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKHRhcmdldFZvbCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gdGFyZ2V0Vm9sO1xuICAgICAgfVxuICAgICAgc291cmNlLm9uZW5kZWQgPSAoKSA9PiB7XG4gICAgICAgIGlmIChjdXJyZW50QmdtPy5zb3VyY2UgPT09IHNvdXJjZSkge1xuICAgICAgICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgICAgICB9XG4gICAgICB9O1xuICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICBjdXJyZW50QmdtID0ge2tleSwgc291cmNlLCBnYWlufTtcbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMgPSB7fSk6IHZvaWQge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGlmIChjdXJyZW50QmdtPy5rZXkgPT09IGtleU9yVXJsIHx8IGxvYWRpbmdCZ21LZXkgPT09IGtleU9yVXJsKSByZXR1cm47XG4gICAgc3RvcEJnbShvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICBjb25zdCBnZW4gPSArK2JnbUdlbmVyYXRpb247XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHBlbmRpbmdCZ20gPSB7a2V5OiBrZXlPclVybCwgb3B0c307XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHN0YXJ0QmdtTm93KGtleU9yVXJsLCBvcHRzLCBnZW4pO1xuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gdW5sb2NrKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHgpIHJldHVybjtcbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICB0cnkge1xuICAgICAgICBhd2FpdCBhdWRpb0N0eC5yZXN1bWUoKTtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgfVxuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3J1bm5pbmcnKSB7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgaWYgKHBlbmRpbmdCZ20gJiYgIWRpc3Bvc2VkKSB7XG4gICAgICAgIGNvbnN0IHtrZXksIG9wdHN9ID0gcGVuZGluZ0JnbTtcbiAgICAgICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgICAgIHN0YXJ0QmdtTm93KGtleSwgb3B0cywgYmdtR2VuZXJhdGlvbik7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGlmICh3aW4/LmFkZEV2ZW50TGlzdGVuZXIpIHtcbiAgICBjb25zdCBvbkdlc3R1cmUgPSAoKSA9PiB7XG4gICAgICB2b2lkIHVubG9jaygpO1xuICAgIH07XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gIH1cblxuICByZXR1cm4ge1xuICAgIGdldCBjb250ZXh0KCkge1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9LFxuICAgIGdldCBiZ21HYWluKCkge1xuICAgICAgcmV0dXJuIGJnbUdhaW47XG4gICAgfSxcbiAgICBnZXQgc2Z4R2FpbigpIHtcbiAgICAgIHJldHVybiBzZnhHYWluO1xuICAgIH0sXG4gICAgdW5sb2NrLFxuICAgIGFzeW5jIGxvYWQodHJhY2tzKSB7XG4gICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiB7bG9hZGVkOiBbXSwgZmFpbGVkOiBPYmplY3Qua2V5cyh0cmFja3MpfTtcbiAgICAgIGNvbnN0IGxvYWRlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGNvbnN0IGZhaWxlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgICBPYmplY3QuZW50cmllcyh0cmFja3MpLm1hcCgoW2tleSwgdXJsXSkgPT4ge1xuICAgICAgICAgIHJlZ2lzdGVyZWRLZXlzLmFkZChrZXkpO1xuICAgICAgICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgICAgICAgY29uc3QgYnl0ZXMgPSBhd2FpdCBmZXRjaEJ5dGVzKHVybCk7XG4gICAgICAgICAgICBpZiAoIWJ5dGVzIHx8IGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGlmIChjdHgpIHtcbiAgICAgICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBjdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgICAgICAgICBpZiAoZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIGRlY29kZWQuc2V0KGtleSwgYnVmKTtcbiAgICAgICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfSBjYXRjaCB7XG4gICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHJhd0J5dGVzLnNldChrZXksIGJ5dGVzKTtcbiAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgfSkoKTtcbiAgICAgICAgICBjb25zdCB0cmFja2VkID0gdGFzay5maW5hbGx5KCgpID0+IHtcbiAgICAgICAgICAgIGlmIChwZW5kaW5nTG9hZHMuZ2V0KGtleSkgPT09IHRyYWNrZWQpIHtcbiAgICAgICAgICAgICAgcGVuZGluZ0xvYWRzLmRlbGV0ZShrZXkpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH0pO1xuICAgICAgICAgIHBlbmRpbmdMb2Fkcy5zZXQoa2V5LCB0cmFja2VkKTtcbiAgICAgICAgICByZXR1cm4gdHJhY2tlZDtcbiAgICAgICAgfSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHtsb2FkZWQsIGZhaWxlZH07XG4gICAgfSxcbiAgICBwbGF5QmdtLFxuICAgIHN0b3BCZ20sXG4gICAgcGxheVNmeChrZXlPclVybCwgb3B0cyA9IHt9KSB7XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQpIHJldHVybjtcbiAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcgfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgIGNvbnN0IG1pbkdhcCA9IG9wdHMubWluR2FwTXMgPz8gZGVmYXVsdFNmeE1pbkdhcE1zO1xuICAgICAgY29uc3QgdCA9IG5vdygpO1xuICAgICAgY29uc3QgcHJldiA9IGxhc3RTZnhBdC5nZXQoa2V5T3JVcmwpO1xuICAgICAgaWYgKG1pbkdhcCA+IDAgJiYgcHJldiAhPT0gdW5kZWZpbmVkICYmIHQgLSBwcmV2IDwgbWluR2FwKSByZXR1cm47XG4gICAgICBsYXN0U2Z4QXQuc2V0KGtleU9yVXJsLCB0KTtcblxuICAgICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleU9yVXJsKS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgICBjb25zdCBiYXNlUmF0ZSA9IG9wdHMucmF0ZSA/PyAxO1xuICAgICAgICBjb25zdCBqaXR0ZXIgPSBvcHRzLmppdHRlciA/PyAwO1xuICAgICAgICBpZiAoc291cmNlLnBsYXliYWNrUmF0ZSkge1xuICAgICAgICAgIHNvdXJjZS5wbGF5YmFja1JhdGUudmFsdWUgPVxuICAgICAgICAgICAgaml0dGVyID4gMFxuICAgICAgICAgICAgICA/IE1hdGgubWF4KDAuMjUsIGJhc2VSYXRlICsgKE1hdGgucmFuZG9tKCkgKiAyIC0gMSkgKiBqaXR0ZXIpXG4gICAgICAgICAgICAgIDogYmFzZVJhdGU7XG4gICAgICAgIH1cbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICAgIGdhaW4uY29ubmVjdChzZnhHYWluKTtcbiAgICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICB9KTtcbiAgICB9LFxuICAgIHNldE11dGVkKG5leHQpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gQm9vbGVhbihuZXh0KTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgIH0sXG4gICAgdG9nZ2xlTXV0ZSgpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gIW11dGVkO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgICByZXR1cm4gbXV0ZWQ7XG4gICAgfSxcbiAgICBpc011dGVkOiAoKSA9PiBtdXRlZCxcbiAgICBzZXRCZ21Wb2x1bWUodm9sdW1lKSB7XG4gICAgICBiZ21Wb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIHNldFNmeFZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIHNmeFZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgZGlzcG9zZSgpIHtcbiAgICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICAgIHN0b3BCZ20oKTtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBjb25zdCB0b0Nsb3NlID0gY3R4O1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIG1hc3RlckdhaW4gPSBudWxsO1xuICAgICAgYmdtR2FpbiA9IG51bGw7XG4gICAgICBzZnhHYWluID0gbnVsbDtcbiAgICAgIHZvaWQgdG9DbG9zZT8uY2xvc2U/LigpLmNhdGNoKCgpID0+IHt9KTtcbiAgICB9LFxuICB9O1xufVxuIiwgImltcG9ydCB7IGNyZWF0ZUF1ZGlvLCB0eXBlIEF1ZGlvTWFuYWdlciB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvYXVkaW8nO1xuXG5leHBvcnQgY2xhc3MgR2FtZUF1ZGlvIHtcbiAgcHJpdmF0ZSByZWFkb25seSBtYW5hZ2VyOiBBdWRpb01hbmFnZXI7XG4gIHByaXZhdGUgbG9hZGVkID0gZmFsc2U7XG4gIHByaXZhdGUgYmdtU3RhcnRlZCA9IGZhbHNlO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHRoaXMubWFuYWdlciA9IGNyZWF0ZUF1ZGlvKHtcbiAgICAgIGJnbVZvbHVtZTogMC4zNCxcbiAgICAgIHNmeFZvbHVtZTogMC42NSxcbiAgICAgIG11dGVTdG9yYWdlS2V5OiAndHJhbnNmdXNpb25fdmF1bHRfbXV0ZWQnLFxuICAgICAgZGVmYXVsdFNmeE1pbkdhcE1zOiA0NSxcbiAgICB9KTtcbiAgfVxuXG4gIGFzeW5jIGluaXQoKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKHRoaXMubG9hZGVkKSByZXR1cm47XG4gICAgdGhpcy5sb2FkZWQgPSB0cnVlO1xuICAgIGF3YWl0IHRoaXMubWFuYWdlci5sb2FkKHtcbiAgICAgIGJnbTogJ2Fzc2V0cy9hdWRpby9iZ21fdHJhdW1hX3B1bHNlLm1wMycsXG4gICAgICBnYXRlOiAnYXNzZXRzL2F1ZGlvL3NmeF9nYXRlX2NsaWNrLndhdicsXG4gICAgICBvazogJ2Fzc2V0cy9hdWRpby9zZnhfdHJhbnNmdXNlX29rLndhdicsXG4gICAgICBzdGFiaWxpemVkOiAnYXNzZXRzL2F1ZGlvL3NmeF9wYXRpZW50X3N0YWJpbGl6ZWQud2F2JyxcbiAgICAgIHJlamVjdDogJ2Fzc2V0cy9hdWRpby9zZnhfcmVqZWN0X3NhZmUud2F2JyxcbiAgICAgIHNwbGF0OiAnYXNzZXRzL2F1ZGlvL3NmeF9hbnRpYm9keV9zcGxhdC53YXYnLFxuICAgICAgYWxhcm06ICdhc3NldHMvYXVkaW8vc2Z4X2FsYXJtX3B1bHNlLndhdicsXG4gICAgICBnYW1lb3ZlcjogJ2Fzc2V0cy9hdWRpby9zZnhfZ2FtZW92ZXIud2F2JyxcbiAgICB9KTtcbiAgfVxuXG4gIHVubG9ja0FuZFN0YXJ0QmdtKCk6IHZvaWQge1xuICAgIHRoaXMubWFuYWdlci51bmxvY2soKTtcbiAgICBpZiAoIXRoaXMuYmdtU3RhcnRlZCkge1xuICAgICAgdGhpcy5iZ21TdGFydGVkID0gdHJ1ZTtcbiAgICAgIHRoaXMubWFuYWdlci5wbGF5QmdtKCdiZ20nLCB7IGxvb3A6IHRydWUsIHZvbHVtZTogMC4zNCwgZmFkZU1zOiA2MDAgfSk7XG4gICAgfVxuICB9XG5cbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuIHtcbiAgICB0aGlzLm1hbmFnZXIudW5sb2NrKCk7XG4gICAgY29uc3QgbXV0ZWQgPSB0aGlzLm1hbmFnZXIudG9nZ2xlTXV0ZSgpO1xuICAgIGlmICghbXV0ZWQgJiYgIXRoaXMuYmdtU3RhcnRlZCkge1xuICAgICAgdGhpcy5iZ21TdGFydGVkID0gdHJ1ZTtcbiAgICAgIHRoaXMubWFuYWdlci5wbGF5QmdtKCdiZ20nLCB7IGxvb3A6IHRydWUsIHZvbHVtZTogMC4zNCwgZmFkZU1zOiA0MDAgfSk7XG4gICAgfVxuICAgIHJldHVybiBtdXRlZDtcbiAgfVxuXG4gIGlzTXV0ZWQoKTogYm9vbGVhbiB7XG4gICAgcmV0dXJuIHRoaXMubWFuYWdlci5pc011dGVkKCk7XG4gIH1cblxuICBwbGF5R2F0ZUNsaWNrKCk6IHZvaWQge1xuICAgIHRoaXMubWFuYWdlci5wbGF5U2Z4KCdnYXRlJywgeyB2b2x1bWU6IDAuNTUsIHJhdGU6IDEuMCwgaml0dGVyOiAwLjA1IH0pO1xuICB9XG5cbiAgcGxheVRyYW5zZnVzZU9rKGNvbWJvOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCByYXRlID0gTWF0aC5taW4oMS4zMiwgMC45OCArIGNvbWJvICogMC4wNDUpO1xuICAgIHRoaXMubWFuYWdlci5wbGF5U2Z4KCdvaycsIHsgdm9sdW1lOiAwLjcyLCByYXRlLCBqaXR0ZXI6IDAuMDIgfSk7XG4gIH1cblxuICBwbGF5UGF0aWVudFN0YWJpbGl6ZWQoKTogdm9pZCB7XG4gICAgdGhpcy5tYW5hZ2VyLnBsYXlTZngoJ3N0YWJpbGl6ZWQnLCB7IHZvbHVtZTogMC44LCByYXRlOiAxLjAgfSk7XG4gIH1cblxuICBwbGF5U2FmZVJlamVjdCgpOiB2b2lkIHtcbiAgICB0aGlzLm1hbmFnZXIucGxheVNmeCgncmVqZWN0JywgeyB2b2x1bWU6IDAuNTUsIHJhdGU6IDEuMCwgaml0dGVyOiAwLjA0IH0pO1xuICB9XG5cbiAgcGxheUFudGlib2R5U3BsYXQoKTogdm9pZCB7XG4gICAgdGhpcy5tYW5hZ2VyLnBsYXlTZngoJ3NwbGF0JywgeyB2b2x1bWU6IDAuODIsIHJhdGU6IDEuMCwgaml0dGVyOiAwLjAzIH0pO1xuICB9XG5cbiAgcGxheUFsYXJtUHVsc2UoKTogdm9pZCB7XG4gICAgdGhpcy5tYW5hZ2VyLnBsYXlTZngoJ2FsYXJtJywgeyB2b2x1bWU6IDAuNDIsIHJhdGU6IDEuMCwgbWluR2FwTXM6IDc1MCB9KTtcbiAgfVxuXG4gIHBsYXlHYW1lT3ZlcigpOiB2b2lkIHtcbiAgICB0aGlzLm1hbmFnZXIucGxheVNmeCgnZ2FtZW92ZXInLCB7IHZvbHVtZTogMC43NSwgcmF0ZTogMS4wIH0pO1xuICB9XG59XG4iLCAiaW1wb3J0IFBoYXNlciBmcm9tICdwaGFzZXInO1xuaW1wb3J0IHR5cGUgeyBCbG9vZFR5cGUsIEdhbWVTY3JlZW4sIEdhbWVTdGF0ZVNuYXBzaG90LCBHYXRlUm91dGUsIFBhdGllbnRPcmRlciB9IGZyb20gJy4uL3R5cGVzJztcbmltcG9ydCB7XG4gIGNyZWF0ZVBhdGllbnRPcmRlcixcbiAgZm9ybWF0U2hvcnRBY2NlcHRzSGludCxcbiAgZ2V0SW5jb21wYXRpYmlsaXR5UmVhc29uLFxuICBpc0NvbXBhdGlibGUsXG4gIHBpY2tOZXh0RG9ub3JCYWcsXG59IGZyb20gJy4uL2Jsb29kTG9naWMnO1xuaW1wb3J0IHsgYmFkZ2VUZXh0dXJlS2V5LCBlbnN1cmVCbG9vZEJhZGdlVGV4dHVyZXMgfSBmcm9tICcuLi90b2tlblJlbmRlcmVyJztcbmltcG9ydCB0eXBlIHsgR2FtZUF1ZGlvIH0gZnJvbSAnLi4vYXVkaW9NYW5hZ2VyJztcblxuaW50ZXJmYWNlIEJhZ1J1bnRpbWUge1xuICBpZDogbnVtYmVyO1xuICBibG9vZFR5cGU6IEJsb29kVHlwZTtcbiAgY29udGFpbmVyOiBQaGFzZXIuR2FtZU9iamVjdHMuQ29udGFpbmVyO1xuICBiYWdTcHJpdGU6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgYmFkZ2VTcHJpdGU6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgZ2xvd1Jpbmc6IFBoYXNlci5HYW1lT2JqZWN0cy5BcmM7XG4gIHN0YXRlOiAnYmVsdCcgfCAncm91dGluZ190cmFuc2Z1c2UnIHwgJ3JvdXRpbmdfZGl2ZXJ0JztcbiAgcHJvZ3Jlc3M6IG51bWJlcjsgLy8gMC4uMSBhbG9uZyBiZWx0IG9yIGFsb25nIGNodXRlXG4gIHN0YXJ0WDogbnVtYmVyO1xuICBzdGFydFk6IG51bWJlcjtcbn1cblxuaW50ZXJmYWNlIEdvb1NwbGF0IHtcbiAgc3ByaXRlOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIGJhc2VTY2FsZTogbnVtYmVyO1xuICBwaGFzZTogbnVtYmVyO1xufVxuXG5pbnRlcmZhY2UgRmxvYXRpbmdDYWxsb3V0IHtcbiAgdGV4dDogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIGxpZmU6IG51bWJlcjtcbiAgbWF4TGlmZTogbnVtYmVyO1xuICB2eTogbnVtYmVyO1xufVxuXG5pbnRlcmZhY2UgU2NlbmVMYXlvdXQge1xuICB3OiBudW1iZXI7XG4gIGg6IG51bWJlcjtcbiAgY29tcGFjdDogYm9vbGVhbjtcbiAgaHVkSDogbnVtYmVyO1xuICBiZWx0WTogbnVtYmVyO1xuICBiZWx0SDogbnVtYmVyO1xuICBiZWx0U3RhcnRYOiBudW1iZXI7XG4gIGdhdGVYOiBudW1iZXI7XG4gIGJheVg6IG51bWJlcjtcbiAgYmF5WTogbnVtYmVyO1xuICBjaHV0ZVg6IG51bWJlcjtcbiAgY2h1dGVZOiBudW1iZXI7XG4gIHBhdGllbnRYOiBudW1iZXI7XG4gIHBhdGllbnRZOiBudW1iZXI7XG4gIHBhdGllbnRXOiBudW1iZXI7XG4gIHBhdGllbnRIOiBudW1iZXI7XG4gIGJhZ1NjYWxlOiBudW1iZXI7XG4gIGJheVNjYWxlOiBudW1iZXI7XG59XG5cbmV4cG9ydCBpbnRlcmZhY2UgU2NlbmVDYWxsYmFja3Mge1xuICBvblNjcmVlbkNoYW5nZTogKHNjcmVlbjogR2FtZVNjcmVlbiwgc25hcHNob3Q6IEdhbWVTdGF0ZVNuYXBzaG90KSA9PiB2b2lkO1xuICBvblNjb3JlTWlsZXN0b25lOiAoYmVzdFNjb3JlOiBudW1iZXIpID0+IHZvaWQ7XG4gIG9uUmVhZHk6ICgpID0+IHZvaWQ7XG59XG5cbmV4cG9ydCBjbGFzcyBHYW1lU2NlbmUgZXh0ZW5kcyBQaGFzZXIuU2NlbmUge1xuICBwcml2YXRlIGF1ZGlvITogR2FtZUF1ZGlvO1xuICBwcml2YXRlIGNhbGxiYWNrcyE6IFNjZW5lQ2FsbGJhY2tzO1xuXG4gIC8vIERldGVybWluaXN0aWMgUFJORyBmb3IgY2xlYW4gc2ltdWxhdGlvblxuICBwcml2YXRlIHJuZ1NlZWQgPSAxMzM3NDI7XG5cbiAgLy8gQ29yZSBnYW1lIHN0YXRlXG4gIHByaXZhdGUgc2NyZWVuOiBHYW1lU2NyZWVuID0gJ3RpdGxlJztcbiAgcHJpdmF0ZSBwYXVzZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBzY29yZSA9IDA7XG4gIHByaXZhdGUgYmVzdFNjb3JlID0gMDtcbiAgcHJpdmF0ZSBzdGFiaWxpdHkgPSAxMDA7XG4gIHByaXZhdGUgY29tYm8gPSAwO1xuICBwcml2YXRlIGJlc3RDb21ibyA9IDA7XG4gIHByaXZhdGUgd2F2ZSA9IDE7XG4gIHByaXZhdGUgcGF0aWVudHNTdGFiaWxpemVkID0gMDtcbiAgcHJpdmF0ZSBwYXRpZW50Q291bnRlciA9IDA7XG4gIHByaXZhdGUgYWN0aXZlUGF0aWVudDogUGF0aWVudE9yZGVyIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgbmV4dFBhdGllbnQ6IFBhdGllbnRPcmRlciB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGdhdGVSb3V0ZTogR2F0ZVJvdXRlID0gJ3RyYW5zZnVzZSc7XG4gIHByaXZhdGUgYmVsdFNwZWVkTXVsdCA9IDEuMDtcbiAgcHJpdmF0ZSBjbG9nUmVtYWluaW5nID0gMDtcbiAgcHJpdmF0ZSBjbG9nRHVyYXRpb24gPSAyLjQ7XG4gIHByaXZhdGUgc3Bhd25UaW1lciA9IDA7XG4gIHByaXZhdGUgY29uc2VjdXRpdmVJbmNvbXBhdGlibGUgPSAwO1xuICBwcml2YXRlIGJhZ0lkQ291bnRlciA9IDA7XG4gIHByaXZhdGUgYmVsdFNjcm9sbE9mZnNldCA9IDA7XG4gIHByaXZhdGUgYWxhcm1QdWxzZVRpbWVyID0gMDtcbiAgcHJpdmF0ZSBlY2dQaGFzZSA9IDA7XG4gIHByaXZhdGUgc2hha2VUaW1lciA9IDA7XG4gIHByaXZhdGUgc2hha2VJbnRlbnNpdHkgPSAwO1xuICBwcml2YXRlIGdhbWVwYWRQcmV2VXAgPSBmYWxzZTtcbiAgcHJpdmF0ZSBnYW1lcGFkUHJldkRvd24gPSBmYWxzZTtcblxuICAvLyBMYXlvdXRcbiAgcHJpdmF0ZSBsYXlvdXQhOiBTY2VuZUxheW91dDtcblxuICAvLyBEaXNwbGF5IG9iamVjdHNcbiAgcHJpdmF0ZSBiZ0ltYWdlITogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcml2YXRlIHRyYWNrR2Z4ITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIGR5bmFtaWNCZWx0R2Z4ITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIGh1ZEdmeCE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBlbWVyZ2VuY3lHZnghOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgZWNnR2Z4ITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuXG4gIHByaXZhdGUgYmF5U3ByaXRlITogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcml2YXRlIGNodXRlU3ByaXRlITogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcml2YXRlIGdhdGVBcm1TcHJpdGUhOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG5cbiAgcHJpdmF0ZSBiYXlIaXRab25lITogUGhhc2VyLkdhbWVPYmplY3RzLlpvbmU7XG4gIHByaXZhdGUgY2h1dGVIaXRab25lITogUGhhc2VyLkdhbWVPYmplY3RzLlpvbmU7XG4gIHByaXZhdGUgYmF5QnRuTGFiZWwhOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgcHJpdmF0ZSBjaHV0ZUJ0bkxhYmVsITogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG5cbiAgLy8gSFVEIHRleHRzXG4gIHByaXZhdGUgaHVkU3RhYmlsaXR5TGFiZWwhOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgcHJpdmF0ZSBodWRTdGFiaWxpdHlWYWwhOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgcHJpdmF0ZSBodWRTY29yZUxhYmVsITogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHByaXZhdGUgaHVkU2NvcmVWYWwhOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgcHJpdmF0ZSBodWRDb21ib1ZhbCE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBwcml2YXRlIGh1ZFdhdmVWYWwhOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgcHJpdmF0ZSBodWRTcGVlZFZhbCE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBwcml2YXRlIGNsb2dUZXh0ITogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG5cbiAgLy8gUGF0aWVudCBtb25pdG9yIFVJXG4gIHByaXZhdGUgcGF0aWVudEhlYWRlclR4dCE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBwcml2YXRlIHBhdGllbnROZXh0VHh0ITogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHByaXZhdGUgcGF0aWVudEJhZGdlSW1nITogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcml2YXRlIHBhdGllbnRIaW50VHh0ITogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHByaXZhdGUgcGF0aWVudFVuaXRzVHh0ITogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHByaXZhdGUgcGF0aWVudFRpbWVyVHh0ITogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHByaXZhdGUgc2Nhbm5lckxhYmVsVHh0ITogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG5cbiAgLy8gQWN0aXZlIGVudGl0aWVzXG4gIHByaXZhdGUgYmFnczogQmFnUnVudGltZVtdID0gW107XG4gIHByaXZhdGUgZ29vU3BsYXRzOiBHb29TcGxhdFtdID0gW107XG4gIHByaXZhdGUgY2FsbG91dHM6IEZsb2F0aW5nQ2FsbG91dFtdID0gW107XG5cbiAgLy8gS2V5Ym9hcmQgYmluZGluZ3NcbiAgcHJpdmF0ZSBrZXlVcD86IFBoYXNlci5JbnB1dC5LZXlib2FyZC5LZXk7XG4gIHByaXZhdGUga2V5RG93bj86IFBoYXNlci5JbnB1dC5LZXlib2FyZC5LZXk7XG4gIHByaXZhdGUga2V5TGVmdD86IFBoYXNlci5JbnB1dC5LZXlib2FyZC5LZXk7XG4gIHByaXZhdGUga2V5UmlnaHQ/OiBQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuS2V5O1xuICBwcml2YXRlIGtleVc/OiBQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuS2V5O1xuICBwcml2YXRlIGtleVM/OiBQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuS2V5O1xuICBwcml2YXRlIGtleUE/OiBQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuS2V5O1xuICBwcml2YXRlIGtleUQ/OiBQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuS2V5O1xuICBwcml2YXRlIGtleVNwYWNlPzogUGhhc2VyLklucHV0LktleWJvYXJkLktleTtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICBzdXBlcih7IGtleTogJ0dhbWVTY2VuZScgfSk7XG4gIH1cblxuICBjb25maWd1cmUoYXVkaW86IEdhbWVBdWRpbywgY2FsbGJhY2tzOiBTY2VuZUNhbGxiYWNrcywgaW5pdGlhbEJlc3RTY29yZTogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpbyA9IGF1ZGlvO1xuICAgIHRoaXMuY2FsbGJhY2tzID0gY2FsbGJhY2tzO1xuICAgIHRoaXMuYmVzdFNjb3JlID0gaW5pdGlhbEJlc3RTY29yZTtcbiAgfVxuXG4gIHNldEJlc3RTY29yZShiZXN0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAoYmVzdCA+IHRoaXMuYmVzdFNjb3JlKSB0aGlzLmJlc3RTY29yZSA9IGJlc3Q7XG4gIH1cblxuICBwcmVsb2FkKCk6IHZvaWQge1xuICAgIHRoaXMubG9hZC5pbWFnZSgnbGFiX2Zsb29yJywgJ2Fzc2V0cy9iYWNrZ3JvdW5kcy9sYWJfZmxvb3IucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdibG9vZF9iYWcnLCAnYXNzZXRzL3Nwcml0ZXMvYmxvb2RfYmFnLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnYW50aWJvZHlfZ29vJywgJ2Fzc2V0cy9zcHJpdGVzL2FudGlib2R5X2dvby5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ3RyYW5zZnVzaW9uX2JheScsICdhc3NldHMvc3ByaXRlcy90cmFuc2Z1c2lvbl9iYXkucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdyZWplY3RfY2h1dGUnLCAnYXNzZXRzL3Nwcml0ZXMvcmVqZWN0X2NodXRlLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnZ2F0ZV9hcm0nLCAnYXNzZXRzL3Nwcml0ZXMvZ2F0ZV9hcm0ucG5nJyk7XG4gIH1cblxuICBjcmVhdGUoKTogdm9pZCB7XG4gICAgLy8gUmVzZXQgcGVyLXJ1biBjb2xsZWN0aW9ucyBvbiBzY2VuZSBjcmVhdGUvcmVzdGFydFxuICAgIHRoaXMuYmFncyA9IFtdO1xuICAgIHRoaXMuZ29vU3BsYXRzID0gW107XG4gICAgdGhpcy5jYWxsb3V0cyA9IFtdO1xuICAgIHRoaXMucGF1c2VkID0gZmFsc2U7XG5cbiAgICBlbnN1cmVCbG9vZEJhZGdlVGV4dHVyZXModGhpcyk7XG5cbiAgICAvLyAxLiBGdWxsLWJsZWVkIGxhYiBmbG9vciBiYWNrZ3JvdW5kXG4gICAgdGhpcy5iZ0ltYWdlID0gdGhpcy5hZGQuaW1hZ2UoMCwgMCwgJ2xhYl9mbG9vcicpLnNldE9yaWdpbigwLjUsIDAuNSkuc2V0RGVwdGgoMCk7XG5cbiAgICAvLyAyLiBTdGF0aWMgJiBkeW5hbWljIGNvbnZleW9yIHRyYWNrIGxheWVyc1xuICAgIHRoaXMudHJhY2tHZnggPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDIpO1xuICAgIHRoaXMuZHluYW1pY0JlbHRHZnggPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDMpO1xuXG4gICAgLy8gMy4gVHJhbnNmdXNpb24gQmF5ICYgUmVqZWN0IENodXRlIHBhZHNcbiAgICB0aGlzLmJheVNwcml0ZSA9IHRoaXMuYWRkLmltYWdlKDAsIDAsICd0cmFuc2Z1c2lvbl9iYXknKS5zZXREZXB0aCg0KTtcbiAgICB0aGlzLmNodXRlU3ByaXRlID0gdGhpcy5hZGQuaW1hZ2UoMCwgMCwgJ3JlamVjdF9jaHV0ZScpLnNldERlcHRoKDQpO1xuXG4gICAgLy8gNC4gTWVjaGFuaWNhbCBTb3J0ZXIgR2F0ZSBBcm0gKHBpdm90IGF0IHNlcnZvIGhpbmdlIGxlZnQtY2VudGVyKVxuICAgIHRoaXMuZ2F0ZUFybVNwcml0ZSA9IHRoaXMuYWRkLmltYWdlKDAsIDAsICdnYXRlX2FybScpLnNldE9yaWdpbigwLjE2LCAwLjUpLnNldERlcHRoKDEyKTtcblxuICAgIC8vIDUuIEludGVyYWN0aXZlIGhpdCB6b25lcyArIHRhY3RpbGUgYWN0aW9uIHBsYXRlcyBmb3IgVHJhbnNmdXNlIC8gRGl2ZXJ0XG4gICAgdGhpcy5iYXlIaXRab25lID0gdGhpcy5hZGQuem9uZSgwLCAwLCAxODAsIDE0MCkuc2V0SW50ZXJhY3RpdmUoeyB1c2VIYW5kQ3Vyc29yOiB0cnVlIH0pLnNldERlcHRoKDE4KTtcbiAgICB0aGlzLmNodXRlSGl0Wm9uZSA9IHRoaXMuYWRkLnpvbmUoMCwgMCwgMTgwLCAxNDApLnNldEludGVyYWN0aXZlKHsgdXNlSGFuZEN1cnNvcjogdHJ1ZSB9KS5zZXREZXB0aCgxOCk7XG5cbiAgICB0aGlzLmJheUhpdFpvbmUub24oJ3BvaW50ZXJkb3duJywgKCkgPT4ge1xuICAgICAgaWYgKHRoaXMuc2NyZWVuID09PSAncGxheWluZycgJiYgIXRoaXMucGF1c2VkKSB7XG4gICAgICAgIHRoaXMucm91dGVBY3Rpb24oJ3RyYW5zZnVzZScpO1xuICAgICAgfVxuICAgIH0pO1xuICAgIHRoaXMuY2h1dGVIaXRab25lLm9uKCdwb2ludGVyZG93bicsICgpID0+IHtcbiAgICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnICYmICF0aGlzLnBhdXNlZCkge1xuICAgICAgICB0aGlzLnJvdXRlQWN0aW9uKCdkaXZlcnQnKTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIHRoaXMuYmF5QnRuTGFiZWwgPSB0aGlzLmFkZC50ZXh0KDAsIDAsICdcdTI1QjIgVFJBTlNGVVNFJywge1xuICAgICAgZm9udEZhbWlseTogJ0NoYWtyYVBldGNoLCBzYW5zLXNlcmlmJyxcbiAgICAgIGZvbnRTaXplOiAnMTVweCcsXG4gICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgIGNvbG9yOiAnIzA2MWExZScsXG4gICAgICBiYWNrZ3JvdW5kQ29sb3I6ICcjMzZlMmQyJyxcbiAgICAgIHBhZGRpbmc6IHsgbGVmdDogMTAsIHJpZ2h0OiAxMCwgdG9wOiA1LCBib3R0b206IDUgfSxcbiAgICB9KS5zZXRPcmlnaW4oMC41KS5zZXREZXB0aCgxNik7XG5cbiAgICB0aGlzLmNodXRlQnRuTGFiZWwgPSB0aGlzLmFkZC50ZXh0KDAsIDAsICdcdTI1QkMgRElWRVJUJywge1xuICAgICAgZm9udEZhbWlseTogJ0NoYWtyYVBldGNoLCBzYW5zLXNlcmlmJyxcbiAgICAgIGZvbnRTaXplOiAnMTVweCcsXG4gICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgIGNvbG9yOiAnIzFiMTQwNCcsXG4gICAgICBiYWNrZ3JvdW5kQ29sb3I6ICcjZmZiNzAzJyxcbiAgICAgIHBhZGRpbmc6IHsgbGVmdDogMTIsIHJpZ2h0OiAxMiwgdG9wOiA1LCBib3R0b206IDUgfSxcbiAgICB9KS5zZXRPcmlnaW4oMC41KS5zZXREZXB0aCgxNik7XG5cbiAgICB0aGlzLnNjYW5uZXJMYWJlbFR4dCA9IHRoaXMuYWRkLnRleHQoMCwgMCwgJ0dBVEUgU0NBTk5FUicsIHtcbiAgICAgIGZvbnRGYW1pbHk6ICdTcGFjZU1vbm8sIG1vbm9zcGFjZScsXG4gICAgICBmb250U2l6ZTogJzEycHgnLFxuICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICBjb2xvcjogJyM2M2Y1ZTcnLFxuICAgIH0pLnNldE9yaWdpbigwLjUpLnNldERlcHRoKDE0KTtcblxuICAgIC8vIDYuIFBhdGllbnQgTW9uaXRvciBwYW5lbCBncmFwaGljcyAmIHRleHRzXG4gICAgdGhpcy5odWRHZnggPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDE1KTtcbiAgICB0aGlzLmVjZ0dmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoMTYpO1xuICAgIHRoaXMuZW1lcmdlbmN5R2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCgyNSk7XG5cbiAgICB0aGlzLnBhdGllbnRIZWFkZXJUeHQgPSB0aGlzLmFkZC50ZXh0KDAsIDAsICdUUkFVTUEtMDEnLCB7XG4gICAgICBmb250RmFtaWx5OiAnU3BhY2VNb25vLCBtb25vc3BhY2UnLFxuICAgICAgZm9udFNpemU6ICcxM3B4JyxcbiAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgY29sb3I6ICcjNTJmMGUwJyxcbiAgICB9KS5zZXRPcmlnaW4oMCwgMC41KS5zZXREZXB0aCgxNyk7XG5cbiAgICB0aGlzLnBhdGllbnROZXh0VHh0ID0gdGhpcy5hZGQudGV4dCgwLCAwLCAnTkVYVDogT1x1MjIxMicsIHtcbiAgICAgIGZvbnRGYW1pbHk6ICdTcGFjZU1vbm8sIG1vbm9zcGFjZScsXG4gICAgICBmb250U2l6ZTogJzEycHgnLFxuICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICBjb2xvcjogJyNiOGQ0ZTgnLFxuICAgIH0pLnNldE9yaWdpbigxLCAwLjUpLnNldERlcHRoKDE3KTtcblxuICAgIHRoaXMucGF0aWVudEJhZGdlSW1nID0gdGhpcy5hZGQuaW1hZ2UoMCwgMCwgYmFkZ2VUZXh0dXJlS2V5KCdBKycpKS5zZXREZXB0aCgxNyk7XG5cbiAgICB0aGlzLnBhdGllbnRIaW50VHh0ID0gdGhpcy5hZGQudGV4dCgwLCAwLCAnQWNjZXB0czogQS9PIChcdTAwQjEpJywge1xuICAgICAgZm9udEZhbWlseTogJ0NoYWtyYVBldGNoLCBzYW5zLXNlcmlmJyxcbiAgICAgIGZvbnRTaXplOiAnMTNweCcsXG4gICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgIGNvbG9yOiAnI2RiZTlmNCcsXG4gICAgICBhbGlnbjogJ2NlbnRlcicsXG4gICAgfSkuc2V0T3JpZ2luKDAuNSkuc2V0RGVwdGgoMTcpO1xuXG4gICAgdGhpcy5wYXRpZW50VW5pdHNUeHQgPSB0aGlzLmFkZC50ZXh0KDAsIDAsICdVTklUUzogMCAvIDInLCB7XG4gICAgICBmb250RmFtaWx5OiAnU3BhY2VNb25vLCBtb25vc3BhY2UnLFxuICAgICAgZm9udFNpemU6ICcxM3B4JyxcbiAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgY29sb3I6ICcjZmZmZmZmJyxcbiAgICB9KS5zZXRPcmlnaW4oMC41KS5zZXREZXB0aCgxNyk7XG5cbiAgICB0aGlzLnBhdGllbnRUaW1lclR4dCA9IHRoaXMuYWRkLnRleHQoMCwgMCwgJzE4LjBzJywge1xuICAgICAgZm9udEZhbWlseTogJ1NwYWNlTW9ubywgbW9ub3NwYWNlJyxcbiAgICAgIGZvbnRTaXplOiAnMTVweCcsXG4gICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgIGNvbG9yOiAnI2ZmZmZmZicsXG4gICAgfSkuc2V0T3JpZ2luKDAuNSkuc2V0RGVwdGgoMTcpO1xuXG4gICAgLy8gNy4gVG9wIEhVRCBUZXh0c1xuICAgIHRoaXMuaHVkU3RhYmlsaXR5TGFiZWwgPSB0aGlzLmFkZC50ZXh0KDAsIDAsICdTVEFCSUxJVFknLCB7XG4gICAgICBmb250RmFtaWx5OiAnQ2hha3JhUGV0Y2gsIHNhbnMtc2VyaWYnLFxuICAgICAgZm9udFNpemU6ICcxMnB4JyxcbiAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgY29sb3I6ICcjOWVjNWRlJyxcbiAgICB9KS5zZXRPcmlnaW4oMCwgMC41KS5zZXREZXB0aCgxNyk7XG5cbiAgICB0aGlzLmh1ZFN0YWJpbGl0eVZhbCA9IHRoaXMuYWRkLnRleHQoMCwgMCwgJzEwMCUnLCB7XG4gICAgICBmb250RmFtaWx5OiAnU3BhY2VNb25vLCBtb25vc3BhY2UnLFxuICAgICAgZm9udFNpemU6ICcxNHB4JyxcbiAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgY29sb3I6ICcjNGVmMmUxJyxcbiAgICB9KS5zZXRPcmlnaW4oMSwgMC41KS5zZXREZXB0aCgxNyk7XG5cbiAgICB0aGlzLmh1ZFNjb3JlTGFiZWwgPSB0aGlzLmFkZC50ZXh0KDAsIDAsICdTQ09SRScsIHtcbiAgICAgIGZvbnRGYW1pbHk6ICdDaGFrcmFQZXRjaCwgc2Fucy1zZXJpZicsXG4gICAgICBmb250U2l6ZTogJzEycHgnLFxuICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICBjb2xvcjogJyM5ZWM1ZGUnLFxuICAgIH0pLnNldE9yaWdpbigwLCAwLjUpLnNldERlcHRoKDE3KTtcblxuICAgIHRoaXMuaHVkU2NvcmVWYWwgPSB0aGlzLmFkZC50ZXh0KDAsIDAsICcwJywge1xuICAgICAgZm9udEZhbWlseTogJ1NwYWNlTW9ubywgbW9ub3NwYWNlJyxcbiAgICAgIGZvbnRTaXplOiAnMThweCcsXG4gICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgIGNvbG9yOiAnI2ZmZmZmZicsXG4gICAgfSkuc2V0T3JpZ2luKDAsIDAuNSkuc2V0RGVwdGgoMTcpO1xuXG4gICAgdGhpcy5odWRDb21ib1ZhbCA9IHRoaXMuYWRkLnRleHQoMCwgMCwgJ0NPTUJPIHgxJywge1xuICAgICAgZm9udEZhbWlseTogJ1NwYWNlTW9ubywgbW9ub3NwYWNlJyxcbiAgICAgIGZvbnRTaXplOiAnMTRweCcsXG4gICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgIGNvbG9yOiAnI2ZmYjcwMycsXG4gICAgfSkuc2V0T3JpZ2luKDAsIDAuNSkuc2V0RGVwdGgoMTcpO1xuXG4gICAgdGhpcy5odWRXYXZlVmFsID0gdGhpcy5hZGQudGV4dCgwLCAwLCAnU0hJRlQgMScsIHtcbiAgICAgIGZvbnRGYW1pbHk6ICdTcGFjZU1vbm8sIG1vbm9zcGFjZScsXG4gICAgICBmb250U2l6ZTogJzE0cHgnLFxuICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICBjb2xvcjogJyM1MmYwZTAnLFxuICAgIH0pLnNldE9yaWdpbigwLCAwLjUpLnNldERlcHRoKDE3KTtcblxuICAgIHRoaXMuaHVkU3BlZWRWYWwgPSB0aGlzLmFkZC50ZXh0KDAsIDAsICdCRUxUIDEuMHgnLCB7XG4gICAgICBmb250RmFtaWx5OiAnU3BhY2VNb25vLCBtb25vc3BhY2UnLFxuICAgICAgZm9udFNpemU6ICcxMnB4JyxcbiAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgY29sb3I6ICcjYThjYmUwJyxcbiAgICB9KS5zZXRPcmlnaW4oMC41KS5zZXREZXB0aCgxNyk7XG5cbiAgICB0aGlzLmNsb2dUZXh0ID0gdGhpcy5hZGQudGV4dCgwLCAwLCAnQU5USUJPRFkgQ0xVTVAgXHUyMDE0IENMRUFSSU5HIEJFTFQuLi4nLCB7XG4gICAgICBmb250RmFtaWx5OiAnQ2hha3JhUGV0Y2gsIHNhbnMtc2VyaWYnLFxuICAgICAgZm9udFNpemU6ICcxNHB4JyxcbiAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgY29sb3I6ICcjZmZlNWVjJyxcbiAgICAgIGJhY2tncm91bmRDb2xvcjogJyNiNTE3M2MnLFxuICAgICAgcGFkZGluZzogeyBsZWZ0OiAxMCwgcmlnaHQ6IDEwLCB0b3A6IDQsIGJvdHRvbTogNCB9LFxuICAgIH0pLnNldE9yaWdpbigwLjUpLnNldERlcHRoKDI0KS5zZXRWaXNpYmxlKGZhbHNlKTtcblxuICAgIC8vIDguIEtleWJvYXJkIHNldHVwXG4gICAgaWYgKHRoaXMuaW5wdXQua2V5Ym9hcmQpIHtcbiAgICAgIHRoaXMua2V5VXAgPSB0aGlzLmlucHV0LmtleWJvYXJkLmFkZEtleShQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuS2V5Q29kZXMuVVApO1xuICAgICAgdGhpcy5rZXlEb3duID0gdGhpcy5pbnB1dC5rZXlib2FyZC5hZGRLZXkoUGhhc2VyLklucHV0LktleWJvYXJkLktleUNvZGVzLkRPV04pO1xuICAgICAgdGhpcy5rZXlMZWZ0ID0gdGhpcy5pbnB1dC5rZXlib2FyZC5hZGRLZXkoUGhhc2VyLklucHV0LktleWJvYXJkLktleUNvZGVzLkxFRlQpO1xuICAgICAgdGhpcy5rZXlSaWdodCA9IHRoaXMuaW5wdXQua2V5Ym9hcmQuYWRkS2V5KFBoYXNlci5JbnB1dC5LZXlib2FyZC5LZXlDb2Rlcy5SSUdIVCk7XG4gICAgICB0aGlzLmtleVcgPSB0aGlzLmlucHV0LmtleWJvYXJkLmFkZEtleShQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuS2V5Q29kZXMuVyk7XG4gICAgICB0aGlzLmtleVMgPSB0aGlzLmlucHV0LmtleWJvYXJkLmFkZEtleShQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuS2V5Q29kZXMuUyk7XG4gICAgICB0aGlzLmtleUEgPSB0aGlzLmlucHV0LmtleWJvYXJkLmFkZEtleShQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuS2V5Q29kZXMuQSk7XG4gICAgICB0aGlzLmtleUQgPSB0aGlzLmlucHV0LmtleWJvYXJkLmFkZEtleShQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuS2V5Q29kZXMuRCk7XG4gICAgICB0aGlzLmtleVNwYWNlID0gdGhpcy5pbnB1dC5rZXlib2FyZC5hZGRLZXkoUGhhc2VyLklucHV0LktleWJvYXJkLktleUNvZGVzLlNQQUNFKTtcbiAgICB9XG5cbiAgICAvLyA5LiBSZXNwb25zaXZlIHJlc2l6ZSBoYW5kbGVyIChjbGVhbmVkIHVwIG9uIHNodXRkb3duKVxuICAgIHRoaXMubGF5b3V0U2NlbmUodGhpcy5zY2FsZS53aWR0aCwgdGhpcy5zY2FsZS5oZWlnaHQpO1xuICAgIGNvbnN0IG9uUmVzaXplID0gKGdhbWVTaXplOiBQaGFzZXIuU3RydWN0cy5TaXplKSA9PiB7XG4gICAgICB0aGlzLmxheW91dFNjZW5lKGdhbWVTaXplLndpZHRoLCBnYW1lU2l6ZS5oZWlnaHQpO1xuICAgIH07XG4gICAgdGhpcy5zY2FsZS5vbigncmVzaXplJywgb25SZXNpemUpO1xuICAgIHRoaXMuZXZlbnRzLm9uY2UoJ3NodXRkb3duJywgKCkgPT4ge1xuICAgICAgdGhpcy5zY2FsZS5vZmYoJ3Jlc2l6ZScsIG9uUmVzaXplKTtcbiAgICB9KTtcblxuICAgIC8vIFNlZWQgYW4gYXR0cmFjdGl2ZSBkZW1vIHBhdGllbnQgJiBiZWx0IGJhZ3MgZm9yIHRoZSBsaXZlIHRpdGxlIGJhY2tkcm9wXG4gICAgdGhpcy5wcmVwYXJlVGl0bGVCYWNrZHJvcCgpO1xuICAgIHRoaXMuY2FsbGJhY2tzPy5vblJlYWR5KCk7XG4gIH1cblxuICBwcml2YXRlIG5leHRSYW5kb20oKTogbnVtYmVyIHtcbiAgICAvLyBNdWxiZXJyeTMyIGRldGVybWluaXN0aWMgc3RlcFxuICAgIHRoaXMucm5nU2VlZCB8PSAwO1xuICAgIHRoaXMucm5nU2VlZCA9ICh0aGlzLnJuZ1NlZWQgKyAweDZkMmI3OWY1KSB8IDA7XG4gICAgbGV0IHQgPSBNYXRoLmltdWwodGhpcy5ybmdTZWVkIF4gKHRoaXMucm5nU2VlZCA+Pj4gMTUpLCAxIHwgdGhpcy5ybmdTZWVkKTtcbiAgICB0ID0gKHQgKyBNYXRoLmltdWwodCBeICh0ID4+PiA3KSwgNjEgfCB0KSkgXiB0O1xuICAgIHJldHVybiAoKHQgXiAodCA+Pj4gMTQpKSA+Pj4gMCkgLyA0Mjk0OTY3Mjk2O1xuICB9XG5cbiAgcHJpdmF0ZSBwcmVwYXJlVGl0bGVCYWNrZHJvcCgpOiB2b2lkIHtcbiAgICB0aGlzLnNjcmVlbiA9ICd0aXRsZSc7XG4gICAgdGhpcy5jbGVhckJhZ3NBbmRHb28oKTtcbiAgICB0aGlzLnBhdGllbnRDb3VudGVyID0gMTtcbiAgICB0aGlzLmFjdGl2ZVBhdGllbnQgPSBjcmVhdGVQYXRpZW50T3JkZXIoMSwgKCkgPT4gdGhpcy5uZXh0UmFuZG9tKCkpO1xuICAgIHRoaXMubmV4dFBhdGllbnQgPSBjcmVhdGVQYXRpZW50T3JkZXIoMiwgKCkgPT4gdGhpcy5uZXh0UmFuZG9tKCkpO1xuICAgIHRoaXMuZ2F0ZVJvdXRlID0gJ3RyYW5zZnVzZSc7XG4gICAgdGhpcy5iZWx0U3BlZWRNdWx0ID0gMS4wO1xuICAgIHRoaXMuc3RhYmlsaXR5ID0gMTAwO1xuICAgIHRoaXMuc2NvcmUgPSAwO1xuICAgIHRoaXMuY29tYm8gPSAwO1xuICAgIHRoaXMud2F2ZSA9IDE7XG4gICAgdGhpcy5wYXRpZW50c1N0YWJpbGl6ZWQgPSAwO1xuICAgIHRoaXMuY2xvZ1JlbWFpbmluZyA9IDA7XG5cbiAgICAvLyBTcGF3biAyIGRlbW8gYmFncyBtb3ZpbmcgYWxvbmcgdGhlIGJlbHQgb24gdGhlIHRpdGxlIHNjcmVlblxuICAgIHRoaXMuc3Bhd25CYWcoJ08tJywgMC4yNSk7XG4gICAgdGhpcy5zcGF3bkJhZygnQSsnLCAwLjY1KTtcbiAgICB0aGlzLnN5bmNQYXRpZW50UGFuZWxVSSgpO1xuICAgIHRoaXMucmVkcmF3RHluYW1pY0ZyYW1lKCk7XG4gIH1cblxuICBzdGFydE5ld1NoaWZ0KCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8/LnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgdGhpcy5jbGVhckJhZ3NBbmRHb28oKTtcbiAgICB0aGlzLnNjcmVlbiA9ICdwbGF5aW5nJztcbiAgICB0aGlzLnBhdXNlZCA9IGZhbHNlO1xuICAgIHRoaXMuc2NvcmUgPSAwO1xuICAgIHRoaXMuc3RhYmlsaXR5ID0gMTAwO1xuICAgIHRoaXMuY29tYm8gPSAwO1xuICAgIHRoaXMuYmVzdENvbWJvID0gMDtcbiAgICB0aGlzLndhdmUgPSAxO1xuICAgIHRoaXMucGF0aWVudHNTdGFiaWxpemVkID0gMDtcbiAgICB0aGlzLnBhdGllbnRDb3VudGVyID0gMTtcbiAgICB0aGlzLmFjdGl2ZVBhdGllbnQgPSBjcmVhdGVQYXRpZW50T3JkZXIoMSwgKCkgPT4gdGhpcy5uZXh0UmFuZG9tKCkpO1xuICAgIHRoaXMubmV4dFBhdGllbnQgPSBjcmVhdGVQYXRpZW50T3JkZXIoMiwgKCkgPT4gdGhpcy5uZXh0UmFuZG9tKCkpO1xuICAgIHRoaXMuZ2F0ZVJvdXRlID0gJ3RyYW5zZnVzZSc7XG4gICAgdGhpcy5iZWx0U3BlZWRNdWx0ID0gMS4wO1xuICAgIHRoaXMuY2xvZ1JlbWFpbmluZyA9IDA7XG4gICAgdGhpcy5jb25zZWN1dGl2ZUluY29tcGF0aWJsZSA9IDA7XG4gICAgdGhpcy5zcGF3blRpbWVyID0gMC42O1xuICAgIHRoaXMuYWxhcm1QdWxzZVRpbWVyID0gMDtcbiAgICB0aGlzLnNoYWtlVGltZXIgPSAwO1xuXG4gICAgLy8gUHV0IGFuIGltbWVkaWF0ZSBmaXJzdCBiYWcgb24gdGhlIGNvbnZleW9yIHNvIGdhbWVwbGF5IGJlZ2lucyB3aXRoIHplcm8gZGVhZCBhaXJcbiAgICBjb25zdCBmaXJzdEJhZyA9IHBpY2tOZXh0RG9ub3JCYWcodGhpcy5hY3RpdmVQYXRpZW50LmJsb29kVHlwZSwgMCwgKCkgPT4gdGhpcy5uZXh0UmFuZG9tKCkpO1xuICAgIHRoaXMuc3Bhd25CYWcoZmlyc3RCYWcsIDAuMjIpO1xuXG4gICAgdGhpcy5zeW5jUGF0aWVudFBhbmVsVUkoKTtcbiAgICB0aGlzLmNhbGxiYWNrcz8ub25TY3JlZW5DaGFuZ2UoJ3BsYXlpbmcnLCB0aGlzLmdldFN0YXRlU25hcHNob3QoKSk7XG4gIH1cblxuICBzZXRQYXVzZWQoaXNQYXVzZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLnBhdXNlZCA9IGlzUGF1c2VkO1xuICB9XG5cbiAgcm91dGVBY3Rpb24ocm91dGU6IEdhdGVSb3V0ZSk6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMucGF1c2VkKSByZXR1cm47XG4gICAgdGhpcy5hdWRpbz8udW5sb2NrQW5kU3RhcnRCZ20oKTtcblxuICAgIGNvbnN0IGNoYW5nZWQgPSB0aGlzLmdhdGVSb3V0ZSAhPT0gcm91dGU7XG4gICAgdGhpcy5nYXRlUm91dGUgPSByb3V0ZTtcbiAgICBpZiAoY2hhbmdlZCkge1xuICAgICAgdGhpcy5hdWRpbz8ucGxheUdhdGVDbGljaygpO1xuICAgIH1cblxuICAgIC8vIENoZWNrIGlmIGEgYmFnIGlzIGN1cnJlbnRseSBpbnNpZGUgb3IgcmlnaHQgbmVhciB0aGUgR2F0ZSBTY2FubmVyIFpvbmVcbiAgICBjb25zdCBjYW5kaWRhdGUgPSB0aGlzLmZpbmRBY3RpdmVHYXRlQmFnKCk7XG4gICAgaWYgKGNhbmRpZGF0ZSkge1xuICAgICAgdGhpcy5kaXNwYXRjaEJhZyhjYW5kaWRhdGUsIHJvdXRlKTtcbiAgICB9IGVsc2UgaWYgKCFjaGFuZ2VkKSB7XG4gICAgICB0aGlzLmF1ZGlvPy5wbGF5R2F0ZUNsaWNrKCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBmaW5kQWN0aXZlR2F0ZUJhZygpOiBCYWdSdW50aW1lIHwgbnVsbCB7XG4gICAgbGV0IGJlc3Q6IEJhZ1J1bnRpbWUgfCBudWxsID0gbnVsbDtcbiAgICBsZXQgYmVzdFByb2cgPSAtMTtcbiAgICBmb3IgKGNvbnN0IGJhZyBvZiB0aGlzLmJhZ3MpIHtcbiAgICAgIGlmIChiYWcuc3RhdGUgPT09ICdiZWx0JyAmJiBiYWcucHJvZ3Jlc3MgPj0gMC42MiAmJiBiYWcucHJvZ3Jlc3MgPD0gMS4wMikge1xuICAgICAgICBpZiAoYmFnLnByb2dyZXNzID4gYmVzdFByb2cpIHtcbiAgICAgICAgICBiZXN0UHJvZyA9IGJhZy5wcm9ncmVzcztcbiAgICAgICAgICBiZXN0ID0gYmFnO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuICAgIHJldHVybiBiZXN0O1xuICB9XG5cbiAgcHJpdmF0ZSBkaXNwYXRjaEJhZyhiYWc6IEJhZ1J1bnRpbWUsIHJvdXRlOiBHYXRlUm91dGUpOiB2b2lkIHtcbiAgICBiYWcuc3RhdGUgPSByb3V0ZSA9PT0gJ3RyYW5zZnVzZScgPyAncm91dGluZ190cmFuc2Z1c2UnIDogJ3JvdXRpbmdfZGl2ZXJ0JztcbiAgICBiYWcucHJvZ3Jlc3MgPSAwO1xuICAgIGJhZy5zdGFydFggPSBiYWcuY29udGFpbmVyLng7XG4gICAgYmFnLnN0YXJ0WSA9IGJhZy5jb250YWluZXIueTtcbiAgICB0aGlzLmF1ZGlvPy5wbGF5R2F0ZUNsaWNrKCk7XG4gIH1cblxuICBwcml2YXRlIGNsZWFyQmFnc0FuZEdvbygpOiB2b2lkIHtcbiAgICBmb3IgKGNvbnN0IGIgb2YgdGhpcy5iYWdzKSB7XG4gICAgICBiLmNvbnRhaW5lci5kZXN0cm95KCk7XG4gICAgfVxuICAgIHRoaXMuYmFncyA9IFtdO1xuICAgIGZvciAoY29uc3QgZyBvZiB0aGlzLmdvb1NwbGF0cykge1xuICAgICAgZy5zcHJpdGUuZGVzdHJveSgpO1xuICAgIH1cbiAgICB0aGlzLmdvb1NwbGF0cyA9IFtdO1xuICAgIGZvciAoY29uc3QgYyBvZiB0aGlzLmNhbGxvdXRzKSB7XG4gICAgICBjLnRleHQuZGVzdHJveSgpO1xuICAgIH1cbiAgICB0aGlzLmNhbGxvdXRzID0gW107XG4gICAgdGhpcy5jbG9nVGV4dD8uc2V0VmlzaWJsZShmYWxzZSk7XG4gIH1cblxuICBwcml2YXRlIGxheW91dFNjZW5lKHdpZHRoOiBudW1iZXIsIGhlaWdodDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgdyA9IE1hdGgubWF4KDMyMCwgd2lkdGgpO1xuICAgIGNvbnN0IGggPSBNYXRoLm1heCgyNDAsIGhlaWdodCk7XG4gICAgY29uc3QgY29tcGFjdCA9IGggPCA0NjAgfHwgdyA8IDc4MDtcblxuICAgIGNvbnN0IGh1ZEggPSBjb21wYWN0ID8gNTIgOiA2NjtcbiAgICBjb25zdCBiZWx0WSA9IGggKiAoY29tcGFjdCA/IDAuNTYgOiAwLjU0KTtcbiAgICBjb25zdCBiZWx0SCA9IFBoYXNlci5NYXRoLkNsYW1wKGggKiAwLjE4LCA2OCwgMTIwKTtcbiAgICBjb25zdCBiZWx0U3RhcnRYID0gLTIwO1xuICAgIGNvbnN0IGdhdGVYID0gdyAqIDAuNDU7XG4gICAgY29uc3QgYmF5WCA9IHcgKiAwLjY0O1xuICAgIGNvbnN0IGJheVkgPSBodWRIICsgKGggLSBodWRIKSAqIDAuMjc7XG4gICAgY29uc3QgY2h1dGVYID0gdyAqIDAuNjQ7XG4gICAgY29uc3QgY2h1dGVZID0gaHVkSCArIChoIC0gaHVkSCkgKiAwLjc1O1xuXG4gICAgY29uc3QgcGF0aWVudFcgPSBQaGFzZXIuTWF0aC5DbGFtcCh3ICogMC4yMiwgMTc1LCAyNTApO1xuICAgIGNvbnN0IHBhdGllbnRIID0gUGhhc2VyLk1hdGguQ2xhbXAoKGggLSBodWRIKSAqIDAuNjYsIDIwMCwgMzQwKTtcbiAgICBjb25zdCBwYXRpZW50WCA9IHcgLSBwYXRpZW50VyAqIDAuNSAtIChjb21wYWN0ID8gMTAgOiAyMCk7XG4gICAgY29uc3QgcGF0aWVudFkgPSBodWRIICsgKGggLSBodWRIKSAqIDAuNTI7XG5cbiAgICBjb25zdCBiYWdTY2FsZSA9IFBoYXNlci5NYXRoLkNsYW1wKGJlbHRIIC8gMjA1LCAwLjM0LCAwLjU2KTtcbiAgICBjb25zdCBiYXlTY2FsZSA9IFBoYXNlci5NYXRoLkNsYW1wKE1hdGgubWluKHcgKiAwLjE0LCAoaCAtIGh1ZEgpICogMC4zNCkgLyAzNjAsIDAuMjIsIDAuMzgpO1xuXG4gICAgdGhpcy5sYXlvdXQgPSB7XG4gICAgICB3LFxuICAgICAgaCxcbiAgICAgIGNvbXBhY3QsXG4gICAgICBodWRILFxuICAgICAgYmVsdFksXG4gICAgICBiZWx0SCxcbiAgICAgIGJlbHRTdGFydFgsXG4gICAgICBnYXRlWCxcbiAgICAgIGJheVgsXG4gICAgICBiYXlZLFxuICAgICAgY2h1dGVYLFxuICAgICAgY2h1dGVZLFxuICAgICAgcGF0aWVudFgsXG4gICAgICBwYXRpZW50WSxcbiAgICAgIHBhdGllbnRXLFxuICAgICAgcGF0aWVudEgsXG4gICAgICBiYWdTY2FsZSxcbiAgICAgIGJheVNjYWxlLFxuICAgIH07XG5cbiAgICAvLyBTY2FsZSBiYWNrZ3JvdW5kIHRvIGNvdmVyIHZpZXdwb3J0XG4gICAgY29uc3QgYmdTY2FsZSA9IE1hdGgubWF4KHcgLyAyMDQ4LCBoIC8gMTAyNCk7XG4gICAgdGhpcy5iZ0ltYWdlLnNldFBvc2l0aW9uKHcgKiAwLjUsIGggKiAwLjUpLnNldFNjYWxlKGJnU2NhbGUpO1xuXG4gICAgLy8gUG9zaXRpb24gYmF5cyAmIGdhdGUgYXJtXG4gICAgdGhpcy5iYXlTcHJpdGUuc2V0UG9zaXRpb24oYmF5WCwgYmF5WSkuc2V0U2NhbGUoYmF5U2NhbGUpO1xuICAgIHRoaXMuY2h1dGVTcHJpdGUuc2V0UG9zaXRpb24oY2h1dGVYLCBjaHV0ZVkpLnNldFNjYWxlKGJheVNjYWxlICogMS4xNSk7XG5cbiAgICBjb25zdCBhcm1TY2FsZSA9IFBoYXNlci5NYXRoLkNsYW1wKGJlbHRIIC8gMTQwLCAwLjQ4LCAwLjgpO1xuICAgIHRoaXMuZ2F0ZUFybVNwcml0ZS5zZXRQb3NpdGlvbihnYXRlWCwgYmVsdFkpLnNldFNjYWxlKGFybVNjYWxlKTtcblxuICAgIC8vIEludGVyYWN0aXZlIHRvdWNoIHpvbmVzIChnZW5lcm91cyA+PSAxNDB4MTEwIHRhcCB0YXJnZXRzKVxuICAgIGNvbnN0IGhpdFcgPSBNYXRoLm1heCgxNTAsIHcgKiAwLjE5KTtcbiAgICBjb25zdCBoaXRIID0gTWF0aC5tYXgoMTAwLCAoaCAtIGh1ZEgpICogMC40Mik7XG4gICAgdGhpcy5iYXlIaXRab25lLnNldFBvc2l0aW9uKGJheVgsIGJheVkpLnNldFNpemUoaGl0VywgaGl0SCk7XG4gICAgdGhpcy5jaHV0ZUhpdFpvbmUuc2V0UG9zaXRpb24oY2h1dGVYLCBjaHV0ZVkpLnNldFNpemUoaGl0VywgaGl0SCk7XG5cbiAgICBjb25zdCBpc0NvYXJzZSA9IHR5cGVvZiB3aW5kb3cgIT09ICd1bmRlZmluZWQnICYmIHdpbmRvdy5tYXRjaE1lZGlhPy4oJyhwb2ludGVyOiBjb2Fyc2UpJykubWF0Y2hlcztcbiAgICB0aGlzLmJheUJ0bkxhYmVsXG4gICAgICAuc2V0VGV4dChpc0NvYXJzZSA/ICdcdTI1QjIgVFJBTlNGVVNFJyA6ICdcdTI1QjIgVFJBTlNGVVNFIFtXL1x1MjE5MV0nKVxuICAgICAgLnNldEZvbnRTaXplKGNvbXBhY3QgPyAnMTJweCcgOiAnMTRweCcpXG4gICAgICAuc2V0UG9zaXRpb24oYmF5WCwgYmF5WSArIGJheVNjYWxlICogMjI1KTtcblxuICAgIHRoaXMuY2h1dGVCdG5MYWJlbFxuICAgICAgLnNldFRleHQoaXNDb2Fyc2UgPyAnXHUyNUJDIERJVkVSVCcgOiAnXHUyNUJDIERJVkVSVCBbUy9cdTIxOTNdJylcbiAgICAgIC5zZXRGb250U2l6ZShjb21wYWN0ID8gJzEycHgnIDogJzE0cHgnKVxuICAgICAgLnNldFBvc2l0aW9uKGNodXRlWCwgTWF0aC5taW4oaCAtIDE4LCBjaHV0ZVkgKyBiYXlTY2FsZSAqIDE1NSkpO1xuXG4gICAgdGhpcy5zY2FubmVyTGFiZWxUeHRcbiAgICAgIC5zZXRGb250U2l6ZShjb21wYWN0ID8gJzEwcHgnIDogJzEycHgnKVxuICAgICAgLnNldFN0cm9rZSgnIzA3MTExYScsIDMpXG4gICAgICAuc2V0UG9zaXRpb24oZ2F0ZVggLSBiZWx0SCAqIDAuMzYsIGJlbHRZIC0gYmVsdEggKiAwLjY4KTtcblxuICAgIHRoaXMuaHVkU3BlZWRWYWxcbiAgICAgIC5zZXRGb250U2l6ZShjb21wYWN0ID8gJzExcHgnIDogJzEycHgnKVxuICAgICAgLnNldFN0cm9rZSgnIzA3MTExYScsIDMpXG4gICAgICAuc2V0UG9zaXRpb24oZ2F0ZVggKiAwLjQ0LCBiZWx0WSArIGJlbHRIICogMC42OCk7XG5cbiAgICB0aGlzLmNsb2dUZXh0XG4gICAgICAuc2V0Rm9udFNpemUoY29tcGFjdCA/ICcxMnB4JyA6ICcxNHB4JylcbiAgICAgIC5zZXRQb3NpdGlvbihnYXRlWCAqIDAuNzIsIGJlbHRZIC0gYmVsdEggKiAwLjk4KTtcblxuICAgIC8vIFBhdGllbnQgbW9uaXRvciBsYXlvdXRcbiAgICBjb25zdCBweCA9IHBhdGllbnRYO1xuICAgIGNvbnN0IHB5ID0gcGF0aWVudFk7XG4gICAgY29uc3QgcHcgPSBwYXRpZW50VztcbiAgICBjb25zdCBwaCA9IHBhdGllbnRIO1xuXG4gICAgdGhpcy5wYXRpZW50SGVhZGVyVHh0XG4gICAgICAuc2V0Rm9udFNpemUoY29tcGFjdCA/ICcxMXB4JyA6ICcxM3B4JylcbiAgICAgIC5zZXRQb3NpdGlvbihweCAtIHB3ICogMC40NCwgcHkgLSBwaCAqIDAuNDIpO1xuICAgIHRoaXMucGF0aWVudE5leHRUeHRcbiAgICAgIC5zZXRGb250U2l6ZShjb21wYWN0ID8gJzEwcHgnIDogJzEycHgnKVxuICAgICAgLnNldFBvc2l0aW9uKHB4ICsgcHcgKiAwLjQ0LCBweSAtIHBoICogMC40Mik7XG5cbiAgICBjb25zdCBiYWRnZVNjYWxlID0gUGhhc2VyLk1hdGguQ2xhbXAoTWF0aC5taW4ocHcgKiAwLjU2LCBwaCAqIDAuMzgpIC8gMjU2LCAwLjI4LCAwLjUpO1xuICAgIHRoaXMucGF0aWVudEJhZGdlSW1nLnNldFBvc2l0aW9uKHB4LCBweSAtIHBoICogMC4xKS5zZXRTY2FsZShiYWRnZVNjYWxlKTtcblxuICAgIHRoaXMucGF0aWVudEhpbnRUeHRcbiAgICAgIC5zZXRGb250U2l6ZShjb21wYWN0ID8gJzExcHgnIDogJzEzcHgnKVxuICAgICAgLnNldFBvc2l0aW9uKHB4LCBweSArIHBoICogMC4xNik7XG4gICAgdGhpcy5wYXRpZW50VW5pdHNUeHRcbiAgICAgIC5zZXRGb250U2l6ZShjb21wYWN0ID8gJzExcHgnIDogJzEzcHgnKVxuICAgICAgLnNldFBvc2l0aW9uKHB4LCBweSArIHBoICogMC4yNyk7XG4gICAgdGhpcy5wYXRpZW50VGltZXJUeHRcbiAgICAgIC5zZXRGb250U2l6ZShjb21wYWN0ID8gJzEzcHgnIDogJzE2cHgnKVxuICAgICAgLnNldFBvc2l0aW9uKHB4LCBweSArIHBoICogMC40MCk7XG5cbiAgICAvLyBUb3AgSFVEIGxheW91dCAoa2VwdCBzdHJpY3RseSBsZWZ0IG9mIHRvcC1yaWdodCBIVE1MIGJ1dHRvbnMpXG4gICAgY29uc3QgaHVkWSA9IGh1ZEggKiAwLjU7XG4gICAgY29uc3Qgc3RhYlggPSBjb21wYWN0ID8gMTIgOiAxODtcbiAgICBjb25zdCBzdGFiVyA9IGNvbXBhY3QgPyAxMjQgOiAxNzY7XG4gICAgdGhpcy5odWRTdGFiaWxpdHlMYWJlbC5zZXRQb3NpdGlvbihzdGFiWCwgaHVkWSAtIDEyKTtcbiAgICB0aGlzLmh1ZFN0YWJpbGl0eVZhbC5zZXRQb3NpdGlvbihzdGFiWCArIHN0YWJXLCBodWRZIC0gMTIpO1xuXG4gICAgY29uc3Qgc2NvcmVYID0gc3RhYlggKyBzdGFiVyArIChjb21wYWN0ID8gMTggOiAyOCk7XG4gICAgdGhpcy5odWRTY29yZUxhYmVsLnNldFBvc2l0aW9uKHNjb3JlWCwgaHVkWSAtIDEyKTtcbiAgICB0aGlzLmh1ZFNjb3JlVmFsLnNldEZvbnRTaXplKGNvbXBhY3QgPyAnMTZweCcgOiAnMTlweCcpLnNldFBvc2l0aW9uKHNjb3JlWCwgaHVkWSArIDgpO1xuXG4gICAgY29uc3QgY29tYm9YID0gc2NvcmVYICsgKGNvbXBhY3QgPyA4NiA6IDExMik7XG4gICAgdGhpcy5odWRDb21ib1ZhbC5zZXRGb250U2l6ZShjb21wYWN0ID8gJzEycHgnIDogJzE0cHgnKS5zZXRQb3NpdGlvbihjb21ib1gsIGh1ZFkgLSA5KTtcbiAgICB0aGlzLmh1ZFdhdmVWYWwuc2V0Rm9udFNpemUoY29tcGFjdCA/ICcxMnB4JyA6ICcxNHB4Jykuc2V0UG9zaXRpb24oY29tYm9YLCBodWRZICsgMTApO1xuXG4gICAgLy8gUmVzY2FsZSBleGlzdGluZyBiYWdzXG4gICAgZm9yIChjb25zdCBiYWcgb2YgdGhpcy5iYWdzKSB7XG4gICAgICBiYWcuY29udGFpbmVyLnNldFNjYWxlKGJhZ1NjYWxlKTtcbiAgICB9XG5cbiAgICB0aGlzLmRyYXdTdGF0aWNUcmFja3MoKTtcbiAgICB0aGlzLnJlZHJhd0R5bmFtaWNGcmFtZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3U3RhdGljVHJhY2tzKCk6IHZvaWQge1xuICAgIGNvbnN0IGcgPSB0aGlzLnRyYWNrR2Z4O1xuICAgIGNvbnN0IHsgYmVsdFksIGJlbHRILCBnYXRlWCwgYmF5WCwgYmF5WSwgY2h1dGVYLCBjaHV0ZVksIHBhdGllbnRYLCBwYXRpZW50WSwgcGF0aWVudFcsIHBhdGllbnRIIH0gPSB0aGlzLmxheW91dDtcbiAgICBnLmNsZWFyKCk7XG5cbiAgICAvLyBNYWluIGhvcml6b250YWwgY29udmV5b3IgYmVkIHNoYWRvdyAmIHN0ZWVsIGhvdXNpbmdcbiAgICBnLmZpbGxTdHlsZSgweDA3MTAxOSwgMC44NSk7XG4gICAgZy5maWxsUm91bmRlZFJlY3QoLTEwLCBiZWx0WSAtIGJlbHRIICogMC41OCwgZ2F0ZVggKyAyNiwgYmVsdEggKiAxLjE2LCAxMik7XG5cbiAgICAvLyBCcnVzaGVkIHN0ZWVsIHNpZGUgcmFpbHNcbiAgICBnLmxpbmVTdHlsZSg0LCAweDVjNzY4ZCwgMSk7XG4gICAgZy5zdHJva2VSb3VuZGVkUmVjdCgtMTAsIGJlbHRZIC0gYmVsdEggKiAwLjU2LCBnYXRlWCArIDI0LCBiZWx0SCAqIDEuMTIsIDEwKTtcblxuICAgIC8vIERhcmsgY29udmV5b3IgcnViYmVyIHN1cmZhY2VcbiAgICBnLmZpbGxTdHlsZSgweDEzMjIzMCwgMSk7XG4gICAgZy5maWxsUmVjdCgwLCBiZWx0WSAtIGJlbHRIICogMC40NCwgZ2F0ZVggKyA2LCBiZWx0SCAqIDAuODgpO1xuXG4gICAgLy8gQnJhbmNoaW5nIGNodXRlIHRyYWNrcyAoR2F0ZSAtPiBUcmFuc2Z1c2lvbiBCYXksIEdhdGUgLT4gUmVqZWN0IENodXRlKVxuICAgIGNvbnN0IGRyYXdCcmFuY2ggPSAodHg6IG51bWJlciwgdHk6IG51bWJlciwgY29sb3I6IG51bWJlcikgPT4ge1xuICAgICAgZy5saW5lU3R5bGUoYmVsdEggKiAwLjYyLCAweDBiMTYyMiwgMC45KTtcbiAgICAgIGcuYmVnaW5QYXRoKCk7XG4gICAgICBnLm1vdmVUbyhnYXRlWCwgYmVsdFkpO1xuICAgICAgZy5saW5lVG8odHgsIHR5KTtcbiAgICAgIGcuc3Ryb2tlUGF0aCgpO1xuXG4gICAgICBnLmxpbmVTdHlsZShiZWx0SCAqIDAuNTIsIDB4MTYyODM4LCAxKTtcbiAgICAgIGcuYmVnaW5QYXRoKCk7XG4gICAgICBnLm1vdmVUbyhnYXRlWCwgYmVsdFkpO1xuICAgICAgZy5saW5lVG8odHgsIHR5KTtcbiAgICAgIGcuc3Ryb2tlUGF0aCgpO1xuXG4gICAgICBnLmxpbmVTdHlsZSgzLCBjb2xvciwgMC42NSk7XG4gICAgICBnLmJlZ2luUGF0aCgpO1xuICAgICAgZy5tb3ZlVG8oZ2F0ZVgsIGJlbHRZKTtcbiAgICAgIGcubGluZVRvKHR4LCB0eSk7XG4gICAgICBnLnN0cm9rZVBhdGgoKTtcbiAgICB9O1xuXG4gICAgZHJhd0JyYW5jaChiYXlYLCBiYXlZLCAweDJlYzRiNik7XG4gICAgZHJhd0JyYW5jaChjaHV0ZVgsIGNodXRlWSwgMHhmZmI3MDMpO1xuXG4gICAgLy8gSVYgVHViaW5nIGxpbmUgY29ubmVjdGluZyBUcmFuc2Z1c2lvbiBCYXkgdG8gQWN0aXZlIFBhdGllbnQgTW9uaXRvclxuICAgIGcubGluZVN0eWxlKDgsIDB4MTAyMjMxLCAxKTtcbiAgICBnLmJlZ2luUGF0aCgpO1xuICAgIGcubW92ZVRvKGJheVggKyAyNCwgYmF5WSk7XG4gICAgZy5saW5lVG8ocGF0aWVudFggLSBwYXRpZW50VyAqIDAuNSwgYmF5WSk7XG4gICAgZy5zdHJva2VQYXRoKCk7XG5cbiAgICBnLmxpbmVTdHlsZSgzLCAweDM2ZTJkMiwgMC44NSk7XG4gICAgZy5iZWdpblBhdGgoKTtcbiAgICBnLm1vdmVUbyhiYXlYICsgMjQsIGJheVkpO1xuICAgIGcubGluZVRvKHBhdGllbnRYIC0gcGF0aWVudFcgKiAwLjUsIGJheVkpO1xuICAgIGcuc3Ryb2tlUGF0aCgpO1xuXG4gICAgLy8gUGF0aWVudCBNb25pdG9yIG91dGVyIGZyYW1lXG4gICAgZy5maWxsU3R5bGUoMHgwYzE5MjYsIDAuOTQpO1xuICAgIGcuZmlsbFJvdW5kZWRSZWN0KFxuICAgICAgcGF0aWVudFggLSBwYXRpZW50VyAqIDAuNSxcbiAgICAgIHBhdGllbnRZIC0gcGF0aWVudEggKiAwLjUsXG4gICAgICBwYXRpZW50VyxcbiAgICAgIHBhdGllbnRILFxuICAgICAgMTQsXG4gICAgKTtcbiAgICBnLmxpbmVTdHlsZSgyLjUsIDB4MmVjNGI2LCAwLjg1KTtcbiAgICBnLnN0cm9rZVJvdW5kZWRSZWN0KFxuICAgICAgcGF0aWVudFggLSBwYXRpZW50VyAqIDAuNSxcbiAgICAgIHBhdGllbnRZIC0gcGF0aWVudEggKiAwLjUsXG4gICAgICBwYXRpZW50VyxcbiAgICAgIHBhdGllbnRILFxuICAgICAgMTQsXG4gICAgKTtcbiAgfVxuXG4gIHByaXZhdGUgc3Bhd25CYWcoYmxvb2RUeXBlOiBCbG9vZFR5cGUsIGluaXRpYWxQcm9ncmVzcyA9IDApOiB2b2lkIHtcbiAgICBjb25zdCBjb250YWluZXIgPSB0aGlzLmFkZC5jb250YWluZXIoMCwgdGhpcy5sYXlvdXQuYmVsdFkpLnNldERlcHRoKDEwKTtcbiAgICBjb250YWluZXIuc2V0U2NhbGUodGhpcy5sYXlvdXQuYmFnU2NhbGUpO1xuXG4gICAgY29uc3QgZ2xvd1JpbmcgPSB0aGlzLmFkZC5jaXJjbGUoMCwgMCwgMTE4LCAweDM2ZTJkMiwgMCkuc2V0U3Ryb2tlU3R5bGUoNiwgMHgzNmUyZDIsIDApO1xuICAgIGNvbnN0IGJhZ1Nwcml0ZSA9IHRoaXMuYWRkLmltYWdlKDAsIDAsICdibG9vZF9iYWcnKTtcbiAgICBjb25zdCBiYWRnZVNwcml0ZSA9IHRoaXMuYWRkLmltYWdlKDAsIC04LCBiYWRnZVRleHR1cmVLZXkoYmxvb2RUeXBlKSkuc2V0U2NhbGUoMC41Nik7XG5cbiAgICBjb250YWluZXIuYWRkKFtnbG93UmluZywgYmFnU3ByaXRlLCBiYWRnZVNwcml0ZV0pO1xuXG4gICAgY29uc3QgYmFnOiBCYWdSdW50aW1lID0ge1xuICAgICAgaWQ6ICsrdGhpcy5iYWdJZENvdW50ZXIsXG4gICAgICBibG9vZFR5cGUsXG4gICAgICBjb250YWluZXIsXG4gICAgICBiYWdTcHJpdGUsXG4gICAgICBiYWRnZVNwcml0ZSxcbiAgICAgIGdsb3dSaW5nLFxuICAgICAgc3RhdGU6ICdiZWx0JyxcbiAgICAgIHByb2dyZXNzOiBpbml0aWFsUHJvZ3Jlc3MsXG4gICAgICBzdGFydFg6IDAsXG4gICAgICBzdGFydFk6IHRoaXMubGF5b3V0LmJlbHRZLFxuICAgIH07XG5cbiAgICB0aGlzLnVwZGF0ZUJhZ1RyYW5zZm9ybShiYWcpO1xuICAgIHRoaXMuYmFncy5wdXNoKGJhZyk7XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZUJhZ1RyYW5zZm9ybShiYWc6IEJhZ1J1bnRpbWUpOiB2b2lkIHtcbiAgICBjb25zdCB7IGJlbHRTdGFydFgsIGdhdGVYLCBiZWx0WSwgYmF5WCwgYmF5WSwgY2h1dGVYLCBjaHV0ZVkgfSA9IHRoaXMubGF5b3V0O1xuICAgIGlmIChiYWcuc3RhdGUgPT09ICdiZWx0Jykge1xuICAgICAgY29uc3QgeCA9IFBoYXNlci5NYXRoLkxpbmVhcihiZWx0U3RhcnRYLCBnYXRlWCAtIDEwLCBiYWcucHJvZ3Jlc3MpO1xuICAgICAgYmFnLmNvbnRhaW5lci5zZXRQb3NpdGlvbih4LCBiZWx0WSk7XG4gICAgICBjb25zdCBpblpvbmUgPSBiYWcucHJvZ3Jlc3MgPj0gMC42MjtcbiAgICAgIGJhZy5nbG93UmluZy5zZXRTdHJva2VTdHlsZSg2LCB0aGlzLmdhdGVSb3V0ZSA9PT0gJ3RyYW5zZnVzZScgPyAweDM2ZTJkMiA6IDB4ZmZiNzAzLCBpblpvbmUgPyAwLjkgOiAwKTtcbiAgICB9IGVsc2UgaWYgKGJhZy5zdGF0ZSA9PT0gJ3JvdXRpbmdfdHJhbnNmdXNlJykge1xuICAgICAgY29uc3QgdCA9IFBoYXNlci5NYXRoLkVhc2luZy5DdWJpYy5PdXQoYmFnLnByb2dyZXNzKTtcbiAgICAgIGJhZy5jb250YWluZXIuc2V0UG9zaXRpb24oXG4gICAgICAgIFBoYXNlci5NYXRoLkxpbmVhcihiYWcuc3RhcnRYLCBiYXlYLCB0KSxcbiAgICAgICAgUGhhc2VyLk1hdGguTGluZWFyKGJhZy5zdGFydFksIGJheVksIHQpLFxuICAgICAgKTtcbiAgICAgIGJhZy5jb250YWluZXIuc2V0U2NhbGUodGhpcy5sYXlvdXQuYmFnU2NhbGUgKiAoMSAtIDAuMzUgKiB0KSk7XG4gICAgICBiYWcuZ2xvd1Jpbmcuc2V0U3Ryb2tlU3R5bGUoNiwgMHgzNmUyZDIsIDApO1xuICAgIH0gZWxzZSB7XG4gICAgICBjb25zdCB0ID0gUGhhc2VyLk1hdGguRWFzaW5nLkN1YmljLk91dChiYWcucHJvZ3Jlc3MpO1xuICAgICAgYmFnLmNvbnRhaW5lci5zZXRQb3NpdGlvbihcbiAgICAgICAgUGhhc2VyLk1hdGguTGluZWFyKGJhZy5zdGFydFgsIGNodXRlWCwgdCksXG4gICAgICAgIFBoYXNlci5NYXRoLkxpbmVhcihiYWcuc3RhcnRZLCBjaHV0ZVksIHQpLFxuICAgICAgKTtcbiAgICAgIGJhZy5jb250YWluZXIuc2V0U2NhbGUodGhpcy5sYXlvdXQuYmFnU2NhbGUgKiAoMSAtIDAuNCAqIHQpKTtcbiAgICAgIGJhZy5nbG93UmluZy5zZXRTdHJva2VTdHlsZSg2LCAweGZmYjcwMywgMCk7XG4gICAgfVxuICB9XG5cbiAgdXBkYXRlKF90aW1lOiBudW1iZXIsIGRlbHRhOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBkdCA9IE1hdGgubWluKDAuMDUsIGRlbHRhIC8gMTAwMCk7XG4gICAgdGhpcy5wb2xsSW5wdXRzKCk7XG4gICAgdGhpcy5zdGVwU2ltdWxhdGlvbihkdCk7XG4gIH1cblxuICBwcml2YXRlIHBvbGxJbnB1dHMoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5wYXVzZWQpIHJldHVybjtcblxuICAgIGNvbnN0IHRyYW5zZnVzZVByZXNzZWQgPVxuICAgICAgKHRoaXMua2V5VXAgJiYgUGhhc2VyLklucHV0LktleWJvYXJkLkp1c3REb3duKHRoaXMua2V5VXApKSB8fFxuICAgICAgKHRoaXMua2V5VyAmJiBQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuSnVzdERvd24odGhpcy5rZXlXKSkgfHxcbiAgICAgICh0aGlzLmtleVJpZ2h0ICYmIFBoYXNlci5JbnB1dC5LZXlib2FyZC5KdXN0RG93bih0aGlzLmtleVJpZ2h0KSkgfHxcbiAgICAgICh0aGlzLmtleUQgJiYgUGhhc2VyLklucHV0LktleWJvYXJkLkp1c3REb3duKHRoaXMua2V5RCkpIHx8XG4gICAgICAodGhpcy5rZXlTcGFjZSAmJiBQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuSnVzdERvd24odGhpcy5rZXlTcGFjZSkpO1xuXG4gICAgY29uc3QgZGl2ZXJ0UHJlc3NlZCA9XG4gICAgICAodGhpcy5rZXlEb3duICYmIFBoYXNlci5JbnB1dC5LZXlib2FyZC5KdXN0RG93bih0aGlzLmtleURvd24pKSB8fFxuICAgICAgKHRoaXMua2V5UyAmJiBQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuSnVzdERvd24odGhpcy5rZXlTKSkgfHxcbiAgICAgICh0aGlzLmtleUxlZnQgJiYgUGhhc2VyLklucHV0LktleWJvYXJkLkp1c3REb3duKHRoaXMua2V5TGVmdCkpIHx8XG4gICAgICAodGhpcy5rZXlBICYmIFBoYXNlci5JbnB1dC5LZXlib2FyZC5KdXN0RG93bih0aGlzLmtleUEpKTtcblxuICAgIGlmICh0cmFuc2Z1c2VQcmVzc2VkKSB7XG4gICAgICB0aGlzLnJvdXRlQWN0aW9uKCd0cmFuc2Z1c2UnKTtcbiAgICB9IGVsc2UgaWYgKGRpdmVydFByZXNzZWQpIHtcbiAgICAgIHRoaXMucm91dGVBY3Rpb24oJ2RpdmVydCcpO1xuICAgIH1cblxuICAgIC8vIEhhcmR3YXJlIGdhbWVwYWQgc3VwcG9ydFxuICAgIGNvbnN0IHBhZHMgPSBuYXZpZ2F0b3IuZ2V0R2FtZXBhZHMgPyBuYXZpZ2F0b3IuZ2V0R2FtZXBhZHMoKSA6IFtdO1xuICAgIGNvbnN0IHBhZCA9IHBhZHM/LlswXTtcbiAgICBpZiAocGFkKSB7XG4gICAgICBjb25zdCB1cE5vdyA9IEJvb2xlYW4ocGFkLmJ1dHRvbnNbMTJdPy5wcmVzc2VkIHx8IHBhZC5idXR0b25zWzE1XT8ucHJlc3NlZCB8fCBwYWQuYnV0dG9uc1swXT8ucHJlc3NlZCB8fCAocGFkLmF4ZXNbMV0gPz8gMCkgPCAtMC41KTtcbiAgICAgIGNvbnN0IGRvd25Ob3cgPSBCb29sZWFuKHBhZC5idXR0b25zWzEzXT8ucHJlc3NlZCB8fCBwYWQuYnV0dG9uc1sxNF0/LnByZXNzZWQgfHwgcGFkLmJ1dHRvbnNbMV0/LnByZXNzZWQgfHwgKHBhZC5heGVzWzFdID8/IDApID4gMC41KTtcbiAgICAgIGlmICh1cE5vdyAmJiAhdGhpcy5nYW1lcGFkUHJldlVwKSB0aGlzLnJvdXRlQWN0aW9uKCd0cmFuc2Z1c2UnKTtcbiAgICAgIGlmIChkb3duTm93ICYmICF0aGlzLmdhbWVwYWRQcmV2RG93bikgdGhpcy5yb3V0ZUFjdGlvbignZGl2ZXJ0Jyk7XG4gICAgICB0aGlzLmdhbWVwYWRQcmV2VXAgPSB1cE5vdztcbiAgICAgIHRoaXMuZ2FtZXBhZFByZXZEb3duID0gZG93bk5vdztcbiAgICB9XG4gIH1cblxuICAvKipcbiAgICogRGV0ZXJtaW5pc3RpYyBzaW11bGF0aW9uIHN0ZXAgKGFsc28gaW52b2tlZCBieSB3aW5kb3cuZ2FtZS5zaW0oc2Vjb25kcykpLlxuICAgKi9cbiAgc3RlcFNpbXVsYXRpb24oZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGlmICh0aGlzLnBhdXNlZCkgcmV0dXJuO1xuXG4gICAgdGhpcy5lY2dQaGFzZSArPSBkdCAqICh0aGlzLmFjdGl2ZVBhdGllbnQ/LmluT3ZlcnRpbWUgPyA3LjUgOiAzLjQpO1xuXG4gICAgLy8gU21vb3RobHkgcGl2b3QgdGhlIGdhdGUgYXJtIGRpcmVjdGx5IGFsb25nIHRoZSBhY3RpdmUgYnJhbmNoIHRyYWNrIGFuZ2xlXG4gICAgY29uc3QgdHggPSB0aGlzLmdhdGVSb3V0ZSA9PT0gJ3RyYW5zZnVzZScgPyB0aGlzLmxheW91dC5iYXlYIDogdGhpcy5sYXlvdXQuY2h1dGVYO1xuICAgIGNvbnN0IHR5ID0gdGhpcy5nYXRlUm91dGUgPT09ICd0cmFuc2Z1c2UnID8gdGhpcy5sYXlvdXQuYmF5WSA6IHRoaXMubGF5b3V0LmNodXRlWTtcbiAgICBjb25zdCB0YXJnZXREZWcgPSBQaGFzZXIuTWF0aC5SYWRUb0RlZyhNYXRoLmF0YW4yKHR5IC0gdGhpcy5sYXlvdXQuYmVsdFksIHR4IC0gdGhpcy5sYXlvdXQuZ2F0ZVgpKTtcbiAgICBjb25zdCBjdXJyZW50RGVnID0gdGhpcy5nYXRlQXJtU3ByaXRlLmFuZ2xlO1xuICAgIHRoaXMuZ2F0ZUFybVNwcml0ZS5zZXRBbmdsZShQaGFzZXIuTWF0aC5MaW5lYXIoY3VycmVudERlZywgdGFyZ2V0RGVnLCBNYXRoLm1pbigxLCBkdCAqIDE4KSkpO1xuXG4gICAgLy8gU2NyZWVuIHNoYWtlIGRlY2F5XG4gICAgaWYgKHRoaXMuc2hha2VUaW1lciA+IDApIHtcbiAgICAgIHRoaXMuc2hha2VUaW1lciA9IE1hdGgubWF4KDAsIHRoaXMuc2hha2VUaW1lciAtIGR0KTtcbiAgICAgIGNvbnN0IG1hZyA9IHRoaXMuc2hha2VJbnRlbnNpdHkgKiAodGhpcy5zaGFrZVRpbWVyIC8gMC4zNSk7XG4gICAgICB0aGlzLmNhbWVyYXMubWFpbi5zZXRTY3JvbGwoXG4gICAgICAgIChNYXRoLnNpbih0aGlzLmVjZ1BoYXNlICogMTkpICogbWFnKSxcbiAgICAgICAgKE1hdGguY29zKHRoaXMuZWNnUGhhc2UgKiAyMykgKiBtYWcpLFxuICAgICAgKTtcbiAgICB9IGVsc2UgaWYgKHRoaXMuY2FtZXJhcy5tYWluLnNjcm9sbFggIT09IDAgfHwgdGhpcy5jYW1lcmFzLm1haW4uc2Nyb2xsWSAhPT0gMCkge1xuICAgICAgdGhpcy5jYW1lcmFzLm1haW4uc2V0U2Nyb2xsKDAsIDApO1xuICAgIH1cblxuICAgIC8vIEFuaW1hdGUgdGl0bGUgYmFja2Ryb3AgZ2VudGx5XG4gICAgaWYgKHRoaXMuc2NyZWVuID09PSAndGl0bGUnKSB7XG4gICAgICB0aGlzLmJlbHRTY3JvbGxPZmZzZXQgPSAodGhpcy5iZWx0U2Nyb2xsT2Zmc2V0ICsgZHQgKiA2NSkgJSA0NDtcbiAgICAgIGZvciAoY29uc3QgYmFnIG9mIHRoaXMuYmFncykge1xuICAgICAgICBiYWcucHJvZ3Jlc3MgKz0gZHQgKiAwLjE0O1xuICAgICAgICBpZiAoYmFnLnByb2dyZXNzID4gMC45NikgYmFnLnByb2dyZXNzID0gMC4wNDtcbiAgICAgICAgdGhpcy51cGRhdGVCYWdUcmFuc2Zvcm0oYmFnKTtcbiAgICAgIH1cbiAgICAgIHRoaXMucmVkcmF3RHluYW1pY0ZyYW1lKCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHtcbiAgICAgIHRoaXMucmVkcmF3RHluYW1pY0ZyYW1lKCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgLy8gQ2xvZyBjb3VudGRvd24gJiBhbnRpYm9keSBnb28gYW5pbWF0aW9uXG4gICAgbGV0IGNsb2dTcGVlZEZhY3RvciA9IDEuMDtcbiAgICBpZiAodGhpcy5jbG9nUmVtYWluaW5nID4gMCkge1xuICAgICAgdGhpcy5jbG9nUmVtYWluaW5nID0gTWF0aC5tYXgoMCwgdGhpcy5jbG9nUmVtYWluaW5nIC0gZHQpO1xuICAgICAgY2xvZ1NwZWVkRmFjdG9yID0gMC4xNjtcbiAgICAgIHRoaXMuY2xvZ1RleHQuc2V0VmlzaWJsZSh0cnVlKTtcbiAgICAgIGZvciAoY29uc3QgZyBvZiB0aGlzLmdvb1NwbGF0cykge1xuICAgICAgICBnLnBoYXNlICs9IGR0ICogNi41O1xuICAgICAgICBjb25zdCBwdWxzZSA9IDEgKyBNYXRoLnNpbihnLnBoYXNlKSAqIDAuMDc7XG4gICAgICAgIGcuc3ByaXRlLnNldFNjYWxlKGcuYmFzZVNjYWxlICogcHVsc2UpO1xuICAgICAgICBnLnNwcml0ZS5zZXRBbHBoYShNYXRoLm1pbigxLCB0aGlzLmNsb2dSZW1haW5pbmcgLyAwLjU1KSk7XG4gICAgICB9XG4gICAgICBpZiAodGhpcy5jbG9nUmVtYWluaW5nIDw9IDApIHtcbiAgICAgICAgdGhpcy5jbGVhckdvb1NwbGF0cygpO1xuICAgICAgICB0aGlzLmNsb2dUZXh0LnNldFZpc2libGUoZmFsc2UpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIENvbnZleW9yIGJlbHQgc3BlZWQgKGJhc2UgcmlzZXMgd2l0aCBzaGlmdC93YXZlICsgY29tYm8gc3BlZWQtdXAhKVxuICAgIGNvbnN0IGJhc2VSYXRlID0gMC4xNTUgKyBNYXRoLm1pbigwLjExLCAodGhpcy53YXZlIC0gMSkgKiAwLjAxNCk7XG4gICAgY29uc3QgZWZmZWN0aXZlQmVsdFJhdGUgPSBiYXNlUmF0ZSAqIHRoaXMuYmVsdFNwZWVkTXVsdCAqIGNsb2dTcGVlZEZhY3RvcjtcbiAgICB0aGlzLmJlbHRTY3JvbGxPZmZzZXQgPSAodGhpcy5iZWx0U2Nyb2xsT2Zmc2V0ICsgZHQgKiA0NDAgKiBlZmZlY3RpdmVCZWx0UmF0ZSkgJSA0NDtcblxuICAgIC8vIFNwYXduIGRvbm9yIGJhZ3Mgd2l0aCBjbGVhbiBzcGFjaW5nXG4gICAgdGhpcy5zcGF3blRpbWVyIC09IGR0ICogdGhpcy5iZWx0U3BlZWRNdWx0ICogKHRoaXMuY2xvZ1JlbWFpbmluZyA+IDAgPyAwLjI1IDogMS4wKTtcbiAgICBjb25zdCBsZWZ0bW9zdFByb2dyZXNzID0gdGhpcy5nZXRMZWZ0bW9zdEJlbHRCYWdQcm9ncmVzcygpO1xuICAgIGlmICh0aGlzLnNwYXduVGltZXIgPD0gMCAmJiBsZWZ0bW9zdFByb2dyZXNzID4gMC4yOCAmJiB0aGlzLmFjdGl2ZVBhdGllbnQpIHtcbiAgICAgIGNvbnN0IGRvbm9yVHlwZSA9IHBpY2tOZXh0RG9ub3JCYWcoXG4gICAgICAgIHRoaXMuYWN0aXZlUGF0aWVudC5ibG9vZFR5cGUsXG4gICAgICAgIHRoaXMuY29uc2VjdXRpdmVJbmNvbXBhdGlibGUsXG4gICAgICAgICgpID0+IHRoaXMubmV4dFJhbmRvbSgpLFxuICAgICAgKTtcbiAgICAgIGlmIChpc0NvbXBhdGlibGUoZG9ub3JUeXBlLCB0aGlzLmFjdGl2ZVBhdGllbnQuYmxvb2RUeXBlKSkge1xuICAgICAgICB0aGlzLmNvbnNlY3V0aXZlSW5jb21wYXRpYmxlID0gMDtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMuY29uc2VjdXRpdmVJbmNvbXBhdGlibGUrKztcbiAgICAgIH1cbiAgICAgIHRoaXMuc3Bhd25CYWcoZG9ub3JUeXBlLCAwKTtcbiAgICAgIHRoaXMuc3Bhd25UaW1lciA9IE1hdGgubWF4KDEuMjUsIDIuMzUgLSAodGhpcy53YXZlIC0gMSkgKiAwLjA4KTtcbiAgICB9XG5cbiAgICAvLyBVcGRhdGUgYmFnc1xuICAgIGZvciAobGV0IGkgPSB0aGlzLmJhZ3MubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IGJhZyA9IHRoaXMuYmFnc1tpXTtcbiAgICAgIGlmIChiYWcuc3RhdGUgPT09ICdiZWx0Jykge1xuICAgICAgICBiYWcucHJvZ3Jlc3MgKz0gZHQgKiBlZmZlY3RpdmVCZWx0UmF0ZTtcbiAgICAgICAgaWYgKGJhZy5wcm9ncmVzcyA+PSAxLjApIHtcbiAgICAgICAgICAvLyBCYWcgcmVhY2hlZCB0aGUgZ2F0ZTogYXV0by1yb3V0ZSBhbG9uZyBjdXJyZW50IGdhdGUgcG9zaXRpb25cbiAgICAgICAgICB0aGlzLmRpc3BhdGNoQmFnKGJhZywgdGhpcy5nYXRlUm91dGUpO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIHRoaXMudXBkYXRlQmFnVHJhbnNmb3JtKGJhZyk7XG4gICAgICAgIH1cbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGJhZy5wcm9ncmVzcyArPSBkdCAqIDMuNjtcbiAgICAgICAgaWYgKGJhZy5wcm9ncmVzcyA+PSAxLjApIHtcbiAgICAgICAgICB0aGlzLnJlc29sdmVCYWdBcnJpdmFsKGJhZyk7XG4gICAgICAgICAgYmFnLmNvbnRhaW5lci5kZXN0cm95KCk7XG4gICAgICAgICAgdGhpcy5iYWdzLnNwbGljZShpLCAxKTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICB0aGlzLnVwZGF0ZUJhZ1RyYW5zZm9ybShiYWcpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gVXBkYXRlIGFjdGl2ZSBwYXRpZW50IHRyYXVtYS1jZW50ZXIgdGltZXJcbiAgICBpZiAodGhpcy5hY3RpdmVQYXRpZW50KSB7XG4gICAgICBpZiAodGhpcy5hY3RpdmVQYXRpZW50LnRpbWVyID4gMCkge1xuICAgICAgICB0aGlzLmFjdGl2ZVBhdGllbnQudGltZXIgPSBNYXRoLm1heCgwLCB0aGlzLmFjdGl2ZVBhdGllbnQudGltZXIgLSBkdCk7XG4gICAgICAgIGlmICh0aGlzLmFjdGl2ZVBhdGllbnQudGltZXIgPD0gMCkge1xuICAgICAgICAgIHRoaXMuYWN0aXZlUGF0aWVudC5pbk92ZXJ0aW1lID0gdHJ1ZTtcbiAgICAgICAgICB0aGlzLmFsYXJtUHVsc2VUaW1lciA9IDA7XG4gICAgICAgIH1cbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMuYWN0aXZlUGF0aWVudC5pbk92ZXJ0aW1lID0gdHJ1ZTtcbiAgICAgICAgLy8gU3RhYmlsaXR5IHRpY2tzIGRvd24gY29udGludW91c2x5IGR1cmluZyBjcml0aWNhbCBvdmVydGltZSFcbiAgICAgICAgdGhpcy5zdGFiaWxpdHkgPSBNYXRoLm1heCgwLCB0aGlzLnN0YWJpbGl0eSAtIGR0ICogNi41KTtcbiAgICAgICAgdGhpcy5hbGFybVB1bHNlVGltZXIgLT0gZHQ7XG4gICAgICAgIGlmICh0aGlzLmFsYXJtUHVsc2VUaW1lciA8PSAwKSB7XG4gICAgICAgICAgdGhpcy5hbGFybVB1bHNlVGltZXIgPSAwLjg1O1xuICAgICAgICAgIHRoaXMuYXVkaW8/LnBsYXlBbGFybVB1bHNlKCk7XG4gICAgICAgIH1cbiAgICAgICAgaWYgKHRoaXMuc3RhYmlsaXR5IDw9IDApIHtcbiAgICAgICAgICB0aGlzLnRyaWdnZXJHYW1lT3ZlcignVHJhdW1hIGJheSBzdGFiaWxpdHkgcmVhY2hlZCAwJSBkdXJpbmcgY3JpdGljYWwgb3ZlcnRpbWUuJyk7XG4gICAgICAgICAgcmV0dXJuO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gVXBkYXRlIGZsb2F0aW5nIGNhbGxvdXRzXG4gICAgZm9yIChsZXQgaSA9IHRoaXMuY2FsbG91dHMubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IGMgPSB0aGlzLmNhbGxvdXRzW2ldO1xuICAgICAgYy5saWZlIC09IGR0O1xuICAgICAgYy50ZXh0LnkgKz0gYy52eSAqIGR0O1xuICAgICAgYy50ZXh0LnNldEFscGhhKFBoYXNlci5NYXRoLkNsYW1wKGMubGlmZSAvIChjLm1heExpZmUgKiAwLjQpLCAwLCAxKSk7XG4gICAgICBpZiAoYy5saWZlIDw9IDApIHtcbiAgICAgICAgYy50ZXh0LmRlc3Ryb3koKTtcbiAgICAgICAgdGhpcy5jYWxsb3V0cy5zcGxpY2UoaSwgMSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgdGhpcy5zeW5jUGF0aWVudFBhbmVsVUkoKTtcbiAgICB0aGlzLnJlZHJhd0R5bmFtaWNGcmFtZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBnZXRMZWZ0bW9zdEJlbHRCYWdQcm9ncmVzcygpOiBudW1iZXIge1xuICAgIGxldCBtaW5Qcm9nID0gMS4wO1xuICAgIGZvciAoY29uc3QgYiBvZiB0aGlzLmJhZ3MpIHtcbiAgICAgIGlmIChiLnN0YXRlID09PSAnYmVsdCcgJiYgYi5wcm9ncmVzcyA8IG1pblByb2cpIHtcbiAgICAgICAgbWluUHJvZyA9IGIucHJvZ3Jlc3M7XG4gICAgICB9XG4gICAgfVxuICAgIHJldHVybiBtaW5Qcm9nO1xuICB9XG5cbiAgcHJpdmF0ZSByZXNvbHZlQmFnQXJyaXZhbChiYWc6IEJhZ1J1bnRpbWUpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMuYWN0aXZlUGF0aWVudCkgcmV0dXJuO1xuXG4gICAgY29uc3QgY29tcGF0aWJsZSA9IGlzQ29tcGF0aWJsZShiYWcuYmxvb2RUeXBlLCB0aGlzLmFjdGl2ZVBhdGllbnQuYmxvb2RUeXBlKTtcblxuICAgIGlmIChiYWcuc3RhdGUgPT09ICdyb3V0aW5nX3RyYW5zZnVzZScpIHtcbiAgICAgIGlmIChjb21wYXRpYmxlKSB7XG4gICAgICAgIC8vIENvbXBhdGlibGUgdHJhbnNmdXNpb24hXG4gICAgICAgIHRoaXMuY29tYm8rKztcbiAgICAgICAgaWYgKHRoaXMuY29tYm8gPiB0aGlzLmJlc3RDb21ibykgdGhpcy5iZXN0Q29tYm8gPSB0aGlzLmNvbWJvO1xuICAgICAgICBjb25zdCBtdWx0ID0gTWF0aC5taW4oNSwgMSArIE1hdGguZmxvb3IodGhpcy5jb21ibyAvIDMpKTtcbiAgICAgICAgY29uc3QgcHRzID0gMTAwICogbXVsdDtcbiAgICAgICAgdGhpcy5zY29yZSArPSBwdHM7XG4gICAgICAgIHRoaXMuY2hlY2tCZXN0U2NvcmUoKTtcblxuICAgICAgICAvLyBQdW1waW5nIG91dCBxdWljayBtYXRjaGVzIHNwZWVkcyB1cCB0aGUgaW5jb21pbmcgYmVsdCFcbiAgICAgICAgdGhpcy5iZWx0U3BlZWRNdWx0ID0gTWF0aC5taW4oMS43NSwgdGhpcy5iZWx0U3BlZWRNdWx0ICsgMC4wOCk7XG4gICAgICAgIHRoaXMuYWN0aXZlUGF0aWVudC51bml0c0RlbGl2ZXJlZCsrO1xuICAgICAgICB0aGlzLmF1ZGlvPy5wbGF5VHJhbnNmdXNlT2sodGhpcy5jb21ibyk7XG4gICAgICAgIHRoaXMucHVsc2VTcHJpdGUodGhpcy5iYXlTcHJpdGUsIDB4NGVmMmUxKTtcblxuICAgICAgICBjb25zdCB1bml2ZXJzYWxCb251cyA9IGJhZy5ibG9vZFR5cGUgPT09ICdPLScgPyAnIChVTklWRVJTQUwgT1x1MjIxMiEpJyA6ICcnO1xuICAgICAgICB0aGlzLnNwYXduQ2FsbG91dChcbiAgICAgICAgICB0aGlzLmxheW91dC5iYXlYLFxuICAgICAgICAgIHRoaXMubGF5b3V0LmJheVkgLSA0MCxcbiAgICAgICAgICBgKyR7cHRzfSBTQUZFIE1BVENIJHt1bml2ZXJzYWxCb251c31gLFxuICAgICAgICAgICcjNGVmMmUxJyxcbiAgICAgICAgKTtcblxuICAgICAgICBpZiAodGhpcy5hY3RpdmVQYXRpZW50LnVuaXRzRGVsaXZlcmVkID49IHRoaXMuYWN0aXZlUGF0aWVudC51bml0c05lZWRlZCkge1xuICAgICAgICAgIHRoaXMuY29tcGxldGVBY3RpdmVQYXRpZW50KCk7XG4gICAgICAgIH1cbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIC8vIEluY29tcGF0aWJsZSB0cmFuc2Z1c2lvbiAtPiBJbnN0YW50IGFudGlib2R5IGNsdW1waW5nIGdvbyFcbiAgICAgICAgdGhpcy5jb21ibyA9IDA7XG4gICAgICAgIHRoaXMuYmVsdFNwZWVkTXVsdCA9IE1hdGgubWF4KDEuMCwgdGhpcy5iZWx0U3BlZWRNdWx0IC0gMC4yNSk7XG4gICAgICAgIHRoaXMuc3RhYmlsaXR5ID0gTWF0aC5tYXgoMCwgdGhpcy5zdGFiaWxpdHkgLSAxOCk7XG4gICAgICAgIHRoaXMuY2xvZ1JlbWFpbmluZyA9IHRoaXMuY2xvZ0R1cmF0aW9uO1xuICAgICAgICB0aGlzLnNoYWtlVGltZXIgPSAwLjM1O1xuICAgICAgICB0aGlzLnNoYWtlSW50ZW5zaXR5ID0gNztcblxuICAgICAgICBjb25zdCByZWFzb24gPSBnZXRJbmNvbXBhdGliaWxpdHlSZWFzb24oYmFnLmJsb29kVHlwZSwgdGhpcy5hY3RpdmVQYXRpZW50LmJsb29kVHlwZSk7XG4gICAgICAgIHRoaXMuYXVkaW8/LnBsYXlBbnRpYm9keVNwbGF0KCk7XG4gICAgICAgIHRoaXMucHVsc2VTcHJpdGUodGhpcy5iYXlTcHJpdGUsIDB4ZmY0ZDZkKTtcbiAgICAgICAgdGhpcy5zcGF3bkdvb1NwbGF0cygpO1xuICAgICAgICB0aGlzLnNwYXduQ2FsbG91dCh0aGlzLmxheW91dC5iYXlYLCB0aGlzLmxheW91dC5iYXlZIC0gNDIsIHJlYXNvbiwgJyNmZjVjN2EnKTtcblxuICAgICAgICBpZiAodGhpcy5zdGFiaWxpdHkgPD0gMCkge1xuICAgICAgICAgIHRoaXMudHJpZ2dlckdhbWVPdmVyKGBJbmNvbXBhdGlibGUgJHtiYWcuYmxvb2RUeXBlfSB0cmFuc2Z1c2lvbiBjYXVzZWQgZmF0YWwgYW50aWJvZHkgY2x1bXBpbmchYCk7XG4gICAgICAgICAgcmV0dXJuO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfSBlbHNlIHtcbiAgICAgIC8vIERpdmVydGVkIHRvIFJldHVybiBDaHV0ZVxuICAgICAgaWYgKCFjb21wYXRpYmxlKSB7XG4gICAgICAgIHRoaXMuY29tYm8rKztcbiAgICAgICAgaWYgKHRoaXMuY29tYm8gPiB0aGlzLmJlc3RDb21ibykgdGhpcy5iZXN0Q29tYm8gPSB0aGlzLmNvbWJvO1xuICAgICAgICBjb25zdCBwdHMgPSAyNSAqIE1hdGgubWluKDQsIDEgKyBNYXRoLmZsb29yKHRoaXMuY29tYm8gLyA0KSk7XG4gICAgICAgIHRoaXMuc2NvcmUgKz0gcHRzO1xuICAgICAgICB0aGlzLmNoZWNrQmVzdFNjb3JlKCk7XG4gICAgICAgIHRoaXMuYmVsdFNwZWVkTXVsdCA9IE1hdGgubWluKDEuNzUsIHRoaXMuYmVsdFNwZWVkTXVsdCArIDAuMDMpO1xuICAgICAgICB0aGlzLmF1ZGlvPy5wbGF5U2FmZVJlamVjdCgpO1xuICAgICAgICB0aGlzLnB1bHNlU3ByaXRlKHRoaXMuY2h1dGVTcHJpdGUsIDB4ZmZkMTY2KTtcbiAgICAgICAgdGhpcy5zcGF3bkNhbGxvdXQodGhpcy5sYXlvdXQuY2h1dGVYLCB0aGlzLmxheW91dC5jaHV0ZVkgLSAzNiwgYCske3B0c30gU0FGRSBESVZFUlRgLCAnI2ZmZDE2NicpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgLy8gRGl2ZXJ0ZWQgYSBjb21wYXRpYmxlIGJhZyBcdTIwMTQgZ2VudGxlIGZlZWRiYWNrLCBubyBjbG9nIG9yIHN0YWJpbGl0eSBoaXRcbiAgICAgICAgdGhpcy5jb21ibyA9IDA7XG4gICAgICAgIHRoaXMuYXVkaW8/LnBsYXlHYXRlQ2xpY2soKTtcbiAgICAgICAgdGhpcy5zcGF3bkNhbGxvdXQodGhpcy5sYXlvdXQuY2h1dGVYLCB0aGlzLmxheW91dC5jaHV0ZVkgLSAzNiwgJ0NPTVBBVElCTEUgRElWRVJURUQnLCAnIzk0YjhkNCcpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgY29tcGxldGVBY3RpdmVQYXRpZW50KCk6IHZvaWQge1xuICAgIHRoaXMucGF0aWVudHNTdGFiaWxpemVkKys7XG4gICAgY29uc3QgYm9udXMgPSAyNTAgKyB0aGlzLndhdmUgKiA1MDtcbiAgICB0aGlzLnNjb3JlICs9IGJvbnVzO1xuICAgIHRoaXMuY2hlY2tCZXN0U2NvcmUoKTtcbiAgICB0aGlzLnN0YWJpbGl0eSA9IE1hdGgubWluKDEwMCwgdGhpcy5zdGFiaWxpdHkgKyAxMCk7XG4gICAgdGhpcy53YXZlID0gMSArIE1hdGguZmxvb3IodGhpcy5wYXRpZW50c1N0YWJpbGl6ZWQgLyAyKTtcblxuICAgIHRoaXMuYXVkaW8/LnBsYXlQYXRpZW50U3RhYmlsaXplZCgpO1xuICAgIHRoaXMuc3Bhd25DYWxsb3V0KFxuICAgICAgdGhpcy5sYXlvdXQucGF0aWVudFgsXG4gICAgICB0aGlzLmxheW91dC5wYXRpZW50WSAtIHRoaXMubGF5b3V0LnBhdGllbnRIICogMC40MixcbiAgICAgIGBQQVRJRU5UIFNUQUJJTElaRUQgKyR7Ym9udXN9IWAsXG4gICAgICAnIzdlZjdlYScsXG4gICAgKTtcblxuICAgIC8vIEFkdmFuY2UgcXVldWVcbiAgICB0aGlzLmFjdGl2ZVBhdGllbnQgPSB0aGlzLm5leHRQYXRpZW50ID8/IGNyZWF0ZVBhdGllbnRPcmRlcigrK3RoaXMucGF0aWVudENvdW50ZXIsICgpID0+IHRoaXMubmV4dFJhbmRvbSgpKTtcbiAgICB0aGlzLnBhdGllbnRDb3VudGVyID0gTWF0aC5tYXgodGhpcy5wYXRpZW50Q291bnRlciwgdGhpcy5hY3RpdmVQYXRpZW50LmlkKSArIDE7XG4gICAgdGhpcy5uZXh0UGF0aWVudCA9IGNyZWF0ZVBhdGllbnRPcmRlcih0aGlzLnBhdGllbnRDb3VudGVyLCAoKSA9PiB0aGlzLm5leHRSYW5kb20oKSk7XG4gICAgdGhpcy5jb25zZWN1dGl2ZUluY29tcGF0aWJsZSA9IDA7XG4gICAgdGhpcy5zeW5jUGF0aWVudFBhbmVsVUkoKTtcbiAgfVxuXG4gIHByaXZhdGUgY2hlY2tCZXN0U2NvcmUoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NvcmUgPiB0aGlzLmJlc3RTY29yZSkge1xuICAgICAgdGhpcy5iZXN0U2NvcmUgPSB0aGlzLnNjb3JlO1xuICAgICAgdGhpcy5jYWxsYmFja3M/Lm9uU2NvcmVNaWxlc3RvbmUodGhpcy5iZXN0U2NvcmUpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgdHJpZ2dlckdhbWVPdmVyKHJlYXNvbjogc3RyaW5nKTogdm9pZCB7XG4gICAgdGhpcy5zY3JlZW4gPSAnZ2FtZW92ZXInO1xuICAgIHRoaXMuYXVkaW8/LnBsYXlHYW1lT3ZlcigpO1xuICAgIHRoaXMuY2xlYXJHb29TcGxhdHMoKTtcbiAgICB0aGlzLmNsb2dUZXh0LnNldFZpc2libGUoZmFsc2UpO1xuICAgIGNvbnN0IHNuYXAgPSB0aGlzLmdldFN0YXRlU25hcHNob3QoKTtcbiAgICBjb25zdCByZWFzb25FbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdnYW1lb3Zlci1yZWFzb24nKTtcbiAgICBpZiAocmVhc29uRWwpIHJlYXNvbkVsLnRleHRDb250ZW50ID0gcmVhc29uO1xuICAgIHRoaXMuY2FsbGJhY2tzPy5vblNjcmVlbkNoYW5nZSgnZ2FtZW92ZXInLCBzbmFwKTtcbiAgfVxuXG4gIHByaXZhdGUgcHVsc2VTcHJpdGUoc3ByaXRlOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2UsIHRpbnRDb2xvcjogbnVtYmVyKTogdm9pZCB7XG4gICAgc3ByaXRlLnNldFRpbnQodGludENvbG9yKTtcbiAgICB0aGlzLnRpbWUuZGVsYXllZENhbGwoMTgwLCAoKSA9PiB7XG4gICAgICBpZiAoc3ByaXRlLmFjdGl2ZSkgc3ByaXRlLmNsZWFyVGludCgpO1xuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBzcGF3bkdvb1NwbGF0cygpOiB2b2lkIHtcbiAgICB0aGlzLmNsZWFyR29vU3BsYXRzKCk7XG4gICAgY29uc3QgeyBnYXRlWCwgYmVsdFksIGJlbHRIIH0gPSB0aGlzLmxheW91dDtcbiAgICBjb25zdCBzcG90cyA9IFtcbiAgICAgIHsgeDogZ2F0ZVggLSA2LCB5OiBiZWx0WSwgczogYmVsdEggLyAyMzAgfSxcbiAgICAgIHsgeDogZ2F0ZVggLSBiZWx0SCAqIDAuNzIsIHk6IGJlbHRZIC0gYmVsdEggKiAwLjE0LCBzOiBiZWx0SCAvIDI3MCB9LFxuICAgICAgeyB4OiBnYXRlWCAtIGJlbHRIICogMS4yOCwgeTogYmVsdFkgKyBiZWx0SCAqIDAuMTIsIHM6IGJlbHRIIC8gMjkwIH0sXG4gICAgXTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IHNwb3RzLmxlbmd0aDsgaSsrKSB7XG4gICAgICBjb25zdCBzcCA9IHNwb3RzW2ldO1xuICAgICAgY29uc3QgaW1nID0gdGhpcy5hZGQuaW1hZ2Uoc3AueCwgc3AueSwgJ2FudGlib2R5X2dvbycpLnNldERlcHRoKDEzKS5zZXRTY2FsZShzcC5zKTtcbiAgICAgIGltZy5zZXRBbmdsZShpICogNDcgLSAyMCk7XG4gICAgICB0aGlzLmdvb1NwbGF0cy5wdXNoKHsgc3ByaXRlOiBpbWcsIGJhc2VTY2FsZTogc3AucywgcGhhc2U6IGkgKiAxLjQgfSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBjbGVhckdvb1NwbGF0cygpOiB2b2lkIHtcbiAgICBmb3IgKGNvbnN0IGcgb2YgdGhpcy5nb29TcGxhdHMpIHtcbiAgICAgIGcuc3ByaXRlLmRlc3Ryb3koKTtcbiAgICB9XG4gICAgdGhpcy5nb29TcGxhdHMgPSBbXTtcbiAgfVxuXG4gIHByaXZhdGUgc3Bhd25DYWxsb3V0KHg6IG51bWJlciwgeTogbnVtYmVyLCBtZXNzYWdlOiBzdHJpbmcsIGNvbG9yOiBzdHJpbmcpOiB2b2lkIHtcbiAgICBjb25zdCB0eHQgPSB0aGlzLmFkZC50ZXh0KHgsIHksIG1lc3NhZ2UsIHtcbiAgICAgIGZvbnRGYW1pbHk6ICdDaGFrcmFQZXRjaCwgc2Fucy1zZXJpZicsXG4gICAgICBmb250U2l6ZTogdGhpcy5sYXlvdXQuY29tcGFjdCA/ICcxM3B4JyA6ICcxNnB4JyxcbiAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgY29sb3IsXG4gICAgICBzdHJva2U6ICcjMDcxMTFhJyxcbiAgICAgIHN0cm9rZVRoaWNrbmVzczogNCxcbiAgICB9KS5zZXRPcmlnaW4oMC41KS5zZXREZXB0aCgyNik7XG5cbiAgICB0aGlzLmNhbGxvdXRzLnB1c2goeyB0ZXh0OiB0eHQsIGxpZmU6IDEuMzUsIG1heExpZmU6IDEuMzUsIHZ5OiAtMzQgfSk7XG4gIH1cblxuICBwcml2YXRlIHN5bmNQYXRpZW50UGFuZWxVSSgpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMuYWN0aXZlUGF0aWVudCkgcmV0dXJuO1xuICAgIHRoaXMucGF0aWVudEhlYWRlclR4dC5zZXRUZXh0KHRoaXMuYWN0aXZlUGF0aWVudC5jb2RlTmFtZSk7XG4gICAgY29uc3QgbmV4dExhYmVsID0gdGhpcy5uZXh0UGF0aWVudCA/IHRoaXMubmV4dFBhdGllbnQuYmxvb2RUeXBlLnJlcGxhY2UoJy0nLCAnXHUyMjEyJykgOiAnLS0tJztcbiAgICB0aGlzLnBhdGllbnROZXh0VHh0LnNldFRleHQoYE5FWFQ6ICR7bmV4dExhYmVsfWApO1xuICAgIHRoaXMucGF0aWVudEJhZGdlSW1nLnNldFRleHR1cmUoYmFkZ2VUZXh0dXJlS2V5KHRoaXMuYWN0aXZlUGF0aWVudC5ibG9vZFR5cGUpKTtcblxuICAgIC8vIFNob3cgZXhwbGljaXQgYWNjZXB0cyBoaW50IG9uIGVhcmx5IHNoaWZ0czsga2VlcCB1bml2ZXJzYWwgaGludHMgYWx3YXlzIGhlbHBmdWxcbiAgICBpZiAodGhpcy53YXZlIDw9IDIgfHwgdGhpcy5hY3RpdmVQYXRpZW50LmJsb29kVHlwZSA9PT0gJ08tJyB8fCB0aGlzLmFjdGl2ZVBhdGllbnQuYmxvb2RUeXBlID09PSAnQUIrJykge1xuICAgICAgdGhpcy5wYXRpZW50SGludFR4dC5zZXRUZXh0KGZvcm1hdFNob3J0QWNjZXB0c0hpbnQodGhpcy5hY3RpdmVQYXRpZW50LmJsb29kVHlwZSkpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnBhdGllbnRIaW50VHh0LnNldFRleHQoJ01hdGNoIHN1Z2FyIGZsYWdzIHNhZmVseScpO1xuICAgIH1cblxuICAgIGNvbnN0IGZpbGxlZCA9ICdcdTI1Q0YgJy5yZXBlYXQodGhpcy5hY3RpdmVQYXRpZW50LnVuaXRzRGVsaXZlcmVkKTtcbiAgICBjb25zdCBlbXB0eSA9ICdcdTI1Q0IgJy5yZXBlYXQoTWF0aC5tYXgoMCwgdGhpcy5hY3RpdmVQYXRpZW50LnVuaXRzTmVlZGVkIC0gdGhpcy5hY3RpdmVQYXRpZW50LnVuaXRzRGVsaXZlcmVkKSk7XG4gICAgdGhpcy5wYXRpZW50VW5pdHNUeHQuc2V0VGV4dChgVU5JVFM6ICR7KGZpbGxlZCArIGVtcHR5KS50cmltKCl9YCk7XG5cbiAgICBpZiAodGhpcy5hY3RpdmVQYXRpZW50LmluT3ZlcnRpbWUpIHtcbiAgICAgIHRoaXMucGF0aWVudFRpbWVyVHh0LnNldFRleHQoJ0NSSVRJQ0FMISAwLjBzJykuc2V0Q29sb3IoJyNmZjVjN2EnKTtcbiAgICB9IGVsc2Uge1xuICAgICAgY29uc3QgdCA9IHRoaXMuYWN0aXZlUGF0aWVudC50aW1lcjtcbiAgICAgIHRoaXMucGF0aWVudFRpbWVyVHh0XG4gICAgICAgIC5zZXRUZXh0KGAke3QudG9GaXhlZCgxKX1zYClcbiAgICAgICAgLnNldENvbG9yKHQgPCA0LjUgPyAnI2ZmYjcwMycgOiAnI2ZmZmZmZicpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgcmVkcmF3RHluYW1pY0ZyYW1lKCk6IHZvaWQge1xuICAgIGNvbnN0IHtcbiAgICAgIHcsIGgsIGNvbXBhY3QsIGh1ZEgsIGJlbHRZLCBiZWx0SCwgZ2F0ZVgsIGJheVgsIGJheVksIGNodXRlWCwgY2h1dGVZLFxuICAgICAgcGF0aWVudFgsIHBhdGllbnRZLCBwYXRpZW50VywgcGF0aWVudEgsXG4gICAgfSA9IHRoaXMubGF5b3V0O1xuXG4gICAgLy8gMS4gQW5pbWF0ZWQgY29udmV5b3IgdHJlYWRzLCBzY2FubmVyIGJyYWNrZXRzLCBhbmQgYWN0aXZlIHJvdXRlIGNoZXZyb25zXG4gICAgY29uc3QgYmcgPSB0aGlzLmR5bmFtaWNCZWx0R2Z4O1xuICAgIGJnLmNsZWFyKCk7XG5cbiAgICAvLyBNZXRhbGxpYyBjb252ZXlvciByb2xsZXJzIHNjcm9sbGluZyBsZWZ0LXRvLXJpZ2h0XG4gICAgYmcubGluZVN0eWxlKDMsIDB4MjYzZjU0LCAwLjkpO1xuICAgIGZvciAobGV0IHggPSB0aGlzLmJlbHRTY3JvbGxPZmZzZXQ7IHggPCBnYXRlWDsgeCArPSA0NCkge1xuICAgICAgYmcuYmVnaW5QYXRoKCk7XG4gICAgICBiZy5tb3ZlVG8oeCwgYmVsdFkgLSBiZWx0SCAqIDAuNDIpO1xuICAgICAgYmcubGluZVRvKHgsIGJlbHRZICsgYmVsdEggKiAwLjQyKTtcbiAgICAgIGJnLnN0cm9rZVBhdGgoKTtcbiAgICB9XG5cbiAgICAvLyBDZW50ZXIgZ2xvd2luZyBndWlkZSBjaGV2cm9uIHN0cmlwZSBhbG9uZyBiZWx0XG4gICAgYmcubGluZVN0eWxlKDIsIHRoaXMuY2xvZ1JlbWFpbmluZyA+IDAgPyAweGZmNGQ2ZCA6IDB4MmVjNGI2LCAwLjQ1KTtcbiAgICBiZy5iZWdpblBhdGgoKTtcbiAgICBiZy5tb3ZlVG8oMCwgYmVsdFkpO1xuICAgIGJnLmxpbmVUbyhnYXRlWCAtIDgsIGJlbHRZKTtcbiAgICBiZy5zdHJva2VQYXRoKCk7XG5cbiAgICAvLyBIaWdobGlnaHQgYWN0aXZlIGJyYW5jaCB0cmFja1xuICAgIGNvbnN0IGFjdGl2ZVRhcmdldFggPSB0aGlzLmdhdGVSb3V0ZSA9PT0gJ3RyYW5zZnVzZScgPyBiYXlYIDogY2h1dGVYO1xuICAgIGNvbnN0IGFjdGl2ZVRhcmdldFkgPSB0aGlzLmdhdGVSb3V0ZSA9PT0gJ3RyYW5zZnVzZScgPyBiYXlZIDogY2h1dGVZO1xuICAgIGNvbnN0IGFjdGl2ZUNvbG9yID0gdGhpcy5nYXRlUm91dGUgPT09ICd0cmFuc2Z1c2UnID8gMHg0ZWYyZTEgOiAweGZmYjcwMztcbiAgICBiZy5saW5lU3R5bGUoNiwgYWN0aXZlQ29sb3IsIDAuNDUpO1xuICAgIGJnLmJlZ2luUGF0aCgpO1xuICAgIGJnLm1vdmVUbyhnYXRlWCwgYmVsdFkpO1xuICAgIGJnLmxpbmVUbyhhY3RpdmVUYXJnZXRYLCBhY3RpdmVUYXJnZXRZKTtcbiAgICBiZy5zdHJva2VQYXRoKCk7XG5cbiAgICAvLyBHYXRlIFNjYW5uZXIgYnJhY2tldCBib3hcbiAgICBjb25zdCBzY2FuVyA9IGJlbHRIICogMC45NTtcbiAgICBjb25zdCBzY2FuSCA9IGJlbHRIICogMS4wNjtcbiAgICBjb25zdCBzY2FuWCA9IGdhdGVYIC0gYmVsdEggKiAwLjg0O1xuICAgIGNvbnN0IHNjYW5ZID0gYmVsdFkgLSBzY2FuSCAqIDAuNTtcbiAgICBiZy5saW5lU3R5bGUoMywgYWN0aXZlQ29sb3IsIDAuOTUpO1xuICAgIGNvbnN0IGNvcm5lciA9IDE0O1xuICAgIGNvbnN0IGRyYXdDb3JuZXIgPSAoeDE6IG51bWJlciwgeTE6IG51bWJlciwgeDI6IG51bWJlciwgeTI6IG51bWJlciwgeDM6IG51bWJlciwgeTM6IG51bWJlcikgPT4ge1xuICAgICAgYmcuYmVnaW5QYXRoKCk7XG4gICAgICBiZy5tb3ZlVG8oeDEsIHkxKTtcbiAgICAgIGJnLmxpbmVUbyh4MiwgeTIpO1xuICAgICAgYmcubGluZVRvKHgzLCB5Myk7XG4gICAgICBiZy5zdHJva2VQYXRoKCk7XG4gICAgfTtcbiAgICAvLyBUb3AtbGVmdFxuICAgIGRyYXdDb3JuZXIoc2NhblgsIHNjYW5ZICsgY29ybmVyLCBzY2FuWCwgc2NhblksIHNjYW5YICsgY29ybmVyLCBzY2FuWSk7XG4gICAgLy8gVG9wLXJpZ2h0XG4gICAgZHJhd0Nvcm5lcihzY2FuWCArIHNjYW5XIC0gY29ybmVyLCBzY2FuWSwgc2NhblggKyBzY2FuVywgc2NhblksIHNjYW5YICsgc2NhblcsIHNjYW5ZICsgY29ybmVyKTtcbiAgICAvLyBCb3R0b20tbGVmdFxuICAgIGRyYXdDb3JuZXIoc2NhblgsIHNjYW5ZICsgc2NhbkggLSBjb3JuZXIsIHNjYW5YLCBzY2FuWSArIHNjYW5ILCBzY2FuWCArIGNvcm5lciwgc2NhblkgKyBzY2FuSCk7XG4gICAgLy8gQm90dG9tLXJpZ2h0XG4gICAgZHJhd0Nvcm5lcihzY2FuWCArIHNjYW5XIC0gY29ybmVyLCBzY2FuWSArIHNjYW5ILCBzY2FuWCArIHNjYW5XLCBzY2FuWSArIHNjYW5ILCBzY2FuWCArIHNjYW5XLCBzY2FuWSArIHNjYW5IIC0gY29ybmVyKTtcblxuICAgIC8vIDIuIFRvcCBIVUQgYmFyICYgU3RhYmlsaXR5IG1ldGVyICsgUGF0aWVudCBUaW1lciBiYXIgKyBDbG9nIGNsZWFyaW5nIGJhclxuICAgIGNvbnN0IGhnID0gdGhpcy5odWRHZng7XG4gICAgaGcuY2xlYXIoKTtcblxuICAgIC8vIFRvcCBjbGluaWNhbCBoZWFkZXIgYmFyIChmdWxsIHdpZHRoLCBzZW1pLW9wYXF1ZSBkYXJrIHNsYXRlKVxuICAgIGhnLmZpbGxTdHlsZSgweDA5MTMxZSwgMC44OCk7XG4gICAgaGcuZmlsbFJlY3QoMCwgMCwgdywgaHVkSCk7XG4gICAgaGcubGluZVN0eWxlKDIsIDB4MmVjNGI2LCAwLjQ1KTtcbiAgICBoZy5iZWdpblBhdGgoKTtcbiAgICBoZy5tb3ZlVG8oMCwgaHVkSCk7XG4gICAgaGcubGluZVRvKHcsIGh1ZEgpO1xuICAgIGhnLnN0cm9rZVBhdGgoKTtcblxuICAgIC8vIFN0YWJpbGl0eSBwcm9ncmVzcyBiYXJcbiAgICBjb25zdCBzdGFiWCA9IGNvbXBhY3QgPyAxMiA6IDE4O1xuICAgIGNvbnN0IHN0YWJXID0gY29tcGFjdCA/IDEyNCA6IDE3NjtcbiAgICBjb25zdCBzdGFiWSA9IGh1ZEggKiAwLjUgKyA0O1xuICAgIGNvbnN0IHN0YWJIID0gMTI7XG4gICAgaGcuZmlsbFN0eWxlKDB4MTgyYjNkLCAxKTtcbiAgICBoZy5maWxsUm91bmRlZFJlY3Qoc3RhYlgsIHN0YWJZLCBzdGFiVywgc3RhYkgsIDUpO1xuICAgIGNvbnN0IHN0YWJGcmFjID0gUGhhc2VyLk1hdGguQ2xhbXAodGhpcy5zdGFiaWxpdHkgLyAxMDAsIDAsIDEpO1xuICAgIGNvbnN0IHN0YWJDb2wgPSB0aGlzLnN0YWJpbGl0eSA+IDUwID8gMHgyZWM0YjYgOiB0aGlzLnN0YWJpbGl0eSA+IDI1ID8gMHhmZmI3MDMgOiAweGZmNGQ2ZDtcbiAgICBoZy5maWxsU3R5bGUoc3RhYkNvbCwgMSk7XG4gICAgaGcuZmlsbFJvdW5kZWRSZWN0KHN0YWJYLCBzdGFiWSwgTWF0aC5tYXgoNCwgc3RhYlcgKiBzdGFiRnJhYyksIHN0YWJILCA1KTtcblxuICAgIHRoaXMuaHVkU3RhYmlsaXR5VmFsXG4gICAgICAuc2V0VGV4dChgJHtNYXRoLmNlaWwodGhpcy5zdGFiaWxpdHkpfSVgKVxuICAgICAgLnNldENvbG9yKHRoaXMuc3RhYmlsaXR5ID4gNTAgPyAnIzRlZjJlMScgOiB0aGlzLnN0YWJpbGl0eSA+IDI1ID8gJyNmZmI3MDMnIDogJyNmZjVjN2EnKTtcbiAgICB0aGlzLmh1ZFNjb3JlVmFsLnNldFRleHQoYCR7dGhpcy5zY29yZX1gKTtcbiAgICB0aGlzLmh1ZENvbWJvVmFsLnNldFRleHQoYENPTUJPIHgke01hdGgubWF4KDEsIHRoaXMuY29tYm8pfWApO1xuICAgIHRoaXMuaHVkV2F2ZVZhbC5zZXRUZXh0KGBTSElGVCAke3RoaXMud2F2ZX1gKTtcbiAgICB0aGlzLmh1ZFNwZWVkVmFsLnNldFRleHQoYEJFTFQgJHt0aGlzLmJlbHRTcGVlZE11bHQudG9GaXhlZCgyKX14YCk7XG5cbiAgICAvLyBQYXRpZW50IHRyYXVtYSB0aW1lciBiYXIgaW5zaWRlIHBhdGllbnQgY2FyZFxuICAgIGlmICh0aGlzLmFjdGl2ZVBhdGllbnQpIHtcbiAgICAgIGNvbnN0IGJhclcgPSBwYXRpZW50VyAqIDAuODI7XG4gICAgICBjb25zdCBiYXJIID0gMTA7XG4gICAgICBjb25zdCBiYXJYID0gcGF0aWVudFggLSBiYXJXICogMC41O1xuICAgICAgY29uc3QgYmFyWSA9IHBhdGllbnRZICsgcGF0aWVudEggKiAwLjMyO1xuICAgICAgY29uc3QgZnJhYyA9IFBoYXNlci5NYXRoLkNsYW1wKHRoaXMuYWN0aXZlUGF0aWVudC50aW1lciAvIHRoaXMuYWN0aXZlUGF0aWVudC5tYXhUaW1lciwgMCwgMSk7XG4gICAgICBoZy5maWxsU3R5bGUoMHgxNjI5M2IsIDEpO1xuICAgICAgaGcuZmlsbFJvdW5kZWRSZWN0KGJhclgsIGJhclksIGJhclcsIGJhckgsIDQpO1xuICAgICAgY29uc3QgdENvbCA9IHRoaXMuYWN0aXZlUGF0aWVudC5pbk92ZXJ0aW1lID8gMHhmZjRkNmQgOiBmcmFjIDwgMC4yOCA/IDB4ZmZiNzAzIDogMHgzNmUyZDI7XG4gICAgICBoZy5maWxsU3R5bGUodENvbCwgMSk7XG4gICAgICBoZy5maWxsUm91bmRlZFJlY3QoYmFyWCwgYmFyWSwgYmFyVyAqIGZyYWMsIGJhckgsIDQpO1xuICAgIH1cblxuICAgIC8vIENsb2cgY2xlYXJpbmcgcHJvZ3Jlc3MgYmFyXG4gICAgaWYgKHRoaXMuY2xvZ1JlbWFpbmluZyA+IDApIHtcbiAgICAgIGNvbnN0IGN3ID0gMTgwO1xuICAgICAgY29uc3QgY3ggPSBnYXRlWCAqIDAuNzIgLSBjdyAqIDAuNTtcbiAgICAgIGNvbnN0IGN5ID0gYmVsdFkgLSBiZWx0SCAqIDAuNzg7XG4gICAgICBoZy5maWxsU3R5bGUoMHgyODBjMTYsIDAuOSk7XG4gICAgICBoZy5maWxsUm91bmRlZFJlY3QoY3gsIGN5LCBjdywgOCwgNCk7XG4gICAgICBoZy5maWxsU3R5bGUoMHhmZjRkNmQsIDEpO1xuICAgICAgaGcuZmlsbFJvdW5kZWRSZWN0KGN4LCBjeSwgY3cgKiAodGhpcy5jbG9nUmVtYWluaW5nIC8gdGhpcy5jbG9nRHVyYXRpb24pLCA4LCA0KTtcbiAgICB9XG5cbiAgICAvLyAzLiBMaXZlIEVDRyBoZWFydGJlYXQgd2F2ZWZvcm0gb24gcGF0aWVudCBjYXJkXG4gICAgY29uc3QgZWcgPSB0aGlzLmVjZ0dmeDtcbiAgICBlZy5jbGVhcigpO1xuICAgIGNvbnN0IGVjZ1ggPSBwYXRpZW50WCAtIHBhdGllbnRXICogMC40O1xuICAgIGNvbnN0IGVjZ1cgPSBwYXRpZW50VyAqIDAuODtcbiAgICBjb25zdCBlY2dZID0gcGF0aWVudFkgLSBwYXRpZW50SCAqIDAuMzM7XG4gICAgY29uc3QgZWNnQ29sID0gdGhpcy5hY3RpdmVQYXRpZW50Py5pbk92ZXJ0aW1lID8gMHhmZjRkNmQgOiAweDM2ZTJkMjtcbiAgICBlZy5saW5lU3R5bGUoMiwgZWNnQ29sLCAwLjg1KTtcbiAgICBlZy5iZWdpblBhdGgoKTtcbiAgICBjb25zdCBzdGVwcyA9IDI4O1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDw9IHN0ZXBzOyBpKyspIHtcbiAgICAgIGNvbnN0IHQgPSBpIC8gc3RlcHM7XG4gICAgICBjb25zdCBweCA9IGVjZ1ggKyB0ICogZWNnVztcbiAgICAgIGNvbnN0IHdhdmVQb3MgPSAoKHQgKiAyLjIgLSB0aGlzLmVjZ1BoYXNlICogMC4zNSkgJSAxICsgMSkgJSAxO1xuICAgICAgbGV0IG9mZnNldCA9IDA7XG4gICAgICBpZiAod2F2ZVBvcyA+IDAuNDIgJiYgd2F2ZVBvcyA8IDAuNDcpIG9mZnNldCA9IC0xMDtcbiAgICAgIGVsc2UgaWYgKHdhdmVQb3MgPj0gMC40NyAmJiB3YXZlUG9zIDwgMC41MSkgb2Zmc2V0ID0gNztcbiAgICAgIGVsc2UgaWYgKHdhdmVQb3MgPj0gMC41MSAmJiB3YXZlUG9zIDwgMC41Nikgb2Zmc2V0ID0gLTQ7XG4gICAgICBpZiAoaSA9PT0gMCkgZWcubW92ZVRvKHB4LCBlY2dZICsgb2Zmc2V0KTtcbiAgICAgIGVsc2UgZWcubGluZVRvKHB4LCBlY2dZICsgb2Zmc2V0KTtcbiAgICB9XG4gICAgZWcuc3Ryb2tlUGF0aCgpO1xuXG4gICAgLy8gNC4gUmVkIEVtZXJnZW5jeSBMaWdodHMgZmxhc2ggd2hlbiBwYXRpZW50IHRpbWVyIHJ1bnMgb3V0IVxuICAgIGNvbnN0IGVtID0gdGhpcy5lbWVyZ2VuY3lHZng7XG4gICAgZW0uY2xlYXIoKTtcbiAgICBpZiAodGhpcy5zY3JlZW4gPT09ICdwbGF5aW5nJyAmJiB0aGlzLmFjdGl2ZVBhdGllbnQ/LmluT3ZlcnRpbWUpIHtcbiAgICAgIGNvbnN0IHB1bHNlID0gMC41ICsgMC41ICogTWF0aC5zaW4odGhpcy5lY2dQaGFzZSAqIDEuNCk7XG4gICAgICBjb25zdCBhbHBoYSA9IDAuMTQgKyBwdWxzZSAqIDAuMjQ7XG4gICAgICBlbS5saW5lU3R5bGUoMTQsIDB4ZmYyYTU0LCBhbHBoYSArIDAuMTgpO1xuICAgICAgZW0uc3Ryb2tlUmVjdCg3LCBodWRIICsgNywgdyAtIDE0LCBoIC0gaHVkSCAtIDE0KTtcblxuICAgICAgLy8gRmxhc2hpbmcgcmVkIGJlYWNvbiByaW5ncyBhcm91bmQgcGF0aWVudCBtb25pdG9yXG4gICAgICBlbS5saW5lU3R5bGUoNSwgMHhmZjJhNTQsIDAuNCArIHB1bHNlICogMC41NSk7XG4gICAgICBlbS5zdHJva2VSb3VuZGVkUmVjdChcbiAgICAgICAgcGF0aWVudFggLSBwYXRpZW50VyAqIDAuNSAtIDQsXG4gICAgICAgIHBhdGllbnRZIC0gcGF0aWVudEggKiAwLjUgLSA0LFxuICAgICAgICBwYXRpZW50VyArIDgsXG4gICAgICAgIHBhdGllbnRIICsgOCxcbiAgICAgICAgMTYsXG4gICAgICApO1xuICAgIH1cbiAgfVxuXG4gIGdldFN0YXRlU25hcHNob3QoKTogR2FtZVN0YXRlU25hcHNob3Qge1xuICAgIGNvbnN0IGdhdGVCYWcgPSB0aGlzLmZpbmRBY3RpdmVHYXRlQmFnKCk7XG4gICAgY29uc3QgYWN0aXZlQmFnID1cbiAgICAgIGdhdGVCYWcgJiYgdGhpcy5hY3RpdmVQYXRpZW50XG4gICAgICAgID8ge1xuICAgICAgICAgICAgYmxvb2RUeXBlOiBnYXRlQmFnLmJsb29kVHlwZSxcbiAgICAgICAgICAgIGNvbXBhdGlibGU6IGlzQ29tcGF0aWJsZShnYXRlQmFnLmJsb29kVHlwZSwgdGhpcy5hY3RpdmVQYXRpZW50LmJsb29kVHlwZSksXG4gICAgICAgICAgfVxuICAgICAgICA6IG51bGw7XG5cbiAgICByZXR1cm4ge1xuICAgICAgc2NyZWVuOiB0aGlzLnNjcmVlbixcbiAgICAgIHNjb3JlOiB0aGlzLnNjb3JlLFxuICAgICAgYmVzdFNjb3JlOiB0aGlzLmJlc3RTY29yZSxcbiAgICAgIGxpdmVzOiBNYXRoLmNlaWwodGhpcy5zdGFiaWxpdHkgLyAyMCksXG4gICAgICBzdGFiaWxpdHk6IE1hdGgucm91bmQodGhpcy5zdGFiaWxpdHkpLFxuICAgICAgY29tYm86IHRoaXMuY29tYm8sXG4gICAgICBiZXN0Q29tYm86IHRoaXMuYmVzdENvbWJvLFxuICAgICAgd2F2ZTogdGhpcy53YXZlLFxuICAgICAgcGF0aWVudHNTdGFiaWxpemVkOiB0aGlzLnBhdGllbnRzU3RhYmlsaXplZCxcbiAgICAgIGdhdGVSb3V0ZTogdGhpcy5nYXRlUm91dGUsXG4gICAgICBiZWx0U3BlZWRNdWx0aXBsaWVyOiBOdW1iZXIodGhpcy5iZWx0U3BlZWRNdWx0LnRvRml4ZWQoMikpLFxuICAgICAgY2xvZ1JlbWFpbmluZzogTnVtYmVyKHRoaXMuY2xvZ1JlbWFpbmluZy50b0ZpeGVkKDIpKSxcbiAgICAgIGFjdGl2ZVBhdGllbnQ6IHRoaXMuYWN0aXZlUGF0aWVudFxuICAgICAgICA/IHtcbiAgICAgICAgICAgIGJsb29kVHlwZTogdGhpcy5hY3RpdmVQYXRpZW50LmJsb29kVHlwZSxcbiAgICAgICAgICAgIHVuaXRzRGVsaXZlcmVkOiB0aGlzLmFjdGl2ZVBhdGllbnQudW5pdHNEZWxpdmVyZWQsXG4gICAgICAgICAgICB1bml0c05lZWRlZDogdGhpcy5hY3RpdmVQYXRpZW50LnVuaXRzTmVlZGVkLFxuICAgICAgICAgICAgdGltZXI6IE51bWJlcih0aGlzLmFjdGl2ZVBhdGllbnQudGltZXIudG9GaXhlZCgyKSksXG4gICAgICAgICAgICBpbk92ZXJ0aW1lOiB0aGlzLmFjdGl2ZVBhdGllbnQuaW5PdmVydGltZSxcbiAgICAgICAgICB9XG4gICAgICAgIDogbnVsbCxcbiAgICAgIGFjdGl2ZUJhZyxcbiAgICAgIHBsYXllcjoge1xuICAgICAgICBnYXRlUm91dGU6IHRoaXMuZ2F0ZVJvdXRlLFxuICAgICAgICBzdGFiaWxpdHk6IE1hdGgucm91bmQodGhpcy5zdGFiaWxpdHkpLFxuICAgICAgfSxcbiAgICB9O1xuICB9XG59XG4iLCAiaW1wb3J0IHR5cGUgeyBBYm9Hcm91cCwgQmxvb2RQcm9maWxlLCBCbG9vZFR5cGUsIFBhdGllbnRPcmRlciwgUmhGYWN0b3IgfSBmcm9tICcuL3R5cGVzJztcblxuZXhwb3J0IGNvbnN0IEFMTF9CTE9PRF9UWVBFUzogcmVhZG9ubHkgQmxvb2RUeXBlW10gPSBbXG4gICdPLScsICdPKycsICdBLScsICdBKycsICdCLScsICdCKycsICdBQi0nLCAnQUIrJyxcbl0gYXMgY29uc3Q7XG5cbmV4cG9ydCBjb25zdCBCTE9PRF9QUk9GSUxFUzogUmVjb3JkPEJsb29kVHlwZSwgQmxvb2RQcm9maWxlPiA9IHtcbiAgJ08tJzogIHsgdHlwZTogJ08tJywgIGFibzogJ08nLCAgcmg6ICctJywgaGFzQTogZmFsc2UsIGhhc0I6IGZhbHNlLCBoYXNSaDogZmFsc2UsIGFjY2VudENvbG9yOiAweGUyZWVmOCwgYWNjZW50SGV4OiAnI2UyZWVmOCcgfSxcbiAgJ08rJzogIHsgdHlwZTogJ08rJywgIGFibzogJ08nLCAgcmg6ICcrJywgaGFzQTogZmFsc2UsIGhhc0I6IGZhbHNlLCBoYXNSaDogdHJ1ZSwgIGFjY2VudENvbG9yOiAweGY4ZmFmYywgYWNjZW50SGV4OiAnI2Y4ZmFmYycgfSxcbiAgJ0EtJzogIHsgdHlwZTogJ0EtJywgIGFibzogJ0EnLCAgcmg6ICctJywgaGFzQTogdHJ1ZSwgIGhhc0I6IGZhbHNlLCBoYXNSaDogZmFsc2UsIGFjY2VudENvbG9yOiAweGZmNGQ2ZCwgYWNjZW50SGV4OiAnI2ZmNGQ2ZCcgfSxcbiAgJ0ErJzogIHsgdHlwZTogJ0ErJywgIGFibzogJ0EnLCAgcmg6ICcrJywgaGFzQTogdHJ1ZSwgIGhhc0I6IGZhbHNlLCBoYXNSaDogdHJ1ZSwgIGFjY2VudENvbG9yOiAweGZmNGQ2ZCwgYWNjZW50SGV4OiAnI2ZmNGQ2ZCcgfSxcbiAgJ0ItJzogIHsgdHlwZTogJ0ItJywgIGFibzogJ0InLCAgcmg6ICctJywgaGFzQTogZmFsc2UsIGhhc0I6IHRydWUsICBoYXNSaDogZmFsc2UsIGFjY2VudENvbG9yOiAweDJlYzRiNiwgYWNjZW50SGV4OiAnIzJlYzRiNicgfSxcbiAgJ0IrJzogIHsgdHlwZTogJ0IrJywgIGFibzogJ0InLCAgcmg6ICcrJywgaGFzQTogZmFsc2UsIGhhc0I6IHRydWUsICBoYXNSaDogdHJ1ZSwgIGFjY2VudENvbG9yOiAweDJlYzRiNiwgYWNjZW50SGV4OiAnIzJlYzRiNicgfSxcbiAgJ0FCLSc6IHsgdHlwZTogJ0FCLScsIGFibzogJ0FCJywgcmg6ICctJywgaGFzQTogdHJ1ZSwgIGhhc0I6IHRydWUsICBoYXNSaDogZmFsc2UsIGFjY2VudENvbG9yOiAweDliNWRlNSwgYWNjZW50SGV4OiAnIzliNWRlNScgfSxcbiAgJ0FCKyc6IHsgdHlwZTogJ0FCKycsIGFibzogJ0FCJywgcmg6ICcrJywgaGFzQTogdHJ1ZSwgIGhhc0I6IHRydWUsICBoYXNSaDogdHJ1ZSwgIGFjY2VudENvbG9yOiAweDliNWRlNSwgYWNjZW50SGV4OiAnIzliNWRlNScgfSxcbn07XG5cbi8qKlxuICogUmVhbCByZWQtY2VsbCBBQk8gKyBSaCBjb21wYXRpYmlsaXR5OlxuICogRG9ub3IgaXMgc2FmZSBpZiBhbmQgb25seSBpZiBkb25vciBjYXJyaWVzIE5PIGFudGlnZW4gZmxhZyAoQSwgQiwgb3IgUmgrKVxuICogdGhhdCB0aGUgcmVjaXBpZW50IGxhY2tzLlxuICovXG5leHBvcnQgZnVuY3Rpb24gaXNDb21wYXRpYmxlKGRvbm9yOiBCbG9vZFR5cGUsIHJlY2lwaWVudDogQmxvb2RUeXBlKTogYm9vbGVhbiB7XG4gIGNvbnN0IGQgPSBCTE9PRF9QUk9GSUxFU1tkb25vcl07XG4gIGNvbnN0IHIgPSBCTE9PRF9QUk9GSUxFU1tyZWNpcGllbnRdO1xuICBpZiAoZC5oYXNBICYmICFyLmhhc0EpIHJldHVybiBmYWxzZTtcbiAgaWYgKGQuaGFzQiAmJiAhci5oYXNCKSByZXR1cm4gZmFsc2U7XG4gIGlmIChkLmhhc1JoICYmICFyLmhhc1JoKSByZXR1cm4gZmFsc2U7XG4gIHJldHVybiB0cnVlO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gZ2V0SW5jb21wYXRpYmlsaXR5UmVhc29uKGRvbm9yOiBCbG9vZFR5cGUsIHJlY2lwaWVudDogQmxvb2RUeXBlKTogc3RyaW5nIHtcbiAgY29uc3QgZCA9IEJMT09EX1BST0ZJTEVTW2Rvbm9yXTtcbiAgY29uc3QgciA9IEJMT09EX1BST0ZJTEVTW3JlY2lwaWVudF07XG4gIGNvbnN0IGZvcmVpZ246IHN0cmluZ1tdID0gW107XG4gIGlmIChkLmhhc0EgJiYgIXIuaGFzQSkgZm9yZWlnbi5wdXNoKCdcdTI1QjJBJyk7XG4gIGlmIChkLmhhc0IgJiYgIXIuaGFzQikgZm9yZWlnbi5wdXNoKCdcdTI1QzZCJyk7XG4gIGlmIChkLmhhc1JoICYmICFyLmhhc1JoKSBmb3JlaWduLnB1c2goJytSaCcpO1xuICBpZiAoZm9yZWlnbi5sZW5ndGggPT09IDApIHJldHVybiAnQ09NUEFUSUJMRSc7XG4gIHJldHVybiBgQ0xVTVAhIEZvcmVpZ24gJHtmb3JlaWduLmpvaW4oJyAnKX0gZmxhZ2A7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBnZXRDb21wYXRpYmxlRG9ub3JzKHJlY2lwaWVudDogQmxvb2RUeXBlKTogQmxvb2RUeXBlW10ge1xuICByZXR1cm4gQUxMX0JMT09EX1RZUEVTLmZpbHRlcigoZG9ub3IpID0+IGlzQ29tcGF0aWJsZShkb25vciwgcmVjaXBpZW50KSk7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBnZXRJbmNvbXBhdGlibGVEb25vcnMocmVjaXBpZW50OiBCbG9vZFR5cGUpOiBCbG9vZFR5cGVbXSB7XG4gIHJldHVybiBBTExfQkxPT0RfVFlQRVMuZmlsdGVyKChkb25vcikgPT4gIWlzQ29tcGF0aWJsZShkb25vciwgcmVjaXBpZW50KSk7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBmb3JtYXRTaG9ydEFjY2VwdHNIaW50KHJlY2lwaWVudDogQmxvb2RUeXBlKTogc3RyaW5nIHtcbiAgaWYgKHJlY2lwaWVudCA9PT0gJ0FCKycpIHJldHVybiAnVU5JVkVSU0FMIFJFQ0lQSUVOVCAoQUxMKSc7XG4gIGlmIChyZWNpcGllbnQgPT09ICdPLScpIHJldHVybiAnT05MWSBPXHUyMjEyIFNBRkUnO1xuICBjb25zdCByID0gQkxPT0RfUFJPRklMRVNbcmVjaXBpZW50XTtcbiAgY29uc3QgYWJvVGV4dCA9XG4gICAgci5hYm8gPT09ICdBQicgPyAnQS9CL0FCL08nIDpcbiAgICByLmFibyA9PT0gJ08nID8gJ08nIDogYCR7ci5hYm99L09gO1xuICBjb25zdCByaFRleHQgPSByLnJoID09PSAnKycgPyAnXHUwMEIxJyA6ICdcdTIyMTIgb25seSc7XG4gIHJldHVybiBgQWNjZXB0czogJHthYm9UZXh0fSAoJHtyaFRleHR9KWA7XG59XG5cbmNvbnN0IFdBUkRfQ09ERVMgPSBbXG4gICdUUkFVTUEtMDEnLCAnRVItQkFZIDInLCAnT1ItQUxQSEEnLCAnSUNVLVdFU1QnLCAnTUVERVZBQy00JywgJ1NIT0NLLTAzJywgJ0NBUkRJTy03JywgJ1NVUkctMDknLFxuXTtcblxuZXhwb3J0IGZ1bmN0aW9uIGNyZWF0ZVBhdGllbnRPcmRlcihwYXRpZW50TnVtYmVyOiBudW1iZXIsIHJuZzogKCkgPT4gbnVtYmVyKTogUGF0aWVudE9yZGVyIHtcbiAgLy8gUHJvZ3Jlc3NpdmUgZGlmZmljdWx0eSBjdXJ2ZTpcbiAgLy8gUGF0aWVudCAxLTI6IGFwcHJvYWNoYWJsZSBSaCsgdHlwZXMgKEErLCBCKywgQUIrKVxuICAvLyBQYXRpZW50IDMtNDogaW50cm9kdWNlIE8rIGFuZCBSaC0gdHlwZXMgKEEtLCBCLSwgTy0pXG4gIC8vIFBhdGllbnQgNSs6IGZ1bGwgOCBibG9vZCB0eXBlc1xuICBsZXQgcG9vbDogQmxvb2RUeXBlW107XG4gIGlmIChwYXRpZW50TnVtYmVyID09PSAxKSB7XG4gICAgcG9vbCA9IFsnQSsnLCAnQisnXTtcbiAgfSBlbHNlIGlmIChwYXRpZW50TnVtYmVyID09PSAyKSB7XG4gICAgcG9vbCA9IFsnQUIrJywgJ0ErJywgJ0IrJ107XG4gIH0gZWxzZSBpZiAocGF0aWVudE51bWJlciA9PT0gMykge1xuICAgIHBvb2wgPSBbJ08rJywgJ0EtJywgJ0ItJ107XG4gIH0gZWxzZSBpZiAocGF0aWVudE51bWJlciA9PT0gNCkge1xuICAgIHBvb2wgPSBbJ08tJywgJ0EtJywgJ0ItJywgJ0FCLSddO1xuICB9IGVsc2Uge1xuICAgIHBvb2wgPSBbLi4uQUxMX0JMT09EX1RZUEVTXTtcbiAgfVxuXG4gIGNvbnN0IGJsb29kVHlwZSA9IHBvb2xbTWF0aC5mbG9vcihybmcoKSAqIHBvb2wubGVuZ3RoKV07XG4gIGNvbnN0IHVuaXRzTmVlZGVkID0gcGF0aWVudE51bWJlciA8PSAyID8gMiA6IHBhdGllbnROdW1iZXIgPD0gNiA/IDMgOiA0O1xuICAvLyBUaWdodGVyIHRpbWVyIG9uIGhpZ2hlciBzaGlmdHMsIHNjYWxlZCBieSB1bml0cyBuZWVkZWRcbiAgY29uc3QgYmFzZVBlclVuaXQgPSBNYXRoLm1heCg1LjIsIDguOCAtIChwYXRpZW50TnVtYmVyIC0gMSkgKiAwLjM1KTtcbiAgY29uc3QgbWF4VGltZXIgPSBNYXRoLnJvdW5kKCh1bml0c05lZWRlZCAqIGJhc2VQZXJVbml0ICsgMy4wKSAqIDEwKSAvIDEwO1xuICBjb25zdCBjb2RlTmFtZSA9IFdBUkRfQ09ERVNbKHBhdGllbnROdW1iZXIgLSAxKSAlIFdBUkRfQ09ERVMubGVuZ3RoXTtcblxuICByZXR1cm4ge1xuICAgIGlkOiBwYXRpZW50TnVtYmVyLFxuICAgIGJsb29kVHlwZSxcbiAgICB1bml0c05lZWRlZCxcbiAgICB1bml0c0RlbGl2ZXJlZDogMCxcbiAgICBtYXhUaW1lcixcbiAgICB0aW1lcjogbWF4VGltZXIsXG4gICAgaW5PdmVydGltZTogZmFsc2UsXG4gICAgY29kZU5hbWUsXG4gIH07XG59XG5cbi8qKlxuICogUGljayB0aGUgbmV4dCBkb25vciBiYWcgYmxvb2QgdHlwZSB3aXRoIHNtYXJ0IGZhaXJuZXNzOlxuICogZ3VhcmFudGVlcyBjb21wYXRpYmxlIGJhZ3MgYXJyaXZlIHJlZ3VsYXJseSB3aGlsZSBtaXhpbmcgZWR1Y2F0aW9uYWwgZGlzdHJhY3RvcnMuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBwaWNrTmV4dERvbm9yQmFnKFxuICByZWNpcGllbnQ6IEJsb29kVHlwZSxcbiAgY29uc2VjdXRpdmVJbmNvbXBhdGlibGU6IG51bWJlcixcbiAgcm5nOiAoKSA9PiBudW1iZXIsXG4pOiBCbG9vZFR5cGUge1xuICBjb25zdCBjb21wYXRpYmxlID0gZ2V0Q29tcGF0aWJsZURvbm9ycyhyZWNpcGllbnQpO1xuICBjb25zdCBpbmNvbXBhdGlibGUgPSBnZXRJbmNvbXBhdGlibGVEb25vcnMocmVjaXBpZW50KTtcblxuICAvLyBJZiByZWNpcGllbnQgaXMgQUIrLCBhbGwgdHlwZXMgYXJlIGNvbXBhdGlibGUhXG4gIGlmIChpbmNvbXBhdGlibGUubGVuZ3RoID09PSAwKSB7XG4gICAgcmV0dXJuIGNvbXBhdGlibGVbTWF0aC5mbG9vcihybmcoKSAqIGNvbXBhdGlibGUubGVuZ3RoKV07XG4gIH1cblxuICAvLyBHdWFyYW50ZWUgYSBjb21wYXRpYmxlIGJhZyBhZnRlciBhdCBtb3N0IDIgaW5jb21wYXRpYmxlIGJhZ3MgaW4gYSByb3dcbiAgY29uc3Qgd2FudENvbXBhdGlibGUgPSBjb25zZWN1dGl2ZUluY29tcGF0aWJsZSA+PSAyIHx8IHJuZygpIDwgMC41NDtcbiAgaWYgKHdhbnRDb21wYXRpYmxlKSB7XG4gICAgLy8gR2l2ZSBPLSBhIG5pY2UgY2hhbmNlIHRvIGFwcGVhciBhcyB0aGUgcHJpemVkIHVuaXZlcnNhbCBkb25vclxuICAgIGlmIChyZWNpcGllbnQgIT09ICdPLScgJiYgcm5nKCkgPCAwLjI0KSB7XG4gICAgICByZXR1cm4gJ08tJztcbiAgICB9XG4gICAgcmV0dXJuIGNvbXBhdGlibGVbTWF0aC5mbG9vcihybmcoKSAqIGNvbXBhdGlibGUubGVuZ3RoKV07XG4gIH1cblxuICAvLyBQaWNrIGEgY2xldmVyIGRpc3RyYWN0b3IgKGUuZy4sIHNhbWUgQUJPIGJ1dCB3cm9uZyBSaCwgb3Igb3Bwb3NpdGUgQUJPKVxuICByZXR1cm4gaW5jb21wYXRpYmxlW01hdGguZmxvb3Iocm5nKCkgKiBpbmNvbXBhdGlibGUubGVuZ3RoKV07XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBnZXRBYm9Db2xvcihhYm86IEFib0dyb3VwKTogbnVtYmVyIHtcbiAgc3dpdGNoIChhYm8pIHtcbiAgICBjYXNlICdBJzogcmV0dXJuIDB4ZmY0ZDZkO1xuICAgIGNhc2UgJ0InOiByZXR1cm4gMHgyZWM0YjY7XG4gICAgY2FzZSAnQUInOiByZXR1cm4gMHg5YjVkZTU7XG4gICAgY2FzZSAnTyc6IHJldHVybiAweGYxZjVmOTtcbiAgfVxufVxuXG5leHBvcnQgZnVuY3Rpb24gZ2V0UmhDb2xvcihyaDogUmhGYWN0b3IpOiBudW1iZXIge1xuICByZXR1cm4gcmggPT09ICcrJyA/IDB4ZmZiNzAzIDogMHg3YmRmZjI7XG59XG4iLCAiaW1wb3J0IFBoYXNlciBmcm9tICdwaGFzZXInO1xuaW1wb3J0IHsgQUxMX0JMT09EX1RZUEVTLCBCTE9PRF9QUk9GSUxFUyB9IGZyb20gJy4vYmxvb2RMb2dpYyc7XG5pbXBvcnQgdHlwZSB7IEJsb29kVHlwZSB9IGZyb20gJy4vdHlwZXMnO1xuXG5leHBvcnQgZnVuY3Rpb24gYmFkZ2VUZXh0dXJlS2V5KHR5cGU6IEJsb29kVHlwZSk6IHN0cmluZyB7XG4gIHJldHVybiBgYmFkZ2VfJHt0eXBlfWA7XG59XG5cbi8qKlxuICogR2VuZXJhdGVzIGNyaXNwIDI1NngyNTYgcG93ZXItb2YtdHdvIENhbnZhc1RleHR1cmVzIGZvciBhbGwgOCBBQk8gKyBSaFxuICogYmxvb2QtdHlwZSBiYWRnZXMgZmVhdHVyaW5nIGJvbGQgZ2VvbWV0cmljIHN1Z2FyLWZsYWcgdG9rZW5zOlxuICogICAtIEEgYW50aWdlbjogQ3JpbXNvbiBUcmlhbmdsZSAoXHUyNUIyKVxuICogICAtIEIgYW50aWdlbjogQ2xpbmljYWwgVGVhbCBEaWFtb25kIChcdTI1QzYpXG4gKiAgIC0gTyAobm8gQUJPKTogQ2xlYW4gV2hpdGUvU2lsdmVyIFJpbmcgKFx1MjVDQilcbiAqICAgLSBSaCs6IEdvbGQgUGx1cyAoKykgcGlsbFxuICogICAtIFJoLTogSWNlLUJsdWUgTWludXMgKFx1MjIxMikgcGlsbFxuICovXG5leHBvcnQgZnVuY3Rpb24gZW5zdXJlQmxvb2RCYWRnZVRleHR1cmVzKHNjZW5lOiBQaGFzZXIuU2NlbmUpOiB2b2lkIHtcbiAgZm9yIChjb25zdCBibG9vZFR5cGUgb2YgQUxMX0JMT09EX1RZUEVTKSB7XG4gICAgY29uc3Qga2V5ID0gYmFkZ2VUZXh0dXJlS2V5KGJsb29kVHlwZSk7XG4gICAgaWYgKHNjZW5lLnRleHR1cmVzLmV4aXN0cyhrZXkpKSBjb250aW51ZTtcblxuICAgIGNvbnN0IHNpemUgPSAyNTY7XG4gICAgY29uc3QgY2FudmFzVGV4ID0gc2NlbmUudGV4dHVyZXMuY3JlYXRlQ2FudmFzKGtleSwgc2l6ZSwgc2l6ZSk7XG4gICAgaWYgKCFjYW52YXNUZXgpIGNvbnRpbnVlO1xuICAgIGNvbnN0IGN0eCA9IGNhbnZhc1RleC5nZXRDb250ZXh0KCk7XG4gICAgY29uc3QgcHJvZmlsZSA9IEJMT09EX1BST0ZJTEVTW2Jsb29kVHlwZV07XG5cbiAgICBjdHguY2xlYXJSZWN0KDAsIDAsIHNpemUsIHNpemUpO1xuXG4gICAgLy8gT3V0ZXIgcm91bmRlZCBtZWRpY2FsIGNhcmQgcGxhdGVcbiAgICBjb25zdCBwYWQgPSAxMjtcbiAgICBjb25zdCByID0gMjg7XG4gICAgY29uc3QgdyA9IHNpemUgLSBwYWQgKiAyO1xuICAgIGNvbnN0IGggPSBzaXplIC0gcGFkICogMjtcblxuICAgIHJvdW5kUmVjdFBhdGgoY3R4LCBwYWQsIHBhZCwgdywgaCwgcik7XG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjMGUxYjI5JztcbiAgICBjdHguZmlsbCgpO1xuXG4gICAgLy8gQWNjZW50IGJvcmRlclxuICAgIGN0eC5saW5lV2lkdGggPSAxMDtcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSBwcm9maWxlLmFjY2VudEhleDtcbiAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAvLyBJbm5lciBzdWJ0bGUgaGlnaGxpZ2h0IGZyYW1lXG4gICAgcm91bmRSZWN0UGF0aChjdHgsIHBhZCArIDgsIHBhZCArIDgsIHcgLSAxNiwgaCAtIDE2LCByIC0gNik7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDI7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMjU1LDI1NSwyNTUsMC4xNiknO1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIC8vIFRvcCByb3c6IEJvbGQgQmxvb2QgVHlwZSBUZXh0IChlLmcuIFwiQStcIiwgXCJPXHUyMjEyXCIsIFwiQUIrXCIpXG4gICAgY29uc3QgZGlzcGxheUxhYmVsID0gYmxvb2RUeXBlLnJlcGxhY2UoJy0nLCAnXHUyMjEyJyk7XG4gICAgY3R4LmZvbnQgPSAnNzAwIDg0cHggXCJDaGFrcmFQZXRjaFwiLCBzeXN0ZW0tdWksIHNhbnMtc2VyaWYnO1xuICAgIGN0eC50ZXh0QWxpZ24gPSAnY2VudGVyJztcbiAgICBjdHgudGV4dEJhc2VsaW5lID0gJ21pZGRsZSc7XG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjZmZmZmZmJztcbiAgICBjdHguZmlsbFRleHQoZGlzcGxheUxhYmVsLCBzaXplICogMC41LCA4Nik7XG5cbiAgICAvLyBEaXZpZGVyIGxpbmVcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbygzNiwgMTM4KTtcbiAgICBjdHgubGluZVRvKHNpemUgLSAzNiwgMTM4KTtcbiAgICBjdHgubGluZVdpZHRoID0gMztcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSgxODAsIDIxMCwgMjMyLCAwLjI1KSc7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgLy8gQm90dG9tIHJvdzogR2VvbWV0cmljIFN1Z2FyLUZsYWcgVG9rZW5zICsgUmggQmFkZ2VcbiAgICBjb25zdCBpY29uWSA9IDE4NjtcblxuICAgIC8vIEFCTyBzdWdhci1mbGFnIGljb24ocykgb24gdGhlIGxlZnQtY2VudGVyXG4gICAgaWYgKHByb2ZpbGUuaGFzQSAmJiBwcm9maWxlLmhhc0IpIHtcbiAgICAgIC8vIEFCOiBDcmltc29uIFRyaWFuZ2xlICsgVGVhbCBEaWFtb25kIHNpZGUgYnkgc2lkZVxuICAgICAgZHJhd1RyaWFuZ2xlRmxhZyhjdHgsIDY4LCBpY29uWSwgMjYsICcjZmY0ZDZkJyk7XG4gICAgICBkcmF3RGlhbW9uZEZsYWcoY3R4LCAxMjIsIGljb25ZLCAyNSwgJyMyZWM0YjYnKTtcbiAgICB9IGVsc2UgaWYgKHByb2ZpbGUuaGFzQSkge1xuICAgICAgLy8gQTogQ3JpbXNvbiBUcmlhbmdsZVxuICAgICAgZHJhd1RyaWFuZ2xlRmxhZyhjdHgsIDk0LCBpY29uWSwgMzAsICcjZmY0ZDZkJyk7XG4gICAgfSBlbHNlIGlmIChwcm9maWxlLmhhc0IpIHtcbiAgICAgIC8vIEI6IFRlYWwgRGlhbW9uZFxuICAgICAgZHJhd0RpYW1vbmRGbGFnKGN0eCwgOTQsIGljb25ZLCAyOSwgJyMyZWM0YjYnKTtcbiAgICB9IGVsc2Uge1xuICAgICAgLy8gTzogQ2xlYW4gb3BlbiByaW5nIChiYXJlIHJlZCBjZWxsIFx1MjAxNCBubyBBL0IgZmxhZ3MpXG4gICAgICBkcmF3T3BlblJpbmcoY3R4LCA5NCwgaWNvblksIDI0LCAnI2UyZWVmOCcpO1xuICAgIH1cblxuICAgIC8vIFJoIGZhY3RvciBiYWRnZSBvbiB0aGUgcmlnaHRcbiAgICBkcmF3UmhCYWRnZShjdHgsIDE4NCwgaWNvblksIDI4LCBwcm9maWxlLmhhc1JoKTtcblxuICAgIGNhbnZhc1RleC5yZWZyZXNoKCk7XG4gIH1cbn1cblxuZnVuY3Rpb24gcm91bmRSZWN0UGF0aChcbiAgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsXG4gIHg6IG51bWJlcixcbiAgeTogbnVtYmVyLFxuICB3OiBudW1iZXIsXG4gIGg6IG51bWJlcixcbiAgcjogbnVtYmVyLFxuKTogdm9pZCB7XG4gIGN0eC5iZWdpblBhdGgoKTtcbiAgY3R4Lm1vdmVUbyh4ICsgciwgeSk7XG4gIGN0eC5saW5lVG8oeCArIHcgLSByLCB5KTtcbiAgY3R4LnF1YWRyYXRpY0N1cnZlVG8oeCArIHcsIHksIHggKyB3LCB5ICsgcik7XG4gIGN0eC5saW5lVG8oeCArIHcsIHkgKyBoIC0gcik7XG4gIGN0eC5xdWFkcmF0aWNDdXJ2ZVRvKHggKyB3LCB5ICsgaCwgeCArIHcgLSByLCB5ICsgaCk7XG4gIGN0eC5saW5lVG8oeCArIHIsIHkgKyBoKTtcbiAgY3R4LnF1YWRyYXRpY0N1cnZlVG8oeCwgeSArIGgsIHgsIHkgKyBoIC0gcik7XG4gIGN0eC5saW5lVG8oeCwgeSArIHIpO1xuICBjdHgucXVhZHJhdGljQ3VydmVUbyh4LCB5LCB4ICsgciwgeSk7XG4gIGN0eC5jbG9zZVBhdGgoKTtcbn1cblxuZnVuY3Rpb24gZHJhd1RyaWFuZ2xlRmxhZyhcbiAgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsXG4gIGN4OiBudW1iZXIsXG4gIGN5OiBudW1iZXIsXG4gIHJhZGl1czogbnVtYmVyLFxuICBjb2xvcjogc3RyaW5nLFxuKTogdm9pZCB7XG4gIGN0eC5iZWdpblBhdGgoKTtcbiAgY3R4Lm1vdmVUbyhjeCwgY3kgLSByYWRpdXMpO1xuICBjdHgubGluZVRvKGN4ICsgcmFkaXVzICogMC45NiwgY3kgKyByYWRpdXMgKiAwLjgyKTtcbiAgY3R4LmxpbmVUbyhjeCAtIHJhZGl1cyAqIDAuOTYsIGN5ICsgcmFkaXVzICogMC44Mik7XG4gIGN0eC5jbG9zZVBhdGgoKTtcbiAgY3R4LmZpbGxTdHlsZSA9IGNvbG9yO1xuICBjdHguZmlsbCgpO1xuICBjdHgubGluZVdpZHRoID0gNDtcbiAgY3R4LnN0cm9rZVN0eWxlID0gJyNmZmZmZmYnO1xuICBjdHguc3Ryb2tlKCk7XG59XG5cbmZ1bmN0aW9uIGRyYXdEaWFtb25kRmxhZyhcbiAgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsXG4gIGN4OiBudW1iZXIsXG4gIGN5OiBudW1iZXIsXG4gIHJhZGl1czogbnVtYmVyLFxuICBjb2xvcjogc3RyaW5nLFxuKTogdm9pZCB7XG4gIGN0eC5iZWdpblBhdGgoKTtcbiAgY3R4Lm1vdmVUbyhjeCwgY3kgLSByYWRpdXMpO1xuICBjdHgubGluZVRvKGN4ICsgcmFkaXVzLCBjeSk7XG4gIGN0eC5saW5lVG8oY3gsIGN5ICsgcmFkaXVzKTtcbiAgY3R4LmxpbmVUbyhjeCAtIHJhZGl1cywgY3kpO1xuICBjdHguY2xvc2VQYXRoKCk7XG4gIGN0eC5maWxsU3R5bGUgPSBjb2xvcjtcbiAgY3R4LmZpbGwoKTtcbiAgY3R4LmxpbmVXaWR0aCA9IDQ7XG4gIGN0eC5zdHJva2VTdHlsZSA9ICcjZmZmZmZmJztcbiAgY3R4LnN0cm9rZSgpO1xufVxuXG5mdW5jdGlvbiBkcmF3T3BlblJpbmcoXG4gIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELFxuICBjeDogbnVtYmVyLFxuICBjeTogbnVtYmVyLFxuICByYWRpdXM6IG51bWJlcixcbiAgY29sb3I6IHN0cmluZyxcbik6IHZvaWQge1xuICBjdHguYmVnaW5QYXRoKCk7XG4gIGN0eC5hcmMoY3gsIGN5LCByYWRpdXMsIDAsIE1hdGguUEkgKiAyKTtcbiAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDIyNiwgMjM4LCAyNDgsIDAuMTUpJztcbiAgY3R4LmZpbGwoKTtcbiAgY3R4LmxpbmVXaWR0aCA9IDg7XG4gIGN0eC5zdHJva2VTdHlsZSA9IGNvbG9yO1xuICBjdHguc3Ryb2tlKCk7XG59XG5cbmZ1bmN0aW9uIGRyYXdSaEJhZGdlKFxuICBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCxcbiAgY3g6IG51bWJlcixcbiAgY3k6IG51bWJlcixcbiAgcmFkaXVzOiBudW1iZXIsXG4gIGlzUG9zaXRpdmU6IGJvb2xlYW4sXG4pOiB2b2lkIHtcbiAgY3R4LmJlZ2luUGF0aCgpO1xuICBjdHguYXJjKGN4LCBjeSwgcmFkaXVzLCAwLCBNYXRoLlBJICogMik7XG4gIGN0eC5maWxsU3R5bGUgPSBpc1Bvc2l0aXZlID8gJyNmZmI3MDMnIDogJyMxZTNhNTInO1xuICBjdHguZmlsbCgpO1xuICBjdHgubGluZVdpZHRoID0gNDtcbiAgY3R4LnN0cm9rZVN0eWxlID0gaXNQb3NpdGl2ZSA/ICcjZmZmM2M0JyA6ICcjN2JkZmYyJztcbiAgY3R4LnN0cm9rZSgpO1xuXG4gIGN0eC5zdHJva2VTdHlsZSA9IGlzUG9zaXRpdmUgPyAnIzBiMTYyMicgOiAnIzliZThmOCc7XG4gIGN0eC5saW5lV2lkdGggPSA3O1xuICBjdHgubGluZUNhcCA9ICdyb3VuZCc7XG5cbiAgLy8gSG9yaXpvbnRhbCBiYXJcbiAgY3R4LmJlZ2luUGF0aCgpO1xuICBjdHgubW92ZVRvKGN4IC0gMTIsIGN5KTtcbiAgY3R4LmxpbmVUbyhjeCArIDEyLCBjeSk7XG4gIGN0eC5zdHJva2UoKTtcblxuICAvLyBWZXJ0aWNhbCBiYXIgZm9yICcrJ1xuICBpZiAoaXNQb3NpdGl2ZSkge1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgubW92ZVRvKGN4LCBjeSAtIDEyKTtcbiAgICBjdHgubGluZVRvKGN4LCBjeSArIDEyKTtcbiAgICBjdHguc3Ryb2tlKCk7XG4gIH1cbn1cbiJdLAogICJtYXBwaW5ncyI6ICI7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7O0FBQUE7QUFBQTtBQUFBLGFBQU8sVUFBVSxXQUFXO0FBQUE7QUFBQTs7O0FDQTVCLE1BQUFBLGlCQUFtQjs7O0FDNERuQixNQUFNLDBCQUEwQjtBQUdoQyxNQUFNLG1CQUFtQixvQkFBSSxRQUEyQjtBQUV4RCxXQUFTLGdCQUE4QztBQUNyRCxXQUFRLFdBQStDO0FBQUEsRUFDekQ7QUFFQSxXQUFTLGdCQUNQLFNBQ0EsSUFDWTtBQUNaLFFBQUksaUJBQWlCLElBQUksT0FBTyxHQUFHO0FBQ2pDLGFBQU8sUUFBUSxPQUFPLElBQUksTUFBTSx3QkFBd0IsQ0FBQztBQUFBLElBQzNEO0FBQ0EsV0FBTyxJQUFJLFFBQVcsQ0FBQyxTQUFTLFdBQVc7QUFDekMsVUFBSSxVQUFVO0FBQ2QsWUFBTSxRQUFRLFdBQVcsTUFBTTtBQUM3QixZQUFJLFFBQVM7QUFDYixrQkFBVTtBQUNWLHlCQUFpQixJQUFJLE9BQU87QUFDNUIsZ0JBQVE7QUFBQSxVQUNOO0FBQUEsUUFDRjtBQUNBLGVBQU8sSUFBSSxNQUFNLHdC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TUFBTTtBQUNwQyxZQUFNLFVBQVUsS0FBSztBQUFBLElBQ3ZCLENBQUM7QUFFRCxZQUFRLGlCQUFpQixTQUFTLE1BQU07QUFDdEMsWUFBTSxXQUFXO0FBQ2pCLG9CQUFjO0FBQUEsSUFDaEIsQ0FBQztBQUdELFdBQU8saUJBQWlCLFdBQVcsQ0FBQyxNQUFNO0FBQ3hDLFVBQUksRUFBRSxRQUFRLE9BQU8sRUFBRSxRQUFRLE9BQU8sRUFBRSxRQUFRLEtBQUs7QUFDbkQsWUFBSSxNQUFNLGlCQUFpQixFQUFFLFdBQVcsV0FBVztBQUNqRCxzQkFBWTtBQUFBLFFBQ2Q7QUFDQTtBQUFBLE1BQ0Y7QUFDQSxVQUFJLEVBQUUsUUFBUSxZQUFZLFdBQVc7QUFDbkMsb0JBQVk7QUFDWixxQkFBYSxVQUFVLE9BQU8sTUFBTTtBQUNwQyxjQUFNLFVBQVUsS0FBSztBQUNyQjtBQUFBLE1BQ0Y7QUFDQSxXQUFLLEVBQUUsUUFBUSxXQUFXLEVBQUUsUUFBUSxRQUFRLFlBQVk7QUFDdEQsY0FBTSxVQUFVLE1BQU0saUJBQWlCLEVBQUU7QUFDekMsWUFBSSxZQUFZLFdBQVcsWUFBWSxZQUFZO0FBQ2pELFlBQUUsZUFBZTtBQUNqQixxQkFBVztBQUFBLFFBQ2I7QUFBQSxNQUNGO0FBQUEsSUFDRixDQUFDO0FBR0QsV0FBTyxPQUFPO0FBQUEsTUFDWixJQUFJLFFBQTJCO0FBQzdCLGVBQU8sTUFBTSxpQkFBaUI7QUFBQSxNQUNoQztBQUFBLE1BQ0EsSUFBSSxTQUF1QjtBQUN6QixjQUFNLE9BQU8sSUFBSTtBQUNqQixZQUFJLFlBQVksS0FBSyxJQUFJLEdBQUcsT0FBTztBQUNuQyxlQUFPLFlBQVksTUFBTTtBQUN2QixnQkFBTSxLQUFLLEtBQUssSUFBSSxNQUFNLFNBQVM7QUFDbkMsZ0JBQU0sZUFBZSxFQUFFO0FBQ3ZCLHVCQUFhO0FBQUEsUUFDZjtBQUFBLE1BQ0Y7QUFBQSxNQUNBLFFBQWM7QUFDWixjQUFNLFVBQVUsSUFBSTtBQUFBLE1BQ3RCO0FBQUEsTUFDQSxTQUFlO0FBQ2IsY0FBTSxVQUFVLEtBQUs7QUFBQSxNQUN2QjtBQUFBLE1BQ0EsWUFBa0I7QUFDaEIsbUJBQVc7QUFBQSxNQUNiO0FBQUEsTUFDQSxZQUFZLE9BQXdCO0FBQ2xDLGNBQU0sWUFBWSxLQUFLO0FBQUEsTUFDekI7QUFBQSxJQUNGO0FBQUEsRUFDRjtBQUVBLE9BQUssVUFBVTsiLAogICJuYW1lcyI6IFsiaW1wb3J0X3BoYXNlciIsICJQaGFzZXIiLCAiUGhhc2VyIl0KfQo=
