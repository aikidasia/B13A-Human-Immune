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

  // ../tmp/pf-build-phaser-shim-ZcYaxS/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-ZcYaxS/phaser-global-shim.cjs"(exports, module) {
      module.exports = globalThis.Phaser;
    }
  });

  // src/main.ts
  var import_phaser3 = __toESM(require_phaser_global_shim());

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
    bgm_lab: "assets/audio/bgm_lab.mp3",
    scan: "assets/audio/sfx_scan.wav",
    spare: "assets/audio/sfx_spare.wav",
    apoptosis: "assets/audio/sfx_apoptosis.wav",
    nk_call: "assets/audio/sfx_nk_call.wav",
    lockdown: "assets/audio/sfx_lockdown.wav",
    waste_pop: "assets/audio/sfx_waste_pop.wav",
    streak: "assets/audio/sfx_streak.wav",
    click: "assets/audio/sfx_click.wav"
  };
  var AuditAudio = class {
    manager;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.manager = createAudio({
        bgmVolume: 0.34,
        sfxVolume: 0.72,
        muteStorageKey: "killer_t_cell_audit_muted",
        defaultSfxMinGapMs: 45
      });
    }
    unlockAndStartBgm() {
      this.manager.unlock();
      if (!this.loaded) {
        this.loaded = true;
        void this.manager.load(TRACKS).then(() => {
          if (!this.bgmStarted) {
            this.bgmStarted = true;
            this.manager.playBgm("bgm_lab", { loop: true, volume: 0.34, fadeMs: 600 });
          }
        });
      } else if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.manager.playBgm("bgm_lab", { loop: true, volume: 0.34, fadeMs: 600 });
      }
    }
    playSfx(key, opts) {
      this.manager.playSfx(key, opts);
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

  // src/scenes/AuditScene.ts
  var import_phaser2 = __toESM(require_phaser_global_shim());

  // src/peptideRenderer.ts
  var import_phaser = __toESM(require_phaser_global_shim());
  function drawCellMhcWindow(p) {
    const {
      g,
      x,
      y,
      radius,
      cellType,
      healthyShape,
      viralShape,
      showingViral,
      mutationFlash,
      scanProgress,
      focused,
      beamBlocked,
      patienceRatio,
      timeSec
    } = p;
    const ringR = radius + 6;
    const clampedPatience = import_phaser.default.Math.Clamp(patienceRatio, 0, 1);
    const patienceColor = clampedPatience > 0.45 ? 61695 : clampedPatience > 0.22 ? 16498468 : 16726911;
    g.lineStyle(3, 861757, 0.7);
    g.strokeCircle(x, y, ringR);
    if (clampedPatience > 0.01) {
      g.lineStyle(3.5, patienceColor, 0.92);
      g.beginPath();
      g.arc(
        x,
        y,
        ringR,
        -Math.PI / 2,
        -Math.PI / 2 + Math.PI * 2 * clampedPatience,
        false
      );
      g.strokePath();
    }
    if (focused) {
      const pulse = 1 + Math.sin(timeSec * 8) * 0.04;
      const br = (radius + 14) * pulse;
      const cornerLen = 14;
      const bracketColor = beamBlocked ? 16498468 : 61695;
      g.lineStyle(3, bracketColor, 0.95);
      const corners = [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1]
      ];
      for (const [cx, cy2] of corners) {
        const px = x + cx * br * 0.85;
        const py = y + cy2 * br * 0.85;
        g.beginPath();
        g.moveTo(px - cx * cornerLen, py);
        g.lineTo(px, py);
        g.lineTo(px, py - cy2 * cornerLen);
        g.strokePath();
      }
    }
    const winW = radius * 1.16;
    const winH = radius * 0.84;
    const wx = x - winW / 2;
    const wy = y - winH / 2;
    g.fillStyle(264980, 0.92);
    g.fillRoundedRect(wx, wy, winW, winH, 8);
    let frameColor = focused ? 61695 : 2911882;
    if (mutationFlash > 0.05) {
      frameColor = 16726911;
    } else if (cellType === "hidden" && scanProgress > 0.25) {
      frameColor = 11032055;
    }
    g.lineStyle(focused ? 2.5 : 1.8, frameColor, 0.95);
    g.strokeRoundedRect(wx, wy, winW, winH, 8);
    g.fillStyle(frameColor, 0.16);
    g.fillRect(wx + 2, wy + 2, winW - 4, 8);
    const isRevealed = scanProgress >= 0.28 && !(focused && beamBlocked);
    const clarity = isRevealed ? import_phaser.default.Math.Clamp((scanProgress - 0.15) / 0.65, 0.35, 1) : 0.18;
    const cy = y + 3;
    const shapeR = Math.min(winW, winH) * 0.29;
    if (cellType === "hidden") {
      drawHiddenShutter(g, wx, wy, winW, winH, clarity, timeSec);
    } else if (showingViral) {
      drawViralPeptide(g, x, cy, shapeR, viralShape, clarity, timeSec);
    } else {
      drawHealthyPeptide(g, x, cy, shapeR, healthyShape, clarity, timeSec);
    }
    if (!isRevealed) {
      if (focused && beamBlocked) {
        g.fillStyle(2036743, 0.78);
        g.fillRoundedRect(wx + 2, wy + 2, winW - 4, winH - 4, 6);
        g.lineStyle(2, 16498468, 0.75);
        for (let i = 0; i < 4; i++) {
          const ly = wy + 12 + (i * 11 + Math.floor(timeSec * 36)) % (winH - 18);
          g.beginPath();
          g.moveTo(wx + 6, ly);
          g.lineTo(wx + winW - 6, ly);
          g.strokePath();
        }
      } else {
        g.fillStyle(729656, 0.68);
        g.fillRoundedRect(wx + 2, wy + 2, winW - 4, winH - 4, 6);
        g.lineStyle(1.5, 61695, 0.45);
        g.strokeCircle(x, cy, shapeR * 0.75);
      }
    } else if (focused && scanProgress < 1) {
      const sweepY = wy + 6 + (winH - 12) * (timeSec * 2.6 % 1);
      g.lineStyle(2, 61695, 0.85);
      g.beginPath();
      g.moveTo(wx + 4, sweepY);
      g.lineTo(wx + winW - 4, sweepY);
      g.strokePath();
    }
    if (mutationFlash > 0.02 && isRevealed) {
      g.lineStyle(2.5, 16726911, mutationFlash * 0.9);
      g.strokeRoundedRect(wx - 3, wy - 3, winW + 6, winH + 6, 10);
    }
  }
  function drawHiddenShutter(g, wx, wy, winW, winH, clarity, timeSec) {
    g.fillStyle(1250854, 0.95);
    g.fillRoundedRect(wx + 3, wy + 10, winW - 6, winH - 13, 5);
    g.lineStyle(2, 4930414, 0.65 * clarity + 0.2);
    const step = 10;
    for (let sy = wy + 14; sy < wy + winH - 6; sy += step) {
      g.beginPath();
      g.moveTo(wx + 6, sy);
      g.lineTo(wx + winW - 6, sy);
      g.strokePath();
    }
    const cx = wx + winW / 2;
    const cy = wy + winH / 2 + 3;
    const r = Math.min(winW, winH) * 0.24;
    const alpha = (0.65 + 0.35 * Math.sin(timeSec * 5)) * clarity;
    g.lineStyle(2.8, 12616956, alpha);
    g.strokeCircle(cx, cy, r);
    g.beginPath();
    g.moveTo(cx - r * 0.72, cy - r * 0.72);
    g.lineTo(cx + r * 0.72, cy + r * 0.72);
    g.strokePath();
  }
  function drawHealthyPeptide(g, x, y, r, shape, clarity, timeSec) {
    const pulse = 1 + Math.sin(timeSec * 3.2) * 0.04;
    const rr = r * pulse;
    g.fillStyle(1096065, 0.2 * clarity);
    g.fillCircle(x, y, rr * 1.25);
    g.fillStyle(3462041, 0.88 * clarity);
    g.lineStyle(2.2, 16498468, 0.95 * clarity);
    if (shape === "hex") {
      g.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = Math.PI / 3 * i - Math.PI / 6;
        const px = x + Math.cos(a) * rr;
        const py = y + Math.sin(a) * rr;
        if (i === 0) g.moveTo(px, py);
        else g.lineTo(px, py);
      }
      g.closePath();
      g.fillPath();
      g.strokePath();
    } else if (shape === "diamond") {
      g.beginPath();
      g.moveTo(x, y - rr * 1.05);
      g.lineTo(x + rr * 1.05, y);
      g.lineTo(x, y + rr * 1.05);
      g.lineTo(x - rr * 1.05, y);
      g.closePath();
      g.fillPath();
      g.strokePath();
    } else {
      g.fillCircle(x, y, rr * 0.92);
      g.strokeCircle(x, y, rr * 0.92);
    }
    g.fillStyle(16707722, 0.95 * clarity);
    g.fillCircle(x, y, rr * 0.3);
  }
  function drawViralPeptide(g, x, y, r, shape, clarity, timeSec) {
    const jx = Math.sin(timeSec * 28) * 1.1;
    const jy = Math.cos(timeSec * 23) * 1.1;
    const cx = x + jx;
    const cy = y + jy;
    g.fillStyle(16726911, 0.25 * clarity);
    g.fillCircle(cx, cy, r * 1.3);
    g.fillStyle(16726911, 0.92 * clarity);
    g.lineStyle(2.2, 16749752, 0.98 * clarity);
    if (shape === "spike") {
      g.beginPath();
      const pts = 10;
      for (let i = 0; i < pts; i++) {
        const a = Math.PI * 2 * i / pts - Math.PI / 2;
        const rad = i % 2 === 0 ? r * 1.22 : r * 0.42;
        const px = cx + Math.cos(a) * rad;
        const py = cy + Math.sin(a) * rad;
        if (i === 0) g.moveTo(px, py);
        else g.lineTo(px, py);
      }
      g.closePath();
      g.fillPath();
      g.strokePath();
    } else if (shape === "fork") {
      g.beginPath();
      g.moveTo(cx - r * 1.05, cy - r * 0.85);
      g.lineTo(cx, cy - r * 0.2);
      g.lineTo(cx + r * 1.05, cy - r * 0.85);
      g.lineTo(cx + r * 0.42, cy + r * 0.15);
      g.lineTo(cx + r * 0.95, cy + r * 0.95);
      g.lineTo(cx, cy + r * 0.45);
      g.lineTo(cx - r * 0.95, cy + r * 0.95);
      g.lineTo(cx - r * 0.42, cy + r * 0.15);
      g.closePath();
      g.fillPath();
      g.strokePath();
    } else {
      g.beginPath();
      g.moveTo(cx - r * 1.1, cy - r * 0.45);
      g.lineTo(cx - r * 0.2, cy - r * 0.95);
      g.lineTo(cx + r * 0.1, cy - r * 0.15);
      g.lineTo(cx + r * 1.1, cy - r * 0.55);
      g.lineTo(cx + r * 0.25, cy + r * 0.95);
      g.lineTo(cx - r * 0.05, cy + r * 0.2);
      g.lineTo(cx - r * 1.05, cy + r * 0.65);
      g.closePath();
      g.fillPath();
      g.strokePath();
    }
    g.fillStyle(2753816, 0.95 * clarity);
    g.fillCircle(cx, cy, r * 0.22);
  }
  function drawScannerBeam(g, ex, ey, tx, ty, blocked, lockedDown, timeSec) {
    const hubColor = lockedDown ? 16724824 : blocked ? 16498468 : 61695;
    g.fillStyle(464939, 0.95);
    g.fillCircle(ex, ey, 16);
    g.lineStyle(3, hubColor, 0.95);
    g.strokeCircle(ex, ey, 16);
    g.fillStyle(hubColor, 0.85);
    g.fillCircle(ex, ey, 6);
    if (lockedDown) {
      const r = 24 + Math.sin(timeSec * 14) * 4;
      g.lineStyle(3, 16724824, 0.85);
      g.strokeCircle(ex, ey, r);
      return;
    }
    const angle = Math.atan2(ty - ey, tx - ex);
    const perpX = -Math.sin(angle);
    const perpY = Math.cos(angle);
    const endSpread = blocked ? 10 : 28;
    g.fillStyle(hubColor, blocked ? 0.16 : 0.13);
    g.beginPath();
    g.moveTo(ex + perpX * 5, ey + perpY * 5);
    g.lineTo(tx + perpX * endSpread, ty + perpY * endSpread);
    g.lineTo(tx - perpX * endSpread, ty - perpY * endSpread);
    g.lineTo(ex - perpX * 5, ey - perpY * 5);
    g.closePath();
    g.fillPath();
    g.lineStyle(blocked ? 3 : 2.5, hubColor, 0.92);
    g.beginPath();
    g.moveTo(ex, ey);
    g.lineTo(tx, ty);
    g.strokePath();
    if (blocked) {
      g.lineStyle(2.5, 16498468, 0.95);
      for (let i = 0; i < 6; i++) {
        const a = timeSec * 12 + i * Math.PI * 2 / 6;
        const len = 8 + i % 2 * 7;
        g.beginPath();
        g.moveTo(tx + Math.cos(a) * 4, ty + Math.sin(a) * 4);
        g.lineTo(tx + Math.cos(a) * (4 + len), ty + Math.sin(a) * (4 + len));
        g.strokePath();
      }
    }
  }

  // src/scenes/AuditScene.ts
  var SHIFT_DURATION_SEC = 90;
  var MAX_INTEGRITY = 5;
  var LOCKDOWN_DURATION_SEC = 2.6;
  var HEALTHY_SHAPES = ["hex", "circle", "diamond"];
  var VIRAL_SHAPES = ["spike", "fork", "zigzag"];
  var AuditScene = class extends import_phaser2.default.Scene {
    callbacks;
    // Visual layers
    bgImage;
    ambientGraphics;
    beamGraphics;
    overlayGraphics;
    lockdownOverlayGraphics;
    // Viewport layout
    viewW = 1280;
    viewH = 720;
    emitterX = 640;
    emitterY = 610;
    cellRadius = 64;
    slots = [];
    // Game state
    screen = "title";
    paused = false;
    score = 0;
    highScore = 0;
    streak = 0;
    bestStreak = 0;
    lives = MAX_INTEGRITY;
    timeLeft = SHIFT_DURATION_SEC;
    lockdownLeft = 0;
    cellsAudited = 0;
    mistakes = 0;
    victory = false;
    elapsedSec = 0;
    // Entities
    nextEntityId = 1;
    cells = [];
    wastes = [];
    ambientMotes = [];
    focusedCellId = null;
    beamBlocked = false;
    beamHitX = 0;
    beamHitY = 0;
    // Spawners
    cellSpawnTimer = 0;
    wasteSpawnTimer = 4;
    titleDemoTimer = 0;
    // Input & gamepad state
    prevGamepadButtons = [];
    boundResizeHandler;
    boundKeyHandler;
    constructor() {
      super({ key: "AuditScene" });
    }
    configure(callbacks, initialHighScore) {
      this.callbacks = callbacks;
      this.highScore = initialHighScore;
    }
    preload() {
      this.load.image("bg_desk", "assets/backgrounds/microscope_desk.png");
      this.load.image("cell_base", "assets/sprites/cell_base.png");
      this.load.image("nk_cell", "assets/sprites/nk_cell.png");
      this.load.image("waste_particle", "assets/sprites/waste_particle.png");
    }
    create() {
      this.cells = [];
      this.wastes = [];
      this.focusedCellId = null;
      this.screen = "title";
      this.paused = false;
      this.elapsedSec = 0;
      this.lockdownLeft = 0;
      this.beamBlocked = false;
      this.prevGamepadButtons = [];
      this.bgImage = this.add.image(0, 0, "bg_desk").setOrigin(0.5, 0.5).setDepth(0);
      this.ambientGraphics = this.add.graphics().setDepth(1);
      this.beamGraphics = this.add.graphics().setDepth(5);
      this.overlayGraphics = this.add.graphics().setDepth(20);
      this.lockdownOverlayGraphics = this.add.graphics().setDepth(40);
      this.ambientMotes = [];
      for (let i = 0; i < 24; i++) {
        this.ambientMotes.push({
          x: Math.random(),
          y: Math.random(),
          r: 1.5 + Math.random() * 2.5,
          vy: 0.012 + Math.random() * 0.022,
          alpha: 0.14 + Math.random() * 0.28
        });
      }
      this.layoutViewport(this.scale.width, this.scale.height);
      this.boundResizeHandler = (gameSize) => {
        this.layoutViewport(gameSize.width, gameSize.height);
      };
      this.scale.on("resize", this.boundResizeHandler);
      this.input.on("pointerdown", (pointer) => {
        if (this.screen !== "playing" || this.paused) return;
        this.callbacks.audio.unlockAndStartBgm();
        this.handleDeskPointer(pointer.x, pointer.y, true);
      });
      this.input.on("pointermove", (pointer) => {
        if (!pointer.isDown || this.screen !== "playing" || this.paused) return;
        this.tryClearWasteAt(pointer.x, pointer.y);
      });
      this.boundKeyHandler = (e) => {
        if (e.repeat) return;
        const key = e.key.toLowerCase();
        if (this.screen === "title" && (key === "enter" || key === " ")) {
          e.preventDefault();
          this.startShift();
          return;
        }
        if (this.screen === "gameover" && (key === "enter" || key === " ")) {
          e.preventDefault();
          this.startShift();
          return;
        }
        if (this.screen !== "playing" || this.paused) return;
        if (key === "1" || key === "q") {
          this.issueVerdict("spare");
        } else if (key === "2" || key === "w") {
          this.issueVerdict("apoptosis");
        } else if (key === "3" || key === "e") {
          this.issueVerdict("nk");
        } else if (key === "tab" || key === "arrowright" || key === "d") {
          e.preventDefault();
          this.cycleFocusedCell(1);
        } else if (key === "arrowleft" || key === "a") {
          e.preventDefault();
          this.cycleFocusedCell(-1);
        } else if (key === " ") {
          e.preventDefault();
          this.clearNearestBlockingWaste();
        }
      };
      window.addEventListener("keydown", this.boundKeyHandler);
      this.events.once("shutdown", () => {
        if (this.boundResizeHandler) {
          this.scale.off("resize", this.boundResizeHandler);
        }
        if (this.boundKeyHandler) {
          window.removeEventListener("keydown", this.boundKeyHandler);
        }
      });
      this.spawnTitleShowcaseCells();
      this.emitUIState();
      this.callbacks.onReady();
    }
    layoutViewport(width, height) {
      this.viewW = Math.max(320, width);
      this.viewH = Math.max(240, height);
      if (this.bgImage) {
        this.bgImage.setPosition(this.viewW / 2, this.viewH / 2);
        const texW = this.bgImage.width || 2048;
        const texH = this.bgImage.height || 1024;
        const scale = Math.max(this.viewW / texW, this.viewH / texH);
        this.bgImage.setScale(scale);
      }
      const isCompactHeight = this.viewH < 480;
      const isPortrait = this.viewW < this.viewH * 0.92;
      const topMargin = isCompactHeight ? 54 : 84;
      const bottomMargin = isCompactHeight ? 96 : 138;
      const usableH = Math.max(140, this.viewH - topMargin - bottomMargin);
      const centerY = topMargin + usableH * 0.48;
      this.emitterX = this.viewW / 2;
      this.emitterY = this.viewH - bottomMargin - (isCompactHeight ? 2 : 8);
      this.cellRadius = import_phaser2.default.Math.Clamp(
        Math.min(this.viewW / (isPortrait ? 4.4 : 8.5), usableH / (isPortrait ? 4.4 : 2.9)),
        36,
        72
      );
      const newCoords = isPortrait ? [
        { x: this.viewW * 0.28, y: topMargin + usableH * 0.27 },
        { x: this.viewW * 0.72, y: topMargin + usableH * 0.27 },
        { x: this.viewW * 0.28, y: topMargin + usableH * 0.68 },
        { x: this.viewW * 0.72, y: topMargin + usableH * 0.68 }
      ] : [
        { x: this.viewW * 0.19, y: centerY + usableH * 0.06 },
        { x: this.viewW * 0.39, y: centerY - usableH * 0.11 },
        { x: this.viewW * 0.61, y: centerY - usableH * 0.11 },
        { x: this.viewW * 0.81, y: centerY + usableH * 0.06 }
      ];
      if (this.slots.length === 0) {
        this.slots = newCoords.map((c) => ({ x: c.x, y: c.y, occupiedById: null }));
      } else {
        for (let i = 0; i < this.slots.length; i++) {
          this.slots[i].x = newCoords[i].x;
          this.slots[i].y = newCoords[i].y;
        }
      }
      const targetDisplayDiameter = this.cellRadius * 2;
      for (const cell of this.cells) {
        const slot = this.slots[cell.slotIndex];
        if (slot && !cell.resolving) {
          cell.targetX = slot.x;
          cell.targetY = slot.y;
        }
        cell.radius = this.cellRadius;
        const scale = targetDisplayDiameter / 248;
        cell.sprite.setScale(scale);
      }
    }
    startShift() {
      this.callbacks.audio.unlockAndStartBgm();
      this.callbacks.audio.playSfx("click");
      this.clearAllEntities();
      this.screen = "playing";
      this.paused = false;
      this.score = 0;
      this.streak = 0;
      this.bestStreak = 0;
      this.lives = MAX_INTEGRITY;
      this.timeLeft = SHIFT_DURATION_SEC;
      this.lockdownLeft = 0;
      this.cellsAudited = 0;
      this.mistakes = 0;
      this.victory = false;
      this.beamBlocked = false;
      this.focusedCellId = null;
      this.cellSpawnTimer = 0.6;
      this.wasteSpawnTimer = 8;
      this.spawnCell("healthy");
      this.spawnCell("infected");
      this.autoSelectFocusCell();
      this.callbacks.onBanner({
        text: "SHIFT STARTED \u2014 AUDIT MHC-I WINDOWS",
        tone: "info",
        durationMs: 1800
      });
      this.emitUIState();
    }
    setPaused(p) {
      this.paused = p;
    }
    setHighScore(val) {
      if (val > this.highScore) {
        this.highScore = val;
        this.emitUIState();
      }
    }
    getMultiplier() {
      if (this.streak >= 15) return 5;
      if (this.streak >= 10) return 4;
      if (this.streak >= 6) return 3;
      if (this.streak >= 3) return 2;
      return 1;
    }
    getScanSpeedMultiplier() {
      return 1 + (this.getMultiplier() - 1) * 0.35;
    }
    clearAllEntities() {
      for (const c of this.cells) {
        c.sprite.destroy();
      }
      this.cells = [];
      for (const w of this.wastes) {
        w.sprite.destroy();
      }
      this.wastes = [];
      for (const s of this.slots) {
        s.occupiedById = null;
      }
      this.focusedCellId = null;
    }
    spawnTitleShowcaseCells() {
      this.clearAllEntities();
      const demoTypes = ["healthy", "infected", "hidden", "mutated"];
      for (let i = 0; i < Math.min(4, this.slots.length); i++) {
        this.spawnCell(demoTypes[i], i, true);
      }
      if (this.cells.length > 0) {
        this.focusedCellId = this.cells[1].id;
        this.cells[1].scanProgress = 1;
      }
    }
    update(_time, deltaMs) {
      if (this.paused) return;
      const dt = Math.min(deltaMs / 1e3, 0.05);
      this.stepSimulation(dt);
    }
    stepSimulation(dt) {
      this.elapsedSec += dt;
      for (const m of this.ambientMotes) {
        m.y -= m.vy * dt;
        if (m.y < -0.05) {
          m.y = 1.05;
          m.x = Math.random();
        }
      }
      if (this.screen === "title") {
        this.updateTitleDemo(dt);
        this.renderDynamicLayers();
        return;
      }
      if (this.screen !== "playing") {
        this.renderDynamicLayers();
        return;
      }
      this.pollGamepad();
      this.timeLeft -= dt;
      if (this.timeLeft <= 0) {
        this.timeLeft = 0;
        this.finishShift(true);
        this.renderDynamicLayers();
        return;
      }
      if (this.lockdownLeft > 0) {
        this.lockdownLeft = Math.max(0, this.lockdownLeft - dt);
      }
      const shiftElapsed = SHIFT_DURATION_SEC - this.timeLeft;
      const maxConcurrentCells = shiftElapsed < 18 ? 2 : shiftElapsed < 48 ? 3 : 4;
      const spawnInterval = shiftElapsed < 18 ? 3.2 : shiftElapsed < 48 ? 2.4 : 1.75;
      this.cellSpawnTimer -= dt;
      const activeCount = this.cells.filter((c) => !c.resolving).length;
      if (this.cellSpawnTimer <= 0 && activeCount < maxConcurrentCells) {
        this.spawnCell(this.pickCellTypeForPhase(shiftElapsed));
        this.cellSpawnTimer = spawnInterval;
      } else if (activeCount === 0) {
        this.spawnCell(this.pickCellTypeForPhase(shiftElapsed));
        this.cellSpawnTimer = spawnInterval;
      }
      if (shiftElapsed >= 14) {
        this.wasteSpawnTimer -= dt;
        if (this.wasteSpawnTimer <= 0 && this.wastes.length < 4) {
          this.spawnWasteParticle();
          this.wasteSpawnTimer = shiftElapsed < 48 ? 6.2 : 4.2;
        }
      }
      this.autoSelectFocusCell();
      for (let i = this.wastes.length - 1; i >= 0; i--) {
        const w = this.wastes[i];
        w.x += w.vx * dt;
        w.y += w.vy * dt;
        w.sprite.setPosition(w.x, w.y);
        w.sprite.rotation += w.rotSpeed * dt;
        if (w.x < -100 || w.x > this.viewW + 100 || w.y < -100 || w.y > this.viewH + 100) {
          w.sprite.destroy();
          this.wastes.splice(i, 1);
        }
      }
      const focused = this.getFocusedCell();
      this.beamBlocked = false;
      if (focused && this.lockdownLeft <= 0) {
        this.beamHitX = focused.x;
        this.beamHitY = focused.y;
        const blocker = this.findBeamBlockingWaste(focused);
        if (blocker) {
          this.beamBlocked = true;
          this.beamHitX = blocker.x;
          this.beamHitY = blocker.y;
        }
      }
      const scanRate = 1.9 * this.getScanSpeedMultiplier();
      for (let i = this.cells.length - 1; i >= 0; i--) {
        const c = this.cells[i];
        if (c.resolving) continue;
        const lerp = 1 - Math.exp(-7.5 * dt);
        c.x += (c.targetX - c.x) * lerp;
        c.y += (c.targetY - c.y) * lerp;
        const bobY = Math.sin(this.elapsedSec * 2.2 + c.id) * 2.5;
        c.sprite.setPosition(c.x, c.y + bobY);
        if (c.type === "mutated") {
          c.mutateTimer -= dt;
          if (c.mutateTimer <= 0) {
            c.showingViral = !c.showingViral;
            c.mutateTimer = c.mutateInterval;
            c.mutationFlash = 1;
          }
          if (c.mutationFlash > 0) {
            c.mutationFlash = Math.max(0, c.mutationFlash - dt * 2.8);
          }
        }
        if (c.id === this.focusedCellId && this.lockdownLeft <= 0 && !this.beamBlocked) {
          c.scanProgress = Math.min(1, c.scanProgress + scanRate * dt);
        }
        c.patienceLeft -= dt;
        if (c.patienceLeft <= 0) {
          this.handleCellTimeout(c);
        }
      }
      this.renderDynamicLayers();
      this.emitUIState();
    }
    updateTitleDemo(dt) {
      this.titleDemoTimer += dt;
      for (const c of this.cells) {
        const lerp = 1 - Math.exp(-5 * dt);
        c.x += (c.targetX - c.x) * lerp;
        c.y += (c.targetY - c.y) * lerp;
        c.sprite.setPosition(c.x, c.y + Math.sin(this.elapsedSec * 2 + c.id) * 3);
        c.scanProgress = 1;
        if (c.type === "mutated") {
          c.mutateTimer -= dt;
          if (c.mutateTimer <= 0) {
            c.showingViral = !c.showingViral;
            c.mutateTimer = 0.85;
            c.mutationFlash = 1;
          }
          if (c.mutationFlash > 0) c.mutationFlash = Math.max(0, c.mutationFlash - dt * 2.5);
        }
      }
      if (this.titleDemoTimer > 2.4 && this.cells.length > 0) {
        this.titleDemoTimer = 0;
        const idx = this.cells.findIndex((c) => c.id === this.focusedCellId);
        const next = this.cells[(idx + 1) % this.cells.length];
        this.focusedCellId = next.id;
      }
    }
    pickCellTypeForPhase(shiftElapsed) {
      const r = Math.random();
      if (shiftElapsed < 18) {
        return r < 0.5 ? "healthy" : "infected";
      }
      if (shiftElapsed < 42) {
        if (r < 0.36) return "healthy";
        if (r < 0.7) return "infected";
        return "hidden";
      }
      if (r < 0.28) return "healthy";
      if (r < 0.54) return "infected";
      if (r < 0.78) return "hidden";
      return "mutated";
    }
    spawnCell(type, forcedSlot, isDemo = false) {
      let slotIdx = forcedSlot ?? -1;
      if (slotIdx < 0) {
        const freeIndices = [];
        for (let i = 0; i < this.slots.length; i++) {
          if (this.slots[i].occupiedById === null) freeIndices.push(i);
        }
        if (freeIndices.length === 0) return;
        slotIdx = freeIndices[Math.floor(Math.random() * freeIndices.length)];
      }
      const slot = this.slots[slotIdx];
      const id = this.nextEntityId++;
      slot.occupiedById = id;
      const startX = slot.x + (slot.x < this.viewW / 2 ? -140 : 140);
      const startY = Math.max(40, slot.y - 90);
      const sprite = this.add.image(isDemo ? slot.x : startX, isDemo ? slot.y : startY, "cell_base");
      sprite.setScale(this.cellRadius * 2 / 248);
      sprite.setDepth(10);
      if (type === "hidden") {
        sprite.setTint(14207231);
      }
      const patienceMax = type === "mutated" ? 14.5 : type === "hidden" ? 12.5 : 13;
      const healthyShape = HEALTHY_SHAPES[Math.floor(Math.random() * HEALTHY_SHAPES.length)];
      const viralShape = VIRAL_SHAPES[Math.floor(Math.random() * VIRAL_SHAPES.length)];
      const entity = {
        id,
        slotIndex: slotIdx,
        sprite,
        x: isDemo ? slot.x : startX,
        y: isDemo ? slot.y : startY,
        targetX: slot.x,
        targetY: slot.y,
        radius: this.cellRadius,
        type,
        healthyShape,
        viralShape,
        showingViral: type === "infected" ? true : type === "mutated" ? Math.random() < 0.5 : false,
        mutateTimer: 0.75 + Math.random() * 0.25,
        mutateInterval: 0.72 + Math.random() * 0.22,
        mutationFlash: 0,
        scanProgress: isDemo ? 1 : 0,
        patienceLeft: patienceMax,
        patienceMax,
        resolving: false
      };
      this.cells.push(entity);
    }
    spawnWasteParticle() {
      const fromLeft = Math.random() < 0.5;
      const targetSlot = this.slots[Math.floor(Math.random() * this.slots.length)];
      const yBase = targetSlot ? targetSlot.y + (Math.random() - 0.3) * 90 : this.viewH * 0.5;
      const x = fromLeft ? -45 : this.viewW + 45;
      const speed = 58 + Math.random() * 44;
      const vx = fromLeft ? speed : -speed;
      const vy = (Math.random() - 0.5) * 18;
      const radius = import_phaser2.default.Math.Clamp(this.cellRadius * 0.52, 24, 38);
      const sprite = this.add.image(x, yBase, "waste_particle");
      sprite.setScale(radius * 2 / 240);
      sprite.setDepth(28);
      this.wastes.push({
        id: this.nextEntityId++,
        sprite,
        x,
        y: yBase,
        vx,
        vy,
        radius,
        rotSpeed: (Math.random() < 0.5 ? -1 : 1) * (0.4 + Math.random() * 0.7)
      });
    }
    findBeamBlockingWaste(cell) {
      const x1 = this.emitterX;
      const y1 = this.emitterY;
      const x2 = cell.x;
      const y2 = cell.y;
      const dx = x2 - x1;
      const dy = y2 - y1;
      const lenSq = dx * dx + dy * dy;
      if (lenSq < 1) return null;
      let closest = null;
      let bestT = Infinity;
      for (const w of this.wastes) {
        const t = import_phaser2.default.Math.Clamp(((w.x - x1) * dx + (w.y - y1) * dy) / lenSq, 0, 1);
        const px = x1 + t * dx;
        const py = y1 + t * dy;
        const dist = Math.hypot(w.x - px, w.y - py);
        if (dist <= w.radius + 14 && t < bestT) {
          bestT = t;
          closest = w;
        }
      }
      return closest;
    }
    handleDeskPointer(px, py, allowSelectCell) {
      if (this.tryClearWasteAt(px, py)) {
        return;
      }
      if (!allowSelectCell) return;
      for (const c of this.cells) {
        if (c.resolving) continue;
        const dist = Math.hypot(px - c.x, py - c.y);
        if (dist <= c.radius + 16) {
          if (this.focusedCellId !== c.id) {
            this.focusedCellId = c.id;
            this.callbacks.audio.playSfx("scan", { jitter: 0.06 });
            this.emitUIState();
          }
          return;
        }
      }
    }
    tryClearWasteAt(px, py) {
      for (let i = this.wastes.length - 1; i >= 0; i--) {
        const w = this.wastes[i];
        if (Math.hypot(px - w.x, py - w.y) <= w.radius + 20) {
          this.popWasteAtIndex(i);
          return true;
        }
      }
      return false;
    }
    clearNearestBlockingWaste() {
      const focused = this.getFocusedCell();
      if (focused) {
        const blocker = this.findBeamBlockingWaste(focused);
        if (blocker) {
          const idx = this.wastes.indexOf(blocker);
          if (idx >= 0) {
            this.popWasteAtIndex(idx);
            return;
          }
        }
      }
      if (this.wastes.length > 0) {
        this.popWasteAtIndex(0);
      }
    }
    clearAllWaste() {
      const count = this.wastes.length;
      while (this.wastes.length > 0) {
        this.popWasteAtIndex(this.wastes.length - 1);
      }
      return count;
    }
    popWasteAtIndex(index) {
      const w = this.wastes[index];
      if (!w) return;
      const { x, y } = w;
      w.sprite.destroy();
      this.wastes.splice(index, 1);
      this.score += 15 * this.getMultiplier();
      this.callbacks.audio.playSfx("waste_pop", { jitter: 0.12 });
      this.spawnBurstParticles(x, y, 16498468, 8);
      this.spawnFloatingText(x, y - 10, `+${15 * this.getMultiplier()}`, "#fbbf24");
      this.emitUIState();
    }
    cycleFocusedCell(dir) {
      const active = this.cells.filter((c) => !c.resolving);
      if (active.length === 0) return;
      const idx = active.findIndex((c) => c.id === this.focusedCellId);
      const nextIdx = idx < 0 ? 0 : (idx + dir + active.length) % active.length;
      this.focusedCellId = active[nextIdx].id;
      this.callbacks.audio.playSfx("scan", { jitter: 0.05 });
      this.emitUIState();
    }
    autoSelectFocusCell() {
      const current = this.getFocusedCell();
      if (current && !current.resolving) return;
      const active = this.cells.filter((c) => !c.resolving);
      if (active.length === 0) {
        this.focusedCellId = null;
        return;
      }
      active.sort((a, b) => a.patienceLeft - b.patienceLeft);
      this.focusedCellId = active[0].id;
    }
    getFocusedCell() {
      if (this.focusedCellId === null) return null;
      return this.cells.find((c) => c.id === this.focusedCellId && !c.resolving) ?? null;
    }
    issueVerdict(action) {
      if (this.screen !== "playing" || this.paused) return;
      this.callbacks.audio.unlockAndStartBgm();
      if (this.lockdownLeft > 0) {
        this.callbacks.audio.playSfx("lockdown", { volume: 0.45 });
        return;
      }
      const cell = this.getFocusedCell();
      if (!cell) return;
      const correctAction = cell.type === "healthy" ? "spare" : cell.type === "hidden" ? "nk" : "apoptosis";
      const isCorrect = action === correctAction;
      this.releaseCellSlot(cell);
      cell.resolving = true;
      if (isCorrect) {
        const prevMult = this.getMultiplier();
        this.streak += 1;
        this.bestStreak = Math.max(this.bestStreak, this.streak);
        this.cellsAudited += 1;
        const mult = this.getMultiplier();
        const basePoints = cell.type === "mutated" ? 150 : cell.type === "hidden" ? 130 : 100;
        const scanBonus = cell.scanProgress >= 0.98 ? 20 : 0;
        const gained = (basePoints + scanBonus) * mult;
        this.score += gained;
        if (this.score > this.highScore) {
          this.highScore = this.score;
          this.callbacks.onHighScoreChanged(this.highScore);
        }
        if (mult > prevMult) {
          this.callbacks.audio.playSfx("streak");
          this.callbacks.onBanner({
            text: `STREAK ${mult}x \u2014 SCAN SPEED BOOSTED!`,
            tone: "success",
            durationMs: 1400
          });
        }
        if (action === "spare") {
          this.callbacks.audio.playSfx("spare");
          this.animateSpareCell(cell, gained);
        } else if (action === "apoptosis") {
          this.callbacks.audio.playSfx("apoptosis");
          this.animateApoptosisCell(cell, gained);
        } else {
          this.callbacks.audio.playSfx("nk_call");
          this.animateNkStrikeCell(cell, gained);
        }
      } else {
        this.mistakes += 1;
        this.streak = 0;
        this.lives = Math.max(0, this.lives - 1);
        this.lockdownLeft = LOCKDOWN_DURATION_SEC;
        this.callbacks.audio.playSfx("lockdown");
        this.cameras.main.shake(220, 8e-3);
        const reason = this.describeMistake(cell.type, action);
        this.callbacks.onBanner({
          text: `${reason} \u2014 SCANNER LOCKDOWN!`,
          tone: "danger",
          durationMs: 2200
        });
        this.animateMistakeCell(cell);
        if (this.lives <= 0) {
          this.finishShift(false);
        }
      }
      this.autoSelectFocusCell();
      this.emitUIState();
    }
    describeMistake(cellType, action) {
      if (cellType === "healthy" && action === "apoptosis") {
        return "HEALTHY CELL DESTROYED";
      }
      if (cellType === "healthy" && action === "nk") {
        return "HEALTHY CELL TARGETED BY NK";
      }
      if (cellType === "hidden") {
        return "HIDDEN MHC-I REQUIRED NK CELL";
      }
      if (action === "spare") {
        return cellType === "mutated" ? "MUTATED VIRUS SPARED" : "VIRUS SPARED";
      }
      return "MHC-I VISIBLE \u2014 USE APOPTOSIS";
    }
    handleCellTimeout(cell) {
      this.releaseCellSlot(cell);
      cell.resolving = true;
      if (cell.type !== "healthy") {
        this.streak = 0;
        this.mistakes += 1;
        this.lives = Math.max(0, this.lives - 1);
        this.callbacks.audio.playSfx("lockdown");
        this.cameras.main.shake(180, 6e-3);
        this.callbacks.onBanner({
          text: "INFECTED CELL ESCAPED! -1 INTEGRITY",
          tone: "danger",
          durationMs: 1800
        });
        this.spawnFloatingText(cell.x, cell.y, "ESCAPED!", "#ff3b7f");
        if (this.lives <= 0) {
          this.removeCellEntity(cell);
          this.finishShift(false);
          return;
        }
      }
      this.tweens.add({
        targets: cell.sprite,
        alpha: 0,
        y: cell.y - 60,
        duration: 320,
        onComplete: () => this.removeCellEntity(cell)
      });
      this.autoSelectFocusCell();
    }
    releaseCellSlot(cell) {
      const slot = this.slots[cell.slotIndex];
      if (slot && slot.occupiedById === cell.id) {
        slot.occupiedById = null;
      }
      if (this.focusedCellId === cell.id) {
        this.focusedCellId = null;
      }
    }
    removeCellEntity(cell) {
      cell.sprite.destroy();
      const idx = this.cells.indexOf(cell);
      if (idx >= 0) this.cells.splice(idx, 1);
    }
    animateSpareCell(cell, points) {
      this.spawnFloatingText(cell.x, cell.y - 14, `CLEARED +${points}`, "#34d399");
      this.spawnBurstParticles(cell.x, cell.y, 3462041, 8);
      cell.sprite.setTint(7268279);
      this.tweens.add({
        targets: cell.sprite,
        y: cell.y - 90,
        alpha: 0,
        scale: cell.sprite.scale * 0.85,
        duration: 420,
        ease: "Cubic.easeOut",
        onComplete: () => this.removeCellEntity(cell)
      });
    }
    animateApoptosisCell(cell, points) {
      this.spawnFloatingText(cell.x, cell.y - 14, `APOPTOSIS +${points}`, "#ff85ae");
      const cx = cell.x;
      const cy = cell.y;
      for (let i = 0; i < 6; i++) {
        const a = Math.PI * 2 * i / 6;
        const body = this.add.graphics().setDepth(25);
        body.fillStyle(i % 2 === 0 ? 61695 : 16726911, 0.85);
        body.lineStyle(2, 16777215, 0.9);
        body.fillCircle(0, 0, 8);
        body.strokeCircle(0, 0, 8);
        body.setPosition(cx, cy);
        this.tweens.add({
          targets: body,
          x: cx + Math.cos(a) * (this.cellRadius * 0.95),
          y: cy + Math.sin(a) * (this.cellRadius * 0.95),
          scale: 0.15,
          alpha: 0,
          duration: 520,
          ease: "Quad.easeOut",
          onComplete: () => body.destroy()
        });
      }
      this.tweens.add({
        targets: cell.sprite,
        scale: 0.08,
        alpha: 0,
        duration: 360,
        ease: "Back.easeIn",
        onComplete: () => this.removeCellEntity(cell)
      });
    }
    animateNkStrikeCell(cell, points) {
      this.spawnFloatingText(cell.x, cell.y - 14, `NK STRIKE +${points}`, "#d8b4fe");
      const fromLeft = cell.x >= this.viewW / 2;
      const startX = fromLeft ? -70 : this.viewW + 70;
      const endX = fromLeft ? this.viewW + 90 : -90;
      const nk = this.add.image(startX, cell.y, "nk_cell").setDepth(32);
      nk.setScale(this.cellRadius * 1.55 / 200);
      if (!fromLeft) {
        nk.setFlipX(true);
      }
      const ring = this.add.graphics().setDepth(26);
      ring.setPosition(cell.x, cell.y);
      ring.lineStyle(4, 12616956, 0.95);
      ring.strokeCircle(0, 0, 14);
      this.tweens.add({
        targets: nk,
        x: cell.x,
        duration: 190,
        ease: "Cubic.easeOut",
        onComplete: () => {
          this.spawnBurstParticles(cell.x, cell.y, 12616956, 12);
          this.tweens.add({
            targets: ring,
            scale: 4.5,
            alpha: 0,
            duration: 340,
            ease: "Quad.easeOut",
            onComplete: () => ring.destroy()
          });
          this.tweens.add({
            targets: cell.sprite,
            scale: 0.1,
            alpha: 0,
            duration: 240,
            onComplete: () => this.removeCellEntity(cell)
          });
          this.tweens.add({
            targets: nk,
            x: endX,
            y: cell.y - 35,
            alpha: 0.2,
            duration: 280,
            ease: "Cubic.easeIn",
            onComplete: () => nk.destroy()
          });
        }
      });
    }
    animateMistakeCell(cell) {
      this.spawnFloatingText(cell.x, cell.y - 14, "WRONG VERDICT!", "#ff3358");
      cell.sprite.setTint(16724824).setTintMode(import_phaser2.default.TintModes.FILL);
      this.tweens.add({
        targets: cell.sprite,
        alpha: 0,
        scale: cell.sprite.scale * 1.25,
        duration: 320,
        onComplete: () => this.removeCellEntity(cell)
      });
    }
    spawnBurstParticles(x, y, color, count) {
      for (let i = 0; i < count; i++) {
        const a = Math.PI * 2 * i / count + Math.random() * 0.4;
        const dist = 28 + Math.random() * 34;
        const dot = this.add.graphics().setDepth(30);
        dot.fillStyle(color, 0.95);
        dot.fillCircle(0, 0, 3.5);
        dot.setPosition(x, y);
        this.tweens.add({
          targets: dot,
          x: x + Math.cos(a) * dist,
          y: y + Math.sin(a) * dist,
          alpha: 0,
          scale: 0.2,
          duration: 320 + Math.random() * 140,
          ease: "Quad.easeOut",
          onComplete: () => dot.destroy()
        });
      }
    }
    spawnFloatingText(x, y, text, color) {
      const label = this.add.text(x, y, text, {
        fontFamily: "Chakra Petch, sans-serif",
        fontSize: "18px",
        fontStyle: "bold",
        color,
        stroke: "#040b14",
        strokeThickness: 4
      }).setOrigin(0.5).setDepth(35);
      this.tweens.add({
        targets: label,
        y: y - 42,
        alpha: 0,
        duration: 750,
        ease: "Cubic.easeOut",
        onComplete: () => label.destroy()
      });
    }
    renderDynamicLayers() {
      this.ambientGraphics.clear();
      for (const m of this.ambientMotes) {
        this.ambientGraphics.fillStyle(61695, m.alpha);
        this.ambientGraphics.fillCircle(m.x * this.viewW, m.y * this.viewH, m.r);
      }
      for (const s of this.slots) {
        const occupied = s.occupiedById !== null;
        this.ambientGraphics.lineStyle(1.5, 61695, occupied ? 0.24 : 0.12);
        this.ambientGraphics.strokeCircle(s.x, s.y, this.cellRadius + 14);
      }
      this.beamGraphics.clear();
      const focused = this.getFocusedCell();
      if (this.screen === "playing" || this.screen === "title") {
        if (focused) {
          const tx = this.beamBlocked ? this.beamHitX : focused.x;
          const ty = this.beamBlocked ? this.beamHitY : focused.y;
          drawScannerBeam(
            this.beamGraphics,
            this.emitterX,
            this.emitterY,
            tx,
            ty,
            this.beamBlocked,
            this.lockdownLeft > 0,
            this.elapsedSec
          );
        } else {
          drawScannerBeam(
            this.beamGraphics,
            this.emitterX,
            this.emitterY,
            this.emitterX,
            this.emitterY - 60,
            false,
            this.lockdownLeft > 0,
            this.elapsedSec
          );
        }
      }
      this.overlayGraphics.clear();
      for (const c of this.cells) {
        if (c.resolving) continue;
        const bobY = Math.sin(this.elapsedSec * 2.2 + c.id) * 2.5;
        drawCellMhcWindow({
          g: this.overlayGraphics,
          x: c.x,
          y: c.y + bobY,
          radius: c.radius,
          cellType: c.type,
          healthyShape: c.healthyShape,
          viralShape: c.viralShape,
          showingViral: c.showingViral,
          mutationFlash: c.mutationFlash,
          scanProgress: c.scanProgress,
          focused: c.id === this.focusedCellId,
          beamBlocked: c.id === this.focusedCellId && this.beamBlocked,
          patienceRatio: c.patienceLeft / c.patienceMax,
          timeSec: this.elapsedSec
        });
      }
      this.lockdownOverlayGraphics.clear();
      if (this.lockdownLeft > 0 && this.screen === "playing") {
        const pulse = 0.22 + 0.14 * Math.sin(this.elapsedSec * 16);
        this.lockdownOverlayGraphics.lineStyle(10, 16724824, pulse);
        this.lockdownOverlayGraphics.strokeRect(5, 5, this.viewW - 10, this.viewH - 10);
      }
    }
    pollGamepad() {
      if (typeof navigator === "undefined" || !navigator.getGamepads) return;
      const pads = navigator.getGamepads();
      const pad = pads?.[0];
      if (!pad) return;
      const pressed = (idx) => {
        const now = Boolean(pad.buttons[idx]?.pressed);
        const prev = Boolean(this.prevGamepadButtons[idx]);
        this.prevGamepadButtons[idx] = now;
        return now && !prev;
      };
      if (pressed(0)) this.issueVerdict("spare");
      if (pressed(1)) this.issueVerdict("apoptosis");
      if (pressed(2)) this.issueVerdict("nk");
      if (pressed(3)) this.clearNearestBlockingWaste();
      if (pressed(4)) this.cycleFocusedCell(-1);
      if (pressed(5)) this.cycleFocusedCell(1);
    }
    finishShift(victory) {
      this.screen = "gameover";
      this.victory = victory;
      this.lockdownLeft = 0;
      if (this.score > this.highScore) {
        this.highScore = this.score;
        this.callbacks.onHighScoreChanged(this.highScore);
      }
      this.callbacks.audio.playSfx(victory ? "streak" : "lockdown");
      this.emitUIState();
    }
    emitUIState() {
      const focused = this.getFocusedCell();
      this.callbacks.onUIState({
        screen: this.screen,
        score: this.score,
        highScore: this.highScore,
        streak: this.streak,
        multiplier: this.getMultiplier(),
        lives: this.lives,
        maxLives: MAX_INTEGRITY,
        timeLeft: this.timeLeft,
        lockdownLeft: this.lockdownLeft,
        lockdownDuration: LOCKDOWN_DURATION_SEC,
        beamBlocked: this.beamBlocked,
        hasFocusedCell: Boolean(focused),
        focusedScanProgress: focused ? focused.scanProgress : 0,
        cellsAudited: this.cellsAudited,
        mistakes: this.mistakes,
        bestStreak: this.bestStreak,
        victory: this.victory
      });
    }
    getStateSnapshot() {
      const focused = this.getFocusedCell();
      return {
        screen: this.screen,
        score: this.score,
        highScore: this.highScore,
        lives: this.lives,
        maxLives: MAX_INTEGRITY,
        streak: this.streak,
        multiplier: this.getMultiplier(),
        timeLeft: Math.round(this.timeLeft * 100) / 100,
        lockdownLeft: Math.round(this.lockdownLeft * 100) / 100,
        beamBlocked: this.beamBlocked,
        cellsAudited: this.cellsAudited,
        mistakes: this.mistakes,
        bestStreak: this.bestStreak,
        activeCells: this.cells.filter((c) => !c.resolving).length,
        activeWaste: this.wastes.length,
        focusedCellType: focused ? focused.type : null,
        player: {
          x: Math.round(this.emitterX),
          y: Math.round(this.emitterY),
          scanning: Boolean(focused) && this.lockdownLeft <= 0 && !this.beamBlocked,
          lockedDown: this.lockdownLeft > 0
        }
      };
    }
  };

  // src/ui.ts
  var AuditUI = class {
    hudTop = document.getElementById("hud-top");
    hudBottom = document.getElementById("hud-bottom");
    titleOverlay = document.getElementById("title-overlay");
    gameoverOverlay = document.getElementById("gameover-overlay");
    scoreEl = document.getElementById("hud-score");
    streakPill = document.getElementById("hud-streak-pill");
    multEl = document.getElementById("hud-multiplier");
    streakCountEl = document.getElementById("hud-streak-count");
    timerEl = document.getElementById("hud-timer");
    integrityPips = Array.from(
      document.querySelectorAll("#integrity-pips .pip")
    );
    muteBtn = document.getElementById("btn-mute");
    statusBanner = document.getElementById("status-banner");
    scannerBar = document.getElementById("scanner-status-bar");
    scannerText = document.getElementById("scanner-status-text");
    lockdownWrap = document.getElementById("lockdown-progress-wrap");
    lockdownFill = document.getElementById("lockdown-progress-fill");
    btnSpare = document.getElementById("btn-spare");
    btnApoptosis = document.getElementById("btn-apoptosis");
    btnNk = document.getElementById("btn-nk");
    btnStart = document.getElementById("btn-start");
    btnRestart = document.getElementById("btn-restart");
    titleHighscoreEl = document.getElementById("title-highscore");
    titleControlHint = document.getElementById("title-control-hint");
    goTitleEl = document.getElementById("go-title");
    goEyebrowEl = document.getElementById("go-eyebrow");
    goRankEl = document.getElementById("go-rank");
    goScoreEl = document.getElementById("go-score");
    goHighscoreEl = document.getElementById("go-highscore");
    goAuditedEl = document.getElementById("go-audited");
    goStreakAccEl = document.getElementById("go-streak-acc");
    bannerTimer = null;
    lastScreen = null;
    ready = false;
    constructor(callbacks) {
      this.applyPointerCopy();
      this.btnStart.addEventListener("click", () => {
        if (!this.ready) return;
        callbacks.onStart();
      });
      this.btnRestart.addEventListener("click", () => {
        callbacks.onRestart();
      });
      this.btnSpare.addEventListener("click", () => callbacks.onVerdict("spare"));
      this.btnApoptosis.addEventListener("click", () => callbacks.onVerdict("apoptosis"));
      this.btnNk.addEventListener("click", () => callbacks.onVerdict("nk"));
      this.muteBtn.addEventListener("click", () => {
        const muted = callbacks.onToggleMute();
        this.setMutedVisual(muted);
      });
    }
    applyPointerCopy() {
      const isCoarse = typeof window !== "undefined" && window.matchMedia && window.matchMedia("(pointer: coarse)").matches;
      if (isCoarse) {
        this.titleControlHint.textContent = "Tap cells to focus scanner \u2022 Tap or swipe waste to clear beam \u2022 Tap verdict below";
      }
      const subs = document.querySelectorAll(".verdict-sub");
      subs.forEach((el) => {
        const text = isCoarse ? el.dataset.touch : el.dataset.desktop;
        if (text) el.textContent = text;
      });
    }
    markReady(muted) {
      this.ready = true;
      this.btnStart.disabled = false;
      this.btnStart.textContent = "BEGIN SHIFT";
      this.setMutedVisual(muted);
    }
    setMutedVisual(muted) {
      this.muteBtn.textContent = muted ? "MUTED" : "SFX ON";
      this.muteBtn.style.opacity = muted ? "0.65" : "1";
    }
    showBanner(payload) {
      if (this.bannerTimer !== null) {
        window.clearTimeout(this.bannerTimer);
        this.bannerTimer = null;
      }
      this.statusBanner.textContent = payload.text;
      this.statusBanner.className = "visible";
      if (payload.tone !== "info") {
        this.statusBanner.classList.add(payload.tone);
      }
      const duration = payload.durationMs ?? 1500;
      this.bannerTimer = window.setTimeout(() => {
        this.statusBanner.classList.remove("visible");
        this.bannerTimer = null;
      }, duration);
    }
    syncState(s) {
      if (s.screen !== this.lastScreen) {
        this.lastScreen = s.screen;
        this.titleOverlay.classList.toggle("hidden", s.screen !== "title");
        this.gameoverOverlay.classList.toggle("hidden", s.screen !== "gameover");
        this.hudTop.classList.toggle("hidden", s.screen !== "playing");
        this.hudBottom.classList.toggle("hidden", s.screen !== "playing");
        if (s.screen === "gameover") {
          this.populateGameOver(s);
        }
      }
      if (s.screen === "title") {
        this.titleHighscoreEl.textContent = `BEST SHIFT: ${s.highScore}`;
        return;
      }
      if (s.screen !== "playing") {
        return;
      }
      this.scoreEl.textContent = String(s.score);
      this.multEl.textContent = `${s.multiplier}x`;
      this.streakCountEl.textContent = s.streak > 0 ? `${s.streak} CHAIN` : "READY";
      this.streakPill.classList.toggle("boosted", s.multiplier >= 2);
      for (let i = 0; i < this.integrityPips.length; i++) {
        this.integrityPips[i].classList.toggle("lost", i >= s.lives);
      }
      const secs = Math.max(0, Math.ceil(s.timeLeft));
      const mm = String(Math.floor(secs / 60)).padStart(2, "0");
      const ss = String(secs % 60).padStart(2, "0");
      this.timerEl.textContent = `${mm}:${ss}`;
      this.timerEl.classList.toggle("urgent", secs <= 15);
      const locked = s.lockdownLeft > 0;
      this.scannerBar.classList.toggle("lockdown", locked);
      this.scannerBar.classList.toggle("blocked", !locked && s.beamBlocked);
      this.lockdownWrap.classList.toggle("hidden", !locked);
      if (locked) {
        this.scannerText.textContent = `SCANNER LOCKDOWN ${s.lockdownLeft.toFixed(1)}s`;
        const pct = Math.min(100, Math.max(0, s.lockdownLeft / Math.max(0.1, s.lockdownDuration) * 100));
        this.lockdownFill.style.width = `${pct}%`;
      } else if (s.beamBlocked) {
        this.scannerText.textContent = "BEAM BLOCKED \u2014 CLICK WASTE TO CLEAR";
      } else if (!s.hasFocusedCell) {
        this.scannerText.textContent = "AWAITING NEXT CELL ON DESK...";
      } else if (s.focusedScanProgress < 0.99) {
        const pct = Math.round(s.focusedScanProgress * 100);
        this.scannerText.textContent = `SCANNING MHC-I WINDOW... ${pct}%`;
      } else {
        this.scannerText.textContent = "MHC-I LOCKED \u2014 ISSUE VERDICT";
      }
      const canAct = !locked && s.hasFocusedCell;
      this.btnSpare.disabled = !canAct;
      this.btnApoptosis.disabled = !canAct;
      this.btnNk.disabled = !canAct;
    }
    populateGameOver(s) {
      const totalAttempts = s.cellsAudited + s.mistakes;
      const accuracy = totalAttempts > 0 ? Math.round(s.cellsAudited / totalAttempts * 100) : 100;
      this.goEyebrowEl.textContent = s.victory ? "IMMUNE SHIFT COMPLETED" : "CELLULAR BREACH DETECTED";
      this.goTitleEl.textContent = s.victory ? "SHIFT COMPLETE" : "AUDIT TERMINATED";
      this.goTitleEl.style.color = s.victory ? "#6ee7b7" : "#ff85ae";
      let rank = "C";
      if (s.victory && accuracy >= 92 && s.score >= 1800) rank = "S";
      else if (s.victory && accuracy >= 80 && s.score >= 1100) rank = "A";
      else if (s.victory || s.score >= 700) rank = "B";
      this.goRankEl.textContent = `RANK ${rank}`;
      this.goScoreEl.textContent = String(s.score);
      this.goHighscoreEl.textContent = String(s.highScore);
      this.goAuditedEl.textContent = String(s.cellsAudited);
      this.goStreakAccEl.textContent = `${s.bestStreak} / ${accuracy}%`;
    }
  };

  // src/main.ts
  async function bootstrap() {
    if (document.fonts && document.fonts.ready) {
      try {
        await document.fonts.ready;
      } catch {
      }
    }
    const audio = new AuditAudio();
    let highScore = await loadState("high_score", 0);
    if (!Number.isFinite(highScore) || highScore < 0) {
      highScore = 0;
    }
    const scene = new AuditScene();
    const ui = new AuditUI({
      onStart: () => scene.startShift(),
      onRestart: () => scene.startShift(),
      onVerdict: (action) => scene.issueVerdict(action),
      onToggleMute: () => audio.toggleMute()
    });
    scene.configure(
      {
        audio,
        onUIState: (state) => ui.syncState(state),
        onBanner: (banner) => ui.showBanner(banner),
        onHighScoreChanged: (nextHigh) => {
          highScore = Math.max(highScore, nextHigh);
          void saveState("high_score", highScore);
        },
        onReady: () => {
          ui.markReady(audio.isMuted());
        }
      },
      highScore
    );
    registerAutoSave(() => ({ high_score: highScore }), { intervalMs: 15e3 });
    const config = {
      type: import_phaser3.default.AUTO,
      parent: "game-container",
      backgroundColor: "#060d17",
      width: window.innerWidth || 1280,
      height: window.innerHeight || 720,
      scale: {
        mode: import_phaser3.default.Scale.RESIZE,
        autoCenter: import_phaser3.default.Scale.NO_CENTER
      },
      render: {
        antialias: true,
        mipmapFilter: "LINEAR_MIPMAP_LINEAR"
      },
      scene: [scene]
    };
    const game = new import_phaser3.default.Game(config);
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
        return scene.getStateSnapshot();
      },
      sim(seconds) {
        const steps = Math.max(1, Math.round(seconds * 60));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          scene.stepSimulation(dt);
        }
      },
      start() {
        scene.startShift();
      },
      restart() {
        scene.startShift();
      },
      pause() {
        scene.setPaused(true);
      },
      resume() {
        scene.setPaused(false);
      },
      issueVerdict(action) {
        scene.issueVerdict(action);
      },
      clearAllWaste() {
        return scene.clearAllWaste();
      }
    };
  }
  void bootstrap();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLVpjWWF4Uy9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uL3NyYy9tYWluLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0udHMiLCAiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpby50cyIsICIuLi9zcmMvYXVkaW8udHMiLCAiLi4vc3JjL3NjZW5lcy9BdWRpdFNjZW5lLnRzIiwgIi4uL3NyYy9wZXB0aWRlUmVuZGVyZXIudHMiLCAiLi4vc3JjL3VpLnRzIl0sCiAgInNvdXJjZXNDb250ZW50IjogWyJtb2R1bGUuZXhwb3J0cyA9IGdsb2JhbFRoaXMuUGhhc2VyO1xuIiwgImltcG9ydCBQaGFzZXIgZnJvbSAncGhhc2VyJztcbmltcG9ydCB7IGxvYWRTdGF0ZSwgcmVnaXN0ZXJBdXRvU2F2ZSwgc2F2ZVN0YXRlIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5pbXBvcnQgeyBBdWRpdEF1ZGlvIH0gZnJvbSAnLi9hdWRpbyc7XG5pbXBvcnQgeyBBdWRpdFNjZW5lIH0gZnJvbSAnLi9zY2VuZXMvQXVkaXRTY2VuZSc7XG5pbXBvcnQgeyBBdWRpdFVJIH0gZnJvbSAnLi91aSc7XG5pbXBvcnQgdHlwZSB7IFZlcmRpY3RBY3Rpb24gfSBmcm9tICcuL3R5cGVzJztcblxuYXN5bmMgZnVuY3Rpb24gYm9vdHN0cmFwKCk6IFByb21pc2U8dm9pZD4ge1xuICAvLyBXYWl0IGZvciBvZmZsaW5lIEBmb250LWZhY2UgZm9udHMgdG8gYmUgcmVhZHkgYmVmb3JlIHJlbmRlcmluZyBjYW52YXMgdGV4dFxuICBpZiAoZG9jdW1lbnQuZm9udHMgJiYgZG9jdW1lbnQuZm9udHMucmVhZHkpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgZG9jdW1lbnQuZm9udHMucmVhZHk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBQcm9jZWVkIGV2ZW4gaWYgZm9udCByZWFkeSByZWplY3RzIGluIGhlYWRsZXNzIGVudmlyb25tZW50c1xuICAgIH1cbiAgfVxuXG4gIGNvbnN0IGF1ZGlvID0gbmV3IEF1ZGl0QXVkaW8oKTtcbiAgbGV0IGhpZ2hTY29yZSA9IGF3YWl0IGxvYWRTdGF0ZTxudW1iZXI+KCdoaWdoX3Njb3JlJywgMCk7XG4gIGlmICghTnVtYmVyLmlzRmluaXRlKGhpZ2hTY29yZSkgfHwgaGlnaFNjb3JlIDwgMCkge1xuICAgIGhpZ2hTY29yZSA9IDA7XG4gIH1cblxuICBjb25zdCBzY2VuZSA9IG5ldyBBdWRpdFNjZW5lKCk7XG5cbiAgY29uc3QgdWkgPSBuZXcgQXVkaXRVSSh7XG4gICAgb25TdGFydDogKCkgPT4gc2NlbmUuc3RhcnRTaGlmdCgpLFxuICAgIG9uUmVzdGFydDogKCkgPT4gc2NlbmUuc3RhcnRTaGlmdCgpLFxuICAgIG9uVmVyZGljdDogKGFjdGlvbjogVmVyZGljdEFjdGlvbikgPT4gc2NlbmUuaXNzdWVWZXJkaWN0KGFjdGlvbiksXG4gICAgb25Ub2dnbGVNdXRlOiAoKSA9PiBhdWRpby50b2dnbGVNdXRlKCksXG4gIH0pO1xuXG4gIHNjZW5lLmNvbmZpZ3VyZShcbiAgICB7XG4gICAgICBhdWRpbyxcbiAgICAgIG9uVUlTdGF0ZTogKHN0YXRlKSA9PiB1aS5zeW5jU3RhdGUoc3RhdGUpLFxuICAgICAgb25CYW5uZXI6IChiYW5uZXIpID0+IHVpLnNob3dCYW5uZXIoYmFubmVyKSxcbiAgICAgIG9uSGlnaFNjb3JlQ2hhbmdlZDogKG5leHRIaWdoKSA9PiB7XG4gICAgICAgIGhpZ2hTY29yZSA9IE1hdGgubWF4KGhpZ2hTY29yZSwgbmV4dEhpZ2gpO1xuICAgICAgICB2b2lkIHNhdmVTdGF0ZSgnaGlnaF9zY29yZScsIGhpZ2hTY29yZSk7XG4gICAgICB9LFxuICAgICAgb25SZWFkeTogKCkgPT4ge1xuICAgICAgICB1aS5tYXJrUmVhZHkoYXVkaW8uaXNNdXRlZCgpKTtcbiAgICAgIH0sXG4gICAgfSxcbiAgICBoaWdoU2NvcmUsXG4gICk7XG5cbiAgLy8gQXV0by1zYXZlIGhpZ2ggc2NvcmUgb24gdGFiIGNsb3NlIC8gcGVyaW9kaWMgaW50ZXJ2YWxzXG4gIHJlZ2lzdGVyQXV0b1NhdmUoKCkgPT4gKHsgaGlnaF9zY29yZTogaGlnaFNjb3JlIH0pLCB7IGludGVydmFsTXM6IDE1MDAwIH0pO1xuXG4gIGNvbnN0IGNvbmZpZzogUGhhc2VyLlR5cGVzLkNvcmUuR2FtZUNvbmZpZyA9IHtcbiAgICB0eXBlOiBQaGFzZXIuQVVUTyxcbiAgICBwYXJlbnQ6ICdnYW1lLWNvbnRhaW5lcicsXG4gICAgYmFja2dyb3VuZENvbG9yOiAnIzA2MGQxNycsXG4gICAgd2lkdGg6IHdpbmRvdy5pbm5lcldpZHRoIHx8IDEyODAsXG4gICAgaGVpZ2h0OiB3aW5kb3cuaW5uZXJIZWlnaHQgfHwgNzIwLFxuICAgIHNjYWxlOiB7XG4gICAgICBtb2RlOiBQaGFzZXIuU2NhbGUuUkVTSVpFLFxuICAgICAgYXV0b0NlbnRlcjogUGhhc2VyLlNjYWxlLk5PX0NFTlRFUixcbiAgICB9LFxuICAgIHJlbmRlcjoge1xuICAgICAgYW50aWFsaWFzOiB0cnVlLFxuICAgICAgbWlwbWFwRmlsdGVyOiAnTElORUFSX01JUE1BUF9MSU5FQVInLFxuICAgIH0sXG4gICAgc2NlbmU6IFtzY2VuZV0sXG4gIH07XG5cbiAgY29uc3QgZ2FtZSA9IG5ldyBQaGFzZXIuR2FtZShjb25maWcpO1xuXG4gIC8vIEhhbmRsZSBXZWJHTCBjb250ZXh0IGxvc3MgZ3JhY2VmdWxseVxuICBnYW1lLmV2ZW50cy5vbmNlKCdyZWFkeScsICgpID0+IHtcbiAgICBjb25zdCBjYW52YXMgPSBnYW1lLmNhbnZhcztcbiAgICBpZiAoY2FudmFzKSB7XG4gICAgICBjYW52YXMuYWRkRXZlbnRMaXN0ZW5lcignd2ViZ2xjb250ZXh0bG9zdCcsIChldikgPT4ge1xuICAgICAgICBldi5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICBzY2VuZS5zZXRQYXVzZWQodHJ1ZSk7XG4gICAgICB9KTtcbiAgICAgIGNhbnZhcy5hZGRFdmVudExpc3RlbmVyKCd3ZWJnbGNvbnRleHRyZXN0b3JlZCcsICgpID0+IHtcbiAgICAgICAgc2NlbmUuc2V0UGF1c2VkKGZhbHNlKTtcbiAgICAgIH0pO1xuICAgIH1cbiAgfSk7XG5cbiAgLy8gRXhwb3NlIHR5cGVkIHdpbmRvdy5nYW1lIGhhbmRsZSBmb3IgZGV0ZXJtaW5pc3RpYyB0ZXN0aW5nICYgZGVidWdnaW5nXG4gIHdpbmRvdy5nYW1lID0ge1xuICAgIGdldCBzdGF0ZSgpIHtcbiAgICAgIHJldHVybiBzY2VuZS5nZXRTdGF0ZVNuYXBzaG90KCk7XG4gICAgfSxcbiAgICBzaW0oc2Vjb25kczogbnVtYmVyKSB7XG4gICAgICBjb25zdCBzdGVwcyA9IE1hdGgubWF4KDEsIE1hdGgucm91bmQoc2Vjb25kcyAqIDYwKSk7XG4gICAgICBjb25zdCBkdCA9IHNlY29uZHMgLyBzdGVwcztcbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgc3RlcHM7IGkrKykge1xuICAgICAgICBzY2VuZS5zdGVwU2ltdWxhdGlvbihkdCk7XG4gICAgICB9XG4gICAgfSxcbiAgICBzdGFydCgpIHtcbiAgICAgIHNjZW5lLnN0YXJ0U2hpZnQoKTtcbiAgICB9LFxuICAgIHJlc3RhcnQoKSB7XG4gICAgICBzY2VuZS5zdGFydFNoaWZ0KCk7XG4gICAgfSxcbiAgICBwYXVzZSgpIHtcbiAgICAgIHNjZW5lLnNldFBhdXNlZCh0cnVlKTtcbiAgICB9LFxuICAgIHJlc3VtZSgpIHtcbiAgICAgIHNjZW5lLnNldFBhdXNlZChmYWxzZSk7XG4gICAgfSxcbiAgICBpc3N1ZVZlcmRpY3QoYWN0aW9uOiBWZXJkaWN0QWN0aW9uKSB7XG4gICAgICBzY2VuZS5pc3N1ZVZlcmRpY3QoYWN0aW9uKTtcbiAgICB9LFxuICAgIGNsZWFyQWxsV2FzdGUoKSB7XG4gICAgICByZXR1cm4gc2NlbmUuY2xlYXJBbGxXYXN0ZSgpO1xuICAgIH0sXG4gIH07XG59XG5cbnZvaWQgYm9vdHN0cmFwKCk7XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IFBsYXRmb3JtIHN0b3JhZ2UsIGF1dG8tc2F2ZSwgYW5kIHRvdWNoLWdhbWVwYWQgaGVscGVycyBmb3JcbiAqIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIFdyYXBzIGB3aW5kb3cucGlsbG93Zm9ydD8uc3RvcmFnZWAgKHdpdGggYSBzYWZlIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrIGZvclxuICogbG9jYWwgcGxheXRlc3RzIGFuZCBzdGFuZGFsb25lIHByZXZpZXdzKSBhbmQgYHdpbmRvdy5waWxsb3dmb3J0Py5nYW1lcGFkYFxuICogc28gZ2FtZXMgZG8gbm90IG5lZWQgdG8gcmUtaW1wbGVtZW50IHBlcnNpc3RlbmNlIHBsdW1iaW5nIG9yIHJlYWQgU0RLIGAuZC50c2BcbiAqIGZpbGVzIG9uIGV2ZXJ5IGJ1aWxkLlxuICovXG5cbi8qKiBBIHRvdWNoLWdhbWVwYWQgYnV0dG9uIHNwZWMgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCB0eXBlIEdhbWVwYWRCdXR0b24gPSB0cnVlIHwgc3RyaW5nIHwge2xhYmVsOiBzdHJpbmc7IGtleTogc3RyaW5nfTtcblxuLyoqIFRvdWNoLWdhbWVwYWQgY29udHJvbCBsYXlvdXQgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgR2FtZXBhZENvbnRyb2xzIHtcbiAgZHBhZD86IHRydWUgfCAnYXJyb3dzJyB8ICd3YXNkJztcbiAgYT86IEdhbWVwYWRCdXR0b247XG4gIGI/OiBHYW1lcGFkQnV0dG9uO1xuICB4PzogR2FtZXBhZEJ1dHRvbjtcbiAgeT86IEdhbWVwYWRCdXR0b247XG4gIGxvb2s/OiAoZHg6IG51bWJlciwgZHk6IG51bWJlcikgPT4gdm9pZDtcbiAgem9vbT86IHRydWU7XG59XG5cbi8qKiBPcHRpb25zIGZvciByZWdpc3RlckF1dG9TYXZlKCksIG1hdGNoaW5nIGBwaWxsb3dmb3J0L3N0b3JhZ2UuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1dG9TYXZlT3B0aW9ucyB7XG4gIC8qKiBQZXJpb2RpYyBzYXZlIGludGVydmFsIGluIG1zIChkZWZhdWx0IDEwMDAwLCBtaW4gMTAwMDsgMCBkaXNhYmxlcykuICovXG4gIGludGVydmFsTXM/OiBudW1iZXI7XG4gIC8qKiBXaGVuIHNldCwgcGVyc2lzdHMgdGhlIGNhbGxiYWNrJ3MgcmV0dXJuIHZhbHVlIHVuZGVyIHRoaXMgc2luZ2xlIGtleS4gKi9cbiAga2V5Pzogc3RyaW5nO1xufVxuXG4vKiogQ2FsbGJhY2sgcGFzc2VkIHRvIHJlZ2lzdGVyQXV0b1NhdmUoKS4gKi9cbmV4cG9ydCB0eXBlIEF1dG9TYXZlQ2FsbGJhY2sgPSAoXG4gIHJlYXNvbjogc3RyaW5nLFxuKSA9PlxuICB8IFJlY29yZDxzdHJpbmcsIHVua25vd24+XG4gIHwgdW5rbm93blxuICB8IHZvaWRcbiAgfCBQcm9taXNlPFJlY29yZDxzdHJpbmcsIHVua25vd24+IHwgdW5rbm93biB8IHZvaWQ+O1xuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydFN0b3JhZ2Uge1xuICBnZXQ8VCA9IHVua25vd24+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU/OiBUKTogUHJvbWlzZTxUIHwgbnVsbD47XG4gIHNldDxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+O1xuICBkZWxldGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+O1xuICBvbkF1dG9TYXZlKGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLCBvcHRpb25zPzogQXV0b1NhdmVPcHRpb25zKTogKCkgPT4gdm9pZDtcbn1cblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRHbG9iYWwge1xuICBzdG9yYWdlPzogUGlsbG93Zm9ydFN0b3JhZ2U7XG4gIGdhbWVwYWQ/OiB7XG4gICAgc2V0Q29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkO1xuICB9O1xufVxuXG4vKipcbiAqIE1heCB0aW1lIChtcykgdG8gd2FpdCBmb3IgdGhlIHBhcmVudC1mcmFtZSBzdG9yYWdlIGJyaWRnZSBiZWZvcmUgZmFsbGluZyBiYWNrXG4gKiB0byBgbG9jYWxTdG9yYWdlYC4gUHJldmVudHMgMTVzIGZyZWV6ZXMgd2hlbiBhIGdhbWUgaXMgZW1iZWRkZWQgaW4gYW4gaWZyYW1lXG4gKiB3aXRob3V0IFBpbGxvd2ZvcnQncyBzdG9yYWdlIGhvc3QgKGUuZy4gWmlwbGluZSBTeFMgb3IgQ3Jvd2RQaXgpLlxuICovXG5jb25zdCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyA9IDIwMDA7XG5cbi8qKiBTdG9yYWdlIGluc3RhbmNlcyB0aGF0IHRpbWVkIG91dCB3aXRoIG5vIGhvc3QgcmVzcG9uZGVyIChjaXJjdWl0IGJyZWFrZXIpLiAqL1xuY29uc3QgdGltZWRPdXRTdG9yYWdlcyA9IG5ldyBXZWFrU2V0PFBpbGxvd2ZvcnRTdG9yYWdlPigpO1xuXG5mdW5jdGlvbiBnZXRQaWxsb3dmb3J0KCk6IFBpbGxvd2ZvcnRHbG9iYWwgfCB1bmRlZmluZWQge1xuICByZXR1cm4gKGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfSkucGlsbG93Zm9ydDtcbn1cblxuZnVuY3Rpb24gY2FsbEhvc3RTdG9yYWdlPFQ+KFxuICBzdG9yYWdlOiBQaWxsb3dmb3J0U3RvcmFnZSxcbiAgZm46ICgpID0+IFByb21pc2U8VD4sXG4pOiBQcm9taXNlPFQ+IHtcbiAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIFByb21pc2UucmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgfVxuICByZXR1cm4gbmV3IFByb21pc2U8VD4oKHJlc29sdmUsIHJlamVjdCkgPT4ge1xuICAgIGxldCBzZXR0bGVkID0gZmFsc2U7XG4gICAgY29uc3QgdGltZXIgPSBzZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgIGlmIChzZXR0bGVkKSByZXR1cm47XG4gICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgIHRpbWVkT3V0U3RvcmFnZXMuYWRkKHN0b3JhZ2UpO1xuICAgICAgY29uc29sZS53YXJuKFxuICAgICAgICAnW3dlYi1raXRdIGhvc3Qgc3RvcmFnZSB0aW1lZCBvdXQ7IGZhbGxpbmcgYmFjayB0byBsb2NhbFN0b3JhZ2UgZm9yIHRoaXMgc2Vzc2lvbi4nLFxuICAgICAgKTtcbiAgICAgIHJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gICAgfSwgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMpO1xuXG4gICAgUHJvbWlzZS5yZXNvbHZlKClcbiAgICAgIC50aGVuKGZuKVxuICAgICAgLnRoZW4oXG4gICAgICAgICh2YWx1ZSkgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlc29sdmUodmFsdWUpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICAgKGVycikgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlamVjdChlcnIpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICk7XG4gIH0pO1xufVxuXG5mdW5jdGlvbiByZWFkTG9jYWxTdG9yYWdlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBUIHtcbiAgdHJ5IHtcbiAgICBjb25zdCByYXcgPSBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uZ2V0SXRlbShrZXkpO1xuICAgIGlmIChyYXcgPT09IG51bGwgfHwgcmF3ID09PSB1bmRlZmluZWQpIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gICAgcmV0dXJuIEpTT04ucGFyc2UocmF3KSBhcyBUO1xuICB9IGNhdGNoIHtcbiAgICByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICB9XG59XG5cbmZ1bmN0aW9uIHdyaXRlTG9jYWxTdG9yYWdlKGtleTogc3RyaW5nLCB2YWx1ZTogdW5rbm93bik6IHZvaWQge1xuICB0cnkge1xuICAgIGlmICh2YWx1ZSA9PT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCBzZXJpYWxpemVkID0gSlNPTi5zdHJpbmdpZnkodmFsdWUpO1xuICAgIGlmIChzZXJpYWxpemVkICE9PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5zZXRJdGVtKGtleSwgc2VyaWFsaXplZCk7XG4gICAgfVxuICB9IGNhdGNoIHtcbiAgICAvLyBPcGFxdWUgYmxvYjogaWZyYW1lcyBhbmQgcXVvdGEgZXJyb3JzIHRocm93OyBpZ25vcmUgc2FmZWx5LlxuICB9XG59XG5cbi8qKlxuICogUmVhZHMgcGVyc2lzdGVkIEpTT04gZm9yIGBrZXlgLCBmYWxsaW5nIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAgYW5kIHRoZW5cbiAqIGBkZWZhdWx0VmFsdWVgIHdoZW4gbWlzc2luZyBvciB1bnJlYWRhYmxlLlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gbG9hZFN0YXRlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmdldCkge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCB2YWx1ZSA9IGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PlxuICAgICAgICBzdG9yYWdlLmdldDxUPihrZXksIGRlZmF1bHRWYWx1ZSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHZhbHVlID09PSBudWxsIHx8IHZhbHVlID09PSB1bmRlZmluZWQgPyBkZWZhdWx0VmFsdWUgOiB2YWx1ZTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHJldHVybiByZWFkTG9jYWxTdG9yYWdlKGtleSwgZGVmYXVsdFZhbHVlKTtcbn1cblxuLyoqXG4gKiBQZXJzaXN0cyBKU09OLXNlcmlhbGl6YWJsZSBgdmFsdWVgIHVuZGVyIGBrZXlgIHZpYSBwbGF0Zm9ybSBzdG9yYWdlLCBmYWxsaW5nXG4gKiBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgLiBOZXZlciB0aHJvd3Mgb24gc3RvcmFnZSB1bmF2YWlsYWJpbGl0eS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHNhdmVTdGF0ZTxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LnNldCkge1xuICAgIHRyeSB7XG4gICAgICByZXR1cm4gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2Uuc2V0KGtleSwgdmFsdWUpKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHdyaXRlTG9jYWxTdG9yYWdlKGtleSwgdmFsdWUpO1xuICByZXR1cm4gdmFsdWU7XG59XG5cbi8qKiBEZWxldGVzIGBrZXlgIGZyb20gcGxhdGZvcm0gc3RvcmFnZSAob3IgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2spLiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGRlbGV0ZVN0YXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5kZWxldGUpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2UuZGVsZXRlKGtleSkpO1xuICAgICAgcmV0dXJuO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgdHJ5IHtcbiAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaW4gb3BhcXVlIGlmcmFtZXMuXG4gIH1cbn1cblxuZnVuY3Rpb24gbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogdm9pZCB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICB3cml0ZUxvY2FsU3RvcmFnZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgZm9yIChjb25zdCBbaywgdl0gb2YgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPikpIHtcbiAgICAgIGlmICh2ICE9PSB1bmRlZmluZWQpIHdyaXRlTG9jYWxTdG9yYWdlKGssIHYpO1xuICAgIH1cbiAgfVxufVxuXG5hc3luYyBmdW5jdGlvbiBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IFByb21pc2U8dm9pZD4ge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgYXdhaXQgc2F2ZVN0YXRlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pXG4gICAgICAgIC5maWx0ZXIoKFssIHZdKSA9PiB2ICE9PSB1bmRlZmluZWQpXG4gICAgICAgIC5tYXAoKFtrLCB2XSkgPT4gc2F2ZVN0YXRlKGssIHYpKSxcbiAgICApO1xuICB9XG59XG5cbi8qKlxuICogUmVnaXN0ZXJzIGFuIGF1dG8tc2F2ZSBjYWxsYmFjayB1c2luZyBgcGlsbG93Zm9ydC5zdG9yYWdlLm9uQXV0b1NhdmVgIHdoZW5cbiAqIGF2YWlsYWJsZSwgb3IgZmFsbHMgYmFjayB0byBgdmlzaWJpbGl0eWNoYW5nZWAsIGBwYWdlaGlkZWAsIGFuZCBhIHBlcmlvZGljXG4gKiB0aW1lciB3cml0aW5nIHRocm91Z2ggYHNhdmVTdGF0ZWAuIFJldHVybnMgYHVuc3Vic2NyaWJlKClgLlxuICovXG5leHBvcnQgZnVuY3Rpb24gcmVnaXN0ZXJBdXRvU2F2ZShcbiAgY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyA9IHt9LFxuKTogKCkgPT4gdm9pZCB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5vbkF1dG9TYXZlICYmICF0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBzdG9yYWdlLm9uQXV0b1NhdmUoYXN5bmMgKHJlYXNvbikgPT4ge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgICAgICByZXR1cm4gdW5kZWZpbmVkO1xuICAgICAgfVxuICAgICAgLy8gTWlycm9yIHRvIGxvY2FsU3RvcmFnZSAoY2F1Z2h0IG5vLW9wIGluIHJlYWwgUGlsbG93Zm9ydCBnYW1lIGlmcmFtZXMpXG4gICAgICAvLyBzbyBob3N0bGVzcyBpZnJhbWVzIHN0aWxsIHBlcnNpc3QgaWYgbm8gZWFybGllciByZWFkIHRpbWVkIG91dCwgd2hpbGVcbiAgICAgIC8vIHJldHVybmluZyBgZGF0YWAgcHJlc2VydmVzIHN0b3JhZ2UuanMncyBzZXRCYXRjaCArIGZsdXNoSW1tZWRpYXRlLlxuICAgICAgbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShkYXRhLCBvcHRpb25zKTtcbiAgICAgIHJldHVybiBkYXRhO1xuICAgIH0sIG9wdGlvbnMpO1xuICB9XG5cbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGNvbnN0IHJ1biA9IGFzeW5jIChyZWFzb246IHN0cmluZykgPT4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIHRyeSB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICB9IGNhdGNoIChlcnJvcikge1xuICAgICAgY29uc29sZS5lcnJvcignW3dlYi1raXRdIGF1dG8tc2F2ZTonLCBlcnJvcik7XG4gICAgfVxuICB9O1xuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCBsaXN0ZW5lck9wdHMgPSB7c2lnbmFsOiBhYm9ydC5zaWduYWx9O1xuICBjb25zdCBkb2MgPSAoZ2xvYmFsVGhpcyBhcyB7ZG9jdW1lbnQ/OiBEb2N1bWVudH0pLmRvY3VtZW50O1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBkb2M/LmFkZEV2ZW50TGlzdGVuZXIoXG4gICAgJ3Zpc2liaWxpdHljaGFuZ2UnLFxuICAgICgpID0+IHtcbiAgICAgIGlmIChkb2M/LnZpc2liaWxpdHlTdGF0ZSA9PT0gJ2hpZGRlbicpIHZvaWQgcnVuKCd2aXNpYmlsaXR5Y2hhbmdlJyk7XG4gICAgfSxcbiAgICBsaXN0ZW5lck9wdHMsXG4gICk7XG4gIHdpbj8uYWRkRXZlbnRMaXN0ZW5lcigncGFnZWhpZGUnLCAoKSA9PiB2b2lkIHJ1bigncGFnZWhpZGUnKSwgbGlzdGVuZXJPcHRzKTtcblxuICBjb25zdCByYXdJbnRlcnZhbCA9IG9wdGlvbnMuaW50ZXJ2YWxNcyA/PyAxMDAwMDtcbiAgbGV0IHRpbWVyOiBSZXR1cm5UeXBlPHR5cGVvZiBzZXRJbnRlcnZhbD4gfCBudWxsID0gbnVsbDtcbiAgaWYgKE51bWJlci5pc0Zpbml0ZShyYXdJbnRlcnZhbCkgJiYgcmF3SW50ZXJ2YWwgPiAwKSB7XG4gICAgY29uc3QgY2xhbXBlZE1zID0gTWF0aC5tYXgoMTAwMCwgcmF3SW50ZXJ2YWwpO1xuICAgIHRpbWVyID0gc2V0SW50ZXJ2YWwoKCkgPT4gdm9pZCBydW4oJ2ludGVydmFsJyksIGNsYW1wZWRNcyk7XG4gIH1cblxuICByZXR1cm4gKCkgPT4ge1xuICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICBhYm9ydC5hYm9ydCgpO1xuICAgIGlmICh0aW1lciAhPT0gbnVsbCkgY2xlYXJJbnRlcnZhbCh0aW1lcik7XG4gIH07XG59XG5cbi8qKlxuICogU2hvd3Mgb3IgdXBkYXRlcyB0b3VjaCBjb250cm9scyBvbiBwaG9uZXMsIG9yIGhpZGVzIHRoZW0gd2hlbiBgbnVsbGAuXG4gKiBTYWZlIG5vLW9wIHdoZW4gdGhlIHRvdWNoLWdhbWVwYWQgc2NyaXB0IGlzIG5vdCBsb2FkZWQuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBzZXRUb3VjaENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgKFxuICAgICAgZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9XG4gICAgKS5waWxsb3dmb3J0Py5nYW1lcGFkPy5zZXRDb250cm9scyhjb250cm9scyk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpZiB0b3VjaC1nYW1lcGFkIGhvc3Qgc2NyaXB0IGlzIHVuYXZhaWxhYmxlLlxuICB9XG59XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IEVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gcGx1bWJpbmcgZm9yIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIEhhbmRsZXMgZmlyc3QtZ2VzdHVyZSBBdWRpb0NvbnRleHQgdW5sb2NrLCBpZnJhbWUtc2FmZSBgZmV0Y2goc3RyaW5nKWAgYXVkaW9cbiAqIGxvYWRpbmcsIGxvb3BpbmcgQkdNIHdpdGggY3Jvc3NmYWRlL3N0b3AsIHJhdGUtbGltaXRlZCBvbmUtc2hvdCBTRlgsIHZvbHVtZVxuICogYnVzZXMsIGFuZCBvcHRpb25hbCBtdXRlIHBlcnNpc3RlbmNlLiBDb250YWlucyBubyBwcmVzZXQgc291bmRzOyBleHBvc2VzXG4gKiBgY29udGV4dGAgYW5kIGBzZnhHYWluYC9gYmdtR2FpbmAgc28gZ2FtZXMgd2l0aCBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocyBjYW5cbiAqIGNvbm5lY3QgaW50byB0aGUgc2FtZSB1bmxvY2tlZCwgbXV0ZS1hd2FyZSBidXMuXG4gKi9cblxuaW1wb3J0IHtsb2FkU3RhdGUsIHNhdmVTdGF0ZX0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5cbi8qKiBPcHRpb25zIGZvciBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb09wdGlvbnMge1xuICAvKiogSW5pdGlhbCBCR00gYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuNS4gKi9cbiAgYmdtVm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBTRlggYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuOC4gKi9cbiAgc2Z4Vm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBtdXRlIHN0YXRlIChvdmVycmlkZGVuIGlmIGBtdXRlU3RvcmFnZUtleWAgaGFzIGEgc2F2ZWQgdmFsdWUpLiAqL1xuICBtdXRlZD86IGJvb2xlYW47XG4gIC8qKiBXaGVuIHNldCwgbG9hZHMgYW5kIHBlcnNpc3RzIHRoZSBtdXRlIGJvb2xlYW4gdW5kZXIgdGhpcyBzdG9yYWdlIGtleS4gKi9cbiAgbXV0ZVN0b3JhZ2VLZXk/OiBzdHJpbmc7XG4gIC8qKiBEZWZhdWx0IG1pbmltdW0gbXMgYmV0d2VlbiBpZGVudGljYWwgU0ZYIHBsYXlzLiBEZWZhdWx0IDQwLiAqL1xuICBkZWZhdWx0U2Z4TWluR2FwTXM/OiBudW1iZXI7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHN1cHBseWluZyBhIGZha2UgQXVkaW9Db250ZXh0LiAqL1xuICBjcmVhdGVDb250ZXh0PzogKCkgPT4gQXVkaW9Db250ZXh0O1xuICAvKiogVGVzdCBob29rIGZvciB0aGUgbW9ub3RvbmljIGNsb2NrIChtcykuIERlZmF1bHRzIHRvIGBwZXJmb3JtYW5jZS5ub3dgLiAqL1xuICBub3c/OiAoKSA9PiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5QmdtKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEJnbVBsYXlPcHRpb25zIHtcbiAgbG9vcD86IGJvb2xlYW47XG4gIC8qKiBQZXItdHJhY2sgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBPcHRpb25hbCBmYWRlLWluL291dCBkdXJhdGlvbiBpbiBtcy4gRGVmYXVsdCAwLiAqL1xuICBmYWRlTXM/OiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5U2Z4KCkuICovXG5leHBvcnQgaW50ZXJmYWNlIFNmeFBsYXlPcHRpb25zIHtcbiAgLyoqIFBlci1wbGF5IGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogQmFzZSBwbGF5YmFjayByYXRlLiBEZWZhdWx0IDEuICovXG4gIHJhdGU/OiBudW1iZXI7XG4gIC8qKiBSYW5kb20gXHUwMEIxIHBsYXliYWNrIHJhdGUgc3ByZWFkIChlLmcuIDAuMDggXHUyMTkyIFtyYXRlLTAuMDgsIHJhdGUrMC4wOF0pLiAqL1xuICBqaXR0ZXI/OiBudW1iZXI7XG4gIC8qKiBNaW5pbXVtIG1zIGJldHdlZW4gcGxheXMgb2YgdGhlIHNhbWUga2V5LiBEZWZhdWx0cyB0byBgZGVmYXVsdFNmeE1pbkdhcE1zYC4gKi9cbiAgbWluR2FwTXM/OiBudW1iZXI7XG59XG5cbi8qKiBIYW5kbGUgcmV0dXJuZWQgYnkgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9NYW5hZ2VyIHtcbiAgLyoqIFVubG9ja2VkIEF1ZGlvQ29udGV4dCAobnVsbCBiZWZvcmUgZmlyc3QgdW5sb2NrIG9yIHdoZW4gdW5zdXBwb3J0ZWQpLiAqL1xuICByZWFkb25seSBjb250ZXh0OiBBdWRpb0NvbnRleHQgfCBudWxsO1xuICAvKiogQkdNIGdhaW4gYnVzIGZvciBjdXN0b20gcm91dGluZy4gKi9cbiAgcmVhZG9ubHkgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogU0ZYIGdhaW4gYnVzIGZvciBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocy4gKi9cbiAgcmVhZG9ubHkgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogTGF6aWx5IGNyZWF0ZXMgYW5kIHJlc3VtZXMgdGhlIEF1ZGlvQ29udGV4dDsgc2FmZSB0byBjYWxsIHJlcGVhdGVkbHkuICovXG4gIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+O1xuICAvKiogUHJlbG9hZHMgbmFtZWQgYXVkaW8gVVJMcyBpbiBwYXJhbGxlbDsgbmV2ZXIgcmVqZWN0cyBvbiBtaXNzaW5nIGZpbGVzLiAqL1xuICBsb2FkKFxuICAgIHRyYWNrczogUmVjb3JkPHN0cmluZywgc3RyaW5nIHwgVVJMPixcbiAgKTogUHJvbWlzZTx7bG9hZGVkOiBzdHJpbmdbXTsgZmFpbGVkOiBzdHJpbmdbXX0+O1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBsb29waW5nIEJHTS4gKi9cbiAgcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogQmdtUGxheU9wdGlvbnMpOiB2b2lkO1xuICAvKiogU3RvcHMgYWN0aXZlIEJHTSAod2l0aCBvcHRpb25hbCBmYWRlLW91dCBpbiBtcykuICovXG4gIHN0b3BCZ20oZmFkZU1zPzogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgYSBvbmUtc2hvdCBTRlguICovXG4gIHBsYXlTZngoa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IFNmeFBsYXlPcHRpb25zKTogdm9pZDtcbiAgc2V0TXV0ZWQobXV0ZWQ6IGJvb2xlYW4pOiB2b2lkO1xuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW47XG4gIGlzTXV0ZWQoKTogYm9vbGVhbjtcbiAgc2V0QmdtVm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgc2V0U2Z4Vm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFN0b3BzIGF1ZGlvLCByZW1vdmVzIGdlc3R1cmUgbGlzdGVuZXJzLCBhbmQgY2xvc2VzIHRoZSBBdWRpb0NvbnRleHQuICovXG4gIGRpc3Bvc2UoKTogdm9pZDtcbn1cblxuZnVuY3Rpb24gY2xhbXAwMSh2OiBudW1iZXIpOiBudW1iZXIge1xuICByZXR1cm4gTnVtYmVyLmlzRmluaXRlKHYpID8gTWF0aC5taW4oMSwgTWF0aC5tYXgoMCwgdikpIDogMDtcbn1cblxuYXN5bmMgZnVuY3Rpb24gcmVhZFNhdmVkTXV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8Ym9vbGVhbiB8IG51bGw+IHtcbiAgY29uc3QgdmFsID0gYXdhaXQgbG9hZFN0YXRlPGJvb2xlYW4gfCBudWxsPihrZXksIG51bGwpO1xuICByZXR1cm4gdHlwZW9mIHZhbCA9PT0gJ2Jvb2xlYW4nID8gdmFsIDogbnVsbDtcbn1cblxuZnVuY3Rpb24gd3JpdGVTYXZlZE11dGUoa2V5OiBzdHJpbmcsIG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gIHZvaWQgc2F2ZVN0YXRlKGtleSwgbXV0ZWQpO1xufVxuXG4vKiogQ3JlYXRlcyBhbiBlbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIG1hbmFnZXIgd2l0aCBhdXRvbWF0aWMgZ2VzdHVyZSB1bmxvY2suICovXG5leHBvcnQgZnVuY3Rpb24gY3JlYXRlQXVkaW8ob3B0aW9uczogQXVkaW9PcHRpb25zID0ge30pOiBBdWRpb01hbmFnZXIge1xuICBsZXQgYmdtVm9sdW1lID0gY2xhbXAwMShvcHRpb25zLmJnbVZvbHVtZSA/PyAwLjUpO1xuICBsZXQgc2Z4Vm9sdW1lID0gY2xhbXAwMShvcHRpb25zLnNmeFZvbHVtZSA/PyAwLjgpO1xuICBsZXQgbXV0ZWQgPSBCb29sZWFuKG9wdGlvbnMubXV0ZWQgPz8gZmFsc2UpO1xuICBjb25zdCBtdXRlU3RvcmFnZUtleSA9IG9wdGlvbnMubXV0ZVN0b3JhZ2VLZXk7XG4gIGNvbnN0IGRlZmF1bHRTZnhNaW5HYXBNcyA9IE1hdGgubWF4KDAsIG9wdGlvbnMuZGVmYXVsdFNmeE1pbkdhcE1zID8/IDQwKTtcbiAgY29uc3Qgbm93ID0gb3B0aW9ucy5ub3cgPz8gKCgpID0+IHBlcmZvcm1hbmNlLm5vdygpKTtcblxuICBsZXQgY3R4OiBBdWRpb0NvbnRleHQgfCBudWxsID0gbnVsbDtcbiAgbGV0IG1hc3RlckdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGxldCBtdXRlRXhwbGljaXRseVNldCA9IGZhbHNlO1xuXG4gIGNvbnN0IHJhd0J5dGVzID0gbmV3IE1hcDxzdHJpbmcsIEFycmF5QnVmZmVyPigpO1xuICBjb25zdCBkZWNvZGVkID0gbmV3IE1hcDxzdHJpbmcsIEF1ZGlvQnVmZmVyPigpO1xuICBjb25zdCBwZW5kaW5nTG9hZHMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTx2b2lkPj4oKTtcbiAgY29uc3QgcmVnaXN0ZXJlZEtleXMgPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgY29uc3QgcGVuZGluZ0RlY29kZXMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+PigpO1xuICBjb25zdCBsYXN0U2Z4QXQgPSBuZXcgTWFwPHN0cmluZywgbnVtYmVyPigpO1xuXG4gIGxldCBjdXJyZW50QmdtOiB7XG4gICAga2V5OiBzdHJpbmc7XG4gICAgc291cmNlOiBBdWRpb0J1ZmZlclNvdXJjZU5vZGU7XG4gICAgZ2FpbjogR2Fpbk5vZGU7XG4gIH0gfCBudWxsID0gbnVsbDtcbiAgbGV0IHBlbmRpbmdCZ206IHtrZXk6IHN0cmluZzsgb3B0czogQmdtUGxheU9wdGlvbnN9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBsb2FkaW5nQmdtS2V5OiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdlbmVyYXRpb24gPSAwO1xuXG4gIGlmIChtdXRlU3RvcmFnZUtleSkge1xuICAgIHZvaWQgcmVhZFNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSkudGhlbigoc2F2ZWQpID0+IHtcbiAgICAgIGlmICghZGlzcG9zZWQgJiYgIW11dGVFeHBsaWNpdGx5U2V0ICYmIHNhdmVkICE9PSBudWxsKSB7XG4gICAgICAgIG11dGVkID0gc2F2ZWQ7XG4gICAgICAgIHN5bmNHYWlucygpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gc3luY0dhaW5zKCk6IHZvaWQge1xuICAgIGlmIChtYXN0ZXJHYWluKSBtYXN0ZXJHYWluLmdhaW4udmFsdWUgPSBtdXRlZCA/IDAgOiAxO1xuICAgIGlmIChiZ21HYWluKSBiZ21HYWluLmdhaW4udmFsdWUgPSBiZ21Wb2x1bWU7XG4gICAgaWYgKHNmeEdhaW4pIHNmeEdhaW4uZ2Fpbi52YWx1ZSA9IHNmeFZvbHVtZTtcbiAgfVxuXG4gIGZ1bmN0aW9uIGVuc3VyZUNvbnRleHQoKTogQXVkaW9Db250ZXh0IHwgbnVsbCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBpZiAoY3R4KSByZXR1cm4gY3R4O1xuICAgIGNvbnN0IGN0b3IgPVxuICAgICAgb3B0aW9ucy5jcmVhdGVDb250ZXh0ID8/XG4gICAgICAoKCkgPT4ge1xuICAgICAgICBjb25zdCBBdWRpb0N0eCA9XG4gICAgICAgICAgZ2xvYmFsVGhpcy5BdWRpb0NvbnRleHQgPz9cbiAgICAgICAgICAoZ2xvYmFsVGhpcyBhcyB7d2Via2l0QXVkaW9Db250ZXh0PzogdHlwZW9mIEF1ZGlvQ29udGV4dH0pXG4gICAgICAgICAgICAud2Via2l0QXVkaW9Db250ZXh0O1xuICAgICAgICBpZiAoIUF1ZGlvQ3R4KSB0aHJvdyBuZXcgRXJyb3IoJ0F1ZGlvQ29udGV4dCB1bmF2YWlsYWJsZScpO1xuICAgICAgICByZXR1cm4gbmV3IEF1ZGlvQ3R4KCk7XG4gICAgICB9KTtcbiAgICB0cnkge1xuICAgICAgY3R4ID0gY3RvcigpO1xuICAgICAgbWFzdGVyR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIHNmeEdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgc2Z4R2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgbWFzdGVyR2Fpbi5jb25uZWN0KGN0eC5kZXN0aW5hdGlvbik7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSBjYXRjaCB7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gZmV0Y2hCeXRlcyh1cmw6IHN0cmluZyB8IFVSTCk6IFByb21pc2U8QXJyYXlCdWZmZXIgfCBudWxsPiB7XG4gICAgdHJ5IHtcbiAgICAgIC8vIFBsYWluIHN0cmluZyBmZXRjaCgpIHdvcmtzIGluc2lkZSB0aGUgYmxvYjogcHJldmlldyBpZnJhbWUgYnJpZGdlLlxuICAgICAgY29uc3QgcmVzID0gYXdhaXQgZmV0Y2goU3RyaW5nKHVybCkpO1xuICAgICAgaWYgKCFyZXMub2spIHJldHVybiBudWxsO1xuICAgICAgcmV0dXJuIGF3YWl0IHJlcy5hcnJheUJ1ZmZlcigpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gcmVzb2x2ZUJ1ZmZlcihrZXlPclVybDogc3RyaW5nKTogUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGNvbnN0IGNhY2hlZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoY2FjaGVkKSByZXR1cm4gY2FjaGVkO1xuICAgIGNvbnN0IGluZmxpZ2h0ID0gcGVuZGluZ0RlY29kZXMuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoaW5mbGlnaHQpIHJldHVybiBpbmZsaWdodDtcblxuICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgdHJ5IHtcbiAgICAgICAgY29uc3QgcGVuZGluZ0xvYWQgPSBwZW5kaW5nTG9hZHMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKHBlbmRpbmdMb2FkKSB7XG4gICAgICAgICAgYXdhaXQgcGVuZGluZ0xvYWQ7XG4gICAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBhZnRlckxvYWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgICAgICAgaWYgKGFmdGVyTG9hZCkgcmV0dXJuIGFmdGVyTG9hZDtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuIG51bGw7XG4gICAgICAgIGxldCBieXRlcyA9IHJhd0J5dGVzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmICghYnl0ZXMpIHtcbiAgICAgICAgICBpZiAocmVnaXN0ZXJlZEtleXMuaGFzKGtleU9yVXJsKSkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgZmV0Y2hlZCA9IGF3YWl0IGZldGNoQnl0ZXMoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmICghZmV0Y2hlZCB8fCBkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgYnl0ZXMgPSBmZXRjaGVkO1xuICAgICAgICB9XG4gICAgICAgIC8vIFNsaWNlIHNvIGRlY29kZUF1ZGlvRGF0YSBkZXRhY2hpbmcgdGhlIGJ1ZmZlciBkb2VzIG5vdCBjb3JydXB0IGNhY2hlLlxuICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBhdWRpb0N0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICBkZWNvZGVkLnNldChrZXlPclVybCwgYnVmKTtcbiAgICAgICAgcmV0dXJuIGJ1ZjtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgIH0gZmluYWxseSB7XG4gICAgICAgIHBlbmRpbmdEZWNvZGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICB9XG4gICAgfSkoKTtcbiAgICBwZW5kaW5nRGVjb2Rlcy5zZXQoa2V5T3JVcmwsIHRhc2spO1xuICAgIHJldHVybiB0YXNrO1xuICB9XG5cbiAgZnVuY3Rpb24gc3RvcEJnbShmYWRlTXMgPSAwKTogdm9pZCB7XG4gICAgYmdtR2VuZXJhdGlvbisrO1xuICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgIGlmICghY3VycmVudEJnbSkgcmV0dXJuO1xuICAgIGNvbnN0IGFjdGl2ZSA9IGN1cnJlbnRCZ207XG4gICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgdHJ5IHtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGN0eCAmJiBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uY2FuY2VsU2NoZWR1bGVkVmFsdWVzPy4odCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LihhY3RpdmUuZ2Fpbi5nYWluLnZhbHVlLCB0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCh0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AoKTtcbiAgICAgIH1cbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIFNvdXJjZSBtYXkgYWxyZWFkeSBoYXZlIGVuZGVkLlxuICAgIH1cbiAgfVxuXG4gIGZ1bmN0aW9uIHN0YXJ0QmdtTm93KGtleTogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucywgZ2VuOiBudW1iZXIpOiB2b2lkIHtcbiAgICBsb2FkaW5nQmdtS2V5ID0ga2V5O1xuICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXkpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgaWYgKGdlbiA9PT0gYmdtR2VuZXJhdGlvbiAmJiBsb2FkaW5nQmdtS2V5ID09PSBrZXkpIHtcbiAgICAgICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgICB9XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgZ2VuICE9PSBiZ21HZW5lcmF0aW9uIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhYmdtR2Fpbikge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAoY3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgICBwZW5kaW5nQmdtID0ge2tleSwgb3B0c307XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgY29uc3QgdGFyZ2V0Vm9sID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICBzb3VyY2UubG9vcCA9IG9wdHMubG9vcCA/PyB0cnVlO1xuICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3QoYmdtR2Fpbik7XG4gICAgICBjb25zdCBmYWRlTXMgPSBNYXRoLm1heCgwLCBvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LigwLCB0KTtcbiAgICAgICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKHRhcmdldFZvbCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gdGFyZ2V0Vm9sO1xuICAgICAgfVxuICAgICAgc291cmNlLm9uZW5kZWQgPSAoKSA9PiB7XG4gICAgICAgIGlmIChjdXJyZW50QmdtPy5zb3VyY2UgPT09IHNvdXJjZSkge1xuICAgICAgICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgICAgICB9XG4gICAgICB9O1xuICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICBjdXJyZW50QmdtID0ge2tleSwgc291cmNlLCBnYWlufTtcbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMgPSB7fSk6IHZvaWQge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGlmIChjdXJyZW50QmdtPy5rZXkgPT09IGtleU9yVXJsIHx8IGxvYWRpbmdCZ21LZXkgPT09IGtleU9yVXJsKSByZXR1cm47XG4gICAgc3RvcEJnbShvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICBjb25zdCBnZW4gPSArK2JnbUdlbmVyYXRpb247XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHBlbmRpbmdCZ20gPSB7a2V5OiBrZXlPclVybCwgb3B0c307XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHN0YXJ0QmdtTm93KGtleU9yVXJsLCBvcHRzLCBnZW4pO1xuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gdW5sb2NrKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHgpIHJldHVybjtcbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICB0cnkge1xuICAgICAgICBhd2FpdCBhdWRpb0N0eC5yZXN1bWUoKTtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgfVxuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3J1bm5pbmcnKSB7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgaWYgKHBlbmRpbmdCZ20gJiYgIWRpc3Bvc2VkKSB7XG4gICAgICAgIGNvbnN0IHtrZXksIG9wdHN9ID0gcGVuZGluZ0JnbTtcbiAgICAgICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgICAgIHN0YXJ0QmdtTm93KGtleSwgb3B0cywgYmdtR2VuZXJhdGlvbik7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGlmICh3aW4/LmFkZEV2ZW50TGlzdGVuZXIpIHtcbiAgICBjb25zdCBvbkdlc3R1cmUgPSAoKSA9PiB7XG4gICAgICB2b2lkIHVubG9jaygpO1xuICAgIH07XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gIH1cblxuICByZXR1cm4ge1xuICAgIGdldCBjb250ZXh0KCkge1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9LFxuICAgIGdldCBiZ21HYWluKCkge1xuICAgICAgcmV0dXJuIGJnbUdhaW47XG4gICAgfSxcbiAgICBnZXQgc2Z4R2FpbigpIHtcbiAgICAgIHJldHVybiBzZnhHYWluO1xuICAgIH0sXG4gICAgdW5sb2NrLFxuICAgIGFzeW5jIGxvYWQodHJhY2tzKSB7XG4gICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiB7bG9hZGVkOiBbXSwgZmFpbGVkOiBPYmplY3Qua2V5cyh0cmFja3MpfTtcbiAgICAgIGNvbnN0IGxvYWRlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGNvbnN0IGZhaWxlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgICBPYmplY3QuZW50cmllcyh0cmFja3MpLm1hcCgoW2tleSwgdXJsXSkgPT4ge1xuICAgICAgICAgIHJlZ2lzdGVyZWRLZXlzLmFkZChrZXkpO1xuICAgICAgICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgICAgICAgY29uc3QgYnl0ZXMgPSBhd2FpdCBmZXRjaEJ5dGVzKHVybCk7XG4gICAgICAgICAgICBpZiAoIWJ5dGVzIHx8IGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGlmIChjdHgpIHtcbiAgICAgICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBjdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgICAgICAgICBpZiAoZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIGRlY29kZWQuc2V0KGtleSwgYnVmKTtcbiAgICAgICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfSBjYXRjaCB7XG4gICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHJhd0J5dGVzLnNldChrZXksIGJ5dGVzKTtcbiAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgfSkoKTtcbiAgICAgICAgICBjb25zdCB0cmFja2VkID0gdGFzay5maW5hbGx5KCgpID0+IHtcbiAgICAgICAgICAgIGlmIChwZW5kaW5nTG9hZHMuZ2V0KGtleSkgPT09IHRyYWNrZWQpIHtcbiAgICAgICAgICAgICAgcGVuZGluZ0xvYWRzLmRlbGV0ZShrZXkpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH0pO1xuICAgICAgICAgIHBlbmRpbmdMb2Fkcy5zZXQoa2V5LCB0cmFja2VkKTtcbiAgICAgICAgICByZXR1cm4gdHJhY2tlZDtcbiAgICAgICAgfSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHtsb2FkZWQsIGZhaWxlZH07XG4gICAgfSxcbiAgICBwbGF5QmdtLFxuICAgIHN0b3BCZ20sXG4gICAgcGxheVNmeChrZXlPclVybCwgb3B0cyA9IHt9KSB7XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQpIHJldHVybjtcbiAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcgfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgIGNvbnN0IG1pbkdhcCA9IG9wdHMubWluR2FwTXMgPz8gZGVmYXVsdFNmeE1pbkdhcE1zO1xuICAgICAgY29uc3QgdCA9IG5vdygpO1xuICAgICAgY29uc3QgcHJldiA9IGxhc3RTZnhBdC5nZXQoa2V5T3JVcmwpO1xuICAgICAgaWYgKG1pbkdhcCA+IDAgJiYgcHJldiAhPT0gdW5kZWZpbmVkICYmIHQgLSBwcmV2IDwgbWluR2FwKSByZXR1cm47XG4gICAgICBsYXN0U2Z4QXQuc2V0KGtleU9yVXJsLCB0KTtcblxuICAgICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleU9yVXJsKS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgICBjb25zdCBiYXNlUmF0ZSA9IG9wdHMucmF0ZSA/PyAxO1xuICAgICAgICBjb25zdCBqaXR0ZXIgPSBvcHRzLmppdHRlciA/PyAwO1xuICAgICAgICBpZiAoc291cmNlLnBsYXliYWNrUmF0ZSkge1xuICAgICAgICAgIHNvdXJjZS5wbGF5YmFja1JhdGUudmFsdWUgPVxuICAgICAgICAgICAgaml0dGVyID4gMFxuICAgICAgICAgICAgICA/IE1hdGgubWF4KDAuMjUsIGJhc2VSYXRlICsgKE1hdGgucmFuZG9tKCkgKiAyIC0gMSkgKiBqaXR0ZXIpXG4gICAgICAgICAgICAgIDogYmFzZVJhdGU7XG4gICAgICAgIH1cbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICAgIGdhaW4uY29ubmVjdChzZnhHYWluKTtcbiAgICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICB9KTtcbiAgICB9LFxuICAgIHNldE11dGVkKG5leHQpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gQm9vbGVhbihuZXh0KTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgIH0sXG4gICAgdG9nZ2xlTXV0ZSgpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gIW11dGVkO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgICByZXR1cm4gbXV0ZWQ7XG4gICAgfSxcbiAgICBpc011dGVkOiAoKSA9PiBtdXRlZCxcbiAgICBzZXRCZ21Wb2x1bWUodm9sdW1lKSB7XG4gICAgICBiZ21Wb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIHNldFNmeFZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIHNmeFZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgZGlzcG9zZSgpIHtcbiAgICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICAgIHN0b3BCZ20oKTtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBjb25zdCB0b0Nsb3NlID0gY3R4O1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIG1hc3RlckdhaW4gPSBudWxsO1xuICAgICAgYmdtR2FpbiA9IG51bGw7XG4gICAgICBzZnhHYWluID0gbnVsbDtcbiAgICAgIHZvaWQgdG9DbG9zZT8uY2xvc2U/LigpLmNhdGNoKCgpID0+IHt9KTtcbiAgICB9LFxuICB9O1xufVxuIiwgImltcG9ydCB7IGNyZWF0ZUF1ZGlvLCB0eXBlIEF1ZGlvTWFuYWdlciB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvYXVkaW8nO1xuXG5leHBvcnQgdHlwZSBTZnhLZXkgPVxuICB8ICdzY2FuJ1xuICB8ICdzcGFyZSdcbiAgfCAnYXBvcHRvc2lzJ1xuICB8ICdua19jYWxsJ1xuICB8ICdsb2NrZG93bidcbiAgfCAnd2FzdGVfcG9wJ1xuICB8ICdzdHJlYWsnXG4gIHwgJ2NsaWNrJztcblxuY29uc3QgVFJBQ0tTOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmc+ID0ge1xuICBiZ21fbGFiOiAnYXNzZXRzL2F1ZGlvL2JnbV9sYWIubXAzJyxcbiAgc2NhbjogJ2Fzc2V0cy9hdWRpby9zZnhfc2Nhbi53YXYnLFxuICBzcGFyZTogJ2Fzc2V0cy9hdWRpby9zZnhfc3BhcmUud2F2JyxcbiAgYXBvcHRvc2lzOiAnYXNzZXRzL2F1ZGlvL3NmeF9hcG9wdG9zaXMud2F2JyxcbiAgbmtfY2FsbDogJ2Fzc2V0cy9hdWRpby9zZnhfbmtfY2FsbC53YXYnLFxuICBsb2NrZG93bjogJ2Fzc2V0cy9hdWRpby9zZnhfbG9ja2Rvd24ud2F2JyxcbiAgd2FzdGVfcG9wOiAnYXNzZXRzL2F1ZGlvL3NmeF93YXN0ZV9wb3Aud2F2JyxcbiAgc3RyZWFrOiAnYXNzZXRzL2F1ZGlvL3NmeF9zdHJlYWsud2F2JyxcbiAgY2xpY2s6ICdhc3NldHMvYXVkaW8vc2Z4X2NsaWNrLndhdicsXG59O1xuXG5leHBvcnQgY2xhc3MgQXVkaXRBdWRpbyB7XG4gIHByaXZhdGUgcmVhZG9ubHkgbWFuYWdlcjogQXVkaW9NYW5hZ2VyO1xuICBwcml2YXRlIGxvYWRlZCA9IGZhbHNlO1xuICBwcml2YXRlIGJnbVN0YXJ0ZWQgPSBmYWxzZTtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICB0aGlzLm1hbmFnZXIgPSBjcmVhdGVBdWRpbyh7XG4gICAgICBiZ21Wb2x1bWU6IDAuMzQsXG4gICAgICBzZnhWb2x1bWU6IDAuNzIsXG4gICAgICBtdXRlU3RvcmFnZUtleTogJ2tpbGxlcl90X2NlbGxfYXVkaXRfbXV0ZWQnLFxuICAgICAgZGVmYXVsdFNmeE1pbkdhcE1zOiA0NSxcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyB1bmxvY2tBbmRTdGFydEJnbSgpOiB2b2lkIHtcbiAgICB0aGlzLm1hbmFnZXIudW5sb2NrKCk7XG4gICAgaWYgKCF0aGlzLmxvYWRlZCkge1xuICAgICAgdGhpcy5sb2FkZWQgPSB0cnVlO1xuICAgICAgdm9pZCB0aGlzLm1hbmFnZXIubG9hZChUUkFDS1MpLnRoZW4oKCkgPT4ge1xuICAgICAgICBpZiAoIXRoaXMuYmdtU3RhcnRlZCkge1xuICAgICAgICAgIHRoaXMuYmdtU3RhcnRlZCA9IHRydWU7XG4gICAgICAgICAgdGhpcy5tYW5hZ2VyLnBsYXlCZ20oJ2JnbV9sYWInLCB7IGxvb3A6IHRydWUsIHZvbHVtZTogMC4zNCwgZmFkZU1zOiA2MDAgfSk7XG4gICAgICAgIH1cbiAgICAgIH0pO1xuICAgIH0gZWxzZSBpZiAoIXRoaXMuYmdtU3RhcnRlZCkge1xuICAgICAgdGhpcy5iZ21TdGFydGVkID0gdHJ1ZTtcbiAgICAgIHRoaXMubWFuYWdlci5wbGF5QmdtKCdiZ21fbGFiJywgeyBsb29wOiB0cnVlLCB2b2x1bWU6IDAuMzQsIGZhZGVNczogNjAwIH0pO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBwbGF5U2Z4KGtleTogU2Z4S2V5LCBvcHRzPzogeyB2b2x1bWU/OiBudW1iZXI7IHJhdGU/OiBudW1iZXI7IGppdHRlcj86IG51bWJlciB9KTogdm9pZCB7XG4gICAgdGhpcy5tYW5hZ2VyLnBsYXlTZngoa2V5LCBvcHRzKTtcbiAgfVxuXG4gIHB1YmxpYyB0b2dnbGVNdXRlKCk6IGJvb2xlYW4ge1xuICAgIHRoaXMubWFuYWdlci51bmxvY2soKTtcbiAgICB0aGlzLm1hbmFnZXIudG9nZ2xlTXV0ZSgpO1xuICAgIHJldHVybiB0aGlzLm1hbmFnZXIuaXNNdXRlZCgpO1xuICB9XG5cbiAgcHVibGljIGlzTXV0ZWQoKTogYm9vbGVhbiB7XG4gICAgcmV0dXJuIHRoaXMubWFuYWdlci5pc011dGVkKCk7XG4gIH1cbn1cbiIsICJpbXBvcnQgUGhhc2VyIGZyb20gJ3BoYXNlcic7XG5pbXBvcnQgeyBkcmF3Q2VsbE1oY1dpbmRvdywgZHJhd1NjYW5uZXJCZWFtIH0gZnJvbSAnLi4vcGVwdGlkZVJlbmRlcmVyJztcbmltcG9ydCB0eXBlIHsgQXVkaXRBdWRpbyB9IGZyb20gJy4uL2F1ZGlvJztcbmltcG9ydCB0eXBlIHtcbiAgQmFubmVyUGF5bG9hZCxcbiAgQ2VsbFR5cGUsXG4gIEdhbWVTY3JlZW4sXG4gIEdhbWVTdGF0ZVNuYXBzaG90LFxuICBIZWFsdGh5U2hhcGUsXG4gIFVJU3RhdGVQYXlsb2FkLFxuICBWZXJkaWN0QWN0aW9uLFxuICBWaXJhbFNoYXBlLFxufSBmcm9tICcuLi90eXBlcyc7XG5cbmludGVyZmFjZSBEZXNrU2xvdCB7XG4gIHg6IG51bWJlcjtcbiAgeTogbnVtYmVyO1xuICBvY2N1cGllZEJ5SWQ6IG51bWJlciB8IG51bGw7XG59XG5cbmludGVyZmFjZSBDZWxsRW50aXR5IHtcbiAgaWQ6IG51bWJlcjtcbiAgc2xvdEluZGV4OiBudW1iZXI7XG4gIHNwcml0ZTogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICB4OiBudW1iZXI7XG4gIHk6IG51bWJlcjtcbiAgdGFyZ2V0WDogbnVtYmVyO1xuICB0YXJnZXRZOiBudW1iZXI7XG4gIHJhZGl1czogbnVtYmVyO1xuICB0eXBlOiBDZWxsVHlwZTtcbiAgaGVhbHRoeVNoYXBlOiBIZWFsdGh5U2hhcGU7XG4gIHZpcmFsU2hhcGU6IFZpcmFsU2hhcGU7XG4gIHNob3dpbmdWaXJhbDogYm9vbGVhbjtcbiAgbXV0YXRlVGltZXI6IG51bWJlcjtcbiAgbXV0YXRlSW50ZXJ2YWw6IG51bWJlcjtcbiAgbXV0YXRpb25GbGFzaDogbnVtYmVyO1xuICBzY2FuUHJvZ3Jlc3M6IG51bWJlcjtcbiAgcGF0aWVuY2VMZWZ0OiBudW1iZXI7XG4gIHBhdGllbmNlTWF4OiBudW1iZXI7XG4gIHJlc29sdmluZzogYm9vbGVhbjtcbn1cblxuaW50ZXJmYWNlIFdhc3RlRW50aXR5IHtcbiAgaWQ6IG51bWJlcjtcbiAgc3ByaXRlOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHg6IG51bWJlcjtcbiAgeTogbnVtYmVyO1xuICB2eDogbnVtYmVyO1xuICB2eTogbnVtYmVyO1xuICByYWRpdXM6IG51bWJlcjtcbiAgcm90U3BlZWQ6IG51bWJlcjtcbn1cblxuaW50ZXJmYWNlIEFtYmllbnRNb3RlIHtcbiAgeDogbnVtYmVyO1xuICB5OiBudW1iZXI7XG4gIHI6IG51bWJlcjtcbiAgdnk6IG51bWJlcjtcbiAgYWxwaGE6IG51bWJlcjtcbn1cblxuY29uc3QgU0hJRlRfRFVSQVRJT05fU0VDID0gOTA7XG5jb25zdCBNQVhfSU5URUdSSVRZID0gNTtcbmNvbnN0IExPQ0tET1dOX0RVUkFUSU9OX1NFQyA9IDIuNjtcbmNvbnN0IEhFQUxUSFlfU0hBUEVTOiBIZWFsdGh5U2hhcGVbXSA9IFsnaGV4JywgJ2NpcmNsZScsICdkaWFtb25kJ107XG5jb25zdCBWSVJBTF9TSEFQRVM6IFZpcmFsU2hhcGVbXSA9IFsnc3Bpa2UnLCAnZm9yaycsICd6aWd6YWcnXTtcblxuZXhwb3J0IGludGVyZmFjZSBTY2VuZUNhbGxiYWNrcyB7XG4gIGF1ZGlvOiBBdWRpdEF1ZGlvO1xuICBvblVJU3RhdGU6IChzdGF0ZTogVUlTdGF0ZVBheWxvYWQpID0+IHZvaWQ7XG4gIG9uQmFubmVyOiAoYmFubmVyOiBCYW5uZXJQYXlsb2FkKSA9PiB2b2lkO1xuICBvbkhpZ2hTY29yZUNoYW5nZWQ6IChoaWdoU2NvcmU6IG51bWJlcikgPT4gdm9pZDtcbiAgb25SZWFkeTogKCkgPT4gdm9pZDtcbn1cblxuZXhwb3J0IGNsYXNzIEF1ZGl0U2NlbmUgZXh0ZW5kcyBQaGFzZXIuU2NlbmUge1xuICBwcml2YXRlIGNhbGxiYWNrcyE6IFNjZW5lQ2FsbGJhY2tzO1xuXG4gIC8vIFZpc3VhbCBsYXllcnNcbiAgcHJpdmF0ZSBiZ0ltYWdlITogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcml2YXRlIGFtYmllbnRHcmFwaGljcyE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBiZWFtR3JhcGhpY3MhOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgb3ZlcmxheUdyYXBoaWNzITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIGxvY2tkb3duT3ZlcmxheUdyYXBoaWNzITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuXG4gIC8vIFZpZXdwb3J0IGxheW91dFxuICBwcml2YXRlIHZpZXdXID0gMTI4MDtcbiAgcHJpdmF0ZSB2aWV3SCA9IDcyMDtcbiAgcHJpdmF0ZSBlbWl0dGVyWCA9IDY0MDtcbiAgcHJpdmF0ZSBlbWl0dGVyWSA9IDYxMDtcbiAgcHJpdmF0ZSBjZWxsUmFkaXVzID0gNjQ7XG4gIHByaXZhdGUgc2xvdHM6IERlc2tTbG90W10gPSBbXTtcblxuICAvLyBHYW1lIHN0YXRlXG4gIHByaXZhdGUgc2NyZWVuOiBHYW1lU2NyZWVuID0gJ3RpdGxlJztcbiAgcHJpdmF0ZSBwYXVzZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBzY29yZSA9IDA7XG4gIHByaXZhdGUgaGlnaFNjb3JlID0gMDtcbiAgcHJpdmF0ZSBzdHJlYWsgPSAwO1xuICBwcml2YXRlIGJlc3RTdHJlYWsgPSAwO1xuICBwcml2YXRlIGxpdmVzID0gTUFYX0lOVEVHUklUWTtcbiAgcHJpdmF0ZSB0aW1lTGVmdCA9IFNISUZUX0RVUkFUSU9OX1NFQztcbiAgcHJpdmF0ZSBsb2NrZG93bkxlZnQgPSAwO1xuICBwcml2YXRlIGNlbGxzQXVkaXRlZCA9IDA7XG4gIHByaXZhdGUgbWlzdGFrZXMgPSAwO1xuICBwcml2YXRlIHZpY3RvcnkgPSBmYWxzZTtcbiAgcHJpdmF0ZSBlbGFwc2VkU2VjID0gMDtcblxuICAvLyBFbnRpdGllc1xuICBwcml2YXRlIG5leHRFbnRpdHlJZCA9IDE7XG4gIHByaXZhdGUgY2VsbHM6IENlbGxFbnRpdHlbXSA9IFtdO1xuICBwcml2YXRlIHdhc3RlczogV2FzdGVFbnRpdHlbXSA9IFtdO1xuICBwcml2YXRlIGFtYmllbnRNb3RlczogQW1iaWVudE1vdGVbXSA9IFtdO1xuICBwcml2YXRlIGZvY3VzZWRDZWxsSWQ6IG51bWJlciB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGJlYW1CbG9ja2VkID0gZmFsc2U7XG4gIHByaXZhdGUgYmVhbUhpdFggPSAwO1xuICBwcml2YXRlIGJlYW1IaXRZID0gMDtcblxuICAvLyBTcGF3bmVyc1xuICBwcml2YXRlIGNlbGxTcGF3blRpbWVyID0gMDtcbiAgcHJpdmF0ZSB3YXN0ZVNwYXduVGltZXIgPSA0O1xuICBwcml2YXRlIHRpdGxlRGVtb1RpbWVyID0gMDtcblxuICAvLyBJbnB1dCAmIGdhbWVwYWQgc3RhdGVcbiAgcHJpdmF0ZSBwcmV2R2FtZXBhZEJ1dHRvbnM6IGJvb2xlYW5bXSA9IFtdO1xuICBwcml2YXRlIGJvdW5kUmVzaXplSGFuZGxlcj86IChnYW1lU2l6ZTogUGhhc2VyLlN0cnVjdHMuU2l6ZSkgPT4gdm9pZDtcbiAgcHJpdmF0ZSBib3VuZEtleUhhbmRsZXI/OiAoZXZlbnQ6IEtleWJvYXJkRXZlbnQpID0+IHZvaWQ7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgc3VwZXIoeyBrZXk6ICdBdWRpdFNjZW5lJyB9KTtcbiAgfVxuXG4gIHB1YmxpYyBjb25maWd1cmUoY2FsbGJhY2tzOiBTY2VuZUNhbGxiYWNrcywgaW5pdGlhbEhpZ2hTY29yZTogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5jYWxsYmFja3MgPSBjYWxsYmFja3M7XG4gICAgdGhpcy5oaWdoU2NvcmUgPSBpbml0aWFsSGlnaFNjb3JlO1xuICB9XG5cbiAgcHVibGljIHByZWxvYWQoKTogdm9pZCB7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdiZ19kZXNrJywgJ2Fzc2V0cy9iYWNrZ3JvdW5kcy9taWNyb3Njb3BlX2Rlc2sucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdjZWxsX2Jhc2UnLCAnYXNzZXRzL3Nwcml0ZXMvY2VsbF9iYXNlLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnbmtfY2VsbCcsICdhc3NldHMvc3ByaXRlcy9ua19jZWxsLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnd2FzdGVfcGFydGljbGUnLCAnYXNzZXRzL3Nwcml0ZXMvd2FzdGVfcGFydGljbGUucG5nJyk7XG4gIH1cblxuICBwdWJsaWMgY3JlYXRlKCk6IHZvaWQge1xuICAgIC8vIFJlc2V0IHBlci1ydW4gc3RhdGUgc2FmZWx5XG4gICAgdGhpcy5jZWxscyA9IFtdO1xuICAgIHRoaXMud2FzdGVzID0gW107XG4gICAgdGhpcy5mb2N1c2VkQ2VsbElkID0gbnVsbDtcbiAgICB0aGlzLnNjcmVlbiA9ICd0aXRsZSc7XG4gICAgdGhpcy5wYXVzZWQgPSBmYWxzZTtcbiAgICB0aGlzLmVsYXBzZWRTZWMgPSAwO1xuICAgIHRoaXMubG9ja2Rvd25MZWZ0ID0gMDtcbiAgICB0aGlzLmJlYW1CbG9ja2VkID0gZmFsc2U7XG4gICAgdGhpcy5wcmV2R2FtZXBhZEJ1dHRvbnMgPSBbXTtcblxuICAgIC8vIENyZWF0ZSBsYXllcmVkIGdyYXBoaWNzICYgYmFja2dyb3VuZFxuICAgIHRoaXMuYmdJbWFnZSA9IHRoaXMuYWRkLmltYWdlKDAsIDAsICdiZ19kZXNrJykuc2V0T3JpZ2luKDAuNSwgMC41KS5zZXREZXB0aCgwKTtcbiAgICB0aGlzLmFtYmllbnRHcmFwaGljcyA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoMSk7XG4gICAgdGhpcy5iZWFtR3JhcGhpY3MgPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDUpO1xuICAgIHRoaXMub3ZlcmxheUdyYXBoaWNzID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCgyMCk7XG4gICAgdGhpcy5sb2NrZG93bk92ZXJsYXlHcmFwaGljcyA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoNDApO1xuXG4gICAgLy8gSW5pdGlhbGl6ZSBhbWJpZW50IGZsb2F0aW5nIG1vdGVzXG4gICAgdGhpcy5hbWJpZW50TW90ZXMgPSBbXTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDI0OyBpKyspIHtcbiAgICAgIHRoaXMuYW1iaWVudE1vdGVzLnB1c2goe1xuICAgICAgICB4OiBNYXRoLnJhbmRvbSgpLFxuICAgICAgICB5OiBNYXRoLnJhbmRvbSgpLFxuICAgICAgICByOiAxLjUgKyBNYXRoLnJhbmRvbSgpICogMi41LFxuICAgICAgICB2eTogMC4wMTIgKyBNYXRoLnJhbmRvbSgpICogMC4wMjIsXG4gICAgICAgIGFscGhhOiAwLjE0ICsgTWF0aC5yYW5kb20oKSAqIDAuMjgsXG4gICAgICB9KTtcbiAgICB9XG5cbiAgICAvLyBJbml0aWFsIHJlc3BvbnNpdmUgbGF5b3V0XG4gICAgdGhpcy5sYXlvdXRWaWV3cG9ydCh0aGlzLnNjYWxlLndpZHRoLCB0aGlzLnNjYWxlLmhlaWdodCk7XG5cbiAgICAvLyBTdWJzY3JpYmUgdG8gcmVzaXplIHdpdGggcHJvcGVyIHNodXRkb3duIGNsZWFudXBcbiAgICB0aGlzLmJvdW5kUmVzaXplSGFuZGxlciA9IChnYW1lU2l6ZTogUGhhc2VyLlN0cnVjdHMuU2l6ZSkgPT4ge1xuICAgICAgdGhpcy5sYXlvdXRWaWV3cG9ydChnYW1lU2l6ZS53aWR0aCwgZ2FtZVNpemUuaGVpZ2h0KTtcbiAgICB9O1xuICAgIHRoaXMuc2NhbGUub24oJ3Jlc2l6ZScsIHRoaXMuYm91bmRSZXNpemVIYW5kbGVyKTtcblxuICAgIC8vIFBvaW50ZXIgaW50ZXJhY3Rpb24gZm9yIGNsaWNraW5nIGNlbGxzICYgY2xpY2tpbmcvc3dpcGluZyB3YXN0ZVxuICAgIHRoaXMuaW5wdXQub24oJ3BvaW50ZXJkb3duJywgKHBvaW50ZXI6IFBoYXNlci5JbnB1dC5Qb2ludGVyKSA9PiB7XG4gICAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLnBhdXNlZCkgcmV0dXJuO1xuICAgICAgdGhpcy5jYWxsYmFja3MuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIHRoaXMuaGFuZGxlRGVza1BvaW50ZXIocG9pbnRlci54LCBwb2ludGVyLnksIHRydWUpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5pbnB1dC5vbigncG9pbnRlcm1vdmUnLCAocG9pbnRlcjogUGhhc2VyLklucHV0LlBvaW50ZXIpID0+IHtcbiAgICAgIGlmICghcG9pbnRlci5pc0Rvd24gfHwgdGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLnBhdXNlZCkgcmV0dXJuO1xuICAgICAgLy8gQWxsb3cgc3dpcGluZyBhY3Jvc3Mgd2FzdGUgcGFydGljbGVzIHRvIGNsZWFyIHRoZW0gZWZmb3J0bGVzc2x5XG4gICAgICB0aGlzLnRyeUNsZWFyV2FzdGVBdChwb2ludGVyLngsIHBvaW50ZXIueSk7XG4gICAgfSk7XG5cbiAgICAvLyBLZXlib2FyZCBzaG9ydGN1dHNcbiAgICB0aGlzLmJvdW5kS2V5SGFuZGxlciA9IChlOiBLZXlib2FyZEV2ZW50KSA9PiB7XG4gICAgICBpZiAoZS5yZXBlYXQpIHJldHVybjtcbiAgICAgIGNvbnN0IGtleSA9IGUua2V5LnRvTG93ZXJDYXNlKCk7XG5cbiAgICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3RpdGxlJyAmJiAoa2V5ID09PSAnZW50ZXInIHx8IGtleSA9PT0gJyAnKSkge1xuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIHRoaXMuc3RhcnRTaGlmdCgpO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAodGhpcy5zY3JlZW4gPT09ICdnYW1lb3ZlcicgJiYgKGtleSA9PT0gJ2VudGVyJyB8fCBrZXkgPT09ICcgJykpIHtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICB0aGlzLnN0YXJ0U2hpZnQoKTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5wYXVzZWQpIHJldHVybjtcblxuICAgICAgaWYgKGtleSA9PT0gJzEnIHx8IGtleSA9PT0gJ3EnKSB7XG4gICAgICAgIHRoaXMuaXNzdWVWZXJkaWN0KCdzcGFyZScpO1xuICAgICAgfSBlbHNlIGlmIChrZXkgPT09ICcyJyB8fCBrZXkgPT09ICd3Jykge1xuICAgICAgICB0aGlzLmlzc3VlVmVyZGljdCgnYXBvcHRvc2lzJyk7XG4gICAgICB9IGVsc2UgaWYgKGtleSA9PT0gJzMnIHx8IGtleSA9PT0gJ2UnKSB7XG4gICAgICAgIHRoaXMuaXNzdWVWZXJkaWN0KCduaycpO1xuICAgICAgfSBlbHNlIGlmIChrZXkgPT09ICd0YWInIHx8IGtleSA9PT0gJ2Fycm93cmlnaHQnIHx8IGtleSA9PT0gJ2QnKSB7XG4gICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgdGhpcy5jeWNsZUZvY3VzZWRDZWxsKDEpO1xuICAgICAgfSBlbHNlIGlmIChrZXkgPT09ICdhcnJvd2xlZnQnIHx8IGtleSA9PT0gJ2EnKSB7XG4gICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgdGhpcy5jeWNsZUZvY3VzZWRDZWxsKC0xKTtcbiAgICAgIH0gZWxzZSBpZiAoa2V5ID09PSAnICcpIHtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICB0aGlzLmNsZWFyTmVhcmVzdEJsb2NraW5nV2FzdGUoKTtcbiAgICAgIH1cbiAgICB9O1xuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgdGhpcy5ib3VuZEtleUhhbmRsZXIpO1xuXG4gICAgdGhpcy5ldmVudHMub25jZSgnc2h1dGRvd24nLCAoKSA9PiB7XG4gICAgICBpZiAodGhpcy5ib3VuZFJlc2l6ZUhhbmRsZXIpIHtcbiAgICAgICAgdGhpcy5zY2FsZS5vZmYoJ3Jlc2l6ZScsIHRoaXMuYm91bmRSZXNpemVIYW5kbGVyKTtcbiAgICAgIH1cbiAgICAgIGlmICh0aGlzLmJvdW5kS2V5SGFuZGxlcikge1xuICAgICAgICB3aW5kb3cucmVtb3ZlRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIHRoaXMuYm91bmRLZXlIYW5kbGVyKTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIC8vIFBvcHVsYXRlIGEgY2FsbSBsaXZlIGJhY2tncm91bmQgc2NlbmUgb24gdGhlIHRpdGxlIHNjcmVlblxuICAgIHRoaXMuc3Bhd25UaXRsZVNob3djYXNlQ2VsbHMoKTtcbiAgICB0aGlzLmVtaXRVSVN0YXRlKCk7XG4gICAgdGhpcy5jYWxsYmFja3Mub25SZWFkeSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBsYXlvdXRWaWV3cG9ydCh3aWR0aDogbnVtYmVyLCBoZWlnaHQ6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMudmlld1cgPSBNYXRoLm1heCgzMjAsIHdpZHRoKTtcbiAgICB0aGlzLnZpZXdIID0gTWF0aC5tYXgoMjQwLCBoZWlnaHQpO1xuXG4gICAgLy8gQ292ZXItc2NhbGUgYmFja2dyb3VuZCBpbWFnZSBjbGVhbmx5XG4gICAgaWYgKHRoaXMuYmdJbWFnZSkge1xuICAgICAgdGhpcy5iZ0ltYWdlLnNldFBvc2l0aW9uKHRoaXMudmlld1cgLyAyLCB0aGlzLnZpZXdIIC8gMik7XG4gICAgICBjb25zdCB0ZXhXID0gdGhpcy5iZ0ltYWdlLndpZHRoIHx8IDIwNDg7XG4gICAgICBjb25zdCB0ZXhIID0gdGhpcy5iZ0ltYWdlLmhlaWdodCB8fCAxMDI0O1xuICAgICAgY29uc3Qgc2NhbGUgPSBNYXRoLm1heCh0aGlzLnZpZXdXIC8gdGV4VywgdGhpcy52aWV3SCAvIHRleEgpO1xuICAgICAgdGhpcy5iZ0ltYWdlLnNldFNjYWxlKHNjYWxlKTtcbiAgICB9XG5cbiAgICBjb25zdCBpc0NvbXBhY3RIZWlnaHQgPSB0aGlzLnZpZXdIIDwgNDgwO1xuICAgIGNvbnN0IGlzUG9ydHJhaXQgPSB0aGlzLnZpZXdXIDwgdGhpcy52aWV3SCAqIDAuOTI7XG5cbiAgICAvLyBTYWZlIHZlcnRpY2FsIHBsYXkgem9uZSBiZXR3ZWVuIHRvcCBIVUQgYW5kIGJvdHRvbSB2ZXJkaWN0IGRvY2tcbiAgICBjb25zdCB0b3BNYXJnaW4gPSBpc0NvbXBhY3RIZWlnaHQgPyA1NCA6IDg0O1xuICAgIGNvbnN0IGJvdHRvbU1hcmdpbiA9IGlzQ29tcGFjdEhlaWdodCA/IDk2IDogMTM4O1xuICAgIGNvbnN0IHVzYWJsZUggPSBNYXRoLm1heCgxNDAsIHRoaXMudmlld0ggLSB0b3BNYXJnaW4gLSBib3R0b21NYXJnaW4pO1xuICAgIGNvbnN0IGNlbnRlclkgPSB0b3BNYXJnaW4gKyB1c2FibGVIICogMC40ODtcblxuICAgIC8vIEVtaXR0ZXIgaHViIHNpdHMgY2xlYW5seSBhYm92ZSBib3R0b20gc3RhdHVzIGJhclxuICAgIHRoaXMuZW1pdHRlclggPSB0aGlzLnZpZXdXIC8gMjtcbiAgICB0aGlzLmVtaXR0ZXJZID0gdGhpcy52aWV3SCAtIGJvdHRvbU1hcmdpbiAtIChpc0NvbXBhY3RIZWlnaHQgPyAyIDogOCk7XG5cbiAgICAvLyBDb21wdXRlIGVyZ29ub21pYyBjZWxsIHJhZGl1c1xuICAgIHRoaXMuY2VsbFJhZGl1cyA9IFBoYXNlci5NYXRoLkNsYW1wKFxuICAgICAgTWF0aC5taW4odGhpcy52aWV3VyAvIChpc1BvcnRyYWl0ID8gNC40IDogOC41KSwgdXNhYmxlSCAvIChpc1BvcnRyYWl0ID8gNC40IDogMi45KSksXG4gICAgICAzNixcbiAgICAgIDcyLFxuICAgICk7XG5cbiAgICAvLyA0IGluc3BlY3Rpb24gZGVzayBzbG90cyBhcnJhbmdlZCBpbiBhIGNsZWFuIGFyYyBvciAyeDIgZ3JpZFxuICAgIGNvbnN0IG5ld0Nvb3JkczogQXJyYXk8eyB4OiBudW1iZXI7IHk6IG51bWJlciB9PiA9IGlzUG9ydHJhaXRcbiAgICAgID8gW1xuICAgICAgICAgIHsgeDogdGhpcy52aWV3VyAqIDAuMjgsIHk6IHRvcE1hcmdpbiArIHVzYWJsZUggKiAwLjI3IH0sXG4gICAgICAgICAgeyB4OiB0aGlzLnZpZXdXICogMC43MiwgeTogdG9wTWFyZ2luICsgdXNhYmxlSCAqIDAuMjcgfSxcbiAgICAgICAgICB7IHg6IHRoaXMudmlld1cgKiAwLjI4LCB5OiB0b3BNYXJnaW4gKyB1c2FibGVIICogMC42OCB9LFxuICAgICAgICAgIHsgeDogdGhpcy52aWV3VyAqIDAuNzIsIHk6IHRvcE1hcmdpbiArIHVzYWJsZUggKiAwLjY4IH0sXG4gICAgICAgIF1cbiAgICAgIDogW1xuICAgICAgICAgIHsgeDogdGhpcy52aWV3VyAqIDAuMTksIHk6IGNlbnRlclkgKyB1c2FibGVIICogMC4wNiB9LFxuICAgICAgICAgIHsgeDogdGhpcy52aWV3VyAqIDAuMzksIHk6IGNlbnRlclkgLSB1c2FibGVIICogMC4xMSB9LFxuICAgICAgICAgIHsgeDogdGhpcy52aWV3VyAqIDAuNjEsIHk6IGNlbnRlclkgLSB1c2FibGVIICogMC4xMSB9LFxuICAgICAgICAgIHsgeDogdGhpcy52aWV3VyAqIDAuODEsIHk6IGNlbnRlclkgKyB1c2FibGVIICogMC4wNiB9LFxuICAgICAgICBdO1xuXG4gICAgaWYgKHRoaXMuc2xvdHMubGVuZ3RoID09PSAwKSB7XG4gICAgICB0aGlzLnNsb3RzID0gbmV3Q29vcmRzLm1hcCgoYykgPT4gKHsgeDogYy54LCB5OiBjLnksIG9jY3VwaWVkQnlJZDogbnVsbCB9KSk7XG4gICAgfSBlbHNlIHtcbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgdGhpcy5zbG90cy5sZW5ndGg7IGkrKykge1xuICAgICAgICB0aGlzLnNsb3RzW2ldLnggPSBuZXdDb29yZHNbaV0ueDtcbiAgICAgICAgdGhpcy5zbG90c1tpXS55ID0gbmV3Q29vcmRzW2ldLnk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gVXBkYXRlIGxpdmUgY2VsbCB0YXJnZXQgcG9zaXRpb25zIGFuZCB1bmlmb3JtIHNjYWxlXG4gICAgY29uc3QgdGFyZ2V0RGlzcGxheURpYW1ldGVyID0gdGhpcy5jZWxsUmFkaXVzICogMjtcbiAgICBmb3IgKGNvbnN0IGNlbGwgb2YgdGhpcy5jZWxscykge1xuICAgICAgY29uc3Qgc2xvdCA9IHRoaXMuc2xvdHNbY2VsbC5zbG90SW5kZXhdO1xuICAgICAgaWYgKHNsb3QgJiYgIWNlbGwucmVzb2x2aW5nKSB7XG4gICAgICAgIGNlbGwudGFyZ2V0WCA9IHNsb3QueDtcbiAgICAgICAgY2VsbC50YXJnZXRZID0gc2xvdC55O1xuICAgICAgfVxuICAgICAgY2VsbC5yYWRpdXMgPSB0aGlzLmNlbGxSYWRpdXM7XG4gICAgICBjb25zdCBzY2FsZSA9IHRhcmdldERpc3BsYXlEaWFtZXRlciAvIDI0ODsgLy8gY2VsbF9iYXNlIG9wYXF1ZSBib2R5IGlzIDI0OHgyNDhcbiAgICAgIGNlbGwuc3ByaXRlLnNldFNjYWxlKHNjYWxlKTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgc3RhcnRTaGlmdCgpOiB2b2lkIHtcbiAgICB0aGlzLmNhbGxiYWNrcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgIHRoaXMuY2FsbGJhY2tzLmF1ZGlvLnBsYXlTZngoJ2NsaWNrJyk7XG5cbiAgICB0aGlzLmNsZWFyQWxsRW50aXRpZXMoKTtcblxuICAgIHRoaXMuc2NyZWVuID0gJ3BsYXlpbmcnO1xuICAgIHRoaXMucGF1c2VkID0gZmFsc2U7XG4gICAgdGhpcy5zY29yZSA9IDA7XG4gICAgdGhpcy5zdHJlYWsgPSAwO1xuICAgIHRoaXMuYmVzdFN0cmVhayA9IDA7XG4gICAgdGhpcy5saXZlcyA9IE1BWF9JTlRFR1JJVFk7XG4gICAgdGhpcy50aW1lTGVmdCA9IFNISUZUX0RVUkFUSU9OX1NFQztcbiAgICB0aGlzLmxvY2tkb3duTGVmdCA9IDA7XG4gICAgdGhpcy5jZWxsc0F1ZGl0ZWQgPSAwO1xuICAgIHRoaXMubWlzdGFrZXMgPSAwO1xuICAgIHRoaXMudmljdG9yeSA9IGZhbHNlO1xuICAgIHRoaXMuYmVhbUJsb2NrZWQgPSBmYWxzZTtcbiAgICB0aGlzLmZvY3VzZWRDZWxsSWQgPSBudWxsO1xuXG4gICAgdGhpcy5jZWxsU3Bhd25UaW1lciA9IDAuNjtcbiAgICB0aGlzLndhc3RlU3Bhd25UaW1lciA9IDguMDtcblxuICAgIC8vIEltbWVkaWF0ZWx5IHBvcHVsYXRlIDIgc3RhcnRlciBjZWxscyBzbyBkZXNrIGlzIGFjdGl2ZSBvbiBmcmFtZSAxXG4gICAgdGhpcy5zcGF3bkNlbGwoJ2hlYWx0aHknKTtcbiAgICB0aGlzLnNwYXduQ2VsbCgnaW5mZWN0ZWQnKTtcbiAgICB0aGlzLmF1dG9TZWxlY3RGb2N1c0NlbGwoKTtcblxuICAgIHRoaXMuY2FsbGJhY2tzLm9uQmFubmVyKHtcbiAgICAgIHRleHQ6ICdTSElGVCBTVEFSVEVEIFx1MjAxNCBBVURJVCBNSEMtSSBXSU5ET1dTJyxcbiAgICAgIHRvbmU6ICdpbmZvJyxcbiAgICAgIGR1cmF0aW9uTXM6IDE4MDAsXG4gICAgfSk7XG4gICAgdGhpcy5lbWl0VUlTdGF0ZSgpO1xuICB9XG5cbiAgcHVibGljIHNldFBhdXNlZChwOiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy5wYXVzZWQgPSBwO1xuICB9XG5cbiAgcHVibGljIHNldEhpZ2hTY29yZSh2YWw6IG51bWJlcik6IHZvaWQge1xuICAgIGlmICh2YWwgPiB0aGlzLmhpZ2hTY29yZSkge1xuICAgICAgdGhpcy5oaWdoU2NvcmUgPSB2YWw7XG4gICAgICB0aGlzLmVtaXRVSVN0YXRlKCk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIGdldE11bHRpcGxpZXIoKTogbnVtYmVyIHtcbiAgICBpZiAodGhpcy5zdHJlYWsgPj0gMTUpIHJldHVybiA1O1xuICAgIGlmICh0aGlzLnN0cmVhayA+PSAxMCkgcmV0dXJuIDQ7XG4gICAgaWYgKHRoaXMuc3RyZWFrID49IDYpIHJldHVybiAzO1xuICAgIGlmICh0aGlzLnN0cmVhayA+PSAzKSByZXR1cm4gMjtcbiAgICByZXR1cm4gMTtcbiAgfVxuXG4gIHB1YmxpYyBnZXRTY2FuU3BlZWRNdWx0aXBsaWVyKCk6IG51bWJlciB7XG4gICAgcmV0dXJuIDEgKyAodGhpcy5nZXRNdWx0aXBsaWVyKCkgLSAxKSAqIDAuMzU7XG4gIH1cblxuICBwcml2YXRlIGNsZWFyQWxsRW50aXRpZXMoKTogdm9pZCB7XG4gICAgZm9yIChjb25zdCBjIG9mIHRoaXMuY2VsbHMpIHtcbiAgICAgIGMuc3ByaXRlLmRlc3Ryb3koKTtcbiAgICB9XG4gICAgdGhpcy5jZWxscyA9IFtdO1xuICAgIGZvciAoY29uc3QgdyBvZiB0aGlzLndhc3Rlcykge1xuICAgICAgdy5zcHJpdGUuZGVzdHJveSgpO1xuICAgIH1cbiAgICB0aGlzLndhc3RlcyA9IFtdO1xuICAgIGZvciAoY29uc3QgcyBvZiB0aGlzLnNsb3RzKSB7XG4gICAgICBzLm9jY3VwaWVkQnlJZCA9IG51bGw7XG4gICAgfVxuICAgIHRoaXMuZm9jdXNlZENlbGxJZCA9IG51bGw7XG4gIH1cblxuICBwcml2YXRlIHNwYXduVGl0bGVTaG93Y2FzZUNlbGxzKCk6IHZvaWQge1xuICAgIHRoaXMuY2xlYXJBbGxFbnRpdGllcygpO1xuICAgIGNvbnN0IGRlbW9UeXBlczogQ2VsbFR5cGVbXSA9IFsnaGVhbHRoeScsICdpbmZlY3RlZCcsICdoaWRkZW4nLCAnbXV0YXRlZCddO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgTWF0aC5taW4oNCwgdGhpcy5zbG90cy5sZW5ndGgpOyBpKyspIHtcbiAgICAgIHRoaXMuc3Bhd25DZWxsKGRlbW9UeXBlc1tpXSwgaSwgdHJ1ZSk7XG4gICAgfVxuICAgIGlmICh0aGlzLmNlbGxzLmxlbmd0aCA+IDApIHtcbiAgICAgIHRoaXMuZm9jdXNlZENlbGxJZCA9IHRoaXMuY2VsbHNbMV0uaWQ7XG4gICAgICB0aGlzLmNlbGxzWzFdLnNjYW5Qcm9ncmVzcyA9IDE7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHVwZGF0ZShfdGltZTogbnVtYmVyLCBkZWx0YU1zOiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5wYXVzZWQpIHJldHVybjtcbiAgICBjb25zdCBkdCA9IE1hdGgubWluKGRlbHRhTXMgLyAxMDAwLCAwLjA1KTtcbiAgICB0aGlzLnN0ZXBTaW11bGF0aW9uKGR0KTtcbiAgfVxuXG4gIHB1YmxpYyBzdGVwU2ltdWxhdGlvbihkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5lbGFwc2VkU2VjICs9IGR0O1xuXG4gICAgLy8gVXBkYXRlIGFtYmllbnQgYmFja2dyb3VuZCBtb3Rlc1xuICAgIGZvciAoY29uc3QgbSBvZiB0aGlzLmFtYmllbnRNb3Rlcykge1xuICAgICAgbS55IC09IG0udnkgKiBkdDtcbiAgICAgIGlmIChtLnkgPCAtMC4wNSkge1xuICAgICAgICBtLnkgPSAxLjA1O1xuICAgICAgICBtLnggPSBNYXRoLnJhbmRvbSgpO1xuICAgICAgfVxuICAgIH1cblxuICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3RpdGxlJykge1xuICAgICAgdGhpcy51cGRhdGVUaXRsZURlbW8oZHQpO1xuICAgICAgdGhpcy5yZW5kZXJEeW5hbWljTGF5ZXJzKCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHtcbiAgICAgIHRoaXMucmVuZGVyRHluYW1pY0xheWVycygpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIHRoaXMucG9sbEdhbWVwYWQoKTtcblxuICAgIC8vIFNoaWZ0IGNvdW50ZG93blxuICAgIHRoaXMudGltZUxlZnQgLT0gZHQ7XG4gICAgaWYgKHRoaXMudGltZUxlZnQgPD0gMCkge1xuICAgICAgdGhpcy50aW1lTGVmdCA9IDA7XG4gICAgICB0aGlzLmZpbmlzaFNoaWZ0KHRydWUpO1xuICAgICAgdGhpcy5yZW5kZXJEeW5hbWljTGF5ZXJzKCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgLy8gU2Nhbm5lciBsb2NrZG93biB0aW1lclxuICAgIGlmICh0aGlzLmxvY2tkb3duTGVmdCA+IDApIHtcbiAgICAgIHRoaXMubG9ja2Rvd25MZWZ0ID0gTWF0aC5tYXgoMCwgdGhpcy5sb2NrZG93bkxlZnQgLSBkdCk7XG4gICAgfVxuXG4gICAgLy8gRGV0ZXJtaW5lIGN1cnJlbnQgd2F2ZSBwaGFzZSBiYXNlZCBvbiBlbGFwc2VkIHNoaWZ0IHRpbWVcbiAgICBjb25zdCBzaGlmdEVsYXBzZWQgPSBTSElGVF9EVVJBVElPTl9TRUMgLSB0aGlzLnRpbWVMZWZ0O1xuICAgIGNvbnN0IG1heENvbmN1cnJlbnRDZWxscyA9IHNoaWZ0RWxhcHNlZCA8IDE4ID8gMiA6IHNoaWZ0RWxhcHNlZCA8IDQ4ID8gMyA6IDQ7XG4gICAgY29uc3Qgc3Bhd25JbnRlcnZhbCA9IHNoaWZ0RWxhcHNlZCA8IDE4ID8gMy4yIDogc2hpZnRFbGFwc2VkIDwgNDggPyAyLjQgOiAxLjc1O1xuXG4gICAgLy8gU3Bhd24gY2VsbHMgaW50byBmcmVlIHNsb3RzXG4gICAgdGhpcy5jZWxsU3Bhd25UaW1lciAtPSBkdDtcbiAgICBjb25zdCBhY3RpdmVDb3VudCA9IHRoaXMuY2VsbHMuZmlsdGVyKChjKSA9PiAhYy5yZXNvbHZpbmcpLmxlbmd0aDtcbiAgICBpZiAodGhpcy5jZWxsU3Bhd25UaW1lciA8PSAwICYmIGFjdGl2ZUNvdW50IDwgbWF4Q29uY3VycmVudENlbGxzKSB7XG4gICAgICB0aGlzLnNwYXduQ2VsbCh0aGlzLnBpY2tDZWxsVHlwZUZvclBoYXNlKHNoaWZ0RWxhcHNlZCkpO1xuICAgICAgdGhpcy5jZWxsU3Bhd25UaW1lciA9IHNwYXduSW50ZXJ2YWw7XG4gICAgfSBlbHNlIGlmIChhY3RpdmVDb3VudCA9PT0gMCkge1xuICAgICAgdGhpcy5zcGF3bkNlbGwodGhpcy5waWNrQ2VsbFR5cGVGb3JQaGFzZShzaGlmdEVsYXBzZWQpKTtcbiAgICAgIHRoaXMuY2VsbFNwYXduVGltZXIgPSBzcGF3bkludGVydmFsO1xuICAgIH1cblxuICAgIC8vIFNwYXduIGZsb2F0aW5nIHdhc3RlIHBhcnRpY2xlcyBzdGFydGluZyBhcm91bmQgMTRzXG4gICAgaWYgKHNoaWZ0RWxhcHNlZCA+PSAxNCkge1xuICAgICAgdGhpcy53YXN0ZVNwYXduVGltZXIgLT0gZHQ7XG4gICAgICBpZiAodGhpcy53YXN0ZVNwYXduVGltZXIgPD0gMCAmJiB0aGlzLndhc3Rlcy5sZW5ndGggPCA0KSB7XG4gICAgICAgIHRoaXMuc3Bhd25XYXN0ZVBhcnRpY2xlKCk7XG4gICAgICAgIHRoaXMud2FzdGVTcGF3blRpbWVyID0gc2hpZnRFbGFwc2VkIDwgNDggPyA2LjIgOiA0LjI7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gRW5zdXJlIGEgdmFsaWQgY2VsbCBpcyBmb2N1c2VkXG4gICAgdGhpcy5hdXRvU2VsZWN0Rm9jdXNDZWxsKCk7XG5cbiAgICAvLyBVcGRhdGUgd2FzdGUgcGFydGljbGVzXG4gICAgZm9yIChsZXQgaSA9IHRoaXMud2FzdGVzLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCB3ID0gdGhpcy53YXN0ZXNbaV07XG4gICAgICB3LnggKz0gdy52eCAqIGR0O1xuICAgICAgdy55ICs9IHcudnkgKiBkdDtcbiAgICAgIHcuc3ByaXRlLnNldFBvc2l0aW9uKHcueCwgdy55KTtcbiAgICAgIHcuc3ByaXRlLnJvdGF0aW9uICs9IHcucm90U3BlZWQgKiBkdDtcblxuICAgICAgaWYgKHcueCA8IC0xMDAgfHwgdy54ID4gdGhpcy52aWV3VyArIDEwMCB8fCB3LnkgPCAtMTAwIHx8IHcueSA+IHRoaXMudmlld0ggKyAxMDApIHtcbiAgICAgICAgdy5zcHJpdGUuZGVzdHJveSgpO1xuICAgICAgICB0aGlzLndhc3Rlcy5zcGxpY2UoaSwgMSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gQ2hlY2sgaWYgZm9jdXNlZCBjZWxsJ3Mgc2Nhbm5lciBiZWFtIGlzIGJsb2NrZWQgYnkgYW55IHdhc3RlIHBhcnRpY2xlXG4gICAgY29uc3QgZm9jdXNlZCA9IHRoaXMuZ2V0Rm9jdXNlZENlbGwoKTtcbiAgICB0aGlzLmJlYW1CbG9ja2VkID0gZmFsc2U7XG4gICAgaWYgKGZvY3VzZWQgJiYgdGhpcy5sb2NrZG93bkxlZnQgPD0gMCkge1xuICAgICAgdGhpcy5iZWFtSGl0WCA9IGZvY3VzZWQueDtcbiAgICAgIHRoaXMuYmVhbUhpdFkgPSBmb2N1c2VkLnk7XG4gICAgICBjb25zdCBibG9ja2VyID0gdGhpcy5maW5kQmVhbUJsb2NraW5nV2FzdGUoZm9jdXNlZCk7XG4gICAgICBpZiAoYmxvY2tlcikge1xuICAgICAgICB0aGlzLmJlYW1CbG9ja2VkID0gdHJ1ZTtcbiAgICAgICAgdGhpcy5iZWFtSGl0WCA9IGJsb2NrZXIueDtcbiAgICAgICAgdGhpcy5iZWFtSGl0WSA9IGJsb2NrZXIueTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBVcGRhdGUgYWN0aXZlIGNlbGxzXG4gICAgY29uc3Qgc2NhblJhdGUgPSAxLjkgKiB0aGlzLmdldFNjYW5TcGVlZE11bHRpcGxpZXIoKTtcbiAgICBmb3IgKGxldCBpID0gdGhpcy5jZWxscy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3QgYyA9IHRoaXMuY2VsbHNbaV07XG4gICAgICBpZiAoYy5yZXNvbHZpbmcpIGNvbnRpbnVlO1xuXG4gICAgICAvLyBTbW9vdGggZ2xpZGUgaW50byBpbnNwZWN0aW9uIHNsb3RcbiAgICAgIGNvbnN0IGxlcnAgPSAxIC0gTWF0aC5leHAoLTcuNSAqIGR0KTtcbiAgICAgIGMueCArPSAoYy50YXJnZXRYIC0gYy54KSAqIGxlcnA7XG4gICAgICBjLnkgKz0gKGMudGFyZ2V0WSAtIGMueSkgKiBsZXJwO1xuICAgICAgY29uc3QgYm9iWSA9IE1hdGguc2luKHRoaXMuZWxhcHNlZFNlYyAqIDIuMiArIGMuaWQpICogMi41O1xuICAgICAgYy5zcHJpdGUuc2V0UG9zaXRpb24oYy54LCBjLnkgKyBib2JZKTtcblxuICAgICAgLy8gTXV0YXRlZCB2aXJ1cyByYXBpZCBwZXB0aWRlIGN5Y2xpbmdcbiAgICAgIGlmIChjLnR5cGUgPT09ICdtdXRhdGVkJykge1xuICAgICAgICBjLm11dGF0ZVRpbWVyIC09IGR0O1xuICAgICAgICBpZiAoYy5tdXRhdGVUaW1lciA8PSAwKSB7XG4gICAgICAgICAgYy5zaG93aW5nVmlyYWwgPSAhYy5zaG93aW5nVmlyYWw7XG4gICAgICAgICAgYy5tdXRhdGVUaW1lciA9IGMubXV0YXRlSW50ZXJ2YWw7XG4gICAgICAgICAgYy5tdXRhdGlvbkZsYXNoID0gMS4wO1xuICAgICAgICB9XG4gICAgICAgIGlmIChjLm11dGF0aW9uRmxhc2ggPiAwKSB7XG4gICAgICAgICAgYy5tdXRhdGlvbkZsYXNoID0gTWF0aC5tYXgoMCwgYy5tdXRhdGlvbkZsYXNoIC0gZHQgKiAyLjgpO1xuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIC8vIFNjYW4gcHJvZ3Jlc3Mgb24gZm9jdXNlZCBjZWxsXG4gICAgICBpZiAoYy5pZCA9PT0gdGhpcy5mb2N1c2VkQ2VsbElkICYmIHRoaXMubG9ja2Rvd25MZWZ0IDw9IDAgJiYgIXRoaXMuYmVhbUJsb2NrZWQpIHtcbiAgICAgICAgYy5zY2FuUHJvZ3Jlc3MgPSBNYXRoLm1pbigxLCBjLnNjYW5Qcm9ncmVzcyArIHNjYW5SYXRlICogZHQpO1xuICAgICAgfVxuXG4gICAgICAvLyBQYXRpZW5jZSBjb3VudGRvd25cbiAgICAgIGMucGF0aWVuY2VMZWZ0IC09IGR0O1xuICAgICAgaWYgKGMucGF0aWVuY2VMZWZ0IDw9IDApIHtcbiAgICAgICAgdGhpcy5oYW5kbGVDZWxsVGltZW91dChjKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICB0aGlzLnJlbmRlckR5bmFtaWNMYXllcnMoKTtcbiAgICB0aGlzLmVtaXRVSVN0YXRlKCk7XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZVRpdGxlRGVtbyhkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy50aXRsZURlbW9UaW1lciArPSBkdDtcbiAgICBmb3IgKGNvbnN0IGMgb2YgdGhpcy5jZWxscykge1xuICAgICAgY29uc3QgbGVycCA9IDEgLSBNYXRoLmV4cCgtNSAqIGR0KTtcbiAgICAgIGMueCArPSAoYy50YXJnZXRYIC0gYy54KSAqIGxlcnA7XG4gICAgICBjLnkgKz0gKGMudGFyZ2V0WSAtIGMueSkgKiBsZXJwO1xuICAgICAgYy5zcHJpdGUuc2V0UG9zaXRpb24oYy54LCBjLnkgKyBNYXRoLnNpbih0aGlzLmVsYXBzZWRTZWMgKiAyICsgYy5pZCkgKiAzKTtcbiAgICAgIGMuc2NhblByb2dyZXNzID0gMTtcbiAgICAgIGlmIChjLnR5cGUgPT09ICdtdXRhdGVkJykge1xuICAgICAgICBjLm11dGF0ZVRpbWVyIC09IGR0O1xuICAgICAgICBpZiAoYy5tdXRhdGVUaW1lciA8PSAwKSB7XG4gICAgICAgICAgYy5zaG93aW5nVmlyYWwgPSAhYy5zaG93aW5nVmlyYWw7XG4gICAgICAgICAgYy5tdXRhdGVUaW1lciA9IDAuODU7XG4gICAgICAgICAgYy5tdXRhdGlvbkZsYXNoID0gMTtcbiAgICAgICAgfVxuICAgICAgICBpZiAoYy5tdXRhdGlvbkZsYXNoID4gMCkgYy5tdXRhdGlvbkZsYXNoID0gTWF0aC5tYXgoMCwgYy5tdXRhdGlvbkZsYXNoIC0gZHQgKiAyLjUpO1xuICAgICAgfVxuICAgIH1cbiAgICBpZiAodGhpcy50aXRsZURlbW9UaW1lciA+IDIuNCAmJiB0aGlzLmNlbGxzLmxlbmd0aCA+IDApIHtcbiAgICAgIHRoaXMudGl0bGVEZW1vVGltZXIgPSAwO1xuICAgICAgY29uc3QgaWR4ID0gdGhpcy5jZWxscy5maW5kSW5kZXgoKGMpID0+IGMuaWQgPT09IHRoaXMuZm9jdXNlZENlbGxJZCk7XG4gICAgICBjb25zdCBuZXh0ID0gdGhpcy5jZWxsc1soaWR4ICsgMSkgJSB0aGlzLmNlbGxzLmxlbmd0aF07XG4gICAgICB0aGlzLmZvY3VzZWRDZWxsSWQgPSBuZXh0LmlkO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgcGlja0NlbGxUeXBlRm9yUGhhc2Uoc2hpZnRFbGFwc2VkOiBudW1iZXIpOiBDZWxsVHlwZSB7XG4gICAgY29uc3QgciA9IE1hdGgucmFuZG9tKCk7XG4gICAgaWYgKHNoaWZ0RWxhcHNlZCA8IDE4KSB7XG4gICAgICAvLyBQaGFzZSAxOiBIZWFsdGh5ICYgSW5mZWN0ZWRcbiAgICAgIHJldHVybiByIDwgMC41ID8gJ2hlYWx0aHknIDogJ2luZmVjdGVkJztcbiAgICB9XG4gICAgaWYgKHNoaWZ0RWxhcHNlZCA8IDQyKSB7XG4gICAgICAvLyBQaGFzZSAyOiBJbnRyb2R1Y2UgSGlkZGVuIE1IQy1JXG4gICAgICBpZiAociA8IDAuMzYpIHJldHVybiAnaGVhbHRoeSc7XG4gICAgICBpZiAociA8IDAuNykgcmV0dXJuICdpbmZlY3RlZCc7XG4gICAgICByZXR1cm4gJ2hpZGRlbic7XG4gICAgfVxuICAgIC8vIFBoYXNlIDM6IEZ1bGwgcm9zdGVyIGluY2x1ZGluZyBNdXRhdGVkIFZpcnVzZXNcbiAgICBpZiAociA8IDAuMjgpIHJldHVybiAnaGVhbHRoeSc7XG4gICAgaWYgKHIgPCAwLjU0KSByZXR1cm4gJ2luZmVjdGVkJztcbiAgICBpZiAociA8IDAuNzgpIHJldHVybiAnaGlkZGVuJztcbiAgICByZXR1cm4gJ211dGF0ZWQnO1xuICB9XG5cbiAgcHJpdmF0ZSBzcGF3bkNlbGwodHlwZTogQ2VsbFR5cGUsIGZvcmNlZFNsb3Q/OiBudW1iZXIsIGlzRGVtbyA9IGZhbHNlKTogdm9pZCB7XG4gICAgbGV0IHNsb3RJZHggPSBmb3JjZWRTbG90ID8/IC0xO1xuICAgIGlmIChzbG90SWR4IDwgMCkge1xuICAgICAgY29uc3QgZnJlZUluZGljZXM6IG51bWJlcltdID0gW107XG4gICAgICBmb3IgKGxldCBpID0gMDsgaSA8IHRoaXMuc2xvdHMubGVuZ3RoOyBpKyspIHtcbiAgICAgICAgaWYgKHRoaXMuc2xvdHNbaV0ub2NjdXBpZWRCeUlkID09PSBudWxsKSBmcmVlSW5kaWNlcy5wdXNoKGkpO1xuICAgICAgfVxuICAgICAgaWYgKGZyZWVJbmRpY2VzLmxlbmd0aCA9PT0gMCkgcmV0dXJuO1xuICAgICAgc2xvdElkeCA9IGZyZWVJbmRpY2VzW01hdGguZmxvb3IoTWF0aC5yYW5kb20oKSAqIGZyZWVJbmRpY2VzLmxlbmd0aCldO1xuICAgIH1cblxuICAgIGNvbnN0IHNsb3QgPSB0aGlzLnNsb3RzW3Nsb3RJZHhdO1xuICAgIGNvbnN0IGlkID0gdGhpcy5uZXh0RW50aXR5SWQrKztcbiAgICBzbG90Lm9jY3VwaWVkQnlJZCA9IGlkO1xuXG4gICAgLy8gRW50ZXIgc21vb3RobHkgZnJvbSB0b3Avc2lkZVxuICAgIGNvbnN0IHN0YXJ0WCA9IHNsb3QueCArIChzbG90LnggPCB0aGlzLnZpZXdXIC8gMiA/IC0xNDAgOiAxNDApO1xuICAgIGNvbnN0IHN0YXJ0WSA9IE1hdGgubWF4KDQwLCBzbG90LnkgLSA5MCk7XG5cbiAgICBjb25zdCBzcHJpdGUgPSB0aGlzLmFkZC5pbWFnZShpc0RlbW8gPyBzbG90LnggOiBzdGFydFgsIGlzRGVtbyA/IHNsb3QueSA6IHN0YXJ0WSwgJ2NlbGxfYmFzZScpO1xuICAgIHNwcml0ZS5zZXRTY2FsZSgodGhpcy5jZWxsUmFkaXVzICogMikgLyAyNDgpO1xuICAgIHNwcml0ZS5zZXREZXB0aCgxMCk7XG5cbiAgICAvLyBTdWJ0bGUgdGludCBkaXN0aW5jdGlvbiBmb3Igc3VidGxlIHZpc3VhbCBwb2xpc2ggd2l0aG91dCBnaXZpbmcgYXdheSBoaWRkZW4vdmlyYWwgcHJlbWF0dXJlbHlcbiAgICBpZiAodHlwZSA9PT0gJ2hpZGRlbicpIHtcbiAgICAgIHNwcml0ZS5zZXRUaW50KDB4ZDhjOGZmKTtcbiAgICB9XG5cbiAgICBjb25zdCBwYXRpZW5jZU1heCA9IHR5cGUgPT09ICdtdXRhdGVkJyA/IDE0LjUgOiB0eXBlID09PSAnaGlkZGVuJyA/IDEyLjUgOiAxMy4wO1xuICAgIGNvbnN0IGhlYWx0aHlTaGFwZSA9IEhFQUxUSFlfU0hBUEVTW01hdGguZmxvb3IoTWF0aC5yYW5kb20oKSAqIEhFQUxUSFlfU0hBUEVTLmxlbmd0aCldO1xuICAgIGNvbnN0IHZpcmFsU2hhcGUgPSBWSVJBTF9TSEFQRVNbTWF0aC5mbG9vcihNYXRoLnJhbmRvbSgpICogVklSQUxfU0hBUEVTLmxlbmd0aCldO1xuXG4gICAgY29uc3QgZW50aXR5OiBDZWxsRW50aXR5ID0ge1xuICAgICAgaWQsXG4gICAgICBzbG90SW5kZXg6IHNsb3RJZHgsXG4gICAgICBzcHJpdGUsXG4gICAgICB4OiBpc0RlbW8gPyBzbG90LnggOiBzdGFydFgsXG4gICAgICB5OiBpc0RlbW8gPyBzbG90LnkgOiBzdGFydFksXG4gICAgICB0YXJnZXRYOiBzbG90LngsXG4gICAgICB0YXJnZXRZOiBzbG90LnksXG4gICAgICByYWRpdXM6IHRoaXMuY2VsbFJhZGl1cyxcbiAgICAgIHR5cGUsXG4gICAgICBoZWFsdGh5U2hhcGUsXG4gICAgICB2aXJhbFNoYXBlLFxuICAgICAgc2hvd2luZ1ZpcmFsOiB0eXBlID09PSAnaW5mZWN0ZWQnID8gdHJ1ZSA6IHR5cGUgPT09ICdtdXRhdGVkJyA/IE1hdGgucmFuZG9tKCkgPCAwLjUgOiBmYWxzZSxcbiAgICAgIG11dGF0ZVRpbWVyOiAwLjc1ICsgTWF0aC5yYW5kb20oKSAqIDAuMjUsXG4gICAgICBtdXRhdGVJbnRlcnZhbDogMC43MiArIE1hdGgucmFuZG9tKCkgKiAwLjIyLFxuICAgICAgbXV0YXRpb25GbGFzaDogMCxcbiAgICAgIHNjYW5Qcm9ncmVzczogaXNEZW1vID8gMSA6IDAsXG4gICAgICBwYXRpZW5jZUxlZnQ6IHBhdGllbmNlTWF4LFxuICAgICAgcGF0aWVuY2VNYXgsXG4gICAgICByZXNvbHZpbmc6IGZhbHNlLFxuICAgIH07XG5cbiAgICB0aGlzLmNlbGxzLnB1c2goZW50aXR5KTtcbiAgfVxuXG4gIHByaXZhdGUgc3Bhd25XYXN0ZVBhcnRpY2xlKCk6IHZvaWQge1xuICAgIGNvbnN0IGZyb21MZWZ0ID0gTWF0aC5yYW5kb20oKSA8IDAuNTtcbiAgICAvLyBBaW0gYWNyb3NzIHRoZSBtaWRkbGUgaW5zcGVjdGlvbiBkZXNrIHpvbmUgc28gaXQgY2FuIGdlbnVpbmVseSBjcm9zcyB0aGUgc2Nhbm5lciBiZWFtXG4gICAgY29uc3QgdGFyZ2V0U2xvdCA9IHRoaXMuc2xvdHNbTWF0aC5mbG9vcihNYXRoLnJhbmRvbSgpICogdGhpcy5zbG90cy5sZW5ndGgpXTtcbiAgICBjb25zdCB5QmFzZSA9IHRhcmdldFNsb3QgPyB0YXJnZXRTbG90LnkgKyAoTWF0aC5yYW5kb20oKSAtIDAuMykgKiA5MCA6IHRoaXMudmlld0ggKiAwLjU7XG4gICAgY29uc3QgeCA9IGZyb21MZWZ0ID8gLTQ1IDogdGhpcy52aWV3VyArIDQ1O1xuICAgIGNvbnN0IHNwZWVkID0gNTggKyBNYXRoLnJhbmRvbSgpICogNDQ7XG4gICAgY29uc3QgdnggPSBmcm9tTGVmdCA/IHNwZWVkIDogLXNwZWVkO1xuICAgIGNvbnN0IHZ5ID0gKE1hdGgucmFuZG9tKCkgLSAwLjUpICogMTg7XG5cbiAgICBjb25zdCByYWRpdXMgPSBQaGFzZXIuTWF0aC5DbGFtcCh0aGlzLmNlbGxSYWRpdXMgKiAwLjUyLCAyNCwgMzgpO1xuICAgIGNvbnN0IHNwcml0ZSA9IHRoaXMuYWRkLmltYWdlKHgsIHlCYXNlLCAnd2FzdGVfcGFydGljbGUnKTtcbiAgICBzcHJpdGUuc2V0U2NhbGUoKHJhZGl1cyAqIDIpIC8gMjQwKTtcbiAgICBzcHJpdGUuc2V0RGVwdGgoMjgpO1xuXG4gICAgdGhpcy53YXN0ZXMucHVzaCh7XG4gICAgICBpZDogdGhpcy5uZXh0RW50aXR5SWQrKyxcbiAgICAgIHNwcml0ZSxcbiAgICAgIHgsXG4gICAgICB5OiB5QmFzZSxcbiAgICAgIHZ4LFxuICAgICAgdnksXG4gICAgICByYWRpdXMsXG4gICAgICByb3RTcGVlZDogKE1hdGgucmFuZG9tKCkgPCAwLjUgPyAtMSA6IDEpICogKDAuNCArIE1hdGgucmFuZG9tKCkgKiAwLjcpLFxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBmaW5kQmVhbUJsb2NraW5nV2FzdGUoY2VsbDogQ2VsbEVudGl0eSk6IFdhc3RlRW50aXR5IHwgbnVsbCB7XG4gICAgY29uc3QgeDEgPSB0aGlzLmVtaXR0ZXJYO1xuICAgIGNvbnN0IHkxID0gdGhpcy5lbWl0dGVyWTtcbiAgICBjb25zdCB4MiA9IGNlbGwueDtcbiAgICBjb25zdCB5MiA9IGNlbGwueTtcbiAgICBjb25zdCBkeCA9IHgyIC0geDE7XG4gICAgY29uc3QgZHkgPSB5MiAtIHkxO1xuICAgIGNvbnN0IGxlblNxID0gZHggKiBkeCArIGR5ICogZHk7XG4gICAgaWYgKGxlblNxIDwgMSkgcmV0dXJuIG51bGw7XG5cbiAgICBsZXQgY2xvc2VzdDogV2FzdGVFbnRpdHkgfCBudWxsID0gbnVsbDtcbiAgICBsZXQgYmVzdFQgPSBJbmZpbml0eTtcblxuICAgIGZvciAoY29uc3QgdyBvZiB0aGlzLndhc3Rlcykge1xuICAgICAgY29uc3QgdCA9IFBoYXNlci5NYXRoLkNsYW1wKCgody54IC0geDEpICogZHggKyAody55IC0geTEpICogZHkpIC8gbGVuU3EsIDAsIDEpO1xuICAgICAgY29uc3QgcHggPSB4MSArIHQgKiBkeDtcbiAgICAgIGNvbnN0IHB5ID0geTEgKyB0ICogZHk7XG4gICAgICBjb25zdCBkaXN0ID0gTWF0aC5oeXBvdCh3LnggLSBweCwgdy55IC0gcHkpO1xuICAgICAgaWYgKGRpc3QgPD0gdy5yYWRpdXMgKyAxNCAmJiB0IDwgYmVzdFQpIHtcbiAgICAgICAgYmVzdFQgPSB0O1xuICAgICAgICBjbG9zZXN0ID0gdztcbiAgICAgIH1cbiAgICB9XG4gICAgcmV0dXJuIGNsb3Nlc3Q7XG4gIH1cblxuICBwcml2YXRlIGhhbmRsZURlc2tQb2ludGVyKHB4OiBudW1iZXIsIHB5OiBudW1iZXIsIGFsbG93U2VsZWN0Q2VsbDogYm9vbGVhbik6IHZvaWQge1xuICAgIC8vIDEuIFByaW9yaXRpemUgY2xlYXJpbmcgd2FzdGUgcGFydGljbGVzIG9uIHRhcC9jbGlja1xuICAgIGlmICh0aGlzLnRyeUNsZWFyV2FzdGVBdChweCwgcHkpKSB7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgaWYgKCFhbGxvd1NlbGVjdENlbGwpIHJldHVybjtcblxuICAgIC8vIDIuIENoZWNrIGlmIHBsYXllciBjbGlja2VkIGEgY2VsbCB0byBmb2N1cyBzY2FubmVyXG4gICAgZm9yIChjb25zdCBjIG9mIHRoaXMuY2VsbHMpIHtcbiAgICAgIGlmIChjLnJlc29sdmluZykgY29udGludWU7XG4gICAgICBjb25zdCBkaXN0ID0gTWF0aC5oeXBvdChweCAtIGMueCwgcHkgLSBjLnkpO1xuICAgICAgaWYgKGRpc3QgPD0gYy5yYWRpdXMgKyAxNikge1xuICAgICAgICBpZiAodGhpcy5mb2N1c2VkQ2VsbElkICE9PSBjLmlkKSB7XG4gICAgICAgICAgdGhpcy5mb2N1c2VkQ2VsbElkID0gYy5pZDtcbiAgICAgICAgICB0aGlzLmNhbGxiYWNrcy5hdWRpby5wbGF5U2Z4KCdzY2FuJywgeyBqaXR0ZXI6IDAuMDYgfSk7XG4gICAgICAgICAgdGhpcy5lbWl0VUlTdGF0ZSgpO1xuICAgICAgICB9XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHRyeUNsZWFyV2FzdGVBdChweDogbnVtYmVyLCBweTogbnVtYmVyKTogYm9vbGVhbiB7XG4gICAgZm9yIChsZXQgaSA9IHRoaXMud2FzdGVzLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCB3ID0gdGhpcy53YXN0ZXNbaV07XG4gICAgICBpZiAoTWF0aC5oeXBvdChweCAtIHcueCwgcHkgLSB3LnkpIDw9IHcucmFkaXVzICsgMjApIHtcbiAgICAgICAgdGhpcy5wb3BXYXN0ZUF0SW5kZXgoaSk7XG4gICAgICAgIHJldHVybiB0cnVlO1xuICAgICAgfVxuICAgIH1cbiAgICByZXR1cm4gZmFsc2U7XG4gIH1cblxuICBwcml2YXRlIGNsZWFyTmVhcmVzdEJsb2NraW5nV2FzdGUoKTogdm9pZCB7XG4gICAgY29uc3QgZm9jdXNlZCA9IHRoaXMuZ2V0Rm9jdXNlZENlbGwoKTtcbiAgICBpZiAoZm9jdXNlZCkge1xuICAgICAgY29uc3QgYmxvY2tlciA9IHRoaXMuZmluZEJlYW1CbG9ja2luZ1dhc3RlKGZvY3VzZWQpO1xuICAgICAgaWYgKGJsb2NrZXIpIHtcbiAgICAgICAgY29uc3QgaWR4ID0gdGhpcy53YXN0ZXMuaW5kZXhPZihibG9ja2VyKTtcbiAgICAgICAgaWYgKGlkeCA+PSAwKSB7XG4gICAgICAgICAgdGhpcy5wb3BXYXN0ZUF0SW5kZXgoaWR4KTtcbiAgICAgICAgICByZXR1cm47XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKHRoaXMud2FzdGVzLmxlbmd0aCA+IDApIHtcbiAgICAgIHRoaXMucG9wV2FzdGVBdEluZGV4KDApO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBjbGVhckFsbFdhc3RlKCk6IG51bWJlciB7XG4gICAgY29uc3QgY291bnQgPSB0aGlzLndhc3Rlcy5sZW5ndGg7XG4gICAgd2hpbGUgKHRoaXMud2FzdGVzLmxlbmd0aCA+IDApIHtcbiAgICAgIHRoaXMucG9wV2FzdGVBdEluZGV4KHRoaXMud2FzdGVzLmxlbmd0aCAtIDEpO1xuICAgIH1cbiAgICByZXR1cm4gY291bnQ7XG4gIH1cblxuICBwcml2YXRlIHBvcFdhc3RlQXRJbmRleChpbmRleDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgdyA9IHRoaXMud2FzdGVzW2luZGV4XTtcbiAgICBpZiAoIXcpIHJldHVybjtcbiAgICBjb25zdCB7IHgsIHkgfSA9IHc7XG4gICAgdy5zcHJpdGUuZGVzdHJveSgpO1xuICAgIHRoaXMud2FzdGVzLnNwbGljZShpbmRleCwgMSk7XG5cbiAgICB0aGlzLnNjb3JlICs9IDE1ICogdGhpcy5nZXRNdWx0aXBsaWVyKCk7XG4gICAgdGhpcy5jYWxsYmFja3MuYXVkaW8ucGxheVNmeCgnd2FzdGVfcG9wJywgeyBqaXR0ZXI6IDAuMTIgfSk7XG4gICAgdGhpcy5zcGF3bkJ1cnN0UGFydGljbGVzKHgsIHksIDB4ZmJiZjI0LCA4KTtcbiAgICB0aGlzLnNwYXduRmxvYXRpbmdUZXh0KHgsIHkgLSAxMCwgYCskezE1ICogdGhpcy5nZXRNdWx0aXBsaWVyKCl9YCwgJyNmYmJmMjQnKTtcbiAgICB0aGlzLmVtaXRVSVN0YXRlKCk7XG4gIH1cblxuICBwcml2YXRlIGN5Y2xlRm9jdXNlZENlbGwoZGlyOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBhY3RpdmUgPSB0aGlzLmNlbGxzLmZpbHRlcigoYykgPT4gIWMucmVzb2x2aW5nKTtcbiAgICBpZiAoYWN0aXZlLmxlbmd0aCA9PT0gMCkgcmV0dXJuO1xuICAgIGNvbnN0IGlkeCA9IGFjdGl2ZS5maW5kSW5kZXgoKGMpID0+IGMuaWQgPT09IHRoaXMuZm9jdXNlZENlbGxJZCk7XG4gICAgY29uc3QgbmV4dElkeCA9IGlkeCA8IDAgPyAwIDogKGlkeCArIGRpciArIGFjdGl2ZS5sZW5ndGgpICUgYWN0aXZlLmxlbmd0aDtcbiAgICB0aGlzLmZvY3VzZWRDZWxsSWQgPSBhY3RpdmVbbmV4dElkeF0uaWQ7XG4gICAgdGhpcy5jYWxsYmFja3MuYXVkaW8ucGxheVNmeCgnc2NhbicsIHsgaml0dGVyOiAwLjA1IH0pO1xuICAgIHRoaXMuZW1pdFVJU3RhdGUoKTtcbiAgfVxuXG4gIHByaXZhdGUgYXV0b1NlbGVjdEZvY3VzQ2VsbCgpOiB2b2lkIHtcbiAgICBjb25zdCBjdXJyZW50ID0gdGhpcy5nZXRGb2N1c2VkQ2VsbCgpO1xuICAgIGlmIChjdXJyZW50ICYmICFjdXJyZW50LnJlc29sdmluZykgcmV0dXJuO1xuICAgIGNvbnN0IGFjdGl2ZSA9IHRoaXMuY2VsbHMuZmlsdGVyKChjKSA9PiAhYy5yZXNvbHZpbmcpO1xuICAgIGlmIChhY3RpdmUubGVuZ3RoID09PSAwKSB7XG4gICAgICB0aGlzLmZvY3VzZWRDZWxsSWQgPSBudWxsO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICAvLyBGb2N1cyB0aGUgbW9zdCB1cmdlbnQgY2VsbFxuICAgIGFjdGl2ZS5zb3J0KChhLCBiKSA9PiBhLnBhdGllbmNlTGVmdCAtIGIucGF0aWVuY2VMZWZ0KTtcbiAgICB0aGlzLmZvY3VzZWRDZWxsSWQgPSBhY3RpdmVbMF0uaWQ7XG4gIH1cblxuICBwcml2YXRlIGdldEZvY3VzZWRDZWxsKCk6IENlbGxFbnRpdHkgfCBudWxsIHtcbiAgICBpZiAodGhpcy5mb2N1c2VkQ2VsbElkID09PSBudWxsKSByZXR1cm4gbnVsbDtcbiAgICByZXR1cm4gdGhpcy5jZWxscy5maW5kKChjKSA9PiBjLmlkID09PSB0aGlzLmZvY3VzZWRDZWxsSWQgJiYgIWMucmVzb2x2aW5nKSA/PyBudWxsO1xuICB9XG5cbiAgcHVibGljIGlzc3VlVmVyZGljdChhY3Rpb246IFZlcmRpY3RBY3Rpb24pOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLnBhdXNlZCkgcmV0dXJuO1xuICAgIHRoaXMuY2FsbGJhY2tzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG5cbiAgICBpZiAodGhpcy5sb2NrZG93bkxlZnQgPiAwKSB7XG4gICAgICB0aGlzLmNhbGxiYWNrcy5hdWRpby5wbGF5U2Z4KCdsb2NrZG93bicsIHsgdm9sdW1lOiAwLjQ1IH0pO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGNvbnN0IGNlbGwgPSB0aGlzLmdldEZvY3VzZWRDZWxsKCk7XG4gICAgaWYgKCFjZWxsKSByZXR1cm47XG5cbiAgICBjb25zdCBjb3JyZWN0QWN0aW9uOiBWZXJkaWN0QWN0aW9uID1cbiAgICAgIGNlbGwudHlwZSA9PT0gJ2hlYWx0aHknXG4gICAgICAgID8gJ3NwYXJlJ1xuICAgICAgICA6IGNlbGwudHlwZSA9PT0gJ2hpZGRlbidcbiAgICAgICAgICA/ICduaydcbiAgICAgICAgICA6ICdhcG9wdG9zaXMnO1xuXG4gICAgY29uc3QgaXNDb3JyZWN0ID0gYWN0aW9uID09PSBjb3JyZWN0QWN0aW9uO1xuXG4gICAgLy8gUmVsZWFzZSBzbG90IGltbWVkaWF0ZWx5XG4gICAgdGhpcy5yZWxlYXNlQ2VsbFNsb3QoY2VsbCk7XG4gICAgY2VsbC5yZXNvbHZpbmcgPSB0cnVlO1xuXG4gICAgaWYgKGlzQ29ycmVjdCkge1xuICAgICAgY29uc3QgcHJldk11bHQgPSB0aGlzLmdldE11bHRpcGxpZXIoKTtcbiAgICAgIHRoaXMuc3RyZWFrICs9IDE7XG4gICAgICB0aGlzLmJlc3RTdHJlYWsgPSBNYXRoLm1heCh0aGlzLmJlc3RTdHJlYWssIHRoaXMuc3RyZWFrKTtcbiAgICAgIHRoaXMuY2VsbHNBdWRpdGVkICs9IDE7XG5cbiAgICAgIGNvbnN0IG11bHQgPSB0aGlzLmdldE11bHRpcGxpZXIoKTtcbiAgICAgIGNvbnN0IGJhc2VQb2ludHMgPVxuICAgICAgICBjZWxsLnR5cGUgPT09ICdtdXRhdGVkJyA/IDE1MCA6IGNlbGwudHlwZSA9PT0gJ2hpZGRlbicgPyAxMzAgOiAxMDA7XG4gICAgICBjb25zdCBzY2FuQm9udXMgPSBjZWxsLnNjYW5Qcm9ncmVzcyA+PSAwLjk4ID8gMjAgOiAwO1xuICAgICAgY29uc3QgZ2FpbmVkID0gKGJhc2VQb2ludHMgKyBzY2FuQm9udXMpICogbXVsdDtcbiAgICAgIHRoaXMuc2NvcmUgKz0gZ2FpbmVkO1xuXG4gICAgICBpZiAodGhpcy5zY29yZSA+IHRoaXMuaGlnaFNjb3JlKSB7XG4gICAgICAgIHRoaXMuaGlnaFNjb3JlID0gdGhpcy5zY29yZTtcbiAgICAgICAgdGhpcy5jYWxsYmFja3Mub25IaWdoU2NvcmVDaGFuZ2VkKHRoaXMuaGlnaFNjb3JlKTtcbiAgICAgIH1cblxuICAgICAgaWYgKG11bHQgPiBwcmV2TXVsdCkge1xuICAgICAgICB0aGlzLmNhbGxiYWNrcy5hdWRpby5wbGF5U2Z4KCdzdHJlYWsnKTtcbiAgICAgICAgdGhpcy5jYWxsYmFja3Mub25CYW5uZXIoe1xuICAgICAgICAgIHRleHQ6IGBTVFJFQUsgJHttdWx0fXggXHUyMDE0IFNDQU4gU1BFRUQgQk9PU1RFRCFgLFxuICAgICAgICAgIHRvbmU6ICdzdWNjZXNzJyxcbiAgICAgICAgICBkdXJhdGlvbk1zOiAxNDAwLFxuICAgICAgICB9KTtcbiAgICAgIH1cblxuICAgICAgaWYgKGFjdGlvbiA9PT0gJ3NwYXJlJykge1xuICAgICAgICB0aGlzLmNhbGxiYWNrcy5hdWRpby5wbGF5U2Z4KCdzcGFyZScpO1xuICAgICAgICB0aGlzLmFuaW1hdGVTcGFyZUNlbGwoY2VsbCwgZ2FpbmVkKTtcbiAgICAgIH0gZWxzZSBpZiAoYWN0aW9uID09PSAnYXBvcHRvc2lzJykge1xuICAgICAgICB0aGlzLmNhbGxiYWNrcy5hdWRpby5wbGF5U2Z4KCdhcG9wdG9zaXMnKTtcbiAgICAgICAgdGhpcy5hbmltYXRlQXBvcHRvc2lzQ2VsbChjZWxsLCBnYWluZWQpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy5jYWxsYmFja3MuYXVkaW8ucGxheVNmeCgnbmtfY2FsbCcpO1xuICAgICAgICB0aGlzLmFuaW1hdGVOa1N0cmlrZUNlbGwoY2VsbCwgZ2FpbmVkKTtcbiAgICAgIH1cbiAgICB9IGVsc2Uge1xuICAgICAgLy8gTWlzdGFrZSAtPiBTY2FubmVyIExvY2tkb3duIVxuICAgICAgdGhpcy5taXN0YWtlcyArPSAxO1xuICAgICAgdGhpcy5zdHJlYWsgPSAwO1xuICAgICAgdGhpcy5saXZlcyA9IE1hdGgubWF4KDAsIHRoaXMubGl2ZXMgLSAxKTtcbiAgICAgIHRoaXMubG9ja2Rvd25MZWZ0ID0gTE9DS0RPV05fRFVSQVRJT05fU0VDO1xuXG4gICAgICB0aGlzLmNhbGxiYWNrcy5hdWRpby5wbGF5U2Z4KCdsb2NrZG93bicpO1xuICAgICAgdGhpcy5jYW1lcmFzLm1haW4uc2hha2UoMjIwLCAwLjAwOCk7XG5cbiAgICAgIGNvbnN0IHJlYXNvbiA9IHRoaXMuZGVzY3JpYmVNaXN0YWtlKGNlbGwudHlwZSwgYWN0aW9uKTtcbiAgICAgIHRoaXMuY2FsbGJhY2tzLm9uQmFubmVyKHtcbiAgICAgICAgdGV4dDogYCR7cmVhc29ufSBcdTIwMTQgU0NBTk5FUiBMT0NLRE9XTiFgLFxuICAgICAgICB0b25lOiAnZGFuZ2VyJyxcbiAgICAgICAgZHVyYXRpb25NczogMjIwMCxcbiAgICAgIH0pO1xuXG4gICAgICB0aGlzLmFuaW1hdGVNaXN0YWtlQ2VsbChjZWxsKTtcblxuICAgICAgaWYgKHRoaXMubGl2ZXMgPD0gMCkge1xuICAgICAgICB0aGlzLmZpbmlzaFNoaWZ0KGZhbHNlKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICB0aGlzLmF1dG9TZWxlY3RGb2N1c0NlbGwoKTtcbiAgICB0aGlzLmVtaXRVSVN0YXRlKCk7XG4gIH1cblxuICBwcml2YXRlIGRlc2NyaWJlTWlzdGFrZShjZWxsVHlwZTogQ2VsbFR5cGUsIGFjdGlvbjogVmVyZGljdEFjdGlvbik6IHN0cmluZyB7XG4gICAgaWYgKGNlbGxUeXBlID09PSAnaGVhbHRoeScgJiYgYWN0aW9uID09PSAnYXBvcHRvc2lzJykge1xuICAgICAgcmV0dXJuICdIRUFMVEhZIENFTEwgREVTVFJPWUVEJztcbiAgICB9XG4gICAgaWYgKGNlbGxUeXBlID09PSAnaGVhbHRoeScgJiYgYWN0aW9uID09PSAnbmsnKSB7XG4gICAgICByZXR1cm4gJ0hFQUxUSFkgQ0VMTCBUQVJHRVRFRCBCWSBOSyc7XG4gICAgfVxuICAgIGlmIChjZWxsVHlwZSA9PT0gJ2hpZGRlbicpIHtcbiAgICAgIHJldHVybiAnSElEREVOIE1IQy1JIFJFUVVJUkVEIE5LIENFTEwnO1xuICAgIH1cbiAgICBpZiAoYWN0aW9uID09PSAnc3BhcmUnKSB7XG4gICAgICByZXR1cm4gY2VsbFR5cGUgPT09ICdtdXRhdGVkJyA/ICdNVVRBVEVEIFZJUlVTIFNQQVJFRCcgOiAnVklSVVMgU1BBUkVEJztcbiAgICB9XG4gICAgcmV0dXJuICdNSEMtSSBWSVNJQkxFIFx1MjAxNCBVU0UgQVBPUFRPU0lTJztcbiAgfVxuXG4gIHByaXZhdGUgaGFuZGxlQ2VsbFRpbWVvdXQoY2VsbDogQ2VsbEVudGl0eSk6IHZvaWQge1xuICAgIHRoaXMucmVsZWFzZUNlbGxTbG90KGNlbGwpO1xuICAgIGNlbGwucmVzb2x2aW5nID0gdHJ1ZTtcblxuICAgIGlmIChjZWxsLnR5cGUgIT09ICdoZWFsdGh5Jykge1xuICAgICAgLy8gSW5mZWN0ZWQgLyBNdXRhdGVkIC8gSGlkZGVuIHZpcnVzIGVzY2FwZWQhXG4gICAgICB0aGlzLnN0cmVhayA9IDA7XG4gICAgICB0aGlzLm1pc3Rha2VzICs9IDE7XG4gICAgICB0aGlzLmxpdmVzID0gTWF0aC5tYXgoMCwgdGhpcy5saXZlcyAtIDEpO1xuICAgICAgdGhpcy5jYWxsYmFja3MuYXVkaW8ucGxheVNmeCgnbG9ja2Rvd24nKTtcbiAgICAgIHRoaXMuY2FtZXJhcy5tYWluLnNoYWtlKDE4MCwgMC4wMDYpO1xuICAgICAgdGhpcy5jYWxsYmFja3Mub25CYW5uZXIoe1xuICAgICAgICB0ZXh0OiAnSU5GRUNURUQgQ0VMTCBFU0NBUEVEISAtMSBJTlRFR1JJVFknLFxuICAgICAgICB0b25lOiAnZGFuZ2VyJyxcbiAgICAgICAgZHVyYXRpb25NczogMTgwMCxcbiAgICAgIH0pO1xuICAgICAgdGhpcy5zcGF3bkZsb2F0aW5nVGV4dChjZWxsLngsIGNlbGwueSwgJ0VTQ0FQRUQhJywgJyNmZjNiN2YnKTtcblxuICAgICAgaWYgKHRoaXMubGl2ZXMgPD0gMCkge1xuICAgICAgICB0aGlzLnJlbW92ZUNlbGxFbnRpdHkoY2VsbCk7XG4gICAgICAgIHRoaXMuZmluaXNoU2hpZnQoZmFsc2UpO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgfVxuXG4gICAgdGhpcy50d2VlbnMuYWRkKHtcbiAgICAgIHRhcmdldHM6IGNlbGwuc3ByaXRlLFxuICAgICAgYWxwaGE6IDAsXG4gICAgICB5OiBjZWxsLnkgLSA2MCxcbiAgICAgIGR1cmF0aW9uOiAzMjAsXG4gICAgICBvbkNvbXBsZXRlOiAoKSA9PiB0aGlzLnJlbW92ZUNlbGxFbnRpdHkoY2VsbCksXG4gICAgfSk7XG4gICAgdGhpcy5hdXRvU2VsZWN0Rm9jdXNDZWxsKCk7XG4gIH1cblxuICBwcml2YXRlIHJlbGVhc2VDZWxsU2xvdChjZWxsOiBDZWxsRW50aXR5KTogdm9pZCB7XG4gICAgY29uc3Qgc2xvdCA9IHRoaXMuc2xvdHNbY2VsbC5zbG90SW5kZXhdO1xuICAgIGlmIChzbG90ICYmIHNsb3Qub2NjdXBpZWRCeUlkID09PSBjZWxsLmlkKSB7XG4gICAgICBzbG90Lm9jY3VwaWVkQnlJZCA9IG51bGw7XG4gICAgfVxuICAgIGlmICh0aGlzLmZvY3VzZWRDZWxsSWQgPT09IGNlbGwuaWQpIHtcbiAgICAgIHRoaXMuZm9jdXNlZENlbGxJZCA9IG51bGw7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSByZW1vdmVDZWxsRW50aXR5KGNlbGw6IENlbGxFbnRpdHkpOiB2b2lkIHtcbiAgICBjZWxsLnNwcml0ZS5kZXN0cm95KCk7XG4gICAgY29uc3QgaWR4ID0gdGhpcy5jZWxscy5pbmRleE9mKGNlbGwpO1xuICAgIGlmIChpZHggPj0gMCkgdGhpcy5jZWxscy5zcGxpY2UoaWR4LCAxKTtcbiAgfVxuXG4gIHByaXZhdGUgYW5pbWF0ZVNwYXJlQ2VsbChjZWxsOiBDZWxsRW50aXR5LCBwb2ludHM6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMuc3Bhd25GbG9hdGluZ1RleHQoY2VsbC54LCBjZWxsLnkgLSAxNCwgYENMRUFSRUQgKyR7cG9pbnRzfWAsICcjMzRkMzk5Jyk7XG4gICAgdGhpcy5zcGF3bkJ1cnN0UGFydGljbGVzKGNlbGwueCwgY2VsbC55LCAweDM0ZDM5OSwgOCk7XG4gICAgY2VsbC5zcHJpdGUuc2V0VGludCgweDZlZTdiNyk7XG4gICAgdGhpcy50d2VlbnMuYWRkKHtcbiAgICAgIHRhcmdldHM6IGNlbGwuc3ByaXRlLFxuICAgICAgeTogY2VsbC55IC0gOTAsXG4gICAgICBhbHBoYTogMCxcbiAgICAgIHNjYWxlOiBjZWxsLnNwcml0ZS5zY2FsZSAqIDAuODUsXG4gICAgICBkdXJhdGlvbjogNDIwLFxuICAgICAgZWFzZTogJ0N1YmljLmVhc2VPdXQnLFxuICAgICAgb25Db21wbGV0ZTogKCkgPT4gdGhpcy5yZW1vdmVDZWxsRW50aXR5KGNlbGwpLFxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBhbmltYXRlQXBvcHRvc2lzQ2VsbChjZWxsOiBDZWxsRW50aXR5LCBwb2ludHM6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMuc3Bhd25GbG9hdGluZ1RleHQoY2VsbC54LCBjZWxsLnkgLSAxNCwgYEFQT1BUT1NJUyArJHtwb2ludHN9YCwgJyNmZjg1YWUnKTtcblxuICAgIC8vIENsZWFuLCBwZWFjZWZ1bCBnZW9tZXRyaWMgc2VsZi1kZXN0cnVjdGlvbiBpbnRvIDYgbmVhdCBhcG9wdG90aWMgYm9kaWVzXG4gICAgY29uc3QgY3ggPSBjZWxsLng7XG4gICAgY29uc3QgY3kgPSBjZWxsLnk7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCA2OyBpKyspIHtcbiAgICAgIGNvbnN0IGEgPSAoTWF0aC5QSSAqIDIgKiBpKSAvIDY7XG4gICAgICBjb25zdCBib2R5ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCgyNSk7XG4gICAgICBib2R5LmZpbGxTdHlsZShpICUgMiA9PT0gMCA/IDB4MDBmMGZmIDogMHhmZjNiN2YsIDAuODUpO1xuICAgICAgYm9keS5saW5lU3R5bGUoMiwgMHhmZmZmZmYsIDAuOSk7XG4gICAgICBib2R5LmZpbGxDaXJjbGUoMCwgMCwgOCk7XG4gICAgICBib2R5LnN0cm9rZUNpcmNsZSgwLCAwLCA4KTtcbiAgICAgIGJvZHkuc2V0UG9zaXRpb24oY3gsIGN5KTtcblxuICAgICAgdGhpcy50d2VlbnMuYWRkKHtcbiAgICAgICAgdGFyZ2V0czogYm9keSxcbiAgICAgICAgeDogY3ggKyBNYXRoLmNvcyhhKSAqICh0aGlzLmNlbGxSYWRpdXMgKiAwLjk1KSxcbiAgICAgICAgeTogY3kgKyBNYXRoLnNpbihhKSAqICh0aGlzLmNlbGxSYWRpdXMgKiAwLjk1KSxcbiAgICAgICAgc2NhbGU6IDAuMTUsXG4gICAgICAgIGFscGhhOiAwLFxuICAgICAgICBkdXJhdGlvbjogNTIwLFxuICAgICAgICBlYXNlOiAnUXVhZC5lYXNlT3V0JyxcbiAgICAgICAgb25Db21wbGV0ZTogKCkgPT4gYm9keS5kZXN0cm95KCksXG4gICAgICB9KTtcbiAgICB9XG5cbiAgICAvLyBTbW9vdGggaW1wbG9zaW9uIG9mIHBhcmVudCBjZWxsXG4gICAgdGhpcy50d2VlbnMuYWRkKHtcbiAgICAgIHRhcmdldHM6IGNlbGwuc3ByaXRlLFxuICAgICAgc2NhbGU6IDAuMDgsXG4gICAgICBhbHBoYTogMCxcbiAgICAgIGR1cmF0aW9uOiAzNjAsXG4gICAgICBlYXNlOiAnQmFjay5lYXNlSW4nLFxuICAgICAgb25Db21wbGV0ZTogKCkgPT4gdGhpcy5yZW1vdmVDZWxsRW50aXR5KGNlbGwpLFxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBhbmltYXRlTmtTdHJpa2VDZWxsKGNlbGw6IENlbGxFbnRpdHksIHBvaW50czogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5zcGF3bkZsb2F0aW5nVGV4dChjZWxsLngsIGNlbGwueSAtIDE0LCBgTksgU1RSSUtFICske3BvaW50c31gLCAnI2Q4YjRmZScpO1xuXG4gICAgLy8gU3VtbW9uIE5hdHVyYWwgS2lsbGVyIGNlbGwgc2VudGluZWwgc3RyZWFraW5nIGFjcm9zcyB0aGUgZGVzayFcbiAgICBjb25zdCBmcm9tTGVmdCA9IGNlbGwueCA+PSB0aGlzLnZpZXdXIC8gMjtcbiAgICBjb25zdCBzdGFydFggPSBmcm9tTGVmdCA/IC03MCA6IHRoaXMudmlld1cgKyA3MDtcbiAgICBjb25zdCBlbmRYID0gZnJvbUxlZnQgPyB0aGlzLnZpZXdXICsgOTAgOiAtOTA7XG4gICAgY29uc3QgbmsgPSB0aGlzLmFkZC5pbWFnZShzdGFydFgsIGNlbGwueSwgJ25rX2NlbGwnKS5zZXREZXB0aCgzMik7XG4gICAgbmsuc2V0U2NhbGUoKHRoaXMuY2VsbFJhZGl1cyAqIDEuNTUpIC8gMjAwKTtcbiAgICBpZiAoIWZyb21MZWZ0KSB7XG4gICAgICBuay5zZXRGbGlwWCh0cnVlKTtcbiAgICB9XG5cbiAgICAvLyBWaW9sZXQgc2hvY2t3YXZlIHJpbmcgYXQgdGFyZ2V0XG4gICAgY29uc3QgcmluZyA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoMjYpO1xuICAgIHJpbmcuc2V0UG9zaXRpb24oY2VsbC54LCBjZWxsLnkpO1xuICAgIHJpbmcubGluZVN0eWxlKDQsIDB4YzA4NGZjLCAwLjk1KTtcbiAgICByaW5nLnN0cm9rZUNpcmNsZSgwLCAwLCAxNCk7XG5cbiAgICB0aGlzLnR3ZWVucy5hZGQoe1xuICAgICAgdGFyZ2V0czogbmssXG4gICAgICB4OiBjZWxsLngsXG4gICAgICBkdXJhdGlvbjogMTkwLFxuICAgICAgZWFzZTogJ0N1YmljLmVhc2VPdXQnLFxuICAgICAgb25Db21wbGV0ZTogKCkgPT4ge1xuICAgICAgICB0aGlzLnNwYXduQnVyc3RQYXJ0aWNsZXMoY2VsbC54LCBjZWxsLnksIDB4YzA4NGZjLCAxMik7XG4gICAgICAgIHRoaXMudHdlZW5zLmFkZCh7XG4gICAgICAgICAgdGFyZ2V0czogcmluZyxcbiAgICAgICAgICBzY2FsZTogNC41LFxuICAgICAgICAgIGFscGhhOiAwLFxuICAgICAgICAgIGR1cmF0aW9uOiAzNDAsXG4gICAgICAgICAgZWFzZTogJ1F1YWQuZWFzZU91dCcsXG4gICAgICAgICAgb25Db21wbGV0ZTogKCkgPT4gcmluZy5kZXN0cm95KCksXG4gICAgICAgIH0pO1xuICAgICAgICB0aGlzLnR3ZWVucy5hZGQoe1xuICAgICAgICAgIHRhcmdldHM6IGNlbGwuc3ByaXRlLFxuICAgICAgICAgIHNjYWxlOiAwLjEsXG4gICAgICAgICAgYWxwaGE6IDAsXG4gICAgICAgICAgZHVyYXRpb246IDI0MCxcbiAgICAgICAgICBvbkNvbXBsZXRlOiAoKSA9PiB0aGlzLnJlbW92ZUNlbGxFbnRpdHkoY2VsbCksXG4gICAgICAgIH0pO1xuICAgICAgICB0aGlzLnR3ZWVucy5hZGQoe1xuICAgICAgICAgIHRhcmdldHM6IG5rLFxuICAgICAgICAgIHg6IGVuZFgsXG4gICAgICAgICAgeTogY2VsbC55IC0gMzUsXG4gICAgICAgICAgYWxwaGE6IDAuMixcbiAgICAgICAgICBkdXJhdGlvbjogMjgwLFxuICAgICAgICAgIGVhc2U6ICdDdWJpYy5lYXNlSW4nLFxuICAgICAgICAgIG9uQ29tcGxldGU6ICgpID0+IG5rLmRlc3Ryb3koKSxcbiAgICAgICAgfSk7XG4gICAgICB9LFxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBhbmltYXRlTWlzdGFrZUNlbGwoY2VsbDogQ2VsbEVudGl0eSk6IHZvaWQge1xuICAgIHRoaXMuc3Bhd25GbG9hdGluZ1RleHQoY2VsbC54LCBjZWxsLnkgLSAxNCwgJ1dST05HIFZFUkRJQ1QhJywgJyNmZjMzNTgnKTtcbiAgICBjZWxsLnNwcml0ZS5zZXRUaW50KDB4ZmYzMzU4KS5zZXRUaW50TW9kZShQaGFzZXIuVGludE1vZGVzLkZJTEwpO1xuICAgIHRoaXMudHdlZW5zLmFkZCh7XG4gICAgICB0YXJnZXRzOiBjZWxsLnNwcml0ZSxcbiAgICAgIGFscGhhOiAwLFxuICAgICAgc2NhbGU6IGNlbGwuc3ByaXRlLnNjYWxlICogMS4yNSxcbiAgICAgIGR1cmF0aW9uOiAzMjAsXG4gICAgICBvbkNvbXBsZXRlOiAoKSA9PiB0aGlzLnJlbW92ZUNlbGxFbnRpdHkoY2VsbCksXG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIHNwYXduQnVyc3RQYXJ0aWNsZXMoeDogbnVtYmVyLCB5OiBudW1iZXIsIGNvbG9yOiBudW1iZXIsIGNvdW50OiBudW1iZXIpOiB2b2lkIHtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IGNvdW50OyBpKyspIHtcbiAgICAgIGNvbnN0IGEgPSAoTWF0aC5QSSAqIDIgKiBpKSAvIGNvdW50ICsgTWF0aC5yYW5kb20oKSAqIDAuNDtcbiAgICAgIGNvbnN0IGRpc3QgPSAyOCArIE1hdGgucmFuZG9tKCkgKiAzNDtcbiAgICAgIGNvbnN0IGRvdCA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoMzApO1xuICAgICAgZG90LmZpbGxTdHlsZShjb2xvciwgMC45NSk7XG4gICAgICBkb3QuZmlsbENpcmNsZSgwLCAwLCAzLjUpO1xuICAgICAgZG90LnNldFBvc2l0aW9uKHgsIHkpO1xuICAgICAgdGhpcy50d2VlbnMuYWRkKHtcbiAgICAgICAgdGFyZ2V0czogZG90LFxuICAgICAgICB4OiB4ICsgTWF0aC5jb3MoYSkgKiBkaXN0LFxuICAgICAgICB5OiB5ICsgTWF0aC5zaW4oYSkgKiBkaXN0LFxuICAgICAgICBhbHBoYTogMCxcbiAgICAgICAgc2NhbGU6IDAuMixcbiAgICAgICAgZHVyYXRpb246IDMyMCArIE1hdGgucmFuZG9tKCkgKiAxNDAsXG4gICAgICAgIGVhc2U6ICdRdWFkLmVhc2VPdXQnLFxuICAgICAgICBvbkNvbXBsZXRlOiAoKSA9PiBkb3QuZGVzdHJveSgpLFxuICAgICAgfSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBzcGF3bkZsb2F0aW5nVGV4dCh4OiBudW1iZXIsIHk6IG51bWJlciwgdGV4dDogc3RyaW5nLCBjb2xvcjogc3RyaW5nKTogdm9pZCB7XG4gICAgY29uc3QgbGFiZWwgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoeCwgeSwgdGV4dCwge1xuICAgICAgICBmb250RmFtaWx5OiAnQ2hha3JhIFBldGNoLCBzYW5zLXNlcmlmJyxcbiAgICAgICAgZm9udFNpemU6ICcxOHB4JyxcbiAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICAgIGNvbG9yLFxuICAgICAgICBzdHJva2U6ICcjMDQwYjE0JyxcbiAgICAgICAgc3Ryb2tlVGhpY2tuZXNzOiA0LFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41KVxuICAgICAgLnNldERlcHRoKDM1KTtcblxuICAgIHRoaXMudHdlZW5zLmFkZCh7XG4gICAgICB0YXJnZXRzOiBsYWJlbCxcbiAgICAgIHk6IHkgLSA0MixcbiAgICAgIGFscGhhOiAwLFxuICAgICAgZHVyYXRpb246IDc1MCxcbiAgICAgIGVhc2U6ICdDdWJpYy5lYXNlT3V0JyxcbiAgICAgIG9uQ29tcGxldGU6ICgpID0+IGxhYmVsLmRlc3Ryb3koKSxcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyRHluYW1pY0xheWVycygpOiB2b2lkIHtcbiAgICAvLyAxLiBBbWJpZW50IGZsb2F0aW5nIG1pY3Jvc2NvcGljIG1vdGVzICYgZGVzayBzbG90IHBhZHNcbiAgICB0aGlzLmFtYmllbnRHcmFwaGljcy5jbGVhcigpO1xuICAgIGZvciAoY29uc3QgbSBvZiB0aGlzLmFtYmllbnRNb3Rlcykge1xuICAgICAgdGhpcy5hbWJpZW50R3JhcGhpY3MuZmlsbFN0eWxlKDB4MDBmMGZmLCBtLmFscGhhKTtcbiAgICAgIHRoaXMuYW1iaWVudEdyYXBoaWNzLmZpbGxDaXJjbGUobS54ICogdGhpcy52aWV3VywgbS55ICogdGhpcy52aWV3SCwgbS5yKTtcbiAgICB9XG5cbiAgICAvLyBEcmF3IHN1YnRsZSBnZW9tZXRyaWMgZG9ja2luZyBwYWRzIGZvciBlYWNoIGRlc2sgc2xvdFxuICAgIGZvciAoY29uc3QgcyBvZiB0aGlzLnNsb3RzKSB7XG4gICAgICBjb25zdCBvY2N1cGllZCA9IHMub2NjdXBpZWRCeUlkICE9PSBudWxsO1xuICAgICAgdGhpcy5hbWJpZW50R3JhcGhpY3MubGluZVN0eWxlKDEuNSwgMHgwMGYwZmYsIG9jY3VwaWVkID8gMC4yNCA6IDAuMTIpO1xuICAgICAgdGhpcy5hbWJpZW50R3JhcGhpY3Muc3Ryb2tlQ2lyY2xlKHMueCwgcy55LCB0aGlzLmNlbGxSYWRpdXMgKyAxNCk7XG4gICAgfVxuXG4gICAgLy8gMi4gU2Nhbm5lciBCZWFtIGZyb20gRW1pdHRlciB0byBGb2N1c2VkIENlbGxcbiAgICB0aGlzLmJlYW1HcmFwaGljcy5jbGVhcigpO1xuICAgIGNvbnN0IGZvY3VzZWQgPSB0aGlzLmdldEZvY3VzZWRDZWxsKCk7XG4gICAgaWYgKHRoaXMuc2NyZWVuID09PSAncGxheWluZycgfHwgdGhpcy5zY3JlZW4gPT09ICd0aXRsZScpIHtcbiAgICAgIGlmIChmb2N1c2VkKSB7XG4gICAgICAgIGNvbnN0IHR4ID0gdGhpcy5iZWFtQmxvY2tlZCA/IHRoaXMuYmVhbUhpdFggOiBmb2N1c2VkLng7XG4gICAgICAgIGNvbnN0IHR5ID0gdGhpcy5iZWFtQmxvY2tlZCA/IHRoaXMuYmVhbUhpdFkgOiBmb2N1c2VkLnk7XG4gICAgICAgIGRyYXdTY2FubmVyQmVhbShcbiAgICAgICAgICB0aGlzLmJlYW1HcmFwaGljcyxcbiAgICAgICAgICB0aGlzLmVtaXR0ZXJYLFxuICAgICAgICAgIHRoaXMuZW1pdHRlclksXG4gICAgICAgICAgdHgsXG4gICAgICAgICAgdHksXG4gICAgICAgICAgdGhpcy5iZWFtQmxvY2tlZCxcbiAgICAgICAgICB0aGlzLmxvY2tkb3duTGVmdCA+IDAsXG4gICAgICAgICAgdGhpcy5lbGFwc2VkU2VjLFxuICAgICAgICApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgZHJhd1NjYW5uZXJCZWFtKFxuICAgICAgICAgIHRoaXMuYmVhbUdyYXBoaWNzLFxuICAgICAgICAgIHRoaXMuZW1pdHRlclgsXG4gICAgICAgICAgdGhpcy5lbWl0dGVyWSxcbiAgICAgICAgICB0aGlzLmVtaXR0ZXJYLFxuICAgICAgICAgIHRoaXMuZW1pdHRlclkgLSA2MCxcbiAgICAgICAgICBmYWxzZSxcbiAgICAgICAgICB0aGlzLmxvY2tkb3duTGVmdCA+IDAsXG4gICAgICAgICAgdGhpcy5lbGFwc2VkU2VjLFxuICAgICAgICApO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIDMuIERyYXcgTUhDLUkgd2luZG93cyAmIHBlcHRpZGVzIG9uIGFsbCBhY3RpdmUgY2VsbHNcbiAgICB0aGlzLm92ZXJsYXlHcmFwaGljcy5jbGVhcigpO1xuICAgIGZvciAoY29uc3QgYyBvZiB0aGlzLmNlbGxzKSB7XG4gICAgICBpZiAoYy5yZXNvbHZpbmcpIGNvbnRpbnVlO1xuICAgICAgY29uc3QgYm9iWSA9IE1hdGguc2luKHRoaXMuZWxhcHNlZFNlYyAqIDIuMiArIGMuaWQpICogMi41O1xuICAgICAgZHJhd0NlbGxNaGNXaW5kb3coe1xuICAgICAgICBnOiB0aGlzLm92ZXJsYXlHcmFwaGljcyxcbiAgICAgICAgeDogYy54LFxuICAgICAgICB5OiBjLnkgKyBib2JZLFxuICAgICAgICByYWRpdXM6IGMucmFkaXVzLFxuICAgICAgICBjZWxsVHlwZTogYy50eXBlLFxuICAgICAgICBoZWFsdGh5U2hhcGU6IGMuaGVhbHRoeVNoYXBlLFxuICAgICAgICB2aXJhbFNoYXBlOiBjLnZpcmFsU2hhcGUsXG4gICAgICAgIHNob3dpbmdWaXJhbDogYy5zaG93aW5nVmlyYWwsXG4gICAgICAgIG11dGF0aW9uRmxhc2g6IGMubXV0YXRpb25GbGFzaCxcbiAgICAgICAgc2NhblByb2dyZXNzOiBjLnNjYW5Qcm9ncmVzcyxcbiAgICAgICAgZm9jdXNlZDogYy5pZCA9PT0gdGhpcy5mb2N1c2VkQ2VsbElkLFxuICAgICAgICBiZWFtQmxvY2tlZDogYy5pZCA9PT0gdGhpcy5mb2N1c2VkQ2VsbElkICYmIHRoaXMuYmVhbUJsb2NrZWQsXG4gICAgICAgIHBhdGllbmNlUmF0aW86IGMucGF0aWVuY2VMZWZ0IC8gYy5wYXRpZW5jZU1heCxcbiAgICAgICAgdGltZVNlYzogdGhpcy5lbGFwc2VkU2VjLFxuICAgICAgfSk7XG4gICAgfVxuXG4gICAgLy8gNC4gQ3JpbXNvbiBlZGdlIHB1bHNlIGR1cmluZyBTY2FubmVyIExvY2tkb3duXG4gICAgdGhpcy5sb2NrZG93bk92ZXJsYXlHcmFwaGljcy5jbGVhcigpO1xuICAgIGlmICh0aGlzLmxvY2tkb3duTGVmdCA+IDAgJiYgdGhpcy5zY3JlZW4gPT09ICdwbGF5aW5nJykge1xuICAgICAgY29uc3QgcHVsc2UgPSAwLjIyICsgMC4xNCAqIE1hdGguc2luKHRoaXMuZWxhcHNlZFNlYyAqIDE2KTtcbiAgICAgIHRoaXMubG9ja2Rvd25PdmVybGF5R3JhcGhpY3MubGluZVN0eWxlKDEwLCAweGZmMzM1OCwgcHVsc2UpO1xuICAgICAgdGhpcy5sb2NrZG93bk92ZXJsYXlHcmFwaGljcy5zdHJva2VSZWN0KDUsIDUsIHRoaXMudmlld1cgLSAxMCwgdGhpcy52aWV3SCAtIDEwKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHBvbGxHYW1lcGFkKCk6IHZvaWQge1xuICAgIGlmICh0eXBlb2YgbmF2aWdhdG9yID09PSAndW5kZWZpbmVkJyB8fCAhbmF2aWdhdG9yLmdldEdhbWVwYWRzKSByZXR1cm47XG4gICAgY29uc3QgcGFkcyA9IG5hdmlnYXRvci5nZXRHYW1lcGFkcygpO1xuICAgIGNvbnN0IHBhZCA9IHBhZHM/LlswXTtcbiAgICBpZiAoIXBhZCkgcmV0dXJuO1xuXG4gICAgY29uc3QgcHJlc3NlZCA9IChpZHg6IG51bWJlcik6IGJvb2xlYW4gPT4ge1xuICAgICAgY29uc3Qgbm93ID0gQm9vbGVhbihwYWQuYnV0dG9uc1tpZHhdPy5wcmVzc2VkKTtcbiAgICAgIGNvbnN0IHByZXYgPSBCb29sZWFuKHRoaXMucHJldkdhbWVwYWRCdXR0b25zW2lkeF0pO1xuICAgICAgdGhpcy5wcmV2R2FtZXBhZEJ1dHRvbnNbaWR4XSA9IG5vdztcbiAgICAgIHJldHVybiBub3cgJiYgIXByZXY7XG4gICAgfTtcblxuICAgIGlmIChwcmVzc2VkKDApKSB0aGlzLmlzc3VlVmVyZGljdCgnc3BhcmUnKTsgLy8gQSAvIENyb3NzXG4gICAgaWYgKHByZXNzZWQoMSkpIHRoaXMuaXNzdWVWZXJkaWN0KCdhcG9wdG9zaXMnKTsgLy8gQiAvIENpcmNsZVxuICAgIGlmIChwcmVzc2VkKDIpKSB0aGlzLmlzc3VlVmVyZGljdCgnbmsnKTsgLy8gWCAvIFNxdWFyZVxuICAgIGlmIChwcmVzc2VkKDMpKSB0aGlzLmNsZWFyTmVhcmVzdEJsb2NraW5nV2FzdGUoKTsgLy8gWSAvIFRyaWFuZ2xlXG4gICAgaWYgKHByZXNzZWQoNCkpIHRoaXMuY3ljbGVGb2N1c2VkQ2VsbCgtMSk7IC8vIExCXG4gICAgaWYgKHByZXNzZWQoNSkpIHRoaXMuY3ljbGVGb2N1c2VkQ2VsbCgxKTsgLy8gUkJcbiAgfVxuXG4gIHByaXZhdGUgZmluaXNoU2hpZnQodmljdG9yeTogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMuc2NyZWVuID0gJ2dhbWVvdmVyJztcbiAgICB0aGlzLnZpY3RvcnkgPSB2aWN0b3J5O1xuICAgIHRoaXMubG9ja2Rvd25MZWZ0ID0gMDtcblxuICAgIGlmICh0aGlzLnNjb3JlID4gdGhpcy5oaWdoU2NvcmUpIHtcbiAgICAgIHRoaXMuaGlnaFNjb3JlID0gdGhpcy5zY29yZTtcbiAgICAgIHRoaXMuY2FsbGJhY2tzLm9uSGlnaFNjb3JlQ2hhbmdlZCh0aGlzLmhpZ2hTY29yZSk7XG4gICAgfVxuXG4gICAgdGhpcy5jYWxsYmFja3MuYXVkaW8ucGxheVNmeCh2aWN0b3J5ID8gJ3N0cmVhaycgOiAnbG9ja2Rvd24nKTtcbiAgICB0aGlzLmVtaXRVSVN0YXRlKCk7XG4gIH1cblxuICBwcml2YXRlIGVtaXRVSVN0YXRlKCk6IHZvaWQge1xuICAgIGNvbnN0IGZvY3VzZWQgPSB0aGlzLmdldEZvY3VzZWRDZWxsKCk7XG4gICAgdGhpcy5jYWxsYmFja3Mub25VSVN0YXRlKHtcbiAgICAgIHNjcmVlbjogdGhpcy5zY3JlZW4sXG4gICAgICBzY29yZTogdGhpcy5zY29yZSxcbiAgICAgIGhpZ2hTY29yZTogdGhpcy5oaWdoU2NvcmUsXG4gICAgICBzdHJlYWs6IHRoaXMuc3RyZWFrLFxuICAgICAgbXVsdGlwbGllcjogdGhpcy5nZXRNdWx0aXBsaWVyKCksXG4gICAgICBsaXZlczogdGhpcy5saXZlcyxcbiAgICAgIG1heExpdmVzOiBNQVhfSU5URUdSSVRZLFxuICAgICAgdGltZUxlZnQ6IHRoaXMudGltZUxlZnQsXG4gICAgICBsb2NrZG93bkxlZnQ6IHRoaXMubG9ja2Rvd25MZWZ0LFxuICAgICAgbG9ja2Rvd25EdXJhdGlvbjogTE9DS0RPV05fRFVSQVRJT05fU0VDLFxuICAgICAgYmVhbUJsb2NrZWQ6IHRoaXMuYmVhbUJsb2NrZWQsXG4gICAgICBoYXNGb2N1c2VkQ2VsbDogQm9vbGVhbihmb2N1c2VkKSxcbiAgICAgIGZvY3VzZWRTY2FuUHJvZ3Jlc3M6IGZvY3VzZWQgPyBmb2N1c2VkLnNjYW5Qcm9ncmVzcyA6IDAsXG4gICAgICBjZWxsc0F1ZGl0ZWQ6IHRoaXMuY2VsbHNBdWRpdGVkLFxuICAgICAgbWlzdGFrZXM6IHRoaXMubWlzdGFrZXMsXG4gICAgICBiZXN0U3RyZWFrOiB0aGlzLmJlc3RTdHJlYWssXG4gICAgICB2aWN0b3J5OiB0aGlzLnZpY3RvcnksXG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgZ2V0U3RhdGVTbmFwc2hvdCgpOiBHYW1lU3RhdGVTbmFwc2hvdCB7XG4gICAgY29uc3QgZm9jdXNlZCA9IHRoaXMuZ2V0Rm9jdXNlZENlbGwoKTtcbiAgICByZXR1cm4ge1xuICAgICAgc2NyZWVuOiB0aGlzLnNjcmVlbixcbiAgICAgIHNjb3JlOiB0aGlzLnNjb3JlLFxuICAgICAgaGlnaFNjb3JlOiB0aGlzLmhpZ2hTY29yZSxcbiAgICAgIGxpdmVzOiB0aGlzLmxpdmVzLFxuICAgICAgbWF4TGl2ZXM6IE1BWF9JTlRFR1JJVFksXG4gICAgICBzdHJlYWs6IHRoaXMuc3RyZWFrLFxuICAgICAgbXVsdGlwbGllcjogdGhpcy5nZXRNdWx0aXBsaWVyKCksXG4gICAgICB0aW1lTGVmdDogTWF0aC5yb3VuZCh0aGlzLnRpbWVMZWZ0ICogMTAwKSAvIDEwMCxcbiAgICAgIGxvY2tkb3duTGVmdDogTWF0aC5yb3VuZCh0aGlzLmxvY2tkb3duTGVmdCAqIDEwMCkgLyAxMDAsXG4gICAgICBiZWFtQmxvY2tlZDogdGhpcy5iZWFtQmxvY2tlZCxcbiAgICAgIGNlbGxzQXVkaXRlZDogdGhpcy5jZWxsc0F1ZGl0ZWQsXG4gICAgICBtaXN0YWtlczogdGhpcy5taXN0YWtlcyxcbiAgICAgIGJlc3RTdHJlYWs6IHRoaXMuYmVzdFN0cmVhayxcbiAgICAgIGFjdGl2ZUNlbGxzOiB0aGlzLmNlbGxzLmZpbHRlcigoYykgPT4gIWMucmVzb2x2aW5nKS5sZW5ndGgsXG4gICAgICBhY3RpdmVXYXN0ZTogdGhpcy53YXN0ZXMubGVuZ3RoLFxuICAgICAgZm9jdXNlZENlbGxUeXBlOiBmb2N1c2VkID8gZm9jdXNlZC50eXBlIDogbnVsbCxcbiAgICAgIHBsYXllcjoge1xuICAgICAgICB4OiBNYXRoLnJvdW5kKHRoaXMuZW1pdHRlclgpLFxuICAgICAgICB5OiBNYXRoLnJvdW5kKHRoaXMuZW1pdHRlclkpLFxuICAgICAgICBzY2FubmluZzogQm9vbGVhbihmb2N1c2VkKSAmJiB0aGlzLmxvY2tkb3duTGVmdCA8PSAwICYmICF0aGlzLmJlYW1CbG9ja2VkLFxuICAgICAgICBsb2NrZWREb3duOiB0aGlzLmxvY2tkb3duTGVmdCA+IDAsXG4gICAgICB9LFxuICAgIH07XG4gIH1cbn1cbiIsICJpbXBvcnQgUGhhc2VyIGZyb20gJ3BoYXNlcic7XG5pbXBvcnQgdHlwZSB7IENlbGxUeXBlLCBIZWFsdGh5U2hhcGUsIFZpcmFsU2hhcGUgfSBmcm9tICcuL3R5cGVzJztcblxuZXhwb3J0IGludGVyZmFjZSBNaGNXaW5kb3dEcmF3UGFyYW1zIHtcbiAgZzogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICB4OiBudW1iZXI7XG4gIHk6IG51bWJlcjtcbiAgcmFkaXVzOiBudW1iZXI7XG4gIGNlbGxUeXBlOiBDZWxsVHlwZTtcbiAgaGVhbHRoeVNoYXBlOiBIZWFsdGh5U2hhcGU7XG4gIHZpcmFsU2hhcGU6IFZpcmFsU2hhcGU7XG4gIHNob3dpbmdWaXJhbDogYm9vbGVhbjsgLy8gRm9yIG11dGF0ZWQgY2VsbHMgY3ljbGluZyBiZXR3ZWVuIHNlbGYgYW5kIHZpcmFsXG4gIG11dGF0aW9uRmxhc2g6IG51bWJlcjsgLy8gMC4uMSBicmllZiBtYWdlbnRhIGZsaWNrZXIgd2hlbiBtdXRhdGluZ1xuICBzY2FuUHJvZ3Jlc3M6IG51bWJlcjsgLy8gMC4uMVxuICBmb2N1c2VkOiBib29sZWFuO1xuICBiZWFtQmxvY2tlZDogYm9vbGVhbjtcbiAgcGF0aWVuY2VSYXRpbzogbnVtYmVyOyAvLyAxIC0+IDAgcmVtYWluaW5nIHRpbWVcbiAgdGltZVNlYzogbnVtYmVyO1xufVxuXG4vKipcbiAqIERyYXdzIHRoZSBjZWxsJ3MgcGF0aWVuY2UgcmluZywgZm9jdXMgcmV0aWNsZSwgcmVjZXNzZWQgTUhDLUkgXCJzaG9wIHdpbmRvd1wiLFxuICogYW5kIHRoZSBoaWdoLWNvbnRyYXN0IHBlcHRpZGUgc2lsaG91ZXR0ZSAob3Igc2h1dHRlcmVkIGJsYWNrb3V0IHBsYXRlKS5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGRyYXdDZWxsTWhjV2luZG93KHA6IE1oY1dpbmRvd0RyYXdQYXJhbXMpOiB2b2lkIHtcbiAgY29uc3Qge1xuICAgIGcsXG4gICAgeCxcbiAgICB5LFxuICAgIHJhZGl1cyxcbiAgICBjZWxsVHlwZSxcbiAgICBoZWFsdGh5U2hhcGUsXG4gICAgdmlyYWxTaGFwZSxcbiAgICBzaG93aW5nVmlyYWwsXG4gICAgbXV0YXRpb25GbGFzaCxcbiAgICBzY2FuUHJvZ3Jlc3MsXG4gICAgZm9jdXNlZCxcbiAgICBiZWFtQmxvY2tlZCxcbiAgICBwYXRpZW5jZVJhdGlvLFxuICAgIHRpbWVTZWMsXG4gIH0gPSBwO1xuXG4gIC8vIDEuIFBhdGllbmNlIGNvdW50ZG93biBhcmMgYXJvdW5kIG91dGVyIG1lbWJyYW5lXG4gIGNvbnN0IHJpbmdSID0gcmFkaXVzICsgNjtcbiAgY29uc3QgY2xhbXBlZFBhdGllbmNlID0gUGhhc2VyLk1hdGguQ2xhbXAocGF0aWVuY2VSYXRpbywgMCwgMSk7XG4gIGNvbnN0IHBhdGllbmNlQ29sb3IgPVxuICAgIGNsYW1wZWRQYXRpZW5jZSA+IDAuNDUgPyAweDAwZjBmZiA6IGNsYW1wZWRQYXRpZW5jZSA+IDAuMjIgPyAweGZiYmYyNCA6IDB4ZmYzYjdmO1xuXG4gIGcubGluZVN0eWxlKDMsIDB4MGQyNjNkLCAwLjcpO1xuICBnLnN0cm9rZUNpcmNsZSh4LCB5LCByaW5nUik7XG5cbiAgaWYgKGNsYW1wZWRQYXRpZW5jZSA+IDAuMDEpIHtcbiAgICBnLmxpbmVTdHlsZSgzLjUsIHBhdGllbmNlQ29sb3IsIDAuOTIpO1xuICAgIGcuYmVnaW5QYXRoKCk7XG4gICAgZy5hcmMoXG4gICAgICB4LFxuICAgICAgeSxcbiAgICAgIHJpbmdSLFxuICAgICAgLU1hdGguUEkgLyAyLFxuICAgICAgLU1hdGguUEkgLyAyICsgTWF0aC5QSSAqIDIgKiBjbGFtcGVkUGF0aWVuY2UsXG4gICAgICBmYWxzZSxcbiAgICApO1xuICAgIGcuc3Ryb2tlUGF0aCgpO1xuICB9XG5cbiAgLy8gMi4gRm9jdXMgdGFyZ2V0aW5nIGJyYWNrZXRzXG4gIGlmIChmb2N1c2VkKSB7XG4gICAgY29uc3QgcHVsc2UgPSAxICsgTWF0aC5zaW4odGltZVNlYyAqIDgpICogMC4wNDtcbiAgICBjb25zdCBiciA9IChyYWRpdXMgKyAxNCkgKiBwdWxzZTtcbiAgICBjb25zdCBjb3JuZXJMZW4gPSAxNDtcbiAgICBjb25zdCBicmFja2V0Q29sb3IgPSBiZWFtQmxvY2tlZCA/IDB4ZmJiZjI0IDogMHgwMGYwZmY7XG4gICAgZy5saW5lU3R5bGUoMywgYnJhY2tldENvbG9yLCAwLjk1KTtcblxuICAgIGNvbnN0IGNvcm5lcnMgPSBbXG4gICAgICBbLTEsIC0xXSxcbiAgICAgIFsxLCAtMV0sXG4gICAgICBbMSwgMV0sXG4gICAgICBbLTEsIDFdLFxuICAgIF07XG4gICAgZm9yIChjb25zdCBbY3gsIGN5XSBvZiBjb3JuZXJzKSB7XG4gICAgICBjb25zdCBweCA9IHggKyBjeCAqIGJyICogMC44NTtcbiAgICAgIGNvbnN0IHB5ID0geSArIGN5ICogYnIgKiAwLjg1O1xuICAgICAgZy5iZWdpblBhdGgoKTtcbiAgICAgIGcubW92ZVRvKHB4IC0gY3ggKiBjb3JuZXJMZW4sIHB5KTtcbiAgICAgIGcubGluZVRvKHB4LCBweSk7XG4gICAgICBnLmxpbmVUbyhweCwgcHkgLSBjeSAqIGNvcm5lckxlbik7XG4gICAgICBnLnN0cm9rZVBhdGgoKTtcbiAgICB9XG4gIH1cblxuICAvLyAzLiBSZWNlc3NlZCBNSEMtSSBTaG9wIFdpbmRvdyAocm91bmRlZCByZWN0YW5ndWxhciB2aWV3cG9ydCBjZW50ZXJlZCBvbiBjZWxsKVxuICBjb25zdCB3aW5XID0gcmFkaXVzICogMS4xNjtcbiAgY29uc3Qgd2luSCA9IHJhZGl1cyAqIDAuODQ7XG4gIGNvbnN0IHd4ID0geCAtIHdpblcgLyAyO1xuICBjb25zdCB3eSA9IHkgLSB3aW5IIC8gMjtcblxuICAvLyBXaW5kb3cgYmFja2luZyBwbGF0ZVxuICBnLmZpbGxTdHlsZSgweDA0MGIxNCwgMC45Mik7XG4gIGcuZmlsbFJvdW5kZWRSZWN0KHd4LCB3eSwgd2luVywgd2luSCwgOCk7XG5cbiAgLy8gRnJhbWUgYm9yZGVyIGNvbG9yXG4gIGxldCBmcmFtZUNvbG9yID0gZm9jdXNlZCA/IDB4MDBmMGZmIDogMHgyYzZlOGE7XG4gIGlmIChtdXRhdGlvbkZsYXNoID4gMC4wNSkge1xuICAgIGZyYW1lQ29sb3IgPSAweGZmM2I3ZjtcbiAgfSBlbHNlIGlmIChjZWxsVHlwZSA9PT0gJ2hpZGRlbicgJiYgc2NhblByb2dyZXNzID4gMC4yNSkge1xuICAgIGZyYW1lQ29sb3IgPSAweGE4NTVmNztcbiAgfVxuICBnLmxpbmVTdHlsZShmb2N1c2VkID8gMi41IDogMS44LCBmcmFtZUNvbG9yLCAwLjk1KTtcbiAgZy5zdHJva2VSb3VuZGVkUmVjdCh3eCwgd3ksIHdpblcsIHdpbkgsIDgpO1xuXG4gIC8vIFN1YnRsZSB0b3AgXCJNSEMtSVwiIGhlYWRlciBiYXIgaW5zaWRlIHdpbmRvd1xuICBnLmZpbGxTdHlsZShmcmFtZUNvbG9yLCAwLjE2KTtcbiAgZy5maWxsUmVjdCh3eCArIDIsIHd5ICsgMiwgd2luVyAtIDQsIDgpO1xuXG4gIC8vIERldGVybWluZSB2aXNpYmlsaXR5IGNsYXJpdHkgYmFzZWQgb24gc2NhbiBwcm9ncmVzcyAmIHdhc3RlIGJsb2NrYWdlXG4gIGNvbnN0IGlzUmV2ZWFsZWQgPSBzY2FuUHJvZ3Jlc3MgPj0gMC4yOCAmJiAhKGZvY3VzZWQgJiYgYmVhbUJsb2NrZWQpO1xuICBjb25zdCBjbGFyaXR5ID0gaXNSZXZlYWxlZCA/IFBoYXNlci5NYXRoLkNsYW1wKChzY2FuUHJvZ3Jlc3MgLSAwLjE1KSAvIDAuNjUsIDAuMzUsIDEpIDogMC4xODtcblxuICAvLyA0LiBEcmF3IE1IQy1JIENvbnRlbnRcbiAgY29uc3QgY3kgPSB5ICsgMztcbiAgY29uc3Qgc2hhcGVSID0gTWF0aC5taW4od2luVywgd2luSCkgKiAwLjI5O1xuXG4gIGlmIChjZWxsVHlwZSA9PT0gJ2hpZGRlbicpIHtcbiAgICAvLyBTaHV0dGVyZWQgLyBNaXNzaW5nIE1IQy1JIFdpbmRvd1xuICAgIGRyYXdIaWRkZW5TaHV0dGVyKGcsIHd4LCB3eSwgd2luVywgd2luSCwgY2xhcml0eSwgdGltZVNlYyk7XG4gIH0gZWxzZSBpZiAoc2hvd2luZ1ZpcmFsKSB7XG4gICAgZHJhd1ZpcmFsUGVwdGlkZShnLCB4LCBjeSwgc2hhcGVSLCB2aXJhbFNoYXBlLCBjbGFyaXR5LCB0aW1lU2VjKTtcbiAgfSBlbHNlIHtcbiAgICBkcmF3SGVhbHRoeVBlcHRpZGUoZywgeCwgY3ksIHNoYXBlUiwgaGVhbHRoeVNoYXBlLCBjbGFyaXR5LCB0aW1lU2VjKTtcbiAgfVxuXG4gIC8vIDUuIEZyb3N0ZWQgdmVpbCB3aGVuIHVuc2Nhbm5lZCBvciBzdGF0aWMgaW50ZXJmZXJlbmNlIHdoZW4gYmVhbSBibG9ja2VkXG4gIGlmICghaXNSZXZlYWxlZCkge1xuICAgIGlmIChmb2N1c2VkICYmIGJlYW1CbG9ja2VkKSB7XG4gICAgICAvLyBBbWJlciBzdGF0aWMgaW50ZXJmZXJlbmNlIGJhcnNcbiAgICAgIGcuZmlsbFN0eWxlKDB4MWYxNDA3LCAwLjc4KTtcbiAgICAgIGcuZmlsbFJvdW5kZWRSZWN0KHd4ICsgMiwgd3kgKyAyLCB3aW5XIC0gNCwgd2luSCAtIDQsIDYpO1xuICAgICAgZy5saW5lU3R5bGUoMiwgMHhmYmJmMjQsIDAuNzUpO1xuICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCA0OyBpKyspIHtcbiAgICAgICAgY29uc3QgbHkgPSB3eSArIDEyICsgKChpICogMTEgKyBNYXRoLmZsb29yKHRpbWVTZWMgKiAzNikpICUgKHdpbkggLSAxOCkpO1xuICAgICAgICBnLmJlZ2luUGF0aCgpO1xuICAgICAgICBnLm1vdmVUbyh3eCArIDYsIGx5KTtcbiAgICAgICAgZy5saW5lVG8od3ggKyB3aW5XIC0gNiwgbHkpO1xuICAgICAgICBnLnN0cm9rZVBhdGgoKTtcbiAgICAgIH1cbiAgICB9IGVsc2Uge1xuICAgICAgLy8gVW5zY2FubmVkIGZyb3N0ZWQgY3lhbiB0aW50XG4gICAgICBnLmZpbGxTdHlsZSgweDBiMjIzOCwgMC42OCk7XG4gICAgICBnLmZpbGxSb3VuZGVkUmVjdCh3eCArIDIsIHd5ICsgMiwgd2luVyAtIDQsIHdpbkggLSA0LCA2KTtcbiAgICAgIC8vIENlbnRlciBzY2FuIHJldGljbGUgaWNvblxuICAgICAgZy5saW5lU3R5bGUoMS41LCAweDAwZjBmZiwgMC40NSk7XG4gICAgICBnLnN0cm9rZUNpcmNsZSh4LCBjeSwgc2hhcGVSICogMC43NSk7XG4gICAgfVxuICB9IGVsc2UgaWYgKGZvY3VzZWQgJiYgc2NhblByb2dyZXNzIDwgMSkge1xuICAgIC8vIEFjdGl2ZSBob3Jpem9udGFsIHNjYW5saW5lIHN3ZWVwXG4gICAgY29uc3Qgc3dlZXBZID0gd3kgKyA2ICsgKHdpbkggLSAxMikgKiAoKHRpbWVTZWMgKiAyLjYpICUgMSk7XG4gICAgZy5saW5lU3R5bGUoMiwgMHgwMGYwZmYsIDAuODUpO1xuICAgIGcuYmVnaW5QYXRoKCk7XG4gICAgZy5tb3ZlVG8od3ggKyA0LCBzd2VlcFkpO1xuICAgIGcubGluZVRvKHd4ICsgd2luVyAtIDQsIHN3ZWVwWSk7XG4gICAgZy5zdHJva2VQYXRoKCk7XG4gIH1cblxuICAvLyBNdXRhdGlvbiBmbGlja2VyIHdhcm5pbmcgaGFsb1xuICBpZiAobXV0YXRpb25GbGFzaCA+IDAuMDIgJiYgaXNSZXZlYWxlZCkge1xuICAgIGcubGluZVN0eWxlKDIuNSwgMHhmZjNiN2YsIG11dGF0aW9uRmxhc2ggKiAwLjkpO1xuICAgIGcuc3Ryb2tlUm91bmRlZFJlY3Qod3ggLSAzLCB3eSAtIDMsIHdpblcgKyA2LCB3aW5IICsgNiwgMTApO1xuICB9XG59XG5cbmZ1bmN0aW9uIGRyYXdIaWRkZW5TaHV0dGVyKFxuICBnOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3MsXG4gIHd4OiBudW1iZXIsXG4gIHd5OiBudW1iZXIsXG4gIHdpblc6IG51bWJlcixcbiAgd2luSDogbnVtYmVyLFxuICBjbGFyaXR5OiBudW1iZXIsXG4gIHRpbWVTZWM6IG51bWJlcixcbik6IHZvaWQge1xuICAvLyBEYXJrIHNodXR0ZXIgc2xhdHNcbiAgZy5maWxsU3R5bGUoMHgxMzE2MjYsIDAuOTUpO1xuICBnLmZpbGxSb3VuZGVkUmVjdCh3eCArIDMsIHd5ICsgMTAsIHdpblcgLSA2LCB3aW5IIC0gMTMsIDUpO1xuXG4gIGcubGluZVN0eWxlKDIsIDB4NGIzYjZlLCAwLjY1ICogY2xhcml0eSArIDAuMik7XG4gIGNvbnN0IHN0ZXAgPSAxMDtcbiAgZm9yIChsZXQgc3kgPSB3eSArIDE0OyBzeSA8IHd5ICsgd2luSCAtIDY7IHN5ICs9IHN0ZXApIHtcbiAgICBnLmJlZ2luUGF0aCgpO1xuICAgIGcubW92ZVRvKHd4ICsgNiwgc3kpO1xuICAgIGcubGluZVRvKHd4ICsgd2luVyAtIDYsIHN5KTtcbiAgICBnLnN0cm9rZVBhdGgoKTtcbiAgfVxuXG4gIC8vIFB1bHNpbmcgdmlvbGV0IFwiTk8gTUhDLUlcIiBjcm9zc2VkLW91dCBjaXJjbGVcbiAgY29uc3QgY3ggPSB3eCArIHdpblcgLyAyO1xuICBjb25zdCBjeSA9IHd5ICsgd2luSCAvIDIgKyAzO1xuICBjb25zdCByID0gTWF0aC5taW4od2luVywgd2luSCkgKiAwLjI0O1xuICBjb25zdCBhbHBoYSA9ICgwLjY1ICsgMC4zNSAqIE1hdGguc2luKHRpbWVTZWMgKiA1KSkgKiBjbGFyaXR5O1xuICBnLmxpbmVTdHlsZSgyLjgsIDB4YzA4NGZjLCBhbHBoYSk7XG4gIGcuc3Ryb2tlQ2lyY2xlKGN4LCBjeSwgcik7XG4gIGcuYmVnaW5QYXRoKCk7XG4gIGcubW92ZVRvKGN4IC0gciAqIDAuNzIsIGN5IC0gciAqIDAuNzIpO1xuICBnLmxpbmVUbyhjeCArIHIgKiAwLjcyLCBjeSArIHIgKiAwLjcyKTtcbiAgZy5zdHJva2VQYXRoKCk7XG59XG5cbmZ1bmN0aW9uIGRyYXdIZWFsdGh5UGVwdGlkZShcbiAgZzogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzLFxuICB4OiBudW1iZXIsXG4gIHk6IG51bWJlcixcbiAgcjogbnVtYmVyLFxuICBzaGFwZTogSGVhbHRoeVNoYXBlLFxuICBjbGFyaXR5OiBudW1iZXIsXG4gIHRpbWVTZWM6IG51bWJlcixcbik6IHZvaWQge1xuICBjb25zdCBwdWxzZSA9IDEgKyBNYXRoLnNpbih0aW1lU2VjICogMy4yKSAqIDAuMDQ7XG4gIGNvbnN0IHJyID0gciAqIHB1bHNlO1xuXG4gIC8vIFNvZnQgd2FybSBnbG93XG4gIGcuZmlsbFN0eWxlKDB4MTBiOTgxLCAwLjIgKiBjbGFyaXR5KTtcbiAgZy5maWxsQ2lyY2xlKHgsIHksIHJyICogMS4yNSk7XG5cbiAgZy5maWxsU3R5bGUoMHgzNGQzOTksIDAuODggKiBjbGFyaXR5KTtcbiAgZy5saW5lU3R5bGUoMi4yLCAweGZiYmYyNCwgMC45NSAqIGNsYXJpdHkpO1xuXG4gIGlmIChzaGFwZSA9PT0gJ2hleCcpIHtcbiAgICBnLmJlZ2luUGF0aCgpO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgNjsgaSsrKSB7XG4gICAgICBjb25zdCBhID0gKE1hdGguUEkgLyAzKSAqIGkgLSBNYXRoLlBJIC8gNjtcbiAgICAgIGNvbnN0IHB4ID0geCArIE1hdGguY29zKGEpICogcnI7XG4gICAgICBjb25zdCBweSA9IHkgKyBNYXRoLnNpbihhKSAqIHJyO1xuICAgICAgaWYgKGkgPT09IDApIGcubW92ZVRvKHB4LCBweSk7XG4gICAgICBlbHNlIGcubGluZVRvKHB4LCBweSk7XG4gICAgfVxuICAgIGcuY2xvc2VQYXRoKCk7XG4gICAgZy5maWxsUGF0aCgpO1xuICAgIGcuc3Ryb2tlUGF0aCgpO1xuICB9IGVsc2UgaWYgKHNoYXBlID09PSAnZGlhbW9uZCcpIHtcbiAgICBnLmJlZ2luUGF0aCgpO1xuICAgIGcubW92ZVRvKHgsIHkgLSByciAqIDEuMDUpO1xuICAgIGcubGluZVRvKHggKyByciAqIDEuMDUsIHkpO1xuICAgIGcubGluZVRvKHgsIHkgKyByciAqIDEuMDUpO1xuICAgIGcubGluZVRvKHggLSByciAqIDEuMDUsIHkpO1xuICAgIGcuY2xvc2VQYXRoKCk7XG4gICAgZy5maWxsUGF0aCgpO1xuICAgIGcuc3Ryb2tlUGF0aCgpO1xuICB9IGVsc2Uge1xuICAgIGcuZmlsbENpcmNsZSh4LCB5LCByciAqIDAuOTIpO1xuICAgIGcuc3Ryb2tlQ2lyY2xlKHgsIHksIHJyICogMC45Mik7XG4gIH1cblxuICAvLyBDYWxtIGFtYmVyIGlubmVyIGNvcmUgZG90XG4gIGcuZmlsbFN0eWxlKDB4ZmVmMDhhLCAwLjk1ICogY2xhcml0eSk7XG4gIGcuZmlsbENpcmNsZSh4LCB5LCByciAqIDAuMyk7XG59XG5cbmZ1bmN0aW9uIGRyYXdWaXJhbFBlcHRpZGUoXG4gIGc6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcyxcbiAgeDogbnVtYmVyLFxuICB5OiBudW1iZXIsXG4gIHI6IG51bWJlcixcbiAgc2hhcGU6IFZpcmFsU2hhcGUsXG4gIGNsYXJpdHk6IG51bWJlcixcbiAgdGltZVNlYzogbnVtYmVyLFxuKTogdm9pZCB7XG4gIC8vIFN1YnRsZSBlcnJhdGljIGppdHRlciBmb3IgdmlyYWwgZGFuZ2VyIGZlZWxcbiAgY29uc3QganggPSBNYXRoLnNpbih0aW1lU2VjICogMjgpICogMS4xO1xuICBjb25zdCBqeSA9IE1hdGguY29zKHRpbWVTZWMgKiAyMykgKiAxLjE7XG4gIGNvbnN0IGN4ID0geCArIGp4O1xuICBjb25zdCBjeSA9IHkgKyBqeTtcblxuICAvLyBTaGFycCBjb3JhbC9tYWdlbnRhIGF1cmFcbiAgZy5maWxsU3R5bGUoMHhmZjNiN2YsIDAuMjUgKiBjbGFyaXR5KTtcbiAgZy5maWxsQ2lyY2xlKGN4LCBjeSwgciAqIDEuMyk7XG5cbiAgZy5maWxsU3R5bGUoMHhmZjNiN2YsIDAuOTIgKiBjbGFyaXR5KTtcbiAgZy5saW5lU3R5bGUoMi4yLCAweGZmOTRiOCwgMC45OCAqIGNsYXJpdHkpO1xuXG4gIGlmIChzaGFwZSA9PT0gJ3NwaWtlJykge1xuICAgIC8vIDUtcG9pbnQgc2hhcnAgYXN5bW1ldHJpYyB2aXJhbCBzdGFyXG4gICAgZy5iZWdpblBhdGgoKTtcbiAgICBjb25zdCBwdHMgPSAxMDtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IHB0czsgaSsrKSB7XG4gICAgICBjb25zdCBhID0gKE1hdGguUEkgKiAyICogaSkgLyBwdHMgLSBNYXRoLlBJIC8gMjtcbiAgICAgIGNvbnN0IHJhZCA9IGkgJSAyID09PSAwID8gciAqIDEuMjIgOiByICogMC40MjtcbiAgICAgIGNvbnN0IHB4ID0gY3ggKyBNYXRoLmNvcyhhKSAqIHJhZDtcbiAgICAgIGNvbnN0IHB5ID0gY3kgKyBNYXRoLnNpbihhKSAqIHJhZDtcbiAgICAgIGlmIChpID09PSAwKSBnLm1vdmVUbyhweCwgcHkpO1xuICAgICAgZWxzZSBnLmxpbmVUbyhweCwgcHkpO1xuICAgIH1cbiAgICBnLmNsb3NlUGF0aCgpO1xuICAgIGcuZmlsbFBhdGgoKTtcbiAgICBnLnN0cm9rZVBhdGgoKTtcbiAgfSBlbHNlIGlmIChzaGFwZSA9PT0gJ2ZvcmsnKSB7XG4gICAgLy8gU2hhcnAgZm9ya2VkIHZpcmFsIHNoYXJkXG4gICAgZy5iZWdpblBhdGgoKTtcbiAgICBnLm1vdmVUbyhjeCAtIHIgKiAxLjA1LCBjeSAtIHIgKiAwLjg1KTtcbiAgICBnLmxpbmVUbyhjeCwgY3kgLSByICogMC4yKTtcbiAgICBnLmxpbmVUbyhjeCArIHIgKiAxLjA1LCBjeSAtIHIgKiAwLjg1KTtcbiAgICBnLmxpbmVUbyhjeCArIHIgKiAwLjQyLCBjeSArIHIgKiAwLjE1KTtcbiAgICBnLmxpbmVUbyhjeCArIHIgKiAwLjk1LCBjeSArIHIgKiAwLjk1KTtcbiAgICBnLmxpbmVUbyhjeCwgY3kgKyByICogMC40NSk7XG4gICAgZy5saW5lVG8oY3ggLSByICogMC45NSwgY3kgKyByICogMC45NSk7XG4gICAgZy5saW5lVG8oY3ggLSByICogMC40MiwgY3kgKyByICogMC4xNSk7XG4gICAgZy5jbG9zZVBhdGgoKTtcbiAgICBnLmZpbGxQYXRoKCk7XG4gICAgZy5zdHJva2VQYXRoKCk7XG4gIH0gZWxzZSB7XG4gICAgLy8gSmFnZ2VkIHppZ3phZyBib2x0XG4gICAgZy5iZWdpblBhdGgoKTtcbiAgICBnLm1vdmVUbyhjeCAtIHIgKiAxLjEsIGN5IC0gciAqIDAuNDUpO1xuICAgIGcubGluZVRvKGN4IC0gciAqIDAuMiwgY3kgLSByICogMC45NSk7XG4gICAgZy5saW5lVG8oY3ggKyByICogMC4xLCBjeSAtIHIgKiAwLjE1KTtcbiAgICBnLmxpbmVUbyhjeCArIHIgKiAxLjEsIGN5IC0gciAqIDAuNTUpO1xuICAgIGcubGluZVRvKGN4ICsgciAqIDAuMjUsIGN5ICsgciAqIDAuOTUpO1xuICAgIGcubGluZVRvKGN4IC0gciAqIDAuMDUsIGN5ICsgciAqIDAuMik7XG4gICAgZy5saW5lVG8oY3ggLSByICogMS4wNSwgY3kgKyByICogMC42NSk7XG4gICAgZy5jbG9zZVBhdGgoKTtcbiAgICBnLmZpbGxQYXRoKCk7XG4gICAgZy5zdHJva2VQYXRoKCk7XG4gIH1cblxuICAvLyBEYXJrIG1lbmFjaW5nIGNvcmUgZG90XG4gIGcuZmlsbFN0eWxlKDB4MmEwNTE4LCAwLjk1ICogY2xhcml0eSk7XG4gIGcuZmlsbENpcmNsZShjeCwgY3ksIHIgKiAwLjIyKTtcbn1cblxuLyoqXG4gKiBEcmF3cyB0aGUgS2lsbGVyIFQtQ2VsbCBTY2FubmVyIEVtaXR0ZXIgYmVhbSBmcm9tIChleCwgZXkpIHRvICh0eCwgdHkpLlxuICovXG5leHBvcnQgZnVuY3Rpb24gZHJhd1NjYW5uZXJCZWFtKFxuICBnOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3MsXG4gIGV4OiBudW1iZXIsXG4gIGV5OiBudW1iZXIsXG4gIHR4OiBudW1iZXIsXG4gIHR5OiBudW1iZXIsXG4gIGJsb2NrZWQ6IGJvb2xlYW4sXG4gIGxvY2tlZERvd246IGJvb2xlYW4sXG4gIHRpbWVTZWM6IG51bWJlcixcbik6IHZvaWQge1xuICAvLyBFbWl0dGVyIGh1YiBhdCBib3R0b20gY2VudGVyXG4gIGNvbnN0IGh1YkNvbG9yID0gbG9ja2VkRG93biA/IDB4ZmYzMzU4IDogYmxvY2tlZCA/IDB4ZmJiZjI0IDogMHgwMGYwZmY7XG4gIGcuZmlsbFN0eWxlKDB4MDcxODJiLCAwLjk1KTtcbiAgZy5maWxsQ2lyY2xlKGV4LCBleSwgMTYpO1xuICBnLmxpbmVTdHlsZSgzLCBodWJDb2xvciwgMC45NSk7XG4gIGcuc3Ryb2tlQ2lyY2xlKGV4LCBleSwgMTYpO1xuICBnLmZpbGxTdHlsZShodWJDb2xvciwgMC44NSk7XG4gIGcuZmlsbENpcmNsZShleCwgZXksIDYpO1xuXG4gIGlmIChsb2NrZWREb3duKSB7XG4gICAgLy8gUHVsc2luZyBjcmltc29uIGxvY2tkb3duIHJpbmcgYXJvdW5kIGVtaXR0ZXJcbiAgICBjb25zdCByID0gMjQgKyBNYXRoLnNpbih0aW1lU2VjICogMTQpICogNDtcbiAgICBnLmxpbmVTdHlsZSgzLCAweGZmMzM1OCwgMC44NSk7XG4gICAgZy5zdHJva2VDaXJjbGUoZXgsIGV5LCByKTtcbiAgICByZXR1cm47XG4gIH1cblxuICAvLyBPdXRlciB0cmFuc2x1Y2VudCBzY2FubmVyIGNvbmVcbiAgY29uc3QgYW5nbGUgPSBNYXRoLmF0YW4yKHR5IC0gZXksIHR4IC0gZXgpO1xuICBjb25zdCBwZXJwWCA9IC1NYXRoLnNpbihhbmdsZSk7XG4gIGNvbnN0IHBlcnBZID0gTWF0aC5jb3MoYW5nbGUpO1xuICBjb25zdCBlbmRTcHJlYWQgPSBibG9ja2VkID8gMTAgOiAyODtcblxuICBnLmZpbGxTdHlsZShodWJDb2xvciwgYmxvY2tlZCA/IDAuMTYgOiAwLjEzKTtcbiAgZy5iZWdpblBhdGgoKTtcbiAgZy5tb3ZlVG8oZXggKyBwZXJwWCAqIDUsIGV5ICsgcGVycFkgKiA1KTtcbiAgZy5saW5lVG8odHggKyBwZXJwWCAqIGVuZFNwcmVhZCwgdHkgKyBwZXJwWSAqIGVuZFNwcmVhZCk7XG4gIGcubGluZVRvKHR4IC0gcGVycFggKiBlbmRTcHJlYWQsIHR5IC0gcGVycFkgKiBlbmRTcHJlYWQpO1xuICBnLmxpbmVUbyhleCAtIHBlcnBYICogNSwgZXkgLSBwZXJwWSAqIDUpO1xuICBnLmNsb3NlUGF0aCgpO1xuICBnLmZpbGxQYXRoKCk7XG5cbiAgLy8gQ3Jpc3AgY2VudGVyIGxhc2VyIGxpbmVcbiAgZy5saW5lU3R5bGUoYmxvY2tlZCA/IDMgOiAyLjUsIGh1YkNvbG9yLCAwLjkyKTtcbiAgZy5iZWdpblBhdGgoKTtcbiAgZy5tb3ZlVG8oZXgsIGV5KTtcbiAgZy5saW5lVG8odHgsIHR5KTtcbiAgZy5zdHJva2VQYXRoKCk7XG5cbiAgLy8gSWYgYmxvY2tlZCBieSB3YXN0ZSwgZHJhdyBjcmlzcCBpbXBhY3Qgc3BhcmtzIGF0IGhpdCBwb2ludFxuICBpZiAoYmxvY2tlZCkge1xuICAgIGcubGluZVN0eWxlKDIuNSwgMHhmYmJmMjQsIDAuOTUpO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgNjsgaSsrKSB7XG4gICAgICBjb25zdCBhID0gdGltZVNlYyAqIDEyICsgKGkgKiBNYXRoLlBJICogMikgLyA2O1xuICAgICAgY29uc3QgbGVuID0gOCArIChpICUgMikgKiA3O1xuICAgICAgZy5iZWdpblBhdGgoKTtcbiAgICAgIGcubW92ZVRvKHR4ICsgTWF0aC5jb3MoYSkgKiA0LCB0eSArIE1hdGguc2luKGEpICogNCk7XG4gICAgICBnLmxpbmVUbyh0eCArIE1hdGguY29zKGEpICogKDQgKyBsZW4pLCB0eSArIE1hdGguc2luKGEpICogKDQgKyBsZW4pKTtcbiAgICAgIGcuc3Ryb2tlUGF0aCgpO1xuICAgIH1cbiAgfVxufVxuIiwgImltcG9ydCB0eXBlIHsgQmFubmVyUGF5bG9hZCwgVUlTdGF0ZVBheWxvYWQsIFZlcmRpY3RBY3Rpb24gfSBmcm9tICcuL3R5cGVzJztcblxuZXhwb3J0IGludGVyZmFjZSBVSUNhbGxiYWNrcyB7XG4gIG9uU3RhcnQ6ICgpID0+IHZvaWQ7XG4gIG9uUmVzdGFydDogKCkgPT4gdm9pZDtcbiAgb25WZXJkaWN0OiAoYWN0aW9uOiBWZXJkaWN0QWN0aW9uKSA9PiB2b2lkO1xuICBvblRvZ2dsZU11dGU6ICgpID0+IGJvb2xlYW47XG59XG5cbmV4cG9ydCBjbGFzcyBBdWRpdFVJIHtcbiAgcHJpdmF0ZSByZWFkb25seSBodWRUb3AgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXRvcCcpITtcbiAgcHJpdmF0ZSByZWFkb25seSBodWRCb3R0b20gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWJvdHRvbScpITtcbiAgcHJpdmF0ZSByZWFkb25seSB0aXRsZU92ZXJsYXkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndGl0bGUtb3ZlcmxheScpITtcbiAgcHJpdmF0ZSByZWFkb25seSBnYW1lb3Zlck92ZXJsYXkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZ2FtZW92ZXItb3ZlcmxheScpITtcblxuICBwcml2YXRlIHJlYWRvbmx5IHNjb3JlRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXNjb3JlJykhO1xuICBwcml2YXRlIHJlYWRvbmx5IHN0cmVha1BpbGwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXN0cmVhay1waWxsJykhO1xuICBwcml2YXRlIHJlYWRvbmx5IG11bHRFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtbXVsdGlwbGllcicpITtcbiAgcHJpdmF0ZSByZWFkb25seSBzdHJlYWtDb3VudEVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1zdHJlYWstY291bnQnKSE7XG4gIHByaXZhdGUgcmVhZG9ubHkgdGltZXJFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtdGltZXInKSE7XG4gIHByaXZhdGUgcmVhZG9ubHkgaW50ZWdyaXR5UGlwcyA9IEFycmF5LmZyb20oXG4gICAgZG9jdW1lbnQucXVlcnlTZWxlY3RvckFsbDxIVE1MRWxlbWVudD4oJyNpbnRlZ3JpdHktcGlwcyAucGlwJyksXG4gICk7XG4gIHByaXZhdGUgcmVhZG9ubHkgbXV0ZUJ0biA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tbXV0ZScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIHByaXZhdGUgcmVhZG9ubHkgc3RhdHVzQmFubmVyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N0YXR1cy1iYW5uZXInKSE7XG4gIHByaXZhdGUgcmVhZG9ubHkgc2Nhbm5lckJhciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzY2FubmVyLXN0YXR1cy1iYXInKSE7XG4gIHByaXZhdGUgcmVhZG9ubHkgc2Nhbm5lclRleHQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc2Nhbm5lci1zdGF0dXMtdGV4dCcpITtcbiAgcHJpdmF0ZSByZWFkb25seSBsb2NrZG93bldyYXAgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbG9ja2Rvd24tcHJvZ3Jlc3Mtd3JhcCcpITtcbiAgcHJpdmF0ZSByZWFkb25seSBsb2NrZG93bkZpbGwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbG9ja2Rvd24tcHJvZ3Jlc3MtZmlsbCcpITtcblxuICBwcml2YXRlIHJlYWRvbmx5IGJ0blNwYXJlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1zcGFyZScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IGJ0bkFwb3B0b3NpcyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tYXBvcHRvc2lzJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgcmVhZG9ubHkgYnRuTmsgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLW5rJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSByZWFkb25seSBidG5TdGFydCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tc3RhcnQnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSByZWFkb25seSBidG5SZXN0YXJ0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1yZXN0YXJ0JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgcmVhZG9ubHkgdGl0bGVIaWdoc2NvcmVFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0aXRsZS1oaWdoc2NvcmUnKSE7XG4gIHByaXZhdGUgcmVhZG9ubHkgdGl0bGVDb250cm9sSGludCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0aXRsZS1jb250cm9sLWhpbnQnKSE7XG5cbiAgcHJpdmF0ZSByZWFkb25seSBnb1RpdGxlRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZ28tdGl0bGUnKSE7XG4gIHByaXZhdGUgcmVhZG9ubHkgZ29FeWVicm93RWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZ28tZXllYnJvdycpITtcbiAgcHJpdmF0ZSByZWFkb25seSBnb1JhbmtFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdnby1yYW5rJykhO1xuICBwcml2YXRlIHJlYWRvbmx5IGdvU2NvcmVFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdnby1zY29yZScpITtcbiAgcHJpdmF0ZSByZWFkb25seSBnb0hpZ2hzY29yZUVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2dvLWhpZ2hzY29yZScpITtcbiAgcHJpdmF0ZSByZWFkb25seSBnb0F1ZGl0ZWRFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdnby1hdWRpdGVkJykhO1xuICBwcml2YXRlIHJlYWRvbmx5IGdvU3RyZWFrQWNjRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZ28tc3RyZWFrLWFjYycpITtcblxuICBwcml2YXRlIGJhbm5lclRpbWVyOiBudW1iZXIgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBsYXN0U2NyZWVuOiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSByZWFkeSA9IGZhbHNlO1xuXG4gIGNvbnN0cnVjdG9yKGNhbGxiYWNrczogVUlDYWxsYmFja3MpIHtcbiAgICB0aGlzLmFwcGx5UG9pbnRlckNvcHkoKTtcblxuICAgIHRoaXMuYnRuU3RhcnQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBpZiAoIXRoaXMucmVhZHkpIHJldHVybjtcbiAgICAgIGNhbGxiYWNrcy5vblN0YXJ0KCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0blJlc3RhcnQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBjYWxsYmFja3Mub25SZXN0YXJ0KCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0blNwYXJlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gY2FsbGJhY2tzLm9uVmVyZGljdCgnc3BhcmUnKSk7XG4gICAgdGhpcy5idG5BcG9wdG9zaXMuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiBjYWxsYmFja3Mub25WZXJkaWN0KCdhcG9wdG9zaXMnKSk7XG4gICAgdGhpcy5idG5Oay5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IGNhbGxiYWNrcy5vblZlcmRpY3QoJ25rJykpO1xuXG4gICAgdGhpcy5tdXRlQnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgY29uc3QgbXV0ZWQgPSBjYWxsYmFja3Mub25Ub2dnbGVNdXRlKCk7XG4gICAgICB0aGlzLnNldE11dGVkVmlzdWFsKG11dGVkKTtcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgYXBwbHlQb2ludGVyQ29weSgpOiB2b2lkIHtcbiAgICBjb25zdCBpc0NvYXJzZSA9XG4gICAgICB0eXBlb2Ygd2luZG93ICE9PSAndW5kZWZpbmVkJyAmJlxuICAgICAgd2luZG93Lm1hdGNoTWVkaWEgJiZcbiAgICAgIHdpbmRvdy5tYXRjaE1lZGlhKCcocG9pbnRlcjogY29hcnNlKScpLm1hdGNoZXM7XG5cbiAgICBpZiAoaXNDb2Fyc2UpIHtcbiAgICAgIHRoaXMudGl0bGVDb250cm9sSGludC50ZXh0Q29udGVudCA9XG4gICAgICAgICdUYXAgY2VsbHMgdG8gZm9jdXMgc2Nhbm5lciBcdTIwMjIgVGFwIG9yIHN3aXBlIHdhc3RlIHRvIGNsZWFyIGJlYW0gXHUyMDIyIFRhcCB2ZXJkaWN0IGJlbG93JztcbiAgICB9XG5cbiAgICBjb25zdCBzdWJzID0gZG9jdW1lbnQucXVlcnlTZWxlY3RvckFsbDxIVE1MRWxlbWVudD4oJy52ZXJkaWN0LXN1YicpO1xuICAgIHN1YnMuZm9yRWFjaCgoZWwpID0+IHtcbiAgICAgIGNvbnN0IHRleHQgPSBpc0NvYXJzZSA/IGVsLmRhdGFzZXQudG91Y2ggOiBlbC5kYXRhc2V0LmRlc2t0b3A7XG4gICAgICBpZiAodGV4dCkgZWwudGV4dENvbnRlbnQgPSB0ZXh0O1xuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIG1hcmtSZWFkeShtdXRlZDogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMucmVhZHkgPSB0cnVlO1xuICAgIHRoaXMuYnRuU3RhcnQuZGlzYWJsZWQgPSBmYWxzZTtcbiAgICB0aGlzLmJ0blN0YXJ0LnRleHRDb250ZW50ID0gJ0JFR0lOIFNISUZUJztcbiAgICB0aGlzLnNldE11dGVkVmlzdWFsKG11dGVkKTtcbiAgfVxuXG4gIHB1YmxpYyBzZXRNdXRlZFZpc3VhbChtdXRlZDogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMubXV0ZUJ0bi50ZXh0Q29udGVudCA9IG11dGVkID8gJ01VVEVEJyA6ICdTRlggT04nO1xuICAgIHRoaXMubXV0ZUJ0bi5zdHlsZS5vcGFjaXR5ID0gbXV0ZWQgPyAnMC42NScgOiAnMSc7XG4gIH1cblxuICBwdWJsaWMgc2hvd0Jhbm5lcihwYXlsb2FkOiBCYW5uZXJQYXlsb2FkKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuYmFubmVyVGltZXIgIT09IG51bGwpIHtcbiAgICAgIHdpbmRvdy5jbGVhclRpbWVvdXQodGhpcy5iYW5uZXJUaW1lcik7XG4gICAgICB0aGlzLmJhbm5lclRpbWVyID0gbnVsbDtcbiAgICB9XG5cbiAgICB0aGlzLnN0YXR1c0Jhbm5lci50ZXh0Q29udGVudCA9IHBheWxvYWQudGV4dDtcbiAgICB0aGlzLnN0YXR1c0Jhbm5lci5jbGFzc05hbWUgPSAndmlzaWJsZSc7XG4gICAgaWYgKHBheWxvYWQudG9uZSAhPT0gJ2luZm8nKSB7XG4gICAgICB0aGlzLnN0YXR1c0Jhbm5lci5jbGFzc0xpc3QuYWRkKHBheWxvYWQudG9uZSk7XG4gICAgfVxuXG4gICAgY29uc3QgZHVyYXRpb24gPSBwYXlsb2FkLmR1cmF0aW9uTXMgPz8gMTUwMDtcbiAgICB0aGlzLmJhbm5lclRpbWVyID0gd2luZG93LnNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgdGhpcy5zdGF0dXNCYW5uZXIuY2xhc3NMaXN0LnJlbW92ZSgndmlzaWJsZScpO1xuICAgICAgdGhpcy5iYW5uZXJUaW1lciA9IG51bGw7XG4gICAgfSwgZHVyYXRpb24pO1xuICB9XG5cbiAgcHVibGljIHN5bmNTdGF0ZShzOiBVSVN0YXRlUGF5bG9hZCk6IHZvaWQge1xuICAgIGlmIChzLnNjcmVlbiAhPT0gdGhpcy5sYXN0U2NyZWVuKSB7XG4gICAgICB0aGlzLmxhc3RTY3JlZW4gPSBzLnNjcmVlbjtcbiAgICAgIHRoaXMudGl0bGVPdmVybGF5LmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsIHMuc2NyZWVuICE9PSAndGl0bGUnKTtcbiAgICAgIHRoaXMuZ2FtZW92ZXJPdmVybGF5LmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsIHMuc2NyZWVuICE9PSAnZ2FtZW92ZXInKTtcbiAgICAgIHRoaXMuaHVkVG9wLmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsIHMuc2NyZWVuICE9PSAncGxheWluZycpO1xuICAgICAgdGhpcy5odWRCb3R0b20uY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgcy5zY3JlZW4gIT09ICdwbGF5aW5nJyk7XG5cbiAgICAgIGlmIChzLnNjcmVlbiA9PT0gJ2dhbWVvdmVyJykge1xuICAgICAgICB0aGlzLnBvcHVsYXRlR2FtZU92ZXIocyk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgaWYgKHMuc2NyZWVuID09PSAndGl0bGUnKSB7XG4gICAgICB0aGlzLnRpdGxlSGlnaHNjb3JlRWwudGV4dENvbnRlbnQgPSBgQkVTVCBTSElGVDogJHtzLmhpZ2hTY29yZX1gO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGlmIChzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSB7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgLy8gU2NvcmUgJiBTdHJlYWtcbiAgICB0aGlzLnNjb3JlRWwudGV4dENvbnRlbnQgPSBTdHJpbmcocy5zY29yZSk7XG4gICAgdGhpcy5tdWx0RWwudGV4dENvbnRlbnQgPSBgJHtzLm11bHRpcGxpZXJ9eGA7XG4gICAgdGhpcy5zdHJlYWtDb3VudEVsLnRleHRDb250ZW50ID0gcy5zdHJlYWsgPiAwID8gYCR7cy5zdHJlYWt9IENIQUlOYCA6ICdSRUFEWSc7XG4gICAgdGhpcy5zdHJlYWtQaWxsLmNsYXNzTGlzdC50b2dnbGUoJ2Jvb3N0ZWQnLCBzLm11bHRpcGxpZXIgPj0gMik7XG5cbiAgICAvLyBJbnRlZ3JpdHkgcGlwc1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgdGhpcy5pbnRlZ3JpdHlQaXBzLmxlbmd0aDsgaSsrKSB7XG4gICAgICB0aGlzLmludGVncml0eVBpcHNbaV0uY2xhc3NMaXN0LnRvZ2dsZSgnbG9zdCcsIGkgPj0gcy5saXZlcyk7XG4gICAgfVxuXG4gICAgLy8gVGltZXIgTU06U1NcbiAgICBjb25zdCBzZWNzID0gTWF0aC5tYXgoMCwgTWF0aC5jZWlsKHMudGltZUxlZnQpKTtcbiAgICBjb25zdCBtbSA9IFN0cmluZyhNYXRoLmZsb29yKHNlY3MgLyA2MCkpLnBhZFN0YXJ0KDIsICcwJyk7XG4gICAgY29uc3Qgc3MgPSBTdHJpbmcoc2VjcyAlIDYwKS5wYWRTdGFydCgyLCAnMCcpO1xuICAgIHRoaXMudGltZXJFbC50ZXh0Q29udGVudCA9IGAke21tfToke3NzfWA7XG4gICAgdGhpcy50aW1lckVsLmNsYXNzTGlzdC50b2dnbGUoJ3VyZ2VudCcsIHNlY3MgPD0gMTUpO1xuXG4gICAgLy8gU2Nhbm5lciBzdGF0dXMgYmFyICYgYnV0dG9uIGRpc2FibGUgc3RhdGVcbiAgICBjb25zdCBsb2NrZWQgPSBzLmxvY2tkb3duTGVmdCA+IDA7XG4gICAgdGhpcy5zY2FubmVyQmFyLmNsYXNzTGlzdC50b2dnbGUoJ2xvY2tkb3duJywgbG9ja2VkKTtcbiAgICB0aGlzLnNjYW5uZXJCYXIuY2xhc3NMaXN0LnRvZ2dsZSgnYmxvY2tlZCcsICFsb2NrZWQgJiYgcy5iZWFtQmxvY2tlZCk7XG4gICAgdGhpcy5sb2NrZG93bldyYXAuY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgIWxvY2tlZCk7XG5cbiAgICBpZiAobG9ja2VkKSB7XG4gICAgICB0aGlzLnNjYW5uZXJUZXh0LnRleHRDb250ZW50ID0gYFNDQU5ORVIgTE9DS0RPV04gJHtzLmxvY2tkb3duTGVmdC50b0ZpeGVkKDEpfXNgO1xuICAgICAgY29uc3QgcGN0ID0gTWF0aC5taW4oMTAwLCBNYXRoLm1heCgwLCAocy5sb2NrZG93bkxlZnQgLyBNYXRoLm1heCgwLjEsIHMubG9ja2Rvd25EdXJhdGlvbikpICogMTAwKSk7XG4gICAgICB0aGlzLmxvY2tkb3duRmlsbC5zdHlsZS53aWR0aCA9IGAke3BjdH0lYDtcbiAgICB9IGVsc2UgaWYgKHMuYmVhbUJsb2NrZWQpIHtcbiAgICAgIHRoaXMuc2Nhbm5lclRleHQudGV4dENvbnRlbnQgPSAnQkVBTSBCTE9DS0VEIFx1MjAxNCBDTElDSyBXQVNURSBUTyBDTEVBUic7XG4gICAgfSBlbHNlIGlmICghcy5oYXNGb2N1c2VkQ2VsbCkge1xuICAgICAgdGhpcy5zY2FubmVyVGV4dC50ZXh0Q29udGVudCA9ICdBV0FJVElORyBORVhUIENFTEwgT04gREVTSy4uLic7XG4gICAgfSBlbHNlIGlmIChzLmZvY3VzZWRTY2FuUHJvZ3Jlc3MgPCAwLjk5KSB7XG4gICAgICBjb25zdCBwY3QgPSBNYXRoLnJvdW5kKHMuZm9jdXNlZFNjYW5Qcm9ncmVzcyAqIDEwMCk7XG4gICAgICB0aGlzLnNjYW5uZXJUZXh0LnRleHRDb250ZW50ID0gYFNDQU5OSU5HIE1IQy1JIFdJTkRPVy4uLiAke3BjdH0lYDtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5zY2FubmVyVGV4dC50ZXh0Q29udGVudCA9ICdNSEMtSSBMT0NLRUQgXHUyMDE0IElTU1VFIFZFUkRJQ1QnO1xuICAgIH1cblxuICAgIGNvbnN0IGNhbkFjdCA9ICFsb2NrZWQgJiYgcy5oYXNGb2N1c2VkQ2VsbDtcbiAgICB0aGlzLmJ0blNwYXJlLmRpc2FibGVkID0gIWNhbkFjdDtcbiAgICB0aGlzLmJ0bkFwb3B0b3Npcy5kaXNhYmxlZCA9ICFjYW5BY3Q7XG4gICAgdGhpcy5idG5Oay5kaXNhYmxlZCA9ICFjYW5BY3Q7XG4gIH1cblxuICBwcml2YXRlIHBvcHVsYXRlR2FtZU92ZXIoczogVUlTdGF0ZVBheWxvYWQpOiB2b2lkIHtcbiAgICBjb25zdCB0b3RhbEF0dGVtcHRzID0gcy5jZWxsc0F1ZGl0ZWQgKyBzLm1pc3Rha2VzO1xuICAgIGNvbnN0IGFjY3VyYWN5ID0gdG90YWxBdHRlbXB0cyA+IDAgPyBNYXRoLnJvdW5kKChzLmNlbGxzQXVkaXRlZCAvIHRvdGFsQXR0ZW1wdHMpICogMTAwKSA6IDEwMDtcblxuICAgIHRoaXMuZ29FeWVicm93RWwudGV4dENvbnRlbnQgPSBzLnZpY3RvcnkgPyAnSU1NVU5FIFNISUZUIENPTVBMRVRFRCcgOiAnQ0VMTFVMQVIgQlJFQUNIIERFVEVDVEVEJztcbiAgICB0aGlzLmdvVGl0bGVFbC50ZXh0Q29udGVudCA9IHMudmljdG9yeSA/ICdTSElGVCBDT01QTEVURScgOiAnQVVESVQgVEVSTUlOQVRFRCc7XG4gICAgdGhpcy5nb1RpdGxlRWwuc3R5bGUuY29sb3IgPSBzLnZpY3RvcnkgPyAnIzZlZTdiNycgOiAnI2ZmODVhZSc7XG5cbiAgICBsZXQgcmFuayA9ICdDJztcbiAgICBpZiAocy52aWN0b3J5ICYmIGFjY3VyYWN5ID49IDkyICYmIHMuc2NvcmUgPj0gMTgwMCkgcmFuayA9ICdTJztcbiAgICBlbHNlIGlmIChzLnZpY3RvcnkgJiYgYWNjdXJhY3kgPj0gODAgJiYgcy5zY29yZSA+PSAxMTAwKSByYW5rID0gJ0EnO1xuICAgIGVsc2UgaWYgKHMudmljdG9yeSB8fCBzLnNjb3JlID49IDcwMCkgcmFuayA9ICdCJztcbiAgICB0aGlzLmdvUmFua0VsLnRleHRDb250ZW50ID0gYFJBTksgJHtyYW5rfWA7XG5cbiAgICB0aGlzLmdvU2NvcmVFbC50ZXh0Q29udGVudCA9IFN0cmluZyhzLnNjb3JlKTtcbiAgICB0aGlzLmdvSGlnaHNjb3JlRWwudGV4dENvbnRlbnQgPSBTdHJpbmcocy5oaWdoU2NvcmUpO1xuICAgIHRoaXMuZ29BdWRpdGVkRWwudGV4dENvbnRlbnQgPSBTdHJpbmcocy5jZWxsc0F1ZGl0ZWQpO1xuICAgIHRoaXMuZ29TdHJlYWtBY2NFbC50ZXh0Q29udGVudCA9IGAke3MuYmVzdFN0cmVha30gLyAke2FjY3VyYWN5fSVgO1xuICB9XG59XG4iXSwKICAibWFwcGluZ3MiOiAiOzs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7OztBQUFBO0FBQUE7QUFBQSxhQUFPLFVBQVUsV0FBVztBQUFBO0FBQUE7OztBQ0E1QixNQUFBQSxpQkFBbUI7OztBQzREbkIsTUFBTSwwQkFBMEI7QUFHaEMsTUFBTSxtQkFBbUIsb0JBQUksUUFBMkI7QUFFeEQsV0FBUyxnQkFBOEM7QUFDckQsV0FBUSxXQUErQztBQUFBLEVBQ3pEO0FBRUEsV0FBUyxnQkFDUCxTQUNBLElBQ1k7QUFDWixRQUFJLGlCQUFpQixJQUFJLE9BQU8sR0FBRztBQUNqQyxhQUFPLFFBQVEsT0FBTyxJQUFJLE1BQU0sd0JBQXdCLENBQUM7QUFBQSxJQUMzRDtBQUNBLFdBQU8sSUFBSSxRQUFXLENBQUMsU0FBUyxXQUFXO0FBQ3pDLFVBQUksVUFBVTtBQUNkLFlBQU0sUUFBUSxXQUFXLE1BQU07QUFDN0IsWUFBSSxRQUFTO0FBQ2Isa0JBQVU7QUFDVix5QkFBaUIsSUFBSSxPQUFPO0FBQzVCLGdCQUFRO0FBQUEsVUFDTjtBQUFBLFFBQ0Y7QUFDQSxlQUFPLElBQUksTUFBTSx3QkFBd0IsQ0FBQztBQUFBLE1BQzVDLEdBQUcsdUJBQXVCO0FBRTFCLGNBQVEsUUFBUSxFQUNiLEtBQUssRUFBRSxFQUNQO0FBQUEsUUFDQyxDQUFDLFVBQVU7QUFDVCx1QkFBYSxLQUFLO0FBQ2xCLGNBQUksQ0FBQyxTQUFTO0FBQ1osc0JBQVU7QUFDVixvQkFBUSxLQUFLO0FBQUEsVUFDZjtBQUFBLFFBQ0Y7QUFBQSxRQUNBLENBQUMsUUFBUTtBQUNQLHVCQUFhLEtBQUs7QUFDbEIsY0FBSSxDQUFDLFNBQVM7QUFDWixzQkFBVTtBQUNWLG1CQUFPLEdBQUc7QUFBQSxVQUNaO0FBQUEsUUFDRjtBQUFBLE1BQ0Y7QUFBQSxJQUNKLENBQUM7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UixpQkFBaUI7QUFBQSxNQUNqQixPQUFPLE9BQU8sY0FBYztBQUFBLE1BQzVCLFFBQVEsT0FBTyxlQUFlO0FBQUEsTUFDOUIsT0FBTztBQUFBLFFBQ0wsTUFBTSxlQUFBQSxRQUFPLE1BQU07QUFBQSxRQUNuQixZQUFZLGVBQUFBLFFBQU8sTUFBTTtBQUFBLE1BQzNCO0FBQUEsTUFDQSxRQUFRO0FBQUEsUUFDTixXQUFXO0FBQUEsUUFDWCxjQUFjO0FBQUEsTUFDaEI7QUFBQSxNQUNBLE9BQU8sQ0FBQyxLQUFLO0FBQUEsSUFDZjtBQUVBLFVBQU0sT0FBTyxJQUFJLGVBQUFBLFFBQU8sS0FBSyxNQUFNO0FBR25DLFNBQUssT0FBTyxLQUFLLFNBQVMsTUFBTTtBQUM5QixZQUFNLFNBQVMsS0FBSztBQUNwQixVQUFJLFFBQVE7QUFDVixlQUFPLGlCQUFpQixvQkFBb0IsQ0FBQyxPQUFPO0FBQ2xELGFBQUcsZUFBZTtBQUNsQixnQkFBTSxVQUFVLElBQUk7QUFBQSxRQUN0QixDQUFDO0FBQ0QsZUFBTyxpQkFBaUIsd0JBQXdCLE1BQU07QUFDcEQsZ0JBQU0sVUFBVSxLQUFLO0FBQUEsUUFDdkIsQ0FBQztBQUFBLE1BQ0g7QUFBQSxJQUNGLENBQUM7QUFHRCxXQUFPLE9BQU87QUFBQSxNQUNaLElBQUksUUFBUTtBQUNWLGVBQU8sTUFBTSxpQkFBaUI7QUFBQSxNQUNoQztBQUFBLE1BQ0EsSUFBSSxTQUFpQjtBQUNuQixjQUFNLFFBQVEsS0FBSyxJQUFJLEdBQUcsS0FBSyxNQUFNLFVBQVUsRUFBRSxDQUFDO0FBQ2xELGNBQU0sS0FBSyxVQUFVO0FBQ3JCLGlCQUFTLElBQUksR0FBRyxJQUFJLE9BQU8sS0FBSztBQUM5QixnQkFBTSxlQUFlLEVBQUU7QUFBQSxRQUN6QjtBQUFBLE1BQ0Y7QUFBQSxNQUNBLFFBQVE7QUFDTixjQUFNLFdBQVc7QUFBQSxNQUNuQjtBQUFBLE1BQ0EsVUFBVTtBQUNSLGNBQU0sV0FBVztBQUFBLE1BQ25CO0FBQUEsTUFDQSxRQUFRO0FBQ04sY0FBTSxVQUFVLElBQUk7QUFBQSxNQUN0QjtBQUFBLE1BQ0EsU0FBUztBQUNQLGNBQU0sVUFBVSxLQUFLO0FBQUEsTUFDdkI7QUFBQSxNQUNBLGFBQWEsUUFBdUI7QUFDbEMsY0FBTSxhQUFhLE1BQU07QUFBQSxNQUMzQjtBQUFBLE1BQ0EsZ0JBQWdCO0FBQ2QsZUFBTyxNQUFNLGNBQWM7QUFBQSxNQUM3QjtBQUFBLElBQ0Y7QUFBQSxFQUNGO0FBRUEsT0FBSyxVQUFVOyIsCiAgIm5hbWVzIjogWyJpbXBvcnRfcGhhc2VyIiwgImltcG9ydF9waGFzZXIiLCAiUGhhc2VyIiwgImN5IiwgIlBoYXNlciIsICJQaGFzZXIiXQp9Cg==
