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

  // src/types.ts
  var DIR_N = 1;
  var DIR_E = 2;
  var DIR_S = 4;
  var DIR_W = 8;
  var ALL_DIRS = [DIR_N, DIR_E, DIR_S, DIR_W];
  var DIR_DELTA = {
    [DIR_N]: { dc: 0, dr: -1, opp: DIR_S },
    [DIR_E]: { dc: 1, dr: 0, opp: DIR_W },
    [DIR_S]: { dc: 0, dr: 1, opp: DIR_N },
    [DIR_W]: { dc: -1, dr: 0, opp: DIR_E }
  };

  // src/levels.ts
  var LEVELS = [
    {
      id: 1,
      name: "First Engram",
      subtitle: "Rotate conduits and fire spaced recall pulses",
      cols: 5,
      rows: 5,
      startEnergy: 65,
      driftRate: 0.022,
      sparkInterval: 6,
      cells: [
        { col: 0, row: 2, kind: "cue", mask: DIR_E },
        { col: 1, row: 2, kind: "conduit", shape: "straight", rotation: 1 },
        // needs 1 click -> E-W
        { col: 2, row: 2, kind: "conduit", shape: "elbow", rotation: 0 },
        // rotate to W-S or W-N
        { col: 2, row: 1, kind: "conduit", shape: "elbow", rotation: 3 },
        { col: 3, row: 1, kind: "conduit", shape: "straight", rotation: 1 },
        { col: 4, row: 1, kind: "anchor", mask: DIR_W }
      ]
    },
    {
      id: 2,
      name: "Dual Association",
      subtitle: "Branch one sensory cue across two cortex anchors",
      cols: 6,
      rows: 5,
      startEnergy: 75,
      driftRate: 0.026,
      sparkInterval: 5.5,
      cells: [
        { col: 0, row: 2, kind: "cue", mask: DIR_E },
        { col: 1, row: 2, kind: "conduit", shape: "straight", rotation: 0 },
        { col: 2, row: 2, kind: "conduit", shape: "tee", rotation: 1 },
        // rotate to N-S-W
        { col: 2, row: 1, kind: "conduit", shape: "elbow", rotation: 2 },
        { col: 3, row: 1, kind: "conduit", shape: "straight", rotation: 1 },
        { col: 4, row: 1, kind: "conduit", shape: "straight", rotation: 0 },
        { col: 5, row: 1, kind: "anchor", mask: DIR_W },
        { col: 2, row: 3, kind: "conduit", shape: "elbow", rotation: 3 },
        { col: 3, row: 3, kind: "conduit", shape: "straight", rotation: 1 },
        // col 4, row 3 intentionally empty for the player to weave!
        { col: 5, row: 3, kind: "anchor", mask: DIR_W }
      ]
    },
    {
      id: 3,
      name: "Cross-Modal Bridge",
      subtitle: "Synchronize two ensembles across a synaptic bridge",
      cols: 6,
      rows: 6,
      startEnergy: 85,
      driftRate: 0.03,
      sparkInterval: 5,
      cells: [
        { col: 0, row: 1, kind: "cue", mask: DIR_E },
        { col: 0, row: 4, kind: "cue", mask: DIR_E },
        { col: 5, row: 1, kind: "anchor", mask: DIR_W },
        { col: 5, row: 4, kind: "anchor", mask: DIR_W },
        { col: 2, row: 2, kind: "barrier" },
        { col: 3, row: 3, kind: "barrier" },
        { col: 1, row: 1, kind: "conduit", shape: "straight", rotation: 1 },
        { col: 2, row: 1, kind: "conduit", shape: "straight", rotation: 0 },
        { col: 3, row: 1, kind: "conduit", shape: "tee", rotation: 0 },
        { col: 4, row: 1, kind: "conduit", shape: "straight", rotation: 1 },
        { col: 1, row: 4, kind: "conduit", shape: "straight", rotation: 1 },
        { col: 2, row: 4, kind: "conduit", shape: "tee", rotation: 2 },
        { col: 3, row: 4, kind: "conduit", shape: "straight", rotation: 0 },
        { col: 4, row: 4, kind: "conduit", shape: "straight", rotation: 1 },
        { col: 3, row: 2, kind: "relay", mask: DIR_N | DIR_S | DIR_E | DIR_W }
      ]
    },
    {
      id: 4,
      name: "Hippocampal Loop",
      subtitle: "Maintain three cortical anchors via a myelin relay",
      cols: 7,
      rows: 6,
      startEnergy: 95,
      driftRate: 0.033,
      sparkInterval: 4.8,
      cells: [
        { col: 0, row: 1, kind: "cue", mask: DIR_E },
        { col: 0, row: 4, kind: "cue", mask: DIR_E },
        { col: 6, row: 0, kind: "anchor", mask: DIR_W },
        { col: 6, row: 3, kind: "anchor", mask: DIR_W },
        { col: 6, row: 5, kind: "anchor", mask: DIR_W },
        { col: 3, row: 2, kind: "relay", mask: DIR_N | DIR_E | DIR_S | DIR_W },
        { col: 2, row: 3, kind: "barrier" },
        { col: 4, row: 1, kind: "barrier" },
        { col: 4, row: 4, kind: "barrier" },
        { col: 1, row: 1, kind: "conduit", shape: "straight", rotation: 0 },
        { col: 2, row: 1, kind: "conduit", shape: "elbow", rotation: 1 },
        { col: 2, row: 2, kind: "conduit", shape: "elbow", rotation: 2 },
        { col: 3, row: 0, kind: "conduit", shape: "elbow", rotation: 0 },
        { col: 4, row: 0, kind: "conduit", shape: "straight", rotation: 1 },
        { col: 5, row: 0, kind: "conduit", shape: "straight", rotation: 0 },
        { col: 1, row: 4, kind: "conduit", shape: "straight", rotation: 1 },
        { col: 2, row: 4, kind: "conduit", shape: "elbow", rotation: 0 },
        { col: 3, row: 4, kind: "conduit", shape: "tee", rotation: 1 },
        { col: 5, row: 3, kind: "conduit", shape: "straight", rotation: 1 },
        { col: 5, row: 5, kind: "conduit", shape: "straight", rotation: 0 }
      ]
    },
    {
      id: 5,
      name: "Memory Palace",
      subtitle: "Full cortical architecture under active synaptic drift",
      cols: 7,
      rows: 6,
      startEnergy: 110,
      driftRate: 0.036,
      sparkInterval: 4.4,
      cells: [
        { col: 0, row: 0, kind: "cue", mask: DIR_E | DIR_S },
        { col: 0, row: 3, kind: "cue", mask: DIR_E },
        { col: 0, row: 5, kind: "cue", mask: DIR_E | DIR_N },
        { col: 6, row: 1, kind: "anchor", mask: DIR_W },
        { col: 6, row: 3, kind: "anchor", mask: DIR_W },
        { col: 6, row: 5, kind: "anchor", mask: DIR_W },
        { col: 3, row: 1, kind: "relay", mask: DIR_N | DIR_E | DIR_S | DIR_W },
        { col: 3, row: 4, kind: "relay", mask: DIR_N | DIR_E | DIR_S | DIR_W },
        { col: 2, row: 2, kind: "barrier" },
        { col: 4, row: 2, kind: "barrier" },
        { col: 2, row: 4, kind: "barrier" },
        { col: 5, row: 4, kind: "barrier" },
        { col: 1, row: 0, kind: "conduit", shape: "straight", rotation: 0 },
        { col: 2, row: 0, kind: "conduit", shape: "elbow", rotation: 2 },
        { col: 1, row: 3, kind: "conduit", shape: "straight", rotation: 1 },
        { col: 2, row: 3, kind: "conduit", shape: "straight", rotation: 0 },
        { col: 3, row: 3, kind: "conduit", shape: "cross", rotation: 0 },
        { col: 4, row: 3, kind: "conduit", shape: "straight", rotation: 1 },
        { col: 5, row: 3, kind: "conduit", shape: "straight", rotation: 0 },
        { col: 1, row: 5, kind: "conduit", shape: "straight", rotation: 1 },
        { col: 4, row: 1, kind: "conduit", shape: "straight", rotation: 0 },
        { col: 5, row: 1, kind: "conduit", shape: "straight", rotation: 1 },
        { col: 4, row: 5, kind: "conduit", shape: "straight", rotation: 0 },
        { col: 5, row: 5, kind: "conduit", shape: "straight", rotation: 1 }
      ]
    }
  ];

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
  var PENTATONIC_HZ = [261.63, 293.66, 329.63, 392, 440, 523.25, 587.33, 659.25, 783.99];
  var SoundEngine = class {
    audio;
    bgmLoaded = false;
    bgmStarted = false;
    harmonicIndex = 0;
    constructor(initialMuted = false) {
      this.audio = createAudio({
        bgmVolume: 0.42,
        sfxVolume: 0.65,
        muted: initialMuted,
        muteStorageKey: "synapse_weaver_muted",
        defaultSfxMinGapMs: 45
      });
    }
    async initAndUnlock() {
      this.audio.unlock();
      if (!this.bgmLoaded) {
        this.bgmLoaded = true;
        try {
          await this.audio.load({ bgm: "assets/audio/ambient_bgm.mp3" });
        } catch {
        }
      }
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.audio.playBgm("bgm", { loop: true, volume: 0.42, fadeMs: 900 });
      }
    }
    isMuted() {
      return this.audio.isMuted();
    }
    toggleMute() {
      this.audio.unlock();
      const muted = this.audio.toggleMute();
      if (!muted) {
        this.playClick();
      }
      return muted;
    }
    playTone(freq, duration, type = "sine", volume = 0.22, freqEnd, delay = 0) {
      const ctx = this.audio.context;
      const out = this.audio.sfxGain;
      if (!ctx || !out || this.audio.isMuted()) return;
      const now = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (freqEnd !== void 0) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);
      }
      gain.gain.setValueAtTime(1e-4, now);
      gain.gain.linearRampToValueAtTime(volume, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(1e-4, now + duration);
      osc.connect(gain);
      gain.connect(out);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    }
    playClick() {
      this.playTone(520, 0.06, "triangle", 0.14, 680);
    }
    playRotate() {
      this.playTone(420, 0.075, "sine", 0.16, 560);
      this.playTone(840, 0.05, "triangle", 0.06, 980, 0.015);
    }
    playWeave(isEchoRestore = false) {
      if (isEchoRestore) {
        this.playTone(392, 0.16, "sine", 0.2, 587.33);
        this.playTone(587.33, 0.22, "triangle", 0.14, 783.99, 0.05);
      } else {
        this.playTone(329.63, 0.12, "sine", 0.18, 493.88);
        this.playTone(659.25, 0.09, "triangle", 0.08, 783.99, 0.03);
      }
    }
    playPrune() {
      this.playTone(360, 0.1, "triangle", 0.14, 210);
    }
    playPulseFire() {
      this.playTone(293.66, 0.22, "sine", 0.22, 587.33);
      this.playTone(440, 0.28, "triangle", 0.14, 880, 0.04);
    }
    playSparkCollect() {
      const f1 = PENTATONIC_HZ[this.harmonicIndex % PENTATONIC_HZ.length];
      const f2 = PENTATONIC_HZ[(this.harmonicIndex + 2) % PENTATONIC_HZ.length];
      this.harmonicIndex = (this.harmonicIndex + 1) % PENTATONIC_HZ.length;
      this.playTone(f1 * 1.5, 0.16, "sine", 0.2, f2 * 1.5);
      this.playTone(f2 * 2, 0.2, "triangle", 0.1, f2 * 2.2, 0.04);
    }
    playAnchorHit(spacedBonus) {
      if (spacedBonus) {
        this.playTone(523.25, 0.24, "sine", 0.24);
        this.playTone(659.25, 0.28, "sine", 0.2, void 0, 0.06);
        this.playTone(783.99, 0.34, "triangle", 0.18, void 0, 0.12);
      } else {
        this.playTone(440, 0.2, "sine", 0.2);
        this.playTone(554.37, 0.24, "triangle", 0.14, void 0, 0.05);
      }
    }
    playAnchorConsolidated() {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((n, i) => {
        this.playTone(n, 0.42, i % 2 === 0 ? "sine" : "triangle", 0.2, void 0, i * 0.075);
      });
    }
    playDreamEchoBreak() {
      this.playTone(349.23, 0.35, "sine", 0.16, 174.61);
      this.playTone(261.63, 0.4, "triangle", 0.1, 130.81, 0.05);
    }
    playLevelComplete() {
      const chord = [392, 493.88, 587.33, 783.99, 987.77];
      chord.forEach((n, i) => {
        this.playTone(n, 0.55, "sine", 0.18, void 0, i * 0.08);
      });
    }
    playGameOver() {
      this.playTone(261.63, 0.45, "sine", 0.2, 196);
      this.playTone(196, 0.65, "triangle", 0.18, 130.81, 0.22);
    }
    playError() {
      this.playTone(180, 0.12, "sawtooth", 0.09, 140);
    }
    dispose() {
      this.audio.dispose();
    }
  };

  // src/simulation.ts
  var WEAVE_COST = 10;
  var ECHO_RESTORE_COST = 5;
  var PRUNE_REFUND = 5;
  var PULSE_COST = 4;
  var BASE_SHAPE_MASK = {
    straight: DIR_E | DIR_W,
    elbow: DIR_N | DIR_E,
    tee: DIR_N | DIR_E | DIR_W,
    cross: DIR_N | DIR_E | DIR_S | DIR_W
  };
  function rotateMask(mask, steps) {
    let m = mask;
    const count = (steps % 4 + 4) % 4;
    for (let i = 0; i < count; i++) {
      let next = 0;
      if (m & DIR_N) next |= DIR_E;
      if (m & DIR_E) next |= DIR_S;
      if (m & DIR_S) next |= DIR_W;
      if (m & DIR_W) next |= DIR_N;
      m = next;
    }
    return m;
  }
  function getCellMask(cell) {
    if (cell.kind === "empty" || cell.kind === "barrier") return 0;
    if (cell.kind === "conduit" && cell.shape) {
      return rotateMask(BASE_SHAPE_MASK[cell.shape], cell.rotation);
    }
    return cell.fixedMask;
  }
  function shapeAndRotationFromMask(mask) {
    const dirs = ALL_DIRS.filter((d) => (mask & d) !== 0);
    if (dirs.length >= 4) return { shape: "cross", rotation: 0 };
    if (dirs.length === 3) {
      for (let r = 0; r < 4; r++) {
        if (rotateMask(BASE_SHAPE_MASK.tee, r) === mask) {
          return { shape: "tee", rotation: r };
        }
      }
    }
    if (dirs.length === 2) {
      if (mask === (DIR_E | DIR_W)) return { shape: "straight", rotation: 0 };
      if (mask === (DIR_N | DIR_S)) return { shape: "straight", rotation: 1 };
      for (let r = 0; r < 4; r++) {
        if (rotateMask(BASE_SHAPE_MASK.elbow, r) === mask) {
          return { shape: "elbow", rotation: r };
        }
      }
    }
    if (dirs.length === 1) {
      const d = dirs[0];
      if (d === DIR_N || d === DIR_S) return { shape: "straight", rotation: 1 };
      return { shape: "straight", rotation: 0 };
    }
    return { shape: "straight", rotation: 0 };
  }
  var SynapseSimulation = class {
    screen = "title";
    levelIndex = 0;
    level = LEVELS[0];
    grid = [];
    dreamEchoes = [];
    pulses = [];
    sparks = [];
    particles = [];
    floatingTexts = [];
    energy = 65;
    maxEnergy = 150;
    integrity = 100;
    score = 0;
    bestScore = 0;
    simTime = 0;
    tool = "auto";
    hoverCell = null;
    pulseCooldown = 0;
    paused = false;
    nextId = 1;
    sparkSpawnTimer = 2.5;
    sound;
    callbacks;
    constructor(sound, callbacks) {
      this.sound = sound;
      this.callbacks = callbacks;
      this.loadLevel(0, false);
    }
    loadLevel(index, setPlaying = true) {
      const clamped = Math.max(0, Math.min(LEVELS.length - 1, index));
      this.levelIndex = clamped;
      this.level = LEVELS[clamped];
      this.energy = this.level.startEnergy;
      this.integrity = 100;
      this.dreamEchoes = [];
      this.pulses = [];
      this.sparks = [];
      this.particles = [];
      this.floatingTexts = [];
      this.pulseCooldown = 0;
      this.sparkSpawnTimer = 2.2;
      this.grid = [];
      for (let r = 0; r < this.level.rows; r++) {
        const rowArr = [];
        for (let c = 0; c < this.level.cols; c++) {
          rowArr.push({
            col: c,
            row: r,
            kind: "empty",
            rotation: 0,
            visualAngle: 0,
            fixedMask: 0,
            strength: 1,
            myelinated: false,
            locked: false,
            lastPulseTime: -99,
            consolidation: 0,
            consolidated: false,
            recallCooldown: 3.5,
            // Ready for spaced recall on first connection
            cuePulseFlash: 0,
            powered: false
          });
        }
        this.grid.push(rowArr);
      }
      for (const def of this.level.cells) {
        const cell = this.getCell(def.col, def.row);
        if (!cell) continue;
        cell.kind = def.kind;
        cell.shape = def.shape;
        cell.rotation = def.rotation ?? 0;
        cell.visualAngle = 0;
        cell.fixedMask = def.mask ?? 0;
        cell.strength = 0.85;
        cell.locked = def.kind !== "conduit" && def.kind !== "empty";
      }
      this.recomputeConnectivity();
      this.spawnSensorySpark();
      if (setPlaying) {
        this.screen = "playing";
      }
      this.callbacks.onStateChange();
    }
    startGame() {
      this.score = 0;
      this.loadLevel(0, true);
      this.sound.playPulseFire();
    }
    restartLevel() {
      this.loadLevel(this.levelIndex, true);
      this.sound.playClick();
    }
    nextLevel() {
      if (this.levelIndex + 1 < LEVELS.length) {
        this.loadLevel(this.levelIndex + 1, true);
        this.sound.playPulseFire();
      } else {
        this.startGame();
      }
    }
    getCell(col, row) {
      if (row < 0 || row >= this.level.rows || col < 0 || col >= this.level.cols) {
        return null;
      }
      return this.grid[row][col];
    }
    getAnchorCounts() {
      let consolidated = 0;
      let total = 0;
      for (let r = 0; r < this.level.rows; r++) {
        for (let c = 0; c < this.level.cols; c++) {
          const cell = this.grid[r][c];
          if (cell.kind === "anchor") {
            total++;
            if (cell.consolidated) consolidated++;
          }
        }
      }
      return { consolidated, total };
    }
    recomputeConnectivity() {
      for (let r = 0; r < this.level.rows; r++) {
        for (let c = 0; c < this.level.cols; c++) {
          this.grid[r][c].powered = false;
        }
      }
      const queue = [];
      for (let r = 0; r < this.level.rows; r++) {
        for (let c = 0; c < this.level.cols; c++) {
          const cell = this.grid[r][c];
          if (cell.kind === "cue") {
            cell.powered = true;
            queue.push(cell);
          }
        }
      }
      while (queue.length > 0) {
        const cur = queue.shift();
        const curMask = getCellMask(cur);
        for (const dir of ALL_DIRS) {
          if ((curMask & dir) === 0) continue;
          const { dc, dr, opp } = DIR_DELTA[dir];
          const next = this.getCell(cur.col + dc, cur.row + dr);
          if (!next || next.powered) continue;
          if ((getCellMask(next) & opp) !== 0) {
            next.powered = true;
            queue.push(next);
          }
        }
      }
    }
    tryCollectSparkAt(gx, gy) {
      let bestIdx = -1;
      let bestDist = 0.72;
      for (let i = 0; i < this.sparks.length; i++) {
        const s = this.sparks[i];
        const d = Math.hypot(s.gx - gx, s.gy - gy);
        if (d < bestDist) {
          bestDist = d;
          bestIdx = i;
        }
      }
      if (bestIdx >= 0) {
        const spark = this.sparks.splice(bestIdx, 1)[0];
        this.collectSpark(spark);
        return true;
      }
      return false;
    }
    collectSpark(spark) {
      this.energy = Math.min(this.maxEnergy, this.energy + spark.energyValue);
      this.score += 50;
      this.bestScore = Math.max(this.bestScore, this.score);
      this.sound.playSparkCollect();
      this.spawnBurst(spark.gx, spark.gy, "#ffd166", 14);
      this.addFloatingText(spark.gx, spark.gy, `+${spark.energyValue} ENERGY`, "#ffd166");
      this.callbacks.onStateChange();
    }
    interactCell(col, row, isRightClick = false) {
      if (this.screen !== "playing") return;
      const cell = this.getCell(col, row);
      if (!cell) return;
      if (isRightClick || this.tool === "prune") {
        if (cell.kind === "conduit" && !cell.myelinated) {
          cell.kind = "empty";
          cell.shape = void 0;
          cell.rotation = 0;
          cell.strength = 1;
          this.energy = Math.min(this.maxEnergy, this.energy + PRUNE_REFUND);
          this.recomputeConnectivity();
          this.sound.playPrune();
          this.spawnBurst(col + 0.5, row + 0.5, "#5ce1ff", 8);
          this.addFloatingText(col + 0.5, row + 0.5, `+${PRUNE_REFUND} ENERGY`, "#8be9ff");
          this.callbacks.onStateChange();
        }
        return;
      }
      if (cell.kind === "cue") {
        this.fireRetrievalPulse();
        return;
      }
      if (cell.kind === "conduit") {
        if (cell.myelinated) {
          this.addFloatingText(col + 0.5, row + 0.35, "MYELINATED", "#ffd166");
          return;
        }
        cell.rotation = (cell.rotation + 1) % 4;
        cell.visualAngle -= Math.PI / 2;
        cell.strength = Math.min(1, cell.strength + 0.06);
        this.recomputeConnectivity();
        this.sound.playRotate();
        this.spawnBurst(col + 0.5, row + 0.5, "#5ce1ff", 5);
        this.callbacks.onStateChange();
        return;
      }
      if (cell.kind === "empty") {
        const echoIdx = this.dreamEchoes.findIndex((e) => e.col === col && e.row === row);
        const cost = echoIdx >= 0 ? ECHO_RESTORE_COST : WEAVE_COST;
        if (this.energy < cost) {
          this.sound.playError();
          this.addFloatingText(col + 0.5, row + 0.5, "LOW ENERGY", "#ff6b81");
          return;
        }
        this.energy -= cost;
        cell.kind = "conduit";
        cell.strength = echoIdx >= 0 ? 1 : 0.9;
        cell.visualAngle = 0;
        if (echoIdx >= 0) {
          const echo = this.dreamEchoes.splice(echoIdx, 1)[0];
          cell.shape = echo.shape;
          cell.rotation = echo.rotation;
          this.integrity = Math.min(100, this.integrity + 6);
          this.score += 35;
          this.sound.playWeave(true);
          this.spawnBurst(col + 0.5, row + 0.5, "#a78bfa", 12);
          this.addFloatingText(col + 0.5, row + 0.4, "ECHO RESTORED", "#c4b5fd");
        } else {
          if (this.tool === "auto") {
            const inferred = this.inferSmartConduit(col, row);
            cell.shape = inferred.shape;
            cell.rotation = inferred.rotation;
          } else {
            cell.shape = this.tool;
            cell.rotation = 0;
          }
          this.sound.playWeave(false);
          this.spawnBurst(col + 0.5, row + 0.5, "#5ce1ff", 10);
        }
        this.recomputeConnectivity();
        this.callbacks.onStateChange();
      }
    }
    inferSmartConduit(col, row) {
      let desiredMask = 0;
      for (const dir of ALL_DIRS) {
        const { dc, dr, opp } = DIR_DELTA[dir];
        const neighbor = this.getCell(col + dc, row + dr);
        if (!neighbor) continue;
        if ((getCellMask(neighbor) & opp) !== 0) {
          desiredMask |= dir;
        }
      }
      if (desiredMask !== 0) {
        return shapeAndRotationFromMask(desiredMask);
      }
      return { shape: "straight", rotation: 0 };
    }
    fireRetrievalPulse() {
      if (this.screen !== "playing") return;
      if (this.pulseCooldown > 0) return;
      const cost = this.energy >= PULSE_COST ? PULSE_COST : 0;
      this.energy = Math.max(0, this.energy - cost);
      this.pulseCooldown = 0.45;
      let launched = 0;
      for (let r = 0; r < this.level.rows; r++) {
        for (let c = 0; c < this.level.cols; c++) {
          const cell = this.grid[r][c];
          if (cell.kind === "cue") {
            cell.cuePulseFlash = 1;
            const paths = this.tracePathsFromCue(c, r);
            for (const p of paths) {
              this.pulses.push({
                id: this.nextId++,
                path: p.nodes,
                segmentIndex: 0,
                segmentT: 0,
                speed: 4.8,
                potency: 1,
                hue: p.reachesAnchor ? "gold" : "cyan",
                targetAnchor: p.reachesAnchor
              });
              launched++;
            }
            this.spawnBurst(c + 0.5, r + 0.5, "#ffd166", 10);
          }
        }
      }
      if (launched > 0) {
        this.sound.playPulseFire();
      } else {
        this.sound.playError();
        this.addFloatingText(this.level.cols * 0.5, 0.5, "NO CONNECTED PATH", "#93b3d8");
      }
      this.callbacks.onStateChange();
    }
    /**
     * Traces shortest simple paths from a Sensory Cue to all reachable terminal nodes
     * (Cortex Anchors and dead-end conduits so players can reinforce unfinished branches).
     */
    tracePathsFromCue(startCol, startRow) {
      const start = this.getCell(startCol, startRow);
      if (!start) return [];
      const results = [];
      const visited = /* @__PURE__ */ new Set([`${startCol},${startRow}`]);
      const queue = [{ cell: start, path: [{ col: startCol, row: startRow }] }];
      while (queue.length > 0) {
        const { cell, path } = queue.shift();
        const mask = getCellMask(cell);
        let extended = false;
        for (const dir of ALL_DIRS) {
          if ((mask & dir) === 0) continue;
          const { dc, dr, opp } = DIR_DELTA[dir];
          const next = this.getCell(cell.col + dc, cell.row + dr);
          if (!next) continue;
          if ((getCellMask(next) & opp) === 0) continue;
          const key = `${next.col},${next.row}`;
          if (next.kind === "anchor") {
            results.push({
              nodes: [...path, { col: next.col, row: next.row }],
              reachesAnchor: true
            });
            extended = true;
            continue;
          }
          if (visited.has(key)) continue;
          visited.add(key);
          queue.push({
            cell: next,
            path: [...path, { col: next.col, row: next.row }]
          });
          extended = true;
        }
        if (!extended && path.length > 1) {
          results.push({ nodes: path, reachesAnchor: false });
        }
      }
      return results;
    }
    myelinatePath(path) {
      for (const pt of path) {
        const cell = this.getCell(pt.col, pt.row);
        if (cell && cell.kind === "conduit") {
          cell.myelinated = true;
          cell.strength = 1;
          this.spawnBurst(pt.col + 0.5, pt.row + 0.5, "#ffd166", 6);
        }
      }
    }
    spawnSensorySpark() {
      if (this.sparks.length >= 3) return;
      const edge = Math.floor(Math.random() * 4);
      const cols = this.level.cols;
      const rows = this.level.rows;
      let gx = 0.5;
      let gy = 0.5;
      let vx = 0;
      let vy = 0;
      if (edge === 0) {
        gx = 0.4 + Math.random() * (cols - 0.8);
        gy = 0.2;
        vx = (Math.random() - 0.5) * 0.25;
        vy = 0.18 + Math.random() * 0.14;
      } else if (edge === 1) {
        gx = cols - 0.2;
        gy = 0.4 + Math.random() * (rows - 0.8);
        vx = -(0.18 + Math.random() * 0.14);
        vy = (Math.random() - 0.5) * 0.25;
      } else if (edge === 2) {
        gx = 0.4 + Math.random() * (cols - 0.8);
        gy = rows - 0.2;
        vx = (Math.random() - 0.5) * 0.25;
        vy = -(0.18 + Math.random() * 0.14);
      } else {
        gx = 0.2;
        gy = 0.4 + Math.random() * (rows - 0.8);
        vx = 0.18 + Math.random() * 0.14;
        vy = (Math.random() - 0.5) * 0.25;
      }
      this.sparks.push({
        id: this.nextId++,
        gx,
        gy,
        vx,
        vy,
        phase: Math.random() * Math.PI * 2,
        energyValue: 20,
        ttl: 18,
        maxTtl: 18
      });
    }
    spawnBurst(gx, gy, color, count) {
      for (let i = 0; i < count; i++) {
        if (this.particles.length > 220) break;
        const angle = Math.PI * 2 * i / count + (Math.random() - 0.5) * 0.5;
        const speed = 0.6 + Math.random() * 1.9;
        this.particles.push({
          x: gx,
          y: gy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          radius: 1.8 + Math.random() * 2.5,
          color,
          alpha: 1,
          life: 0.45 + Math.random() * 0.35,
          maxLife: 0.8
        });
      }
    }
    addFloatingText(gx, gy, text, color) {
      this.floatingTexts.push({
        x: gx,
        y: gy,
        text,
        color,
        life: 1.15,
        maxLife: 1.15
      });
    }
    step(dt) {
      if (this.paused) return;
      const clampedDt = Math.min(dt, 0.05);
      this.simTime += clampedDt;
      for (let r = 0; r < this.level.rows; r++) {
        for (let c = 0; c < this.level.cols; c++) {
          const cell = this.grid[r][c];
          if (Math.abs(cell.visualAngle) > 2e-3) {
            cell.visualAngle *= Math.pow(8e-4, clampedDt);
          } else {
            cell.visualAngle = 0;
          }
          if (cell.cuePulseFlash > 0) {
            cell.cuePulseFlash = Math.max(0, cell.cuePulseFlash - clampedDt * 2.2);
          }
        }
      }
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.x += p.vx * clampedDt;
        p.y += p.vy * clampedDt;
        p.vx *= Math.pow(0.25, clampedDt);
        p.vy *= Math.pow(0.25, clampedDt);
        p.life -= clampedDt;
        p.alpha = Math.max(0, p.life / p.maxLife);
        if (p.life <= 0) this.particles.splice(i, 1);
      }
      for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
        const ft = this.floatingTexts[i];
        ft.y -= 0.42 * clampedDt;
        ft.life -= clampedDt;
        if (ft.life <= 0) this.floatingTexts.splice(i, 1);
      }
      if (this.screen !== "playing") return;
      if (this.pulseCooldown > 0) {
        this.pulseCooldown = Math.max(0, this.pulseCooldown - clampedDt);
      }
      this.sparkSpawnTimer -= clampedDt;
      if (this.sparkSpawnTimer <= 0) {
        this.sparkSpawnTimer = this.level.sparkInterval;
        this.spawnSensorySpark();
      }
      for (let i = this.sparks.length - 1; i >= 0; i--) {
        const s = this.sparks[i];
        s.phase += clampedDt * 2.6;
        s.gx += (s.vx + Math.sin(s.phase) * 0.08) * clampedDt;
        s.gy += (s.vy + Math.cos(s.phase * 0.8) * 0.08) * clampedDt;
        s.ttl -= clampedDt;
        if (s.gx < 0.25 || s.gx > this.level.cols - 0.25) s.vx *= -1;
        if (s.gy < 0.25 || s.gy > this.level.rows - 0.25) s.vy *= -1;
        s.gx = Math.max(0.2, Math.min(this.level.cols - 0.2, s.gx));
        s.gy = Math.max(0.2, Math.min(this.level.rows - 0.2, s.gy));
        if (s.ttl <= 0) {
          this.sparks.splice(i, 1);
        }
      }
      for (let i = this.dreamEchoes.length - 1; i >= 0; i--) {
        this.dreamEchoes[i].ttl -= clampedDt;
        if (this.dreamEchoes[i].ttl <= 0) {
          this.dreamEchoes.splice(i, 1);
        }
      }
      let stateChanged = false;
      for (let i = this.pulses.length - 1; i >= 0; i--) {
        const pulse = this.pulses[i];
        pulse.segmentT += pulse.speed * clampedDt;
        const segA = pulse.path[pulse.segmentIndex];
        const segB = pulse.path[Math.min(pulse.segmentIndex + 1, pulse.path.length - 1)];
        const px = segA.col + (segB.col - segA.col) * Math.min(1, pulse.segmentT) + 0.5;
        const py = segA.row + (segB.row - segA.row) * Math.min(1, pulse.segmentT) + 0.5;
        for (let si = this.sparks.length - 1; si >= 0; si--) {
          const sp = this.sparks[si];
          if (Math.hypot(sp.gx - px, sp.gy - py) < 0.6) {
            this.sparks.splice(si, 1);
            this.collectSpark(sp);
          }
        }
        if (pulse.segmentT >= 1) {
          pulse.segmentT -= 1;
          pulse.segmentIndex++;
          const arrived = pulse.path[Math.min(pulse.segmentIndex, pulse.path.length - 1)];
          const arrivedCell = this.getCell(arrived.col, arrived.row);
          if (arrivedCell) {
            arrivedCell.lastPulseTime = this.simTime;
            if (arrivedCell.kind === "conduit") {
              arrivedCell.strength = Math.min(1, arrivedCell.strength + 0.55 * pulse.potency);
            } else if (arrivedCell.kind === "relay") {
              pulse.potency = 1.35;
              this.spawnBurst(arrived.col + 0.5, arrived.row + 0.5, "#5ce1ff", 8);
            } else if (arrivedCell.kind === "anchor") {
              this.handleAnchorPulseHit(arrivedCell, pulse);
              stateChanged = true;
            }
          }
          if (pulse.segmentIndex >= pulse.path.length - 1) {
            this.pulses.splice(i, 1);
          }
        }
      }
      let brokenAny = false;
      let unconsolidatedAnchors = 0;
      for (let r = 0; r < this.level.rows; r++) {
        for (let c = 0; c < this.level.cols; c++) {
          const cell = this.grid[r][c];
          if (cell.kind === "anchor" && !cell.consolidated) {
            cell.recallCooldown += clampedDt;
            unconsolidatedAnchors++;
          } else if (cell.kind === "conduit" && !cell.myelinated) {
            const driftMult = cell.powered ? 0.85 : 1.1;
            cell.strength -= this.level.driftRate * driftMult * clampedDt;
            if (cell.strength <= 0) {
              if (cell.shape) {
                this.dreamEchoes.push({
                  id: this.nextId++,
                  col: cell.col,
                  row: cell.row,
                  shape: cell.shape,
                  rotation: cell.rotation,
                  ttl: 14,
                  maxTtl: 14
                });
              }
              cell.kind = "empty";
              cell.shape = void 0;
              cell.rotation = 0;
              cell.strength = 1;
              this.integrity = Math.max(0, this.integrity - 14);
              brokenAny = true;
              this.sound.playDreamEchoBreak();
              this.spawnBurst(c + 0.5, r + 0.5, "#818cf8", 14);
              this.addFloatingText(c + 0.5, r + 0.5, "DREAM ECHO", "#a5b4fc");
            }
          }
        }
      }
      if (unconsolidatedAnchors > 0) {
        this.integrity = Math.max(0, this.integrity - clampedDt * 0.42);
      }
      if (brokenAny) {
        this.recomputeConnectivity();
        stateChanged = true;
      }
      if (this.integrity <= 0) {
        this.integrity = 0;
        this.screen = "gameover";
        this.sound.playGameOver();
        this.callbacks.onGameOver();
        this.callbacks.onStateChange();
        return;
      }
      if (stateChanged) {
        this.callbacks.onStateChange();
      }
    }
    handleAnchorPulseHit(anchor, pulse) {
      if (anchor.consolidated) {
        this.energy = Math.min(this.maxEnergy, this.energy + 3);
        return;
      }
      const inSpacedWindow = anchor.recallCooldown >= 2.2 && anchor.recallCooldown <= 10;
      const gain = (inSpacedWindow ? 0.38 : 0.22) * pulse.potency;
      anchor.consolidation = Math.min(1, anchor.consolidation + gain);
      anchor.recallCooldown = 0;
      this.integrity = Math.min(100, this.integrity + (inSpacedWindow ? 10 : 5));
      this.energy = Math.min(this.maxEnergy, this.energy + 6);
      const pts = inSpacedWindow ? 120 : 60;
      this.score += pts;
      this.bestScore = Math.max(this.bestScore, this.score);
      this.spawnBurst(anchor.col + 0.5, anchor.row + 0.5, "#ffd166", 18);
      if (anchor.consolidation >= 1) {
        anchor.consolidated = true;
        this.score += 300;
        this.bestScore = Math.max(this.bestScore, this.score);
        this.integrity = Math.min(100, this.integrity + 18);
        this.myelinatePath(pulse.path);
        this.sound.playAnchorConsolidated();
        this.spawnBurst(anchor.col + 0.5, anchor.row + 0.5, "#fff3b0", 28);
        this.addFloatingText(anchor.col + 0.5, anchor.row + 0.35, "CONSOLIDATED!", "#ffd166");
        const { consolidated, total } = this.getAnchorCounts();
        if (consolidated >= total && total > 0) {
          this.score += Math.round(this.integrity * 5);
          this.bestScore = Math.max(this.bestScore, this.score);
          if (this.levelIndex + 1 >= LEVELS.length) {
            this.screen = "victory";
            this.sound.playLevelComplete();
            this.callbacks.onVictory();
          } else {
            this.screen = "level_clear";
            this.sound.playLevelComplete();
            this.callbacks.onLevelClear(this.levelIndex);
          }
        }
      } else {
        this.sound.playAnchorHit(inSpacedWindow);
        const label = inSpacedWindow ? `SPACED RECALL +${Math.round(gain * 100)}%` : `+${Math.round(gain * 100)}% ENGRAM`;
        this.addFloatingText(
          anchor.col + 0.5,
          anchor.row + 0.35,
          label,
          inSpacedWindow ? "#ffd166" : "#7dd3fc"
        );
      }
    }
  };

  // src/renderer.ts
  var SHAPE_BASE_MASK = {
    straight: DIR_E | DIR_W,
    elbow: DIR_N | DIR_E,
    tee: DIR_N | DIR_E | DIR_W,
    cross: DIR_N | DIR_E | DIR_S | DIR_W
  };
  var NeuralRenderer = class {
    stars = [];
    glia = [];
    metrics = { originX: 0, originY: 0, cellSize: 64, boardW: 320, boardH: 320 };
    constructor() {
      this.initBackdropElements();
    }
    initBackdropElements() {
      const tints = ["#ffffff", "#bae6fd", "#fde68a", "#c7d2fe", "#93c5fd"];
      for (let i = 0; i < 110; i++) {
        this.stars.push({
          x: Math.random(),
          y: Math.random(),
          r: 0.6 + Math.random() * 1.6,
          twinkleSpeed: 1 + Math.random() * 2.6,
          phase: Math.random() * Math.PI * 2,
          tint: tints[i % tints.length]
        });
      }
      for (let i = 0; i < 24; i++) {
        this.glia.push({
          x: Math.random(),
          y: Math.random(),
          vx: (Math.random() - 0.5) * 0.012,
          vy: (Math.random() - 0.5) * 0.012,
          r: 1.5 + Math.random() * 2.5
        });
      }
    }
    computeLayout(viewW, viewH, cols, rows) {
      const isCompact = viewW <= 760 || viewH <= 440;
      const topSafe = isCompact ? 62 : 84;
      const bottomSafe = isCompact ? 66 : 86;
      const sideSafe = isCompact ? 16 : 32;
      const availW = Math.max(180, viewW - sideSafe * 2);
      const availH = Math.max(160, viewH - topSafe - bottomSafe);
      const cellSize = Math.floor(Math.min(availW / cols, availH / rows, 108));
      const boardW = cellSize * cols;
      const boardH = cellSize * rows;
      const originX = Math.floor((viewW - boardW) / 2);
      const originY = Math.floor(topSafe + (availH - boardH) / 2);
      this.metrics = { originX, originY, cellSize, boardW, boardH };
      return this.metrics;
    }
    getMetrics() {
      return this.metrics;
    }
    screenToGrid(sx, sy) {
      const gx = (sx - this.metrics.originX) / this.metrics.cellSize;
      const gy = (sy - this.metrics.originY) / this.metrics.cellSize;
      return {
        gx,
        gy,
        col: Math.floor(gx),
        row: Math.floor(gy)
      };
    }
    render(ctx, viewW, viewH, sim) {
      const t = sim.simTime;
      const m = this.computeLayout(viewW, viewH, sim.level.cols, sim.level.rows);
      this.drawCosmicBackdrop(ctx, viewW, viewH, t);
      this.drawBoardFrame(ctx, m, sim, t);
      this.drawDreamEchoes(ctx, m, sim, t);
      this.drawGridCells(ctx, m, sim, t);
      this.drawPulses(ctx, m, sim);
      this.drawSensorySparks(ctx, m, sim, t);
      this.drawParticles(ctx, m, sim);
      this.drawFloatingTexts(ctx, m, sim);
    }
    drawCosmicBackdrop(ctx, w, h, t) {
      const bg = ctx.createRadialGradient(w * 0.5, h * 0.45, 20, w * 0.5, h * 0.5, Math.max(w, h) * 0.78);
      bg.addColorStop(0, "#0d193d");
      bg.addColorStop(0.45, "#070e26");
      bg.addColorStop(1, "#030612");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      const g1 = ctx.createRadialGradient(w * 0.22, h * 0.3, 0, w * 0.22, h * 0.3, Math.max(w, h) * 0.38);
      g1.addColorStop(0, "rgba(56, 189, 248, 0.08)");
      g1.addColorStop(1, "rgba(56, 189, 248, 0)");
      ctx.fillStyle = g1;
      ctx.fillRect(0, 0, w, h);
      const g2 = ctx.createRadialGradient(w * 0.78, h * 0.72, 0, w * 0.78, h * 0.72, Math.max(w, h) * 0.36);
      g2.addColorStop(0, "rgba(255, 209, 102, 0.06)");
      g2.addColorStop(1, "rgba(255, 209, 102, 0)");
      ctx.fillStyle = g2;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
      for (const s of this.stars) {
        const alpha = 0.25 + 0.65 * (0.5 + 0.5 * Math.sin(t * s.twinkleSpeed + s.phase));
        ctx.globalAlpha = alpha;
        ctx.fillStyle = s.tint;
        ctx.beginPath();
        ctx.arc(s.x * w, s.y * h, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      const pts = [];
      for (const gm of this.glia) {
        const x = ((gm.x + gm.vx * t) % 1 + 1) % 1;
        const y = ((gm.y + gm.vy * t) % 1 + 1) % 1;
        pts.push({ x: x * w, y: y * h });
      }
      ctx.strokeStyle = "rgba(92, 225, 255, 0.07)";
      ctx.lineWidth = 1;
      for (let i = 0; i < pts.length; i++) {
        for (let j = i + 1; j < pts.length; j++) {
          const d = Math.hypot(pts[i].x - pts[j].x, pts[i].y - pts[j].y);
          if (d < 170) {
            ctx.globalAlpha = (1 - d / 170) * 0.22;
            ctx.beginPath();
            ctx.moveTo(pts[i].x, pts[i].y);
            ctx.lineTo(pts[j].x, pts[j].y);
            ctx.stroke();
          }
        }
      }
      ctx.globalAlpha = 1;
    }
    drawBoardFrame(ctx, m, sim, t) {
      const pad = 10;
      ctx.save();
      ctx.fillStyle = "rgba(7, 13, 34, 0.72)";
      ctx.strokeStyle = "rgba(92, 225, 255, 0.28)";
      ctx.lineWidth = 1.5;
      this.roundRect(ctx, m.originX - pad, m.originY - pad, m.boardW + pad * 2, m.boardH + pad * 2, 16);
      ctx.fill();
      ctx.stroke();
      for (let r = 0; r < sim.level.rows; r++) {
        for (let c = 0; c < sim.level.cols; c++) {
          const x = m.originX + c * m.cellSize;
          const y = m.originY + r * m.cellSize;
          const isHover = sim.hoverCell?.col === c && sim.hoverCell?.row === r;
          ctx.fillStyle = isHover ? "rgba(92, 225, 255, 0.11)" : "rgba(16, 28, 64, 0.34)";
          ctx.strokeStyle = isHover ? "rgba(92, 225, 255, 0.5)" : "rgba(92, 225, 255, 0.11)";
          ctx.lineWidth = isHover ? 1.5 : 1;
          this.roundRect(ctx, x + 3, y + 3, m.cellSize - 6, m.cellSize - 6, 8);
          ctx.fill();
          ctx.stroke();
          if (sim.grid[r][c].kind === "empty") {
            const pulse = 0.2 + 0.12 * Math.sin(t * 2.2 + c * 0.7 + r * 0.9);
            ctx.fillStyle = `rgba(125, 211, 252, ${pulse})`;
            ctx.beginPath();
            ctx.arc(x + m.cellSize / 2, y + m.cellSize / 2, 2.2, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
      ctx.restore();
    }
    drawDreamEchoes(ctx, m, sim, t) {
      for (const echo of sim.dreamEchoes) {
        const cx = m.originX + (echo.col + 0.5) * m.cellSize;
        const cy = m.originY + (echo.row + 0.5) * m.cellSize;
        const ratio = echo.ttl / echo.maxTtl;
        const shimmer = 0.25 + 0.22 * Math.sin(t * 5 + echo.id);
        const mask = rotateMask(SHAPE_BASE_MASK[echo.shape], echo.rotation);
        ctx.save();
        ctx.translate(cx, cy);
        ctx.globalAlpha = Math.min(1, ratio * 1.4) * shimmer;
        ctx.setLineDash([5, 5]);
        ctx.lineDashOffset = -t * 14;
        this.strokeConduitGeometry(ctx, mask, m.cellSize, "#a78bfa", 4, "#c4b5fd", 12);
        ctx.setLineDash([]);
        ctx.strokeStyle = "rgba(167, 139, 250, 0.45)";
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(0, 0, m.cellSize * 0.24 + Math.sin(t * 3.2) * 2, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }
    drawGridCells(ctx, m, sim, t) {
      for (let r = 0; r < sim.level.rows; r++) {
        for (let c = 0; c < sim.level.cols; c++) {
          const cell = sim.grid[r][c];
          if (cell.kind === "empty") continue;
          const cx = m.originX + (c + 0.5) * m.cellSize;
          const cy = m.originY + (r + 0.5) * m.cellSize;
          if (cell.kind === "barrier") {
            this.drawBarrier(ctx, cx, cy, m.cellSize, t);
          } else if (cell.kind === "conduit") {
            this.drawConduitCell(ctx, cx, cy, m.cellSize, cell, t);
          } else if (cell.kind === "relay") {
            this.drawRelayCell(ctx, cx, cy, m.cellSize, cell, t);
          } else if (cell.kind === "cue") {
            this.drawCueCell(ctx, cx, cy, m.cellSize, cell, t);
          } else if (cell.kind === "anchor") {
            this.drawAnchorCell(ctx, cx, cy, m.cellSize, cell, t);
          }
        }
      }
    }
    drawBarrier(ctx, cx, cy, size, t) {
      const r = size * 0.34;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(Math.sin(t * 0.4) * 0.04);
      ctx.fillStyle = "rgba(15, 20, 44, 0.92)";
      ctx.strokeStyle = "rgba(100, 116, 168, 0.45)";
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = Math.PI / 3 * i + Math.PI / 6;
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = "rgba(148, 163, 210, 0.22)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(-r * 0.45, -r * 0.45);
      ctx.lineTo(r * 0.45, r * 0.45);
      ctx.moveTo(r * 0.45, -r * 0.45);
      ctx.lineTo(-r * 0.45, r * 0.45);
      ctx.stroke();
      ctx.restore();
    }
    drawConduitCell(ctx, cx, cy, size, cell, t) {
      const mask = getCellMask(cell);
      const recentlyPulsed = Math.max(0, 1 - (t - cell.lastPulseTime) / 1.4);
      let strokeColor = "#4cd6ff";
      let glowColor = "#38bdf8";
      let alpha = 0.92;
      let lineW = Math.max(4, size * 0.095);
      if (cell.myelinated) {
        strokeColor = "#ffd166";
        glowColor = "#ffbe3b";
        lineW = Math.max(5, size * 0.115);
      } else if (cell.strength < 0.35) {
        const flicker = Math.sin(t * 22 + cell.col * 3 + cell.row * 5);
        strokeColor = flicker > 0 ? "#ffb74d" : "#60a5fa";
        glowColor = flicker > 0 ? "#ff9f43" : "#3b82f6";
        alpha = 0.45 + 0.45 * Math.abs(flicker);
      } else if (cell.strength < 0.62) {
        const wave = 0.5 + 0.5 * Math.sin(t * 8 + cell.col + cell.row);
        strokeColor = wave > 0.65 ? "#fde08d" : "#5ce1ff";
        glowColor = "#38bdf8";
        alpha = 0.72 + 0.2 * wave;
      } else if (recentlyPulsed > 0.1) {
        strokeColor = "#ffe082";
        glowColor = "#ffd166";
      } else if (!cell.powered) {
        strokeColor = "#3a7ca5";
        glowColor = "#1e40af";
        alpha = 0.72;
      }
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(cell.visualAngle);
      ctx.globalAlpha = alpha;
      this.strokeConduitGeometry(ctx, mask, size, strokeColor, lineW, glowColor, cell.myelinated ? 18 : 12);
      this.strokeConduitGeometry(ctx, mask, size, "#ffffff", Math.max(1.5, lineW * 0.32), glowColor, 0);
      let beadX = 0;
      let beadY = 0;
      const dirs = ALL_DIRS.filter((d) => (mask & d) !== 0);
      if (dirs.length === 2 && mask !== (DIR_N | DIR_S) && mask !== (DIR_E | DIR_W)) {
        const half = size * 0.5;
        for (const d of dirs) {
          if (d === DIR_N) beadY -= half * 0.25;
          else if (d === DIR_E) beadX += half * 0.25;
          else if (d === DIR_S) beadY += half * 0.25;
          else if (d === DIR_W) beadX -= half * 0.25;
        }
      }
      ctx.fillStyle = cell.myelinated ? "#fff3b0" : strokeColor;
      ctx.beginPath();
      ctx.arc(beadX, beadY, Math.max(3.2, size * 0.068), 0, Math.PI * 2);
      ctx.fill();
      if (!cell.myelinated && cell.strength < 0.65) {
        ctx.strokeStyle = cell.strength < 0.35 ? "#ff9f43" : "rgba(92, 225, 255, 0.65)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(beadX, beadY, size * 0.17, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.max(0, cell.strength));
        ctx.stroke();
      }
      ctx.restore();
    }
    drawRelayCell(ctx, cx, cy, size, cell, t) {
      const mask = getCellMask(cell);
      ctx.save();
      ctx.translate(cx, cy);
      this.strokeConduitGeometry(ctx, mask, size, "#5ce1ff", Math.max(4, size * 0.09), "#38bdf8", 12);
      const pulse = 1 + 0.08 * Math.sin(t * 4);
      ctx.fillStyle = "#0c1c42";
      ctx.strokeStyle = "#7dd3fc";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, size * 0.22 * pulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.rotate(t * 0.9);
      ctx.fillStyle = "#ffd166";
      const d = size * 0.1;
      ctx.beginPath();
      ctx.moveTo(0, -d);
      ctx.lineTo(d, 0);
      ctx.lineTo(0, d);
      ctx.lineTo(-d, 0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    drawCueCell(ctx, cx, cy, size, cell, t) {
      const mask = getCellMask(cell);
      const pulse = 1 + 0.08 * Math.sin(t * 3.8) + cell.cuePulseFlash * 0.18;
      ctx.save();
      ctx.translate(cx, cy);
      this.strokeConduitGeometry(ctx, mask, size, "#ffd166", Math.max(5, size * 0.1), "#ffbe3b", 14);
      ctx.strokeStyle = `rgba(255, 209, 102, ${0.35 + 0.3 * Math.sin(t * 3.5)})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, size * 0.37 * pulse, 0, Math.PI * 2);
      ctx.stroke();
      ctx.shadowColor = "#ffd166";
      ctx.shadowBlur = 16;
      ctx.fillStyle = "#10244d";
      ctx.strokeStyle = "#ffd166";
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      const outerR = size * 0.29;
      const innerR = size * 0.17;
      for (let i = 0; i < 8; i++) {
        const a = Math.PI / 4 * i + t * 0.35;
        const r = i % 2 === 0 ? outerR : innerR;
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#fff6d6";
      ctx.beginPath();
      ctx.arc(0, 0, size * 0.09, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = "#fde68a";
      ctx.font = `700 ${Math.max(9, Math.floor(size * 0.14))}px "Chakra Petch", sans-serif`;
      ctx.textAlign = "center";
      ctx.fillText("CUE", 0, size * 0.44);
      ctx.restore();
    }
    drawAnchorCell(ctx, cx, cy, size, cell, t) {
      const mask = getCellMask(cell);
      const inSpacedWindow = !cell.consolidated && cell.powered && cell.recallCooldown >= 2.2 && cell.recallCooldown <= 10;
      ctx.save();
      ctx.translate(cx, cy);
      this.strokeConduitGeometry(
        ctx,
        mask,
        size,
        cell.consolidated ? "#ffd166" : "#5ce1ff",
        Math.max(5, size * 0.1),
        cell.consolidated ? "#ffd166" : "#38bdf8",
        14
      );
      if (inSpacedWindow) {
        const ringAlpha = 0.4 + 0.45 * (0.5 + 0.5 * Math.sin(t * 7));
        ctx.strokeStyle = `rgba(255, 209, 102, ${ringAlpha})`;
        ctx.lineWidth = 2.5;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.arc(0, 0, size * 0.4, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      const r = size * 0.3;
      ctx.shadowColor = cell.consolidated ? "#ffd166" : "#5ce1ff";
      ctx.shadowBlur = cell.consolidated ? 20 : 12;
      ctx.fillStyle = cell.consolidated ? "rgba(66, 46, 12, 0.92)" : "rgba(11, 24, 58, 0.94)";
      ctx.strokeStyle = cell.consolidated ? "#ffd166" : "#5ce1ff";
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = Math.PI / 3 * i - Math.PI / 6;
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = "rgba(255, 255, 255, 0.14)";
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(0, 0, size * 0.21, 0, Math.PI * 2);
      ctx.stroke();
      if (cell.consolidation > 0) {
        ctx.strokeStyle = cell.consolidated ? "#fff3b0" : "#ffd166";
        ctx.lineWidth = 3.8;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.arc(
          0,
          0,
          size * 0.21,
          -Math.PI / 2,
          -Math.PI / 2 + Math.PI * 2 * Math.min(1, cell.consolidation)
        );
        ctx.stroke();
      }
      ctx.fillStyle = cell.consolidated ? "#fff6d6" : "#e0f2fe";
      ctx.font = `700 ${Math.max(10, Math.floor(size * 0.17))}px "Space Mono", monospace`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(cell.consolidated ? "\u2605" : `${Math.round(cell.consolidation * 100)}`, 0, 1);
      ctx.textBaseline = "alphabetic";
      ctx.fillStyle = cell.consolidated ? "#ffd166" : "#93c5fd";
      ctx.font = `700 ${Math.max(9, Math.floor(size * 0.13))}px "Chakra Petch", sans-serif`;
      ctx.fillText(cell.consolidated ? "LOCKED" : "CORTEX", 0, size * 0.44);
      ctx.restore();
    }
    strokeConduitGeometry(ctx, mask, size, color, lineWidth, glowColor, glowBlur) {
      const half = size * 0.5;
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = lineWidth;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.shadowColor = glowColor;
      ctx.shadowBlur = glowBlur;
      const dirs = ALL_DIRS.filter((d) => (mask & d) !== 0);
      const portCoord = (d) => {
        if (d === DIR_N) return [0, -half];
        if (d === DIR_E) return [half, 0];
        if (d === DIR_S) return [0, half];
        return [-half, 0];
      };
      ctx.beginPath();
      if (dirs.length === 2 && mask !== (DIR_N | DIR_S) && mask !== (DIR_E | DIR_W)) {
        const [x1, y1] = portCoord(dirs[0]);
        const [x2, y2] = portCoord(dirs[1]);
        ctx.moveTo(x1, y1);
        ctx.quadraticCurveTo(0, 0, x2, y2);
      } else {
        for (const d of dirs) {
          const [px, py] = portCoord(d);
          ctx.moveTo(0, 0);
          ctx.lineTo(px, py);
        }
      }
      ctx.stroke();
      ctx.restore();
    }
    drawPulses(ctx, m, sim) {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      for (const p of sim.pulses) {
        const segA = p.path[p.segmentIndex];
        const segB = p.path[Math.min(p.segmentIndex + 1, p.path.length - 1)];
        const t = Math.min(1, p.segmentT);
        const gx = segA.col + (segB.col - segA.col) * t + 0.5;
        const gy = segA.row + (segB.row - segA.row) * t + 0.5;
        const sx = m.originX + gx * m.cellSize;
        const sy = m.originY + gy * m.cellSize;
        const tailT = Math.max(0, t - 0.35);
        const tx = m.originX + (segA.col + (segB.col - segA.col) * tailT + 0.5) * m.cellSize;
        const ty = m.originY + (segA.row + (segB.row - segA.row) * tailT + 0.5) * m.cellSize;
        const coreColor = p.hue === "gold" ? "#fff7d6" : "#e0f7ff";
        const glowColor = p.hue === "gold" ? "#ffd166" : "#5ce1ff";
        const grad = ctx.createLinearGradient(tx, ty, sx, sy);
        grad.addColorStop(0, "rgba(255, 209, 102, 0)");
        grad.addColorStop(1, glowColor);
        ctx.strokeStyle = grad;
        ctx.lineWidth = Math.max(4, m.cellSize * 0.11);
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(tx, ty);
        ctx.lineTo(sx, sy);
        ctx.stroke();
        const rad = Math.max(7, m.cellSize * 0.16);
        const headGrad = ctx.createRadialGradient(sx, sy, 1, sx, sy, rad);
        headGrad.addColorStop(0, coreColor);
        headGrad.addColorStop(0.45, glowColor);
        headGrad.addColorStop(1, "rgba(255, 209, 102, 0)");
        ctx.fillStyle = headGrad;
        ctx.beginPath();
        ctx.arc(sx, sy, rad, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    drawSensorySparks(ctx, m, sim, t) {
      ctx.save();
      for (const s of sim.sparks) {
        const sx = m.originX + s.gx * m.cellSize;
        const sy = m.originY + s.gy * m.cellSize;
        const pulse = 1 + 0.18 * Math.sin(t * 6 + s.phase);
        const r = Math.max(10, m.cellSize * 0.18) * pulse;
        const grad = ctx.createRadialGradient(sx, sy, 1, sx, sy, r * 1.9);
        grad.addColorStop(0, "#fffbeb");
        grad.addColorStop(0.35, "rgba(255, 209, 102, 0.85)");
        grad.addColorStop(0.7, "rgba(92, 225, 255, 0.35)");
        grad.addColorStop(1, "rgba(92, 225, 255, 0)");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(sx, sy, r * 1.9, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        for (let i = 0; i < 8; i++) {
          const a = Math.PI / 4 * i + t * 1.8;
          const rad = i % 2 === 0 ? r * 0.72 : r * 0.24;
          const px = sx + Math.cos(a) * rad;
          const py = sy + Math.sin(a) * rad;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }
    drawParticles(ctx, m, sim) {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      for (const p of sim.particles) {
        const sx = m.originX + p.x * m.cellSize;
        const sy = m.originY + p.y * m.cellSize;
        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(sx, sy, p.radius, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    drawFloatingTexts(ctx, m, sim) {
      ctx.save();
      ctx.font = '700 13px "Chakra Petch", sans-serif';
      ctx.textAlign = "center";
      for (const ft of sim.floatingTexts) {
        const sx = m.originX + ft.x * m.cellSize;
        const sy = m.originY + ft.y * m.cellSize;
        ctx.globalAlpha = Math.min(1, ft.life / ft.maxLife * 1.4);
        ctx.fillStyle = "rgba(4, 8, 22, 0.8)";
        ctx.fillText(ft.text, sx + 1, sy + 1);
        ctx.fillStyle = ft.color;
        ctx.fillText(ft.text, sx, sy);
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

  // src/main.ts
  var DEFAULT_SAVE = {
    highScore: 0,
    unlockedLevel: 0,
    muted: false
  };
  async function bootstrap() {
    if (document.fonts && document.fonts.ready) {
      await document.fonts.ready.catch(() => {
      });
    }
    const canvas = document.getElementById("game-canvas");
    const ctx = canvas.getContext("2d");
    const hudEl = document.getElementById("hud");
    const titleOverlay = document.getElementById("title-overlay");
    const resultOverlay = document.getElementById("result-overlay");
    const hudLevelName = document.getElementById("hud-level-name");
    const hudLevelNum = document.getElementById("hud-level-num");
    const hudEnergy = document.getElementById("hud-energy");
    const hudEngrams = document.getElementById("hud-engrams");
    const hudIntegrityBar = document.getElementById("hud-integrity-bar");
    const hudIntegrityVal = document.getElementById("hud-integrity-val");
    const hudScore = document.getElementById("hud-score");
    const hintBar = document.getElementById("hint-bar");
    const btnStart = document.getElementById("btn-start");
    const btnMute = document.getElementById("btn-mute");
    const btnRestart = document.getElementById("btn-restart");
    const btnFirePulse = document.getElementById("btn-fire-pulse");
    const toolButtons = Array.from(document.querySelectorAll(".tool-btn"));
    const resultEyebrow = document.getElementById("result-eyebrow");
    const resultTitle = document.getElementById("result-title");
    const resultDesc = document.getElementById("result-desc");
    const resultScore = document.getElementById("result-score");
    const resultBest = document.getElementById("result-best");
    const resultStability = document.getElementById("result-stability");
    const btnResultAction = document.getElementById("btn-result-action");
    const isCoarse = window.matchMedia("(pointer: coarse)").matches;
    if (isCoarse) {
      hintBar.textContent = "Tap nodes to rotate or weave \xB7 Tap Cue or Fire Pulse to reinforce";
    }
    const loadedSave = await loadState("synapse_weaver_save", DEFAULT_SAVE);
    const saveData = {
      highScore: Number.isFinite(loadedSave?.highScore) ? loadedSave.highScore : 0,
      unlockedLevel: Number.isFinite(loadedSave?.unlockedLevel) ? loadedSave.unlockedLevel : 0,
      muted: Boolean(loadedSave?.muted)
    };
    const sound = new SoundEngine(saveData.muted);
    const renderer = new NeuralRenderer();
    let sim;
    const updateMuteLabel = () => {
      btnMute.textContent = sound.isMuted() ? "SFX OFF" : "SFX ON";
    };
    const syncHudAndOverlays = () => {
      if (!sim) return;
      const anchors = sim.getAnchorCounts();
      hudLevelName.textContent = sim.level.name;
      hudLevelNum.textContent = `${sim.levelIndex + 1} / ${LEVELS.length}`;
      hudEnergy.textContent = String(Math.floor(sim.energy));
      hudEngrams.textContent = `${anchors.consolidated} / ${anchors.total}`;
      const integ = Math.round(sim.integrity);
      hudIntegrityVal.textContent = `${integ}%`;
      hudIntegrityBar.style.width = `${integ}%`;
      hudIntegrityBar.classList.toggle("integrity-low", integ < 35);
      hudIntegrityVal.classList.toggle("danger-text", integ < 35);
      hudScore.textContent = String(sim.score);
      const isTitle = sim.screen === "title";
      const isPlaying = sim.screen === "playing";
      hudEl.classList.toggle("hidden", isTitle);
      titleOverlay.classList.toggle("hidden", !isTitle);
      resultOverlay.classList.toggle("hidden", isTitle || isPlaying);
      if (sim.screen === "level_clear") {
        resultEyebrow.textContent = `Circuit ${sim.levelIndex + 1} Consolidated`;
        resultTitle.textContent = "ENGRAM LOCKED";
        resultDesc.textContent = `You stabilized "${sim.level.name}" into long-term cortical memory.`;
        btnResultAction.textContent = "Next Circuit";
      } else if (sim.screen === "victory") {
        resultEyebrow.textContent = "Memory Palace Complete";
        resultTitle.textContent = "MIND ARCHITECT";
        resultDesc.textContent = "Every neural engram across all five circuits is permanently myelinated.";
        btnResultAction.textContent = "Play Again";
      } else if (sim.screen === "gameover") {
        resultEyebrow.textContent = "Synaptic Drift Overwhelmed";
        resultTitle.textContent = "MEMORY FADED";
        resultDesc.textContent = "Pathways decayed before consolidation. Fire spaced recall pulses to keep engrams alive.";
        btnResultAction.textContent = "Retry Circuit";
      }
      resultScore.textContent = String(sim.score);
      resultBest.textContent = String(sim.bestScore);
      resultStability.textContent = `${integ}%`;
      if (window.game) {
        window.game.state.screen = sim.screen;
        window.game.state.score = sim.score;
        window.game.state.lives = Math.max(0, Math.ceil(sim.integrity / 34));
        window.game.state.level = sim.levelIndex + 1;
        window.game.state.levelName = sim.level.name;
        window.game.state.energy = Math.floor(sim.energy);
        window.game.state.integrity = Math.round(sim.integrity);
        window.game.state.consolidatedAnchors = anchors.consolidated;
        window.game.state.totalAnchors = anchors.total;
        window.game.state.activePulses = sim.pulses.length;
        window.game.state.dreamEchoes = sim.dreamEchoes.length;
        window.game.state.sensorySparks = sim.sparks.length;
      }
    };
    const persistProgress = () => {
      saveData.highScore = Math.max(saveData.highScore, sim.bestScore);
      saveData.unlockedLevel = Math.max(saveData.unlockedLevel, sim.levelIndex);
      saveData.muted = sound.isMuted();
      void saveState("synapse_weaver_save", saveData);
    };
    sim = new SynapseSimulation(sound, {
      onStateChange: syncHudAndOverlays,
      onLevelClear: () => {
        persistProgress();
        syncHudAndOverlays();
      },
      onVictory: () => {
        persistProgress();
        syncHudAndOverlays();
      },
      onGameOver: () => {
        persistProgress();
        syncHudAndOverlays();
      }
    });
    sim.bestScore = saveData.highScore;
    registerAutoSave(
      () => ({
        synapse_weaver_save: {
          highScore: Math.max(saveData.highScore, sim.bestScore),
          unlockedLevel: Math.max(saveData.unlockedLevel, sim.levelIndex),
          muted: sound.isMuted()
        }
      }),
      { intervalMs: 12e3 }
    );
    let viewW = window.innerWidth;
    let viewH = window.innerHeight;
    const handleResize = () => {
      viewW = window.innerWidth;
      viewH = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(viewW * dpr);
      canvas.height = Math.floor(viewH * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    handleResize();
    window.addEventListener("resize", handleResize);
    const unlockAudio = () => {
      void sound.initAndUnlock();
    };
    const setTool = (tool) => {
      sim.tool = tool;
      for (const btn of toolButtons) {
        btn.classList.toggle("active", btn.dataset.tool === tool);
      }
      sound.playClick();
    };
    for (const btn of toolButtons) {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        unlockAudio();
        const t = btn.dataset.tool;
        if (t) setTool(t);
      });
    }
    btnStart.addEventListener("click", () => {
      unlockAudio();
      sim.startGame();
    });
    btnMute.addEventListener("click", () => {
      unlockAudio();
      sound.toggleMute();
      updateMuteLabel();
      persistProgress();
    });
    btnRestart.addEventListener("click", () => {
      unlockAudio();
      sim.restartLevel();
    });
    btnFirePulse.addEventListener("click", () => {
      unlockAudio();
      sim.fireRetrievalPulse();
    });
    btnResultAction.addEventListener("click", () => {
      unlockAudio();
      if (sim.screen === "level_clear" || sim.screen === "victory") {
        sim.nextLevel();
      } else {
        sim.restartLevel();
      }
    });
    canvas.addEventListener("contextmenu", (e) => e.preventDefault());
    canvas.addEventListener("pointermove", (e) => {
      const rect = canvas.getBoundingClientRect();
      const pos = renderer.screenToGrid(e.clientX - rect.left, e.clientY - rect.top);
      if (pos.col >= 0 && pos.col < sim.level.cols && pos.row >= 0 && pos.row < sim.level.rows) {
        sim.hoverCell = { col: pos.col, row: pos.row };
      } else {
        sim.hoverCell = null;
      }
    });
    canvas.addEventListener("pointerleave", () => {
      sim.hoverCell = null;
    });
    canvas.addEventListener("pointerdown", (e) => {
      unlockAudio();
      if (sim.screen !== "playing") return;
      const rect = canvas.getBoundingClientRect();
      const pos = renderer.screenToGrid(e.clientX - rect.left, e.clientY - rect.top);
      if (e.button === 0 && sim.tryCollectSparkAt(pos.gx, pos.gy)) {
        return;
      }
      if (pos.col >= 0 && pos.col < sim.level.cols && pos.row >= 0 && pos.row < sim.level.rows) {
        sim.interactCell(pos.col, pos.row, e.button === 2);
      }
    });
    window.addEventListener("keydown", (e) => {
      unlockAudio();
      if (e.code === "Space" || e.code === "Enter") {
        if (sim.screen === "title") {
          e.preventDefault();
          sim.startGame();
        } else if (sim.screen === "playing") {
          e.preventDefault();
          sim.fireRetrievalPulse();
        } else {
          e.preventDefault();
          if (sim.screen === "level_clear" || sim.screen === "victory") {
            sim.nextLevel();
          } else {
            sim.restartLevel();
          }
        }
        return;
      }
      if (sim.screen !== "playing") return;
      if (e.key === "1") setTool("auto");
      else if (e.key === "2") setTool("straight");
      else if (e.key === "3") setTool("elbow");
      else if (e.key === "4") setTool("tee");
      else if (e.key === "5") setTool("cross");
      else if (e.key === "6") setTool("prune");
      else if (e.key === "r" || e.key === "R") sim.restartLevel();
      else if (e.key === "m" || e.key === "M") {
        sound.toggleMute();
        updateMuteLabel();
        persistProgress();
      }
    });
    window.game = {
      state: {
        screen: sim.screen,
        score: sim.score,
        lives: 3,
        level: sim.levelIndex + 1,
        levelName: sim.level.name,
        energy: sim.energy,
        integrity: sim.integrity,
        consolidatedAnchors: 0,
        totalAnchors: 1,
        activePulses: 0,
        dreamEchoes: 0,
        sensorySparks: sim.sparks.length,
        player: { x: 0, y: 0 }
      },
      sim(seconds) {
        const steps = Math.max(1, Math.ceil(seconds / (1 / 60)));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          sim.step(dt);
        }
        syncHudAndOverlays();
        renderer.render(ctx, viewW, viewH, sim);
      },
      pause() {
        sim.paused = true;
      },
      resume() {
        sim.paused = false;
      },
      startGame() {
        sim.startGame();
      },
      firePulse() {
        sim.fireRetrievalPulse();
      },
      loadLevel(index) {
        sim.loadLevel(index, true);
      }
    };
    updateMuteLabel();
    syncHudAndOverlays();
    let lastTime = performance.now();
    const loop = (now) => {
      const dt = Math.min((now - lastTime) / 1e3, 0.05);
      lastTime = now;
      sim.step(dt);
      if (sim.screen === "playing") {
        const integ = Math.round(sim.integrity);
        hudIntegrityVal.textContent = `${integ}%`;
        hudIntegrityBar.style.width = `${integ}%`;
        hudIntegrityBar.classList.toggle("integrity-low", integ < 35);
        hudIntegrityVal.classList.toggle("danger-text", integ < 35);
        if (window.game) {
          window.game.state.integrity = integ;
          window.game.state.energy = Math.floor(sim.energy);
          window.game.state.activePulses = sim.pulses.length;
          window.game.state.dreamEchoes = sim.dreamEchoes.length;
          window.game.state.sensorySparks = sim.sparks.length;
        }
      }
      renderer.render(ctx, viewW, viewH, sim);
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }
  void bootstrap();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybS50cyIsICIuLi9zcmMvdHlwZXMudHMiLCAiLi4vc3JjL2xldmVscy50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvLnRzIiwgIi4uL3NyYy9hdWRpby50cyIsICIuLi9zcmMvc2ltdWxhdGlvbi50cyIsICIuLi9zcmMvcmVuZGVyZXIudHMiLCAiLi4vc3JjL21haW4udHMiXSwKICAic291cmNlc0NvbnRlbnQiOiBbIi8qKlxuICogQGZpbGVvdmVydmlldyBQbGF0Zm9ybSBzdG9yYWdlLCBhdXRvLXNhdmUsIGFuZCB0b3VjaC1nYW1lcGFkIGhlbHBlcnMgZm9yXG4gKiBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBXcmFwcyBgd2luZG93LnBpbGxvd2ZvcnQ/LnN0b3JhZ2VgICh3aXRoIGEgc2FmZSBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjayBmb3JcbiAqIGxvY2FsIHBsYXl0ZXN0cyBhbmQgc3RhbmRhbG9uZSBwcmV2aWV3cykgYW5kIGB3aW5kb3cucGlsbG93Zm9ydD8uZ2FtZXBhZGBcbiAqIHNvIGdhbWVzIGRvIG5vdCBuZWVkIHRvIHJlLWltcGxlbWVudCBwZXJzaXN0ZW5jZSBwbHVtYmluZyBvciByZWFkIFNESyBgLmQudHNgXG4gKiBmaWxlcyBvbiBldmVyeSBidWlsZC5cbiAqL1xuXG4vKiogQSB0b3VjaC1nYW1lcGFkIGJ1dHRvbiBzcGVjIG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgdHlwZSBHYW1lcGFkQnV0dG9uID0gdHJ1ZSB8IHN0cmluZyB8IHtsYWJlbDogc3RyaW5nOyBrZXk6IHN0cmluZ307XG5cbi8qKiBUb3VjaC1nYW1lcGFkIGNvbnRyb2wgbGF5b3V0IG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEdhbWVwYWRDb250cm9scyB7XG4gIGRwYWQ/OiB0cnVlIHwgJ2Fycm93cycgfCAnd2FzZCc7XG4gIGE/OiBHYW1lcGFkQnV0dG9uO1xuICBiPzogR2FtZXBhZEJ1dHRvbjtcbiAgeD86IEdhbWVwYWRCdXR0b247XG4gIHk/OiBHYW1lcGFkQnV0dG9uO1xuICBsb29rPzogKGR4OiBudW1iZXIsIGR5OiBudW1iZXIpID0+IHZvaWQ7XG4gIHpvb20/OiB0cnVlO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcmVnaXN0ZXJBdXRvU2F2ZSgpLCBtYXRjaGluZyBgcGlsbG93Zm9ydC9zdG9yYWdlLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdXRvU2F2ZU9wdGlvbnMge1xuICAvKiogUGVyaW9kaWMgc2F2ZSBpbnRlcnZhbCBpbiBtcyAoZGVmYXVsdCAxMDAwMCwgbWluIDEwMDA7IDAgZGlzYWJsZXMpLiAqL1xuICBpbnRlcnZhbE1zPzogbnVtYmVyO1xuICAvKiogV2hlbiBzZXQsIHBlcnNpc3RzIHRoZSBjYWxsYmFjaydzIHJldHVybiB2YWx1ZSB1bmRlciB0aGlzIHNpbmdsZSBrZXkuICovXG4gIGtleT86IHN0cmluZztcbn1cblxuLyoqIENhbGxiYWNrIHBhc3NlZCB0byByZWdpc3RlckF1dG9TYXZlKCkuICovXG5leHBvcnQgdHlwZSBBdXRvU2F2ZUNhbGxiYWNrID0gKFxuICByZWFzb246IHN0cmluZyxcbikgPT5cbiAgfCBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPlxuICB8IHVua25vd25cbiAgfCB2b2lkXG4gIHwgUHJvbWlzZTxSZWNvcmQ8c3RyaW5nLCB1bmtub3duPiB8IHVua25vd24gfCB2b2lkPjtcblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRTdG9yYWdlIHtcbiAgZ2V0PFQgPSB1bmtub3duPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlPzogVCk6IFByb21pc2U8VCB8IG51bGw+O1xuICBzZXQ8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPjtcbiAgZGVsZXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPjtcbiAgb25BdXRvU2F2ZShjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjaywgb3B0aW9ucz86IEF1dG9TYXZlT3B0aW9ucyk6ICgpID0+IHZvaWQ7XG59XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0R2xvYmFsIHtcbiAgc3RvcmFnZT86IFBpbGxvd2ZvcnRTdG9yYWdlO1xuICBnYW1lcGFkPzoge1xuICAgIHNldENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZDtcbiAgfTtcbn1cblxuLyoqXG4gKiBNYXggdGltZSAobXMpIHRvIHdhaXQgZm9yIHRoZSBwYXJlbnQtZnJhbWUgc3RvcmFnZSBicmlkZ2UgYmVmb3JlIGZhbGxpbmcgYmFja1xuICogdG8gYGxvY2FsU3RvcmFnZWAuIFByZXZlbnRzIDE1cyBmcmVlemVzIHdoZW4gYSBnYW1lIGlzIGVtYmVkZGVkIGluIGFuIGlmcmFtZVxuICogd2l0aG91dCBQaWxsb3dmb3J0J3Mgc3RvcmFnZSBob3N0IChlLmcuIFppcGxpbmUgU3hTIG9yIENyb3dkUGl4KS5cbiAqL1xuY29uc3QgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMgPSAyMDAwO1xuXG4vKiogU3RvcmFnZSBpbnN0YW5jZXMgdGhhdCB0aW1lZCBvdXQgd2l0aCBubyBob3N0IHJlc3BvbmRlciAoY2lyY3VpdCBicmVha2VyKS4gKi9cbmNvbnN0IHRpbWVkT3V0U3RvcmFnZXMgPSBuZXcgV2Vha1NldDxQaWxsb3dmb3J0U3RvcmFnZT4oKTtcblxuZnVuY3Rpb24gZ2V0UGlsbG93Zm9ydCgpOiBQaWxsb3dmb3J0R2xvYmFsIHwgdW5kZWZpbmVkIHtcbiAgcmV0dXJuIChnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH0pLnBpbGxvd2ZvcnQ7XG59XG5cbmZ1bmN0aW9uIGNhbGxIb3N0U3RvcmFnZTxUPihcbiAgc3RvcmFnZTogUGlsbG93Zm9ydFN0b3JhZ2UsXG4gIGZuOiAoKSA9PiBQcm9taXNlPFQ+LFxuKTogUHJvbWlzZTxUPiB7XG4gIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBQcm9taXNlLnJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gIH1cbiAgcmV0dXJuIG5ldyBQcm9taXNlPFQ+KChyZXNvbHZlLCByZWplY3QpID0+IHtcbiAgICBsZXQgc2V0dGxlZCA9IGZhbHNlO1xuICAgIGNvbnN0IHRpbWVyID0gc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICBpZiAoc2V0dGxlZCkgcmV0dXJuO1xuICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICB0aW1lZE91dFN0b3JhZ2VzLmFkZChzdG9yYWdlKTtcbiAgICAgIGNvbnNvbGUud2FybihcbiAgICAgICAgJ1t3ZWIta2l0XSBob3N0IHN0b3JhZ2UgdGltZWQgb3V0OyBmYWxsaW5nIGJhY2sgdG8gbG9jYWxTdG9yYWdlIGZvciB0aGlzIHNlc3Npb24uJyxcbiAgICAgICk7XG4gICAgICByZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICAgIH0sIEhPU1RfU1RPUkFHRV9USU1FT1VUX01TKTtcblxuICAgIFByb21pc2UucmVzb2x2ZSgpXG4gICAgICAudGhlbihmbilcbiAgICAgIC50aGVuKFxuICAgICAgICAodmFsdWUpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZXNvbHZlKHZhbHVlKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICAgIChlcnIpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZWplY3QoZXJyKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICApO1xuICB9KTtcbn1cblxuZnVuY3Rpb24gcmVhZExvY2FsU3RvcmFnZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogVCB7XG4gIHRyeSB7XG4gICAgY29uc3QgcmF3ID0gZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LmdldEl0ZW0oa2V5KTtcbiAgICBpZiAocmF3ID09PSBudWxsIHx8IHJhdyA9PT0gdW5kZWZpbmVkKSByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICAgIHJldHVybiBKU09OLnBhcnNlKHJhdykgYXMgVDtcbiAgfSBjYXRjaCB7XG4gICAgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgfVxufVxuXG5mdW5jdGlvbiB3cml0ZUxvY2FsU3RvcmFnZShrZXk6IHN0cmluZywgdmFsdWU6IHVua25vd24pOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICBpZiAodmFsdWUgPT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgY29uc3Qgc2VyaWFsaXplZCA9IEpTT04uc3RyaW5naWZ5KHZhbHVlKTtcbiAgICBpZiAoc2VyaWFsaXplZCAhPT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uc2V0SXRlbShrZXksIHNlcmlhbGl6ZWQpO1xuICAgIH1cbiAgfSBjYXRjaCB7XG4gICAgLy8gT3BhcXVlIGJsb2I6IGlmcmFtZXMgYW5kIHF1b3RhIGVycm9ycyB0aHJvdzsgaWdub3JlIHNhZmVseS5cbiAgfVxufVxuXG4vKipcbiAqIFJlYWRzIHBlcnNpc3RlZCBKU09OIGZvciBga2V5YCwgZmFsbGluZyBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgIGFuZCB0aGVuXG4gKiBgZGVmYXVsdFZhbHVlYCB3aGVuIG1pc3Npbmcgb3IgdW5yZWFkYWJsZS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGxvYWRTdGF0ZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5nZXQpIHtcbiAgICB0cnkge1xuICAgICAgY29uc3QgdmFsdWUgPSBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT5cbiAgICAgICAgc3RvcmFnZS5nZXQ8VD4oa2V5LCBkZWZhdWx0VmFsdWUpLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB2YWx1ZSA9PT0gbnVsbCB8fCB2YWx1ZSA9PT0gdW5kZWZpbmVkID8gZGVmYXVsdFZhbHVlIDogdmFsdWU7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICByZXR1cm4gcmVhZExvY2FsU3RvcmFnZShrZXksIGRlZmF1bHRWYWx1ZSk7XG59XG5cbi8qKlxuICogUGVyc2lzdHMgSlNPTi1zZXJpYWxpemFibGUgYHZhbHVlYCB1bmRlciBga2V5YCB2aWEgcGxhdGZvcm0gc3RvcmFnZSwgZmFsbGluZ1xuICogYmFjayB0byBgbG9jYWxTdG9yYWdlYC4gTmV2ZXIgdGhyb3dzIG9uIHN0b3JhZ2UgdW5hdmFpbGFiaWxpdHkuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBzYXZlU3RhdGU8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5zZXQpIHtcbiAgICB0cnkge1xuICAgICAgcmV0dXJuIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLnNldChrZXksIHZhbHVlKSk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB3cml0ZUxvY2FsU3RvcmFnZShrZXksIHZhbHVlKTtcbiAgcmV0dXJuIHZhbHVlO1xufVxuXG4vKiogRGVsZXRlcyBga2V5YCBmcm9tIHBsYXRmb3JtIHN0b3JhZ2UgKG9yIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrKS4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBkZWxldGVTdGF0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZGVsZXRlKSB7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLmRlbGV0ZShrZXkpKTtcbiAgICAgIHJldHVybjtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHRyeSB7XG4gICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGluIG9wYXF1ZSBpZnJhbWVzLlxuICB9XG59XG5cbmZ1bmN0aW9uIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IHZvaWQge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgd3JpdGVMb2NhbFN0b3JhZ2Uob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGZvciAoY29uc3QgW2ssIHZdIG9mIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pKSB7XG4gICAgICBpZiAodiAhPT0gdW5kZWZpbmVkKSB3cml0ZUxvY2FsU3RvcmFnZShrLCB2KTtcbiAgICB9XG4gIH1cbn1cblxuYXN5bmMgZnVuY3Rpb24gcGVyc2lzdEF1dG9TYXZlUmVzdWx0KFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiBQcm9taXNlPHZvaWQ+IHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIGF3YWl0IHNhdmVTdGF0ZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KVxuICAgICAgICAuZmlsdGVyKChbLCB2XSkgPT4gdiAhPT0gdW5kZWZpbmVkKVxuICAgICAgICAubWFwKChbaywgdl0pID0+IHNhdmVTdGF0ZShrLCB2KSksXG4gICAgKTtcbiAgfVxufVxuXG4vKipcbiAqIFJlZ2lzdGVycyBhbiBhdXRvLXNhdmUgY2FsbGJhY2sgdXNpbmcgYHBpbGxvd2ZvcnQuc3RvcmFnZS5vbkF1dG9TYXZlYCB3aGVuXG4gKiBhdmFpbGFibGUsIG9yIGZhbGxzIGJhY2sgdG8gYHZpc2liaWxpdHljaGFuZ2VgLCBgcGFnZWhpZGVgLCBhbmQgYSBwZXJpb2RpY1xuICogdGltZXIgd3JpdGluZyB0aHJvdWdoIGBzYXZlU3RhdGVgLiBSZXR1cm5zIGB1bnN1YnNjcmliZSgpYC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHJlZ2lzdGVyQXV0b1NhdmUoXG4gIGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMgPSB7fSxcbik6ICgpID0+IHZvaWQge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8ub25BdXRvU2F2ZSAmJiAhdGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gc3RvcmFnZS5vbkF1dG9TYXZlKGFzeW5jIChyZWFzb24pID0+IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICAgICAgcmV0dXJuIHVuZGVmaW5lZDtcbiAgICAgIH1cbiAgICAgIC8vIE1pcnJvciB0byBsb2NhbFN0b3JhZ2UgKGNhdWdodCBuby1vcCBpbiByZWFsIFBpbGxvd2ZvcnQgZ2FtZSBpZnJhbWVzKVxuICAgICAgLy8gc28gaG9zdGxlc3MgaWZyYW1lcyBzdGlsbCBwZXJzaXN0IGlmIG5vIGVhcmxpZXIgcmVhZCB0aW1lZCBvdXQsIHdoaWxlXG4gICAgICAvLyByZXR1cm5pbmcgYGRhdGFgIHByZXNlcnZlcyBzdG9yYWdlLmpzJ3Mgc2V0QmF0Y2ggKyBmbHVzaEltbWVkaWF0ZS5cbiAgICAgIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoZGF0YSwgb3B0aW9ucyk7XG4gICAgICByZXR1cm4gZGF0YTtcbiAgICB9LCBvcHRpb25zKTtcbiAgfVxuXG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBjb25zdCBydW4gPSBhc3luYyAocmVhc29uOiBzdHJpbmcpID0+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICB0cnkge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgfSBjYXRjaCAoZXJyb3IpIHtcbiAgICAgIGNvbnNvbGUuZXJyb3IoJ1t3ZWIta2l0XSBhdXRvLXNhdmU6JywgZXJyb3IpO1xuICAgIH1cbiAgfTtcblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3QgbGlzdGVuZXJPcHRzID0ge3NpZ25hbDogYWJvcnQuc2lnbmFsfTtcbiAgY29uc3QgZG9jID0gKGdsb2JhbFRoaXMgYXMge2RvY3VtZW50PzogRG9jdW1lbnR9KS5kb2N1bWVudDtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgZG9jPy5hZGRFdmVudExpc3RlbmVyKFxuICAgICd2aXNpYmlsaXR5Y2hhbmdlJyxcbiAgICAoKSA9PiB7XG4gICAgICBpZiAoZG9jPy52aXNpYmlsaXR5U3RhdGUgPT09ICdoaWRkZW4nKSB2b2lkIHJ1bigndmlzaWJpbGl0eWNoYW5nZScpO1xuICAgIH0sXG4gICAgbGlzdGVuZXJPcHRzLFxuICApO1xuICB3aW4/LmFkZEV2ZW50TGlzdGVuZXIoJ3BhZ2VoaWRlJywgKCkgPT4gdm9pZCBydW4oJ3BhZ2VoaWRlJyksIGxpc3RlbmVyT3B0cyk7XG5cbiAgY29uc3QgcmF3SW50ZXJ2YWwgPSBvcHRpb25zLmludGVydmFsTXMgPz8gMTAwMDA7XG4gIGxldCB0aW1lcjogUmV0dXJuVHlwZTx0eXBlb2Ygc2V0SW50ZXJ2YWw+IHwgbnVsbCA9IG51bGw7XG4gIGlmIChOdW1iZXIuaXNGaW5pdGUocmF3SW50ZXJ2YWwpICYmIHJhd0ludGVydmFsID4gMCkge1xuICAgIGNvbnN0IGNsYW1wZWRNcyA9IE1hdGgubWF4KDEwMDAsIHJhd0ludGVydmFsKTtcbiAgICB0aW1lciA9IHNldEludGVydmFsKCgpID0+IHZvaWQgcnVuKCdpbnRlcnZhbCcpLCBjbGFtcGVkTXMpO1xuICB9XG5cbiAgcmV0dXJuICgpID0+IHtcbiAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgYWJvcnQuYWJvcnQoKTtcbiAgICBpZiAodGltZXIgIT09IG51bGwpIGNsZWFySW50ZXJ2YWwodGltZXIpO1xuICB9O1xufVxuXG4vKipcbiAqIFNob3dzIG9yIHVwZGF0ZXMgdG91Y2ggY29udHJvbHMgb24gcGhvbmVzLCBvciBoaWRlcyB0aGVtIHdoZW4gYG51bGxgLlxuICogU2FmZSBuby1vcCB3aGVuIHRoZSB0b3VjaC1nYW1lcGFkIHNjcmlwdCBpcyBub3QgbG9hZGVkLlxuICovXG5leHBvcnQgZnVuY3Rpb24gc2V0VG91Y2hDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQge1xuICB0cnkge1xuICAgIChcbiAgICAgIGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfVxuICAgICkucGlsbG93Zm9ydD8uZ2FtZXBhZD8uc2V0Q29udHJvbHMoY29udHJvbHMpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaWYgdG91Y2gtZ2FtZXBhZCBob3N0IHNjcmlwdCBpcyB1bmF2YWlsYWJsZS5cbiAgfVxufVxuIiwgIi8vIERpcmVjdGlvbiBiaXRtYXNrczogTm9ydGg9MSwgRWFzdD0yLCBTb3V0aD00LCBXZXN0PThcbmV4cG9ydCBjb25zdCBESVJfTiA9IDE7XG5leHBvcnQgY29uc3QgRElSX0UgPSAyO1xuZXhwb3J0IGNvbnN0IERJUl9TID0gNDtcbmV4cG9ydCBjb25zdCBESVJfVyA9IDg7XG5cbmV4cG9ydCBjb25zdCBBTExfRElSUyA9IFtESVJfTiwgRElSX0UsIERJUl9TLCBESVJfV10gYXMgY29uc3Q7XG5cbmV4cG9ydCBjb25zdCBESVJfREVMVEE6IFJlY29yZDxudW1iZXIsIHsgZGM6IG51bWJlcjsgZHI6IG51bWJlcjsgb3BwOiBudW1iZXIgfT4gPSB7XG4gIFtESVJfTl06IHsgZGM6IDAsIGRyOiAtMSwgb3BwOiBESVJfUyB9LFxuICBbRElSX0VdOiB7IGRjOiAxLCBkcjogMCwgb3BwOiBESVJfVyB9LFxuICBbRElSX1NdOiB7IGRjOiAwLCBkcjogMSwgb3BwOiBESVJfTiB9LFxuICBbRElSX1ddOiB7IGRjOiAtMSwgZHI6IDAsIG9wcDogRElSX0UgfSxcbn07XG5cbmV4cG9ydCB0eXBlIENlbGxLaW5kID0gJ2VtcHR5JyB8ICdjdWUnIHwgJ2FuY2hvcicgfCAnY29uZHVpdCcgfCAncmVsYXknIHwgJ2JhcnJpZXInO1xuXG5leHBvcnQgdHlwZSBDb25kdWl0U2hhcGUgPSAnc3RyYWlnaHQnIHwgJ2VsYm93JyB8ICd0ZWUnIHwgJ2Nyb3NzJztcblxuZXhwb3J0IHR5cGUgVG9vbE1vZGUgPSAnYXV0bycgfCAnc3RyYWlnaHQnIHwgJ2VsYm93JyB8ICd0ZWUnIHwgJ2Nyb3NzJyB8ICdwcnVuZSc7XG5cbmV4cG9ydCB0eXBlIEdhbWVTY3JlZW4gPSAndGl0bGUnIHwgJ3BsYXlpbmcnIHwgJ2xldmVsX2NsZWFyJyB8ICd2aWN0b3J5JyB8ICdnYW1lb3Zlcic7XG5cbmV4cG9ydCBpbnRlcmZhY2UgQ2VsbFN0YXRlIHtcbiAgY29sOiBudW1iZXI7XG4gIHJvdzogbnVtYmVyO1xuICBraW5kOiBDZWxsS2luZDtcbiAgc2hhcGU/OiBDb25kdWl0U2hhcGU7XG4gIHJvdGF0aW9uOiBudW1iZXI7IC8vIDAuLjMgKDkwIGRlZyBjbG9ja3dpc2Ugc3RlcHMpXG4gIHZpc3VhbEFuZ2xlOiBudW1iZXI7IC8vIFNtb290aGx5IGludGVycG9sYXRlZCByYWRpYW5zIGZvciBjcmlzcCByb3RhdGlvbiBhbmltYXRpb25cbiAgZml4ZWRNYXNrOiBudW1iZXI7IC8vIFVzZWQgZm9yIGN1ZSwgYW5jaG9yLCByZWxheVxuICBzdHJlbmd0aDogbnVtYmVyOyAvLyAwLi4xIGZvciBjb25kdWl0cyAoZGVjYXlzIG92ZXIgdGltZSBpZiB1bm15ZWxpbmF0ZWQpXG4gIG15ZWxpbmF0ZWQ6IGJvb2xlYW47IC8vIFRydWUgb25jZSBsaW5rZWQgdG8gYSBjb25zb2xpZGF0ZWQgYW5jaG9yXG4gIGxvY2tlZDogYm9vbGVhbjsgLy8gUHJlLXBsYWNlZCBmaXhlZCBub2RlIChjdWUvYW5jaG9yL3JlbGF5L2JhcnJpZXIpXG4gIGxhc3RQdWxzZVRpbWU6IG51bWJlcjsgLy8gU2ltIHRpbWUgb2YgbGFzdCBwdWxzZSBwYXNzaW5nIHRocm91Z2hcbiAgLy8gQW5jaG9yLXNwZWNpZmljIHN0YXRlXG4gIGNvbnNvbGlkYXRpb246IG51bWJlcjsgLy8gMC4uMVxuICBjb25zb2xpZGF0ZWQ6IGJvb2xlYW47XG4gIHJlY2FsbENvb2xkb3duOiBudW1iZXI7IC8vIFNlY29uZHMgc2luY2UgbGFzdCBwdWxzZSBoaXQgdGhpcyBhbmNob3IgKHNwYWNlZCByZWNhbGwgd2luZG93KVxuICAvLyBDdWUtc3BlY2lmaWMgc3RhdGVcbiAgY3VlUHVsc2VGbGFzaDogbnVtYmVyOyAvLyAwLi4xIHZpc3VhbCBmbGFzaFxuICAvLyBDb25uZWN0aXZpdHkgY2FjaGUgKHVwZGF0ZWQgd2hlbmV2ZXIgZ3JpZCBjaGFuZ2VzKVxuICBwb3dlcmVkOiBib29sZWFuO1xufVxuXG5leHBvcnQgaW50ZXJmYWNlIERyZWFtRWNobyB7XG4gIGlkOiBudW1iZXI7XG4gIGNvbDogbnVtYmVyO1xuICByb3c6IG51bWJlcjtcbiAgc2hhcGU6IENvbmR1aXRTaGFwZTtcbiAgcm90YXRpb246IG51bWJlcjtcbiAgdHRsOiBudW1iZXI7IC8vIFJlbWFpbmluZyBzZWNvbmRzXG4gIG1heFR0bDogbnVtYmVyO1xufVxuXG5leHBvcnQgaW50ZXJmYWNlIFB1bHNlUGFja2V0IHtcbiAgaWQ6IG51bWJlcjtcbiAgcGF0aDogQXJyYXk8eyBjb2w6IG51bWJlcjsgcm93OiBudW1iZXIgfT47XG4gIHNlZ21lbnRJbmRleDogbnVtYmVyO1xuICBzZWdtZW50VDogbnVtYmVyOyAvLyAwLi4xIGFsb25nIGN1cnJlbnQgc2VnbWVudFxuICBzcGVlZDogbnVtYmVyOyAvLyBjZWxscyBwZXIgc2Vjb25kXG4gIHBvdGVuY3k6IG51bWJlcjsgLy8gMS4wIGJhc2UsIGJvb3N0ZWQgYnkgcmVsYXlzXG4gIGh1ZTogJ2dvbGQnIHwgJ2N5YW4nO1xuICB0YXJnZXRBbmNob3I6IGJvb2xlYW47XG59XG5cbmV4cG9ydCBpbnRlcmZhY2UgU2Vuc29yeVNwYXJrIHtcbiAgaWQ6IG51bWJlcjtcbiAgLy8gTm9ybWFsaXplZCBncmlkLXNwYWNlIGNvb3JkaW5hdGVzICgwLi5jb2xzLCAwLi5yb3dzKVxuICBneDogbnVtYmVyO1xuICBneTogbnVtYmVyO1xuICB2eDogbnVtYmVyO1xuICB2eTogbnVtYmVyO1xuICBwaGFzZTogbnVtYmVyO1xuICBlbmVyZ3lWYWx1ZTogbnVtYmVyO1xuICB0dGw6IG51bWJlcjtcbiAgbWF4VHRsOiBudW1iZXI7XG59XG5cbmV4cG9ydCBpbnRlcmZhY2UgUGFydGljbGUge1xuICB4OiBudW1iZXI7XG4gIHk6IG51bWJlcjtcbiAgdng6IG51bWJlcjtcbiAgdnk6IG51bWJlcjtcbiAgcmFkaXVzOiBudW1iZXI7XG4gIGNvbG9yOiBzdHJpbmc7XG4gIGFscGhhOiBudW1iZXI7XG4gIGxpZmU6IG51bWJlcjtcbiAgbWF4TGlmZTogbnVtYmVyO1xufVxuXG5leHBvcnQgaW50ZXJmYWNlIEZsb2F0aW5nVGV4dCB7XG4gIHg6IG51bWJlcjtcbiAgeTogbnVtYmVyO1xuICB0ZXh0OiBzdHJpbmc7XG4gIGNvbG9yOiBzdHJpbmc7XG4gIGxpZmU6IG51bWJlcjtcbiAgbWF4TGlmZTogbnVtYmVyO1xufVxuXG5leHBvcnQgaW50ZXJmYWNlIExldmVsQ2VsbERlZiB7XG4gIGNvbDogbnVtYmVyO1xuICByb3c6IG51bWJlcjtcbiAga2luZDogQ2VsbEtpbmQ7XG4gIHNoYXBlPzogQ29uZHVpdFNoYXBlO1xuICByb3RhdGlvbj86IG51bWJlcjtcbiAgbWFzaz86IG51bWJlcjsgLy8gRm9yIGN1ZSAvIGFuY2hvciAvIHJlbGF5XG59XG5cbmV4cG9ydCBpbnRlcmZhY2UgTGV2ZWxEZWYge1xuICBpZDogbnVtYmVyO1xuICBuYW1lOiBzdHJpbmc7XG4gIHN1YnRpdGxlOiBzdHJpbmc7XG4gIGNvbHM6IG51bWJlcjtcbiAgcm93czogbnVtYmVyO1xuICBzdGFydEVuZXJneTogbnVtYmVyO1xuICBkcmlmdFJhdGU6IG51bWJlcjsgLy8gU3RyZW5ndGggbG9zdCBwZXIgc2Vjb25kIG9uIHVubXllbGluYXRlZCBjb25kdWl0c1xuICBzcGFya0ludGVydmFsOiBudW1iZXI7IC8vIFNlY29uZHMgYmV0d2VlbiBkcmlmdGluZyBzZW5zb3J5IHNwYXJrIHNwYXduc1xuICBjZWxsczogTGV2ZWxDZWxsRGVmW107XG59XG5cbmV4cG9ydCBpbnRlcmZhY2UgU2F2ZURhdGEge1xuICBoaWdoU2NvcmU6IG51bWJlcjtcbiAgdW5sb2NrZWRMZXZlbDogbnVtYmVyO1xuICBtdXRlZDogYm9vbGVhbjtcbn1cblxuZXhwb3J0IGludGVyZmFjZSBHYW1lSGFuZGxlIHtcbiAgc3RhdGU6IHtcbiAgICBzY3JlZW46IEdhbWVTY3JlZW47XG4gICAgc2NvcmU6IG51bWJlcjtcbiAgICBsaXZlczogbnVtYmVyO1xuICAgIGxldmVsOiBudW1iZXI7XG4gICAgbGV2ZWxOYW1lOiBzdHJpbmc7XG4gICAgZW5lcmd5OiBudW1iZXI7XG4gICAgaW50ZWdyaXR5OiBudW1iZXI7XG4gICAgY29uc29saWRhdGVkQW5jaG9yczogbnVtYmVyO1xuICAgIHRvdGFsQW5jaG9yczogbnVtYmVyO1xuICAgIGFjdGl2ZVB1bHNlczogbnVtYmVyO1xuICAgIGRyZWFtRWNob2VzOiBudW1iZXI7XG4gICAgc2Vuc29yeVNwYXJrczogbnVtYmVyO1xuICAgIHBsYXllcjogeyB4OiBudW1iZXI7IHk6IG51bWJlciB9O1xuICB9O1xuICBzaW0oc2Vjb25kczogbnVtYmVyKTogdm9pZDtcbiAgcGF1c2UoKTogdm9pZDtcbiAgcmVzdW1lKCk6IHZvaWQ7XG4gIHN0YXJ0R2FtZSgpOiB2b2lkO1xuICBmaXJlUHVsc2UoKTogdm9pZDtcbiAgbG9hZExldmVsKGluZGV4OiBudW1iZXIpOiB2b2lkO1xufVxuXG5kZWNsYXJlIGdsb2JhbCB7XG4gIGludGVyZmFjZSBXaW5kb3cge1xuICAgIGdhbWU/OiBHYW1lSGFuZGxlO1xuICB9XG59XG4iLCAiaW1wb3J0IHsgRElSX0UsIERJUl9OLCBESVJfUywgRElSX1csIExldmVsRGVmIH0gZnJvbSAnLi90eXBlcyc7XG5cbi8qKlxuICogNSBlc2NhbGF0aW5nIE1lbW9yeSBQYWxhY2UgJiBTeW5hcHRpYyBQbGFzdGljaXR5IGNpcmN1aXRzLlxuICogRWFjaCBsZXZlbCBzdGFydHMgd2l0aCBhIG1peCBvZiBwcmUtcGxhY2VkIChwYXJ0aWFsbHkgcm90YXRlZCkgY29uZHVpdHNcbiAqIGFuZCBvcGVuIG5ldXJhbCBjZWxscyBzbyBwbGF5ZXJzIGV4cGVyaWVuY2UgaW1tZWRpYXRlIHRhY3RpbGUgcm90YXRpb25cbiAqIGFuZCBjcmVhdGl2ZSBwYXRod2F5IHdlYXZpbmcuXG4gKi9cbmV4cG9ydCBjb25zdCBMRVZFTFM6IExldmVsRGVmW10gPSBbXG4gIHtcbiAgICBpZDogMSxcbiAgICBuYW1lOiAnRmlyc3QgRW5ncmFtJyxcbiAgICBzdWJ0aXRsZTogJ1JvdGF0ZSBjb25kdWl0cyBhbmQgZmlyZSBzcGFjZWQgcmVjYWxsIHB1bHNlcycsXG4gICAgY29sczogNSxcbiAgICByb3dzOiA1LFxuICAgIHN0YXJ0RW5lcmd5OiA2NSxcbiAgICBkcmlmdFJhdGU6IDAuMDIyLFxuICAgIHNwYXJrSW50ZXJ2YWw6IDYuMCxcbiAgICBjZWxsczogW1xuICAgICAgeyBjb2w6IDAsIHJvdzogMiwga2luZDogJ2N1ZScsIG1hc2s6IERJUl9FIH0sXG4gICAgICB7IGNvbDogMSwgcm93OiAyLCBraW5kOiAnY29uZHVpdCcsIHNoYXBlOiAnc3RyYWlnaHQnLCByb3RhdGlvbjogMSB9LCAvLyBuZWVkcyAxIGNsaWNrIC0+IEUtV1xuICAgICAgeyBjb2w6IDIsIHJvdzogMiwga2luZDogJ2NvbmR1aXQnLCBzaGFwZTogJ2VsYm93Jywgcm90YXRpb246IDAgfSwgLy8gcm90YXRlIHRvIFctUyBvciBXLU5cbiAgICAgIHsgY29sOiAyLCByb3c6IDEsIGtpbmQ6ICdjb25kdWl0Jywgc2hhcGU6ICdlbGJvdycsIHJvdGF0aW9uOiAzIH0sXG4gICAgICB7IGNvbDogMywgcm93OiAxLCBraW5kOiAnY29uZHVpdCcsIHNoYXBlOiAnc3RyYWlnaHQnLCByb3RhdGlvbjogMSB9LFxuICAgICAgeyBjb2w6IDQsIHJvdzogMSwga2luZDogJ2FuY2hvcicsIG1hc2s6IERJUl9XIH0sXG4gICAgXSxcbiAgfSxcbiAge1xuICAgIGlkOiAyLFxuICAgIG5hbWU6ICdEdWFsIEFzc29jaWF0aW9uJyxcbiAgICBzdWJ0aXRsZTogJ0JyYW5jaCBvbmUgc2Vuc29yeSBjdWUgYWNyb3NzIHR3byBjb3J0ZXggYW5jaG9ycycsXG4gICAgY29sczogNixcbiAgICByb3dzOiA1LFxuICAgIHN0YXJ0RW5lcmd5OiA3NSxcbiAgICBkcmlmdFJhdGU6IDAuMDI2LFxuICAgIHNwYXJrSW50ZXJ2YWw6IDUuNSxcbiAgICBjZWxsczogW1xuICAgICAgeyBjb2w6IDAsIHJvdzogMiwga2luZDogJ2N1ZScsIG1hc2s6IERJUl9FIH0sXG4gICAgICB7IGNvbDogMSwgcm93OiAyLCBraW5kOiAnY29uZHVpdCcsIHNoYXBlOiAnc3RyYWlnaHQnLCByb3RhdGlvbjogMCB9LFxuICAgICAgeyBjb2w6IDIsIHJvdzogMiwga2luZDogJ2NvbmR1aXQnLCBzaGFwZTogJ3RlZScsIHJvdGF0aW9uOiAxIH0sIC8vIHJvdGF0ZSB0byBOLVMtV1xuICAgICAgeyBjb2w6IDIsIHJvdzogMSwga2luZDogJ2NvbmR1aXQnLCBzaGFwZTogJ2VsYm93Jywgcm90YXRpb246IDIgfSxcbiAgICAgIHsgY29sOiAzLCByb3c6IDEsIGtpbmQ6ICdjb25kdWl0Jywgc2hhcGU6ICdzdHJhaWdodCcsIHJvdGF0aW9uOiAxIH0sXG4gICAgICB7IGNvbDogNCwgcm93OiAxLCBraW5kOiAnY29uZHVpdCcsIHNoYXBlOiAnc3RyYWlnaHQnLCByb3RhdGlvbjogMCB9LFxuICAgICAgeyBjb2w6IDUsIHJvdzogMSwga2luZDogJ2FuY2hvcicsIG1hc2s6IERJUl9XIH0sXG4gICAgICB7IGNvbDogMiwgcm93OiAzLCBraW5kOiAnY29uZHVpdCcsIHNoYXBlOiAnZWxib3cnLCByb3RhdGlvbjogMyB9LFxuICAgICAgeyBjb2w6IDMsIHJvdzogMywga2luZDogJ2NvbmR1aXQnLCBzaGFwZTogJ3N0cmFpZ2h0Jywgcm90YXRpb246IDEgfSxcbiAgICAgIC8vIGNvbCA0LCByb3cgMyBpbnRlbnRpb25hbGx5IGVtcHR5IGZvciB0aGUgcGxheWVyIHRvIHdlYXZlIVxuICAgICAgeyBjb2w6IDUsIHJvdzogMywga2luZDogJ2FuY2hvcicsIG1hc2s6IERJUl9XIH0sXG4gICAgXSxcbiAgfSxcbiAge1xuICAgIGlkOiAzLFxuICAgIG5hbWU6ICdDcm9zcy1Nb2RhbCBCcmlkZ2UnLFxuICAgIHN1YnRpdGxlOiAnU3luY2hyb25pemUgdHdvIGVuc2VtYmxlcyBhY3Jvc3MgYSBzeW5hcHRpYyBicmlkZ2UnLFxuICAgIGNvbHM6IDYsXG4gICAgcm93czogNixcbiAgICBzdGFydEVuZXJneTogODUsXG4gICAgZHJpZnRSYXRlOiAwLjAzLFxuICAgIHNwYXJrSW50ZXJ2YWw6IDUuMCxcbiAgICBjZWxsczogW1xuICAgICAgeyBjb2w6IDAsIHJvdzogMSwga2luZDogJ2N1ZScsIG1hc2s6IERJUl9FIH0sXG4gICAgICB7IGNvbDogMCwgcm93OiA0LCBraW5kOiAnY3VlJywgbWFzazogRElSX0UgfSxcbiAgICAgIHsgY29sOiA1LCByb3c6IDEsIGtpbmQ6ICdhbmNob3InLCBtYXNrOiBESVJfVyB9LFxuICAgICAgeyBjb2w6IDUsIHJvdzogNCwga2luZDogJ2FuY2hvcicsIG1hc2s6IERJUl9XIH0sXG4gICAgICB7IGNvbDogMiwgcm93OiAyLCBraW5kOiAnYmFycmllcicgfSxcbiAgICAgIHsgY29sOiAzLCByb3c6IDMsIGtpbmQ6ICdiYXJyaWVyJyB9LFxuICAgICAgeyBjb2w6IDEsIHJvdzogMSwga2luZDogJ2NvbmR1aXQnLCBzaGFwZTogJ3N0cmFpZ2h0Jywgcm90YXRpb246IDEgfSxcbiAgICAgIHsgY29sOiAyLCByb3c6IDEsIGtpbmQ6ICdjb25kdWl0Jywgc2hhcGU6ICdzdHJhaWdodCcsIHJvdGF0aW9uOiAwIH0sXG4gICAgICB7IGNvbDogMywgcm93OiAxLCBraW5kOiAnY29uZHVpdCcsIHNoYXBlOiAndGVlJywgcm90YXRpb246IDAgfSxcbiAgICAgIHsgY29sOiA0LCByb3c6IDEsIGtpbmQ6ICdjb25kdWl0Jywgc2hhcGU6ICdzdHJhaWdodCcsIHJvdGF0aW9uOiAxIH0sXG4gICAgICB7IGNvbDogMSwgcm93OiA0LCBraW5kOiAnY29uZHVpdCcsIHNoYXBlOiAnc3RyYWlnaHQnLCByb3RhdGlvbjogMSB9LFxuICAgICAgeyBjb2w6IDIsIHJvdzogNCwga2luZDogJ2NvbmR1aXQnLCBzaGFwZTogJ3RlZScsIHJvdGF0aW9uOiAyIH0sXG4gICAgICB7IGNvbDogMywgcm93OiA0LCBraW5kOiAnY29uZHVpdCcsIHNoYXBlOiAnc3RyYWlnaHQnLCByb3RhdGlvbjogMCB9LFxuICAgICAgeyBjb2w6IDQsIHJvdzogNCwga2luZDogJ2NvbmR1aXQnLCBzaGFwZTogJ3N0cmFpZ2h0Jywgcm90YXRpb246IDEgfSxcbiAgICAgIHsgY29sOiAzLCByb3c6IDIsIGtpbmQ6ICdyZWxheScsIG1hc2s6IERJUl9OIHwgRElSX1MgfCBESVJfRSB8IERJUl9XIH0sXG4gICAgXSxcbiAgfSxcbiAge1xuICAgIGlkOiA0LFxuICAgIG5hbWU6ICdIaXBwb2NhbXBhbCBMb29wJyxcbiAgICBzdWJ0aXRsZTogJ01haW50YWluIHRocmVlIGNvcnRpY2FsIGFuY2hvcnMgdmlhIGEgbXllbGluIHJlbGF5JyxcbiAgICBjb2xzOiA3LFxuICAgIHJvd3M6IDYsXG4gICAgc3RhcnRFbmVyZ3k6IDk1LFxuICAgIGRyaWZ0UmF0ZTogMC4wMzMsXG4gICAgc3BhcmtJbnRlcnZhbDogNC44LFxuICAgIGNlbGxzOiBbXG4gICAgICB7IGNvbDogMCwgcm93OiAxLCBraW5kOiAnY3VlJywgbWFzazogRElSX0UgfSxcbiAgICAgIHsgY29sOiAwLCByb3c6IDQsIGtpbmQ6ICdjdWUnLCBtYXNrOiBESVJfRSB9LFxuICAgICAgeyBjb2w6IDYsIHJvdzogMCwga2luZDogJ2FuY2hvcicsIG1hc2s6IERJUl9XIH0sXG4gICAgICB7IGNvbDogNiwgcm93OiAzLCBraW5kOiAnYW5jaG9yJywgbWFzazogRElSX1cgfSxcbiAgICAgIHsgY29sOiA2LCByb3c6IDUsIGtpbmQ6ICdhbmNob3InLCBtYXNrOiBESVJfVyB9LFxuICAgICAgeyBjb2w6IDMsIHJvdzogMiwga2luZDogJ3JlbGF5JywgbWFzazogRElSX04gfCBESVJfRSB8IERJUl9TIHwgRElSX1cgfSxcbiAgICAgIHsgY29sOiAyLCByb3c6IDMsIGtpbmQ6ICdiYXJyaWVyJyB9LFxuICAgICAgeyBjb2w6IDQsIHJvdzogMSwga2luZDogJ2JhcnJpZXInIH0sXG4gICAgICB7IGNvbDogNCwgcm93OiA0LCBraW5kOiAnYmFycmllcicgfSxcbiAgICAgIHsgY29sOiAxLCByb3c6IDEsIGtpbmQ6ICdjb25kdWl0Jywgc2hhcGU6ICdzdHJhaWdodCcsIHJvdGF0aW9uOiAwIH0sXG4gICAgICB7IGNvbDogMiwgcm93OiAxLCBraW5kOiAnY29uZHVpdCcsIHNoYXBlOiAnZWxib3cnLCByb3RhdGlvbjogMSB9LFxuICAgICAgeyBjb2w6IDIsIHJvdzogMiwga2luZDogJ2NvbmR1aXQnLCBzaGFwZTogJ2VsYm93Jywgcm90YXRpb246IDIgfSxcbiAgICAgIHsgY29sOiAzLCByb3c6IDAsIGtpbmQ6ICdjb25kdWl0Jywgc2hhcGU6ICdlbGJvdycsIHJvdGF0aW9uOiAwIH0sXG4gICAgICB7IGNvbDogNCwgcm93OiAwLCBraW5kOiAnY29uZHVpdCcsIHNoYXBlOiAnc3RyYWlnaHQnLCByb3RhdGlvbjogMSB9LFxuICAgICAgeyBjb2w6IDUsIHJvdzogMCwga2luZDogJ2NvbmR1aXQnLCBzaGFwZTogJ3N0cmFpZ2h0Jywgcm90YXRpb246IDAgfSxcbiAgICAgIHsgY29sOiAxLCByb3c6IDQsIGtpbmQ6ICdjb25kdWl0Jywgc2hhcGU6ICdzdHJhaWdodCcsIHJvdGF0aW9uOiAxIH0sXG4gICAgICB7IGNvbDogMiwgcm93OiA0LCBraW5kOiAnY29uZHVpdCcsIHNoYXBlOiAnZWxib3cnLCByb3RhdGlvbjogMCB9LFxuICAgICAgeyBjb2w6IDMsIHJvdzogNCwga2luZDogJ2NvbmR1aXQnLCBzaGFwZTogJ3RlZScsIHJvdGF0aW9uOiAxIH0sXG4gICAgICB7IGNvbDogNSwgcm93OiAzLCBraW5kOiAnY29uZHVpdCcsIHNoYXBlOiAnc3RyYWlnaHQnLCByb3RhdGlvbjogMSB9LFxuICAgICAgeyBjb2w6IDUsIHJvdzogNSwga2luZDogJ2NvbmR1aXQnLCBzaGFwZTogJ3N0cmFpZ2h0Jywgcm90YXRpb246IDAgfSxcbiAgICBdLFxuICB9LFxuICB7XG4gICAgaWQ6IDUsXG4gICAgbmFtZTogJ01lbW9yeSBQYWxhY2UnLFxuICAgIHN1YnRpdGxlOiAnRnVsbCBjb3J0aWNhbCBhcmNoaXRlY3R1cmUgdW5kZXIgYWN0aXZlIHN5bmFwdGljIGRyaWZ0JyxcbiAgICBjb2xzOiA3LFxuICAgIHJvd3M6IDYsXG4gICAgc3RhcnRFbmVyZ3k6IDExMCxcbiAgICBkcmlmdFJhdGU6IDAuMDM2LFxuICAgIHNwYXJrSW50ZXJ2YWw6IDQuNCxcbiAgICBjZWxsczogW1xuICAgICAgeyBjb2w6IDAsIHJvdzogMCwga2luZDogJ2N1ZScsIG1hc2s6IERJUl9FIHwgRElSX1MgfSxcbiAgICAgIHsgY29sOiAwLCByb3c6IDMsIGtpbmQ6ICdjdWUnLCBtYXNrOiBESVJfRSB9LFxuICAgICAgeyBjb2w6IDAsIHJvdzogNSwga2luZDogJ2N1ZScsIG1hc2s6IERJUl9FIHwgRElSX04gfSxcbiAgICAgIHsgY29sOiA2LCByb3c6IDEsIGtpbmQ6ICdhbmNob3InLCBtYXNrOiBESVJfVyB9LFxuICAgICAgeyBjb2w6IDYsIHJvdzogMywga2luZDogJ2FuY2hvcicsIG1hc2s6IERJUl9XIH0sXG4gICAgICB7IGNvbDogNiwgcm93OiA1LCBraW5kOiAnYW5jaG9yJywgbWFzazogRElSX1cgfSxcbiAgICAgIHsgY29sOiAzLCByb3c6IDEsIGtpbmQ6ICdyZWxheScsIG1hc2s6IERJUl9OIHwgRElSX0UgfCBESVJfUyB8IERJUl9XIH0sXG4gICAgICB7IGNvbDogMywgcm93OiA0LCBraW5kOiAncmVsYXknLCBtYXNrOiBESVJfTiB8IERJUl9FIHwgRElSX1MgfCBESVJfVyB9LFxuICAgICAgeyBjb2w6IDIsIHJvdzogMiwga2luZDogJ2JhcnJpZXInIH0sXG4gICAgICB7IGNvbDogNCwgcm93OiAyLCBraW5kOiAnYmFycmllcicgfSxcbiAgICAgIHsgY29sOiAyLCByb3c6IDQsIGtpbmQ6ICdiYXJyaWVyJyB9LFxuICAgICAgeyBjb2w6IDUsIHJvdzogNCwga2luZDogJ2JhcnJpZXInIH0sXG4gICAgICB7IGNvbDogMSwgcm93OiAwLCBraW5kOiAnY29uZHVpdCcsIHNoYXBlOiAnc3RyYWlnaHQnLCByb3RhdGlvbjogMCB9LFxuICAgICAgeyBjb2w6IDIsIHJvdzogMCwga2luZDogJ2NvbmR1aXQnLCBzaGFwZTogJ2VsYm93Jywgcm90YXRpb246IDIgfSxcbiAgICAgIHsgY29sOiAxLCByb3c6IDMsIGtpbmQ6ICdjb25kdWl0Jywgc2hhcGU6ICdzdHJhaWdodCcsIHJvdGF0aW9uOiAxIH0sXG4gICAgICB7IGNvbDogMiwgcm93OiAzLCBraW5kOiAnY29uZHVpdCcsIHNoYXBlOiAnc3RyYWlnaHQnLCByb3RhdGlvbjogMCB9LFxuICAgICAgeyBjb2w6IDMsIHJvdzogMywga2luZDogJ2NvbmR1aXQnLCBzaGFwZTogJ2Nyb3NzJywgcm90YXRpb246IDAgfSxcbiAgICAgIHsgY29sOiA0LCByb3c6IDMsIGtpbmQ6ICdjb25kdWl0Jywgc2hhcGU6ICdzdHJhaWdodCcsIHJvdGF0aW9uOiAxIH0sXG4gICAgICB7IGNvbDogNSwgcm93OiAzLCBraW5kOiAnY29uZHVpdCcsIHNoYXBlOiAnc3RyYWlnaHQnLCByb3RhdGlvbjogMCB9LFxuICAgICAgeyBjb2w6IDEsIHJvdzogNSwga2luZDogJ2NvbmR1aXQnLCBzaGFwZTogJ3N0cmFpZ2h0Jywgcm90YXRpb246IDEgfSxcbiAgICAgIHsgY29sOiA0LCByb3c6IDEsIGtpbmQ6ICdjb25kdWl0Jywgc2hhcGU6ICdzdHJhaWdodCcsIHJvdGF0aW9uOiAwIH0sXG4gICAgICB7IGNvbDogNSwgcm93OiAxLCBraW5kOiAnY29uZHVpdCcsIHNoYXBlOiAnc3RyYWlnaHQnLCByb3RhdGlvbjogMSB9LFxuICAgICAgeyBjb2w6IDQsIHJvdzogNSwga2luZDogJ2NvbmR1aXQnLCBzaGFwZTogJ3N0cmFpZ2h0Jywgcm90YXRpb246IDAgfSxcbiAgICAgIHsgY29sOiA1LCByb3c6IDUsIGtpbmQ6ICdjb25kdWl0Jywgc2hhcGU6ICdzdHJhaWdodCcsIHJvdGF0aW9uOiAxIH0sXG4gICAgXSxcbiAgfSxcbl07XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IEVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gcGx1bWJpbmcgZm9yIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIEhhbmRsZXMgZmlyc3QtZ2VzdHVyZSBBdWRpb0NvbnRleHQgdW5sb2NrLCBpZnJhbWUtc2FmZSBgZmV0Y2goc3RyaW5nKWAgYXVkaW9cbiAqIGxvYWRpbmcsIGxvb3BpbmcgQkdNIHdpdGggY3Jvc3NmYWRlL3N0b3AsIHJhdGUtbGltaXRlZCBvbmUtc2hvdCBTRlgsIHZvbHVtZVxuICogYnVzZXMsIGFuZCBvcHRpb25hbCBtdXRlIHBlcnNpc3RlbmNlLiBDb250YWlucyBubyBwcmVzZXQgc291bmRzOyBleHBvc2VzXG4gKiBgY29udGV4dGAgYW5kIGBzZnhHYWluYC9gYmdtR2FpbmAgc28gZ2FtZXMgd2l0aCBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocyBjYW5cbiAqIGNvbm5lY3QgaW50byB0aGUgc2FtZSB1bmxvY2tlZCwgbXV0ZS1hd2FyZSBidXMuXG4gKi9cblxuaW1wb3J0IHtsb2FkU3RhdGUsIHNhdmVTdGF0ZX0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5cbi8qKiBPcHRpb25zIGZvciBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb09wdGlvbnMge1xuICAvKiogSW5pdGlhbCBCR00gYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuNS4gKi9cbiAgYmdtVm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBTRlggYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuOC4gKi9cbiAgc2Z4Vm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBtdXRlIHN0YXRlIChvdmVycmlkZGVuIGlmIGBtdXRlU3RvcmFnZUtleWAgaGFzIGEgc2F2ZWQgdmFsdWUpLiAqL1xuICBtdXRlZD86IGJvb2xlYW47XG4gIC8qKiBXaGVuIHNldCwgbG9hZHMgYW5kIHBlcnNpc3RzIHRoZSBtdXRlIGJvb2xlYW4gdW5kZXIgdGhpcyBzdG9yYWdlIGtleS4gKi9cbiAgbXV0ZVN0b3JhZ2VLZXk/OiBzdHJpbmc7XG4gIC8qKiBEZWZhdWx0IG1pbmltdW0gbXMgYmV0d2VlbiBpZGVudGljYWwgU0ZYIHBsYXlzLiBEZWZhdWx0IDQwLiAqL1xuICBkZWZhdWx0U2Z4TWluR2FwTXM/OiBudW1iZXI7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHN1cHBseWluZyBhIGZha2UgQXVkaW9Db250ZXh0LiAqL1xuICBjcmVhdGVDb250ZXh0PzogKCkgPT4gQXVkaW9Db250ZXh0O1xuICAvKiogVGVzdCBob29rIGZvciB0aGUgbW9ub3RvbmljIGNsb2NrIChtcykuIERlZmF1bHRzIHRvIGBwZXJmb3JtYW5jZS5ub3dgLiAqL1xuICBub3c/OiAoKSA9PiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5QmdtKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEJnbVBsYXlPcHRpb25zIHtcbiAgbG9vcD86IGJvb2xlYW47XG4gIC8qKiBQZXItdHJhY2sgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBPcHRpb25hbCBmYWRlLWluL291dCBkdXJhdGlvbiBpbiBtcy4gRGVmYXVsdCAwLiAqL1xuICBmYWRlTXM/OiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5U2Z4KCkuICovXG5leHBvcnQgaW50ZXJmYWNlIFNmeFBsYXlPcHRpb25zIHtcbiAgLyoqIFBlci1wbGF5IGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogQmFzZSBwbGF5YmFjayByYXRlLiBEZWZhdWx0IDEuICovXG4gIHJhdGU/OiBudW1iZXI7XG4gIC8qKiBSYW5kb20gXHUwMEIxIHBsYXliYWNrIHJhdGUgc3ByZWFkIChlLmcuIDAuMDggXHUyMTkyIFtyYXRlLTAuMDgsIHJhdGUrMC4wOF0pLiAqL1xuICBqaXR0ZXI/OiBudW1iZXI7XG4gIC8qKiBNaW5pbXVtIG1zIGJldHdlZW4gcGxheXMgb2YgdGhlIHNhbWUga2V5LiBEZWZhdWx0cyB0byBgZGVmYXVsdFNmeE1pbkdhcE1zYC4gKi9cbiAgbWluR2FwTXM/OiBudW1iZXI7XG59XG5cbi8qKiBIYW5kbGUgcmV0dXJuZWQgYnkgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9NYW5hZ2VyIHtcbiAgLyoqIFVubG9ja2VkIEF1ZGlvQ29udGV4dCAobnVsbCBiZWZvcmUgZmlyc3QgdW5sb2NrIG9yIHdoZW4gdW5zdXBwb3J0ZWQpLiAqL1xuICByZWFkb25seSBjb250ZXh0OiBBdWRpb0NvbnRleHQgfCBudWxsO1xuICAvKiogQkdNIGdhaW4gYnVzIGZvciBjdXN0b20gcm91dGluZy4gKi9cbiAgcmVhZG9ubHkgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogU0ZYIGdhaW4gYnVzIGZvciBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocy4gKi9cbiAgcmVhZG9ubHkgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogTGF6aWx5IGNyZWF0ZXMgYW5kIHJlc3VtZXMgdGhlIEF1ZGlvQ29udGV4dDsgc2FmZSB0byBjYWxsIHJlcGVhdGVkbHkuICovXG4gIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+O1xuICAvKiogUHJlbG9hZHMgbmFtZWQgYXVkaW8gVVJMcyBpbiBwYXJhbGxlbDsgbmV2ZXIgcmVqZWN0cyBvbiBtaXNzaW5nIGZpbGVzLiAqL1xuICBsb2FkKFxuICAgIHRyYWNrczogUmVjb3JkPHN0cmluZywgc3RyaW5nIHwgVVJMPixcbiAgKTogUHJvbWlzZTx7bG9hZGVkOiBzdHJpbmdbXTsgZmFpbGVkOiBzdHJpbmdbXX0+O1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBsb29waW5nIEJHTS4gKi9cbiAgcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogQmdtUGxheU9wdGlvbnMpOiB2b2lkO1xuICAvKiogU3RvcHMgYWN0aXZlIEJHTSAod2l0aCBvcHRpb25hbCBmYWRlLW91dCBpbiBtcykuICovXG4gIHN0b3BCZ20oZmFkZU1zPzogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgYSBvbmUtc2hvdCBTRlguICovXG4gIHBsYXlTZngoa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IFNmeFBsYXlPcHRpb25zKTogdm9pZDtcbiAgc2V0TXV0ZWQobXV0ZWQ6IGJvb2xlYW4pOiB2b2lkO1xuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW47XG4gIGlzTXV0ZWQoKTogYm9vbGVhbjtcbiAgc2V0QmdtVm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgc2V0U2Z4Vm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFN0b3BzIGF1ZGlvLCByZW1vdmVzIGdlc3R1cmUgbGlzdGVuZXJzLCBhbmQgY2xvc2VzIHRoZSBBdWRpb0NvbnRleHQuICovXG4gIGRpc3Bvc2UoKTogdm9pZDtcbn1cblxuZnVuY3Rpb24gY2xhbXAwMSh2OiBudW1iZXIpOiBudW1iZXIge1xuICByZXR1cm4gTnVtYmVyLmlzRmluaXRlKHYpID8gTWF0aC5taW4oMSwgTWF0aC5tYXgoMCwgdikpIDogMDtcbn1cblxuYXN5bmMgZnVuY3Rpb24gcmVhZFNhdmVkTXV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8Ym9vbGVhbiB8IG51bGw+IHtcbiAgY29uc3QgdmFsID0gYXdhaXQgbG9hZFN0YXRlPGJvb2xlYW4gfCBudWxsPihrZXksIG51bGwpO1xuICByZXR1cm4gdHlwZW9mIHZhbCA9PT0gJ2Jvb2xlYW4nID8gdmFsIDogbnVsbDtcbn1cblxuZnVuY3Rpb24gd3JpdGVTYXZlZE11dGUoa2V5OiBzdHJpbmcsIG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gIHZvaWQgc2F2ZVN0YXRlKGtleSwgbXV0ZWQpO1xufVxuXG4vKiogQ3JlYXRlcyBhbiBlbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIG1hbmFnZXIgd2l0aCBhdXRvbWF0aWMgZ2VzdHVyZSB1bmxvY2suICovXG5leHBvcnQgZnVuY3Rpb24gY3JlYXRlQXVkaW8ob3B0aW9uczogQXVkaW9PcHRpb25zID0ge30pOiBBdWRpb01hbmFnZXIge1xuICBsZXQgYmdtVm9sdW1lID0gY2xhbXAwMShvcHRpb25zLmJnbVZvbHVtZSA/PyAwLjUpO1xuICBsZXQgc2Z4Vm9sdW1lID0gY2xhbXAwMShvcHRpb25zLnNmeFZvbHVtZSA/PyAwLjgpO1xuICBsZXQgbXV0ZWQgPSBCb29sZWFuKG9wdGlvbnMubXV0ZWQgPz8gZmFsc2UpO1xuICBjb25zdCBtdXRlU3RvcmFnZUtleSA9IG9wdGlvbnMubXV0ZVN0b3JhZ2VLZXk7XG4gIGNvbnN0IGRlZmF1bHRTZnhNaW5HYXBNcyA9IE1hdGgubWF4KDAsIG9wdGlvbnMuZGVmYXVsdFNmeE1pbkdhcE1zID8/IDQwKTtcbiAgY29uc3Qgbm93ID0gb3B0aW9ucy5ub3cgPz8gKCgpID0+IHBlcmZvcm1hbmNlLm5vdygpKTtcblxuICBsZXQgY3R4OiBBdWRpb0NvbnRleHQgfCBudWxsID0gbnVsbDtcbiAgbGV0IG1hc3RlckdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGxldCBtdXRlRXhwbGljaXRseVNldCA9IGZhbHNlO1xuXG4gIGNvbnN0IHJhd0J5dGVzID0gbmV3IE1hcDxzdHJpbmcsIEFycmF5QnVmZmVyPigpO1xuICBjb25zdCBkZWNvZGVkID0gbmV3IE1hcDxzdHJpbmcsIEF1ZGlvQnVmZmVyPigpO1xuICBjb25zdCBwZW5kaW5nTG9hZHMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTx2b2lkPj4oKTtcbiAgY29uc3QgcmVnaXN0ZXJlZEtleXMgPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgY29uc3QgcGVuZGluZ0RlY29kZXMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+PigpO1xuICBjb25zdCBsYXN0U2Z4QXQgPSBuZXcgTWFwPHN0cmluZywgbnVtYmVyPigpO1xuXG4gIGxldCBjdXJyZW50QmdtOiB7XG4gICAga2V5OiBzdHJpbmc7XG4gICAgc291cmNlOiBBdWRpb0J1ZmZlclNvdXJjZU5vZGU7XG4gICAgZ2FpbjogR2Fpbk5vZGU7XG4gIH0gfCBudWxsID0gbnVsbDtcbiAgbGV0IHBlbmRpbmdCZ206IHtrZXk6IHN0cmluZzsgb3B0czogQmdtUGxheU9wdGlvbnN9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBsb2FkaW5nQmdtS2V5OiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdlbmVyYXRpb24gPSAwO1xuXG4gIGlmIChtdXRlU3RvcmFnZUtleSkge1xuICAgIHZvaWQgcmVhZFNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSkudGhlbigoc2F2ZWQpID0+IHtcbiAgICAgIGlmICghZGlzcG9zZWQgJiYgIW11dGVFeHBsaWNpdGx5U2V0ICYmIHNhdmVkICE9PSBudWxsKSB7XG4gICAgICAgIG11dGVkID0gc2F2ZWQ7XG4gICAgICAgIHN5bmNHYWlucygpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gc3luY0dhaW5zKCk6IHZvaWQge1xuICAgIGlmIChtYXN0ZXJHYWluKSBtYXN0ZXJHYWluLmdhaW4udmFsdWUgPSBtdXRlZCA/IDAgOiAxO1xuICAgIGlmIChiZ21HYWluKSBiZ21HYWluLmdhaW4udmFsdWUgPSBiZ21Wb2x1bWU7XG4gICAgaWYgKHNmeEdhaW4pIHNmeEdhaW4uZ2Fpbi52YWx1ZSA9IHNmeFZvbHVtZTtcbiAgfVxuXG4gIGZ1bmN0aW9uIGVuc3VyZUNvbnRleHQoKTogQXVkaW9Db250ZXh0IHwgbnVsbCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBpZiAoY3R4KSByZXR1cm4gY3R4O1xuICAgIGNvbnN0IGN0b3IgPVxuICAgICAgb3B0aW9ucy5jcmVhdGVDb250ZXh0ID8/XG4gICAgICAoKCkgPT4ge1xuICAgICAgICBjb25zdCBBdWRpb0N0eCA9XG4gICAgICAgICAgZ2xvYmFsVGhpcy5BdWRpb0NvbnRleHQgPz9cbiAgICAgICAgICAoZ2xvYmFsVGhpcyBhcyB7d2Via2l0QXVkaW9Db250ZXh0PzogdHlwZW9mIEF1ZGlvQ29udGV4dH0pXG4gICAgICAgICAgICAud2Via2l0QXVkaW9Db250ZXh0O1xuICAgICAgICBpZiAoIUF1ZGlvQ3R4KSB0aHJvdyBuZXcgRXJyb3IoJ0F1ZGlvQ29udGV4dCB1bmF2YWlsYWJsZScpO1xuICAgICAgICByZXR1cm4gbmV3IEF1ZGlvQ3R4KCk7XG4gICAgICB9KTtcbiAgICB0cnkge1xuICAgICAgY3R4ID0gY3RvcigpO1xuICAgICAgbWFzdGVyR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIHNmeEdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgc2Z4R2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgbWFzdGVyR2Fpbi5jb25uZWN0KGN0eC5kZXN0aW5hdGlvbik7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSBjYXRjaCB7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gZmV0Y2hCeXRlcyh1cmw6IHN0cmluZyB8IFVSTCk6IFByb21pc2U8QXJyYXlCdWZmZXIgfCBudWxsPiB7XG4gICAgdHJ5IHtcbiAgICAgIC8vIFBsYWluIHN0cmluZyBmZXRjaCgpIHdvcmtzIGluc2lkZSB0aGUgYmxvYjogcHJldmlldyBpZnJhbWUgYnJpZGdlLlxuICAgICAgY29uc3QgcmVzID0gYXdhaXQgZmV0Y2goU3RyaW5nKHVybCkpO1xuICAgICAgaWYgKCFyZXMub2spIHJldHVybiBudWxsO1xuICAgICAgcmV0dXJuIGF3YWl0IHJlcy5hcnJheUJ1ZmZlcigpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gcmVzb2x2ZUJ1ZmZlcihrZXlPclVybDogc3RyaW5nKTogUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGNvbnN0IGNhY2hlZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoY2FjaGVkKSByZXR1cm4gY2FjaGVkO1xuICAgIGNvbnN0IGluZmxpZ2h0ID0gcGVuZGluZ0RlY29kZXMuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoaW5mbGlnaHQpIHJldHVybiBpbmZsaWdodDtcblxuICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgdHJ5IHtcbiAgICAgICAgY29uc3QgcGVuZGluZ0xvYWQgPSBwZW5kaW5nTG9hZHMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKHBlbmRpbmdMb2FkKSB7XG4gICAgICAgICAgYXdhaXQgcGVuZGluZ0xvYWQ7XG4gICAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBhZnRlckxvYWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgICAgICAgaWYgKGFmdGVyTG9hZCkgcmV0dXJuIGFmdGVyTG9hZDtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuIG51bGw7XG4gICAgICAgIGxldCBieXRlcyA9IHJhd0J5dGVzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmICghYnl0ZXMpIHtcbiAgICAgICAgICBpZiAocmVnaXN0ZXJlZEtleXMuaGFzKGtleU9yVXJsKSkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgZmV0Y2hlZCA9IGF3YWl0IGZldGNoQnl0ZXMoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmICghZmV0Y2hlZCB8fCBkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgYnl0ZXMgPSBmZXRjaGVkO1xuICAgICAgICB9XG4gICAgICAgIC8vIFNsaWNlIHNvIGRlY29kZUF1ZGlvRGF0YSBkZXRhY2hpbmcgdGhlIGJ1ZmZlciBkb2VzIG5vdCBjb3JydXB0IGNhY2hlLlxuICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBhdWRpb0N0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICBkZWNvZGVkLnNldChrZXlPclVybCwgYnVmKTtcbiAgICAgICAgcmV0dXJuIGJ1ZjtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgIH0gZmluYWxseSB7XG4gICAgICAgIHBlbmRpbmdEZWNvZGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICB9XG4gICAgfSkoKTtcbiAgICBwZW5kaW5nRGVjb2Rlcy5zZXQoa2V5T3JVcmwsIHRhc2spO1xuICAgIHJldHVybiB0YXNrO1xuICB9XG5cbiAgZnVuY3Rpb24gc3RvcEJnbShmYWRlTXMgPSAwKTogdm9pZCB7XG4gICAgYmdtR2VuZXJhdGlvbisrO1xuICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgIGlmICghY3VycmVudEJnbSkgcmV0dXJuO1xuICAgIGNvbnN0IGFjdGl2ZSA9IGN1cnJlbnRCZ207XG4gICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgdHJ5IHtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGN0eCAmJiBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uY2FuY2VsU2NoZWR1bGVkVmFsdWVzPy4odCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LihhY3RpdmUuZ2Fpbi5nYWluLnZhbHVlLCB0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCh0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AoKTtcbiAgICAgIH1cbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIFNvdXJjZSBtYXkgYWxyZWFkeSBoYXZlIGVuZGVkLlxuICAgIH1cbiAgfVxuXG4gIGZ1bmN0aW9uIHN0YXJ0QmdtTm93KGtleTogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucywgZ2VuOiBudW1iZXIpOiB2b2lkIHtcbiAgICBsb2FkaW5nQmdtS2V5ID0ga2V5O1xuICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXkpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgaWYgKGdlbiA9PT0gYmdtR2VuZXJhdGlvbiAmJiBsb2FkaW5nQmdtS2V5ID09PSBrZXkpIHtcbiAgICAgICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgICB9XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgZ2VuICE9PSBiZ21HZW5lcmF0aW9uIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhYmdtR2Fpbikge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAoY3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgICBwZW5kaW5nQmdtID0ge2tleSwgb3B0c307XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgY29uc3QgdGFyZ2V0Vm9sID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICBzb3VyY2UubG9vcCA9IG9wdHMubG9vcCA/PyB0cnVlO1xuICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3QoYmdtR2Fpbik7XG4gICAgICBjb25zdCBmYWRlTXMgPSBNYXRoLm1heCgwLCBvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LigwLCB0KTtcbiAgICAgICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKHRhcmdldFZvbCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gdGFyZ2V0Vm9sO1xuICAgICAgfVxuICAgICAgc291cmNlLm9uZW5kZWQgPSAoKSA9PiB7XG4gICAgICAgIGlmIChjdXJyZW50QmdtPy5zb3VyY2UgPT09IHNvdXJjZSkge1xuICAgICAgICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgICAgICB9XG4gICAgICB9O1xuICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICBjdXJyZW50QmdtID0ge2tleSwgc291cmNlLCBnYWlufTtcbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMgPSB7fSk6IHZvaWQge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGlmIChjdXJyZW50QmdtPy5rZXkgPT09IGtleU9yVXJsIHx8IGxvYWRpbmdCZ21LZXkgPT09IGtleU9yVXJsKSByZXR1cm47XG4gICAgc3RvcEJnbShvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICBjb25zdCBnZW4gPSArK2JnbUdlbmVyYXRpb247XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHBlbmRpbmdCZ20gPSB7a2V5OiBrZXlPclVybCwgb3B0c307XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHN0YXJ0QmdtTm93KGtleU9yVXJsLCBvcHRzLCBnZW4pO1xuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gdW5sb2NrKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHgpIHJldHVybjtcbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICB0cnkge1xuICAgICAgICBhd2FpdCBhdWRpb0N0eC5yZXN1bWUoKTtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgfVxuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3J1bm5pbmcnKSB7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgaWYgKHBlbmRpbmdCZ20gJiYgIWRpc3Bvc2VkKSB7XG4gICAgICAgIGNvbnN0IHtrZXksIG9wdHN9ID0gcGVuZGluZ0JnbTtcbiAgICAgICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgICAgIHN0YXJ0QmdtTm93KGtleSwgb3B0cywgYmdtR2VuZXJhdGlvbik7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGlmICh3aW4/LmFkZEV2ZW50TGlzdGVuZXIpIHtcbiAgICBjb25zdCBvbkdlc3R1cmUgPSAoKSA9PiB7XG4gICAgICB2b2lkIHVubG9jaygpO1xuICAgIH07XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gIH1cblxuICByZXR1cm4ge1xuICAgIGdldCBjb250ZXh0KCkge1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9LFxuICAgIGdldCBiZ21HYWluKCkge1xuICAgICAgcmV0dXJuIGJnbUdhaW47XG4gICAgfSxcbiAgICBnZXQgc2Z4R2FpbigpIHtcbiAgICAgIHJldHVybiBzZnhHYWluO1xuICAgIH0sXG4gICAgdW5sb2NrLFxuICAgIGFzeW5jIGxvYWQodHJhY2tzKSB7XG4gICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiB7bG9hZGVkOiBbXSwgZmFpbGVkOiBPYmplY3Qua2V5cyh0cmFja3MpfTtcbiAgICAgIGNvbnN0IGxvYWRlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGNvbnN0IGZhaWxlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgICBPYmplY3QuZW50cmllcyh0cmFja3MpLm1hcCgoW2tleSwgdXJsXSkgPT4ge1xuICAgICAgICAgIHJlZ2lzdGVyZWRLZXlzLmFkZChrZXkpO1xuICAgICAgICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgICAgICAgY29uc3QgYnl0ZXMgPSBhd2FpdCBmZXRjaEJ5dGVzKHVybCk7XG4gICAgICAgICAgICBpZiAoIWJ5dGVzIHx8IGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGlmIChjdHgpIHtcbiAgICAgICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBjdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgICAgICAgICBpZiAoZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIGRlY29kZWQuc2V0KGtleSwgYnVmKTtcbiAgICAgICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfSBjYXRjaCB7XG4gICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHJhd0J5dGVzLnNldChrZXksIGJ5dGVzKTtcbiAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgfSkoKTtcbiAgICAgICAgICBjb25zdCB0cmFja2VkID0gdGFzay5maW5hbGx5KCgpID0+IHtcbiAgICAgICAgICAgIGlmIChwZW5kaW5nTG9hZHMuZ2V0KGtleSkgPT09IHRyYWNrZWQpIHtcbiAgICAgICAgICAgICAgcGVuZGluZ0xvYWRzLmRlbGV0ZShrZXkpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH0pO1xuICAgICAgICAgIHBlbmRpbmdMb2Fkcy5zZXQoa2V5LCB0cmFja2VkKTtcbiAgICAgICAgICByZXR1cm4gdHJhY2tlZDtcbiAgICAgICAgfSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHtsb2FkZWQsIGZhaWxlZH07XG4gICAgfSxcbiAgICBwbGF5QmdtLFxuICAgIHN0b3BCZ20sXG4gICAgcGxheVNmeChrZXlPclVybCwgb3B0cyA9IHt9KSB7XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQpIHJldHVybjtcbiAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcgfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgIGNvbnN0IG1pbkdhcCA9IG9wdHMubWluR2FwTXMgPz8gZGVmYXVsdFNmeE1pbkdhcE1zO1xuICAgICAgY29uc3QgdCA9IG5vdygpO1xuICAgICAgY29uc3QgcHJldiA9IGxhc3RTZnhBdC5nZXQoa2V5T3JVcmwpO1xuICAgICAgaWYgKG1pbkdhcCA+IDAgJiYgcHJldiAhPT0gdW5kZWZpbmVkICYmIHQgLSBwcmV2IDwgbWluR2FwKSByZXR1cm47XG4gICAgICBsYXN0U2Z4QXQuc2V0KGtleU9yVXJsLCB0KTtcblxuICAgICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleU9yVXJsKS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgICBjb25zdCBiYXNlUmF0ZSA9IG9wdHMucmF0ZSA/PyAxO1xuICAgICAgICBjb25zdCBqaXR0ZXIgPSBvcHRzLmppdHRlciA/PyAwO1xuICAgICAgICBpZiAoc291cmNlLnBsYXliYWNrUmF0ZSkge1xuICAgICAgICAgIHNvdXJjZS5wbGF5YmFja1JhdGUudmFsdWUgPVxuICAgICAgICAgICAgaml0dGVyID4gMFxuICAgICAgICAgICAgICA/IE1hdGgubWF4KDAuMjUsIGJhc2VSYXRlICsgKE1hdGgucmFuZG9tKCkgKiAyIC0gMSkgKiBqaXR0ZXIpXG4gICAgICAgICAgICAgIDogYmFzZVJhdGU7XG4gICAgICAgIH1cbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICAgIGdhaW4uY29ubmVjdChzZnhHYWluKTtcbiAgICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICB9KTtcbiAgICB9LFxuICAgIHNldE11dGVkKG5leHQpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gQm9vbGVhbihuZXh0KTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgIH0sXG4gICAgdG9nZ2xlTXV0ZSgpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gIW11dGVkO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgICByZXR1cm4gbXV0ZWQ7XG4gICAgfSxcbiAgICBpc011dGVkOiAoKSA9PiBtdXRlZCxcbiAgICBzZXRCZ21Wb2x1bWUodm9sdW1lKSB7XG4gICAgICBiZ21Wb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIHNldFNmeFZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIHNmeFZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgZGlzcG9zZSgpIHtcbiAgICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICAgIHN0b3BCZ20oKTtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBjb25zdCB0b0Nsb3NlID0gY3R4O1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIG1hc3RlckdhaW4gPSBudWxsO1xuICAgICAgYmdtR2FpbiA9IG51bGw7XG4gICAgICBzZnhHYWluID0gbnVsbDtcbiAgICAgIHZvaWQgdG9DbG9zZT8uY2xvc2U/LigpLmNhdGNoKCgpID0+IHt9KTtcbiAgICB9LFxuICB9O1xufVxuIiwgImltcG9ydCB7IGNyZWF0ZUF1ZGlvLCBBdWRpb01hbmFnZXIgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvJztcblxuY29uc3QgUEVOVEFUT05JQ19IWiA9IFsyNjEuNjMsIDI5My42NiwgMzI5LjYzLCAzOTIuMCwgNDQwLjAsIDUyMy4yNSwgNTg3LjMzLCA2NTkuMjUsIDc4My45OV07XG5cbmV4cG9ydCBjbGFzcyBTb3VuZEVuZ2luZSB7XG4gIHByaXZhdGUgYXVkaW86IEF1ZGlvTWFuYWdlcjtcbiAgcHJpdmF0ZSBiZ21Mb2FkZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBiZ21TdGFydGVkID0gZmFsc2U7XG4gIHByaXZhdGUgaGFybW9uaWNJbmRleCA9IDA7XG5cbiAgY29uc3RydWN0b3IoaW5pdGlhbE11dGVkID0gZmFsc2UpIHtcbiAgICB0aGlzLmF1ZGlvID0gY3JlYXRlQXVkaW8oe1xuICAgICAgYmdtVm9sdW1lOiAwLjQyLFxuICAgICAgc2Z4Vm9sdW1lOiAwLjY1LFxuICAgICAgbXV0ZWQ6IGluaXRpYWxNdXRlZCxcbiAgICAgIG11dGVTdG9yYWdlS2V5OiAnc3luYXBzZV93ZWF2ZXJfbXV0ZWQnLFxuICAgICAgZGVmYXVsdFNmeE1pbkdhcE1zOiA0NSxcbiAgICB9KTtcbiAgfVxuXG4gIGFzeW5jIGluaXRBbmRVbmxvY2soKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgdGhpcy5hdWRpby51bmxvY2soKTtcbiAgICBpZiAoIXRoaXMuYmdtTG9hZGVkKSB7XG4gICAgICB0aGlzLmJnbUxvYWRlZCA9IHRydWU7XG4gICAgICB0cnkge1xuICAgICAgICBhd2FpdCB0aGlzLmF1ZGlvLmxvYWQoeyBiZ206ICdhc3NldHMvYXVkaW8vYW1iaWVudF9iZ20ubXAzJyB9KTtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICAvLyBGYWxsYmFjayBzaWxlbnRseSBpZiBhdWRpbyBkZWNvZGUgZmFpbHMgaW4gaGVhZGxlc3MgZW52aXJvbm1lbnRzXG4gICAgICB9XG4gICAgfVxuICAgIGlmICghdGhpcy5iZ21TdGFydGVkKSB7XG4gICAgICB0aGlzLmJnbVN0YXJ0ZWQgPSB0cnVlO1xuICAgICAgdGhpcy5hdWRpby5wbGF5QmdtKCdiZ20nLCB7IGxvb3A6IHRydWUsIHZvbHVtZTogMC40MiwgZmFkZU1zOiA5MDAgfSk7XG4gICAgfVxuICB9XG5cbiAgaXNNdXRlZCgpOiBib29sZWFuIHtcbiAgICByZXR1cm4gdGhpcy5hdWRpby5pc011dGVkKCk7XG4gIH1cblxuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW4ge1xuICAgIHRoaXMuYXVkaW8udW5sb2NrKCk7XG4gICAgY29uc3QgbXV0ZWQgPSB0aGlzLmF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgICBpZiAoIW11dGVkKSB7XG4gICAgICB0aGlzLnBsYXlDbGljaygpO1xuICAgIH1cbiAgICByZXR1cm4gbXV0ZWQ7XG4gIH1cblxuICBwcml2YXRlIHBsYXlUb25lKFxuICAgIGZyZXE6IG51bWJlcixcbiAgICBkdXJhdGlvbjogbnVtYmVyLFxuICAgIHR5cGU6IE9zY2lsbGF0b3JUeXBlID0gJ3NpbmUnLFxuICAgIHZvbHVtZSA9IDAuMjIsXG4gICAgZnJlcUVuZD86IG51bWJlcixcbiAgICBkZWxheSA9IDAsXG4gICk6IHZvaWQge1xuICAgIGNvbnN0IGN0eCA9IHRoaXMuYXVkaW8uY29udGV4dDtcbiAgICBjb25zdCBvdXQgPSB0aGlzLmF1ZGlvLnNmeEdhaW47XG4gICAgaWYgKCFjdHggfHwgIW91dCB8fCB0aGlzLmF1ZGlvLmlzTXV0ZWQoKSkgcmV0dXJuO1xuXG4gICAgY29uc3Qgbm93ID0gY3R4LmN1cnJlbnRUaW1lICsgZGVsYXk7XG4gICAgY29uc3Qgb3NjID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICBvc2MudHlwZSA9IHR5cGU7XG4gICAgb3NjLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZShmcmVxLCBub3cpO1xuICAgIGlmIChmcmVxRW5kICE9PSB1bmRlZmluZWQpIHtcbiAgICAgIG9zYy5mcmVxdWVuY3kuZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZShNYXRoLm1heCgyMCwgZnJlcUVuZCksIG5vdyArIGR1cmF0aW9uKTtcbiAgICB9XG5cbiAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWUoMC4wMDAxLCBub3cpO1xuICAgIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSh2b2x1bWUsIG5vdyArIDAuMDE1KTtcbiAgICBnYWluLmdhaW4uZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgwLjAwMDEsIG5vdyArIGR1cmF0aW9uKTtcblxuICAgIG9zYy5jb25uZWN0KGdhaW4pO1xuICAgIGdhaW4uY29ubmVjdChvdXQpO1xuICAgIG9zYy5zdGFydChub3cpO1xuICAgIG9zYy5zdG9wKG5vdyArIGR1cmF0aW9uICsgMC4wMik7XG4gIH1cblxuICBwbGF5Q2xpY2soKTogdm9pZCB7XG4gICAgdGhpcy5wbGF5VG9uZSg1MjAsIDAuMDYsICd0cmlhbmdsZScsIDAuMTQsIDY4MCk7XG4gIH1cblxuICBwbGF5Um90YXRlKCk6IHZvaWQge1xuICAgIHRoaXMucGxheVRvbmUoNDIwLCAwLjA3NSwgJ3NpbmUnLCAwLjE2LCA1NjApO1xuICAgIHRoaXMucGxheVRvbmUoODQwLCAwLjA1LCAndHJpYW5nbGUnLCAwLjA2LCA5ODAsIDAuMDE1KTtcbiAgfVxuXG4gIHBsYXlXZWF2ZShpc0VjaG9SZXN0b3JlID0gZmFsc2UpOiB2b2lkIHtcbiAgICBpZiAoaXNFY2hvUmVzdG9yZSkge1xuICAgICAgdGhpcy5wbGF5VG9uZSgzOTIsIDAuMTYsICdzaW5lJywgMC4yLCA1ODcuMzMpO1xuICAgICAgdGhpcy5wbGF5VG9uZSg1ODcuMzMsIDAuMjIsICd0cmlhbmdsZScsIDAuMTQsIDc4My45OSwgMC4wNSk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMucGxheVRvbmUoMzI5LjYzLCAwLjEyLCAnc2luZScsIDAuMTgsIDQ5My44OCk7XG4gICAgICB0aGlzLnBsYXlUb25lKDY1OS4yNSwgMC4wOSwgJ3RyaWFuZ2xlJywgMC4wOCwgNzgzLjk5LCAwLjAzKTtcbiAgICB9XG4gIH1cblxuICBwbGF5UHJ1bmUoKTogdm9pZCB7XG4gICAgdGhpcy5wbGF5VG9uZSgzNjAsIDAuMSwgJ3RyaWFuZ2xlJywgMC4xNCwgMjEwKTtcbiAgfVxuXG4gIHBsYXlQdWxzZUZpcmUoKTogdm9pZCB7XG4gICAgdGhpcy5wbGF5VG9uZSgyOTMuNjYsIDAuMjIsICdzaW5lJywgMC4yMiwgNTg3LjMzKTtcbiAgICB0aGlzLnBsYXlUb25lKDQ0MC4wLCAwLjI4LCAndHJpYW5nbGUnLCAwLjE0LCA4ODAuMCwgMC4wNCk7XG4gIH1cblxuICBwbGF5U3BhcmtDb2xsZWN0KCk6IHZvaWQge1xuICAgIGNvbnN0IGYxID0gUEVOVEFUT05JQ19IWlt0aGlzLmhhcm1vbmljSW5kZXggJSBQRU5UQVRPTklDX0haLmxlbmd0aF07XG4gICAgY29uc3QgZjIgPSBQRU5UQVRPTklDX0haWyh0aGlzLmhhcm1vbmljSW5kZXggKyAyKSAlIFBFTlRBVE9OSUNfSFoubGVuZ3RoXTtcbiAgICB0aGlzLmhhcm1vbmljSW5kZXggPSAodGhpcy5oYXJtb25pY0luZGV4ICsgMSkgJSBQRU5UQVRPTklDX0haLmxlbmd0aDtcbiAgICB0aGlzLnBsYXlUb25lKGYxICogMS41LCAwLjE2LCAnc2luZScsIDAuMiwgZjIgKiAxLjUpO1xuICAgIHRoaXMucGxheVRvbmUoZjIgKiAyLCAwLjIsICd0cmlhbmdsZScsIDAuMSwgZjIgKiAyLjIsIDAuMDQpO1xuICB9XG5cbiAgcGxheUFuY2hvckhpdChzcGFjZWRCb251czogYm9vbGVhbik6IHZvaWQge1xuICAgIGlmIChzcGFjZWRCb251cykge1xuICAgICAgdGhpcy5wbGF5VG9uZSg1MjMuMjUsIDAuMjQsICdzaW5lJywgMC4yNCk7XG4gICAgICB0aGlzLnBsYXlUb25lKDY1OS4yNSwgMC4yOCwgJ3NpbmUnLCAwLjIsIHVuZGVmaW5lZCwgMC4wNik7XG4gICAgICB0aGlzLnBsYXlUb25lKDc4My45OSwgMC4zNCwgJ3RyaWFuZ2xlJywgMC4xOCwgdW5kZWZpbmVkLCAwLjEyKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5wbGF5VG9uZSg0NDAsIDAuMiwgJ3NpbmUnLCAwLjIpO1xuICAgICAgdGhpcy5wbGF5VG9uZSg1NTQuMzcsIDAuMjQsICd0cmlhbmdsZScsIDAuMTQsIHVuZGVmaW5lZCwgMC4wNSk7XG4gICAgfVxuICB9XG5cbiAgcGxheUFuY2hvckNvbnNvbGlkYXRlZCgpOiB2b2lkIHtcbiAgICBjb25zdCBub3RlcyA9IFs1MjMuMjUsIDY1OS4yNSwgNzgzLjk5LCAxMDQ2LjVdO1xuICAgIG5vdGVzLmZvckVhY2goKG4sIGkpID0+IHtcbiAgICAgIHRoaXMucGxheVRvbmUobiwgMC40MiwgaSAlIDIgPT09IDAgPyAnc2luZScgOiAndHJpYW5nbGUnLCAwLjIsIHVuZGVmaW5lZCwgaSAqIDAuMDc1KTtcbiAgICB9KTtcbiAgfVxuXG4gIHBsYXlEcmVhbUVjaG9CcmVhaygpOiB2b2lkIHtcbiAgICB0aGlzLnBsYXlUb25lKDM0OS4yMywgMC4zNSwgJ3NpbmUnLCAwLjE2LCAxNzQuNjEpO1xuICAgIHRoaXMucGxheVRvbmUoMjYxLjYzLCAwLjQsICd0cmlhbmdsZScsIDAuMSwgMTMwLjgxLCAwLjA1KTtcbiAgfVxuXG4gIHBsYXlMZXZlbENvbXBsZXRlKCk6IHZvaWQge1xuICAgIGNvbnN0IGNob3JkID0gWzM5Mi4wLCA0OTMuODgsIDU4Ny4zMywgNzgzLjk5LCA5ODcuNzddO1xuICAgIGNob3JkLmZvckVhY2goKG4sIGkpID0+IHtcbiAgICAgIHRoaXMucGxheVRvbmUobiwgMC41NSwgJ3NpbmUnLCAwLjE4LCB1bmRlZmluZWQsIGkgKiAwLjA4KTtcbiAgICB9KTtcbiAgfVxuXG4gIHBsYXlHYW1lT3ZlcigpOiB2b2lkIHtcbiAgICB0aGlzLnBsYXlUb25lKDI2MS42MywgMC40NSwgJ3NpbmUnLCAwLjIsIDE5Ni4wKTtcbiAgICB0aGlzLnBsYXlUb25lKDE5Ni4wLCAwLjY1LCAndHJpYW5nbGUnLCAwLjE4LCAxMzAuODEsIDAuMjIpO1xuICB9XG5cbiAgcGxheUVycm9yKCk6IHZvaWQge1xuICAgIHRoaXMucGxheVRvbmUoMTgwLCAwLjEyLCAnc2F3dG9vdGgnLCAwLjA5LCAxNDApO1xuICB9XG5cbiAgZGlzcG9zZSgpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLmRpc3Bvc2UoKTtcbiAgfVxufVxuIiwgImltcG9ydCB7XG4gIEFMTF9ESVJTLFxuICBDZWxsU3RhdGUsXG4gIENvbmR1aXRTaGFwZSxcbiAgRElSX0RFTFRBLFxuICBESVJfRSxcbiAgRElSX04sXG4gIERJUl9TLFxuICBESVJfVyxcbiAgRHJlYW1FY2hvLFxuICBGbG9hdGluZ1RleHQsXG4gIEdhbWVTY3JlZW4sXG4gIExldmVsRGVmLFxuICBQYXJ0aWNsZSxcbiAgUHVsc2VQYWNrZXQsXG4gIFNlbnNvcnlTcGFyayxcbiAgVG9vbE1vZGUsXG59IGZyb20gJy4vdHlwZXMnO1xuaW1wb3J0IHsgTEVWRUxTIH0gZnJvbSAnLi9sZXZlbHMnO1xuaW1wb3J0IHsgU291bmRFbmdpbmUgfSBmcm9tICcuL2F1ZGlvJztcblxuZXhwb3J0IGNvbnN0IFdFQVZFX0NPU1QgPSAxMDtcbmV4cG9ydCBjb25zdCBFQ0hPX1JFU1RPUkVfQ09TVCA9IDU7XG5leHBvcnQgY29uc3QgUFJVTkVfUkVGVU5EID0gNTtcbmV4cG9ydCBjb25zdCBQVUxTRV9DT1NUID0gNDtcblxuY29uc3QgQkFTRV9TSEFQRV9NQVNLOiBSZWNvcmQ8Q29uZHVpdFNoYXBlLCBudW1iZXI+ID0ge1xuICBzdHJhaWdodDogRElSX0UgfCBESVJfVyxcbiAgZWxib3c6IERJUl9OIHwgRElSX0UsXG4gIHRlZTogRElSX04gfCBESVJfRSB8IERJUl9XLFxuICBjcm9zczogRElSX04gfCBESVJfRSB8IERJUl9TIHwgRElSX1csXG59O1xuXG5leHBvcnQgZnVuY3Rpb24gcm90YXRlTWFzayhtYXNrOiBudW1iZXIsIHN0ZXBzOiBudW1iZXIpOiBudW1iZXIge1xuICBsZXQgbSA9IG1hc2s7XG4gIGNvbnN0IGNvdW50ID0gKChzdGVwcyAlIDQpICsgNCkgJSA0O1xuICBmb3IgKGxldCBpID0gMDsgaSA8IGNvdW50OyBpKyspIHtcbiAgICBsZXQgbmV4dCA9IDA7XG4gICAgaWYgKG0gJiBESVJfTikgbmV4dCB8PSBESVJfRTtcbiAgICBpZiAobSAmIERJUl9FKSBuZXh0IHw9IERJUl9TO1xuICAgIGlmIChtICYgRElSX1MpIG5leHQgfD0gRElSX1c7XG4gICAgaWYgKG0gJiBESVJfVykgbmV4dCB8PSBESVJfTjtcbiAgICBtID0gbmV4dDtcbiAgfVxuICByZXR1cm4gbTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGdldENlbGxNYXNrKGNlbGw6IENlbGxTdGF0ZSk6IG51bWJlciB7XG4gIGlmIChjZWxsLmtpbmQgPT09ICdlbXB0eScgfHwgY2VsbC5raW5kID09PSAnYmFycmllcicpIHJldHVybiAwO1xuICBpZiAoY2VsbC5raW5kID09PSAnY29uZHVpdCcgJiYgY2VsbC5zaGFwZSkge1xuICAgIHJldHVybiByb3RhdGVNYXNrKEJBU0VfU0hBUEVfTUFTS1tjZWxsLnNoYXBlXSwgY2VsbC5yb3RhdGlvbik7XG4gIH1cbiAgcmV0dXJuIGNlbGwuZml4ZWRNYXNrO1xufVxuXG5mdW5jdGlvbiBzaGFwZUFuZFJvdGF0aW9uRnJvbU1hc2sobWFzazogbnVtYmVyKTogeyBzaGFwZTogQ29uZHVpdFNoYXBlOyByb3RhdGlvbjogbnVtYmVyIH0ge1xuICBjb25zdCBkaXJzID0gQUxMX0RJUlMuZmlsdGVyKChkKSA9PiAobWFzayAmIGQpICE9PSAwKTtcbiAgaWYgKGRpcnMubGVuZ3RoID49IDQpIHJldHVybiB7IHNoYXBlOiAnY3Jvc3MnLCByb3RhdGlvbjogMCB9O1xuICBpZiAoZGlycy5sZW5ndGggPT09IDMpIHtcbiAgICBmb3IgKGxldCByID0gMDsgciA8IDQ7IHIrKykge1xuICAgICAgaWYgKHJvdGF0ZU1hc2soQkFTRV9TSEFQRV9NQVNLLnRlZSwgcikgPT09IG1hc2spIHtcbiAgICAgICAgcmV0dXJuIHsgc2hhcGU6ICd0ZWUnLCByb3RhdGlvbjogciB9O1xuICAgICAgfVxuICAgIH1cbiAgfVxuICBpZiAoZGlycy5sZW5ndGggPT09IDIpIHtcbiAgICBpZiAobWFzayA9PT0gKERJUl9FIHwgRElSX1cpKSByZXR1cm4geyBzaGFwZTogJ3N0cmFpZ2h0Jywgcm90YXRpb246IDAgfTtcbiAgICBpZiAobWFzayA9PT0gKERJUl9OIHwgRElSX1MpKSByZXR1cm4geyBzaGFwZTogJ3N0cmFpZ2h0Jywgcm90YXRpb246IDEgfTtcbiAgICBmb3IgKGxldCByID0gMDsgciA8IDQ7IHIrKykge1xuICAgICAgaWYgKHJvdGF0ZU1hc2soQkFTRV9TSEFQRV9NQVNLLmVsYm93LCByKSA9PT0gbWFzaykge1xuICAgICAgICByZXR1cm4geyBzaGFwZTogJ2VsYm93Jywgcm90YXRpb246IHIgfTtcbiAgICAgIH1cbiAgICB9XG4gIH1cbiAgaWYgKGRpcnMubGVuZ3RoID09PSAxKSB7XG4gICAgY29uc3QgZCA9IGRpcnNbMF07XG4gICAgaWYgKGQgPT09IERJUl9OIHx8IGQgPT09IERJUl9TKSByZXR1cm4geyBzaGFwZTogJ3N0cmFpZ2h0Jywgcm90YXRpb246IDEgfTtcbiAgICByZXR1cm4geyBzaGFwZTogJ3N0cmFpZ2h0Jywgcm90YXRpb246IDAgfTtcbiAgfVxuICByZXR1cm4geyBzaGFwZTogJ3N0cmFpZ2h0Jywgcm90YXRpb246IDAgfTtcbn1cblxuZXhwb3J0IGludGVyZmFjZSBTaW11bGF0aW9uQ2FsbGJhY2tzIHtcbiAgb25TdGF0ZUNoYW5nZTogKCkgPT4gdm9pZDtcbiAgb25MZXZlbENsZWFyOiAobGV2ZWxJbmRleDogbnVtYmVyKSA9PiB2b2lkO1xuICBvblZpY3Rvcnk6ICgpID0+IHZvaWQ7XG4gIG9uR2FtZU92ZXI6ICgpID0+IHZvaWQ7XG59XG5cbmV4cG9ydCBjbGFzcyBTeW5hcHNlU2ltdWxhdGlvbiB7XG4gIHB1YmxpYyBzY3JlZW46IEdhbWVTY3JlZW4gPSAndGl0bGUnO1xuICBwdWJsaWMgbGV2ZWxJbmRleCA9IDA7XG4gIHB1YmxpYyBsZXZlbDogTGV2ZWxEZWYgPSBMRVZFTFNbMF07XG4gIHB1YmxpYyBncmlkOiBDZWxsU3RhdGVbXVtdID0gW107XG4gIHB1YmxpYyBkcmVhbUVjaG9lczogRHJlYW1FY2hvW10gPSBbXTtcbiAgcHVibGljIHB1bHNlczogUHVsc2VQYWNrZXRbXSA9IFtdO1xuICBwdWJsaWMgc3BhcmtzOiBTZW5zb3J5U3BhcmtbXSA9IFtdO1xuICBwdWJsaWMgcGFydGljbGVzOiBQYXJ0aWNsZVtdID0gW107XG4gIHB1YmxpYyBmbG9hdGluZ1RleHRzOiBGbG9hdGluZ1RleHRbXSA9IFtdO1xuXG4gIHB1YmxpYyBlbmVyZ3kgPSA2NTtcbiAgcHVibGljIG1heEVuZXJneSA9IDE1MDtcbiAgcHVibGljIGludGVncml0eSA9IDEwMDtcbiAgcHVibGljIHNjb3JlID0gMDtcbiAgcHVibGljIGJlc3RTY29yZSA9IDA7XG4gIHB1YmxpYyBzaW1UaW1lID0gMDtcbiAgcHVibGljIHRvb2w6IFRvb2xNb2RlID0gJ2F1dG8nO1xuICBwdWJsaWMgaG92ZXJDZWxsOiB7IGNvbDogbnVtYmVyOyByb3c6IG51bWJlciB9IHwgbnVsbCA9IG51bGw7XG4gIHB1YmxpYyBwdWxzZUNvb2xkb3duID0gMDtcbiAgcHVibGljIHBhdXNlZCA9IGZhbHNlO1xuXG4gIHByaXZhdGUgbmV4dElkID0gMTtcbiAgcHJpdmF0ZSBzcGFya1NwYXduVGltZXIgPSAyLjU7XG4gIHByaXZhdGUgc291bmQ6IFNvdW5kRW5naW5lO1xuICBwcml2YXRlIGNhbGxiYWNrczogU2ltdWxhdGlvbkNhbGxiYWNrcztcblxuICBjb25zdHJ1Y3Rvcihzb3VuZDogU291bmRFbmdpbmUsIGNhbGxiYWNrczogU2ltdWxhdGlvbkNhbGxiYWNrcykge1xuICAgIHRoaXMuc291bmQgPSBzb3VuZDtcbiAgICB0aGlzLmNhbGxiYWNrcyA9IGNhbGxiYWNrcztcbiAgICB0aGlzLmxvYWRMZXZlbCgwLCBmYWxzZSk7XG4gIH1cblxuICBwdWJsaWMgbG9hZExldmVsKGluZGV4OiBudW1iZXIsIHNldFBsYXlpbmcgPSB0cnVlKTogdm9pZCB7XG4gICAgY29uc3QgY2xhbXBlZCA9IE1hdGgubWF4KDAsIE1hdGgubWluKExFVkVMUy5sZW5ndGggLSAxLCBpbmRleCkpO1xuICAgIHRoaXMubGV2ZWxJbmRleCA9IGNsYW1wZWQ7XG4gICAgdGhpcy5sZXZlbCA9IExFVkVMU1tjbGFtcGVkXTtcbiAgICB0aGlzLmVuZXJneSA9IHRoaXMubGV2ZWwuc3RhcnRFbmVyZ3k7XG4gICAgdGhpcy5pbnRlZ3JpdHkgPSAxMDA7XG4gICAgdGhpcy5kcmVhbUVjaG9lcyA9IFtdO1xuICAgIHRoaXMucHVsc2VzID0gW107XG4gICAgdGhpcy5zcGFya3MgPSBbXTtcbiAgICB0aGlzLnBhcnRpY2xlcyA9IFtdO1xuICAgIHRoaXMuZmxvYXRpbmdUZXh0cyA9IFtdO1xuICAgIHRoaXMucHVsc2VDb29sZG93biA9IDA7XG4gICAgdGhpcy5zcGFya1NwYXduVGltZXIgPSAyLjI7XG5cbiAgICB0aGlzLmdyaWQgPSBbXTtcbiAgICBmb3IgKGxldCByID0gMDsgciA8IHRoaXMubGV2ZWwucm93czsgcisrKSB7XG4gICAgICBjb25zdCByb3dBcnI6IENlbGxTdGF0ZVtdID0gW107XG4gICAgICBmb3IgKGxldCBjID0gMDsgYyA8IHRoaXMubGV2ZWwuY29sczsgYysrKSB7XG4gICAgICAgIHJvd0Fyci5wdXNoKHtcbiAgICAgICAgICBjb2w6IGMsXG4gICAgICAgICAgcm93OiByLFxuICAgICAgICAgIGtpbmQ6ICdlbXB0eScsXG4gICAgICAgICAgcm90YXRpb246IDAsXG4gICAgICAgICAgdmlzdWFsQW5nbGU6IDAsXG4gICAgICAgICAgZml4ZWRNYXNrOiAwLFxuICAgICAgICAgIHN0cmVuZ3RoOiAxLFxuICAgICAgICAgIG15ZWxpbmF0ZWQ6IGZhbHNlLFxuICAgICAgICAgIGxvY2tlZDogZmFsc2UsXG4gICAgICAgICAgbGFzdFB1bHNlVGltZTogLTk5LFxuICAgICAgICAgIGNvbnNvbGlkYXRpb246IDAsXG4gICAgICAgICAgY29uc29saWRhdGVkOiBmYWxzZSxcbiAgICAgICAgICByZWNhbGxDb29sZG93bjogMy41LCAvLyBSZWFkeSBmb3Igc3BhY2VkIHJlY2FsbCBvbiBmaXJzdCBjb25uZWN0aW9uXG4gICAgICAgICAgY3VlUHVsc2VGbGFzaDogMCxcbiAgICAgICAgICBwb3dlcmVkOiBmYWxzZSxcbiAgICAgICAgfSk7XG4gICAgICB9XG4gICAgICB0aGlzLmdyaWQucHVzaChyb3dBcnIpO1xuICAgIH1cblxuICAgIGZvciAoY29uc3QgZGVmIG9mIHRoaXMubGV2ZWwuY2VsbHMpIHtcbiAgICAgIGNvbnN0IGNlbGwgPSB0aGlzLmdldENlbGwoZGVmLmNvbCwgZGVmLnJvdyk7XG4gICAgICBpZiAoIWNlbGwpIGNvbnRpbnVlO1xuICAgICAgY2VsbC5raW5kID0gZGVmLmtpbmQ7XG4gICAgICBjZWxsLnNoYXBlID0gZGVmLnNoYXBlO1xuICAgICAgY2VsbC5yb3RhdGlvbiA9IGRlZi5yb3RhdGlvbiA/PyAwO1xuICAgICAgY2VsbC52aXN1YWxBbmdsZSA9IDA7XG4gICAgICBjZWxsLmZpeGVkTWFzayA9IGRlZi5tYXNrID8/IDA7XG4gICAgICBjZWxsLnN0cmVuZ3RoID0gMC44NTtcbiAgICAgIGNlbGwubG9ja2VkID0gZGVmLmtpbmQgIT09ICdjb25kdWl0JyAmJiBkZWYua2luZCAhPT0gJ2VtcHR5JztcbiAgICB9XG5cbiAgICB0aGlzLnJlY29tcHV0ZUNvbm5lY3Rpdml0eSgpO1xuICAgIHRoaXMuc3Bhd25TZW5zb3J5U3BhcmsoKTtcblxuICAgIGlmIChzZXRQbGF5aW5nKSB7XG4gICAgICB0aGlzLnNjcmVlbiA9ICdwbGF5aW5nJztcbiAgICB9XG4gICAgdGhpcy5jYWxsYmFja3Mub25TdGF0ZUNoYW5nZSgpO1xuICB9XG5cbiAgcHVibGljIHN0YXJ0R2FtZSgpOiB2b2lkIHtcbiAgICB0aGlzLnNjb3JlID0gMDtcbiAgICB0aGlzLmxvYWRMZXZlbCgwLCB0cnVlKTtcbiAgICB0aGlzLnNvdW5kLnBsYXlQdWxzZUZpcmUoKTtcbiAgfVxuXG4gIHB1YmxpYyByZXN0YXJ0TGV2ZWwoKTogdm9pZCB7XG4gICAgdGhpcy5sb2FkTGV2ZWwodGhpcy5sZXZlbEluZGV4LCB0cnVlKTtcbiAgICB0aGlzLnNvdW5kLnBsYXlDbGljaygpO1xuICB9XG5cbiAgcHVibGljIG5leHRMZXZlbCgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5sZXZlbEluZGV4ICsgMSA8IExFVkVMUy5sZW5ndGgpIHtcbiAgICAgIHRoaXMubG9hZExldmVsKHRoaXMubGV2ZWxJbmRleCArIDEsIHRydWUpO1xuICAgICAgdGhpcy5zb3VuZC5wbGF5UHVsc2VGaXJlKCk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuc3RhcnRHYW1lKCk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIGdldENlbGwoY29sOiBudW1iZXIsIHJvdzogbnVtYmVyKTogQ2VsbFN0YXRlIHwgbnVsbCB7XG4gICAgaWYgKHJvdyA8IDAgfHwgcm93ID49IHRoaXMubGV2ZWwucm93cyB8fCBjb2wgPCAwIHx8IGNvbCA+PSB0aGlzLmxldmVsLmNvbHMpIHtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgICByZXR1cm4gdGhpcy5ncmlkW3Jvd11bY29sXTtcbiAgfVxuXG4gIHB1YmxpYyBnZXRBbmNob3JDb3VudHMoKTogeyBjb25zb2xpZGF0ZWQ6IG51bWJlcjsgdG90YWw6IG51bWJlciB9IHtcbiAgICBsZXQgY29uc29saWRhdGVkID0gMDtcbiAgICBsZXQgdG90YWwgPSAwO1xuICAgIGZvciAobGV0IHIgPSAwOyByIDwgdGhpcy5sZXZlbC5yb3dzOyByKyspIHtcbiAgICAgIGZvciAobGV0IGMgPSAwOyBjIDwgdGhpcy5sZXZlbC5jb2xzOyBjKyspIHtcbiAgICAgICAgY29uc3QgY2VsbCA9IHRoaXMuZ3JpZFtyXVtjXTtcbiAgICAgICAgaWYgKGNlbGwua2luZCA9PT0gJ2FuY2hvcicpIHtcbiAgICAgICAgICB0b3RhbCsrO1xuICAgICAgICAgIGlmIChjZWxsLmNvbnNvbGlkYXRlZCkgY29uc29saWRhdGVkKys7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG4gICAgcmV0dXJuIHsgY29uc29saWRhdGVkLCB0b3RhbCB9O1xuICB9XG5cbiAgcHVibGljIHJlY29tcHV0ZUNvbm5lY3Rpdml0eSgpOiB2b2lkIHtcbiAgICBmb3IgKGxldCByID0gMDsgciA8IHRoaXMubGV2ZWwucm93czsgcisrKSB7XG4gICAgICBmb3IgKGxldCBjID0gMDsgYyA8IHRoaXMubGV2ZWwuY29sczsgYysrKSB7XG4gICAgICAgIHRoaXMuZ3JpZFtyXVtjXS5wb3dlcmVkID0gZmFsc2U7XG4gICAgICB9XG4gICAgfVxuXG4gICAgY29uc3QgcXVldWU6IENlbGxTdGF0ZVtdID0gW107XG4gICAgZm9yIChsZXQgciA9IDA7IHIgPCB0aGlzLmxldmVsLnJvd3M7IHIrKykge1xuICAgICAgZm9yIChsZXQgYyA9IDA7IGMgPCB0aGlzLmxldmVsLmNvbHM7IGMrKykge1xuICAgICAgICBjb25zdCBjZWxsID0gdGhpcy5ncmlkW3JdW2NdO1xuICAgICAgICBpZiAoY2VsbC5raW5kID09PSAnY3VlJykge1xuICAgICAgICAgIGNlbGwucG93ZXJlZCA9IHRydWU7XG4gICAgICAgICAgcXVldWUucHVzaChjZWxsKTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cblxuICAgIHdoaWxlIChxdWV1ZS5sZW5ndGggPiAwKSB7XG4gICAgICBjb25zdCBjdXIgPSBxdWV1ZS5zaGlmdCgpITtcbiAgICAgIGNvbnN0IGN1ck1hc2sgPSBnZXRDZWxsTWFzayhjdXIpO1xuICAgICAgZm9yIChjb25zdCBkaXIgb2YgQUxMX0RJUlMpIHtcbiAgICAgICAgaWYgKChjdXJNYXNrICYgZGlyKSA9PT0gMCkgY29udGludWU7XG4gICAgICAgIGNvbnN0IHsgZGMsIGRyLCBvcHAgfSA9IERJUl9ERUxUQVtkaXJdO1xuICAgICAgICBjb25zdCBuZXh0ID0gdGhpcy5nZXRDZWxsKGN1ci5jb2wgKyBkYywgY3VyLnJvdyArIGRyKTtcbiAgICAgICAgaWYgKCFuZXh0IHx8IG5leHQucG93ZXJlZCkgY29udGludWU7XG4gICAgICAgIGlmICgoZ2V0Q2VsbE1hc2sobmV4dCkgJiBvcHApICE9PSAwKSB7XG4gICAgICAgICAgbmV4dC5wb3dlcmVkID0gdHJ1ZTtcbiAgICAgICAgICBxdWV1ZS5wdXNoKG5leHQpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHRyeUNvbGxlY3RTcGFya0F0KGd4OiBudW1iZXIsIGd5OiBudW1iZXIpOiBib29sZWFuIHtcbiAgICBsZXQgYmVzdElkeCA9IC0xO1xuICAgIGxldCBiZXN0RGlzdCA9IDAuNzI7IC8vIEdlbmVyb3VzIHRhcCB0YXJnZXQgaW4gZ3JpZCB1bml0c1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgdGhpcy5zcGFya3MubGVuZ3RoOyBpKyspIHtcbiAgICAgIGNvbnN0IHMgPSB0aGlzLnNwYXJrc1tpXTtcbiAgICAgIGNvbnN0IGQgPSBNYXRoLmh5cG90KHMuZ3ggLSBneCwgcy5neSAtIGd5KTtcbiAgICAgIGlmIChkIDwgYmVzdERpc3QpIHtcbiAgICAgICAgYmVzdERpc3QgPSBkO1xuICAgICAgICBiZXN0SWR4ID0gaTtcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKGJlc3RJZHggPj0gMCkge1xuICAgICAgY29uc3Qgc3BhcmsgPSB0aGlzLnNwYXJrcy5zcGxpY2UoYmVzdElkeCwgMSlbMF07XG4gICAgICB0aGlzLmNvbGxlY3RTcGFyayhzcGFyayk7XG4gICAgICByZXR1cm4gdHJ1ZTtcbiAgICB9XG4gICAgcmV0dXJuIGZhbHNlO1xuICB9XG5cbiAgcHJpdmF0ZSBjb2xsZWN0U3Bhcmsoc3Bhcms6IFNlbnNvcnlTcGFyayk6IHZvaWQge1xuICAgIHRoaXMuZW5lcmd5ID0gTWF0aC5taW4odGhpcy5tYXhFbmVyZ3ksIHRoaXMuZW5lcmd5ICsgc3BhcmsuZW5lcmd5VmFsdWUpO1xuICAgIHRoaXMuc2NvcmUgKz0gNTA7XG4gICAgdGhpcy5iZXN0U2NvcmUgPSBNYXRoLm1heCh0aGlzLmJlc3RTY29yZSwgdGhpcy5zY29yZSk7XG4gICAgdGhpcy5zb3VuZC5wbGF5U3BhcmtDb2xsZWN0KCk7XG4gICAgdGhpcy5zcGF3bkJ1cnN0KHNwYXJrLmd4LCBzcGFyay5neSwgJyNmZmQxNjYnLCAxNCk7XG4gICAgdGhpcy5hZGRGbG9hdGluZ1RleHQoc3BhcmsuZ3gsIHNwYXJrLmd5LCBgKyR7c3BhcmsuZW5lcmd5VmFsdWV9IEVORVJHWWAsICcjZmZkMTY2Jyk7XG4gICAgdGhpcy5jYWxsYmFja3Mub25TdGF0ZUNoYW5nZSgpO1xuICB9XG5cbiAgcHVibGljIGludGVyYWN0Q2VsbChjb2w6IG51bWJlciwgcm93OiBudW1iZXIsIGlzUmlnaHRDbGljayA9IGZhbHNlKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcbiAgICBjb25zdCBjZWxsID0gdGhpcy5nZXRDZWxsKGNvbCwgcm93KTtcbiAgICBpZiAoIWNlbGwpIHJldHVybjtcblxuICAgIC8vIFJpZ2h0LWNsaWNrIG9yIFBydW5lIHRvb2wgcmVtb3ZlcyBub24tbXllbGluYXRlZCBjb25kdWl0c1xuICAgIGlmIChpc1JpZ2h0Q2xpY2sgfHwgdGhpcy50b29sID09PSAncHJ1bmUnKSB7XG4gICAgICBpZiAoY2VsbC5raW5kID09PSAnY29uZHVpdCcgJiYgIWNlbGwubXllbGluYXRlZCkge1xuICAgICAgICBjZWxsLmtpbmQgPSAnZW1wdHknO1xuICAgICAgICBjZWxsLnNoYXBlID0gdW5kZWZpbmVkO1xuICAgICAgICBjZWxsLnJvdGF0aW9uID0gMDtcbiAgICAgICAgY2VsbC5zdHJlbmd0aCA9IDE7XG4gICAgICAgIHRoaXMuZW5lcmd5ID0gTWF0aC5taW4odGhpcy5tYXhFbmVyZ3ksIHRoaXMuZW5lcmd5ICsgUFJVTkVfUkVGVU5EKTtcbiAgICAgICAgdGhpcy5yZWNvbXB1dGVDb25uZWN0aXZpdHkoKTtcbiAgICAgICAgdGhpcy5zb3VuZC5wbGF5UHJ1bmUoKTtcbiAgICAgICAgdGhpcy5zcGF3bkJ1cnN0KGNvbCArIDAuNSwgcm93ICsgMC41LCAnIzVjZTFmZicsIDgpO1xuICAgICAgICB0aGlzLmFkZEZsb2F0aW5nVGV4dChjb2wgKyAwLjUsIHJvdyArIDAuNSwgYCske1BSVU5FX1JFRlVORH0gRU5FUkdZYCwgJyM4YmU5ZmYnKTtcbiAgICAgICAgdGhpcy5jYWxsYmFja3Mub25TdGF0ZUNoYW5nZSgpO1xuICAgICAgfVxuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIC8vIENsaWNraW5nIGEgU2Vuc29yeSBDdWUgZmlyZXMgYSByZXRyaWV2YWwgcHVsc2UhXG4gICAgaWYgKGNlbGwua2luZCA9PT0gJ2N1ZScpIHtcbiAgICAgIHRoaXMuZmlyZVJldHJpZXZhbFB1bHNlKCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgLy8gQ2xpY2tpbmcgYW4gZXhpc3RpbmcgY29uZHVpdCByb3RhdGVzIGl0IGNsb2Nrd2lzZSAoZnJlZSwgdGFjdGlsZSEpXG4gICAgaWYgKGNlbGwua2luZCA9PT0gJ2NvbmR1aXQnKSB7XG4gICAgICBpZiAoY2VsbC5teWVsaW5hdGVkKSB7XG4gICAgICAgIHRoaXMuYWRkRmxvYXRpbmdUZXh0KGNvbCArIDAuNSwgcm93ICsgMC4zNSwgJ01ZRUxJTkFURUQnLCAnI2ZmZDE2NicpO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBjZWxsLnJvdGF0aW9uID0gKGNlbGwucm90YXRpb24gKyAxKSAlIDQ7XG4gICAgICBjZWxsLnZpc3VhbEFuZ2xlIC09IE1hdGguUEkgLyAyOyAvLyBTbW9vdGggc3ByaW5nLWJhY2sgYW5pbWF0aW9uXG4gICAgICBjZWxsLnN0cmVuZ3RoID0gTWF0aC5taW4oMSwgY2VsbC5zdHJlbmd0aCArIDAuMDYpO1xuICAgICAgdGhpcy5yZWNvbXB1dGVDb25uZWN0aXZpdHkoKTtcbiAgICAgIHRoaXMuc291bmQucGxheVJvdGF0ZSgpO1xuICAgICAgdGhpcy5zcGF3bkJ1cnN0KGNvbCArIDAuNSwgcm93ICsgMC41LCAnIzVjZTFmZicsIDUpO1xuICAgICAgdGhpcy5jYWxsYmFja3Mub25TdGF0ZUNoYW5nZSgpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIC8vIENsaWNraW5nIGFuIGVtcHR5IGNlbGwgd2VhdmVzIGEgbmV3IGNvbmR1aXQgKG9yIHJlc3RvcmVzIGEgRHJlYW0gRWNobyEpXG4gICAgaWYgKGNlbGwua2luZCA9PT0gJ2VtcHR5Jykge1xuICAgICAgY29uc3QgZWNob0lkeCA9IHRoaXMuZHJlYW1FY2hvZXMuZmluZEluZGV4KChlKSA9PiBlLmNvbCA9PT0gY29sICYmIGUucm93ID09PSByb3cpO1xuICAgICAgY29uc3QgY29zdCA9IGVjaG9JZHggPj0gMCA/IEVDSE9fUkVTVE9SRV9DT1NUIDogV0VBVkVfQ09TVDtcblxuICAgICAgaWYgKHRoaXMuZW5lcmd5IDwgY29zdCkge1xuICAgICAgICB0aGlzLnNvdW5kLnBsYXlFcnJvcigpO1xuICAgICAgICB0aGlzLmFkZEZsb2F0aW5nVGV4dChjb2wgKyAwLjUsIHJvdyArIDAuNSwgJ0xPVyBFTkVSR1knLCAnI2ZmNmI4MScpO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG5cbiAgICAgIHRoaXMuZW5lcmd5IC09IGNvc3Q7XG4gICAgICBjZWxsLmtpbmQgPSAnY29uZHVpdCc7XG4gICAgICBjZWxsLnN0cmVuZ3RoID0gZWNob0lkeCA+PSAwID8gMS4wIDogMC45O1xuICAgICAgY2VsbC52aXN1YWxBbmdsZSA9IDA7XG5cbiAgICAgIGlmIChlY2hvSWR4ID49IDApIHtcbiAgICAgICAgY29uc3QgZWNobyA9IHRoaXMuZHJlYW1FY2hvZXMuc3BsaWNlKGVjaG9JZHgsIDEpWzBdO1xuICAgICAgICBjZWxsLnNoYXBlID0gZWNoby5zaGFwZTtcbiAgICAgICAgY2VsbC5yb3RhdGlvbiA9IGVjaG8ucm90YXRpb247XG4gICAgICAgIHRoaXMuaW50ZWdyaXR5ID0gTWF0aC5taW4oMTAwLCB0aGlzLmludGVncml0eSArIDYpO1xuICAgICAgICB0aGlzLnNjb3JlICs9IDM1O1xuICAgICAgICB0aGlzLnNvdW5kLnBsYXlXZWF2ZSh0cnVlKTtcbiAgICAgICAgdGhpcy5zcGF3bkJ1cnN0KGNvbCArIDAuNSwgcm93ICsgMC41LCAnI2E3OGJmYScsIDEyKTtcbiAgICAgICAgdGhpcy5hZGRGbG9hdGluZ1RleHQoY29sICsgMC41LCByb3cgKyAwLjQsICdFQ0hPIFJFU1RPUkVEJywgJyNjNGI1ZmQnKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGlmICh0aGlzLnRvb2wgPT09ICdhdXRvJykge1xuICAgICAgICAgIGNvbnN0IGluZmVycmVkID0gdGhpcy5pbmZlclNtYXJ0Q29uZHVpdChjb2wsIHJvdyk7XG4gICAgICAgICAgY2VsbC5zaGFwZSA9IGluZmVycmVkLnNoYXBlO1xuICAgICAgICAgIGNlbGwucm90YXRpb24gPSBpbmZlcnJlZC5yb3RhdGlvbjtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICBjZWxsLnNoYXBlID0gdGhpcy50b29sO1xuICAgICAgICAgIGNlbGwucm90YXRpb24gPSAwO1xuICAgICAgICB9XG4gICAgICAgIHRoaXMuc291bmQucGxheVdlYXZlKGZhbHNlKTtcbiAgICAgICAgdGhpcy5zcGF3bkJ1cnN0KGNvbCArIDAuNSwgcm93ICsgMC41LCAnIzVjZTFmZicsIDEwKTtcbiAgICAgIH1cblxuICAgICAgdGhpcy5yZWNvbXB1dGVDb25uZWN0aXZpdHkoKTtcbiAgICAgIHRoaXMuY2FsbGJhY2tzLm9uU3RhdGVDaGFuZ2UoKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGluZmVyU21hcnRDb25kdWl0KGNvbDogbnVtYmVyLCByb3c6IG51bWJlcik6IHsgc2hhcGU6IENvbmR1aXRTaGFwZTsgcm90YXRpb246IG51bWJlciB9IHtcbiAgICBsZXQgZGVzaXJlZE1hc2sgPSAwO1xuICAgIGZvciAoY29uc3QgZGlyIG9mIEFMTF9ESVJTKSB7XG4gICAgICBjb25zdCB7IGRjLCBkciwgb3BwIH0gPSBESVJfREVMVEFbZGlyXTtcbiAgICAgIGNvbnN0IG5laWdoYm9yID0gdGhpcy5nZXRDZWxsKGNvbCArIGRjLCByb3cgKyBkcik7XG4gICAgICBpZiAoIW5laWdoYm9yKSBjb250aW51ZTtcbiAgICAgIGlmICgoZ2V0Q2VsbE1hc2sobmVpZ2hib3IpICYgb3BwKSAhPT0gMCkge1xuICAgICAgICBkZXNpcmVkTWFzayB8PSBkaXI7XG4gICAgICB9XG4gICAgfVxuICAgIGlmIChkZXNpcmVkTWFzayAhPT0gMCkge1xuICAgICAgcmV0dXJuIHNoYXBlQW5kUm90YXRpb25Gcm9tTWFzayhkZXNpcmVkTWFzayk7XG4gICAgfVxuICAgIHJldHVybiB7IHNoYXBlOiAnc3RyYWlnaHQnLCByb3RhdGlvbjogMCB9O1xuICB9XG5cbiAgcHVibGljIGZpcmVSZXRyaWV2YWxQdWxzZSgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuICAgIGlmICh0aGlzLnB1bHNlQ29vbGRvd24gPiAwKSByZXR1cm47XG5cbiAgICBjb25zdCBjb3N0ID0gdGhpcy5lbmVyZ3kgPj0gUFVMU0VfQ09TVCA/IFBVTFNFX0NPU1QgOiAwO1xuICAgIHRoaXMuZW5lcmd5ID0gTWF0aC5tYXgoMCwgdGhpcy5lbmVyZ3kgLSBjb3N0KTtcbiAgICB0aGlzLnB1bHNlQ29vbGRvd24gPSAwLjQ1O1xuXG4gICAgbGV0IGxhdW5jaGVkID0gMDtcbiAgICBmb3IgKGxldCByID0gMDsgciA8IHRoaXMubGV2ZWwucm93czsgcisrKSB7XG4gICAgICBmb3IgKGxldCBjID0gMDsgYyA8IHRoaXMubGV2ZWwuY29sczsgYysrKSB7XG4gICAgICAgIGNvbnN0IGNlbGwgPSB0aGlzLmdyaWRbcl1bY107XG4gICAgICAgIGlmIChjZWxsLmtpbmQgPT09ICdjdWUnKSB7XG4gICAgICAgICAgY2VsbC5jdWVQdWxzZUZsYXNoID0gMS4wO1xuICAgICAgICAgIGNvbnN0IHBhdGhzID0gdGhpcy50cmFjZVBhdGhzRnJvbUN1ZShjLCByKTtcbiAgICAgICAgICBmb3IgKGNvbnN0IHAgb2YgcGF0aHMpIHtcbiAgICAgICAgICAgIHRoaXMucHVsc2VzLnB1c2goe1xuICAgICAgICAgICAgICBpZDogdGhpcy5uZXh0SWQrKyxcbiAgICAgICAgICAgICAgcGF0aDogcC5ub2RlcyxcbiAgICAgICAgICAgICAgc2VnbWVudEluZGV4OiAwLFxuICAgICAgICAgICAgICBzZWdtZW50VDogMCxcbiAgICAgICAgICAgICAgc3BlZWQ6IDQuOCxcbiAgICAgICAgICAgICAgcG90ZW5jeTogMS4wLFxuICAgICAgICAgICAgICBodWU6IHAucmVhY2hlc0FuY2hvciA/ICdnb2xkJyA6ICdjeWFuJyxcbiAgICAgICAgICAgICAgdGFyZ2V0QW5jaG9yOiBwLnJlYWNoZXNBbmNob3IsXG4gICAgICAgICAgICB9KTtcbiAgICAgICAgICAgIGxhdW5jaGVkKys7XG4gICAgICAgICAgfVxuICAgICAgICAgIHRoaXMuc3Bhd25CdXJzdChjICsgMC41LCByICsgMC41LCAnI2ZmZDE2NicsIDEwKTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cblxuICAgIGlmIChsYXVuY2hlZCA+IDApIHtcbiAgICAgIHRoaXMuc291bmQucGxheVB1bHNlRmlyZSgpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnNvdW5kLnBsYXlFcnJvcigpO1xuICAgICAgdGhpcy5hZGRGbG9hdGluZ1RleHQodGhpcy5sZXZlbC5jb2xzICogMC41LCAwLjUsICdOTyBDT05ORUNURUQgUEFUSCcsICcjOTNiM2Q4Jyk7XG4gICAgfVxuICAgIHRoaXMuY2FsbGJhY2tzLm9uU3RhdGVDaGFuZ2UoKTtcbiAgfVxuXG4gIC8qKlxuICAgKiBUcmFjZXMgc2hvcnRlc3Qgc2ltcGxlIHBhdGhzIGZyb20gYSBTZW5zb3J5IEN1ZSB0byBhbGwgcmVhY2hhYmxlIHRlcm1pbmFsIG5vZGVzXG4gICAqIChDb3J0ZXggQW5jaG9ycyBhbmQgZGVhZC1lbmQgY29uZHVpdHMgc28gcGxheWVycyBjYW4gcmVpbmZvcmNlIHVuZmluaXNoZWQgYnJhbmNoZXMpLlxuICAgKi9cbiAgcHJpdmF0ZSB0cmFjZVBhdGhzRnJvbUN1ZShcbiAgICBzdGFydENvbDogbnVtYmVyLFxuICAgIHN0YXJ0Um93OiBudW1iZXIsXG4gICk6IEFycmF5PHsgbm9kZXM6IEFycmF5PHsgY29sOiBudW1iZXI7IHJvdzogbnVtYmVyIH0+OyByZWFjaGVzQW5jaG9yOiBib29sZWFuIH0+IHtcbiAgICBjb25zdCBzdGFydCA9IHRoaXMuZ2V0Q2VsbChzdGFydENvbCwgc3RhcnRSb3cpO1xuICAgIGlmICghc3RhcnQpIHJldHVybiBbXTtcblxuICAgIGNvbnN0IHJlc3VsdHM6IEFycmF5PHsgbm9kZXM6IEFycmF5PHsgY29sOiBudW1iZXI7IHJvdzogbnVtYmVyIH0+OyByZWFjaGVzQW5jaG9yOiBib29sZWFuIH0+ID0gW107XG4gICAgY29uc3QgdmlzaXRlZCA9IG5ldyBTZXQ8c3RyaW5nPihbYCR7c3RhcnRDb2x9LCR7c3RhcnRSb3d9YF0pO1xuICAgIGNvbnN0IHF1ZXVlOiBBcnJheTx7XG4gICAgICBjZWxsOiBDZWxsU3RhdGU7XG4gICAgICBwYXRoOiBBcnJheTx7IGNvbDogbnVtYmVyOyByb3c6IG51bWJlciB9PjtcbiAgICB9PiA9IFt7IGNlbGw6IHN0YXJ0LCBwYXRoOiBbeyBjb2w6IHN0YXJ0Q29sLCByb3c6IHN0YXJ0Um93IH1dIH1dO1xuXG4gICAgd2hpbGUgKHF1ZXVlLmxlbmd0aCA+IDApIHtcbiAgICAgIGNvbnN0IHsgY2VsbCwgcGF0aCB9ID0gcXVldWUuc2hpZnQoKSE7XG4gICAgICBjb25zdCBtYXNrID0gZ2V0Q2VsbE1hc2soY2VsbCk7XG4gICAgICBsZXQgZXh0ZW5kZWQgPSBmYWxzZTtcblxuICAgICAgZm9yIChjb25zdCBkaXIgb2YgQUxMX0RJUlMpIHtcbiAgICAgICAgaWYgKChtYXNrICYgZGlyKSA9PT0gMCkgY29udGludWU7XG4gICAgICAgIGNvbnN0IHsgZGMsIGRyLCBvcHAgfSA9IERJUl9ERUxUQVtkaXJdO1xuICAgICAgICBjb25zdCBuZXh0ID0gdGhpcy5nZXRDZWxsKGNlbGwuY29sICsgZGMsIGNlbGwucm93ICsgZHIpO1xuICAgICAgICBpZiAoIW5leHQpIGNvbnRpbnVlO1xuICAgICAgICBpZiAoKGdldENlbGxNYXNrKG5leHQpICYgb3BwKSA9PT0gMCkgY29udGludWU7XG5cbiAgICAgICAgY29uc3Qga2V5ID0gYCR7bmV4dC5jb2x9LCR7bmV4dC5yb3d9YDtcbiAgICAgICAgaWYgKG5leHQua2luZCA9PT0gJ2FuY2hvcicpIHtcbiAgICAgICAgICByZXN1bHRzLnB1c2goe1xuICAgICAgICAgICAgbm9kZXM6IFsuLi5wYXRoLCB7IGNvbDogbmV4dC5jb2wsIHJvdzogbmV4dC5yb3cgfV0sXG4gICAgICAgICAgICByZWFjaGVzQW5jaG9yOiB0cnVlLFxuICAgICAgICAgIH0pO1xuICAgICAgICAgIGV4dGVuZGVkID0gdHJ1ZTtcbiAgICAgICAgICBjb250aW51ZTtcbiAgICAgICAgfVxuICAgICAgICBpZiAodmlzaXRlZC5oYXMoa2V5KSkgY29udGludWU7XG4gICAgICAgIHZpc2l0ZWQuYWRkKGtleSk7XG4gICAgICAgIHF1ZXVlLnB1c2goe1xuICAgICAgICAgIGNlbGw6IG5leHQsXG4gICAgICAgICAgcGF0aDogWy4uLnBhdGgsIHsgY29sOiBuZXh0LmNvbCwgcm93OiBuZXh0LnJvdyB9XSxcbiAgICAgICAgfSk7XG4gICAgICAgIGV4dGVuZGVkID0gdHJ1ZTtcbiAgICAgIH1cblxuICAgICAgaWYgKCFleHRlbmRlZCAmJiBwYXRoLmxlbmd0aCA+IDEpIHtcbiAgICAgICAgcmVzdWx0cy5wdXNoKHsgbm9kZXM6IHBhdGgsIHJlYWNoZXNBbmNob3I6IGZhbHNlIH0pO1xuICAgICAgfVxuICAgIH1cblxuICAgIHJldHVybiByZXN1bHRzO1xuICB9XG5cbiAgcHJpdmF0ZSBteWVsaW5hdGVQYXRoKHBhdGg6IEFycmF5PHsgY29sOiBudW1iZXI7IHJvdzogbnVtYmVyIH0+KTogdm9pZCB7XG4gICAgZm9yIChjb25zdCBwdCBvZiBwYXRoKSB7XG4gICAgICBjb25zdCBjZWxsID0gdGhpcy5nZXRDZWxsKHB0LmNvbCwgcHQucm93KTtcbiAgICAgIGlmIChjZWxsICYmIGNlbGwua2luZCA9PT0gJ2NvbmR1aXQnKSB7XG4gICAgICAgIGNlbGwubXllbGluYXRlZCA9IHRydWU7XG4gICAgICAgIGNlbGwuc3RyZW5ndGggPSAxLjA7XG4gICAgICAgIHRoaXMuc3Bhd25CdXJzdChwdC5jb2wgKyAwLjUsIHB0LnJvdyArIDAuNSwgJyNmZmQxNjYnLCA2KTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHNwYXduU2Vuc29yeVNwYXJrKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnNwYXJrcy5sZW5ndGggPj0gMykgcmV0dXJuO1xuICAgIGNvbnN0IGVkZ2UgPSBNYXRoLmZsb29yKE1hdGgucmFuZG9tKCkgKiA0KTtcbiAgICBjb25zdCBjb2xzID0gdGhpcy5sZXZlbC5jb2xzO1xuICAgIGNvbnN0IHJvd3MgPSB0aGlzLmxldmVsLnJvd3M7XG4gICAgbGV0IGd4ID0gMC41O1xuICAgIGxldCBneSA9IDAuNTtcbiAgICBsZXQgdnggPSAwO1xuICAgIGxldCB2eSA9IDA7XG5cbiAgICBpZiAoZWRnZSA9PT0gMCkge1xuICAgICAgZ3ggPSAwLjQgKyBNYXRoLnJhbmRvbSgpICogKGNvbHMgLSAwLjgpO1xuICAgICAgZ3kgPSAwLjI7XG4gICAgICB2eCA9IChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDAuMjU7XG4gICAgICB2eSA9IDAuMTggKyBNYXRoLnJhbmRvbSgpICogMC4xNDtcbiAgICB9IGVsc2UgaWYgKGVkZ2UgPT09IDEpIHtcbiAgICAgIGd4ID0gY29scyAtIDAuMjtcbiAgICAgIGd5ID0gMC40ICsgTWF0aC5yYW5kb20oKSAqIChyb3dzIC0gMC44KTtcbiAgICAgIHZ4ID0gLSgwLjE4ICsgTWF0aC5yYW5kb20oKSAqIDAuMTQpO1xuICAgICAgdnkgPSAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiAwLjI1O1xuICAgIH0gZWxzZSBpZiAoZWRnZSA9PT0gMikge1xuICAgICAgZ3ggPSAwLjQgKyBNYXRoLnJhbmRvbSgpICogKGNvbHMgLSAwLjgpO1xuICAgICAgZ3kgPSByb3dzIC0gMC4yO1xuICAgICAgdnggPSAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiAwLjI1O1xuICAgICAgdnkgPSAtKDAuMTggKyBNYXRoLnJhbmRvbSgpICogMC4xNCk7XG4gICAgfSBlbHNlIHtcbiAgICAgIGd4ID0gMC4yO1xuICAgICAgZ3kgPSAwLjQgKyBNYXRoLnJhbmRvbSgpICogKHJvd3MgLSAwLjgpO1xuICAgICAgdnggPSAwLjE4ICsgTWF0aC5yYW5kb20oKSAqIDAuMTQ7XG4gICAgICB2eSA9IChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDAuMjU7XG4gICAgfVxuXG4gICAgdGhpcy5zcGFya3MucHVzaCh7XG4gICAgICBpZDogdGhpcy5uZXh0SWQrKyxcbiAgICAgIGd4LFxuICAgICAgZ3ksXG4gICAgICB2eCxcbiAgICAgIHZ5LFxuICAgICAgcGhhc2U6IE1hdGgucmFuZG9tKCkgKiBNYXRoLlBJICogMixcbiAgICAgIGVuZXJneVZhbHVlOiAyMCxcbiAgICAgIHR0bDogMTgsXG4gICAgICBtYXhUdGw6IDE4LFxuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIHNwYXduQnVyc3QoZ3g6IG51bWJlciwgZ3k6IG51bWJlciwgY29sb3I6IHN0cmluZywgY291bnQ6IG51bWJlcik6IHZvaWQge1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgY291bnQ7IGkrKykge1xuICAgICAgaWYgKHRoaXMucGFydGljbGVzLmxlbmd0aCA+IDIyMCkgYnJlYWs7XG4gICAgICBjb25zdCBhbmdsZSA9IChNYXRoLlBJICogMiAqIGkpIC8gY291bnQgKyAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiAwLjU7XG4gICAgICBjb25zdCBzcGVlZCA9IDAuNiArIE1hdGgucmFuZG9tKCkgKiAxLjk7XG4gICAgICB0aGlzLnBhcnRpY2xlcy5wdXNoKHtcbiAgICAgICAgeDogZ3gsXG4gICAgICAgIHk6IGd5LFxuICAgICAgICB2eDogTWF0aC5jb3MoYW5nbGUpICogc3BlZWQsXG4gICAgICAgIHZ5OiBNYXRoLnNpbihhbmdsZSkgKiBzcGVlZCxcbiAgICAgICAgcmFkaXVzOiAxLjggKyBNYXRoLnJhbmRvbSgpICogMi41LFxuICAgICAgICBjb2xvcixcbiAgICAgICAgYWxwaGE6IDEsXG4gICAgICAgIGxpZmU6IDAuNDUgKyBNYXRoLnJhbmRvbSgpICogMC4zNSxcbiAgICAgICAgbWF4TGlmZTogMC44LFxuICAgICAgfSk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIGFkZEZsb2F0aW5nVGV4dChneDogbnVtYmVyLCBneTogbnVtYmVyLCB0ZXh0OiBzdHJpbmcsIGNvbG9yOiBzdHJpbmcpOiB2b2lkIHtcbiAgICB0aGlzLmZsb2F0aW5nVGV4dHMucHVzaCh7XG4gICAgICB4OiBneCxcbiAgICAgIHk6IGd5LFxuICAgICAgdGV4dCxcbiAgICAgIGNvbG9yLFxuICAgICAgbGlmZTogMS4xNSxcbiAgICAgIG1heExpZmU6IDEuMTUsXG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgc3RlcChkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKHRoaXMucGF1c2VkKSByZXR1cm47XG4gICAgY29uc3QgY2xhbXBlZER0ID0gTWF0aC5taW4oZHQsIDAuMDUpO1xuICAgIHRoaXMuc2ltVGltZSArPSBjbGFtcGVkRHQ7XG5cbiAgICAvLyBTbW9vdGggdmlzdWFsIGFuaW1hdGlvbnMgZXZlbiBvbiBub24tcGxheWluZyBzY3JlZW5zXG4gICAgZm9yIChsZXQgciA9IDA7IHIgPCB0aGlzLmxldmVsLnJvd3M7IHIrKykge1xuICAgICAgZm9yIChsZXQgYyA9IDA7IGMgPCB0aGlzLmxldmVsLmNvbHM7IGMrKykge1xuICAgICAgICBjb25zdCBjZWxsID0gdGhpcy5ncmlkW3JdW2NdO1xuICAgICAgICBpZiAoTWF0aC5hYnMoY2VsbC52aXN1YWxBbmdsZSkgPiAwLjAwMikge1xuICAgICAgICAgIGNlbGwudmlzdWFsQW5nbGUgKj0gTWF0aC5wb3coMC4wMDA4LCBjbGFtcGVkRHQpO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIGNlbGwudmlzdWFsQW5nbGUgPSAwO1xuICAgICAgICB9XG4gICAgICAgIGlmIChjZWxsLmN1ZVB1bHNlRmxhc2ggPiAwKSB7XG4gICAgICAgICAgY2VsbC5jdWVQdWxzZUZsYXNoID0gTWF0aC5tYXgoMCwgY2VsbC5jdWVQdWxzZUZsYXNoIC0gY2xhbXBlZER0ICogMi4yKTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cblxuICAgIC8vIFVwZGF0ZSBwYXJ0aWNsZXMgJiBmbG9hdGluZyB0ZXh0XG4gICAgZm9yIChsZXQgaSA9IHRoaXMucGFydGljbGVzLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCBwID0gdGhpcy5wYXJ0aWNsZXNbaV07XG4gICAgICBwLnggKz0gcC52eCAqIGNsYW1wZWREdDtcbiAgICAgIHAueSArPSBwLnZ5ICogY2xhbXBlZER0O1xuICAgICAgcC52eCAqPSBNYXRoLnBvdygwLjI1LCBjbGFtcGVkRHQpO1xuICAgICAgcC52eSAqPSBNYXRoLnBvdygwLjI1LCBjbGFtcGVkRHQpO1xuICAgICAgcC5saWZlIC09IGNsYW1wZWREdDtcbiAgICAgIHAuYWxwaGEgPSBNYXRoLm1heCgwLCBwLmxpZmUgLyBwLm1heExpZmUpO1xuICAgICAgaWYgKHAubGlmZSA8PSAwKSB0aGlzLnBhcnRpY2xlcy5zcGxpY2UoaSwgMSk7XG4gICAgfVxuXG4gICAgZm9yIChsZXQgaSA9IHRoaXMuZmxvYXRpbmdUZXh0cy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3QgZnQgPSB0aGlzLmZsb2F0aW5nVGV4dHNbaV07XG4gICAgICBmdC55IC09IDAuNDIgKiBjbGFtcGVkRHQ7XG4gICAgICBmdC5saWZlIC09IGNsYW1wZWREdDtcbiAgICAgIGlmIChmdC5saWZlIDw9IDApIHRoaXMuZmxvYXRpbmdUZXh0cy5zcGxpY2UoaSwgMSk7XG4gICAgfVxuXG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcblxuICAgIGlmICh0aGlzLnB1bHNlQ29vbGRvd24gPiAwKSB7XG4gICAgICB0aGlzLnB1bHNlQ29vbGRvd24gPSBNYXRoLm1heCgwLCB0aGlzLnB1bHNlQ29vbGRvd24gLSBjbGFtcGVkRHQpO1xuICAgIH1cblxuICAgIC8vIFVwZGF0ZSBkcmlmdGluZyBzZW5zb3J5IHNwYXJrc1xuICAgIHRoaXMuc3BhcmtTcGF3blRpbWVyIC09IGNsYW1wZWREdDtcbiAgICBpZiAodGhpcy5zcGFya1NwYXduVGltZXIgPD0gMCkge1xuICAgICAgdGhpcy5zcGFya1NwYXduVGltZXIgPSB0aGlzLmxldmVsLnNwYXJrSW50ZXJ2YWw7XG4gICAgICB0aGlzLnNwYXduU2Vuc29yeVNwYXJrKCk7XG4gICAgfVxuXG4gICAgZm9yIChsZXQgaSA9IHRoaXMuc3BhcmtzLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCBzID0gdGhpcy5zcGFya3NbaV07XG4gICAgICBzLnBoYXNlICs9IGNsYW1wZWREdCAqIDIuNjtcbiAgICAgIHMuZ3ggKz0gKHMudnggKyBNYXRoLnNpbihzLnBoYXNlKSAqIDAuMDgpICogY2xhbXBlZER0O1xuICAgICAgcy5neSArPSAocy52eSArIE1hdGguY29zKHMucGhhc2UgKiAwLjgpICogMC4wOCkgKiBjbGFtcGVkRHQ7XG4gICAgICBzLnR0bCAtPSBjbGFtcGVkRHQ7XG4gICAgICAvLyBHZW50bGUgYm91bmNlIGluc2lkZSBncmlkIGJvdW5kc1xuICAgICAgaWYgKHMuZ3ggPCAwLjI1IHx8IHMuZ3ggPiB0aGlzLmxldmVsLmNvbHMgLSAwLjI1KSBzLnZ4ICo9IC0xO1xuICAgICAgaWYgKHMuZ3kgPCAwLjI1IHx8IHMuZ3kgPiB0aGlzLmxldmVsLnJvd3MgLSAwLjI1KSBzLnZ5ICo9IC0xO1xuICAgICAgcy5neCA9IE1hdGgubWF4KDAuMiwgTWF0aC5taW4odGhpcy5sZXZlbC5jb2xzIC0gMC4yLCBzLmd4KSk7XG4gICAgICBzLmd5ID0gTWF0aC5tYXgoMC4yLCBNYXRoLm1pbih0aGlzLmxldmVsLnJvd3MgLSAwLjIsIHMuZ3kpKTtcbiAgICAgIGlmIChzLnR0bCA8PSAwKSB7XG4gICAgICAgIHRoaXMuc3BhcmtzLnNwbGljZShpLCAxKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBVcGRhdGUgRHJlYW0gRWNob2VzXG4gICAgZm9yIChsZXQgaSA9IHRoaXMuZHJlYW1FY2hvZXMubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIHRoaXMuZHJlYW1FY2hvZXNbaV0udHRsIC09IGNsYW1wZWREdDtcbiAgICAgIGlmICh0aGlzLmRyZWFtRWNob2VzW2ldLnR0bCA8PSAwKSB7XG4gICAgICAgIHRoaXMuZHJlYW1FY2hvZXMuc3BsaWNlKGksIDEpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIFVwZGF0ZSBhY3RpdmUgcmV0cmlldmFsIHB1bHNlc1xuICAgIGxldCBzdGF0ZUNoYW5nZWQgPSBmYWxzZTtcbiAgICBmb3IgKGxldCBpID0gdGhpcy5wdWxzZXMubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IHB1bHNlID0gdGhpcy5wdWxzZXNbaV07XG4gICAgICBwdWxzZS5zZWdtZW50VCArPSBwdWxzZS5zcGVlZCAqIGNsYW1wZWREdDtcblxuICAgICAgLy8gQ29tcHV0ZSBjdXJyZW50IGdyaWQtc3BhY2UgcG9zaXRpb24gZm9yIHNwYXJrIGNvbGxlY3Rpb25cbiAgICAgIGNvbnN0IHNlZ0EgPSBwdWxzZS5wYXRoW3B1bHNlLnNlZ21lbnRJbmRleF07XG4gICAgICBjb25zdCBzZWdCID0gcHVsc2UucGF0aFtNYXRoLm1pbihwdWxzZS5zZWdtZW50SW5kZXggKyAxLCBwdWxzZS5wYXRoLmxlbmd0aCAtIDEpXTtcbiAgICAgIGNvbnN0IHB4ID0gc2VnQS5jb2wgKyAoc2VnQi5jb2wgLSBzZWdBLmNvbCkgKiBNYXRoLm1pbigxLCBwdWxzZS5zZWdtZW50VCkgKyAwLjU7XG4gICAgICBjb25zdCBweSA9IHNlZ0Eucm93ICsgKHNlZ0Iucm93IC0gc2VnQS5yb3cpICogTWF0aC5taW4oMSwgcHVsc2Uuc2VnbWVudFQpICsgMC41O1xuXG4gICAgICAvLyBDb2xsZWN0IGFueSBzZW5zb3J5IHNwYXJrIGludGVyc2VjdGVkIGJ5IHRoaXMgcHVsc2VcbiAgICAgIGZvciAobGV0IHNpID0gdGhpcy5zcGFya3MubGVuZ3RoIC0gMTsgc2kgPj0gMDsgc2ktLSkge1xuICAgICAgICBjb25zdCBzcCA9IHRoaXMuc3BhcmtzW3NpXTtcbiAgICAgICAgaWYgKE1hdGguaHlwb3Qoc3AuZ3ggLSBweCwgc3AuZ3kgLSBweSkgPCAwLjYpIHtcbiAgICAgICAgICB0aGlzLnNwYXJrcy5zcGxpY2Uoc2ksIDEpO1xuICAgICAgICAgIHRoaXMuY29sbGVjdFNwYXJrKHNwKTtcbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICBpZiAocHVsc2Uuc2VnbWVudFQgPj0gMS4wKSB7XG4gICAgICAgIHB1bHNlLnNlZ21lbnRUIC09IDEuMDtcbiAgICAgICAgcHVsc2Uuc2VnbWVudEluZGV4Kys7XG5cbiAgICAgICAgY29uc3QgYXJyaXZlZCA9IHB1bHNlLnBhdGhbTWF0aC5taW4ocHVsc2Uuc2VnbWVudEluZGV4LCBwdWxzZS5wYXRoLmxlbmd0aCAtIDEpXTtcbiAgICAgICAgY29uc3QgYXJyaXZlZENlbGwgPSB0aGlzLmdldENlbGwoYXJyaXZlZC5jb2wsIGFycml2ZWQucm93KTtcblxuICAgICAgICBpZiAoYXJyaXZlZENlbGwpIHtcbiAgICAgICAgICBhcnJpdmVkQ2VsbC5sYXN0UHVsc2VUaW1lID0gdGhpcy5zaW1UaW1lO1xuICAgICAgICAgIGlmIChhcnJpdmVkQ2VsbC5raW5kID09PSAnY29uZHVpdCcpIHtcbiAgICAgICAgICAgIGFycml2ZWRDZWxsLnN0cmVuZ3RoID0gTWF0aC5taW4oMS4wLCBhcnJpdmVkQ2VsbC5zdHJlbmd0aCArIDAuNTUgKiBwdWxzZS5wb3RlbmN5KTtcbiAgICAgICAgICB9IGVsc2UgaWYgKGFycml2ZWRDZWxsLmtpbmQgPT09ICdyZWxheScpIHtcbiAgICAgICAgICAgIHB1bHNlLnBvdGVuY3kgPSAxLjM1O1xuICAgICAgICAgICAgdGhpcy5zcGF3bkJ1cnN0KGFycml2ZWQuY29sICsgMC41LCBhcnJpdmVkLnJvdyArIDAuNSwgJyM1Y2UxZmYnLCA4KTtcbiAgICAgICAgICB9IGVsc2UgaWYgKGFycml2ZWRDZWxsLmtpbmQgPT09ICdhbmNob3InKSB7XG4gICAgICAgICAgICB0aGlzLmhhbmRsZUFuY2hvclB1bHNlSGl0KGFycml2ZWRDZWxsLCBwdWxzZSk7XG4gICAgICAgICAgICBzdGF0ZUNoYW5nZWQgPSB0cnVlO1xuICAgICAgICAgIH1cbiAgICAgICAgfVxuXG4gICAgICAgIGlmIChwdWxzZS5zZWdtZW50SW5kZXggPj0gcHVsc2UucGF0aC5sZW5ndGggLSAxKSB7XG4gICAgICAgICAgdGhpcy5wdWxzZXMuc3BsaWNlKGksIDEpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gU3luYXB0aWMgRHJpZnQgJiBBbmNob3IgQ29vbGRvd25zXG4gICAgbGV0IGJyb2tlbkFueSA9IGZhbHNlO1xuICAgIGxldCB1bmNvbnNvbGlkYXRlZEFuY2hvcnMgPSAwO1xuXG4gICAgZm9yIChsZXQgciA9IDA7IHIgPCB0aGlzLmxldmVsLnJvd3M7IHIrKykge1xuICAgICAgZm9yIChsZXQgYyA9IDA7IGMgPCB0aGlzLmxldmVsLmNvbHM7IGMrKykge1xuICAgICAgICBjb25zdCBjZWxsID0gdGhpcy5ncmlkW3JdW2NdO1xuICAgICAgICBpZiAoY2VsbC5raW5kID09PSAnYW5jaG9yJyAmJiAhY2VsbC5jb25zb2xpZGF0ZWQpIHtcbiAgICAgICAgICBjZWxsLnJlY2FsbENvb2xkb3duICs9IGNsYW1wZWREdDtcbiAgICAgICAgICB1bmNvbnNvbGlkYXRlZEFuY2hvcnMrKztcbiAgICAgICAgfSBlbHNlIGlmIChjZWxsLmtpbmQgPT09ICdjb25kdWl0JyAmJiAhY2VsbC5teWVsaW5hdGVkKSB7XG4gICAgICAgICAgY29uc3QgZHJpZnRNdWx0ID0gY2VsbC5wb3dlcmVkID8gMC44NSA6IDEuMTtcbiAgICAgICAgICBjZWxsLnN0cmVuZ3RoIC09IHRoaXMubGV2ZWwuZHJpZnRSYXRlICogZHJpZnRNdWx0ICogY2xhbXBlZER0O1xuICAgICAgICAgIGlmIChjZWxsLnN0cmVuZ3RoIDw9IDApIHtcbiAgICAgICAgICAgIC8vIFBhdGh3YXkgYnJlYWtzIGludG8gYSBsaW5nZXJpbmcgRHJlYW0gRWNobyFcbiAgICAgICAgICAgIGlmIChjZWxsLnNoYXBlKSB7XG4gICAgICAgICAgICAgIHRoaXMuZHJlYW1FY2hvZXMucHVzaCh7XG4gICAgICAgICAgICAgICAgaWQ6IHRoaXMubmV4dElkKyssXG4gICAgICAgICAgICAgICAgY29sOiBjZWxsLmNvbCxcbiAgICAgICAgICAgICAgICByb3c6IGNlbGwucm93LFxuICAgICAgICAgICAgICAgIHNoYXBlOiBjZWxsLnNoYXBlLFxuICAgICAgICAgICAgICAgIHJvdGF0aW9uOiBjZWxsLnJvdGF0aW9uLFxuICAgICAgICAgICAgICAgIHR0bDogMTQsXG4gICAgICAgICAgICAgICAgbWF4VHRsOiAxNCxcbiAgICAgICAgICAgICAgfSk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBjZWxsLmtpbmQgPSAnZW1wdHknO1xuICAgICAgICAgICAgY2VsbC5zaGFwZSA9IHVuZGVmaW5lZDtcbiAgICAgICAgICAgIGNlbGwucm90YXRpb24gPSAwO1xuICAgICAgICAgICAgY2VsbC5zdHJlbmd0aCA9IDE7XG4gICAgICAgICAgICB0aGlzLmludGVncml0eSA9IE1hdGgubWF4KDAsIHRoaXMuaW50ZWdyaXR5IC0gMTQpO1xuICAgICAgICAgICAgYnJva2VuQW55ID0gdHJ1ZTtcbiAgICAgICAgICAgIHRoaXMuc291bmQucGxheURyZWFtRWNob0JyZWFrKCk7XG4gICAgICAgICAgICB0aGlzLnNwYXduQnVyc3QoYyArIDAuNSwgciArIDAuNSwgJyM4MThjZjgnLCAxNCk7XG4gICAgICAgICAgICB0aGlzLmFkZEZsb2F0aW5nVGV4dChjICsgMC41LCByICsgMC41LCAnRFJFQU0gRUNITycsICcjYTViNGZjJyk7XG4gICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gU3VidGxlIGJhY2tncm91bmQgZHJpZnQgcHJlc3N1cmUgb24gTmV0d29yayBTdGFiaWxpdHlcbiAgICBpZiAodW5jb25zb2xpZGF0ZWRBbmNob3JzID4gMCkge1xuICAgICAgdGhpcy5pbnRlZ3JpdHkgPSBNYXRoLm1heCgwLCB0aGlzLmludGVncml0eSAtIGNsYW1wZWREdCAqIDAuNDIpO1xuICAgIH1cblxuICAgIGlmIChicm9rZW5BbnkpIHtcbiAgICAgIHRoaXMucmVjb21wdXRlQ29ubmVjdGl2aXR5KCk7XG4gICAgICBzdGF0ZUNoYW5nZWQgPSB0cnVlO1xuICAgIH1cblxuICAgIGlmICh0aGlzLmludGVncml0eSA8PSAwKSB7XG4gICAgICB0aGlzLmludGVncml0eSA9IDA7XG4gICAgICB0aGlzLnNjcmVlbiA9ICdnYW1lb3Zlcic7XG4gICAgICB0aGlzLnNvdW5kLnBsYXlHYW1lT3ZlcigpO1xuICAgICAgdGhpcy5jYWxsYmFja3Mub25HYW1lT3ZlcigpO1xuICAgICAgdGhpcy5jYWxsYmFja3Mub25TdGF0ZUNoYW5nZSgpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGlmIChzdGF0ZUNoYW5nZWQpIHtcbiAgICAgIHRoaXMuY2FsbGJhY2tzLm9uU3RhdGVDaGFuZ2UoKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGhhbmRsZUFuY2hvclB1bHNlSGl0KGFuY2hvcjogQ2VsbFN0YXRlLCBwdWxzZTogUHVsc2VQYWNrZXQpOiB2b2lkIHtcbiAgICBpZiAoYW5jaG9yLmNvbnNvbGlkYXRlZCkge1xuICAgICAgLy8gQWxyZWFkeSBsb2NrZWQsIGdpdmUgYSB0aW55IGVuZXJneSB0cmlja2xlXG4gICAgICB0aGlzLmVuZXJneSA9IE1hdGgubWluKHRoaXMubWF4RW5lcmd5LCB0aGlzLmVuZXJneSArIDMpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGNvbnN0IGluU3BhY2VkV2luZG93ID0gYW5jaG9yLnJlY2FsbENvb2xkb3duID49IDIuMiAmJiBhbmNob3IucmVjYWxsQ29vbGRvd24gPD0gMTAuMDtcbiAgICBjb25zdCBnYWluID0gKGluU3BhY2VkV2luZG93ID8gMC4zOCA6IDAuMjIpICogcHVsc2UucG90ZW5jeTtcbiAgICBhbmNob3IuY29uc29saWRhdGlvbiA9IE1hdGgubWluKDEuMCwgYW5jaG9yLmNvbnNvbGlkYXRpb24gKyBnYWluKTtcbiAgICBhbmNob3IucmVjYWxsQ29vbGRvd24gPSAwO1xuICAgIHRoaXMuaW50ZWdyaXR5ID0gTWF0aC5taW4oMTAwLCB0aGlzLmludGVncml0eSArIChpblNwYWNlZFdpbmRvdyA/IDEwIDogNSkpO1xuICAgIHRoaXMuZW5lcmd5ID0gTWF0aC5taW4odGhpcy5tYXhFbmVyZ3ksIHRoaXMuZW5lcmd5ICsgNik7XG5cbiAgICBjb25zdCBwdHMgPSBpblNwYWNlZFdpbmRvdyA/IDEyMCA6IDYwO1xuICAgIHRoaXMuc2NvcmUgKz0gcHRzO1xuICAgIHRoaXMuYmVzdFNjb3JlID0gTWF0aC5tYXgodGhpcy5iZXN0U2NvcmUsIHRoaXMuc2NvcmUpO1xuXG4gICAgdGhpcy5zcGF3bkJ1cnN0KGFuY2hvci5jb2wgKyAwLjUsIGFuY2hvci5yb3cgKyAwLjUsICcjZmZkMTY2JywgMTgpO1xuXG4gICAgaWYgKGFuY2hvci5jb25zb2xpZGF0aW9uID49IDEuMCkge1xuICAgICAgYW5jaG9yLmNvbnNvbGlkYXRlZCA9IHRydWU7XG4gICAgICB0aGlzLnNjb3JlICs9IDMwMDtcbiAgICAgIHRoaXMuYmVzdFNjb3JlID0gTWF0aC5tYXgodGhpcy5iZXN0U2NvcmUsIHRoaXMuc2NvcmUpO1xuICAgICAgdGhpcy5pbnRlZ3JpdHkgPSBNYXRoLm1pbigxMDAsIHRoaXMuaW50ZWdyaXR5ICsgMTgpO1xuICAgICAgdGhpcy5teWVsaW5hdGVQYXRoKHB1bHNlLnBhdGgpO1xuICAgICAgdGhpcy5zb3VuZC5wbGF5QW5jaG9yQ29uc29saWRhdGVkKCk7XG4gICAgICB0aGlzLnNwYXduQnVyc3QoYW5jaG9yLmNvbCArIDAuNSwgYW5jaG9yLnJvdyArIDAuNSwgJyNmZmYzYjAnLCAyOCk7XG4gICAgICB0aGlzLmFkZEZsb2F0aW5nVGV4dChhbmNob3IuY29sICsgMC41LCBhbmNob3Iucm93ICsgMC4zNSwgJ0NPTlNPTElEQVRFRCEnLCAnI2ZmZDE2NicpO1xuXG4gICAgICBjb25zdCB7IGNvbnNvbGlkYXRlZCwgdG90YWwgfSA9IHRoaXMuZ2V0QW5jaG9yQ291bnRzKCk7XG4gICAgICBpZiAoY29uc29saWRhdGVkID49IHRvdGFsICYmIHRvdGFsID4gMCkge1xuICAgICAgICB0aGlzLnNjb3JlICs9IE1hdGgucm91bmQodGhpcy5pbnRlZ3JpdHkgKiA1KTtcbiAgICAgICAgdGhpcy5iZXN0U2NvcmUgPSBNYXRoLm1heCh0aGlzLmJlc3RTY29yZSwgdGhpcy5zY29yZSk7XG4gICAgICAgIGlmICh0aGlzLmxldmVsSW5kZXggKyAxID49IExFVkVMUy5sZW5ndGgpIHtcbiAgICAgICAgICB0aGlzLnNjcmVlbiA9ICd2aWN0b3J5JztcbiAgICAgICAgICB0aGlzLnNvdW5kLnBsYXlMZXZlbENvbXBsZXRlKCk7XG4gICAgICAgICAgdGhpcy5jYWxsYmFja3Mub25WaWN0b3J5KCk7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgdGhpcy5zY3JlZW4gPSAnbGV2ZWxfY2xlYXInO1xuICAgICAgICAgIHRoaXMuc291bmQucGxheUxldmVsQ29tcGxldGUoKTtcbiAgICAgICAgICB0aGlzLmNhbGxiYWNrcy5vbkxldmVsQ2xlYXIodGhpcy5sZXZlbEluZGV4KTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnNvdW5kLnBsYXlBbmNob3JIaXQoaW5TcGFjZWRXaW5kb3cpO1xuICAgICAgY29uc3QgbGFiZWwgPSBpblNwYWNlZFdpbmRvd1xuICAgICAgICA/IGBTUEFDRUQgUkVDQUxMICske01hdGgucm91bmQoZ2FpbiAqIDEwMCl9JWBcbiAgICAgICAgOiBgKyR7TWF0aC5yb3VuZChnYWluICogMTAwKX0lIEVOR1JBTWA7XG4gICAgICB0aGlzLmFkZEZsb2F0aW5nVGV4dChcbiAgICAgICAgYW5jaG9yLmNvbCArIDAuNSxcbiAgICAgICAgYW5jaG9yLnJvdyArIDAuMzUsXG4gICAgICAgIGxhYmVsLFxuICAgICAgICBpblNwYWNlZFdpbmRvdyA/ICcjZmZkMTY2JyA6ICcjN2RkM2ZjJyxcbiAgICAgICk7XG4gICAgfVxuICB9XG59XG4iLCAiaW1wb3J0IHtcbiAgQUxMX0RJUlMsXG4gIENlbGxTdGF0ZSxcbiAgQ29uZHVpdFNoYXBlLFxuICBESVJfRSxcbiAgRElSX04sXG4gIERJUl9TLFxuICBESVJfVyxcbn0gZnJvbSAnLi90eXBlcyc7XG5pbXBvcnQgeyBnZXRDZWxsTWFzaywgcm90YXRlTWFzaywgU3luYXBzZVNpbXVsYXRpb24gfSBmcm9tICcuL3NpbXVsYXRpb24nO1xuXG5pbnRlcmZhY2UgU3RhciB7XG4gIHg6IG51bWJlcjtcbiAgeTogbnVtYmVyO1xuICByOiBudW1iZXI7XG4gIHR3aW5rbGVTcGVlZDogbnVtYmVyO1xuICBwaGFzZTogbnVtYmVyO1xuICB0aW50OiBzdHJpbmc7XG59XG5cbmludGVyZmFjZSBHbGlhTW90ZSB7XG4gIHg6IG51bWJlcjtcbiAgeTogbnVtYmVyO1xuICB2eDogbnVtYmVyO1xuICB2eTogbnVtYmVyO1xuICByOiBudW1iZXI7XG59XG5cbmV4cG9ydCBpbnRlcmZhY2UgR3JpZE1ldHJpY3Mge1xuICBvcmlnaW5YOiBudW1iZXI7XG4gIG9yaWdpblk6IG51bWJlcjtcbiAgY2VsbFNpemU6IG51bWJlcjtcbiAgYm9hcmRXOiBudW1iZXI7XG4gIGJvYXJkSDogbnVtYmVyO1xufVxuXG5jb25zdCBTSEFQRV9CQVNFX01BU0s6IFJlY29yZDxDb25kdWl0U2hhcGUsIG51bWJlcj4gPSB7XG4gIHN0cmFpZ2h0OiBESVJfRSB8IERJUl9XLFxuICBlbGJvdzogRElSX04gfCBESVJfRSxcbiAgdGVlOiBESVJfTiB8IERJUl9FIHwgRElSX1csXG4gIGNyb3NzOiBESVJfTiB8IERJUl9FIHwgRElSX1MgfCBESVJfVyxcbn07XG5cbmV4cG9ydCBjbGFzcyBOZXVyYWxSZW5kZXJlciB7XG4gIHByaXZhdGUgc3RhcnM6IFN0YXJbXSA9IFtdO1xuICBwcml2YXRlIGdsaWE6IEdsaWFNb3RlW10gPSBbXTtcbiAgcHJpdmF0ZSBtZXRyaWNzOiBHcmlkTWV0cmljcyA9IHsgb3JpZ2luWDogMCwgb3JpZ2luWTogMCwgY2VsbFNpemU6IDY0LCBib2FyZFc6IDMyMCwgYm9hcmRIOiAzMjAgfTtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICB0aGlzLmluaXRCYWNrZHJvcEVsZW1lbnRzKCk7XG4gIH1cblxuICBwcml2YXRlIGluaXRCYWNrZHJvcEVsZW1lbnRzKCk6IHZvaWQge1xuICAgIGNvbnN0IHRpbnRzID0gWycjZmZmZmZmJywgJyNiYWU2ZmQnLCAnI2ZkZTY4YScsICcjYzdkMmZlJywgJyM5M2M1ZmQnXTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDExMDsgaSsrKSB7XG4gICAgICB0aGlzLnN0YXJzLnB1c2goe1xuICAgICAgICB4OiBNYXRoLnJhbmRvbSgpLFxuICAgICAgICB5OiBNYXRoLnJhbmRvbSgpLFxuICAgICAgICByOiAwLjYgKyBNYXRoLnJhbmRvbSgpICogMS42LFxuICAgICAgICB0d2lua2xlU3BlZWQ6IDEuMCArIE1hdGgucmFuZG9tKCkgKiAyLjYsXG4gICAgICAgIHBoYXNlOiBNYXRoLnJhbmRvbSgpICogTWF0aC5QSSAqIDIsXG4gICAgICAgIHRpbnQ6IHRpbnRzW2kgJSB0aW50cy5sZW5ndGhdLFxuICAgICAgfSk7XG4gICAgfVxuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgMjQ7IGkrKykge1xuICAgICAgdGhpcy5nbGlhLnB1c2goe1xuICAgICAgICB4OiBNYXRoLnJhbmRvbSgpLFxuICAgICAgICB5OiBNYXRoLnJhbmRvbSgpLFxuICAgICAgICB2eDogKE1hdGgucmFuZG9tKCkgLSAwLjUpICogMC4wMTIsXG4gICAgICAgIHZ5OiAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiAwLjAxMixcbiAgICAgICAgcjogMS41ICsgTWF0aC5yYW5kb20oKSAqIDIuNSxcbiAgICAgIH0pO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBjb21wdXRlTGF5b3V0KFxuICAgIHZpZXdXOiBudW1iZXIsXG4gICAgdmlld0g6IG51bWJlcixcbiAgICBjb2xzOiBudW1iZXIsXG4gICAgcm93czogbnVtYmVyLFxuICApOiBHcmlkTWV0cmljcyB7XG4gICAgY29uc3QgaXNDb21wYWN0ID0gdmlld1cgPD0gNzYwIHx8IHZpZXdIIDw9IDQ0MDtcbiAgICBjb25zdCB0b3BTYWZlID0gaXNDb21wYWN0ID8gNjIgOiA4NDtcbiAgICBjb25zdCBib3R0b21TYWZlID0gaXNDb21wYWN0ID8gNjYgOiA4NjtcbiAgICBjb25zdCBzaWRlU2FmZSA9IGlzQ29tcGFjdCA/IDE2IDogMzI7XG5cbiAgICBjb25zdCBhdmFpbFcgPSBNYXRoLm1heCgxODAsIHZpZXdXIC0gc2lkZVNhZmUgKiAyKTtcbiAgICBjb25zdCBhdmFpbEggPSBNYXRoLm1heCgxNjAsIHZpZXdIIC0gdG9wU2FmZSAtIGJvdHRvbVNhZmUpO1xuXG4gICAgY29uc3QgY2VsbFNpemUgPSBNYXRoLmZsb29yKE1hdGgubWluKGF2YWlsVyAvIGNvbHMsIGF2YWlsSCAvIHJvd3MsIDEwOCkpO1xuICAgIGNvbnN0IGJvYXJkVyA9IGNlbGxTaXplICogY29scztcbiAgICBjb25zdCBib2FyZEggPSBjZWxsU2l6ZSAqIHJvd3M7XG4gICAgY29uc3Qgb3JpZ2luWCA9IE1hdGguZmxvb3IoKHZpZXdXIC0gYm9hcmRXKSAvIDIpO1xuICAgIGNvbnN0IG9yaWdpblkgPSBNYXRoLmZsb29yKHRvcFNhZmUgKyAoYXZhaWxIIC0gYm9hcmRIKSAvIDIpO1xuXG4gICAgdGhpcy5tZXRyaWNzID0geyBvcmlnaW5YLCBvcmlnaW5ZLCBjZWxsU2l6ZSwgYm9hcmRXLCBib2FyZEggfTtcbiAgICByZXR1cm4gdGhpcy5tZXRyaWNzO1xuICB9XG5cbiAgcHVibGljIGdldE1ldHJpY3MoKTogR3JpZE1ldHJpY3Mge1xuICAgIHJldHVybiB0aGlzLm1ldHJpY3M7XG4gIH1cblxuICBwdWJsaWMgc2NyZWVuVG9HcmlkKHN4OiBudW1iZXIsIHN5OiBudW1iZXIpOiB7IGd4OiBudW1iZXI7IGd5OiBudW1iZXI7IGNvbDogbnVtYmVyOyByb3c6IG51bWJlciB9IHtcbiAgICBjb25zdCBneCA9IChzeCAtIHRoaXMubWV0cmljcy5vcmlnaW5YKSAvIHRoaXMubWV0cmljcy5jZWxsU2l6ZTtcbiAgICBjb25zdCBneSA9IChzeSAtIHRoaXMubWV0cmljcy5vcmlnaW5ZKSAvIHRoaXMubWV0cmljcy5jZWxsU2l6ZTtcbiAgICByZXR1cm4ge1xuICAgICAgZ3gsXG4gICAgICBneSxcbiAgICAgIGNvbDogTWF0aC5mbG9vcihneCksXG4gICAgICByb3c6IE1hdGguZmxvb3IoZ3kpLFxuICAgIH07XG4gIH1cblxuICBwdWJsaWMgcmVuZGVyKFxuICAgIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELFxuICAgIHZpZXdXOiBudW1iZXIsXG4gICAgdmlld0g6IG51bWJlcixcbiAgICBzaW06IFN5bmFwc2VTaW11bGF0aW9uLFxuICApOiB2b2lkIHtcbiAgICBjb25zdCB0ID0gc2ltLnNpbVRpbWU7XG4gICAgY29uc3QgbSA9IHRoaXMuY29tcHV0ZUxheW91dCh2aWV3Vywgdmlld0gsIHNpbS5sZXZlbC5jb2xzLCBzaW0ubGV2ZWwucm93cyk7XG5cbiAgICB0aGlzLmRyYXdDb3NtaWNCYWNrZHJvcChjdHgsIHZpZXdXLCB2aWV3SCwgdCk7XG4gICAgdGhpcy5kcmF3Qm9hcmRGcmFtZShjdHgsIG0sIHNpbSwgdCk7XG4gICAgdGhpcy5kcmF3RHJlYW1FY2hvZXMoY3R4LCBtLCBzaW0sIHQpO1xuICAgIHRoaXMuZHJhd0dyaWRDZWxscyhjdHgsIG0sIHNpbSwgdCk7XG4gICAgdGhpcy5kcmF3UHVsc2VzKGN0eCwgbSwgc2ltKTtcbiAgICB0aGlzLmRyYXdTZW5zb3J5U3BhcmtzKGN0eCwgbSwgc2ltLCB0KTtcbiAgICB0aGlzLmRyYXdQYXJ0aWNsZXMoY3R4LCBtLCBzaW0pO1xuICAgIHRoaXMuZHJhd0Zsb2F0aW5nVGV4dHMoY3R4LCBtLCBzaW0pO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3Q29zbWljQmFja2Ryb3AoXG4gICAgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsXG4gICAgdzogbnVtYmVyLFxuICAgIGg6IG51bWJlcixcbiAgICB0OiBudW1iZXIsXG4gICk6IHZvaWQge1xuICAgIC8vIERlZXAgY29zbWljIGluZGlnby9ibGFjayByYWRpYWwgbmVidWxhXG4gICAgY29uc3QgYmcgPSBjdHguY3JlYXRlUmFkaWFsR3JhZGllbnQodyAqIDAuNSwgaCAqIDAuNDUsIDIwLCB3ICogMC41LCBoICogMC41LCBNYXRoLm1heCh3LCBoKSAqIDAuNzgpO1xuICAgIGJnLmFkZENvbG9yU3RvcCgwLCAnIzBkMTkzZCcpO1xuICAgIGJnLmFkZENvbG9yU3RvcCgwLjQ1LCAnIzA3MGUyNicpO1xuICAgIGJnLmFkZENvbG9yU3RvcCgxLCAnIzAzMDYxMicpO1xuICAgIGN0eC5maWxsU3R5bGUgPSBiZztcbiAgICBjdHguZmlsbFJlY3QoMCwgMCwgdywgaCk7XG5cbiAgICAvLyBTdWJ0bGUgY29zbWljIG5lYnVsYSBibG9vbXNcbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC5nbG9iYWxDb21wb3NpdGVPcGVyYXRpb24gPSAnbGlnaHRlcic7XG4gICAgY29uc3QgZzEgPSBjdHguY3JlYXRlUmFkaWFsR3JhZGllbnQodyAqIDAuMjIsIGggKiAwLjMsIDAsIHcgKiAwLjIyLCBoICogMC4zLCBNYXRoLm1heCh3LCBoKSAqIDAuMzgpO1xuICAgIGcxLmFkZENvbG9yU3RvcCgwLCAncmdiYSg1NiwgMTg5LCAyNDgsIDAuMDgpJyk7XG4gICAgZzEuYWRkQ29sb3JTdG9wKDEsICdyZ2JhKDU2LCAxODksIDI0OCwgMCknKTtcbiAgICBjdHguZmlsbFN0eWxlID0gZzE7XG4gICAgY3R4LmZpbGxSZWN0KDAsIDAsIHcsIGgpO1xuXG4gICAgY29uc3QgZzIgPSBjdHguY3JlYXRlUmFkaWFsR3JhZGllbnQodyAqIDAuNzgsIGggKiAwLjcyLCAwLCB3ICogMC43OCwgaCAqIDAuNzIsIE1hdGgubWF4KHcsIGgpICogMC4zNik7XG4gICAgZzIuYWRkQ29sb3JTdG9wKDAsICdyZ2JhKDI1NSwgMjA5LCAxMDIsIDAuMDYpJyk7XG4gICAgZzIuYWRkQ29sb3JTdG9wKDEsICdyZ2JhKDI1NSwgMjA5LCAxMDIsIDApJyk7XG4gICAgY3R4LmZpbGxTdHlsZSA9IGcyO1xuICAgIGN0eC5maWxsUmVjdCgwLCAwLCB3LCBoKTtcbiAgICBjdHgucmVzdG9yZSgpO1xuXG4gICAgLy8gVHdpbmtsaW5nIHN0YXJmaWVsZFxuICAgIGZvciAoY29uc3QgcyBvZiB0aGlzLnN0YXJzKSB7XG4gICAgICBjb25zdCBhbHBoYSA9IDAuMjUgKyAwLjY1ICogKDAuNSArIDAuNSAqIE1hdGguc2luKHQgKiBzLnR3aW5rbGVTcGVlZCArIHMucGhhc2UpKTtcbiAgICAgIGN0eC5nbG9iYWxBbHBoYSA9IGFscGhhO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9IHMudGludDtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMocy54ICogdywgcy55ICogaCwgcy5yLCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguZmlsbCgpO1xuICAgIH1cbiAgICBjdHguZ2xvYmFsQWxwaGEgPSAxO1xuXG4gICAgLy8gQmFja2dyb3VuZCBuZXVyYWwgY29uc3RlbGxhdGlvbiBmaWxhbWVudHMgKGdsaWEgbW90ZXMpXG4gICAgY29uc3QgcHRzOiBBcnJheTx7IHg6IG51bWJlcjsgeTogbnVtYmVyIH0+ID0gW107XG4gICAgZm9yIChjb25zdCBnbSBvZiB0aGlzLmdsaWEpIHtcbiAgICAgIGNvbnN0IHggPSAoKChnbS54ICsgZ20udnggKiB0KSAlIDEpICsgMSkgJSAxO1xuICAgICAgY29uc3QgeSA9ICgoKGdtLnkgKyBnbS52eSAqIHQpICUgMSkgKyAxKSAlIDE7XG4gICAgICBwdHMucHVzaCh7IHg6IHggKiB3LCB5OiB5ICogaCB9KTtcbiAgICB9XG5cbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSg5MiwgMjI1LCAyNTUsIDAuMDcpJztcbiAgICBjdHgubGluZVdpZHRoID0gMTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IHB0cy5sZW5ndGg7IGkrKykge1xuICAgICAgZm9yIChsZXQgaiA9IGkgKyAxOyBqIDwgcHRzLmxlbmd0aDsgaisrKSB7XG4gICAgICAgIGNvbnN0IGQgPSBNYXRoLmh5cG90KHB0c1tpXS54IC0gcHRzW2pdLngsIHB0c1tpXS55IC0gcHRzW2pdLnkpO1xuICAgICAgICBpZiAoZCA8IDE3MCkge1xuICAgICAgICAgIGN0eC5nbG9iYWxBbHBoYSA9ICgxIC0gZCAvIDE3MCkgKiAwLjIyO1xuICAgICAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgICAgICBjdHgubW92ZVRvKHB0c1tpXS54LCBwdHNbaV0ueSk7XG4gICAgICAgICAgY3R4LmxpbmVUbyhwdHNbal0ueCwgcHRzW2pdLnkpO1xuICAgICAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cbiAgICBjdHguZ2xvYmFsQWxwaGEgPSAxO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3Qm9hcmRGcmFtZShcbiAgICBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCxcbiAgICBtOiBHcmlkTWV0cmljcyxcbiAgICBzaW06IFN5bmFwc2VTaW11bGF0aW9uLFxuICAgIHQ6IG51bWJlcixcbiAgKTogdm9pZCB7XG4gICAgY29uc3QgcGFkID0gMTA7XG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHguZmlsbFN0eWxlID0gJ3JnYmEoNywgMTMsIDM0LCAwLjcyKSc7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoOTIsIDIyNSwgMjU1LCAwLjI4KSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDEuNTtcbiAgICB0aGlzLnJvdW5kUmVjdChjdHgsIG0ub3JpZ2luWCAtIHBhZCwgbS5vcmlnaW5ZIC0gcGFkLCBtLmJvYXJkVyArIHBhZCAqIDIsIG0uYm9hcmRIICsgcGFkICogMiwgMTYpO1xuICAgIGN0eC5maWxsKCk7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgLy8gU3VidGxlIGNlbGwgZ3JpZCArIHN5bmFwdGljIGxhdHRpY2Ugbm9kZXNcbiAgICBmb3IgKGxldCByID0gMDsgciA8IHNpbS5sZXZlbC5yb3dzOyByKyspIHtcbiAgICAgIGZvciAobGV0IGMgPSAwOyBjIDwgc2ltLmxldmVsLmNvbHM7IGMrKykge1xuICAgICAgICBjb25zdCB4ID0gbS5vcmlnaW5YICsgYyAqIG0uY2VsbFNpemU7XG4gICAgICAgIGNvbnN0IHkgPSBtLm9yaWdpblkgKyByICogbS5jZWxsU2l6ZTtcbiAgICAgICAgY29uc3QgaXNIb3ZlciA9IHNpbS5ob3ZlckNlbGw/LmNvbCA9PT0gYyAmJiBzaW0uaG92ZXJDZWxsPy5yb3cgPT09IHI7XG5cbiAgICAgICAgY3R4LmZpbGxTdHlsZSA9IGlzSG92ZXIgPyAncmdiYSg5MiwgMjI1LCAyNTUsIDAuMTEpJyA6ICdyZ2JhKDE2LCAyOCwgNjQsIDAuMzQpJztcbiAgICAgICAgY3R4LnN0cm9rZVN0eWxlID0gaXNIb3ZlciA/ICdyZ2JhKDkyLCAyMjUsIDI1NSwgMC41KScgOiAncmdiYSg5MiwgMjI1LCAyNTUsIDAuMTEpJztcbiAgICAgICAgY3R4LmxpbmVXaWR0aCA9IGlzSG92ZXIgPyAxLjUgOiAxO1xuICAgICAgICB0aGlzLnJvdW5kUmVjdChjdHgsIHggKyAzLCB5ICsgMywgbS5jZWxsU2l6ZSAtIDYsIG0uY2VsbFNpemUgLSA2LCA4KTtcbiAgICAgICAgY3R4LmZpbGwoKTtcbiAgICAgICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgICAgIC8vIFN1YnRsZSBjZW50ZXIgc3luYXB0aWMgc29ja2V0IGRvdCBvbiBlbXB0eSBjZWxsc1xuICAgICAgICBpZiAoc2ltLmdyaWRbcl1bY10ua2luZCA9PT0gJ2VtcHR5Jykge1xuICAgICAgICAgIGNvbnN0IHB1bHNlID0gMC4yICsgMC4xMiAqIE1hdGguc2luKHQgKiAyLjIgKyBjICogMC43ICsgciAqIDAuOSk7XG4gICAgICAgICAgY3R4LmZpbGxTdHlsZSA9IGByZ2JhKDEyNSwgMjExLCAyNTIsICR7cHVsc2V9KWA7XG4gICAgICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgICAgIGN0eC5hcmMoeCArIG0uY2VsbFNpemUgLyAyLCB5ICsgbS5jZWxsU2l6ZSAvIDIsIDIuMiwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgICAgIGN0eC5maWxsKCk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd0RyZWFtRWNob2VzKFxuICAgIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELFxuICAgIG06IEdyaWRNZXRyaWNzLFxuICAgIHNpbTogU3luYXBzZVNpbXVsYXRpb24sXG4gICAgdDogbnVtYmVyLFxuICApOiB2b2lkIHtcbiAgICBmb3IgKGNvbnN0IGVjaG8gb2Ygc2ltLmRyZWFtRWNob2VzKSB7XG4gICAgICBjb25zdCBjeCA9IG0ub3JpZ2luWCArIChlY2hvLmNvbCArIDAuNSkgKiBtLmNlbGxTaXplO1xuICAgICAgY29uc3QgY3kgPSBtLm9yaWdpblkgKyAoZWNoby5yb3cgKyAwLjUpICogbS5jZWxsU2l6ZTtcbiAgICAgIGNvbnN0IHJhdGlvID0gZWNoby50dGwgLyBlY2hvLm1heFR0bDtcbiAgICAgIGNvbnN0IHNoaW1tZXIgPSAwLjI1ICsgMC4yMiAqIE1hdGguc2luKHQgKiA1ICsgZWNoby5pZCk7XG4gICAgICBjb25zdCBtYXNrID0gcm90YXRlTWFzayhTSEFQRV9CQVNFX01BU0tbZWNoby5zaGFwZV0sIGVjaG8ucm90YXRpb24pO1xuXG4gICAgICBjdHguc2F2ZSgpO1xuICAgICAgY3R4LnRyYW5zbGF0ZShjeCwgY3kpO1xuICAgICAgY3R4Lmdsb2JhbEFscGhhID0gTWF0aC5taW4oMSwgcmF0aW8gKiAxLjQpICogc2hpbW1lcjtcbiAgICAgIGN0eC5zZXRMaW5lRGFzaChbNSwgNV0pO1xuICAgICAgY3R4LmxpbmVEYXNoT2Zmc2V0ID0gLXQgKiAxNDtcbiAgICAgIHRoaXMuc3Ryb2tlQ29uZHVpdEdlb21ldHJ5KGN0eCwgbWFzaywgbS5jZWxsU2l6ZSwgJyNhNzhiZmEnLCA0LCAnI2M0YjVmZCcsIDEyKTtcbiAgICAgIGN0eC5zZXRMaW5lRGFzaChbXSk7XG5cbiAgICAgIC8vIFN1YnRsZSBlY2hvIGhhbG9cbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDE2NywgMTM5LCAyNTAsIDAuNDUpJztcbiAgICAgIGN0eC5saW5lV2lkdGggPSAxLjI7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKDAsIDAsIG0uY2VsbFNpemUgKiAwLjI0ICsgTWF0aC5zaW4odCAqIDMuMikgKiAyLCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICBjdHgucmVzdG9yZSgpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZHJhd0dyaWRDZWxscyhcbiAgICBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCxcbiAgICBtOiBHcmlkTWV0cmljcyxcbiAgICBzaW06IFN5bmFwc2VTaW11bGF0aW9uLFxuICAgIHQ6IG51bWJlcixcbiAgKTogdm9pZCB7XG4gICAgZm9yIChsZXQgciA9IDA7IHIgPCBzaW0ubGV2ZWwucm93czsgcisrKSB7XG4gICAgICBmb3IgKGxldCBjID0gMDsgYyA8IHNpbS5sZXZlbC5jb2xzOyBjKyspIHtcbiAgICAgICAgY29uc3QgY2VsbCA9IHNpbS5ncmlkW3JdW2NdO1xuICAgICAgICBpZiAoY2VsbC5raW5kID09PSAnZW1wdHknKSBjb250aW51ZTtcblxuICAgICAgICBjb25zdCBjeCA9IG0ub3JpZ2luWCArIChjICsgMC41KSAqIG0uY2VsbFNpemU7XG4gICAgICAgIGNvbnN0IGN5ID0gbS5vcmlnaW5ZICsgKHIgKyAwLjUpICogbS5jZWxsU2l6ZTtcblxuICAgICAgICBpZiAoY2VsbC5raW5kID09PSAnYmFycmllcicpIHtcbiAgICAgICAgICB0aGlzLmRyYXdCYXJyaWVyKGN0eCwgY3gsIGN5LCBtLmNlbGxTaXplLCB0KTtcbiAgICAgICAgfSBlbHNlIGlmIChjZWxsLmtpbmQgPT09ICdjb25kdWl0Jykge1xuICAgICAgICAgIHRoaXMuZHJhd0NvbmR1aXRDZWxsKGN0eCwgY3gsIGN5LCBtLmNlbGxTaXplLCBjZWxsLCB0KTtcbiAgICAgICAgfSBlbHNlIGlmIChjZWxsLmtpbmQgPT09ICdyZWxheScpIHtcbiAgICAgICAgICB0aGlzLmRyYXdSZWxheUNlbGwoY3R4LCBjeCwgY3ksIG0uY2VsbFNpemUsIGNlbGwsIHQpO1xuICAgICAgICB9IGVsc2UgaWYgKGNlbGwua2luZCA9PT0gJ2N1ZScpIHtcbiAgICAgICAgICB0aGlzLmRyYXdDdWVDZWxsKGN0eCwgY3gsIGN5LCBtLmNlbGxTaXplLCBjZWxsLCB0KTtcbiAgICAgICAgfSBlbHNlIGlmIChjZWxsLmtpbmQgPT09ICdhbmNob3InKSB7XG4gICAgICAgICAgdGhpcy5kcmF3QW5jaG9yQ2VsbChjdHgsIGN4LCBjeSwgbS5jZWxsU2l6ZSwgY2VsbCwgdCk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGRyYXdCYXJyaWVyKFxuICAgIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELFxuICAgIGN4OiBudW1iZXIsXG4gICAgY3k6IG51bWJlcixcbiAgICBzaXplOiBudW1iZXIsXG4gICAgdDogbnVtYmVyLFxuICApOiB2b2lkIHtcbiAgICBjb25zdCByID0gc2l6ZSAqIDAuMzQ7XG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHgudHJhbnNsYXRlKGN4LCBjeSk7XG4gICAgY3R4LnJvdGF0ZShNYXRoLnNpbih0ICogMC40KSAqIDAuMDQpO1xuICAgIGN0eC5maWxsU3R5bGUgPSAncmdiYSgxNSwgMjAsIDQ0LCAwLjkyKSc7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMTAwLCAxMTYsIDE2OCwgMC40NSknO1xuICAgIGN0eC5saW5lV2lkdGggPSAxLjg7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgNjsgaSsrKSB7XG4gICAgICBjb25zdCBhID0gKE1hdGguUEkgLyAzKSAqIGkgKyBNYXRoLlBJIC8gNjtcbiAgICAgIGNvbnN0IHB4ID0gTWF0aC5jb3MoYSkgKiByO1xuICAgICAgY29uc3QgcHkgPSBNYXRoLnNpbihhKSAqIHI7XG4gICAgICBpZiAoaSA9PT0gMCkgY3R4Lm1vdmVUbyhweCwgcHkpO1xuICAgICAgZWxzZSBjdHgubGluZVRvKHB4LCBweSk7XG4gICAgfVxuICAgIGN0eC5jbG9zZVBhdGgoKTtcbiAgICBjdHguZmlsbCgpO1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIC8vIElubmVyIGNyb3NzIGhhdGNoXG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMTQ4LCAxNjMsIDIxMCwgMC4yMiknO1xuICAgIGN0eC5saW5lV2lkdGggPSAxO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgubW92ZVRvKC1yICogMC40NSwgLXIgKiAwLjQ1KTtcbiAgICBjdHgubGluZVRvKHIgKiAwLjQ1LCByICogMC40NSk7XG4gICAgY3R4Lm1vdmVUbyhyICogMC40NSwgLXIgKiAwLjQ1KTtcbiAgICBjdHgubGluZVRvKC1yICogMC40NSwgciAqIDAuNDUpO1xuICAgIGN0eC5zdHJva2UoKTtcbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3Q29uZHVpdENlbGwoXG4gICAgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsXG4gICAgY3g6IG51bWJlcixcbiAgICBjeTogbnVtYmVyLFxuICAgIHNpemU6IG51bWJlcixcbiAgICBjZWxsOiBDZWxsU3RhdGUsXG4gICAgdDogbnVtYmVyLFxuICApOiB2b2lkIHtcbiAgICBjb25zdCBtYXNrID0gZ2V0Q2VsbE1hc2soY2VsbCk7XG4gICAgY29uc3QgcmVjZW50bHlQdWxzZWQgPSBNYXRoLm1heCgwLCAxIC0gKHQgLSBjZWxsLmxhc3RQdWxzZVRpbWUpIC8gMS40KTtcblxuICAgIC8vIEZsaWNrZXJpbmcgZ29sZGVuL2JsdWUgZXhwaXJhdGlvbiB0ZWxlbWV0cnkgd2hlbiBzdHJlbmd0aCBpcyBsb3dcbiAgICBsZXQgc3Ryb2tlQ29sb3IgPSAnIzRjZDZmZic7XG4gICAgbGV0IGdsb3dDb2xvciA9ICcjMzhiZGY4JztcbiAgICBsZXQgYWxwaGEgPSAwLjkyO1xuICAgIGxldCBsaW5lVyA9IE1hdGgubWF4KDQsIHNpemUgKiAwLjA5NSk7XG5cbiAgICBpZiAoY2VsbC5teWVsaW5hdGVkKSB7XG4gICAgICBzdHJva2VDb2xvciA9ICcjZmZkMTY2JztcbiAgICAgIGdsb3dDb2xvciA9ICcjZmZiZTNiJztcbiAgICAgIGxpbmVXID0gTWF0aC5tYXgoNSwgc2l6ZSAqIDAuMTE1KTtcbiAgICB9IGVsc2UgaWYgKGNlbGwuc3RyZW5ndGggPCAwLjM1KSB7XG4gICAgICAvLyBVcmdlbnQgZmxpY2tlcmluZyBnb2xkZW4tYW1iZXIgJiBjb29sIGJsdWUgZXhwaXJhdGlvbiB3YXJuaW5nIVxuICAgICAgY29uc3QgZmxpY2tlciA9IE1hdGguc2luKHQgKiAyMiArIGNlbGwuY29sICogMyArIGNlbGwucm93ICogNSk7XG4gICAgICBzdHJva2VDb2xvciA9IGZsaWNrZXIgPiAwID8gJyNmZmI3NGQnIDogJyM2MGE1ZmEnO1xuICAgICAgZ2xvd0NvbG9yID0gZmxpY2tlciA+IDAgPyAnI2ZmOWY0MycgOiAnIzNiODJmNic7XG4gICAgICBhbHBoYSA9IDAuNDUgKyAwLjQ1ICogTWF0aC5hYnMoZmxpY2tlcik7XG4gICAgfSBlbHNlIGlmIChjZWxsLnN0cmVuZ3RoIDwgMC42Mikge1xuICAgICAgY29uc3Qgd2F2ZSA9IDAuNSArIDAuNSAqIE1hdGguc2luKHQgKiA4ICsgY2VsbC5jb2wgKyBjZWxsLnJvdyk7XG4gICAgICBzdHJva2VDb2xvciA9IHdhdmUgPiAwLjY1ID8gJyNmZGUwOGQnIDogJyM1Y2UxZmYnO1xuICAgICAgZ2xvd0NvbG9yID0gJyMzOGJkZjgnO1xuICAgICAgYWxwaGEgPSAwLjcyICsgMC4yICogd2F2ZTtcbiAgICB9IGVsc2UgaWYgKHJlY2VudGx5UHVsc2VkID4gMC4xKSB7XG4gICAgICBzdHJva2VDb2xvciA9ICcjZmZlMDgyJztcbiAgICAgIGdsb3dDb2xvciA9ICcjZmZkMTY2JztcbiAgICB9IGVsc2UgaWYgKCFjZWxsLnBvd2VyZWQpIHtcbiAgICAgIHN0cm9rZUNvbG9yID0gJyMzYTdjYTUnO1xuICAgICAgZ2xvd0NvbG9yID0gJyMxZTQwYWYnO1xuICAgICAgYWxwaGEgPSAwLjcyO1xuICAgIH1cblxuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LnRyYW5zbGF0ZShjeCwgY3kpO1xuICAgIGN0eC5yb3RhdGUoY2VsbC52aXN1YWxBbmdsZSk7XG4gICAgY3R4Lmdsb2JhbEFscGhhID0gYWxwaGE7XG5cbiAgICAvLyBPdXRlciBsdW1pbm91cyBheG9uIGdsb3cgKyBjcmlzcCBjb3JlIGZpbGFtZW50XG4gICAgdGhpcy5zdHJva2VDb25kdWl0R2VvbWV0cnkoY3R4LCBtYXNrLCBzaXplLCBzdHJva2VDb2xvciwgbGluZVcsIGdsb3dDb2xvciwgY2VsbC5teWVsaW5hdGVkID8gMTggOiAxMik7XG4gICAgdGhpcy5zdHJva2VDb25kdWl0R2VvbWV0cnkoY3R4LCBtYXNrLCBzaXplLCAnI2ZmZmZmZicsIE1hdGgubWF4KDEuNSwgbGluZVcgKiAwLjMyKSwgZ2xvd0NvbG9yLCAwKTtcblxuICAgIC8vIENlbnRyYWwgc3luYXB0aWMgbm9kZSBiZWFkIChhbGlnbmVkIHRvIEJlemllciBtaWRwb2ludCBvbiBjdXJ2ZWQgZWxib3dzKVxuICAgIGxldCBiZWFkWCA9IDA7XG4gICAgbGV0IGJlYWRZID0gMDtcbiAgICBjb25zdCBkaXJzID0gQUxMX0RJUlMuZmlsdGVyKChkKSA9PiAobWFzayAmIGQpICE9PSAwKTtcbiAgICBpZiAoZGlycy5sZW5ndGggPT09IDIgJiYgbWFzayAhPT0gKERJUl9OIHwgRElSX1MpICYmIG1hc2sgIT09IChESVJfRSB8IERJUl9XKSkge1xuICAgICAgY29uc3QgaGFsZiA9IHNpemUgKiAwLjU7XG4gICAgICBmb3IgKGNvbnN0IGQgb2YgZGlycykge1xuICAgICAgICBpZiAoZCA9PT0gRElSX04pIGJlYWRZIC09IGhhbGYgKiAwLjI1O1xuICAgICAgICBlbHNlIGlmIChkID09PSBESVJfRSkgYmVhZFggKz0gaGFsZiAqIDAuMjU7XG4gICAgICAgIGVsc2UgaWYgKGQgPT09IERJUl9TKSBiZWFkWSArPSBoYWxmICogMC4yNTtcbiAgICAgICAgZWxzZSBpZiAoZCA9PT0gRElSX1cpIGJlYWRYIC09IGhhbGYgKiAwLjI1O1xuICAgICAgfVxuICAgIH1cbiAgICBjdHguZmlsbFN0eWxlID0gY2VsbC5teWVsaW5hdGVkID8gJyNmZmYzYjAnIDogc3Ryb2tlQ29sb3I7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5hcmMoYmVhZFgsIGJlYWRZLCBNYXRoLm1heCgzLjIsIHNpemUgKiAwLjA2OCksIDAsIE1hdGguUEkgKiAyKTtcbiAgICBjdHguZmlsbCgpO1xuXG4gICAgLy8gU3VidGxlIGNpcmN1bGFyIHN0cmVuZ3RoIG1ldGVyIGFyb3VuZCBub2RlIHdoZW4gZGVjYXlpbmcgKDwgMC42NSlcbiAgICBpZiAoIWNlbGwubXllbGluYXRlZCAmJiBjZWxsLnN0cmVuZ3RoIDwgMC42NSkge1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gY2VsbC5zdHJlbmd0aCA8IDAuMzUgPyAnI2ZmOWY0MycgOiAncmdiYSg5MiwgMjI1LCAyNTUsIDAuNjUpJztcbiAgICAgIGN0eC5saW5lV2lkdGggPSAyO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYyhiZWFkWCwgYmVhZFksIHNpemUgKiAwLjE3LCAtTWF0aC5QSSAvIDIsIC1NYXRoLlBJIC8gMiArIE1hdGguUEkgKiAyICogTWF0aC5tYXgoMCwgY2VsbC5zdHJlbmd0aCkpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgIH1cblxuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdSZWxheUNlbGwoXG4gICAgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsXG4gICAgY3g6IG51bWJlcixcbiAgICBjeTogbnVtYmVyLFxuICAgIHNpemU6IG51bWJlcixcbiAgICBjZWxsOiBDZWxsU3RhdGUsXG4gICAgdDogbnVtYmVyLFxuICApOiB2b2lkIHtcbiAgICBjb25zdCBtYXNrID0gZ2V0Q2VsbE1hc2soY2VsbCk7XG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHgudHJhbnNsYXRlKGN4LCBjeSk7XG4gICAgdGhpcy5zdHJva2VDb25kdWl0R2VvbWV0cnkoY3R4LCBtYXNrLCBzaXplLCAnIzVjZTFmZicsIE1hdGgubWF4KDQsIHNpemUgKiAwLjA5KSwgJyMzOGJkZjgnLCAxMik7XG5cbiAgICBjb25zdCBwdWxzZSA9IDEgKyAwLjA4ICogTWF0aC5zaW4odCAqIDQpO1xuICAgIGN0eC5maWxsU3R5bGUgPSAnIzBjMWM0Mic7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJyM3ZGQzZmMnO1xuICAgIGN0eC5saW5lV2lkdGggPSAyO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHguYXJjKDAsIDAsIHNpemUgKiAwLjIyICogcHVsc2UsIDAsIE1hdGguUEkgKiAyKTtcbiAgICBjdHguZmlsbCgpO1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIC8vIFJvdGF0aW5nIGRpYW1vbmQgY29yZVxuICAgIGN0eC5yb3RhdGUodCAqIDAuOSk7XG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjZmZkMTY2JztcbiAgICBjb25zdCBkID0gc2l6ZSAqIDAuMTtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbygwLCAtZCk7XG4gICAgY3R4LmxpbmVUbyhkLCAwKTtcbiAgICBjdHgubGluZVRvKDAsIGQpO1xuICAgIGN0eC5saW5lVG8oLWQsIDApO1xuICAgIGN0eC5jbG9zZVBhdGgoKTtcbiAgICBjdHguZmlsbCgpO1xuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdDdWVDZWxsKFxuICAgIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELFxuICAgIGN4OiBudW1iZXIsXG4gICAgY3k6IG51bWJlcixcbiAgICBzaXplOiBudW1iZXIsXG4gICAgY2VsbDogQ2VsbFN0YXRlLFxuICAgIHQ6IG51bWJlcixcbiAgKTogdm9pZCB7XG4gICAgY29uc3QgbWFzayA9IGdldENlbGxNYXNrKGNlbGwpO1xuICAgIGNvbnN0IHB1bHNlID0gMSArIDAuMDggKiBNYXRoLnNpbih0ICogMy44KSArIGNlbGwuY3VlUHVsc2VGbGFzaCAqIDAuMTg7XG5cbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC50cmFuc2xhdGUoY3gsIGN5KTtcbiAgICB0aGlzLnN0cm9rZUNvbmR1aXRHZW9tZXRyeShjdHgsIG1hc2ssIHNpemUsICcjZmZkMTY2JywgTWF0aC5tYXgoNSwgc2l6ZSAqIDAuMSksICcjZmZiZTNiJywgMTQpO1xuXG4gICAgLy8gUHVsc2luZyBvdXRlciBhdXJhIHJpbmdcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSBgcmdiYSgyNTUsIDIwOSwgMTAyLCAkezAuMzUgKyAwLjMgKiBNYXRoLnNpbih0ICogMy41KX0pYDtcbiAgICBjdHgubGluZVdpZHRoID0gMjtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4LmFyYygwLCAwLCBzaXplICogMC4zNyAqIHB1bHNlLCAwLCBNYXRoLlBJICogMik7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgLy8gU3RhcmJ1cnN0IGVtaXR0ZXIgYm9keVxuICAgIGN0eC5zaGFkb3dDb2xvciA9ICcjZmZkMTY2JztcbiAgICBjdHguc2hhZG93Qmx1ciA9IDE2O1xuICAgIGN0eC5maWxsU3R5bGUgPSAnIzEwMjQ0ZCc7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJyNmZmQxNjYnO1xuICAgIGN0eC5saW5lV2lkdGggPSAyLjQ7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGNvbnN0IG91dGVyUiA9IHNpemUgKiAwLjI5O1xuICAgIGNvbnN0IGlubmVyUiA9IHNpemUgKiAwLjE3O1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgODsgaSsrKSB7XG4gICAgICBjb25zdCBhID0gKE1hdGguUEkgLyA0KSAqIGkgKyB0ICogMC4zNTtcbiAgICAgIGNvbnN0IHIgPSBpICUgMiA9PT0gMCA/IG91dGVyUiA6IGlubmVyUjtcbiAgICAgIGNvbnN0IHB4ID0gTWF0aC5jb3MoYSkgKiByO1xuICAgICAgY29uc3QgcHkgPSBNYXRoLnNpbihhKSAqIHI7XG4gICAgICBpZiAoaSA9PT0gMCkgY3R4Lm1vdmVUbyhweCwgcHkpO1xuICAgICAgZWxzZSBjdHgubGluZVRvKHB4LCBweSk7XG4gICAgfVxuICAgIGN0eC5jbG9zZVBhdGgoKTtcbiAgICBjdHguZmlsbCgpO1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIC8vIEJyaWdodCBjb3JlXG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjZmZmNmQ2JztcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4LmFyYygwLCAwLCBzaXplICogMC4wOSwgMCwgTWF0aC5QSSAqIDIpO1xuICAgIGN0eC5maWxsKCk7XG5cbiAgICAvLyBDcmlzcCBsYWJlbFxuICAgIGN0eC5zaGFkb3dCbHVyID0gMDtcbiAgICBjdHguZmlsbFN0eWxlID0gJyNmZGU2OGEnO1xuICAgIGN0eC5mb250ID0gYDcwMCAke01hdGgubWF4KDksIE1hdGguZmxvb3Ioc2l6ZSAqIDAuMTQpKX1weCBcIkNoYWtyYSBQZXRjaFwiLCBzYW5zLXNlcmlmYDtcbiAgICBjdHgudGV4dEFsaWduID0gJ2NlbnRlcic7XG4gICAgY3R4LmZpbGxUZXh0KCdDVUUnLCAwLCBzaXplICogMC40NCk7XG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd0FuY2hvckNlbGwoXG4gICAgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsXG4gICAgY3g6IG51bWJlcixcbiAgICBjeTogbnVtYmVyLFxuICAgIHNpemU6IG51bWJlcixcbiAgICBjZWxsOiBDZWxsU3RhdGUsXG4gICAgdDogbnVtYmVyLFxuICApOiB2b2lkIHtcbiAgICBjb25zdCBtYXNrID0gZ2V0Q2VsbE1hc2soY2VsbCk7XG4gICAgY29uc3QgaW5TcGFjZWRXaW5kb3cgPSAhY2VsbC5jb25zb2xpZGF0ZWQgJiYgY2VsbC5wb3dlcmVkICYmIGNlbGwucmVjYWxsQ29vbGRvd24gPj0gMi4yICYmIGNlbGwucmVjYWxsQ29vbGRvd24gPD0gMTAuMDtcblxuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LnRyYW5zbGF0ZShjeCwgY3kpO1xuICAgIHRoaXMuc3Ryb2tlQ29uZHVpdEdlb21ldHJ5KFxuICAgICAgY3R4LFxuICAgICAgbWFzayxcbiAgICAgIHNpemUsXG4gICAgICBjZWxsLmNvbnNvbGlkYXRlZCA/ICcjZmZkMTY2JyA6ICcjNWNlMWZmJyxcbiAgICAgIE1hdGgubWF4KDUsIHNpemUgKiAwLjEpLFxuICAgICAgY2VsbC5jb25zb2xpZGF0ZWQgPyAnI2ZmZDE2NicgOiAnIzM4YmRmOCcsXG4gICAgICAxNCxcbiAgICApO1xuXG4gICAgLy8gU3BhY2VkLXJlY2FsbCBvcHRpbWFsIHdpbmRvdyBzaGltbWVyIHJpbmdcbiAgICBpZiAoaW5TcGFjZWRXaW5kb3cpIHtcbiAgICAgIGNvbnN0IHJpbmdBbHBoYSA9IDAuNCArIDAuNDUgKiAoMC41ICsgMC41ICogTWF0aC5zaW4odCAqIDcpKTtcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9IGByZ2JhKDI1NSwgMjA5LCAxMDIsICR7cmluZ0FscGhhfSlgO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDIuNTtcbiAgICAgIGN0eC5zZXRMaW5lRGFzaChbNCwgNF0pO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYygwLCAwLCBzaXplICogMC40LCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICBjdHguc2V0TGluZURhc2goW10pO1xuICAgIH1cblxuICAgIC8vIEhleGFnb25hbCBDb3J0ZXggQW5jaG9yIGJvZHlcbiAgICBjb25zdCByID0gc2l6ZSAqIDAuMztcbiAgICBjdHguc2hhZG93Q29sb3IgPSBjZWxsLmNvbnNvbGlkYXRlZCA/ICcjZmZkMTY2JyA6ICcjNWNlMWZmJztcbiAgICBjdHguc2hhZG93Qmx1ciA9IGNlbGwuY29uc29saWRhdGVkID8gMjAgOiAxMjtcbiAgICBjdHguZmlsbFN0eWxlID0gY2VsbC5jb25zb2xpZGF0ZWQgPyAncmdiYSg2NiwgNDYsIDEyLCAwLjkyKScgOiAncmdiYSgxMSwgMjQsIDU4LCAwLjk0KSc7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gY2VsbC5jb25zb2xpZGF0ZWQgPyAnI2ZmZDE2NicgOiAnIzVjZTFmZic7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDIuMjtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCA2OyBpKyspIHtcbiAgICAgIGNvbnN0IGEgPSAoTWF0aC5QSSAvIDMpICogaSAtIE1hdGguUEkgLyA2O1xuICAgICAgY29uc3QgcHggPSBNYXRoLmNvcyhhKSAqIHI7XG4gICAgICBjb25zdCBweSA9IE1hdGguc2luKGEpICogcjtcbiAgICAgIGlmIChpID09PSAwKSBjdHgubW92ZVRvKHB4LCBweSk7XG4gICAgICBlbHNlIGN0eC5saW5lVG8ocHgsIHB5KTtcbiAgICB9XG4gICAgY3R4LmNsb3NlUGF0aCgpO1xuICAgIGN0eC5maWxsKCk7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgLy8gUmFkaWFsIGNvbnNvbGlkYXRpb24gcHJvZ3Jlc3MgYXJjXG4gICAgY3R4LnNoYWRvd0JsdXIgPSAwO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDI1NSwgMjU1LCAyNTUsIDAuMTQpJztcbiAgICBjdHgubGluZVdpZHRoID0gMy41O1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHguYXJjKDAsIDAsIHNpemUgKiAwLjIxLCAwLCBNYXRoLlBJICogMik7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgaWYgKGNlbGwuY29uc29saWRhdGlvbiA+IDApIHtcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9IGNlbGwuY29uc29saWRhdGVkID8gJyNmZmYzYjAnIDogJyNmZmQxNjYnO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDMuODtcbiAgICAgIGN0eC5saW5lQ2FwID0gJ3JvdW5kJztcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMoXG4gICAgICAgIDAsXG4gICAgICAgIDAsXG4gICAgICAgIHNpemUgKiAwLjIxLFxuICAgICAgICAtTWF0aC5QSSAvIDIsXG4gICAgICAgIC1NYXRoLlBJIC8gMiArIE1hdGguUEkgKiAyICogTWF0aC5taW4oMSwgY2VsbC5jb25zb2xpZGF0aW9uKSxcbiAgICAgICk7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgfVxuXG4gICAgLy8gUGVyY2VudGFnZSAvIExvY2sgdGV4dFxuICAgIGN0eC5maWxsU3R5bGUgPSBjZWxsLmNvbnNvbGlkYXRlZCA/ICcjZmZmNmQ2JyA6ICcjZTBmMmZlJztcbiAgICBjdHguZm9udCA9IGA3MDAgJHtNYXRoLm1heCgxMCwgTWF0aC5mbG9vcihzaXplICogMC4xNykpfXB4IFwiU3BhY2UgTW9ub1wiLCBtb25vc3BhY2VgO1xuICAgIGN0eC50ZXh0QWxpZ24gPSAnY2VudGVyJztcbiAgICBjdHgudGV4dEJhc2VsaW5lID0gJ21pZGRsZSc7XG4gICAgY3R4LmZpbGxUZXh0KGNlbGwuY29uc29saWRhdGVkID8gJ1x1MjYwNScgOiBgJHtNYXRoLnJvdW5kKGNlbGwuY29uc29saWRhdGlvbiAqIDEwMCl9YCwgMCwgMSk7XG5cbiAgICBjdHgudGV4dEJhc2VsaW5lID0gJ2FscGhhYmV0aWMnO1xuICAgIGN0eC5maWxsU3R5bGUgPSBjZWxsLmNvbnNvbGlkYXRlZCA/ICcjZmZkMTY2JyA6ICcjOTNjNWZkJztcbiAgICBjdHguZm9udCA9IGA3MDAgJHtNYXRoLm1heCg5LCBNYXRoLmZsb29yKHNpemUgKiAwLjEzKSl9cHggXCJDaGFrcmEgUGV0Y2hcIiwgc2Fucy1zZXJpZmA7XG4gICAgY3R4LmZpbGxUZXh0KGNlbGwuY29uc29saWRhdGVkID8gJ0xPQ0tFRCcgOiAnQ09SVEVYJywgMCwgc2l6ZSAqIDAuNDQpO1xuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIHN0cm9rZUNvbmR1aXRHZW9tZXRyeShcbiAgICBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCxcbiAgICBtYXNrOiBudW1iZXIsXG4gICAgc2l6ZTogbnVtYmVyLFxuICAgIGNvbG9yOiBzdHJpbmcsXG4gICAgbGluZVdpZHRoOiBudW1iZXIsXG4gICAgZ2xvd0NvbG9yOiBzdHJpbmcsXG4gICAgZ2xvd0JsdXI6IG51bWJlcixcbiAgKTogdm9pZCB7XG4gICAgY29uc3QgaGFsZiA9IHNpemUgKiAwLjU7XG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSBjb2xvcjtcbiAgICBjdHgubGluZVdpZHRoID0gbGluZVdpZHRoO1xuICAgIGN0eC5saW5lQ2FwID0gJ3JvdW5kJztcbiAgICBjdHgubGluZUpvaW4gPSAncm91bmQnO1xuICAgIGN0eC5zaGFkb3dDb2xvciA9IGdsb3dDb2xvcjtcbiAgICBjdHguc2hhZG93Qmx1ciA9IGdsb3dCbHVyO1xuXG4gICAgY29uc3QgZGlycyA9IEFMTF9ESVJTLmZpbHRlcigoZCkgPT4gKG1hc2sgJiBkKSAhPT0gMCk7XG4gICAgY29uc3QgcG9ydENvb3JkID0gKGQ6IG51bWJlcik6IFtudW1iZXIsIG51bWJlcl0gPT4ge1xuICAgICAgaWYgKGQgPT09IERJUl9OKSByZXR1cm4gWzAsIC1oYWxmXTtcbiAgICAgIGlmIChkID09PSBESVJfRSkgcmV0dXJuIFtoYWxmLCAwXTtcbiAgICAgIGlmIChkID09PSBESVJfUykgcmV0dXJuIFswLCBoYWxmXTtcbiAgICAgIHJldHVybiBbLWhhbGYsIDBdO1xuICAgIH07XG5cbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgLy8gU21vb3RoIHF1YWRyYXRpYyBCZXppZXIgY3VydmUgZm9yIDItd2F5IGVsYm93cyFcbiAgICBpZiAoZGlycy5sZW5ndGggPT09IDIgJiYgbWFzayAhPT0gKERJUl9OIHwgRElSX1MpICYmIG1hc2sgIT09IChESVJfRSB8IERJUl9XKSkge1xuICAgICAgY29uc3QgW3gxLCB5MV0gPSBwb3J0Q29vcmQoZGlyc1swXSk7XG4gICAgICBjb25zdCBbeDIsIHkyXSA9IHBvcnRDb29yZChkaXJzWzFdKTtcbiAgICAgIGN0eC5tb3ZlVG8oeDEsIHkxKTtcbiAgICAgIGN0eC5xdWFkcmF0aWNDdXJ2ZVRvKDAsIDAsIHgyLCB5Mik7XG4gICAgfSBlbHNlIHtcbiAgICAgIGZvciAoY29uc3QgZCBvZiBkaXJzKSB7XG4gICAgICAgIGNvbnN0IFtweCwgcHldID0gcG9ydENvb3JkKGQpO1xuICAgICAgICBjdHgubW92ZVRvKDAsIDApO1xuICAgICAgICBjdHgubGluZVRvKHB4LCBweSk7XG4gICAgICB9XG4gICAgfVxuICAgIGN0eC5zdHJva2UoKTtcbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3UHVsc2VzKFxuICAgIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELFxuICAgIG06IEdyaWRNZXRyaWNzLFxuICAgIHNpbTogU3luYXBzZVNpbXVsYXRpb24sXG4gICk6IHZvaWQge1xuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4Lmdsb2JhbENvbXBvc2l0ZU9wZXJhdGlvbiA9ICdsaWdodGVyJztcbiAgICBmb3IgKGNvbnN0IHAgb2Ygc2ltLnB1bHNlcykge1xuICAgICAgY29uc3Qgc2VnQSA9IHAucGF0aFtwLnNlZ21lbnRJbmRleF07XG4gICAgICBjb25zdCBzZWdCID0gcC5wYXRoW01hdGgubWluKHAuc2VnbWVudEluZGV4ICsgMSwgcC5wYXRoLmxlbmd0aCAtIDEpXTtcbiAgICAgIGNvbnN0IHQgPSBNYXRoLm1pbigxLCBwLnNlZ21lbnRUKTtcbiAgICAgIGNvbnN0IGd4ID0gc2VnQS5jb2wgKyAoc2VnQi5jb2wgLSBzZWdBLmNvbCkgKiB0ICsgMC41O1xuICAgICAgY29uc3QgZ3kgPSBzZWdBLnJvdyArIChzZWdCLnJvdyAtIHNlZ0Eucm93KSAqIHQgKyAwLjU7XG4gICAgICBjb25zdCBzeCA9IG0ub3JpZ2luWCArIGd4ICogbS5jZWxsU2l6ZTtcbiAgICAgIGNvbnN0IHN5ID0gbS5vcmlnaW5ZICsgZ3kgKiBtLmNlbGxTaXplO1xuXG4gICAgICBjb25zdCB0YWlsVCA9IE1hdGgubWF4KDAsIHQgLSAwLjM1KTtcbiAgICAgIGNvbnN0IHR4ID0gbS5vcmlnaW5YICsgKHNlZ0EuY29sICsgKHNlZ0IuY29sIC0gc2VnQS5jb2wpICogdGFpbFQgKyAwLjUpICogbS5jZWxsU2l6ZTtcbiAgICAgIGNvbnN0IHR5ID0gbS5vcmlnaW5ZICsgKHNlZ0Eucm93ICsgKHNlZ0Iucm93IC0gc2VnQS5yb3cpICogdGFpbFQgKyAwLjUpICogbS5jZWxsU2l6ZTtcblxuICAgICAgY29uc3QgY29yZUNvbG9yID0gcC5odWUgPT09ICdnb2xkJyA/ICcjZmZmN2Q2JyA6ICcjZTBmN2ZmJztcbiAgICAgIGNvbnN0IGdsb3dDb2xvciA9IHAuaHVlID09PSAnZ29sZCcgPyAnI2ZmZDE2NicgOiAnIzVjZTFmZic7XG5cbiAgICAgIC8vIENvbWV0IHRhaWxcbiAgICAgIGNvbnN0IGdyYWQgPSBjdHguY3JlYXRlTGluZWFyR3JhZGllbnQodHgsIHR5LCBzeCwgc3kpO1xuICAgICAgZ3JhZC5hZGRDb2xvclN0b3AoMCwgJ3JnYmEoMjU1LCAyMDksIDEwMiwgMCknKTtcbiAgICAgIGdyYWQuYWRkQ29sb3JTdG9wKDEsIGdsb3dDb2xvcik7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSBncmFkO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IE1hdGgubWF4KDQsIG0uY2VsbFNpemUgKiAwLjExKTtcbiAgICAgIGN0eC5saW5lQ2FwID0gJ3JvdW5kJztcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5tb3ZlVG8odHgsIHR5KTtcbiAgICAgIGN0eC5saW5lVG8oc3gsIHN5KTtcbiAgICAgIGN0eC5zdHJva2UoKTtcblxuICAgICAgLy8gUmFkaWFudCBzcGFyayBoZWFkXG4gICAgICBjb25zdCByYWQgPSBNYXRoLm1heCg3LCBtLmNlbGxTaXplICogMC4xNik7XG4gICAgICBjb25zdCBoZWFkR3JhZCA9IGN0eC5jcmVhdGVSYWRpYWxHcmFkaWVudChzeCwgc3ksIDEsIHN4LCBzeSwgcmFkKTtcbiAgICAgIGhlYWRHcmFkLmFkZENvbG9yU3RvcCgwLCBjb3JlQ29sb3IpO1xuICAgICAgaGVhZEdyYWQuYWRkQ29sb3JTdG9wKDAuNDUsIGdsb3dDb2xvcik7XG4gICAgICBoZWFkR3JhZC5hZGRDb2xvclN0b3AoMSwgJ3JnYmEoMjU1LCAyMDksIDEwMiwgMCknKTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBoZWFkR3JhZDtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMoc3gsIHN5LCByYWQsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgfVxuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdTZW5zb3J5U3BhcmtzKFxuICAgIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELFxuICAgIG06IEdyaWRNZXRyaWNzLFxuICAgIHNpbTogU3luYXBzZVNpbXVsYXRpb24sXG4gICAgdDogbnVtYmVyLFxuICApOiB2b2lkIHtcbiAgICBjdHguc2F2ZSgpO1xuICAgIGZvciAoY29uc3QgcyBvZiBzaW0uc3BhcmtzKSB7XG4gICAgICBjb25zdCBzeCA9IG0ub3JpZ2luWCArIHMuZ3ggKiBtLmNlbGxTaXplO1xuICAgICAgY29uc3Qgc3kgPSBtLm9yaWdpblkgKyBzLmd5ICogbS5jZWxsU2l6ZTtcbiAgICAgIGNvbnN0IHB1bHNlID0gMSArIDAuMTggKiBNYXRoLnNpbih0ICogNiArIHMucGhhc2UpO1xuICAgICAgY29uc3QgciA9IE1hdGgubWF4KDEwLCBtLmNlbGxTaXplICogMC4xOCkgKiBwdWxzZTtcblxuICAgICAgLy8gT3V0ZXIgZ29sZGVuIGhhbG9cbiAgICAgIGNvbnN0IGdyYWQgPSBjdHguY3JlYXRlUmFkaWFsR3JhZGllbnQoc3gsIHN5LCAxLCBzeCwgc3ksIHIgKiAxLjkpO1xuICAgICAgZ3JhZC5hZGRDb2xvclN0b3AoMCwgJyNmZmZiZWInKTtcbiAgICAgIGdyYWQuYWRkQ29sb3JTdG9wKDAuMzUsICdyZ2JhKDI1NSwgMjA5LCAxMDIsIDAuODUpJyk7XG4gICAgICBncmFkLmFkZENvbG9yU3RvcCgwLjcsICdyZ2JhKDkyLCAyMjUsIDI1NSwgMC4zNSknKTtcbiAgICAgIGdyYWQuYWRkQ29sb3JTdG9wKDEsICdyZ2JhKDkyLCAyMjUsIDI1NSwgMCknKTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBncmFkO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYyhzeCwgc3ksIHIgKiAxLjksIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5maWxsKCk7XG5cbiAgICAgIC8vIDQtcG9pbnQgc3RhciBzcGFya2xlXG4gICAgICBjdHguZmlsbFN0eWxlID0gJyNmZmZmZmYnO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCA4OyBpKyspIHtcbiAgICAgICAgY29uc3QgYSA9IChNYXRoLlBJIC8gNCkgKiBpICsgdCAqIDEuODtcbiAgICAgICAgY29uc3QgcmFkID0gaSAlIDIgPT09IDAgPyByICogMC43MiA6IHIgKiAwLjI0O1xuICAgICAgICBjb25zdCBweCA9IHN4ICsgTWF0aC5jb3MoYSkgKiByYWQ7XG4gICAgICAgIGNvbnN0IHB5ID0gc3kgKyBNYXRoLnNpbihhKSAqIHJhZDtcbiAgICAgICAgaWYgKGkgPT09IDApIGN0eC5tb3ZlVG8ocHgsIHB5KTtcbiAgICAgICAgZWxzZSBjdHgubGluZVRvKHB4LCBweSk7XG4gICAgICB9XG4gICAgICBjdHguY2xvc2VQYXRoKCk7XG4gICAgICBjdHguZmlsbCgpO1xuICAgIH1cbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3UGFydGljbGVzKFxuICAgIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELFxuICAgIG06IEdyaWRNZXRyaWNzLFxuICAgIHNpbTogU3luYXBzZVNpbXVsYXRpb24sXG4gICk6IHZvaWQge1xuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4Lmdsb2JhbENvbXBvc2l0ZU9wZXJhdGlvbiA9ICdsaWdodGVyJztcbiAgICBmb3IgKGNvbnN0IHAgb2Ygc2ltLnBhcnRpY2xlcykge1xuICAgICAgY29uc3Qgc3ggPSBtLm9yaWdpblggKyBwLnggKiBtLmNlbGxTaXplO1xuICAgICAgY29uc3Qgc3kgPSBtLm9yaWdpblkgKyBwLnkgKiBtLmNlbGxTaXplO1xuICAgICAgY3R4Lmdsb2JhbEFscGhhID0gcC5hbHBoYTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBwLmNvbG9yO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYyhzeCwgc3ksIHAucmFkaXVzLCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguZmlsbCgpO1xuICAgIH1cbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3RmxvYXRpbmdUZXh0cyhcbiAgICBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCxcbiAgICBtOiBHcmlkTWV0cmljcyxcbiAgICBzaW06IFN5bmFwc2VTaW11bGF0aW9uLFxuICApOiB2b2lkIHtcbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC5mb250ID0gJzcwMCAxM3B4IFwiQ2hha3JhIFBldGNoXCIsIHNhbnMtc2VyaWYnO1xuICAgIGN0eC50ZXh0QWxpZ24gPSAnY2VudGVyJztcbiAgICBmb3IgKGNvbnN0IGZ0IG9mIHNpbS5mbG9hdGluZ1RleHRzKSB7XG4gICAgICBjb25zdCBzeCA9IG0ub3JpZ2luWCArIGZ0LnggKiBtLmNlbGxTaXplO1xuICAgICAgY29uc3Qgc3kgPSBtLm9yaWdpblkgKyBmdC55ICogbS5jZWxsU2l6ZTtcbiAgICAgIGN0eC5nbG9iYWxBbHBoYSA9IE1hdGgubWluKDEsIChmdC5saWZlIC8gZnQubWF4TGlmZSkgKiAxLjQpO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDQsIDgsIDIyLCAwLjgpJztcbiAgICAgIGN0eC5maWxsVGV4dChmdC50ZXh0LCBzeCArIDEsIHN5ICsgMSk7XG4gICAgICBjdHguZmlsbFN0eWxlID0gZnQuY29sb3I7XG4gICAgICBjdHguZmlsbFRleHQoZnQudGV4dCwgc3gsIHN5KTtcbiAgICB9XG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgcm91bmRSZWN0KFxuICAgIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELFxuICAgIHg6IG51bWJlcixcbiAgICB5OiBudW1iZXIsXG4gICAgdzogbnVtYmVyLFxuICAgIGg6IG51bWJlcixcbiAgICByOiBudW1iZXIsXG4gICk6IHZvaWQge1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgubW92ZVRvKHggKyByLCB5KTtcbiAgICBjdHguYXJjVG8oeCArIHcsIHksIHggKyB3LCB5ICsgaCwgcik7XG4gICAgY3R4LmFyY1RvKHggKyB3LCB5ICsgaCwgeCwgeSArIGgsIHIpO1xuICAgIGN0eC5hcmNUbyh4LCB5ICsgaCwgeCwgeSwgcik7XG4gICAgY3R4LmFyY1RvKHgsIHksIHggKyB3LCB5LCByKTtcbiAgICBjdHguY2xvc2VQYXRoKCk7XG4gIH1cbn1cbiIsICJpbXBvcnQgeyBsb2FkU3RhdGUsIHNhdmVTdGF0ZSwgcmVnaXN0ZXJBdXRvU2F2ZSB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuaW1wb3J0IHsgTEVWRUxTIH0gZnJvbSAnLi9sZXZlbHMnO1xuaW1wb3J0IHsgU291bmRFbmdpbmUgfSBmcm9tICcuL2F1ZGlvJztcbmltcG9ydCB7IFN5bmFwc2VTaW11bGF0aW9uIH0gZnJvbSAnLi9zaW11bGF0aW9uJztcbmltcG9ydCB7IE5ldXJhbFJlbmRlcmVyIH0gZnJvbSAnLi9yZW5kZXJlcic7XG5pbXBvcnQgeyBTYXZlRGF0YSwgVG9vbE1vZGUgfSBmcm9tICcuL3R5cGVzJztcblxuY29uc3QgREVGQVVMVF9TQVZFOiBTYXZlRGF0YSA9IHtcbiAgaGlnaFNjb3JlOiAwLFxuICB1bmxvY2tlZExldmVsOiAwLFxuICBtdXRlZDogZmFsc2UsXG59O1xuXG5hc3luYyBmdW5jdGlvbiBib290c3RyYXAoKTogUHJvbWlzZTx2b2lkPiB7XG4gIC8vIFdhaXQgZm9yIGxvY2FsIE9GTCBmb250cyB0byBsb2FkIGJlZm9yZSBmaXJzdCBjYW52YXMgdGV4dCBkcmF3XG4gIGlmIChkb2N1bWVudC5mb250cyAmJiBkb2N1bWVudC5mb250cy5yZWFkeSkge1xuICAgIGF3YWl0IGRvY3VtZW50LmZvbnRzLnJlYWR5LmNhdGNoKCgpID0+IHt9KTtcbiAgfVxuXG4gIGNvbnN0IGNhbnZhcyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdnYW1lLWNhbnZhcycpIGFzIEhUTUxDYW52YXNFbGVtZW50O1xuICBjb25zdCBjdHggPSBjYW52YXMuZ2V0Q29udGV4dCgnMmQnKSE7XG5cbiAgLy8gRE9NIGVsZW1lbnRzXG4gIGNvbnN0IGh1ZEVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZCcpITtcbiAgY29uc3QgdGl0bGVPdmVybGF5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RpdGxlLW92ZXJsYXknKSE7XG4gIGNvbnN0IHJlc3VsdE92ZXJsYXkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncmVzdWx0LW92ZXJsYXknKSE7XG5cbiAgY29uc3QgaHVkTGV2ZWxOYW1lID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1sZXZlbC1uYW1lJykhO1xuICBjb25zdCBodWRMZXZlbE51bSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtbGV2ZWwtbnVtJykhO1xuICBjb25zdCBodWRFbmVyZ3kgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWVuZXJneScpITtcbiAgY29uc3QgaHVkRW5ncmFtcyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtZW5ncmFtcycpITtcbiAgY29uc3QgaHVkSW50ZWdyaXR5QmFyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1pbnRlZ3JpdHktYmFyJykhO1xuICBjb25zdCBodWRJbnRlZ3JpdHlWYWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWludGVncml0eS12YWwnKSE7XG4gIGNvbnN0IGh1ZFNjb3JlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1zY29yZScpITtcbiAgY29uc3QgaGludEJhciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdoaW50LWJhcicpITtcblxuICBjb25zdCBidG5TdGFydCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tc3RhcnQnKSE7XG4gIGNvbnN0IGJ0bk11dGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLW11dGUnKSE7XG4gIGNvbnN0IGJ0blJlc3RhcnQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXJlc3RhcnQnKSE7XG4gIGNvbnN0IGJ0bkZpcmVQdWxzZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tZmlyZS1wdWxzZScpITtcbiAgY29uc3QgdG9vbEJ1dHRvbnMgPSBBcnJheS5mcm9tKGRvY3VtZW50LnF1ZXJ5U2VsZWN0b3JBbGw8SFRNTEJ1dHRvbkVsZW1lbnQ+KCcudG9vbC1idG4nKSk7XG5cbiAgY29uc3QgcmVzdWx0RXllYnJvdyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdyZXN1bHQtZXllYnJvdycpITtcbiAgY29uc3QgcmVzdWx0VGl0bGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncmVzdWx0LXRpdGxlJykhO1xuICBjb25zdCByZXN1bHREZXNjID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3Jlc3VsdC1kZXNjJykhO1xuICBjb25zdCByZXN1bHRTY29yZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdyZXN1bHQtc2NvcmUnKSE7XG4gIGNvbnN0IHJlc3VsdEJlc3QgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncmVzdWx0LWJlc3QnKSE7XG4gIGNvbnN0IHJlc3VsdFN0YWJpbGl0eSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdyZXN1bHQtc3RhYmlsaXR5JykhO1xuICBjb25zdCBidG5SZXN1bHRBY3Rpb24gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXJlc3VsdC1hY3Rpb24nKSE7XG5cbiAgLy8gRGV2aWNlLWF3YXJlIGNvbnRyb2wgcHJvbXB0XG4gIGNvbnN0IGlzQ29hcnNlID0gd2luZG93Lm1hdGNoTWVkaWEoJyhwb2ludGVyOiBjb2Fyc2UpJykubWF0Y2hlcztcbiAgaWYgKGlzQ29hcnNlKSB7XG4gICAgaGludEJhci50ZXh0Q29udGVudCA9ICdUYXAgbm9kZXMgdG8gcm90YXRlIG9yIHdlYXZlIFx1MDBCNyBUYXAgQ3VlIG9yIEZpcmUgUHVsc2UgdG8gcmVpbmZvcmNlJztcbiAgfVxuXG4gIC8vIEh5ZHJhdGUgcGVyc2lzdGVudCBzYXZlIGRhdGFcbiAgY29uc3QgbG9hZGVkU2F2ZSA9IGF3YWl0IGxvYWRTdGF0ZTxTYXZlRGF0YT4oJ3N5bmFwc2Vfd2VhdmVyX3NhdmUnLCBERUZBVUxUX1NBVkUpO1xuICBjb25zdCBzYXZlRGF0YTogU2F2ZURhdGEgPSB7XG4gICAgaGlnaFNjb3JlOiBOdW1iZXIuaXNGaW5pdGUobG9hZGVkU2F2ZT8uaGlnaFNjb3JlKSA/IGxvYWRlZFNhdmUuaGlnaFNjb3JlIDogMCxcbiAgICB1bmxvY2tlZExldmVsOiBOdW1iZXIuaXNGaW5pdGUobG9hZGVkU2F2ZT8udW5sb2NrZWRMZXZlbCkgPyBsb2FkZWRTYXZlLnVubG9ja2VkTGV2ZWwgOiAwLFxuICAgIG11dGVkOiBCb29sZWFuKGxvYWRlZFNhdmU/Lm11dGVkKSxcbiAgfTtcblxuICBjb25zdCBzb3VuZCA9IG5ldyBTb3VuZEVuZ2luZShzYXZlRGF0YS5tdXRlZCk7XG4gIGNvbnN0IHJlbmRlcmVyID0gbmV3IE5ldXJhbFJlbmRlcmVyKCk7XG5cbiAgbGV0IHNpbTogU3luYXBzZVNpbXVsYXRpb247XG5cbiAgY29uc3QgdXBkYXRlTXV0ZUxhYmVsID0gKCk6IHZvaWQgPT4ge1xuICAgIGJ0bk11dGUudGV4dENvbnRlbnQgPSBzb3VuZC5pc011dGVkKCkgPyAnU0ZYIE9GRicgOiAnU0ZYIE9OJztcbiAgfTtcblxuICBjb25zdCBzeW5jSHVkQW5kT3ZlcmxheXMgPSAoKTogdm9pZCA9PiB7XG4gICAgaWYgKCFzaW0pIHJldHVybjtcbiAgICBjb25zdCBhbmNob3JzID0gc2ltLmdldEFuY2hvckNvdW50cygpO1xuICAgIGh1ZExldmVsTmFtZS50ZXh0Q29udGVudCA9IHNpbS5sZXZlbC5uYW1lO1xuICAgIGh1ZExldmVsTnVtLnRleHRDb250ZW50ID0gYCR7c2ltLmxldmVsSW5kZXggKyAxfSAvICR7TEVWRUxTLmxlbmd0aH1gO1xuICAgIGh1ZEVuZXJneS50ZXh0Q29udGVudCA9IFN0cmluZyhNYXRoLmZsb29yKHNpbS5lbmVyZ3kpKTtcbiAgICBodWRFbmdyYW1zLnRleHRDb250ZW50ID0gYCR7YW5jaG9ycy5jb25zb2xpZGF0ZWR9IC8gJHthbmNob3JzLnRvdGFsfWA7XG4gICAgY29uc3QgaW50ZWcgPSBNYXRoLnJvdW5kKHNpbS5pbnRlZ3JpdHkpO1xuICAgIGh1ZEludGVncml0eVZhbC50ZXh0Q29udGVudCA9IGAke2ludGVnfSVgO1xuICAgIGh1ZEludGVncml0eUJhci5zdHlsZS53aWR0aCA9IGAke2ludGVnfSVgO1xuICAgIGh1ZEludGVncml0eUJhci5jbGFzc0xpc3QudG9nZ2xlKCdpbnRlZ3JpdHktbG93JywgaW50ZWcgPCAzNSk7XG4gICAgaHVkSW50ZWdyaXR5VmFsLmNsYXNzTGlzdC50b2dnbGUoJ2Rhbmdlci10ZXh0JywgaW50ZWcgPCAzNSk7XG4gICAgaHVkU2NvcmUudGV4dENvbnRlbnQgPSBTdHJpbmcoc2ltLnNjb3JlKTtcblxuICAgIGNvbnN0IGlzVGl0bGUgPSBzaW0uc2NyZWVuID09PSAndGl0bGUnO1xuICAgIGNvbnN0IGlzUGxheWluZyA9IHNpbS5zY3JlZW4gPT09ICdwbGF5aW5nJztcbiAgICBodWRFbC5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCBpc1RpdGxlKTtcbiAgICB0aXRsZU92ZXJsYXkuY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgIWlzVGl0bGUpO1xuICAgIHJlc3VsdE92ZXJsYXkuY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgaXNUaXRsZSB8fCBpc1BsYXlpbmcpO1xuXG4gICAgaWYgKHNpbS5zY3JlZW4gPT09ICdsZXZlbF9jbGVhcicpIHtcbiAgICAgIHJlc3VsdEV5ZWJyb3cudGV4dENvbnRlbnQgPSBgQ2lyY3VpdCAke3NpbS5sZXZlbEluZGV4ICsgMX0gQ29uc29saWRhdGVkYDtcbiAgICAgIHJlc3VsdFRpdGxlLnRleHRDb250ZW50ID0gJ0VOR1JBTSBMT0NLRUQnO1xuICAgICAgcmVzdWx0RGVzYy50ZXh0Q29udGVudCA9IGBZb3Ugc3RhYmlsaXplZCBcIiR7c2ltLmxldmVsLm5hbWV9XCIgaW50byBsb25nLXRlcm0gY29ydGljYWwgbWVtb3J5LmA7XG4gICAgICBidG5SZXN1bHRBY3Rpb24udGV4dENvbnRlbnQgPSAnTmV4dCBDaXJjdWl0JztcbiAgICB9IGVsc2UgaWYgKHNpbS5zY3JlZW4gPT09ICd2aWN0b3J5Jykge1xuICAgICAgcmVzdWx0RXllYnJvdy50ZXh0Q29udGVudCA9ICdNZW1vcnkgUGFsYWNlIENvbXBsZXRlJztcbiAgICAgIHJlc3VsdFRpdGxlLnRleHRDb250ZW50ID0gJ01JTkQgQVJDSElURUNUJztcbiAgICAgIHJlc3VsdERlc2MudGV4dENvbnRlbnQgPSAnRXZlcnkgbmV1cmFsIGVuZ3JhbSBhY3Jvc3MgYWxsIGZpdmUgY2lyY3VpdHMgaXMgcGVybWFuZW50bHkgbXllbGluYXRlZC4nO1xuICAgICAgYnRuUmVzdWx0QWN0aW9uLnRleHRDb250ZW50ID0gJ1BsYXkgQWdhaW4nO1xuICAgIH0gZWxzZSBpZiAoc2ltLnNjcmVlbiA9PT0gJ2dhbWVvdmVyJykge1xuICAgICAgcmVzdWx0RXllYnJvdy50ZXh0Q29udGVudCA9ICdTeW5hcHRpYyBEcmlmdCBPdmVyd2hlbG1lZCc7XG4gICAgICByZXN1bHRUaXRsZS50ZXh0Q29udGVudCA9ICdNRU1PUlkgRkFERUQnO1xuICAgICAgcmVzdWx0RGVzYy50ZXh0Q29udGVudCA9ICdQYXRod2F5cyBkZWNheWVkIGJlZm9yZSBjb25zb2xpZGF0aW9uLiBGaXJlIHNwYWNlZCByZWNhbGwgcHVsc2VzIHRvIGtlZXAgZW5ncmFtcyBhbGl2ZS4nO1xuICAgICAgYnRuUmVzdWx0QWN0aW9uLnRleHRDb250ZW50ID0gJ1JldHJ5IENpcmN1aXQnO1xuICAgIH1cblxuICAgIHJlc3VsdFNjb3JlLnRleHRDb250ZW50ID0gU3RyaW5nKHNpbS5zY29yZSk7XG4gICAgcmVzdWx0QmVzdC50ZXh0Q29udGVudCA9IFN0cmluZyhzaW0uYmVzdFNjb3JlKTtcbiAgICByZXN1bHRTdGFiaWxpdHkudGV4dENvbnRlbnQgPSBgJHtpbnRlZ30lYDtcblxuICAgIC8vIFN5bmMgd2luZG93LmdhbWUgc3RhdGUgc25hcHNob3RcbiAgICBpZiAod2luZG93LmdhbWUpIHtcbiAgICAgIHdpbmRvdy5nYW1lLnN0YXRlLnNjcmVlbiA9IHNpbS5zY3JlZW47XG4gICAgICB3aW5kb3cuZ2FtZS5zdGF0ZS5zY29yZSA9IHNpbS5zY29yZTtcbiAgICAgIHdpbmRvdy5nYW1lLnN0YXRlLmxpdmVzID0gTWF0aC5tYXgoMCwgTWF0aC5jZWlsKHNpbS5pbnRlZ3JpdHkgLyAzNCkpO1xuICAgICAgd2luZG93LmdhbWUuc3RhdGUubGV2ZWwgPSBzaW0ubGV2ZWxJbmRleCArIDE7XG4gICAgICB3aW5kb3cuZ2FtZS5zdGF0ZS5sZXZlbE5hbWUgPSBzaW0ubGV2ZWwubmFtZTtcbiAgICAgIHdpbmRvdy5nYW1lLnN0YXRlLmVuZXJneSA9IE1hdGguZmxvb3Ioc2ltLmVuZXJneSk7XG4gICAgICB3aW5kb3cuZ2FtZS5zdGF0ZS5pbnRlZ3JpdHkgPSBNYXRoLnJvdW5kKHNpbS5pbnRlZ3JpdHkpO1xuICAgICAgd2luZG93LmdhbWUuc3RhdGUuY29uc29saWRhdGVkQW5jaG9ycyA9IGFuY2hvcnMuY29uc29saWRhdGVkO1xuICAgICAgd2luZG93LmdhbWUuc3RhdGUudG90YWxBbmNob3JzID0gYW5jaG9ycy50b3RhbDtcbiAgICAgIHdpbmRvdy5nYW1lLnN0YXRlLmFjdGl2ZVB1bHNlcyA9IHNpbS5wdWxzZXMubGVuZ3RoO1xuICAgICAgd2luZG93LmdhbWUuc3RhdGUuZHJlYW1FY2hvZXMgPSBzaW0uZHJlYW1FY2hvZXMubGVuZ3RoO1xuICAgICAgd2luZG93LmdhbWUuc3RhdGUuc2Vuc29yeVNwYXJrcyA9IHNpbS5zcGFya3MubGVuZ3RoO1xuICAgIH1cbiAgfTtcblxuICBjb25zdCBwZXJzaXN0UHJvZ3Jlc3MgPSAoKTogdm9pZCA9PiB7XG4gICAgc2F2ZURhdGEuaGlnaFNjb3JlID0gTWF0aC5tYXgoc2F2ZURhdGEuaGlnaFNjb3JlLCBzaW0uYmVzdFNjb3JlKTtcbiAgICBzYXZlRGF0YS51bmxvY2tlZExldmVsID0gTWF0aC5tYXgoc2F2ZURhdGEudW5sb2NrZWRMZXZlbCwgc2ltLmxldmVsSW5kZXgpO1xuICAgIHNhdmVEYXRhLm11dGVkID0gc291bmQuaXNNdXRlZCgpO1xuICAgIHZvaWQgc2F2ZVN0YXRlKCdzeW5hcHNlX3dlYXZlcl9zYXZlJywgc2F2ZURhdGEpO1xuICB9O1xuXG4gIHNpbSA9IG5ldyBTeW5hcHNlU2ltdWxhdGlvbihzb3VuZCwge1xuICAgIG9uU3RhdGVDaGFuZ2U6IHN5bmNIdWRBbmRPdmVybGF5cyxcbiAgICBvbkxldmVsQ2xlYXI6ICgpID0+IHtcbiAgICAgIHBlcnNpc3RQcm9ncmVzcygpO1xuICAgICAgc3luY0h1ZEFuZE92ZXJsYXlzKCk7XG4gICAgfSxcbiAgICBvblZpY3Rvcnk6ICgpID0+IHtcbiAgICAgIHBlcnNpc3RQcm9ncmVzcygpO1xuICAgICAgc3luY0h1ZEFuZE92ZXJsYXlzKCk7XG4gICAgfSxcbiAgICBvbkdhbWVPdmVyOiAoKSA9PiB7XG4gICAgICBwZXJzaXN0UHJvZ3Jlc3MoKTtcbiAgICAgIHN5bmNIdWRBbmRPdmVybGF5cygpO1xuICAgIH0sXG4gIH0pO1xuICBzaW0uYmVzdFNjb3JlID0gc2F2ZURhdGEuaGlnaFNjb3JlO1xuXG4gIC8vIFBlcmlvZGljICYgdGFiLWNsb3NlIGF1dG9zYXZlXG4gIHJlZ2lzdGVyQXV0b1NhdmUoXG4gICAgKCkgPT4gKHtcbiAgICAgIHN5bmFwc2Vfd2VhdmVyX3NhdmU6IHtcbiAgICAgICAgaGlnaFNjb3JlOiBNYXRoLm1heChzYXZlRGF0YS5oaWdoU2NvcmUsIHNpbS5iZXN0U2NvcmUpLFxuICAgICAgICB1bmxvY2tlZExldmVsOiBNYXRoLm1heChzYXZlRGF0YS51bmxvY2tlZExldmVsLCBzaW0ubGV2ZWxJbmRleCksXG4gICAgICAgIG11dGVkOiBzb3VuZC5pc011dGVkKCksXG4gICAgICB9LFxuICAgIH0pLFxuICAgIHsgaW50ZXJ2YWxNczogMTIwMDAgfSxcbiAgKTtcblxuICAvLyBDYW52YXMgcmVzcG9uc2l2ZSBzaXppbmdcbiAgbGV0IHZpZXdXID0gd2luZG93LmlubmVyV2lkdGg7XG4gIGxldCB2aWV3SCA9IHdpbmRvdy5pbm5lckhlaWdodDtcblxuICBjb25zdCBoYW5kbGVSZXNpemUgPSAoKTogdm9pZCA9PiB7XG4gICAgdmlld1cgPSB3aW5kb3cuaW5uZXJXaWR0aDtcbiAgICB2aWV3SCA9IHdpbmRvdy5pbm5lckhlaWdodDtcbiAgICBjb25zdCBkcHIgPSBNYXRoLm1pbih3aW5kb3cuZGV2aWNlUGl4ZWxSYXRpbyB8fCAxLCAyKTtcbiAgICBjYW52YXMud2lkdGggPSBNYXRoLmZsb29yKHZpZXdXICogZHByKTtcbiAgICBjYW52YXMuaGVpZ2h0ID0gTWF0aC5mbG9vcih2aWV3SCAqIGRwcik7XG4gICAgY3R4LnNldFRyYW5zZm9ybShkcHIsIDAsIDAsIGRwciwgMCwgMCk7XG4gIH07XG5cbiAgaGFuZGxlUmVzaXplKCk7XG4gIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdyZXNpemUnLCBoYW5kbGVSZXNpemUpO1xuXG4gIC8vIEZpcnN0LWdlc3R1cmUgYXVkaW8gdW5sb2NrXG4gIGNvbnN0IHVubG9ja0F1ZGlvID0gKCk6IHZvaWQgPT4ge1xuICAgIHZvaWQgc291bmQuaW5pdEFuZFVubG9jaygpO1xuICB9O1xuXG4gIC8vIFRvb2wgc2VsZWN0aW9uXG4gIGNvbnN0IHNldFRvb2wgPSAodG9vbDogVG9vbE1vZGUpOiB2b2lkID0+IHtcbiAgICBzaW0udG9vbCA9IHRvb2w7XG4gICAgZm9yIChjb25zdCBidG4gb2YgdG9vbEJ1dHRvbnMpIHtcbiAgICAgIGJ0bi5jbGFzc0xpc3QudG9nZ2xlKCdhY3RpdmUnLCBidG4uZGF0YXNldC50b29sID09PSB0b29sKTtcbiAgICB9XG4gICAgc291bmQucGxheUNsaWNrKCk7XG4gIH07XG5cbiAgZm9yIChjb25zdCBidG4gb2YgdG9vbEJ1dHRvbnMpIHtcbiAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoZSkgPT4ge1xuICAgICAgZS5zdG9wUHJvcGFnYXRpb24oKTtcbiAgICAgIHVubG9ja0F1ZGlvKCk7XG4gICAgICBjb25zdCB0ID0gYnRuLmRhdGFzZXQudG9vbCBhcyBUb29sTW9kZSB8IHVuZGVmaW5lZDtcbiAgICAgIGlmICh0KSBzZXRUb29sKHQpO1xuICAgIH0pO1xuICB9XG5cbiAgYnRuU3RhcnQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgdW5sb2NrQXVkaW8oKTtcbiAgICBzaW0uc3RhcnRHYW1lKCk7XG4gIH0pO1xuXG4gIGJ0bk11dGUuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgdW5sb2NrQXVkaW8oKTtcbiAgICBzb3VuZC50b2dnbGVNdXRlKCk7XG4gICAgdXBkYXRlTXV0ZUxhYmVsKCk7XG4gICAgcGVyc2lzdFByb2dyZXNzKCk7XG4gIH0pO1xuXG4gIGJ0blJlc3RhcnQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgdW5sb2NrQXVkaW8oKTtcbiAgICBzaW0ucmVzdGFydExldmVsKCk7XG4gIH0pO1xuXG4gIGJ0bkZpcmVQdWxzZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICB1bmxvY2tBdWRpbygpO1xuICAgIHNpbS5maXJlUmV0cmlldmFsUHVsc2UoKTtcbiAgfSk7XG5cbiAgYnRuUmVzdWx0QWN0aW9uLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgIHVubG9ja0F1ZGlvKCk7XG4gICAgaWYgKHNpbS5zY3JlZW4gPT09ICdsZXZlbF9jbGVhcicgfHwgc2ltLnNjcmVlbiA9PT0gJ3ZpY3RvcnknKSB7XG4gICAgICBzaW0ubmV4dExldmVsKCk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHNpbS5yZXN0YXJ0TGV2ZWwoKTtcbiAgICB9XG4gIH0pO1xuXG4gIC8vIENhbnZhcyBwb2ludGVyIGludGVyYWN0aW9uXG4gIGNhbnZhcy5hZGRFdmVudExpc3RlbmVyKCdjb250ZXh0bWVudScsIChlKSA9PiBlLnByZXZlbnREZWZhdWx0KCkpO1xuXG4gIGNhbnZhcy5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVybW92ZScsIChlKSA9PiB7XG4gICAgY29uc3QgcmVjdCA9IGNhbnZhcy5nZXRCb3VuZGluZ0NsaWVudFJlY3QoKTtcbiAgICBjb25zdCBwb3MgPSByZW5kZXJlci5zY3JlZW5Ub0dyaWQoZS5jbGllbnRYIC0gcmVjdC5sZWZ0LCBlLmNsaWVudFkgLSByZWN0LnRvcCk7XG4gICAgaWYgKFxuICAgICAgcG9zLmNvbCA+PSAwICYmXG4gICAgICBwb3MuY29sIDwgc2ltLmxldmVsLmNvbHMgJiZcbiAgICAgIHBvcy5yb3cgPj0gMCAmJlxuICAgICAgcG9zLnJvdyA8IHNpbS5sZXZlbC5yb3dzXG4gICAgKSB7XG4gICAgICBzaW0uaG92ZXJDZWxsID0geyBjb2w6IHBvcy5jb2wsIHJvdzogcG9zLnJvdyB9O1xuICAgIH0gZWxzZSB7XG4gICAgICBzaW0uaG92ZXJDZWxsID0gbnVsbDtcbiAgICB9XG4gIH0pO1xuXG4gIGNhbnZhcy5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVybGVhdmUnLCAoKSA9PiB7XG4gICAgc2ltLmhvdmVyQ2VsbCA9IG51bGw7XG4gIH0pO1xuXG4gIGNhbnZhcy5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIChlKSA9PiB7XG4gICAgdW5sb2NrQXVkaW8oKTtcbiAgICBpZiAoc2ltLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG5cbiAgICBjb25zdCByZWN0ID0gY2FudmFzLmdldEJvdW5kaW5nQ2xpZW50UmVjdCgpO1xuICAgIGNvbnN0IHBvcyA9IHJlbmRlcmVyLnNjcmVlblRvR3JpZChlLmNsaWVudFggLSByZWN0LmxlZnQsIGUuY2xpZW50WSAtIHJlY3QudG9wKTtcblxuICAgIC8vIENoZWNrIGRyaWZ0aW5nIHNlbnNvcnkgc3BhcmtzIGZpcnN0IChnZW5lcm91cyB0YXAgcmFkaXVzISlcbiAgICBpZiAoZS5idXR0b24gPT09IDAgJiYgc2ltLnRyeUNvbGxlY3RTcGFya0F0KHBvcy5neCwgcG9zLmd5KSkge1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGlmIChcbiAgICAgIHBvcy5jb2wgPj0gMCAmJlxuICAgICAgcG9zLmNvbCA8IHNpbS5sZXZlbC5jb2xzICYmXG4gICAgICBwb3Mucm93ID49IDAgJiZcbiAgICAgIHBvcy5yb3cgPCBzaW0ubGV2ZWwucm93c1xuICAgICkge1xuICAgICAgc2ltLmludGVyYWN0Q2VsbChwb3MuY29sLCBwb3Mucm93LCBlLmJ1dHRvbiA9PT0gMik7XG4gICAgfVxuICB9KTtcblxuICAvLyBLZXlib2FyZCBzaG9ydGN1dHNcbiAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCAoZSkgPT4ge1xuICAgIHVubG9ja0F1ZGlvKCk7XG4gICAgaWYgKGUuY29kZSA9PT0gJ1NwYWNlJyB8fCBlLmNvZGUgPT09ICdFbnRlcicpIHtcbiAgICAgIGlmIChzaW0uc2NyZWVuID09PSAndGl0bGUnKSB7XG4gICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgc2ltLnN0YXJ0R2FtZSgpO1xuICAgICAgfSBlbHNlIGlmIChzaW0uc2NyZWVuID09PSAncGxheWluZycpIHtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICBzaW0uZmlyZVJldHJpZXZhbFB1bHNlKCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIGlmIChzaW0uc2NyZWVuID09PSAnbGV2ZWxfY2xlYXInIHx8IHNpbS5zY3JlZW4gPT09ICd2aWN0b3J5Jykge1xuICAgICAgICAgIHNpbS5uZXh0TGV2ZWwoKTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICBzaW0ucmVzdGFydExldmVsKCk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBpZiAoc2ltLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG5cbiAgICBpZiAoZS5rZXkgPT09ICcxJykgc2V0VG9vbCgnYXV0bycpO1xuICAgIGVsc2UgaWYgKGUua2V5ID09PSAnMicpIHNldFRvb2woJ3N0cmFpZ2h0Jyk7XG4gICAgZWxzZSBpZiAoZS5rZXkgPT09ICczJykgc2V0VG9vbCgnZWxib3cnKTtcbiAgICBlbHNlIGlmIChlLmtleSA9PT0gJzQnKSBzZXRUb29sKCd0ZWUnKTtcbiAgICBlbHNlIGlmIChlLmtleSA9PT0gJzUnKSBzZXRUb29sKCdjcm9zcycpO1xuICAgIGVsc2UgaWYgKGUua2V5ID09PSAnNicpIHNldFRvb2woJ3BydW5lJyk7XG4gICAgZWxzZSBpZiAoZS5rZXkgPT09ICdyJyB8fCBlLmtleSA9PT0gJ1InKSBzaW0ucmVzdGFydExldmVsKCk7XG4gICAgZWxzZSBpZiAoZS5rZXkgPT09ICdtJyB8fCBlLmtleSA9PT0gJ00nKSB7XG4gICAgICBzb3VuZC50b2dnbGVNdXRlKCk7XG4gICAgICB1cGRhdGVNdXRlTGFiZWwoKTtcbiAgICAgIHBlcnNpc3RQcm9ncmVzcygpO1xuICAgIH1cbiAgfSk7XG5cbiAgLy8gRXhwb3NlIGRldGVybWluaXN0aWMgd2luZG93LmdhbWUgaGFuZGxlXG4gIHdpbmRvdy5nYW1lID0ge1xuICAgIHN0YXRlOiB7XG4gICAgICBzY3JlZW46IHNpbS5zY3JlZW4sXG4gICAgICBzY29yZTogc2ltLnNjb3JlLFxuICAgICAgbGl2ZXM6IDMsXG4gICAgICBsZXZlbDogc2ltLmxldmVsSW5kZXggKyAxLFxuICAgICAgbGV2ZWxOYW1lOiBzaW0ubGV2ZWwubmFtZSxcbiAgICAgIGVuZXJneTogc2ltLmVuZXJneSxcbiAgICAgIGludGVncml0eTogc2ltLmludGVncml0eSxcbiAgICAgIGNvbnNvbGlkYXRlZEFuY2hvcnM6IDAsXG4gICAgICB0b3RhbEFuY2hvcnM6IDEsXG4gICAgICBhY3RpdmVQdWxzZXM6IDAsXG4gICAgICBkcmVhbUVjaG9lczogMCxcbiAgICAgIHNlbnNvcnlTcGFya3M6IHNpbS5zcGFya3MubGVuZ3RoLFxuICAgICAgcGxheWVyOiB7IHg6IDAsIHk6IDAgfSxcbiAgICB9LFxuICAgIHNpbShzZWNvbmRzOiBudW1iZXIpOiB2b2lkIHtcbiAgICAgIGNvbnN0IHN0ZXBzID0gTWF0aC5tYXgoMSwgTWF0aC5jZWlsKHNlY29uZHMgLyAoMSAvIDYwKSkpO1xuICAgICAgY29uc3QgZHQgPSBzZWNvbmRzIC8gc3RlcHM7XG4gICAgICBmb3IgKGxldCBpID0gMDsgaSA8IHN0ZXBzOyBpKyspIHtcbiAgICAgICAgc2ltLnN0ZXAoZHQpO1xuICAgICAgfVxuICAgICAgc3luY0h1ZEFuZE92ZXJsYXlzKCk7XG4gICAgICByZW5kZXJlci5yZW5kZXIoY3R4LCB2aWV3Vywgdmlld0gsIHNpbSk7XG4gICAgfSxcbiAgICBwYXVzZSgpOiB2b2lkIHtcbiAgICAgIHNpbS5wYXVzZWQgPSB0cnVlO1xuICAgIH0sXG4gICAgcmVzdW1lKCk6IHZvaWQge1xuICAgICAgc2ltLnBhdXNlZCA9IGZhbHNlO1xuICAgIH0sXG4gICAgc3RhcnRHYW1lKCk6IHZvaWQge1xuICAgICAgc2ltLnN0YXJ0R2FtZSgpO1xuICAgIH0sXG4gICAgZmlyZVB1bHNlKCk6IHZvaWQge1xuICAgICAgc2ltLmZpcmVSZXRyaWV2YWxQdWxzZSgpO1xuICAgIH0sXG4gICAgbG9hZExldmVsKGluZGV4OiBudW1iZXIpOiB2b2lkIHtcbiAgICAgIHNpbS5sb2FkTGV2ZWwoaW5kZXgsIHRydWUpO1xuICAgIH0sXG4gIH07XG5cbiAgdXBkYXRlTXV0ZUxhYmVsKCk7XG4gIHN5bmNIdWRBbmRPdmVybGF5cygpO1xuXG4gIC8vIE1haW4gYW5pbWF0aW9uIGxvb3BcbiAgbGV0IGxhc3RUaW1lID0gcGVyZm9ybWFuY2Uubm93KCk7XG4gIGNvbnN0IGxvb3AgPSAobm93OiBudW1iZXIpOiB2b2lkID0+IHtcbiAgICBjb25zdCBkdCA9IE1hdGgubWluKChub3cgLSBsYXN0VGltZSkgLyAxMDAwLCAwLjA1KTtcbiAgICBsYXN0VGltZSA9IG5vdztcblxuICAgIHNpbS5zdGVwKGR0KTtcbiAgICAvLyBLZWVwIEhVRCBpbnRlZ3JpdHkvZW5lcmd5IGJhciBzbW9vdGhseSB1cGRhdGVkXG4gICAgaWYgKHNpbS5zY3JlZW4gPT09ICdwbGF5aW5nJykge1xuICAgICAgY29uc3QgaW50ZWcgPSBNYXRoLnJvdW5kKHNpbS5pbnRlZ3JpdHkpO1xuICAgICAgaHVkSW50ZWdyaXR5VmFsLnRleHRDb250ZW50ID0gYCR7aW50ZWd9JWA7XG4gICAgICBodWRJbnRlZ3JpdHlCYXIuc3R5bGUud2lkdGggPSBgJHtpbnRlZ30lYDtcbiAgICAgIGh1ZEludGVncml0eUJhci5jbGFzc0xpc3QudG9nZ2xlKCdpbnRlZ3JpdHktbG93JywgaW50ZWcgPCAzNSk7XG4gICAgICBodWRJbnRlZ3JpdHlWYWwuY2xhc3NMaXN0LnRvZ2dsZSgnZGFuZ2VyLXRleHQnLCBpbnRlZyA8IDM1KTtcbiAgICAgIGlmICh3aW5kb3cuZ2FtZSkge1xuICAgICAgICB3aW5kb3cuZ2FtZS5zdGF0ZS5pbnRlZ3JpdHkgPSBpbnRlZztcbiAgICAgICAgd2luZG93LmdhbWUuc3RhdGUuZW5lcmd5ID0gTWF0aC5mbG9vcihzaW0uZW5lcmd5KTtcbiAgICAgICAgd2luZG93LmdhbWUuc3RhdGUuYWN0aXZlUHVsc2VzID0gc2ltLnB1bHNlcy5sZW5ndGg7XG4gICAgICAgIHdpbmRvdy5nYW1lLnN0YXRlLmRyZWFtRWNob2VzID0gc2ltLmRyZWFtRWNob2VzLmxlbmd0aDtcbiAgICAgICAgd2luZG93LmdhbWUuc3RhdGUuc2Vuc29yeVNwYXJrcyA9IHNpbS5zcGFya3MubGVuZ3RoO1xuICAgICAgfVxuICAgIH1cblxuICAgIHJlbmRlcmVyLnJlbmRlcihjdHgsIHZpZXdXLCB2aWV3SCwgc2ltKTtcbiAgICByZXF1ZXN0QW5pbWF0aW9uRnJhbWUobG9vcCk7XG4gIH07XG5cbiAgcmVxdWVzdEFuaW1hdGlvbkZyYW1lKGxvb3ApO1xufVxuXG52b2lkIGJvb3RzdHJhcCgpO1xuIl0sCiAgIm1hcHBpbmdzIjogIjs7QUE0REEsTUFBTSwwQkFBMEI7QUFHaEMsTUFBTSxtQkFBbUIsb0JBQUksUUFBMkI7QUFFeEQsV0FBUyxnQkFBOEM7QUFDckQsV0FBUSxXQUErQztBQUFBLEVBQ3pEO0FBRUEsV0FBUyxnQkFDUCxTQUNBLElBQ1k7QUFDWixRQUFJLGlCQUFpQixJQUFJLE9BQU8sR0FBRztBQUNqQyxhQUFPLFFBQVEsT0FBTyxJQUFJLE1BQU0sd0JBQXdCLENBQUM7QUFBQSxJQUMzRDtBQUNBLFdBQU8sSUFBSSxRQUFXLENBQUMsU0FBUyxXQUFXO0FBQ3pDLFVBQUksVUFBVTtBQUNkLFlBQU0sUUFBUSxXQUFXLE1BQU07QUFDN0IsWUFBSSxRQUFTO0FBQ2Isa0JBQVU7QUFDVix5QkFBaUIsSUFBSSxPQUFPO0FBQzVCLGdCQUFRO0FBQUEsVUFDTjtBQUFBLFFBQ0Y7QUFDQSxlQUFPLElBQUksTUFBTSx3QkFBd0IsQ0FBQztBQUFBLE1BQzVDLEdBQUcsdUJBQXVCO0FBRTFCLGNBQVEsUUFBUSxFQUNiLEtBQUssRUFBRSxFQUNQO0FBQUEsUUFDQyxDQUFDLFVBQVU7QUFDVCx1QkFBYSxLQUFLO0FBQ2xCLGNBQUksQ0FBQyxTQUFTO0FBQ1osc0JBQVU7QUFDVixvQkFBUSxLQUFLO0FBQUEsVUFDZjtBQUFBLFFBQ0Y7QUFBQSxRQUNBLENBQUMsUUFBUTtBQUNQLHVCQUFhLEtBQUs7QUFDbEIsY0FBSSxDQUFDLFNBQVM7QUFDWixzQkFBVTtBQUNWLG1CQUFPLEdBQUc7QUFBQSxVQUNaO0FBQUEsUUFDRjtBQUFBLE1BQ0Y7QUFBQSxJQUNKLENBQUM7QUFBQSxFQUNIO0FBRUEsV0FBUyxpQkFBb0IsS0FBYSxjQUFvQjtBQUM1RCxRQUFJO0FBQ0YsWUFBTSxNQUFNLFdBQVcsY0FBYyxRQUFRLEdBQUc7QUFDaEQsVUFBSSxRQUFRLFFBQVEsUUFBUSxPQUFXLFFBQU87QUFDOUMsYUFBTyxLQUFLLE1BQU0sR0FBRztBQUFBLElBQ3ZCLFFBQVE7QUFDTixhQUFPO0FBQUEsSUFDVDtBQUFBLEVBQ0Y7QUFFQSxXQUFTLGtCQUFrQixLQUFhLE9BQXNCO0FBQzVELFFBQUk7QUFDRixVQUFJLFVBQVUsUUFBVztBQUN2QixtQkFBVyxjQUFjLFdBQVcsR0FBRztBQUN2QztBQUFBLE1BQ0Y7QUFDQSxZQUFNLGFBQWEsS0FBSyxVQUFVLEtBQUs7QUFDdkMsVUFBSSxlQUFlLFFBQVc7QUFDNUIsbUJBQVcsY0FBYyxRQUFRLEtBQUssVUFBVTtBQUFBLE1BQ2xEO0FBQUEsSUFDRixRQUFRO0FBQUEsSUFFUjtBQUFBLEVBQ0Y7QUFNQSxpQkFBc0IsVUFBYSxLQUFhLGNBQTZCO0FBQzNFLFVBQU0sVUFBVSxjQUFjLEdBQUc7QUFDakMsUUFBSSxTQUFTLEtBQUs7QUFDaEIsVUFBSTtBQUNGLGNBQU0sUUFBUSxNQUFNO0FBQUEsVUFBZ0I7QUFBQSxVQUFTLE1BQzNDLFFBQVEsSUFBTyxLQUFLLFlBQVk7QUFBQSxRQUNsQztBQUNBLGVBQU8sVUFBVSxRQUFRLFVBQVUsU0FBWSxlQUFlO0FBQUEsTUFDaEUsUUFBUTtBQUFBLE1BRVI7QUFBQSxJQUNGO0FBQ0EsV0FBTyxpQkFBaUIsS0FBSyxZQUFZO0FBQUEsRUFDM0M7QUFNQSxpQkFBc0IsVUFBYSxLQUFhLE9BQXNCO0FBQ3BFLFVBQU0sVUFBVSxjQUFjLEdBQUc7QUFDakMsUUFBSSxTQUFTLEtBQUs7QUFDaEIsVUFBSTtBQUNGLGVBQU8sTUFBTSxnQkFBZ0IsU0FBUyxNQUFNLFFBQVEsSUFBSSxLQUFLLEtBQUssQ0FBQztBQUFBLE1BQ3JFLFFBQVE7QUFBQSxNQUVSO0FBQUEsSUFDRjtBQUNBLHNCQUFrQixLQUFLLEtBQUs7QUFDNUIsV0FBTztBQUFBLEVBQ1Q7QUFvQkEsV0FBUyw2QkFDUCxNQUNBLFNBQ007QUFDTixRQUFJLFNBQVMsVUFBYSxTQUFTLEtBQU07QUFDekMsUUFBSSxRQUFRLEtBQUs7QUFDZix3QkFBa0IsUUFBUSxLQUFLLElBQUk7QUFBQSxJQUNyQyxXQUFXLE9BQU8sU0FBUyxZQUFZLENBQUMsTUFBTSxRQUFRLElBQUksR0FBRztBQUMzRCxpQkFBVyxDQUFDLEdBQUcsQ0FBQyxLQUFLLE9BQU8sUUFBUSxJQUErQixHQUFHO0FBQ3BFLFlBQUksTUFBTSxPQUFXLG1CQUFrQixHQUFHLENBQUM7QUFBQSxNQUM3QztBQUFBLElBQ0Y7QUFBQSxFQUNGO0FBRUEsaUJBQWUsc0JBQ2IsTUFDQSxTQUNlO0FBQ2YsUUFBSSxTQUFTLFVBQWEsU0FBUyxLQUFNO0FBQ3pDLFFBQUksUUFBUSxLQUFLO0FBQ2YsWUFBTSxVQUFVLFFBQVEsS0FBSyxJQUFJO0FBQUEsSUFDbkMsV0FBVyxPQUFPLFNBQVMsWUFBWSxDQUFDLE1BQU0sUUFBUSxJQUFJLEdBQUc7QUFDM0QsWUFBTSxRQUFRO0FBQUEsUUFDWixPQUFPLFFBQVEsSUFBK0IsRUFDM0MsT0FBTyxDQUFDLENBQUMsRUFBRSxDQUFDLE1BQU0sTUFBTSxNQUFTLEVBQ2pDLElBQUksQ0FBQyxDQUFDLEdBQUcsQ0FBQyxNQUFNLFVBQVUsR0FBRyxDQUFDLENBQUM7QUFBQSxNQUNwQztBQUFBLElBQ0Y7QUFBQSxFQUNGO0FBT08sV0FBUyxpQkFDZCxVQUNBLFVBQTJCLENBQUMsR0FDaEI7QUFDWixVQUFNLFVBQVUsY0FBYyxHQUFHO0FBQ2pDLFFBQUksU0FBUyxjQUFjLENBQUMsaUJBQWlCLElBQUksT0FBTyxHQUFHO0FBQ3pELGFBQU8sUUFBUSxXQUFXLE9BQU8sV0FBVztBQUMxQyxjQUFNLE9BQU8sTUFBTSxTQUFTLE1BQU07QUFDbEMsWUFBSSxpQkFBaUIsSUFBSSxPQUFPLEdBQUc7QUFDakMsZ0JBQU0sc0JBQXNCLE1BQU0sT0FBTztBQUN6QyxpQkFBTztBQUFBLFFBQ1Q7QUFJQSxxQ0FBNkIsTUFBTSxPQUFPO0FBQzFDLGVBQU87QUFBQSxNQUNULEdBQUcsT0FBTztBQUFBLElBQ1o7QUFFQSxRQUFJLFdBQVc7QUFDZixVQUFNLE1BQU0sT0FBTyxXQUFtQjtBQUNwQyxVQUFJLFNBQVU7QUFDZCxVQUFJO0FBQ0YsY0FBTSxPQUFPLE1BQU0sU0FBUyxNQUFNO0FBQ2xDLGNBQU0sc0JBQXNCLE1BQU0sT0FBTztBQUFBLE1BQzNDLFNBQVMsT0FBTztBQUNkLGdCQUFRLE1BQU0sd0JBQXdCLEtBQUs7QUFBQSxNQUM3QztBQUFBLElBQ0Y7QUFFQSxVQUFNLFFBQVEsSUFBSSxnQkFBZ0I7QUFDbEMsVUFBTSxlQUFlLEVBQUMsUUFBUSxNQUFNLE9BQU07QUFDMUMsVUFBTSxNQUFPLFdBQXFDO0FBQ2xELFVBQU0sTUFBTyxXQUFpQztBQUM5QyxTQUFLO0FBQUEsTUFDSDtBQUFBLE1BQ0EsTUFBTTtBQUNKLFlBQUksS0FBSyxvQkFBb0IsU0FBVSxNQUFLLElBQUksa0JBQWtCO0FBQUEsTUFDcEU7QUFBQSxNQUNBO0FBQUEsSUFDRjtBQUNBLFNBQUssaUJBQWlCLFlBQVksTUFBTSxLQUFLLElBQUksVUFBVSxHQUFHLFlBQVk7QUFFMUUsVUFBTSxjQUFjLFFBQVEsY0FBYztBQUMxQyxRQUFJLFFBQStDO0FBQ25ELFFBQUksT0FBTyxTQUFTLFdBQVcsS0FBSyxjQUFjLEdBQUc7QUFDbkQsWUFBTSxZQUFZLEtBQUssSUFBSSxLQUFNLFdBQVc7QUFDNUMsY0FBUSxZQUFZLE1BQU0sS0FBSyxJQUFJLFVBQVUsR0FBRyxTQUFTO0FBQUEsSUFDM0Q7QUFFQSxXQUFPLE1BQU07QUFDWCxpQkFBVztBQUNYLFlBQU0sTUFBTTtBQUNaLFVBQUksVUFBVSxLQUFNLGVBQWMsS0FBSztBQUFBLElBQ3pDO0FBQUEsRUFDRjs7O0FDdFJPLE1BQU0sUUFBUTtBQUNkLE1BQU0sUUFBUTtBQUNkLE1BQU0sUUFBUTtBQUNkLE1BQU0sUUFBUTtBQUVkLE1BQU0sV0FBVyxDQUFDLE9BQU8sT0FBTyxPQUFPLEtBQUs7QUFFNUMsTUFBTSxZQUFxRTtBQUFBLElBQ2hGLENBQUMsS0FBSyxHQUFHLEVBQUUsSUFBSSxHQUFHLElBQUksSUFBSSxLQUFLLE1BQU07QUFBQSxJQUNyQyxDQUFDLEtBQUssR0FBRyxFQUFFLElBQUksR0FBRyxJQUFJLEdBQUcsS0FBSyxNQUFNO0FBQUEsSUFDcEMsQ0FBQyxLQUFLLEdBQUcsRUFBRSxJQUFJLEdBQUcsSUFBSSxHQUFHLEtBQUssTUFBTTtBQUFBLElBQ3BDLENBQUMsS0FBSyxHQUFHLEVBQUUsSUFBSSxJQUFJLElBQUksR0FBRyxLQUFLLE1BQU07QUFBQSxFQUN2Qzs7O0FDTE8sTUFBTSxTQUFxQjtBQUFBLElBQ2hDO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixNQUFNO0FBQUEsTUFDTixVQUFVO0FBQUEsTUFDVixNQUFNO0FBQUEsTUFDTixNQUFNO0FBQUEsTUFDTixhQUFhO0FBQUEsTUFDYixXQUFXO0FBQUEsTUFDWCxlQUFlO0FBQUEsTUFDZixPQUFPO0FBQUEsUUFDTCxFQUFFLEtBQUssR0FBRyxLQUFLLEdBQUcsTUFBTSxPQUFPLE1BQU0sTUFBTTtBQUFBLFFBQzNDLEVBQUUsS0FBSyxHQUFHLEtBQUssR0FBRyxNQUFNLFdBQVcsT0FBTyxZQUFZLFVBQVUsRUFBRTtBQUFBO0FBQUEsUUFDbEUsRUFBRSxLQUFLLEdBQUcsS0FBSyxHQUFHLE1BQU0sV0FBVyxPQUFPLFNBQVMsVUFBVSxFQUFFO0FBQUE7QUFBQSxRQUMvRCxFQUFFLEtBQUssR0FBRyxLQUFLLEdBQUcsTUFBTSxXQUFXLE9BQU8sU0FBUyxVQUFVLEVBQUU7QUFBQSxRQUMvRCxFQUFFLEtBQUssR0FBRyxLQUFLLEdBQUcsTUFBTSxXQUFXLE9BQU8sWUFBWSxVQUFVLEVBQUU7QUFBQSxRQUNsRSxFQUFFLEtBQUssR0FBRyxLQUFLLEdBQUcsTUFBTSxVQUFVLE1BQU0sTUFBTTtBQUFBLE1BQ2hEO0FBQUEsSUFDRjtBQUFBLElBQ0E7QUFBQSxNQUNFLElBQUk7QUFBQSxNQUNKLE1BQU07QUFBQSxNQUNOLFVBQVU7QUFBQSxNQUNWLE1BQU07QUFBQSxNQUNOLE1BQU07QUFBQSxNQUNOLGFBQWE7QUFBQSxNQUNiLFdBQVc7QUFBQSxNQUNYLGVBQWU7QUFBQSxNQUNmLE9BQU87QUFBQSxRQUNMLEVBQUUsS0FBSyxHQUFHLEtBQUssR0FBRyxNQUFNLE9BQU8sTUFBTSxNQUFNO0FBQUEsUUFDM0MsRUFBRSxLQUFLLEdBQUcsS0FBSyxHQUFHLE1BQU0sV0FBVyxPQUFPLFlBQVksVUFBVSxFQUFFO0FBQUEsUUFDbEUsRUFBRSxLQUFLLEdBQUcsS0FBSyxHQUFHLE1BQU0sV0FBVyxPQUFPLE9BQU8sVUFBVSxFQUFFO0FBQUE7QUFBQSxRQUM3RCxFQUFFLEtBQUssR0FBRyxLQUFLLEdBQUcsTUFBTSxXQUFXLE9BQU8sU0FBUyxVQUFVLEVBQUU7QUFBQSxRQUMvRCxFQUFFLEtBQUssR0FBRyxLQUFLLEdBQUcsTUFBTSxXQUFXLE9BQU8sWUFBWSxVQUFVLEVBQUU7QUFBQSxRQUNsRSxFQUFFLEtBQUssR0FBRyxLQUFLLEdBQUcsTUFBTSxXQUFXLE9BQU8sWUFBWSxVQUFVLEVBQUU7QUFBQSxRQUNsRSxFQUFFLEtBQUssR0FBRyxLQUFLLEdBQUcsTUFBTSxVQUFVLE1BQU0sTUFBTTtBQUFBLFFBQzlDLEVBQUUsS0FBSyxHQUFHLEtBQUssR0FBRyxNQUFNLFdBQVcsT0FBTyxTQUFTLFVBQVUsRUFBRTtBQUFBLFFBQy9ELEVBQUUsS0FBSyxHQUFHLEtBQUssR0FBRyxNQUFNLFdBQVcsT0FBTyxZQUFZLFVBQVUsRUFBRTtBQUFBO0FBQUEsUUFFbEUsRUFBRSxLQUFLLEdBQUcsS0FBSyxHQUFHLE1BQU0sVUFBVSxNQUFNLE1BQU07QUFBQSxNQUNoRDtBQUFBLElBQ0Y7QUFBQSxJQUNBO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixNQUFNO0FBQUEsTUFDTixVQUFVO0FBQUEsTUFDVixNQUFNO0FBQUEsTUFDTixNQUFNO0FBQUEsTUFDTixhQUFhO0FBQUEsTUFDYixXQUFXO0FBQUEsTUFDWCxlQUFlO0FBQUEsTUFDZixPQUFPO0FBQUEsUUFDTCxFQUFFLEtBQUssR0FBRyxLQUFLLEdBQUcsTUFBTSxPQUFPLE1BQU0sTUFBTTtBQUFBLFFBQzNDLEVBQUUsS0FBSyxHQUFHLEtBQUssR0FBRyxNQUFNLE9BQU8sTUFBTSxNQUFNO0FBQUEsUUFDM0MsRUFBRSxLQUFLLEdBQUcsS0FBSyxHQUFHLE1BQU0sVUFBVSxNQUFNLE1BQU07QUFBQSxRQUM5QyxFQUFFLEtBQUssR0FBRyxLQUFLLEdBQUcsTUFBTSxVQUFVLE1BQU0sTUFBTTtBQUFBLFFBQzlDLEVBQUUsS0FBSyxHQUFHLEtBQUssR0FBRyxNQUFNLFVBQVU7QUFBQSxRQUNsQyxFQUFFLEtBQUssR0FBRyxLQUFLLEdBQUcsTUFBTSxVQUFVO0FBQUEsUUFDbEMsRUFBRSxLQUFLLEdBQUcsS0FBSyxHQUFHLE1BQU0sV0FBVyxPQUFPLFlBQVksVUFBVSxFQUFFO0FBQUEsUUFDbEUsRUFBRSxLQUFLLEdBQUcsS0FBSyxHQUFHLE1BQU0sV0FBVyxPQUFPLFlBQVksVUFBVSxFQUFFO0FBQUEsUUFDbEUsRUFBRSxLQUFLLEdBQUcsS0FBSyxHQUFHLE1BQU0sV0FBVyxPQUFPLE9BQU8sVUFBVSxFQUFFO0FBQUEsUUFDN0QsRUFBRSxLQUFLLEdBQUcsS0FBSyxHQUFHLE1BQU0sV0FBVyxPQUFPLFlBQVksVUFBVSxFQUFFO0FBQUEsUUFDbEUsRUFBRSxLQUFLLEdBQUcsS0FBSyxHQUFHLE1BQU0sV0FBVyxPQUFPLFlBQVksVUFBVSxFQUFFO0FBQUEsUUFDbEUsRUFBRSxLQUFLLEdBQUcsS0FBSyxHQUFHLE1BQU0sV0FBVyxPQUFPLE9BQU8sVUFBVSxFQUFFO0FBQUEsUUFDN0QsRUFBRSxLQUFLLEdBQUcsS0FBSyxHQUFHLE1BQU0sV0FBVyxPQUFPLFlBQVksVUFBVSxFQUFFO0FBQUEsUUFDbEUsRUFBRSxLQUFLLEdBQUcsS0FBSyxHQUFHLE1BQU0sV0FBVyxPQUFPLFlBQVksVUFBVSxFQUFFO0FBQUEsUUFDbEUsRUFBRSxLQUFLLEdBQUcsS0FBSyxHQUFHLE1BQU0sU0FBUyxNQUFNLFFBQVEsUUFBUSxRQUFRLE1BQU07QUFBQSxNQUN2RTtBQUFBLElBQ0Y7QUFBQSxJQUNBO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixNQUFNO0FBQUEsTUFDTixVQUFVO0FBQUEsTUFDVixNQUFNO0FBQUEsTUFDTixNQUFNO0FBQUEsTUFDTixhQUFhO0FBQUEsTUFDYixXQUFXO0FBQUEsTUFDWCxlQUFlO0FBQUEsTUFDZixPQUFPO0FBQUEsUUFDTCxFQUFFLEtBQUssR0FBRyxLQUFLLEdBQUcsTUFBTSxPQUFPLE1BQU0sTUFBTTtBQUFBLFFBQzNDLEVBQUUsS0FBSyxHQUFHLEtBQUssR0FBRyxNQUFNLE9BQU8sTUFBTSxNQUFNO0FBQUEsUUFDM0MsRUFBRSxLQUFLLEdBQUcsS0FBSyxHQUFHLE1BQU0sVUFBVSxNQUFNLE1BQU07QUFBQSxRQUM5QyxFQUFFLEtBQUssR0FBRyxLQUFLLEdBQUcsTUFBTSxVQUFVLE1BQU0sTUFBTTtBQUFBLFFBQzlDLEVBQUUsS0FBSyxHQUFHLEtBQUssR0FBRyxNQUFNLFVBQVUsTUFBTSxNQUFNO0FBQUEsUUFDOUMsRUFBRSxLQUFLLEdBQUcsS0FBSyxHQUFHLE1BQU0sU0FBUyxNQUFNLFFBQVEsUUFBUSxRQUFRLE1BQU07QUFBQSxRQUNyRSxFQUFFLEtBQUssR0FBRyxLQUFLLEdBQUcsTUFBTSxVQUFVO0FBQUEsUUFDbEMsRUFBRSxLQUFLLEdBQUcsS0FBSyxHQUFHLE1BQU0sVUFBVTtBQUFBLFFBQ2xDLEVBQUUsS0FBSyxHQUFHLEtBQUssR0FBRyxNQUFNLFVBQVU7QUFBQSxRQUNsQyxFQUFFLEtBQUssR0FBRyxLQUFLLEdBQUcsTUFBTSxXQUFXLE9BQU8sWUFBWSxVQUFVLEVBQUU7QUFBQSxRQUNsRSxFQUFFLEtBQUssR0FBRyxLQUFLLEdBQUcsTUFBTSxXQUFXLE9BQU8sU0FBUyxVQUFVLEVBQUU7QUFBQSxRQUMvRCxFQUFFLEtBQUssR0FBRyxLQUFLLEdBQUcsTUFBTSxXQUFXLE9BQU8sU0FBUyxVQUFVLEVBQUU7QUFBQSxRQUMvRCxFQUFFLEtBQUssR0FBRyxLQUFLLEdBQUcsTUFBTSxXQUFXLE9BQU8sU0FBUyxVQUFVLEVBQUU7QUFBQSxRQUMvRCxFQUFFLEtBQUssR0FBRyxLQUFLLEdBQUcsTUFBTSxXQUFXLE9BQU8sWUFBWSxVQUFVLEVBQUU7QUFBQSxRQUNsRSxFQUFFLEtBQUssR0FBRyxLQUFLLEdBQUcsTUFBTSxXQUFXLE9BQU8sWUFBWSxVQUFVLEVBQUU7QUFBQSxRQUNsRSxFQUFFLEtBQUssR0FBRyxLQUFLLEdBQUcsTUFBTSxXQUFXLE9BQU8sWUFBWSxVQUFVLEVBQUU7QUFBQSxRQUNsRSxFQUFFLEtBQUssR0FBRyxLQUFLLEdBQUcsTUFBTSxXQUFXLE9BQU8sU0FBUyxVQUFVLEVBQUU7QUFBQSxRQUMvRCxFQUFFLEtBQUssR0FBRyxLQUFLLEdBQUcsTUFBTSxXQUFXLE9BQU8sT0FBTyxVQUFVLEVBQUU7QUFBQSxRQUM3RCxFQUFFLEtBQUssR0FBRyxLQUFLLEdBQUcsTUFBTSxXQUFXLE9BQU8sWUFBWSxVQUFVLEVBQUU7QUFBQSxRQUNsRSxFQUFFLEtBQUssR0FBRyxLQUFLLEdBQUcsTUFBTSxXQUFXLE9BQU8sWUFBWSxVQUFVLEVBQUU7QUFBQSxNQUNwRTtBQUFBLElBQ0Y7QUFBQSxJQUNBO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixNQUFNO0FBQUEsTUFDTixVQUFVO0FBQUEsTUFDVixNQUFNO0FBQUEsTUFDTixNQUFNO0FBQUEsTUFDTixhQUFhO0FBQUEsTUFDYixXQUFXO0FBQUEsTUFDWCxlQUFlO0FBQUEsTUFDZixPQUFPO0FBQUEsUUFDTCxFQUFFLEtBQUssR0FBRyxLQUFLLEdBQUcsTUFBTSxPQUFPLE1BQU0sUUFBUSxNQUFNO0FBQUEsUUFDbkQsRUFBRSxLQUFLLEdBQUcsS0FBSyxHQUFHLE1BQU0sT0FBTyxNQUFNLE1BQU07QUFBQSxRQUMzQyxFQUFFLEtBQUssR0FBRyxLQUFLLEdBQUcsTUFBTSxPQUFPLE1BQU0sUUFBUSxNQUFNO0FBQUEsUUFDbkQsRUFBRSxLQUFLLEdBQUcsS0FBSyxHQUFHLE1BQU0sVUFBVSxNQUFNLE1BQU07QUFBQSxRQUM5QyxFQUFFLEtBQUssR0FBRyxLQUFLLEdBQUcsTUFBTSxVQUFVLE1BQU0sTUFBTTtBQUFBLFFBQzlDLEVBQUUsS0FBSyxHQUFHLEtBQUssR0FBRyxNQUFNLFVBQVUsTUFBTSxNQUFNO0FBQUEsUUFDOUMsRUFBRSxLQUFLLEdBQUcsS0FBSyxHQUFHLE1BQU0sU0FBUyxNQUFNLFFBQVEsUUFBUSxRQUFRLE1BQU07QUFBQSxRQUNyRSxFQUFFLEtBQUssR0FBRyxLQUFLLEdBQUcsTUFBTSxTQUFTLE1BQU0sUUFBUSxRQUFRLFFBQVEsTUFBTTtBQUFBLFFBQ3JFLEVBQUUsS0FBSyxHQUFHLEtBQUssR0FBRyxNQUFNLFVBQVU7QUFBQSxRQUNsQyxFQUFFLEtBQUssR0FBRyxLQUFLLEdBQUcsTUFBTSxVQUFVO0FBQUEsUUFDbEMsRUFBRSxLQUFLLEdBQUcsS0FBSyxHQUFHLE1BQU0sVUFBVTtBQUFBLFFBQ2xDLEVBQUUsS0FBSyxHQUFHLEtBQUssR0FBRyxNQUFNLFVBQVU7QUFBQSxRQUNsQyxFQUFFLEtBQUssR0FBRyxLQUFLLEdBQUcsTUFBTSxXQUFXLE9BQU8sWUFBWSxVQUFVLEVBQUU7QUFBQSxRQUNsRSxFQUFFLEtBQUssR0FBRyxLQUFLLEdBQUcsTUFBTSxXQUFXLE9BQU8sU0FBUyxVQUFVLEVBQUU7QUFBQSxRQUMvRCxFQUFFLEtBQUssR0FBRyxLQUFLLEdBQUcsTUFBTSxXQUFXLE9BQU8sWUFBWSxVQUFVLEVBQUU7QUFBQSxRQUNsRSxFQUFFLEtBQUssR0FBRyxLQUFLLEdBQUcsTUFBTSxXQUFXLE9BQU8sWUFBWSxVQUFVLEVBQUU7QUFBQSxRQUNsRSxFQUFFLEtBQUssR0FBRyxLQUFLLEdBQUcsTUFBTSxXQUFXLE9BQU8sU0FBUyxVQUFVLEVBQUU7QUFBQSxRQUMvRCxFQUFFLEtBQUssR0FBRyxLQUFLLEdBQUcsTUFBTSxXQUFXLE9BQU8sWUFBWSxVQUFVLEVBQUU7QUFBQSxRQUNsRSxFQUFFLEtBQUssR0FBRyxLQUFLLEdBQUcsTUFBTSxXQUFXLE9BQU8sWUFBWSxVQUFVLEVBQUU7QUFBQSxRQUNsRSxFQUFFLEtBQUssR0FBRyxLQUFLLEdBQUcsTUFBTSxXQUFXLE9BQU8sWUFBWSxVQUFVLEVBQUU7QUFBQSxRQUNsRSxFQUFFLEtBQUssR0FBRyxLQUFLLEdBQUcsTUFBTSxXQUFXLE9BQU8sWUFBWSxVQUFVLEVBQUU7QUFBQSxRQUNsRSxFQUFFLEtBQUssR0FBRyxLQUFLLEdBQUcsTUFBTSxXQUFXLE9BQU8sWUFBWSxVQUFVLEVBQUU7QUFBQSxRQUNsRSxFQUFFLEtBQUssR0FBRyxLQUFLLEdBQUcsTUFBTSxXQUFXLE9BQU8sWUFBWSxVQUFVLEVBQUU7QUFBQSxRQUNsRSxFQUFFLEtBQUssR0FBRyxLQUFLLEdBQUcsTUFBTSxXQUFXLE9BQU8sWUFBWSxVQUFVLEVBQUU7QUFBQSxNQUNwRTtBQUFBLElBQ0Y7QUFBQSxFQUNGOzs7QUNqRUEsV0FBUyxRQUFRLEdBQW1CO0FBQ2xDLFdBQU8sT0FBTyxTQUFTLENBQUMsSUFBSSxLQUFLLElBQUksR0FBRyxLQUFLLElBQUksR0FBRyxDQUFDLENBQUMsSUFBSTtBQUFBLEVBQzVEO0FBRUEsaUJBQWUsY0FBYyxLQUFzQztBQUNqRSxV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
