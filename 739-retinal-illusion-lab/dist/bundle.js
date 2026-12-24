(() => {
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
  var SFX_PATHS = {
    bgm: "assets/audio/lab_bgm.mp3",
    dialTick: "assets/audio/dial_tick.wav",
    stabilize: "assets/audio/stabilize.wav",
    focusLock: "assets/audio/focus_lock.wav",
    flashWarn: "assets/audio/flash_warn.wav",
    flashSpike: "assets/audio/flash_spike.wav",
    caseComplete: "assets/audio/case_complete.wav",
    uiClick: "assets/audio/ui_click.wav"
  };
  var LabAudio = class {
    manager;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.manager = createAudio({
        bgmVolume: 0.34,
        sfxVolume: 0.65,
        muteStorageKey: "retinal_illusion_lab_muted",
        defaultSfxMinGapMs: 45
      });
    }
    async unlockAndStart() {
      this.manager.unlock();
      if (!this.loaded) {
        this.loaded = true;
        await this.manager.load(SFX_PATHS);
      }
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.manager.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 600 });
      }
    }
    playDialTick(pitchNorm = 0.5) {
      const rate = 0.85 + pitchNorm * 0.35;
      this.manager.playSfx("dialTick", { volume: 0.32, rate, minGapMs: 55 });
    }
    playStabilize() {
      this.manager.playSfx("stabilize", { volume: 0.68, minGapMs: 120 });
    }
    playFocusLock() {
      this.manager.playSfx("focusLock", { volume: 0.55, minGapMs: 180 });
    }
    playFlashWarn() {
      this.manager.playSfx("flashWarn", { volume: 0.58, minGapMs: 300 });
    }
    playFlashSpike() {
      this.manager.playSfx("flashSpike", { volume: 0.65, minGapMs: 300 });
    }
    playCaseComplete() {
      this.manager.playSfx("caseComplete", { volume: 0.72, minGapMs: 250 });
    }
    playUiClick() {
      this.manager.playSfx("uiClick", { volume: 0.45, minGapMs: 60 });
    }
    toggleMute() {
      return this.manager.toggleMute();
    }
    isMuted() {
      return this.manager.isMuted();
    }
  };

  // src/cases.ts
  var CALIBRATION_CASES = [
    {
      id: 1,
      code: "CASE 01",
      title: "Myopia \u2014 Nearsightedness",
      subtitle: "Focal Convergence Correction",
      brief: "Elongated eye: rays focus in front of retina. Flatten LENS CURVATURE onto the fovea.",
      insight: "In myopia, the eyeball is slightly too long or the cornea too steep, focusing light in front of the retina. Flattening the optical curvature shifts the focal point back onto photoreceptors.",
      scene: "myopia_rings",
      eyeAnatomyOffset: 0.24,
      ambientLight: 0.85,
      ambientTint: { r: 1, g: 1, b: 1 },
      target: {
        aperture: 0.52,
        curvature: 0.26,
        coneR: 0.55,
        coneG: 0.55,
        coneB: 0.55
      },
      initial: {
        aperture: 0.62,
        curvature: 0.72,
        coneR: 0.55,
        coneG: 0.55,
        coneB: 0.55
      },
      weights: { focus: 0.65, exposure: 0.2, color: 0.15 },
      hazards: {
        driftRate: 0.011,
        strainRate: 0.32,
        flashEnabled: false,
        flashInterval: 20
      }
    },
    {
      id: 2,
      code: "CASE 02",
      title: "Hyperopia \u2014 Farsightedness",
      subtitle: "Positive Diopter Compensation",
      brief: "Shortened eye: rays focus behind retina. Steepen LENS CURVATURE and balance IRIS.",
      insight: "In hyperopia, incoming rays would meet behind the retina. Steepening the crystalline lens (accommodation) increases refractive power to bring the focal plane forward.",
      scene: "hyperopia_vernier",
      eyeAnatomyOffset: -0.25,
      ambientLight: 0.78,
      ambientTint: { r: 1, g: 0.98, b: 0.96 },
      target: {
        aperture: 0.56,
        curvature: 0.75,
        coneR: 0.56,
        coneG: 0.56,
        coneB: 0.56
      },
      initial: {
        aperture: 0.35,
        curvature: 0.28,
        coneR: 0.56,
        coneG: 0.56,
        coneB: 0.56
      },
      weights: { focus: 0.65, exposure: 0.2, color: 0.15 },
      hazards: {
        driftRate: 0.015,
        strainRate: 0.42,
        flashEnabled: false,
        flashInterval: 18
      }
    },
    {
      id: 3,
      code: "CASE 03",
      title: "Scotopic Night Vision",
      subtitle: "Low-Light Rod & Iris Adaptation",
      brief: "Dim lab: open IRIS wide, hold focus, boost G/B cones for rods. Watch for flash spikes!",
      insight: "In low light, your pupil dilates wide and vision shifts from red-sensitive cones to blue-green-sensitive rods (the Purkinje shift)\u2014making eyes vulnerable to sudden bright flashes.",
      scene: "night_moth",
      eyeAnatomyOffset: 0.08,
      ambientLight: 0.28,
      ambientTint: { r: 0.65, g: 0.88, b: 1.05 },
      target: {
        aperture: 0.88,
        curvature: 0.42,
        coneR: 0.28,
        coneG: 0.74,
        coneB: 0.86
      },
      initial: {
        aperture: 0.32,
        curvature: 0.62,
        coneR: 0.62,
        coneG: 0.45,
        coneB: 0.38
      },
      weights: { focus: 0.35, exposure: 0.35, color: 0.3 },
      hazards: {
        driftRate: 0.014,
        strainRate: 0.45,
        flashEnabled: true,
        flashInterval: 11.5
      }
    },
    {
      id: 4,
      code: "CASE 04",
      title: "Color-Constancy Illusion",
      subtitle: "Chromatic Adaptation & White Balance",
      brief: "Tinted light warps color: balance R, G, B CONE FILTERS until the center turns white.",
      insight: "Color constancy lets your brain discount tinted ambient lighting by adapting L (red), M (green), and S (blue) cone gains\u2014so white paper still looks white under warm lamplight.",
      scene: "color_mondrian",
      eyeAnatomyOffset: -0.1,
      ambientLight: 0.88,
      ambientTint: { r: 1.48, g: 0.68, b: 1.25 },
      target: {
        aperture: 0.5,
        curvature: 0.6,
        coneR: 0.32,
        coneG: 0.84,
        coneB: 0.44
      },
      initial: {
        aperture: 0.52,
        curvature: 0.44,
        coneR: 0.75,
        coneG: 0.42,
        coneB: 0.72
      },
      weights: { focus: 0.3, exposure: 0.15, color: 0.55 },
      hazards: {
        driftRate: 0.016,
        strainRate: 0.58,
        flashEnabled: false,
        flashInterval: 15
      }
    },
    {
      id: 5,
      code: "CASE 05",
      title: "Blind-Spot Cortex Sync",
      subtitle: "Full Optical & Neural Reconstruction",
      brief: "Master sync: align focus, iris, and RGB cones under drift & flashes to fill blind spot.",
      insight: "Where the optic nerve exits the retina, there are zero photoreceptors\u2014a literal blind spot. Once optics and cone gains stabilize, your visual cortex seamlessly invents the missing geometry.",
      scene: "cortex_mandala",
      eyeAnatomyOffset: 0.18,
      ambientLight: 0.44,
      ambientTint: { r: 0.72, g: 1.22, b: 1.35 },
      target: {
        aperture: 0.76,
        curvature: 0.32,
        coneR: 0.82,
        coneG: 0.46,
        coneB: 0.38
      },
      initial: {
        aperture: 0.34,
        curvature: 0.72,
        coneR: 0.38,
        coneG: 0.78,
        coneB: 0.8
      },
      weights: { focus: 0.38, exposure: 0.24, color: 0.38 },
      hazards: {
        driftRate: 0.02,
        strainRate: 0.62,
        flashEnabled: true,
        flashInterval: 10.5
      }
    }
  ];

  // src/simulation.ts
  var LOCK_THRESHOLD = 90;
  var LOCK_DURATION = 1.5;
  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }
  function createInitialState(bestScore = 0) {
    const first = CALIBRATION_CASES[0];
    const state = {
      screen: "title",
      caseIndex: 0,
      score: 0,
      bestScore,
      caseElapsed: 0,
      time: 0,
      controls: { ...first.initial },
      metrics: {
        focalError: 0,
        blurAmount: 0,
        retinalExposure: 1,
        focusScore: 0,
        exposureScore: 0,
        colorScore: 0,
        syncPercent: 0,
        perceivedRgb: { r: 1, g: 1, b: 1 },
        rodBoost: 0,
        blindSpotFill: 0
      },
      hazards: {
        driftOffset: 0,
        driftDir: 1,
        strain: 0.12,
        flickerIntensity: 0,
        flashTimer: first.hazards.flashInterval,
        flashWarning: 0,
        flashBlindness: 0,
        stabilizeCooldown: 0,
        stabilizePulse: 0
      },
      lockProgress: 0,
      isLocked: false,
      lastCaseBonus: 0,
      completedCases: 0,
      lives: 3
    };
    recomputeMetrics(state);
    return state;
  }
  function loadCase(state, index) {
    const clampedIdx = clamp(index, 0, CALIBRATION_CASES.length - 1);
    const cfg = CALIBRATION_CASES[clampedIdx];
    state.caseIndex = clampedIdx;
    state.caseElapsed = 0;
    state.controls = { ...cfg.initial };
    state.hazards = {
      driftOffset: 0,
      driftDir: clampedIdx % 2 === 0 ? 1 : -1,
      strain: 0.1,
      flickerIntensity: 0,
      flashTimer: cfg.hazards.flashInterval * 0.72,
      flashWarning: 0,
      flashBlindness: 0,
      stabilizeCooldown: 0,
      stabilizePulse: 0
    };
    state.lockProgress = 0;
    state.isLocked = false;
    state.lastCaseBonus = 0;
    recomputeMetrics(state);
  }
  function getActiveCase(state) {
    return CALIBRATION_CASES[state.caseIndex] ?? CALIBRATION_CASES[0];
  }
  function recomputeMetrics(state) {
    const cfg = getActiveCase(state);
    const c = state.controls;
    const h = state.hazards;
    const effectiveCurvature = clamp(c.curvature + h.driftOffset, 0, 1);
    const focalError = (cfg.target.curvature - effectiveCurvature) * 1.9;
    const dofFactor = 0.48 + c.aperture * 0.92;
    const blurAmount = clamp(Math.abs(focalError) * dofFactor * 1.45, 0, 1);
    const focusErrNorm = Math.abs(effectiveCurvature - cfg.target.curvature);
    const focusScore = clamp(1 - focusErrNorm / 0.24, 0, 1);
    const apertureErr = Math.abs(c.aperture - cfg.target.aperture);
    const exposureScore = clamp(1 - apertureErr / 0.34, 0, 1);
    const idealIntake = cfg.ambientLight * (0.28 + cfg.target.aperture * 1.05);
    const actualIntake = cfg.ambientLight * (0.28 + c.aperture * 1.05);
    const retinalExposure = clamp(actualIntake / Math.max(0.15, idealIntake), 0.15, 2.2);
    const dr = Math.abs(c.coneR - cfg.target.coneR);
    const dg = Math.abs(c.coneG - cfg.target.coneG);
    const db = Math.abs(c.coneB - cfg.target.coneB);
    const avgColorErr = (dr + dg + db) / 3;
    const colorScore = clamp(1 - avgColorErr / 0.32, 0, 1);
    const perceivedRgb = {
      r: clamp(cfg.ambientTint.r * (0.25 + c.coneR * 1.5) / (cfg.ambientTint.r * (0.25 + cfg.target.coneR * 1.5)), 0.35, 1.8),
      g: clamp(cfg.ambientTint.g * (0.25 + c.coneG * 1.5) / (cfg.ambientTint.g * (0.25 + cfg.target.coneG * 1.5)), 0.35, 1.8),
      b: clamp(cfg.ambientTint.b * (0.25 + c.coneB * 1.5) / (cfg.ambientTint.b * (0.25 + cfg.target.coneB * 1.5)), 0.35, 1.8)
    };
    const dimFactor = clamp((0.65 - cfg.ambientLight) / 0.45, 0, 1);
    const purkinjeRatio = clamp((c.coneB + c.coneG - c.coneR * 1.1) / 1.35, 0, 1);
    const rodBoost = dimFactor * c.aperture * purkinjeRatio;
    const strainPenalty = Math.max(0, h.strain - 0.52) * 0.42;
    const flashPenalty = h.flashBlindness * 0.55;
    const weighted = focusScore * cfg.weights.focus + exposureScore * cfg.weights.exposure + colorScore * cfg.weights.color;
    const syncPercent = clamp(Math.round((weighted - strainPenalty - flashPenalty) * 100), 0, 100);
    const blindSpotFill = clamp((syncPercent - 22) / 72, 0, 1);
    state.metrics = {
      focalError,
      blurAmount,
      retinalExposure,
      focusScore,
      exposureScore,
      colorScore,
      syncPercent,
      perceivedRgb,
      rodBoost,
      blindSpotFill
    };
  }
  function triggerStabilize(state) {
    if (state.hazards.stabilizeCooldown > 0.01) return false;
    state.hazards.driftOffset = 0;
    state.hazards.strain = Math.max(0.05, state.hazards.strain - 0.52);
    state.hazards.flashBlindness = Math.max(0, state.hazards.flashBlindness - 0.55);
    state.hazards.stabilizeCooldown = 1.6;
    state.hazards.stabilizePulse = 1;
    recomputeMetrics(state);
    return true;
  }
  function stepSimulation(state, dt, events) {
    const safeDt = clamp(dt, 0, 0.1);
    state.time += safeDt;
    if (state.screen === "title") {
      const t = state.time;
      state.controls.curvature = 0.5 + Math.sin(t * 0.7) * 0.24;
      state.controls.aperture = 0.52 + Math.cos(t * 0.55) * 0.18;
      state.controls.coneR = 0.55 + Math.sin(t * 0.9) * 0.18;
      state.controls.coneG = 0.55 + Math.sin(t * 0.9 + 2.1) * 0.18;
      state.controls.coneB = 0.55 + Math.sin(t * 0.9 + 4.2) * 0.18;
      state.hazards.strain = 0.18 + Math.sin(t * 0.6) * 0.08;
      state.hazards.flickerIntensity = 0;
      state.hazards.flashBlindness = 0;
      recomputeMetrics(state);
      return;
    }
    if (state.screen !== "playing") {
      state.hazards.stabilizePulse = Math.max(0, state.hazards.stabilizePulse - safeDt * 2.2);
      return;
    }
    const cfg = getActiveCase(state);
    const h = state.hazards;
    state.caseElapsed += safeDt;
    h.stabilizeCooldown = Math.max(0, h.stabilizeCooldown - safeDt);
    h.stabilizePulse = Math.max(0, h.stabilizePulse - safeDt * 2.4);
    if (!state.isLocked) {
      const driftSpeed = cfg.hazards.driftRate * (state.lockProgress > 0.25 ? 0.35 : 1);
      h.driftOffset += h.driftDir * driftSpeed * safeDt;
      if (Math.abs(h.driftOffset) > 0.22) {
        h.driftOffset = clamp(h.driftOffset, -0.22, 0.22);
        h.driftDir *= -1;
      }
    }
    recomputeMetrics(state);
    const mismatch = (1 - state.metrics.focusScore) * 0.45 + (1 - state.metrics.colorScore) * 0.4 + (1 - state.metrics.exposureScore) * 0.25;
    if (mismatch > 0.28 || h.flashBlindness > 0.2) {
      h.strain = clamp(
        h.strain + (mismatch * cfg.hazards.strainRate * 0.18 + h.flashBlindness * 0.25) * safeDt,
        0,
        1
      );
    } else {
      h.strain = clamp(h.strain - 0.14 * safeDt, 0, 1);
    }
    if (h.strain > 0.45) {
      const baseFlicker = (h.strain - 0.45) / 0.55;
      const shimmer = 0.55 + 0.45 * Math.sin(state.time * 26 + Math.sin(state.time * 7.3) * 3);
      h.flickerIntensity = clamp(baseFlicker * shimmer, 0, 1);
    } else {
      h.flickerIntensity = Math.max(0, h.flickerIntensity - safeDt * 4);
    }
    if (cfg.hazards.flashEnabled && !state.isLocked) {
      if (h.flashWarning > 0) {
        h.flashWarning -= safeDt;
        if (h.flashWarning <= 0) {
          h.flashWarning = 0;
          const vulnerability = 0.35 + state.controls.aperture * 0.72;
          h.flashBlindness = clamp(vulnerability, 0.35, 1);
          h.flashTimer = cfg.hazards.flashInterval;
          events?.onFlashSpike?.();
        }
      } else {
        h.flashTimer -= safeDt;
        if (h.flashTimer <= 0) {
          h.flashWarning = 1.85;
          events?.onFlashWarn?.();
        }
      }
    }
    if (h.flashBlindness > 0) {
      const decayRate = 0.24 + (1 - state.controls.aperture) * 0.42;
      h.flashBlindness = Math.max(0, h.flashBlindness - decayRate * safeDt);
    }
    recomputeMetrics(state);
    if (state.metrics.syncPercent >= LOCK_THRESHOLD) {
      const prevBucket = Math.floor(state.lockProgress * 4);
      state.lockProgress = clamp(state.lockProgress + safeDt / LOCK_DURATION, 0, 1);
      const nextBucket = Math.floor(state.lockProgress * 4);
      if (nextBucket > prevBucket && state.lockProgress < 1) {
        events?.onFocusLockTick?.();
      }
      if (state.lockProgress >= 1 && !state.isLocked) {
        state.isLocked = true;
        const speedBonus = Math.max(0, Math.round((45 - state.caseElapsed) * 12));
        const strainBonus = Math.round((1 - h.strain) * 250);
        const caseBonus = 500 + speedBonus + strainBonus;
        state.lastCaseBonus = caseBonus;
        state.score += caseBonus;
        if (state.score > state.bestScore) {
          state.bestScore = state.score;
        }
        state.completedCases += 1;
        if (state.caseIndex >= CALIBRATION_CASES.length - 1) {
          state.screen = "gameover";
        } else {
          state.screen = "case_complete";
        }
        events?.onCaseComplete?.(state.caseIndex, caseBonus);
      }
    } else {
      state.lockProgress = Math.max(0, state.lockProgress - safeDt * 0.55);
    }
  }
  function setControlValues(state, partial) {
    if (partial.aperture !== void 0) {
      state.controls.aperture = clamp(partial.aperture, 0, 1);
    }
    if (partial.curvature !== void 0) {
      state.controls.curvature = clamp(partial.curvature, 0, 1);
      state.hazards.driftOffset *= 0.92;
    }
    if (partial.coneR !== void 0) {
      state.controls.coneR = clamp(partial.coneR, 0, 1);
    }
    if (partial.coneG !== void 0) {
      state.controls.coneG = clamp(partial.coneG, 0, 1);
    }
    if (partial.coneB !== void 0) {
      state.controls.coneB = clamp(partial.coneB, 0, 1);
    }
    recomputeMetrics(state);
  }

  // src/renderer.ts
  var FONT_DISPLAY = '"Chakra Petch", system-ui, sans-serif';
  var FONT_MONO = '"Space Mono", ui-monospace, monospace';
  var LabRenderer = class {
    canvas;
    ctx;
    width = 1280;
    height = 520;
    dpr = 1;
    constructor(canvas) {
      this.canvas = canvas;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        throw new Error("Could not acquire 2D canvas context");
      }
      this.ctx = ctx;
    }
    resize(cssWidth, cssHeight) {
      this.width = Math.max(320, Math.floor(cssWidth));
      this.height = Math.max(180, Math.floor(cssHeight));
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.canvas.width = Math.round(this.width * this.dpr);
      this.canvas.height = Math.round(this.height * this.dpr);
      this.canvas.style.width = `${this.width}px`;
      this.canvas.style.height = `${this.height}px`;
    }
    render(state) {
      const ctx = this.ctx;
      ctx.save();
      ctx.scale(this.dpr, this.dpr);
      const w = this.width;
      const h = this.height;
      const compact = h < 300 || w < 720;
      const pad = compact ? 8 : 14;
      this.drawLabBackdrop(ctx, w, h, state);
      const leftW = Math.round((w - pad * 3) * 0.44);
      const rightW = w - pad * 3 - leftW;
      const mosaicH = compact ? Math.round(h * 0.34) : Math.min(156, Math.round(h * 0.32));
      const benchH = h - pad * 3 - mosaicH;
      const benchRect = { x: pad, y: pad, w: leftW, h: benchH };
      const mosaicRect = { x: pad, y: pad * 2 + benchH, w: leftW, h: mosaicH };
      const viewRect = { x: pad * 2 + leftW, y: pad, w: rightW, h: h - pad * 2 };
      this.drawOpticalBench(ctx, benchRect, state, compact);
      this.drawConeMosaicPanel(ctx, mosaicRect, state, compact);
      this.drawDualViewfinder(ctx, viewRect, state, compact);
      if (state.hazards.stabilizePulse > 0.01) {
        ctx.save();
        ctx.strokeStyle = `rgba(56, 242, 255, ${state.hazards.stabilizePulse * 0.5})`;
        ctx.lineWidth = 3;
        ctx.strokeRect(3, 3, w - 6, h - 6);
        ctx.restore();
      }
      if (state.screen === "playing" && state.hazards.flashWarning > 0) {
        this.drawFlashWarningOverlay(ctx, w, h, state);
      }
      ctx.restore();
    }
    drawLabBackdrop(ctx, w, h, state) {
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, "#050b14");
      grad.addColorStop(1, "#081220");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
      const step = 28;
      ctx.strokeStyle = "rgba(42, 168, 210, 0.065)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let x = step; x < w; x += step) {
        ctx.moveTo(x + 0.5, 0);
        ctx.lineTo(x + 0.5, h);
      }
      for (let y = step; y < h; y += step) {
        ctx.moveTo(0, y + 0.5);
        ctx.lineTo(w, y + 0.5);
      }
      ctx.stroke();
      const scanY = state.time * 38 % (h + 80) - 40;
      const scanGrad = ctx.createLinearGradient(0, scanY - 24, 0, scanY + 24);
      scanGrad.addColorStop(0, "rgba(34, 211, 238, 0)");
      scanGrad.addColorStop(0.5, "rgba(34, 211, 238, 0.03)");
      scanGrad.addColorStop(1, "rgba(34, 211, 238, 0)");
      ctx.fillStyle = scanGrad;
      ctx.fillRect(0, scanY - 24, w, 48);
    }
    drawPanelFrame(ctx, rect, title, badge, badgeColor, compact) {
      const headerH = compact ? 20 : 26;
      ctx.save();
      ctx.fillStyle = "rgba(9, 18, 32, 0.86)";
      ctx.strokeStyle = "rgba(56, 189, 248, 0.28)";
      ctx.lineWidth = 1;
      this.roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 8);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "rgba(14, 30, 52, 0.72)";
      ctx.beginPath();
      ctx.roundRect(rect.x, rect.y, rect.w, headerH, [8, 8, 0, 0]);
      ctx.fill();
      ctx.strokeStyle = "rgba(56, 189, 248, 0.18)";
      ctx.beginPath();
      ctx.moveTo(rect.x, rect.y + headerH + 0.5);
      ctx.lineTo(rect.x + rect.w, rect.y + headerH + 0.5);
      ctx.stroke();
      ctx.fillStyle = "#bae6fd";
      ctx.font = `700 ${compact ? 10 : 11.5}px ${FONT_DISPLAY}`;
      ctx.textBaseline = "middle";
      ctx.textAlign = "left";
      ctx.fillText(title, rect.x + 10, rect.y + headerH / 2 + 0.5);
      if (badge) {
        ctx.fillStyle = badgeColor;
        ctx.font = `400 ${compact ? 9.5 : 10.5}px ${FONT_MONO}`;
        ctx.textAlign = "right";
        ctx.fillText(badge, rect.x + rect.w - 10, rect.y + headerH / 2 + 0.5);
      }
      ctx.restore();
      return headerH;
    }
    drawOpticalBench(ctx, rect, state, compact) {
      const cfg = getActiveCase(state);
      const m = state.metrics;
      const h = state.hazards;
      let focusBadge = "FOVEAL LOCK";
      let badgeColor = "#34d399";
      if (m.focalError < -0.1) {
        focusBadge = "MYOPIC \xB7 FRONT";
        badgeColor = "#fbbf24";
      } else if (m.focalError > 0.1) {
        focusBadge = "HYPEROPIC \xB7 BEHIND";
        badgeColor = "#f472b6";
      }
      const headerH = this.drawPanelFrame(
        ctx,
        rect,
        "OPTICAL RAY-TRACING BENCH",
        focusBadge,
        badgeColor,
        compact
      );
      const inner = {
        x: rect.x + 8,
        y: rect.y + headerH + 6,
        w: rect.w - 16,
        h: rect.h - headerH - 12
      };
      ctx.save();
      ctx.beginPath();
      ctx.rect(inner.x, inner.y, inner.w, inner.h);
      ctx.clip();
      const cy = inner.y + inner.h * 0.52;
      const eyeRx = Math.min(inner.w * 0.34, inner.h * 0.45) * (1 + cfg.eyeAnatomyOffset * 0.28);
      const eyeRy = Math.min(inner.w * 0.27, inner.h * 0.43);
      const eyeCx = inner.x + inner.w * 0.58;
      const lensX = eyeCx - eyeRx * 0.72;
      const retinaX = eyeCx + eyeRx * 0.96;
      ctx.strokeStyle = "rgba(148, 163, 184, 0.22)";
      ctx.setLineDash([4, 4]);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(inner.x + 4, cy);
      ctx.lineTo(inner.x + inner.w - 4, cy);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.save();
      ctx.fillStyle = "rgba(15, 32, 56, 0.55)";
      ctx.strokeStyle = "rgba(125, 211, 252, 0.42)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(eyeCx, cy, eyeRx, eyeRy, 0, -Math.PI * 0.74, Math.PI * 0.74);
      ctx.stroke();
      ctx.fill();
      ctx.beginPath();
      ctx.strokeStyle = "rgba(56, 242, 255, 0.75)";
      ctx.lineWidth = 2.2;
      const corneaStartX = eyeCx - eyeRx * 0.68;
      const corneaSpanY = eyeRy * 0.68;
      ctx.moveTo(corneaStartX, cy - corneaSpanY);
      ctx.quadraticCurveTo(corneaStartX - eyeRx * 0.34, cy, corneaStartX, cy + corneaSpanY);
      ctx.stroke();
      const blindAngle = 0.28;
      ctx.strokeStyle = m.focusScore > 0.85 ? "#34d399" : "#38bdf8";
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.ellipse(eyeCx, cy, eyeRx - 4, eyeRy - 4, 0, -Math.PI * 0.46, blindAngle - 0.11);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(eyeCx, cy, eyeRx - 4, eyeRy - 4, 0, blindAngle + 0.11, Math.PI * 0.46);
      ctx.stroke();
      const discX = eyeCx + Math.cos(blindAngle) * (eyeRx - 2);
      const discY = cy + Math.sin(blindAngle) * (eyeRy - 2);
      ctx.strokeStyle = "rgba(244, 114, 182, 0.72)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(discX, discY - 5);
      ctx.lineTo(discX + 20, discY + 3);
      ctx.moveTo(discX, discY + 5);
      ctx.lineTo(discX + 20, discY + 13);
      ctx.stroke();
      ctx.strokeStyle = "#34d399";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(retinaX - 5, cy - 8);
      ctx.lineTo(retinaX + 4, cy - 8);
      ctx.moveTo(retinaX - 5, cy + 8);
      ctx.lineTo(retinaX + 4, cy + 8);
      ctx.stroke();
      ctx.restore();
      const maxApertureHalf = eyeRy * 0.56;
      const minApertureHalf = eyeRy * 0.14;
      const apertureHalf = minApertureHalf + state.controls.aperture * (maxApertureHalf - minApertureHalf);
      const irisX = lensX - 11;
      ctx.strokeStyle = "#fbbf24";
      ctx.lineWidth = 4;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(irisX, cy - eyeRy * 0.66);
      ctx.lineTo(irisX, cy - apertureHalf);
      ctx.moveTo(irisX, cy + eyeRy * 0.66);
      ctx.lineTo(irisX, cy + apertureHalf);
      ctx.stroke();
      ctx.lineCap = "butt";
      const effectiveCurv = Math.max(0, Math.min(1, state.controls.curvature + h.driftOffset));
      const lensHalfH = eyeRy * 0.54;
      const lensBulge = 6 + effectiveCurv * 18;
      const lensGrad = ctx.createLinearGradient(lensX - lensBulge, cy, lensX + lensBulge, cy);
      lensGrad.addColorStop(0, "rgba(56, 242, 255, 0.16)");
      lensGrad.addColorStop(0.5, "rgba(125, 211, 252, 0.42)");
      lensGrad.addColorStop(1, "rgba(56, 242, 255, 0.16)");
      ctx.fillStyle = lensGrad;
      ctx.strokeStyle = "#38bdf8";
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(lensX, cy - lensHalfH);
      ctx.quadraticCurveTo(lensX + lensBulge, cy, lensX, cy + lensHalfH);
      ctx.quadraticCurveTo(lensX - lensBulge, cy, lensX, cy - lensHalfH);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      const focalSpan = eyeRx * 0.72;
      const focalX = retinaX + m.focalError * focalSpan;
      const rayCount = 7;
      const rayColors = [
        "rgba(244, 114, 182, 0.85)",
        "rgba(251, 191, 36, 0.85)",
        "rgba(56, 242, 255, 0.92)",
        "rgba(186, 248, 255, 0.95)",
        "rgba(56, 242, 255, 0.92)",
        "rgba(251, 191, 36, 0.85)",
        "rgba(244, 114, 182, 0.85)"
      ];
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      for (let i = 0; i < rayCount; i++) {
        const norm = i / (rayCount - 1) * 2 - 1;
        const rayY = cy + norm * apertureHalf * 0.92;
        const color = rayColors[i];
        ctx.strokeStyle = color;
        ctx.lineWidth = i === 3 ? 1.8 : 1.3;
        ctx.beginPath();
        ctx.moveTo(inner.x + 2, rayY);
        ctx.lineTo(lensX, rayY);
        const dx = focalX - lensX;
        const dy = cy - rayY;
        const tRetina = (retinaX - lensX) / Math.max(12, dx);
        const hitY = rayY + dy * tRetina;
        ctx.lineTo(retinaX - 3, hitY);
        ctx.stroke();
        if (focalX > retinaX + 4) {
          ctx.save();
          ctx.setLineDash([3, 3]);
          ctx.strokeStyle = "rgba(244, 114, 182, 0.45)";
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(retinaX - 2, hitY);
          ctx.lineTo(Math.min(inner.x + inner.w - 4, focalX), cy);
          ctx.stroke();
          ctx.restore();
        }
      }
      const clampedFocalX = Math.max(lensX + 14, Math.min(inner.x + inner.w - 8, focalX));
      const focalColor = m.focusScore > 0.85 ? "#34d399" : m.focalError < 0 ? "#fbbf24" : "#f472b6";
      ctx.fillStyle = focalColor;
      ctx.beginPath();
      ctx.arc(clampedFocalX, cy, m.focusScore > 0.85 ? 4.5 : 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = focalColor;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(clampedFocalX, cy, 8 + Math.sin(state.time * 6) * 1.5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      if (!compact) {
        ctx.fillStyle = "rgba(186, 230, 253, 0.72)";
        ctx.font = `400 9.5px ${FONT_MONO}`;
        ctx.textAlign = "center";
        ctx.fillText("IRIS", irisX, inner.y + 11);
        ctx.fillText("LENS", lensX + 4, inner.y + inner.h - 6);
        ctx.fillText("FOVEA", retinaX - 6, inner.y + 11);
        ctx.fillStyle = "rgba(244, 114, 182, 0.82)";
        ctx.fillText("BLIND SPOT", Math.min(inner.x + inner.w - 34, discX + 6), inner.y + inner.h - 6);
      }
      if (Math.abs(h.driftOffset) > 0.045 && state.screen === "playing") {
        ctx.fillStyle = "rgba(251, 191, 36, 0.16)";
        ctx.strokeStyle = "rgba(251, 191, 36, 0.65)";
        ctx.lineWidth = 1;
        const pillW = compact ? 84 : 108;
        this.roundRect(ctx, inner.x + 4, inner.y + inner.h - 22, pillW, 18, 4);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#fde68a";
        ctx.font = `700 ${compact ? 8.5 : 9.5}px ${FONT_MONO}`;
        ctx.textAlign = "left";
        ctx.fillText("DRIFT ACTIVE", inner.x + 10, inner.y + inner.h - 10);
      }
      ctx.restore();
    }
    drawConeMosaicPanel(ctx, rect, state, compact) {
      const h = state.hazards;
      const m = state.metrics;
      const strainPct = Math.round(h.strain * 100);
      const badge = h.flickerIntensity > 0.15 ? `CONE FLICKER \xB7 ${strainPct}%` : m.rodBoost > 0.35 ? `SCOTOPIC RODS +${Math.round(m.rodBoost * 100)}%` : `STRAIN ${strainPct}%`;
      const badgeColor = h.flickerIntensity > 0.15 ? "#fb7185" : m.rodBoost > 0.35 ? "#38bdf8" : "#94a3b8";
      const headerH = this.drawPanelFrame(
        ctx,
        rect,
        "RGB CONE MOSAIC & SIGNAL",
        badge,
        badgeColor,
        compact
      );
      const inner = {
        x: rect.x + 8,
        y: rect.y + headerH + 6,
        w: rect.w - 16,
        h: rect.h - headerH - 12
      };
      const mosaicW = Math.round(inner.w * 0.54);
      const scopeX = inner.x + mosaicW + 8;
      const scopeW = inner.w - mosaicW - 8;
      const cx = inner.x + mosaicW * 0.5;
      const cy = inner.y + inner.h * 0.5;
      const hexR = compact ? 6.5 : Math.min(9.2, inner.h * 0.115);
      const dx = hexR * 1.85;
      const dy = hexR * 1.62;
      const cols = compact ? 5 : 6;
      const rows = compact ? 3 : 4;
      ctx.save();
      for (let r = -Math.floor(rows / 2); r <= Math.floor(rows / 2); r++) {
        for (let c = -Math.floor(cols / 2); c <= Math.floor(cols / 2); c++) {
          const px = cx + c * dx + (r % 2 !== 0 ? dx * 0.5 : 0);
          const py = cy + r * dy;
          if (px < inner.x + hexR || px > inner.x + mosaicW - hexR || py < inner.y + hexR || py > inner.y + inner.h - hexR) {
            continue;
          }
          const idx = Math.abs(r * 7 + c * 13);
          const distFromCenter = Math.hypot((px - cx) / (mosaicW * 0.5), (py - cy) / (inner.h * 0.5));
          const isRod = distFromCenter > 0.72;
          let baseColor;
          let gain;
          if (isRod) {
            baseColor = [148, 226, 255];
            gain = 0.25 + m.rodBoost * 0.95 + state.controls.aperture * 0.25;
          } else if (idx % 3 === 0) {
            baseColor = [255, 78, 106];
            gain = state.controls.coneR;
          } else if (idx % 3 === 1) {
            baseColor = [52, 232, 148];
            gain = state.controls.coneG;
          } else {
            baseColor = [56, 189, 255];
            gain = state.controls.coneB;
          }
          const cellPhase = state.time * 22 + idx * 1.7;
          const flickerDrop = h.flickerIntensity > 0.05 ? 1 - h.flickerIntensity * (0.45 + 0.55 * Math.sin(cellPhase)) : 1;
          const lum = Math.max(0.12, Math.min(1, (0.22 + gain * 0.78) * flickerDrop));
          ctx.fillStyle = `rgba(${baseColor[0]}, ${baseColor[1]}, ${baseColor[2]}, ${lum.toFixed(2)})`;
          ctx.strokeStyle = `rgba(${baseColor[0]}, ${baseColor[1]}, ${baseColor[2]}, ${(lum * 0.55).toFixed(2)})`;
          ctx.lineWidth = 1;
          this.drawHexagon(ctx, px, py, hexR * (0.76 + lum * 0.16));
          ctx.fill();
          ctx.stroke();
        }
      }
      ctx.restore();
      ctx.save();
      ctx.fillStyle = "rgba(4, 10, 18, 0.75)";
      ctx.strokeStyle = "rgba(56, 189, 248, 0.22)";
      ctx.lineWidth = 1;
      this.roundRect(ctx, scopeX, inner.y, scopeW, inner.h, 6);
      ctx.fill();
      ctx.stroke();
      const midY = inner.y + inner.h * 0.5;
      ctx.strokeStyle = "rgba(148, 163, 184, 0.16)";
      ctx.beginPath();
      ctx.moveTo(scopeX + 4, midY);
      ctx.lineTo(scopeX + scopeW - 4, midY);
      ctx.stroke();
      const syncRatio = m.syncPercent / 100;
      const amp = inner.h * (0.16 + syncRatio * 0.22);
      const noiseAmp = (1 - syncRatio) * inner.h * 0.18 + h.flickerIntensity * inner.h * 0.16;
      ctx.strokeStyle = m.syncPercent >= 90 ? "#34d399" : h.flickerIntensity > 0.2 ? "#fb7185" : "#38bdf8";
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      const samples = 48;
      for (let i = 0; i <= samples; i++) {
        const frac = i / samples;
        const x = scopeX + 6 + frac * (scopeW - 12);
        const t = frac * Math.PI * 4 - state.time * 5.2;
        const carrier = Math.sin(t) * amp;
        const harmonic = Math.sin(t * 2.7 + state.time * 9) * noiseAmp * 0.65;
        const jitter = Math.sin(i * 19.3 + state.time * 31) * noiseAmp * 0.45;
        const y = Math.max(inner.y + 4, Math.min(inner.y + inner.h - 4, midY + carrier + harmonic + jitter));
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.fillStyle = "rgba(148, 163, 184, 0.72)";
      ctx.font = `400 ${compact ? 8.5 : 9.5}px ${FONT_MONO}`;
      ctx.textAlign = "left";
      ctx.fillText("OPTIC NERVE Hz", scopeX + 7, inner.y + 11);
      ctx.restore();
    }
    drawDualViewfinder(ctx, rect, state, compact) {
      const cfg = getActiveCase(state);
      const m = state.metrics;
      const syncBadge = state.lockProgress > 0.02 ? `LOCKING ${Math.round(state.lockProgress * 100)}%` : `CORTEX SYNC ${m.syncPercent}%`;
      const badgeColor = m.syncPercent >= 90 ? "#34d399" : "#38bdf8";
      const headerH = this.drawPanelFrame(
        ctx,
        rect,
        "LIVE OPTICAL VIEWFINDER",
        syncBadge,
        badgeColor,
        compact
      );
      const inner = {
        x: rect.x + 10,
        y: rect.y + headerH + 8,
        w: rect.w - 20,
        h: rect.h - headerH - 16
      };
      const meterH = compact ? 30 : 40;
      const vpAreaH = inner.h - meterH - 6;
      const gap = compact ? 8 : 14;
      const vpW = Math.floor((inner.w - gap) / 2);
      const vpSize = Math.min(vpW, vpAreaH - (compact ? 16 : 22));
      const vpY = inner.y + (compact ? 14 : 20) + Math.max(0, (vpAreaH - (compact ? 16 : 22) - vpSize) / 2);
      const rawCenterX = inner.x + vpW * 0.5;
      const cortexCenterX = inner.x + vpW + gap + vpW * 0.5;
      const vpCenterY = vpY + vpSize * 0.5;
      const radius = vpSize * 0.48;
      ctx.save();
      ctx.font = `700 ${compact ? 9.5 : 11}px ${FONT_DISPLAY}`;
      ctx.textAlign = "center";
      ctx.fillStyle = "#fbbf24";
      ctx.fillText("RAW RETINA (INVERTED + BLIND SPOT)", rawCenterX, inner.y + (compact ? 8 : 11));
      ctx.fillStyle = "#34d399";
      ctx.fillText("VISUAL CORTEX (PREDICTIVE FILL)", cortexCenterX, inner.y + (compact ? 8 : 11));
      ctx.restore();
      this.drawRetinalViewport(ctx, rawCenterX, vpCenterY, radius, cfg, state);
      this.drawCortexViewport(ctx, cortexCenterX, vpCenterY, radius, cfg, state);
      if (state.lockProgress > 0.01) {
        ctx.save();
        ctx.strokeStyle = "#34d399";
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(
          cortexCenterX,
          vpCenterY,
          radius + 4,
          -Math.PI / 2,
          -Math.PI / 2 + Math.PI * 2 * state.lockProgress
        );
        ctx.stroke();
        ctx.restore();
      }
      const meterY = inner.y + vpAreaH + 6;
      this.drawSubMeters(ctx, { x: inner.x, y: meterY, w: inner.w, h: meterH }, state, compact);
    }
    drawRetinalViewport(ctx, cx, cy, radius, cfg, state) {
      const m = state.metrics;
      const h = state.hazards;
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.clip();
      const bgLum = Math.max(0.08, Math.min(1, cfg.ambientLight * (0.35 + state.controls.aperture * 0.85)));
      const bgR = Math.round(14 * bgLum * cfg.ambientTint.r);
      const bgG = Math.round(24 * bgLum * cfg.ambientTint.g);
      const bgB = Math.round(38 * bgLum * cfg.ambientTint.b);
      ctx.fillStyle = `rgb(${bgR}, ${bgG}, ${bgB})`;
      ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);
      const shakeAmp = 1.6 + h.strain * 3.8;
      const shakeX = Math.sin(state.time * 31.4) * shakeAmp + Math.cos(state.time * 17.1) * shakeAmp * 0.5;
      const shakeY = Math.cos(state.time * 27.9) * shakeAmp;
      const blurPx = Math.round(m.blurAmount * 9.5 * 10) / 10;
      ctx.save();
      if (blurPx > 0.2) {
        ctx.filter = `blur(${blurPx}px)`;
      }
      ctx.translate(cx + shakeX, cy + shakeY);
      ctx.scale(1, -1);
      const rawRgb = {
        r: cfg.ambientTint.r * (0.35 + state.controls.coneR * 1.1),
        g: cfg.ambientTint.g * (0.35 + state.controls.coneG * 1.1),
        b: cfg.ambientTint.b * (0.35 + state.controls.coneB * 1.1)
      };
      const exposureAlpha = Math.max(0.18, Math.min(1, m.retinalExposure * 0.85 + m.rodBoost * 0.25));
      ctx.globalAlpha = exposureAlpha;
      this.drawTargetScene(ctx, cfg.scene, radius * 0.82, rawRgb, state.time, false);
      ctx.restore();
      const noiseCount = Math.round((1 - m.exposureScore) * 28 + h.flickerIntensity * 45);
      if (noiseCount > 2) {
        ctx.fillStyle = `rgba(180, 230, 255, ${(0.08 + h.flickerIntensity * 0.22).toFixed(2)})`;
        for (let i = 0; i < noiseCount; i++) {
          const nx = cx + Math.sin(i * 91.7 + state.time * 19) * radius;
          const ny = cy + Math.cos(i * 53.3 + state.time * 23) * radius;
          ctx.fillRect(nx, ny, 2.2, 2.2);
        }
      }
      const bsX = cx + radius * 0.34;
      const bsY = cy + radius * 0.22;
      const bsR = radius * 0.22;
      const bsGrad = ctx.createRadialGradient(bsX, bsY, bsR * 0.25, bsX, bsY, bsR * 1.2);
      bsGrad.addColorStop(0, "#020408");
      bsGrad.addColorStop(0.75, "rgba(4, 8, 16, 0.96)");
      bsGrad.addColorStop(1, "rgba(4, 8, 16, 0)");
      ctx.fillStyle = bsGrad;
      ctx.beginPath();
      ctx.arc(bsX, bsY, bsR * 1.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "rgba(244, 114, 182, 0.55)";
      ctx.setLineDash([3, 3]);
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(bsX, bsY, bsR * 0.85, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      if (h.flashBlindness > 0.02) {
        ctx.fillStyle = `rgba(255, 250, 225, ${Math.min(0.95, h.flashBlindness * 0.96).toFixed(2)})`;
        ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);
      }
      ctx.restore();
      ctx.strokeStyle = h.flashBlindness > 0.2 ? "#fef08a" : "rgba(251, 191, 36, 0.55)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.stroke();
    }
    drawCortexViewport(ctx, cx, cy, radius, cfg, state) {
      const m = state.metrics;
      const h = state.hazards;
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.clip();
      ctx.fillStyle = "#07111f";
      ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);
      const cortexBlur = Math.max(0, m.blurAmount * (1 - m.blindSpotFill * 0.32)) * 7.5;
      ctx.save();
      if (cortexBlur > 0.25) {
        ctx.filter = `blur(${cortexBlur.toFixed(1)}px)`;
      }
      ctx.translate(cx, cy);
      const alpha = Math.max(0.24, Math.min(1, 0.35 + m.exposureScore * 0.65 + m.rodBoost * 0.2));
      ctx.globalAlpha = alpha;
      this.drawTargetScene(ctx, cfg.scene, radius * 0.82, m.perceivedRgb, state.time, true);
      ctx.restore();
      const bsX = cx + radius * 0.34;
      const bsY = cy - radius * 0.22;
      const bsR = radius * 0.22;
      if (m.blindSpotFill < 0.96) {
        const maskAlpha = (1 - m.blindSpotFill) * 0.88;
        ctx.fillStyle = `rgba(6, 15, 28, ${maskAlpha.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(bsX, bsY, bsR, 0, Math.PI * 2);
        ctx.fill();
        ctx.save();
        ctx.strokeStyle = `rgba(56, 242, 255, ${(0.35 + m.blindSpotFill * 0.5).toFixed(2)})`;
        ctx.lineWidth = 1;
        ctx.setLineDash([2, 3]);
        ctx.beginPath();
        ctx.arc(bsX, bsY, bsR, 0, Math.PI * 2);
        ctx.stroke();
        const ang = state.time * 2.6;
        ctx.setLineDash([]);
        ctx.beginPath();
        ctx.moveTo(bsX - Math.cos(ang) * bsR, bsY - Math.sin(ang) * bsR);
        ctx.lineTo(bsX + Math.cos(ang) * bsR, bsY + Math.sin(ang) * bsR);
        ctx.stroke();
        ctx.restore();
      } else {
        ctx.strokeStyle = "rgba(52, 211, 153, 0.55)";
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(bsX, bsY, bsR, 0, Math.PI * 2);
        ctx.stroke();
      }
      if (h.flashBlindness > 0.05) {
        ctx.fillStyle = `rgba(255, 248, 220, ${Math.min(0.75, h.flashBlindness * 0.72).toFixed(2)})`;
        ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);
      }
      ctx.restore();
      ctx.strokeStyle = m.syncPercent >= 90 ? "#34d399" : "rgba(56, 242, 255, 0.58)";
      ctx.lineWidth = m.syncPercent >= 90 ? 2.6 : 2;
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.stroke();
    }
    drawTargetScene(ctx, scene, r, rgb, time, isCortex) {
      const tint = (cr, cg, cb, a = 1) => {
        const rr = Math.min(255, Math.max(0, Math.round(cr * rgb.r)));
        const gg = Math.min(255, Math.max(0, Math.round(cg * rgb.g)));
        const bb = Math.min(255, Math.max(0, Math.round(cb * rgb.b)));
        return `rgba(${rr}, ${gg}, ${bb}, ${a})`;
      };
      ctx.strokeStyle = tint(90, 180, 210, 0.25);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(-r, 0);
      ctx.lineTo(r, 0);
      ctx.moveTo(0, -r);
      ctx.lineTo(0, r);
      ctx.stroke();
      if (scene === "myopia_rings") {
        const rings = [0.85, 0.58, 0.32];
        rings.forEach((f, idx) => {
          ctx.strokeStyle = idx === 1 ? tint(255, 196, 64) : tint(64, 232, 255);
          ctx.lineWidth = r * 0.085;
          ctx.beginPath();
          const gapAngle = idx * 1.6 + 0.3;
          ctx.arc(0, 0, r * f, gapAngle + 0.35, gapAngle + Math.PI * 2 - 0.35);
          ctx.stroke();
        });
        ctx.fillStyle = tint(255, 96, 150);
        ctx.beginPath();
        ctx.moveTo(0, -r * 0.94);
        ctx.lineTo(-r * 0.14, -r * 0.72);
        ctx.lineTo(r * 0.14, -r * 0.72);
        ctx.closePath();
        ctx.fill();
      } else if (scene === "hyperopia_vernier") {
        ctx.strokeStyle = tint(64, 232, 255);
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(0, -r * 0.78);
        ctx.lineTo(r * 0.72, r * 0.54);
        ctx.lineTo(-r * 0.72, r * 0.54);
        ctx.closePath();
        ctx.stroke();
        ctx.strokeStyle = tint(255, 196, 64);
        ctx.lineWidth = 3;
        for (let i = -3; i <= 3; i++) {
          const y = i * r * 0.15;
          ctx.beginPath();
          ctx.moveTo(-r * 0.32, y);
          ctx.lineTo(-r * 0.06, y);
          ctx.moveTo(r * 0.06, y);
          ctx.lineTo(r * 0.32, y);
          ctx.stroke();
        }
        ctx.fillStyle = tint(244, 114, 182);
        ctx.beginPath();
        ctx.arc(0, -r * 0.78, r * 0.1, 0, Math.PI * 2);
        ctx.fill();
      } else if (scene === "night_moth") {
        const flap = Math.sin(time * 3.2) * 0.06;
        ctx.fillStyle = tint(90, 228, 255, 0.85);
        ctx.strokeStyle = tint(180, 250, 255);
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(0, -r * 0.12);
        ctx.lineTo(-r * (0.78 + flap), -r * 0.45);
        ctx.lineTo(-r * 0.52, r * 0.12);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, -r * 0.12);
        ctx.lineTo(r * (0.78 + flap), -r * 0.45);
        ctx.lineTo(r * 0.52, r * 0.12);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = tint(64, 210, 170, 0.8);
        ctx.beginPath();
        ctx.moveTo(0, r * 0.05);
        ctx.lineTo(-r * 0.48, r * 0.56);
        ctx.lineTo(-r * 0.12, r * 0.34);
        ctx.closePath();
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(0, r * 0.05);
        ctx.lineTo(r * 0.48, r * 0.56);
        ctx.lineTo(r * 0.12, r * 0.34);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = tint(235, 248, 255);
        ctx.beginPath();
        ctx.arc(0, -r * 0.68, r * 0.14, 0, Math.PI * 2);
        ctx.fill();
      } else if (scene === "color_mondrian") {
        const s = r * 0.42;
        const tiles = [
          [-s * 1.45, -s * 1.45, s * 1.35, s * 1.35, 235, 72, 102],
          // Red
          [s * 0.1, -s * 1.45, s * 1.35, s * 1.35, 58, 218, 145],
          // Green
          [-s * 1.45, s * 0.1, s * 1.35, s * 1.35, 62, 168, 255],
          // Blue
          [s * 0.1, s * 0.1, s * 1.35, s * 1.35, 250, 204, 65]
          // Amber
        ];
        for (const [x, y, w, h, cr, cg, cb] of tiles) {
          ctx.fillStyle = tint(cr, cg, cb, 0.92);
          ctx.fillRect(x, y, w, h);
          ctx.strokeStyle = "rgba(6, 12, 22, 0.85)";
          ctx.lineWidth = 2.5;
          ctx.strokeRect(x, y, w, h);
        }
        ctx.fillStyle = tint(238, 238, 238, 1);
        ctx.beginPath();
        ctx.moveTo(0, -s * 0.85);
        ctx.lineTo(s * 0.85, 0);
        ctx.lineTo(0, s * 0.85);
        ctx.lineTo(-s * 0.85, 0);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = "#07101c";
        ctx.lineWidth = 2.5;
        ctx.stroke();
      } else {
        const petals = 8;
        ctx.strokeStyle = tint(56, 242, 255);
        ctx.lineWidth = 2.2;
        for (let i = 0; i < petals; i++) {
          const a = i / petals * Math.PI * 2 + (isCortex ? time * 0.25 : -time * 0.25);
          ctx.beginPath();
          ctx.ellipse(
            Math.cos(a) * r * 0.42,
            Math.sin(a) * r * 0.42,
            r * 0.32,
            r * 0.13,
            a,
            0,
            Math.PI * 2
          );
          ctx.stroke();
        }
        ctx.strokeStyle = tint(255, 84, 124);
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.72, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = tint(250, 204, 65);
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.46, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = tint(240, 248, 255);
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.16, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    drawSubMeters(ctx, rect, state, compact) {
      const m = state.metrics;
      const meters = [
        { label: "FOCUS", val: m.focusScore, color: "#38bdf8" },
        { label: "LIGHT", val: m.exposureScore, color: "#fbbf24" },
        { label: "COLOR", val: m.colorScore, color: "#f472b6" },
        { label: "SYNC", val: m.syncPercent / 100, color: m.syncPercent >= 90 ? "#34d399" : "#22d3ee" }
      ];
      const gap = 8;
      const itemW = (rect.w - gap * (meters.length - 1)) / meters.length;
      ctx.save();
      meters.forEach((item, i) => {
        const x = rect.x + i * (itemW + gap);
        const y = rect.y;
        const pct = Math.round(item.val * 100);
        ctx.fillStyle = "rgba(12, 24, 42, 0.85)";
        ctx.strokeStyle = "rgba(56, 189, 248, 0.2)";
        ctx.lineWidth = 1;
        this.roundRect(ctx, x, y, itemW, rect.h, 5);
        ctx.fill();
        ctx.stroke();
        ctx.font = `700 ${compact ? 9 : 10}px ${FONT_MONO}`;
        ctx.textBaseline = "top";
        ctx.textAlign = "left";
        ctx.fillStyle = "#cbd5e1";
        ctx.fillText(item.label, x + 7, y + (compact ? 4 : 6));
        ctx.textAlign = "right";
        ctx.fillStyle = item.color;
        ctx.fillText(`${pct}%`, x + itemW - 7, y + (compact ? 4 : 6));
        const barY = y + rect.h - (compact ? 9 : 12);
        const barH = compact ? 5 : 6;
        const barW = itemW - 14;
        ctx.fillStyle = "rgba(30, 41, 59, 0.9)";
        this.roundRect(ctx, x + 7, barY, barW, barH, 3);
        ctx.fill();
        ctx.fillStyle = item.color;
        this.roundRect(ctx, x + 7, barY, Math.max(2, barW * item.val), barH, 3);
        ctx.fill();
      });
      ctx.restore();
    }
    drawFlashWarningOverlay(ctx, w, _h, state) {
      const pulse = 0.5 + 0.5 * Math.sin(state.time * 24);
      ctx.save();
      const bannerW = Math.min(340, w - 32);
      const bx = (w - bannerW) / 2;
      const by = 18;
      ctx.fillStyle = `rgba(251, 191, 36, ${(0.18 + pulse * 0.2).toFixed(2)})`;
      ctx.strokeStyle = "#fde047";
      ctx.lineWidth = 1.8;
      this.roundRect(ctx, bx, by, bannerW, 30, 6);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#fef08a";
      ctx.font = `700 12px ${FONT_DISPLAY}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("! PUPIL DILATION SPIKE \u2014 NARROW IRIS OR STABILIZE !", w / 2, by + 15);
      ctx.restore();
    }
    drawHexagon(ctx, cx, cy, r) {
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = Math.PI / 3 * i - Math.PI / 6;
        const x = cx + Math.cos(a) * r;
        const y = cy + Math.sin(a) * r;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
    }
    roundRect(ctx, x, y, w, h, r) {
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, r);
    }
  };

  // src/main.ts
  var BEST_SCORE_KEY = "retinal_illusion_lab_best_v1";
  var RetinalLabApp = class {
    state;
    renderer;
    audio;
    paused = false;
    lastTs = 0;
    rafId = 0;
    keysHeld = /* @__PURE__ */ new Set();
    lastGamepadStabilize = false;
    // DOM Elements
    canvasWrap;
    canvas;
    titleOverlay;
    modalOverlay;
    consolePanel;
    // HUD Elements
    hudCaseBadge;
    hudCaseTitle;
    hudBriefText;
    hudScore;
    btnMute;
    // Control Inputs
    slAperture;
    slCurvature;
    slConeR;
    slConeG;
    slConeB;
    valAperture;
    valCurvature;
    valConeR;
    valConeG;
    valConeB;
    btnStabilize;
    // Modal Elements
    modalTag;
    modalTitle;
    modalInsight;
    modalStats;
    btnModalAction;
    constructor() {
      this.canvasWrap = document.getElementById("canvas-wrap");
      this.canvas = document.getElementById("lab-canvas");
      this.titleOverlay = document.getElementById("title-overlay");
      this.modalOverlay = document.getElementById("modal-overlay");
      this.consolePanel = document.getElementById("control-console");
      this.hudCaseBadge = document.getElementById("hud-case-badge");
      this.hudCaseTitle = document.getElementById("hud-case-title");
      this.hudBriefText = document.getElementById("hud-brief");
      this.hudScore = document.getElementById("hud-score");
      this.btnMute = document.getElementById("btn-mute");
      this.slAperture = document.getElementById("sl-aperture");
      this.slCurvature = document.getElementById("sl-curvature");
      this.slConeR = document.getElementById("sl-cone-r");
      this.slConeG = document.getElementById("sl-cone-g");
      this.slConeB = document.getElementById("sl-cone-b");
      this.valAperture = document.getElementById("val-aperture");
      this.valCurvature = document.getElementById("val-curvature");
      this.valConeR = document.getElementById("val-cone-r");
      this.valConeG = document.getElementById("val-cone-g");
      this.valConeB = document.getElementById("val-cone-b");
      this.btnStabilize = document.getElementById("btn-stabilize");
      this.modalTag = document.getElementById("modal-tag");
      this.modalTitle = document.getElementById("modal-title");
      this.modalInsight = document.getElementById("modal-insight");
      this.modalStats = document.getElementById("modal-stats");
      this.btnModalAction = document.getElementById("btn-modal-action");
      this.state = createInitialState(0);
      this.renderer = new LabRenderer(this.canvas);
      this.audio = new LabAudio();
      this.bindEvents();
      this.registerWindowHandle();
      this.handleResize();
      this.syncUiFromState();
      void loadState(BEST_SCORE_KEY, 0).then((saved) => {
        if (typeof saved === "number" && saved > this.state.bestScore) {
          this.state.bestScore = saved;
        }
      });
      void document.fonts.ready.then(() => {
        this.renderer.render(this.state);
      });
      this.lastTs = performance.now();
      this.rafId = requestAnimationFrame(this.loop);
    }
    bindEvents() {
      window.addEventListener("resize", this.handleResize);
      const btnStart = document.getElementById("btn-start");
      btnStart.addEventListener("click", () => {
        void this.audio.unlockAndStart();
        this.audio.playUiClick();
        this.startGame();
      });
      this.btnModalAction.addEventListener("click", () => {
        void this.audio.unlockAndStart();
        this.audio.playUiClick();
        if (this.state.screen === "case_complete") {
          loadCase(this.state, this.state.caseIndex + 1);
          this.state.screen = "playing";
          this.syncUiFromState();
        } else if (this.state.screen === "gameover") {
          this.startGame();
        }
      });
      this.btnMute.addEventListener("click", () => {
        void this.audio.unlockAndStart();
        const muted = this.audio.toggleMute();
        this.btnMute.textContent = muted ? "AUDIO OFF" : "AUDIO ON";
        this.btnMute.classList.toggle("muted", muted);
      });
      const bindSlider = (input, key) => {
        input.addEventListener("input", () => {
          if (this.state.screen !== "playing") return;
          void this.audio.unlockAndStart();
          const val = Number(input.value) / 100;
          setControlValues(this.state, { [key]: val });
          this.audio.playDialTick(val);
          this.syncReadouts();
        });
      };
      bindSlider(this.slAperture, "aperture");
      bindSlider(this.slCurvature, "curvature");
      bindSlider(this.slConeR, "coneR");
      bindSlider(this.slConeG, "coneG");
      bindSlider(this.slConeB, "coneB");
      this.btnStabilize.addEventListener("click", () => {
        if (this.state.screen !== "playing") return;
        void this.audio.unlockAndStart();
        if (triggerStabilize(this.state)) {
          this.audio.playStabilize();
          navigator.vibrate?.(15);
          this.syncReadouts();
        }
      });
      window.addEventListener("keydown", (e) => {
        if (e.code === "Space" && this.state.screen === "playing") {
          e.preventDefault();
          void this.audio.unlockAndStart();
          if (triggerStabilize(this.state)) {
            this.audio.playStabilize();
            this.syncReadouts();
          }
          return;
        }
        if (e.code === "Enter") {
          if (this.state.screen === "title") {
            void this.audio.unlockAndStart();
            this.audio.playUiClick();
            this.startGame();
          } else if (this.state.screen === "case_complete") {
            void this.audio.unlockAndStart();
            this.audio.playUiClick();
            loadCase(this.state, this.state.caseIndex + 1);
            this.state.screen = "playing";
            this.syncUiFromState();
          } else if (this.state.screen === "gameover") {
            void this.audio.unlockAndStart();
            this.audio.playUiClick();
            this.startGame();
          }
          return;
        }
        if (e.code === "KeyM") {
          const muted = this.audio.toggleMute();
          this.btnMute.textContent = muted ? "AUDIO OFF" : "AUDIO ON";
          this.btnMute.classList.toggle("muted", muted);
          return;
        }
        this.keysHeld.add(e.code);
      });
      window.addEventListener("keyup", (e) => {
        this.keysHeld.delete(e.code);
      });
    }
    handleResize = () => {
      const rect = this.canvasWrap.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        this.renderer.resize(rect.width, rect.height);
        this.renderer.render(this.state);
      }
    };
    startGame() {
      this.state.score = 0;
      this.state.completedCases = 0;
      this.state.lives = 3;
      loadCase(this.state, 0);
      this.state.screen = "playing";
      this.syncUiFromState();
      requestAnimationFrame(() => this.handleResize());
    }
    pollContinuousInput(dt) {
      if (this.state.screen !== "playing") return;
      let dCurv = 0;
      let dAper = 0;
      const speed = 0.55;
      if (this.keysHeld.has("ArrowRight") || this.keysHeld.has("KeyD")) dCurv += speed * dt;
      if (this.keysHeld.has("ArrowLeft") || this.keysHeld.has("KeyA")) dCurv -= speed * dt;
      if (this.keysHeld.has("ArrowUp") || this.keysHeld.has("KeyW")) dAper += speed * dt;
      if (this.keysHeld.has("ArrowDown") || this.keysHeld.has("KeyS")) dAper -= speed * dt;
      const pads = navigator.getGamepads ? navigator.getGamepads() : [];
      const pad = pads[0];
      if (pad) {
        if (Math.abs(pad.axes[0] ?? 0) > 0.18) dCurv += pad.axes[0] * speed * dt;
        if (Math.abs(pad.axes[1] ?? 0) > 0.18) dAper -= pad.axes[1] * speed * dt;
        const stabPressed = Boolean(pad.buttons[0]?.pressed || pad.buttons[2]?.pressed);
        if (stabPressed && !this.lastGamepadStabilize) {
          if (triggerStabilize(this.state)) {
            this.audio.playStabilize();
          }
        }
        this.lastGamepadStabilize = stabPressed;
      }
      if (dCurv !== 0 || dAper !== 0) {
        setControlValues(this.state, {
          curvature: this.state.controls.curvature + dCurv,
          aperture: this.state.controls.aperture + dAper
        });
        this.syncSliders();
        this.syncReadouts();
      }
    }
    simEvents = {
      onFlashWarn: () => {
        this.audio.playFlashWarn();
      },
      onFlashSpike: () => {
        this.audio.playFlashSpike();
        navigator.vibrate?.([30, 40, 30]);
      },
      onFocusLockTick: () => {
        this.audio.playFocusLock();
      },
      onCaseComplete: (_caseIndex, _bonus) => {
        this.audio.playCaseComplete();
        navigator.vibrate?.([20, 30, 40]);
        void saveState(BEST_SCORE_KEY, this.state.bestScore);
        this.syncUiFromState();
      }
    };
    loop = (ts) => {
      const dt = Math.min(0.05, Math.max(0, (ts - this.lastTs) / 1e3));
      this.lastTs = ts;
      if (!this.paused) {
        this.pollContinuousInput(dt);
        stepSimulation(this.state, dt, this.simEvents);
        this.updateLiveHud();
        this.renderer.render(this.state);
      }
      this.rafId = requestAnimationFrame(this.loop);
    };
    syncUiFromState() {
      const screen = this.state.screen;
      const cfg = getActiveCase(this.state);
      this.titleOverlay.classList.toggle("hidden", screen !== "title");
      this.modalOverlay.classList.toggle(
        "hidden",
        screen !== "case_complete" && screen !== "gameover"
      );
      this.consolePanel.classList.toggle("disabled", screen !== "playing");
      this.hudCaseBadge.textContent = `${cfg.code} / 0${CALIBRATION_CASES.length}`;
      this.hudCaseTitle.textContent = cfg.title;
      this.hudBriefText.textContent = cfg.brief;
      this.hudScore.textContent = `SCORE ${this.state.score}`;
      this.syncSliders();
      this.syncReadouts();
      if (screen === "case_complete") {
        this.modalTag.textContent = `${cfg.code} CALIBRATED`;
        this.modalTitle.textContent = cfg.title;
        this.modalInsight.textContent = cfg.insight;
        this.modalStats.textContent = `CASE BONUS +${this.state.lastCaseBonus}  \xB7  TOTAL ${this.state.score}`;
        this.btnModalAction.textContent = "NEXT CASE \u2192";
      } else if (screen === "gameover") {
        const grade = this.state.score >= 3800 ? "S" : this.state.score >= 3100 ? "A" : "B";
        this.modalTag.textContent = "ALL 5 OPTICS CALIBRATED";
        this.modalTitle.textContent = `LAB COMPLETE \xB7 GRADE ${grade}`;
        this.modalInsight.textContent = "You successfully calibrated myopia, hyperopia, scotopic night vision, chromatic color constancy, and full blind-spot predictive cortex sync.";
        this.modalStats.textContent = `FINAL SCORE ${this.state.score}  \xB7  BEST ${this.state.bestScore}`;
        this.btnModalAction.textContent = "REPLAY LAB";
      }
    }
    syncSliders() {
      this.slAperture.value = String(Math.round(this.state.controls.aperture * 100));
      this.slCurvature.value = String(Math.round(this.state.controls.curvature * 100));
      this.slConeR.value = String(Math.round(this.state.controls.coneR * 100));
      this.slConeG.value = String(Math.round(this.state.controls.coneG * 100));
      this.slConeB.value = String(Math.round(this.state.controls.coneB * 100));
    }
    syncReadouts() {
      const c = this.state.controls;
      const fStop = (16 - c.aperture * 14.6).toFixed(1);
      const diopter = ((c.curvature - 0.5) * 12).toFixed(1);
      this.valAperture.textContent = `f/${fStop}`;
      this.valCurvature.textContent = `${Number(diopter) >= 0 ? "+" : ""}${diopter} D`;
      this.valConeR.textContent = `${Math.round(c.coneR * 100)}%`;
      this.valConeG.textContent = `${Math.round(c.coneG * 100)}%`;
      this.valConeB.textContent = `${Math.round(c.coneB * 100)}%`;
    }
    updateLiveHud() {
      this.hudScore.textContent = `SCORE ${this.state.score}`;
      const cd = this.state.hazards.stabilizeCooldown;
      if (cd > 0.05) {
        this.btnStabilize.textContent = `COOLING ${cd.toFixed(1)}s`;
        this.btnStabilize.classList.add("cooling");
      } else {
        const urgent = Math.abs(this.state.hazards.driftOffset) > 0.05 || this.state.hazards.strain > 0.45 || this.state.hazards.flashBlindness > 0.15;
        this.btnStabilize.textContent = urgent ? "STABILIZE !" : "STABILIZE";
        this.btnStabilize.classList.remove("cooling");
        this.btnStabilize.classList.toggle("urgent", urgent);
      }
    }
    registerWindowHandle() {
      const app = this;
      window.game = {
        get state() {
          const s = app.state;
          return {
            screen: s.screen,
            score: s.score,
            lives: s.lives,
            caseIndex: s.caseIndex,
            syncPercent: s.metrics.syncPercent,
            player: {
              aperture: s.controls.aperture,
              curvature: s.controls.curvature,
              coneR: s.controls.coneR,
              coneG: s.controls.coneG,
              coneB: s.controls.coneB,
              strain: s.hazards.strain,
              driftOffset: s.hazards.driftOffset
            }
          };
        },
        sim(seconds) {
          const step = 1 / 60;
          let rem = Math.max(0, seconds);
          while (rem > 0) {
            const dt = Math.min(step, rem);
            stepSimulation(app.state, dt, app.simEvents);
            rem -= dt;
          }
          app.syncUiFromState();
          app.renderer.render(app.state);
        },
        pause() {
          app.paused = true;
        },
        resume() {
          app.paused = false;
          app.lastTs = performance.now();
        },
        startGame() {
          app.startGame();
        },
        selectCase(index) {
          loadCase(app.state, index);
          app.state.screen = "playing";
          app.syncUiFromState();
          app.renderer.render(app.state);
        },
        setControls(partial) {
          setControlValues(app.state, partial);
          app.syncSliders();
          app.syncReadouts();
          app.renderer.render(app.state);
        },
        stabilize() {
          triggerStabilize(app.state);
          app.syncReadouts();
          app.renderer.render(app.state);
        }
      };
    }
  };
  window.addEventListener("DOMContentLoaded", () => {
    new RetinalLabApp();
  });
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybS50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvLnRzIiwgIi4uL3NyYy9hdWRpby50cyIsICIuLi9zcmMvY2FzZXMudHMiLCAiLi4vc3JjL3NpbXVsYXRpb24udHMiLCAiLi4vc3JjL3JlbmRlcmVyLnRzIiwgIi4uL3NyYy9tYWluLnRzIl0sCiAgInNvdXJjZXNDb250ZW50IjogWyIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgUGxhdGZvcm0gc3RvcmFnZSwgYXV0by1zYXZlLCBhbmQgdG91Y2gtZ2FtZXBhZCBoZWxwZXJzIGZvclxuICogUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogV3JhcHMgYHdpbmRvdy5waWxsb3dmb3J0Py5zdG9yYWdlYCAod2l0aCBhIHNhZmUgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2sgZm9yXG4gKiBsb2NhbCBwbGF5dGVzdHMgYW5kIHN0YW5kYWxvbmUgcHJldmlld3MpIGFuZCBgd2luZG93LnBpbGxvd2ZvcnQ/LmdhbWVwYWRgXG4gKiBzbyBnYW1lcyBkbyBub3QgbmVlZCB0byByZS1pbXBsZW1lbnQgcGVyc2lzdGVuY2UgcGx1bWJpbmcgb3IgcmVhZCBTREsgYC5kLnRzYFxuICogZmlsZXMgb24gZXZlcnkgYnVpbGQuXG4gKi9cblxuLyoqIEEgdG91Y2gtZ2FtZXBhZCBidXR0b24gc3BlYyBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IHR5cGUgR2FtZXBhZEJ1dHRvbiA9IHRydWUgfCBzdHJpbmcgfCB7bGFiZWw6IHN0cmluZzsga2V5OiBzdHJpbmd9O1xuXG4vKiogVG91Y2gtZ2FtZXBhZCBjb250cm9sIGxheW91dCBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBHYW1lcGFkQ29udHJvbHMge1xuICBkcGFkPzogdHJ1ZSB8ICdhcnJvd3MnIHwgJ3dhc2QnO1xuICBhPzogR2FtZXBhZEJ1dHRvbjtcbiAgYj86IEdhbWVwYWRCdXR0b247XG4gIHg/OiBHYW1lcGFkQnV0dG9uO1xuICB5PzogR2FtZXBhZEJ1dHRvbjtcbiAgbG9vaz86IChkeDogbnVtYmVyLCBkeTogbnVtYmVyKSA9PiB2b2lkO1xuICB6b29tPzogdHJ1ZTtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHJlZ2lzdGVyQXV0b1NhdmUoKSwgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvc3RvcmFnZS5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXV0b1NhdmVPcHRpb25zIHtcbiAgLyoqIFBlcmlvZGljIHNhdmUgaW50ZXJ2YWwgaW4gbXMgKGRlZmF1bHQgMTAwMDAsIG1pbiAxMDAwOyAwIGRpc2FibGVzKS4gKi9cbiAgaW50ZXJ2YWxNcz86IG51bWJlcjtcbiAgLyoqIFdoZW4gc2V0LCBwZXJzaXN0cyB0aGUgY2FsbGJhY2sncyByZXR1cm4gdmFsdWUgdW5kZXIgdGhpcyBzaW5nbGUga2V5LiAqL1xuICBrZXk/OiBzdHJpbmc7XG59XG5cbi8qKiBDYWxsYmFjayBwYXNzZWQgdG8gcmVnaXN0ZXJBdXRvU2F2ZSgpLiAqL1xuZXhwb3J0IHR5cGUgQXV0b1NhdmVDYWxsYmFjayA9IChcbiAgcmVhc29uOiBzdHJpbmcsXG4pID0+XG4gIHwgUmVjb3JkPHN0cmluZywgdW5rbm93bj5cbiAgfCB1bmtub3duXG4gIHwgdm9pZFxuICB8IFByb21pc2U8UmVjb3JkPHN0cmluZywgdW5rbm93bj4gfCB1bmtub3duIHwgdm9pZD47XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0U3RvcmFnZSB7XG4gIGdldDxUID0gdW5rbm93bj4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZT86IFQpOiBQcm9taXNlPFQgfCBudWxsPjtcbiAgc2V0PFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD47XG4gIGRlbGV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD47XG4gIG9uQXV0b1NhdmUoY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssIG9wdGlvbnM/OiBBdXRvU2F2ZU9wdGlvbnMpOiAoKSA9PiB2b2lkO1xufVxuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydEdsb2JhbCB7XG4gIHN0b3JhZ2U/OiBQaWxsb3dmb3J0U3RvcmFnZTtcbiAgZ2FtZXBhZD86IHtcbiAgICBzZXRDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQ7XG4gIH07XG59XG5cbi8qKlxuICogTWF4IHRpbWUgKG1zKSB0byB3YWl0IGZvciB0aGUgcGFyZW50LWZyYW1lIHN0b3JhZ2UgYnJpZGdlIGJlZm9yZSBmYWxsaW5nIGJhY2tcbiAqIHRvIGBsb2NhbFN0b3JhZ2VgLiBQcmV2ZW50cyAxNXMgZnJlZXplcyB3aGVuIGEgZ2FtZSBpcyBlbWJlZGRlZCBpbiBhbiBpZnJhbWVcbiAqIHdpdGhvdXQgUGlsbG93Zm9ydCdzIHN0b3JhZ2UgaG9zdCAoZS5nLiBaaXBsaW5lIFN4UyBvciBDcm93ZFBpeCkuXG4gKi9cbmNvbnN0IEhPU1RfU1RPUkFHRV9USU1FT1VUX01TID0gMjAwMDtcblxuLyoqIFN0b3JhZ2UgaW5zdGFuY2VzIHRoYXQgdGltZWQgb3V0IHdpdGggbm8gaG9zdCByZXNwb25kZXIgKGNpcmN1aXQgYnJlYWtlcikuICovXG5jb25zdCB0aW1lZE91dFN0b3JhZ2VzID0gbmV3IFdlYWtTZXQ8UGlsbG93Zm9ydFN0b3JhZ2U+KCk7XG5cbmZ1bmN0aW9uIGdldFBpbGxvd2ZvcnQoKTogUGlsbG93Zm9ydEdsb2JhbCB8IHVuZGVmaW5lZCB7XG4gIHJldHVybiAoZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9KS5waWxsb3dmb3J0O1xufVxuXG5mdW5jdGlvbiBjYWxsSG9zdFN0b3JhZ2U8VD4oXG4gIHN0b3JhZ2U6IFBpbGxvd2ZvcnRTdG9yYWdlLFxuICBmbjogKCkgPT4gUHJvbWlzZTxUPixcbik6IFByb21pc2U8VD4ge1xuICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gUHJvbWlzZS5yZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICB9XG4gIHJldHVybiBuZXcgUHJvbWlzZTxUPigocmVzb2x2ZSwgcmVqZWN0KSA9PiB7XG4gICAgbGV0IHNldHRsZWQgPSBmYWxzZTtcbiAgICBjb25zdCB0aW1lciA9IHNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgaWYgKHNldHRsZWQpIHJldHVybjtcbiAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgdGltZWRPdXRTdG9yYWdlcy5hZGQoc3RvcmFnZSk7XG4gICAgICBjb25zb2xlLndhcm4oXG4gICAgICAgICdbd2ViLWtpdF0gaG9zdCBzdG9yYWdlIHRpbWVkIG91dDsgZmFsbGluZyBiYWNrIHRvIGxvY2FsU3RvcmFnZSBmb3IgdGhpcyBzZXNzaW9uLicsXG4gICAgICApO1xuICAgICAgcmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgICB9LCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyk7XG5cbiAgICBQcm9taXNlLnJlc29sdmUoKVxuICAgICAgLnRoZW4oZm4pXG4gICAgICAudGhlbihcbiAgICAgICAgKHZhbHVlKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVzb2x2ZSh2YWx1ZSk7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgICAoZXJyKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVqZWN0KGVycik7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgKTtcbiAgfSk7XG59XG5cbmZ1bmN0aW9uIHJlYWRMb2NhbFN0b3JhZ2U8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFQge1xuICB0cnkge1xuICAgIGNvbnN0IHJhdyA9IGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5nZXRJdGVtKGtleSk7XG4gICAgaWYgKHJhdyA9PT0gbnVsbCB8fCByYXcgPT09IHVuZGVmaW5lZCkgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgICByZXR1cm4gSlNPTi5wYXJzZShyYXcpIGFzIFQ7XG4gIH0gY2F0Y2gge1xuICAgIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gIH1cbn1cblxuZnVuY3Rpb24gd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5OiBzdHJpbmcsIHZhbHVlOiB1bmtub3duKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgaWYgKHZhbHVlID09PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGNvbnN0IHNlcmlhbGl6ZWQgPSBKU09OLnN0cmluZ2lmeSh2YWx1ZSk7XG4gICAgaWYgKHNlcmlhbGl6ZWQgIT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnNldEl0ZW0oa2V5LCBzZXJpYWxpemVkKTtcbiAgICB9XG4gIH0gY2F0Y2gge1xuICAgIC8vIE9wYXF1ZSBibG9iOiBpZnJhbWVzIGFuZCBxdW90YSBlcnJvcnMgdGhyb3c7IGlnbm9yZSBzYWZlbHkuXG4gIH1cbn1cblxuLyoqXG4gKiBSZWFkcyBwZXJzaXN0ZWQgSlNPTiBmb3IgYGtleWAsIGZhbGxpbmcgYmFjayB0byBgbG9jYWxTdG9yYWdlYCBhbmQgdGhlblxuICogYGRlZmF1bHRWYWx1ZWAgd2hlbiBtaXNzaW5nIG9yIHVucmVhZGFibGUuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBsb2FkU3RhdGU8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZ2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IHZhbHVlID0gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+XG4gICAgICAgIHN0b3JhZ2UuZ2V0PFQ+KGtleSwgZGVmYXVsdFZhbHVlKSxcbiAgICAgICk7XG4gICAgICByZXR1cm4gdmFsdWUgPT09IG51bGwgfHwgdmFsdWUgPT09IHVuZGVmaW5lZCA/IGRlZmF1bHRWYWx1ZSA6IHZhbHVlO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgcmV0dXJuIHJlYWRMb2NhbFN0b3JhZ2Uoa2V5LCBkZWZhdWx0VmFsdWUpO1xufVxuXG4vKipcbiAqIFBlcnNpc3RzIEpTT04tc2VyaWFsaXphYmxlIGB2YWx1ZWAgdW5kZXIgYGtleWAgdmlhIHBsYXRmb3JtIHN0b3JhZ2UsIGZhbGxpbmdcbiAqIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAuIE5ldmVyIHRocm93cyBvbiBzdG9yYWdlIHVuYXZhaWxhYmlsaXR5LlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gc2F2ZVN0YXRlPFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uc2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIHJldHVybiBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5zZXQoa2V5LCB2YWx1ZSkpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5LCB2YWx1ZSk7XG4gIHJldHVybiB2YWx1ZTtcbn1cblxuLyoqIERlbGV0ZXMgYGtleWAgZnJvbSBwbGF0Zm9ybSBzdG9yYWdlIChvciBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjaykuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gZGVsZXRlU3RhdGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmRlbGV0ZSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5kZWxldGUoa2V5KSk7XG4gICAgICByZXR1cm47XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB0cnkge1xuICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpbiBvcGFxdWUgaWZyYW1lcy5cbiAgfVxufVxuXG5mdW5jdGlvbiBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiB2b2lkIHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIHdyaXRlTG9jYWxTdG9yYWdlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBmb3IgKGNvbnN0IFtrLCB2XSBvZiBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KSkge1xuICAgICAgaWYgKHYgIT09IHVuZGVmaW5lZCkgd3JpdGVMb2NhbFN0b3JhZ2Uoaywgdik7XG4gICAgfVxuICB9XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogUHJvbWlzZTx2b2lkPiB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICBhd2FpdCBzYXZlU3RhdGUob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPilcbiAgICAgICAgLmZpbHRlcigoWywgdl0pID0+IHYgIT09IHVuZGVmaW5lZClcbiAgICAgICAgLm1hcCgoW2ssIHZdKSA9PiBzYXZlU3RhdGUoaywgdikpLFxuICAgICk7XG4gIH1cbn1cblxuLyoqXG4gKiBSZWdpc3RlcnMgYW4gYXV0by1zYXZlIGNhbGxiYWNrIHVzaW5nIGBwaWxsb3dmb3J0LnN0b3JhZ2Uub25BdXRvU2F2ZWAgd2hlblxuICogYXZhaWxhYmxlLCBvciBmYWxscyBiYWNrIHRvIGB2aXNpYmlsaXR5Y2hhbmdlYCwgYHBhZ2VoaWRlYCwgYW5kIGEgcGVyaW9kaWNcbiAqIHRpbWVyIHdyaXRpbmcgdGhyb3VnaCBgc2F2ZVN0YXRlYC4gUmV0dXJucyBgdW5zdWJzY3JpYmUoKWAuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiByZWdpc3RlckF1dG9TYXZlKFxuICBjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjayxcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zID0ge30sXG4pOiAoKSA9PiB2b2lkIHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/Lm9uQXV0b1NhdmUgJiYgIXRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIHN0b3JhZ2Uub25BdXRvU2F2ZShhc3luYyAocmVhc29uKSA9PiB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgICAgIHJldHVybiB1bmRlZmluZWQ7XG4gICAgICB9XG4gICAgICAvLyBNaXJyb3IgdG8gbG9jYWxTdG9yYWdlIChjYXVnaHQgbm8tb3AgaW4gcmVhbCBQaWxsb3dmb3J0IGdhbWUgaWZyYW1lcylcbiAgICAgIC8vIHNvIGhvc3RsZXNzIGlmcmFtZXMgc3RpbGwgcGVyc2lzdCBpZiBubyBlYXJsaWVyIHJlYWQgdGltZWQgb3V0LCB3aGlsZVxuICAgICAgLy8gcmV0dXJuaW5nIGBkYXRhYCBwcmVzZXJ2ZXMgc3RvcmFnZS5qcydzIHNldEJhdGNoICsgZmx1c2hJbW1lZGlhdGUuXG4gICAgICBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKGRhdGEsIG9wdGlvbnMpO1xuICAgICAgcmV0dXJuIGRhdGE7XG4gICAgfSwgb3B0aW9ucyk7XG4gIH1cblxuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgY29uc3QgcnVuID0gYXN5bmMgKHJlYXNvbjogc3RyaW5nKSA9PiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgIH0gY2F0Y2ggKGVycm9yKSB7XG4gICAgICBjb25zb2xlLmVycm9yKCdbd2ViLWtpdF0gYXV0by1zYXZlOicsIGVycm9yKTtcbiAgICB9XG4gIH07XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IGxpc3RlbmVyT3B0cyA9IHtzaWduYWw6IGFib3J0LnNpZ25hbH07XG4gIGNvbnN0IGRvYyA9IChnbG9iYWxUaGlzIGFzIHtkb2N1bWVudD86IERvY3VtZW50fSkuZG9jdW1lbnQ7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGRvYz8uYWRkRXZlbnRMaXN0ZW5lcihcbiAgICAndmlzaWJpbGl0eWNoYW5nZScsXG4gICAgKCkgPT4ge1xuICAgICAgaWYgKGRvYz8udmlzaWJpbGl0eVN0YXRlID09PSAnaGlkZGVuJykgdm9pZCBydW4oJ3Zpc2liaWxpdHljaGFuZ2UnKTtcbiAgICB9LFxuICAgIGxpc3RlbmVyT3B0cyxcbiAgKTtcbiAgd2luPy5hZGRFdmVudExpc3RlbmVyKCdwYWdlaGlkZScsICgpID0+IHZvaWQgcnVuKCdwYWdlaGlkZScpLCBsaXN0ZW5lck9wdHMpO1xuXG4gIGNvbnN0IHJhd0ludGVydmFsID0gb3B0aW9ucy5pbnRlcnZhbE1zID8/IDEwMDAwO1xuICBsZXQgdGltZXI6IFJldHVyblR5cGU8dHlwZW9mIHNldEludGVydmFsPiB8IG51bGwgPSBudWxsO1xuICBpZiAoTnVtYmVyLmlzRmluaXRlKHJhd0ludGVydmFsKSAmJiByYXdJbnRlcnZhbCA+IDApIHtcbiAgICBjb25zdCBjbGFtcGVkTXMgPSBNYXRoLm1heCgxMDAwLCByYXdJbnRlcnZhbCk7XG4gICAgdGltZXIgPSBzZXRJbnRlcnZhbCgoKSA9PiB2b2lkIHJ1bignaW50ZXJ2YWwnKSwgY2xhbXBlZE1zKTtcbiAgfVxuXG4gIHJldHVybiAoKSA9PiB7XG4gICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgIGFib3J0LmFib3J0KCk7XG4gICAgaWYgKHRpbWVyICE9PSBudWxsKSBjbGVhckludGVydmFsKHRpbWVyKTtcbiAgfTtcbn1cblxuLyoqXG4gKiBTaG93cyBvciB1cGRhdGVzIHRvdWNoIGNvbnRyb2xzIG9uIHBob25lcywgb3IgaGlkZXMgdGhlbSB3aGVuIGBudWxsYC5cbiAqIFNhZmUgbm8tb3Agd2hlbiB0aGUgdG91Y2gtZ2FtZXBhZCBzY3JpcHQgaXMgbm90IGxvYWRlZC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHNldFRvdWNoQ29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICAoXG4gICAgICBnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH1cbiAgICApLnBpbGxvd2ZvcnQ/LmdhbWVwYWQ/LnNldENvbnRyb2xzKGNvbnRyb2xzKTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGlmIHRvdWNoLWdhbWVwYWQgaG9zdCBzY3JpcHQgaXMgdW5hdmFpbGFibGUuXG4gIH1cbn1cbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgRW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBwbHVtYmluZyBmb3IgUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogSGFuZGxlcyBmaXJzdC1nZXN0dXJlIEF1ZGlvQ29udGV4dCB1bmxvY2ssIGlmcmFtZS1zYWZlIGBmZXRjaChzdHJpbmcpYCBhdWRpb1xuICogbG9hZGluZywgbG9vcGluZyBCR00gd2l0aCBjcm9zc2ZhZGUvc3RvcCwgcmF0ZS1saW1pdGVkIG9uZS1zaG90IFNGWCwgdm9sdW1lXG4gKiBidXNlcywgYW5kIG9wdGlvbmFsIG11dGUgcGVyc2lzdGVuY2UuIENvbnRhaW5zIG5vIHByZXNldCBzb3VuZHM7IGV4cG9zZXNcbiAqIGBjb250ZXh0YCBhbmQgYHNmeEdhaW5gL2BiZ21HYWluYCBzbyBnYW1lcyB3aXRoIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzIGNhblxuICogY29ubmVjdCBpbnRvIHRoZSBzYW1lIHVubG9ja2VkLCBtdXRlLWF3YXJlIGJ1cy5cbiAqL1xuXG5pbXBvcnQge2xvYWRTdGF0ZSwgc2F2ZVN0YXRlfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcblxuLyoqIE9wdGlvbnMgZm9yIGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvT3B0aW9ucyB7XG4gIC8qKiBJbml0aWFsIEJHTSBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC41LiAqL1xuICBiZ21Wb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIFNGWCBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC44LiAqL1xuICBzZnhWb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIG11dGUgc3RhdGUgKG92ZXJyaWRkZW4gaWYgYG11dGVTdG9yYWdlS2V5YCBoYXMgYSBzYXZlZCB2YWx1ZSkuICovXG4gIG11dGVkPzogYm9vbGVhbjtcbiAgLyoqIFdoZW4gc2V0LCBsb2FkcyBhbmQgcGVyc2lzdHMgdGhlIG11dGUgYm9vbGVhbiB1bmRlciB0aGlzIHN0b3JhZ2Uga2V5LiAqL1xuICBtdXRlU3RvcmFnZUtleT86IHN0cmluZztcbiAgLyoqIERlZmF1bHQgbWluaW11bSBtcyBiZXR3ZWVuIGlkZW50aWNhbCBTRlggcGxheXMuIERlZmF1bHQgNDAuICovXG4gIGRlZmF1bHRTZnhNaW5HYXBNcz86IG51bWJlcjtcbiAgLyoqIFRlc3QgaG9vayBmb3Igc3VwcGx5aW5nIGEgZmFrZSBBdWRpb0NvbnRleHQuICovXG4gIGNyZWF0ZUNvbnRleHQ/OiAoKSA9PiBBdWRpb0NvbnRleHQ7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHRoZSBtb25vdG9uaWMgY2xvY2sgKG1zKS4gRGVmYXVsdHMgdG8gYHBlcmZvcm1hbmNlLm5vd2AuICovXG4gIG5vdz86ICgpID0+IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlCZ20oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQmdtUGxheU9wdGlvbnMge1xuICBsb29wPzogYm9vbGVhbjtcbiAgLyoqIFBlci10cmFjayBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIE9wdGlvbmFsIGZhZGUtaW4vb3V0IGR1cmF0aW9uIGluIG1zLiBEZWZhdWx0IDAuICovXG4gIGZhZGVNcz86IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlTZngoKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgU2Z4UGxheU9wdGlvbnMge1xuICAvKiogUGVyLXBsYXkgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBCYXNlIHBsYXliYWNrIHJhdGUuIERlZmF1bHQgMS4gKi9cbiAgcmF0ZT86IG51bWJlcjtcbiAgLyoqIFJhbmRvbSBcdTAwQjEgcGxheWJhY2sgcmF0ZSBzcHJlYWQgKGUuZy4gMC4wOCBcdTIxOTIgW3JhdGUtMC4wOCwgcmF0ZSswLjA4XSkuICovXG4gIGppdHRlcj86IG51bWJlcjtcbiAgLyoqIE1pbmltdW0gbXMgYmV0d2VlbiBwbGF5cyBvZiB0aGUgc2FtZSBrZXkuIERlZmF1bHRzIHRvIGBkZWZhdWx0U2Z4TWluR2FwTXNgLiAqL1xuICBtaW5HYXBNcz86IG51bWJlcjtcbn1cblxuLyoqIEhhbmRsZSByZXR1cm5lZCBieSBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb01hbmFnZXIge1xuICAvKiogVW5sb2NrZWQgQXVkaW9Db250ZXh0IChudWxsIGJlZm9yZSBmaXJzdCB1bmxvY2sgb3Igd2hlbiB1bnN1cHBvcnRlZCkuICovXG4gIHJlYWRvbmx5IGNvbnRleHQ6IEF1ZGlvQ29udGV4dCB8IG51bGw7XG4gIC8qKiBCR00gZ2FpbiBidXMgZm9yIGN1c3RvbSByb3V0aW5nLiAqL1xuICByZWFkb25seSBiZ21HYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBTRlggZ2FpbiBidXMgZm9yIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzLiAqL1xuICByZWFkb25seSBzZnhHYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBMYXppbHkgY3JlYXRlcyBhbmQgcmVzdW1lcyB0aGUgQXVkaW9Db250ZXh0OyBzYWZlIHRvIGNhbGwgcmVwZWF0ZWRseS4gKi9cbiAgdW5sb2NrKCk6IFByb21pc2U8dm9pZD47XG4gIC8qKiBQcmVsb2FkcyBuYW1lZCBhdWRpbyBVUkxzIGluIHBhcmFsbGVsOyBuZXZlciByZWplY3RzIG9uIG1pc3NpbmcgZmlsZXMuICovXG4gIGxvYWQoXG4gICAgdHJhY2tzOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmcgfCBVUkw+LFxuICApOiBQcm9taXNlPHtsb2FkZWQ6IHN0cmluZ1tdOyBmYWlsZWQ6IHN0cmluZ1tdfT47XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGxvb3BpbmcgQkdNLiAqL1xuICBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBCZ21QbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhY3RpdmUgQkdNICh3aXRoIG9wdGlvbmFsIGZhZGUtb3V0IGluIG1zKS4gKi9cbiAgc3RvcEJnbShmYWRlTXM/OiBudW1iZXIpOiB2b2lkO1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBhIG9uZS1zaG90IFNGWC4gKi9cbiAgcGxheVNmeChrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogU2Z4UGxheU9wdGlvbnMpOiB2b2lkO1xuICBzZXRNdXRlZChtdXRlZDogYm9vbGVhbik6IHZvaWQ7XG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbjtcbiAgaXNNdXRlZCgpOiBib29sZWFuO1xuICBzZXRCZ21Wb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICBzZXRTZnhWb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICAvKiogU3RvcHMgYXVkaW8sIHJlbW92ZXMgZ2VzdHVyZSBsaXN0ZW5lcnMsIGFuZCBjbG9zZXMgdGhlIEF1ZGlvQ29udGV4dC4gKi9cbiAgZGlzcG9zZSgpOiB2b2lkO1xufVxuXG5mdW5jdGlvbiBjbGFtcDAxKHY6IG51bWJlcik6IG51bWJlciB7XG4gIHJldHVybiBOdW1iZXIuaXNGaW5pdGUodikgPyBNYXRoLm1pbigxLCBNYXRoLm1heCgwLCB2KSkgOiAwO1xufVxuXG5hc3luYyBmdW5jdGlvbiByZWFkU2F2ZWRNdXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTxib29sZWFuIHwgbnVsbD4ge1xuICBjb25zdCB2YWwgPSBhd2FpdCBsb2FkU3RhdGU8Ym9vbGVhbiB8IG51bGw+KGtleSwgbnVsbCk7XG4gIHJldHVybiB0eXBlb2YgdmFsID09PSAnYm9vbGVhbicgPyB2YWwgOiBudWxsO1xufVxuXG5mdW5jdGlvbiB3cml0ZVNhdmVkTXV0ZShrZXk6IHN0cmluZywgbXV0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgdm9pZCBzYXZlU3RhdGUoa2V5LCBtdXRlZCk7XG59XG5cbi8qKiBDcmVhdGVzIGFuIGVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gbWFuYWdlciB3aXRoIGF1dG9tYXRpYyBnZXN0dXJlIHVubG9jay4gKi9cbmV4cG9ydCBmdW5jdGlvbiBjcmVhdGVBdWRpbyhvcHRpb25zOiBBdWRpb09wdGlvbnMgPSB7fSk6IEF1ZGlvTWFuYWdlciB7XG4gIGxldCBiZ21Wb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuYmdtVm9sdW1lID8/IDAuNSk7XG4gIGxldCBzZnhWb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuc2Z4Vm9sdW1lID8/IDAuOCk7XG4gIGxldCBtdXRlZCA9IEJvb2xlYW4ob3B0aW9ucy5tdXRlZCA/PyBmYWxzZSk7XG4gIGNvbnN0IG11dGVTdG9yYWdlS2V5ID0gb3B0aW9ucy5tdXRlU3RvcmFnZUtleTtcbiAgY29uc3QgZGVmYXVsdFNmeE1pbkdhcE1zID0gTWF0aC5tYXgoMCwgb3B0aW9ucy5kZWZhdWx0U2Z4TWluR2FwTXMgPz8gNDApO1xuICBjb25zdCBub3cgPSBvcHRpb25zLm5vdyA/PyAoKCkgPT4gcGVyZm9ybWFuY2Uubm93KCkpO1xuXG4gIGxldCBjdHg6IEF1ZGlvQ29udGV4dCB8IG51bGwgPSBudWxsO1xuICBsZXQgbWFzdGVyR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBzZnhHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgbGV0IG11dGVFeHBsaWNpdGx5U2V0ID0gZmFsc2U7XG5cbiAgY29uc3QgcmF3Qnl0ZXMgPSBuZXcgTWFwPHN0cmluZywgQXJyYXlCdWZmZXI+KCk7XG4gIGNvbnN0IGRlY29kZWQgPSBuZXcgTWFwPHN0cmluZywgQXVkaW9CdWZmZXI+KCk7XG4gIGNvbnN0IHBlbmRpbmdMb2FkcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPHZvaWQ+PigpO1xuICBjb25zdCByZWdpc3RlcmVkS2V5cyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICBjb25zdCBwZW5kaW5nRGVjb2RlcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4+KCk7XG4gIGNvbnN0IGxhc3RTZnhBdCA9IG5ldyBNYXA8c3RyaW5nLCBudW1iZXI+KCk7XG5cbiAgbGV0IGN1cnJlbnRCZ206IHtcbiAgICBrZXk6IHN0cmluZztcbiAgICBzb3VyY2U6IEF1ZGlvQnVmZmVyU291cmNlTm9kZTtcbiAgICBnYWluOiBHYWluTm9kZTtcbiAgfSB8IG51bGwgPSBudWxsO1xuICBsZXQgcGVuZGluZ0JnbToge2tleTogc3RyaW5nOyBvcHRzOiBCZ21QbGF5T3B0aW9uc30gfCBudWxsID0gbnVsbDtcbiAgbGV0IGxvYWRpbmdCZ21LZXk6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2VuZXJhdGlvbiA9IDA7XG5cbiAgaWYgKG11dGVTdG9yYWdlS2V5KSB7XG4gICAgdm9pZCByZWFkU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5KS50aGVuKChzYXZlZCkgPT4ge1xuICAgICAgaWYgKCFkaXNwb3NlZCAmJiAhbXV0ZUV4cGxpY2l0bHlTZXQgJiYgc2F2ZWQgIT09IG51bGwpIHtcbiAgICAgICAgbXV0ZWQgPSBzYXZlZDtcbiAgICAgICAgc3luY0dhaW5zKCk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBzeW5jR2FpbnMoKTogdm9pZCB7XG4gICAgaWYgKG1hc3RlckdhaW4pIG1hc3RlckdhaW4uZ2Fpbi52YWx1ZSA9IG11dGVkID8gMCA6IDE7XG4gICAgaWYgKGJnbUdhaW4pIGJnbUdhaW4uZ2Fpbi52YWx1ZSA9IGJnbVZvbHVtZTtcbiAgICBpZiAoc2Z4R2Fpbikgc2Z4R2Fpbi5nYWluLnZhbHVlID0gc2Z4Vm9sdW1lO1xuICB9XG5cbiAgZnVuY3Rpb24gZW5zdXJlQ29udGV4dCgpOiBBdWRpb0NvbnRleHQgfCBudWxsIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGlmIChjdHgpIHJldHVybiBjdHg7XG4gICAgY29uc3QgY3RvciA9XG4gICAgICBvcHRpb25zLmNyZWF0ZUNvbnRleHQgPz9cbiAgICAgICgoKSA9PiB7XG4gICAgICAgIGNvbnN0IEF1ZGlvQ3R4ID1cbiAgICAgICAgICBnbG9iYWxUaGlzLkF1ZGlvQ29udGV4dCA/P1xuICAgICAgICAgIChnbG9iYWxUaGlzIGFzIHt3ZWJraXRBdWRpb0NvbnRleHQ/OiB0eXBlb2YgQXVkaW9Db250ZXh0fSlcbiAgICAgICAgICAgIC53ZWJraXRBdWRpb0NvbnRleHQ7XG4gICAgICAgIGlmICghQXVkaW9DdHgpIHRocm93IG5ldyBFcnJvcignQXVkaW9Db250ZXh0IHVuYXZhaWxhYmxlJyk7XG4gICAgICAgIHJldHVybiBuZXcgQXVkaW9DdHgoKTtcbiAgICAgIH0pO1xuICAgIHRyeSB7XG4gICAgICBjdHggPSBjdG9yKCk7XG4gICAgICBtYXN0ZXJHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgc2Z4R2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBzZnhHYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBtYXN0ZXJHYWluLmNvbm5lY3QoY3R4LmRlc3RpbmF0aW9uKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9IGNhdGNoIHtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiBmZXRjaEJ5dGVzKHVybDogc3RyaW5nIHwgVVJMKTogUHJvbWlzZTxBcnJheUJ1ZmZlciB8IG51bGw+IHtcbiAgICB0cnkge1xuICAgICAgLy8gUGxhaW4gc3RyaW5nIGZldGNoKCkgd29ya3MgaW5zaWRlIHRoZSBibG9iOiBwcmV2aWV3IGlmcmFtZSBicmlkZ2UuXG4gICAgICBjb25zdCByZXMgPSBhd2FpdCBmZXRjaChTdHJpbmcodXJsKSk7XG4gICAgICBpZiAoIXJlcy5vaykgcmV0dXJuIG51bGw7XG4gICAgICByZXR1cm4gYXdhaXQgcmVzLmFycmF5QnVmZmVyKCk7XG4gICAgfSBjYXRjaCB7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiByZXNvbHZlQnVmZmVyKGtleU9yVXJsOiBzdHJpbmcpOiBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgY29uc3QgY2FjaGVkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChjYWNoZWQpIHJldHVybiBjYWNoZWQ7XG4gICAgY29uc3QgaW5mbGlnaHQgPSBwZW5kaW5nRGVjb2Rlcy5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChpbmZsaWdodCkgcmV0dXJuIGluZmxpZ2h0O1xuXG4gICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICB0cnkge1xuICAgICAgICBjb25zdCBwZW5kaW5nTG9hZCA9IHBlbmRpbmdMb2Fkcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAocGVuZGluZ0xvYWQpIHtcbiAgICAgICAgICBhd2FpdCBwZW5kaW5nTG9hZDtcbiAgICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGFmdGVyTG9hZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoYWZ0ZXJMb2FkKSByZXR1cm4gYWZ0ZXJMb2FkO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm4gbnVsbDtcbiAgICAgICAgbGV0IGJ5dGVzID0gcmF3Qnl0ZXMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKCFieXRlcykge1xuICAgICAgICAgIGlmIChyZWdpc3RlcmVkS2V5cy5oYXMoa2V5T3JVcmwpKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBmZXRjaGVkID0gYXdhaXQgZmV0Y2hCeXRlcyhrZXlPclVybCk7XG4gICAgICAgICAgaWYgKCFmZXRjaGVkIHx8IGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBieXRlcyA9IGZldGNoZWQ7XG4gICAgICAgIH1cbiAgICAgICAgLy8gU2xpY2Ugc28gZGVjb2RlQXVkaW9EYXRhIGRldGFjaGluZyB0aGUgYnVmZmVyIGRvZXMgbm90IGNvcnJ1cHQgY2FjaGUuXG4gICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGF1ZGlvQ3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIGRlY29kZWQuc2V0KGtleU9yVXJsLCBidWYpO1xuICAgICAgICByZXR1cm4gYnVmO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIHJldHVybiBudWxsO1xuICAgICAgfSBmaW5hbGx5IHtcbiAgICAgICAgcGVuZGluZ0RlY29kZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgIH1cbiAgICB9KSgpO1xuICAgIHBlbmRpbmdEZWNvZGVzLnNldChrZXlPclVybCwgdGFzayk7XG4gICAgcmV0dXJuIHRhc2s7XG4gIH1cblxuICBmdW5jdGlvbiBzdG9wQmdtKGZhZGVNcyA9IDApOiB2b2lkIHtcbiAgICBiZ21HZW5lcmF0aW9uKys7XG4gICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgaWYgKCFjdXJyZW50QmdtKSByZXR1cm47XG4gICAgY29uc3QgYWN0aXZlID0gY3VycmVudEJnbTtcbiAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICB0cnkge1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgY3R4ICYmIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5jYW5jZWxTY2hlZHVsZWRWYWx1ZXM/Lih0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKGFjdGl2ZS5nYWluLmdhaW4udmFsdWUsIHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCgpO1xuICAgICAgfVxuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gU291cmNlIG1heSBhbHJlYWR5IGhhdmUgZW5kZWQuXG4gICAgfVxuICB9XG5cbiAgZnVuY3Rpb24gc3RhcnRCZ21Ob3coa2V5OiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zLCBnZW46IG51bWJlcik6IHZvaWQge1xuICAgIGxvYWRpbmdCZ21LZXkgPSBrZXk7XG4gICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleSkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICBpZiAoZ2VuID09PSBiZ21HZW5lcmF0aW9uICYmIGxvYWRpbmdCZ21LZXkgPT09IGtleSkge1xuICAgICAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICAgIH1cbiAgICAgIGlmIChkaXNwb3NlZCB8fCBnZW4gIT09IGJnbUdlbmVyYXRpb24gfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFiZ21HYWluKSB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmIChjdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICAgIHBlbmRpbmdCZ20gPSB7a2V5LCBvcHRzfTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBjb25zdCB0YXJnZXRWb2wgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgIHNvdXJjZS5sb29wID0gb3B0cy5sb29wID8/IHRydWU7XG4gICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChiZ21HYWluKTtcbiAgICAgIGNvbnN0IGZhZGVNcyA9IE1hdGgubWF4KDAsIG9wdHMuZmFkZU1zID8/IDApO1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKDAsIHQpO1xuICAgICAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUodGFyZ2V0Vm9sLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSB0YXJnZXRWb2w7XG4gICAgICB9XG4gICAgICBzb3VyY2Uub25lbmRlZCA9ICgpID0+IHtcbiAgICAgICAgaWYgKGN1cnJlbnRCZ20/LnNvdXJjZSA9PT0gc291cmNlKSB7XG4gICAgICAgICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgICAgIH1cbiAgICAgIH07XG4gICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIGN1cnJlbnRCZ20gPSB7a2V5LCBzb3VyY2UsIGdhaW59O1xuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucyA9IHt9KTogdm9pZCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgaWYgKGN1cnJlbnRCZ20/LmtleSA9PT0ga2V5T3JVcmwgfHwgbG9hZGluZ0JnbUtleSA9PT0ga2V5T3JVcmwpIHJldHVybjtcbiAgICBzdG9wQmdtKG9wdHMuZmFkZU1zID8/IDApO1xuICAgIGNvbnN0IGdlbiA9ICsrYmdtR2VuZXJhdGlvbjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgcGVuZGluZ0JnbSA9IHtrZXk6IGtleU9yVXJsLCBvcHRzfTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgc3RhcnRCZ21Ob3coa2V5T3JVcmwsIG9wdHMsIGdlbik7XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiB1bmxvY2soKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuO1xuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGF3YWl0IGF1ZGlvQ3R4LnJlc3VtZSgpO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAncnVubmluZycpIHtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBpZiAocGVuZGluZ0JnbSAmJiAhZGlzcG9zZWQpIHtcbiAgICAgICAgY29uc3Qge2tleSwgb3B0c30gPSBwZW5kaW5nQmdtO1xuICAgICAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICAgICAgc3RhcnRCZ21Ob3coa2V5LCBvcHRzLCBiZ21HZW5lcmF0aW9uKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgaWYgKHdpbj8uYWRkRXZlbnRMaXN0ZW5lcikge1xuICAgIGNvbnN0IG9uR2VzdHVyZSA9ICgpID0+IHtcbiAgICAgIHZvaWQgdW5sb2NrKCk7XG4gICAgfTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgfVxuXG4gIHJldHVybiB7XG4gICAgZ2V0IGNvbnRleHQoKSB7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0sXG4gICAgZ2V0IGJnbUdhaW4oKSB7XG4gICAgICByZXR1cm4gYmdtR2FpbjtcbiAgICB9LFxuICAgIGdldCBzZnhHYWluKCkge1xuICAgICAgcmV0dXJuIHNmeEdhaW47XG4gICAgfSxcbiAgICB1bmxvY2ssXG4gICAgYXN5bmMgbG9hZCh0cmFja3MpIHtcbiAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIHtsb2FkZWQ6IFtdLCBmYWlsZWQ6IE9iamVjdC5rZXlzKHRyYWNrcyl9O1xuICAgICAgY29uc3QgbG9hZGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgY29uc3QgZmFpbGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICAgIE9iamVjdC5lbnRyaWVzKHRyYWNrcykubWFwKChba2V5LCB1cmxdKSA9PiB7XG4gICAgICAgICAgcmVnaXN0ZXJlZEtleXMuYWRkKGtleSk7XG4gICAgICAgICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICAgICAgICBjb25zdCBieXRlcyA9IGF3YWl0IGZldGNoQnl0ZXModXJsKTtcbiAgICAgICAgICAgIGlmICghYnl0ZXMgfHwgZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgaWYgKGN0eCkge1xuICAgICAgICAgICAgICB0cnkge1xuICAgICAgICAgICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGN0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICAgICAgICAgIGlmIChkaXNwb3NlZCkge1xuICAgICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgZGVjb2RlZC5zZXQoa2V5LCBidWYpO1xuICAgICAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9IGNhdGNoIHtcbiAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICAgICAgcmF3Qnl0ZXMuc2V0KGtleSwgYnl0ZXMpO1xuICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICB9KSgpO1xuICAgICAgICAgIGNvbnN0IHRyYWNrZWQgPSB0YXNrLmZpbmFsbHkoKCkgPT4ge1xuICAgICAgICAgICAgaWYgKHBlbmRpbmdMb2Fkcy5nZXQoa2V5KSA9PT0gdHJhY2tlZCkge1xuICAgICAgICAgICAgICBwZW5kaW5nTG9hZHMuZGVsZXRlKGtleSk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfSk7XG4gICAgICAgICAgcGVuZGluZ0xvYWRzLnNldChrZXksIHRyYWNrZWQpO1xuICAgICAgICAgIHJldHVybiB0cmFja2VkO1xuICAgICAgICB9KSxcbiAgICAgICk7XG4gICAgICByZXR1cm4ge2xvYWRlZCwgZmFpbGVkfTtcbiAgICB9LFxuICAgIHBsYXlCZ20sXG4gICAgc3RvcEJnbSxcbiAgICBwbGF5U2Z4KGtleU9yVXJsLCBvcHRzID0ge30pIHtcbiAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCkgcmV0dXJuO1xuICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJyB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgY29uc3QgbWluR2FwID0gb3B0cy5taW5HYXBNcyA/PyBkZWZhdWx0U2Z4TWluR2FwTXM7XG4gICAgICBjb25zdCB0ID0gbm93KCk7XG4gICAgICBjb25zdCBwcmV2ID0gbGFzdFNmeEF0LmdldChrZXlPclVybCk7XG4gICAgICBpZiAobWluR2FwID4gMCAmJiBwcmV2ICE9PSB1bmRlZmluZWQgJiYgdCAtIHByZXYgPCBtaW5HYXApIHJldHVybjtcbiAgICAgIGxhc3RTZnhBdC5zZXQoa2V5T3JVcmwsIHQpO1xuXG4gICAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5T3JVcmwpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQgfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICAgIGNvbnN0IGJhc2VSYXRlID0gb3B0cy5yYXRlID8/IDE7XG4gICAgICAgIGNvbnN0IGppdHRlciA9IG9wdHMuaml0dGVyID8/IDA7XG4gICAgICAgIGlmIChzb3VyY2UucGxheWJhY2tSYXRlKSB7XG4gICAgICAgICAgc291cmNlLnBsYXliYWNrUmF0ZS52YWx1ZSA9XG4gICAgICAgICAgICBqaXR0ZXIgPiAwXG4gICAgICAgICAgICAgID8gTWF0aC5tYXgoMC4yNSwgYmFzZVJhdGUgKyAoTWF0aC5yYW5kb20oKSAqIDIgLSAxKSAqIGppdHRlcilcbiAgICAgICAgICAgICAgOiBiYXNlUmF0ZTtcbiAgICAgICAgfVxuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgICAgZ2Fpbi5jb25uZWN0KHNmeEdhaW4pO1xuICAgICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIH0pO1xuICAgIH0sXG4gICAgc2V0TXV0ZWQobmV4dCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSBCb29sZWFuKG5leHQpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgfSxcbiAgICB0b2dnbGVNdXRlKCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSAhbXV0ZWQ7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICAgIHJldHVybiBtdXRlZDtcbiAgICB9LFxuICAgIGlzTXV0ZWQ6ICgpID0+IG11dGVkLFxuICAgIHNldEJnbVZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIGJnbVZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgc2V0U2Z4Vm9sdW1lKHZvbHVtZSkge1xuICAgICAgc2Z4Vm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBkaXNwb3NlKCkge1xuICAgICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgICAgc3RvcEJnbSgpO1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGNvbnN0IHRvQ2xvc2UgPSBjdHg7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgbWFzdGVyR2FpbiA9IG51bGw7XG4gICAgICBiZ21HYWluID0gbnVsbDtcbiAgICAgIHNmeEdhaW4gPSBudWxsO1xuICAgICAgdm9pZCB0b0Nsb3NlPy5jbG9zZT8uKCkuY2F0Y2goKCkgPT4ge30pO1xuICAgIH0sXG4gIH07XG59XG4iLCAiaW1wb3J0IHsgY3JlYXRlQXVkaW8sIHR5cGUgQXVkaW9NYW5hZ2VyIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpbyc7XG5cbmNvbnN0IFNGWF9QQVRIUyA9IHtcbiAgYmdtOiAnYXNzZXRzL2F1ZGlvL2xhYl9iZ20ubXAzJyxcbiAgZGlhbFRpY2s6ICdhc3NldHMvYXVkaW8vZGlhbF90aWNrLndhdicsXG4gIHN0YWJpbGl6ZTogJ2Fzc2V0cy9hdWRpby9zdGFiaWxpemUud2F2JyxcbiAgZm9jdXNMb2NrOiAnYXNzZXRzL2F1ZGlvL2ZvY3VzX2xvY2sud2F2JyxcbiAgZmxhc2hXYXJuOiAnYXNzZXRzL2F1ZGlvL2ZsYXNoX3dhcm4ud2F2JyxcbiAgZmxhc2hTcGlrZTogJ2Fzc2V0cy9hdWRpby9mbGFzaF9zcGlrZS53YXYnLFxuICBjYXNlQ29tcGxldGU6ICdhc3NldHMvYXVkaW8vY2FzZV9jb21wbGV0ZS53YXYnLFxuICB1aUNsaWNrOiAnYXNzZXRzL2F1ZGlvL3VpX2NsaWNrLndhdicsXG59IGFzIGNvbnN0O1xuXG5leHBvcnQgY2xhc3MgTGFiQXVkaW8ge1xuICBwcml2YXRlIG1hbmFnZXI6IEF1ZGlvTWFuYWdlcjtcbiAgcHJpdmF0ZSBsb2FkZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBiZ21TdGFydGVkID0gZmFsc2U7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgdGhpcy5tYW5hZ2VyID0gY3JlYXRlQXVkaW8oe1xuICAgICAgYmdtVm9sdW1lOiAwLjM0LFxuICAgICAgc2Z4Vm9sdW1lOiAwLjY1LFxuICAgICAgbXV0ZVN0b3JhZ2VLZXk6ICdyZXRpbmFsX2lsbHVzaW9uX2xhYl9tdXRlZCcsXG4gICAgICBkZWZhdWx0U2Z4TWluR2FwTXM6IDQ1LFxuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIGFzeW5jIHVubG9ja0FuZFN0YXJ0KCk6IFByb21pc2U8dm9pZD4ge1xuICAgIHRoaXMubWFuYWdlci51bmxvY2soKTtcbiAgICBpZiAoIXRoaXMubG9hZGVkKSB7XG4gICAgICB0aGlzLmxvYWRlZCA9IHRydWU7XG4gICAgICBhd2FpdCB0aGlzLm1hbmFnZXIubG9hZChTRlhfUEFUSFMpO1xuICAgIH1cbiAgICBpZiAoIXRoaXMuYmdtU3RhcnRlZCkge1xuICAgICAgdGhpcy5iZ21TdGFydGVkID0gdHJ1ZTtcbiAgICAgIHRoaXMubWFuYWdlci5wbGF5QmdtKCdiZ20nLCB7IGxvb3A6IHRydWUsIHZvbHVtZTogMC4zNCwgZmFkZU1zOiA2MDAgfSk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHBsYXlEaWFsVGljayhwaXRjaE5vcm0gPSAwLjUpOiB2b2lkIHtcbiAgICBjb25zdCByYXRlID0gMC44NSArIHBpdGNoTm9ybSAqIDAuMzU7XG4gICAgdGhpcy5tYW5hZ2VyLnBsYXlTZngoJ2RpYWxUaWNrJywgeyB2b2x1bWU6IDAuMzIsIHJhdGUsIG1pbkdhcE1zOiA1NSB9KTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5U3RhYmlsaXplKCk6IHZvaWQge1xuICAgIHRoaXMubWFuYWdlci5wbGF5U2Z4KCdzdGFiaWxpemUnLCB7IHZvbHVtZTogMC42OCwgbWluR2FwTXM6IDEyMCB9KTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5Rm9jdXNMb2NrKCk6IHZvaWQge1xuICAgIHRoaXMubWFuYWdlci5wbGF5U2Z4KCdmb2N1c0xvY2snLCB7IHZvbHVtZTogMC41NSwgbWluR2FwTXM6IDE4MCB9KTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5Rmxhc2hXYXJuKCk6IHZvaWQge1xuICAgIHRoaXMubWFuYWdlci5wbGF5U2Z4KCdmbGFzaFdhcm4nLCB7IHZvbHVtZTogMC41OCwgbWluR2FwTXM6IDMwMCB9KTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5Rmxhc2hTcGlrZSgpOiB2b2lkIHtcbiAgICB0aGlzLm1hbmFnZXIucGxheVNmeCgnZmxhc2hTcGlrZScsIHsgdm9sdW1lOiAwLjY1LCBtaW5HYXBNczogMzAwIH0pO1xuICB9XG5cbiAgcHVibGljIHBsYXlDYXNlQ29tcGxldGUoKTogdm9pZCB7XG4gICAgdGhpcy5tYW5hZ2VyLnBsYXlTZngoJ2Nhc2VDb21wbGV0ZScsIHsgdm9sdW1lOiAwLjcyLCBtaW5HYXBNczogMjUwIH0pO1xuICB9XG5cbiAgcHVibGljIHBsYXlVaUNsaWNrKCk6IHZvaWQge1xuICAgIHRoaXMubWFuYWdlci5wbGF5U2Z4KCd1aUNsaWNrJywgeyB2b2x1bWU6IDAuNDUsIG1pbkdhcE1zOiA2MCB9KTtcbiAgfVxuXG4gIHB1YmxpYyB0b2dnbGVNdXRlKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiB0aGlzLm1hbmFnZXIudG9nZ2xlTXV0ZSgpO1xuICB9XG5cbiAgcHVibGljIGlzTXV0ZWQoKTogYm9vbGVhbiB7XG4gICAgcmV0dXJuIHRoaXMubWFuYWdlci5pc011dGVkKCk7XG4gIH1cbn1cbiIsICJpbXBvcnQgeyBDYXNlQ29uZmlnIH0gZnJvbSAnLi90eXBlcyc7XG5cbmV4cG9ydCBjb25zdCBDQUxJQlJBVElPTl9DQVNFUzogQ2FzZUNvbmZpZ1tdID0gW1xuICB7XG4gICAgaWQ6IDEsXG4gICAgY29kZTogJ0NBU0UgMDEnLFxuICAgIHRpdGxlOiAnTXlvcGlhIFx1MjAxNCBOZWFyc2lnaHRlZG5lc3MnLFxuICAgIHN1YnRpdGxlOiAnRm9jYWwgQ29udmVyZ2VuY2UgQ29ycmVjdGlvbicsXG4gICAgYnJpZWY6ICdFbG9uZ2F0ZWQgZXllOiByYXlzIGZvY3VzIGluIGZyb250IG9mIHJldGluYS4gRmxhdHRlbiBMRU5TIENVUlZBVFVSRSBvbnRvIHRoZSBmb3ZlYS4nLFxuICAgIGluc2lnaHQ6ICdJbiBteW9waWEsIHRoZSBleWViYWxsIGlzIHNsaWdodGx5IHRvbyBsb25nIG9yIHRoZSBjb3JuZWEgdG9vIHN0ZWVwLCBmb2N1c2luZyBsaWdodCBpbiBmcm9udCBvZiB0aGUgcmV0aW5hLiBGbGF0dGVuaW5nIHRoZSBvcHRpY2FsIGN1cnZhdHVyZSBzaGlmdHMgdGhlIGZvY2FsIHBvaW50IGJhY2sgb250byBwaG90b3JlY2VwdG9ycy4nLFxuICAgIHNjZW5lOiAnbXlvcGlhX3JpbmdzJyxcbiAgICBleWVBbmF0b215T2Zmc2V0OiAwLjI0LFxuICAgIGFtYmllbnRMaWdodDogMC44NSxcbiAgICBhbWJpZW50VGludDogeyByOiAxLjAsIGc6IDEuMCwgYjogMS4wIH0sXG4gICAgdGFyZ2V0OiB7XG4gICAgICBhcGVydHVyZTogMC41MixcbiAgICAgIGN1cnZhdHVyZTogMC4yNixcbiAgICAgIGNvbmVSOiAwLjU1LFxuICAgICAgY29uZUc6IDAuNTUsXG4gICAgICBjb25lQjogMC41NSxcbiAgICB9LFxuICAgIGluaXRpYWw6IHtcbiAgICAgIGFwZXJ0dXJlOiAwLjYyLFxuICAgICAgY3VydmF0dXJlOiAwLjcyLFxuICAgICAgY29uZVI6IDAuNTUsXG4gICAgICBjb25lRzogMC41NSxcbiAgICAgIGNvbmVCOiAwLjU1LFxuICAgIH0sXG4gICAgd2VpZ2h0czogeyBmb2N1czogMC42NSwgZXhwb3N1cmU6IDAuMiwgY29sb3I6IDAuMTUgfSxcbiAgICBoYXphcmRzOiB7XG4gICAgICBkcmlmdFJhdGU6IDAuMDExLFxuICAgICAgc3RyYWluUmF0ZTogMC4zMixcbiAgICAgIGZsYXNoRW5hYmxlZDogZmFsc2UsXG4gICAgICBmbGFzaEludGVydmFsOiAyMCxcbiAgICB9LFxuICB9LFxuICB7XG4gICAgaWQ6IDIsXG4gICAgY29kZTogJ0NBU0UgMDInLFxuICAgIHRpdGxlOiAnSHlwZXJvcGlhIFx1MjAxNCBGYXJzaWdodGVkbmVzcycsXG4gICAgc3VidGl0bGU6ICdQb3NpdGl2ZSBEaW9wdGVyIENvbXBlbnNhdGlvbicsXG4gICAgYnJpZWY6ICdTaG9ydGVuZWQgZXllOiByYXlzIGZvY3VzIGJlaGluZCByZXRpbmEuIFN0ZWVwZW4gTEVOUyBDVVJWQVRVUkUgYW5kIGJhbGFuY2UgSVJJUy4nLFxuICAgIGluc2lnaHQ6ICdJbiBoeXBlcm9waWEsIGluY29taW5nIHJheXMgd291bGQgbWVldCBiZWhpbmQgdGhlIHJldGluYS4gU3RlZXBlbmluZyB0aGUgY3J5c3RhbGxpbmUgbGVucyAoYWNjb21tb2RhdGlvbikgaW5jcmVhc2VzIHJlZnJhY3RpdmUgcG93ZXIgdG8gYnJpbmcgdGhlIGZvY2FsIHBsYW5lIGZvcndhcmQuJyxcbiAgICBzY2VuZTogJ2h5cGVyb3BpYV92ZXJuaWVyJyxcbiAgICBleWVBbmF0b215T2Zmc2V0OiAtMC4yNSxcbiAgICBhbWJpZW50TGlnaHQ6IDAuNzgsXG4gICAgYW1iaWVudFRpbnQ6IHsgcjogMS4wLCBnOiAwLjk4LCBiOiAwLjk2IH0sXG4gICAgdGFyZ2V0OiB7XG4gICAgICBhcGVydHVyZTogMC41NixcbiAgICAgIGN1cnZhdHVyZTogMC43NSxcbiAgICAgIGNvbmVSOiAwLjU2LFxuICAgICAgY29uZUc6IDAuNTYsXG4gICAgICBjb25lQjogMC41NixcbiAgICB9LFxuICAgIGluaXRpYWw6IHtcbiAgICAgIGFwZXJ0dXJlOiAwLjM1LFxuICAgICAgY3VydmF0dXJlOiAwLjI4LFxuICAgICAgY29uZVI6IDAuNTYsXG4gICAgICBjb25lRzogMC41NixcbiAgICAgIGNvbmVCOiAwLjU2LFxuICAgIH0sXG4gICAgd2VpZ2h0czogeyBmb2N1czogMC42NSwgZXhwb3N1cmU6IDAuMiwgY29sb3I6IDAuMTUgfSxcbiAgICBoYXphcmRzOiB7XG4gICAgICBkcmlmdFJhdGU6IDAuMDE1LFxuICAgICAgc3RyYWluUmF0ZTogMC40MixcbiAgICAgIGZsYXNoRW5hYmxlZDogZmFsc2UsXG4gICAgICBmbGFzaEludGVydmFsOiAxOCxcbiAgICB9LFxuICB9LFxuICB7XG4gICAgaWQ6IDMsXG4gICAgY29kZTogJ0NBU0UgMDMnLFxuICAgIHRpdGxlOiAnU2NvdG9waWMgTmlnaHQgVmlzaW9uJyxcbiAgICBzdWJ0aXRsZTogJ0xvdy1MaWdodCBSb2QgJiBJcmlzIEFkYXB0YXRpb24nLFxuICAgIGJyaWVmOiAnRGltIGxhYjogb3BlbiBJUklTIHdpZGUsIGhvbGQgZm9jdXMsIGJvb3N0IEcvQiBjb25lcyBmb3Igcm9kcy4gV2F0Y2ggZm9yIGZsYXNoIHNwaWtlcyEnLFxuICAgIGluc2lnaHQ6ICdJbiBsb3cgbGlnaHQsIHlvdXIgcHVwaWwgZGlsYXRlcyB3aWRlIGFuZCB2aXNpb24gc2hpZnRzIGZyb20gcmVkLXNlbnNpdGl2ZSBjb25lcyB0byBibHVlLWdyZWVuLXNlbnNpdGl2ZSByb2RzICh0aGUgUHVya2luamUgc2hpZnQpXHUyMDE0bWFraW5nIGV5ZXMgdnVsbmVyYWJsZSB0byBzdWRkZW4gYnJpZ2h0IGZsYXNoZXMuJyxcbiAgICBzY2VuZTogJ25pZ2h0X21vdGgnLFxuICAgIGV5ZUFuYXRvbXlPZmZzZXQ6IDAuMDgsXG4gICAgYW1iaWVudExpZ2h0OiAwLjI4LFxuICAgIGFtYmllbnRUaW50OiB7IHI6IDAuNjUsIGc6IDAuODgsIGI6IDEuMDUgfSxcbiAgICB0YXJnZXQ6IHtcbiAgICAgIGFwZXJ0dXJlOiAwLjg4LFxuICAgICAgY3VydmF0dXJlOiAwLjQyLFxuICAgICAgY29uZVI6IDAuMjgsXG4gICAgICBjb25lRzogMC43NCxcbiAgICAgIGNvbmVCOiAwLjg2LFxuICAgIH0sXG4gICAgaW5pdGlhbDoge1xuICAgICAgYXBlcnR1cmU6IDAuMzIsXG4gICAgICBjdXJ2YXR1cmU6IDAuNjIsXG4gICAgICBjb25lUjogMC42MixcbiAgICAgIGNvbmVHOiAwLjQ1LFxuICAgICAgY29uZUI6IDAuMzgsXG4gICAgfSxcbiAgICB3ZWlnaHRzOiB7IGZvY3VzOiAwLjM1LCBleHBvc3VyZTogMC4zNSwgY29sb3I6IDAuMyB9LFxuICAgIGhhemFyZHM6IHtcbiAgICAgIGRyaWZ0UmF0ZTogMC4wMTQsXG4gICAgICBzdHJhaW5SYXRlOiAwLjQ1LFxuICAgICAgZmxhc2hFbmFibGVkOiB0cnVlLFxuICAgICAgZmxhc2hJbnRlcnZhbDogMTEuNSxcbiAgICB9LFxuICB9LFxuICB7XG4gICAgaWQ6IDQsXG4gICAgY29kZTogJ0NBU0UgMDQnLFxuICAgIHRpdGxlOiAnQ29sb3ItQ29uc3RhbmN5IElsbHVzaW9uJyxcbiAgICBzdWJ0aXRsZTogJ0Nocm9tYXRpYyBBZGFwdGF0aW9uICYgV2hpdGUgQmFsYW5jZScsXG4gICAgYnJpZWY6ICdUaW50ZWQgbGlnaHQgd2FycHMgY29sb3I6IGJhbGFuY2UgUiwgRywgQiBDT05FIEZJTFRFUlMgdW50aWwgdGhlIGNlbnRlciB0dXJucyB3aGl0ZS4nLFxuICAgIGluc2lnaHQ6ICdDb2xvciBjb25zdGFuY3kgbGV0cyB5b3VyIGJyYWluIGRpc2NvdW50IHRpbnRlZCBhbWJpZW50IGxpZ2h0aW5nIGJ5IGFkYXB0aW5nIEwgKHJlZCksIE0gKGdyZWVuKSwgYW5kIFMgKGJsdWUpIGNvbmUgZ2FpbnNcdTIwMTRzbyB3aGl0ZSBwYXBlciBzdGlsbCBsb29rcyB3aGl0ZSB1bmRlciB3YXJtIGxhbXBsaWdodC4nLFxuICAgIHNjZW5lOiAnY29sb3JfbW9uZHJpYW4nLFxuICAgIGV5ZUFuYXRvbXlPZmZzZXQ6IC0wLjEsXG4gICAgYW1iaWVudExpZ2h0OiAwLjg4LFxuICAgIGFtYmllbnRUaW50OiB7IHI6IDEuNDgsIGc6IDAuNjgsIGI6IDEuMjUgfSxcbiAgICB0YXJnZXQ6IHtcbiAgICAgIGFwZXJ0dXJlOiAwLjUsXG4gICAgICBjdXJ2YXR1cmU6IDAuNixcbiAgICAgIGNvbmVSOiAwLjMyLFxuICAgICAgY29uZUc6IDAuODQsXG4gICAgICBjb25lQjogMC40NCxcbiAgICB9LFxuICAgIGluaXRpYWw6IHtcbiAgICAgIGFwZXJ0dXJlOiAwLjUyLFxuICAgICAgY3VydmF0dXJlOiAwLjQ0LFxuICAgICAgY29uZVI6IDAuNzUsXG4gICAgICBjb25lRzogMC40MixcbiAgICAgIGNvbmVCOiAwLjcyLFxuICAgIH0sXG4gICAgd2VpZ2h0czogeyBmb2N1czogMC4zLCBleHBvc3VyZTogMC4xNSwgY29sb3I6IDAuNTUgfSxcbiAgICBoYXphcmRzOiB7XG4gICAgICBkcmlmdFJhdGU6IDAuMDE2LFxuICAgICAgc3RyYWluUmF0ZTogMC41OCxcbiAgICAgIGZsYXNoRW5hYmxlZDogZmFsc2UsXG4gICAgICBmbGFzaEludGVydmFsOiAxNSxcbiAgICB9LFxuICB9LFxuICB7XG4gICAgaWQ6IDUsXG4gICAgY29kZTogJ0NBU0UgMDUnLFxuICAgIHRpdGxlOiAnQmxpbmQtU3BvdCBDb3J0ZXggU3luYycsXG4gICAgc3VidGl0bGU6ICdGdWxsIE9wdGljYWwgJiBOZXVyYWwgUmVjb25zdHJ1Y3Rpb24nLFxuICAgIGJyaWVmOiAnTWFzdGVyIHN5bmM6IGFsaWduIGZvY3VzLCBpcmlzLCBhbmQgUkdCIGNvbmVzIHVuZGVyIGRyaWZ0ICYgZmxhc2hlcyB0byBmaWxsIGJsaW5kIHNwb3QuJyxcbiAgICBpbnNpZ2h0OiAnV2hlcmUgdGhlIG9wdGljIG5lcnZlIGV4aXRzIHRoZSByZXRpbmEsIHRoZXJlIGFyZSB6ZXJvIHBob3RvcmVjZXB0b3JzXHUyMDE0YSBsaXRlcmFsIGJsaW5kIHNwb3QuIE9uY2Ugb3B0aWNzIGFuZCBjb25lIGdhaW5zIHN0YWJpbGl6ZSwgeW91ciB2aXN1YWwgY29ydGV4IHNlYW1sZXNzbHkgaW52ZW50cyB0aGUgbWlzc2luZyBnZW9tZXRyeS4nLFxuICAgIHNjZW5lOiAnY29ydGV4X21hbmRhbGEnLFxuICAgIGV5ZUFuYXRvbXlPZmZzZXQ6IDAuMTgsXG4gICAgYW1iaWVudExpZ2h0OiAwLjQ0LFxuICAgIGFtYmllbnRUaW50OiB7IHI6IDAuNzIsIGc6IDEuMjIsIGI6IDEuMzUgfSxcbiAgICB0YXJnZXQ6IHtcbiAgICAgIGFwZXJ0dXJlOiAwLjc2LFxuICAgICAgY3VydmF0dXJlOiAwLjMyLFxuICAgICAgY29uZVI6IDAuODIsXG4gICAgICBjb25lRzogMC40NixcbiAgICAgIGNvbmVCOiAwLjM4LFxuICAgIH0sXG4gICAgaW5pdGlhbDoge1xuICAgICAgYXBlcnR1cmU6IDAuMzQsXG4gICAgICBjdXJ2YXR1cmU6IDAuNzIsXG4gICAgICBjb25lUjogMC4zOCxcbiAgICAgIGNvbmVHOiAwLjc4LFxuICAgICAgY29uZUI6IDAuOCxcbiAgICB9LFxuICAgIHdlaWdodHM6IHsgZm9jdXM6IDAuMzgsIGV4cG9zdXJlOiAwLjI0LCBjb2xvcjogMC4zOCB9LFxuICAgIGhhemFyZHM6IHtcbiAgICAgIGRyaWZ0UmF0ZTogMC4wMixcbiAgICAgIHN0cmFpblJhdGU6IDAuNjIsXG4gICAgICBmbGFzaEVuYWJsZWQ6IHRydWUsXG4gICAgICBmbGFzaEludGVydmFsOiAxMC41LFxuICAgIH0sXG4gIH0sXG5dO1xuIiwgImltcG9ydCB7IENBTElCUkFUSU9OX0NBU0VTIH0gZnJvbSAnLi9jYXNlcyc7XG5pbXBvcnQge1xuICBDYXNlQ29uZmlnLFxuICBPcHRpY3NDb250cm9scyxcbiAgT3B0aWNzTWV0cmljcyxcbiAgU2ltdWxhdGlvblN0YXRlLFxufSBmcm9tICcuL3R5cGVzJztcblxuZXhwb3J0IGNvbnN0IExPQ0tfVEhSRVNIT0xEID0gOTA7XG5leHBvcnQgY29uc3QgTE9DS19EVVJBVElPTiA9IDEuNTtcblxuZXhwb3J0IGludGVyZmFjZSBTaW11bGF0aW9uRXZlbnRzIHtcbiAgb25GbGFzaFdhcm4/OiAoKSA9PiB2b2lkO1xuICBvbkZsYXNoU3Bpa2U/OiAoKSA9PiB2b2lkO1xuICBvbkZvY3VzTG9ja1RpY2s/OiAoKSA9PiB2b2lkO1xuICBvbkNhc2VDb21wbGV0ZT86IChjYXNlSW5kZXg6IG51bWJlciwgYm9udXM6IG51bWJlcikgPT4gdm9pZDtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGNsYW1wKHY6IG51bWJlciwgbWluOiBudW1iZXIsIG1heDogbnVtYmVyKTogbnVtYmVyIHtcbiAgcmV0dXJuIE1hdGgubWF4KG1pbiwgTWF0aC5taW4obWF4LCB2KSk7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBjcmVhdGVJbml0aWFsU3RhdGUoYmVzdFNjb3JlID0gMCk6IFNpbXVsYXRpb25TdGF0ZSB7XG4gIGNvbnN0IGZpcnN0ID0gQ0FMSUJSQVRJT05fQ0FTRVNbMF07XG4gIGNvbnN0IHN0YXRlOiBTaW11bGF0aW9uU3RhdGUgPSB7XG4gICAgc2NyZWVuOiAndGl0bGUnLFxuICAgIGNhc2VJbmRleDogMCxcbiAgICBzY29yZTogMCxcbiAgICBiZXN0U2NvcmUsXG4gICAgY2FzZUVsYXBzZWQ6IDAsXG4gICAgdGltZTogMCxcbiAgICBjb250cm9sczogeyAuLi5maXJzdC5pbml0aWFsIH0sXG4gICAgbWV0cmljczoge1xuICAgICAgZm9jYWxFcnJvcjogMCxcbiAgICAgIGJsdXJBbW91bnQ6IDAsXG4gICAgICByZXRpbmFsRXhwb3N1cmU6IDEsXG4gICAgICBmb2N1c1Njb3JlOiAwLFxuICAgICAgZXhwb3N1cmVTY29yZTogMCxcbiAgICAgIGNvbG9yU2NvcmU6IDAsXG4gICAgICBzeW5jUGVyY2VudDogMCxcbiAgICAgIHBlcmNlaXZlZFJnYjogeyByOiAxLCBnOiAxLCBiOiAxIH0sXG4gICAgICByb2RCb29zdDogMCxcbiAgICAgIGJsaW5kU3BvdEZpbGw6IDAsXG4gICAgfSxcbiAgICBoYXphcmRzOiB7XG4gICAgICBkcmlmdE9mZnNldDogMCxcbiAgICAgIGRyaWZ0RGlyOiAxLFxuICAgICAgc3RyYWluOiAwLjEyLFxuICAgICAgZmxpY2tlckludGVuc2l0eTogMCxcbiAgICAgIGZsYXNoVGltZXI6IGZpcnN0LmhhemFyZHMuZmxhc2hJbnRlcnZhbCxcbiAgICAgIGZsYXNoV2FybmluZzogMCxcbiAgICAgIGZsYXNoQmxpbmRuZXNzOiAwLFxuICAgICAgc3RhYmlsaXplQ29vbGRvd246IDAsXG4gICAgICBzdGFiaWxpemVQdWxzZTogMCxcbiAgICB9LFxuICAgIGxvY2tQcm9ncmVzczogMCxcbiAgICBpc0xvY2tlZDogZmFsc2UsXG4gICAgbGFzdENhc2VCb251czogMCxcbiAgICBjb21wbGV0ZWRDYXNlczogMCxcbiAgICBsaXZlczogMyxcbiAgfTtcbiAgcmVjb21wdXRlTWV0cmljcyhzdGF0ZSk7XG4gIHJldHVybiBzdGF0ZTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGxvYWRDYXNlKHN0YXRlOiBTaW11bGF0aW9uU3RhdGUsIGluZGV4OiBudW1iZXIpOiB2b2lkIHtcbiAgY29uc3QgY2xhbXBlZElkeCA9IGNsYW1wKGluZGV4LCAwLCBDQUxJQlJBVElPTl9DQVNFUy5sZW5ndGggLSAxKTtcbiAgY29uc3QgY2ZnID0gQ0FMSUJSQVRJT05fQ0FTRVNbY2xhbXBlZElkeF07XG4gIHN0YXRlLmNhc2VJbmRleCA9IGNsYW1wZWRJZHg7XG4gIHN0YXRlLmNhc2VFbGFwc2VkID0gMDtcbiAgc3RhdGUuY29udHJvbHMgPSB7IC4uLmNmZy5pbml0aWFsIH07XG4gIHN0YXRlLmhhemFyZHMgPSB7XG4gICAgZHJpZnRPZmZzZXQ6IDAsXG4gICAgZHJpZnREaXI6IGNsYW1wZWRJZHggJSAyID09PSAwID8gMSA6IC0xLFxuICAgIHN0cmFpbjogMC4xLFxuICAgIGZsaWNrZXJJbnRlbnNpdHk6IDAsXG4gICAgZmxhc2hUaW1lcjogY2ZnLmhhemFyZHMuZmxhc2hJbnRlcnZhbCAqIDAuNzIsXG4gICAgZmxhc2hXYXJuaW5nOiAwLFxuICAgIGZsYXNoQmxpbmRuZXNzOiAwLFxuICAgIHN0YWJpbGl6ZUNvb2xkb3duOiAwLFxuICAgIHN0YWJpbGl6ZVB1bHNlOiAwLFxuICB9O1xuICBzdGF0ZS5sb2NrUHJvZ3Jlc3MgPSAwO1xuICBzdGF0ZS5pc0xvY2tlZCA9IGZhbHNlO1xuICBzdGF0ZS5sYXN0Q2FzZUJvbnVzID0gMDtcbiAgcmVjb21wdXRlTWV0cmljcyhzdGF0ZSk7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBnZXRBY3RpdmVDYXNlKHN0YXRlOiBTaW11bGF0aW9uU3RhdGUpOiBDYXNlQ29uZmlnIHtcbiAgcmV0dXJuIENBTElCUkFUSU9OX0NBU0VTW3N0YXRlLmNhc2VJbmRleF0gPz8gQ0FMSUJSQVRJT05fQ0FTRVNbMF07XG59XG5cbmV4cG9ydCBmdW5jdGlvbiByZWNvbXB1dGVNZXRyaWNzKHN0YXRlOiBTaW11bGF0aW9uU3RhdGUpOiB2b2lkIHtcbiAgY29uc3QgY2ZnID0gZ2V0QWN0aXZlQ2FzZShzdGF0ZSk7XG4gIGNvbnN0IGMgPSBzdGF0ZS5jb250cm9scztcbiAgY29uc3QgaCA9IHN0YXRlLmhhemFyZHM7XG5cbiAgLy8gRWZmZWN0aXZlIGN1cnZhdHVyZSBpbmNsdWRlcyBhY3RpdmUgQmx1cnJ5IERyaWZ0XG4gIGNvbnN0IGVmZmVjdGl2ZUN1cnZhdHVyZSA9IGNsYW1wKGMuY3VydmF0dXJlICsgaC5kcmlmdE9mZnNldCwgMCwgMSk7XG5cbiAgLy8gSWRlYWwgY3VydmF0dXJlIGNhbmNlbHMgZXllQW5hdG9teU9mZnNldDpcbiAgLy8gdGFyZ2V0LmN1cnZhdHVyZSBpcyBhbHJlYWR5IHNldCBhcm91bmQgMC41IC0gZXllQW5hdG9teU9mZnNldFxuICAvLyBOZWdhdGl2ZSBmb2NhbEVycm9yID0gY29udmVyZ2VzIGluIGZyb250IG9mIHJldGluYSAobXlvcGljKTsgcG9zaXRpdmUgPSBiZWhpbmQgcmV0aW5hIChoeXBlcm9waWMpXG4gIGNvbnN0IGZvY2FsRXJyb3IgPSAoY2ZnLnRhcmdldC5jdXJ2YXR1cmUgLSBlZmZlY3RpdmVDdXJ2YXR1cmUpICogMS45O1xuXG4gIC8vIFNtYWxsZXIgaXJpcyBhcGVydHVyZSBpbmNyZWFzZXMgZGVwdGggb2YgZmllbGQgKHJlZHVjZXMgYmx1ciBjaXJjbGUpLCB3aWRlIGFwZXJ0dXJlIGFtcGxpZmllcyBkZWZvY3VzIGJsdXJcbiAgY29uc3QgZG9mRmFjdG9yID0gMC40OCArIGMuYXBlcnR1cmUgKiAwLjkyO1xuICBjb25zdCBibHVyQW1vdW50ID0gY2xhbXAoTWF0aC5hYnMoZm9jYWxFcnJvcikgKiBkb2ZGYWN0b3IgKiAxLjQ1LCAwLCAxKTtcblxuICAvLyBGb2N1cyBzY29yZSAwLi4xIChnZW5lcm91cyBzd2VldCBzcG90IGFyb3VuZCBleGFjdCBmb2N1cylcbiAgY29uc3QgZm9jdXNFcnJOb3JtID0gTWF0aC5hYnMoZWZmZWN0aXZlQ3VydmF0dXJlIC0gY2ZnLnRhcmdldC5jdXJ2YXR1cmUpO1xuICBjb25zdCBmb2N1c1Njb3JlID0gY2xhbXAoMSAtIGZvY3VzRXJyTm9ybSAvIDAuMjQsIDAsIDEpO1xuXG4gIC8vIEV4cG9zdXJlICYgaXJpcyBsaWdodCBpbnRha2VcbiAgY29uc3QgYXBlcnR1cmVFcnIgPSBNYXRoLmFicyhjLmFwZXJ0dXJlIC0gY2ZnLnRhcmdldC5hcGVydHVyZSk7XG4gIGNvbnN0IGV4cG9zdXJlU2NvcmUgPSBjbGFtcCgxIC0gYXBlcnR1cmVFcnIgLyAwLjM0LCAwLCAxKTtcbiAgY29uc3QgaWRlYWxJbnRha2UgPSBjZmcuYW1iaWVudExpZ2h0ICogKDAuMjggKyBjZmcudGFyZ2V0LmFwZXJ0dXJlICogMS4wNSk7XG4gIGNvbnN0IGFjdHVhbEludGFrZSA9IGNmZy5hbWJpZW50TGlnaHQgKiAoMC4yOCArIGMuYXBlcnR1cmUgKiAxLjA1KTtcbiAgY29uc3QgcmV0aW5hbEV4cG9zdXJlID0gY2xhbXAoYWN0dWFsSW50YWtlIC8gTWF0aC5tYXgoMC4xNSwgaWRlYWxJbnRha2UpLCAwLjE1LCAyLjIpO1xuXG4gIC8vIENvbG9yIGNvbnN0YW5jeSAmIFJHQiBjb25lIGJhbGFuY2VcbiAgY29uc3QgZHIgPSBNYXRoLmFicyhjLmNvbmVSIC0gY2ZnLnRhcmdldC5jb25lUik7XG4gIGNvbnN0IGRnID0gTWF0aC5hYnMoYy5jb25lRyAtIGNmZy50YXJnZXQuY29uZUcpO1xuICBjb25zdCBkYiA9IE1hdGguYWJzKGMuY29uZUIgLSBjZmcudGFyZ2V0LmNvbmVCKTtcbiAgY29uc3QgYXZnQ29sb3JFcnIgPSAoZHIgKyBkZyArIGRiKSAvIDM7XG4gIGNvbnN0IGNvbG9yU2NvcmUgPSBjbGFtcCgxIC0gYXZnQ29sb3JFcnIgLyAwLjMyLCAwLCAxKTtcblxuICAvLyBQZXJjZWl2ZWQgUkdCIHJlbGF0aXZlIHRvIG5ldXRyYWwgd2hpdGUgd2hlbiBjb250cm9scyBtYXRjaCB0YXJnZXRcbiAgY29uc3QgcGVyY2VpdmVkUmdiID0ge1xuICAgIHI6IGNsYW1wKChjZmcuYW1iaWVudFRpbnQuciAqICgwLjI1ICsgYy5jb25lUiAqIDEuNSkpIC8gKGNmZy5hbWJpZW50VGludC5yICogKDAuMjUgKyBjZmcudGFyZ2V0LmNvbmVSICogMS41KSksIDAuMzUsIDEuOCksXG4gICAgZzogY2xhbXAoKGNmZy5hbWJpZW50VGludC5nICogKDAuMjUgKyBjLmNvbmVHICogMS41KSkgLyAoY2ZnLmFtYmllbnRUaW50LmcgKiAoMC4yNSArIGNmZy50YXJnZXQuY29uZUcgKiAxLjUpKSwgMC4zNSwgMS44KSxcbiAgICBiOiBjbGFtcCgoY2ZnLmFtYmllbnRUaW50LmIgKiAoMC4yNSArIGMuY29uZUIgKiAxLjUpKSAvIChjZmcuYW1iaWVudFRpbnQuYiAqICgwLjI1ICsgY2ZnLnRhcmdldC5jb25lQiAqIDEuNSkpLCAwLjM1LCAxLjgpLFxuICB9O1xuXG4gIC8vIFNjb3RvcGljIHJvZCBib29zdCBpbiBkaW0gc2NlbmVzIHdoZW4gYXBlcnR1cmUgaXMgb3BlbiBhbmQgQi9HIGNvbmVzIG91dHdlaWdoIFJcbiAgY29uc3QgZGltRmFjdG9yID0gY2xhbXAoKDAuNjUgLSBjZmcuYW1iaWVudExpZ2h0KSAvIDAuNDUsIDAsIDEpO1xuICBjb25zdCBwdXJraW5qZVJhdGlvID0gY2xhbXAoKGMuY29uZUIgKyBjLmNvbmVHIC0gYy5jb25lUiAqIDEuMSkgLyAxLjM1LCAwLCAxKTtcbiAgY29uc3Qgcm9kQm9vc3QgPSBkaW1GYWN0b3IgKiBjLmFwZXJ0dXJlICogcHVya2luamVSYXRpbztcblxuICAvLyBTdHJhaW4gJiBmbGFzaCBwZW5hbHRpZXNcbiAgY29uc3Qgc3RyYWluUGVuYWx0eSA9IE1hdGgubWF4KDAsIGguc3RyYWluIC0gMC41MikgKiAwLjQyO1xuICBjb25zdCBmbGFzaFBlbmFsdHkgPSBoLmZsYXNoQmxpbmRuZXNzICogMC41NTtcblxuICBjb25zdCB3ZWlnaHRlZCA9XG4gICAgZm9jdXNTY29yZSAqIGNmZy53ZWlnaHRzLmZvY3VzICtcbiAgICBleHBvc3VyZVNjb3JlICogY2ZnLndlaWdodHMuZXhwb3N1cmUgK1xuICAgIGNvbG9yU2NvcmUgKiBjZmcud2VpZ2h0cy5jb2xvcjtcblxuICBjb25zdCBzeW5jUGVyY2VudCA9IGNsYW1wKE1hdGgucm91bmQoKHdlaWdodGVkIC0gc3RyYWluUGVuYWx0eSAtIGZsYXNoUGVuYWx0eSkgKiAxMDApLCAwLCAxMDApO1xuICBjb25zdCBibGluZFNwb3RGaWxsID0gY2xhbXAoKHN5bmNQZXJjZW50IC0gMjIpIC8gNzIsIDAsIDEpO1xuXG4gIHN0YXRlLm1ldHJpY3MgPSB7XG4gICAgZm9jYWxFcnJvcixcbiAgICBibHVyQW1vdW50LFxuICAgIHJldGluYWxFeHBvc3VyZSxcbiAgICBmb2N1c1Njb3JlLFxuICAgIGV4cG9zdXJlU2NvcmUsXG4gICAgY29sb3JTY29yZSxcbiAgICBzeW5jUGVyY2VudCxcbiAgICBwZXJjZWl2ZWRSZ2IsXG4gICAgcm9kQm9vc3QsXG4gICAgYmxpbmRTcG90RmlsbCxcbiAgfTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIHRyaWdnZXJTdGFiaWxpemUoc3RhdGU6IFNpbXVsYXRpb25TdGF0ZSk6IGJvb2xlYW4ge1xuICBpZiAoc3RhdGUuaGF6YXJkcy5zdGFiaWxpemVDb29sZG93biA+IDAuMDEpIHJldHVybiBmYWxzZTtcbiAgc3RhdGUuaGF6YXJkcy5kcmlmdE9mZnNldCA9IDA7XG4gIHN0YXRlLmhhemFyZHMuc3RyYWluID0gTWF0aC5tYXgoMC4wNSwgc3RhdGUuaGF6YXJkcy5zdHJhaW4gLSAwLjUyKTtcbiAgc3RhdGUuaGF6YXJkcy5mbGFzaEJsaW5kbmVzcyA9IE1hdGgubWF4KDAsIHN0YXRlLmhhemFyZHMuZmxhc2hCbGluZG5lc3MgLSAwLjU1KTtcbiAgc3RhdGUuaGF6YXJkcy5zdGFiaWxpemVDb29sZG93biA9IDEuNjtcbiAgc3RhdGUuaGF6YXJkcy5zdGFiaWxpemVQdWxzZSA9IDEuMDtcbiAgcmVjb21wdXRlTWV0cmljcyhzdGF0ZSk7XG4gIHJldHVybiB0cnVlO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gc3RlcFNpbXVsYXRpb24oXG4gIHN0YXRlOiBTaW11bGF0aW9uU3RhdGUsXG4gIGR0OiBudW1iZXIsXG4gIGV2ZW50cz86IFNpbXVsYXRpb25FdmVudHNcbik6IHZvaWQge1xuICBjb25zdCBzYWZlRHQgPSBjbGFtcChkdCwgMCwgMC4xKTtcbiAgc3RhdGUudGltZSArPSBzYWZlRHQ7XG5cbiAgLy8gT24gdGl0bGUgc2NyZWVuLCBnZW50bHkgYW5pbWF0ZSB0aGUgbGl2aW5nIGV5ZSBpbiBkZW1vIG1vZGVcbiAgaWYgKHN0YXRlLnNjcmVlbiA9PT0gJ3RpdGxlJykge1xuICAgIGNvbnN0IHQgPSBzdGF0ZS50aW1lO1xuICAgIHN0YXRlLmNvbnRyb2xzLmN1cnZhdHVyZSA9IDAuNSArIE1hdGguc2luKHQgKiAwLjcpICogMC4yNDtcbiAgICBzdGF0ZS5jb250cm9scy5hcGVydHVyZSA9IDAuNTIgKyBNYXRoLmNvcyh0ICogMC41NSkgKiAwLjE4O1xuICAgIHN0YXRlLmNvbnRyb2xzLmNvbmVSID0gMC41NSArIE1hdGguc2luKHQgKiAwLjkpICogMC4xODtcbiAgICBzdGF0ZS5jb250cm9scy5jb25lRyA9IDAuNTUgKyBNYXRoLnNpbih0ICogMC45ICsgMi4xKSAqIDAuMTg7XG4gICAgc3RhdGUuY29udHJvbHMuY29uZUIgPSAwLjU1ICsgTWF0aC5zaW4odCAqIDAuOSArIDQuMikgKiAwLjE4O1xuICAgIHN0YXRlLmhhemFyZHMuc3RyYWluID0gMC4xOCArIE1hdGguc2luKHQgKiAwLjYpICogMC4wODtcbiAgICBzdGF0ZS5oYXphcmRzLmZsaWNrZXJJbnRlbnNpdHkgPSAwO1xuICAgIHN0YXRlLmhhemFyZHMuZmxhc2hCbGluZG5lc3MgPSAwO1xuICAgIHJlY29tcHV0ZU1ldHJpY3Moc3RhdGUpO1xuICAgIHJldHVybjtcbiAgfVxuXG4gIGlmIChzdGF0ZS5zY3JlZW4gIT09ICdwbGF5aW5nJykge1xuICAgIHN0YXRlLmhhemFyZHMuc3RhYmlsaXplUHVsc2UgPSBNYXRoLm1heCgwLCBzdGF0ZS5oYXphcmRzLnN0YWJpbGl6ZVB1bHNlIC0gc2FmZUR0ICogMi4yKTtcbiAgICByZXR1cm47XG4gIH1cblxuICBjb25zdCBjZmcgPSBnZXRBY3RpdmVDYXNlKHN0YXRlKTtcbiAgY29uc3QgaCA9IHN0YXRlLmhhemFyZHM7XG4gIHN0YXRlLmNhc2VFbGFwc2VkICs9IHNhZmVEdDtcblxuICAvLyBDb29sZG93bnMgJiBwdWxzZXNcbiAgaC5zdGFiaWxpemVDb29sZG93biA9IE1hdGgubWF4KDAsIGguc3RhYmlsaXplQ29vbGRvd24gLSBzYWZlRHQpO1xuICBoLnN0YWJpbGl6ZVB1bHNlID0gTWF0aC5tYXgoMCwgaC5zdGFiaWxpemVQdWxzZSAtIHNhZmVEdCAqIDIuNCk7XG5cbiAgLy8gMS4gQmx1cnJ5IERyaWZ0IGhhemFyZDogZ3JhZHVhbGx5IHB1bGxzIGZvY3VzIG9mZi1jZW50ZXIgdW5sZXNzIG5lYXIgbG9ja1xuICBpZiAoIXN0YXRlLmlzTG9ja2VkKSB7XG4gICAgY29uc3QgZHJpZnRTcGVlZCA9IGNmZy5oYXphcmRzLmRyaWZ0UmF0ZSAqIChzdGF0ZS5sb2NrUHJvZ3Jlc3MgPiAwLjI1ID8gMC4zNSA6IDEuMCk7XG4gICAgaC5kcmlmdE9mZnNldCArPSBoLmRyaWZ0RGlyICogZHJpZnRTcGVlZCAqIHNhZmVEdDtcbiAgICBpZiAoTWF0aC5hYnMoaC5kcmlmdE9mZnNldCkgPiAwLjIyKSB7XG4gICAgICBoLmRyaWZ0T2Zmc2V0ID0gY2xhbXAoaC5kcmlmdE9mZnNldCwgLTAuMjIsIDAuMjIpO1xuICAgICAgaC5kcmlmdERpciAqPSAtMTtcbiAgICB9XG4gIH1cblxuICAvLyBSZWNvbXB1dGUgYmFzZSBtZXRyaWNzIGJlZm9yZSBzdHJhaW4gdXBkYXRlXG4gIHJlY29tcHV0ZU1ldHJpY3Moc3RhdGUpO1xuXG4gIC8vIDIuIE9wdGljYWwgU3RyYWluICYgQ29uZSBGbGlja2VyIGhhemFyZFxuICBjb25zdCBtaXNtYXRjaCA9XG4gICAgKDEgLSBzdGF0ZS5tZXRyaWNzLmZvY3VzU2NvcmUpICogMC40NSArXG4gICAgKDEgLSBzdGF0ZS5tZXRyaWNzLmNvbG9yU2NvcmUpICogMC40ICtcbiAgICAoMSAtIHN0YXRlLm1ldHJpY3MuZXhwb3N1cmVTY29yZSkgKiAwLjI1O1xuXG4gIGlmIChtaXNtYXRjaCA+IDAuMjggfHwgaC5mbGFzaEJsaW5kbmVzcyA+IDAuMikge1xuICAgIGguc3RyYWluID0gY2xhbXAoXG4gICAgICBoLnN0cmFpbiArIChtaXNtYXRjaCAqIGNmZy5oYXphcmRzLnN0cmFpblJhdGUgKiAwLjE4ICsgaC5mbGFzaEJsaW5kbmVzcyAqIDAuMjUpICogc2FmZUR0LFxuICAgICAgMCxcbiAgICAgIDFcbiAgICApO1xuICB9IGVsc2Uge1xuICAgIC8vIENhbG0gcmVjb3Zlcnkgd2hlbiByZWFzb25hYmx5IHdlbGwgYWxpZ25lZFxuICAgIGguc3RyYWluID0gY2xhbXAoaC5zdHJhaW4gLSAwLjE0ICogc2FmZUR0LCAwLCAxKTtcbiAgfVxuXG4gIC8vIENvbmUgZmxpY2tlciB0cmlnZ2VycyBhYm92ZSAwLjQ1IHN0cmFpblxuICBpZiAoaC5zdHJhaW4gPiAwLjQ1KSB7XG4gICAgY29uc3QgYmFzZUZsaWNrZXIgPSAoaC5zdHJhaW4gLSAwLjQ1KSAvIDAuNTU7XG4gICAgY29uc3Qgc2hpbW1lciA9IDAuNTUgKyAwLjQ1ICogTWF0aC5zaW4oc3RhdGUudGltZSAqIDI2ICsgTWF0aC5zaW4oc3RhdGUudGltZSAqIDcuMykgKiAzKTtcbiAgICBoLmZsaWNrZXJJbnRlbnNpdHkgPSBjbGFtcChiYXNlRmxpY2tlciAqIHNoaW1tZXIsIDAsIDEpO1xuICB9IGVsc2Uge1xuICAgIGguZmxpY2tlckludGVuc2l0eSA9IE1hdGgubWF4KDAsIGguZmxpY2tlckludGVuc2l0eSAtIHNhZmVEdCAqIDQpO1xuICB9XG5cbiAgLy8gMy4gUHVwaWwgRGlsYXRpb24gU3Bpa2UgaGF6YXJkIChDYXNlcyAzICYgNSlcbiAgaWYgKGNmZy5oYXphcmRzLmZsYXNoRW5hYmxlZCAmJiAhc3RhdGUuaXNMb2NrZWQpIHtcbiAgICBpZiAoaC5mbGFzaFdhcm5pbmcgPiAwKSB7XG4gICAgICBoLmZsYXNoV2FybmluZyAtPSBzYWZlRHQ7XG4gICAgICBpZiAoaC5mbGFzaFdhcm5pbmcgPD0gMCkge1xuICAgICAgICBoLmZsYXNoV2FybmluZyA9IDA7XG4gICAgICAgIC8vIFdpZGVyIGlyaXMgPSBtdWNoIHN0cm9uZ2VyIHJldGluYWwgZmxvb2RpbmdcbiAgICAgICAgY29uc3QgdnVsbmVyYWJpbGl0eSA9IDAuMzUgKyBzdGF0ZS5jb250cm9scy5hcGVydHVyZSAqIDAuNzI7XG4gICAgICAgIGguZmxhc2hCbGluZG5lc3MgPSBjbGFtcCh2dWxuZXJhYmlsaXR5LCAwLjM1LCAxLjApO1xuICAgICAgICBoLmZsYXNoVGltZXIgPSBjZmcuaGF6YXJkcy5mbGFzaEludGVydmFsO1xuICAgICAgICBldmVudHM/Lm9uRmxhc2hTcGlrZT8uKCk7XG4gICAgICB9XG4gICAgfSBlbHNlIHtcbiAgICAgIGguZmxhc2hUaW1lciAtPSBzYWZlRHQ7XG4gICAgICBpZiAoaC5mbGFzaFRpbWVyIDw9IDApIHtcbiAgICAgICAgaC5mbGFzaFdhcm5pbmcgPSAxLjg1O1xuICAgICAgICBldmVudHM/Lm9uRmxhc2hXYXJuPy4oKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICAvLyBGbGFzaCBibGluZG5lc3MgZGVjYXlzIGZhc3RlciB3aGVuIGlyaXMgaXMgbmFycm93ZWRcbiAgaWYgKGguZmxhc2hCbGluZG5lc3MgPiAwKSB7XG4gICAgY29uc3QgZGVjYXlSYXRlID0gMC4yNCArICgxIC0gc3RhdGUuY29udHJvbHMuYXBlcnR1cmUpICogMC40MjtcbiAgICBoLmZsYXNoQmxpbmRuZXNzID0gTWF0aC5tYXgoMCwgaC5mbGFzaEJsaW5kbmVzcyAtIGRlY2F5UmF0ZSAqIHNhZmVEdCk7XG4gIH1cblxuICAvLyBGaW5hbCBtZXRyaWNzIHVwZGF0ZSB3aXRoIHVwZGF0ZWQgc3RyYWluICYgZmxhc2hcbiAgcmVjb21wdXRlTWV0cmljcyhzdGF0ZSk7XG5cbiAgLy8gNC4gQ2FsaWJyYXRpb24gTG9jayBwcm9ncmVzc2lvblxuICBpZiAoc3RhdGUubWV0cmljcy5zeW5jUGVyY2VudCA+PSBMT0NLX1RIUkVTSE9MRCkge1xuICAgIGNvbnN0IHByZXZCdWNrZXQgPSBNYXRoLmZsb29yKHN0YXRlLmxvY2tQcm9ncmVzcyAqIDQpO1xuICAgIHN0YXRlLmxvY2tQcm9ncmVzcyA9IGNsYW1wKHN0YXRlLmxvY2tQcm9ncmVzcyArIHNhZmVEdCAvIExPQ0tfRFVSQVRJT04sIDAsIDEpO1xuICAgIGNvbnN0IG5leHRCdWNrZXQgPSBNYXRoLmZsb29yKHN0YXRlLmxvY2tQcm9ncmVzcyAqIDQpO1xuICAgIGlmIChuZXh0QnVja2V0ID4gcHJldkJ1Y2tldCAmJiBzdGF0ZS5sb2NrUHJvZ3Jlc3MgPCAxKSB7XG4gICAgICBldmVudHM/Lm9uRm9jdXNMb2NrVGljaz8uKCk7XG4gICAgfVxuICAgIGlmIChzdGF0ZS5sb2NrUHJvZ3Jlc3MgPj0gMSAmJiAhc3RhdGUuaXNMb2NrZWQpIHtcbiAgICAgIHN0YXRlLmlzTG9ja2VkID0gdHJ1ZTtcbiAgICAgIGNvbnN0IHNwZWVkQm9udXMgPSBNYXRoLm1heCgwLCBNYXRoLnJvdW5kKCg0NSAtIHN0YXRlLmNhc2VFbGFwc2VkKSAqIDEyKSk7XG4gICAgICBjb25zdCBzdHJhaW5Cb251cyA9IE1hdGgucm91bmQoKDEgLSBoLnN0cmFpbikgKiAyNTApO1xuICAgICAgY29uc3QgY2FzZUJvbnVzID0gNTAwICsgc3BlZWRCb251cyArIHN0cmFpbkJvbnVzO1xuICAgICAgc3RhdGUubGFzdENhc2VCb251cyA9IGNhc2VCb251cztcbiAgICAgIHN0YXRlLnNjb3JlICs9IGNhc2VCb251cztcbiAgICAgIGlmIChzdGF0ZS5zY29yZSA+IHN0YXRlLmJlc3RTY29yZSkge1xuICAgICAgICBzdGF0ZS5iZXN0U2NvcmUgPSBzdGF0ZS5zY29yZTtcbiAgICAgIH1cbiAgICAgIHN0YXRlLmNvbXBsZXRlZENhc2VzICs9IDE7XG4gICAgICBpZiAoc3RhdGUuY2FzZUluZGV4ID49IENBTElCUkFUSU9OX0NBU0VTLmxlbmd0aCAtIDEpIHtcbiAgICAgICAgc3RhdGUuc2NyZWVuID0gJ2dhbWVvdmVyJztcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHN0YXRlLnNjcmVlbiA9ICdjYXNlX2NvbXBsZXRlJztcbiAgICAgIH1cbiAgICAgIGV2ZW50cz8ub25DYXNlQ29tcGxldGU/LihzdGF0ZS5jYXNlSW5kZXgsIGNhc2VCb251cyk7XG4gICAgfVxuICB9IGVsc2Uge1xuICAgIHN0YXRlLmxvY2tQcm9ncmVzcyA9IE1hdGgubWF4KDAsIHN0YXRlLmxvY2tQcm9ncmVzcyAtIHNhZmVEdCAqIDAuNTUpO1xuICB9XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBzZXRDb250cm9sVmFsdWVzKFxuICBzdGF0ZTogU2ltdWxhdGlvblN0YXRlLFxuICBwYXJ0aWFsOiBQYXJ0aWFsPE9wdGljc0NvbnRyb2xzPlxuKTogdm9pZCB7XG4gIGlmIChwYXJ0aWFsLmFwZXJ0dXJlICE9PSB1bmRlZmluZWQpIHtcbiAgICBzdGF0ZS5jb250cm9scy5hcGVydHVyZSA9IGNsYW1wKHBhcnRpYWwuYXBlcnR1cmUsIDAsIDEpO1xuICB9XG4gIGlmIChwYXJ0aWFsLmN1cnZhdHVyZSAhPT0gdW5kZWZpbmVkKSB7XG4gICAgc3RhdGUuY29udHJvbHMuY3VydmF0dXJlID0gY2xhbXAocGFydGlhbC5jdXJ2YXR1cmUsIDAsIDEpO1xuICAgIC8vIE1hbnVhbCBsZW5zIGFkanVzdG1lbnQgc2xpZ2h0bHkgY291bnRlcnMgYWN0aXZlIGRyaWZ0XG4gICAgc3RhdGUuaGF6YXJkcy5kcmlmdE9mZnNldCAqPSAwLjkyO1xuICB9XG4gIGlmIChwYXJ0aWFsLmNvbmVSICE9PSB1bmRlZmluZWQpIHtcbiAgICBzdGF0ZS5jb250cm9scy5jb25lUiA9IGNsYW1wKHBhcnRpYWwuY29uZVIsIDAsIDEpO1xuICB9XG4gIGlmIChwYXJ0aWFsLmNvbmVHICE9PSB1bmRlZmluZWQpIHtcbiAgICBzdGF0ZS5jb250cm9scy5jb25lRyA9IGNsYW1wKHBhcnRpYWwuY29uZUcsIDAsIDEpO1xuICB9XG4gIGlmIChwYXJ0aWFsLmNvbmVCICE9PSB1bmRlZmluZWQpIHtcbiAgICBzdGF0ZS5jb250cm9scy5jb25lQiA9IGNsYW1wKHBhcnRpYWwuY29uZUIsIDAsIDEpO1xuICB9XG4gIHJlY29tcHV0ZU1ldHJpY3Moc3RhdGUpO1xufVxuIiwgImltcG9ydCB7IGdldEFjdGl2ZUNhc2UgfSBmcm9tICcuL3NpbXVsYXRpb24nO1xuaW1wb3J0IHsgQ2FzZUNvbmZpZywgU2ltdWxhdGlvblN0YXRlLCBUYXJnZXRTY2VuZUlkIH0gZnJvbSAnLi90eXBlcyc7XG5cbmludGVyZmFjZSBSZWN0IHtcbiAgeDogbnVtYmVyO1xuICB5OiBudW1iZXI7XG4gIHc6IG51bWJlcjtcbiAgaDogbnVtYmVyO1xufVxuXG5jb25zdCBGT05UX0RJU1BMQVkgPSAnXCJDaGFrcmEgUGV0Y2hcIiwgc3lzdGVtLXVpLCBzYW5zLXNlcmlmJztcbmNvbnN0IEZPTlRfTU9OTyA9ICdcIlNwYWNlIE1vbm9cIiwgdWktbW9ub3NwYWNlLCBtb25vc3BhY2UnO1xuXG5leHBvcnQgY2xhc3MgTGFiUmVuZGVyZXIge1xuICBwcml2YXRlIGNhbnZhczogSFRNTENhbnZhc0VsZW1lbnQ7XG4gIHByaXZhdGUgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQ7XG4gIHByaXZhdGUgd2lkdGggPSAxMjgwO1xuICBwcml2YXRlIGhlaWdodCA9IDUyMDtcbiAgcHJpdmF0ZSBkcHIgPSAxO1xuXG4gIGNvbnN0cnVjdG9yKGNhbnZhczogSFRNTENhbnZhc0VsZW1lbnQpIHtcbiAgICB0aGlzLmNhbnZhcyA9IGNhbnZhcztcbiAgICBjb25zdCBjdHggPSBjYW52YXMuZ2V0Q29udGV4dCgnMmQnKTtcbiAgICBpZiAoIWN0eCkge1xuICAgICAgdGhyb3cgbmV3IEVycm9yKCdDb3VsZCBub3QgYWNxdWlyZSAyRCBjYW52YXMgY29udGV4dCcpO1xuICAgIH1cbiAgICB0aGlzLmN0eCA9IGN0eDtcbiAgfVxuXG4gIHB1YmxpYyByZXNpemUoY3NzV2lkdGg6IG51bWJlciwgY3NzSGVpZ2h0OiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLndpZHRoID0gTWF0aC5tYXgoMzIwLCBNYXRoLmZsb29yKGNzc1dpZHRoKSk7XG4gICAgdGhpcy5oZWlnaHQgPSBNYXRoLm1heCgxODAsIE1hdGguZmxvb3IoY3NzSGVpZ2h0KSk7XG4gICAgdGhpcy5kcHIgPSBNYXRoLm1pbih3aW5kb3cuZGV2aWNlUGl4ZWxSYXRpbyB8fCAxLCAyKTtcbiAgICB0aGlzLmNhbnZhcy53aWR0aCA9IE1hdGgucm91bmQodGhpcy53aWR0aCAqIHRoaXMuZHByKTtcbiAgICB0aGlzLmNhbnZhcy5oZWlnaHQgPSBNYXRoLnJvdW5kKHRoaXMuaGVpZ2h0ICogdGhpcy5kcHIpO1xuICAgIHRoaXMuY2FudmFzLnN0eWxlLndpZHRoID0gYCR7dGhpcy53aWR0aH1weGA7XG4gICAgdGhpcy5jYW52YXMuc3R5bGUuaGVpZ2h0ID0gYCR7dGhpcy5oZWlnaHR9cHhgO1xuICB9XG5cbiAgcHVibGljIHJlbmRlcihzdGF0ZTogU2ltdWxhdGlvblN0YXRlKTogdm9pZCB7XG4gICAgY29uc3QgY3R4ID0gdGhpcy5jdHg7XG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHguc2NhbGUodGhpcy5kcHIsIHRoaXMuZHByKTtcblxuICAgIGNvbnN0IHcgPSB0aGlzLndpZHRoO1xuICAgIGNvbnN0IGggPSB0aGlzLmhlaWdodDtcbiAgICBjb25zdCBjb21wYWN0ID0gaCA8IDMwMCB8fCB3IDwgNzIwO1xuICAgIGNvbnN0IHBhZCA9IGNvbXBhY3QgPyA4IDogMTQ7XG5cbiAgICAvLyAxLiBEYXJrIG9zY2lsbG9zY29wZSBsYWJvcmF0b3J5IGJhY2tkcm9wXG4gICAgdGhpcy5kcmF3TGFiQmFja2Ryb3AoY3R4LCB3LCBoLCBzdGF0ZSk7XG5cbiAgICAvLyBDb21wdXRlIG1haW4gMi1jb2x1bW4gbGF5b3V0OiBMZWZ0ID0gUmF5IEJlbmNoICsgQ29uZSBNb3NhaWMsIFJpZ2h0ID0gRHVhbCBWaWV3ZmluZGVyXG4gICAgY29uc3QgbGVmdFcgPSBNYXRoLnJvdW5kKCh3IC0gcGFkICogMykgKiAwLjQ0KTtcbiAgICBjb25zdCByaWdodFcgPSB3IC0gcGFkICogMyAtIGxlZnRXO1xuICAgIGNvbnN0IG1vc2FpY0ggPSBjb21wYWN0ID8gTWF0aC5yb3VuZChoICogMC4zNCkgOiBNYXRoLm1pbigxNTYsIE1hdGgucm91bmQoaCAqIDAuMzIpKTtcbiAgICBjb25zdCBiZW5jaEggPSBoIC0gcGFkICogMyAtIG1vc2FpY0g7XG5cbiAgICBjb25zdCBiZW5jaFJlY3Q6IFJlY3QgPSB7IHg6IHBhZCwgeTogcGFkLCB3OiBsZWZ0VywgaDogYmVuY2hIIH07XG4gICAgY29uc3QgbW9zYWljUmVjdDogUmVjdCA9IHsgeDogcGFkLCB5OiBwYWQgKiAyICsgYmVuY2hILCB3OiBsZWZ0VywgaDogbW9zYWljSCB9O1xuICAgIGNvbnN0IHZpZXdSZWN0OiBSZWN0ID0geyB4OiBwYWQgKiAyICsgbGVmdFcsIHk6IHBhZCwgdzogcmlnaHRXLCBoOiBoIC0gcGFkICogMiB9O1xuXG4gICAgLy8gMi4gT3B0aWNhbCBSYXktVHJhY2luZyBDcm9zcy1TZWN0aW9uXG4gICAgdGhpcy5kcmF3T3B0aWNhbEJlbmNoKGN0eCwgYmVuY2hSZWN0LCBzdGF0ZSwgY29tcGFjdCk7XG5cbiAgICAvLyAzLiBHbG93aW5nIFJHQiBDb25lICYgUm9kIE1vc2FpYyArIE9wdGljIE5lcnZlIE9zY2lsbG9zY29wZVxuICAgIHRoaXMuZHJhd0NvbmVNb3NhaWNQYW5lbChjdHgsIG1vc2FpY1JlY3QsIHN0YXRlLCBjb21wYWN0KTtcblxuICAgIC8vIDQuIER1YWwgTGl2ZSBPcHRpY2FsIFZpZXdmaW5kZXIgKFJhdyBSZXRpbmFsIHZzIFZpc3VhbCBDb3J0ZXggUHJlZGljdGl2ZSBGaWxsKVxuICAgIHRoaXMuZHJhd0R1YWxWaWV3ZmluZGVyKGN0eCwgdmlld1JlY3QsIHN0YXRlLCBjb21wYWN0KTtcblxuICAgIC8vIDUuIFN0YWJpbGl6ZSBQdWxzZSBSaW5nICYgRmxhc2ggV2FybmluZyBCYW5uZXJcbiAgICBpZiAoc3RhdGUuaGF6YXJkcy5zdGFiaWxpemVQdWxzZSA+IDAuMDEpIHtcbiAgICAgIGN0eC5zYXZlKCk7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSBgcmdiYSg1NiwgMjQyLCAyNTUsICR7c3RhdGUuaGF6YXJkcy5zdGFiaWxpemVQdWxzZSAqIDAuNX0pYDtcbiAgICAgIGN0eC5saW5lV2lkdGggPSAzO1xuICAgICAgY3R4LnN0cm9rZVJlY3QoMywgMywgdyAtIDYsIGggLSA2KTtcbiAgICAgIGN0eC5yZXN0b3JlKCk7XG4gICAgfVxuXG4gICAgaWYgKHN0YXRlLnNjcmVlbiA9PT0gJ3BsYXlpbmcnICYmIHN0YXRlLmhhemFyZHMuZmxhc2hXYXJuaW5nID4gMCkge1xuICAgICAgdGhpcy5kcmF3Rmxhc2hXYXJuaW5nT3ZlcmxheShjdHgsIHcsIGgsIHN0YXRlKTtcbiAgICB9XG5cbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3TGFiQmFja2Ryb3AoXG4gICAgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsXG4gICAgdzogbnVtYmVyLFxuICAgIGg6IG51bWJlcixcbiAgICBzdGF0ZTogU2ltdWxhdGlvblN0YXRlXG4gICk6IHZvaWQge1xuICAgIGNvbnN0IGdyYWQgPSBjdHguY3JlYXRlTGluZWFyR3JhZGllbnQoMCwgMCwgMCwgaCk7XG4gICAgZ3JhZC5hZGRDb2xvclN0b3AoMCwgJyMwNTBiMTQnKTtcbiAgICBncmFkLmFkZENvbG9yU3RvcCgxLCAnIzA4MTIyMCcpO1xuICAgIGN0eC5maWxsU3R5bGUgPSBncmFkO1xuICAgIGN0eC5maWxsUmVjdCgwLCAwLCB3LCBoKTtcblxuICAgIC8vIFN1YnRsZSBvc2NpbGxvc2NvcGUgZ3JpZFxuICAgIGNvbnN0IHN0ZXAgPSAyODtcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSg0MiwgMTY4LCAyMTAsIDAuMDY1KSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDE7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGZvciAobGV0IHggPSBzdGVwOyB4IDwgdzsgeCArPSBzdGVwKSB7XG4gICAgICBjdHgubW92ZVRvKHggKyAwLjUsIDApO1xuICAgICAgY3R4LmxpbmVUbyh4ICsgMC41LCBoKTtcbiAgICB9XG4gICAgZm9yIChsZXQgeSA9IHN0ZXA7IHkgPCBoOyB5ICs9IHN0ZXApIHtcbiAgICAgIGN0eC5tb3ZlVG8oMCwgeSArIDAuNSk7XG4gICAgICBjdHgubGluZVRvKHcsIHkgKyAwLjUpO1xuICAgIH1cbiAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAvLyBTdWJ0bGUgc2NhbmxpbmUgZ2xvdyBzd2VlcFxuICAgIGNvbnN0IHNjYW5ZID0gKChzdGF0ZS50aW1lICogMzgpICUgKGggKyA4MCkpIC0gNDA7XG4gICAgY29uc3Qgc2NhbkdyYWQgPSBjdHguY3JlYXRlTGluZWFyR3JhZGllbnQoMCwgc2NhblkgLSAyNCwgMCwgc2NhblkgKyAyNCk7XG4gICAgc2NhbkdyYWQuYWRkQ29sb3JTdG9wKDAsICdyZ2JhKDM0LCAyMTEsIDIzOCwgMCknKTtcbiAgICBzY2FuR3JhZC5hZGRDb2xvclN0b3AoMC41LCAncmdiYSgzNCwgMjExLCAyMzgsIDAuMDMpJyk7XG4gICAgc2NhbkdyYWQuYWRkQ29sb3JTdG9wKDEsICdyZ2JhKDM0LCAyMTEsIDIzOCwgMCknKTtcbiAgICBjdHguZmlsbFN0eWxlID0gc2NhbkdyYWQ7XG4gICAgY3R4LmZpbGxSZWN0KDAsIHNjYW5ZIC0gMjQsIHcsIDQ4KTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd1BhbmVsRnJhbWUoXG4gICAgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsXG4gICAgcmVjdDogUmVjdCxcbiAgICB0aXRsZTogc3RyaW5nLFxuICAgIGJhZGdlOiBzdHJpbmcsXG4gICAgYmFkZ2VDb2xvcjogc3RyaW5nLFxuICAgIGNvbXBhY3Q6IGJvb2xlYW5cbiAgKTogbnVtYmVyIHtcbiAgICBjb25zdCBoZWFkZXJIID0gY29tcGFjdCA/IDIwIDogMjY7XG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHguZmlsbFN0eWxlID0gJ3JnYmEoOSwgMTgsIDMyLCAwLjg2KSc7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoNTYsIDE4OSwgMjQ4LCAwLjI4KSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDE7XG4gICAgdGhpcy5yb3VuZFJlY3QoY3R4LCByZWN0LngsIHJlY3QueSwgcmVjdC53LCByZWN0LmgsIDgpO1xuICAgIGN0eC5maWxsKCk7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgLy8gSGVhZGVyIGJhclxuICAgIGN0eC5maWxsU3R5bGUgPSAncmdiYSgxNCwgMzAsIDUyLCAwLjcyKSc7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5yb3VuZFJlY3QocmVjdC54LCByZWN0LnksIHJlY3QudywgaGVhZGVySCwgWzgsIDgsIDAsIDBdKTtcbiAgICBjdHguZmlsbCgpO1xuXG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoNTYsIDE4OSwgMjQ4LCAwLjE4KSc7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5tb3ZlVG8ocmVjdC54LCByZWN0LnkgKyBoZWFkZXJIICsgMC41KTtcbiAgICBjdHgubGluZVRvKHJlY3QueCArIHJlY3QudywgcmVjdC55ICsgaGVhZGVySCArIDAuNSk7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgLy8gVGl0bGVcbiAgICBjdHguZmlsbFN0eWxlID0gJyNiYWU2ZmQnO1xuICAgIGN0eC5mb250ID0gYDcwMCAke2NvbXBhY3QgPyAxMCA6IDExLjV9cHggJHtGT05UX0RJU1BMQVl9YDtcbiAgICBjdHgudGV4dEJhc2VsaW5lID0gJ21pZGRsZSc7XG4gICAgY3R4LnRleHRBbGlnbiA9ICdsZWZ0JztcbiAgICBjdHguZmlsbFRleHQodGl0bGUsIHJlY3QueCArIDEwLCByZWN0LnkgKyBoZWFkZXJIIC8gMiArIDAuNSk7XG5cbiAgICAvLyBSaWdodCBiYWRnZVxuICAgIGlmIChiYWRnZSkge1xuICAgICAgY3R4LmZpbGxTdHlsZSA9IGJhZGdlQ29sb3I7XG4gICAgICBjdHguZm9udCA9IGA0MDAgJHtjb21wYWN0ID8gOS41IDogMTAuNX1weCAke0ZPTlRfTU9OT31gO1xuICAgICAgY3R4LnRleHRBbGlnbiA9ICdyaWdodCc7XG4gICAgICBjdHguZmlsbFRleHQoYmFkZ2UsIHJlY3QueCArIHJlY3QudyAtIDEwLCByZWN0LnkgKyBoZWFkZXJIIC8gMiArIDAuNSk7XG4gICAgfVxuXG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgICByZXR1cm4gaGVhZGVySDtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd09wdGljYWxCZW5jaChcbiAgICBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCxcbiAgICByZWN0OiBSZWN0LFxuICAgIHN0YXRlOiBTaW11bGF0aW9uU3RhdGUsXG4gICAgY29tcGFjdDogYm9vbGVhblxuICApOiB2b2lkIHtcbiAgICBjb25zdCBjZmcgPSBnZXRBY3RpdmVDYXNlKHN0YXRlKTtcbiAgICBjb25zdCBtID0gc3RhdGUubWV0cmljcztcbiAgICBjb25zdCBoID0gc3RhdGUuaGF6YXJkcztcblxuICAgIGxldCBmb2N1c0JhZGdlID0gJ0ZPVkVBTCBMT0NLJztcbiAgICBsZXQgYmFkZ2VDb2xvciA9ICcjMzRkMzk5JztcbiAgICBpZiAobS5mb2NhbEVycm9yIDwgLTAuMSkge1xuICAgICAgZm9jdXNCYWRnZSA9ICdNWU9QSUMgXHUwMEI3IEZST05UJztcbiAgICAgIGJhZGdlQ29sb3IgPSAnI2ZiYmYyNCc7XG4gICAgfSBlbHNlIGlmIChtLmZvY2FsRXJyb3IgPiAwLjEpIHtcbiAgICAgIGZvY3VzQmFkZ2UgPSAnSFlQRVJPUElDIFx1MDBCNyBCRUhJTkQnO1xuICAgICAgYmFkZ2VDb2xvciA9ICcjZjQ3MmI2JztcbiAgICB9XG5cbiAgICBjb25zdCBoZWFkZXJIID0gdGhpcy5kcmF3UGFuZWxGcmFtZShcbiAgICAgIGN0eCxcbiAgICAgIHJlY3QsXG4gICAgICAnT1BUSUNBTCBSQVktVFJBQ0lORyBCRU5DSCcsXG4gICAgICBmb2N1c0JhZGdlLFxuICAgICAgYmFkZ2VDb2xvcixcbiAgICAgIGNvbXBhY3RcbiAgICApO1xuXG4gICAgY29uc3QgaW5uZXI6IFJlY3QgPSB7XG4gICAgICB4OiByZWN0LnggKyA4LFxuICAgICAgeTogcmVjdC55ICsgaGVhZGVySCArIDYsXG4gICAgICB3OiByZWN0LncgLSAxNixcbiAgICAgIGg6IHJlY3QuaCAtIGhlYWRlckggLSAxMixcbiAgICB9O1xuXG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4LnJlY3QoaW5uZXIueCwgaW5uZXIueSwgaW5uZXIudywgaW5uZXIuaCk7XG4gICAgY3R4LmNsaXAoKTtcblxuICAgIGNvbnN0IGN5ID0gaW5uZXIueSArIGlubmVyLmggKiAwLjUyO1xuICAgIGNvbnN0IGV5ZVJ4ID0gTWF0aC5taW4oaW5uZXIudyAqIDAuMzQsIGlubmVyLmggKiAwLjQ1KSAqICgxICsgY2ZnLmV5ZUFuYXRvbXlPZmZzZXQgKiAwLjI4KTtcbiAgICBjb25zdCBleWVSeSA9IE1hdGgubWluKGlubmVyLncgKiAwLjI3LCBpbm5lci5oICogMC40Myk7XG4gICAgY29uc3QgZXllQ3ggPSBpbm5lci54ICsgaW5uZXIudyAqIDAuNTg7XG4gICAgY29uc3QgbGVuc1ggPSBleWVDeCAtIGV5ZVJ4ICogMC43MjtcbiAgICBjb25zdCByZXRpbmFYID0gZXllQ3ggKyBleWVSeCAqIDAuOTY7XG5cbiAgICAvLyBPcHRpY2FsIGF4aXMgZGFzaGVkIGxpbmVcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSgxNDgsIDE2MywgMTg0LCAwLjIyKSc7XG4gICAgY3R4LnNldExpbmVEYXNoKFs0LCA0XSk7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDE7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5tb3ZlVG8oaW5uZXIueCArIDQsIGN5KTtcbiAgICBjdHgubGluZVRvKGlubmVyLnggKyBpbm5lci53IC0gNCwgY3kpO1xuICAgIGN0eC5zdHJva2UoKTtcbiAgICBjdHguc2V0TGluZURhc2goW10pO1xuXG4gICAgLy8gRXllYmFsbCBzY2xlcmEgY29udG91clxuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDE1LCAzMiwgNTYsIDAuNTUpJztcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSgxMjUsIDIxMSwgMjUyLCAwLjQyKSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDI7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5lbGxpcHNlKGV5ZUN4LCBjeSwgZXllUngsIGV5ZVJ5LCAwLCAtTWF0aC5QSSAqIDAuNzQsIE1hdGguUEkgKiAwLjc0KTtcbiAgICBjdHguc3Ryb2tlKCk7XG4gICAgY3R4LmZpbGwoKTtcblxuICAgIC8vIENvcm5lYSBidWxnZSBhdCBmcm9udFxuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSg1NiwgMjQyLCAyNTUsIDAuNzUpJztcbiAgICBjdHgubGluZVdpZHRoID0gMi4yO1xuICAgIGNvbnN0IGNvcm5lYVN0YXJ0WCA9IGV5ZUN4IC0gZXllUnggKiAwLjY4O1xuICAgIGNvbnN0IGNvcm5lYVNwYW5ZID0gZXllUnkgKiAwLjY4O1xuICAgIGN0eC5tb3ZlVG8oY29ybmVhU3RhcnRYLCBjeSAtIGNvcm5lYVNwYW5ZKTtcbiAgICBjdHgucXVhZHJhdGljQ3VydmVUbyhjb3JuZWFTdGFydFggLSBleWVSeCAqIDAuMzQsIGN5LCBjb3JuZWFTdGFydFgsIGN5ICsgY29ybmVhU3BhblkpO1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIC8vIFJldGluYSBwaG90b3NlbnNpdGl2ZSBpbm5lciBhcmMgKGdsb3dpbmcgYW1iZXIvY3lhbilcbiAgICBjb25zdCBibGluZEFuZ2xlID0gMC4yODsgLy8gT3B0aWMgZGlzYyBzbGlnaHRseSBiZWxvdyBvcHRpY2FsIGF4aXNcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSBtLmZvY3VzU2NvcmUgPiAwLjg1ID8gJyMzNGQzOTknIDogJyMzOGJkZjgnO1xuICAgIGN0eC5saW5lV2lkdGggPSAzLjI7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5lbGxpcHNlKGV5ZUN4LCBjeSwgZXllUnggLSA0LCBleWVSeSAtIDQsIDAsIC1NYXRoLlBJICogMC40NiwgYmxpbmRBbmdsZSAtIDAuMTEpO1xuICAgIGN0eC5zdHJva2UoKTtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4LmVsbGlwc2UoZXllQ3gsIGN5LCBleWVSeCAtIDQsIGV5ZVJ5IC0gNCwgMCwgYmxpbmRBbmdsZSArIDAuMTEsIE1hdGguUEkgKiAwLjQ2KTtcbiAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAvLyBPcHRpYyBEaXNjIChCbGluZCBTcG90KSBnYXAgJiBvcHRpYyBuZXJ2ZSBleGl0XG4gICAgY29uc3QgZGlzY1ggPSBleWVDeCArIE1hdGguY29zKGJsaW5kQW5nbGUpICogKGV5ZVJ4IC0gMik7XG4gICAgY29uc3QgZGlzY1kgPSBjeSArIE1hdGguc2luKGJsaW5kQW5nbGUpICogKGV5ZVJ5IC0gMik7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMjQ0LCAxMTQsIDE4MiwgMC43MiknO1xuICAgIGN0eC5saW5lV2lkdGggPSAyO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgubW92ZVRvKGRpc2NYLCBkaXNjWSAtIDUpO1xuICAgIGN0eC5saW5lVG8oZGlzY1ggKyAyMCwgZGlzY1kgKyAzKTtcbiAgICBjdHgubW92ZVRvKGRpc2NYLCBkaXNjWSArIDUpO1xuICAgIGN0eC5saW5lVG8oZGlzY1ggKyAyMCwgZGlzY1kgKyAxMyk7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgLy8gRm92ZWEgdGFyZ2V0IG1hcmtlciBvbiBheGlzXG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJyMzNGQzOTknO1xuICAgIGN0eC5saW5lV2lkdGggPSAxLjY7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5tb3ZlVG8ocmV0aW5hWCAtIDUsIGN5IC0gOCk7XG4gICAgY3R4LmxpbmVUbyhyZXRpbmFYICsgNCwgY3kgLSA4KTtcbiAgICBjdHgubW92ZVRvKHJldGluYVggLSA1LCBjeSArIDgpO1xuICAgIGN0eC5saW5lVG8ocmV0aW5hWCArIDQsIGN5ICsgOCk7XG4gICAgY3R4LnN0cm9rZSgpO1xuICAgIGN0eC5yZXN0b3JlKCk7XG5cbiAgICAvLyBJcmlzIEFwZXJ0dXJlIGJsYWRlc1xuICAgIGNvbnN0IG1heEFwZXJ0dXJlSGFsZiA9IGV5ZVJ5ICogMC41NjtcbiAgICBjb25zdCBtaW5BcGVydHVyZUhhbGYgPSBleWVSeSAqIDAuMTQ7XG4gICAgY29uc3QgYXBlcnR1cmVIYWxmID0gbWluQXBlcnR1cmVIYWxmICsgc3RhdGUuY29udHJvbHMuYXBlcnR1cmUgKiAobWF4QXBlcnR1cmVIYWxmIC0gbWluQXBlcnR1cmVIYWxmKTtcbiAgICBjb25zdCBpcmlzWCA9IGxlbnNYIC0gMTE7XG5cbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAnI2ZiYmYyNCc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDQ7XG4gICAgY3R4LmxpbmVDYXAgPSAncm91bmQnO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgubW92ZVRvKGlyaXNYLCBjeSAtIGV5ZVJ5ICogMC42Nik7XG4gICAgY3R4LmxpbmVUbyhpcmlzWCwgY3kgLSBhcGVydHVyZUhhbGYpO1xuICAgIGN0eC5tb3ZlVG8oaXJpc1gsIGN5ICsgZXllUnkgKiAwLjY2KTtcbiAgICBjdHgubGluZVRvKGlyaXNYLCBjeSArIGFwZXJ0dXJlSGFsZik7XG4gICAgY3R4LnN0cm9rZSgpO1xuICAgIGN0eC5saW5lQ2FwID0gJ2J1dHQnO1xuXG4gICAgLy8gRGVmb3JtYWJsZSBDcnlzdGFsbGluZSBMZW5zXG4gICAgY29uc3QgZWZmZWN0aXZlQ3VydiA9IE1hdGgubWF4KDAsIE1hdGgubWluKDEsIHN0YXRlLmNvbnRyb2xzLmN1cnZhdHVyZSArIGguZHJpZnRPZmZzZXQpKTtcbiAgICBjb25zdCBsZW5zSGFsZkggPSBleWVSeSAqIDAuNTQ7XG4gICAgY29uc3QgbGVuc0J1bGdlID0gNiArIGVmZmVjdGl2ZUN1cnYgKiAxODtcbiAgICBjb25zdCBsZW5zR3JhZCA9IGN0eC5jcmVhdGVMaW5lYXJHcmFkaWVudChsZW5zWCAtIGxlbnNCdWxnZSwgY3ksIGxlbnNYICsgbGVuc0J1bGdlLCBjeSk7XG4gICAgbGVuc0dyYWQuYWRkQ29sb3JTdG9wKDAsICdyZ2JhKDU2LCAyNDIsIDI1NSwgMC4xNiknKTtcbiAgICBsZW5zR3JhZC5hZGRDb2xvclN0b3AoMC41LCAncmdiYSgxMjUsIDIxMSwgMjUyLCAwLjQyKScpO1xuICAgIGxlbnNHcmFkLmFkZENvbG9yU3RvcCgxLCAncmdiYSg1NiwgMjQyLCAyNTUsIDAuMTYpJyk7XG5cbiAgICBjdHguZmlsbFN0eWxlID0gbGVuc0dyYWQ7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJyMzOGJkZjgnO1xuICAgIGN0eC5saW5lV2lkdGggPSAxLjg7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5tb3ZlVG8obGVuc1gsIGN5IC0gbGVuc0hhbGZIKTtcbiAgICBjdHgucXVhZHJhdGljQ3VydmVUbyhsZW5zWCArIGxlbnNCdWxnZSwgY3ksIGxlbnNYLCBjeSArIGxlbnNIYWxmSCk7XG4gICAgY3R4LnF1YWRyYXRpY0N1cnZlVG8obGVuc1ggLSBsZW5zQnVsZ2UsIGN5LCBsZW5zWCwgY3kgLSBsZW5zSGFsZkgpO1xuICAgIGN0eC5jbG9zZVBhdGgoKTtcbiAgICBjdHguZmlsbCgpO1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIC8vIFJheSBUcmFjaW5nIVxuICAgIC8vIGZvY2FsWCBtb3ZlcyBmcm9tIHdlbGwgaW4gZnJvbnQgb2YgcmV0aW5hIChteW9waWMpIHRocm91Z2ggcmV0aW5hWCB0byBiZWhpbmQgcmV0aW5hIChoeXBlcm9waWMpXG4gICAgY29uc3QgZm9jYWxTcGFuID0gZXllUnggKiAwLjcyO1xuICAgIGNvbnN0IGZvY2FsWCA9IHJldGluYVggKyBtLmZvY2FsRXJyb3IgKiBmb2NhbFNwYW47XG5cbiAgICBjb25zdCByYXlDb3VudCA9IDc7XG4gICAgY29uc3QgcmF5Q29sb3JzID0gW1xuICAgICAgJ3JnYmEoMjQ0LCAxMTQsIDE4MiwgMC44NSknLFxuICAgICAgJ3JnYmEoMjUxLCAxOTEsIDM2LCAwLjg1KScsXG4gICAgICAncmdiYSg1NiwgMjQyLCAyNTUsIDAuOTIpJyxcbiAgICAgICdyZ2JhKDE4NiwgMjQ4LCAyNTUsIDAuOTUpJyxcbiAgICAgICdyZ2JhKDU2LCAyNDIsIDI1NSwgMC45MiknLFxuICAgICAgJ3JnYmEoMjUxLCAxOTEsIDM2LCAwLjg1KScsXG4gICAgICAncmdiYSgyNDQsIDExNCwgMTgyLCAwLjg1KScsXG4gICAgXTtcblxuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4Lmdsb2JhbENvbXBvc2l0ZU9wZXJhdGlvbiA9ICdsaWdodGVyJztcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IHJheUNvdW50OyBpKyspIHtcbiAgICAgIGNvbnN0IG5vcm0gPSAoaSAvIChyYXlDb3VudCAtIDEpKSAqIDIgLSAxOyAvLyAtMSAuLiArMVxuICAgICAgY29uc3QgcmF5WSA9IGN5ICsgbm9ybSAqIGFwZXJ0dXJlSGFsZiAqIDAuOTI7XG4gICAgICBjb25zdCBjb2xvciA9IHJheUNvbG9yc1tpXTtcblxuICAgICAgLy8gSW5jb21pbmcgcGFyYWxsZWwgcmF5XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSBjb2xvcjtcbiAgICAgIGN0eC5saW5lV2lkdGggPSBpID09PSAzID8gMS44IDogMS4zO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4Lm1vdmVUbyhpbm5lci54ICsgMiwgcmF5WSk7XG4gICAgICBjdHgubGluZVRvKGxlbnNYLCByYXlZKTtcblxuICAgICAgLy8gUmVmcmFjdGVkIHJheSBwYXNzaW5nIGZyb20gKGxlbnNYLCByYXlZKSB0aHJvdWdoIChmb2NhbFgsIGN5KSBleHRlbmRlZCB0byByZXRpbmFYXG4gICAgICBjb25zdCBkeCA9IGZvY2FsWCAtIGxlbnNYO1xuICAgICAgY29uc3QgZHkgPSBjeSAtIHJheVk7XG4gICAgICBjb25zdCB0UmV0aW5hID0gKHJldGluYVggLSBsZW5zWCkgLyBNYXRoLm1heCgxMiwgZHgpO1xuICAgICAgY29uc3QgaGl0WSA9IHJheVkgKyBkeSAqIHRSZXRpbmE7XG4gICAgICBjdHgubGluZVRvKHJldGluYVggLSAzLCBoaXRZKTtcbiAgICAgIGN0eC5zdHJva2UoKTtcblxuICAgICAgLy8gSWYgZm9jYWwgcG9pbnQgaXMgYmVoaW5kIHJldGluYSAoaHlwZXJvcGljKSwgZHJhdyBmYWludCBkYXNoZWQgdmlydHVhbCBjb252ZXJnZW5jZVxuICAgICAgaWYgKGZvY2FsWCA+IHJldGluYVggKyA0KSB7XG4gICAgICAgIGN0eC5zYXZlKCk7XG4gICAgICAgIGN0eC5zZXRMaW5lRGFzaChbMywgM10pO1xuICAgICAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSgyNDQsIDExNCwgMTgyLCAwLjQ1KSc7XG4gICAgICAgIGN0eC5saW5lV2lkdGggPSAxO1xuICAgICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICAgIGN0eC5tb3ZlVG8ocmV0aW5hWCAtIDIsIGhpdFkpO1xuICAgICAgICBjdHgubGluZVRvKE1hdGgubWluKGlubmVyLnggKyBpbm5lci53IC0gNCwgZm9jYWxYKSwgY3kpO1xuICAgICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICAgIGN0eC5yZXN0b3JlKCk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gR2xvd2luZyBmb2NhbCBwb2ludCByZXRpY2xlXG4gICAgY29uc3QgY2xhbXBlZEZvY2FsWCA9IE1hdGgubWF4KGxlbnNYICsgMTQsIE1hdGgubWluKGlubmVyLnggKyBpbm5lci53IC0gOCwgZm9jYWxYKSk7XG4gICAgY29uc3QgZm9jYWxDb2xvciA9IG0uZm9jdXNTY29yZSA+IDAuODUgPyAnIzM0ZDM5OScgOiBtLmZvY2FsRXJyb3IgPCAwID8gJyNmYmJmMjQnIDogJyNmNDcyYjYnO1xuICAgIGN0eC5maWxsU3R5bGUgPSBmb2NhbENvbG9yO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHguYXJjKGNsYW1wZWRGb2NhbFgsIGN5LCBtLmZvY3VzU2NvcmUgPiAwLjg1ID8gNC41IDogMy41LCAwLCBNYXRoLlBJICogMik7XG4gICAgY3R4LmZpbGwoKTtcblxuICAgIGN0eC5zdHJva2VTdHlsZSA9IGZvY2FsQ29sb3I7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDEuMjtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4LmFyYyhjbGFtcGVkRm9jYWxYLCBjeSwgOCArIE1hdGguc2luKHN0YXRlLnRpbWUgKiA2KSAqIDEuNSwgMCwgTWF0aC5QSSAqIDIpO1xuICAgIGN0eC5zdHJva2UoKTtcbiAgICBjdHgucmVzdG9yZSgpO1xuXG4gICAgLy8gQ29tcGFjdCBhbmF0b21pY2FsIGxhYmVsc1xuICAgIGlmICghY29tcGFjdCkge1xuICAgICAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDE4NiwgMjMwLCAyNTMsIDAuNzIpJztcbiAgICAgIGN0eC5mb250ID0gYDQwMCA5LjVweCAke0ZPTlRfTU9OT31gO1xuICAgICAgY3R4LnRleHRBbGlnbiA9ICdjZW50ZXInO1xuICAgICAgY3R4LmZpbGxUZXh0KCdJUklTJywgaXJpc1gsIGlubmVyLnkgKyAxMSk7XG4gICAgICBjdHguZmlsbFRleHQoJ0xFTlMnLCBsZW5zWCArIDQsIGlubmVyLnkgKyBpbm5lci5oIC0gNik7XG4gICAgICBjdHguZmlsbFRleHQoJ0ZPVkVBJywgcmV0aW5hWCAtIDYsIGlubmVyLnkgKyAxMSk7XG4gICAgICBjdHguZmlsbFN0eWxlID0gJ3JnYmEoMjQ0LCAxMTQsIDE4MiwgMC44MiknO1xuICAgICAgY3R4LmZpbGxUZXh0KCdCTElORCBTUE9UJywgTWF0aC5taW4oaW5uZXIueCArIGlubmVyLncgLSAzNCwgZGlzY1ggKyA2KSwgaW5uZXIueSArIGlubmVyLmggLSA2KTtcbiAgICB9XG5cbiAgICAvLyBCbHVycnkgZHJpZnQgaW5kaWNhdG9yIHBpbGxcbiAgICBpZiAoTWF0aC5hYnMoaC5kcmlmdE9mZnNldCkgPiAwLjA0NSAmJiBzdGF0ZS5zY3JlZW4gPT09ICdwbGF5aW5nJykge1xuICAgICAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDI1MSwgMTkxLCAzNiwgMC4xNiknO1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMjUxLCAxOTEsIDM2LCAwLjY1KSc7XG4gICAgICBjdHgubGluZVdpZHRoID0gMTtcbiAgICAgIGNvbnN0IHBpbGxXID0gY29tcGFjdCA/IDg0IDogMTA4O1xuICAgICAgdGhpcy5yb3VuZFJlY3QoY3R4LCBpbm5lci54ICsgNCwgaW5uZXIueSArIGlubmVyLmggLSAyMiwgcGlsbFcsIDE4LCA0KTtcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICBjdHguZmlsbFN0eWxlID0gJyNmZGU2OGEnO1xuICAgICAgY3R4LmZvbnQgPSBgNzAwICR7Y29tcGFjdCA/IDguNSA6IDkuNX1weCAke0ZPTlRfTU9OT31gO1xuICAgICAgY3R4LnRleHRBbGlnbiA9ICdsZWZ0JztcbiAgICAgIGN0eC5maWxsVGV4dCgnRFJJRlQgQUNUSVZFJywgaW5uZXIueCArIDEwLCBpbm5lci55ICsgaW5uZXIuaCAtIDEwKTtcbiAgICB9XG5cbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3Q29uZU1vc2FpY1BhbmVsKFxuICAgIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELFxuICAgIHJlY3Q6IFJlY3QsXG4gICAgc3RhdGU6IFNpbXVsYXRpb25TdGF0ZSxcbiAgICBjb21wYWN0OiBib29sZWFuXG4gICk6IHZvaWQge1xuICAgIGNvbnN0IGggPSBzdGF0ZS5oYXphcmRzO1xuICAgIGNvbnN0IG0gPSBzdGF0ZS5tZXRyaWNzO1xuICAgIGNvbnN0IHN0cmFpblBjdCA9IE1hdGgucm91bmQoaC5zdHJhaW4gKiAxMDApO1xuICAgIGNvbnN0IGJhZGdlID1cbiAgICAgIGguZmxpY2tlckludGVuc2l0eSA+IDAuMTVcbiAgICAgICAgPyBgQ09ORSBGTElDS0VSIFx1MDBCNyAke3N0cmFpblBjdH0lYFxuICAgICAgICA6IG0ucm9kQm9vc3QgPiAwLjM1XG4gICAgICAgID8gYFNDT1RPUElDIFJPRFMgKyR7TWF0aC5yb3VuZChtLnJvZEJvb3N0ICogMTAwKX0lYFxuICAgICAgICA6IGBTVFJBSU4gJHtzdHJhaW5QY3R9JWA7XG4gICAgY29uc3QgYmFkZ2VDb2xvciA9XG4gICAgICBoLmZsaWNrZXJJbnRlbnNpdHkgPiAwLjE1ID8gJyNmYjcxODUnIDogbS5yb2RCb29zdCA+IDAuMzUgPyAnIzM4YmRmOCcgOiAnIzk0YTNiOCc7XG5cbiAgICBjb25zdCBoZWFkZXJIID0gdGhpcy5kcmF3UGFuZWxGcmFtZShcbiAgICAgIGN0eCxcbiAgICAgIHJlY3QsXG4gICAgICAnUkdCIENPTkUgTU9TQUlDICYgU0lHTkFMJyxcbiAgICAgIGJhZGdlLFxuICAgICAgYmFkZ2VDb2xvcixcbiAgICAgIGNvbXBhY3RcbiAgICApO1xuXG4gICAgY29uc3QgaW5uZXI6IFJlY3QgPSB7XG4gICAgICB4OiByZWN0LnggKyA4LFxuICAgICAgeTogcmVjdC55ICsgaGVhZGVySCArIDYsXG4gICAgICB3OiByZWN0LncgLSAxNixcbiAgICAgIGg6IHJlY3QuaCAtIGhlYWRlckggLSAxMixcbiAgICB9O1xuXG4gICAgLy8gTGVmdCA1NCUgPSBIZXhhZ29uYWwgUkdCIENvbmUgJiBSb2QgTW9zYWljOyBSaWdodCA0NiUgPSBPcHRpYyBOZXJ2ZSBPc2NpbGxvc2NvcGVcbiAgICBjb25zdCBtb3NhaWNXID0gTWF0aC5yb3VuZChpbm5lci53ICogMC41NCk7XG4gICAgY29uc3Qgc2NvcGVYID0gaW5uZXIueCArIG1vc2FpY1cgKyA4O1xuICAgIGNvbnN0IHNjb3BlVyA9IGlubmVyLncgLSBtb3NhaWNXIC0gODtcblxuICAgIC8vIERyYXcgaGV4YWdvbmFsIHBob3RvcmVjZXB0b3IgbW9zYWljXG4gICAgY29uc3QgY3ggPSBpbm5lci54ICsgbW9zYWljVyAqIDAuNTtcbiAgICBjb25zdCBjeSA9IGlubmVyLnkgKyBpbm5lci5oICogMC41O1xuICAgIGNvbnN0IGhleFIgPSBjb21wYWN0ID8gNi41IDogTWF0aC5taW4oOS4yLCBpbm5lci5oICogMC4xMTUpO1xuICAgIGNvbnN0IGR4ID0gaGV4UiAqIDEuODU7XG4gICAgY29uc3QgZHkgPSBoZXhSICogMS42MjtcbiAgICBjb25zdCBjb2xzID0gY29tcGFjdCA/IDUgOiA2O1xuICAgIGNvbnN0IHJvd3MgPSBjb21wYWN0ID8gMyA6IDQ7XG5cbiAgICBjdHguc2F2ZSgpO1xuICAgIGZvciAobGV0IHIgPSAtTWF0aC5mbG9vcihyb3dzIC8gMik7IHIgPD0gTWF0aC5mbG9vcihyb3dzIC8gMik7IHIrKykge1xuICAgICAgZm9yIChsZXQgYyA9IC1NYXRoLmZsb29yKGNvbHMgLyAyKTsgYyA8PSBNYXRoLmZsb29yKGNvbHMgLyAyKTsgYysrKSB7XG4gICAgICAgIGNvbnN0IHB4ID0gY3ggKyBjICogZHggKyAociAlIDIgIT09IDAgPyBkeCAqIDAuNSA6IDApO1xuICAgICAgICBjb25zdCBweSA9IGN5ICsgciAqIGR5O1xuICAgICAgICBpZiAoXG4gICAgICAgICAgcHggPCBpbm5lci54ICsgaGV4UiB8fFxuICAgICAgICAgIHB4ID4gaW5uZXIueCArIG1vc2FpY1cgLSBoZXhSIHx8XG4gICAgICAgICAgcHkgPCBpbm5lci55ICsgaGV4UiB8fFxuICAgICAgICAgIHB5ID4gaW5uZXIueSArIGlubmVyLmggLSBoZXhSXG4gICAgICAgICkge1xuICAgICAgICAgIGNvbnRpbnVlO1xuICAgICAgICB9XG5cbiAgICAgICAgY29uc3QgaWR4ID0gTWF0aC5hYnMociAqIDcgKyBjICogMTMpO1xuICAgICAgICBjb25zdCBkaXN0RnJvbUNlbnRlciA9IE1hdGguaHlwb3QoKHB4IC0gY3gpIC8gKG1vc2FpY1cgKiAwLjUpLCAocHkgLSBjeSkgLyAoaW5uZXIuaCAqIDAuNSkpO1xuICAgICAgICBjb25zdCBpc1JvZCA9IGRpc3RGcm9tQ2VudGVyID4gMC43MjtcblxuICAgICAgICBsZXQgYmFzZUNvbG9yOiBbbnVtYmVyLCBudW1iZXIsIG51bWJlcl07XG4gICAgICAgIGxldCBnYWluOiBudW1iZXI7XG4gICAgICAgIGlmIChpc1JvZCkge1xuICAgICAgICAgIGJhc2VDb2xvciA9IFsxNDgsIDIyNiwgMjU1XTtcbiAgICAgICAgICBnYWluID0gMC4yNSArIG0ucm9kQm9vc3QgKiAwLjk1ICsgc3RhdGUuY29udHJvbHMuYXBlcnR1cmUgKiAwLjI1O1xuICAgICAgICB9IGVsc2UgaWYgKGlkeCAlIDMgPT09IDApIHtcbiAgICAgICAgICBiYXNlQ29sb3IgPSBbMjU1LCA3OCwgMTA2XTsgLy8gTC1Db25lIFJlZFxuICAgICAgICAgIGdhaW4gPSBzdGF0ZS5jb250cm9scy5jb25lUjtcbiAgICAgICAgfSBlbHNlIGlmIChpZHggJSAzID09PSAxKSB7XG4gICAgICAgICAgYmFzZUNvbG9yID0gWzUyLCAyMzIsIDE0OF07IC8vIE0tQ29uZSBHcmVlblxuICAgICAgICAgIGdhaW4gPSBzdGF0ZS5jb250cm9scy5jb25lRztcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICBiYXNlQ29sb3IgPSBbNTYsIDE4OSwgMjU1XTsgLy8gUy1Db25lIEJsdWVcbiAgICAgICAgICBnYWluID0gc3RhdGUuY29udHJvbHMuY29uZUI7XG4gICAgICAgIH1cblxuICAgICAgICAvLyBDb25lIEZsaWNrZXIgbW9kdWxhdGlvbiB3aGVuIHN0cmFpbiBpcyBoaWdoXG4gICAgICAgIGNvbnN0IGNlbGxQaGFzZSA9IHN0YXRlLnRpbWUgKiAyMiArIGlkeCAqIDEuNztcbiAgICAgICAgY29uc3QgZmxpY2tlckRyb3AgPVxuICAgICAgICAgIGguZmxpY2tlckludGVuc2l0eSA+IDAuMDVcbiAgICAgICAgICAgID8gMSAtIGguZmxpY2tlckludGVuc2l0eSAqICgwLjQ1ICsgMC41NSAqIE1hdGguc2luKGNlbGxQaGFzZSkpXG4gICAgICAgICAgICA6IDE7XG4gICAgICAgIGNvbnN0IGx1bSA9IE1hdGgubWF4KDAuMTIsIE1hdGgubWluKDEuMCwgKDAuMjIgKyBnYWluICogMC43OCkgKiBmbGlja2VyRHJvcCkpO1xuXG4gICAgICAgIGN0eC5maWxsU3R5bGUgPSBgcmdiYSgke2Jhc2VDb2xvclswXX0sICR7YmFzZUNvbG9yWzFdfSwgJHtiYXNlQ29sb3JbMl19LCAke2x1bS50b0ZpeGVkKDIpfSlgO1xuICAgICAgICBjdHguc3Ryb2tlU3R5bGUgPSBgcmdiYSgke2Jhc2VDb2xvclswXX0sICR7YmFzZUNvbG9yWzFdfSwgJHtiYXNlQ29sb3JbMl19LCAkeyhsdW0gKiAwLjU1KS50b0ZpeGVkKDIpfSlgO1xuICAgICAgICBjdHgubGluZVdpZHRoID0gMTtcblxuICAgICAgICB0aGlzLmRyYXdIZXhhZ29uKGN0eCwgcHgsIHB5LCBoZXhSICogKDAuNzYgKyBsdW0gKiAwLjE2KSk7XG4gICAgICAgIGN0eC5maWxsKCk7XG4gICAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgIH1cbiAgICB9XG4gICAgY3R4LnJlc3RvcmUoKTtcblxuICAgIC8vIFJpZ2h0IHNpZGU6IE9wdGljIE5lcnZlIE9zY2lsbG9zY29wZSBXYXZlZm9ybVxuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDQsIDEwLCAxOCwgMC43NSknO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDU2LCAxODksIDI0OCwgMC4yMiknO1xuICAgIGN0eC5saW5lV2lkdGggPSAxO1xuICAgIHRoaXMucm91bmRSZWN0KGN0eCwgc2NvcGVYLCBpbm5lci55LCBzY29wZVcsIGlubmVyLmgsIDYpO1xuICAgIGN0eC5maWxsKCk7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgLy8gQ2VudGVyIGJhc2VsaW5lXG4gICAgY29uc3QgbWlkWSA9IGlubmVyLnkgKyBpbm5lci5oICogMC41O1xuICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDE0OCwgMTYzLCAxODQsIDAuMTYpJztcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbyhzY29wZVggKyA0LCBtaWRZKTtcbiAgICBjdHgubGluZVRvKHNjb3BlWCArIHNjb3BlVyAtIDQsIG1pZFkpO1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIC8vIFNpZ25hbCB3YXZlOiBzbW9vdGggY3lhbiBzaW5lIHdoZW4gc3luY2VkLCBub2lzeSBhbWJlci9yb3NlIHdoZW4gc3RyYWluZWQgb3IgYmx1cnJ5XG4gICAgY29uc3Qgc3luY1JhdGlvID0gbS5zeW5jUGVyY2VudCAvIDEwMDtcbiAgICBjb25zdCBhbXAgPSBpbm5lci5oICogKDAuMTYgKyBzeW5jUmF0aW8gKiAwLjIyKTtcbiAgICBjb25zdCBub2lzZUFtcCA9ICgxIC0gc3luY1JhdGlvKSAqIGlubmVyLmggKiAwLjE4ICsgaC5mbGlja2VySW50ZW5zaXR5ICogaW5uZXIuaCAqIDAuMTY7XG5cbiAgICBjdHguc3Ryb2tlU3R5bGUgPVxuICAgICAgbS5zeW5jUGVyY2VudCA+PSA5MCA/ICcjMzRkMzk5JyA6IGguZmxpY2tlckludGVuc2l0eSA+IDAuMiA/ICcjZmI3MTg1JyA6ICcjMzhiZGY4JztcbiAgICBjdHgubGluZVdpZHRoID0gMS44O1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjb25zdCBzYW1wbGVzID0gNDg7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPD0gc2FtcGxlczsgaSsrKSB7XG4gICAgICBjb25zdCBmcmFjID0gaSAvIHNhbXBsZXM7XG4gICAgICBjb25zdCB4ID0gc2NvcGVYICsgNiArIGZyYWMgKiAoc2NvcGVXIC0gMTIpO1xuICAgICAgY29uc3QgdCA9IGZyYWMgKiBNYXRoLlBJICogNCAtIHN0YXRlLnRpbWUgKiA1LjI7XG4gICAgICBjb25zdCBjYXJyaWVyID0gTWF0aC5zaW4odCkgKiBhbXA7XG4gICAgICBjb25zdCBoYXJtb25pYyA9IE1hdGguc2luKHQgKiAyLjcgKyBzdGF0ZS50aW1lICogOSkgKiBub2lzZUFtcCAqIDAuNjU7XG4gICAgICBjb25zdCBqaXR0ZXIgPSBNYXRoLnNpbihpICogMTkuMyArIHN0YXRlLnRpbWUgKiAzMSkgKiBub2lzZUFtcCAqIDAuNDU7XG4gICAgICBjb25zdCB5ID0gTWF0aC5tYXgoaW5uZXIueSArIDQsIE1hdGgubWluKGlubmVyLnkgKyBpbm5lci5oIC0gNCwgbWlkWSArIGNhcnJpZXIgKyBoYXJtb25pYyArIGppdHRlcikpO1xuICAgICAgaWYgKGkgPT09IDApIGN0eC5tb3ZlVG8oeCwgeSk7XG4gICAgICBlbHNlIGN0eC5saW5lVG8oeCwgeSk7XG4gICAgfVxuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIGN0eC5maWxsU3R5bGUgPSAncmdiYSgxNDgsIDE2MywgMTg0LCAwLjcyKSc7XG4gICAgY3R4LmZvbnQgPSBgNDAwICR7Y29tcGFjdCA/IDguNSA6IDkuNX1weCAke0ZPTlRfTU9OT31gO1xuICAgIGN0eC50ZXh0QWxpZ24gPSAnbGVmdCc7XG4gICAgY3R4LmZpbGxUZXh0KCdPUFRJQyBORVJWRSBIeicsIHNjb3BlWCArIDcsIGlubmVyLnkgKyAxMSk7XG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd0R1YWxWaWV3ZmluZGVyKFxuICAgIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELFxuICAgIHJlY3Q6IFJlY3QsXG4gICAgc3RhdGU6IFNpbXVsYXRpb25TdGF0ZSxcbiAgICBjb21wYWN0OiBib29sZWFuXG4gICk6IHZvaWQge1xuICAgIGNvbnN0IGNmZyA9IGdldEFjdGl2ZUNhc2Uoc3RhdGUpO1xuICAgIGNvbnN0IG0gPSBzdGF0ZS5tZXRyaWNzO1xuICAgIGNvbnN0IHN5bmNCYWRnZSA9XG4gICAgICBzdGF0ZS5sb2NrUHJvZ3Jlc3MgPiAwLjAyXG4gICAgICAgID8gYExPQ0tJTkcgJHtNYXRoLnJvdW5kKHN0YXRlLmxvY2tQcm9ncmVzcyAqIDEwMCl9JWBcbiAgICAgICAgOiBgQ09SVEVYIFNZTkMgJHttLnN5bmNQZXJjZW50fSVgO1xuICAgIGNvbnN0IGJhZGdlQ29sb3IgPSBtLnN5bmNQZXJjZW50ID49IDkwID8gJyMzNGQzOTknIDogJyMzOGJkZjgnO1xuXG4gICAgY29uc3QgaGVhZGVySCA9IHRoaXMuZHJhd1BhbmVsRnJhbWUoXG4gICAgICBjdHgsXG4gICAgICByZWN0LFxuICAgICAgJ0xJVkUgT1BUSUNBTCBWSUVXRklOREVSJyxcbiAgICAgIHN5bmNCYWRnZSxcbiAgICAgIGJhZGdlQ29sb3IsXG4gICAgICBjb21wYWN0XG4gICAgKTtcblxuICAgIGNvbnN0IGlubmVyOiBSZWN0ID0ge1xuICAgICAgeDogcmVjdC54ICsgMTAsXG4gICAgICB5OiByZWN0LnkgKyBoZWFkZXJIICsgOCxcbiAgICAgIHc6IHJlY3QudyAtIDIwLFxuICAgICAgaDogcmVjdC5oIC0gaGVhZGVySCAtIDE2LFxuICAgIH07XG5cbiAgICAvLyBSZXNlcnZlIGJvdHRvbSBzdHJpcCBmb3IgMyBzdWItbWV0ZXJzIChGT0NVUyAvIExJR0hUIC8gQ09MT1IpICsgU3luYyBCYXJcbiAgICBjb25zdCBtZXRlckggPSBjb21wYWN0ID8gMzAgOiA0MDtcbiAgICBjb25zdCB2cEFyZWFIID0gaW5uZXIuaCAtIG1ldGVySCAtIDY7XG4gICAgY29uc3QgZ2FwID0gY29tcGFjdCA/IDggOiAxNDtcbiAgICBjb25zdCB2cFcgPSBNYXRoLmZsb29yKChpbm5lci53IC0gZ2FwKSAvIDIpO1xuICAgIGNvbnN0IHZwU2l6ZSA9IE1hdGgubWluKHZwVywgdnBBcmVhSCAtIChjb21wYWN0ID8gMTYgOiAyMikpO1xuICAgIGNvbnN0IHZwWSA9IGlubmVyLnkgKyAoY29tcGFjdCA/IDE0IDogMjApICsgTWF0aC5tYXgoMCwgKHZwQXJlYUggLSAoY29tcGFjdCA/IDE2IDogMjIpIC0gdnBTaXplKSAvIDIpO1xuXG4gICAgY29uc3QgcmF3Q2VudGVyWCA9IGlubmVyLnggKyB2cFcgKiAwLjU7XG4gICAgY29uc3QgY29ydGV4Q2VudGVyWCA9IGlubmVyLnggKyB2cFcgKyBnYXAgKyB2cFcgKiAwLjU7XG4gICAgY29uc3QgdnBDZW50ZXJZID0gdnBZICsgdnBTaXplICogMC41O1xuICAgIGNvbnN0IHJhZGl1cyA9IHZwU2l6ZSAqIDAuNDg7XG5cbiAgICAvLyBMYWJlbHMgYWJvdmUgdmlld3BvcnRzXG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHguZm9udCA9IGA3MDAgJHtjb21wYWN0ID8gOS41IDogMTF9cHggJHtGT05UX0RJU1BMQVl9YDtcbiAgICBjdHgudGV4dEFsaWduID0gJ2NlbnRlcic7XG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjZmJiZjI0JztcbiAgICBjdHguZmlsbFRleHQoJ1JBVyBSRVRJTkEgKElOVkVSVEVEICsgQkxJTkQgU1BPVCknLCByYXdDZW50ZXJYLCBpbm5lci55ICsgKGNvbXBhY3QgPyA4IDogMTEpKTtcbiAgICBjdHguZmlsbFN0eWxlID0gJyMzNGQzOTknO1xuICAgIGN0eC5maWxsVGV4dCgnVklTVUFMIENPUlRFWCAoUFJFRElDVElWRSBGSUxMKScsIGNvcnRleENlbnRlclgsIGlubmVyLnkgKyAoY29tcGFjdCA/IDggOiAxMSkpO1xuICAgIGN0eC5yZXN0b3JlKCk7XG5cbiAgICAvLyBEcmF3IExlZnQ6IFJhdyBSZXRpbmFsIEltYWdlXG4gICAgdGhpcy5kcmF3UmV0aW5hbFZpZXdwb3J0KGN0eCwgcmF3Q2VudGVyWCwgdnBDZW50ZXJZLCByYWRpdXMsIGNmZywgc3RhdGUpO1xuXG4gICAgLy8gRHJhdyBSaWdodDogVmlzdWFsIENvcnRleCBQcmVkaWN0aXZlIEZpbGxcbiAgICB0aGlzLmRyYXdDb3J0ZXhWaWV3cG9ydChjdHgsIGNvcnRleENlbnRlclgsIHZwQ2VudGVyWSwgcmFkaXVzLCBjZmcsIHN0YXRlKTtcblxuICAgIC8vIERyYXcgTG9jayBQcm9ncmVzcyBSaW5nIGFyb3VuZCBDb3J0ZXggVmlld3BvcnQgd2hlbiBzeW5jaW5nID49IDkwJVxuICAgIGlmIChzdGF0ZS5sb2NrUHJvZ3Jlc3MgPiAwLjAxKSB7XG4gICAgICBjdHguc2F2ZSgpO1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gJyMzNGQzOTknO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDQ7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKFxuICAgICAgICBjb3J0ZXhDZW50ZXJYLFxuICAgICAgICB2cENlbnRlclksXG4gICAgICAgIHJhZGl1cyArIDQsXG4gICAgICAgIC1NYXRoLlBJIC8gMixcbiAgICAgICAgLU1hdGguUEkgLyAyICsgTWF0aC5QSSAqIDIgKiBzdGF0ZS5sb2NrUHJvZ3Jlc3NcbiAgICAgICk7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICBjdHgucmVzdG9yZSgpO1xuICAgIH1cblxuICAgIC8vIEJvdHRvbSAzIGNhbGlicmF0aW9uIHN1Yi1tZXRlcnNcbiAgICBjb25zdCBtZXRlclkgPSBpbm5lci55ICsgdnBBcmVhSCArIDY7XG4gICAgdGhpcy5kcmF3U3ViTWV0ZXJzKGN0eCwgeyB4OiBpbm5lci54LCB5OiBtZXRlclksIHc6IGlubmVyLncsIGg6IG1ldGVySCB9LCBzdGF0ZSwgY29tcGFjdCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdSZXRpbmFsVmlld3BvcnQoXG4gICAgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsXG4gICAgY3g6IG51bWJlcixcbiAgICBjeTogbnVtYmVyLFxuICAgIHJhZGl1czogbnVtYmVyLFxuICAgIGNmZzogQ2FzZUNvbmZpZyxcbiAgICBzdGF0ZTogU2ltdWxhdGlvblN0YXRlXG4gICk6IHZvaWQge1xuICAgIGNvbnN0IG0gPSBzdGF0ZS5tZXRyaWNzO1xuICAgIGNvbnN0IGggPSBzdGF0ZS5oYXphcmRzO1xuXG4gICAgY3R4LnNhdmUoKTtcbiAgICAvLyBDbGlwIHRvIGNpcmN1bGFyIHJldGluYWwgdmlld2ZpbmRlclxuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHguYXJjKGN4LCBjeSwgcmFkaXVzLCAwLCBNYXRoLlBJICogMik7XG4gICAgY3R4LmNsaXAoKTtcblxuICAgIC8vIERhcmsgcmV0aW5hbCBiYWNrZ3JvdW5kIHNjYWxlZCBieSBhbWJpZW50IGxpZ2h0ICYgZXhwb3N1cmVcbiAgICBjb25zdCBiZ0x1bSA9IE1hdGgubWF4KDAuMDgsIE1hdGgubWluKDEuMCwgY2ZnLmFtYmllbnRMaWdodCAqICgwLjM1ICsgc3RhdGUuY29udHJvbHMuYXBlcnR1cmUgKiAwLjg1KSkpO1xuICAgIGNvbnN0IGJnUiA9IE1hdGgucm91bmQoMTQgKiBiZ0x1bSAqIGNmZy5hbWJpZW50VGludC5yKTtcbiAgICBjb25zdCBiZ0cgPSBNYXRoLnJvdW5kKDI0ICogYmdMdW0gKiBjZmcuYW1iaWVudFRpbnQuZyk7XG4gICAgY29uc3QgYmdCID0gTWF0aC5yb3VuZCgzOCAqIGJnTHVtICogY2ZnLmFtYmllbnRUaW50LmIpO1xuICAgIGN0eC5maWxsU3R5bGUgPSBgcmdiKCR7YmdSfSwgJHtiZ0d9LCAke2JnQn0pYDtcbiAgICBjdHguZmlsbFJlY3QoY3ggLSByYWRpdXMsIGN5IC0gcmFkaXVzLCByYWRpdXMgKiAyLCByYWRpdXMgKiAyKTtcblxuICAgIC8vIE1pY3Jvc2FjY2FkZSBwaHlzaW9sb2dpY2FsIGV5ZSB0cmVtb3IgKHJhdyByZXRpbmEgaXMgYWx3YXlzIHNsaWdodGx5IHNoYWt5ISlcbiAgICBjb25zdCBzaGFrZUFtcCA9IDEuNiArIGguc3RyYWluICogMy44O1xuICAgIGNvbnN0IHNoYWtlWCA9IE1hdGguc2luKHN0YXRlLnRpbWUgKiAzMS40KSAqIHNoYWtlQW1wICsgTWF0aC5jb3Moc3RhdGUudGltZSAqIDE3LjEpICogc2hha2VBbXAgKiAwLjU7XG4gICAgY29uc3Qgc2hha2VZID0gTWF0aC5jb3Moc3RhdGUudGltZSAqIDI3LjkpICogc2hha2VBbXA7XG5cbiAgICAvLyBBcHBseSBvcHRpY2FsIGRlZm9jdXMgYmx1clxuICAgIGNvbnN0IGJsdXJQeCA9IE1hdGgucm91bmQobS5ibHVyQW1vdW50ICogOS41ICogMTApIC8gMTA7XG4gICAgY3R4LnNhdmUoKTtcbiAgICBpZiAoYmx1clB4ID4gMC4yKSB7XG4gICAgICBjdHguZmlsdGVyID0gYGJsdXIoJHtibHVyUHh9cHgpYDtcbiAgICB9XG5cbiAgICAvLyBSYXcgcmV0aW5hbCBwcm9qZWN0aW9uIGlzIFVQU0lERS1ET1dOIChzY2FsZSgxLCAtMSkpXG4gICAgY3R4LnRyYW5zbGF0ZShjeCArIHNoYWtlWCwgY3kgKyBzaGFrZVkpO1xuICAgIGN0eC5zY2FsZSgxLCAtMSk7XG5cbiAgICBjb25zdCByYXdSZ2IgPSB7XG4gICAgICByOiBjZmcuYW1iaWVudFRpbnQuciAqICgwLjM1ICsgc3RhdGUuY29udHJvbHMuY29uZVIgKiAxLjEpLFxuICAgICAgZzogY2ZnLmFtYmllbnRUaW50LmcgKiAoMC4zNSArIHN0YXRlLmNvbnRyb2xzLmNvbmVHICogMS4xKSxcbiAgICAgIGI6IGNmZy5hbWJpZW50VGludC5iICogKDAuMzUgKyBzdGF0ZS5jb250cm9scy5jb25lQiAqIDEuMSksXG4gICAgfTtcbiAgICBjb25zdCBleHBvc3VyZUFscGhhID0gTWF0aC5tYXgoMC4xOCwgTWF0aC5taW4oMS4wLCBtLnJldGluYWxFeHBvc3VyZSAqIDAuODUgKyBtLnJvZEJvb3N0ICogMC4yNSkpO1xuICAgIGN0eC5nbG9iYWxBbHBoYSA9IGV4cG9zdXJlQWxwaGE7XG4gICAgdGhpcy5kcmF3VGFyZ2V0U2NlbmUoY3R4LCBjZmcuc2NlbmUsIHJhZGl1cyAqIDAuODIsIHJhd1JnYiwgc3RhdGUudGltZSwgZmFsc2UpO1xuICAgIGN0eC5yZXN0b3JlKCk7XG5cbiAgICAvLyBMb3ctbGlnaHQgcGhvdG9uIG5vaXNlIC8gQ29uZSBGbGlja2VyIGdyYWluXG4gICAgY29uc3Qgbm9pc2VDb3VudCA9IE1hdGgucm91bmQoKDEgLSBtLmV4cG9zdXJlU2NvcmUpICogMjggKyBoLmZsaWNrZXJJbnRlbnNpdHkgKiA0NSk7XG4gICAgaWYgKG5vaXNlQ291bnQgPiAyKSB7XG4gICAgICBjdHguZmlsbFN0eWxlID0gYHJnYmEoMTgwLCAyMzAsIDI1NSwgJHsoMC4wOCArIGguZmxpY2tlckludGVuc2l0eSAqIDAuMjIpLnRvRml4ZWQoMil9KWA7XG4gICAgICBmb3IgKGxldCBpID0gMDsgaSA8IG5vaXNlQ291bnQ7IGkrKykge1xuICAgICAgICBjb25zdCBueCA9IGN4ICsgTWF0aC5zaW4oaSAqIDkxLjcgKyBzdGF0ZS50aW1lICogMTkpICogcmFkaXVzO1xuICAgICAgICBjb25zdCBueSA9IGN5ICsgTWF0aC5jb3MoaSAqIDUzLjMgKyBzdGF0ZS50aW1lICogMjMpICogcmFkaXVzO1xuICAgICAgICBjdHguZmlsbFJlY3QobngsIG55LCAyLjIsIDIuMik7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gTGl0ZXJhbCBCbGluZCBTcG90IChPcHRpYyBEaXNjKSB2b2lkIGluIHJhdyByZXRpbmFsIGltYWdlIVxuICAgIGNvbnN0IGJzWCA9IGN4ICsgcmFkaXVzICogMC4zNDtcbiAgICBjb25zdCBic1kgPSBjeSArIHJhZGl1cyAqIDAuMjI7XG4gICAgY29uc3QgYnNSID0gcmFkaXVzICogMC4yMjtcbiAgICBjb25zdCBic0dyYWQgPSBjdHguY3JlYXRlUmFkaWFsR3JhZGllbnQoYnNYLCBic1ksIGJzUiAqIDAuMjUsIGJzWCwgYnNZLCBic1IgKiAxLjIpO1xuICAgIGJzR3JhZC5hZGRDb2xvclN0b3AoMCwgJyMwMjA0MDgnKTtcbiAgICBic0dyYWQuYWRkQ29sb3JTdG9wKDAuNzUsICdyZ2JhKDQsIDgsIDE2LCAwLjk2KScpO1xuICAgIGJzR3JhZC5hZGRDb2xvclN0b3AoMSwgJ3JnYmEoNCwgOCwgMTYsIDApJyk7XG4gICAgY3R4LmZpbGxTdHlsZSA9IGJzR3JhZDtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4LmFyYyhic1gsIGJzWSwgYnNSICogMS4yLCAwLCBNYXRoLlBJICogMik7XG4gICAgY3R4LmZpbGwoKTtcblxuICAgIC8vIFN1YnRsZSBvcHRpYyBkaXNjIG91dGxpbmUgbWFya2VyXG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMjQ0LCAxMTQsIDE4MiwgMC41NSknO1xuICAgIGN0eC5zZXRMaW5lRGFzaChbMywgM10pO1xuICAgIGN0eC5saW5lV2lkdGggPSAxLjI7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5hcmMoYnNYLCBic1ksIGJzUiAqIDAuODUsIDAsIE1hdGguUEkgKiAyKTtcbiAgICBjdHguc3Ryb2tlKCk7XG4gICAgY3R4LnNldExpbmVEYXNoKFtdKTtcblxuICAgIC8vIFB1cGlsIERpbGF0aW9uIFNwaWtlIGJsaW5kaW5nIHdoaXRlb3V0IVxuICAgIGlmIChoLmZsYXNoQmxpbmRuZXNzID4gMC4wMikge1xuICAgICAgY3R4LmZpbGxTdHlsZSA9IGByZ2JhKDI1NSwgMjUwLCAyMjUsICR7TWF0aC5taW4oMC45NSwgaC5mbGFzaEJsaW5kbmVzcyAqIDAuOTYpLnRvRml4ZWQoMil9KWA7XG4gICAgICBjdHguZmlsbFJlY3QoY3ggLSByYWRpdXMsIGN5IC0gcmFkaXVzLCByYWRpdXMgKiAyLCByYWRpdXMgKiAyKTtcbiAgICB9XG5cbiAgICBjdHgucmVzdG9yZSgpO1xuXG4gICAgLy8gVmlld3BvcnQgYmV6ZWwgcmluZ1xuICAgIGN0eC5zdHJva2VTdHlsZSA9IGguZmxhc2hCbGluZG5lc3MgPiAwLjIgPyAnI2ZlZjA4YScgOiAncmdiYSgyNTEsIDE5MSwgMzYsIDAuNTUpJztcbiAgICBjdHgubGluZVdpZHRoID0gMjtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4LmFyYyhjeCwgY3ksIHJhZGl1cywgMCwgTWF0aC5QSSAqIDIpO1xuICAgIGN0eC5zdHJva2UoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd0NvcnRleFZpZXdwb3J0KFxuICAgIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELFxuICAgIGN4OiBudW1iZXIsXG4gICAgY3k6IG51bWJlcixcbiAgICByYWRpdXM6IG51bWJlcixcbiAgICBjZmc6IENhc2VDb25maWcsXG4gICAgc3RhdGU6IFNpbXVsYXRpb25TdGF0ZVxuICApOiB2b2lkIHtcbiAgICBjb25zdCBtID0gc3RhdGUubWV0cmljcztcbiAgICBjb25zdCBoID0gc3RhdGUuaGF6YXJkcztcblxuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5hcmMoY3gsIGN5LCByYWRpdXMsIDAsIE1hdGguUEkgKiAyKTtcbiAgICBjdHguY2xpcCgpO1xuXG4gICAgLy8gQ2xlYW4gbmV1cmFsIGRhcmsgY2FudmFzXG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjMDcxMTFmJztcbiAgICBjdHguZmlsbFJlY3QoY3ggLSByYWRpdXMsIGN5IC0gcmFkaXVzLCByYWRpdXMgKiAyLCByYWRpdXMgKiAyKTtcblxuICAgIC8vIENvcnRleCBzdGFiaWxpemVzIHRyZW1vciBhbmQgcmVkdWNlcyByZXNpZHVhbCBibHVyIHNsaWdodGx5IGFzIG5ldXJhbCBzeW5jIGNsaW1ic1xuICAgIGNvbnN0IGNvcnRleEJsdXIgPSBNYXRoLm1heCgwLCBtLmJsdXJBbW91bnQgKiAoMSAtIG0uYmxpbmRTcG90RmlsbCAqIDAuMzIpKSAqIDcuNTtcbiAgICBjdHguc2F2ZSgpO1xuICAgIGlmIChjb3J0ZXhCbHVyID4gMC4yNSkge1xuICAgICAgY3R4LmZpbHRlciA9IGBibHVyKCR7Y29ydGV4Qmx1ci50b0ZpeGVkKDEpfXB4KWA7XG4gICAgfVxuICAgIGN0eC50cmFuc2xhdGUoY3gsIGN5KTtcbiAgICAvLyBVcHJpZ2h0ISBWaXN1YWwgY29ydGV4IGZsaXBzIHJldGluYWwgaW1hZ2UgcmlnaHQtc2lkZS11cFxuICAgIGNvbnN0IGFscGhhID0gTWF0aC5tYXgoMC4yNCwgTWF0aC5taW4oMS4wLCAwLjM1ICsgbS5leHBvc3VyZVNjb3JlICogMC42NSArIG0ucm9kQm9vc3QgKiAwLjIpKTtcbiAgICBjdHguZ2xvYmFsQWxwaGEgPSBhbHBoYTtcbiAgICB0aGlzLmRyYXdUYXJnZXRTY2VuZShjdHgsIGNmZy5zY2VuZSwgcmFkaXVzICogMC44MiwgbS5wZXJjZWl2ZWRSZ2IsIHN0YXRlLnRpbWUsIHRydWUpO1xuICAgIGN0eC5yZXN0b3JlKCk7XG5cbiAgICAvLyBCbGluZCBTcG90IFByZWRpY3RpdmUgRmlsbCBvdmVybGF5IChpbnZlcnRlZCBZIG1hcHMgKzAuMjIgb24gcmV0aW5hIHRvIC0wLjIyIGluIHVwcmlnaHQgY29ydGV4KVxuICAgIGNvbnN0IGJzWCA9IGN4ICsgcmFkaXVzICogMC4zNDtcbiAgICBjb25zdCBic1kgPSBjeSAtIHJhZGl1cyAqIDAuMjI7XG4gICAgY29uc3QgYnNSID0gcmFkaXVzICogMC4yMjtcblxuICAgIGlmIChtLmJsaW5kU3BvdEZpbGwgPCAwLjk2KSB7XG4gICAgICAvLyBNYXNrIG91dCB1bi1yZWNvbnN0cnVjdGVkIGNlbnRlciBwcm9wb3J0aW9uYWxseSB0byAoMSAtIGJsaW5kU3BvdEZpbGwpXG4gICAgICBjb25zdCBtYXNrQWxwaGEgPSAoMSAtIG0uYmxpbmRTcG90RmlsbCkgKiAwLjg4O1xuICAgICAgY3R4LmZpbGxTdHlsZSA9IGByZ2JhKDYsIDE1LCAyOCwgJHttYXNrQWxwaGEudG9GaXhlZCgyKX0pYDtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMoYnNYLCBic1ksIGJzUiwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LmZpbGwoKTtcblxuICAgICAgLy8gUHJlZGljdGl2ZSBuZXVyYWwgaW50ZXJwb2xhdGlvbiBtZXNoIGxpbmVzXG4gICAgICBjdHguc2F2ZSgpO1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gYHJnYmEoNTYsIDI0MiwgMjU1LCAkeygwLjM1ICsgbS5ibGluZFNwb3RGaWxsICogMC41KS50b0ZpeGVkKDIpfSlgO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDE7XG4gICAgICBjdHguc2V0TGluZURhc2goWzIsIDNdKTtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMoYnNYLCBic1ksIGJzUiwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgICAvLyBSb3RhdGluZyBuZXVyYWwgcmVjb25zdHJ1Y3Rpb24gc3dlZXBcbiAgICAgIGNvbnN0IGFuZyA9IHN0YXRlLnRpbWUgKiAyLjY7XG4gICAgICBjdHguc2V0TGluZURhc2goW10pO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4Lm1vdmVUbyhic1ggLSBNYXRoLmNvcyhhbmcpICogYnNSLCBic1kgLSBNYXRoLnNpbihhbmcpICogYnNSKTtcbiAgICAgIGN0eC5saW5lVG8oYnNYICsgTWF0aC5jb3MoYW5nKSAqIGJzUiwgYnNZICsgTWF0aC5zaW4oYW5nKSAqIGJzUik7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICBjdHgucmVzdG9yZSgpO1xuICAgIH0gZWxzZSB7XG4gICAgICAvLyBMb2NrZWQhIENyaXNwIHN1YnRsZSBlbWVyYWxkIGNvbmZpcm1hdGlvbiByaW5nXG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSg1MiwgMjExLCAxNTMsIDAuNTUpJztcbiAgICAgIGN0eC5saW5lV2lkdGggPSAxLjQ7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKGJzWCwgYnNZLCBic1IsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICB9XG5cbiAgICAvLyBSZXNpZHVhbCBmbGFzaCBnbGFyZSBpbiBjb3J0ZXggKHNsaWdodGx5IGF0dGVudWF0ZWQgdnMgcmF3IHJldGluYSlcbiAgICBpZiAoaC5mbGFzaEJsaW5kbmVzcyA+IDAuMDUpIHtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBgcmdiYSgyNTUsIDI0OCwgMjIwLCAke01hdGgubWluKDAuNzUsIGguZmxhc2hCbGluZG5lc3MgKiAwLjcyKS50b0ZpeGVkKDIpfSlgO1xuICAgICAgY3R4LmZpbGxSZWN0KGN4IC0gcmFkaXVzLCBjeSAtIHJhZGl1cywgcmFkaXVzICogMiwgcmFkaXVzICogMik7XG4gICAgfVxuXG4gICAgY3R4LnJlc3RvcmUoKTtcblxuICAgIC8vIEJlemVsIHJpbmdcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSBtLnN5bmNQZXJjZW50ID49IDkwID8gJyMzNGQzOTknIDogJ3JnYmEoNTYsIDI0MiwgMjU1LCAwLjU4KSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IG0uc3luY1BlcmNlbnQgPj0gOTAgPyAyLjYgOiAyO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHguYXJjKGN4LCBjeSwgcmFkaXVzLCAwLCBNYXRoLlBJICogMik7XG4gICAgY3R4LnN0cm9rZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3VGFyZ2V0U2NlbmUoXG4gICAgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsXG4gICAgc2NlbmU6IFRhcmdldFNjZW5lSWQsXG4gICAgcjogbnVtYmVyLFxuICAgIHJnYjogeyByOiBudW1iZXI7IGc6IG51bWJlcjsgYjogbnVtYmVyIH0sXG4gICAgdGltZTogbnVtYmVyLFxuICAgIGlzQ29ydGV4OiBib29sZWFuXG4gICk6IHZvaWQge1xuICAgIGNvbnN0IHRpbnQgPSAoY3I6IG51bWJlciwgY2c6IG51bWJlciwgY2I6IG51bWJlciwgYSA9IDEpOiBzdHJpbmcgPT4ge1xuICAgICAgY29uc3QgcnIgPSBNYXRoLm1pbigyNTUsIE1hdGgubWF4KDAsIE1hdGgucm91bmQoY3IgKiByZ2IucikpKTtcbiAgICAgIGNvbnN0IGdnID0gTWF0aC5taW4oMjU1LCBNYXRoLm1heCgwLCBNYXRoLnJvdW5kKGNnICogcmdiLmcpKSk7XG4gICAgICBjb25zdCBiYiA9IE1hdGgubWluKDI1NSwgTWF0aC5tYXgoMCwgTWF0aC5yb3VuZChjYiAqIHJnYi5iKSkpO1xuICAgICAgcmV0dXJuIGByZ2JhKCR7cnJ9LCAke2dnfSwgJHtiYn0sICR7YX0pYDtcbiAgICB9O1xuXG4gICAgLy8gU3VidGxlIGNyb3NzaGFpciBndWlkZXNcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSB0aW50KDkwLCAxODAsIDIxMCwgMC4yNSk7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDE7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5tb3ZlVG8oLXIsIDApO1xuICAgIGN0eC5saW5lVG8ociwgMCk7XG4gICAgY3R4Lm1vdmVUbygwLCAtcik7XG4gICAgY3R4LmxpbmVUbygwLCByKTtcbiAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICBpZiAoc2NlbmUgPT09ICdteW9waWFfcmluZ3MnKSB7XG4gICAgICAvLyBDb25jZW50cmljIExhbmRvbHQtQyBvcHRpY2FsIHRlc3QgcmluZ3MgKyBjcmlzcCBkaXJlY3Rpb25hbCBhcnJvd1xuICAgICAgY29uc3QgcmluZ3MgPSBbMC44NSwgMC41OCwgMC4zMl07XG4gICAgICByaW5ncy5mb3JFYWNoKChmLCBpZHgpID0+IHtcbiAgICAgICAgY3R4LnN0cm9rZVN0eWxlID0gaWR4ID09PSAxID8gdGludCgyNTUsIDE5NiwgNjQpIDogdGludCg2NCwgMjMyLCAyNTUpO1xuICAgICAgICBjdHgubGluZVdpZHRoID0gciAqIDAuMDg1O1xuICAgICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICAgIGNvbnN0IGdhcEFuZ2xlID0gaWR4ICogMS42ICsgMC4zO1xuICAgICAgICBjdHguYXJjKDAsIDAsIHIgKiBmLCBnYXBBbmdsZSArIDAuMzUsIGdhcEFuZ2xlICsgTWF0aC5QSSAqIDIgLSAwLjM1KTtcbiAgICAgICAgY3R4LnN0cm9rZSgpO1xuICAgICAgfSk7XG4gICAgICAvLyBUb3Agb3JpZW50YXRpb24gdHJpYW5nbGUgKGNsZWFybHkgc2hvd3MgdXBzaWRlLWRvd24gdnMgdXByaWdodCEpXG4gICAgICBjdHguZmlsbFN0eWxlID0gdGludCgyNTUsIDk2LCAxNTApO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4Lm1vdmVUbygwLCAtciAqIDAuOTQpO1xuICAgICAgY3R4LmxpbmVUbygtciAqIDAuMTQsIC1yICogMC43Mik7XG4gICAgICBjdHgubGluZVRvKHIgKiAwLjE0LCAtciAqIDAuNzIpO1xuICAgICAgY3R4LmNsb3NlUGF0aCgpO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICB9IGVsc2UgaWYgKHNjZW5lID09PSAnaHlwZXJvcGlhX3Zlcm5pZXInKSB7XG4gICAgICAvLyBQcmVjaXNpb24gZ2VvbWV0cmljIHZlcm5pZXIgcHJpc20gJiB0d2luIGFsaWdubWVudCBjaGV2cm9uc1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gdGludCg2NCwgMjMyLCAyNTUpO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDIuNDtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5tb3ZlVG8oMCwgLXIgKiAwLjc4KTtcbiAgICAgIGN0eC5saW5lVG8ociAqIDAuNzIsIHIgKiAwLjU0KTtcbiAgICAgIGN0eC5saW5lVG8oLXIgKiAwLjcyLCByICogMC41NCk7XG4gICAgICBjdHguY2xvc2VQYXRoKCk7XG4gICAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAgIC8vIElubmVyIHNwbGl0LWxpbmUgdmVybmllciBiYXJzXG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSB0aW50KDI1NSwgMTk2LCA2NCk7XG4gICAgICBjdHgubGluZVdpZHRoID0gMztcbiAgICAgIGZvciAobGV0IGkgPSAtMzsgaSA8PSAzOyBpKyspIHtcbiAgICAgICAgY29uc3QgeSA9IGkgKiByICogMC4xNTtcbiAgICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgICBjdHgubW92ZVRvKC1yICogMC4zMiwgeSk7XG4gICAgICAgIGN0eC5saW5lVG8oLXIgKiAwLjA2LCB5KTtcbiAgICAgICAgY3R4Lm1vdmVUbyhyICogMC4wNiwgeSk7XG4gICAgICAgIGN0eC5saW5lVG8ociAqIDAuMzIsIHkpO1xuICAgICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICB9XG4gICAgICAvLyBDcm93biBkaWFtb25kIGF0IHRvcFxuICAgICAgY3R4LmZpbGxTdHlsZSA9IHRpbnQoMjQ0LCAxMTQsIDE4Mik7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKDAsIC1yICogMC43OCwgciAqIDAuMSwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICB9IGVsc2UgaWYgKHNjZW5lID09PSAnbmlnaHRfbW90aCcpIHtcbiAgICAgIC8vIE5vY3R1cm5hbCBnZW9tZXRyaWMgbHVuYXIgbW90aCAmIHN0YXJmaWVsZCBuYXZpZ2F0aW9uIHJldGljbGVcbiAgICAgIGNvbnN0IGZsYXAgPSBNYXRoLnNpbih0aW1lICogMy4yKSAqIDAuMDY7XG4gICAgICBjdHguZmlsbFN0eWxlID0gdGludCg5MCwgMjI4LCAyNTUsIDAuODUpO1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gdGludCgxODAsIDI1MCwgMjU1KTtcbiAgICAgIGN0eC5saW5lV2lkdGggPSAxLjg7XG5cbiAgICAgIC8vIFVwcGVyIHdpbmdzXG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHgubW92ZVRvKDAsIC1yICogMC4xMik7XG4gICAgICBjdHgubGluZVRvKC1yICogKDAuNzggKyBmbGFwKSwgLXIgKiAwLjQ1KTtcbiAgICAgIGN0eC5saW5lVG8oLXIgKiAwLjUyLCByICogMC4xMik7XG4gICAgICBjdHguY2xvc2VQYXRoKCk7XG4gICAgICBjdHguZmlsbCgpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHgubW92ZVRvKDAsIC1yICogMC4xMik7XG4gICAgICBjdHgubGluZVRvKHIgKiAoMC43OCArIGZsYXApLCAtciAqIDAuNDUpO1xuICAgICAgY3R4LmxpbmVUbyhyICogMC41MiwgciAqIDAuMTIpO1xuICAgICAgY3R4LmNsb3NlUGF0aCgpO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICAgIGN0eC5zdHJva2UoKTtcblxuICAgICAgLy8gTG93ZXIgd2luZ3NcbiAgICAgIGN0eC5maWxsU3R5bGUgPSB0aW50KDY0LCAyMTAsIDE3MCwgMC44KTtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5tb3ZlVG8oMCwgciAqIDAuMDUpO1xuICAgICAgY3R4LmxpbmVUbygtciAqIDAuNDgsIHIgKiAwLjU2KTtcbiAgICAgIGN0eC5saW5lVG8oLXIgKiAwLjEyLCByICogMC4zNCk7XG4gICAgICBjdHguY2xvc2VQYXRoKCk7XG4gICAgICBjdHguZmlsbCgpO1xuXG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHgubW92ZVRvKDAsIHIgKiAwLjA1KTtcbiAgICAgIGN0eC5saW5lVG8ociAqIDAuNDgsIHIgKiAwLjU2KTtcbiAgICAgIGN0eC5saW5lVG8ociAqIDAuMTIsIHIgKiAwLjM0KTtcbiAgICAgIGN0eC5jbG9zZVBhdGgoKTtcbiAgICAgIGN0eC5maWxsKCk7XG5cbiAgICAgIC8vIENyZXNjZW50IG1vb24gYXQgdG9wXG4gICAgICBjdHguZmlsbFN0eWxlID0gdGludCgyMzUsIDI0OCwgMjU1KTtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMoMCwgLXIgKiAwLjY4LCByICogMC4xNCwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICB9IGVsc2UgaWYgKHNjZW5lID09PSAnY29sb3JfbW9uZHJpYW4nKSB7XG4gICAgICAvLyBDb2xvci1Db25zdGFuY3kgTW9uZHJpYW4gQ2hyb21hdGljIFRpbGVzICsgTmV1dHJhbCBXaGl0ZSBDZW50ZXIgUGF0Y2hcbiAgICAgIGNvbnN0IHMgPSByICogMC40MjtcbiAgICAgIGNvbnN0IHRpbGVzOiBBcnJheTxbbnVtYmVyLCBudW1iZXIsIG51bWJlciwgbnVtYmVyLCBudW1iZXIsIG51bWJlciwgbnVtYmVyXT4gPSBbXG4gICAgICAgIFstcyAqIDEuNDUsIC1zICogMS40NSwgcyAqIDEuMzUsIHMgKiAxLjM1LCAyMzUsIDcyLCAxMDJdLCAvLyBSZWRcbiAgICAgICAgW3MgKiAwLjEsIC1zICogMS40NSwgcyAqIDEuMzUsIHMgKiAxLjM1LCA1OCwgMjE4LCAxNDVdLCAvLyBHcmVlblxuICAgICAgICBbLXMgKiAxLjQ1LCBzICogMC4xLCBzICogMS4zNSwgcyAqIDEuMzUsIDYyLCAxNjgsIDI1NV0sIC8vIEJsdWVcbiAgICAgICAgW3MgKiAwLjEsIHMgKiAwLjEsIHMgKiAxLjM1LCBzICogMS4zNSwgMjUwLCAyMDQsIDY1XSwgLy8gQW1iZXJcbiAgICAgIF07XG4gICAgICBmb3IgKGNvbnN0IFt4LCB5LCB3LCBoLCBjciwgY2csIGNiXSBvZiB0aWxlcykge1xuICAgICAgICBjdHguZmlsbFN0eWxlID0gdGludChjciwgY2csIGNiLCAwLjkyKTtcbiAgICAgICAgY3R4LmZpbGxSZWN0KHgsIHksIHcsIGgpO1xuICAgICAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSg2LCAxMiwgMjIsIDAuODUpJztcbiAgICAgICAgY3R4LmxpbmVXaWR0aCA9IDIuNTtcbiAgICAgICAgY3R4LnN0cm9rZVJlY3QoeCwgeSwgdywgaCk7XG4gICAgICB9XG4gICAgICAvLyBDZW50ZXIgbmV1dHJhbCB3aGl0ZSByZWZlcmVuY2UgZGlhbW9uZCAodHVybnMgcHVyZSB3aGl0ZSB3aGVuIFJHQiBjb25lcyBjYW5jZWwgYW1iaWVudCB0aW50ISlcbiAgICAgIGN0eC5maWxsU3R5bGUgPSB0aW50KDIzOCwgMjM4LCAyMzgsIDEpO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4Lm1vdmVUbygwLCAtcyAqIDAuODUpO1xuICAgICAgY3R4LmxpbmVUbyhzICogMC44NSwgMCk7XG4gICAgICBjdHgubGluZVRvKDAsIHMgKiAwLjg1KTtcbiAgICAgIGN0eC5saW5lVG8oLXMgKiAwLjg1LCAwKTtcbiAgICAgIGN0eC5jbG9zZVBhdGgoKTtcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSAnIzA3MTAxYyc7XG4gICAgICBjdHgubGluZVdpZHRoID0gMi41O1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgIH0gZWxzZSB7XG4gICAgICAvLyBDYXNlIDU6IEZ1bGwgQ29ydGV4IE5ldXJhbCBNYW5kYWxhIChjcm9zc2VzIGRpcmVjdGx5IG92ZXIgYmxpbmQgc3BvdCEpXG4gICAgICBjb25zdCBwZXRhbHMgPSA4O1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gdGludCg1NiwgMjQyLCAyNTUpO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDIuMjtcbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgcGV0YWxzOyBpKyspIHtcbiAgICAgICAgY29uc3QgYSA9IChpIC8gcGV0YWxzKSAqIE1hdGguUEkgKiAyICsgKGlzQ29ydGV4ID8gdGltZSAqIDAuMjUgOiAtdGltZSAqIDAuMjUpO1xuICAgICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICAgIGN0eC5lbGxpcHNlKFxuICAgICAgICAgIE1hdGguY29zKGEpICogciAqIDAuNDIsXG4gICAgICAgICAgTWF0aC5zaW4oYSkgKiByICogMC40MixcbiAgICAgICAgICByICogMC4zMixcbiAgICAgICAgICByICogMC4xMyxcbiAgICAgICAgICBhLFxuICAgICAgICAgIDAsXG4gICAgICAgICAgTWF0aC5QSSAqIDJcbiAgICAgICAgKTtcbiAgICAgICAgY3R4LnN0cm9rZSgpO1xuICAgICAgfVxuICAgICAgLy8gQ2hyb21hdGljIHRyaWFkIHJpbmdzXG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSB0aW50KDI1NSwgODQsIDEyNCk7XG4gICAgICBjdHgubGluZVdpZHRoID0gMi42O1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYygwLCAwLCByICogMC43MiwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSB0aW50KDI1MCwgMjA0LCA2NSk7XG4gICAgICBjdHgubGluZVdpZHRoID0gMi4yO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYygwLCAwLCByICogMC40NiwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgICAvLyBDb3JlIGlyaXMgZXllIGdseXBoXG4gICAgICBjdHguZmlsbFN0eWxlID0gdGludCgyNDAsIDI0OCwgMjU1KTtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMoMCwgMCwgciAqIDAuMTYsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBkcmF3U3ViTWV0ZXJzKFxuICAgIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELFxuICAgIHJlY3Q6IFJlY3QsXG4gICAgc3RhdGU6IFNpbXVsYXRpb25TdGF0ZSxcbiAgICBjb21wYWN0OiBib29sZWFuXG4gICk6IHZvaWQge1xuICAgIGNvbnN0IG0gPSBzdGF0ZS5tZXRyaWNzO1xuICAgIGNvbnN0IG1ldGVycyA9IFtcbiAgICAgIHsgbGFiZWw6ICdGT0NVUycsIHZhbDogbS5mb2N1c1Njb3JlLCBjb2xvcjogJyMzOGJkZjgnIH0sXG4gICAgICB7IGxhYmVsOiAnTElHSFQnLCB2YWw6IG0uZXhwb3N1cmVTY29yZSwgY29sb3I6ICcjZmJiZjI0JyB9LFxuICAgICAgeyBsYWJlbDogJ0NPTE9SJywgdmFsOiBtLmNvbG9yU2NvcmUsIGNvbG9yOiAnI2Y0NzJiNicgfSxcbiAgICAgIHsgbGFiZWw6ICdTWU5DJywgdmFsOiBtLnN5bmNQZXJjZW50IC8gMTAwLCBjb2xvcjogbS5zeW5jUGVyY2VudCA+PSA5MCA/ICcjMzRkMzk5JyA6ICcjMjJkM2VlJyB9LFxuICAgIF07XG5cbiAgICBjb25zdCBnYXAgPSA4O1xuICAgIGNvbnN0IGl0ZW1XID0gKHJlY3QudyAtIGdhcCAqIChtZXRlcnMubGVuZ3RoIC0gMSkpIC8gbWV0ZXJzLmxlbmd0aDtcblxuICAgIGN0eC5zYXZlKCk7XG4gICAgbWV0ZXJzLmZvckVhY2goKGl0ZW0sIGkpID0+IHtcbiAgICAgIGNvbnN0IHggPSByZWN0LnggKyBpICogKGl0ZW1XICsgZ2FwKTtcbiAgICAgIGNvbnN0IHkgPSByZWN0Lnk7XG4gICAgICBjb25zdCBwY3QgPSBNYXRoLnJvdW5kKGl0ZW0udmFsICogMTAwKTtcblxuICAgICAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDEyLCAyNCwgNDIsIDAuODUpJztcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDU2LCAxODksIDI0OCwgMC4yKSc7XG4gICAgICBjdHgubGluZVdpZHRoID0gMTtcbiAgICAgIHRoaXMucm91bmRSZWN0KGN0eCwgeCwgeSwgaXRlbVcsIHJlY3QuaCwgNSk7XG4gICAgICBjdHguZmlsbCgpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgICBjdHguZm9udCA9IGA3MDAgJHtjb21wYWN0ID8gOSA6IDEwfXB4ICR7Rk9OVF9NT05PfWA7XG4gICAgICBjdHgudGV4dEJhc2VsaW5lID0gJ3RvcCc7XG4gICAgICBjdHgudGV4dEFsaWduID0gJ2xlZnQnO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9ICcjY2JkNWUxJztcbiAgICAgIGN0eC5maWxsVGV4dChpdGVtLmxhYmVsLCB4ICsgNywgeSArIChjb21wYWN0ID8gNCA6IDYpKTtcblxuICAgICAgY3R4LnRleHRBbGlnbiA9ICdyaWdodCc7XG4gICAgICBjdHguZmlsbFN0eWxlID0gaXRlbS5jb2xvcjtcbiAgICAgIGN0eC5maWxsVGV4dChgJHtwY3R9JWAsIHggKyBpdGVtVyAtIDcsIHkgKyAoY29tcGFjdCA/IDQgOiA2KSk7XG5cbiAgICAgIC8vIEJhciB0cmFja1xuICAgICAgY29uc3QgYmFyWSA9IHkgKyByZWN0LmggLSAoY29tcGFjdCA/IDkgOiAxMik7XG4gICAgICBjb25zdCBiYXJIID0gY29tcGFjdCA/IDUgOiA2O1xuICAgICAgY29uc3QgYmFyVyA9IGl0ZW1XIC0gMTQ7XG4gICAgICBjdHguZmlsbFN0eWxlID0gJ3JnYmEoMzAsIDQxLCA1OSwgMC45KSc7XG4gICAgICB0aGlzLnJvdW5kUmVjdChjdHgsIHggKyA3LCBiYXJZLCBiYXJXLCBiYXJILCAzKTtcbiAgICAgIGN0eC5maWxsKCk7XG5cbiAgICAgIGN0eC5maWxsU3R5bGUgPSBpdGVtLmNvbG9yO1xuICAgICAgdGhpcy5yb3VuZFJlY3QoY3R4LCB4ICsgNywgYmFyWSwgTWF0aC5tYXgoMiwgYmFyVyAqIGl0ZW0udmFsKSwgYmFySCwgMyk7XG4gICAgICBjdHguZmlsbCgpO1xuICAgIH0pO1xuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdGbGFzaFdhcm5pbmdPdmVybGF5KFxuICAgIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELFxuICAgIHc6IG51bWJlcixcbiAgICBfaDogbnVtYmVyLFxuICAgIHN0YXRlOiBTaW11bGF0aW9uU3RhdGVcbiAgKTogdm9pZCB7XG4gICAgY29uc3QgcHVsc2UgPSAwLjUgKyAwLjUgKiBNYXRoLnNpbihzdGF0ZS50aW1lICogMjQpO1xuICAgIGN0eC5zYXZlKCk7XG4gICAgY29uc3QgYmFubmVyVyA9IE1hdGgubWluKDM0MCwgdyAtIDMyKTtcbiAgICBjb25zdCBieCA9ICh3IC0gYmFubmVyVykgLyAyO1xuICAgIGNvbnN0IGJ5ID0gMTg7XG4gICAgY3R4LmZpbGxTdHlsZSA9IGByZ2JhKDI1MSwgMTkxLCAzNiwgJHsoMC4xOCArIHB1bHNlICogMC4yKS50b0ZpeGVkKDIpfSlgO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9ICcjZmRlMDQ3JztcbiAgICBjdHgubGluZVdpZHRoID0gMS44O1xuICAgIHRoaXMucm91bmRSZWN0KGN0eCwgYngsIGJ5LCBiYW5uZXJXLCAzMCwgNik7XG4gICAgY3R4LmZpbGwoKTtcbiAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICBjdHguZmlsbFN0eWxlID0gJyNmZWYwOGEnO1xuICAgIGN0eC5mb250ID0gYDcwMCAxMnB4ICR7Rk9OVF9ESVNQTEFZfWA7XG4gICAgY3R4LnRleHRBbGlnbiA9ICdjZW50ZXInO1xuICAgIGN0eC50ZXh0QmFzZWxpbmUgPSAnbWlkZGxlJztcbiAgICBjdHguZmlsbFRleHQoJyEgUFVQSUwgRElMQVRJT04gU1BJS0UgXHUyMDE0IE5BUlJPVyBJUklTIE9SIFNUQUJJTElaRSAhJywgdyAvIDIsIGJ5ICsgMTUpO1xuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdIZXhhZ29uKFxuICAgIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELFxuICAgIGN4OiBudW1iZXIsXG4gICAgY3k6IG51bWJlcixcbiAgICByOiBudW1iZXJcbiAgKTogdm9pZCB7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgNjsgaSsrKSB7XG4gICAgICBjb25zdCBhID0gKE1hdGguUEkgLyAzKSAqIGkgLSBNYXRoLlBJIC8gNjtcbiAgICAgIGNvbnN0IHggPSBjeCArIE1hdGguY29zKGEpICogcjtcbiAgICAgIGNvbnN0IHkgPSBjeSArIE1hdGguc2luKGEpICogcjtcbiAgICAgIGlmIChpID09PSAwKSBjdHgubW92ZVRvKHgsIHkpO1xuICAgICAgZWxzZSBjdHgubGluZVRvKHgsIHkpO1xuICAgIH1cbiAgICBjdHguY2xvc2VQYXRoKCk7XG4gIH1cblxuICBwcml2YXRlIHJvdW5kUmVjdChcbiAgICBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCxcbiAgICB4OiBudW1iZXIsXG4gICAgeTogbnVtYmVyLFxuICAgIHc6IG51bWJlcixcbiAgICBoOiBudW1iZXIsXG4gICAgcjogbnVtYmVyXG4gICk6IHZvaWQge1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgucm91bmRSZWN0KHgsIHksIHcsIGgsIHIpO1xuICB9XG59XG4iLCAiaW1wb3J0IHsgbG9hZFN0YXRlLCBzYXZlU3RhdGUgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcbmltcG9ydCB7IExhYkF1ZGlvIH0gZnJvbSAnLi9hdWRpbyc7XG5pbXBvcnQgeyBDQUxJQlJBVElPTl9DQVNFUyB9IGZyb20gJy4vY2FzZXMnO1xuaW1wb3J0IHsgTGFiUmVuZGVyZXIgfSBmcm9tICcuL3JlbmRlcmVyJztcbmltcG9ydCB7XG4gIGNyZWF0ZUluaXRpYWxTdGF0ZSxcbiAgZ2V0QWN0aXZlQ2FzZSxcbiAgbG9hZENhc2UsXG4gIHNldENvbnRyb2xWYWx1ZXMsXG4gIHN0ZXBTaW11bGF0aW9uLFxuICB0cmlnZ2VyU3RhYmlsaXplLFxufSBmcm9tICcuL3NpbXVsYXRpb24nO1xuaW1wb3J0IHsgT3B0aWNzQ29udHJvbHMsIFNpbXVsYXRpb25TdGF0ZSB9IGZyb20gJy4vdHlwZXMnO1xuXG5jb25zdCBCRVNUX1NDT1JFX0tFWSA9ICdyZXRpbmFsX2lsbHVzaW9uX2xhYl9iZXN0X3YxJztcblxuY2xhc3MgUmV0aW5hbExhYkFwcCB7XG4gIHByaXZhdGUgc3RhdGU6IFNpbXVsYXRpb25TdGF0ZTtcbiAgcHJpdmF0ZSByZW5kZXJlcjogTGFiUmVuZGVyZXI7XG4gIHByaXZhdGUgYXVkaW86IExhYkF1ZGlvO1xuICBwcml2YXRlIHBhdXNlZCA9IGZhbHNlO1xuICBwcml2YXRlIGxhc3RUcyA9IDA7XG4gIHByaXZhdGUgcmFmSWQgPSAwO1xuICBwcml2YXRlIGtleXNIZWxkID0gbmV3IFNldDxzdHJpbmc+KCk7XG4gIHByaXZhdGUgbGFzdEdhbWVwYWRTdGFiaWxpemUgPSBmYWxzZTtcblxuICAvLyBET00gRWxlbWVudHNcbiAgcHJpdmF0ZSBjYW52YXNXcmFwOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBjYW52YXM6IEhUTUxDYW52YXNFbGVtZW50O1xuICBwcml2YXRlIHRpdGxlT3ZlcmxheTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgbW9kYWxPdmVybGF5OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBjb25zb2xlUGFuZWw6IEhUTUxFbGVtZW50O1xuXG4gIC8vIEhVRCBFbGVtZW50c1xuICBwcml2YXRlIGh1ZENhc2VCYWRnZTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgaHVkQ2FzZVRpdGxlOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBodWRCcmllZlRleHQ6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGh1ZFNjb3JlOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5NdXRlOiBIVE1MQnV0dG9uRWxlbWVudDtcblxuICAvLyBDb250cm9sIElucHV0c1xuICBwcml2YXRlIHNsQXBlcnR1cmU6IEhUTUxJbnB1dEVsZW1lbnQ7XG4gIHByaXZhdGUgc2xDdXJ2YXR1cmU6IEhUTUxJbnB1dEVsZW1lbnQ7XG4gIHByaXZhdGUgc2xDb25lUjogSFRNTElucHV0RWxlbWVudDtcbiAgcHJpdmF0ZSBzbENvbmVHOiBIVE1MSW5wdXRFbGVtZW50O1xuICBwcml2YXRlIHNsQ29uZUI6IEhUTUxJbnB1dEVsZW1lbnQ7XG4gIHByaXZhdGUgdmFsQXBlcnR1cmU6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHZhbEN1cnZhdHVyZTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgdmFsQ29uZVI6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHZhbENvbmVHOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSB2YWxDb25lQjogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuU3RhYmlsaXplOiBIVE1MQnV0dG9uRWxlbWVudDtcblxuICAvLyBNb2RhbCBFbGVtZW50c1xuICBwcml2YXRlIG1vZGFsVGFnOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBtb2RhbFRpdGxlOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBtb2RhbEluc2lnaHQ6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIG1vZGFsU3RhdHM6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGJ0bk1vZGFsQWN0aW9uOiBIVE1MQnV0dG9uRWxlbWVudDtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICB0aGlzLmNhbnZhc1dyYXAgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY2FudmFzLXdyYXAnKSE7XG4gICAgdGhpcy5jYW52YXMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbGFiLWNhbnZhcycpIGFzIEhUTUxDYW52YXNFbGVtZW50O1xuICAgIHRoaXMudGl0bGVPdmVybGF5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RpdGxlLW92ZXJsYXknKSE7XG4gICAgdGhpcy5tb2RhbE92ZXJsYXkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbW9kYWwtb3ZlcmxheScpITtcbiAgICB0aGlzLmNvbnNvbGVQYW5lbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjb250cm9sLWNvbnNvbGUnKSE7XG5cbiAgICB0aGlzLmh1ZENhc2VCYWRnZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtY2FzZS1iYWRnZScpITtcbiAgICB0aGlzLmh1ZENhc2VUaXRsZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtY2FzZS10aXRsZScpITtcbiAgICB0aGlzLmh1ZEJyaWVmVGV4dCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtYnJpZWYnKSE7XG4gICAgdGhpcy5odWRTY29yZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtc2NvcmUnKSE7XG4gICAgdGhpcy5idG5NdXRlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1tdXRlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgICB0aGlzLnNsQXBlcnR1cmUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc2wtYXBlcnR1cmUnKSBhcyBIVE1MSW5wdXRFbGVtZW50O1xuICAgIHRoaXMuc2xDdXJ2YXR1cmUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc2wtY3VydmF0dXJlJykgYXMgSFRNTElucHV0RWxlbWVudDtcbiAgICB0aGlzLnNsQ29uZVIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc2wtY29uZS1yJykgYXMgSFRNTElucHV0RWxlbWVudDtcbiAgICB0aGlzLnNsQ29uZUcgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc2wtY29uZS1nJykgYXMgSFRNTElucHV0RWxlbWVudDtcbiAgICB0aGlzLnNsQ29uZUIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc2wtY29uZS1iJykgYXMgSFRNTElucHV0RWxlbWVudDtcblxuICAgIHRoaXMudmFsQXBlcnR1cmUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndmFsLWFwZXJ0dXJlJykhO1xuICAgIHRoaXMudmFsQ3VydmF0dXJlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3ZhbC1jdXJ2YXR1cmUnKSE7XG4gICAgdGhpcy52YWxDb25lUiA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd2YWwtY29uZS1yJykhO1xuICAgIHRoaXMudmFsQ29uZUcgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndmFsLWNvbmUtZycpITtcbiAgICB0aGlzLnZhbENvbmVCID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3ZhbC1jb25lLWInKSE7XG4gICAgdGhpcy5idG5TdGFiaWxpemUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXN0YWJpbGl6ZScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gICAgdGhpcy5tb2RhbFRhZyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdtb2RhbC10YWcnKSE7XG4gICAgdGhpcy5tb2RhbFRpdGxlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21vZGFsLXRpdGxlJykhO1xuICAgIHRoaXMubW9kYWxJbnNpZ2h0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21vZGFsLWluc2lnaHQnKSE7XG4gICAgdGhpcy5tb2RhbFN0YXRzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21vZGFsLXN0YXRzJykhO1xuICAgIHRoaXMuYnRuTW9kYWxBY3Rpb24gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLW1vZGFsLWFjdGlvbicpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gICAgdGhpcy5zdGF0ZSA9IGNyZWF0ZUluaXRpYWxTdGF0ZSgwKTtcbiAgICB0aGlzLnJlbmRlcmVyID0gbmV3IExhYlJlbmRlcmVyKHRoaXMuY2FudmFzKTtcbiAgICB0aGlzLmF1ZGlvID0gbmV3IExhYkF1ZGlvKCk7XG5cbiAgICB0aGlzLmJpbmRFdmVudHMoKTtcbiAgICB0aGlzLnJlZ2lzdGVyV2luZG93SGFuZGxlKCk7XG4gICAgdGhpcy5oYW5kbGVSZXNpemUoKTtcbiAgICB0aGlzLnN5bmNVaUZyb21TdGF0ZSgpO1xuXG4gICAgLy8gTG9hZCBwZXJzaXN0ZWQgYmVzdCBzY29yZSBhc3luY2hyb25vdXNseVxuICAgIHZvaWQgbG9hZFN0YXRlPG51bWJlcj4oQkVTVF9TQ09SRV9LRVksIDApLnRoZW4oKHNhdmVkKSA9PiB7XG4gICAgICBpZiAodHlwZW9mIHNhdmVkID09PSAnbnVtYmVyJyAmJiBzYXZlZCA+IHRoaXMuc3RhdGUuYmVzdFNjb3JlKSB7XG4gICAgICAgIHRoaXMuc3RhdGUuYmVzdFNjb3JlID0gc2F2ZWQ7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICAvLyBXYWl0IGZvciBPRkwgZm9udHMgdGhlbiByZW5kZXIgY2xlYW5seVxuICAgIHZvaWQgZG9jdW1lbnQuZm9udHMucmVhZHkudGhlbigoKSA9PiB7XG4gICAgICB0aGlzLnJlbmRlcmVyLnJlbmRlcih0aGlzLnN0YXRlKTtcbiAgICB9KTtcblxuICAgIHRoaXMubGFzdFRzID0gcGVyZm9ybWFuY2Uubm93KCk7XG4gICAgdGhpcy5yYWZJZCA9IHJlcXVlc3RBbmltYXRpb25GcmFtZSh0aGlzLmxvb3ApO1xuICB9XG5cbiAgcHJpdmF0ZSBiaW5kRXZlbnRzKCk6IHZvaWQge1xuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdyZXNpemUnLCB0aGlzLmhhbmRsZVJlc2l6ZSk7XG5cbiAgICAvLyBTdGFydCBDVEEgYnV0dG9uXG4gICAgY29uc3QgYnRuU3RhcnQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXN0YXJ0JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gICAgYnRuU3RhcnQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB2b2lkIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnQoKTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheVVpQ2xpY2soKTtcbiAgICAgIHRoaXMuc3RhcnRHYW1lKCk7XG4gICAgfSk7XG5cbiAgICAvLyBNb2RhbCBhY3Rpb24gYnV0dG9uIChOZXh0IENhc2UgLyBSZXBsYXkgTGFiKVxuICAgIHRoaXMuYnRuTW9kYWxBY3Rpb24uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB2b2lkIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnQoKTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheVVpQ2xpY2soKTtcbiAgICAgIGlmICh0aGlzLnN0YXRlLnNjcmVlbiA9PT0gJ2Nhc2VfY29tcGxldGUnKSB7XG4gICAgICAgIGxvYWRDYXNlKHRoaXMuc3RhdGUsIHRoaXMuc3RhdGUuY2FzZUluZGV4ICsgMSk7XG4gICAgICAgIHRoaXMuc3RhdGUuc2NyZWVuID0gJ3BsYXlpbmcnO1xuICAgICAgICB0aGlzLnN5bmNVaUZyb21TdGF0ZSgpO1xuICAgICAgfSBlbHNlIGlmICh0aGlzLnN0YXRlLnNjcmVlbiA9PT0gJ2dhbWVvdmVyJykge1xuICAgICAgICB0aGlzLnN0YXJ0R2FtZSgpO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgLy8gTXV0ZSB0b2dnbGVcbiAgICB0aGlzLmJ0bk11dGUuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB2b2lkIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnQoKTtcbiAgICAgIGNvbnN0IG11dGVkID0gdGhpcy5hdWRpby50b2dnbGVNdXRlKCk7XG4gICAgICB0aGlzLmJ0bk11dGUudGV4dENvbnRlbnQgPSBtdXRlZCA/ICdBVURJTyBPRkYnIDogJ0FVRElPIE9OJztcbiAgICAgIHRoaXMuYnRuTXV0ZS5jbGFzc0xpc3QudG9nZ2xlKCdtdXRlZCcsIG11dGVkKTtcbiAgICB9KTtcblxuICAgIC8vIFNsaWRlcnNcbiAgICBjb25zdCBiaW5kU2xpZGVyID0gKFxuICAgICAgaW5wdXQ6IEhUTUxJbnB1dEVsZW1lbnQsXG4gICAgICBrZXk6IGtleW9mIE9wdGljc0NvbnRyb2xzXG4gICAgKTogdm9pZCA9PiB7XG4gICAgICBpbnB1dC5hZGRFdmVudExpc3RlbmVyKCdpbnB1dCcsICgpID0+IHtcbiAgICAgICAgaWYgKHRoaXMuc3RhdGUuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcbiAgICAgICAgdm9pZCB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0KCk7XG4gICAgICAgIGNvbnN0IHZhbCA9IE51bWJlcihpbnB1dC52YWx1ZSkgLyAxMDA7XG4gICAgICAgIHNldENvbnRyb2xWYWx1ZXModGhpcy5zdGF0ZSwgeyBba2V5XTogdmFsIH0pO1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXlEaWFsVGljayh2YWwpO1xuICAgICAgICB0aGlzLnN5bmNSZWFkb3V0cygpO1xuICAgICAgfSk7XG4gICAgfTtcblxuICAgIGJpbmRTbGlkZXIodGhpcy5zbEFwZXJ0dXJlLCAnYXBlcnR1cmUnKTtcbiAgICBiaW5kU2xpZGVyKHRoaXMuc2xDdXJ2YXR1cmUsICdjdXJ2YXR1cmUnKTtcbiAgICBiaW5kU2xpZGVyKHRoaXMuc2xDb25lUiwgJ2NvbmVSJyk7XG4gICAgYmluZFNsaWRlcih0aGlzLnNsQ29uZUcsICdjb25lRycpO1xuICAgIGJpbmRTbGlkZXIodGhpcy5zbENvbmVCLCAnY29uZUInKTtcblxuICAgIC8vIFN0YWJpbGl6ZSBidXR0b25cbiAgICB0aGlzLmJ0blN0YWJpbGl6ZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIGlmICh0aGlzLnN0YXRlLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG4gICAgICB2b2lkIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnQoKTtcbiAgICAgIGlmICh0cmlnZ2VyU3RhYmlsaXplKHRoaXMuc3RhdGUpKSB7XG4gICAgICAgIHRoaXMuYXVkaW8ucGxheVN0YWJpbGl6ZSgpO1xuICAgICAgICBuYXZpZ2F0b3IudmlicmF0ZT8uKDE1KTtcbiAgICAgICAgdGhpcy5zeW5jUmVhZG91dHMoKTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIC8vIEtleWJvYXJkIGNvbnRyb2xzXG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCAoZSkgPT4ge1xuICAgICAgaWYgKGUuY29kZSA9PT0gJ1NwYWNlJyAmJiB0aGlzLnN0YXRlLnNjcmVlbiA9PT0gJ3BsYXlpbmcnKSB7XG4gICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgdm9pZCB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0KCk7XG4gICAgICAgIGlmICh0cmlnZ2VyU3RhYmlsaXplKHRoaXMuc3RhdGUpKSB7XG4gICAgICAgICAgdGhpcy5hdWRpby5wbGF5U3RhYmlsaXplKCk7XG4gICAgICAgICAgdGhpcy5zeW5jUmVhZG91dHMoKTtcbiAgICAgICAgfVxuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAoZS5jb2RlID09PSAnRW50ZXInKSB7XG4gICAgICAgIGlmICh0aGlzLnN0YXRlLnNjcmVlbiA9PT0gJ3RpdGxlJykge1xuICAgICAgICAgIHZvaWQgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydCgpO1xuICAgICAgICAgIHRoaXMuYXVkaW8ucGxheVVpQ2xpY2soKTtcbiAgICAgICAgICB0aGlzLnN0YXJ0R2FtZSgpO1xuICAgICAgICB9IGVsc2UgaWYgKHRoaXMuc3RhdGUuc2NyZWVuID09PSAnY2FzZV9jb21wbGV0ZScpIHtcbiAgICAgICAgICB2b2lkIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnQoKTtcbiAgICAgICAgICB0aGlzLmF1ZGlvLnBsYXlVaUNsaWNrKCk7XG4gICAgICAgICAgbG9hZENhc2UodGhpcy5zdGF0ZSwgdGhpcy5zdGF0ZS5jYXNlSW5kZXggKyAxKTtcbiAgICAgICAgICB0aGlzLnN0YXRlLnNjcmVlbiA9ICdwbGF5aW5nJztcbiAgICAgICAgICB0aGlzLnN5bmNVaUZyb21TdGF0ZSgpO1xuICAgICAgICB9IGVsc2UgaWYgKHRoaXMuc3RhdGUuc2NyZWVuID09PSAnZ2FtZW92ZXInKSB7XG4gICAgICAgICAgdm9pZCB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0KCk7XG4gICAgICAgICAgdGhpcy5hdWRpby5wbGF5VWlDbGljaygpO1xuICAgICAgICAgIHRoaXMuc3RhcnRHYW1lKCk7XG4gICAgICAgIH1cbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKGUuY29kZSA9PT0gJ0tleU0nKSB7XG4gICAgICAgIGNvbnN0IG11dGVkID0gdGhpcy5hdWRpby50b2dnbGVNdXRlKCk7XG4gICAgICAgIHRoaXMuYnRuTXV0ZS50ZXh0Q29udGVudCA9IG11dGVkID8gJ0FVRElPIE9GRicgOiAnQVVESU8gT04nO1xuICAgICAgICB0aGlzLmJ0bk11dGUuY2xhc3NMaXN0LnRvZ2dsZSgnbXV0ZWQnLCBtdXRlZCk7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIHRoaXMua2V5c0hlbGQuYWRkKGUuY29kZSk7XG4gICAgfSk7XG5cbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigna2V5dXAnLCAoZSkgPT4ge1xuICAgICAgdGhpcy5rZXlzSGVsZC5kZWxldGUoZS5jb2RlKTtcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgaGFuZGxlUmVzaXplID0gKCk6IHZvaWQgPT4ge1xuICAgIGNvbnN0IHJlY3QgPSB0aGlzLmNhbnZhc1dyYXAuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XG4gICAgaWYgKHJlY3Qud2lkdGggPiAwICYmIHJlY3QuaGVpZ2h0ID4gMCkge1xuICAgICAgdGhpcy5yZW5kZXJlci5yZXNpemUocmVjdC53aWR0aCwgcmVjdC5oZWlnaHQpO1xuICAgICAgdGhpcy5yZW5kZXJlci5yZW5kZXIodGhpcy5zdGF0ZSk7XG4gICAgfVxuICB9O1xuXG4gIHB1YmxpYyBzdGFydEdhbWUoKTogdm9pZCB7XG4gICAgdGhpcy5zdGF0ZS5zY29yZSA9IDA7XG4gICAgdGhpcy5zdGF0ZS5jb21wbGV0ZWRDYXNlcyA9IDA7XG4gICAgdGhpcy5zdGF0ZS5saXZlcyA9IDM7XG4gICAgbG9hZENhc2UodGhpcy5zdGF0ZSwgMCk7XG4gICAgdGhpcy5zdGF0ZS5zY3JlZW4gPSAncGxheWluZyc7XG4gICAgdGhpcy5zeW5jVWlGcm9tU3RhdGUoKTtcbiAgICByZXF1ZXN0QW5pbWF0aW9uRnJhbWUoKCkgPT4gdGhpcy5oYW5kbGVSZXNpemUoKSk7XG4gIH1cblxuICBwcml2YXRlIHBvbGxDb250aW51b3VzSW5wdXQoZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGlmICh0aGlzLnN0YXRlLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG5cbiAgICBsZXQgZEN1cnYgPSAwO1xuICAgIGxldCBkQXBlciA9IDA7XG4gICAgY29uc3Qgc3BlZWQgPSAwLjU1O1xuXG4gICAgaWYgKHRoaXMua2V5c0hlbGQuaGFzKCdBcnJvd1JpZ2h0JykgfHwgdGhpcy5rZXlzSGVsZC5oYXMoJ0tleUQnKSkgZEN1cnYgKz0gc3BlZWQgKiBkdDtcbiAgICBpZiAodGhpcy5rZXlzSGVsZC5oYXMoJ0Fycm93TGVmdCcpIHx8IHRoaXMua2V5c0hlbGQuaGFzKCdLZXlBJykpIGRDdXJ2IC09IHNwZWVkICogZHQ7XG4gICAgaWYgKHRoaXMua2V5c0hlbGQuaGFzKCdBcnJvd1VwJykgfHwgdGhpcy5rZXlzSGVsZC5oYXMoJ0tleVcnKSkgZEFwZXIgKz0gc3BlZWQgKiBkdDtcbiAgICBpZiAodGhpcy5rZXlzSGVsZC5oYXMoJ0Fycm93RG93bicpIHx8IHRoaXMua2V5c0hlbGQuaGFzKCdLZXlTJykpIGRBcGVyIC09IHNwZWVkICogZHQ7XG5cbiAgICAvLyBIYXJkd2FyZSBnYW1lcGFkIHN1cHBvcnRcbiAgICBjb25zdCBwYWRzID0gbmF2aWdhdG9yLmdldEdhbWVwYWRzID8gbmF2aWdhdG9yLmdldEdhbWVwYWRzKCkgOiBbXTtcbiAgICBjb25zdCBwYWQgPSBwYWRzWzBdO1xuICAgIGlmIChwYWQpIHtcbiAgICAgIGlmIChNYXRoLmFicyhwYWQuYXhlc1swXSA/PyAwKSA+IDAuMTgpIGRDdXJ2ICs9IHBhZC5heGVzWzBdICogc3BlZWQgKiBkdDtcbiAgICAgIGlmIChNYXRoLmFicyhwYWQuYXhlc1sxXSA/PyAwKSA+IDAuMTgpIGRBcGVyIC09IHBhZC5heGVzWzFdICogc3BlZWQgKiBkdDtcbiAgICAgIGNvbnN0IHN0YWJQcmVzc2VkID0gQm9vbGVhbihwYWQuYnV0dG9uc1swXT8ucHJlc3NlZCB8fCBwYWQuYnV0dG9uc1syXT8ucHJlc3NlZCk7XG4gICAgICBpZiAoc3RhYlByZXNzZWQgJiYgIXRoaXMubGFzdEdhbWVwYWRTdGFiaWxpemUpIHtcbiAgICAgICAgaWYgKHRyaWdnZXJTdGFiaWxpemUodGhpcy5zdGF0ZSkpIHtcbiAgICAgICAgICB0aGlzLmF1ZGlvLnBsYXlTdGFiaWxpemUoKTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgICAgdGhpcy5sYXN0R2FtZXBhZFN0YWJpbGl6ZSA9IHN0YWJQcmVzc2VkO1xuICAgIH1cblxuICAgIGlmIChkQ3VydiAhPT0gMCB8fCBkQXBlciAhPT0gMCkge1xuICAgICAgc2V0Q29udHJvbFZhbHVlcyh0aGlzLnN0YXRlLCB7XG4gICAgICAgIGN1cnZhdHVyZTogdGhpcy5zdGF0ZS5jb250cm9scy5jdXJ2YXR1cmUgKyBkQ3VydixcbiAgICAgICAgYXBlcnR1cmU6IHRoaXMuc3RhdGUuY29udHJvbHMuYXBlcnR1cmUgKyBkQXBlcixcbiAgICAgIH0pO1xuICAgICAgdGhpcy5zeW5jU2xpZGVycygpO1xuICAgICAgdGhpcy5zeW5jUmVhZG91dHMoKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHNpbUV2ZW50cyA9IHtcbiAgICBvbkZsYXNoV2FybjogKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby5wbGF5Rmxhc2hXYXJuKCk7XG4gICAgfSxcbiAgICBvbkZsYXNoU3Bpa2U6ICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUZsYXNoU3Bpa2UoKTtcbiAgICAgIG5hdmlnYXRvci52aWJyYXRlPy4oWzMwLCA0MCwgMzBdKTtcbiAgICB9LFxuICAgIG9uRm9jdXNMb2NrVGljazogKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby5wbGF5Rm9jdXNMb2NrKCk7XG4gICAgfSxcbiAgICBvbkNhc2VDb21wbGV0ZTogKF9jYXNlSW5kZXg6IG51bWJlciwgX2JvbnVzOiBudW1iZXIpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUNhc2VDb21wbGV0ZSgpO1xuICAgICAgbmF2aWdhdG9yLnZpYnJhdGU/LihbMjAsIDMwLCA0MF0pO1xuICAgICAgdm9pZCBzYXZlU3RhdGUoQkVTVF9TQ09SRV9LRVksIHRoaXMuc3RhdGUuYmVzdFNjb3JlKTtcbiAgICAgIHRoaXMuc3luY1VpRnJvbVN0YXRlKCk7XG4gICAgfSxcbiAgfTtcblxuICBwcml2YXRlIGxvb3AgPSAodHM6IG51bWJlcik6IHZvaWQgPT4ge1xuICAgIGNvbnN0IGR0ID0gTWF0aC5taW4oMC4wNSwgTWF0aC5tYXgoMCwgKHRzIC0gdGhpcy5sYXN0VHMpIC8gMTAwMCkpO1xuICAgIHRoaXMubGFzdFRzID0gdHM7XG5cbiAgICBpZiAoIXRoaXMucGF1c2VkKSB7XG4gICAgICB0aGlzLnBvbGxDb250aW51b3VzSW5wdXQoZHQpO1xuICAgICAgc3RlcFNpbXVsYXRpb24odGhpcy5zdGF0ZSwgZHQsIHRoaXMuc2ltRXZlbnRzKTtcbiAgICAgIHRoaXMudXBkYXRlTGl2ZUh1ZCgpO1xuICAgICAgdGhpcy5yZW5kZXJlci5yZW5kZXIodGhpcy5zdGF0ZSk7XG4gICAgfVxuXG4gICAgdGhpcy5yYWZJZCA9IHJlcXVlc3RBbmltYXRpb25GcmFtZSh0aGlzLmxvb3ApO1xuICB9O1xuXG4gIHByaXZhdGUgc3luY1VpRnJvbVN0YXRlKCk6IHZvaWQge1xuICAgIGNvbnN0IHNjcmVlbiA9IHRoaXMuc3RhdGUuc2NyZWVuO1xuICAgIGNvbnN0IGNmZyA9IGdldEFjdGl2ZUNhc2UodGhpcy5zdGF0ZSk7XG5cbiAgICB0aGlzLnRpdGxlT3ZlcmxheS5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCBzY3JlZW4gIT09ICd0aXRsZScpO1xuICAgIHRoaXMubW9kYWxPdmVybGF5LmNsYXNzTGlzdC50b2dnbGUoXG4gICAgICAnaGlkZGVuJyxcbiAgICAgIHNjcmVlbiAhPT0gJ2Nhc2VfY29tcGxldGUnICYmIHNjcmVlbiAhPT0gJ2dhbWVvdmVyJ1xuICAgICk7XG4gICAgdGhpcy5jb25zb2xlUGFuZWwuY2xhc3NMaXN0LnRvZ2dsZSgnZGlzYWJsZWQnLCBzY3JlZW4gIT09ICdwbGF5aW5nJyk7XG5cbiAgICB0aGlzLmh1ZENhc2VCYWRnZS50ZXh0Q29udGVudCA9IGAke2NmZy5jb2RlfSAvIDAke0NBTElCUkFUSU9OX0NBU0VTLmxlbmd0aH1gO1xuICAgIHRoaXMuaHVkQ2FzZVRpdGxlLnRleHRDb250ZW50ID0gY2ZnLnRpdGxlO1xuICAgIHRoaXMuaHVkQnJpZWZUZXh0LnRleHRDb250ZW50ID0gY2ZnLmJyaWVmO1xuICAgIHRoaXMuaHVkU2NvcmUudGV4dENvbnRlbnQgPSBgU0NPUkUgJHt0aGlzLnN0YXRlLnNjb3JlfWA7XG5cbiAgICB0aGlzLnN5bmNTbGlkZXJzKCk7XG4gICAgdGhpcy5zeW5jUmVhZG91dHMoKTtcblxuICAgIGlmIChzY3JlZW4gPT09ICdjYXNlX2NvbXBsZXRlJykge1xuICAgICAgdGhpcy5tb2RhbFRhZy50ZXh0Q29udGVudCA9IGAke2NmZy5jb2RlfSBDQUxJQlJBVEVEYDtcbiAgICAgIHRoaXMubW9kYWxUaXRsZS50ZXh0Q29udGVudCA9IGNmZy50aXRsZTtcbiAgICAgIHRoaXMubW9kYWxJbnNpZ2h0LnRleHRDb250ZW50ID0gY2ZnLmluc2lnaHQ7XG4gICAgICB0aGlzLm1vZGFsU3RhdHMudGV4dENvbnRlbnQgPSBgQ0FTRSBCT05VUyArJHt0aGlzLnN0YXRlLmxhc3RDYXNlQm9udXN9ICBcdTAwQjcgIFRPVEFMICR7dGhpcy5zdGF0ZS5zY29yZX1gO1xuICAgICAgdGhpcy5idG5Nb2RhbEFjdGlvbi50ZXh0Q29udGVudCA9ICdORVhUIENBU0UgXHUyMTkyJztcbiAgICB9IGVsc2UgaWYgKHNjcmVlbiA9PT0gJ2dhbWVvdmVyJykge1xuICAgICAgY29uc3QgZ3JhZGUgPVxuICAgICAgICB0aGlzLnN0YXRlLnNjb3JlID49IDM4MDAgPyAnUycgOiB0aGlzLnN0YXRlLnNjb3JlID49IDMxMDAgPyAnQScgOiAnQic7XG4gICAgICB0aGlzLm1vZGFsVGFnLnRleHRDb250ZW50ID0gJ0FMTCA1IE9QVElDUyBDQUxJQlJBVEVEJztcbiAgICAgIHRoaXMubW9kYWxUaXRsZS50ZXh0Q29udGVudCA9IGBMQUIgQ09NUExFVEUgXHUwMEI3IEdSQURFICR7Z3JhZGV9YDtcbiAgICAgIHRoaXMubW9kYWxJbnNpZ2h0LnRleHRDb250ZW50ID1cbiAgICAgICAgJ1lvdSBzdWNjZXNzZnVsbHkgY2FsaWJyYXRlZCBteW9waWEsIGh5cGVyb3BpYSwgc2NvdG9waWMgbmlnaHQgdmlzaW9uLCBjaHJvbWF0aWMgY29sb3IgY29uc3RhbmN5LCBhbmQgZnVsbCBibGluZC1zcG90IHByZWRpY3RpdmUgY29ydGV4IHN5bmMuJztcbiAgICAgIHRoaXMubW9kYWxTdGF0cy50ZXh0Q29udGVudCA9IGBGSU5BTCBTQ09SRSAke3RoaXMuc3RhdGUuc2NvcmV9ICBcdTAwQjcgIEJFU1QgJHt0aGlzLnN0YXRlLmJlc3RTY29yZX1gO1xuICAgICAgdGhpcy5idG5Nb2RhbEFjdGlvbi50ZXh0Q29udGVudCA9ICdSRVBMQVkgTEFCJztcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHN5bmNTbGlkZXJzKCk6IHZvaWQge1xuICAgIHRoaXMuc2xBcGVydHVyZS52YWx1ZSA9IFN0cmluZyhNYXRoLnJvdW5kKHRoaXMuc3RhdGUuY29udHJvbHMuYXBlcnR1cmUgKiAxMDApKTtcbiAgICB0aGlzLnNsQ3VydmF0dXJlLnZhbHVlID0gU3RyaW5nKE1hdGgucm91bmQodGhpcy5zdGF0ZS5jb250cm9scy5jdXJ2YXR1cmUgKiAxMDApKTtcbiAgICB0aGlzLnNsQ29uZVIudmFsdWUgPSBTdHJpbmcoTWF0aC5yb3VuZCh0aGlzLnN0YXRlLmNvbnRyb2xzLmNvbmVSICogMTAwKSk7XG4gICAgdGhpcy5zbENvbmVHLnZhbHVlID0gU3RyaW5nKE1hdGgucm91bmQodGhpcy5zdGF0ZS5jb250cm9scy5jb25lRyAqIDEwMCkpO1xuICAgIHRoaXMuc2xDb25lQi52YWx1ZSA9IFN0cmluZyhNYXRoLnJvdW5kKHRoaXMuc3RhdGUuY29udHJvbHMuY29uZUIgKiAxMDApKTtcbiAgfVxuXG4gIHByaXZhdGUgc3luY1JlYWRvdXRzKCk6IHZvaWQge1xuICAgIGNvbnN0IGMgPSB0aGlzLnN0YXRlLmNvbnRyb2xzO1xuICAgIGNvbnN0IGZTdG9wID0gKDE2IC0gYy5hcGVydHVyZSAqIDE0LjYpLnRvRml4ZWQoMSk7XG4gICAgY29uc3QgZGlvcHRlciA9ICgoYy5jdXJ2YXR1cmUgLSAwLjUpICogMTIpLnRvRml4ZWQoMSk7XG4gICAgdGhpcy52YWxBcGVydHVyZS50ZXh0Q29udGVudCA9IGBmLyR7ZlN0b3B9YDtcbiAgICB0aGlzLnZhbEN1cnZhdHVyZS50ZXh0Q29udGVudCA9IGAke051bWJlcihkaW9wdGVyKSA+PSAwID8gJysnIDogJyd9JHtkaW9wdGVyfSBEYDtcbiAgICB0aGlzLnZhbENvbmVSLnRleHRDb250ZW50ID0gYCR7TWF0aC5yb3VuZChjLmNvbmVSICogMTAwKX0lYDtcbiAgICB0aGlzLnZhbENvbmVHLnRleHRDb250ZW50ID0gYCR7TWF0aC5yb3VuZChjLmNvbmVHICogMTAwKX0lYDtcbiAgICB0aGlzLnZhbENvbmVCLnRleHRDb250ZW50ID0gYCR7TWF0aC5yb3VuZChjLmNvbmVCICogMTAwKX0lYDtcbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlTGl2ZUh1ZCgpOiB2b2lkIHtcbiAgICB0aGlzLmh1ZFNjb3JlLnRleHRDb250ZW50ID0gYFNDT1JFICR7dGhpcy5zdGF0ZS5zY29yZX1gO1xuICAgIGNvbnN0IGNkID0gdGhpcy5zdGF0ZS5oYXphcmRzLnN0YWJpbGl6ZUNvb2xkb3duO1xuICAgIGlmIChjZCA+IDAuMDUpIHtcbiAgICAgIHRoaXMuYnRuU3RhYmlsaXplLnRleHRDb250ZW50ID0gYENPT0xJTkcgJHtjZC50b0ZpeGVkKDEpfXNgO1xuICAgICAgdGhpcy5idG5TdGFiaWxpemUuY2xhc3NMaXN0LmFkZCgnY29vbGluZycpO1xuICAgIH0gZWxzZSB7XG4gICAgICBjb25zdCB1cmdlbnQgPVxuICAgICAgICBNYXRoLmFicyh0aGlzLnN0YXRlLmhhemFyZHMuZHJpZnRPZmZzZXQpID4gMC4wNSB8fFxuICAgICAgICB0aGlzLnN0YXRlLmhhemFyZHMuc3RyYWluID4gMC40NSB8fFxuICAgICAgICB0aGlzLnN0YXRlLmhhemFyZHMuZmxhc2hCbGluZG5lc3MgPiAwLjE1O1xuICAgICAgdGhpcy5idG5TdGFiaWxpemUudGV4dENvbnRlbnQgPSB1cmdlbnQgPyAnU1RBQklMSVpFICEnIDogJ1NUQUJJTElaRSc7XG4gICAgICB0aGlzLmJ0blN0YWJpbGl6ZS5jbGFzc0xpc3QucmVtb3ZlKCdjb29saW5nJyk7XG4gICAgICB0aGlzLmJ0blN0YWJpbGl6ZS5jbGFzc0xpc3QudG9nZ2xlKCd1cmdlbnQnLCB1cmdlbnQpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgcmVnaXN0ZXJXaW5kb3dIYW5kbGUoKTogdm9pZCB7XG4gICAgY29uc3QgYXBwID0gdGhpcztcbiAgICB3aW5kb3cuZ2FtZSA9IHtcbiAgICAgIGdldCBzdGF0ZSgpIHtcbiAgICAgICAgY29uc3QgcyA9IGFwcC5zdGF0ZTtcbiAgICAgICAgcmV0dXJuIHtcbiAgICAgICAgICBzY3JlZW46IHMuc2NyZWVuLFxuICAgICAgICAgIHNjb3JlOiBzLnNjb3JlLFxuICAgICAgICAgIGxpdmVzOiBzLmxpdmVzLFxuICAgICAgICAgIGNhc2VJbmRleDogcy5jYXNlSW5kZXgsXG4gICAgICAgICAgc3luY1BlcmNlbnQ6IHMubWV0cmljcy5zeW5jUGVyY2VudCxcbiAgICAgICAgICBwbGF5ZXI6IHtcbiAgICAgICAgICAgIGFwZXJ0dXJlOiBzLmNvbnRyb2xzLmFwZXJ0dXJlLFxuICAgICAgICAgICAgY3VydmF0dXJlOiBzLmNvbnRyb2xzLmN1cnZhdHVyZSxcbiAgICAgICAgICAgIGNvbmVSOiBzLmNvbnRyb2xzLmNvbmVSLFxuICAgICAgICAgICAgY29uZUc6IHMuY29udHJvbHMuY29uZUcsXG4gICAgICAgICAgICBjb25lQjogcy5jb250cm9scy5jb25lQixcbiAgICAgICAgICAgIHN0cmFpbjogcy5oYXphcmRzLnN0cmFpbixcbiAgICAgICAgICAgIGRyaWZ0T2Zmc2V0OiBzLmhhemFyZHMuZHJpZnRPZmZzZXQsXG4gICAgICAgICAgfSxcbiAgICAgICAgfTtcbiAgICAgIH0sXG4gICAgICBzaW0oc2Vjb25kczogbnVtYmVyKSB7XG4gICAgICAgIGNvbnN0IHN0ZXAgPSAxIC8gNjA7XG4gICAgICAgIGxldCByZW0gPSBNYXRoLm1heCgwLCBzZWNvbmRzKTtcbiAgICAgICAgd2hpbGUgKHJlbSA+IDApIHtcbiAgICAgICAgICBjb25zdCBkdCA9IE1hdGgubWluKHN0ZXAsIHJlbSk7XG4gICAgICAgICAgc3RlcFNpbXVsYXRpb24oYXBwLnN0YXRlLCBkdCwgYXBwLnNpbUV2ZW50cyk7XG4gICAgICAgICAgcmVtIC09IGR0O1xuICAgICAgICB9XG4gICAgICAgIGFwcC5zeW5jVWlGcm9tU3RhdGUoKTtcbiAgICAgICAgYXBwLnJlbmRlcmVyLnJlbmRlcihhcHAuc3RhdGUpO1xuICAgICAgfSxcbiAgICAgIHBhdXNlKCkge1xuICAgICAgICBhcHAucGF1c2VkID0gdHJ1ZTtcbiAgICAgIH0sXG4gICAgICByZXN1bWUoKSB7XG4gICAgICAgIGFwcC5wYXVzZWQgPSBmYWxzZTtcbiAgICAgICAgYXBwLmxhc3RUcyA9IHBlcmZvcm1hbmNlLm5vdygpO1xuICAgICAgfSxcbiAgICAgIHN0YXJ0R2FtZSgpIHtcbiAgICAgICAgYXBwLnN0YXJ0R2FtZSgpO1xuICAgICAgfSxcbiAgICAgIHNlbGVjdENhc2UoaW5kZXg6IG51bWJlcikge1xuICAgICAgICBsb2FkQ2FzZShhcHAuc3RhdGUsIGluZGV4KTtcbiAgICAgICAgYXBwLnN0YXRlLnNjcmVlbiA9ICdwbGF5aW5nJztcbiAgICAgICAgYXBwLnN5bmNVaUZyb21TdGF0ZSgpO1xuICAgICAgICBhcHAucmVuZGVyZXIucmVuZGVyKGFwcC5zdGF0ZSk7XG4gICAgICB9LFxuICAgICAgc2V0Q29udHJvbHMocGFydGlhbDogUGFydGlhbDxPcHRpY3NDb250cm9scz4pIHtcbiAgICAgICAgc2V0Q29udHJvbFZhbHVlcyhhcHAuc3RhdGUsIHBhcnRpYWwpO1xuICAgICAgICBhcHAuc3luY1NsaWRlcnMoKTtcbiAgICAgICAgYXBwLnN5bmNSZWFkb3V0cygpO1xuICAgICAgICBhcHAucmVuZGVyZXIucmVuZGVyKGFwcC5zdGF0ZSk7XG4gICAgICB9LFxuICAgICAgc3RhYmlsaXplKCkge1xuICAgICAgICB0cmlnZ2VyU3RhYmlsaXplKGFwcC5zdGF0ZSk7XG4gICAgICAgIGFwcC5zeW5jUmVhZG91dHMoKTtcbiAgICAgICAgYXBwLnJlbmRlcmVyLnJlbmRlcihhcHAuc3RhdGUpO1xuICAgICAgfSxcbiAgICB9O1xuICB9XG59XG5cbndpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdET01Db250ZW50TG9hZGVkJywgKCkgPT4ge1xuICBuZXcgUmV0aW5hbExhYkFwcCgpO1xufSk7XG4iXSwKICAibWFwcGluZ3MiOiAiOztBQTREQSxNQUFNLDBCQUEwQjtBQUdoQyxNQUFNLG1CQUFtQixvQkFBSSxRQUEyQjtBQUV4RCxXQUFTLGdCQUE4QztBQUNyRCxXQUFRLFdBQStDO0FBQUEsRUFDekQ7QUFFQSxXQUFTLGdCQUNQLFNBQ0EsSUFDWTtBQUNaLFFBQUksaUJBQWlCLElBQUksT0FBTyxHQUFHO0FBQ2pDLGFBQU8sUUFBUSxPQUFPLElBQUksTUFBTSx3QkFBd0IsQ0FBQztBQUFBLElBQzNEO0FBQ0EsV0FBTyxJQUFJLFFBQVcsQ0FBQyxTQUFTLFdBQVc7QUFDekMsVUFBSSxVQUFVO0FBQ2QsWUFBTSxRQUFRLFdBQVcsTUFBTTtBQUM3QixZQUFJLFFBQVM7QUFDYixrQkFBVTtBQUNWLHlCQUFpQixJQUFJLE9BQU87QUFDNUIsZ0JBQVE7QUFBQSxVQUNOO0FBQUEsUUFDRjtBQUNBLGVBQU8sSUFBSSxNQUFNLHdCQUF3QixDQUFDO0FBQUEsTUFDNUMsR0FBRyx1QkFBdUI7QUFFMUIsY0FBUSxRQUFRLEVBQ2IsS0FBSyxFQUFFLEVBQ1A7QUFBQSxRQUNDLENBQUMsVUFBVTtBQUNULHVCQUFhLEtBQUs7QUFDbEIsY0FBSSxDQUFDLFNBQVM7QUFDWixzQkFBVTtBQUNWLG9CQUFRLEtBQUs7QUFBQSxVQUNmO0FBQUEsUUFDRjtBQUFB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
