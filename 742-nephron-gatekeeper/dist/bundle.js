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

  // ../tmp/pf-build-phaser-shim-ELikgN/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-ELikgN/phaser-global-shim.cjs"(exports, module) {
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

  // src/audioSystem.ts
  var NephronAudio = class {
    audio;
    bgmLoaded = false;
    bgmPlaying = false;
    humOsc = null;
    humGain = null;
    humFilter = null;
    lastReabsorbTime = 0;
    lastWarnTime = 0;
    constructor() {
      this.audio = createAudio({
        bgmVolume: 0.32,
        sfxVolume: 0.72,
        muteStorageKey: "nephron_gatekeeper_muted",
        defaultSfxMinGapMs: 40
      });
    }
    async preload() {
      try {
        const res = await this.audio.load({
          bgm: "assets/audio/bgm_nephron.mp3"
        });
        this.bgmLoaded = res.loaded.includes("bgm");
      } catch {
        this.bgmLoaded = false;
      }
    }
    unlockAndStartBgm() {
      this.audio.unlock();
      if (this.bgmLoaded && !this.bgmPlaying) {
        this.audio.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 900 });
        this.bgmPlaying = true;
      }
      this.ensurePressureHum();
    }
    isMuted() {
      return this.audio.isMuted();
    }
    toggleMute() {
      this.audio.unlock();
      const muted = this.audio.toggleMute();
      if (!muted && this.bgmLoaded && !this.bgmPlaying) {
        this.audio.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 600 });
        this.bgmPlaying = true;
      }
      return muted;
    }
    ensurePressureHum() {
      const ctx = this.audio.context;
      const sfxGain = this.audio.sfxGain;
      if (!ctx || !sfxGain || this.humOsc) return;
      try {
        const osc = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const gain = ctx.createGain();
        osc.type = "triangle";
        osc.frequency.value = 68;
        filter.type = "lowpass";
        filter.frequency.value = 180;
        gain.gain.value = 0;
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(sfxGain);
        osc.start();
        this.humOsc = osc;
        this.humFilter = filter;
        this.humGain = gain;
      } catch {
      }
    }
    updatePressureHum(active, filtrationPressure, tubularPressure) {
      const ctx = this.audio.context;
      if (!ctx || !this.humOsc || !this.humGain || !this.humFilter) return;
      const now = ctx.currentTime;
      if (!active || this.audio.isMuted()) {
        this.humGain.gain.setTargetAtTime(0, now, 0.12);
        return;
      }
      const baseFreq = 58 + filtrationPressure * 52 + tubularPressure / 100 * 35;
      const targetVol = 0.025 + filtrationPressure * 0.035 + tubularPressure / 100 * 0.03;
      this.humOsc.frequency.setTargetAtTime(baseFreq, now, 0.08);
      this.humFilter.frequency.setTargetAtTime(160 + tubularPressure * 3.5, now, 0.08);
      this.humGain.gain.setTargetAtTime(targetVol, now, 0.1);
    }
    playGateToggle(level) {
      const ctx = this.audio.context;
      const out = this.audio.sfxGain;
      if (!ctx || !out || this.audio.isMuted()) return;
      const now = ctx.currentTime;
      const freqs = [330, 440, 587.33];
      const f = freqs[level];
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(f * 0.85, now);
      osc.frequency.exponentialRampToValueAtTime(f, now + 0.055);
      gain.gain.setValueAtTime(1e-3, now);
      gain.gain.linearRampToValueAtTime(0.14, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(1e-3, now + 0.14);
      osc.connect(gain);
      gain.connect(out);
      osc.start(now);
      osc.stop(now + 0.15);
    }
    playReabsorbTick(pitchOffset = 0) {
      const ctx = this.audio.context;
      const out = this.audio.sfxGain;
      if (!ctx || !out || this.audio.isMuted()) return;
      const now = ctx.currentTime;
      if (now - this.lastReabsorbTime < 0.09) return;
      this.lastReabsorbTime = now;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      const base = 680 + pitchOffset * 120 + (Math.random() - 0.5) * 40;
      osc.frequency.setValueAtTime(base, now);
      osc.frequency.exponentialRampToValueAtTime(base * 1.25, now + 0.06);
      gain.gain.setValueAtTime(1e-3, now);
      gain.gain.linearRampToValueAtTime(0.045, now + 8e-3);
      gain.gain.exponentialRampToValueAtTime(1e-3, now + 0.075);
      osc.connect(gain);
      gain.connect(out);
      osc.start(now);
      osc.stop(now + 0.08);
    }
    playFlushWhoosh() {
      const ctx = this.audio.context;
      const out = this.audio.sfxGain;
      if (!ctx || !out || this.audio.isMuted()) return;
      const now = ctx.currentTime;
      const bufferSize = Math.floor(ctx.sampleRate * 0.75);
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.sin(i / bufferSize * Math.PI);
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;
      const filter = ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.Q.value = 1.6;
      filter.frequency.setValueAtTime(280, now);
      filter.frequency.exponentialRampToValueAtTime(1600, now + 0.35);
      filter.frequency.exponentialRampToValueAtTime(420, now + 0.72);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(1e-3, now);
      gain.gain.linearRampToValueAtTime(0.28, now + 0.12);
      gain.gain.exponentialRampToValueAtTime(1e-3, now + 0.74);
      noise.connect(filter);
      filter.connect(gain);
      gain.connect(out);
      noise.start(now);
      const osc = ctx.createOscillator();
      const og = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(220, now);
      osc.frequency.exponentialRampToValueAtTime(880, now + 0.38);
      og.gain.setValueAtTime(1e-3, now);
      og.gain.linearRampToValueAtTime(0.11, now + 0.08);
      og.gain.exponentialRampToValueAtTime(1e-3, now + 0.45);
      osc.connect(og);
      og.connect(out);
      osc.start(now);
      osc.stop(now + 0.46);
    }
    playBypassAlarm() {
      const ctx = this.audio.context;
      const out = this.audio.sfxGain;
      if (!ctx || !out || this.audio.isMuted()) return;
      const now = ctx.currentTime;
      for (let i = 0; i < 3; i++) {
        const start = now + i * 0.14;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(520 - i * 45, start);
        osc.frequency.linearRampToValueAtTime(340 - i * 35, start + 0.11);
        const filter = ctx.createBiquadFilter();
        filter.type = "lowpass";
        filter.frequency.value = 1200;
        gain.gain.setValueAtTime(1e-3, start);
        gain.gain.linearRampToValueAtTime(0.16, start + 0.015);
        gain.gain.exponentialRampToValueAtTime(1e-3, start + 0.12);
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(out);
        osc.start(start);
        osc.stop(start + 0.13);
      }
    }
    playStateChange() {
      const ctx = this.audio.context;
      const out = this.audio.sfxGain;
      if (!ctx || !out || this.audio.isMuted()) return;
      const now = ctx.currentTime;
      const notes = [392, 493.88, 587.33];
      notes.forEach((freq, idx) => {
        const start = now + idx * 0.07;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, start);
        gain.gain.setValueAtTime(1e-3, start);
        gain.gain.linearRampToValueAtTime(0.09, start + 0.02);
        gain.gain.exponentialRampToValueAtTime(1e-3, start + 0.32);
        osc.connect(gain);
        gain.connect(out);
        osc.start(start);
        osc.stop(start + 0.34);
      });
    }
    playWarningPing() {
      const ctx = this.audio.context;
      const out = this.audio.sfxGain;
      if (!ctx || !out || this.audio.isMuted()) return;
      const now = ctx.currentTime;
      if (now - this.lastWarnTime < 1.1) return;
      this.lastWarnTime = now;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(620, now);
      osc.frequency.setValueAtTime(480, now + 0.09);
      gain.gain.setValueAtTime(1e-3, now);
      gain.gain.linearRampToValueAtTime(0.11, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(1e-3, now + 0.22);
      osc.connect(gain);
      gain.connect(out);
      osc.start(now);
      osc.stop(now + 0.24);
    }
    playGameOver() {
      const ctx = this.audio.context;
      const out = this.audio.sfxGain;
      if (!ctx || !out || this.audio.isMuted()) return;
      const now = ctx.currentTime;
      const notes = [392, 349.23, 293.66, 220];
      notes.forEach((freq, idx) => {
        const start = now + idx * 0.14;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(freq, start);
        gain.gain.setValueAtTime(1e-3, start);
        gain.gain.linearRampToValueAtTime(0.14, start + 0.02);
        gain.gain.exponentialRampToValueAtTime(1e-3, start + 0.36);
        osc.connect(gain);
        gain.connect(out);
        osc.start(start);
        osc.stop(start + 0.38);
      });
    }
    dispose() {
      try {
        this.humOsc?.stop();
      } catch {
      }
      this.humOsc = null;
      this.humGain = null;
      this.humFilter = null;
      this.audio.dispose();
    }
  };

  // src/GameScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());

  // src/nephronPath.ts
  var GATE_ANCHORS = [
    {
      id: "glucose",
      t: 0.17,
      label: "GLUCOSE GATE",
      shortLabel: "GLUCOSE",
      color: 16760379,
      cssColor: "#ffbe3b",
      capillarySide: 1
    },
    {
      id: "water",
      t: 0.36,
      label: "WATER GATE",
      shortLabel: "WATER",
      color: 3729663,
      cssColor: "#38e8ff",
      capillarySide: 1
    },
    {
      id: "salt",
      t: 0.57,
      label: "SALT GATE",
      shortLabel: "SALTS",
      color: 4128680,
      cssColor: "#3effa8",
      capillarySide: 1
    }
  ];
  var RAW_CONTROL_POINTS = [
    { x: 0.1, y: 0.3 },
    // Bowman's capsule exit
    { x: 0.18, y: 0.19 },
    // PCT bend 1
    { x: 0.27, y: 0.31 },
    // PCT bend 2 (Glucose Gate ~0.24)
    { x: 0.37, y: 0.2 },
    // PCT bend 3
    { x: 0.44, y: 0.36 },
    // Descending Henle top
    { x: 0.45, y: 0.62 },
    // Descending Henle mid (Water Gate ~0.45)
    { x: 0.47, y: 0.85 },
    // Henle bottom left
    { x: 0.55, y: 0.85 },
    // Henle bottom right
    { x: 0.57, y: 0.6 },
    // Ascending Henle mid (Salt Gate ~0.62)
    { x: 0.59, y: 0.26 },
    // Ascending Henle top
    { x: 0.69, y: 0.18 },
    // DCT bend 1
    { x: 0.77, y: 0.32 },
    // DCT bend 2 (blockage zone)
    { x: 0.85, y: 0.24 },
    // Collecting duct junction
    { x: 0.88, y: 0.5 },
    // Collecting duct mid
    { x: 0.89, y: 0.83 }
    // Bladder outlet
  ];
  var RAW_BYPASS_POINTS = [
    { x: 0.1, y: 0.36 },
    { x: 0.14, y: 0.66 },
    { x: 0.3, y: 0.9 },
    { x: 0.66, y: 0.92 },
    { x: 0.86, y: 0.84 }
  ];
  var RAW_CAPILLARY_BRANCHES = [
    [
      { x: 0.03, y: 0.18 },
      { x: 0.12, y: 0.12 },
      { x: 0.28, y: 0.13 },
      { x: 0.4, y: 0.12 },
      { x: 0.52, y: 0.16 },
      { x: 0.66, y: 0.1 },
      { x: 0.8, y: 0.14 }
    ],
    [
      { x: 0.38, y: 0.44 },
      { x: 0.36, y: 0.68 },
      { x: 0.41, y: 0.91 },
      { x: 0.59, y: 0.91 },
      { x: 0.65, y: 0.64 },
      { x: 0.66, y: 0.4 }
    ],
    [
      { x: 0.19, y: 0.4 },
      { x: 0.33, y: 0.42 },
      { x: 0.51, y: 0.48 },
      { x: 0.51, y: 0.75 }
    ]
  ];
  function catmullRom(p0, p1, p2, p3, t) {
    const t2 = t * t;
    const t3 = t2 * t;
    return 0.5 * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3);
  }
  function sampleSplinePoints(ctrl, subdivisionsPerSeg) {
    const pts = [];
    const n = ctrl.length;
    for (let i = 0; i < n - 1; i++) {
      const p0 = ctrl[Math.max(0, i - 1)];
      const p1 = ctrl[i];
      const p2 = ctrl[i + 1];
      const p3 = ctrl[Math.min(n - 1, i + 2)];
      for (let s = 0; s < subdivisionsPerSeg; s++) {
        const u = s / subdivisionsPerSeg;
        pts.push({
          x: catmullRom(p0.x, p1.x, p2.x, p3.x, u),
          y: catmullRom(p0.y, p1.y, p2.y, p3.y, u)
        });
      }
    }
    pts.push({ ...ctrl[n - 1] });
    return pts;
  }
  var NephronLayout = class {
    left = 0;
    top = 0;
    width = 800;
    height = 450;
    tubuleRadius = 18;
    samples = [];
    cumLengths = [];
    totalLength = 1;
    bypassPoints = [];
    capillaryBranches = [];
    constructor(viewW, viewH) {
      this.resize(viewW, viewH);
    }
    resize(viewW, viewH) {
      const isCompact = viewH < 480 || viewW < 640;
      const topPad = isCompact ? 66 : 86;
      const bottomPad = isCompact ? 98 : 124;
      const sidePad = isCompact ? 18 : 34;
      const availW = Math.max(260, viewW - sidePad * 2);
      const availH = Math.max(180, viewH - topPad - bottomPad);
      const maxAspect = 2.05;
      const minAspect = 1.15;
      let drawW = availW;
      let drawH = availH;
      const aspect = availW / availH;
      if (aspect > maxAspect) {
        drawW = availH * maxAspect;
      } else if (aspect < minAspect) {
        drawH = availW / minAspect;
      }
      this.width = drawW;
      this.height = drawH;
      this.left = (viewW - drawW) * 0.5;
      this.top = topPad + (availH - drawH) * 0.5;
      this.tubuleRadius = Math.max(11, Math.min(22, Math.min(drawW, drawH) * 0.036));
      const project = (p) => ({
        x: this.left + p.x * this.width,
        y: this.top + p.y * this.height
      });
      const projectedCtrl = RAW_CONTROL_POINTS.map(project);
      this.samples = sampleSplinePoints(projectedCtrl, 16);
      this.cumLengths = [0];
      let acc = 0;
      for (let i = 1; i < this.samples.length; i++) {
        const dx = this.samples[i].x - this.samples[i - 1].x;
        const dy = this.samples[i].y - this.samples[i - 1].y;
        acc += Math.hypot(dx, dy);
        this.cumLengths.push(acc);
      }
      this.totalLength = Math.max(1, acc);
      this.bypassPoints = sampleSplinePoints(RAW_BYPASS_POINTS.map(project), 10);
      this.capillaryBranches = RAW_CAPILLARY_BRANCHES.map(
        (branch) => sampleSplinePoints(branch.map(project), 10)
      );
    }
    getTubulePoints() {
      return this.samples;
    }
    sampleAt(t) {
      const clamped = Math.max(0, Math.min(1, t));
      const targetDist = clamped * this.totalLength;
      let lo = 0;
      let hi = this.cumLengths.length - 1;
      while (lo < hi - 1) {
        const mid = lo + hi >> 1;
        if (this.cumLengths[mid] <= targetDist) {
          lo = mid;
        } else {
          hi = mid;
        }
      }
      const d0 = this.cumLengths[lo];
      const d1 = this.cumLengths[hi];
      const segLen = Math.max(1e-4, d1 - d0);
      const alpha = (targetDist - d0) / segLen;
      const p0 = this.samples[lo];
      const p1 = this.samples[hi];
      const x = p0.x + (p1.x - p0.x) * alpha;
      const y = p0.y + (p1.y - p0.y) * alpha;
      const dx = p1.x - p0.x;
      const dy = p1.y - p0.y;
      const len = Math.hypot(dx, dy) || 1;
      const tx = dx / len;
      const ty = dy / len;
      return {
        x,
        y,
        tx,
        ty,
        nx: -ty,
        ny: tx
      };
    }
    getGlomerulusCenter() {
      return {
        x: this.left + 0.08 * this.width,
        y: this.top + 0.3 * this.height
      };
    }
    getBladderCenter() {
      return {
        x: this.left + 0.89 * this.width,
        y: this.top + 0.89 * this.height
      };
    }
    getGateAnchor(id) {
      return GATE_ANCHORS.find((g) => g.id === id) ?? GATE_ANCHORS[0];
    }
  };

  // src/simulation.ts
  var GATE_REABSORB_RATES = {
    0: 0.14,
    // LOW
    1: 0.58,
    // NORM
    2: 0.94
    // HIGH
  };
  var GATE_LEVEL_LABELS = {
    0: "LOW",
    1: "NORM",
    2: "HIGH"
  };
  var PHYSIO_STATES = {
    BALANCED: {
      id: "BALANCED",
      label: "BALANCED HOMEOSTASIS",
      shortHint: "Steady blood flow \u2014 keep Glucose HIGH, Water & Salt NORM.",
      accentColor: "#38e8ff",
      duration: 18,
      spawnWeights: { water: 0.4, glucose: 0.2, salt: 0.22, toxin: 0.18 },
      hydrationDrift: -0.65,
      pressureFactor: 1,
      toxinDrift: 1.35,
      phDrift: 0,
      flowMultiplier: 1
    },
    DESERT_HIKE: {
      id: "DESERT_HIKE",
      label: "DESERT HIKE \xB7 DEHYDRATION",
      shortHint: "Water scarce & pressure spikes fast \u2014 Water HIGH, lower Pressure!",
      accentColor: "#ff9638",
      duration: 24,
      spawnWeights: { water: 0.25, glucose: 0.2, salt: 0.28, toxin: 0.27 },
      hydrationDrift: -3.2,
      pressureFactor: 1.55,
      toxinDrift: 1.8,
      phDrift: -8e-3,
      flowMultiplier: 0.92
    },
    ELECTROLYTE_SPIKE: {
      id: "ELECTROLYTE_SPIKE",
      label: "ELECTROLYTE MINERAL SPIKE",
      shortHint: "Mineral surge! Drop SALT GATE to LOW to protect Blood pH!",
      accentColor: "#3effa8",
      duration: 20,
      spawnWeights: { water: 0.26, glucose: 0.12, salt: 0.44, toxin: 0.18 },
      hydrationDrift: -1.1,
      pressureFactor: 1.15,
      toxinDrift: 1.5,
      phDrift: 0.018,
      flowMultiplier: 1.18
    },
    HEAVY_WATER: {
      id: "HEAVY_WATER",
      label: "HEAVY WATER INTAKE",
      shortHint: "Over-hydration risk! Drop WATER GATE to LOW & raise Pressure!",
      accentColor: "#4da8ff",
      duration: 24,
      spawnWeights: { water: 0.56, glucose: 0.14, salt: 0.14, toxin: 0.16 },
      hydrationDrift: 3.1,
      pressureFactor: 0.85,
      toxinDrift: 1.25,
      phDrift: -6e-3,
      flowMultiplier: 1.28
    }
  };
  var STATE_SEQUENCE = [
    "BALANCED",
    "DESERT_HIKE",
    "ELECTROLYTE_SPIKE",
    "HEAVY_WATER"
  ];
  var NephronSimulation = class {
    screen = "title";
    paused = false;
    score = 0;
    highScore = 0;
    timeSurvived = 0;
    litersFiltered = 0;
    bloodPH = 7.4;
    hydration = 66;
    toxinClearance = 82;
    integrity = 100;
    filtrationPressure = 0.52;
    tubularPressure = 36;
    gates = {
      glucose: 2,
      water: 1,
      salt: 1
    };
    flushCooldown = 0;
    flushMaxCooldown = 10;
    flushWaveT = -1;
    bypassFlash = 0;
    particles = [];
    blockages = [];
    flashes = [];
    physioIndex = 0;
    physioTimer = 0;
    waveNumber = 1;
    comboMultiplier = 1;
    statusBanner = "SYSTEMS NOMINAL";
    statusTone = "ok";
    failReason = "";
    capillaryPulse = 0;
    bladderPulse = 0;
    nextParticleId = 1;
    nextBlockageId = 1;
    spawnAccumulator = 0;
    blockageSpawnCooldown = 12;
    stableStreak = 0;
    pendingEvents = [];
    constructor() {
      this.seedAmbientParticles();
    }
    drainEvents() {
      if (this.pendingEvents.length === 0) return [];
      const out = this.pendingEvents;
      this.pendingEvents = [];
      return out;
    }
    emit(ev) {
      this.pendingEvents.push(ev);
    }
    seedAmbientParticles() {
      this.particles = [];
      const types = ["water", "glucose", "salt", "toxin"];
      for (let i = 0; i < 28; i++) {
        this.particles.push({
          id: this.nextParticleId++,
          type: types[i % types.length],
          t: i / 28 * 0.96,
          lane: Math.sin(i * 2.3) * 0.65,
          speedMul: 0.9 + i % 5 * 0.05,
          checkedGates: 0,
          reabsorbing: false,
          reabsorbProgress: 0,
          reabsorbStartX: 0,
          reabsorbStartY: 0,
          reabsorbTargetX: 0,
          reabsorbTargetY: 0,
          trapped: false
        });
      }
    }
    start() {
      this.screen = "playing";
      this.paused = false;
      this.score = 0;
      this.timeSurvived = 0;
      this.litersFiltered = 0;
      this.bloodPH = 7.4;
      this.hydration = 66;
      this.toxinClearance = 84;
      this.integrity = 100;
      this.filtrationPressure = 0.52;
      this.tubularPressure = 34;
      this.gates = {
        glucose: 2,
        water: 1,
        salt: 1
      };
      this.flushCooldown = 0;
      this.flushWaveT = -1;
      this.bypassFlash = 0;
      this.blockages = [];
      this.flashes = [];
      this.physioIndex = 0;
      this.physioTimer = PHYSIO_STATES[STATE_SEQUENCE[0]].duration;
      this.waveNumber = 1;
      this.comboMultiplier = 1;
      this.stableStreak = 0;
      this.blockageSpawnCooldown = 14;
      this.statusBanner = "HOMEOSTASIS STABLE";
      this.statusTone = "ok";
      this.failReason = "";
      this.seedAmbientParticles();
    }
    setPressure(val) {
      this.filtrationPressure = Math.max(0.15, Math.min(1, val));
    }
    nudgePressure(delta) {
      this.setPressure(this.filtrationPressure + delta);
    }
    setGate(gate, level) {
      if (this.gates[gate] === level) return;
      this.gates[gate] = level;
      this.emit({ type: "gate_change", gate, level });
    }
    cycleGate(gate) {
      const next = (this.gates[gate] + 1) % 3;
      this.setGate(gate, next);
      return next;
    }
    triggerFlush() {
      if (this.screen !== "playing" || this.paused) return false;
      if (this.flushCooldown > 0) return false;
      this.flushCooldown = this.flushMaxCooldown;
      this.flushWaveT = 0;
      this.emit({ type: "flush" });
      return true;
    }
    getCurrentPhysio() {
      return PHYSIO_STATES[STATE_SEQUENCE[this.physioIndex % STATE_SEQUENCE.length]];
    }
    getNextPhysio() {
      return PHYSIO_STATES[STATE_SEQUENCE[(this.physioIndex + 1) % STATE_SEQUENCE.length]];
    }
    step(rawDt) {
      const dt = Math.min(0.05, Math.max(0, rawDt));
      if (dt <= 0) return;
      this.capillaryPulse = Math.max(0, this.capillaryPulse - dt * 2.2);
      this.bladderPulse = Math.max(0, this.bladderPulse - dt * 2.4);
      this.bypassFlash = Math.max(0, this.bypassFlash - dt * 1.4);
      for (let i = this.flashes.length - 1; i >= 0; i--) {
        this.flashes[i].life -= dt;
        if (this.flashes[i].life <= 0) {
          this.flashes.splice(i, 1);
        }
      }
      if (this.screen === "title") {
        this.stepDemoParticles(dt);
        return;
      }
      if (this.screen !== "playing" || this.paused) return;
      const physio = this.getCurrentPhysio();
      const difficultyMul = 1 + (this.waveNumber - 1) * 0.14;
      this.timeSurvived += dt;
      this.litersFiltered += dt * (0.28 + this.filtrationPressure * 0.65);
      this.physioTimer -= dt;
      if (this.physioTimer <= 0) {
        this.physioIndex = (this.physioIndex + 1) % STATE_SEQUENCE.length;
        if (this.physioIndex === 0) {
          this.waveNumber++;
        }
        const nextCfg = this.getCurrentPhysio();
        this.physioTimer = Math.max(13, nextCfg.duration - (this.waveNumber - 1) * 1.1);
        this.emit({ type: "state_change", stateId: nextCfg.id });
      }
      if (this.flushCooldown > 0) {
        this.flushCooldown = Math.max(0, this.flushCooldown - dt);
      }
      if (this.flushWaveT >= 0) {
        this.flushWaveT += dt * 1.35;
        for (let i = this.blockages.length - 1; i >= 0; i--) {
          if (this.flushWaveT >= this.blockages[i].t - 0.04) {
            this.blockages.splice(i, 1);
            this.toxinClearance = Math.min(100, this.toxinClearance + 7);
            this.score += Math.round(85 * this.comboMultiplier);
            this.emit({ type: "blockage_clear" });
          }
        }
        for (const p of this.particles) {
          if (Math.abs(p.t - this.flushWaveT) < 0.12) {
            p.trapped = false;
            if (p.type === "toxin") {
              p.t = Math.min(0.99, p.t + dt * 0.85);
            }
          }
        }
        this.tubularPressure = Math.max(18, this.tubularPressure - dt * 42);
        if (this.flushWaveT > 1.08) {
          this.flushWaveT = -1;
        }
      }
      this.blockageSpawnCooldown -= dt;
      if (this.blockageSpawnCooldown <= 0 && this.blockages.length < 2) {
        const lowFlowRisk = this.filtrationPressure < 0.42 ? 1.4 : 1;
        const toxinRisk = this.toxinClearance < 65 ? 1.3 : 1;
        if (Math.random() < 0.55 * lowFlowRisk * toxinRisk) {
          const tPos = 0.72 + Math.random() * 0.11;
          const tooClose = this.blockages.some((b) => Math.abs(b.t - tPos) < 0.06);
          if (!tooClose) {
            this.blockages.push({
              id: this.nextBlockageId++,
              t: tPos,
              severity: 0.45,
              pulsePhase: 0
            });
            this.emit({ type: "blockage_spawn" });
          }
        }
        this.blockageSpawnCooldown = Math.max(8, 16 - this.waveNumber * 1.2);
      }
      for (const b of this.blockages) {
        b.pulsePhase += dt * 4.5;
        b.severity = Math.min(1, b.severity + dt * 0.032 * difficultyMul);
      }
      const blockageResistance = this.blockages.reduce((acc, b) => acc + b.severity * 26, 0);
      const closedGateDrag = (this.gates.water === 2 ? 6 : 0) + (this.gates.salt === 2 ? 4 : 0);
      const targetPressure = (16 + this.filtrationPressure * 64) * physio.pressureFactor + blockageResistance + closedGateDrag;
      const pressureLerp = targetPressure > this.tubularPressure ? 1.55 : 2.1;
      this.tubularPressure += (targetPressure - this.tubularPressure) * Math.min(1, dt * pressureLerp);
      this.tubularPressure = Math.max(8, Math.min(104, this.tubularPressure));
      if (this.tubularPressure >= 100) {
        this.tubularPressure = 44;
        this.bypassFlash = 1;
        this.hydration = Math.max(0, this.hydration - 16);
        this.integrity = Math.max(0, this.integrity - 10);
        this.bladderPulse = 1;
        this.stableStreak = 0;
        this.comboMultiplier = 1;
        this.emit({ type: "bypass" });
      }
      this.hydration += physio.hydrationDrift * dt * (0.9 + (difficultyMul - 1) * 0.5);
      this.toxinClearance -= physio.toxinDrift * dt * difficultyMul;
      this.bloodPH += (physio.phDrift + (7.4 - this.bloodPH) * 0.03) * dt;
      const spawnRate = (4.2 + this.filtrationPressure * 11.5) * physio.flowMultiplier;
      this.spawnAccumulator += spawnRate * dt;
      while (this.spawnAccumulator >= 1 && this.particles.length < 130) {
        this.spawnAccumulator -= 1;
        this.spawnSolute(physio.spawnWeights);
      }
      const baseSpeed = (0.095 + this.filtrationPressure * 0.175) * (1 - Math.min(0.45, blockageResistance * 0.01));
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        if (p.reabsorbing) {
          p.reabsorbProgress += dt * 3.4;
          if (p.reabsorbProgress >= 1) {
            this.particles.splice(i, 1);
          }
          continue;
        }
        let blocked = false;
        for (const b of this.blockages) {
          if (p.t >= b.t - 0.025 && p.t <= b.t + 0.018 && p.type === "toxin") {
            p.trapped = true;
            b.severity = Math.min(1, b.severity + dt * 0.08);
            blocked = true;
            break;
          }
        }
        if (!blocked) {
          p.trapped = false;
          p.t += baseSpeed * p.speedMul * dt;
        }
        for (let gIdx = 0; gIdx < GATE_ANCHORS.length; gIdx++) {
          const mask = 1 << gIdx;
          if ((p.checkedGates & mask) !== 0) continue;
          const anchor = GATE_ANCHORS[gIdx];
          if (p.t >= anchor.t) {
            p.checkedGates |= mask;
            if (p.type === anchor.id) {
              const chance = GATE_REABSORB_RATES[this.gates[anchor.id]];
              if (Math.random() < chance) {
                p.reabsorbing = true;
                p.reabsorbProgress = 0;
                this.onSoluteReabsorbed(p.type);
                break;
              }
            }
          }
        }
        if (!p.reabsorbing && p.t >= 1) {
          this.onSoluteExcreted(p.type);
          this.particles.splice(i, 1);
        }
      }
      this.hydration = Math.max(0, Math.min(100, this.hydration));
      this.toxinClearance = Math.max(0, Math.min(100, this.toxinClearance));
      this.bloodPH = Math.max(7, Math.min(7.8, this.bloodPH));
      const phOk = this.bloodPH >= 7.3 && this.bloodPH <= 7.5;
      const phDanger = this.bloodPH < 7.22 || this.bloodPH > 7.58;
      const hydroOk = this.hydration >= 44 && this.hydration <= 84;
      const hydroDanger = this.hydration < 26 || this.hydration > 94;
      const toxinOk = this.toxinClearance >= 46;
      const toxinDanger = this.toxinClearance < 24;
      let drain = 0;
      let warnMsg = "HOMEOSTASIS STABLE";
      let tone = "ok";
      let primaryCause = "";
      if (this.bypassFlash > 0.25) {
        warnMsg = "EMERGENCY BYPASS FLOOD! LOWER PRESSURE!";
        tone = "danger";
      } else if (this.blockages.length > 0 && this.tubularPressure > 78) {
        warnMsg = "TUBULE CLOGGED \u2014 TRIGGER CHEMICAL FLUSH!";
        tone = "danger";
      } else if (phDanger) {
        drain += 6.2;
        warnMsg = this.bloodPH < 7.22 ? "CRITICAL ACIDOSIS (LOW pH)!" : "CRITICAL ALKALOSIS (HIGH pH)!";
        primaryCause = this.bloodPH < 7.22 ? "Severe Acidosis (Blood pH too low)" : "Severe Alkalosis (Blood pH too high)";
        tone = "danger";
      } else if (hydroDanger) {
        drain += 6.5;
        warnMsg = this.hydration < 26 ? "SEVERE DEHYDRATION!" : "CRITICAL OVER-HYDRATION!";
        primaryCause = this.hydration < 26 ? "Severe Dehydration" : "Critical Over-Hydration (Hyponatremia)";
        tone = "danger";
      } else if (toxinDanger) {
        drain += 6;
        warnMsg = "TOXIC UREMIA! BOOST FILTRATION!";
        primaryCause = "Acute Toxic Buildup (Uremia)";
        tone = "danger";
      } else if (!phOk || !hydroOk || !toxinOk || this.tubularPressure > 82 || this.blockages.length > 0) {
        if (!phOk) drain += 1.6;
        if (!hydroOk) drain += 1.8;
        if (!toxinOk) drain += 1.6;
        tone = "warn";
        if (this.tubularPressure > 82) {
          warnMsg = "HIGH TUBULAR PRESSURE \u2014 REDUCE FILTRATION";
        } else if (this.blockages.length > 0) {
          warnMsg = "TOXIC CLOT IN DISTAL TUBULE \u2014 FLUSH READY";
        } else if (!hydroOk) {
          warnMsg = this.hydration < 44 ? "LOW HYDRATION \u2014 RAISE WATER GATE" : "HIGH HYDRATION \u2014 LOWER WATER GATE";
        } else if (!phOk) {
          warnMsg = this.bloodPH < 7.3 ? "LOW pH \u2014 RAISE SALT & GLUCOSE GATES" : "HIGH pH \u2014 DROP SALT GATE";
        } else {
          warnMsg = "TOXINS RISING \u2014 INCREASE FILTRATION";
        }
      }
      this.statusBanner = warnMsg;
      this.statusTone = tone;
      if (drain > 0) {
        this.integrity = Math.max(0, this.integrity - drain * dt);
        if (tone === "danger") {
          this.stableStreak = 0;
          this.comboMultiplier = 1;
          this.emit({ type: "warning" });
        }
      } else {
        this.integrity = Math.min(100, this.integrity + 3.2 * dt);
        this.stableStreak += dt;
        this.comboMultiplier = this.stableStreak > 16 ? 3 : this.stableStreak > 7 ? 2 : 1;
        this.score += 18 * this.comboMultiplier * dt;
      }
      if (this.integrity <= 0) {
        this.integrity = 0;
        this.screen = "gameover";
        this.failReason = primaryCause || "Homeostasis Collapse";
        if (Math.floor(this.score) > this.highScore) {
          this.highScore = Math.floor(this.score);
        }
        this.emit({ type: "gameover" });
      }
    }
    stepDemoParticles(dt) {
      this.spawnAccumulator += 6.5 * dt;
      while (this.spawnAccumulator >= 1 && this.particles.length < 44) {
        this.spawnAccumulator -= 1;
        this.spawnSolute(PHYSIO_STATES.BALANCED.spawnWeights);
      }
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        if (p.reabsorbing) {
          p.reabsorbProgress += dt * 3;
          if (p.reabsorbProgress >= 1) this.particles.splice(i, 1);
          continue;
        }
        p.t += 0.14 * p.speedMul * dt;
        for (let gIdx = 0; gIdx < GATE_ANCHORS.length; gIdx++) {
          const mask = 1 << gIdx;
          if ((p.checkedGates & mask) !== 0) continue;
          const anchor = GATE_ANCHORS[gIdx];
          if (p.t >= anchor.t) {
            p.checkedGates |= mask;
            if (p.type === anchor.id && Math.random() < 0.7) {
              p.reabsorbing = true;
              p.reabsorbProgress = 0;
              this.capillaryPulse = Math.min(1, this.capillaryPulse + 0.15);
              break;
            }
          }
        }
        if (!p.reabsorbing && p.t >= 1) {
          this.particles.splice(i, 1);
        }
      }
    }
    spawnSolute(weights) {
      const r = Math.random();
      let acc = weights.water;
      let type = "water";
      if (r < acc) {
        type = "water";
      } else if (r < (acc += weights.glucose)) {
        type = "glucose";
      } else if (r < (acc += weights.salt)) {
        type = "salt";
      } else {
        type = "toxin";
      }
      this.particles.push({
        id: this.nextParticleId++,
        type,
        t: 0,
        lane: (Math.random() * 2 - 1) * 0.62,
        speedMul: 0.88 + Math.random() * 0.24,
        checkedGates: 0,
        reabsorbing: false,
        reabsorbProgress: 0,
        reabsorbStartX: 0,
        reabsorbStartY: 0,
        reabsorbTargetX: 0,
        reabsorbTargetY: 0,
        trapped: false
      });
    }
    onSoluteReabsorbed(type) {
      this.capillaryPulse = Math.min(1, this.capillaryPulse + 0.22);
      if (type === "water") {
        this.hydration += 1.45;
        this.score += 3 * this.comboMultiplier;
      } else if (type === "glucose") {
        this.bloodPH += (7.4 - this.bloodPH) * 0.08 + 4e-3;
        this.score += 6 * this.comboMultiplier;
      } else if (type === "salt") {
        this.bloodPH += 0.011;
        this.hydration += 0.22;
        this.score += 4 * this.comboMultiplier;
      }
      this.emit({ type: "reabsorb", solute: type });
    }
    onSoluteExcreted(type) {
      this.bladderPulse = Math.min(1, this.bladderPulse + 0.16);
      if (type === "toxin") {
        this.toxinClearance = Math.min(100, this.toxinClearance + 2.6);
        this.score += 12 * this.comboMultiplier;
      } else if (type === "water") {
        this.hydration -= 0.72;
      } else if (type === "salt") {
        this.bloodPH -= 9e-3;
      } else if (type === "glucose") {
        this.bloodPH -= 6e-3;
      }
    }
    getTelemetry() {
      const physio = this.getCurrentPhysio();
      const nextPhysio = this.getNextPhysio();
      return {
        screen: this.screen,
        score: Math.floor(this.score),
        highScore: Math.max(this.highScore, Math.floor(this.score)),
        timeSurvived: this.timeSurvived,
        litersFiltered: this.litersFiltered,
        bloodPH: this.bloodPH,
        hydration: this.hydration,
        toxinClearance: this.toxinClearance,
        integrity: this.integrity,
        filtrationPressure: this.filtrationPressure,
        tubularPressure: this.tubularPressure,
        gates: { ...this.gates },
        flushCooldown: this.flushCooldown,
        flushMaxCooldown: this.flushMaxCooldown,
        flushWaveT: this.flushWaveT,
        bypassFlash: this.bypassFlash,
        physioState: physio.id,
        physioLabel: physio.label,
        physioHint: physio.shortHint,
        physioAccent: physio.accentColor,
        physioTimeLeft: Math.max(0, this.physioTimer),
        nextPhysioLabel: nextPhysio.label,
        waveNumber: this.waveNumber,
        comboMultiplier: this.comboMultiplier,
        activeBlockages: this.blockages.length,
        statusBanner: this.statusBanner,
        statusTone: this.statusTone,
        failReason: this.failReason
      };
    }
  };

  // src/GameScene.ts
  var SOLUTE_COLORS = {
    water: { hex: 3729663, css: "#38e8ff", key: "dot_water" },
    glucose: { hex: 16760379, css: "#ffbe3b", key: "dot_glucose" },
    salt: { hex: 4128680, css: "#3effa8", key: "dot_salt" },
    toxin: { hex: 16727717, css: "#ff3ea5", key: "dot_toxin" }
  };
  var GameScene = class extends import_phaser.default.Scene {
    sim;
    callbacks;
    layout;
    bgGfx;
    capillaryGfx;
    tubuleGfx;
    fxGfx;
    labelObjects = [];
    gateLabels = {};
    gateZones = {};
    dotPool = [];
    flowOffset = 0;
    hudSyncTimer = 0;
    resizeHandler;
    constructor() {
      super({ key: "GameScene" });
    }
    bindExternal(sim, callbacks) {
      this.sim = sim;
      this.callbacks = callbacks;
    }
    create() {
      this.ensureGlowTextures();
      const w = this.scale.width;
      const h = this.scale.height;
      this.layout = new NephronLayout(w, h);
      this.bgGfx = this.add.graphics().setDepth(0);
      this.capillaryGfx = this.add.graphics().setDepth(1);
      this.tubuleGfx = this.add.graphics().setDepth(2);
      this.fxGfx = this.add.graphics().setDepth(6);
      this.dotPool = [];
      for (let i = 0; i < 140; i++) {
        const img = this.add.image(-100, -100, "dot_water").setDepth(5).setBlendMode(import_phaser.default.BlendModes.ADD).setVisible(false);
        this.dotPool.push(img);
      }
      this.createLabelsAndGateZones();
      this.redrawStaticScene();
      this.resizeHandler = (gameSize) => {
        if (!this.layout || !this.bgGfx) return;
        this.layout.resize(gameSize.width, gameSize.height);
        this.repositionLabelsAndGateZones();
        this.redrawStaticScene();
      };
      this.scale.on("resize", this.resizeHandler);
      this.events.once("shutdown", () => {
        if (this.resizeHandler) {
          this.scale.off("resize", this.resizeHandler);
          this.resizeHandler = void 0;
        }
        this.labelObjects = [];
        this.dotPool = [];
      });
    }
    ensureGlowTextures() {
      Object.keys(SOLUTE_COLORS).forEach((type) => {
        const { key, css } = SOLUTE_COLORS[type];
        if (this.textures.exists(key)) return;
        const size = 32;
        const canvasTex = this.textures.createCanvas(key, size, size);
        if (!canvasTex) return;
        const ctx = canvasTex.getContext();
        const grad = ctx.createRadialGradient(size / 2, size / 2, 1, size / 2, size / 2, size / 2);
        grad.addColorStop(0, "#ffffff");
        grad.addColorStop(0.28, css);
        grad.addColorStop(0.65, css + "66");
        grad.addColorStop(1, css + "00");
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, size, size);
        canvasTex.refresh();
      });
    }
    createLabelsAndGateZones() {
      this.labelObjects = [];
      const labelStyle = {
        fontFamily: '"Chakra Petch", sans-serif',
        fontSize: "12px",
        fontStyle: "bold",
        color: "#88b4cc",
        backgroundColor: "#07131fcc",
        padding: { x: 6, y: 2 }
      };
      const regions = [
        "GLOMERULUS",
        "PROXIMAL TUBULE",
        "LOOP OF HENLE",
        "DISTAL TUBULE",
        "BLADDER OUTLET"
      ];
      for (const txt of regions) {
        const t = this.add.text(0, 0, txt, labelStyle).setOrigin(0.5).setDepth(7);
        this.labelObjects.push(t);
      }
      for (const anchor of GATE_ANCHORS) {
        const gt = this.add.text(0, 0, `${anchor.shortLabel}: NORM`, {
          fontFamily: '"Space Mono", monospace',
          fontSize: "11px",
          fontStyle: "bold",
          color: anchor.cssColor,
          backgroundColor: "#05101ae6",
          padding: { x: 6, y: 3 }
        }).setOrigin(0.5).setDepth(8);
        this.gateLabels[anchor.id] = gt;
        const zone = this.add.zone(0, 0, 68, 68).setDepth(9).setInteractive({ useHandCursor: true });
        zone.on("pointerdown", () => {
          if (this.sim.screen === "playing" && !this.sim.paused) {
            this.callbacks.onGateClicked(anchor.id);
          }
        });
        this.gateZones[anchor.id] = zone;
      }
      this.repositionLabelsAndGateZones();
    }
    repositionLabelsAndGateZones() {
      const L = this.layout;
      const compact = this.scale.width < 680 || this.scale.height < 460;
      const fontSize = compact ? "10px" : "12px";
      const positions = [
        { x: L.left + 0.08 * L.width, y: L.top + 0.14 * L.height },
        // Glomerulus
        { x: L.left + 0.28 * L.width, y: L.top + 0.09 * L.height },
        // Proximal
        { x: L.left + 0.51 * L.width, y: L.top + 0.94 * L.height },
        // Loop of Henle
        { x: L.left + 0.74 * L.width, y: L.top + 0.09 * L.height },
        // Distal
        { x: L.left + 0.89 * L.width, y: L.top + 0.95 * L.height }
        // Bladder
      ];
      this.labelObjects.forEach((lbl, idx) => {
        lbl.setFontSize(fontSize);
        lbl.setPosition(positions[idx].x, positions[idx].y);
      });
      for (const anchor of GATE_ANCHORS) {
        const s = L.sampleAt(anchor.t);
        const offsetDist = L.tubuleRadius + (compact ? 30 : 40);
        const lx = s.x + s.nx * anchor.capillarySide * offsetDist;
        const ly = s.y + s.ny * anchor.capillarySide * offsetDist;
        this.gateLabels[anchor.id].setPosition(lx, ly);
        this.gateLabels[anchor.id].setFontSize(compact ? "9px" : "11px");
        this.gateZones[anchor.id].setPosition(s.x, s.y);
        const hitSize = Math.max(54, L.tubuleRadius * 3.4);
        this.gateZones[anchor.id].setSize(hitSize, hitSize);
      }
    }
    redrawStaticScene() {
      const w = this.scale.width;
      const h = this.scale.height;
      this.bgGfx.clear();
      this.bgGfx.fillStyle(397338, 1);
      this.bgGfx.fillRect(0, 0, w, h);
      const gridStep = Math.max(28, Math.round(Math.min(w, h) / 18));
      this.bgGfx.lineStyle(1, 1058877, 0.45);
      for (let x = gridStep; x < w; x += gridStep) {
        this.bgGfx.lineBetween(x, 0, x, h);
      }
      for (let y = gridStep; y < h; y += gridStep) {
        this.bgGfx.lineBetween(0, y, w, y);
      }
      const cx = this.layout.left + this.layout.width * 0.5;
      const cy = this.layout.top + this.layout.height * 0.5;
      const rad = Math.max(this.layout.width, this.layout.height) * 0.62;
      this.bgGfx.fillStyle(730428, 0.24);
      this.bgGfx.fillCircle(cx, cy, rad);
      this.bgGfx.fillStyle(995917, 0.16);
      this.bgGfx.fillCircle(cx, cy, rad * 0.62);
    }
    update(_time, delta) {
      if (!this.sim) return;
      const dt = Math.min(0.05, delta / 1e3);
      this.sim.step(dt);
      this.callbacks.onSimEvents();
      const flowSpeed = this.sim.screen === "playing" ? 0.08 + this.sim.filtrationPressure * 0.18 : 0.1;
      this.flowOffset = (this.flowOffset + dt * flowSpeed) % 1;
      this.renderDynamicNephron();
      this.hudSyncTimer += dt;
      if (this.hudSyncTimer >= 0.045) {
        this.hudSyncTimer = 0;
        this.callbacks.onHudSync();
      }
    }
    triggerBypassCameraShake() {
      this.cameras.main.shake(320, 8e-3);
    }
    renderDynamicNephron() {
      const L = this.layout;
      const pts = L.getTubulePoints();
      const r = L.tubuleRadius;
      const pressureNorm = Math.min(1, this.sim.tubularPressure / 100);
      this.capillaryGfx.clear();
      const capGlow = 0.26 + this.sim.capillaryPulse * 0.42;
      for (const branch of L.capillaryBranches) {
        this.strokePolyline(this.capillaryGfx, branch, r * 0.95, 9314106, capGlow * 0.45);
        this.strokePolyline(this.capillaryGfx, branch, r * 0.42, 15222892, 0.35 + this.sim.capillaryPulse * 0.45);
      }
      const bypassActive = this.sim.bypassFlash > 0.02 || pressureNorm > 0.8;
      const bypassColor = this.sim.bypassFlash > 0.05 ? 16729190 : pressureNorm > 0.8 ? 16751931 : 2771556;
      const bypassAlpha = this.sim.bypassFlash > 0.05 ? 0.92 : pressureNorm > 0.8 ? 0.55 : 0.3;
      this.strokePolyline(
        this.capillaryGfx,
        L.bypassPoints,
        this.sim.bypassFlash > 0.05 ? r * 0.72 : r * 0.34,
        bypassColor,
        bypassAlpha
      );
      this.tubuleGfx.clear();
      const wallColor = pressureNorm > 0.82 ? 16734810 : pressureNorm > 0.65 ? 16757575 : 3066111;
      this.strokePolyline(this.tubuleGfx, pts, r * 2.55, wallColor, 0.14 + pressureNorm * 0.12);
      this.strokePolyline(this.tubuleGfx, pts, r * 2.12, wallColor, 0.82);
      this.strokePolyline(this.tubuleGfx, pts, r * 1.72, 465193, 0.96);
      this.strokePolyline(this.tubuleGfx, pts, r * 1.25, 864330, 0.45);
      const chevronCount = 16;
      this.tubuleGfx.lineStyle(2, wallColor, 0.34);
      for (let i = 0; i < chevronCount; i++) {
        const t = (i / chevronCount + this.flowOffset) % 1;
        const s = L.sampleAt(t);
        const sz = r * 0.42;
        const tipX = s.x + s.tx * sz;
        const tipY = s.y + s.ty * sz;
        const b1x = s.x - s.tx * sz * 0.55 + s.nx * sz * 0.75;
        const b1y = s.y - s.ty * sz * 0.55 + s.ny * sz * 0.75;
        const b2x = s.x - s.tx * sz * 0.55 - s.nx * sz * 0.75;
        const b2y = s.y - s.ty * sz * 0.55 - s.ny * sz * 0.75;
        this.tubuleGfx.beginPath();
        this.tubuleGfx.moveTo(b1x, b1y);
        this.tubuleGfx.lineTo(tipX, tipY);
        this.tubuleGfx.lineTo(b2x, b2y);
        this.tubuleGfx.strokePath();
      }
      const glom = L.getGlomerulusCenter();
      const glomR = r * 1.95;
      this.tubuleGfx.fillStyle(795704, 1);
      this.tubuleGfx.fillCircle(glom.x, glom.y, glomR);
      this.tubuleGfx.lineStyle(3, 3729663, 0.9);
      this.tubuleGfx.strokeCircle(glom.x, glom.y, glomR);
      const knotR = glomR * (0.48 + this.sim.filtrationPressure * 0.24);
      this.tubuleGfx.fillStyle(15222892, 0.32 + this.sim.filtrationPressure * 0.38);
      this.tubuleGfx.fillCircle(glom.x, glom.y, knotR);
      this.tubuleGfx.lineStyle(2, 16739211, 0.88);
      this.tubuleGfx.strokeCircle(glom.x, glom.y, knotR * 0.75);
      const blad = L.getBladderCenter();
      const bladR = r * 1.45;
      this.tubuleGfx.fillStyle(1314086, 0.96);
      this.tubuleGfx.fillCircle(blad.x, blad.y, bladR);
      const bladGlow = this.sim.bypassFlash > 0.05 ? 16729190 : 12999935;
      this.tubuleGfx.lineStyle(3, bladGlow, 0.75 + this.sim.bladderPulse * 0.25);
      this.tubuleGfx.strokeCircle(blad.x, blad.y, bladR);
      this.fxGfx.clear();
      for (const anchor of GATE_ANCHORS) {
        const s = L.sampleAt(anchor.t);
        const level = this.sim.gates[anchor.id];
        const gateR = r * 1.38;
        this.gateLabels[anchor.id].setText(`${anchor.shortLabel}: ${GATE_LEVEL_LABELS[level]}`);
        const bridgeLines = level + 1;
        for (let b = 0; b < bridgeLines; b++) {
          const spread = (b - (bridgeLines - 1) * 0.5) * 7;
          const sx = s.x + s.tx * spread + s.nx * anchor.capillarySide * (r * 0.85);
          const sy = s.y + s.ty * spread + s.ny * anchor.capillarySide * (r * 0.85);
          const ex = s.x + s.tx * spread + s.nx * anchor.capillarySide * (r * 1.85);
          const ey = s.y + s.ty * spread + s.ny * anchor.capillarySide * (r * 1.85);
          this.fxGfx.lineStyle(2.5, anchor.color, 0.35 + level * 0.3);
          this.fxGfx.lineBetween(sx, sy, ex, ey);
        }
        this.fxGfx.lineStyle(3.5, anchor.color, 0.4 + level * 0.3);
        this.fxGfx.strokeCircle(s.x, s.y, gateR);
        if (level === 2) {
          this.fxGfx.lineStyle(1.5, anchor.color, 0.35);
          this.fxGfx.strokeCircle(s.x, s.y, gateR + 5);
        }
      }
      for (const b of this.sim.blockages) {
        const s = L.sampleAt(b.t);
        const pulse = 1 + Math.sin(b.pulsePhase) * 0.16;
        const clotR = r * (0.65 + b.severity * 0.45) * pulse;
        this.fxGfx.fillStyle(16723592, 0.32);
        this.fxGfx.fillCircle(s.x, s.y, clotR * 1.45);
        this.fxGfx.fillStyle(11540584, 0.9);
        this.fxGfx.fillCircle(s.x, s.y, clotR);
        this.fxGfx.lineStyle(2, 16744648, 0.95);
        this.fxGfx.strokeCircle(s.x, s.y, clotR * 0.8);
      }
      if (this.sim.flushWaveT >= 0 && this.sim.flushWaveT <= 1.04) {
        const s = L.sampleAt(Math.min(1, this.sim.flushWaveT));
        this.fxGfx.fillStyle(7405567, 0.32);
        this.fxGfx.fillCircle(s.x, s.y, r * 2.4);
        this.fxGfx.lineStyle(4, 16777215, 0.95);
        this.fxGfx.strokeCircle(s.x, s.y, r * 1.5);
      }
      if (bypassActive && this.sim.bypassFlash > 0.05) {
        const bp = L.bypassPoints;
        for (let k = 0; k < 10; k++) {
          const idx = Math.floor((k / 10 + (1 - this.sim.bypassFlash) * 1.4) % 1 * (bp.length - 1));
          const p = bp[idx];
          this.fxGfx.fillStyle(16733559, this.sim.bypassFlash * 0.9);
          this.fxGfx.fillCircle(p.x, p.y, r * 0.48);
        }
      }
      const count = Math.min(this.sim.particles.length, this.dotPool.length);
      const baseScale = Math.max(0.45, Math.min(0.88, r / 20));
      for (let i = 0; i < this.dotPool.length; i++) {
        const sprite = this.dotPool[i];
        if (i >= count) {
          sprite.setVisible(false);
          continue;
        }
        const p = this.sim.particles[i];
        const s = L.sampleAt(p.t);
        const lat = p.lane * r * 0.62;
        let px = s.x + s.nx * lat;
        let py = s.y + s.ny * lat;
        let alpha = 0.95;
        let scale = baseScale;
        if (p.reabsorbing) {
          const anchor = GATE_ANCHORS.find((g) => g.id === p.type) ?? GATE_ANCHORS[0];
          const pull = p.reabsorbProgress * r * 2.5 * anchor.capillarySide;
          px += s.nx * pull;
          py += s.ny * pull;
          alpha = Math.max(0, 1 - p.reabsorbProgress);
          scale = baseScale * (1 + p.reabsorbProgress * 0.45);
        } else if (p.type === "toxin") {
          scale = baseScale * 1.12;
        }
        const texKey = SOLUTE_COLORS[p.type].key;
        if (sprite.texture.key !== texKey) {
          sprite.setTexture(texKey);
        }
        sprite.setPosition(px, py).setScale(scale).setAlpha(alpha).setVisible(true);
      }
    }
    strokePolyline(gfx, points, lineWidth, color, alpha) {
      if (points.length < 2) return;
      gfx.lineStyle(lineWidth, color, alpha);
      gfx.beginPath();
      gfx.moveTo(points[0].x, points[0].y);
      for (let i = 1; i < points.length; i++) {
        gfx.lineTo(points[i].x, points[i].y);
      }
      gfx.strokePath();
    }
  };

  // src/hudController.ts
  var HudController = class {
    actions;
    // Overlays
    titleOverlay = document.getElementById("title-overlay");
    gameoverOverlay = document.getElementById("gameover-overlay");
    hudRoot = document.getElementById("hud-root");
    // Top telemetry
    phVal = document.getElementById("val-ph");
    phBar = document.getElementById("bar-ph");
    hydroVal = document.getElementById("val-hydro");
    hydroBar = document.getElementById("bar-hydro");
    toxinVal = document.getElementById("val-toxin");
    toxinBar = document.getElementById("bar-toxin");
    integVal = document.getElementById("val-integrity");
    integBar = document.getElementById("bar-integrity");
    stateBadge = document.getElementById("state-badge");
    stateHint = document.getElementById("state-hint");
    stateTimer = document.getElementById("state-timer");
    statusPill = document.getElementById("status-pill");
    scoreVal = document.getElementById("val-score");
    timeVal = document.getElementById("val-time");
    comboVal = document.getElementById("val-combo");
    // Bottom controls
    pressureSlider = document.getElementById("pressure-slider");
    pressurePct = document.getElementById("val-pressure-pct");
    tubularGaugeFill = document.getElementById("tubular-gauge-fill");
    tubularVal = document.getElementById("val-tubular");
    gateButtons = {
      glucose: document.getElementById("btn-gate-glucose"),
      water: document.getElementById("btn-gate-water"),
      salt: document.getElementById("btn-gate-salt")
    };
    gateStateLabels = {
      glucose: document.getElementById("lbl-gate-glucose"),
      water: document.getElementById("lbl-gate-water"),
      salt: document.getElementById("lbl-gate-salt")
    };
    flushBtn = document.getElementById("btn-flush");
    flushSub = document.getElementById("lbl-flush-sub");
    muteBtn = document.getElementById("btn-mute");
    // Game Over summary fields
    goReason = document.getElementById("go-reason");
    goScore = document.getElementById("go-score");
    goHighScore = document.getElementById("go-highscore");
    goTime = document.getElementById("go-time");
    goLiters = document.getElementById("go-liters");
    constructor(actions) {
      this.actions = actions;
      this.bindControls();
      this.adaptTouchCopy();
    }
    adaptTouchCopy() {
      const isCoarse = window.matchMedia?.("(pointer: coarse)").matches;
      const hintEl = document.getElementById("title-controls-hint");
      if (hintEl && isCoarse) {
        hintEl.textContent = "Drag the Pressure slider, tap Gate buttons (or tap gates on the nephron), and tap Flush to clear toxic clots.";
      }
    }
    bindControls() {
      const startBtn = document.getElementById("btn-start");
      startBtn?.addEventListener("click", (e) => {
        e.stopPropagation();
        this.actions.onStart();
      });
      const restartBtn = document.getElementById("btn-restart");
      restartBtn?.addEventListener("click", (e) => {
        e.stopPropagation();
        this.actions.onRestart();
      });
      this.pressureSlider?.addEventListener("input", () => {
        const val = Number(this.pressureSlider.value) / 100;
        this.actions.onPressureChange(val);
      });
      ["glucose", "water", "salt"].forEach((gate) => {
        this.gateButtons[gate]?.addEventListener("click", () => {
          this.actions.onGateCycle(gate);
        });
      });
      this.flushBtn?.addEventListener("click", () => {
        this.actions.onFlush();
      });
      this.muteBtn?.addEventListener("click", () => {
        this.actions.onToggleMute();
      });
    }
    setMutedVisual(muted) {
      if (!this.muteBtn) return;
      this.muteBtn.textContent = muted ? "AUDIO: OFF" : "AUDIO: ON";
      this.muteBtn.classList.toggle("is-muted", muted);
    }
    sync(t) {
      const showTitle = t.screen === "title";
      const showHud = t.screen === "playing";
      const showOver = t.screen === "gameover";
      this.titleOverlay.classList.toggle("hidden", !showTitle);
      this.hudRoot.classList.toggle("hidden", !showHud);
      this.gameoverOverlay.classList.toggle("hidden", !showOver);
      if (showOver) {
        this.goReason.textContent = t.failReason;
        this.goScore.textContent = String(t.score);
        this.goHighScore.textContent = String(t.highScore);
        this.goTime.textContent = this.formatTime(t.timeSurvived);
        this.goLiters.textContent = `${t.litersFiltered.toFixed(1)} L`;
        return;
      }
      if (!showHud) return;
      this.phVal.textContent = t.bloodPH.toFixed(2);
      const phNorm = Math.max(0, Math.min(100, (t.bloodPH - 7) / 0.8 * 100));
      this.phBar.style.width = `${phNorm}%`;
      const phStatus = t.bloodPH < 7.22 || t.bloodPH > 7.58 ? "danger" : t.bloodPH < 7.3 || t.bloodPH > 7.5 ? "warn" : "ok";
      this.setMeterTone(this.phBar, this.phVal, phStatus);
      this.hydroVal.textContent = `${Math.round(t.hydration)}%`;
      this.hydroBar.style.width = `${t.hydration}%`;
      const hydroStatus = t.hydration < 26 || t.hydration > 94 ? "danger" : t.hydration < 44 || t.hydration > 84 ? "warn" : "ok";
      this.setMeterTone(this.hydroBar, this.hydroVal, hydroStatus);
      this.toxinVal.textContent = `${Math.round(t.toxinClearance)}%`;
      this.toxinBar.style.width = `${t.toxinClearance}%`;
      const toxinStatus = t.toxinClearance < 24 ? "danger" : t.toxinClearance < 46 ? "warn" : "ok";
      this.setMeterTone(this.toxinBar, this.toxinVal, toxinStatus);
      this.integVal.textContent = `${Math.round(t.integrity)}%`;
      this.integBar.style.width = `${t.integrity}%`;
      const integStatus = t.integrity < 30 ? "danger" : t.integrity < 60 ? "warn" : "ok";
      this.setMeterTone(this.integBar, this.integVal, integStatus);
      this.stateBadge.textContent = t.physioLabel;
      this.stateBadge.style.borderColor = t.physioAccent;
      this.stateBadge.style.color = t.physioAccent;
      this.stateHint.textContent = t.physioHint;
      this.stateTimer.textContent = `${Math.ceil(t.physioTimeLeft)}s`;
      this.statusPill.textContent = t.statusBanner;
      this.statusPill.dataset.tone = t.statusTone;
      this.scoreVal.textContent = String(t.score);
      this.timeVal.textContent = this.formatTime(t.timeSurvived);
      this.comboVal.textContent = `\xD7${t.comboMultiplier}`;
      const sliderTarget = String(Math.round(t.filtrationPressure * 100));
      if (document.activeElement !== this.pressureSlider) {
        this.pressureSlider.value = sliderTarget;
      }
      this.pressurePct.textContent = `${sliderTarget}%`;
      const tubPct = Math.round(Math.min(100, t.tubularPressure));
      this.tubularVal.textContent = `${tubPct} mmHg`;
      this.tubularGaugeFill.style.width = `${tubPct}%`;
      this.tubularGaugeFill.dataset.tone = tubPct > 84 ? "danger" : tubPct > 65 ? "warn" : "ok";
      ["glucose", "water", "salt"].forEach((gate) => {
        const level = t.gates[gate];
        this.gateStateLabels[gate].textContent = GATE_LEVEL_LABELS[level];
        this.gateButtons[gate].dataset.level = String(level);
      });
      const ready = t.flushCooldown <= 0;
      this.flushBtn.disabled = !ready;
      this.flushBtn.classList.toggle("is-ready", ready);
      this.flushBtn.classList.toggle("is-urgent", ready && t.activeBlockages > 0);
      this.flushSub.textContent = ready ? t.activeBlockages > 0 ? "CLOT DETECTED!" : "READY [SPACE]" : `${Math.ceil(t.flushCooldown)}s CD`;
    }
    setMeterTone(bar, val, tone) {
      bar.dataset.tone = tone;
      val.dataset.tone = tone;
    }
    formatTime(sec) {
      const total = Math.floor(sec);
      const m = Math.floor(total / 60);
      const s = total % 60;
      return `${m}:${s < 10 ? "0" : ""}${s}`;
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
    const sim = new NephronSimulation();
    const audio = new NephronAudio();
    void audio.preload();
    loadState("nephron_gatekeeper_stats", { highScore: 0 }).then((saved) => {
      if (saved && typeof saved.highScore === "number" && saved.highScore > sim.highScore) {
        sim.highScore = saved.highScore;
      }
    }).catch(() => {
    });
    let sceneRef = null;
    let hud;
    const persistHighScore = () => {
      const best = Math.max(sim.highScore, Math.floor(sim.score));
      sim.highScore = best;
      void saveState("nephron_gatekeeper_stats", { highScore: best });
    };
    const handleSimEvents = () => {
      const events = sim.drainEvents();
      for (const ev of events) {
        switch (ev.type) {
          case "gate_change":
            if (ev.level !== void 0) audio.playGateToggle(ev.level);
            break;
          case "reabsorb":
            audio.playReabsorbTick(ev.solute === "glucose" ? 1 : ev.solute === "salt" ? 2 : 0);
            break;
          case "flush":
            audio.playFlushWhoosh();
            break;
          case "bypass":
            audio.playBypassAlarm();
            sceneRef?.triggerBypassCameraShake();
            break;
          case "state_change":
            audio.playStateChange();
            break;
          case "warning":
            audio.playWarningPing();
            break;
          case "gameover":
            audio.playGameOver();
            persistHighScore();
            break;
          default:
            break;
        }
      }
      audio.updatePressureHum(
        sim.screen === "playing" && !sim.paused,
        sim.filtrationPressure,
        sim.tubularPressure
      );
    };
    const syncAll = () => {
      const telemetry = sim.getTelemetry();
      hud.sync(telemetry);
      if (window.game) {
        window.game.state.screen = telemetry.screen;
        window.game.state.score = telemetry.score;
        window.game.state.lives = Math.ceil(telemetry.integrity / 34);
        window.game.state.player.filtrationPressure = telemetry.filtrationPressure;
        window.game.state.player.gates = { ...telemetry.gates };
        window.game.state.player.flushReady = telemetry.flushCooldown <= 0;
        window.game.state.telemetry = telemetry;
      }
    };
    const startShift = () => {
      audio.unlockAndStartBgm();
      sim.start();
      syncAll();
    };
    const restartShift = () => {
      audio.unlockAndStartBgm();
      sim.start();
      syncAll();
    };
    hud = new HudController({
      onStart: startShift,
      onRestart: restartShift,
      onPressureChange: (val) => {
        audio.unlockAndStartBgm();
        sim.setPressure(val);
        syncAll();
      },
      onGateSet: (gate, level) => {
        audio.unlockAndStartBgm();
        sim.setGate(gate, level);
        handleSimEvents();
        syncAll();
      },
      onGateCycle: (gate) => {
        audio.unlockAndStartBgm();
        sim.cycleGate(gate);
        handleSimEvents();
        syncAll();
      },
      onFlush: () => {
        audio.unlockAndStartBgm();
        if (sim.triggerFlush()) {
          handleSimEvents();
          syncAll();
        }
      },
      onToggleMute: () => {
        const muted = audio.toggleMute();
        hud.setMutedVisual(muted);
      }
    });
    hud.setMutedVisual(audio.isMuted());
    const gameScene = new GameScene();
    gameScene.bindExternal(sim, {
      onSimEvents: handleSimEvents,
      onHudSync: syncAll,
      onGateClicked: (gate) => {
        audio.unlockAndStartBgm();
        sim.cycleGate(gate);
        handleSimEvents();
        syncAll();
      }
    });
    sceneRef = gameScene;
    const game = new import_phaser2.default.Game({
      type: import_phaser2.default.AUTO,
      parent: "game-container",
      backgroundColor: "#06101a",
      scale: {
        mode: import_phaser2.default.Scale.RESIZE,
        width: window.innerWidth,
        height: window.innerHeight
      },
      render: {
        antialias: true,
        mipmapFilter: "LINEAR_MIPMAP_LINEAR"
      },
      scene: [gameScene]
    });
    game.events.once("ready", () => {
      const canvas = game.canvas;
      if (canvas) {
        canvas.addEventListener("webglcontextlost", (e) => {
          e.preventDefault();
          sim.paused = true;
        });
        canvas.addEventListener("webglcontextrestored", () => {
          sim.paused = false;
        });
      }
    });
    window.addEventListener("keydown", (e) => {
      if (e.repeat && (e.code === "Digit1" || e.code === "Digit2" || e.code === "Digit3" || e.code === "Space")) {
        return;
      }
      if (sim.screen === "title" && (e.code === "Enter" || e.code === "Space")) {
        e.preventDefault();
        startShift();
        return;
      }
      if (sim.screen === "gameover" && (e.code === "Enter" || e.code === "Space" || e.code === "KeyR")) {
        e.preventDefault();
        restartShift();
        return;
      }
      if (sim.screen !== "playing") return;
      switch (e.code) {
        case "ArrowUp":
        case "KeyW":
        case "KeyQ":
          e.preventDefault();
          audio.unlockAndStartBgm();
          sim.nudgePressure(0.06);
          syncAll();
          break;
        case "ArrowDown":
        case "KeyS":
        case "KeyA":
          e.preventDefault();
          audio.unlockAndStartBgm();
          sim.nudgePressure(-0.06);
          syncAll();
          break;
        case "Digit1":
          audio.unlockAndStartBgm();
          sim.cycleGate("glucose");
          handleSimEvents();
          syncAll();
          break;
        case "Digit2":
          audio.unlockAndStartBgm();
          sim.cycleGate("water");
          handleSimEvents();
          syncAll();
          break;
        case "Digit3":
          audio.unlockAndStartBgm();
          sim.cycleGate("salt");
          handleSimEvents();
          syncAll();
          break;
        case "Space":
        case "KeyF":
          e.preventDefault();
          audio.unlockAndStartBgm();
          if (sim.triggerFlush()) {
            handleSimEvents();
            syncAll();
          }
          break;
        case "KeyM": {
          const muted = audio.toggleMute();
          hud.setMutedVisual(muted);
          break;
        }
        default:
          break;
      }
    });
    const prevPadButtons = [];
    const pollGamepad = () => {
      const pads = navigator.getGamepads ? navigator.getGamepads() : [];
      const pad = pads?.[0];
      if (pad) {
        const pressed = (idx) => Boolean(pad.buttons[idx]?.pressed);
        const justPressed = (idx) => pressed(idx) && !prevPadButtons[idx];
        if (sim.screen === "title" && (justPressed(0) || justPressed(9))) {
          startShift();
        } else if (sim.screen === "gameover" && (justPressed(0) || justPressed(9))) {
          restartShift();
        } else if (sim.screen === "playing") {
          const axisY = pad.axes[1] ?? 0;
          if (Math.abs(axisY) > 0.25) {
            sim.nudgePressure(-axisY * 0.015);
          }
          if (pressed(12)) sim.nudgePressure(0.014);
          if (pressed(13)) sim.nudgePressure(-0.014);
          if (justPressed(0)) {
            sim.cycleGate("glucose");
            handleSimEvents();
          }
          if (justPressed(1)) {
            sim.cycleGate("water");
            handleSimEvents();
          }
          if (justPressed(2)) {
            sim.cycleGate("salt");
            handleSimEvents();
          }
          if (justPressed(3) || justPressed(5)) {
            if (sim.triggerFlush()) handleSimEvents();
          }
        }
        for (let i = 0; i < pad.buttons.length; i++) {
          prevPadButtons[i] = Boolean(pad.buttons[i]?.pressed);
        }
      }
      requestAnimationFrame(pollGamepad);
    };
    requestAnimationFrame(pollGamepad);
    const initialTel = sim.getTelemetry();
    const handle = {
      state: {
        screen: initialTel.screen,
        score: initialTel.score,
        lives: 3,
        player: {
          filtrationPressure: initialTel.filtrationPressure,
          gates: { ...initialTel.gates },
          flushReady: true
        },
        telemetry: initialTel
      },
      sim(seconds) {
        const steps = Math.max(1, Math.round(seconds * 60));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          sim.step(dt);
        }
        handleSimEvents();
        syncAll();
      },
      pause() {
        sim.paused = true;
      },
      resume() {
        sim.paused = false;
      },
      start: startShift,
      restart: restartShift,
      setPressure(val) {
        sim.setPressure(val);
        syncAll();
      },
      setGate(gate, level) {
        sim.setGate(gate, level);
        handleSimEvents();
        syncAll();
      },
      cycleGate(gate) {
        sim.cycleGate(gate);
        handleSimEvents();
        syncAll();
      },
      triggerFlush() {
        const ok = sim.triggerFlush();
        if (ok) {
          handleSimEvents();
          syncAll();
        }
        return ok;
      }
    };
    window.game = handle;
    syncAll();
  }
  void boot();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLUVMaWtnTi9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uL3NyYy9tYWluLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0udHMiLCAiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpby50cyIsICIuLi9zcmMvYXVkaW9TeXN0ZW0udHMiLCAiLi4vc3JjL0dhbWVTY2VuZS50cyIsICIuLi9zcmMvbmVwaHJvblBhdGgudHMiLCAiLi4vc3JjL3NpbXVsYXRpb24udHMiLCAiLi4vc3JjL2h1ZENvbnRyb2xsZXIudHMiXSwKICAic291cmNlc0NvbnRlbnQiOiBbIm1vZHVsZS5leHBvcnRzID0gZ2xvYmFsVGhpcy5QaGFzZXI7XG4iLCAiaW1wb3J0IFBoYXNlciBmcm9tICdwaGFzZXInO1xuaW1wb3J0IHsgbG9hZFN0YXRlLCBzYXZlU3RhdGUgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcbmltcG9ydCB7IE5lcGhyb25BdWRpbyB9IGZyb20gJy4vYXVkaW9TeXN0ZW0nO1xuaW1wb3J0IHsgR2FtZVNjZW5lIH0gZnJvbSAnLi9HYW1lU2NlbmUnO1xuaW1wb3J0IHsgSHVkQ29udHJvbGxlciB9IGZyb20gJy4vaHVkQ29udHJvbGxlcic7XG5pbXBvcnQgeyBOZXBocm9uU2ltdWxhdGlvbiB9IGZyb20gJy4vc2ltdWxhdGlvbic7XG5pbXBvcnQgdHlwZSB7IEdhdGVJZCwgR2F0ZUxldmVsLCBHYW1lSGFuZGxlIH0gZnJvbSAnLi90eXBlcyc7XG5cbmludGVyZmFjZSBTYXZlZFN0YXRzIHtcbiAgaGlnaFNjb3JlOiBudW1iZXI7XG59XG5cbmFzeW5jIGZ1bmN0aW9uIGJvb3QoKTogUHJvbWlzZTx2b2lkPiB7XG4gIGlmIChkb2N1bWVudC5mb250cyAmJiBkb2N1bWVudC5mb250cy5yZWFkeSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBkb2N1bWVudC5mb250cy5yZWFkeTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIFByb2NlZWQgZXZlbiBpZiBmb250IHJlYWRpbmVzcyByZWplY3RzXG4gICAgfVxuICB9XG5cbiAgY29uc3Qgc2ltID0gbmV3IE5lcGhyb25TaW11bGF0aW9uKCk7XG4gIGNvbnN0IGF1ZGlvID0gbmV3IE5lcGhyb25BdWRpbygpO1xuICB2b2lkIGF1ZGlvLnByZWxvYWQoKTtcblxuICAvLyBIeWRyYXRlIHBlcnNpc3RlbnQgaGlnaCBzY29yZVxuICBsb2FkU3RhdGU8U2F2ZWRTdGF0cz4oJ25lcGhyb25fZ2F0ZWtlZXBlcl9zdGF0cycsIHsgaGlnaFNjb3JlOiAwIH0pXG4gICAgLnRoZW4oKHNhdmVkKSA9PiB7XG4gICAgICBpZiAoc2F2ZWQgJiYgdHlwZW9mIHNhdmVkLmhpZ2hTY29yZSA9PT0gJ251bWJlcicgJiYgc2F2ZWQuaGlnaFNjb3JlID4gc2ltLmhpZ2hTY29yZSkge1xuICAgICAgICBzaW0uaGlnaFNjb3JlID0gc2F2ZWQuaGlnaFNjb3JlO1xuICAgICAgfVxuICAgIH0pXG4gICAgLmNhdGNoKCgpID0+IHtcbiAgICAgIC8vIGlnbm9yZSBzdG9yYWdlIGVycm9yc1xuICAgIH0pO1xuXG4gIGxldCBzY2VuZVJlZjogR2FtZVNjZW5lIHwgbnVsbCA9IG51bGw7XG4gIGxldCBodWQhOiBIdWRDb250cm9sbGVyO1xuXG4gIGNvbnN0IHBlcnNpc3RIaWdoU2NvcmUgPSAoKTogdm9pZCA9PiB7XG4gICAgY29uc3QgYmVzdCA9IE1hdGgubWF4KHNpbS5oaWdoU2NvcmUsIE1hdGguZmxvb3Ioc2ltLnNjb3JlKSk7XG4gICAgc2ltLmhpZ2hTY29yZSA9IGJlc3Q7XG4gICAgdm9pZCBzYXZlU3RhdGU8U2F2ZWRTdGF0cz4oJ25lcGhyb25fZ2F0ZWtlZXBlcl9zdGF0cycsIHsgaGlnaFNjb3JlOiBiZXN0IH0pO1xuICB9O1xuXG4gIGNvbnN0IGhhbmRsZVNpbUV2ZW50cyA9ICgpOiB2b2lkID0+IHtcbiAgICBjb25zdCBldmVudHMgPSBzaW0uZHJhaW5FdmVudHMoKTtcbiAgICBmb3IgKGNvbnN0IGV2IG9mIGV2ZW50cykge1xuICAgICAgc3dpdGNoIChldi50eXBlKSB7XG4gICAgICAgIGNhc2UgJ2dhdGVfY2hhbmdlJzpcbiAgICAgICAgICBpZiAoZXYubGV2ZWwgIT09IHVuZGVmaW5lZCkgYXVkaW8ucGxheUdhdGVUb2dnbGUoZXYubGV2ZWwpO1xuICAgICAgICAgIGJyZWFrO1xuICAgICAgICBjYXNlICdyZWFic29yYic6XG4gICAgICAgICAgYXVkaW8ucGxheVJlYWJzb3JiVGljayhldi5zb2x1dGUgPT09ICdnbHVjb3NlJyA/IDEgOiBldi5zb2x1dGUgPT09ICdzYWx0JyA/IDIgOiAwKTtcbiAgICAgICAgICBicmVhaztcbiAgICAgICAgY2FzZSAnZmx1c2gnOlxuICAgICAgICAgIGF1ZGlvLnBsYXlGbHVzaFdob29zaCgpO1xuICAgICAgICAgIGJyZWFrO1xuICAgICAgICBjYXNlICdieXBhc3MnOlxuICAgICAgICAgIGF1ZGlvLnBsYXlCeXBhc3NBbGFybSgpO1xuICAgICAgICAgIHNjZW5lUmVmPy50cmlnZ2VyQnlwYXNzQ2FtZXJhU2hha2UoKTtcbiAgICAgICAgICBicmVhaztcbiAgICAgICAgY2FzZSAnc3RhdGVfY2hhbmdlJzpcbiAgICAgICAgICBhdWRpby5wbGF5U3RhdGVDaGFuZ2UoKTtcbiAgICAgICAgICBicmVhaztcbiAgICAgICAgY2FzZSAnd2FybmluZyc6XG4gICAgICAgICAgYXVkaW8ucGxheVdhcm5pbmdQaW5nKCk7XG4gICAgICAgICAgYnJlYWs7XG4gICAgICAgIGNhc2UgJ2dhbWVvdmVyJzpcbiAgICAgICAgICBhdWRpby5wbGF5R2FtZU92ZXIoKTtcbiAgICAgICAgICBwZXJzaXN0SGlnaFNjb3JlKCk7XG4gICAgICAgICAgYnJlYWs7XG4gICAgICAgIGRlZmF1bHQ6XG4gICAgICAgICAgYnJlYWs7XG4gICAgICB9XG4gICAgfVxuICAgIGF1ZGlvLnVwZGF0ZVByZXNzdXJlSHVtKFxuICAgICAgc2ltLnNjcmVlbiA9PT0gJ3BsYXlpbmcnICYmICFzaW0ucGF1c2VkLFxuICAgICAgc2ltLmZpbHRyYXRpb25QcmVzc3VyZSxcbiAgICAgIHNpbS50dWJ1bGFyUHJlc3N1cmVcbiAgICApO1xuICB9O1xuXG4gIGNvbnN0IHN5bmNBbGwgPSAoKTogdm9pZCA9PiB7XG4gICAgY29uc3QgdGVsZW1ldHJ5ID0gc2ltLmdldFRlbGVtZXRyeSgpO1xuICAgIGh1ZC5zeW5jKHRlbGVtZXRyeSk7XG4gICAgaWYgKHdpbmRvdy5nYW1lKSB7XG4gICAgICB3aW5kb3cuZ2FtZS5zdGF0ZS5zY3JlZW4gPSB0ZWxlbWV0cnkuc2NyZWVuO1xuICAgICAgd2luZG93LmdhbWUuc3RhdGUuc2NvcmUgPSB0ZWxlbWV0cnkuc2NvcmU7XG4gICAgICB3aW5kb3cuZ2FtZS5zdGF0ZS5saXZlcyA9IE1hdGguY2VpbCh0ZWxlbWV0cnkuaW50ZWdyaXR5IC8gMzQpO1xuICAgICAgd2luZG93LmdhbWUuc3RhdGUucGxheWVyLmZpbHRyYXRpb25QcmVzc3VyZSA9IHRlbGVtZXRyeS5maWx0cmF0aW9uUHJlc3N1cmU7XG4gICAgICB3aW5kb3cuZ2FtZS5zdGF0ZS5wbGF5ZXIuZ2F0ZXMgPSB7IC4uLnRlbGVtZXRyeS5nYXRlcyB9O1xuICAgICAgd2luZG93LmdhbWUuc3RhdGUucGxheWVyLmZsdXNoUmVhZHkgPSB0ZWxlbWV0cnkuZmx1c2hDb29sZG93biA8PSAwO1xuICAgICAgd2luZG93LmdhbWUuc3RhdGUudGVsZW1ldHJ5ID0gdGVsZW1ldHJ5O1xuICAgIH1cbiAgfTtcblxuICBjb25zdCBzdGFydFNoaWZ0ID0gKCk6IHZvaWQgPT4ge1xuICAgIGF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgc2ltLnN0YXJ0KCk7XG4gICAgc3luY0FsbCgpO1xuICB9O1xuXG4gIGNvbnN0IHJlc3RhcnRTaGlmdCA9ICgpOiB2b2lkID0+IHtcbiAgICBhdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgIHNpbS5zdGFydCgpO1xuICAgIHN5bmNBbGwoKTtcbiAgfTtcblxuICBodWQgPSBuZXcgSHVkQ29udHJvbGxlcih7XG4gICAgb25TdGFydDogc3RhcnRTaGlmdCxcbiAgICBvblJlc3RhcnQ6IHJlc3RhcnRTaGlmdCxcbiAgICBvblByZXNzdXJlQ2hhbmdlOiAodmFsOiBudW1iZXIpID0+IHtcbiAgICAgIGF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICBzaW0uc2V0UHJlc3N1cmUodmFsKTtcbiAgICAgIHN5bmNBbGwoKTtcbiAgICB9LFxuICAgIG9uR2F0ZVNldDogKGdhdGU6IEdhdGVJZCwgbGV2ZWw6IEdhdGVMZXZlbCkgPT4ge1xuICAgICAgYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIHNpbS5zZXRHYXRlKGdhdGUsIGxldmVsKTtcbiAgICAgIGhhbmRsZVNpbUV2ZW50cygpO1xuICAgICAgc3luY0FsbCgpO1xuICAgIH0sXG4gICAgb25HYXRlQ3ljbGU6IChnYXRlOiBHYXRlSWQpID0+IHtcbiAgICAgIGF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICBzaW0uY3ljbGVHYXRlKGdhdGUpO1xuICAgICAgaGFuZGxlU2ltRXZlbnRzKCk7XG4gICAgICBzeW5jQWxsKCk7XG4gICAgfSxcbiAgICBvbkZsdXNoOiAoKSA9PiB7XG4gICAgICBhdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgaWYgKHNpbS50cmlnZ2VyRmx1c2goKSkge1xuICAgICAgICBoYW5kbGVTaW1FdmVudHMoKTtcbiAgICAgICAgc3luY0FsbCgpO1xuICAgICAgfVxuICAgIH0sXG4gICAgb25Ub2dnbGVNdXRlOiAoKSA9PiB7XG4gICAgICBjb25zdCBtdXRlZCA9IGF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgICAgIGh1ZC5zZXRNdXRlZFZpc3VhbChtdXRlZCk7XG4gICAgfSxcbiAgfSk7XG4gIGh1ZC5zZXRNdXRlZFZpc3VhbChhdWRpby5pc011dGVkKCkpO1xuXG4gIGNvbnN0IGdhbWVTY2VuZSA9IG5ldyBHYW1lU2NlbmUoKTtcbiAgZ2FtZVNjZW5lLmJpbmRFeHRlcm5hbChzaW0sIHtcbiAgICBvblNpbUV2ZW50czogaGFuZGxlU2ltRXZlbnRzLFxuICAgIG9uSHVkU3luYzogc3luY0FsbCxcbiAgICBvbkdhdGVDbGlja2VkOiAoZ2F0ZTogR2F0ZUlkKSA9PiB7XG4gICAgICBhdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgc2ltLmN5Y2xlR2F0ZShnYXRlKTtcbiAgICAgIGhhbmRsZVNpbUV2ZW50cygpO1xuICAgICAgc3luY0FsbCgpO1xuICAgIH0sXG4gIH0pO1xuICBzY2VuZVJlZiA9IGdhbWVTY2VuZTtcblxuICBjb25zdCBnYW1lID0gbmV3IFBoYXNlci5HYW1lKHtcbiAgICB0eXBlOiBQaGFzZXIuQVVUTyxcbiAgICBwYXJlbnQ6ICdnYW1lLWNvbnRhaW5lcicsXG4gICAgYmFja2dyb3VuZENvbG9yOiAnIzA2MTAxYScsXG4gICAgc2NhbGU6IHtcbiAgICAgIG1vZGU6IFBoYXNlci5TY2FsZS5SRVNJWkUsXG4gICAgICB3aWR0aDogd2luZG93LmlubmVyV2lkdGgsXG4gICAgICBoZWlnaHQ6IHdpbmRvdy5pbm5lckhlaWdodCxcbiAgICB9LFxuICAgIHJlbmRlcjoge1xuICAgICAgYW50aWFsaWFzOiB0cnVlLFxuICAgICAgbWlwbWFwRmlsdGVyOiAnTElORUFSX01JUE1BUF9MSU5FQVInLFxuICAgIH0sXG4gICAgc2NlbmU6IFtnYW1lU2NlbmVdLFxuICB9KTtcblxuICAvLyBIYW5kbGUgV2ViR0wgY29udGV4dCBsb3NzIGdyYWNlZnVsbHlcbiAgZ2FtZS5ldmVudHMub25jZSgncmVhZHknLCAoKSA9PiB7XG4gICAgY29uc3QgY2FudmFzID0gZ2FtZS5jYW52YXM7XG4gICAgaWYgKGNhbnZhcykge1xuICAgICAgY2FudmFzLmFkZEV2ZW50TGlzdGVuZXIoJ3dlYmdsY29udGV4dGxvc3QnLCAoZSkgPT4ge1xuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIHNpbS5wYXVzZWQgPSB0cnVlO1xuICAgICAgfSk7XG4gICAgICBjYW52YXMuYWRkRXZlbnRMaXN0ZW5lcignd2ViZ2xjb250ZXh0cmVzdG9yZWQnLCAoKSA9PiB7XG4gICAgICAgIHNpbS5wYXVzZWQgPSBmYWxzZTtcbiAgICAgIH0pO1xuICAgIH1cbiAgfSk7XG5cbiAgLy8gS2V5Ym9hcmQgY29udHJvbHNcbiAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCAoZTogS2V5Ym9hcmRFdmVudCkgPT4ge1xuICAgIGlmIChlLnJlcGVhdCAmJiAoZS5jb2RlID09PSAnRGlnaXQxJyB8fCBlLmNvZGUgPT09ICdEaWdpdDInIHx8IGUuY29kZSA9PT0gJ0RpZ2l0MycgfHwgZS5jb2RlID09PSAnU3BhY2UnKSkge1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGlmIChzaW0uc2NyZWVuID09PSAndGl0bGUnICYmIChlLmNvZGUgPT09ICdFbnRlcicgfHwgZS5jb2RlID09PSAnU3BhY2UnKSkge1xuICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgc3RhcnRTaGlmdCgpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBpZiAoc2ltLnNjcmVlbiA9PT0gJ2dhbWVvdmVyJyAmJiAoZS5jb2RlID09PSAnRW50ZXInIHx8IGUuY29kZSA9PT0gJ1NwYWNlJyB8fCBlLmNvZGUgPT09ICdLZXlSJykpIHtcbiAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgIHJlc3RhcnRTaGlmdCgpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBpZiAoc2ltLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG5cbiAgICBzd2l0Y2ggKGUuY29kZSkge1xuICAgICAgY2FzZSAnQXJyb3dVcCc6XG4gICAgICBjYXNlICdLZXlXJzpcbiAgICAgIGNhc2UgJ0tleVEnOlxuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIGF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICAgIHNpbS5udWRnZVByZXNzdXJlKDAuMDYpO1xuICAgICAgICBzeW5jQWxsKCk7XG4gICAgICAgIGJyZWFrO1xuICAgICAgY2FzZSAnQXJyb3dEb3duJzpcbiAgICAgIGNhc2UgJ0tleVMnOlxuICAgICAgY2FzZSAnS2V5QSc6XG4gICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgICAgc2ltLm51ZGdlUHJlc3N1cmUoLTAuMDYpO1xuICAgICAgICBzeW5jQWxsKCk7XG4gICAgICAgIGJyZWFrO1xuICAgICAgY2FzZSAnRGlnaXQxJzpcbiAgICAgICAgYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgICAgc2ltLmN5Y2xlR2F0ZSgnZ2x1Y29zZScpO1xuICAgICAgICBoYW5kbGVTaW1FdmVudHMoKTtcbiAgICAgICAgc3luY0FsbCgpO1xuICAgICAgICBicmVhaztcbiAgICAgIGNhc2UgJ0RpZ2l0Mic6XG4gICAgICAgIGF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICAgIHNpbS5jeWNsZUdhdGUoJ3dhdGVyJyk7XG4gICAgICAgIGhhbmRsZVNpbUV2ZW50cygpO1xuICAgICAgICBzeW5jQWxsKCk7XG4gICAgICAgIGJyZWFrO1xuICAgICAgY2FzZSAnRGlnaXQzJzpcbiAgICAgICAgYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgICAgc2ltLmN5Y2xlR2F0ZSgnc2FsdCcpO1xuICAgICAgICBoYW5kbGVTaW1FdmVudHMoKTtcbiAgICAgICAgc3luY0FsbCgpO1xuICAgICAgICBicmVhaztcbiAgICAgIGNhc2UgJ1NwYWNlJzpcbiAgICAgIGNhc2UgJ0tleUYnOlxuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIGF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICAgIGlmIChzaW0udHJpZ2dlckZsdXNoKCkpIHtcbiAgICAgICAgICBoYW5kbGVTaW1FdmVudHMoKTtcbiAgICAgICAgICBzeW5jQWxsKCk7XG4gICAgICAgIH1cbiAgICAgICAgYnJlYWs7XG4gICAgICBjYXNlICdLZXlNJzoge1xuICAgICAgICBjb25zdCBtdXRlZCA9IGF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgICAgICAgaHVkLnNldE11dGVkVmlzdWFsKG11dGVkKTtcbiAgICAgICAgYnJlYWs7XG4gICAgICB9XG4gICAgICBkZWZhdWx0OlxuICAgICAgICBicmVhaztcbiAgICB9XG4gIH0pO1xuXG4gIC8vIEhhcmR3YXJlIEdhbWVwYWQgc3VwcG9ydCAocG9sbGluZyBvbiByQUYpXG4gIGNvbnN0IHByZXZQYWRCdXR0b25zOiBib29sZWFuW10gPSBbXTtcbiAgY29uc3QgcG9sbEdhbWVwYWQgPSAoKTogdm9pZCA9PiB7XG4gICAgY29uc3QgcGFkcyA9IG5hdmlnYXRvci5nZXRHYW1lcGFkcyA/IG5hdmlnYXRvci5nZXRHYW1lcGFkcygpIDogW107XG4gICAgY29uc3QgcGFkID0gcGFkcz8uWzBdO1xuICAgIGlmIChwYWQpIHtcbiAgICAgIGNvbnN0IHByZXNzZWQgPSAoaWR4OiBudW1iZXIpOiBib29sZWFuID0+IEJvb2xlYW4ocGFkLmJ1dHRvbnNbaWR4XT8ucHJlc3NlZCk7XG4gICAgICBjb25zdCBqdXN0UHJlc3NlZCA9IChpZHg6IG51bWJlcik6IGJvb2xlYW4gPT4gcHJlc3NlZChpZHgpICYmICFwcmV2UGFkQnV0dG9uc1tpZHhdO1xuXG4gICAgICBpZiAoc2ltLnNjcmVlbiA9PT0gJ3RpdGxlJyAmJiAoanVzdFByZXNzZWQoMCkgfHwganVzdFByZXNzZWQoOSkpKSB7XG4gICAgICAgIHN0YXJ0U2hpZnQoKTtcbiAgICAgIH0gZWxzZSBpZiAoc2ltLnNjcmVlbiA9PT0gJ2dhbWVvdmVyJyAmJiAoanVzdFByZXNzZWQoMCkgfHwganVzdFByZXNzZWQoOSkpKSB7XG4gICAgICAgIHJlc3RhcnRTaGlmdCgpO1xuICAgICAgfSBlbHNlIGlmIChzaW0uc2NyZWVuID09PSAncGxheWluZycpIHtcbiAgICAgICAgY29uc3QgYXhpc1kgPSBwYWQuYXhlc1sxXSA/PyAwO1xuICAgICAgICBpZiAoTWF0aC5hYnMoYXhpc1kpID4gMC4yNSkge1xuICAgICAgICAgIHNpbS5udWRnZVByZXNzdXJlKC1heGlzWSAqIDAuMDE1KTtcbiAgICAgICAgfVxuICAgICAgICBpZiAocHJlc3NlZCgxMikpIHNpbS5udWRnZVByZXNzdXJlKDAuMDE0KTsgLy8gRC1wYWQgdXBcbiAgICAgICAgaWYgKHByZXNzZWQoMTMpKSBzaW0ubnVkZ2VQcmVzc3VyZSgtMC4wMTQpOyAvLyBELXBhZCBkb3duXG4gICAgICAgIGlmIChqdXN0UHJlc3NlZCgwKSkge1xuICAgICAgICAgIHNpbS5jeWNsZUdhdGUoJ2dsdWNvc2UnKTtcbiAgICAgICAgICBoYW5kbGVTaW1FdmVudHMoKTtcbiAgICAgICAgfVxuICAgICAgICBpZiAoanVzdFByZXNzZWQoMSkpIHtcbiAgICAgICAgICBzaW0uY3ljbGVHYXRlKCd3YXRlcicpO1xuICAgICAgICAgIGhhbmRsZVNpbUV2ZW50cygpO1xuICAgICAgICB9XG4gICAgICAgIGlmIChqdXN0UHJlc3NlZCgyKSkge1xuICAgICAgICAgIHNpbS5jeWNsZUdhdGUoJ3NhbHQnKTtcbiAgICAgICAgICBoYW5kbGVTaW1FdmVudHMoKTtcbiAgICAgICAgfVxuICAgICAgICBpZiAoanVzdFByZXNzZWQoMykgfHwganVzdFByZXNzZWQoNSkpIHtcbiAgICAgICAgICBpZiAoc2ltLnRyaWdnZXJGbHVzaCgpKSBoYW5kbGVTaW1FdmVudHMoKTtcbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICBmb3IgKGxldCBpID0gMDsgaSA8IHBhZC5idXR0b25zLmxlbmd0aDsgaSsrKSB7XG4gICAgICAgIHByZXZQYWRCdXR0b25zW2ldID0gQm9vbGVhbihwYWQuYnV0dG9uc1tpXT8ucHJlc3NlZCk7XG4gICAgICB9XG4gICAgfVxuICAgIHJlcXVlc3RBbmltYXRpb25GcmFtZShwb2xsR2FtZXBhZCk7XG4gIH07XG4gIHJlcXVlc3RBbmltYXRpb25GcmFtZShwb2xsR2FtZXBhZCk7XG5cbiAgLy8gUmVnaXN0ZXIgZGV0ZXJtaW5pc3RpYyB3aW5kb3cuZ2FtZSBoYW5kbGUgZm9yIHBsYXl0ZXN0aW5nICYgZGVidWdnaW5nXG4gIGNvbnN0IGluaXRpYWxUZWwgPSBzaW0uZ2V0VGVsZW1ldHJ5KCk7XG4gIGNvbnN0IGhhbmRsZTogR2FtZUhhbmRsZSA9IHtcbiAgICBzdGF0ZToge1xuICAgICAgc2NyZWVuOiBpbml0aWFsVGVsLnNjcmVlbixcbiAgICAgIHNjb3JlOiBpbml0aWFsVGVsLnNjb3JlLFxuICAgICAgbGl2ZXM6IDMsXG4gICAgICBwbGF5ZXI6IHtcbiAgICAgICAgZmlsdHJhdGlvblByZXNzdXJlOiBpbml0aWFsVGVsLmZpbHRyYXRpb25QcmVzc3VyZSxcbiAgICAgICAgZ2F0ZXM6IHsgLi4uaW5pdGlhbFRlbC5nYXRlcyB9LFxuICAgICAgICBmbHVzaFJlYWR5OiB0cnVlLFxuICAgICAgfSxcbiAgICAgIHRlbGVtZXRyeTogaW5pdGlhbFRlbCxcbiAgICB9LFxuICAgIHNpbShzZWNvbmRzOiBudW1iZXIpOiB2b2lkIHtcbiAgICAgIGNvbnN0IHN0ZXBzID0gTWF0aC5tYXgoMSwgTWF0aC5yb3VuZChzZWNvbmRzICogNjApKTtcbiAgICAgIGNvbnN0IGR0ID0gc2Vjb25kcyAvIHN0ZXBzO1xuICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBzdGVwczsgaSsrKSB7XG4gICAgICAgIHNpbS5zdGVwKGR0KTtcbiAgICAgIH1cbiAgICAgIGhhbmRsZVNpbUV2ZW50cygpO1xuICAgICAgc3luY0FsbCgpO1xuICAgIH0sXG4gICAgcGF1c2UoKTogdm9pZCB7XG4gICAgICBzaW0ucGF1c2VkID0gdHJ1ZTtcbiAgICB9LFxuICAgIHJlc3VtZSgpOiB2b2lkIHtcbiAgICAgIHNpbS5wYXVzZWQgPSBmYWxzZTtcbiAgICB9LFxuICAgIHN0YXJ0OiBzdGFydFNoaWZ0LFxuICAgIHJlc3RhcnQ6IHJlc3RhcnRTaGlmdCxcbiAgICBzZXRQcmVzc3VyZSh2YWw6IG51bWJlcik6IHZvaWQge1xuICAgICAgc2ltLnNldFByZXNzdXJlKHZhbCk7XG4gICAgICBzeW5jQWxsKCk7XG4gICAgfSxcbiAgICBzZXRHYXRlKGdhdGU6IEdhdGVJZCwgbGV2ZWw6IEdhdGVMZXZlbCk6IHZvaWQge1xuICAgICAgc2ltLnNldEdhdGUoZ2F0ZSwgbGV2ZWwpO1xuICAgICAgaGFuZGxlU2ltRXZlbnRzKCk7XG4gICAgICBzeW5jQWxsKCk7XG4gICAgfSxcbiAgICBjeWNsZUdhdGUoZ2F0ZTogR2F0ZUlkKTogdm9pZCB7XG4gICAgICBzaW0uY3ljbGVHYXRlKGdhdGUpO1xuICAgICAgaGFuZGxlU2ltRXZlbnRzKCk7XG4gICAgICBzeW5jQWxsKCk7XG4gICAgfSxcbiAgICB0cmlnZ2VyRmx1c2goKTogYm9vbGVhbiB7XG4gICAgICBjb25zdCBvayA9IHNpbS50cmlnZ2VyRmx1c2goKTtcbiAgICAgIGlmIChvaykge1xuICAgICAgICBoYW5kbGVTaW1FdmVudHMoKTtcbiAgICAgICAgc3luY0FsbCgpO1xuICAgICAgfVxuICAgICAgcmV0dXJuIG9rO1xuICAgIH0sXG4gIH07XG5cbiAgd2luZG93LmdhbWUgPSBoYW5kbGU7XG4gIHN5bmNBbGwoKTtcbn1cblxudm9pZCBib290KCk7XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IFBsYXRmb3JtIHN0b3JhZ2UsIGF1dG8tc2F2ZSwgYW5kIHRvdWNoLWdhbWVwYWQgaGVscGVycyBmb3JcbiAqIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIFdyYXBzIGB3aW5kb3cucGlsbG93Zm9ydD8uc3RvcmFnZWAgKHdpdGggYSBzYWZlIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrIGZvclxuICogbG9jYWwgcGxheXRlc3RzIGFuZCBzdGFuZGFsb25lIHByZXZpZXdzKSBhbmQgYHdpbmRvdy5waWxsb3dmb3J0Py5nYW1lcGFkYFxuICogc28gZ2FtZXMgZG8gbm90IG5lZWQgdG8gcmUtaW1wbGVtZW50IHBlcnNpc3RlbmNlIHBsdW1iaW5nIG9yIHJlYWQgU0RLIGAuZC50c2BcbiAqIGZpbGVzIG9uIGV2ZXJ5IGJ1aWxkLlxuICovXG5cbi8qKiBBIHRvdWNoLWdhbWVwYWQgYnV0dG9uIHNwZWMgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCB0eXBlIEdhbWVwYWRCdXR0b24gPSB0cnVlIHwgc3RyaW5nIHwge2xhYmVsOiBzdHJpbmc7IGtleTogc3RyaW5nfTtcblxuLyoqIFRvdWNoLWdhbWVwYWQgY29udHJvbCBsYXlvdXQgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgR2FtZXBhZENvbnRyb2xzIHtcbiAgZHBhZD86IHRydWUgfCAnYXJyb3dzJyB8ICd3YXNkJztcbiAgYT86IEdhbWVwYWRCdXR0b247XG4gIGI/OiBHYW1lcGFkQnV0dG9uO1xuICB4PzogR2FtZXBhZEJ1dHRvbjtcbiAgeT86IEdhbWVwYWRCdXR0b247XG4gIGxvb2s/OiAoZHg6IG51bWJlciwgZHk6IG51bWJlcikgPT4gdm9pZDtcbiAgem9vbT86IHRydWU7XG59XG5cbi8qKiBPcHRpb25zIGZvciByZWdpc3RlckF1dG9TYXZlKCksIG1hdGNoaW5nIGBwaWxsb3dmb3J0L3N0b3JhZ2UuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1dG9TYXZlT3B0aW9ucyB7XG4gIC8qKiBQZXJpb2RpYyBzYXZlIGludGVydmFsIGluIG1zIChkZWZhdWx0IDEwMDAwLCBtaW4gMTAwMDsgMCBkaXNhYmxlcykuICovXG4gIGludGVydmFsTXM/OiBudW1iZXI7XG4gIC8qKiBXaGVuIHNldCwgcGVyc2lzdHMgdGhlIGNhbGxiYWNrJ3MgcmV0dXJuIHZhbHVlIHVuZGVyIHRoaXMgc2luZ2xlIGtleS4gKi9cbiAga2V5Pzogc3RyaW5nO1xufVxuXG4vKiogQ2FsbGJhY2sgcGFzc2VkIHRvIHJlZ2lzdGVyQXV0b1NhdmUoKS4gKi9cbmV4cG9ydCB0eXBlIEF1dG9TYXZlQ2FsbGJhY2sgPSAoXG4gIHJlYXNvbjogc3RyaW5nLFxuKSA9PlxuICB8IFJlY29yZDxzdHJpbmcsIHVua25vd24+XG4gIHwgdW5rbm93blxuICB8IHZvaWRcbiAgfCBQcm9taXNlPFJlY29yZDxzdHJpbmcsIHVua25vd24+IHwgdW5rbm93biB8IHZvaWQ+O1xuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydFN0b3JhZ2Uge1xuICBnZXQ8VCA9IHVua25vd24+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU/OiBUKTogUHJvbWlzZTxUIHwgbnVsbD47XG4gIHNldDxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+O1xuICBkZWxldGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+O1xuICBvbkF1dG9TYXZlKGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLCBvcHRpb25zPzogQXV0b1NhdmVPcHRpb25zKTogKCkgPT4gdm9pZDtcbn1cblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRHbG9iYWwge1xuICBzdG9yYWdlPzogUGlsbG93Zm9ydFN0b3JhZ2U7XG4gIGdhbWVwYWQ/OiB7XG4gICAgc2V0Q29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkO1xuICB9O1xufVxuXG4vKipcbiAqIE1heCB0aW1lIChtcykgdG8gd2FpdCBmb3IgdGhlIHBhcmVudC1mcmFtZSBzdG9yYWdlIGJyaWRnZSBiZWZvcmUgZmFsbGluZyBiYWNrXG4gKiB0byBgbG9jYWxTdG9yYWdlYC4gUHJldmVudHMgMTVzIGZyZWV6ZXMgd2hlbiBhIGdhbWUgaXMgZW1iZWRkZWQgaW4gYW4gaWZyYW1lXG4gKiB3aXRob3V0IFBpbGxvd2ZvcnQncyBzdG9yYWdlIGhvc3QgKGUuZy4gWmlwbGluZSBTeFMgb3IgQ3Jvd2RQaXgpLlxuICovXG5jb25zdCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyA9IDIwMDA7XG5cbi8qKiBTdG9yYWdlIGluc3RhbmNlcyB0aGF0IHRpbWVkIG91dCB3aXRoIG5vIGhvc3QgcmVzcG9uZGVyIChjaXJjdWl0IGJyZWFrZXIpLiAqL1xuY29uc3QgdGltZWRPdXRTdG9yYWdlcyA9IG5ldyBXZWFrU2V0PFBpbGxvd2ZvcnRTdG9yYWdlPigpO1xuXG5mdW5jdGlvbiBnZXRQaWxsb3dmb3J0KCk6IFBpbGxvd2ZvcnRHbG9iYWwgfCB1bmRlZmluZWQge1xuICByZXR1cm4gKGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfSkucGlsbG93Zm9ydDtcbn1cblxuZnVuY3Rpb24gY2FsbEhvc3RTdG9yYWdlPFQ+KFxuICBzdG9yYWdlOiBQaWxsb3dmb3J0U3RvcmFnZSxcbiAgZm46ICgpID0+IFByb21pc2U8VD4sXG4pOiBQcm9taXNlPFQ+IHtcbiAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIFByb21pc2UucmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgfVxuICByZXR1cm4gbmV3IFByb21pc2U8VD4oKHJlc29sdmUsIHJlamVjdCkgPT4ge1xuICAgIGxldCBzZXR0bGVkID0gZmFsc2U7XG4gICAgY29uc3QgdGltZXIgPSBzZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgIGlmIChzZXR0bGVkKSByZXR1cm47XG4gICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgIHRpbWVkT3V0U3RvcmFnZXMuYWRkKHN0b3JhZ2UpO1xuICAgICAgY29uc29sZS53YXJuKFxuICAgICAgICAnW3dlYi1raXRdIGhvc3Qgc3RvcmFnZSB0aW1lZCBvdXQ7IGZhbGxpbmcgYmFjayB0byBsb2NhbFN0b3JhZ2UgZm9yIHRoaXMgc2Vzc2lvbi4nLFxuICAgICAgKTtcbiAgICAgIHJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gICAgfSwgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMpO1xuXG4gICAgUHJvbWlzZS5yZXNvbHZlKClcbiAgICAgIC50aGVuKGZuKVxuICAgICAgLnRoZW4oXG4gICAgICAgICh2YWx1ZSkgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlc29sdmUodmFsdWUpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICAgKGVycikgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlamVjdChlcnIpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICk7XG4gIH0pO1xufVxuXG5mdW5jdGlvbiByZWFkTG9jYWxTdG9yYWdlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBUIHtcbiAgdHJ5IHtcbiAgICBjb25zdCByYXcgPSBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uZ2V0SXRlbShrZXkpO1xuICAgIGlmIChyYXcgPT09IG51bGwgfHwgcmF3ID09PSB1bmRlZmluZWQpIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gICAgcmV0dXJuIEpTT04ucGFyc2UocmF3KSBhcyBUO1xuICB9IGNhdGNoIHtcbiAgICByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICB9XG59XG5cbmZ1bmN0aW9uIHdyaXRlTG9jYWxTdG9yYWdlKGtleTogc3RyaW5nLCB2YWx1ZTogdW5rbm93bik6IHZvaWQge1xuICB0cnkge1xuICAgIGlmICh2YWx1ZSA9PT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCBzZXJpYWxpemVkID0gSlNPTi5zdHJpbmdpZnkodmFsdWUpO1xuICAgIGlmIChzZXJpYWxpemVkICE9PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5zZXRJdGVtKGtleSwgc2VyaWFsaXplZCk7XG4gICAgfVxuICB9IGNhdGNoIHtcbiAgICAvLyBPcGFxdWUgYmxvYjogaWZyYW1lcyBhbmQgcXVvdGEgZXJyb3JzIHRocm93OyBpZ25vcmUgc2FmZWx5LlxuICB9XG59XG5cbi8qKlxuICogUmVhZHMgcGVyc2lzdGVkIEpTT04gZm9yIGBrZXlgLCBmYWxsaW5nIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAgYW5kIHRoZW5cbiAqIGBkZWZhdWx0VmFsdWVgIHdoZW4gbWlzc2luZyBvciB1bnJlYWRhYmxlLlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gbG9hZFN0YXRlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmdldCkge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCB2YWx1ZSA9IGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PlxuICAgICAgICBzdG9yYWdlLmdldDxUPihrZXksIGRlZmF1bHRWYWx1ZSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHZhbHVlID09PSBudWxsIHx8IHZhbHVlID09PSB1bmRlZmluZWQgPyBkZWZhdWx0VmFsdWUgOiB2YWx1ZTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHJldHVybiByZWFkTG9jYWxTdG9yYWdlKGtleSwgZGVmYXVsdFZhbHVlKTtcbn1cblxuLyoqXG4gKiBQZXJzaXN0cyBKU09OLXNlcmlhbGl6YWJsZSBgdmFsdWVgIHVuZGVyIGBrZXlgIHZpYSBwbGF0Zm9ybSBzdG9yYWdlLCBmYWxsaW5nXG4gKiBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgLiBOZXZlciB0aHJvd3Mgb24gc3RvcmFnZSB1bmF2YWlsYWJpbGl0eS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHNhdmVTdGF0ZTxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LnNldCkge1xuICAgIHRyeSB7XG4gICAgICByZXR1cm4gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2Uuc2V0KGtleSwgdmFsdWUpKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHdyaXRlTG9jYWxTdG9yYWdlKGtleSwgdmFsdWUpO1xuICByZXR1cm4gdmFsdWU7XG59XG5cbi8qKiBEZWxldGVzIGBrZXlgIGZyb20gcGxhdGZvcm0gc3RvcmFnZSAob3IgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2spLiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGRlbGV0ZVN0YXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5kZWxldGUpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2UuZGVsZXRlKGtleSkpO1xuICAgICAgcmV0dXJuO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgdHJ5IHtcbiAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaW4gb3BhcXVlIGlmcmFtZXMuXG4gIH1cbn1cblxuZnVuY3Rpb24gbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogdm9pZCB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICB3cml0ZUxvY2FsU3RvcmFnZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgZm9yIChjb25zdCBbaywgdl0gb2YgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPikpIHtcbiAgICAgIGlmICh2ICE9PSB1bmRlZmluZWQpIHdyaXRlTG9jYWxTdG9yYWdlKGssIHYpO1xuICAgIH1cbiAgfVxufVxuXG5hc3luYyBmdW5jdGlvbiBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IFByb21pc2U8dm9pZD4ge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgYXdhaXQgc2F2ZVN0YXRlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pXG4gICAgICAgIC5maWx0ZXIoKFssIHZdKSA9PiB2ICE9PSB1bmRlZmluZWQpXG4gICAgICAgIC5tYXAoKFtrLCB2XSkgPT4gc2F2ZVN0YXRlKGssIHYpKSxcbiAgICApO1xuICB9XG59XG5cbi8qKlxuICogUmVnaXN0ZXJzIGFuIGF1dG8tc2F2ZSBjYWxsYmFjayB1c2luZyBgcGlsbG93Zm9ydC5zdG9yYWdlLm9uQXV0b1NhdmVgIHdoZW5cbiAqIGF2YWlsYWJsZSwgb3IgZmFsbHMgYmFjayB0byBgdmlzaWJpbGl0eWNoYW5nZWAsIGBwYWdlaGlkZWAsIGFuZCBhIHBlcmlvZGljXG4gKiB0aW1lciB3cml0aW5nIHRocm91Z2ggYHNhdmVTdGF0ZWAuIFJldHVybnMgYHVuc3Vic2NyaWJlKClgLlxuICovXG5leHBvcnQgZnVuY3Rpb24gcmVnaXN0ZXJBdXRvU2F2ZShcbiAgY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyA9IHt9LFxuKTogKCkgPT4gdm9pZCB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5vbkF1dG9TYXZlICYmICF0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBzdG9yYWdlLm9uQXV0b1NhdmUoYXN5bmMgKHJlYXNvbikgPT4ge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgICAgICByZXR1cm4gdW5kZWZpbmVkO1xuICAgICAgfVxuICAgICAgLy8gTWlycm9yIHRvIGxvY2FsU3RvcmFnZSAoY2F1Z2h0IG5vLW9wIGluIHJlYWwgUGlsbG93Zm9ydCBnYW1lIGlmcmFtZXMpXG4gICAgICAvLyBzbyBob3N0bGVzcyBpZnJhbWVzIHN0aWxsIHBlcnNpc3QgaWYgbm8gZWFybGllciByZWFkIHRpbWVkIG91dCwgd2hpbGVcbiAgICAgIC8vIHJldHVybmluZyBgZGF0YWAgcHJlc2VydmVzIHN0b3JhZ2UuanMncyBzZXRCYXRjaCArIGZsdXNoSW1tZWRpYXRlLlxuICAgICAgbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShkYXRhLCBvcHRpb25zKTtcbiAgICAgIHJldHVybiBkYXRhO1xuICAgIH0sIG9wdGlvbnMpO1xuICB9XG5cbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGNvbnN0IHJ1biA9IGFzeW5jIChyZWFzb246IHN0cmluZykgPT4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIHRyeSB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICB9IGNhdGNoIChlcnJvcikge1xuICAgICAgY29uc29sZS5lcnJvcignW3dlYi1raXRdIGF1dG8tc2F2ZTonLCBlcnJvcik7XG4gICAgfVxuICB9O1xuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCBsaXN0ZW5lck9wdHMgPSB7c2lnbmFsOiBhYm9ydC5zaWduYWx9O1xuICBjb25zdCBkb2MgPSAoZ2xvYmFsVGhpcyBhcyB7ZG9jdW1lbnQ/OiBEb2N1bWVudH0pLmRvY3VtZW50O1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBkb2M/LmFkZEV2ZW50TGlzdGVuZXIoXG4gICAgJ3Zpc2liaWxpdHljaGFuZ2UnLFxuICAgICgpID0+IHtcbiAgICAgIGlmIChkb2M/LnZpc2liaWxpdHlTdGF0ZSA9PT0gJ2hpZGRlbicpIHZvaWQgcnVuKCd2aXNpYmlsaXR5Y2hhbmdlJyk7XG4gICAgfSxcbiAgICBsaXN0ZW5lck9wdHMsXG4gICk7XG4gIHdpbj8uYWRkRXZlbnRMaXN0ZW5lcigncGFnZWhpZGUnLCAoKSA9PiB2b2lkIHJ1bigncGFnZWhpZGUnKSwgbGlzdGVuZXJPcHRzKTtcblxuICBjb25zdCByYXdJbnRlcnZhbCA9IG9wdGlvbnMuaW50ZXJ2YWxNcyA/PyAxMDAwMDtcbiAgbGV0IHRpbWVyOiBSZXR1cm5UeXBlPHR5cGVvZiBzZXRJbnRlcnZhbD4gfCBudWxsID0gbnVsbDtcbiAgaWYgKE51bWJlci5pc0Zpbml0ZShyYXdJbnRlcnZhbCkgJiYgcmF3SW50ZXJ2YWwgPiAwKSB7XG4gICAgY29uc3QgY2xhbXBlZE1zID0gTWF0aC5tYXgoMTAwMCwgcmF3SW50ZXJ2YWwpO1xuICAgIHRpbWVyID0gc2V0SW50ZXJ2YWwoKCkgPT4gdm9pZCBydW4oJ2ludGVydmFsJyksIGNsYW1wZWRNcyk7XG4gIH1cblxuICByZXR1cm4gKCkgPT4ge1xuICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICBhYm9ydC5hYm9ydCgpO1xuICAgIGlmICh0aW1lciAhPT0gbnVsbCkgY2xlYXJJbnRlcnZhbCh0aW1lcik7XG4gIH07XG59XG5cbi8qKlxuICogU2hvd3Mgb3IgdXBkYXRlcyB0b3VjaCBjb250cm9scyBvbiBwaG9uZXMsIG9yIGhpZGVzIHRoZW0gd2hlbiBgbnVsbGAuXG4gKiBTYWZlIG5vLW9wIHdoZW4gdGhlIHRvdWNoLWdhbWVwYWQgc2NyaXB0IGlzIG5vdCBsb2FkZWQuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBzZXRUb3VjaENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgKFxuICAgICAgZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9XG4gICAgKS5waWxsb3dmb3J0Py5nYW1lcGFkPy5zZXRDb250cm9scyhjb250cm9scyk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpZiB0b3VjaC1nYW1lcGFkIGhvc3Qgc2NyaXB0IGlzIHVuYXZhaWxhYmxlLlxuICB9XG59XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IEVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gcGx1bWJpbmcgZm9yIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIEhhbmRsZXMgZmlyc3QtZ2VzdHVyZSBBdWRpb0NvbnRleHQgdW5sb2NrLCBpZnJhbWUtc2FmZSBgZmV0Y2goc3RyaW5nKWAgYXVkaW9cbiAqIGxvYWRpbmcsIGxvb3BpbmcgQkdNIHdpdGggY3Jvc3NmYWRlL3N0b3AsIHJhdGUtbGltaXRlZCBvbmUtc2hvdCBTRlgsIHZvbHVtZVxuICogYnVzZXMsIGFuZCBvcHRpb25hbCBtdXRlIHBlcnNpc3RlbmNlLiBDb250YWlucyBubyBwcmVzZXQgc291bmRzOyBleHBvc2VzXG4gKiBgY29udGV4dGAgYW5kIGBzZnhHYWluYC9gYmdtR2FpbmAgc28gZ2FtZXMgd2l0aCBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocyBjYW5cbiAqIGNvbm5lY3QgaW50byB0aGUgc2FtZSB1bmxvY2tlZCwgbXV0ZS1hd2FyZSBidXMuXG4gKi9cblxuaW1wb3J0IHtsb2FkU3RhdGUsIHNhdmVTdGF0ZX0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5cbi8qKiBPcHRpb25zIGZvciBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb09wdGlvbnMge1xuICAvKiogSW5pdGlhbCBCR00gYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuNS4gKi9cbiAgYmdtVm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBTRlggYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuOC4gKi9cbiAgc2Z4Vm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBtdXRlIHN0YXRlIChvdmVycmlkZGVuIGlmIGBtdXRlU3RvcmFnZUtleWAgaGFzIGEgc2F2ZWQgdmFsdWUpLiAqL1xuICBtdXRlZD86IGJvb2xlYW47XG4gIC8qKiBXaGVuIHNldCwgbG9hZHMgYW5kIHBlcnNpc3RzIHRoZSBtdXRlIGJvb2xlYW4gdW5kZXIgdGhpcyBzdG9yYWdlIGtleS4gKi9cbiAgbXV0ZVN0b3JhZ2VLZXk/OiBzdHJpbmc7XG4gIC8qKiBEZWZhdWx0IG1pbmltdW0gbXMgYmV0d2VlbiBpZGVudGljYWwgU0ZYIHBsYXlzLiBEZWZhdWx0IDQwLiAqL1xuICBkZWZhdWx0U2Z4TWluR2FwTXM/OiBudW1iZXI7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHN1cHBseWluZyBhIGZha2UgQXVkaW9Db250ZXh0LiAqL1xuICBjcmVhdGVDb250ZXh0PzogKCkgPT4gQXVkaW9Db250ZXh0O1xuICAvKiogVGVzdCBob29rIGZvciB0aGUgbW9ub3RvbmljIGNsb2NrIChtcykuIERlZmF1bHRzIHRvIGBwZXJmb3JtYW5jZS5ub3dgLiAqL1xuICBub3c/OiAoKSA9PiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5QmdtKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEJnbVBsYXlPcHRpb25zIHtcbiAgbG9vcD86IGJvb2xlYW47XG4gIC8qKiBQZXItdHJhY2sgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBPcHRpb25hbCBmYWRlLWluL291dCBkdXJhdGlvbiBpbiBtcy4gRGVmYXVsdCAwLiAqL1xuICBmYWRlTXM/OiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5U2Z4KCkuICovXG5leHBvcnQgaW50ZXJmYWNlIFNmeFBsYXlPcHRpb25zIHtcbiAgLyoqIFBlci1wbGF5IGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogQmFzZSBwbGF5YmFjayByYXRlLiBEZWZhdWx0IDEuICovXG4gIHJhdGU/OiBudW1iZXI7XG4gIC8qKiBSYW5kb20gXHUwMEIxIHBsYXliYWNrIHJhdGUgc3ByZWFkIChlLmcuIDAuMDggXHUyMTkyIFtyYXRlLTAuMDgsIHJhdGUrMC4wOF0pLiAqL1xuICBqaXR0ZXI/OiBudW1iZXI7XG4gIC8qKiBNaW5pbXVtIG1zIGJldHdlZW4gcGxheXMgb2YgdGhlIHNhbWUga2V5LiBEZWZhdWx0cyB0byBgZGVmYXVsdFNmeE1pbkdhcE1zYC4gKi9cbiAgbWluR2FwTXM/OiBudW1iZXI7XG59XG5cbi8qKiBIYW5kbGUgcmV0dXJuZWQgYnkgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9NYW5hZ2VyIHtcbiAgLyoqIFVubG9ja2VkIEF1ZGlvQ29udGV4dCAobnVsbCBiZWZvcmUgZmlyc3QgdW5sb2NrIG9yIHdoZW4gdW5zdXBwb3J0ZWQpLiAqL1xuICByZWFkb25seSBjb250ZXh0OiBBdWRpb0NvbnRleHQgfCBudWxsO1xuICAvKiogQkdNIGdhaW4gYnVzIGZvciBjdXN0b20gcm91dGluZy4gKi9cbiAgcmVhZG9ubHkgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogU0ZYIGdhaW4gYnVzIGZvciBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocy4gKi9cbiAgcmVhZG9ubHkgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogTGF6aWx5IGNyZWF0ZXMgYW5kIHJlc3VtZXMgdGhlIEF1ZGlvQ29udGV4dDsgc2FmZSB0byBjYWxsIHJlcGVhdGVkbHkuICovXG4gIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+O1xuICAvKiogUHJlbG9hZHMgbmFtZWQgYXVkaW8gVVJMcyBpbiBwYXJhbGxlbDsgbmV2ZXIgcmVqZWN0cyBvbiBtaXNzaW5nIGZpbGVzLiAqL1xuICBsb2FkKFxuICAgIHRyYWNrczogUmVjb3JkPHN0cmluZywgc3RyaW5nIHwgVVJMPixcbiAgKTogUHJvbWlzZTx7bG9hZGVkOiBzdHJpbmdbXTsgZmFpbGVkOiBzdHJpbmdbXX0+O1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBsb29waW5nIEJHTS4gKi9cbiAgcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogQmdtUGxheU9wdGlvbnMpOiB2b2lkO1xuICAvKiogU3RvcHMgYWN0aXZlIEJHTSAod2l0aCBvcHRpb25hbCBmYWRlLW91dCBpbiBtcykuICovXG4gIHN0b3BCZ20oZmFkZU1zPzogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgYSBvbmUtc2hvdCBTRlguICovXG4gIHBsYXlTZngoa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IFNmeFBsYXlPcHRpb25zKTogdm9pZDtcbiAgc2V0TXV0ZWQobXV0ZWQ6IGJvb2xlYW4pOiB2b2lkO1xuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW47XG4gIGlzTXV0ZWQoKTogYm9vbGVhbjtcbiAgc2V0QmdtVm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgc2V0U2Z4Vm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFN0b3BzIGF1ZGlvLCByZW1vdmVzIGdlc3R1cmUgbGlzdGVuZXJzLCBhbmQgY2xvc2VzIHRoZSBBdWRpb0NvbnRleHQuICovXG4gIGRpc3Bvc2UoKTogdm9pZDtcbn1cblxuZnVuY3Rpb24gY2xhbXAwMSh2OiBudW1iZXIpOiBudW1iZXIge1xuICByZXR1cm4gTnVtYmVyLmlzRmluaXRlKHYpID8gTWF0aC5taW4oMSwgTWF0aC5tYXgoMCwgdikpIDogMDtcbn1cblxuYXN5bmMgZnVuY3Rpb24gcmVhZFNhdmVkTXV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8Ym9vbGVhbiB8IG51bGw+IHtcbiAgY29uc3QgdmFsID0gYXdhaXQgbG9hZFN0YXRlPGJvb2xlYW4gfCBudWxsPihrZXksIG51bGwpO1xuICByZXR1cm4gdHlwZW9mIHZhbCA9PT0gJ2Jvb2xlYW4nID8gdmFsIDogbnVsbDtcbn1cblxuZnVuY3Rpb24gd3JpdGVTYXZlZE11dGUoa2V5OiBzdHJpbmcsIG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gIHZvaWQgc2F2ZVN0YXRlKGtleSwgbXV0ZWQpO1xufVxuXG4vKiogQ3JlYXRlcyBhbiBlbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIG1hbmFnZXIgd2l0aCBhdXRvbWF0aWMgZ2VzdHVyZSB1bmxvY2suICovXG5leHBvcnQgZnVuY3Rpb24gY3JlYXRlQXVkaW8ob3B0aW9uczogQXVkaW9PcHRpb25zID0ge30pOiBBdWRpb01hbmFnZXIge1xuICBsZXQgYmdtVm9sdW1lID0gY2xhbXAwMShvcHRpb25zLmJnbVZvbHVtZSA/PyAwLjUpO1xuICBsZXQgc2Z4Vm9sdW1lID0gY2xhbXAwMShvcHRpb25zLnNmeFZvbHVtZSA/PyAwLjgpO1xuICBsZXQgbXV0ZWQgPSBCb29sZWFuKG9wdGlvbnMubXV0ZWQgPz8gZmFsc2UpO1xuICBjb25zdCBtdXRlU3RvcmFnZUtleSA9IG9wdGlvbnMubXV0ZVN0b3JhZ2VLZXk7XG4gIGNvbnN0IGRlZmF1bHRTZnhNaW5HYXBNcyA9IE1hdGgubWF4KDAsIG9wdGlvbnMuZGVmYXVsdFNmeE1pbkdhcE1zID8/IDQwKTtcbiAgY29uc3Qgbm93ID0gb3B0aW9ucy5ub3cgPz8gKCgpID0+IHBlcmZvcm1hbmNlLm5vdygpKTtcblxuICBsZXQgY3R4OiBBdWRpb0NvbnRleHQgfCBudWxsID0gbnVsbDtcbiAgbGV0IG1hc3RlckdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGxldCBtdXRlRXhwbGljaXRseVNldCA9IGZhbHNlO1xuXG4gIGNvbnN0IHJhd0J5dGVzID0gbmV3IE1hcDxzdHJpbmcsIEFycmF5QnVmZmVyPigpO1xuICBjb25zdCBkZWNvZGVkID0gbmV3IE1hcDxzdHJpbmcsIEF1ZGlvQnVmZmVyPigpO1xuICBjb25zdCBwZW5kaW5nTG9hZHMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTx2b2lkPj4oKTtcbiAgY29uc3QgcmVnaXN0ZXJlZEtleXMgPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgY29uc3QgcGVuZGluZ0RlY29kZXMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+PigpO1xuICBjb25zdCBsYXN0U2Z4QXQgPSBuZXcgTWFwPHN0cmluZywgbnVtYmVyPigpO1xuXG4gIGxldCBjdXJyZW50QmdtOiB7XG4gICAga2V5OiBzdHJpbmc7XG4gICAgc291cmNlOiBBdWRpb0J1ZmZlclNvdXJjZU5vZGU7XG4gICAgZ2FpbjogR2Fpbk5vZGU7XG4gIH0gfCBudWxsID0gbnVsbDtcbiAgbGV0IHBlbmRpbmdCZ206IHtrZXk6IHN0cmluZzsgb3B0czogQmdtUGxheU9wdGlvbnN9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBsb2FkaW5nQmdtS2V5OiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdlbmVyYXRpb24gPSAwO1xuXG4gIGlmIChtdXRlU3RvcmFnZUtleSkge1xuICAgIHZvaWQgcmVhZFNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSkudGhlbigoc2F2ZWQpID0+IHtcbiAgICAgIGlmICghZGlzcG9zZWQgJiYgIW11dGVFeHBsaWNpdGx5U2V0ICYmIHNhdmVkICE9PSBudWxsKSB7XG4gICAgICAgIG11dGVkID0gc2F2ZWQ7XG4gICAgICAgIHN5bmNHYWlucygpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gc3luY0dhaW5zKCk6IHZvaWQge1xuICAgIGlmIChtYXN0ZXJHYWluKSBtYXN0ZXJHYWluLmdhaW4udmFsdWUgPSBtdXRlZCA/IDAgOiAxO1xuICAgIGlmIChiZ21HYWluKSBiZ21HYWluLmdhaW4udmFsdWUgPSBiZ21Wb2x1bWU7XG4gICAgaWYgKHNmeEdhaW4pIHNmeEdhaW4uZ2Fpbi52YWx1ZSA9IHNmeFZvbHVtZTtcbiAgfVxuXG4gIGZ1bmN0aW9uIGVuc3VyZUNvbnRleHQoKTogQXVkaW9Db250ZXh0IHwgbnVsbCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBpZiAoY3R4KSByZXR1cm4gY3R4O1xuICAgIGNvbnN0IGN0b3IgPVxuICAgICAgb3B0aW9ucy5jcmVhdGVDb250ZXh0ID8/XG4gICAgICAoKCkgPT4ge1xuICAgICAgICBjb25zdCBBdWRpb0N0eCA9XG4gICAgICAgICAgZ2xvYmFsVGhpcy5BdWRpb0NvbnRleHQgPz9cbiAgICAgICAgICAoZ2xvYmFsVGhpcyBhcyB7d2Via2l0QXVkaW9Db250ZXh0PzogdHlwZW9mIEF1ZGlvQ29udGV4dH0pXG4gICAgICAgICAgICAud2Via2l0QXVkaW9Db250ZXh0O1xuICAgICAgICBpZiAoIUF1ZGlvQ3R4KSB0aHJvdyBuZXcgRXJyb3IoJ0F1ZGlvQ29udGV4dCB1bmF2YWlsYWJsZScpO1xuICAgICAgICByZXR1cm4gbmV3IEF1ZGlvQ3R4KCk7XG4gICAgICB9KTtcbiAgICB0cnkge1xuICAgICAgY3R4ID0gY3RvcigpO1xuICAgICAgbWFzdGVyR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIHNmeEdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgc2Z4R2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgbWFzdGVyR2Fpbi5jb25uZWN0KGN0eC5kZXN0aW5hdGlvbik7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSBjYXRjaCB7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gZmV0Y2hCeXRlcyh1cmw6IHN0cmluZyB8IFVSTCk6IFByb21pc2U8QXJyYXlCdWZmZXIgfCBudWxsPiB7XG4gICAgdHJ5IHtcbiAgICAgIC8vIFBsYWluIHN0cmluZyBmZXRjaCgpIHdvcmtzIGluc2lkZSB0aGUgYmxvYjogcHJldmlldyBpZnJhbWUgYnJpZGdlLlxuICAgICAgY29uc3QgcmVzID0gYXdhaXQgZmV0Y2goU3RyaW5nKHVybCkpO1xuICAgICAgaWYgKCFyZXMub2spIHJldHVybiBudWxsO1xuICAgICAgcmV0dXJuIGF3YWl0IHJlcy5hcnJheUJ1ZmZlcigpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gcmVzb2x2ZUJ1ZmZlcihrZXlPclVybDogc3RyaW5nKTogUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGNvbnN0IGNhY2hlZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoY2FjaGVkKSByZXR1cm4gY2FjaGVkO1xuICAgIGNvbnN0IGluZmxpZ2h0ID0gcGVuZGluZ0RlY29kZXMuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoaW5mbGlnaHQpIHJldHVybiBpbmZsaWdodDtcblxuICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgdHJ5IHtcbiAgICAgICAgY29uc3QgcGVuZGluZ0xvYWQgPSBwZW5kaW5nTG9hZHMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKHBlbmRpbmdMb2FkKSB7XG4gICAgICAgICAgYXdhaXQgcGVuZGluZ0xvYWQ7XG4gICAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBhZnRlckxvYWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgICAgICAgaWYgKGFmdGVyTG9hZCkgcmV0dXJuIGFmdGVyTG9hZDtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuIG51bGw7XG4gICAgICAgIGxldCBieXRlcyA9IHJhd0J5dGVzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmICghYnl0ZXMpIHtcbiAgICAgICAgICBpZiAocmVnaXN0ZXJlZEtleXMuaGFzKGtleU9yVXJsKSkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgZmV0Y2hlZCA9IGF3YWl0IGZldGNoQnl0ZXMoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmICghZmV0Y2hlZCB8fCBkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgYnl0ZXMgPSBmZXRjaGVkO1xuICAgICAgICB9XG4gICAgICAgIC8vIFNsaWNlIHNvIGRlY29kZUF1ZGlvRGF0YSBkZXRhY2hpbmcgdGhlIGJ1ZmZlciBkb2VzIG5vdCBjb3JydXB0IGNhY2hlLlxuICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBhdWRpb0N0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICBkZWNvZGVkLnNldChrZXlPclVybCwgYnVmKTtcbiAgICAgICAgcmV0dXJuIGJ1ZjtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgIH0gZmluYWxseSB7XG4gICAgICAgIHBlbmRpbmdEZWNvZGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICB9XG4gICAgfSkoKTtcbiAgICBwZW5kaW5nRGVjb2Rlcy5zZXQoa2V5T3JVcmwsIHRhc2spO1xuICAgIHJldHVybiB0YXNrO1xuICB9XG5cbiAgZnVuY3Rpb24gc3RvcEJnbShmYWRlTXMgPSAwKTogdm9pZCB7XG4gICAgYmdtR2VuZXJhdGlvbisrO1xuICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgIGlmICghY3VycmVudEJnbSkgcmV0dXJuO1xuICAgIGNvbnN0IGFjdGl2ZSA9IGN1cnJlbnRCZ207XG4gICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgdHJ5IHtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGN0eCAmJiBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uY2FuY2VsU2NoZWR1bGVkVmFsdWVzPy4odCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LihhY3RpdmUuZ2Fpbi5nYWluLnZhbHVlLCB0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCh0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AoKTtcbiAgICAgIH1cbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIFNvdXJjZSBtYXkgYWxyZWFkeSBoYXZlIGVuZGVkLlxuICAgIH1cbiAgfVxuXG4gIGZ1bmN0aW9uIHN0YXJ0QmdtTm93KGtleTogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucywgZ2VuOiBudW1iZXIpOiB2b2lkIHtcbiAgICBsb2FkaW5nQmdtS2V5ID0ga2V5O1xuICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXkpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgaWYgKGdlbiA9PT0gYmdtR2VuZXJhdGlvbiAmJiBsb2FkaW5nQmdtS2V5ID09PSBrZXkpIHtcbiAgICAgICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgICB9XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgZ2VuICE9PSBiZ21HZW5lcmF0aW9uIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhYmdtR2Fpbikge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAoY3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgICBwZW5kaW5nQmdtID0ge2tleSwgb3B0c307XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgY29uc3QgdGFyZ2V0Vm9sID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICBzb3VyY2UubG9vcCA9IG9wdHMubG9vcCA/PyB0cnVlO1xuICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3QoYmdtR2Fpbik7XG4gICAgICBjb25zdCBmYWRlTXMgPSBNYXRoLm1heCgwLCBvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LigwLCB0KTtcbiAgICAgICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKHRhcmdldFZvbCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gdGFyZ2V0Vm9sO1xuICAgICAgfVxuICAgICAgc291cmNlLm9uZW5kZWQgPSAoKSA9PiB7XG4gICAgICAgIGlmIChjdXJyZW50QmdtPy5zb3VyY2UgPT09IHNvdXJjZSkge1xuICAgICAgICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgICAgICB9XG4gICAgICB9O1xuICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICBjdXJyZW50QmdtID0ge2tleSwgc291cmNlLCBnYWlufTtcbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMgPSB7fSk6IHZvaWQge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGlmIChjdXJyZW50QmdtPy5rZXkgPT09IGtleU9yVXJsIHx8IGxvYWRpbmdCZ21LZXkgPT09IGtleU9yVXJsKSByZXR1cm47XG4gICAgc3RvcEJnbShvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICBjb25zdCBnZW4gPSArK2JnbUdlbmVyYXRpb247XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHBlbmRpbmdCZ20gPSB7a2V5OiBrZXlPclVybCwgb3B0c307XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHN0YXJ0QmdtTm93KGtleU9yVXJsLCBvcHRzLCBnZW4pO1xuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gdW5sb2NrKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHgpIHJldHVybjtcbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICB0cnkge1xuICAgICAgICBhd2FpdCBhdWRpb0N0eC5yZXN1bWUoKTtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgfVxuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3J1bm5pbmcnKSB7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgaWYgKHBlbmRpbmdCZ20gJiYgIWRpc3Bvc2VkKSB7XG4gICAgICAgIGNvbnN0IHtrZXksIG9wdHN9ID0gcGVuZGluZ0JnbTtcbiAgICAgICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgICAgIHN0YXJ0QmdtTm93KGtleSwgb3B0cywgYmdtR2VuZXJhdGlvbik7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGlmICh3aW4/LmFkZEV2ZW50TGlzdGVuZXIpIHtcbiAgICBjb25zdCBvbkdlc3R1cmUgPSAoKSA9PiB7XG4gICAgICB2b2lkIHVubG9jaygpO1xuICAgIH07XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gIH1cblxuICByZXR1cm4ge1xuICAgIGdldCBjb250ZXh0KCkge1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9LFxuICAgIGdldCBiZ21HYWluKCkge1xuICAgICAgcmV0dXJuIGJnbUdhaW47XG4gICAgfSxcbiAgICBnZXQgc2Z4R2FpbigpIHtcbiAgICAgIHJldHVybiBzZnhHYWluO1xuICAgIH0sXG4gICAgdW5sb2NrLFxuICAgIGFzeW5jIGxvYWQodHJhY2tzKSB7XG4gICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiB7bG9hZGVkOiBbXSwgZmFpbGVkOiBPYmplY3Qua2V5cyh0cmFja3MpfTtcbiAgICAgIGNvbnN0IGxvYWRlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGNvbnN0IGZhaWxlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgICBPYmplY3QuZW50cmllcyh0cmFja3MpLm1hcCgoW2tleSwgdXJsXSkgPT4ge1xuICAgICAgICAgIHJlZ2lzdGVyZWRLZXlzLmFkZChrZXkpO1xuICAgICAgICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgICAgICAgY29uc3QgYnl0ZXMgPSBhd2FpdCBmZXRjaEJ5dGVzKHVybCk7XG4gICAgICAgICAgICBpZiAoIWJ5dGVzIHx8IGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGlmIChjdHgpIHtcbiAgICAgICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBjdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgICAgICAgICBpZiAoZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIGRlY29kZWQuc2V0KGtleSwgYnVmKTtcbiAgICAgICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfSBjYXRjaCB7XG4gICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHJhd0J5dGVzLnNldChrZXksIGJ5dGVzKTtcbiAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgfSkoKTtcbiAgICAgICAgICBjb25zdCB0cmFja2VkID0gdGFzay5maW5hbGx5KCgpID0+IHtcbiAgICAgICAgICAgIGlmIChwZW5kaW5nTG9hZHMuZ2V0KGtleSkgPT09IHRyYWNrZWQpIHtcbiAgICAgICAgICAgICAgcGVuZGluZ0xvYWRzLmRlbGV0ZShrZXkpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH0pO1xuICAgICAgICAgIHBlbmRpbmdMb2Fkcy5zZXQoa2V5LCB0cmFja2VkKTtcbiAgICAgICAgICByZXR1cm4gdHJhY2tlZDtcbiAgICAgICAgfSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHtsb2FkZWQsIGZhaWxlZH07XG4gICAgfSxcbiAgICBwbGF5QmdtLFxuICAgIHN0b3BCZ20sXG4gICAgcGxheVNmeChrZXlPclVybCwgb3B0cyA9IHt9KSB7XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQpIHJldHVybjtcbiAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcgfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgIGNvbnN0IG1pbkdhcCA9IG9wdHMubWluR2FwTXMgPz8gZGVmYXVsdFNmeE1pbkdhcE1zO1xuICAgICAgY29uc3QgdCA9IG5vdygpO1xuICAgICAgY29uc3QgcHJldiA9IGxhc3RTZnhBdC5nZXQoa2V5T3JVcmwpO1xuICAgICAgaWYgKG1pbkdhcCA+IDAgJiYgcHJldiAhPT0gdW5kZWZpbmVkICYmIHQgLSBwcmV2IDwgbWluR2FwKSByZXR1cm47XG4gICAgICBsYXN0U2Z4QXQuc2V0KGtleU9yVXJsLCB0KTtcblxuICAgICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleU9yVXJsKS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgICBjb25zdCBiYXNlUmF0ZSA9IG9wdHMucmF0ZSA/PyAxO1xuICAgICAgICBjb25zdCBqaXR0ZXIgPSBvcHRzLmppdHRlciA/PyAwO1xuICAgICAgICBpZiAoc291cmNlLnBsYXliYWNrUmF0ZSkge1xuICAgICAgICAgIHNvdXJjZS5wbGF5YmFja1JhdGUudmFsdWUgPVxuICAgICAgICAgICAgaml0dGVyID4gMFxuICAgICAgICAgICAgICA/IE1hdGgubWF4KDAuMjUsIGJhc2VSYXRlICsgKE1hdGgucmFuZG9tKCkgKiAyIC0gMSkgKiBqaXR0ZXIpXG4gICAgICAgICAgICAgIDogYmFzZVJhdGU7XG4gICAgICAgIH1cbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICAgIGdhaW4uY29ubmVjdChzZnhHYWluKTtcbiAgICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICB9KTtcbiAgICB9LFxuICAgIHNldE11dGVkKG5leHQpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gQm9vbGVhbihuZXh0KTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgIH0sXG4gICAgdG9nZ2xlTXV0ZSgpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gIW11dGVkO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgICByZXR1cm4gbXV0ZWQ7XG4gICAgfSxcbiAgICBpc011dGVkOiAoKSA9PiBtdXRlZCxcbiAgICBzZXRCZ21Wb2x1bWUodm9sdW1lKSB7XG4gICAgICBiZ21Wb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIHNldFNmeFZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIHNmeFZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgZGlzcG9zZSgpIHtcbiAgICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICAgIHN0b3BCZ20oKTtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBjb25zdCB0b0Nsb3NlID0gY3R4O1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIG1hc3RlckdhaW4gPSBudWxsO1xuICAgICAgYmdtR2FpbiA9IG51bGw7XG4gICAgICBzZnhHYWluID0gbnVsbDtcbiAgICAgIHZvaWQgdG9DbG9zZT8uY2xvc2U/LigpLmNhdGNoKCgpID0+IHt9KTtcbiAgICB9LFxuICB9O1xufVxuIiwgImltcG9ydCB7IGNyZWF0ZUF1ZGlvLCB0eXBlIEF1ZGlvTWFuYWdlciB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvYXVkaW8nO1xuaW1wb3J0IHR5cGUgeyBHYXRlTGV2ZWwgfSBmcm9tICcuL3R5cGVzJztcblxuZXhwb3J0IGNsYXNzIE5lcGhyb25BdWRpbyB7XG4gIHByaXZhdGUgYXVkaW86IEF1ZGlvTWFuYWdlcjtcbiAgcHJpdmF0ZSBiZ21Mb2FkZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBiZ21QbGF5aW5nID0gZmFsc2U7XG4gIHByaXZhdGUgaHVtT3NjOiBPc2NpbGxhdG9yTm9kZSB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGh1bUdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgaHVtRmlsdGVyOiBCaXF1YWRGaWx0ZXJOb2RlIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgbGFzdFJlYWJzb3JiVGltZSA9IDA7XG4gIHByaXZhdGUgbGFzdFdhcm5UaW1lID0gMDtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICB0aGlzLmF1ZGlvID0gY3JlYXRlQXVkaW8oe1xuICAgICAgYmdtVm9sdW1lOiAwLjMyLFxuICAgICAgc2Z4Vm9sdW1lOiAwLjcyLFxuICAgICAgbXV0ZVN0b3JhZ2VLZXk6ICduZXBocm9uX2dhdGVrZWVwZXJfbXV0ZWQnLFxuICAgICAgZGVmYXVsdFNmeE1pbkdhcE1zOiA0MCxcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyBhc3luYyBwcmVsb2FkKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCByZXMgPSBhd2FpdCB0aGlzLmF1ZGlvLmxvYWQoe1xuICAgICAgICBiZ206ICdhc3NldHMvYXVkaW8vYmdtX25lcGhyb24ubXAzJyxcbiAgICAgIH0pO1xuICAgICAgdGhpcy5iZ21Mb2FkZWQgPSByZXMubG9hZGVkLmluY2x1ZGVzKCdiZ20nKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIHRoaXMuYmdtTG9hZGVkID0gZmFsc2U7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHVubG9ja0FuZFN0YXJ0QmdtKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8udW5sb2NrKCk7XG4gICAgaWYgKHRoaXMuYmdtTG9hZGVkICYmICF0aGlzLmJnbVBsYXlpbmcpIHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUJnbSgnYmdtJywgeyBsb29wOiB0cnVlLCB2b2x1bWU6IDAuMzQsIGZhZGVNczogOTAwIH0pO1xuICAgICAgdGhpcy5iZ21QbGF5aW5nID0gdHJ1ZTtcbiAgICB9XG4gICAgdGhpcy5lbnN1cmVQcmVzc3VyZUh1bSgpO1xuICB9XG5cbiAgcHVibGljIGlzTXV0ZWQoKTogYm9vbGVhbiB7XG4gICAgcmV0dXJuIHRoaXMuYXVkaW8uaXNNdXRlZCgpO1xuICB9XG5cbiAgcHVibGljIHRvZ2dsZU11dGUoKTogYm9vbGVhbiB7XG4gICAgdGhpcy5hdWRpby51bmxvY2soKTtcbiAgICBjb25zdCBtdXRlZCA9IHRoaXMuYXVkaW8udG9nZ2xlTXV0ZSgpO1xuICAgIGlmICghbXV0ZWQgJiYgdGhpcy5iZ21Mb2FkZWQgJiYgIXRoaXMuYmdtUGxheWluZykge1xuICAgICAgdGhpcy5hdWRpby5wbGF5QmdtKCdiZ20nLCB7IGxvb3A6IHRydWUsIHZvbHVtZTogMC4zNCwgZmFkZU1zOiA2MDAgfSk7XG4gICAgICB0aGlzLmJnbVBsYXlpbmcgPSB0cnVlO1xuICAgIH1cbiAgICByZXR1cm4gbXV0ZWQ7XG4gIH1cblxuICBwcml2YXRlIGVuc3VyZVByZXNzdXJlSHVtKCk6IHZvaWQge1xuICAgIGNvbnN0IGN0eCA9IHRoaXMuYXVkaW8uY29udGV4dDtcbiAgICBjb25zdCBzZnhHYWluID0gdGhpcy5hdWRpby5zZnhHYWluO1xuICAgIGlmICghY3R4IHx8ICFzZnhHYWluIHx8IHRoaXMuaHVtT3NjKSByZXR1cm47XG5cbiAgICB0cnkge1xuICAgICAgY29uc3Qgb3NjID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICAgIGNvbnN0IGZpbHRlciA9IGN0eC5jcmVhdGVCaXF1YWRGaWx0ZXIoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuXG4gICAgICBvc2MudHlwZSA9ICd0cmlhbmdsZSc7XG4gICAgICBvc2MuZnJlcXVlbmN5LnZhbHVlID0gNjg7XG4gICAgICBmaWx0ZXIudHlwZSA9ICdsb3dwYXNzJztcbiAgICAgIGZpbHRlci5mcmVxdWVuY3kudmFsdWUgPSAxODA7XG4gICAgICBnYWluLmdhaW4udmFsdWUgPSAwLjA7XG5cbiAgICAgIG9zYy5jb25uZWN0KGZpbHRlcik7XG4gICAgICBmaWx0ZXIuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChzZnhHYWluKTtcbiAgICAgIG9zYy5zdGFydCgpO1xuXG4gICAgICB0aGlzLmh1bU9zYyA9IG9zYztcbiAgICAgIHRoaXMuaHVtRmlsdGVyID0gZmlsdGVyO1xuICAgICAgdGhpcy5odW1HYWluID0gZ2FpbjtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIElnbm9yZSBpZiBBdWRpb0NvbnRleHQgbm90IHlldCBhY3RpdmVcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgdXBkYXRlUHJlc3N1cmVIdW0oYWN0aXZlOiBib29sZWFuLCBmaWx0cmF0aW9uUHJlc3N1cmU6IG51bWJlciwgdHVidWxhclByZXNzdXJlOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBjdHggPSB0aGlzLmF1ZGlvLmNvbnRleHQ7XG4gICAgaWYgKCFjdHggfHwgIXRoaXMuaHVtT3NjIHx8ICF0aGlzLmh1bUdhaW4gfHwgIXRoaXMuaHVtRmlsdGVyKSByZXR1cm47XG4gICAgY29uc3Qgbm93ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgIGlmICghYWN0aXZlIHx8IHRoaXMuYXVkaW8uaXNNdXRlZCgpKSB7XG4gICAgICB0aGlzLmh1bUdhaW4uZ2Fpbi5zZXRUYXJnZXRBdFRpbWUoMCwgbm93LCAwLjEyKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgY29uc3QgYmFzZUZyZXEgPSA1OCArIGZpbHRyYXRpb25QcmVzc3VyZSAqIDUyICsgKHR1YnVsYXJQcmVzc3VyZSAvIDEwMCkgKiAzNTtcbiAgICBjb25zdCB0YXJnZXRWb2wgPSAwLjAyNSArIGZpbHRyYXRpb25QcmVzc3VyZSAqIDAuMDM1ICsgKHR1YnVsYXJQcmVzc3VyZSAvIDEwMCkgKiAwLjAzO1xuICAgIHRoaXMuaHVtT3NjLmZyZXF1ZW5jeS5zZXRUYXJnZXRBdFRpbWUoYmFzZUZyZXEsIG5vdywgMC4wOCk7XG4gICAgdGhpcy5odW1GaWx0ZXIuZnJlcXVlbmN5LnNldFRhcmdldEF0VGltZSgxNjAgKyB0dWJ1bGFyUHJlc3N1cmUgKiAzLjUsIG5vdywgMC4wOCk7XG4gICAgdGhpcy5odW1HYWluLmdhaW4uc2V0VGFyZ2V0QXRUaW1lKHRhcmdldFZvbCwgbm93LCAwLjEpO1xuICB9XG5cbiAgcHVibGljIHBsYXlHYXRlVG9nZ2xlKGxldmVsOiBHYXRlTGV2ZWwpOiB2b2lkIHtcbiAgICBjb25zdCBjdHggPSB0aGlzLmF1ZGlvLmNvbnRleHQ7XG4gICAgY29uc3Qgb3V0ID0gdGhpcy5hdWRpby5zZnhHYWluO1xuICAgIGlmICghY3R4IHx8ICFvdXQgfHwgdGhpcy5hdWRpby5pc011dGVkKCkpIHJldHVybjtcblxuICAgIGNvbnN0IG5vdyA9IGN0eC5jdXJyZW50VGltZTtcbiAgICBjb25zdCBmcmVxcyA9IFszMzAsIDQ0MCwgNTg3LjMzXTtcbiAgICBjb25zdCBmID0gZnJlcXNbbGV2ZWxdO1xuXG4gICAgY29uc3Qgb3NjID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICBvc2MudHlwZSA9ICdzaW5lJztcbiAgICBvc2MuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKGYgKiAwLjg1LCBub3cpO1xuICAgIG9zYy5mcmVxdWVuY3kuZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZShmLCBub3cgKyAwLjA1NSk7XG5cbiAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWUoMC4wMDEsIG5vdyk7XG4gICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAuMTQsIG5vdyArIDAuMDEyKTtcbiAgICBnYWluLmdhaW4uZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgwLjAwMSwgbm93ICsgMC4xNCk7XG5cbiAgICBvc2MuY29ubmVjdChnYWluKTtcbiAgICBnYWluLmNvbm5lY3Qob3V0KTtcbiAgICBvc2Muc3RhcnQobm93KTtcbiAgICBvc2Muc3RvcChub3cgKyAwLjE1KTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5UmVhYnNvcmJUaWNrKHBpdGNoT2Zmc2V0ID0gMCk6IHZvaWQge1xuICAgIGNvbnN0IGN0eCA9IHRoaXMuYXVkaW8uY29udGV4dDtcbiAgICBjb25zdCBvdXQgPSB0aGlzLmF1ZGlvLnNmeEdhaW47XG4gICAgaWYgKCFjdHggfHwgIW91dCB8fCB0aGlzLmF1ZGlvLmlzTXV0ZWQoKSkgcmV0dXJuO1xuXG4gICAgY29uc3Qgbm93ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgIGlmIChub3cgLSB0aGlzLmxhc3RSZWFic29yYlRpbWUgPCAwLjA5KSByZXR1cm47XG4gICAgdGhpcy5sYXN0UmVhYnNvcmJUaW1lID0gbm93O1xuXG4gICAgY29uc3Qgb3NjID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICBvc2MudHlwZSA9ICdzaW5lJztcbiAgICBjb25zdCBiYXNlID0gNjgwICsgcGl0Y2hPZmZzZXQgKiAxMjAgKyAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiA0MDtcbiAgICBvc2MuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKGJhc2UsIG5vdyk7XG4gICAgb3NjLmZyZXF1ZW5jeS5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKGJhc2UgKiAxLjI1LCBub3cgKyAwLjA2KTtcblxuICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZSgwLjAwMSwgbm93KTtcbiAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMC4wNDUsIG5vdyArIDAuMDA4KTtcbiAgICBnYWluLmdhaW4uZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgwLjAwMSwgbm93ICsgMC4wNzUpO1xuXG4gICAgb3NjLmNvbm5lY3QoZ2Fpbik7XG4gICAgZ2Fpbi5jb25uZWN0KG91dCk7XG4gICAgb3NjLnN0YXJ0KG5vdyk7XG4gICAgb3NjLnN0b3Aobm93ICsgMC4wOCk7XG4gIH1cblxuICBwdWJsaWMgcGxheUZsdXNoV2hvb3NoKCk6IHZvaWQge1xuICAgIGNvbnN0IGN0eCA9IHRoaXMuYXVkaW8uY29udGV4dDtcbiAgICBjb25zdCBvdXQgPSB0aGlzLmF1ZGlvLnNmeEdhaW47XG4gICAgaWYgKCFjdHggfHwgIW91dCB8fCB0aGlzLmF1ZGlvLmlzTXV0ZWQoKSkgcmV0dXJuO1xuXG4gICAgY29uc3Qgbm93ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgIC8vIEZpbHRlcmVkIG5vaXNlIHdob29zaFxuICAgIGNvbnN0IGJ1ZmZlclNpemUgPSBNYXRoLmZsb29yKGN0eC5zYW1wbGVSYXRlICogMC43NSk7XG4gICAgY29uc3QgYnVmZmVyID0gY3R4LmNyZWF0ZUJ1ZmZlcigxLCBidWZmZXJTaXplLCBjdHguc2FtcGxlUmF0ZSk7XG4gICAgY29uc3QgZGF0YSA9IGJ1ZmZlci5nZXRDaGFubmVsRGF0YSgwKTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IGJ1ZmZlclNpemU7IGkrKykge1xuICAgICAgZGF0YVtpXSA9IChNYXRoLnJhbmRvbSgpICogMiAtIDEpICogTWF0aC5zaW4oKGkgLyBidWZmZXJTaXplKSAqIE1hdGguUEkpO1xuICAgIH1cblxuICAgIGNvbnN0IG5vaXNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgIG5vaXNlLmJ1ZmZlciA9IGJ1ZmZlcjtcblxuICAgIGNvbnN0IGZpbHRlciA9IGN0eC5jcmVhdGVCaXF1YWRGaWx0ZXIoKTtcbiAgICBmaWx0ZXIudHlwZSA9ICdiYW5kcGFzcyc7XG4gICAgZmlsdGVyLlEudmFsdWUgPSAxLjY7XG4gICAgZmlsdGVyLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZSgyODAsIG5vdyk7XG4gICAgZmlsdGVyLmZyZXF1ZW5jeS5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDE2MDAsIG5vdyArIDAuMzUpO1xuICAgIGZpbHRlci5mcmVxdWVuY3kuZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSg0MjAsIG5vdyArIDAuNzIpO1xuXG4gICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lKDAuMDAxLCBub3cpO1xuICAgIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLjI4LCBub3cgKyAwLjEyKTtcbiAgICBnYWluLmdhaW4uZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgwLjAwMSwgbm93ICsgMC43NCk7XG5cbiAgICBub2lzZS5jb25uZWN0KGZpbHRlcik7XG4gICAgZmlsdGVyLmNvbm5lY3QoZ2Fpbik7XG4gICAgZ2Fpbi5jb25uZWN0KG91dCk7XG4gICAgbm9pc2Uuc3RhcnQobm93KTtcblxuICAgIC8vIEJyaWdodCByZXNvbmFudCBzd2VlcFxuICAgIGNvbnN0IG9zYyA9IGN0eC5jcmVhdGVPc2NpbGxhdG9yKCk7XG4gICAgY29uc3Qgb2cgPSBjdHguY3JlYXRlR2FpbigpO1xuICAgIG9zYy50eXBlID0gJ3RyaWFuZ2xlJztcbiAgICBvc2MuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKDIyMCwgbm93KTtcbiAgICBvc2MuZnJlcXVlbmN5LmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoODgwLCBub3cgKyAwLjM4KTtcbiAgICBvZy5nYWluLnNldFZhbHVlQXRUaW1lKDAuMDAxLCBub3cpO1xuICAgIG9nLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMC4xMSwgbm93ICsgMC4wOCk7XG4gICAgb2cuZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAxLCBub3cgKyAwLjQ1KTtcbiAgICBvc2MuY29ubmVjdChvZyk7XG4gICAgb2cuY29ubmVjdChvdXQpO1xuICAgIG9zYy5zdGFydChub3cpO1xuICAgIG9zYy5zdG9wKG5vdyArIDAuNDYpO1xuICB9XG5cbiAgcHVibGljIHBsYXlCeXBhc3NBbGFybSgpOiB2b2lkIHtcbiAgICBjb25zdCBjdHggPSB0aGlzLmF1ZGlvLmNvbnRleHQ7XG4gICAgY29uc3Qgb3V0ID0gdGhpcy5hdWRpby5zZnhHYWluO1xuICAgIGlmICghY3R4IHx8ICFvdXQgfHwgdGhpcy5hdWRpby5pc011dGVkKCkpIHJldHVybjtcblxuICAgIGNvbnN0IG5vdyA9IGN0eC5jdXJyZW50VGltZTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDM7IGkrKykge1xuICAgICAgY29uc3Qgc3RhcnQgPSBub3cgKyBpICogMC4xNDtcbiAgICAgIGNvbnN0IG9zYyA9IGN0eC5jcmVhdGVPc2NpbGxhdG9yKCk7XG4gICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIG9zYy50eXBlID0gJ3Nhd3Rvb3RoJztcbiAgICAgIG9zYy5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoNTIwIC0gaSAqIDQ1LCBzdGFydCk7XG4gICAgICBvc2MuZnJlcXVlbmN5LmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDM0MCAtIGkgKiAzNSwgc3RhcnQgKyAwLjExKTtcblxuICAgICAgY29uc3QgZmlsdGVyID0gY3R4LmNyZWF0ZUJpcXVhZEZpbHRlcigpO1xuICAgICAgZmlsdGVyLnR5cGUgPSAnbG93cGFzcyc7XG4gICAgICBmaWx0ZXIuZnJlcXVlbmN5LnZhbHVlID0gMTIwMDtcblxuICAgICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lKDAuMDAxLCBzdGFydCk7XG4gICAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMC4xNiwgc3RhcnQgKyAwLjAxNSk7XG4gICAgICBnYWluLmdhaW4uZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgwLjAwMSwgc3RhcnQgKyAwLjEyKTtcblxuICAgICAgb3NjLmNvbm5lY3QoZmlsdGVyKTtcbiAgICAgIGZpbHRlci5jb25uZWN0KGdhaW4pO1xuICAgICAgZ2Fpbi5jb25uZWN0KG91dCk7XG4gICAgICBvc2Muc3RhcnQoc3RhcnQpO1xuICAgICAgb3NjLnN0b3Aoc3RhcnQgKyAwLjEzKTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgcGxheVN0YXRlQ2hhbmdlKCk6IHZvaWQge1xuICAgIGNvbnN0IGN0eCA9IHRoaXMuYXVkaW8uY29udGV4dDtcbiAgICBjb25zdCBvdXQgPSB0aGlzLmF1ZGlvLnNmeEdhaW47XG4gICAgaWYgKCFjdHggfHwgIW91dCB8fCB0aGlzLmF1ZGlvLmlzTXV0ZWQoKSkgcmV0dXJuO1xuXG4gICAgY29uc3Qgbm93ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgIGNvbnN0IG5vdGVzID0gWzM5MiwgNDkzLjg4LCA1ODcuMzNdO1xuICAgIG5vdGVzLmZvckVhY2goKGZyZXEsIGlkeCkgPT4ge1xuICAgICAgY29uc3Qgc3RhcnQgPSBub3cgKyBpZHggKiAwLjA3O1xuICAgICAgY29uc3Qgb3NjID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgb3NjLnR5cGUgPSAnc2luZSc7XG4gICAgICBvc2MuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKGZyZXEsIHN0YXJ0KTtcbiAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZSgwLjAwMSwgc3RhcnQpO1xuICAgICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAuMDksIHN0YXJ0ICsgMC4wMik7XG4gICAgICBnYWluLmdhaW4uZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgwLjAwMSwgc3RhcnQgKyAwLjMyKTtcbiAgICAgIG9zYy5jb25uZWN0KGdhaW4pO1xuICAgICAgZ2Fpbi5jb25uZWN0KG91dCk7XG4gICAgICBvc2Muc3RhcnQoc3RhcnQpO1xuICAgICAgb3NjLnN0b3Aoc3RhcnQgKyAwLjM0KTtcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5V2FybmluZ1BpbmcoKTogdm9pZCB7XG4gICAgY29uc3QgY3R4ID0gdGhpcy5hdWRpby5jb250ZXh0O1xuICAgIGNvbnN0IG91dCA9IHRoaXMuYXVkaW8uc2Z4R2FpbjtcbiAgICBpZiAoIWN0eCB8fCAhb3V0IHx8IHRoaXMuYXVkaW8uaXNNdXRlZCgpKSByZXR1cm47XG5cbiAgICBjb25zdCBub3cgPSBjdHguY3VycmVudFRpbWU7XG4gICAgaWYgKG5vdyAtIHRoaXMubGFzdFdhcm5UaW1lIDwgMS4xKSByZXR1cm47XG4gICAgdGhpcy5sYXN0V2FyblRpbWUgPSBub3c7XG5cbiAgICBjb25zdCBvc2MgPSBjdHguY3JlYXRlT3NjaWxsYXRvcigpO1xuICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgIG9zYy50eXBlID0gJ3RyaWFuZ2xlJztcbiAgICBvc2MuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKDYyMCwgbm93KTtcbiAgICBvc2MuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKDQ4MCwgbm93ICsgMC4wOSk7XG5cbiAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWUoMC4wMDEsIG5vdyk7XG4gICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAuMTEsIG5vdyArIDAuMDE1KTtcbiAgICBnYWluLmdhaW4uZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgwLjAwMSwgbm93ICsgMC4yMik7XG5cbiAgICBvc2MuY29ubmVjdChnYWluKTtcbiAgICBnYWluLmNvbm5lY3Qob3V0KTtcbiAgICBvc2Muc3RhcnQobm93KTtcbiAgICBvc2Muc3RvcChub3cgKyAwLjI0KTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5R2FtZU92ZXIoKTogdm9pZCB7XG4gICAgY29uc3QgY3R4ID0gdGhpcy5hdWRpby5jb250ZXh0O1xuICAgIGNvbnN0IG91dCA9IHRoaXMuYXVkaW8uc2Z4R2FpbjtcbiAgICBpZiAoIWN0eCB8fCAhb3V0IHx8IHRoaXMuYXVkaW8uaXNNdXRlZCgpKSByZXR1cm47XG5cbiAgICBjb25zdCBub3cgPSBjdHguY3VycmVudFRpbWU7XG4gICAgY29uc3Qgbm90ZXMgPSBbMzkyLCAzNDkuMjMsIDI5My42NiwgMjIwXTtcbiAgICBub3Rlcy5mb3JFYWNoKChmcmVxLCBpZHgpID0+IHtcbiAgICAgIGNvbnN0IHN0YXJ0ID0gbm93ICsgaWR4ICogMC4xNDtcbiAgICAgIGNvbnN0IG9zYyA9IGN0eC5jcmVhdGVPc2NpbGxhdG9yKCk7XG4gICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIG9zYy50eXBlID0gJ3RyaWFuZ2xlJztcbiAgICAgIG9zYy5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoZnJlcSwgc3RhcnQpO1xuICAgICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lKDAuMDAxLCBzdGFydCk7XG4gICAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMC4xNCwgc3RhcnQgKyAwLjAyKTtcbiAgICAgIGdhaW4uZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAxLCBzdGFydCArIDAuMzYpO1xuICAgICAgb3NjLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3Qob3V0KTtcbiAgICAgIG9zYy5zdGFydChzdGFydCk7XG4gICAgICBvc2Muc3RvcChzdGFydCArIDAuMzgpO1xuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIGRpc3Bvc2UoKTogdm9pZCB7XG4gICAgdHJ5IHtcbiAgICAgIHRoaXMuaHVtT3NjPy5zdG9wKCk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBpZ25vcmVcbiAgICB9XG4gICAgdGhpcy5odW1Pc2MgPSBudWxsO1xuICAgIHRoaXMuaHVtR2FpbiA9IG51bGw7XG4gICAgdGhpcy5odW1GaWx0ZXIgPSBudWxsO1xuICAgIHRoaXMuYXVkaW8uZGlzcG9zZSgpO1xuICB9XG59XG4iLCAiaW1wb3J0IFBoYXNlciBmcm9tICdwaGFzZXInO1xuaW1wb3J0IHsgR0FURV9BTkNIT1JTLCBOZXBocm9uTGF5b3V0LCB0eXBlIFZlYzIgfSBmcm9tICcuL25lcGhyb25QYXRoJztcbmltcG9ydCB7IEdBVEVfTEVWRUxfTEFCRUxTLCBOZXBocm9uU2ltdWxhdGlvbiB9IGZyb20gJy4vc2ltdWxhdGlvbic7XG5pbXBvcnQgdHlwZSB7IEdhdGVJZCwgU29sdXRlVHlwZSB9IGZyb20gJy4vdHlwZXMnO1xuXG5jb25zdCBTT0xVVEVfQ09MT1JTOiBSZWNvcmQ8U29sdXRlVHlwZSwgeyBoZXg6IG51bWJlcjsgY3NzOiBzdHJpbmc7IGtleTogc3RyaW5nIH0+ID0ge1xuICB3YXRlcjogeyBoZXg6IDB4MzhlOGZmLCBjc3M6ICcjMzhlOGZmJywga2V5OiAnZG90X3dhdGVyJyB9LFxuICBnbHVjb3NlOiB7IGhleDogMHhmZmJlM2IsIGNzczogJyNmZmJlM2InLCBrZXk6ICdkb3RfZ2x1Y29zZScgfSxcbiAgc2FsdDogeyBoZXg6IDB4M2VmZmE4LCBjc3M6ICcjM2VmZmE4Jywga2V5OiAnZG90X3NhbHQnIH0sXG4gIHRveGluOiB7IGhleDogMHhmZjNlYTUsIGNzczogJyNmZjNlYTUnLCBrZXk6ICdkb3RfdG94aW4nIH0sXG59O1xuXG5leHBvcnQgaW50ZXJmYWNlIEdhbWVTY2VuZUNhbGxiYWNrcyB7XG4gIG9uU2ltRXZlbnRzOiAoKSA9PiB2b2lkO1xuICBvbkh1ZFN5bmM6ICgpID0+IHZvaWQ7XG4gIG9uR2F0ZUNsaWNrZWQ6IChnYXRlOiBHYXRlSWQpID0+IHZvaWQ7XG59XG5cbmV4cG9ydCBjbGFzcyBHYW1lU2NlbmUgZXh0ZW5kcyBQaGFzZXIuU2NlbmUge1xuICBwdWJsaWMgc2ltITogTmVwaHJvblNpbXVsYXRpb247XG4gIHByaXZhdGUgY2FsbGJhY2tzITogR2FtZVNjZW5lQ2FsbGJhY2tzO1xuXG4gIHByaXZhdGUgbGF5b3V0ITogTmVwaHJvbkxheW91dDtcbiAgcHJpdmF0ZSBiZ0dmeCE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBjYXBpbGxhcnlHZnghOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgdHVidWxlR2Z4ITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIGZ4R2Z4ITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIGxhYmVsT2JqZWN0czogUGhhc2VyLkdhbWVPYmplY3RzLlRleHRbXSA9IFtdO1xuICBwcml2YXRlIGdhdGVMYWJlbHM6IFJlY29yZDxHYXRlSWQsIFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0PiA9IHt9IGFzIFJlY29yZDxcbiAgICBHYXRlSWQsXG4gICAgUGhhc2VyLkdhbWVPYmplY3RzLlRleHRcbiAgPjtcbiAgcHJpdmF0ZSBnYXRlWm9uZXM6IFJlY29yZDxHYXRlSWQsIFBoYXNlci5HYW1lT2JqZWN0cy5ab25lPiA9IHt9IGFzIFJlY29yZDxcbiAgICBHYXRlSWQsXG4gICAgUGhhc2VyLkdhbWVPYmplY3RzLlpvbmVcbiAgPjtcblxuICBwcml2YXRlIGRvdFBvb2w6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZVtdID0gW107XG4gIHByaXZhdGUgZmxvd09mZnNldCA9IDA7XG4gIHByaXZhdGUgaHVkU3luY1RpbWVyID0gMDtcbiAgcHJpdmF0ZSByZXNpemVIYW5kbGVyPzogKGdhbWVTaXplOiBQaGFzZXIuU3RydWN0cy5TaXplKSA9PiB2b2lkO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHN1cGVyKHsga2V5OiAnR2FtZVNjZW5lJyB9KTtcbiAgfVxuXG4gIHB1YmxpYyBiaW5kRXh0ZXJuYWwoc2ltOiBOZXBocm9uU2ltdWxhdGlvbiwgY2FsbGJhY2tzOiBHYW1lU2NlbmVDYWxsYmFja3MpOiB2b2lkIHtcbiAgICB0aGlzLnNpbSA9IHNpbTtcbiAgICB0aGlzLmNhbGxiYWNrcyA9IGNhbGxiYWNrcztcbiAgfVxuXG4gIHB1YmxpYyBjcmVhdGUoKTogdm9pZCB7XG4gICAgdGhpcy5lbnN1cmVHbG93VGV4dHVyZXMoKTtcblxuICAgIGNvbnN0IHcgPSB0aGlzLnNjYWxlLndpZHRoO1xuICAgIGNvbnN0IGggPSB0aGlzLnNjYWxlLmhlaWdodDtcbiAgICB0aGlzLmxheW91dCA9IG5ldyBOZXBocm9uTGF5b3V0KHcsIGgpO1xuXG4gICAgdGhpcy5iZ0dmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoMCk7XG4gICAgdGhpcy5jYXBpbGxhcnlHZnggPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDEpO1xuICAgIHRoaXMudHVidWxlR2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCgyKTtcbiAgICB0aGlzLmZ4R2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCg2KTtcblxuICAgIC8vIFByZS1hbGxvY2F0ZSBnbG93aW5nIHNvbHV0ZSBzcHJpdGUgcG9vbCAoYWRkaXRpdmUgYmxlbmRpbmcgZm9yIGNyaXNwIGJpb2x1bWluZXNjZW50IGRvdHMpXG4gICAgdGhpcy5kb3RQb29sID0gW107XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCAxNDA7IGkrKykge1xuICAgICAgY29uc3QgaW1nID0gdGhpcy5hZGRcbiAgICAgICAgLmltYWdlKC0xMDAsIC0xMDAsICdkb3Rfd2F0ZXInKVxuICAgICAgICAuc2V0RGVwdGgoNSlcbiAgICAgICAgLnNldEJsZW5kTW9kZShQaGFzZXIuQmxlbmRNb2Rlcy5BREQpXG4gICAgICAgIC5zZXRWaXNpYmxlKGZhbHNlKTtcbiAgICAgIHRoaXMuZG90UG9vbC5wdXNoKGltZyk7XG4gICAgfVxuXG4gICAgdGhpcy5jcmVhdGVMYWJlbHNBbmRHYXRlWm9uZXMoKTtcbiAgICB0aGlzLnJlZHJhd1N0YXRpY1NjZW5lKCk7XG5cbiAgICB0aGlzLnJlc2l6ZUhhbmRsZXIgPSAoZ2FtZVNpemU6IFBoYXNlci5TdHJ1Y3RzLlNpemUpID0+IHtcbiAgICAgIGlmICghdGhpcy5sYXlvdXQgfHwgIXRoaXMuYmdHZngpIHJldHVybjtcbiAgICAgIHRoaXMubGF5b3V0LnJlc2l6ZShnYW1lU2l6ZS53aWR0aCwgZ2FtZVNpemUuaGVpZ2h0KTtcbiAgICAgIHRoaXMucmVwb3NpdGlvbkxhYmVsc0FuZEdhdGVab25lcygpO1xuICAgICAgdGhpcy5yZWRyYXdTdGF0aWNTY2VuZSgpO1xuICAgIH07XG4gICAgdGhpcy5zY2FsZS5vbigncmVzaXplJywgdGhpcy5yZXNpemVIYW5kbGVyKTtcblxuICAgIHRoaXMuZXZlbnRzLm9uY2UoJ3NodXRkb3duJywgKCkgPT4ge1xuICAgICAgaWYgKHRoaXMucmVzaXplSGFuZGxlcikge1xuICAgICAgICB0aGlzLnNjYWxlLm9mZigncmVzaXplJywgdGhpcy5yZXNpemVIYW5kbGVyKTtcbiAgICAgICAgdGhpcy5yZXNpemVIYW5kbGVyID0gdW5kZWZpbmVkO1xuICAgICAgfVxuICAgICAgdGhpcy5sYWJlbE9iamVjdHMgPSBbXTtcbiAgICAgIHRoaXMuZG90UG9vbCA9IFtdO1xuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBlbnN1cmVHbG93VGV4dHVyZXMoKTogdm9pZCB7XG4gICAgKE9iamVjdC5rZXlzKFNPTFVURV9DT0xPUlMpIGFzIFNvbHV0ZVR5cGVbXSkuZm9yRWFjaCgodHlwZSkgPT4ge1xuICAgICAgY29uc3QgeyBrZXksIGNzcyB9ID0gU09MVVRFX0NPTE9SU1t0eXBlXTtcbiAgICAgIGlmICh0aGlzLnRleHR1cmVzLmV4aXN0cyhrZXkpKSByZXR1cm47XG4gICAgICBjb25zdCBzaXplID0gMzI7XG4gICAgICBjb25zdCBjYW52YXNUZXggPSB0aGlzLnRleHR1cmVzLmNyZWF0ZUNhbnZhcyhrZXksIHNpemUsIHNpemUpO1xuICAgICAgaWYgKCFjYW52YXNUZXgpIHJldHVybjtcbiAgICAgIGNvbnN0IGN0eCA9IGNhbnZhc1RleC5nZXRDb250ZXh0KCk7XG4gICAgICBjb25zdCBncmFkID0gY3R4LmNyZWF0ZVJhZGlhbEdyYWRpZW50KHNpemUgLyAyLCBzaXplIC8gMiwgMSwgc2l6ZSAvIDIsIHNpemUgLyAyLCBzaXplIC8gMik7XG4gICAgICBncmFkLmFkZENvbG9yU3RvcCgwLCAnI2ZmZmZmZicpO1xuICAgICAgZ3JhZC5hZGRDb2xvclN0b3AoMC4yOCwgY3NzKTtcbiAgICAgIGdyYWQuYWRkQ29sb3JTdG9wKDAuNjUsIGNzcyArICc2NicpO1xuICAgICAgZ3JhZC5hZGRDb2xvclN0b3AoMSwgY3NzICsgJzAwJyk7XG4gICAgICBjdHguZmlsbFN0eWxlID0gZ3JhZDtcbiAgICAgIGN0eC5maWxsUmVjdCgwLCAwLCBzaXplLCBzaXplKTtcbiAgICAgIGNhbnZhc1RleC5yZWZyZXNoKCk7XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIGNyZWF0ZUxhYmVsc0FuZEdhdGVab25lcygpOiB2b2lkIHtcbiAgICB0aGlzLmxhYmVsT2JqZWN0cyA9IFtdO1xuICAgIGNvbnN0IGxhYmVsU3R5bGU6IFBoYXNlci5UeXBlcy5HYW1lT2JqZWN0cy5UZXh0LlRleHRTdHlsZSA9IHtcbiAgICAgIGZvbnRGYW1pbHk6ICdcIkNoYWtyYSBQZXRjaFwiLCBzYW5zLXNlcmlmJyxcbiAgICAgIGZvbnRTaXplOiAnMTJweCcsXG4gICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgIGNvbG9yOiAnIzg4YjRjYycsXG4gICAgICBiYWNrZ3JvdW5kQ29sb3I6ICcjMDcxMzFmY2MnLFxuICAgICAgcGFkZGluZzogeyB4OiA2LCB5OiAyIH0sXG4gICAgfTtcblxuICAgIGNvbnN0IHJlZ2lvbnMgPSBbXG4gICAgICAnR0xPTUVSVUxVUycsXG4gICAgICAnUFJPWElNQUwgVFVCVUxFJyxcbiAgICAgICdMT09QIE9GIEhFTkxFJyxcbiAgICAgICdESVNUQUwgVFVCVUxFJyxcbiAgICAgICdCTEFEREVSIE9VVExFVCcsXG4gICAgXTtcbiAgICBmb3IgKGNvbnN0IHR4dCBvZiByZWdpb25zKSB7XG4gICAgICBjb25zdCB0ID0gdGhpcy5hZGQudGV4dCgwLCAwLCB0eHQsIGxhYmVsU3R5bGUpLnNldE9yaWdpbigwLjUpLnNldERlcHRoKDcpO1xuICAgICAgdGhpcy5sYWJlbE9iamVjdHMucHVzaCh0KTtcbiAgICB9XG5cbiAgICBmb3IgKGNvbnN0IGFuY2hvciBvZiBHQVRFX0FOQ0hPUlMpIHtcbiAgICAgIGNvbnN0IGd0ID0gdGhpcy5hZGRcbiAgICAgICAgLnRleHQoMCwgMCwgYCR7YW5jaG9yLnNob3J0TGFiZWx9OiBOT1JNYCwge1xuICAgICAgICAgIGZvbnRGYW1pbHk6ICdcIlNwYWNlIE1vbm9cIiwgbW9ub3NwYWNlJyxcbiAgICAgICAgICBmb250U2l6ZTogJzExcHgnLFxuICAgICAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgICAgIGNvbG9yOiBhbmNob3IuY3NzQ29sb3IsXG4gICAgICAgICAgYmFja2dyb3VuZENvbG9yOiAnIzA1MTAxYWU2JyxcbiAgICAgICAgICBwYWRkaW5nOiB7IHg6IDYsIHk6IDMgfSxcbiAgICAgICAgfSlcbiAgICAgICAgLnNldE9yaWdpbigwLjUpXG4gICAgICAgIC5zZXREZXB0aCg4KTtcbiAgICAgIHRoaXMuZ2F0ZUxhYmVsc1thbmNob3IuaWRdID0gZ3Q7XG5cbiAgICAgIGNvbnN0IHpvbmUgPSB0aGlzLmFkZFxuICAgICAgICAuem9uZSgwLCAwLCA2OCwgNjgpXG4gICAgICAgIC5zZXREZXB0aCg5KVxuICAgICAgICAuc2V0SW50ZXJhY3RpdmUoeyB1c2VIYW5kQ3Vyc29yOiB0cnVlIH0pO1xuICAgICAgem9uZS5vbigncG9pbnRlcmRvd24nLCAoKSA9PiB7XG4gICAgICAgIGlmICh0aGlzLnNpbS5zY3JlZW4gPT09ICdwbGF5aW5nJyAmJiAhdGhpcy5zaW0ucGF1c2VkKSB7XG4gICAgICAgICAgdGhpcy5jYWxsYmFja3Mub25HYXRlQ2xpY2tlZChhbmNob3IuaWQpO1xuICAgICAgICB9XG4gICAgICB9KTtcbiAgICAgIHRoaXMuZ2F0ZVpvbmVzW2FuY2hvci5pZF0gPSB6b25lO1xuICAgIH1cblxuICAgIHRoaXMucmVwb3NpdGlvbkxhYmVsc0FuZEdhdGVab25lcygpO1xuICB9XG5cbiAgcHJpdmF0ZSByZXBvc2l0aW9uTGFiZWxzQW5kR2F0ZVpvbmVzKCk6IHZvaWQge1xuICAgIGNvbnN0IEwgPSB0aGlzLmxheW91dDtcbiAgICBjb25zdCBjb21wYWN0ID0gdGhpcy5zY2FsZS53aWR0aCA8IDY4MCB8fCB0aGlzLnNjYWxlLmhlaWdodCA8IDQ2MDtcbiAgICBjb25zdCBmb250U2l6ZSA9IGNvbXBhY3QgPyAnMTBweCcgOiAnMTJweCc7XG5cbiAgICBjb25zdCBwb3NpdGlvbnM6IFZlYzJbXSA9IFtcbiAgICAgIHsgeDogTC5sZWZ0ICsgMC4wOCAqIEwud2lkdGgsIHk6IEwudG9wICsgMC4xNCAqIEwuaGVpZ2h0IH0sIC8vIEdsb21lcnVsdXNcbiAgICAgIHsgeDogTC5sZWZ0ICsgMC4yOCAqIEwud2lkdGgsIHk6IEwudG9wICsgMC4wOSAqIEwuaGVpZ2h0IH0sIC8vIFByb3hpbWFsXG4gICAgICB7IHg6IEwubGVmdCArIDAuNTEgKiBMLndpZHRoLCB5OiBMLnRvcCArIDAuOTQgKiBMLmhlaWdodCB9LCAvLyBMb29wIG9mIEhlbmxlXG4gICAgICB7IHg6IEwubGVmdCArIDAuNzQgKiBMLndpZHRoLCB5OiBMLnRvcCArIDAuMDkgKiBMLmhlaWdodCB9LCAvLyBEaXN0YWxcbiAgICAgIHsgeDogTC5sZWZ0ICsgMC44OSAqIEwud2lkdGgsIHk6IEwudG9wICsgMC45NSAqIEwuaGVpZ2h0IH0sIC8vIEJsYWRkZXJcbiAgICBdO1xuXG4gICAgdGhpcy5sYWJlbE9iamVjdHMuZm9yRWFjaCgobGJsLCBpZHgpID0+IHtcbiAgICAgIGxibC5zZXRGb250U2l6ZShmb250U2l6ZSk7XG4gICAgICBsYmwuc2V0UG9zaXRpb24ocG9zaXRpb25zW2lkeF0ueCwgcG9zaXRpb25zW2lkeF0ueSk7XG4gICAgfSk7XG5cbiAgICBmb3IgKGNvbnN0IGFuY2hvciBvZiBHQVRFX0FOQ0hPUlMpIHtcbiAgICAgIGNvbnN0IHMgPSBMLnNhbXBsZUF0KGFuY2hvci50KTtcbiAgICAgIGNvbnN0IG9mZnNldERpc3QgPSBMLnR1YnVsZVJhZGl1cyArIChjb21wYWN0ID8gMzAgOiA0MCk7XG4gICAgICBjb25zdCBseCA9IHMueCArIHMubnggKiBhbmNob3IuY2FwaWxsYXJ5U2lkZSAqIG9mZnNldERpc3Q7XG4gICAgICBjb25zdCBseSA9IHMueSArIHMubnkgKiBhbmNob3IuY2FwaWxsYXJ5U2lkZSAqIG9mZnNldERpc3Q7XG4gICAgICB0aGlzLmdhdGVMYWJlbHNbYW5jaG9yLmlkXS5zZXRQb3NpdGlvbihseCwgbHkpO1xuICAgICAgdGhpcy5nYXRlTGFiZWxzW2FuY2hvci5pZF0uc2V0Rm9udFNpemUoY29tcGFjdCA/ICc5cHgnIDogJzExcHgnKTtcbiAgICAgIHRoaXMuZ2F0ZVpvbmVzW2FuY2hvci5pZF0uc2V0UG9zaXRpb24ocy54LCBzLnkpO1xuICAgICAgY29uc3QgaGl0U2l6ZSA9IE1hdGgubWF4KDU0LCBMLnR1YnVsZVJhZGl1cyAqIDMuNCk7XG4gICAgICB0aGlzLmdhdGVab25lc1thbmNob3IuaWRdLnNldFNpemUoaGl0U2l6ZSwgaGl0U2l6ZSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSByZWRyYXdTdGF0aWNTY2VuZSgpOiB2b2lkIHtcbiAgICBjb25zdCB3ID0gdGhpcy5zY2FsZS53aWR0aDtcbiAgICBjb25zdCBoID0gdGhpcy5zY2FsZS5oZWlnaHQ7XG5cbiAgICAvLyAxLiBDbGVhbiBtZWRpY2FsLWxhYiBkYXJrIGJhY2tncm91bmQgd2l0aCBzdWJ0bGUgY29vcmRpbmF0ZSBncmlkXG4gICAgdGhpcy5iZ0dmeC5jbGVhcigpO1xuICAgIHRoaXMuYmdHZnguZmlsbFN0eWxlKDB4MDYxMDFhLCAxKTtcbiAgICB0aGlzLmJnR2Z4LmZpbGxSZWN0KDAsIDAsIHcsIGgpO1xuXG4gICAgLy8gU3VidGxlIHNjaWVudGlmaWMgYmx1ZXByaW50IGdyaWRcbiAgICBjb25zdCBncmlkU3RlcCA9IE1hdGgubWF4KDI4LCBNYXRoLnJvdW5kKE1hdGgubWluKHcsIGgpIC8gMTgpKTtcbiAgICB0aGlzLmJnR2Z4LmxpbmVTdHlsZSgxLCAweDEwMjgzZCwgMC40NSk7XG4gICAgZm9yIChsZXQgeCA9IGdyaWRTdGVwOyB4IDwgdzsgeCArPSBncmlkU3RlcCkge1xuICAgICAgdGhpcy5iZ0dmeC5saW5lQmV0d2Vlbih4LCAwLCB4LCBoKTtcbiAgICB9XG4gICAgZm9yIChsZXQgeSA9IGdyaWRTdGVwOyB5IDwgaDsgeSArPSBncmlkU3RlcCkge1xuICAgICAgdGhpcy5iZ0dmeC5saW5lQmV0d2VlbigwLCB5LCB3LCB5KTtcbiAgICB9XG5cbiAgICAvLyBTdWJ0bGUgcmFkaWFsIHNwb3RsaWdodCBhcm91bmQgdGhlIG5lcGhyb24gY2VudGVyXG4gICAgY29uc3QgY3ggPSB0aGlzLmxheW91dC5sZWZ0ICsgdGhpcy5sYXlvdXQud2lkdGggKiAwLjU7XG4gICAgY29uc3QgY3kgPSB0aGlzLmxheW91dC50b3AgKyB0aGlzLmxheW91dC5oZWlnaHQgKiAwLjU7XG4gICAgY29uc3QgcmFkID0gTWF0aC5tYXgodGhpcy5sYXlvdXQud2lkdGgsIHRoaXMubGF5b3V0LmhlaWdodCkgKiAwLjYyO1xuICAgIHRoaXMuYmdHZnguZmlsbFN0eWxlKDB4MGIyNTNjLCAwLjI0KTtcbiAgICB0aGlzLmJnR2Z4LmZpbGxDaXJjbGUoY3gsIGN5LCByYWQpO1xuICAgIHRoaXMuYmdHZnguZmlsbFN0eWxlKDB4MGYzMjRkLCAwLjE2KTtcbiAgICB0aGlzLmJnR2Z4LmZpbGxDaXJjbGUoY3gsIGN5LCByYWQgKiAwLjYyKTtcbiAgfVxuXG4gIHB1YmxpYyB1cGRhdGUoX3RpbWU6IG51bWJlciwgZGVsdGE6IG51bWJlcik6IHZvaWQge1xuICAgIGlmICghdGhpcy5zaW0pIHJldHVybjtcbiAgICBjb25zdCBkdCA9IE1hdGgubWluKDAuMDUsIGRlbHRhIC8gMTAwMCk7XG4gICAgdGhpcy5zaW0uc3RlcChkdCk7XG4gICAgdGhpcy5jYWxsYmFja3Mub25TaW1FdmVudHMoKTtcblxuICAgIGNvbnN0IGZsb3dTcGVlZCA9XG4gICAgICB0aGlzLnNpbS5zY3JlZW4gPT09ICdwbGF5aW5nJ1xuICAgICAgICA/IDAuMDggKyB0aGlzLnNpbS5maWx0cmF0aW9uUHJlc3N1cmUgKiAwLjE4XG4gICAgICAgIDogMC4xMDtcbiAgICB0aGlzLmZsb3dPZmZzZXQgPSAodGhpcy5mbG93T2Zmc2V0ICsgZHQgKiBmbG93U3BlZWQpICUgMTtcblxuICAgIHRoaXMucmVuZGVyRHluYW1pY05lcGhyb24oKTtcblxuICAgIHRoaXMuaHVkU3luY1RpbWVyICs9IGR0O1xuICAgIGlmICh0aGlzLmh1ZFN5bmNUaW1lciA+PSAwLjA0NSkge1xuICAgICAgdGhpcy5odWRTeW5jVGltZXIgPSAwO1xuICAgICAgdGhpcy5jYWxsYmFja3Mub25IdWRTeW5jKCk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHRyaWdnZXJCeXBhc3NDYW1lcmFTaGFrZSgpOiB2b2lkIHtcbiAgICB0aGlzLmNhbWVyYXMubWFpbi5zaGFrZSgzMjAsIDAuMDA4KTtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyRHluYW1pY05lcGhyb24oKTogdm9pZCB7XG4gICAgY29uc3QgTCA9IHRoaXMubGF5b3V0O1xuICAgIGNvbnN0IHB0cyA9IEwuZ2V0VHVidWxlUG9pbnRzKCk7XG4gICAgY29uc3QgciA9IEwudHVidWxlUmFkaXVzO1xuICAgIGNvbnN0IHByZXNzdXJlTm9ybSA9IE1hdGgubWluKDEsIHRoaXMuc2ltLnR1YnVsYXJQcmVzc3VyZSAvIDEwMCk7XG5cbiAgICAvLyAxLiBQZXJpdHVidWxhciBDYXBpbGxhcnkgTmV0d29yayAocHVsc2luZyBjcmltc29uLWNvcmFsIGJsb29kIHZlc3NlbHMpXG4gICAgdGhpcy5jYXBpbGxhcnlHZnguY2xlYXIoKTtcbiAgICBjb25zdCBjYXBHbG93ID0gMC4yNiArIHRoaXMuc2ltLmNhcGlsbGFyeVB1bHNlICogMC40MjtcbiAgICBmb3IgKGNvbnN0IGJyYW5jaCBvZiBMLmNhcGlsbGFyeUJyYW5jaGVzKSB7XG4gICAgICB0aGlzLnN0cm9rZVBvbHlsaW5lKHRoaXMuY2FwaWxsYXJ5R2Z4LCBicmFuY2gsIHIgKiAwLjk1LCAweDhlMWYzYSwgY2FwR2xvdyAqIDAuNDUpO1xuICAgICAgdGhpcy5zdHJva2VQb2x5bGluZSh0aGlzLmNhcGlsbGFyeUdmeCwgYnJhbmNoLCByICogMC40MiwgMHhlODQ4NmMsIDAuMzUgKyB0aGlzLnNpbS5jYXBpbGxhcnlQdWxzZSAqIDAuNDUpO1xuICAgIH1cblxuICAgIC8vIDIuIEVtZXJnZW5jeSBCeXBhc3MgUGlwZSAoZGFzaGVkIGdsb3dpbmcgd2FybmluZyBzaHVudClcbiAgICBjb25zdCBieXBhc3NBY3RpdmUgPSB0aGlzLnNpbS5ieXBhc3NGbGFzaCA+IDAuMDIgfHwgcHJlc3N1cmVOb3JtID4gMC44MDtcbiAgICBjb25zdCBieXBhc3NDb2xvciA9IHRoaXMuc2ltLmJ5cGFzc0ZsYXNoID4gMC4wNSA/IDB4ZmY0NDY2IDogcHJlc3N1cmVOb3JtID4gMC44MCA/IDB4ZmY5ZDNiIDogMHgyYTRhNjQ7XG4gICAgY29uc3QgYnlwYXNzQWxwaGEgPSB0aGlzLnNpbS5ieXBhc3NGbGFzaCA+IDAuMDUgPyAwLjkyIDogcHJlc3N1cmVOb3JtID4gMC44MCA/IDAuNTUgOiAwLjMwO1xuICAgIHRoaXMuc3Ryb2tlUG9seWxpbmUoXG4gICAgICB0aGlzLmNhcGlsbGFyeUdmeCxcbiAgICAgIEwuYnlwYXNzUG9pbnRzLFxuICAgICAgdGhpcy5zaW0uYnlwYXNzRmxhc2ggPiAwLjA1ID8gciAqIDAuNzIgOiByICogMC4zNCxcbiAgICAgIGJ5cGFzc0NvbG9yLFxuICAgICAgYnlwYXNzQWxwaGFcbiAgICApO1xuXG4gICAgLy8gMy4gTmVwaHJvbiBUdWJ1bGUgV2FsbHMgKGdsb3dpbmcgb3V0ZXIgaGFsbyArIGNyaXNwIGN5YW4vYW1iZXIgdmVjdG9yIHdhbGxzICsgZGFyayBsdW1lbilcbiAgICB0aGlzLnR1YnVsZUdmeC5jbGVhcigpO1xuICAgIGNvbnN0IHdhbGxDb2xvciA9XG4gICAgICBwcmVzc3VyZU5vcm0gPiAwLjgyID8gMHhmZjVhNWEgOiBwcmVzc3VyZU5vcm0gPiAwLjY1ID8gMHhmZmIzNDcgOiAweDJlYzhmZjtcblxuICAgIC8vIE91dGVyIGFtYmllbnQgZ2xvd1xuICAgIHRoaXMuc3Ryb2tlUG9seWxpbmUodGhpcy50dWJ1bGVHZngsIHB0cywgciAqIDIuNTUsIHdhbGxDb2xvciwgMC4xNCArIHByZXNzdXJlTm9ybSAqIDAuMTIpO1xuICAgIC8vIENyaXNwIG1lbWJyYW5lIHJpbVxuICAgIHRoaXMuc3Ryb2tlUG9seWxpbmUodGhpcy50dWJ1bGVHZngsIHB0cywgciAqIDIuMTIsIHdhbGxDb2xvciwgMC44Mik7XG4gICAgLy8gRGFyayBpbm5lciBmbHVpZCBsdW1lblxuICAgIHRoaXMuc3Ryb2tlUG9seWxpbmUodGhpcy50dWJ1bGVHZngsIHB0cywgciAqIDEuNzIsIDB4MDcxOTI5LCAwLjk2KTtcbiAgICAvLyBJbm5lciBzdWJ0bGUgZmx1aWQgc2hlZW5cbiAgICB0aGlzLnN0cm9rZVBvbHlsaW5lKHRoaXMudHVidWxlR2Z4LCBwdHMsIHIgKiAxLjI1LCAweDBkMzA0YSwgMC40NSk7XG5cbiAgICAvLyBBbmltYXRlZCBmbG93IGNoZXZyb25zIGluc2lkZSB0aGUgdHVidWxlXG4gICAgY29uc3QgY2hldnJvbkNvdW50ID0gMTY7XG4gICAgdGhpcy50dWJ1bGVHZngubGluZVN0eWxlKDIsIHdhbGxDb2xvciwgMC4zNCk7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBjaGV2cm9uQ291bnQ7IGkrKykge1xuICAgICAgY29uc3QgdCA9IChpIC8gY2hldnJvbkNvdW50ICsgdGhpcy5mbG93T2Zmc2V0KSAlIDE7XG4gICAgICBjb25zdCBzID0gTC5zYW1wbGVBdCh0KTtcbiAgICAgIGNvbnN0IHN6ID0gciAqIDAuNDI7XG4gICAgICBjb25zdCB0aXBYID0gcy54ICsgcy50eCAqIHN6O1xuICAgICAgY29uc3QgdGlwWSA9IHMueSArIHMudHkgKiBzejtcbiAgICAgIGNvbnN0IGIxeCA9IHMueCAtIHMudHggKiBzeiAqIDAuNTUgKyBzLm54ICogc3ogKiAwLjc1O1xuICAgICAgY29uc3QgYjF5ID0gcy55IC0gcy50eSAqIHN6ICogMC41NSArIHMubnkgKiBzeiAqIDAuNzU7XG4gICAgICBjb25zdCBiMnggPSBzLnggLSBzLnR4ICogc3ogKiAwLjU1IC0gcy5ueCAqIHN6ICogMC43NTtcbiAgICAgIGNvbnN0IGIyeSA9IHMueSAtIHMudHkgKiBzeiAqIDAuNTUgLSBzLm55ICogc3ogKiAwLjc1O1xuICAgICAgdGhpcy50dWJ1bGVHZnguYmVnaW5QYXRoKCk7XG4gICAgICB0aGlzLnR1YnVsZUdmeC5tb3ZlVG8oYjF4LCBiMXkpO1xuICAgICAgdGhpcy50dWJ1bGVHZngubGluZVRvKHRpcFgsIHRpcFkpO1xuICAgICAgdGhpcy50dWJ1bGVHZngubGluZVRvKGIyeCwgYjJ5KTtcbiAgICAgIHRoaXMudHVidWxlR2Z4LnN0cm9rZVBhdGgoKTtcbiAgICB9XG5cbiAgICAvLyBHbG9tZXJ1bHVzIC8gQm93bWFuJ3MgQ2Fwc3VsZSBub2RlICh0b3AtbGVmdClcbiAgICBjb25zdCBnbG9tID0gTC5nZXRHbG9tZXJ1bHVzQ2VudGVyKCk7XG4gICAgY29uc3QgZ2xvbVIgPSByICogMS45NTtcbiAgICB0aGlzLnR1YnVsZUdmeC5maWxsU3R5bGUoMHgwYzI0MzgsIDEpO1xuICAgIHRoaXMudHVidWxlR2Z4LmZpbGxDaXJjbGUoZ2xvbS54LCBnbG9tLnksIGdsb21SKTtcbiAgICB0aGlzLnR1YnVsZUdmeC5saW5lU3R5bGUoMywgMHgzOGU4ZmYsIDAuOSk7XG4gICAgdGhpcy50dWJ1bGVHZnguc3Ryb2tlQ2lyY2xlKGdsb20ueCwgZ2xvbS55LCBnbG9tUik7XG4gICAgLy8gSW5uZXIgY2FwaWxsYXJ5IGtub3QgaW5zaWRlIEdsb21lcnVsdXMgcHVsc2luZyB3aXRoIGZpbHRyYXRpb24gcHJlc3N1cmVcbiAgICBjb25zdCBrbm90UiA9IGdsb21SICogKDAuNDggKyB0aGlzLnNpbS5maWx0cmF0aW9uUHJlc3N1cmUgKiAwLjI0KTtcbiAgICB0aGlzLnR1YnVsZUdmeC5maWxsU3R5bGUoMHhlODQ4NmMsIDAuMzIgKyB0aGlzLnNpbS5maWx0cmF0aW9uUHJlc3N1cmUgKiAwLjM4KTtcbiAgICB0aGlzLnR1YnVsZUdmeC5maWxsQ2lyY2xlKGdsb20ueCwgZ2xvbS55LCBrbm90Uik7XG4gICAgdGhpcy50dWJ1bGVHZngubGluZVN0eWxlKDIsIDB4ZmY2YjhiLCAwLjg4KTtcbiAgICB0aGlzLnR1YnVsZUdmeC5zdHJva2VDaXJjbGUoZ2xvbS54LCBnbG9tLnksIGtub3RSICogMC43NSk7XG5cbiAgICAvLyBCbGFkZGVyIE91dGxldCBub2RlIChib3R0b20tcmlnaHQpXG4gICAgY29uc3QgYmxhZCA9IEwuZ2V0QmxhZGRlckNlbnRlcigpO1xuICAgIGNvbnN0IGJsYWRSID0gciAqIDEuNDU7XG4gICAgdGhpcy50dWJ1bGVHZnguZmlsbFN0eWxlKDB4MTQwZDI2LCAwLjk2KTtcbiAgICB0aGlzLnR1YnVsZUdmeC5maWxsQ2lyY2xlKGJsYWQueCwgYmxhZC55LCBibGFkUik7XG4gICAgY29uc3QgYmxhZEdsb3cgPSB0aGlzLnNpbS5ieXBhc3NGbGFzaCA+IDAuMDUgPyAweGZmNDQ2NiA6IDB4YzY1Y2ZmO1xuICAgIHRoaXMudHVidWxlR2Z4LmxpbmVTdHlsZSgzLCBibGFkR2xvdywgMC43NSArIHRoaXMuc2ltLmJsYWRkZXJQdWxzZSAqIDAuMjUpO1xuICAgIHRoaXMudHVidWxlR2Z4LnN0cm9rZUNpcmNsZShibGFkLngsIGJsYWQueSwgYmxhZFIpO1xuXG4gICAgLy8gNC4gRlggTGF5ZXI6IEdhdGVzLCBCbG9ja2FnZXMsIENoZW1pY2FsIEZsdXNoIFdhdmUsIEJ5cGFzcyBTdXJnZVxuICAgIHRoaXMuZnhHZnguY2xlYXIoKTtcblxuICAgIC8vIFNlbGVjdGl2ZSBSZWFic29ycHRpb24gR2F0ZXNcbiAgICBmb3IgKGNvbnN0IGFuY2hvciBvZiBHQVRFX0FOQ0hPUlMpIHtcbiAgICAgIGNvbnN0IHMgPSBMLnNhbXBsZUF0KGFuY2hvci50KTtcbiAgICAgIGNvbnN0IGxldmVsID0gdGhpcy5zaW0uZ2F0ZXNbYW5jaG9yLmlkXTtcbiAgICAgIGNvbnN0IGdhdGVSID0gciAqIDEuMzg7XG5cbiAgICAgIC8vIFVwZGF0ZSBmbG9hdGluZyBnYXRlIGxhYmVsIHRleHRcbiAgICAgIHRoaXMuZ2F0ZUxhYmVsc1thbmNob3IuaWRdLnNldFRleHQoYCR7YW5jaG9yLnNob3J0TGFiZWx9OiAke0dBVEVfTEVWRUxfTEFCRUxTW2xldmVsXX1gKTtcblxuICAgICAgLy8gQ2FwaWxsYXJ5IHJlYWJzb3JwdGlvbiBicmlkZ2UgYXJyb3dzIChtb3JlIGxpbmVzID0gaGlnaGVyIGdhdGUgbGV2ZWwpXG4gICAgICBjb25zdCBicmlkZ2VMaW5lcyA9IGxldmVsICsgMTtcbiAgICAgIGZvciAobGV0IGIgPSAwOyBiIDwgYnJpZGdlTGluZXM7IGIrKykge1xuICAgICAgICBjb25zdCBzcHJlYWQgPSAoYiAtIChicmlkZ2VMaW5lcyAtIDEpICogMC41KSAqIDc7XG4gICAgICAgIGNvbnN0IHN4ID0gcy54ICsgcy50eCAqIHNwcmVhZCArIHMubnggKiBhbmNob3IuY2FwaWxsYXJ5U2lkZSAqIChyICogMC44NSk7XG4gICAgICAgIGNvbnN0IHN5ID0gcy55ICsgcy50eSAqIHNwcmVhZCArIHMubnkgKiBhbmNob3IuY2FwaWxsYXJ5U2lkZSAqIChyICogMC44NSk7XG4gICAgICAgIGNvbnN0IGV4ID0gcy54ICsgcy50eCAqIHNwcmVhZCArIHMubnggKiBhbmNob3IuY2FwaWxsYXJ5U2lkZSAqIChyICogMS44NSk7XG4gICAgICAgIGNvbnN0IGV5ID0gcy55ICsgcy50eSAqIHNwcmVhZCArIHMubnkgKiBhbmNob3IuY2FwaWxsYXJ5U2lkZSAqIChyICogMS44NSk7XG4gICAgICAgIHRoaXMuZnhHZngubGluZVN0eWxlKDIuNSwgYW5jaG9yLmNvbG9yLCAwLjM1ICsgbGV2ZWwgKiAwLjMpO1xuICAgICAgICB0aGlzLmZ4R2Z4LmxpbmVCZXR3ZWVuKHN4LCBzeSwgZXgsIGV5KTtcbiAgICAgIH1cblxuICAgICAgLy8gR2F0ZSByaW5nIGFyb3VuZCB0dWJ1bGVcbiAgICAgIHRoaXMuZnhHZngubGluZVN0eWxlKDMuNSwgYW5jaG9yLmNvbG9yLCAwLjQgKyBsZXZlbCAqIDAuMyk7XG4gICAgICB0aGlzLmZ4R2Z4LnN0cm9rZUNpcmNsZShzLngsIHMueSwgZ2F0ZVIpO1xuICAgICAgaWYgKGxldmVsID09PSAyKSB7XG4gICAgICAgIHRoaXMuZnhHZngubGluZVN0eWxlKDEuNSwgYW5jaG9yLmNvbG9yLCAwLjM1KTtcbiAgICAgICAgdGhpcy5meEdmeC5zdHJva2VDaXJjbGUocy54LCBzLnksIGdhdGVSICsgNSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gVG94aWMgQmxvY2thZ2VzIChwdWxzaW5nIG1hZ2VudGEtdmlvbGV0IGNsb3RzIGluc2lkZSBEaXN0YWwgVHVidWxlKVxuICAgIGZvciAoY29uc3QgYiBvZiB0aGlzLnNpbS5ibG9ja2FnZXMpIHtcbiAgICAgIGNvbnN0IHMgPSBMLnNhbXBsZUF0KGIudCk7XG4gICAgICBjb25zdCBwdWxzZSA9IDEgKyBNYXRoLnNpbihiLnB1bHNlUGhhc2UpICogMC4xNjtcbiAgICAgIGNvbnN0IGNsb3RSID0gciAqICgwLjY1ICsgYi5zZXZlcml0eSAqIDAuNDUpICogcHVsc2U7XG4gICAgICB0aGlzLmZ4R2Z4LmZpbGxTdHlsZSgweGZmMmU4OCwgMC4zMik7XG4gICAgICB0aGlzLmZ4R2Z4LmZpbGxDaXJjbGUocy54LCBzLnksIGNsb3RSICogMS40NSk7XG4gICAgICB0aGlzLmZ4R2Z4LmZpbGxTdHlsZSgweGIwMTg2OCwgMC45KTtcbiAgICAgIHRoaXMuZnhHZnguZmlsbENpcmNsZShzLngsIHMueSwgY2xvdFIpO1xuICAgICAgdGhpcy5meEdmeC5saW5lU3R5bGUoMiwgMHhmZjgwYzgsIDAuOTUpO1xuICAgICAgdGhpcy5meEdmeC5zdHJva2VDaXJjbGUocy54LCBzLnksIGNsb3RSICogMC44KTtcbiAgICB9XG5cbiAgICAvLyBIaWdoLUZsb3cgQ2hlbWljYWwgRmx1c2ggV2F2ZVxuICAgIGlmICh0aGlzLnNpbS5mbHVzaFdhdmVUID49IDAgJiYgdGhpcy5zaW0uZmx1c2hXYXZlVCA8PSAxLjA0KSB7XG4gICAgICBjb25zdCBzID0gTC5zYW1wbGVBdChNYXRoLm1pbigxLCB0aGlzLnNpbS5mbHVzaFdhdmVUKSk7XG4gICAgICB0aGlzLmZ4R2Z4LmZpbGxTdHlsZSgweDcwZmZmZiwgMC4zMik7XG4gICAgICB0aGlzLmZ4R2Z4LmZpbGxDaXJjbGUocy54LCBzLnksIHIgKiAyLjQpO1xuICAgICAgdGhpcy5meEdmeC5saW5lU3R5bGUoNCwgMHhmZmZmZmYsIDAuOTUpO1xuICAgICAgdGhpcy5meEdmeC5zdHJva2VDaXJjbGUocy54LCBzLnksIHIgKiAxLjUpO1xuICAgIH1cblxuICAgIC8vIEVtZXJnZW5jeSBCeXBhc3MgU3VyZ2UgUGFydGljbGVzIGFsb25nIGJ5cGFzcyBwaXBlXG4gICAgaWYgKGJ5cGFzc0FjdGl2ZSAmJiB0aGlzLnNpbS5ieXBhc3NGbGFzaCA+IDAuMDUpIHtcbiAgICAgIGNvbnN0IGJwID0gTC5ieXBhc3NQb2ludHM7XG4gICAgICBmb3IgKGxldCBrID0gMDsgayA8IDEwOyBrKyspIHtcbiAgICAgICAgY29uc3QgaWR4ID0gTWF0aC5mbG9vcigoKGsgLyAxMCArICgxIC0gdGhpcy5zaW0uYnlwYXNzRmxhc2gpICogMS40KSAlIDEpICogKGJwLmxlbmd0aCAtIDEpKTtcbiAgICAgICAgY29uc3QgcCA9IGJwW2lkeF07XG4gICAgICAgIHRoaXMuZnhHZnguZmlsbFN0eWxlKDB4ZmY1NTc3LCB0aGlzLnNpbS5ieXBhc3NGbGFzaCAqIDAuOSk7XG4gICAgICAgIHRoaXMuZnhHZnguZmlsbENpcmNsZShwLngsIHAueSwgciAqIDAuNDgpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIDUuIFJlbmRlciBHbG93aW5nIFNvbHV0ZSBEb3RzXG4gICAgY29uc3QgY291bnQgPSBNYXRoLm1pbih0aGlzLnNpbS5wYXJ0aWNsZXMubGVuZ3RoLCB0aGlzLmRvdFBvb2wubGVuZ3RoKTtcbiAgICBjb25zdCBiYXNlU2NhbGUgPSBNYXRoLm1heCgwLjQ1LCBNYXRoLm1pbigwLjg4LCByIC8gMjApKTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IHRoaXMuZG90UG9vbC5sZW5ndGg7IGkrKykge1xuICAgICAgY29uc3Qgc3ByaXRlID0gdGhpcy5kb3RQb29sW2ldO1xuICAgICAgaWYgKGkgPj0gY291bnQpIHtcbiAgICAgICAgc3ByaXRlLnNldFZpc2libGUoZmFsc2UpO1xuICAgICAgICBjb250aW51ZTtcbiAgICAgIH1cblxuICAgICAgY29uc3QgcCA9IHRoaXMuc2ltLnBhcnRpY2xlc1tpXTtcbiAgICAgIGNvbnN0IHMgPSBMLnNhbXBsZUF0KHAudCk7XG4gICAgICBjb25zdCBsYXQgPSBwLmxhbmUgKiByICogMC42MjtcbiAgICAgIGxldCBweCA9IHMueCArIHMubnggKiBsYXQ7XG4gICAgICBsZXQgcHkgPSBzLnkgKyBzLm55ICogbGF0O1xuXG4gICAgICBsZXQgYWxwaGEgPSAwLjk1O1xuICAgICAgbGV0IHNjYWxlID0gYmFzZVNjYWxlO1xuXG4gICAgICBpZiAocC5yZWFic29yYmluZykge1xuICAgICAgICBjb25zdCBhbmNob3IgPSBHQVRFX0FOQ0hPUlMuZmluZCgoZykgPT4gZy5pZCA9PT0gcC50eXBlKSA/PyBHQVRFX0FOQ0hPUlNbMF07XG4gICAgICAgIGNvbnN0IHB1bGwgPSBwLnJlYWJzb3JiUHJvZ3Jlc3MgKiByICogMi41ICogYW5jaG9yLmNhcGlsbGFyeVNpZGU7XG4gICAgICAgIHB4ICs9IHMubnggKiBwdWxsO1xuICAgICAgICBweSArPSBzLm55ICogcHVsbDtcbiAgICAgICAgYWxwaGEgPSBNYXRoLm1heCgwLCAxIC0gcC5yZWFic29yYlByb2dyZXNzKTtcbiAgICAgICAgc2NhbGUgPSBiYXNlU2NhbGUgKiAoMSArIHAucmVhYnNvcmJQcm9ncmVzcyAqIDAuNDUpO1xuICAgICAgfSBlbHNlIGlmIChwLnR5cGUgPT09ICd0b3hpbicpIHtcbiAgICAgICAgc2NhbGUgPSBiYXNlU2NhbGUgKiAxLjEyO1xuICAgICAgfVxuXG4gICAgICBjb25zdCB0ZXhLZXkgPSBTT0xVVEVfQ09MT1JTW3AudHlwZV0ua2V5O1xuICAgICAgaWYgKHNwcml0ZS50ZXh0dXJlLmtleSAhPT0gdGV4S2V5KSB7XG4gICAgICAgIHNwcml0ZS5zZXRUZXh0dXJlKHRleEtleSk7XG4gICAgICB9XG4gICAgICBzcHJpdGUuc2V0UG9zaXRpb24ocHgsIHB5KS5zZXRTY2FsZShzY2FsZSkuc2V0QWxwaGEoYWxwaGEpLnNldFZpc2libGUodHJ1ZSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBzdHJva2VQb2x5bGluZShcbiAgICBnZng6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcyxcbiAgICBwb2ludHM6IFZlYzJbXSxcbiAgICBsaW5lV2lkdGg6IG51bWJlcixcbiAgICBjb2xvcjogbnVtYmVyLFxuICAgIGFscGhhOiBudW1iZXJcbiAgKTogdm9pZCB7XG4gICAgaWYgKHBvaW50cy5sZW5ndGggPCAyKSByZXR1cm47XG4gICAgZ2Z4LmxpbmVTdHlsZShsaW5lV2lkdGgsIGNvbG9yLCBhbHBoYSk7XG4gICAgZ2Z4LmJlZ2luUGF0aCgpO1xuICAgIGdmeC5tb3ZlVG8ocG9pbnRzWzBdLngsIHBvaW50c1swXS55KTtcbiAgICBmb3IgKGxldCBpID0gMTsgaSA8IHBvaW50cy5sZW5ndGg7IGkrKykge1xuICAgICAgZ2Z4LmxpbmVUbyhwb2ludHNbaV0ueCwgcG9pbnRzW2ldLnkpO1xuICAgIH1cbiAgICBnZnguc3Ryb2tlUGF0aCgpO1xuICB9XG59XG4iLCAiaW1wb3J0IHR5cGUgeyBHYXRlSWQgfSBmcm9tICcuL3R5cGVzJztcblxuZXhwb3J0IGludGVyZmFjZSBWZWMyIHtcbiAgeDogbnVtYmVyO1xuICB5OiBudW1iZXI7XG59XG5cbmV4cG9ydCBpbnRlcmZhY2UgUGF0aFNhbXBsZSB7XG4gIHg6IG51bWJlcjtcbiAgeTogbnVtYmVyO1xuICB0eDogbnVtYmVyOyAvLyB1bml0IHRhbmdlbnQgeFxuICB0eTogbnVtYmVyOyAvLyB1bml0IHRhbmdlbnQgeVxuICBueDogbnVtYmVyOyAvLyB1bml0IG5vcm1hbCB4XG4gIG55OiBudW1iZXI7IC8vIHVuaXQgbm9ybWFsIHlcbn1cblxuZXhwb3J0IGludGVyZmFjZSBHYXRlQW5jaG9yIHtcbiAgaWQ6IEdhdGVJZDtcbiAgdDogbnVtYmVyO1xuICBsYWJlbDogc3RyaW5nO1xuICBzaG9ydExhYmVsOiBzdHJpbmc7XG4gIGNvbG9yOiBudW1iZXI7XG4gIGNzc0NvbG9yOiBzdHJpbmc7XG4gIC8qKiBOb3JtYWwgc2lkZSAoKzEgb3IgLTEpIHRvd2FyZCBjYXBpbGxhcnkgdmVzc2VsICovXG4gIGNhcGlsbGFyeVNpZGU6IG51bWJlcjtcbn1cblxuZXhwb3J0IGNvbnN0IEdBVEVfQU5DSE9SUzogR2F0ZUFuY2hvcltdID0gW1xuICB7XG4gICAgaWQ6ICdnbHVjb3NlJyxcbiAgICB0OiAwLjE3LFxuICAgIGxhYmVsOiAnR0xVQ09TRSBHQVRFJyxcbiAgICBzaG9ydExhYmVsOiAnR0xVQ09TRScsXG4gICAgY29sb3I6IDB4ZmZiZTNiLFxuICAgIGNzc0NvbG9yOiAnI2ZmYmUzYicsXG4gICAgY2FwaWxsYXJ5U2lkZTogMSxcbiAgfSxcbiAge1xuICAgIGlkOiAnd2F0ZXInLFxuICAgIHQ6IDAuMzYsXG4gICAgbGFiZWw6ICdXQVRFUiBHQVRFJyxcbiAgICBzaG9ydExhYmVsOiAnV0FURVInLFxuICAgIGNvbG9yOiAweDM4ZThmZixcbiAgICBjc3NDb2xvcjogJyMzOGU4ZmYnLFxuICAgIGNhcGlsbGFyeVNpZGU6IDEsXG4gIH0sXG4gIHtcbiAgICBpZDogJ3NhbHQnLFxuICAgIHQ6IDAuNTcsXG4gICAgbGFiZWw6ICdTQUxUIEdBVEUnLFxuICAgIHNob3J0TGFiZWw6ICdTQUxUUycsXG4gICAgY29sb3I6IDB4M2VmZmE4LFxuICAgIGNzc0NvbG9yOiAnIzNlZmZhOCcsXG4gICAgY2FwaWxsYXJ5U2lkZTogMSxcbiAgfSxcbl07XG5cbi8qKlxuICogTm9ybWFsaXplZCBbMC4uMV0gYW5hdG9taWNhbCB3YXlwb2ludHMgZm9yIHRoZSBuZXBocm9uIHNwbGluZTpcbiAqIDAuMDA6IEdsb21lcnVsdXMgLyBCb3dtYW4ncyBDYXBzdWxlICh0b3AtbGVmdClcbiAqIDAuMTQtMC4zNDogUHJveGltYWwgQ29udm9sdXRlZCBUdWJ1bGUgKHVwcGVyLWxlZnQgdG8gY2VudGVyKVxuICogMC4zOC0wLjUyOiBMb29wIG9mIEhlbmxlIGRlc2NlbmRpbmcgbGltYiAoc3dlZXBpbmcgZG93bilcbiAqIDAuNTItMC41NjogTG9vcCBvZiBIZW5sZSBoYWlycGluIGJlbmQgKGJvdHRvbS1jZW50ZXIpXG4gKiAwLjU2LTAuNjk6IExvb3Agb2YgSGVubGUgYXNjZW5kaW5nIGxpbWIgKHJpc2luZyB1cClcbiAqIDAuNzAtMC44NDogRGlzdGFsIENvbnZvbHV0ZWQgVHVidWxlICh1cHBlci1yaWdodClcbiAqIDAuODUtMS4wMDogQ29sbGVjdGluZyBEdWN0IC0+IEJsYWRkZXIgKHJpZ2h0IGRlc2NlbmRpbmcgdG8gYm90dG9tLXJpZ2h0KVxuICovXG5jb25zdCBSQVdfQ09OVFJPTF9QT0lOVFM6IFZlYzJbXSA9IFtcbiAgeyB4OiAwLjEwLCB5OiAwLjMwIH0sIC8vIEJvd21hbidzIGNhcHN1bGUgZXhpdFxuICB7IHg6IDAuMTgsIHk6IDAuMTkgfSwgLy8gUENUIGJlbmQgMVxuICB7IHg6IDAuMjcsIHk6IDAuMzEgfSwgLy8gUENUIGJlbmQgMiAoR2x1Y29zZSBHYXRlIH4wLjI0KVxuICB7IHg6IDAuMzcsIHk6IDAuMjAgfSwgLy8gUENUIGJlbmQgM1xuICB7IHg6IDAuNDQsIHk6IDAuMzYgfSwgLy8gRGVzY2VuZGluZyBIZW5sZSB0b3BcbiAgeyB4OiAwLjQ1LCB5OiAwLjYyIH0sIC8vIERlc2NlbmRpbmcgSGVubGUgbWlkIChXYXRlciBHYXRlIH4wLjQ1KVxuICB7IHg6IDAuNDcsIHk6IDAuODUgfSwgLy8gSGVubGUgYm90dG9tIGxlZnRcbiAgeyB4OiAwLjU1LCB5OiAwLjg1IH0sIC8vIEhlbmxlIGJvdHRvbSByaWdodFxuICB7IHg6IDAuNTcsIHk6IDAuNjAgfSwgLy8gQXNjZW5kaW5nIEhlbmxlIG1pZCAoU2FsdCBHYXRlIH4wLjYyKVxuICB7IHg6IDAuNTksIHk6IDAuMjYgfSwgLy8gQXNjZW5kaW5nIEhlbmxlIHRvcFxuICB7IHg6IDAuNjksIHk6IDAuMTggfSwgLy8gRENUIGJlbmQgMVxuICB7IHg6IDAuNzcsIHk6IDAuMzIgfSwgLy8gRENUIGJlbmQgMiAoYmxvY2thZ2Ugem9uZSlcbiAgeyB4OiAwLjg1LCB5OiAwLjI0IH0sIC8vIENvbGxlY3RpbmcgZHVjdCBqdW5jdGlvblxuICB7IHg6IDAuODgsIHk6IDAuNTAgfSwgLy8gQ29sbGVjdGluZyBkdWN0IG1pZFxuICB7IHg6IDAuODksIHk6IDAuODMgfSwgLy8gQmxhZGRlciBvdXRsZXRcbl07XG5cbi8qKiBFbWVyZ2VuY3kgYnlwYXNzIHNodW50IGZyb20gR2xvbWVydWx1cyBkaXJlY3RseSB0byBCbGFkZGVyICovXG5jb25zdCBSQVdfQllQQVNTX1BPSU5UUzogVmVjMltdID0gW1xuICB7IHg6IDAuMTAsIHk6IDAuMzYgfSxcbiAgeyB4OiAwLjE0LCB5OiAwLjY2IH0sXG4gIHsgeDogMC4zMCwgeTogMC45MCB9LFxuICB7IHg6IDAuNjYsIHk6IDAuOTIgfSxcbiAgeyB4OiAwLjg2LCB5OiAwLjg0IH0sXG5dO1xuXG4vKiogU3Vycm91bmRpbmcgcGVyaXR1YnVsYXIgY2FwaWxsYXJ5IG5ldHdvcmsgcGF0aHMgKG5vcm1hbGl6ZWQpICovXG5jb25zdCBSQVdfQ0FQSUxMQVJZX0JSQU5DSEVTOiBWZWMyW11bXSA9IFtcbiAgW1xuICAgIHsgeDogMC4wMywgeTogMC4xOCB9LFxuICAgIHsgeDogMC4xMiwgeTogMC4xMiB9LFxuICAgIHsgeDogMC4yOCwgeTogMC4xMyB9LFxuICAgIHsgeDogMC40MCwgeTogMC4xMiB9LFxuICAgIHsgeDogMC41MiwgeTogMC4xNiB9LFxuICAgIHsgeDogMC42NiwgeTogMC4xMCB9LFxuICAgIHsgeDogMC44MCwgeTogMC4xNCB9LFxuICBdLFxuICBbXG4gICAgeyB4OiAwLjM4LCB5OiAwLjQ0IH0sXG4gICAgeyB4OiAwLjM2LCB5OiAwLjY4IH0sXG4gICAgeyB4OiAwLjQxLCB5OiAwLjkxIH0sXG4gICAgeyB4OiAwLjU5LCB5OiAwLjkxIH0sXG4gICAgeyB4OiAwLjY1LCB5OiAwLjY0IH0sXG4gICAgeyB4OiAwLjY2LCB5OiAwLjQwIH0sXG4gIF0sXG4gIFtcbiAgICB7IHg6IDAuMTksIHk6IDAuNDAgfSxcbiAgICB7IHg6IDAuMzMsIHk6IDAuNDIgfSxcbiAgICB7IHg6IDAuNTEsIHk6IDAuNDggfSxcbiAgICB7IHg6IDAuNTEsIHk6IDAuNzUgfSxcbiAgXSxcbl07XG5cbmZ1bmN0aW9uIGNhdG11bGxSb20ocDA6IG51bWJlciwgcDE6IG51bWJlciwgcDI6IG51bWJlciwgcDM6IG51bWJlciwgdDogbnVtYmVyKTogbnVtYmVyIHtcbiAgY29uc3QgdDIgPSB0ICogdDtcbiAgY29uc3QgdDMgPSB0MiAqIHQ7XG4gIHJldHVybiAoXG4gICAgMC41ICpcbiAgICAoMiAqIHAxICtcbiAgICAgICgtcDAgKyBwMikgKiB0ICtcbiAgICAgICgyICogcDAgLSA1ICogcDEgKyA0ICogcDIgLSBwMykgKiB0MiArXG4gICAgICAoLXAwICsgMyAqIHAxIC0gMyAqIHAyICsgcDMpICogdDMpXG4gICk7XG59XG5cbmZ1bmN0aW9uIHNhbXBsZVNwbGluZVBvaW50cyhjdHJsOiBWZWMyW10sIHN1YmRpdmlzaW9uc1BlclNlZzogbnVtYmVyKTogVmVjMltdIHtcbiAgY29uc3QgcHRzOiBWZWMyW10gPSBbXTtcbiAgY29uc3QgbiA9IGN0cmwubGVuZ3RoO1xuICBmb3IgKGxldCBpID0gMDsgaSA8IG4gLSAxOyBpKyspIHtcbiAgICBjb25zdCBwMCA9IGN0cmxbTWF0aC5tYXgoMCwgaSAtIDEpXTtcbiAgICBjb25zdCBwMSA9IGN0cmxbaV07XG4gICAgY29uc3QgcDIgPSBjdHJsW2kgKyAxXTtcbiAgICBjb25zdCBwMyA9IGN0cmxbTWF0aC5taW4obiAtIDEsIGkgKyAyKV07XG4gICAgZm9yIChsZXQgcyA9IDA7IHMgPCBzdWJkaXZpc2lvbnNQZXJTZWc7IHMrKykge1xuICAgICAgY29uc3QgdSA9IHMgLyBzdWJkaXZpc2lvbnNQZXJTZWc7XG4gICAgICBwdHMucHVzaCh7XG4gICAgICAgIHg6IGNhdG11bGxSb20ocDAueCwgcDEueCwgcDIueCwgcDMueCwgdSksXG4gICAgICAgIHk6IGNhdG11bGxSb20ocDAueSwgcDEueSwgcDIueSwgcDMueSwgdSksXG4gICAgICB9KTtcbiAgICB9XG4gIH1cbiAgcHRzLnB1c2goeyAuLi5jdHJsW24gLSAxXSB9KTtcbiAgcmV0dXJuIHB0cztcbn1cblxuZXhwb3J0IGNsYXNzIE5lcGhyb25MYXlvdXQge1xuICBwdWJsaWMgbGVmdCA9IDA7XG4gIHB1YmxpYyB0b3AgPSAwO1xuICBwdWJsaWMgd2lkdGggPSA4MDA7XG4gIHB1YmxpYyBoZWlnaHQgPSA0NTA7XG4gIHB1YmxpYyB0dWJ1bGVSYWRpdXMgPSAxODtcblxuICBwcml2YXRlIHNhbXBsZXM6IFZlYzJbXSA9IFtdO1xuICBwcml2YXRlIGN1bUxlbmd0aHM6IG51bWJlcltdID0gW107XG4gIHByaXZhdGUgdG90YWxMZW5ndGggPSAxO1xuXG4gIHB1YmxpYyBieXBhc3NQb2ludHM6IFZlYzJbXSA9IFtdO1xuICBwdWJsaWMgY2FwaWxsYXJ5QnJhbmNoZXM6IFZlYzJbXVtdID0gW107XG5cbiAgY29uc3RydWN0b3Iodmlld1c6IG51bWJlciwgdmlld0g6IG51bWJlcikge1xuICAgIHRoaXMucmVzaXplKHZpZXdXLCB2aWV3SCk7XG4gIH1cblxuICBwdWJsaWMgcmVzaXplKHZpZXdXOiBudW1iZXIsIHZpZXdIOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBpc0NvbXBhY3QgPSB2aWV3SCA8IDQ4MCB8fCB2aWV3VyA8IDY0MDtcbiAgICBjb25zdCB0b3BQYWQgPSBpc0NvbXBhY3QgPyA2NiA6IDg2O1xuICAgIGNvbnN0IGJvdHRvbVBhZCA9IGlzQ29tcGFjdCA/IDk4IDogMTI0O1xuICAgIGNvbnN0IHNpZGVQYWQgPSBpc0NvbXBhY3QgPyAxOCA6IDM0O1xuXG4gICAgY29uc3QgYXZhaWxXID0gTWF0aC5tYXgoMjYwLCB2aWV3VyAtIHNpZGVQYWQgKiAyKTtcbiAgICBjb25zdCBhdmFpbEggPSBNYXRoLm1heCgxODAsIHZpZXdIIC0gdG9wUGFkIC0gYm90dG9tUGFkKTtcblxuICAgIC8vIE1haW50YWluIGEgY29tZm9ydGFibGUgYXNwZWN0IHJhdGlvIGZvciB0aGUgbmVwaHJvbiBkaWFncmFtIHdoaWxlIGZpbGxpbmcgdmlld3BvcnQgY2xlYW5seVxuICAgIGNvbnN0IG1heEFzcGVjdCA9IDIuMDU7XG4gICAgY29uc3QgbWluQXNwZWN0ID0gMS4xNTtcbiAgICBsZXQgZHJhd1cgPSBhdmFpbFc7XG4gICAgbGV0IGRyYXdIID0gYXZhaWxIO1xuICAgIGNvbnN0IGFzcGVjdCA9IGF2YWlsVyAvIGF2YWlsSDtcbiAgICBpZiAoYXNwZWN0ID4gbWF4QXNwZWN0KSB7XG4gICAgICBkcmF3VyA9IGF2YWlsSCAqIG1heEFzcGVjdDtcbiAgICB9IGVsc2UgaWYgKGFzcGVjdCA8IG1pbkFzcGVjdCkge1xuICAgICAgZHJhd0ggPSBhdmFpbFcgLyBtaW5Bc3BlY3Q7XG4gICAgfVxuXG4gICAgdGhpcy53aWR0aCA9IGRyYXdXO1xuICAgIHRoaXMuaGVpZ2h0ID0gZHJhd0g7XG4gICAgdGhpcy5sZWZ0ID0gKHZpZXdXIC0gZHJhd1cpICogMC41O1xuICAgIHRoaXMudG9wID0gdG9wUGFkICsgKGF2YWlsSCAtIGRyYXdIKSAqIDAuNTtcbiAgICB0aGlzLnR1YnVsZVJhZGl1cyA9IE1hdGgubWF4KDExLCBNYXRoLm1pbigyMiwgTWF0aC5taW4oZHJhd1csIGRyYXdIKSAqIDAuMDM2KSk7XG5cbiAgICBjb25zdCBwcm9qZWN0ID0gKHA6IFZlYzIpOiBWZWMyID0+ICh7XG4gICAgICB4OiB0aGlzLmxlZnQgKyBwLnggKiB0aGlzLndpZHRoLFxuICAgICAgeTogdGhpcy50b3AgKyBwLnkgKiB0aGlzLmhlaWdodCxcbiAgICB9KTtcblxuICAgIGNvbnN0IHByb2plY3RlZEN0cmwgPSBSQVdfQ09OVFJPTF9QT0lOVFMubWFwKHByb2plY3QpO1xuICAgIHRoaXMuc2FtcGxlcyA9IHNhbXBsZVNwbGluZVBvaW50cyhwcm9qZWN0ZWRDdHJsLCAxNik7XG5cbiAgICB0aGlzLmN1bUxlbmd0aHMgPSBbMF07XG4gICAgbGV0IGFjYyA9IDA7XG4gICAgZm9yIChsZXQgaSA9IDE7IGkgPCB0aGlzLnNhbXBsZXMubGVuZ3RoOyBpKyspIHtcbiAgICAgIGNvbnN0IGR4ID0gdGhpcy5zYW1wbGVzW2ldLnggLSB0aGlzLnNhbXBsZXNbaSAtIDFdLng7XG4gICAgICBjb25zdCBkeSA9IHRoaXMuc2FtcGxlc1tpXS55IC0gdGhpcy5zYW1wbGVzW2kgLSAxXS55O1xuICAgICAgYWNjICs9IE1hdGguaHlwb3QoZHgsIGR5KTtcbiAgICAgIHRoaXMuY3VtTGVuZ3Rocy5wdXNoKGFjYyk7XG4gICAgfVxuICAgIHRoaXMudG90YWxMZW5ndGggPSBNYXRoLm1heCgxLCBhY2MpO1xuXG4gICAgdGhpcy5ieXBhc3NQb2ludHMgPSBzYW1wbGVTcGxpbmVQb2ludHMoUkFXX0JZUEFTU19QT0lOVFMubWFwKHByb2plY3QpLCAxMCk7XG4gICAgdGhpcy5jYXBpbGxhcnlCcmFuY2hlcyA9IFJBV19DQVBJTExBUllfQlJBTkNIRVMubWFwKChicmFuY2gpID0+XG4gICAgICBzYW1wbGVTcGxpbmVQb2ludHMoYnJhbmNoLm1hcChwcm9qZWN0KSwgMTApXG4gICAgKTtcbiAgfVxuXG4gIHB1YmxpYyBnZXRUdWJ1bGVQb2ludHMoKTogVmVjMltdIHtcbiAgICByZXR1cm4gdGhpcy5zYW1wbGVzO1xuICB9XG5cbiAgcHVibGljIHNhbXBsZUF0KHQ6IG51bWJlcik6IFBhdGhTYW1wbGUge1xuICAgIGNvbnN0IGNsYW1wZWQgPSBNYXRoLm1heCgwLCBNYXRoLm1pbigxLCB0KSk7XG4gICAgY29uc3QgdGFyZ2V0RGlzdCA9IGNsYW1wZWQgKiB0aGlzLnRvdGFsTGVuZ3RoO1xuXG4gICAgLy8gQmluYXJ5IHNlYXJjaCBjdW1MZW5ndGhzXG4gICAgbGV0IGxvID0gMDtcbiAgICBsZXQgaGkgPSB0aGlzLmN1bUxlbmd0aHMubGVuZ3RoIC0gMTtcbiAgICB3aGlsZSAobG8gPCBoaSAtIDEpIHtcbiAgICAgIGNvbnN0IG1pZCA9IChsbyArIGhpKSA+PiAxO1xuICAgICAgaWYgKHRoaXMuY3VtTGVuZ3Roc1ttaWRdIDw9IHRhcmdldERpc3QpIHtcbiAgICAgICAgbG8gPSBtaWQ7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBoaSA9IG1pZDtcbiAgICAgIH1cbiAgICB9XG5cbiAgICBjb25zdCBkMCA9IHRoaXMuY3VtTGVuZ3Roc1tsb107XG4gICAgY29uc3QgZDEgPSB0aGlzLmN1bUxlbmd0aHNbaGldO1xuICAgIGNvbnN0IHNlZ0xlbiA9IE1hdGgubWF4KDAuMDAwMSwgZDEgLSBkMCk7XG4gICAgY29uc3QgYWxwaGEgPSAodGFyZ2V0RGlzdCAtIGQwKSAvIHNlZ0xlbjtcblxuICAgIGNvbnN0IHAwID0gdGhpcy5zYW1wbGVzW2xvXTtcbiAgICBjb25zdCBwMSA9IHRoaXMuc2FtcGxlc1toaV07XG4gICAgY29uc3QgeCA9IHAwLnggKyAocDEueCAtIHAwLngpICogYWxwaGE7XG4gICAgY29uc3QgeSA9IHAwLnkgKyAocDEueSAtIHAwLnkpICogYWxwaGE7XG5cbiAgICBjb25zdCBkeCA9IHAxLnggLSBwMC54O1xuICAgIGNvbnN0IGR5ID0gcDEueSAtIHAwLnk7XG4gICAgY29uc3QgbGVuID0gTWF0aC5oeXBvdChkeCwgZHkpIHx8IDE7XG4gICAgY29uc3QgdHggPSBkeCAvIGxlbjtcbiAgICBjb25zdCB0eSA9IGR5IC8gbGVuO1xuXG4gICAgcmV0dXJuIHtcbiAgICAgIHgsXG4gICAgICB5LFxuICAgICAgdHgsXG4gICAgICB0eSxcbiAgICAgIG54OiAtdHksXG4gICAgICBueTogdHgsXG4gICAgfTtcbiAgfVxuXG4gIHB1YmxpYyBnZXRHbG9tZXJ1bHVzQ2VudGVyKCk6IFZlYzIge1xuICAgIHJldHVybiB7XG4gICAgICB4OiB0aGlzLmxlZnQgKyAwLjA4ICogdGhpcy53aWR0aCxcbiAgICAgIHk6IHRoaXMudG9wICsgMC4zMCAqIHRoaXMuaGVpZ2h0LFxuICAgIH07XG4gIH1cblxuICBwdWJsaWMgZ2V0QmxhZGRlckNlbnRlcigpOiBWZWMyIHtcbiAgICByZXR1cm4ge1xuICAgICAgeDogdGhpcy5sZWZ0ICsgMC44OSAqIHRoaXMud2lkdGgsXG4gICAgICB5OiB0aGlzLnRvcCArIDAuODkgKiB0aGlzLmhlaWdodCxcbiAgICB9O1xuICB9XG5cbiAgcHVibGljIGdldEdhdGVBbmNob3IoaWQ6IEdhdGVJZCk6IEdhdGVBbmNob3Ige1xuICAgIHJldHVybiBHQVRFX0FOQ0hPUlMuZmluZCgoZykgPT4gZy5pZCA9PT0gaWQpID8/IEdBVEVfQU5DSE9SU1swXTtcbiAgfVxufVxuIiwgImltcG9ydCB7IEdBVEVfQU5DSE9SUyB9IGZyb20gJy4vbmVwaHJvblBhdGgnO1xuaW1wb3J0IHR5cGUge1xuICBHYW1lU2NyZWVuLFxuICBHYXRlSWQsXG4gIEdhdGVMZXZlbCxcbiAgTmVwaHJvblRlbGVtZXRyeSxcbiAgUGh5c2lvU3RhdGVDb25maWcsXG4gIFBoeXNpb1N0YXRlSWQsXG4gIFJlYWJzb3JiRmxhc2gsXG4gIFNpbUV2ZW50LFxuICBTb2x1dGVQYXJ0aWNsZSxcbiAgU29sdXRlVHlwZSxcbiAgVG94aWNCbG9ja2FnZSxcbn0gZnJvbSAnLi90eXBlcyc7XG5cbmV4cG9ydCBjb25zdCBHQVRFX1JFQUJTT1JCX1JBVEVTOiBSZWNvcmQ8R2F0ZUxldmVsLCBudW1iZXI+ID0ge1xuICAwOiAwLjE0LCAvLyBMT1dcbiAgMTogMC41OCwgLy8gTk9STVxuICAyOiAwLjk0LCAvLyBISUdIXG59O1xuXG5leHBvcnQgY29uc3QgR0FURV9MRVZFTF9MQUJFTFM6IFJlY29yZDxHYXRlTGV2ZWwsIHN0cmluZz4gPSB7XG4gIDA6ICdMT1cnLFxuICAxOiAnTk9STScsXG4gIDI6ICdISUdIJyxcbn07XG5cbmNvbnN0IFBIWVNJT19TVEFURVM6IFJlY29yZDxQaHlzaW9TdGF0ZUlkLCBQaHlzaW9TdGF0ZUNvbmZpZz4gPSB7XG4gIEJBTEFOQ0VEOiB7XG4gICAgaWQ6ICdCQUxBTkNFRCcsXG4gICAgbGFiZWw6ICdCQUxBTkNFRCBIT01FT1NUQVNJUycsXG4gICAgc2hvcnRIaW50OiAnU3RlYWR5IGJsb29kIGZsb3cgXHUyMDE0IGtlZXAgR2x1Y29zZSBISUdILCBXYXRlciAmIFNhbHQgTk9STS4nLFxuICAgIGFjY2VudENvbG9yOiAnIzM4ZThmZicsXG4gICAgZHVyYXRpb246IDE4LFxuICAgIHNwYXduV2VpZ2h0czogeyB3YXRlcjogMC40MCwgZ2x1Y29zZTogMC4yMCwgc2FsdDogMC4yMiwgdG94aW46IDAuMTggfSxcbiAgICBoeWRyYXRpb25EcmlmdDogLTAuNjUsXG4gICAgcHJlc3N1cmVGYWN0b3I6IDEuMCxcbiAgICB0b3hpbkRyaWZ0OiAxLjM1LFxuICAgIHBoRHJpZnQ6IDAuMCxcbiAgICBmbG93TXVsdGlwbGllcjogMS4wLFxuICB9LFxuICBERVNFUlRfSElLRToge1xuICAgIGlkOiAnREVTRVJUX0hJS0UnLFxuICAgIGxhYmVsOiAnREVTRVJUIEhJS0UgXHUwMEI3IERFSFlEUkFUSU9OJyxcbiAgICBzaG9ydEhpbnQ6ICdXYXRlciBzY2FyY2UgJiBwcmVzc3VyZSBzcGlrZXMgZmFzdCBcdTIwMTQgV2F0ZXIgSElHSCwgbG93ZXIgUHJlc3N1cmUhJyxcbiAgICBhY2NlbnRDb2xvcjogJyNmZjk2MzgnLFxuICAgIGR1cmF0aW9uOiAyNCxcbiAgICBzcGF3bldlaWdodHM6IHsgd2F0ZXI6IDAuMjUsIGdsdWNvc2U6IDAuMjAsIHNhbHQ6IDAuMjgsIHRveGluOiAwLjI3IH0sXG4gICAgaHlkcmF0aW9uRHJpZnQ6IC0zLjIsXG4gICAgcHJlc3N1cmVGYWN0b3I6IDEuNTUsXG4gICAgdG94aW5EcmlmdDogMS44LFxuICAgIHBoRHJpZnQ6IC0wLjAwOCxcbiAgICBmbG93TXVsdGlwbGllcjogMC45MixcbiAgfSxcbiAgRUxFQ1RST0xZVEVfU1BJS0U6IHtcbiAgICBpZDogJ0VMRUNUUk9MWVRFX1NQSUtFJyxcbiAgICBsYWJlbDogJ0VMRUNUUk9MWVRFIE1JTkVSQUwgU1BJS0UnLFxuICAgIHNob3J0SGludDogJ01pbmVyYWwgc3VyZ2UhIERyb3AgU0FMVCBHQVRFIHRvIExPVyB0byBwcm90ZWN0IEJsb29kIHBIIScsXG4gICAgYWNjZW50Q29sb3I6ICcjM2VmZmE4JyxcbiAgICBkdXJhdGlvbjogMjAsXG4gICAgc3Bhd25XZWlnaHRzOiB7IHdhdGVyOiAwLjI2LCBnbHVjb3NlOiAwLjEyLCBzYWx0OiAwLjQ0LCB0b3hpbjogMC4xOCB9LFxuICAgIGh5ZHJhdGlvbkRyaWZ0OiAtMS4xLFxuICAgIHByZXNzdXJlRmFjdG9yOiAxLjE1LFxuICAgIHRveGluRHJpZnQ6IDEuNSxcbiAgICBwaERyaWZ0OiAwLjAxOCxcbiAgICBmbG93TXVsdGlwbGllcjogMS4xOCxcbiAgfSxcbiAgSEVBVllfV0FURVI6IHtcbiAgICBpZDogJ0hFQVZZX1dBVEVSJyxcbiAgICBsYWJlbDogJ0hFQVZZIFdBVEVSIElOVEFLRScsXG4gICAgc2hvcnRIaW50OiAnT3Zlci1oeWRyYXRpb24gcmlzayEgRHJvcCBXQVRFUiBHQVRFIHRvIExPVyAmIHJhaXNlIFByZXNzdXJlIScsXG4gICAgYWNjZW50Q29sb3I6ICcjNGRhOGZmJyxcbiAgICBkdXJhdGlvbjogMjQsXG4gICAgc3Bhd25XZWlnaHRzOiB7IHdhdGVyOiAwLjU2LCBnbHVjb3NlOiAwLjE0LCBzYWx0OiAwLjE0LCB0b3hpbjogMC4xNiB9LFxuICAgIGh5ZHJhdGlvbkRyaWZ0OiAzLjEsXG4gICAgcHJlc3N1cmVGYWN0b3I6IDAuODUsXG4gICAgdG94aW5EcmlmdDogMS4yNSxcbiAgICBwaERyaWZ0OiAtMC4wMDYsXG4gICAgZmxvd011bHRpcGxpZXI6IDEuMjgsXG4gIH0sXG59O1xuXG5jb25zdCBTVEFURV9TRVFVRU5DRTogUGh5c2lvU3RhdGVJZFtdID0gW1xuICAnQkFMQU5DRUQnLFxuICAnREVTRVJUX0hJS0UnLFxuICAnRUxFQ1RST0xZVEVfU1BJS0UnLFxuICAnSEVBVllfV0FURVInLFxuXTtcblxuZXhwb3J0IGNsYXNzIE5lcGhyb25TaW11bGF0aW9uIHtcbiAgcHVibGljIHNjcmVlbjogR2FtZVNjcmVlbiA9ICd0aXRsZSc7XG4gIHB1YmxpYyBwYXVzZWQgPSBmYWxzZTtcblxuICBwdWJsaWMgc2NvcmUgPSAwO1xuICBwdWJsaWMgaGlnaFNjb3JlID0gMDtcbiAgcHVibGljIHRpbWVTdXJ2aXZlZCA9IDA7XG4gIHB1YmxpYyBsaXRlcnNGaWx0ZXJlZCA9IDA7XG5cbiAgcHVibGljIGJsb29kUEggPSA3LjQwO1xuICBwdWJsaWMgaHlkcmF0aW9uID0gNjY7XG4gIHB1YmxpYyB0b3hpbkNsZWFyYW5jZSA9IDgyO1xuICBwdWJsaWMgaW50ZWdyaXR5ID0gMTAwO1xuXG4gIHB1YmxpYyBmaWx0cmF0aW9uUHJlc3N1cmUgPSAwLjUyO1xuICBwdWJsaWMgdHVidWxhclByZXNzdXJlID0gMzY7XG5cbiAgcHVibGljIGdhdGVzOiBSZWNvcmQ8R2F0ZUlkLCBHYXRlTGV2ZWw+ID0ge1xuICAgIGdsdWNvc2U6IDIsXG4gICAgd2F0ZXI6IDEsXG4gICAgc2FsdDogMSxcbiAgfTtcblxuICBwdWJsaWMgZmx1c2hDb29sZG93biA9IDA7XG4gIHB1YmxpYyByZWFkb25seSBmbHVzaE1heENvb2xkb3duID0gMTA7XG4gIHB1YmxpYyBmbHVzaFdhdmVUID0gLTE7XG4gIHB1YmxpYyBieXBhc3NGbGFzaCA9IDA7XG5cbiAgcHVibGljIHBhcnRpY2xlczogU29sdXRlUGFydGljbGVbXSA9IFtdO1xuICBwdWJsaWMgYmxvY2thZ2VzOiBUb3hpY0Jsb2NrYWdlW10gPSBbXTtcbiAgcHVibGljIGZsYXNoZXM6IFJlYWJzb3JiRmxhc2hbXSA9IFtdO1xuXG4gIHB1YmxpYyBwaHlzaW9JbmRleCA9IDA7XG4gIHB1YmxpYyBwaHlzaW9UaW1lciA9IDA7XG4gIHB1YmxpYyB3YXZlTnVtYmVyID0gMTtcbiAgcHVibGljIGNvbWJvTXVsdGlwbGllciA9IDE7XG4gIHB1YmxpYyBzdGF0dXNCYW5uZXIgPSAnU1lTVEVNUyBOT01JTkFMJztcbiAgcHVibGljIHN0YXR1c1RvbmU6ICdvaycgfCAnd2FybicgfCAnZGFuZ2VyJyA9ICdvayc7XG4gIHB1YmxpYyBmYWlsUmVhc29uID0gJyc7XG5cbiAgcHVibGljIGNhcGlsbGFyeVB1bHNlID0gMDtcbiAgcHVibGljIGJsYWRkZXJQdWxzZSA9IDA7XG5cbiAgcHJpdmF0ZSBuZXh0UGFydGljbGVJZCA9IDE7XG4gIHByaXZhdGUgbmV4dEJsb2NrYWdlSWQgPSAxO1xuICBwcml2YXRlIHNwYXduQWNjdW11bGF0b3IgPSAwO1xuICBwcml2YXRlIGJsb2NrYWdlU3Bhd25Db29sZG93biA9IDEyO1xuICBwcml2YXRlIHN0YWJsZVN0cmVhayA9IDA7XG4gIHByaXZhdGUgcGVuZGluZ0V2ZW50czogU2ltRXZlbnRbXSA9IFtdO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHRoaXMuc2VlZEFtYmllbnRQYXJ0aWNsZXMoKTtcbiAgfVxuXG4gIHB1YmxpYyBkcmFpbkV2ZW50cygpOiBTaW1FdmVudFtdIHtcbiAgICBpZiAodGhpcy5wZW5kaW5nRXZlbnRzLmxlbmd0aCA9PT0gMCkgcmV0dXJuIFtdO1xuICAgIGNvbnN0IG91dCA9IHRoaXMucGVuZGluZ0V2ZW50cztcbiAgICB0aGlzLnBlbmRpbmdFdmVudHMgPSBbXTtcbiAgICByZXR1cm4gb3V0O1xuICB9XG5cbiAgcHJpdmF0ZSBlbWl0KGV2OiBTaW1FdmVudCk6IHZvaWQge1xuICAgIHRoaXMucGVuZGluZ0V2ZW50cy5wdXNoKGV2KTtcbiAgfVxuXG4gIHByaXZhdGUgc2VlZEFtYmllbnRQYXJ0aWNsZXMoKTogdm9pZCB7XG4gICAgdGhpcy5wYXJ0aWNsZXMgPSBbXTtcbiAgICBjb25zdCB0eXBlczogU29sdXRlVHlwZVtdID0gWyd3YXRlcicsICdnbHVjb3NlJywgJ3NhbHQnLCAndG94aW4nXTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDI4OyBpKyspIHtcbiAgICAgIHRoaXMucGFydGljbGVzLnB1c2goe1xuICAgICAgICBpZDogdGhpcy5uZXh0UGFydGljbGVJZCsrLFxuICAgICAgICB0eXBlOiB0eXBlc1tpICUgdHlwZXMubGVuZ3RoXSxcbiAgICAgICAgdDogKGkgLyAyOCkgKiAwLjk2LFxuICAgICAgICBsYW5lOiAoTWF0aC5zaW4oaSAqIDIuMykgKiAwLjY1KSxcbiAgICAgICAgc3BlZWRNdWw6IDAuOSArIChpICUgNSkgKiAwLjA1LFxuICAgICAgICBjaGVja2VkR2F0ZXM6IDAsXG4gICAgICAgIHJlYWJzb3JiaW5nOiBmYWxzZSxcbiAgICAgICAgcmVhYnNvcmJQcm9ncmVzczogMCxcbiAgICAgICAgcmVhYnNvcmJTdGFydFg6IDAsXG4gICAgICAgIHJlYWJzb3JiU3RhcnRZOiAwLFxuICAgICAgICByZWFic29yYlRhcmdldFg6IDAsXG4gICAgICAgIHJlYWJzb3JiVGFyZ2V0WTogMCxcbiAgICAgICAgdHJhcHBlZDogZmFsc2UsXG4gICAgICB9KTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgc3RhcnQoKTogdm9pZCB7XG4gICAgdGhpcy5zY3JlZW4gPSAncGxheWluZyc7XG4gICAgdGhpcy5wYXVzZWQgPSBmYWxzZTtcbiAgICB0aGlzLnNjb3JlID0gMDtcbiAgICB0aGlzLnRpbWVTdXJ2aXZlZCA9IDA7XG4gICAgdGhpcy5saXRlcnNGaWx0ZXJlZCA9IDA7XG5cbiAgICB0aGlzLmJsb29kUEggPSA3LjQwO1xuICAgIHRoaXMuaHlkcmF0aW9uID0gNjY7XG4gICAgdGhpcy50b3hpbkNsZWFyYW5jZSA9IDg0O1xuICAgIHRoaXMuaW50ZWdyaXR5ID0gMTAwO1xuXG4gICAgdGhpcy5maWx0cmF0aW9uUHJlc3N1cmUgPSAwLjUyO1xuICAgIHRoaXMudHVidWxhclByZXNzdXJlID0gMzQ7XG5cbiAgICB0aGlzLmdhdGVzID0ge1xuICAgICAgZ2x1Y29zZTogMixcbiAgICAgIHdhdGVyOiAxLFxuICAgICAgc2FsdDogMSxcbiAgICB9O1xuXG4gICAgdGhpcy5mbHVzaENvb2xkb3duID0gMDtcbiAgICB0aGlzLmZsdXNoV2F2ZVQgPSAtMTtcbiAgICB0aGlzLmJ5cGFzc0ZsYXNoID0gMDtcblxuICAgIHRoaXMuYmxvY2thZ2VzID0gW107XG4gICAgdGhpcy5mbGFzaGVzID0gW107XG4gICAgdGhpcy5waHlzaW9JbmRleCA9IDA7XG4gICAgdGhpcy5waHlzaW9UaW1lciA9IFBIWVNJT19TVEFURVNbU1RBVEVfU0VRVUVOQ0VbMF1dLmR1cmF0aW9uO1xuICAgIHRoaXMud2F2ZU51bWJlciA9IDE7XG4gICAgdGhpcy5jb21ib011bHRpcGxpZXIgPSAxO1xuICAgIHRoaXMuc3RhYmxlU3RyZWFrID0gMDtcbiAgICB0aGlzLmJsb2NrYWdlU3Bhd25Db29sZG93biA9IDE0O1xuICAgIHRoaXMuc3RhdHVzQmFubmVyID0gJ0hPTUVPU1RBU0lTIFNUQUJMRSc7XG4gICAgdGhpcy5zdGF0dXNUb25lID0gJ29rJztcbiAgICB0aGlzLmZhaWxSZWFzb24gPSAnJztcbiAgICB0aGlzLnNlZWRBbWJpZW50UGFydGljbGVzKCk7XG4gIH1cblxuICBwdWJsaWMgc2V0UHJlc3N1cmUodmFsOiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLmZpbHRyYXRpb25QcmVzc3VyZSA9IE1hdGgubWF4KDAuMTUsIE1hdGgubWluKDEuMCwgdmFsKSk7XG4gIH1cblxuICBwdWJsaWMgbnVkZ2VQcmVzc3VyZShkZWx0YTogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5zZXRQcmVzc3VyZSh0aGlzLmZpbHRyYXRpb25QcmVzc3VyZSArIGRlbHRhKTtcbiAgfVxuXG4gIHB1YmxpYyBzZXRHYXRlKGdhdGU6IEdhdGVJZCwgbGV2ZWw6IEdhdGVMZXZlbCk6IHZvaWQge1xuICAgIGlmICh0aGlzLmdhdGVzW2dhdGVdID09PSBsZXZlbCkgcmV0dXJuO1xuICAgIHRoaXMuZ2F0ZXNbZ2F0ZV0gPSBsZXZlbDtcbiAgICB0aGlzLmVtaXQoeyB0eXBlOiAnZ2F0ZV9jaGFuZ2UnLCBnYXRlLCBsZXZlbCB9KTtcbiAgfVxuXG4gIHB1YmxpYyBjeWNsZUdhdGUoZ2F0ZTogR2F0ZUlkKTogR2F0ZUxldmVsIHtcbiAgICBjb25zdCBuZXh0ID0gKCh0aGlzLmdhdGVzW2dhdGVdICsgMSkgJSAzKSBhcyBHYXRlTGV2ZWw7XG4gICAgdGhpcy5zZXRHYXRlKGdhdGUsIG5leHQpO1xuICAgIHJldHVybiBuZXh0O1xuICB9XG5cbiAgcHVibGljIHRyaWdnZXJGbHVzaCgpOiBib29sZWFuIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLnBhdXNlZCkgcmV0dXJuIGZhbHNlO1xuICAgIGlmICh0aGlzLmZsdXNoQ29vbGRvd24gPiAwKSByZXR1cm4gZmFsc2U7XG5cbiAgICB0aGlzLmZsdXNoQ29vbGRvd24gPSB0aGlzLmZsdXNoTWF4Q29vbGRvd247XG4gICAgdGhpcy5mbHVzaFdhdmVUID0gMC4wO1xuICAgIHRoaXMuZW1pdCh7IHR5cGU6ICdmbHVzaCcgfSk7XG4gICAgcmV0dXJuIHRydWU7XG4gIH1cblxuICBwdWJsaWMgZ2V0Q3VycmVudFBoeXNpbygpOiBQaHlzaW9TdGF0ZUNvbmZpZyB7XG4gICAgcmV0dXJuIFBIWVNJT19TVEFURVNbU1RBVEVfU0VRVUVOQ0VbdGhpcy5waHlzaW9JbmRleCAlIFNUQVRFX1NFUVVFTkNFLmxlbmd0aF1dO1xuICB9XG5cbiAgcHVibGljIGdldE5leHRQaHlzaW8oKTogUGh5c2lvU3RhdGVDb25maWcge1xuICAgIHJldHVybiBQSFlTSU9fU1RBVEVTW1NUQVRFX1NFUVVFTkNFWyh0aGlzLnBoeXNpb0luZGV4ICsgMSkgJSBTVEFURV9TRVFVRU5DRS5sZW5ndGhdXTtcbiAgfVxuXG4gIHB1YmxpYyBzdGVwKHJhd0R0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBkdCA9IE1hdGgubWluKDAuMDUsIE1hdGgubWF4KDAsIHJhd0R0KSk7XG4gICAgaWYgKGR0IDw9IDApIHJldHVybjtcblxuICAgIHRoaXMuY2FwaWxsYXJ5UHVsc2UgPSBNYXRoLm1heCgwLCB0aGlzLmNhcGlsbGFyeVB1bHNlIC0gZHQgKiAyLjIpO1xuICAgIHRoaXMuYmxhZGRlclB1bHNlID0gTWF0aC5tYXgoMCwgdGhpcy5ibGFkZGVyUHVsc2UgLSBkdCAqIDIuNCk7XG4gICAgdGhpcy5ieXBhc3NGbGFzaCA9IE1hdGgubWF4KDAsIHRoaXMuYnlwYXNzRmxhc2ggLSBkdCAqIDEuNCk7XG5cbiAgICAvLyBVcGRhdGUgcmVhYnNvcnB0aW9uIGZsYXNoZXNcbiAgICBmb3IgKGxldCBpID0gdGhpcy5mbGFzaGVzLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICB0aGlzLmZsYXNoZXNbaV0ubGlmZSAtPSBkdDtcbiAgICAgIGlmICh0aGlzLmZsYXNoZXNbaV0ubGlmZSA8PSAwKSB7XG4gICAgICAgIHRoaXMuZmxhc2hlcy5zcGxpY2UoaSwgMSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gRGVtbyBtb2RlIG9uIHRpdGxlIHNjcmVlblxuICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3RpdGxlJykge1xuICAgICAgdGhpcy5zdGVwRGVtb1BhcnRpY2xlcyhkdCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5wYXVzZWQpIHJldHVybjtcblxuICAgIGNvbnN0IHBoeXNpbyA9IHRoaXMuZ2V0Q3VycmVudFBoeXNpbygpO1xuICAgIGNvbnN0IGRpZmZpY3VsdHlNdWwgPSAxICsgKHRoaXMud2F2ZU51bWJlciAtIDEpICogMC4xNDtcblxuICAgIHRoaXMudGltZVN1cnZpdmVkICs9IGR0O1xuICAgIHRoaXMubGl0ZXJzRmlsdGVyZWQgKz0gZHQgKiAoMC4yOCArIHRoaXMuZmlsdHJhdGlvblByZXNzdXJlICogMC42NSk7XG5cbiAgICAvLyBQaHlzaW9sb2dpY2FsIHN0YXRlIGN5Y2xlIHRpbWVyXG4gICAgdGhpcy5waHlzaW9UaW1lciAtPSBkdDtcbiAgICBpZiAodGhpcy5waHlzaW9UaW1lciA8PSAwKSB7XG4gICAgICB0aGlzLnBoeXNpb0luZGV4ID0gKHRoaXMucGh5c2lvSW5kZXggKyAxKSAlIFNUQVRFX1NFUVVFTkNFLmxlbmd0aDtcbiAgICAgIGlmICh0aGlzLnBoeXNpb0luZGV4ID09PSAwKSB7XG4gICAgICAgIHRoaXMud2F2ZU51bWJlcisrO1xuICAgICAgfVxuICAgICAgY29uc3QgbmV4dENmZyA9IHRoaXMuZ2V0Q3VycmVudFBoeXNpbygpO1xuICAgICAgdGhpcy5waHlzaW9UaW1lciA9IE1hdGgubWF4KDEzLCBuZXh0Q2ZnLmR1cmF0aW9uIC0gKHRoaXMud2F2ZU51bWJlciAtIDEpICogMS4xKTtcbiAgICAgIHRoaXMuZW1pdCh7IHR5cGU6ICdzdGF0ZV9jaGFuZ2UnLCBzdGF0ZUlkOiBuZXh0Q2ZnLmlkIH0pO1xuICAgIH1cblxuICAgIC8vIEZsdXNoIGNvb2xkb3duICYgd2F2ZSB0cmF2ZWxcbiAgICBpZiAodGhpcy5mbHVzaENvb2xkb3duID4gMCkge1xuICAgICAgdGhpcy5mbHVzaENvb2xkb3duID0gTWF0aC5tYXgoMCwgdGhpcy5mbHVzaENvb2xkb3duIC0gZHQpO1xuICAgIH1cbiAgICBpZiAodGhpcy5mbHVzaFdhdmVUID49IDApIHtcbiAgICAgIHRoaXMuZmx1c2hXYXZlVCArPSBkdCAqIDEuMzU7XG4gICAgICAvLyBDbGVhciBibG9ja2FnZXMgYWhlYWQgb2Ygb3IgaGl0IGJ5IHRoZSBmbHVzaCB3YXZlXG4gICAgICBmb3IgKGxldCBpID0gdGhpcy5ibG9ja2FnZXMubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgICAgaWYgKHRoaXMuZmx1c2hXYXZlVCA+PSB0aGlzLmJsb2NrYWdlc1tpXS50IC0gMC4wNCkge1xuICAgICAgICAgIHRoaXMuYmxvY2thZ2VzLnNwbGljZShpLCAxKTtcbiAgICAgICAgICB0aGlzLnRveGluQ2xlYXJhbmNlID0gTWF0aC5taW4oMTAwLCB0aGlzLnRveGluQ2xlYXJhbmNlICsgNyk7XG4gICAgICAgICAgdGhpcy5zY29yZSArPSBNYXRoLnJvdW5kKDg1ICogdGhpcy5jb21ib011bHRpcGxpZXIpO1xuICAgICAgICAgIHRoaXMuZW1pdCh7IHR5cGU6ICdibG9ja2FnZV9jbGVhcicgfSk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICAgIC8vIFN3ZWVwIHRyYXBwZWQgb3IgdG94aW4gcGFydGljbGVzIGZvcndhcmQgcmFwaWRseVxuICAgICAgZm9yIChjb25zdCBwIG9mIHRoaXMucGFydGljbGVzKSB7XG4gICAgICAgIGlmIChNYXRoLmFicyhwLnQgLSB0aGlzLmZsdXNoV2F2ZVQpIDwgMC4xMikge1xuICAgICAgICAgIHAudHJhcHBlZCA9IGZhbHNlO1xuICAgICAgICAgIGlmIChwLnR5cGUgPT09ICd0b3hpbicpIHtcbiAgICAgICAgICAgIHAudCA9IE1hdGgubWluKDAuOTksIHAudCArIGR0ICogMC44NSk7XG4gICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICB9XG4gICAgICAvLyBSZWxpZXZlIHR1YnVsYXIgcHJlc3N1cmUgZHVyaW5nIGZsdXNoXG4gICAgICB0aGlzLnR1YnVsYXJQcmVzc3VyZSA9IE1hdGgubWF4KDE4LCB0aGlzLnR1YnVsYXJQcmVzc3VyZSAtIGR0ICogNDIpO1xuICAgICAgaWYgKHRoaXMuZmx1c2hXYXZlVCA+IDEuMDgpIHtcbiAgICAgICAgdGhpcy5mbHVzaFdhdmVUID0gLTE7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gQmxvY2thZ2Ugc3Bhd25pbmcgaW4gRGlzdGFsIFR1YnVsZVxuICAgIHRoaXMuYmxvY2thZ2VTcGF3bkNvb2xkb3duIC09IGR0O1xuICAgIGlmICh0aGlzLmJsb2NrYWdlU3Bhd25Db29sZG93biA8PSAwICYmIHRoaXMuYmxvY2thZ2VzLmxlbmd0aCA8IDIpIHtcbiAgICAgIGNvbnN0IGxvd0Zsb3dSaXNrID0gdGhpcy5maWx0cmF0aW9uUHJlc3N1cmUgPCAwLjQyID8gMS40IDogMS4wO1xuICAgICAgY29uc3QgdG94aW5SaXNrID0gdGhpcy50b3hpbkNsZWFyYW5jZSA8IDY1ID8gMS4zIDogMS4wO1xuICAgICAgaWYgKE1hdGgucmFuZG9tKCkgPCAwLjU1ICogbG93Rmxvd1Jpc2sgKiB0b3hpblJpc2spIHtcbiAgICAgICAgY29uc3QgdFBvcyA9IDAuNzIgKyBNYXRoLnJhbmRvbSgpICogMC4xMTtcbiAgICAgICAgLy8gQXZvaWQgc3Bhd25pbmcgcmlnaHQgb24gdG9wIG9mIGFub3RoZXIgYmxvY2thZ2VcbiAgICAgICAgY29uc3QgdG9vQ2xvc2UgPSB0aGlzLmJsb2NrYWdlcy5zb21lKChiKSA9PiBNYXRoLmFicyhiLnQgLSB0UG9zKSA8IDAuMDYpO1xuICAgICAgICBpZiAoIXRvb0Nsb3NlKSB7XG4gICAgICAgICAgdGhpcy5ibG9ja2FnZXMucHVzaCh7XG4gICAgICAgICAgICBpZDogdGhpcy5uZXh0QmxvY2thZ2VJZCsrLFxuICAgICAgICAgICAgdDogdFBvcyxcbiAgICAgICAgICAgIHNldmVyaXR5OiAwLjQ1LFxuICAgICAgICAgICAgcHVsc2VQaGFzZTogMCxcbiAgICAgICAgICB9KTtcbiAgICAgICAgICB0aGlzLmVtaXQoeyB0eXBlOiAnYmxvY2thZ2Vfc3Bhd24nIH0pO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgICB0aGlzLmJsb2NrYWdlU3Bhd25Db29sZG93biA9IE1hdGgubWF4KDgsIDE2IC0gdGhpcy53YXZlTnVtYmVyICogMS4yKTtcbiAgICB9XG5cbiAgICBmb3IgKGNvbnN0IGIgb2YgdGhpcy5ibG9ja2FnZXMpIHtcbiAgICAgIGIucHVsc2VQaGFzZSArPSBkdCAqIDQuNTtcbiAgICAgIGIuc2V2ZXJpdHkgPSBNYXRoLm1pbigxLjAsIGIuc2V2ZXJpdHkgKyBkdCAqIDAuMDMyICogZGlmZmljdWx0eU11bCk7XG4gICAgfVxuXG4gICAgLy8gVHVidWxhciBwcmVzc3VyZSBwaHlzaWNzXG4gICAgY29uc3QgYmxvY2thZ2VSZXNpc3RhbmNlID0gdGhpcy5ibG9ja2FnZXMucmVkdWNlKChhY2MsIGIpID0+IGFjYyArIGIuc2V2ZXJpdHkgKiAyNiwgMCk7XG4gICAgY29uc3QgY2xvc2VkR2F0ZURyYWcgPVxuICAgICAgKHRoaXMuZ2F0ZXMud2F0ZXIgPT09IDIgPyA2IDogMCkgK1xuICAgICAgKHRoaXMuZ2F0ZXMuc2FsdCA9PT0gMiA/IDQgOiAwKTtcbiAgICBjb25zdCB0YXJnZXRQcmVzc3VyZSA9XG4gICAgICAoMTYgKyB0aGlzLmZpbHRyYXRpb25QcmVzc3VyZSAqIDY0KSAqIHBoeXNpby5wcmVzc3VyZUZhY3RvciArXG4gICAgICBibG9ja2FnZVJlc2lzdGFuY2UgK1xuICAgICAgY2xvc2VkR2F0ZURyYWc7XG4gICAgY29uc3QgcHJlc3N1cmVMZXJwID0gdGFyZ2V0UHJlc3N1cmUgPiB0aGlzLnR1YnVsYXJQcmVzc3VyZSA/IDEuNTUgOiAyLjE7XG4gICAgdGhpcy50dWJ1bGFyUHJlc3N1cmUgKz0gKHRhcmdldFByZXNzdXJlIC0gdGhpcy50dWJ1bGFyUHJlc3N1cmUpICogTWF0aC5taW4oMSwgZHQgKiBwcmVzc3VyZUxlcnApO1xuICAgIHRoaXMudHVidWxhclByZXNzdXJlID0gTWF0aC5tYXgoOCwgTWF0aC5taW4oMTA0LCB0aGlzLnR1YnVsYXJQcmVzc3VyZSkpO1xuXG4gICAgLy8gRW1lcmdlbmN5IGJ5cGFzcyB0cmlnZ2VyIHdoZW4gdHVidWxhciBwcmVzc3VyZSBoaXRzIDEwMCFcbiAgICBpZiAodGhpcy50dWJ1bGFyUHJlc3N1cmUgPj0gMTAwKSB7XG4gICAgICB0aGlzLnR1YnVsYXJQcmVzc3VyZSA9IDQ0O1xuICAgICAgdGhpcy5ieXBhc3NGbGFzaCA9IDEuMDtcbiAgICAgIHRoaXMuaHlkcmF0aW9uID0gTWF0aC5tYXgoMCwgdGhpcy5oeWRyYXRpb24gLSAxNik7XG4gICAgICB0aGlzLmludGVncml0eSA9IE1hdGgubWF4KDAsIHRoaXMuaW50ZWdyaXR5IC0gMTApO1xuICAgICAgdGhpcy5ibGFkZGVyUHVsc2UgPSAxLjA7XG4gICAgICB0aGlzLnN0YWJsZVN0cmVhayA9IDA7XG4gICAgICB0aGlzLmNvbWJvTXVsdGlwbGllciA9IDE7XG4gICAgICB0aGlzLmVtaXQoeyB0eXBlOiAnYnlwYXNzJyB9KTtcbiAgICB9XG5cbiAgICAvLyBQYXNzaXZlIHBoeXNpb2xvZ2ljYWwgZHJpZnRcbiAgICB0aGlzLmh5ZHJhdGlvbiArPSBwaHlzaW8uaHlkcmF0aW9uRHJpZnQgKiBkdCAqICgwLjkgKyAoZGlmZmljdWx0eU11bCAtIDEpICogMC41KTtcbiAgICB0aGlzLnRveGluQ2xlYXJhbmNlIC09IHBoeXNpby50b3hpbkRyaWZ0ICogZHQgKiBkaWZmaWN1bHR5TXVsO1xuICAgIC8vIFNsaWdodCBuYXR1cmFsIGhvbWVvc3RhdGljIGRyaWZ0IHRvd2FyZCBuZXV0cmFsICsgc3RhdGUgYmlhc1xuICAgIHRoaXMuYmxvb2RQSCArPSAocGh5c2lvLnBoRHJpZnQgKyAoNy40MCAtIHRoaXMuYmxvb2RQSCkgKiAwLjAzKSAqIGR0O1xuXG4gICAgLy8gU3Bhd24gbmV3IHNvbHV0ZXMgYXQgR2xvbWVydWx1cyBiYXNlZCBvbiBmaWx0cmF0aW9uIHByZXNzdXJlXG4gICAgY29uc3Qgc3Bhd25SYXRlID0gKDQuMiArIHRoaXMuZmlsdHJhdGlvblByZXNzdXJlICogMTEuNSkgKiBwaHlzaW8uZmxvd011bHRpcGxpZXI7XG4gICAgdGhpcy5zcGF3bkFjY3VtdWxhdG9yICs9IHNwYXduUmF0ZSAqIGR0O1xuICAgIHdoaWxlICh0aGlzLnNwYXduQWNjdW11bGF0b3IgPj0gMSAmJiB0aGlzLnBhcnRpY2xlcy5sZW5ndGggPCAxMzApIHtcbiAgICAgIHRoaXMuc3Bhd25BY2N1bXVsYXRvciAtPSAxO1xuICAgICAgdGhpcy5zcGF3blNvbHV0ZShwaHlzaW8uc3Bhd25XZWlnaHRzKTtcbiAgICB9XG5cbiAgICAvLyBBZHZhbmNlIHNvbHV0ZXMgYWxvbmcgdGhlIHR1YnVsZVxuICAgIGNvbnN0IGJhc2VTcGVlZCA9ICgwLjA5NSArIHRoaXMuZmlsdHJhdGlvblByZXNzdXJlICogMC4xNzUpICogKDEgLSBNYXRoLm1pbigwLjQ1LCBibG9ja2FnZVJlc2lzdGFuY2UgKiAwLjAxKSk7XG4gICAgZm9yIChsZXQgaSA9IHRoaXMucGFydGljbGVzLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCBwID0gdGhpcy5wYXJ0aWNsZXNbaV07XG4gICAgICBpZiAocC5yZWFic29yYmluZykge1xuICAgICAgICBwLnJlYWJzb3JiUHJvZ3Jlc3MgKz0gZHQgKiAzLjQ7XG4gICAgICAgIGlmIChwLnJlYWJzb3JiUHJvZ3Jlc3MgPj0gMSkge1xuICAgICAgICAgIHRoaXMucGFydGljbGVzLnNwbGljZShpLCAxKTtcbiAgICAgICAgfVxuICAgICAgICBjb250aW51ZTtcbiAgICAgIH1cblxuICAgICAgLy8gQ2hlY2sgYmxvY2thZ2UgdHJhcHBpbmdcbiAgICAgIGxldCBibG9ja2VkID0gZmFsc2U7XG4gICAgICBmb3IgKGNvbnN0IGIgb2YgdGhpcy5ibG9ja2FnZXMpIHtcbiAgICAgICAgaWYgKHAudCA+PSBiLnQgLSAwLjAyNSAmJiBwLnQgPD0gYi50ICsgMC4wMTggJiYgcC50eXBlID09PSAndG94aW4nKSB7XG4gICAgICAgICAgcC50cmFwcGVkID0gdHJ1ZTtcbiAgICAgICAgICBiLnNldmVyaXR5ID0gTWF0aC5taW4oMS4wLCBiLnNldmVyaXR5ICsgZHQgKiAwLjA4KTtcbiAgICAgICAgICBibG9ja2VkID0gdHJ1ZTtcbiAgICAgICAgICBicmVhaztcbiAgICAgICAgfVxuICAgICAgfVxuICAgICAgaWYgKCFibG9ja2VkKSB7XG4gICAgICAgIHAudHJhcHBlZCA9IGZhbHNlO1xuICAgICAgICBwLnQgKz0gYmFzZVNwZWVkICogcC5zcGVlZE11bCAqIGR0O1xuICAgICAgfVxuXG4gICAgICAvLyBTZWxlY3RpdmUgUmVhYnNvcnB0aW9uIEdhdGVzXG4gICAgICBmb3IgKGxldCBnSWR4ID0gMDsgZ0lkeCA8IEdBVEVfQU5DSE9SUy5sZW5ndGg7IGdJZHgrKykge1xuICAgICAgICBjb25zdCBtYXNrID0gMSA8PCBnSWR4O1xuICAgICAgICBpZiAoKHAuY2hlY2tlZEdhdGVzICYgbWFzaykgIT09IDApIGNvbnRpbnVlO1xuICAgICAgICBjb25zdCBhbmNob3IgPSBHQVRFX0FOQ0hPUlNbZ0lkeF07XG4gICAgICAgIGlmIChwLnQgPj0gYW5jaG9yLnQpIHtcbiAgICAgICAgICBwLmNoZWNrZWRHYXRlcyB8PSBtYXNrO1xuICAgICAgICAgIGlmIChwLnR5cGUgPT09IGFuY2hvci5pZCkge1xuICAgICAgICAgICAgY29uc3QgY2hhbmNlID0gR0FURV9SRUFCU09SQl9SQVRFU1t0aGlzLmdhdGVzW2FuY2hvci5pZF1dO1xuICAgICAgICAgICAgaWYgKE1hdGgucmFuZG9tKCkgPCBjaGFuY2UpIHtcbiAgICAgICAgICAgICAgcC5yZWFic29yYmluZyA9IHRydWU7XG4gICAgICAgICAgICAgIHAucmVhYnNvcmJQcm9ncmVzcyA9IDA7XG4gICAgICAgICAgICAgIHRoaXMub25Tb2x1dGVSZWFic29yYmVkKHAudHlwZSk7XG4gICAgICAgICAgICAgIGJyZWFrO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICAvLyBSZWFjaGVkIEJsYWRkZXIgKENvbGxlY3RpbmcgRHVjdCBvdXRsZXQpXG4gICAgICBpZiAoIXAucmVhYnNvcmJpbmcgJiYgcC50ID49IDEuMCkge1xuICAgICAgICB0aGlzLm9uU29sdXRlRXhjcmV0ZWQocC50eXBlKTtcbiAgICAgICAgdGhpcy5wYXJ0aWNsZXMuc3BsaWNlKGksIDEpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIENsYW1wIHZpdGFsc1xuICAgIHRoaXMuaHlkcmF0aW9uID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oMTAwLCB0aGlzLmh5ZHJhdGlvbikpO1xuICAgIHRoaXMudG94aW5DbGVhcmFuY2UgPSBNYXRoLm1heCgwLCBNYXRoLm1pbigxMDAsIHRoaXMudG94aW5DbGVhcmFuY2UpKTtcbiAgICB0aGlzLmJsb29kUEggPSBNYXRoLm1heCg3LjAwLCBNYXRoLm1pbig3LjgwLCB0aGlzLmJsb29kUEgpKTtcblxuICAgIC8vIEV2YWx1YXRlIEhvbWVvc3Rhc2lzICYgSW50ZWdyaXR5XG4gICAgY29uc3QgcGhPayA9IHRoaXMuYmxvb2RQSCA+PSA3LjMwICYmIHRoaXMuYmxvb2RQSCA8PSA3LjUwO1xuICAgIGNvbnN0IHBoRGFuZ2VyID0gdGhpcy5ibG9vZFBIIDwgNy4yMiB8fCB0aGlzLmJsb29kUEggPiA3LjU4O1xuICAgIGNvbnN0IGh5ZHJvT2sgPSB0aGlzLmh5ZHJhdGlvbiA+PSA0NCAmJiB0aGlzLmh5ZHJhdGlvbiA8PSA4NDtcbiAgICBjb25zdCBoeWRyb0RhbmdlciA9IHRoaXMuaHlkcmF0aW9uIDwgMjYgfHwgdGhpcy5oeWRyYXRpb24gPiA5NDtcbiAgICBjb25zdCB0b3hpbk9rID0gdGhpcy50b3hpbkNsZWFyYW5jZSA+PSA0NjtcbiAgICBjb25zdCB0b3hpbkRhbmdlciA9IHRoaXMudG94aW5DbGVhcmFuY2UgPCAyNDtcblxuICAgIGxldCBkcmFpbiA9IDA7XG4gICAgbGV0IHdhcm5Nc2cgPSAnSE9NRU9TVEFTSVMgU1RBQkxFJztcbiAgICBsZXQgdG9uZTogJ29rJyB8ICd3YXJuJyB8ICdkYW5nZXInID0gJ29rJztcbiAgICBsZXQgcHJpbWFyeUNhdXNlID0gJyc7XG5cbiAgICBpZiAodGhpcy5ieXBhc3NGbGFzaCA+IDAuMjUpIHtcbiAgICAgIHdhcm5Nc2cgPSAnRU1FUkdFTkNZIEJZUEFTUyBGTE9PRCEgTE9XRVIgUFJFU1NVUkUhJztcbiAgICAgIHRvbmUgPSAnZGFuZ2VyJztcbiAgICB9IGVsc2UgaWYgKHRoaXMuYmxvY2thZ2VzLmxlbmd0aCA+IDAgJiYgdGhpcy50dWJ1bGFyUHJlc3N1cmUgPiA3OCkge1xuICAgICAgd2Fybk1zZyA9ICdUVUJVTEUgQ0xPR0dFRCBcdTIwMTQgVFJJR0dFUiBDSEVNSUNBTCBGTFVTSCEnO1xuICAgICAgdG9uZSA9ICdkYW5nZXInO1xuICAgIH0gZWxzZSBpZiAocGhEYW5nZXIpIHtcbiAgICAgIGRyYWluICs9IDYuMjtcbiAgICAgIHdhcm5Nc2cgPSB0aGlzLmJsb29kUEggPCA3LjIyID8gJ0NSSVRJQ0FMIEFDSURPU0lTIChMT1cgcEgpIScgOiAnQ1JJVElDQUwgQUxLQUxPU0lTIChISUdIIHBIKSEnO1xuICAgICAgcHJpbWFyeUNhdXNlID0gdGhpcy5ibG9vZFBIIDwgNy4yMiA/ICdTZXZlcmUgQWNpZG9zaXMgKEJsb29kIHBIIHRvbyBsb3cpJyA6ICdTZXZlcmUgQWxrYWxvc2lzIChCbG9vZCBwSCB0b28gaGlnaCknO1xuICAgICAgdG9uZSA9ICdkYW5nZXInO1xuICAgIH0gZWxzZSBpZiAoaHlkcm9EYW5nZXIpIHtcbiAgICAgIGRyYWluICs9IDYuNTtcbiAgICAgIHdhcm5Nc2cgPSB0aGlzLmh5ZHJhdGlvbiA8IDI2ID8gJ1NFVkVSRSBERUhZRFJBVElPTiEnIDogJ0NSSVRJQ0FMIE9WRVItSFlEUkFUSU9OISc7XG4gICAgICBwcmltYXJ5Q2F1c2UgPSB0aGlzLmh5ZHJhdGlvbiA8IDI2ID8gJ1NldmVyZSBEZWh5ZHJhdGlvbicgOiAnQ3JpdGljYWwgT3Zlci1IeWRyYXRpb24gKEh5cG9uYXRyZW1pYSknO1xuICAgICAgdG9uZSA9ICdkYW5nZXInO1xuICAgIH0gZWxzZSBpZiAodG94aW5EYW5nZXIpIHtcbiAgICAgIGRyYWluICs9IDYuMDtcbiAgICAgIHdhcm5Nc2cgPSAnVE9YSUMgVVJFTUlBISBCT09TVCBGSUxUUkFUSU9OISc7XG4gICAgICBwcmltYXJ5Q2F1c2UgPSAnQWN1dGUgVG94aWMgQnVpbGR1cCAoVXJlbWlhKSc7XG4gICAgICB0b25lID0gJ2Rhbmdlcic7XG4gICAgfSBlbHNlIGlmICghcGhPayB8fCAhaHlkcm9PayB8fCAhdG94aW5PayB8fCB0aGlzLnR1YnVsYXJQcmVzc3VyZSA+IDgyIHx8IHRoaXMuYmxvY2thZ2VzLmxlbmd0aCA+IDApIHtcbiAgICAgIGlmICghcGhPaykgZHJhaW4gKz0gMS42O1xuICAgICAgaWYgKCFoeWRyb09rKSBkcmFpbiArPSAxLjg7XG4gICAgICBpZiAoIXRveGluT2spIGRyYWluICs9IDEuNjtcbiAgICAgIHRvbmUgPSAnd2Fybic7XG4gICAgICBpZiAodGhpcy50dWJ1bGFyUHJlc3N1cmUgPiA4Mikge1xuICAgICAgICB3YXJuTXNnID0gJ0hJR0ggVFVCVUxBUiBQUkVTU1VSRSBcdTIwMTQgUkVEVUNFIEZJTFRSQVRJT04nO1xuICAgICAgfSBlbHNlIGlmICh0aGlzLmJsb2NrYWdlcy5sZW5ndGggPiAwKSB7XG4gICAgICAgIHdhcm5Nc2cgPSAnVE9YSUMgQ0xPVCBJTiBESVNUQUwgVFVCVUxFIFx1MjAxNCBGTFVTSCBSRUFEWSc7XG4gICAgICB9IGVsc2UgaWYgKCFoeWRyb09rKSB7XG4gICAgICAgIHdhcm5Nc2cgPSB0aGlzLmh5ZHJhdGlvbiA8IDQ0ID8gJ0xPVyBIWURSQVRJT04gXHUyMDE0IFJBSVNFIFdBVEVSIEdBVEUnIDogJ0hJR0ggSFlEUkFUSU9OIFx1MjAxNCBMT1dFUiBXQVRFUiBHQVRFJztcbiAgICAgIH0gZWxzZSBpZiAoIXBoT2spIHtcbiAgICAgICAgd2Fybk1zZyA9IHRoaXMuYmxvb2RQSCA8IDcuMzAgPyAnTE9XIHBIIFx1MjAxNCBSQUlTRSBTQUxUICYgR0xVQ09TRSBHQVRFUycgOiAnSElHSCBwSCBcdTIwMTQgRFJPUCBTQUxUIEdBVEUnO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgd2Fybk1zZyA9ICdUT1hJTlMgUklTSU5HIFx1MjAxNCBJTkNSRUFTRSBGSUxUUkFUSU9OJztcbiAgICAgIH1cbiAgICB9XG5cbiAgICB0aGlzLnN0YXR1c0Jhbm5lciA9IHdhcm5Nc2c7XG4gICAgdGhpcy5zdGF0dXNUb25lID0gdG9uZTtcblxuICAgIGlmIChkcmFpbiA+IDApIHtcbiAgICAgIHRoaXMuaW50ZWdyaXR5ID0gTWF0aC5tYXgoMCwgdGhpcy5pbnRlZ3JpdHkgLSBkcmFpbiAqIGR0KTtcbiAgICAgIGlmICh0b25lID09PSAnZGFuZ2VyJykge1xuICAgICAgICB0aGlzLnN0YWJsZVN0cmVhayA9IDA7XG4gICAgICAgIHRoaXMuY29tYm9NdWx0aXBsaWVyID0gMTtcbiAgICAgICAgdGhpcy5lbWl0KHsgdHlwZTogJ3dhcm5pbmcnIH0pO1xuICAgICAgfVxuICAgIH0gZWxzZSB7XG4gICAgICAvLyBBbGwgdml0YWxzIGdyZWVuISBSZWdlbmVyYXRlIGludGVncml0eSAmIHJld2FyZCBzY29yZVxuICAgICAgdGhpcy5pbnRlZ3JpdHkgPSBNYXRoLm1pbigxMDAsIHRoaXMuaW50ZWdyaXR5ICsgMy4yICogZHQpO1xuICAgICAgdGhpcy5zdGFibGVTdHJlYWsgKz0gZHQ7XG4gICAgICB0aGlzLmNvbWJvTXVsdGlwbGllciA9IHRoaXMuc3RhYmxlU3RyZWFrID4gMTYgPyAzIDogdGhpcy5zdGFibGVTdHJlYWsgPiA3ID8gMiA6IDE7XG4gICAgICB0aGlzLnNjb3JlICs9IDE4ICogdGhpcy5jb21ib011bHRpcGxpZXIgKiBkdDtcbiAgICB9XG5cbiAgICBpZiAodGhpcy5pbnRlZ3JpdHkgPD0gMCkge1xuICAgICAgdGhpcy5pbnRlZ3JpdHkgPSAwO1xuICAgICAgdGhpcy5zY3JlZW4gPSAnZ2FtZW92ZXInO1xuICAgICAgdGhpcy5mYWlsUmVhc29uID0gcHJpbWFyeUNhdXNlIHx8ICdIb21lb3N0YXNpcyBDb2xsYXBzZSc7XG4gICAgICBpZiAoTWF0aC5mbG9vcih0aGlzLnNjb3JlKSA+IHRoaXMuaGlnaFNjb3JlKSB7XG4gICAgICAgIHRoaXMuaGlnaFNjb3JlID0gTWF0aC5mbG9vcih0aGlzLnNjb3JlKTtcbiAgICAgIH1cbiAgICAgIHRoaXMuZW1pdCh7IHR5cGU6ICdnYW1lb3ZlcicgfSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBzdGVwRGVtb1BhcnRpY2xlcyhkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5zcGF3bkFjY3VtdWxhdG9yICs9IDYuNSAqIGR0O1xuICAgIHdoaWxlICh0aGlzLnNwYXduQWNjdW11bGF0b3IgPj0gMSAmJiB0aGlzLnBhcnRpY2xlcy5sZW5ndGggPCA0NCkge1xuICAgICAgdGhpcy5zcGF3bkFjY3VtdWxhdG9yIC09IDE7XG4gICAgICB0aGlzLnNwYXduU29sdXRlKFBIWVNJT19TVEFURVMuQkFMQU5DRUQuc3Bhd25XZWlnaHRzKTtcbiAgICB9XG4gICAgZm9yIChsZXQgaSA9IHRoaXMucGFydGljbGVzLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCBwID0gdGhpcy5wYXJ0aWNsZXNbaV07XG4gICAgICBpZiAocC5yZWFic29yYmluZykge1xuICAgICAgICBwLnJlYWJzb3JiUHJvZ3Jlc3MgKz0gZHQgKiAzLjA7XG4gICAgICAgIGlmIChwLnJlYWJzb3JiUHJvZ3Jlc3MgPj0gMSkgdGhpcy5wYXJ0aWNsZXMuc3BsaWNlKGksIDEpO1xuICAgICAgICBjb250aW51ZTtcbiAgICAgIH1cbiAgICAgIHAudCArPSAwLjE0ICogcC5zcGVlZE11bCAqIGR0O1xuICAgICAgZm9yIChsZXQgZ0lkeCA9IDA7IGdJZHggPCBHQVRFX0FOQ0hPUlMubGVuZ3RoOyBnSWR4KyspIHtcbiAgICAgICAgY29uc3QgbWFzayA9IDEgPDwgZ0lkeDtcbiAgICAgICAgaWYgKChwLmNoZWNrZWRHYXRlcyAmIG1hc2spICE9PSAwKSBjb250aW51ZTtcbiAgICAgICAgY29uc3QgYW5jaG9yID0gR0FURV9BTkNIT1JTW2dJZHhdO1xuICAgICAgICBpZiAocC50ID49IGFuY2hvci50KSB7XG4gICAgICAgICAgcC5jaGVja2VkR2F0ZXMgfD0gbWFzaztcbiAgICAgICAgICBpZiAocC50eXBlID09PSBhbmNob3IuaWQgJiYgTWF0aC5yYW5kb20oKSA8IDAuNykge1xuICAgICAgICAgICAgcC5yZWFic29yYmluZyA9IHRydWU7XG4gICAgICAgICAgICBwLnJlYWJzb3JiUHJvZ3Jlc3MgPSAwO1xuICAgICAgICAgICAgdGhpcy5jYXBpbGxhcnlQdWxzZSA9IE1hdGgubWluKDEsIHRoaXMuY2FwaWxsYXJ5UHVsc2UgKyAwLjE1KTtcbiAgICAgICAgICAgIGJyZWFrO1xuICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgfVxuICAgICAgaWYgKCFwLnJlYWJzb3JiaW5nICYmIHAudCA+PSAxLjApIHtcbiAgICAgICAgdGhpcy5wYXJ0aWNsZXMuc3BsaWNlKGksIDEpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgc3Bhd25Tb2x1dGUod2VpZ2h0czogUmVjb3JkPFNvbHV0ZVR5cGUsIG51bWJlcj4pOiB2b2lkIHtcbiAgICBjb25zdCByID0gTWF0aC5yYW5kb20oKTtcbiAgICBsZXQgYWNjID0gd2VpZ2h0cy53YXRlcjtcbiAgICBsZXQgdHlwZTogU29sdXRlVHlwZSA9ICd3YXRlcic7XG4gICAgaWYgKHIgPCBhY2MpIHtcbiAgICAgIHR5cGUgPSAnd2F0ZXInO1xuICAgIH0gZWxzZSBpZiAociA8IChhY2MgKz0gd2VpZ2h0cy5nbHVjb3NlKSkge1xuICAgICAgdHlwZSA9ICdnbHVjb3NlJztcbiAgICB9IGVsc2UgaWYgKHIgPCAoYWNjICs9IHdlaWdodHMuc2FsdCkpIHtcbiAgICAgIHR5cGUgPSAnc2FsdCc7XG4gICAgfSBlbHNlIHtcbiAgICAgIHR5cGUgPSAndG94aW4nO1xuICAgIH1cblxuICAgIHRoaXMucGFydGljbGVzLnB1c2goe1xuICAgICAgaWQ6IHRoaXMubmV4dFBhcnRpY2xlSWQrKyxcbiAgICAgIHR5cGUsXG4gICAgICB0OiAwLjAsXG4gICAgICBsYW5lOiAoTWF0aC5yYW5kb20oKSAqIDIgLSAxKSAqIDAuNjIsXG4gICAgICBzcGVlZE11bDogMC44OCArIE1hdGgucmFuZG9tKCkgKiAwLjI0LFxuICAgICAgY2hlY2tlZEdhdGVzOiAwLFxuICAgICAgcmVhYnNvcmJpbmc6IGZhbHNlLFxuICAgICAgcmVhYnNvcmJQcm9ncmVzczogMCxcbiAgICAgIHJlYWJzb3JiU3RhcnRYOiAwLFxuICAgICAgcmVhYnNvcmJTdGFydFk6IDAsXG4gICAgICByZWFic29yYlRhcmdldFg6IDAsXG4gICAgICByZWFic29yYlRhcmdldFk6IDAsXG4gICAgICB0cmFwcGVkOiBmYWxzZSxcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgb25Tb2x1dGVSZWFic29yYmVkKHR5cGU6IFNvbHV0ZVR5cGUpOiB2b2lkIHtcbiAgICB0aGlzLmNhcGlsbGFyeVB1bHNlID0gTWF0aC5taW4oMSwgdGhpcy5jYXBpbGxhcnlQdWxzZSArIDAuMjIpO1xuICAgIGlmICh0eXBlID09PSAnd2F0ZXInKSB7XG4gICAgICB0aGlzLmh5ZHJhdGlvbiArPSAxLjQ1O1xuICAgICAgdGhpcy5zY29yZSArPSAzICogdGhpcy5jb21ib011bHRpcGxpZXI7XG4gICAgfSBlbHNlIGlmICh0eXBlID09PSAnZ2x1Y29zZScpIHtcbiAgICAgIC8vIEdsdWNvc2UgaGVscHMgYnVmZmVyIHBIIGdlbnRseSB0b3dhcmQgNy40MCBhbmQgYXdhcmRzIGJvbnVzIHNjb3JlXG4gICAgICB0aGlzLmJsb29kUEggKz0gKDcuNDAgLSB0aGlzLmJsb29kUEgpICogMC4wOCArIDAuMDA0O1xuICAgICAgdGhpcy5zY29yZSArPSA2ICogdGhpcy5jb21ib011bHRpcGxpZXI7XG4gICAgfSBlbHNlIGlmICh0eXBlID09PSAnc2FsdCcpIHtcbiAgICAgIC8vIFNhbHQgcmFpc2VzIHBIIC8gb3Ntb2xhcml0eVxuICAgICAgdGhpcy5ibG9vZFBIICs9IDAuMDExO1xuICAgICAgdGhpcy5oeWRyYXRpb24gKz0gMC4yMjtcbiAgICAgIHRoaXMuc2NvcmUgKz0gNCAqIHRoaXMuY29tYm9NdWx0aXBsaWVyO1xuICAgIH1cbiAgICB0aGlzLmVtaXQoeyB0eXBlOiAncmVhYnNvcmInLCBzb2x1dGU6IHR5cGUgfSk7XG4gIH1cblxuICBwcml2YXRlIG9uU29sdXRlRXhjcmV0ZWQodHlwZTogU29sdXRlVHlwZSk6IHZvaWQge1xuICAgIHRoaXMuYmxhZGRlclB1bHNlID0gTWF0aC5taW4oMSwgdGhpcy5ibGFkZGVyUHVsc2UgKyAwLjE2KTtcbiAgICBpZiAodHlwZSA9PT0gJ3RveGluJykge1xuICAgICAgdGhpcy50b3hpbkNsZWFyYW5jZSA9IE1hdGgubWluKDEwMCwgdGhpcy50b3hpbkNsZWFyYW5jZSArIDIuNik7XG4gICAgICB0aGlzLnNjb3JlICs9IDEyICogdGhpcy5jb21ib011bHRpcGxpZXI7XG4gICAgfSBlbHNlIGlmICh0eXBlID09PSAnd2F0ZXInKSB7XG4gICAgICB0aGlzLmh5ZHJhdGlvbiAtPSAwLjcyO1xuICAgIH0gZWxzZSBpZiAodHlwZSA9PT0gJ3NhbHQnKSB7XG4gICAgICAvLyBFeGNyZXRpbmcgc2FsdCBsb3dlcnMgcEggc2xpZ2h0bHlcbiAgICAgIHRoaXMuYmxvb2RQSCAtPSAwLjAwOTtcbiAgICB9IGVsc2UgaWYgKHR5cGUgPT09ICdnbHVjb3NlJykge1xuICAgICAgLy8gTG9zaW5nIGdsdWNvc2UgdG8gdXJpbmUgZ2VudGx5IGRyb3BzIHBIXG4gICAgICB0aGlzLmJsb29kUEggLT0gMC4wMDY7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIGdldFRlbGVtZXRyeSgpOiBOZXBocm9uVGVsZW1ldHJ5IHtcbiAgICBjb25zdCBwaHlzaW8gPSB0aGlzLmdldEN1cnJlbnRQaHlzaW8oKTtcbiAgICBjb25zdCBuZXh0UGh5c2lvID0gdGhpcy5nZXROZXh0UGh5c2lvKCk7XG4gICAgcmV0dXJuIHtcbiAgICAgIHNjcmVlbjogdGhpcy5zY3JlZW4sXG4gICAgICBzY29yZTogTWF0aC5mbG9vcih0aGlzLnNjb3JlKSxcbiAgICAgIGhpZ2hTY29yZTogTWF0aC5tYXgodGhpcy5oaWdoU2NvcmUsIE1hdGguZmxvb3IodGhpcy5zY29yZSkpLFxuICAgICAgdGltZVN1cnZpdmVkOiB0aGlzLnRpbWVTdXJ2aXZlZCxcbiAgICAgIGxpdGVyc0ZpbHRlcmVkOiB0aGlzLmxpdGVyc0ZpbHRlcmVkLFxuICAgICAgYmxvb2RQSDogdGhpcy5ibG9vZFBILFxuICAgICAgaHlkcmF0aW9uOiB0aGlzLmh5ZHJhdGlvbixcbiAgICAgIHRveGluQ2xlYXJhbmNlOiB0aGlzLnRveGluQ2xlYXJhbmNlLFxuICAgICAgaW50ZWdyaXR5OiB0aGlzLmludGVncml0eSxcbiAgICAgIGZpbHRyYXRpb25QcmVzc3VyZTogdGhpcy5maWx0cmF0aW9uUHJlc3N1cmUsXG4gICAgICB0dWJ1bGFyUHJlc3N1cmU6IHRoaXMudHVidWxhclByZXNzdXJlLFxuICAgICAgZ2F0ZXM6IHsgLi4udGhpcy5nYXRlcyB9LFxuICAgICAgZmx1c2hDb29sZG93bjogdGhpcy5mbHVzaENvb2xkb3duLFxuICAgICAgZmx1c2hNYXhDb29sZG93bjogdGhpcy5mbHVzaE1heENvb2xkb3duLFxuICAgICAgZmx1c2hXYXZlVDogdGhpcy5mbHVzaFdhdmVULFxuICAgICAgYnlwYXNzRmxhc2g6IHRoaXMuYnlwYXNzRmxhc2gsXG4gICAgICBwaHlzaW9TdGF0ZTogcGh5c2lvLmlkLFxuICAgICAgcGh5c2lvTGFiZWw6IHBoeXNpby5sYWJlbCxcbiAgICAgIHBoeXNpb0hpbnQ6IHBoeXNpby5zaG9ydEhpbnQsXG4gICAgICBwaHlzaW9BY2NlbnQ6IHBoeXNpby5hY2NlbnRDb2xvcixcbiAgICAgIHBoeXNpb1RpbWVMZWZ0OiBNYXRoLm1heCgwLCB0aGlzLnBoeXNpb1RpbWVyKSxcbiAgICAgIG5leHRQaHlzaW9MYWJlbDogbmV4dFBoeXNpby5sYWJlbCxcbiAgICAgIHdhdmVOdW1iZXI6IHRoaXMud2F2ZU51bWJlcixcbiAgICAgIGNvbWJvTXVsdGlwbGllcjogdGhpcy5jb21ib011bHRpcGxpZXIsXG4gICAgICBhY3RpdmVCbG9ja2FnZXM6IHRoaXMuYmxvY2thZ2VzLmxlbmd0aCxcbiAgICAgIHN0YXR1c0Jhbm5lcjogdGhpcy5zdGF0dXNCYW5uZXIsXG4gICAgICBzdGF0dXNUb25lOiB0aGlzLnN0YXR1c1RvbmUsXG4gICAgICBmYWlsUmVhc29uOiB0aGlzLmZhaWxSZWFzb24sXG4gICAgfTtcbiAgfVxufVxuIiwgImltcG9ydCB0eXBlIHsgR2F0ZUlkLCBHYXRlTGV2ZWwsIE5lcGhyb25UZWxlbWV0cnkgfSBmcm9tICcuL3R5cGVzJztcbmltcG9ydCB7IEdBVEVfTEVWRUxfTEFCRUxTIH0gZnJvbSAnLi9zaW11bGF0aW9uJztcblxuZXhwb3J0IGludGVyZmFjZSBIdWRBY3Rpb25zIHtcbiAgb25TdGFydDogKCkgPT4gdm9pZDtcbiAgb25SZXN0YXJ0OiAoKSA9PiB2b2lkO1xuICBvblByZXNzdXJlQ2hhbmdlOiAodmFsOiBudW1iZXIpID0+IHZvaWQ7XG4gIG9uR2F0ZVNldDogKGdhdGU6IEdhdGVJZCwgbGV2ZWw6IEdhdGVMZXZlbCkgPT4gdm9pZDtcbiAgb25HYXRlQ3ljbGU6IChnYXRlOiBHYXRlSWQpID0+IHZvaWQ7XG4gIG9uRmx1c2g6ICgpID0+IHZvaWQ7XG4gIG9uVG9nZ2xlTXV0ZTogKCkgPT4gdm9pZDtcbn1cblxuZXhwb3J0IGNsYXNzIEh1ZENvbnRyb2xsZXIge1xuICBwcml2YXRlIGFjdGlvbnM6IEh1ZEFjdGlvbnM7XG5cbiAgLy8gT3ZlcmxheXNcbiAgcHJpdmF0ZSB0aXRsZU92ZXJsYXkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndGl0bGUtb3ZlcmxheScpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGdhbWVvdmVyT3ZlcmxheSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdnYW1lb3Zlci1vdmVybGF5JykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgaHVkUm9vdCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtcm9vdCcpIGFzIEhUTUxFbGVtZW50O1xuXG4gIC8vIFRvcCB0ZWxlbWV0cnlcbiAgcHJpdmF0ZSBwaFZhbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd2YWwtcGgnKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBwaEJhciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdiYXItcGgnKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBoeWRyb1ZhbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd2YWwtaHlkcm8nKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBoeWRyb0JhciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdiYXItaHlkcm8nKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSB0b3hpblZhbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd2YWwtdG94aW4nKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSB0b3hpbkJhciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdiYXItdG94aW4nKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBpbnRlZ1ZhbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd2YWwtaW50ZWdyaXR5JykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgaW50ZWdCYXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYmFyLWludGVncml0eScpIGFzIEhUTUxFbGVtZW50O1xuXG4gIHByaXZhdGUgc3RhdGVCYWRnZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdGF0ZS1iYWRnZScpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHN0YXRlSGludCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdGF0ZS1oaW50JykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgc3RhdGVUaW1lciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdGF0ZS10aW1lcicpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHN0YXR1c1BpbGwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3RhdHVzLXBpbGwnKSBhcyBIVE1MRWxlbWVudDtcblxuICBwcml2YXRlIHNjb3JlVmFsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3ZhbC1zY29yZScpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHRpbWVWYWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndmFsLXRpbWUnKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBjb21ib1ZhbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd2YWwtY29tYm8nKSBhcyBIVE1MRWxlbWVudDtcblxuICAvLyBCb3R0b20gY29udHJvbHNcbiAgcHJpdmF0ZSBwcmVzc3VyZVNsaWRlciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdwcmVzc3VyZS1zbGlkZXInKSBhcyBIVE1MSW5wdXRFbGVtZW50O1xuICBwcml2YXRlIHByZXNzdXJlUGN0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3ZhbC1wcmVzc3VyZS1wY3QnKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSB0dWJ1bGFyR2F1Z2VGaWxsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3R1YnVsYXItZ2F1Z2UtZmlsbCcpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHR1YnVsYXJWYWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndmFsLXR1YnVsYXInKSBhcyBIVE1MRWxlbWVudDtcblxuICBwcml2YXRlIGdhdGVCdXR0b25zOiBSZWNvcmQ8R2F0ZUlkLCBIVE1MQnV0dG9uRWxlbWVudD4gPSB7XG4gICAgZ2x1Y29zZTogZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1nYXRlLWdsdWNvc2UnKSBhcyBIVE1MQnV0dG9uRWxlbWVudCxcbiAgICB3YXRlcjogZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1nYXRlLXdhdGVyJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQsXG4gICAgc2FsdDogZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1nYXRlLXNhbHQnKSBhcyBIVE1MQnV0dG9uRWxlbWVudCxcbiAgfTtcbiAgcHJpdmF0ZSBnYXRlU3RhdGVMYWJlbHM6IFJlY29yZDxHYXRlSWQsIEhUTUxFbGVtZW50PiA9IHtcbiAgICBnbHVjb3NlOiBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbGJsLWdhdGUtZ2x1Y29zZScpIGFzIEhUTUxFbGVtZW50LFxuICAgIHdhdGVyOiBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbGJsLWdhdGUtd2F0ZXInKSBhcyBIVE1MRWxlbWVudCxcbiAgICBzYWx0OiBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbGJsLWdhdGUtc2FsdCcpIGFzIEhUTUxFbGVtZW50LFxuICB9O1xuXG4gIHByaXZhdGUgZmx1c2hCdG4gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWZsdXNoJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgZmx1c2hTdWIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbGJsLWZsdXNoLXN1YicpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIG11dGVCdG4gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLW11dGUnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcblxuICAvLyBHYW1lIE92ZXIgc3VtbWFyeSBmaWVsZHNcbiAgcHJpdmF0ZSBnb1JlYXNvbiA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdnby1yZWFzb24nKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBnb1Njb3JlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2dvLXNjb3JlJykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZ29IaWdoU2NvcmUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZ28taGlnaHNjb3JlJykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZ29UaW1lID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2dvLXRpbWUnKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBnb0xpdGVycyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdnby1saXRlcnMnKSBhcyBIVE1MRWxlbWVudDtcblxuICBjb25zdHJ1Y3RvcihhY3Rpb25zOiBIdWRBY3Rpb25zKSB7XG4gICAgdGhpcy5hY3Rpb25zID0gYWN0aW9ucztcbiAgICB0aGlzLmJpbmRDb250cm9scygpO1xuICAgIHRoaXMuYWRhcHRUb3VjaENvcHkoKTtcbiAgfVxuXG4gIHByaXZhdGUgYWRhcHRUb3VjaENvcHkoKTogdm9pZCB7XG4gICAgY29uc3QgaXNDb2Fyc2UgPSB3aW5kb3cubWF0Y2hNZWRpYT8uKCcocG9pbnRlcjogY29hcnNlKScpLm1hdGNoZXM7XG4gICAgY29uc3QgaGludEVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RpdGxlLWNvbnRyb2xzLWhpbnQnKTtcbiAgICBpZiAoaGludEVsICYmIGlzQ29hcnNlKSB7XG4gICAgICBoaW50RWwudGV4dENvbnRlbnQgPVxuICAgICAgICAnRHJhZyB0aGUgUHJlc3N1cmUgc2xpZGVyLCB0YXAgR2F0ZSBidXR0b25zIChvciB0YXAgZ2F0ZXMgb24gdGhlIG5lcGhyb24pLCBhbmQgdGFwIEZsdXNoIHRvIGNsZWFyIHRveGljIGNsb3RzLic7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBiaW5kQ29udHJvbHMoKTogdm9pZCB7XG4gICAgY29uc3Qgc3RhcnRCdG4gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXN0YXJ0Jyk7XG4gICAgc3RhcnRCdG4/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKGUpID0+IHtcbiAgICAgIGUuc3RvcFByb3BhZ2F0aW9uKCk7XG4gICAgICB0aGlzLmFjdGlvbnMub25TdGFydCgpO1xuICAgIH0pO1xuXG4gICAgY29uc3QgcmVzdGFydEJ0biA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tcmVzdGFydCcpO1xuICAgIHJlc3RhcnRCdG4/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKGUpID0+IHtcbiAgICAgIGUuc3RvcFByb3BhZ2F0aW9uKCk7XG4gICAgICB0aGlzLmFjdGlvbnMub25SZXN0YXJ0KCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLnByZXNzdXJlU2xpZGVyPy5hZGRFdmVudExpc3RlbmVyKCdpbnB1dCcsICgpID0+IHtcbiAgICAgIGNvbnN0IHZhbCA9IE51bWJlcih0aGlzLnByZXNzdXJlU2xpZGVyLnZhbHVlKSAvIDEwMDtcbiAgICAgIHRoaXMuYWN0aW9ucy5vblByZXNzdXJlQ2hhbmdlKHZhbCk7XG4gICAgfSk7XG5cbiAgICAoWydnbHVjb3NlJywgJ3dhdGVyJywgJ3NhbHQnXSBhcyBHYXRlSWRbXSkuZm9yRWFjaCgoZ2F0ZSkgPT4ge1xuICAgICAgdGhpcy5nYXRlQnV0dG9uc1tnYXRlXT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIHRoaXMuYWN0aW9ucy5vbkdhdGVDeWNsZShnYXRlKTtcbiAgICAgIH0pO1xuICAgIH0pO1xuXG4gICAgdGhpcy5mbHVzaEJ0bj8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmFjdGlvbnMub25GbHVzaCgpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5tdXRlQnRuPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYWN0aW9ucy5vblRvZ2dsZU11dGUoKTtcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyBzZXRNdXRlZFZpc3VhbChtdXRlZDogYm9vbGVhbik6IHZvaWQge1xuICAgIGlmICghdGhpcy5tdXRlQnRuKSByZXR1cm47XG4gICAgdGhpcy5tdXRlQnRuLnRleHRDb250ZW50ID0gbXV0ZWQgPyAnQVVESU86IE9GRicgOiAnQVVESU86IE9OJztcbiAgICB0aGlzLm11dGVCdG4uY2xhc3NMaXN0LnRvZ2dsZSgnaXMtbXV0ZWQnLCBtdXRlZCk7XG4gIH1cblxuICBwdWJsaWMgc3luYyh0OiBOZXBocm9uVGVsZW1ldHJ5KTogdm9pZCB7XG4gICAgLy8gU2NyZWVuIHZpc2liaWxpdHlcbiAgICBjb25zdCBzaG93VGl0bGUgPSB0LnNjcmVlbiA9PT0gJ3RpdGxlJztcbiAgICBjb25zdCBzaG93SHVkID0gdC5zY3JlZW4gPT09ICdwbGF5aW5nJztcbiAgICBjb25zdCBzaG93T3ZlciA9IHQuc2NyZWVuID09PSAnZ2FtZW92ZXInO1xuXG4gICAgdGhpcy50aXRsZU92ZXJsYXkuY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgIXNob3dUaXRsZSk7XG4gICAgdGhpcy5odWRSb290LmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsICFzaG93SHVkKTtcbiAgICB0aGlzLmdhbWVvdmVyT3ZlcmxheS5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCAhc2hvd092ZXIpO1xuXG4gICAgaWYgKHNob3dPdmVyKSB7XG4gICAgICB0aGlzLmdvUmVhc29uLnRleHRDb250ZW50ID0gdC5mYWlsUmVhc29uO1xuICAgICAgdGhpcy5nb1Njb3JlLnRleHRDb250ZW50ID0gU3RyaW5nKHQuc2NvcmUpO1xuICAgICAgdGhpcy5nb0hpZ2hTY29yZS50ZXh0Q29udGVudCA9IFN0cmluZyh0LmhpZ2hTY29yZSk7XG4gICAgICB0aGlzLmdvVGltZS50ZXh0Q29udGVudCA9IHRoaXMuZm9ybWF0VGltZSh0LnRpbWVTdXJ2aXZlZCk7XG4gICAgICB0aGlzLmdvTGl0ZXJzLnRleHRDb250ZW50ID0gYCR7dC5saXRlcnNGaWx0ZXJlZC50b0ZpeGVkKDEpfSBMYDtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBpZiAoIXNob3dIdWQpIHJldHVybjtcblxuICAgIC8vIDEuIEJsb29kIHBIICg3LjAwIC4uIDcuODAgLT4gbWFya2VyIDAuLjEwMCUpXG4gICAgdGhpcy5waFZhbC50ZXh0Q29udGVudCA9IHQuYmxvb2RQSC50b0ZpeGVkKDIpO1xuICAgIGNvbnN0IHBoTm9ybSA9IE1hdGgubWF4KDAsIE1hdGgubWluKDEwMCwgKCh0LmJsb29kUEggLSA3LjApIC8gMC44KSAqIDEwMCkpO1xuICAgIHRoaXMucGhCYXIuc3R5bGUud2lkdGggPSBgJHtwaE5vcm19JWA7XG4gICAgY29uc3QgcGhTdGF0dXMgPVxuICAgICAgdC5ibG9vZFBIIDwgNy4yMiB8fCB0LmJsb29kUEggPiA3LjU4XG4gICAgICAgID8gJ2RhbmdlcidcbiAgICAgICAgOiB0LmJsb29kUEggPCA3LjMwIHx8IHQuYmxvb2RQSCA+IDcuNTBcbiAgICAgICAgICA/ICd3YXJuJ1xuICAgICAgICAgIDogJ29rJztcbiAgICB0aGlzLnNldE1ldGVyVG9uZSh0aGlzLnBoQmFyLCB0aGlzLnBoVmFsLCBwaFN0YXR1cyk7XG5cbiAgICAvLyAyLiBIeWRyYXRpb24gKDAgLi4gMTAwJSlcbiAgICB0aGlzLmh5ZHJvVmFsLnRleHRDb250ZW50ID0gYCR7TWF0aC5yb3VuZCh0Lmh5ZHJhdGlvbil9JWA7XG4gICAgdGhpcy5oeWRyb0Jhci5zdHlsZS53aWR0aCA9IGAke3QuaHlkcmF0aW9ufSVgO1xuICAgIGNvbnN0IGh5ZHJvU3RhdHVzID1cbiAgICAgIHQuaHlkcmF0aW9uIDwgMjYgfHwgdC5oeWRyYXRpb24gPiA5NFxuICAgICAgICA/ICdkYW5nZXInXG4gICAgICAgIDogdC5oeWRyYXRpb24gPCA0NCB8fCB0Lmh5ZHJhdGlvbiA+IDg0XG4gICAgICAgICAgPyAnd2FybidcbiAgICAgICAgICA6ICdvayc7XG4gICAgdGhpcy5zZXRNZXRlclRvbmUodGhpcy5oeWRyb0JhciwgdGhpcy5oeWRyb1ZhbCwgaHlkcm9TdGF0dXMpO1xuXG4gICAgLy8gMy4gVG94aW4gQ2xlYXJhbmNlICgwIC4uIDEwMCUpXG4gICAgdGhpcy50b3hpblZhbC50ZXh0Q29udGVudCA9IGAke01hdGgucm91bmQodC50b3hpbkNsZWFyYW5jZSl9JWA7XG4gICAgdGhpcy50b3hpbkJhci5zdHlsZS53aWR0aCA9IGAke3QudG94aW5DbGVhcmFuY2V9JWA7XG4gICAgY29uc3QgdG94aW5TdGF0dXMgPVxuICAgICAgdC50b3hpbkNsZWFyYW5jZSA8IDI0ID8gJ2RhbmdlcicgOiB0LnRveGluQ2xlYXJhbmNlIDwgNDYgPyAnd2FybicgOiAnb2snO1xuICAgIHRoaXMuc2V0TWV0ZXJUb25lKHRoaXMudG94aW5CYXIsIHRoaXMudG94aW5WYWwsIHRveGluU3RhdHVzKTtcblxuICAgIC8vIDQuIEhvbWVvc3Rhc2lzIEludGVncml0eVxuICAgIHRoaXMuaW50ZWdWYWwudGV4dENvbnRlbnQgPSBgJHtNYXRoLnJvdW5kKHQuaW50ZWdyaXR5KX0lYDtcbiAgICB0aGlzLmludGVnQmFyLnN0eWxlLndpZHRoID0gYCR7dC5pbnRlZ3JpdHl9JWA7XG4gICAgY29uc3QgaW50ZWdTdGF0dXMgPVxuICAgICAgdC5pbnRlZ3JpdHkgPCAzMCA/ICdkYW5nZXInIDogdC5pbnRlZ3JpdHkgPCA2MCA/ICd3YXJuJyA6ICdvayc7XG4gICAgdGhpcy5zZXRNZXRlclRvbmUodGhpcy5pbnRlZ0JhciwgdGhpcy5pbnRlZ1ZhbCwgaW50ZWdTdGF0dXMpO1xuXG4gICAgLy8gNS4gUGh5c2lvbG9naWNhbCBTdGF0ZSBCYW5uZXJcbiAgICB0aGlzLnN0YXRlQmFkZ2UudGV4dENvbnRlbnQgPSB0LnBoeXNpb0xhYmVsO1xuICAgIHRoaXMuc3RhdGVCYWRnZS5zdHlsZS5ib3JkZXJDb2xvciA9IHQucGh5c2lvQWNjZW50O1xuICAgIHRoaXMuc3RhdGVCYWRnZS5zdHlsZS5jb2xvciA9IHQucGh5c2lvQWNjZW50O1xuICAgIHRoaXMuc3RhdGVIaW50LnRleHRDb250ZW50ID0gdC5waHlzaW9IaW50O1xuICAgIHRoaXMuc3RhdGVUaW1lci50ZXh0Q29udGVudCA9IGAke01hdGguY2VpbCh0LnBoeXNpb1RpbWVMZWZ0KX1zYDtcblxuICAgIHRoaXMuc3RhdHVzUGlsbC50ZXh0Q29udGVudCA9IHQuc3RhdHVzQmFubmVyO1xuICAgIHRoaXMuc3RhdHVzUGlsbC5kYXRhc2V0LnRvbmUgPSB0LnN0YXR1c1RvbmU7XG5cbiAgICAvLyA2LiBTY29yZSwgVGltZSwgQ29tYm9cbiAgICB0aGlzLnNjb3JlVmFsLnRleHRDb250ZW50ID0gU3RyaW5nKHQuc2NvcmUpO1xuICAgIHRoaXMudGltZVZhbC50ZXh0Q29udGVudCA9IHRoaXMuZm9ybWF0VGltZSh0LnRpbWVTdXJ2aXZlZCk7XG4gICAgdGhpcy5jb21ib1ZhbC50ZXh0Q29udGVudCA9IGBcdTAwRDcke3QuY29tYm9NdWx0aXBsaWVyfWA7XG5cbiAgICAvLyA3LiBGaWx0cmF0aW9uIFByZXNzdXJlICYgVHVidWxhciBQcmVzc3VyZSBHYXVnZVxuICAgIGNvbnN0IHNsaWRlclRhcmdldCA9IFN0cmluZyhNYXRoLnJvdW5kKHQuZmlsdHJhdGlvblByZXNzdXJlICogMTAwKSk7XG4gICAgaWYgKGRvY3VtZW50LmFjdGl2ZUVsZW1lbnQgIT09IHRoaXMucHJlc3N1cmVTbGlkZXIpIHtcbiAgICAgIHRoaXMucHJlc3N1cmVTbGlkZXIudmFsdWUgPSBzbGlkZXJUYXJnZXQ7XG4gICAgfVxuICAgIHRoaXMucHJlc3N1cmVQY3QudGV4dENvbnRlbnQgPSBgJHtzbGlkZXJUYXJnZXR9JWA7XG5cbiAgICBjb25zdCB0dWJQY3QgPSBNYXRoLnJvdW5kKE1hdGgubWluKDEwMCwgdC50dWJ1bGFyUHJlc3N1cmUpKTtcbiAgICB0aGlzLnR1YnVsYXJWYWwudGV4dENvbnRlbnQgPSBgJHt0dWJQY3R9IG1tSGdgO1xuICAgIHRoaXMudHVidWxhckdhdWdlRmlsbC5zdHlsZS53aWR0aCA9IGAke3R1YlBjdH0lYDtcbiAgICB0aGlzLnR1YnVsYXJHYXVnZUZpbGwuZGF0YXNldC50b25lID1cbiAgICAgIHR1YlBjdCA+IDg0ID8gJ2RhbmdlcicgOiB0dWJQY3QgPiA2NSA/ICd3YXJuJyA6ICdvayc7XG5cbiAgICAvLyA4LiBTZWxlY3RpdmUgUmVhYnNvcnB0aW9uIEdhdGUgQnV0dG9uc1xuICAgIChbJ2dsdWNvc2UnLCAnd2F0ZXInLCAnc2FsdCddIGFzIEdhdGVJZFtdKS5mb3JFYWNoKChnYXRlKSA9PiB7XG4gICAgICBjb25zdCBsZXZlbCA9IHQuZ2F0ZXNbZ2F0ZV07XG4gICAgICB0aGlzLmdhdGVTdGF0ZUxhYmVsc1tnYXRlXS50ZXh0Q29udGVudCA9IEdBVEVfTEVWRUxfTEFCRUxTW2xldmVsXTtcbiAgICAgIHRoaXMuZ2F0ZUJ1dHRvbnNbZ2F0ZV0uZGF0YXNldC5sZXZlbCA9IFN0cmluZyhsZXZlbCk7XG4gICAgfSk7XG5cbiAgICAvLyA5LiBIaWdoLUZsb3cgQ2hlbWljYWwgRmx1c2ggQnV0dG9uXG4gICAgY29uc3QgcmVhZHkgPSB0LmZsdXNoQ29vbGRvd24gPD0gMDtcbiAgICB0aGlzLmZsdXNoQnRuLmRpc2FibGVkID0gIXJlYWR5O1xuICAgIHRoaXMuZmx1c2hCdG4uY2xhc3NMaXN0LnRvZ2dsZSgnaXMtcmVhZHknLCByZWFkeSk7XG4gICAgdGhpcy5mbHVzaEJ0bi5jbGFzc0xpc3QudG9nZ2xlKCdpcy11cmdlbnQnLCByZWFkeSAmJiB0LmFjdGl2ZUJsb2NrYWdlcyA+IDApO1xuICAgIHRoaXMuZmx1c2hTdWIudGV4dENvbnRlbnQgPSByZWFkeVxuICAgICAgPyB0LmFjdGl2ZUJsb2NrYWdlcyA+IDBcbiAgICAgICAgPyAnQ0xPVCBERVRFQ1RFRCEnXG4gICAgICAgIDogJ1JFQURZIFtTUEFDRV0nXG4gICAgICA6IGAke01hdGguY2VpbCh0LmZsdXNoQ29vbGRvd24pfXMgQ0RgO1xuICB9XG5cbiAgcHJpdmF0ZSBzZXRNZXRlclRvbmUoYmFyOiBIVE1MRWxlbWVudCwgdmFsOiBIVE1MRWxlbWVudCwgdG9uZTogJ29rJyB8ICd3YXJuJyB8ICdkYW5nZXInKTogdm9pZCB7XG4gICAgYmFyLmRhdGFzZXQudG9uZSA9IHRvbmU7XG4gICAgdmFsLmRhdGFzZXQudG9uZSA9IHRvbmU7XG4gIH1cblxuICBwcml2YXRlIGZvcm1hdFRpbWUoc2VjOiBudW1iZXIpOiBzdHJpbmcge1xuICAgIGNvbnN0IHRvdGFsID0gTWF0aC5mbG9vcihzZWMpO1xuICAgIGNvbnN0IG0gPSBNYXRoLmZsb29yKHRvdGFsIC8gNjApO1xuICAgIGNvbnN0IHMgPSB0b3RhbCAlIDYwO1xuICAgIHJldHVybiBgJHttfToke3MgPCAxMCA/ICcwJyA6ICcnfSR7c31gO1xuICB9XG59XG4iXSwKICAibWFwcGluZ3MiOiAiOzs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7OztBQUFBO0FBQUE7QUFBQSxhQUFPLFVBQVUsV0FBVztBQUFBO0FBQUE7OztBQ0E1QixNQUFBQSxpQkFBbUI7OztBQzREbkIsTUFBTSwwQkFBMEI7QUFHaEMsTUFBTSxtQkFBbUIsb0JBQUksUUFBMkI7QUFFeEQsV0FBUyxnQkFBOEM7QUFDckQsV0FBUSxXQUErQztBQUFBLEVBQ3pEO0FBRUEsV0FBUyxnQkFDUCxTQUNBLElBQ1k7QUFDWixRQUFJLGlCQUFpQixJQUFJLE9BQU8sR0FBRztBQUNqQyxhQUFPLFFBQVEsT0FBTyxJQUFJLE1BQU0sd0JBQXdCLENBQUM7QUFBQSxJQUMzRDtBQUNBLFdBQU8sSUFBSSxRQUFXLENBQUMsU0FBUyxXQUFXO0FBQ3pDLFVBQUksVUFBVTtBQUNkLFlBQU0sUUFBUSxXQUFXLE1BQU07QUFDN0IsWUFBSSxRQUFTO0FBQ2Isa0JBQVU7QUFDVix5QkFBaUIsSUFBSSxPQUFPO0FBQzVCLGdCQUFRO0FBQUEsVUFDTjtBQUFBLFFBQ0Y7QUFDQSxlQUFPLElBQUksTUFBTSx3QkFBd0IsQ0FBQztBQUFBLE1BQzVDLEdBQUcsdUJBQXVCO0FBRTFCLGNBQVEsUUFBUSxFQUNiLEtBQUssRUFBRSxFQUNQO0FBQUEsUUFDQyxDQUFDLFVBQVU7QUFDVCx1QkFBYSxLQUFLO0FBQ2xCLGNBQUksQ0FBQyxTQUFTO0FBQ1osc0JBQVU7QUFDVixvQkFBUSxLQUFLO0FBQUEsVUFDZjtBQUFBLFFBQ0Y7QUFBQSxRQUNBLENBQUMsUUFBUTtBQUNQLHVCQUFhLEtBQUs7QUFDbEIsY0FBSSxDQUFDLFNBQVM7QUFDWixzQkFBVTtBQUNWLG1CQUFPLEdBQUc7QUFBQSxVQUNaO0FBQUEsUUFDRjtBQUFBLE1BQ0Y7QUFBQSxJQUNKLENBQUM7QUFBQSxFQUNIO0FBRUEsV0FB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QSxRQUNGO0FBRUEsaUJBQVMsSUFBSSxHQUFHLElBQUksSUFBSSxRQUFRLFFBQVEsS0FBSztBQUMzQyx5QkFBZSxDQUFDLElBQUksUUFBUSxJQUFJLFFBQVEsQ0FBQyxHQUFHLE9BQU87QUFBQSxRQUNyRDtBQUFBLE1BQ0Y7QUFDQSw0QkFBc0IsV0FBVztBQUFBLElBQ25DO0FBQ0EsMEJBQXNCLFdBQVc7QUFHakMsVUFBTSxhQUFhLElBQUksYUFBYTtBQUNwQyxVQUFNLFNBQXFCO0FBQUEsTUFDekIsT0FBTztBQUFBLFFBQ0wsUUFBUSxXQUFXO0FBQUEsUUFDbkIsT0FBTyxXQUFXO0FBQUEsUUFDbEIsT0FBTztBQUFBLFFBQ1AsUUFBUTtBQUFBLFVBQ04sb0JBQW9CLFdBQVc7QUFBQSxVQUMvQixPQUFPLEVBQUUsR0FBRyxXQUFXLE1BQU07QUFBQSxVQUM3QixZQUFZO0FBQUEsUUFDZDtBQUFBLFFBQ0EsV0FBVztBQUFBLE1BQ2I7QUFBQSxNQUNBLElBQUksU0FBdUI7QUFDekIsY0FBTSxRQUFRLEtBQUssSUFBSSxHQUFHLEtBQUssTUFBTSxVQUFVLEVBQUUsQ0FBQztBQUNsRCxjQUFNLEtBQUssVUFBVTtBQUNyQixpQkFBUyxJQUFJLEdBQUcsSUFBSSxPQUFPLEtBQUs7QUFDOUIsY0FBSSxLQUFLLEVBQUU7QUFBQSxRQUNiO0FBQ0Esd0JBQWdCO0FBQ2hCLGdCQUFRO0FBQUEsTUFDVjtBQUFBLE1BQ0EsUUFBYztBQUNaLFlBQUksU0FBUztBQUFBLE1BQ2Y7QUFBQSxNQUNBLFNBQWU7QUFDYixZQUFJLFNBQVM7QUFBQSxNQUNmO0FBQUEsTUFDQSxPQUFPO0FBQUEsTUFDUCxTQUFTO0FBQUEsTUFDVCxZQUFZLEtBQW1CO0FBQzdCLFlBQUksWUFBWSxHQUFHO0FBQ25CLGdCQUFRO0FBQUEsTUFDVjtBQUFBLE1BQ0EsUUFBUSxNQUFjLE9BQXdCO0FBQzVDLFlBQUksUUFBUSxNQUFNLEtBQUs7QUFDdkIsd0JBQWdCO0FBQ2hCLGdCQUFRO0FBQUEsTUFDVjtBQUFBLE1BQ0EsVUFBVSxNQUFvQjtBQUM1QixZQUFJLFVBQVUsSUFBSTtBQUNsQix3QkFBZ0I7QUFDaEIsZ0JBQVE7QUFBQSxNQUNWO0FBQUEsTUFDQSxlQUF3QjtBQUN0QixjQUFNLEtBQUssSUFBSSxhQUFhO0FBQzVCLFlBQUksSUFBSTtBQUNOLDBCQUFnQjtBQUNoQixrQkFBUTtBQUFBLFFBQ1Y7QUFDQSxlQUFPO0FBQUEsTUFDVDtBQUFBLElBQ0Y7QUFFQSxXQUFPLE9BQU87QUFDZCxZQUFRO0FBQUEsRUFDVjtBQUVBLE9BQUssS0FBSzsiLAogICJuYW1lcyI6IFsiaW1wb3J0X3BoYXNlciIsICJQaGFzZXIiLCAiUGhhc2VyIl0KfQo=
