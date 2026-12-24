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
  var WorkshopAudio = class {
    manager;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.manager = createAudio({
        bgmVolume: 0.34,
        sfxVolume: 0.75,
        muteStorageKey: "follicle_foundry_muted",
        defaultSfxMinGapMs: 40
      });
    }
    async init() {
      if (this.loaded) return;
      this.loaded = true;
      try {
        await this.manager.load({
          bgm: "assets/audio/workshop_bgm.mp3"
        });
      } catch {
      }
    }
    unlockAndStartBgm() {
      this.manager.unlock();
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.manager.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 600 });
      }
    }
    isMuted() {
      return this.manager.isMuted();
    }
    toggleMute() {
      const next = this.manager.toggleMute();
      if (!next && !this.bgmStarted) {
        this.unlockAndStartBgm();
      }
      return next;
    }
    getCtxAndBus() {
      if (this.manager.isMuted()) return null;
      const ctx = this.manager.context;
      const bus = this.manager.sfxGain;
      if (!ctx || !bus || ctx.state === "suspended") return null;
      return { ctx, bus };
    }
    /** Crisp mechanical pneumatic click when toggling a sorter gate */
    playGateSwitch(toFeed) {
      const audio = this.getCtxAndBus();
      if (!audio) return;
      const { ctx, bus } = audio;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(toFeed ? 320 : 240, now);
      osc.frequency.exponentialRampToValueAtTime(toFeed ? 540 : 170, now + 0.065);
      gain.gain.setValueAtTime(1e-3, now);
      gain.gain.linearRampToValueAtTime(0.16, now + 8e-3);
      gain.gain.exponentialRampToValueAtTime(1e-3, now + 0.08);
      osc.connect(gain);
      gain.connect(bus);
      osc.start(now);
      osc.stop(now + 0.09);
    }
    /** Soft harmonic intake chime for keratin or sulfur entering chamber */
    playPacketIntake(kind) {
      const audio = this.getCtxAndBus();
      if (!audio) return;
      const { ctx, bus } = audio;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = kind === "keratin" ? "sine" : "triangle";
      const baseFreq = kind === "keratin" ? 440 : 587.33;
      osc.frequency.setValueAtTime(baseFreq, now);
      osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.18, now + 0.09);
      gain.gain.setValueAtTime(1e-3, now);
      gain.gain.linearRampToValueAtTime(0.11, now + 0.01);
      gain.gain.exponentialRampToValueAtTime(1e-3, now + 0.13);
      osc.connect(gain);
      gain.connect(bus);
      osc.start(now);
      osc.stop(now + 0.14);
    }
    /** Subtle pneumatic whoosh when venting excess protein */
    playPacketVent() {
      const audio = this.getCtxAndBus();
      if (!audio) return;
      const { ctx, bus } = audio;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(220, now);
      osc.frequency.exponentialRampToValueAtTime(110, now + 0.09);
      gain.gain.setValueAtTime(1e-3, now);
      gain.gain.linearRampToValueAtTime(0.07, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(1e-3, now + 0.1);
      osc.connect(gain);
      gain.connect(bus);
      osc.start(now);
      osc.stop(now + 0.11);
    }
    /**
     * Deep Thrum + Matrix Snap:
     * Warm bass resonance filling the workshop when sulfur cross-link bonds lock in,
     * paired with a crisp geometric crystalline snap!
     */
    playBondLock(tier) {
      const audio = this.getCtxAndBus();
      if (!audio) return;
      const { ctx, bus } = audio;
      const now = ctx.currentTime;
      const rootFreq = tier === 1 ? 65.41 : tier === 2 ? 73.42 : 82.41;
      const subOsc = ctx.createOscillator();
      const harmOsc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const thrumGain = ctx.createGain();
      subOsc.type = "sine";
      subOsc.frequency.setValueAtTime(rootFreq, now);
      subOsc.frequency.exponentialRampToValueAtTime(rootFreq * 0.96, now + 0.52);
      harmOsc.type = "triangle";
      harmOsc.frequency.setValueAtTime(rootFreq * 2, now);
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(340 + tier * 90, now);
      filter.Q.setValueAtTime(2.4, now);
      thrumGain.gain.setValueAtTime(1e-3, now);
      thrumGain.gain.linearRampToValueAtTime(0.28 + tier * 0.04, now + 0.045);
      thrumGain.gain.exponentialRampToValueAtTime(1e-3, now + 0.58);
      subOsc.connect(filter);
      harmOsc.connect(filter);
      filter.connect(thrumGain);
      thrumGain.connect(bus);
      subOsc.start(now);
      harmOsc.start(now);
      subOsc.stop(now + 0.6);
      harmOsc.stop(now + 0.6);
      const snapOsc = ctx.createOscillator();
      const snapGain = ctx.createGain();
      snapOsc.type = "sine";
      const snapFreq = 880 + tier * 220;
      snapOsc.frequency.setValueAtTime(snapFreq, now);
      snapOsc.frequency.exponentialRampToValueAtTime(snapFreq * 1.45, now + 0.055);
      snapGain.gain.setValueAtTime(1e-3, now);
      snapGain.gain.linearRampToValueAtTime(0.14, now + 5e-3);
      snapGain.gain.exponentialRampToValueAtTime(1e-3, now + 0.09);
      snapOsc.connect(snapGain);
      snapGain.connect(bus);
      snapOsc.start(now);
      snapOsc.stop(now + 0.1);
    }
    /** Tuning click for cross-section die or bond strength selector */
    playTuneClick(pitchStep) {
      const audio = this.getCtxAndBus();
      if (!audio) return;
      const { ctx, bus } = audio;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      const freq = 360 + pitchStep * 95;
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.08, now + 0.05);
      gain.gain.setValueAtTime(1e-3, now);
      gain.gain.linearRampToValueAtTime(0.12, now + 6e-3);
      gain.gain.exponentialRampToValueAtTime(1e-3, now + 0.065);
      osc.connect(gain);
      gain.connect(bus);
      osc.start(now);
      osc.stop(now + 0.07);
    }
    /** Pressure spike warning chirp */
    playPressureWarn() {
      const audio = this.getCtxAndBus();
      if (!audio) return;
      const { ctx, bus } = audio;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sawtooth";
      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(900, now);
      osc.frequency.setValueAtTime(190, now);
      osc.frequency.linearRampToValueAtTime(150, now + 0.14);
      gain.gain.setValueAtTime(1e-3, now);
      gain.gain.linearRampToValueAtTime(0.13, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(1e-3, now + 0.16);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(bus);
      osc.start(now);
      osc.stop(now + 0.17);
    }
    /** Pressure blowout heavy clog thud + alarm */
    playBlowout() {
      const audio = this.getCtxAndBus();
      if (!audio) return;
      const { ctx, bus } = audio;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(140, now);
      osc.frequency.exponentialRampToValueAtTime(48, now + 0.38);
      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(600, now);
      gain.gain.setValueAtTime(1e-3, now);
      gain.gain.linearRampToValueAtTime(0.28, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(1e-3, now + 0.42);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(bus);
      osc.start(now);
      osc.stop(now + 0.44);
    }
    /** Pneumatic vent flush hiss */
    playFlush() {
      const audio = this.getCtxAndBus();
      if (!audio) return;
      const { ctx, bus } = audio;
      const now = ctx.currentTime;
      const bufferSize = Math.floor(ctx.sampleRate * 0.25);
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.45));
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;
      const filter = ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(1800, now);
      filter.frequency.exponentialRampToValueAtTime(600, now + 0.22);
      filter.Q.setValueAtTime(1.2, now);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.22, now);
      gain.gain.exponentialRampToValueAtTime(1e-3, now + 0.24);
      noise.connect(filter);
      filter.connect(gain);
      gain.connect(bus);
      noise.start(now);
    }
    /** Warm phase transition sweep */
    playPhaseChange(phase) {
      const audio = this.getCtxAndBus();
      if (!audio) return;
      const { ctx, bus } = audio;
      const now = ctx.currentTime;
      const freqs = phase === "growth" ? [261.63, 329.63] : phase === "transition" ? [329.63, 440] : [329.63, 246.94];
      freqs.forEach((f, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        const t0 = now + idx * 0.06;
        osc.frequency.setValueAtTime(f, t0);
        gain.gain.setValueAtTime(1e-3, t0);
        gain.gain.linearRampToValueAtTime(0.12, t0 + 0.02);
        gain.gain.exponentialRampToValueAtTime(1e-3, t0 + 0.22);
        osc.connect(gain);
        gain.connect(bus);
        osc.start(t0);
        osc.stop(t0 + 0.24);
      });
    }
    /** Satisfying triadic chime + deep thrum on order completion */
    playOrderComplete() {
      const audio = this.getCtxAndBus();
      if (!audio) return;
      const { ctx, bus } = audio;
      const now = ctx.currentTime;
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "triangle";
        const t0 = now + i * 0.065;
        osc.frequency.setValueAtTime(freq, t0);
        gain.gain.setValueAtTime(1e-3, t0);
        gain.gain.linearRampToValueAtTime(0.16, t0 + 0.015);
        gain.gain.exponentialRampToValueAtTime(1e-3, t0 + 0.32);
        osc.connect(gain);
        gain.connect(bus);
        osc.start(t0);
        osc.stop(t0 + 0.34);
      });
      this.playBondLock(3);
    }
    /** Low descending chord on permanent follicle dormancy */
    playDormancy() {
      const audio = this.getCtxAndBus();
      if (!audio) return;
      const { ctx, bus } = audio;
      const now = ctx.currentTime;
      const notes = [220, 185, 130.81];
      notes.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        const t0 = now + i * 0.14;
        osc.frequency.setValueAtTime(freq, t0);
        gain.gain.setValueAtTime(1e-3, t0);
        gain.gain.linearRampToValueAtTime(0.18, t0 + 0.03);
        gain.gain.exponentialRampToValueAtTime(1e-3, t0 + 0.55);
        osc.connect(gain);
        gain.connect(bus);
        osc.start(t0);
        osc.stop(t0 + 0.58);
      });
    }
    dispose() {
      this.manager.dispose();
    }
  };

  // src/orders.ts
  var INTRO_ORDERS = [
    {
      name: "STRAIGHT EYELASH",
      armorClass: "eyelash",
      geometry: "circle",
      bondTier: 1,
      baseKeratin: 5,
      baseSulfur: 2,
      timeBonus: 14,
      scoreValue: 150,
      isPlate: false
    },
    {
      name: "WAVY STRAND",
      armorClass: "hair",
      geometry: "oval",
      bondTier: 2,
      baseKeratin: 6,
      baseSulfur: 3,
      timeBonus: 15,
      scoreValue: 220,
      isPlate: false
    },
    {
      name: "TIGHT CURL HELIX",
      armorClass: "curl",
      geometry: "kidney",
      bondTier: 2,
      baseKeratin: 6,
      baseSulfur: 4,
      timeBonus: 16,
      scoreValue: 280,
      isPlate: false
    },
    {
      name: "FINGERNAIL PLATE",
      armorClass: "nail",
      geometry: "circle",
      bondTier: 3,
      baseKeratin: 7,
      baseSulfur: 5,
      timeBonus: 18,
      scoreValue: 360,
      isPlate: true
    }
  ];
  var ADVANCED_ORDERS = [
    {
      name: "GUARD EYELASH",
      armorClass: "eyelash",
      geometry: "circle",
      bondTier: 2,
      baseKeratin: 6,
      baseSulfur: 3,
      timeBonus: 14,
      scoreValue: 260,
      isPlate: false
    },
    {
      name: "SILK WAVE BRAID",
      armorClass: "hair",
      geometry: "oval",
      bondTier: 1,
      baseKeratin: 7,
      baseSulfur: 3,
      timeBonus: 14,
      scoreValue: 260,
      isPlate: false
    },
    {
      name: "SPRING COIL LOCK",
      armorClass: "curl",
      geometry: "kidney",
      bondTier: 3,
      baseKeratin: 7,
      baseSulfur: 5,
      timeBonus: 17,
      scoreValue: 380,
      isPlate: false
    },
    {
      name: "LAMINATED NAIL",
      armorClass: "nail",
      geometry: "oval",
      bondTier: 3,
      baseKeratin: 8,
      baseSulfur: 6,
      timeBonus: 18,
      scoreValue: 420,
      isPlate: true
    },
    {
      name: "ARMORED FINGERNAIL",
      armorClass: "nail",
      geometry: "circle",
      bondTier: 3,
      baseKeratin: 9,
      baseSulfur: 6,
      timeBonus: 19,
      scoreValue: 480,
      isPlate: true
    },
    {
      name: "SPIRAL KERATIN COIL",
      armorClass: "curl",
      geometry: "kidney",
      bondTier: 2,
      baseKeratin: 8,
      baseSulfur: 5,
      timeBonus: 16,
      scoreValue: 350,
      isPlate: false
    }
  ];
  function createOrderForIndex(orderIndex) {
    let tpl;
    if (orderIndex < INTRO_ORDERS.length) {
      tpl = INTRO_ORDERS[orderIndex];
    } else {
      const idx = (orderIndex - INTRO_ORDERS.length) % ADVANCED_ORDERS.length;
      tpl = ADVANCED_ORDERS[idx];
    }
    const tierScale = Math.floor(orderIndex / 5);
    return {
      id: orderIndex + 1,
      name: tpl.name,
      armorClass: tpl.armorClass,
      geometry: tpl.geometry,
      bondTier: tpl.bondTier,
      requiredKeratin: tpl.baseKeratin + Math.min(tierScale, 4),
      requiredSulfur: tpl.baseSulfur + Math.min(tierScale, 3),
      timeBonus: Math.max(11, tpl.timeBonus - Math.floor(tierScale * 0.6)),
      scoreValue: tpl.scoreValue + tierScale * 60,
      isPlate: tpl.isPlate
    };
  }
  function geometryLabel(geo) {
    switch (geo) {
      case "circle":
        return "CIRCLE";
      case "oval":
        return "OVAL";
      case "kidney":
        return "KIDNEY";
    }
  }
  function bondTierLabel(tier) {
    switch (tier) {
      case 1:
        return "LOW";
      case 2:
        return "MED";
      case 3:
        return "HIGH";
    }
  }

  // src/renderer.ts
  var COLORS = {
    bg: "#11161d",
    grid: "rgba(138, 172, 204, 0.065)",
    gridMajor: "rgba(138, 172, 204, 0.12)",
    trackBg: "rgba(20, 28, 38, 0.92)",
    trackStroke: "rgba(140, 172, 204, 0.25)",
    ink: "#ecf2f8",
    muted: "#8ea4bc",
    keratin: "#38d9c0",
    keratinDark: "#1b7a6d",
    sulfur: "#f5b841",
    sulfurDark: "#9e6c14",
    bond: "#a78bfa",
    danger: "#f25f5c",
    ok: "#4ade80"
  };
  function computeLayout(width, height) {
    const isCompact = height < 460 || width < 860;
    const topSafe = isCompact ? 62 : 82;
    const bottomSafe = isCompact ? 66 : 84;
    const playTop = topSafe;
    const playBottom = Math.max(playTop + 160, height - bottomSafe);
    const playHeight = playBottom - playTop;
    const centerY = playTop + playHeight * 0.5;
    const conveyorStartX = Math.max(18, width * 0.03);
    const gateX = width * 0.29;
    const chamberX = width * 0.48;
    const chamberR = Math.max(48, Math.min(playHeight * 0.27, width * 0.088, 92));
    const laneSpread = Math.min(playHeight * 0.29, chamberR * 1.35);
    const laneYs = [
      centerY - laneSpread,
      centerY,
      centerY + laneSpread
    ];
    const strandStartX = chamberX + chamberR + Math.max(14, width * 0.015);
    const strandEndX = Math.max(strandStartX + 120, width - Math.max(24, width * 0.04));
    return {
      width,
      height,
      topSafe,
      bottomSafe,
      playTop,
      playBottom,
      playHeight,
      conveyorStartX,
      gateX,
      chamberX,
      chamberY: centerY,
      chamberR,
      strandStartX,
      strandEndX,
      laneYs,
      gateHitRadius: Math.max(30, Math.min(42, laneSpread * 0.44))
    };
  }
  var WorkshopRenderer = class {
    render(ctx, layout, snap) {
      const { width, height } = layout;
      ctx.save();
      if (snap.shakeAmount > 0.1) {
        const sx = (Math.random() - 0.5) * snap.shakeAmount * 2;
        const sy = (Math.random() - 0.5) * snap.shakeAmount * 2;
        ctx.translate(sx, sy);
      }
      this.drawBlueprintBackground(ctx, layout, snap);
      this.drawConveyorLanes(ctx, layout, snap);
      this.drawPackets(ctx, layout, snap);
      this.drawSorterGates(ctx, layout, snap);
      this.drawStrandLoom(ctx, layout, snap);
      this.drawFollicleChamber(ctx, layout, snap);
      this.drawParticles(ctx, snap.particles);
      this.drawToasts(ctx, snap.toasts);
      ctx.restore();
    }
    drawBlueprintBackground(ctx, layout, snap) {
      const { width, height, chamberX, chamberY, chamberR } = layout;
      ctx.fillStyle = COLORS.bg;
      ctx.fillRect(0, 0, width, height);
      const glowColor = snap.blowoutActive ? "rgba(242, 95, 92, 0.16)" : snap.phase === "rest" ? "rgba(167, 139, 250, 0.13)" : snap.phase === "transition" ? "rgba(245, 184, 65, 0.14)" : "rgba(56, 217, 192, 0.11)";
      const radGrad = ctx.createRadialGradient(
        chamberX,
        chamberY,
        chamberR * 0.2,
        chamberX,
        chamberY,
        Math.max(width, height) * 0.55
      );
      radGrad.addColorStop(0, glowColor);
      radGrad.addColorStop(1, "rgba(17, 22, 29, 0)");
      ctx.fillStyle = radGrad;
      ctx.fillRect(0, 0, width, height);
      const step = 32;
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let x = 0; x <= width; x += step) {
        ctx.moveTo(x + 0.5, 0);
        ctx.lineTo(x + 0.5, height);
      }
      for (let y = 0; y <= height; y += step) {
        ctx.moveTo(0, y + 0.5);
        ctx.lineTo(width, y + 0.5);
      }
      ctx.strokeStyle = COLORS.grid;
      ctx.stroke();
      ctx.beginPath();
      for (let x = 0; x <= width; x += step * 4) {
        ctx.moveTo(x + 0.5, 0);
        ctx.lineTo(x + 0.5, height);
      }
      for (let y = 0; y <= height; y += step * 4) {
        ctx.moveTo(0, y + 0.5);
        ctx.lineTo(width, y + 0.5);
      }
      ctx.strokeStyle = COLORS.gridMajor;
      ctx.stroke();
    }
    drawConveyorLanes(ctx, layout, snap) {
      const laneNames = ["\u03B1-KERATIN", "SULFUR S-S", "MIXED FEED"];
      const laneAccents = [COLORS.keratin, COLORS.sulfur, "#7aa2f7"];
      const beltHalfH = Math.max(14, Math.min(20, layout.playHeight * 0.045));
      for (let lane = 0; lane < 3; lane++) {
        const y = layout.laneYs[lane];
        const isFeed = snap.gates[lane] === "feed";
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(layout.gateX, y);
        const midX = (layout.gateX + layout.chamberX) * 0.54;
        ctx.bezierCurveTo(
          midX,
          y,
          midX,
          layout.chamberY + (lane - 1) * (layout.chamberR * 0.42),
          layout.chamberX - layout.chamberR * 0.85,
          layout.chamberY + (lane - 1) * (layout.chamberR * 0.42)
        );
        ctx.lineWidth = beltHalfH * 1.1;
        ctx.strokeStyle = "rgba(20, 28, 38, 0.85)";
        ctx.stroke();
        ctx.lineWidth = 2;
        ctx.strokeStyle = isFeed ? snap.blowoutActive ? "rgba(242, 95, 92, 0.55)" : "rgba(56, 217, 192, 0.4)" : "rgba(140, 172, 204, 0.14)";
        ctx.stroke();
        ctx.restore();
        const ventDir = lane === 0 ? -1 : 1;
        const ventEndY = y + ventDir * Math.min(54, layout.playHeight * 0.13);
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(layout.gateX, y);
        ctx.lineTo(layout.gateX + 26, ventEndY);
        ctx.lineWidth = 10;
        ctx.lineCap = "round";
        ctx.strokeStyle = !isFeed ? "rgba(245, 184, 65, 0.26)" : "rgba(140, 172, 204, 0.09)";
        ctx.stroke();
        ctx.lineWidth = 1.5;
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = !isFeed ? COLORS.sulfur : "rgba(140, 172, 204, 0.25)";
        ctx.stroke();
        ctx.restore();
        const beltX = layout.conveyorStartX;
        const beltW = layout.gateX - beltX;
        ctx.save();
        ctx.fillStyle = COLORS.trackBg;
        ctx.strokeStyle = COLORS.trackStroke;
        ctx.lineWidth = 1.5;
        this.roundRect(ctx, beltX, y - beltHalfH, beltW, beltHalfH * 2, 7);
        ctx.fill();
        ctx.stroke();
        ctx.save();
        this.roundRect(ctx, beltX + 2, y - beltHalfH + 2, beltW - 4, beltHalfH * 2 - 4, 5);
        ctx.clip();
        const spacing = 26;
        const offset = snap.conveyorOffset * 58 % spacing;
        ctx.strokeStyle = isFeed ? "rgba(148, 174, 200, 0.2)" : "rgba(245, 184, 65, 0.16)";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        for (let cx = beltX - spacing + offset; cx < layout.gateX + spacing; cx += spacing) {
          ctx.moveTo(cx - 5, y - beltHalfH * 0.52);
          ctx.lineTo(cx + 3, y);
          ctx.lineTo(cx - 5, y + beltHalfH * 0.52);
        }
        ctx.stroke();
        ctx.restore();
        ctx.font = '400 10px "Space Mono", monospace';
        ctx.fillStyle = laneAccents[lane];
        ctx.textAlign = "left";
        ctx.textBaseline = "bottom";
        ctx.fillText(laneNames[lane], beltX + 4, y - beltHalfH - 4);
        ctx.restore();
      }
    }
    drawPackets(ctx, layout, snap) {
      const r = Math.max(9, Math.min(13, layout.playHeight * 0.032));
      for (const p of snap.packets) {
        if (!p.alive) continue;
        const laneY = layout.laneYs[p.lane];
        let x;
        let y;
        let alpha = 1;
        if (p.progress <= 1) {
          x = layout.conveyorStartX + (layout.gateX - layout.conveyorStartX) * p.progress;
          y = laneY;
        } else if (p.routed === "feed") {
          const t = Math.min(1, (p.progress - 1) / 0.55);
          const startX = layout.gateX;
          const endX = layout.chamberX - layout.chamberR * 0.65;
          const endY = layout.chamberY + (p.lane - 1) * (layout.chamberR * 0.35);
          x = startX + (endX - startX) * t;
          y = laneY + (endY - laneY) * (t * t * (3 - 2 * t));
          alpha = 1 - Math.max(0, (t - 0.75) / 0.25);
        } else {
          const t = Math.min(1, (p.progress - 1) / 0.38);
          const ventDir = p.lane === 0 ? -1 : 1;
          x = layout.gateX + 26 * t;
          y = laneY + ventDir * 52 * t;
          alpha = 1 - t;
        }
        ctx.save();
        ctx.globalAlpha = Math.max(0, alpha);
        ctx.translate(x, y);
        ctx.rotate(p.rotation);
        if (p.kind === "keratin") {
          this.drawPolygon(ctx, 6, r);
          ctx.fillStyle = COLORS.keratinDark;
          ctx.fill();
          ctx.lineWidth = 2;
          ctx.strokeStyle = COLORS.keratin;
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(-r * 0.45, -r * 0.25);
          ctx.lineTo(r * 0.45, r * 0.25);
          ctx.moveTo(-r * 0.45, r * 0.25);
          ctx.lineTo(r * 0.45, -r * 0.25);
          ctx.strokeStyle = "#d4fff8";
          ctx.lineWidth = 1.6;
          ctx.stroke();
        } else if (p.kind === "sulfur") {
          ctx.beginPath();
          ctx.moveTo(0, -r * 1.08);
          ctx.lineTo(r * 1.08, 0);
          ctx.lineTo(0, r * 1.08);
          ctx.lineTo(-r * 1.08, 0);
          ctx.closePath();
          ctx.fillStyle = COLORS.sulfurDark;
          ctx.fill();
          ctx.lineWidth = 2;
          ctx.strokeStyle = COLORS.sulfur;
          ctx.stroke();
          ctx.rotate(-p.rotation);
          ctx.font = '700 10px "Space Mono", monospace';
          ctx.fillStyle = "#fff5d6";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText("S", 0, 0.5);
        } else {
          this.drawStar(ctx, 8, r * 1.12, r * 0.68);
          ctx.fillStyle = "rgba(242, 95, 92, 0.35)";
          ctx.fill();
          ctx.lineWidth = 2;
          ctx.strokeStyle = COLORS.danger;
          ctx.stroke();
          ctx.rotate(-p.rotation);
          ctx.font = '700 11px "Chakra Petch", sans-serif';
          ctx.fillStyle = "#ffffff";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText("!", 0, 0.5);
        }
        ctx.restore();
      }
    }
    drawSorterGates(ctx, layout, snap) {
      const r = Math.max(19, Math.min(24, layout.gateHitRadius * 0.65));
      for (let lane = 0; lane < 3; lane++) {
        const gx = layout.gateX;
        const gy = layout.laneYs[lane];
        const isFeed = snap.gates[lane] === "feed";
        const anim = snap.gateAnim[lane];
        const isHovered = snap.hoveredGate === lane;
        ctx.save();
        ctx.translate(gx, gy);
        ctx.beginPath();
        ctx.arc(0, 0, r + (isHovered ? 3 : 0), 0, Math.PI * 2);
        ctx.fillStyle = isFeed ? "rgba(18, 36, 40, 0.96)" : "rgba(42, 32, 18, 0.96)";
        ctx.fill();
        ctx.lineWidth = isHovered ? 2.5 : 2;
        ctx.strokeStyle = isFeed ? COLORS.keratin : COLORS.sulfur;
        ctx.stroke();
        const ventSign = lane === 0 ? -1 : 1;
        const bladeAngle = anim * ventSign * (Math.PI * 0.34);
        ctx.save();
        ctx.rotate(bladeAngle);
        ctx.beginPath();
        ctx.moveTo(-r * 0.52, 0);
        ctx.lineTo(r * 0.48, 0);
        ctx.lineTo(r * 0.16, -r * 0.32);
        ctx.moveTo(r * 0.48, 0);
        ctx.lineTo(r * 0.16, r * 0.32);
        ctx.lineWidth = 2.6;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.strokeStyle = isFeed ? COLORS.keratin : COLORS.sulfur;
        ctx.stroke();
        ctx.restore();
        ctx.beginPath();
        ctx.arc(-r * 0.88, -r * 0.78, 9, 0, Math.PI * 2);
        ctx.fillStyle = "#182230";
        ctx.fill();
        ctx.lineWidth = 1.2;
        ctx.strokeStyle = "rgba(236, 242, 248, 0.4)";
        ctx.stroke();
        ctx.font = '700 10px "Space Mono", monospace';
        ctx.fillStyle = COLORS.ink;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(String(lane + 1), -r * 0.88, -r * 0.75);
        ctx.font = '700 9px "Space Mono", monospace';
        ctx.fillStyle = isFeed ? COLORS.keratin : COLORS.sulfur;
        ctx.textAlign = "center";
        ctx.textBaseline = "top";
        ctx.fillText(isFeed ? "FEED" : "VENT", 0, r + 4);
        ctx.restore();
      }
    }
    drawFollicleChamber(ctx, layout, snap) {
      const { chamberX: cx, chamberY: cy, chamberR: r } = layout;
      ctx.save();
      ctx.translate(cx, cy);
      const pulseScale = 1 + snap.chamberPulse * 0.05;
      ctx.scale(pulseScale, pulseScale);
      ctx.beginPath();
      ctx.arc(0, 0, r + 14, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(15, 22, 30, 0.95)";
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = "rgba(148, 174, 200, 0.24)";
      ctx.stroke();
      const pStart = 132 * Math.PI / 180;
      const pEnd = 228 * Math.PI / 180;
      const pFrac = Math.max(0, Math.min(1, snap.pressure / 100));
      this.drawArcGauge(
        ctx,
        r + 22,
        pStart,
        pEnd,
        pFrac,
        snap.blowoutActive || snap.pressure > 75 ? COLORS.danger : COLORS.sulfur,
        5
      );
      const fStart = -48 * Math.PI / 180;
      const fEnd = 48 * Math.PI / 180;
      const fFrac = Math.max(0, Math.min(1, snap.fatigue / 100));
      this.drawArcGauge(
        ctx,
        r + 22,
        fEnd,
        fStart,
        fFrac,
        snap.fatigue > 78 ? COLORS.danger : snap.phase === "rest" ? COLORS.bond : "#7aa2f7",
        5,
        true
      );
      const phaseColor = snap.phase === "growth" ? COLORS.keratin : snap.phase === "transition" ? COLORS.sulfur : COLORS.bond;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fillStyle = "#131c26";
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = snap.blowoutActive ? COLORS.danger : phaseColor;
      ctx.stroke();
      ctx.save();
      const rotSpeed = snap.phase === "growth" ? 0.55 : snap.phase === "transition" ? 1.8 : 0.15;
      ctx.rotate(snap.time * rotSpeed);
      ctx.strokeStyle = snap.blowoutActive ? "rgba(242, 95, 92, 0.45)" : "rgba(236, 242, 248, 0.22)";
      ctx.lineWidth = 1.5;
      for (let i = 0; i < 12; i++) {
        const a = i * Math.PI / 6;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * (r - 9), Math.sin(a) * (r - 9));
        ctx.lineTo(Math.cos(a) * (r - 3), Math.sin(a) * (r - 3));
        ctx.stroke();
      }
      ctx.restore();
      this.drawCrossSectionDie(ctx, r * 0.56, snap);
      if (snap.blowoutActive) {
        const flash = 0.55 + 0.45 * Math.sin(snap.time * 12);
        ctx.beginPath();
        ctx.arc(0, 0, r + 4, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(242, 95, 92, ${0.22 + flash * 0.16})`;
        ctx.fill();
        ctx.lineWidth = 3;
        ctx.strokeStyle = COLORS.danger;
        ctx.stroke();
        ctx.font = '700 13px "Chakra Petch", sans-serif';
        ctx.fillStyle = "#ffffff";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("PRESSURE BLOWOUT", 0, -7);
        ctx.font = '400 10px "Space Mono", monospace';
        ctx.fillStyle = "#ffd1d0";
        ctx.fillText("PRESS SPACE / FLUSH", 0, 10);
      }
      const phaseText = snap.phase === "growth" ? "PHASE: GROWTH" : snap.phase === "transition" ? "PHASE: TRANSITION" : "PHASE: REST";
      ctx.font = '700 11px "Space Mono", monospace';
      ctx.fillStyle = phaseColor;
      ctx.textAlign = "center";
      ctx.textBaseline = "bottom";
      ctx.fillText(phaseText, 0, -r - 22);
      ctx.font = '400 10px "Space Mono", monospace';
      ctx.textBaseline = "top";
      ctx.fillStyle = snap.pressure > 75 ? COLORS.danger : COLORS.muted;
      ctx.textAlign = "right";
      ctx.fillText(`PRES ${Math.round(snap.pressure)}%`, -8, r + 24);
      ctx.fillStyle = snap.fatigue > 78 ? COLORS.danger : COLORS.muted;
      ctx.textAlign = "left";
      ctx.fillText(`FATIGUE ${Math.round(snap.fatigue)}%`, 8, r + 24);
      ctx.restore();
    }
    drawCrossSectionDie(ctx, dieR, snap) {
      const { ovalness, kidneyness } = snap.geoMorph;
      const isMatch = snap.geometry === snap.order.geometry;
      ctx.save();
      ctx.strokeStyle = "rgba(148, 174, 200, 0.22)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(-dieR * 1.25, 0);
      ctx.lineTo(dieR * 1.25, 0);
      ctx.moveTo(0, -dieR * 1.25);
      ctx.lineTo(0, dieR * 1.25);
      ctx.stroke();
      ctx.beginPath();
      const steps = 48;
      for (let i = 0; i <= steps; i++) {
        const a = i / steps * Math.PI * 2;
        const scaleX = 1 + ovalness * 0.26 + kidneyness * 0.28;
        const scaleY = 1 - ovalness * 0.36 - kidneyness * 0.44;
        let px = Math.cos(a) * dieR * scaleX;
        let py = Math.sin(a) * dieR * scaleY;
        if (kidneyness > 0.01) {
          const indent = Math.exp(-Math.pow(px / (dieR * 0.58), 2));
          if (Math.sin(a) > 0) {
            py -= indent * dieR * 0.42 * kidneyness;
          } else {
            py -= indent * dieR * 0.12 * kidneyness;
          }
        }
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fillStyle = isMatch ? "rgba(56, 217, 192, 0.2)" : "rgba(245, 184, 65, 0.14)";
      ctx.fill();
      ctx.lineWidth = 2.6;
      ctx.strokeStyle = isMatch ? COLORS.keratin : COLORS.sulfur;
      ctx.stroke();
      ctx.font = '700 10px "Space Mono", monospace';
      ctx.fillStyle = COLORS.ink;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const shortName = snap.geometry === "circle" ? "STRAIGHT" : snap.geometry === "oval" ? "WAVY" : "CURLY";
      ctx.fillText(shortName, 0, 0);
      ctx.restore();
    }
    drawStrandLoom(ctx, layout, snap) {
      const startX = layout.strandStartX;
      const endX = layout.strandEndX;
      const loomW = endX - startX;
      const cy = layout.chamberY;
      const loomH = Math.min(layout.playHeight * 0.72, layout.chamberR * 2.15);
      ctx.save();
      ctx.fillStyle = "rgba(15, 22, 30, 0.62)";
      ctx.strokeStyle = "rgba(148, 174, 200, 0.2)";
      ctx.lineWidth = 1.5;
      this.roundRect(ctx, startX - 8, cy - loomH * 0.5, loomW + 16, loomH, 12);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = "rgba(148, 174, 200, 0.22)";
      ctx.lineWidth = 1;
      const rulerY = cy + loomH * 0.5 - 14;
      for (let i = 0; i <= 10; i++) {
        const rx = startX + loomW * i / 10;
        const tickH = i % 5 === 0 ? 8 : 4;
        ctx.beginPath();
        ctx.moveTo(rx, rulerY);
        ctx.lineTo(rx, rulerY - tickH);
        ctx.stroke();
      }
      ctx.font = '400 10px "Space Mono", monospace';
      ctx.fillStyle = COLORS.muted;
      ctx.textAlign = "left";
      ctx.textBaseline = "top";
      ctx.fillText(
        snap.order.isPlate ? "KERATIN ARMOR PLATE LOOM" : "KERATIN HELIX LOOM",
        startX + 4,
        cy - loomH * 0.5 + 8
      );
      const pipR = 4.5;
      const pipGap = 13;
      const totalPips = snap.sulfurRequired;
      const pipStartX = endX - totalPips * pipGap;
      const pipY = cy - loomH * 0.5 + 13;
      for (let i = 0; i < totalPips; i++) {
        const filled = i < snap.sulfurCount;
        ctx.beginPath();
        ctx.arc(pipStartX + i * pipGap, pipY, pipR, 0, Math.PI * 2);
        ctx.fillStyle = filled ? COLORS.sulfur : "rgba(245, 184, 65, 0.14)";
        ctx.fill();
        ctx.lineWidth = 1.2;
        ctx.strokeStyle = COLORS.sulfur;
        ctx.stroke();
      }
      const detachShift = snap.phase === "transition" ? Math.pow(snap.transitionProgress, 1.8) * (loomW * 0.9) : 0;
      const visibleRatio = Math.max(0.06, snap.keratinRatio);
      const strandLen = loomW * 0.92 * visibleRatio;
      ctx.save();
      this.roundRect(ctx, startX - 6, cy - loomH * 0.5 + 2, loomW + 12, loomH - 4, 10);
      ctx.clip();
      if (snap.order.isPlate) {
        this.drawLaminatedPlate(ctx, startX + detachShift, cy, strandLen, loomH * 0.34, snap);
      } else {
        this.drawBraidedHelix(ctx, startX + detachShift, cy, strandLen, loomH * 0.32, snap, 1);
      }
      ctx.restore();
      ctx.restore();
    }
    drawLaminatedPlate(ctx, originX, cy, length, maxAmp, snap) {
      const offsets = [-maxAmp * 0.55, 0, maxAmp * 0.55];
      if (length > 18) {
        ctx.save();
        ctx.fillStyle = "rgba(56, 217, 192, 0.11)";
        ctx.strokeStyle = "rgba(245, 184, 65, 0.48)";
        ctx.lineWidth = 1.8;
        this.roundRect(ctx, originX, cy - maxAmp * 0.85, length, maxAmp * 1.7, 14);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      for (const dy of offsets) {
        this.drawBraidedHelix(ctx, originX, cy + dy, length, maxAmp * 0.24, snap, 0.72);
      }
    }
    drawBraidedHelix(ctx, originX, cy, length, maxAmp, snap, thicknessScale) {
      const { ovalness, kidneyness } = snap.geoMorph;
      const samples = Math.max(24, Math.floor(length / 4));
      let pulseTighten = 0;
      for (const gp of snap.glowPulses) {
        pulseTighten = Math.max(pulseTighten, gp.strength * 0.22);
      }
      const getCenterPoint = (t) => {
        const dist = t * length;
        const waveAmp = ovalness * maxAmp * 0.62 * (1 - pulseTighten);
        const curlAmp = kidneyness * maxAmp * 0.68 * (1 - pulseTighten);
        const waveY = Math.sin(dist * 0.042 - snap.time * 1.6) * waveAmp;
        const curlAngle = dist * 0.095 - snap.time * 2.2;
        const curlX = Math.cos(curlAngle) * curlAmp * 0.36;
        const curlY = Math.sin(curlAngle) * curlAmp;
        return {
          x: originX + dist + curlX,
          y: cy + waveY + curlY
        };
      };
      const strandColors = [
        "#38d9c0",
        // Bio-teal
        "#7ee8fa",
        // Pale cyan highlight
        "#2bb6a8"
        // Deep keratin teal
      ];
      const braidRadius = (6.5 + snap.bondTier * 1.5) * thicknessScale * (1 - pulseTighten * 0.35);
      const braidFreq = 0.085 + snap.bondTier * 0.015;
      for (let s = 0; s < 3; s++) {
        const phaseOffset = s * Math.PI * 2 / 3;
        ctx.beginPath();
        for (let i = 0; i <= samples; i++) {
          const t = i / samples;
          const dist = t * length;
          const base = getCenterPoint(t);
          const braidAngle = dist * braidFreq + phaseOffset - snap.time * 2.5;
          const bx = base.x;
          const by = base.y + Math.sin(braidAngle) * braidRadius;
          if (i === 0) ctx.moveTo(bx, by);
          else ctx.lineTo(bx, by);
        }
        ctx.lineWidth = (s === 1 ? 2.2 : 3.1) * thicknessScale;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.strokeStyle = strandColors[s];
        ctx.stroke();
      }
      for (const bond of snap.bonds) {
        if (bond.t > 1) continue;
        const p = getCenterPoint(bond.t);
        const rungHalf = braidRadius * 1.32;
        const flash = bond.flash;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.beginPath();
        ctx.moveTo(0, -rungHalf);
        ctx.lineTo(0, rungHalf);
        ctx.lineWidth = (2.4 + bond.tier * 0.6 + flash * 3) * thicknessScale;
        ctx.strokeStyle = flash > 0.15 ? "#ffffff" : COLORS.sulfur;
        ctx.stroke();
        const nodeR = (3.2 + flash * 2.2) * thicknessScale;
        ctx.fillStyle = flash > 0.2 ? "#fff6d6" : COLORS.sulfur;
        ctx.beginPath();
        ctx.arc(0, -rungHalf, nodeR, 0, Math.PI * 2);
        ctx.arc(0, rungHalf, nodeR, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      for (const gp of snap.glowPulses) {
        const p = getCenterPoint(Math.max(0, Math.min(1, gp.pos)));
        const glowR = (26 + gp.strength * 22) * thicknessScale;
        const grad = ctx.createRadialGradient(p.x, p.y, 2, p.x, p.y, glowR);
        grad.addColorStop(0, gp.color);
        grad.addColorStop(0.45, "rgba(167, 139, 250, 0.35)");
        grad.addColorStop(1, "rgba(56, 217, 192, 0)");
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(p.x, p.y, glowR, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
    drawParticles(ctx, particles) {
      for (const pt of particles) {
        const alpha = Math.max(0, pt.life / pt.maxLife);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(pt.x, pt.y);
        ctx.rotate(pt.rotation);
        if (pt.shape === "ring") {
          ctx.beginPath();
          ctx.arc(0, 0, pt.size * (1.8 - alpha * 0.8), 0, Math.PI * 2);
          ctx.lineWidth = 2;
          ctx.strokeStyle = pt.color;
          ctx.stroke();
        } else if (pt.shape === "diamond") {
          ctx.beginPath();
          ctx.moveTo(0, -pt.size);
          ctx.lineTo(pt.size * 0.75, 0);
          ctx.lineTo(0, pt.size);
          ctx.lineTo(-pt.size * 0.75, 0);
          ctx.closePath();
          ctx.fillStyle = pt.color;
          ctx.fill();
        } else if (pt.shape === "triangle") {
          this.drawPolygon(ctx, 3, pt.size);
          ctx.fillStyle = pt.color;
          ctx.fill();
        } else {
          this.drawPolygon(ctx, 6, pt.size);
          ctx.strokeStyle = pt.color;
          ctx.lineWidth = 1.6;
          ctx.stroke();
        }
        ctx.restore();
      }
    }
    drawToasts(ctx, toasts) {
      for (const t of toasts) {
        const alpha = Math.max(0, Math.min(1, t.life / t.maxLife * 1.4));
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.font = '700 13px "Chakra Petch", sans-serif';
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillStyle = "rgba(11, 15, 21, 0.75)";
        ctx.fillText(t.text, t.x + 1, t.y + 1.5);
        ctx.fillStyle = t.color;
        ctx.fillText(t.text, t.x, t.y);
        ctx.restore();
      }
    }
    drawArcGauge(ctx, radius, startAngle, endAngle, fraction, color, lineWidth, counterClockwise = false) {
      ctx.save();
      ctx.lineCap = "round";
      ctx.lineWidth = lineWidth;
      ctx.beginPath();
      ctx.arc(0, 0, radius, startAngle, endAngle, counterClockwise);
      ctx.strokeStyle = "rgba(148, 174, 200, 0.16)";
      ctx.stroke();
      if (fraction > 5e-3) {
        const currentEnd = startAngle + (endAngle - startAngle) * fraction;
        ctx.beginPath();
        ctx.arc(0, 0, radius, startAngle, currentEnd, counterClockwise);
        ctx.strokeStyle = color;
        ctx.stroke();
      }
      ctx.restore();
    }
    roundRect(ctx, x, y, w, h, r) {
      const rr = Math.min(r, w * 0.5, h * 0.5);
      ctx.beginPath();
      ctx.moveTo(x + rr, y);
      ctx.arcTo(x + w, y, x + w, y + h, rr);
      ctx.arcTo(x + w, y + h, x, y + h, rr);
      ctx.arcTo(x, y + h, x, y, rr);
      ctx.arcTo(x, y, x + w, y, rr);
      ctx.closePath();
    }
    drawPolygon(ctx, sides, radius) {
      ctx.beginPath();
      for (let i = 0; i < sides; i++) {
        const a = i / sides * Math.PI * 2 - Math.PI / 2;
        const px = Math.cos(a) * radius;
        const py = Math.sin(a) * radius;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
    }
    drawStar(ctx, points, outerR, innerR) {
      ctx.beginPath();
      for (let i = 0; i < points * 2; i++) {
        const r = i % 2 === 0 ? outerR : innerR;
        const a = i / (points * 2) * Math.PI * 2;
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
    }
  };

  // src/game.ts
  var INITIAL_FOSSIL_CLOCK = 90;
  var TRANSITION_DURATION = 1.9;
  var MAX_PARTICLES = 120;
  var FollicleFoundryGame = class {
    canvas;
    ctx;
    renderer = new WorkshopRenderer();
    audio = new WorkshopAudio();
    layout;
    dpr = 1;
    rafId = 0;
    lastTimestamp = 0;
    paused = false;
    // Core state
    screen = "title";
    score = 0;
    highScore = 0;
    ordersCompleted = 0;
    fossilClock = INITIAL_FOSSIL_CLOCK;
    pressure = 0;
    blowoutActive = false;
    fatigue = 0;
    phase = "growth";
    transitionTimer = 0;
    geometry = "circle";
    geoMorph = { ovalness: 0, kidneyness: 0 };
    bondTier = 1;
    gates = ["feed", "feed", "vent"];
    gateAnim = [0, 0, 1];
    order = createOrderForIndex(0);
    keratinCount = 0;
    sulfurCount = 0;
    bonds = [];
    // Conveyor & effects
    time = 0;
    conveyorOffset = 0;
    spawnTimer = 0;
    nextPacketId = 1;
    packets = [];
    glowPulses = [];
    particles = [];
    toasts = [];
    chamberPulse = 0;
    shakeAmount = 0;
    hoveredGate = -1;
    // Hardware gamepad edge detection
    prevGamepadButtons = [];
    // DOM references
    elHudLayer = document.getElementById("hud-layer");
    elScore = document.getElementById("hud-score");
    elOrders = document.getElementById("hud-orders");
    elBest = document.getElementById("hud-best");
    elClock = document.getElementById("hud-clock");
    elOrderName = document.getElementById("hud-order-name");
    elSpecGeo = document.getElementById("hud-spec-geo");
    elSpecBond = document.getElementById("hud-spec-bond");
    elSpecLen = document.getElementById("hud-spec-len");
    elBtnMute = document.getElementById("btn-mute");
    elBtnPhase = document.getElementById("btn-phase");
    elBtnPhaseLabel = document.getElementById("btn-phase-label");
    elBtnFlush = document.getElementById("btn-flush");
    elBtnFlushLabel = document.getElementById("btn-flush-label");
    elTitleOverlay = document.getElementById("title-overlay");
    elGameOverOverlay = document.getElementById("gameover-overlay");
    elGoScore = document.getElementById("go-score");
    elGoOrders = document.getElementById("go-orders");
    elGoBest = document.getElementById("go-best");
    geoButtons = {
      circle: document.getElementById("btn-geo-circle"),
      oval: document.getElementById("btn-geo-oval"),
      kidney: document.getElementById("btn-geo-kidney")
    };
    bondButtons = {
      1: document.getElementById("btn-bond-1"),
      2: document.getElementById("btn-bond-2"),
      3: document.getElementById("btn-bond-3")
    };
    constructor(canvas) {
      this.canvas = canvas;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        throw new Error("Could not acquire 2D canvas context");
      }
      this.ctx = ctx;
      this.layout = computeLayout(window.innerWidth, window.innerHeight);
      this.handleResize();
      this.bindEvents();
      this.seedAmbientTitleWorkshop();
      this.syncHud();
      void this.audio.init();
      void this.loadHighScore();
    }
    async loadHighScore() {
      const saved = await loadState("follicle_foundry_high_score", 0);
      if (Number.isFinite(saved) && saved > this.highScore) {
        this.highScore = Math.floor(saved);
        this.syncHud();
      }
    }
    persistHighScore() {
      if (this.score > this.highScore) {
        this.highScore = this.score;
        void saveState("follicle_foundry_high_score", this.highScore);
      }
    }
    seedAmbientTitleWorkshop() {
      this.keratinCount = 3;
      this.sulfurCount = 2;
      this.bonds = [
        { t: 0.32, tier: 1, flash: 0 },
        { t: 0.68, tier: 1, flash: 0 }
      ];
      this.packets = [
        { id: 1, lane: 0, kind: "keratin", progress: 0.25, routed: "none", ventOffset: 0, rotation: 0, speed: 0.22, alive: true },
        { id: 2, lane: 1, kind: "sulfur", progress: 0.58, routed: "none", ventOffset: 0, rotation: 0, speed: 0.22, alive: true },
        { id: 3, lane: 2, kind: "clump", progress: 0.42, routed: "none", ventOffset: 0, rotation: 0, speed: 0.22, alive: true }
      ];
      this.nextPacketId = 10;
    }
    start() {
      this.lastTimestamp = performance.now();
      const tick = (now) => {
        const dt = Math.min(0.05, Math.max(0, (now - this.lastTimestamp) / 1e3));
        this.lastTimestamp = now;
        if (!this.paused) {
          this.pollGamepad();
          this.step(dt);
        }
        this.render();
        this.rafId = requestAnimationFrame(tick);
      };
      this.rafId = requestAnimationFrame(tick);
    }
    dispose() {
      cancelAnimationFrame(this.rafId);
      window.removeEventListener("resize", this.onResize);
      window.removeEventListener("keydown", this.onKeyDown);
      this.audio.dispose();
    }
    pause() {
      this.paused = true;
    }
    resume() {
      this.paused = false;
      this.lastTimestamp = performance.now();
    }
    startGame() {
      this.audio.unlockAndStartBgm();
      this.screen = "playing";
      this.score = 0;
      this.ordersCompleted = 0;
      this.fossilClock = INITIAL_FOSSIL_CLOCK;
      this.pressure = 0;
      this.blowoutActive = false;
      this.fatigue = 0;
      this.phase = "growth";
      this.transitionTimer = 0;
      this.order = createOrderForIndex(0);
      this.geometry = "circle";
      this.bondTier = 1;
      this.gates = ["feed", "feed", "vent"];
      this.gateAnim = [0, 0, 1];
      this.keratinCount = 0;
      this.sulfurCount = 0;
      this.bonds = [];
      this.packets = [];
      this.glowPulses = [];
      this.particles = [];
      this.toasts = [];
      this.spawnTimer = 0.25;
      this.chamberPulse = 0.4;
      this.shakeAmount = 0;
      this.elHudLayer.classList.remove("hidden");
      this.elTitleOverlay.classList.add("hidden");
      this.elGameOverOverlay.classList.add("hidden");
      this.spawnPacket(0, "keratin");
      this.spawnPacket(1, "sulfur");
      this.audio.playPhaseChange("growth");
      this.syncHud();
    }
    toggleGate(lane) {
      if (this.screen !== "playing") return;
      this.audio.unlockAndStartBgm();
      this.gates[lane] = this.gates[lane] === "feed" ? "vent" : "feed";
      this.audio.playGateSwitch(this.gates[lane] === "feed");
      navigator.vibrate?.(10);
    }
    setGeometry(geo) {
      if (this.screen !== "playing") return;
      this.audio.unlockAndStartBgm();
      if (this.geometry === geo) return;
      this.geometry = geo;
      const step = geo === "circle" ? 0 : geo === "oval" ? 1 : 2;
      this.audio.playTuneClick(step);
      this.syncHud();
    }
    setBondTier(tier) {
      if (this.screen !== "playing") return;
      this.audio.unlockAndStartBgm();
      if (this.bondTier === tier) return;
      this.bondTier = tier;
      this.audio.playTuneClick(tier + 2);
      this.syncHud();
    }
    toggleRest() {
      if (this.screen !== "playing") return;
      this.audio.unlockAndStartBgm();
      if (this.phase === "transition") return;
      if (this.phase === "growth") {
        this.phase = "rest";
        this.audio.playPhaseChange("rest");
        this.addToast(this.layout.chamberX, this.layout.chamberY - this.layout.chamberR - 34, "REST CYCLE: COOLING", "#a78bfa");
      } else if (this.phase === "rest") {
        this.phase = "growth";
        this.audio.playPhaseChange("growth");
        this.addToast(this.layout.chamberX, this.layout.chamberY - this.layout.chamberR - 34, "GROWTH RESUMED", "#38d9c0");
      }
      this.syncHud();
    }
    flushPressure() {
      if (this.screen !== "playing") return;
      this.audio.unlockAndStartBgm();
      if (this.blowoutActive) {
        this.blowoutActive = false;
        this.pressure = 22;
        this.shakeAmount = 5;
        this.audio.playFlush();
        this.spawnMatrixParticles(this.layout.chamberX, this.layout.chamberY, "#f5b841", 14);
        this.addToast(this.layout.chamberX, this.layout.chamberY - 12, "CLOG CLEARED!", "#4ade80");
        navigator.vibrate?.(20);
      } else if (this.pressure > 5) {
        this.pressure = Math.max(0, this.pressure - 34);
        this.audio.playFlush();
        this.spawnMatrixParticles(this.layout.chamberX - this.layout.chamberR * 0.7, this.layout.chamberY, "#38d9c0", 7);
        this.addToast(this.layout.chamberX, this.layout.chamberY - 12, "PRESSURE VENTED", "#38d9c0");
      }
      this.syncHud();
    }
    /** Deterministic simulation advance (used by rAF loop and window.game.sim) */
    sim(seconds) {
      const fixedDt = 1 / 60;
      let remaining = Math.max(0, seconds);
      while (remaining > 1e-4) {
        const dt = Math.min(fixedDt, remaining);
        this.step(dt);
        remaining -= dt;
      }
      this.render();
    }
    step(dt) {
      this.time += dt;
      this.conveyorOffset += dt * (this.blowoutActive ? 0.25 : 1);
      for (let i = 0; i < 3; i++) {
        const target = this.gates[i] === "feed" ? 0 : 1;
        this.gateAnim[i] += (target - this.gateAnim[i]) * Math.min(1, dt * 16);
      }
      const targetOval = this.geometry === "oval" ? 1 : this.geometry === "kidney" ? 0.55 : 0;
      const targetKidney = this.geometry === "kidney" ? 1 : 0;
      this.geoMorph.ovalness += (targetOval - this.geoMorph.ovalness) * Math.min(1, dt * 10);
      this.geoMorph.kidneyness += (targetKidney - this.geoMorph.kidneyness) * Math.min(1, dt * 10);
      this.chamberPulse = Math.max(0, this.chamberPulse - dt * 2.4);
      this.shakeAmount = Math.max(0, this.shakeAmount - dt * 20);
      for (const b of this.bonds) {
        b.flash = Math.max(0, b.flash - dt * 2.5);
      }
      for (let i = this.glowPulses.length - 1; i >= 0; i--) {
        const gp = this.glowPulses[i];
        gp.pos += dt * 1.45;
        gp.strength = Math.max(0, 1 - gp.pos * 0.65);
        if (gp.pos > 1.08) {
          this.glowPulses.splice(i, 1);
        }
      }
      this.stepParticles(dt);
      this.stepToasts(dt);
      if (this.screen === "title") {
        for (const p of this.packets) {
          p.progress += p.speed * dt;
          p.rotation += dt * 0.8;
          if (p.progress > 1.35) {
            p.progress = 0;
            p.routed = "none";
          } else if (p.progress >= 1 && p.routed === "none") {
            p.routed = this.gates[p.lane];
          }
        }
        return;
      }
      if (this.screen !== "playing") return;
      let clockRate = 1;
      if (this.blowoutActive) clockRate += 1.25;
      if (this.fatigue >= 95 && this.phase === "growth") clockRate += 1.25;
      this.fossilClock = Math.max(0, this.fossilClock - dt * clockRate);
      if (this.fossilClock <= 0) {
        this.triggerDormancy();
        return;
      }
      if (this.phase === "growth") {
        if (!this.blowoutActive) {
          this.fatigue = Math.min(100, this.fatigue + dt * 4.2);
        }
        if (!this.blowoutActive) {
          this.pressure = Math.max(0, this.pressure - dt * 2.4);
        }
      } else if (this.phase === "rest") {
        this.fatigue = Math.max(0, this.fatigue - dt * 24);
        if (!this.blowoutActive) {
          this.pressure = Math.max(0, this.pressure - dt * 8);
        }
        if (this.fatigue <= 0.5) {
          this.fatigue = 0;
        }
      } else if (this.phase === "transition") {
        this.transitionTimer += dt;
        this.fatigue = Math.max(0, this.fatigue - dt * 6);
        if (this.transitionTimer >= TRANSITION_DURATION) {
          this.finishOrderTransition();
        }
      }
      const speedScale = 1 + Math.min(0.65, this.ordersCompleted * 0.06);
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0) {
        this.spawnNextWave();
        this.spawnTimer = Math.max(0.72, 1.38 / speedScale);
      }
      for (let i = this.packets.length - 1; i >= 0; i--) {
        const p = this.packets[i];
        p.progress += p.speed * speedScale * dt;
        p.rotation += dt * (p.kind === "clump" ? 1.8 : 0.7);
        if (p.routed === "none" && p.progress >= 1) {
          const mode = this.gates[p.lane];
          p.routed = mode;
          if (mode === "vent") {
            this.handlePacketVented(p);
          }
        }
        if (p.routed === "feed" && p.progress >= 1.55) {
          this.handlePacketEnteredChamber(p);
          p.alive = false;
        } else if (p.routed === "vent" && p.progress >= 1.38) {
          p.alive = false;
        }
        if (!p.alive) {
          this.packets.splice(i, 1);
        }
      }
      this.syncHud();
    }
    spawnNextWave() {
      const lane = Math.floor(Math.random() * 3);
      const clumpChance = Math.min(0.32, 0.14 + this.ordersCompleted * 0.02);
      let kind;
      if (lane === 0) {
        kind = Math.random() < clumpChance * 0.7 ? "clump" : "keratin";
      } else if (lane === 1) {
        kind = Math.random() < clumpChance * 0.7 ? "clump" : "sulfur";
      } else {
        const r = Math.random();
        if (r < clumpChance + 0.14) kind = "clump";
        else if (r < 0.65) kind = "keratin";
        else kind = "sulfur";
      }
      this.spawnPacket(lane, kind);
    }
    spawnPacket(lane, kind) {
      const tooClose = this.packets.some((p) => p.lane === lane && p.progress < 0.24);
      if (tooClose) return;
      this.packets.push({
        id: this.nextPacketId++,
        lane,
        kind,
        progress: 0,
        routed: "none",
        ventOffset: 0,
        rotation: Math.random() * Math.PI,
        speed: 0.28 + Math.random() * 0.04,
        alive: true
      });
    }
    handlePacketVented(p) {
      this.audio.playPacketVent();
      const gy = this.layout.laneYs[p.lane];
      if (p.kind === "clump") {
        this.score += 10;
        this.spawnMatrixParticles(this.layout.gateX + 18, gy + (p.lane === 0 ? -24 : 24), "#f5b841", 5);
      }
    }
    handlePacketEnteredChamber(p) {
      const cx = this.layout.chamberX;
      const cy = this.layout.chamberY;
      if (p.kind === "clump") {
        this.addPressure(28, "CLOG INTAKE!");
        return;
      }
      if (this.blowoutActive) {
        this.addPressure(15, "GATE JAMMED!");
        return;
      }
      if (this.phase === "rest") {
        this.addPressure(18, "RESTING: VENT GATES");
        return;
      }
      if (this.phase === "transition") {
        this.addPressure(10, "SEALING...");
        return;
      }
      const geoMatched = this.geometry === this.order.geometry;
      const bondMatched = this.bondTier === this.order.bondTier;
      if (p.kind === "keratin") {
        if (this.keratinCount >= this.order.requiredKeratin) {
          this.addPressure(20, "EXCESS KERATIN!");
          return;
        }
        if (!geoMatched) {
          this.addPressure(14, `SET DIE: ${geometryLabel(this.order.geometry)}`);
          return;
        }
        const stepGain = this.fatigue >= 95 ? 0.5 : 1;
        this.keratinCount = Math.min(this.order.requiredKeratin, this.keratinCount + stepGain);
        this.score += 20;
        this.chamberPulse = 0.5;
        this.audio.playPacketIntake("keratin");
        this.spawnMatrixParticles(this.layout.strandStartX + 10, cy, "#38d9c0", 6);
        this.checkOrderReady();
      } else if (p.kind === "sulfur") {
        if (this.sulfurCount >= this.order.requiredSulfur) {
          this.addPressure(20, "EXCESS SULFUR!");
          return;
        }
        if (!bondMatched) {
          this.addPressure(14, `SET S-S: ${bondTierLabel(this.order.bondTier)}`);
          return;
        }
        this.sulfurCount += 1;
        this.score += 30;
        this.chamberPulse = 1;
        this.shakeAmount = Math.max(this.shakeAmount, 2.2);
        const bondT = Math.max(
          0.12,
          Math.min(0.94, this.sulfurCount / (this.order.requiredSulfur + 0.35))
        );
        this.bonds.push({
          t: bondT,
          tier: this.bondTier,
          flash: 1
        });
        this.glowPulses.push({
          pos: 0,
          color: this.bondTier === 3 ? "#f5b841" : this.bondTier === 2 ? "#a78bfa" : "#38d9c0",
          strength: 1
        });
        const loomW = this.layout.strandEndX - this.layout.strandStartX;
        const snapX = this.layout.strandStartX + loomW * 0.92 * Math.max(0.15, this.getKeratinRatio()) * bondT;
        this.spawnMatrixParticles(snapX, cy, "#f5b841", 10);
        this.spawnMatrixParticles(snapX, cy, "#a78bfa", 5);
        this.audio.playBondLock(this.bondTier);
        navigator.vibrate?.(12);
        this.addToast(snapX, cy - 26, "S-S BOND LOCKED", "#f5b841");
        this.checkOrderReady();
      }
    }
    addPressure(amount, reason) {
      this.pressure = Math.min(100, this.pressure + amount);
      this.shakeAmount = Math.max(this.shakeAmount, 3.2);
      this.addToast(this.layout.chamberX, this.layout.chamberY - 24, reason, "#f25f5c");
      if (this.pressure >= 100 && !this.blowoutActive) {
        this.blowoutActive = true;
        this.shakeAmount = 8;
        this.audio.playBlowout();
        this.spawnMatrixParticles(this.layout.chamberX, this.layout.chamberY, "#f25f5c", 18);
        navigator.vibrate?.([30, 40, 30]);
      } else {
        this.audio.playPressureWarn();
      }
    }
    checkOrderReady() {
      if (this.keratinCount >= this.order.requiredKeratin && this.sulfurCount >= this.order.requiredSulfur && this.phase === "growth") {
        this.phase = "transition";
        this.transitionTimer = 0;
        this.glowPulses.push({ pos: 0, color: "#ffffff", strength: 1.2 });
        this.audio.playOrderComplete();
        const midX = (this.layout.strandStartX + this.layout.strandEndX) * 0.5;
        this.spawnMatrixParticles(midX, this.layout.chamberY, "#38d9c0", 14);
        this.spawnMatrixParticles(midX, this.layout.chamberY, "#f5b841", 12);
        this.addToast(
          midX,
          this.layout.chamberY - 36,
          `${this.order.name} COMPLETE! +${this.order.scoreValue}`,
          "#4ade80"
        );
        this.syncHud();
      }
    }
    finishOrderTransition() {
      this.ordersCompleted += 1;
      this.score += this.order.scoreValue;
      this.fossilClock = Math.min(120, this.fossilClock + this.order.timeBonus);
      this.persistHighScore();
      this.addToast(
        this.layout.chamberX,
        this.layout.chamberY - this.layout.chamberR - 36,
        `+${this.order.timeBonus}s FOSSIL CLOCK`,
        "#38d9c0"
      );
      this.order = createOrderForIndex(this.ordersCompleted);
      this.keratinCount = 0;
      this.sulfurCount = 0;
      this.bonds = [];
      this.phase = "growth";
      this.transitionTimer = 0;
      this.audio.playPhaseChange("growth");
      this.syncHud();
    }
    triggerDormancy() {
      this.screen = "gameover";
      this.persistHighScore();
      this.audio.playDormancy();
      this.elGoScore.textContent = String(this.score);
      this.elGoOrders.textContent = String(this.ordersCompleted);
      this.elGoBest.textContent = String(this.highScore);
      this.elHudLayer.classList.add("hidden");
      this.elGameOverOverlay.classList.remove("hidden");
      this.syncHud();
    }
    spawnMatrixParticles(x, y, color, count) {
      const shapes = ["diamond", "triangle", "hex", "ring"];
      for (let i = 0; i < count; i++) {
        if (this.particles.length >= MAX_PARTICLES) {
          this.particles.shift();
        }
        const angle = Math.PI * 2 * i / count + (Math.random() - 0.5) * 0.5;
        const speed = 45 + Math.random() * 115;
        const maxLife = 0.35 + Math.random() * 0.35;
        this.particles.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          size: 3.5 + Math.random() * 4,
          rotation: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 8,
          life: maxLife,
          maxLife,
          color,
          shape: shapes[i % shapes.length]
        });
      }
    }
    stepParticles(dt) {
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const pt = this.particles[i];
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.vx *= Math.pow(0.08, dt);
        pt.vy *= Math.pow(0.08, dt);
        pt.rotation += pt.vRot * dt;
        pt.life -= dt;
        if (pt.life <= 0) {
          this.particles.splice(i, 1);
        }
      }
    }
    addToast(x, y, text, color) {
      if (this.toasts.length > 6) this.toasts.shift();
      this.toasts.push({
        x,
        y,
        vy: -26,
        text,
        color,
        life: 1.25,
        maxLife: 1.25
      });
    }
    stepToasts(dt) {
      for (let i = this.toasts.length - 1; i >= 0; i--) {
        const t = this.toasts[i];
        t.y += t.vy * dt;
        t.life -= dt;
        if (t.life <= 0) {
          this.toasts.splice(i, 1);
        }
      }
    }
    getKeratinRatio() {
      if (this.order.requiredKeratin <= 0) return 0;
      return Math.min(1, this.keratinCount / this.order.requiredKeratin);
    }
    render() {
      const snap = {
        time: this.time,
        conveyorOffset: this.conveyorOffset,
        gates: this.gates,
        gateAnim: this.gateAnim,
        packets: this.packets,
        geometry: this.geometry,
        geoMorph: this.geoMorph,
        bondTier: this.bondTier,
        phase: this.phase,
        transitionProgress: Math.min(1, this.transitionTimer / TRANSITION_DURATION),
        pressure: this.pressure,
        blowoutActive: this.blowoutActive,
        fatigue: this.fatigue,
        keratinRatio: this.getKeratinRatio(),
        sulfurCount: this.sulfurCount,
        sulfurRequired: this.order.requiredSulfur,
        order: this.order,
        bonds: this.bonds,
        glowPulses: this.glowPulses,
        particles: this.particles,
        toasts: this.toasts,
        chamberPulse: this.chamberPulse,
        shakeAmount: this.shakeAmount,
        hoveredGate: this.hoveredGate
      };
      this.ctx.save();
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      this.renderer.render(this.ctx, this.layout, snap);
      this.ctx.restore();
    }
    syncHud() {
      this.elScore.textContent = String(this.score);
      this.elOrders.textContent = String(this.ordersCompleted);
      this.elBest.textContent = String(Math.max(this.highScore, this.score));
      this.elClock.textContent = `${this.fossilClock.toFixed(1)}s`;
      this.elClock.classList.remove("warn", "crit");
      if (this.fossilClock <= 15) {
        this.elClock.classList.add("crit");
      } else if (this.fossilClock <= 30) {
        this.elClock.classList.add("warn");
      }
      this.elOrderName.textContent = this.order.name;
      const geoMatch = this.geometry === this.order.geometry;
      this.elSpecGeo.textContent = `DIE: ${geometryLabel(this.order.geometry)}`;
      this.elSpecGeo.className = `spec-pill ${geoMatch ? "matched" : "mismatch"}`;
      const bondMatch = this.bondTier === this.order.bondTier;
      this.elSpecBond.textContent = `S-S: ${bondTierLabel(this.order.bondTier)} (${this.sulfurCount}/${this.order.requiredSulfur})`;
      this.elSpecBond.className = `spec-pill ${bondMatch && this.sulfurCount >= this.order.requiredSulfur ? "matched" : bondMatch ? "" : "mismatch"}`;
      const lenPct = Math.round(this.getKeratinRatio() * 100);
      this.elSpecLen.textContent = `LEN: ${lenPct}%`;
      this.elSpecLen.className = `spec-pill ${lenPct >= 100 ? "matched" : ""}`;
      Object.keys(this.geoButtons).forEach((geo) => {
        this.geoButtons[geo].classList.toggle("active", this.geometry === geo);
      });
      [1, 2, 3].forEach((tier) => {
        this.bondButtons[tier].classList.toggle("active-sulfur", this.bondTier === tier);
      });
      this.elBtnPhase.classList.toggle("active-rest", this.phase === "rest");
      this.elBtnPhaseLabel.textContent = this.phase === "rest" ? "GROW" : "REST";
      this.elBtnFlush.classList.toggle("alert-btn", this.blowoutActive || this.pressure >= 75);
      this.elBtnFlushLabel.textContent = this.blowoutActive ? "UNCLOG!" : "FLUSH";
      this.elBtnMute.textContent = this.audio.isMuted() ? "SFX OFF" : "SFX ON";
    }
    getExposedState() {
      return {
        screen: this.screen,
        score: this.score,
        highScore: this.highScore,
        ordersCompleted: this.ordersCompleted,
        lives: this.blowoutActive ? 0 : 1,
        fossilClock: Number(this.fossilClock.toFixed(2)),
        pressure: Math.round(this.pressure),
        blowoutActive: this.blowoutActive,
        fatigue: Math.round(this.fatigue),
        phase: this.phase,
        geometry: this.geometry,
        bondTier: this.bondTier,
        gates: [...this.gates],
        orderName: this.order.name,
        keratinProgress: Number(this.getKeratinRatio().toFixed(2)),
        sulfurProgress: Number(
          (this.order.requiredSulfur > 0 ? this.sulfurCount / this.order.requiredSulfur : 0).toFixed(2)
        ),
        player: {
          geometry: this.geometry,
          bondTier: this.bondTier,
          phase: this.phase
        }
      };
    }
    bindEvents() {
      window.addEventListener("resize", this.onResize);
      window.addEventListener("keydown", this.onKeyDown);
      if (window.matchMedia("(pointer: coarse)").matches) {
        const hintGates = document.getElementById("hint-gates");
        if (hintGates) {
          hintGates.textContent = "Tap gates on the left to FEED proteins or VENT clogs & prevent blowout.";
        }
      }
      document.getElementById("btn-start")?.addEventListener("click", () => this.startGame());
      document.getElementById("btn-restart")?.addEventListener("click", () => this.startGame());
      this.elBtnMute.addEventListener("click", () => {
        this.audio.toggleMute();
        this.syncHud();
      });
      Object.keys(this.geoButtons).forEach((geo) => {
        this.geoButtons[geo].addEventListener("click", () => this.setGeometry(geo));
      });
      [1, 2, 3].forEach((tier) => {
        this.bondButtons[tier].addEventListener("click", () => this.setBondTier(tier));
      });
      this.elBtnPhase.addEventListener("click", () => this.toggleRest());
      this.elBtnFlush.addEventListener("click", () => this.flushPressure());
      this.canvas.addEventListener("pointerdown", (e) => {
        const rect = this.canvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        this.handleCanvasTap(x, y);
      });
      this.canvas.addEventListener("pointermove", (e) => {
        const rect = this.canvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        this.hoveredGate = this.hitTestGate(x, y);
        this.canvas.style.cursor = this.hoveredGate >= 0 ? "pointer" : "default";
      });
      this.canvas.addEventListener("pointerleave", () => {
        this.hoveredGate = -1;
        this.canvas.style.cursor = "default";
      });
    }
    hitTestGate(x, y) {
      for (let lane = 0; lane < 3; lane++) {
        const dx = x - this.layout.gateX;
        const dy = y - this.layout.laneYs[lane];
        if (Math.hypot(dx, dy) <= this.layout.gateHitRadius + 10) {
          return lane;
        }
      }
      return -1;
    }
    handleCanvasTap(x, y) {
      if (this.screen !== "playing") return;
      const gateIdx = this.hitTestGate(x, y);
      if (gateIdx >= 0) {
        this.toggleGate(gateIdx);
        return;
      }
      const distChamber = Math.hypot(x - this.layout.chamberX, y - this.layout.chamberY);
      if (distChamber <= this.layout.chamberR + 18) {
        if (this.blowoutActive) {
          this.flushPressure();
        } else {
          const next = this.geometry === "circle" ? "oval" : this.geometry === "oval" ? "kidney" : "circle";
          this.setGeometry(next);
        }
      }
    }
    onResize = () => {
      this.handleResize();
    };
    handleResize() {
      const w = Math.max(320, window.innerWidth);
      const h = Math.max(240, window.innerHeight);
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.canvas.width = Math.round(w * this.dpr);
      this.canvas.height = Math.round(h * this.dpr);
      this.layout = computeLayout(w, h);
      this.render();
    }
    onKeyDown = (e) => {
      if (e.repeat) return;
      const key = e.key.toLowerCase();
      if (this.screen !== "playing") {
        if (key === "enter" || key === " ") {
          e.preventDefault();
          this.startGame();
        }
        return;
      }
      if (key === "1") this.toggleGate(0);
      else if (key === "2") this.toggleGate(1);
      else if (key === "3") this.toggleGate(2);
      else if (key === "q" || key === "a") this.setGeometry("circle");
      else if (key === "w" || key === "s") this.setGeometry("oval");
      else if (key === "e" || key === "d") this.setGeometry("kidney");
      else if (key === "z") this.setBondTier(1);
      else if (key === "x") this.setBondTier(2);
      else if (key === "c") this.setBondTier(3);
      else if (key === "r") this.toggleRest();
      else if (key === " ") {
        e.preventDefault();
        this.flushPressure();
      } else if (key === "m") {
        this.audio.toggleMute();
        this.syncHud();
      }
    };
    /** Hardware gamepad support via navigator.getGamepads() */
    pollGamepad() {
      if (typeof navigator.getGamepads !== "function") return;
      const pads = navigator.getGamepads();
      const pad = pads?.[0];
      if (!pad) return;
      const pressed = pad.buttons.map((b) => b.pressed);
      const justPressed = (idx) => Boolean(pressed[idx] && !this.prevGamepadButtons[idx]);
      if (this.screen !== "playing") {
        if (justPressed(0) || justPressed(9)) this.startGame();
      } else {
        if (justPressed(0)) this.flushPressure();
        if (justPressed(1)) this.toggleRest();
        if (justPressed(2)) {
          const next = this.geometry === "circle" ? "oval" : this.geometry === "oval" ? "kidney" : "circle";
          this.setGeometry(next);
        }
        if (justPressed(3)) {
          const next = this.bondTier % 3 + 1;
          this.setBondTier(next);
        }
        if (justPressed(12)) this.toggleGate(0);
        if (justPressed(14) || justPressed(15)) this.toggleGate(1);
        if (justPressed(13)) this.toggleGate(2);
      }
      this.prevGamepadButtons = pressed;
    }
  };

  // src/main.ts
  async function bootstrap() {
    if (document.fonts?.ready) {
      try {
        await document.fonts.ready;
      } catch {
      }
    }
    const canvas = document.getElementById("game-canvas");
    if (!canvas) {
      throw new Error("Missing #game-canvas element");
    }
    const game = new FollicleFoundryGame(canvas);
    window.game = {
      get state() {
        return game.getExposedState();
      },
      sim(seconds) {
        game.sim(seconds);
      },
      pause() {
        game.pause();
      },
      resume() {
        game.resume();
      },
      startGame() {
        game.startGame();
      },
      toggleGate(lane) {
        game.toggleGate(lane);
      },
      setGeometry(geo) {
        game.setGeometry(geo);
      },
      setBondTier(tier) {
        game.setBondTier(tier);
      },
      toggleRest() {
        game.toggleRest();
      },
      flushPressure() {
        game.flushPressure();
      }
    };
    game.start();
  }
  void bootstrap();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybS50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvLnRzIiwgIi4uL3NyYy9hdWRpby50cyIsICIuLi9zcmMvb3JkZXJzLnRzIiwgIi4uL3NyYy9yZW5kZXJlci50cyIsICIuLi9zcmMvZ2FtZS50cyIsICIuLi9zcmMvbWFpbi50cyJdLAogICJzb3VyY2VzQ29udGVudCI6IFsiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IFBsYXRmb3JtIHN0b3JhZ2UsIGF1dG8tc2F2ZSwgYW5kIHRvdWNoLWdhbWVwYWQgaGVscGVycyBmb3JcbiAqIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIFdyYXBzIGB3aW5kb3cucGlsbG93Zm9ydD8uc3RvcmFnZWAgKHdpdGggYSBzYWZlIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrIGZvclxuICogbG9jYWwgcGxheXRlc3RzIGFuZCBzdGFuZGFsb25lIHByZXZpZXdzKSBhbmQgYHdpbmRvdy5waWxsb3dmb3J0Py5nYW1lcGFkYFxuICogc28gZ2FtZXMgZG8gbm90IG5lZWQgdG8gcmUtaW1wbGVtZW50IHBlcnNpc3RlbmNlIHBsdW1iaW5nIG9yIHJlYWQgU0RLIGAuZC50c2BcbiAqIGZpbGVzIG9uIGV2ZXJ5IGJ1aWxkLlxuICovXG5cbi8qKiBBIHRvdWNoLWdhbWVwYWQgYnV0dG9uIHNwZWMgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCB0eXBlIEdhbWVwYWRCdXR0b24gPSB0cnVlIHwgc3RyaW5nIHwge2xhYmVsOiBzdHJpbmc7IGtleTogc3RyaW5nfTtcblxuLyoqIFRvdWNoLWdhbWVwYWQgY29udHJvbCBsYXlvdXQgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgR2FtZXBhZENvbnRyb2xzIHtcbiAgZHBhZD86IHRydWUgfCAnYXJyb3dzJyB8ICd3YXNkJztcbiAgYT86IEdhbWVwYWRCdXR0b247XG4gIGI/OiBHYW1lcGFkQnV0dG9uO1xuICB4PzogR2FtZXBhZEJ1dHRvbjtcbiAgeT86IEdhbWVwYWRCdXR0b247XG4gIGxvb2s/OiAoZHg6IG51bWJlciwgZHk6IG51bWJlcikgPT4gdm9pZDtcbiAgem9vbT86IHRydWU7XG59XG5cbi8qKiBPcHRpb25zIGZvciByZWdpc3RlckF1dG9TYXZlKCksIG1hdGNoaW5nIGBwaWxsb3dmb3J0L3N0b3JhZ2UuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1dG9TYXZlT3B0aW9ucyB7XG4gIC8qKiBQZXJpb2RpYyBzYXZlIGludGVydmFsIGluIG1zIChkZWZhdWx0IDEwMDAwLCBtaW4gMTAwMDsgMCBkaXNhYmxlcykuICovXG4gIGludGVydmFsTXM/OiBudW1iZXI7XG4gIC8qKiBXaGVuIHNldCwgcGVyc2lzdHMgdGhlIGNhbGxiYWNrJ3MgcmV0dXJuIHZhbHVlIHVuZGVyIHRoaXMgc2luZ2xlIGtleS4gKi9cbiAga2V5Pzogc3RyaW5nO1xufVxuXG4vKiogQ2FsbGJhY2sgcGFzc2VkIHRvIHJlZ2lzdGVyQXV0b1NhdmUoKS4gKi9cbmV4cG9ydCB0eXBlIEF1dG9TYXZlQ2FsbGJhY2sgPSAoXG4gIHJlYXNvbjogc3RyaW5nLFxuKSA9PlxuICB8IFJlY29yZDxzdHJpbmcsIHVua25vd24+XG4gIHwgdW5rbm93blxuICB8IHZvaWRcbiAgfCBQcm9taXNlPFJlY29yZDxzdHJpbmcsIHVua25vd24+IHwgdW5rbm93biB8IHZvaWQ+O1xuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydFN0b3JhZ2Uge1xuICBnZXQ8VCA9IHVua25vd24+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU/OiBUKTogUHJvbWlzZTxUIHwgbnVsbD47XG4gIHNldDxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+O1xuICBkZWxldGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+O1xuICBvbkF1dG9TYXZlKGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLCBvcHRpb25zPzogQXV0b1NhdmVPcHRpb25zKTogKCkgPT4gdm9pZDtcbn1cblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRHbG9iYWwge1xuICBzdG9yYWdlPzogUGlsbG93Zm9ydFN0b3JhZ2U7XG4gIGdhbWVwYWQ/OiB7XG4gICAgc2V0Q29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkO1xuICB9O1xufVxuXG4vKipcbiAqIE1heCB0aW1lIChtcykgdG8gd2FpdCBmb3IgdGhlIHBhcmVudC1mcmFtZSBzdG9yYWdlIGJyaWRnZSBiZWZvcmUgZmFsbGluZyBiYWNrXG4gKiB0byBgbG9jYWxTdG9yYWdlYC4gUHJldmVudHMgMTVzIGZyZWV6ZXMgd2hlbiBhIGdhbWUgaXMgZW1iZWRkZWQgaW4gYW4gaWZyYW1lXG4gKiB3aXRob3V0IFBpbGxvd2ZvcnQncyBzdG9yYWdlIGhvc3QgKGUuZy4gWmlwbGluZSBTeFMgb3IgQ3Jvd2RQaXgpLlxuICovXG5jb25zdCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyA9IDIwMDA7XG5cbi8qKiBTdG9yYWdlIGluc3RhbmNlcyB0aGF0IHRpbWVkIG91dCB3aXRoIG5vIGhvc3QgcmVzcG9uZGVyIChjaXJjdWl0IGJyZWFrZXIpLiAqL1xuY29uc3QgdGltZWRPdXRTdG9yYWdlcyA9IG5ldyBXZWFrU2V0PFBpbGxvd2ZvcnRTdG9yYWdlPigpO1xuXG5mdW5jdGlvbiBnZXRQaWxsb3dmb3J0KCk6IFBpbGxvd2ZvcnRHbG9iYWwgfCB1bmRlZmluZWQge1xuICByZXR1cm4gKGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfSkucGlsbG93Zm9ydDtcbn1cblxuZnVuY3Rpb24gY2FsbEhvc3RTdG9yYWdlPFQ+KFxuICBzdG9yYWdlOiBQaWxsb3dmb3J0U3RvcmFnZSxcbiAgZm46ICgpID0+IFByb21pc2U8VD4sXG4pOiBQcm9taXNlPFQ+IHtcbiAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIFByb21pc2UucmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgfVxuICByZXR1cm4gbmV3IFByb21pc2U8VD4oKHJlc29sdmUsIHJlamVjdCkgPT4ge1xuICAgIGxldCBzZXR0bGVkID0gZmFsc2U7XG4gICAgY29uc3QgdGltZXIgPSBzZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgIGlmIChzZXR0bGVkKSByZXR1cm47XG4gICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgIHRpbWVkT3V0U3RvcmFnZXMuYWRkKHN0b3JhZ2UpO1xuICAgICAgY29uc29sZS53YXJuKFxuICAgICAgICAnW3dlYi1raXRdIGhvc3Qgc3RvcmFnZSB0aW1lZCBvdXQ7IGZhbGxpbmcgYmFjayB0byBsb2NhbFN0b3JhZ2UgZm9yIHRoaXMgc2Vzc2lvbi4nLFxuICAgICAgKTtcbiAgICAgIHJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gICAgfSwgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMpO1xuXG4gICAgUHJvbWlzZS5yZXNvbHZlKClcbiAgICAgIC50aGVuKGZuKVxuICAgICAgLnRoZW4oXG4gICAgICAgICh2YWx1ZSkgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlc29sdmUodmFsdWUpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICAgKGVycikgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlamVjdChlcnIpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICk7XG4gIH0pO1xufVxuXG5mdW5jdGlvbiByZWFkTG9jYWxTdG9yYWdlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBUIHtcbiAgdHJ5IHtcbiAgICBjb25zdCByYXcgPSBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uZ2V0SXRlbShrZXkpO1xuICAgIGlmIChyYXcgPT09IG51bGwgfHwgcmF3ID09PSB1bmRlZmluZWQpIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gICAgcmV0dXJuIEpTT04ucGFyc2UocmF3KSBhcyBUO1xuICB9IGNhdGNoIHtcbiAgICByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICB9XG59XG5cbmZ1bmN0aW9uIHdyaXRlTG9jYWxTdG9yYWdlKGtleTogc3RyaW5nLCB2YWx1ZTogdW5rbm93bik6IHZvaWQge1xuICB0cnkge1xuICAgIGlmICh2YWx1ZSA9PT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCBzZXJpYWxpemVkID0gSlNPTi5zdHJpbmdpZnkodmFsdWUpO1xuICAgIGlmIChzZXJpYWxpemVkICE9PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5zZXRJdGVtKGtleSwgc2VyaWFsaXplZCk7XG4gICAgfVxuICB9IGNhdGNoIHtcbiAgICAvLyBPcGFxdWUgYmxvYjogaWZyYW1lcyBhbmQgcXVvdGEgZXJyb3JzIHRocm93OyBpZ25vcmUgc2FmZWx5LlxuICB9XG59XG5cbi8qKlxuICogUmVhZHMgcGVyc2lzdGVkIEpTT04gZm9yIGBrZXlgLCBmYWxsaW5nIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAgYW5kIHRoZW5cbiAqIGBkZWZhdWx0VmFsdWVgIHdoZW4gbWlzc2luZyBvciB1bnJlYWRhYmxlLlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gbG9hZFN0YXRlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmdldCkge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCB2YWx1ZSA9IGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PlxuICAgICAgICBzdG9yYWdlLmdldDxUPihrZXksIGRlZmF1bHRWYWx1ZSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHZhbHVlID09PSBudWxsIHx8IHZhbHVlID09PSB1bmRlZmluZWQgPyBkZWZhdWx0VmFsdWUgOiB2YWx1ZTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHJldHVybiByZWFkTG9jYWxTdG9yYWdlKGtleSwgZGVmYXVsdFZhbHVlKTtcbn1cblxuLyoqXG4gKiBQZXJzaXN0cyBKU09OLXNlcmlhbGl6YWJsZSBgdmFsdWVgIHVuZGVyIGBrZXlgIHZpYSBwbGF0Zm9ybSBzdG9yYWdlLCBmYWxsaW5nXG4gKiBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgLiBOZXZlciB0aHJvd3Mgb24gc3RvcmFnZSB1bmF2YWlsYWJpbGl0eS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHNhdmVTdGF0ZTxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LnNldCkge1xuICAgIHRyeSB7XG4gICAgICByZXR1cm4gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2Uuc2V0KGtleSwgdmFsdWUpKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHdyaXRlTG9jYWxTdG9yYWdlKGtleSwgdmFsdWUpO1xuICByZXR1cm4gdmFsdWU7XG59XG5cbi8qKiBEZWxldGVzIGBrZXlgIGZyb20gcGxhdGZvcm0gc3RvcmFnZSAob3IgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2spLiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGRlbGV0ZVN0YXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5kZWxldGUpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2UuZGVsZXRlKGtleSkpO1xuICAgICAgcmV0dXJuO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgdHJ5IHtcbiAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaW4gb3BhcXVlIGlmcmFtZXMuXG4gIH1cbn1cblxuZnVuY3Rpb24gbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogdm9pZCB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICB3cml0ZUxvY2FsU3RvcmFnZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgZm9yIChjb25zdCBbaywgdl0gb2YgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPikpIHtcbiAgICAgIGlmICh2ICE9PSB1bmRlZmluZWQpIHdyaXRlTG9jYWxTdG9yYWdlKGssIHYpO1xuICAgIH1cbiAgfVxufVxuXG5hc3luYyBmdW5jdGlvbiBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IFByb21pc2U8dm9pZD4ge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgYXdhaXQgc2F2ZVN0YXRlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pXG4gICAgICAgIC5maWx0ZXIoKFssIHZdKSA9PiB2ICE9PSB1bmRlZmluZWQpXG4gICAgICAgIC5tYXAoKFtrLCB2XSkgPT4gc2F2ZVN0YXRlKGssIHYpKSxcbiAgICApO1xuICB9XG59XG5cbi8qKlxuICogUmVnaXN0ZXJzIGFuIGF1dG8tc2F2ZSBjYWxsYmFjayB1c2luZyBgcGlsbG93Zm9ydC5zdG9yYWdlLm9uQXV0b1NhdmVgIHdoZW5cbiAqIGF2YWlsYWJsZSwgb3IgZmFsbHMgYmFjayB0byBgdmlzaWJpbGl0eWNoYW5nZWAsIGBwYWdlaGlkZWAsIGFuZCBhIHBlcmlvZGljXG4gKiB0aW1lciB3cml0aW5nIHRocm91Z2ggYHNhdmVTdGF0ZWAuIFJldHVybnMgYHVuc3Vic2NyaWJlKClgLlxuICovXG5leHBvcnQgZnVuY3Rpb24gcmVnaXN0ZXJBdXRvU2F2ZShcbiAgY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyA9IHt9LFxuKTogKCkgPT4gdm9pZCB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5vbkF1dG9TYXZlICYmICF0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBzdG9yYWdlLm9uQXV0b1NhdmUoYXN5bmMgKHJlYXNvbikgPT4ge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgICAgICByZXR1cm4gdW5kZWZpbmVkO1xuICAgICAgfVxuICAgICAgLy8gTWlycm9yIHRvIGxvY2FsU3RvcmFnZSAoY2F1Z2h0IG5vLW9wIGluIHJlYWwgUGlsbG93Zm9ydCBnYW1lIGlmcmFtZXMpXG4gICAgICAvLyBzbyBob3N0bGVzcyBpZnJhbWVzIHN0aWxsIHBlcnNpc3QgaWYgbm8gZWFybGllciByZWFkIHRpbWVkIG91dCwgd2hpbGVcbiAgICAgIC8vIHJldHVybmluZyBgZGF0YWAgcHJlc2VydmVzIHN0b3JhZ2UuanMncyBzZXRCYXRjaCArIGZsdXNoSW1tZWRpYXRlLlxuICAgICAgbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShkYXRhLCBvcHRpb25zKTtcbiAgICAgIHJldHVybiBkYXRhO1xuICAgIH0sIG9wdGlvbnMpO1xuICB9XG5cbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGNvbnN0IHJ1biA9IGFzeW5jIChyZWFzb246IHN0cmluZykgPT4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIHRyeSB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICB9IGNhdGNoIChlcnJvcikge1xuICAgICAgY29uc29sZS5lcnJvcignW3dlYi1raXRdIGF1dG8tc2F2ZTonLCBlcnJvcik7XG4gICAgfVxuICB9O1xuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCBsaXN0ZW5lck9wdHMgPSB7c2lnbmFsOiBhYm9ydC5zaWduYWx9O1xuICBjb25zdCBkb2MgPSAoZ2xvYmFsVGhpcyBhcyB7ZG9jdW1lbnQ/OiBEb2N1bWVudH0pLmRvY3VtZW50O1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBkb2M/LmFkZEV2ZW50TGlzdGVuZXIoXG4gICAgJ3Zpc2liaWxpdHljaGFuZ2UnLFxuICAgICgpID0+IHtcbiAgICAgIGlmIChkb2M/LnZpc2liaWxpdHlTdGF0ZSA9PT0gJ2hpZGRlbicpIHZvaWQgcnVuKCd2aXNpYmlsaXR5Y2hhbmdlJyk7XG4gICAgfSxcbiAgICBsaXN0ZW5lck9wdHMsXG4gICk7XG4gIHdpbj8uYWRkRXZlbnRMaXN0ZW5lcigncGFnZWhpZGUnLCAoKSA9PiB2b2lkIHJ1bigncGFnZWhpZGUnKSwgbGlzdGVuZXJPcHRzKTtcblxuICBjb25zdCByYXdJbnRlcnZhbCA9IG9wdGlvbnMuaW50ZXJ2YWxNcyA/PyAxMDAwMDtcbiAgbGV0IHRpbWVyOiBSZXR1cm5UeXBlPHR5cGVvZiBzZXRJbnRlcnZhbD4gfCBudWxsID0gbnVsbDtcbiAgaWYgKE51bWJlci5pc0Zpbml0ZShyYXdJbnRlcnZhbCkgJiYgcmF3SW50ZXJ2YWwgPiAwKSB7XG4gICAgY29uc3QgY2xhbXBlZE1zID0gTWF0aC5tYXgoMTAwMCwgcmF3SW50ZXJ2YWwpO1xuICAgIHRpbWVyID0gc2V0SW50ZXJ2YWwoKCkgPT4gdm9pZCBydW4oJ2ludGVydmFsJyksIGNsYW1wZWRNcyk7XG4gIH1cblxuICByZXR1cm4gKCkgPT4ge1xuICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICBhYm9ydC5hYm9ydCgpO1xuICAgIGlmICh0aW1lciAhPT0gbnVsbCkgY2xlYXJJbnRlcnZhbCh0aW1lcik7XG4gIH07XG59XG5cbi8qKlxuICogU2hvd3Mgb3IgdXBkYXRlcyB0b3VjaCBjb250cm9scyBvbiBwaG9uZXMsIG9yIGhpZGVzIHRoZW0gd2hlbiBgbnVsbGAuXG4gKiBTYWZlIG5vLW9wIHdoZW4gdGhlIHRvdWNoLWdhbWVwYWQgc2NyaXB0IGlzIG5vdCBsb2FkZWQuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBzZXRUb3VjaENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgKFxuICAgICAgZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9XG4gICAgKS5waWxsb3dmb3J0Py5nYW1lcGFkPy5zZXRDb250cm9scyhjb250cm9scyk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpZiB0b3VjaC1nYW1lcGFkIGhvc3Qgc2NyaXB0IGlzIHVuYXZhaWxhYmxlLlxuICB9XG59XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IEVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gcGx1bWJpbmcgZm9yIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIEhhbmRsZXMgZmlyc3QtZ2VzdHVyZSBBdWRpb0NvbnRleHQgdW5sb2NrLCBpZnJhbWUtc2FmZSBgZmV0Y2goc3RyaW5nKWAgYXVkaW9cbiAqIGxvYWRpbmcsIGxvb3BpbmcgQkdNIHdpdGggY3Jvc3NmYWRlL3N0b3AsIHJhdGUtbGltaXRlZCBvbmUtc2hvdCBTRlgsIHZvbHVtZVxuICogYnVzZXMsIGFuZCBvcHRpb25hbCBtdXRlIHBlcnNpc3RlbmNlLiBDb250YWlucyBubyBwcmVzZXQgc291bmRzOyBleHBvc2VzXG4gKiBgY29udGV4dGAgYW5kIGBzZnhHYWluYC9gYmdtR2FpbmAgc28gZ2FtZXMgd2l0aCBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocyBjYW5cbiAqIGNvbm5lY3QgaW50byB0aGUgc2FtZSB1bmxvY2tlZCwgbXV0ZS1hd2FyZSBidXMuXG4gKi9cblxuaW1wb3J0IHtsb2FkU3RhdGUsIHNhdmVTdGF0ZX0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5cbi8qKiBPcHRpb25zIGZvciBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb09wdGlvbnMge1xuICAvKiogSW5pdGlhbCBCR00gYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuNS4gKi9cbiAgYmdtVm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBTRlggYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuOC4gKi9cbiAgc2Z4Vm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBtdXRlIHN0YXRlIChvdmVycmlkZGVuIGlmIGBtdXRlU3RvcmFnZUtleWAgaGFzIGEgc2F2ZWQgdmFsdWUpLiAqL1xuICBtdXRlZD86IGJvb2xlYW47XG4gIC8qKiBXaGVuIHNldCwgbG9hZHMgYW5kIHBlcnNpc3RzIHRoZSBtdXRlIGJvb2xlYW4gdW5kZXIgdGhpcyBzdG9yYWdlIGtleS4gKi9cbiAgbXV0ZVN0b3JhZ2VLZXk/OiBzdHJpbmc7XG4gIC8qKiBEZWZhdWx0IG1pbmltdW0gbXMgYmV0d2VlbiBpZGVudGljYWwgU0ZYIHBsYXlzLiBEZWZhdWx0IDQwLiAqL1xuICBkZWZhdWx0U2Z4TWluR2FwTXM/OiBudW1iZXI7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHN1cHBseWluZyBhIGZha2UgQXVkaW9Db250ZXh0LiAqL1xuICBjcmVhdGVDb250ZXh0PzogKCkgPT4gQXVkaW9Db250ZXh0O1xuICAvKiogVGVzdCBob29rIGZvciB0aGUgbW9ub3RvbmljIGNsb2NrIChtcykuIERlZmF1bHRzIHRvIGBwZXJmb3JtYW5jZS5ub3dgLiAqL1xuICBub3c/OiAoKSA9PiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5QmdtKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEJnbVBsYXlPcHRpb25zIHtcbiAgbG9vcD86IGJvb2xlYW47XG4gIC8qKiBQZXItdHJhY2sgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBPcHRpb25hbCBmYWRlLWluL291dCBkdXJhdGlvbiBpbiBtcy4gRGVmYXVsdCAwLiAqL1xuICBmYWRlTXM/OiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5U2Z4KCkuICovXG5leHBvcnQgaW50ZXJmYWNlIFNmeFBsYXlPcHRpb25zIHtcbiAgLyoqIFBlci1wbGF5IGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogQmFzZSBwbGF5YmFjayByYXRlLiBEZWZhdWx0IDEuICovXG4gIHJhdGU/OiBudW1iZXI7XG4gIC8qKiBSYW5kb20gXHUwMEIxIHBsYXliYWNrIHJhdGUgc3ByZWFkIChlLmcuIDAuMDggXHUyMTkyIFtyYXRlLTAuMDgsIHJhdGUrMC4wOF0pLiAqL1xuICBqaXR0ZXI/OiBudW1iZXI7XG4gIC8qKiBNaW5pbXVtIG1zIGJldHdlZW4gcGxheXMgb2YgdGhlIHNhbWUga2V5LiBEZWZhdWx0cyB0byBgZGVmYXVsdFNmeE1pbkdhcE1zYC4gKi9cbiAgbWluR2FwTXM/OiBudW1iZXI7XG59XG5cbi8qKiBIYW5kbGUgcmV0dXJuZWQgYnkgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9NYW5hZ2VyIHtcbiAgLyoqIFVubG9ja2VkIEF1ZGlvQ29udGV4dCAobnVsbCBiZWZvcmUgZmlyc3QgdW5sb2NrIG9yIHdoZW4gdW5zdXBwb3J0ZWQpLiAqL1xuICByZWFkb25seSBjb250ZXh0OiBBdWRpb0NvbnRleHQgfCBudWxsO1xuICAvKiogQkdNIGdhaW4gYnVzIGZvciBjdXN0b20gcm91dGluZy4gKi9cbiAgcmVhZG9ubHkgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogU0ZYIGdhaW4gYnVzIGZvciBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocy4gKi9cbiAgcmVhZG9ubHkgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogTGF6aWx5IGNyZWF0ZXMgYW5kIHJlc3VtZXMgdGhlIEF1ZGlvQ29udGV4dDsgc2FmZSB0byBjYWxsIHJlcGVhdGVkbHkuICovXG4gIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+O1xuICAvKiogUHJlbG9hZHMgbmFtZWQgYXVkaW8gVVJMcyBpbiBwYXJhbGxlbDsgbmV2ZXIgcmVqZWN0cyBvbiBtaXNzaW5nIGZpbGVzLiAqL1xuICBsb2FkKFxuICAgIHRyYWNrczogUmVjb3JkPHN0cmluZywgc3RyaW5nIHwgVVJMPixcbiAgKTogUHJvbWlzZTx7bG9hZGVkOiBzdHJpbmdbXTsgZmFpbGVkOiBzdHJpbmdbXX0+O1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBsb29waW5nIEJHTS4gKi9cbiAgcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogQmdtUGxheU9wdGlvbnMpOiB2b2lkO1xuICAvKiogU3RvcHMgYWN0aXZlIEJHTSAod2l0aCBvcHRpb25hbCBmYWRlLW91dCBpbiBtcykuICovXG4gIHN0b3BCZ20oZmFkZU1zPzogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgYSBvbmUtc2hvdCBTRlguICovXG4gIHBsYXlTZngoa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IFNmeFBsYXlPcHRpb25zKTogdm9pZDtcbiAgc2V0TXV0ZWQobXV0ZWQ6IGJvb2xlYW4pOiB2b2lkO1xuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW47XG4gIGlzTXV0ZWQoKTogYm9vbGVhbjtcbiAgc2V0QmdtVm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgc2V0U2Z4Vm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFN0b3BzIGF1ZGlvLCByZW1vdmVzIGdlc3R1cmUgbGlzdGVuZXJzLCBhbmQgY2xvc2VzIHRoZSBBdWRpb0NvbnRleHQuICovXG4gIGRpc3Bvc2UoKTogdm9pZDtcbn1cblxuZnVuY3Rpb24gY2xhbXAwMSh2OiBudW1iZXIpOiBudW1iZXIge1xuICByZXR1cm4gTnVtYmVyLmlzRmluaXRlKHYpID8gTWF0aC5taW4oMSwgTWF0aC5tYXgoMCwgdikpIDogMDtcbn1cblxuYXN5bmMgZnVuY3Rpb24gcmVhZFNhdmVkTXV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8Ym9vbGVhbiB8IG51bGw+IHtcbiAgY29uc3QgdmFsID0gYXdhaXQgbG9hZFN0YXRlPGJvb2xlYW4gfCBudWxsPihrZXksIG51bGwpO1xuICByZXR1cm4gdHlwZW9mIHZhbCA9PT0gJ2Jvb2xlYW4nID8gdmFsIDogbnVsbDtcbn1cblxuZnVuY3Rpb24gd3JpdGVTYXZlZE11dGUoa2V5OiBzdHJpbmcsIG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gIHZvaWQgc2F2ZVN0YXRlKGtleSwgbXV0ZWQpO1xufVxuXG4vKiogQ3JlYXRlcyBhbiBlbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIG1hbmFnZXIgd2l0aCBhdXRvbWF0aWMgZ2VzdHVyZSB1bmxvY2suICovXG5leHBvcnQgZnVuY3Rpb24gY3JlYXRlQXVkaW8ob3B0aW9uczogQXVkaW9PcHRpb25zID0ge30pOiBBdWRpb01hbmFnZXIge1xuICBsZXQgYmdtVm9sdW1lID0gY2xhbXAwMShvcHRpb25zLmJnbVZvbHVtZSA/PyAwLjUpO1xuICBsZXQgc2Z4Vm9sdW1lID0gY2xhbXAwMShvcHRpb25zLnNmeFZvbHVtZSA/PyAwLjgpO1xuICBsZXQgbXV0ZWQgPSBCb29sZWFuKG9wdGlvbnMubXV0ZWQgPz8gZmFsc2UpO1xuICBjb25zdCBtdXRlU3RvcmFnZUtleSA9IG9wdGlvbnMubXV0ZVN0b3JhZ2VLZXk7XG4gIGNvbnN0IGRlZmF1bHRTZnhNaW5HYXBNcyA9IE1hdGgubWF4KDAsIG9wdGlvbnMuZGVmYXVsdFNmeE1pbkdhcE1zID8/IDQwKTtcbiAgY29uc3Qgbm93ID0gb3B0aW9ucy5ub3cgPz8gKCgpID0+IHBlcmZvcm1hbmNlLm5vdygpKTtcblxuICBsZXQgY3R4OiBBdWRpb0NvbnRleHQgfCBudWxsID0gbnVsbDtcbiAgbGV0IG1hc3RlckdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGxldCBtdXRlRXhwbGljaXRseVNldCA9IGZhbHNlO1xuXG4gIGNvbnN0IHJhd0J5dGVzID0gbmV3IE1hcDxzdHJpbmcsIEFycmF5QnVmZmVyPigpO1xuICBjb25zdCBkZWNvZGVkID0gbmV3IE1hcDxzdHJpbmcsIEF1ZGlvQnVmZmVyPigpO1xuICBjb25zdCBwZW5kaW5nTG9hZHMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTx2b2lkPj4oKTtcbiAgY29uc3QgcmVnaXN0ZXJlZEtleXMgPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgY29uc3QgcGVuZGluZ0RlY29kZXMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+PigpO1xuICBjb25zdCBsYXN0U2Z4QXQgPSBuZXcgTWFwPHN0cmluZywgbnVtYmVyPigpO1xuXG4gIGxldCBjdXJyZW50QmdtOiB7XG4gICAga2V5OiBzdHJpbmc7XG4gICAgc291cmNlOiBBdWRpb0J1ZmZlclNvdXJjZU5vZGU7XG4gICAgZ2FpbjogR2Fpbk5vZGU7XG4gIH0gfCBudWxsID0gbnVsbDtcbiAgbGV0IHBlbmRpbmdCZ206IHtrZXk6IHN0cmluZzsgb3B0czogQmdtUGxheU9wdGlvbnN9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBsb2FkaW5nQmdtS2V5OiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdlbmVyYXRpb24gPSAwO1xuXG4gIGlmIChtdXRlU3RvcmFnZUtleSkge1xuICAgIHZvaWQgcmVhZFNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSkudGhlbigoc2F2ZWQpID0+IHtcbiAgICAgIGlmICghZGlzcG9zZWQgJiYgIW11dGVFeHBsaWNpdGx5U2V0ICYmIHNhdmVkICE9PSBudWxsKSB7XG4gICAgICAgIG11dGVkID0gc2F2ZWQ7XG4gICAgICAgIHN5bmNHYWlucygpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gc3luY0dhaW5zKCk6IHZvaWQge1xuICAgIGlmIChtYXN0ZXJHYWluKSBtYXN0ZXJHYWluLmdhaW4udmFsdWUgPSBtdXRlZCA/IDAgOiAxO1xuICAgIGlmIChiZ21HYWluKSBiZ21HYWluLmdhaW4udmFsdWUgPSBiZ21Wb2x1bWU7XG4gICAgaWYgKHNmeEdhaW4pIHNmeEdhaW4uZ2Fpbi52YWx1ZSA9IHNmeFZvbHVtZTtcbiAgfVxuXG4gIGZ1bmN0aW9uIGVuc3VyZUNvbnRleHQoKTogQXVkaW9Db250ZXh0IHwgbnVsbCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBpZiAoY3R4KSByZXR1cm4gY3R4O1xuICAgIGNvbnN0IGN0b3IgPVxuICAgICAgb3B0aW9ucy5jcmVhdGVDb250ZXh0ID8/XG4gICAgICAoKCkgPT4ge1xuICAgICAgICBjb25zdCBBdWRpb0N0eCA9XG4gICAgICAgICAgZ2xvYmFsVGhpcy5BdWRpb0NvbnRleHQgPz9cbiAgICAgICAgICAoZ2xvYmFsVGhpcyBhcyB7d2Via2l0QXVkaW9Db250ZXh0PzogdHlwZW9mIEF1ZGlvQ29udGV4dH0pXG4gICAgICAgICAgICAud2Via2l0QXVkaW9Db250ZXh0O1xuICAgICAgICBpZiAoIUF1ZGlvQ3R4KSB0aHJvdyBuZXcgRXJyb3IoJ0F1ZGlvQ29udGV4dCB1bmF2YWlsYWJsZScpO1xuICAgICAgICByZXR1cm4gbmV3IEF1ZGlvQ3R4KCk7XG4gICAgICB9KTtcbiAgICB0cnkge1xuICAgICAgY3R4ID0gY3RvcigpO1xuICAgICAgbWFzdGVyR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIHNmeEdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgc2Z4R2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgbWFzdGVyR2Fpbi5jb25uZWN0KGN0eC5kZXN0aW5hdGlvbik7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSBjYXRjaCB7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gZmV0Y2hCeXRlcyh1cmw6IHN0cmluZyB8IFVSTCk6IFByb21pc2U8QXJyYXlCdWZmZXIgfCBudWxsPiB7XG4gICAgdHJ5IHtcbiAgICAgIC8vIFBsYWluIHN0cmluZyBmZXRjaCgpIHdvcmtzIGluc2lkZSB0aGUgYmxvYjogcHJldmlldyBpZnJhbWUgYnJpZGdlLlxuICAgICAgY29uc3QgcmVzID0gYXdhaXQgZmV0Y2goU3RyaW5nKHVybCkpO1xuICAgICAgaWYgKCFyZXMub2spIHJldHVybiBudWxsO1xuICAgICAgcmV0dXJuIGF3YWl0IHJlcy5hcnJheUJ1ZmZlcigpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gcmVzb2x2ZUJ1ZmZlcihrZXlPclVybDogc3RyaW5nKTogUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGNvbnN0IGNhY2hlZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoY2FjaGVkKSByZXR1cm4gY2FjaGVkO1xuICAgIGNvbnN0IGluZmxpZ2h0ID0gcGVuZGluZ0RlY29kZXMuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoaW5mbGlnaHQpIHJldHVybiBpbmZsaWdodDtcblxuICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgdHJ5IHtcbiAgICAgICAgY29uc3QgcGVuZGluZ0xvYWQgPSBwZW5kaW5nTG9hZHMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKHBlbmRpbmdMb2FkKSB7XG4gICAgICAgICAgYXdhaXQgcGVuZGluZ0xvYWQ7XG4gICAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBhZnRlckxvYWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgICAgICAgaWYgKGFmdGVyTG9hZCkgcmV0dXJuIGFmdGVyTG9hZDtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuIG51bGw7XG4gICAgICAgIGxldCBieXRlcyA9IHJhd0J5dGVzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmICghYnl0ZXMpIHtcbiAgICAgICAgICBpZiAocmVnaXN0ZXJlZEtleXMuaGFzKGtleU9yVXJsKSkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgZmV0Y2hlZCA9IGF3YWl0IGZldGNoQnl0ZXMoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmICghZmV0Y2hlZCB8fCBkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgYnl0ZXMgPSBmZXRjaGVkO1xuICAgICAgICB9XG4gICAgICAgIC8vIFNsaWNlIHNvIGRlY29kZUF1ZGlvRGF0YSBkZXRhY2hpbmcgdGhlIGJ1ZmZlciBkb2VzIG5vdCBjb3JydXB0IGNhY2hlLlxuICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBhdWRpb0N0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICBkZWNvZGVkLnNldChrZXlPclVybCwgYnVmKTtcbiAgICAgICAgcmV0dXJuIGJ1ZjtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgIH0gZmluYWxseSB7XG4gICAgICAgIHBlbmRpbmdEZWNvZGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICB9XG4gICAgfSkoKTtcbiAgICBwZW5kaW5nRGVjb2Rlcy5zZXQoa2V5T3JVcmwsIHRhc2spO1xuICAgIHJldHVybiB0YXNrO1xuICB9XG5cbiAgZnVuY3Rpb24gc3RvcEJnbShmYWRlTXMgPSAwKTogdm9pZCB7XG4gICAgYmdtR2VuZXJhdGlvbisrO1xuICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgIGlmICghY3VycmVudEJnbSkgcmV0dXJuO1xuICAgIGNvbnN0IGFjdGl2ZSA9IGN1cnJlbnRCZ207XG4gICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgdHJ5IHtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGN0eCAmJiBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uY2FuY2VsU2NoZWR1bGVkVmFsdWVzPy4odCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LihhY3RpdmUuZ2Fpbi5nYWluLnZhbHVlLCB0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCh0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AoKTtcbiAgICAgIH1cbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIFNvdXJjZSBtYXkgYWxyZWFkeSBoYXZlIGVuZGVkLlxuICAgIH1cbiAgfVxuXG4gIGZ1bmN0aW9uIHN0YXJ0QmdtTm93KGtleTogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucywgZ2VuOiBudW1iZXIpOiB2b2lkIHtcbiAgICBsb2FkaW5nQmdtS2V5ID0ga2V5O1xuICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXkpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgaWYgKGdlbiA9PT0gYmdtR2VuZXJhdGlvbiAmJiBsb2FkaW5nQmdtS2V5ID09PSBrZXkpIHtcbiAgICAgICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgICB9XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgZ2VuICE9PSBiZ21HZW5lcmF0aW9uIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhYmdtR2Fpbikge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAoY3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgICBwZW5kaW5nQmdtID0ge2tleSwgb3B0c307XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgY29uc3QgdGFyZ2V0Vm9sID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICBzb3VyY2UubG9vcCA9IG9wdHMubG9vcCA/PyB0cnVlO1xuICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3QoYmdtR2Fpbik7XG4gICAgICBjb25zdCBmYWRlTXMgPSBNYXRoLm1heCgwLCBvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LigwLCB0KTtcbiAgICAgICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKHRhcmdldFZvbCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gdGFyZ2V0Vm9sO1xuICAgICAgfVxuICAgICAgc291cmNlLm9uZW5kZWQgPSAoKSA9PiB7XG4gICAgICAgIGlmIChjdXJyZW50QmdtPy5zb3VyY2UgPT09IHNvdXJjZSkge1xuICAgICAgICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgICAgICB9XG4gICAgICB9O1xuICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICBjdXJyZW50QmdtID0ge2tleSwgc291cmNlLCBnYWlufTtcbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMgPSB7fSk6IHZvaWQge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGlmIChjdXJyZW50QmdtPy5rZXkgPT09IGtleU9yVXJsIHx8IGxvYWRpbmdCZ21LZXkgPT09IGtleU9yVXJsKSByZXR1cm47XG4gICAgc3RvcEJnbShvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICBjb25zdCBnZW4gPSArK2JnbUdlbmVyYXRpb247XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHBlbmRpbmdCZ20gPSB7a2V5OiBrZXlPclVybCwgb3B0c307XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHN0YXJ0QmdtTm93KGtleU9yVXJsLCBvcHRzLCBnZW4pO1xuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gdW5sb2NrKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHgpIHJldHVybjtcbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICB0cnkge1xuICAgICAgICBhd2FpdCBhdWRpb0N0eC5yZXN1bWUoKTtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgfVxuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3J1bm5pbmcnKSB7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgaWYgKHBlbmRpbmdCZ20gJiYgIWRpc3Bvc2VkKSB7XG4gICAgICAgIGNvbnN0IHtrZXksIG9wdHN9ID0gcGVuZGluZ0JnbTtcbiAgICAgICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgICAgIHN0YXJ0QmdtTm93KGtleSwgb3B0cywgYmdtR2VuZXJhdGlvbik7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGlmICh3aW4/LmFkZEV2ZW50TGlzdGVuZXIpIHtcbiAgICBjb25zdCBvbkdlc3R1cmUgPSAoKSA9PiB7XG4gICAgICB2b2lkIHVubG9jaygpO1xuICAgIH07XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gIH1cblxuICByZXR1cm4ge1xuICAgIGdldCBjb250ZXh0KCkge1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9LFxuICAgIGdldCBiZ21HYWluKCkge1xuICAgICAgcmV0dXJuIGJnbUdhaW47XG4gICAgfSxcbiAgICBnZXQgc2Z4R2FpbigpIHtcbiAgICAgIHJldHVybiBzZnhHYWluO1xuICAgIH0sXG4gICAgdW5sb2NrLFxuICAgIGFzeW5jIGxvYWQodHJhY2tzKSB7XG4gICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiB7bG9hZGVkOiBbXSwgZmFpbGVkOiBPYmplY3Qua2V5cyh0cmFja3MpfTtcbiAgICAgIGNvbnN0IGxvYWRlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGNvbnN0IGZhaWxlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgICBPYmplY3QuZW50cmllcyh0cmFja3MpLm1hcCgoW2tleSwgdXJsXSkgPT4ge1xuICAgICAgICAgIHJlZ2lzdGVyZWRLZXlzLmFkZChrZXkpO1xuICAgICAgICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgICAgICAgY29uc3QgYnl0ZXMgPSBhd2FpdCBmZXRjaEJ5dGVzKHVybCk7XG4gICAgICAgICAgICBpZiAoIWJ5dGVzIHx8IGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGlmIChjdHgpIHtcbiAgICAgICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBjdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgICAgICAgICBpZiAoZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIGRlY29kZWQuc2V0KGtleSwgYnVmKTtcbiAgICAgICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfSBjYXRjaCB7XG4gICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHJhd0J5dGVzLnNldChrZXksIGJ5dGVzKTtcbiAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgfSkoKTtcbiAgICAgICAgICBjb25zdCB0cmFja2VkID0gdGFzay5maW5hbGx5KCgpID0+IHtcbiAgICAgICAgICAgIGlmIChwZW5kaW5nTG9hZHMuZ2V0KGtleSkgPT09IHRyYWNrZWQpIHtcbiAgICAgICAgICAgICAgcGVuZGluZ0xvYWRzLmRlbGV0ZShrZXkpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH0pO1xuICAgICAgICAgIHBlbmRpbmdMb2Fkcy5zZXQoa2V5LCB0cmFja2VkKTtcbiAgICAgICAgICByZXR1cm4gdHJhY2tlZDtcbiAgICAgICAgfSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHtsb2FkZWQsIGZhaWxlZH07XG4gICAgfSxcbiAgICBwbGF5QmdtLFxuICAgIHN0b3BCZ20sXG4gICAgcGxheVNmeChrZXlPclVybCwgb3B0cyA9IHt9KSB7XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQpIHJldHVybjtcbiAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcgfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgIGNvbnN0IG1pbkdhcCA9IG9wdHMubWluR2FwTXMgPz8gZGVmYXVsdFNmeE1pbkdhcE1zO1xuICAgICAgY29uc3QgdCA9IG5vdygpO1xuICAgICAgY29uc3QgcHJldiA9IGxhc3RTZnhBdC5nZXQoa2V5T3JVcmwpO1xuICAgICAgaWYgKG1pbkdhcCA+IDAgJiYgcHJldiAhPT0gdW5kZWZpbmVkICYmIHQgLSBwcmV2IDwgbWluR2FwKSByZXR1cm47XG4gICAgICBsYXN0U2Z4QXQuc2V0KGtleU9yVXJsLCB0KTtcblxuICAgICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleU9yVXJsKS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgICBjb25zdCBiYXNlUmF0ZSA9IG9wdHMucmF0ZSA/PyAxO1xuICAgICAgICBjb25zdCBqaXR0ZXIgPSBvcHRzLmppdHRlciA/PyAwO1xuICAgICAgICBpZiAoc291cmNlLnBsYXliYWNrUmF0ZSkge1xuICAgICAgICAgIHNvdXJjZS5wbGF5YmFja1JhdGUudmFsdWUgPVxuICAgICAgICAgICAgaml0dGVyID4gMFxuICAgICAgICAgICAgICA/IE1hdGgubWF4KDAuMjUsIGJhc2VSYXRlICsgKE1hdGgucmFuZG9tKCkgKiAyIC0gMSkgKiBqaXR0ZXIpXG4gICAgICAgICAgICAgIDogYmFzZVJhdGU7XG4gICAgICAgIH1cbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICAgIGdhaW4uY29ubmVjdChzZnhHYWluKTtcbiAgICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICB9KTtcbiAgICB9LFxuICAgIHNldE11dGVkKG5leHQpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gQm9vbGVhbihuZXh0KTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgIH0sXG4gICAgdG9nZ2xlTXV0ZSgpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gIW11dGVkO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgICByZXR1cm4gbXV0ZWQ7XG4gICAgfSxcbiAgICBpc011dGVkOiAoKSA9PiBtdXRlZCxcbiAgICBzZXRCZ21Wb2x1bWUodm9sdW1lKSB7XG4gICAgICBiZ21Wb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIHNldFNmeFZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIHNmeFZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgZGlzcG9zZSgpIHtcbiAgICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICAgIHN0b3BCZ20oKTtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBjb25zdCB0b0Nsb3NlID0gY3R4O1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIG1hc3RlckdhaW4gPSBudWxsO1xuICAgICAgYmdtR2FpbiA9IG51bGw7XG4gICAgICBzZnhHYWluID0gbnVsbDtcbiAgICAgIHZvaWQgdG9DbG9zZT8uY2xvc2U/LigpLmNhdGNoKCgpID0+IHt9KTtcbiAgICB9LFxuICB9O1xufVxuIiwgImltcG9ydCB7IGNyZWF0ZUF1ZGlvLCB0eXBlIEF1ZGlvTWFuYWdlciB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvYXVkaW8nO1xuaW1wb3J0IHR5cGUgeyBCb25kVGllciwgRm9sbGljbGVQaGFzZSwgUGFja2V0S2luZCB9IGZyb20gJy4vdHlwZXMnO1xuXG5leHBvcnQgY2xhc3MgV29ya3Nob3BBdWRpbyB7XG4gIHByaXZhdGUgcmVhZG9ubHkgbWFuYWdlcjogQXVkaW9NYW5hZ2VyO1xuICBwcml2YXRlIGxvYWRlZCA9IGZhbHNlO1xuICBwcml2YXRlIGJnbVN0YXJ0ZWQgPSBmYWxzZTtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICB0aGlzLm1hbmFnZXIgPSBjcmVhdGVBdWRpbyh7XG4gICAgICBiZ21Wb2x1bWU6IDAuMzQsXG4gICAgICBzZnhWb2x1bWU6IDAuNzUsXG4gICAgICBtdXRlU3RvcmFnZUtleTogJ2ZvbGxpY2xlX2ZvdW5kcnlfbXV0ZWQnLFxuICAgICAgZGVmYXVsdFNmeE1pbkdhcE1zOiA0MCxcbiAgICB9KTtcbiAgfVxuXG4gIGFzeW5jIGluaXQoKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKHRoaXMubG9hZGVkKSByZXR1cm47XG4gICAgdGhpcy5sb2FkZWQgPSB0cnVlO1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCB0aGlzLm1hbmFnZXIubG9hZCh7XG4gICAgICAgIGJnbTogJ2Fzc2V0cy9hdWRpby93b3Jrc2hvcF9iZ20ubXAzJyxcbiAgICAgIH0pO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gUHJvY2VlZCBncmFjZWZ1bGx5IHdpdGggcHJvY2VkdXJhbCBTRlggaWYgQkdNIGZhaWxzIGluIGhlYWRsZXNzIG1vZGVcbiAgICB9XG4gIH1cblxuICB1bmxvY2tBbmRTdGFydEJnbSgpOiB2b2lkIHtcbiAgICB0aGlzLm1hbmFnZXIudW5sb2NrKCk7XG4gICAgaWYgKCF0aGlzLmJnbVN0YXJ0ZWQpIHtcbiAgICAgIHRoaXMuYmdtU3RhcnRlZCA9IHRydWU7XG4gICAgICB0aGlzLm1hbmFnZXIucGxheUJnbSgnYmdtJywgeyBsb29wOiB0cnVlLCB2b2x1bWU6IDAuMzQsIGZhZGVNczogNjAwIH0pO1xuICAgIH1cbiAgfVxuXG4gIGlzTXV0ZWQoKTogYm9vbGVhbiB7XG4gICAgcmV0dXJuIHRoaXMubWFuYWdlci5pc011dGVkKCk7XG4gIH1cblxuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW4ge1xuICAgIGNvbnN0IG5leHQgPSB0aGlzLm1hbmFnZXIudG9nZ2xlTXV0ZSgpO1xuICAgIGlmICghbmV4dCAmJiAhdGhpcy5iZ21TdGFydGVkKSB7XG4gICAgICB0aGlzLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgfVxuICAgIHJldHVybiBuZXh0O1xuICB9XG5cbiAgcHJpdmF0ZSBnZXRDdHhBbmRCdXMoKTogeyBjdHg6IEF1ZGlvQ29udGV4dDsgYnVzOiBHYWluTm9kZSB9IHwgbnVsbCB7XG4gICAgaWYgKHRoaXMubWFuYWdlci5pc011dGVkKCkpIHJldHVybiBudWxsO1xuICAgIGNvbnN0IGN0eCA9IHRoaXMubWFuYWdlci5jb250ZXh0O1xuICAgIGNvbnN0IGJ1cyA9IHRoaXMubWFuYWdlci5zZnhHYWluO1xuICAgIGlmICghY3R4IHx8ICFidXMgfHwgY3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykgcmV0dXJuIG51bGw7XG4gICAgcmV0dXJuIHsgY3R4LCBidXMgfTtcbiAgfVxuXG4gIC8qKiBDcmlzcCBtZWNoYW5pY2FsIHBuZXVtYXRpYyBjbGljayB3aGVuIHRvZ2dsaW5nIGEgc29ydGVyIGdhdGUgKi9cbiAgcGxheUdhdGVTd2l0Y2godG9GZWVkOiBib29sZWFuKTogdm9pZCB7XG4gICAgY29uc3QgYXVkaW8gPSB0aGlzLmdldEN0eEFuZEJ1cygpO1xuICAgIGlmICghYXVkaW8pIHJldHVybjtcbiAgICBjb25zdCB7IGN0eCwgYnVzIH0gPSBhdWRpbztcbiAgICBjb25zdCBub3cgPSBjdHguY3VycmVudFRpbWU7XG5cbiAgICBjb25zdCBvc2MgPSBjdHguY3JlYXRlT3NjaWxsYXRvcigpO1xuICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgIG9zYy50eXBlID0gJ3RyaWFuZ2xlJztcbiAgICBvc2MuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKHRvRmVlZCA/IDMyMCA6IDI0MCwgbm93KTtcbiAgICBvc2MuZnJlcXVlbmN5LmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUodG9GZWVkID8gNTQwIDogMTcwLCBub3cgKyAwLjA2NSk7XG5cbiAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWUoMC4wMDEsIG5vdyk7XG4gICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAuMTYsIG5vdyArIDAuMDA4KTtcbiAgICBnYWluLmdhaW4uZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgwLjAwMSwgbm93ICsgMC4wOCk7XG5cbiAgICBvc2MuY29ubmVjdChnYWluKTtcbiAgICBnYWluLmNvbm5lY3QoYnVzKTtcbiAgICBvc2Muc3RhcnQobm93KTtcbiAgICBvc2Muc3RvcChub3cgKyAwLjA5KTtcbiAgfVxuXG4gIC8qKiBTb2Z0IGhhcm1vbmljIGludGFrZSBjaGltZSBmb3Iga2VyYXRpbiBvciBzdWxmdXIgZW50ZXJpbmcgY2hhbWJlciAqL1xuICBwbGF5UGFja2V0SW50YWtlKGtpbmQ6IFBhY2tldEtpbmQpOiB2b2lkIHtcbiAgICBjb25zdCBhdWRpbyA9IHRoaXMuZ2V0Q3R4QW5kQnVzKCk7XG4gICAgaWYgKCFhdWRpbykgcmV0dXJuO1xuICAgIGNvbnN0IHsgY3R4LCBidXMgfSA9IGF1ZGlvO1xuICAgIGNvbnN0IG5vdyA9IGN0eC5jdXJyZW50VGltZTtcblxuICAgIGNvbnN0IG9zYyA9IGN0eC5jcmVhdGVPc2NpbGxhdG9yKCk7XG4gICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgb3NjLnR5cGUgPSBraW5kID09PSAna2VyYXRpbicgPyAnc2luZScgOiAndHJpYW5nbGUnO1xuICAgIGNvbnN0IGJhc2VGcmVxID0ga2luZCA9PT0gJ2tlcmF0aW4nID8gNDQwIDogNTg3LjMzO1xuICAgIG9zYy5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoYmFzZUZyZXEsIG5vdyk7XG4gICAgb3NjLmZyZXF1ZW5jeS5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKGJhc2VGcmVxICogMS4xOCwgbm93ICsgMC4wOSk7XG5cbiAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWUoMC4wMDEsIG5vdyk7XG4gICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAuMTEsIG5vdyArIDAuMDEpO1xuICAgIGdhaW4uZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAxLCBub3cgKyAwLjEzKTtcblxuICAgIG9zYy5jb25uZWN0KGdhaW4pO1xuICAgIGdhaW4uY29ubmVjdChidXMpO1xuICAgIG9zYy5zdGFydChub3cpO1xuICAgIG9zYy5zdG9wKG5vdyArIDAuMTQpO1xuICB9XG5cbiAgLyoqIFN1YnRsZSBwbmV1bWF0aWMgd2hvb3NoIHdoZW4gdmVudGluZyBleGNlc3MgcHJvdGVpbiAqL1xuICBwbGF5UGFja2V0VmVudCgpOiB2b2lkIHtcbiAgICBjb25zdCBhdWRpbyA9IHRoaXMuZ2V0Q3R4QW5kQnVzKCk7XG4gICAgaWYgKCFhdWRpbykgcmV0dXJuO1xuICAgIGNvbnN0IHsgY3R4LCBidXMgfSA9IGF1ZGlvO1xuICAgIGNvbnN0IG5vdyA9IGN0eC5jdXJyZW50VGltZTtcblxuICAgIGNvbnN0IG9zYyA9IGN0eC5jcmVhdGVPc2NpbGxhdG9yKCk7XG4gICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgb3NjLnR5cGUgPSAnc2luZSc7XG4gICAgb3NjLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZSgyMjAsIG5vdyk7XG4gICAgb3NjLmZyZXF1ZW5jeS5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDExMCwgbm93ICsgMC4wOSk7XG5cbiAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWUoMC4wMDEsIG5vdyk7XG4gICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAuMDcsIG5vdyArIDAuMDEyKTtcbiAgICBnYWluLmdhaW4uZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgwLjAwMSwgbm93ICsgMC4xKTtcblxuICAgIG9zYy5jb25uZWN0KGdhaW4pO1xuICAgIGdhaW4uY29ubmVjdChidXMpO1xuICAgIG9zYy5zdGFydChub3cpO1xuICAgIG9zYy5zdG9wKG5vdyArIDAuMTEpO1xuICB9XG5cbiAgLyoqXG4gICAqIERlZXAgVGhydW0gKyBNYXRyaXggU25hcDpcbiAgICogV2FybSBiYXNzIHJlc29uYW5jZSBmaWxsaW5nIHRoZSB3b3Jrc2hvcCB3aGVuIHN1bGZ1ciBjcm9zcy1saW5rIGJvbmRzIGxvY2sgaW4sXG4gICAqIHBhaXJlZCB3aXRoIGEgY3Jpc3AgZ2VvbWV0cmljIGNyeXN0YWxsaW5lIHNuYXAhXG4gICAqL1xuICBwbGF5Qm9uZExvY2sodGllcjogQm9uZFRpZXIpOiB2b2lkIHtcbiAgICBjb25zdCBhdWRpbyA9IHRoaXMuZ2V0Q3R4QW5kQnVzKCk7XG4gICAgaWYgKCFhdWRpbykgcmV0dXJuO1xuICAgIGNvbnN0IHsgY3R4LCBidXMgfSA9IGF1ZGlvO1xuICAgIGNvbnN0IG5vdyA9IGN0eC5jdXJyZW50VGltZTtcblxuICAgIC8vIDEuIERlZXAgVGhydW0gKHdhcm0gc3ViLWJhc3MgKyBvY3RhdmUgaGFybW9uaWMgcmVzb25hbmNlKVxuICAgIGNvbnN0IHJvb3RGcmVxID0gdGllciA9PT0gMSA/IDY1LjQxIDogdGllciA9PT0gMiA/IDczLjQyIDogODIuNDE7IC8vIEMyIC8gRDIgLyBFMlxuICAgIGNvbnN0IHN1Yk9zYyA9IGN0eC5jcmVhdGVPc2NpbGxhdG9yKCk7XG4gICAgY29uc3QgaGFybU9zYyA9IGN0eC5jcmVhdGVPc2NpbGxhdG9yKCk7XG4gICAgY29uc3QgZmlsdGVyID0gY3R4LmNyZWF0ZUJpcXVhZEZpbHRlcigpO1xuICAgIGNvbnN0IHRocnVtR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG5cbiAgICBzdWJPc2MudHlwZSA9ICdzaW5lJztcbiAgICBzdWJPc2MuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKHJvb3RGcmVxLCBub3cpO1xuICAgIHN1Yk9zYy5mcmVxdWVuY3kuZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZShyb290RnJlcSAqIDAuOTYsIG5vdyArIDAuNTIpO1xuXG4gICAgaGFybU9zYy50eXBlID0gJ3RyaWFuZ2xlJztcbiAgICBoYXJtT3NjLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZShyb290RnJlcSAqIDIsIG5vdyk7XG5cbiAgICBmaWx0ZXIudHlwZSA9ICdsb3dwYXNzJztcbiAgICBmaWx0ZXIuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKDM0MCArIHRpZXIgKiA5MCwgbm93KTtcbiAgICBmaWx0ZXIuUS5zZXRWYWx1ZUF0VGltZSgyLjQsIG5vdyk7XG5cbiAgICB0aHJ1bUdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZSgwLjAwMSwgbm93KTtcbiAgICB0aHJ1bUdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLjI4ICsgdGllciAqIDAuMDQsIG5vdyArIDAuMDQ1KTtcbiAgICB0aHJ1bUdhaW4uZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAxLCBub3cgKyAwLjU4KTtcblxuICAgIHN1Yk9zYy5jb25uZWN0KGZpbHRlcik7XG4gICAgaGFybU9zYy5jb25uZWN0KGZpbHRlcik7XG4gICAgZmlsdGVyLmNvbm5lY3QodGhydW1HYWluKTtcbiAgICB0aHJ1bUdhaW4uY29ubmVjdChidXMpO1xuXG4gICAgc3ViT3NjLnN0YXJ0KG5vdyk7XG4gICAgaGFybU9zYy5zdGFydChub3cpO1xuICAgIHN1Yk9zYy5zdG9wKG5vdyArIDAuNik7XG4gICAgaGFybU9zYy5zdG9wKG5vdyArIDAuNik7XG5cbiAgICAvLyAyLiBNYXRyaXggU25hcCAoY3Jpc3AgY3J5c3RhbGxpbmUgcG9wKVxuICAgIGNvbnN0IHNuYXBPc2MgPSBjdHguY3JlYXRlT3NjaWxsYXRvcigpO1xuICAgIGNvbnN0IHNuYXBHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICBzbmFwT3NjLnR5cGUgPSAnc2luZSc7XG4gICAgY29uc3Qgc25hcEZyZXEgPSA4ODAgKyB0aWVyICogMjIwO1xuICAgIHNuYXBPc2MuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKHNuYXBGcmVxLCBub3cpO1xuICAgIHNuYXBPc2MuZnJlcXVlbmN5LmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoc25hcEZyZXEgKiAxLjQ1LCBub3cgKyAwLjA1NSk7XG5cbiAgICBzbmFwR2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lKDAuMDAxLCBub3cpO1xuICAgIHNuYXBHYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMC4xNCwgbm93ICsgMC4wMDUpO1xuICAgIHNuYXBHYWluLmdhaW4uZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgwLjAwMSwgbm93ICsgMC4wOSk7XG5cbiAgICBzbmFwT3NjLmNvbm5lY3Qoc25hcEdhaW4pO1xuICAgIHNuYXBHYWluLmNvbm5lY3QoYnVzKTtcbiAgICBzbmFwT3NjLnN0YXJ0KG5vdyk7XG4gICAgc25hcE9zYy5zdG9wKG5vdyArIDAuMSk7XG4gIH1cblxuICAvKiogVHVuaW5nIGNsaWNrIGZvciBjcm9zcy1zZWN0aW9uIGRpZSBvciBib25kIHN0cmVuZ3RoIHNlbGVjdG9yICovXG4gIHBsYXlUdW5lQ2xpY2socGl0Y2hTdGVwOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBhdWRpbyA9IHRoaXMuZ2V0Q3R4QW5kQnVzKCk7XG4gICAgaWYgKCFhdWRpbykgcmV0dXJuO1xuICAgIGNvbnN0IHsgY3R4LCBidXMgfSA9IGF1ZGlvO1xuICAgIGNvbnN0IG5vdyA9IGN0eC5jdXJyZW50VGltZTtcblxuICAgIGNvbnN0IG9zYyA9IGN0eC5jcmVhdGVPc2NpbGxhdG9yKCk7XG4gICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgb3NjLnR5cGUgPSAnc2luZSc7XG4gICAgY29uc3QgZnJlcSA9IDM2MCArIHBpdGNoU3RlcCAqIDk1O1xuICAgIG9zYy5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoZnJlcSwgbm93KTtcbiAgICBvc2MuZnJlcXVlbmN5LmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoZnJlcSAqIDEuMDgsIG5vdyArIDAuMDUpO1xuXG4gICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lKDAuMDAxLCBub3cpO1xuICAgIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLjEyLCBub3cgKyAwLjAwNik7XG4gICAgZ2Fpbi5nYWluLmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMC4wMDEsIG5vdyArIDAuMDY1KTtcblxuICAgIG9zYy5jb25uZWN0KGdhaW4pO1xuICAgIGdhaW4uY29ubmVjdChidXMpO1xuICAgIG9zYy5zdGFydChub3cpO1xuICAgIG9zYy5zdG9wKG5vdyArIDAuMDcpO1xuICB9XG5cbiAgLyoqIFByZXNzdXJlIHNwaWtlIHdhcm5pbmcgY2hpcnAgKi9cbiAgcGxheVByZXNzdXJlV2FybigpOiB2b2lkIHtcbiAgICBjb25zdCBhdWRpbyA9IHRoaXMuZ2V0Q3R4QW5kQnVzKCk7XG4gICAgaWYgKCFhdWRpbykgcmV0dXJuO1xuICAgIGNvbnN0IHsgY3R4LCBidXMgfSA9IGF1ZGlvO1xuICAgIGNvbnN0IG5vdyA9IGN0eC5jdXJyZW50VGltZTtcblxuICAgIGNvbnN0IG9zYyA9IGN0eC5jcmVhdGVPc2NpbGxhdG9yKCk7XG4gICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgb3NjLnR5cGUgPSAnc2F3dG9vdGgnO1xuICAgIGNvbnN0IGZpbHRlciA9IGN0eC5jcmVhdGVCaXF1YWRGaWx0ZXIoKTtcbiAgICBmaWx0ZXIudHlwZSA9ICdsb3dwYXNzJztcbiAgICBmaWx0ZXIuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKDkwMCwgbm93KTtcblxuICAgIG9zYy5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoMTkwLCBub3cpO1xuICAgIG9zYy5mcmVxdWVuY3kubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMTUwLCBub3cgKyAwLjE0KTtcblxuICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZSgwLjAwMSwgbm93KTtcbiAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMC4xMywgbm93ICsgMC4wMTUpO1xuICAgIGdhaW4uZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAxLCBub3cgKyAwLjE2KTtcblxuICAgIG9zYy5jb25uZWN0KGZpbHRlcik7XG4gICAgZmlsdGVyLmNvbm5lY3QoZ2Fpbik7XG4gICAgZ2Fpbi5jb25uZWN0KGJ1cyk7XG4gICAgb3NjLnN0YXJ0KG5vdyk7XG4gICAgb3NjLnN0b3Aobm93ICsgMC4xNyk7XG4gIH1cblxuICAvKiogUHJlc3N1cmUgYmxvd291dCBoZWF2eSBjbG9nIHRodWQgKyBhbGFybSAqL1xuICBwbGF5Qmxvd291dCgpOiB2b2lkIHtcbiAgICBjb25zdCBhdWRpbyA9IHRoaXMuZ2V0Q3R4QW5kQnVzKCk7XG4gICAgaWYgKCFhdWRpbykgcmV0dXJuO1xuICAgIGNvbnN0IHsgY3R4LCBidXMgfSA9IGF1ZGlvO1xuICAgIGNvbnN0IG5vdyA9IGN0eC5jdXJyZW50VGltZTtcblxuICAgIGNvbnN0IG9zYyA9IGN0eC5jcmVhdGVPc2NpbGxhdG9yKCk7XG4gICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgb3NjLnR5cGUgPSAnc2F3dG9vdGgnO1xuICAgIG9zYy5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoMTQwLCBub3cpO1xuICAgIG9zYy5mcmVxdWVuY3kuZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSg0OCwgbm93ICsgMC4zOCk7XG5cbiAgICBjb25zdCBmaWx0ZXIgPSBjdHguY3JlYXRlQmlxdWFkRmlsdGVyKCk7XG4gICAgZmlsdGVyLnR5cGUgPSAnbG93cGFzcyc7XG4gICAgZmlsdGVyLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZSg2MDAsIG5vdyk7XG5cbiAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWUoMC4wMDEsIG5vdyk7XG4gICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAuMjgsIG5vdyArIDAuMDIpO1xuICAgIGdhaW4uZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAxLCBub3cgKyAwLjQyKTtcblxuICAgIG9zYy5jb25uZWN0KGZpbHRlcik7XG4gICAgZmlsdGVyLmNvbm5lY3QoZ2Fpbik7XG4gICAgZ2Fpbi5jb25uZWN0KGJ1cyk7XG4gICAgb3NjLnN0YXJ0KG5vdyk7XG4gICAgb3NjLnN0b3Aobm93ICsgMC40NCk7XG4gIH1cblxuICAvKiogUG5ldW1hdGljIHZlbnQgZmx1c2ggaGlzcyAqL1xuICBwbGF5Rmx1c2goKTogdm9pZCB7XG4gICAgY29uc3QgYXVkaW8gPSB0aGlzLmdldEN0eEFuZEJ1cygpO1xuICAgIGlmICghYXVkaW8pIHJldHVybjtcbiAgICBjb25zdCB7IGN0eCwgYnVzIH0gPSBhdWRpbztcbiAgICBjb25zdCBub3cgPSBjdHguY3VycmVudFRpbWU7XG5cbiAgICBjb25zdCBidWZmZXJTaXplID0gTWF0aC5mbG9vcihjdHguc2FtcGxlUmF0ZSAqIDAuMjUpO1xuICAgIGNvbnN0IGJ1ZmZlciA9IGN0eC5jcmVhdGVCdWZmZXIoMSwgYnVmZmVyU2l6ZSwgY3R4LnNhbXBsZVJhdGUpO1xuICAgIGNvbnN0IGRhdGEgPSBidWZmZXIuZ2V0Q2hhbm5lbERhdGEoMCk7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBidWZmZXJTaXplOyBpKyspIHtcbiAgICAgIGRhdGFbaV0gPSAoTWF0aC5yYW5kb20oKSAqIDIgLSAxKSAqIE1hdGguZXhwKC1pIC8gKGJ1ZmZlclNpemUgKiAwLjQ1KSk7XG4gICAgfVxuXG4gICAgY29uc3Qgbm9pc2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgbm9pc2UuYnVmZmVyID0gYnVmZmVyO1xuXG4gICAgY29uc3QgZmlsdGVyID0gY3R4LmNyZWF0ZUJpcXVhZEZpbHRlcigpO1xuICAgIGZpbHRlci50eXBlID0gJ2JhbmRwYXNzJztcbiAgICBmaWx0ZXIuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKDE4MDAsIG5vdyk7XG4gICAgZmlsdGVyLmZyZXF1ZW5jeS5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDYwMCwgbm93ICsgMC4yMik7XG4gICAgZmlsdGVyLlEuc2V0VmFsdWVBdFRpbWUoMS4yLCBub3cpO1xuXG4gICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lKDAuMjIsIG5vdyk7XG4gICAgZ2Fpbi5nYWluLmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMC4wMDEsIG5vdyArIDAuMjQpO1xuXG4gICAgbm9pc2UuY29ubmVjdChmaWx0ZXIpO1xuICAgIGZpbHRlci5jb25uZWN0KGdhaW4pO1xuICAgIGdhaW4uY29ubmVjdChidXMpO1xuICAgIG5vaXNlLnN0YXJ0KG5vdyk7XG4gIH1cblxuICAvKiogV2FybSBwaGFzZSB0cmFuc2l0aW9uIHN3ZWVwICovXG4gIHBsYXlQaGFzZUNoYW5nZShwaGFzZTogRm9sbGljbGVQaGFzZSk6IHZvaWQge1xuICAgIGNvbnN0IGF1ZGlvID0gdGhpcy5nZXRDdHhBbmRCdXMoKTtcbiAgICBpZiAoIWF1ZGlvKSByZXR1cm47XG4gICAgY29uc3QgeyBjdHgsIGJ1cyB9ID0gYXVkaW87XG4gICAgY29uc3Qgbm93ID0gY3R4LmN1cnJlbnRUaW1lO1xuXG4gICAgY29uc3QgZnJlcXMgPVxuICAgICAgcGhhc2UgPT09ICdncm93dGgnXG4gICAgICAgID8gWzI2MS42MywgMzI5LjYzXVxuICAgICAgICA6IHBoYXNlID09PSAndHJhbnNpdGlvbidcbiAgICAgICAgICA/IFszMjkuNjMsIDQ0MF1cbiAgICAgICAgICA6IFszMjkuNjMsIDI0Ni45NF07XG5cbiAgICBmcmVxcy5mb3JFYWNoKChmLCBpZHgpID0+IHtcbiAgICAgIGNvbnN0IG9zYyA9IGN0eC5jcmVhdGVPc2NpbGxhdG9yKCk7XG4gICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIG9zYy50eXBlID0gJ3NpbmUnO1xuICAgICAgY29uc3QgdDAgPSBub3cgKyBpZHggKiAwLjA2O1xuICAgICAgb3NjLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZShmLCB0MCk7XG4gICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWUoMC4wMDEsIHQwKTtcbiAgICAgIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLjEyLCB0MCArIDAuMDIpO1xuICAgICAgZ2Fpbi5nYWluLmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMC4wMDEsIHQwICsgMC4yMik7XG4gICAgICBvc2MuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChidXMpO1xuICAgICAgb3NjLnN0YXJ0KHQwKTtcbiAgICAgIG9zYy5zdG9wKHQwICsgMC4yNCk7XG4gICAgfSk7XG4gIH1cblxuICAvKiogU2F0aXNmeWluZyB0cmlhZGljIGNoaW1lICsgZGVlcCB0aHJ1bSBvbiBvcmRlciBjb21wbGV0aW9uICovXG4gIHBsYXlPcmRlckNvbXBsZXRlKCk6IHZvaWQge1xuICAgIGNvbnN0IGF1ZGlvID0gdGhpcy5nZXRDdHhBbmRCdXMoKTtcbiAgICBpZiAoIWF1ZGlvKSByZXR1cm47XG4gICAgY29uc3QgeyBjdHgsIGJ1cyB9ID0gYXVkaW87XG4gICAgY29uc3Qgbm93ID0gY3R4LmN1cnJlbnRUaW1lO1xuXG4gICAgY29uc3Qgbm90ZXMgPSBbNTIzLjI1LCA2NTkuMjUsIDc4My45OSwgMTA0Ni41XTtcbiAgICBub3Rlcy5mb3JFYWNoKChmcmVxLCBpKSA9PiB7XG4gICAgICBjb25zdCBvc2MgPSBjdHguY3JlYXRlT3NjaWxsYXRvcigpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBvc2MudHlwZSA9ICd0cmlhbmdsZSc7XG4gICAgICBjb25zdCB0MCA9IG5vdyArIGkgKiAwLjA2NTtcbiAgICAgIG9zYy5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoZnJlcSwgdDApO1xuICAgICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lKDAuMDAxLCB0MCk7XG4gICAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMC4xNiwgdDAgKyAwLjAxNSk7XG4gICAgICBnYWluLmdhaW4uZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgwLjAwMSwgdDAgKyAwLjMyKTtcbiAgICAgIG9zYy5jb25uZWN0KGdhaW4pO1xuICAgICAgZ2Fpbi5jb25uZWN0KGJ1cyk7XG4gICAgICBvc2Muc3RhcnQodDApO1xuICAgICAgb3NjLnN0b3AodDAgKyAwLjM0KTtcbiAgICB9KTtcblxuICAgIHRoaXMucGxheUJvbmRMb2NrKDMpO1xuICB9XG5cbiAgLyoqIExvdyBkZXNjZW5kaW5nIGNob3JkIG9uIHBlcm1hbmVudCBmb2xsaWNsZSBkb3JtYW5jeSAqL1xuICBwbGF5RG9ybWFuY3koKTogdm9pZCB7XG4gICAgY29uc3QgYXVkaW8gPSB0aGlzLmdldEN0eEFuZEJ1cygpO1xuICAgIGlmICghYXVkaW8pIHJldHVybjtcbiAgICBjb25zdCB7IGN0eCwgYnVzIH0gPSBhdWRpbztcbiAgICBjb25zdCBub3cgPSBjdHguY3VycmVudFRpbWU7XG5cbiAgICBjb25zdCBub3RlcyA9IFsyMjAsIDE4NSwgMTMwLjgxXTtcbiAgICBub3Rlcy5mb3JFYWNoKChmcmVxLCBpKSA9PiB7XG4gICAgICBjb25zdCBvc2MgPSBjdHguY3JlYXRlT3NjaWxsYXRvcigpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBvc2MudHlwZSA9ICdzaW5lJztcbiAgICAgIGNvbnN0IHQwID0gbm93ICsgaSAqIDAuMTQ7XG4gICAgICBvc2MuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKGZyZXEsIHQwKTtcbiAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZSgwLjAwMSwgdDApO1xuICAgICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAuMTgsIHQwICsgMC4wMyk7XG4gICAgICBnYWluLmdhaW4uZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgwLjAwMSwgdDAgKyAwLjU1KTtcbiAgICAgIG9zYy5jb25uZWN0KGdhaW4pO1xuICAgICAgZ2Fpbi5jb25uZWN0KGJ1cyk7XG4gICAgICBvc2Muc3RhcnQodDApO1xuICAgICAgb3NjLnN0b3AodDAgKyAwLjU4KTtcbiAgICB9KTtcbiAgfVxuXG4gIGRpc3Bvc2UoKTogdm9pZCB7XG4gICAgdGhpcy5tYW5hZ2VyLmRpc3Bvc2UoKTtcbiAgfVxufVxuIiwgImltcG9ydCB0eXBlIHsgQXJtb3JPcmRlciwgQm9uZFRpZXIsIEdlb21ldHJ5VHlwZSB9IGZyb20gJy4vdHlwZXMnO1xuXG5pbnRlcmZhY2UgT3JkZXJUZW1wbGF0ZSB7XG4gIG5hbWU6IHN0cmluZztcbiAgYXJtb3JDbGFzczogQXJtb3JPcmRlclsnYXJtb3JDbGFzcyddO1xuICBnZW9tZXRyeTogR2VvbWV0cnlUeXBlO1xuICBib25kVGllcjogQm9uZFRpZXI7XG4gIGJhc2VLZXJhdGluOiBudW1iZXI7XG4gIGJhc2VTdWxmdXI6IG51bWJlcjtcbiAgdGltZUJvbnVzOiBudW1iZXI7XG4gIHNjb3JlVmFsdWU6IG51bWJlcjtcbiAgaXNQbGF0ZTogYm9vbGVhbjtcbn1cblxuY29uc3QgSU5UUk9fT1JERVJTOiBPcmRlclRlbXBsYXRlW10gPSBbXG4gIHtcbiAgICBuYW1lOiAnU1RSQUlHSFQgRVlFTEFTSCcsXG4gICAgYXJtb3JDbGFzczogJ2V5ZWxhc2gnLFxuICAgIGdlb21ldHJ5OiAnY2lyY2xlJyxcbiAgICBib25kVGllcjogMSxcbiAgICBiYXNlS2VyYXRpbjogNSxcbiAgICBiYXNlU3VsZnVyOiAyLFxuICAgIHRpbWVCb251czogMTQsXG4gICAgc2NvcmVWYWx1ZTogMTUwLFxuICAgIGlzUGxhdGU6IGZhbHNlLFxuICB9LFxuICB7XG4gICAgbmFtZTogJ1dBVlkgU1RSQU5EJyxcbiAgICBhcm1vckNsYXNzOiAnaGFpcicsXG4gICAgZ2VvbWV0cnk6ICdvdmFsJyxcbiAgICBib25kVGllcjogMixcbiAgICBiYXNlS2VyYXRpbjogNixcbiAgICBiYXNlU3VsZnVyOiAzLFxuICAgIHRpbWVCb251czogMTUsXG4gICAgc2NvcmVWYWx1ZTogMjIwLFxuICAgIGlzUGxhdGU6IGZhbHNlLFxuICB9LFxuICB7XG4gICAgbmFtZTogJ1RJR0hUIENVUkwgSEVMSVgnLFxuICAgIGFybW9yQ2xhc3M6ICdjdXJsJyxcbiAgICBnZW9tZXRyeTogJ2tpZG5leScsXG4gICAgYm9uZFRpZXI6IDIsXG4gICAgYmFzZUtlcmF0aW46IDYsXG4gICAgYmFzZVN1bGZ1cjogNCxcbiAgICB0aW1lQm9udXM6IDE2LFxuICAgIHNjb3JlVmFsdWU6IDI4MCxcbiAgICBpc1BsYXRlOiBmYWxzZSxcbiAgfSxcbiAge1xuICAgIG5hbWU6ICdGSU5HRVJOQUlMIFBMQVRFJyxcbiAgICBhcm1vckNsYXNzOiAnbmFpbCcsXG4gICAgZ2VvbWV0cnk6ICdjaXJjbGUnLFxuICAgIGJvbmRUaWVyOiAzLFxuICAgIGJhc2VLZXJhdGluOiA3LFxuICAgIGJhc2VTdWxmdXI6IDUsXG4gICAgdGltZUJvbnVzOiAxOCxcbiAgICBzY29yZVZhbHVlOiAzNjAsXG4gICAgaXNQbGF0ZTogdHJ1ZSxcbiAgfSxcbl07XG5cbmNvbnN0IEFEVkFOQ0VEX09SREVSUzogT3JkZXJUZW1wbGF0ZVtdID0gW1xuICB7XG4gICAgbmFtZTogJ0dVQVJEIEVZRUxBU0gnLFxuICAgIGFybW9yQ2xhc3M6ICdleWVsYXNoJyxcbiAgICBnZW9tZXRyeTogJ2NpcmNsZScsXG4gICAgYm9uZFRpZXI6IDIsXG4gICAgYmFzZUtlcmF0aW46IDYsXG4gICAgYmFzZVN1bGZ1cjogMyxcbiAgICB0aW1lQm9udXM6IDE0LFxuICAgIHNjb3JlVmFsdWU6IDI2MCxcbiAgICBpc1BsYXRlOiBmYWxzZSxcbiAgfSxcbiAge1xuICAgIG5hbWU6ICdTSUxLIFdBVkUgQlJBSUQnLFxuICAgIGFybW9yQ2xhc3M6ICdoYWlyJyxcbiAgICBnZW9tZXRyeTogJ292YWwnLFxuICAgIGJvbmRUaWVyOiAxLFxuICAgIGJhc2VLZXJhdGluOiA3LFxuICAgIGJhc2VTdWxmdXI6IDMsXG4gICAgdGltZUJvbnVzOiAxNCxcbiAgICBzY29yZVZhbHVlOiAyNjAsXG4gICAgaXNQbGF0ZTogZmFsc2UsXG4gIH0sXG4gIHtcbiAgICBuYW1lOiAnU1BSSU5HIENPSUwgTE9DSycsXG4gICAgYXJtb3JDbGFzczogJ2N1cmwnLFxuICAgIGdlb21ldHJ5OiAna2lkbmV5JyxcbiAgICBib25kVGllcjogMyxcbiAgICBiYXNlS2VyYXRpbjogNyxcbiAgICBiYXNlU3VsZnVyOiA1LFxuICAgIHRpbWVCb251czogMTcsXG4gICAgc2NvcmVWYWx1ZTogMzgwLFxuICAgIGlzUGxhdGU6IGZhbHNlLFxuICB9LFxuICB7XG4gICAgbmFtZTogJ0xBTUlOQVRFRCBOQUlMJyxcbiAgICBhcm1vckNsYXNzOiAnbmFpbCcsXG4gICAgZ2VvbWV0cnk6ICdvdmFsJyxcbiAgICBib25kVGllcjogMyxcbiAgICBiYXNlS2VyYXRpbjogOCxcbiAgICBiYXNlU3VsZnVyOiA2LFxuICAgIHRpbWVCb251czogMTgsXG4gICAgc2NvcmVWYWx1ZTogNDIwLFxuICAgIGlzUGxhdGU6IHRydWUsXG4gIH0sXG4gIHtcbiAgICBuYW1lOiAnQVJNT1JFRCBGSU5HRVJOQUlMJyxcbiAgICBhcm1vckNsYXNzOiAnbmFpbCcsXG4gICAgZ2VvbWV0cnk6ICdjaXJjbGUnLFxuICAgIGJvbmRUaWVyOiAzLFxuICAgIGJhc2VLZXJhdGluOiA5LFxuICAgIGJhc2VTdWxmdXI6IDYsXG4gICAgdGltZUJvbnVzOiAxOSxcbiAgICBzY29yZVZhbHVlOiA0ODAsXG4gICAgaXNQbGF0ZTogdHJ1ZSxcbiAgfSxcbiAge1xuICAgIG5hbWU6ICdTUElSQUwgS0VSQVRJTiBDT0lMJyxcbiAgICBhcm1vckNsYXNzOiAnY3VybCcsXG4gICAgZ2VvbWV0cnk6ICdraWRuZXknLFxuICAgIGJvbmRUaWVyOiAyLFxuICAgIGJhc2VLZXJhdGluOiA4LFxuICAgIGJhc2VTdWxmdXI6IDUsXG4gICAgdGltZUJvbnVzOiAxNixcbiAgICBzY29yZVZhbHVlOiAzNTAsXG4gICAgaXNQbGF0ZTogZmFsc2UsXG4gIH0sXG5dO1xuXG5leHBvcnQgZnVuY3Rpb24gY3JlYXRlT3JkZXJGb3JJbmRleChvcmRlckluZGV4OiBudW1iZXIpOiBBcm1vck9yZGVyIHtcbiAgbGV0IHRwbDogT3JkZXJUZW1wbGF0ZTtcbiAgaWYgKG9yZGVySW5kZXggPCBJTlRST19PUkRFUlMubGVuZ3RoKSB7XG4gICAgdHBsID0gSU5UUk9fT1JERVJTW29yZGVySW5kZXhdO1xuICB9IGVsc2Uge1xuICAgIGNvbnN0IGlkeCA9IChvcmRlckluZGV4IC0gSU5UUk9fT1JERVJTLmxlbmd0aCkgJSBBRFZBTkNFRF9PUkRFUlMubGVuZ3RoO1xuICAgIHRwbCA9IEFEVkFOQ0VEX09SREVSU1tpZHhdO1xuICB9XG5cbiAgY29uc3QgdGllclNjYWxlID0gTWF0aC5mbG9vcihvcmRlckluZGV4IC8gNSk7XG4gIHJldHVybiB7XG4gICAgaWQ6IG9yZGVySW5kZXggKyAxLFxuICAgIG5hbWU6IHRwbC5uYW1lLFxuICAgIGFybW9yQ2xhc3M6IHRwbC5hcm1vckNsYXNzLFxuICAgIGdlb21ldHJ5OiB0cGwuZ2VvbWV0cnksXG4gICAgYm9uZFRpZXI6IHRwbC5ib25kVGllcixcbiAgICByZXF1aXJlZEtlcmF0aW46IHRwbC5iYXNlS2VyYXRpbiArIE1hdGgubWluKHRpZXJTY2FsZSwgNCksXG4gICAgcmVxdWlyZWRTdWxmdXI6IHRwbC5iYXNlU3VsZnVyICsgTWF0aC5taW4odGllclNjYWxlLCAzKSxcbiAgICB0aW1lQm9udXM6IE1hdGgubWF4KDExLCB0cGwudGltZUJvbnVzIC0gTWF0aC5mbG9vcih0aWVyU2NhbGUgKiAwLjYpKSxcbiAgICBzY29yZVZhbHVlOiB0cGwuc2NvcmVWYWx1ZSArIHRpZXJTY2FsZSAqIDYwLFxuICAgIGlzUGxhdGU6IHRwbC5pc1BsYXRlLFxuICB9O1xufVxuXG5leHBvcnQgZnVuY3Rpb24gZ2VvbWV0cnlMYWJlbChnZW86IEdlb21ldHJ5VHlwZSk6IHN0cmluZyB7XG4gIHN3aXRjaCAoZ2VvKSB7XG4gICAgY2FzZSAnY2lyY2xlJzpcbiAgICAgIHJldHVybiAnQ0lSQ0xFJztcbiAgICBjYXNlICdvdmFsJzpcbiAgICAgIHJldHVybiAnT1ZBTCc7XG4gICAgY2FzZSAna2lkbmV5JzpcbiAgICAgIHJldHVybiAnS0lETkVZJztcbiAgfVxufVxuXG5leHBvcnQgZnVuY3Rpb24gYm9uZFRpZXJMYWJlbCh0aWVyOiBCb25kVGllcik6IHN0cmluZyB7XG4gIHN3aXRjaCAodGllcikge1xuICAgIGNhc2UgMTpcbiAgICAgIHJldHVybiAnTE9XJztcbiAgICBjYXNlIDI6XG4gICAgICByZXR1cm4gJ01FRCc7XG4gICAgY2FzZSAzOlxuICAgICAgcmV0dXJuICdISUdIJztcbiAgfVxufVxuIiwgImltcG9ydCB0eXBlIHtcbiAgQXJtb3JPcmRlcixcbiAgQm9uZE1hcmssXG4gIEJvbmRUaWVyLFxuICBDb252ZXlvclBhY2tldCxcbiAgRmxvYXRpbmdUb2FzdCxcbiAgRm9sbGljbGVQaGFzZSxcbiAgR2F0ZU1vZGUsXG4gIEdlb21ldHJ5VHlwZSxcbiAgR2xvd1B1bHNlV2F2ZSxcbiAgTGF5b3V0TWV0cmljcyxcbiAgTWF0cml4UGFydGljbGUsXG59IGZyb20gJy4vdHlwZXMnO1xuXG5leHBvcnQgaW50ZXJmYWNlIFJlbmRlclNuYXBzaG90IHtcbiAgdGltZTogbnVtYmVyO1xuICBjb252ZXlvck9mZnNldDogbnVtYmVyO1xuICBnYXRlczogW0dhdGVNb2RlLCBHYXRlTW9kZSwgR2F0ZU1vZGVdO1xuICBnYXRlQW5pbTogW251bWJlciwgbnVtYmVyLCBudW1iZXJdOyAvLyAwID0gZmVlZCwgMSA9IHZlbnRcbiAgcGFja2V0czogQ29udmV5b3JQYWNrZXRbXTtcbiAgZ2VvbWV0cnk6IEdlb21ldHJ5VHlwZTtcbiAgZ2VvTW9ycGg6IHsgb3ZhbG5lc3M6IG51bWJlcjsga2lkbmV5bmVzczogbnVtYmVyIH07XG4gIGJvbmRUaWVyOiBCb25kVGllcjtcbiAgcGhhc2U6IEZvbGxpY2xlUGhhc2U7XG4gIHRyYW5zaXRpb25Qcm9ncmVzczogbnVtYmVyOyAvLyAwLi4xIGR1cmluZyB0cmFuc2l0aW9uXG4gIHByZXNzdXJlOiBudW1iZXI7IC8vIDAuLjEwMFxuICBibG93b3V0QWN0aXZlOiBib29sZWFuO1xuICBmYXRpZ3VlOiBudW1iZXI7IC8vIDAuLjEwMFxuICBrZXJhdGluUmF0aW86IG51bWJlcjsgLy8gMC4uMVxuICBzdWxmdXJDb3VudDogbnVtYmVyO1xuICBzdWxmdXJSZXF1aXJlZDogbnVtYmVyO1xuICBvcmRlcjogQXJtb3JPcmRlcjtcbiAgYm9uZHM6IEJvbmRNYXJrW107XG4gIGdsb3dQdWxzZXM6IEdsb3dQdWxzZVdhdmVbXTtcbiAgcGFydGljbGVzOiBNYXRyaXhQYXJ0aWNsZVtdO1xuICB0b2FzdHM6IEZsb2F0aW5nVG9hc3RbXTtcbiAgY2hhbWJlclB1bHNlOiBudW1iZXI7IC8vIDAuLjFcbiAgc2hha2VBbW91bnQ6IG51bWJlcjtcbiAgaG92ZXJlZEdhdGU6IG51bWJlcjsgLy8gLTEgb3IgMC4uMlxufVxuXG5jb25zdCBDT0xPUlMgPSB7XG4gIGJnOiAnIzExMTYxZCcsXG4gIGdyaWQ6ICdyZ2JhKDEzOCwgMTcyLCAyMDQsIDAuMDY1KScsXG4gIGdyaWRNYWpvcjogJ3JnYmEoMTM4LCAxNzIsIDIwNCwgMC4xMiknLFxuICB0cmFja0JnOiAncmdiYSgyMCwgMjgsIDM4LCAwLjkyKScsXG4gIHRyYWNrU3Ryb2tlOiAncmdiYSgxNDAsIDE3MiwgMjA0LCAwLjI1KScsXG4gIGluazogJyNlY2YyZjgnLFxuICBtdXRlZDogJyM4ZWE0YmMnLFxuICBrZXJhdGluOiAnIzM4ZDljMCcsXG4gIGtlcmF0aW5EYXJrOiAnIzFiN2E2ZCcsXG4gIHN1bGZ1cjogJyNmNWI4NDEnLFxuICBzdWxmdXJEYXJrOiAnIzllNmMxNCcsXG4gIGJvbmQ6ICcjYTc4YmZhJyxcbiAgZGFuZ2VyOiAnI2YyNWY1YycsXG4gIG9rOiAnIzRhZGU4MCcsXG59O1xuXG5leHBvcnQgZnVuY3Rpb24gY29tcHV0ZUxheW91dCh3aWR0aDogbnVtYmVyLCBoZWlnaHQ6IG51bWJlcik6IExheW91dE1ldHJpY3Mge1xuICBjb25zdCBpc0NvbXBhY3QgPSBoZWlnaHQgPCA0NjAgfHwgd2lkdGggPCA4NjA7XG4gIGNvbnN0IHRvcFNhZmUgPSBpc0NvbXBhY3QgPyA2MiA6IDgyO1xuICBjb25zdCBib3R0b21TYWZlID0gaXNDb21wYWN0ID8gNjYgOiA4NDtcbiAgY29uc3QgcGxheVRvcCA9IHRvcFNhZmU7XG4gIGNvbnN0IHBsYXlCb3R0b20gPSBNYXRoLm1heChwbGF5VG9wICsgMTYwLCBoZWlnaHQgLSBib3R0b21TYWZlKTtcbiAgY29uc3QgcGxheUhlaWdodCA9IHBsYXlCb3R0b20gLSBwbGF5VG9wO1xuICBjb25zdCBjZW50ZXJZID0gcGxheVRvcCArIHBsYXlIZWlnaHQgKiAwLjU7XG5cbiAgY29uc3QgY29udmV5b3JTdGFydFggPSBNYXRoLm1heCgxOCwgd2lkdGggKiAwLjAzKTtcbiAgY29uc3QgZ2F0ZVggPSB3aWR0aCAqIDAuMjk7XG4gIGNvbnN0IGNoYW1iZXJYID0gd2lkdGggKiAwLjQ4O1xuICBjb25zdCBjaGFtYmVyUiA9IE1hdGgubWF4KDQ4LCBNYXRoLm1pbihwbGF5SGVpZ2h0ICogMC4yNywgd2lkdGggKiAwLjA4OCwgOTIpKTtcblxuICBjb25zdCBsYW5lU3ByZWFkID0gTWF0aC5taW4ocGxheUhlaWdodCAqIDAuMjksIGNoYW1iZXJSICogMS4zNSk7XG4gIGNvbnN0IGxhbmVZczogW251bWJlciwgbnVtYmVyLCBudW1iZXJdID0gW1xuICAgIGNlbnRlclkgLSBsYW5lU3ByZWFkLFxuICAgIGNlbnRlclksXG4gICAgY2VudGVyWSArIGxhbmVTcHJlYWQsXG4gIF07XG5cbiAgY29uc3Qgc3RyYW5kU3RhcnRYID0gY2hhbWJlclggKyBjaGFtYmVyUiArIE1hdGgubWF4KDE0LCB3aWR0aCAqIDAuMDE1KTtcbiAgY29uc3Qgc3RyYW5kRW5kWCA9IE1hdGgubWF4KHN0cmFuZFN0YXJ0WCArIDEyMCwgd2lkdGggLSBNYXRoLm1heCgyNCwgd2lkdGggKiAwLjA0KSk7XG5cbiAgcmV0dXJuIHtcbiAgICB3aWR0aCxcbiAgICBoZWlnaHQsXG4gICAgdG9wU2FmZSxcbiAgICBib3R0b21TYWZlLFxuICAgIHBsYXlUb3AsXG4gICAgcGxheUJvdHRvbSxcbiAgICBwbGF5SGVpZ2h0LFxuICAgIGNvbnZleW9yU3RhcnRYLFxuICAgIGdhdGVYLFxuICAgIGNoYW1iZXJYLFxuICAgIGNoYW1iZXJZOiBjZW50ZXJZLFxuICAgIGNoYW1iZXJSLFxuICAgIHN0cmFuZFN0YXJ0WCxcbiAgICBzdHJhbmRFbmRYLFxuICAgIGxhbmVZcyxcbiAgICBnYXRlSGl0UmFkaXVzOiBNYXRoLm1heCgzMCwgTWF0aC5taW4oNDIsIGxhbmVTcHJlYWQgKiAwLjQ0KSksXG4gIH07XG59XG5cbmV4cG9ydCBjbGFzcyBXb3Jrc2hvcFJlbmRlcmVyIHtcbiAgcmVuZGVyKGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELCBsYXlvdXQ6IExheW91dE1ldHJpY3MsIHNuYXA6IFJlbmRlclNuYXBzaG90KTogdm9pZCB7XG4gICAgY29uc3QgeyB3aWR0aCwgaGVpZ2h0IH0gPSBsYXlvdXQ7XG5cbiAgICBjdHguc2F2ZSgpO1xuICAgIC8vIFN1YnRsZSBjYW1lcmEgbWljcm8tc2hha2Ugb24gYmxvd291dCBvciBoZWF2eSBib25kIGxvY2tcbiAgICBpZiAoc25hcC5zaGFrZUFtb3VudCA+IDAuMSkge1xuICAgICAgY29uc3Qgc3ggPSAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiBzbmFwLnNoYWtlQW1vdW50ICogMjtcbiAgICAgIGNvbnN0IHN5ID0gKE1hdGgucmFuZG9tKCkgLSAwLjUpICogc25hcC5zaGFrZUFtb3VudCAqIDI7XG4gICAgICBjdHgudHJhbnNsYXRlKHN4LCBzeSk7XG4gICAgfVxuXG4gICAgdGhpcy5kcmF3Qmx1ZXByaW50QmFja2dyb3VuZChjdHgsIGxheW91dCwgc25hcCk7XG4gICAgdGhpcy5kcmF3Q29udmV5b3JMYW5lcyhjdHgsIGxheW91dCwgc25hcCk7XG4gICAgdGhpcy5kcmF3UGFja2V0cyhjdHgsIGxheW91dCwgc25hcCk7XG4gICAgdGhpcy5kcmF3U29ydGVyR2F0ZXMoY3R4LCBsYXlvdXQsIHNuYXApO1xuICAgIHRoaXMuZHJhd1N0cmFuZExvb20oY3R4LCBsYXlvdXQsIHNuYXApO1xuICAgIHRoaXMuZHJhd0ZvbGxpY2xlQ2hhbWJlcihjdHgsIGxheW91dCwgc25hcCk7XG4gICAgdGhpcy5kcmF3UGFydGljbGVzKGN0eCwgc25hcC5wYXJ0aWNsZXMpO1xuICAgIHRoaXMuZHJhd1RvYXN0cyhjdHgsIHNuYXAudG9hc3RzKTtcblxuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdCbHVlcHJpbnRCYWNrZ3JvdW5kKFxuICAgIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELFxuICAgIGxheW91dDogTGF5b3V0TWV0cmljcyxcbiAgICBzbmFwOiBSZW5kZXJTbmFwc2hvdCxcbiAgKTogdm9pZCB7XG4gICAgY29uc3QgeyB3aWR0aCwgaGVpZ2h0LCBjaGFtYmVyWCwgY2hhbWJlclksIGNoYW1iZXJSIH0gPSBsYXlvdXQ7XG5cbiAgICAvLyBCYXNlIGRlZXAgY2hhcmNvYWwtc2xhdGVcbiAgICBjdHguZmlsbFN0eWxlID0gQ09MT1JTLmJnO1xuICAgIGN0eC5maWxsUmVjdCgwLCAwLCB3aWR0aCwgaGVpZ2h0KTtcblxuICAgIC8vIFN1YnRsZSByYWRpYWwgYW1iaWVudCBnbG93IGNlbnRlcmVkIG9uIEZvbGxpY2xlIENoYW1iZXJcbiAgICBjb25zdCBnbG93Q29sb3IgPSBzbmFwLmJsb3dvdXRBY3RpdmVcbiAgICAgID8gJ3JnYmEoMjQyLCA5NSwgOTIsIDAuMTYpJ1xuICAgICAgOiBzbmFwLnBoYXNlID09PSAncmVzdCdcbiAgICAgICAgPyAncmdiYSgxNjcsIDEzOSwgMjUwLCAwLjEzKSdcbiAgICAgICAgOiBzbmFwLnBoYXNlID09PSAndHJhbnNpdGlvbidcbiAgICAgICAgICA/ICdyZ2JhKDI0NSwgMTg0LCA2NSwgMC4xNCknXG4gICAgICAgICAgOiAncmdiYSg1NiwgMjE3LCAxOTIsIDAuMTEpJztcblxuICAgIGNvbnN0IHJhZEdyYWQgPSBjdHguY3JlYXRlUmFkaWFsR3JhZGllbnQoXG4gICAgICBjaGFtYmVyWCxcbiAgICAgIGNoYW1iZXJZLFxuICAgICAgY2hhbWJlclIgKiAwLjIsXG4gICAgICBjaGFtYmVyWCxcbiAgICAgIGNoYW1iZXJZLFxuICAgICAgTWF0aC5tYXgod2lkdGgsIGhlaWdodCkgKiAwLjU1LFxuICAgICk7XG4gICAgcmFkR3JhZC5hZGRDb2xvclN0b3AoMCwgZ2xvd0NvbG9yKTtcbiAgICByYWRHcmFkLmFkZENvbG9yU3RvcCgxLCAncmdiYSgxNywgMjIsIDI5LCAwKScpO1xuICAgIGN0eC5maWxsU3R5bGUgPSByYWRHcmFkO1xuICAgIGN0eC5maWxsUmVjdCgwLCAwLCB3aWR0aCwgaGVpZ2h0KTtcblxuICAgIC8vIENyaXNwIG1pbmltYWxpc3QgZHJhZnRpbmcgZ3JpZFxuICAgIGNvbnN0IHN0ZXAgPSAzMjtcbiAgICBjdHgubGluZVdpZHRoID0gMTtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgZm9yIChsZXQgeCA9IDA7IHggPD0gd2lkdGg7IHggKz0gc3RlcCkge1xuICAgICAgY3R4Lm1vdmVUbyh4ICsgMC41LCAwKTtcbiAgICAgIGN0eC5saW5lVG8oeCArIDAuNSwgaGVpZ2h0KTtcbiAgICB9XG4gICAgZm9yIChsZXQgeSA9IDA7IHkgPD0gaGVpZ2h0OyB5ICs9IHN0ZXApIHtcbiAgICAgIGN0eC5tb3ZlVG8oMCwgeSArIDAuNSk7XG4gICAgICBjdHgubGluZVRvKHdpZHRoLCB5ICsgMC41KTtcbiAgICB9XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gQ09MT1JTLmdyaWQ7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgLy8gTWFqb3IgY3Jvc3NoYWlycyBldmVyeSA0IGdyaWQgdW5pdHNcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgZm9yIChsZXQgeCA9IDA7IHggPD0gd2lkdGg7IHggKz0gc3RlcCAqIDQpIHtcbiAgICAgIGN0eC5tb3ZlVG8oeCArIDAuNSwgMCk7XG4gICAgICBjdHgubGluZVRvKHggKyAwLjUsIGhlaWdodCk7XG4gICAgfVxuICAgIGZvciAobGV0IHkgPSAwOyB5IDw9IGhlaWdodDsgeSArPSBzdGVwICogNCkge1xuICAgICAgY3R4Lm1vdmVUbygwLCB5ICsgMC41KTtcbiAgICAgIGN0eC5saW5lVG8od2lkdGgsIHkgKyAwLjUpO1xuICAgIH1cbiAgICBjdHguc3Ryb2tlU3R5bGUgPSBDT0xPUlMuZ3JpZE1ham9yO1xuICAgIGN0eC5zdHJva2UoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd0NvbnZleW9yTGFuZXMoXG4gICAgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsXG4gICAgbGF5b3V0OiBMYXlvdXRNZXRyaWNzLFxuICAgIHNuYXA6IFJlbmRlclNuYXBzaG90LFxuICApOiB2b2lkIHtcbiAgICBjb25zdCBsYW5lTmFtZXMgPSBbJ1x1MDNCMS1LRVJBVElOJywgJ1NVTEZVUiBTLVMnLCAnTUlYRUQgRkVFRCddO1xuICAgIGNvbnN0IGxhbmVBY2NlbnRzID0gW0NPTE9SUy5rZXJhdGluLCBDT0xPUlMuc3VsZnVyLCAnIzdhYTJmNyddO1xuICAgIGNvbnN0IGJlbHRIYWxmSCA9IE1hdGgubWF4KDE0LCBNYXRoLm1pbigyMCwgbGF5b3V0LnBsYXlIZWlnaHQgKiAwLjA0NSkpO1xuXG4gICAgZm9yIChsZXQgbGFuZSA9IDA7IGxhbmUgPCAzOyBsYW5lKyspIHtcbiAgICAgIGNvbnN0IHkgPSBsYXlvdXQubGFuZVlzW2xhbmVdO1xuICAgICAgY29uc3QgaXNGZWVkID0gc25hcC5nYXRlc1tsYW5lXSA9PT0gJ2ZlZWQnO1xuXG4gICAgICAvLyBGZWVkIGNvbmR1aXQgZnJvbSBnYXRlIHRvIGNoYW1iZXJcbiAgICAgIGN0eC5zYXZlKCk7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHgubW92ZVRvKGxheW91dC5nYXRlWCwgeSk7XG4gICAgICBjb25zdCBtaWRYID0gKGxheW91dC5nYXRlWCArIGxheW91dC5jaGFtYmVyWCkgKiAwLjU0O1xuICAgICAgY3R4LmJlemllckN1cnZlVG8oXG4gICAgICAgIG1pZFgsXG4gICAgICAgIHksXG4gICAgICAgIG1pZFgsXG4gICAgICAgIGxheW91dC5jaGFtYmVyWSArIChsYW5lIC0gMSkgKiAobGF5b3V0LmNoYW1iZXJSICogMC40MiksXG4gICAgICAgIGxheW91dC5jaGFtYmVyWCAtIGxheW91dC5jaGFtYmVyUiAqIDAuODUsXG4gICAgICAgIGxheW91dC5jaGFtYmVyWSArIChsYW5lIC0gMSkgKiAobGF5b3V0LmNoYW1iZXJSICogMC40MiksXG4gICAgICApO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IGJlbHRIYWxmSCAqIDEuMTtcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDIwLCAyOCwgMzgsIDAuODUpJztcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgIGN0eC5saW5lV2lkdGggPSAyO1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gaXNGZWVkXG4gICAgICAgID8gc25hcC5ibG93b3V0QWN0aXZlXG4gICAgICAgICAgPyAncmdiYSgyNDIsIDk1LCA5MiwgMC41NSknXG4gICAgICAgICAgOiAncmdiYSg1NiwgMjE3LCAxOTIsIDAuNCknXG4gICAgICAgIDogJ3JnYmEoMTQwLCAxNzIsIDIwNCwgMC4xNCknO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgICAgY3R4LnJlc3RvcmUoKTtcblxuICAgICAgLy8gRXhoYXVzdCB2ZW50IGNodXRlIGJlbG93L2Fib3ZlIGdhdGVcbiAgICAgIGNvbnN0IHZlbnREaXIgPSBsYW5lID09PSAwID8gLTEgOiAxO1xuICAgICAgY29uc3QgdmVudEVuZFkgPSB5ICsgdmVudERpciAqIE1hdGgubWluKDU0LCBsYXlvdXQucGxheUhlaWdodCAqIDAuMTMpO1xuICAgICAgY3R4LnNhdmUoKTtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5tb3ZlVG8obGF5b3V0LmdhdGVYLCB5KTtcbiAgICAgIGN0eC5saW5lVG8obGF5b3V0LmdhdGVYICsgMjYsIHZlbnRFbmRZKTtcbiAgICAgIGN0eC5saW5lV2lkdGggPSAxMDtcbiAgICAgIGN0eC5saW5lQ2FwID0gJ3JvdW5kJztcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9ICFpc0ZlZWQgPyAncmdiYSgyNDUsIDE4NCwgNjUsIDAuMjYpJyA6ICdyZ2JhKDE0MCwgMTcyLCAyMDQsIDAuMDkpJztcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgIGN0eC5saW5lV2lkdGggPSAxLjU7XG4gICAgICBjdHguc2V0TGluZURhc2goWzQsIDRdKTtcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9ICFpc0ZlZWQgPyBDT0xPUlMuc3VsZnVyIDogJ3JnYmEoMTQwLCAxNzIsIDIwNCwgMC4yNSknO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgICAgY3R4LnJlc3RvcmUoKTtcblxuICAgICAgLy8gTWFpbiBjb252ZXlvciBiZWx0IGhvdXNpbmdcbiAgICAgIGNvbnN0IGJlbHRYID0gbGF5b3V0LmNvbnZleW9yU3RhcnRYO1xuICAgICAgY29uc3QgYmVsdFcgPSBsYXlvdXQuZ2F0ZVggLSBiZWx0WDtcbiAgICAgIGN0eC5zYXZlKCk7XG4gICAgICBjdHguZmlsbFN0eWxlID0gQ09MT1JTLnRyYWNrQmc7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSBDT0xPUlMudHJhY2tTdHJva2U7XG4gICAgICBjdHgubGluZVdpZHRoID0gMS41O1xuICAgICAgdGhpcy5yb3VuZFJlY3QoY3R4LCBiZWx0WCwgeSAtIGJlbHRIYWxmSCwgYmVsdFcsIGJlbHRIYWxmSCAqIDIsIDcpO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICAgIGN0eC5zdHJva2UoKTtcblxuICAgICAgLy8gTW92aW5nIGdlb21ldHJpYyBjaGV2cm9ucyBpbnNpZGUgYmVsdFxuICAgICAgY3R4LnNhdmUoKTtcbiAgICAgIHRoaXMucm91bmRSZWN0KGN0eCwgYmVsdFggKyAyLCB5IC0gYmVsdEhhbGZIICsgMiwgYmVsdFcgLSA0LCBiZWx0SGFsZkggKiAyIC0gNCwgNSk7XG4gICAgICBjdHguY2xpcCgpO1xuICAgICAgY29uc3Qgc3BhY2luZyA9IDI2O1xuICAgICAgY29uc3Qgb2Zmc2V0ID0gKHNuYXAuY29udmV5b3JPZmZzZXQgKiA1OCkgJSBzcGFjaW5nO1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gaXNGZWVkID8gJ3JnYmEoMTQ4LCAxNzQsIDIwMCwgMC4yKScgOiAncmdiYSgyNDUsIDE4NCwgNjUsIDAuMTYpJztcbiAgICAgIGN0eC5saW5lV2lkdGggPSAxLjU7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBmb3IgKGxldCBjeCA9IGJlbHRYIC0gc3BhY2luZyArIG9mZnNldDsgY3ggPCBsYXlvdXQuZ2F0ZVggKyBzcGFjaW5nOyBjeCArPSBzcGFjaW5nKSB7XG4gICAgICAgIGN0eC5tb3ZlVG8oY3ggLSA1LCB5IC0gYmVsdEhhbGZIICogMC41Mik7XG4gICAgICAgIGN0eC5saW5lVG8oY3ggKyAzLCB5KTtcbiAgICAgICAgY3R4LmxpbmVUbyhjeCAtIDUsIHkgKyBiZWx0SGFsZkggKiAwLjUyKTtcbiAgICAgIH1cbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgIGN0eC5yZXN0b3JlKCk7XG5cbiAgICAgIC8vIExhbmUgbGFiZWwgcGlsbCBhYm92ZSBiZWx0XG4gICAgICBjdHguZm9udCA9ICc0MDAgMTBweCBcIlNwYWNlIE1vbm9cIiwgbW9ub3NwYWNlJztcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBsYW5lQWNjZW50c1tsYW5lXTtcbiAgICAgIGN0eC50ZXh0QWxpZ24gPSAnbGVmdCc7XG4gICAgICBjdHgudGV4dEJhc2VsaW5lID0gJ2JvdHRvbSc7XG4gICAgICBjdHguZmlsbFRleHQobGFuZU5hbWVzW2xhbmVdLCBiZWx0WCArIDQsIHkgLSBiZWx0SGFsZkggLSA0KTtcbiAgICAgIGN0eC5yZXN0b3JlKCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBkcmF3UGFja2V0cyhcbiAgICBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCxcbiAgICBsYXlvdXQ6IExheW91dE1ldHJpY3MsXG4gICAgc25hcDogUmVuZGVyU25hcHNob3QsXG4gICk6IHZvaWQge1xuICAgIGNvbnN0IHIgPSBNYXRoLm1heCg5LCBNYXRoLm1pbigxMywgbGF5b3V0LnBsYXlIZWlnaHQgKiAwLjAzMikpO1xuXG4gICAgZm9yIChjb25zdCBwIG9mIHNuYXAucGFja2V0cykge1xuICAgICAgaWYgKCFwLmFsaXZlKSBjb250aW51ZTtcbiAgICAgIGNvbnN0IGxhbmVZID0gbGF5b3V0LmxhbmVZc1twLmxhbmVdO1xuICAgICAgbGV0IHg6IG51bWJlcjtcbiAgICAgIGxldCB5OiBudW1iZXI7XG4gICAgICBsZXQgYWxwaGEgPSAxO1xuXG4gICAgICBpZiAocC5wcm9ncmVzcyA8PSAxKSB7XG4gICAgICAgIHggPSBsYXlvdXQuY29udmV5b3JTdGFydFggKyAobGF5b3V0LmdhdGVYIC0gbGF5b3V0LmNvbnZleW9yU3RhcnRYKSAqIHAucHJvZ3Jlc3M7XG4gICAgICAgIHkgPSBsYW5lWTtcbiAgICAgIH0gZWxzZSBpZiAocC5yb3V0ZWQgPT09ICdmZWVkJykge1xuICAgICAgICBjb25zdCB0ID0gTWF0aC5taW4oMSwgKHAucHJvZ3Jlc3MgLSAxKSAvIDAuNTUpO1xuICAgICAgICBjb25zdCBzdGFydFggPSBsYXlvdXQuZ2F0ZVg7XG4gICAgICAgIGNvbnN0IGVuZFggPSBsYXlvdXQuY2hhbWJlclggLSBsYXlvdXQuY2hhbWJlclIgKiAwLjY1O1xuICAgICAgICBjb25zdCBlbmRZID0gbGF5b3V0LmNoYW1iZXJZICsgKHAubGFuZSAtIDEpICogKGxheW91dC5jaGFtYmVyUiAqIDAuMzUpO1xuICAgICAgICB4ID0gc3RhcnRYICsgKGVuZFggLSBzdGFydFgpICogdDtcbiAgICAgICAgeSA9IGxhbmVZICsgKGVuZFkgLSBsYW5lWSkgKiAodCAqIHQgKiAoMyAtIDIgKiB0KSk7XG4gICAgICAgIGFscGhhID0gMSAtIE1hdGgubWF4KDAsICh0IC0gMC43NSkgLyAwLjI1KTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGNvbnN0IHQgPSBNYXRoLm1pbigxLCAocC5wcm9ncmVzcyAtIDEpIC8gMC4zOCk7XG4gICAgICAgIGNvbnN0IHZlbnREaXIgPSBwLmxhbmUgPT09IDAgPyAtMSA6IDE7XG4gICAgICAgIHggPSBsYXlvdXQuZ2F0ZVggKyAyNiAqIHQ7XG4gICAgICAgIHkgPSBsYW5lWSArIHZlbnREaXIgKiA1MiAqIHQ7XG4gICAgICAgIGFscGhhID0gMSAtIHQ7XG4gICAgICB9XG5cbiAgICAgIGN0eC5zYXZlKCk7XG4gICAgICBjdHguZ2xvYmFsQWxwaGEgPSBNYXRoLm1heCgwLCBhbHBoYSk7XG4gICAgICBjdHgudHJhbnNsYXRlKHgsIHkpO1xuICAgICAgY3R4LnJvdGF0ZShwLnJvdGF0aW9uKTtcblxuICAgICAgaWYgKHAua2luZCA9PT0gJ2tlcmF0aW4nKSB7XG4gICAgICAgIC8vIFRlYWwgXHUwM0IxLUtlcmF0aW4gSGV4YWdvbiB3aXRoIGlubmVyIGhlbGl4IGJhclxuICAgICAgICB0aGlzLmRyYXdQb2x5Z29uKGN0eCwgNiwgcik7XG4gICAgICAgIGN0eC5maWxsU3R5bGUgPSBDT0xPUlMua2VyYXRpbkRhcms7XG4gICAgICAgIGN0eC5maWxsKCk7XG4gICAgICAgIGN0eC5saW5lV2lkdGggPSAyO1xuICAgICAgICBjdHguc3Ryb2tlU3R5bGUgPSBDT0xPUlMua2VyYXRpbjtcbiAgICAgICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgICAgY3R4Lm1vdmVUbygtciAqIDAuNDUsIC1yICogMC4yNSk7XG4gICAgICAgIGN0eC5saW5lVG8ociAqIDAuNDUsIHIgKiAwLjI1KTtcbiAgICAgICAgY3R4Lm1vdmVUbygtciAqIDAuNDUsIHIgKiAwLjI1KTtcbiAgICAgICAgY3R4LmxpbmVUbyhyICogMC40NSwgLXIgKiAwLjI1KTtcbiAgICAgICAgY3R4LnN0cm9rZVN0eWxlID0gJyNkNGZmZjgnO1xuICAgICAgICBjdHgubGluZVdpZHRoID0gMS42O1xuICAgICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICB9IGVsc2UgaWYgKHAua2luZCA9PT0gJ3N1bGZ1cicpIHtcbiAgICAgICAgLy8gV2FybSBhbWJlci1nb2xkIFMtUyBEaWFtb25kXG4gICAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgICAgY3R4Lm1vdmVUbygwLCAtciAqIDEuMDgpO1xuICAgICAgICBjdHgubGluZVRvKHIgKiAxLjA4LCAwKTtcbiAgICAgICAgY3R4LmxpbmVUbygwLCByICogMS4wOCk7XG4gICAgICAgIGN0eC5saW5lVG8oLXIgKiAxLjA4LCAwKTtcbiAgICAgICAgY3R4LmNsb3NlUGF0aCgpO1xuICAgICAgICBjdHguZmlsbFN0eWxlID0gQ09MT1JTLnN1bGZ1ckRhcms7XG4gICAgICAgIGN0eC5maWxsKCk7XG4gICAgICAgIGN0eC5saW5lV2lkdGggPSAyO1xuICAgICAgICBjdHguc3Ryb2tlU3R5bGUgPSBDT0xPUlMuc3VsZnVyO1xuICAgICAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAgICAgY3R4LnJvdGF0ZSgtcC5yb3RhdGlvbik7XG4gICAgICAgIGN0eC5mb250ID0gJzcwMCAxMHB4IFwiU3BhY2UgTW9ub1wiLCBtb25vc3BhY2UnO1xuICAgICAgICBjdHguZmlsbFN0eWxlID0gJyNmZmY1ZDYnO1xuICAgICAgICBjdHgudGV4dEFsaWduID0gJ2NlbnRlcic7XG4gICAgICAgIGN0eC50ZXh0QmFzZWxpbmUgPSAnbWlkZGxlJztcbiAgICAgICAgY3R4LmZpbGxUZXh0KCdTJywgMCwgMC41KTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIC8vIEV4Y2VzcyAvIENsb2cgQ2x1bXAgXHUyMDE0IHNwaWt5IGNvcmFsIHdhcm5pbmcgcG9seWdvblxuICAgICAgICB0aGlzLmRyYXdTdGFyKGN0eCwgOCwgciAqIDEuMTIsIHIgKiAwLjY4KTtcbiAgICAgICAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDI0MiwgOTUsIDkyLCAwLjM1KSc7XG4gICAgICAgIGN0eC5maWxsKCk7XG4gICAgICAgIGN0eC5saW5lV2lkdGggPSAyO1xuICAgICAgICBjdHguc3Ryb2tlU3R5bGUgPSBDT0xPUlMuZGFuZ2VyO1xuICAgICAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAgICAgY3R4LnJvdGF0ZSgtcC5yb3RhdGlvbik7XG4gICAgICAgIGN0eC5mb250ID0gJzcwMCAxMXB4IFwiQ2hha3JhIFBldGNoXCIsIHNhbnMtc2VyaWYnO1xuICAgICAgICBjdHguZmlsbFN0eWxlID0gJyNmZmZmZmYnO1xuICAgICAgICBjdHgudGV4dEFsaWduID0gJ2NlbnRlcic7XG4gICAgICAgIGN0eC50ZXh0QmFzZWxpbmUgPSAnbWlkZGxlJztcbiAgICAgICAgY3R4LmZpbGxUZXh0KCchJywgMCwgMC41KTtcbiAgICAgIH1cblxuICAgICAgY3R4LnJlc3RvcmUoKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGRyYXdTb3J0ZXJHYXRlcyhcbiAgICBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCxcbiAgICBsYXlvdXQ6IExheW91dE1ldHJpY3MsXG4gICAgc25hcDogUmVuZGVyU25hcHNob3QsXG4gICk6IHZvaWQge1xuICAgIGNvbnN0IHIgPSBNYXRoLm1heCgxOSwgTWF0aC5taW4oMjQsIGxheW91dC5nYXRlSGl0UmFkaXVzICogMC42NSkpO1xuXG4gICAgZm9yIChsZXQgbGFuZSA9IDA7IGxhbmUgPCAzOyBsYW5lKyspIHtcbiAgICAgIGNvbnN0IGd4ID0gbGF5b3V0LmdhdGVYO1xuICAgICAgY29uc3QgZ3kgPSBsYXlvdXQubGFuZVlzW2xhbmVdO1xuICAgICAgY29uc3QgaXNGZWVkID0gc25hcC5nYXRlc1tsYW5lXSA9PT0gJ2ZlZWQnO1xuICAgICAgY29uc3QgYW5pbSA9IHNuYXAuZ2F0ZUFuaW1bbGFuZV07IC8vIDAgPSBmZWVkLCAxID0gdmVudFxuICAgICAgY29uc3QgaXNIb3ZlcmVkID0gc25hcC5ob3ZlcmVkR2F0ZSA9PT0gbGFuZTtcblxuICAgICAgY3R4LnNhdmUoKTtcbiAgICAgIGN0eC50cmFuc2xhdGUoZ3gsIGd5KTtcblxuICAgICAgLy8gT3V0ZXIgaW50ZXJhY3RpdmUgcmluZ1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYygwLCAwLCByICsgKGlzSG92ZXJlZCA/IDMgOiAwKSwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9IGlzRmVlZCA/ICdyZ2JhKDE4LCAzNiwgNDAsIDAuOTYpJyA6ICdyZ2JhKDQyLCAzMiwgMTgsIDAuOTYpJztcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgICBjdHgubGluZVdpZHRoID0gaXNIb3ZlcmVkID8gMi41IDogMjtcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9IGlzRmVlZCA/IENPTE9SUy5rZXJhdGluIDogQ09MT1JTLnN1bGZ1cjtcbiAgICAgIGN0eC5zdHJva2UoKTtcblxuICAgICAgLy8gTWVjaGFuaWNhbCByb3RhdGluZyBkZWZsZWN0b3IgYmxhZGVcbiAgICAgIGNvbnN0IHZlbnRTaWduID0gbGFuZSA9PT0gMCA/IC0xIDogMTtcbiAgICAgIGNvbnN0IGJsYWRlQW5nbGUgPSBhbmltICogdmVudFNpZ24gKiAoTWF0aC5QSSAqIDAuMzQpO1xuICAgICAgY3R4LnNhdmUoKTtcbiAgICAgIGN0eC5yb3RhdGUoYmxhZGVBbmdsZSk7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHgubW92ZVRvKC1yICogMC41MiwgMCk7XG4gICAgICBjdHgubGluZVRvKHIgKiAwLjQ4LCAwKTtcbiAgICAgIGN0eC5saW5lVG8ociAqIDAuMTYsIC1yICogMC4zMik7XG4gICAgICBjdHgubW92ZVRvKHIgKiAwLjQ4LCAwKTtcbiAgICAgIGN0eC5saW5lVG8ociAqIDAuMTYsIHIgKiAwLjMyKTtcbiAgICAgIGN0eC5saW5lV2lkdGggPSAyLjY7XG4gICAgICBjdHgubGluZUNhcCA9ICdyb3VuZCc7XG4gICAgICBjdHgubGluZUpvaW4gPSAncm91bmQnO1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gaXNGZWVkID8gQ09MT1JTLmtlcmF0aW4gOiBDT0xPUlMuc3VsZnVyO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgICAgY3R4LnJlc3RvcmUoKTtcblxuICAgICAgLy8gS2V5YmluZCBiYWRnZSAoMSwgMiwgMykgb24gdG9wLWxlZnQgY29ybmVyIG9mIGdhdGVcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMoLXIgKiAwLjg4LCAtciAqIDAuNzgsIDksIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSAnIzE4MjIzMCc7XG4gICAgICBjdHguZmlsbCgpO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDEuMjtcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDIzNiwgMjQyLCAyNDgsIDAuNCknO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgICAgY3R4LmZvbnQgPSAnNzAwIDEwcHggXCJTcGFjZSBNb25vXCIsIG1vbm9zcGFjZSc7XG4gICAgICBjdHguZmlsbFN0eWxlID0gQ09MT1JTLmluaztcbiAgICAgIGN0eC50ZXh0QWxpZ24gPSAnY2VudGVyJztcbiAgICAgIGN0eC50ZXh0QmFzZWxpbmUgPSAnbWlkZGxlJztcbiAgICAgIGN0eC5maWxsVGV4dChTdHJpbmcobGFuZSArIDEpLCAtciAqIDAuODgsIC1yICogMC43NSk7XG5cbiAgICAgIC8vIFN0YXR1cyBtaWNyby10YWcgYmVsb3cgZ2F0ZVxuICAgICAgY3R4LmZvbnQgPSAnNzAwIDlweCBcIlNwYWNlIE1vbm9cIiwgbW9ub3NwYWNlJztcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBpc0ZlZWQgPyBDT0xPUlMua2VyYXRpbiA6IENPTE9SUy5zdWxmdXI7XG4gICAgICBjdHgudGV4dEFsaWduID0gJ2NlbnRlcic7XG4gICAgICBjdHgudGV4dEJhc2VsaW5lID0gJ3RvcCc7XG4gICAgICBjdHguZmlsbFRleHQoaXNGZWVkID8gJ0ZFRUQnIDogJ1ZFTlQnLCAwLCByICsgNCk7XG5cbiAgICAgIGN0eC5yZXN0b3JlKCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBkcmF3Rm9sbGljbGVDaGFtYmVyKFxuICAgIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELFxuICAgIGxheW91dDogTGF5b3V0TWV0cmljcyxcbiAgICBzbmFwOiBSZW5kZXJTbmFwc2hvdCxcbiAgKTogdm9pZCB7XG4gICAgY29uc3QgeyBjaGFtYmVyWDogY3gsIGNoYW1iZXJZOiBjeSwgY2hhbWJlclI6IHIgfSA9IGxheW91dDtcblxuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LnRyYW5zbGF0ZShjeCwgY3kpO1xuXG4gICAgLy8gU3VidGxlIGV4cGFuc2lvbiBwdWxzZSBvbiBib25kIGxvY2tcbiAgICBjb25zdCBwdWxzZVNjYWxlID0gMSArIHNuYXAuY2hhbWJlclB1bHNlICogMC4wNTtcbiAgICBjdHguc2NhbGUocHVsc2VTY2FsZSwgcHVsc2VTY2FsZSk7XG5cbiAgICAvLyBPdXRlciB3b3Jrc2hvcCBob3VzaW5nIHBsYXRlXG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5hcmMoMCwgMCwgciArIDE0LCAwLCBNYXRoLlBJICogMik7XG4gICAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDE1LCAyMiwgMzAsIDAuOTUpJztcbiAgICBjdHguZmlsbCgpO1xuICAgIGN0eC5saW5lV2lkdGggPSAxLjU7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMTQ4LCAxNzQsIDIwMCwgMC4yNCknO1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIC8vIExlZnQgb3V0ZXIgYXJjOiBQUkVTU1VSRSBHQVVHRSAoZnJvbSAxMzBcdTAwQjAgdG8gMjMwXHUwMEIwKVxuICAgIGNvbnN0IHBTdGFydCA9ICgxMzIgKiBNYXRoLlBJKSAvIDE4MDtcbiAgICBjb25zdCBwRW5kID0gKDIyOCAqIE1hdGguUEkpIC8gMTgwO1xuICAgIGNvbnN0IHBGcmFjID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oMSwgc25hcC5wcmVzc3VyZSAvIDEwMCkpO1xuICAgIHRoaXMuZHJhd0FyY0dhdWdlKFxuICAgICAgY3R4LFxuICAgICAgciArIDIyLFxuICAgICAgcFN0YXJ0LFxuICAgICAgcEVuZCxcbiAgICAgIHBGcmFjLFxuICAgICAgc25hcC5ibG93b3V0QWN0aXZlIHx8IHNuYXAucHJlc3N1cmUgPiA3NSA/IENPTE9SUy5kYW5nZXIgOiBDT0xPUlMuc3VsZnVyLFxuICAgICAgNSxcbiAgICApO1xuXG4gICAgLy8gUmlnaHQgb3V0ZXIgYXJjOiBGQVRJR1VFIEdBVUdFIChmcm9tIC00OFx1MDBCMCB0byArNDhcdTAwQjApXG4gICAgY29uc3QgZlN0YXJ0ID0gKC00OCAqIE1hdGguUEkpIC8gMTgwO1xuICAgIGNvbnN0IGZFbmQgPSAoNDggKiBNYXRoLlBJKSAvIDE4MDtcbiAgICBjb25zdCBmRnJhYyA9IE1hdGgubWF4KDAsIE1hdGgubWluKDEsIHNuYXAuZmF0aWd1ZSAvIDEwMCkpO1xuICAgIHRoaXMuZHJhd0FyY0dhdWdlKFxuICAgICAgY3R4LFxuICAgICAgciArIDIyLFxuICAgICAgZkVuZCxcbiAgICAgIGZTdGFydCxcbiAgICAgIGZGcmFjLFxuICAgICAgc25hcC5mYXRpZ3VlID4gNzggPyBDT0xPUlMuZGFuZ2VyIDogc25hcC5waGFzZSA9PT0gJ3Jlc3QnID8gQ09MT1JTLmJvbmQgOiAnIzdhYTJmNycsXG4gICAgICA1LFxuICAgICAgdHJ1ZSxcbiAgICApO1xuXG4gICAgLy8gUGhhc2UgcmluZ1xuICAgIGNvbnN0IHBoYXNlQ29sb3IgPVxuICAgICAgc25hcC5waGFzZSA9PT0gJ2dyb3d0aCdcbiAgICAgICAgPyBDT0xPUlMua2VyYXRpblxuICAgICAgICA6IHNuYXAucGhhc2UgPT09ICd0cmFuc2l0aW9uJ1xuICAgICAgICAgID8gQ09MT1JTLnN1bGZ1clxuICAgICAgICAgIDogQ09MT1JTLmJvbmQ7XG5cbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4LmFyYygwLCAwLCByLCAwLCBNYXRoLlBJICogMik7XG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjMTMxYzI2JztcbiAgICBjdHguZmlsbCgpO1xuICAgIGN0eC5saW5lV2lkdGggPSAzO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9IHNuYXAuYmxvd291dEFjdGl2ZSA/IENPTE9SUy5kYW5nZXIgOiBwaGFzZUNvbG9yO1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIC8vIFJvdGF0aW5nIHNjaGVtYXRpYyB0aWNrIHJpbmdcbiAgICBjdHguc2F2ZSgpO1xuICAgIGNvbnN0IHJvdFNwZWVkID0gc25hcC5waGFzZSA9PT0gJ2dyb3d0aCcgPyAwLjU1IDogc25hcC5waGFzZSA9PT0gJ3RyYW5zaXRpb24nID8gMS44IDogMC4xNTtcbiAgICBjdHgucm90YXRlKHNuYXAudGltZSAqIHJvdFNwZWVkKTtcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSBzbmFwLmJsb3dvdXRBY3RpdmVcbiAgICAgID8gJ3JnYmEoMjQyLCA5NSwgOTIsIDAuNDUpJ1xuICAgICAgOiAncmdiYSgyMzYsIDI0MiwgMjQ4LCAwLjIyKSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDEuNTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDEyOyBpKyspIHtcbiAgICAgIGNvbnN0IGEgPSAoaSAqIE1hdGguUEkpIC8gNjtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5tb3ZlVG8oTWF0aC5jb3MoYSkgKiAociAtIDkpLCBNYXRoLnNpbihhKSAqIChyIC0gOSkpO1xuICAgICAgY3R4LmxpbmVUbyhNYXRoLmNvcyhhKSAqIChyIC0gMyksIE1hdGguc2luKGEpICogKHIgLSAzKSk7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgfVxuICAgIGN0eC5yZXN0b3JlKCk7XG5cbiAgICAvLyBJbm5lciBDcm9zcy1TZWN0aW9uIEFwZXJ0dXJlIERpZSAobW9ycGhpbmcgQ2lyY2xlIC0+IE92YWwgLT4gS2lkbmV5KVxuICAgIHRoaXMuZHJhd0Nyb3NzU2VjdGlvbkRpZShjdHgsIHIgKiAwLjU2LCBzbmFwKTtcblxuICAgIC8vIEJsb3dvdXQgY2xvZyBiYXJyaWVyIHZpc3VhbFxuICAgIGlmIChzbmFwLmJsb3dvdXRBY3RpdmUpIHtcbiAgICAgIGNvbnN0IGZsYXNoID0gMC41NSArIDAuNDUgKiBNYXRoLnNpbihzbmFwLnRpbWUgKiAxMik7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKDAsIDAsIHIgKyA0LCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguZmlsbFN0eWxlID0gYHJnYmEoMjQyLCA5NSwgOTIsICR7MC4yMiArIGZsYXNoICogMC4xNn0pYDtcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgICBjdHgubGluZVdpZHRoID0gMztcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9IENPTE9SUy5kYW5nZXI7XG4gICAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAgIGN0eC5mb250ID0gJzcwMCAxM3B4IFwiQ2hha3JhIFBldGNoXCIsIHNhbnMtc2VyaWYnO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9ICcjZmZmZmZmJztcbiAgICAgIGN0eC50ZXh0QWxpZ24gPSAnY2VudGVyJztcbiAgICAgIGN0eC50ZXh0QmFzZWxpbmUgPSAnbWlkZGxlJztcbiAgICAgIGN0eC5maWxsVGV4dCgnUFJFU1NVUkUgQkxPV09VVCcsIDAsIC03KTtcbiAgICAgIGN0eC5mb250ID0gJzQwMCAxMHB4IFwiU3BhY2UgTW9ub1wiLCBtb25vc3BhY2UnO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9ICcjZmZkMWQwJztcbiAgICAgIGN0eC5maWxsVGV4dCgnUFJFU1MgU1BBQ0UgLyBGTFVTSCcsIDAsIDEwKTtcbiAgICB9XG5cbiAgICAvLyBQaGFzZSBsYWJlbCBhYm92ZSBjaGFtYmVyXG4gICAgY29uc3QgcGhhc2VUZXh0ID1cbiAgICAgIHNuYXAucGhhc2UgPT09ICdncm93dGgnXG4gICAgICAgID8gJ1BIQVNFOiBHUk9XVEgnXG4gICAgICAgIDogc25hcC5waGFzZSA9PT0gJ3RyYW5zaXRpb24nXG4gICAgICAgICAgPyAnUEhBU0U6IFRSQU5TSVRJT04nXG4gICAgICAgICAgOiAnUEhBU0U6IFJFU1QnO1xuICAgIGN0eC5mb250ID0gJzcwMCAxMXB4IFwiU3BhY2UgTW9ub1wiLCBtb25vc3BhY2UnO1xuICAgIGN0eC5maWxsU3R5bGUgPSBwaGFzZUNvbG9yO1xuICAgIGN0eC50ZXh0QWxpZ24gPSAnY2VudGVyJztcbiAgICBjdHgudGV4dEJhc2VsaW5lID0gJ2JvdHRvbSc7XG4gICAgY3R4LmZpbGxUZXh0KHBoYXNlVGV4dCwgMCwgLXIgLSAyMik7XG5cbiAgICAvLyBQcmVzc3VyZSAmIEZhdGlndWUgY29tcGFjdCB0ZWxlbWV0cnkgYmVsb3cgY2hhbWJlclxuICAgIGN0eC5mb250ID0gJzQwMCAxMHB4IFwiU3BhY2UgTW9ub1wiLCBtb25vc3BhY2UnO1xuICAgIGN0eC50ZXh0QmFzZWxpbmUgPSAndG9wJztcbiAgICBjdHguZmlsbFN0eWxlID0gc25hcC5wcmVzc3VyZSA+IDc1ID8gQ09MT1JTLmRhbmdlciA6IENPTE9SUy5tdXRlZDtcbiAgICBjdHgudGV4dEFsaWduID0gJ3JpZ2h0JztcbiAgICBjdHguZmlsbFRleHQoYFBSRVMgJHtNYXRoLnJvdW5kKHNuYXAucHJlc3N1cmUpfSVgLCAtOCwgciArIDI0KTtcblxuICAgIGN0eC5maWxsU3R5bGUgPSBzbmFwLmZhdGlndWUgPiA3OCA/IENPTE9SUy5kYW5nZXIgOiBDT0xPUlMubXV0ZWQ7XG4gICAgY3R4LnRleHRBbGlnbiA9ICdsZWZ0JztcbiAgICBjdHguZmlsbFRleHQoYEZBVElHVUUgJHtNYXRoLnJvdW5kKHNuYXAuZmF0aWd1ZSl9JWAsIDgsIHIgKyAyNCk7XG5cbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3Q3Jvc3NTZWN0aW9uRGllKFxuICAgIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELFxuICAgIGRpZVI6IG51bWJlcixcbiAgICBzbmFwOiBSZW5kZXJTbmFwc2hvdCxcbiAgKTogdm9pZCB7XG4gICAgY29uc3QgeyBvdmFsbmVzcywga2lkbmV5bmVzcyB9ID0gc25hcC5nZW9Nb3JwaDtcbiAgICBjb25zdCBpc01hdGNoID0gc25hcC5nZW9tZXRyeSA9PT0gc25hcC5vcmRlci5nZW9tZXRyeTtcblxuICAgIGN0eC5zYXZlKCk7XG4gICAgLy8gRHJhZnRpbmcgY2FsaXBlciBjcm9zc2hhaXJzXG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMTQ4LCAxNzQsIDIwMCwgMC4yMiknO1xuICAgIGN0eC5saW5lV2lkdGggPSAxO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgubW92ZVRvKC1kaWVSICogMS4yNSwgMCk7XG4gICAgY3R4LmxpbmVUbyhkaWVSICogMS4yNSwgMCk7XG4gICAgY3R4Lm1vdmVUbygwLCAtZGllUiAqIDEuMjUpO1xuICAgIGN0eC5saW5lVG8oMCwgZGllUiAqIDEuMjUpO1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIC8vIFBhcmFtZXRyaWMgbW9ycGhpbmcgY3Jvc3Mtc2VjdGlvbiBjb250b3VyOlxuICAgIC8vIENpcmNsZSAob3ZhbD0wLCBraWRuZXk9MCkgLT4gT3ZhbCAob3ZhbD0xLCBraWRuZXk9MCkgLT4gS2lkbmV5L0ZsYXQgKG92YWw9MC44NSwga2lkbmV5PTEpXG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGNvbnN0IHN0ZXBzID0gNDg7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPD0gc3RlcHM7IGkrKykge1xuICAgICAgY29uc3QgYSA9IChpIC8gc3RlcHMpICogTWF0aC5QSSAqIDI7XG4gICAgICBjb25zdCBzY2FsZVggPSAxICsgb3ZhbG5lc3MgKiAwLjI2ICsga2lkbmV5bmVzcyAqIDAuMjg7XG4gICAgICBjb25zdCBzY2FsZVkgPSAxIC0gb3ZhbG5lc3MgKiAwLjM2IC0ga2lkbmV5bmVzcyAqIDAuNDQ7XG4gICAgICBsZXQgcHggPSBNYXRoLmNvcyhhKSAqIGRpZVIgKiBzY2FsZVg7XG4gICAgICBsZXQgcHkgPSBNYXRoLnNpbihhKSAqIGRpZVIgKiBzY2FsZVk7XG5cbiAgICAgIC8vIEtpZG5leSBpbmRlbnRhdGlvbiBvbiB0aGUgYm90dG9tL2lubmVyIGN1cnZlIGZvciBjdXJseSBoYWlyIGZvbGxpY2xlIGdlb21ldHJ5XG4gICAgICBpZiAoa2lkbmV5bmVzcyA+IDAuMDEpIHtcbiAgICAgICAgY29uc3QgaW5kZW50ID0gTWF0aC5leHAoLU1hdGgucG93KHB4IC8gKGRpZVIgKiAwLjU4KSwgMikpO1xuICAgICAgICBpZiAoTWF0aC5zaW4oYSkgPiAwKSB7XG4gICAgICAgICAgcHkgLT0gaW5kZW50ICogZGllUiAqIDAuNDIgKiBraWRuZXluZXNzO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIHB5IC09IGluZGVudCAqIGRpZVIgKiAwLjEyICoga2lkbmV5bmVzcztcbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICBpZiAoaSA9PT0gMCkgY3R4Lm1vdmVUbyhweCwgcHkpO1xuICAgICAgZWxzZSBjdHgubGluZVRvKHB4LCBweSk7XG4gICAgfVxuICAgIGN0eC5jbG9zZVBhdGgoKTtcblxuICAgIGN0eC5maWxsU3R5bGUgPSBpc01hdGNoID8gJ3JnYmEoNTYsIDIxNywgMTkyLCAwLjIpJyA6ICdyZ2JhKDI0NSwgMTg0LCA2NSwgMC4xNCknO1xuICAgIGN0eC5maWxsKCk7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDIuNjtcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSBpc01hdGNoID8gQ09MT1JTLmtlcmF0aW4gOiBDT0xPUlMuc3VsZnVyO1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIC8vIENlbnRlciBsYWJlbCBzaG93aW5nIGN1cnJlbnQgZGllIGdlb21ldHJ5XG4gICAgY3R4LmZvbnQgPSAnNzAwIDEwcHggXCJTcGFjZSBNb25vXCIsIG1vbm9zcGFjZSc7XG4gICAgY3R4LmZpbGxTdHlsZSA9IENPTE9SUy5pbms7XG4gICAgY3R4LnRleHRBbGlnbiA9ICdjZW50ZXInO1xuICAgIGN0eC50ZXh0QmFzZWxpbmUgPSAnbWlkZGxlJztcbiAgICBjb25zdCBzaG9ydE5hbWUgPVxuICAgICAgc25hcC5nZW9tZXRyeSA9PT0gJ2NpcmNsZScgPyAnU1RSQUlHSFQnIDogc25hcC5nZW9tZXRyeSA9PT0gJ292YWwnID8gJ1dBVlknIDogJ0NVUkxZJztcbiAgICBjdHguZmlsbFRleHQoc2hvcnROYW1lLCAwLCAwKTtcblxuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdTdHJhbmRMb29tKFxuICAgIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELFxuICAgIGxheW91dDogTGF5b3V0TWV0cmljcyxcbiAgICBzbmFwOiBSZW5kZXJTbmFwc2hvdCxcbiAgKTogdm9pZCB7XG4gICAgY29uc3Qgc3RhcnRYID0gbGF5b3V0LnN0cmFuZFN0YXJ0WDtcbiAgICBjb25zdCBlbmRYID0gbGF5b3V0LnN0cmFuZEVuZFg7XG4gICAgY29uc3QgbG9vbVcgPSBlbmRYIC0gc3RhcnRYO1xuICAgIGNvbnN0IGN5ID0gbGF5b3V0LmNoYW1iZXJZO1xuICAgIGNvbnN0IGxvb21IID0gTWF0aC5taW4obGF5b3V0LnBsYXlIZWlnaHQgKiAwLjcyLCBsYXlvdXQuY2hhbWJlclIgKiAyLjE1KTtcblxuICAgIGN0eC5zYXZlKCk7XG4gICAgLy8gTG9vbSBmcmFtZSBiYWNrZHJvcFxuICAgIGN0eC5maWxsU3R5bGUgPSAncmdiYSgxNSwgMjIsIDMwLCAwLjYyKSc7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMTQ4LCAxNzQsIDIwMCwgMC4yKSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDEuNTtcbiAgICB0aGlzLnJvdW5kUmVjdChjdHgsIHN0YXJ0WCAtIDgsIGN5IC0gbG9vbUggKiAwLjUsIGxvb21XICsgMTYsIGxvb21ILCAxMik7XG4gICAgY3R4LmZpbGwoKTtcbiAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAvLyBSdWxlciBncmFkdWF0aW9uIHRpY2tzIGFsb25nIGJvdHRvbSBvZiBsb29tXG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMTQ4LCAxNzQsIDIwMCwgMC4yMiknO1xuICAgIGN0eC5saW5lV2lkdGggPSAxO1xuICAgIGNvbnN0IHJ1bGVyWSA9IGN5ICsgbG9vbUggKiAwLjUgLSAxNDtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8PSAxMDsgaSsrKSB7XG4gICAgICBjb25zdCByeCA9IHN0YXJ0WCArIChsb29tVyAqIGkpIC8gMTA7XG4gICAgICBjb25zdCB0aWNrSCA9IGkgJSA1ID09PSAwID8gOCA6IDQ7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHgubW92ZVRvKHJ4LCBydWxlclkpO1xuICAgICAgY3R4LmxpbmVUbyhyeCwgcnVsZXJZIC0gdGlja0gpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgIH1cblxuICAgIC8vIExvb20gaGVhZGVyIGxhYmVsICYgc3VsZnVyIHByb2dyZXNzIHBpcHNcbiAgICBjdHguZm9udCA9ICc0MDAgMTBweCBcIlNwYWNlIE1vbm9cIiwgbW9ub3NwYWNlJztcbiAgICBjdHguZmlsbFN0eWxlID0gQ09MT1JTLm11dGVkO1xuICAgIGN0eC50ZXh0QWxpZ24gPSAnbGVmdCc7XG4gICAgY3R4LnRleHRCYXNlbGluZSA9ICd0b3AnO1xuICAgIGN0eC5maWxsVGV4dChcbiAgICAgIHNuYXAub3JkZXIuaXNQbGF0ZSA/ICdLRVJBVElOIEFSTU9SIFBMQVRFIExPT00nIDogJ0tFUkFUSU4gSEVMSVggTE9PTScsXG4gICAgICBzdGFydFggKyA0LFxuICAgICAgY3kgLSBsb29tSCAqIDAuNSArIDgsXG4gICAgKTtcblxuICAgIC8vIFN1bGZ1ciBib25kIGNvdW50ZXIgcGlwcyBvbiB0b3AtcmlnaHQgb2YgbG9vbVxuICAgIGNvbnN0IHBpcFIgPSA0LjU7XG4gICAgY29uc3QgcGlwR2FwID0gMTM7XG4gICAgY29uc3QgdG90YWxQaXBzID0gc25hcC5zdWxmdXJSZXF1aXJlZDtcbiAgICBjb25zdCBwaXBTdGFydFggPSBlbmRYIC0gdG90YWxQaXBzICogcGlwR2FwO1xuICAgIGNvbnN0IHBpcFkgPSBjeSAtIGxvb21IICogMC41ICsgMTM7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCB0b3RhbFBpcHM7IGkrKykge1xuICAgICAgY29uc3QgZmlsbGVkID0gaSA8IHNuYXAuc3VsZnVyQ291bnQ7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKHBpcFN0YXJ0WCArIGkgKiBwaXBHYXAsIHBpcFksIHBpcFIsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBmaWxsZWQgPyBDT0xPUlMuc3VsZnVyIDogJ3JnYmEoMjQ1LCAxODQsIDY1LCAwLjE0KSc7XG4gICAgICBjdHguZmlsbCgpO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDEuMjtcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9IENPTE9SUy5zdWxmdXI7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgfVxuXG4gICAgLy8gQ29tcHV0ZSBzdHJhbmQgc2hpZnQgaWYgZGV0YWNoaW5nIGR1cmluZyB0cmFuc2l0aW9uIHBoYXNlXG4gICAgY29uc3QgZGV0YWNoU2hpZnQgPVxuICAgICAgc25hcC5waGFzZSA9PT0gJ3RyYW5zaXRpb24nID8gTWF0aC5wb3coc25hcC50cmFuc2l0aW9uUHJvZ3Jlc3MsIDEuOCkgKiAobG9vbVcgKiAwLjkpIDogMDtcbiAgICBjb25zdCB2aXNpYmxlUmF0aW8gPSBNYXRoLm1heCgwLjA2LCBzbmFwLmtlcmF0aW5SYXRpbyk7XG4gICAgY29uc3Qgc3RyYW5kTGVuID0gbG9vbVcgKiAwLjkyICogdmlzaWJsZVJhdGlvO1xuXG4gICAgY3R4LnNhdmUoKTtcbiAgICB0aGlzLnJvdW5kUmVjdChjdHgsIHN0YXJ0WCAtIDYsIGN5IC0gbG9vbUggKiAwLjUgKyAyLCBsb29tVyArIDEyLCBsb29tSCAtIDQsIDEwKTtcbiAgICBjdHguY2xpcCgpO1xuXG4gICAgLy8gRHJhdyB0aGUgYnJhaWRlZCBrZXJhdGluIHN0cmFuZChzKVxuICAgIGlmIChzbmFwLm9yZGVyLmlzUGxhdGUpIHtcbiAgICAgIC8vIEZpbmdlcm5haWwgcGxhdGU6IDMgbGFtaW5hdGVkIHBhcmFsbGVsIGtlcmF0aW4gYnJhaWRzICsgdHJhbnNsdWNlbnQgYXJtb3Igc2hlbGxcbiAgICAgIHRoaXMuZHJhd0xhbWluYXRlZFBsYXRlKGN0eCwgc3RhcnRYICsgZGV0YWNoU2hpZnQsIGN5LCBzdHJhbmRMZW4sIGxvb21IICogMC4zNCwgc25hcCk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuZHJhd0JyYWlkZWRIZWxpeChjdHgsIHN0YXJ0WCArIGRldGFjaFNoaWZ0LCBjeSwgc3RyYW5kTGVuLCBsb29tSCAqIDAuMzIsIHNuYXAsIDEpO1xuICAgIH1cblxuICAgIGN0eC5yZXN0b3JlKCk7XG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd0xhbWluYXRlZFBsYXRlKFxuICAgIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELFxuICAgIG9yaWdpblg6IG51bWJlcixcbiAgICBjeTogbnVtYmVyLFxuICAgIGxlbmd0aDogbnVtYmVyLFxuICAgIG1heEFtcDogbnVtYmVyLFxuICAgIHNuYXA6IFJlbmRlclNuYXBzaG90LFxuICApOiB2b2lkIHtcbiAgICBjb25zdCBvZmZzZXRzID0gWy1tYXhBbXAgKiAwLjU1LCAwLCBtYXhBbXAgKiAwLjU1XTtcblxuICAgIC8vIFRyYW5zbHVjZW50IGxhbWluYXRlZCBuYWlsIGFybW9yIGJhY2tpbmdcbiAgICBpZiAobGVuZ3RoID4gMTgpIHtcbiAgICAgIGN0eC5zYXZlKCk7XG4gICAgICBjdHguZmlsbFN0eWxlID0gJ3JnYmEoNTYsIDIxNywgMTkyLCAwLjExKSc7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSgyNDUsIDE4NCwgNjUsIDAuNDgpJztcbiAgICAgIGN0eC5saW5lV2lkdGggPSAxLjg7XG4gICAgICB0aGlzLnJvdW5kUmVjdChjdHgsIG9yaWdpblgsIGN5IC0gbWF4QW1wICogMC44NSwgbGVuZ3RoLCBtYXhBbXAgKiAxLjcsIDE0KTtcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICBjdHgucmVzdG9yZSgpO1xuICAgIH1cblxuICAgIGZvciAoY29uc3QgZHkgb2Ygb2Zmc2V0cykge1xuICAgICAgdGhpcy5kcmF3QnJhaWRlZEhlbGl4KGN0eCwgb3JpZ2luWCwgY3kgKyBkeSwgbGVuZ3RoLCBtYXhBbXAgKiAwLjI0LCBzbmFwLCAwLjcyKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGRyYXdCcmFpZGVkSGVsaXgoXG4gICAgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsXG4gICAgb3JpZ2luWDogbnVtYmVyLFxuICAgIGN5OiBudW1iZXIsXG4gICAgbGVuZ3RoOiBudW1iZXIsXG4gICAgbWF4QW1wOiBudW1iZXIsXG4gICAgc25hcDogUmVuZGVyU25hcHNob3QsXG4gICAgdGhpY2tuZXNzU2NhbGU6IG51bWJlcixcbiAgKTogdm9pZCB7XG4gICAgY29uc3QgeyBvdmFsbmVzcywga2lkbmV5bmVzcyB9ID0gc25hcC5nZW9Nb3JwaDtcbiAgICBjb25zdCBzYW1wbGVzID0gTWF0aC5tYXgoMjQsIE1hdGguZmxvb3IobGVuZ3RoIC8gNCkpO1xuXG4gICAgLy8gVGlnaHRlbmluZyBmYWN0b3Igd2hlbiBnbG93IHB1bHNlcyBwYXNzIHRocm91Z2hcbiAgICBsZXQgcHVsc2VUaWdodGVuID0gMDtcbiAgICBmb3IgKGNvbnN0IGdwIG9mIHNuYXAuZ2xvd1B1bHNlcykge1xuICAgICAgcHVsc2VUaWdodGVuID0gTWF0aC5tYXgocHVsc2VUaWdodGVuLCBncC5zdHJlbmd0aCAqIDAuMjIpO1xuICAgIH1cblxuICAgIC8vIE1hY3JvIHN0cmFuZCBjZW50ZXJsaW5lIGZ1bmN0aW9uIHJlZmxlY3RpbmcgZm9sbGljbGUgY3Jvc3Mtc2VjdGlvbiBnZW9tZXRyeVxuICAgIC8vIFVzZXMgcGh5c2ljYWwgcGl4ZWwgZGlzdGFuY2Ugc28gYnJhaWQgcGl0Y2ggc3RheXMgY3Jpc3AgYW5kIHVuaWZvcm0gYXMgdGhlIHN0cmFuZCBleHRydWRlc1xuICAgIGNvbnN0IGdldENlbnRlclBvaW50ID0gKHQ6IG51bWJlcik6IHsgeDogbnVtYmVyOyB5OiBudW1iZXIgfSA9PiB7XG4gICAgICBjb25zdCBkaXN0ID0gdCAqIGxlbmd0aDtcbiAgICAgIGNvbnN0IHdhdmVBbXAgPSBvdmFsbmVzcyAqIG1heEFtcCAqIDAuNjIgKiAoMSAtIHB1bHNlVGlnaHRlbik7XG4gICAgICBjb25zdCBjdXJsQW1wID0ga2lkbmV5bmVzcyAqIG1heEFtcCAqIDAuNjggKiAoMSAtIHB1bHNlVGlnaHRlbik7XG5cbiAgICAgIGNvbnN0IHdhdmVZID0gTWF0aC5zaW4oZGlzdCAqIDAuMDQyIC0gc25hcC50aW1lICogMS42KSAqIHdhdmVBbXA7XG4gICAgICBjb25zdCBjdXJsQW5nbGUgPSBkaXN0ICogMC4wOTUgLSBzbmFwLnRpbWUgKiAyLjI7XG4gICAgICBjb25zdCBjdXJsWCA9IE1hdGguY29zKGN1cmxBbmdsZSkgKiBjdXJsQW1wICogMC4zNjtcbiAgICAgIGNvbnN0IGN1cmxZID0gTWF0aC5zaW4oY3VybEFuZ2xlKSAqIGN1cmxBbXA7XG5cbiAgICAgIHJldHVybiB7XG4gICAgICAgIHg6IG9yaWdpblggKyBkaXN0ICsgY3VybFgsXG4gICAgICAgIHk6IGN5ICsgd2F2ZVkgKyBjdXJsWSxcbiAgICAgIH07XG4gICAgfTtcblxuICAgIC8vIERyYXcgMyBpbnRlcnR3aW5lZCBnZW9tZXRyaWMga2VyYXRpbiBwcm90b2ZpYnJpbCBzdHJhbmRzXG4gICAgY29uc3Qgc3RyYW5kQ29sb3JzID0gW1xuICAgICAgJyMzOGQ5YzAnLCAvLyBCaW8tdGVhbFxuICAgICAgJyM3ZWU4ZmEnLCAvLyBQYWxlIGN5YW4gaGlnaGxpZ2h0XG4gICAgICAnIzJiYjZhOCcsIC8vIERlZXAga2VyYXRpbiB0ZWFsXG4gICAgXTtcbiAgICBjb25zdCBicmFpZFJhZGl1cyA9ICg2LjUgKyBzbmFwLmJvbmRUaWVyICogMS41KSAqIHRoaWNrbmVzc1NjYWxlICogKDEgLSBwdWxzZVRpZ2h0ZW4gKiAwLjM1KTtcbiAgICBjb25zdCBicmFpZEZyZXEgPSAwLjA4NSArIHNuYXAuYm9uZFRpZXIgKiAwLjAxNTtcblxuICAgIGZvciAobGV0IHMgPSAwOyBzIDwgMzsgcysrKSB7XG4gICAgICBjb25zdCBwaGFzZU9mZnNldCA9IChzICogTWF0aC5QSSAqIDIpIC8gMztcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDw9IHNhbXBsZXM7IGkrKykge1xuICAgICAgICBjb25zdCB0ID0gaSAvIHNhbXBsZXM7XG4gICAgICAgIGNvbnN0IGRpc3QgPSB0ICogbGVuZ3RoO1xuICAgICAgICBjb25zdCBiYXNlID0gZ2V0Q2VudGVyUG9pbnQodCk7XG4gICAgICAgIGNvbnN0IGJyYWlkQW5nbGUgPSBkaXN0ICogYnJhaWRGcmVxICsgcGhhc2VPZmZzZXQgLSBzbmFwLnRpbWUgKiAyLjU7XG4gICAgICAgIGNvbnN0IGJ4ID0gYmFzZS54O1xuICAgICAgICBjb25zdCBieSA9IGJhc2UueSArIE1hdGguc2luKGJyYWlkQW5nbGUpICogYnJhaWRSYWRpdXM7XG4gICAgICAgIGlmIChpID09PSAwKSBjdHgubW92ZVRvKGJ4LCBieSk7XG4gICAgICAgIGVsc2UgY3R4LmxpbmVUbyhieCwgYnkpO1xuICAgICAgfVxuICAgICAgY3R4LmxpbmVXaWR0aCA9IChzID09PSAxID8gMi4yIDogMy4xKSAqIHRoaWNrbmVzc1NjYWxlO1xuICAgICAgY3R4LmxpbmVDYXAgPSAncm91bmQnO1xuICAgICAgY3R4LmxpbmVKb2luID0gJ3JvdW5kJztcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9IHN0cmFuZENvbG9yc1tzXTtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICB9XG5cbiAgICAvLyBEcmF3IFN1bGZ1ciBEaXN1bGZpZGUgQ3Jvc3MtTGluayBCcmlkZ2VzIChTLVMpIGFsb25nIHRoZSBzdHJhbmRcbiAgICBmb3IgKGNvbnN0IGJvbmQgb2Ygc25hcC5ib25kcykge1xuICAgICAgaWYgKGJvbmQudCA+IDEpIGNvbnRpbnVlO1xuICAgICAgY29uc3QgcCA9IGdldENlbnRlclBvaW50KGJvbmQudCk7XG4gICAgICBjb25zdCBydW5nSGFsZiA9IGJyYWlkUmFkaXVzICogMS4zMjtcbiAgICAgIGNvbnN0IGZsYXNoID0gYm9uZC5mbGFzaDtcblxuICAgICAgY3R4LnNhdmUoKTtcbiAgICAgIGN0eC50cmFuc2xhdGUocC54LCBwLnkpO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4Lm1vdmVUbygwLCAtcnVuZ0hhbGYpO1xuICAgICAgY3R4LmxpbmVUbygwLCBydW5nSGFsZik7XG4gICAgICBjdHgubGluZVdpZHRoID0gKDIuNCArIGJvbmQudGllciAqIDAuNiArIGZsYXNoICogMykgKiB0aGlja25lc3NTY2FsZTtcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9IGZsYXNoID4gMC4xNSA/ICcjZmZmZmZmJyA6IENPTE9SUy5zdWxmdXI7XG4gICAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAgIC8vIEVuZC1jYXAgc3VsZnVyIGRpYW1vbmRzXG4gICAgICBjb25zdCBub2RlUiA9ICgzLjIgKyBmbGFzaCAqIDIuMikgKiB0aGlja25lc3NTY2FsZTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBmbGFzaCA+IDAuMiA/ICcjZmZmNmQ2JyA6IENPTE9SUy5zdWxmdXI7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKDAsIC1ydW5nSGFsZiwgbm9kZVIsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5hcmMoMCwgcnVuZ0hhbGYsIG5vZGVSLCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguZmlsbCgpO1xuICAgICAgY3R4LnJlc3RvcmUoKTtcbiAgICB9XG5cbiAgICAvLyBHbG93IFB1bHNlIHdhdmVzIHN3ZWVwaW5nIGFsb25nIHRoZSB0aWdodGVuZWQgc3RyYW5kXG4gICAgZm9yIChjb25zdCBncCBvZiBzbmFwLmdsb3dQdWxzZXMpIHtcbiAgICAgIGNvbnN0IHAgPSBnZXRDZW50ZXJQb2ludChNYXRoLm1heCgwLCBNYXRoLm1pbigxLCBncC5wb3MpKSk7XG4gICAgICBjb25zdCBnbG93UiA9ICgyNiArIGdwLnN0cmVuZ3RoICogMjIpICogdGhpY2tuZXNzU2NhbGU7XG4gICAgICBjb25zdCBncmFkID0gY3R4LmNyZWF0ZVJhZGlhbEdyYWRpZW50KHAueCwgcC55LCAyLCBwLngsIHAueSwgZ2xvd1IpO1xuICAgICAgZ3JhZC5hZGRDb2xvclN0b3AoMCwgZ3AuY29sb3IpO1xuICAgICAgZ3JhZC5hZGRDb2xvclN0b3AoMC40NSwgJ3JnYmEoMTY3LCAxMzksIDI1MCwgMC4zNSknKTtcbiAgICAgIGdyYWQuYWRkQ29sb3JTdG9wKDEsICdyZ2JhKDU2LCAyMTcsIDE5MiwgMCknKTtcbiAgICAgIGN0eC5zYXZlKCk7XG4gICAgICBjdHguZ2xvYmFsQ29tcG9zaXRlT3BlcmF0aW9uID0gJ2xpZ2h0ZXInO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9IGdyYWQ7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKHAueCwgcC55LCBnbG93UiwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICAgIGN0eC5yZXN0b3JlKCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBkcmF3UGFydGljbGVzKGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELCBwYXJ0aWNsZXM6IE1hdHJpeFBhcnRpY2xlW10pOiB2b2lkIHtcbiAgICBmb3IgKGNvbnN0IHB0IG9mIHBhcnRpY2xlcykge1xuICAgICAgY29uc3QgYWxwaGEgPSBNYXRoLm1heCgwLCBwdC5saWZlIC8gcHQubWF4TGlmZSk7XG4gICAgICBjdHguc2F2ZSgpO1xuICAgICAgY3R4Lmdsb2JhbEFscGhhID0gYWxwaGE7XG4gICAgICBjdHgudHJhbnNsYXRlKHB0LngsIHB0LnkpO1xuICAgICAgY3R4LnJvdGF0ZShwdC5yb3RhdGlvbik7XG5cbiAgICAgIGlmIChwdC5zaGFwZSA9PT0gJ3JpbmcnKSB7XG4gICAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgICAgY3R4LmFyYygwLCAwLCBwdC5zaXplICogKDEuOCAtIGFscGhhICogMC44KSwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgICBjdHgubGluZVdpZHRoID0gMjtcbiAgICAgICAgY3R4LnN0cm9rZVN0eWxlID0gcHQuY29sb3I7XG4gICAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgIH0gZWxzZSBpZiAocHQuc2hhcGUgPT09ICdkaWFtb25kJykge1xuICAgICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICAgIGN0eC5tb3ZlVG8oMCwgLXB0LnNpemUpO1xuICAgICAgICBjdHgubGluZVRvKHB0LnNpemUgKiAwLjc1LCAwKTtcbiAgICAgICAgY3R4LmxpbmVUbygwLCBwdC5zaXplKTtcbiAgICAgICAgY3R4LmxpbmVUbygtcHQuc2l6ZSAqIDAuNzUsIDApO1xuICAgICAgICBjdHguY2xvc2VQYXRoKCk7XG4gICAgICAgIGN0eC5maWxsU3R5bGUgPSBwdC5jb2xvcjtcbiAgICAgICAgY3R4LmZpbGwoKTtcbiAgICAgIH0gZWxzZSBpZiAocHQuc2hhcGUgPT09ICd0cmlhbmdsZScpIHtcbiAgICAgICAgdGhpcy5kcmF3UG9seWdvbihjdHgsIDMsIHB0LnNpemUpO1xuICAgICAgICBjdHguZmlsbFN0eWxlID0gcHQuY29sb3I7XG4gICAgICAgIGN0eC5maWxsKCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLmRyYXdQb2x5Z29uKGN0eCwgNiwgcHQuc2l6ZSk7XG4gICAgICAgIGN0eC5zdHJva2VTdHlsZSA9IHB0LmNvbG9yO1xuICAgICAgICBjdHgubGluZVdpZHRoID0gMS42O1xuICAgICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICB9XG5cbiAgICAgIGN0eC5yZXN0b3JlKCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBkcmF3VG9hc3RzKGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELCB0b2FzdHM6IEZsb2F0aW5nVG9hc3RbXSk6IHZvaWQge1xuICAgIGZvciAoY29uc3QgdCBvZiB0b2FzdHMpIHtcbiAgICAgIGNvbnN0IGFscGhhID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oMSwgKHQubGlmZSAvIHQubWF4TGlmZSkgKiAxLjQpKTtcbiAgICAgIGN0eC5zYXZlKCk7XG4gICAgICBjdHguZ2xvYmFsQWxwaGEgPSBhbHBoYTtcbiAgICAgIGN0eC5mb250ID0gJzcwMCAxM3B4IFwiQ2hha3JhIFBldGNoXCIsIHNhbnMtc2VyaWYnO1xuICAgICAgY3R4LnRleHRBbGlnbiA9ICdjZW50ZXInO1xuICAgICAgY3R4LnRleHRCYXNlbGluZSA9ICdtaWRkbGUnO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDExLCAxNSwgMjEsIDAuNzUpJztcbiAgICAgIGN0eC5maWxsVGV4dCh0LnRleHQsIHQueCArIDEsIHQueSArIDEuNSk7XG4gICAgICBjdHguZmlsbFN0eWxlID0gdC5jb2xvcjtcbiAgICAgIGN0eC5maWxsVGV4dCh0LnRleHQsIHQueCwgdC55KTtcbiAgICAgIGN0eC5yZXN0b3JlKCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBkcmF3QXJjR2F1Z2UoXG4gICAgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsXG4gICAgcmFkaXVzOiBudW1iZXIsXG4gICAgc3RhcnRBbmdsZTogbnVtYmVyLFxuICAgIGVuZEFuZ2xlOiBudW1iZXIsXG4gICAgZnJhY3Rpb246IG51bWJlcixcbiAgICBjb2xvcjogc3RyaW5nLFxuICAgIGxpbmVXaWR0aDogbnVtYmVyLFxuICAgIGNvdW50ZXJDbG9ja3dpc2UgPSBmYWxzZSxcbiAgKTogdm9pZCB7XG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHgubGluZUNhcCA9ICdyb3VuZCc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IGxpbmVXaWR0aDtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4LmFyYygwLCAwLCByYWRpdXMsIHN0YXJ0QW5nbGUsIGVuZEFuZ2xlLCBjb3VudGVyQ2xvY2t3aXNlKTtcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSgxNDgsIDE3NCwgMjAwLCAwLjE2KSc7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgaWYgKGZyYWN0aW9uID4gMC4wMDUpIHtcbiAgICAgIGNvbnN0IGN1cnJlbnRFbmQgPSBzdGFydEFuZ2xlICsgKGVuZEFuZ2xlIC0gc3RhcnRBbmdsZSkgKiBmcmFjdGlvbjtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMoMCwgMCwgcmFkaXVzLCBzdGFydEFuZ2xlLCBjdXJyZW50RW5kLCBjb3VudGVyQ2xvY2t3aXNlKTtcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9IGNvbG9yO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgIH1cbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSByb3VuZFJlY3QoXG4gICAgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsXG4gICAgeDogbnVtYmVyLFxuICAgIHk6IG51bWJlcixcbiAgICB3OiBudW1iZXIsXG4gICAgaDogbnVtYmVyLFxuICAgIHI6IG51bWJlcixcbiAgKTogdm9pZCB7XG4gICAgY29uc3QgcnIgPSBNYXRoLm1pbihyLCB3ICogMC41LCBoICogMC41KTtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbyh4ICsgcnIsIHkpO1xuICAgIGN0eC5hcmNUbyh4ICsgdywgeSwgeCArIHcsIHkgKyBoLCBycik7XG4gICAgY3R4LmFyY1RvKHggKyB3LCB5ICsgaCwgeCwgeSArIGgsIHJyKTtcbiAgICBjdHguYXJjVG8oeCwgeSArIGgsIHgsIHksIHJyKTtcbiAgICBjdHguYXJjVG8oeCwgeSwgeCArIHcsIHksIHJyKTtcbiAgICBjdHguY2xvc2VQYXRoKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdQb2x5Z29uKGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELCBzaWRlczogbnVtYmVyLCByYWRpdXM6IG51bWJlcik6IHZvaWQge1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IHNpZGVzOyBpKyspIHtcbiAgICAgIGNvbnN0IGEgPSAoaSAvIHNpZGVzKSAqIE1hdGguUEkgKiAyIC0gTWF0aC5QSSAvIDI7XG4gICAgICBjb25zdCBweCA9IE1hdGguY29zKGEpICogcmFkaXVzO1xuICAgICAgY29uc3QgcHkgPSBNYXRoLnNpbihhKSAqIHJhZGl1cztcbiAgICAgIGlmIChpID09PSAwKSBjdHgubW92ZVRvKHB4LCBweSk7XG4gICAgICBlbHNlIGN0eC5saW5lVG8ocHgsIHB5KTtcbiAgICB9XG4gICAgY3R4LmNsb3NlUGF0aCgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3U3RhcihcbiAgICBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCxcbiAgICBwb2ludHM6IG51bWJlcixcbiAgICBvdXRlclI6IG51bWJlcixcbiAgICBpbm5lclI6IG51bWJlcixcbiAgKTogdm9pZCB7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgcG9pbnRzICogMjsgaSsrKSB7XG4gICAgICBjb25zdCByID0gaSAlIDIgPT09IDAgPyBvdXRlclIgOiBpbm5lclI7XG4gICAgICBjb25zdCBhID0gKGkgLyAocG9pbnRzICogMikpICogTWF0aC5QSSAqIDI7XG4gICAgICBjb25zdCBweCA9IE1hdGguY29zKGEpICogcjtcbiAgICAgIGNvbnN0IHB5ID0gTWF0aC5zaW4oYSkgKiByO1xuICAgICAgaWYgKGkgPT09IDApIGN0eC5tb3ZlVG8ocHgsIHB5KTtcbiAgICAgIGVsc2UgY3R4LmxpbmVUbyhweCwgcHkpO1xuICAgIH1cbiAgICBjdHguY2xvc2VQYXRoKCk7XG4gIH1cbn1cbiIsICJpbXBvcnQgeyBsb2FkU3RhdGUsIHNhdmVTdGF0ZSB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuaW1wb3J0IHsgV29ya3Nob3BBdWRpbyB9IGZyb20gJy4vYXVkaW8nO1xuaW1wb3J0IHsgYm9uZFRpZXJMYWJlbCwgY3JlYXRlT3JkZXJGb3JJbmRleCwgZ2VvbWV0cnlMYWJlbCB9IGZyb20gJy4vb3JkZXJzJztcbmltcG9ydCB7IGNvbXB1dGVMYXlvdXQsIFdvcmtzaG9wUmVuZGVyZXIsIHR5cGUgUmVuZGVyU25hcHNob3QgfSBmcm9tICcuL3JlbmRlcmVyJztcbmltcG9ydCB0eXBlIHtcbiAgQXJtb3JPcmRlcixcbiAgQm9uZE1hcmssXG4gIEJvbmRUaWVyLFxuICBDb252ZXlvclBhY2tldCxcbiAgRXhwb3NlZEdhbWVTdGF0ZSxcbiAgRmxvYXRpbmdUb2FzdCxcbiAgRm9sbGljbGVQaGFzZSxcbiAgR2F0ZU1vZGUsXG4gIEdlb21ldHJ5VHlwZSxcbiAgR2xvd1B1bHNlV2F2ZSxcbiAgTGF5b3V0TWV0cmljcyxcbiAgTWF0cml4UGFydGljbGUsXG4gIFBhY2tldEtpbmQsXG4gIFNjcmVlbk1vZGUsXG59IGZyb20gJy4vdHlwZXMnO1xuXG5jb25zdCBJTklUSUFMX0ZPU1NJTF9DTE9DSyA9IDkwO1xuY29uc3QgVFJBTlNJVElPTl9EVVJBVElPTiA9IDEuOTtcbmNvbnN0IE1BWF9QQVJUSUNMRVMgPSAxMjA7XG5cbmV4cG9ydCBjbGFzcyBGb2xsaWNsZUZvdW5kcnlHYW1lIHtcbiAgcHJpdmF0ZSByZWFkb25seSBjYW52YXM6IEhUTUxDYW52YXNFbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJEO1xuICBwcml2YXRlIHJlYWRvbmx5IHJlbmRlcmVyID0gbmV3IFdvcmtzaG9wUmVuZGVyZXIoKTtcbiAgcHJpdmF0ZSByZWFkb25seSBhdWRpbyA9IG5ldyBXb3Jrc2hvcEF1ZGlvKCk7XG5cbiAgcHJpdmF0ZSBsYXlvdXQ6IExheW91dE1ldHJpY3M7XG4gIHByaXZhdGUgZHByID0gMTtcbiAgcHJpdmF0ZSByYWZJZCA9IDA7XG4gIHByaXZhdGUgbGFzdFRpbWVzdGFtcCA9IDA7XG4gIHByaXZhdGUgcGF1c2VkID0gZmFsc2U7XG5cbiAgLy8gQ29yZSBzdGF0ZVxuICBwcml2YXRlIHNjcmVlbjogU2NyZWVuTW9kZSA9ICd0aXRsZSc7XG4gIHByaXZhdGUgc2NvcmUgPSAwO1xuICBwcml2YXRlIGhpZ2hTY29yZSA9IDA7XG4gIHByaXZhdGUgb3JkZXJzQ29tcGxldGVkID0gMDtcbiAgcHJpdmF0ZSBmb3NzaWxDbG9jayA9IElOSVRJQUxfRk9TU0lMX0NMT0NLO1xuICBwcml2YXRlIHByZXNzdXJlID0gMDtcbiAgcHJpdmF0ZSBibG93b3V0QWN0aXZlID0gZmFsc2U7XG4gIHByaXZhdGUgZmF0aWd1ZSA9IDA7XG4gIHByaXZhdGUgcGhhc2U6IEZvbGxpY2xlUGhhc2UgPSAnZ3Jvd3RoJztcbiAgcHJpdmF0ZSB0cmFuc2l0aW9uVGltZXIgPSAwO1xuXG4gIHByaXZhdGUgZ2VvbWV0cnk6IEdlb21ldHJ5VHlwZSA9ICdjaXJjbGUnO1xuICBwcml2YXRlIGdlb01vcnBoID0geyBvdmFsbmVzczogMCwga2lkbmV5bmVzczogMCB9O1xuICBwcml2YXRlIGJvbmRUaWVyOiBCb25kVGllciA9IDE7XG4gIHByaXZhdGUgZ2F0ZXM6IFtHYXRlTW9kZSwgR2F0ZU1vZGUsIEdhdGVNb2RlXSA9IFsnZmVlZCcsICdmZWVkJywgJ3ZlbnQnXTtcbiAgcHJpdmF0ZSBnYXRlQW5pbTogW251bWJlciwgbnVtYmVyLCBudW1iZXJdID0gWzAsIDAsIDFdO1xuXG4gIHByaXZhdGUgb3JkZXI6IEFybW9yT3JkZXIgPSBjcmVhdGVPcmRlckZvckluZGV4KDApO1xuICBwcml2YXRlIGtlcmF0aW5Db3VudCA9IDA7XG4gIHByaXZhdGUgc3VsZnVyQ291bnQgPSAwO1xuICBwcml2YXRlIGJvbmRzOiBCb25kTWFya1tdID0gW107XG5cbiAgLy8gQ29udmV5b3IgJiBlZmZlY3RzXG4gIHByaXZhdGUgdGltZSA9IDA7XG4gIHByaXZhdGUgY29udmV5b3JPZmZzZXQgPSAwO1xuICBwcml2YXRlIHNwYXduVGltZXIgPSAwO1xuICBwcml2YXRlIG5leHRQYWNrZXRJZCA9IDE7XG4gIHByaXZhdGUgcGFja2V0czogQ29udmV5b3JQYWNrZXRbXSA9IFtdO1xuICBwcml2YXRlIGdsb3dQdWxzZXM6IEdsb3dQdWxzZVdhdmVbXSA9IFtdO1xuICBwcml2YXRlIHBhcnRpY2xlczogTWF0cml4UGFydGljbGVbXSA9IFtdO1xuICBwcml2YXRlIHRvYXN0czogRmxvYXRpbmdUb2FzdFtdID0gW107XG4gIHByaXZhdGUgY2hhbWJlclB1bHNlID0gMDtcbiAgcHJpdmF0ZSBzaGFrZUFtb3VudCA9IDA7XG4gIHByaXZhdGUgaG92ZXJlZEdhdGUgPSAtMTtcblxuICAvLyBIYXJkd2FyZSBnYW1lcGFkIGVkZ2UgZGV0ZWN0aW9uXG4gIHByaXZhdGUgcHJldkdhbWVwYWRCdXR0b25zOiBib29sZWFuW10gPSBbXTtcblxuICAvLyBET00gcmVmZXJlbmNlc1xuICBwcml2YXRlIHJlYWRvbmx5IGVsSHVkTGF5ZXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWxheWVyJykhO1xuICBwcml2YXRlIHJlYWRvbmx5IGVsU2NvcmUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXNjb3JlJykhO1xuICBwcml2YXRlIHJlYWRvbmx5IGVsT3JkZXJzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1vcmRlcnMnKSE7XG4gIHByaXZhdGUgcmVhZG9ubHkgZWxCZXN0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1iZXN0JykhO1xuICBwcml2YXRlIHJlYWRvbmx5IGVsQ2xvY2sgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWNsb2NrJykhO1xuICBwcml2YXRlIHJlYWRvbmx5IGVsT3JkZXJOYW1lID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1vcmRlci1uYW1lJykhO1xuICBwcml2YXRlIHJlYWRvbmx5IGVsU3BlY0dlbyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtc3BlYy1nZW8nKSE7XG4gIHByaXZhdGUgcmVhZG9ubHkgZWxTcGVjQm9uZCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtc3BlYy1ib25kJykhO1xuICBwcml2YXRlIHJlYWRvbmx5IGVsU3BlY0xlbiA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtc3BlYy1sZW4nKSE7XG4gIHByaXZhdGUgcmVhZG9ubHkgZWxCdG5NdXRlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1tdXRlJykhO1xuICBwcml2YXRlIHJlYWRvbmx5IGVsQnRuUGhhc2UgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXBoYXNlJykhO1xuICBwcml2YXRlIHJlYWRvbmx5IGVsQnRuUGhhc2VMYWJlbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tcGhhc2UtbGFiZWwnKSE7XG4gIHByaXZhdGUgcmVhZG9ubHkgZWxCdG5GbHVzaCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tZmx1c2gnKSE7XG4gIHByaXZhdGUgcmVhZG9ubHkgZWxCdG5GbHVzaExhYmVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1mbHVzaC1sYWJlbCcpITtcbiAgcHJpdmF0ZSByZWFkb25seSBlbFRpdGxlT3ZlcmxheSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0aXRsZS1vdmVybGF5JykhO1xuICBwcml2YXRlIHJlYWRvbmx5IGVsR2FtZU92ZXJPdmVybGF5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2dhbWVvdmVyLW92ZXJsYXknKSE7XG4gIHByaXZhdGUgcmVhZG9ubHkgZWxHb1Njb3JlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2dvLXNjb3JlJykhO1xuICBwcml2YXRlIHJlYWRvbmx5IGVsR29PcmRlcnMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZ28tb3JkZXJzJykhO1xuICBwcml2YXRlIHJlYWRvbmx5IGVsR29CZXN0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2dvLWJlc3QnKSE7XG5cbiAgcHJpdmF0ZSByZWFkb25seSBnZW9CdXR0b25zOiBSZWNvcmQ8R2VvbWV0cnlUeXBlLCBIVE1MRWxlbWVudD4gPSB7XG4gICAgY2lyY2xlOiBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWdlby1jaXJjbGUnKSEsXG4gICAgb3ZhbDogZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1nZW8tb3ZhbCcpISxcbiAgICBraWRuZXk6IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tZ2VvLWtpZG5leScpISxcbiAgfTtcblxuICBwcml2YXRlIHJlYWRvbmx5IGJvbmRCdXR0b25zOiBSZWNvcmQ8Qm9uZFRpZXIsIEhUTUxFbGVtZW50PiA9IHtcbiAgICAxOiBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWJvbmQtMScpISxcbiAgICAyOiBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWJvbmQtMicpISxcbiAgICAzOiBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWJvbmQtMycpISxcbiAgfTtcblxuICBjb25zdHJ1Y3RvcihjYW52YXM6IEhUTUxDYW52YXNFbGVtZW50KSB7XG4gICAgdGhpcy5jYW52YXMgPSBjYW52YXM7XG4gICAgY29uc3QgY3R4ID0gY2FudmFzLmdldENvbnRleHQoJzJkJyk7XG4gICAgaWYgKCFjdHgpIHtcbiAgICAgIHRocm93IG5ldyBFcnJvcignQ291bGQgbm90IGFjcXVpcmUgMkQgY2FudmFzIGNvbnRleHQnKTtcbiAgICB9XG4gICAgdGhpcy5jdHggPSBjdHg7XG4gICAgdGhpcy5sYXlvdXQgPSBjb21wdXRlTGF5b3V0KHdpbmRvdy5pbm5lcldpZHRoLCB3aW5kb3cuaW5uZXJIZWlnaHQpO1xuXG4gICAgdGhpcy5oYW5kbGVSZXNpemUoKTtcbiAgICB0aGlzLmJpbmRFdmVudHMoKTtcbiAgICB0aGlzLnNlZWRBbWJpZW50VGl0bGVXb3Jrc2hvcCgpO1xuICAgIHRoaXMuc3luY0h1ZCgpO1xuXG4gICAgdm9pZCB0aGlzLmF1ZGlvLmluaXQoKTtcbiAgICB2b2lkIHRoaXMubG9hZEhpZ2hTY29yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBhc3luYyBsb2FkSGlnaFNjb3JlKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGNvbnN0IHNhdmVkID0gYXdhaXQgbG9hZFN0YXRlPG51bWJlcj4oJ2ZvbGxpY2xlX2ZvdW5kcnlfaGlnaF9zY29yZScsIDApO1xuICAgIGlmIChOdW1iZXIuaXNGaW5pdGUoc2F2ZWQpICYmIHNhdmVkID4gdGhpcy5oaWdoU2NvcmUpIHtcbiAgICAgIHRoaXMuaGlnaFNjb3JlID0gTWF0aC5mbG9vcihzYXZlZCk7XG4gICAgICB0aGlzLnN5bmNIdWQoKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHBlcnNpc3RIaWdoU2NvcmUoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NvcmUgPiB0aGlzLmhpZ2hTY29yZSkge1xuICAgICAgdGhpcy5oaWdoU2NvcmUgPSB0aGlzLnNjb3JlO1xuICAgICAgdm9pZCBzYXZlU3RhdGUoJ2ZvbGxpY2xlX2ZvdW5kcnlfaGlnaF9zY29yZScsIHRoaXMuaGlnaFNjb3JlKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHNlZWRBbWJpZW50VGl0bGVXb3Jrc2hvcCgpOiB2b2lkIHtcbiAgICB0aGlzLmtlcmF0aW5Db3VudCA9IDM7XG4gICAgdGhpcy5zdWxmdXJDb3VudCA9IDI7XG4gICAgdGhpcy5ib25kcyA9IFtcbiAgICAgIHsgdDogMC4zMiwgdGllcjogMSwgZmxhc2g6IDAgfSxcbiAgICAgIHsgdDogMC42OCwgdGllcjogMSwgZmxhc2g6IDAgfSxcbiAgICBdO1xuICAgIHRoaXMucGFja2V0cyA9IFtcbiAgICAgIHsgaWQ6IDEsIGxhbmU6IDAsIGtpbmQ6ICdrZXJhdGluJywgcHJvZ3Jlc3M6IDAuMjUsIHJvdXRlZDogJ25vbmUnLCB2ZW50T2Zmc2V0OiAwLCByb3RhdGlvbjogMCwgc3BlZWQ6IDAuMjIsIGFsaXZlOiB0cnVlIH0sXG4gICAgICB7IGlkOiAyLCBsYW5lOiAxLCBraW5kOiAnc3VsZnVyJywgcHJvZ3Jlc3M6IDAuNTgsIHJvdXRlZDogJ25vbmUnLCB2ZW50T2Zmc2V0OiAwLCByb3RhdGlvbjogMCwgc3BlZWQ6IDAuMjIsIGFsaXZlOiB0cnVlIH0sXG4gICAgICB7IGlkOiAzLCBsYW5lOiAyLCBraW5kOiAnY2x1bXAnLCBwcm9ncmVzczogMC40Miwgcm91dGVkOiAnbm9uZScsIHZlbnRPZmZzZXQ6IDAsIHJvdGF0aW9uOiAwLCBzcGVlZDogMC4yMiwgYWxpdmU6IHRydWUgfSxcbiAgICBdO1xuICAgIHRoaXMubmV4dFBhY2tldElkID0gMTA7XG4gIH1cblxuICBzdGFydCgpOiB2b2lkIHtcbiAgICB0aGlzLmxhc3RUaW1lc3RhbXAgPSBwZXJmb3JtYW5jZS5ub3coKTtcbiAgICBjb25zdCB0aWNrID0gKG5vdzogbnVtYmVyKSA9PiB7XG4gICAgICBjb25zdCBkdCA9IE1hdGgubWluKDAuMDUsIE1hdGgubWF4KDAsIChub3cgLSB0aGlzLmxhc3RUaW1lc3RhbXApIC8gMTAwMCkpO1xuICAgICAgdGhpcy5sYXN0VGltZXN0YW1wID0gbm93O1xuICAgICAgaWYgKCF0aGlzLnBhdXNlZCkge1xuICAgICAgICB0aGlzLnBvbGxHYW1lcGFkKCk7XG4gICAgICAgIHRoaXMuc3RlcChkdCk7XG4gICAgICB9XG4gICAgICB0aGlzLnJlbmRlcigpO1xuICAgICAgdGhpcy5yYWZJZCA9IHJlcXVlc3RBbmltYXRpb25GcmFtZSh0aWNrKTtcbiAgICB9O1xuICAgIHRoaXMucmFmSWQgPSByZXF1ZXN0QW5pbWF0aW9uRnJhbWUodGljayk7XG4gIH1cblxuICBkaXNwb3NlKCk6IHZvaWQge1xuICAgIGNhbmNlbEFuaW1hdGlvbkZyYW1lKHRoaXMucmFmSWQpO1xuICAgIHdpbmRvdy5yZW1vdmVFdmVudExpc3RlbmVyKCdyZXNpemUnLCB0aGlzLm9uUmVzaXplKTtcbiAgICB3aW5kb3cucmVtb3ZlRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIHRoaXMub25LZXlEb3duKTtcbiAgICB0aGlzLmF1ZGlvLmRpc3Bvc2UoKTtcbiAgfVxuXG4gIHBhdXNlKCk6IHZvaWQge1xuICAgIHRoaXMucGF1c2VkID0gdHJ1ZTtcbiAgfVxuXG4gIHJlc3VtZSgpOiB2b2lkIHtcbiAgICB0aGlzLnBhdXNlZCA9IGZhbHNlO1xuICAgIHRoaXMubGFzdFRpbWVzdGFtcCA9IHBlcmZvcm1hbmNlLm5vdygpO1xuICB9XG5cbiAgc3RhcnRHYW1lKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICB0aGlzLnNjcmVlbiA9ICdwbGF5aW5nJztcbiAgICB0aGlzLnNjb3JlID0gMDtcbiAgICB0aGlzLm9yZGVyc0NvbXBsZXRlZCA9IDA7XG4gICAgdGhpcy5mb3NzaWxDbG9jayA9IElOSVRJQUxfRk9TU0lMX0NMT0NLO1xuICAgIHRoaXMucHJlc3N1cmUgPSAwO1xuICAgIHRoaXMuYmxvd291dEFjdGl2ZSA9IGZhbHNlO1xuICAgIHRoaXMuZmF0aWd1ZSA9IDA7XG4gICAgdGhpcy5waGFzZSA9ICdncm93dGgnO1xuICAgIHRoaXMudHJhbnNpdGlvblRpbWVyID0gMDtcblxuICAgIHRoaXMub3JkZXIgPSBjcmVhdGVPcmRlckZvckluZGV4KDApO1xuICAgIHRoaXMuZ2VvbWV0cnkgPSAnY2lyY2xlJztcbiAgICB0aGlzLmJvbmRUaWVyID0gMTtcbiAgICB0aGlzLmdhdGVzID0gWydmZWVkJywgJ2ZlZWQnLCAndmVudCddO1xuICAgIHRoaXMuZ2F0ZUFuaW0gPSBbMCwgMCwgMV07XG4gICAgdGhpcy5rZXJhdGluQ291bnQgPSAwO1xuICAgIHRoaXMuc3VsZnVyQ291bnQgPSAwO1xuICAgIHRoaXMuYm9uZHMgPSBbXTtcbiAgICB0aGlzLnBhY2tldHMgPSBbXTtcbiAgICB0aGlzLmdsb3dQdWxzZXMgPSBbXTtcbiAgICB0aGlzLnBhcnRpY2xlcyA9IFtdO1xuICAgIHRoaXMudG9hc3RzID0gW107XG4gICAgdGhpcy5zcGF3blRpbWVyID0gMC4yNTtcbiAgICB0aGlzLmNoYW1iZXJQdWxzZSA9IDAuNDtcbiAgICB0aGlzLnNoYWtlQW1vdW50ID0gMDtcblxuICAgIHRoaXMuZWxIdWRMYXllci5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB0aGlzLmVsVGl0bGVPdmVybGF5LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMuZWxHYW1lT3Zlck92ZXJsYXkuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG5cbiAgICAvLyBTcGF3biBpbml0aWFsIGludml0aW5nIG1vbm9tZXJzIHJpZ2h0IGF3YXlcbiAgICB0aGlzLnNwYXduUGFja2V0KDAsICdrZXJhdGluJyk7XG4gICAgdGhpcy5zcGF3blBhY2tldCgxLCAnc3VsZnVyJyk7XG4gICAgdGhpcy5hdWRpby5wbGF5UGhhc2VDaGFuZ2UoJ2dyb3d0aCcpO1xuICAgIHRoaXMuc3luY0h1ZCgpO1xuICB9XG5cbiAgdG9nZ2xlR2F0ZShsYW5lOiAwIHwgMSB8IDIpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICB0aGlzLmdhdGVzW2xhbmVdID0gdGhpcy5nYXRlc1tsYW5lXSA9PT0gJ2ZlZWQnID8gJ3ZlbnQnIDogJ2ZlZWQnO1xuICAgIHRoaXMuYXVkaW8ucGxheUdhdGVTd2l0Y2godGhpcy5nYXRlc1tsYW5lXSA9PT0gJ2ZlZWQnKTtcbiAgICBuYXZpZ2F0b3IudmlicmF0ZT8uKDEwKTtcbiAgfVxuXG4gIHNldEdlb21ldHJ5KGdlbzogR2VvbWV0cnlUeXBlKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcbiAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgaWYgKHRoaXMuZ2VvbWV0cnkgPT09IGdlbykgcmV0dXJuO1xuICAgIHRoaXMuZ2VvbWV0cnkgPSBnZW87XG4gICAgY29uc3Qgc3RlcCA9IGdlbyA9PT0gJ2NpcmNsZScgPyAwIDogZ2VvID09PSAnb3ZhbCcgPyAxIDogMjtcbiAgICB0aGlzLmF1ZGlvLnBsYXlUdW5lQ2xpY2soc3RlcCk7XG4gICAgdGhpcy5zeW5jSHVkKCk7XG4gIH1cblxuICBzZXRCb25kVGllcih0aWVyOiBCb25kVGllcik6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG4gICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgIGlmICh0aGlzLmJvbmRUaWVyID09PSB0aWVyKSByZXR1cm47XG4gICAgdGhpcy5ib25kVGllciA9IHRpZXI7XG4gICAgdGhpcy5hdWRpby5wbGF5VHVuZUNsaWNrKHRpZXIgKyAyKTtcbiAgICB0aGlzLnN5bmNIdWQoKTtcbiAgfVxuXG4gIHRvZ2dsZVJlc3QoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcbiAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgaWYgKHRoaXMucGhhc2UgPT09ICd0cmFuc2l0aW9uJykgcmV0dXJuO1xuICAgIGlmICh0aGlzLnBoYXNlID09PSAnZ3Jvd3RoJykge1xuICAgICAgdGhpcy5waGFzZSA9ICdyZXN0JztcbiAgICAgIHRoaXMuYXVkaW8ucGxheVBoYXNlQ2hhbmdlKCdyZXN0Jyk7XG4gICAgICB0aGlzLmFkZFRvYXN0KHRoaXMubGF5b3V0LmNoYW1iZXJYLCB0aGlzLmxheW91dC5jaGFtYmVyWSAtIHRoaXMubGF5b3V0LmNoYW1iZXJSIC0gMzQsICdSRVNUIENZQ0xFOiBDT09MSU5HJywgJyNhNzhiZmEnKTtcbiAgICB9IGVsc2UgaWYgKHRoaXMucGhhc2UgPT09ICdyZXN0Jykge1xuICAgICAgdGhpcy5waGFzZSA9ICdncm93dGgnO1xuICAgICAgdGhpcy5hdWRpby5wbGF5UGhhc2VDaGFuZ2UoJ2dyb3d0aCcpO1xuICAgICAgdGhpcy5hZGRUb2FzdCh0aGlzLmxheW91dC5jaGFtYmVyWCwgdGhpcy5sYXlvdXQuY2hhbWJlclkgLSB0aGlzLmxheW91dC5jaGFtYmVyUiAtIDM0LCAnR1JPV1RIIFJFU1VNRUQnLCAnIzM4ZDljMCcpO1xuICAgIH1cbiAgICB0aGlzLnN5bmNIdWQoKTtcbiAgfVxuXG4gIGZsdXNoUHJlc3N1cmUoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcbiAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgaWYgKHRoaXMuYmxvd291dEFjdGl2ZSkge1xuICAgICAgdGhpcy5ibG93b3V0QWN0aXZlID0gZmFsc2U7XG4gICAgICB0aGlzLnByZXNzdXJlID0gMjI7XG4gICAgICB0aGlzLnNoYWtlQW1vdW50ID0gNTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUZsdXNoKCk7XG4gICAgICB0aGlzLnNwYXduTWF0cml4UGFydGljbGVzKHRoaXMubGF5b3V0LmNoYW1iZXJYLCB0aGlzLmxheW91dC5jaGFtYmVyWSwgJyNmNWI4NDEnLCAxNCk7XG4gICAgICB0aGlzLmFkZFRvYXN0KHRoaXMubGF5b3V0LmNoYW1iZXJYLCB0aGlzLmxheW91dC5jaGFtYmVyWSAtIDEyLCAnQ0xPRyBDTEVBUkVEIScsICcjNGFkZTgwJyk7XG4gICAgICBuYXZpZ2F0b3IudmlicmF0ZT8uKDIwKTtcbiAgICB9IGVsc2UgaWYgKHRoaXMucHJlc3N1cmUgPiA1KSB7XG4gICAgICB0aGlzLnByZXNzdXJlID0gTWF0aC5tYXgoMCwgdGhpcy5wcmVzc3VyZSAtIDM0KTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUZsdXNoKCk7XG4gICAgICB0aGlzLnNwYXduTWF0cml4UGFydGljbGVzKHRoaXMubGF5b3V0LmNoYW1iZXJYIC0gdGhpcy5sYXlvdXQuY2hhbWJlclIgKiAwLjcsIHRoaXMubGF5b3V0LmNoYW1iZXJZLCAnIzM4ZDljMCcsIDcpO1xuICAgICAgdGhpcy5hZGRUb2FzdCh0aGlzLmxheW91dC5jaGFtYmVyWCwgdGhpcy5sYXlvdXQuY2hhbWJlclkgLSAxMiwgJ1BSRVNTVVJFIFZFTlRFRCcsICcjMzhkOWMwJyk7XG4gICAgfVxuICAgIHRoaXMuc3luY0h1ZCgpO1xuICB9XG5cbiAgLyoqIERldGVybWluaXN0aWMgc2ltdWxhdGlvbiBhZHZhbmNlICh1c2VkIGJ5IHJBRiBsb29wIGFuZCB3aW5kb3cuZ2FtZS5zaW0pICovXG4gIHNpbShzZWNvbmRzOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBmaXhlZER0ID0gMSAvIDYwO1xuICAgIGxldCByZW1haW5pbmcgPSBNYXRoLm1heCgwLCBzZWNvbmRzKTtcbiAgICB3aGlsZSAocmVtYWluaW5nID4gMC4wMDAxKSB7XG4gICAgICBjb25zdCBkdCA9IE1hdGgubWluKGZpeGVkRHQsIHJlbWFpbmluZyk7XG4gICAgICB0aGlzLnN0ZXAoZHQpO1xuICAgICAgcmVtYWluaW5nIC09IGR0O1xuICAgIH1cbiAgICB0aGlzLnJlbmRlcigpO1xuICB9XG5cbiAgcHJpdmF0ZSBzdGVwKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLnRpbWUgKz0gZHQ7XG4gICAgdGhpcy5jb252ZXlvck9mZnNldCArPSBkdCAqICh0aGlzLmJsb3dvdXRBY3RpdmUgPyAwLjI1IDogMS4wKTtcblxuICAgIC8vIFNtb290aGx5IGFuaW1hdGUgc29ydGVyIGdhdGUgYmxhZGVzXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCAzOyBpKyspIHtcbiAgICAgIGNvbnN0IHRhcmdldCA9IHRoaXMuZ2F0ZXNbaV0gPT09ICdmZWVkJyA/IDAgOiAxO1xuICAgICAgdGhpcy5nYXRlQW5pbVtpXSArPSAodGFyZ2V0IC0gdGhpcy5nYXRlQW5pbVtpXSkgKiBNYXRoLm1pbigxLCBkdCAqIDE2KTtcbiAgICB9XG5cbiAgICAvLyBTbW9vdGhseSBtb3JwaCBjcm9zcy1zZWN0aW9uIGdlb21ldHJ5IGRpZVxuICAgIGNvbnN0IHRhcmdldE92YWwgPSB0aGlzLmdlb21ldHJ5ID09PSAnb3ZhbCcgPyAxIDogdGhpcy5nZW9tZXRyeSA9PT0gJ2tpZG5leScgPyAwLjU1IDogMDtcbiAgICBjb25zdCB0YXJnZXRLaWRuZXkgPSB0aGlzLmdlb21ldHJ5ID09PSAna2lkbmV5JyA/IDEgOiAwO1xuICAgIHRoaXMuZ2VvTW9ycGgub3ZhbG5lc3MgKz0gKHRhcmdldE92YWwgLSB0aGlzLmdlb01vcnBoLm92YWxuZXNzKSAqIE1hdGgubWluKDEsIGR0ICogMTApO1xuICAgIHRoaXMuZ2VvTW9ycGgua2lkbmV5bmVzcyArPSAodGFyZ2V0S2lkbmV5IC0gdGhpcy5nZW9Nb3JwaC5raWRuZXluZXNzKSAqIE1hdGgubWluKDEsIGR0ICogMTApO1xuXG4gICAgLy8gRGVjYXkgdmlzdWFsIGZlZWRiYWNrIHB1bHNlc1xuICAgIHRoaXMuY2hhbWJlclB1bHNlID0gTWF0aC5tYXgoMCwgdGhpcy5jaGFtYmVyUHVsc2UgLSBkdCAqIDIuNCk7XG4gICAgdGhpcy5zaGFrZUFtb3VudCA9IE1hdGgubWF4KDAsIHRoaXMuc2hha2VBbW91bnQgLSBkdCAqIDIwKTtcblxuICAgIGZvciAoY29uc3QgYiBvZiB0aGlzLmJvbmRzKSB7XG4gICAgICBiLmZsYXNoID0gTWF0aC5tYXgoMCwgYi5mbGFzaCAtIGR0ICogMi41KTtcbiAgICB9XG5cbiAgICBmb3IgKGxldCBpID0gdGhpcy5nbG93UHVsc2VzLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCBncCA9IHRoaXMuZ2xvd1B1bHNlc1tpXTtcbiAgICAgIGdwLnBvcyArPSBkdCAqIDEuNDU7XG4gICAgICBncC5zdHJlbmd0aCA9IE1hdGgubWF4KDAsIDEgLSBncC5wb3MgKiAwLjY1KTtcbiAgICAgIGlmIChncC5wb3MgPiAxLjA4KSB7XG4gICAgICAgIHRoaXMuZ2xvd1B1bHNlcy5zcGxpY2UoaSwgMSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgdGhpcy5zdGVwUGFydGljbGVzKGR0KTtcbiAgICB0aGlzLnN0ZXBUb2FzdHMoZHQpO1xuXG4gICAgLy8gT24gdGl0bGUgc2NyZWVuLCBydW4gZ2VudGxlIGFtYmllbnQgY29udmV5b3IgcHJldmlld1xuICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3RpdGxlJykge1xuICAgICAgZm9yIChjb25zdCBwIG9mIHRoaXMucGFja2V0cykge1xuICAgICAgICBwLnByb2dyZXNzICs9IHAuc3BlZWQgKiBkdDtcbiAgICAgICAgcC5yb3RhdGlvbiArPSBkdCAqIDAuODtcbiAgICAgICAgaWYgKHAucHJvZ3Jlc3MgPiAxLjM1KSB7XG4gICAgICAgICAgcC5wcm9ncmVzcyA9IDA7XG4gICAgICAgICAgcC5yb3V0ZWQgPSAnbm9uZSc7XG4gICAgICAgIH0gZWxzZSBpZiAocC5wcm9ncmVzcyA+PSAxICYmIHAucm91dGVkID09PSAnbm9uZScpIHtcbiAgICAgICAgICBwLnJvdXRlZCA9IHRoaXMuZ2F0ZXNbcC5sYW5lXTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG5cbiAgICAvLyAxLiBGb3NzaWwgQ2xvY2sgY291bnRkb3duXG4gICAgbGV0IGNsb2NrUmF0ZSA9IDEuMDtcbiAgICBpZiAodGhpcy5ibG93b3V0QWN0aXZlKSBjbG9ja1JhdGUgKz0gMS4yNTtcbiAgICBpZiAodGhpcy5mYXRpZ3VlID49IDk1ICYmIHRoaXMucGhhc2UgPT09ICdncm93dGgnKSBjbG9ja1JhdGUgKz0gMS4yNTtcbiAgICB0aGlzLmZvc3NpbENsb2NrID0gTWF0aC5tYXgoMCwgdGhpcy5mb3NzaWxDbG9jayAtIGR0ICogY2xvY2tSYXRlKTtcblxuICAgIGlmICh0aGlzLmZvc3NpbENsb2NrIDw9IDApIHtcbiAgICAgIHRoaXMudHJpZ2dlckRvcm1hbmN5KCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgLy8gMi4gRm9sbGljbGUgUGhhc2UgZHluYW1pY3MgKEdyb3d0aCAvIFRyYW5zaXRpb24gLyBSZXN0KVxuICAgIGlmICh0aGlzLnBoYXNlID09PSAnZ3Jvd3RoJykge1xuICAgICAgaWYgKCF0aGlzLmJsb3dvdXRBY3RpdmUpIHtcbiAgICAgICAgLy8gRmF0aWd1ZSBidWlsZHMgZ3JhZHVhbGx5IHdoaWxlIGFjdGl2ZWx5IHdlYXZpbmdcbiAgICAgICAgdGhpcy5mYXRpZ3VlID0gTWF0aC5taW4oMTAwLCB0aGlzLmZhdGlndWUgKyBkdCAqIDQuMik7XG4gICAgICB9XG4gICAgICAvLyBOYXR1cmFsIHNsb3cgcHJlc3N1cmUgYmxlZWQgaWYgbm90IGJsb3duIG91dFxuICAgICAgaWYgKCF0aGlzLmJsb3dvdXRBY3RpdmUpIHtcbiAgICAgICAgdGhpcy5wcmVzc3VyZSA9IE1hdGgubWF4KDAsIHRoaXMucHJlc3N1cmUgLSBkdCAqIDIuNCk7XG4gICAgICB9XG4gICAgfSBlbHNlIGlmICh0aGlzLnBoYXNlID09PSAncmVzdCcpIHtcbiAgICAgIC8vIFJlc3QgcGhhc2UgcmFwaWRseSBjb29scyBmYXRpZ3VlIGFuZCBlYXNlcyBwcmVzc3VyZVxuICAgICAgdGhpcy5mYXRpZ3VlID0gTWF0aC5tYXgoMCwgdGhpcy5mYXRpZ3VlIC0gZHQgKiAyNCk7XG4gICAgICBpZiAoIXRoaXMuYmxvd291dEFjdGl2ZSkge1xuICAgICAgICB0aGlzLnByZXNzdXJlID0gTWF0aC5tYXgoMCwgdGhpcy5wcmVzc3VyZSAtIGR0ICogOCk7XG4gICAgICB9XG4gICAgICBpZiAodGhpcy5mYXRpZ3VlIDw9IDAuNSkge1xuICAgICAgICB0aGlzLmZhdGlndWUgPSAwO1xuICAgICAgfVxuICAgIH0gZWxzZSBpZiAodGhpcy5waGFzZSA9PT0gJ3RyYW5zaXRpb24nKSB7XG4gICAgICB0aGlzLnRyYW5zaXRpb25UaW1lciArPSBkdDtcbiAgICAgIHRoaXMuZmF0aWd1ZSA9IE1hdGgubWF4KDAsIHRoaXMuZmF0aWd1ZSAtIGR0ICogNik7XG4gICAgICBpZiAodGhpcy50cmFuc2l0aW9uVGltZXIgPj0gVFJBTlNJVElPTl9EVVJBVElPTikge1xuICAgICAgICB0aGlzLmZpbmlzaE9yZGVyVHJhbnNpdGlvbigpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIDMuIFBhY2tldCBTcGF3bmluZ1xuICAgIGNvbnN0IHNwZWVkU2NhbGUgPSAxICsgTWF0aC5taW4oMC42NSwgdGhpcy5vcmRlcnNDb21wbGV0ZWQgKiAwLjA2KTtcbiAgICB0aGlzLnNwYXduVGltZXIgLT0gZHQ7XG4gICAgaWYgKHRoaXMuc3Bhd25UaW1lciA8PSAwKSB7XG4gICAgICB0aGlzLnNwYXduTmV4dFdhdmUoKTtcbiAgICAgIHRoaXMuc3Bhd25UaW1lciA9IE1hdGgubWF4KDAuNzIsIDEuMzggLyBzcGVlZFNjYWxlKTtcbiAgICB9XG5cbiAgICAvLyA0LiBBZHZhbmNlIENvbnZleW9yIFBhY2tldHNcbiAgICBmb3IgKGxldCBpID0gdGhpcy5wYWNrZXRzLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCBwID0gdGhpcy5wYWNrZXRzW2ldO1xuICAgICAgcC5wcm9ncmVzcyArPSBwLnNwZWVkICogc3BlZWRTY2FsZSAqIGR0O1xuICAgICAgcC5yb3RhdGlvbiArPSBkdCAqIChwLmtpbmQgPT09ICdjbHVtcCcgPyAxLjggOiAwLjcpO1xuXG4gICAgICBpZiAocC5yb3V0ZWQgPT09ICdub25lJyAmJiBwLnByb2dyZXNzID49IDEpIHtcbiAgICAgICAgY29uc3QgbW9kZSA9IHRoaXMuZ2F0ZXNbcC5sYW5lXTtcbiAgICAgICAgcC5yb3V0ZWQgPSBtb2RlO1xuICAgICAgICBpZiAobW9kZSA9PT0gJ3ZlbnQnKSB7XG4gICAgICAgICAgdGhpcy5oYW5kbGVQYWNrZXRWZW50ZWQocCk7XG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgaWYgKHAucm91dGVkID09PSAnZmVlZCcgJiYgcC5wcm9ncmVzcyA+PSAxLjU1KSB7XG4gICAgICAgIHRoaXMuaGFuZGxlUGFja2V0RW50ZXJlZENoYW1iZXIocCk7XG4gICAgICAgIHAuYWxpdmUgPSBmYWxzZTtcbiAgICAgIH0gZWxzZSBpZiAocC5yb3V0ZWQgPT09ICd2ZW50JyAmJiBwLnByb2dyZXNzID49IDEuMzgpIHtcbiAgICAgICAgcC5hbGl2ZSA9IGZhbHNlO1xuICAgICAgfVxuXG4gICAgICBpZiAoIXAuYWxpdmUpIHtcbiAgICAgICAgdGhpcy5wYWNrZXRzLnNwbGljZShpLCAxKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICB0aGlzLnN5bmNIdWQoKTtcbiAgfVxuXG4gIHByaXZhdGUgc3Bhd25OZXh0V2F2ZSgpOiB2b2lkIHtcbiAgICBjb25zdCBsYW5lID0gTWF0aC5mbG9vcihNYXRoLnJhbmRvbSgpICogMykgYXMgMCB8IDEgfCAyO1xuICAgIGNvbnN0IGNsdW1wQ2hhbmNlID0gTWF0aC5taW4oMC4zMiwgMC4xNCArIHRoaXMub3JkZXJzQ29tcGxldGVkICogMC4wMik7XG5cbiAgICBsZXQga2luZDogUGFja2V0S2luZDtcbiAgICBpZiAobGFuZSA9PT0gMCkge1xuICAgICAga2luZCA9IE1hdGgucmFuZG9tKCkgPCBjbHVtcENoYW5jZSAqIDAuNyA/ICdjbHVtcCcgOiAna2VyYXRpbic7XG4gICAgfSBlbHNlIGlmIChsYW5lID09PSAxKSB7XG4gICAgICBraW5kID0gTWF0aC5yYW5kb20oKSA8IGNsdW1wQ2hhbmNlICogMC43ID8gJ2NsdW1wJyA6ICdzdWxmdXInO1xuICAgIH0gZWxzZSB7XG4gICAgICBjb25zdCByID0gTWF0aC5yYW5kb20oKTtcbiAgICAgIGlmIChyIDwgY2x1bXBDaGFuY2UgKyAwLjE0KSBraW5kID0gJ2NsdW1wJztcbiAgICAgIGVsc2UgaWYgKHIgPCAwLjY1KSBraW5kID0gJ2tlcmF0aW4nO1xuICAgICAgZWxzZSBraW5kID0gJ3N1bGZ1cic7XG4gICAgfVxuXG4gICAgdGhpcy5zcGF3blBhY2tldChsYW5lLCBraW5kKTtcbiAgfVxuXG4gIHByaXZhdGUgc3Bhd25QYWNrZXQobGFuZTogMCB8IDEgfCAyLCBraW5kOiBQYWNrZXRLaW5kKTogdm9pZCB7XG4gICAgLy8gQXZvaWQgb3ZlcmxhcHBpbmcgcGFja2V0cyBvbiB0aGUgc2FtZSBsYW5lIG5lYXIgc3Bhd25cbiAgICBjb25zdCB0b29DbG9zZSA9IHRoaXMucGFja2V0cy5zb21lKChwKSA9PiBwLmxhbmUgPT09IGxhbmUgJiYgcC5wcm9ncmVzcyA8IDAuMjQpO1xuICAgIGlmICh0b29DbG9zZSkgcmV0dXJuO1xuXG4gICAgdGhpcy5wYWNrZXRzLnB1c2goe1xuICAgICAgaWQ6IHRoaXMubmV4dFBhY2tldElkKyssXG4gICAgICBsYW5lLFxuICAgICAga2luZCxcbiAgICAgIHByb2dyZXNzOiAwLFxuICAgICAgcm91dGVkOiAnbm9uZScsXG4gICAgICB2ZW50T2Zmc2V0OiAwLFxuICAgICAgcm90YXRpb246IE1hdGgucmFuZG9tKCkgKiBNYXRoLlBJLFxuICAgICAgc3BlZWQ6IDAuMjggKyBNYXRoLnJhbmRvbSgpICogMC4wNCxcbiAgICAgIGFsaXZlOiB0cnVlLFxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBoYW5kbGVQYWNrZXRWZW50ZWQocDogQ29udmV5b3JQYWNrZXQpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnBsYXlQYWNrZXRWZW50KCk7XG4gICAgY29uc3QgZ3kgPSB0aGlzLmxheW91dC5sYW5lWXNbcC5sYW5lXTtcbiAgICBpZiAocC5raW5kID09PSAnY2x1bXAnKSB7XG4gICAgICAvLyBSZXdhcmQgY2xlYW4gY2xvZyB2ZW50aW5nIVxuICAgICAgdGhpcy5zY29yZSArPSAxMDtcbiAgICAgIHRoaXMuc3Bhd25NYXRyaXhQYXJ0aWNsZXModGhpcy5sYXlvdXQuZ2F0ZVggKyAxOCwgZ3kgKyAocC5sYW5lID09PSAwID8gLTI0IDogMjQpLCAnI2Y1Yjg0MScsIDUpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgaGFuZGxlUGFja2V0RW50ZXJlZENoYW1iZXIocDogQ29udmV5b3JQYWNrZXQpOiB2b2lkIHtcbiAgICBjb25zdCBjeCA9IHRoaXMubGF5b3V0LmNoYW1iZXJYO1xuICAgIGNvbnN0IGN5ID0gdGhpcy5sYXlvdXQuY2hhbWJlclk7XG5cbiAgICAvLyBDbHVtcHMgYWx3YXlzIHNwaWtlIHByZXNzdXJlIVxuICAgIGlmIChwLmtpbmQgPT09ICdjbHVtcCcpIHtcbiAgICAgIHRoaXMuYWRkUHJlc3N1cmUoMjgsICdDTE9HIElOVEFLRSEnKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICAvLyBJZiBibG93biBvdXQgb3IgcmVzdGluZywgaW5jb21pbmcgZmVlZCBjbG9ncyBnYXRlcyBhbmQgcmFpc2VzIHByZXNzdXJlXG4gICAgaWYgKHRoaXMuYmxvd291dEFjdGl2ZSkge1xuICAgICAgdGhpcy5hZGRQcmVzc3VyZSgxNSwgJ0dBVEUgSkFNTUVEIScpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGlmICh0aGlzLnBoYXNlID09PSAncmVzdCcpIHtcbiAgICAgIHRoaXMuYWRkUHJlc3N1cmUoMTgsICdSRVNUSU5HOiBWRU5UIEdBVEVTJyk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgaWYgKHRoaXMucGhhc2UgPT09ICd0cmFuc2l0aW9uJykge1xuICAgICAgLy8gQnJpZWYgZ3JhY2UgcGVyaW9kIGR1cmluZyB0cmFuc2l0aW9uIHNlYWxpbmdcbiAgICAgIHRoaXMuYWRkUHJlc3N1cmUoMTAsICdTRUFMSU5HLi4uJyk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgLy8gQWN0aXZlIEdST1dUSCB3ZWF2aW5nIVxuICAgIGNvbnN0IGdlb01hdGNoZWQgPSB0aGlzLmdlb21ldHJ5ID09PSB0aGlzLm9yZGVyLmdlb21ldHJ5O1xuICAgIGNvbnN0IGJvbmRNYXRjaGVkID0gdGhpcy5ib25kVGllciA9PT0gdGhpcy5vcmRlci5ib25kVGllcjtcblxuICAgIGlmIChwLmtpbmQgPT09ICdrZXJhdGluJykge1xuICAgICAgaWYgKHRoaXMua2VyYXRpbkNvdW50ID49IHRoaXMub3JkZXIucmVxdWlyZWRLZXJhdGluKSB7XG4gICAgICAgIHRoaXMuYWRkUHJlc3N1cmUoMjAsICdFWENFU1MgS0VSQVRJTiEnKTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKCFnZW9NYXRjaGVkKSB7XG4gICAgICAgIC8vIFdyb25nIGNyb3NzLXNlY3Rpb24gZ2VvbWV0cnkgY3JlYXRlcyBzbGlnaHQgYmFjay1wcmVzc3VyZSBhbmQgd2FybnMgZW5naW5lZXJcbiAgICAgICAgdGhpcy5hZGRQcmVzc3VyZSgxNCwgYFNFVCBESUU6ICR7Z2VvbWV0cnlMYWJlbCh0aGlzLm9yZGVyLmdlb21ldHJ5KX1gKTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuXG4gICAgICBjb25zdCBzdGVwR2FpbiA9IHRoaXMuZmF0aWd1ZSA+PSA5NSA/IDAuNSA6IDE7XG4gICAgICB0aGlzLmtlcmF0aW5Db3VudCA9IE1hdGgubWluKHRoaXMub3JkZXIucmVxdWlyZWRLZXJhdGluLCB0aGlzLmtlcmF0aW5Db3VudCArIHN0ZXBHYWluKTtcbiAgICAgIHRoaXMuc2NvcmUgKz0gMjA7XG4gICAgICB0aGlzLmNoYW1iZXJQdWxzZSA9IDAuNTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheVBhY2tldEludGFrZSgna2VyYXRpbicpO1xuICAgICAgdGhpcy5zcGF3bk1hdHJpeFBhcnRpY2xlcyh0aGlzLmxheW91dC5zdHJhbmRTdGFydFggKyAxMCwgY3ksICcjMzhkOWMwJywgNik7XG4gICAgICB0aGlzLmNoZWNrT3JkZXJSZWFkeSgpO1xuICAgIH0gZWxzZSBpZiAocC5raW5kID09PSAnc3VsZnVyJykge1xuICAgICAgaWYgKHRoaXMuc3VsZnVyQ291bnQgPj0gdGhpcy5vcmRlci5yZXF1aXJlZFN1bGZ1cikge1xuICAgICAgICB0aGlzLmFkZFByZXNzdXJlKDIwLCAnRVhDRVNTIFNVTEZVUiEnKTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKCFib25kTWF0Y2hlZCkge1xuICAgICAgICB0aGlzLmFkZFByZXNzdXJlKDE0LCBgU0VUIFMtUzogJHtib25kVGllckxhYmVsKHRoaXMub3JkZXIuYm9uZFRpZXIpfWApO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG5cbiAgICAgIHRoaXMuc3VsZnVyQ291bnQgKz0gMTtcbiAgICAgIHRoaXMuc2NvcmUgKz0gMzA7XG4gICAgICB0aGlzLmNoYW1iZXJQdWxzZSA9IDEuMDtcbiAgICAgIHRoaXMuc2hha2VBbW91bnQgPSBNYXRoLm1heCh0aGlzLnNoYWtlQW1vdW50LCAyLjIpO1xuXG4gICAgICAvLyBMb2NrIGEgdmlzaWJsZSBzdWxmdXIgZGlzdWxmaWRlIGJvbmQgYWxvbmcgdGhlIGJyYWlkZWQga2VyYXRpbiBzdHJhbmQhXG4gICAgICBjb25zdCBib25kVCA9IE1hdGgubWF4KFxuICAgICAgICAwLjEyLFxuICAgICAgICBNYXRoLm1pbigwLjk0LCB0aGlzLnN1bGZ1ckNvdW50IC8gKHRoaXMub3JkZXIucmVxdWlyZWRTdWxmdXIgKyAwLjM1KSksXG4gICAgICApO1xuICAgICAgdGhpcy5ib25kcy5wdXNoKHtcbiAgICAgICAgdDogYm9uZFQsXG4gICAgICAgIHRpZXI6IHRoaXMuYm9uZFRpZXIsXG4gICAgICAgIGZsYXNoOiAxLjAsXG4gICAgICB9KTtcblxuICAgICAgLy8gVHJpZ2dlciBHTE9XIFBVTFNFIGFsb25nIHRoZSBzdHJhbmRcbiAgICAgIHRoaXMuZ2xvd1B1bHNlcy5wdXNoKHtcbiAgICAgICAgcG9zOiAwLFxuICAgICAgICBjb2xvcjogdGhpcy5ib25kVGllciA9PT0gMyA/ICcjZjViODQxJyA6IHRoaXMuYm9uZFRpZXIgPT09IDIgPyAnI2E3OGJmYScgOiAnIzM4ZDljMCcsXG4gICAgICAgIHN0cmVuZ3RoOiAxLjAsXG4gICAgICB9KTtcblxuICAgICAgLy8gVHJpZ2dlciBNQVRSSVggU05BUCBnZW9tZXRyaWMgcGFydGljbGVzIG9mZiB0aGUgZnJlc2ggYm9uZFxuICAgICAgY29uc3QgbG9vbVcgPSB0aGlzLmxheW91dC5zdHJhbmRFbmRYIC0gdGhpcy5sYXlvdXQuc3RyYW5kU3RhcnRYO1xuICAgICAgY29uc3Qgc25hcFggPSB0aGlzLmxheW91dC5zdHJhbmRTdGFydFggKyBsb29tVyAqIDAuOTIgKiBNYXRoLm1heCgwLjE1LCB0aGlzLmdldEtlcmF0aW5SYXRpbygpKSAqIGJvbmRUO1xuICAgICAgdGhpcy5zcGF3bk1hdHJpeFBhcnRpY2xlcyhzbmFwWCwgY3ksICcjZjViODQxJywgMTApO1xuICAgICAgdGhpcy5zcGF3bk1hdHJpeFBhcnRpY2xlcyhzbmFwWCwgY3ksICcjYTc4YmZhJywgNSk7XG5cbiAgICAgIC8vIFRyaWdnZXIgREVFUCBUSFJVTSBhdWRpbyByZXNvbmFuY2VcbiAgICAgIHRoaXMuYXVkaW8ucGxheUJvbmRMb2NrKHRoaXMuYm9uZFRpZXIpO1xuICAgICAgbmF2aWdhdG9yLnZpYnJhdGU/LigxMik7XG5cbiAgICAgIHRoaXMuYWRkVG9hc3Qoc25hcFgsIGN5IC0gMjYsICdTLVMgQk9ORCBMT0NLRUQnLCAnI2Y1Yjg0MScpO1xuICAgICAgdGhpcy5jaGVja09yZGVyUmVhZHkoKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGFkZFByZXNzdXJlKGFtb3VudDogbnVtYmVyLCByZWFzb246IHN0cmluZyk6IHZvaWQge1xuICAgIHRoaXMucHJlc3N1cmUgPSBNYXRoLm1pbigxMDAsIHRoaXMucHJlc3N1cmUgKyBhbW91bnQpO1xuICAgIHRoaXMuc2hha2VBbW91bnQgPSBNYXRoLm1heCh0aGlzLnNoYWtlQW1vdW50LCAzLjIpO1xuICAgIHRoaXMuYWRkVG9hc3QodGhpcy5sYXlvdXQuY2hhbWJlclgsIHRoaXMubGF5b3V0LmNoYW1iZXJZIC0gMjQsIHJlYXNvbiwgJyNmMjVmNWMnKTtcblxuICAgIGlmICh0aGlzLnByZXNzdXJlID49IDEwMCAmJiAhdGhpcy5ibG93b3V0QWN0aXZlKSB7XG4gICAgICB0aGlzLmJsb3dvdXRBY3RpdmUgPSB0cnVlO1xuICAgICAgdGhpcy5zaGFrZUFtb3VudCA9IDg7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlCbG93b3V0KCk7XG4gICAgICB0aGlzLnNwYXduTWF0cml4UGFydGljbGVzKHRoaXMubGF5b3V0LmNoYW1iZXJYLCB0aGlzLmxheW91dC5jaGFtYmVyWSwgJyNmMjVmNWMnLCAxOCk7XG4gICAgICBuYXZpZ2F0b3IudmlicmF0ZT8uKFszMCwgNDAsIDMwXSk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheVByZXNzdXJlV2FybigpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgY2hlY2tPcmRlclJlYWR5KCk6IHZvaWQge1xuICAgIGlmIChcbiAgICAgIHRoaXMua2VyYXRpbkNvdW50ID49IHRoaXMub3JkZXIucmVxdWlyZWRLZXJhdGluICYmXG4gICAgICB0aGlzLnN1bGZ1ckNvdW50ID49IHRoaXMub3JkZXIucmVxdWlyZWRTdWxmdXIgJiZcbiAgICAgIHRoaXMucGhhc2UgPT09ICdncm93dGgnXG4gICAgKSB7XG4gICAgICAvLyBFbnRlciBUUkFOU0lUSU9OIChDYXRhZ2VuKSBwaGFzZSB0byBzZWFsICYgZGV0YWNoIHRoZSBjb21wbGV0ZWQga2VyYXRpbiBhcm1vciFcbiAgICAgIHRoaXMucGhhc2UgPSAndHJhbnNpdGlvbic7XG4gICAgICB0aGlzLnRyYW5zaXRpb25UaW1lciA9IDA7XG4gICAgICB0aGlzLmdsb3dQdWxzZXMucHVzaCh7IHBvczogMCwgY29sb3I6ICcjZmZmZmZmJywgc3RyZW5ndGg6IDEuMiB9KTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheU9yZGVyQ29tcGxldGUoKTtcbiAgICAgIGNvbnN0IG1pZFggPSAodGhpcy5sYXlvdXQuc3RyYW5kU3RhcnRYICsgdGhpcy5sYXlvdXQuc3RyYW5kRW5kWCkgKiAwLjU7XG4gICAgICB0aGlzLnNwYXduTWF0cml4UGFydGljbGVzKG1pZFgsIHRoaXMubGF5b3V0LmNoYW1iZXJZLCAnIzM4ZDljMCcsIDE0KTtcbiAgICAgIHRoaXMuc3Bhd25NYXRyaXhQYXJ0aWNsZXMobWlkWCwgdGhpcy5sYXlvdXQuY2hhbWJlclksICcjZjViODQxJywgMTIpO1xuICAgICAgdGhpcy5hZGRUb2FzdChcbiAgICAgICAgbWlkWCxcbiAgICAgICAgdGhpcy5sYXlvdXQuY2hhbWJlclkgLSAzNixcbiAgICAgICAgYCR7dGhpcy5vcmRlci5uYW1lfSBDT01QTEVURSEgKyR7dGhpcy5vcmRlci5zY29yZVZhbHVlfWAsXG4gICAgICAgICcjNGFkZTgwJyxcbiAgICAgICk7XG4gICAgICB0aGlzLnN5bmNIdWQoKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGZpbmlzaE9yZGVyVHJhbnNpdGlvbigpOiB2b2lkIHtcbiAgICB0aGlzLm9yZGVyc0NvbXBsZXRlZCArPSAxO1xuICAgIHRoaXMuc2NvcmUgKz0gdGhpcy5vcmRlci5zY29yZVZhbHVlO1xuICAgIHRoaXMuZm9zc2lsQ2xvY2sgPSBNYXRoLm1pbigxMjAsIHRoaXMuZm9zc2lsQ2xvY2sgKyB0aGlzLm9yZGVyLnRpbWVCb251cyk7XG4gICAgdGhpcy5wZXJzaXN0SGlnaFNjb3JlKCk7XG5cbiAgICB0aGlzLmFkZFRvYXN0KFxuICAgICAgdGhpcy5sYXlvdXQuY2hhbWJlclgsXG4gICAgICB0aGlzLmxheW91dC5jaGFtYmVyWSAtIHRoaXMubGF5b3V0LmNoYW1iZXJSIC0gMzYsXG4gICAgICBgKyR7dGhpcy5vcmRlci50aW1lQm9udXN9cyBGT1NTSUwgQ0xPQ0tgLFxuICAgICAgJyMzOGQ5YzAnLFxuICAgICk7XG5cbiAgICAvLyBBZHZhbmNlIHRvIG5leHQgYXJtb3Igb3JkZXJcbiAgICB0aGlzLm9yZGVyID0gY3JlYXRlT3JkZXJGb3JJbmRleCh0aGlzLm9yZGVyc0NvbXBsZXRlZCk7XG4gICAgdGhpcy5rZXJhdGluQ291bnQgPSAwO1xuICAgIHRoaXMuc3VsZnVyQ291bnQgPSAwO1xuICAgIHRoaXMuYm9uZHMgPSBbXTtcbiAgICB0aGlzLnBoYXNlID0gJ2dyb3d0aCc7XG4gICAgdGhpcy50cmFuc2l0aW9uVGltZXIgPSAwO1xuICAgIHRoaXMuYXVkaW8ucGxheVBoYXNlQ2hhbmdlKCdncm93dGgnKTtcbiAgICB0aGlzLnN5bmNIdWQoKTtcbiAgfVxuXG4gIHByaXZhdGUgdHJpZ2dlckRvcm1hbmN5KCk6IHZvaWQge1xuICAgIHRoaXMuc2NyZWVuID0gJ2dhbWVvdmVyJztcbiAgICB0aGlzLnBlcnNpc3RIaWdoU2NvcmUoKTtcbiAgICB0aGlzLmF1ZGlvLnBsYXlEb3JtYW5jeSgpO1xuICAgIHRoaXMuZWxHb1Njb3JlLnRleHRDb250ZW50ID0gU3RyaW5nKHRoaXMuc2NvcmUpO1xuICAgIHRoaXMuZWxHb09yZGVycy50ZXh0Q29udGVudCA9IFN0cmluZyh0aGlzLm9yZGVyc0NvbXBsZXRlZCk7XG4gICAgdGhpcy5lbEdvQmVzdC50ZXh0Q29udGVudCA9IFN0cmluZyh0aGlzLmhpZ2hTY29yZSk7XG4gICAgdGhpcy5lbEh1ZExheWVyLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMuZWxHYW1lT3Zlck92ZXJsYXkuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgdGhpcy5zeW5jSHVkKCk7XG4gIH1cblxuICBwcml2YXRlIHNwYXduTWF0cml4UGFydGljbGVzKHg6IG51bWJlciwgeTogbnVtYmVyLCBjb2xvcjogc3RyaW5nLCBjb3VudDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3Qgc2hhcGVzOiBNYXRyaXhQYXJ0aWNsZVsnc2hhcGUnXVtdID0gWydkaWFtb25kJywgJ3RyaWFuZ2xlJywgJ2hleCcsICdyaW5nJ107XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBjb3VudDsgaSsrKSB7XG4gICAgICBpZiAodGhpcy5wYXJ0aWNsZXMubGVuZ3RoID49IE1BWF9QQVJUSUNMRVMpIHtcbiAgICAgICAgdGhpcy5wYXJ0aWNsZXMuc2hpZnQoKTtcbiAgICAgIH1cbiAgICAgIGNvbnN0IGFuZ2xlID0gKE1hdGguUEkgKiAyICogaSkgLyBjb3VudCArIChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDAuNTtcbiAgICAgIGNvbnN0IHNwZWVkID0gNDUgKyBNYXRoLnJhbmRvbSgpICogMTE1O1xuICAgICAgY29uc3QgbWF4TGlmZSA9IDAuMzUgKyBNYXRoLnJhbmRvbSgpICogMC4zNTtcbiAgICAgIHRoaXMucGFydGljbGVzLnB1c2goe1xuICAgICAgICB4LFxuICAgICAgICB5LFxuICAgICAgICB2eDogTWF0aC5jb3MoYW5nbGUpICogc3BlZWQsXG4gICAgICAgIHZ5OiBNYXRoLnNpbihhbmdsZSkgKiBzcGVlZCxcbiAgICAgICAgc2l6ZTogMy41ICsgTWF0aC5yYW5kb20oKSAqIDQsXG4gICAgICAgIHJvdGF0aW9uOiBNYXRoLnJhbmRvbSgpICogTWF0aC5QSSAqIDIsXG4gICAgICAgIHZSb3Q6IChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDgsXG4gICAgICAgIGxpZmU6IG1heExpZmUsXG4gICAgICAgIG1heExpZmUsXG4gICAgICAgIGNvbG9yLFxuICAgICAgICBzaGFwZTogc2hhcGVzW2kgJSBzaGFwZXMubGVuZ3RoXSxcbiAgICAgIH0pO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgc3RlcFBhcnRpY2xlcyhkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgZm9yIChsZXQgaSA9IHRoaXMucGFydGljbGVzLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCBwdCA9IHRoaXMucGFydGljbGVzW2ldO1xuICAgICAgcHQueCArPSBwdC52eCAqIGR0O1xuICAgICAgcHQueSArPSBwdC52eSAqIGR0O1xuICAgICAgcHQudnggKj0gTWF0aC5wb3coMC4wOCwgZHQpO1xuICAgICAgcHQudnkgKj0gTWF0aC5wb3coMC4wOCwgZHQpO1xuICAgICAgcHQucm90YXRpb24gKz0gcHQudlJvdCAqIGR0O1xuICAgICAgcHQubGlmZSAtPSBkdDtcbiAgICAgIGlmIChwdC5saWZlIDw9IDApIHtcbiAgICAgICAgdGhpcy5wYXJ0aWNsZXMuc3BsaWNlKGksIDEpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgYWRkVG9hc3QoeDogbnVtYmVyLCB5OiBudW1iZXIsIHRleHQ6IHN0cmluZywgY29sb3I6IHN0cmluZyk6IHZvaWQge1xuICAgIGlmICh0aGlzLnRvYXN0cy5sZW5ndGggPiA2KSB0aGlzLnRvYXN0cy5zaGlmdCgpO1xuICAgIHRoaXMudG9hc3RzLnB1c2goe1xuICAgICAgeCxcbiAgICAgIHksXG4gICAgICB2eTogLTI2LFxuICAgICAgdGV4dCxcbiAgICAgIGNvbG9yLFxuICAgICAgbGlmZTogMS4yNSxcbiAgICAgIG1heExpZmU6IDEuMjUsXG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIHN0ZXBUb2FzdHMoZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGZvciAobGV0IGkgPSB0aGlzLnRvYXN0cy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3QgdCA9IHRoaXMudG9hc3RzW2ldO1xuICAgICAgdC55ICs9IHQudnkgKiBkdDtcbiAgICAgIHQubGlmZSAtPSBkdDtcbiAgICAgIGlmICh0LmxpZmUgPD0gMCkge1xuICAgICAgICB0aGlzLnRvYXN0cy5zcGxpY2UoaSwgMSk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBnZXRLZXJhdGluUmF0aW8oKTogbnVtYmVyIHtcbiAgICBpZiAodGhpcy5vcmRlci5yZXF1aXJlZEtlcmF0aW4gPD0gMCkgcmV0dXJuIDA7XG4gICAgcmV0dXJuIE1hdGgubWluKDEsIHRoaXMua2VyYXRpbkNvdW50IC8gdGhpcy5vcmRlci5yZXF1aXJlZEtlcmF0aW4pO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXIoKTogdm9pZCB7XG4gICAgY29uc3Qgc25hcDogUmVuZGVyU25hcHNob3QgPSB7XG4gICAgICB0aW1lOiB0aGlzLnRpbWUsXG4gICAgICBjb252ZXlvck9mZnNldDogdGhpcy5jb252ZXlvck9mZnNldCxcbiAgICAgIGdhdGVzOiB0aGlzLmdhdGVzLFxuICAgICAgZ2F0ZUFuaW06IHRoaXMuZ2F0ZUFuaW0sXG4gICAgICBwYWNrZXRzOiB0aGlzLnBhY2tldHMsXG4gICAgICBnZW9tZXRyeTogdGhpcy5nZW9tZXRyeSxcbiAgICAgIGdlb01vcnBoOiB0aGlzLmdlb01vcnBoLFxuICAgICAgYm9uZFRpZXI6IHRoaXMuYm9uZFRpZXIsXG4gICAgICBwaGFzZTogdGhpcy5waGFzZSxcbiAgICAgIHRyYW5zaXRpb25Qcm9ncmVzczogTWF0aC5taW4oMSwgdGhpcy50cmFuc2l0aW9uVGltZXIgLyBUUkFOU0lUSU9OX0RVUkFUSU9OKSxcbiAgICAgIHByZXNzdXJlOiB0aGlzLnByZXNzdXJlLFxuICAgICAgYmxvd291dEFjdGl2ZTogdGhpcy5ibG93b3V0QWN0aXZlLFxuICAgICAgZmF0aWd1ZTogdGhpcy5mYXRpZ3VlLFxuICAgICAga2VyYXRpblJhdGlvOiB0aGlzLmdldEtlcmF0aW5SYXRpbygpLFxuICAgICAgc3VsZnVyQ291bnQ6IHRoaXMuc3VsZnVyQ291bnQsXG4gICAgICBzdWxmdXJSZXF1aXJlZDogdGhpcy5vcmRlci5yZXF1aXJlZFN1bGZ1cixcbiAgICAgIG9yZGVyOiB0aGlzLm9yZGVyLFxuICAgICAgYm9uZHM6IHRoaXMuYm9uZHMsXG4gICAgICBnbG93UHVsc2VzOiB0aGlzLmdsb3dQdWxzZXMsXG4gICAgICBwYXJ0aWNsZXM6IHRoaXMucGFydGljbGVzLFxuICAgICAgdG9hc3RzOiB0aGlzLnRvYXN0cyxcbiAgICAgIGNoYW1iZXJQdWxzZTogdGhpcy5jaGFtYmVyUHVsc2UsXG4gICAgICBzaGFrZUFtb3VudDogdGhpcy5zaGFrZUFtb3VudCxcbiAgICAgIGhvdmVyZWRHYXRlOiB0aGlzLmhvdmVyZWRHYXRlLFxuICAgIH07XG5cbiAgICB0aGlzLmN0eC5zYXZlKCk7XG4gICAgdGhpcy5jdHguc2V0VHJhbnNmb3JtKHRoaXMuZHByLCAwLCAwLCB0aGlzLmRwciwgMCwgMCk7XG4gICAgdGhpcy5yZW5kZXJlci5yZW5kZXIodGhpcy5jdHgsIHRoaXMubGF5b3V0LCBzbmFwKTtcbiAgICB0aGlzLmN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIHN5bmNIdWQoKTogdm9pZCB7XG4gICAgdGhpcy5lbFNjb3JlLnRleHRDb250ZW50ID0gU3RyaW5nKHRoaXMuc2NvcmUpO1xuICAgIHRoaXMuZWxPcmRlcnMudGV4dENvbnRlbnQgPSBTdHJpbmcodGhpcy5vcmRlcnNDb21wbGV0ZWQpO1xuICAgIHRoaXMuZWxCZXN0LnRleHRDb250ZW50ID0gU3RyaW5nKE1hdGgubWF4KHRoaXMuaGlnaFNjb3JlLCB0aGlzLnNjb3JlKSk7XG5cbiAgICB0aGlzLmVsQ2xvY2sudGV4dENvbnRlbnQgPSBgJHt0aGlzLmZvc3NpbENsb2NrLnRvRml4ZWQoMSl9c2A7XG4gICAgdGhpcy5lbENsb2NrLmNsYXNzTGlzdC5yZW1vdmUoJ3dhcm4nLCAnY3JpdCcpO1xuICAgIGlmICh0aGlzLmZvc3NpbENsb2NrIDw9IDE1KSB7XG4gICAgICB0aGlzLmVsQ2xvY2suY2xhc3NMaXN0LmFkZCgnY3JpdCcpO1xuICAgIH0gZWxzZSBpZiAodGhpcy5mb3NzaWxDbG9jayA8PSAzMCkge1xuICAgICAgdGhpcy5lbENsb2NrLmNsYXNzTGlzdC5hZGQoJ3dhcm4nKTtcbiAgICB9XG5cbiAgICB0aGlzLmVsT3JkZXJOYW1lLnRleHRDb250ZW50ID0gdGhpcy5vcmRlci5uYW1lO1xuXG4gICAgY29uc3QgZ2VvTWF0Y2ggPSB0aGlzLmdlb21ldHJ5ID09PSB0aGlzLm9yZGVyLmdlb21ldHJ5O1xuICAgIHRoaXMuZWxTcGVjR2VvLnRleHRDb250ZW50ID0gYERJRTogJHtnZW9tZXRyeUxhYmVsKHRoaXMub3JkZXIuZ2VvbWV0cnkpfWA7XG4gICAgdGhpcy5lbFNwZWNHZW8uY2xhc3NOYW1lID0gYHNwZWMtcGlsbCAke2dlb01hdGNoID8gJ21hdGNoZWQnIDogJ21pc21hdGNoJ31gO1xuXG4gICAgY29uc3QgYm9uZE1hdGNoID0gdGhpcy5ib25kVGllciA9PT0gdGhpcy5vcmRlci5ib25kVGllcjtcbiAgICB0aGlzLmVsU3BlY0JvbmQudGV4dENvbnRlbnQgPSBgUy1TOiAke2JvbmRUaWVyTGFiZWwodGhpcy5vcmRlci5ib25kVGllcil9ICgke3RoaXMuc3VsZnVyQ291bnR9LyR7dGhpcy5vcmRlci5yZXF1aXJlZFN1bGZ1cn0pYDtcbiAgICB0aGlzLmVsU3BlY0JvbmQuY2xhc3NOYW1lID0gYHNwZWMtcGlsbCAke2JvbmRNYXRjaCAmJiB0aGlzLnN1bGZ1ckNvdW50ID49IHRoaXMub3JkZXIucmVxdWlyZWRTdWxmdXIgPyAnbWF0Y2hlZCcgOiBib25kTWF0Y2ggPyAnJyA6ICdtaXNtYXRjaCd9YDtcblxuICAgIGNvbnN0IGxlblBjdCA9IE1hdGgucm91bmQodGhpcy5nZXRLZXJhdGluUmF0aW8oKSAqIDEwMCk7XG4gICAgdGhpcy5lbFNwZWNMZW4udGV4dENvbnRlbnQgPSBgTEVOOiAke2xlblBjdH0lYDtcbiAgICB0aGlzLmVsU3BlY0xlbi5jbGFzc05hbWUgPSBgc3BlYy1waWxsICR7bGVuUGN0ID49IDEwMCA/ICdtYXRjaGVkJyA6ICcnfWA7XG5cbiAgICAvLyBDb25zb2xlIGFjdGl2ZSBzdGF0ZXNcbiAgICAoT2JqZWN0LmtleXModGhpcy5nZW9CdXR0b25zKSBhcyBHZW9tZXRyeVR5cGVbXSkuZm9yRWFjaCgoZ2VvKSA9PiB7XG4gICAgICB0aGlzLmdlb0J1dHRvbnNbZ2VvXS5jbGFzc0xpc3QudG9nZ2xlKCdhY3RpdmUnLCB0aGlzLmdlb21ldHJ5ID09PSBnZW8pO1xuICAgIH0pO1xuICAgIChbMSwgMiwgM10gYXMgQm9uZFRpZXJbXSkuZm9yRWFjaCgodGllcikgPT4ge1xuICAgICAgdGhpcy5ib25kQnV0dG9uc1t0aWVyXS5jbGFzc0xpc3QudG9nZ2xlKCdhY3RpdmUtc3VsZnVyJywgdGhpcy5ib25kVGllciA9PT0gdGllcik7XG4gICAgfSk7XG5cbiAgICB0aGlzLmVsQnRuUGhhc2UuY2xhc3NMaXN0LnRvZ2dsZSgnYWN0aXZlLXJlc3QnLCB0aGlzLnBoYXNlID09PSAncmVzdCcpO1xuICAgIHRoaXMuZWxCdG5QaGFzZUxhYmVsLnRleHRDb250ZW50ID0gdGhpcy5waGFzZSA9PT0gJ3Jlc3QnID8gJ0dST1cnIDogJ1JFU1QnO1xuXG4gICAgdGhpcy5lbEJ0bkZsdXNoLmNsYXNzTGlzdC50b2dnbGUoJ2FsZXJ0LWJ0bicsIHRoaXMuYmxvd291dEFjdGl2ZSB8fCB0aGlzLnByZXNzdXJlID49IDc1KTtcbiAgICB0aGlzLmVsQnRuRmx1c2hMYWJlbC50ZXh0Q29udGVudCA9IHRoaXMuYmxvd291dEFjdGl2ZSA/ICdVTkNMT0chJyA6ICdGTFVTSCc7XG5cbiAgICB0aGlzLmVsQnRuTXV0ZS50ZXh0Q29udGVudCA9IHRoaXMuYXVkaW8uaXNNdXRlZCgpID8gJ1NGWCBPRkYnIDogJ1NGWCBPTic7XG4gIH1cblxuICBnZXRFeHBvc2VkU3RhdGUoKTogRXhwb3NlZEdhbWVTdGF0ZSB7XG4gICAgcmV0dXJuIHtcbiAgICAgIHNjcmVlbjogdGhpcy5zY3JlZW4sXG4gICAgICBzY29yZTogdGhpcy5zY29yZSxcbiAgICAgIGhpZ2hTY29yZTogdGhpcy5oaWdoU2NvcmUsXG4gICAgICBvcmRlcnNDb21wbGV0ZWQ6IHRoaXMub3JkZXJzQ29tcGxldGVkLFxuICAgICAgbGl2ZXM6IHRoaXMuYmxvd291dEFjdGl2ZSA/IDAgOiAxLFxuICAgICAgZm9zc2lsQ2xvY2s6IE51bWJlcih0aGlzLmZvc3NpbENsb2NrLnRvRml4ZWQoMikpLFxuICAgICAgcHJlc3N1cmU6IE1hdGgucm91bmQodGhpcy5wcmVzc3VyZSksXG4gICAgICBibG93b3V0QWN0aXZlOiB0aGlzLmJsb3dvdXRBY3RpdmUsXG4gICAgICBmYXRpZ3VlOiBNYXRoLnJvdW5kKHRoaXMuZmF0aWd1ZSksXG4gICAgICBwaGFzZTogdGhpcy5waGFzZSxcbiAgICAgIGdlb21ldHJ5OiB0aGlzLmdlb21ldHJ5LFxuICAgICAgYm9uZFRpZXI6IHRoaXMuYm9uZFRpZXIsXG4gICAgICBnYXRlczogWy4uLnRoaXMuZ2F0ZXNdIGFzIFtHYXRlTW9kZSwgR2F0ZU1vZGUsIEdhdGVNb2RlXSxcbiAgICAgIG9yZGVyTmFtZTogdGhpcy5vcmRlci5uYW1lLFxuICAgICAga2VyYXRpblByb2dyZXNzOiBOdW1iZXIodGhpcy5nZXRLZXJhdGluUmF0aW8oKS50b0ZpeGVkKDIpKSxcbiAgICAgIHN1bGZ1clByb2dyZXNzOiBOdW1iZXIoXG4gICAgICAgICh0aGlzLm9yZGVyLnJlcXVpcmVkU3VsZnVyID4gMCA/IHRoaXMuc3VsZnVyQ291bnQgLyB0aGlzLm9yZGVyLnJlcXVpcmVkU3VsZnVyIDogMCkudG9GaXhlZCgyKSxcbiAgICAgICksXG4gICAgICBwbGF5ZXI6IHtcbiAgICAgICAgZ2VvbWV0cnk6IHRoaXMuZ2VvbWV0cnksXG4gICAgICAgIGJvbmRUaWVyOiB0aGlzLmJvbmRUaWVyLFxuICAgICAgICBwaGFzZTogdGhpcy5waGFzZSxcbiAgICAgIH0sXG4gICAgfTtcbiAgfVxuXG4gIHByaXZhdGUgYmluZEV2ZW50cygpOiB2b2lkIHtcbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigncmVzaXplJywgdGhpcy5vblJlc2l6ZSk7XG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCB0aGlzLm9uS2V5RG93bik7XG5cbiAgICAvLyBUb3VjaC1hd2FyZSBoaW50IGNvcHkgb24gdGl0bGUgc2NyZWVuXG4gICAgaWYgKHdpbmRvdy5tYXRjaE1lZGlhKCcocG9pbnRlcjogY29hcnNlKScpLm1hdGNoZXMpIHtcbiAgICAgIGNvbnN0IGhpbnRHYXRlcyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdoaW50LWdhdGVzJyk7XG4gICAgICBpZiAoaGludEdhdGVzKSB7XG4gICAgICAgIGhpbnRHYXRlcy50ZXh0Q29udGVudCA9ICdUYXAgZ2F0ZXMgb24gdGhlIGxlZnQgdG8gRkVFRCBwcm90ZWlucyBvciBWRU5UIGNsb2dzICYgcHJldmVudCBibG93b3V0Lic7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gU3RhcnQgJiBSZXN0YXJ0IENUQXNcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXN0YXJ0Jyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5zdGFydEdhbWUoKSk7XG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1yZXN0YXJ0Jyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5zdGFydEdhbWUoKSk7XG5cbiAgICAvLyBNdXRlIHRvZ2dsZVxuICAgIHRoaXMuZWxCdG5NdXRlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby50b2dnbGVNdXRlKCk7XG4gICAgICB0aGlzLnN5bmNIdWQoKTtcbiAgICB9KTtcblxuICAgIC8vIEdlb21ldHJ5IGJ1dHRvbnNcbiAgICAoT2JqZWN0LmtleXModGhpcy5nZW9CdXR0b25zKSBhcyBHZW9tZXRyeVR5cGVbXSkuZm9yRWFjaCgoZ2VvKSA9PiB7XG4gICAgICB0aGlzLmdlb0J1dHRvbnNbZ2VvXS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuc2V0R2VvbWV0cnkoZ2VvKSk7XG4gICAgfSk7XG5cbiAgICAvLyBTdWxmdXIgYm9uZCBzdHJlbmd0aCBidXR0b25zXG4gICAgKFsxLCAyLCAzXSBhcyBCb25kVGllcltdKS5mb3JFYWNoKCh0aWVyKSA9PiB7XG4gICAgICB0aGlzLmJvbmRCdXR0b25zW3RpZXJdLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5zZXRCb25kVGllcih0aWVyKSk7XG4gICAgfSk7XG5cbiAgICAvLyBQaGFzZSAmIEZsdXNoIGJ1dHRvbnNcbiAgICB0aGlzLmVsQnRuUGhhc2UuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLnRvZ2dsZVJlc3QoKSk7XG4gICAgdGhpcy5lbEJ0bkZsdXNoLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5mbHVzaFByZXNzdXJlKCkpO1xuXG4gICAgLy8gRGlyZWN0IGNhbnZhcyBwb2ludGVyIGludGVyYWN0aW9ucyAoZ2F0ZXMgJiBjaGFtYmVyKVxuICAgIHRoaXMuY2FudmFzLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgKGUpID0+IHtcbiAgICAgIGNvbnN0IHJlY3QgPSB0aGlzLmNhbnZhcy5nZXRCb3VuZGluZ0NsaWVudFJlY3QoKTtcbiAgICAgIGNvbnN0IHggPSBlLmNsaWVudFggLSByZWN0LmxlZnQ7XG4gICAgICBjb25zdCB5ID0gZS5jbGllbnRZIC0gcmVjdC50b3A7XG4gICAgICB0aGlzLmhhbmRsZUNhbnZhc1RhcCh4LCB5KTtcbiAgICB9KTtcblxuICAgIHRoaXMuY2FudmFzLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJtb3ZlJywgKGUpID0+IHtcbiAgICAgIGNvbnN0IHJlY3QgPSB0aGlzLmNhbnZhcy5nZXRCb3VuZGluZ0NsaWVudFJlY3QoKTtcbiAgICAgIGNvbnN0IHggPSBlLmNsaWVudFggLSByZWN0LmxlZnQ7XG4gICAgICBjb25zdCB5ID0gZS5jbGllbnRZIC0gcmVjdC50b3A7XG4gICAgICB0aGlzLmhvdmVyZWRHYXRlID0gdGhpcy5oaXRUZXN0R2F0ZSh4LCB5KTtcbiAgICAgIHRoaXMuY2FudmFzLnN0eWxlLmN1cnNvciA9IHRoaXMuaG92ZXJlZEdhdGUgPj0gMCA/ICdwb2ludGVyJyA6ICdkZWZhdWx0JztcbiAgICB9KTtcblxuICAgIHRoaXMuY2FudmFzLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJsZWF2ZScsICgpID0+IHtcbiAgICAgIHRoaXMuaG92ZXJlZEdhdGUgPSAtMTtcbiAgICAgIHRoaXMuY2FudmFzLnN0eWxlLmN1cnNvciA9ICdkZWZhdWx0JztcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgaGl0VGVzdEdhdGUoeDogbnVtYmVyLCB5OiBudW1iZXIpOiBudW1iZXIge1xuICAgIGZvciAobGV0IGxhbmUgPSAwOyBsYW5lIDwgMzsgbGFuZSsrKSB7XG4gICAgICBjb25zdCBkeCA9IHggLSB0aGlzLmxheW91dC5nYXRlWDtcbiAgICAgIGNvbnN0IGR5ID0geSAtIHRoaXMubGF5b3V0LmxhbmVZc1tsYW5lXTtcbiAgICAgIGlmIChNYXRoLmh5cG90KGR4LCBkeSkgPD0gdGhpcy5sYXlvdXQuZ2F0ZUhpdFJhZGl1cyArIDEwKSB7XG4gICAgICAgIHJldHVybiBsYW5lO1xuICAgICAgfVxuICAgIH1cbiAgICByZXR1cm4gLTE7XG4gIH1cblxuICBwcml2YXRlIGhhbmRsZUNhbnZhc1RhcCh4OiBudW1iZXIsIHk6IG51bWJlcik6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG5cbiAgICBjb25zdCBnYXRlSWR4ID0gdGhpcy5oaXRUZXN0R2F0ZSh4LCB5KTtcbiAgICBpZiAoZ2F0ZUlkeCA+PSAwKSB7XG4gICAgICB0aGlzLnRvZ2dsZUdhdGUoZ2F0ZUlkeCBhcyAwIHwgMSB8IDIpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIC8vIFRhcHBpbmcgdGhlIGNlbnRyYWwgY2hhbWJlciBmbHVzaGVzIGJsb3dvdXQgb3IgY3ljbGVzIGdlb21ldHJ5XG4gICAgY29uc3QgZGlzdENoYW1iZXIgPSBNYXRoLmh5cG90KHggLSB0aGlzLmxheW91dC5jaGFtYmVyWCwgeSAtIHRoaXMubGF5b3V0LmNoYW1iZXJZKTtcbiAgICBpZiAoZGlzdENoYW1iZXIgPD0gdGhpcy5sYXlvdXQuY2hhbWJlclIgKyAxOCkge1xuICAgICAgaWYgKHRoaXMuYmxvd291dEFjdGl2ZSkge1xuICAgICAgICB0aGlzLmZsdXNoUHJlc3N1cmUoKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGNvbnN0IG5leHQ6IEdlb21ldHJ5VHlwZSA9XG4gICAgICAgICAgdGhpcy5nZW9tZXRyeSA9PT0gJ2NpcmNsZScgPyAnb3ZhbCcgOiB0aGlzLmdlb21ldHJ5ID09PSAnb3ZhbCcgPyAna2lkbmV5JyA6ICdjaXJjbGUnO1xuICAgICAgICB0aGlzLnNldEdlb21ldHJ5KG5leHQpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgcmVhZG9ubHkgb25SZXNpemUgPSAoKTogdm9pZCA9PiB7XG4gICAgdGhpcy5oYW5kbGVSZXNpemUoKTtcbiAgfTtcblxuICBwcml2YXRlIGhhbmRsZVJlc2l6ZSgpOiB2b2lkIHtcbiAgICBjb25zdCB3ID0gTWF0aC5tYXgoMzIwLCB3aW5kb3cuaW5uZXJXaWR0aCk7XG4gICAgY29uc3QgaCA9IE1hdGgubWF4KDI0MCwgd2luZG93LmlubmVySGVpZ2h0KTtcbiAgICB0aGlzLmRwciA9IE1hdGgubWluKHdpbmRvdy5kZXZpY2VQaXhlbFJhdGlvIHx8IDEsIDIpO1xuICAgIHRoaXMuY2FudmFzLndpZHRoID0gTWF0aC5yb3VuZCh3ICogdGhpcy5kcHIpO1xuICAgIHRoaXMuY2FudmFzLmhlaWdodCA9IE1hdGgucm91bmQoaCAqIHRoaXMuZHByKTtcbiAgICB0aGlzLmxheW91dCA9IGNvbXB1dGVMYXlvdXQodywgaCk7XG4gICAgdGhpcy5yZW5kZXIoKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVhZG9ubHkgb25LZXlEb3duID0gKGU6IEtleWJvYXJkRXZlbnQpOiB2b2lkID0+IHtcbiAgICBpZiAoZS5yZXBlYXQpIHJldHVybjtcbiAgICBjb25zdCBrZXkgPSBlLmtleS50b0xvd2VyQ2FzZSgpO1xuXG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHtcbiAgICAgIGlmIChrZXkgPT09ICdlbnRlcicgfHwga2V5ID09PSAnICcpIHtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICB0aGlzLnN0YXJ0R2FtZSgpO1xuICAgICAgfVxuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGlmIChrZXkgPT09ICcxJykgdGhpcy50b2dnbGVHYXRlKDApO1xuICAgIGVsc2UgaWYgKGtleSA9PT0gJzInKSB0aGlzLnRvZ2dsZUdhdGUoMSk7XG4gICAgZWxzZSBpZiAoa2V5ID09PSAnMycpIHRoaXMudG9nZ2xlR2F0ZSgyKTtcbiAgICBlbHNlIGlmIChrZXkgPT09ICdxJyB8fCBrZXkgPT09ICdhJykgdGhpcy5zZXRHZW9tZXRyeSgnY2lyY2xlJyk7XG4gICAgZWxzZSBpZiAoa2V5ID09PSAndycgfHwga2V5ID09PSAncycpIHRoaXMuc2V0R2VvbWV0cnkoJ292YWwnKTtcbiAgICBlbHNlIGlmIChrZXkgPT09ICdlJyB8fCBrZXkgPT09ICdkJykgdGhpcy5zZXRHZW9tZXRyeSgna2lkbmV5Jyk7XG4gICAgZWxzZSBpZiAoa2V5ID09PSAneicpIHRoaXMuc2V0Qm9uZFRpZXIoMSk7XG4gICAgZWxzZSBpZiAoa2V5ID09PSAneCcpIHRoaXMuc2V0Qm9uZFRpZXIoMik7XG4gICAgZWxzZSBpZiAoa2V5ID09PSAnYycpIHRoaXMuc2V0Qm9uZFRpZXIoMyk7XG4gICAgZWxzZSBpZiAoa2V5ID09PSAncicpIHRoaXMudG9nZ2xlUmVzdCgpO1xuICAgIGVsc2UgaWYgKGtleSA9PT0gJyAnKSB7XG4gICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICB0aGlzLmZsdXNoUHJlc3N1cmUoKTtcbiAgICB9IGVsc2UgaWYgKGtleSA9PT0gJ20nKSB7XG4gICAgICB0aGlzLmF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgICAgIHRoaXMuc3luY0h1ZCgpO1xuICAgIH1cbiAgfTtcblxuICAvKiogSGFyZHdhcmUgZ2FtZXBhZCBzdXBwb3J0IHZpYSBuYXZpZ2F0b3IuZ2V0R2FtZXBhZHMoKSAqL1xuICBwcml2YXRlIHBvbGxHYW1lcGFkKCk6IHZvaWQge1xuICAgIGlmICh0eXBlb2YgbmF2aWdhdG9yLmdldEdhbWVwYWRzICE9PSAnZnVuY3Rpb24nKSByZXR1cm47XG4gICAgY29uc3QgcGFkcyA9IG5hdmlnYXRvci5nZXRHYW1lcGFkcygpO1xuICAgIGNvbnN0IHBhZCA9IHBhZHM/LlswXTtcbiAgICBpZiAoIXBhZCkgcmV0dXJuO1xuXG4gICAgY29uc3QgcHJlc3NlZCA9IHBhZC5idXR0b25zLm1hcCgoYikgPT4gYi5wcmVzc2VkKTtcbiAgICBjb25zdCBqdXN0UHJlc3NlZCA9IChpZHg6IG51bWJlcik6IGJvb2xlYW4gPT4gQm9vbGVhbihwcmVzc2VkW2lkeF0gJiYgIXRoaXMucHJldkdhbWVwYWRCdXR0b25zW2lkeF0pO1xuXG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHtcbiAgICAgIGlmIChqdXN0UHJlc3NlZCgwKSB8fCBqdXN0UHJlc3NlZCg5KSkgdGhpcy5zdGFydEdhbWUoKTtcbiAgICB9IGVsc2Uge1xuICAgICAgaWYgKGp1c3RQcmVzc2VkKDApKSB0aGlzLmZsdXNoUHJlc3N1cmUoKTsgLy8gQSAtPiBGbHVzaFxuICAgICAgaWYgKGp1c3RQcmVzc2VkKDEpKSB0aGlzLnRvZ2dsZVJlc3QoKTsgLy8gQiAtPiBSZXN0XG4gICAgICBpZiAoanVzdFByZXNzZWQoMikpIHtcbiAgICAgICAgLy8gWCAtPiBjeWNsZSBnZW9tZXRyeVxuICAgICAgICBjb25zdCBuZXh0OiBHZW9tZXRyeVR5cGUgPVxuICAgICAgICAgIHRoaXMuZ2VvbWV0cnkgPT09ICdjaXJjbGUnID8gJ292YWwnIDogdGhpcy5nZW9tZXRyeSA9PT0gJ292YWwnID8gJ2tpZG5leScgOiAnY2lyY2xlJztcbiAgICAgICAgdGhpcy5zZXRHZW9tZXRyeShuZXh0KTtcbiAgICAgIH1cbiAgICAgIGlmIChqdXN0UHJlc3NlZCgzKSkge1xuICAgICAgICAvLyBZIC0+IGN5Y2xlIGJvbmQgdGllclxuICAgICAgICBjb25zdCBuZXh0ID0gKCh0aGlzLmJvbmRUaWVyICUgMykgKyAxKSBhcyBCb25kVGllcjtcbiAgICAgICAgdGhpcy5zZXRCb25kVGllcihuZXh0KTtcbiAgICAgIH1cbiAgICAgIGlmIChqdXN0UHJlc3NlZCgxMikpIHRoaXMudG9nZ2xlR2F0ZSgwKTsgLy8gRC1wYWQgVXAgLT4gR2F0ZSAxXG4gICAgICBpZiAoanVzdFByZXNzZWQoMTQpIHx8IGp1c3RQcmVzc2VkKDE1KSkgdGhpcy50b2dnbGVHYXRlKDEpOyAvLyBELXBhZCBMZWZ0L1JpZ2h0IC0+IEdhdGUgMlxuICAgICAgaWYgKGp1c3RQcmVzc2VkKDEzKSkgdGhpcy50b2dnbGVHYXRlKDIpOyAvLyBELXBhZCBEb3duIC0+IEdhdGUgM1xuICAgIH1cblxuICAgIHRoaXMucHJldkdhbWVwYWRCdXR0b25zID0gcHJlc3NlZDtcbiAgfVxufVxuIiwgImltcG9ydCB7IEZvbGxpY2xlRm91bmRyeUdhbWUgfSBmcm9tICcuL2dhbWUnO1xuaW1wb3J0IHR5cGUgeyBCb25kVGllciwgR2VvbWV0cnlUeXBlIH0gZnJvbSAnLi90eXBlcyc7XG5cbmFzeW5jIGZ1bmN0aW9uIGJvb3RzdHJhcCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgaWYgKGRvY3VtZW50LmZvbnRzPy5yZWFkeSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBkb2N1bWVudC5mb250cy5yZWFkeTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIENvbnRpbnVlIGV2ZW4gaWYgZm9udCByZWFkaW5lc3MgcmVqZWN0c1xuICAgIH1cbiAgfVxuXG4gIGNvbnN0IGNhbnZhcyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdnYW1lLWNhbnZhcycpIGFzIEhUTUxDYW52YXNFbGVtZW50IHwgbnVsbDtcbiAgaWYgKCFjYW52YXMpIHtcbiAgICB0aHJvdyBuZXcgRXJyb3IoJ01pc3NpbmcgI2dhbWUtY2FudmFzIGVsZW1lbnQnKTtcbiAgfVxuXG4gIGNvbnN0IGdhbWUgPSBuZXcgRm9sbGljbGVGb3VuZHJ5R2FtZShjYW52YXMpO1xuXG4gIHdpbmRvdy5nYW1lID0ge1xuICAgIGdldCBzdGF0ZSgpIHtcbiAgICAgIHJldHVybiBnYW1lLmdldEV4cG9zZWRTdGF0ZSgpO1xuICAgIH0sXG4gICAgc2ltKHNlY29uZHM6IG51bWJlcikge1xuICAgICAgZ2FtZS5zaW0oc2Vjb25kcyk7XG4gICAgfSxcbiAgICBwYXVzZSgpIHtcbiAgICAgIGdhbWUucGF1c2UoKTtcbiAgICB9LFxuICAgIHJlc3VtZSgpIHtcbiAgICAgIGdhbWUucmVzdW1lKCk7XG4gICAgfSxcbiAgICBzdGFydEdhbWUoKSB7XG4gICAgICBnYW1lLnN0YXJ0R2FtZSgpO1xuICAgIH0sXG4gICAgdG9nZ2xlR2F0ZShsYW5lOiAwIHwgMSB8IDIpIHtcbiAgICAgIGdhbWUudG9nZ2xlR2F0ZShsYW5lKTtcbiAgICB9LFxuICAgIHNldEdlb21ldHJ5KGdlbzogR2VvbWV0cnlUeXBlKSB7XG4gICAgICBnYW1lLnNldEdlb21ldHJ5KGdlbyk7XG4gICAgfSxcbiAgICBzZXRCb25kVGllcih0aWVyOiBCb25kVGllcikge1xuICAgICAgZ2FtZS5zZXRCb25kVGllcih0aWVyKTtcbiAgICB9LFxuICAgIHRvZ2dsZVJlc3QoKSB7XG4gICAgICBnYW1lLnRvZ2dsZVJlc3QoKTtcbiAgICB9LFxuICAgIGZsdXNoUHJlc3N1cmUoKSB7XG4gICAgICBnYW1lLmZsdXNoUHJlc3N1cmUoKTtcbiAgICB9LFxuICB9O1xuXG4gIGdhbWUuc3RhcnQoKTtcbn1cblxudm9pZCBib290c3RyYXAoKTtcbiJdLAogICJtYXBwaW5ncyI6ICI7O0FBNERBLE1BQU0sMEJBQTBCO0FBR2hDLE1BQU0sbUJBQW1CLG9CQUFJLFFBQTJCO0FBRXhELFdBQVMsZ0JBQThDO0FBQ3JELFdBQVEsV0FBK0M7QUFBQSxFQUN6RDtBQUVBLFdBQVMsZ0JBQ1AsU0FDQSxJQUNZO0FBQ1osUUFBSSxpQkFBaUIsSUFBSSxPQUFPLEdBQUc7QUFDakMsYUFBTyxRQUFRLE9BQU8sSUFBSSxNQUFNLHdCQUF3QixDQUFDO0FBQUEsSUFDM0Q7QUFDQSxXQUFPLElBQUksUUFBVyxDQUFDLFNBQVMsV0FBVztBQUN6QyxVQUFJLFVBQVU7QUFDZCxZQUFNLFFBQVEsV0FBVyxNQUFNO0FBQzdCLFlBQUksUUFBUztBQUNiLGtCQUFVO0FBQ1YseUJBQWlCLElBQUksT0FBTztBQUM1QixnQkFBUTtBQUFBLFVBQ047QUFBQSxRQUNGO0FBQ0EsZUFBTyxJQUFJLE1BQU0sd0JBQXdCLENBQUM7QUFBQSxNQUM1QyxHQUFHLHVCQUF1QjtBQUUxQixjQUFRLFFBQVEsRUFDYixLQUFLLEVBQUUsRUFDUDtBQUFBLFFBQ0MsQ0FBQyxVQUFVO0FBQ1QsdUJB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RSxlQUFLLFlBQVksSUFBSTtBQUFBLFFBQ3ZCO0FBQ0EsWUFBSSxZQUFZLENBQUMsR0FBRztBQUVsQixnQkFBTSxPQUFTLEtBQUssV0FBVyxJQUFLO0FBQ3BDLGVBQUssWUFBWSxJQUFJO0FBQUEsUUFDdkI7QUFDQSxZQUFJLFlBQVksRUFBRSxFQUFHLE1BQUssV0FBVyxDQUFDO0FBQ3RDLFlBQUksWUFBWSxFQUFFLEtBQUssWUFBWSxFQUFFLEVBQUcsTUFBSyxXQUFXLENBQUM7QUFDekQsWUFBSSxZQUFZLEVBQUUsRUFBRyxNQUFLLFdBQVcsQ0FBQztBQUFBLE1BQ3hDO0FBRUEsV0FBSyxxQkFBcUI7QUFBQSxJQUM1QjtBQUFBLEVBQ0Y7OztBQy85QkEsaUJBQWUsWUFBMkI7QUFDeEMsUUFBSSxTQUFTLE9BQU8sT0FBTztBQUN6QixVQUFJO0FBQ0YsY0FBTSxTQUFTLE1BQU07QUFBQSxNQUN2QixRQUFRO0FBQUEsTUFFUjtBQUFBLElBQ0Y7QUFFQSxVQUFNLFNBQVMsU0FBUyxlQUFlLGFBQWE7QUFDcEQsUUFBSSxDQUFDLFFBQVE7QUFDWCxZQUFNLElBQUksTUFBTSw4QkFBOEI7QUFBQSxJQUNoRDtBQUVBLFVBQU0sT0FBTyxJQUFJLG9CQUFvQixNQUFNO0FBRTNDLFdBQU8sT0FBTztBQUFBLE1BQ1osSUFBSSxRQUFRO0FBQ1YsZUFBTyxLQUFLLGdCQUFnQjtBQUFBLE1BQzlCO0FBQUEsTUFDQSxJQUFJLFNBQWlCO0FBQ25CLGFBQUssSUFBSSxPQUFPO0FBQUEsTUFDbEI7QUFBQSxNQUNBLFFBQVE7QUFDTixhQUFLLE1BQU07QUFBQSxNQUNiO0FBQUEsTUFDQSxTQUFTO0FBQ1AsYUFBSyxPQUFPO0FBQUEsTUFDZDtBQUFBLE1BQ0EsWUFBWTtBQUNWLGFBQUssVUFBVTtBQUFBLE1BQ2pCO0FBQUEsTUFDQSxXQUFXLE1BQWlCO0FBQzFCLGFBQUssV0FBVyxJQUFJO0FBQUEsTUFDdEI7QUFBQSxNQUNBLFlBQVksS0FBbUI7QUFDN0IsYUFBSyxZQUFZLEdBQUc7QUFBQSxNQUN0QjtBQUFBLE1BQ0EsWUFBWSxNQUFnQjtBQUMxQixhQUFLLFlBQVksSUFBSTtBQUFBLE1BQ3ZCO0FBQUEsTUFDQSxhQUFhO0FBQ1gsYUFBSyxXQUFXO0FBQUEsTUFDbEI7QUFBQSxNQUNBLGdCQUFnQjtBQUNkLGFBQUssY0FBYztBQUFBLE1BQ3JCO0FBQUEsSUFDRjtBQUVBLFNBQUssTUFBTTtBQUFBLEVBQ2I7QUFFQSxPQUFLLFVBQVU7IiwKICAibmFtZXMiOiBbXQp9Cg==
