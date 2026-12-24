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

  // src/audio/soundscape.ts
  var Soundscape = class {
    manager;
    pulseTimer = null;
    stepIndex = 0;
    running = false;
    // Live musical parameters (0..1)
    alignmentFactor = 0.65;
    fatigueFactor = 0.25;
    lastTickTime = 0;
    // Warm Lydian/Major9 intervals for sunrise-to-starlight mood
    alignedNotes = [261.63, 329.63, 392, 493.88, 587.33, 493.88, 392, 329.63];
    groggyNotes = [220, 261.63, 293.66, 329.63, 261.63, 220, 196, 220];
    constructor() {
      this.manager = createAudio({
        bgmVolume: 0.42,
        sfxVolume: 0.65,
        muteStorageKey: "melatonin_horizon_muted"
      });
    }
    unlock() {
      this.manager.unlock();
      if (!this.running) {
        this.startAmbientLoop();
      }
    }
    isMuted() {
      return this.manager.isMuted();
    }
    toggleMute() {
      this.manager.unlock();
      const muted = this.manager.toggleMute();
      if (!muted && !this.running) {
        this.startAmbientLoop();
      }
      return muted;
    }
    /** Update ambient tempo/warmth smoothly from current circadian alignment & social jet lag */
    setMood(alignmentPct, socialJetLag) {
      this.alignmentFactor = Math.max(0, Math.min(1, alignmentPct / 100));
      this.fatigueFactor = Math.max(0, Math.min(1, socialJetLag / 100));
    }
    startAmbientLoop() {
      if (this.running) return;
      this.running = true;
      this.scheduleNextPulse();
    }
    scheduleNextPulse() {
      if (!this.running) return;
      const clarity = Math.max(0, Math.min(1, this.alignmentFactor * 0.7 + (1 - this.fatigueFactor) * 0.3));
      const bpm = 48 + clarity * 42;
      const stepMs = 60 / bpm * 1e3 * 0.5;
      this.playAmbientPulse(clarity);
      this.pulseTimer = window.setTimeout(() => {
        this.scheduleNextPulse();
      }, stepMs);
    }
    playAmbientPulse(clarity) {
      const ctx = this.manager.context;
      const bgmGain = this.manager.bgmGain;
      if (!ctx || !bgmGain || ctx.state !== "running" || this.manager.isMuted()) return;
      const now = ctx.currentTime;
      const idx = this.stepIndex % 8;
      this.stepIndex++;
      const notes = clarity < 0.42 ? this.groggyNotes : this.alignedNotes;
      const baseFreq = notes[idx];
      const detuneCents = (1 - clarity) * -18 * (idx % 2 === 0 ? 1 : -0.6);
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc.type = clarity > 0.55 ? "sine" : "triangle";
      osc.frequency.setValueAtTime(baseFreq, now);
      osc.detune.setValueAtTime(detuneCents, now);
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(340 + clarity * 1650, now);
      filter.Q.setValueAtTime(1.2, now);
      const amp = 0.09 + clarity * 0.05;
      gain.gain.setValueAtTime(1e-4, now);
      gain.gain.linearRampToValueAtTime(amp, now + 0.04 + (1 - clarity) * 0.08);
      gain.gain.exponentialRampToValueAtTime(1e-4, now + 0.85 + (1 - clarity) * 0.45);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(bgmGain);
      osc.start(now);
      osc.stop(now + 1.4);
      if (idx % 4 === 0) {
        const padFreq = idx === 0 ? clarity < 0.42 ? 110 : 130.81 : clarity < 0.42 ? 98 : 146.83;
        const padOsc = ctx.createOscillator();
        const padFilter = ctx.createBiquadFilter();
        const padGain = ctx.createGain();
        padOsc.type = "sine";
        padOsc.frequency.setValueAtTime(padFreq, now);
        padOsc.detune.setValueAtTime(detuneCents * 0.5, now);
        padFilter.type = "lowpass";
        padFilter.frequency.setValueAtTime(240 + clarity * 380, now);
        padGain.gain.setValueAtTime(1e-4, now);
        padGain.gain.linearRampToValueAtTime(0.11, now + 0.35);
        padGain.gain.exponentialRampToValueAtTime(1e-4, now + 2.4);
        padOsc.connect(padFilter);
        padFilter.connect(padGain);
        padGain.connect(bgmGain);
        padOsc.start(now);
        padOsc.stop(now + 2.5);
      }
    }
    /** Crisp horological wooden/glass tick when dragging or stepping a dial token */
    playDialTick(pitchBoost = 0) {
      const ctx = this.manager.context;
      const sfxGain = this.manager.sfxGain;
      if (!ctx || !sfxGain || ctx.state !== "running" || this.manager.isMuted()) return;
      const now = ctx.currentTime;
      if (now - this.lastTickTime < 0.045) return;
      this.lastTickTime = now;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      const f = 680 + pitchBoost * 180;
      osc.frequency.setValueAtTime(f, now);
      osc.frequency.exponentialRampToValueAtTime(f * 0.55, now + 0.032);
      gain.gain.setValueAtTime(1e-3, now);
      gain.gain.linearRampToValueAtTime(0.18, now + 4e-3);
      gain.gain.exponentialRampToValueAtTime(1e-4, now + 0.038);
      osc.connect(gain);
      gain.connect(sfxGain);
      osc.start(now);
      osc.stop(now + 0.042);
    }
    /** Toggle click for enabling/disabling caffeine or night phone */
    playToggle(active) {
      const ctx = this.manager.context;
      const sfxGain = this.manager.sfxGain;
      if (!ctx || !sfxGain || ctx.state !== "running" || this.manager.isMuted()) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(active ? 440 : 520, now);
      osc.frequency.exponentialRampToValueAtTime(active ? 660 : 340, now + 0.09);
      gain.gain.setValueAtTime(1e-3, now);
      gain.gain.linearRampToValueAtTime(0.2, now + 0.01);
      gain.gain.exponentialRampToValueAtTime(1e-4, now + 0.11);
      osc.connect(gain);
      gain.connect(sfxGain);
      osc.start(now);
      osc.stop(now + 0.12);
    }
    /** Luminous shimmering photon chime when morning blue-sky light hits the retina */
    playPhotonChime() {
      const ctx = this.manager.context;
      const sfxGain = this.manager.sfxGain;
      if (!ctx || !sfxGain || ctx.state !== "running" || this.manager.isMuted()) return;
      const now = ctx.currentTime;
      const freqs = [587.33, 880, 1174.66];
      freqs.forEach((f, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        const t = now + i * 0.055;
        osc.frequency.setValueAtTime(f, t);
        gain.gain.setValueAtTime(1e-4, t);
        gain.gain.linearRampToValueAtTime(0.16 - i * 0.03, t + 0.02);
        gain.gain.exponentialRampToValueAtTime(1e-4, t + 0.72);
        osc.connect(gain);
        gain.connect(sfxGain);
        osc.start(t);
        osc.stop(t + 0.76);
      });
    }
    /** Sharp electric-blue interference pulse when midnight phone tricks the retina */
    playPhoneGlareWarning() {
      const ctx = this.manager.context;
      const sfxGain = this.manager.sfxGain;
      if (!ctx || !sfxGain || ctx.state !== "running" || this.manager.isMuted()) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(310, now);
      osc.frequency.linearRampToValueAtTime(220, now + 0.24);
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(920, now);
      filter.Q.setValueAtTime(3.2, now);
      gain.gain.setValueAtTime(1e-3, now);
      gain.gain.linearRampToValueAtTime(0.16, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(1e-4, now + 0.28);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(sfxGain);
      osc.start(now);
      osc.stop(now + 0.3);
    }
    /** Warm resolving chord when a day finishes or a scenario is won */
    playDayComplete(good) {
      const ctx = this.manager.context;
      const sfxGain = this.manager.sfxGain;
      if (!ctx || !sfxGain || ctx.state !== "running" || this.manager.isMuted()) return;
      const now = ctx.currentTime;
      const chord = good ? [392, 493.88, 587.33, 783.99] : [329.63, 311.13, 261.63];
      chord.forEach((f, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "triangle";
        const t = now + i * 0.065;
        osc.frequency.setValueAtTime(f, t);
        gain.gain.setValueAtTime(1e-4, t);
        gain.gain.linearRampToValueAtTime(0.14, t + 0.03);
        gain.gain.exponentialRampToValueAtTime(1e-4, t + 0.85);
        osc.connect(gain);
        gain.connect(sfxGain);
        osc.start(t);
        osc.stop(t + 0.9);
      });
    }
    dispose() {
      this.running = false;
      if (this.pulseTimer !== null) {
        window.clearTimeout(this.pulseTimer);
        this.pulseTimer = null;
      }
      this.manager.dispose();
    }
  };

  // src/sim/circadian.ts
  var CAFFEINE_HALF_LIFE_HOURS = 5.5;
  var MELATONIN_OFFSET_FROM_MORNING_LIGHT = 14;
  function wrapHour(h) {
    const m = h % 24;
    return m < 0 ? m + 24 : m;
  }
  function signedHourDiff(to, from) {
    let d = wrapHour(to) - wrapHour(from);
    if (d > 12) d -= 24;
    if (d < -12) d += 24;
    return d;
  }
  function forwardHours(current, start) {
    return wrapHour(current - start);
  }
  function snapQuarterHour(h) {
    return wrapHour(Math.round(h * 4) / 4);
  }
  function formatHour24(h) {
    const wrapped = wrapHour(h);
    const totalMins = Math.round(wrapped * 60) % (24 * 60);
    const hh = Math.floor(totalMins / 60);
    const mm = totalMins % 60;
    return `${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}`;
  }
  function formatPhaseOffset(offset) {
    if (Math.abs(offset) < 0.15) return "Aligned";
    const sign = offset > 0 ? "+" : "\u2212";
    return `${sign}${Math.abs(offset).toFixed(1)}h`;
  }
  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }
  function gaussian(dist, sigma) {
    return Math.exp(-0.5 * (dist / sigma) * (dist / sigma));
  }
  function evaluateDay(scenario, schedule, currentPhaseOffset, currentSocialJetLag, previousLightHour) {
    const scheduleEffectiveness = clamp(1 - currentSocialJetLag * 42e-4, 0.56, 1);
    const idealMorningLight = wrapHour(scenario.sunriseHour + 0.5);
    const biologicalDawn = wrapHour(idealMorningLight + currentPhaseOffset);
    const lightRelativeToBioDawn = signedHourDiff(schedule.lightHour, biologicalDawn);
    const lightRelativeToSolarDawn = signedHourDiff(schedule.lightHour, idealMorningLight);
    const isDaylightExposure = schedule.lightHour >= scenario.sunriseHour - 0.5 && schedule.lightHour <= scenario.sunsetHour - 0.5;
    const daylightStrength = isDaylightExposure ? 1 : 0.35;
    let lightShift = 0;
    if (Math.abs(currentPhaseOffset) > 0.05) {
      const pullTowardSolar = clamp(lightRelativeToBioDawn * 0.65, -2, 2);
      const solarAnchorError = clamp(lightRelativeToSolarDawn * 0.25, -1.2, 1.2);
      lightShift = (pullTowardSolar + solarAnchorError * 0.35) * daylightStrength * scheduleEffectiveness;
    } else {
      lightShift = clamp(lightRelativeToSolarDawn * 0.45, -1.6, 1.6) * daylightStrength * scheduleEffectiveness;
    }
    let phoneMelatoninDelay = 0;
    let phonePhaseDelay = 0;
    let phoneInNightWindow = false;
    if (schedule.phoneEnabled) {
      const distFromMidnight = Math.abs(signedHourDiff(schedule.phoneHour, 0));
      phoneInNightWindow = distFromMidnight <= 4;
      if (phoneInNightWindow) {
        const severity = clamp(1 - distFromMidnight / 4.5, 0.35, 1);
        phoneMelatoninDelay = 1.4 + severity * 1.4;
        phonePhaseDelay = (0.75 + severity * 0.85) * (1 + currentSocialJetLag * 4e-3);
      } else {
        phoneMelatoninDelay = 0.15;
        phonePhaseDelay = 0.05;
      }
    }
    const idealMealHour = wrapHour(scenario.targetSleepStart - 3.5);
    const mealRelativeToIdeal = signedHourDiff(schedule.mealHour, idealMealHour);
    const lateMealHours = Math.max(0, signedHourDiff(schedule.mealHour, wrapHour(scenario.targetSleepStart - 2.5)));
    const mealPhaseDrift = lateMealHours > 0 ? clamp(lateMealHours * 0.16, 0, 0.75) : 0;
    let totalShift = lightShift + phonePhaseDelay + mealPhaseDrift;
    totalShift = clamp(totalShift, -2.1, 2.4);
    let nextPhaseOffset = currentPhaseOffset + totalShift;
    if (Math.abs(lightRelativeToSolarDawn) <= 0.75 && !phoneInNightWindow && lateMealHours <= 0.5 && Math.sign(currentPhaseOffset) !== 0 && Math.sign(nextPhaseOffset) !== Math.sign(currentPhaseOffset)) {
      nextPhaseOffset = 0;
      totalShift = -currentPhaseOffset;
    }
    nextPhaseOffset = clamp(nextPhaseOffset, -8, 8);
    const effectivePhase = currentPhaseOffset + totalShift * 0.55;
    const effectiveWakeAnchor = wrapHour(
      schedule.lightHour * 0.55 + wrapHour(idealMorningLight + effectivePhase) * 0.45
    );
    const cortisolPeakHour = wrapHour(effectiveWakeAnchor + 1.75);
    const baseMelatoninOnset = wrapHour(
      schedule.lightHour + MELATONIN_OFFSET_FROM_MORNING_LIGHT + effectivePhase * 0.35 + phoneMelatoninDelay
    );
    let caffeineAtMelatonin = 0;
    if (schedule.caffeineEnabled) {
      const dt = forwardHours(baseMelatoninOnset, schedule.caffeineHour);
      if (dt >= 0 && dt <= 18) {
        caffeineAtMelatonin = Math.pow(0.5, dt / CAFFEINE_HALF_LIFE_HOURS);
      }
    }
    const caffeineAtMelatoninPct = Math.round(caffeineAtMelatonin * 100);
    const samples = [];
    const sampleCount = 96;
    const targetMidPeak = wrapHour((scenario.targetPeakStart + scenario.targetPeakEnd) / 2);
    for (let i = 0; i < sampleCount; i++) {
      const hour = i / sampleCount * 24;
      const dCort = signedHourDiff(hour, cortisolPeakHour);
      const cortSigma = dCort >= 0 ? 4.2 : 2.1;
      const cortisol = clamp(
        0.12 + 0.88 * gaussian(dCort, cortSigma) * (1 - currentSocialJetLag * 22e-4),
        0.06,
        1
      );
      const melPeak = wrapHour(baseMelatoninOnset + 4.25);
      const dMel = signedHourDiff(hour, melPeak);
      const melAmplitude = clamp(
        1 - (phoneInNightWindow ? 0.34 : 0) - Math.max(0, caffeineAtMelatonin - 0.15) * 0.35,
        0.32,
        1
      );
      let melatonin = gaussian(dMel, 3.1) * melAmplitude;
      if (phoneInNightWindow) {
        const dPhone = Math.abs(signedHourDiff(hour, schedule.phoneHour));
        if (dPhone < 2.2) {
          melatonin *= clamp(0.28 + dPhone / 2.2 * 0.72, 0.25, 1);
        }
      }
      melatonin = clamp(melatonin, 0.02, 1);
      let caffeine = 0;
      if (schedule.caffeineEnabled) {
        const dtCaf = forwardHours(hour, schedule.caffeineHour);
        if (dtCaf < 18) {
          const ramp = clamp(dtCaf / 0.35, 0, 1);
          caffeine = ramp * Math.pow(0.5, dtCaf / CAFFEINE_HALF_LIFE_HOURS);
        }
      }
      const sinceWake = forwardHours(hour, effectiveWakeAnchor);
      let adenosine = 0;
      if (sinceWake <= 16.5) {
        adenosine = clamp(0.12 + sinceWake / 16.5 * 0.82, 0.1, 0.96);
      } else {
        const sleepProgress = (sinceWake - 16.5) / 7.5;
        adenosine = clamp(0.94 * (1 - sleepProgress * 0.86), 0.12, 0.94);
      }
      const cafBoost = caffeine * 0.18 * (1 - melatonin);
      const groggyPenalty = currentSocialJetLag * 25e-4;
      const cognitive = clamp(
        cortisol * 0.72 + (1 - melatonin) * 0.25 + cafBoost - adenosine * 0.22 - groggyPenalty,
        0.05,
        1
      );
      samples.push({ hour, cortisol, melatonin, adenosine, caffeine, cognitive });
    }
    const phaseError = Math.abs(nextPhaseOffset);
    const melTargetError = Math.abs(signedHourDiff(baseMelatoninOnset, wrapHour(scenario.targetSleepStart - 1)));
    const alignmentRaw = 100 - phaseError * 14.5 - melTargetError * 5.2 - (isDaylightExposure ? 0 : 12);
    const alignmentPct = Math.round(clamp(alignmentRaw, 8, 100));
    let peakSum = 0;
    let peakCount = 0;
    for (const s of samples) {
      const inTarget = s.hour >= scenario.targetPeakStart && s.hour <= scenario.targetPeakEnd;
      if (inTarget) {
        peakSum += s.cognitive;
        peakCount++;
      }
    }
    const avgTargetCog = peakCount > 0 ? peakSum / peakCount : 0.5;
    const peakClockMatch = 1 - clamp(Math.abs(signedHourDiff(cortisolPeakHour, targetMidPeak)) / 7, 0, 1);
    const cognitiveRaw = avgTargetCog * 72 + peakClockMatch * 36 - currentSocialJetLag * 0.22 - (phoneInNightWindow ? 8 : 0);
    const cognitivePct = Math.round(clamp(cognitiveRaw, 10, 100));
    const caffeineSleepPenalty = Math.max(0, caffeineAtMelatonin - 0.14) * 58;
    const lateMealPenalty = lateMealHours * 7.5;
    const phoneSleepPenalty = phoneInNightWindow ? 24 + phoneMelatoninDelay * 4 : 0;
    const horizonDriftPenalty = Math.max(0, melTargetError - 0.75) * 8.5;
    const sleepRaw = 100 - caffeineSleepPenalty - lateMealPenalty - phoneSleepPenalty - horizonDriftPenalty - currentSocialJetLag * 0.14;
    const sleepQualityPct = Math.round(clamp(sleepRaw, 10, 100));
    let sjlDelta = 0;
    const scheduleDriftFromSolar = Math.abs(lightRelativeToSolarDawn);
    if (scheduleDriftFromSolar > 2.2) {
      sjlDelta += (scheduleDriftFromSolar - 2) * 4.2;
    }
    if (previousLightHour !== null) {
      const dayToDayJump = Math.abs(signedHourDiff(schedule.lightHour, previousLightHour));
      if (dayToDayJump > 3.25) {
        sjlDelta += (dayToDayJump - 3) * 3.8;
      }
    }
    if (phoneInNightWindow) {
      sjlDelta += 7.5;
    }
    if (lateMealHours > 1.5) {
      sjlDelta += 3;
    }
    if (scheduleDriftFromSolar <= 1.75 && !phoneInNightWindow) {
      sjlDelta -= 11.5;
    } else if (scheduleDriftFromSolar <= 2.5 && !phoneInNightWindow) {
      sjlDelta -= 5;
    }
    if (sleepQualityPct >= 80) {
      sjlDelta -= 4.5;
    }
    const nextSocialJetLag = Math.round(clamp(currentSocialJetLag + sjlDelta, 0, 100));
    const socialJetLagDelta = nextSocialJetLag - currentSocialJetLag;
    const dayScore = Math.round(
      alignmentPct * 0.38 + cognitivePct * 0.32 + sleepQualityPct * 0.3
    );
    const insights = [];
    if (Math.abs(lightRelativeToSolarDawn) <= 1 && isDaylightExposure) {
      insights.push({
        tone: "good",
        text: `Morning photons at ${formatHour24(schedule.lightHour)} cleanly reset the SCN clock.`
      });
    } else if (!isDaylightExposure) {
      insights.push({
        tone: "bad",
        text: `Light at ${formatHour24(schedule.lightHour)} missed natural daylight; place near sunrise.`
      });
    } else {
      insights.push({
        tone: "warn",
        text: `Morning light (${formatHour24(schedule.lightHour)}) is ${Math.abs(lightRelativeToSolarDawn).toFixed(1)}h off solar dawn.`
      });
    }
    if (phoneInNightWindow) {
      insights.push({
        tone: "bad",
        text: `Midnight screen glare delayed melatonin by +${phoneMelatoninDelay.toFixed(1)}h and blunted sleep.`
      });
    }
    if (schedule.caffeineEnabled && caffeineAtMelatoninPct >= 22) {
      insights.push({
        tone: "warn",
        text: `${caffeineAtMelatoninPct}% caffeine lingered at melatonin onset (${formatHour24(baseMelatoninOnset)}). Shift earlier.`
      });
    } else if (schedule.caffeineEnabled) {
      insights.push({
        tone: "good",
        text: `Caffeine half-life cleared to ${caffeineAtMelatoninPct}% before melatonin horizon.`
      });
    }
    if (lateMealHours > 0.75) {
      insights.push({
        tone: "warn",
        text: `Late meal at ${formatHour24(schedule.mealHour)} caused peripheral clock drift.`
      });
    } else if (Math.abs(mealRelativeToIdeal) <= 1.75) {
      insights.push({
        tone: "good",
        text: `Dinner at ${formatHour24(schedule.mealHour)} anchored peripheral clocks cleanly.`
      });
    }
    if (socialJetLagDelta > 3) {
      insights.push({
        tone: "bad",
        text: `Social jet lag rose (+${socialJetLagDelta}%), dampening future phase shifts.`
      });
    } else if (socialJetLagDelta <= -5 && currentSocialJetLag > 5) {
      insights.push({
        tone: "good",
        text: `Consistent timing reduced social jet lag (${socialJetLagDelta}%).`
      });
    }
    return {
      startPhaseOffset: currentPhaseOffset,
      nextPhaseOffset,
      phaseShiftDelta: totalShift,
      melatoninOnsetHour: baseMelatoninOnset,
      cortisolPeakHour,
      caffeineAtMelatoninPct,
      phoneMelatoninDelay,
      alignmentPct,
      cognitivePct,
      sleepQualityPct,
      dayScore,
      nextSocialJetLag,
      socialJetLagDelta,
      scheduleEffectiveness,
      samples,
      insights: insights.slice(0, 3)
    };
  }
  function getBiologicalPhaseLabel(sample) {
    if (sample.melatonin >= 0.52) {
      return { label: "Melatonin Horizon", color: "#A89BFF" };
    }
    if (sample.cortisol >= 0.68 && sample.cognitive >= 0.62) {
      return { label: "Peak Cognitive Focus", color: "#FFD166" };
    }
    if (sample.cortisol >= 0.5) {
      return { label: "Cortisol Awakening", color: "#FF9F43" };
    }
    if (sample.adenosine >= 0.72 && sample.melatonin < 0.4) {
      return { label: "Evening Wind-Down", color: "#F48C5F" };
    }
    return { label: "Daylight Cruise", color: "#7DD3FC" };
  }

  // src/render/dialRenderer.ts
  function hourToAngle(hour) {
    return (wrapHour(hour) - 12) / 24 * Math.PI * 2 - Math.PI / 2;
  }
  function angleToHour(angle) {
    const norm = (angle + Math.PI / 2) / (Math.PI * 2);
    return wrapHour(norm * 24 + 12);
  }
  function getDaylightColor(hour, sunrise, sunset) {
    const h = wrapHour(hour);
    const stops = [
      [0, [18, 27, 58]],
      [Math.max(0.5, sunrise - 1.6), [22, 34, 72]],
      [sunrise - 0.5, [156, 76, 98]],
      [sunrise + 0.2, [246, 142, 86]],
      [sunrise + 1.3, [252, 188, 114]],
      [sunrise + 2.6, [92, 198, 245]],
      [12, [118, 218, 255]],
      [sunset - 2.3, [86, 186, 240]],
      [sunset - 0.9, [246, 158, 92]],
      [sunset + 0.1, [226, 102, 78]],
      [sunset + 1.2, [104, 58, 104]],
      [Math.min(23.5, sunset + 2.5), [22, 33, 70]],
      [24, [18, 27, 58]]
    ];
    for (let i = 0; i < stops.length - 1; i++) {
      const [h0, c0] = stops[i];
      const [h1, c1] = stops[i + 1];
      if (h >= h0 && h <= h1) {
        const t = h1 > h0 ? (h - h0) / (h1 - h0) : 0;
        return lerpRgb(c0, c1, t);
      }
    }
    return "rgb(18,27,58)";
  }
  function lerpRgb(a, b, t) {
    const k = Math.max(0, Math.min(1, t));
    const r = Math.round(a[0] + (b[0] - a[0]) * k);
    const g = Math.round(a[1] + (b[1] - a[1]) * k);
    const bl = Math.round(a[2] + (b[2] - a[2]) * k);
    return `rgb(${r},${g},${bl})`;
  }
  var TOKEN_META = {
    light: {
      label: "Morning Light",
      shortLabel: "SUN",
      color: "#FFD166",
      glow: "rgba(255, 209, 102, 0.55)"
    },
    meal: {
      label: "Last Meal",
      shortLabel: "MEAL",
      color: "#FB923C",
      glow: "rgba(251, 146, 60, 0.5)"
    },
    caffeine: {
      label: "Caffeine",
      shortLabel: "CAF",
      color: "#34D399",
      glow: "rgba(52, 211, 153, 0.5)"
    },
    phone: {
      label: "Night Phone",
      shortLabel: "PHONE",
      color: "#38BDF8",
      glow: "rgba(56, 189, 248, 0.6)"
    }
  };
  var DialRenderer = class {
    stars = [];
    constructor() {
      let seed = 4219;
      const rand = () => {
        seed = seed * 16807 % 2147483647;
        return (seed - 1) / 2147483646;
      };
      for (let i = 0; i < 85; i++) {
        this.stars.push({
          x: rand(),
          y: rand(),
          r: 0.7 + rand() * 1.4,
          phase: rand() * Math.PI * 2
        });
      }
    }
    computeGeometry(width, height, dialCenterX, dialCenterY, maxRadius) {
      const outerR = Math.max(88, Math.min(maxRadius, Math.min(width, height) * 0.45));
      return {
        cx: dialCenterX,
        cy: dialCenterY,
        outerR,
        tokenR: outerR * 0.905,
        curveOuterR: outerR * 0.78,
        curveInnerR: outerR * 0.36,
        coreR: outerR * 0.31
      };
    }
    getTokenPosition(geo, hour) {
      const a = hourToAngle(hour);
      return {
        x: geo.cx + Math.cos(a) * geo.tokenR,
        y: geo.cy + Math.sin(a) * geo.tokenR
      };
    }
    hitTestToken(geo, schedule, px, py, hitRadius = 32) {
      const order = ["light", "caffeine", "meal", "phone"];
      let best = null;
      let bestDist = hitRadius;
      for (const id of order) {
        const hour = this.getHourForToken(schedule, id);
        const pos = this.getTokenPosition(geo, hour);
        const d = Math.hypot(px - pos.x, py - pos.y);
        if (d < bestDist) {
          bestDist = d;
          best = id;
        }
      }
      return best;
    }
    getHourForToken(schedule, id) {
      switch (id) {
        case "light":
          return schedule.lightHour;
        case "meal":
          return schedule.mealHour;
        case "caffeine":
          return schedule.caffeineHour;
        case "phone":
          return schedule.phoneHour;
      }
    }
    render(ctx, width, height, geo, state) {
      const { cx, cy, outerR } = geo;
      this.drawBackdrop(ctx, width, height, geo, state);
      ctx.save();
      const dialBg = ctx.createRadialGradient(cx, cy, geo.coreR * 0.5, cx, cy, outerR * 1.15);
      dialBg.addColorStop(0, "rgba(20, 30, 62, 0.94)");
      dialBg.addColorStop(0.68, "rgba(13, 20, 42, 0.92)");
      dialBg.addColorStop(1, "rgba(9, 14, 30, 0.0)");
      ctx.fillStyle = dialBg;
      ctx.beginPath();
      ctx.arc(cx, cy, outerR * 1.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      this.drawDaylightRing(ctx, geo, state.scenario);
      this.drawTargetArcs(ctx, geo, state.scenario);
      this.drawHorizonLine(ctx, geo, state.scenario);
      this.drawBiologicalCurves(ctx, geo, state);
      this.drawMelatoninHorizonChord(ctx, geo, state);
      this.drawClockTicksAndLabels(ctx, geo);
      this.drawPhotonsAndRipples(ctx, geo, state);
      if (state.simulating || state.isTitle) {
        this.drawCelestialCursor(ctx, geo, state);
      }
      this.drawCentralSCN(ctx, geo, state);
      this.drawTokens(ctx, geo, state);
    }
    drawBackdrop(ctx, width, height, geo, state) {
      const activeHour = state.simulating || state.isTitle ? state.simHour : state.schedule.lightHour;
      const isDay = activeHour >= state.scenario.sunriseHour && activeHour <= state.scenario.sunsetHour;
      const bgGrad = ctx.createLinearGradient(0, 0, 0, height);
      if (isDay && state.simulating) {
        bgGrad.addColorStop(0, "#10213E");
        bgGrad.addColorStop(0.5, "#132445");
        bgGrad.addColorStop(1, "#0B1328");
      } else {
        bgGrad.addColorStop(0, "#0C142B");
        bgGrad.addColorStop(0.55, "#111B36");
        bgGrad.addColorStop(1, "#090E1F");
      }
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, height);
      const warmGlow = ctx.createRadialGradient(
        geo.cx - geo.outerR * 0.75,
        geo.cy - geo.outerR * 0.25,
        10,
        geo.cx - geo.outerR * 0.5,
        geo.cy,
        geo.outerR * 1.45
      );
      warmGlow.addColorStop(0, "rgba(248, 152, 92, 0.14)");
      warmGlow.addColorStop(0.5, "rgba(248, 152, 92, 0.04)");
      warmGlow.addColorStop(1, "rgba(248, 152, 92, 0)");
      ctx.fillStyle = warmGlow;
      ctx.fillRect(0, 0, width, height);
      const melGlow = ctx.createRadialGradient(
        geo.cx + geo.outerR * 0.65,
        geo.cy + geo.outerR * 0.45,
        10,
        geo.cx + geo.outerR * 0.45,
        geo.cy + geo.outerR * 0.3,
        geo.outerR * 1.3
      );
      melGlow.addColorStop(0, "rgba(139, 122, 255, 0.13)");
      melGlow.addColorStop(1, "rgba(139, 122, 255, 0)");
      ctx.fillStyle = melGlow;
      ctx.fillRect(0, 0, width, height);
      for (const s of this.stars) {
        const twinkle = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(state.timeSec * 1.6 + s.phase));
        ctx.fillStyle = `rgba(226, 236, 255, ${(twinkle * 0.45).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(s.x * width, s.y * height, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    drawDaylightRing(ctx, geo, scenario) {
      const segments = 96;
      const ringThickness = Math.max(12, geo.outerR * 0.085);
      const midR = geo.outerR - ringThickness * 0.5;
      ctx.save();
      ctx.lineCap = "butt";
      ctx.lineWidth = ringThickness;
      for (let i = 0; i < segments; i++) {
        const h0 = i / segments * 24;
        const h1 = (i + 1.15) / segments * 24;
        const a0 = hourToAngle(h0);
        const a1 = hourToAngle(h1);
        ctx.strokeStyle = getDaylightColor(h0, scenario.sunriseHour, scenario.sunsetHour);
        ctx.beginPath();
        ctx.arc(geo.cx, geo.cy, midR, a0, a1);
        ctx.stroke();
      }
      ctx.strokeStyle = "rgba(255, 244, 224, 0.22)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(geo.cx, geo.cy, geo.outerR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = "rgba(255, 255, 255, 0.14)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(geo.cx, geo.cy, geo.outerR - ringThickness, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = "rgba(255, 255, 255, 0.1)";
      ctx.setLineDash([4, 6]);
      ctx.beginPath();
      ctx.arc(geo.cx, geo.cy, geo.tokenR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }
    drawTargetArcs(ctx, geo, scenario) {
      const r = geo.outerR + Math.max(7, geo.outerR * 0.042);
      ctx.save();
      const p0 = hourToAngle(scenario.targetPeakStart);
      const p1 = hourToAngle(scenario.targetPeakEnd);
      ctx.strokeStyle = "rgba(255, 209, 102, 0.85)";
      ctx.lineWidth = 3.5;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.arc(geo.cx, geo.cy, r, p0, p1);
      ctx.stroke();
      const s0 = hourToAngle(scenario.targetSleepStart);
      const s1 = hourToAngle(scenario.targetSleepEnd);
      ctx.strokeStyle = "rgba(168, 155, 255, 0.72)";
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(geo.cx, geo.cy, r, s0, s1);
      ctx.stroke();
      const fontSize = Math.max(10, Math.round(geo.outerR * 0.052));
      ctx.font = `700 ${fontSize}px "SpaceMono", monospace`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const peakMid = hourToAngle((scenario.targetPeakStart + scenario.targetPeakEnd) * 0.5);
      ctx.fillStyle = "#FFD166";
      ctx.fillText(
        "PEAK FOCUS",
        geo.cx + Math.cos(peakMid) * (r + fontSize * 1.1),
        geo.cy + Math.sin(peakMid) * (r + fontSize * 1.1)
      );
      const sleepMid = hourToAngle(wrapHour(scenario.targetSleepStart + forwardHours(scenario.targetSleepEnd, scenario.targetSleepStart) * 0.5));
      ctx.fillStyle = "#B8ADFF";
      ctx.fillText(
        "TARGET SLEEP",
        geo.cx + Math.cos(sleepMid) * (r + fontSize * 1.1),
        geo.cy + Math.sin(sleepMid) * (r + fontSize * 1.1)
      );
      ctx.restore();
    }
    drawHorizonLine(ctx, geo, scenario) {
      const aRise = hourToAngle(scenario.sunriseHour);
      const aSet = hourToAngle(scenario.sunsetHour);
      const r = geo.outerR * 0.83;
      ctx.save();
      const x1 = geo.cx + Math.cos(aRise) * r;
      const y1 = geo.cy + Math.sin(aRise) * r;
      const x2 = geo.cx + Math.cos(aSet) * r;
      const y2 = geo.cy + Math.sin(aSet) * r;
      const grad = ctx.createLinearGradient(x1, y1, x2, y2);
      grad.addColorStop(0, "rgba(255, 180, 110, 0.45)");
      grad.addColorStop(0.5, "rgba(255, 255, 255, 0.08)");
      grad.addColorStop(1, "rgba(232, 122, 72, 0.45)");
      ctx.strokeStyle = grad;
      ctx.lineWidth = 1.25;
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }
    drawBiologicalCurves(ctx, geo, state) {
      const { samples } = state.metrics;
      const span = geo.curveOuterR - geo.curveInnerR;
      ctx.save();
      ctx.strokeStyle = "rgba(255, 255, 255, 0.07)";
      ctx.lineWidth = 1;
      for (const frac of [0.25, 0.55, 0.85]) {
        ctx.beginPath();
        ctx.arc(geo.cx, geo.cy, geo.curveInnerR + span * frac, 0, Math.PI * 2);
        ctx.stroke();
      }
      this.drawPolarAreaCurve(
        ctx,
        geo,
        samples,
        (s) => s.cortisol,
        "rgba(255, 209, 102, 0.22)",
        "rgba(255, 209, 102, 0.92)",
        2.2
      );
      this.drawPolarAreaCurve(
        ctx,
        geo,
        samples,
        (s) => s.melatonin,
        "rgba(146, 132, 255, 0.28)",
        "rgba(176, 165, 255, 0.95)",
        2.4
      );
      ctx.beginPath();
      for (let i = 0; i <= samples.length; i++) {
        const s = samples[i % samples.length];
        const a = hourToAngle(s.hour);
        const r = geo.curveInnerR + span * (0.08 + s.adenosine * 0.72);
        const x = geo.cx + Math.cos(a) * r;
        const y = geo.cy + Math.sin(a) * r;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.strokeStyle = "rgba(244, 140, 95, 0.58)";
      ctx.lineWidth = 1.6;
      ctx.setLineDash([4, 4]);
      ctx.stroke();
      ctx.setLineDash([]);
      if (state.schedule.caffeineEnabled) {
        this.drawCaffeineDecayArc(ctx, geo, state);
      }
      ctx.restore();
    }
    drawPolarAreaCurve(ctx, geo, samples, selector, fillStyle, strokeStyle, lineWidth) {
      const span = geo.curveOuterR - geo.curveInnerR;
      ctx.beginPath();
      for (let i = 0; i <= samples.length; i++) {
        const s = samples[i % samples.length];
        const a = hourToAngle(s.hour);
        const r = geo.curveInnerR + span * (0.06 + selector(s) * 0.9);
        const x = geo.cx + Math.cos(a) * r;
        const y = geo.cy + Math.sin(a) * r;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.fillStyle = fillStyle;
      ctx.fill();
      ctx.strokeStyle = strokeStyle;
      ctx.lineWidth = lineWidth;
      ctx.stroke();
    }
    drawCaffeineDecayArc(ctx, geo, state) {
      const startH = state.schedule.caffeineHour;
      const melOnset = state.metrics.melatoninOnsetHour;
      const arcR = geo.curveOuterR + (geo.tokenR - geo.curveOuterR) * 0.36;
      const steps = 44;
      const maxHours = 13.5;
      ctx.save();
      ctx.lineCap = "round";
      for (let i = 0; i < steps; i++) {
        const dt0 = i / steps * maxHours;
        const dt1 = (i + 1) / steps * maxHours;
        const conc = Math.pow(0.5, dt0 / CAFFEINE_HALF_LIFE_HOURS);
        if (conc < 0.08) break;
        const h0 = wrapHour(startH + dt0);
        const h1 = wrapHour(startH + dt1);
        const a0 = hourToAngle(h0);
        const a1 = hourToAngle(h1);
        const distPastMel = forwardHours(h0, melOnset);
        const overlapsMelatonin = distPastMel >= 0 && distPastMel <= 7.5 && conc >= 0.18;
        ctx.strokeStyle = overlapsMelatonin ? `rgba(251, 113, 133, ${(0.35 + conc * 0.65).toFixed(2)})` : `rgba(52, 211, 153, ${(0.25 + conc * 0.7).toFixed(2)})`;
        ctx.lineWidth = Math.max(2, conc * 7.5);
        ctx.beginPath();
        ctx.arc(geo.cx, geo.cy, arcR, a0, a1);
        ctx.stroke();
      }
      const halfAngle = hourToAngle(startH + CAFFEINE_HALF_LIFE_HOURS);
      const tx = geo.cx + Math.cos(halfAngle) * arcR;
      const ty = geo.cy + Math.sin(halfAngle) * arcR;
      ctx.fillStyle = "#34D399";
      ctx.beginPath();
      ctx.arc(tx, ty, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    drawMelatoninHorizonChord(ctx, geo, state) {
      const aLight = hourToAngle(state.schedule.lightHour);
      const aMel = hourToAngle(state.metrics.melatoninOnsetHour);
      const r = geo.curveOuterR * 0.98;
      const x1 = geo.cx + Math.cos(aLight) * r;
      const y1 = geo.cy + Math.sin(aLight) * r;
      const x2 = geo.cx + Math.cos(aMel) * r;
      const y2 = geo.cy + Math.sin(aMel) * r;
      ctx.save();
      ctx.strokeStyle = "rgba(168, 155, 255, 0.35)";
      ctx.lineWidth = 1.4;
      ctx.setLineDash([3, 5]);
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.quadraticCurveTo(geo.cx, geo.cy, x2, y2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = "#B8ADFF";
      ctx.shadowColor = "rgba(168, 155, 255, 0.85)";
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.arc(x2, y2, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
      const labelR = r - 18;
      const lx = geo.cx + Math.cos(aMel) * labelR;
      const ly = geo.cy + Math.sin(aMel) * labelR;
      const fs = Math.max(9, Math.round(geo.outerR * 0.048));
      ctx.font = `700 ${fs}px "SpaceMono", monospace`;
      ctx.fillStyle = "#D8D2FF";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(`MEL ${formatHour24(state.metrics.melatoninOnsetHour)}`, lx, ly);
      ctx.restore();
    }
    drawClockTicksAndLabels(ctx, geo) {
      const tickOuter = geo.outerR - Math.max(12, geo.outerR * 0.085);
      const fontSize = Math.max(10, Math.round(geo.outerR * 0.056));
      ctx.save();
      ctx.font = `700 ${fontSize}px "SpaceMono", monospace`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      for (let h = 0; h < 24; h++) {
        const a = hourToAngle(h);
        const isMajor = h % 3 === 0;
        const len = isMajor ? 8 : 4;
        const x1 = geo.cx + Math.cos(a) * tickOuter;
        const y1 = geo.cy + Math.sin(a) * tickOuter;
        const x2 = geo.cx + Math.cos(a) * (tickOuter - len);
        const y2 = geo.cy + Math.sin(a) * (tickOuter - len);
        ctx.strokeStyle = isMajor ? "rgba(255, 245, 230, 0.55)" : "rgba(255, 255, 255, 0.22)";
        ctx.lineWidth = isMajor ? 1.6 : 1;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
        if (isMajor) {
          const lr = tickOuter - 18;
          const lx = geo.cx + Math.cos(a) * lr;
          const ly = geo.cy + Math.sin(a) * lr;
          ctx.fillStyle = h === 12 ? "#FFF2C6" : h === 0 ? "#B8ADFF" : h === 6 || h === 18 ? "#FFB87A" : "rgba(226, 234, 255, 0.72)";
          ctx.fillText(String(h).padStart(2, "0"), lx, ly);
        }
      }
      ctx.restore();
    }
    drawPhotonsAndRipples(ctx, geo, state) {
      ctx.save();
      for (const r of state.ripples) {
        ctx.strokeStyle = r.color;
        ctx.globalAlpha = Math.max(0, r.alpha);
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(geo.cx, geo.cy, r.radius, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      for (const p of state.photons) {
        if (p.progress < 0) continue;
        const x = p.x + (p.tx - p.x) * p.progress;
        const y = p.y + (p.ty - p.y) * p.progress;
        ctx.fillStyle = p.color;
        ctx.shadowColor = p.color;
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.arc(x, y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.shadowBlur = 0;
      ctx.restore();
    }
    drawCelestialCursor(ctx, geo, state) {
      const a = hourToAngle(state.simHour);
      const xOuter = geo.cx + Math.cos(a) * geo.outerR;
      const yOuter = geo.cy + Math.sin(a) * geo.outerR;
      const xInner = geo.cx + Math.cos(a) * geo.coreR;
      const yInner = geo.cy + Math.sin(a) * geo.coreR;
      const isDay = state.simHour >= state.scenario.sunriseHour && state.simHour <= state.scenario.sunsetHour;
      ctx.save();
      ctx.strokeStyle = isDay ? "rgba(255, 224, 130, 0.55)" : "rgba(176, 165, 255, 0.55)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(xInner, yInner);
      ctx.lineTo(xOuter, yOuter);
      ctx.stroke();
      const orbColor = isDay ? "#FFE082" : "#C4B5FD";
      ctx.fillStyle = orbColor;
      ctx.shadowColor = orbColor;
      ctx.shadowBlur = 14;
      ctx.beginPath();
      ctx.arc(xOuter, yOuter, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.restore();
    }
    drawCentralSCN(ctx, geo, state) {
      const { cx, cy, coreR } = geo;
      const activeHour = state.simulating || state.isTitle ? state.simHour : this.getHourForToken(state.schedule, state.selectedToken);
      const sampleIdx = Math.floor(wrapHour(activeHour) / 24 * state.metrics.samples.length) % state.metrics.samples.length;
      const activeSample = state.metrics.samples[sampleIdx];
      const phaseInfo = getBiologicalPhaseLabel(activeSample);
      ctx.save();
      const coreGrad = ctx.createRadialGradient(cx, cy, 4, cx, cy, coreR);
      coreGrad.addColorStop(0, "#1C2A52");
      coreGrad.addColorStop(1, "#0D152C");
      ctx.fillStyle = coreGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, coreR, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "rgba(255, 255, 255, 0.14)";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(cx, cy, coreR - 2, 0, Math.PI * 2);
      ctx.stroke();
      const alignArc = state.metrics.alignmentPct / 100 * Math.PI * 2;
      ctx.strokeStyle = state.metrics.alignmentPct >= 80 ? "#34D399" : state.metrics.alignmentPct >= 60 ? "#FFD166" : "#FB7185";
      ctx.lineWidth = 3.5;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.arc(cx, cy, coreR - 2, -Math.PI / 2, -Math.PI / 2 + alignArc);
      ctx.stroke();
      ctx.strokeStyle = "rgba(130, 210, 255, 0.16)";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.ellipse(cx, cy, coreR * 0.68, coreR * 0.38, 0, 0, Math.PI * 2);
      ctx.stroke();
      const timeSize = Math.max(15, Math.round(coreR * 0.34));
      ctx.font = `700 ${timeSize}px "SpaceMono", monospace`;
      ctx.fillStyle = "#F8FAFC";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(formatHour24(activeHour), cx, cy - coreR * 0.14);
      const subSize = Math.max(9, Math.round(coreR * 0.155));
      ctx.font = `600 ${subSize}px "VarelaRound", sans-serif`;
      ctx.fillStyle = phaseInfo.color;
      ctx.fillText(phaseInfo.label, cx, cy + coreR * 0.18);
      const badgeSize = Math.max(9, Math.round(coreR * 0.15));
      ctx.font = `700 ${badgeSize}px "SpaceMono", monospace`;
      const offsetStr = `SCN ${formatPhaseOffset(state.metrics.nextPhaseOffset)}`;
      ctx.fillStyle = Math.abs(state.metrics.nextPhaseOffset) <= 0.75 ? "#34D399" : Math.abs(state.metrics.nextPhaseOffset) <= 2 ? "#FFD166" : "#FB7185";
      ctx.fillText(offsetStr, cx, cy + coreR * 0.46);
      ctx.restore();
    }
    drawTokens(ctx, geo, state) {
      const order = ["meal", "caffeine", "phone", "light"];
      for (const id of order) {
        const enabled = id === "caffeine" ? state.schedule.caffeineEnabled : id === "phone" ? state.schedule.phoneEnabled : true;
        const hour = this.getHourForToken(state.schedule, id);
        const pos = this.getTokenPosition(geo, hour);
        const meta = TOKEN_META[id];
        const isSelected = state.selectedToken === id && !state.isTitle;
        const isDragging = state.draggingToken === id;
        const isHovered = state.hoveredToken === id;
        const baseR = Math.max(15, Math.min(22, geo.outerR * 0.088));
        const r = isDragging ? baseR * 1.18 : isSelected || isHovered ? baseR * 1.08 : baseR;
        ctx.save();
        ctx.globalAlpha = enabled ? 1 : 0.42;
        const phoneHazardActive = id === "phone" && enabled && Math.abs(signedHourDiff(hour, 0)) <= 4;
        if (phoneHazardActive) {
          const pulse = 0.5 + 0.5 * Math.sin(state.timeSec * 5.2);
          ctx.strokeStyle = `rgba(56, 189, 248, ${(0.4 + pulse * 0.5).toFixed(2)})`;
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(pos.x, pos.y, r + 5 + pulse * 4, 0, Math.PI * 2);
          ctx.stroke();
        }
        if (isSelected) {
          ctx.strokeStyle = "#FFFFFF";
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.arc(pos.x, pos.y, r + 4.5, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.shadowColor = enabled ? meta.glow : "transparent";
        ctx.shadowBlur = isDragging ? 18 : 10;
        ctx.fillStyle = "#121C38";
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.strokeStyle = enabled ? meta.color : "#64748B";
        ctx.lineWidth = 2.6;
        ctx.stroke();
        this.drawTokenIcon(ctx, id, pos.x, pos.y, r * 0.52, enabled ? meta.color : "#94A3B8");
        if (isSelected || isDragging) {
          const label = enabled ? `${meta.shortLabel} ${formatHour24(hour)}` : `${meta.shortLabel} OFF`;
          ctx.font = `700 11px "SpaceMono", monospace`;
          const w = ctx.measureText(label).width + 12;
          const h = 20;
          const angle = hourToAngle(hour);
          const offsetDist = r + 18;
          const px = pos.x + Math.cos(angle) * offsetDist;
          const py = pos.y + Math.sin(angle) * offsetDist;
          ctx.fillStyle = "rgba(11, 18, 38, 0.92)";
          ctx.strokeStyle = enabled ? meta.color : "#64748B";
          ctx.lineWidth = 1.2;
          this.roundRect(ctx, px - w / 2, py - h / 2, w, h, 6);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = "#F8FAFC";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(label, px, py + 0.5);
        }
        ctx.restore();
      }
    }
    drawTokenIcon(ctx, id, x, y, s, color) {
      ctx.save();
      ctx.strokeStyle = color;
      ctx.fillStyle = color;
      ctx.lineWidth = 1.8;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      if (id === "light") {
        ctx.beginPath();
        ctx.arc(x, y, s * 0.48, 0, Math.PI * 2);
        ctx.fill();
        for (let i = 0; i < 8; i++) {
          const a = i / 8 * Math.PI * 2;
          ctx.beginPath();
          ctx.moveTo(x + Math.cos(a) * s * 0.72, y + Math.sin(a) * s * 0.72);
          ctx.lineTo(x + Math.cos(a) * s * 1.05, y + Math.sin(a) * s * 1.05);
          ctx.stroke();
        }
      } else if (id === "meal") {
        ctx.beginPath();
        ctx.arc(x, y + s * 0.1, s * 0.78, 0, Math.PI, false);
        ctx.closePath();
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(x - s * 0.85, y + s * 0.1);
        ctx.lineTo(x + s * 0.85, y + s * 0.1);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(x - s * 0.25, y - s * 0.25);
        ctx.lineTo(x - s * 0.25, y - s * 0.65);
        ctx.moveTo(x + s * 0.25, y - s * 0.25);
        ctx.lineTo(x + s * 0.25, y - s * 0.65);
        ctx.stroke();
      } else if (id === "caffeine") {
        ctx.strokeRect(x - s * 0.55, y - s * 0.35, s * 0.9, s * 0.95);
        ctx.beginPath();
        ctx.arc(x + s * 0.38, y + s * 0.08, s * 0.32, -Math.PI / 2, Math.PI / 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(x - s * 0.25, y - s * 0.62);
        ctx.lineTo(x - s * 0.1, y - s * 0.92);
        ctx.moveTo(x + s * 0.15, y - s * 0.62);
        ctx.lineTo(x + s * 0.3, y - s * 0.92);
        ctx.stroke();
      } else {
        this.roundRect(ctx, x - s * 0.48, y - s * 0.78, s * 0.96, s * 1.56, 2.5);
        ctx.stroke();
        ctx.fillStyle = color;
        ctx.globalAlpha *= 0.45;
        ctx.fillRect(x - s * 0.32, y - s * 0.52, s * 0.64, s * 0.92);
        ctx.globalAlpha = 1;
        ctx.beginPath();
        ctx.arc(x, y + s * 0.56, 1.3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    roundRect(ctx, x, y, w, h, r) {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.arcTo(x + w, y, x + w, y + h, r);
      ctx.arcTo(x + w, y + h, x, y + h, r);
      ctx.arcTo(x, y + h, x, y, r);
      ctx.arcTo(x, y, x + w, y, r);
      ctx.closePath();
    }
  };

  // src/sim/scenarios.ts
  var SCENARIOS = [
    {
      id: "shifted_clock",
      index: 0,
      title: "Shifted Clock",
      subtitle: "Scenario 1 \xB7 Morning Reset",
      briefing: "Your internal SCN clock drifted 2.5 hours late. Anchor morning blue-sky light near sunrise, time caffeine so its 5.5h half-life clears before dusk, and finish dinner early.",
      initialPhaseOffset: 2.5,
      initialSocialJetLag: 14,
      maxDays: 4,
      sunriseHour: 6.5,
      sunsetHour: 19,
      targetPeakStart: 9,
      targetPeakEnd: 13,
      targetSleepStart: 22.5,
      targetSleepEnd: 6.5,
      goalAlignment: 82,
      goalSleepQuality: 78,
      goalCognitive: 78,
      defaultSchedule: {
        lightHour: 9.5,
        mealHour: 21,
        caffeineHour: 15.5,
        caffeineEnabled: true,
        phoneHour: 23.5,
        phoneEnabled: false
      },
      phoneHazardWarning: false
    },
    {
      id: "transatlantic_jetlag",
      index: 1,
      title: "Transatlantic Jet Lag",
      subtitle: "Scenario 2 \xB7 Eastward Crossing",
      briefing: "You landed 5.5 hours behind local sunrise with elevated social jet lag. Step morning light steadily toward dawn without over-shifting, and protect your melatonin horizon.",
      initialPhaseOffset: 5.5,
      initialSocialJetLag: 34,
      maxDays: 5,
      sunriseHour: 6.25,
      sunsetHour: 19.25,
      targetPeakStart: 9,
      targetPeakEnd: 13.5,
      targetSleepStart: 22.5,
      targetSleepEnd: 6.25,
      goalAlignment: 82,
      goalSleepQuality: 78,
      goalCognitive: 80,
      defaultSchedule: {
        lightHour: 11,
        mealHour: 21.5,
        caffeineHour: 16,
        caffeineEnabled: true,
        phoneHour: 0.25,
        phoneEnabled: false
      },
      phoneHazardWarning: false
    },
    {
      id: "midnight_screen",
      index: 2,
      title: "Midnight Screen Habit",
      subtitle: "Scenario 3 \xB7 Blue-Light Hazard",
      briefing: "Late-night phone glare is tricking your retinal cells into delaying melatonin onset every night. Curb the midnight screen, pull morning photons to sunrise, and restore deep sleep.",
      initialPhaseOffset: 3.5,
      initialSocialJetLag: 28,
      maxDays: 5,
      sunriseHour: 6.5,
      sunsetHour: 19,
      targetPeakStart: 8.5,
      targetPeakEnd: 12.5,
      targetSleepStart: 22,
      targetSleepEnd: 6.25,
      goalAlignment: 85,
      goalSleepQuality: 82,
      goalCognitive: 82,
      defaultSchedule: {
        lightHour: 10,
        mealHour: 21.75,
        caffeineHour: 16.5,
        caffeineEnabled: true,
        phoneHour: 23.5,
        phoneEnabled: true
      },
      phoneHazardWarning: true
    },
    {
      id: "dawn_navigator",
      index: 3,
      title: "Dawn Navigator",
      subtitle: "Scenario 4 \xB7 Early-Shift Mastery",
      briefing: "Your clock is running 3.75 hours too early with lingering social jet lag. Use calibrated daylight, afternoon light framing, and precision meal & caffeine timing to lock into peak harmony.",
      initialPhaseOffset: -3.75,
      initialSocialJetLag: 30,
      maxDays: 5,
      sunriseHour: 6.5,
      sunsetHour: 19.5,
      targetPeakStart: 9.5,
      targetPeakEnd: 13.5,
      targetSleepStart: 22.5,
      targetSleepEnd: 6.5,
      goalAlignment: 86,
      goalSleepQuality: 84,
      goalCognitive: 84,
      defaultSchedule: {
        lightHour: 4.5,
        mealHour: 21.5,
        caffeineHour: 15,
        caffeineEnabled: true,
        phoneHour: 23.75,
        phoneEnabled: true
      },
      phoneHazardWarning: true
    }
  ];

  // src/main.ts
  var DEFAULT_PROGRESS = {
    schemaVersion: 1,
    unlockedScenarioIndex: 0,
    bestScores: {},
    bestStars: {},
    totalScore: 0,
    muted: false
  };
  var TOKEN_INFO = {
    light: {
      name: "Morning Light",
      hint: "Blue-sky photons reset SCN & start the 14h melatonin countdown.",
      toggleable: false
    },
    meal: {
      name: "Last Meal",
      hint: "Finish dinner 3h+ before sleep to avoid peripheral clock drift.",
      toggleable: false
    },
    caffeine: {
      name: "Caffeine",
      hint: "5.5h half-life. Clear before melatonin onset to protect deep sleep.",
      toggleable: true
    },
    phone: {
      name: "Night Phone",
      hint: "Midnight blue glare tricks retinal cells & delays melatonin onset.",
      toggleable: true
    }
  };
  var MelatoninHorizonGame = class {
    canvas;
    ctx;
    renderer = new DialRenderer();
    sound = new Soundscape();
    width = 1280;
    height = 720;
    dpr = 1;
    geo;
    screen = "title";
    scenarioIndex = 0;
    scenario = SCENARIOS[0];
    day = 1;
    score = 0;
    phaseOffset = SCENARIOS[0].initialPhaseOffset;
    socialJetLag = SCENARIOS[0].initialSocialJetLag;
    previousLightHour = null;
    schedule = { ...SCENARIOS[0].defaultSchedule };
    metrics;
    selectedToken = "light";
    draggingToken = null;
    hoveredToken = null;
    activePointerId = null;
    simulating = false;
    simHour = 5;
    simElapsedHours = 0;
    photonEventFired = false;
    phoneEventFired = false;
    paused = false;
    timeSec = 0;
    lastRafMs = 0;
    rafId = 0;
    gamepadCooldown = 0;
    photons = [];
    ripples = [];
    progress = { ...DEFAULT_PROGRESS };
    unsubAutoSave = null;
    // DOM elements
    elTitleOverlay;
    elHud;
    elModalOverlay;
    elModalTitle;
    elModalSubtitle;
    elModalStats;
    elModalInsights;
    elModalPrimaryBtn;
    elModalSecondaryBtn;
    elScenarioName;
    elDayBadge;
    elAlignmentVal;
    elAlignmentBar;
    elCognitiveVal;
    elCognitiveBar;
    elSleepVal;
    elSleepBar;
    elJetLagVal;
    elJetLagBar;
    elJetLagEffect;
    elTokenTitle;
    elTokenTime;
    elTokenHint;
    elTokenSlider;
    elTokenToggleBtn;
    elRunDayBtn;
    elMuteBtn;
    elBriefingText;
    elScenarioPills;
    elTokenButtons;
    constructor() {
      const canvas = document.getElementById("game-canvas");
      if (!canvas) throw new Error("Missing #game-canvas");
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Unable to acquire 2D context");
      this.canvas = canvas;
      this.ctx = ctx;
      this.metrics = evaluateDay(
        this.scenario,
        this.schedule,
        this.phaseOffset,
        this.socialJetLag,
        this.previousLightHour
      );
      this.geo = this.renderer.computeGeometry(1280, 720, 640, 360, 260);
      this.bindDom();
      this.bindEvents();
      this.registerWindowHandle();
      this.handleResize();
      this.updateUI();
      this.hydrateSave();
      document.fonts?.ready?.then(() => {
        this.renderFrame();
      });
      this.lastRafMs = performance.now();
      this.rafId = requestAnimationFrame(this.loop);
    }
    bindDom() {
      const q = (id) => {
        const el = document.getElementById(id);
        if (!el) throw new Error(`Missing DOM element #${id}`);
        return el;
      };
      this.elTitleOverlay = q("title-overlay");
      this.elHud = q("hud-layer");
      this.elModalOverlay = q("modal-overlay");
      this.elModalTitle = q("modal-title");
      this.elModalSubtitle = q("modal-subtitle");
      this.elModalStats = q("modal-stats");
      this.elModalInsights = q("modal-insights");
      this.elModalPrimaryBtn = q("modal-primary-btn");
      this.elModalSecondaryBtn = q("modal-secondary-btn");
      this.elScenarioName = q("hud-scenario-name");
      this.elDayBadge = q("hud-day-badge");
      this.elAlignmentVal = q("metric-alignment-val");
      this.elAlignmentBar = q("metric-alignment-bar");
      this.elCognitiveVal = q("metric-cognitive-val");
      this.elCognitiveBar = q("metric-cognitive-bar");
      this.elSleepVal = q("metric-sleep-val");
      this.elSleepBar = q("metric-sleep-bar");
      this.elJetLagVal = q("metric-jetlag-val");
      this.elJetLagBar = q("metric-jetlag-bar");
      this.elJetLagEffect = q("metric-jetlag-effect");
      this.elTokenTitle = q("token-ctrl-title");
      this.elTokenTime = q("token-ctrl-time");
      this.elTokenHint = q("token-ctrl-hint");
      this.elTokenSlider = q("token-slider");
      this.elTokenToggleBtn = q("token-toggle-btn");
      this.elRunDayBtn = q("run-day-btn");
      this.elMuteBtn = q("mute-btn");
      this.elBriefingText = q("hud-briefing");
      this.elScenarioPills = q("title-scenarios");
      this.elTokenButtons = document.querySelectorAll("[data-token-select]");
    }
    bindEvents() {
      window.addEventListener("resize", this.handleResize);
      window.addEventListener("keydown", this.handleKeyDown);
      const startBtn = document.getElementById("start-btn");
      startBtn?.addEventListener("click", () => {
        this.sound.unlock();
        this.startScenario(this.scenarioIndex);
      });
      this.renderScenarioPills();
      this.canvas.addEventListener("pointerdown", this.handlePointerDown);
      window.addEventListener("pointermove", this.handlePointerMove);
      window.addEventListener("pointerup", this.handlePointerUp);
      window.addEventListener("pointercancel", this.handlePointerUp);
      this.elTokenButtons.forEach((btn) => {
        btn.addEventListener("click", () => {
          this.sound.unlock();
          const id = btn.dataset.tokenSelect;
          if (id) {
            this.selectedToken = id;
            this.sound.playDialTick(0.3);
            this.updateUI();
          }
        });
      });
      document.getElementById("step-minus-btn")?.addEventListener("click", () => {
        this.sound.unlock();
        this.nudgeSelectedToken(-0.25);
      });
      document.getElementById("step-plus-btn")?.addEventListener("click", () => {
        this.sound.unlock();
        this.nudgeSelectedToken(0.25);
      });
      this.elTokenSlider.addEventListener("input", () => {
        this.sound.unlock();
        const val = parseFloat(this.elTokenSlider.value);
        this.setTokenHour(this.selectedToken, val);
      });
      this.elTokenToggleBtn.addEventListener("click", () => {
        this.sound.unlock();
        if (this.selectedToken === "caffeine" || this.selectedToken === "phone") {
          this.toggleToken(this.selectedToken);
        }
      });
      this.elRunDayBtn.addEventListener("click", () => {
        this.sound.unlock();
        if (this.simulating) {
          this.finishDaySimulationImmediately();
        } else {
          this.runDay();
        }
      });
      this.elMuteBtn.addEventListener("click", () => {
        const muted = this.sound.toggleMute();
        this.progress.muted = muted;
        this.updateMuteLabel();
      });
      document.getElementById("menu-btn")?.addEventListener("click", () => {
        this.sound.unlock();
        this.screen = "title";
        this.simulating = false;
        this.renderScenarioPills();
        this.updateUI();
      });
      this.elModalPrimaryBtn.addEventListener("click", () => {
        this.sound.unlock();
        if (this.screen === "summary") {
          this.nextDay();
        } else if (this.screen === "victory") {
          const nextIdx = (this.scenarioIndex + 1) % SCENARIOS.length;
          this.startScenario(nextIdx);
        } else if (this.screen === "gameover") {
          this.startScenario(this.scenarioIndex);
        }
      });
      this.elModalSecondaryBtn.addEventListener("click", () => {
        this.sound.unlock();
        if (this.screen === "summary") {
          this.startScenario(this.scenarioIndex);
        } else {
          this.screen = "title";
          this.renderScenarioPills();
          this.updateUI();
        }
      });
    }
    async hydrateSave() {
      try {
        const saved = await loadState("melatonin_horizon_save", DEFAULT_PROGRESS);
        if (saved && typeof saved === "object") {
          this.progress = {
            ...DEFAULT_PROGRESS,
            ...saved,
            unlockedScenarioIndex: Number.isFinite(saved.unlockedScenarioIndex) ? Math.max(0, Math.min(SCENARIOS.length - 1, saved.unlockedScenarioIndex)) : 0,
            totalScore: Number.isFinite(saved.totalScore) ? saved.totalScore : 0,
            bestScores: saved.bestScores && typeof saved.bestScores === "object" ? { ...saved.bestScores } : {},
            bestStars: saved.bestStars && typeof saved.bestStars === "object" ? { ...saved.bestStars } : {}
          };
          this.renderScenarioPills();
        }
      } catch {
      }
      this.unsubAutoSave = registerAutoSave(() => ({ melatonin_horizon_save: this.progress }), {
        intervalMs: 12e3
      });
      window.addEventListener("beforeunload", () => {
        this.unsubAutoSave?.();
      });
    }
    persistProgress() {
      saveState("melatonin_horizon_save", this.progress).catch(() => {
      });
    }
    renderScenarioPills() {
      this.elScenarioPills.innerHTML = "";
      SCENARIOS.forEach((sc, idx) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = `scenario-pill${idx === this.scenarioIndex ? " active" : ""}`;
        const best = this.progress.bestScores[sc.id];
        btn.innerHTML = `
        <span class="pill-title">${sc.index + 1}. ${sc.title}</span>
        <span class="pill-meta">${best ? `Best ${best}` : `${formatPhaseOffset(sc.initialPhaseOffset)} offset`}</span>
      `;
        btn.addEventListener("click", () => {
          this.sound.unlock();
          this.scenarioIndex = idx;
          this.scenario = SCENARIOS[idx];
          this.schedule = { ...this.scenario.defaultSchedule };
          this.phaseOffset = this.scenario.initialPhaseOffset;
          this.socialJetLag = this.scenario.initialSocialJetLag;
          this.recomputeMetrics();
          this.renderScenarioPills();
          this.sound.playDialTick(0.2);
        });
        this.elScenarioPills.appendChild(btn);
      });
    }
    handleResize = () => {
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.width = window.innerWidth;
      this.height = window.innerHeight;
      this.canvas.width = Math.round(this.width * this.dpr);
      this.canvas.height = Math.round(this.height * this.dpr);
      this.canvas.style.width = `${this.width}px`;
      this.canvas.style.height = `${this.height}px`;
      const isPortrait = this.height > this.width * 1.05;
      const isCompactLandscape = !isPortrait && this.height < 460;
      if (isPortrait) {
        const topSafe = 112;
        const bottomPanel = 230;
        const availH = Math.max(180, this.height - topSafe - bottomPanel);
        const maxR = Math.min(this.width * 0.42, availH * 0.46);
        this.geo = this.renderer.computeGeometry(
          this.width,
          this.height,
          this.width * 0.5,
          topSafe + availH * 0.5,
          maxR
        );
      } else if (isCompactLandscape) {
        const leftPad = 175;
        const rightPad = 248;
        const availW = Math.max(180, this.width - leftPad - rightPad);
        const maxR = Math.min(availW * 0.44, (this.height - 62) * 0.45);
        this.geo = this.renderer.computeGeometry(
          this.width,
          this.height,
          leftPad + availW * 0.5,
          this.height * 0.52,
          maxR
        );
      } else {
        const leftPanel = this.width < 940 ? 200 : 255;
        const rightPanel = this.width < 940 ? 225 : 275;
        const availW = Math.max(240, this.width - leftPanel - rightPanel);
        const availH = Math.max(240, this.height - 96);
        const maxR = Math.min(availW * 0.43, availH * 0.44, 270);
        this.geo = this.renderer.computeGeometry(
          this.width,
          this.height,
          leftPanel + availW * 0.5,
          this.height * 0.52,
          maxR
        );
      }
    };
    handlePointerDown = (e) => {
      this.sound.unlock();
      if (this.screen !== "playing" || this.simulating) return;
      const rect = this.canvas.getBoundingClientRect();
      const px = e.clientX - rect.left;
      const py = e.clientY - rect.top;
      const hitRadius = e.pointerType === "touch" ? 40 : 30;
      const hit = this.renderer.hitTestToken(this.geo, this.schedule, px, py, hitRadius);
      if (hit) {
        this.selectedToken = hit;
        this.draggingToken = hit;
        this.activePointerId = e.pointerId;
        this.canvas.setPointerCapture?.(e.pointerId);
        this.sound.playDialTick(0.4);
        this.updateUI();
        return;
      }
      const distFromCenter = Math.hypot(px - this.geo.cx, py - this.geo.cy);
      if (Math.abs(distFromCenter - this.geo.tokenR) < 38) {
        const hour = snapQuarterHour(angleToHour(Math.atan2(py - this.geo.cy, px - this.geo.cx)));
        this.setTokenHour(this.selectedToken, hour);
        this.draggingToken = this.selectedToken;
        this.activePointerId = e.pointerId;
        this.canvas.setPointerCapture?.(e.pointerId);
      }
    };
    handlePointerMove = (e) => {
      const rect = this.canvas.getBoundingClientRect();
      const px = e.clientX - rect.left;
      const py = e.clientY - rect.top;
      if (this.draggingToken && this.activePointerId === e.pointerId) {
        const angle = Math.atan2(py - this.geo.cy, px - this.geo.cx);
        const snapped = snapQuarterHour(angleToHour(angle));
        this.setTokenHour(this.draggingToken, snapped);
        return;
      }
      if (this.screen === "playing" && !this.simulating) {
        const hit = this.renderer.hitTestToken(this.geo, this.schedule, px, py, 28);
        this.hoveredToken = hit;
        this.canvas.style.cursor = hit ? "grab" : "default";
      } else {
        this.hoveredToken = null;
        this.canvas.style.cursor = "default";
      }
    };
    handlePointerUp = (e) => {
      if (this.activePointerId !== null && e.pointerId === this.activePointerId) {
        this.draggingToken = null;
        this.activePointerId = null;
        this.canvas.style.cursor = "default";
      }
    };
    handleKeyDown = (e) => {
      if (e.key === "m" || e.key === "M") {
        const muted = this.sound.toggleMute();
        this.progress.muted = muted;
        this.updateMuteLabel();
        return;
      }
      if (this.screen === "title" && (e.key === "Enter" || e.key === " ")) {
        e.preventDefault();
        this.sound.unlock();
        this.startScenario(this.scenarioIndex);
        return;
      }
      if (this.screen === "summary" && (e.key === "Enter" || e.key === " ")) {
        e.preventDefault();
        this.nextDay();
        return;
      }
      if (this.screen !== "playing") return;
      const order = ["light", "meal", "caffeine", "phone"];
      if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") {
        e.preventDefault();
        this.nudgeSelectedToken(-0.25);
      } else if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") {
        e.preventDefault();
        this.nudgeSelectedToken(0.25);
      } else if (e.key === "ArrowUp" || e.key === "w" || e.key === "W") {
        e.preventDefault();
        const idx = (order.indexOf(this.selectedToken) + order.length - 1) % order.length;
        this.selectedToken = order[idx];
        this.sound.playDialTick(0.25);
        this.updateUI();
      } else if (e.key === "ArrowDown" || e.key === "s" || e.key === "S") {
        e.preventDefault();
        const idx = (order.indexOf(this.selectedToken) + 1) % order.length;
        this.selectedToken = order[idx];
        this.sound.playDialTick(0.25);
        this.updateUI();
      } else if (e.key === " " || e.key === "Enter") {
        e.preventDefault();
        if (this.simulating) this.finishDaySimulationImmediately();
        else this.runDay();
      }
    };
    pollGamepad(dt) {
      if (this.gamepadCooldown > 0) {
        this.gamepadCooldown -= dt;
        return;
      }
      const pads = navigator.getGamepads?.();
      if (!pads) return;
      for (const pad of pads) {
        if (!pad) continue;
        const ax = pad.axes[0] || 0;
        const ay = pad.axes[1] || 0;
        if (this.screen === "playing" && !this.simulating) {
          if (Math.abs(ax) > 0.5) {
            this.nudgeSelectedToken(ax > 0 ? 0.25 : -0.25);
            this.gamepadCooldown = 0.14;
            return;
          }
          if (Math.abs(ay) > 0.6) {
            const order = ["light", "meal", "caffeine", "phone"];
            const idx = (order.indexOf(this.selectedToken) + (ay > 0 ? 1 : -1) + order.length) % order.length;
            this.selectedToken = order[idx];
            this.sound.playDialTick(0.2);
            this.updateUI();
            this.gamepadCooldown = 0.22;
            return;
          }
          if (pad.buttons[0]?.pressed) {
            this.runDay();
            this.gamepadCooldown = 0.4;
            return;
          }
        } else if (this.screen === "summary" && pad.buttons[0]?.pressed) {
          this.nextDay();
          this.gamepadCooldown = 0.4;
          return;
        }
      }
    }
    startScenario(index = 0) {
      this.scenarioIndex = Math.max(0, Math.min(SCENARIOS.length - 1, index));
      this.scenario = SCENARIOS[this.scenarioIndex];
      this.day = 1;
      this.score = 0;
      this.phaseOffset = this.scenario.initialPhaseOffset;
      this.socialJetLag = this.scenario.initialSocialJetLag;
      this.previousLightHour = null;
      this.schedule = { ...this.scenario.defaultSchedule };
      this.selectedToken = "light";
      this.simulating = false;
      this.simHour = 5;
      this.photons = [];
      this.ripples = [];
      this.screen = "playing";
      this.recomputeMetrics();
      this.sound.setMood(this.metrics.alignmentPct, this.socialJetLag);
      this.updateUI();
    }
    setTokenHour(token, hour) {
      if (this.simulating) return;
      const snapped = snapQuarterHour(hour);
      const prev = this.renderer.getHourForToken(this.schedule, token);
      if (Math.abs(prev - snapped) < 0.01) return;
      if (token === "light") this.schedule.lightHour = snapped;
      else if (token === "meal") this.schedule.mealHour = snapped;
      else if (token === "caffeine") {
        this.schedule.caffeineHour = snapped;
        this.schedule.caffeineEnabled = true;
      } else if (token === "phone") {
        this.schedule.phoneHour = snapped;
        this.schedule.phoneEnabled = true;
      }
      this.recomputeMetrics();
      this.sound.playDialTick(snapped / 24 * 0.6);
      if (token === "light") {
        this.spawnPhotonsFromToken("light", "#7DD3FC", 4);
      }
      this.updateUI();
    }
    toggleToken(token) {
      if (this.simulating) return;
      if (token === "caffeine") {
        this.schedule.caffeineEnabled = !this.schedule.caffeineEnabled;
        this.sound.playToggle(this.schedule.caffeineEnabled);
      } else {
        this.schedule.phoneEnabled = !this.schedule.phoneEnabled;
        this.sound.playToggle(this.schedule.phoneEnabled);
      }
      this.recomputeMetrics();
      this.updateUI();
    }
    nudgeSelectedToken(deltaHours) {
      const cur = this.renderer.getHourForToken(this.schedule, this.selectedToken);
      this.setTokenHour(this.selectedToken, wrapHour(cur + deltaHours));
    }
    recomputeMetrics() {
      this.metrics = evaluateDay(
        this.scenario,
        this.schedule,
        this.phaseOffset,
        this.socialJetLag,
        this.previousLightHour
      );
      this.sound.setMood(this.metrics.alignmentPct, this.metrics.nextSocialJetLag);
    }
    runDay() {
      if (this.screen !== "playing" || this.simulating) return;
      this.recomputeMetrics();
      this.simulating = true;
      this.simHour = 4;
      this.simElapsedHours = 0;
      this.photonEventFired = false;
      this.phoneEventFired = false;
      this.sound.playDialTick(0.6);
      this.updateUI();
    }
    finishDaySimulationImmediately() {
      if (!this.simulating) return;
      this.completeDaySimulation();
    }
    completeDaySimulation() {
      this.simulating = false;
      this.previousLightHour = this.schedule.lightHour;
      this.phaseOffset = this.metrics.nextPhaseOffset;
      this.socialJetLag = this.metrics.nextSocialJetLag;
      this.score += this.metrics.dayScore;
      this.sound.setMood(this.metrics.alignmentPct, this.socialJetLag);
      const goalsMet = this.metrics.alignmentPct >= this.scenario.goalAlignment && this.metrics.sleepQualityPct >= this.scenario.goalSleepQuality && this.metrics.cognitivePct >= this.scenario.goalCognitive;
      if (this.socialJetLag >= 100) {
        this.screen = "gameover";
        this.sound.playDayComplete(false);
      } else if (goalsMet && this.day >= Math.min(2, this.scenario.maxDays)) {
        this.screen = "victory";
        this.sound.playDayComplete(true);
        this.recordScenarioVictory();
      } else if (this.day >= this.scenario.maxDays) {
        if (goalsMet) {
          this.screen = "victory";
          this.sound.playDayComplete(true);
          this.recordScenarioVictory();
        } else {
          this.screen = "gameover";
          this.sound.playDayComplete(false);
        }
      } else {
        this.screen = "summary";
        this.sound.playDayComplete(this.metrics.dayScore >= 72);
      }
      this.updateUI();
    }
    recordScenarioVictory() {
      const avgScore = Math.round(this.score / Math.max(1, this.day));
      const prevBest = this.progress.bestScores[this.scenario.id] || 0;
      if (avgScore > prevBest) {
        this.progress.bestScores[this.scenario.id] = avgScore;
      }
      const stars = avgScore >= 90 ? 3 : avgScore >= 82 ? 2 : 1;
      this.progress.bestStars[this.scenario.id] = Math.max(
        this.progress.bestStars[this.scenario.id] || 0,
        stars
      );
      this.progress.unlockedScenarioIndex = Math.max(
        this.progress.unlockedScenarioIndex,
        Math.min(SCENARIOS.length - 1, this.scenarioIndex + 1)
      );
      this.progress.totalScore = Object.values(this.progress.bestScores).reduce((a, b) => a + b, 0);
      this.persistProgress();
    }
    nextDay() {
      if (this.screen !== "summary") return;
      this.day++;
      this.screen = "playing";
      this.recomputeMetrics();
      this.sound.playDialTick(0.45);
      this.updateUI();
    }
    spawnPhotonsFromToken(token, color, count) {
      const pos = this.renderer.getTokenPosition(this.geo, this.renderer.getHourForToken(this.schedule, token));
      for (let i = 0; i < count; i++) {
        const jitterX = (Math.random() - 0.5) * 18;
        const jitterY = (Math.random() - 0.5) * 18;
        this.photons.push({
          x: pos.x + jitterX,
          y: pos.y + jitterY,
          tx: this.geo.cx,
          ty: this.geo.cy,
          progress: -i * 0.08,
          speed: 1.55 + Math.random() * 0.45,
          color,
          size: 2.6 + Math.random() * 2.2
        });
      }
    }
    spawnRipple(color) {
      this.ripples.push({
        radius: this.geo.coreR * 0.65,
        maxRadius: this.geo.outerR * 0.92,
        alpha: 0.72,
        color
      });
    }
    /** Advance simulation deterministically by `dt` seconds */
    step(dt) {
      const clampedDt = Math.min(dt, 0.1);
      this.timeSec += clampedDt;
      this.pollGamepad(clampedDt);
      if (this.screen === "title") {
        this.simHour = wrapHour(this.simHour + clampedDt * 1.45);
      } else if (this.simulating) {
        const stepHours = clampedDt * 5.7;
        this.simHour = wrapHour(this.simHour + stepHours);
        this.simElapsedHours += stepHours;
        if (!this.photonEventFired && Math.abs(signedHourDiff(this.simHour, this.schedule.lightHour)) < 0.45) {
          this.photonEventFired = true;
          this.spawnPhotonsFromToken("light", "#7DD3FC", 14);
          this.spawnRipple("#FFD166");
          this.sound.playPhotonChime();
        }
        if (!this.phoneEventFired && this.schedule.phoneEnabled && Math.abs(signedHourDiff(this.simHour, this.schedule.phoneHour)) < 0.45) {
          this.phoneEventFired = true;
          this.spawnPhotonsFromToken("phone", "#38BDF8", 12);
          this.spawnRipple("#38BDF8");
          if (Math.abs(signedHourDiff(this.schedule.phoneHour, 0)) <= 4) {
            this.sound.playPhoneGlareWarning();
          }
        }
        if (this.simElapsedHours >= 24) {
          this.completeDaySimulation();
        }
      }
      for (let i = this.photons.length - 1; i >= 0; i--) {
        const p = this.photons[i];
        p.progress += clampedDt * p.speed;
        if (p.progress >= 1) {
          this.photons.splice(i, 1);
        }
      }
      for (let i = this.ripples.length - 1; i >= 0; i--) {
        const r = this.ripples[i];
        r.radius += clampedDt * this.geo.outerR * 0.9;
        r.alpha -= clampedDt * 0.82;
        if (r.alpha <= 0 || r.radius >= r.maxRadius) {
          this.ripples.splice(i, 1);
        }
      }
    }
    renderFrame() {
      this.ctx.save();
      this.ctx.scale(this.dpr, this.dpr);
      this.renderer.render(this.ctx, this.width, this.height, this.geo, {
        scenario: this.scenario,
        schedule: this.schedule,
        metrics: this.metrics,
        phaseOffset: this.phaseOffset,
        socialJetLag: this.socialJetLag,
        selectedToken: this.selectedToken,
        draggingToken: this.draggingToken,
        hoveredToken: this.hoveredToken,
        simulating: this.simulating,
        simHour: this.simHour,
        timeSec: this.timeSec,
        isTitle: this.screen === "title",
        photons: this.photons,
        ripples: this.ripples
      });
      this.ctx.restore();
    }
    loop = (nowMs) => {
      const dt = Math.max(0, (nowMs - this.lastRafMs) / 1e3);
      this.lastRafMs = nowMs;
      if (!this.paused) {
        this.step(dt);
      }
      this.renderFrame();
      this.rafId = requestAnimationFrame(this.loop);
    };
    updateMuteLabel() {
      this.elMuteBtn.textContent = this.sound.isMuted() ? "Audio: Off" : "Audio: On";
    }
    updateUI() {
      this.elTitleOverlay.classList.toggle("hidden", this.screen !== "title");
      this.elHud.classList.toggle("hidden", this.screen !== "playing");
      const showModal = this.screen === "summary" || this.screen === "victory" || this.screen === "gameover";
      this.elModalOverlay.classList.toggle("hidden", !showModal);
      this.elScenarioName.textContent = this.scenario.title;
      this.elDayBadge.textContent = `Day ${this.day} / ${this.scenario.maxDays}`;
      this.elBriefingText.textContent = `Goal: Align \u2265${this.scenario.goalAlignment}% \xB7 Peak \u2265${this.scenario.goalCognitive}% \xB7 Sleep \u2265${this.scenario.goalSleepQuality}%`;
      this.elAlignmentVal.textContent = `${this.metrics.alignmentPct}%`;
      this.elAlignmentBar.style.width = `${this.metrics.alignmentPct}%`;
      this.elAlignmentBar.dataset.state = this.metrics.alignmentPct >= this.scenario.goalAlignment ? "good" : "warn";
      this.elCognitiveVal.textContent = `${this.metrics.cognitivePct}%`;
      this.elCognitiveBar.style.width = `${this.metrics.cognitivePct}%`;
      this.elCognitiveBar.dataset.state = this.metrics.cognitivePct >= this.scenario.goalCognitive ? "good" : "warn";
      this.elSleepVal.textContent = `${this.metrics.sleepQualityPct}%`;
      this.elSleepBar.style.width = `${this.metrics.sleepQualityPct}%`;
      this.elSleepBar.dataset.state = this.metrics.sleepQualityPct >= this.scenario.goalSleepQuality ? "good" : "warn";
      this.elJetLagVal.textContent = `${this.metrics.nextSocialJetLag}%`;
      this.elJetLagBar.style.width = `${this.metrics.nextSocialJetLag}%`;
      const effPct = Math.round(this.metrics.scheduleEffectiveness * 100);
      this.elJetLagEffect.textContent = this.metrics.nextSocialJetLag >= 45 ? `Groggy \xB7 ${effPct}% shift power` : this.metrics.nextSocialJetLag >= 20 ? `Mild drift \xB7 ${effPct}% power` : `Steady \xB7 ${effPct}% power`;
      const tInfo = TOKEN_INFO[this.selectedToken];
      const hour = this.renderer.getHourForToken(this.schedule, this.selectedToken);
      const enabled = this.selectedToken === "caffeine" ? this.schedule.caffeineEnabled : this.selectedToken === "phone" ? this.schedule.phoneEnabled : true;
      this.elTokenTitle.textContent = tInfo.name;
      this.elTokenTime.textContent = enabled ? formatHour24(hour) : "OFF";
      this.elTokenHint.textContent = tInfo.hint;
      this.elTokenSlider.value = String(hour);
      this.elTokenSlider.disabled = this.simulating;
      this.elTokenToggleBtn.classList.toggle("hidden", !tInfo.toggleable);
      if (tInfo.toggleable) {
        this.elTokenToggleBtn.textContent = enabled ? "Turn Off" : "Turn On";
        this.elTokenToggleBtn.classList.toggle("is-off", !enabled);
      }
      this.elTokenButtons.forEach((btn) => {
        const id = btn.dataset.tokenSelect;
        btn.classList.toggle("active", id === this.selectedToken);
        const isOff = id === "caffeine" && !this.schedule.caffeineEnabled || id === "phone" && !this.schedule.phoneEnabled;
        btn.classList.toggle("muted-token", isOff);
      });
      this.elRunDayBtn.textContent = this.simulating ? "Skip to Summary" : `Simulate Day ${this.day}`;
      this.updateMuteLabel();
      if (showModal) {
        this.renderModal();
      }
    }
    renderModal() {
      const m = this.metrics;
      if (this.screen === "summary") {
        this.elModalTitle.textContent = `Day ${this.day} Complete`;
        this.elModalSubtitle.textContent = `SCN Phase: ${formatPhaseOffset(this.phaseOffset)} \xB7 Melatonin Horizon: ${formatHour24(m.melatoninOnsetHour)}`;
        this.elModalPrimaryBtn.textContent = `Continue to Day ${this.day + 1}`;
        this.elModalSecondaryBtn.textContent = "Restart Scenario";
      } else if (this.screen === "victory") {
        const avg = Math.round(this.score / Math.max(1, this.day));
        this.elModalTitle.textContent = "Horizon Aligned";
        this.elModalSubtitle.textContent = `${this.scenario.title} mastered in ${this.day} days \xB7 Score ${avg}`;
        this.elModalPrimaryBtn.textContent = this.scenarioIndex < SCENARIOS.length - 1 ? "Next Scenario" : "Play Again";
        this.elModalSecondaryBtn.textContent = "All Scenarios";
      } else {
        this.elModalTitle.textContent = this.socialJetLag >= 100 ? "Circadian Burnout" : "Clock Still Drifting";
        this.elModalSubtitle.textContent = `Final Alignment ${m.alignmentPct}% (Goal ${this.scenario.goalAlignment}%) \xB7 Sleep ${m.sleepQualityPct}%`;
        this.elModalPrimaryBtn.textContent = "Retry Scenario";
        this.elModalSecondaryBtn.textContent = "All Scenarios";
      }
      this.elModalStats.innerHTML = `
      <div class="stat-chip"><span>Alignment</span><strong>${m.alignmentPct}%</strong></div>
      <div class="stat-chip"><span>Peak Focus</span><strong>${m.cognitivePct}%</strong></div>
      <div class="stat-chip"><span>Sleep Quality</span><strong>${m.sleepQualityPct}%</strong></div>
      <div class="stat-chip"><span>Social Jet Lag</span><strong>${this.socialJetLag}%</strong></div>
    `;
      this.elModalInsights.innerHTML = m.insights.map((ins) => `<li class="insight-${ins.tone}">${ins.text}</li>`).join("");
    }
    registerWindowHandle() {
      const self = this;
      window.game = {
        get state() {
          return {
            screen: self.screen,
            score: self.score,
            lives: Math.max(0, self.scenario.maxDays - self.day + 1),
            scenarioId: self.scenario.id,
            scenarioIndex: self.scenarioIndex,
            day: self.day,
            maxDays: self.scenario.maxDays,
            phaseOffset: Number(self.phaseOffset.toFixed(2)),
            socialJetLag: self.socialJetLag,
            alignmentPct: self.metrics.alignmentPct,
            cognitivePct: self.metrics.cognitivePct,
            sleepQualityPct: self.metrics.sleepQualityPct,
            simulating: self.simulating,
            simHour: Number(self.simHour.toFixed(2)),
            selectedToken: self.selectedToken,
            schedule: { ...self.schedule },
            player: {
              x: Math.round(self.geo.cx),
              y: Math.round(self.geo.cy),
              phaseOffset: Number(self.phaseOffset.toFixed(2)),
              socialJetLag: self.socialJetLag
            }
          };
        },
        sim(seconds) {
          const steps = Math.max(1, Math.ceil(seconds / (1 / 60)));
          const dt = seconds / steps;
          for (let i = 0; i < steps; i++) {
            self.step(dt);
          }
          self.renderFrame();
        },
        pause() {
          self.paused = true;
        },
        resume() {
          self.paused = false;
          self.lastRafMs = performance.now();
        },
        startScenario(index) {
          self.startScenario(index ?? self.scenarioIndex);
        },
        runDay() {
          self.runDay();
        },
        nextDay() {
          self.nextDay();
        },
        setTokenHour(token, hour) {
          self.setTokenHour(token, hour);
        },
        toggleToken(token) {
          self.toggleToken(token);
        }
      };
    }
  };
  window.addEventListener("DOMContentLoaded", () => {
    new MelatoninHorizonGame();
  });
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybS50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvLnRzIiwgIi4uL3NyYy9hdWRpby9zb3VuZHNjYXBlLnRzIiwgIi4uL3NyYy9zaW0vY2lyY2FkaWFuLnRzIiwgIi4uL3NyYy9yZW5kZXIvZGlhbFJlbmRlcmVyLnRzIiwgIi4uL3NyYy9zaW0vc2NlbmFyaW9zLnRzIiwgIi4uL3NyYy9tYWluLnRzIl0sCiAgInNvdXJjZXNDb250ZW50IjogWyIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgUGxhdGZvcm0gc3RvcmFnZSwgYXV0by1zYXZlLCBhbmQgdG91Y2gtZ2FtZXBhZCBoZWxwZXJzIGZvclxuICogUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogV3JhcHMgYHdpbmRvdy5waWxsb3dmb3J0Py5zdG9yYWdlYCAod2l0aCBhIHNhZmUgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2sgZm9yXG4gKiBsb2NhbCBwbGF5dGVzdHMgYW5kIHN0YW5kYWxvbmUgcHJldmlld3MpIGFuZCBgd2luZG93LnBpbGxvd2ZvcnQ/LmdhbWVwYWRgXG4gKiBzbyBnYW1lcyBkbyBub3QgbmVlZCB0byByZS1pbXBsZW1lbnQgcGVyc2lzdGVuY2UgcGx1bWJpbmcgb3IgcmVhZCBTREsgYC5kLnRzYFxuICogZmlsZXMgb24gZXZlcnkgYnVpbGQuXG4gKi9cblxuLyoqIEEgdG91Y2gtZ2FtZXBhZCBidXR0b24gc3BlYyBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IHR5cGUgR2FtZXBhZEJ1dHRvbiA9IHRydWUgfCBzdHJpbmcgfCB7bGFiZWw6IHN0cmluZzsga2V5OiBzdHJpbmd9O1xuXG4vKiogVG91Y2gtZ2FtZXBhZCBjb250cm9sIGxheW91dCBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBHYW1lcGFkQ29udHJvbHMge1xuICBkcGFkPzogdHJ1ZSB8ICdhcnJvd3MnIHwgJ3dhc2QnO1xuICBhPzogR2FtZXBhZEJ1dHRvbjtcbiAgYj86IEdhbWVwYWRCdXR0b247XG4gIHg/OiBHYW1lcGFkQnV0dG9uO1xuICB5PzogR2FtZXBhZEJ1dHRvbjtcbiAgbG9vaz86IChkeDogbnVtYmVyLCBkeTogbnVtYmVyKSA9PiB2b2lkO1xuICB6b29tPzogdHJ1ZTtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHJlZ2lzdGVyQXV0b1NhdmUoKSwgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvc3RvcmFnZS5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXV0b1NhdmVPcHRpb25zIHtcbiAgLyoqIFBlcmlvZGljIHNhdmUgaW50ZXJ2YWwgaW4gbXMgKGRlZmF1bHQgMTAwMDAsIG1pbiAxMDAwOyAwIGRpc2FibGVzKS4gKi9cbiAgaW50ZXJ2YWxNcz86IG51bWJlcjtcbiAgLyoqIFdoZW4gc2V0LCBwZXJzaXN0cyB0aGUgY2FsbGJhY2sncyByZXR1cm4gdmFsdWUgdW5kZXIgdGhpcyBzaW5nbGUga2V5LiAqL1xuICBrZXk/OiBzdHJpbmc7XG59XG5cbi8qKiBDYWxsYmFjayBwYXNzZWQgdG8gcmVnaXN0ZXJBdXRvU2F2ZSgpLiAqL1xuZXhwb3J0IHR5cGUgQXV0b1NhdmVDYWxsYmFjayA9IChcbiAgcmVhc29uOiBzdHJpbmcsXG4pID0+XG4gIHwgUmVjb3JkPHN0cmluZywgdW5rbm93bj5cbiAgfCB1bmtub3duXG4gIHwgdm9pZFxuICB8IFByb21pc2U8UmVjb3JkPHN0cmluZywgdW5rbm93bj4gfCB1bmtub3duIHwgdm9pZD47XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0U3RvcmFnZSB7XG4gIGdldDxUID0gdW5rbm93bj4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZT86IFQpOiBQcm9taXNlPFQgfCBudWxsPjtcbiAgc2V0PFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD47XG4gIGRlbGV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD47XG4gIG9uQXV0b1NhdmUoY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssIG9wdGlvbnM/OiBBdXRvU2F2ZU9wdGlvbnMpOiAoKSA9PiB2b2lkO1xufVxuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydEdsb2JhbCB7XG4gIHN0b3JhZ2U/OiBQaWxsb3dmb3J0U3RvcmFnZTtcbiAgZ2FtZXBhZD86IHtcbiAgICBzZXRDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQ7XG4gIH07XG59XG5cbi8qKlxuICogTWF4IHRpbWUgKG1zKSB0byB3YWl0IGZvciB0aGUgcGFyZW50LWZyYW1lIHN0b3JhZ2UgYnJpZGdlIGJlZm9yZSBmYWxsaW5nIGJhY2tcbiAqIHRvIGBsb2NhbFN0b3JhZ2VgLiBQcmV2ZW50cyAxNXMgZnJlZXplcyB3aGVuIGEgZ2FtZSBpcyBlbWJlZGRlZCBpbiBhbiBpZnJhbWVcbiAqIHdpdGhvdXQgUGlsbG93Zm9ydCdzIHN0b3JhZ2UgaG9zdCAoZS5nLiBaaXBsaW5lIFN4UyBvciBDcm93ZFBpeCkuXG4gKi9cbmNvbnN0IEhPU1RfU1RPUkFHRV9USU1FT1VUX01TID0gMjAwMDtcblxuLyoqIFN0b3JhZ2UgaW5zdGFuY2VzIHRoYXQgdGltZWQgb3V0IHdpdGggbm8gaG9zdCByZXNwb25kZXIgKGNpcmN1aXQgYnJlYWtlcikuICovXG5jb25zdCB0aW1lZE91dFN0b3JhZ2VzID0gbmV3IFdlYWtTZXQ8UGlsbG93Zm9ydFN0b3JhZ2U+KCk7XG5cbmZ1bmN0aW9uIGdldFBpbGxvd2ZvcnQoKTogUGlsbG93Zm9ydEdsb2JhbCB8IHVuZGVmaW5lZCB7XG4gIHJldHVybiAoZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9KS5waWxsb3dmb3J0O1xufVxuXG5mdW5jdGlvbiBjYWxsSG9zdFN0b3JhZ2U8VD4oXG4gIHN0b3JhZ2U6IFBpbGxvd2ZvcnRTdG9yYWdlLFxuICBmbjogKCkgPT4gUHJvbWlzZTxUPixcbik6IFByb21pc2U8VD4ge1xuICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gUHJvbWlzZS5yZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICB9XG4gIHJldHVybiBuZXcgUHJvbWlzZTxUPigocmVzb2x2ZSwgcmVqZWN0KSA9PiB7XG4gICAgbGV0IHNldHRsZWQgPSBmYWxzZTtcbiAgICBjb25zdCB0aW1lciA9IHNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgaWYgKHNldHRsZWQpIHJldHVybjtcbiAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgdGltZWRPdXRTdG9yYWdlcy5hZGQoc3RvcmFnZSk7XG4gICAgICBjb25zb2xlLndhcm4oXG4gICAgICAgICdbd2ViLWtpdF0gaG9zdCBzdG9yYWdlIHRpbWVkIG91dDsgZmFsbGluZyBiYWNrIHRvIGxvY2FsU3RvcmFnZSBmb3IgdGhpcyBzZXNzaW9uLicsXG4gICAgICApO1xuICAgICAgcmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgICB9LCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyk7XG5cbiAgICBQcm9taXNlLnJlc29sdmUoKVxuICAgICAgLnRoZW4oZm4pXG4gICAgICAudGhlbihcbiAgICAgICAgKHZhbHVlKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVzb2x2ZSh2YWx1ZSk7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgICAoZXJyKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVqZWN0KGVycik7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgKTtcbiAgfSk7XG59XG5cbmZ1bmN0aW9uIHJlYWRMb2NhbFN0b3JhZ2U8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFQge1xuICB0cnkge1xuICAgIGNvbnN0IHJhdyA9IGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5nZXRJdGVtKGtleSk7XG4gICAgaWYgKHJhdyA9PT0gbnVsbCB8fCByYXcgPT09IHVuZGVmaW5lZCkgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgICByZXR1cm4gSlNPTi5wYXJzZShyYXcpIGFzIFQ7XG4gIH0gY2F0Y2gge1xuICAgIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gIH1cbn1cblxuZnVuY3Rpb24gd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5OiBzdHJpbmcsIHZhbHVlOiB1bmtub3duKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgaWYgKHZhbHVlID09PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGNvbnN0IHNlcmlhbGl6ZWQgPSBKU09OLnN0cmluZ2lmeSh2YWx1ZSk7XG4gICAgaWYgKHNlcmlhbGl6ZWQgIT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnNldEl0ZW0oa2V5LCBzZXJpYWxpemVkKTtcbiAgICB9XG4gIH0gY2F0Y2gge1xuICAgIC8vIE9wYXF1ZSBibG9iOiBpZnJhbWVzIGFuZCBxdW90YSBlcnJvcnMgdGhyb3c7IGlnbm9yZSBzYWZlbHkuXG4gIH1cbn1cblxuLyoqXG4gKiBSZWFkcyBwZXJzaXN0ZWQgSlNPTiBmb3IgYGtleWAsIGZhbGxpbmcgYmFjayB0byBgbG9jYWxTdG9yYWdlYCBhbmQgdGhlblxuICogYGRlZmF1bHRWYWx1ZWAgd2hlbiBtaXNzaW5nIG9yIHVucmVhZGFibGUuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBsb2FkU3RhdGU8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZ2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IHZhbHVlID0gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+XG4gICAgICAgIHN0b3JhZ2UuZ2V0PFQ+KGtleSwgZGVmYXVsdFZhbHVlKSxcbiAgICAgICk7XG4gICAgICByZXR1cm4gdmFsdWUgPT09IG51bGwgfHwgdmFsdWUgPT09IHVuZGVmaW5lZCA/IGRlZmF1bHRWYWx1ZSA6IHZhbHVlO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgcmV0dXJuIHJlYWRMb2NhbFN0b3JhZ2Uoa2V5LCBkZWZhdWx0VmFsdWUpO1xufVxuXG4vKipcbiAqIFBlcnNpc3RzIEpTT04tc2VyaWFsaXphYmxlIGB2YWx1ZWAgdW5kZXIgYGtleWAgdmlhIHBsYXRmb3JtIHN0b3JhZ2UsIGZhbGxpbmdcbiAqIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAuIE5ldmVyIHRocm93cyBvbiBzdG9yYWdlIHVuYXZhaWxhYmlsaXR5LlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gc2F2ZVN0YXRlPFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uc2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIHJldHVybiBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5zZXQoa2V5LCB2YWx1ZSkpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5LCB2YWx1ZSk7XG4gIHJldHVybiB2YWx1ZTtcbn1cblxuLyoqIERlbGV0ZXMgYGtleWAgZnJvbSBwbGF0Zm9ybSBzdG9yYWdlIChvciBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjaykuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gZGVsZXRlU3RhdGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmRlbGV0ZSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5kZWxldGUoa2V5KSk7XG4gICAgICByZXR1cm47XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB0cnkge1xuICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpbiBvcGFxdWUgaWZyYW1lcy5cbiAgfVxufVxuXG5mdW5jdGlvbiBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiB2b2lkIHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIHdyaXRlTG9jYWxTdG9yYWdlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBmb3IgKGNvbnN0IFtrLCB2XSBvZiBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KSkge1xuICAgICAgaWYgKHYgIT09IHVuZGVmaW5lZCkgd3JpdGVMb2NhbFN0b3JhZ2Uoaywgdik7XG4gICAgfVxuICB9XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogUHJvbWlzZTx2b2lkPiB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICBhd2FpdCBzYXZlU3RhdGUob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPilcbiAgICAgICAgLmZpbHRlcigoWywgdl0pID0+IHYgIT09IHVuZGVmaW5lZClcbiAgICAgICAgLm1hcCgoW2ssIHZdKSA9PiBzYXZlU3RhdGUoaywgdikpLFxuICAgICk7XG4gIH1cbn1cblxuLyoqXG4gKiBSZWdpc3RlcnMgYW4gYXV0by1zYXZlIGNhbGxiYWNrIHVzaW5nIGBwaWxsb3dmb3J0LnN0b3JhZ2Uub25BdXRvU2F2ZWAgd2hlblxuICogYXZhaWxhYmxlLCBvciBmYWxscyBiYWNrIHRvIGB2aXNpYmlsaXR5Y2hhbmdlYCwgYHBhZ2VoaWRlYCwgYW5kIGEgcGVyaW9kaWNcbiAqIHRpbWVyIHdyaXRpbmcgdGhyb3VnaCBgc2F2ZVN0YXRlYC4gUmV0dXJucyBgdW5zdWJzY3JpYmUoKWAuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiByZWdpc3RlckF1dG9TYXZlKFxuICBjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjayxcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zID0ge30sXG4pOiAoKSA9PiB2b2lkIHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/Lm9uQXV0b1NhdmUgJiYgIXRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIHN0b3JhZ2Uub25BdXRvU2F2ZShhc3luYyAocmVhc29uKSA9PiB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgICAgIHJldHVybiB1bmRlZmluZWQ7XG4gICAgICB9XG4gICAgICAvLyBNaXJyb3IgdG8gbG9jYWxTdG9yYWdlIChjYXVnaHQgbm8tb3AgaW4gcmVhbCBQaWxsb3dmb3J0IGdhbWUgaWZyYW1lcylcbiAgICAgIC8vIHNvIGhvc3RsZXNzIGlmcmFtZXMgc3RpbGwgcGVyc2lzdCBpZiBubyBlYXJsaWVyIHJlYWQgdGltZWQgb3V0LCB3aGlsZVxuICAgICAgLy8gcmV0dXJuaW5nIGBkYXRhYCBwcmVzZXJ2ZXMgc3RvcmFnZS5qcydzIHNldEJhdGNoICsgZmx1c2hJbW1lZGlhdGUuXG4gICAgICBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKGRhdGEsIG9wdGlvbnMpO1xuICAgICAgcmV0dXJuIGRhdGE7XG4gICAgfSwgb3B0aW9ucyk7XG4gIH1cblxuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgY29uc3QgcnVuID0gYXN5bmMgKHJlYXNvbjogc3RyaW5nKSA9PiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgIH0gY2F0Y2ggKGVycm9yKSB7XG4gICAgICBjb25zb2xlLmVycm9yKCdbd2ViLWtpdF0gYXV0by1zYXZlOicsIGVycm9yKTtcbiAgICB9XG4gIH07XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IGxpc3RlbmVyT3B0cyA9IHtzaWduYWw6IGFib3J0LnNpZ25hbH07XG4gIGNvbnN0IGRvYyA9IChnbG9iYWxUaGlzIGFzIHtkb2N1bWVudD86IERvY3VtZW50fSkuZG9jdW1lbnQ7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGRvYz8uYWRkRXZlbnRMaXN0ZW5lcihcbiAgICAndmlzaWJpbGl0eWNoYW5nZScsXG4gICAgKCkgPT4ge1xuICAgICAgaWYgKGRvYz8udmlzaWJpbGl0eVN0YXRlID09PSAnaGlkZGVuJykgdm9pZCBydW4oJ3Zpc2liaWxpdHljaGFuZ2UnKTtcbiAgICB9LFxuICAgIGxpc3RlbmVyT3B0cyxcbiAgKTtcbiAgd2luPy5hZGRFdmVudExpc3RlbmVyKCdwYWdlaGlkZScsICgpID0+IHZvaWQgcnVuKCdwYWdlaGlkZScpLCBsaXN0ZW5lck9wdHMpO1xuXG4gIGNvbnN0IHJhd0ludGVydmFsID0gb3B0aW9ucy5pbnRlcnZhbE1zID8/IDEwMDAwO1xuICBsZXQgdGltZXI6IFJldHVyblR5cGU8dHlwZW9mIHNldEludGVydmFsPiB8IG51bGwgPSBudWxsO1xuICBpZiAoTnVtYmVyLmlzRmluaXRlKHJhd0ludGVydmFsKSAmJiByYXdJbnRlcnZhbCA+IDApIHtcbiAgICBjb25zdCBjbGFtcGVkTXMgPSBNYXRoLm1heCgxMDAwLCByYXdJbnRlcnZhbCk7XG4gICAgdGltZXIgPSBzZXRJbnRlcnZhbCgoKSA9PiB2b2lkIHJ1bignaW50ZXJ2YWwnKSwgY2xhbXBlZE1zKTtcbiAgfVxuXG4gIHJldHVybiAoKSA9PiB7XG4gICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgIGFib3J0LmFib3J0KCk7XG4gICAgaWYgKHRpbWVyICE9PSBudWxsKSBjbGVhckludGVydmFsKHRpbWVyKTtcbiAgfTtcbn1cblxuLyoqXG4gKiBTaG93cyBvciB1cGRhdGVzIHRvdWNoIGNvbnRyb2xzIG9uIHBob25lcywgb3IgaGlkZXMgdGhlbSB3aGVuIGBudWxsYC5cbiAqIFNhZmUgbm8tb3Agd2hlbiB0aGUgdG91Y2gtZ2FtZXBhZCBzY3JpcHQgaXMgbm90IGxvYWRlZC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHNldFRvdWNoQ29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICAoXG4gICAgICBnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH1cbiAgICApLnBpbGxvd2ZvcnQ/LmdhbWVwYWQ/LnNldENvbnRyb2xzKGNvbnRyb2xzKTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGlmIHRvdWNoLWdhbWVwYWQgaG9zdCBzY3JpcHQgaXMgdW5hdmFpbGFibGUuXG4gIH1cbn1cbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgRW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBwbHVtYmluZyBmb3IgUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogSGFuZGxlcyBmaXJzdC1nZXN0dXJlIEF1ZGlvQ29udGV4dCB1bmxvY2ssIGlmcmFtZS1zYWZlIGBmZXRjaChzdHJpbmcpYCBhdWRpb1xuICogbG9hZGluZywgbG9vcGluZyBCR00gd2l0aCBjcm9zc2ZhZGUvc3RvcCwgcmF0ZS1saW1pdGVkIG9uZS1zaG90IFNGWCwgdm9sdW1lXG4gKiBidXNlcywgYW5kIG9wdGlvbmFsIG11dGUgcGVyc2lzdGVuY2UuIENvbnRhaW5zIG5vIHByZXNldCBzb3VuZHM7IGV4cG9zZXNcbiAqIGBjb250ZXh0YCBhbmQgYHNmeEdhaW5gL2BiZ21HYWluYCBzbyBnYW1lcyB3aXRoIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzIGNhblxuICogY29ubmVjdCBpbnRvIHRoZSBzYW1lIHVubG9ja2VkLCBtdXRlLWF3YXJlIGJ1cy5cbiAqL1xuXG5pbXBvcnQge2xvYWRTdGF0ZSwgc2F2ZVN0YXRlfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcblxuLyoqIE9wdGlvbnMgZm9yIGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvT3B0aW9ucyB7XG4gIC8qKiBJbml0aWFsIEJHTSBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC41LiAqL1xuICBiZ21Wb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIFNGWCBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC44LiAqL1xuICBzZnhWb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIG11dGUgc3RhdGUgKG92ZXJyaWRkZW4gaWYgYG11dGVTdG9yYWdlS2V5YCBoYXMgYSBzYXZlZCB2YWx1ZSkuICovXG4gIG11dGVkPzogYm9vbGVhbjtcbiAgLyoqIFdoZW4gc2V0LCBsb2FkcyBhbmQgcGVyc2lzdHMgdGhlIG11dGUgYm9vbGVhbiB1bmRlciB0aGlzIHN0b3JhZ2Uga2V5LiAqL1xuICBtdXRlU3RvcmFnZUtleT86IHN0cmluZztcbiAgLyoqIERlZmF1bHQgbWluaW11bSBtcyBiZXR3ZWVuIGlkZW50aWNhbCBTRlggcGxheXMuIERlZmF1bHQgNDAuICovXG4gIGRlZmF1bHRTZnhNaW5HYXBNcz86IG51bWJlcjtcbiAgLyoqIFRlc3QgaG9vayBmb3Igc3VwcGx5aW5nIGEgZmFrZSBBdWRpb0NvbnRleHQuICovXG4gIGNyZWF0ZUNvbnRleHQ/OiAoKSA9PiBBdWRpb0NvbnRleHQ7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHRoZSBtb25vdG9uaWMgY2xvY2sgKG1zKS4gRGVmYXVsdHMgdG8gYHBlcmZvcm1hbmNlLm5vd2AuICovXG4gIG5vdz86ICgpID0+IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlCZ20oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQmdtUGxheU9wdGlvbnMge1xuICBsb29wPzogYm9vbGVhbjtcbiAgLyoqIFBlci10cmFjayBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIE9wdGlvbmFsIGZhZGUtaW4vb3V0IGR1cmF0aW9uIGluIG1zLiBEZWZhdWx0IDAuICovXG4gIGZhZGVNcz86IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlTZngoKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgU2Z4UGxheU9wdGlvbnMge1xuICAvKiogUGVyLXBsYXkgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBCYXNlIHBsYXliYWNrIHJhdGUuIERlZmF1bHQgMS4gKi9cbiAgcmF0ZT86IG51bWJlcjtcbiAgLyoqIFJhbmRvbSBcdTAwQjEgcGxheWJhY2sgcmF0ZSBzcHJlYWQgKGUuZy4gMC4wOCBcdTIxOTIgW3JhdGUtMC4wOCwgcmF0ZSswLjA4XSkuICovXG4gIGppdHRlcj86IG51bWJlcjtcbiAgLyoqIE1pbmltdW0gbXMgYmV0d2VlbiBwbGF5cyBvZiB0aGUgc2FtZSBrZXkuIERlZmF1bHRzIHRvIGBkZWZhdWx0U2Z4TWluR2FwTXNgLiAqL1xuICBtaW5HYXBNcz86IG51bWJlcjtcbn1cblxuLyoqIEhhbmRsZSByZXR1cm5lZCBieSBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb01hbmFnZXIge1xuICAvKiogVW5sb2NrZWQgQXVkaW9Db250ZXh0IChudWxsIGJlZm9yZSBmaXJzdCB1bmxvY2sgb3Igd2hlbiB1bnN1cHBvcnRlZCkuICovXG4gIHJlYWRvbmx5IGNvbnRleHQ6IEF1ZGlvQ29udGV4dCB8IG51bGw7XG4gIC8qKiBCR00gZ2FpbiBidXMgZm9yIGN1c3RvbSByb3V0aW5nLiAqL1xuICByZWFkb25seSBiZ21HYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBTRlggZ2FpbiBidXMgZm9yIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzLiAqL1xuICByZWFkb25seSBzZnhHYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBMYXppbHkgY3JlYXRlcyBhbmQgcmVzdW1lcyB0aGUgQXVkaW9Db250ZXh0OyBzYWZlIHRvIGNhbGwgcmVwZWF0ZWRseS4gKi9cbiAgdW5sb2NrKCk6IFByb21pc2U8dm9pZD47XG4gIC8qKiBQcmVsb2FkcyBuYW1lZCBhdWRpbyBVUkxzIGluIHBhcmFsbGVsOyBuZXZlciByZWplY3RzIG9uIG1pc3NpbmcgZmlsZXMuICovXG4gIGxvYWQoXG4gICAgdHJhY2tzOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmcgfCBVUkw+LFxuICApOiBQcm9taXNlPHtsb2FkZWQ6IHN0cmluZ1tdOyBmYWlsZWQ6IHN0cmluZ1tdfT47XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGxvb3BpbmcgQkdNLiAqL1xuICBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBCZ21QbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhY3RpdmUgQkdNICh3aXRoIG9wdGlvbmFsIGZhZGUtb3V0IGluIG1zKS4gKi9cbiAgc3RvcEJnbShmYWRlTXM/OiBudW1iZXIpOiB2b2lkO1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBhIG9uZS1zaG90IFNGWC4gKi9cbiAgcGxheVNmeChrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogU2Z4UGxheU9wdGlvbnMpOiB2b2lkO1xuICBzZXRNdXRlZChtdXRlZDogYm9vbGVhbik6IHZvaWQ7XG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbjtcbiAgaXNNdXRlZCgpOiBib29sZWFuO1xuICBzZXRCZ21Wb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICBzZXRTZnhWb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICAvKiogU3RvcHMgYXVkaW8sIHJlbW92ZXMgZ2VzdHVyZSBsaXN0ZW5lcnMsIGFuZCBjbG9zZXMgdGhlIEF1ZGlvQ29udGV4dC4gKi9cbiAgZGlzcG9zZSgpOiB2b2lkO1xufVxuXG5mdW5jdGlvbiBjbGFtcDAxKHY6IG51bWJlcik6IG51bWJlciB7XG4gIHJldHVybiBOdW1iZXIuaXNGaW5pdGUodikgPyBNYXRoLm1pbigxLCBNYXRoLm1heCgwLCB2KSkgOiAwO1xufVxuXG5hc3luYyBmdW5jdGlvbiByZWFkU2F2ZWRNdXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTxib29sZWFuIHwgbnVsbD4ge1xuICBjb25zdCB2YWwgPSBhd2FpdCBsb2FkU3RhdGU8Ym9vbGVhbiB8IG51bGw+KGtleSwgbnVsbCk7XG4gIHJldHVybiB0eXBlb2YgdmFsID09PSAnYm9vbGVhbicgPyB2YWwgOiBudWxsO1xufVxuXG5mdW5jdGlvbiB3cml0ZVNhdmVkTXV0ZShrZXk6IHN0cmluZywgbXV0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgdm9pZCBzYXZlU3RhdGUoa2V5LCBtdXRlZCk7XG59XG5cbi8qKiBDcmVhdGVzIGFuIGVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gbWFuYWdlciB3aXRoIGF1dG9tYXRpYyBnZXN0dXJlIHVubG9jay4gKi9cbmV4cG9ydCBmdW5jdGlvbiBjcmVhdGVBdWRpbyhvcHRpb25zOiBBdWRpb09wdGlvbnMgPSB7fSk6IEF1ZGlvTWFuYWdlciB7XG4gIGxldCBiZ21Wb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuYmdtVm9sdW1lID8/IDAuNSk7XG4gIGxldCBzZnhWb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuc2Z4Vm9sdW1lID8/IDAuOCk7XG4gIGxldCBtdXRlZCA9IEJvb2xlYW4ob3B0aW9ucy5tdXRlZCA/PyBmYWxzZSk7XG4gIGNvbnN0IG11dGVTdG9yYWdlS2V5ID0gb3B0aW9ucy5tdXRlU3RvcmFnZUtleTtcbiAgY29uc3QgZGVmYXVsdFNmeE1pbkdhcE1zID0gTWF0aC5tYXgoMCwgb3B0aW9ucy5kZWZhdWx0U2Z4TWluR2FwTXMgPz8gNDApO1xuICBjb25zdCBub3cgPSBvcHRpb25zLm5vdyA/PyAoKCkgPT4gcGVyZm9ybWFuY2Uubm93KCkpO1xuXG4gIGxldCBjdHg6IEF1ZGlvQ29udGV4dCB8IG51bGwgPSBudWxsO1xuICBsZXQgbWFzdGVyR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBzZnhHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgbGV0IG11dGVFeHBsaWNpdGx5U2V0ID0gZmFsc2U7XG5cbiAgY29uc3QgcmF3Qnl0ZXMgPSBuZXcgTWFwPHN0cmluZywgQXJyYXlCdWZmZXI+KCk7XG4gIGNvbnN0IGRlY29kZWQgPSBuZXcgTWFwPHN0cmluZywgQXVkaW9CdWZmZXI+KCk7XG4gIGNvbnN0IHBlbmRpbmdMb2FkcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPHZvaWQ+PigpO1xuICBjb25zdCByZWdpc3RlcmVkS2V5cyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICBjb25zdCBwZW5kaW5nRGVjb2RlcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4+KCk7XG4gIGNvbnN0IGxhc3RTZnhBdCA9IG5ldyBNYXA8c3RyaW5nLCBudW1iZXI+KCk7XG5cbiAgbGV0IGN1cnJlbnRCZ206IHtcbiAgICBrZXk6IHN0cmluZztcbiAgICBzb3VyY2U6IEF1ZGlvQnVmZmVyU291cmNlTm9kZTtcbiAgICBnYWluOiBHYWluTm9kZTtcbiAgfSB8IG51bGwgPSBudWxsO1xuICBsZXQgcGVuZGluZ0JnbToge2tleTogc3RyaW5nOyBvcHRzOiBCZ21QbGF5T3B0aW9uc30gfCBudWxsID0gbnVsbDtcbiAgbGV0IGxvYWRpbmdCZ21LZXk6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2VuZXJhdGlvbiA9IDA7XG5cbiAgaWYgKG11dGVTdG9yYWdlS2V5KSB7XG4gICAgdm9pZCByZWFkU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5KS50aGVuKChzYXZlZCkgPT4ge1xuICAgICAgaWYgKCFkaXNwb3NlZCAmJiAhbXV0ZUV4cGxpY2l0bHlTZXQgJiYgc2F2ZWQgIT09IG51bGwpIHtcbiAgICAgICAgbXV0ZWQgPSBzYXZlZDtcbiAgICAgICAgc3luY0dhaW5zKCk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBzeW5jR2FpbnMoKTogdm9pZCB7XG4gICAgaWYgKG1hc3RlckdhaW4pIG1hc3RlckdhaW4uZ2Fpbi52YWx1ZSA9IG11dGVkID8gMCA6IDE7XG4gICAgaWYgKGJnbUdhaW4pIGJnbUdhaW4uZ2Fpbi52YWx1ZSA9IGJnbVZvbHVtZTtcbiAgICBpZiAoc2Z4R2Fpbikgc2Z4R2Fpbi5nYWluLnZhbHVlID0gc2Z4Vm9sdW1lO1xuICB9XG5cbiAgZnVuY3Rpb24gZW5zdXJlQ29udGV4dCgpOiBBdWRpb0NvbnRleHQgfCBudWxsIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGlmIChjdHgpIHJldHVybiBjdHg7XG4gICAgY29uc3QgY3RvciA9XG4gICAgICBvcHRpb25zLmNyZWF0ZUNvbnRleHQgPz9cbiAgICAgICgoKSA9PiB7XG4gICAgICAgIGNvbnN0IEF1ZGlvQ3R4ID1cbiAgICAgICAgICBnbG9iYWxUaGlzLkF1ZGlvQ29udGV4dCA/P1xuICAgICAgICAgIChnbG9iYWxUaGlzIGFzIHt3ZWJraXRBdWRpb0NvbnRleHQ/OiB0eXBlb2YgQXVkaW9Db250ZXh0fSlcbiAgICAgICAgICAgIC53ZWJraXRBdWRpb0NvbnRleHQ7XG4gICAgICAgIGlmICghQXVkaW9DdHgpIHRocm93IG5ldyBFcnJvcignQXVkaW9Db250ZXh0IHVuYXZhaWxhYmxlJyk7XG4gICAgICAgIHJldHVybiBuZXcgQXVkaW9DdHgoKTtcbiAgICAgIH0pO1xuICAgIHRyeSB7XG4gICAgICBjdHggPSBjdG9yKCk7XG4gICAgICBtYXN0ZXJHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgc2Z4R2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBzZnhHYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBtYXN0ZXJHYWluLmNvbm5lY3QoY3R4LmRlc3RpbmF0aW9uKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9IGNhdGNoIHtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiBmZXRjaEJ5dGVzKHVybDogc3RyaW5nIHwgVVJMKTogUHJvbWlzZTxBcnJheUJ1ZmZlciB8IG51bGw+IHtcbiAgICB0cnkge1xuICAgICAgLy8gUGxhaW4gc3RyaW5nIGZldGNoKCkgd29ya3MgaW5zaWRlIHRoZSBibG9iOiBwcmV2aWV3IGlmcmFtZSBicmlkZ2UuXG4gICAgICBjb25zdCByZXMgPSBhd2FpdCBmZXRjaChTdHJpbmcodXJsKSk7XG4gICAgICBpZiAoIXJlcy5vaykgcmV0dXJuIG51bGw7XG4gICAgICByZXR1cm4gYXdhaXQgcmVzLmFycmF5QnVmZmVyKCk7XG4gICAgfSBjYXRjaCB7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiByZXNvbHZlQnVmZmVyKGtleU9yVXJsOiBzdHJpbmcpOiBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgY29uc3QgY2FjaGVkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChjYWNoZWQpIHJldHVybiBjYWNoZWQ7XG4gICAgY29uc3QgaW5mbGlnaHQgPSBwZW5kaW5nRGVjb2Rlcy5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChpbmZsaWdodCkgcmV0dXJuIGluZmxpZ2h0O1xuXG4gICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICB0cnkge1xuICAgICAgICBjb25zdCBwZW5kaW5nTG9hZCA9IHBlbmRpbmdMb2Fkcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAocGVuZGluZ0xvYWQpIHtcbiAgICAgICAgICBhd2FpdCBwZW5kaW5nTG9hZDtcbiAgICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGFmdGVyTG9hZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoYWZ0ZXJMb2FkKSByZXR1cm4gYWZ0ZXJMb2FkO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm4gbnVsbDtcbiAgICAgICAgbGV0IGJ5dGVzID0gcmF3Qnl0ZXMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKCFieXRlcykge1xuICAgICAgICAgIGlmIChyZWdpc3RlcmVkS2V5cy5oYXMoa2V5T3JVcmwpKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBmZXRjaGVkID0gYXdhaXQgZmV0Y2hCeXRlcyhrZXlPclVybCk7XG4gICAgICAgICAgaWYgKCFmZXRjaGVkIHx8IGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBieXRlcyA9IGZldGNoZWQ7XG4gICAgICAgIH1cbiAgICAgICAgLy8gU2xpY2Ugc28gZGVjb2RlQXVkaW9EYXRhIGRldGFjaGluZyB0aGUgYnVmZmVyIGRvZXMgbm90IGNvcnJ1cHQgY2FjaGUuXG4gICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGF1ZGlvQ3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIGRlY29kZWQuc2V0KGtleU9yVXJsLCBidWYpO1xuICAgICAgICByZXR1cm4gYnVmO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIHJldHVybiBudWxsO1xuICAgICAgfSBmaW5hbGx5IHtcbiAgICAgICAgcGVuZGluZ0RlY29kZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgIH1cbiAgICB9KSgpO1xuICAgIHBlbmRpbmdEZWNvZGVzLnNldChrZXlPclVybCwgdGFzayk7XG4gICAgcmV0dXJuIHRhc2s7XG4gIH1cblxuICBmdW5jdGlvbiBzdG9wQmdtKGZhZGVNcyA9IDApOiB2b2lkIHtcbiAgICBiZ21HZW5lcmF0aW9uKys7XG4gICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgaWYgKCFjdXJyZW50QmdtKSByZXR1cm47XG4gICAgY29uc3QgYWN0aXZlID0gY3VycmVudEJnbTtcbiAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICB0cnkge1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgY3R4ICYmIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5jYW5jZWxTY2hlZHVsZWRWYWx1ZXM/Lih0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKGFjdGl2ZS5nYWluLmdhaW4udmFsdWUsIHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCgpO1xuICAgICAgfVxuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gU291cmNlIG1heSBhbHJlYWR5IGhhdmUgZW5kZWQuXG4gICAgfVxuICB9XG5cbiAgZnVuY3Rpb24gc3RhcnRCZ21Ob3coa2V5OiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zLCBnZW46IG51bWJlcik6IHZvaWQge1xuICAgIGxvYWRpbmdCZ21LZXkgPSBrZXk7XG4gICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleSkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICBpZiAoZ2VuID09PSBiZ21HZW5lcmF0aW9uICYmIGxvYWRpbmdCZ21LZXkgPT09IGtleSkge1xuICAgICAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICAgIH1cbiAgICAgIGlmIChkaXNwb3NlZCB8fCBnZW4gIT09IGJnbUdlbmVyYXRpb24gfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFiZ21HYWluKSB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmIChjdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICAgIHBlbmRpbmdCZ20gPSB7a2V5LCBvcHRzfTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBjb25zdCB0YXJnZXRWb2wgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgIHNvdXJjZS5sb29wID0gb3B0cy5sb29wID8/IHRydWU7XG4gICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChiZ21HYWluKTtcbiAgICAgIGNvbnN0IGZhZGVNcyA9IE1hdGgubWF4KDAsIG9wdHMuZmFkZU1zID8/IDApO1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKDAsIHQpO1xuICAgICAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUodGFyZ2V0Vm9sLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSB0YXJnZXRWb2w7XG4gICAgICB9XG4gICAgICBzb3VyY2Uub25lbmRlZCA9ICgpID0+IHtcbiAgICAgICAgaWYgKGN1cnJlbnRCZ20/LnNvdXJjZSA9PT0gc291cmNlKSB7XG4gICAgICAgICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgICAgIH1cbiAgICAgIH07XG4gICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIGN1cnJlbnRCZ20gPSB7a2V5LCBzb3VyY2UsIGdhaW59O1xuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucyA9IHt9KTogdm9pZCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgaWYgKGN1cnJlbnRCZ20/LmtleSA9PT0ga2V5T3JVcmwgfHwgbG9hZGluZ0JnbUtleSA9PT0ga2V5T3JVcmwpIHJldHVybjtcbiAgICBzdG9wQmdtKG9wdHMuZmFkZU1zID8/IDApO1xuICAgIGNvbnN0IGdlbiA9ICsrYmdtR2VuZXJhdGlvbjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgcGVuZGluZ0JnbSA9IHtrZXk6IGtleU9yVXJsLCBvcHRzfTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgc3RhcnRCZ21Ob3coa2V5T3JVcmwsIG9wdHMsIGdlbik7XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiB1bmxvY2soKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuO1xuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGF3YWl0IGF1ZGlvQ3R4LnJlc3VtZSgpO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAncnVubmluZycpIHtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBpZiAocGVuZGluZ0JnbSAmJiAhZGlzcG9zZWQpIHtcbiAgICAgICAgY29uc3Qge2tleSwgb3B0c30gPSBwZW5kaW5nQmdtO1xuICAgICAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICAgICAgc3RhcnRCZ21Ob3coa2V5LCBvcHRzLCBiZ21HZW5lcmF0aW9uKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgaWYgKHdpbj8uYWRkRXZlbnRMaXN0ZW5lcikge1xuICAgIGNvbnN0IG9uR2VzdHVyZSA9ICgpID0+IHtcbiAgICAgIHZvaWQgdW5sb2NrKCk7XG4gICAgfTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgfVxuXG4gIHJldHVybiB7XG4gICAgZ2V0IGNvbnRleHQoKSB7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0sXG4gICAgZ2V0IGJnbUdhaW4oKSB7XG4gICAgICByZXR1cm4gYmdtR2FpbjtcbiAgICB9LFxuICAgIGdldCBzZnhHYWluKCkge1xuICAgICAgcmV0dXJuIHNmeEdhaW47XG4gICAgfSxcbiAgICB1bmxvY2ssXG4gICAgYXN5bmMgbG9hZCh0cmFja3MpIHtcbiAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIHtsb2FkZWQ6IFtdLCBmYWlsZWQ6IE9iamVjdC5rZXlzKHRyYWNrcyl9O1xuICAgICAgY29uc3QgbG9hZGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgY29uc3QgZmFpbGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICAgIE9iamVjdC5lbnRyaWVzKHRyYWNrcykubWFwKChba2V5LCB1cmxdKSA9PiB7XG4gICAgICAgICAgcmVnaXN0ZXJlZEtleXMuYWRkKGtleSk7XG4gICAgICAgICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICAgICAgICBjb25zdCBieXRlcyA9IGF3YWl0IGZldGNoQnl0ZXModXJsKTtcbiAgICAgICAgICAgIGlmICghYnl0ZXMgfHwgZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgaWYgKGN0eCkge1xuICAgICAgICAgICAgICB0cnkge1xuICAgICAgICAgICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGN0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICAgICAgICAgIGlmIChkaXNwb3NlZCkge1xuICAgICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgZGVjb2RlZC5zZXQoa2V5LCBidWYpO1xuICAgICAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9IGNhdGNoIHtcbiAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICAgICAgcmF3Qnl0ZXMuc2V0KGtleSwgYnl0ZXMpO1xuICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICB9KSgpO1xuICAgICAgICAgIGNvbnN0IHRyYWNrZWQgPSB0YXNrLmZpbmFsbHkoKCkgPT4ge1xuICAgICAgICAgICAgaWYgKHBlbmRpbmdMb2Fkcy5nZXQoa2V5KSA9PT0gdHJhY2tlZCkge1xuICAgICAgICAgICAgICBwZW5kaW5nTG9hZHMuZGVsZXRlKGtleSk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfSk7XG4gICAgICAgICAgcGVuZGluZ0xvYWRzLnNldChrZXksIHRyYWNrZWQpO1xuICAgICAgICAgIHJldHVybiB0cmFja2VkO1xuICAgICAgICB9KSxcbiAgICAgICk7XG4gICAgICByZXR1cm4ge2xvYWRlZCwgZmFpbGVkfTtcbiAgICB9LFxuICAgIHBsYXlCZ20sXG4gICAgc3RvcEJnbSxcbiAgICBwbGF5U2Z4KGtleU9yVXJsLCBvcHRzID0ge30pIHtcbiAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCkgcmV0dXJuO1xuICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJyB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgY29uc3QgbWluR2FwID0gb3B0cy5taW5HYXBNcyA/PyBkZWZhdWx0U2Z4TWluR2FwTXM7XG4gICAgICBjb25zdCB0ID0gbm93KCk7XG4gICAgICBjb25zdCBwcmV2ID0gbGFzdFNmeEF0LmdldChrZXlPclVybCk7XG4gICAgICBpZiAobWluR2FwID4gMCAmJiBwcmV2ICE9PSB1bmRlZmluZWQgJiYgdCAtIHByZXYgPCBtaW5HYXApIHJldHVybjtcbiAgICAgIGxhc3RTZnhBdC5zZXQoa2V5T3JVcmwsIHQpO1xuXG4gICAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5T3JVcmwpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQgfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICAgIGNvbnN0IGJhc2VSYXRlID0gb3B0cy5yYXRlID8/IDE7XG4gICAgICAgIGNvbnN0IGppdHRlciA9IG9wdHMuaml0dGVyID8/IDA7XG4gICAgICAgIGlmIChzb3VyY2UucGxheWJhY2tSYXRlKSB7XG4gICAgICAgICAgc291cmNlLnBsYXliYWNrUmF0ZS52YWx1ZSA9XG4gICAgICAgICAgICBqaXR0ZXIgPiAwXG4gICAgICAgICAgICAgID8gTWF0aC5tYXgoMC4yNSwgYmFzZVJhdGUgKyAoTWF0aC5yYW5kb20oKSAqIDIgLSAxKSAqIGppdHRlcilcbiAgICAgICAgICAgICAgOiBiYXNlUmF0ZTtcbiAgICAgICAgfVxuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgICAgZ2Fpbi5jb25uZWN0KHNmeEdhaW4pO1xuICAgICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIH0pO1xuICAgIH0sXG4gICAgc2V0TXV0ZWQobmV4dCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSBCb29sZWFuKG5leHQpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgfSxcbiAgICB0b2dnbGVNdXRlKCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSAhbXV0ZWQ7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICAgIHJldHVybiBtdXRlZDtcbiAgICB9LFxuICAgIGlzTXV0ZWQ6ICgpID0+IG11dGVkLFxuICAgIHNldEJnbVZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIGJnbVZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgc2V0U2Z4Vm9sdW1lKHZvbHVtZSkge1xuICAgICAgc2Z4Vm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBkaXNwb3NlKCkge1xuICAgICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgICAgc3RvcEJnbSgpO1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGNvbnN0IHRvQ2xvc2UgPSBjdHg7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgbWFzdGVyR2FpbiA9IG51bGw7XG4gICAgICBiZ21HYWluID0gbnVsbDtcbiAgICAgIHNmeEdhaW4gPSBudWxsO1xuICAgICAgdm9pZCB0b0Nsb3NlPy5jbG9zZT8uKCkuY2F0Y2goKCkgPT4ge30pO1xuICAgIH0sXG4gIH07XG59XG4iLCAiaW1wb3J0IHsgY3JlYXRlQXVkaW8sIHR5cGUgQXVkaW9NYW5hZ2VyIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpbyc7XG5cbi8qKlxuICogQWRhcHRpdmUgcHJvY2VkdXJhbCBXZWIgQXVkaW8gc291bmRzY2FwZSAmIHRhY3RpbGUgU0ZYIGZvciBNZWxhdG9uaW4gSG9yaXpvbi5cbiAqIENvbm5lY3RlZCBkaXJlY3RseSB0byBgQHBpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpb2AncyBjb250ZXh0LCBiZ21HYWluLCBhbmQgc2Z4R2FpblxuICogc28gZ2VzdHVyZSB1bmxvY2ssIG11dGUgcGVyc2lzdGVuY2UsIGFuZCB2b2x1bWUgcm91dGluZyB3b3JrIHJlbGlhYmx5IGV2ZXJ5d2hlcmUuXG4gKlxuICogQW1iaWVudCBtdXNpYyBzaGlmdHMgZHluYW1pY2FsbHkgd2l0aCBhbGlnbm1lbnQgJiBmYXRpZ3VlOlxuICogLSBIaWdoIGZhdGlndWUgLyBtaXNhbGlnbm1lbnQgLT4gc2x1Z2dpc2ggKH41MCBCUE0pLCB3YXJtLWRhcmsgbG93LXBhc3MsIHNsaWdodGx5IGRldHVuZWQgZ3JvZ2d5IHB1bHNlXG4gKiAtIEFsaWduZWQgLyBjbGVhciAtPiBicmlnaHQgKH44OCBCUE0pLCBjcnlzdGFsbGluZSBwZW50YXRvbmljIGhhcm1vbmljIHB1bHNlXG4gKi9cbmV4cG9ydCBjbGFzcyBTb3VuZHNjYXBlIHtcbiAgcmVhZG9ubHkgbWFuYWdlcjogQXVkaW9NYW5hZ2VyO1xuICBwcml2YXRlIHB1bHNlVGltZXI6IG51bWJlciB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIHN0ZXBJbmRleCA9IDA7XG4gIHByaXZhdGUgcnVubmluZyA9IGZhbHNlO1xuXG4gIC8vIExpdmUgbXVzaWNhbCBwYXJhbWV0ZXJzICgwLi4xKVxuICBwcml2YXRlIGFsaWdubWVudEZhY3RvciA9IDAuNjU7XG4gIHByaXZhdGUgZmF0aWd1ZUZhY3RvciA9IDAuMjU7XG4gIHByaXZhdGUgbGFzdFRpY2tUaW1lID0gMDtcblxuICAvLyBXYXJtIEx5ZGlhbi9NYWpvcjkgaW50ZXJ2YWxzIGZvciBzdW5yaXNlLXRvLXN0YXJsaWdodCBtb29kXG4gIHByaXZhdGUgcmVhZG9ubHkgYWxpZ25lZE5vdGVzID0gWzI2MS42MywgMzI5LjYzLCAzOTIuMCwgNDkzLjg4LCA1ODcuMzMsIDQ5My44OCwgMzkyLjAsIDMyOS42M107XG4gIHByaXZhdGUgcmVhZG9ubHkgZ3JvZ2d5Tm90ZXMgPSBbMjIwLjAsIDI2MS42MywgMjkzLjY2LCAzMjkuNjMsIDI2MS42MywgMjIwLjAsIDE5Ni4wLCAyMjAuMF07XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgdGhpcy5tYW5hZ2VyID0gY3JlYXRlQXVkaW8oe1xuICAgICAgYmdtVm9sdW1lOiAwLjQyLFxuICAgICAgc2Z4Vm9sdW1lOiAwLjY1LFxuICAgICAgbXV0ZVN0b3JhZ2VLZXk6ICdtZWxhdG9uaW5faG9yaXpvbl9tdXRlZCcsXG4gICAgfSk7XG4gIH1cblxuICB1bmxvY2soKTogdm9pZCB7XG4gICAgdGhpcy5tYW5hZ2VyLnVubG9jaygpO1xuICAgIGlmICghdGhpcy5ydW5uaW5nKSB7XG4gICAgICB0aGlzLnN0YXJ0QW1iaWVudExvb3AoKTtcbiAgICB9XG4gIH1cblxuICBpc011dGVkKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiB0aGlzLm1hbmFnZXIuaXNNdXRlZCgpO1xuICB9XG5cbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuIHtcbiAgICB0aGlzLm1hbmFnZXIudW5sb2NrKCk7XG4gICAgY29uc3QgbXV0ZWQgPSB0aGlzLm1hbmFnZXIudG9nZ2xlTXV0ZSgpO1xuICAgIGlmICghbXV0ZWQgJiYgIXRoaXMucnVubmluZykge1xuICAgICAgdGhpcy5zdGFydEFtYmllbnRMb29wKCk7XG4gICAgfVxuICAgIHJldHVybiBtdXRlZDtcbiAgfVxuXG4gIC8qKiBVcGRhdGUgYW1iaWVudCB0ZW1wby93YXJtdGggc21vb3RobHkgZnJvbSBjdXJyZW50IGNpcmNhZGlhbiBhbGlnbm1lbnQgJiBzb2NpYWwgamV0IGxhZyAqL1xuICBzZXRNb29kKGFsaWdubWVudFBjdDogbnVtYmVyLCBzb2NpYWxKZXRMYWc6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMuYWxpZ25tZW50RmFjdG9yID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oMSwgYWxpZ25tZW50UGN0IC8gMTAwKSk7XG4gICAgdGhpcy5mYXRpZ3VlRmFjdG9yID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oMSwgc29jaWFsSmV0TGFnIC8gMTAwKSk7XG4gIH1cblxuICBwcml2YXRlIHN0YXJ0QW1iaWVudExvb3AoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMucnVubmluZykgcmV0dXJuO1xuICAgIHRoaXMucnVubmluZyA9IHRydWU7XG4gICAgdGhpcy5zY2hlZHVsZU5leHRQdWxzZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBzY2hlZHVsZU5leHRQdWxzZSgpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMucnVubmluZykgcmV0dXJuO1xuICAgIC8vIFRlbXBvIGRyb3BzIGludG8gc2x1Z2dpc2ggZ3JvZ2d5IGNhZGVuY2UgKH41MCBCUE0pIHVuZGVyIGZhdGlndWUvbWlzYWxpZ25tZW50LFxuICAgIC8vIGFuZCBicmlnaHRlbnMgaW50byBhbiBhbGVydCBoYXJtb25pYyBwdWxzZSAofjg4IEJQTSkgd2hlbiBhbGlnbmVkLlxuICAgIGNvbnN0IGNsYXJpdHkgPSBNYXRoLm1heCgwLCBNYXRoLm1pbigxLCB0aGlzLmFsaWdubWVudEZhY3RvciAqIDAuNyArICgxIC0gdGhpcy5mYXRpZ3VlRmFjdG9yKSAqIDAuMykpO1xuICAgIGNvbnN0IGJwbSA9IDQ4ICsgY2xhcml0eSAqIDQyO1xuICAgIGNvbnN0IHN0ZXBNcyA9ICg2MCAvIGJwbSkgKiAxMDAwICogMC41OyAvLyBlaWdodGgtbm90ZSBwdWxzZVxuXG4gICAgdGhpcy5wbGF5QW1iaWVudFB1bHNlKGNsYXJpdHkpO1xuICAgIHRoaXMucHVsc2VUaW1lciA9IHdpbmRvdy5zZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgIHRoaXMuc2NoZWR1bGVOZXh0UHVsc2UoKTtcbiAgICB9LCBzdGVwTXMpO1xuICB9XG5cbiAgcHJpdmF0ZSBwbGF5QW1iaWVudFB1bHNlKGNsYXJpdHk6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGN0eCA9IHRoaXMubWFuYWdlci5jb250ZXh0O1xuICAgIGNvbnN0IGJnbUdhaW4gPSB0aGlzLm1hbmFnZXIuYmdtR2FpbjtcbiAgICBpZiAoIWN0eCB8fCAhYmdtR2FpbiB8fCBjdHguc3RhdGUgIT09ICdydW5uaW5nJyB8fCB0aGlzLm1hbmFnZXIuaXNNdXRlZCgpKSByZXR1cm47XG5cbiAgICBjb25zdCBub3cgPSBjdHguY3VycmVudFRpbWU7XG4gICAgY29uc3QgaWR4ID0gdGhpcy5zdGVwSW5kZXggJSA4O1xuICAgIHRoaXMuc3RlcEluZGV4Kys7XG5cbiAgICBjb25zdCBub3RlcyA9IGNsYXJpdHkgPCAwLjQyID8gdGhpcy5ncm9nZ3lOb3RlcyA6IHRoaXMuYWxpZ25lZE5vdGVzO1xuICAgIGNvbnN0IGJhc2VGcmVxID0gbm90ZXNbaWR4XTtcblxuICAgIC8vIFN1YnRsZSBncm9nZ3kgcGl0Y2ggZHJvb3Agd2hlbiBmYXRpZ3VlZFxuICAgIGNvbnN0IGRldHVuZUNlbnRzID0gKDEgLSBjbGFyaXR5KSAqIC0xOCAqIChpZHggJSAyID09PSAwID8gMSA6IC0wLjYpO1xuXG4gICAgLy8gMS4gU29mdCBoYXJtb25pYyBiZWxsIC8gcGx1Y2tlZCBwdWxzZVxuICAgIGNvbnN0IG9zYyA9IGN0eC5jcmVhdGVPc2NpbGxhdG9yKCk7XG4gICAgY29uc3QgZmlsdGVyID0gY3R4LmNyZWF0ZUJpcXVhZEZpbHRlcigpO1xuICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuXG4gICAgb3NjLnR5cGUgPSBjbGFyaXR5ID4gMC41NSA/ICdzaW5lJyA6ICd0cmlhbmdsZSc7XG4gICAgb3NjLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZShiYXNlRnJlcSwgbm93KTtcbiAgICBvc2MuZGV0dW5lLnNldFZhbHVlQXRUaW1lKGRldHVuZUNlbnRzLCBub3cpO1xuXG4gICAgZmlsdGVyLnR5cGUgPSAnbG93cGFzcyc7XG4gICAgZmlsdGVyLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZSgzNDAgKyBjbGFyaXR5ICogMTY1MCwgbm93KTtcbiAgICBmaWx0ZXIuUS5zZXRWYWx1ZUF0VGltZSgxLjIsIG5vdyk7XG5cbiAgICBjb25zdCBhbXAgPSAwLjA5ICsgY2xhcml0eSAqIDAuMDU7XG4gICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lKDAuMDAwMSwgbm93KTtcbiAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoYW1wLCBub3cgKyAwLjA0ICsgKDEgLSBjbGFyaXR5KSAqIDAuMDgpO1xuICAgIGdhaW4uZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAwMSwgbm93ICsgMC44NSArICgxIC0gY2xhcml0eSkgKiAwLjQ1KTtcblxuICAgIG9zYy5jb25uZWN0KGZpbHRlcik7XG4gICAgZmlsdGVyLmNvbm5lY3QoZ2Fpbik7XG4gICAgZ2Fpbi5jb25uZWN0KGJnbUdhaW4pO1xuXG4gICAgb3NjLnN0YXJ0KG5vdyk7XG4gICAgb3NjLnN0b3Aobm93ICsgMS40KTtcblxuICAgIC8vIDIuIFdhcm0gc3ViLXBhZCBjaG9yZCBvbiBldmVyeSA0dGggc3RlcFxuICAgIGlmIChpZHggJSA0ID09PSAwKSB7XG4gICAgICBjb25zdCBwYWRGcmVxID0gaWR4ID09PSAwID8gKGNsYXJpdHkgPCAwLjQyID8gMTEwIDogMTMwLjgxKSA6IChjbGFyaXR5IDwgMC40MiA/IDk4IDogMTQ2LjgzKTtcbiAgICAgIGNvbnN0IHBhZE9zYyA9IGN0eC5jcmVhdGVPc2NpbGxhdG9yKCk7XG4gICAgICBjb25zdCBwYWRGaWx0ZXIgPSBjdHguY3JlYXRlQmlxdWFkRmlsdGVyKCk7XG4gICAgICBjb25zdCBwYWRHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcblxuICAgICAgcGFkT3NjLnR5cGUgPSAnc2luZSc7XG4gICAgICBwYWRPc2MuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKHBhZEZyZXEsIG5vdyk7XG4gICAgICBwYWRPc2MuZGV0dW5lLnNldFZhbHVlQXRUaW1lKGRldHVuZUNlbnRzICogMC41LCBub3cpO1xuXG4gICAgICBwYWRGaWx0ZXIudHlwZSA9ICdsb3dwYXNzJztcbiAgICAgIHBhZEZpbHRlci5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoMjQwICsgY2xhcml0eSAqIDM4MCwgbm93KTtcblxuICAgICAgcGFkR2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lKDAuMDAwMSwgbm93KTtcbiAgICAgIHBhZEdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLjExLCBub3cgKyAwLjM1KTtcbiAgICAgIHBhZEdhaW4uZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAwMSwgbm93ICsgMi40KTtcblxuICAgICAgcGFkT3NjLmNvbm5lY3QocGFkRmlsdGVyKTtcbiAgICAgIHBhZEZpbHRlci5jb25uZWN0KHBhZEdhaW4pO1xuICAgICAgcGFkR2Fpbi5jb25uZWN0KGJnbUdhaW4pO1xuXG4gICAgICBwYWRPc2Muc3RhcnQobm93KTtcbiAgICAgIHBhZE9zYy5zdG9wKG5vdyArIDIuNSk7XG4gICAgfVxuICB9XG5cbiAgLyoqIENyaXNwIGhvcm9sb2dpY2FsIHdvb2Rlbi9nbGFzcyB0aWNrIHdoZW4gZHJhZ2dpbmcgb3Igc3RlcHBpbmcgYSBkaWFsIHRva2VuICovXG4gIHBsYXlEaWFsVGljayhwaXRjaEJvb3N0ID0gMCk6IHZvaWQge1xuICAgIGNvbnN0IGN0eCA9IHRoaXMubWFuYWdlci5jb250ZXh0O1xuICAgIGNvbnN0IHNmeEdhaW4gPSB0aGlzLm1hbmFnZXIuc2Z4R2FpbjtcbiAgICBpZiAoIWN0eCB8fCAhc2Z4R2FpbiB8fCBjdHguc3RhdGUgIT09ICdydW5uaW5nJyB8fCB0aGlzLm1hbmFnZXIuaXNNdXRlZCgpKSByZXR1cm47XG5cbiAgICBjb25zdCBub3cgPSBjdHguY3VycmVudFRpbWU7XG4gICAgaWYgKG5vdyAtIHRoaXMubGFzdFRpY2tUaW1lIDwgMC4wNDUpIHJldHVybjtcbiAgICB0aGlzLmxhc3RUaWNrVGltZSA9IG5vdztcblxuICAgIGNvbnN0IG9zYyA9IGN0eC5jcmVhdGVPc2NpbGxhdG9yKCk7XG4gICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgb3NjLnR5cGUgPSAndHJpYW5nbGUnO1xuICAgIGNvbnN0IGYgPSA2ODAgKyBwaXRjaEJvb3N0ICogMTgwO1xuICAgIG9zYy5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoZiwgbm93KTtcbiAgICBvc2MuZnJlcXVlbmN5LmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoZiAqIDAuNTUsIG5vdyArIDAuMDMyKTtcblxuICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZSgwLjAwMSwgbm93KTtcbiAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMC4xOCwgbm93ICsgMC4wMDQpO1xuICAgIGdhaW4uZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAwMSwgbm93ICsgMC4wMzgpO1xuXG4gICAgb3NjLmNvbm5lY3QoZ2Fpbik7XG4gICAgZ2Fpbi5jb25uZWN0KHNmeEdhaW4pO1xuICAgIG9zYy5zdGFydChub3cpO1xuICAgIG9zYy5zdG9wKG5vdyArIDAuMDQyKTtcbiAgfVxuXG4gIC8qKiBUb2dnbGUgY2xpY2sgZm9yIGVuYWJsaW5nL2Rpc2FibGluZyBjYWZmZWluZSBvciBuaWdodCBwaG9uZSAqL1xuICBwbGF5VG9nZ2xlKGFjdGl2ZTogYm9vbGVhbik6IHZvaWQge1xuICAgIGNvbnN0IGN0eCA9IHRoaXMubWFuYWdlci5jb250ZXh0O1xuICAgIGNvbnN0IHNmeEdhaW4gPSB0aGlzLm1hbmFnZXIuc2Z4R2FpbjtcbiAgICBpZiAoIWN0eCB8fCAhc2Z4R2FpbiB8fCBjdHguc3RhdGUgIT09ICdydW5uaW5nJyB8fCB0aGlzLm1hbmFnZXIuaXNNdXRlZCgpKSByZXR1cm47XG5cbiAgICBjb25zdCBub3cgPSBjdHguY3VycmVudFRpbWU7XG4gICAgY29uc3Qgb3NjID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICBvc2MudHlwZSA9ICdzaW5lJztcbiAgICBvc2MuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKGFjdGl2ZSA/IDQ0MCA6IDUyMCwgbm93KTtcbiAgICBvc2MuZnJlcXVlbmN5LmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoYWN0aXZlID8gNjYwIDogMzQwLCBub3cgKyAwLjA5KTtcblxuICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZSgwLjAwMSwgbm93KTtcbiAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMC4yLCBub3cgKyAwLjAxKTtcbiAgICBnYWluLmdhaW4uZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgwLjAwMDEsIG5vdyArIDAuMTEpO1xuXG4gICAgb3NjLmNvbm5lY3QoZ2Fpbik7XG4gICAgZ2Fpbi5jb25uZWN0KHNmeEdhaW4pO1xuICAgIG9zYy5zdGFydChub3cpO1xuICAgIG9zYy5zdG9wKG5vdyArIDAuMTIpO1xuICB9XG5cbiAgLyoqIEx1bWlub3VzIHNoaW1tZXJpbmcgcGhvdG9uIGNoaW1lIHdoZW4gbW9ybmluZyBibHVlLXNreSBsaWdodCBoaXRzIHRoZSByZXRpbmEgKi9cbiAgcGxheVBob3RvbkNoaW1lKCk6IHZvaWQge1xuICAgIGNvbnN0IGN0eCA9IHRoaXMubWFuYWdlci5jb250ZXh0O1xuICAgIGNvbnN0IHNmeEdhaW4gPSB0aGlzLm1hbmFnZXIuc2Z4R2FpbjtcbiAgICBpZiAoIWN0eCB8fCAhc2Z4R2FpbiB8fCBjdHguc3RhdGUgIT09ICdydW5uaW5nJyB8fCB0aGlzLm1hbmFnZXIuaXNNdXRlZCgpKSByZXR1cm47XG5cbiAgICBjb25zdCBub3cgPSBjdHguY3VycmVudFRpbWU7XG4gICAgY29uc3QgZnJlcXMgPSBbNTg3LjMzLCA4ODAuMCwgMTE3NC42Nl07XG4gICAgZnJlcXMuZm9yRWFjaCgoZiwgaSkgPT4ge1xuICAgICAgY29uc3Qgb3NjID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgb3NjLnR5cGUgPSAnc2luZSc7XG4gICAgICBjb25zdCB0ID0gbm93ICsgaSAqIDAuMDU1O1xuICAgICAgb3NjLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZShmLCB0KTtcblxuICAgICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lKDAuMDAwMSwgdCk7XG4gICAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMC4xNiAtIGkgKiAwLjAzLCB0ICsgMC4wMik7XG4gICAgICBnYWluLmdhaW4uZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgwLjAwMDEsIHQgKyAwLjcyKTtcblxuICAgICAgb3NjLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3Qoc2Z4R2Fpbik7XG4gICAgICBvc2Muc3RhcnQodCk7XG4gICAgICBvc2Muc3RvcCh0ICsgMC43Nik7XG4gICAgfSk7XG4gIH1cblxuICAvKiogU2hhcnAgZWxlY3RyaWMtYmx1ZSBpbnRlcmZlcmVuY2UgcHVsc2Ugd2hlbiBtaWRuaWdodCBwaG9uZSB0cmlja3MgdGhlIHJldGluYSAqL1xuICBwbGF5UGhvbmVHbGFyZVdhcm5pbmcoKTogdm9pZCB7XG4gICAgY29uc3QgY3R4ID0gdGhpcy5tYW5hZ2VyLmNvbnRleHQ7XG4gICAgY29uc3Qgc2Z4R2FpbiA9IHRoaXMubWFuYWdlci5zZnhHYWluO1xuICAgIGlmICghY3R4IHx8ICFzZnhHYWluIHx8IGN0eC5zdGF0ZSAhPT0gJ3J1bm5pbmcnIHx8IHRoaXMubWFuYWdlci5pc011dGVkKCkpIHJldHVybjtcblxuICAgIGNvbnN0IG5vdyA9IGN0eC5jdXJyZW50VGltZTtcbiAgICBjb25zdCBvc2MgPSBjdHguY3JlYXRlT3NjaWxsYXRvcigpO1xuICAgIGNvbnN0IGZpbHRlciA9IGN0eC5jcmVhdGVCaXF1YWRGaWx0ZXIoKTtcbiAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcblxuICAgIG9zYy50eXBlID0gJ3Nhd3Rvb3RoJztcbiAgICBvc2MuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKDMxMCwgbm93KTtcbiAgICBvc2MuZnJlcXVlbmN5LmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDIyMCwgbm93ICsgMC4yNCk7XG5cbiAgICBmaWx0ZXIudHlwZSA9ICdiYW5kcGFzcyc7XG4gICAgZmlsdGVyLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZSg5MjAsIG5vdyk7XG4gICAgZmlsdGVyLlEuc2V0VmFsdWVBdFRpbWUoMy4yLCBub3cpO1xuXG4gICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lKDAuMDAxLCBub3cpO1xuICAgIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLjE2LCBub3cgKyAwLjAyKTtcbiAgICBnYWluLmdhaW4uZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgwLjAwMDEsIG5vdyArIDAuMjgpO1xuXG4gICAgb3NjLmNvbm5lY3QoZmlsdGVyKTtcbiAgICBmaWx0ZXIuY29ubmVjdChnYWluKTtcbiAgICBnYWluLmNvbm5lY3Qoc2Z4R2Fpbik7XG4gICAgb3NjLnN0YXJ0KG5vdyk7XG4gICAgb3NjLnN0b3Aobm93ICsgMC4zKTtcbiAgfVxuXG4gIC8qKiBXYXJtIHJlc29sdmluZyBjaG9yZCB3aGVuIGEgZGF5IGZpbmlzaGVzIG9yIGEgc2NlbmFyaW8gaXMgd29uICovXG4gIHBsYXlEYXlDb21wbGV0ZShnb29kOiBib29sZWFuKTogdm9pZCB7XG4gICAgY29uc3QgY3R4ID0gdGhpcy5tYW5hZ2VyLmNvbnRleHQ7XG4gICAgY29uc3Qgc2Z4R2FpbiA9IHRoaXMubWFuYWdlci5zZnhHYWluO1xuICAgIGlmICghY3R4IHx8ICFzZnhHYWluIHx8IGN0eC5zdGF0ZSAhPT0gJ3J1bm5pbmcnIHx8IHRoaXMubWFuYWdlci5pc011dGVkKCkpIHJldHVybjtcblxuICAgIGNvbnN0IG5vdyA9IGN0eC5jdXJyZW50VGltZTtcbiAgICBjb25zdCBjaG9yZCA9IGdvb2QgPyBbMzkyLjAsIDQ5My44OCwgNTg3LjMzLCA3ODMuOTldIDogWzMyOS42MywgMzExLjEzLCAyNjEuNjNdO1xuICAgIGNob3JkLmZvckVhY2goKGYsIGkpID0+IHtcbiAgICAgIGNvbnN0IG9zYyA9IGN0eC5jcmVhdGVPc2NpbGxhdG9yKCk7XG4gICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIG9zYy50eXBlID0gJ3RyaWFuZ2xlJztcbiAgICAgIGNvbnN0IHQgPSBub3cgKyBpICogMC4wNjU7XG4gICAgICBvc2MuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKGYsIHQpO1xuXG4gICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWUoMC4wMDAxLCB0KTtcbiAgICAgIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLjE0LCB0ICsgMC4wMyk7XG4gICAgICBnYWluLmdhaW4uZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgwLjAwMDEsIHQgKyAwLjg1KTtcblxuICAgICAgb3NjLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3Qoc2Z4R2Fpbik7XG4gICAgICBvc2Muc3RhcnQodCk7XG4gICAgICBvc2Muc3RvcCh0ICsgMC45KTtcbiAgICB9KTtcbiAgfVxuXG4gIGRpc3Bvc2UoKTogdm9pZCB7XG4gICAgdGhpcy5ydW5uaW5nID0gZmFsc2U7XG4gICAgaWYgKHRoaXMucHVsc2VUaW1lciAhPT0gbnVsbCkge1xuICAgICAgd2luZG93LmNsZWFyVGltZW91dCh0aGlzLnB1bHNlVGltZXIpO1xuICAgICAgdGhpcy5wdWxzZVRpbWVyID0gbnVsbDtcbiAgICB9XG4gICAgdGhpcy5tYW5hZ2VyLmRpc3Bvc2UoKTtcbiAgfVxufVxuIiwgImltcG9ydCB0eXBlIHsgRGFpbHlTY2hlZHVsZSwgRGF5TWV0cmljcywgSG91cmx5U2FtcGxlLCBTY2VuYXJpb0NvbmZpZyB9IGZyb20gJy4uL3R5cGVzJztcblxuZXhwb3J0IGNvbnN0IENBRkZFSU5FX0hBTEZfTElGRV9IT1VSUyA9IDUuNTtcbmV4cG9ydCBjb25zdCBNRUxBVE9OSU5fT0ZGU0VUX0ZST01fTU9STklOR19MSUdIVCA9IDE0LjA7XG5cbi8qKiBXcmFwIGFueSBob3VyIHZhbHVlIGNsZWFubHkgaW50byBbMCwgMjQpICovXG5leHBvcnQgZnVuY3Rpb24gd3JhcEhvdXIoaDogbnVtYmVyKTogbnVtYmVyIHtcbiAgY29uc3QgbSA9IGggJSAyNDtcbiAgcmV0dXJuIG0gPCAwID8gbSArIDI0IDogbTtcbn1cblxuLyoqIFNob3J0ZXN0IHNpZ25lZCBkaXN0YW5jZSBpbiBob3VycyBmcm9tIGBmcm9tYCB0byBgdG9gIGluIFstMTIsIDEyXSAqL1xuZXhwb3J0IGZ1bmN0aW9uIHNpZ25lZEhvdXJEaWZmKHRvOiBudW1iZXIsIGZyb206IG51bWJlcik6IG51bWJlciB7XG4gIGxldCBkID0gd3JhcEhvdXIodG8pIC0gd3JhcEhvdXIoZnJvbSk7XG4gIGlmIChkID4gMTIpIGQgLT0gMjQ7XG4gIGlmIChkIDwgLTEyKSBkICs9IDI0O1xuICByZXR1cm4gZDtcbn1cblxuLyoqIEZvcndhcmQgZWxhcHNlZCBob3VycyBmcm9tIGBzdGFydGAgdG8gYGN1cnJlbnRgIGluIFswLCAyNCkgKi9cbmV4cG9ydCBmdW5jdGlvbiBmb3J3YXJkSG91cnMoY3VycmVudDogbnVtYmVyLCBzdGFydDogbnVtYmVyKTogbnVtYmVyIHtcbiAgcmV0dXJuIHdyYXBIb3VyKGN1cnJlbnQgLSBzdGFydCk7XG59XG5cbi8qKiBTbmFwIGhvdXIgdG8gMTUtbWludXRlIGluY3JlbWVudHMgKi9cbmV4cG9ydCBmdW5jdGlvbiBzbmFwUXVhcnRlckhvdXIoaDogbnVtYmVyKTogbnVtYmVyIHtcbiAgcmV0dXJuIHdyYXBIb3VyKE1hdGgucm91bmQoaCAqIDQpIC8gNCk7XG59XG5cbi8qKiBGb3JtYXQgZGVjaW1hbCBob3VyIGFzIDI0aCBISDpNTSBzdHJpbmcgKi9cbmV4cG9ydCBmdW5jdGlvbiBmb3JtYXRIb3VyMjQoaDogbnVtYmVyKTogc3RyaW5nIHtcbiAgY29uc3Qgd3JhcHBlZCA9IHdyYXBIb3VyKGgpO1xuICBjb25zdCB0b3RhbE1pbnMgPSBNYXRoLnJvdW5kKHdyYXBwZWQgKiA2MCkgJSAoMjQgKiA2MCk7XG4gIGNvbnN0IGhoID0gTWF0aC5mbG9vcih0b3RhbE1pbnMgLyA2MCk7XG4gIGNvbnN0IG1tID0gdG90YWxNaW5zICUgNjA7XG4gIHJldHVybiBgJHtTdHJpbmcoaGgpLnBhZFN0YXJ0KDIsICcwJyl9OiR7U3RyaW5nKG1tKS5wYWRTdGFydCgyLCAnMCcpfWA7XG59XG5cbi8qKiBGb3JtYXQgc2lnbmVkIHBoYXNlIG9mZnNldCAoZS5nLiBcIisyLjVoXCIsIFwiLTEuMGhcIiwgXCJBbGlnbmVkXCIpICovXG5leHBvcnQgZnVuY3Rpb24gZm9ybWF0UGhhc2VPZmZzZXQob2Zmc2V0OiBudW1iZXIpOiBzdHJpbmcge1xuICBpZiAoTWF0aC5hYnMob2Zmc2V0KSA8IDAuMTUpIHJldHVybiAnQWxpZ25lZCc7XG4gIGNvbnN0IHNpZ24gPSBvZmZzZXQgPiAwID8gJysnIDogJ1x1MjIxMic7XG4gIHJldHVybiBgJHtzaWdufSR7TWF0aC5hYnMob2Zmc2V0KS50b0ZpeGVkKDEpfWhgO1xufVxuXG5mdW5jdGlvbiBjbGFtcCh2OiBudW1iZXIsIG1pbjogbnVtYmVyLCBtYXg6IG51bWJlcik6IG51bWJlciB7XG4gIHJldHVybiBNYXRoLm1heChtaW4sIE1hdGgubWluKG1heCwgdikpO1xufVxuXG5mdW5jdGlvbiBnYXVzc2lhbihkaXN0OiBudW1iZXIsIHNpZ21hOiBudW1iZXIpOiBudW1iZXIge1xuICByZXR1cm4gTWF0aC5leHAoLTAuNSAqIChkaXN0IC8gc2lnbWEpICogKGRpc3QgLyBzaWdtYSkpO1xufVxuXG4vKipcbiAqIEV2YWx1YXRlIGEgZnVsbCAyNC1ob3VyIGNocm9ub2Jpb2xvZ3kgY3ljbGUgZGV0ZXJtaW5pc3RpY2FsbHkuXG4gKiBVc2VkIGJvdGggZm9yIHJlYWwtdGltZSBsaXZlIHByZXZpZXcgYXMgdG9rZW5zIGFyZSBkcmFnZ2VkIGFuZCBmb3IgY29tbWl0dGluZyBhIHNpbXVsYXRlZCBkYXkuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBldmFsdWF0ZURheShcbiAgc2NlbmFyaW86IFNjZW5hcmlvQ29uZmlnLFxuICBzY2hlZHVsZTogRGFpbHlTY2hlZHVsZSxcbiAgY3VycmVudFBoYXNlT2Zmc2V0OiBudW1iZXIsXG4gIGN1cnJlbnRTb2NpYWxKZXRMYWc6IG51bWJlcixcbiAgcHJldmlvdXNMaWdodEhvdXI6IG51bWJlciB8IG51bGwsXG4pOiBEYXlNZXRyaWNzIHtcbiAgLy8gU29jaWFsIGpldCBsYWcgZGFtcGVucyBob3cgZWZmZWN0aXZlbHkgdGhlIFNDTiByZXNwb25kcyB0byB6ZWl0Z2ViZXJzIChsaWdodC9tZWFscykuXG4gIGNvbnN0IHNjaGVkdWxlRWZmZWN0aXZlbmVzcyA9IGNsYW1wKDEuMCAtIGN1cnJlbnRTb2NpYWxKZXRMYWcgKiAwLjAwNDIsIDAuNTYsIDEuMCk7XG5cbiAgLy8gVGFyZ2V0IGlkZWFsIG1vcm5pbmcgbGlnaHQgaXMgcm91Z2hseSBzdW5yaXNlICsgMC41aCAod2hlbiBibHVlLXNreSBwaG90b25zIGhpdCBpcFJHQ3MgY2xlYW5seSkuXG4gIGNvbnN0IGlkZWFsTW9ybmluZ0xpZ2h0ID0gd3JhcEhvdXIoc2NlbmFyaW8uc3VucmlzZUhvdXIgKyAwLjUpO1xuXG4gIC8vIERldGVybWluZSBob3cgd2VsbCB0aGUgc2NoZWR1bGVkIG1vcm5pbmcgbGlnaHQgYWxpZ25zIHdpdGggdGhlIGV4dGVybmFsIGRheWxpZ2h0IGFyY1xuICAvLyBhbmQgaG93IGl0IHNoaWZ0cyB0aGUgaW50ZXJuYWwgU0NOIGNsb2NrIHZpYSBhIHBoeXNpb2xvZ2ljYWwgUGhhc2UgUmVzcG9uc2UgQ3VydmUgKFBSQykuXG4gIC8vIEludGVybmFsIGJpb2xvZ2ljYWwgZGF3biBpcyByb3VnaGx5IGlkZWFsTW9ybmluZ0xpZ2h0ICsgY3VycmVudFBoYXNlT2Zmc2V0LlxuICBjb25zdCBiaW9sb2dpY2FsRGF3biA9IHdyYXBIb3VyKGlkZWFsTW9ybmluZ0xpZ2h0ICsgY3VycmVudFBoYXNlT2Zmc2V0KTtcbiAgY29uc3QgbGlnaHRSZWxhdGl2ZVRvQmlvRGF3biA9IHNpZ25lZEhvdXJEaWZmKHNjaGVkdWxlLmxpZ2h0SG91ciwgYmlvbG9naWNhbERhd24pO1xuICBjb25zdCBsaWdodFJlbGF0aXZlVG9Tb2xhckRhd24gPSBzaWduZWRIb3VyRGlmZihzY2hlZHVsZS5saWdodEhvdXIsIGlkZWFsTW9ybmluZ0xpZ2h0KTtcblxuICAvLyBMaWdodCBkdXJpbmcgZGF5dGltZSBzb2xhciBhcmMgKHN1bnJpc2UuLnN1bnNldCkgaXMgc3Ryb25nIGJsdWUtc2t5IGRheWxpZ2h0LlxuICBjb25zdCBpc0RheWxpZ2h0RXhwb3N1cmUgPVxuICAgIHNjaGVkdWxlLmxpZ2h0SG91ciA+PSBzY2VuYXJpby5zdW5yaXNlSG91ciAtIDAuNSAmJlxuICAgIHNjaGVkdWxlLmxpZ2h0SG91ciA8PSBzY2VuYXJpby5zdW5zZXRIb3VyIC0gMC41O1xuICBjb25zdCBkYXlsaWdodFN0cmVuZ3RoID0gaXNEYXlsaWdodEV4cG9zdXJlID8gMS4wIDogMC4zNTtcblxuICAvLyBQaGFzZSBzaGlmdCBmcm9tIG1vcm5pbmcgbGlnaHQ6XG4gIC8vIFB1bGxpbmcgbGlnaHQgZWFybGllciB0aGFuIGJpb2xvZ2ljYWxEYXduIGFkdmFuY2VzIGEgZGVsYXllZCBjbG9jayAobmVnYXRpdmUgZGVsdGEpLFxuICAvLyB3aGlsZSBwbGFjaW5nIGxpZ2h0IGxhdGVyIHRoYW4gYmlvbG9naWNhbERhd24gZGVsYXlzIGFuIGFkdmFuY2VkIGNsb2NrIChwb3NpdGl2ZSBkZWx0YSkuXG4gIC8vIE1heGltdW0gaGVhbHRoeSBwaHlzaW9sb2dpY2FsIHBoYXNlIHNoaWZ0IHBlciBkYXkgaXMgfjEuOWggKGRhbXBlbmVkIGJ5IHNvY2lhbCBqZXQgbGFnKS5cbiAgbGV0IGxpZ2h0U2hpZnQgPSAwO1xuICBpZiAoTWF0aC5hYnMoY3VycmVudFBoYXNlT2Zmc2V0KSA+IDAuMDUpIHtcbiAgICBjb25zdCBwdWxsVG93YXJkU29sYXIgPSBjbGFtcChsaWdodFJlbGF0aXZlVG9CaW9EYXduICogMC42NSwgLTIuMCwgMi4wKTtcbiAgICBjb25zdCBzb2xhckFuY2hvckVycm9yID0gY2xhbXAobGlnaHRSZWxhdGl2ZVRvU29sYXJEYXduICogMC4yNSwgLTEuMiwgMS4yKTtcbiAgICBsaWdodFNoaWZ0ID0gKHB1bGxUb3dhcmRTb2xhciArIHNvbGFyQW5jaG9yRXJyb3IgKiAwLjM1KSAqIGRheWxpZ2h0U3RyZW5ndGggKiBzY2hlZHVsZUVmZmVjdGl2ZW5lc3M7XG4gIH0gZWxzZSB7XG4gICAgLy8gQWxyZWFkeSBhbGlnbmVkOiBwbGFjaW5nIGxpZ2h0IGZhciBmcm9tIHNvbGFyIGRhd24gd2lsbCBkcmlmdCB0aGUgY2xvY2sgYXdheS5cbiAgICBsaWdodFNoaWZ0ID0gY2xhbXAobGlnaHRSZWxhdGl2ZVRvU29sYXJEYXduICogMC40NSwgLTEuNiwgMS42KSAqIGRheWxpZ2h0U3RyZW5ndGggKiBzY2hlZHVsZUVmZmVjdGl2ZW5lc3M7XG4gIH1cblxuICAvLyBNaWRuaWdodCBwaG9uZSBzY3JlZW4gaGF6YXJkOiBibHVlIGxpZ2h0ICg0NjAtNDgwbm0pIGF0IG5pZ2h0IHN1cHByZXNzZXMgbWVsYXRvbmluXG4gIC8vIGFuZCBzZW5kcyBhIHN0cm9uZyBwaGFzZS1kZWxheSBzaWduYWwgdG8gdGhlIFNDTiFcbiAgbGV0IHBob25lTWVsYXRvbmluRGVsYXkgPSAwO1xuICBsZXQgcGhvbmVQaGFzZURlbGF5ID0gMDtcbiAgbGV0IHBob25lSW5OaWdodFdpbmRvdyA9IGZhbHNlO1xuICBpZiAoc2NoZWR1bGUucGhvbmVFbmFibGVkKSB7XG4gICAgLy8gQ2hlY2sgaWYgcGhvbmUgdGltZSBpcyBpbiB0aGUgc2Vuc2l0aXZlIGV2ZW5pbmcvbmlnaHQgd2luZG93ICgyMDozMCB0byAwNDowMClcbiAgICBjb25zdCBkaXN0RnJvbU1pZG5pZ2h0ID0gTWF0aC5hYnMoc2lnbmVkSG91ckRpZmYoc2NoZWR1bGUucGhvbmVIb3VyLCAwLjApKTtcbiAgICBwaG9uZUluTmlnaHRXaW5kb3cgPSBkaXN0RnJvbU1pZG5pZ2h0IDw9IDQuMDtcbiAgICBpZiAocGhvbmVJbk5pZ2h0V2luZG93KSB7XG4gICAgICBjb25zdCBzZXZlcml0eSA9IGNsYW1wKDEuMCAtIGRpc3RGcm9tTWlkbmlnaHQgLyA0LjUsIDAuMzUsIDEuMCk7XG4gICAgICBwaG9uZU1lbGF0b25pbkRlbGF5ID0gMS40ICsgc2V2ZXJpdHkgKiAxLjQ7IC8vICsxLjRoIHRvICsyLjhoIGRlbGF5XG4gICAgICBwaG9uZVBoYXNlRGVsYXkgPSAoMC43NSArIHNldmVyaXR5ICogMC44NSkgKiAoMS4wICsgY3VycmVudFNvY2lhbEpldExhZyAqIDAuMDA0KTtcbiAgICB9IGVsc2Uge1xuICAgICAgLy8gRGF5dGltZSBwaG9uZSBkb2Vzbid0IHRyaWNrIHRoZSBtaWRuaWdodCBjbG9jayBuZWFybHkgYXMgbXVjaFxuICAgICAgcGhvbmVNZWxhdG9uaW5EZWxheSA9IDAuMTU7XG4gICAgICBwaG9uZVBoYXNlRGVsYXkgPSAwLjA1O1xuICAgIH1cbiAgfVxuXG4gIC8vIE1lYWwgdGltaW5nIGFuY2hvcnMgcGVyaXBoZXJhbCBtZXRhYm9saWMgY2xvY2tzLlxuICAvLyBPcHRpbWFsIGxhc3QgbWVhbCBpcyAzLTUgaG91cnMgYmVmb3JlIHRhcmdldCBzbGVlcCBvbnNldCAofjE3OjMwLTE5OjMwKS5cbiAgY29uc3QgaWRlYWxNZWFsSG91ciA9IHdyYXBIb3VyKHNjZW5hcmlvLnRhcmdldFNsZWVwU3RhcnQgLSAzLjUpO1xuICBjb25zdCBtZWFsUmVsYXRpdmVUb0lkZWFsID0gc2lnbmVkSG91ckRpZmYoc2NoZWR1bGUubWVhbEhvdXIsIGlkZWFsTWVhbEhvdXIpO1xuICBjb25zdCBsYXRlTWVhbEhvdXJzID0gTWF0aC5tYXgoMCwgc2lnbmVkSG91ckRpZmYoc2NoZWR1bGUubWVhbEhvdXIsIHdyYXBIb3VyKHNjZW5hcmlvLnRhcmdldFNsZWVwU3RhcnQgLSAyLjUpKSk7XG4gIGNvbnN0IG1lYWxQaGFzZURyaWZ0ID0gbGF0ZU1lYWxIb3VycyA+IDAgPyBjbGFtcChsYXRlTWVhbEhvdXJzICogMC4xNiwgMCwgMC43NSkgOiAwO1xuXG4gIC8vIE5ldCBwaGFzZSBzaGlmdCBmb3IgdGhlIGRheVxuICBsZXQgdG90YWxTaGlmdCA9IGxpZ2h0U2hpZnQgKyBwaG9uZVBoYXNlRGVsYXkgKyBtZWFsUGhhc2VEcmlmdDtcbiAgLy8gQ2xhbXAgc2luZ2xlLWRheSBwaHlzaW9sb2dpY2FsIHNoaWZ0IHRvIFstMi4xLCArMi40XVxuICB0b3RhbFNoaWZ0ID0gY2xhbXAodG90YWxTaGlmdCwgLTIuMSwgMi40KTtcblxuICAvLyBQcmV2ZW50IG92ZXJzaG9vdGluZyB6ZXJvIGNsZWFubHkgd2hlbiB0aGUgcGxheWVyIGhpdHMgdGhlIHN3ZWV0IHNwb3RcbiAgbGV0IG5leHRQaGFzZU9mZnNldCA9IGN1cnJlbnRQaGFzZU9mZnNldCArIHRvdGFsU2hpZnQ7XG4gIGlmIChcbiAgICBNYXRoLmFicyhsaWdodFJlbGF0aXZlVG9Tb2xhckRhd24pIDw9IDAuNzUgJiZcbiAgICAhcGhvbmVJbk5pZ2h0V2luZG93ICYmXG4gICAgbGF0ZU1lYWxIb3VycyA8PSAwLjUgJiZcbiAgICBNYXRoLnNpZ24oY3VycmVudFBoYXNlT2Zmc2V0KSAhPT0gMCAmJlxuICAgIE1hdGguc2lnbihuZXh0UGhhc2VPZmZzZXQpICE9PSBNYXRoLnNpZ24oY3VycmVudFBoYXNlT2Zmc2V0KVxuICApIHtcbiAgICBuZXh0UGhhc2VPZmZzZXQgPSAwO1xuICAgIHRvdGFsU2hpZnQgPSAtY3VycmVudFBoYXNlT2Zmc2V0O1xuICB9XG4gIG5leHRQaGFzZU9mZnNldCA9IGNsYW1wKG5leHRQaGFzZU9mZnNldCwgLTgsIDgpO1xuXG4gIC8vIEVmZmVjdGl2ZSBwaGFzZSB1c2VkIGZvciB0b2RheSdzIGJpb2xvZ2ljYWwgY3VydmVzIChtaWRwb2ludCBiZXR3ZWVuIHN0YXJ0IGFuZCBhZnRlciBtb3JuaW5nIHJlc2V0KVxuICBjb25zdCBlZmZlY3RpdmVQaGFzZSA9IGN1cnJlbnRQaGFzZU9mZnNldCArIHRvdGFsU2hpZnQgKiAwLjU1O1xuXG4gIC8vIENvcnRpc29sIHBlYWtzIH4xLjc1aCBhZnRlciBiaW9sb2dpY2FsIG1vcm5pbmcgcmVzZXRcbiAgY29uc3QgZWZmZWN0aXZlV2FrZUFuY2hvciA9IHdyYXBIb3VyKFxuICAgIHNjaGVkdWxlLmxpZ2h0SG91ciAqIDAuNTUgKyB3cmFwSG91cihpZGVhbE1vcm5pbmdMaWdodCArIGVmZmVjdGl2ZVBoYXNlKSAqIDAuNDUsXG4gICk7XG4gIGNvbnN0IGNvcnRpc29sUGVha0hvdXIgPSB3cmFwSG91cihlZmZlY3RpdmVXYWtlQW5jaG9yICsgMS43NSk7XG5cbiAgLy8gTWVsYXRvbmluIG9uc2V0IG9jY3VycyB+MTQgaG91cnMgYWZ0ZXIgbW9ybmluZyBibHVlLXNreSBsaWdodCByZXNldCxcbiAgLy8gaW5mbHVlbmNlZCBieSBpbnRlcm5hbCBwaGFzZSBhbmQgZGVsYXllZCBieSBtaWRuaWdodCBwaG9uZSBnbGFyZS5cbiAgY29uc3QgYmFzZU1lbGF0b25pbk9uc2V0ID0gd3JhcEhvdXIoXG4gICAgc2NoZWR1bGUubGlnaHRIb3VyICsgTUVMQVRPTklOX09GRlNFVF9GUk9NX01PUk5JTkdfTElHSFQgKyBlZmZlY3RpdmVQaGFzZSAqIDAuMzUgKyBwaG9uZU1lbGF0b25pbkRlbGF5LFxuICApO1xuXG4gIC8vIENhZmZlaW5lIGNvbmNlbnRyYXRpb24gYXQgbWVsYXRvbmluIG9uc2V0IHVzaW5nIGV4YWN0IDUuNS1ob3VyIGhhbGYtbGlmZVxuICBsZXQgY2FmZmVpbmVBdE1lbGF0b25pbiA9IDA7XG4gIGlmIChzY2hlZHVsZS5jYWZmZWluZUVuYWJsZWQpIHtcbiAgICBjb25zdCBkdCA9IGZvcndhcmRIb3VycyhiYXNlTWVsYXRvbmluT25zZXQsIHNjaGVkdWxlLmNhZmZlaW5lSG91cik7XG4gICAgLy8gSWYgY2FmZmVpbmUgd2FzIHRha2VuIHdpdGhpbiAxOCBob3VycyBiZWZvcmUgbWVsYXRvbmluIG9uc2V0XG4gICAgaWYgKGR0ID49IDAgJiYgZHQgPD0gMTgpIHtcbiAgICAgIGNhZmZlaW5lQXRNZWxhdG9uaW4gPSBNYXRoLnBvdygwLjUsIGR0IC8gQ0FGRkVJTkVfSEFMRl9MSUZFX0hPVVJTKTtcbiAgICB9XG4gIH1cbiAgY29uc3QgY2FmZmVpbmVBdE1lbGF0b25pblBjdCA9IE1hdGgucm91bmQoY2FmZmVpbmVBdE1lbGF0b25pbiAqIDEwMCk7XG5cbiAgLy8gQnVpbGQgOTYgaG91cmx5IHNhbXBsZXMgKGV2ZXJ5IDE1IG1pbnV0ZXMpIGZvciBjcmlzcCB2ZWN0b3IgcG9sYXIgY3VydmVzXG4gIGNvbnN0IHNhbXBsZXM6IEhvdXJseVNhbXBsZVtdID0gW107XG4gIGNvbnN0IHNhbXBsZUNvdW50ID0gOTY7XG4gIGNvbnN0IHRhcmdldE1pZFBlYWsgPSB3cmFwSG91cigoc2NlbmFyaW8udGFyZ2V0UGVha1N0YXJ0ICsgc2NlbmFyaW8udGFyZ2V0UGVha0VuZCkgLyAyKTtcblxuICBmb3IgKGxldCBpID0gMDsgaSA8IHNhbXBsZUNvdW50OyBpKyspIHtcbiAgICBjb25zdCBob3VyID0gKGkgLyBzYW1wbGVDb3VudCkgKiAyNDtcblxuICAgIC8vIENvcnRpc29sOiByaXNlcyBzaGFycGx5IGFyb3VuZCBtb3JuaW5nIHJlc2V0LCBwZWFrcyB+MS43NWggYWZ0ZXIsIHRhcGVycyB0aHJvdWdoIGFmdGVybm9vblxuICAgIGNvbnN0IGRDb3J0ID0gc2lnbmVkSG91ckRpZmYoaG91ciwgY29ydGlzb2xQZWFrSG91cik7XG4gICAgY29uc3QgY29ydFNpZ21hID0gZENvcnQgPj0gMCA/IDQuMiA6IDIuMTtcbiAgICBjb25zdCBjb3J0aXNvbCA9IGNsYW1wKFxuICAgICAgMC4xMiArIDAuODggKiBnYXVzc2lhbihkQ29ydCwgY29ydFNpZ21hKSAqICgxIC0gY3VycmVudFNvY2lhbEpldExhZyAqIDAuMDAyMiksXG4gICAgICAwLjA2LFxuICAgICAgMS4wLFxuICAgICk7XG5cbiAgICAvLyBNZWxhdG9uaW46IHJpc2VzIGNsZWFubHkgYXQgYmFzZU1lbGF0b25pbk9uc2V0LCBwZWFrcyB+NC41aCBpbnRvIHNsZWVwLCBkcm9wcyBhdCBkYXduXG4gICAgY29uc3QgbWVsUGVhayA9IHdyYXBIb3VyKGJhc2VNZWxhdG9uaW5PbnNldCArIDQuMjUpO1xuICAgIGNvbnN0IGRNZWwgPSBzaWduZWRIb3VyRGlmZihob3VyLCBtZWxQZWFrKTtcbiAgICBjb25zdCBtZWxBbXBsaXR1ZGUgPSBjbGFtcChcbiAgICAgIDEuMCAtIChwaG9uZUluTmlnaHRXaW5kb3cgPyAwLjM0IDogMCkgLSBNYXRoLm1heCgwLCBjYWZmZWluZUF0TWVsYXRvbmluIC0gMC4xNSkgKiAwLjM1LFxuICAgICAgMC4zMixcbiAgICAgIDEuMCxcbiAgICApO1xuICAgIGxldCBtZWxhdG9uaW4gPSBnYXVzc2lhbihkTWVsLCAzLjEpICogbWVsQW1wbGl0dWRlO1xuICAgIC8vIFN1cHByZXNzIG1lbGF0b25pbiBkaXJlY3RseSBhcm91bmQgbWlkbmlnaHQgcGhvbmUgYmxhc3RcbiAgICBpZiAocGhvbmVJbk5pZ2h0V2luZG93KSB7XG4gICAgICBjb25zdCBkUGhvbmUgPSBNYXRoLmFicyhzaWduZWRIb3VyRGlmZihob3VyLCBzY2hlZHVsZS5waG9uZUhvdXIpKTtcbiAgICAgIGlmIChkUGhvbmUgPCAyLjIpIHtcbiAgICAgICAgbWVsYXRvbmluICo9IGNsYW1wKDAuMjggKyAoZFBob25lIC8gMi4yKSAqIDAuNzIsIDAuMjUsIDEuMCk7XG4gICAgICB9XG4gICAgfVxuICAgIG1lbGF0b25pbiA9IGNsYW1wKG1lbGF0b25pbiwgMC4wMiwgMS4wKTtcblxuICAgIC8vIENhZmZlaW5lIGhhbGYtbGlmZSBjdXJ2ZVxuICAgIGxldCBjYWZmZWluZSA9IDA7XG4gICAgaWYgKHNjaGVkdWxlLmNhZmZlaW5lRW5hYmxlZCkge1xuICAgICAgY29uc3QgZHRDYWYgPSBmb3J3YXJkSG91cnMoaG91ciwgc2NoZWR1bGUuY2FmZmVpbmVIb3VyKTtcbiAgICAgIGlmIChkdENhZiA8IDE4KSB7XG4gICAgICAgIC8vIFNtb290aCAyMC1taW4gYWJzb3JwdGlvbiByYW1wIHRoZW4gZXhwb25lbnRpYWwgNS41aCBoYWxmLWxpZmUgZGVjYXlcbiAgICAgICAgY29uc3QgcmFtcCA9IGNsYW1wKGR0Q2FmIC8gMC4zNSwgMCwgMSk7XG4gICAgICAgIGNhZmZlaW5lID0gcmFtcCAqIE1hdGgucG93KDAuNSwgZHRDYWYgLyBDQUZGRUlORV9IQUxGX0xJRkVfSE9VUlMpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIEFkZW5vc2luZSBzbGVlcCBwcmVzc3VyZTogYnVpbGRzIHN0ZWFkaWx5IGZyb20gd2FrZSBhbmNob3IgYWNyb3NzIDE2aCB3YWtpbmcgZGF5LCBjbGVhcnMgZHVyaW5nIHNsZWVwXG4gICAgY29uc3Qgc2luY2VXYWtlID0gZm9yd2FyZEhvdXJzKGhvdXIsIGVmZmVjdGl2ZVdha2VBbmNob3IpO1xuICAgIGxldCBhZGVub3NpbmUgPSAwO1xuICAgIGlmIChzaW5jZVdha2UgPD0gMTYuNSkge1xuICAgICAgYWRlbm9zaW5lID0gY2xhbXAoMC4xMiArIChzaW5jZVdha2UgLyAxNi41KSAqIDAuODIsIDAuMSwgMC45Nik7XG4gICAgfSBlbHNlIHtcbiAgICAgIGNvbnN0IHNsZWVwUHJvZ3Jlc3MgPSAoc2luY2VXYWtlIC0gMTYuNSkgLyA3LjU7XG4gICAgICBhZGVub3NpbmUgPSBjbGFtcCgwLjk0ICogKDEgLSBzbGVlcFByb2dyZXNzICogMC44NiksIDAuMTIsIDAuOTQpO1xuICAgIH1cblxuICAgIC8vIENvZ25pdGl2ZSByZWFkaW5lc3M6IGhpZ2ggY29ydGlzb2wgKyBsb3cgbWVsYXRvbmluICsgbWFuYWdlYWJsZSBhZGVub3NpbmUgKyBtb2Rlc3QgbW9ybmluZyBjYWZmZWluZSBib29zdFxuICAgIGNvbnN0IGNhZkJvb3N0ID0gY2FmZmVpbmUgKiAwLjE4ICogKDEgLSBtZWxhdG9uaW4pO1xuICAgIGNvbnN0IGdyb2dneVBlbmFsdHkgPSBjdXJyZW50U29jaWFsSmV0TGFnICogMC4wMDI1O1xuICAgIGNvbnN0IGNvZ25pdGl2ZSA9IGNsYW1wKFxuICAgICAgY29ydGlzb2wgKiAwLjcyICsgKDEgLSBtZWxhdG9uaW4pICogMC4yNSArIGNhZkJvb3N0IC0gYWRlbm9zaW5lICogMC4yMiAtIGdyb2dneVBlbmFsdHksXG4gICAgICAwLjA1LFxuICAgICAgMS4wLFxuICAgICk7XG5cbiAgICBzYW1wbGVzLnB1c2goeyBob3VyLCBjb3J0aXNvbCwgbWVsYXRvbmluLCBhZGVub3NpbmUsIGNhZmZlaW5lLCBjb2duaXRpdmUgfSk7XG4gIH1cblxuICAvLyBDb21wdXRlIEFsaWdubWVudCAlIChob3cgY2xvc2VseSBTQ04gcGhhc2UgJiBtZWxhdG9uaW4gaG9yaXpvbiBtYXRjaCBsb2NhbCBzb2xhciBhcmMpXG4gIGNvbnN0IHBoYXNlRXJyb3IgPSBNYXRoLmFicyhuZXh0UGhhc2VPZmZzZXQpO1xuICBjb25zdCBtZWxUYXJnZXRFcnJvciA9IE1hdGguYWJzKHNpZ25lZEhvdXJEaWZmKGJhc2VNZWxhdG9uaW5PbnNldCwgd3JhcEhvdXIoc2NlbmFyaW8udGFyZ2V0U2xlZXBTdGFydCAtIDEuMCkpKTtcbiAgY29uc3QgYWxpZ25tZW50UmF3ID0gMTAwIC0gcGhhc2VFcnJvciAqIDE0LjUgLSBtZWxUYXJnZXRFcnJvciAqIDUuMiAtIChpc0RheWxpZ2h0RXhwb3N1cmUgPyAwIDogMTIpO1xuICBjb25zdCBhbGlnbm1lbnRQY3QgPSBNYXRoLnJvdW5kKGNsYW1wKGFsaWdubWVudFJhdywgOCwgMTAwKSk7XG5cbiAgLy8gQ29tcHV0ZSBQZWFrIENvZ25pdGl2ZSBQZXJmb3JtYW5jZSAlIGR1cmluZyBzY2VuYXJpbydzIHRhcmdldFBlYWtTdGFydC4udGFyZ2V0UGVha0VuZFxuICBsZXQgcGVha1N1bSA9IDA7XG4gIGxldCBwZWFrQ291bnQgPSAwO1xuICBmb3IgKGNvbnN0IHMgb2Ygc2FtcGxlcykge1xuICAgIGNvbnN0IGluVGFyZ2V0ID1cbiAgICAgIHMuaG91ciA+PSBzY2VuYXJpby50YXJnZXRQZWFrU3RhcnQgJiYgcy5ob3VyIDw9IHNjZW5hcmlvLnRhcmdldFBlYWtFbmQ7XG4gICAgaWYgKGluVGFyZ2V0KSB7XG4gICAgICBwZWFrU3VtICs9IHMuY29nbml0aXZlO1xuICAgICAgcGVha0NvdW50Kys7XG4gICAgfVxuICB9XG4gIGNvbnN0IGF2Z1RhcmdldENvZyA9IHBlYWtDb3VudCA+IDAgPyBwZWFrU3VtIC8gcGVha0NvdW50IDogMC41O1xuICBjb25zdCBwZWFrQ2xvY2tNYXRjaCA9IDEgLSBjbGFtcChNYXRoLmFicyhzaWduZWRIb3VyRGlmZihjb3J0aXNvbFBlYWtIb3VyLCB0YXJnZXRNaWRQZWFrKSkgLyA3LCAwLCAxKTtcbiAgY29uc3QgY29nbml0aXZlUmF3ID1cbiAgICBhdmdUYXJnZXRDb2cgKiA3MiArXG4gICAgcGVha0Nsb2NrTWF0Y2ggKiAzNiAtXG4gICAgY3VycmVudFNvY2lhbEpldExhZyAqIDAuMjIgLVxuICAgIChwaG9uZUluTmlnaHRXaW5kb3cgPyA4IDogMCk7XG4gIGNvbnN0IGNvZ25pdGl2ZVBjdCA9IE1hdGgucm91bmQoY2xhbXAoY29nbml0aXZlUmF3LCAxMCwgMTAwKSk7XG5cbiAgLy8gQ29tcHV0ZSBTbGVlcCBRdWFsaXR5ICVcbiAgY29uc3QgY2FmZmVpbmVTbGVlcFBlbmFsdHkgPSBNYXRoLm1heCgwLCBjYWZmZWluZUF0TWVsYXRvbmluIC0gMC4xNCkgKiA1ODtcbiAgY29uc3QgbGF0ZU1lYWxQZW5hbHR5ID0gbGF0ZU1lYWxIb3VycyAqIDcuNTtcbiAgY29uc3QgcGhvbmVTbGVlcFBlbmFsdHkgPSBwaG9uZUluTmlnaHRXaW5kb3cgPyAyNCArIHBob25lTWVsYXRvbmluRGVsYXkgKiA0IDogMDtcbiAgY29uc3QgaG9yaXpvbkRyaWZ0UGVuYWx0eSA9IE1hdGgubWF4KDAsIG1lbFRhcmdldEVycm9yIC0gMC43NSkgKiA4LjU7XG4gIGNvbnN0IHNsZWVwUmF3ID1cbiAgICAxMDAgLSBjYWZmZWluZVNsZWVwUGVuYWx0eSAtIGxhdGVNZWFsUGVuYWx0eSAtIHBob25lU2xlZXBQZW5hbHR5IC0gaG9yaXpvbkRyaWZ0UGVuYWx0eSAtIGN1cnJlbnRTb2NpYWxKZXRMYWcgKiAwLjE0O1xuICBjb25zdCBzbGVlcFF1YWxpdHlQY3QgPSBNYXRoLnJvdW5kKGNsYW1wKHNsZWVwUmF3LCAxMCwgMTAwKSk7XG5cbiAgLy8gU29jaWFsIEpldCBMYWcgZHluYW1pY3M6XG4gIC8vIEJ1aWxkcyB1cCB3aGVuIHNjaGVkdWxlIGlzIGZhciBmcm9tIHNvbGFyIGRheWxpZ2h0IGFyYywganVtcHMgZXJyYXRpY2FsbHkgKD4zLjVoIGp1bXAgZnJvbSBwcmV2aW91cyBkYXkpLFxuICAvLyBvciB3aGVuIG1pZG5pZ2h0IHBob25lIHRyaWNrcyB0aGUgY2xvY2suIFJlY292ZXJzIHNtb290aGx5IHdoZW4gYWxpZ25tZW50ICYgbGlnaHQgZGlzY2lwbGluZSBhcmUgc3Ryb25nIVxuICBsZXQgc2psRGVsdGEgPSAwO1xuICBjb25zdCBzY2hlZHVsZURyaWZ0RnJvbVNvbGFyID0gTWF0aC5hYnMobGlnaHRSZWxhdGl2ZVRvU29sYXJEYXduKTtcbiAgaWYgKHNjaGVkdWxlRHJpZnRGcm9tU29sYXIgPiAyLjIpIHtcbiAgICBzamxEZWx0YSArPSAoc2NoZWR1bGVEcmlmdEZyb21Tb2xhciAtIDIuMCkgKiA0LjI7XG4gIH1cbiAgaWYgKHByZXZpb3VzTGlnaHRIb3VyICE9PSBudWxsKSB7XG4gICAgY29uc3QgZGF5VG9EYXlKdW1wID0gTWF0aC5hYnMoc2lnbmVkSG91ckRpZmYoc2NoZWR1bGUubGlnaHRIb3VyLCBwcmV2aW91c0xpZ2h0SG91cikpO1xuICAgIGlmIChkYXlUb0RheUp1bXAgPiAzLjI1KSB7XG4gICAgICBzamxEZWx0YSArPSAoZGF5VG9EYXlKdW1wIC0gMy4wKSAqIDMuODtcbiAgICB9XG4gIH1cbiAgaWYgKHBob25lSW5OaWdodFdpbmRvdykge1xuICAgIHNqbERlbHRhICs9IDcuNTtcbiAgfVxuICBpZiAobGF0ZU1lYWxIb3VycyA+IDEuNSkge1xuICAgIHNqbERlbHRhICs9IDMuMDtcbiAgfVxuXG4gIC8vIFJlY292ZXJ5IHdoZW4gcHJhY3RpY2luZyBhbGlnbmVkIGhhYml0c1xuICBpZiAoc2NoZWR1bGVEcmlmdEZyb21Tb2xhciA8PSAxLjc1ICYmICFwaG9uZUluTmlnaHRXaW5kb3cpIHtcbiAgICBzamxEZWx0YSAtPSAxMS41O1xuICB9IGVsc2UgaWYgKHNjaGVkdWxlRHJpZnRGcm9tU29sYXIgPD0gMi41ICYmICFwaG9uZUluTmlnaHRXaW5kb3cpIHtcbiAgICBzamxEZWx0YSAtPSA1LjA7XG4gIH1cbiAgaWYgKHNsZWVwUXVhbGl0eVBjdCA+PSA4MCkge1xuICAgIHNqbERlbHRhIC09IDQuNTtcbiAgfVxuXG4gIGNvbnN0IG5leHRTb2NpYWxKZXRMYWcgPSBNYXRoLnJvdW5kKGNsYW1wKGN1cnJlbnRTb2NpYWxKZXRMYWcgKyBzamxEZWx0YSwgMCwgMTAwKSk7XG4gIGNvbnN0IHNvY2lhbEpldExhZ0RlbHRhID0gbmV4dFNvY2lhbEpldExhZyAtIGN1cnJlbnRTb2NpYWxKZXRMYWc7XG5cbiAgY29uc3QgZGF5U2NvcmUgPSBNYXRoLnJvdW5kKFxuICAgIGFsaWdubWVudFBjdCAqIDAuMzggKyBjb2duaXRpdmVQY3QgKiAwLjMyICsgc2xlZXBRdWFsaXR5UGN0ICogMC4zMCxcbiAgKTtcblxuICAvLyBCdWlsZCBjb25jaXNlLCBpbnNpZ2h0ZnVsIGNocm9ub2Jpb2xvZ3kgZmVlZGJhY2sgbm90ZXNcbiAgY29uc3QgaW5zaWdodHM6IHsgdG9uZTogJ2dvb2QnIHwgJ3dhcm4nIHwgJ2JhZCc7IHRleHQ6IHN0cmluZyB9W10gPSBbXTtcblxuICBpZiAoTWF0aC5hYnMobGlnaHRSZWxhdGl2ZVRvU29sYXJEYXduKSA8PSAxLjAgJiYgaXNEYXlsaWdodEV4cG9zdXJlKSB7XG4gICAgaW5zaWdodHMucHVzaCh7XG4gICAgICB0b25lOiAnZ29vZCcsXG4gICAgICB0ZXh0OiBgTW9ybmluZyBwaG90b25zIGF0ICR7Zm9ybWF0SG91cjI0KHNjaGVkdWxlLmxpZ2h0SG91cil9IGNsZWFubHkgcmVzZXQgdGhlIFNDTiBjbG9jay5gLFxuICAgIH0pO1xuICB9IGVsc2UgaWYgKCFpc0RheWxpZ2h0RXhwb3N1cmUpIHtcbiAgICBpbnNpZ2h0cy5wdXNoKHtcbiAgICAgIHRvbmU6ICdiYWQnLFxuICAgICAgdGV4dDogYExpZ2h0IGF0ICR7Zm9ybWF0SG91cjI0KHNjaGVkdWxlLmxpZ2h0SG91cil9IG1pc3NlZCBuYXR1cmFsIGRheWxpZ2h0OyBwbGFjZSBuZWFyIHN1bnJpc2UuYCxcbiAgICB9KTtcbiAgfSBlbHNlIHtcbiAgICBpbnNpZ2h0cy5wdXNoKHtcbiAgICAgIHRvbmU6ICd3YXJuJyxcbiAgICAgIHRleHQ6IGBNb3JuaW5nIGxpZ2h0ICgke2Zvcm1hdEhvdXIyNChzY2hlZHVsZS5saWdodEhvdXIpfSkgaXMgJHtNYXRoLmFicyhsaWdodFJlbGF0aXZlVG9Tb2xhckRhd24pLnRvRml4ZWQoMSl9aCBvZmYgc29sYXIgZGF3bi5gLFxuICAgIH0pO1xuICB9XG5cbiAgaWYgKHBob25lSW5OaWdodFdpbmRvdykge1xuICAgIGluc2lnaHRzLnB1c2goe1xuICAgICAgdG9uZTogJ2JhZCcsXG4gICAgICB0ZXh0OiBgTWlkbmlnaHQgc2NyZWVuIGdsYXJlIGRlbGF5ZWQgbWVsYXRvbmluIGJ5ICske3Bob25lTWVsYXRvbmluRGVsYXkudG9GaXhlZCgxKX1oIGFuZCBibHVudGVkIHNsZWVwLmAsXG4gICAgfSk7XG4gIH1cblxuICBpZiAoc2NoZWR1bGUuY2FmZmVpbmVFbmFibGVkICYmIGNhZmZlaW5lQXRNZWxhdG9uaW5QY3QgPj0gMjIpIHtcbiAgICBpbnNpZ2h0cy5wdXNoKHtcbiAgICAgIHRvbmU6ICd3YXJuJyxcbiAgICAgIHRleHQ6IGAke2NhZmZlaW5lQXRNZWxhdG9uaW5QY3R9JSBjYWZmZWluZSBsaW5nZXJlZCBhdCBtZWxhdG9uaW4gb25zZXQgKCR7Zm9ybWF0SG91cjI0KGJhc2VNZWxhdG9uaW5PbnNldCl9KS4gU2hpZnQgZWFybGllci5gLFxuICAgIH0pO1xuICB9IGVsc2UgaWYgKHNjaGVkdWxlLmNhZmZlaW5lRW5hYmxlZCkge1xuICAgIGluc2lnaHRzLnB1c2goe1xuICAgICAgdG9uZTogJ2dvb2QnLFxuICAgICAgdGV4dDogYENhZmZlaW5lIGhhbGYtbGlmZSBjbGVhcmVkIHRvICR7Y2FmZmVpbmVBdE1lbGF0b25pblBjdH0lIGJlZm9yZSBtZWxhdG9uaW4gaG9yaXpvbi5gLFxuICAgIH0pO1xuICB9XG5cbiAgaWYgKGxhdGVNZWFsSG91cnMgPiAwLjc1KSB7XG4gICAgaW5zaWdodHMucHVzaCh7XG4gICAgICB0b25lOiAnd2FybicsXG4gICAgICB0ZXh0OiBgTGF0ZSBtZWFsIGF0ICR7Zm9ybWF0SG91cjI0KHNjaGVkdWxlLm1lYWxIb3VyKX0gY2F1c2VkIHBlcmlwaGVyYWwgY2xvY2sgZHJpZnQuYCxcbiAgICB9KTtcbiAgfSBlbHNlIGlmIChNYXRoLmFicyhtZWFsUmVsYXRpdmVUb0lkZWFsKSA8PSAxLjc1KSB7XG4gICAgaW5zaWdodHMucHVzaCh7XG4gICAgICB0b25lOiAnZ29vZCcsXG4gICAgICB0ZXh0OiBgRGlubmVyIGF0ICR7Zm9ybWF0SG91cjI0KHNjaGVkdWxlLm1lYWxIb3VyKX0gYW5jaG9yZWQgcGVyaXBoZXJhbCBjbG9ja3MgY2xlYW5seS5gLFxuICAgIH0pO1xuICB9XG5cbiAgaWYgKHNvY2lhbEpldExhZ0RlbHRhID4gMykge1xuICAgIGluc2lnaHRzLnB1c2goe1xuICAgICAgdG9uZTogJ2JhZCcsXG4gICAgICB0ZXh0OiBgU29jaWFsIGpldCBsYWcgcm9zZSAoKyR7c29jaWFsSmV0TGFnRGVsdGF9JSksIGRhbXBlbmluZyBmdXR1cmUgcGhhc2Ugc2hpZnRzLmAsXG4gICAgfSk7XG4gIH0gZWxzZSBpZiAoc29jaWFsSmV0TGFnRGVsdGEgPD0gLTUgJiYgY3VycmVudFNvY2lhbEpldExhZyA+IDUpIHtcbiAgICBpbnNpZ2h0cy5wdXNoKHtcbiAgICAgIHRvbmU6ICdnb29kJyxcbiAgICAgIHRleHQ6IGBDb25zaXN0ZW50IHRpbWluZyByZWR1Y2VkIHNvY2lhbCBqZXQgbGFnICgke3NvY2lhbEpldExhZ0RlbHRhfSUpLmAsXG4gICAgfSk7XG4gIH1cblxuICByZXR1cm4ge1xuICAgIHN0YXJ0UGhhc2VPZmZzZXQ6IGN1cnJlbnRQaGFzZU9mZnNldCxcbiAgICBuZXh0UGhhc2VPZmZzZXQsXG4gICAgcGhhc2VTaGlmdERlbHRhOiB0b3RhbFNoaWZ0LFxuICAgIG1lbGF0b25pbk9uc2V0SG91cjogYmFzZU1lbGF0b25pbk9uc2V0LFxuICAgIGNvcnRpc29sUGVha0hvdXIsXG4gICAgY2FmZmVpbmVBdE1lbGF0b25pblBjdCxcbiAgICBwaG9uZU1lbGF0b25pbkRlbGF5LFxuICAgIGFsaWdubWVudFBjdCxcbiAgICBjb2duaXRpdmVQY3QsXG4gICAgc2xlZXBRdWFsaXR5UGN0LFxuICAgIGRheVNjb3JlLFxuICAgIG5leHRTb2NpYWxKZXRMYWcsXG4gICAgc29jaWFsSmV0TGFnRGVsdGEsXG4gICAgc2NoZWR1bGVFZmZlY3RpdmVuZXNzLFxuICAgIHNhbXBsZXMsXG4gICAgaW5zaWdodHM6IGluc2lnaHRzLnNsaWNlKDAsIDMpLFxuICB9O1xufVxuXG4vKiogRGVzY3JpcHRpdmUgYmlvbG9naWNhbCBwaGFzZSBsYWJlbCBmb3IgYW55IGhvdXIgb2YgdGhlIGRheSAqL1xuZXhwb3J0IGZ1bmN0aW9uIGdldEJpb2xvZ2ljYWxQaGFzZUxhYmVsKHNhbXBsZTogSG91cmx5U2FtcGxlKToge1xuICBsYWJlbDogc3RyaW5nO1xuICBjb2xvcjogc3RyaW5nO1xufSB7XG4gIGlmIChzYW1wbGUubWVsYXRvbmluID49IDAuNTIpIHtcbiAgICByZXR1cm4geyBsYWJlbDogJ01lbGF0b25pbiBIb3Jpem9uJywgY29sb3I6ICcjQTg5QkZGJyB9O1xuICB9XG4gIGlmIChzYW1wbGUuY29ydGlzb2wgPj0gMC42OCAmJiBzYW1wbGUuY29nbml0aXZlID49IDAuNjIpIHtcbiAgICByZXR1cm4geyBsYWJlbDogJ1BlYWsgQ29nbml0aXZlIEZvY3VzJywgY29sb3I6ICcjRkZEMTY2JyB9O1xuICB9XG4gIGlmIChzYW1wbGUuY29ydGlzb2wgPj0gMC41KSB7XG4gICAgcmV0dXJuIHsgbGFiZWw6ICdDb3J0aXNvbCBBd2FrZW5pbmcnLCBjb2xvcjogJyNGRjlGNDMnIH07XG4gIH1cbiAgaWYgKHNhbXBsZS5hZGVub3NpbmUgPj0gMC43MiAmJiBzYW1wbGUubWVsYXRvbmluIDwgMC40KSB7XG4gICAgcmV0dXJuIHsgbGFiZWw6ICdFdmVuaW5nIFdpbmQtRG93bicsIGNvbG9yOiAnI0Y0OEM1RicgfTtcbiAgfVxuICByZXR1cm4geyBsYWJlbDogJ0RheWxpZ2h0IENydWlzZScsIGNvbG9yOiAnIzdERDNGQycgfTtcbn1cbiIsICJpbXBvcnQgdHlwZSB7IERhaWx5U2NoZWR1bGUsIERheU1ldHJpY3MsIFNjZW5hcmlvQ29uZmlnLCBUb2tlbklkIH0gZnJvbSAnLi4vdHlwZXMnO1xuaW1wb3J0IHtcbiAgQ0FGRkVJTkVfSEFMRl9MSUZFX0hPVVJTLFxuICBmb3JtYXRIb3VyMjQsXG4gIGZvcm1hdFBoYXNlT2Zmc2V0LFxuICBmb3J3YXJkSG91cnMsXG4gIGdldEJpb2xvZ2ljYWxQaGFzZUxhYmVsLFxuICBzaWduZWRIb3VyRGlmZixcbiAgd3JhcEhvdXIsXG59IGZyb20gJy4uL3NpbS9jaXJjYWRpYW4nO1xuXG5leHBvcnQgaW50ZXJmYWNlIERpYWxHZW9tZXRyeSB7XG4gIGN4OiBudW1iZXI7XG4gIGN5OiBudW1iZXI7XG4gIG91dGVyUjogbnVtYmVyO1xuICB0b2tlblI6IG51bWJlcjtcbiAgY3VydmVPdXRlclI6IG51bWJlcjtcbiAgY3VydmVJbm5lclI6IG51bWJlcjtcbiAgY29yZVI6IG51bWJlcjtcbn1cblxuZXhwb3J0IGludGVyZmFjZSBQaG90b25QYXJ0aWNsZSB7XG4gIHg6IG51bWJlcjtcbiAgeTogbnVtYmVyO1xuICB0eDogbnVtYmVyO1xuICB0eTogbnVtYmVyO1xuICBwcm9ncmVzczogbnVtYmVyO1xuICBzcGVlZDogbnVtYmVyO1xuICBjb2xvcjogc3RyaW5nO1xuICBzaXplOiBudW1iZXI7XG59XG5cbmV4cG9ydCBpbnRlcmZhY2UgUmlwcGxlUHVsc2Uge1xuICByYWRpdXM6IG51bWJlcjtcbiAgbWF4UmFkaXVzOiBudW1iZXI7XG4gIGFscGhhOiBudW1iZXI7XG4gIGNvbG9yOiBzdHJpbmc7XG59XG5cbmV4cG9ydCBpbnRlcmZhY2UgRGlhbFJlbmRlclN0YXRlIHtcbiAgc2NlbmFyaW86IFNjZW5hcmlvQ29uZmlnO1xuICBzY2hlZHVsZTogRGFpbHlTY2hlZHVsZTtcbiAgbWV0cmljczogRGF5TWV0cmljcztcbiAgcGhhc2VPZmZzZXQ6IG51bWJlcjtcbiAgc29jaWFsSmV0TGFnOiBudW1iZXI7XG4gIHNlbGVjdGVkVG9rZW46IFRva2VuSWQ7XG4gIGRyYWdnaW5nVG9rZW46IFRva2VuSWQgfCBudWxsO1xuICBob3ZlcmVkVG9rZW46IFRva2VuSWQgfCBudWxsO1xuICBzaW11bGF0aW5nOiBib29sZWFuO1xuICBzaW1Ib3VyOiBudW1iZXI7XG4gIHRpbWVTZWM6IG51bWJlcjtcbiAgaXNUaXRsZTogYm9vbGVhbjtcbiAgcGhvdG9uczogUGhvdG9uUGFydGljbGVbXTtcbiAgcmlwcGxlczogUmlwcGxlUHVsc2VbXTtcbn1cblxuLyoqIE1hcCAyNGggZGVjaW1hbCBob3VyIHRvIGNhbnZhcyByYWRpYW5zOiAxMjowMCB0b3AgKC1QSS8yKSwgMTg6MDAgcmlnaHQgKDApLCAwMDowMCBib3R0b20gKFBJLzIpLCAwNjowMCBsZWZ0IChQSSkgKi9cbmV4cG9ydCBmdW5jdGlvbiBob3VyVG9BbmdsZShob3VyOiBudW1iZXIpOiBudW1iZXIge1xuICByZXR1cm4gKCh3cmFwSG91cihob3VyKSAtIDEyKSAvIDI0KSAqIE1hdGguUEkgKiAyIC0gTWF0aC5QSSAvIDI7XG59XG5cbi8qKiBNYXAgY2FudmFzIHJhZGlhbnMgYmFjayB0byAyNGggZGVjaW1hbCBob3VyIGluIFswLCAyNCkgKi9cbmV4cG9ydCBmdW5jdGlvbiBhbmdsZVRvSG91cihhbmdsZTogbnVtYmVyKTogbnVtYmVyIHtcbiAgY29uc3Qgbm9ybSA9IChhbmdsZSArIE1hdGguUEkgLyAyKSAvIChNYXRoLlBJICogMik7XG4gIHJldHVybiB3cmFwSG91cihub3JtICogMjQgKyAxMik7XG59XG5cbi8qKiBTbW9vdGhseSBpbnRlcnBvbGF0ZSBkYXlsaWdodCBza3kgY29sb3IgYXJvdW5kIHRoZSAyNC1ob3VyIHN1bnJpc2UtdG8tc3RhcmxpZ2h0IHJpbmcgKi9cbmZ1bmN0aW9uIGdldERheWxpZ2h0Q29sb3IoaG91cjogbnVtYmVyLCBzdW5yaXNlOiBudW1iZXIsIHN1bnNldDogbnVtYmVyKTogc3RyaW5nIHtcbiAgY29uc3QgaCA9IHdyYXBIb3VyKGhvdXIpO1xuICBjb25zdCBzdG9wczogW251bWJlciwgW251bWJlciwgbnVtYmVyLCBudW1iZXJdXVtdID0gW1xuICAgIFswLjAsIFsxOCwgMjcsIDU4XV0sXG4gICAgW01hdGgubWF4KDAuNSwgc3VucmlzZSAtIDEuNiksIFsyMiwgMzQsIDcyXV0sXG4gICAgW3N1bnJpc2UgLSAwLjUsIFsxNTYsIDc2LCA5OF1dLFxuICAgIFtzdW5yaXNlICsgMC4yLCBbMjQ2LCAxNDIsIDg2XV0sXG4gICAgW3N1bnJpc2UgKyAxLjMsIFsyNTIsIDE4OCwgMTE0XV0sXG4gICAgW3N1bnJpc2UgKyAyLjYsIFs5MiwgMTk4LCAyNDVdXSxcbiAgICBbMTIuMCwgWzExOCwgMjE4LCAyNTVdXSxcbiAgICBbc3Vuc2V0IC0gMi4zLCBbODYsIDE4NiwgMjQwXV0sXG4gICAgW3N1bnNldCAtIDAuOSwgWzI0NiwgMTU4LCA5Ml1dLFxuICAgIFtzdW5zZXQgKyAwLjEsIFsyMjYsIDEwMiwgNzhdXSxcbiAgICBbc3Vuc2V0ICsgMS4yLCBbMTA0LCA1OCwgMTA0XV0sXG4gICAgW01hdGgubWluKDIzLjUsIHN1bnNldCArIDIuNSksIFsyMiwgMzMsIDcwXV0sXG4gICAgWzI0LjAsIFsxOCwgMjcsIDU4XV0sXG4gIF07XG5cbiAgZm9yIChsZXQgaSA9IDA7IGkgPCBzdG9wcy5sZW5ndGggLSAxOyBpKyspIHtcbiAgICBjb25zdCBbaDAsIGMwXSA9IHN0b3BzW2ldO1xuICAgIGNvbnN0IFtoMSwgYzFdID0gc3RvcHNbaSArIDFdO1xuICAgIGlmIChoID49IGgwICYmIGggPD0gaDEpIHtcbiAgICAgIGNvbnN0IHQgPSBoMSA+IGgwID8gKGggLSBoMCkgLyAoaDEgLSBoMCkgOiAwO1xuICAgICAgcmV0dXJuIGxlcnBSZ2IoYzAsIGMxLCB0KTtcbiAgICB9XG4gIH1cbiAgcmV0dXJuICdyZ2IoMTgsMjcsNTgpJztcbn1cblxuZnVuY3Rpb24gbGVycFJnYihhOiBbbnVtYmVyLCBudW1iZXIsIG51bWJlcl0sIGI6IFtudW1iZXIsIG51bWJlciwgbnVtYmVyXSwgdDogbnVtYmVyKTogc3RyaW5nIHtcbiAgY29uc3QgayA9IE1hdGgubWF4KDAsIE1hdGgubWluKDEsIHQpKTtcbiAgY29uc3QgciA9IE1hdGgucm91bmQoYVswXSArIChiWzBdIC0gYVswXSkgKiBrKTtcbiAgY29uc3QgZyA9IE1hdGgucm91bmQoYVsxXSArIChiWzFdIC0gYVsxXSkgKiBrKTtcbiAgY29uc3QgYmwgPSBNYXRoLnJvdW5kKGFbMl0gKyAoYlsyXSAtIGFbMl0pICogayk7XG4gIHJldHVybiBgcmdiKCR7cn0sJHtnfSwke2JsfSlgO1xufVxuXG5jb25zdCBUT0tFTl9NRVRBOiBSZWNvcmQ8XG4gIFRva2VuSWQsXG4gIHsgbGFiZWw6IHN0cmluZzsgc2hvcnRMYWJlbDogc3RyaW5nOyBjb2xvcjogc3RyaW5nOyBnbG93OiBzdHJpbmcgfVxuPiA9IHtcbiAgbGlnaHQ6IHtcbiAgICBsYWJlbDogJ01vcm5pbmcgTGlnaHQnLFxuICAgIHNob3J0TGFiZWw6ICdTVU4nLFxuICAgIGNvbG9yOiAnI0ZGRDE2NicsXG4gICAgZ2xvdzogJ3JnYmEoMjU1LCAyMDksIDEwMiwgMC41NSknLFxuICB9LFxuICBtZWFsOiB7XG4gICAgbGFiZWw6ICdMYXN0IE1lYWwnLFxuICAgIHNob3J0TGFiZWw6ICdNRUFMJyxcbiAgICBjb2xvcjogJyNGQjkyM0MnLFxuICAgIGdsb3c6ICdyZ2JhKDI1MSwgMTQ2LCA2MCwgMC41KScsXG4gIH0sXG4gIGNhZmZlaW5lOiB7XG4gICAgbGFiZWw6ICdDYWZmZWluZScsXG4gICAgc2hvcnRMYWJlbDogJ0NBRicsXG4gICAgY29sb3I6ICcjMzREMzk5JyxcbiAgICBnbG93OiAncmdiYSg1MiwgMjExLCAxNTMsIDAuNSknLFxuICB9LFxuICBwaG9uZToge1xuICAgIGxhYmVsOiAnTmlnaHQgUGhvbmUnLFxuICAgIHNob3J0TGFiZWw6ICdQSE9ORScsXG4gICAgY29sb3I6ICcjMzhCREY4JyxcbiAgICBnbG93OiAncmdiYSg1NiwgMTg5LCAyNDgsIDAuNiknLFxuICB9LFxufTtcblxuaW50ZXJmYWNlIFN0YXJQb2ludCB7XG4gIHg6IG51bWJlcjtcbiAgeTogbnVtYmVyO1xuICByOiBudW1iZXI7XG4gIHBoYXNlOiBudW1iZXI7XG59XG5cbmV4cG9ydCBjbGFzcyBEaWFsUmVuZGVyZXIge1xuICBwcml2YXRlIHN0YXJzOiBTdGFyUG9pbnRbXSA9IFtdO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIC8vIERldGVybWluaXN0aWMgZGVjb3JhdGl2ZSBzdGFyZmllbGRcbiAgICBsZXQgc2VlZCA9IDQyMTk7XG4gICAgY29uc3QgcmFuZCA9ICgpID0+IHtcbiAgICAgIHNlZWQgPSAoc2VlZCAqIDE2ODA3KSAlIDIxNDc0ODM2NDc7XG4gICAgICByZXR1cm4gKHNlZWQgLSAxKSAvIDIxNDc0ODM2NDY7XG4gICAgfTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDg1OyBpKyspIHtcbiAgICAgIHRoaXMuc3RhcnMucHVzaCh7XG4gICAgICAgIHg6IHJhbmQoKSxcbiAgICAgICAgeTogcmFuZCgpLFxuICAgICAgICByOiAwLjcgKyByYW5kKCkgKiAxLjQsXG4gICAgICAgIHBoYXNlOiByYW5kKCkgKiBNYXRoLlBJICogMixcbiAgICAgIH0pO1xuICAgIH1cbiAgfVxuXG4gIGNvbXB1dGVHZW9tZXRyeSh3aWR0aDogbnVtYmVyLCBoZWlnaHQ6IG51bWJlciwgZGlhbENlbnRlclg6IG51bWJlciwgZGlhbENlbnRlclk6IG51bWJlciwgbWF4UmFkaXVzOiBudW1iZXIpOiBEaWFsR2VvbWV0cnkge1xuICAgIGNvbnN0IG91dGVyUiA9IE1hdGgubWF4KDg4LCBNYXRoLm1pbihtYXhSYWRpdXMsIE1hdGgubWluKHdpZHRoLCBoZWlnaHQpICogMC40NSkpO1xuICAgIHJldHVybiB7XG4gICAgICBjeDogZGlhbENlbnRlclgsXG4gICAgICBjeTogZGlhbENlbnRlclksXG4gICAgICBvdXRlclIsXG4gICAgICB0b2tlblI6IG91dGVyUiAqIDAuOTA1LFxuICAgICAgY3VydmVPdXRlclI6IG91dGVyUiAqIDAuNzgsXG4gICAgICBjdXJ2ZUlubmVyUjogb3V0ZXJSICogMC4zNixcbiAgICAgIGNvcmVSOiBvdXRlclIgKiAwLjMxLFxuICAgIH07XG4gIH1cblxuICBnZXRUb2tlblBvc2l0aW9uKGdlbzogRGlhbEdlb21ldHJ5LCBob3VyOiBudW1iZXIpOiB7IHg6IG51bWJlcjsgeTogbnVtYmVyIH0ge1xuICAgIGNvbnN0IGEgPSBob3VyVG9BbmdsZShob3VyKTtcbiAgICByZXR1cm4ge1xuICAgICAgeDogZ2VvLmN4ICsgTWF0aC5jb3MoYSkgKiBnZW8udG9rZW5SLFxuICAgICAgeTogZ2VvLmN5ICsgTWF0aC5zaW4oYSkgKiBnZW8udG9rZW5SLFxuICAgIH07XG4gIH1cblxuICBoaXRUZXN0VG9rZW4oXG4gICAgZ2VvOiBEaWFsR2VvbWV0cnksXG4gICAgc2NoZWR1bGU6IERhaWx5U2NoZWR1bGUsXG4gICAgcHg6IG51bWJlcixcbiAgICBweTogbnVtYmVyLFxuICAgIGhpdFJhZGl1cyA9IDMyLFxuICApOiBUb2tlbklkIHwgbnVsbCB7XG4gICAgY29uc3Qgb3JkZXI6IFRva2VuSWRbXSA9IFsnbGlnaHQnLCAnY2FmZmVpbmUnLCAnbWVhbCcsICdwaG9uZSddO1xuICAgIGxldCBiZXN0OiBUb2tlbklkIHwgbnVsbCA9IG51bGw7XG4gICAgbGV0IGJlc3REaXN0ID0gaGl0UmFkaXVzO1xuICAgIGZvciAoY29uc3QgaWQgb2Ygb3JkZXIpIHtcbiAgICAgIGNvbnN0IGhvdXIgPSB0aGlzLmdldEhvdXJGb3JUb2tlbihzY2hlZHVsZSwgaWQpO1xuICAgICAgY29uc3QgcG9zID0gdGhpcy5nZXRUb2tlblBvc2l0aW9uKGdlbywgaG91cik7XG4gICAgICBjb25zdCBkID0gTWF0aC5oeXBvdChweCAtIHBvcy54LCBweSAtIHBvcy55KTtcbiAgICAgIGlmIChkIDwgYmVzdERpc3QpIHtcbiAgICAgICAgYmVzdERpc3QgPSBkO1xuICAgICAgICBiZXN0ID0gaWQ7XG4gICAgICB9XG4gICAgfVxuICAgIHJldHVybiBiZXN0O1xuICB9XG5cbiAgZ2V0SG91ckZvclRva2VuKHNjaGVkdWxlOiBEYWlseVNjaGVkdWxlLCBpZDogVG9rZW5JZCk6IG51bWJlciB7XG4gICAgc3dpdGNoIChpZCkge1xuICAgICAgY2FzZSAnbGlnaHQnOlxuICAgICAgICByZXR1cm4gc2NoZWR1bGUubGlnaHRIb3VyO1xuICAgICAgY2FzZSAnbWVhbCc6XG4gICAgICAgIHJldHVybiBzY2hlZHVsZS5tZWFsSG91cjtcbiAgICAgIGNhc2UgJ2NhZmZlaW5lJzpcbiAgICAgICAgcmV0dXJuIHNjaGVkdWxlLmNhZmZlaW5lSG91cjtcbiAgICAgIGNhc2UgJ3Bob25lJzpcbiAgICAgICAgcmV0dXJuIHNjaGVkdWxlLnBob25lSG91cjtcbiAgICB9XG4gIH1cblxuICByZW5kZXIoXG4gICAgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsXG4gICAgd2lkdGg6IG51bWJlcixcbiAgICBoZWlnaHQ6IG51bWJlcixcbiAgICBnZW86IERpYWxHZW9tZXRyeSxcbiAgICBzdGF0ZTogRGlhbFJlbmRlclN0YXRlLFxuICApOiB2b2lkIHtcbiAgICBjb25zdCB7IGN4LCBjeSwgb3V0ZXJSIH0gPSBnZW87XG5cbiAgICAvLyAxLiBBdG1vc3BoZXJpYyBzdW5yaXNlLXRvLXN0YXJsaWdodCBiYWNrZ3JvdW5kXG4gICAgdGhpcy5kcmF3QmFja2Ryb3AoY3R4LCB3aWR0aCwgaGVpZ2h0LCBnZW8sIHN0YXRlKTtcblxuICAgIC8vIDIuIE91dGVyIGFtYmllbnQgZ2xvdyAmIGRpYWwgZGlzY1xuICAgIGN0eC5zYXZlKCk7XG4gICAgY29uc3QgZGlhbEJnID0gY3R4LmNyZWF0ZVJhZGlhbEdyYWRpZW50KGN4LCBjeSwgZ2VvLmNvcmVSICogMC41LCBjeCwgY3ksIG91dGVyUiAqIDEuMTUpO1xuICAgIGRpYWxCZy5hZGRDb2xvclN0b3AoMCwgJ3JnYmEoMjAsIDMwLCA2MiwgMC45NCknKTtcbiAgICBkaWFsQmcuYWRkQ29sb3JTdG9wKDAuNjgsICdyZ2JhKDEzLCAyMCwgNDIsIDAuOTIpJyk7XG4gICAgZGlhbEJnLmFkZENvbG9yU3RvcCgxLCAncmdiYSg5LCAxNCwgMzAsIDAuMCknKTtcbiAgICBjdHguZmlsbFN0eWxlID0gZGlhbEJnO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHguYXJjKGN4LCBjeSwgb3V0ZXJSICogMS4xNSwgMCwgTWF0aC5QSSAqIDIpO1xuICAgIGN0eC5maWxsKCk7XG4gICAgY3R4LnJlc3RvcmUoKTtcblxuICAgIC8vIDMuIEV4dGVybmFsIERheWxpZ2h0IEFyYyBSaW5nICgyNGggc3VucmlzZS10by1zdGFybGlnaHQgZ3JhZGllbnQpXG4gICAgdGhpcy5kcmF3RGF5bGlnaHRSaW5nKGN0eCwgZ2VvLCBzdGF0ZS5zY2VuYXJpbyk7XG5cbiAgICAvLyA0LiBUYXJnZXQgQ29nbml0aXZlIFBlYWsgJiBTbGVlcCBXaW5kb3cgYnJhY2tldHNcbiAgICB0aGlzLmRyYXdUYXJnZXRBcmNzKGN0eCwgZ2VvLCBzdGF0ZS5zY2VuYXJpbyk7XG5cbiAgICAvLyA1LiBTdWJ0bGUgSG9yaXpvbiBMaW5lIHNlcGFyYXRpbmcgRGF5IFNreSAodG9wKSBmcm9tIFN0YXJsaWdodCBOaWdodCAoYm90dG9tKVxuICAgIHRoaXMuZHJhd0hvcml6b25MaW5lKGN0eCwgZ2VvLCBzdGF0ZS5zY2VuYXJpbyk7XG5cbiAgICAvLyA2LiBCaW9sb2dpY2FsIFBvbGFyIEN1cnZlcyAoQ29ydGlzb2wsIE1lbGF0b25pbiwgQWRlbm9zaW5lLCBDYWZmZWluZSBIYWxmLUxpZmUpXG4gICAgdGhpcy5kcmF3QmlvbG9naWNhbEN1cnZlcyhjdHgsIGdlbywgc3RhdGUpO1xuXG4gICAgLy8gNy4gMTQtSG91ciBNZWxhdG9uaW4gSG9yaXpvbiBjb25uZWN0b3IgY2hvcmQgZnJvbSBNb3JuaW5nIExpZ2h0IC0+IE1lbGF0b25pbiBPbnNldFxuICAgIHRoaXMuZHJhd01lbGF0b25pbkhvcml6b25DaG9yZChjdHgsIGdlbywgc3RhdGUpO1xuXG4gICAgLy8gOC4gMjQtSG91ciBUaWNrIE1hcmtzICYgTnVtZXJhbHNcbiAgICB0aGlzLmRyYXdDbG9ja1RpY2tzQW5kTGFiZWxzKGN0eCwgZ2VvKTtcblxuICAgIC8vIDkuIEFjdGl2ZSBQaG90b24gUGFydGljbGVzICYgU0NOIFJpcHBsZSBQdWxzZXNcbiAgICB0aGlzLmRyYXdQaG90b25zQW5kUmlwcGxlcyhjdHgsIGdlbywgc3RhdGUpO1xuXG4gICAgLy8gMTAuIExpdmUgU2ltdWxhdGlvbiAvIFNjcnViIENlbGVzdGlhbCBDdXJzb3JcbiAgICBpZiAoc3RhdGUuc2ltdWxhdGluZyB8fCBzdGF0ZS5pc1RpdGxlKSB7XG4gICAgICB0aGlzLmRyYXdDZWxlc3RpYWxDdXJzb3IoY3R4LCBnZW8sIHN0YXRlKTtcbiAgICB9XG5cbiAgICAvLyAxMS4gQ2VudHJhbCBTQ04gJiBSZXRpbmFsIENlbGwgTWVkYWxsaW9uXG4gICAgdGhpcy5kcmF3Q2VudHJhbFNDTihjdHgsIGdlbywgc3RhdGUpO1xuXG4gICAgLy8gMTIuIEludGVyYWN0aXZlIFNjaGVkdWxlIFRva2VucyBvbiB0aGUgMjRoIHRyYWNrXG4gICAgdGhpcy5kcmF3VG9rZW5zKGN0eCwgZ2VvLCBzdGF0ZSk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdCYWNrZHJvcChcbiAgICBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCxcbiAgICB3aWR0aDogbnVtYmVyLFxuICAgIGhlaWdodDogbnVtYmVyLFxuICAgIGdlbzogRGlhbEdlb21ldHJ5LFxuICAgIHN0YXRlOiBEaWFsUmVuZGVyU3RhdGUsXG4gICk6IHZvaWQge1xuICAgIC8vIFNoaWZ0IGFtYmllbnQgc2t5IHN1YnRseSBiYXNlZCBvbiBhbGlnbm1lbnQgJiBhY3RpdmUgc2ltSG91clxuICAgIGNvbnN0IGFjdGl2ZUhvdXIgPSBzdGF0ZS5zaW11bGF0aW5nIHx8IHN0YXRlLmlzVGl0bGUgPyBzdGF0ZS5zaW1Ib3VyIDogc3RhdGUuc2NoZWR1bGUubGlnaHRIb3VyO1xuICAgIGNvbnN0IGlzRGF5ID0gYWN0aXZlSG91ciA+PSBzdGF0ZS5zY2VuYXJpby5zdW5yaXNlSG91ciAmJiBhY3RpdmVIb3VyIDw9IHN0YXRlLnNjZW5hcmlvLnN1bnNldEhvdXI7XG5cbiAgICBjb25zdCBiZ0dyYWQgPSBjdHguY3JlYXRlTGluZWFyR3JhZGllbnQoMCwgMCwgMCwgaGVpZ2h0KTtcbiAgICBpZiAoaXNEYXkgJiYgc3RhdGUuc2ltdWxhdGluZykge1xuICAgICAgYmdHcmFkLmFkZENvbG9yU3RvcCgwLCAnIzEwMjEzRScpO1xuICAgICAgYmdHcmFkLmFkZENvbG9yU3RvcCgwLjUsICcjMTMyNDQ1Jyk7XG4gICAgICBiZ0dyYWQuYWRkQ29sb3JTdG9wKDEsICcjMEIxMzI4Jyk7XG4gICAgfSBlbHNlIHtcbiAgICAgIGJnR3JhZC5hZGRDb2xvclN0b3AoMCwgJyMwQzE0MkInKTtcbiAgICAgIGJnR3JhZC5hZGRDb2xvclN0b3AoMC41NSwgJyMxMTFCMzYnKTtcbiAgICAgIGJnR3JhZC5hZGRDb2xvclN0b3AoMSwgJyMwOTBFMUYnKTtcbiAgICB9XG4gICAgY3R4LmZpbGxTdHlsZSA9IGJnR3JhZDtcbiAgICBjdHguZmlsbFJlY3QoMCwgMCwgd2lkdGgsIGhlaWdodCk7XG5cbiAgICAvLyBXYXJtIHN1bnJpc2UgaG9yaXpvbiBnbG93IG9uIGxlZnQsIHNvZnQgc3RhcmxpZ2h0IGluZGlnbyBvbiByaWdodFxuICAgIGNvbnN0IHdhcm1HbG93ID0gY3R4LmNyZWF0ZVJhZGlhbEdyYWRpZW50KFxuICAgICAgZ2VvLmN4IC0gZ2VvLm91dGVyUiAqIDAuNzUsXG4gICAgICBnZW8uY3kgLSBnZW8ub3V0ZXJSICogMC4yNSxcbiAgICAgIDEwLFxuICAgICAgZ2VvLmN4IC0gZ2VvLm91dGVyUiAqIDAuNSxcbiAgICAgIGdlby5jeSxcbiAgICAgIGdlby5vdXRlclIgKiAxLjQ1LFxuICAgICk7XG4gICAgd2FybUdsb3cuYWRkQ29sb3JTdG9wKDAsICdyZ2JhKDI0OCwgMTUyLCA5MiwgMC4xNCknKTtcbiAgICB3YXJtR2xvdy5hZGRDb2xvclN0b3AoMC41LCAncmdiYSgyNDgsIDE1MiwgOTIsIDAuMDQpJyk7XG4gICAgd2FybUdsb3cuYWRkQ29sb3JTdG9wKDEsICdyZ2JhKDI0OCwgMTUyLCA5MiwgMCknKTtcbiAgICBjdHguZmlsbFN0eWxlID0gd2FybUdsb3c7XG4gICAgY3R4LmZpbGxSZWN0KDAsIDAsIHdpZHRoLCBoZWlnaHQpO1xuXG4gICAgY29uc3QgbWVsR2xvdyA9IGN0eC5jcmVhdGVSYWRpYWxHcmFkaWVudChcbiAgICAgIGdlby5jeCArIGdlby5vdXRlclIgKiAwLjY1LFxuICAgICAgZ2VvLmN5ICsgZ2VvLm91dGVyUiAqIDAuNDUsXG4gICAgICAxMCxcbiAgICAgIGdlby5jeCArIGdlby5vdXRlclIgKiAwLjQ1LFxuICAgICAgZ2VvLmN5ICsgZ2VvLm91dGVyUiAqIDAuMyxcbiAgICAgIGdlby5vdXRlclIgKiAxLjMsXG4gICAgKTtcbiAgICBtZWxHbG93LmFkZENvbG9yU3RvcCgwLCAncmdiYSgxMzksIDEyMiwgMjU1LCAwLjEzKScpO1xuICAgIG1lbEdsb3cuYWRkQ29sb3JTdG9wKDEsICdyZ2JhKDEzOSwgMTIyLCAyNTUsIDApJyk7XG4gICAgY3R4LmZpbGxTdHlsZSA9IG1lbEdsb3c7XG4gICAgY3R4LmZpbGxSZWN0KDAsIDAsIHdpZHRoLCBoZWlnaHQpO1xuXG4gICAgLy8gVHdpbmtsaW5nIHZlY3RvciBzdGFyc1xuICAgIGZvciAoY29uc3QgcyBvZiB0aGlzLnN0YXJzKSB7XG4gICAgICBjb25zdCB0d2lua2xlID0gMC4zNSArIDAuNjUgKiAoMC41ICsgMC41ICogTWF0aC5zaW4oc3RhdGUudGltZVNlYyAqIDEuNiArIHMucGhhc2UpKTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBgcmdiYSgyMjYsIDIzNiwgMjU1LCAkeyh0d2lua2xlICogMC40NSkudG9GaXhlZCgzKX0pYDtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMocy54ICogd2lkdGgsIHMueSAqIGhlaWdodCwgcy5yLCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguZmlsbCgpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZHJhd0RheWxpZ2h0UmluZyhcbiAgICBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCxcbiAgICBnZW86IERpYWxHZW9tZXRyeSxcbiAgICBzY2VuYXJpbzogU2NlbmFyaW9Db25maWcsXG4gICk6IHZvaWQge1xuICAgIGNvbnN0IHNlZ21lbnRzID0gOTY7XG4gICAgY29uc3QgcmluZ1RoaWNrbmVzcyA9IE1hdGgubWF4KDEyLCBnZW8ub3V0ZXJSICogMC4wODUpO1xuICAgIGNvbnN0IG1pZFIgPSBnZW8ub3V0ZXJSIC0gcmluZ1RoaWNrbmVzcyAqIDAuNTtcblxuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LmxpbmVDYXAgPSAnYnV0dCc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IHJpbmdUaGlja25lc3M7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBzZWdtZW50czsgaSsrKSB7XG4gICAgICBjb25zdCBoMCA9IChpIC8gc2VnbWVudHMpICogMjQ7XG4gICAgICBjb25zdCBoMSA9ICgoaSArIDEuMTUpIC8gc2VnbWVudHMpICogMjQ7XG4gICAgICBjb25zdCBhMCA9IGhvdXJUb0FuZ2xlKGgwKTtcbiAgICAgIGNvbnN0IGExID0gaG91clRvQW5nbGUoaDEpO1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gZ2V0RGF5bGlnaHRDb2xvcihoMCwgc2NlbmFyaW8uc3VucmlzZUhvdXIsIHNjZW5hcmlvLnN1bnNldEhvdXIpO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYyhnZW8uY3gsIGdlby5jeSwgbWlkUiwgYTAsIGExKTtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICB9XG5cbiAgICAvLyBDcmlzcCBvdXRlciAmIGlubmVyIHJpbSBoaWdobGlnaHRzXG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMjU1LCAyNDQsIDIyNCwgMC4yMiknO1xuICAgIGN0eC5saW5lV2lkdGggPSAxLjU7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5hcmMoZ2VvLmN4LCBnZW8uY3ksIGdlby5vdXRlclIsIDAsIE1hdGguUEkgKiAyKTtcbiAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSgyNTUsIDI1NSwgMjU1LCAwLjE0KSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDE7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5hcmMoZ2VvLmN4LCBnZW8uY3ksIGdlby5vdXRlclIgLSByaW5nVGhpY2tuZXNzLCAwLCBNYXRoLlBJICogMik7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgLy8gU3VidGxlIHRyYWNrIGd1aWRlIGZvciBkcmFnZ2FibGUgdG9rZW5zXG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMjU1LCAyNTUsIDI1NSwgMC4xKSc7XG4gICAgY3R4LnNldExpbmVEYXNoKFs0LCA2XSk7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5hcmMoZ2VvLmN4LCBnZW8uY3ksIGdlby50b2tlblIsIDAsIE1hdGguUEkgKiAyKTtcbiAgICBjdHguc3Ryb2tlKCk7XG4gICAgY3R4LnNldExpbmVEYXNoKFtdKTtcbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3VGFyZ2V0QXJjcyhcbiAgICBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCxcbiAgICBnZW86IERpYWxHZW9tZXRyeSxcbiAgICBzY2VuYXJpbzogU2NlbmFyaW9Db25maWcsXG4gICk6IHZvaWQge1xuICAgIGNvbnN0IHIgPSBnZW8ub3V0ZXJSICsgTWF0aC5tYXgoNywgZ2VvLm91dGVyUiAqIDAuMDQyKTtcblxuICAgIGN0eC5zYXZlKCk7XG4gICAgLy8gVGFyZ2V0IFBlYWsgQ29nbml0aXZlIFdpbmRvdyAoR29sZClcbiAgICBjb25zdCBwMCA9IGhvdXJUb0FuZ2xlKHNjZW5hcmlvLnRhcmdldFBlYWtTdGFydCk7XG4gICAgY29uc3QgcDEgPSBob3VyVG9BbmdsZShzY2VuYXJpby50YXJnZXRQZWFrRW5kKTtcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSgyNTUsIDIwOSwgMTAyLCAwLjg1KSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDMuNTtcbiAgICBjdHgubGluZUNhcCA9ICdyb3VuZCc7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5hcmMoZ2VvLmN4LCBnZW8uY3ksIHIsIHAwLCBwMSk7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgLy8gVGFyZ2V0IFNsZWVwIFdpbmRvdyAoU29mdCBNZWxhdG9uaW4gTGF2ZW5kZXIpXG4gICAgY29uc3QgczAgPSBob3VyVG9BbmdsZShzY2VuYXJpby50YXJnZXRTbGVlcFN0YXJ0KTtcbiAgICBjb25zdCBzMSA9IGhvdXJUb0FuZ2xlKHNjZW5hcmlvLnRhcmdldFNsZWVwRW5kKTtcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSgxNjgsIDE1NSwgMjU1LCAwLjcyKSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDMuNTtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4LmFyYyhnZW8uY3gsIGdlby5jeSwgciwgczAsIHMxKTtcbiAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAvLyBDb25jaXNlIGFyYyBsYWJlbHNcbiAgICBjb25zdCBmb250U2l6ZSA9IE1hdGgubWF4KDEwLCBNYXRoLnJvdW5kKGdlby5vdXRlclIgKiAwLjA1MikpO1xuICAgIGN0eC5mb250ID0gYDcwMCAke2ZvbnRTaXplfXB4IFwiU3BhY2VNb25vXCIsIG1vbm9zcGFjZWA7XG4gICAgY3R4LnRleHRBbGlnbiA9ICdjZW50ZXInO1xuICAgIGN0eC50ZXh0QmFzZWxpbmUgPSAnbWlkZGxlJztcblxuICAgIGNvbnN0IHBlYWtNaWQgPSBob3VyVG9BbmdsZSgoc2NlbmFyaW8udGFyZ2V0UGVha1N0YXJ0ICsgc2NlbmFyaW8udGFyZ2V0UGVha0VuZCkgKiAwLjUpO1xuICAgIGN0eC5maWxsU3R5bGUgPSAnI0ZGRDE2Nic7XG4gICAgY3R4LmZpbGxUZXh0KFxuICAgICAgJ1BFQUsgRk9DVVMnLFxuICAgICAgZ2VvLmN4ICsgTWF0aC5jb3MocGVha01pZCkgKiAociArIGZvbnRTaXplICogMS4xKSxcbiAgICAgIGdlby5jeSArIE1hdGguc2luKHBlYWtNaWQpICogKHIgKyBmb250U2l6ZSAqIDEuMSksXG4gICAgKTtcblxuICAgIGNvbnN0IHNsZWVwTWlkID0gaG91clRvQW5nbGUod3JhcEhvdXIoc2NlbmFyaW8udGFyZ2V0U2xlZXBTdGFydCArIGZvcndhcmRIb3VycyhzY2VuYXJpby50YXJnZXRTbGVlcEVuZCwgc2NlbmFyaW8udGFyZ2V0U2xlZXBTdGFydCkgKiAwLjUpKTtcbiAgICBjdHguZmlsbFN0eWxlID0gJyNCOEFERkYnO1xuICAgIGN0eC5maWxsVGV4dChcbiAgICAgICdUQVJHRVQgU0xFRVAnLFxuICAgICAgZ2VvLmN4ICsgTWF0aC5jb3Moc2xlZXBNaWQpICogKHIgKyBmb250U2l6ZSAqIDEuMSksXG4gICAgICBnZW8uY3kgKyBNYXRoLnNpbihzbGVlcE1pZCkgKiAociArIGZvbnRTaXplICogMS4xKSxcbiAgICApO1xuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdIb3Jpem9uTGluZShcbiAgICBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCxcbiAgICBnZW86IERpYWxHZW9tZXRyeSxcbiAgICBzY2VuYXJpbzogU2NlbmFyaW9Db25maWcsXG4gICk6IHZvaWQge1xuICAgIGNvbnN0IGFSaXNlID0gaG91clRvQW5nbGUoc2NlbmFyaW8uc3VucmlzZUhvdXIpO1xuICAgIGNvbnN0IGFTZXQgPSBob3VyVG9BbmdsZShzY2VuYXJpby5zdW5zZXRIb3VyKTtcbiAgICBjb25zdCByID0gZ2VvLm91dGVyUiAqIDAuODM7XG5cbiAgICBjdHguc2F2ZSgpO1xuICAgIGNvbnN0IHgxID0gZ2VvLmN4ICsgTWF0aC5jb3MoYVJpc2UpICogcjtcbiAgICBjb25zdCB5MSA9IGdlby5jeSArIE1hdGguc2luKGFSaXNlKSAqIHI7XG4gICAgY29uc3QgeDIgPSBnZW8uY3ggKyBNYXRoLmNvcyhhU2V0KSAqIHI7XG4gICAgY29uc3QgeTIgPSBnZW8uY3kgKyBNYXRoLnNpbihhU2V0KSAqIHI7XG5cbiAgICBjb25zdCBncmFkID0gY3R4LmNyZWF0ZUxpbmVhckdyYWRpZW50KHgxLCB5MSwgeDIsIHkyKTtcbiAgICBncmFkLmFkZENvbG9yU3RvcCgwLCAncmdiYSgyNTUsIDE4MCwgMTEwLCAwLjQ1KScpO1xuICAgIGdyYWQuYWRkQ29sb3JTdG9wKDAuNSwgJ3JnYmEoMjU1LCAyNTUsIDI1NSwgMC4wOCknKTtcbiAgICBncmFkLmFkZENvbG9yU3RvcCgxLCAncmdiYSgyMzIsIDEyMiwgNzIsIDAuNDUpJyk7XG5cbiAgICBjdHguc3Ryb2tlU3R5bGUgPSBncmFkO1xuICAgIGN0eC5saW5lV2lkdGggPSAxLjI1O1xuICAgIGN0eC5zZXRMaW5lRGFzaChbNSwgNV0pO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgubW92ZVRvKHgxLCB5MSk7XG4gICAgY3R4LmxpbmVUbyh4MiwgeTIpO1xuICAgIGN0eC5zdHJva2UoKTtcbiAgICBjdHguc2V0TGluZURhc2goW10pO1xuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdCaW9sb2dpY2FsQ3VydmVzKFxuICAgIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELFxuICAgIGdlbzogRGlhbEdlb21ldHJ5LFxuICAgIHN0YXRlOiBEaWFsUmVuZGVyU3RhdGUsXG4gICk6IHZvaWQge1xuICAgIGNvbnN0IHsgc2FtcGxlcyB9ID0gc3RhdGUubWV0cmljcztcbiAgICBjb25zdCBzcGFuID0gZ2VvLmN1cnZlT3V0ZXJSIC0gZ2VvLmN1cnZlSW5uZXJSO1xuXG4gICAgLy8gUmVmZXJlbmNlIGNvbmNlbnRyaWMgZ3JpZCByaW5nc1xuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMjU1LCAyNTUsIDI1NSwgMC4wNyknO1xuICAgIGN0eC5saW5lV2lkdGggPSAxO1xuICAgIGZvciAoY29uc3QgZnJhYyBvZiBbMC4yNSwgMC41NSwgMC44NV0pIHtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMoZ2VvLmN4LCBnZW8uY3ksIGdlby5jdXJ2ZUlubmVyUiArIHNwYW4gKiBmcmFjLCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgfVxuXG4gICAgLy8gMS4gQ29ydGlzb2wgQWxlcnRuZXNzIFBvbGFyIFdhdmUgKFdhcm0gR29sZClcbiAgICB0aGlzLmRyYXdQb2xhckFyZWFDdXJ2ZShcbiAgICAgIGN0eCxcbiAgICAgIGdlbyxcbiAgICAgIHNhbXBsZXMsXG4gICAgICAocykgPT4gcy5jb3J0aXNvbCxcbiAgICAgICdyZ2JhKDI1NSwgMjA5LCAxMDIsIDAuMjIpJyxcbiAgICAgICdyZ2JhKDI1NSwgMjA5LCAxMDIsIDAuOTIpJyxcbiAgICAgIDIuMixcbiAgICApO1xuXG4gICAgLy8gMi4gTWVsYXRvbmluIEhvcml6b24gUG9sYXIgV2F2ZSAoVHdpbGlnaHQgVmlvbGV0KVxuICAgIHRoaXMuZHJhd1BvbGFyQXJlYUN1cnZlKFxuICAgICAgY3R4LFxuICAgICAgZ2VvLFxuICAgICAgc2FtcGxlcyxcbiAgICAgIChzKSA9PiBzLm1lbGF0b25pbixcbiAgICAgICdyZ2JhKDE0NiwgMTMyLCAyNTUsIDAuMjgpJyxcbiAgICAgICdyZ2JhKDE3NiwgMTY1LCAyNTUsIDAuOTUpJyxcbiAgICAgIDIuNCxcbiAgICApO1xuXG4gICAgLy8gMy4gQWRlbm9zaW5lIFNsZWVwIFByZXNzdXJlIChTb2Z0IENvcmFsIERhc2hlZCBDdXJ2ZSlcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPD0gc2FtcGxlcy5sZW5ndGg7IGkrKykge1xuICAgICAgY29uc3QgcyA9IHNhbXBsZXNbaSAlIHNhbXBsZXMubGVuZ3RoXTtcbiAgICAgIGNvbnN0IGEgPSBob3VyVG9BbmdsZShzLmhvdXIpO1xuICAgICAgY29uc3QgciA9IGdlby5jdXJ2ZUlubmVyUiArIHNwYW4gKiAoMC4wOCArIHMuYWRlbm9zaW5lICogMC43Mik7XG4gICAgICBjb25zdCB4ID0gZ2VvLmN4ICsgTWF0aC5jb3MoYSkgKiByO1xuICAgICAgY29uc3QgeSA9IGdlby5jeSArIE1hdGguc2luKGEpICogcjtcbiAgICAgIGlmIChpID09PSAwKSBjdHgubW92ZVRvKHgsIHkpO1xuICAgICAgZWxzZSBjdHgubGluZVRvKHgsIHkpO1xuICAgIH1cbiAgICBjdHguY2xvc2VQYXRoKCk7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMjQ0LCAxNDAsIDk1LCAwLjU4KSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDEuNjtcbiAgICBjdHguc2V0TGluZURhc2goWzQsIDRdKTtcbiAgICBjdHguc3Ryb2tlKCk7XG4gICAgY3R4LnNldExpbmVEYXNoKFtdKTtcblxuICAgIC8vIDQuIENhZmZlaW5lIDUuNWggSGFsZi1MaWZlIERlY2F5IEFyY1xuICAgIGlmIChzdGF0ZS5zY2hlZHVsZS5jYWZmZWluZUVuYWJsZWQpIHtcbiAgICAgIHRoaXMuZHJhd0NhZmZlaW5lRGVjYXlBcmMoY3R4LCBnZW8sIHN0YXRlKTtcbiAgICB9XG5cbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3UG9sYXJBcmVhQ3VydmUoXG4gICAgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsXG4gICAgZ2VvOiBEaWFsR2VvbWV0cnksXG4gICAgc2FtcGxlczogRGF5TWV0cmljc1snc2FtcGxlcyddLFxuICAgIHNlbGVjdG9yOiAoczogRGF5TWV0cmljc1snc2FtcGxlcyddW251bWJlcl0pID0+IG51bWJlcixcbiAgICBmaWxsU3R5bGU6IHN0cmluZyxcbiAgICBzdHJva2VTdHlsZTogc3RyaW5nLFxuICAgIGxpbmVXaWR0aDogbnVtYmVyLFxuICApOiB2b2lkIHtcbiAgICBjb25zdCBzcGFuID0gZ2VvLmN1cnZlT3V0ZXJSIC0gZ2VvLmN1cnZlSW5uZXJSO1xuXG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDw9IHNhbXBsZXMubGVuZ3RoOyBpKyspIHtcbiAgICAgIGNvbnN0IHMgPSBzYW1wbGVzW2kgJSBzYW1wbGVzLmxlbmd0aF07XG4gICAgICBjb25zdCBhID0gaG91clRvQW5nbGUocy5ob3VyKTtcbiAgICAgIGNvbnN0IHIgPSBnZW8uY3VydmVJbm5lclIgKyBzcGFuICogKDAuMDYgKyBzZWxlY3RvcihzKSAqIDAuOSk7XG4gICAgICBjb25zdCB4ID0gZ2VvLmN4ICsgTWF0aC5jb3MoYSkgKiByO1xuICAgICAgY29uc3QgeSA9IGdlby5jeSArIE1hdGguc2luKGEpICogcjtcbiAgICAgIGlmIChpID09PSAwKSBjdHgubW92ZVRvKHgsIHkpO1xuICAgICAgZWxzZSBjdHgubGluZVRvKHgsIHkpO1xuICAgIH1cbiAgICBjdHguY2xvc2VQYXRoKCk7XG4gICAgY3R4LmZpbGxTdHlsZSA9IGZpbGxTdHlsZTtcbiAgICBjdHguZmlsbCgpO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9IHN0cm9rZVN0eWxlO1xuICAgIGN0eC5saW5lV2lkdGggPSBsaW5lV2lkdGg7XG4gICAgY3R4LnN0cm9rZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3Q2FmZmVpbmVEZWNheUFyYyhcbiAgICBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCxcbiAgICBnZW86IERpYWxHZW9tZXRyeSxcbiAgICBzdGF0ZTogRGlhbFJlbmRlclN0YXRlLFxuICApOiB2b2lkIHtcbiAgICBjb25zdCBzdGFydEggPSBzdGF0ZS5zY2hlZHVsZS5jYWZmZWluZUhvdXI7XG4gICAgY29uc3QgbWVsT25zZXQgPSBzdGF0ZS5tZXRyaWNzLm1lbGF0b25pbk9uc2V0SG91cjtcbiAgICBjb25zdCBhcmNSID0gZ2VvLmN1cnZlT3V0ZXJSICsgKGdlby50b2tlblIgLSBnZW8uY3VydmVPdXRlclIpICogMC4zNjtcbiAgICBjb25zdCBzdGVwcyA9IDQ0O1xuICAgIGNvbnN0IG1heEhvdXJzID0gMTMuNTtcblxuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LmxpbmVDYXAgPSAncm91bmQnO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgc3RlcHM7IGkrKykge1xuICAgICAgY29uc3QgZHQwID0gKGkgLyBzdGVwcykgKiBtYXhIb3VycztcbiAgICAgIGNvbnN0IGR0MSA9ICgoaSArIDEpIC8gc3RlcHMpICogbWF4SG91cnM7XG4gICAgICBjb25zdCBjb25jID0gTWF0aC5wb3coMC41LCBkdDAgLyBDQUZGRUlORV9IQUxGX0xJRkVfSE9VUlMpO1xuICAgICAgaWYgKGNvbmMgPCAwLjA4KSBicmVhaztcblxuICAgICAgY29uc3QgaDAgPSB3cmFwSG91cihzdGFydEggKyBkdDApO1xuICAgICAgY29uc3QgaDEgPSB3cmFwSG91cihzdGFydEggKyBkdDEpO1xuICAgICAgY29uc3QgYTAgPSBob3VyVG9BbmdsZShoMCk7XG4gICAgICBjb25zdCBhMSA9IGhvdXJUb0FuZ2xlKGgxKTtcblxuICAgICAgLy8gSGlnaGxpZ2h0IG92ZXJsYXAgd2l0aCBtZWxhdG9uaW4gb25zZXQgd2luZG93IGluIGNvcmFsLXJlZCB3YXJuaW5nIVxuICAgICAgY29uc3QgZGlzdFBhc3RNZWwgPSBmb3J3YXJkSG91cnMoaDAsIG1lbE9uc2V0KTtcbiAgICAgIGNvbnN0IG92ZXJsYXBzTWVsYXRvbmluID0gZGlzdFBhc3RNZWwgPj0gMCAmJiBkaXN0UGFzdE1lbCA8PSA3LjUgJiYgY29uYyA+PSAwLjE4O1xuXG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSBvdmVybGFwc01lbGF0b25pblxuICAgICAgICA/IGByZ2JhKDI1MSwgMTEzLCAxMzMsICR7KDAuMzUgKyBjb25jICogMC42NSkudG9GaXhlZCgyKX0pYFxuICAgICAgICA6IGByZ2JhKDUyLCAyMTEsIDE1MywgJHsoMC4yNSArIGNvbmMgKiAwLjcpLnRvRml4ZWQoMil9KWA7XG4gICAgICBjdHgubGluZVdpZHRoID0gTWF0aC5tYXgoMiwgY29uYyAqIDcuNSk7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKGdlby5jeCwgZ2VvLmN5LCBhcmNSLCBhMCwgYTEpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgIH1cblxuICAgIC8vIERyYXcgc3VidGxlIFwiNTAlXCIgaGFsZi1saWZlIHRpY2sgYXQgKzUuNWhcbiAgICBjb25zdCBoYWxmQW5nbGUgPSBob3VyVG9BbmdsZShzdGFydEggKyBDQUZGRUlORV9IQUxGX0xJRkVfSE9VUlMpO1xuICAgIGNvbnN0IHR4ID0gZ2VvLmN4ICsgTWF0aC5jb3MoaGFsZkFuZ2xlKSAqIGFyY1I7XG4gICAgY29uc3QgdHkgPSBnZW8uY3kgKyBNYXRoLnNpbihoYWxmQW5nbGUpICogYXJjUjtcbiAgICBjdHguZmlsbFN0eWxlID0gJyMzNEQzOTknO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHguYXJjKHR4LCB0eSwgMywgMCwgTWF0aC5QSSAqIDIpO1xuICAgIGN0eC5maWxsKCk7XG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd01lbGF0b25pbkhvcml6b25DaG9yZChcbiAgICBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCxcbiAgICBnZW86IERpYWxHZW9tZXRyeSxcbiAgICBzdGF0ZTogRGlhbFJlbmRlclN0YXRlLFxuICApOiB2b2lkIHtcbiAgICBjb25zdCBhTGlnaHQgPSBob3VyVG9BbmdsZShzdGF0ZS5zY2hlZHVsZS5saWdodEhvdXIpO1xuICAgIGNvbnN0IGFNZWwgPSBob3VyVG9BbmdsZShzdGF0ZS5tZXRyaWNzLm1lbGF0b25pbk9uc2V0SG91cik7XG4gICAgY29uc3QgciA9IGdlby5jdXJ2ZU91dGVyUiAqIDAuOTg7XG5cbiAgICBjb25zdCB4MSA9IGdlby5jeCArIE1hdGguY29zKGFMaWdodCkgKiByO1xuICAgIGNvbnN0IHkxID0gZ2VvLmN5ICsgTWF0aC5zaW4oYUxpZ2h0KSAqIHI7XG4gICAgY29uc3QgeDIgPSBnZW8uY3ggKyBNYXRoLmNvcyhhTWVsKSAqIHI7XG4gICAgY29uc3QgeTIgPSBnZW8uY3kgKyBNYXRoLnNpbihhTWVsKSAqIHI7XG5cbiAgICBjdHguc2F2ZSgpO1xuICAgIC8vIEdsb3dpbmcgbWFya2VyIGRvdCBhdCBleGFjdCBNZWxhdG9uaW4gT25zZXQgb24gdGhlIGlubmVyIHJpbmdcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSgxNjgsIDE1NSwgMjU1LCAwLjM1KSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDEuNDtcbiAgICBjdHguc2V0TGluZURhc2goWzMsIDVdKTtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbyh4MSwgeTEpO1xuICAgIGN0eC5xdWFkcmF0aWNDdXJ2ZVRvKGdlby5jeCwgZ2VvLmN5LCB4MiwgeTIpO1xuICAgIGN0eC5zdHJva2UoKTtcbiAgICBjdHguc2V0TGluZURhc2goW10pO1xuXG4gICAgLy8gTWVsYXRvbmluIEhvcml6b24gaW5kaWNhdG9yIHBpcFxuICAgIGN0eC5maWxsU3R5bGUgPSAnI0I4QURGRic7XG4gICAgY3R4LnNoYWRvd0NvbG9yID0gJ3JnYmEoMTY4LCAxNTUsIDI1NSwgMC44NSknO1xuICAgIGN0eC5zaGFkb3dCbHVyID0gMTA7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5hcmMoeDIsIHkyLCA1LjUsIDAsIE1hdGguUEkgKiAyKTtcbiAgICBjdHguZmlsbCgpO1xuICAgIGN0eC5zaGFkb3dCbHVyID0gMDtcblxuICAgIC8vIExhYmVsIG1lbGF0b25pbiBvbnNldCB0aW1lIG5lYXRseVxuICAgIGNvbnN0IGxhYmVsUiA9IHIgLSAxODtcbiAgICBjb25zdCBseCA9IGdlby5jeCArIE1hdGguY29zKGFNZWwpICogbGFiZWxSO1xuICAgIGNvbnN0IGx5ID0gZ2VvLmN5ICsgTWF0aC5zaW4oYU1lbCkgKiBsYWJlbFI7XG4gICAgY29uc3QgZnMgPSBNYXRoLm1heCg5LCBNYXRoLnJvdW5kKGdlby5vdXRlclIgKiAwLjA0OCkpO1xuICAgIGN0eC5mb250ID0gYDcwMCAke2ZzfXB4IFwiU3BhY2VNb25vXCIsIG1vbm9zcGFjZWA7XG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjRDhEMkZGJztcbiAgICBjdHgudGV4dEFsaWduID0gJ2NlbnRlcic7XG4gICAgY3R4LnRleHRCYXNlbGluZSA9ICdtaWRkbGUnO1xuICAgIGN0eC5maWxsVGV4dChgTUVMICR7Zm9ybWF0SG91cjI0KHN0YXRlLm1ldHJpY3MubWVsYXRvbmluT25zZXRIb3VyKX1gLCBseCwgbHkpO1xuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdDbG9ja1RpY2tzQW5kTGFiZWxzKGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELCBnZW86IERpYWxHZW9tZXRyeSk6IHZvaWQge1xuICAgIGNvbnN0IHRpY2tPdXRlciA9IGdlby5vdXRlclIgLSBNYXRoLm1heCgxMiwgZ2VvLm91dGVyUiAqIDAuMDg1KTtcbiAgICBjb25zdCBmb250U2l6ZSA9IE1hdGgubWF4KDEwLCBNYXRoLnJvdW5kKGdlby5vdXRlclIgKiAwLjA1NikpO1xuXG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHguZm9udCA9IGA3MDAgJHtmb250U2l6ZX1weCBcIlNwYWNlTW9ub1wiLCBtb25vc3BhY2VgO1xuICAgIGN0eC50ZXh0QWxpZ24gPSAnY2VudGVyJztcbiAgICBjdHgudGV4dEJhc2VsaW5lID0gJ21pZGRsZSc7XG5cbiAgICBmb3IgKGxldCBoID0gMDsgaCA8IDI0OyBoKyspIHtcbiAgICAgIGNvbnN0IGEgPSBob3VyVG9BbmdsZShoKTtcbiAgICAgIGNvbnN0IGlzTWFqb3IgPSBoICUgMyA9PT0gMDtcbiAgICAgIGNvbnN0IGxlbiA9IGlzTWFqb3IgPyA4IDogNDtcbiAgICAgIGNvbnN0IHgxID0gZ2VvLmN4ICsgTWF0aC5jb3MoYSkgKiB0aWNrT3V0ZXI7XG4gICAgICBjb25zdCB5MSA9IGdlby5jeSArIE1hdGguc2luKGEpICogdGlja091dGVyO1xuICAgICAgY29uc3QgeDIgPSBnZW8uY3ggKyBNYXRoLmNvcyhhKSAqICh0aWNrT3V0ZXIgLSBsZW4pO1xuICAgICAgY29uc3QgeTIgPSBnZW8uY3kgKyBNYXRoLnNpbihhKSAqICh0aWNrT3V0ZXIgLSBsZW4pO1xuXG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSBpc01ham9yID8gJ3JnYmEoMjU1LCAyNDUsIDIzMCwgMC41NSknIDogJ3JnYmEoMjU1LCAyNTUsIDI1NSwgMC4yMiknO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IGlzTWFqb3IgPyAxLjYgOiAxO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4Lm1vdmVUbyh4MSwgeTEpO1xuICAgICAgY3R4LmxpbmVUbyh4MiwgeTIpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgICBpZiAoaXNNYWpvcikge1xuICAgICAgICBjb25zdCBsciA9IHRpY2tPdXRlciAtIDE4O1xuICAgICAgICBjb25zdCBseCA9IGdlby5jeCArIE1hdGguY29zKGEpICogbHI7XG4gICAgICAgIGNvbnN0IGx5ID0gZ2VvLmN5ICsgTWF0aC5zaW4oYSkgKiBscjtcbiAgICAgICAgY3R4LmZpbGxTdHlsZSA9XG4gICAgICAgICAgaCA9PT0gMTJcbiAgICAgICAgICAgID8gJyNGRkYyQzYnXG4gICAgICAgICAgICA6IGggPT09IDBcbiAgICAgICAgICAgICAgPyAnI0I4QURGRidcbiAgICAgICAgICAgICAgOiBoID09PSA2IHx8IGggPT09IDE4XG4gICAgICAgICAgICAgICAgPyAnI0ZGQjg3QSdcbiAgICAgICAgICAgICAgICA6ICdyZ2JhKDIyNiwgMjM0LCAyNTUsIDAuNzIpJztcbiAgICAgICAgY3R4LmZpbGxUZXh0KFN0cmluZyhoKS5wYWRTdGFydCgyLCAnMCcpLCBseCwgbHkpO1xuICAgICAgfVxuICAgIH1cbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3UGhvdG9uc0FuZFJpcHBsZXMoXG4gICAgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsXG4gICAgZ2VvOiBEaWFsR2VvbWV0cnksXG4gICAgc3RhdGU6IERpYWxSZW5kZXJTdGF0ZSxcbiAgKTogdm9pZCB7XG4gICAgY3R4LnNhdmUoKTtcbiAgICBmb3IgKGNvbnN0IHIgb2Ygc3RhdGUucmlwcGxlcykge1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gci5jb2xvcjtcbiAgICAgIGN0eC5nbG9iYWxBbHBoYSA9IE1hdGgubWF4KDAsIHIuYWxwaGEpO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDIuNTtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMoZ2VvLmN4LCBnZW8uY3ksIHIucmFkaXVzLCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgfVxuICAgIGN0eC5nbG9iYWxBbHBoYSA9IDE7XG5cbiAgICBmb3IgKGNvbnN0IHAgb2Ygc3RhdGUucGhvdG9ucykge1xuICAgICAgaWYgKHAucHJvZ3Jlc3MgPCAwKSBjb250aW51ZTtcbiAgICAgIGNvbnN0IHggPSBwLnggKyAocC50eCAtIHAueCkgKiBwLnByb2dyZXNzO1xuICAgICAgY29uc3QgeSA9IHAueSArIChwLnR5IC0gcC55KSAqIHAucHJvZ3Jlc3M7XG4gICAgICBjdHguZmlsbFN0eWxlID0gcC5jb2xvcjtcbiAgICAgIGN0eC5zaGFkb3dDb2xvciA9IHAuY29sb3I7XG4gICAgICBjdHguc2hhZG93Qmx1ciA9IDEwO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYyh4LCB5LCBwLnNpemUsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgfVxuICAgIGN0eC5zaGFkb3dCbHVyID0gMDtcbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3Q2VsZXN0aWFsQ3Vyc29yKFxuICAgIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELFxuICAgIGdlbzogRGlhbEdlb21ldHJ5LFxuICAgIHN0YXRlOiBEaWFsUmVuZGVyU3RhdGUsXG4gICk6IHZvaWQge1xuICAgIGNvbnN0IGEgPSBob3VyVG9BbmdsZShzdGF0ZS5zaW1Ib3VyKTtcbiAgICBjb25zdCB4T3V0ZXIgPSBnZW8uY3ggKyBNYXRoLmNvcyhhKSAqIGdlby5vdXRlclI7XG4gICAgY29uc3QgeU91dGVyID0gZ2VvLmN5ICsgTWF0aC5zaW4oYSkgKiBnZW8ub3V0ZXJSO1xuICAgIGNvbnN0IHhJbm5lciA9IGdlby5jeCArIE1hdGguY29zKGEpICogZ2VvLmNvcmVSO1xuICAgIGNvbnN0IHlJbm5lciA9IGdlby5jeSArIE1hdGguc2luKGEpICogZ2VvLmNvcmVSO1xuXG4gICAgY29uc3QgaXNEYXkgPVxuICAgICAgc3RhdGUuc2ltSG91ciA+PSBzdGF0ZS5zY2VuYXJpby5zdW5yaXNlSG91ciAmJlxuICAgICAgc3RhdGUuc2ltSG91ciA8PSBzdGF0ZS5zY2VuYXJpby5zdW5zZXRIb3VyO1xuXG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSBpc0RheSA/ICdyZ2JhKDI1NSwgMjI0LCAxMzAsIDAuNTUpJyA6ICdyZ2JhKDE3NiwgMTY1LCAyNTUsIDAuNTUpJztcbiAgICBjdHgubGluZVdpZHRoID0gMjtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbyh4SW5uZXIsIHlJbm5lcik7XG4gICAgY3R4LmxpbmVUbyh4T3V0ZXIsIHlPdXRlcik7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgLy8gR2xvd2luZyBvcmIgb24gb3V0ZXIgcmltXG4gICAgY29uc3Qgb3JiQ29sb3IgPSBpc0RheSA/ICcjRkZFMDgyJyA6ICcjQzRCNUZEJztcbiAgICBjdHguZmlsbFN0eWxlID0gb3JiQ29sb3I7XG4gICAgY3R4LnNoYWRvd0NvbG9yID0gb3JiQ29sb3I7XG4gICAgY3R4LnNoYWRvd0JsdXIgPSAxNDtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4LmFyYyh4T3V0ZXIsIHlPdXRlciwgNywgMCwgTWF0aC5QSSAqIDIpO1xuICAgIGN0eC5maWxsKCk7XG4gICAgY3R4LnNoYWRvd0JsdXIgPSAwO1xuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdDZW50cmFsU0NOKFxuICAgIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELFxuICAgIGdlbzogRGlhbEdlb21ldHJ5LFxuICAgIHN0YXRlOiBEaWFsUmVuZGVyU3RhdGUsXG4gICk6IHZvaWQge1xuICAgIGNvbnN0IHsgY3gsIGN5LCBjb3JlUiB9ID0gZ2VvO1xuICAgIGNvbnN0IGFjdGl2ZUhvdXIgPSBzdGF0ZS5zaW11bGF0aW5nIHx8IHN0YXRlLmlzVGl0bGVcbiAgICAgID8gc3RhdGUuc2ltSG91clxuICAgICAgOiB0aGlzLmdldEhvdXJGb3JUb2tlbihzdGF0ZS5zY2hlZHVsZSwgc3RhdGUuc2VsZWN0ZWRUb2tlbik7XG5cbiAgICBjb25zdCBzYW1wbGVJZHggPSBNYXRoLmZsb29yKCh3cmFwSG91cihhY3RpdmVIb3VyKSAvIDI0KSAqIHN0YXRlLm1ldHJpY3Muc2FtcGxlcy5sZW5ndGgpICUgc3RhdGUubWV0cmljcy5zYW1wbGVzLmxlbmd0aDtcbiAgICBjb25zdCBhY3RpdmVTYW1wbGUgPSBzdGF0ZS5tZXRyaWNzLnNhbXBsZXNbc2FtcGxlSWR4XTtcbiAgICBjb25zdCBwaGFzZUluZm8gPSBnZXRCaW9sb2dpY2FsUGhhc2VMYWJlbChhY3RpdmVTYW1wbGUpO1xuXG4gICAgY3R4LnNhdmUoKTtcbiAgICAvLyBDb3JlIGRhcmsgZ2xhc3MgZGlzY1xuICAgIGNvbnN0IGNvcmVHcmFkID0gY3R4LmNyZWF0ZVJhZGlhbEdyYWRpZW50KGN4LCBjeSwgNCwgY3gsIGN5LCBjb3JlUik7XG4gICAgY29yZUdyYWQuYWRkQ29sb3JTdG9wKDAsICcjMUMyQTUyJyk7XG4gICAgY29yZUdyYWQuYWRkQ29sb3JTdG9wKDEsICcjMEQxNTJDJyk7XG4gICAgY3R4LmZpbGxTdHlsZSA9IGNvcmVHcmFkO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHguYXJjKGN4LCBjeSwgY29yZVIsIDAsIE1hdGguUEkgKiAyKTtcbiAgICBjdHguZmlsbCgpO1xuXG4gICAgLy8gQWxpZ25tZW50IHJpbmcgYXJvdW5kIHRoZSBTQ04gY29yZVxuICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDI1NSwgMjU1LCAyNTUsIDAuMTQpJztcbiAgICBjdHgubGluZVdpZHRoID0gMztcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4LmFyYyhjeCwgY3ksIGNvcmVSIC0gMiwgMCwgTWF0aC5QSSAqIDIpO1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIGNvbnN0IGFsaWduQXJjID0gKHN0YXRlLm1ldHJpY3MuYWxpZ25tZW50UGN0IC8gMTAwKSAqIE1hdGguUEkgKiAyO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9XG4gICAgICBzdGF0ZS5tZXRyaWNzLmFsaWdubWVudFBjdCA+PSA4MFxuICAgICAgICA/ICcjMzREMzk5J1xuICAgICAgICA6IHN0YXRlLm1ldHJpY3MuYWxpZ25tZW50UGN0ID49IDYwXG4gICAgICAgICAgPyAnI0ZGRDE2NidcbiAgICAgICAgICA6ICcjRkI3MTg1JztcbiAgICBjdHgubGluZVdpZHRoID0gMy41O1xuICAgIGN0eC5saW5lQ2FwID0gJ3JvdW5kJztcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4LmFyYyhjeCwgY3ksIGNvcmVSIC0gMiwgLU1hdGguUEkgLyAyLCAtTWF0aC5QSSAvIDIgKyBhbGlnbkFyYyk7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgLy8gU3VidGxlIHN0eWxpemVkIHJldGluYWwgZXllIC8gU0NOIHdhdmUgbW90aWYgYmVoaW5kIHRleHRcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSgxMzAsIDIxMCwgMjU1LCAwLjE2KSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDEuNDtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4LmVsbGlwc2UoY3gsIGN5LCBjb3JlUiAqIDAuNjgsIGNvcmVSICogMC4zOCwgMCwgMCwgTWF0aC5QSSAqIDIpO1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIC8vIENlbnRyYWwgVGltZSBSZWFkb3V0XG4gICAgY29uc3QgdGltZVNpemUgPSBNYXRoLm1heCgxNSwgTWF0aC5yb3VuZChjb3JlUiAqIDAuMzQpKTtcbiAgICBjdHguZm9udCA9IGA3MDAgJHt0aW1lU2l6ZX1weCBcIlNwYWNlTW9ub1wiLCBtb25vc3BhY2VgO1xuICAgIGN0eC5maWxsU3R5bGUgPSAnI0Y4RkFGQyc7XG4gICAgY3R4LnRleHRBbGlnbiA9ICdjZW50ZXInO1xuICAgIGN0eC50ZXh0QmFzZWxpbmUgPSAnbWlkZGxlJztcbiAgICBjdHguZmlsbFRleHQoZm9ybWF0SG91cjI0KGFjdGl2ZUhvdXIpLCBjeCwgY3kgLSBjb3JlUiAqIDAuMTQpO1xuXG4gICAgLy8gQmlvbG9naWNhbCBQaGFzZSBMYWJlbFxuICAgIGNvbnN0IHN1YlNpemUgPSBNYXRoLm1heCg5LCBNYXRoLnJvdW5kKGNvcmVSICogMC4xNTUpKTtcbiAgICBjdHguZm9udCA9IGA2MDAgJHtzdWJTaXplfXB4IFwiVmFyZWxhUm91bmRcIiwgc2Fucy1zZXJpZmA7XG4gICAgY3R4LmZpbGxTdHlsZSA9IHBoYXNlSW5mby5jb2xvcjtcbiAgICBjdHguZmlsbFRleHQocGhhc2VJbmZvLmxhYmVsLCBjeCwgY3kgKyBjb3JlUiAqIDAuMTgpO1xuXG4gICAgLy8gU0NOIFBoYXNlIE9mZnNldCBwaWxsXG4gICAgY29uc3QgYmFkZ2VTaXplID0gTWF0aC5tYXgoOSwgTWF0aC5yb3VuZChjb3JlUiAqIDAuMTUpKTtcbiAgICBjdHguZm9udCA9IGA3MDAgJHtiYWRnZVNpemV9cHggXCJTcGFjZU1vbm9cIiwgbW9ub3NwYWNlYDtcbiAgICBjb25zdCBvZmZzZXRTdHIgPSBgU0NOICR7Zm9ybWF0UGhhc2VPZmZzZXQoc3RhdGUubWV0cmljcy5uZXh0UGhhc2VPZmZzZXQpfWA7XG4gICAgY3R4LmZpbGxTdHlsZSA9XG4gICAgICBNYXRoLmFicyhzdGF0ZS5tZXRyaWNzLm5leHRQaGFzZU9mZnNldCkgPD0gMC43NVxuICAgICAgICA/ICcjMzREMzk5J1xuICAgICAgICA6IE1hdGguYWJzKHN0YXRlLm1ldHJpY3MubmV4dFBoYXNlT2Zmc2V0KSA8PSAyLjBcbiAgICAgICAgICA/ICcjRkZEMTY2J1xuICAgICAgICAgIDogJyNGQjcxODUnO1xuICAgIGN0eC5maWxsVGV4dChvZmZzZXRTdHIsIGN4LCBjeSArIGNvcmVSICogMC40Nik7XG5cbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3VG9rZW5zKFxuICAgIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELFxuICAgIGdlbzogRGlhbEdlb21ldHJ5LFxuICAgIHN0YXRlOiBEaWFsUmVuZGVyU3RhdGUsXG4gICk6IHZvaWQge1xuICAgIGNvbnN0IG9yZGVyOiBUb2tlbklkW10gPSBbJ21lYWwnLCAnY2FmZmVpbmUnLCAncGhvbmUnLCAnbGlnaHQnXTtcblxuICAgIGZvciAoY29uc3QgaWQgb2Ygb3JkZXIpIHtcbiAgICAgIGNvbnN0IGVuYWJsZWQgPVxuICAgICAgICBpZCA9PT0gJ2NhZmZlaW5lJ1xuICAgICAgICAgID8gc3RhdGUuc2NoZWR1bGUuY2FmZmVpbmVFbmFibGVkXG4gICAgICAgICAgOiBpZCA9PT0gJ3Bob25lJ1xuICAgICAgICAgICAgPyBzdGF0ZS5zY2hlZHVsZS5waG9uZUVuYWJsZWRcbiAgICAgICAgICAgIDogdHJ1ZTtcblxuICAgICAgY29uc3QgaG91ciA9IHRoaXMuZ2V0SG91ckZvclRva2VuKHN0YXRlLnNjaGVkdWxlLCBpZCk7XG4gICAgICBjb25zdCBwb3MgPSB0aGlzLmdldFRva2VuUG9zaXRpb24oZ2VvLCBob3VyKTtcbiAgICAgIGNvbnN0IG1ldGEgPSBUT0tFTl9NRVRBW2lkXTtcbiAgICAgIGNvbnN0IGlzU2VsZWN0ZWQgPSBzdGF0ZS5zZWxlY3RlZFRva2VuID09PSBpZCAmJiAhc3RhdGUuaXNUaXRsZTtcbiAgICAgIGNvbnN0IGlzRHJhZ2dpbmcgPSBzdGF0ZS5kcmFnZ2luZ1Rva2VuID09PSBpZDtcbiAgICAgIGNvbnN0IGlzSG92ZXJlZCA9IHN0YXRlLmhvdmVyZWRUb2tlbiA9PT0gaWQ7XG5cbiAgICAgIGNvbnN0IGJhc2VSID0gTWF0aC5tYXgoMTUsIE1hdGgubWluKDIyLCBnZW8ub3V0ZXJSICogMC4wODgpKTtcbiAgICAgIGNvbnN0IHIgPSBpc0RyYWdnaW5nID8gYmFzZVIgKiAxLjE4IDogaXNTZWxlY3RlZCB8fCBpc0hvdmVyZWQgPyBiYXNlUiAqIDEuMDggOiBiYXNlUjtcblxuICAgICAgY3R4LnNhdmUoKTtcbiAgICAgIGN0eC5nbG9iYWxBbHBoYSA9IGVuYWJsZWQgPyAxLjAgOiAwLjQyO1xuXG4gICAgICAvLyBXYXJuaW5nIGhhbG8gZm9yIGFjdGl2ZSBNaWRuaWdodCBQaG9uZSBpbiBuaWdodCB3aW5kb3dcbiAgICAgIGNvbnN0IHBob25lSGF6YXJkQWN0aXZlID1cbiAgICAgICAgaWQgPT09ICdwaG9uZScgJiYgZW5hYmxlZCAmJiBNYXRoLmFicyhzaWduZWRIb3VyRGlmZihob3VyLCAwKSkgPD0gNC4wO1xuICAgICAgaWYgKHBob25lSGF6YXJkQWN0aXZlKSB7XG4gICAgICAgIGNvbnN0IHB1bHNlID0gMC41ICsgMC41ICogTWF0aC5zaW4oc3RhdGUudGltZVNlYyAqIDUuMik7XG4gICAgICAgIGN0eC5zdHJva2VTdHlsZSA9IGByZ2JhKDU2LCAxODksIDI0OCwgJHsoMC40ICsgcHVsc2UgKiAwLjUpLnRvRml4ZWQoMil9KWA7XG4gICAgICAgIGN0eC5saW5lV2lkdGggPSAzO1xuICAgICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICAgIGN0eC5hcmMocG9zLngsIHBvcy55LCByICsgNSArIHB1bHNlICogNCwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICB9XG5cbiAgICAgIC8vIFNlbGVjdGlvbiByaW5nXG4gICAgICBpZiAoaXNTZWxlY3RlZCkge1xuICAgICAgICBjdHguc3Ryb2tlU3R5bGUgPSAnI0ZGRkZGRic7XG4gICAgICAgIGN0eC5saW5lV2lkdGggPSAyLjQ7XG4gICAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgICAgY3R4LmFyYyhwb3MueCwgcG9zLnksIHIgKyA0LjUsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgICAgY3R4LnN0cm9rZSgpO1xuICAgICAgfVxuXG4gICAgICAvLyBNZWRhbGxpb24gYm9keVxuICAgICAgY3R4LnNoYWRvd0NvbG9yID0gZW5hYmxlZCA/IG1ldGEuZ2xvdyA6ICd0cmFuc3BhcmVudCc7XG4gICAgICBjdHguc2hhZG93Qmx1ciA9IGlzRHJhZ2dpbmcgPyAxOCA6IDEwO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9ICcjMTIxQzM4JztcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMocG9zLngsIHBvcy55LCByLCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguZmlsbCgpO1xuICAgICAgY3R4LnNoYWRvd0JsdXIgPSAwO1xuXG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSBlbmFibGVkID8gbWV0YS5jb2xvciA6ICcjNjQ3NDhCJztcbiAgICAgIGN0eC5saW5lV2lkdGggPSAyLjY7XG4gICAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAgIC8vIENyaXNwIHZlY3RvciBpY29uIGluc2lkZSBtZWRhbGxpb25cbiAgICAgIHRoaXMuZHJhd1Rva2VuSWNvbihjdHgsIGlkLCBwb3MueCwgcG9zLnksIHIgKiAwLjUyLCBlbmFibGVkID8gbWV0YS5jb2xvciA6ICcjOTRBM0I4Jyk7XG5cbiAgICAgIC8vIFRpbWUgcGlsbCBvbiBzZWxlY3RlZC9kcmFnZ2luZyB0b2tlblxuICAgICAgaWYgKGlzU2VsZWN0ZWQgfHwgaXNEcmFnZ2luZykge1xuICAgICAgICBjb25zdCBsYWJlbCA9IGVuYWJsZWQgPyBgJHttZXRhLnNob3J0TGFiZWx9ICR7Zm9ybWF0SG91cjI0KGhvdXIpfWAgOiBgJHttZXRhLnNob3J0TGFiZWx9IE9GRmA7XG4gICAgICAgIGN0eC5mb250ID0gYDcwMCAxMXB4IFwiU3BhY2VNb25vXCIsIG1vbm9zcGFjZWA7XG4gICAgICAgIGNvbnN0IHcgPSBjdHgubWVhc3VyZVRleHQobGFiZWwpLndpZHRoICsgMTI7XG4gICAgICAgIGNvbnN0IGggPSAyMDtcbiAgICAgICAgY29uc3QgYW5nbGUgPSBob3VyVG9BbmdsZShob3VyKTtcbiAgICAgICAgY29uc3Qgb2Zmc2V0RGlzdCA9IHIgKyAxODtcbiAgICAgICAgY29uc3QgcHggPSBwb3MueCArIE1hdGguY29zKGFuZ2xlKSAqIG9mZnNldERpc3Q7XG4gICAgICAgIGNvbnN0IHB5ID0gcG9zLnkgKyBNYXRoLnNpbihhbmdsZSkgKiBvZmZzZXREaXN0O1xuXG4gICAgICAgIGN0eC5maWxsU3R5bGUgPSAncmdiYSgxMSwgMTgsIDM4LCAwLjkyKSc7XG4gICAgICAgIGN0eC5zdHJva2VTdHlsZSA9IGVuYWJsZWQgPyBtZXRhLmNvbG9yIDogJyM2NDc0OEInO1xuICAgICAgICBjdHgubGluZVdpZHRoID0gMS4yO1xuICAgICAgICB0aGlzLnJvdW5kUmVjdChjdHgsIHB4IC0gdyAvIDIsIHB5IC0gaCAvIDIsIHcsIGgsIDYpO1xuICAgICAgICBjdHguZmlsbCgpO1xuICAgICAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAgICAgY3R4LmZpbGxTdHlsZSA9ICcjRjhGQUZDJztcbiAgICAgICAgY3R4LnRleHRBbGlnbiA9ICdjZW50ZXInO1xuICAgICAgICBjdHgudGV4dEJhc2VsaW5lID0gJ21pZGRsZSc7XG4gICAgICAgIGN0eC5maWxsVGV4dChsYWJlbCwgcHgsIHB5ICsgMC41KTtcbiAgICAgIH1cblxuICAgICAgY3R4LnJlc3RvcmUoKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGRyYXdUb2tlbkljb24oXG4gICAgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsXG4gICAgaWQ6IFRva2VuSWQsXG4gICAgeDogbnVtYmVyLFxuICAgIHk6IG51bWJlcixcbiAgICBzOiBudW1iZXIsXG4gICAgY29sb3I6IHN0cmluZyxcbiAgKTogdm9pZCB7XG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSBjb2xvcjtcbiAgICBjdHguZmlsbFN0eWxlID0gY29sb3I7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDEuODtcbiAgICBjdHgubGluZUNhcCA9ICdyb3VuZCc7XG4gICAgY3R4LmxpbmVKb2luID0gJ3JvdW5kJztcblxuICAgIGlmIChpZCA9PT0gJ2xpZ2h0Jykge1xuICAgICAgLy8gU3VuYnVyc3QgaWNvblxuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYyh4LCB5LCBzICogMC40OCwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgODsgaSsrKSB7XG4gICAgICAgIGNvbnN0IGEgPSAoaSAvIDgpICogTWF0aC5QSSAqIDI7XG4gICAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgICAgY3R4Lm1vdmVUbyh4ICsgTWF0aC5jb3MoYSkgKiBzICogMC43MiwgeSArIE1hdGguc2luKGEpICogcyAqIDAuNzIpO1xuICAgICAgICBjdHgubGluZVRvKHggKyBNYXRoLmNvcyhhKSAqIHMgKiAxLjA1LCB5ICsgTWF0aC5zaW4oYSkgKiBzICogMS4wNSk7XG4gICAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgIH1cbiAgICB9IGVsc2UgaWYgKGlkID09PSAnbWVhbCcpIHtcbiAgICAgIC8vIEJvd2wgd2l0aCB3YXJtIHN0ZWFtXG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKHgsIHkgKyBzICogMC4xLCBzICogMC43OCwgMCwgTWF0aC5QSSwgZmFsc2UpO1xuICAgICAgY3R4LmNsb3NlUGF0aCgpO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5tb3ZlVG8oeCAtIHMgKiAwLjg1LCB5ICsgcyAqIDAuMSk7XG4gICAgICBjdHgubGluZVRvKHggKyBzICogMC44NSwgeSArIHMgKiAwLjEpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4Lm1vdmVUbyh4IC0gcyAqIDAuMjUsIHkgLSBzICogMC4yNSk7XG4gICAgICBjdHgubGluZVRvKHggLSBzICogMC4yNSwgeSAtIHMgKiAwLjY1KTtcbiAgICAgIGN0eC5tb3ZlVG8oeCArIHMgKiAwLjI1LCB5IC0gcyAqIDAuMjUpO1xuICAgICAgY3R4LmxpbmVUbyh4ICsgcyAqIDAuMjUsIHkgLSBzICogMC42NSk7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgfSBlbHNlIGlmIChpZCA9PT0gJ2NhZmZlaW5lJykge1xuICAgICAgLy8gQ29mZmVlIG11Z1xuICAgICAgY3R4LnN0cm9rZVJlY3QoeCAtIHMgKiAwLjU1LCB5IC0gcyAqIDAuMzUsIHMgKiAwLjksIHMgKiAwLjk1KTtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMoeCArIHMgKiAwLjM4LCB5ICsgcyAqIDAuMDgsIHMgKiAwLjMyLCAtTWF0aC5QSSAvIDIsIE1hdGguUEkgLyAyKTtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5tb3ZlVG8oeCAtIHMgKiAwLjI1LCB5IC0gcyAqIDAuNjIpO1xuICAgICAgY3R4LmxpbmVUbyh4IC0gcyAqIDAuMSwgeSAtIHMgKiAwLjkyKTtcbiAgICAgIGN0eC5tb3ZlVG8oeCArIHMgKiAwLjE1LCB5IC0gcyAqIDAuNjIpO1xuICAgICAgY3R4LmxpbmVUbyh4ICsgcyAqIDAuMywgeSAtIHMgKiAwLjkyKTtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICB9IGVsc2Uge1xuICAgICAgLy8gU21hcnRwaG9uZSBzY3JlZW5cbiAgICAgIHRoaXMucm91bmRSZWN0KGN0eCwgeCAtIHMgKiAwLjQ4LCB5IC0gcyAqIDAuNzgsIHMgKiAwLjk2LCBzICogMS41NiwgMi41KTtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBjb2xvcjtcbiAgICAgIGN0eC5nbG9iYWxBbHBoYSAqPSAwLjQ1O1xuICAgICAgY3R4LmZpbGxSZWN0KHggLSBzICogMC4zMiwgeSAtIHMgKiAwLjUyLCBzICogMC42NCwgcyAqIDAuOTIpO1xuICAgICAgY3R4Lmdsb2JhbEFscGhhID0gMTtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMoeCwgeSArIHMgKiAwLjU2LCAxLjMsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgfVxuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIHJvdW5kUmVjdChcbiAgICBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCxcbiAgICB4OiBudW1iZXIsXG4gICAgeTogbnVtYmVyLFxuICAgIHc6IG51bWJlcixcbiAgICBoOiBudW1iZXIsXG4gICAgcjogbnVtYmVyLFxuICApOiB2b2lkIHtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbyh4ICsgciwgeSk7XG4gICAgY3R4LmFyY1RvKHggKyB3LCB5LCB4ICsgdywgeSArIGgsIHIpO1xuICAgIGN0eC5hcmNUbyh4ICsgdywgeSArIGgsIHgsIHkgKyBoLCByKTtcbiAgICBjdHguYXJjVG8oeCwgeSArIGgsIHgsIHksIHIpO1xuICAgIGN0eC5hcmNUbyh4LCB5LCB4ICsgdywgeSwgcik7XG4gICAgY3R4LmNsb3NlUGF0aCgpO1xuICB9XG59XG4iLCAiaW1wb3J0IHR5cGUgeyBTY2VuYXJpb0NvbmZpZyB9IGZyb20gJy4uL3R5cGVzJztcblxuZXhwb3J0IGNvbnN0IFNDRU5BUklPUzogU2NlbmFyaW9Db25maWdbXSA9IFtcbiAge1xuICAgIGlkOiAnc2hpZnRlZF9jbG9jaycsXG4gICAgaW5kZXg6IDAsXG4gICAgdGl0bGU6ICdTaGlmdGVkIENsb2NrJyxcbiAgICBzdWJ0aXRsZTogJ1NjZW5hcmlvIDEgXHUwMEI3IE1vcm5pbmcgUmVzZXQnLFxuICAgIGJyaWVmaW5nOlxuICAgICAgJ1lvdXIgaW50ZXJuYWwgU0NOIGNsb2NrIGRyaWZ0ZWQgMi41IGhvdXJzIGxhdGUuIEFuY2hvciBtb3JuaW5nIGJsdWUtc2t5IGxpZ2h0IG5lYXIgc3VucmlzZSwgdGltZSBjYWZmZWluZSBzbyBpdHMgNS41aCBoYWxmLWxpZmUgY2xlYXJzIGJlZm9yZSBkdXNrLCBhbmQgZmluaXNoIGRpbm5lciBlYXJseS4nLFxuICAgIGluaXRpYWxQaGFzZU9mZnNldDogMi41LFxuICAgIGluaXRpYWxTb2NpYWxKZXRMYWc6IDE0LFxuICAgIG1heERheXM6IDQsXG4gICAgc3VucmlzZUhvdXI6IDYuNSxcbiAgICBzdW5zZXRIb3VyOiAxOS4wLFxuICAgIHRhcmdldFBlYWtTdGFydDogOS4wLFxuICAgIHRhcmdldFBlYWtFbmQ6IDEzLjAsXG4gICAgdGFyZ2V0U2xlZXBTdGFydDogMjIuNSxcbiAgICB0YXJnZXRTbGVlcEVuZDogNi41LFxuICAgIGdvYWxBbGlnbm1lbnQ6IDgyLFxuICAgIGdvYWxTbGVlcFF1YWxpdHk6IDc4LFxuICAgIGdvYWxDb2duaXRpdmU6IDc4LFxuICAgIGRlZmF1bHRTY2hlZHVsZToge1xuICAgICAgbGlnaHRIb3VyOiA5LjUsXG4gICAgICBtZWFsSG91cjogMjEuMCxcbiAgICAgIGNhZmZlaW5lSG91cjogMTUuNSxcbiAgICAgIGNhZmZlaW5lRW5hYmxlZDogdHJ1ZSxcbiAgICAgIHBob25lSG91cjogMjMuNSxcbiAgICAgIHBob25lRW5hYmxlZDogZmFsc2UsXG4gICAgfSxcbiAgICBwaG9uZUhhemFyZFdhcm5pbmc6IGZhbHNlLFxuICB9LFxuICB7XG4gICAgaWQ6ICd0cmFuc2F0bGFudGljX2pldGxhZycsXG4gICAgaW5kZXg6IDEsXG4gICAgdGl0bGU6ICdUcmFuc2F0bGFudGljIEpldCBMYWcnLFxuICAgIHN1YnRpdGxlOiAnU2NlbmFyaW8gMiBcdTAwQjcgRWFzdHdhcmQgQ3Jvc3NpbmcnLFxuICAgIGJyaWVmaW5nOlxuICAgICAgJ1lvdSBsYW5kZWQgNS41IGhvdXJzIGJlaGluZCBsb2NhbCBzdW5yaXNlIHdpdGggZWxldmF0ZWQgc29jaWFsIGpldCBsYWcuIFN0ZXAgbW9ybmluZyBsaWdodCBzdGVhZGlseSB0b3dhcmQgZGF3biB3aXRob3V0IG92ZXItc2hpZnRpbmcsIGFuZCBwcm90ZWN0IHlvdXIgbWVsYXRvbmluIGhvcml6b24uJyxcbiAgICBpbml0aWFsUGhhc2VPZmZzZXQ6IDUuNSxcbiAgICBpbml0aWFsU29jaWFsSmV0TGFnOiAzNCxcbiAgICBtYXhEYXlzOiA1LFxuICAgIHN1bnJpc2VIb3VyOiA2LjI1LFxuICAgIHN1bnNldEhvdXI6IDE5LjI1LFxuICAgIHRhcmdldFBlYWtTdGFydDogOS4wLFxuICAgIHRhcmdldFBlYWtFbmQ6IDEzLjUsXG4gICAgdGFyZ2V0U2xlZXBTdGFydDogMjIuNSxcbiAgICB0YXJnZXRTbGVlcEVuZDogNi4yNSxcbiAgICBnb2FsQWxpZ25tZW50OiA4MixcbiAgICBnb2FsU2xlZXBRdWFsaXR5OiA3OCxcbiAgICBnb2FsQ29nbml0aXZlOiA4MCxcbiAgICBkZWZhdWx0U2NoZWR1bGU6IHtcbiAgICAgIGxpZ2h0SG91cjogMTEuMCxcbiAgICAgIG1lYWxIb3VyOiAyMS41LFxuICAgICAgY2FmZmVpbmVIb3VyOiAxNi4wLFxuICAgICAgY2FmZmVpbmVFbmFibGVkOiB0cnVlLFxuICAgICAgcGhvbmVIb3VyOiAwLjI1LFxuICAgICAgcGhvbmVFbmFibGVkOiBmYWxzZSxcbiAgICB9LFxuICAgIHBob25lSGF6YXJkV2FybmluZzogZmFsc2UsXG4gIH0sXG4gIHtcbiAgICBpZDogJ21pZG5pZ2h0X3NjcmVlbicsXG4gICAgaW5kZXg6IDIsXG4gICAgdGl0bGU6ICdNaWRuaWdodCBTY3JlZW4gSGFiaXQnLFxuICAgIHN1YnRpdGxlOiAnU2NlbmFyaW8gMyBcdTAwQjcgQmx1ZS1MaWdodCBIYXphcmQnLFxuICAgIGJyaWVmaW5nOlxuICAgICAgJ0xhdGUtbmlnaHQgcGhvbmUgZ2xhcmUgaXMgdHJpY2tpbmcgeW91ciByZXRpbmFsIGNlbGxzIGludG8gZGVsYXlpbmcgbWVsYXRvbmluIG9uc2V0IGV2ZXJ5IG5pZ2h0LiBDdXJiIHRoZSBtaWRuaWdodCBzY3JlZW4sIHB1bGwgbW9ybmluZyBwaG90b25zIHRvIHN1bnJpc2UsIGFuZCByZXN0b3JlIGRlZXAgc2xlZXAuJyxcbiAgICBpbml0aWFsUGhhc2VPZmZzZXQ6IDMuNSxcbiAgICBpbml0aWFsU29jaWFsSmV0TGFnOiAyOCxcbiAgICBtYXhEYXlzOiA1LFxuICAgIHN1bnJpc2VIb3VyOiA2LjUsXG4gICAgc3Vuc2V0SG91cjogMTkuMCxcbiAgICB0YXJnZXRQZWFrU3RhcnQ6IDguNSxcbiAgICB0YXJnZXRQZWFrRW5kOiAxMi41LFxuICAgIHRhcmdldFNsZWVwU3RhcnQ6IDIyLjAsXG4gICAgdGFyZ2V0U2xlZXBFbmQ6IDYuMjUsXG4gICAgZ29hbEFsaWdubWVudDogODUsXG4gICAgZ29hbFNsZWVwUXVhbGl0eTogODIsXG4gICAgZ29hbENvZ25pdGl2ZTogODIsXG4gICAgZGVmYXVsdFNjaGVkdWxlOiB7XG4gICAgICBsaWdodEhvdXI6IDEwLjAsXG4gICAgICBtZWFsSG91cjogMjEuNzUsXG4gICAgICBjYWZmZWluZUhvdXI6IDE2LjUsXG4gICAgICBjYWZmZWluZUVuYWJsZWQ6IHRydWUsXG4gICAgICBwaG9uZUhvdXI6IDIzLjUsXG4gICAgICBwaG9uZUVuYWJsZWQ6IHRydWUsXG4gICAgfSxcbiAgICBwaG9uZUhhemFyZFdhcm5pbmc6IHRydWUsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2Rhd25fbmF2aWdhdG9yJyxcbiAgICBpbmRleDogMyxcbiAgICB0aXRsZTogJ0Rhd24gTmF2aWdhdG9yJyxcbiAgICBzdWJ0aXRsZTogJ1NjZW5hcmlvIDQgXHUwMEI3IEVhcmx5LVNoaWZ0IE1hc3RlcnknLFxuICAgIGJyaWVmaW5nOlxuICAgICAgJ1lvdXIgY2xvY2sgaXMgcnVubmluZyAzLjc1IGhvdXJzIHRvbyBlYXJseSB3aXRoIGxpbmdlcmluZyBzb2NpYWwgamV0IGxhZy4gVXNlIGNhbGlicmF0ZWQgZGF5bGlnaHQsIGFmdGVybm9vbiBsaWdodCBmcmFtaW5nLCBhbmQgcHJlY2lzaW9uIG1lYWwgJiBjYWZmZWluZSB0aW1pbmcgdG8gbG9jayBpbnRvIHBlYWsgaGFybW9ueS4nLFxuICAgIGluaXRpYWxQaGFzZU9mZnNldDogLTMuNzUsXG4gICAgaW5pdGlhbFNvY2lhbEpldExhZzogMzAsXG4gICAgbWF4RGF5czogNSxcbiAgICBzdW5yaXNlSG91cjogNi41LFxuICAgIHN1bnNldEhvdXI6IDE5LjUsXG4gICAgdGFyZ2V0UGVha1N0YXJ0OiA5LjUsXG4gICAgdGFyZ2V0UGVha0VuZDogMTMuNSxcbiAgICB0YXJnZXRTbGVlcFN0YXJ0OiAyMi41LFxuICAgIHRhcmdldFNsZWVwRW5kOiA2LjUsXG4gICAgZ29hbEFsaWdubWVudDogODYsXG4gICAgZ29hbFNsZWVwUXVhbGl0eTogODQsXG4gICAgZ29hbENvZ25pdGl2ZTogODQsXG4gICAgZGVmYXVsdFNjaGVkdWxlOiB7XG4gICAgICBsaWdodEhvdXI6IDQuNSxcbiAgICAgIG1lYWxIb3VyOiAyMS41LFxuICAgICAgY2FmZmVpbmVIb3VyOiAxNS4wLFxuICAgICAgY2FmZmVpbmVFbmFibGVkOiB0cnVlLFxuICAgICAgcGhvbmVIb3VyOiAyMy43NSxcbiAgICAgIHBob25lRW5hYmxlZDogdHJ1ZSxcbiAgICB9LFxuICAgIHBob25lSGF6YXJkV2FybmluZzogdHJ1ZSxcbiAgfSxcbl07XG4iLCAiaW1wb3J0IHsgbG9hZFN0YXRlLCByZWdpc3RlckF1dG9TYXZlLCBzYXZlU3RhdGUgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcbmltcG9ydCB7IFNvdW5kc2NhcGUgfSBmcm9tICcuL2F1ZGlvL3NvdW5kc2NhcGUnO1xuaW1wb3J0IHtcbiAgRGlhbFJlbmRlcmVyLFxuICBhbmdsZVRvSG91cixcbiAgdHlwZSBEaWFsR2VvbWV0cnksXG4gIHR5cGUgUGhvdG9uUGFydGljbGUsXG4gIHR5cGUgUmlwcGxlUHVsc2UsXG59IGZyb20gJy4vcmVuZGVyL2RpYWxSZW5kZXJlcic7XG5pbXBvcnQge1xuICBldmFsdWF0ZURheSxcbiAgZm9ybWF0SG91cjI0LFxuICBmb3JtYXRQaGFzZU9mZnNldCxcbiAgc2lnbmVkSG91ckRpZmYsXG4gIHNuYXBRdWFydGVySG91cixcbiAgd3JhcEhvdXIsXG59IGZyb20gJy4vc2ltL2NpcmNhZGlhbic7XG5pbXBvcnQgeyBTQ0VOQVJJT1MgfSBmcm9tICcuL3NpbS9zY2VuYXJpb3MnO1xuaW1wb3J0IHR5cGUge1xuICBEYWlseVNjaGVkdWxlLFxuICBEYXlNZXRyaWNzLFxuICBHYW1lU2NyZWVuLFxuICBTYXZlZFByb2dyZXNzLFxuICBTY2VuYXJpb0NvbmZpZyxcbiAgVG9rZW5JZCxcbn0gZnJvbSAnLi90eXBlcyc7XG5cbmNvbnN0IERFRkFVTFRfUFJPR1JFU1M6IFNhdmVkUHJvZ3Jlc3MgPSB7XG4gIHNjaGVtYVZlcnNpb246IDEsXG4gIHVubG9ja2VkU2NlbmFyaW9JbmRleDogMCxcbiAgYmVzdFNjb3Jlczoge30sXG4gIGJlc3RTdGFyczoge30sXG4gIHRvdGFsU2NvcmU6IDAsXG4gIG11dGVkOiBmYWxzZSxcbn07XG5cbmNvbnN0IFRPS0VOX0lORk86IFJlY29yZDxUb2tlbklkLCB7IG5hbWU6IHN0cmluZzsgaGludDogc3RyaW5nOyB0b2dnbGVhYmxlOiBib29sZWFuIH0+ID0ge1xuICBsaWdodDoge1xuICAgIG5hbWU6ICdNb3JuaW5nIExpZ2h0JyxcbiAgICBoaW50OiAnQmx1ZS1za3kgcGhvdG9ucyByZXNldCBTQ04gJiBzdGFydCB0aGUgMTRoIG1lbGF0b25pbiBjb3VudGRvd24uJyxcbiAgICB0b2dnbGVhYmxlOiBmYWxzZSxcbiAgfSxcbiAgbWVhbDoge1xuICAgIG5hbWU6ICdMYXN0IE1lYWwnLFxuICAgIGhpbnQ6ICdGaW5pc2ggZGlubmVyIDNoKyBiZWZvcmUgc2xlZXAgdG8gYXZvaWQgcGVyaXBoZXJhbCBjbG9jayBkcmlmdC4nLFxuICAgIHRvZ2dsZWFibGU6IGZhbHNlLFxuICB9LFxuICBjYWZmZWluZToge1xuICAgIG5hbWU6ICdDYWZmZWluZScsXG4gICAgaGludDogJzUuNWggaGFsZi1saWZlLiBDbGVhciBiZWZvcmUgbWVsYXRvbmluIG9uc2V0IHRvIHByb3RlY3QgZGVlcCBzbGVlcC4nLFxuICAgIHRvZ2dsZWFibGU6IHRydWUsXG4gIH0sXG4gIHBob25lOiB7XG4gICAgbmFtZTogJ05pZ2h0IFBob25lJyxcbiAgICBoaW50OiAnTWlkbmlnaHQgYmx1ZSBnbGFyZSB0cmlja3MgcmV0aW5hbCBjZWxscyAmIGRlbGF5cyBtZWxhdG9uaW4gb25zZXQuJyxcbiAgICB0b2dnbGVhYmxlOiB0cnVlLFxuICB9LFxufTtcblxuY2xhc3MgTWVsYXRvbmluSG9yaXpvbkdhbWUge1xuICBwcml2YXRlIGNhbnZhczogSFRNTENhbnZhc0VsZW1lbnQ7XG4gIHByaXZhdGUgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQ7XG4gIHByaXZhdGUgcmVuZGVyZXIgPSBuZXcgRGlhbFJlbmRlcmVyKCk7XG4gIHByaXZhdGUgc291bmQgPSBuZXcgU291bmRzY2FwZSgpO1xuXG4gIHByaXZhdGUgd2lkdGggPSAxMjgwO1xuICBwcml2YXRlIGhlaWdodCA9IDcyMDtcbiAgcHJpdmF0ZSBkcHIgPSAxO1xuICBwcml2YXRlIGdlbzogRGlhbEdlb21ldHJ5O1xuXG4gIHByaXZhdGUgc2NyZWVuOiBHYW1lU2NyZWVuID0gJ3RpdGxlJztcbiAgcHJpdmF0ZSBzY2VuYXJpb0luZGV4ID0gMDtcbiAgcHJpdmF0ZSBzY2VuYXJpbzogU2NlbmFyaW9Db25maWcgPSBTQ0VOQVJJT1NbMF07XG4gIHByaXZhdGUgZGF5ID0gMTtcbiAgcHJpdmF0ZSBzY29yZSA9IDA7XG4gIHByaXZhdGUgcGhhc2VPZmZzZXQgPSBTQ0VOQVJJT1NbMF0uaW5pdGlhbFBoYXNlT2Zmc2V0O1xuICBwcml2YXRlIHNvY2lhbEpldExhZyA9IFNDRU5BUklPU1swXS5pbml0aWFsU29jaWFsSmV0TGFnO1xuICBwcml2YXRlIHByZXZpb3VzTGlnaHRIb3VyOiBudW1iZXIgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBzY2hlZHVsZTogRGFpbHlTY2hlZHVsZSA9IHsgLi4uU0NFTkFSSU9TWzBdLmRlZmF1bHRTY2hlZHVsZSB9O1xuICBwcml2YXRlIG1ldHJpY3M6IERheU1ldHJpY3M7XG5cbiAgcHJpdmF0ZSBzZWxlY3RlZFRva2VuOiBUb2tlbklkID0gJ2xpZ2h0JztcbiAgcHJpdmF0ZSBkcmFnZ2luZ1Rva2VuOiBUb2tlbklkIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgaG92ZXJlZFRva2VuOiBUb2tlbklkIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgYWN0aXZlUG9pbnRlcklkOiBudW1iZXIgfCBudWxsID0gbnVsbDtcblxuICBwcml2YXRlIHNpbXVsYXRpbmcgPSBmYWxzZTtcbiAgcHJpdmF0ZSBzaW1Ib3VyID0gNS4wO1xuICBwcml2YXRlIHNpbUVsYXBzZWRIb3VycyA9IDA7XG4gIHByaXZhdGUgcGhvdG9uRXZlbnRGaXJlZCA9IGZhbHNlO1xuICBwcml2YXRlIHBob25lRXZlbnRGaXJlZCA9IGZhbHNlO1xuXG4gIHByaXZhdGUgcGF1c2VkID0gZmFsc2U7XG4gIHByaXZhdGUgdGltZVNlYyA9IDA7XG4gIHByaXZhdGUgbGFzdFJhZk1zID0gMDtcbiAgcHJpdmF0ZSByYWZJZCA9IDA7XG4gIHByaXZhdGUgZ2FtZXBhZENvb2xkb3duID0gMDtcblxuICBwcml2YXRlIHBob3RvbnM6IFBob3RvblBhcnRpY2xlW10gPSBbXTtcbiAgcHJpdmF0ZSByaXBwbGVzOiBSaXBwbGVQdWxzZVtdID0gW107XG5cbiAgcHJpdmF0ZSBwcm9ncmVzczogU2F2ZWRQcm9ncmVzcyA9IHsgLi4uREVGQVVMVF9QUk9HUkVTUyB9O1xuICBwcml2YXRlIHVuc3ViQXV0b1NhdmU6ICgoKSA9PiB2b2lkKSB8IG51bGwgPSBudWxsO1xuXG4gIC8vIERPTSBlbGVtZW50c1xuICBwcml2YXRlIGVsVGl0bGVPdmVybGF5ITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxIdWQhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbE1vZGFsT3ZlcmxheSE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVsTW9kYWxUaXRsZSE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVsTW9kYWxTdWJ0aXRsZSE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVsTW9kYWxTdGF0cyE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVsTW9kYWxJbnNpZ2h0cyE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVsTW9kYWxQcmltYXJ5QnRuITogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgZWxNb2RhbFNlY29uZGFyeUJ0biE6IEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIHByaXZhdGUgZWxTY2VuYXJpb05hbWUhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbERheUJhZGdlITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxBbGlnbm1lbnRWYWwhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbEFsaWdubWVudEJhciE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVsQ29nbml0aXZlVmFsITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxDb2duaXRpdmVCYXIhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbFNsZWVwVmFsITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxTbGVlcEJhciE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVsSmV0TGFnVmFsITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxKZXRMYWdCYXIhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbEpldExhZ0VmZmVjdCE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVsVG9rZW5UaXRsZSE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVsVG9rZW5UaW1lITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxUb2tlbkhpbnQhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbFRva2VuU2xpZGVyITogSFRNTElucHV0RWxlbWVudDtcbiAgcHJpdmF0ZSBlbFRva2VuVG9nZ2xlQnRuITogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgZWxSdW5EYXlCdG4hOiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBlbE11dGVCdG4hOiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBlbEJyaWVmaW5nVGV4dCE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVsU2NlbmFyaW9QaWxscyE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVsVG9rZW5CdXR0b25zITogTm9kZUxpc3RPZjxIVE1MQnV0dG9uRWxlbWVudD47XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgY29uc3QgY2FudmFzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2dhbWUtY2FudmFzJykgYXMgSFRNTENhbnZhc0VsZW1lbnQgfCBudWxsO1xuICAgIGlmICghY2FudmFzKSB0aHJvdyBuZXcgRXJyb3IoJ01pc3NpbmcgI2dhbWUtY2FudmFzJyk7XG4gICAgY29uc3QgY3R4ID0gY2FudmFzLmdldENvbnRleHQoJzJkJyk7XG4gICAgaWYgKCFjdHgpIHRocm93IG5ldyBFcnJvcignVW5hYmxlIHRvIGFjcXVpcmUgMkQgY29udGV4dCcpO1xuXG4gICAgdGhpcy5jYW52YXMgPSBjYW52YXM7XG4gICAgdGhpcy5jdHggPSBjdHg7XG5cbiAgICB0aGlzLm1ldHJpY3MgPSBldmFsdWF0ZURheShcbiAgICAgIHRoaXMuc2NlbmFyaW8sXG4gICAgICB0aGlzLnNjaGVkdWxlLFxuICAgICAgdGhpcy5waGFzZU9mZnNldCxcbiAgICAgIHRoaXMuc29jaWFsSmV0TGFnLFxuICAgICAgdGhpcy5wcmV2aW91c0xpZ2h0SG91cixcbiAgICApO1xuICAgIHRoaXMuZ2VvID0gdGhpcy5yZW5kZXJlci5jb21wdXRlR2VvbWV0cnkoMTI4MCwgNzIwLCA2NDAsIDM2MCwgMjYwKTtcblxuICAgIHRoaXMuYmluZERvbSgpO1xuICAgIHRoaXMuYmluZEV2ZW50cygpO1xuICAgIHRoaXMucmVnaXN0ZXJXaW5kb3dIYW5kbGUoKTtcbiAgICB0aGlzLmhhbmRsZVJlc2l6ZSgpO1xuICAgIHRoaXMudXBkYXRlVUkoKTtcbiAgICB0aGlzLmh5ZHJhdGVTYXZlKCk7XG5cbiAgICBkb2N1bWVudC5mb250cz8ucmVhZHk/LnRoZW4oKCkgPT4ge1xuICAgICAgdGhpcy5yZW5kZXJGcmFtZSgpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5sYXN0UmFmTXMgPSBwZXJmb3JtYW5jZS5ub3coKTtcbiAgICB0aGlzLnJhZklkID0gcmVxdWVzdEFuaW1hdGlvbkZyYW1lKHRoaXMubG9vcCk7XG4gIH1cblxuICBwcml2YXRlIGJpbmREb20oKTogdm9pZCB7XG4gICAgY29uc3QgcSA9IDxUIGV4dGVuZHMgSFRNTEVsZW1lbnQ+KGlkOiBzdHJpbmcpOiBUID0+IHtcbiAgICAgIGNvbnN0IGVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoaWQpIGFzIFQgfCBudWxsO1xuICAgICAgaWYgKCFlbCkgdGhyb3cgbmV3IEVycm9yKGBNaXNzaW5nIERPTSBlbGVtZW50ICMke2lkfWApO1xuICAgICAgcmV0dXJuIGVsO1xuICAgIH07XG5cbiAgICB0aGlzLmVsVGl0bGVPdmVybGF5ID0gcSgndGl0bGUtb3ZlcmxheScpO1xuICAgIHRoaXMuZWxIdWQgPSBxKCdodWQtbGF5ZXInKTtcbiAgICB0aGlzLmVsTW9kYWxPdmVybGF5ID0gcSgnbW9kYWwtb3ZlcmxheScpO1xuICAgIHRoaXMuZWxNb2RhbFRpdGxlID0gcSgnbW9kYWwtdGl0bGUnKTtcbiAgICB0aGlzLmVsTW9kYWxTdWJ0aXRsZSA9IHEoJ21vZGFsLXN1YnRpdGxlJyk7XG4gICAgdGhpcy5lbE1vZGFsU3RhdHMgPSBxKCdtb2RhbC1zdGF0cycpO1xuICAgIHRoaXMuZWxNb2RhbEluc2lnaHRzID0gcSgnbW9kYWwtaW5zaWdodHMnKTtcbiAgICB0aGlzLmVsTW9kYWxQcmltYXJ5QnRuID0gcSgnbW9kYWwtcHJpbWFyeS1idG4nKTtcbiAgICB0aGlzLmVsTW9kYWxTZWNvbmRhcnlCdG4gPSBxKCdtb2RhbC1zZWNvbmRhcnktYnRuJyk7XG5cbiAgICB0aGlzLmVsU2NlbmFyaW9OYW1lID0gcSgnaHVkLXNjZW5hcmlvLW5hbWUnKTtcbiAgICB0aGlzLmVsRGF5QmFkZ2UgPSBxKCdodWQtZGF5LWJhZGdlJyk7XG4gICAgdGhpcy5lbEFsaWdubWVudFZhbCA9IHEoJ21ldHJpYy1hbGlnbm1lbnQtdmFsJyk7XG4gICAgdGhpcy5lbEFsaWdubWVudEJhciA9IHEoJ21ldHJpYy1hbGlnbm1lbnQtYmFyJyk7XG4gICAgdGhpcy5lbENvZ25pdGl2ZVZhbCA9IHEoJ21ldHJpYy1jb2duaXRpdmUtdmFsJyk7XG4gICAgdGhpcy5lbENvZ25pdGl2ZUJhciA9IHEoJ21ldHJpYy1jb2duaXRpdmUtYmFyJyk7XG4gICAgdGhpcy5lbFNsZWVwVmFsID0gcSgnbWV0cmljLXNsZWVwLXZhbCcpO1xuICAgIHRoaXMuZWxTbGVlcEJhciA9IHEoJ21ldHJpYy1zbGVlcC1iYXInKTtcbiAgICB0aGlzLmVsSmV0TGFnVmFsID0gcSgnbWV0cmljLWpldGxhZy12YWwnKTtcbiAgICB0aGlzLmVsSmV0TGFnQmFyID0gcSgnbWV0cmljLWpldGxhZy1iYXInKTtcbiAgICB0aGlzLmVsSmV0TGFnRWZmZWN0ID0gcSgnbWV0cmljLWpldGxhZy1lZmZlY3QnKTtcblxuICAgIHRoaXMuZWxUb2tlblRpdGxlID0gcSgndG9rZW4tY3RybC10aXRsZScpO1xuICAgIHRoaXMuZWxUb2tlblRpbWUgPSBxKCd0b2tlbi1jdHJsLXRpbWUnKTtcbiAgICB0aGlzLmVsVG9rZW5IaW50ID0gcSgndG9rZW4tY3RybC1oaW50Jyk7XG4gICAgdGhpcy5lbFRva2VuU2xpZGVyID0gcSgndG9rZW4tc2xpZGVyJyk7XG4gICAgdGhpcy5lbFRva2VuVG9nZ2xlQnRuID0gcSgndG9rZW4tdG9nZ2xlLWJ0bicpO1xuICAgIHRoaXMuZWxSdW5EYXlCdG4gPSBxKCdydW4tZGF5LWJ0bicpO1xuICAgIHRoaXMuZWxNdXRlQnRuID0gcSgnbXV0ZS1idG4nKTtcbiAgICB0aGlzLmVsQnJpZWZpbmdUZXh0ID0gcSgnaHVkLWJyaWVmaW5nJyk7XG4gICAgdGhpcy5lbFNjZW5hcmlvUGlsbHMgPSBxKCd0aXRsZS1zY2VuYXJpb3MnKTtcbiAgICB0aGlzLmVsVG9rZW5CdXR0b25zID0gZG9jdW1lbnQucXVlcnlTZWxlY3RvckFsbDxIVE1MQnV0dG9uRWxlbWVudD4oJ1tkYXRhLXRva2VuLXNlbGVjdF0nKTtcbiAgfVxuXG4gIHByaXZhdGUgYmluZEV2ZW50cygpOiB2b2lkIHtcbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigncmVzaXplJywgdGhpcy5oYW5kbGVSZXNpemUpO1xuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgdGhpcy5oYW5kbGVLZXlEb3duKTtcblxuICAgIC8vIFN0YXJ0IENUQSBvbiBUaXRsZSBzY3JlZW5cbiAgICBjb25zdCBzdGFydEJ0biA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdGFydC1idG4nKTtcbiAgICBzdGFydEJ0bj8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLnNvdW5kLnVubG9jaygpO1xuICAgICAgdGhpcy5zdGFydFNjZW5hcmlvKHRoaXMuc2NlbmFyaW9JbmRleCk7XG4gICAgfSk7XG5cbiAgICAvLyBTY2VuYXJpbyBzZWxlY3RvciBwaWxscyBvbiBUaXRsZSBzY3JlZW5cbiAgICB0aGlzLnJlbmRlclNjZW5hcmlvUGlsbHMoKTtcblxuICAgIC8vIFBvaW50ZXIgaW50ZXJhY3Rpb24gZGlyZWN0bHkgb24gdGhlIDI0aCBkaWFsIGNhbnZhc1xuICAgIHRoaXMuY2FudmFzLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgdGhpcy5oYW5kbGVQb2ludGVyRG93bik7XG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJtb3ZlJywgdGhpcy5oYW5kbGVQb2ludGVyTW92ZSk7XG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJ1cCcsIHRoaXMuaGFuZGxlUG9pbnRlclVwKTtcbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmNhbmNlbCcsIHRoaXMuaGFuZGxlUG9pbnRlclVwKTtcblxuICAgIC8vIFRva2VuIHNlbGVjdG9yIGJ1dHRvbnNcbiAgICB0aGlzLmVsVG9rZW5CdXR0b25zLmZvckVhY2goKGJ0bikgPT4ge1xuICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICB0aGlzLnNvdW5kLnVubG9jaygpO1xuICAgICAgICBjb25zdCBpZCA9IGJ0bi5kYXRhc2V0LnRva2VuU2VsZWN0IGFzIFRva2VuSWQgfCB1bmRlZmluZWQ7XG4gICAgICAgIGlmIChpZCkge1xuICAgICAgICAgIHRoaXMuc2VsZWN0ZWRUb2tlbiA9IGlkO1xuICAgICAgICAgIHRoaXMuc291bmQucGxheURpYWxUaWNrKDAuMyk7XG4gICAgICAgICAgdGhpcy51cGRhdGVVSSgpO1xuICAgICAgICB9XG4gICAgICB9KTtcbiAgICB9KTtcblxuICAgIC8vIEZpbmUtdHVuZSBzdGVwIGJ1dHRvbnMgJiBzbGlkZXJcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3RlcC1taW51cy1idG4nKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLnNvdW5kLnVubG9jaygpO1xuICAgICAgdGhpcy5udWRnZVNlbGVjdGVkVG9rZW4oLTAuMjUpO1xuICAgIH0pO1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdGVwLXBsdXMtYnRuJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5zb3VuZC51bmxvY2soKTtcbiAgICAgIHRoaXMubnVkZ2VTZWxlY3RlZFRva2VuKDAuMjUpO1xuICAgIH0pO1xuICAgIHRoaXMuZWxUb2tlblNsaWRlci5hZGRFdmVudExpc3RlbmVyKCdpbnB1dCcsICgpID0+IHtcbiAgICAgIHRoaXMuc291bmQudW5sb2NrKCk7XG4gICAgICBjb25zdCB2YWwgPSBwYXJzZUZsb2F0KHRoaXMuZWxUb2tlblNsaWRlci52YWx1ZSk7XG4gICAgICB0aGlzLnNldFRva2VuSG91cih0aGlzLnNlbGVjdGVkVG9rZW4sIHZhbCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmVsVG9rZW5Ub2dnbGVCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLnNvdW5kLnVubG9jaygpO1xuICAgICAgaWYgKHRoaXMuc2VsZWN0ZWRUb2tlbiA9PT0gJ2NhZmZlaW5lJyB8fCB0aGlzLnNlbGVjdGVkVG9rZW4gPT09ICdwaG9uZScpIHtcbiAgICAgICAgdGhpcy50b2dnbGVUb2tlbih0aGlzLnNlbGVjdGVkVG9rZW4pO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgdGhpcy5lbFJ1bkRheUJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuc291bmQudW5sb2NrKCk7XG4gICAgICBpZiAodGhpcy5zaW11bGF0aW5nKSB7XG4gICAgICAgIHRoaXMuZmluaXNoRGF5U2ltdWxhdGlvbkltbWVkaWF0ZWx5KCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLnJ1bkRheSgpO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgdGhpcy5lbE11dGVCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBjb25zdCBtdXRlZCA9IHRoaXMuc291bmQudG9nZ2xlTXV0ZSgpO1xuICAgICAgdGhpcy5wcm9ncmVzcy5tdXRlZCA9IG11dGVkO1xuICAgICAgdGhpcy51cGRhdGVNdXRlTGFiZWwoKTtcbiAgICB9KTtcblxuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdtZW51LWJ0bicpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuc291bmQudW5sb2NrKCk7XG4gICAgICB0aGlzLnNjcmVlbiA9ICd0aXRsZSc7XG4gICAgICB0aGlzLnNpbXVsYXRpbmcgPSBmYWxzZTtcbiAgICAgIHRoaXMucmVuZGVyU2NlbmFyaW9QaWxscygpO1xuICAgICAgdGhpcy51cGRhdGVVSSgpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5lbE1vZGFsUHJpbWFyeUJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuc291bmQudW5sb2NrKCk7XG4gICAgICBpZiAodGhpcy5zY3JlZW4gPT09ICdzdW1tYXJ5Jykge1xuICAgICAgICB0aGlzLm5leHREYXkoKTtcbiAgICAgIH0gZWxzZSBpZiAodGhpcy5zY3JlZW4gPT09ICd2aWN0b3J5Jykge1xuICAgICAgICBjb25zdCBuZXh0SWR4ID0gKHRoaXMuc2NlbmFyaW9JbmRleCArIDEpICUgU0NFTkFSSU9TLmxlbmd0aDtcbiAgICAgICAgdGhpcy5zdGFydFNjZW5hcmlvKG5leHRJZHgpO1xuICAgICAgfSBlbHNlIGlmICh0aGlzLnNjcmVlbiA9PT0gJ2dhbWVvdmVyJykge1xuICAgICAgICB0aGlzLnN0YXJ0U2NlbmFyaW8odGhpcy5zY2VuYXJpb0luZGV4KTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIHRoaXMuZWxNb2RhbFNlY29uZGFyeUJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuc291bmQudW5sb2NrKCk7XG4gICAgICBpZiAodGhpcy5zY3JlZW4gPT09ICdzdW1tYXJ5Jykge1xuICAgICAgICB0aGlzLnN0YXJ0U2NlbmFyaW8odGhpcy5zY2VuYXJpb0luZGV4KTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMuc2NyZWVuID0gJ3RpdGxlJztcbiAgICAgICAgdGhpcy5yZW5kZXJTY2VuYXJpb1BpbGxzKCk7XG4gICAgICAgIHRoaXMudXBkYXRlVUkoKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgYXN5bmMgaHlkcmF0ZVNhdmUoKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IHNhdmVkID0gYXdhaXQgbG9hZFN0YXRlPFBhcnRpYWw8U2F2ZWRQcm9ncmVzcz4+KCdtZWxhdG9uaW5faG9yaXpvbl9zYXZlJywgREVGQVVMVF9QUk9HUkVTUyk7XG4gICAgICBpZiAoc2F2ZWQgJiYgdHlwZW9mIHNhdmVkID09PSAnb2JqZWN0Jykge1xuICAgICAgICB0aGlzLnByb2dyZXNzID0ge1xuICAgICAgICAgIC4uLkRFRkFVTFRfUFJPR1JFU1MsXG4gICAgICAgICAgLi4uc2F2ZWQsXG4gICAgICAgICAgdW5sb2NrZWRTY2VuYXJpb0luZGV4OiBOdW1iZXIuaXNGaW5pdGUoc2F2ZWQudW5sb2NrZWRTY2VuYXJpb0luZGV4KVxuICAgICAgICAgICAgPyBNYXRoLm1heCgwLCBNYXRoLm1pbihTQ0VOQVJJT1MubGVuZ3RoIC0gMSwgc2F2ZWQudW5sb2NrZWRTY2VuYXJpb0luZGV4ISkpXG4gICAgICAgICAgICA6IDAsXG4gICAgICAgICAgdG90YWxTY29yZTogTnVtYmVyLmlzRmluaXRlKHNhdmVkLnRvdGFsU2NvcmUpID8gc2F2ZWQudG90YWxTY29yZSEgOiAwLFxuICAgICAgICAgIGJlc3RTY29yZXM6IHNhdmVkLmJlc3RTY29yZXMgJiYgdHlwZW9mIHNhdmVkLmJlc3RTY29yZXMgPT09ICdvYmplY3QnID8geyAuLi5zYXZlZC5iZXN0U2NvcmVzIH0gOiB7fSxcbiAgICAgICAgICBiZXN0U3RhcnM6IHNhdmVkLmJlc3RTdGFycyAmJiB0eXBlb2Ygc2F2ZWQuYmVzdFN0YXJzID09PSAnb2JqZWN0JyA/IHsgLi4uc2F2ZWQuYmVzdFN0YXJzIH0gOiB7fSxcbiAgICAgICAgfTtcbiAgICAgICAgdGhpcy5yZW5kZXJTY2VuYXJpb1BpbGxzKCk7XG4gICAgICB9XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBTYWZlIGZhbGxiYWNrIHRvIGRlZmF1bHQgcHJvZ3Jlc3NcbiAgICB9XG5cbiAgICB0aGlzLnVuc3ViQXV0b1NhdmUgPSByZWdpc3RlckF1dG9TYXZlKCgpID0+ICh7IG1lbGF0b25pbl9ob3Jpem9uX3NhdmU6IHRoaXMucHJvZ3Jlc3MgfSksIHtcbiAgICAgIGludGVydmFsTXM6IDEyMDAwLFxuICAgIH0pO1xuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdiZWZvcmV1bmxvYWQnLCAoKSA9PiB7XG4gICAgICB0aGlzLnVuc3ViQXV0b1NhdmU/LigpO1xuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBwZXJzaXN0UHJvZ3Jlc3MoKTogdm9pZCB7XG4gICAgc2F2ZVN0YXRlKCdtZWxhdG9uaW5faG9yaXpvbl9zYXZlJywgdGhpcy5wcm9ncmVzcykuY2F0Y2goKCkgPT4ge30pO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJTY2VuYXJpb1BpbGxzKCk6IHZvaWQge1xuICAgIHRoaXMuZWxTY2VuYXJpb1BpbGxzLmlubmVySFRNTCA9ICcnO1xuICAgIFNDRU5BUklPUy5mb3JFYWNoKChzYywgaWR4KSA9PiB7XG4gICAgICBjb25zdCBidG4gPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdidXR0b24nKTtcbiAgICAgIGJ0bi50eXBlID0gJ2J1dHRvbic7XG4gICAgICBidG4uY2xhc3NOYW1lID0gYHNjZW5hcmlvLXBpbGwke2lkeCA9PT0gdGhpcy5zY2VuYXJpb0luZGV4ID8gJyBhY3RpdmUnIDogJyd9YDtcbiAgICAgIGNvbnN0IGJlc3QgPSB0aGlzLnByb2dyZXNzLmJlc3RTY29yZXNbc2MuaWRdO1xuICAgICAgYnRuLmlubmVySFRNTCA9IGBcbiAgICAgICAgPHNwYW4gY2xhc3M9XCJwaWxsLXRpdGxlXCI+JHtzYy5pbmRleCArIDF9LiAke3NjLnRpdGxlfTwvc3Bhbj5cbiAgICAgICAgPHNwYW4gY2xhc3M9XCJwaWxsLW1ldGFcIj4ke2Jlc3QgPyBgQmVzdCAke2Jlc3R9YCA6IGAke2Zvcm1hdFBoYXNlT2Zmc2V0KHNjLmluaXRpYWxQaGFzZU9mZnNldCl9IG9mZnNldGB9PC9zcGFuPlxuICAgICAgYDtcbiAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgdGhpcy5zb3VuZC51bmxvY2soKTtcbiAgICAgICAgdGhpcy5zY2VuYXJpb0luZGV4ID0gaWR4O1xuICAgICAgICB0aGlzLnNjZW5hcmlvID0gU0NFTkFSSU9TW2lkeF07XG4gICAgICAgIHRoaXMuc2NoZWR1bGUgPSB7IC4uLnRoaXMuc2NlbmFyaW8uZGVmYXVsdFNjaGVkdWxlIH07XG4gICAgICAgIHRoaXMucGhhc2VPZmZzZXQgPSB0aGlzLnNjZW5hcmlvLmluaXRpYWxQaGFzZU9mZnNldDtcbiAgICAgICAgdGhpcy5zb2NpYWxKZXRMYWcgPSB0aGlzLnNjZW5hcmlvLmluaXRpYWxTb2NpYWxKZXRMYWc7XG4gICAgICAgIHRoaXMucmVjb21wdXRlTWV0cmljcygpO1xuICAgICAgICB0aGlzLnJlbmRlclNjZW5hcmlvUGlsbHMoKTtcbiAgICAgICAgdGhpcy5zb3VuZC5wbGF5RGlhbFRpY2soMC4yKTtcbiAgICAgIH0pO1xuICAgICAgdGhpcy5lbFNjZW5hcmlvUGlsbHMuYXBwZW5kQ2hpbGQoYnRuKTtcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgaGFuZGxlUmVzaXplID0gKCk6IHZvaWQgPT4ge1xuICAgIHRoaXMuZHByID0gTWF0aC5taW4od2luZG93LmRldmljZVBpeGVsUmF0aW8gfHwgMSwgMik7XG4gICAgdGhpcy53aWR0aCA9IHdpbmRvdy5pbm5lcldpZHRoO1xuICAgIHRoaXMuaGVpZ2h0ID0gd2luZG93LmlubmVySGVpZ2h0O1xuICAgIHRoaXMuY2FudmFzLndpZHRoID0gTWF0aC5yb3VuZCh0aGlzLndpZHRoICogdGhpcy5kcHIpO1xuICAgIHRoaXMuY2FudmFzLmhlaWdodCA9IE1hdGgucm91bmQodGhpcy5oZWlnaHQgKiB0aGlzLmRwcik7XG4gICAgdGhpcy5jYW52YXMuc3R5bGUud2lkdGggPSBgJHt0aGlzLndpZHRofXB4YDtcbiAgICB0aGlzLmNhbnZhcy5zdHlsZS5oZWlnaHQgPSBgJHt0aGlzLmhlaWdodH1weGA7XG5cbiAgICAvLyBQbGFjZSB0aGUgY2lyY3VsYXIgZGlhbCBpbnRlbGxpZ2VudGx5IGJhc2VkIG9uIGRlc2t0b3AgdnMgY29tcGFjdC9wb3J0cmFpdCB2aWV3cG9ydFxuICAgIGNvbnN0IGlzUG9ydHJhaXQgPSB0aGlzLmhlaWdodCA+IHRoaXMud2lkdGggKiAxLjA1O1xuICAgIGNvbnN0IGlzQ29tcGFjdExhbmRzY2FwZSA9ICFpc1BvcnRyYWl0ICYmIHRoaXMuaGVpZ2h0IDwgNDYwO1xuXG4gICAgaWYgKGlzUG9ydHJhaXQpIHtcbiAgICAgIC8vIFBvcnRyYWl0IHBob25lOiBkaWFsIHNpdHMgY29tZm9ydGFibHkgaW4gdGhlIHVwcGVyLW1pZGRsZSByZWdpb24gYWJvdmUgdGhlIGJvdHRvbSBjb250cm9sc1xuICAgICAgY29uc3QgdG9wU2FmZSA9IDExMjtcbiAgICAgIGNvbnN0IGJvdHRvbVBhbmVsID0gMjMwO1xuICAgICAgY29uc3QgYXZhaWxIID0gTWF0aC5tYXgoMTgwLCB0aGlzLmhlaWdodCAtIHRvcFNhZmUgLSBib3R0b21QYW5lbCk7XG4gICAgICBjb25zdCBtYXhSID0gTWF0aC5taW4odGhpcy53aWR0aCAqIDAuNDIsIGF2YWlsSCAqIDAuNDYpO1xuICAgICAgdGhpcy5nZW8gPSB0aGlzLnJlbmRlcmVyLmNvbXB1dGVHZW9tZXRyeShcbiAgICAgICAgdGhpcy53aWR0aCxcbiAgICAgICAgdGhpcy5oZWlnaHQsXG4gICAgICAgIHRoaXMud2lkdGggKiAwLjUsXG4gICAgICAgIHRvcFNhZmUgKyBhdmFpbEggKiAwLjUsXG4gICAgICAgIG1heFIsXG4gICAgICApO1xuICAgIH0gZWxzZSBpZiAoaXNDb21wYWN0TGFuZHNjYXBlKSB7XG4gICAgICAvLyBMYW5kc2NhcGUgcGhvbmUgKGUuZy4gODQ0eDM5MCk6IGRpYWwgY2VudGVyZWQgaW4gdGhlIG1pZGRsZS1sZWZ0LCBjb21wYWN0IHNpZGUgcGFuZWwgb24gcmlnaHRcbiAgICAgIGNvbnN0IGxlZnRQYWQgPSAxNzU7XG4gICAgICBjb25zdCByaWdodFBhZCA9IDI0ODtcbiAgICAgIGNvbnN0IGF2YWlsVyA9IE1hdGgubWF4KDE4MCwgdGhpcy53aWR0aCAtIGxlZnRQYWQgLSByaWdodFBhZCk7XG4gICAgICBjb25zdCBtYXhSID0gTWF0aC5taW4oYXZhaWxXICogMC40NCwgKHRoaXMuaGVpZ2h0IC0gNjIpICogMC40NSk7XG4gICAgICB0aGlzLmdlbyA9IHRoaXMucmVuZGVyZXIuY29tcHV0ZUdlb21ldHJ5KFxuICAgICAgICB0aGlzLndpZHRoLFxuICAgICAgICB0aGlzLmhlaWdodCxcbiAgICAgICAgbGVmdFBhZCArIGF2YWlsVyAqIDAuNSxcbiAgICAgICAgdGhpcy5oZWlnaHQgKiAwLjUyLFxuICAgICAgICBtYXhSLFxuICAgICAgKTtcbiAgICB9IGVsc2Uge1xuICAgICAgLy8gRGVza3RvcCAmIGVkaXRvciBwYW5lOiBsZWZ0IG1ldHJpY3MgcGFuZWwgKH4yNDVweCkgYW5kIHJpZ2h0IGNvbnRyb2wgcGFuZWwgKH4yNjVweClcbiAgICAgIGNvbnN0IGxlZnRQYW5lbCA9IHRoaXMud2lkdGggPCA5NDAgPyAyMDAgOiAyNTU7XG4gICAgICBjb25zdCByaWdodFBhbmVsID0gdGhpcy53aWR0aCA8IDk0MCA/IDIyNSA6IDI3NTtcbiAgICAgIGNvbnN0IGF2YWlsVyA9IE1hdGgubWF4KDI0MCwgdGhpcy53aWR0aCAtIGxlZnRQYW5lbCAtIHJpZ2h0UGFuZWwpO1xuICAgICAgY29uc3QgYXZhaWxIID0gTWF0aC5tYXgoMjQwLCB0aGlzLmhlaWdodCAtIDk2KTtcbiAgICAgIGNvbnN0IG1heFIgPSBNYXRoLm1pbihhdmFpbFcgKiAwLjQzLCBhdmFpbEggKiAwLjQ0LCAyNzApO1xuICAgICAgdGhpcy5nZW8gPSB0aGlzLnJlbmRlcmVyLmNvbXB1dGVHZW9tZXRyeShcbiAgICAgICAgdGhpcy53aWR0aCxcbiAgICAgICAgdGhpcy5oZWlnaHQsXG4gICAgICAgIGxlZnRQYW5lbCArIGF2YWlsVyAqIDAuNSxcbiAgICAgICAgdGhpcy5oZWlnaHQgKiAwLjUyLFxuICAgICAgICBtYXhSLFxuICAgICAgKTtcbiAgICB9XG4gIH07XG5cbiAgcHJpdmF0ZSBoYW5kbGVQb2ludGVyRG93biA9IChlOiBQb2ludGVyRXZlbnQpOiB2b2lkID0+IHtcbiAgICB0aGlzLnNvdW5kLnVubG9jaygpO1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMuc2ltdWxhdGluZykgcmV0dXJuO1xuXG4gICAgY29uc3QgcmVjdCA9IHRoaXMuY2FudmFzLmdldEJvdW5kaW5nQ2xpZW50UmVjdCgpO1xuICAgIGNvbnN0IHB4ID0gZS5jbGllbnRYIC0gcmVjdC5sZWZ0O1xuICAgIGNvbnN0IHB5ID0gZS5jbGllbnRZIC0gcmVjdC50b3A7XG5cbiAgICBjb25zdCBoaXRSYWRpdXMgPSBlLnBvaW50ZXJUeXBlID09PSAndG91Y2gnID8gNDAgOiAzMDtcbiAgICBjb25zdCBoaXQgPSB0aGlzLnJlbmRlcmVyLmhpdFRlc3RUb2tlbih0aGlzLmdlbywgdGhpcy5zY2hlZHVsZSwgcHgsIHB5LCBoaXRSYWRpdXMpO1xuICAgIGlmIChoaXQpIHtcbiAgICAgIHRoaXMuc2VsZWN0ZWRUb2tlbiA9IGhpdDtcbiAgICAgIHRoaXMuZHJhZ2dpbmdUb2tlbiA9IGhpdDtcbiAgICAgIHRoaXMuYWN0aXZlUG9pbnRlcklkID0gZS5wb2ludGVySWQ7XG4gICAgICB0aGlzLmNhbnZhcy5zZXRQb2ludGVyQ2FwdHVyZT8uKGUucG9pbnRlcklkKTtcbiAgICAgIHRoaXMuc291bmQucGxheURpYWxUaWNrKDAuNCk7XG4gICAgICB0aGlzLnVwZGF0ZVVJKCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgLy8gSWYgdXNlciBjbGlja3MvdGFwcyBkaXJlY3RseSBvbiB0aGUgMjRoIHJpbmcgdHJhY2ssIG1vdmUgdGhlIGN1cnJlbnRseSBzZWxlY3RlZCB0b2tlbiB0aGVyZVxuICAgIGNvbnN0IGRpc3RGcm9tQ2VudGVyID0gTWF0aC5oeXBvdChweCAtIHRoaXMuZ2VvLmN4LCBweSAtIHRoaXMuZ2VvLmN5KTtcbiAgICBpZiAoTWF0aC5hYnMoZGlzdEZyb21DZW50ZXIgLSB0aGlzLmdlby50b2tlblIpIDwgMzgpIHtcbiAgICAgIGNvbnN0IGhvdXIgPSBzbmFwUXVhcnRlckhvdXIoYW5nbGVUb0hvdXIoTWF0aC5hdGFuMihweSAtIHRoaXMuZ2VvLmN5LCBweCAtIHRoaXMuZ2VvLmN4KSkpO1xuICAgICAgdGhpcy5zZXRUb2tlbkhvdXIodGhpcy5zZWxlY3RlZFRva2VuLCBob3VyKTtcbiAgICAgIHRoaXMuZHJhZ2dpbmdUb2tlbiA9IHRoaXMuc2VsZWN0ZWRUb2tlbjtcbiAgICAgIHRoaXMuYWN0aXZlUG9pbnRlcklkID0gZS5wb2ludGVySWQ7XG4gICAgICB0aGlzLmNhbnZhcy5zZXRQb2ludGVyQ2FwdHVyZT8uKGUucG9pbnRlcklkKTtcbiAgICB9XG4gIH07XG5cbiAgcHJpdmF0ZSBoYW5kbGVQb2ludGVyTW92ZSA9IChlOiBQb2ludGVyRXZlbnQpOiB2b2lkID0+IHtcbiAgICBjb25zdCByZWN0ID0gdGhpcy5jYW52YXMuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XG4gICAgY29uc3QgcHggPSBlLmNsaWVudFggLSByZWN0LmxlZnQ7XG4gICAgY29uc3QgcHkgPSBlLmNsaWVudFkgLSByZWN0LnRvcDtcblxuICAgIGlmICh0aGlzLmRyYWdnaW5nVG9rZW4gJiYgdGhpcy5hY3RpdmVQb2ludGVySWQgPT09IGUucG9pbnRlcklkKSB7XG4gICAgICBjb25zdCBhbmdsZSA9IE1hdGguYXRhbjIocHkgLSB0aGlzLmdlby5jeSwgcHggLSB0aGlzLmdlby5jeCk7XG4gICAgICBjb25zdCBzbmFwcGVkID0gc25hcFF1YXJ0ZXJIb3VyKGFuZ2xlVG9Ib3VyKGFuZ2xlKSk7XG4gICAgICB0aGlzLnNldFRva2VuSG91cih0aGlzLmRyYWdnaW5nVG9rZW4sIHNuYXBwZWQpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnICYmICF0aGlzLnNpbXVsYXRpbmcpIHtcbiAgICAgIGNvbnN0IGhpdCA9IHRoaXMucmVuZGVyZXIuaGl0VGVzdFRva2VuKHRoaXMuZ2VvLCB0aGlzLnNjaGVkdWxlLCBweCwgcHksIDI4KTtcbiAgICAgIHRoaXMuaG92ZXJlZFRva2VuID0gaGl0O1xuICAgICAgdGhpcy5jYW52YXMuc3R5bGUuY3Vyc29yID0gaGl0ID8gJ2dyYWInIDogJ2RlZmF1bHQnO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmhvdmVyZWRUb2tlbiA9IG51bGw7XG4gICAgICB0aGlzLmNhbnZhcy5zdHlsZS5jdXJzb3IgPSAnZGVmYXVsdCc7XG4gICAgfVxuICB9O1xuXG4gIHByaXZhdGUgaGFuZGxlUG9pbnRlclVwID0gKGU6IFBvaW50ZXJFdmVudCk6IHZvaWQgPT4ge1xuICAgIGlmICh0aGlzLmFjdGl2ZVBvaW50ZXJJZCAhPT0gbnVsbCAmJiBlLnBvaW50ZXJJZCA9PT0gdGhpcy5hY3RpdmVQb2ludGVySWQpIHtcbiAgICAgIHRoaXMuZHJhZ2dpbmdUb2tlbiA9IG51bGw7XG4gICAgICB0aGlzLmFjdGl2ZVBvaW50ZXJJZCA9IG51bGw7XG4gICAgICB0aGlzLmNhbnZhcy5zdHlsZS5jdXJzb3IgPSAnZGVmYXVsdCc7XG4gICAgfVxuICB9O1xuXG4gIHByaXZhdGUgaGFuZGxlS2V5RG93biA9IChlOiBLZXlib2FyZEV2ZW50KTogdm9pZCA9PiB7XG4gICAgaWYgKGUua2V5ID09PSAnbScgfHwgZS5rZXkgPT09ICdNJykge1xuICAgICAgY29uc3QgbXV0ZWQgPSB0aGlzLnNvdW5kLnRvZ2dsZU11dGUoKTtcbiAgICAgIHRoaXMucHJvZ3Jlc3MubXV0ZWQgPSBtdXRlZDtcbiAgICAgIHRoaXMudXBkYXRlTXV0ZUxhYmVsKCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgaWYgKHRoaXMuc2NyZWVuID09PSAndGl0bGUnICYmIChlLmtleSA9PT0gJ0VudGVyJyB8fCBlLmtleSA9PT0gJyAnKSkge1xuICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgdGhpcy5zb3VuZC51bmxvY2soKTtcbiAgICAgIHRoaXMuc3RhcnRTY2VuYXJpbyh0aGlzLnNjZW5hcmlvSW5kZXgpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3N1bW1hcnknICYmIChlLmtleSA9PT0gJ0VudGVyJyB8fCBlLmtleSA9PT0gJyAnKSkge1xuICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgdGhpcy5uZXh0RGF5KCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcblxuICAgIGNvbnN0IG9yZGVyOiBUb2tlbklkW10gPSBbJ2xpZ2h0JywgJ21lYWwnLCAnY2FmZmVpbmUnLCAncGhvbmUnXTtcbiAgICBpZiAoZS5rZXkgPT09ICdBcnJvd0xlZnQnIHx8IGUua2V5ID09PSAnYScgfHwgZS5rZXkgPT09ICdBJykge1xuICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgdGhpcy5udWRnZVNlbGVjdGVkVG9rZW4oLTAuMjUpO1xuICAgIH0gZWxzZSBpZiAoZS5rZXkgPT09ICdBcnJvd1JpZ2h0JyB8fCBlLmtleSA9PT0gJ2QnIHx8IGUua2V5ID09PSAnRCcpIHtcbiAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgIHRoaXMubnVkZ2VTZWxlY3RlZFRva2VuKDAuMjUpO1xuICAgIH0gZWxzZSBpZiAoZS5rZXkgPT09ICdBcnJvd1VwJyB8fCBlLmtleSA9PT0gJ3cnIHx8IGUua2V5ID09PSAnVycpIHtcbiAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgIGNvbnN0IGlkeCA9IChvcmRlci5pbmRleE9mKHRoaXMuc2VsZWN0ZWRUb2tlbikgKyBvcmRlci5sZW5ndGggLSAxKSAlIG9yZGVyLmxlbmd0aDtcbiAgICAgIHRoaXMuc2VsZWN0ZWRUb2tlbiA9IG9yZGVyW2lkeF07XG4gICAgICB0aGlzLnNvdW5kLnBsYXlEaWFsVGljaygwLjI1KTtcbiAgICAgIHRoaXMudXBkYXRlVUkoKTtcbiAgICB9IGVsc2UgaWYgKGUua2V5ID09PSAnQXJyb3dEb3duJyB8fCBlLmtleSA9PT0gJ3MnIHx8IGUua2V5ID09PSAnUycpIHtcbiAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgIGNvbnN0IGlkeCA9IChvcmRlci5pbmRleE9mKHRoaXMuc2VsZWN0ZWRUb2tlbikgKyAxKSAlIG9yZGVyLmxlbmd0aDtcbiAgICAgIHRoaXMuc2VsZWN0ZWRUb2tlbiA9IG9yZGVyW2lkeF07XG4gICAgICB0aGlzLnNvdW5kLnBsYXlEaWFsVGljaygwLjI1KTtcbiAgICAgIHRoaXMudXBkYXRlVUkoKTtcbiAgICB9IGVsc2UgaWYgKGUua2V5ID09PSAnICcgfHwgZS5rZXkgPT09ICdFbnRlcicpIHtcbiAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgIGlmICh0aGlzLnNpbXVsYXRpbmcpIHRoaXMuZmluaXNoRGF5U2ltdWxhdGlvbkltbWVkaWF0ZWx5KCk7XG4gICAgICBlbHNlIHRoaXMucnVuRGF5KCk7XG4gICAgfVxuICB9O1xuXG4gIHByaXZhdGUgcG9sbEdhbWVwYWQoZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGlmICh0aGlzLmdhbWVwYWRDb29sZG93biA+IDApIHtcbiAgICAgIHRoaXMuZ2FtZXBhZENvb2xkb3duIC09IGR0O1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCBwYWRzID0gbmF2aWdhdG9yLmdldEdhbWVwYWRzPy4oKTtcbiAgICBpZiAoIXBhZHMpIHJldHVybjtcbiAgICBmb3IgKGNvbnN0IHBhZCBvZiBwYWRzKSB7XG4gICAgICBpZiAoIXBhZCkgY29udGludWU7XG4gICAgICBjb25zdCBheCA9IHBhZC5heGVzWzBdIHx8IDA7XG4gICAgICBjb25zdCBheSA9IHBhZC5heGVzWzFdIHx8IDA7XG4gICAgICBpZiAodGhpcy5zY3JlZW4gPT09ICdwbGF5aW5nJyAmJiAhdGhpcy5zaW11bGF0aW5nKSB7XG4gICAgICAgIGlmIChNYXRoLmFicyhheCkgPiAwLjUpIHtcbiAgICAgICAgICB0aGlzLm51ZGdlU2VsZWN0ZWRUb2tlbihheCA+IDAgPyAwLjI1IDogLTAuMjUpO1xuICAgICAgICAgIHRoaXMuZ2FtZXBhZENvb2xkb3duID0gMC4xNDtcbiAgICAgICAgICByZXR1cm47XG4gICAgICAgIH1cbiAgICAgICAgaWYgKE1hdGguYWJzKGF5KSA+IDAuNikge1xuICAgICAgICAgIGNvbnN0IG9yZGVyOiBUb2tlbklkW10gPSBbJ2xpZ2h0JywgJ21lYWwnLCAnY2FmZmVpbmUnLCAncGhvbmUnXTtcbiAgICAgICAgICBjb25zdCBpZHggPSAob3JkZXIuaW5kZXhPZih0aGlzLnNlbGVjdGVkVG9rZW4pICsgKGF5ID4gMCA/IDEgOiAtMSkgKyBvcmRlci5sZW5ndGgpICUgb3JkZXIubGVuZ3RoO1xuICAgICAgICAgIHRoaXMuc2VsZWN0ZWRUb2tlbiA9IG9yZGVyW2lkeF07XG4gICAgICAgICAgdGhpcy5zb3VuZC5wbGF5RGlhbFRpY2soMC4yKTtcbiAgICAgICAgICB0aGlzLnVwZGF0ZVVJKCk7XG4gICAgICAgICAgdGhpcy5nYW1lcGFkQ29vbGRvd24gPSAwLjIyO1xuICAgICAgICAgIHJldHVybjtcbiAgICAgICAgfVxuICAgICAgICBpZiAocGFkLmJ1dHRvbnNbMF0/LnByZXNzZWQpIHtcbiAgICAgICAgICB0aGlzLnJ1bkRheSgpO1xuICAgICAgICAgIHRoaXMuZ2FtZXBhZENvb2xkb3duID0gMC40O1xuICAgICAgICAgIHJldHVybjtcbiAgICAgICAgfVxuICAgICAgfSBlbHNlIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3N1bW1hcnknICYmIHBhZC5idXR0b25zWzBdPy5wcmVzc2VkKSB7XG4gICAgICAgIHRoaXMubmV4dERheSgpO1xuICAgICAgICB0aGlzLmdhbWVwYWRDb29sZG93biA9IDAuNDtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHN0YXJ0U2NlbmFyaW8oaW5kZXggPSAwKTogdm9pZCB7XG4gICAgdGhpcy5zY2VuYXJpb0luZGV4ID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oU0NFTkFSSU9TLmxlbmd0aCAtIDEsIGluZGV4KSk7XG4gICAgdGhpcy5zY2VuYXJpbyA9IFNDRU5BUklPU1t0aGlzLnNjZW5hcmlvSW5kZXhdO1xuICAgIHRoaXMuZGF5ID0gMTtcbiAgICB0aGlzLnNjb3JlID0gMDtcbiAgICB0aGlzLnBoYXNlT2Zmc2V0ID0gdGhpcy5zY2VuYXJpby5pbml0aWFsUGhhc2VPZmZzZXQ7XG4gICAgdGhpcy5zb2NpYWxKZXRMYWcgPSB0aGlzLnNjZW5hcmlvLmluaXRpYWxTb2NpYWxKZXRMYWc7XG4gICAgdGhpcy5wcmV2aW91c0xpZ2h0SG91ciA9IG51bGw7XG4gICAgdGhpcy5zY2hlZHVsZSA9IHsgLi4udGhpcy5zY2VuYXJpby5kZWZhdWx0U2NoZWR1bGUgfTtcbiAgICB0aGlzLnNlbGVjdGVkVG9rZW4gPSAnbGlnaHQnO1xuICAgIHRoaXMuc2ltdWxhdGluZyA9IGZhbHNlO1xuICAgIHRoaXMuc2ltSG91ciA9IDUuMDtcbiAgICB0aGlzLnBob3RvbnMgPSBbXTtcbiAgICB0aGlzLnJpcHBsZXMgPSBbXTtcbiAgICB0aGlzLnNjcmVlbiA9ICdwbGF5aW5nJztcblxuICAgIHRoaXMucmVjb21wdXRlTWV0cmljcygpO1xuICAgIHRoaXMuc291bmQuc2V0TW9vZCh0aGlzLm1ldHJpY3MuYWxpZ25tZW50UGN0LCB0aGlzLnNvY2lhbEpldExhZyk7XG4gICAgdGhpcy51cGRhdGVVSSgpO1xuICB9XG5cbiAgc2V0VG9rZW5Ib3VyKHRva2VuOiBUb2tlbklkLCBob3VyOiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zaW11bGF0aW5nKSByZXR1cm47XG4gICAgY29uc3Qgc25hcHBlZCA9IHNuYXBRdWFydGVySG91cihob3VyKTtcbiAgICBjb25zdCBwcmV2ID0gdGhpcy5yZW5kZXJlci5nZXRIb3VyRm9yVG9rZW4odGhpcy5zY2hlZHVsZSwgdG9rZW4pO1xuICAgIGlmIChNYXRoLmFicyhwcmV2IC0gc25hcHBlZCkgPCAwLjAxKSByZXR1cm47XG5cbiAgICBpZiAodG9rZW4gPT09ICdsaWdodCcpIHRoaXMuc2NoZWR1bGUubGlnaHRIb3VyID0gc25hcHBlZDtcbiAgICBlbHNlIGlmICh0b2tlbiA9PT0gJ21lYWwnKSB0aGlzLnNjaGVkdWxlLm1lYWxIb3VyID0gc25hcHBlZDtcbiAgICBlbHNlIGlmICh0b2tlbiA9PT0gJ2NhZmZlaW5lJykge1xuICAgICAgdGhpcy5zY2hlZHVsZS5jYWZmZWluZUhvdXIgPSBzbmFwcGVkO1xuICAgICAgdGhpcy5zY2hlZHVsZS5jYWZmZWluZUVuYWJsZWQgPSB0cnVlO1xuICAgIH0gZWxzZSBpZiAodG9rZW4gPT09ICdwaG9uZScpIHtcbiAgICAgIHRoaXMuc2NoZWR1bGUucGhvbmVIb3VyID0gc25hcHBlZDtcbiAgICAgIHRoaXMuc2NoZWR1bGUucGhvbmVFbmFibGVkID0gdHJ1ZTtcbiAgICB9XG5cbiAgICB0aGlzLnJlY29tcHV0ZU1ldHJpY3MoKTtcbiAgICB0aGlzLnNvdW5kLnBsYXlEaWFsVGljaygoc25hcHBlZCAvIDI0KSAqIDAuNik7XG4gICAgaWYgKHRva2VuID09PSAnbGlnaHQnKSB7XG4gICAgICB0aGlzLnNwYXduUGhvdG9uc0Zyb21Ub2tlbignbGlnaHQnLCAnIzdERDNGQycsIDQpO1xuICAgIH1cbiAgICB0aGlzLnVwZGF0ZVVJKCk7XG4gIH1cblxuICB0b2dnbGVUb2tlbih0b2tlbjogJ2NhZmZlaW5lJyB8ICdwaG9uZScpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zaW11bGF0aW5nKSByZXR1cm47XG4gICAgaWYgKHRva2VuID09PSAnY2FmZmVpbmUnKSB7XG4gICAgICB0aGlzLnNjaGVkdWxlLmNhZmZlaW5lRW5hYmxlZCA9ICF0aGlzLnNjaGVkdWxlLmNhZmZlaW5lRW5hYmxlZDtcbiAgICAgIHRoaXMuc291bmQucGxheVRvZ2dsZSh0aGlzLnNjaGVkdWxlLmNhZmZlaW5lRW5hYmxlZCk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuc2NoZWR1bGUucGhvbmVFbmFibGVkID0gIXRoaXMuc2NoZWR1bGUucGhvbmVFbmFibGVkO1xuICAgICAgdGhpcy5zb3VuZC5wbGF5VG9nZ2xlKHRoaXMuc2NoZWR1bGUucGhvbmVFbmFibGVkKTtcbiAgICB9XG4gICAgdGhpcy5yZWNvbXB1dGVNZXRyaWNzKCk7XG4gICAgdGhpcy51cGRhdGVVSSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBudWRnZVNlbGVjdGVkVG9rZW4oZGVsdGFIb3VyczogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgY3VyID0gdGhpcy5yZW5kZXJlci5nZXRIb3VyRm9yVG9rZW4odGhpcy5zY2hlZHVsZSwgdGhpcy5zZWxlY3RlZFRva2VuKTtcbiAgICB0aGlzLnNldFRva2VuSG91cih0aGlzLnNlbGVjdGVkVG9rZW4sIHdyYXBIb3VyKGN1ciArIGRlbHRhSG91cnMpKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVjb21wdXRlTWV0cmljcygpOiB2b2lkIHtcbiAgICB0aGlzLm1ldHJpY3MgPSBldmFsdWF0ZURheShcbiAgICAgIHRoaXMuc2NlbmFyaW8sXG4gICAgICB0aGlzLnNjaGVkdWxlLFxuICAgICAgdGhpcy5waGFzZU9mZnNldCxcbiAgICAgIHRoaXMuc29jaWFsSmV0TGFnLFxuICAgICAgdGhpcy5wcmV2aW91c0xpZ2h0SG91cixcbiAgICApO1xuICAgIHRoaXMuc291bmQuc2V0TW9vZCh0aGlzLm1ldHJpY3MuYWxpZ25tZW50UGN0LCB0aGlzLm1ldHJpY3MubmV4dFNvY2lhbEpldExhZyk7XG4gIH1cblxuICBydW5EYXkoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5zaW11bGF0aW5nKSByZXR1cm47XG4gICAgdGhpcy5yZWNvbXB1dGVNZXRyaWNzKCk7XG4gICAgdGhpcy5zaW11bGF0aW5nID0gdHJ1ZTtcbiAgICB0aGlzLnNpbUhvdXIgPSA0LjA7XG4gICAgdGhpcy5zaW1FbGFwc2VkSG91cnMgPSAwO1xuICAgIHRoaXMucGhvdG9uRXZlbnRGaXJlZCA9IGZhbHNlO1xuICAgIHRoaXMucGhvbmVFdmVudEZpcmVkID0gZmFsc2U7XG4gICAgdGhpcy5zb3VuZC5wbGF5RGlhbFRpY2soMC42KTtcbiAgICB0aGlzLnVwZGF0ZVVJKCk7XG4gIH1cblxuICBwcml2YXRlIGZpbmlzaERheVNpbXVsYXRpb25JbW1lZGlhdGVseSgpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMuc2ltdWxhdGluZykgcmV0dXJuO1xuICAgIHRoaXMuY29tcGxldGVEYXlTaW11bGF0aW9uKCk7XG4gIH1cblxuICBwcml2YXRlIGNvbXBsZXRlRGF5U2ltdWxhdGlvbigpOiB2b2lkIHtcbiAgICB0aGlzLnNpbXVsYXRpbmcgPSBmYWxzZTtcbiAgICB0aGlzLnByZXZpb3VzTGlnaHRIb3VyID0gdGhpcy5zY2hlZHVsZS5saWdodEhvdXI7XG4gICAgdGhpcy5waGFzZU9mZnNldCA9IHRoaXMubWV0cmljcy5uZXh0UGhhc2VPZmZzZXQ7XG4gICAgdGhpcy5zb2NpYWxKZXRMYWcgPSB0aGlzLm1ldHJpY3MubmV4dFNvY2lhbEpldExhZztcbiAgICB0aGlzLnNjb3JlICs9IHRoaXMubWV0cmljcy5kYXlTY29yZTtcbiAgICB0aGlzLnNvdW5kLnNldE1vb2QodGhpcy5tZXRyaWNzLmFsaWdubWVudFBjdCwgdGhpcy5zb2NpYWxKZXRMYWcpO1xuXG4gICAgY29uc3QgZ29hbHNNZXQgPVxuICAgICAgdGhpcy5tZXRyaWNzLmFsaWdubWVudFBjdCA+PSB0aGlzLnNjZW5hcmlvLmdvYWxBbGlnbm1lbnQgJiZcbiAgICAgIHRoaXMubWV0cmljcy5zbGVlcFF1YWxpdHlQY3QgPj0gdGhpcy5zY2VuYXJpby5nb2FsU2xlZXBRdWFsaXR5ICYmXG4gICAgICB0aGlzLm1ldHJpY3MuY29nbml0aXZlUGN0ID49IHRoaXMuc2NlbmFyaW8uZ29hbENvZ25pdGl2ZTtcblxuICAgIGlmICh0aGlzLnNvY2lhbEpldExhZyA+PSAxMDApIHtcbiAgICAgIHRoaXMuc2NyZWVuID0gJ2dhbWVvdmVyJztcbiAgICAgIHRoaXMuc291bmQucGxheURheUNvbXBsZXRlKGZhbHNlKTtcbiAgICB9IGVsc2UgaWYgKGdvYWxzTWV0ICYmIHRoaXMuZGF5ID49IE1hdGgubWluKDIsIHRoaXMuc2NlbmFyaW8ubWF4RGF5cykpIHtcbiAgICAgIC8vIFNjZW5hcmlvIG1hc3RlcmVkIVxuICAgICAgdGhpcy5zY3JlZW4gPSAndmljdG9yeSc7XG4gICAgICB0aGlzLnNvdW5kLnBsYXlEYXlDb21wbGV0ZSh0cnVlKTtcbiAgICAgIHRoaXMucmVjb3JkU2NlbmFyaW9WaWN0b3J5KCk7XG4gICAgfSBlbHNlIGlmICh0aGlzLmRheSA+PSB0aGlzLnNjZW5hcmlvLm1heERheXMpIHtcbiAgICAgIGlmIChnb2Fsc01ldCkge1xuICAgICAgICB0aGlzLnNjcmVlbiA9ICd2aWN0b3J5JztcbiAgICAgICAgdGhpcy5zb3VuZC5wbGF5RGF5Q29tcGxldGUodHJ1ZSk7XG4gICAgICAgIHRoaXMucmVjb3JkU2NlbmFyaW9WaWN0b3J5KCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLnNjcmVlbiA9ICdnYW1lb3Zlcic7XG4gICAgICAgIHRoaXMuc291bmQucGxheURheUNvbXBsZXRlKGZhbHNlKTtcbiAgICAgIH1cbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5zY3JlZW4gPSAnc3VtbWFyeSc7XG4gICAgICB0aGlzLnNvdW5kLnBsYXlEYXlDb21wbGV0ZSh0aGlzLm1ldHJpY3MuZGF5U2NvcmUgPj0gNzIpO1xuICAgIH1cblxuICAgIHRoaXMudXBkYXRlVUkoKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVjb3JkU2NlbmFyaW9WaWN0b3J5KCk6IHZvaWQge1xuICAgIGNvbnN0IGF2Z1Njb3JlID0gTWF0aC5yb3VuZCh0aGlzLnNjb3JlIC8gTWF0aC5tYXgoMSwgdGhpcy5kYXkpKTtcbiAgICBjb25zdCBwcmV2QmVzdCA9IHRoaXMucHJvZ3Jlc3MuYmVzdFNjb3Jlc1t0aGlzLnNjZW5hcmlvLmlkXSB8fCAwO1xuICAgIGlmIChhdmdTY29yZSA+IHByZXZCZXN0KSB7XG4gICAgICB0aGlzLnByb2dyZXNzLmJlc3RTY29yZXNbdGhpcy5zY2VuYXJpby5pZF0gPSBhdmdTY29yZTtcbiAgICB9XG4gICAgY29uc3Qgc3RhcnMgPSBhdmdTY29yZSA+PSA5MCA/IDMgOiBhdmdTY29yZSA+PSA4MiA/IDIgOiAxO1xuICAgIHRoaXMucHJvZ3Jlc3MuYmVzdFN0YXJzW3RoaXMuc2NlbmFyaW8uaWRdID0gTWF0aC5tYXgoXG4gICAgICB0aGlzLnByb2dyZXNzLmJlc3RTdGFyc1t0aGlzLnNjZW5hcmlvLmlkXSB8fCAwLFxuICAgICAgc3RhcnMsXG4gICAgKTtcbiAgICB0aGlzLnByb2dyZXNzLnVubG9ja2VkU2NlbmFyaW9JbmRleCA9IE1hdGgubWF4KFxuICAgICAgdGhpcy5wcm9ncmVzcy51bmxvY2tlZFNjZW5hcmlvSW5kZXgsXG4gICAgICBNYXRoLm1pbihTQ0VOQVJJT1MubGVuZ3RoIC0gMSwgdGhpcy5zY2VuYXJpb0luZGV4ICsgMSksXG4gICAgKTtcbiAgICB0aGlzLnByb2dyZXNzLnRvdGFsU2NvcmUgPSBPYmplY3QudmFsdWVzKHRoaXMucHJvZ3Jlc3MuYmVzdFNjb3JlcykucmVkdWNlKChhLCBiKSA9PiBhICsgYiwgMCk7XG4gICAgdGhpcy5wZXJzaXN0UHJvZ3Jlc3MoKTtcbiAgfVxuXG4gIG5leHREYXkoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAnc3VtbWFyeScpIHJldHVybjtcbiAgICB0aGlzLmRheSsrO1xuICAgIHRoaXMuc2NyZWVuID0gJ3BsYXlpbmcnO1xuICAgIHRoaXMucmVjb21wdXRlTWV0cmljcygpO1xuICAgIHRoaXMuc291bmQucGxheURpYWxUaWNrKDAuNDUpO1xuICAgIHRoaXMudXBkYXRlVUkoKTtcbiAgfVxuXG4gIHByaXZhdGUgc3Bhd25QaG90b25zRnJvbVRva2VuKHRva2VuOiBUb2tlbklkLCBjb2xvcjogc3RyaW5nLCBjb3VudDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgcG9zID0gdGhpcy5yZW5kZXJlci5nZXRUb2tlblBvc2l0aW9uKHRoaXMuZ2VvLCB0aGlzLnJlbmRlcmVyLmdldEhvdXJGb3JUb2tlbih0aGlzLnNjaGVkdWxlLCB0b2tlbikpO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgY291bnQ7IGkrKykge1xuICAgICAgY29uc3Qgaml0dGVyWCA9IChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDE4O1xuICAgICAgY29uc3Qgaml0dGVyWSA9IChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDE4O1xuICAgICAgdGhpcy5waG90b25zLnB1c2goe1xuICAgICAgICB4OiBwb3MueCArIGppdHRlclgsXG4gICAgICAgIHk6IHBvcy55ICsgaml0dGVyWSxcbiAgICAgICAgdHg6IHRoaXMuZ2VvLmN4LFxuICAgICAgICB0eTogdGhpcy5nZW8uY3ksXG4gICAgICAgIHByb2dyZXNzOiAtaSAqIDAuMDgsXG4gICAgICAgIHNwZWVkOiAxLjU1ICsgTWF0aC5yYW5kb20oKSAqIDAuNDUsXG4gICAgICAgIGNvbG9yLFxuICAgICAgICBzaXplOiAyLjYgKyBNYXRoLnJhbmRvbSgpICogMi4yLFxuICAgICAgfSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBzcGF3blJpcHBsZShjb2xvcjogc3RyaW5nKTogdm9pZCB7XG4gICAgdGhpcy5yaXBwbGVzLnB1c2goe1xuICAgICAgcmFkaXVzOiB0aGlzLmdlby5jb3JlUiAqIDAuNjUsXG4gICAgICBtYXhSYWRpdXM6IHRoaXMuZ2VvLm91dGVyUiAqIDAuOTIsXG4gICAgICBhbHBoYTogMC43MixcbiAgICAgIGNvbG9yLFxuICAgIH0pO1xuICB9XG5cbiAgLyoqIEFkdmFuY2Ugc2ltdWxhdGlvbiBkZXRlcm1pbmlzdGljYWxseSBieSBgZHRgIHNlY29uZHMgKi9cbiAgc3RlcChkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgY2xhbXBlZER0ID0gTWF0aC5taW4oZHQsIDAuMSk7XG4gICAgdGhpcy50aW1lU2VjICs9IGNsYW1wZWREdDtcbiAgICB0aGlzLnBvbGxHYW1lcGFkKGNsYW1wZWREdCk7XG5cbiAgICBpZiAodGhpcy5zY3JlZW4gPT09ICd0aXRsZScpIHtcbiAgICAgIC8vIEdlbnRsZSBsaXZpbmcgb3JiaXQgb24gdGl0bGUgc2NyZWVuXG4gICAgICB0aGlzLnNpbUhvdXIgPSB3cmFwSG91cih0aGlzLnNpbUhvdXIgKyBjbGFtcGVkRHQgKiAxLjQ1KTtcbiAgICB9IGVsc2UgaWYgKHRoaXMuc2ltdWxhdGluZykge1xuICAgICAgLy8gU3dlZXAgZnVsbCAyNC1ob3VyIGRheSBpbiB+NC4yIHNlY29uZHMgKDUuNyBob3Vycy9zZWMpXG4gICAgICBjb25zdCBzdGVwSG91cnMgPSBjbGFtcGVkRHQgKiA1Ljc7XG4gICAgICB0aGlzLnNpbUhvdXIgPSB3cmFwSG91cih0aGlzLnNpbUhvdXIgKyBzdGVwSG91cnMpO1xuICAgICAgdGhpcy5zaW1FbGFwc2VkSG91cnMgKz0gc3RlcEhvdXJzO1xuXG4gICAgICAvLyBGaXJlIHJldGluYWwgcGhvdG9uIGJ1cnN0IHdoZW4gY3Vyc29yIHBhc3NlcyBtb3JuaW5nIGxpZ2h0IGV4cG9zdXJlXG4gICAgICBpZiAoIXRoaXMucGhvdG9uRXZlbnRGaXJlZCAmJiBNYXRoLmFicyhzaWduZWRIb3VyRGlmZih0aGlzLnNpbUhvdXIsIHRoaXMuc2NoZWR1bGUubGlnaHRIb3VyKSkgPCAwLjQ1KSB7XG4gICAgICAgIHRoaXMucGhvdG9uRXZlbnRGaXJlZCA9IHRydWU7XG4gICAgICAgIHRoaXMuc3Bhd25QaG90b25zRnJvbVRva2VuKCdsaWdodCcsICcjN0REM0ZDJywgMTQpO1xuICAgICAgICB0aGlzLnNwYXduUmlwcGxlKCcjRkZEMTY2Jyk7XG4gICAgICAgIHRoaXMuc291bmQucGxheVBob3RvbkNoaW1lKCk7XG4gICAgICB9XG5cbiAgICAgIC8vIEZpcmUgZWxlY3RyaWMtYmx1ZSB3YXJuaW5nIGdsYXJlIHdoZW4gY3Vyc29yIHBhc3NlcyBhY3RpdmUgbWlkbmlnaHQgcGhvbmVcbiAgICAgIGlmIChcbiAgICAgICAgIXRoaXMucGhvbmVFdmVudEZpcmVkICYmXG4gICAgICAgIHRoaXMuc2NoZWR1bGUucGhvbmVFbmFibGVkICYmXG4gICAgICAgIE1hdGguYWJzKHNpZ25lZEhvdXJEaWZmKHRoaXMuc2ltSG91ciwgdGhpcy5zY2hlZHVsZS5waG9uZUhvdXIpKSA8IDAuNDVcbiAgICAgICkge1xuICAgICAgICB0aGlzLnBob25lRXZlbnRGaXJlZCA9IHRydWU7XG4gICAgICAgIHRoaXMuc3Bhd25QaG90b25zRnJvbVRva2VuKCdwaG9uZScsICcjMzhCREY4JywgMTIpO1xuICAgICAgICB0aGlzLnNwYXduUmlwcGxlKCcjMzhCREY4Jyk7XG4gICAgICAgIGlmIChNYXRoLmFicyhzaWduZWRIb3VyRGlmZih0aGlzLnNjaGVkdWxlLnBob25lSG91ciwgMCkpIDw9IDQuMCkge1xuICAgICAgICAgIHRoaXMuc291bmQucGxheVBob25lR2xhcmVXYXJuaW5nKCk7XG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgaWYgKHRoaXMuc2ltRWxhcHNlZEhvdXJzID49IDI0LjApIHtcbiAgICAgICAgdGhpcy5jb21wbGV0ZURheVNpbXVsYXRpb24oKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBVcGRhdGUgcGhvdG9uIHBhcnRpY2xlc1xuICAgIGZvciAobGV0IGkgPSB0aGlzLnBob3RvbnMubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IHAgPSB0aGlzLnBob3RvbnNbaV07XG4gICAgICBwLnByb2dyZXNzICs9IGNsYW1wZWREdCAqIHAuc3BlZWQ7XG4gICAgICBpZiAocC5wcm9ncmVzcyA+PSAxLjApIHtcbiAgICAgICAgdGhpcy5waG90b25zLnNwbGljZShpLCAxKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBVcGRhdGUgU0NOIHJpcHBsZXNcbiAgICBmb3IgKGxldCBpID0gdGhpcy5yaXBwbGVzLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCByID0gdGhpcy5yaXBwbGVzW2ldO1xuICAgICAgci5yYWRpdXMgKz0gY2xhbXBlZER0ICogdGhpcy5nZW8ub3V0ZXJSICogMC45O1xuICAgICAgci5hbHBoYSAtPSBjbGFtcGVkRHQgKiAwLjgyO1xuICAgICAgaWYgKHIuYWxwaGEgPD0gMCB8fCByLnJhZGl1cyA+PSByLm1heFJhZGl1cykge1xuICAgICAgICB0aGlzLnJpcHBsZXMuc3BsaWNlKGksIDEpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyRnJhbWUoKTogdm9pZCB7XG4gICAgdGhpcy5jdHguc2F2ZSgpO1xuICAgIHRoaXMuY3R4LnNjYWxlKHRoaXMuZHByLCB0aGlzLmRwcik7XG4gICAgdGhpcy5yZW5kZXJlci5yZW5kZXIodGhpcy5jdHgsIHRoaXMud2lkdGgsIHRoaXMuaGVpZ2h0LCB0aGlzLmdlbywge1xuICAgICAgc2NlbmFyaW86IHRoaXMuc2NlbmFyaW8sXG4gICAgICBzY2hlZHVsZTogdGhpcy5zY2hlZHVsZSxcbiAgICAgIG1ldHJpY3M6IHRoaXMubWV0cmljcyxcbiAgICAgIHBoYXNlT2Zmc2V0OiB0aGlzLnBoYXNlT2Zmc2V0LFxuICAgICAgc29jaWFsSmV0TGFnOiB0aGlzLnNvY2lhbEpldExhZyxcbiAgICAgIHNlbGVjdGVkVG9rZW46IHRoaXMuc2VsZWN0ZWRUb2tlbixcbiAgICAgIGRyYWdnaW5nVG9rZW46IHRoaXMuZHJhZ2dpbmdUb2tlbixcbiAgICAgIGhvdmVyZWRUb2tlbjogdGhpcy5ob3ZlcmVkVG9rZW4sXG4gICAgICBzaW11bGF0aW5nOiB0aGlzLnNpbXVsYXRpbmcsXG4gICAgICBzaW1Ib3VyOiB0aGlzLnNpbUhvdXIsXG4gICAgICB0aW1lU2VjOiB0aGlzLnRpbWVTZWMsXG4gICAgICBpc1RpdGxlOiB0aGlzLnNjcmVlbiA9PT0gJ3RpdGxlJyxcbiAgICAgIHBob3RvbnM6IHRoaXMucGhvdG9ucyxcbiAgICAgIHJpcHBsZXM6IHRoaXMucmlwcGxlcyxcbiAgICB9KTtcbiAgICB0aGlzLmN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIGxvb3AgPSAobm93TXM6IG51bWJlcik6IHZvaWQgPT4ge1xuICAgIGNvbnN0IGR0ID0gTWF0aC5tYXgoMCwgKG5vd01zIC0gdGhpcy5sYXN0UmFmTXMpIC8gMTAwMCk7XG4gICAgdGhpcy5sYXN0UmFmTXMgPSBub3dNcztcblxuICAgIGlmICghdGhpcy5wYXVzZWQpIHtcbiAgICAgIHRoaXMuc3RlcChkdCk7XG4gICAgfVxuICAgIHRoaXMucmVuZGVyRnJhbWUoKTtcbiAgICB0aGlzLnJhZklkID0gcmVxdWVzdEFuaW1hdGlvbkZyYW1lKHRoaXMubG9vcCk7XG4gIH07XG5cbiAgcHJpdmF0ZSB1cGRhdGVNdXRlTGFiZWwoKTogdm9pZCB7XG4gICAgdGhpcy5lbE11dGVCdG4udGV4dENvbnRlbnQgPSB0aGlzLnNvdW5kLmlzTXV0ZWQoKSA/ICdBdWRpbzogT2ZmJyA6ICdBdWRpbzogT24nO1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVVSSgpOiB2b2lkIHtcbiAgICB0aGlzLmVsVGl0bGVPdmVybGF5LmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsIHRoaXMuc2NyZWVuICE9PSAndGl0bGUnKTtcbiAgICB0aGlzLmVsSHVkLmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsIHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpO1xuXG4gICAgY29uc3Qgc2hvd01vZGFsID1cbiAgICAgIHRoaXMuc2NyZWVuID09PSAnc3VtbWFyeScgfHwgdGhpcy5zY3JlZW4gPT09ICd2aWN0b3J5JyB8fCB0aGlzLnNjcmVlbiA9PT0gJ2dhbWVvdmVyJztcbiAgICB0aGlzLmVsTW9kYWxPdmVybGF5LmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsICFzaG93TW9kYWwpO1xuXG4gICAgLy8gSGVhZGVyXG4gICAgdGhpcy5lbFNjZW5hcmlvTmFtZS50ZXh0Q29udGVudCA9IHRoaXMuc2NlbmFyaW8udGl0bGU7XG4gICAgdGhpcy5lbERheUJhZGdlLnRleHRDb250ZW50ID0gYERheSAke3RoaXMuZGF5fSAvICR7dGhpcy5zY2VuYXJpby5tYXhEYXlzfWA7XG4gICAgdGhpcy5lbEJyaWVmaW5nVGV4dC50ZXh0Q29udGVudCA9IGBHb2FsOiBBbGlnbiBcdTIyNjUke3RoaXMuc2NlbmFyaW8uZ29hbEFsaWdubWVudH0lIFx1MDBCNyBQZWFrIFx1MjI2NSR7dGhpcy5zY2VuYXJpby5nb2FsQ29nbml0aXZlfSUgXHUwMEI3IFNsZWVwIFx1MjI2NSR7dGhpcy5zY2VuYXJpby5nb2FsU2xlZXBRdWFsaXR5fSVgO1xuXG4gICAgLy8gTGl2ZSBNZXRyaWMgQmFyc1xuICAgIHRoaXMuZWxBbGlnbm1lbnRWYWwudGV4dENvbnRlbnQgPSBgJHt0aGlzLm1ldHJpY3MuYWxpZ25tZW50UGN0fSVgO1xuICAgIHRoaXMuZWxBbGlnbm1lbnRCYXIuc3R5bGUud2lkdGggPSBgJHt0aGlzLm1ldHJpY3MuYWxpZ25tZW50UGN0fSVgO1xuICAgIHRoaXMuZWxBbGlnbm1lbnRCYXIuZGF0YXNldC5zdGF0ZSA9XG4gICAgICB0aGlzLm1ldHJpY3MuYWxpZ25tZW50UGN0ID49IHRoaXMuc2NlbmFyaW8uZ29hbEFsaWdubWVudCA/ICdnb29kJyA6ICd3YXJuJztcblxuICAgIHRoaXMuZWxDb2duaXRpdmVWYWwudGV4dENvbnRlbnQgPSBgJHt0aGlzLm1ldHJpY3MuY29nbml0aXZlUGN0fSVgO1xuICAgIHRoaXMuZWxDb2duaXRpdmVCYXIuc3R5bGUud2lkdGggPSBgJHt0aGlzLm1ldHJpY3MuY29nbml0aXZlUGN0fSVgO1xuICAgIHRoaXMuZWxDb2duaXRpdmVCYXIuZGF0YXNldC5zdGF0ZSA9XG4gICAgICB0aGlzLm1ldHJpY3MuY29nbml0aXZlUGN0ID49IHRoaXMuc2NlbmFyaW8uZ29hbENvZ25pdGl2ZSA/ICdnb29kJyA6ICd3YXJuJztcblxuICAgIHRoaXMuZWxTbGVlcFZhbC50ZXh0Q29udGVudCA9IGAke3RoaXMubWV0cmljcy5zbGVlcFF1YWxpdHlQY3R9JWA7XG4gICAgdGhpcy5lbFNsZWVwQmFyLnN0eWxlLndpZHRoID0gYCR7dGhpcy5tZXRyaWNzLnNsZWVwUXVhbGl0eVBjdH0lYDtcbiAgICB0aGlzLmVsU2xlZXBCYXIuZGF0YXNldC5zdGF0ZSA9XG4gICAgICB0aGlzLm1ldHJpY3Muc2xlZXBRdWFsaXR5UGN0ID49IHRoaXMuc2NlbmFyaW8uZ29hbFNsZWVwUXVhbGl0eSA/ICdnb29kJyA6ICd3YXJuJztcblxuICAgIHRoaXMuZWxKZXRMYWdWYWwudGV4dENvbnRlbnQgPSBgJHt0aGlzLm1ldHJpY3MubmV4dFNvY2lhbEpldExhZ30lYDtcbiAgICB0aGlzLmVsSmV0TGFnQmFyLnN0eWxlLndpZHRoID0gYCR7dGhpcy5tZXRyaWNzLm5leHRTb2NpYWxKZXRMYWd9JWA7XG4gICAgY29uc3QgZWZmUGN0ID0gTWF0aC5yb3VuZCh0aGlzLm1ldHJpY3Muc2NoZWR1bGVFZmZlY3RpdmVuZXNzICogMTAwKTtcbiAgICB0aGlzLmVsSmV0TGFnRWZmZWN0LnRleHRDb250ZW50ID1cbiAgICAgIHRoaXMubWV0cmljcy5uZXh0U29jaWFsSmV0TGFnID49IDQ1XG4gICAgICAgID8gYEdyb2dneSBcdTAwQjcgJHtlZmZQY3R9JSBzaGlmdCBwb3dlcmBcbiAgICAgICAgOiB0aGlzLm1ldHJpY3MubmV4dFNvY2lhbEpldExhZyA+PSAyMFxuICAgICAgICAgID8gYE1pbGQgZHJpZnQgXHUwMEI3ICR7ZWZmUGN0fSUgcG93ZXJgXG4gICAgICAgICAgOiBgU3RlYWR5IFx1MDBCNyAke2VmZlBjdH0lIHBvd2VyYDtcblxuICAgIC8vIFNlbGVjdGVkIFRva2VuIENvbnRyb2xzXG4gICAgY29uc3QgdEluZm8gPSBUT0tFTl9JTkZPW3RoaXMuc2VsZWN0ZWRUb2tlbl07XG4gICAgY29uc3QgaG91ciA9IHRoaXMucmVuZGVyZXIuZ2V0SG91ckZvclRva2VuKHRoaXMuc2NoZWR1bGUsIHRoaXMuc2VsZWN0ZWRUb2tlbik7XG4gICAgY29uc3QgZW5hYmxlZCA9XG4gICAgICB0aGlzLnNlbGVjdGVkVG9rZW4gPT09ICdjYWZmZWluZSdcbiAgICAgICAgPyB0aGlzLnNjaGVkdWxlLmNhZmZlaW5lRW5hYmxlZFxuICAgICAgICA6IHRoaXMuc2VsZWN0ZWRUb2tlbiA9PT0gJ3Bob25lJ1xuICAgICAgICAgID8gdGhpcy5zY2hlZHVsZS5waG9uZUVuYWJsZWRcbiAgICAgICAgICA6IHRydWU7XG5cbiAgICB0aGlzLmVsVG9rZW5UaXRsZS50ZXh0Q29udGVudCA9IHRJbmZvLm5hbWU7XG4gICAgdGhpcy5lbFRva2VuVGltZS50ZXh0Q29udGVudCA9IGVuYWJsZWQgPyBmb3JtYXRIb3VyMjQoaG91cikgOiAnT0ZGJztcbiAgICB0aGlzLmVsVG9rZW5IaW50LnRleHRDb250ZW50ID0gdEluZm8uaGludDtcbiAgICB0aGlzLmVsVG9rZW5TbGlkZXIudmFsdWUgPSBTdHJpbmcoaG91cik7XG4gICAgdGhpcy5lbFRva2VuU2xpZGVyLmRpc2FibGVkID0gdGhpcy5zaW11bGF0aW5nO1xuXG4gICAgdGhpcy5lbFRva2VuVG9nZ2xlQnRuLmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsICF0SW5mby50b2dnbGVhYmxlKTtcbiAgICBpZiAodEluZm8udG9nZ2xlYWJsZSkge1xuICAgICAgdGhpcy5lbFRva2VuVG9nZ2xlQnRuLnRleHRDb250ZW50ID0gZW5hYmxlZCA/ICdUdXJuIE9mZicgOiAnVHVybiBPbic7XG4gICAgICB0aGlzLmVsVG9rZW5Ub2dnbGVCdG4uY2xhc3NMaXN0LnRvZ2dsZSgnaXMtb2ZmJywgIWVuYWJsZWQpO1xuICAgIH1cblxuICAgIHRoaXMuZWxUb2tlbkJ1dHRvbnMuZm9yRWFjaCgoYnRuKSA9PiB7XG4gICAgICBjb25zdCBpZCA9IGJ0bi5kYXRhc2V0LnRva2VuU2VsZWN0IGFzIFRva2VuSWQ7XG4gICAgICBidG4uY2xhc3NMaXN0LnRvZ2dsZSgnYWN0aXZlJywgaWQgPT09IHRoaXMuc2VsZWN0ZWRUb2tlbik7XG4gICAgICBjb25zdCBpc09mZiA9XG4gICAgICAgIChpZCA9PT0gJ2NhZmZlaW5lJyAmJiAhdGhpcy5zY2hlZHVsZS5jYWZmZWluZUVuYWJsZWQpIHx8XG4gICAgICAgIChpZCA9PT0gJ3Bob25lJyAmJiAhdGhpcy5zY2hlZHVsZS5waG9uZUVuYWJsZWQpO1xuICAgICAgYnRuLmNsYXNzTGlzdC50b2dnbGUoJ211dGVkLXRva2VuJywgaXNPZmYpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5lbFJ1bkRheUJ0bi50ZXh0Q29udGVudCA9IHRoaXMuc2ltdWxhdGluZyA/ICdTa2lwIHRvIFN1bW1hcnknIDogYFNpbXVsYXRlIERheSAke3RoaXMuZGF5fWA7XG4gICAgdGhpcy51cGRhdGVNdXRlTGFiZWwoKTtcblxuICAgIGlmIChzaG93TW9kYWwpIHtcbiAgICAgIHRoaXMucmVuZGVyTW9kYWwoKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHJlbmRlck1vZGFsKCk6IHZvaWQge1xuICAgIGNvbnN0IG0gPSB0aGlzLm1ldHJpY3M7XG4gICAgaWYgKHRoaXMuc2NyZWVuID09PSAnc3VtbWFyeScpIHtcbiAgICAgIHRoaXMuZWxNb2RhbFRpdGxlLnRleHRDb250ZW50ID0gYERheSAke3RoaXMuZGF5fSBDb21wbGV0ZWA7XG4gICAgICB0aGlzLmVsTW9kYWxTdWJ0aXRsZS50ZXh0Q29udGVudCA9IGBTQ04gUGhhc2U6ICR7Zm9ybWF0UGhhc2VPZmZzZXQodGhpcy5waGFzZU9mZnNldCl9IFx1MDBCNyBNZWxhdG9uaW4gSG9yaXpvbjogJHtmb3JtYXRIb3VyMjQobS5tZWxhdG9uaW5PbnNldEhvdXIpfWA7XG4gICAgICB0aGlzLmVsTW9kYWxQcmltYXJ5QnRuLnRleHRDb250ZW50ID0gYENvbnRpbnVlIHRvIERheSAke3RoaXMuZGF5ICsgMX1gO1xuICAgICAgdGhpcy5lbE1vZGFsU2Vjb25kYXJ5QnRuLnRleHRDb250ZW50ID0gJ1Jlc3RhcnQgU2NlbmFyaW8nO1xuICAgIH0gZWxzZSBpZiAodGhpcy5zY3JlZW4gPT09ICd2aWN0b3J5Jykge1xuICAgICAgY29uc3QgYXZnID0gTWF0aC5yb3VuZCh0aGlzLnNjb3JlIC8gTWF0aC5tYXgoMSwgdGhpcy5kYXkpKTtcbiAgICAgIHRoaXMuZWxNb2RhbFRpdGxlLnRleHRDb250ZW50ID0gJ0hvcml6b24gQWxpZ25lZCc7XG4gICAgICB0aGlzLmVsTW9kYWxTdWJ0aXRsZS50ZXh0Q29udGVudCA9IGAke3RoaXMuc2NlbmFyaW8udGl0bGV9IG1hc3RlcmVkIGluICR7dGhpcy5kYXl9IGRheXMgXHUwMEI3IFNjb3JlICR7YXZnfWA7XG4gICAgICB0aGlzLmVsTW9kYWxQcmltYXJ5QnRuLnRleHRDb250ZW50ID1cbiAgICAgICAgdGhpcy5zY2VuYXJpb0luZGV4IDwgU0NFTkFSSU9TLmxlbmd0aCAtIDEgPyAnTmV4dCBTY2VuYXJpbycgOiAnUGxheSBBZ2Fpbic7XG4gICAgICB0aGlzLmVsTW9kYWxTZWNvbmRhcnlCdG4udGV4dENvbnRlbnQgPSAnQWxsIFNjZW5hcmlvcyc7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuZWxNb2RhbFRpdGxlLnRleHRDb250ZW50ID1cbiAgICAgICAgdGhpcy5zb2NpYWxKZXRMYWcgPj0gMTAwID8gJ0NpcmNhZGlhbiBCdXJub3V0JyA6ICdDbG9jayBTdGlsbCBEcmlmdGluZyc7XG4gICAgICB0aGlzLmVsTW9kYWxTdWJ0aXRsZS50ZXh0Q29udGVudCA9IGBGaW5hbCBBbGlnbm1lbnQgJHttLmFsaWdubWVudFBjdH0lIChHb2FsICR7dGhpcy5zY2VuYXJpby5nb2FsQWxpZ25tZW50fSUpIFx1MDBCNyBTbGVlcCAke20uc2xlZXBRdWFsaXR5UGN0fSVgO1xuICAgICAgdGhpcy5lbE1vZGFsUHJpbWFyeUJ0bi50ZXh0Q29udGVudCA9ICdSZXRyeSBTY2VuYXJpbyc7XG4gICAgICB0aGlzLmVsTW9kYWxTZWNvbmRhcnlCdG4udGV4dENvbnRlbnQgPSAnQWxsIFNjZW5hcmlvcyc7XG4gICAgfVxuXG4gICAgdGhpcy5lbE1vZGFsU3RhdHMuaW5uZXJIVE1MID0gYFxuICAgICAgPGRpdiBjbGFzcz1cInN0YXQtY2hpcFwiPjxzcGFuPkFsaWdubWVudDwvc3Bhbj48c3Ryb25nPiR7bS5hbGlnbm1lbnRQY3R9JTwvc3Ryb25nPjwvZGl2PlxuICAgICAgPGRpdiBjbGFzcz1cInN0YXQtY2hpcFwiPjxzcGFuPlBlYWsgRm9jdXM8L3NwYW4+PHN0cm9uZz4ke20uY29nbml0aXZlUGN0fSU8L3N0cm9uZz48L2Rpdj5cbiAgICAgIDxkaXYgY2xhc3M9XCJzdGF0LWNoaXBcIj48c3Bhbj5TbGVlcCBRdWFsaXR5PC9zcGFuPjxzdHJvbmc+JHttLnNsZWVwUXVhbGl0eVBjdH0lPC9zdHJvbmc+PC9kaXY+XG4gICAgICA8ZGl2IGNsYXNzPVwic3RhdC1jaGlwXCI+PHNwYW4+U29jaWFsIEpldCBMYWc8L3NwYW4+PHN0cm9uZz4ke3RoaXMuc29jaWFsSmV0TGFnfSU8L3N0cm9uZz48L2Rpdj5cbiAgICBgO1xuXG4gICAgdGhpcy5lbE1vZGFsSW5zaWdodHMuaW5uZXJIVE1MID0gbS5pbnNpZ2h0c1xuICAgICAgLm1hcCgoaW5zKSA9PiBgPGxpIGNsYXNzPVwiaW5zaWdodC0ke2lucy50b25lfVwiPiR7aW5zLnRleHR9PC9saT5gKVxuICAgICAgLmpvaW4oJycpO1xuICB9XG5cbiAgcHJpdmF0ZSByZWdpc3RlcldpbmRvd0hhbmRsZSgpOiB2b2lkIHtcbiAgICBjb25zdCBzZWxmID0gdGhpcztcbiAgICB3aW5kb3cuZ2FtZSA9IHtcbiAgICAgIGdldCBzdGF0ZSgpIHtcbiAgICAgICAgcmV0dXJuIHtcbiAgICAgICAgICBzY3JlZW46IHNlbGYuc2NyZWVuLFxuICAgICAgICAgIHNjb3JlOiBzZWxmLnNjb3JlLFxuICAgICAgICAgIGxpdmVzOiBNYXRoLm1heCgwLCBzZWxmLnNjZW5hcmlvLm1heERheXMgLSBzZWxmLmRheSArIDEpLFxuICAgICAgICAgIHNjZW5hcmlvSWQ6IHNlbGYuc2NlbmFyaW8uaWQsXG4gICAgICAgICAgc2NlbmFyaW9JbmRleDogc2VsZi5zY2VuYXJpb0luZGV4LFxuICAgICAgICAgIGRheTogc2VsZi5kYXksXG4gICAgICAgICAgbWF4RGF5czogc2VsZi5zY2VuYXJpby5tYXhEYXlzLFxuICAgICAgICAgIHBoYXNlT2Zmc2V0OiBOdW1iZXIoc2VsZi5waGFzZU9mZnNldC50b0ZpeGVkKDIpKSxcbiAgICAgICAgICBzb2NpYWxKZXRMYWc6IHNlbGYuc29jaWFsSmV0TGFnLFxuICAgICAgICAgIGFsaWdubWVudFBjdDogc2VsZi5tZXRyaWNzLmFsaWdubWVudFBjdCxcbiAgICAgICAgICBjb2duaXRpdmVQY3Q6IHNlbGYubWV0cmljcy5jb2duaXRpdmVQY3QsXG4gICAgICAgICAgc2xlZXBRdWFsaXR5UGN0OiBzZWxmLm1ldHJpY3Muc2xlZXBRdWFsaXR5UGN0LFxuICAgICAgICAgIHNpbXVsYXRpbmc6IHNlbGYuc2ltdWxhdGluZyxcbiAgICAgICAgICBzaW1Ib3VyOiBOdW1iZXIoc2VsZi5zaW1Ib3VyLnRvRml4ZWQoMikpLFxuICAgICAgICAgIHNlbGVjdGVkVG9rZW46IHNlbGYuc2VsZWN0ZWRUb2tlbixcbiAgICAgICAgICBzY2hlZHVsZTogeyAuLi5zZWxmLnNjaGVkdWxlIH0sXG4gICAgICAgICAgcGxheWVyOiB7XG4gICAgICAgICAgICB4OiBNYXRoLnJvdW5kKHNlbGYuZ2VvLmN4KSxcbiAgICAgICAgICAgIHk6IE1hdGgucm91bmQoc2VsZi5nZW8uY3kpLFxuICAgICAgICAgICAgcGhhc2VPZmZzZXQ6IE51bWJlcihzZWxmLnBoYXNlT2Zmc2V0LnRvRml4ZWQoMikpLFxuICAgICAgICAgICAgc29jaWFsSmV0TGFnOiBzZWxmLnNvY2lhbEpldExhZyxcbiAgICAgICAgICB9LFxuICAgICAgICB9O1xuICAgICAgfSxcbiAgICAgIHNpbShzZWNvbmRzOiBudW1iZXIpIHtcbiAgICAgICAgY29uc3Qgc3RlcHMgPSBNYXRoLm1heCgxLCBNYXRoLmNlaWwoc2Vjb25kcyAvICgxIC8gNjApKSk7XG4gICAgICAgIGNvbnN0IGR0ID0gc2Vjb25kcyAvIHN0ZXBzO1xuICAgICAgICBmb3IgKGxldCBpID0gMDsgaSA8IHN0ZXBzOyBpKyspIHtcbiAgICAgICAgICBzZWxmLnN0ZXAoZHQpO1xuICAgICAgICB9XG4gICAgICAgIHNlbGYucmVuZGVyRnJhbWUoKTtcbiAgICAgIH0sXG4gICAgICBwYXVzZSgpIHtcbiAgICAgICAgc2VsZi5wYXVzZWQgPSB0cnVlO1xuICAgICAgfSxcbiAgICAgIHJlc3VtZSgpIHtcbiAgICAgICAgc2VsZi5wYXVzZWQgPSBmYWxzZTtcbiAgICAgICAgc2VsZi5sYXN0UmFmTXMgPSBwZXJmb3JtYW5jZS5ub3coKTtcbiAgICAgIH0sXG4gICAgICBzdGFydFNjZW5hcmlvKGluZGV4PzogbnVtYmVyKSB7XG4gICAgICAgIHNlbGYuc3RhcnRTY2VuYXJpbyhpbmRleCA/PyBzZWxmLnNjZW5hcmlvSW5kZXgpO1xuICAgICAgfSxcbiAgICAgIHJ1bkRheSgpIHtcbiAgICAgICAgc2VsZi5ydW5EYXkoKTtcbiAgICAgIH0sXG4gICAgICBuZXh0RGF5KCkge1xuICAgICAgICBzZWxmLm5leHREYXkoKTtcbiAgICAgIH0sXG4gICAgICBzZXRUb2tlbkhvdXIodG9rZW46IFRva2VuSWQsIGhvdXI6IG51bWJlcikge1xuICAgICAgICBzZWxmLnNldFRva2VuSG91cih0b2tlbiwgaG91cik7XG4gICAgICB9LFxuICAgICAgdG9nZ2xlVG9rZW4odG9rZW46ICdjYWZmZWluZScgfCAncGhvbmUnKSB7XG4gICAgICAgIHNlbGYudG9nZ2xlVG9rZW4odG9rZW4pO1xuICAgICAgfSxcbiAgICB9O1xuICB9XG59XG5cbndpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdET01Db250ZW50TG9hZGVkJywgKCkgPT4ge1xuICBuZXcgTWVsYXRvbmluSG9yaXpvbkdhbWUoKTtcbn0pO1xuIl0sCiAgIm1hcHBpbmdzIjogIjs7QUE0REEsTUFBTSwwQkFBMEI7QUFHaEMsTUFBTSxtQkFBbUIsb0JBQUksUUFBMkI7QUFFeEQsV0FBUyxnQkFBOEM7QUFDckQsV0FBUSxXQUErQztBQUFBLEVBQ3pEO0FBRUEsV0FBUyxnQkFDUCxTQUNBLElBQ1k7QUFDWixRQUFJLGlCQUFpQixJQUFJLE9BQU8sR0FBRztBQUNqQyxhQUFPLFFBQVEsT0FBTyxJQUFJLE1BQU0sd0JBQXdCLENBQUM7QUFBQSxJQUMzRDtBQUNBLFdBQU8sSUFBSSxRQUFXLENBQUMsU0FBUyxXQUFXO0FBQ3pDLFVBQUksVUFBVTtBQUNkLFlBQU0sUUFBUSxXQUFXLE1BQU07QUFDN0IsWUFBSSxRQUFTO0FBQ2Isa0JBQVU7QUFDVix5QkFBaUIsSUFBSSxPQUFPO0FBQzVCLGdCQUFRO0FBQUEsVUFDTjtBQUFBLFFBQ0Y7QUFDQSxlQUFPLElBQUksTUFBTSx3QkFBd0IsQ0FBQztBQUFBLE1BQzVDLEdBQUcsdUJBQXVCO0FBRTFCLGNBQVEsUUFBUSxFQUNiLEtBQUssRUFBRSxFQUNQO0FBQUEsUUFDQyxDQUFDLFVBQVU7QUFDVCx1QkFBYSxLQUFLO0FBQ2xCLGNBQUksQ0FBQyxTQUFTO0FBQ1osc0JBQVU7QUFDVixvQkFBUSxLQUFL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
