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

  // ../tmp/pf-build-phaser-shim-GgLuCB/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-GgLuCB/phaser-global-shim.cjs"(exports, module) {
      module.exports = globalThis.Phaser;
    }
  });

  // src/main.ts
  var import_phaser2 = __toESM(require_phaser_global_shim());

  // src/scenes/DojoScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());

  // src/data/platforms.ts
  var VACCINE_PLATFORMS = [
    {
      id: "mrna",
      name: "mRNA Spike",
      shortName: "mRNA Spike",
      routeLabel: "Lipid Nanoparticle \u2192 Ribosome \u2192 Dendritic",
      description: "Delivers genetic spike blueprint to Ribosomes to print harmless target posters.",
      spriteKey: "payload_mrna",
      spritePath: "assets/sprites/payload_mrna.png",
      requiresRibosome: true,
      speed: 310,
      speedRating: 94,
      stabilityRating: 72,
      badgeYield: 3,
      antigenShape: "triangle",
      antigenLabel: "Triangle Spike",
      baseNeutralizeHours: 4,
      accentHex: 2282478,
      accentCss: "#22d3ee"
    },
    {
      id: "subunit",
      name: "Protein Subunit",
      shortName: "Protein Subunit",
      routeLabel: "Direct Spike Poster \u2192 Dendritic Cell",
      description: "Pure purified spike fragments ready for instant Dendritic Cell display.",
      spriteKey: "payload_subunit",
      spritePath: "assets/sprites/payload_subunit.png",
      requiresRibosome: false,
      speed: 275,
      speedRating: 80,
      stabilityRating: 92,
      badgeYield: 2,
      antigenShape: "hexagon",
      antigenLabel: "Hexagon Cap",
      baseNeutralizeHours: 6,
      accentHex: 3718648,
      accentCss: "#38bdf8"
    },
    {
      id: "attenuated",
      name: "Weakened (Attenuated)",
      shortName: "Weakened",
      routeLabel: "Harmless Sparring Partner \u2192 Dendritic",
      description: "Gentle padded sparring microbe that triggers a super-rich memory response.",
      spriteKey: "payload_attenuated",
      spritePath: "assets/sprites/payload_attenuated.png",
      requiresRibosome: false,
      speed: 290,
      speedRating: 86,
      stabilityRating: 82,
      badgeYield: 3,
      antigenShape: "star",
      antigenLabel: "Star Crown",
      baseNeutralizeHours: 3,
      accentHex: 3003583,
      accentCss: "#2dd4bf"
    },
    {
      id: "inactivated",
      name: "Inactivated (Dead)",
      shortName: "Inactivated",
      routeLabel: "Target Dummy \u2192 Dendritic Cell",
      description: "Ultra-stable deactivated target dummy with maximum membrane resilience.",
      spriteKey: "payload_inactivated",
      spritePath: "assets/sprites/payload_inactivated.png",
      requiresRibosome: false,
      speed: 255,
      speedRating: 72,
      stabilityRating: 100,
      badgeYield: 2,
      antigenShape: "hexagon",
      antigenLabel: "Hexagon Cap",
      baseNeutralizeHours: 7,
      accentHex: 6333946,
      accentCss: "#60a5fa"
    }
  ];
  function getPlatformById(id) {
    return VACCINE_PLATFORMS.find((p) => p.id === id) ?? VACCINE_PLATFORMS[0];
  }
  var ANTIGEN_SHAPES = [
    { shape: "triangle", label: "Triangle Spike", color: "#22d3ee" },
    { shape: "hexagon", label: "Hexagon Cap", color: "#fde047" },
    { shape: "star", label: "Star Crown", color: "#2dd4bf" }
  ];
  function renderAntigenSvg(shape, size = 44) {
    const stroke = "#0b2545";
    if (shape === "triangle") {
      return `<svg width="${size}" height="${size}" viewBox="0 0 64 64" aria-hidden="true">
      <polygon points="32,6 58,54 6,54" fill="#22d3ee" stroke="${stroke}" stroke-width="3.5" stroke-linejoin="round"/>
      <polygon points="32,19 46,46 18,46" fill="#e0f2fe" opacity="0.85"/>
    </svg>`;
    }
    if (shape === "hexagon") {
      return `<svg width="${size}" height="${size}" viewBox="0 0 64 64" aria-hidden="true">
      <polygon points="32,5 56,19 56,45 32,59 8,45 8,19" fill="#fde047" stroke="${stroke}" stroke-width="3.5" stroke-linejoin="round"/>
      <polygon points="32,16 45,24 45,40 32,48 19,40 19,24" fill="#fef9c3" opacity="0.9"/>
    </svg>`;
    }
    return `<svg width="${size}" height="${size}" viewBox="0 0 64 64" aria-hidden="true">
    <polygon points="32,4 40,22 60,24 45,38 49,58 32,48 15,58 19,38 4,24 24,22" fill="#2dd4bf" stroke="${stroke}" stroke-width="3.5" stroke-linejoin="round"/>
    <circle cx="32" cy="33" r="9" fill="#f0fdfa"/>
  </svg>`;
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

  // src/audio/labAudio.ts
  var LabAudioController = class {
    audio;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.audio = createAudio({
        bgmVolume: 0.34,
        sfxVolume: 0.72,
        muteStorageKey: "immune_dojo_muted",
        defaultSfxMinGapMs: 45
      });
    }
    async init() {
      if (this.loaded) return;
      this.loaded = true;
      await this.audio.load({
        bgm: "assets/audio/lab_bgm.mp3",
        click: "assets/audio/click.wav",
        trade_chime: "assets/audio/trade_chime.wav",
        gate_hum: "assets/audio/gate_hum.wav",
        deliver: "assets/audio/deliver.wav",
        gold_pulse: "assets/audio/gold_pulse.wav",
        pop: "assets/audio/pop.wav",
        error: "assets/audio/error.wav",
        invasion_alarm: "assets/audio/invasion_alarm.wav"
      });
    }
    unlockAndStartBgm() {
      this.audio.unlock();
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.audio.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 400 });
      }
    }
    playSfx(key, opts) {
      this.audio.unlock();
      this.audio.playSfx(key, {
        volume: opts?.volume ?? 0.85,
        jitter: opts?.jitter ?? 0.04
      });
    }
    toggleMute() {
      this.audio.unlock();
      this.audio.toggleMute();
      return this.audio.isMuted();
    }
    isMuted() {
      return this.audio.isMuted();
    }
  };
  var labAudio = new LabAudioController();

  // src/ui/hudController.ts
  var HudController = class {
    callbacks;
    isTouch = false;
    titleOverlay = document.getElementById("title-overlay");
    mixerOverlay = document.getElementById("mixer-overlay");
    vaultOverlay = document.getElementById("vault-overlay");
    summaryOverlay = document.getElementById("summary-overlay");
    hudTop = document.getElementById("hud-top");
    objectiveBar = document.getElementById("objective-bar");
    invasionBanner = document.getElementById("invasion-banner");
    goldFlash = document.getElementById("gold-flash");
    hudPhase = document.getElementById("hud-phase");
    hudPlatform = document.getElementById("hud-platform");
    hudSpeed = document.getElementById("hud-speed");
    hudBadges = document.getElementById("hud-badges");
    btnMute = document.getElementById("btn-mute");
    objTag = document.getElementById("obj-tag");
    objText = document.getElementById("obj-text");
    invasionClock = document.getElementById("invasion-clock");
    blueprintGrid = document.getElementById("blueprint-grid");
    mixerControlHint = document.getElementById("mixer-control-hint");
    vaultTargetSvg = document.getElementById("vault-target-svg");
    vaultTargetLabel = document.getElementById("vault-target-label");
    vaultChoices = document.getElementById("vault-choices");
    vaultFeedback = document.getElementById("vault-feedback");
    summaryHeadline = document.getElementById("summary-headline");
    summaryTrainedTime = document.getElementById("summary-trained-time");
    summaryStats = document.getElementById("summary-stats");
    btnStart = document.getElementById("btn-start");
    btnLaunch = document.getElementById("btn-launch");
    btnNextPlatform = document.getElementById("btn-next-platform");
    lastPhase = "";
    lastPlatform = "mrna";
    lastCompletedCount = -1;
    constructor(callbacks) {
      this.callbacks = callbacks;
      this.isTouch = window.matchMedia?.("(pointer: coarse)").matches || "ontouchstart" in window;
      this.mixerControlHint.textContent = this.isTouch ? "Touch Controls: Drag anywhere in the lab to steer your payload" : "Controls: WASD / Arrow Keys or Click & Drag anywhere to steer";
      this.bindEvents();
      this.updateMuteButton();
    }
    bindEvents() {
      this.btnStart.addEventListener("click", () => {
        labAudio.unlockAndStartBgm();
        labAudio.playSfx("click");
        this.callbacks.onStart();
      });
      this.btnLaunch.addEventListener("click", () => {
        labAudio.unlockAndStartBgm();
        labAudio.playSfx("click");
        this.callbacks.onLaunchPayload();
      });
      this.btnNextPlatform.addEventListener("click", () => {
        labAudio.playSfx("click");
        this.callbacks.onNextPlatform();
      });
      this.btnMute.addEventListener("click", () => {
        labAudio.toggleMute();
        this.updateMuteButton();
      });
      window.addEventListener("keydown", (ev) => {
        if (this.lastPhase === "title" && (ev.code === "Enter" || ev.code === "Space")) {
          ev.preventDefault();
          labAudio.unlockAndStartBgm();
          labAudio.playSfx("click");
          this.callbacks.onStart();
        } else if (this.lastPhase === "prep" && (ev.code === "Enter" || ev.code === "Space")) {
          ev.preventDefault();
          labAudio.unlockAndStartBgm();
          labAudio.playSfx("click");
          this.callbacks.onLaunchPayload();
        } else if (this.lastPhase === "vault") {
          const idx = ev.key === "1" ? 0 : ev.key === "2" ? 1 : ev.key === "3" ? 2 : -1;
          if (idx >= 0 && ANTIGEN_SHAPES[idx]) {
            this.handleVaultChoice(ANTIGEN_SHAPES[idx].shape);
          }
        }
      });
    }
    updateMuteButton() {
      const muted = labAudio.isMuted();
      this.btnMute.textContent = muted ? "MUTED" : "SFX ON";
      this.btnMute.style.opacity = muted ? "0.72" : "1";
    }
    triggerGoldPulse() {
      this.goldFlash.classList.remove("active");
      void this.goldFlash.offsetWidth;
      this.goldFlash.classList.add("active");
      window.setTimeout(() => {
        this.goldFlash.classList.remove("active");
      }, 360);
    }
    renderBlueprintCards(selectedId, completed) {
      this.blueprintGrid.innerHTML = "";
      for (const p of VACCINE_PLATFORMS) {
        const card = document.createElement("button");
        card.type = "button";
        card.className = "blueprint-card";
        if (p.id === selectedId) card.classList.add("selected");
        if (completed.includes(p.id)) card.classList.add("completed");
        card.dataset.platform = p.id;
        card.innerHTML = `
        <div class="card-top">
          <img class="card-icon" src="${p.spritePath}" alt="${p.name}" />
          <div>
            <div class="card-name">${p.name}</div>
            <div class="card-route">${p.routeLabel}</div>
          </div>
        </div>
        <div class="card-desc">${p.description}</div>
        <div class="stat-rows">
          <div class="stat-row">
            <span>Speed</span>
            <div class="stat-bar"><div class="stat-fill" style="width:${p.speedRating}%"></div></div>
          </div>
          <div class="stat-row">
            <span>Stability</span>
            <div class="stat-bar"><div class="stat-fill" style="width:${p.stabilityRating}%"></div></div>
          </div>
          <div class="stat-row">
            <span>Badges</span>
            <div class="stat-bar"><div class="stat-fill gold" style="width:${Math.round(p.badgeYield / 3 * 100)}%"></div></div>
          </div>
        </div>
      `;
        card.addEventListener("click", () => {
          labAudio.unlockAndStartBgm();
          labAudio.playSfx("click");
          this.callbacks.onSelectPlatform(p.id);
        });
        this.blueprintGrid.appendChild(card);
      }
    }
    renderVault(platformId) {
      const plat = getPlatformById(platformId);
      this.vaultTargetSvg.innerHTML = renderAntigenSvg(plat.antigenShape, 52);
      this.vaultTargetLabel.textContent = plat.antigenLabel;
      this.vaultFeedback.textContent = "Select the matching antigen shape key (or press 1, 2, 3)";
      this.vaultChoices.innerHTML = "";
      ANTIGEN_SHAPES.forEach((item, index) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "vault-btn";
        btn.dataset.shape = item.shape;
        btn.innerHTML = `
        ${renderAntigenSvg(item.shape, 40)}
        <span>${index + 1}. ${item.label}</span>
      `;
        btn.addEventListener("click", () => {
          this.handleVaultChoice(item.shape, btn);
        });
        this.vaultChoices.appendChild(btn);
      });
    }
    handleVaultChoice(shape, btn) {
      const matched = this.callbacks.onVaultGuess(shape);
      if (!matched) {
        this.vaultFeedback.textContent = "Shape mismatch \u2014 check the printed poster and try again!";
        if (btn) {
          btn.classList.add("wrong");
          window.setTimeout(() => btn.classList.remove("wrong"), 350);
        }
      }
    }
    sync(state) {
      const plat = getPlatformById(state.platform);
      const phaseChanged = state.phase !== this.lastPhase;
      const platformChanged = state.platform !== this.lastPlatform;
      const completedChanged = state.completedPlatforms.length !== this.lastCompletedCount;
      this.titleOverlay.classList.toggle("hidden", state.phase !== "title");
      this.hudTop.classList.toggle("visible", state.phase !== "title");
      this.mixerOverlay.classList.toggle("visible", state.phase === "prep");
      this.vaultOverlay.classList.toggle("visible", state.phase === "vault");
      this.summaryOverlay.classList.toggle("visible", state.phase === "summary");
      this.invasionBanner.classList.toggle("visible", state.phase === "invasion");
      const showObj = state.phase === "delivery" || state.phase === "sparring";
      this.objectiveBar.classList.toggle("visible", showObj);
      const phaseNames = {
        title: "DOJO READY",
        prep: "BLUEPRINT MIXER",
        delivery: "CELLULAR DELIVERY",
        sparring: "DUMMY SPARRING",
        vault: "MEMORY VAULT",
        invasion: "VIRUS INVASION!",
        summary: "DRILL COMPLETE"
      };
      this.hudPhase.textContent = phaseNames[state.phase] ?? "DOJO";
      this.hudPlatform.textContent = plat.shortName;
      this.hudSpeed.textContent = `${state.activationSpeed.toFixed(2)}x`;
      this.hudBadges.textContent = `${state.memoryBadges}`;
      if (state.phase === "prep" && (phaseChanged || platformChanged || completedChanged)) {
        this.renderBlueprintCards(state.platform, state.completedPlatforms);
      }
      if (state.phase === "vault" && (phaseChanged || platformChanged)) {
        this.renderVault(state.platform);
      }
      if (state.phase === "delivery") {
        if (plat.requiresRibosome && !state.ribosomeDelivered) {
          this.objTag.textContent = "STEP 1:";
          this.objText.textContent = "Guide the Lipid Nanoparticle through shifting gates to the RIBOSOME! Bump Scouts for speed.";
        } else {
          this.objTag.textContent = plat.requiresRibosome ? "STEP 2:" : "DELIVER:";
          this.objText.textContent = "Deliver the harmless target poster to the DENDRITIC CELL on the right!";
        }
      } else if (state.phase === "sparring") {
        this.objTag.textContent = "SPARRING DRILL:";
        this.objText.textContent = `Intercept harmless Dummy Germs (${state.dummiesCleared}/${state.dummiesTotal}) \u2014 zero pathogen damage!`;
      }
      if (state.phase === "invasion") {
        this.invasionClock.textContent = `${state.invasionHours.toFixed(1)} HRS`;
      }
      if (state.phase === "summary" && phaseChanged) {
        const hrs = Math.max(1, Math.round(state.invasionHours));
        this.summaryHeadline.textContent = `NEUTRALIZED IN ${hrs} HOURS!`;
        this.summaryTrainedTime.textContent = `${hrs} Hours`;
        this.summaryStats.innerHTML = `
        <strong>${plat.name}</strong> trained radiant Memory Cells with <strong>0% real-pathogen damage</strong>!<br />
        Activation Speed: <strong>${state.activationSpeed.toFixed(2)}x</strong> &bull;
        Total Memory Badges: <strong>${state.memoryBadges}</strong> (${state.completedPlatforms.length}/4 platforms mastered)
      `;
      }
      this.lastPhase = state.phase;
      this.lastPlatform = state.platform;
      this.lastCompletedCount = state.completedPlatforms.length;
    }
  };

  // src/scenes/DojoScene.ts
  var WORLD_W = 1400;
  var WORLD_H = 840;
  var ARENA_TOP = 110;
  var ARENA_BOTTOM = WORLD_H - 90;
  var ARENA_LEFT = 86;
  var ARENA_RIGHT = WORLD_W - 86;
  var DojoScene = class extends import_phaser.default.Scene {
    hud;
    // Background & world visuals
    floorTile;
    arenaGfx;
    guideGfx;
    gateGfx;
    // Stations
    ribosomeSprite;
    ribosomeLabel;
    dendriticSprite;
    dendriticLabel;
    launchLabel;
    // Player payload
    playerSprite;
    playerAura;
    playerX = 180;
    playerY = WORLD_H / 2;
    playerVx = 0;
    playerVy = 0;
    // Entities
    gates = [];
    scouts = [];
    germs = [];
    memoryDefenders = [];
    shots = [];
    particles = [];
    // Input
    cursors;
    wasd;
    pointerActive = false;
    pointerWorldX = 180;
    pointerWorldY = WORLD_H / 2;
    // Simulation state
    simTime = 0;
    phase = "title";
    selectedPlatform = "mrna";
    completedPlatforms = [];
    score = 0;
    memoryBadges = 0;
    activationSpeed = 1;
    ribosomeDelivered = false;
    dendriticDelivered = false;
    dummiesCleared = 0;
    dummiesTotal = 6;
    dummiesSpawned = 0;
    spawnTimer = 0;
    fireTimer = 0;
    virusesNeutralized = 0;
    virusesTotal = 14;
    virusesSpawned = 0;
    invasionHours = 0;
    invasionTargetHours = 4;
    vaultTransitionTimer = 0;
    paused = false;
    boundResize;
    constructor() {
      super({ key: "DojoScene" });
    }
    preload() {
      this.load.image("lab_floor", "assets/backgrounds/lab_floor.png");
      for (const p of VACCINE_PLATFORMS) {
        this.load.image(p.spriteKey, p.spritePath);
      }
      this.load.image("ribosome", "assets/sprites/ribosome.png");
      this.load.image("dendritic_cell", "assets/sprites/dendritic_cell.png");
      this.load.image("scout", "assets/sprites/scout.png");
      this.load.image("dummy_germ", "assets/sprites/dummy_germ.png");
      this.load.image("real_virus", "assets/sprites/real_virus.png");
      this.load.image("memory_cell", "assets/sprites/memory_cell.png");
    }
    create() {
      this.simTime = 0;
      this.phase = "title";
      this.selectedPlatform = "mrna";
      this.completedPlatforms = [];
      this.score = 0;
      this.memoryBadges = 0;
      this.activationSpeed = 1;
      this.ribosomeDelivered = false;
      this.dendriticDelivered = false;
      this.dummiesCleared = 0;
      this.dummiesSpawned = 0;
      this.virusesNeutralized = 0;
      this.virusesSpawned = 0;
      this.invasionHours = 0;
      this.vaultTransitionTimer = 0;
      this.paused = false;
      this.playerX = 180;
      this.playerY = WORLD_H / 2;
      this.playerVx = 0;
      this.playerVy = 0;
      this.pointerActive = false;
      this.pointerWorldX = 180;
      this.pointerWorldY = WORLD_H / 2;
      this.gates = [];
      this.scouts = [];
      this.germs = [];
      this.memoryDefenders = [];
      this.shots = [];
      this.particles = [];
      void labAudio.init();
      this.floorTile = this.add.tileSprite(WORLD_W / 2, WORLD_H / 2, WORLD_W + 400, WORLD_H + 400, "lab_floor").setDepth(0);
      this.arenaGfx = this.add.graphics().setDepth(2);
      this.drawArenaFrame();
      this.guideGfx = this.add.graphics().setDepth(4);
      this.gateGfx = this.add.graphics().setDepth(6);
      this.launchLabel = this.add.text(180, ARENA_TOP + 26, "LAUNCH PAD", {
        fontFamily: "ChakraPetch, sans-serif",
        fontSize: "16px",
        color: "#0e7490",
        backgroundColor: "rgba(255,255,255,0.82)",
        padding: { x: 8, y: 4 }
      }).setOrigin(0.5).setDepth(5);
      this.ribosomeSprite = this.add.image(990, 265, "ribosome").setScale(0.46).setDepth(8);
      this.ribosomeLabel = this.add.text(990, 344, "RIBOSOME PRINTER", {
        fontFamily: "ChakraPetch, sans-serif",
        fontSize: "14px",
        color: "#0b2545",
        backgroundColor: "rgba(224,242,254,0.9)",
        padding: { x: 8, y: 3 }
      }).setOrigin(0.5).setDepth(9);
      this.dendriticSprite = this.add.image(1185, 485, "dendritic_cell").setScale(0.56).setDepth(8);
      this.dendriticLabel = this.add.text(1185, 578, "DENDRITIC CELL", {
        fontFamily: "ChakraPetch, sans-serif",
        fontSize: "15px",
        color: "#0b2545",
        backgroundColor: "rgba(224,242,254,0.92)",
        padding: { x: 9, y: 3 }
      }).setOrigin(0.5).setDepth(9);
      this.createProteinGates();
      this.createPatrolScouts();
      this.playerAura = this.add.circle(this.playerX, this.playerY, 40, 2282478, 0.22).setStrokeStyle(2.5, 959908, 0.8).setDepth(11);
      this.playerSprite = this.add.image(this.playerX, this.playerY, "payload_mrna").setScale(0.28).setDepth(12);
      if (this.input.keyboard) {
        this.cursors = this.input.keyboard.createCursorKeys();
        this.wasd = {
          W: this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.W),
          A: this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.A),
          S: this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.S),
          D: this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.D)
        };
      }
      this.input.on("pointerdown", (pointer) => {
        if (this.phase === "delivery" || this.phase === "sparring" || this.phase === "invasion") {
          labAudio.unlockAndStartBgm();
          this.pointerActive = true;
          this.pointerWorldX = pointer.worldX;
          this.pointerWorldY = pointer.worldY;
          if (this.phase === "sparring" || this.phase === "invasion") {
            this.firePlayerPulse();
          }
        }
      });
      this.input.on("pointermove", (pointer) => {
        if (pointer.isDown && this.pointerActive) {
          this.pointerWorldX = pointer.worldX;
          this.pointerWorldY = pointer.worldY;
        }
      });
      this.input.on("pointerup", () => {
        this.pointerActive = false;
      });
      this.hud = new HudController({
        onStart: () => this.openPrepPhase(),
        onSelectPlatform: (id) => this.selectPlatform(id),
        onLaunchPayload: () => this.launchPayload(),
        onVaultGuess: (shape) => this.handleVaultGuess(shape),
        onNextPlatform: () => this.openPrepPhase()
      });
      this.layoutViewport(this.scale.width, this.scale.height);
      this.boundResize = (gameSize) => {
        this.layoutViewport(gameSize.width, gameSize.height);
      };
      this.scale.on("resize", this.boundResize);
      this.events.once("shutdown", () => {
        if (this.boundResize) {
          this.scale.off("resize", this.boundResize);
        }
      });
      this.hud.sync(this.getSnapshot());
    }
    layoutViewport(viewW, viewH) {
      if (!this.cameras?.main || viewW <= 0 || viewH <= 0) return;
      const cam = this.cameras.main;
      const zoom = Math.min(viewW / WORLD_W, viewH / WORLD_H);
      cam.setZoom(Math.max(0.35, zoom));
      cam.centerOn(WORLD_W / 2, WORLD_H / 2);
    }
    drawArenaFrame() {
      const g = this.arenaGfx;
      g.clear();
      g.fillStyle(16777215, 0.35);
      g.fillRoundedRect(ARENA_LEFT, ARENA_TOP, ARENA_RIGHT - ARENA_LEFT, ARENA_BOTTOM - ARENA_TOP, 36);
      g.lineStyle(5, 959908, 0.65);
      g.strokeRoundedRect(ARENA_LEFT, ARENA_TOP, ARENA_RIGHT - ARENA_LEFT, ARENA_BOTTOM - ARENA_TOP, 36);
      g.lineStyle(2, 2282478, 0.75);
      g.strokeRoundedRect(
        ARENA_LEFT + 8,
        ARENA_TOP + 8,
        ARENA_RIGHT - ARENA_LEFT - 16,
        ARENA_BOTTOM - ARENA_TOP - 16,
        30
      );
      g.fillStyle(2282478, 0.14);
      g.fillRoundedRect(ARENA_LEFT + 18, ARENA_TOP + 46, 150, ARENA_BOTTOM - ARENA_TOP - 92, 22);
      g.lineStyle(2, 959908, 0.45);
      g.strokeRoundedRect(ARENA_LEFT + 18, ARENA_TOP + 46, 150, ARENA_BOTTOM - ARENA_TOP - 92, 22);
    }
    createProteinGates() {
      const gateSpecs = [
        { x: 430, amp: 155, speed: 1.35, phaseOffset: 0, gapHeight: 195 },
        { x: 655, amp: 165, speed: 1.65, phaseOffset: 2.1, gapHeight: 190 },
        { x: 865, amp: 150, speed: 1.45, phaseOffset: 4.2, gapHeight: 195 }
      ];
      const midY = (ARENA_TOP + ARENA_BOTTOM) / 2;
      this.gates = gateSpecs.map((spec) => ({
        x: spec.x,
        baseY: midY,
        amp: spec.amp,
        speed: spec.speed,
        phaseOffset: spec.phaseOffset,
        gapHeight: spec.gapHeight,
        currentGapY: midY,
        width: 30,
        cooldown: 0
      }));
    }
    createPatrolScouts() {
      const scoutX = [325, 542, 760];
      this.scouts = scoutX.map((x, idx) => {
        const startY = idx % 2 === 0 ? ARENA_TOP + 120 : ARENA_BOTTOM - 120;
        const halo = this.add.circle(x, startY, 34, 16638023, 0.22).setStrokeStyle(2, 16096779, 0.75).setDepth(9);
        const sprite = this.add.image(x, startY, "scout").setScale(0.24).setDepth(10);
        return {
          sprite,
          halo,
          baseX: x,
          minY: ARENA_TOP + 80,
          maxY: ARENA_BOTTOM - 80,
          speed: 135 + idx * 20,
          dir: idx % 2 === 0 ? 1 : -1,
          tradeCooldown: 0
        };
      });
    }
    // Public transitions called by HUD or window.game
    openPrepPhase() {
      this.clearDynamicEntities();
      this.phase = "prep";
      this.ribosomeDelivered = false;
      this.dendriticDelivered = false;
      this.dummiesCleared = 0;
      this.dummiesSpawned = 0;
      this.virusesNeutralized = 0;
      this.virusesSpawned = 0;
      this.invasionHours = 0;
      this.activationSpeed = 1;
      this.resetPlayerPosition();
      this.hud.sync(this.getSnapshot());
    }
    selectPlatform(id) {
      this.selectedPlatform = id;
      const plat = getPlatformById(id);
      this.playerSprite.setTexture(plat.spriteKey);
      this.playerAura.setFillStyle(plat.accentHex, 0.24);
      this.hud.sync(this.getSnapshot());
    }
    launchPayload() {
      const plat = getPlatformById(this.selectedPlatform);
      this.clearDynamicEntities();
      this.phase = "delivery";
      this.ribosomeDelivered = false;
      this.dendriticDelivered = false;
      this.dummiesCleared = 0;
      this.dummiesSpawned = 0;
      this.virusesNeutralized = 0;
      this.virusesSpawned = 0;
      this.invasionHours = 0;
      this.activationSpeed = 1;
      this.playerSprite.setTexture(plat.spriteKey);
      this.playerAura.setFillStyle(plat.accentHex, 0.24);
      this.resetPlayerPosition();
      this.spawnBurst(this.playerX, this.playerY, plat.accentHex, 14);
      this.hud.sync(this.getSnapshot());
    }
    handleVaultGuess(shape) {
      if (this.phase !== "vault") return false;
      const plat = getPlatformById(this.selectedPlatform);
      if (shape !== plat.antigenShape) {
        labAudio.playSfx("error");
        return false;
      }
      labAudio.playSfx("gold_pulse", { volume: 0.95 });
      this.hud.triggerGoldPulse();
      const bonusBadges = this.activationSpeed >= 1.5 ? 1 : 0;
      const earned = plat.badgeYield + bonusBadges;
      this.memoryBadges += earned;
      this.score += earned * 150 + Math.round(this.activationSpeed * 100);
      if (!this.completedPlatforms.includes(plat.id)) {
        this.completedPlatforms.push(plat.id);
      }
      this.spawnGoldShockwave(this.dendriticSprite.x, this.dendriticSprite.y);
      this.spawnMemoryDefenders(5);
      this.spawnFloatingText(
        this.dendriticSprite.x,
        this.dendriticSprite.y - 75,
        `+${earned} MEMORY BADGES!`,
        "#f59e0b"
      );
      this.phase = "invasion";
      this.virusesNeutralized = 0;
      this.virusesSpawned = 0;
      this.invasionHours = 0;
      this.invasionTargetHours = Math.max(
        2,
        Math.round(plat.baseNeutralizeHours / Math.max(1, this.activationSpeed * 0.85) * 10) / 10
      );
      this.spawnTimer = 0.45;
      labAudio.playSfx("invasion_alarm", { volume: 0.75 });
      this.hud.sync(this.getSnapshot());
      return true;
    }
    resetPlayerPosition() {
      this.playerX = 180;
      this.playerY = (ARENA_TOP + ARENA_BOTTOM) / 2;
      this.playerVx = 0;
      this.playerVy = 0;
      this.playerSprite.setPosition(this.playerX, this.playerY);
      this.playerAura.setPosition(this.playerX, this.playerY);
      this.pointerActive = false;
    }
    clearDynamicEntities() {
      for (const g of this.germs) g.sprite.destroy();
      this.germs = [];
      for (const m of this.memoryDefenders) m.sprite.destroy();
      this.memoryDefenders = [];
      for (const s of this.shots) s.gfx.destroy();
      this.shots = [];
      for (const sc of this.scouts) sc.tradeCooldown = 0;
    }
    update(_time, delta) {
      if (this.paused) return;
      const dt = Math.min(delta / 1e3, 0.05);
      this.stepSimulation(dt);
    }
    stepSimulation(dt) {
      this.simTime += dt;
      this.floorTile.tilePositionX += dt * 10;
      this.floorTile.tilePositionY += dt * 4;
      this.ribosomeSprite.setScale(0.46 + Math.sin(this.simTime * 2.6) * 0.014);
      this.dendriticSprite.setAngle(Math.sin(this.simTime * 1.1) * 6);
      this.updateGates(dt);
      this.updateScouts(dt);
      if (this.phase === "delivery" || this.phase === "sparring" || this.phase === "invasion") {
        this.updatePlayer(dt);
      } else {
        this.playerSprite.setPosition(
          this.playerX,
          this.playerY + Math.sin(this.simTime * 3) * 5
        );
        this.playerAura.setPosition(this.playerSprite.x, this.playerSprite.y);
      }
      if (this.phase === "delivery") {
        this.updateDeliveryObjectives();
      } else if (this.phase === "sparring") {
        this.updateSparringPhase(dt);
      } else if (this.phase === "invasion") {
        this.updateInvasionPhase(dt);
      }
      this.updateMemoryDefenders(dt);
      this.updateShots(dt);
      this.updateParticles(dt);
      this.drawGuideTrail();
      this.drawProteinGates();
    }
    updateGates(dt) {
      for (const gate of this.gates) {
        gate.currentGapY = gate.baseY + Math.sin(this.simTime * gate.speed + gate.phaseOffset) * gate.amp;
        if (gate.cooldown > 0) gate.cooldown = Math.max(0, gate.cooldown - dt);
      }
    }
    drawProteinGates() {
      const g = this.gateGfx;
      g.clear();
      const activeAlpha = this.phase === "delivery" || this.phase === "title" || this.phase === "prep" ? 0.92 : 0.22;
      for (const gate of this.gates) {
        const topEnd = Math.max(ARENA_TOP + 12, gate.currentGapY - gate.gapHeight / 2);
        const botStart = Math.min(ARENA_BOTTOM - 12, gate.currentGapY + gate.gapHeight / 2);
        const halfW = gate.width / 2;
        if (topEnd > ARENA_TOP + 14) {
          g.fillStyle(947344, activeAlpha);
          g.fillRoundedRect(gate.x - halfW, ARENA_TOP + 8, gate.width, topEnd - (ARENA_TOP + 8), 12);
          g.lineStyle(2.5, 2282478, activeAlpha);
          g.strokeRoundedRect(gate.x - halfW, ARENA_TOP + 8, gate.width, topEnd - (ARENA_TOP + 8), 12);
          g.fillStyle(6809849, activeAlpha);
          g.fillCircle(gate.x, topEnd - 8, 7);
        }
        if (botStart < ARENA_BOTTOM - 14) {
          g.fillStyle(947344, activeAlpha);
          g.fillRoundedRect(gate.x - halfW, botStart, gate.width, ARENA_BOTTOM - 8 - botStart, 12);
          g.lineStyle(2.5, 2282478, activeAlpha);
          g.strokeRoundedRect(gate.x - halfW, botStart, gate.width, ARENA_BOTTOM - 8 - botStart, 12);
          g.fillStyle(6809849, activeAlpha);
          g.fillCircle(gate.x, botStart + 8, 7);
        }
        if (this.phase === "delivery") {
          g.lineStyle(2, 3718648, 0.55);
          g.strokeCircle(gate.x, gate.currentGapY, 12 + Math.sin(this.simTime * 5 + gate.phaseOffset) * 3);
        }
      }
    }
    drawGuideTrail() {
      const g = this.guideGfx;
      g.clear();
      if (this.phase !== "delivery") return;
      const plat = getPlatformById(this.selectedPlatform);
      const target = plat.requiresRibosome && !this.ribosomeDelivered ? this.ribosomeSprite : this.dendriticSprite;
      const pulse = 54 + Math.sin(this.simTime * 5) * 9;
      g.lineStyle(3.5, 16096779, 0.85);
      g.strokeCircle(target.x, target.y, pulse);
      g.lineStyle(2, 2282478, 0.5);
      g.strokeCircle(target.x, target.y, pulse + 12);
      const dx = target.x - this.playerX;
      const dy = target.y - this.playerY;
      const dist = Math.hypot(dx, dy);
      if (dist > 60) {
        const steps = Math.min(18, Math.floor(dist / 36));
        for (let i = 1; i < steps; i++) {
          const t = i / steps;
          const px = this.playerX + dx * t;
          const py = this.playerY + dy * t;
          g.fillStyle(959908, 0.42);
          g.fillCircle(px, py, 3.5);
        }
      }
    }
    updateScouts(dt) {
      for (const sc of this.scouts) {
        if (sc.tradeCooldown > 0) {
          sc.tradeCooldown = Math.max(0, sc.tradeCooldown - dt);
        }
        sc.sprite.y += sc.dir * sc.speed * dt;
        if (sc.sprite.y >= sc.maxY) {
          sc.sprite.y = sc.maxY;
          sc.dir = -1;
        } else if (sc.sprite.y <= sc.minY) {
          sc.sprite.y = sc.minY;
          sc.dir = 1;
        }
        sc.halo.setPosition(sc.sprite.x, sc.sprite.y);
        const ready = sc.tradeCooldown <= 0;
        sc.halo.setAlpha(ready ? 0.28 + Math.sin(this.simTime * 6) * 0.1 : 0.06);
        if (this.phase === "delivery" && ready) {
          const d = import_phaser.default.Math.Distance.Between(
            this.playerX,
            this.playerY,
            sc.sprite.x,
            sc.sprite.y
          );
          if (d < 58) {
            sc.tradeCooldown = 5;
            this.activationSpeed = Math.min(2, Math.round((this.activationSpeed + 0.25) * 100) / 100);
            this.score += 75;
            labAudio.playSfx("trade_chime");
            this.spawnBurst(sc.sprite.x, sc.sprite.y, 16638023, 12);
            this.spawnFloatingText(
              sc.sprite.x,
              sc.sprite.y - 34,
              "+25% ACTIVATION!",
              "#0e7490"
            );
            this.hud.sync(this.getSnapshot());
          }
        }
      }
    }
    updatePlayer(dt) {
      const plat = getPlatformById(this.selectedPlatform);
      const maxSpeed = plat.speed * (0.85 + this.activationSpeed * 0.25);
      let ix = 0;
      let iy = 0;
      if (this.cursors?.left.isDown || this.wasd?.A.isDown) ix -= 1;
      if (this.cursors?.right.isDown || this.wasd?.D.isDown) ix += 1;
      if (this.cursors?.up.isDown || this.wasd?.W.isDown) iy -= 1;
      if (this.cursors?.down.isDown || this.wasd?.S.isDown) iy += 1;
      const pads = navigator.getGamepads ? navigator.getGamepads() : [];
      const pad = pads[0];
      if (pad) {
        if (Math.abs(pad.axes[0] ?? 0) > 0.2) ix += pad.axes[0];
        if (Math.abs(pad.axes[1] ?? 0) > 0.2) iy += pad.axes[1];
      }
      if (ix === 0 && iy === 0 && this.pointerActive) {
        const dx = this.pointerWorldX - this.playerX;
        const dy = this.pointerWorldY - this.playerY;
        const dist = Math.hypot(dx, dy);
        if (dist > 14) {
          ix = dx / dist;
          iy = dy / dist;
        }
      }
      const mag = Math.hypot(ix, iy);
      if (mag > 0.01) {
        const nx = ix / Math.max(1, mag);
        const ny = iy / Math.max(1, mag);
        this.playerVx = import_phaser.default.Math.Linear(this.playerVx, nx * maxSpeed, Math.min(1, dt * 11));
        this.playerVy = import_phaser.default.Math.Linear(this.playerVy, ny * maxSpeed, Math.min(1, dt * 11));
      } else {
        this.playerVx *= Math.pow(1e-3, dt);
        this.playerVy *= Math.pow(1e-3, dt);
      }
      const nextX = import_phaser.default.Math.Clamp(this.playerX + this.playerVx * dt, ARENA_LEFT + 38, ARENA_RIGHT - 38);
      const nextY = import_phaser.default.Math.Clamp(this.playerY + this.playerVy * dt, ARENA_TOP + 38, ARENA_BOTTOM - 38);
      let blockedX = false;
      if (this.phase === "delivery") {
        const playerR = 26;
        for (const gate of this.gates) {
          const halfW = gate.width / 2 + playerR;
          if (Math.abs(nextX - gate.x) < halfW) {
            const topEnd = gate.currentGapY - gate.gapHeight / 2;
            const botStart = gate.currentGapY + gate.gapHeight / 2;
            if (nextY - playerR < topEnd || nextY + playerR > botStart) {
              blockedX = true;
              const pushDir = this.playerX < gate.x ? -1 : 1;
              this.playerVx = pushDir * 140;
              if (gate.cooldown <= 0) {
                gate.cooldown = 0.45;
                labAudio.playSfx("gate_hum", { volume: 0.65 });
                this.spawnBurst(gate.x + pushDir * 18, nextY, 2282478, 7);
              }
              break;
            }
          }
        }
      }
      if (!blockedX) {
        this.playerX = nextX;
      }
      this.playerY = nextY;
      this.playerSprite.setPosition(this.playerX, this.playerY);
      this.playerSprite.setAngle(this.playerVx * 0.035);
      this.playerAura.setPosition(this.playerX, this.playerY);
      this.playerAura.setScale(1 + Math.sin(this.simTime * 5) * 0.06);
    }
    updateDeliveryObjectives() {
      const plat = getPlatformById(this.selectedPlatform);
      if (!this.ribosomeDelivered) {
        const dRibo = import_phaser.default.Math.Distance.Between(
          this.playerX,
          this.playerY,
          this.ribosomeSprite.x,
          this.ribosomeSprite.y
        );
        if (dRibo < 78) {
          this.ribosomeDelivered = true;
          labAudio.playSfx("deliver");
          this.spawnBurst(this.ribosomeSprite.x, this.ribosomeSprite.y, 2282478, 18);
          if (plat.requiresRibosome) {
            this.score += 120;
            this.spawnFloatingText(
              this.ribosomeSprite.x,
              this.ribosomeSprite.y - 54,
              "SPIKE POSTER PRINTED!",
              "#0284c7"
            );
          } else {
            this.activationSpeed = Math.min(2, Math.round((this.activationSpeed + 0.2) * 100) / 100);
            this.score += 60;
            this.spawnFloatingText(
              this.ribosomeSprite.x,
              this.ribosomeSprite.y - 54,
              "RIBOSOME BOOST +20%!",
              "#0ea5a4"
            );
          }
          this.hud.sync(this.getSnapshot());
        }
      }
      const canDeliverDendritic = !plat.requiresRibosome || this.ribosomeDelivered;
      if (canDeliverDendritic && !this.dendriticDelivered) {
        const dDend = import_phaser.default.Math.Distance.Between(
          this.playerX,
          this.playerY,
          this.dendriticSprite.x,
          this.dendriticSprite.y
        );
        if (dDend < 90) {
          this.dendriticDelivered = true;
          this.score += 150;
          labAudio.playSfx("deliver");
          this.spawnBurst(this.dendriticSprite.x, this.dendriticSprite.y, 16638023, 22);
          this.spawnFloatingText(
            this.dendriticSprite.x,
            this.dendriticSprite.y - 68,
            "TARGET POSTER DISPLAYED!",
            "#0e7490"
          );
          this.phase = "sparring";
          this.dummiesCleared = 0;
          this.dummiesSpawned = 0;
          this.spawnTimer = 0.2;
          this.fireTimer = 0.25;
          this.hud.sync(this.getSnapshot());
        }
      }
    }
    updateSparringPhase(dt) {
      if (this.dummiesSpawned < this.dummiesTotal) {
        this.spawnTimer -= dt;
        if (this.spawnTimer <= 0) {
          this.spawnGerm(false);
          this.dummiesSpawned += 1;
          this.spawnTimer = 0.65;
        }
      }
      this.fireTimer -= dt;
      if (this.fireTimer <= 0 && this.germs.length > 0) {
        this.fireTimer = Math.max(0.22, 0.44 / this.activationSpeed);
        this.fireHomingShot(this.playerX, this.playerY, false);
        const randomScout = this.scouts[Math.floor(this.simTime * 3) % this.scouts.length];
        if (randomScout) {
          this.fireHomingShot(randomScout.sprite.x, randomScout.sprite.y, false);
        }
      }
      for (let i = this.germs.length - 1; i >= 0; i--) {
        const g = this.germs[i];
        g.wobblePhase += dt * 4;
        g.sprite.x += g.vx * dt;
        g.sprite.y += (g.vy + Math.sin(g.wobblePhase) * 35) * dt;
        g.sprite.y = import_phaser.default.Math.Clamp(g.sprite.y, ARENA_TOP + 52, ARENA_BOTTOM - 52);
        if (g.sprite.x < ARENA_LEFT + 50) {
          g.sprite.x = ARENA_RIGHT - 45;
        }
        const d = import_phaser.default.Math.Distance.Between(this.playerX, this.playerY, g.sprite.x, g.sprite.y);
        if (d < 56) {
          this.popGerm(i);
        }
      }
      if (this.dummiesCleared >= this.dummiesTotal && this.germs.length === 0) {
        this.phase = "vault";
        this.hud.sync(this.getSnapshot());
      }
    }
    updateInvasionPhase(dt) {
      if (this.virusesNeutralized < this.virusesTotal) {
        const progress = this.virusesNeutralized / Math.max(1, this.virusesTotal);
        const targetNow = progress * this.invasionTargetHours;
        this.invasionHours = import_phaser.default.Math.Linear(
          this.invasionHours,
          Math.max(targetNow, this.invasionHours + dt * 0.55),
          Math.min(1, dt * 6)
        );
        this.invasionHours = Math.min(this.invasionTargetHours, this.invasionHours);
        this.hud.sync(this.getSnapshot());
      }
      if (this.virusesSpawned < this.virusesTotal) {
        this.spawnTimer -= dt;
        if (this.spawnTimer <= 0) {
          this.spawnGerm(true);
          this.virusesSpawned += 1;
          this.spawnTimer = 0.26;
        }
      }
      this.fireTimer -= dt;
      if (this.fireTimer <= 0 && this.germs.length > 0) {
        this.fireTimer = Math.max(0.11, 0.2 / this.activationSpeed);
        for (let k = 0; k < Math.min(2, this.memoryDefenders.length); k++) {
          const def = this.memoryDefenders[(Math.floor(this.simTime * 10) + k) % this.memoryDefenders.length];
          if (def) {
            this.fireHomingShot(def.sprite.x, def.sprite.y, true);
          }
        }
        this.fireHomingShot(this.playerX, this.playerY, true);
      }
      for (let i = this.germs.length - 1; i >= 0; i--) {
        const g = this.germs[i];
        g.wobblePhase += dt * 5;
        g.sprite.x += g.vx * dt;
        g.sprite.y += (g.vy + Math.sin(g.wobblePhase) * 45) * dt;
        g.sprite.y = import_phaser.default.Math.Clamp(g.sprite.y, ARENA_TOP + 52, ARENA_BOTTOM - 52);
        g.sprite.angle += dt * 90;
        if (g.sprite.x < ARENA_LEFT + 70) {
          g.vx = Math.abs(g.vx);
        }
        const d = import_phaser.default.Math.Distance.Between(this.playerX, this.playerY, g.sprite.x, g.sprite.y);
        if (d < 62) {
          this.popGerm(i);
        }
      }
      if (this.virusesNeutralized >= this.virusesTotal && this.germs.length === 0) {
        this.vaultTransitionTimer += dt;
        if (this.vaultTransitionTimer >= 0.7) {
          this.vaultTransitionTimer = 0;
          this.invasionHours = this.invasionTargetHours;
          this.phase = "summary";
          labAudio.playSfx("gold_pulse", { volume: 0.85 });
          this.hud.sync(this.getSnapshot());
        }
      }
    }
    spawnGerm(isRealVirus) {
      const y = import_phaser.default.Math.Between(ARENA_TOP + 72, ARENA_BOTTOM - 72);
      const x = ARENA_RIGHT - 36;
      const sprite = this.add.image(x, y, isRealVirus ? "real_virus" : "dummy_germ").setScale(isRealVirus ? 0.25 : 0.24).setDepth(11);
      this.germs.push({
        sprite,
        vx: isRealVirus ? -import_phaser.default.Math.Between(145, 210) : -import_phaser.default.Math.Between(95, 135),
        vy: import_phaser.default.Math.Between(-35, 35),
        hp: isRealVirus ? 2 : 1,
        maxHp: isRealVirus ? 2 : 1,
        isRealVirus,
        wobblePhase: Math.random() * Math.PI * 2
      });
    }
    firePlayerPulse() {
      this.fireHomingShot(this.playerX, this.playerY, this.phase === "invasion");
      this.spawnBurst(this.playerX, this.playerY, this.phase === "invasion" ? 16638023 : 2282478, 6);
    }
    fireHomingShot(fromX, fromY, isGold) {
      if (this.germs.length === 0) return;
      let nearest = this.germs[0];
      let bestD = Infinity;
      for (const g of this.germs) {
        const d = import_phaser.default.Math.Distance.Between(fromX, fromY, g.sprite.x, g.sprite.y);
        if (d < bestD) {
          bestD = d;
          nearest = g;
        }
      }
      const angle = import_phaser.default.Math.Angle.Between(fromX, fromY, nearest.sprite.x, nearest.sprite.y);
      const speed = isGold ? 640 : 520;
      const gfx = this.add.circle(fromX, fromY, isGold ? 8 : 7, isGold ? 16638023 : 2282478, 1).setStrokeStyle(2, 16777215, 0.9).setDepth(13);
      this.shots.push({
        gfx,
        x: fromX,
        y: fromY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 1.6,
        isGold
      });
    }
    updateShots(dt) {
      for (let i = this.shots.length - 1; i >= 0; i--) {
        const s = this.shots[i];
        s.life -= dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.gfx.setPosition(s.x, s.y);
        let hit = false;
        for (let j = this.germs.length - 1; j >= 0; j--) {
          const g = this.germs[j];
          if (import_phaser.default.Math.Distance.Between(s.x, s.y, g.sprite.x, g.sprite.y) < 38) {
            g.hp -= 1;
            hit = true;
            if (g.hp <= 0) {
              this.popGerm(j);
            } else {
              this.spawnBurst(g.sprite.x, g.sprite.y, 16638023, 5);
            }
            break;
          }
        }
        if (hit || s.life <= 0) {
          s.gfx.destroy();
          this.shots.splice(i, 1);
        }
      }
    }
    popGerm(index) {
      const g = this.germs[index];
      if (!g) return;
      const { x, y } = g.sprite;
      const isReal = g.isRealVirus;
      g.sprite.destroy();
      this.germs.splice(index, 1);
      labAudio.playSfx("pop", { volume: 0.72, jitter: 0.08 });
      this.spawnBurst(x, y, isReal ? 16638023 : 3718648, isReal ? 14 : 10);
      if (isReal) {
        this.virusesNeutralized += 1;
        this.score += 35;
      } else {
        this.dummiesCleared += 1;
        this.score += 40;
        this.hud.sync(this.getSnapshot());
      }
    }
    spawnMemoryDefenders(count) {
      for (const m of this.memoryDefenders) m.sprite.destroy();
      this.memoryDefenders = [];
      for (let i = 0; i < count; i++) {
        const angle = i / count * Math.PI * 2;
        const radius = 110;
        const sprite = this.add.image(
          this.dendriticSprite.x + Math.cos(angle) * radius,
          this.dendriticSprite.y + Math.sin(angle) * radius,
          "memory_cell"
        ).setScale(0.24).setDepth(12);
        this.memoryDefenders.push({ sprite, angle, radius });
      }
    }
    updateMemoryDefenders(dt) {
      for (const m of this.memoryDefenders) {
        m.angle += dt * 1.9;
        m.sprite.x = this.dendriticSprite.x + Math.cos(m.angle) * m.radius;
        m.sprite.y = this.dendriticSprite.y + Math.sin(m.angle) * m.radius;
      }
    }
    spawnGoldShockwave(x, y) {
      for (let i = 0; i < 2; i++) {
        const ring = this.add.circle(x, y, 28, 16638023, 0.18).setStrokeStyle(5, 16096779, 0.95).setDepth(15);
        this.tweens.add({
          targets: ring,
          scale: 12 + i * 4,
          alpha: 0,
          duration: 680 + i * 180,
          ease: "Cubic.easeOut",
          onComplete: () => ring.destroy()
        });
      }
      this.spawnBurst(x, y, 16638023, 28);
    }
    spawnBurst(x, y, color, count) {
      for (let i = 0; i < count; i++) {
        const ang = Math.PI * 2 * i / count + (Math.random() - 0.5) * 0.4;
        const spd = 80 + Math.random() * 190;
        const gfx = this.add.circle(x, y, 4 + Math.random() * 4, color, 0.95).setDepth(14);
        this.particles.push({
          gfx,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          life: 0.42 + Math.random() * 0.25,
          maxLife: 0.65
        });
      }
    }
    updateParticles(dt) {
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.life -= dt;
        p.gfx.x += p.vx * dt;
        p.gfx.y += p.vy * dt;
        p.vx *= 0.94;
        p.vy *= 0.94;
        p.gfx.setAlpha(Math.max(0, p.life / p.maxLife));
        if (p.life <= 0) {
          p.gfx.destroy();
          this.particles.splice(i, 1);
        }
      }
    }
    spawnFloatingText(x, y, text, color) {
      const txt = this.add.text(x, y, text, {
        fontFamily: "ChakraPetch, sans-serif",
        fontSize: "18px",
        color,
        stroke: "#ffffff",
        strokeThickness: 5
      }).setOrigin(0.5).setDepth(18);
      this.tweens.add({
        targets: txt,
        y: y - 48,
        alpha: 0,
        duration: 1100,
        ease: "Quad.easeOut",
        onComplete: () => txt.destroy()
      });
    }
    setPaused(p) {
      this.paused = p;
    }
    getSnapshot() {
      return {
        screen: this.phase === "title" ? "title" : this.phase === "summary" ? "gameover" : "playing",
        phase: this.phase,
        score: this.score,
        lives: 3,
        memoryBadges: this.memoryBadges,
        activationSpeed: this.activationSpeed,
        platform: this.selectedPlatform,
        completedPlatforms: [...this.completedPlatforms],
        ribosomeDelivered: this.ribosomeDelivered,
        dendriticDelivered: this.dendriticDelivered,
        dummiesCleared: this.dummiesCleared,
        dummiesTotal: this.dummiesTotal,
        virusesNeutralized: this.virusesNeutralized,
        virusesTotal: this.virusesTotal,
        invasionHours: this.invasionHours,
        pathogenDamage: 0,
        player: { x: Math.round(this.playerX), y: Math.round(this.playerY) }
      };
    }
  };

  // src/main.ts
  function enableTileSpriteHardwareRepeat(game) {
    const nodes = game.renderer?.renderNodes;
    const submitter = nodes?.getNode?.("SubmitterTileSprite");
    const texturer = nodes?.getNode?.("TexturerTileSprite");
    if (!submitter || !texturer || texturer._hwRepeatPatched || !texturer.run) return;
    texturer._hwRepeatPatched = true;
    const origRun = texturer.run;
    texturer.run = function(ctx, go, el) {
      origRun.call(this, ctx, go, el);
      const f = this.frame;
      const glTex = f?.source?.glTexture;
      const hwRepeat = !go.isCropped && glTex?.wrapS === import_phaser2.default.Textures.WrapMode.REPEAT && glTex?.wrapT === import_phaser2.default.Textures.WrapMode.REPEAT && f?.u0 === 0 && f?.v0 === 1 && f?.u1 === 1 && f?.v1 === 0;
      if (submitter._renderOptions) {
        submitter._renderOptions.wrapFrame = !hwRepeat;
      }
      if (hwRepeat && this.uvMatrix) {
        const q = this.uvMatrix.quad;
        q[1] = 1 - q[1];
        q[3] = 1 - q[3];
        q[5] = 1 - q[5];
        q[7] = 1 - q[7];
      }
    };
  }
  async function boot() {
    if (document.fonts?.ready) {
      try {
        await document.fonts.ready;
      } catch {
      }
    }
    const dojoScene = new DojoScene();
    const game = new import_phaser2.default.Game({
      type: import_phaser2.default.AUTO,
      parent: "game-container",
      backgroundColor: "#dff4fb",
      scale: {
        mode: import_phaser2.default.Scale.RESIZE,
        width: window.innerWidth,
        height: window.innerHeight
      },
      render: {
        antialias: true,
        mipmapFilter: "LINEAR_MIPMAP_LINEAR"
      },
      callbacks: {
        postBoot: (g) => {
          enableTileSpriteHardwareRepeat(g);
          g.canvas?.addEventListener("webglcontextlost", (e) => {
            e.preventDefault();
          });
        }
      },
      scene: [dojoScene]
    });
    const handle = {
      get state() {
        return dojoScene.getSnapshot();
      },
      sim(seconds) {
        const steps = Math.max(1, Math.round(seconds / (1 / 60)));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          dojoScene.stepSimulation(dt);
        }
      },
      pause() {
        dojoScene.setPaused(true);
      },
      resume() {
        dojoScene.setPaused(false);
      },
      startDrill() {
        dojoScene.openPrepPhase();
      },
      selectPlatform(id) {
        dojoScene.selectPlatform(id);
      },
      launchPayload() {
        dojoScene.launchPayload();
      },
      matchVault(shape) {
        dojoScene.handleVaultGuess(shape);
      }
    };
    window.game = handle;
    window.__phaserGame = game;
  }
  void boot();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLUdnTHVDQi9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uL3NyYy9tYWluLnRzIiwgIi4uL3NyYy9zY2VuZXMvRG9qb1NjZW5lLnRzIiwgIi4uL3NyYy9kYXRhL3BsYXRmb3Jtcy50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvYXVkaW8udHMiLCAiLi4vc3JjL2F1ZGlvL2xhYkF1ZGlvLnRzIiwgIi4uL3NyYy91aS9odWRDb250cm9sbGVyLnRzIl0sCiAgInNvdXJjZXNDb250ZW50IjogWyJtb2R1bGUuZXhwb3J0cyA9IGdsb2JhbFRoaXMuUGhhc2VyO1xuIiwgImltcG9ydCBQaGFzZXIgZnJvbSAncGhhc2VyJztcbmltcG9ydCB7IERvam9TY2VuZSB9IGZyb20gJy4vc2NlbmVzL0Rvam9TY2VuZSc7XG5pbXBvcnQgdHlwZSB7IEFudGlnZW5TaGFwZSwgR2FtZUhhbmRsZSwgVmFjY2luZVBsYXRmb3JtSWQgfSBmcm9tICcuL3R5cGVzJztcblxuZnVuY3Rpb24gZW5hYmxlVGlsZVNwcml0ZUhhcmR3YXJlUmVwZWF0KGdhbWU6IFBoYXNlci5HYW1lKTogdm9pZCB7XG4gIGNvbnN0IG5vZGVzID0gKGdhbWUucmVuZGVyZXIgYXMgdW5rbm93biBhcyB7XG4gICAgcmVuZGVyTm9kZXM/OiB7IGdldE5vZGU/OiAobmFtZTogc3RyaW5nKSA9PiBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPiB8IHVuZGVmaW5lZCB9O1xuICB9KT8ucmVuZGVyTm9kZXM7XG4gIGNvbnN0IHN1Ym1pdHRlciA9IG5vZGVzPy5nZXROb2RlPy4oJ1N1Ym1pdHRlclRpbGVTcHJpdGUnKSBhc1xuICAgIHwgeyBfcmVuZGVyT3B0aW9ucz86IHsgd3JhcEZyYW1lPzogYm9vbGVhbiB9IH1cbiAgICB8IHVuZGVmaW5lZDtcbiAgY29uc3QgdGV4dHVyZXIgPSBub2Rlcz8uZ2V0Tm9kZT8uKCdUZXh0dXJlclRpbGVTcHJpdGUnKSBhc1xuICAgIHwge1xuICAgICAgICBfaHdSZXBlYXRQYXRjaGVkPzogYm9vbGVhbjtcbiAgICAgICAgcnVuPzogKGN0eDogdW5rbm93biwgZ286IHsgaXNDcm9wcGVkPzogYm9vbGVhbiB9LCBlbDogdW5rbm93bikgPT4gdm9pZDtcbiAgICAgICAgZnJhbWU/OiB7XG4gICAgICAgICAgdTA6IG51bWJlcjtcbiAgICAgICAgICB2MDogbnVtYmVyO1xuICAgICAgICAgIHUxOiBudW1iZXI7XG4gICAgICAgICAgdjE6IG51bWJlcjtcbiAgICAgICAgICBzb3VyY2U/OiB7IGdsVGV4dHVyZT86IHsgd3JhcFM6IG51bWJlcjsgd3JhcFQ6IG51bWJlciB9IH07XG4gICAgICAgIH07XG4gICAgICAgIHV2TWF0cml4PzogeyBxdWFkOiBudW1iZXJbXSB9O1xuICAgICAgfVxuICAgIHwgdW5kZWZpbmVkO1xuXG4gIGlmICghc3VibWl0dGVyIHx8ICF0ZXh0dXJlciB8fCB0ZXh0dXJlci5faHdSZXBlYXRQYXRjaGVkIHx8ICF0ZXh0dXJlci5ydW4pIHJldHVybjtcbiAgdGV4dHVyZXIuX2h3UmVwZWF0UGF0Y2hlZCA9IHRydWU7XG4gIGNvbnN0IG9yaWdSdW4gPSB0ZXh0dXJlci5ydW47XG4gIHRleHR1cmVyLnJ1biA9IGZ1bmN0aW9uIChjdHg6IHVua25vd24sIGdvOiB7IGlzQ3JvcHBlZD86IGJvb2xlYW4gfSwgZWw6IHVua25vd24pIHtcbiAgICBvcmlnUnVuLmNhbGwodGhpcywgY3R4LCBnbywgZWwpO1xuICAgIGNvbnN0IGYgPSB0aGlzLmZyYW1lO1xuICAgIGNvbnN0IGdsVGV4ID0gZj8uc291cmNlPy5nbFRleHR1cmU7XG4gICAgY29uc3QgaHdSZXBlYXQgPVxuICAgICAgIWdvLmlzQ3JvcHBlZCAmJlxuICAgICAgZ2xUZXg/LndyYXBTID09PSBQaGFzZXIuVGV4dHVyZXMuV3JhcE1vZGUuUkVQRUFUICYmXG4gICAgICBnbFRleD8ud3JhcFQgPT09IFBoYXNlci5UZXh0dXJlcy5XcmFwTW9kZS5SRVBFQVQgJiZcbiAgICAgIGY/LnUwID09PSAwICYmXG4gICAgICBmPy52MCA9PT0gMSAmJlxuICAgICAgZj8udTEgPT09IDEgJiZcbiAgICAgIGY/LnYxID09PSAwO1xuICAgIGlmIChzdWJtaXR0ZXIuX3JlbmRlck9wdGlvbnMpIHtcbiAgICAgIHN1Ym1pdHRlci5fcmVuZGVyT3B0aW9ucy53cmFwRnJhbWUgPSAhaHdSZXBlYXQ7XG4gICAgfVxuICAgIGlmIChod1JlcGVhdCAmJiB0aGlzLnV2TWF0cml4KSB7XG4gICAgICBjb25zdCBxID0gdGhpcy51dk1hdHJpeC5xdWFkO1xuICAgICAgcVsxXSA9IDEgLSBxWzFdO1xuICAgICAgcVszXSA9IDEgLSBxWzNdO1xuICAgICAgcVs1XSA9IDEgLSBxWzVdO1xuICAgICAgcVs3XSA9IDEgLSBxWzddO1xuICAgIH1cbiAgfTtcbn1cblxuYXN5bmMgZnVuY3Rpb24gYm9vdCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgaWYgKGRvY3VtZW50LmZvbnRzPy5yZWFkeSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBkb2N1bWVudC5mb250cy5yZWFkeTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIENvbnRpbnVlIHdpdGggZmFsbGJhY2sgZm9udHMgaWYgYnJvd3NlciByZWplY3RzIGZvbnQgcHJvbWlzZVxuICAgIH1cbiAgfVxuXG4gIGNvbnN0IGRvam9TY2VuZSA9IG5ldyBEb2pvU2NlbmUoKTtcblxuICBjb25zdCBnYW1lID0gbmV3IFBoYXNlci5HYW1lKHtcbiAgICB0eXBlOiBQaGFzZXIuQVVUTyxcbiAgICBwYXJlbnQ6ICdnYW1lLWNvbnRhaW5lcicsXG4gICAgYmFja2dyb3VuZENvbG9yOiAnI2RmZjRmYicsXG4gICAgc2NhbGU6IHtcbiAgICAgIG1vZGU6IFBoYXNlci5TY2FsZS5SRVNJWkUsXG4gICAgICB3aWR0aDogd2luZG93LmlubmVyV2lkdGgsXG4gICAgICBoZWlnaHQ6IHdpbmRvdy5pbm5lckhlaWdodCxcbiAgICB9LFxuICAgIHJlbmRlcjoge1xuICAgICAgYW50aWFsaWFzOiB0cnVlLFxuICAgICAgbWlwbWFwRmlsdGVyOiAnTElORUFSX01JUE1BUF9MSU5FQVInLFxuICAgIH0sXG4gICAgY2FsbGJhY2tzOiB7XG4gICAgICBwb3N0Qm9vdDogKGcpID0+IHtcbiAgICAgICAgZW5hYmxlVGlsZVNwcml0ZUhhcmR3YXJlUmVwZWF0KGcpO1xuICAgICAgICBnLmNhbnZhcz8uYWRkRXZlbnRMaXN0ZW5lcignd2ViZ2xjb250ZXh0bG9zdCcsIChlKSA9PiB7XG4gICAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICB9KTtcbiAgICAgIH0sXG4gICAgfSxcbiAgICBzY2VuZTogW2Rvam9TY2VuZV0sXG4gIH0pO1xuXG4gIGNvbnN0IGhhbmRsZTogR2FtZUhhbmRsZSA9IHtcbiAgICBnZXQgc3RhdGUoKSB7XG4gICAgICByZXR1cm4gZG9qb1NjZW5lLmdldFNuYXBzaG90KCk7XG4gICAgfSxcbiAgICBzaW0oc2Vjb25kczogbnVtYmVyKSB7XG4gICAgICBjb25zdCBzdGVwcyA9IE1hdGgubWF4KDEsIE1hdGgucm91bmQoc2Vjb25kcyAvICgxIC8gNjApKSk7XG4gICAgICBjb25zdCBkdCA9IHNlY29uZHMgLyBzdGVwcztcbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgc3RlcHM7IGkrKykge1xuICAgICAgICBkb2pvU2NlbmUuc3RlcFNpbXVsYXRpb24oZHQpO1xuICAgICAgfVxuICAgIH0sXG4gICAgcGF1c2UoKSB7XG4gICAgICBkb2pvU2NlbmUuc2V0UGF1c2VkKHRydWUpO1xuICAgIH0sXG4gICAgcmVzdW1lKCkge1xuICAgICAgZG9qb1NjZW5lLnNldFBhdXNlZChmYWxzZSk7XG4gICAgfSxcbiAgICBzdGFydERyaWxsKCkge1xuICAgICAgZG9qb1NjZW5lLm9wZW5QcmVwUGhhc2UoKTtcbiAgICB9LFxuICAgIHNlbGVjdFBsYXRmb3JtKGlkOiBWYWNjaW5lUGxhdGZvcm1JZCkge1xuICAgICAgZG9qb1NjZW5lLnNlbGVjdFBsYXRmb3JtKGlkKTtcbiAgICB9LFxuICAgIGxhdW5jaFBheWxvYWQoKSB7XG4gICAgICBkb2pvU2NlbmUubGF1bmNoUGF5bG9hZCgpO1xuICAgIH0sXG4gICAgbWF0Y2hWYXVsdChzaGFwZTogQW50aWdlblNoYXBlKSB7XG4gICAgICBkb2pvU2NlbmUuaGFuZGxlVmF1bHRHdWVzcyhzaGFwZSk7XG4gICAgfSxcbiAgfTtcblxuICB3aW5kb3cuZ2FtZSA9IGhhbmRsZTtcblxuICAvLyBLZWVwIHJlZmVyZW5jZSBsaXZlIHNvIGJ1bmRsZXJzIG5ldmVyIHRyZWUtc2hha2UgUGhhc2VyIGluc3RhbmNlXG4gICh3aW5kb3cgYXMgdW5rbm93biBhcyB7IF9fcGhhc2VyR2FtZT86IFBoYXNlci5HYW1lIH0pLl9fcGhhc2VyR2FtZSA9IGdhbWU7XG59XG5cbnZvaWQgYm9vdCgpO1xuIiwgImltcG9ydCBQaGFzZXIgZnJvbSAncGhhc2VyJztcbmltcG9ydCB7IGdldFBsYXRmb3JtQnlJZCwgVkFDQ0lORV9QTEFURk9STVMgfSBmcm9tICcuLi9kYXRhL3BsYXRmb3Jtcyc7XG5pbXBvcnQgeyBsYWJBdWRpbyB9IGZyb20gJy4uL2F1ZGlvL2xhYkF1ZGlvJztcbmltcG9ydCB7IEh1ZENvbnRyb2xsZXIgfSBmcm9tICcuLi91aS9odWRDb250cm9sbGVyJztcbmltcG9ydCB0eXBlIHtcbiAgQW50aWdlblNoYXBlLFxuICBHYW1lUGhhc2UsXG4gIEdhbWVTdGF0ZVNuYXBzaG90LFxuICBWYWNjaW5lUGxhdGZvcm1JZCxcbn0gZnJvbSAnLi4vdHlwZXMnO1xuXG5jb25zdCBXT1JMRF9XID0gMTQwMDtcbmNvbnN0IFdPUkxEX0ggPSA4NDA7XG5jb25zdCBBUkVOQV9UT1AgPSAxMTA7XG5jb25zdCBBUkVOQV9CT1RUT00gPSBXT1JMRF9IIC0gOTA7XG5jb25zdCBBUkVOQV9MRUZUID0gODY7XG5jb25zdCBBUkVOQV9SSUdIVCA9IFdPUkxEX1cgLSA4NjtcblxuaW50ZXJmYWNlIFByb3RlaW5HYXRlIHtcbiAgeDogbnVtYmVyO1xuICBiYXNlWTogbnVtYmVyO1xuICBhbXA6IG51bWJlcjtcbiAgc3BlZWQ6IG51bWJlcjtcbiAgcGhhc2VPZmZzZXQ6IG51bWJlcjtcbiAgZ2FwSGVpZ2h0OiBudW1iZXI7XG4gIGN1cnJlbnRHYXBZOiBudW1iZXI7XG4gIHdpZHRoOiBudW1iZXI7XG4gIGNvb2xkb3duOiBudW1iZXI7XG59XG5cbmludGVyZmFjZSBQYXRyb2xTY291dCB7XG4gIHNwcml0ZTogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBoYWxvOiBQaGFzZXIuR2FtZU9iamVjdHMuQXJjO1xuICBiYXNlWDogbnVtYmVyO1xuICBtaW5ZOiBudW1iZXI7XG4gIG1heFk6IG51bWJlcjtcbiAgc3BlZWQ6IG51bWJlcjtcbiAgZGlyOiBudW1iZXI7XG4gIHRyYWRlQ29vbGRvd246IG51bWJlcjtcbn1cblxuaW50ZXJmYWNlIEdlcm1FbnRpdHkge1xuICBzcHJpdGU6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgdng6IG51bWJlcjtcbiAgdnk6IG51bWJlcjtcbiAgaHA6IG51bWJlcjtcbiAgbWF4SHA6IG51bWJlcjtcbiAgaXNSZWFsVmlydXM6IGJvb2xlYW47XG4gIHdvYmJsZVBoYXNlOiBudW1iZXI7XG59XG5cbmludGVyZmFjZSBBbnRpYm9keVNob3Qge1xuICBnZng6IFBoYXNlci5HYW1lT2JqZWN0cy5BcmM7XG4gIHg6IG51bWJlcjtcbiAgeTogbnVtYmVyO1xuICB2eDogbnVtYmVyO1xuICB2eTogbnVtYmVyO1xuICBsaWZlOiBudW1iZXI7XG4gIGlzR29sZDogYm9vbGVhbjtcbn1cblxuaW50ZXJmYWNlIEZsb2F0aW5nUGFydGljbGUge1xuICBnZng6IFBoYXNlci5HYW1lT2JqZWN0cy5BcmM7XG4gIHZ4OiBudW1iZXI7XG4gIHZ5OiBudW1iZXI7XG4gIGxpZmU6IG51bWJlcjtcbiAgbWF4TGlmZTogbnVtYmVyO1xufVxuXG5leHBvcnQgY2xhc3MgRG9qb1NjZW5lIGV4dGVuZHMgUGhhc2VyLlNjZW5lIHtcbiAgcHJpdmF0ZSBodWQhOiBIdWRDb250cm9sbGVyO1xuXG4gIC8vIEJhY2tncm91bmQgJiB3b3JsZCB2aXN1YWxzXG4gIHByaXZhdGUgZmxvb3JUaWxlITogUGhhc2VyLkdhbWVPYmplY3RzLlRpbGVTcHJpdGU7XG4gIHByaXZhdGUgYXJlbmFHZnghOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgZ3VpZGVHZnghOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgZ2F0ZUdmeCE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcblxuICAvLyBTdGF0aW9uc1xuICBwcml2YXRlIHJpYm9zb21lU3ByaXRlITogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcml2YXRlIHJpYm9zb21lTGFiZWwhOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgcHJpdmF0ZSBkZW5kcml0aWNTcHJpdGUhOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHByaXZhdGUgZGVuZHJpdGljTGFiZWwhOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgcHJpdmF0ZSBsYXVuY2hMYWJlbCE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuXG4gIC8vIFBsYXllciBwYXlsb2FkXG4gIHByaXZhdGUgcGxheWVyU3ByaXRlITogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcml2YXRlIHBsYXllckF1cmEhOiBQaGFzZXIuR2FtZU9iamVjdHMuQXJjO1xuICBwcml2YXRlIHBsYXllclggPSAxODA7XG4gIHByaXZhdGUgcGxheWVyWSA9IFdPUkxEX0ggLyAyO1xuICBwcml2YXRlIHBsYXllclZ4ID0gMDtcbiAgcHJpdmF0ZSBwbGF5ZXJWeSA9IDA7XG5cbiAgLy8gRW50aXRpZXNcbiAgcHJpdmF0ZSBnYXRlczogUHJvdGVpbkdhdGVbXSA9IFtdO1xuICBwcml2YXRlIHNjb3V0czogUGF0cm9sU2NvdXRbXSA9IFtdO1xuICBwcml2YXRlIGdlcm1zOiBHZXJtRW50aXR5W10gPSBbXTtcbiAgcHJpdmF0ZSBtZW1vcnlEZWZlbmRlcnM6IHsgc3ByaXRlOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7IGFuZ2xlOiBudW1iZXI7IHJhZGl1czogbnVtYmVyIH1bXSA9IFtdO1xuICBwcml2YXRlIHNob3RzOiBBbnRpYm9keVNob3RbXSA9IFtdO1xuICBwcml2YXRlIHBhcnRpY2xlczogRmxvYXRpbmdQYXJ0aWNsZVtdID0gW107XG5cbiAgLy8gSW5wdXRcbiAgcHJpdmF0ZSBjdXJzb3JzPzogUGhhc2VyLlR5cGVzLklucHV0LktleWJvYXJkLkN1cnNvcktleXM7XG4gIHByaXZhdGUgd2FzZD86IHtcbiAgICBXOiBQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuS2V5O1xuICAgIEE6IFBoYXNlci5JbnB1dC5LZXlib2FyZC5LZXk7XG4gICAgUzogUGhhc2VyLklucHV0LktleWJvYXJkLktleTtcbiAgICBEOiBQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuS2V5O1xuICB9O1xuICBwcml2YXRlIHBvaW50ZXJBY3RpdmUgPSBmYWxzZTtcbiAgcHJpdmF0ZSBwb2ludGVyV29ybGRYID0gMTgwO1xuICBwcml2YXRlIHBvaW50ZXJXb3JsZFkgPSBXT1JMRF9IIC8gMjtcblxuICAvLyBTaW11bGF0aW9uIHN0YXRlXG4gIHByaXZhdGUgc2ltVGltZSA9IDA7XG4gIHByaXZhdGUgcGhhc2U6IEdhbWVQaGFzZSA9ICd0aXRsZSc7XG4gIHByaXZhdGUgc2VsZWN0ZWRQbGF0Zm9ybTogVmFjY2luZVBsYXRmb3JtSWQgPSAnbXJuYSc7XG4gIHByaXZhdGUgY29tcGxldGVkUGxhdGZvcm1zOiBWYWNjaW5lUGxhdGZvcm1JZFtdID0gW107XG4gIHByaXZhdGUgc2NvcmUgPSAwO1xuICBwcml2YXRlIG1lbW9yeUJhZGdlcyA9IDA7XG4gIHByaXZhdGUgYWN0aXZhdGlvblNwZWVkID0gMS4wO1xuICBwcml2YXRlIHJpYm9zb21lRGVsaXZlcmVkID0gZmFsc2U7XG4gIHByaXZhdGUgZGVuZHJpdGljRGVsaXZlcmVkID0gZmFsc2U7XG4gIHByaXZhdGUgZHVtbWllc0NsZWFyZWQgPSAwO1xuICBwcml2YXRlIGR1bW1pZXNUb3RhbCA9IDY7XG4gIHByaXZhdGUgZHVtbWllc1NwYXduZWQgPSAwO1xuICBwcml2YXRlIHNwYXduVGltZXIgPSAwO1xuICBwcml2YXRlIGZpcmVUaW1lciA9IDA7XG4gIHByaXZhdGUgdmlydXNlc05ldXRyYWxpemVkID0gMDtcbiAgcHJpdmF0ZSB2aXJ1c2VzVG90YWwgPSAxNDtcbiAgcHJpdmF0ZSB2aXJ1c2VzU3Bhd25lZCA9IDA7XG4gIHByaXZhdGUgaW52YXNpb25Ib3VycyA9IDA7XG4gIHByaXZhdGUgaW52YXNpb25UYXJnZXRIb3VycyA9IDQ7XG4gIHByaXZhdGUgdmF1bHRUcmFuc2l0aW9uVGltZXIgPSAwO1xuICBwcml2YXRlIHBhdXNlZCA9IGZhbHNlO1xuXG4gIHByaXZhdGUgYm91bmRSZXNpemU/OiAoZ2FtZVNpemU6IFBoYXNlci5TdHJ1Y3RzLlNpemUpID0+IHZvaWQ7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgc3VwZXIoeyBrZXk6ICdEb2pvU2NlbmUnIH0pO1xuICB9XG5cbiAgcHJlbG9hZCgpOiB2b2lkIHtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2xhYl9mbG9vcicsICdhc3NldHMvYmFja2dyb3VuZHMvbGFiX2Zsb29yLnBuZycpO1xuICAgIGZvciAoY29uc3QgcCBvZiBWQUNDSU5FX1BMQVRGT1JNUykge1xuICAgICAgdGhpcy5sb2FkLmltYWdlKHAuc3ByaXRlS2V5LCBwLnNwcml0ZVBhdGgpO1xuICAgIH1cbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ3JpYm9zb21lJywgJ2Fzc2V0cy9zcHJpdGVzL3JpYm9zb21lLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnZGVuZHJpdGljX2NlbGwnLCAnYXNzZXRzL3Nwcml0ZXMvZGVuZHJpdGljX2NlbGwucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdzY291dCcsICdhc3NldHMvc3ByaXRlcy9zY291dC5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2R1bW15X2dlcm0nLCAnYXNzZXRzL3Nwcml0ZXMvZHVtbXlfZ2VybS5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ3JlYWxfdmlydXMnLCAnYXNzZXRzL3Nwcml0ZXMvcmVhbF92aXJ1cy5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ21lbW9yeV9jZWxsJywgJ2Fzc2V0cy9zcHJpdGVzL21lbW9yeV9jZWxsLnBuZycpO1xuICB9XG5cbiAgY3JlYXRlKCk6IHZvaWQge1xuICAgIC8vIFJlc2V0IHNpbmdsZXRvbiBzdGF0ZSBvbiByZXN0YXJ0XG4gICAgdGhpcy5zaW1UaW1lID0gMDtcbiAgICB0aGlzLnBoYXNlID0gJ3RpdGxlJztcbiAgICB0aGlzLnNlbGVjdGVkUGxhdGZvcm0gPSAnbXJuYSc7XG4gICAgdGhpcy5jb21wbGV0ZWRQbGF0Zm9ybXMgPSBbXTtcbiAgICB0aGlzLnNjb3JlID0gMDtcbiAgICB0aGlzLm1lbW9yeUJhZGdlcyA9IDA7XG4gICAgdGhpcy5hY3RpdmF0aW9uU3BlZWQgPSAxLjA7XG4gICAgdGhpcy5yaWJvc29tZURlbGl2ZXJlZCA9IGZhbHNlO1xuICAgIHRoaXMuZGVuZHJpdGljRGVsaXZlcmVkID0gZmFsc2U7XG4gICAgdGhpcy5kdW1taWVzQ2xlYXJlZCA9IDA7XG4gICAgdGhpcy5kdW1taWVzU3Bhd25lZCA9IDA7XG4gICAgdGhpcy52aXJ1c2VzTmV1dHJhbGl6ZWQgPSAwO1xuICAgIHRoaXMudmlydXNlc1NwYXduZWQgPSAwO1xuICAgIHRoaXMuaW52YXNpb25Ib3VycyA9IDA7XG4gICAgdGhpcy52YXVsdFRyYW5zaXRpb25UaW1lciA9IDA7XG4gICAgdGhpcy5wYXVzZWQgPSBmYWxzZTtcbiAgICB0aGlzLnBsYXllclggPSAxODA7XG4gICAgdGhpcy5wbGF5ZXJZID0gV09STERfSCAvIDI7XG4gICAgdGhpcy5wbGF5ZXJWeCA9IDA7XG4gICAgdGhpcy5wbGF5ZXJWeSA9IDA7XG4gICAgdGhpcy5wb2ludGVyQWN0aXZlID0gZmFsc2U7XG4gICAgdGhpcy5wb2ludGVyV29ybGRYID0gMTgwO1xuICAgIHRoaXMucG9pbnRlcldvcmxkWSA9IFdPUkxEX0ggLyAyO1xuICAgIHRoaXMuZ2F0ZXMgPSBbXTtcbiAgICB0aGlzLnNjb3V0cyA9IFtdO1xuICAgIHRoaXMuZ2VybXMgPSBbXTtcbiAgICB0aGlzLm1lbW9yeURlZmVuZGVycyA9IFtdO1xuICAgIHRoaXMuc2hvdHMgPSBbXTtcbiAgICB0aGlzLnBhcnRpY2xlcyA9IFtdO1xuXG4gICAgdm9pZCBsYWJBdWRpby5pbml0KCk7XG5cbiAgICAvLyBTZWFtbGVzcyBsYWIgZmxvb3IgVGlsZVNwcml0ZVxuICAgIHRoaXMuZmxvb3JUaWxlID0gdGhpcy5hZGRcbiAgICAgIC50aWxlU3ByaXRlKFdPUkxEX1cgLyAyLCBXT1JMRF9IIC8gMiwgV09STERfVyArIDQwMCwgV09STERfSCArIDQwMCwgJ2xhYl9mbG9vcicpXG4gICAgICAuc2V0RGVwdGgoMCk7XG5cbiAgICAvLyBBcmVuYSBib3VuZGFyeSBhbmQgem9uZXMgZ3JhcGhpY3NcbiAgICB0aGlzLmFyZW5hR2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCgyKTtcbiAgICB0aGlzLmRyYXdBcmVuYUZyYW1lKCk7XG5cbiAgICAvLyBHdWlkZSAmIEdhdGVzIGdyYXBoaWNzXG4gICAgdGhpcy5ndWlkZUdmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoNCk7XG4gICAgdGhpcy5nYXRlR2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCg2KTtcblxuICAgIC8vIFN0YXRpb25zOiBSaWJvc29tZSAobWlkLXJpZ2h0IHVwcGVyKSBhbmQgRGVuZHJpdGljIENlbGwgKGZhci1yaWdodCBjZW50ZXIpXG4gICAgdGhpcy5sYXVuY2hMYWJlbCA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgxODAsIEFSRU5BX1RPUCArIDI2LCAnTEFVTkNIIFBBRCcsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ0NoYWtyYVBldGNoLCBzYW5zLXNlcmlmJyxcbiAgICAgICAgZm9udFNpemU6ICcxNnB4JyxcbiAgICAgICAgY29sb3I6ICcjMGU3NDkwJyxcbiAgICAgICAgYmFja2dyb3VuZENvbG9yOiAncmdiYSgyNTUsMjU1LDI1NSwwLjgyKScsXG4gICAgICAgIHBhZGRpbmc6IHsgeDogOCwgeTogNCB9LFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41KVxuICAgICAgLnNldERlcHRoKDUpO1xuXG4gICAgdGhpcy5yaWJvc29tZVNwcml0ZSA9IHRoaXMuYWRkXG4gICAgICAuaW1hZ2UoOTkwLCAyNjUsICdyaWJvc29tZScpXG4gICAgICAuc2V0U2NhbGUoMC40NilcbiAgICAgIC5zZXREZXB0aCg4KTtcbiAgICB0aGlzLnJpYm9zb21lTGFiZWwgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoOTkwLCAzNDQsICdSSUJPU09NRSBQUklOVEVSJywge1xuICAgICAgICBmb250RmFtaWx5OiAnQ2hha3JhUGV0Y2gsIHNhbnMtc2VyaWYnLFxuICAgICAgICBmb250U2l6ZTogJzE0cHgnLFxuICAgICAgICBjb2xvcjogJyMwYjI1NDUnLFxuICAgICAgICBiYWNrZ3JvdW5kQ29sb3I6ICdyZ2JhKDIyNCwyNDIsMjU0LDAuOSknLFxuICAgICAgICBwYWRkaW5nOiB7IHg6IDgsIHk6IDMgfSxcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAuNSlcbiAgICAgIC5zZXREZXB0aCg5KTtcblxuICAgIHRoaXMuZGVuZHJpdGljU3ByaXRlID0gdGhpcy5hZGRcbiAgICAgIC5pbWFnZSgxMTg1LCA0ODUsICdkZW5kcml0aWNfY2VsbCcpXG4gICAgICAuc2V0U2NhbGUoMC41NilcbiAgICAgIC5zZXREZXB0aCg4KTtcbiAgICB0aGlzLmRlbmRyaXRpY0xhYmVsID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KDExODUsIDU3OCwgJ0RFTkRSSVRJQyBDRUxMJywge1xuICAgICAgICBmb250RmFtaWx5OiAnQ2hha3JhUGV0Y2gsIHNhbnMtc2VyaWYnLFxuICAgICAgICBmb250U2l6ZTogJzE1cHgnLFxuICAgICAgICBjb2xvcjogJyMwYjI1NDUnLFxuICAgICAgICBiYWNrZ3JvdW5kQ29sb3I6ICdyZ2JhKDIyNCwyNDIsMjU0LDAuOTIpJyxcbiAgICAgICAgcGFkZGluZzogeyB4OiA5LCB5OiAzIH0sXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUpXG4gICAgICAuc2V0RGVwdGgoOSk7XG5cbiAgICAvLyBTaGlmdGluZyBQcm90ZWluIEdhdGVzICgzIGNvbHVtbnMpXG4gICAgdGhpcy5jcmVhdGVQcm90ZWluR2F0ZXMoKTtcblxuICAgIC8vIFBhdHJvbGxpbmcgSW1tdW5lIFNjb3V0cyAoMyBmcmllbmRseSBzY291dHMgaW4gbGFuZXMgYmV0d2VlbiBnYXRlcylcbiAgICB0aGlzLmNyZWF0ZVBhdHJvbFNjb3V0cygpO1xuXG4gICAgLy8gUGxheWVyIHZhY2NpbmUgcGF5bG9hZFxuICAgIHRoaXMucGxheWVyQXVyYSA9IHRoaXMuYWRkXG4gICAgICAuY2lyY2xlKHRoaXMucGxheWVyWCwgdGhpcy5wbGF5ZXJZLCA0MCwgMHgyMmQzZWUsIDAuMjIpXG4gICAgICAuc2V0U3Ryb2tlU3R5bGUoMi41LCAweDBlYTVhNCwgMC44KVxuICAgICAgLnNldERlcHRoKDExKTtcblxuICAgIHRoaXMucGxheWVyU3ByaXRlID0gdGhpcy5hZGRcbiAgICAgIC5pbWFnZSh0aGlzLnBsYXllclgsIHRoaXMucGxheWVyWSwgJ3BheWxvYWRfbXJuYScpXG4gICAgICAuc2V0U2NhbGUoMC4yOClcbiAgICAgIC5zZXREZXB0aCgxMik7XG5cbiAgICAvLyBJbnB1dCBzZXR1cFxuICAgIGlmICh0aGlzLmlucHV0LmtleWJvYXJkKSB7XG4gICAgICB0aGlzLmN1cnNvcnMgPSB0aGlzLmlucHV0LmtleWJvYXJkLmNyZWF0ZUN1cnNvcktleXMoKTtcbiAgICAgIHRoaXMud2FzZCA9IHtcbiAgICAgICAgVzogdGhpcy5pbnB1dC5rZXlib2FyZC5hZGRLZXkoUGhhc2VyLklucHV0LktleWJvYXJkLktleUNvZGVzLlcpLFxuICAgICAgICBBOiB0aGlzLmlucHV0LmtleWJvYXJkLmFkZEtleShQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuS2V5Q29kZXMuQSksXG4gICAgICAgIFM6IHRoaXMuaW5wdXQua2V5Ym9hcmQuYWRkS2V5KFBoYXNlci5JbnB1dC5LZXlib2FyZC5LZXlDb2Rlcy5TKSxcbiAgICAgICAgRDogdGhpcy5pbnB1dC5rZXlib2FyZC5hZGRLZXkoUGhhc2VyLklucHV0LktleWJvYXJkLktleUNvZGVzLkQpLFxuICAgICAgfTtcbiAgICB9XG5cbiAgICB0aGlzLmlucHV0Lm9uKCdwb2ludGVyZG93bicsIChwb2ludGVyOiBQaGFzZXIuSW5wdXQuUG9pbnRlcikgPT4ge1xuICAgICAgaWYgKHRoaXMucGhhc2UgPT09ICdkZWxpdmVyeScgfHwgdGhpcy5waGFzZSA9PT0gJ3NwYXJyaW5nJyB8fCB0aGlzLnBoYXNlID09PSAnaW52YXNpb24nKSB7XG4gICAgICAgIGxhYkF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICAgIHRoaXMucG9pbnRlckFjdGl2ZSA9IHRydWU7XG4gICAgICAgIHRoaXMucG9pbnRlcldvcmxkWCA9IHBvaW50ZXIud29ybGRYO1xuICAgICAgICB0aGlzLnBvaW50ZXJXb3JsZFkgPSBwb2ludGVyLndvcmxkWTtcbiAgICAgICAgaWYgKHRoaXMucGhhc2UgPT09ICdzcGFycmluZycgfHwgdGhpcy5waGFzZSA9PT0gJ2ludmFzaW9uJykge1xuICAgICAgICAgIHRoaXMuZmlyZVBsYXllclB1bHNlKCk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9KTtcblxuICAgIHRoaXMuaW5wdXQub24oJ3BvaW50ZXJtb3ZlJywgKHBvaW50ZXI6IFBoYXNlci5JbnB1dC5Qb2ludGVyKSA9PiB7XG4gICAgICBpZiAocG9pbnRlci5pc0Rvd24gJiYgdGhpcy5wb2ludGVyQWN0aXZlKSB7XG4gICAgICAgIHRoaXMucG9pbnRlcldvcmxkWCA9IHBvaW50ZXIud29ybGRYO1xuICAgICAgICB0aGlzLnBvaW50ZXJXb3JsZFkgPSBwb2ludGVyLndvcmxkWTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIHRoaXMuaW5wdXQub24oJ3BvaW50ZXJ1cCcsICgpID0+IHtcbiAgICAgIHRoaXMucG9pbnRlckFjdGl2ZSA9IGZhbHNlO1xuICAgIH0pO1xuXG4gICAgLy8gSFVEIENvbnRyb2xsZXJcbiAgICB0aGlzLmh1ZCA9IG5ldyBIdWRDb250cm9sbGVyKHtcbiAgICAgIG9uU3RhcnQ6ICgpID0+IHRoaXMub3BlblByZXBQaGFzZSgpLFxuICAgICAgb25TZWxlY3RQbGF0Zm9ybTogKGlkKSA9PiB0aGlzLnNlbGVjdFBsYXRmb3JtKGlkKSxcbiAgICAgIG9uTGF1bmNoUGF5bG9hZDogKCkgPT4gdGhpcy5sYXVuY2hQYXlsb2FkKCksXG4gICAgICBvblZhdWx0R3Vlc3M6IChzaGFwZSkgPT4gdGhpcy5oYW5kbGVWYXVsdEd1ZXNzKHNoYXBlKSxcbiAgICAgIG9uTmV4dFBsYXRmb3JtOiAoKSA9PiB0aGlzLm9wZW5QcmVwUGhhc2UoKSxcbiAgICB9KTtcblxuICAgIC8vIENhbWVyYSBmcmFtaW5nICYgcmVzcG9uc2l2ZSByZXNpemVcbiAgICB0aGlzLmxheW91dFZpZXdwb3J0KHRoaXMuc2NhbGUud2lkdGgsIHRoaXMuc2NhbGUuaGVpZ2h0KTtcbiAgICB0aGlzLmJvdW5kUmVzaXplID0gKGdhbWVTaXplOiBQaGFzZXIuU3RydWN0cy5TaXplKSA9PiB7XG4gICAgICB0aGlzLmxheW91dFZpZXdwb3J0KGdhbWVTaXplLndpZHRoLCBnYW1lU2l6ZS5oZWlnaHQpO1xuICAgIH07XG4gICAgdGhpcy5zY2FsZS5vbigncmVzaXplJywgdGhpcy5ib3VuZFJlc2l6ZSk7XG5cbiAgICB0aGlzLmV2ZW50cy5vbmNlKCdzaHV0ZG93bicsICgpID0+IHtcbiAgICAgIGlmICh0aGlzLmJvdW5kUmVzaXplKSB7XG4gICAgICAgIHRoaXMuc2NhbGUub2ZmKCdyZXNpemUnLCB0aGlzLmJvdW5kUmVzaXplKTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIHRoaXMuaHVkLnN5bmModGhpcy5nZXRTbmFwc2hvdCgpKTtcbiAgfVxuXG4gIHByaXZhdGUgbGF5b3V0Vmlld3BvcnQodmlld1c6IG51bWJlciwgdmlld0g6IG51bWJlcik6IHZvaWQge1xuICAgIGlmICghdGhpcy5jYW1lcmFzPy5tYWluIHx8IHZpZXdXIDw9IDAgfHwgdmlld0ggPD0gMCkgcmV0dXJuO1xuICAgIGNvbnN0IGNhbSA9IHRoaXMuY2FtZXJhcy5tYWluO1xuICAgIGNvbnN0IHpvb20gPSBNYXRoLm1pbih2aWV3VyAvIFdPUkxEX1csIHZpZXdIIC8gV09STERfSCk7XG4gICAgY2FtLnNldFpvb20oTWF0aC5tYXgoMC4zNSwgem9vbSkpO1xuICAgIGNhbS5jZW50ZXJPbihXT1JMRF9XIC8gMiwgV09STERfSCAvIDIpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3QXJlbmFGcmFtZSgpOiB2b2lkIHtcbiAgICBjb25zdCBnID0gdGhpcy5hcmVuYUdmeDtcbiAgICBnLmNsZWFyKCk7XG5cbiAgICAvLyBTb2Z0IGdsb3dpbmcgY2VsbHVsYXIgZG9qbyBib3VuZGFyeSBtZW1icmFuZVxuICAgIGcuZmlsbFN0eWxlKDB4ZmZmZmZmLCAwLjM1KTtcbiAgICBnLmZpbGxSb3VuZGVkUmVjdChBUkVOQV9MRUZULCBBUkVOQV9UT1AsIEFSRU5BX1JJR0hUIC0gQVJFTkFfTEVGVCwgQVJFTkFfQk9UVE9NIC0gQVJFTkFfVE9QLCAzNik7XG5cbiAgICBnLmxpbmVTdHlsZSg1LCAweDBlYTVhNCwgMC42NSk7XG4gICAgZy5zdHJva2VSb3VuZGVkUmVjdChBUkVOQV9MRUZULCBBUkVOQV9UT1AsIEFSRU5BX1JJR0hUIC0gQVJFTkFfTEVGVCwgQVJFTkFfQk9UVE9NIC0gQVJFTkFfVE9QLCAzNik7XG5cbiAgICBnLmxpbmVTdHlsZSgyLCAweDIyZDNlZSwgMC43NSk7XG4gICAgZy5zdHJva2VSb3VuZGVkUmVjdChcbiAgICAgIEFSRU5BX0xFRlQgKyA4LFxuICAgICAgQVJFTkFfVE9QICsgOCxcbiAgICAgIEFSRU5BX1JJR0hUIC0gQVJFTkFfTEVGVCAtIDE2LFxuICAgICAgQVJFTkFfQk9UVE9NIC0gQVJFTkFfVE9QIC0gMTYsXG4gICAgICAzMFxuICAgICk7XG5cbiAgICAvLyBMYXVuY2ggem9uZSBwYWQgb24gbGVmdFxuICAgIGcuZmlsbFN0eWxlKDB4MjJkM2VlLCAwLjE0KTtcbiAgICBnLmZpbGxSb3VuZGVkUmVjdChBUkVOQV9MRUZUICsgMTgsIEFSRU5BX1RPUCArIDQ2LCAxNTAsIEFSRU5BX0JPVFRPTSAtIEFSRU5BX1RPUCAtIDkyLCAyMik7XG4gICAgZy5saW5lU3R5bGUoMiwgMHgwZWE1YTQsIDAuNDUpO1xuICAgIGcuc3Ryb2tlUm91bmRlZFJlY3QoQVJFTkFfTEVGVCArIDE4LCBBUkVOQV9UT1AgKyA0NiwgMTUwLCBBUkVOQV9CT1RUT00gLSBBUkVOQV9UT1AgLSA5MiwgMjIpO1xuICB9XG5cbiAgcHJpdmF0ZSBjcmVhdGVQcm90ZWluR2F0ZXMoKTogdm9pZCB7XG4gICAgY29uc3QgZ2F0ZVNwZWNzID0gW1xuICAgICAgeyB4OiA0MzAsIGFtcDogMTU1LCBzcGVlZDogMS4zNSwgcGhhc2VPZmZzZXQ6IDAuMCwgZ2FwSGVpZ2h0OiAxOTUgfSxcbiAgICAgIHsgeDogNjU1LCBhbXA6IDE2NSwgc3BlZWQ6IDEuNjUsIHBoYXNlT2Zmc2V0OiAyLjEsIGdhcEhlaWdodDogMTkwIH0sXG4gICAgICB7IHg6IDg2NSwgYW1wOiAxNTAsIHNwZWVkOiAxLjQ1LCBwaGFzZU9mZnNldDogNC4yLCBnYXBIZWlnaHQ6IDE5NSB9LFxuICAgIF07XG4gICAgY29uc3QgbWlkWSA9IChBUkVOQV9UT1AgKyBBUkVOQV9CT1RUT00pIC8gMjtcbiAgICB0aGlzLmdhdGVzID0gZ2F0ZVNwZWNzLm1hcCgoc3BlYykgPT4gKHtcbiAgICAgIHg6IHNwZWMueCxcbiAgICAgIGJhc2VZOiBtaWRZLFxuICAgICAgYW1wOiBzcGVjLmFtcCxcbiAgICAgIHNwZWVkOiBzcGVjLnNwZWVkLFxuICAgICAgcGhhc2VPZmZzZXQ6IHNwZWMucGhhc2VPZmZzZXQsXG4gICAgICBnYXBIZWlnaHQ6IHNwZWMuZ2FwSGVpZ2h0LFxuICAgICAgY3VycmVudEdhcFk6IG1pZFksXG4gICAgICB3aWR0aDogMzAsXG4gICAgICBjb29sZG93bjogMCxcbiAgICB9KSk7XG4gIH1cblxuICBwcml2YXRlIGNyZWF0ZVBhdHJvbFNjb3V0cygpOiB2b2lkIHtcbiAgICBjb25zdCBzY291dFggPSBbMzI1LCA1NDIsIDc2MF07XG4gICAgdGhpcy5zY291dHMgPSBzY291dFgubWFwKCh4LCBpZHgpID0+IHtcbiAgICAgIGNvbnN0IHN0YXJ0WSA9IGlkeCAlIDIgPT09IDAgPyBBUkVOQV9UT1AgKyAxMjAgOiBBUkVOQV9CT1RUT00gLSAxMjA7XG4gICAgICBjb25zdCBoYWxvID0gdGhpcy5hZGRcbiAgICAgICAgLmNpcmNsZSh4LCBzdGFydFksIDM0LCAweGZkZTA0NywgMC4yMilcbiAgICAgICAgLnNldFN0cm9rZVN0eWxlKDIsIDB4ZjU5ZTBiLCAwLjc1KVxuICAgICAgICAuc2V0RGVwdGgoOSk7XG4gICAgICBjb25zdCBzcHJpdGUgPSB0aGlzLmFkZFxuICAgICAgICAuaW1hZ2UoeCwgc3RhcnRZLCAnc2NvdXQnKVxuICAgICAgICAuc2V0U2NhbGUoMC4yNClcbiAgICAgICAgLnNldERlcHRoKDEwKTtcbiAgICAgIHJldHVybiB7XG4gICAgICAgIHNwcml0ZSxcbiAgICAgICAgaGFsbyxcbiAgICAgICAgYmFzZVg6IHgsXG4gICAgICAgIG1pblk6IEFSRU5BX1RPUCArIDgwLFxuICAgICAgICBtYXhZOiBBUkVOQV9CT1RUT00gLSA4MCxcbiAgICAgICAgc3BlZWQ6IDEzNSArIGlkeCAqIDIwLFxuICAgICAgICBkaXI6IGlkeCAlIDIgPT09IDAgPyAxIDogLTEsXG4gICAgICAgIHRyYWRlQ29vbGRvd246IDAsXG4gICAgICB9O1xuICAgIH0pO1xuICB9XG5cbiAgLy8gUHVibGljIHRyYW5zaXRpb25zIGNhbGxlZCBieSBIVUQgb3Igd2luZG93LmdhbWVcbiAgb3BlblByZXBQaGFzZSgpOiB2b2lkIHtcbiAgICB0aGlzLmNsZWFyRHluYW1pY0VudGl0aWVzKCk7XG4gICAgdGhpcy5waGFzZSA9ICdwcmVwJztcbiAgICB0aGlzLnJpYm9zb21lRGVsaXZlcmVkID0gZmFsc2U7XG4gICAgdGhpcy5kZW5kcml0aWNEZWxpdmVyZWQgPSBmYWxzZTtcbiAgICB0aGlzLmR1bW1pZXNDbGVhcmVkID0gMDtcbiAgICB0aGlzLmR1bW1pZXNTcGF3bmVkID0gMDtcbiAgICB0aGlzLnZpcnVzZXNOZXV0cmFsaXplZCA9IDA7XG4gICAgdGhpcy52aXJ1c2VzU3Bhd25lZCA9IDA7XG4gICAgdGhpcy5pbnZhc2lvbkhvdXJzID0gMDtcbiAgICB0aGlzLmFjdGl2YXRpb25TcGVlZCA9IDEuMDtcbiAgICB0aGlzLnJlc2V0UGxheWVyUG9zaXRpb24oKTtcbiAgICB0aGlzLmh1ZC5zeW5jKHRoaXMuZ2V0U25hcHNob3QoKSk7XG4gIH1cblxuICBzZWxlY3RQbGF0Zm9ybShpZDogVmFjY2luZVBsYXRmb3JtSWQpOiB2b2lkIHtcbiAgICB0aGlzLnNlbGVjdGVkUGxhdGZvcm0gPSBpZDtcbiAgICBjb25zdCBwbGF0ID0gZ2V0UGxhdGZvcm1CeUlkKGlkKTtcbiAgICB0aGlzLnBsYXllclNwcml0ZS5zZXRUZXh0dXJlKHBsYXQuc3ByaXRlS2V5KTtcbiAgICB0aGlzLnBsYXllckF1cmEuc2V0RmlsbFN0eWxlKHBsYXQuYWNjZW50SGV4LCAwLjI0KTtcbiAgICB0aGlzLmh1ZC5zeW5jKHRoaXMuZ2V0U25hcHNob3QoKSk7XG4gIH1cblxuICBsYXVuY2hQYXlsb2FkKCk6IHZvaWQge1xuICAgIGNvbnN0IHBsYXQgPSBnZXRQbGF0Zm9ybUJ5SWQodGhpcy5zZWxlY3RlZFBsYXRmb3JtKTtcbiAgICB0aGlzLmNsZWFyRHluYW1pY0VudGl0aWVzKCk7XG4gICAgdGhpcy5waGFzZSA9ICdkZWxpdmVyeSc7XG4gICAgdGhpcy5yaWJvc29tZURlbGl2ZXJlZCA9IGZhbHNlO1xuICAgIHRoaXMuZGVuZHJpdGljRGVsaXZlcmVkID0gZmFsc2U7XG4gICAgdGhpcy5kdW1taWVzQ2xlYXJlZCA9IDA7XG4gICAgdGhpcy5kdW1taWVzU3Bhd25lZCA9IDA7XG4gICAgdGhpcy52aXJ1c2VzTmV1dHJhbGl6ZWQgPSAwO1xuICAgIHRoaXMudmlydXNlc1NwYXduZWQgPSAwO1xuICAgIHRoaXMuaW52YXNpb25Ib3VycyA9IDA7XG4gICAgdGhpcy5hY3RpdmF0aW9uU3BlZWQgPSAxLjA7XG4gICAgdGhpcy5wbGF5ZXJTcHJpdGUuc2V0VGV4dHVyZShwbGF0LnNwcml0ZUtleSk7XG4gICAgdGhpcy5wbGF5ZXJBdXJhLnNldEZpbGxTdHlsZShwbGF0LmFjY2VudEhleCwgMC4yNCk7XG4gICAgdGhpcy5yZXNldFBsYXllclBvc2l0aW9uKCk7XG4gICAgdGhpcy5zcGF3bkJ1cnN0KHRoaXMucGxheWVyWCwgdGhpcy5wbGF5ZXJZLCBwbGF0LmFjY2VudEhleCwgMTQpO1xuICAgIHRoaXMuaHVkLnN5bmModGhpcy5nZXRTbmFwc2hvdCgpKTtcbiAgfVxuXG4gIGhhbmRsZVZhdWx0R3Vlc3Moc2hhcGU6IEFudGlnZW5TaGFwZSk6IGJvb2xlYW4ge1xuICAgIGlmICh0aGlzLnBoYXNlICE9PSAndmF1bHQnKSByZXR1cm4gZmFsc2U7XG4gICAgY29uc3QgcGxhdCA9IGdldFBsYXRmb3JtQnlJZCh0aGlzLnNlbGVjdGVkUGxhdGZvcm0pO1xuICAgIGlmIChzaGFwZSAhPT0gcGxhdC5hbnRpZ2VuU2hhcGUpIHtcbiAgICAgIGxhYkF1ZGlvLnBsYXlTZngoJ2Vycm9yJyk7XG4gICAgICByZXR1cm4gZmFsc2U7XG4gICAgfVxuXG4gICAgLy8gU3VjY2VzcyEgQnJpZ2h0IGdvbGQgcHVsc2UgKyBjcmlzcCBjaGltZSBmbGFzaCBhY3Jvc3Mgc2NyZWVuIVxuICAgIGxhYkF1ZGlvLnBsYXlTZngoJ2dvbGRfcHVsc2UnLCB7IHZvbHVtZTogMC45NSB9KTtcbiAgICB0aGlzLmh1ZC50cmlnZ2VyR29sZFB1bHNlKCk7XG5cbiAgICBjb25zdCBib251c0JhZGdlcyA9IHRoaXMuYWN0aXZhdGlvblNwZWVkID49IDEuNSA/IDEgOiAwO1xuICAgIGNvbnN0IGVhcm5lZCA9IHBsYXQuYmFkZ2VZaWVsZCArIGJvbnVzQmFkZ2VzO1xuICAgIHRoaXMubWVtb3J5QmFkZ2VzICs9IGVhcm5lZDtcbiAgICB0aGlzLnNjb3JlICs9IGVhcm5lZCAqIDE1MCArIE1hdGgucm91bmQodGhpcy5hY3RpdmF0aW9uU3BlZWQgKiAxMDApO1xuICAgIGlmICghdGhpcy5jb21wbGV0ZWRQbGF0Zm9ybXMuaW5jbHVkZXMocGxhdC5pZCkpIHtcbiAgICAgIHRoaXMuY29tcGxldGVkUGxhdGZvcm1zLnB1c2gocGxhdC5pZCk7XG4gICAgfVxuXG4gICAgLy8gU3Bhd24gcmFkaWFudCBnb2xkZW4gc2hvY2t3YXZlICYgTWVtb3J5IENlbGwgZGVmZW5kZXJzIGFyb3VuZCBEZW5kcml0aWMgQ2VsbFxuICAgIHRoaXMuc3Bhd25Hb2xkU2hvY2t3YXZlKHRoaXMuZGVuZHJpdGljU3ByaXRlLngsIHRoaXMuZGVuZHJpdGljU3ByaXRlLnkpO1xuICAgIHRoaXMuc3Bhd25NZW1vcnlEZWZlbmRlcnMoNSk7XG4gICAgdGhpcy5zcGF3bkZsb2F0aW5nVGV4dChcbiAgICAgIHRoaXMuZGVuZHJpdGljU3ByaXRlLngsXG4gICAgICB0aGlzLmRlbmRyaXRpY1Nwcml0ZS55IC0gNzUsXG4gICAgICBgKyR7ZWFybmVkfSBNRU1PUlkgQkFER0VTIWAsXG4gICAgICAnI2Y1OWUwYidcbiAgICApO1xuXG4gICAgLy8gVHJhbnNpdGlvbiBzbW9vdGhseSBpbnRvIHJlYWwtdmlydXMgaW52YXNpb24gcGF5b2ZmXG4gICAgdGhpcy5waGFzZSA9ICdpbnZhc2lvbic7XG4gICAgdGhpcy52aXJ1c2VzTmV1dHJhbGl6ZWQgPSAwO1xuICAgIHRoaXMudmlydXNlc1NwYXduZWQgPSAwO1xuICAgIHRoaXMuaW52YXNpb25Ib3VycyA9IDA7XG4gICAgdGhpcy5pbnZhc2lvblRhcmdldEhvdXJzID0gTWF0aC5tYXgoXG4gICAgICAyLFxuICAgICAgTWF0aC5yb3VuZCgocGxhdC5iYXNlTmV1dHJhbGl6ZUhvdXJzIC8gTWF0aC5tYXgoMSwgdGhpcy5hY3RpdmF0aW9uU3BlZWQgKiAwLjg1KSkgKiAxMCkgLyAxMFxuICAgICk7XG4gICAgdGhpcy5zcGF3blRpbWVyID0gMC40NTtcbiAgICBsYWJBdWRpby5wbGF5U2Z4KCdpbnZhc2lvbl9hbGFybScsIHsgdm9sdW1lOiAwLjc1IH0pO1xuICAgIHRoaXMuaHVkLnN5bmModGhpcy5nZXRTbmFwc2hvdCgpKTtcbiAgICByZXR1cm4gdHJ1ZTtcbiAgfVxuXG4gIHByaXZhdGUgcmVzZXRQbGF5ZXJQb3NpdGlvbigpOiB2b2lkIHtcbiAgICB0aGlzLnBsYXllclggPSAxODA7XG4gICAgdGhpcy5wbGF5ZXJZID0gKEFSRU5BX1RPUCArIEFSRU5BX0JPVFRPTSkgLyAyO1xuICAgIHRoaXMucGxheWVyVnggPSAwO1xuICAgIHRoaXMucGxheWVyVnkgPSAwO1xuICAgIHRoaXMucGxheWVyU3ByaXRlLnNldFBvc2l0aW9uKHRoaXMucGxheWVyWCwgdGhpcy5wbGF5ZXJZKTtcbiAgICB0aGlzLnBsYXllckF1cmEuc2V0UG9zaXRpb24odGhpcy5wbGF5ZXJYLCB0aGlzLnBsYXllclkpO1xuICAgIHRoaXMucG9pbnRlckFjdGl2ZSA9IGZhbHNlO1xuICB9XG5cbiAgcHJpdmF0ZSBjbGVhckR5bmFtaWNFbnRpdGllcygpOiB2b2lkIHtcbiAgICBmb3IgKGNvbnN0IGcgb2YgdGhpcy5nZXJtcykgZy5zcHJpdGUuZGVzdHJveSgpO1xuICAgIHRoaXMuZ2VybXMgPSBbXTtcbiAgICBmb3IgKGNvbnN0IG0gb2YgdGhpcy5tZW1vcnlEZWZlbmRlcnMpIG0uc3ByaXRlLmRlc3Ryb3koKTtcbiAgICB0aGlzLm1lbW9yeURlZmVuZGVycyA9IFtdO1xuICAgIGZvciAoY29uc3QgcyBvZiB0aGlzLnNob3RzKSBzLmdmeC5kZXN0cm95KCk7XG4gICAgdGhpcy5zaG90cyA9IFtdO1xuICAgIGZvciAoY29uc3Qgc2Mgb2YgdGhpcy5zY291dHMpIHNjLnRyYWRlQ29vbGRvd24gPSAwO1xuICB9XG5cbiAgdXBkYXRlKF90aW1lOiBudW1iZXIsIGRlbHRhOiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5wYXVzZWQpIHJldHVybjtcbiAgICBjb25zdCBkdCA9IE1hdGgubWluKGRlbHRhIC8gMTAwMCwgMC4wNSk7XG4gICAgdGhpcy5zdGVwU2ltdWxhdGlvbihkdCk7XG4gIH1cblxuICBwdWJsaWMgc3RlcFNpbXVsYXRpb24oZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMuc2ltVGltZSArPSBkdDtcblxuICAgIC8vIEdlbnRsZSBhbmltYXRlZCBmbG9vciBkcmlmdFxuICAgIHRoaXMuZmxvb3JUaWxlLnRpbGVQb3NpdGlvblggKz0gZHQgKiAxMDtcbiAgICB0aGlzLmZsb29yVGlsZS50aWxlUG9zaXRpb25ZICs9IGR0ICogNDtcblxuICAgIC8vIEFuaW1hdGUgc3RhdGlvbnMgc29mdGx5XG4gICAgdGhpcy5yaWJvc29tZVNwcml0ZS5zZXRTY2FsZSgwLjQ2ICsgTWF0aC5zaW4odGhpcy5zaW1UaW1lICogMi42KSAqIDAuMDE0KTtcbiAgICB0aGlzLmRlbmRyaXRpY1Nwcml0ZS5zZXRBbmdsZShNYXRoLnNpbih0aGlzLnNpbVRpbWUgKiAxLjEpICogNik7XG5cbiAgICAvLyBVcGRhdGUgc2hpZnRpbmcgcHJvdGVpbiBnYXRlc1xuICAgIHRoaXMudXBkYXRlR2F0ZXMoZHQpO1xuXG4gICAgLy8gVXBkYXRlIHBhdHJvbGxpbmcgc2NvdXRzXG4gICAgdGhpcy51cGRhdGVTY291dHMoZHQpO1xuXG4gICAgLy8gVXBkYXRlIHBsYXllciBtb3ZlbWVudCBkdXJpbmcgYWN0aXZlIHBoYXNlc1xuICAgIGlmICh0aGlzLnBoYXNlID09PSAnZGVsaXZlcnknIHx8IHRoaXMucGhhc2UgPT09ICdzcGFycmluZycgfHwgdGhpcy5waGFzZSA9PT0gJ2ludmFzaW9uJykge1xuICAgICAgdGhpcy51cGRhdGVQbGF5ZXIoZHQpO1xuICAgIH0gZWxzZSB7XG4gICAgICAvLyBHZW50bGUgaWRsZSBob3ZlciBvbiBsYXVuY2ggcGFkXG4gICAgICB0aGlzLnBsYXllclNwcml0ZS5zZXRQb3NpdGlvbihcbiAgICAgICAgdGhpcy5wbGF5ZXJYLFxuICAgICAgICB0aGlzLnBsYXllclkgKyBNYXRoLnNpbih0aGlzLnNpbVRpbWUgKiAzKSAqIDVcbiAgICAgICk7XG4gICAgICB0aGlzLnBsYXllckF1cmEuc2V0UG9zaXRpb24odGhpcy5wbGF5ZXJTcHJpdGUueCwgdGhpcy5wbGF5ZXJTcHJpdGUueSk7XG4gICAgfVxuXG4gICAgLy8gUGhhc2Utc3BlY2lmaWMgbG9naWNcbiAgICBpZiAodGhpcy5waGFzZSA9PT0gJ2RlbGl2ZXJ5Jykge1xuICAgICAgdGhpcy51cGRhdGVEZWxpdmVyeU9iamVjdGl2ZXMoKTtcbiAgICB9IGVsc2UgaWYgKHRoaXMucGhhc2UgPT09ICdzcGFycmluZycpIHtcbiAgICAgIHRoaXMudXBkYXRlU3BhcnJpbmdQaGFzZShkdCk7XG4gICAgfSBlbHNlIGlmICh0aGlzLnBoYXNlID09PSAnaW52YXNpb24nKSB7XG4gICAgICB0aGlzLnVwZGF0ZUludmFzaW9uUGhhc2UoZHQpO1xuICAgIH1cblxuICAgIC8vIFVwZGF0ZSBvcmJpdGluZyBtZW1vcnkgZGVmZW5kZXJzLCBhbnRpYm9keSBzaG90cywgYW5kIHBhcnRpY2xlc1xuICAgIHRoaXMudXBkYXRlTWVtb3J5RGVmZW5kZXJzKGR0KTtcbiAgICB0aGlzLnVwZGF0ZVNob3RzKGR0KTtcbiAgICB0aGlzLnVwZGF0ZVBhcnRpY2xlcyhkdCk7XG5cbiAgICAvLyBSZWRyYXcgZ3VpZGUgdHJhaWwgJiBzaGlmdGluZyBwcm90ZWluIGdhdGVzXG4gICAgdGhpcy5kcmF3R3VpZGVUcmFpbCgpO1xuICAgIHRoaXMuZHJhd1Byb3RlaW5HYXRlcygpO1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVHYXRlcyhkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgZm9yIChjb25zdCBnYXRlIG9mIHRoaXMuZ2F0ZXMpIHtcbiAgICAgIGdhdGUuY3VycmVudEdhcFkgPVxuICAgICAgICBnYXRlLmJhc2VZICsgTWF0aC5zaW4odGhpcy5zaW1UaW1lICogZ2F0ZS5zcGVlZCArIGdhdGUucGhhc2VPZmZzZXQpICogZ2F0ZS5hbXA7XG4gICAgICBpZiAoZ2F0ZS5jb29sZG93biA+IDApIGdhdGUuY29vbGRvd24gPSBNYXRoLm1heCgwLCBnYXRlLmNvb2xkb3duIC0gZHQpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZHJhd1Byb3RlaW5HYXRlcygpOiB2b2lkIHtcbiAgICBjb25zdCBnID0gdGhpcy5nYXRlR2Z4O1xuICAgIGcuY2xlYXIoKTtcblxuICAgIC8vIER1cmluZyBzcGFycmluZy9pbnZhc2lvbiwgZ2F0ZXMgcmV0cmFjdCBzb2Z0bHkgc28gYW50aWJvZGllcyAmIGRlZmVuZGVycyBoYXZlIGFuIG9wZW4gYXJlbmFcbiAgICBjb25zdCBhY3RpdmVBbHBoYSA9IHRoaXMucGhhc2UgPT09ICdkZWxpdmVyeScgfHwgdGhpcy5waGFzZSA9PT0gJ3RpdGxlJyB8fCB0aGlzLnBoYXNlID09PSAncHJlcCcgPyAwLjkyIDogMC4yMjtcblxuICAgIGZvciAoY29uc3QgZ2F0ZSBvZiB0aGlzLmdhdGVzKSB7XG4gICAgICBjb25zdCB0b3BFbmQgPSBNYXRoLm1heChBUkVOQV9UT1AgKyAxMiwgZ2F0ZS5jdXJyZW50R2FwWSAtIGdhdGUuZ2FwSGVpZ2h0IC8gMik7XG4gICAgICBjb25zdCBib3RTdGFydCA9IE1hdGgubWluKEFSRU5BX0JPVFRPTSAtIDEyLCBnYXRlLmN1cnJlbnRHYXBZICsgZ2F0ZS5nYXBIZWlnaHQgLyAyKTtcbiAgICAgIGNvbnN0IGhhbGZXID0gZ2F0ZS53aWR0aCAvIDI7XG5cbiAgICAgIC8vIFRvcCBwcm90ZWluIG1lbWJyYW5lIHBpbGxhclxuICAgICAgaWYgKHRvcEVuZCA+IEFSRU5BX1RPUCArIDE0KSB7XG4gICAgICAgIGcuZmlsbFN0eWxlKDB4MGU3NDkwLCBhY3RpdmVBbHBoYSk7XG4gICAgICAgIGcuZmlsbFJvdW5kZWRSZWN0KGdhdGUueCAtIGhhbGZXLCBBUkVOQV9UT1AgKyA4LCBnYXRlLndpZHRoLCB0b3BFbmQgLSAoQVJFTkFfVE9QICsgOCksIDEyKTtcbiAgICAgICAgZy5saW5lU3R5bGUoMi41LCAweDIyZDNlZSwgYWN0aXZlQWxwaGEpO1xuICAgICAgICBnLnN0cm9rZVJvdW5kZWRSZWN0KGdhdGUueCAtIGhhbGZXLCBBUkVOQV9UT1AgKyA4LCBnYXRlLndpZHRoLCB0b3BFbmQgLSAoQVJFTkFfVE9QICsgOCksIDEyKTtcbiAgICAgICAgLy8gR2xvd2luZyBjYXAgbm9kZVxuICAgICAgICBnLmZpbGxTdHlsZSgweDY3ZThmOSwgYWN0aXZlQWxwaGEpO1xuICAgICAgICBnLmZpbGxDaXJjbGUoZ2F0ZS54LCB0b3BFbmQgLSA4LCA3KTtcbiAgICAgIH1cblxuICAgICAgLy8gQm90dG9tIHByb3RlaW4gbWVtYnJhbmUgcGlsbGFyXG4gICAgICBpZiAoYm90U3RhcnQgPCBBUkVOQV9CT1RUT00gLSAxNCkge1xuICAgICAgICBnLmZpbGxTdHlsZSgweDBlNzQ5MCwgYWN0aXZlQWxwaGEpO1xuICAgICAgICBnLmZpbGxSb3VuZGVkUmVjdChnYXRlLnggLSBoYWxmVywgYm90U3RhcnQsIGdhdGUud2lkdGgsIEFSRU5BX0JPVFRPTSAtIDggLSBib3RTdGFydCwgMTIpO1xuICAgICAgICBnLmxpbmVTdHlsZSgyLjUsIDB4MjJkM2VlLCBhY3RpdmVBbHBoYSk7XG4gICAgICAgIGcuc3Ryb2tlUm91bmRlZFJlY3QoZ2F0ZS54IC0gaGFsZlcsIGJvdFN0YXJ0LCBnYXRlLndpZHRoLCBBUkVOQV9CT1RUT00gLSA4IC0gYm90U3RhcnQsIDEyKTtcbiAgICAgICAgZy5maWxsU3R5bGUoMHg2N2U4ZjksIGFjdGl2ZUFscGhhKTtcbiAgICAgICAgZy5maWxsQ2lyY2xlKGdhdGUueCwgYm90U3RhcnQgKyA4LCA3KTtcbiAgICAgIH1cblxuICAgICAgLy8gU3VidGxlIG9wZW4tcGF0aHdheSBjeWFuIGNoZXZyb24gaW5kaWNhdG9yIGluc2lkZSB0aGUgZ2FwXG4gICAgICBpZiAodGhpcy5waGFzZSA9PT0gJ2RlbGl2ZXJ5Jykge1xuICAgICAgICBnLmxpbmVTdHlsZSgyLCAweDM4YmRmOCwgMC41NSk7XG4gICAgICAgIGcuc3Ryb2tlQ2lyY2xlKGdhdGUueCwgZ2F0ZS5jdXJyZW50R2FwWSwgMTIgKyBNYXRoLnNpbih0aGlzLnNpbVRpbWUgKiA1ICsgZ2F0ZS5waGFzZU9mZnNldCkgKiAzKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGRyYXdHdWlkZVRyYWlsKCk6IHZvaWQge1xuICAgIGNvbnN0IGcgPSB0aGlzLmd1aWRlR2Z4O1xuICAgIGcuY2xlYXIoKTtcblxuICAgIGlmICh0aGlzLnBoYXNlICE9PSAnZGVsaXZlcnknKSByZXR1cm47XG5cbiAgICBjb25zdCBwbGF0ID0gZ2V0UGxhdGZvcm1CeUlkKHRoaXMuc2VsZWN0ZWRQbGF0Zm9ybSk7XG4gICAgY29uc3QgdGFyZ2V0ID1cbiAgICAgIHBsYXQucmVxdWlyZXNSaWJvc29tZSAmJiAhdGhpcy5yaWJvc29tZURlbGl2ZXJlZFxuICAgICAgICA/IHRoaXMucmlib3NvbWVTcHJpdGVcbiAgICAgICAgOiB0aGlzLmRlbmRyaXRpY1Nwcml0ZTtcblxuICAgIC8vIFB1bHNpbmcgdGFyZ2V0IGJlYWNvbiByaW5nXG4gICAgY29uc3QgcHVsc2UgPSA1NCArIE1hdGguc2luKHRoaXMuc2ltVGltZSAqIDUpICogOTtcbiAgICBnLmxpbmVTdHlsZSgzLjUsIDB4ZjU5ZTBiLCAwLjg1KTtcbiAgICBnLnN0cm9rZUNpcmNsZSh0YXJnZXQueCwgdGFyZ2V0LnksIHB1bHNlKTtcbiAgICBnLmxpbmVTdHlsZSgyLCAweDIyZDNlZSwgMC41KTtcbiAgICBnLnN0cm9rZUNpcmNsZSh0YXJnZXQueCwgdGFyZ2V0LnksIHB1bHNlICsgMTIpO1xuXG4gICAgLy8gRG90dGVkIGd1aWRhbmNlIHBhdGggZnJvbSBwbGF5ZXIgdG8gdGFyZ2V0XG4gICAgY29uc3QgZHggPSB0YXJnZXQueCAtIHRoaXMucGxheWVyWDtcbiAgICBjb25zdCBkeSA9IHRhcmdldC55IC0gdGhpcy5wbGF5ZXJZO1xuICAgIGNvbnN0IGRpc3QgPSBNYXRoLmh5cG90KGR4LCBkeSk7XG4gICAgaWYgKGRpc3QgPiA2MCkge1xuICAgICAgY29uc3Qgc3RlcHMgPSBNYXRoLm1pbigxOCwgTWF0aC5mbG9vcihkaXN0IC8gMzYpKTtcbiAgICAgIGZvciAobGV0IGkgPSAxOyBpIDwgc3RlcHM7IGkrKykge1xuICAgICAgICBjb25zdCB0ID0gaSAvIHN0ZXBzO1xuICAgICAgICBjb25zdCBweCA9IHRoaXMucGxheWVyWCArIGR4ICogdDtcbiAgICAgICAgY29uc3QgcHkgPSB0aGlzLnBsYXllclkgKyBkeSAqIHQ7XG4gICAgICAgIGcuZmlsbFN0eWxlKDB4MGVhNWE0LCAwLjQyKTtcbiAgICAgICAgZy5maWxsQ2lyY2xlKHB4LCBweSwgMy41KTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZVNjb3V0cyhkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgZm9yIChjb25zdCBzYyBvZiB0aGlzLnNjb3V0cykge1xuICAgICAgaWYgKHNjLnRyYWRlQ29vbGRvd24gPiAwKSB7XG4gICAgICAgIHNjLnRyYWRlQ29vbGRvd24gPSBNYXRoLm1heCgwLCBzYy50cmFkZUNvb2xkb3duIC0gZHQpO1xuICAgICAgfVxuICAgICAgc2Muc3ByaXRlLnkgKz0gc2MuZGlyICogc2Muc3BlZWQgKiBkdDtcbiAgICAgIGlmIChzYy5zcHJpdGUueSA+PSBzYy5tYXhZKSB7XG4gICAgICAgIHNjLnNwcml0ZS55ID0gc2MubWF4WTtcbiAgICAgICAgc2MuZGlyID0gLTE7XG4gICAgICB9IGVsc2UgaWYgKHNjLnNwcml0ZS55IDw9IHNjLm1pblkpIHtcbiAgICAgICAgc2Muc3ByaXRlLnkgPSBzYy5taW5ZO1xuICAgICAgICBzYy5kaXIgPSAxO1xuICAgICAgfVxuICAgICAgc2MuaGFsby5zZXRQb3NpdGlvbihzYy5zcHJpdGUueCwgc2Muc3ByaXRlLnkpO1xuICAgICAgY29uc3QgcmVhZHkgPSBzYy50cmFkZUNvb2xkb3duIDw9IDA7XG4gICAgICBzYy5oYWxvLnNldEFscGhhKHJlYWR5ID8gMC4yOCArIE1hdGguc2luKHRoaXMuc2ltVGltZSAqIDYpICogMC4xIDogMC4wNik7XG5cbiAgICAgIC8vIENhcmdvIHRyYWRlIHdpdGggcGxheWVyIGR1cmluZyBkZWxpdmVyeSBwaGFzZVxuICAgICAgaWYgKHRoaXMucGhhc2UgPT09ICdkZWxpdmVyeScgJiYgcmVhZHkpIHtcbiAgICAgICAgY29uc3QgZCA9IFBoYXNlci5NYXRoLkRpc3RhbmNlLkJldHdlZW4oXG4gICAgICAgICAgdGhpcy5wbGF5ZXJYLFxuICAgICAgICAgIHRoaXMucGxheWVyWSxcbiAgICAgICAgICBzYy5zcHJpdGUueCxcbiAgICAgICAgICBzYy5zcHJpdGUueVxuICAgICAgICApO1xuICAgICAgICBpZiAoZCA8IDU4KSB7XG4gICAgICAgICAgc2MudHJhZGVDb29sZG93biA9IDUuMDtcbiAgICAgICAgICB0aGlzLmFjdGl2YXRpb25TcGVlZCA9IE1hdGgubWluKDIuMCwgTWF0aC5yb3VuZCgodGhpcy5hY3RpdmF0aW9uU3BlZWQgKyAwLjI1KSAqIDEwMCkgLyAxMDApO1xuICAgICAgICAgIHRoaXMuc2NvcmUgKz0gNzU7XG4gICAgICAgICAgbGFiQXVkaW8ucGxheVNmeCgndHJhZGVfY2hpbWUnKTtcbiAgICAgICAgICB0aGlzLnNwYXduQnVyc3Qoc2Muc3ByaXRlLngsIHNjLnNwcml0ZS55LCAweGZkZTA0NywgMTIpO1xuICAgICAgICAgIHRoaXMuc3Bhd25GbG9hdGluZ1RleHQoXG4gICAgICAgICAgICBzYy5zcHJpdGUueCxcbiAgICAgICAgICAgIHNjLnNwcml0ZS55IC0gMzQsXG4gICAgICAgICAgICAnKzI1JSBBQ1RJVkFUSU9OIScsXG4gICAgICAgICAgICAnIzBlNzQ5MCdcbiAgICAgICAgICApO1xuICAgICAgICAgIHRoaXMuaHVkLnN5bmModGhpcy5nZXRTbmFwc2hvdCgpKTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlUGxheWVyKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBwbGF0ID0gZ2V0UGxhdGZvcm1CeUlkKHRoaXMuc2VsZWN0ZWRQbGF0Zm9ybSk7XG4gICAgY29uc3QgbWF4U3BlZWQgPSBwbGF0LnNwZWVkICogKDAuODUgKyB0aGlzLmFjdGl2YXRpb25TcGVlZCAqIDAuMjUpO1xuXG4gICAgbGV0IGl4ID0gMDtcbiAgICBsZXQgaXkgPSAwO1xuXG4gICAgaWYgKHRoaXMuY3Vyc29ycz8ubGVmdC5pc0Rvd24gfHwgdGhpcy53YXNkPy5BLmlzRG93bikgaXggLT0gMTtcbiAgICBpZiAodGhpcy5jdXJzb3JzPy5yaWdodC5pc0Rvd24gfHwgdGhpcy53YXNkPy5ELmlzRG93bikgaXggKz0gMTtcbiAgICBpZiAodGhpcy5jdXJzb3JzPy51cC5pc0Rvd24gfHwgdGhpcy53YXNkPy5XLmlzRG93bikgaXkgLT0gMTtcbiAgICBpZiAodGhpcy5jdXJzb3JzPy5kb3duLmlzRG93biB8fCB0aGlzLndhc2Q/LlMuaXNEb3duKSBpeSArPSAxO1xuXG4gICAgLy8gSGFyZHdhcmUgZ2FtZXBhZCBzdXBwb3J0XG4gICAgY29uc3QgcGFkcyA9IG5hdmlnYXRvci5nZXRHYW1lcGFkcyA/IG5hdmlnYXRvci5nZXRHYW1lcGFkcygpIDogW107XG4gICAgY29uc3QgcGFkID0gcGFkc1swXTtcbiAgICBpZiAocGFkKSB7XG4gICAgICBpZiAoTWF0aC5hYnMocGFkLmF4ZXNbMF0gPz8gMCkgPiAwLjIpIGl4ICs9IHBhZC5heGVzWzBdO1xuICAgICAgaWYgKE1hdGguYWJzKHBhZC5heGVzWzFdID8/IDApID4gMC4yKSBpeSArPSBwYWQuYXhlc1sxXTtcbiAgICB9XG5cbiAgICAvLyBUb3VjaCAvIE1vdXNlIGRyYWcgc3RlZXJpbmdcbiAgICBpZiAoaXggPT09IDAgJiYgaXkgPT09IDAgJiYgdGhpcy5wb2ludGVyQWN0aXZlKSB7XG4gICAgICBjb25zdCBkeCA9IHRoaXMucG9pbnRlcldvcmxkWCAtIHRoaXMucGxheWVyWDtcbiAgICAgIGNvbnN0IGR5ID0gdGhpcy5wb2ludGVyV29ybGRZIC0gdGhpcy5wbGF5ZXJZO1xuICAgICAgY29uc3QgZGlzdCA9IE1hdGguaHlwb3QoZHgsIGR5KTtcbiAgICAgIGlmIChkaXN0ID4gMTQpIHtcbiAgICAgICAgaXggPSBkeCAvIGRpc3Q7XG4gICAgICAgIGl5ID0gZHkgLyBkaXN0O1xuICAgICAgfVxuICAgIH1cblxuICAgIGNvbnN0IG1hZyA9IE1hdGguaHlwb3QoaXgsIGl5KTtcbiAgICBpZiAobWFnID4gMC4wMSkge1xuICAgICAgY29uc3QgbnggPSBpeCAvIE1hdGgubWF4KDEsIG1hZyk7XG4gICAgICBjb25zdCBueSA9IGl5IC8gTWF0aC5tYXgoMSwgbWFnKTtcbiAgICAgIHRoaXMucGxheWVyVnggPSBQaGFzZXIuTWF0aC5MaW5lYXIodGhpcy5wbGF5ZXJWeCwgbnggKiBtYXhTcGVlZCwgTWF0aC5taW4oMSwgZHQgKiAxMSkpO1xuICAgICAgdGhpcy5wbGF5ZXJWeSA9IFBoYXNlci5NYXRoLkxpbmVhcih0aGlzLnBsYXllclZ5LCBueSAqIG1heFNwZWVkLCBNYXRoLm1pbigxLCBkdCAqIDExKSk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMucGxheWVyVnggKj0gTWF0aC5wb3coMC4wMDEsIGR0KTtcbiAgICAgIHRoaXMucGxheWVyVnkgKj0gTWF0aC5wb3coMC4wMDEsIGR0KTtcbiAgICB9XG5cbiAgICBjb25zdCBuZXh0WCA9IFBoYXNlci5NYXRoLkNsYW1wKHRoaXMucGxheWVyWCArIHRoaXMucGxheWVyVnggKiBkdCwgQVJFTkFfTEVGVCArIDM4LCBBUkVOQV9SSUdIVCAtIDM4KTtcbiAgICBjb25zdCBuZXh0WSA9IFBoYXNlci5NYXRoLkNsYW1wKHRoaXMucGxheWVyWSArIHRoaXMucGxheWVyVnkgKiBkdCwgQVJFTkFfVE9QICsgMzgsIEFSRU5BX0JPVFRPTSAtIDM4KTtcblxuICAgIC8vIENoZWNrIHNvZnQgY3VzaGlvbiBjb2xsaXNpb24gd2l0aCBzaGlmdGluZyBwcm90ZWluIGdhdGVzIGR1cmluZyBkZWxpdmVyeVxuICAgIGxldCBibG9ja2VkWCA9IGZhbHNlO1xuICAgIGlmICh0aGlzLnBoYXNlID09PSAnZGVsaXZlcnknKSB7XG4gICAgICBjb25zdCBwbGF5ZXJSID0gMjY7XG4gICAgICBmb3IgKGNvbnN0IGdhdGUgb2YgdGhpcy5nYXRlcykge1xuICAgICAgICBjb25zdCBoYWxmVyA9IGdhdGUud2lkdGggLyAyICsgcGxheWVyUjtcbiAgICAgICAgaWYgKE1hdGguYWJzKG5leHRYIC0gZ2F0ZS54KSA8IGhhbGZXKSB7XG4gICAgICAgICAgY29uc3QgdG9wRW5kID0gZ2F0ZS5jdXJyZW50R2FwWSAtIGdhdGUuZ2FwSGVpZ2h0IC8gMjtcbiAgICAgICAgICBjb25zdCBib3RTdGFydCA9IGdhdGUuY3VycmVudEdhcFkgKyBnYXRlLmdhcEhlaWdodCAvIDI7XG4gICAgICAgICAgaWYgKG5leHRZIC0gcGxheWVyUiA8IHRvcEVuZCB8fCBuZXh0WSArIHBsYXllclIgPiBib3RTdGFydCkge1xuICAgICAgICAgICAgYmxvY2tlZFggPSB0cnVlO1xuICAgICAgICAgICAgLy8gR2VudGxlIHB1c2ggYmFjayBmcm9tIG1lbWJyYW5lIGdhdGUgKHplcm8gZGFtYWdlKVxuICAgICAgICAgICAgY29uc3QgcHVzaERpciA9IHRoaXMucGxheWVyWCA8IGdhdGUueCA/IC0xIDogMTtcbiAgICAgICAgICAgIHRoaXMucGxheWVyVnggPSBwdXNoRGlyICogMTQwO1xuICAgICAgICAgICAgaWYgKGdhdGUuY29vbGRvd24gPD0gMCkge1xuICAgICAgICAgICAgICBnYXRlLmNvb2xkb3duID0gMC40NTtcbiAgICAgICAgICAgICAgbGFiQXVkaW8ucGxheVNmeCgnZ2F0ZV9odW0nLCB7IHZvbHVtZTogMC42NSB9KTtcbiAgICAgICAgICAgICAgdGhpcy5zcGF3bkJ1cnN0KGdhdGUueCArIHB1c2hEaXIgKiAxOCwgbmV4dFksIDB4MjJkM2VlLCA3KTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGJyZWFrO1xuICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cblxuICAgIGlmICghYmxvY2tlZFgpIHtcbiAgICAgIHRoaXMucGxheWVyWCA9IG5leHRYO1xuICAgIH1cbiAgICB0aGlzLnBsYXllclkgPSBuZXh0WTtcblxuICAgIHRoaXMucGxheWVyU3ByaXRlLnNldFBvc2l0aW9uKHRoaXMucGxheWVyWCwgdGhpcy5wbGF5ZXJZKTtcbiAgICB0aGlzLnBsYXllclNwcml0ZS5zZXRBbmdsZSh0aGlzLnBsYXllclZ4ICogMC4wMzUpO1xuICAgIHRoaXMucGxheWVyQXVyYS5zZXRQb3NpdGlvbih0aGlzLnBsYXllclgsIHRoaXMucGxheWVyWSk7XG4gICAgdGhpcy5wbGF5ZXJBdXJhLnNldFNjYWxlKDEgKyBNYXRoLnNpbih0aGlzLnNpbVRpbWUgKiA1KSAqIDAuMDYpO1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVEZWxpdmVyeU9iamVjdGl2ZXMoKTogdm9pZCB7XG4gICAgY29uc3QgcGxhdCA9IGdldFBsYXRmb3JtQnlJZCh0aGlzLnNlbGVjdGVkUGxhdGZvcm0pO1xuXG4gICAgLy8gQ2hlY2sgUmlib3NvbWUgc3RhdGlvblxuICAgIGlmICghdGhpcy5yaWJvc29tZURlbGl2ZXJlZCkge1xuICAgICAgY29uc3QgZFJpYm8gPSBQaGFzZXIuTWF0aC5EaXN0YW5jZS5CZXR3ZWVuKFxuICAgICAgICB0aGlzLnBsYXllclgsXG4gICAgICAgIHRoaXMucGxheWVyWSxcbiAgICAgICAgdGhpcy5yaWJvc29tZVNwcml0ZS54LFxuICAgICAgICB0aGlzLnJpYm9zb21lU3ByaXRlLnlcbiAgICAgICk7XG4gICAgICBpZiAoZFJpYm8gPCA3OCkge1xuICAgICAgICB0aGlzLnJpYm9zb21lRGVsaXZlcmVkID0gdHJ1ZTtcbiAgICAgICAgbGFiQXVkaW8ucGxheVNmeCgnZGVsaXZlcicpO1xuICAgICAgICB0aGlzLnNwYXduQnVyc3QodGhpcy5yaWJvc29tZVNwcml0ZS54LCB0aGlzLnJpYm9zb21lU3ByaXRlLnksIDB4MjJkM2VlLCAxOCk7XG4gICAgICAgIGlmIChwbGF0LnJlcXVpcmVzUmlib3NvbWUpIHtcbiAgICAgICAgICB0aGlzLnNjb3JlICs9IDEyMDtcbiAgICAgICAgICB0aGlzLnNwYXduRmxvYXRpbmdUZXh0KFxuICAgICAgICAgICAgdGhpcy5yaWJvc29tZVNwcml0ZS54LFxuICAgICAgICAgICAgdGhpcy5yaWJvc29tZVNwcml0ZS55IC0gNTQsXG4gICAgICAgICAgICAnU1BJS0UgUE9TVEVSIFBSSU5URUQhJyxcbiAgICAgICAgICAgICcjMDI4NGM3J1xuICAgICAgICAgICk7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgdGhpcy5hY3RpdmF0aW9uU3BlZWQgPSBNYXRoLm1pbigyLjAsIE1hdGgucm91bmQoKHRoaXMuYWN0aXZhdGlvblNwZWVkICsgMC4yKSAqIDEwMCkgLyAxMDApO1xuICAgICAgICAgIHRoaXMuc2NvcmUgKz0gNjA7XG4gICAgICAgICAgdGhpcy5zcGF3bkZsb2F0aW5nVGV4dChcbiAgICAgICAgICAgIHRoaXMucmlib3NvbWVTcHJpdGUueCxcbiAgICAgICAgICAgIHRoaXMucmlib3NvbWVTcHJpdGUueSAtIDU0LFxuICAgICAgICAgICAgJ1JJQk9TT01FIEJPT1NUICsyMCUhJyxcbiAgICAgICAgICAgICcjMGVhNWE0J1xuICAgICAgICAgICk7XG4gICAgICAgIH1cbiAgICAgICAgdGhpcy5odWQuc3luYyh0aGlzLmdldFNuYXBzaG90KCkpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIENoZWNrIERlbmRyaXRpYyBDZWxsIGRlbGl2ZXJ5XG4gICAgY29uc3QgY2FuRGVsaXZlckRlbmRyaXRpYyA9ICFwbGF0LnJlcXVpcmVzUmlib3NvbWUgfHwgdGhpcy5yaWJvc29tZURlbGl2ZXJlZDtcbiAgICBpZiAoY2FuRGVsaXZlckRlbmRyaXRpYyAmJiAhdGhpcy5kZW5kcml0aWNEZWxpdmVyZWQpIHtcbiAgICAgIGNvbnN0IGREZW5kID0gUGhhc2VyLk1hdGguRGlzdGFuY2UuQmV0d2VlbihcbiAgICAgICAgdGhpcy5wbGF5ZXJYLFxuICAgICAgICB0aGlzLnBsYXllclksXG4gICAgICAgIHRoaXMuZGVuZHJpdGljU3ByaXRlLngsXG4gICAgICAgIHRoaXMuZGVuZHJpdGljU3ByaXRlLnlcbiAgICAgICk7XG4gICAgICBpZiAoZERlbmQgPCA5MCkge1xuICAgICAgICB0aGlzLmRlbmRyaXRpY0RlbGl2ZXJlZCA9IHRydWU7XG4gICAgICAgIHRoaXMuc2NvcmUgKz0gMTUwO1xuICAgICAgICBsYWJBdWRpby5wbGF5U2Z4KCdkZWxpdmVyJyk7XG4gICAgICAgIHRoaXMuc3Bhd25CdXJzdCh0aGlzLmRlbmRyaXRpY1Nwcml0ZS54LCB0aGlzLmRlbmRyaXRpY1Nwcml0ZS55LCAweGZkZTA0NywgMjIpO1xuICAgICAgICB0aGlzLnNwYXduRmxvYXRpbmdUZXh0KFxuICAgICAgICAgIHRoaXMuZGVuZHJpdGljU3ByaXRlLngsXG4gICAgICAgICAgdGhpcy5kZW5kcml0aWNTcHJpdGUueSAtIDY4LFxuICAgICAgICAgICdUQVJHRVQgUE9TVEVSIERJU1BMQVlFRCEnLFxuICAgICAgICAgICcjMGU3NDkwJ1xuICAgICAgICApO1xuXG4gICAgICAgIC8vIEJlZ2luIFByYWN0aWNlIFdhdmUgb2YgSGFybWxlc3MgRHVtbXkgR2VybXMhXG4gICAgICAgIHRoaXMucGhhc2UgPSAnc3BhcnJpbmcnO1xuICAgICAgICB0aGlzLmR1bW1pZXNDbGVhcmVkID0gMDtcbiAgICAgICAgdGhpcy5kdW1taWVzU3Bhd25lZCA9IDA7XG4gICAgICAgIHRoaXMuc3Bhd25UaW1lciA9IDAuMjtcbiAgICAgICAgdGhpcy5maXJlVGltZXIgPSAwLjI1O1xuICAgICAgICB0aGlzLmh1ZC5zeW5jKHRoaXMuZ2V0U25hcHNob3QoKSk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVTcGFycmluZ1BoYXNlKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICAvLyBTcGF3biBoYXJtbGVzcyBkdW1teSBnZXJtcyBmcm9tIHRoZSByaWdodFxuICAgIGlmICh0aGlzLmR1bW1pZXNTcGF3bmVkIDwgdGhpcy5kdW1taWVzVG90YWwpIHtcbiAgICAgIHRoaXMuc3Bhd25UaW1lciAtPSBkdDtcbiAgICAgIGlmICh0aGlzLnNwYXduVGltZXIgPD0gMCkge1xuICAgICAgICB0aGlzLnNwYXduR2VybShmYWxzZSk7XG4gICAgICAgIHRoaXMuZHVtbWllc1NwYXduZWQgKz0gMTtcbiAgICAgICAgdGhpcy5zcGF3blRpbWVyID0gMC42NTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBBdXRvLWZpcmUgdHJhaW5pbmcgcmluZ3MgZnJvbSBwbGF5ZXIgJiBzY291dHMgc28gc3BhcnJpbmcgZmVlbHMgYnJpc2sgYW5kIGpveWZ1bFxuICAgIHRoaXMuZmlyZVRpbWVyIC09IGR0O1xuICAgIGlmICh0aGlzLmZpcmVUaW1lciA8PSAwICYmIHRoaXMuZ2VybXMubGVuZ3RoID4gMCkge1xuICAgICAgdGhpcy5maXJlVGltZXIgPSBNYXRoLm1heCgwLjIyLCAwLjQ0IC8gdGhpcy5hY3RpdmF0aW9uU3BlZWQpO1xuICAgICAgdGhpcy5maXJlSG9taW5nU2hvdCh0aGlzLnBsYXllclgsIHRoaXMucGxheWVyWSwgZmFsc2UpO1xuICAgICAgY29uc3QgcmFuZG9tU2NvdXQgPSB0aGlzLnNjb3V0c1tNYXRoLmZsb29yKHRoaXMuc2ltVGltZSAqIDMpICUgdGhpcy5zY291dHMubGVuZ3RoXTtcbiAgICAgIGlmIChyYW5kb21TY291dCkge1xuICAgICAgICB0aGlzLmZpcmVIb21pbmdTaG90KHJhbmRvbVNjb3V0LnNwcml0ZS54LCByYW5kb21TY291dC5zcHJpdGUueSwgZmFsc2UpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIE1vdmUgZHVtbXkgZ2VybXMgJiBhbGxvdyBkaXJlY3QgcGxheWVyIGJ1bXAtcG9wXG4gICAgZm9yIChsZXQgaSA9IHRoaXMuZ2VybXMubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IGcgPSB0aGlzLmdlcm1zW2ldO1xuICAgICAgZy53b2JibGVQaGFzZSArPSBkdCAqIDQ7XG4gICAgICBnLnNwcml0ZS54ICs9IGcudnggKiBkdDtcbiAgICAgIGcuc3ByaXRlLnkgKz0gKGcudnkgKyBNYXRoLnNpbihnLndvYmJsZVBoYXNlKSAqIDM1KSAqIGR0O1xuICAgICAgZy5zcHJpdGUueSA9IFBoYXNlci5NYXRoLkNsYW1wKGcuc3ByaXRlLnksIEFSRU5BX1RPUCArIDUyLCBBUkVOQV9CT1RUT00gLSA1Mik7XG5cbiAgICAgIC8vIFdyYXAgYXJvdW5kIGdlbnRseSBpZiBhIGR1bW15IGRyaWZ0cyBwYXN0IHRoZSBsZWZ0IHNpZGVcbiAgICAgIGlmIChnLnNwcml0ZS54IDwgQVJFTkFfTEVGVCArIDUwKSB7XG4gICAgICAgIGcuc3ByaXRlLnggPSBBUkVOQV9SSUdIVCAtIDQ1O1xuICAgICAgfVxuXG4gICAgICAvLyBEaXJlY3QgYnVtcC1wb3AgYnkgcGxheWVyXG4gICAgICBjb25zdCBkID0gUGhhc2VyLk1hdGguRGlzdGFuY2UuQmV0d2Vlbih0aGlzLnBsYXllclgsIHRoaXMucGxheWVyWSwgZy5zcHJpdGUueCwgZy5zcHJpdGUueSk7XG4gICAgICBpZiAoZCA8IDU2KSB7XG4gICAgICAgIHRoaXMucG9wR2VybShpKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICBpZiAodGhpcy5kdW1taWVzQ2xlYXJlZCA+PSB0aGlzLmR1bW1pZXNUb3RhbCAmJiB0aGlzLmdlcm1zLmxlbmd0aCA9PT0gMCkge1xuICAgICAgdGhpcy5waGFzZSA9ICd2YXVsdCc7XG4gICAgICB0aGlzLmh1ZC5zeW5jKHRoaXMuZ2V0U25hcHNob3QoKSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVJbnZhc2lvblBoYXNlKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICAvLyBBZHZhbmNlIGZhc3QtZm9yd2FyZCBsYWIgY2xvY2tcbiAgICBpZiAodGhpcy52aXJ1c2VzTmV1dHJhbGl6ZWQgPCB0aGlzLnZpcnVzZXNUb3RhbCkge1xuICAgICAgY29uc3QgcHJvZ3Jlc3MgPSB0aGlzLnZpcnVzZXNOZXV0cmFsaXplZCAvIE1hdGgubWF4KDEsIHRoaXMudmlydXNlc1RvdGFsKTtcbiAgICAgIGNvbnN0IHRhcmdldE5vdyA9IHByb2dyZXNzICogdGhpcy5pbnZhc2lvblRhcmdldEhvdXJzO1xuICAgICAgdGhpcy5pbnZhc2lvbkhvdXJzID0gUGhhc2VyLk1hdGguTGluZWFyKFxuICAgICAgICB0aGlzLmludmFzaW9uSG91cnMsXG4gICAgICAgIE1hdGgubWF4KHRhcmdldE5vdywgdGhpcy5pbnZhc2lvbkhvdXJzICsgZHQgKiAwLjU1KSxcbiAgICAgICAgTWF0aC5taW4oMSwgZHQgKiA2KVxuICAgICAgKTtcbiAgICAgIHRoaXMuaW52YXNpb25Ib3VycyA9IE1hdGgubWluKHRoaXMuaW52YXNpb25UYXJnZXRIb3VycywgdGhpcy5pbnZhc2lvbkhvdXJzKTtcbiAgICAgIHRoaXMuaHVkLnN5bmModGhpcy5nZXRTbmFwc2hvdCgpKTtcbiAgICB9XG5cbiAgICAvLyBTcGF3biByZWFsIHZpcnVzIHN3YXJtXG4gICAgaWYgKHRoaXMudmlydXNlc1NwYXduZWQgPCB0aGlzLnZpcnVzZXNUb3RhbCkge1xuICAgICAgdGhpcy5zcGF3blRpbWVyIC09IGR0O1xuICAgICAgaWYgKHRoaXMuc3Bhd25UaW1lciA8PSAwKSB7XG4gICAgICAgIHRoaXMuc3Bhd25HZXJtKHRydWUpO1xuICAgICAgICB0aGlzLnZpcnVzZXNTcGF3bmVkICs9IDE7XG4gICAgICAgIHRoaXMuc3Bhd25UaW1lciA9IDAuMjY7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gTWVtb3J5IENlbGxzICYgRGVuZHJpdGljIENlbGwgdW5sZWFzaCByYXBpZCBnb2xkZW4gYW50aWJvZHkgYmFycmFnZSFcbiAgICB0aGlzLmZpcmVUaW1lciAtPSBkdDtcbiAgICBpZiAodGhpcy5maXJlVGltZXIgPD0gMCAmJiB0aGlzLmdlcm1zLmxlbmd0aCA+IDApIHtcbiAgICAgIHRoaXMuZmlyZVRpbWVyID0gTWF0aC5tYXgoMC4xMSwgMC4yIC8gdGhpcy5hY3RpdmF0aW9uU3BlZWQpO1xuICAgICAgZm9yIChsZXQgayA9IDA7IGsgPCBNYXRoLm1pbigyLCB0aGlzLm1lbW9yeURlZmVuZGVycy5sZW5ndGgpOyBrKyspIHtcbiAgICAgICAgY29uc3QgZGVmID0gdGhpcy5tZW1vcnlEZWZlbmRlcnNbKE1hdGguZmxvb3IodGhpcy5zaW1UaW1lICogMTApICsgaykgJSB0aGlzLm1lbW9yeURlZmVuZGVycy5sZW5ndGhdO1xuICAgICAgICBpZiAoZGVmKSB7XG4gICAgICAgICAgdGhpcy5maXJlSG9taW5nU2hvdChkZWYuc3ByaXRlLngsIGRlZi5zcHJpdGUueSwgdHJ1ZSk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICAgIHRoaXMuZmlyZUhvbWluZ1Nob3QodGhpcy5wbGF5ZXJYLCB0aGlzLnBsYXllclksIHRydWUpO1xuICAgIH1cblxuICAgIC8vIE1vdmUgcmVhbCB2aXJ1c2VzXG4gICAgZm9yIChsZXQgaSA9IHRoaXMuZ2VybXMubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IGcgPSB0aGlzLmdlcm1zW2ldO1xuICAgICAgZy53b2JibGVQaGFzZSArPSBkdCAqIDU7XG4gICAgICBnLnNwcml0ZS54ICs9IGcudnggKiBkdDtcbiAgICAgIGcuc3ByaXRlLnkgKz0gKGcudnkgKyBNYXRoLnNpbihnLndvYmJsZVBoYXNlKSAqIDQ1KSAqIGR0O1xuICAgICAgZy5zcHJpdGUueSA9IFBoYXNlci5NYXRoLkNsYW1wKGcuc3ByaXRlLnksIEFSRU5BX1RPUCArIDUyLCBBUkVOQV9CT1RUT00gLSA1Mik7XG4gICAgICBnLnNwcml0ZS5hbmdsZSArPSBkdCAqIDkwO1xuXG4gICAgICBpZiAoZy5zcHJpdGUueCA8IEFSRU5BX0xFRlQgKyA3MCkge1xuICAgICAgICBnLnZ4ID0gTWF0aC5hYnMoZy52eCk7XG4gICAgICB9XG5cbiAgICAgIGNvbnN0IGQgPSBQaGFzZXIuTWF0aC5EaXN0YW5jZS5CZXR3ZWVuKHRoaXMucGxheWVyWCwgdGhpcy5wbGF5ZXJZLCBnLnNwcml0ZS54LCBnLnNwcml0ZS55KTtcbiAgICAgIGlmIChkIDwgNjIpIHtcbiAgICAgICAgdGhpcy5wb3BHZXJtKGkpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIEFsbCByZWFsIHZpcnVzZXMgbmV1dHJhbGl6ZWQhXG4gICAgaWYgKHRoaXMudmlydXNlc05ldXRyYWxpemVkID49IHRoaXMudmlydXNlc1RvdGFsICYmIHRoaXMuZ2VybXMubGVuZ3RoID09PSAwKSB7XG4gICAgICB0aGlzLnZhdWx0VHJhbnNpdGlvblRpbWVyICs9IGR0O1xuICAgICAgaWYgKHRoaXMudmF1bHRUcmFuc2l0aW9uVGltZXIgPj0gMC43KSB7XG4gICAgICAgIHRoaXMudmF1bHRUcmFuc2l0aW9uVGltZXIgPSAwO1xuICAgICAgICB0aGlzLmludmFzaW9uSG91cnMgPSB0aGlzLmludmFzaW9uVGFyZ2V0SG91cnM7XG4gICAgICAgIHRoaXMucGhhc2UgPSAnc3VtbWFyeSc7XG4gICAgICAgIGxhYkF1ZGlvLnBsYXlTZngoJ2dvbGRfcHVsc2UnLCB7IHZvbHVtZTogMC44NSB9KTtcbiAgICAgICAgdGhpcy5odWQuc3luYyh0aGlzLmdldFNuYXBzaG90KCkpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgc3Bhd25HZXJtKGlzUmVhbFZpcnVzOiBib29sZWFuKTogdm9pZCB7XG4gICAgY29uc3QgeSA9IFBoYXNlci5NYXRoLkJldHdlZW4oQVJFTkFfVE9QICsgNzIsIEFSRU5BX0JPVFRPTSAtIDcyKTtcbiAgICBjb25zdCB4ID0gQVJFTkFfUklHSFQgLSAzNjtcbiAgICBjb25zdCBzcHJpdGUgPSB0aGlzLmFkZFxuICAgICAgLmltYWdlKHgsIHksIGlzUmVhbFZpcnVzID8gJ3JlYWxfdmlydXMnIDogJ2R1bW15X2dlcm0nKVxuICAgICAgLnNldFNjYWxlKGlzUmVhbFZpcnVzID8gMC4yNSA6IDAuMjQpXG4gICAgICAuc2V0RGVwdGgoMTEpO1xuICAgIHRoaXMuZ2VybXMucHVzaCh7XG4gICAgICBzcHJpdGUsXG4gICAgICB2eDogaXNSZWFsVmlydXMgPyAtUGhhc2VyLk1hdGguQmV0d2VlbigxNDUsIDIxMCkgOiAtUGhhc2VyLk1hdGguQmV0d2Vlbig5NSwgMTM1KSxcbiAgICAgIHZ5OiBQaGFzZXIuTWF0aC5CZXR3ZWVuKC0zNSwgMzUpLFxuICAgICAgaHA6IGlzUmVhbFZpcnVzID8gMiA6IDEsXG4gICAgICBtYXhIcDogaXNSZWFsVmlydXMgPyAyIDogMSxcbiAgICAgIGlzUmVhbFZpcnVzLFxuICAgICAgd29iYmxlUGhhc2U6IE1hdGgucmFuZG9tKCkgKiBNYXRoLlBJICogMixcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgZmlyZVBsYXllclB1bHNlKCk6IHZvaWQge1xuICAgIHRoaXMuZmlyZUhvbWluZ1Nob3QodGhpcy5wbGF5ZXJYLCB0aGlzLnBsYXllclksIHRoaXMucGhhc2UgPT09ICdpbnZhc2lvbicpO1xuICAgIHRoaXMuc3Bhd25CdXJzdCh0aGlzLnBsYXllclgsIHRoaXMucGxheWVyWSwgdGhpcy5waGFzZSA9PT0gJ2ludmFzaW9uJyA/IDB4ZmRlMDQ3IDogMHgyMmQzZWUsIDYpO1xuICB9XG5cbiAgcHJpdmF0ZSBmaXJlSG9taW5nU2hvdChmcm9tWDogbnVtYmVyLCBmcm9tWTogbnVtYmVyLCBpc0dvbGQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICBpZiAodGhpcy5nZXJtcy5sZW5ndGggPT09IDApIHJldHVybjtcbiAgICBsZXQgbmVhcmVzdCA9IHRoaXMuZ2VybXNbMF07XG4gICAgbGV0IGJlc3REID0gSW5maW5pdHk7XG4gICAgZm9yIChjb25zdCBnIG9mIHRoaXMuZ2VybXMpIHtcbiAgICAgIGNvbnN0IGQgPSBQaGFzZXIuTWF0aC5EaXN0YW5jZS5CZXR3ZWVuKGZyb21YLCBmcm9tWSwgZy5zcHJpdGUueCwgZy5zcHJpdGUueSk7XG4gICAgICBpZiAoZCA8IGJlc3REKSB7XG4gICAgICAgIGJlc3REID0gZDtcbiAgICAgICAgbmVhcmVzdCA9IGc7XG4gICAgICB9XG4gICAgfVxuICAgIGNvbnN0IGFuZ2xlID0gUGhhc2VyLk1hdGguQW5nbGUuQmV0d2Vlbihmcm9tWCwgZnJvbVksIG5lYXJlc3Quc3ByaXRlLngsIG5lYXJlc3Quc3ByaXRlLnkpO1xuICAgIGNvbnN0IHNwZWVkID0gaXNHb2xkID8gNjQwIDogNTIwO1xuICAgIGNvbnN0IGdmeCA9IHRoaXMuYWRkXG4gICAgICAuY2lyY2xlKGZyb21YLCBmcm9tWSwgaXNHb2xkID8gOCA6IDcsIGlzR29sZCA/IDB4ZmRlMDQ3IDogMHgyMmQzZWUsIDEpXG4gICAgICAuc2V0U3Ryb2tlU3R5bGUoMiwgMHhmZmZmZmYsIDAuOSlcbiAgICAgIC5zZXREZXB0aCgxMyk7XG4gICAgdGhpcy5zaG90cy5wdXNoKHtcbiAgICAgIGdmeCxcbiAgICAgIHg6IGZyb21YLFxuICAgICAgeTogZnJvbVksXG4gICAgICB2eDogTWF0aC5jb3MoYW5nbGUpICogc3BlZWQsXG4gICAgICB2eTogTWF0aC5zaW4oYW5nbGUpICogc3BlZWQsXG4gICAgICBsaWZlOiAxLjYsXG4gICAgICBpc0dvbGQsXG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZVNob3RzKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBmb3IgKGxldCBpID0gdGhpcy5zaG90cy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3QgcyA9IHRoaXMuc2hvdHNbaV07XG4gICAgICBzLmxpZmUgLT0gZHQ7XG4gICAgICBzLnggKz0gcy52eCAqIGR0O1xuICAgICAgcy55ICs9IHMudnkgKiBkdDtcbiAgICAgIHMuZ2Z4LnNldFBvc2l0aW9uKHMueCwgcy55KTtcblxuICAgICAgbGV0IGhpdCA9IGZhbHNlO1xuICAgICAgZm9yIChsZXQgaiA9IHRoaXMuZ2VybXMubGVuZ3RoIC0gMTsgaiA+PSAwOyBqLS0pIHtcbiAgICAgICAgY29uc3QgZyA9IHRoaXMuZ2VybXNbal07XG4gICAgICAgIGlmIChQaGFzZXIuTWF0aC5EaXN0YW5jZS5CZXR3ZWVuKHMueCwgcy55LCBnLnNwcml0ZS54LCBnLnNwcml0ZS55KSA8IDM4KSB7XG4gICAgICAgICAgZy5ocCAtPSAxO1xuICAgICAgICAgIGhpdCA9IHRydWU7XG4gICAgICAgICAgaWYgKGcuaHAgPD0gMCkge1xuICAgICAgICAgICAgdGhpcy5wb3BHZXJtKGopO1xuICAgICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICB0aGlzLnNwYXduQnVyc3QoZy5zcHJpdGUueCwgZy5zcHJpdGUueSwgMHhmZGUwNDcsIDUpO1xuICAgICAgICAgIH1cbiAgICAgICAgICBicmVhaztcbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICBpZiAoaGl0IHx8IHMubGlmZSA8PSAwKSB7XG4gICAgICAgIHMuZ2Z4LmRlc3Ryb3koKTtcbiAgICAgICAgdGhpcy5zaG90cy5zcGxpY2UoaSwgMSk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBwb3BHZXJtKGluZGV4OiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBnID0gdGhpcy5nZXJtc1tpbmRleF07XG4gICAgaWYgKCFnKSByZXR1cm47XG4gICAgY29uc3QgeyB4LCB5IH0gPSBnLnNwcml0ZTtcbiAgICBjb25zdCBpc1JlYWwgPSBnLmlzUmVhbFZpcnVzO1xuICAgIGcuc3ByaXRlLmRlc3Ryb3koKTtcbiAgICB0aGlzLmdlcm1zLnNwbGljZShpbmRleCwgMSk7XG5cbiAgICBsYWJBdWRpby5wbGF5U2Z4KCdwb3AnLCB7IHZvbHVtZTogMC43Miwgaml0dGVyOiAwLjA4IH0pO1xuICAgIHRoaXMuc3Bhd25CdXJzdCh4LCB5LCBpc1JlYWwgPyAweGZkZTA0NyA6IDB4MzhiZGY4LCBpc1JlYWwgPyAxNCA6IDEwKTtcblxuICAgIGlmIChpc1JlYWwpIHtcbiAgICAgIHRoaXMudmlydXNlc05ldXRyYWxpemVkICs9IDE7XG4gICAgICB0aGlzLnNjb3JlICs9IDM1O1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmR1bW1pZXNDbGVhcmVkICs9IDE7XG4gICAgICB0aGlzLnNjb3JlICs9IDQwO1xuICAgICAgdGhpcy5odWQuc3luYyh0aGlzLmdldFNuYXBzaG90KCkpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgc3Bhd25NZW1vcnlEZWZlbmRlcnMoY291bnQ6IG51bWJlcik6IHZvaWQge1xuICAgIGZvciAoY29uc3QgbSBvZiB0aGlzLm1lbW9yeURlZmVuZGVycykgbS5zcHJpdGUuZGVzdHJveSgpO1xuICAgIHRoaXMubWVtb3J5RGVmZW5kZXJzID0gW107XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBjb3VudDsgaSsrKSB7XG4gICAgICBjb25zdCBhbmdsZSA9IChpIC8gY291bnQpICogTWF0aC5QSSAqIDI7XG4gICAgICBjb25zdCByYWRpdXMgPSAxMTA7XG4gICAgICBjb25zdCBzcHJpdGUgPSB0aGlzLmFkZFxuICAgICAgICAuaW1hZ2UoXG4gICAgICAgICAgdGhpcy5kZW5kcml0aWNTcHJpdGUueCArIE1hdGguY29zKGFuZ2xlKSAqIHJhZGl1cyxcbiAgICAgICAgICB0aGlzLmRlbmRyaXRpY1Nwcml0ZS55ICsgTWF0aC5zaW4oYW5nbGUpICogcmFkaXVzLFxuICAgICAgICAgICdtZW1vcnlfY2VsbCdcbiAgICAgICAgKVxuICAgICAgICAuc2V0U2NhbGUoMC4yNClcbiAgICAgICAgLnNldERlcHRoKDEyKTtcbiAgICAgIHRoaXMubWVtb3J5RGVmZW5kZXJzLnB1c2goeyBzcHJpdGUsIGFuZ2xlLCByYWRpdXMgfSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVNZW1vcnlEZWZlbmRlcnMoZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGZvciAoY29uc3QgbSBvZiB0aGlzLm1lbW9yeURlZmVuZGVycykge1xuICAgICAgbS5hbmdsZSArPSBkdCAqIDEuOTtcbiAgICAgIG0uc3ByaXRlLnggPSB0aGlzLmRlbmRyaXRpY1Nwcml0ZS54ICsgTWF0aC5jb3MobS5hbmdsZSkgKiBtLnJhZGl1cztcbiAgICAgIG0uc3ByaXRlLnkgPSB0aGlzLmRlbmRyaXRpY1Nwcml0ZS55ICsgTWF0aC5zaW4obS5hbmdsZSkgKiBtLnJhZGl1cztcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHNwYXduR29sZFNob2Nrd2F2ZSh4OiBudW1iZXIsIHk6IG51bWJlcik6IHZvaWQge1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgMjsgaSsrKSB7XG4gICAgICBjb25zdCByaW5nID0gdGhpcy5hZGRcbiAgICAgICAgLmNpcmNsZSh4LCB5LCAyOCwgMHhmZGUwNDcsIDAuMTgpXG4gICAgICAgIC5zZXRTdHJva2VTdHlsZSg1LCAweGY1OWUwYiwgMC45NSlcbiAgICAgICAgLnNldERlcHRoKDE1KTtcbiAgICAgIHRoaXMudHdlZW5zLmFkZCh7XG4gICAgICAgIHRhcmdldHM6IHJpbmcsXG4gICAgICAgIHNjYWxlOiAxMiArIGkgKiA0LFxuICAgICAgICBhbHBoYTogMCxcbiAgICAgICAgZHVyYXRpb246IDY4MCArIGkgKiAxODAsXG4gICAgICAgIGVhc2U6ICdDdWJpYy5lYXNlT3V0JyxcbiAgICAgICAgb25Db21wbGV0ZTogKCkgPT4gcmluZy5kZXN0cm95KCksXG4gICAgICB9KTtcbiAgICB9XG4gICAgdGhpcy5zcGF3bkJ1cnN0KHgsIHksIDB4ZmRlMDQ3LCAyOCk7XG4gIH1cblxuICBwcml2YXRlIHNwYXduQnVyc3QoeDogbnVtYmVyLCB5OiBudW1iZXIsIGNvbG9yOiBudW1iZXIsIGNvdW50OiBudW1iZXIpOiB2b2lkIHtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IGNvdW50OyBpKyspIHtcbiAgICAgIGNvbnN0IGFuZyA9IChNYXRoLlBJICogMiAqIGkpIC8gY291bnQgKyAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiAwLjQ7XG4gICAgICBjb25zdCBzcGQgPSA4MCArIE1hdGgucmFuZG9tKCkgKiAxOTA7XG4gICAgICBjb25zdCBnZnggPSB0aGlzLmFkZFxuICAgICAgICAuY2lyY2xlKHgsIHksIDQgKyBNYXRoLnJhbmRvbSgpICogNCwgY29sb3IsIDAuOTUpXG4gICAgICAgIC5zZXREZXB0aCgxNCk7XG4gICAgICB0aGlzLnBhcnRpY2xlcy5wdXNoKHtcbiAgICAgICAgZ2Z4LFxuICAgICAgICB2eDogTWF0aC5jb3MoYW5nKSAqIHNwZCxcbiAgICAgICAgdnk6IE1hdGguc2luKGFuZykgKiBzcGQsXG4gICAgICAgIGxpZmU6IDAuNDIgKyBNYXRoLnJhbmRvbSgpICogMC4yNSxcbiAgICAgICAgbWF4TGlmZTogMC42NSxcbiAgICAgIH0pO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlUGFydGljbGVzKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBmb3IgKGxldCBpID0gdGhpcy5wYXJ0aWNsZXMubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IHAgPSB0aGlzLnBhcnRpY2xlc1tpXTtcbiAgICAgIHAubGlmZSAtPSBkdDtcbiAgICAgIHAuZ2Z4LnggKz0gcC52eCAqIGR0O1xuICAgICAgcC5nZngueSArPSBwLnZ5ICogZHQ7XG4gICAgICBwLnZ4ICo9IDAuOTQ7XG4gICAgICBwLnZ5ICo9IDAuOTQ7XG4gICAgICBwLmdmeC5zZXRBbHBoYShNYXRoLm1heCgwLCBwLmxpZmUgLyBwLm1heExpZmUpKTtcbiAgICAgIGlmIChwLmxpZmUgPD0gMCkge1xuICAgICAgICBwLmdmeC5kZXN0cm95KCk7XG4gICAgICAgIHRoaXMucGFydGljbGVzLnNwbGljZShpLCAxKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHNwYXduRmxvYXRpbmdUZXh0KHg6IG51bWJlciwgeTogbnVtYmVyLCB0ZXh0OiBzdHJpbmcsIGNvbG9yOiBzdHJpbmcpOiB2b2lkIHtcbiAgICBjb25zdCB0eHQgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoeCwgeSwgdGV4dCwge1xuICAgICAgICBmb250RmFtaWx5OiAnQ2hha3JhUGV0Y2gsIHNhbnMtc2VyaWYnLFxuICAgICAgICBmb250U2l6ZTogJzE4cHgnLFxuICAgICAgICBjb2xvcixcbiAgICAgICAgc3Ryb2tlOiAnI2ZmZmZmZicsXG4gICAgICAgIHN0cm9rZVRoaWNrbmVzczogNSxcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAuNSlcbiAgICAgIC5zZXREZXB0aCgxOCk7XG4gICAgdGhpcy50d2VlbnMuYWRkKHtcbiAgICAgIHRhcmdldHM6IHR4dCxcbiAgICAgIHk6IHkgLSA0OCxcbiAgICAgIGFscGhhOiAwLFxuICAgICAgZHVyYXRpb246IDExMDAsXG4gICAgICBlYXNlOiAnUXVhZC5lYXNlT3V0JyxcbiAgICAgIG9uQ29tcGxldGU6ICgpID0+IHR4dC5kZXN0cm95KCksXG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgc2V0UGF1c2VkKHA6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLnBhdXNlZCA9IHA7XG4gIH1cblxuICBwdWJsaWMgZ2V0U25hcHNob3QoKTogR2FtZVN0YXRlU25hcHNob3Qge1xuICAgIHJldHVybiB7XG4gICAgICBzY3JlZW46IHRoaXMucGhhc2UgPT09ICd0aXRsZScgPyAndGl0bGUnIDogdGhpcy5waGFzZSA9PT0gJ3N1bW1hcnknID8gJ2dhbWVvdmVyJyA6ICdwbGF5aW5nJyxcbiAgICAgIHBoYXNlOiB0aGlzLnBoYXNlLFxuICAgICAgc2NvcmU6IHRoaXMuc2NvcmUsXG4gICAgICBsaXZlczogMyxcbiAgICAgIG1lbW9yeUJhZGdlczogdGhpcy5tZW1vcnlCYWRnZXMsXG4gICAgICBhY3RpdmF0aW9uU3BlZWQ6IHRoaXMuYWN0aXZhdGlvblNwZWVkLFxuICAgICAgcGxhdGZvcm06IHRoaXMuc2VsZWN0ZWRQbGF0Zm9ybSxcbiAgICAgIGNvbXBsZXRlZFBsYXRmb3JtczogWy4uLnRoaXMuY29tcGxldGVkUGxhdGZvcm1zXSxcbiAgICAgIHJpYm9zb21lRGVsaXZlcmVkOiB0aGlzLnJpYm9zb21lRGVsaXZlcmVkLFxuICAgICAgZGVuZHJpdGljRGVsaXZlcmVkOiB0aGlzLmRlbmRyaXRpY0RlbGl2ZXJlZCxcbiAgICAgIGR1bW1pZXNDbGVhcmVkOiB0aGlzLmR1bW1pZXNDbGVhcmVkLFxuICAgICAgZHVtbWllc1RvdGFsOiB0aGlzLmR1bW1pZXNUb3RhbCxcbiAgICAgIHZpcnVzZXNOZXV0cmFsaXplZDogdGhpcy52aXJ1c2VzTmV1dHJhbGl6ZWQsXG4gICAgICB2aXJ1c2VzVG90YWw6IHRoaXMudmlydXNlc1RvdGFsLFxuICAgICAgaW52YXNpb25Ib3VyczogdGhpcy5pbnZhc2lvbkhvdXJzLFxuICAgICAgcGF0aG9nZW5EYW1hZ2U6IDAsXG4gICAgICBwbGF5ZXI6IHsgeDogTWF0aC5yb3VuZCh0aGlzLnBsYXllclgpLCB5OiBNYXRoLnJvdW5kKHRoaXMucGxheWVyWSkgfSxcbiAgICB9O1xuICB9XG59XG4iLCAiaW1wb3J0IHR5cGUgeyBBbnRpZ2VuU2hhcGUsIFZhY2NpbmVQbGF0Zm9ybUNvbmZpZywgVmFjY2luZVBsYXRmb3JtSWQgfSBmcm9tICcuLi90eXBlcyc7XG5cbmV4cG9ydCBjb25zdCBWQUNDSU5FX1BMQVRGT1JNUzogVmFjY2luZVBsYXRmb3JtQ29uZmlnW10gPSBbXG4gIHtcbiAgICBpZDogJ21ybmEnLFxuICAgIG5hbWU6ICdtUk5BIFNwaWtlJyxcbiAgICBzaG9ydE5hbWU6ICdtUk5BIFNwaWtlJyxcbiAgICByb3V0ZUxhYmVsOiAnTGlwaWQgTmFub3BhcnRpY2xlIFx1MjE5MiBSaWJvc29tZSBcdTIxOTIgRGVuZHJpdGljJyxcbiAgICBkZXNjcmlwdGlvbjogJ0RlbGl2ZXJzIGdlbmV0aWMgc3Bpa2UgYmx1ZXByaW50IHRvIFJpYm9zb21lcyB0byBwcmludCBoYXJtbGVzcyB0YXJnZXQgcG9zdGVycy4nLFxuICAgIHNwcml0ZUtleTogJ3BheWxvYWRfbXJuYScsXG4gICAgc3ByaXRlUGF0aDogJ2Fzc2V0cy9zcHJpdGVzL3BheWxvYWRfbXJuYS5wbmcnLFxuICAgIHJlcXVpcmVzUmlib3NvbWU6IHRydWUsXG4gICAgc3BlZWQ6IDMxMCxcbiAgICBzcGVlZFJhdGluZzogOTQsXG4gICAgc3RhYmlsaXR5UmF0aW5nOiA3MixcbiAgICBiYWRnZVlpZWxkOiAzLFxuICAgIGFudGlnZW5TaGFwZTogJ3RyaWFuZ2xlJyxcbiAgICBhbnRpZ2VuTGFiZWw6ICdUcmlhbmdsZSBTcGlrZScsXG4gICAgYmFzZU5ldXRyYWxpemVIb3VyczogNCxcbiAgICBhY2NlbnRIZXg6IDB4MjJkM2VlLFxuICAgIGFjY2VudENzczogJyMyMmQzZWUnLFxuICB9LFxuICB7XG4gICAgaWQ6ICdzdWJ1bml0JyxcbiAgICBuYW1lOiAnUHJvdGVpbiBTdWJ1bml0JyxcbiAgICBzaG9ydE5hbWU6ICdQcm90ZWluIFN1YnVuaXQnLFxuICAgIHJvdXRlTGFiZWw6ICdEaXJlY3QgU3Bpa2UgUG9zdGVyIFx1MjE5MiBEZW5kcml0aWMgQ2VsbCcsXG4gICAgZGVzY3JpcHRpb246ICdQdXJlIHB1cmlmaWVkIHNwaWtlIGZyYWdtZW50cyByZWFkeSBmb3IgaW5zdGFudCBEZW5kcml0aWMgQ2VsbCBkaXNwbGF5LicsXG4gICAgc3ByaXRlS2V5OiAncGF5bG9hZF9zdWJ1bml0JyxcbiAgICBzcHJpdGVQYXRoOiAnYXNzZXRzL3Nwcml0ZXMvcGF5bG9hZF9zdWJ1bml0LnBuZycsXG4gICAgcmVxdWlyZXNSaWJvc29tZTogZmFsc2UsXG4gICAgc3BlZWQ6IDI3NSxcbiAgICBzcGVlZFJhdGluZzogODAsXG4gICAgc3RhYmlsaXR5UmF0aW5nOiA5MixcbiAgICBiYWRnZVlpZWxkOiAyLFxuICAgIGFudGlnZW5TaGFwZTogJ2hleGFnb24nLFxuICAgIGFudGlnZW5MYWJlbDogJ0hleGFnb24gQ2FwJyxcbiAgICBiYXNlTmV1dHJhbGl6ZUhvdXJzOiA2LFxuICAgIGFjY2VudEhleDogMHgzOGJkZjgsXG4gICAgYWNjZW50Q3NzOiAnIzM4YmRmOCcsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2F0dGVudWF0ZWQnLFxuICAgIG5hbWU6ICdXZWFrZW5lZCAoQXR0ZW51YXRlZCknLFxuICAgIHNob3J0TmFtZTogJ1dlYWtlbmVkJyxcbiAgICByb3V0ZUxhYmVsOiAnSGFybWxlc3MgU3BhcnJpbmcgUGFydG5lciBcdTIxOTIgRGVuZHJpdGljJyxcbiAgICBkZXNjcmlwdGlvbjogJ0dlbnRsZSBwYWRkZWQgc3BhcnJpbmcgbWljcm9iZSB0aGF0IHRyaWdnZXJzIGEgc3VwZXItcmljaCBtZW1vcnkgcmVzcG9uc2UuJyxcbiAgICBzcHJpdGVLZXk6ICdwYXlsb2FkX2F0dGVudWF0ZWQnLFxuICAgIHNwcml0ZVBhdGg6ICdhc3NldHMvc3ByaXRlcy9wYXlsb2FkX2F0dGVudWF0ZWQucG5nJyxcbiAgICByZXF1aXJlc1JpYm9zb21lOiBmYWxzZSxcbiAgICBzcGVlZDogMjkwLFxuICAgIHNwZWVkUmF0aW5nOiA4NixcbiAgICBzdGFiaWxpdHlSYXRpbmc6IDgyLFxuICAgIGJhZGdlWWllbGQ6IDMsXG4gICAgYW50aWdlblNoYXBlOiAnc3RhcicsXG4gICAgYW50aWdlbkxhYmVsOiAnU3RhciBDcm93bicsXG4gICAgYmFzZU5ldXRyYWxpemVIb3VyczogMyxcbiAgICBhY2NlbnRIZXg6IDB4MmRkNGJmLFxuICAgIGFjY2VudENzczogJyMyZGQ0YmYnLFxuICB9LFxuICB7XG4gICAgaWQ6ICdpbmFjdGl2YXRlZCcsXG4gICAgbmFtZTogJ0luYWN0aXZhdGVkIChEZWFkKScsXG4gICAgc2hvcnROYW1lOiAnSW5hY3RpdmF0ZWQnLFxuICAgIHJvdXRlTGFiZWw6ICdUYXJnZXQgRHVtbXkgXHUyMTkyIERlbmRyaXRpYyBDZWxsJyxcbiAgICBkZXNjcmlwdGlvbjogJ1VsdHJhLXN0YWJsZSBkZWFjdGl2YXRlZCB0YXJnZXQgZHVtbXkgd2l0aCBtYXhpbXVtIG1lbWJyYW5lIHJlc2lsaWVuY2UuJyxcbiAgICBzcHJpdGVLZXk6ICdwYXlsb2FkX2luYWN0aXZhdGVkJyxcbiAgICBzcHJpdGVQYXRoOiAnYXNzZXRzL3Nwcml0ZXMvcGF5bG9hZF9pbmFjdGl2YXRlZC5wbmcnLFxuICAgIHJlcXVpcmVzUmlib3NvbWU6IGZhbHNlLFxuICAgIHNwZWVkOiAyNTUsXG4gICAgc3BlZWRSYXRpbmc6IDcyLFxuICAgIHN0YWJpbGl0eVJhdGluZzogMTAwLFxuICAgIGJhZGdlWWllbGQ6IDIsXG4gICAgYW50aWdlblNoYXBlOiAnaGV4YWdvbicsXG4gICAgYW50aWdlbkxhYmVsOiAnSGV4YWdvbiBDYXAnLFxuICAgIGJhc2VOZXV0cmFsaXplSG91cnM6IDcsXG4gICAgYWNjZW50SGV4OiAweDYwYTVmYSxcbiAgICBhY2NlbnRDc3M6ICcjNjBhNWZhJyxcbiAgfSxcbl07XG5cbmV4cG9ydCBmdW5jdGlvbiBnZXRQbGF0Zm9ybUJ5SWQoaWQ6IFZhY2NpbmVQbGF0Zm9ybUlkKTogVmFjY2luZVBsYXRmb3JtQ29uZmlnIHtcbiAgcmV0dXJuIFZBQ0NJTkVfUExBVEZPUk1TLmZpbmQoKHApID0+IHAuaWQgPT09IGlkKSA/PyBWQUNDSU5FX1BMQVRGT1JNU1swXTtcbn1cblxuZXhwb3J0IGNvbnN0IEFOVElHRU5fU0hBUEVTOiB7IHNoYXBlOiBBbnRpZ2VuU2hhcGU7IGxhYmVsOiBzdHJpbmc7IGNvbG9yOiBzdHJpbmcgfVtdID0gW1xuICB7IHNoYXBlOiAndHJpYW5nbGUnLCBsYWJlbDogJ1RyaWFuZ2xlIFNwaWtlJywgY29sb3I6ICcjMjJkM2VlJyB9LFxuICB7IHNoYXBlOiAnaGV4YWdvbicsIGxhYmVsOiAnSGV4YWdvbiBDYXAnLCBjb2xvcjogJyNmZGUwNDcnIH0sXG4gIHsgc2hhcGU6ICdzdGFyJywgbGFiZWw6ICdTdGFyIENyb3duJywgY29sb3I6ICcjMmRkNGJmJyB9LFxuXTtcblxuZXhwb3J0IGZ1bmN0aW9uIHJlbmRlckFudGlnZW5Tdmcoc2hhcGU6IEFudGlnZW5TaGFwZSwgc2l6ZSA9IDQ0KTogc3RyaW5nIHtcbiAgY29uc3Qgc3Ryb2tlID0gJyMwYjI1NDUnO1xuICBpZiAoc2hhcGUgPT09ICd0cmlhbmdsZScpIHtcbiAgICByZXR1cm4gYDxzdmcgd2lkdGg9XCIke3NpemV9XCIgaGVpZ2h0PVwiJHtzaXplfVwiIHZpZXdCb3g9XCIwIDAgNjQgNjRcIiBhcmlhLWhpZGRlbj1cInRydWVcIj5cbiAgICAgIDxwb2x5Z29uIHBvaW50cz1cIjMyLDYgNTgsNTQgNiw1NFwiIGZpbGw9XCIjMjJkM2VlXCIgc3Ryb2tlPVwiJHtzdHJva2V9XCIgc3Ryb2tlLXdpZHRoPVwiMy41XCIgc3Ryb2tlLWxpbmVqb2luPVwicm91bmRcIi8+XG4gICAgICA8cG9seWdvbiBwb2ludHM9XCIzMiwxOSA0Niw0NiAxOCw0NlwiIGZpbGw9XCIjZTBmMmZlXCIgb3BhY2l0eT1cIjAuODVcIi8+XG4gICAgPC9zdmc+YDtcbiAgfVxuICBpZiAoc2hhcGUgPT09ICdoZXhhZ29uJykge1xuICAgIHJldHVybiBgPHN2ZyB3aWR0aD1cIiR7c2l6ZX1cIiBoZWlnaHQ9XCIke3NpemV9XCIgdmlld0JveD1cIjAgMCA2NCA2NFwiIGFyaWEtaGlkZGVuPVwidHJ1ZVwiPlxuICAgICAgPHBvbHlnb24gcG9pbnRzPVwiMzIsNSA1NiwxOSA1Niw0NSAzMiw1OSA4LDQ1IDgsMTlcIiBmaWxsPVwiI2ZkZTA0N1wiIHN0cm9rZT1cIiR7c3Ryb2tlfVwiIHN0cm9rZS13aWR0aD1cIjMuNVwiIHN0cm9rZS1saW5lam9pbj1cInJvdW5kXCIvPlxuICAgICAgPHBvbHlnb24gcG9pbnRzPVwiMzIsMTYgNDUsMjQgNDUsNDAgMzIsNDggMTksNDAgMTksMjRcIiBmaWxsPVwiI2ZlZjljM1wiIG9wYWNpdHk9XCIwLjlcIi8+XG4gICAgPC9zdmc+YDtcbiAgfVxuICByZXR1cm4gYDxzdmcgd2lkdGg9XCIke3NpemV9XCIgaGVpZ2h0PVwiJHtzaXplfVwiIHZpZXdCb3g9XCIwIDAgNjQgNjRcIiBhcmlhLWhpZGRlbj1cInRydWVcIj5cbiAgICA8cG9seWdvbiBwb2ludHM9XCIzMiw0IDQwLDIyIDYwLDI0IDQ1LDM4IDQ5LDU4IDMyLDQ4IDE1LDU4IDE5LDM4IDQsMjQgMjQsMjJcIiBmaWxsPVwiIzJkZDRiZlwiIHN0cm9rZT1cIiR7c3Ryb2tlfVwiIHN0cm9rZS13aWR0aD1cIjMuNVwiIHN0cm9rZS1saW5lam9pbj1cInJvdW5kXCIvPlxuICAgIDxjaXJjbGUgY3g9XCIzMlwiIGN5PVwiMzNcIiByPVwiOVwiIGZpbGw9XCIjZjBmZGZhXCIvPlxuICA8L3N2Zz5gO1xufVxuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBQbGF0Zm9ybSBzdG9yYWdlLCBhdXRvLXNhdmUsIGFuZCB0b3VjaC1nYW1lcGFkIGhlbHBlcnMgZm9yXG4gKiBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBXcmFwcyBgd2luZG93LnBpbGxvd2ZvcnQ/LnN0b3JhZ2VgICh3aXRoIGEgc2FmZSBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjayBmb3JcbiAqIGxvY2FsIHBsYXl0ZXN0cyBhbmQgc3RhbmRhbG9uZSBwcmV2aWV3cykgYW5kIGB3aW5kb3cucGlsbG93Zm9ydD8uZ2FtZXBhZGBcbiAqIHNvIGdhbWVzIGRvIG5vdCBuZWVkIHRvIHJlLWltcGxlbWVudCBwZXJzaXN0ZW5jZSBwbHVtYmluZyBvciByZWFkIFNESyBgLmQudHNgXG4gKiBmaWxlcyBvbiBldmVyeSBidWlsZC5cbiAqL1xuXG4vKiogQSB0b3VjaC1nYW1lcGFkIGJ1dHRvbiBzcGVjIG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgdHlwZSBHYW1lcGFkQnV0dG9uID0gdHJ1ZSB8IHN0cmluZyB8IHtsYWJlbDogc3RyaW5nOyBrZXk6IHN0cmluZ307XG5cbi8qKiBUb3VjaC1nYW1lcGFkIGNvbnRyb2wgbGF5b3V0IG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEdhbWVwYWRDb250cm9scyB7XG4gIGRwYWQ/OiB0cnVlIHwgJ2Fycm93cycgfCAnd2FzZCc7XG4gIGE/OiBHYW1lcGFkQnV0dG9uO1xuICBiPzogR2FtZXBhZEJ1dHRvbjtcbiAgeD86IEdhbWVwYWRCdXR0b247XG4gIHk/OiBHYW1lcGFkQnV0dG9uO1xuICBsb29rPzogKGR4OiBudW1iZXIsIGR5OiBudW1iZXIpID0+IHZvaWQ7XG4gIHpvb20/OiB0cnVlO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcmVnaXN0ZXJBdXRvU2F2ZSgpLCBtYXRjaGluZyBgcGlsbG93Zm9ydC9zdG9yYWdlLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdXRvU2F2ZU9wdGlvbnMge1xuICAvKiogUGVyaW9kaWMgc2F2ZSBpbnRlcnZhbCBpbiBtcyAoZGVmYXVsdCAxMDAwMCwgbWluIDEwMDA7IDAgZGlzYWJsZXMpLiAqL1xuICBpbnRlcnZhbE1zPzogbnVtYmVyO1xuICAvKiogV2hlbiBzZXQsIHBlcnNpc3RzIHRoZSBjYWxsYmFjaydzIHJldHVybiB2YWx1ZSB1bmRlciB0aGlzIHNpbmdsZSBrZXkuICovXG4gIGtleT86IHN0cmluZztcbn1cblxuLyoqIENhbGxiYWNrIHBhc3NlZCB0byByZWdpc3RlckF1dG9TYXZlKCkuICovXG5leHBvcnQgdHlwZSBBdXRvU2F2ZUNhbGxiYWNrID0gKFxuICByZWFzb246IHN0cmluZyxcbikgPT5cbiAgfCBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPlxuICB8IHVua25vd25cbiAgfCB2b2lkXG4gIHwgUHJvbWlzZTxSZWNvcmQ8c3RyaW5nLCB1bmtub3duPiB8IHVua25vd24gfCB2b2lkPjtcblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRTdG9yYWdlIHtcbiAgZ2V0PFQgPSB1bmtub3duPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlPzogVCk6IFByb21pc2U8VCB8IG51bGw+O1xuICBzZXQ8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPjtcbiAgZGVsZXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPjtcbiAgb25BdXRvU2F2ZShjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjaywgb3B0aW9ucz86IEF1dG9TYXZlT3B0aW9ucyk6ICgpID0+IHZvaWQ7XG59XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0R2xvYmFsIHtcbiAgc3RvcmFnZT86IFBpbGxvd2ZvcnRTdG9yYWdlO1xuICBnYW1lcGFkPzoge1xuICAgIHNldENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZDtcbiAgfTtcbn1cblxuLyoqXG4gKiBNYXggdGltZSAobXMpIHRvIHdhaXQgZm9yIHRoZSBwYXJlbnQtZnJhbWUgc3RvcmFnZSBicmlkZ2UgYmVmb3JlIGZhbGxpbmcgYmFja1xuICogdG8gYGxvY2FsU3RvcmFnZWAuIFByZXZlbnRzIDE1cyBmcmVlemVzIHdoZW4gYSBnYW1lIGlzIGVtYmVkZGVkIGluIGFuIGlmcmFtZVxuICogd2l0aG91dCBQaWxsb3dmb3J0J3Mgc3RvcmFnZSBob3N0IChlLmcuIFppcGxpbmUgU3hTIG9yIENyb3dkUGl4KS5cbiAqL1xuY29uc3QgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMgPSAyMDAwO1xuXG4vKiogU3RvcmFnZSBpbnN0YW5jZXMgdGhhdCB0aW1lZCBvdXQgd2l0aCBubyBob3N0IHJlc3BvbmRlciAoY2lyY3VpdCBicmVha2VyKS4gKi9cbmNvbnN0IHRpbWVkT3V0U3RvcmFnZXMgPSBuZXcgV2Vha1NldDxQaWxsb3dmb3J0U3RvcmFnZT4oKTtcblxuZnVuY3Rpb24gZ2V0UGlsbG93Zm9ydCgpOiBQaWxsb3dmb3J0R2xvYmFsIHwgdW5kZWZpbmVkIHtcbiAgcmV0dXJuIChnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH0pLnBpbGxvd2ZvcnQ7XG59XG5cbmZ1bmN0aW9uIGNhbGxIb3N0U3RvcmFnZTxUPihcbiAgc3RvcmFnZTogUGlsbG93Zm9ydFN0b3JhZ2UsXG4gIGZuOiAoKSA9PiBQcm9taXNlPFQ+LFxuKTogUHJvbWlzZTxUPiB7XG4gIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBQcm9taXNlLnJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gIH1cbiAgcmV0dXJuIG5ldyBQcm9taXNlPFQ+KChyZXNvbHZlLCByZWplY3QpID0+IHtcbiAgICBsZXQgc2V0dGxlZCA9IGZhbHNlO1xuICAgIGNvbnN0IHRpbWVyID0gc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICBpZiAoc2V0dGxlZCkgcmV0dXJuO1xuICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICB0aW1lZE91dFN0b3JhZ2VzLmFkZChzdG9yYWdlKTtcbiAgICAgIGNvbnNvbGUud2FybihcbiAgICAgICAgJ1t3ZWIta2l0XSBob3N0IHN0b3JhZ2UgdGltZWQgb3V0OyBmYWxsaW5nIGJhY2sgdG8gbG9jYWxTdG9yYWdlIGZvciB0aGlzIHNlc3Npb24uJyxcbiAgICAgICk7XG4gICAgICByZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICAgIH0sIEhPU1RfU1RPUkFHRV9USU1FT1VUX01TKTtcblxuICAgIFByb21pc2UucmVzb2x2ZSgpXG4gICAgICAudGhlbihmbilcbiAgICAgIC50aGVuKFxuICAgICAgICAodmFsdWUpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZXNvbHZlKHZhbHVlKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICAgIChlcnIpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZWplY3QoZXJyKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICApO1xuICB9KTtcbn1cblxuZnVuY3Rpb24gcmVhZExvY2FsU3RvcmFnZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogVCB7XG4gIHRyeSB7XG4gICAgY29uc3QgcmF3ID0gZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LmdldEl0ZW0oa2V5KTtcbiAgICBpZiAocmF3ID09PSBudWxsIHx8IHJhdyA9PT0gdW5kZWZpbmVkKSByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICAgIHJldHVybiBKU09OLnBhcnNlKHJhdykgYXMgVDtcbiAgfSBjYXRjaCB7XG4gICAgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgfVxufVxuXG5mdW5jdGlvbiB3cml0ZUxvY2FsU3RvcmFnZShrZXk6IHN0cmluZywgdmFsdWU6IHVua25vd24pOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICBpZiAodmFsdWUgPT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgY29uc3Qgc2VyaWFsaXplZCA9IEpTT04uc3RyaW5naWZ5KHZhbHVlKTtcbiAgICBpZiAoc2VyaWFsaXplZCAhPT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uc2V0SXRlbShrZXksIHNlcmlhbGl6ZWQpO1xuICAgIH1cbiAgfSBjYXRjaCB7XG4gICAgLy8gT3BhcXVlIGJsb2I6IGlmcmFtZXMgYW5kIHF1b3RhIGVycm9ycyB0aHJvdzsgaWdub3JlIHNhZmVseS5cbiAgfVxufVxuXG4vKipcbiAqIFJlYWRzIHBlcnNpc3RlZCBKU09OIGZvciBga2V5YCwgZmFsbGluZyBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgIGFuZCB0aGVuXG4gKiBgZGVmYXVsdFZhbHVlYCB3aGVuIG1pc3Npbmcgb3IgdW5yZWFkYWJsZS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGxvYWRTdGF0ZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5nZXQpIHtcbiAgICB0cnkge1xuICAgICAgY29uc3QgdmFsdWUgPSBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT5cbiAgICAgICAgc3RvcmFnZS5nZXQ8VD4oa2V5LCBkZWZhdWx0VmFsdWUpLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB2YWx1ZSA9PT0gbnVsbCB8fCB2YWx1ZSA9PT0gdW5kZWZpbmVkID8gZGVmYXVsdFZhbHVlIDogdmFsdWU7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICByZXR1cm4gcmVhZExvY2FsU3RvcmFnZShrZXksIGRlZmF1bHRWYWx1ZSk7XG59XG5cbi8qKlxuICogUGVyc2lzdHMgSlNPTi1zZXJpYWxpemFibGUgYHZhbHVlYCB1bmRlciBga2V5YCB2aWEgcGxhdGZvcm0gc3RvcmFnZSwgZmFsbGluZ1xuICogYmFjayB0byBgbG9jYWxTdG9yYWdlYC4gTmV2ZXIgdGhyb3dzIG9uIHN0b3JhZ2UgdW5hdmFpbGFiaWxpdHkuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBzYXZlU3RhdGU8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5zZXQpIHtcbiAgICB0cnkge1xuICAgICAgcmV0dXJuIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLnNldChrZXksIHZhbHVlKSk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB3cml0ZUxvY2FsU3RvcmFnZShrZXksIHZhbHVlKTtcbiAgcmV0dXJuIHZhbHVlO1xufVxuXG4vKiogRGVsZXRlcyBga2V5YCBmcm9tIHBsYXRmb3JtIHN0b3JhZ2UgKG9yIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrKS4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBkZWxldGVTdGF0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZGVsZXRlKSB7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLmRlbGV0ZShrZXkpKTtcbiAgICAgIHJldHVybjtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHRyeSB7XG4gICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGluIG9wYXF1ZSBpZnJhbWVzLlxuICB9XG59XG5cbmZ1bmN0aW9uIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IHZvaWQge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgd3JpdGVMb2NhbFN0b3JhZ2Uob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGZvciAoY29uc3QgW2ssIHZdIG9mIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pKSB7XG4gICAgICBpZiAodiAhPT0gdW5kZWZpbmVkKSB3cml0ZUxvY2FsU3RvcmFnZShrLCB2KTtcbiAgICB9XG4gIH1cbn1cblxuYXN5bmMgZnVuY3Rpb24gcGVyc2lzdEF1dG9TYXZlUmVzdWx0KFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiBQcm9taXNlPHZvaWQ+IHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIGF3YWl0IHNhdmVTdGF0ZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KVxuICAgICAgICAuZmlsdGVyKChbLCB2XSkgPT4gdiAhPT0gdW5kZWZpbmVkKVxuICAgICAgICAubWFwKChbaywgdl0pID0+IHNhdmVTdGF0ZShrLCB2KSksXG4gICAgKTtcbiAgfVxufVxuXG4vKipcbiAqIFJlZ2lzdGVycyBhbiBhdXRvLXNhdmUgY2FsbGJhY2sgdXNpbmcgYHBpbGxvd2ZvcnQuc3RvcmFnZS5vbkF1dG9TYXZlYCB3aGVuXG4gKiBhdmFpbGFibGUsIG9yIGZhbGxzIGJhY2sgdG8gYHZpc2liaWxpdHljaGFuZ2VgLCBgcGFnZWhpZGVgLCBhbmQgYSBwZXJpb2RpY1xuICogdGltZXIgd3JpdGluZyB0aHJvdWdoIGBzYXZlU3RhdGVgLiBSZXR1cm5zIGB1bnN1YnNjcmliZSgpYC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHJlZ2lzdGVyQXV0b1NhdmUoXG4gIGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMgPSB7fSxcbik6ICgpID0+IHZvaWQge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8ub25BdXRvU2F2ZSAmJiAhdGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gc3RvcmFnZS5vbkF1dG9TYXZlKGFzeW5jIChyZWFzb24pID0+IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICAgICAgcmV0dXJuIHVuZGVmaW5lZDtcbiAgICAgIH1cbiAgICAgIC8vIE1pcnJvciB0byBsb2NhbFN0b3JhZ2UgKGNhdWdodCBuby1vcCBpbiByZWFsIFBpbGxvd2ZvcnQgZ2FtZSBpZnJhbWVzKVxuICAgICAgLy8gc28gaG9zdGxlc3MgaWZyYW1lcyBzdGlsbCBwZXJzaXN0IGlmIG5vIGVhcmxpZXIgcmVhZCB0aW1lZCBvdXQsIHdoaWxlXG4gICAgICAvLyByZXR1cm5pbmcgYGRhdGFgIHByZXNlcnZlcyBzdG9yYWdlLmpzJ3Mgc2V0QmF0Y2ggKyBmbHVzaEltbWVkaWF0ZS5cbiAgICAgIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoZGF0YSwgb3B0aW9ucyk7XG4gICAgICByZXR1cm4gZGF0YTtcbiAgICB9LCBvcHRpb25zKTtcbiAgfVxuXG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBjb25zdCBydW4gPSBhc3luYyAocmVhc29uOiBzdHJpbmcpID0+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICB0cnkge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgfSBjYXRjaCAoZXJyb3IpIHtcbiAgICAgIGNvbnNvbGUuZXJyb3IoJ1t3ZWIta2l0XSBhdXRvLXNhdmU6JywgZXJyb3IpO1xuICAgIH1cbiAgfTtcblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3QgbGlzdGVuZXJPcHRzID0ge3NpZ25hbDogYWJvcnQuc2lnbmFsfTtcbiAgY29uc3QgZG9jID0gKGdsb2JhbFRoaXMgYXMge2RvY3VtZW50PzogRG9jdW1lbnR9KS5kb2N1bWVudDtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgZG9jPy5hZGRFdmVudExpc3RlbmVyKFxuICAgICd2aXNpYmlsaXR5Y2hhbmdlJyxcbiAgICAoKSA9PiB7XG4gICAgICBpZiAoZG9jPy52aXNpYmlsaXR5U3RhdGUgPT09ICdoaWRkZW4nKSB2b2lkIHJ1bigndmlzaWJpbGl0eWNoYW5nZScpO1xuICAgIH0sXG4gICAgbGlzdGVuZXJPcHRzLFxuICApO1xuICB3aW4/LmFkZEV2ZW50TGlzdGVuZXIoJ3BhZ2VoaWRlJywgKCkgPT4gdm9pZCBydW4oJ3BhZ2VoaWRlJyksIGxpc3RlbmVyT3B0cyk7XG5cbiAgY29uc3QgcmF3SW50ZXJ2YWwgPSBvcHRpb25zLmludGVydmFsTXMgPz8gMTAwMDA7XG4gIGxldCB0aW1lcjogUmV0dXJuVHlwZTx0eXBlb2Ygc2V0SW50ZXJ2YWw+IHwgbnVsbCA9IG51bGw7XG4gIGlmIChOdW1iZXIuaXNGaW5pdGUocmF3SW50ZXJ2YWwpICYmIHJhd0ludGVydmFsID4gMCkge1xuICAgIGNvbnN0IGNsYW1wZWRNcyA9IE1hdGgubWF4KDEwMDAsIHJhd0ludGVydmFsKTtcbiAgICB0aW1lciA9IHNldEludGVydmFsKCgpID0+IHZvaWQgcnVuKCdpbnRlcnZhbCcpLCBjbGFtcGVkTXMpO1xuICB9XG5cbiAgcmV0dXJuICgpID0+IHtcbiAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgYWJvcnQuYWJvcnQoKTtcbiAgICBpZiAodGltZXIgIT09IG51bGwpIGNsZWFySW50ZXJ2YWwodGltZXIpO1xuICB9O1xufVxuXG4vKipcbiAqIFNob3dzIG9yIHVwZGF0ZXMgdG91Y2ggY29udHJvbHMgb24gcGhvbmVzLCBvciBoaWRlcyB0aGVtIHdoZW4gYG51bGxgLlxuICogU2FmZSBuby1vcCB3aGVuIHRoZSB0b3VjaC1nYW1lcGFkIHNjcmlwdCBpcyBub3QgbG9hZGVkLlxuICovXG5leHBvcnQgZnVuY3Rpb24gc2V0VG91Y2hDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQge1xuICB0cnkge1xuICAgIChcbiAgICAgIGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfVxuICAgICkucGlsbG93Zm9ydD8uZ2FtZXBhZD8uc2V0Q29udHJvbHMoY29udHJvbHMpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaWYgdG91Y2gtZ2FtZXBhZCBob3N0IHNjcmlwdCBpcyB1bmF2YWlsYWJsZS5cbiAgfVxufVxuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBFbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIHBsdW1iaW5nIGZvciBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBIYW5kbGVzIGZpcnN0LWdlc3R1cmUgQXVkaW9Db250ZXh0IHVubG9jaywgaWZyYW1lLXNhZmUgYGZldGNoKHN0cmluZylgIGF1ZGlvXG4gKiBsb2FkaW5nLCBsb29waW5nIEJHTSB3aXRoIGNyb3NzZmFkZS9zdG9wLCByYXRlLWxpbWl0ZWQgb25lLXNob3QgU0ZYLCB2b2x1bWVcbiAqIGJ1c2VzLCBhbmQgb3B0aW9uYWwgbXV0ZSBwZXJzaXN0ZW5jZS4gQ29udGFpbnMgbm8gcHJlc2V0IHNvdW5kczsgZXhwb3Nlc1xuICogYGNvbnRleHRgIGFuZCBgc2Z4R2FpbmAvYGJnbUdhaW5gIHNvIGdhbWVzIHdpdGggY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMgY2FuXG4gKiBjb25uZWN0IGludG8gdGhlIHNhbWUgdW5sb2NrZWQsIG11dGUtYXdhcmUgYnVzLlxuICovXG5cbmltcG9ydCB7bG9hZFN0YXRlLCBzYXZlU3RhdGV9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuXG4vKiogT3B0aW9ucyBmb3IgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9PcHRpb25zIHtcbiAgLyoqIEluaXRpYWwgQkdNIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjUuICovXG4gIGJnbVZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgU0ZYIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjguICovXG4gIHNmeFZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgbXV0ZSBzdGF0ZSAob3ZlcnJpZGRlbiBpZiBgbXV0ZVN0b3JhZ2VLZXlgIGhhcyBhIHNhdmVkIHZhbHVlKS4gKi9cbiAgbXV0ZWQ/OiBib29sZWFuO1xuICAvKiogV2hlbiBzZXQsIGxvYWRzIGFuZCBwZXJzaXN0cyB0aGUgbXV0ZSBib29sZWFuIHVuZGVyIHRoaXMgc3RvcmFnZSBrZXkuICovXG4gIG11dGVTdG9yYWdlS2V5Pzogc3RyaW5nO1xuICAvKiogRGVmYXVsdCBtaW5pbXVtIG1zIGJldHdlZW4gaWRlbnRpY2FsIFNGWCBwbGF5cy4gRGVmYXVsdCA0MC4gKi9cbiAgZGVmYXVsdFNmeE1pbkdhcE1zPzogbnVtYmVyO1xuICAvKiogVGVzdCBob29rIGZvciBzdXBwbHlpbmcgYSBmYWtlIEF1ZGlvQ29udGV4dC4gKi9cbiAgY3JlYXRlQ29udGV4dD86ICgpID0+IEF1ZGlvQ29udGV4dDtcbiAgLyoqIFRlc3QgaG9vayBmb3IgdGhlIG1vbm90b25pYyBjbG9jayAobXMpLiBEZWZhdWx0cyB0byBgcGVyZm9ybWFuY2Uubm93YC4gKi9cbiAgbm93PzogKCkgPT4gbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheUJnbSgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBCZ21QbGF5T3B0aW9ucyB7XG4gIGxvb3A/OiBib29sZWFuO1xuICAvKiogUGVyLXRyYWNrIGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogT3B0aW9uYWwgZmFkZS1pbi9vdXQgZHVyYXRpb24gaW4gbXMuIERlZmF1bHQgMC4gKi9cbiAgZmFkZU1zPzogbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheVNmeCgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBTZnhQbGF5T3B0aW9ucyB7XG4gIC8qKiBQZXItcGxheSBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEJhc2UgcGxheWJhY2sgcmF0ZS4gRGVmYXVsdCAxLiAqL1xuICByYXRlPzogbnVtYmVyO1xuICAvKiogUmFuZG9tIFx1MDBCMSBwbGF5YmFjayByYXRlIHNwcmVhZCAoZS5nLiAwLjA4IFx1MjE5MiBbcmF0ZS0wLjA4LCByYXRlKzAuMDhdKS4gKi9cbiAgaml0dGVyPzogbnVtYmVyO1xuICAvKiogTWluaW11bSBtcyBiZXR3ZWVuIHBsYXlzIG9mIHRoZSBzYW1lIGtleS4gRGVmYXVsdHMgdG8gYGRlZmF1bHRTZnhNaW5HYXBNc2AuICovXG4gIG1pbkdhcE1zPzogbnVtYmVyO1xufVxuXG4vKiogSGFuZGxlIHJldHVybmVkIGJ5IGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvTWFuYWdlciB7XG4gIC8qKiBVbmxvY2tlZCBBdWRpb0NvbnRleHQgKG51bGwgYmVmb3JlIGZpcnN0IHVubG9jayBvciB3aGVuIHVuc3VwcG9ydGVkKS4gKi9cbiAgcmVhZG9ubHkgY29udGV4dDogQXVkaW9Db250ZXh0IHwgbnVsbDtcbiAgLyoqIEJHTSBnYWluIGJ1cyBmb3IgY3VzdG9tIHJvdXRpbmcuICovXG4gIHJlYWRvbmx5IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIFNGWCBnYWluIGJ1cyBmb3IgY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMuICovXG4gIHJlYWRvbmx5IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIExhemlseSBjcmVhdGVzIGFuZCByZXN1bWVzIHRoZSBBdWRpb0NvbnRleHQ7IHNhZmUgdG8gY2FsbCByZXBlYXRlZGx5LiAqL1xuICB1bmxvY2soKTogUHJvbWlzZTx2b2lkPjtcbiAgLyoqIFByZWxvYWRzIG5hbWVkIGF1ZGlvIFVSTHMgaW4gcGFyYWxsZWw7IG5ldmVyIHJlamVjdHMgb24gbWlzc2luZyBmaWxlcy4gKi9cbiAgbG9hZChcbiAgICB0cmFja3M6IFJlY29yZDxzdHJpbmcsIHN0cmluZyB8IFVSTD4sXG4gICk6IFByb21pc2U8e2xvYWRlZDogc3RyaW5nW107IGZhaWxlZDogc3RyaW5nW119PjtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgbG9vcGluZyBCR00uICovXG4gIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IEJnbVBsYXlPcHRpb25zKTogdm9pZDtcbiAgLyoqIFN0b3BzIGFjdGl2ZSBCR00gKHdpdGggb3B0aW9uYWwgZmFkZS1vdXQgaW4gbXMpLiAqL1xuICBzdG9wQmdtKGZhZGVNcz86IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGEgb25lLXNob3QgU0ZYLiAqL1xuICBwbGF5U2Z4KGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBTZnhQbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIHNldE11dGVkKG11dGVkOiBib29sZWFuKTogdm9pZDtcbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuO1xuICBpc011dGVkKCk6IGJvb2xlYW47XG4gIHNldEJnbVZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIHNldFNmeFZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhdWRpbywgcmVtb3ZlcyBnZXN0dXJlIGxpc3RlbmVycywgYW5kIGNsb3NlcyB0aGUgQXVkaW9Db250ZXh0LiAqL1xuICBkaXNwb3NlKCk6IHZvaWQ7XG59XG5cbmZ1bmN0aW9uIGNsYW1wMDEodjogbnVtYmVyKTogbnVtYmVyIHtcbiAgcmV0dXJuIE51bWJlci5pc0Zpbml0ZSh2KSA/IE1hdGgubWluKDEsIE1hdGgubWF4KDAsIHYpKSA6IDA7XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHJlYWRTYXZlZE11dGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPGJvb2xlYW4gfCBudWxsPiB7XG4gIGNvbnN0IHZhbCA9IGF3YWl0IGxvYWRTdGF0ZTxib29sZWFuIHwgbnVsbD4oa2V5LCBudWxsKTtcbiAgcmV0dXJuIHR5cGVvZiB2YWwgPT09ICdib29sZWFuJyA/IHZhbCA6IG51bGw7XG59XG5cbmZ1bmN0aW9uIHdyaXRlU2F2ZWRNdXRlKGtleTogc3RyaW5nLCBtdXRlZDogYm9vbGVhbik6IHZvaWQge1xuICB2b2lkIHNhdmVTdGF0ZShrZXksIG11dGVkKTtcbn1cblxuLyoqIENyZWF0ZXMgYW4gZW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBtYW5hZ2VyIHdpdGggYXV0b21hdGljIGdlc3R1cmUgdW5sb2NrLiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGNyZWF0ZUF1ZGlvKG9wdGlvbnM6IEF1ZGlvT3B0aW9ucyA9IHt9KTogQXVkaW9NYW5hZ2VyIHtcbiAgbGV0IGJnbVZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5iZ21Wb2x1bWUgPz8gMC41KTtcbiAgbGV0IHNmeFZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5zZnhWb2x1bWUgPz8gMC44KTtcbiAgbGV0IG11dGVkID0gQm9vbGVhbihvcHRpb25zLm11dGVkID8/IGZhbHNlKTtcbiAgY29uc3QgbXV0ZVN0b3JhZ2VLZXkgPSBvcHRpb25zLm11dGVTdG9yYWdlS2V5O1xuICBjb25zdCBkZWZhdWx0U2Z4TWluR2FwTXMgPSBNYXRoLm1heCgwLCBvcHRpb25zLmRlZmF1bHRTZnhNaW5HYXBNcyA/PyA0MCk7XG4gIGNvbnN0IG5vdyA9IG9wdGlvbnMubm93ID8/ICgoKSA9PiBwZXJmb3JtYW5jZS5ub3coKSk7XG5cbiAgbGV0IGN0eDogQXVkaW9Db250ZXh0IHwgbnVsbCA9IG51bGw7XG4gIGxldCBtYXN0ZXJHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBsZXQgbXV0ZUV4cGxpY2l0bHlTZXQgPSBmYWxzZTtcblxuICBjb25zdCByYXdCeXRlcyA9IG5ldyBNYXA8c3RyaW5nLCBBcnJheUJ1ZmZlcj4oKTtcbiAgY29uc3QgZGVjb2RlZCA9IG5ldyBNYXA8c3RyaW5nLCBBdWRpb0J1ZmZlcj4oKTtcbiAgY29uc3QgcGVuZGluZ0xvYWRzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8dm9pZD4+KCk7XG4gIGNvbnN0IHJlZ2lzdGVyZWRLZXlzID0gbmV3IFNldDxzdHJpbmc+KCk7XG4gIGNvbnN0IHBlbmRpbmdEZWNvZGVzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPj4oKTtcbiAgY29uc3QgbGFzdFNmeEF0ID0gbmV3IE1hcDxzdHJpbmcsIG51bWJlcj4oKTtcblxuICBsZXQgY3VycmVudEJnbToge1xuICAgIGtleTogc3RyaW5nO1xuICAgIHNvdXJjZTogQXVkaW9CdWZmZXJTb3VyY2VOb2RlO1xuICAgIGdhaW46IEdhaW5Ob2RlO1xuICB9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBwZW5kaW5nQmdtOiB7a2V5OiBzdHJpbmc7IG9wdHM6IEJnbVBsYXlPcHRpb25zfSB8IG51bGwgPSBudWxsO1xuICBsZXQgbG9hZGluZ0JnbUtleTogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HZW5lcmF0aW9uID0gMDtcblxuICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHtcbiAgICB2b2lkIHJlYWRTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXkpLnRoZW4oKHNhdmVkKSA9PiB7XG4gICAgICBpZiAoIWRpc3Bvc2VkICYmICFtdXRlRXhwbGljaXRseVNldCAmJiBzYXZlZCAhPT0gbnVsbCkge1xuICAgICAgICBtdXRlZCA9IHNhdmVkO1xuICAgICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHN5bmNHYWlucygpOiB2b2lkIHtcbiAgICBpZiAobWFzdGVyR2FpbikgbWFzdGVyR2Fpbi5nYWluLnZhbHVlID0gbXV0ZWQgPyAwIDogMTtcbiAgICBpZiAoYmdtR2FpbikgYmdtR2Fpbi5nYWluLnZhbHVlID0gYmdtVm9sdW1lO1xuICAgIGlmIChzZnhHYWluKSBzZnhHYWluLmdhaW4udmFsdWUgPSBzZnhWb2x1bWU7XG4gIH1cblxuICBmdW5jdGlvbiBlbnN1cmVDb250ZXh0KCk6IEF1ZGlvQ29udGV4dCB8IG51bGwge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgaWYgKGN0eCkgcmV0dXJuIGN0eDtcbiAgICBjb25zdCBjdG9yID1cbiAgICAgIG9wdGlvbnMuY3JlYXRlQ29udGV4dCA/P1xuICAgICAgKCgpID0+IHtcbiAgICAgICAgY29uc3QgQXVkaW9DdHggPVxuICAgICAgICAgIGdsb2JhbFRoaXMuQXVkaW9Db250ZXh0ID8/XG4gICAgICAgICAgKGdsb2JhbFRoaXMgYXMge3dlYmtpdEF1ZGlvQ29udGV4dD86IHR5cGVvZiBBdWRpb0NvbnRleHR9KVxuICAgICAgICAgICAgLndlYmtpdEF1ZGlvQ29udGV4dDtcbiAgICAgICAgaWYgKCFBdWRpb0N0eCkgdGhyb3cgbmV3IEVycm9yKCdBdWRpb0NvbnRleHQgdW5hdmFpbGFibGUnKTtcbiAgICAgICAgcmV0dXJuIG5ldyBBdWRpb0N0eCgpO1xuICAgICAgfSk7XG4gICAgdHJ5IHtcbiAgICAgIGN0eCA9IGN0b3IoKTtcbiAgICAgIG1hc3RlckdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBzZnhHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIHNmeEdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIG1hc3RlckdhaW4uY29ubmVjdChjdHguZGVzdGluYXRpb24pO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0gY2F0Y2gge1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIGZldGNoQnl0ZXModXJsOiBzdHJpbmcgfCBVUkwpOiBQcm9taXNlPEFycmF5QnVmZmVyIHwgbnVsbD4ge1xuICAgIHRyeSB7XG4gICAgICAvLyBQbGFpbiBzdHJpbmcgZmV0Y2goKSB3b3JrcyBpbnNpZGUgdGhlIGJsb2I6IHByZXZpZXcgaWZyYW1lIGJyaWRnZS5cbiAgICAgIGNvbnN0IHJlcyA9IGF3YWl0IGZldGNoKFN0cmluZyh1cmwpKTtcbiAgICAgIGlmICghcmVzLm9rKSByZXR1cm4gbnVsbDtcbiAgICAgIHJldHVybiBhd2FpdCByZXMuYXJyYXlCdWZmZXIoKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHJlc29sdmVCdWZmZXIoa2V5T3JVcmw6IHN0cmluZyk6IFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBjb25zdCBjYWNoZWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgaWYgKGNhY2hlZCkgcmV0dXJuIGNhY2hlZDtcbiAgICBjb25zdCBpbmZsaWdodCA9IHBlbmRpbmdEZWNvZGVzLmdldChrZXlPclVybCk7XG4gICAgaWYgKGluZmxpZ2h0KSByZXR1cm4gaW5mbGlnaHQ7XG5cbiAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGNvbnN0IHBlbmRpbmdMb2FkID0gcGVuZGluZ0xvYWRzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmIChwZW5kaW5nTG9hZCkge1xuICAgICAgICAgIGF3YWl0IHBlbmRpbmdMb2FkO1xuICAgICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgYWZ0ZXJMb2FkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmIChhZnRlckxvYWQpIHJldHVybiBhZnRlckxvYWQ7XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICAgIGlmICghYXVkaW9DdHgpIHJldHVybiBudWxsO1xuICAgICAgICBsZXQgYnl0ZXMgPSByYXdCeXRlcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAoIWJ5dGVzKSB7XG4gICAgICAgICAgaWYgKHJlZ2lzdGVyZWRLZXlzLmhhcyhrZXlPclVybCkpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGZldGNoZWQgPSBhd2FpdCBmZXRjaEJ5dGVzKGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoIWZldGNoZWQgfHwgZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGJ5dGVzID0gZmV0Y2hlZDtcbiAgICAgICAgfVxuICAgICAgICAvLyBTbGljZSBzbyBkZWNvZGVBdWRpb0RhdGEgZGV0YWNoaW5nIHRoZSBidWZmZXIgZG9lcyBub3QgY29ycnVwdCBjYWNoZS5cbiAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgYXVkaW9DdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgZGVjb2RlZC5zZXQoa2V5T3JVcmwsIGJ1Zik7XG4gICAgICAgIHJldHVybiBidWY7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgICB9IGZpbmFsbHkge1xuICAgICAgICBwZW5kaW5nRGVjb2Rlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgfVxuICAgIH0pKCk7XG4gICAgcGVuZGluZ0RlY29kZXMuc2V0KGtleU9yVXJsLCB0YXNrKTtcbiAgICByZXR1cm4gdGFzaztcbiAgfVxuXG4gIGZ1bmN0aW9uIHN0b3BCZ20oZmFkZU1zID0gMCk6IHZvaWQge1xuICAgIGJnbUdlbmVyYXRpb24rKztcbiAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICBpZiAoIWN1cnJlbnRCZ20pIHJldHVybjtcbiAgICBjb25zdCBhY3RpdmUgPSBjdXJyZW50QmdtO1xuICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgIHRyeSB7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBjdHggJiYgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmNhbmNlbFNjaGVkdWxlZFZhbHVlcz8uKHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oYWN0aXZlLmdhaW4uZ2Fpbi52YWx1ZSwgdCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AodCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKCk7XG4gICAgICB9XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBTb3VyY2UgbWF5IGFscmVhZHkgaGF2ZSBlbmRlZC5cbiAgICB9XG4gIH1cblxuICBmdW5jdGlvbiBzdGFydEJnbU5vdyhrZXk6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMsIGdlbjogbnVtYmVyKTogdm9pZCB7XG4gICAgbG9hZGluZ0JnbUtleSA9IGtleTtcbiAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5KS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgIGlmIChnZW4gPT09IGJnbUdlbmVyYXRpb24gJiYgbG9hZGluZ0JnbUtleSA9PT0ga2V5KSB7XG4gICAgICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgICAgfVxuICAgICAgaWYgKGRpc3Bvc2VkIHx8IGdlbiAhPT0gYmdtR2VuZXJhdGlvbiB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIWJnbUdhaW4pIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKGN0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgICAgcGVuZGluZ0JnbSA9IHtrZXksIG9wdHN9O1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGNvbnN0IHRhcmdldFZvbCA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgc291cmNlLmxvb3AgPSBvcHRzLmxvb3AgPz8gdHJ1ZTtcbiAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgZ2Fpbi5jb25uZWN0KGJnbUdhaW4pO1xuICAgICAgY29uc3QgZmFkZU1zID0gTWF0aC5tYXgoMCwgb3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oMCwgdCk7XG4gICAgICAgIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSh0YXJnZXRWb2wsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IHRhcmdldFZvbDtcbiAgICAgIH1cbiAgICAgIHNvdXJjZS5vbmVuZGVkID0gKCkgPT4ge1xuICAgICAgICBpZiAoY3VycmVudEJnbT8uc291cmNlID09PSBzb3VyY2UpIHtcbiAgICAgICAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICAgICAgfVxuICAgICAgfTtcbiAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgY3VycmVudEJnbSA9IHtrZXksIHNvdXJjZSwgZ2Fpbn07XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zID0ge30pOiB2b2lkIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBpZiAoY3VycmVudEJnbT8ua2V5ID09PSBrZXlPclVybCB8fCBsb2FkaW5nQmdtS2V5ID09PSBrZXlPclVybCkgcmV0dXJuO1xuICAgIHN0b3BCZ20ob3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgY29uc3QgZ2VuID0gKytiZ21HZW5lcmF0aW9uO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICBwZW5kaW5nQmdtID0ge2tleToga2V5T3JVcmwsIG9wdHN9O1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBzdGFydEJnbU5vdyhrZXlPclVybCwgb3B0cywgZ2VuKTtcbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm47XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgdHJ5IHtcbiAgICAgICAgYXdhaXQgYXVkaW9DdHgucmVzdW1lKCk7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgIH1cbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdydW5uaW5nJykge1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGlmIChwZW5kaW5nQmdtICYmICFkaXNwb3NlZCkge1xuICAgICAgICBjb25zdCB7a2V5LCBvcHRzfSA9IHBlbmRpbmdCZ207XG4gICAgICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgICAgICBzdGFydEJnbU5vdyhrZXksIG9wdHMsIGJnbUdlbmVyYXRpb24pO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBpZiAod2luPy5hZGRFdmVudExpc3RlbmVyKSB7XG4gICAgY29uc3Qgb25HZXN0dXJlID0gKCkgPT4ge1xuICAgICAgdm9pZCB1bmxvY2soKTtcbiAgICB9O1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICB9XG5cbiAgcmV0dXJuIHtcbiAgICBnZXQgY29udGV4dCgpIHtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSxcbiAgICBnZXQgYmdtR2FpbigpIHtcbiAgICAgIHJldHVybiBiZ21HYWluO1xuICAgIH0sXG4gICAgZ2V0IHNmeEdhaW4oKSB7XG4gICAgICByZXR1cm4gc2Z4R2FpbjtcbiAgICB9LFxuICAgIHVubG9jayxcbiAgICBhc3luYyBsb2FkKHRyYWNrcykge1xuICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4ge2xvYWRlZDogW10sIGZhaWxlZDogT2JqZWN0LmtleXModHJhY2tzKX07XG4gICAgICBjb25zdCBsb2FkZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBjb25zdCBmYWlsZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgICAgT2JqZWN0LmVudHJpZXModHJhY2tzKS5tYXAoKFtrZXksIHVybF0pID0+IHtcbiAgICAgICAgICByZWdpc3RlcmVkS2V5cy5hZGQoa2V5KTtcbiAgICAgICAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgICAgICAgIGNvbnN0IGJ5dGVzID0gYXdhaXQgZmV0Y2hCeXRlcyh1cmwpO1xuICAgICAgICAgICAgaWYgKCFieXRlcyB8fCBkaXNwb3NlZCkge1xuICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBpZiAoY3R4KSB7XG4gICAgICAgICAgICAgIHRyeSB7XG4gICAgICAgICAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgY3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgICAgICAgICAgaWYgKGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICBkZWNvZGVkLnNldChrZXksIGJ1Zik7XG4gICAgICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH0gY2F0Y2gge1xuICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICByYXdCeXRlcy5zZXQoa2V5LCBieXRlcyk7XG4gICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgIH0pKCk7XG4gICAgICAgICAgY29uc3QgdHJhY2tlZCA9IHRhc2suZmluYWxseSgoKSA9PiB7XG4gICAgICAgICAgICBpZiAocGVuZGluZ0xvYWRzLmdldChrZXkpID09PSB0cmFja2VkKSB7XG4gICAgICAgICAgICAgIHBlbmRpbmdMb2Fkcy5kZWxldGUoa2V5KTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9KTtcbiAgICAgICAgICBwZW5kaW5nTG9hZHMuc2V0KGtleSwgdHJhY2tlZCk7XG4gICAgICAgICAgcmV0dXJuIHRyYWNrZWQ7XG4gICAgICAgIH0pLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB7bG9hZGVkLCBmYWlsZWR9O1xuICAgIH0sXG4gICAgcGxheUJnbSxcbiAgICBzdG9wQmdtLFxuICAgIHBsYXlTZngoa2V5T3JVcmwsIG9wdHMgPSB7fSkge1xuICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkKSByZXR1cm47XG4gICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnIHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICBjb25zdCBtaW5HYXAgPSBvcHRzLm1pbkdhcE1zID8/IGRlZmF1bHRTZnhNaW5HYXBNcztcbiAgICAgIGNvbnN0IHQgPSBub3coKTtcbiAgICAgIGNvbnN0IHByZXYgPSBsYXN0U2Z4QXQuZ2V0KGtleU9yVXJsKTtcbiAgICAgIGlmIChtaW5HYXAgPiAwICYmIHByZXYgIT09IHVuZGVmaW5lZCAmJiB0IC0gcHJldiA8IG1pbkdhcCkgcmV0dXJuO1xuICAgICAgbGFzdFNmeEF0LnNldChrZXlPclVybCwgdCk7XG5cbiAgICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXlPclVybCkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgICAgY29uc3QgYmFzZVJhdGUgPSBvcHRzLnJhdGUgPz8gMTtcbiAgICAgICAgY29uc3Qgaml0dGVyID0gb3B0cy5qaXR0ZXIgPz8gMDtcbiAgICAgICAgaWYgKHNvdXJjZS5wbGF5YmFja1JhdGUpIHtcbiAgICAgICAgICBzb3VyY2UucGxheWJhY2tSYXRlLnZhbHVlID1cbiAgICAgICAgICAgIGppdHRlciA+IDBcbiAgICAgICAgICAgICAgPyBNYXRoLm1heCgwLjI1LCBiYXNlUmF0ZSArIChNYXRoLnJhbmRvbSgpICogMiAtIDEpICogaml0dGVyKVxuICAgICAgICAgICAgICA6IGJhc2VSYXRlO1xuICAgICAgICB9XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgICBnYWluLmNvbm5lY3Qoc2Z4R2Fpbik7XG4gICAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgfSk7XG4gICAgfSxcbiAgICBzZXRNdXRlZChuZXh0KSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9IEJvb2xlYW4obmV4dCk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICB9LFxuICAgIHRvZ2dsZU11dGUoKSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9ICFtdXRlZDtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgICAgcmV0dXJuIG11dGVkO1xuICAgIH0sXG4gICAgaXNNdXRlZDogKCkgPT4gbXV0ZWQsXG4gICAgc2V0QmdtVm9sdW1lKHZvbHVtZSkge1xuICAgICAgYmdtVm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBzZXRTZnhWb2x1bWUodm9sdW1lKSB7XG4gICAgICBzZnhWb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIGRpc3Bvc2UoKSB7XG4gICAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgICBzdG9wQmdtKCk7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgY29uc3QgdG9DbG9zZSA9IGN0eDtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICBtYXN0ZXJHYWluID0gbnVsbDtcbiAgICAgIGJnbUdhaW4gPSBudWxsO1xuICAgICAgc2Z4R2FpbiA9IG51bGw7XG4gICAgICB2b2lkIHRvQ2xvc2U/LmNsb3NlPy4oKS5jYXRjaCgoKSA9PiB7fSk7XG4gICAgfSxcbiAgfTtcbn1cbiIsICJpbXBvcnQgeyBjcmVhdGVBdWRpbywgdHlwZSBBdWRpb01hbmFnZXIgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvJztcblxuZXhwb3J0IHR5cGUgU2Z4S2V5ID1cbiAgfCAnY2xpY2snXG4gIHwgJ3RyYWRlX2NoaW1lJ1xuICB8ICdnYXRlX2h1bSdcbiAgfCAnZGVsaXZlcidcbiAgfCAnZ29sZF9wdWxzZSdcbiAgfCAncG9wJ1xuICB8ICdlcnJvcidcbiAgfCAnaW52YXNpb25fYWxhcm0nO1xuXG5jbGFzcyBMYWJBdWRpb0NvbnRyb2xsZXIge1xuICBwcml2YXRlIGF1ZGlvOiBBdWRpb01hbmFnZXI7XG4gIHByaXZhdGUgbG9hZGVkID0gZmFsc2U7XG4gIHByaXZhdGUgYmdtU3RhcnRlZCA9IGZhbHNlO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHRoaXMuYXVkaW8gPSBjcmVhdGVBdWRpbyh7XG4gICAgICBiZ21Wb2x1bWU6IDAuMzQsXG4gICAgICBzZnhWb2x1bWU6IDAuNzIsXG4gICAgICBtdXRlU3RvcmFnZUtleTogJ2ltbXVuZV9kb2pvX211dGVkJyxcbiAgICAgIGRlZmF1bHRTZnhNaW5HYXBNczogNDUsXG4gICAgfSk7XG4gIH1cblxuICBhc3luYyBpbml0KCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmICh0aGlzLmxvYWRlZCkgcmV0dXJuO1xuICAgIHRoaXMubG9hZGVkID0gdHJ1ZTtcbiAgICBhd2FpdCB0aGlzLmF1ZGlvLmxvYWQoe1xuICAgICAgYmdtOiAnYXNzZXRzL2F1ZGlvL2xhYl9iZ20ubXAzJyxcbiAgICAgIGNsaWNrOiAnYXNzZXRzL2F1ZGlvL2NsaWNrLndhdicsXG4gICAgICB0cmFkZV9jaGltZTogJ2Fzc2V0cy9hdWRpby90cmFkZV9jaGltZS53YXYnLFxuICAgICAgZ2F0ZV9odW06ICdhc3NldHMvYXVkaW8vZ2F0ZV9odW0ud2F2JyxcbiAgICAgIGRlbGl2ZXI6ICdhc3NldHMvYXVkaW8vZGVsaXZlci53YXYnLFxuICAgICAgZ29sZF9wdWxzZTogJ2Fzc2V0cy9hdWRpby9nb2xkX3B1bHNlLndhdicsXG4gICAgICBwb3A6ICdhc3NldHMvYXVkaW8vcG9wLndhdicsXG4gICAgICBlcnJvcjogJ2Fzc2V0cy9hdWRpby9lcnJvci53YXYnLFxuICAgICAgaW52YXNpb25fYWxhcm06ICdhc3NldHMvYXVkaW8vaW52YXNpb25fYWxhcm0ud2F2JyxcbiAgICB9KTtcbiAgfVxuXG4gIHVubG9ja0FuZFN0YXJ0QmdtKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8udW5sb2NrKCk7XG4gICAgaWYgKCF0aGlzLmJnbVN0YXJ0ZWQpIHtcbiAgICAgIHRoaXMuYmdtU3RhcnRlZCA9IHRydWU7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlCZ20oJ2JnbScsIHsgbG9vcDogdHJ1ZSwgdm9sdW1lOiAwLjM0LCBmYWRlTXM6IDQwMCB9KTtcbiAgICB9XG4gIH1cblxuICBwbGF5U2Z4KGtleTogU2Z4S2V5LCBvcHRzPzogeyB2b2x1bWU/OiBudW1iZXI7IGppdHRlcj86IG51bWJlciB9KTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby51bmxvY2soKTtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTZngoa2V5LCB7XG4gICAgICB2b2x1bWU6IG9wdHM/LnZvbHVtZSA/PyAwLjg1LFxuICAgICAgaml0dGVyOiBvcHRzPy5qaXR0ZXIgPz8gMC4wNCxcbiAgICB9KTtcbiAgfVxuXG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbiB7XG4gICAgdGhpcy5hdWRpby51bmxvY2soKTtcbiAgICB0aGlzLmF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgICByZXR1cm4gdGhpcy5hdWRpby5pc011dGVkKCk7XG4gIH1cblxuICBpc011dGVkKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiB0aGlzLmF1ZGlvLmlzTXV0ZWQoKTtcbiAgfVxufVxuXG5leHBvcnQgY29uc3QgbGFiQXVkaW8gPSBuZXcgTGFiQXVkaW9Db250cm9sbGVyKCk7XG4iLCAiaW1wb3J0IHtcbiAgQU5USUdFTl9TSEFQRVMsXG4gIFZBQ0NJTkVfUExBVEZPUk1TLFxuICBnZXRQbGF0Zm9ybUJ5SWQsXG4gIHJlbmRlckFudGlnZW5TdmcsXG59IGZyb20gJy4uL2RhdGEvcGxhdGZvcm1zJztcbmltcG9ydCB7IGxhYkF1ZGlvIH0gZnJvbSAnLi4vYXVkaW8vbGFiQXVkaW8nO1xuaW1wb3J0IHR5cGUgeyBBbnRpZ2VuU2hhcGUsIEdhbWVTdGF0ZVNuYXBzaG90LCBWYWNjaW5lUGxhdGZvcm1JZCB9IGZyb20gJy4uL3R5cGVzJztcblxuZXhwb3J0IGludGVyZmFjZSBIdWRDYWxsYmFja3Mge1xuICBvblN0YXJ0OiAoKSA9PiB2b2lkO1xuICBvblNlbGVjdFBsYXRmb3JtOiAoaWQ6IFZhY2NpbmVQbGF0Zm9ybUlkKSA9PiB2b2lkO1xuICBvbkxhdW5jaFBheWxvYWQ6ICgpID0+IHZvaWQ7XG4gIG9uVmF1bHRHdWVzczogKHNoYXBlOiBBbnRpZ2VuU2hhcGUpID0+IGJvb2xlYW47XG4gIG9uTmV4dFBsYXRmb3JtOiAoKSA9PiB2b2lkO1xufVxuXG5leHBvcnQgY2xhc3MgSHVkQ29udHJvbGxlciB7XG4gIHByaXZhdGUgY2FsbGJhY2tzOiBIdWRDYWxsYmFja3M7XG4gIHByaXZhdGUgaXNUb3VjaCA9IGZhbHNlO1xuXG4gIHByaXZhdGUgdGl0bGVPdmVybGF5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RpdGxlLW92ZXJsYXknKSBhcyBIVE1MRGl2RWxlbWVudDtcbiAgcHJpdmF0ZSBtaXhlck92ZXJsYXkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbWl4ZXItb3ZlcmxheScpIGFzIEhUTUxEaXZFbGVtZW50O1xuICBwcml2YXRlIHZhdWx0T3ZlcmxheSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd2YXVsdC1vdmVybGF5JykgYXMgSFRNTERpdkVsZW1lbnQ7XG4gIHByaXZhdGUgc3VtbWFyeU92ZXJsYXkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3VtbWFyeS1vdmVybGF5JykgYXMgSFRNTERpdkVsZW1lbnQ7XG4gIHByaXZhdGUgaHVkVG9wID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC10b3AnKSBhcyBIVE1MRGl2RWxlbWVudDtcbiAgcHJpdmF0ZSBvYmplY3RpdmVCYXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnb2JqZWN0aXZlLWJhcicpIGFzIEhUTUxEaXZFbGVtZW50O1xuICBwcml2YXRlIGludmFzaW9uQmFubmVyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2ludmFzaW9uLWJhbm5lcicpIGFzIEhUTUxEaXZFbGVtZW50O1xuICBwcml2YXRlIGdvbGRGbGFzaCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdnb2xkLWZsYXNoJykgYXMgSFRNTERpdkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBodWRQaGFzZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtcGhhc2UnKSBhcyBIVE1MRGl2RWxlbWVudDtcbiAgcHJpdmF0ZSBodWRQbGF0Zm9ybSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtcGxhdGZvcm0nKSBhcyBIVE1MRGl2RWxlbWVudDtcbiAgcHJpdmF0ZSBodWRTcGVlZCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtc3BlZWQnKSBhcyBIVE1MRGl2RWxlbWVudDtcbiAgcHJpdmF0ZSBodWRCYWRnZXMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWJhZGdlcycpIGFzIEhUTUxEaXZFbGVtZW50O1xuICBwcml2YXRlIGJ0bk11dGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLW11dGUnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcblxuICBwcml2YXRlIG9ialRhZyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdvYmotdGFnJykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgb2JqVGV4dCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdvYmotdGV4dCcpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGludmFzaW9uQ2xvY2sgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaW52YXNpb24tY2xvY2snKSBhcyBIVE1MRGl2RWxlbWVudDtcblxuICBwcml2YXRlIGJsdWVwcmludEdyaWQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYmx1ZXByaW50LWdyaWQnKSBhcyBIVE1MRGl2RWxlbWVudDtcbiAgcHJpdmF0ZSBtaXhlckNvbnRyb2xIaW50ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21peGVyLWNvbnRyb2wtaGludCcpIGFzIEhUTUxEaXZFbGVtZW50O1xuICBwcml2YXRlIHZhdWx0VGFyZ2V0U3ZnID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3ZhdWx0LXRhcmdldC1zdmcnKSBhcyBIVE1MRGl2RWxlbWVudDtcbiAgcHJpdmF0ZSB2YXVsdFRhcmdldExhYmVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3ZhdWx0LXRhcmdldC1sYWJlbCcpIGFzIEhUTUxEaXZFbGVtZW50O1xuICBwcml2YXRlIHZhdWx0Q2hvaWNlcyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd2YXVsdC1jaG9pY2VzJykgYXMgSFRNTERpdkVsZW1lbnQ7XG4gIHByaXZhdGUgdmF1bHRGZWVkYmFjayA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd2YXVsdC1mZWVkYmFjaycpIGFzIEhUTUxEaXZFbGVtZW50O1xuXG4gIHByaXZhdGUgc3VtbWFyeUhlYWRsaW5lID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N1bW1hcnktaGVhZGxpbmUnKSBhcyBIVE1MSGVhZGluZ0VsZW1lbnQ7XG4gIHByaXZhdGUgc3VtbWFyeVRyYWluZWRUaW1lID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N1bW1hcnktdHJhaW5lZC10aW1lJykgYXMgSFRNTERpdkVsZW1lbnQ7XG4gIHByaXZhdGUgc3VtbWFyeVN0YXRzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N1bW1hcnktc3RhdHMnKSBhcyBIVE1MUGFyYWdyYXBoRWxlbWVudDtcblxuICBwcml2YXRlIGJ0blN0YXJ0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1zdGFydCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGJ0bkxhdW5jaCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tbGF1bmNoJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuTmV4dFBsYXRmb3JtID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1uZXh0LXBsYXRmb3JtJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBsYXN0UGhhc2UgPSAnJztcbiAgcHJpdmF0ZSBsYXN0UGxhdGZvcm06IFZhY2NpbmVQbGF0Zm9ybUlkID0gJ21ybmEnO1xuICBwcml2YXRlIGxhc3RDb21wbGV0ZWRDb3VudCA9IC0xO1xuXG4gIGNvbnN0cnVjdG9yKGNhbGxiYWNrczogSHVkQ2FsbGJhY2tzKSB7XG4gICAgdGhpcy5jYWxsYmFja3MgPSBjYWxsYmFja3M7XG4gICAgdGhpcy5pc1RvdWNoID1cbiAgICAgIHdpbmRvdy5tYXRjaE1lZGlhPy4oJyhwb2ludGVyOiBjb2Fyc2UpJykubWF0Y2hlcyB8fFxuICAgICAgJ29udG91Y2hzdGFydCcgaW4gd2luZG93O1xuXG4gICAgdGhpcy5taXhlckNvbnRyb2xIaW50LnRleHRDb250ZW50ID0gdGhpcy5pc1RvdWNoXG4gICAgICA/ICdUb3VjaCBDb250cm9sczogRHJhZyBhbnl3aGVyZSBpbiB0aGUgbGFiIHRvIHN0ZWVyIHlvdXIgcGF5bG9hZCdcbiAgICAgIDogJ0NvbnRyb2xzOiBXQVNEIC8gQXJyb3cgS2V5cyBvciBDbGljayAmIERyYWcgYW55d2hlcmUgdG8gc3RlZXInO1xuXG4gICAgdGhpcy5iaW5kRXZlbnRzKCk7XG4gICAgdGhpcy51cGRhdGVNdXRlQnV0dG9uKCk7XG4gIH1cblxuICBwcml2YXRlIGJpbmRFdmVudHMoKTogdm9pZCB7XG4gICAgdGhpcy5idG5TdGFydC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIGxhYkF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICBsYWJBdWRpby5wbGF5U2Z4KCdjbGljaycpO1xuICAgICAgdGhpcy5jYWxsYmFja3Mub25TdGFydCgpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5MYXVuY2guYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBsYWJBdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgbGFiQXVkaW8ucGxheVNmeCgnY2xpY2snKTtcbiAgICAgIHRoaXMuY2FsbGJhY2tzLm9uTGF1bmNoUGF5bG9hZCgpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5OZXh0UGxhdGZvcm0uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBsYWJBdWRpby5wbGF5U2Z4KCdjbGljaycpO1xuICAgICAgdGhpcy5jYWxsYmFja3Mub25OZXh0UGxhdGZvcm0oKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuTXV0ZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIGxhYkF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgICAgIHRoaXMudXBkYXRlTXV0ZUJ1dHRvbigpO1xuICAgIH0pO1xuXG4gICAgLy8gS2V5Ym9hcmQgc2hvcnRjdXRzIGZvciB2YXVsdCAoMSwgMiwgMykgYW5kIGNvbmZpcm0gKEVudGVyL1NwYWNlIG9uIHRpdGxlL21peGVyKVxuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgKGV2KSA9PiB7XG4gICAgICBpZiAodGhpcy5sYXN0UGhhc2UgPT09ICd0aXRsZScgJiYgKGV2LmNvZGUgPT09ICdFbnRlcicgfHwgZXYuY29kZSA9PT0gJ1NwYWNlJykpIHtcbiAgICAgICAgZXYucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgbGFiQXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgICAgbGFiQXVkaW8ucGxheVNmeCgnY2xpY2snKTtcbiAgICAgICAgdGhpcy5jYWxsYmFja3Mub25TdGFydCgpO1xuICAgICAgfSBlbHNlIGlmICh0aGlzLmxhc3RQaGFzZSA9PT0gJ3ByZXAnICYmIChldi5jb2RlID09PSAnRW50ZXInIHx8IGV2LmNvZGUgPT09ICdTcGFjZScpKSB7XG4gICAgICAgIGV2LnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIGxhYkF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICAgIGxhYkF1ZGlvLnBsYXlTZngoJ2NsaWNrJyk7XG4gICAgICAgIHRoaXMuY2FsbGJhY2tzLm9uTGF1bmNoUGF5bG9hZCgpO1xuICAgICAgfSBlbHNlIGlmICh0aGlzLmxhc3RQaGFzZSA9PT0gJ3ZhdWx0Jykge1xuICAgICAgICBjb25zdCBpZHggPSBldi5rZXkgPT09ICcxJyA/IDAgOiBldi5rZXkgPT09ICcyJyA/IDEgOiBldi5rZXkgPT09ICczJyA/IDIgOiAtMTtcbiAgICAgICAgaWYgKGlkeCA+PSAwICYmIEFOVElHRU5fU0hBUEVTW2lkeF0pIHtcbiAgICAgICAgICB0aGlzLmhhbmRsZVZhdWx0Q2hvaWNlKEFOVElHRU5fU0hBUEVTW2lkeF0uc2hhcGUpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZU11dGVCdXR0b24oKTogdm9pZCB7XG4gICAgY29uc3QgbXV0ZWQgPSBsYWJBdWRpby5pc011dGVkKCk7XG4gICAgdGhpcy5idG5NdXRlLnRleHRDb250ZW50ID0gbXV0ZWQgPyAnTVVURUQnIDogJ1NGWCBPTic7XG4gICAgdGhpcy5idG5NdXRlLnN0eWxlLm9wYWNpdHkgPSBtdXRlZCA/ICcwLjcyJyA6ICcxJztcbiAgfVxuXG4gIHRyaWdnZXJHb2xkUHVsc2UoKTogdm9pZCB7XG4gICAgdGhpcy5nb2xkRmxhc2guY2xhc3NMaXN0LnJlbW92ZSgnYWN0aXZlJyk7XG4gICAgLy8gRm9yY2UgcmVmbG93IHNvIHJhcGlkIHJlcGxheXMgcmUtdHJpZ2dlciBjbGVhbmx5XG4gICAgdm9pZCB0aGlzLmdvbGRGbGFzaC5vZmZzZXRXaWR0aDtcbiAgICB0aGlzLmdvbGRGbGFzaC5jbGFzc0xpc3QuYWRkKCdhY3RpdmUnKTtcbiAgICB3aW5kb3cuc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICB0aGlzLmdvbGRGbGFzaC5jbGFzc0xpc3QucmVtb3ZlKCdhY3RpdmUnKTtcbiAgICB9LCAzNjApO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJCbHVlcHJpbnRDYXJkcyhzZWxlY3RlZElkOiBWYWNjaW5lUGxhdGZvcm1JZCwgY29tcGxldGVkOiBWYWNjaW5lUGxhdGZvcm1JZFtdKTogdm9pZCB7XG4gICAgdGhpcy5ibHVlcHJpbnRHcmlkLmlubmVySFRNTCA9ICcnO1xuICAgIGZvciAoY29uc3QgcCBvZiBWQUNDSU5FX1BMQVRGT1JNUykge1xuICAgICAgY29uc3QgY2FyZCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2J1dHRvbicpO1xuICAgICAgY2FyZC50eXBlID0gJ2J1dHRvbic7XG4gICAgICBjYXJkLmNsYXNzTmFtZSA9ICdibHVlcHJpbnQtY2FyZCc7XG4gICAgICBpZiAocC5pZCA9PT0gc2VsZWN0ZWRJZCkgY2FyZC5jbGFzc0xpc3QuYWRkKCdzZWxlY3RlZCcpO1xuICAgICAgaWYgKGNvbXBsZXRlZC5pbmNsdWRlcyhwLmlkKSkgY2FyZC5jbGFzc0xpc3QuYWRkKCdjb21wbGV0ZWQnKTtcbiAgICAgIGNhcmQuZGF0YXNldC5wbGF0Zm9ybSA9IHAuaWQ7XG5cbiAgICAgIGNhcmQuaW5uZXJIVE1MID0gYFxuICAgICAgICA8ZGl2IGNsYXNzPVwiY2FyZC10b3BcIj5cbiAgICAgICAgICA8aW1nIGNsYXNzPVwiY2FyZC1pY29uXCIgc3JjPVwiJHtwLnNwcml0ZVBhdGh9XCIgYWx0PVwiJHtwLm5hbWV9XCIgLz5cbiAgICAgICAgICA8ZGl2PlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cImNhcmQtbmFtZVwiPiR7cC5uYW1lfTwvZGl2PlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cImNhcmQtcm91dGVcIj4ke3Aucm91dGVMYWJlbH08L2Rpdj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgPC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJjYXJkLWRlc2NcIj4ke3AuZGVzY3JpcHRpb259PC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJzdGF0LXJvd3NcIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwic3RhdC1yb3dcIj5cbiAgICAgICAgICAgIDxzcGFuPlNwZWVkPC9zcGFuPlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cInN0YXQtYmFyXCI+PGRpdiBjbGFzcz1cInN0YXQtZmlsbFwiIHN0eWxlPVwid2lkdGg6JHtwLnNwZWVkUmF0aW5nfSVcIj48L2Rpdj48L2Rpdj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwic3RhdC1yb3dcIj5cbiAgICAgICAgICAgIDxzcGFuPlN0YWJpbGl0eTwvc3Bhbj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJzdGF0LWJhclwiPjxkaXYgY2xhc3M9XCJzdGF0LWZpbGxcIiBzdHlsZT1cIndpZHRoOiR7cC5zdGFiaWxpdHlSYXRpbmd9JVwiPjwvZGl2PjwvZGl2PlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJzdGF0LXJvd1wiPlxuICAgICAgICAgICAgPHNwYW4+QmFkZ2VzPC9zcGFuPlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cInN0YXQtYmFyXCI+PGRpdiBjbGFzcz1cInN0YXQtZmlsbCBnb2xkXCIgc3R5bGU9XCJ3aWR0aDoke01hdGgucm91bmQoKHAuYmFkZ2VZaWVsZCAvIDMpICogMTAwKX0lXCI+PC9kaXY+PC9kaXY+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgIDwvZGl2PlxuICAgICAgYDtcblxuICAgICAgY2FyZC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgbGFiQXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgICAgbGFiQXVkaW8ucGxheVNmeCgnY2xpY2snKTtcbiAgICAgICAgdGhpcy5jYWxsYmFja3Mub25TZWxlY3RQbGF0Zm9ybShwLmlkKTtcbiAgICAgIH0pO1xuXG4gICAgICB0aGlzLmJsdWVwcmludEdyaWQuYXBwZW5kQ2hpbGQoY2FyZCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJWYXVsdChwbGF0Zm9ybUlkOiBWYWNjaW5lUGxhdGZvcm1JZCk6IHZvaWQge1xuICAgIGNvbnN0IHBsYXQgPSBnZXRQbGF0Zm9ybUJ5SWQocGxhdGZvcm1JZCk7XG4gICAgdGhpcy52YXVsdFRhcmdldFN2Zy5pbm5lckhUTUwgPSByZW5kZXJBbnRpZ2VuU3ZnKHBsYXQuYW50aWdlblNoYXBlLCA1Mik7XG4gICAgdGhpcy52YXVsdFRhcmdldExhYmVsLnRleHRDb250ZW50ID0gcGxhdC5hbnRpZ2VuTGFiZWw7XG4gICAgdGhpcy52YXVsdEZlZWRiYWNrLnRleHRDb250ZW50ID0gJ1NlbGVjdCB0aGUgbWF0Y2hpbmcgYW50aWdlbiBzaGFwZSBrZXkgKG9yIHByZXNzIDEsIDIsIDMpJztcblxuICAgIHRoaXMudmF1bHRDaG9pY2VzLmlubmVySFRNTCA9ICcnO1xuICAgIEFOVElHRU5fU0hBUEVTLmZvckVhY2goKGl0ZW0sIGluZGV4KSA9PiB7XG4gICAgICBjb25zdCBidG4gPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdidXR0b24nKTtcbiAgICAgIGJ0bi50eXBlID0gJ2J1dHRvbic7XG4gICAgICBidG4uY2xhc3NOYW1lID0gJ3ZhdWx0LWJ0bic7XG4gICAgICBidG4uZGF0YXNldC5zaGFwZSA9IGl0ZW0uc2hhcGU7XG4gICAgICBidG4uaW5uZXJIVE1MID0gYFxuICAgICAgICAke3JlbmRlckFudGlnZW5TdmcoaXRlbS5zaGFwZSwgNDApfVxuICAgICAgICA8c3Bhbj4ke2luZGV4ICsgMX0uICR7aXRlbS5sYWJlbH08L3NwYW4+XG4gICAgICBgO1xuICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICB0aGlzLmhhbmRsZVZhdWx0Q2hvaWNlKGl0ZW0uc2hhcGUsIGJ0bik7XG4gICAgICB9KTtcbiAgICAgIHRoaXMudmF1bHRDaG9pY2VzLmFwcGVuZENoaWxkKGJ0bik7XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIGhhbmRsZVZhdWx0Q2hvaWNlKHNoYXBlOiBBbnRpZ2VuU2hhcGUsIGJ0bj86IEhUTUxCdXR0b25FbGVtZW50KTogdm9pZCB7XG4gICAgY29uc3QgbWF0Y2hlZCA9IHRoaXMuY2FsbGJhY2tzLm9uVmF1bHRHdWVzcyhzaGFwZSk7XG4gICAgaWYgKCFtYXRjaGVkKSB7XG4gICAgICB0aGlzLnZhdWx0RmVlZGJhY2sudGV4dENvbnRlbnQgPSAnU2hhcGUgbWlzbWF0Y2ggXHUyMDE0IGNoZWNrIHRoZSBwcmludGVkIHBvc3RlciBhbmQgdHJ5IGFnYWluISc7XG4gICAgICBpZiAoYnRuKSB7XG4gICAgICAgIGJ0bi5jbGFzc0xpc3QuYWRkKCd3cm9uZycpO1xuICAgICAgICB3aW5kb3cuc2V0VGltZW91dCgoKSA9PiBidG4uY2xhc3NMaXN0LnJlbW92ZSgnd3JvbmcnKSwgMzUwKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBzeW5jKHN0YXRlOiBHYW1lU3RhdGVTbmFwc2hvdCk6IHZvaWQge1xuICAgIGNvbnN0IHBsYXQgPSBnZXRQbGF0Zm9ybUJ5SWQoc3RhdGUucGxhdGZvcm0pO1xuICAgIGNvbnN0IHBoYXNlQ2hhbmdlZCA9IHN0YXRlLnBoYXNlICE9PSB0aGlzLmxhc3RQaGFzZTtcbiAgICBjb25zdCBwbGF0Zm9ybUNoYW5nZWQgPSBzdGF0ZS5wbGF0Zm9ybSAhPT0gdGhpcy5sYXN0UGxhdGZvcm07XG4gICAgY29uc3QgY29tcGxldGVkQ2hhbmdlZCA9IHN0YXRlLmNvbXBsZXRlZFBsYXRmb3Jtcy5sZW5ndGggIT09IHRoaXMubGFzdENvbXBsZXRlZENvdW50O1xuXG4gICAgLy8gVmlzaWJpbGl0eSBvZiBvdmVybGF5c1xuICAgIHRoaXMudGl0bGVPdmVybGF5LmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsIHN0YXRlLnBoYXNlICE9PSAndGl0bGUnKTtcbiAgICB0aGlzLmh1ZFRvcC5jbGFzc0xpc3QudG9nZ2xlKCd2aXNpYmxlJywgc3RhdGUucGhhc2UgIT09ICd0aXRsZScpO1xuICAgIHRoaXMubWl4ZXJPdmVybGF5LmNsYXNzTGlzdC50b2dnbGUoJ3Zpc2libGUnLCBzdGF0ZS5waGFzZSA9PT0gJ3ByZXAnKTtcbiAgICB0aGlzLnZhdWx0T3ZlcmxheS5jbGFzc0xpc3QudG9nZ2xlKCd2aXNpYmxlJywgc3RhdGUucGhhc2UgPT09ICd2YXVsdCcpO1xuICAgIHRoaXMuc3VtbWFyeU92ZXJsYXkuY2xhc3NMaXN0LnRvZ2dsZSgndmlzaWJsZScsIHN0YXRlLnBoYXNlID09PSAnc3VtbWFyeScpO1xuICAgIHRoaXMuaW52YXNpb25CYW5uZXIuY2xhc3NMaXN0LnRvZ2dsZSgndmlzaWJsZScsIHN0YXRlLnBoYXNlID09PSAnaW52YXNpb24nKTtcblxuICAgIGNvbnN0IHNob3dPYmogPVxuICAgICAgc3RhdGUucGhhc2UgPT09ICdkZWxpdmVyeScgfHwgc3RhdGUucGhhc2UgPT09ICdzcGFycmluZyc7XG4gICAgdGhpcy5vYmplY3RpdmVCYXIuY2xhc3NMaXN0LnRvZ2dsZSgndmlzaWJsZScsIHNob3dPYmopO1xuXG4gICAgLy8gVG9wIEhVRCB2YWx1ZXNcbiAgICBjb25zdCBwaGFzZU5hbWVzOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmc+ID0ge1xuICAgICAgdGl0bGU6ICdET0pPIFJFQURZJyxcbiAgICAgIHByZXA6ICdCTFVFUFJJTlQgTUlYRVInLFxuICAgICAgZGVsaXZlcnk6ICdDRUxMVUxBUiBERUxJVkVSWScsXG4gICAgICBzcGFycmluZzogJ0RVTU1ZIFNQQVJSSU5HJyxcbiAgICAgIHZhdWx0OiAnTUVNT1JZIFZBVUxUJyxcbiAgICAgIGludmFzaW9uOiAnVklSVVMgSU5WQVNJT04hJyxcbiAgICAgIHN1bW1hcnk6ICdEUklMTCBDT01QTEVURScsXG4gICAgfTtcbiAgICB0aGlzLmh1ZFBoYXNlLnRleHRDb250ZW50ID0gcGhhc2VOYW1lc1tzdGF0ZS5waGFzZV0gPz8gJ0RPSk8nO1xuICAgIHRoaXMuaHVkUGxhdGZvcm0udGV4dENvbnRlbnQgPSBwbGF0LnNob3J0TmFtZTtcbiAgICB0aGlzLmh1ZFNwZWVkLnRleHRDb250ZW50ID0gYCR7c3RhdGUuYWN0aXZhdGlvblNwZWVkLnRvRml4ZWQoMil9eGA7XG4gICAgdGhpcy5odWRCYWRnZXMudGV4dENvbnRlbnQgPSBgJHtzdGF0ZS5tZW1vcnlCYWRnZXN9YDtcblxuICAgIC8vIFJlLXJlbmRlciBtaXhlciBjYXJkcyBvbmx5IHdoZW4gbmVlZGVkXG4gICAgaWYgKHN0YXRlLnBoYXNlID09PSAncHJlcCcgJiYgKHBoYXNlQ2hhbmdlZCB8fCBwbGF0Zm9ybUNoYW5nZWQgfHwgY29tcGxldGVkQ2hhbmdlZCkpIHtcbiAgICAgIHRoaXMucmVuZGVyQmx1ZXByaW50Q2FyZHMoc3RhdGUucGxhdGZvcm0sIHN0YXRlLmNvbXBsZXRlZFBsYXRmb3Jtcyk7XG4gICAgfVxuXG4gICAgLy8gUmUtcmVuZGVyIHZhdWx0IHdoZW4gZW50ZXJpbmcgdmF1bHQgcGhhc2VcbiAgICBpZiAoc3RhdGUucGhhc2UgPT09ICd2YXVsdCcgJiYgKHBoYXNlQ2hhbmdlZCB8fCBwbGF0Zm9ybUNoYW5nZWQpKSB7XG4gICAgICB0aGlzLnJlbmRlclZhdWx0KHN0YXRlLnBsYXRmb3JtKTtcbiAgICB9XG5cbiAgICAvLyBPYmplY3RpdmUgdGV4dFxuICAgIGlmIChzdGF0ZS5waGFzZSA9PT0gJ2RlbGl2ZXJ5Jykge1xuICAgICAgaWYgKHBsYXQucmVxdWlyZXNSaWJvc29tZSAmJiAhc3RhdGUucmlib3NvbWVEZWxpdmVyZWQpIHtcbiAgICAgICAgdGhpcy5vYmpUYWcudGV4dENvbnRlbnQgPSAnU1RFUCAxOic7XG4gICAgICAgIHRoaXMub2JqVGV4dC50ZXh0Q29udGVudCA9XG4gICAgICAgICAgJ0d1aWRlIHRoZSBMaXBpZCBOYW5vcGFydGljbGUgdGhyb3VnaCBzaGlmdGluZyBnYXRlcyB0byB0aGUgUklCT1NPTUUhIEJ1bXAgU2NvdXRzIGZvciBzcGVlZC4nO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy5vYmpUYWcudGV4dENvbnRlbnQgPSBwbGF0LnJlcXVpcmVzUmlib3NvbWUgPyAnU1RFUCAyOicgOiAnREVMSVZFUjonO1xuICAgICAgICB0aGlzLm9ialRleHQudGV4dENvbnRlbnQgPVxuICAgICAgICAgICdEZWxpdmVyIHRoZSBoYXJtbGVzcyB0YXJnZXQgcG9zdGVyIHRvIHRoZSBERU5EUklUSUMgQ0VMTCBvbiB0aGUgcmlnaHQhJztcbiAgICAgIH1cbiAgICB9IGVsc2UgaWYgKHN0YXRlLnBoYXNlID09PSAnc3BhcnJpbmcnKSB7XG4gICAgICB0aGlzLm9ialRhZy50ZXh0Q29udGVudCA9ICdTUEFSUklORyBEUklMTDonO1xuICAgICAgdGhpcy5vYmpUZXh0LnRleHRDb250ZW50ID0gYEludGVyY2VwdCBoYXJtbGVzcyBEdW1teSBHZXJtcyAoJHtzdGF0ZS5kdW1taWVzQ2xlYXJlZH0vJHtzdGF0ZS5kdW1taWVzVG90YWx9KSBcdTIwMTQgemVybyBwYXRob2dlbiBkYW1hZ2UhYDtcbiAgICB9XG5cbiAgICAvLyBJbnZhc2lvbiBjbG9ja1xuICAgIGlmIChzdGF0ZS5waGFzZSA9PT0gJ2ludmFzaW9uJykge1xuICAgICAgdGhpcy5pbnZhc2lvbkNsb2NrLnRleHRDb250ZW50ID0gYCR7c3RhdGUuaW52YXNpb25Ib3Vycy50b0ZpeGVkKDEpfSBIUlNgO1xuICAgIH1cblxuICAgIC8vIFN1bW1hcnkgY2FyZCBjb250ZW50XG4gICAgaWYgKHN0YXRlLnBoYXNlID09PSAnc3VtbWFyeScgJiYgcGhhc2VDaGFuZ2VkKSB7XG4gICAgICBjb25zdCBocnMgPSBNYXRoLm1heCgxLCBNYXRoLnJvdW5kKHN0YXRlLmludmFzaW9uSG91cnMpKTtcbiAgICAgIHRoaXMuc3VtbWFyeUhlYWRsaW5lLnRleHRDb250ZW50ID0gYE5FVVRSQUxJWkVEIElOICR7aHJzfSBIT1VSUyFgO1xuICAgICAgdGhpcy5zdW1tYXJ5VHJhaW5lZFRpbWUudGV4dENvbnRlbnQgPSBgJHtocnN9IEhvdXJzYDtcbiAgICAgIHRoaXMuc3VtbWFyeVN0YXRzLmlubmVySFRNTCA9IGBcbiAgICAgICAgPHN0cm9uZz4ke3BsYXQubmFtZX08L3N0cm9uZz4gdHJhaW5lZCByYWRpYW50IE1lbW9yeSBDZWxscyB3aXRoIDxzdHJvbmc+MCUgcmVhbC1wYXRob2dlbiBkYW1hZ2U8L3N0cm9uZz4hPGJyIC8+XG4gICAgICAgIEFjdGl2YXRpb24gU3BlZWQ6IDxzdHJvbmc+JHtzdGF0ZS5hY3RpdmF0aW9uU3BlZWQudG9GaXhlZCgyKX14PC9zdHJvbmc+ICZidWxsO1xuICAgICAgICBUb3RhbCBNZW1vcnkgQmFkZ2VzOiA8c3Ryb25nPiR7c3RhdGUubWVtb3J5QmFkZ2VzfTwvc3Ryb25nPiAoJHtzdGF0ZS5jb21wbGV0ZWRQbGF0Zm9ybXMubGVuZ3RofS80IHBsYXRmb3JtcyBtYXN0ZXJlZClcbiAgICAgIGA7XG4gICAgfVxuXG4gICAgdGhpcy5sYXN0UGhhc2UgPSBzdGF0ZS5waGFzZTtcbiAgICB0aGlzLmxhc3RQbGF0Zm9ybSA9IHN0YXRlLnBsYXRmb3JtO1xuICAgIHRoaXMubGFzdENvbXBsZXRlZENvdW50ID0gc3RhdGUuY29tcGxldGVkUGxhdGZvcm1zLmxlbmd0aDtcbiAgfVxufVxuIl0sCiAgIm1hcHBpbmdzIjogIjs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7QUFBQTtBQUFBO0FBQUEsYUFBTyxVQUFVLFdBQVc7QUFBQTtBQUFBOzs7QUNBNUIsTUFBQUEsaUJBQW1COzs7QUNBbkIsc0JBQW1COzs7QUNFWixNQUFNLG9CQUE2QztBQUFBLElBQ3hEO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixNQUFNO0FBQUEsTUFDTixXQUFXO0FBQUEsTUFDWCxZQUFZO0FBQUEsTUFDWixhQUFhO0FBQUEsTUFDYixXQUFXO0FBQUEsTUFDWCxZQUFZO0FBQUEsTUFDWixrQkFBa0I7QUFBQSxNQUNsQixPQUFPO0FBQUEsTUFDUCxhQUFhO0FBQUEsTUFDYixpQkFBaUI7QUFBQSxNQUNqQixZQUFZO0FBQUEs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QUFNLFdBQVcsSUFBSSxHQUFHLENBQUM7QUFDeEQsY0FBTSxLQUFLLFVBQVU7QUFDckIsaUJBQVMsSUFBSSxHQUFHLElBQUksT0FBTyxLQUFLO0FBQzlCLG9CQUFVLGVBQWUsRUFBRTtBQUFBLFFBQzdCO0FBQUEsTUFDRjtBQUFBLE1BQ0EsUUFBUTtBQUNOLGtCQUFVLFVBQVUsSUFBSTtBQUFBLE1BQzFCO0FBQUEsTUFDQSxTQUFTO0FBQ1Asa0JBQVUsVUFBVSxLQUFLO0FBQUEsTUFDM0I7QUFBQSxNQUNBLGFBQWE7QUFDWCxrQkFBVSxjQUFjO0FBQUEsTUFDMUI7QUFBQSxNQUNBLGVBQWUsSUFBdUI7QUFDcEMsa0JBQVUsZUFBZSxFQUFFO0FBQUEsTUFDN0I7QUFBQSxNQUNBLGdCQUFnQjtBQUNkLGtCQUFVLGNBQWM7QUFBQSxNQUMxQjtBQUFBLE1BQ0EsV0FBVyxPQUFxQjtBQUM5QixrQkFBVSxpQkFBaUIsS0FBSztBQUFBLE1BQ2xDO0FBQUEsSUFDRjtBQUVBLFdBQU8sT0FBTztBQUdkLElBQUMsT0FBcUQsZUFBZTtBQUFBLEVBQ3ZFO0FBRUEsT0FBSyxLQUFLOyIsCiAgIm5hbWVzIjogWyJpbXBvcnRfcGhhc2VyIiwgIlBoYXNlciIsICJQaGFzZXIiXQp9Cg==
