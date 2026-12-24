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
    let ctx2 = null;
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
      if (ctx2) return ctx2;
      const ctor = options.createContext ?? (() => {
        const AudioCtx = globalThis.AudioContext ?? globalThis.webkitAudioContext;
        if (!AudioCtx) throw new Error("AudioContext unavailable");
        return new AudioCtx();
      });
      try {
        ctx2 = ctor();
        masterGain = ctx2.createGain();
        bgmGain = ctx2.createGain();
        sfxGain = ctx2.createGain();
        bgmGain.connect(masterGain);
        sfxGain.connect(masterGain);
        masterGain.connect(ctx2.destination);
        syncGains();
        return ctx2;
      } catch {
        ctx2 = null;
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
        if (fadeMs > 0 && ctx2 && active.gain.gain.linearRampToValueAtTime) {
          const t = ctx2.currentTime;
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
        if (disposed || gen !== bgmGeneration || !buffer || !ctx2 || !bgmGain) {
          return;
        }
        if (ctx2.state === "suspended") {
          pendingBgm = { key, opts };
          return;
        }
        const source = ctx2.createBufferSource();
        const gain = ctx2.createGain();
        const targetVol = clamp01(opts.volume ?? 1);
        source.buffer = buffer;
        source.loop = opts.loop ?? true;
        source.connect(gain);
        gain.connect(bgmGain);
        const fadeMs = Math.max(0, opts.fadeMs ?? 0);
        if (fadeMs > 0 && gain.gain.linearRampToValueAtTime) {
          const t = ctx2.currentTime;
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
        return ctx2;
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
              if (ctx2) {
                try {
                  const buf = await ctx2.decodeAudioData(bytes.slice(0));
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
          if (disposed || muted || !buffer || !ctx2 || !sfxGain) return;
          const source = ctx2.createBufferSource();
          const gain = ctx2.createGain();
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
        const toClose = ctx2;
        ctx2 = null;
        masterGain = null;
        bgmGain = null;
        sfxGain = null;
        void toClose?.close?.().catch(() => {
        });
      }
    };
  }

  // src/audio.ts
  var BioAudioEngine = class {
    audio;
    loaded = false;
    bgmStarted = false;
    lastHumAt = 0;
    constructor() {
      this.audio = createAudio({
        bgmVolume: 0.34,
        sfxVolume: 0.72,
        muteStorageKey: "host_defense_outbreak_muted",
        defaultSfxMinGapMs: 35
      });
    }
    unlockAndStartBgm() {
      this.audio.unlock();
      if (!this.loaded) {
        this.loaded = true;
        this.audio.load({ bgm: "assets/audio/bgm_immune.mp3" }).then((res) => {
          if (res.loaded.includes("bgm") && !this.bgmStarted) {
            this.bgmStarted = true;
            this.audio.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 600 });
          }
        }).catch(() => {
        });
      } else if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.audio.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 500 });
      }
    }
    isMuted() {
      return this.audio.isMuted();
    }
    toggleMute() {
      this.audio.unlock();
      const muted = this.audio.toggleMute();
      if (!muted) {
        this.unlockAndStartBgm();
      }
      return muted;
    }
    getCtxAndOut() {
      if (this.audio.isMuted()) return null;
      const ctx2 = this.audio.context;
      const out = this.audio.sfxGain;
      if (!ctx2 || !out || ctx2.state !== "running") return null;
      return { ctx: ctx2, out };
    }
    playUiClick() {
      const pair = this.getCtxAndOut();
      if (!pair) return;
      const { ctx: ctx2, out } = pair;
      const now = ctx2.currentTime;
      const osc = ctx2.createOscillator();
      const gain = ctx2.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(620, now);
      osc.frequency.exponentialRampToValueAtTime(980, now + 0.055);
      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(1e-3, now + 0.065);
      osc.connect(gain).connect(out);
      osc.start(now);
      osc.stop(now + 0.07);
    }
    playGestureHum(speedRatio) {
      const pair = this.getCtxAndOut();
      if (!pair) return;
      const { ctx: ctx2, out } = pair;
      const now = ctx2.currentTime;
      if (now - this.lastHumAt < 0.075) return;
      this.lastHumAt = now;
      const osc = ctx2.createOscillator();
      const gain = ctx2.createGain();
      osc.type = "sine";
      const baseFreq = 280 + Math.min(1, speedRatio) * 320;
      osc.frequency.setValueAtTime(baseFreq, now);
      osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.15, now + 0.07);
      gain.gain.setValueAtTime(0.045, now);
      gain.gain.exponentialRampToValueAtTime(1e-3, now + 0.08);
      osc.connect(gain).connect(out);
      osc.start(now);
      osc.stop(now + 0.085);
    }
    playUnitSummon(unit) {
      const pair = this.getCtxAndOut();
      if (!pair) return;
      const { ctx: ctx2, out } = pair;
      const now = ctx2.currentTime;
      const notes = {
        macrophage: [392, 523.25, 659.25],
        neutrophil: [523.25, 698.46, 987.77],
        antibody: [440, 554.37, 880],
        treg: [329.63, 493.88, 659.25]
      };
      const chord = notes[unit];
      chord.forEach((freq, idx) => {
        const osc = ctx2.createOscillator();
        const gain = ctx2.createGain();
        osc.type = unit === "neutrophil" ? "sawtooth" : "sine";
        const t0 = now + idx * 0.032;
        osc.frequency.setValueAtTime(freq, t0);
        gain.gain.setValueAtTime(1e-3, t0);
        gain.gain.linearRampToValueAtTime(unit === "neutrophil" ? 0.09 : 0.12, t0 + 0.015);
        gain.gain.exponentialRampToValueAtTime(1e-3, t0 + 0.22);
        osc.connect(gain).connect(out);
        osc.start(t0);
        osc.stop(t0 + 0.24);
      });
    }
    playComplementPop() {
      const pair = this.getCtxAndOut();
      if (!pair) return;
      const { ctx: ctx2, out } = pair;
      const now = ctx2.currentTime;
      const osc = ctx2.createOscillator();
      const gain = ctx2.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(340, now);
      osc.frequency.exponentialRampToValueAtTime(1180, now + 0.11);
      gain.gain.setValueAtTime(0.18, now);
      gain.gain.exponentialRampToValueAtTime(1e-3, now + 0.14);
      osc.connect(gain).connect(out);
      osc.start(now);
      osc.stop(now + 0.15);
    }
    playEngulf() {
      const pair = this.getCtxAndOut();
      if (!pair) return;
      const { ctx: ctx2, out } = pair;
      const now = ctx2.currentTime;
      const osc = ctx2.createOscillator();
      const gain = ctx2.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(260, now);
      osc.frequency.exponentialRampToValueAtTime(125, now + 0.09);
      osc.frequency.exponentialRampToValueAtTime(420, now + 0.16);
      gain.gain.setValueAtTime(0.16, now);
      gain.gain.exponentialRampToValueAtTime(1e-3, now + 0.18);
      osc.connect(gain).connect(out);
      osc.start(now);
      osc.stop(now + 0.19);
    }
    playNeutrophilBurst() {
      const pair = this.getCtxAndOut();
      if (!pair) return;
      const { ctx: ctx2, out } = pair;
      const now = ctx2.currentTime;
      const bufLen = Math.floor(ctx2.sampleRate * 0.16);
      const buffer = ctx2.createBuffer(1, bufLen, ctx2.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufLen; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufLen * 0.35));
      }
      const noise = ctx2.createBufferSource();
      noise.buffer = buffer;
      const filter = ctx2.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(1800, now);
      filter.Q.setValueAtTime(1.8, now);
      const nGain = ctx2.createGain();
      nGain.gain.setValueAtTime(0.24, now);
      nGain.gain.exponentialRampToValueAtTime(1e-3, now + 0.16);
      noise.connect(filter).connect(nGain).connect(out);
      noise.start(now);
      const osc = ctx2.createOscillator();
      const oGain = ctx2.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(640, now);
      osc.frequency.exponentialRampToValueAtTime(160, now + 0.12);
      oGain.gain.setValueAtTime(0.14, now);
      oGain.gain.exponentialRampToValueAtTime(1e-3, now + 0.13);
      osc.connect(oGain).connect(out);
      osc.start(now);
      osc.stop(now + 0.14);
    }
    playArmorPierce() {
      const pair = this.getCtxAndOut();
      if (!pair) return;
      const { ctx: ctx2, out } = pair;
      const now = ctx2.currentTime;
      const sub = ctx2.createOscillator();
      const subGain = ctx2.createGain();
      sub.type = "sine";
      sub.frequency.setValueAtTime(118, now);
      sub.frequency.exponentialRampToValueAtTime(48, now + 0.42);
      subGain.gain.setValueAtTime(0.36, now);
      subGain.gain.exponentialRampToValueAtTime(1e-3, now + 0.48);
      sub.connect(subGain).connect(out);
      sub.start(now);
      sub.stop(now + 0.5);
      const body = ctx2.createOscillator();
      const bodyGain = ctx2.createGain();
      body.type = "triangle";
      body.frequency.setValueAtTime(220, now);
      body.frequency.exponentialRampToValueAtTime(110, now + 0.3);
      bodyGain.gain.setValueAtTime(0.16, now);
      bodyGain.gain.exponentialRampToValueAtTime(1e-3, now + 0.34);
      body.connect(bodyGain).connect(out);
      body.start(now);
      body.stop(now + 0.35);
      const shimmerFreqs = [880, 1108.73, 1318.51, 1760];
      shimmerFreqs.forEach((f, idx) => {
        const osc = ctx2.createOscillator();
        const g = ctx2.createGain();
        osc.type = "sine";
        const t0 = now + idx * 0.028;
        osc.frequency.setValueAtTime(f, t0);
        osc.frequency.exponentialRampToValueAtTime(f * 1.03, t0 + 0.32);
        g.gain.setValueAtTime(1e-3, t0);
        g.gain.linearRampToValueAtTime(0.095, t0 + 0.02);
        g.gain.exponentialRampToValueAtTime(1e-3, t0 + 0.38);
        osc.connect(g).connect(out);
        osc.start(t0);
        osc.stop(t0 + 0.4);
      });
    }
    playNecrosisAlarm() {
      const pair = this.getCtxAndOut();
      if (!pair) return;
      const { ctx: ctx2, out } = pair;
      const now = ctx2.currentTime;
      for (let i = 0; i < 2; i++) {
        const t0 = now + i * 0.16;
        const osc = ctx2.createOscillator();
        const gain = ctx2.createGain();
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(210, t0);
        osc.frequency.linearRampToValueAtTime(145, t0 + 0.13);
        gain.gain.setValueAtTime(0.15, t0);
        gain.gain.exponentialRampToValueAtTime(1e-3, t0 + 0.14);
        osc.connect(gain).connect(out);
        osc.start(t0);
        osc.stop(t0 + 0.15);
      }
    }
    playStabilize() {
      const pair = this.getCtxAndOut();
      if (!pair) return;
      const { ctx: ctx2, out } = pair;
      const now = ctx2.currentTime;
      const freqs = [440, 587.33, 880];
      freqs.forEach((f, i) => {
        const t0 = now + i * 0.05;
        const osc = ctx2.createOscillator();
        const g = ctx2.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(f, t0);
        g.gain.setValueAtTime(0.13, t0);
        g.gain.exponentialRampToValueAtTime(1e-3, t0 + 0.22);
        osc.connect(g).connect(out);
        osc.start(t0);
        osc.stop(t0 + 0.24);
      });
    }
    playWaveClear() {
      const pair = this.getCtxAndOut();
      if (!pair) return;
      const { ctx: ctx2, out } = pair;
      const now = ctx2.currentTime;
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((f, i) => {
        const t0 = now + i * 0.085;
        const osc = ctx2.createOscillator();
        const g = ctx2.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(f, t0);
        g.gain.setValueAtTime(1e-3, t0);
        g.gain.linearRampToValueAtTime(0.16, t0 + 0.02);
        g.gain.exponentialRampToValueAtTime(1e-3, t0 + 0.36);
        osc.connect(g).connect(out);
        osc.start(t0);
        osc.stop(t0 + 0.38);
      });
    }
  };
  var bioAudio = new BioAudioEngine();

  // src/config.ts
  var COLORS = {
    bgDeep: "#061322",
    bgPanel: "#0a1d34",
    bgPanelAlt: "#0c223d",
    gridLine: "rgba(66, 186, 224, 0.09)",
    cyan: "#22e3f6",
    coral: "#ff5e78",
    amber: "#ffb830",
    magenta: "#f056d8",
    lime: "#47f096",
    indigo: "#5c7cfa",
    white: "#eef7ff",
    muted: "#8fb4d4",
    necrosis: "#ff2e55"
  };
  var UNIT_CONFIG = {
    macrophage: {
      name: "Macrophage",
      cost: 18,
      color: COLORS.cyan,
      cooldown: 0.45,
      life: 16,
      feverDelta: 0,
      gestureLabel: "Circle \u25CB"
    },
    neutrophil: {
      name: "Neutrophil",
      cost: 22,
      color: COLORS.amber,
      cooldown: 0.65,
      life: 8.5,
      feverDelta: 8.5,
      gestureLabel: "Zigzag \u26A1"
    },
    antibody: {
      name: "B-Cell / Ab",
      cost: 20,
      color: COLORS.magenta,
      cooldown: 0.5,
      life: 11,
      feverDelta: 1.5,
      gestureLabel: "Triangle \u25B3"
    },
    treg: {
      name: "Reg T-Cell",
      cost: 16,
      color: COLORS.lime,
      cooldown: 0.45,
      life: 13,
      feverDelta: -14,
      gestureLabel: "Wave \u223F"
    }
  };
  var ARMOR_SHAPES = ["triangle", "circle", "diamond"];
  var ARMOR_COLORS = {
    triangle: "#f056d8",
    circle: "#22e3f6",
    diamond: "#ffb830"
  };
  var PANEL_META = {
    skin: {
      title: "1 \xB7 SKIN & COMPLEMENT",
      subtitle: "Tap breaches to seal & tag",
      accent: COLORS.cyan
    },
    frontline: {
      title: "2 \xB7 FRONTLINE TACTICS",
      subtitle: "Macrophages \u25CB & NETs \u26A1",
      accent: COLORS.amber
    },
    lymph: {
      title: "3 \xB7 LYMPH NODE HUB",
      subtitle: "Match armor \u25B3 \u25CB \u25C7 & fire",
      accent: COLORS.magenta
    },
    treg: {
      title: "4 \xB7 TREG STORM CONTROL",
      subtitle: "Draw \u223F to cool cytokines",
      accent: COLORS.lime
    }
  };
  var WAVES = [
    {
      wave: 1,
      name: "Initial Breach",
      totalSpawns: 12,
      spawnInterval: 2,
      virusRatio: 0.15,
      armorChance: 0.15,
      maxBreaches: 2,
      cytokineRate: 0.25
    },
    {
      wave: 2,
      name: "Bacterial Surge",
      totalSpawns: 17,
      spawnInterval: 1.65,
      virusRatio: 0.3,
      armorChance: 0.32,
      maxBreaches: 3,
      cytokineRate: 0.45
    },
    {
      wave: 3,
      name: "Viral Co-Infection",
      totalSpawns: 22,
      spawnInterval: 1.45,
      virusRatio: 0.48,
      armorChance: 0.48,
      maxBreaches: 3,
      cytokineRate: 0.65
    },
    {
      wave: 4,
      name: "Antigenic Drift",
      totalSpawns: 27,
      spawnInterval: 1.25,
      virusRatio: 0.55,
      armorChance: 0.62,
      maxBreaches: 4,
      cytokineRate: 0.85
    },
    {
      wave: 5,
      name: "Cytokine Capstone",
      totalSpawns: 34,
      spawnInterval: 1.08,
      virusRatio: 0.6,
      armorChance: 0.72,
      maxBreaches: 4,
      cytokineRate: 1.05
    }
  ];
  function getWaveConfig(waveNum) {
    if (waveNum <= WAVES.length) {
      return WAVES[waveNum - 1];
    }
    const extra = waveNum - WAVES.length;
    return {
      wave: waveNum,
      name: `Endless Mutation ${extra}`,
      totalSpawns: 34 + extra * 7,
      spawnInterval: Math.max(0.68, 1.08 - extra * 0.07),
      virusRatio: 0.6,
      armorChance: Math.min(0.85, 0.72 + extra * 0.04),
      maxBreaches: 4,
      cytokineRate: 1.05 + extra * 0.18
    };
  }

  // src/gesture.ts
  function classifyGesture(points) {
    if (points.length === 0) {
      return { kind: "tap", centerX: 0, centerY: 0 };
    }
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    let totalLen = 0;
    for (let i = 0; i < points.length; i++) {
      const p = points[i];
      if (p.x < minX) minX = p.x;
      if (p.x > maxX) maxX = p.x;
      if (p.y < minY) minY = p.y;
      if (p.y > maxY) maxY = p.y;
      if (i > 0) {
        totalLen += Math.hypot(p.x - points[i - 1].x, p.y - points[i - 1].y);
      }
    }
    const centerX = (minX + maxX) * 0.5;
    const centerY = (minY + maxY) * 0.5;
    const width = Math.max(1, maxX - minX);
    const height = Math.max(1, maxY - minY);
    const diag = Math.hypot(width, height);
    if (totalLen < 28 || diag < 18 || points.length < 4) {
      return { kind: "tap", centerX: points[0].x, centerY: points[0].y };
    }
    const resampled = resamplePoints(points, 28);
    const first = resampled[0];
    const last = resampled[resampled.length - 1];
    const endDist = Math.hypot(last.x - first.x, last.y - first.y);
    const closureRatio = endDist / Math.max(1, diag);
    let totalSignedTurn = 0;
    let sharpCorners = 0;
    let xReversals = 0;
    let yReversals = 0;
    let prevDxSign = 0;
    let prevDySign = 0;
    for (let i = 1; i < resampled.length - 1; i++) {
      const v1x = resampled[i].x - resampled[i - 1].x;
      const v1y = resampled[i].y - resampled[i - 1].y;
      const v2x = resampled[i + 1].x - resampled[i].x;
      const v2y = resampled[i + 1].y - resampled[i].y;
      const a1 = Math.atan2(v1y, v1x);
      const a2 = Math.atan2(v2y, v2x);
      let diff = a2 - a1;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      totalSignedTurn += diff;
      if (Math.abs(diff) > 0.72) {
        sharpCorners++;
      }
      const dxSign = Math.abs(v1x) > 1.2 ? Math.sign(v1x) : 0;
      const dySign = Math.abs(v1y) > 1.2 ? Math.sign(v1y) : 0;
      if (dxSign !== 0 && prevDxSign !== 0 && dxSign !== prevDxSign) xReversals++;
      if (dySign !== 0 && prevDySign !== 0 && dySign !== prevDySign) yReversals++;
      if (dxSign !== 0) prevDxSign = dxSign;
      if (dySign !== 0) prevDySign = dySign;
    }
    const absWinding = Math.abs(totalSignedTurn);
    let meanR = 0;
    const radii = [];
    for (const p of resampled) {
      const r = Math.hypot(p.x - centerX, p.y - centerY);
      radii.push(r);
      meanR += r;
    }
    meanR /= resampled.length;
    let varR = 0;
    for (const r of radii) {
      const d = r - meanR;
      varR += d * d;
    }
    const radialCV = Math.sqrt(varR / resampled.length) / Math.max(1, meanR);
    if (closureRatio < 0.52 && absWinding > Math.PI * 1.15) {
      if (sharpCorners >= 2 && radialCV > 0.19) {
        return { kind: "gesture", unit: "antibody", label: "\u25B3 ANTIBODY", centerX, centerY };
      }
      return { kind: "gesture", unit: "macrophage", label: "\u25CB MACROPHAGE", centerX, centerY };
    }
    if (width > height * 1.35 && yReversals >= 1 && xReversals <= 1 && sharpCorners <= 2) {
      return { kind: "gesture", unit: "treg", label: "\u223F REG T-CELL", centerX, centerY };
    }
    if (xReversals >= 2 || xReversals >= 1 && yReversals >= 2 || sharpCorners >= 3) {
      return { kind: "gesture", unit: "neutrophil", label: "\u26A1 NEUTROPHIL", centerX, centerY };
    }
    if (yReversals === 1 && height > width * 0.45 || sharpCorners === 1 || sharpCorners === 2) {
      return { kind: "gesture", unit: "antibody", label: "\u25B3 ANTIBODY", centerX, centerY };
    }
    if (width > height * 1.2) {
      return { kind: "gesture", unit: "treg", label: "\u223F REG T-CELL", centerX, centerY };
    }
    if (absWinding > Math.PI * 0.85) {
      return { kind: "gesture", unit: "macrophage", label: "\u25CB MACROPHAGE", centerX, centerY };
    }
    return { kind: "gesture", unit: "neutrophil", label: "\u26A1 NEUTROPHIL", centerX, centerY };
  }
  function resamplePoints(points, n) {
    if (points.length <= 2) return points;
    let total = 0;
    for (let i = 1; i < points.length; i++) {
      total += Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y);
    }
    if (total < 1e-3) return [points[0]];
    const step = total / (n - 1);
    const out = [points[0]];
    let accum = 0;
    let prev = points[0];
    for (let i = 1; i < points.length; i++) {
      const curr = points[i];
      let seg = Math.hypot(curr.x - prev.x, curr.y - prev.y);
      while (accum + seg >= step && out.length < n) {
        const remain = step - accum;
        const t = seg > 1e-5 ? remain / seg : 0;
        const nx = prev.x + (curr.x - prev.x) * t;
        const ny = prev.y + (curr.y - prev.y) * t;
        const nt = prev.t + (curr.t - prev.t) * t;
        const np = { x: nx, y: ny, t: nt };
        out.push(np);
        prev = np;
        seg = Math.hypot(curr.x - prev.x, curr.y - prev.y);
        accum = 0;
      }
      accum += seg;
      prev = curr;
    }
    while (out.length < n) {
      out.push(points[points.length - 1]);
    }
    return out;
  }

  // src/renderer.ts
  var BioDashboardRenderer = class {
    panelRects = [];
    width = 1280;
    height = 720;
    computeLayout(width, height) {
      this.width = Math.max(320, width);
      this.height = Math.max(240, height);
      const pad = Math.max(8, Math.min(14, Math.floor(Math.min(width, height) * 0.018)));
      const gap = pad;
      const pw = (this.width - pad * 2 - gap) * 0.5;
      const ph = (this.height - pad * 2 - gap) * 0.5;
      this.panelRects = [
        { id: "skin", ...PANEL_META.skin, x: pad, y: pad, w: pw, h: ph },
        { id: "frontline", ...PANEL_META.frontline, x: pad + pw + gap, y: pad, w: pw, h: ph },
        { id: "lymph", ...PANEL_META.lymph, x: pad, y: pad + ph + gap, w: pw, h: ph },
        { id: "treg", ...PANEL_META.treg, x: pad + pw + gap, y: pad + ph + gap, w: pw, h: ph }
      ];
      return this.panelRects;
    }
    hitTestPanel(x, y) {
      for (const r of this.panelRects) {
        if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) {
          return {
            panel: r,
            nx: (x - r.x) / r.w,
            ny: (y - r.y) / r.h
          };
        }
      }
      return null;
    }
    render(ctx2, sim2, strokePoints2, strokeColor) {
      ctx2.fillStyle = COLORS.bgDeep;
      ctx2.fillRect(0, 0, this.width, this.height);
      this.drawInterPanelConduits(ctx2, sim2);
      for (const rect of this.panelRects) {
        this.drawPanel(ctx2, rect, sim2);
      }
      if (strokePoints2.length > 1) {
        this.drawGestureTrail(ctx2, strokePoints2, strokeColor);
      }
    }
    drawInterPanelConduits(ctx2, sim2) {
      if (this.panelRects.length < 4) return;
      const [skin, frontline, lymph, treg] = this.panelRects;
      const pulse = 0.45 + 0.35 * Math.sin(sim2.time * 3.5);
      ctx2.save();
      ctx2.lineWidth = 3;
      ctx2.strokeStyle = `rgba(34, 227, 246, ${0.22 + pulse * 0.25})`;
      ctx2.beginPath();
      ctx2.moveTo(skin.x + skin.w, skin.y + skin.h * 0.5);
      ctx2.lineTo(frontline.x, frontline.y + frontline.h * 0.5);
      ctx2.moveTo(lymph.x + lymph.w * 0.72, lymph.y);
      ctx2.lineTo(frontline.x + frontline.w * 0.28, frontline.y + frontline.h);
      ctx2.moveTo(treg.x + treg.w * 0.5, treg.y);
      ctx2.lineTo(frontline.x + frontline.w * 0.5, frontline.y + frontline.h);
      ctx2.stroke();
      ctx2.restore();
    }
    drawPanel(ctx2, rect, sim2) {
      const status = sim2.panels[rect.id];
      const r = 14;
      ctx2.save();
      this.roundRectPath(ctx2, rect.x, rect.y, rect.w, rect.h, r);
      ctx2.clip();
      const bgGrad = ctx2.createRadialGradient(
        rect.x + rect.w * 0.5,
        rect.y + rect.h * 0.55,
        12,
        rect.x + rect.w * 0.5,
        rect.y + rect.h * 0.55,
        Math.max(rect.w, rect.h) * 0.85
      );
      if (rect.id === "skin") {
        bgGrad.addColorStop(0, "#0f2b47");
        bgGrad.addColorStop(1, "#071628");
      } else if (rect.id === "frontline") {
        bgGrad.addColorStop(0, "#162544");
        bgGrad.addColorStop(1, "#091326");
      } else if (rect.id === "lymph") {
        bgGrad.addColorStop(0, "#1e1c47");
        bgGrad.addColorStop(1, "#0a1228");
      } else {
        bgGrad.addColorStop(0, "#0d2e3d");
        bgGrad.addColorStop(1, "#061522");
      }
      ctx2.fillStyle = bgGrad;
      ctx2.fillRect(rect.x, rect.y, rect.w, rect.h);
      this.drawCellularBackdrop(ctx2, rect, sim2.time);
      if (status.biolumPulse > 0.01) {
        ctx2.save();
        ctx2.globalAlpha = status.biolumPulse * 0.38;
        const pulseGrad = ctx2.createRadialGradient(
          rect.x + rect.w * 0.5,
          rect.y + rect.h * 0.5,
          8,
          rect.x + rect.w * 0.5,
          rect.y + rect.h * 0.5,
          Math.max(rect.w, rect.h) * 0.72
        );
        pulseGrad.addColorStop(0, status.biolumColor);
        pulseGrad.addColorStop(1, "transparent");
        ctx2.fillStyle = pulseGrad;
        ctx2.fillRect(rect.x, rect.y, rect.w, rect.h);
        ctx2.restore();
      }
      if (rect.id === "skin") {
        this.drawSkinPanel(ctx2, rect, sim2);
      } else if (rect.id === "frontline") {
        this.drawFrontlinePanel(ctx2, rect, sim2);
      } else if (rect.id === "lymph") {
        this.drawLymphPanel(ctx2, rect, sim2);
      } else if (rect.id === "treg") {
        this.drawTregPanel(ctx2, rect, sim2);
      }
      for (const p of sim2.pathogens) {
        if (p.panel === rect.id) this.drawPathogen(ctx2, rect, p, sim2.time);
      }
      for (const u of sim2.units) {
        if (u.panel === rect.id) this.drawUnit(ctx2, rect, u, sim2.time);
      }
      this.drawParticles(ctx2, rect, sim2);
      this.drawFloatingTexts(ctx2, rect, sim2);
      this.drawPanelHeader(ctx2, rect, sim2);
      if (status.necrosis) {
        this.drawNecrosisOverlay(ctx2, rect, status.stabilizeProgress, sim2.time);
      }
      ctx2.restore();
      ctx2.save();
      this.roundRectPath(ctx2, rect.x, rect.y, rect.w, rect.h, r);
      if (status.necrosis) {
        ctx2.strokeStyle = COLORS.necrosis;
        ctx2.lineWidth = 2.6;
        ctx2.shadowColor = COLORS.necrosis;
        ctx2.shadowBlur = 14;
      } else if (status.biolumPulse > 0.05) {
        ctx2.strokeStyle = status.biolumColor;
        ctx2.lineWidth = 2.6;
        ctx2.shadowColor = status.biolumColor;
        ctx2.shadowBlur = 18 * status.biolumPulse;
      } else {
        ctx2.strokeStyle = "rgba(72, 219, 251, 0.28)";
        ctx2.lineWidth = 1.4;
      }
      ctx2.stroke();
      ctx2.restore();
    }
    drawCellularBackdrop(ctx2, rect, time) {
      ctx2.save();
      ctx2.strokeStyle = COLORS.gridLine;
      ctx2.lineWidth = 1;
      const step = Math.max(32, Math.min(48, rect.w * 0.085));
      for (let x = rect.x + step; x < rect.x + rect.w; x += step) {
        ctx2.beginPath();
        ctx2.moveTo(x, rect.y + 30);
        ctx2.lineTo(x, rect.y + rect.h);
        ctx2.stroke();
      }
      for (let y = rect.y + 38; y < rect.y + rect.h; y += step) {
        ctx2.beginPath();
        ctx2.moveTo(rect.x, y);
        ctx2.lineTo(rect.x + rect.w, y);
        ctx2.stroke();
      }
      ctx2.fillStyle = "rgba(110, 224, 255, 0.05)";
      for (let i = 0; i < 6; i++) {
        const bx = rect.x + ((i * 197 + time * 8) % rect.w + rect.w) % rect.w;
        const by = rect.y + 44 + ((i * 113 + Math.sin(time + i) * 14) % (rect.h - 56) + (rect.h - 56)) % (rect.h - 56);
        ctx2.beginPath();
        ctx2.arc(bx, by, 7 + i % 3 * 4, 0, Math.PI * 2);
        ctx2.fill();
      }
      ctx2.restore();
    }
    drawSkinPanel(ctx2, rect, sim2) {
      const wallY = rect.y + rect.h * 0.29;
      const cellCount = 12;
      const cellW = (rect.w - 20) / cellCount;
      const cellH = Math.max(16, rect.h * 0.085);
      for (let i = 0; i < cellCount; i++) {
        const cx = rect.x + 10 + i * cellW + cellW * 0.5;
        const nx = (cx - rect.x) / rect.w;
        const breached = sim2.breaches.some((b) => Math.abs(b.nx - nx) < 0.065);
        if (breached) continue;
        ctx2.save();
        this.roundRectPath(ctx2, cx - cellW * 0.45, wallY - cellH * 0.5, cellW * 0.9, cellH, 6);
        ctx2.fillStyle = "#184b6b";
        ctx2.fill();
        ctx2.strokeStyle = "#3ad4eb";
        ctx2.lineWidth = 1.4;
        ctx2.stroke();
        ctx2.fillStyle = "rgba(58, 212, 235, 0.45)";
        ctx2.beginPath();
        ctx2.arc(cx, wallY, Math.min(4, cellH * 0.2), 0, Math.PI * 2);
        ctx2.fill();
        ctx2.restore();
      }
      for (const b of sim2.breaches) {
        const bx = rect.x + b.nx * rect.w;
        const by = rect.y + b.ny * rect.h;
        const pulse = 1 + 0.16 * Math.sin(b.pulsePhase);
        const rad = Math.min(rect.w, rect.h) * 0.075 * pulse;
        ctx2.save();
        ctx2.fillStyle = "rgba(255, 94, 120, 0.28)";
        ctx2.beginPath();
        ctx2.arc(bx, by, rad * 1.45, 0, Math.PI * 2);
        ctx2.fill();
        ctx2.strokeStyle = COLORS.coral;
        ctx2.lineWidth = 2.4;
        ctx2.setLineDash([5, 4]);
        ctx2.beginPath();
        ctx2.arc(bx, by, rad, 0, Math.PI * 2);
        ctx2.stroke();
        ctx2.setLineDash([]);
        ctx2.fillStyle = COLORS.white;
        ctx2.font = '700 10px "Chakra Petch", sans-serif';
        ctx2.textAlign = "center";
        ctx2.fillText("SEAL", bx, by + 3.5);
        ctx2.restore();
      }
      for (const ring of sim2.complementRings) {
        const rx = rect.x + ring.nx * rect.w;
        const ry = rect.y + ring.ny * rect.h;
        const rad = ring.radius * Math.min(rect.w, rect.h);
        ctx2.save();
        ctx2.globalAlpha = ring.alpha;
        ctx2.strokeStyle = COLORS.cyan;
        ctx2.lineWidth = 2.6;
        ctx2.shadowColor = COLORS.cyan;
        ctx2.shadowBlur = 10;
        ctx2.beginPath();
        ctx2.arc(rx, ry, rad, 0, Math.PI * 2);
        ctx2.stroke();
        ctx2.restore();
      }
    }
    drawFrontlinePanel(ctx2, rect, sim2) {
      ctx2.save();
      ctx2.strokeStyle = "rgba(255, 94, 120, 0.14)";
      ctx2.lineWidth = Math.max(10, rect.h * 0.06);
      ctx2.lineCap = "round";
      ctx2.beginPath();
      ctx2.moveTo(rect.x + 12, rect.y + rect.h * 0.38);
      ctx2.bezierCurveTo(
        rect.x + rect.w * 0.35,
        rect.y + rect.h * 0.25,
        rect.x + rect.w * 0.65,
        rect.y + rect.h * 0.68,
        rect.x + rect.w - 12,
        rect.y + rect.h * 0.56
      );
      ctx2.stroke();
      if (sim2.integrity < 40) {
        ctx2.fillStyle = `rgba(255, 46, 85, ${0.08 + 0.06 * Math.sin(sim2.time * 6)})`;
        ctx2.fillRect(rect.x, rect.y, rect.w, rect.h);
      }
      ctx2.restore();
    }
    drawLymphPanel(ctx2, rect, sim2) {
      const counts = sim2.getArmoredCounts();
      const minDim = Math.min(rect.w, rect.h);
      const cx = rect.x + rect.w * 0.5;
      const cy = rect.y + rect.h * 0.33;
      ctx2.save();
      ctx2.strokeStyle = "rgba(240, 86, 216, 0.32)";
      ctx2.lineWidth = 1.6;
      ctx2.setLineDash([6, 6]);
      ctx2.beginPath();
      ctx2.arc(cx, cy, minDim * 0.12, sim2.time * 0.7, sim2.time * 0.7 + Math.PI * 2);
      ctx2.stroke();
      ctx2.setLineDash([]);
      const totalArmored = counts.triangle + counts.circle + counts.diamond;
      ctx2.fillStyle = totalArmored > 0 ? COLORS.magenta : COLORS.muted;
      ctx2.font = '700 11px "Chakra Petch", sans-serif';
      ctx2.textAlign = "center";
      ctx2.fillText(
        totalArmored > 0 ? `${totalArmored} MUTATED ARMOR DETECTED` : "ANTIGEN SCANNER: CLEAR",
        cx,
        cy + 4
      );
      ctx2.restore();
      const hubs = [
        { shape: "triangle", x: 0.24, y: 0.6, key: "Q" },
        { shape: "circle", x: 0.5, y: 0.6, key: "W" },
        { shape: "diamond", x: 0.76, y: 0.6, key: "E" }
      ];
      for (const hub of hubs) {
        const hx = rect.x + hub.x * rect.w;
        const hy = rect.y + hub.y * rect.h;
        const rad = Math.max(18, Math.min(44, minDim * 0.155));
        const selected = sim2.selectedArmor === hub.shape;
        const activeThreat = counts[hub.shape] > 0;
        const color = ARMOR_COLORS[hub.shape];
        ctx2.save();
        if (activeThreat) {
          const pr = rad + 6 + Math.sin(sim2.time * 6) * 4;
          ctx2.strokeStyle = color;
          ctx2.globalAlpha = 0.55;
          ctx2.lineWidth = 2;
          ctx2.beginPath();
          ctx2.arc(hx, hy, pr, 0, Math.PI * 2);
          ctx2.stroke();
          ctx2.globalAlpha = 1;
        }
        ctx2.fillStyle = selected ? "rgba(30, 52, 92, 0.95)" : "rgba(10, 22, 44, 0.88)";
        ctx2.beginPath();
        ctx2.arc(hx, hy, rad, 0, Math.PI * 2);
        ctx2.fill();
        ctx2.strokeStyle = selected ? color : "rgba(143, 180, 212, 0.32)";
        ctx2.lineWidth = selected ? 3 : 1.5;
        if (selected) {
          ctx2.shadowColor = color;
          ctx2.shadowBlur = 14;
        }
        ctx2.stroke();
        ctx2.shadowBlur = 0;
        this.drawArmorGlyph(ctx2, hx, hy - 2, rad * 0.48, hub.shape, color);
        ctx2.fillStyle = activeThreat ? color : COLORS.muted;
        ctx2.font = '700 11px "Space Mono", monospace';
        ctx2.textAlign = "center";
        ctx2.fillText(
          activeThreat ? `\xD7${counts[hub.shape]} FIRE` : `[${hub.key}]`,
          hx,
          hy + rad + 14
        );
        ctx2.restore();
      }
    }
    drawTregPanel(ctx2, rect, sim2) {
      ctx2.save();
      const feverRatio = sim2.fever / 100;
      const waveColor = feverRatio > 0.72 ? COLORS.coral : feverRatio > 0.45 ? COLORS.amber : COLORS.lime;
      ctx2.strokeStyle = waveColor;
      ctx2.globalAlpha = 0.35;
      ctx2.lineWidth = 2.2;
      ctx2.beginPath();
      const baseY = rect.y + rect.h * 0.76;
      const amp = 6 + feverRatio * 20;
      const freq = 0.03 + feverRatio * 0.04;
      for (let x = rect.x + 10; x < rect.x + rect.w - 10; x += 6) {
        const y = baseY + Math.sin(x * freq + sim2.time * (3 + feverRatio * 6)) * amp;
        if (x === rect.x + 10) ctx2.moveTo(x, y);
        else ctx2.lineTo(x, y);
      }
      ctx2.stroke();
      ctx2.restore();
      const minDim = Math.min(rect.w, rect.h);
      for (const c of sim2.cytokines) {
        const cx = rect.x + c.nx * rect.w;
        const cy = rect.y + c.ny * rect.h;
        const rad = c.radius * minDim;
        const pulse = 1 + 0.14 * Math.sin(c.phase);
        ctx2.save();
        const grad = ctx2.createRadialGradient(cx, cy, 2, cx, cy, rad * 1.8 * pulse);
        grad.addColorStop(0, "rgba(255, 184, 48, 0.92)");
        grad.addColorStop(0.5, "rgba(255, 94, 120, 0.55)");
        grad.addColorStop(1, "rgba(255, 94, 120, 0)");
        ctx2.fillStyle = grad;
        ctx2.beginPath();
        ctx2.arc(cx, cy, rad * 1.8 * pulse, 0, Math.PI * 2);
        ctx2.fill();
        ctx2.fillStyle = "#fff0c2";
        ctx2.beginPath();
        ctx2.arc(cx, cy, rad * 0.42, 0, Math.PI * 2);
        ctx2.fill();
        ctx2.restore();
      }
    }
    drawPathogen(ctx2, rect, p, time) {
      const x = rect.x + p.nx * rect.w;
      const y = rect.y + p.ny * rect.h;
      const rad = Math.max(9, p.radius * Math.min(rect.w, rect.h));
      ctx2.save();
      ctx2.translate(x, y);
      if (p.tagged) {
        ctx2.strokeStyle = COLORS.cyan;
        ctx2.lineWidth = 2;
        ctx2.setLineDash([4, 3]);
        ctx2.beginPath();
        ctx2.arc(0, 0, rad * 1.48, time * 2, time * 2 + Math.PI * 2);
        ctx2.stroke();
        ctx2.setLineDash([]);
      }
      if (p.kind === "bacteria") {
        const angle = Math.atan2(p.vy, p.vx);
        ctx2.rotate(angle);
        ctx2.strokeStyle = "rgba(255, 134, 152, 0.8)";
        ctx2.lineWidth = 1.8;
        ctx2.beginPath();
        ctx2.moveTo(-rad * 0.9, 0);
        ctx2.quadraticCurveTo(
          -rad * 1.5,
          Math.sin(p.wobblePhase * 2) * rad * 0.55,
          -rad * 2.1,
          Math.cos(p.wobblePhase * 2) * rad * 0.35
        );
        ctx2.stroke();
        this.roundRectPath(ctx2, -rad * 1.05, -rad * 0.62, rad * 2.1, rad * 1.24, rad * 0.62);
        ctx2.fillStyle = p.hitFlash > 0.2 ? "#ffffff" : "#ff526f";
        ctx2.fill();
        ctx2.strokeStyle = "#ff9eb0";
        ctx2.lineWidth = 1.6;
        ctx2.stroke();
        ctx2.fillStyle = "#991834";
        ctx2.beginPath();
        ctx2.arc(-rad * 0.35, 0, rad * 0.2, 0, Math.PI * 2);
        ctx2.arc(rad * 0.35, 0, rad * 0.2, 0, Math.PI * 2);
        ctx2.fill();
      } else {
        const spikes = 8;
        ctx2.rotate(p.wobblePhase * 0.3);
        ctx2.strokeStyle = "#ff7be5";
        ctx2.lineWidth = 2;
        for (let s = 0; s < spikes; s++) {
          const a = Math.PI * 2 * s / spikes;
          ctx2.beginPath();
          ctx2.moveTo(Math.cos(a) * rad * 0.7, Math.sin(a) * rad * 0.7);
          ctx2.lineTo(Math.cos(a) * rad * 1.32, Math.sin(a) * rad * 1.32);
          ctx2.stroke();
          ctx2.fillStyle = "#ff7be5";
          ctx2.beginPath();
          ctx2.arc(Math.cos(a) * rad * 1.35, Math.sin(a) * rad * 1.35, 2.2, 0, Math.PI * 2);
          ctx2.fill();
        }
        ctx2.beginPath();
        for (let s = 0; s < 6; s++) {
          const a = Math.PI * 2 * s / 6;
          const px = Math.cos(a) * rad * 0.92;
          const py = Math.sin(a) * rad * 0.92;
          if (s === 0) ctx2.moveTo(px, py);
          else ctx2.lineTo(px, py);
        }
        ctx2.closePath();
        ctx2.fillStyle = p.hitFlash > 0.2 ? "#ffffff" : "#a93dff";
        ctx2.fill();
        ctx2.strokeStyle = "#f0a6ff";
        ctx2.lineWidth = 1.6;
        ctx2.stroke();
      }
      ctx2.restore();
      if (p.armor) {
        const aColor = ARMOR_COLORS[p.armor];
        ctx2.save();
        ctx2.shadowColor = aColor;
        ctx2.shadowBlur = 12;
        this.drawArmorGlyph(ctx2, x, y, rad * 1.55, p.armor, aColor);
        ctx2.restore();
      }
    }
    drawUnit(ctx2, rect, u, time) {
      const x = rect.x + u.nx * rect.w;
      const y = rect.y + u.ny * rect.h;
      const rad = Math.max(10, u.radius * Math.min(rect.w, rect.h));
      ctx2.save();
      ctx2.translate(x, y);
      if (u.type === "macrophage") {
        ctx2.beginPath();
        const lobes = 10;
        for (let i = 0; i <= 36; i++) {
          const a = Math.PI * 2 * i / 36;
          const r = rad * (1 + 0.14 * Math.sin(a * lobes * 0.5 + u.pulsePhase));
          const px = Math.cos(a) * r;
          const py = Math.sin(a) * r;
          if (i === 0) ctx2.moveTo(px, py);
          else ctx2.lineTo(px, py);
        }
        ctx2.closePath();
        ctx2.fillStyle = "rgba(34, 227, 246, 0.28)";
        ctx2.fill();
        ctx2.strokeStyle = COLORS.cyan;
        ctx2.lineWidth = 2.4;
        ctx2.shadowColor = COLORS.cyan;
        ctx2.shadowBlur = 10;
        ctx2.stroke();
        ctx2.shadowBlur = 0;
        ctx2.fillStyle = "#0e6d8c";
        ctx2.beginPath();
        ctx2.arc(0, 0, rad * 0.45, 0, Math.PI * 2);
        ctx2.fill();
        ctx2.fillStyle = COLORS.white;
        ctx2.beginPath();
        ctx2.arc(-rad * 0.18, -rad * 0.08, 2.2, 0, Math.PI * 2);
        ctx2.arc(rad * 0.18, -rad * 0.08, 2.2, 0, Math.PI * 2);
        ctx2.fill();
      } else if (u.type === "neutrophil") {
        ctx2.fillStyle = "rgba(255, 184, 48, 0.3)";
        ctx2.strokeStyle = COLORS.amber;
        ctx2.lineWidth = 2.3;
        ctx2.shadowColor = COLORS.amber;
        ctx2.shadowBlur = 10;
        ctx2.beginPath();
        ctx2.arc(0, 0, rad, 0, Math.PI * 2);
        ctx2.fill();
        ctx2.stroke();
        ctx2.shadowBlur = 0;
        ctx2.fillStyle = "#ffb830";
        for (let k = 0; k < 3; k++) {
          const a = Math.PI * 2 * k / 3 + time * 1.4;
          ctx2.beginPath();
          ctx2.arc(Math.cos(a) * rad * 0.34, Math.sin(a) * rad * 0.34, rad * 0.22, 0, Math.PI * 2);
          ctx2.fill();
        }
      } else if (u.type === "antibody") {
        const col = ARMOR_COLORS[u.armorMatch ?? "triangle"];
        ctx2.rotate(time * 2.5);
        ctx2.strokeStyle = col;
        ctx2.lineWidth = 3;
        ctx2.lineCap = "round";
        ctx2.shadowColor = col;
        ctx2.shadowBlur = 12;
        ctx2.beginPath();
        ctx2.moveTo(0, rad * 0.9);
        ctx2.lineTo(0, 0);
        ctx2.lineTo(-rad * 0.72, -rad * 0.72);
        ctx2.moveTo(0, 0);
        ctx2.lineTo(rad * 0.72, -rad * 0.72);
        ctx2.stroke();
      } else if (u.type === "treg") {
        const pulse = 1 + 0.08 * Math.sin(u.pulsePhase);
        ctx2.beginPath();
        for (let s = 0; s < 6; s++) {
          const a = Math.PI * 2 * s / 6 + time * 0.4;
          const px = Math.cos(a) * rad * pulse;
          const py = Math.sin(a) * rad * pulse;
          if (s === 0) ctx2.moveTo(px, py);
          else ctx2.lineTo(px, py);
        }
        ctx2.closePath();
        ctx2.fillStyle = "rgba(71, 240, 150, 0.28)";
        ctx2.fill();
        ctx2.strokeStyle = COLORS.lime;
        ctx2.lineWidth = 2.4;
        ctx2.shadowColor = COLORS.lime;
        ctx2.shadowBlur = 12;
        ctx2.stroke();
        ctx2.shadowBlur = 0;
        ctx2.strokeStyle = COLORS.white;
        ctx2.lineWidth = 2;
        ctx2.beginPath();
        ctx2.moveTo(-rad * 0.45, 0);
        ctx2.bezierCurveTo(-rad * 0.2, -rad * 0.4, rad * 0.2, rad * 0.4, rad * 0.45, 0);
        ctx2.stroke();
      }
      ctx2.restore();
    }
    drawArmorGlyph(ctx2, x, y, r, shape, color) {
      ctx2.save();
      ctx2.strokeStyle = color;
      ctx2.lineWidth = 2.6;
      ctx2.beginPath();
      if (shape === "triangle") {
        ctx2.moveTo(x, y - r);
        ctx2.lineTo(x + r * 0.92, y + r * 0.72);
        ctx2.lineTo(x - r * 0.92, y + r * 0.72);
        ctx2.closePath();
      } else if (shape === "circle") {
        ctx2.arc(x, y, r * 0.85, 0, Math.PI * 2);
      } else {
        ctx2.moveTo(x, y - r);
        ctx2.lineTo(x + r * 0.85, y);
        ctx2.lineTo(x, y + r);
        ctx2.lineTo(x - r * 0.85, y);
        ctx2.closePath();
      }
      ctx2.stroke();
      ctx2.restore();
    }
    drawParticles(ctx2, rect, sim2) {
      const minDim = Math.min(rect.w, rect.h);
      for (const pt of sim2.particles) {
        if (pt.panel !== rect.id) continue;
        const x = rect.x + pt.nx * rect.w;
        const y = rect.y + pt.ny * rect.h;
        const alpha = Math.max(0, pt.life / pt.maxLife);
        ctx2.save();
        ctx2.globalAlpha = alpha;
        if (pt.ring) {
          const rad = (1 - alpha) * minDim * 0.22 + 8;
          ctx2.strokeStyle = pt.color;
          ctx2.lineWidth = 2.4;
          ctx2.beginPath();
          ctx2.arc(x, y, rad, 0, Math.PI * 2);
          ctx2.stroke();
        } else {
          ctx2.fillStyle = pt.color;
          ctx2.beginPath();
          ctx2.arc(x, y, Math.max(2, pt.radius * minDim), 0, Math.PI * 2);
          ctx2.fill();
        }
        ctx2.restore();
      }
    }
    drawFloatingTexts(ctx2, rect, sim2) {
      for (const ft of sim2.floatingTexts) {
        if (ft.panel !== rect.id) continue;
        const x = rect.x + ft.nx * rect.w;
        const y = rect.y + ft.ny * rect.h;
        const alpha = Math.min(1, ft.life / ft.maxLife * 1.4);
        ctx2.save();
        ctx2.globalAlpha = alpha;
        ctx2.font = '700 12px "Chakra Petch", sans-serif';
        ctx2.textAlign = "center";
        ctx2.fillStyle = "rgba(4, 12, 24, 0.85)";
        ctx2.fillText(ft.text, x + 1, y + 1);
        ctx2.fillStyle = ft.color;
        ctx2.fillText(ft.text, x, y);
        ctx2.restore();
      }
    }
    drawPanelHeader(ctx2, rect, sim2) {
      ctx2.save();
      ctx2.fillStyle = "rgba(5, 16, 30, 0.82)";
      ctx2.fillRect(rect.x, rect.y, rect.w, 30);
      ctx2.fillStyle = rect.accent;
      ctx2.fillRect(rect.x + 10, rect.y + 8, 4, 14);
      ctx2.fillStyle = COLORS.white;
      ctx2.font = '700 12px "Chakra Petch", sans-serif';
      ctx2.textAlign = "left";
      ctx2.fillText(rect.title, rect.x + 20, rect.y + 19);
      if (rect.w > 340) {
        ctx2.fillStyle = COLORS.muted;
        ctx2.font = '400 11px "Chakra Petch", sans-serif';
        ctx2.textAlign = "right";
        ctx2.fillText(rect.subtitle, rect.x + rect.w - 12, rect.y + 19);
      }
      ctx2.strokeStyle = "rgba(72, 219, 251, 0.16)";
      ctx2.lineWidth = 1;
      ctx2.beginPath();
      ctx2.moveTo(rect.x, rect.y + 30);
      ctx2.lineTo(rect.x + rect.w, rect.y + 30);
      ctx2.stroke();
      if (rect.id === "frontline") {
        const count = sim2.pathogens.filter((p) => p.panel === "frontline").length;
        if (count > 0 && rect.w <= 340) {
          ctx2.fillStyle = COLORS.coral;
          ctx2.font = '700 11px "Space Mono", monospace';
          ctx2.textAlign = "right";
          ctx2.fillText(`${count} HOSTILES`, rect.x + rect.w - 10, rect.y + 19);
        }
      }
      ctx2.restore();
    }
    drawNecrosisOverlay(ctx2, rect, progress, time) {
      ctx2.save();
      ctx2.fillStyle = `rgba(38, 6, 18, ${0.72 + 0.08 * Math.sin(time * 7)})`;
      ctx2.fillRect(rect.x, rect.y, rect.w, rect.h);
      ctx2.strokeStyle = "rgba(255, 46, 85, 0.55)";
      ctx2.lineWidth = 2;
      const cx = rect.x + rect.w * 0.5;
      const cy = rect.y + rect.h * 0.52;
      for (let i = 0; i < 6; i++) {
        const a = Math.PI * 2 * i / 6 + 0.3;
        ctx2.beginPath();
        ctx2.moveTo(cx, cy);
        ctx2.lineTo(cx + Math.cos(a) * rect.w * 0.22, cy + Math.sin(a) * rect.h * 0.2);
        ctx2.lineTo(cx + Math.cos(a + 0.22) * rect.w * 0.42, cy + Math.sin(a + 0.22) * rect.h * 0.4);
        ctx2.stroke();
      }
      const plateW = Math.min(240, rect.w * 0.8);
      const plateH = 74;
      this.roundRectPath(ctx2, cx - plateW * 0.5, cy - plateH * 0.5, plateW, plateH, 12);
      ctx2.fillStyle = "rgba(18, 6, 14, 0.94)";
      ctx2.fill();
      ctx2.strokeStyle = COLORS.necrosis;
      ctx2.lineWidth = 2;
      ctx2.stroke();
      ctx2.fillStyle = "#ff7b96";
      ctx2.font = '700 13px "Chakra Petch", sans-serif';
      ctx2.textAlign = "center";
      ctx2.fillText("LOCALIZED NECROSIS", cx, cy - 12);
      ctx2.fillStyle = COLORS.white;
      ctx2.font = '400 11px "Chakra Petch", sans-serif';
      ctx2.fillText("TAP / DRAW TO CLEAR NECROSIS", cx, cy + 4);
      const barW = plateW - 32;
      const barX = cx - barW * 0.5;
      const barY = cy + 14;
      ctx2.fillStyle = "rgba(255, 255, 255, 0.14)";
      this.roundRectPath(ctx2, barX, barY, barW, 10, 5);
      ctx2.fill();
      ctx2.fillStyle = COLORS.lime;
      this.roundRectPath(ctx2, barX, barY, Math.max(4, barW * progress), 10, 5);
      ctx2.fill();
      ctx2.restore();
    }
    drawGestureTrail(ctx2, points, color) {
      ctx2.save();
      ctx2.lineCap = "round";
      ctx2.lineJoin = "round";
      ctx2.strokeStyle = color;
      ctx2.lineWidth = 8;
      ctx2.globalAlpha = 0.35;
      ctx2.shadowColor = color;
      ctx2.shadowBlur = 18;
      ctx2.beginPath();
      ctx2.moveTo(points[0].x, points[0].y);
      for (let i = 1; i < points.length; i++) {
        ctx2.lineTo(points[i].x, points[i].y);
      }
      ctx2.stroke();
      ctx2.globalAlpha = 0.96;
      ctx2.strokeStyle = "#ffffff";
      ctx2.lineWidth = 3;
      ctx2.stroke();
      ctx2.restore();
    }
    roundRectPath(ctx2, x, y, w, h, r) {
      const rr = Math.min(r, w * 0.5, h * 0.5);
      ctx2.beginPath();
      ctx2.moveTo(x + rr, y);
      ctx2.arcTo(x + w, y, x + w, y + h, rr);
      ctx2.arcTo(x + w, y + h, x, y + h, rr);
      ctx2.arcTo(x, y + h, x, y, rr);
      ctx2.arcTo(x, y, x + w, y, rr);
      ctx2.closePath();
    }
  };

  // src/simulation.ts
  var ImmuneSimulation = class {
    screen = "title";
    score = 0;
    bestScore = 0;
    wave = 1;
    endless = false;
    integrity = 100;
    // 0..100
    fever = 14;
    // 0..100 (maps to 36.6°C .. 41.6°C)
    atp = 100;
    // 0..100 resource for summoning
    selectedUnit = "macrophage";
    selectedArmor = "triangle";
    time = 0;
    breaches = [];
    complementRings = [];
    pathogens = [];
    units = [];
    cytokines = [];
    particles = [];
    floatingTexts = [];
    panels = {
      skin: this.createPanelStatus(),
      frontline: this.createPanelStatus(),
      lymph: this.createPanelStatus(),
      treg: this.createPanelStatus()
    };
    unitCooldowns = {
      macrophage: 0,
      neutrophil: 0,
      antibody: 0,
      treg: 0
    };
    nextId = 1;
    waveConfig = getWaveConfig(1);
    spawnedInWave = 0;
    clearedInWave = 0;
    spawnTimer = 0.8;
    breachTimer = 2;
    cytokineTimer = 3;
    mutationTimer = 5.5;
    necrosisCooldown = 4;
    waveTransitionTimer = 0;
    callbacks;
    constructor(callbacks) {
      this.callbacks = callbacks;
      this.seedAmbientScene();
    }
    createPanelStatus() {
      return {
        necrosis: false,
        necrosisTimer: 0,
        stabilizeProgress: 0,
        biolumPulse: 0,
        biolumColor: COLORS.cyan,
        flashDanger: 0
      };
    }
    seedAmbientScene() {
      this.breaches = [];
      this.complementRings = [];
      this.pathogens = [];
      this.units = [];
      this.cytokines = [];
      this.particles = [];
      this.floatingTexts = [];
      for (let i = 0; i < 3; i++) {
        this.units.push({
          id: this.nextId++,
          panel: "frontline",
          type: i === 0 ? "macrophage" : i === 1 ? "neutrophil" : "antibody",
          nx: 0.25 + i * 0.25,
          ny: 0.45 + i % 2 * 0.2,
          vx: (i % 2 === 0 ? 1 : -1) * 0.04,
          vy: 0.03,
          life: 99,
          maxLife: 99,
          radius: 0.055,
          actionCooldown: 0,
          armorMatch: "triangle",
          pulsePhase: i * 1.8,
          engulfCount: 0
        });
      }
      for (let i = 0; i < 3; i++) {
        this.units.push({
          id: this.nextId++,
          panel: "treg",
          type: "treg",
          nx: 0.25 + i * 0.25,
          ny: 0.55,
          vx: 0.03,
          vy: -0.02,
          life: 99,
          maxLife: 99,
          radius: 0.05,
          actionCooldown: 0,
          pulsePhase: i * 2.1,
          engulfCount: 0
        });
      }
      for (let i = 0; i < 4; i++) {
        this.pathogens.push({
          id: this.nextId++,
          panel: i < 2 ? "skin" : "frontline",
          kind: i % 2 === 0 ? "bacteria" : "virus",
          nx: 0.2 + i * 0.2,
          ny: 0.52,
          vx: 0.035,
          vy: 0.025,
          hp: 2,
          maxHp: 2,
          radius: 0.035,
          tagged: i === 1,
          armor: i === 3 ? "triangle" : null,
          armorHp: i === 3 ? 1 : 0,
          wobblePhase: i * 1.4,
          hitFlash: 0,
          mutatedRecently: 0
        });
      }
    }
    startNewGame() {
      this.screen = "playing";
      this.score = 0;
      this.wave = 1;
      this.endless = false;
      this.integrity = 100;
      this.fever = 15;
      this.atp = 100;
      this.selectedUnit = "macrophage";
      this.selectedArmor = "triangle";
      this.breaches = [];
      this.complementRings = [];
      this.pathogens = [];
      this.units = [];
      this.cytokines = [];
      this.particles = [];
      this.floatingTexts = [];
      this.panels = {
        skin: this.createPanelStatus(),
        frontline: this.createPanelStatus(),
        lymph: this.createPanelStatus(),
        treg: this.createPanelStatus()
      };
      this.unitCooldowns = { macrophage: 0, neutrophil: 0, antibody: 0, treg: 0 };
      this.setupWave(1);
      this.spawnUnitInternal("frontline", "macrophage", 0.42, 0.56);
      this.spawnUnitInternal("treg", "treg", 0.5, 0.58);
    }
    startEndless() {
      this.endless = true;
      this.screen = "playing";
      this.integrity = Math.min(100, this.integrity + 35);
      this.fever = Math.max(15, this.fever - 25);
      this.atp = 100;
      this.setupWave(this.wave + 1);
    }
    setupWave(waveNum) {
      this.wave = waveNum;
      this.waveConfig = getWaveConfig(waveNum);
      this.spawnedInWave = 0;
      this.clearedInWave = 0;
      this.spawnTimer = 0.7;
      this.breachTimer = 1.2;
      this.cytokineTimer = 2.6;
      this.mutationTimer = Math.max(3.5, 6.2 - waveNum * 0.45);
      this.waveTransitionTimer = 0;
      this.createBreach();
      this.callbacks.onBanner(`Wave ${waveNum} \u2014 ${this.waveConfig.name}`);
    }
    getClearancePercent() {
      if (this.waveConfig.totalSpawns <= 0) return 0;
      return Math.min(100, Math.round(this.clearedInWave / this.waveConfig.totalSpawns * 100));
    }
    getFeverCelsius() {
      return 36.5 + this.fever / 100 * 5;
    }
    getNecrosisPanels() {
      return Object.keys(this.panels).filter((id) => this.panels[id].necrosis);
    }
    getArmoredCounts() {
      const counts = { triangle: 0, circle: 0, diamond: 0 };
      for (const p of this.pathogens) {
        if (p.armor) counts[p.armor]++;
      }
      return counts;
    }
    step(dt) {
      const clampedDt = Math.min(0.05, Math.max(1e-3, dt));
      this.time += clampedDt;
      if (this.screen !== "playing") {
        this.stepAmbient(clampedDt);
        return;
      }
      this.atp = Math.min(100, this.atp + 12.5 * clampedDt);
      for (const k of Object.keys(this.unitCooldowns)) {
        if (this.unitCooldowns[k] > 0) {
          this.unitCooldowns[k] = Math.max(0, this.unitCooldowns[k] - clampedDt);
        }
      }
      for (const id of Object.keys(this.panels)) {
        const st = this.panels[id];
        if (st.biolumPulse > 0) st.biolumPulse = Math.max(0, st.biolumPulse - clampedDt * 1.45);
        if (st.flashDanger > 0) st.flashDanger = Math.max(0, st.flashDanger - clampedDt * 2.2);
        if (st.necrosis) {
          st.necrosisTimer += clampedDt;
          if (this.fever < 62 && this.integrity > 35) {
            st.stabilizeProgress += clampedDt * 0.14;
            if (st.stabilizeProgress >= 1) {
              this.clearNecrosis(id);
            }
          }
          this.integrity = Math.max(0, this.integrity - 1.35 * clampedDt);
        }
      }
      if (this.waveTransitionTimer > 0) {
        this.waveTransitionTimer -= clampedDt;
        if (this.waveTransitionTimer <= 0) {
          this.setupWave(this.wave + 1);
        }
      } else {
        this.updateSpawners(clampedDt);
      }
      this.updateBreaches(clampedDt);
      this.updateComplementRings(clampedDt);
      this.updatePathogens(clampedDt);
      this.updateUnits(clampedDt);
      this.updateCytokines(clampedDt);
      this.updateParticlesAndText(clampedDt);
      this.updateSystemHomeostasis(clampedDt);
      this.checkWaveAndEndState();
    }
    stepAmbient(dt) {
      for (const p of this.pathogens) {
        p.wobblePhase += dt * 3;
        p.nx += p.vx * dt;
        p.ny += p.vy * dt;
        if (p.nx < 0.1 || p.nx > 0.9) p.vx *= -1;
        if (p.ny < 0.28 || p.ny > 0.88) p.vy *= -1;
      }
      for (const u of this.units) {
        u.pulsePhase += dt * 2.6;
        u.nx += u.vx * dt;
        u.ny += u.vy * dt;
        if (u.nx < 0.12 || u.nx > 0.88) u.vx *= -1;
        if (u.ny < 0.28 || u.ny > 0.86) u.vy *= -1;
      }
    }
    updateSpawners(dt) {
      this.breachTimer -= dt;
      if (this.breachTimer <= 0 && this.breaches.length < this.waveConfig.maxBreaches) {
        this.createBreach();
        this.breachTimer = Math.max(3.4, 6.2 - this.wave * 0.5);
      }
      if (this.spawnedInWave < this.waveConfig.totalSpawns) {
        this.spawnTimer -= dt;
        if (this.spawnTimer <= 0) {
          this.spawnWavePathogen();
          this.spawnTimer = this.waveConfig.spawnInterval * (0.82 + Math.random() * 0.36);
        }
      }
      this.mutationTimer -= dt;
      if (this.mutationTimer <= 0) {
        this.mutationTimer = Math.max(3.8, 7.2 - this.wave * 0.55);
        const candidates = this.pathogens.filter((p) => !p.armor && p.panel === "frontline");
        if (candidates.length > 0 && Math.random() < this.waveConfig.armorChance + 0.15) {
          const target = candidates[Math.floor(Math.random() * candidates.length)];
          const shape = ARMOR_SHAPES[Math.floor(Math.random() * ARMOR_SHAPES.length)];
          target.armor = shape;
          target.armorHp = 1;
          target.mutatedRecently = 1;
          this.addFloatingText(target.panel, target.nx, target.ny - 0.05, "MUTATED!", ARMOR_COLORS[shape]);
          this.spawnBurst(target.panel, target.nx, target.ny, ARMOR_COLORS[shape], 8, true);
        }
      }
      const viralCount = this.pathogens.filter((p) => p.kind === "virus").length;
      const rate = this.waveConfig.cytokineRate + viralCount * 0.08;
      this.cytokineTimer -= dt * rate;
      if (this.cytokineTimer <= 0 && this.cytokines.length < 7) {
        this.spawnCytokineWave(0.65 + Math.random() * 0.55);
        this.cytokineTimer = 3.2;
      }
    }
    createBreach() {
      let nx = 0.18 + Math.random() * 0.64;
      for (let tries = 0; tries < 6; tries++) {
        const candidate = 0.16 + Math.random() * 0.68;
        if (this.breaches.every((b) => Math.abs(b.nx - candidate) > 0.16)) {
          nx = candidate;
          break;
        }
      }
      this.breaches.push({
        id: this.nextId++,
        nx,
        ny: 0.29,
        severity: 0.7 + Math.random() * 0.3,
        sealProgress: 0,
        pulsePhase: Math.random() * Math.PI * 2
      });
    }
    spawnWavePathogen() {
      this.spawnedInWave++;
      const kind = Math.random() < this.waveConfig.virusRatio ? "virus" : "bacteria";
      const breach = this.breaches.length > 0 ? this.breaches[Math.floor(Math.random() * this.breaches.length)] : null;
      const nx = breach ? breach.nx + (Math.random() - 0.5) * 0.06 : 0.2 + Math.random() * 0.6;
      const ny = breach ? breach.ny + 0.04 : 0.32;
      const hasArmor = Math.random() < this.waveConfig.armorChance * 0.65;
      const armor = hasArmor ? ARMOR_SHAPES[Math.floor(Math.random() * ARMOR_SHAPES.length)] : null;
      const maxHp = kind === "bacteria" ? 2.4 : 1.9;
      this.pathogens.push({
        id: this.nextId++,
        panel: "skin",
        kind,
        nx: Math.max(0.1, Math.min(0.9, nx)),
        ny,
        vx: (Math.random() - 0.5) * 0.08,
        vy: 0.085 + Math.random() * 0.045,
        hp: maxHp,
        maxHp,
        radius: kind === "bacteria" ? 0.036 : 0.032,
        tagged: false,
        armor,
        armorHp: armor ? 1 : 0,
        wobblePhase: Math.random() * Math.PI * 2,
        hitFlash: 0,
        mutatedRecently: 0
      });
    }
    spawnCytokineWave(intensity) {
      const angle = Math.random() * Math.PI * 2;
      this.cytokines.push({
        id: this.nextId++,
        nx: 0.18 + Math.random() * 0.64,
        ny: 0.3 + Math.random() * 0.54,
        vx: Math.cos(angle) * 0.055,
        vy: Math.sin(angle) * 0.055,
        intensity,
        radius: 0.042 + intensity * 0.014,
        phase: Math.random() * Math.PI * 2
      });
    }
    updateBreaches(dt) {
      for (const b of this.breaches) {
        b.pulsePhase += dt * 4.2;
        this.integrity = Math.max(0, this.integrity - 0.32 * b.severity * dt);
      }
    }
    updateComplementRings(dt) {
      for (let i = this.complementRings.length - 1; i >= 0; i--) {
        const r = this.complementRings[i];
        r.radius += dt * 0.42;
        r.alpha = Math.max(0, 1 - r.radius / r.maxRadius);
        for (const p of this.pathogens) {
          if (p.panel !== "skin" || p.tagged) continue;
          const dist = Math.hypot(p.nx - r.nx, p.ny - r.ny);
          if (dist <= r.radius + p.radius) {
            p.tagged = true;
            this.score += 10;
            this.addFloatingText("skin", p.nx, p.ny - 0.04, "C3b TAG", COLORS.cyan);
          }
        }
        if (r.radius >= r.maxRadius) {
          this.complementRings.splice(i, 1);
        }
      }
    }
    updatePathogens(dt) {
      for (let i = this.pathogens.length - 1; i >= 0; i--) {
        const p = this.pathogens[i];
        p.wobblePhase += dt * (p.kind === "virus" ? 5.2 : 3.4);
        if (p.hitFlash > 0) p.hitFlash = Math.max(0, p.hitFlash - dt * 4);
        if (p.mutatedRecently > 0) p.mutatedRecently = Math.max(0, p.mutatedRecently - dt * 1.4);
        if (p.panel === "skin") {
          p.nx += p.vx * dt + Math.sin(p.wobblePhase) * 0.015 * dt;
          p.ny += p.vy * dt;
          if (p.nx < 0.09 || p.nx > 0.91) p.vx *= -1;
          if (p.ny > 0.92) {
            p.panel = "frontline";
            p.nx = 0.08 + Math.random() * 0.14;
            p.ny = 0.28 + Math.random() * 0.56;
            p.vx = 0.045 + Math.random() * 0.05;
            p.vy = (Math.random() - 0.5) * 0.06;
          }
        } else if (p.panel === "frontline") {
          p.nx += p.vx * dt + Math.cos(p.wobblePhase) * 0.018 * dt;
          p.ny += p.vy * dt + Math.sin(p.wobblePhase * 0.8) * 0.018 * dt;
          if (p.nx < 0.08) {
            p.nx = 0.08;
            p.vx = Math.abs(p.vx);
          } else if (p.nx > 0.92) {
            p.nx = 0.92;
            p.vx = -Math.abs(p.vx);
          }
          if (p.ny < 0.24) {
            p.ny = 0.24;
            p.vy = Math.abs(p.vy);
          } else if (p.ny > 0.9) {
            p.ny = 0.9;
            p.vy = -Math.abs(p.vy);
          }
          const dmg = (p.kind === "virus" ? 0.55 : 0.45) * (p.armor ? 1.25 : 1);
          this.integrity = Math.max(0, this.integrity - dmg * dt);
          this.fever = Math.min(100, this.fever + (p.kind === "virus" ? 0.35 : 0.2) * dt);
        }
      }
    }
    updateUnits(dt) {
      for (let i = this.units.length - 1; i >= 0; i--) {
        const u = this.units[i];
        u.life -= dt;
        u.pulsePhase += dt * 4;
        if (u.actionCooldown > 0) u.actionCooldown -= dt;
        if (u.life <= 0) {
          this.units.splice(i, 1);
          continue;
        }
        if (this.panels[u.panel].necrosis) continue;
        if (u.type === "macrophage") {
          this.updateMacrophage(u, dt);
        } else if (u.type === "neutrophil") {
          this.updateNeutrophil(u, dt);
        } else if (u.type === "antibody") {
          this.updateAntibody(u, dt);
        } else if (u.type === "treg") {
          this.updateTreg(u, dt);
        }
      }
    }
    updateMacrophage(u, dt) {
      let best = null;
      let bestScore = Infinity;
      for (const p of this.pathogens) {
        if (p.panel !== u.panel) continue;
        const d = Math.hypot(p.nx - u.nx, p.ny - u.ny);
        const weight = (p.tagged ? 0.55 : 1) * (p.armor ? 2.2 : 1);
        if (d * weight < bestScore) {
          bestScore = d * weight;
          best = p;
        }
      }
      if (best) {
        const dx = best.nx - u.nx;
        const dy = best.ny - u.ny;
        const dist = Math.hypot(dx, dy) || 1e-3;
        const speed = 0.22;
        u.nx += dx / dist * speed * dt;
        u.ny += dy / dist * speed * dt;
        if (dist < u.radius + best.radius + 0.015 && u.actionCooldown <= 0) {
          const dmg = best.armor ? 0.28 : best.tagged ? 2.6 : 1.35;
          best.hp -= dmg;
          best.hitFlash = 1;
          u.actionCooldown = 0.42;
          if (best.armor) {
            this.addFloatingText(u.panel, best.nx, best.ny - 0.04, "ARMORED!", ARMOR_COLORS[best.armor]);
          } else if (best.hp <= 0) {
            this.eliminatePathogen(best, "engulf");
            u.engulfCount++;
            this.integrity = Math.min(100, this.integrity + 0.6);
          } else {
            bioAudio.playEngulf();
          }
        }
      } else {
        u.nx += Math.cos(u.pulsePhase * 0.4) * 0.03 * dt;
        u.ny += Math.sin(u.pulsePhase * 0.35) * 0.03 * dt;
      }
      this.clampToPanel(u);
    }
    updateNeutrophil(u, dt) {
      let target = null;
      let minD = Infinity;
      for (const p of this.pathogens) {
        if (p.panel !== u.panel) continue;
        const d = Math.hypot(p.nx - u.nx, p.ny - u.ny);
        if (d < minD) {
          minD = d;
          target = p;
        }
      }
      if (target) {
        const dx = target.nx - u.nx;
        const dy = target.ny - u.ny;
        const dist = Math.hypot(dx, dy) || 1e-3;
        u.nx += dx / dist * 0.31 * dt;
        u.ny += dy / dist * 0.31 * dt;
        if (dist < 0.14 && u.actionCooldown <= 0) {
          u.actionCooldown = 1.15;
          bioAudio.playNeutrophilBurst();
          this.spawnBurst(u.panel, u.nx, u.ny, COLORS.amber, 14, true);
          let hits = 0;
          for (let j = this.pathogens.length - 1; j >= 0; j--) {
            const p = this.pathogens[j];
            if (p.panel !== u.panel) continue;
            if (Math.hypot(p.nx - u.nx, p.ny - u.ny) <= 0.19) {
              const dmg = p.armor ? 0.55 : p.tagged ? 3.2 : 2.1;
              p.hp -= dmg;
              p.hitFlash = 1;
              hits++;
              if (p.hp <= 0) {
                this.eliminatePathogen(p, "net");
              }
            }
          }
          if (hits > 0) {
            this.fever = Math.min(100, this.fever + 2.2);
            if (Math.random() < 0.45 && this.cytokines.length < 7) {
              this.spawnCytokineWave(0.8);
            }
          }
        }
      } else {
        u.nx += Math.sin(u.pulsePhase * 0.6) * 0.04 * dt;
        u.ny += Math.cos(u.pulsePhase * 0.5) * 0.04 * dt;
      }
      this.clampToPanel(u);
    }
    updateAntibody(u, dt) {
      const matchShape = u.armorMatch ?? this.selectedArmor;
      let target = null;
      let bestScore = Infinity;
      for (const p of this.pathogens) {
        if (p.panel !== u.panel) continue;
        const d = Math.hypot(p.nx - u.nx, p.ny - u.ny);
        const priority = p.armor === matchShape ? 0.2 : p.armor ? 1.5 : 0.9;
        if (d * priority < bestScore) {
          bestScore = d * priority;
          target = p;
        }
      }
      if (target) {
        const dx = target.nx - u.nx;
        const dy = target.ny - u.ny;
        const dist = Math.hypot(dx, dy) || 1e-3;
        u.nx += dx / dist * 0.38 * dt;
        u.ny += dy / dist * 0.38 * dt;
        if (dist < u.radius + target.radius + 0.02) {
          if (target.armor && target.armor === matchShape) {
            const armorColor = ARMOR_COLORS[matchShape];
            target.armor = null;
            target.armorHp = 0;
            target.tagged = true;
            target.hp -= 1.4;
            target.hitFlash = 1;
            this.panels[u.panel].biolumPulse = 1;
            this.panels[u.panel].biolumColor = armorColor;
            this.panels.lymph.biolumPulse = 0.85;
            this.panels.lymph.biolumColor = armorColor;
            bioAudio.playArmorPierce();
            this.score += 75;
            this.atp = Math.min(100, this.atp + 10);
            this.spawnBurst(u.panel, target.nx, target.ny, armorColor, 20, true);
            this.addFloatingText(u.panel, target.nx, target.ny - 0.05, "ARMOR PIERCED! +75", armorColor);
            if (target.hp <= 0) {
              this.eliminatePathogen(target, "antibody");
            }
            u.life = 0;
          } else if (!target.armor) {
            target.hp -= target.kind === "virus" ? 2.4 : 1.5;
            target.tagged = true;
            target.hitFlash = 1;
            this.spawnBurst(u.panel, target.nx, target.ny, COLORS.magenta, 8, false);
            if (target.hp <= 0) {
              this.eliminatePathogen(target, "antibody");
            } else {
              bioAudio.playComplementPop();
            }
            u.life = 0;
          } else {
            this.addFloatingText(u.panel, target.nx, target.ny - 0.05, "MATCH SHAPE IN HUB", COLORS.coral);
            u.life = 0;
          }
        }
      } else {
        u.nx += Math.cos(u.pulsePhase * 0.7) * 0.05 * dt;
        u.ny += Math.sin(u.pulsePhase * 0.7) * 0.05 * dt;
      }
      this.clampToPanel(u);
    }
    updateTreg(u, dt) {
      this.fever = Math.max(8, this.fever - 2.4 * dt);
      if (u.panel === "treg" && this.cytokines.length > 0) {
        let best = null;
        let minD = Infinity;
        for (const c of this.cytokines) {
          const d = Math.hypot(c.nx - u.nx, c.ny - u.ny);
          if (d < minD) {
            minD = d;
            best = c;
          }
        }
        if (best) {
          const dx = best.nx - u.nx;
          const dy = best.ny - u.ny;
          const dist = Math.hypot(dx, dy) || 1e-3;
          u.nx += dx / dist * 0.25 * dt;
          u.ny += dy / dist * 0.25 * dt;
          if (dist < u.radius + best.radius + 0.025 && u.actionCooldown <= 0) {
            best.intensity -= 0.75;
            u.actionCooldown = 0.55;
            this.fever = Math.max(8, this.fever - 5.5);
            this.spawnBurst("treg", best.nx, best.ny, COLORS.lime, 10, true);
            bioAudio.playStabilize();
            if (best.intensity <= 0.15) {
              const idx = this.cytokines.indexOf(best);
              if (idx >= 0) this.cytokines.splice(idx, 1);
              this.score += 35;
              this.atp = Math.min(100, this.atp + 6);
              this.addFloatingText("treg", best.nx, best.ny - 0.04, "CALMED +35", COLORS.lime);
            }
          }
        }
      } else {
        u.nx += Math.cos(u.pulsePhase * 0.45) * 0.03 * dt;
        u.ny += Math.sin(u.pulsePhase * 0.45) * 0.03 * dt;
      }
      this.clampToPanel(u);
    }
    updateCytokines(dt) {
      for (const c of this.cytokines) {
        c.phase += dt * 4.5;
        c.nx += c.vx * dt;
        c.ny += c.vy * dt;
        if (c.nx < 0.1 || c.nx > 0.9) c.vx *= -1;
        if (c.ny < 0.24 || c.ny > 0.88) c.vy *= -1;
        this.fever = Math.min(100, this.fever + 1.05 * c.intensity * dt);
      }
    }
    updateSystemHomeostasis(dt) {
      if (this.cytokines.length === 0) {
        this.fever = Math.max(12, this.fever - 1.2 * dt);
      }
      if (this.fever > 75) {
        this.integrity = Math.max(0, this.integrity - (this.fever - 70) * 0.075 * dt);
      }
      this.necrosisCooldown -= dt;
      const inDanger = this.integrity < 30 || this.fever > 78;
      if (inDanger && this.necrosisCooldown <= 0) {
        const candidateOrder = this.fever > 78 ? ["frontline", "skin", "lymph", "treg"] : ["skin", "frontline", "treg", "lymph"];
        const target = candidateOrder.find((id) => !this.panels[id].necrosis);
        if (target) {
          this.triggerNecrosis(target);
          this.necrosisCooldown = 9;
        }
      }
    }
    triggerNecrosis(panel) {
      const st = this.panels[panel];
      st.necrosis = true;
      st.necrosisTimer = 0;
      st.stabilizeProgress = 0;
      st.flashDanger = 1;
      bioAudio.playNecrosisAlarm();
      const labelMap = {
        skin: "SKIN BARRIER",
        frontline: "FRONTLINE TISSUE",
        lymph: "LYMPH NODE",
        treg: "TREG CHAMBER"
      };
      this.callbacks.onBanner(`NECROSIS LOCKDOWN \u2014 ${labelMap[panel]}! TAP TO CLEAR`, true);
    }
    clearNecrosis(panel) {
      const st = this.panels[panel];
      st.necrosis = false;
      st.stabilizeProgress = 0;
      st.biolumPulse = 0.8;
      st.biolumColor = COLORS.lime;
      this.integrity = Math.min(100, this.integrity + 8);
      this.fever = Math.max(12, this.fever - 8);
      this.score += 60;
      bioAudio.playStabilize();
      this.addFloatingText(panel, 0.5, 0.5, "PANEL STABILIZED!", COLORS.lime);
    }
    eliminatePathogen(p, source) {
      const idx = this.pathogens.indexOf(p);
      if (idx >= 0) this.pathogens.splice(idx, 1);
      this.clearedInWave++;
      const pts = p.kind === "virus" ? 45 : 30;
      this.score += pts;
      this.atp = Math.min(100, this.atp + 4.5);
      const color = source === "engulf" ? COLORS.cyan : source === "net" ? COLORS.amber : COLORS.magenta;
      this.spawnBurst(p.panel, p.nx, p.ny, color, 10, false);
      if (source === "engulf") {
        bioAudio.playEngulf();
      }
    }
    checkWaveAndEndState() {
      const allNecrotic = Object.keys(this.panels).every((id) => this.panels[id].necrosis);
      if (this.integrity <= 0 || allNecrotic) {
        this.integrity = 0;
        this.screen = "gameover";
        this.bestScore = Math.max(this.bestScore, this.score);
        this.callbacks.onGameOver();
        return;
      }
      if (this.waveTransitionTimer <= 0 && this.spawnedInWave >= this.waveConfig.totalSpawns && this.pathogens.length === 0) {
        this.score += 150 + this.wave * 50;
        this.integrity = Math.min(100, this.integrity + 12);
        this.fever = Math.max(14, this.fever - 16);
        this.atp = 100;
        bioAudio.playWaveClear();
        this.callbacks.onWaveClear(this.wave);
        if (!this.endless && this.wave >= 5) {
          this.screen = "victory";
          this.bestScore = Math.max(this.bestScore, this.score);
          this.callbacks.onVictory();
        } else {
          this.waveTransitionTimer = 2.2;
          this.callbacks.onBanner(`Wave ${this.wave} Cleared! Preparing Wave ${this.wave + 1}...`);
        }
      }
    }
    updateParticlesAndText(dt) {
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const pt = this.particles[i];
        pt.life -= dt;
        if (pt.life <= 0) {
          this.particles.splice(i, 1);
          continue;
        }
        pt.nx += pt.vx * dt;
        pt.ny += pt.vy * dt;
        pt.vx *= 0.96;
        pt.vy *= 0.96;
      }
      for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
        const ft = this.floatingTexts[i];
        ft.life -= dt;
        ft.ny -= 0.055 * dt;
        if (ft.life <= 0) {
          this.floatingTexts.splice(i, 1);
        }
      }
    }
    // --- PLAYER ACTIONS ---
    handleTap(panel, nx, ny) {
      if (this.screen !== "playing") return;
      if (this.panels[panel].necrosis) {
        this.pumpNecrosisStabilization(panel, nx, ny, 0.34);
        return;
      }
      if (panel === "skin") {
        const hitBreach = this.breaches.find((b) => Math.hypot(b.nx - nx, b.ny - ny) < 0.14);
        if (hitBreach) {
          this.sealBreach(hitBreach);
          return;
        }
        this.triggerComplementCascade(nx, ny);
        return;
      }
      if (panel === "lymph") {
        const nodePositions = [
          { shape: "triangle", x: 0.24, y: 0.62 },
          { shape: "circle", x: 0.5, y: 0.62 },
          { shape: "diamond", x: 0.76, y: 0.62 }
        ];
        for (const node of nodePositions) {
          if (Math.hypot(node.x - nx, node.y - ny) < 0.15) {
            this.selectArmorAndDispatch(node.shape);
            return;
          }
        }
        this.selectArmorAndDispatch(this.selectedArmor);
        return;
      }
      if (panel === "treg") {
        const hitCyto = this.cytokines.find((c) => Math.hypot(c.nx - nx, c.ny - ny) < 0.13);
        if (hitCyto) {
          this.deployUnit("treg", "treg", nx, ny);
          return;
        }
        this.deployUnit(this.selectedUnit === "treg" ? "treg" : "treg", "treg", nx, ny);
        return;
      }
      this.deployUnit(this.selectedUnit, panel, nx, ny);
    }
    handleGesture(panel, unit, nx, ny, label) {
      if (this.screen !== "playing") return;
      if (this.panels[panel].necrosis) {
        this.pumpNecrosisStabilization(panel, nx, ny, 0.52);
        return;
      }
      this.selectedUnit = unit;
      if (unit === "treg") {
        const targetPanel = panel === "treg" ? "treg" : "treg";
        this.deployUnit("treg", targetPanel, panel === "treg" ? nx : 0.3 + Math.random() * 0.4, panel === "treg" ? ny : 0.56, label);
        return;
      }
      if (unit === "antibody" && panel === "lymph") {
        this.selectArmorAndDispatch(this.selectedArmor);
        return;
      }
      if (unit === "macrophage" && panel === "skin") {
        const hitBreach = this.breaches.find((b) => Math.hypot(b.nx - nx, b.ny - ny) < 0.18);
        if (hitBreach) {
          this.sealBreach(hitBreach);
          return;
        }
      }
      const deployPanel = panel === "lymph" || panel === "treg" ? "frontline" : panel;
      const dx = deployPanel === panel ? nx : 0.3 + Math.random() * 0.4;
      const dy = deployPanel === panel ? ny : 0.4 + Math.random() * 0.35;
      this.deployUnit(unit, deployPanel, dx, dy, label);
    }
    selectArmorAndDispatch(shape) {
      this.selectedArmor = shape;
      this.selectedUnit = "antibody";
      bioAudio.playUiClick();
      const armoredInSkin = this.pathogens.some((p) => p.panel === "skin" && p.armor === shape);
      const targetPanel = armoredInSkin ? "skin" : "frontline";
      const deployed = this.deployUnit(
        "antibody",
        targetPanel,
        0.22 + Math.random() * 0.56,
        0.42 + Math.random() * 0.32,
        `Ab ${shape.toUpperCase()}`
      );
      if (deployed) {
        this.panels.lymph.biolumPulse = 0.55;
        this.panels.lymph.biolumColor = ARMOR_COLORS[shape];
        this.spawnBurst("lymph", shape === "triangle" ? 0.24 : shape === "circle" ? 0.5 : 0.76, 0.62, ARMOR_COLORS[shape], 10, true);
      }
    }
    deployUnit(type, panel, nx, ny, callout) {
      if (this.panels[panel].necrosis) {
        this.pumpNecrosisStabilization(panel, nx, ny, 0.35);
        return false;
      }
      const cfg = UNIT_CONFIG[type];
      if (this.unitCooldowns[type] > 0) return false;
      if (this.atp < cfg.cost) {
        this.addFloatingText(panel, nx, ny, "LOW ATP", COLORS.coral);
        return false;
      }
      this.atp -= cfg.cost;
      this.unitCooldowns[type] = cfg.cooldown;
      this.fever = Math.max(8, Math.min(100, this.fever + cfg.feverDelta));
      if (type === "neutrophil" && this.cytokines.length < 7) {
        this.spawnCytokineWave(0.95);
      }
      this.spawnUnitInternal(panel, type, nx, ny);
      bioAudio.playUnitSummon(type);
      this.spawnBurst(panel, nx, ny, cfg.color, 12, true);
      this.addFloatingText(panel, nx, ny - 0.05, callout ?? cfg.name.toUpperCase(), cfg.color);
      return true;
    }
    spawnUnitInternal(panel, type, nx, ny) {
      const cfg = UNIT_CONFIG[type];
      const radiusMap = {
        macrophage: 0.056,
        neutrophil: 0.044,
        antibody: 0.034,
        treg: 0.048
      };
      const count = type === "antibody" ? 2 : 1;
      for (let i = 0; i < count; i++) {
        this.units.push({
          id: this.nextId++,
          panel,
          type,
          nx: Math.max(0.1, Math.min(0.9, nx + (i === 1 ? 0.05 : 0))),
          ny: Math.max(0.24, Math.min(0.88, ny + (i === 1 ? -0.04 : 0))),
          vx: 0,
          vy: 0,
          life: cfg.life,
          maxLife: cfg.life,
          radius: radiusMap[type],
          actionCooldown: 0.12,
          armorMatch: type === "antibody" ? this.selectedArmor : void 0,
          pulsePhase: Math.random() * Math.PI * 2,
          engulfCount: 0
        });
      }
    }
    sealBreach(breach) {
      const idx = this.breaches.indexOf(breach);
      if (idx >= 0) this.breaches.splice(idx, 1);
      this.score += 40;
      this.atp = Math.min(100, this.atp + 10);
      this.integrity = Math.min(100, this.integrity + 2.5);
      this.triggerComplementCascade(breach.nx, breach.ny + 0.05);
      this.addFloatingText("skin", breach.nx, breach.ny + 0.06, "BREACH SEALED! +40", COLORS.lime);
    }
    triggerComplementCascade(nx, ny) {
      this.complementRings.push({
        id: this.nextId++,
        nx,
        ny: Math.max(0.28, ny),
        radius: 0.03,
        maxRadius: 0.34,
        alpha: 1
      });
      bioAudio.playComplementPop();
      this.spawnBurst("skin", nx, ny, COLORS.cyan, 10, true);
    }
    pumpNecrosisStabilization(panel, nx, ny, amount) {
      const st = this.panels[panel];
      st.stabilizeProgress = Math.min(1, st.stabilizeProgress + amount);
      this.spawnBurst(panel, nx, ny, COLORS.lime, 10, true);
      bioAudio.playStabilize();
      if (st.stabilizeProgress >= 1) {
        this.clearNecrosis(panel);
      } else {
        this.addFloatingText(panel, nx, ny - 0.04, `STABILIZING ${Math.round(st.stabilizeProgress * 100)}%`, COLORS.lime);
      }
    }
    clampToPanel(u) {
      u.nx = Math.max(0.08, Math.min(0.92, u.nx));
      u.ny = Math.max(0.24, Math.min(0.9, u.ny));
    }
    spawnBurst(panel, nx, ny, color, count, withRing) {
      if (withRing) {
        this.particles.push({
          panel,
          nx,
          ny,
          vx: 0,
          vy: 0,
          radius: 0.02,
          color,
          life: 0.42,
          maxLife: 0.42,
          ring: true
        });
      }
      for (let i = 0; i < count; i++) {
        const a = Math.PI * 2 * i / count + Math.random() * 0.4;
        const spd = 0.08 + Math.random() * 0.16;
        this.particles.push({
          panel,
          nx,
          ny,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd,
          radius: 7e-3 + Math.random() * 8e-3,
          color,
          life: 0.35 + Math.random() * 0.25,
          maxLife: 0.6
        });
      }
    }
    addFloatingText(panel, nx, ny, text, color) {
      this.floatingTexts.push({
        panel,
        nx: Math.max(0.14, Math.min(0.86, nx)),
        ny: Math.max(0.22, Math.min(0.88, ny)),
        text,
        color,
        life: 1.05,
        maxLife: 1.05
      });
    }
  };

  // src/main.ts
  var canvas = document.getElementById("game-canvas");
  var canvasWrap = document.getElementById("canvas-wrap");
  var ctx = canvas.getContext("2d");
  var elWave = document.getElementById("hud-wave");
  var elClear = document.getElementById("hud-clear");
  var elIntegrityVal = document.getElementById("hud-integrity-val");
  var elIntegrityFill = document.getElementById("hud-integrity-fill");
  var elFeverVal = document.getElementById("hud-fever-val");
  var elFeverFill = document.getElementById("hud-fever-fill");
  var elScore = document.getElementById("hud-score");
  var elAtp = document.getElementById("hud-atp");
  var elMute = document.getElementById("btn-mute");
  var elBanner = document.getElementById("wave-banner");
  var elTitleOverlay = document.getElementById("title-overlay");
  var elEndOverlay = document.getElementById("end-overlay");
  var elEndEyebrow = document.getElementById("end-eyebrow");
  var elEndTitle = document.getElementById("end-title");
  var elEndDesc = document.getElementById("end-desc");
  var elEndScore = document.getElementById("end-score");
  var elEndWave = document.getElementById("end-wave");
  var elEndBest = document.getElementById("end-best");
  var btnStart = document.getElementById("btn-start");
  var btnRestart = document.getElementById("btn-restart");
  var btnEndless = document.getElementById("btn-endless");
  var titleHint = document.getElementById("title-hint");
  var unitButtons = Array.from(document.querySelectorAll(".unit-btn"));
  var bannerTimeout = null;
  function showBanner(text, alert = false) {
    elBanner.textContent = text;
    elBanner.classList.toggle("alert", alert);
    elBanner.classList.add("visible");
    if (bannerTimeout !== null) window.clearTimeout(bannerTimeout);
    bannerTimeout = window.setTimeout(() => {
      elBanner.classList.remove("visible");
    }, 2600);
  }
  var renderer = new BioDashboardRenderer();
  var sim = new ImmuneSimulation({
    onBanner: (text, alert) => showBanner(text, alert),
    onWaveClear: () => {
      void saveState("high_score", Math.max(sim.bestScore, sim.score));
    },
    onVictory: () => {
      void saveState("high_score", Math.max(sim.bestScore, sim.score));
      openEndModal(true);
    },
    onGameOver: () => {
      void saveState("high_score", Math.max(sim.bestScore, sim.score));
      openEndModal(false);
    }
  });
  loadState("high_score", 0).then((best) => {
    if (Number.isFinite(best) && best > 0) {
      sim.bestScore = best;
    }
  }).catch(() => {
  });
  if (window.matchMedia("(pointer: coarse)").matches) {
    titleHint.textContent = "Draw gestures on any panel, or tap a unit below & tap to deploy";
  }
  function openEndModal(victory) {
    elEndOverlay.classList.remove("hidden");
    elEndScore.textContent = String(sim.score);
    elEndWave.textContent = String(sim.wave);
    elEndBest.textContent = String(Math.max(sim.bestScore, sim.score));
    if (victory) {
      elEndEyebrow.textContent = "Outbreak Neutralized";
      elEndTitle.textContent = "HOST SURVIVED";
      elEndTitle.classList.remove("defeat");
      elEndDesc.textContent = "All five co-infection waves have been cleared with systemic homeostasis restored. Continue into Endless Surge or start a fresh defense.";
      btnEndless.classList.remove("hidden");
    } else {
      elEndEyebrow.textContent = "Systemic Collapse";
      elEndTitle.textContent = "IMMUNE FAILURE";
      elEndTitle.classList.add("defeat");
      elEndDesc.textContent = "Tissue necrosis overwhelmed the host defenses. Balance Macrophages, Neutrophil NETs, Lymph Node antibodies, and Regulatory T-Cells to survive.";
      btnEndless.classList.add("hidden");
    }
  }
  function startRun() {
    bioAudio.unlockAndStartBgm();
    bioAudio.playUiClick();
    elTitleOverlay.classList.add("hidden");
    elEndOverlay.classList.add("hidden");
    sim.startNewGame();
    syncHud();
  }
  btnStart.addEventListener("click", startRun);
  btnRestart.addEventListener("click", startRun);
  btnEndless.addEventListener("click", () => {
    bioAudio.unlockAndStartBgm();
    bioAudio.playUiClick();
    elEndOverlay.classList.add("hidden");
    sim.startEndless();
    syncHud();
  });
  function updateMuteButton() {
    const muted = bioAudio.isMuted();
    elMute.textContent = muted ? "\u{1F507}" : "\u{1F50A}";
    elMute.classList.toggle("muted", muted);
  }
  elMute.addEventListener("click", () => {
    bioAudio.toggleMute();
    updateMuteButton();
  });
  updateMuteButton();
  function selectUnit(unit) {
    sim.selectedUnit = unit;
    bioAudio.playUiClick();
    syncUnitButtons();
  }
  function syncUnitButtons() {
    for (const btn of unitButtons) {
      const unit = btn.dataset.unit;
      btn.classList.toggle("active", sim.selectedUnit === unit);
      btn.classList.toggle("on-cooldown", sim.unitCooldowns[unit] > 0 || sim.atp < UNIT_CONFIG[unit].cost);
    }
  }
  for (const btn of unitButtons) {
    btn.addEventListener("click", () => {
      bioAudio.unlockAndStartBgm();
      const unit = btn.dataset.unit;
      selectUnit(unit);
    });
  }
  window.addEventListener("keydown", (e) => {
    if (e.key === "1") selectUnit("macrophage");
    else if (e.key === "2") selectUnit("neutrophil");
    else if (e.key === "3") selectUnit("antibody");
    else if (e.key === "4") selectUnit("treg");
    else if (e.key.toLowerCase() === "q" && sim.screen === "playing") sim.selectArmorAndDispatch("triangle");
    else if (e.key.toLowerCase() === "w" && sim.screen === "playing") sim.selectArmorAndDispatch("circle");
    else if (e.key.toLowerCase() === "e" && sim.screen === "playing") sim.selectArmorAndDispatch("diamond");
    else if (e.key.toLowerCase() === "m") {
      bioAudio.toggleMute();
      updateMuteButton();
    } else if ((e.key === "Enter" || e.key === " ") && sim.screen === "title") {
      e.preventDefault();
      startRun();
    }
  });
  var drawing = false;
  var activePointerId = null;
  var strokePoints = [];
  function getCanvasPos(e) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top
    };
  }
  canvas.addEventListener("pointerdown", (e) => {
    bioAudio.unlockAndStartBgm();
    if (sim.screen !== "playing") return;
    if (activePointerId !== null) return;
    activePointerId = e.pointerId;
    canvas.setPointerCapture(e.pointerId);
    drawing = true;
    const pos = getCanvasPos(e);
    strokePoints = [{ x: pos.x, y: pos.y, t: performance.now() }];
  });
  canvas.addEventListener("pointermove", (e) => {
    if (!drawing || e.pointerId !== activePointerId) return;
    const pos = getCanvasPos(e);
    const last = strokePoints[strokePoints.length - 1];
    const dist = Math.hypot(pos.x - last.x, pos.y - last.y);
    if (dist >= 4) {
      strokePoints.push({ x: pos.x, y: pos.y, t: performance.now() });
      bioAudio.playGestureHum(dist / 24);
    }
  });
  function finishStroke(e) {
    if (!drawing || e.pointerId !== activePointerId) return;
    drawing = false;
    activePointerId = null;
    const result = classifyGesture(strokePoints);
    const hit = renderer.hitTestPanel(result.centerX, result.centerY);
    if (hit) {
      if (result.kind === "tap" || !result.unit) {
        sim.handleTap(hit.panel.id, hit.nx, hit.ny);
      } else {
        sim.handleGesture(hit.panel.id, result.unit, hit.nx, hit.ny, result.label ?? result.unit);
        syncUnitButtons();
      }
    }
    strokePoints = [];
  }
  canvas.addEventListener("pointerup", finishStroke);
  canvas.addEventListener("pointercancel", () => {
    drawing = false;
    activePointerId = null;
    strokePoints = [];
  });
  var dpr = 1;
  function handleResize() {
    const w = canvasWrap.clientWidth || window.innerWidth;
    const h = canvasWrap.clientHeight || Math.max(240, window.innerHeight - 120);
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    renderer.computeLayout(w, h);
  }
  window.addEventListener("resize", handleResize);
  handleResize();
  function syncHud() {
    elWave.textContent = sim.endless ? `${sim.wave} \u221E` : `${sim.wave} / 5`;
    elClear.textContent = `${sim.getClearancePercent()}%`;
    elScore.textContent = String(sim.score);
    elAtp.textContent = String(Math.floor(sim.atp));
    const integrityPct = Math.round(sim.integrity);
    elIntegrityVal.textContent = `${integrityPct}%`;
    elIntegrityFill.style.width = `${integrityPct}%`;
    const intColor = integrityPct < 30 ? COLORS.coral : integrityPct < 60 ? COLORS.amber : COLORS.lime;
    elIntegrityFill.style.backgroundColor = intColor;
    elIntegrityFill.style.color = intColor;
    elIntegrityVal.style.color = intColor;
    const feverPct = Math.round(sim.fever);
    elFeverVal.textContent = `${sim.getFeverCelsius().toFixed(1)}\xB0C`;
    elFeverFill.style.width = `${feverPct}%`;
    const feverColor = feverPct > 75 ? COLORS.coral : feverPct > 48 ? COLORS.amber : COLORS.lime;
    elFeverFill.style.backgroundColor = feverColor;
    elFeverFill.style.color = feverColor;
    elFeverVal.style.color = feverColor;
    syncUnitButtons();
  }
  var paused = false;
  var lastTs = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, Math.max(1e-3, (now - lastTs) / 1e3));
    lastTs = now;
    if (!paused) {
      sim.step(dt);
      syncHud();
    }
    const trailColor = UNIT_CONFIG[sim.selectedUnit].color;
    renderer.render(ctx, sim, strokePoints, trailColor);
    requestAnimationFrame(frame);
  }
  window.game = {
    get state() {
      return {
        screen: sim.screen,
        score: sim.score,
        lives: Math.max(0, 4 - sim.getNecrosisPanels().length),
        wave: sim.wave,
        integrity: Math.round(sim.integrity),
        fever: Math.round(sim.fever),
        atp: Math.round(sim.atp),
        clearance: sim.getClearancePercent(),
        selectedUnit: sim.selectedUnit,
        selectedArmor: sim.selectedArmor,
        necrosisPanels: sim.getNecrosisPanels(),
        player: { x: 0.5, y: 0.5 }
      };
    },
    sim(seconds) {
      const steps = Math.max(1, Math.ceil(seconds / (1 / 60)));
      const dt = seconds / steps;
      for (let i = 0; i < steps; i++) {
        sim.step(dt);
      }
      syncHud();
      renderer.render(ctx, sim, strokePoints, UNIT_CONFIG[sim.selectedUnit].color);
    },
    pause() {
      paused = true;
    },
    resume() {
      paused = false;
      lastTs = performance.now();
    },
    startGame() {
      startRun();
    }
  };
  document.fonts.ready.finally(() => {
    handleResize();
    syncHud();
    requestAnimationFrame(frame);
  });
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybS50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvLnRzIiwgIi4uL3NyYy9hdWRpby50cyIsICIuLi9zcmMvY29uZmlnLnRzIiwgIi4uL3NyYy9nZXN0dXJlLnRzIiwgIi4uL3NyYy9yZW5kZXJlci50cyIsICIuLi9zcmMvc2ltdWxhdGlvbi50cyIsICIuLi9zcmMvbWFpbi50cyJdLAogICJzb3VyY2VzQ29udGVudCI6IFsiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IFBsYXRmb3JtIHN0b3JhZ2UsIGF1dG8tc2F2ZSwgYW5kIHRvdWNoLWdhbWVwYWQgaGVscGVycyBmb3JcbiAqIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIFdyYXBzIGB3aW5kb3cucGlsbG93Zm9ydD8uc3RvcmFnZWAgKHdpdGggYSBzYWZlIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrIGZvclxuICogbG9jYWwgcGxheXRlc3RzIGFuZCBzdGFuZGFsb25lIHByZXZpZXdzKSBhbmQgYHdpbmRvdy5waWxsb3dmb3J0Py5nYW1lcGFkYFxuICogc28gZ2FtZXMgZG8gbm90IG5lZWQgdG8gcmUtaW1wbGVtZW50IHBlcnNpc3RlbmNlIHBsdW1iaW5nIG9yIHJlYWQgU0RLIGAuZC50c2BcbiAqIGZpbGVzIG9uIGV2ZXJ5IGJ1aWxkLlxuICovXG5cbi8qKiBBIHRvdWNoLWdhbWVwYWQgYnV0dG9uIHNwZWMgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCB0eXBlIEdhbWVwYWRCdXR0b24gPSB0cnVlIHwgc3RyaW5nIHwge2xhYmVsOiBzdHJpbmc7IGtleTogc3RyaW5nfTtcblxuLyoqIFRvdWNoLWdhbWVwYWQgY29udHJvbCBsYXlvdXQgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgR2FtZXBhZENvbnRyb2xzIHtcbiAgZHBhZD86IHRydWUgfCAnYXJyb3dzJyB8ICd3YXNkJztcbiAgYT86IEdhbWVwYWRCdXR0b247XG4gIGI/OiBHYW1lcGFkQnV0dG9uO1xuICB4PzogR2FtZXBhZEJ1dHRvbjtcbiAgeT86IEdhbWVwYWRCdXR0b247XG4gIGxvb2s/OiAoZHg6IG51bWJlciwgZHk6IG51bWJlcikgPT4gdm9pZDtcbiAgem9vbT86IHRydWU7XG59XG5cbi8qKiBPcHRpb25zIGZvciByZWdpc3RlckF1dG9TYXZlKCksIG1hdGNoaW5nIGBwaWxsb3dmb3J0L3N0b3JhZ2UuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1dG9TYXZlT3B0aW9ucyB7XG4gIC8qKiBQZXJpb2RpYyBzYXZlIGludGVydmFsIGluIG1zIChkZWZhdWx0IDEwMDAwLCBtaW4gMTAwMDsgMCBkaXNhYmxlcykuICovXG4gIGludGVydmFsTXM/OiBudW1iZXI7XG4gIC8qKiBXaGVuIHNldCwgcGVyc2lzdHMgdGhlIGNhbGxiYWNrJ3MgcmV0dXJuIHZhbHVlIHVuZGVyIHRoaXMgc2luZ2xlIGtleS4gKi9cbiAga2V5Pzogc3RyaW5nO1xufVxuXG4vKiogQ2FsbGJhY2sgcGFzc2VkIHRvIHJlZ2lzdGVyQXV0b1NhdmUoKS4gKi9cbmV4cG9ydCB0eXBlIEF1dG9TYXZlQ2FsbGJhY2sgPSAoXG4gIHJlYXNvbjogc3RyaW5nLFxuKSA9PlxuICB8IFJlY29yZDxzdHJpbmcsIHVua25vd24+XG4gIHwgdW5rbm93blxuICB8IHZvaWRcbiAgfCBQcm9taXNlPFJlY29yZDxzdHJpbmcsIHVua25vd24+IHwgdW5rbm93biB8IHZvaWQ+O1xuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydFN0b3JhZ2Uge1xuICBnZXQ8VCA9IHVua25vd24+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU/OiBUKTogUHJvbWlzZTxUIHwgbnVsbD47XG4gIHNldDxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+O1xuICBkZWxldGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+O1xuICBvbkF1dG9TYXZlKGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLCBvcHRpb25zPzogQXV0b1NhdmVPcHRpb25zKTogKCkgPT4gdm9pZDtcbn1cblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRHbG9iYWwge1xuICBzdG9yYWdlPzogUGlsbG93Zm9ydFN0b3JhZ2U7XG4gIGdhbWVwYWQ/OiB7XG4gICAgc2V0Q29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkO1xuICB9O1xufVxuXG4vKipcbiAqIE1heCB0aW1lIChtcykgdG8gd2FpdCBmb3IgdGhlIHBhcmVudC1mcmFtZSBzdG9yYWdlIGJyaWRnZSBiZWZvcmUgZmFsbGluZyBiYWNrXG4gKiB0byBgbG9jYWxTdG9yYWdlYC4gUHJldmVudHMgMTVzIGZyZWV6ZXMgd2hlbiBhIGdhbWUgaXMgZW1iZWRkZWQgaW4gYW4gaWZyYW1lXG4gKiB3aXRob3V0IFBpbGxvd2ZvcnQncyBzdG9yYWdlIGhvc3QgKGUuZy4gWmlwbGluZSBTeFMgb3IgQ3Jvd2RQaXgpLlxuICovXG5jb25zdCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyA9IDIwMDA7XG5cbi8qKiBTdG9yYWdlIGluc3RhbmNlcyB0aGF0IHRpbWVkIG91dCB3aXRoIG5vIGhvc3QgcmVzcG9uZGVyIChjaXJjdWl0IGJyZWFrZXIpLiAqL1xuY29uc3QgdGltZWRPdXRTdG9yYWdlcyA9IG5ldyBXZWFrU2V0PFBpbGxvd2ZvcnRTdG9yYWdlPigpO1xuXG5mdW5jdGlvbiBnZXRQaWxsb3dmb3J0KCk6IFBpbGxvd2ZvcnRHbG9iYWwgfCB1bmRlZmluZWQge1xuICByZXR1cm4gKGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfSkucGlsbG93Zm9ydDtcbn1cblxuZnVuY3Rpb24gY2FsbEhvc3RTdG9yYWdlPFQ+KFxuICBzdG9yYWdlOiBQaWxsb3dmb3J0U3RvcmFnZSxcbiAgZm46ICgpID0+IFByb21pc2U8VD4sXG4pOiBQcm9taXNlPFQ+IHtcbiAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIFByb21pc2UucmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgfVxuICByZXR1cm4gbmV3IFByb21pc2U8VD4oKHJlc29sdmUsIHJlamVjdCkgPT4ge1xuICAgIGxldCBzZXR0bGVkID0gZmFsc2U7XG4gICAgY29uc3QgdGltZXIgPSBzZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgIGlmIChzZXR0bGVkKSByZXR1cm47XG4gICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgIHRpbWVkT3V0U3RvcmFnZXMuYWRkKHN0b3JhZ2UpO1xuICAgICAgY29uc29sZS53YXJuKFxuICAgICAgICAnW3dlYi1raXRdIGhvc3Qgc3RvcmFnZSB0aW1lZCBvdXQ7IGZhbGxpbmcgYmFjayB0byBsb2NhbFN0b3JhZ2UgZm9yIHRoaXMgc2Vzc2lvbi4nLFxuICAgICAgKTtcbiAgICAgIHJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gICAgfSwgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMpO1xuXG4gICAgUHJvbWlzZS5yZXNvbHZlKClcbiAgICAgIC50aGVuKGZuKVxuICAgICAgLnRoZW4oXG4gICAgICAgICh2YWx1ZSkgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlc29sdmUodmFsdWUpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICAgKGVycikgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlamVjdChlcnIpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICk7XG4gIH0pO1xufVxuXG5mdW5jdGlvbiByZWFkTG9jYWxTdG9yYWdlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBUIHtcbiAgdHJ5IHtcbiAgICBjb25zdCByYXcgPSBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uZ2V0SXRlbShrZXkpO1xuICAgIGlmIChyYXcgPT09IG51bGwgfHwgcmF3ID09PSB1bmRlZmluZWQpIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gICAgcmV0dXJuIEpTT04ucGFyc2UocmF3KSBhcyBUO1xuICB9IGNhdGNoIHtcbiAgICByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICB9XG59XG5cbmZ1bmN0aW9uIHdyaXRlTG9jYWxTdG9yYWdlKGtleTogc3RyaW5nLCB2YWx1ZTogdW5rbm93bik6IHZvaWQge1xuICB0cnkge1xuICAgIGlmICh2YWx1ZSA9PT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCBzZXJpYWxpemVkID0gSlNPTi5zdHJpbmdpZnkodmFsdWUpO1xuICAgIGlmIChzZXJpYWxpemVkICE9PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5zZXRJdGVtKGtleSwgc2VyaWFsaXplZCk7XG4gICAgfVxuICB9IGNhdGNoIHtcbiAgICAvLyBPcGFxdWUgYmxvYjogaWZyYW1lcyBhbmQgcXVvdGEgZXJyb3JzIHRocm93OyBpZ25vcmUgc2FmZWx5LlxuICB9XG59XG5cbi8qKlxuICogUmVhZHMgcGVyc2lzdGVkIEpTT04gZm9yIGBrZXlgLCBmYWxsaW5nIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAgYW5kIHRoZW5cbiAqIGBkZWZhdWx0VmFsdWVgIHdoZW4gbWlzc2luZyBvciB1bnJlYWRhYmxlLlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gbG9hZFN0YXRlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmdldCkge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCB2YWx1ZSA9IGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PlxuICAgICAgICBzdG9yYWdlLmdldDxUPihrZXksIGRlZmF1bHRWYWx1ZSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHZhbHVlID09PSBudWxsIHx8IHZhbHVlID09PSB1bmRlZmluZWQgPyBkZWZhdWx0VmFsdWUgOiB2YWx1ZTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHJldHVybiByZWFkTG9jYWxTdG9yYWdlKGtleSwgZGVmYXVsdFZhbHVlKTtcbn1cblxuLyoqXG4gKiBQZXJzaXN0cyBKU09OLXNlcmlhbGl6YWJsZSBgdmFsdWVgIHVuZGVyIGBrZXlgIHZpYSBwbGF0Zm9ybSBzdG9yYWdlLCBmYWxsaW5nXG4gKiBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgLiBOZXZlciB0aHJvd3Mgb24gc3RvcmFnZSB1bmF2YWlsYWJpbGl0eS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHNhdmVTdGF0ZTxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LnNldCkge1xuICAgIHRyeSB7XG4gICAgICByZXR1cm4gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2Uuc2V0KGtleSwgdmFsdWUpKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHdyaXRlTG9jYWxTdG9yYWdlKGtleSwgdmFsdWUpO1xuICByZXR1cm4gdmFsdWU7XG59XG5cbi8qKiBEZWxldGVzIGBrZXlgIGZyb20gcGxhdGZvcm0gc3RvcmFnZSAob3IgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2spLiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGRlbGV0ZVN0YXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5kZWxldGUpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2UuZGVsZXRlKGtleSkpO1xuICAgICAgcmV0dXJuO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgdHJ5IHtcbiAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaW4gb3BhcXVlIGlmcmFtZXMuXG4gIH1cbn1cblxuZnVuY3Rpb24gbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogdm9pZCB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICB3cml0ZUxvY2FsU3RvcmFnZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgZm9yIChjb25zdCBbaywgdl0gb2YgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPikpIHtcbiAgICAgIGlmICh2ICE9PSB1bmRlZmluZWQpIHdyaXRlTG9jYWxTdG9yYWdlKGssIHYpO1xuICAgIH1cbiAgfVxufVxuXG5hc3luYyBmdW5jdGlvbiBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IFByb21pc2U8dm9pZD4ge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgYXdhaXQgc2F2ZVN0YXRlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pXG4gICAgICAgIC5maWx0ZXIoKFssIHZdKSA9PiB2ICE9PSB1bmRlZmluZWQpXG4gICAgICAgIC5tYXAoKFtrLCB2XSkgPT4gc2F2ZVN0YXRlKGssIHYpKSxcbiAgICApO1xuICB9XG59XG5cbi8qKlxuICogUmVnaXN0ZXJzIGFuIGF1dG8tc2F2ZSBjYWxsYmFjayB1c2luZyBgcGlsbG93Zm9ydC5zdG9yYWdlLm9uQXV0b1NhdmVgIHdoZW5cbiAqIGF2YWlsYWJsZSwgb3IgZmFsbHMgYmFjayB0byBgdmlzaWJpbGl0eWNoYW5nZWAsIGBwYWdlaGlkZWAsIGFuZCBhIHBlcmlvZGljXG4gKiB0aW1lciB3cml0aW5nIHRocm91Z2ggYHNhdmVTdGF0ZWAuIFJldHVybnMgYHVuc3Vic2NyaWJlKClgLlxuICovXG5leHBvcnQgZnVuY3Rpb24gcmVnaXN0ZXJBdXRvU2F2ZShcbiAgY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyA9IHt9LFxuKTogKCkgPT4gdm9pZCB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5vbkF1dG9TYXZlICYmICF0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBzdG9yYWdlLm9uQXV0b1NhdmUoYXN5bmMgKHJlYXNvbikgPT4ge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgICAgICByZXR1cm4gdW5kZWZpbmVkO1xuICAgICAgfVxuICAgICAgLy8gTWlycm9yIHRvIGxvY2FsU3RvcmFnZSAoY2F1Z2h0IG5vLW9wIGluIHJlYWwgUGlsbG93Zm9ydCBnYW1lIGlmcmFtZXMpXG4gICAgICAvLyBzbyBob3N0bGVzcyBpZnJhbWVzIHN0aWxsIHBlcnNpc3QgaWYgbm8gZWFybGllciByZWFkIHRpbWVkIG91dCwgd2hpbGVcbiAgICAgIC8vIHJldHVybmluZyBgZGF0YWAgcHJlc2VydmVzIHN0b3JhZ2UuanMncyBzZXRCYXRjaCArIGZsdXNoSW1tZWRpYXRlLlxuICAgICAgbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShkYXRhLCBvcHRpb25zKTtcbiAgICAgIHJldHVybiBkYXRhO1xuICAgIH0sIG9wdGlvbnMpO1xuICB9XG5cbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGNvbnN0IHJ1biA9IGFzeW5jIChyZWFzb246IHN0cmluZykgPT4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIHRyeSB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICB9IGNhdGNoIChlcnJvcikge1xuICAgICAgY29uc29sZS5lcnJvcignW3dlYi1raXRdIGF1dG8tc2F2ZTonLCBlcnJvcik7XG4gICAgfVxuICB9O1xuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCBsaXN0ZW5lck9wdHMgPSB7c2lnbmFsOiBhYm9ydC5zaWduYWx9O1xuICBjb25zdCBkb2MgPSAoZ2xvYmFsVGhpcyBhcyB7ZG9jdW1lbnQ/OiBEb2N1bWVudH0pLmRvY3VtZW50O1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBkb2M/LmFkZEV2ZW50TGlzdGVuZXIoXG4gICAgJ3Zpc2liaWxpdHljaGFuZ2UnLFxuICAgICgpID0+IHtcbiAgICAgIGlmIChkb2M/LnZpc2liaWxpdHlTdGF0ZSA9PT0gJ2hpZGRlbicpIHZvaWQgcnVuKCd2aXNpYmlsaXR5Y2hhbmdlJyk7XG4gICAgfSxcbiAgICBsaXN0ZW5lck9wdHMsXG4gICk7XG4gIHdpbj8uYWRkRXZlbnRMaXN0ZW5lcigncGFnZWhpZGUnLCAoKSA9PiB2b2lkIHJ1bigncGFnZWhpZGUnKSwgbGlzdGVuZXJPcHRzKTtcblxuICBjb25zdCByYXdJbnRlcnZhbCA9IG9wdGlvbnMuaW50ZXJ2YWxNcyA/PyAxMDAwMDtcbiAgbGV0IHRpbWVyOiBSZXR1cm5UeXBlPHR5cGVvZiBzZXRJbnRlcnZhbD4gfCBudWxsID0gbnVsbDtcbiAgaWYgKE51bWJlci5pc0Zpbml0ZShyYXdJbnRlcnZhbCkgJiYgcmF3SW50ZXJ2YWwgPiAwKSB7XG4gICAgY29uc3QgY2xhbXBlZE1zID0gTWF0aC5tYXgoMTAwMCwgcmF3SW50ZXJ2YWwpO1xuICAgIHRpbWVyID0gc2V0SW50ZXJ2YWwoKCkgPT4gdm9pZCBydW4oJ2ludGVydmFsJyksIGNsYW1wZWRNcyk7XG4gIH1cblxuICByZXR1cm4gKCkgPT4ge1xuICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICBhYm9ydC5hYm9ydCgpO1xuICAgIGlmICh0aW1lciAhPT0gbnVsbCkgY2xlYXJJbnRlcnZhbCh0aW1lcik7XG4gIH07XG59XG5cbi8qKlxuICogU2hvd3Mgb3IgdXBkYXRlcyB0b3VjaCBjb250cm9scyBvbiBwaG9uZXMsIG9yIGhpZGVzIHRoZW0gd2hlbiBgbnVsbGAuXG4gKiBTYWZlIG5vLW9wIHdoZW4gdGhlIHRvdWNoLWdhbWVwYWQgc2NyaXB0IGlzIG5vdCBsb2FkZWQuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBzZXRUb3VjaENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgKFxuICAgICAgZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9XG4gICAgKS5waWxsb3dmb3J0Py5nYW1lcGFkPy5zZXRDb250cm9scyhjb250cm9scyk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpZiB0b3VjaC1nYW1lcGFkIGhvc3Qgc2NyaXB0IGlzIHVuYXZhaWxhYmxlLlxuICB9XG59XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IEVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gcGx1bWJpbmcgZm9yIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIEhhbmRsZXMgZmlyc3QtZ2VzdHVyZSBBdWRpb0NvbnRleHQgdW5sb2NrLCBpZnJhbWUtc2FmZSBgZmV0Y2goc3RyaW5nKWAgYXVkaW9cbiAqIGxvYWRpbmcsIGxvb3BpbmcgQkdNIHdpdGggY3Jvc3NmYWRlL3N0b3AsIHJhdGUtbGltaXRlZCBvbmUtc2hvdCBTRlgsIHZvbHVtZVxuICogYnVzZXMsIGFuZCBvcHRpb25hbCBtdXRlIHBlcnNpc3RlbmNlLiBDb250YWlucyBubyBwcmVzZXQgc291bmRzOyBleHBvc2VzXG4gKiBgY29udGV4dGAgYW5kIGBzZnhHYWluYC9gYmdtR2FpbmAgc28gZ2FtZXMgd2l0aCBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocyBjYW5cbiAqIGNvbm5lY3QgaW50byB0aGUgc2FtZSB1bmxvY2tlZCwgbXV0ZS1hd2FyZSBidXMuXG4gKi9cblxuaW1wb3J0IHtsb2FkU3RhdGUsIHNhdmVTdGF0ZX0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5cbi8qKiBPcHRpb25zIGZvciBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb09wdGlvbnMge1xuICAvKiogSW5pdGlhbCBCR00gYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuNS4gKi9cbiAgYmdtVm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBTRlggYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuOC4gKi9cbiAgc2Z4Vm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBtdXRlIHN0YXRlIChvdmVycmlkZGVuIGlmIGBtdXRlU3RvcmFnZUtleWAgaGFzIGEgc2F2ZWQgdmFsdWUpLiAqL1xuICBtdXRlZD86IGJvb2xlYW47XG4gIC8qKiBXaGVuIHNldCwgbG9hZHMgYW5kIHBlcnNpc3RzIHRoZSBtdXRlIGJvb2xlYW4gdW5kZXIgdGhpcyBzdG9yYWdlIGtleS4gKi9cbiAgbXV0ZVN0b3JhZ2VLZXk/OiBzdHJpbmc7XG4gIC8qKiBEZWZhdWx0IG1pbmltdW0gbXMgYmV0d2VlbiBpZGVudGljYWwgU0ZYIHBsYXlzLiBEZWZhdWx0IDQwLiAqL1xuICBkZWZhdWx0U2Z4TWluR2FwTXM/OiBudW1iZXI7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHN1cHBseWluZyBhIGZha2UgQXVkaW9Db250ZXh0LiAqL1xuICBjcmVhdGVDb250ZXh0PzogKCkgPT4gQXVkaW9Db250ZXh0O1xuICAvKiogVGVzdCBob29rIGZvciB0aGUgbW9ub3RvbmljIGNsb2NrIChtcykuIERlZmF1bHRzIHRvIGBwZXJmb3JtYW5jZS5ub3dgLiAqL1xuICBub3c/OiAoKSA9PiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5QmdtKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEJnbVBsYXlPcHRpb25zIHtcbiAgbG9vcD86IGJvb2xlYW47XG4gIC8qKiBQZXItdHJhY2sgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBPcHRpb25hbCBmYWRlLWluL291dCBkdXJhdGlvbiBpbiBtcy4gRGVmYXVsdCAwLiAqL1xuICBmYWRlTXM/OiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5U2Z4KCkuICovXG5leHBvcnQgaW50ZXJmYWNlIFNmeFBsYXlPcHRpb25zIHtcbiAgLyoqIFBlci1wbGF5IGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogQmFzZSBwbGF5YmFjayByYXRlLiBEZWZhdWx0IDEuICovXG4gIHJhdGU/OiBudW1iZXI7XG4gIC8qKiBSYW5kb20gXHUwMEIxIHBsYXliYWNrIHJhdGUgc3ByZWFkIChlLmcuIDAuMDggXHUyMTkyIFtyYXRlLTAuMDgsIHJhdGUrMC4wOF0pLiAqL1xuICBqaXR0ZXI/OiBudW1iZXI7XG4gIC8qKiBNaW5pbXVtIG1zIGJldHdlZW4gcGxheXMgb2YgdGhlIHNhbWUga2V5LiBEZWZhdWx0cyB0byBgZGVmYXVsdFNmeE1pbkdhcE1zYC4gKi9cbiAgbWluR2FwTXM/OiBudW1iZXI7XG59XG5cbi8qKiBIYW5kbGUgcmV0dXJuZWQgYnkgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9NYW5hZ2VyIHtcbiAgLyoqIFVubG9ja2VkIEF1ZGlvQ29udGV4dCAobnVsbCBiZWZvcmUgZmlyc3QgdW5sb2NrIG9yIHdoZW4gdW5zdXBwb3J0ZWQpLiAqL1xuICByZWFkb25seSBjb250ZXh0OiBBdWRpb0NvbnRleHQgfCBudWxsO1xuICAvKiogQkdNIGdhaW4gYnVzIGZvciBjdXN0b20gcm91dGluZy4gKi9cbiAgcmVhZG9ubHkgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogU0ZYIGdhaW4gYnVzIGZvciBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocy4gKi9cbiAgcmVhZG9ubHkgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogTGF6aWx5IGNyZWF0ZXMgYW5kIHJlc3VtZXMgdGhlIEF1ZGlvQ29udGV4dDsgc2FmZSB0byBjYWxsIHJlcGVhdGVkbHkuICovXG4gIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+O1xuICAvKiogUHJlbG9hZHMgbmFtZWQgYXVkaW8gVVJMcyBpbiBwYXJhbGxlbDsgbmV2ZXIgcmVqZWN0cyBvbiBtaXNzaW5nIGZpbGVzLiAqL1xuICBsb2FkKFxuICAgIHRyYWNrczogUmVjb3JkPHN0cmluZywgc3RyaW5nIHwgVVJMPixcbiAgKTogUHJvbWlzZTx7bG9hZGVkOiBzdHJpbmdbXTsgZmFpbGVkOiBzdHJpbmdbXX0+O1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBsb29waW5nIEJHTS4gKi9cbiAgcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogQmdtUGxheU9wdGlvbnMpOiB2b2lkO1xuICAvKiogU3RvcHMgYWN0aXZlIEJHTSAod2l0aCBvcHRpb25hbCBmYWRlLW91dCBpbiBtcykuICovXG4gIHN0b3BCZ20oZmFkZU1zPzogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgYSBvbmUtc2hvdCBTRlguICovXG4gIHBsYXlTZngoa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IFNmeFBsYXlPcHRpb25zKTogdm9pZDtcbiAgc2V0TXV0ZWQobXV0ZWQ6IGJvb2xlYW4pOiB2b2lkO1xuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW47XG4gIGlzTXV0ZWQoKTogYm9vbGVhbjtcbiAgc2V0QmdtVm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgc2V0U2Z4Vm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFN0b3BzIGF1ZGlvLCByZW1vdmVzIGdlc3R1cmUgbGlzdGVuZXJzLCBhbmQgY2xvc2VzIHRoZSBBdWRpb0NvbnRleHQuICovXG4gIGRpc3Bvc2UoKTogdm9pZDtcbn1cblxuZnVuY3Rpb24gY2xhbXAwMSh2OiBudW1iZXIpOiBudW1iZXIge1xuICByZXR1cm4gTnVtYmVyLmlzRmluaXRlKHYpID8gTWF0aC5taW4oMSwgTWF0aC5tYXgoMCwgdikpIDogMDtcbn1cblxuYXN5bmMgZnVuY3Rpb24gcmVhZFNhdmVkTXV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8Ym9vbGVhbiB8IG51bGw+IHtcbiAgY29uc3QgdmFsID0gYXdhaXQgbG9hZFN0YXRlPGJvb2xlYW4gfCBudWxsPihrZXksIG51bGwpO1xuICByZXR1cm4gdHlwZW9mIHZhbCA9PT0gJ2Jvb2xlYW4nID8gdmFsIDogbnVsbDtcbn1cblxuZnVuY3Rpb24gd3JpdGVTYXZlZE11dGUoa2V5OiBzdHJpbmcsIG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gIHZvaWQgc2F2ZVN0YXRlKGtleSwgbXV0ZWQpO1xufVxuXG4vKiogQ3JlYXRlcyBhbiBlbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIG1hbmFnZXIgd2l0aCBhdXRvbWF0aWMgZ2VzdHVyZSB1bmxvY2suICovXG5leHBvcnQgZnVuY3Rpb24gY3JlYXRlQXVkaW8ob3B0aW9uczogQXVkaW9PcHRpb25zID0ge30pOiBBdWRpb01hbmFnZXIge1xuICBsZXQgYmdtVm9sdW1lID0gY2xhbXAwMShvcHRpb25zLmJnbVZvbHVtZSA/PyAwLjUpO1xuICBsZXQgc2Z4Vm9sdW1lID0gY2xhbXAwMShvcHRpb25zLnNmeFZvbHVtZSA/PyAwLjgpO1xuICBsZXQgbXV0ZWQgPSBCb29sZWFuKG9wdGlvbnMubXV0ZWQgPz8gZmFsc2UpO1xuICBjb25zdCBtdXRlU3RvcmFnZUtleSA9IG9wdGlvbnMubXV0ZVN0b3JhZ2VLZXk7XG4gIGNvbnN0IGRlZmF1bHRTZnhNaW5HYXBNcyA9IE1hdGgubWF4KDAsIG9wdGlvbnMuZGVmYXVsdFNmeE1pbkdhcE1zID8/IDQwKTtcbiAgY29uc3Qgbm93ID0gb3B0aW9ucy5ub3cgPz8gKCgpID0+IHBlcmZvcm1hbmNlLm5vdygpKTtcblxuICBsZXQgY3R4OiBBdWRpb0NvbnRleHQgfCBudWxsID0gbnVsbDtcbiAgbGV0IG1hc3RlckdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGxldCBtdXRlRXhwbGljaXRseVNldCA9IGZhbHNlO1xuXG4gIGNvbnN0IHJhd0J5dGVzID0gbmV3IE1hcDxzdHJpbmcsIEFycmF5QnVmZmVyPigpO1xuICBjb25zdCBkZWNvZGVkID0gbmV3IE1hcDxzdHJpbmcsIEF1ZGlvQnVmZmVyPigpO1xuICBjb25zdCBwZW5kaW5nTG9hZHMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTx2b2lkPj4oKTtcbiAgY29uc3QgcmVnaXN0ZXJlZEtleXMgPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgY29uc3QgcGVuZGluZ0RlY29kZXMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+PigpO1xuICBjb25zdCBsYXN0U2Z4QXQgPSBuZXcgTWFwPHN0cmluZywgbnVtYmVyPigpO1xuXG4gIGxldCBjdXJyZW50QmdtOiB7XG4gICAga2V5OiBzdHJpbmc7XG4gICAgc291cmNlOiBBdWRpb0J1ZmZlclNvdXJjZU5vZGU7XG4gICAgZ2FpbjogR2Fpbk5vZGU7XG4gIH0gfCBudWxsID0gbnVsbDtcbiAgbGV0IHBlbmRpbmdCZ206IHtrZXk6IHN0cmluZzsgb3B0czogQmdtUGxheU9wdGlvbnN9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBsb2FkaW5nQmdtS2V5OiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdlbmVyYXRpb24gPSAwO1xuXG4gIGlmIChtdXRlU3RvcmFnZUtleSkge1xuICAgIHZvaWQgcmVhZFNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSkudGhlbigoc2F2ZWQpID0+IHtcbiAgICAgIGlmICghZGlzcG9zZWQgJiYgIW11dGVFeHBsaWNpdGx5U2V0ICYmIHNhdmVkICE9PSBudWxsKSB7XG4gICAgICAgIG11dGVkID0gc2F2ZWQ7XG4gICAgICAgIHN5bmNHYWlucygpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gc3luY0dhaW5zKCk6IHZvaWQge1xuICAgIGlmIChtYXN0ZXJHYWluKSBtYXN0ZXJHYWluLmdhaW4udmFsdWUgPSBtdXRlZCA/IDAgOiAxO1xuICAgIGlmIChiZ21HYWluKSBiZ21HYWluLmdhaW4udmFsdWUgPSBiZ21Wb2x1bWU7XG4gICAgaWYgKHNmeEdhaW4pIHNmeEdhaW4uZ2Fpbi52YWx1ZSA9IHNmeFZvbHVtZTtcbiAgfVxuXG4gIGZ1bmN0aW9uIGVuc3VyZUNvbnRleHQoKTogQXVkaW9Db250ZXh0IHwgbnVsbCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBpZiAoY3R4KSByZXR1cm4gY3R4O1xuICAgIGNvbnN0IGN0b3IgPVxuICAgICAgb3B0aW9ucy5jcmVhdGVDb250ZXh0ID8/XG4gICAgICAoKCkgPT4ge1xuICAgICAgICBjb25zdCBBdWRpb0N0eCA9XG4gICAgICAgICAgZ2xvYmFsVGhpcy5BdWRpb0NvbnRleHQgPz9cbiAgICAgICAgICAoZ2xvYmFsVGhpcyBhcyB7d2Via2l0QXVkaW9Db250ZXh0PzogdHlwZW9mIEF1ZGlvQ29udGV4dH0pXG4gICAgICAgICAgICAud2Via2l0QXVkaW9Db250ZXh0O1xuICAgICAgICBpZiAoIUF1ZGlvQ3R4KSB0aHJvdyBuZXcgRXJyb3IoJ0F1ZGlvQ29udGV4dCB1bmF2YWlsYWJsZScpO1xuICAgICAgICByZXR1cm4gbmV3IEF1ZGlvQ3R4KCk7XG4gICAgICB9KTtcbiAgICB0cnkge1xuICAgICAgY3R4ID0gY3RvcigpO1xuICAgICAgbWFzdGVyR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIHNmeEdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgc2Z4R2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgbWFzdGVyR2Fpbi5jb25uZWN0KGN0eC5kZXN0aW5hdGlvbik7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSBjYXRjaCB7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gZmV0Y2hCeXRlcyh1cmw6IHN0cmluZyB8IFVSTCk6IFByb21pc2U8QXJyYXlCdWZmZXIgfCBudWxsPiB7XG4gICAgdHJ5IHtcbiAgICAgIC8vIFBsYWluIHN0cmluZyBmZXRjaCgpIHdvcmtzIGluc2lkZSB0aGUgYmxvYjogcHJldmlldyBpZnJhbWUgYnJpZGdlLlxuICAgICAgY29uc3QgcmVzID0gYXdhaXQgZmV0Y2goU3RyaW5nKHVybCkpO1xuICAgICAgaWYgKCFyZXMub2spIHJldHVybiBudWxsO1xuICAgICAgcmV0dXJuIGF3YWl0IHJlcy5hcnJheUJ1ZmZlcigpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gcmVzb2x2ZUJ1ZmZlcihrZXlPclVybDogc3RyaW5nKTogUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGNvbnN0IGNhY2hlZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoY2FjaGVkKSByZXR1cm4gY2FjaGVkO1xuICAgIGNvbnN0IGluZmxpZ2h0ID0gcGVuZGluZ0RlY29kZXMuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoaW5mbGlnaHQpIHJldHVybiBpbmZsaWdodDtcblxuICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgdHJ5IHtcbiAgICAgICAgY29uc3QgcGVuZGluZ0xvYWQgPSBwZW5kaW5nTG9hZHMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKHBlbmRpbmdMb2FkKSB7XG4gICAgICAgICAgYXdhaXQgcGVuZGluZ0xvYWQ7XG4gICAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBhZnRlckxvYWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgICAgICAgaWYgKGFmdGVyTG9hZCkgcmV0dXJuIGFmdGVyTG9hZDtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuIG51bGw7XG4gICAgICAgIGxldCBieXRlcyA9IHJhd0J5dGVzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmICghYnl0ZXMpIHtcbiAgICAgICAgICBpZiAocmVnaXN0ZXJlZEtleXMuaGFzKGtleU9yVXJsKSkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgZmV0Y2hlZCA9IGF3YWl0IGZldGNoQnl0ZXMoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmICghZmV0Y2hlZCB8fCBkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgYnl0ZXMgPSBmZXRjaGVkO1xuICAgICAgICB9XG4gICAgICAgIC8vIFNsaWNlIHNvIGRlY29kZUF1ZGlvRGF0YSBkZXRhY2hpbmcgdGhlIGJ1ZmZlciBkb2VzIG5vdCBjb3JydXB0IGNhY2hlLlxuICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBhdWRpb0N0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICBkZWNvZGVkLnNldChrZXlPclVybCwgYnVmKTtcbiAgICAgICAgcmV0dXJuIGJ1ZjtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgIH0gZmluYWxseSB7XG4gICAgICAgIHBlbmRpbmdEZWNvZGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICB9XG4gICAgfSkoKTtcbiAgICBwZW5kaW5nRGVjb2Rlcy5zZXQoa2V5T3JVcmwsIHRhc2spO1xuICAgIHJldHVybiB0YXNrO1xuICB9XG5cbiAgZnVuY3Rpb24gc3RvcEJnbShmYWRlTXMgPSAwKTogdm9pZCB7XG4gICAgYmdtR2VuZXJhdGlvbisrO1xuICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgIGlmICghY3VycmVudEJnbSkgcmV0dXJuO1xuICAgIGNvbnN0IGFjdGl2ZSA9IGN1cnJlbnRCZ207XG4gICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgdHJ5IHtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGN0eCAmJiBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uY2FuY2VsU2NoZWR1bGVkVmFsdWVzPy4odCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LihhY3RpdmUuZ2Fpbi5nYWluLnZhbHVlLCB0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCh0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AoKTtcbiAgICAgIH1cbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIFNvdXJjZSBtYXkgYWxyZWFkeSBoYXZlIGVuZGVkLlxuICAgIH1cbiAgfVxuXG4gIGZ1bmN0aW9uIHN0YXJ0QmdtTm93KGtleTogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucywgZ2VuOiBudW1iZXIpOiB2b2lkIHtcbiAgICBsb2FkaW5nQmdtS2V5ID0ga2V5O1xuICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXkpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgaWYgKGdlbiA9PT0gYmdtR2VuZXJhdGlvbiAmJiBsb2FkaW5nQmdtS2V5ID09PSBrZXkpIHtcbiAgICAgICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgICB9XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgZ2VuICE9PSBiZ21HZW5lcmF0aW9uIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhYmdtR2Fpbikge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAoY3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgICBwZW5kaW5nQmdtID0ge2tleSwgb3B0c307XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgY29uc3QgdGFyZ2V0Vm9sID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICBzb3VyY2UubG9vcCA9IG9wdHMubG9vcCA/PyB0cnVlO1xuICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3QoYmdtR2Fpbik7XG4gICAgICBjb25zdCBmYWRlTXMgPSBNYXRoLm1heCgwLCBvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LigwLCB0KTtcbiAgICAgICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKHRhcmdldFZvbCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gdGFyZ2V0Vm9sO1xuICAgICAgfVxuICAgICAgc291cmNlLm9uZW5kZWQgPSAoKSA9PiB7XG4gICAgICAgIGlmIChjdXJyZW50QmdtPy5zb3VyY2UgPT09IHNvdXJjZSkge1xuICAgICAgICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgICAgICB9XG4gICAgICB9O1xuICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICBjdXJyZW50QmdtID0ge2tleSwgc291cmNlLCBnYWlufTtcbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMgPSB7fSk6IHZvaWQge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGlmIChjdXJyZW50QmdtPy5rZXkgPT09IGtleU9yVXJsIHx8IGxvYWRpbmdCZ21LZXkgPT09IGtleU9yVXJsKSByZXR1cm47XG4gICAgc3RvcEJnbShvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICBjb25zdCBnZW4gPSArK2JnbUdlbmVyYXRpb247XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHBlbmRpbmdCZ20gPSB7a2V5OiBrZXlPclVybCwgb3B0c307XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHN0YXJ0QmdtTm93KGtleU9yVXJsLCBvcHRzLCBnZW4pO1xuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gdW5sb2NrKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHgpIHJldHVybjtcbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICB0cnkge1xuICAgICAgICBhd2FpdCBhdWRpb0N0eC5yZXN1bWUoKTtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgfVxuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3J1bm5pbmcnKSB7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgaWYgKHBlbmRpbmdCZ20gJiYgIWRpc3Bvc2VkKSB7XG4gICAgICAgIGNvbnN0IHtrZXksIG9wdHN9ID0gcGVuZGluZ0JnbTtcbiAgICAgICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgICAgIHN0YXJ0QmdtTm93KGtleSwgb3B0cywgYmdtR2VuZXJhdGlvbik7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGlmICh3aW4/LmFkZEV2ZW50TGlzdGVuZXIpIHtcbiAgICBjb25zdCBvbkdlc3R1cmUgPSAoKSA9PiB7XG4gICAgICB2b2lkIHVubG9jaygpO1xuICAgIH07XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gIH1cblxuICByZXR1cm4ge1xuICAgIGdldCBjb250ZXh0KCkge1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9LFxuICAgIGdldCBiZ21HYWluKCkge1xuICAgICAgcmV0dXJuIGJnbUdhaW47XG4gICAgfSxcbiAgICBnZXQgc2Z4R2FpbigpIHtcbiAgICAgIHJldHVybiBzZnhHYWluO1xuICAgIH0sXG4gICAgdW5sb2NrLFxuICAgIGFzeW5jIGxvYWQodHJhY2tzKSB7XG4gICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiB7bG9hZGVkOiBbXSwgZmFpbGVkOiBPYmplY3Qua2V5cyh0cmFja3MpfTtcbiAgICAgIGNvbnN0IGxvYWRlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGNvbnN0IGZhaWxlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgICBPYmplY3QuZW50cmllcyh0cmFja3MpLm1hcCgoW2tleSwgdXJsXSkgPT4ge1xuICAgICAgICAgIHJlZ2lzdGVyZWRLZXlzLmFkZChrZXkpO1xuICAgICAgICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgICAgICAgY29uc3QgYnl0ZXMgPSBhd2FpdCBmZXRjaEJ5dGVzKHVybCk7XG4gICAgICAgICAgICBpZiAoIWJ5dGVzIHx8IGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGlmIChjdHgpIHtcbiAgICAgICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBjdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgICAgICAgICBpZiAoZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIGRlY29kZWQuc2V0KGtleSwgYnVmKTtcbiAgICAgICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfSBjYXRjaCB7XG4gICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHJhd0J5dGVzLnNldChrZXksIGJ5dGVzKTtcbiAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgfSkoKTtcbiAgICAgICAgICBjb25zdCB0cmFja2VkID0gdGFzay5maW5hbGx5KCgpID0+IHtcbiAgICAgICAgICAgIGlmIChwZW5kaW5nTG9hZHMuZ2V0KGtleSkgPT09IHRyYWNrZWQpIHtcbiAgICAgICAgICAgICAgcGVuZGluZ0xvYWRzLmRlbGV0ZShrZXkpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH0pO1xuICAgICAgICAgIHBlbmRpbmdMb2Fkcy5zZXQoa2V5LCB0cmFja2VkKTtcbiAgICAgICAgICByZXR1cm4gdHJhY2tlZDtcbiAgICAgICAgfSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHtsb2FkZWQsIGZhaWxlZH07XG4gICAgfSxcbiAgICBwbGF5QmdtLFxuICAgIHN0b3BCZ20sXG4gICAgcGxheVNmeChrZXlPclVybCwgb3B0cyA9IHt9KSB7XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQpIHJldHVybjtcbiAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcgfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgIGNvbnN0IG1pbkdhcCA9IG9wdHMubWluR2FwTXMgPz8gZGVmYXVsdFNmeE1pbkdhcE1zO1xuICAgICAgY29uc3QgdCA9IG5vdygpO1xuICAgICAgY29uc3QgcHJldiA9IGxhc3RTZnhBdC5nZXQoa2V5T3JVcmwpO1xuICAgICAgaWYgKG1pbkdhcCA+IDAgJiYgcHJldiAhPT0gdW5kZWZpbmVkICYmIHQgLSBwcmV2IDwgbWluR2FwKSByZXR1cm47XG4gICAgICBsYXN0U2Z4QXQuc2V0KGtleU9yVXJsLCB0KTtcblxuICAgICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleU9yVXJsKS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgICBjb25zdCBiYXNlUmF0ZSA9IG9wdHMucmF0ZSA/PyAxO1xuICAgICAgICBjb25zdCBqaXR0ZXIgPSBvcHRzLmppdHRlciA/PyAwO1xuICAgICAgICBpZiAoc291cmNlLnBsYXliYWNrUmF0ZSkge1xuICAgICAgICAgIHNvdXJjZS5wbGF5YmFja1JhdGUudmFsdWUgPVxuICAgICAgICAgICAgaml0dGVyID4gMFxuICAgICAgICAgICAgICA/IE1hdGgubWF4KDAuMjUsIGJhc2VSYXRlICsgKE1hdGgucmFuZG9tKCkgKiAyIC0gMSkgKiBqaXR0ZXIpXG4gICAgICAgICAgICAgIDogYmFzZVJhdGU7XG4gICAgICAgIH1cbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICAgIGdhaW4uY29ubmVjdChzZnhHYWluKTtcbiAgICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICB9KTtcbiAgICB9LFxuICAgIHNldE11dGVkKG5leHQpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gQm9vbGVhbihuZXh0KTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgIH0sXG4gICAgdG9nZ2xlTXV0ZSgpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gIW11dGVkO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgICByZXR1cm4gbXV0ZWQ7XG4gICAgfSxcbiAgICBpc011dGVkOiAoKSA9PiBtdXRlZCxcbiAgICBzZXRCZ21Wb2x1bWUodm9sdW1lKSB7XG4gICAgICBiZ21Wb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIHNldFNmeFZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIHNmeFZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgZGlzcG9zZSgpIHtcbiAgICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICAgIHN0b3BCZ20oKTtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBjb25zdCB0b0Nsb3NlID0gY3R4O1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIG1hc3RlckdhaW4gPSBudWxsO1xuICAgICAgYmdtR2FpbiA9IG51bGw7XG4gICAgICBzZnhHYWluID0gbnVsbDtcbiAgICAgIHZvaWQgdG9DbG9zZT8uY2xvc2U/LigpLmNhdGNoKCgpID0+IHt9KTtcbiAgICB9LFxuICB9O1xufVxuIiwgImltcG9ydCB7IGNyZWF0ZUF1ZGlvLCB0eXBlIEF1ZGlvTWFuYWdlciB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvYXVkaW8nO1xuaW1wb3J0IHsgVW5pdFR5cGUgfSBmcm9tICcuL3R5cGVzJztcblxuY2xhc3MgQmlvQXVkaW9FbmdpbmUge1xuICBwcml2YXRlIGF1ZGlvOiBBdWRpb01hbmFnZXI7XG4gIHByaXZhdGUgbG9hZGVkID0gZmFsc2U7XG4gIHByaXZhdGUgYmdtU3RhcnRlZCA9IGZhbHNlO1xuICBwcml2YXRlIGxhc3RIdW1BdCA9IDA7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgdGhpcy5hdWRpbyA9IGNyZWF0ZUF1ZGlvKHtcbiAgICAgIGJnbVZvbHVtZTogMC4zNCxcbiAgICAgIHNmeFZvbHVtZTogMC43MixcbiAgICAgIG11dGVTdG9yYWdlS2V5OiAnaG9zdF9kZWZlbnNlX291dGJyZWFrX211dGVkJyxcbiAgICAgIGRlZmF1bHRTZnhNaW5HYXBNczogMzUsXG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgdW5sb2NrQW5kU3RhcnRCZ20oKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby51bmxvY2soKTtcbiAgICBpZiAoIXRoaXMubG9hZGVkKSB7XG4gICAgICB0aGlzLmxvYWRlZCA9IHRydWU7XG4gICAgICB0aGlzLmF1ZGlvXG4gICAgICAgIC5sb2FkKHsgYmdtOiAnYXNzZXRzL2F1ZGlvL2JnbV9pbW11bmUubXAzJyB9KVxuICAgICAgICAudGhlbigocmVzKSA9PiB7XG4gICAgICAgICAgaWYgKHJlcy5sb2FkZWQuaW5jbHVkZXMoJ2JnbScpICYmICF0aGlzLmJnbVN0YXJ0ZWQpIHtcbiAgICAgICAgICAgIHRoaXMuYmdtU3RhcnRlZCA9IHRydWU7XG4gICAgICAgICAgICB0aGlzLmF1ZGlvLnBsYXlCZ20oJ2JnbScsIHsgbG9vcDogdHJ1ZSwgdm9sdW1lOiAwLjM0LCBmYWRlTXM6IDYwMCB9KTtcbiAgICAgICAgICB9XG4gICAgICAgIH0pXG4gICAgICAgIC5jYXRjaCgoKSA9PiB7XG4gICAgICAgICAgLy8gR3JhY2VmdWwgZmFsbGJhY2sgaWYgQkdNIGNhbm5vdCBsb2FkXG4gICAgICAgIH0pO1xuICAgIH0gZWxzZSBpZiAoIXRoaXMuYmdtU3RhcnRlZCkge1xuICAgICAgdGhpcy5iZ21TdGFydGVkID0gdHJ1ZTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUJnbSgnYmdtJywgeyBsb29wOiB0cnVlLCB2b2x1bWU6IDAuMzQsIGZhZGVNczogNTAwIH0pO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBpc011dGVkKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiB0aGlzLmF1ZGlvLmlzTXV0ZWQoKTtcbiAgfVxuXG4gIHB1YmxpYyB0b2dnbGVNdXRlKCk6IGJvb2xlYW4ge1xuICAgIHRoaXMuYXVkaW8udW5sb2NrKCk7XG4gICAgY29uc3QgbXV0ZWQgPSB0aGlzLmF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgICBpZiAoIW11dGVkKSB7XG4gICAgICB0aGlzLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgfVxuICAgIHJldHVybiBtdXRlZDtcbiAgfVxuXG4gIHByaXZhdGUgZ2V0Q3R4QW5kT3V0KCk6IHsgY3R4OiBBdWRpb0NvbnRleHQ7IG91dDogR2Fpbk5vZGUgfSB8IG51bGwge1xuICAgIGlmICh0aGlzLmF1ZGlvLmlzTXV0ZWQoKSkgcmV0dXJuIG51bGw7XG4gICAgY29uc3QgY3R4ID0gdGhpcy5hdWRpby5jb250ZXh0O1xuICAgIGNvbnN0IG91dCA9IHRoaXMuYXVkaW8uc2Z4R2FpbjtcbiAgICBpZiAoIWN0eCB8fCAhb3V0IHx8IGN0eC5zdGF0ZSAhPT0gJ3J1bm5pbmcnKSByZXR1cm4gbnVsbDtcbiAgICByZXR1cm4geyBjdHgsIG91dCB9O1xuICB9XG5cbiAgcHVibGljIHBsYXlVaUNsaWNrKCk6IHZvaWQge1xuICAgIGNvbnN0IHBhaXIgPSB0aGlzLmdldEN0eEFuZE91dCgpO1xuICAgIGlmICghcGFpcikgcmV0dXJuO1xuICAgIGNvbnN0IHsgY3R4LCBvdXQgfSA9IHBhaXI7XG4gICAgY29uc3Qgbm93ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgIGNvbnN0IG9zYyA9IGN0eC5jcmVhdGVPc2NpbGxhdG9yKCk7XG4gICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgb3NjLnR5cGUgPSAndHJpYW5nbGUnO1xuICAgIG9zYy5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoNjIwLCBub3cpO1xuICAgIG9zYy5mcmVxdWVuY3kuZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSg5ODAsIG5vdyArIDAuMDU1KTtcbiAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWUoMC4xNCwgbm93KTtcbiAgICBnYWluLmdhaW4uZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgwLjAwMSwgbm93ICsgMC4wNjUpO1xuICAgIG9zYy5jb25uZWN0KGdhaW4pLmNvbm5lY3Qob3V0KTtcbiAgICBvc2Muc3RhcnQobm93KTtcbiAgICBvc2Muc3RvcChub3cgKyAwLjA3KTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5R2VzdHVyZUh1bShzcGVlZFJhdGlvOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBwYWlyID0gdGhpcy5nZXRDdHhBbmRPdXQoKTtcbiAgICBpZiAoIXBhaXIpIHJldHVybjtcbiAgICBjb25zdCB7IGN0eCwgb3V0IH0gPSBwYWlyO1xuICAgIGNvbnN0IG5vdyA9IGN0eC5jdXJyZW50VGltZTtcbiAgICBpZiAobm93IC0gdGhpcy5sYXN0SHVtQXQgPCAwLjA3NSkgcmV0dXJuO1xuICAgIHRoaXMubGFzdEh1bUF0ID0gbm93O1xuXG4gICAgY29uc3Qgb3NjID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICBvc2MudHlwZSA9ICdzaW5lJztcbiAgICBjb25zdCBiYXNlRnJlcSA9IDI4MCArIE1hdGgubWluKDEsIHNwZWVkUmF0aW8pICogMzIwO1xuICAgIG9zYy5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoYmFzZUZyZXEsIG5vdyk7XG4gICAgb3NjLmZyZXF1ZW5jeS5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKGJhc2VGcmVxICogMS4xNSwgbm93ICsgMC4wNyk7XG4gICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lKDAuMDQ1LCBub3cpO1xuICAgIGdhaW4uZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAxLCBub3cgKyAwLjA4KTtcbiAgICBvc2MuY29ubmVjdChnYWluKS5jb25uZWN0KG91dCk7XG4gICAgb3NjLnN0YXJ0KG5vdyk7XG4gICAgb3NjLnN0b3Aobm93ICsgMC4wODUpO1xuICB9XG5cbiAgcHVibGljIHBsYXlVbml0U3VtbW9uKHVuaXQ6IFVuaXRUeXBlKTogdm9pZCB7XG4gICAgY29uc3QgcGFpciA9IHRoaXMuZ2V0Q3R4QW5kT3V0KCk7XG4gICAgaWYgKCFwYWlyKSByZXR1cm47XG4gICAgY29uc3QgeyBjdHgsIG91dCB9ID0gcGFpcjtcbiAgICBjb25zdCBub3cgPSBjdHguY3VycmVudFRpbWU7XG5cbiAgICBjb25zdCBub3RlczogUmVjb3JkPFVuaXRUeXBlLCBudW1iZXJbXT4gPSB7XG4gICAgICBtYWNyb3BoYWdlOiBbMzkyLCA1MjMuMjUsIDY1OS4yNV0sXG4gICAgICBuZXV0cm9waGlsOiBbNTIzLjI1LCA2OTguNDYsIDk4Ny43N10sXG4gICAgICBhbnRpYm9keTogWzQ0MCwgNTU0LjM3LCA4ODBdLFxuICAgICAgdHJlZzogWzMyOS42MywgNDkzLjg4LCA2NTkuMjVdLFxuICAgIH07XG5cbiAgICBjb25zdCBjaG9yZCA9IG5vdGVzW3VuaXRdO1xuICAgIGNob3JkLmZvckVhY2goKGZyZXEsIGlkeCkgPT4ge1xuICAgICAgY29uc3Qgb3NjID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgb3NjLnR5cGUgPSB1bml0ID09PSAnbmV1dHJvcGhpbCcgPyAnc2F3dG9vdGgnIDogJ3NpbmUnO1xuICAgICAgY29uc3QgdDAgPSBub3cgKyBpZHggKiAwLjAzMjtcbiAgICAgIG9zYy5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoZnJlcSwgdDApO1xuICAgICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lKDAuMDAxLCB0MCk7XG4gICAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUodW5pdCA9PT0gJ25ldXRyb3BoaWwnID8gMC4wOSA6IDAuMTIsIHQwICsgMC4wMTUpO1xuICAgICAgZ2Fpbi5nYWluLmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMC4wMDEsIHQwICsgMC4yMik7XG4gICAgICBvc2MuY29ubmVjdChnYWluKS5jb25uZWN0KG91dCk7XG4gICAgICBvc2Muc3RhcnQodDApO1xuICAgICAgb3NjLnN0b3AodDAgKyAwLjI0KTtcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5Q29tcGxlbWVudFBvcCgpOiB2b2lkIHtcbiAgICBjb25zdCBwYWlyID0gdGhpcy5nZXRDdHhBbmRPdXQoKTtcbiAgICBpZiAoIXBhaXIpIHJldHVybjtcbiAgICBjb25zdCB7IGN0eCwgb3V0IH0gPSBwYWlyO1xuICAgIGNvbnN0IG5vdyA9IGN0eC5jdXJyZW50VGltZTtcbiAgICBjb25zdCBvc2MgPSBjdHguY3JlYXRlT3NjaWxsYXRvcigpO1xuICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgIG9zYy50eXBlID0gJ3NpbmUnO1xuICAgIG9zYy5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoMzQwLCBub3cpO1xuICAgIG9zYy5mcmVxdWVuY3kuZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgxMTgwLCBub3cgKyAwLjExKTtcbiAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWUoMC4xOCwgbm93KTtcbiAgICBnYWluLmdhaW4uZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgwLjAwMSwgbm93ICsgMC4xNCk7XG4gICAgb3NjLmNvbm5lY3QoZ2FpbikuY29ubmVjdChvdXQpO1xuICAgIG9zYy5zdGFydChub3cpO1xuICAgIG9zYy5zdG9wKG5vdyArIDAuMTUpO1xuICB9XG5cbiAgcHVibGljIHBsYXlFbmd1bGYoKTogdm9pZCB7XG4gICAgY29uc3QgcGFpciA9IHRoaXMuZ2V0Q3R4QW5kT3V0KCk7XG4gICAgaWYgKCFwYWlyKSByZXR1cm47XG4gICAgY29uc3QgeyBjdHgsIG91dCB9ID0gcGFpcjtcbiAgICBjb25zdCBub3cgPSBjdHguY3VycmVudFRpbWU7XG4gICAgY29uc3Qgb3NjID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICBvc2MudHlwZSA9ICd0cmlhbmdsZSc7XG4gICAgb3NjLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZSgyNjAsIG5vdyk7XG4gICAgb3NjLmZyZXF1ZW5jeS5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDEyNSwgbm93ICsgMC4wOSk7XG4gICAgb3NjLmZyZXF1ZW5jeS5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDQyMCwgbm93ICsgMC4xNik7XG4gICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lKDAuMTYsIG5vdyk7XG4gICAgZ2Fpbi5nYWluLmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMC4wMDEsIG5vdyArIDAuMTgpO1xuICAgIG9zYy5jb25uZWN0KGdhaW4pLmNvbm5lY3Qob3V0KTtcbiAgICBvc2Muc3RhcnQobm93KTtcbiAgICBvc2Muc3RvcChub3cgKyAwLjE5KTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5TmV1dHJvcGhpbEJ1cnN0KCk6IHZvaWQge1xuICAgIGNvbnN0IHBhaXIgPSB0aGlzLmdldEN0eEFuZE91dCgpO1xuICAgIGlmICghcGFpcikgcmV0dXJuO1xuICAgIGNvbnN0IHsgY3R4LCBvdXQgfSA9IHBhaXI7XG4gICAgY29uc3Qgbm93ID0gY3R4LmN1cnJlbnRUaW1lO1xuXG4gICAgLy8gQ3Jpc3AgZmlsdGVyZWQgbm9pc2UgYnVyc3QgKyBicmlnaHQgc25hcFxuICAgIGNvbnN0IGJ1ZkxlbiA9IE1hdGguZmxvb3IoY3R4LnNhbXBsZVJhdGUgKiAwLjE2KTtcbiAgICBjb25zdCBidWZmZXIgPSBjdHguY3JlYXRlQnVmZmVyKDEsIGJ1ZkxlbiwgY3R4LnNhbXBsZVJhdGUpO1xuICAgIGNvbnN0IGRhdGEgPSBidWZmZXIuZ2V0Q2hhbm5lbERhdGEoMCk7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBidWZMZW47IGkrKykge1xuICAgICAgZGF0YVtpXSA9IChNYXRoLnJhbmRvbSgpICogMiAtIDEpICogTWF0aC5leHAoLWkgLyAoYnVmTGVuICogMC4zNSkpO1xuICAgIH1cbiAgICBjb25zdCBub2lzZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICBub2lzZS5idWZmZXIgPSBidWZmZXI7XG5cbiAgICBjb25zdCBmaWx0ZXIgPSBjdHguY3JlYXRlQmlxdWFkRmlsdGVyKCk7XG4gICAgZmlsdGVyLnR5cGUgPSAnYmFuZHBhc3MnO1xuICAgIGZpbHRlci5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoMTgwMCwgbm93KTtcbiAgICBmaWx0ZXIuUS5zZXRWYWx1ZUF0VGltZSgxLjgsIG5vdyk7XG5cbiAgICBjb25zdCBuR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgbkdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZSgwLjI0LCBub3cpO1xuICAgIG5HYWluLmdhaW4uZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgwLjAwMSwgbm93ICsgMC4xNik7XG5cbiAgICBub2lzZS5jb25uZWN0KGZpbHRlcikuY29ubmVjdChuR2FpbikuY29ubmVjdChvdXQpO1xuICAgIG5vaXNlLnN0YXJ0KG5vdyk7XG5cbiAgICBjb25zdCBvc2MgPSBjdHguY3JlYXRlT3NjaWxsYXRvcigpO1xuICAgIGNvbnN0IG9HYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICBvc2MudHlwZSA9ICdzYXd0b290aCc7XG4gICAgb3NjLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZSg2NDAsIG5vdyk7XG4gICAgb3NjLmZyZXF1ZW5jeS5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDE2MCwgbm93ICsgMC4xMik7XG4gICAgb0dhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZSgwLjE0LCBub3cpO1xuICAgIG9HYWluLmdhaW4uZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgwLjAwMSwgbm93ICsgMC4xMyk7XG4gICAgb3NjLmNvbm5lY3Qob0dhaW4pLmNvbm5lY3Qob3V0KTtcbiAgICBvc2Muc3RhcnQobm93KTtcbiAgICBvc2Muc3RvcChub3cgKyAwLjE0KTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5QXJtb3JQaWVyY2UoKTogdm9pZCB7XG4gICAgLy8gRGVlcCBiYXNzIHRocnVtICsgbmVvbiBiaW9sdW1pbmVzY2VudCBzaGltbWVyXG4gICAgY29uc3QgcGFpciA9IHRoaXMuZ2V0Q3R4QW5kT3V0KCk7XG4gICAgaWYgKCFwYWlyKSByZXR1cm47XG4gICAgY29uc3QgeyBjdHgsIG91dCB9ID0gcGFpcjtcbiAgICBjb25zdCBub3cgPSBjdHguY3VycmVudFRpbWU7XG5cbiAgICAvLyAxKSBEZWVwIHN1Yi1iYXNzIHRocnVtXG4gICAgY29uc3Qgc3ViID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICBjb25zdCBzdWJHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICBzdWIudHlwZSA9ICdzaW5lJztcbiAgICBzdWIuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKDExOCwgbm93KTtcbiAgICBzdWIuZnJlcXVlbmN5LmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoNDgsIG5vdyArIDAuNDIpO1xuICAgIHN1YkdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZSgwLjM2LCBub3cpO1xuICAgIHN1YkdhaW4uZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAxLCBub3cgKyAwLjQ4KTtcbiAgICBzdWIuY29ubmVjdChzdWJHYWluKS5jb25uZWN0KG91dCk7XG4gICAgc3ViLnN0YXJ0KG5vdyk7XG4gICAgc3ViLnN0b3Aobm93ICsgMC41KTtcblxuICAgIC8vIDIpIFdhcm0gcmVzb25hbnQgbWlkLWJhc3MgYm9keVxuICAgIGNvbnN0IGJvZHkgPSBjdHguY3JlYXRlT3NjaWxsYXRvcigpO1xuICAgIGNvbnN0IGJvZHlHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICBib2R5LnR5cGUgPSAndHJpYW5nbGUnO1xuICAgIGJvZHkuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKDIyMCwgbm93KTtcbiAgICBib2R5LmZyZXF1ZW5jeS5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDExMCwgbm93ICsgMC4zKTtcbiAgICBib2R5R2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lKDAuMTYsIG5vdyk7XG4gICAgYm9keUdhaW4uZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAxLCBub3cgKyAwLjM0KTtcbiAgICBib2R5LmNvbm5lY3QoYm9keUdhaW4pLmNvbm5lY3Qob3V0KTtcbiAgICBib2R5LnN0YXJ0KG5vdyk7XG4gICAgYm9keS5zdG9wKG5vdyArIDAuMzUpO1xuXG4gICAgLy8gMykgQmlvbHVtaW5lc2NlbnQgY3J5c3RhbGxpbmUgc2hpbW1lciBjaG9yZFxuICAgIGNvbnN0IHNoaW1tZXJGcmVxcyA9IFs4ODAsIDExMDguNzMsIDEzMTguNTEsIDE3NjBdO1xuICAgIHNoaW1tZXJGcmVxcy5mb3JFYWNoKChmLCBpZHgpID0+IHtcbiAgICAgIGNvbnN0IG9zYyA9IGN0eC5jcmVhdGVPc2NpbGxhdG9yKCk7XG4gICAgICBjb25zdCBnID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIG9zYy50eXBlID0gJ3NpbmUnO1xuICAgICAgY29uc3QgdDAgPSBub3cgKyBpZHggKiAwLjAyODtcbiAgICAgIG9zYy5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoZiwgdDApO1xuICAgICAgb3NjLmZyZXF1ZW5jeS5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKGYgKiAxLjAzLCB0MCArIDAuMzIpO1xuICAgICAgZy5nYWluLnNldFZhbHVlQXRUaW1lKDAuMDAxLCB0MCk7XG4gICAgICBnLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMC4wOTUsIHQwICsgMC4wMik7XG4gICAgICBnLmdhaW4uZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgwLjAwMSwgdDAgKyAwLjM4KTtcbiAgICAgIG9zYy5jb25uZWN0KGcpLmNvbm5lY3Qob3V0KTtcbiAgICAgIG9zYy5zdGFydCh0MCk7XG4gICAgICBvc2Muc3RvcCh0MCArIDAuNCk7XG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgcGxheU5lY3Jvc2lzQWxhcm0oKTogdm9pZCB7XG4gICAgY29uc3QgcGFpciA9IHRoaXMuZ2V0Q3R4QW5kT3V0KCk7XG4gICAgaWYgKCFwYWlyKSByZXR1cm47XG4gICAgY29uc3QgeyBjdHgsIG91dCB9ID0gcGFpcjtcbiAgICBjb25zdCBub3cgPSBjdHguY3VycmVudFRpbWU7XG5cbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDI7IGkrKykge1xuICAgICAgY29uc3QgdDAgPSBub3cgKyBpICogMC4xNjtcbiAgICAgIGNvbnN0IG9zYyA9IGN0eC5jcmVhdGVPc2NpbGxhdG9yKCk7XG4gICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIG9zYy50eXBlID0gJ3Nhd3Rvb3RoJztcbiAgICAgIG9zYy5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoMjEwLCB0MCk7XG4gICAgICBvc2MuZnJlcXVlbmN5LmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDE0NSwgdDAgKyAwLjEzKTtcbiAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZSgwLjE1LCB0MCk7XG4gICAgICBnYWluLmdhaW4uZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgwLjAwMSwgdDAgKyAwLjE0KTtcbiAgICAgIG9zYy5jb25uZWN0KGdhaW4pLmNvbm5lY3Qob3V0KTtcbiAgICAgIG9zYy5zdGFydCh0MCk7XG4gICAgICBvc2Muc3RvcCh0MCArIDAuMTUpO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBwbGF5U3RhYmlsaXplKCk6IHZvaWQge1xuICAgIGNvbnN0IHBhaXIgPSB0aGlzLmdldEN0eEFuZE91dCgpO1xuICAgIGlmICghcGFpcikgcmV0dXJuO1xuICAgIGNvbnN0IHsgY3R4LCBvdXQgfSA9IHBhaXI7XG4gICAgY29uc3Qgbm93ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgIGNvbnN0IGZyZXFzID0gWzQ0MCwgNTg3LjMzLCA4ODBdO1xuICAgIGZyZXFzLmZvckVhY2goKGYsIGkpID0+IHtcbiAgICAgIGNvbnN0IHQwID0gbm93ICsgaSAqIDAuMDU7XG4gICAgICBjb25zdCBvc2MgPSBjdHguY3JlYXRlT3NjaWxsYXRvcigpO1xuICAgICAgY29uc3QgZyA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBvc2MudHlwZSA9ICdzaW5lJztcbiAgICAgIG9zYy5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoZiwgdDApO1xuICAgICAgZy5nYWluLnNldFZhbHVlQXRUaW1lKDAuMTMsIHQwKTtcbiAgICAgIGcuZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAxLCB0MCArIDAuMjIpO1xuICAgICAgb3NjLmNvbm5lY3QoZykuY29ubmVjdChvdXQpO1xuICAgICAgb3NjLnN0YXJ0KHQwKTtcbiAgICAgIG9zYy5zdG9wKHQwICsgMC4yNCk7XG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgcGxheVdhdmVDbGVhcigpOiB2b2lkIHtcbiAgICBjb25zdCBwYWlyID0gdGhpcy5nZXRDdHhBbmRPdXQoKTtcbiAgICBpZiAoIXBhaXIpIHJldHVybjtcbiAgICBjb25zdCB7IGN0eCwgb3V0IH0gPSBwYWlyO1xuICAgIGNvbnN0IG5vdyA9IGN0eC5jdXJyZW50VGltZTtcbiAgICBjb25zdCBub3RlcyA9IFs1MjMuMjUsIDY1OS4yNSwgNzgzLjk5LCAxMDQ2LjVdO1xuICAgIG5vdGVzLmZvckVhY2goKGYsIGkpID0+IHtcbiAgICAgIGNvbnN0IHQwID0gbm93ICsgaSAqIDAuMDg1O1xuICAgICAgY29uc3Qgb3NjID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICAgIGNvbnN0IGcgPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgb3NjLnR5cGUgPSAndHJpYW5nbGUnO1xuICAgICAgb3NjLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZShmLCB0MCk7XG4gICAgICBnLmdhaW4uc2V0VmFsdWVBdFRpbWUoMC4wMDEsIHQwKTtcbiAgICAgIGcuZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLjE2LCB0MCArIDAuMDIpO1xuICAgICAgZy5nYWluLmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMC4wMDEsIHQwICsgMC4zNik7XG4gICAgICBvc2MuY29ubmVjdChnKS5jb25uZWN0KG91dCk7XG4gICAgICBvc2Muc3RhcnQodDApO1xuICAgICAgb3NjLnN0b3AodDAgKyAwLjM4KTtcbiAgICB9KTtcbiAgfVxufVxuXG5leHBvcnQgY29uc3QgYmlvQXVkaW8gPSBuZXcgQmlvQXVkaW9FbmdpbmUoKTtcbiIsICJpbXBvcnQgeyBBcm1vclNoYXBlLCBQYW5lbElkLCBVbml0VHlwZSwgV2F2ZUNvbmZpZyB9IGZyb20gJy4vdHlwZXMnO1xuXG5leHBvcnQgY29uc3QgQ09MT1JTID0ge1xuICBiZ0RlZXA6ICcjMDYxMzIyJyxcbiAgYmdQYW5lbDogJyMwYTFkMzQnLFxuICBiZ1BhbmVsQWx0OiAnIzBjMjIzZCcsXG4gIGdyaWRMaW5lOiAncmdiYSg2NiwgMTg2LCAyMjQsIDAuMDkpJyxcbiAgY3lhbjogJyMyMmUzZjYnLFxuICBjb3JhbDogJyNmZjVlNzgnLFxuICBhbWJlcjogJyNmZmI4MzAnLFxuICBtYWdlbnRhOiAnI2YwNTZkOCcsXG4gIGxpbWU6ICcjNDdmMDk2JyxcbiAgaW5kaWdvOiAnIzVjN2NmYScsXG4gIHdoaXRlOiAnI2VlZjdmZicsXG4gIG11dGVkOiAnIzhmYjRkNCcsXG4gIG5lY3Jvc2lzOiAnI2ZmMmU1NScsXG59IGFzIGNvbnN0O1xuXG5leHBvcnQgY29uc3QgVU5JVF9DT05GSUc6IFJlY29yZDxcbiAgVW5pdFR5cGUsXG4gIHtcbiAgICBuYW1lOiBzdHJpbmc7XG4gICAgY29zdDogbnVtYmVyO1xuICAgIGNvbG9yOiBzdHJpbmc7XG4gICAgY29vbGRvd246IG51bWJlcjtcbiAgICBsaWZlOiBudW1iZXI7XG4gICAgZmV2ZXJEZWx0YTogbnVtYmVyO1xuICAgIGdlc3R1cmVMYWJlbDogc3RyaW5nO1xuICB9XG4+ID0ge1xuICBtYWNyb3BoYWdlOiB7XG4gICAgbmFtZTogJ01hY3JvcGhhZ2UnLFxuICAgIGNvc3Q6IDE4LFxuICAgIGNvbG9yOiBDT0xPUlMuY3lhbixcbiAgICBjb29sZG93bjogMC40NSxcbiAgICBsaWZlOiAxNixcbiAgICBmZXZlckRlbHRhOiAwLFxuICAgIGdlc3R1cmVMYWJlbDogJ0NpcmNsZSBcdTI1Q0InLFxuICB9LFxuICBuZXV0cm9waGlsOiB7XG4gICAgbmFtZTogJ05ldXRyb3BoaWwnLFxuICAgIGNvc3Q6IDIyLFxuICAgIGNvbG9yOiBDT0xPUlMuYW1iZXIsXG4gICAgY29vbGRvd246IDAuNjUsXG4gICAgbGlmZTogOC41LFxuICAgIGZldmVyRGVsdGE6IDguNSxcbiAgICBnZXN0dXJlTGFiZWw6ICdaaWd6YWcgXHUyNkExJyxcbiAgfSxcbiAgYW50aWJvZHk6IHtcbiAgICBuYW1lOiAnQi1DZWxsIC8gQWInLFxuICAgIGNvc3Q6IDIwLFxuICAgIGNvbG9yOiBDT0xPUlMubWFnZW50YSxcbiAgICBjb29sZG93bjogMC41LFxuICAgIGxpZmU6IDExLFxuICAgIGZldmVyRGVsdGE6IDEuNSxcbiAgICBnZXN0dXJlTGFiZWw6ICdUcmlhbmdsZSBcdTI1QjMnLFxuICB9LFxuICB0cmVnOiB7XG4gICAgbmFtZTogJ1JlZyBULUNlbGwnLFxuICAgIGNvc3Q6IDE2LFxuICAgIGNvbG9yOiBDT0xPUlMubGltZSxcbiAgICBjb29sZG93bjogMC40NSxcbiAgICBsaWZlOiAxMyxcbiAgICBmZXZlckRlbHRhOiAtMTQsXG4gICAgZ2VzdHVyZUxhYmVsOiAnV2F2ZSBcdTIyM0YnLFxuICB9LFxufTtcblxuZXhwb3J0IGNvbnN0IEFSTU9SX1NIQVBFUzogQXJtb3JTaGFwZVtdID0gWyd0cmlhbmdsZScsICdjaXJjbGUnLCAnZGlhbW9uZCddO1xuXG5leHBvcnQgY29uc3QgQVJNT1JfQ09MT1JTOiBSZWNvcmQ8QXJtb3JTaGFwZSwgc3RyaW5nPiA9IHtcbiAgdHJpYW5nbGU6ICcjZjA1NmQ4JyxcbiAgY2lyY2xlOiAnIzIyZTNmNicsXG4gIGRpYW1vbmQ6ICcjZmZiODMwJyxcbn07XG5cbmV4cG9ydCBjb25zdCBQQU5FTF9NRVRBOiBSZWNvcmQ8XG4gIFBhbmVsSWQsXG4gIHsgdGl0bGU6IHN0cmluZzsgc3VidGl0bGU6IHN0cmluZzsgYWNjZW50OiBzdHJpbmcgfVxuPiA9IHtcbiAgc2tpbjoge1xuICAgIHRpdGxlOiAnMSBcdTAwQjcgU0tJTiAmIENPTVBMRU1FTlQnLFxuICAgIHN1YnRpdGxlOiAnVGFwIGJyZWFjaGVzIHRvIHNlYWwgJiB0YWcnLFxuICAgIGFjY2VudDogQ09MT1JTLmN5YW4sXG4gIH0sXG4gIGZyb250bGluZToge1xuICAgIHRpdGxlOiAnMiBcdTAwQjcgRlJPTlRMSU5FIFRBQ1RJQ1MnLFxuICAgIHN1YnRpdGxlOiAnTWFjcm9waGFnZXMgXHUyNUNCICYgTkVUcyBcdTI2QTEnLFxuICAgIGFjY2VudDogQ09MT1JTLmFtYmVyLFxuICB9LFxuICBseW1waDoge1xuICAgIHRpdGxlOiAnMyBcdTAwQjcgTFlNUEggTk9ERSBIVUInLFxuICAgIHN1YnRpdGxlOiAnTWF0Y2ggYXJtb3IgXHUyNUIzIFx1MjVDQiBcdTI1QzcgJiBmaXJlJyxcbiAgICBhY2NlbnQ6IENPTE9SUy5tYWdlbnRhLFxuICB9LFxuICB0cmVnOiB7XG4gICAgdGl0bGU6ICc0IFx1MDBCNyBUUkVHIFNUT1JNIENPTlRST0wnLFxuICAgIHN1YnRpdGxlOiAnRHJhdyBcdTIyM0YgdG8gY29vbCBjeXRva2luZXMnLFxuICAgIGFjY2VudDogQ09MT1JTLmxpbWUsXG4gIH0sXG59O1xuXG5leHBvcnQgY29uc3QgV0FWRVM6IFdhdmVDb25maWdbXSA9IFtcbiAge1xuICAgIHdhdmU6IDEsXG4gICAgbmFtZTogJ0luaXRpYWwgQnJlYWNoJyxcbiAgICB0b3RhbFNwYXduczogMTIsXG4gICAgc3Bhd25JbnRlcnZhbDogMi4wLFxuICAgIHZpcnVzUmF0aW86IDAuMTUsXG4gICAgYXJtb3JDaGFuY2U6IDAuMTUsXG4gICAgbWF4QnJlYWNoZXM6IDIsXG4gICAgY3l0b2tpbmVSYXRlOiAwLjI1LFxuICB9LFxuICB7XG4gICAgd2F2ZTogMixcbiAgICBuYW1lOiAnQmFjdGVyaWFsIFN1cmdlJyxcbiAgICB0b3RhbFNwYXduczogMTcsXG4gICAgc3Bhd25JbnRlcnZhbDogMS42NSxcbiAgICB2aXJ1c1JhdGlvOiAwLjMsXG4gICAgYXJtb3JDaGFuY2U6IDAuMzIsXG4gICAgbWF4QnJlYWNoZXM6IDMsXG4gICAgY3l0b2tpbmVSYXRlOiAwLjQ1LFxuICB9LFxuICB7XG4gICAgd2F2ZTogMyxcbiAgICBuYW1lOiAnVmlyYWwgQ28tSW5mZWN0aW9uJyxcbiAgICB0b3RhbFNwYXduczogMjIsXG4gICAgc3Bhd25JbnRlcnZhbDogMS40NSxcbiAgICB2aXJ1c1JhdGlvOiAwLjQ4LFxuICAgIGFybW9yQ2hhbmNlOiAwLjQ4LFxuICAgIG1heEJyZWFjaGVzOiAzLFxuICAgIGN5dG9raW5lUmF0ZTogMC42NSxcbiAgfSxcbiAge1xuICAgIHdhdmU6IDQsXG4gICAgbmFtZTogJ0FudGlnZW5pYyBEcmlmdCcsXG4gICAgdG90YWxTcGF3bnM6IDI3LFxuICAgIHNwYXduSW50ZXJ2YWw6IDEuMjUsXG4gICAgdmlydXNSYXRpbzogMC41NSxcbiAgICBhcm1vckNoYW5jZTogMC42MixcbiAgICBtYXhCcmVhY2hlczogNCxcbiAgICBjeXRva2luZVJhdGU6IDAuODUsXG4gIH0sXG4gIHtcbiAgICB3YXZlOiA1LFxuICAgIG5hbWU6ICdDeXRva2luZSBDYXBzdG9uZScsXG4gICAgdG90YWxTcGF3bnM6IDM0LFxuICAgIHNwYXduSW50ZXJ2YWw6IDEuMDgsXG4gICAgdmlydXNSYXRpbzogMC42LFxuICAgIGFybW9yQ2hhbmNlOiAwLjcyLFxuICAgIG1heEJyZWFjaGVzOiA0LFxuICAgIGN5dG9raW5lUmF0ZTogMS4wNSxcbiAgfSxcbl07XG5cbmV4cG9ydCBmdW5jdGlvbiBnZXRXYXZlQ29uZmlnKHdhdmVOdW06IG51bWJlcik6IFdhdmVDb25maWcge1xuICBpZiAod2F2ZU51bSA8PSBXQVZFUy5sZW5ndGgpIHtcbiAgICByZXR1cm4gV0FWRVNbd2F2ZU51bSAtIDFdO1xuICB9XG4gIGNvbnN0IGV4dHJhID0gd2F2ZU51bSAtIFdBVkVTLmxlbmd0aDtcbiAgcmV0dXJuIHtcbiAgICB3YXZlOiB3YXZlTnVtLFxuICAgIG5hbWU6IGBFbmRsZXNzIE11dGF0aW9uICR7ZXh0cmF9YCxcbiAgICB0b3RhbFNwYXduczogMzQgKyBleHRyYSAqIDcsXG4gICAgc3Bhd25JbnRlcnZhbDogTWF0aC5tYXgoMC42OCwgMS4wOCAtIGV4dHJhICogMC4wNyksXG4gICAgdmlydXNSYXRpbzogMC42LFxuICAgIGFybW9yQ2hhbmNlOiBNYXRoLm1pbigwLjg1LCAwLjcyICsgZXh0cmEgKiAwLjA0KSxcbiAgICBtYXhCcmVhY2hlczogNCxcbiAgICBjeXRva2luZVJhdGU6IDEuMDUgKyBleHRyYSAqIDAuMTgsXG4gIH07XG59XG4iLCAiaW1wb3J0IHsgR2VzdHVyZVBvaW50LCBVbml0VHlwZSB9IGZyb20gJy4vdHlwZXMnO1xuXG5leHBvcnQgaW50ZXJmYWNlIEdlc3R1cmVSZXN1bHQge1xuICBraW5kOiAndGFwJyB8ICdnZXN0dXJlJztcbiAgdW5pdD86IFVuaXRUeXBlO1xuICBsYWJlbD86IHN0cmluZztcbiAgY2VudGVyWDogbnVtYmVyO1xuICBjZW50ZXJZOiBudW1iZXI7XG59XG5cbi8qKlxuICogQ2xhc3NpZmllcyBhIHBsYXllcidzIGRyYXduIHN0cm9rZSBpbnRvIG9uZSBvZiB0aGUgZm91ciBpbW11bmUgc3VtbW9uaW5nIGdlc3R1cmVzOlxuICogLSBDaXJjbGUgLyBMb29wICAgICAgLT4gbWFjcm9waGFnZVxuICogLSBaaWd6YWcgLyBMaWdodG5pbmcgLT4gbmV1dHJvcGhpbFxuICogLSBUcmlhbmdsZSAvIFYgICAgICAgLT4gYW50aWJvZHlcbiAqIC0gV2F2ZSAvIFMtY3VydmUgICAgIC0+IHRyZWdcbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGNsYXNzaWZ5R2VzdHVyZShwb2ludHM6IEdlc3R1cmVQb2ludFtdKTogR2VzdHVyZVJlc3VsdCB7XG4gIGlmIChwb2ludHMubGVuZ3RoID09PSAwKSB7XG4gICAgcmV0dXJuIHsga2luZDogJ3RhcCcsIGNlbnRlclg6IDAsIGNlbnRlclk6IDAgfTtcbiAgfVxuXG4gIGxldCBtaW5YID0gSW5maW5pdHk7XG4gIGxldCBtYXhYID0gLUluZmluaXR5O1xuICBsZXQgbWluWSA9IEluZmluaXR5O1xuICBsZXQgbWF4WSA9IC1JbmZpbml0eTtcbiAgbGV0IHRvdGFsTGVuID0gMDtcblxuICBmb3IgKGxldCBpID0gMDsgaSA8IHBvaW50cy5sZW5ndGg7IGkrKykge1xuICAgIGNvbnN0IHAgPSBwb2ludHNbaV07XG4gICAgaWYgKHAueCA8IG1pblgpIG1pblggPSBwLng7XG4gICAgaWYgKHAueCA+IG1heFgpIG1heFggPSBwLng7XG4gICAgaWYgKHAueSA8IG1pblkpIG1pblkgPSBwLnk7XG4gICAgaWYgKHAueSA+IG1heFkpIG1heFkgPSBwLnk7XG4gICAgaWYgKGkgPiAwKSB7XG4gICAgICB0b3RhbExlbiArPSBNYXRoLmh5cG90KHAueCAtIHBvaW50c1tpIC0gMV0ueCwgcC55IC0gcG9pbnRzW2kgLSAxXS55KTtcbiAgICB9XG4gIH1cblxuICBjb25zdCBjZW50ZXJYID0gKG1pblggKyBtYXhYKSAqIDAuNTtcbiAgY29uc3QgY2VudGVyWSA9IChtaW5ZICsgbWF4WSkgKiAwLjU7XG4gIGNvbnN0IHdpZHRoID0gTWF0aC5tYXgoMSwgbWF4WCAtIG1pblgpO1xuICBjb25zdCBoZWlnaHQgPSBNYXRoLm1heCgxLCBtYXhZIC0gbWluWSk7XG4gIGNvbnN0IGRpYWcgPSBNYXRoLmh5cG90KHdpZHRoLCBoZWlnaHQpO1xuXG4gIC8vIFNob3J0IHN0cm9rZSAtPiB0cmVhdCBhcyBkaXJlY3QgdGFwL2NsaWNrXG4gIGlmICh0b3RhbExlbiA8IDI4IHx8IGRpYWcgPCAxOCB8fCBwb2ludHMubGVuZ3RoIDwgNCkge1xuICAgIHJldHVybiB7IGtpbmQ6ICd0YXAnLCBjZW50ZXJYOiBwb2ludHNbMF0ueCwgY2VudGVyWTogcG9pbnRzWzBdLnkgfTtcbiAgfVxuXG4gIC8vIFJlc2FtcGxlIHRvIDI4IGV2ZW5seSBzcGFjZWQgcG9pbnRzIGZvciByZWxpYWJsZSBzaGFwZSBhbmFseXNpc1xuICBjb25zdCByZXNhbXBsZWQgPSByZXNhbXBsZVBvaW50cyhwb2ludHMsIDI4KTtcbiAgY29uc3QgZmlyc3QgPSByZXNhbXBsZWRbMF07XG4gIGNvbnN0IGxhc3QgPSByZXNhbXBsZWRbcmVzYW1wbGVkLmxlbmd0aCAtIDFdO1xuICBjb25zdCBlbmREaXN0ID0gTWF0aC5oeXBvdChsYXN0LnggLSBmaXJzdC54LCBsYXN0LnkgLSBmaXJzdC55KTtcbiAgY29uc3QgY2xvc3VyZVJhdGlvID0gZW5kRGlzdCAvIE1hdGgubWF4KDEsIGRpYWcpO1xuXG4gIC8vIENvdW50IHNoYXJwIGRpcmVjdGlvbiB0dXJucyBhbmQgdG90YWwgc2lnbmVkIHdpbmRpbmcgYW5nbGVcbiAgbGV0IHRvdGFsU2lnbmVkVHVybiA9IDA7XG4gIGxldCBzaGFycENvcm5lcnMgPSAwO1xuICBsZXQgeFJldmVyc2FscyA9IDA7XG4gIGxldCB5UmV2ZXJzYWxzID0gMDtcbiAgbGV0IHByZXZEeFNpZ24gPSAwO1xuICBsZXQgcHJldkR5U2lnbiA9IDA7XG5cbiAgZm9yIChsZXQgaSA9IDE7IGkgPCByZXNhbXBsZWQubGVuZ3RoIC0gMTsgaSsrKSB7XG4gICAgY29uc3QgdjF4ID0gcmVzYW1wbGVkW2ldLnggLSByZXNhbXBsZWRbaSAtIDFdLng7XG4gICAgY29uc3QgdjF5ID0gcmVzYW1wbGVkW2ldLnkgLSByZXNhbXBsZWRbaSAtIDFdLnk7XG4gICAgY29uc3QgdjJ4ID0gcmVzYW1wbGVkW2kgKyAxXS54IC0gcmVzYW1wbGVkW2ldLng7XG4gICAgY29uc3QgdjJ5ID0gcmVzYW1wbGVkW2kgKyAxXS55IC0gcmVzYW1wbGVkW2ldLnk7XG5cbiAgICBjb25zdCBhMSA9IE1hdGguYXRhbjIodjF5LCB2MXgpO1xuICAgIGNvbnN0IGEyID0gTWF0aC5hdGFuMih2MnksIHYyeCk7XG4gICAgbGV0IGRpZmYgPSBhMiAtIGExO1xuICAgIHdoaWxlIChkaWZmID4gTWF0aC5QSSkgZGlmZiAtPSBNYXRoLlBJICogMjtcbiAgICB3aGlsZSAoZGlmZiA8IC1NYXRoLlBJKSBkaWZmICs9IE1hdGguUEkgKiAyO1xuICAgIHRvdGFsU2lnbmVkVHVybiArPSBkaWZmO1xuXG4gICAgaWYgKE1hdGguYWJzKGRpZmYpID4gMC43Mikge1xuICAgICAgc2hhcnBDb3JuZXJzKys7XG4gICAgfVxuXG4gICAgY29uc3QgZHhTaWduID0gTWF0aC5hYnModjF4KSA+IDEuMiA/IE1hdGguc2lnbih2MXgpIDogMDtcbiAgICBjb25zdCBkeVNpZ24gPSBNYXRoLmFicyh2MXkpID4gMS4yID8gTWF0aC5zaWduKHYxeSkgOiAwO1xuICAgIGlmIChkeFNpZ24gIT09IDAgJiYgcHJldkR4U2lnbiAhPT0gMCAmJiBkeFNpZ24gIT09IHByZXZEeFNpZ24pIHhSZXZlcnNhbHMrKztcbiAgICBpZiAoZHlTaWduICE9PSAwICYmIHByZXZEeVNpZ24gIT09IDAgJiYgZHlTaWduICE9PSBwcmV2RHlTaWduKSB5UmV2ZXJzYWxzKys7XG4gICAgaWYgKGR4U2lnbiAhPT0gMCkgcHJldkR4U2lnbiA9IGR4U2lnbjtcbiAgICBpZiAoZHlTaWduICE9PSAwKSBwcmV2RHlTaWduID0gZHlTaWduO1xuICB9XG5cbiAgY29uc3QgYWJzV2luZGluZyA9IE1hdGguYWJzKHRvdGFsU2lnbmVkVHVybik7XG5cbiAgLy8gQ2hlY2sgcmFkaWFsIHZhcmlhbmNlIGZyb20gY2VudHJvaWQgKGNpcmNsZXMgaGF2ZSBjb25zaXN0ZW50IHJhZGl1cylcbiAgbGV0IG1lYW5SID0gMDtcbiAgY29uc3QgcmFkaWk6IG51bWJlcltdID0gW107XG4gIGZvciAoY29uc3QgcCBvZiByZXNhbXBsZWQpIHtcbiAgICBjb25zdCByID0gTWF0aC5oeXBvdChwLnggLSBjZW50ZXJYLCBwLnkgLSBjZW50ZXJZKTtcbiAgICByYWRpaS5wdXNoKHIpO1xuICAgIG1lYW5SICs9IHI7XG4gIH1cbiAgbWVhblIgLz0gcmVzYW1wbGVkLmxlbmd0aDtcbiAgbGV0IHZhclIgPSAwO1xuICBmb3IgKGNvbnN0IHIgb2YgcmFkaWkpIHtcbiAgICBjb25zdCBkID0gciAtIG1lYW5SO1xuICAgIHZhclIgKz0gZCAqIGQ7XG4gIH1cbiAgY29uc3QgcmFkaWFsQ1YgPSBNYXRoLnNxcnQodmFyUiAvIHJlc2FtcGxlZC5sZW5ndGgpIC8gTWF0aC5tYXgoMSwgbWVhblIpO1xuXG4gIC8vIDEpIENsb3NlZCBvciBuZWFybHktY2xvc2VkIHNoYXBlIC0+IGRpc3Rpbmd1aXNoIENpcmNsZSB2cyBUcmlhbmdsZVxuICBpZiAoY2xvc3VyZVJhdGlvIDwgMC41MiAmJiBhYnNXaW5kaW5nID4gTWF0aC5QSSAqIDEuMTUpIHtcbiAgICBpZiAoc2hhcnBDb3JuZXJzID49IDIgJiYgcmFkaWFsQ1YgPiAwLjE5KSB7XG4gICAgICByZXR1cm4geyBraW5kOiAnZ2VzdHVyZScsIHVuaXQ6ICdhbnRpYm9keScsIGxhYmVsOiAnXHUyNUIzIEFOVElCT0RZJywgY2VudGVyWCwgY2VudGVyWSB9O1xuICAgIH1cbiAgICByZXR1cm4geyBraW5kOiAnZ2VzdHVyZScsIHVuaXQ6ICdtYWNyb3BoYWdlJywgbGFiZWw6ICdcdTI1Q0IgTUFDUk9QSEFHRScsIGNlbnRlclgsIGNlbnRlclkgfTtcbiAgfVxuXG4gIC8vIDIpIEhvcml6b250YWwgV2F2ZSAvIFMtY3VydmUgLT4gUmVndWxhdG9yeSBULUNlbGxcbiAgLy8gV2lkZSBob3Jpem9udGFsIHRyYXZlbCB3aXRoIGdlbnRsZSB2ZXJ0aWNhbCBvc2NpbGxhdGlvbiAob3Igc21vb3RoIFMpXG4gIGlmICh3aWR0aCA+IGhlaWdodCAqIDEuMzUgJiYgeVJldmVyc2FscyA+PSAxICYmIHhSZXZlcnNhbHMgPD0gMSAmJiBzaGFycENvcm5lcnMgPD0gMikge1xuICAgIHJldHVybiB7IGtpbmQ6ICdnZXN0dXJlJywgdW5pdDogJ3RyZWcnLCBsYWJlbDogJ1x1MjIzRiBSRUcgVC1DRUxMJywgY2VudGVyWCwgY2VudGVyWSB9O1xuICB9XG5cbiAgLy8gMykgWmlnemFnIC8gTGlnaHRuaW5nIC0+IE5ldXRyb3BoaWxcbiAgLy8gTXVsdGlwbGUgZGlyZWN0aW9uIHJldmVyc2FscyBvciBzaGFycCBjb3JuZXJzXG4gIGlmICgoeFJldmVyc2FscyA+PSAyIHx8ICh4UmV2ZXJzYWxzID49IDEgJiYgeVJldmVyc2FscyA+PSAyKSkgfHwgc2hhcnBDb3JuZXJzID49IDMpIHtcbiAgICByZXR1cm4geyBraW5kOiAnZ2VzdHVyZScsIHVuaXQ6ICduZXV0cm9waGlsJywgbGFiZWw6ICdcdTI2QTEgTkVVVFJPUEhJTCcsIGNlbnRlclgsIGNlbnRlclkgfTtcbiAgfVxuXG4gIC8vIDQpIE9wZW4gViAvIENoZXZyb24gLyBDYXJldCAtPiBBbnRpYm9keSAvIEItQ2VsbFxuICBpZiAoKHlSZXZlcnNhbHMgPT09IDEgJiYgaGVpZ2h0ID4gd2lkdGggKiAwLjQ1KSB8fCBzaGFycENvcm5lcnMgPT09IDEgfHwgc2hhcnBDb3JuZXJzID09PSAyKSB7XG4gICAgcmV0dXJuIHsga2luZDogJ2dlc3R1cmUnLCB1bml0OiAnYW50aWJvZHknLCBsYWJlbDogJ1x1MjVCMyBBTlRJQk9EWScsIGNlbnRlclgsIGNlbnRlclkgfTtcbiAgfVxuXG4gIC8vIDUpIFNtb290aCBob3Jpem9udGFsIGxpbmUvd2F2ZSBmYWxsYmFjayAtPiBUcmVnXG4gIGlmICh3aWR0aCA+IGhlaWdodCAqIDEuMikge1xuICAgIHJldHVybiB7IGtpbmQ6ICdnZXN0dXJlJywgdW5pdDogJ3RyZWcnLCBsYWJlbDogJ1x1MjIzRiBSRUcgVC1DRUxMJywgY2VudGVyWCwgY2VudGVyWSB9O1xuICB9XG5cbiAgLy8gNikgQ3VydmluZyBhcmMgZmFsbGJhY2sgLT4gTWFjcm9waGFnZVxuICBpZiAoYWJzV2luZGluZyA+IE1hdGguUEkgKiAwLjg1KSB7XG4gICAgcmV0dXJuIHsga2luZDogJ2dlc3R1cmUnLCB1bml0OiAnbWFjcm9waGFnZScsIGxhYmVsOiAnXHUyNUNCIE1BQ1JPUEhBR0UnLCBjZW50ZXJYLCBjZW50ZXJZIH07XG4gIH1cblxuICByZXR1cm4geyBraW5kOiAnZ2VzdHVyZScsIHVuaXQ6ICduZXV0cm9waGlsJywgbGFiZWw6ICdcdTI2QTEgTkVVVFJPUEhJTCcsIGNlbnRlclgsIGNlbnRlclkgfTtcbn1cblxuZnVuY3Rpb24gcmVzYW1wbGVQb2ludHMocG9pbnRzOiBHZXN0dXJlUG9pbnRbXSwgbjogbnVtYmVyKTogR2VzdHVyZVBvaW50W10ge1xuICBpZiAocG9pbnRzLmxlbmd0aCA8PSAyKSByZXR1cm4gcG9pbnRzO1xuICBsZXQgdG90YWwgPSAwO1xuICBmb3IgKGxldCBpID0gMTsgaSA8IHBvaW50cy5sZW5ndGg7IGkrKykge1xuICAgIHRvdGFsICs9IE1hdGguaHlwb3QocG9pbnRzW2ldLnggLSBwb2ludHNbaSAtIDFdLngsIHBvaW50c1tpXS55IC0gcG9pbnRzW2kgLSAxXS55KTtcbiAgfVxuICBpZiAodG90YWwgPCAxZS0zKSByZXR1cm4gW3BvaW50c1swXV07XG5cbiAgY29uc3Qgc3RlcCA9IHRvdGFsIC8gKG4gLSAxKTtcbiAgY29uc3Qgb3V0OiBHZXN0dXJlUG9pbnRbXSA9IFtwb2ludHNbMF1dO1xuICBsZXQgYWNjdW0gPSAwO1xuICBsZXQgcHJldiA9IHBvaW50c1swXTtcblxuICBmb3IgKGxldCBpID0gMTsgaSA8IHBvaW50cy5sZW5ndGg7IGkrKykge1xuICAgIGNvbnN0IGN1cnIgPSBwb2ludHNbaV07XG4gICAgbGV0IHNlZyA9IE1hdGguaHlwb3QoY3Vyci54IC0gcHJldi54LCBjdXJyLnkgLSBwcmV2LnkpO1xuICAgIHdoaWxlIChhY2N1bSArIHNlZyA+PSBzdGVwICYmIG91dC5sZW5ndGggPCBuKSB7XG4gICAgICBjb25zdCByZW1haW4gPSBzdGVwIC0gYWNjdW07XG4gICAgICBjb25zdCB0ID0gc2VnID4gMWUtNSA/IHJlbWFpbiAvIHNlZyA6IDA7XG4gICAgICBjb25zdCBueCA9IHByZXYueCArIChjdXJyLnggLSBwcmV2LngpICogdDtcbiAgICAgIGNvbnN0IG55ID0gcHJldi55ICsgKGN1cnIueSAtIHByZXYueSkgKiB0O1xuICAgICAgY29uc3QgbnQgPSBwcmV2LnQgKyAoY3Vyci50IC0gcHJldi50KSAqIHQ7XG4gICAgICBjb25zdCBucDogR2VzdHVyZVBvaW50ID0geyB4OiBueCwgeTogbnksIHQ6IG50IH07XG4gICAgICBvdXQucHVzaChucCk7XG4gICAgICBwcmV2ID0gbnA7XG4gICAgICBzZWcgPSBNYXRoLmh5cG90KGN1cnIueCAtIHByZXYueCwgY3Vyci55IC0gcHJldi55KTtcbiAgICAgIGFjY3VtID0gMDtcbiAgICB9XG4gICAgYWNjdW0gKz0gc2VnO1xuICAgIHByZXYgPSBjdXJyO1xuICB9XG5cbiAgd2hpbGUgKG91dC5sZW5ndGggPCBuKSB7XG4gICAgb3V0LnB1c2gocG9pbnRzW3BvaW50cy5sZW5ndGggLSAxXSk7XG4gIH1cbiAgcmV0dXJuIG91dDtcbn1cbiIsICJpbXBvcnQgeyBBUk1PUl9DT0xPUlMsIEFSTU9SX1NIQVBFUywgQ09MT1JTLCBQQU5FTF9NRVRBIH0gZnJvbSAnLi9jb25maWcnO1xuaW1wb3J0IHsgSW1tdW5lU2ltdWxhdGlvbiB9IGZyb20gJy4vc2ltdWxhdGlvbic7XG5pbXBvcnQgeyBBcm1vclNoYXBlLCBHZXN0dXJlUG9pbnQsIEltbXVuZVVuaXQsIFBhbmVsSWQsIFBhbmVsUmVjdCwgUGF0aG9nZW4gfSBmcm9tICcuL3R5cGVzJztcblxuZXhwb3J0IGNsYXNzIEJpb0Rhc2hib2FyZFJlbmRlcmVyIHtcbiAgcHVibGljIHBhbmVsUmVjdHM6IFBhbmVsUmVjdFtdID0gW107XG4gIHByaXZhdGUgd2lkdGggPSAxMjgwO1xuICBwcml2YXRlIGhlaWdodCA9IDcyMDtcblxuICBwdWJsaWMgY29tcHV0ZUxheW91dCh3aWR0aDogbnVtYmVyLCBoZWlnaHQ6IG51bWJlcik6IFBhbmVsUmVjdFtdIHtcbiAgICB0aGlzLndpZHRoID0gTWF0aC5tYXgoMzIwLCB3aWR0aCk7XG4gICAgdGhpcy5oZWlnaHQgPSBNYXRoLm1heCgyNDAsIGhlaWdodCk7XG4gICAgY29uc3QgcGFkID0gTWF0aC5tYXgoOCwgTWF0aC5taW4oMTQsIE1hdGguZmxvb3IoTWF0aC5taW4od2lkdGgsIGhlaWdodCkgKiAwLjAxOCkpKTtcbiAgICBjb25zdCBnYXAgPSBwYWQ7XG4gICAgY29uc3QgcHcgPSAodGhpcy53aWR0aCAtIHBhZCAqIDIgLSBnYXApICogMC41O1xuICAgIGNvbnN0IHBoID0gKHRoaXMuaGVpZ2h0IC0gcGFkICogMiAtIGdhcCkgKiAwLjU7XG5cbiAgICB0aGlzLnBhbmVsUmVjdHMgPSBbXG4gICAgICB7IGlkOiAnc2tpbicsIC4uLlBBTkVMX01FVEEuc2tpbiwgeDogcGFkLCB5OiBwYWQsIHc6IHB3LCBoOiBwaCB9LFxuICAgICAgeyBpZDogJ2Zyb250bGluZScsIC4uLlBBTkVMX01FVEEuZnJvbnRsaW5lLCB4OiBwYWQgKyBwdyArIGdhcCwgeTogcGFkLCB3OiBwdywgaDogcGggfSxcbiAgICAgIHsgaWQ6ICdseW1waCcsIC4uLlBBTkVMX01FVEEubHltcGgsIHg6IHBhZCwgeTogcGFkICsgcGggKyBnYXAsIHc6IHB3LCBoOiBwaCB9LFxuICAgICAgeyBpZDogJ3RyZWcnLCAuLi5QQU5FTF9NRVRBLnRyZWcsIHg6IHBhZCArIHB3ICsgZ2FwLCB5OiBwYWQgKyBwaCArIGdhcCwgdzogcHcsIGg6IHBoIH0sXG4gICAgXTtcbiAgICByZXR1cm4gdGhpcy5wYW5lbFJlY3RzO1xuICB9XG5cbiAgcHVibGljIGhpdFRlc3RQYW5lbCh4OiBudW1iZXIsIHk6IG51bWJlcik6IHsgcGFuZWw6IFBhbmVsUmVjdDsgbng6IG51bWJlcjsgbnk6IG51bWJlciB9IHwgbnVsbCB7XG4gICAgZm9yIChjb25zdCByIG9mIHRoaXMucGFuZWxSZWN0cykge1xuICAgICAgaWYgKHggPj0gci54ICYmIHggPD0gci54ICsgci53ICYmIHkgPj0gci55ICYmIHkgPD0gci55ICsgci5oKSB7XG4gICAgICAgIHJldHVybiB7XG4gICAgICAgICAgcGFuZWw6IHIsXG4gICAgICAgICAgbng6ICh4IC0gci54KSAvIHIudyxcbiAgICAgICAgICBueTogKHkgLSByLnkpIC8gci5oLFxuICAgICAgICB9O1xuICAgICAgfVxuICAgIH1cbiAgICByZXR1cm4gbnVsbDtcbiAgfVxuXG4gIHB1YmxpYyByZW5kZXIoXG4gICAgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsXG4gICAgc2ltOiBJbW11bmVTaW11bGF0aW9uLFxuICAgIHN0cm9rZVBvaW50czogR2VzdHVyZVBvaW50W10sXG4gICAgc3Ryb2tlQ29sb3I6IHN0cmluZyxcbiAgKTogdm9pZCB7XG4gICAgLy8gRGVlcCBtaWRuaWdodC10ZWFsIG9yZ2FuaWMgY2FudmFzIGJhY2tkcm9wXG4gICAgY3R4LmZpbGxTdHlsZSA9IENPTE9SUy5iZ0RlZXA7XG4gICAgY3R4LmZpbGxSZWN0KDAsIDAsIHRoaXMud2lkdGgsIHRoaXMuaGVpZ2h0KTtcblxuICAgIC8vIFN1YnRsZSBpbnRlci1wYW5lbCB2YXNjdWxhciBmbG93IGNvbm5lY3RvcnNcbiAgICB0aGlzLmRyYXdJbnRlclBhbmVsQ29uZHVpdHMoY3R4LCBzaW0pO1xuXG4gICAgLy8gRHJhdyBhbGwgNCBzeW5jaHJvbml6ZWQgcGFuZWxzXG4gICAgZm9yIChjb25zdCByZWN0IG9mIHRoaXMucGFuZWxSZWN0cykge1xuICAgICAgdGhpcy5kcmF3UGFuZWwoY3R4LCByZWN0LCBzaW0pO1xuICAgIH1cblxuICAgIC8vIERyYXcgbGl2ZSBnbG93aW5nIGJpb2x1bWluZXNjZW50IGdlc3R1cmUgdHJhaWwgb24gdG9wXG4gICAgaWYgKHN0cm9rZVBvaW50cy5sZW5ndGggPiAxKSB7XG4gICAgICB0aGlzLmRyYXdHZXN0dXJlVHJhaWwoY3R4LCBzdHJva2VQb2ludHMsIHN0cm9rZUNvbG9yKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGRyYXdJbnRlclBhbmVsQ29uZHVpdHMoY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsIHNpbTogSW1tdW5lU2ltdWxhdGlvbik6IHZvaWQge1xuICAgIGlmICh0aGlzLnBhbmVsUmVjdHMubGVuZ3RoIDwgNCkgcmV0dXJuO1xuICAgIGNvbnN0IFtza2luLCBmcm9udGxpbmUsIGx5bXBoLCB0cmVnXSA9IHRoaXMucGFuZWxSZWN0cztcbiAgICBjb25zdCBwdWxzZSA9IDAuNDUgKyAwLjM1ICogTWF0aC5zaW4oc2ltLnRpbWUgKiAzLjUpO1xuXG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHgubGluZVdpZHRoID0gMztcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSBgcmdiYSgzNCwgMjI3LCAyNDYsICR7MC4yMiArIHB1bHNlICogMC4yNX0pYDtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgLy8gU2tpbiAtPiBGcm9udGxpbmUgYnJpZGdlXG4gICAgY3R4Lm1vdmVUbyhza2luLnggKyBza2luLncsIHNraW4ueSArIHNraW4uaCAqIDAuNSk7XG4gICAgY3R4LmxpbmVUbyhmcm9udGxpbmUueCwgZnJvbnRsaW5lLnkgKyBmcm9udGxpbmUuaCAqIDAuNSk7XG4gICAgLy8gTHltcGggLT4gRnJvbnRsaW5lIHZlcnRpY2FsL2RpYWdvbmFsIGNvbmR1aXRcbiAgICBjdHgubW92ZVRvKGx5bXBoLnggKyBseW1waC53ICogMC43MiwgbHltcGgueSk7XG4gICAgY3R4LmxpbmVUbyhmcm9udGxpbmUueCArIGZyb250bGluZS53ICogMC4yOCwgZnJvbnRsaW5lLnkgKyBmcm9udGxpbmUuaCk7XG4gICAgLy8gVHJlZyAtPiBGcm9udGxpbmUgY29uZHVpdFxuICAgIGN0eC5tb3ZlVG8odHJlZy54ICsgdHJlZy53ICogMC41LCB0cmVnLnkpO1xuICAgIGN0eC5saW5lVG8oZnJvbnRsaW5lLnggKyBmcm9udGxpbmUudyAqIDAuNSwgZnJvbnRsaW5lLnkgKyBmcm9udGxpbmUuaCk7XG4gICAgY3R4LnN0cm9rZSgpO1xuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdQYW5lbChjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCwgcmVjdDogUGFuZWxSZWN0LCBzaW06IEltbXVuZVNpbXVsYXRpb24pOiB2b2lkIHtcbiAgICBjb25zdCBzdGF0dXMgPSBzaW0ucGFuZWxzW3JlY3QuaWRdO1xuICAgIGNvbnN0IHIgPSAxNDtcblxuICAgIGN0eC5zYXZlKCk7XG4gICAgdGhpcy5yb3VuZFJlY3RQYXRoKGN0eCwgcmVjdC54LCByZWN0LnksIHJlY3QudywgcmVjdC5oLCByKTtcbiAgICBjdHguY2xpcCgpO1xuXG4gICAgLy8gS3Vyemdlc2FndCByYWRpYWwgY2VsbHVsYXIgZ3JhZGllbnQgcGVyIHBhbmVsXG4gICAgY29uc3QgYmdHcmFkID0gY3R4LmNyZWF0ZVJhZGlhbEdyYWRpZW50KFxuICAgICAgcmVjdC54ICsgcmVjdC53ICogMC41LFxuICAgICAgcmVjdC55ICsgcmVjdC5oICogMC41NSxcbiAgICAgIDEyLFxuICAgICAgcmVjdC54ICsgcmVjdC53ICogMC41LFxuICAgICAgcmVjdC55ICsgcmVjdC5oICogMC41NSxcbiAgICAgIE1hdGgubWF4KHJlY3QudywgcmVjdC5oKSAqIDAuODUsXG4gICAgKTtcbiAgICBpZiAocmVjdC5pZCA9PT0gJ3NraW4nKSB7XG4gICAgICBiZ0dyYWQuYWRkQ29sb3JTdG9wKDAsICcjMGYyYjQ3Jyk7XG4gICAgICBiZ0dyYWQuYWRkQ29sb3JTdG9wKDEsICcjMDcxNjI4Jyk7XG4gICAgfSBlbHNlIGlmIChyZWN0LmlkID09PSAnZnJvbnRsaW5lJykge1xuICAgICAgYmdHcmFkLmFkZENvbG9yU3RvcCgwLCAnIzE2MjU0NCcpO1xuICAgICAgYmdHcmFkLmFkZENvbG9yU3RvcCgxLCAnIzA5MTMyNicpO1xuICAgIH0gZWxzZSBpZiAocmVjdC5pZCA9PT0gJ2x5bXBoJykge1xuICAgICAgYmdHcmFkLmFkZENvbG9yU3RvcCgwLCAnIzFlMWM0NycpO1xuICAgICAgYmdHcmFkLmFkZENvbG9yU3RvcCgxLCAnIzBhMTIyOCcpO1xuICAgIH0gZWxzZSB7XG4gICAgICBiZ0dyYWQuYWRkQ29sb3JTdG9wKDAsICcjMGQyZTNkJyk7XG4gICAgICBiZ0dyYWQuYWRkQ29sb3JTdG9wKDEsICcjMDYxNTIyJyk7XG4gICAgfVxuICAgIGN0eC5maWxsU3R5bGUgPSBiZ0dyYWQ7XG4gICAgY3R4LmZpbGxSZWN0KHJlY3QueCwgcmVjdC55LCByZWN0LncsIHJlY3QuaCk7XG5cbiAgICAvLyBTdWJ0bGUgZ2VvbWV0cmljIGNlbGx1bGFyIGhleC1kb3QgbWF0cml4XG4gICAgdGhpcy5kcmF3Q2VsbHVsYXJCYWNrZHJvcChjdHgsIHJlY3QsIHNpbS50aW1lKTtcblxuICAgIC8vIEJpb2x1bWluZXNjZW50IGFybW9yLXBpZXJjZSBwdWxzZSB3YXNoIGFjcm9zcyB0aGUgZW50aXJlIHBhbmVsIVxuICAgIGlmIChzdGF0dXMuYmlvbHVtUHVsc2UgPiAwLjAxKSB7XG4gICAgICBjdHguc2F2ZSgpO1xuICAgICAgY3R4Lmdsb2JhbEFscGhhID0gc3RhdHVzLmJpb2x1bVB1bHNlICogMC4zODtcbiAgICAgIGNvbnN0IHB1bHNlR3JhZCA9IGN0eC5jcmVhdGVSYWRpYWxHcmFkaWVudChcbiAgICAgICAgcmVjdC54ICsgcmVjdC53ICogMC41LFxuICAgICAgICByZWN0LnkgKyByZWN0LmggKiAwLjUsXG4gICAgICAgIDgsXG4gICAgICAgIHJlY3QueCArIHJlY3QudyAqIDAuNSxcbiAgICAgICAgcmVjdC55ICsgcmVjdC5oICogMC41LFxuICAgICAgICBNYXRoLm1heChyZWN0LncsIHJlY3QuaCkgKiAwLjcyLFxuICAgICAgKTtcbiAgICAgIHB1bHNlR3JhZC5hZGRDb2xvclN0b3AoMCwgc3RhdHVzLmJpb2x1bUNvbG9yKTtcbiAgICAgIHB1bHNlR3JhZC5hZGRDb2xvclN0b3AoMSwgJ3RyYW5zcGFyZW50Jyk7XG4gICAgICBjdHguZmlsbFN0eWxlID0gcHVsc2VHcmFkO1xuICAgICAgY3R4LmZpbGxSZWN0KHJlY3QueCwgcmVjdC55LCByZWN0LncsIHJlY3QuaCk7XG4gICAgICBjdHgucmVzdG9yZSgpO1xuICAgIH1cblxuICAgIC8vIFBhbmVsLXNwZWNpZmljIHNwZWNpYWxpemVkIGJpb2xvZ2ljYWwgZ3JhcGhpY3NcbiAgICBpZiAocmVjdC5pZCA9PT0gJ3NraW4nKSB7XG4gICAgICB0aGlzLmRyYXdTa2luUGFuZWwoY3R4LCByZWN0LCBzaW0pO1xuICAgIH0gZWxzZSBpZiAocmVjdC5pZCA9PT0gJ2Zyb250bGluZScpIHtcbiAgICAgIHRoaXMuZHJhd0Zyb250bGluZVBhbmVsKGN0eCwgcmVjdCwgc2ltKTtcbiAgICB9IGVsc2UgaWYgKHJlY3QuaWQgPT09ICdseW1waCcpIHtcbiAgICAgIHRoaXMuZHJhd0x5bXBoUGFuZWwoY3R4LCByZWN0LCBzaW0pO1xuICAgIH0gZWxzZSBpZiAocmVjdC5pZCA9PT0gJ3RyZWcnKSB7XG4gICAgICB0aGlzLmRyYXdUcmVnUGFuZWwoY3R4LCByZWN0LCBzaW0pO1xuICAgIH1cblxuICAgIC8vIFJlbmRlciBlbnRpdGllcyBiZWxvbmdpbmcgdG8gdGhpcyBwYW5lbFxuICAgIGZvciAoY29uc3QgcCBvZiBzaW0ucGF0aG9nZW5zKSB7XG4gICAgICBpZiAocC5wYW5lbCA9PT0gcmVjdC5pZCkgdGhpcy5kcmF3UGF0aG9nZW4oY3R4LCByZWN0LCBwLCBzaW0udGltZSk7XG4gICAgfVxuICAgIGZvciAoY29uc3QgdSBvZiBzaW0udW5pdHMpIHtcbiAgICAgIGlmICh1LnBhbmVsID09PSByZWN0LmlkKSB0aGlzLmRyYXdVbml0KGN0eCwgcmVjdCwgdSwgc2ltLnRpbWUpO1xuICAgIH1cblxuICAgIC8vIFJlbmRlciBwYXJ0aWNsZXMgJiBmbG9hdGluZyBjb21iYXQgY2FsbG91dHNcbiAgICB0aGlzLmRyYXdQYXJ0aWNsZXMoY3R4LCByZWN0LCBzaW0pO1xuICAgIHRoaXMuZHJhd0Zsb2F0aW5nVGV4dHMoY3R4LCByZWN0LCBzaW0pO1xuXG4gICAgLy8gUGFuZWwgSGVhZGVyIFN0cmlwXG4gICAgdGhpcy5kcmF3UGFuZWxIZWFkZXIoY3R4LCByZWN0LCBzaW0pO1xuXG4gICAgLy8gTG9jYWxpemVkIE5lY3Jvc2lzIE92ZXJsYXkgKGNyYWNrZWQgZGFya2VuZWQgbG9ja2Rvd24gKyBzdGFiaWxpemF0aW9uIGJhcilcbiAgICBpZiAoc3RhdHVzLm5lY3Jvc2lzKSB7XG4gICAgICB0aGlzLmRyYXdOZWNyb3Npc092ZXJsYXkoY3R4LCByZWN0LCBzdGF0dXMuc3RhYmlsaXplUHJvZ3Jlc3MsIHNpbS50aW1lKTtcbiAgICB9XG5cbiAgICBjdHgucmVzdG9yZSgpO1xuXG4gICAgLy8gT3V0ZXIgY3Jpc3AgZ2xvd2luZyBib3JkZXJcbiAgICBjdHguc2F2ZSgpO1xuICAgIHRoaXMucm91bmRSZWN0UGF0aChjdHgsIHJlY3QueCwgcmVjdC55LCByZWN0LncsIHJlY3QuaCwgcik7XG4gICAgaWYgKHN0YXR1cy5uZWNyb3Npcykge1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gQ09MT1JTLm5lY3Jvc2lzO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDIuNjtcbiAgICAgIGN0eC5zaGFkb3dDb2xvciA9IENPTE9SUy5uZWNyb3NpcztcbiAgICAgIGN0eC5zaGFkb3dCbHVyID0gMTQ7XG4gICAgfSBlbHNlIGlmIChzdGF0dXMuYmlvbHVtUHVsc2UgPiAwLjA1KSB7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSBzdGF0dXMuYmlvbHVtQ29sb3I7XG4gICAgICBjdHgubGluZVdpZHRoID0gMi42O1xuICAgICAgY3R4LnNoYWRvd0NvbG9yID0gc3RhdHVzLmJpb2x1bUNvbG9yO1xuICAgICAgY3R4LnNoYWRvd0JsdXIgPSAxOCAqIHN0YXR1cy5iaW9sdW1QdWxzZTtcbiAgICB9IGVsc2Uge1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoNzIsIDIxOSwgMjUxLCAwLjI4KSc7XG4gICAgICBjdHgubGluZVdpZHRoID0gMS40O1xuICAgIH1cbiAgICBjdHguc3Ryb2tlKCk7XG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd0NlbGx1bGFyQmFja2Ryb3AoY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsIHJlY3Q6IFBhbmVsUmVjdCwgdGltZTogbnVtYmVyKTogdm9pZCB7XG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSBDT0xPUlMuZ3JpZExpbmU7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDE7XG4gICAgY29uc3Qgc3RlcCA9IE1hdGgubWF4KDMyLCBNYXRoLm1pbig0OCwgcmVjdC53ICogMC4wODUpKTtcbiAgICBmb3IgKGxldCB4ID0gcmVjdC54ICsgc3RlcDsgeCA8IHJlY3QueCArIHJlY3QudzsgeCArPSBzdGVwKSB7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHgubW92ZVRvKHgsIHJlY3QueSArIDMwKTtcbiAgICAgIGN0eC5saW5lVG8oeCwgcmVjdC55ICsgcmVjdC5oKTtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICB9XG4gICAgZm9yIChsZXQgeSA9IHJlY3QueSArIDM4OyB5IDwgcmVjdC55ICsgcmVjdC5oOyB5ICs9IHN0ZXApIHtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5tb3ZlVG8ocmVjdC54LCB5KTtcbiAgICAgIGN0eC5saW5lVG8ocmVjdC54ICsgcmVjdC53LCB5KTtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICB9XG5cbiAgICAvLyBTdWJ0bGUgZmxvYXRpbmcgYW1iaWVudCBiYWNrZ3JvdW5kIHZlc2ljbGVzXG4gICAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDExMCwgMjI0LCAyNTUsIDAuMDUpJztcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDY7IGkrKykge1xuICAgICAgY29uc3QgYnggPSByZWN0LnggKyAoKChpICogMTk3ICsgdGltZSAqIDgpICUgcmVjdC53KSArIHJlY3QudykgJSByZWN0Lnc7XG4gICAgICBjb25zdCBieSA9IHJlY3QueSArIDQ0ICsgKCgoaSAqIDExMyArIE1hdGguc2luKHRpbWUgKyBpKSAqIDE0KSAlIChyZWN0LmggLSA1NikpICsgKHJlY3QuaCAtIDU2KSkgJSAocmVjdC5oIC0gNTYpO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYyhieCwgYnksIDcgKyAoaSAlIDMpICogNCwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICB9XG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd1NraW5QYW5lbChjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCwgcmVjdDogUGFuZWxSZWN0LCBzaW06IEltbXVuZVNpbXVsYXRpb24pOiB2b2lkIHtcbiAgICBjb25zdCB3YWxsWSA9IHJlY3QueSArIHJlY3QuaCAqIDAuMjk7XG4gICAgY29uc3QgY2VsbENvdW50ID0gMTI7XG4gICAgY29uc3QgY2VsbFcgPSAocmVjdC53IC0gMjApIC8gY2VsbENvdW50O1xuICAgIGNvbnN0IGNlbGxIID0gTWF0aC5tYXgoMTYsIHJlY3QuaCAqIDAuMDg1KTtcblxuICAgIC8vIERyYXcgS3Vyemdlc2FndCByb3VuZGVkIGdlb21ldHJpYyBlcGl0aGVsaWFsIGJhcnJpZXIgYnJpY2tzXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBjZWxsQ291bnQ7IGkrKykge1xuICAgICAgY29uc3QgY3ggPSByZWN0LnggKyAxMCArIGkgKiBjZWxsVyArIGNlbGxXICogMC41O1xuICAgICAgY29uc3QgbnggPSAoY3ggLSByZWN0LngpIC8gcmVjdC53O1xuICAgICAgY29uc3QgYnJlYWNoZWQgPSBzaW0uYnJlYWNoZXMuc29tZSgoYikgPT4gTWF0aC5hYnMoYi5ueCAtIG54KSA8IDAuMDY1KTtcbiAgICAgIGlmIChicmVhY2hlZCkgY29udGludWU7XG5cbiAgICAgIGN0eC5zYXZlKCk7XG4gICAgICB0aGlzLnJvdW5kUmVjdFBhdGgoY3R4LCBjeCAtIGNlbGxXICogMC40NSwgd2FsbFkgLSBjZWxsSCAqIDAuNSwgY2VsbFcgKiAwLjksIGNlbGxILCA2KTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSAnIzE4NGI2Yic7XG4gICAgICBjdHguZmlsbCgpO1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gJyMzYWQ0ZWInO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDEuNDtcbiAgICAgIGN0eC5zdHJva2UoKTtcblxuICAgICAgLy8gTnVjbGV1cyBkb3QgaW5zaWRlIGVhY2ggZXBpdGhlbGlhbCBjZWxsXG4gICAgICBjdHguZmlsbFN0eWxlID0gJ3JnYmEoNTgsIDIxMiwgMjM1LCAwLjQ1KSc7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKGN4LCB3YWxsWSwgTWF0aC5taW4oNCwgY2VsbEggKiAwLjIpLCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguZmlsbCgpO1xuICAgICAgY3R4LnJlc3RvcmUoKTtcbiAgICB9XG5cbiAgICAvLyBEcmF3IG9wZW4gYnJlYWNoZXMgd2l0aCBwdWxzaW5nIGNvcmFsIGhhemFyZCByaW5nc1xuICAgIGZvciAoY29uc3QgYiBvZiBzaW0uYnJlYWNoZXMpIHtcbiAgICAgIGNvbnN0IGJ4ID0gcmVjdC54ICsgYi5ueCAqIHJlY3QudztcbiAgICAgIGNvbnN0IGJ5ID0gcmVjdC55ICsgYi5ueSAqIHJlY3QuaDtcbiAgICAgIGNvbnN0IHB1bHNlID0gMSArIDAuMTYgKiBNYXRoLnNpbihiLnB1bHNlUGhhc2UpO1xuICAgICAgY29uc3QgcmFkID0gTWF0aC5taW4ocmVjdC53LCByZWN0LmgpICogMC4wNzUgKiBwdWxzZTtcblxuICAgICAgY3R4LnNhdmUoKTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSAncmdiYSgyNTUsIDk0LCAxMjAsIDAuMjgpJztcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMoYngsIGJ5LCByYWQgKiAxLjQ1LCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguZmlsbCgpO1xuXG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSBDT0xPUlMuY29yYWw7XG4gICAgICBjdHgubGluZVdpZHRoID0gMi40O1xuICAgICAgY3R4LnNldExpbmVEYXNoKFs1LCA0XSk7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKGJ4LCBieSwgcmFkLCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICBjdHguc2V0TGluZURhc2goW10pO1xuXG4gICAgICBjdHguZmlsbFN0eWxlID0gQ09MT1JTLndoaXRlO1xuICAgICAgY3R4LmZvbnQgPSAnNzAwIDEwcHggXCJDaGFrcmEgUGV0Y2hcIiwgc2Fucy1zZXJpZic7XG4gICAgICBjdHgudGV4dEFsaWduID0gJ2NlbnRlcic7XG4gICAgICBjdHguZmlsbFRleHQoJ1NFQUwnLCBieCwgYnkgKyAzLjUpO1xuICAgICAgY3R4LnJlc3RvcmUoKTtcbiAgICB9XG5cbiAgICAvLyBEcmF3IENvbXBsZW1lbnQgUHJvdGVpbiBDYXNjYWRlIFJpbmdzIChleHBhbmRpbmcgY3lhbiBoZXggcmluZ3MpXG4gICAgZm9yIChjb25zdCByaW5nIG9mIHNpbS5jb21wbGVtZW50UmluZ3MpIHtcbiAgICAgIGNvbnN0IHJ4ID0gcmVjdC54ICsgcmluZy5ueCAqIHJlY3QudztcbiAgICAgIGNvbnN0IHJ5ID0gcmVjdC55ICsgcmluZy5ueSAqIHJlY3QuaDtcbiAgICAgIGNvbnN0IHJhZCA9IHJpbmcucmFkaXVzICogTWF0aC5taW4ocmVjdC53LCByZWN0LmgpO1xuXG4gICAgICBjdHguc2F2ZSgpO1xuICAgICAgY3R4Lmdsb2JhbEFscGhhID0gcmluZy5hbHBoYTtcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9IENPTE9SUy5jeWFuO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDIuNjtcbiAgICAgIGN0eC5zaGFkb3dDb2xvciA9IENPTE9SUy5jeWFuO1xuICAgICAgY3R4LnNoYWRvd0JsdXIgPSAxMDtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMocngsIHJ5LCByYWQsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgIGN0eC5yZXN0b3JlKCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBkcmF3RnJvbnRsaW5lUGFuZWwoY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsIHJlY3Q6IFBhbmVsUmVjdCwgc2ltOiBJbW11bmVTaW11bGF0aW9uKTogdm9pZCB7XG4gICAgLy8gT3JnYW5pYyB2YXNjdWxhciBjYXBpbGxhcnkgbGFuZSBhcmNzIGluIHRoZSB0aXNzdWUgYmVkXG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSgyNTUsIDk0LCAxMjAsIDAuMTQpJztcbiAgICBjdHgubGluZVdpZHRoID0gTWF0aC5tYXgoMTAsIHJlY3QuaCAqIDAuMDYpO1xuICAgIGN0eC5saW5lQ2FwID0gJ3JvdW5kJztcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbyhyZWN0LnggKyAxMiwgcmVjdC55ICsgcmVjdC5oICogMC4zOCk7XG4gICAgY3R4LmJlemllckN1cnZlVG8oXG4gICAgICByZWN0LnggKyByZWN0LncgKiAwLjM1LFxuICAgICAgcmVjdC55ICsgcmVjdC5oICogMC4yNSxcbiAgICAgIHJlY3QueCArIHJlY3QudyAqIDAuNjUsXG4gICAgICByZWN0LnkgKyByZWN0LmggKiAwLjY4LFxuICAgICAgcmVjdC54ICsgcmVjdC53IC0gMTIsXG4gICAgICByZWN0LnkgKyByZWN0LmggKiAwLjU2LFxuICAgICk7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgLy8gU3VidGxlIHRpc3N1ZSBpbnRlZ3JpdHkgcHVsc2UgaW5kaWNhdG9yIGlmIGludGVncml0eSBpcyBsb3dcbiAgICBpZiAoc2ltLmludGVncml0eSA8IDQwKSB7XG4gICAgICBjdHguZmlsbFN0eWxlID0gYHJnYmEoMjU1LCA0NiwgODUsICR7MC4wOCArIDAuMDYgKiBNYXRoLnNpbihzaW0udGltZSAqIDYpfSlgO1xuICAgICAgY3R4LmZpbGxSZWN0KHJlY3QueCwgcmVjdC55LCByZWN0LncsIHJlY3QuaCk7XG4gICAgfVxuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdMeW1waFBhbmVsKGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELCByZWN0OiBQYW5lbFJlY3QsIHNpbTogSW1tdW5lU2ltdWxhdGlvbik6IHZvaWQge1xuICAgIGNvbnN0IGNvdW50cyA9IHNpbS5nZXRBcm1vcmVkQ291bnRzKCk7XG4gICAgY29uc3QgbWluRGltID0gTWF0aC5taW4ocmVjdC53LCByZWN0LmgpO1xuXG4gICAgLy8gQ2VudHJhbCBBbnRpZ2VuIFByZXNlbnRhdGlvbiBSaW5nXG4gICAgY29uc3QgY3ggPSByZWN0LnggKyByZWN0LncgKiAwLjU7XG4gICAgY29uc3QgY3kgPSByZWN0LnkgKyByZWN0LmggKiAwLjMzO1xuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMjQwLCA4NiwgMjE2LCAwLjMyKSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDEuNjtcbiAgICBjdHguc2V0TGluZURhc2goWzYsIDZdKTtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4LmFyYyhjeCwgY3ksIG1pbkRpbSAqIDAuMTIsIHNpbS50aW1lICogMC43LCBzaW0udGltZSAqIDAuNyArIE1hdGguUEkgKiAyKTtcbiAgICBjdHguc3Ryb2tlKCk7XG4gICAgY3R4LnNldExpbmVEYXNoKFtdKTtcblxuICAgIGNvbnN0IHRvdGFsQXJtb3JlZCA9IGNvdW50cy50cmlhbmdsZSArIGNvdW50cy5jaXJjbGUgKyBjb3VudHMuZGlhbW9uZDtcbiAgICBjdHguZmlsbFN0eWxlID0gdG90YWxBcm1vcmVkID4gMCA/IENPTE9SUy5tYWdlbnRhIDogQ09MT1JTLm11dGVkO1xuICAgIGN0eC5mb250ID0gJzcwMCAxMXB4IFwiQ2hha3JhIFBldGNoXCIsIHNhbnMtc2VyaWYnO1xuICAgIGN0eC50ZXh0QWxpZ24gPSAnY2VudGVyJztcbiAgICBjdHguZmlsbFRleHQoXG4gICAgICB0b3RhbEFybW9yZWQgPiAwID8gYCR7dG90YWxBcm1vcmVkfSBNVVRBVEVEIEFSTU9SIERFVEVDVEVEYCA6ICdBTlRJR0VOIFNDQU5ORVI6IENMRUFSJyxcbiAgICAgIGN4LFxuICAgICAgY3kgKyA0LFxuICAgICk7XG4gICAgY3R4LnJlc3RvcmUoKTtcblxuICAgIC8vIFRocmVlIGNsaWNrYWJsZSBnZW9tZXRyaWMgQW50aWJvZHkgTWF0Y2htYWtpbmcgSHViczogVHJpYW5nbGUsIENpcmNsZSwgRGlhbW9uZFxuICAgIGNvbnN0IGh1YnM6IHsgc2hhcGU6IEFybW9yU2hhcGU7IHg6IG51bWJlcjsgeTogbnVtYmVyOyBrZXk6IHN0cmluZyB9W10gPSBbXG4gICAgICB7IHNoYXBlOiAndHJpYW5nbGUnLCB4OiAwLjI0LCB5OiAwLjYsIGtleTogJ1EnIH0sXG4gICAgICB7IHNoYXBlOiAnY2lyY2xlJywgeDogMC41LCB5OiAwLjYsIGtleTogJ1cnIH0sXG4gICAgICB7IHNoYXBlOiAnZGlhbW9uZCcsIHg6IDAuNzYsIHk6IDAuNiwga2V5OiAnRScgfSxcbiAgICBdO1xuXG4gICAgZm9yIChjb25zdCBodWIgb2YgaHVicykge1xuICAgICAgY29uc3QgaHggPSByZWN0LnggKyBodWIueCAqIHJlY3QudztcbiAgICAgIGNvbnN0IGh5ID0gcmVjdC55ICsgaHViLnkgKiByZWN0Lmg7XG4gICAgICBjb25zdCByYWQgPSBNYXRoLm1heCgxOCwgTWF0aC5taW4oNDQsIG1pbkRpbSAqIDAuMTU1KSk7XG4gICAgICBjb25zdCBzZWxlY3RlZCA9IHNpbS5zZWxlY3RlZEFybW9yID09PSBodWIuc2hhcGU7XG4gICAgICBjb25zdCBhY3RpdmVUaHJlYXQgPSBjb3VudHNbaHViLnNoYXBlXSA+IDA7XG4gICAgICBjb25zdCBjb2xvciA9IEFSTU9SX0NPTE9SU1todWIuc2hhcGVdO1xuXG4gICAgICBjdHguc2F2ZSgpO1xuICAgICAgLy8gT3V0ZXIgdGhyZWF0IHB1bHNlIGlmIHBhdGhvZ2VucyBjdXJyZW50bHkgd2VhciB0aGlzIGFybW9yIVxuICAgICAgaWYgKGFjdGl2ZVRocmVhdCkge1xuICAgICAgICBjb25zdCBwciA9IHJhZCArIDYgKyBNYXRoLnNpbihzaW0udGltZSAqIDYpICogNDtcbiAgICAgICAgY3R4LnN0cm9rZVN0eWxlID0gY29sb3I7XG4gICAgICAgIGN0eC5nbG9iYWxBbHBoYSA9IDAuNTU7XG4gICAgICAgIGN0eC5saW5lV2lkdGggPSAyO1xuICAgICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICAgIGN0eC5hcmMoaHgsIGh5LCBwciwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICAgIGN0eC5nbG9iYWxBbHBoYSA9IDE7XG4gICAgICB9XG5cbiAgICAgIC8vIE5vZGUgcGxhdGVcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBzZWxlY3RlZCA/ICdyZ2JhKDMwLCA1MiwgOTIsIDAuOTUpJyA6ICdyZ2JhKDEwLCAyMiwgNDQsIDAuODgpJztcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMoaHgsIGh5LCByYWQsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5maWxsKCk7XG5cbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9IHNlbGVjdGVkID8gY29sb3IgOiAncmdiYSgxNDMsIDE4MCwgMjEyLCAwLjMyKSc7XG4gICAgICBjdHgubGluZVdpZHRoID0gc2VsZWN0ZWQgPyAzIDogMS41O1xuICAgICAgaWYgKHNlbGVjdGVkKSB7XG4gICAgICAgIGN0eC5zaGFkb3dDb2xvciA9IGNvbG9yO1xuICAgICAgICBjdHguc2hhZG93Qmx1ciA9IDE0O1xuICAgICAgfVxuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgICAgY3R4LnNoYWRvd0JsdXIgPSAwO1xuXG4gICAgICAvLyBEcmF3IGdlb21ldHJpYyBhcm1vciBnbHlwaCBpbnNpZGUgaHViXG4gICAgICB0aGlzLmRyYXdBcm1vckdseXBoKGN0eCwgaHgsIGh5IC0gMiwgcmFkICogMC40OCwgaHViLnNoYXBlLCBjb2xvcik7XG5cbiAgICAgIC8vIFRocmVhdCBjb3VudGVyIGJhZGdlICYgaG90a2V5XG4gICAgICBjdHguZmlsbFN0eWxlID0gYWN0aXZlVGhyZWF0ID8gY29sb3IgOiBDT0xPUlMubXV0ZWQ7XG4gICAgICBjdHguZm9udCA9ICc3MDAgMTFweCBcIlNwYWNlIE1vbm9cIiwgbW9ub3NwYWNlJztcbiAgICAgIGN0eC50ZXh0QWxpZ24gPSAnY2VudGVyJztcbiAgICAgIGN0eC5maWxsVGV4dChcbiAgICAgICAgYWN0aXZlVGhyZWF0ID8gYFx1MDBENyR7Y291bnRzW2h1Yi5zaGFwZV19IEZJUkVgIDogYFske2h1Yi5rZXl9XWAsXG4gICAgICAgIGh4LFxuICAgICAgICBoeSArIHJhZCArIDE0LFxuICAgICAgKTtcbiAgICAgIGN0eC5yZXN0b3JlKCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBkcmF3VHJlZ1BhbmVsKGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELCByZWN0OiBQYW5lbFJlY3QsIHNpbTogSW1tdW5lU2ltdWxhdGlvbik6IHZvaWQge1xuICAgIC8vIEZldmVyIGhhcm1vbmljIHdhdmVmb3JtIGFsb25nIGJvdHRvbSBvZiBUcmVnIGNoYW1iZXJcbiAgICBjdHguc2F2ZSgpO1xuICAgIGNvbnN0IGZldmVyUmF0aW8gPSBzaW0uZmV2ZXIgLyAxMDA7XG4gICAgY29uc3Qgd2F2ZUNvbG9yID1cbiAgICAgIGZldmVyUmF0aW8gPiAwLjcyID8gQ09MT1JTLmNvcmFsIDogZmV2ZXJSYXRpbyA+IDAuNDUgPyBDT0xPUlMuYW1iZXIgOiBDT0xPUlMubGltZTtcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSB3YXZlQ29sb3I7XG4gICAgY3R4Lmdsb2JhbEFscGhhID0gMC4zNTtcbiAgICBjdHgubGluZVdpZHRoID0gMi4yO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjb25zdCBiYXNlWSA9IHJlY3QueSArIHJlY3QuaCAqIDAuNzY7XG4gICAgY29uc3QgYW1wID0gNiArIGZldmVyUmF0aW8gKiAyMDtcbiAgICBjb25zdCBmcmVxID0gMC4wMyArIGZldmVyUmF0aW8gKiAwLjA0O1xuICAgIGZvciAobGV0IHggPSByZWN0LnggKyAxMDsgeCA8IHJlY3QueCArIHJlY3QudyAtIDEwOyB4ICs9IDYpIHtcbiAgICAgIGNvbnN0IHkgPSBiYXNlWSArIE1hdGguc2luKHggKiBmcmVxICsgc2ltLnRpbWUgKiAoMyArIGZldmVyUmF0aW8gKiA2KSkgKiBhbXA7XG4gICAgICBpZiAoeCA9PT0gcmVjdC54ICsgMTApIGN0eC5tb3ZlVG8oeCwgeSk7XG4gICAgICBlbHNlIGN0eC5saW5lVG8oeCwgeSk7XG4gICAgfVxuICAgIGN0eC5zdHJva2UoKTtcbiAgICBjdHgucmVzdG9yZSgpO1xuXG4gICAgLy8gUmVuZGVyIEluZmxhbW1hdG9yeSBDeXRva2luZSBTdG9ybSBOb2Rlc1xuICAgIGNvbnN0IG1pbkRpbSA9IE1hdGgubWluKHJlY3QudywgcmVjdC5oKTtcbiAgICBmb3IgKGNvbnN0IGMgb2Ygc2ltLmN5dG9raW5lcykge1xuICAgICAgY29uc3QgY3ggPSByZWN0LnggKyBjLm54ICogcmVjdC53O1xuICAgICAgY29uc3QgY3kgPSByZWN0LnkgKyBjLm55ICogcmVjdC5oO1xuICAgICAgY29uc3QgcmFkID0gYy5yYWRpdXMgKiBtaW5EaW07XG4gICAgICBjb25zdCBwdWxzZSA9IDEgKyAwLjE0ICogTWF0aC5zaW4oYy5waGFzZSk7XG5cbiAgICAgIGN0eC5zYXZlKCk7XG4gICAgICBjb25zdCBncmFkID0gY3R4LmNyZWF0ZVJhZGlhbEdyYWRpZW50KGN4LCBjeSwgMiwgY3gsIGN5LCByYWQgKiAxLjggKiBwdWxzZSk7XG4gICAgICBncmFkLmFkZENvbG9yU3RvcCgwLCAncmdiYSgyNTUsIDE4NCwgNDgsIDAuOTIpJyk7XG4gICAgICBncmFkLmFkZENvbG9yU3RvcCgwLjUsICdyZ2JhKDI1NSwgOTQsIDEyMCwgMC41NSknKTtcbiAgICAgIGdyYWQuYWRkQ29sb3JTdG9wKDEsICdyZ2JhKDI1NSwgOTQsIDEyMCwgMCknKTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBncmFkO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYyhjeCwgY3ksIHJhZCAqIDEuOCAqIHB1bHNlLCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguZmlsbCgpO1xuXG4gICAgICAvLyBJbm5lciBzcGlreSBzdG9ybSBjb3JlXG4gICAgICBjdHguZmlsbFN0eWxlID0gJyNmZmYwYzInO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYyhjeCwgY3ksIHJhZCAqIDAuNDIsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgICBjdHgucmVzdG9yZSgpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZHJhd1BhdGhvZ2VuKGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELCByZWN0OiBQYW5lbFJlY3QsIHA6IFBhdGhvZ2VuLCB0aW1lOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCB4ID0gcmVjdC54ICsgcC5ueCAqIHJlY3QudztcbiAgICBjb25zdCB5ID0gcmVjdC55ICsgcC5ueSAqIHJlY3QuaDtcbiAgICBjb25zdCByYWQgPSBNYXRoLm1heCg5LCBwLnJhZGl1cyAqIE1hdGgubWluKHJlY3QudywgcmVjdC5oKSk7XG5cbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC50cmFuc2xhdGUoeCwgeSk7XG5cbiAgICAvLyBDb21wbGVtZW50IEMzYiB0YWcgaGFsb1xuICAgIGlmIChwLnRhZ2dlZCkge1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gQ09MT1JTLmN5YW47XG4gICAgICBjdHgubGluZVdpZHRoID0gMjtcbiAgICAgIGN0eC5zZXRMaW5lRGFzaChbNCwgM10pO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYygwLCAwLCByYWQgKiAxLjQ4LCB0aW1lICogMiwgdGltZSAqIDIgKyBNYXRoLlBJICogMik7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICBjdHguc2V0TGluZURhc2goW10pO1xuICAgIH1cblxuICAgIGlmIChwLmtpbmQgPT09ICdiYWN0ZXJpYScpIHtcbiAgICAgIC8vIEt1cnpnZXNhZ3QgcGlsbC1yb2QgYmFjdGVyaXVtIHdpdGggYW5pbWF0ZWQgZmxhZ2VsbGFcbiAgICAgIGNvbnN0IGFuZ2xlID0gTWF0aC5hdGFuMihwLnZ5LCBwLnZ4KTtcbiAgICAgIGN0eC5yb3RhdGUoYW5nbGUpO1xuXG4gICAgICAvLyBGbGFnZWxsdW0gdGFpbFxuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMjU1LCAxMzQsIDE1MiwgMC44KSc7XG4gICAgICBjdHgubGluZVdpZHRoID0gMS44O1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4Lm1vdmVUbygtcmFkICogMC45LCAwKTtcbiAgICAgIGN0eC5xdWFkcmF0aWNDdXJ2ZVRvKFxuICAgICAgICAtcmFkICogMS41LFxuICAgICAgICBNYXRoLnNpbihwLndvYmJsZVBoYXNlICogMikgKiByYWQgKiAwLjU1LFxuICAgICAgICAtcmFkICogMi4xLFxuICAgICAgICBNYXRoLmNvcyhwLndvYmJsZVBoYXNlICogMikgKiByYWQgKiAwLjM1LFxuICAgICAgKTtcbiAgICAgIGN0eC5zdHJva2UoKTtcblxuICAgICAgLy8gQ2Fwc3VsZSBib2R5XG4gICAgICB0aGlzLnJvdW5kUmVjdFBhdGgoY3R4LCAtcmFkICogMS4wNSwgLXJhZCAqIDAuNjIsIHJhZCAqIDIuMSwgcmFkICogMS4yNCwgcmFkICogMC42Mik7XG4gICAgICBjdHguZmlsbFN0eWxlID0gcC5oaXRGbGFzaCA+IDAuMiA/ICcjZmZmZmZmJyA6ICcjZmY1MjZmJztcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSAnI2ZmOWViMCc7XG4gICAgICBjdHgubGluZVdpZHRoID0gMS42O1xuICAgICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgICAvLyBHZW9tZXRyaWMgaW5uZXIgZG90c1xuICAgICAgY3R4LmZpbGxTdHlsZSA9ICcjOTkxODM0JztcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMoLXJhZCAqIDAuMzUsIDAsIHJhZCAqIDAuMiwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LmFyYyhyYWQgKiAwLjM1LCAwLCByYWQgKiAwLjIsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgfSBlbHNlIHtcbiAgICAgIC8vIEt1cnpnZXNhZ3QgZ2VvbWV0cmljIHNwaWt5IHZpcnVzIGljb3NhaGVkcm9uXG4gICAgICBjb25zdCBzcGlrZXMgPSA4O1xuICAgICAgY3R4LnJvdGF0ZShwLndvYmJsZVBoYXNlICogMC4zKTtcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9ICcjZmY3YmU1JztcbiAgICAgIGN0eC5saW5lV2lkdGggPSAyO1xuICAgICAgZm9yIChsZXQgcyA9IDA7IHMgPCBzcGlrZXM7IHMrKykge1xuICAgICAgICBjb25zdCBhID0gKE1hdGguUEkgKiAyICogcykgLyBzcGlrZXM7XG4gICAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgICAgY3R4Lm1vdmVUbyhNYXRoLmNvcyhhKSAqIHJhZCAqIDAuNywgTWF0aC5zaW4oYSkgKiByYWQgKiAwLjcpO1xuICAgICAgICBjdHgubGluZVRvKE1hdGguY29zKGEpICogcmFkICogMS4zMiwgTWF0aC5zaW4oYSkgKiByYWQgKiAxLjMyKTtcbiAgICAgICAgY3R4LnN0cm9rZSgpO1xuICAgICAgICBjdHguZmlsbFN0eWxlID0gJyNmZjdiZTUnO1xuICAgICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICAgIGN0eC5hcmMoTWF0aC5jb3MoYSkgKiByYWQgKiAxLjM1LCBNYXRoLnNpbihhKSAqIHJhZCAqIDEuMzUsIDIuMiwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgICBjdHguZmlsbCgpO1xuICAgICAgfVxuXG4gICAgICAvLyBIZXhhZ29uIGNhcHNpZCBjb3JlXG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBmb3IgKGxldCBzID0gMDsgcyA8IDY7IHMrKykge1xuICAgICAgICBjb25zdCBhID0gKE1hdGguUEkgKiAyICogcykgLyA2O1xuICAgICAgICBjb25zdCBweCA9IE1hdGguY29zKGEpICogcmFkICogMC45MjtcbiAgICAgICAgY29uc3QgcHkgPSBNYXRoLnNpbihhKSAqIHJhZCAqIDAuOTI7XG4gICAgICAgIGlmIChzID09PSAwKSBjdHgubW92ZVRvKHB4LCBweSk7XG4gICAgICAgIGVsc2UgY3R4LmxpbmVUbyhweCwgcHkpO1xuICAgICAgfVxuICAgICAgY3R4LmNsb3NlUGF0aCgpO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9IHAuaGl0Rmxhc2ggPiAwLjIgPyAnI2ZmZmZmZicgOiAnI2E5M2RmZic7XG4gICAgICBjdHguZmlsbCgpO1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gJyNmMGE2ZmYnO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDEuNjtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICB9XG5cbiAgICBjdHgucmVzdG9yZSgpO1xuXG4gICAgLy8gTXV0YXRlZCBHZW9tZXRyaWMgQXJtb3IgU2hpZWxkIChkcmF3biB1bnJvdGF0ZWQgc28gc2hhcGUgaXMgY3J5c3RhbCBjbGVhciEpXG4gICAgaWYgKHAuYXJtb3IpIHtcbiAgICAgIGNvbnN0IGFDb2xvciA9IEFSTU9SX0NPTE9SU1twLmFybW9yXTtcbiAgICAgIGN0eC5zYXZlKCk7XG4gICAgICBjdHguc2hhZG93Q29sb3IgPSBhQ29sb3I7XG4gICAgICBjdHguc2hhZG93Qmx1ciA9IDEyO1xuICAgICAgdGhpcy5kcmF3QXJtb3JHbHlwaChjdHgsIHgsIHksIHJhZCAqIDEuNTUsIHAuYXJtb3IsIGFDb2xvcik7XG4gICAgICBjdHgucmVzdG9yZSgpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZHJhd1VuaXQoY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsIHJlY3Q6IFBhbmVsUmVjdCwgdTogSW1tdW5lVW5pdCwgdGltZTogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgeCA9IHJlY3QueCArIHUubnggKiByZWN0Lnc7XG4gICAgY29uc3QgeSA9IHJlY3QueSArIHUubnkgKiByZWN0Lmg7XG4gICAgY29uc3QgcmFkID0gTWF0aC5tYXgoMTAsIHUucmFkaXVzICogTWF0aC5taW4ocmVjdC53LCByZWN0LmgpKTtcblxuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LnRyYW5zbGF0ZSh4LCB5KTtcblxuICAgIGlmICh1LnR5cGUgPT09ICdtYWNyb3BoYWdlJykge1xuICAgICAgLy8gS3Vyemdlc2FndCBnbG93aW5nIGN5YW4gYW1vZWJhIHdpdGggdW5kdWxhdGluZyBwc2V1ZG9wb2RzXG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjb25zdCBsb2JlcyA9IDEwO1xuICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPD0gMzY7IGkrKykge1xuICAgICAgICBjb25zdCBhID0gKE1hdGguUEkgKiAyICogaSkgLyAzNjtcbiAgICAgICAgY29uc3QgciA9IHJhZCAqICgxICsgMC4xNCAqIE1hdGguc2luKGEgKiBsb2JlcyAqIDAuNSArIHUucHVsc2VQaGFzZSkpO1xuICAgICAgICBjb25zdCBweCA9IE1hdGguY29zKGEpICogcjtcbiAgICAgICAgY29uc3QgcHkgPSBNYXRoLnNpbihhKSAqIHI7XG4gICAgICAgIGlmIChpID09PSAwKSBjdHgubW92ZVRvKHB4LCBweSk7XG4gICAgICAgIGVsc2UgY3R4LmxpbmVUbyhweCwgcHkpO1xuICAgICAgfVxuICAgICAgY3R4LmNsb3NlUGF0aCgpO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDM0LCAyMjcsIDI0NiwgMC4yOCknO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9IENPTE9SUy5jeWFuO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDIuNDtcbiAgICAgIGN0eC5zaGFkb3dDb2xvciA9IENPTE9SUy5jeWFuO1xuICAgICAgY3R4LnNoYWRvd0JsdXIgPSAxMDtcbiAgICAgIGN0eC5zdHJva2UoKTtcblxuICAgICAgLy8gS2lkbmV5LXNoYXBlZCBudWNsZXVzXG4gICAgICBjdHguc2hhZG93Qmx1ciA9IDA7XG4gICAgICBjdHguZmlsbFN0eWxlID0gJyMwZTZkOGMnO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYygwLCAwLCByYWQgKiAwLjQ1LCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguZmlsbCgpO1xuICAgICAgLy8gQ3V0ZSBnZW9tZXRyaWMgZXllcyAoS3Vyemdlc2FndCBzdHlsZSEpXG4gICAgICBjdHguZmlsbFN0eWxlID0gQ09MT1JTLndoaXRlO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYygtcmFkICogMC4xOCwgLXJhZCAqIDAuMDgsIDIuMiwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LmFyYyhyYWQgKiAwLjE4LCAtcmFkICogMC4wOCwgMi4yLCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguZmlsbCgpO1xuICAgIH0gZWxzZSBpZiAodS50eXBlID09PSAnbmV1dHJvcGhpbCcpIHtcbiAgICAgIC8vIEFtYmVyIHN0YXJidXJzdCBjZWxsIHdpdGggbXVsdGktbG9iZWQgbnVjbGV1c1xuICAgICAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDI1NSwgMTg0LCA0OCwgMC4zKSc7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSBDT0xPUlMuYW1iZXI7XG4gICAgICBjdHgubGluZVdpZHRoID0gMi4zO1xuICAgICAgY3R4LnNoYWRvd0NvbG9yID0gQ09MT1JTLmFtYmVyO1xuICAgICAgY3R4LnNoYWRvd0JsdXIgPSAxMDtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMoMCwgMCwgcmFkLCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguZmlsbCgpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgICAvLyBNdWx0aS1sb2JlZCBuZXV0cm9waGlsIG51Y2xldXNcbiAgICAgIGN0eC5zaGFkb3dCbHVyID0gMDtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSAnI2ZmYjgzMCc7XG4gICAgICBmb3IgKGxldCBrID0gMDsgayA8IDM7IGsrKykge1xuICAgICAgICBjb25zdCBhID0gKE1hdGguUEkgKiAyICogaykgLyAzICsgdGltZSAqIDEuNDtcbiAgICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgICBjdHguYXJjKE1hdGguY29zKGEpICogcmFkICogMC4zNCwgTWF0aC5zaW4oYSkgKiByYWQgKiAwLjM0LCByYWQgKiAwLjIyLCAwLCBNYXRoLlBJICogMik7XG4gICAgICAgIGN0eC5maWxsKCk7XG4gICAgICB9XG4gICAgfSBlbHNlIGlmICh1LnR5cGUgPT09ICdhbnRpYm9keScpIHtcbiAgICAgIC8vIEdsb3dpbmcgWS1zaGFwZWQgQW50aWJvZHkgdHVuZWQgdG8gYXJtb3IgY29sb3JcbiAgICAgIGNvbnN0IGNvbCA9IEFSTU9SX0NPTE9SU1t1LmFybW9yTWF0Y2ggPz8gJ3RyaWFuZ2xlJ107XG4gICAgICBjdHgucm90YXRlKHRpbWUgKiAyLjUpO1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gY29sO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDM7XG4gICAgICBjdHgubGluZUNhcCA9ICdyb3VuZCc7XG4gICAgICBjdHguc2hhZG93Q29sb3IgPSBjb2w7XG4gICAgICBjdHguc2hhZG93Qmx1ciA9IDEyO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4Lm1vdmVUbygwLCByYWQgKiAwLjkpO1xuICAgICAgY3R4LmxpbmVUbygwLCAwKTtcbiAgICAgIGN0eC5saW5lVG8oLXJhZCAqIDAuNzIsIC1yYWQgKiAwLjcyKTtcbiAgICAgIGN0eC5tb3ZlVG8oMCwgMCk7XG4gICAgICBjdHgubGluZVRvKHJhZCAqIDAuNzIsIC1yYWQgKiAwLjcyKTtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICB9IGVsc2UgaWYgKHUudHlwZSA9PT0gJ3RyZWcnKSB7XG4gICAgICAvLyBDYWxtIGVtZXJhbGQtbGltZSBoZXhhZ29uYWwgc2hpZWxkIFJlZ3VsYXRvcnkgVC1DZWxsXG4gICAgICBjb25zdCBwdWxzZSA9IDEgKyAwLjA4ICogTWF0aC5zaW4odS5wdWxzZVBoYXNlKTtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGZvciAobGV0IHMgPSAwOyBzIDwgNjsgcysrKSB7XG4gICAgICAgIGNvbnN0IGEgPSAoTWF0aC5QSSAqIDIgKiBzKSAvIDYgKyB0aW1lICogMC40O1xuICAgICAgICBjb25zdCBweCA9IE1hdGguY29zKGEpICogcmFkICogcHVsc2U7XG4gICAgICAgIGNvbnN0IHB5ID0gTWF0aC5zaW4oYSkgKiByYWQgKiBwdWxzZTtcbiAgICAgICAgaWYgKHMgPT09IDApIGN0eC5tb3ZlVG8ocHgsIHB5KTtcbiAgICAgICAgZWxzZSBjdHgubGluZVRvKHB4LCBweSk7XG4gICAgICB9XG4gICAgICBjdHguY2xvc2VQYXRoKCk7XG4gICAgICBjdHguZmlsbFN0eWxlID0gJ3JnYmEoNzEsIDI0MCwgMTUwLCAwLjI4KSc7XG4gICAgICBjdHguZmlsbCgpO1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gQ09MT1JTLmxpbWU7XG4gICAgICBjdHgubGluZVdpZHRoID0gMi40O1xuICAgICAgY3R4LnNoYWRvd0NvbG9yID0gQ09MT1JTLmxpbWU7XG4gICAgICBjdHguc2hhZG93Qmx1ciA9IDEyO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgICAvLyBJbm5lciBjYWxtaW5nIHdhdmUgZ2x5cGhcbiAgICAgIGN0eC5zaGFkb3dCbHVyID0gMDtcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9IENPTE9SUy53aGl0ZTtcbiAgICAgIGN0eC5saW5lV2lkdGggPSAyO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4Lm1vdmVUbygtcmFkICogMC40NSwgMCk7XG4gICAgICBjdHguYmV6aWVyQ3VydmVUbygtcmFkICogMC4yLCAtcmFkICogMC40LCByYWQgKiAwLjIsIHJhZCAqIDAuNCwgcmFkICogMC40NSwgMCk7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgfVxuXG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd0FybW9yR2x5cGgoXG4gICAgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsXG4gICAgeDogbnVtYmVyLFxuICAgIHk6IG51bWJlcixcbiAgICByOiBudW1iZXIsXG4gICAgc2hhcGU6IEFybW9yU2hhcGUsXG4gICAgY29sb3I6IHN0cmluZyxcbiAgKTogdm9pZCB7XG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSBjb2xvcjtcbiAgICBjdHgubGluZVdpZHRoID0gMi42O1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBpZiAoc2hhcGUgPT09ICd0cmlhbmdsZScpIHtcbiAgICAgIGN0eC5tb3ZlVG8oeCwgeSAtIHIpO1xuICAgICAgY3R4LmxpbmVUbyh4ICsgciAqIDAuOTIsIHkgKyByICogMC43Mik7XG4gICAgICBjdHgubGluZVRvKHggLSByICogMC45MiwgeSArIHIgKiAwLjcyKTtcbiAgICAgIGN0eC5jbG9zZVBhdGgoKTtcbiAgICB9IGVsc2UgaWYgKHNoYXBlID09PSAnY2lyY2xlJykge1xuICAgICAgY3R4LmFyYyh4LCB5LCByICogMC44NSwgMCwgTWF0aC5QSSAqIDIpO1xuICAgIH0gZWxzZSB7XG4gICAgICBjdHgubW92ZVRvKHgsIHkgLSByKTtcbiAgICAgIGN0eC5saW5lVG8oeCArIHIgKiAwLjg1LCB5KTtcbiAgICAgIGN0eC5saW5lVG8oeCwgeSArIHIpO1xuICAgICAgY3R4LmxpbmVUbyh4IC0gciAqIDAuODUsIHkpO1xuICAgICAgY3R4LmNsb3NlUGF0aCgpO1xuICAgIH1cbiAgICBjdHguc3Ryb2tlKCk7XG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd1BhcnRpY2xlcyhjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCwgcmVjdDogUGFuZWxSZWN0LCBzaW06IEltbXVuZVNpbXVsYXRpb24pOiB2b2lkIHtcbiAgICBjb25zdCBtaW5EaW0gPSBNYXRoLm1pbihyZWN0LncsIHJlY3QuaCk7XG4gICAgZm9yIChjb25zdCBwdCBvZiBzaW0ucGFydGljbGVzKSB7XG4gICAgICBpZiAocHQucGFuZWwgIT09IHJlY3QuaWQpIGNvbnRpbnVlO1xuICAgICAgY29uc3QgeCA9IHJlY3QueCArIHB0Lm54ICogcmVjdC53O1xuICAgICAgY29uc3QgeSA9IHJlY3QueSArIHB0Lm55ICogcmVjdC5oO1xuICAgICAgY29uc3QgYWxwaGEgPSBNYXRoLm1heCgwLCBwdC5saWZlIC8gcHQubWF4TGlmZSk7XG5cbiAgICAgIGN0eC5zYXZlKCk7XG4gICAgICBjdHguZ2xvYmFsQWxwaGEgPSBhbHBoYTtcbiAgICAgIGlmIChwdC5yaW5nKSB7XG4gICAgICAgIGNvbnN0IHJhZCA9ICgxIC0gYWxwaGEpICogbWluRGltICogMC4yMiArIDg7XG4gICAgICAgIGN0eC5zdHJva2VTdHlsZSA9IHB0LmNvbG9yO1xuICAgICAgICBjdHgubGluZVdpZHRoID0gMi40O1xuICAgICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICAgIGN0eC5hcmMoeCwgeSwgcmFkLCAwLCBNYXRoLlBJICogMik7XG4gICAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGN0eC5maWxsU3R5bGUgPSBwdC5jb2xvcjtcbiAgICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgICBjdHguYXJjKHgsIHksIE1hdGgubWF4KDIsIHB0LnJhZGl1cyAqIG1pbkRpbSksIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgICAgY3R4LmZpbGwoKTtcbiAgICAgIH1cbiAgICAgIGN0eC5yZXN0b3JlKCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBkcmF3RmxvYXRpbmdUZXh0cyhjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCwgcmVjdDogUGFuZWxSZWN0LCBzaW06IEltbXVuZVNpbXVsYXRpb24pOiB2b2lkIHtcbiAgICBmb3IgKGNvbnN0IGZ0IG9mIHNpbS5mbG9hdGluZ1RleHRzKSB7XG4gICAgICBpZiAoZnQucGFuZWwgIT09IHJlY3QuaWQpIGNvbnRpbnVlO1xuICAgICAgY29uc3QgeCA9IHJlY3QueCArIGZ0Lm54ICogcmVjdC53O1xuICAgICAgY29uc3QgeSA9IHJlY3QueSArIGZ0Lm55ICogcmVjdC5oO1xuICAgICAgY29uc3QgYWxwaGEgPSBNYXRoLm1pbigxLCAoZnQubGlmZSAvIGZ0Lm1heExpZmUpICogMS40KTtcblxuICAgICAgY3R4LnNhdmUoKTtcbiAgICAgIGN0eC5nbG9iYWxBbHBoYSA9IGFscGhhO1xuICAgICAgY3R4LmZvbnQgPSAnNzAwIDEycHggXCJDaGFrcmEgUGV0Y2hcIiwgc2Fucy1zZXJpZic7XG4gICAgICBjdHgudGV4dEFsaWduID0gJ2NlbnRlcic7XG4gICAgICBjdHguZmlsbFN0eWxlID0gJ3JnYmEoNCwgMTIsIDI0LCAwLjg1KSc7XG4gICAgICBjdHguZmlsbFRleHQoZnQudGV4dCwgeCArIDEsIHkgKyAxKTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBmdC5jb2xvcjtcbiAgICAgIGN0eC5maWxsVGV4dChmdC50ZXh0LCB4LCB5KTtcbiAgICAgIGN0eC5yZXN0b3JlKCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBkcmF3UGFuZWxIZWFkZXIoY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsIHJlY3Q6IFBhbmVsUmVjdCwgc2ltOiBJbW11bmVTaW11bGF0aW9uKTogdm9pZCB7XG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHguZmlsbFN0eWxlID0gJ3JnYmEoNSwgMTYsIDMwLCAwLjgyKSc7XG4gICAgY3R4LmZpbGxSZWN0KHJlY3QueCwgcmVjdC55LCByZWN0LncsIDMwKTtcblxuICAgIC8vIEFjY2VudCBiYXJcbiAgICBjdHguZmlsbFN0eWxlID0gcmVjdC5hY2NlbnQ7XG4gICAgY3R4LmZpbGxSZWN0KHJlY3QueCArIDEwLCByZWN0LnkgKyA4LCA0LCAxNCk7XG5cbiAgICBjdHguZmlsbFN0eWxlID0gQ09MT1JTLndoaXRlO1xuICAgIGN0eC5mb250ID0gJzcwMCAxMnB4IFwiQ2hha3JhIFBldGNoXCIsIHNhbnMtc2VyaWYnO1xuICAgIGN0eC50ZXh0QWxpZ24gPSAnbGVmdCc7XG4gICAgY3R4LmZpbGxUZXh0KHJlY3QudGl0bGUsIHJlY3QueCArIDIwLCByZWN0LnkgKyAxOSk7XG5cbiAgICBpZiAocmVjdC53ID4gMzQwKSB7XG4gICAgICBjdHguZmlsbFN0eWxlID0gQ09MT1JTLm11dGVkO1xuICAgICAgY3R4LmZvbnQgPSAnNDAwIDExcHggXCJDaGFrcmEgUGV0Y2hcIiwgc2Fucy1zZXJpZic7XG4gICAgICBjdHgudGV4dEFsaWduID0gJ3JpZ2h0JztcbiAgICAgIGN0eC5maWxsVGV4dChyZWN0LnN1YnRpdGxlLCByZWN0LnggKyByZWN0LncgLSAxMiwgcmVjdC55ICsgMTkpO1xuICAgIH1cblxuICAgIC8vIFN1YnRsZSBkaXZpZGVyXG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoNzIsIDIxOSwgMjUxLCAwLjE2KSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDE7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5tb3ZlVG8ocmVjdC54LCByZWN0LnkgKyAzMCk7XG4gICAgY3R4LmxpbmVUbyhyZWN0LnggKyByZWN0LncsIHJlY3QueSArIDMwKTtcbiAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAvLyBTbWFsbCBsaXZlIGVudGl0eSBjb3VudCBiYWRnZSBmb3Igc2tpbi9mcm9udGxpbmVcbiAgICBpZiAocmVjdC5pZCA9PT0gJ2Zyb250bGluZScpIHtcbiAgICAgIGNvbnN0IGNvdW50ID0gc2ltLnBhdGhvZ2Vucy5maWx0ZXIoKHApID0+IHAucGFuZWwgPT09ICdmcm9udGxpbmUnKS5sZW5ndGg7XG4gICAgICBpZiAoY291bnQgPiAwICYmIHJlY3QudyA8PSAzNDApIHtcbiAgICAgICAgY3R4LmZpbGxTdHlsZSA9IENPTE9SUy5jb3JhbDtcbiAgICAgICAgY3R4LmZvbnQgPSAnNzAwIDExcHggXCJTcGFjZSBNb25vXCIsIG1vbm9zcGFjZSc7XG4gICAgICAgIGN0eC50ZXh0QWxpZ24gPSAncmlnaHQnO1xuICAgICAgICBjdHguZmlsbFRleHQoYCR7Y291bnR9IEhPU1RJTEVTYCwgcmVjdC54ICsgcmVjdC53IC0gMTAsIHJlY3QueSArIDE5KTtcbiAgICAgIH1cbiAgICB9XG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd05lY3Jvc2lzT3ZlcmxheShcbiAgICBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCxcbiAgICByZWN0OiBQYW5lbFJlY3QsXG4gICAgcHJvZ3Jlc3M6IG51bWJlcixcbiAgICB0aW1lOiBudW1iZXIsXG4gICk6IHZvaWQge1xuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LmZpbGxTdHlsZSA9IGByZ2JhKDM4LCA2LCAxOCwgJHswLjcyICsgMC4wOCAqIE1hdGguc2luKHRpbWUgKiA3KX0pYDtcbiAgICBjdHguZmlsbFJlY3QocmVjdC54LCByZWN0LnksIHJlY3QudywgcmVjdC5oKTtcblxuICAgIC8vIENyYWNrZWQgZ2VvbWV0cmljIG5lY3JvdGljIHZlaW5zXG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMjU1LCA0NiwgODUsIDAuNTUpJztcbiAgICBjdHgubGluZVdpZHRoID0gMjtcbiAgICBjb25zdCBjeCA9IHJlY3QueCArIHJlY3QudyAqIDAuNTtcbiAgICBjb25zdCBjeSA9IHJlY3QueSArIHJlY3QuaCAqIDAuNTI7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCA2OyBpKyspIHtcbiAgICAgIGNvbnN0IGEgPSAoTWF0aC5QSSAqIDIgKiBpKSAvIDYgKyAwLjM7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHgubW92ZVRvKGN4LCBjeSk7XG4gICAgICBjdHgubGluZVRvKGN4ICsgTWF0aC5jb3MoYSkgKiByZWN0LncgKiAwLjIyLCBjeSArIE1hdGguc2luKGEpICogcmVjdC5oICogMC4yKTtcbiAgICAgIGN0eC5saW5lVG8oY3ggKyBNYXRoLmNvcyhhICsgMC4yMikgKiByZWN0LncgKiAwLjQyLCBjeSArIE1hdGguc2luKGEgKyAwLjIyKSAqIHJlY3QuaCAqIDAuNCk7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgfVxuXG4gICAgLy8gQ2VudGVyIHdhcm5pbmcgcGxhdGUgJiBzdGFiaWxpemF0aW9uIHByb2dyZXNzIGJhclxuICAgIGNvbnN0IHBsYXRlVyA9IE1hdGgubWluKDI0MCwgcmVjdC53ICogMC44KTtcbiAgICBjb25zdCBwbGF0ZUggPSA3NDtcbiAgICB0aGlzLnJvdW5kUmVjdFBhdGgoY3R4LCBjeCAtIHBsYXRlVyAqIDAuNSwgY3kgLSBwbGF0ZUggKiAwLjUsIHBsYXRlVywgcGxhdGVILCAxMik7XG4gICAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDE4LCA2LCAxNCwgMC45NCknO1xuICAgIGN0eC5maWxsKCk7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gQ09MT1JTLm5lY3Jvc2lzO1xuICAgIGN0eC5saW5lV2lkdGggPSAyO1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIGN0eC5maWxsU3R5bGUgPSAnI2ZmN2I5Nic7XG4gICAgY3R4LmZvbnQgPSAnNzAwIDEzcHggXCJDaGFrcmEgUGV0Y2hcIiwgc2Fucy1zZXJpZic7XG4gICAgY3R4LnRleHRBbGlnbiA9ICdjZW50ZXInO1xuICAgIGN0eC5maWxsVGV4dCgnTE9DQUxJWkVEIE5FQ1JPU0lTJywgY3gsIGN5IC0gMTIpO1xuXG4gICAgY3R4LmZpbGxTdHlsZSA9IENPTE9SUy53aGl0ZTtcbiAgICBjdHguZm9udCA9ICc0MDAgMTFweCBcIkNoYWtyYSBQZXRjaFwiLCBzYW5zLXNlcmlmJztcbiAgICBjdHguZmlsbFRleHQoJ1RBUCAvIERSQVcgVE8gQ0xFQVIgTkVDUk9TSVMnLCBjeCwgY3kgKyA0KTtcblxuICAgIC8vIFByb2dyZXNzIHRyYWNrXG4gICAgY29uc3QgYmFyVyA9IHBsYXRlVyAtIDMyO1xuICAgIGNvbnN0IGJhclggPSBjeCAtIGJhclcgKiAwLjU7XG4gICAgY29uc3QgYmFyWSA9IGN5ICsgMTQ7XG4gICAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDI1NSwgMjU1LCAyNTUsIDAuMTQpJztcbiAgICB0aGlzLnJvdW5kUmVjdFBhdGgoY3R4LCBiYXJYLCBiYXJZLCBiYXJXLCAxMCwgNSk7XG4gICAgY3R4LmZpbGwoKTtcblxuICAgIGN0eC5maWxsU3R5bGUgPSBDT0xPUlMubGltZTtcbiAgICB0aGlzLnJvdW5kUmVjdFBhdGgoY3R4LCBiYXJYLCBiYXJZLCBNYXRoLm1heCg0LCBiYXJXICogcHJvZ3Jlc3MpLCAxMCwgNSk7XG4gICAgY3R4LmZpbGwoKTtcbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3R2VzdHVyZVRyYWlsKFxuICAgIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELFxuICAgIHBvaW50czogR2VzdHVyZVBvaW50W10sXG4gICAgY29sb3I6IHN0cmluZyxcbiAgKTogdm9pZCB7XG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHgubGluZUNhcCA9ICdyb3VuZCc7XG4gICAgY3R4LmxpbmVKb2luID0gJ3JvdW5kJztcblxuICAgIC8vIE91dGVyIGJpb2x1bWluZXNjZW50IGdsb3dcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSBjb2xvcjtcbiAgICBjdHgubGluZVdpZHRoID0gODtcbiAgICBjdHguZ2xvYmFsQWxwaGEgPSAwLjM1O1xuICAgIGN0eC5zaGFkb3dDb2xvciA9IGNvbG9yO1xuICAgIGN0eC5zaGFkb3dCbHVyID0gMTg7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5tb3ZlVG8ocG9pbnRzWzBdLngsIHBvaW50c1swXS55KTtcbiAgICBmb3IgKGxldCBpID0gMTsgaSA8IHBvaW50cy5sZW5ndGg7IGkrKykge1xuICAgICAgY3R4LmxpbmVUbyhwb2ludHNbaV0ueCwgcG9pbnRzW2ldLnkpO1xuICAgIH1cbiAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAvLyBJbm5lciBicmlnaHQgY29yZVxuICAgIGN0eC5nbG9iYWxBbHBoYSA9IDAuOTY7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJyNmZmZmZmYnO1xuICAgIGN0eC5saW5lV2lkdGggPSAzO1xuICAgIGN0eC5zdHJva2UoKTtcbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSByb3VuZFJlY3RQYXRoKFxuICAgIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELFxuICAgIHg6IG51bWJlcixcbiAgICB5OiBudW1iZXIsXG4gICAgdzogbnVtYmVyLFxuICAgIGg6IG51bWJlcixcbiAgICByOiBudW1iZXIsXG4gICk6IHZvaWQge1xuICAgIGNvbnN0IHJyID0gTWF0aC5taW4ociwgdyAqIDAuNSwgaCAqIDAuNSk7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5tb3ZlVG8oeCArIHJyLCB5KTtcbiAgICBjdHguYXJjVG8oeCArIHcsIHksIHggKyB3LCB5ICsgaCwgcnIpO1xuICAgIGN0eC5hcmNUbyh4ICsgdywgeSArIGgsIHgsIHkgKyBoLCBycik7XG4gICAgY3R4LmFyY1RvKHgsIHkgKyBoLCB4LCB5LCBycik7XG4gICAgY3R4LmFyY1RvKHgsIHksIHggKyB3LCB5LCBycik7XG4gICAgY3R4LmNsb3NlUGF0aCgpO1xuICB9XG59XG4iLCAiaW1wb3J0IHsgYmlvQXVkaW8gfSBmcm9tICcuL2F1ZGlvJztcbmltcG9ydCB7IEFSTU9SX0NPTE9SUywgQVJNT1JfU0hBUEVTLCBDT0xPUlMsIGdldFdhdmVDb25maWcsIFVOSVRfQ09ORklHIH0gZnJvbSAnLi9jb25maWcnO1xuaW1wb3J0IHtcbiAgQXJtb3JTaGFwZSxcbiAgQ29tcGxlbWVudFJpbmcsXG4gIEN5dG9raW5lV2F2ZSxcbiAgRmxvYXRpbmdUZXh0LFxuICBJbW11bmVVbml0LFxuICBQYW5lbElkLFxuICBQYW5lbFN0YXR1cyxcbiAgUGFydGljbGUsXG4gIFBhdGhvZ2VuLFxuICBTY3JlZW5TdGF0ZSxcbiAgU2tpbkJyZWFjaCxcbiAgVW5pdFR5cGUsXG4gIFdhdmVDb25maWcsXG59IGZyb20gJy4vdHlwZXMnO1xuXG5leHBvcnQgaW50ZXJmYWNlIFNpbUNhbGxiYWNrcyB7XG4gIG9uQmFubmVyOiAodGV4dDogc3RyaW5nLCBhbGVydD86IGJvb2xlYW4pID0+IHZvaWQ7XG4gIG9uV2F2ZUNsZWFyOiAod2F2ZTogbnVtYmVyKSA9PiB2b2lkO1xuICBvblZpY3Rvcnk6ICgpID0+IHZvaWQ7XG4gIG9uR2FtZU92ZXI6ICgpID0+IHZvaWQ7XG59XG5cbmV4cG9ydCBjbGFzcyBJbW11bmVTaW11bGF0aW9uIHtcbiAgcHVibGljIHNjcmVlbjogU2NyZWVuU3RhdGUgPSAndGl0bGUnO1xuICBwdWJsaWMgc2NvcmUgPSAwO1xuICBwdWJsaWMgYmVzdFNjb3JlID0gMDtcbiAgcHVibGljIHdhdmUgPSAxO1xuICBwdWJsaWMgZW5kbGVzcyA9IGZhbHNlO1xuICBwdWJsaWMgaW50ZWdyaXR5ID0gMTAwOyAvLyAwLi4xMDBcbiAgcHVibGljIGZldmVyID0gMTQ7IC8vIDAuLjEwMCAobWFwcyB0byAzNi42XHUwMEIwQyAuLiA0MS42XHUwMEIwQylcbiAgcHVibGljIGF0cCA9IDEwMDsgLy8gMC4uMTAwIHJlc291cmNlIGZvciBzdW1tb25pbmdcbiAgcHVibGljIHNlbGVjdGVkVW5pdDogVW5pdFR5cGUgPSAnbWFjcm9waGFnZSc7XG4gIHB1YmxpYyBzZWxlY3RlZEFybW9yOiBBcm1vclNoYXBlID0gJ3RyaWFuZ2xlJztcbiAgcHVibGljIHRpbWUgPSAwO1xuXG4gIHB1YmxpYyBicmVhY2hlczogU2tpbkJyZWFjaFtdID0gW107XG4gIHB1YmxpYyBjb21wbGVtZW50UmluZ3M6IENvbXBsZW1lbnRSaW5nW10gPSBbXTtcbiAgcHVibGljIHBhdGhvZ2VuczogUGF0aG9nZW5bXSA9IFtdO1xuICBwdWJsaWMgdW5pdHM6IEltbXVuZVVuaXRbXSA9IFtdO1xuICBwdWJsaWMgY3l0b2tpbmVzOiBDeXRva2luZVdhdmVbXSA9IFtdO1xuICBwdWJsaWMgcGFydGljbGVzOiBQYXJ0aWNsZVtdID0gW107XG4gIHB1YmxpYyBmbG9hdGluZ1RleHRzOiBGbG9hdGluZ1RleHRbXSA9IFtdO1xuXG4gIHB1YmxpYyBwYW5lbHM6IFJlY29yZDxQYW5lbElkLCBQYW5lbFN0YXR1cz4gPSB7XG4gICAgc2tpbjogdGhpcy5jcmVhdGVQYW5lbFN0YXR1cygpLFxuICAgIGZyb250bGluZTogdGhpcy5jcmVhdGVQYW5lbFN0YXR1cygpLFxuICAgIGx5bXBoOiB0aGlzLmNyZWF0ZVBhbmVsU3RhdHVzKCksXG4gICAgdHJlZzogdGhpcy5jcmVhdGVQYW5lbFN0YXR1cygpLFxuICB9O1xuXG4gIHB1YmxpYyB1bml0Q29vbGRvd25zOiBSZWNvcmQ8VW5pdFR5cGUsIG51bWJlcj4gPSB7XG4gICAgbWFjcm9waGFnZTogMCxcbiAgICBuZXV0cm9waGlsOiAwLFxuICAgIGFudGlib2R5OiAwLFxuICAgIHRyZWc6IDAsXG4gIH07XG5cbiAgcHJpdmF0ZSBuZXh0SWQgPSAxO1xuICBwcml2YXRlIHdhdmVDb25maWc6IFdhdmVDb25maWcgPSBnZXRXYXZlQ29uZmlnKDEpO1xuICBwcml2YXRlIHNwYXduZWRJbldhdmUgPSAwO1xuICBwcml2YXRlIGNsZWFyZWRJbldhdmUgPSAwO1xuICBwcml2YXRlIHNwYXduVGltZXIgPSAwLjg7XG4gIHByaXZhdGUgYnJlYWNoVGltZXIgPSAyLjA7XG4gIHByaXZhdGUgY3l0b2tpbmVUaW1lciA9IDMuMDtcbiAgcHJpdmF0ZSBtdXRhdGlvblRpbWVyID0gNS41O1xuICBwcml2YXRlIG5lY3Jvc2lzQ29vbGRvd24gPSA0LjA7XG4gIHByaXZhdGUgd2F2ZVRyYW5zaXRpb25UaW1lciA9IDA7XG4gIHByaXZhdGUgY2FsbGJhY2tzOiBTaW1DYWxsYmFja3M7XG5cbiAgY29uc3RydWN0b3IoY2FsbGJhY2tzOiBTaW1DYWxsYmFja3MpIHtcbiAgICB0aGlzLmNhbGxiYWNrcyA9IGNhbGxiYWNrcztcbiAgICB0aGlzLnNlZWRBbWJpZW50U2NlbmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgY3JlYXRlUGFuZWxTdGF0dXMoKTogUGFuZWxTdGF0dXMge1xuICAgIHJldHVybiB7XG4gICAgICBuZWNyb3NpczogZmFsc2UsXG4gICAgICBuZWNyb3Npc1RpbWVyOiAwLFxuICAgICAgc3RhYmlsaXplUHJvZ3Jlc3M6IDAsXG4gICAgICBiaW9sdW1QdWxzZTogMCxcbiAgICAgIGJpb2x1bUNvbG9yOiBDT0xPUlMuY3lhbixcbiAgICAgIGZsYXNoRGFuZ2VyOiAwLFxuICAgIH07XG4gIH1cblxuICBwcml2YXRlIHNlZWRBbWJpZW50U2NlbmUoKTogdm9pZCB7XG4gICAgdGhpcy5icmVhY2hlcyA9IFtdO1xuICAgIHRoaXMuY29tcGxlbWVudFJpbmdzID0gW107XG4gICAgdGhpcy5wYXRob2dlbnMgPSBbXTtcbiAgICB0aGlzLnVuaXRzID0gW107XG4gICAgdGhpcy5jeXRva2luZXMgPSBbXTtcbiAgICB0aGlzLnBhcnRpY2xlcyA9IFtdO1xuICAgIHRoaXMuZmxvYXRpbmdUZXh0cyA9IFtdO1xuXG4gICAgLy8gU2VlZCBkZWNvcmF0aXZlIGxpdmluZyBlbnRpdGllcyBzbyB0aXRsZSBzY3JlZW4gaXMgcmljaCBhbmQgYWxpdmVcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDM7IGkrKykge1xuICAgICAgdGhpcy51bml0cy5wdXNoKHtcbiAgICAgICAgaWQ6IHRoaXMubmV4dElkKyssXG4gICAgICAgIHBhbmVsOiAnZnJvbnRsaW5lJyxcbiAgICAgICAgdHlwZTogaSA9PT0gMCA/ICdtYWNyb3BoYWdlJyA6IGkgPT09IDEgPyAnbmV1dHJvcGhpbCcgOiAnYW50aWJvZHknLFxuICAgICAgICBueDogMC4yNSArIGkgKiAwLjI1LFxuICAgICAgICBueTogMC40NSArIChpICUgMikgKiAwLjIsXG4gICAgICAgIHZ4OiAoaSAlIDIgPT09IDAgPyAxIDogLTEpICogMC4wNCxcbiAgICAgICAgdnk6IDAuMDMsXG4gICAgICAgIGxpZmU6IDk5LFxuICAgICAgICBtYXhMaWZlOiA5OSxcbiAgICAgICAgcmFkaXVzOiAwLjA1NSxcbiAgICAgICAgYWN0aW9uQ29vbGRvd246IDAsXG4gICAgICAgIGFybW9yTWF0Y2g6ICd0cmlhbmdsZScsXG4gICAgICAgIHB1bHNlUGhhc2U6IGkgKiAxLjgsXG4gICAgICAgIGVuZ3VsZkNvdW50OiAwLFxuICAgICAgfSk7XG4gICAgfVxuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgMzsgaSsrKSB7XG4gICAgICB0aGlzLnVuaXRzLnB1c2goe1xuICAgICAgICBpZDogdGhpcy5uZXh0SWQrKyxcbiAgICAgICAgcGFuZWw6ICd0cmVnJyxcbiAgICAgICAgdHlwZTogJ3RyZWcnLFxuICAgICAgICBueDogMC4yNSArIGkgKiAwLjI1LFxuICAgICAgICBueTogMC41NSxcbiAgICAgICAgdng6IDAuMDMsXG4gICAgICAgIHZ5OiAtMC4wMixcbiAgICAgICAgbGlmZTogOTksXG4gICAgICAgIG1heExpZmU6IDk5LFxuICAgICAgICByYWRpdXM6IDAuMDUsXG4gICAgICAgIGFjdGlvbkNvb2xkb3duOiAwLFxuICAgICAgICBwdWxzZVBoYXNlOiBpICogMi4xLFxuICAgICAgICBlbmd1bGZDb3VudDogMCxcbiAgICAgIH0pO1xuICAgIH1cbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDQ7IGkrKykge1xuICAgICAgdGhpcy5wYXRob2dlbnMucHVzaCh7XG4gICAgICAgIGlkOiB0aGlzLm5leHRJZCsrLFxuICAgICAgICBwYW5lbDogaSA8IDIgPyAnc2tpbicgOiAnZnJvbnRsaW5lJyxcbiAgICAgICAga2luZDogaSAlIDIgPT09IDAgPyAnYmFjdGVyaWEnIDogJ3ZpcnVzJyxcbiAgICAgICAgbng6IDAuMiArIGkgKiAwLjIsXG4gICAgICAgIG55OiAwLjUyLFxuICAgICAgICB2eDogMC4wMzUsXG4gICAgICAgIHZ5OiAwLjAyNSxcbiAgICAgICAgaHA6IDIsXG4gICAgICAgIG1heEhwOiAyLFxuICAgICAgICByYWRpdXM6IDAuMDM1LFxuICAgICAgICB0YWdnZWQ6IGkgPT09IDEsXG4gICAgICAgIGFybW9yOiBpID09PSAzID8gJ3RyaWFuZ2xlJyA6IG51bGwsXG4gICAgICAgIGFybW9ySHA6IGkgPT09IDMgPyAxIDogMCxcbiAgICAgICAgd29iYmxlUGhhc2U6IGkgKiAxLjQsXG4gICAgICAgIGhpdEZsYXNoOiAwLFxuICAgICAgICBtdXRhdGVkUmVjZW50bHk6IDAsXG4gICAgICB9KTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgc3RhcnROZXdHYW1lKCk6IHZvaWQge1xuICAgIHRoaXMuc2NyZWVuID0gJ3BsYXlpbmcnO1xuICAgIHRoaXMuc2NvcmUgPSAwO1xuICAgIHRoaXMud2F2ZSA9IDE7XG4gICAgdGhpcy5lbmRsZXNzID0gZmFsc2U7XG4gICAgdGhpcy5pbnRlZ3JpdHkgPSAxMDA7XG4gICAgdGhpcy5mZXZlciA9IDE1O1xuICAgIHRoaXMuYXRwID0gMTAwO1xuICAgIHRoaXMuc2VsZWN0ZWRVbml0ID0gJ21hY3JvcGhhZ2UnO1xuICAgIHRoaXMuc2VsZWN0ZWRBcm1vciA9ICd0cmlhbmdsZSc7XG4gICAgdGhpcy5icmVhY2hlcyA9IFtdO1xuICAgIHRoaXMuY29tcGxlbWVudFJpbmdzID0gW107XG4gICAgdGhpcy5wYXRob2dlbnMgPSBbXTtcbiAgICB0aGlzLnVuaXRzID0gW107XG4gICAgdGhpcy5jeXRva2luZXMgPSBbXTtcbiAgICB0aGlzLnBhcnRpY2xlcyA9IFtdO1xuICAgIHRoaXMuZmxvYXRpbmdUZXh0cyA9IFtdO1xuICAgIHRoaXMucGFuZWxzID0ge1xuICAgICAgc2tpbjogdGhpcy5jcmVhdGVQYW5lbFN0YXR1cygpLFxuICAgICAgZnJvbnRsaW5lOiB0aGlzLmNyZWF0ZVBhbmVsU3RhdHVzKCksXG4gICAgICBseW1waDogdGhpcy5jcmVhdGVQYW5lbFN0YXR1cygpLFxuICAgICAgdHJlZzogdGhpcy5jcmVhdGVQYW5lbFN0YXR1cygpLFxuICAgIH07XG4gICAgdGhpcy51bml0Q29vbGRvd25zID0geyBtYWNyb3BoYWdlOiAwLCBuZXV0cm9waGlsOiAwLCBhbnRpYm9keTogMCwgdHJlZzogMCB9O1xuICAgIHRoaXMuc2V0dXBXYXZlKDEpO1xuXG4gICAgLy8gR2l2ZSB0aGUgcGxheWVyIGEgaGVscGZ1bCBzdGFydGluZyBNYWNyb3BoYWdlIGFuZCBUcmVnIHNvIHBhbmVscyBpbW1lZGlhdGVseSBmZWVsIGFjdGl2ZVxuICAgIHRoaXMuc3Bhd25Vbml0SW50ZXJuYWwoJ2Zyb250bGluZScsICdtYWNyb3BoYWdlJywgMC40MiwgMC41Nik7XG4gICAgdGhpcy5zcGF3blVuaXRJbnRlcm5hbCgndHJlZycsICd0cmVnJywgMC41LCAwLjU4KTtcbiAgfVxuXG4gIHB1YmxpYyBzdGFydEVuZGxlc3MoKTogdm9pZCB7XG4gICAgdGhpcy5lbmRsZXNzID0gdHJ1ZTtcbiAgICB0aGlzLnNjcmVlbiA9ICdwbGF5aW5nJztcbiAgICB0aGlzLmludGVncml0eSA9IE1hdGgubWluKDEwMCwgdGhpcy5pbnRlZ3JpdHkgKyAzNSk7XG4gICAgdGhpcy5mZXZlciA9IE1hdGgubWF4KDE1LCB0aGlzLmZldmVyIC0gMjUpO1xuICAgIHRoaXMuYXRwID0gMTAwO1xuICAgIHRoaXMuc2V0dXBXYXZlKHRoaXMud2F2ZSArIDEpO1xuICB9XG5cbiAgcHJpdmF0ZSBzZXR1cFdhdmUod2F2ZU51bTogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy53YXZlID0gd2F2ZU51bTtcbiAgICB0aGlzLndhdmVDb25maWcgPSBnZXRXYXZlQ29uZmlnKHdhdmVOdW0pO1xuICAgIHRoaXMuc3Bhd25lZEluV2F2ZSA9IDA7XG4gICAgdGhpcy5jbGVhcmVkSW5XYXZlID0gMDtcbiAgICB0aGlzLnNwYXduVGltZXIgPSAwLjc7XG4gICAgdGhpcy5icmVhY2hUaW1lciA9IDEuMjtcbiAgICB0aGlzLmN5dG9raW5lVGltZXIgPSAyLjY7XG4gICAgdGhpcy5tdXRhdGlvblRpbWVyID0gTWF0aC5tYXgoMy41LCA2LjIgLSB3YXZlTnVtICogMC40NSk7XG4gICAgdGhpcy53YXZlVHJhbnNpdGlvblRpbWVyID0gMDtcblxuICAgIC8vIE9wZW4gaW5pdGlhbCBicmVhY2ggb24gd2F2ZSBzdGFydFxuICAgIHRoaXMuY3JlYXRlQnJlYWNoKCk7XG4gICAgdGhpcy5jYWxsYmFja3Mub25CYW5uZXIoYFdhdmUgJHt3YXZlTnVtfSBcdTIwMTQgJHt0aGlzLndhdmVDb25maWcubmFtZX1gKTtcbiAgfVxuXG4gIHB1YmxpYyBnZXRDbGVhcmFuY2VQZXJjZW50KCk6IG51bWJlciB7XG4gICAgaWYgKHRoaXMud2F2ZUNvbmZpZy50b3RhbFNwYXducyA8PSAwKSByZXR1cm4gMDtcbiAgICByZXR1cm4gTWF0aC5taW4oMTAwLCBNYXRoLnJvdW5kKCh0aGlzLmNsZWFyZWRJbldhdmUgLyB0aGlzLndhdmVDb25maWcudG90YWxTcGF3bnMpICogMTAwKSk7XG4gIH1cblxuICBwdWJsaWMgZ2V0RmV2ZXJDZWxzaXVzKCk6IG51bWJlciB7XG4gICAgLy8gMC4uMTAwIC0+IDM2LjVcdTAwQjBDIC4uIDQxLjVcdTAwQjBDXG4gICAgcmV0dXJuIDM2LjUgKyAodGhpcy5mZXZlciAvIDEwMCkgKiA1LjA7XG4gIH1cblxuICBwdWJsaWMgZ2V0TmVjcm9zaXNQYW5lbHMoKTogUGFuZWxJZFtdIHtcbiAgICByZXR1cm4gKE9iamVjdC5rZXlzKHRoaXMucGFuZWxzKSBhcyBQYW5lbElkW10pLmZpbHRlcigoaWQpID0+IHRoaXMucGFuZWxzW2lkXS5uZWNyb3Npcyk7XG4gIH1cblxuICBwdWJsaWMgZ2V0QXJtb3JlZENvdW50cygpOiBSZWNvcmQ8QXJtb3JTaGFwZSwgbnVtYmVyPiB7XG4gICAgY29uc3QgY291bnRzOiBSZWNvcmQ8QXJtb3JTaGFwZSwgbnVtYmVyPiA9IHsgdHJpYW5nbGU6IDAsIGNpcmNsZTogMCwgZGlhbW9uZDogMCB9O1xuICAgIGZvciAoY29uc3QgcCBvZiB0aGlzLnBhdGhvZ2Vucykge1xuICAgICAgaWYgKHAuYXJtb3IpIGNvdW50c1twLmFybW9yXSsrO1xuICAgIH1cbiAgICByZXR1cm4gY291bnRzO1xuICB9XG5cbiAgcHVibGljIHN0ZXAoZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGNsYW1wZWREdCA9IE1hdGgubWluKDAuMDUsIE1hdGgubWF4KDAuMDAxLCBkdCkpO1xuICAgIHRoaXMudGltZSArPSBjbGFtcGVkRHQ7XG5cbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJykge1xuICAgICAgdGhpcy5zdGVwQW1iaWVudChjbGFtcGVkRHQpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIC8vIFJlZ2VuZXJhdGUgQVRQXG4gICAgdGhpcy5hdHAgPSBNYXRoLm1pbigxMDAsIHRoaXMuYXRwICsgMTIuNSAqIGNsYW1wZWREdCk7XG5cbiAgICAvLyBUaWNrIHVuaXQgY29vbGRvd25zXG4gICAgZm9yIChjb25zdCBrIG9mIE9iamVjdC5rZXlzKHRoaXMudW5pdENvb2xkb3ducykgYXMgVW5pdFR5cGVbXSkge1xuICAgICAgaWYgKHRoaXMudW5pdENvb2xkb3duc1trXSA+IDApIHtcbiAgICAgICAgdGhpcy51bml0Q29vbGRvd25zW2tdID0gTWF0aC5tYXgoMCwgdGhpcy51bml0Q29vbGRvd25zW2tdIC0gY2xhbXBlZER0KTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBUaWNrIHBhbmVsIHB1bHNlcyAmIG5lY3Jvc2lzIHRpbWVyc1xuICAgIGZvciAoY29uc3QgaWQgb2YgT2JqZWN0LmtleXModGhpcy5wYW5lbHMpIGFzIFBhbmVsSWRbXSkge1xuICAgICAgY29uc3Qgc3QgPSB0aGlzLnBhbmVsc1tpZF07XG4gICAgICBpZiAoc3QuYmlvbHVtUHVsc2UgPiAwKSBzdC5iaW9sdW1QdWxzZSA9IE1hdGgubWF4KDAsIHN0LmJpb2x1bVB1bHNlIC0gY2xhbXBlZER0ICogMS40NSk7XG4gICAgICBpZiAoc3QuZmxhc2hEYW5nZXIgPiAwKSBzdC5mbGFzaERhbmdlciA9IE1hdGgubWF4KDAsIHN0LmZsYXNoRGFuZ2VyIC0gY2xhbXBlZER0ICogMi4yKTtcbiAgICAgIGlmIChzdC5uZWNyb3Npcykge1xuICAgICAgICBzdC5uZWNyb3Npc1RpbWVyICs9IGNsYW1wZWREdDtcbiAgICAgICAgLy8gUGFzc2l2ZSBzdGFiaWxpemF0aW9uIHdoZW4gZmV2ZXIgJiBpbnRlZ3JpdHkgYXJlIGhlYWx0aHlcbiAgICAgICAgaWYgKHRoaXMuZmV2ZXIgPCA2MiAmJiB0aGlzLmludGVncml0eSA+IDM1KSB7XG4gICAgICAgICAgc3Quc3RhYmlsaXplUHJvZ3Jlc3MgKz0gY2xhbXBlZER0ICogMC4xNDtcbiAgICAgICAgICBpZiAoc3Quc3RhYmlsaXplUHJvZ3Jlc3MgPj0gMSkge1xuICAgICAgICAgICAgdGhpcy5jbGVhck5lY3Jvc2lzKGlkKTtcbiAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgICAgLy8gTmVjcm9zaXMgc2xvd2x5IGRyYWlucyBpbnRlZ3JpdHlcbiAgICAgICAgdGhpcy5pbnRlZ3JpdHkgPSBNYXRoLm1heCgwLCB0aGlzLmludGVncml0eSAtIDEuMzUgKiBjbGFtcGVkRHQpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIFdhdmUgdHJhbnNpdGlvbiBwYXVzZVxuICAgIGlmICh0aGlzLndhdmVUcmFuc2l0aW9uVGltZXIgPiAwKSB7XG4gICAgICB0aGlzLndhdmVUcmFuc2l0aW9uVGltZXIgLT0gY2xhbXBlZER0O1xuICAgICAgaWYgKHRoaXMud2F2ZVRyYW5zaXRpb25UaW1lciA8PSAwKSB7XG4gICAgICAgIHRoaXMuc2V0dXBXYXZlKHRoaXMud2F2ZSArIDEpO1xuICAgICAgfVxuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnVwZGF0ZVNwYXduZXJzKGNsYW1wZWREdCk7XG4gICAgfVxuXG4gICAgdGhpcy51cGRhdGVCcmVhY2hlcyhjbGFtcGVkRHQpO1xuICAgIHRoaXMudXBkYXRlQ29tcGxlbWVudFJpbmdzKGNsYW1wZWREdCk7XG4gICAgdGhpcy51cGRhdGVQYXRob2dlbnMoY2xhbXBlZER0KTtcbiAgICB0aGlzLnVwZGF0ZVVuaXRzKGNsYW1wZWREdCk7XG4gICAgdGhpcy51cGRhdGVDeXRva2luZXMoY2xhbXBlZER0KTtcbiAgICB0aGlzLnVwZGF0ZVBhcnRpY2xlc0FuZFRleHQoY2xhbXBlZER0KTtcbiAgICB0aGlzLnVwZGF0ZVN5c3RlbUhvbWVvc3Rhc2lzKGNsYW1wZWREdCk7XG4gICAgdGhpcy5jaGVja1dhdmVBbmRFbmRTdGF0ZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBzdGVwQW1iaWVudChkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgZm9yIChjb25zdCBwIG9mIHRoaXMucGF0aG9nZW5zKSB7XG4gICAgICBwLndvYmJsZVBoYXNlICs9IGR0ICogMztcbiAgICAgIHAubnggKz0gcC52eCAqIGR0O1xuICAgICAgcC5ueSArPSBwLnZ5ICogZHQ7XG4gICAgICBpZiAocC5ueCA8IDAuMSB8fCBwLm54ID4gMC45KSBwLnZ4ICo9IC0xO1xuICAgICAgaWYgKHAubnkgPCAwLjI4IHx8IHAubnkgPiAwLjg4KSBwLnZ5ICo9IC0xO1xuICAgIH1cbiAgICBmb3IgKGNvbnN0IHUgb2YgdGhpcy51bml0cykge1xuICAgICAgdS5wdWxzZVBoYXNlICs9IGR0ICogMi42O1xuICAgICAgdS5ueCArPSB1LnZ4ICogZHQ7XG4gICAgICB1Lm55ICs9IHUudnkgKiBkdDtcbiAgICAgIGlmICh1Lm54IDwgMC4xMiB8fCB1Lm54ID4gMC44OCkgdS52eCAqPSAtMTtcbiAgICAgIGlmICh1Lm55IDwgMC4yOCB8fCB1Lm55ID4gMC44NikgdS52eSAqPSAtMTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZVNwYXduZXJzKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICAvLyBPcGVuIHNraW4gYnJlYWNoZXMgcGVyaW9kaWNhbGx5XG4gICAgdGhpcy5icmVhY2hUaW1lciAtPSBkdDtcbiAgICBpZiAodGhpcy5icmVhY2hUaW1lciA8PSAwICYmIHRoaXMuYnJlYWNoZXMubGVuZ3RoIDwgdGhpcy53YXZlQ29uZmlnLm1heEJyZWFjaGVzKSB7XG4gICAgICB0aGlzLmNyZWF0ZUJyZWFjaCgpO1xuICAgICAgdGhpcy5icmVhY2hUaW1lciA9IE1hdGgubWF4KDMuNCwgNi4yIC0gdGhpcy53YXZlICogMC41KTtcbiAgICB9XG5cbiAgICAvLyBTcGF3biBwYXRob2dlbnMgZnJvbSBicmVhY2hlcyAob3IgdG9wIG9mIHNraW4gcGFuZWwpXG4gICAgaWYgKHRoaXMuc3Bhd25lZEluV2F2ZSA8IHRoaXMud2F2ZUNvbmZpZy50b3RhbFNwYXducykge1xuICAgICAgdGhpcy5zcGF3blRpbWVyIC09IGR0O1xuICAgICAgaWYgKHRoaXMuc3Bhd25UaW1lciA8PSAwKSB7XG4gICAgICAgIHRoaXMuc3Bhd25XYXZlUGF0aG9nZW4oKTtcbiAgICAgICAgdGhpcy5zcGF3blRpbWVyID0gdGhpcy53YXZlQ29uZmlnLnNwYXduSW50ZXJ2YWwgKiAoMC44MiArIE1hdGgucmFuZG9tKCkgKiAwLjM2KTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBNaWQtYmF0dGxlIG11dGF0aW9uOiBnaXZlIGFuIHVuYXJtb3JlZCBwYXRob2dlbiB0ZW1wb3JhcnkgZ2VvbWV0cmljIGFybW9yXG4gICAgdGhpcy5tdXRhdGlvblRpbWVyIC09IGR0O1xuICAgIGlmICh0aGlzLm11dGF0aW9uVGltZXIgPD0gMCkge1xuICAgICAgdGhpcy5tdXRhdGlvblRpbWVyID0gTWF0aC5tYXgoMy44LCA3LjIgLSB0aGlzLndhdmUgKiAwLjU1KTtcbiAgICAgIGNvbnN0IGNhbmRpZGF0ZXMgPSB0aGlzLnBhdGhvZ2Vucy5maWx0ZXIoKHApID0+ICFwLmFybW9yICYmIHAucGFuZWwgPT09ICdmcm9udGxpbmUnKTtcbiAgICAgIGlmIChjYW5kaWRhdGVzLmxlbmd0aCA+IDAgJiYgTWF0aC5yYW5kb20oKSA8IHRoaXMud2F2ZUNvbmZpZy5hcm1vckNoYW5jZSArIDAuMTUpIHtcbiAgICAgICAgY29uc3QgdGFyZ2V0ID0gY2FuZGlkYXRlc1tNYXRoLmZsb29yKE1hdGgucmFuZG9tKCkgKiBjYW5kaWRhdGVzLmxlbmd0aCldO1xuICAgICAgICBjb25zdCBzaGFwZSA9IEFSTU9SX1NIQVBFU1tNYXRoLmZsb29yKE1hdGgucmFuZG9tKCkgKiBBUk1PUl9TSEFQRVMubGVuZ3RoKV07XG4gICAgICAgIHRhcmdldC5hcm1vciA9IHNoYXBlO1xuICAgICAgICB0YXJnZXQuYXJtb3JIcCA9IDE7XG4gICAgICAgIHRhcmdldC5tdXRhdGVkUmVjZW50bHkgPSAxLjA7XG4gICAgICAgIHRoaXMuYWRkRmxvYXRpbmdUZXh0KHRhcmdldC5wYW5lbCwgdGFyZ2V0Lm54LCB0YXJnZXQubnkgLSAwLjA1LCAnTVVUQVRFRCEnLCBBUk1PUl9DT0xPUlNbc2hhcGVdKTtcbiAgICAgICAgdGhpcy5zcGF3bkJ1cnN0KHRhcmdldC5wYW5lbCwgdGFyZ2V0Lm54LCB0YXJnZXQubnksIEFSTU9SX0NPTE9SU1tzaGFwZV0sIDgsIHRydWUpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIEN5dG9raW5lIHN0b3JtIHdhdmUgc3Bhd25lciAoZHJpdmVuIGJ5IHdhdmUgaW50ZW5zaXR5ICsgdmlyYWwgbG9hZClcbiAgICBjb25zdCB2aXJhbENvdW50ID0gdGhpcy5wYXRob2dlbnMuZmlsdGVyKChwKSA9PiBwLmtpbmQgPT09ICd2aXJ1cycpLmxlbmd0aDtcbiAgICBjb25zdCByYXRlID0gdGhpcy53YXZlQ29uZmlnLmN5dG9raW5lUmF0ZSArIHZpcmFsQ291bnQgKiAwLjA4O1xuICAgIHRoaXMuY3l0b2tpbmVUaW1lciAtPSBkdCAqIHJhdGU7XG4gICAgaWYgKHRoaXMuY3l0b2tpbmVUaW1lciA8PSAwICYmIHRoaXMuY3l0b2tpbmVzLmxlbmd0aCA8IDcpIHtcbiAgICAgIHRoaXMuc3Bhd25DeXRva2luZVdhdmUoMC42NSArIE1hdGgucmFuZG9tKCkgKiAwLjU1KTtcbiAgICAgIHRoaXMuY3l0b2tpbmVUaW1lciA9IDMuMjtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGNyZWF0ZUJyZWFjaCgpOiB2b2lkIHtcbiAgICAvLyBTcHJlYWQgYnJlYWNoZXMgYWNyb3NzIHRoZSB1cHBlciBlcGl0aGVsaWFsIHdhbGwgb2YgUGFuZWwgMVxuICAgIGxldCBueCA9IDAuMTggKyBNYXRoLnJhbmRvbSgpICogMC42NDtcbiAgICBmb3IgKGxldCB0cmllcyA9IDA7IHRyaWVzIDwgNjsgdHJpZXMrKykge1xuICAgICAgY29uc3QgY2FuZGlkYXRlID0gMC4xNiArIE1hdGgucmFuZG9tKCkgKiAwLjY4O1xuICAgICAgaWYgKHRoaXMuYnJlYWNoZXMuZXZlcnkoKGIpID0+IE1hdGguYWJzKGIubnggLSBjYW5kaWRhdGUpID4gMC4xNikpIHtcbiAgICAgICAgbnggPSBjYW5kaWRhdGU7XG4gICAgICAgIGJyZWFrO1xuICAgICAgfVxuICAgIH1cbiAgICB0aGlzLmJyZWFjaGVzLnB1c2goe1xuICAgICAgaWQ6IHRoaXMubmV4dElkKyssXG4gICAgICBueCxcbiAgICAgIG55OiAwLjI5LFxuICAgICAgc2V2ZXJpdHk6IDAuNyArIE1hdGgucmFuZG9tKCkgKiAwLjMsXG4gICAgICBzZWFsUHJvZ3Jlc3M6IDAsXG4gICAgICBwdWxzZVBoYXNlOiBNYXRoLnJhbmRvbSgpICogTWF0aC5QSSAqIDIsXG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIHNwYXduV2F2ZVBhdGhvZ2VuKCk6IHZvaWQge1xuICAgIHRoaXMuc3Bhd25lZEluV2F2ZSsrO1xuICAgIGNvbnN0IGtpbmQgPSBNYXRoLnJhbmRvbSgpIDwgdGhpcy53YXZlQ29uZmlnLnZpcnVzUmF0aW8gPyAndmlydXMnIDogJ2JhY3RlcmlhJztcbiAgICBjb25zdCBicmVhY2ggPSB0aGlzLmJyZWFjaGVzLmxlbmd0aCA+IDBcbiAgICAgID8gdGhpcy5icmVhY2hlc1tNYXRoLmZsb29yKE1hdGgucmFuZG9tKCkgKiB0aGlzLmJyZWFjaGVzLmxlbmd0aCldXG4gICAgICA6IG51bGw7XG5cbiAgICBjb25zdCBueCA9IGJyZWFjaCA/IGJyZWFjaC5ueCArIChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDAuMDYgOiAwLjIgKyBNYXRoLnJhbmRvbSgpICogMC42O1xuICAgIGNvbnN0IG55ID0gYnJlYWNoID8gYnJlYWNoLm55ICsgMC4wNCA6IDAuMzI7XG5cbiAgICBjb25zdCBoYXNBcm1vciA9IE1hdGgucmFuZG9tKCkgPCB0aGlzLndhdmVDb25maWcuYXJtb3JDaGFuY2UgKiAwLjY1O1xuICAgIGNvbnN0IGFybW9yID0gaGFzQXJtb3IgPyBBUk1PUl9TSEFQRVNbTWF0aC5mbG9vcihNYXRoLnJhbmRvbSgpICogQVJNT1JfU0hBUEVTLmxlbmd0aCldIDogbnVsbDtcbiAgICBjb25zdCBtYXhIcCA9IGtpbmQgPT09ICdiYWN0ZXJpYScgPyAyLjQgOiAxLjk7XG5cbiAgICB0aGlzLnBhdGhvZ2Vucy5wdXNoKHtcbiAgICAgIGlkOiB0aGlzLm5leHRJZCsrLFxuICAgICAgcGFuZWw6ICdza2luJyxcbiAgICAgIGtpbmQsXG4gICAgICBueDogTWF0aC5tYXgoMC4xLCBNYXRoLm1pbigwLjksIG54KSksXG4gICAgICBueSxcbiAgICAgIHZ4OiAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiAwLjA4LFxuICAgICAgdnk6IDAuMDg1ICsgTWF0aC5yYW5kb20oKSAqIDAuMDQ1LFxuICAgICAgaHA6IG1heEhwLFxuICAgICAgbWF4SHAsXG4gICAgICByYWRpdXM6IGtpbmQgPT09ICdiYWN0ZXJpYScgPyAwLjAzNiA6IDAuMDMyLFxuICAgICAgdGFnZ2VkOiBmYWxzZSxcbiAgICAgIGFybW9yLFxuICAgICAgYXJtb3JIcDogYXJtb3IgPyAxIDogMCxcbiAgICAgIHdvYmJsZVBoYXNlOiBNYXRoLnJhbmRvbSgpICogTWF0aC5QSSAqIDIsXG4gICAgICBoaXRGbGFzaDogMCxcbiAgICAgIG11dGF0ZWRSZWNlbnRseTogMCxcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgc3Bhd25DeXRva2luZVdhdmUoaW50ZW5zaXR5OiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBhbmdsZSA9IE1hdGgucmFuZG9tKCkgKiBNYXRoLlBJICogMjtcbiAgICB0aGlzLmN5dG9raW5lcy5wdXNoKHtcbiAgICAgIGlkOiB0aGlzLm5leHRJZCsrLFxuICAgICAgbng6IDAuMTggKyBNYXRoLnJhbmRvbSgpICogMC42NCxcbiAgICAgIG55OiAwLjMgKyBNYXRoLnJhbmRvbSgpICogMC41NCxcbiAgICAgIHZ4OiBNYXRoLmNvcyhhbmdsZSkgKiAwLjA1NSxcbiAgICAgIHZ5OiBNYXRoLnNpbihhbmdsZSkgKiAwLjA1NSxcbiAgICAgIGludGVuc2l0eSxcbiAgICAgIHJhZGl1czogMC4wNDIgKyBpbnRlbnNpdHkgKiAwLjAxNCxcbiAgICAgIHBoYXNlOiBNYXRoLnJhbmRvbSgpICogTWF0aC5QSSAqIDIsXG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZUJyZWFjaGVzKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBmb3IgKGNvbnN0IGIgb2YgdGhpcy5icmVhY2hlcykge1xuICAgICAgYi5wdWxzZVBoYXNlICs9IGR0ICogNC4yO1xuICAgICAgLy8gT3BlbiBicmVhY2hlcyBzbG93bHkgd2VhciB0aXNzdWUgaW50ZWdyaXR5XG4gICAgICB0aGlzLmludGVncml0eSA9IE1hdGgubWF4KDAsIHRoaXMuaW50ZWdyaXR5IC0gMC4zMiAqIGIuc2V2ZXJpdHkgKiBkdCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVDb21wbGVtZW50UmluZ3MoZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGZvciAobGV0IGkgPSB0aGlzLmNvbXBsZW1lbnRSaW5ncy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3QgciA9IHRoaXMuY29tcGxlbWVudFJpbmdzW2ldO1xuICAgICAgci5yYWRpdXMgKz0gZHQgKiAwLjQyO1xuICAgICAgci5hbHBoYSA9IE1hdGgubWF4KDAsIDEgLSByLnJhZGl1cyAvIHIubWF4UmFkaXVzKTtcblxuICAgICAgLy8gVGFnIGFueSBwYXRob2dlbiBpbnNpZGUgdGhlIHNraW4gcGFuZWwgdG91Y2hlZCBieSB0aGUgY29tcGxlbWVudCByaW5nXG4gICAgICBmb3IgKGNvbnN0IHAgb2YgdGhpcy5wYXRob2dlbnMpIHtcbiAgICAgICAgaWYgKHAucGFuZWwgIT09ICdza2luJyB8fCBwLnRhZ2dlZCkgY29udGludWU7XG4gICAgICAgIGNvbnN0IGRpc3QgPSBNYXRoLmh5cG90KHAubnggLSByLm54LCBwLm55IC0gci5ueSk7XG4gICAgICAgIGlmIChkaXN0IDw9IHIucmFkaXVzICsgcC5yYWRpdXMpIHtcbiAgICAgICAgICBwLnRhZ2dlZCA9IHRydWU7XG4gICAgICAgICAgdGhpcy5zY29yZSArPSAxMDtcbiAgICAgICAgICB0aGlzLmFkZEZsb2F0aW5nVGV4dCgnc2tpbicsIHAubngsIHAubnkgLSAwLjA0LCAnQzNiIFRBRycsIENPTE9SUy5jeWFuKTtcbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICBpZiAoci5yYWRpdXMgPj0gci5tYXhSYWRpdXMpIHtcbiAgICAgICAgdGhpcy5jb21wbGVtZW50UmluZ3Muc3BsaWNlKGksIDEpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlUGF0aG9nZW5zKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBmb3IgKGxldCBpID0gdGhpcy5wYXRob2dlbnMubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IHAgPSB0aGlzLnBhdGhvZ2Vuc1tpXTtcbiAgICAgIHAud29iYmxlUGhhc2UgKz0gZHQgKiAocC5raW5kID09PSAndmlydXMnID8gNS4yIDogMy40KTtcbiAgICAgIGlmIChwLmhpdEZsYXNoID4gMCkgcC5oaXRGbGFzaCA9IE1hdGgubWF4KDAsIHAuaGl0Rmxhc2ggLSBkdCAqIDQpO1xuICAgICAgaWYgKHAubXV0YXRlZFJlY2VudGx5ID4gMCkgcC5tdXRhdGVkUmVjZW50bHkgPSBNYXRoLm1heCgwLCBwLm11dGF0ZWRSZWNlbnRseSAtIGR0ICogMS40KTtcblxuICAgICAgaWYgKHAucGFuZWwgPT09ICdza2luJykge1xuICAgICAgICBwLm54ICs9IHAudnggKiBkdCArIE1hdGguc2luKHAud29iYmxlUGhhc2UpICogMC4wMTUgKiBkdDtcbiAgICAgICAgcC5ueSArPSBwLnZ5ICogZHQ7XG4gICAgICAgIGlmIChwLm54IDwgMC4wOSB8fCBwLm54ID4gMC45MSkgcC52eCAqPSAtMTtcblxuICAgICAgICAvLyBNaWdyYXRlcyBmcm9tIFNraW4gYmFycmllciBpbnRvIEZyb250bGluZSBUYWN0aWNzIGJhdHRsZWZpZWxkXG4gICAgICAgIGlmIChwLm55ID4gMC45Mikge1xuICAgICAgICAgIHAucGFuZWwgPSAnZnJvbnRsaW5lJztcbiAgICAgICAgICBwLm54ID0gMC4wOCArIE1hdGgucmFuZG9tKCkgKiAwLjE0O1xuICAgICAgICAgIHAubnkgPSAwLjI4ICsgTWF0aC5yYW5kb20oKSAqIDAuNTY7XG4gICAgICAgICAgcC52eCA9IDAuMDQ1ICsgTWF0aC5yYW5kb20oKSAqIDAuMDU7XG4gICAgICAgICAgcC52eSA9IChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDAuMDY7XG4gICAgICAgIH1cbiAgICAgIH0gZWxzZSBpZiAocC5wYW5lbCA9PT0gJ2Zyb250bGluZScpIHtcbiAgICAgICAgcC5ueCArPSBwLnZ4ICogZHQgKyBNYXRoLmNvcyhwLndvYmJsZVBoYXNlKSAqIDAuMDE4ICogZHQ7XG4gICAgICAgIHAubnkgKz0gcC52eSAqIGR0ICsgTWF0aC5zaW4ocC53b2JibGVQaGFzZSAqIDAuOCkgKiAwLjAxOCAqIGR0O1xuXG4gICAgICAgIGlmIChwLm54IDwgMC4wOCkge1xuICAgICAgICAgIHAubnggPSAwLjA4O1xuICAgICAgICAgIHAudnggPSBNYXRoLmFicyhwLnZ4KTtcbiAgICAgICAgfSBlbHNlIGlmIChwLm54ID4gMC45Mikge1xuICAgICAgICAgIHAubnggPSAwLjkyO1xuICAgICAgICAgIHAudnggPSAtTWF0aC5hYnMocC52eCk7XG4gICAgICAgIH1cbiAgICAgICAgaWYgKHAubnkgPCAwLjI0KSB7XG4gICAgICAgICAgcC5ueSA9IDAuMjQ7XG4gICAgICAgICAgcC52eSA9IE1hdGguYWJzKHAudnkpO1xuICAgICAgICB9IGVsc2UgaWYgKHAubnkgPiAwLjkpIHtcbiAgICAgICAgICBwLm55ID0gMC45O1xuICAgICAgICAgIHAudnkgPSAtTWF0aC5hYnMocC52eSk7XG4gICAgICAgIH1cblxuICAgICAgICAvLyBBY3RpdmUgcGF0aG9nZW5zIGluIGZyb250bGluZSB0aXNzdWUgZGVhbCBzdGVhZHkgZGFtYWdlICYgcmFpc2UgbWlsZCBmZXZlclxuICAgICAgICBjb25zdCBkbWcgPSAocC5raW5kID09PSAndmlydXMnID8gMC41NSA6IDAuNDUpICogKHAuYXJtb3IgPyAxLjI1IDogMSk7XG4gICAgICAgIHRoaXMuaW50ZWdyaXR5ID0gTWF0aC5tYXgoMCwgdGhpcy5pbnRlZ3JpdHkgLSBkbWcgKiBkdCk7XG4gICAgICAgIHRoaXMuZmV2ZXIgPSBNYXRoLm1pbigxMDAsIHRoaXMuZmV2ZXIgKyAocC5raW5kID09PSAndmlydXMnID8gMC4zNSA6IDAuMikgKiBkdCk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVVbml0cyhkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgZm9yIChsZXQgaSA9IHRoaXMudW5pdHMubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IHUgPSB0aGlzLnVuaXRzW2ldO1xuICAgICAgdS5saWZlIC09IGR0O1xuICAgICAgdS5wdWxzZVBoYXNlICs9IGR0ICogNDtcbiAgICAgIGlmICh1LmFjdGlvbkNvb2xkb3duID4gMCkgdS5hY3Rpb25Db29sZG93biAtPSBkdDtcblxuICAgICAgaWYgKHUubGlmZSA8PSAwKSB7XG4gICAgICAgIHRoaXMudW5pdHMuc3BsaWNlKGksIDEpO1xuICAgICAgICBjb250aW51ZTtcbiAgICAgIH1cblxuICAgICAgLy8gTmVjcm90aWMgcGFuZWwgc3VwcHJlc3NlcyB1bml0cyBpbnNpZGUgaXRcbiAgICAgIGlmICh0aGlzLnBhbmVsc1t1LnBhbmVsXS5uZWNyb3NpcykgY29udGludWU7XG5cbiAgICAgIGlmICh1LnR5cGUgPT09ICdtYWNyb3BoYWdlJykge1xuICAgICAgICB0aGlzLnVwZGF0ZU1hY3JvcGhhZ2UodSwgZHQpO1xuICAgICAgfSBlbHNlIGlmICh1LnR5cGUgPT09ICduZXV0cm9waGlsJykge1xuICAgICAgICB0aGlzLnVwZGF0ZU5ldXRyb3BoaWwodSwgZHQpO1xuICAgICAgfSBlbHNlIGlmICh1LnR5cGUgPT09ICdhbnRpYm9keScpIHtcbiAgICAgICAgdGhpcy51cGRhdGVBbnRpYm9keSh1LCBkdCk7XG4gICAgICB9IGVsc2UgaWYgKHUudHlwZSA9PT0gJ3RyZWcnKSB7XG4gICAgICAgIHRoaXMudXBkYXRlVHJlZyh1LCBkdCk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVNYWNyb3BoYWdlKHU6IEltbXVuZVVuaXQsIGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICAvLyBTZWVrIG5lYXJlc3QgcGF0aG9nZW4gaW4gc2FtZSBwYW5lbCAocHJlZmVyIHRhZ2dlZCAmIHVuYXJtb3JlZClcbiAgICBsZXQgYmVzdDogUGF0aG9nZW4gfCBudWxsID0gbnVsbDtcbiAgICBsZXQgYmVzdFNjb3JlID0gSW5maW5pdHk7XG4gICAgZm9yIChjb25zdCBwIG9mIHRoaXMucGF0aG9nZW5zKSB7XG4gICAgICBpZiAocC5wYW5lbCAhPT0gdS5wYW5lbCkgY29udGludWU7XG4gICAgICBjb25zdCBkID0gTWF0aC5oeXBvdChwLm54IC0gdS5ueCwgcC5ueSAtIHUubnkpO1xuICAgICAgY29uc3Qgd2VpZ2h0ID0gKHAudGFnZ2VkID8gMC41NSA6IDEuMCkgKiAocC5hcm1vciA/IDIuMiA6IDEuMCk7XG4gICAgICBpZiAoZCAqIHdlaWdodCA8IGJlc3RTY29yZSkge1xuICAgICAgICBiZXN0U2NvcmUgPSBkICogd2VpZ2h0O1xuICAgICAgICBiZXN0ID0gcDtcbiAgICAgIH1cbiAgICB9XG5cbiAgICBpZiAoYmVzdCkge1xuICAgICAgY29uc3QgZHggPSBiZXN0Lm54IC0gdS5ueDtcbiAgICAgIGNvbnN0IGR5ID0gYmVzdC5ueSAtIHUubnk7XG4gICAgICBjb25zdCBkaXN0ID0gTWF0aC5oeXBvdChkeCwgZHkpIHx8IDAuMDAxO1xuICAgICAgY29uc3Qgc3BlZWQgPSAwLjIyO1xuICAgICAgdS5ueCArPSAoZHggLyBkaXN0KSAqIHNwZWVkICogZHQ7XG4gICAgICB1Lm55ICs9IChkeSAvIGRpc3QpICogc3BlZWQgKiBkdDtcblxuICAgICAgaWYgKGRpc3QgPCB1LnJhZGl1cyArIGJlc3QucmFkaXVzICsgMC4wMTUgJiYgdS5hY3Rpb25Db29sZG93biA8PSAwKSB7XG4gICAgICAgIGNvbnN0IGRtZyA9IGJlc3QuYXJtb3IgPyAwLjI4IDogYmVzdC50YWdnZWQgPyAyLjYgOiAxLjM1O1xuICAgICAgICBiZXN0LmhwIC09IGRtZztcbiAgICAgICAgYmVzdC5oaXRGbGFzaCA9IDE7XG4gICAgICAgIHUuYWN0aW9uQ29vbGRvd24gPSAwLjQyO1xuICAgICAgICBpZiAoYmVzdC5hcm1vcikge1xuICAgICAgICAgIHRoaXMuYWRkRmxvYXRpbmdUZXh0KHUucGFuZWwsIGJlc3QubngsIGJlc3QubnkgLSAwLjA0LCAnQVJNT1JFRCEnLCBBUk1PUl9DT0xPUlNbYmVzdC5hcm1vcl0pO1xuICAgICAgICB9IGVsc2UgaWYgKGJlc3QuaHAgPD0gMCkge1xuICAgICAgICAgIHRoaXMuZWxpbWluYXRlUGF0aG9nZW4oYmVzdCwgJ2VuZ3VsZicpO1xuICAgICAgICAgIHUuZW5ndWxmQ291bnQrKztcbiAgICAgICAgICB0aGlzLmludGVncml0eSA9IE1hdGgubWluKDEwMCwgdGhpcy5pbnRlZ3JpdHkgKyAwLjYpO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIGJpb0F1ZGlvLnBsYXlFbmd1bGYoKTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH0gZWxzZSB7XG4gICAgICAvLyBHZW50bGUgcGF0cm9sXG4gICAgICB1Lm54ICs9IE1hdGguY29zKHUucHVsc2VQaGFzZSAqIDAuNCkgKiAwLjAzICogZHQ7XG4gICAgICB1Lm55ICs9IE1hdGguc2luKHUucHVsc2VQaGFzZSAqIDAuMzUpICogMC4wMyAqIGR0O1xuICAgIH1cbiAgICB0aGlzLmNsYW1wVG9QYW5lbCh1KTtcbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlTmV1dHJvcGhpbCh1OiBJbW11bmVVbml0LCBkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgLy8gRmFzdCBodW50ZXIgdGhhdCByZWxlYXNlcyBhcmVhIE5FVCBidXJzdHNcbiAgICBsZXQgdGFyZ2V0OiBQYXRob2dlbiB8IG51bGwgPSBudWxsO1xuICAgIGxldCBtaW5EID0gSW5maW5pdHk7XG4gICAgZm9yIChjb25zdCBwIG9mIHRoaXMucGF0aG9nZW5zKSB7XG4gICAgICBpZiAocC5wYW5lbCAhPT0gdS5wYW5lbCkgY29udGludWU7XG4gICAgICBjb25zdCBkID0gTWF0aC5oeXBvdChwLm54IC0gdS5ueCwgcC5ueSAtIHUubnkpO1xuICAgICAgaWYgKGQgPCBtaW5EKSB7XG4gICAgICAgIG1pbkQgPSBkO1xuICAgICAgICB0YXJnZXQgPSBwO1xuICAgICAgfVxuICAgIH1cblxuICAgIGlmICh0YXJnZXQpIHtcbiAgICAgIGNvbnN0IGR4ID0gdGFyZ2V0Lm54IC0gdS5ueDtcbiAgICAgIGNvbnN0IGR5ID0gdGFyZ2V0Lm55IC0gdS5ueTtcbiAgICAgIGNvbnN0IGRpc3QgPSBNYXRoLmh5cG90KGR4LCBkeSkgfHwgMC4wMDE7XG4gICAgICB1Lm54ICs9IChkeCAvIGRpc3QpICogMC4zMSAqIGR0O1xuICAgICAgdS5ueSArPSAoZHkgLyBkaXN0KSAqIDAuMzEgKiBkdDtcblxuICAgICAgaWYgKGRpc3QgPCAwLjE0ICYmIHUuYWN0aW9uQ29vbGRvd24gPD0gMCkge1xuICAgICAgICAvLyBORVQgQnVyc3QhIENsZWFycyBjbHVzdGVyIGluIHJhZGl1cyAwLjE5XG4gICAgICAgIHUuYWN0aW9uQ29vbGRvd24gPSAxLjE1O1xuICAgICAgICBiaW9BdWRpby5wbGF5TmV1dHJvcGhpbEJ1cnN0KCk7XG4gICAgICAgIHRoaXMuc3Bhd25CdXJzdCh1LnBhbmVsLCB1Lm54LCB1Lm55LCBDT0xPUlMuYW1iZXIsIDE0LCB0cnVlKTtcblxuICAgICAgICBsZXQgaGl0cyA9IDA7XG4gICAgICAgIGZvciAobGV0IGogPSB0aGlzLnBhdGhvZ2Vucy5sZW5ndGggLSAxOyBqID49IDA7IGotLSkge1xuICAgICAgICAgIGNvbnN0IHAgPSB0aGlzLnBhdGhvZ2Vuc1tqXTtcbiAgICAgICAgICBpZiAocC5wYW5lbCAhPT0gdS5wYW5lbCkgY29udGludWU7XG4gICAgICAgICAgaWYgKE1hdGguaHlwb3QocC5ueCAtIHUubngsIHAubnkgLSB1Lm55KSA8PSAwLjE5KSB7XG4gICAgICAgICAgICBjb25zdCBkbWcgPSBwLmFybW9yID8gMC41NSA6IHAudGFnZ2VkID8gMy4yIDogMi4xO1xuICAgICAgICAgICAgcC5ocCAtPSBkbWc7XG4gICAgICAgICAgICBwLmhpdEZsYXNoID0gMTtcbiAgICAgICAgICAgIGhpdHMrKztcbiAgICAgICAgICAgIGlmIChwLmhwIDw9IDApIHtcbiAgICAgICAgICAgICAgdGhpcy5lbGltaW5hdGVQYXRob2dlbihwLCAnbmV0Jyk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICAgIGlmIChoaXRzID4gMCkge1xuICAgICAgICAgIC8vIE5FVCBidXJzdHMgcmFpc2UgbG9jYWwgaW5mbGFtbWF0aW9uIHNsaWdodGx5XG4gICAgICAgICAgdGhpcy5mZXZlciA9IE1hdGgubWluKDEwMCwgdGhpcy5mZXZlciArIDIuMik7XG4gICAgICAgICAgaWYgKE1hdGgucmFuZG9tKCkgPCAwLjQ1ICYmIHRoaXMuY3l0b2tpbmVzLmxlbmd0aCA8IDcpIHtcbiAgICAgICAgICAgIHRoaXMuc3Bhd25DeXRva2luZVdhdmUoMC44KTtcbiAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9IGVsc2Uge1xuICAgICAgdS5ueCArPSBNYXRoLnNpbih1LnB1bHNlUGhhc2UgKiAwLjYpICogMC4wNCAqIGR0O1xuICAgICAgdS5ueSArPSBNYXRoLmNvcyh1LnB1bHNlUGhhc2UgKiAwLjUpICogMC4wNCAqIGR0O1xuICAgIH1cbiAgICB0aGlzLmNsYW1wVG9QYW5lbCh1KTtcbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlQW50aWJvZHkodTogSW1tdW5lVW5pdCwgZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IG1hdGNoU2hhcGUgPSB1LmFybW9yTWF0Y2ggPz8gdGhpcy5zZWxlY3RlZEFybW9yO1xuXG4gICAgLy8gU2VlayBtYXRjaGluZyBhcm1vcmVkIHBhdGhvZ2VuIGZpcnN0LCBvdGhlcndpc2UgYW55IHBhdGhvZ2VuXG4gICAgbGV0IHRhcmdldDogUGF0aG9nZW4gfCBudWxsID0gbnVsbDtcbiAgICBsZXQgYmVzdFNjb3JlID0gSW5maW5pdHk7XG4gICAgZm9yIChjb25zdCBwIG9mIHRoaXMucGF0aG9nZW5zKSB7XG4gICAgICBpZiAocC5wYW5lbCAhPT0gdS5wYW5lbCkgY29udGludWU7XG4gICAgICBjb25zdCBkID0gTWF0aC5oeXBvdChwLm54IC0gdS5ueCwgcC5ueSAtIHUubnkpO1xuICAgICAgY29uc3QgcHJpb3JpdHkgPSBwLmFybW9yID09PSBtYXRjaFNoYXBlID8gMC4yIDogcC5hcm1vciA/IDEuNSA6IDAuOTtcbiAgICAgIGlmIChkICogcHJpb3JpdHkgPCBiZXN0U2NvcmUpIHtcbiAgICAgICAgYmVzdFNjb3JlID0gZCAqIHByaW9yaXR5O1xuICAgICAgICB0YXJnZXQgPSBwO1xuICAgICAgfVxuICAgIH1cblxuICAgIGlmICh0YXJnZXQpIHtcbiAgICAgIGNvbnN0IGR4ID0gdGFyZ2V0Lm54IC0gdS5ueDtcbiAgICAgIGNvbnN0IGR5ID0gdGFyZ2V0Lm55IC0gdS5ueTtcbiAgICAgIGNvbnN0IGRpc3QgPSBNYXRoLmh5cG90KGR4LCBkeSkgfHwgMC4wMDE7XG4gICAgICB1Lm54ICs9IChkeCAvIGRpc3QpICogMC4zOCAqIGR0O1xuICAgICAgdS5ueSArPSAoZHkgLyBkaXN0KSAqIDAuMzggKiBkdDtcblxuICAgICAgaWYgKGRpc3QgPCB1LnJhZGl1cyArIHRhcmdldC5yYWRpdXMgKyAwLjAyKSB7XG4gICAgICAgIGlmICh0YXJnZXQuYXJtb3IgJiYgdGFyZ2V0LmFybW9yID09PSBtYXRjaFNoYXBlKSB7XG4gICAgICAgICAgLy8gTUFUQ0hJTkcgQU5USUJPRFkgQVJNT1IgUElFUkNFISBOZW9uIGJpb2x1bWluZXNjZW50IHB1bHNlICsgZGVlcCBiYXNzIHRocnVtIVxuICAgICAgICAgIGNvbnN0IGFybW9yQ29sb3IgPSBBUk1PUl9DT0xPUlNbbWF0Y2hTaGFwZV07XG4gICAgICAgICAgdGFyZ2V0LmFybW9yID0gbnVsbDtcbiAgICAgICAgICB0YXJnZXQuYXJtb3JIcCA9IDA7XG4gICAgICAgICAgdGFyZ2V0LnRhZ2dlZCA9IHRydWU7XG4gICAgICAgICAgdGFyZ2V0LmhwIC09IDEuNDtcbiAgICAgICAgICB0YXJnZXQuaGl0Rmxhc2ggPSAxO1xuXG4gICAgICAgICAgLy8gVHJpZ2dlciBwYW5lbC13aWRlIG5lb24gYmlvbHVtaW5lc2NlbnQgcHVsc2UhXG4gICAgICAgICAgdGhpcy5wYW5lbHNbdS5wYW5lbF0uYmlvbHVtUHVsc2UgPSAxLjA7XG4gICAgICAgICAgdGhpcy5wYW5lbHNbdS5wYW5lbF0uYmlvbHVtQ29sb3IgPSBhcm1vckNvbG9yO1xuICAgICAgICAgIHRoaXMucGFuZWxzLmx5bXBoLmJpb2x1bVB1bHNlID0gMC44NTtcbiAgICAgICAgICB0aGlzLnBhbmVscy5seW1waC5iaW9sdW1Db2xvciA9IGFybW9yQ29sb3I7XG5cbiAgICAgICAgICBiaW9BdWRpby5wbGF5QXJtb3JQaWVyY2UoKTtcbiAgICAgICAgICB0aGlzLnNjb3JlICs9IDc1O1xuICAgICAgICAgIHRoaXMuYXRwID0gTWF0aC5taW4oMTAwLCB0aGlzLmF0cCArIDEwKTtcbiAgICAgICAgICB0aGlzLnNwYXduQnVyc3QodS5wYW5lbCwgdGFyZ2V0Lm54LCB0YXJnZXQubnksIGFybW9yQ29sb3IsIDIwLCB0cnVlKTtcbiAgICAgICAgICB0aGlzLmFkZEZsb2F0aW5nVGV4dCh1LnBhbmVsLCB0YXJnZXQubngsIHRhcmdldC5ueSAtIDAuMDUsICdBUk1PUiBQSUVSQ0VEISArNzUnLCBhcm1vckNvbG9yKTtcblxuICAgICAgICAgIGlmICh0YXJnZXQuaHAgPD0gMCkge1xuICAgICAgICAgICAgdGhpcy5lbGltaW5hdGVQYXRob2dlbih0YXJnZXQsICdhbnRpYm9keScpO1xuICAgICAgICAgIH1cbiAgICAgICAgICB1LmxpZmUgPSAwO1xuICAgICAgICB9IGVsc2UgaWYgKCF0YXJnZXQuYXJtb3IpIHtcbiAgICAgICAgICAvLyBOZXV0cmFsaXplIHVuYXJtb3JlZCB2aXJ1cy9iYWN0ZXJpYSBjbGVhbmx5XG4gICAgICAgICAgdGFyZ2V0LmhwIC09IHRhcmdldC5raW5kID09PSAndmlydXMnID8gMi40IDogMS41O1xuICAgICAgICAgIHRhcmdldC50YWdnZWQgPSB0cnVlO1xuICAgICAgICAgIHRhcmdldC5oaXRGbGFzaCA9IDE7XG4gICAgICAgICAgdGhpcy5zcGF3bkJ1cnN0KHUucGFuZWwsIHRhcmdldC5ueCwgdGFyZ2V0Lm55LCBDT0xPUlMubWFnZW50YSwgOCwgZmFsc2UpO1xuICAgICAgICAgIGlmICh0YXJnZXQuaHAgPD0gMCkge1xuICAgICAgICAgICAgdGhpcy5lbGltaW5hdGVQYXRob2dlbih0YXJnZXQsICdhbnRpYm9keScpO1xuICAgICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICBiaW9BdWRpby5wbGF5Q29tcGxlbWVudFBvcCgpO1xuICAgICAgICAgIH1cbiAgICAgICAgICB1LmxpZmUgPSAwO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIC8vIE1pc21hdGNoZWQgYXJtb3IgYm91bmNlcyBvZmYgd2l0aCBoaW50XG4gICAgICAgICAgdGhpcy5hZGRGbG9hdGluZ1RleHQodS5wYW5lbCwgdGFyZ2V0Lm54LCB0YXJnZXQubnkgLSAwLjA1LCAnTUFUQ0ggU0hBUEUgSU4gSFVCJywgQ09MT1JTLmNvcmFsKTtcbiAgICAgICAgICB1LmxpZmUgPSAwO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfSBlbHNlIHtcbiAgICAgIHUubnggKz0gTWF0aC5jb3ModS5wdWxzZVBoYXNlICogMC43KSAqIDAuMDUgKiBkdDtcbiAgICAgIHUubnkgKz0gTWF0aC5zaW4odS5wdWxzZVBoYXNlICogMC43KSAqIDAuMDUgKiBkdDtcbiAgICB9XG4gICAgdGhpcy5jbGFtcFRvUGFuZWwodSk7XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZVRyZWcodTogSW1tdW5lVW5pdCwgZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIC8vIENhbG0gZmV2ZXIgc3RlYWRpbHkgd2hpbGUgYWN0aXZlXG4gICAgdGhpcy5mZXZlciA9IE1hdGgubWF4KDgsIHRoaXMuZmV2ZXIgLSAyLjQgKiBkdCk7XG5cbiAgICAvLyBTZWVrIG5lYXJlc3QgY3l0b2tpbmUgd2F2ZSBpbiBUcmVnIHBhbmVsXG4gICAgaWYgKHUucGFuZWwgPT09ICd0cmVnJyAmJiB0aGlzLmN5dG9raW5lcy5sZW5ndGggPiAwKSB7XG4gICAgICBsZXQgYmVzdDogQ3l0b2tpbmVXYXZlIHwgbnVsbCA9IG51bGw7XG4gICAgICBsZXQgbWluRCA9IEluZmluaXR5O1xuICAgICAgZm9yIChjb25zdCBjIG9mIHRoaXMuY3l0b2tpbmVzKSB7XG4gICAgICAgIGNvbnN0IGQgPSBNYXRoLmh5cG90KGMubnggLSB1Lm54LCBjLm55IC0gdS5ueSk7XG4gICAgICAgIGlmIChkIDwgbWluRCkge1xuICAgICAgICAgIG1pbkQgPSBkO1xuICAgICAgICAgIGJlc3QgPSBjO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgICBpZiAoYmVzdCkge1xuICAgICAgICBjb25zdCBkeCA9IGJlc3QubnggLSB1Lm54O1xuICAgICAgICBjb25zdCBkeSA9IGJlc3QubnkgLSB1Lm55O1xuICAgICAgICBjb25zdCBkaXN0ID0gTWF0aC5oeXBvdChkeCwgZHkpIHx8IDAuMDAxO1xuICAgICAgICB1Lm54ICs9IChkeCAvIGRpc3QpICogMC4yNSAqIGR0O1xuICAgICAgICB1Lm55ICs9IChkeSAvIGRpc3QpICogMC4yNSAqIGR0O1xuXG4gICAgICAgIGlmIChkaXN0IDwgdS5yYWRpdXMgKyBiZXN0LnJhZGl1cyArIDAuMDI1ICYmIHUuYWN0aW9uQ29vbGRvd24gPD0gMCkge1xuICAgICAgICAgIGJlc3QuaW50ZW5zaXR5IC09IDAuNzU7XG4gICAgICAgICAgdS5hY3Rpb25Db29sZG93biA9IDAuNTU7XG4gICAgICAgICAgdGhpcy5mZXZlciA9IE1hdGgubWF4KDgsIHRoaXMuZmV2ZXIgLSA1LjUpO1xuICAgICAgICAgIHRoaXMuc3Bhd25CdXJzdCgndHJlZycsIGJlc3QubngsIGJlc3QubnksIENPTE9SUy5saW1lLCAxMCwgdHJ1ZSk7XG4gICAgICAgICAgYmlvQXVkaW8ucGxheVN0YWJpbGl6ZSgpO1xuXG4gICAgICAgICAgaWYgKGJlc3QuaW50ZW5zaXR5IDw9IDAuMTUpIHtcbiAgICAgICAgICAgIGNvbnN0IGlkeCA9IHRoaXMuY3l0b2tpbmVzLmluZGV4T2YoYmVzdCk7XG4gICAgICAgICAgICBpZiAoaWR4ID49IDApIHRoaXMuY3l0b2tpbmVzLnNwbGljZShpZHgsIDEpO1xuICAgICAgICAgICAgdGhpcy5zY29yZSArPSAzNTtcbiAgICAgICAgICAgIHRoaXMuYXRwID0gTWF0aC5taW4oMTAwLCB0aGlzLmF0cCArIDYpO1xuICAgICAgICAgICAgdGhpcy5hZGRGbG9hdGluZ1RleHQoJ3RyZWcnLCBiZXN0Lm54LCBiZXN0Lm55IC0gMC4wNCwgJ0NBTE1FRCArMzUnLCBDT0xPUlMubGltZSk7XG4gICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICB9XG4gICAgfSBlbHNlIHtcbiAgICAgIHUubnggKz0gTWF0aC5jb3ModS5wdWxzZVBoYXNlICogMC40NSkgKiAwLjAzICogZHQ7XG4gICAgICB1Lm55ICs9IE1hdGguc2luKHUucHVsc2VQaGFzZSAqIDAuNDUpICogMC4wMyAqIGR0O1xuICAgIH1cbiAgICB0aGlzLmNsYW1wVG9QYW5lbCh1KTtcbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlQ3l0b2tpbmVzKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBmb3IgKGNvbnN0IGMgb2YgdGhpcy5jeXRva2luZXMpIHtcbiAgICAgIGMucGhhc2UgKz0gZHQgKiA0LjU7XG4gICAgICBjLm54ICs9IGMudnggKiBkdDtcbiAgICAgIGMubnkgKz0gYy52eSAqIGR0O1xuICAgICAgaWYgKGMubnggPCAwLjEgfHwgYy5ueCA+IDAuOSkgYy52eCAqPSAtMTtcbiAgICAgIGlmIChjLm55IDwgMC4yNCB8fCBjLm55ID4gMC44OCkgYy52eSAqPSAtMTtcblxuICAgICAgLy8gQWN0aXZlIGN5dG9raW5lIHN0b3JtcyBwdXNoIGZldmVyIHVwd2FyZFxuICAgICAgdGhpcy5mZXZlciA9IE1hdGgubWluKDEwMCwgdGhpcy5mZXZlciArIDEuMDUgKiBjLmludGVuc2l0eSAqIGR0KTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZVN5c3RlbUhvbWVvc3Rhc2lzKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICAvLyBOYXR1cmFsIG1pbGQgZmV2ZXIgY29vbGluZyBpZiBubyBjeXRva2luZXMgZXhpc3RcbiAgICBpZiAodGhpcy5jeXRva2luZXMubGVuZ3RoID09PSAwKSB7XG4gICAgICB0aGlzLmZldmVyID0gTWF0aC5tYXgoMTIsIHRoaXMuZmV2ZXIgLSAxLjIgKiBkdCk7XG4gICAgfVxuXG4gICAgLy8gSGlnaCBmZXZlciBkYW1hZ2VzIHRpc3N1ZSBpbnRlZ3JpdHkgZGlyZWN0bHlcbiAgICBpZiAodGhpcy5mZXZlciA+IDc1KSB7XG4gICAgICB0aGlzLmludGVncml0eSA9IE1hdGgubWF4KDAsIHRoaXMuaW50ZWdyaXR5IC0gKCh0aGlzLmZldmVyIC0gNzApICogMC4wNzUpICogZHQpO1xuICAgIH1cblxuICAgIC8vIExvY2FsaXplZCBOZWNyb3NpcyB0cmlnZ2VyIHdoZW4gVGlzc3VlIEludGVncml0eSA8IDMwJSBPUiBGZXZlciA+IDc4JVxuICAgIHRoaXMubmVjcm9zaXNDb29sZG93biAtPSBkdDtcbiAgICBjb25zdCBpbkRhbmdlciA9IHRoaXMuaW50ZWdyaXR5IDwgMzAgfHwgdGhpcy5mZXZlciA+IDc4O1xuICAgIGlmIChpbkRhbmdlciAmJiB0aGlzLm5lY3Jvc2lzQ29vbGRvd24gPD0gMCkge1xuICAgICAgY29uc3QgY2FuZGlkYXRlT3JkZXI6IFBhbmVsSWRbXSA9XG4gICAgICAgIHRoaXMuZmV2ZXIgPiA3OFxuICAgICAgICAgID8gWydmcm9udGxpbmUnLCAnc2tpbicsICdseW1waCcsICd0cmVnJ11cbiAgICAgICAgICA6IFsnc2tpbicsICdmcm9udGxpbmUnLCAndHJlZycsICdseW1waCddO1xuICAgICAgY29uc3QgdGFyZ2V0ID0gY2FuZGlkYXRlT3JkZXIuZmluZCgoaWQpID0+ICF0aGlzLnBhbmVsc1tpZF0ubmVjcm9zaXMpO1xuICAgICAgaWYgKHRhcmdldCkge1xuICAgICAgICB0aGlzLnRyaWdnZXJOZWNyb3Npcyh0YXJnZXQpO1xuICAgICAgICB0aGlzLm5lY3Jvc2lzQ29vbGRvd24gPSA5LjA7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSB0cmlnZ2VyTmVjcm9zaXMocGFuZWw6IFBhbmVsSWQpOiB2b2lkIHtcbiAgICBjb25zdCBzdCA9IHRoaXMucGFuZWxzW3BhbmVsXTtcbiAgICBzdC5uZWNyb3NpcyA9IHRydWU7XG4gICAgc3QubmVjcm9zaXNUaW1lciA9IDA7XG4gICAgc3Quc3RhYmlsaXplUHJvZ3Jlc3MgPSAwO1xuICAgIHN0LmZsYXNoRGFuZ2VyID0gMTtcbiAgICBiaW9BdWRpby5wbGF5TmVjcm9zaXNBbGFybSgpO1xuICAgIGNvbnN0IGxhYmVsTWFwOiBSZWNvcmQ8UGFuZWxJZCwgc3RyaW5nPiA9IHtcbiAgICAgIHNraW46ICdTS0lOIEJBUlJJRVInLFxuICAgICAgZnJvbnRsaW5lOiAnRlJPTlRMSU5FIFRJU1NVRScsXG4gICAgICBseW1waDogJ0xZTVBIIE5PREUnLFxuICAgICAgdHJlZzogJ1RSRUcgQ0hBTUJFUicsXG4gICAgfTtcbiAgICB0aGlzLmNhbGxiYWNrcy5vbkJhbm5lcihgTkVDUk9TSVMgTE9DS0RPV04gXHUyMDE0ICR7bGFiZWxNYXBbcGFuZWxdfSEgVEFQIFRPIENMRUFSYCwgdHJ1ZSk7XG4gIH1cblxuICBwcml2YXRlIGNsZWFyTmVjcm9zaXMocGFuZWw6IFBhbmVsSWQpOiB2b2lkIHtcbiAgICBjb25zdCBzdCA9IHRoaXMucGFuZWxzW3BhbmVsXTtcbiAgICBzdC5uZWNyb3NpcyA9IGZhbHNlO1xuICAgIHN0LnN0YWJpbGl6ZVByb2dyZXNzID0gMDtcbiAgICBzdC5iaW9sdW1QdWxzZSA9IDAuODtcbiAgICBzdC5iaW9sdW1Db2xvciA9IENPTE9SUy5saW1lO1xuICAgIHRoaXMuaW50ZWdyaXR5ID0gTWF0aC5taW4oMTAwLCB0aGlzLmludGVncml0eSArIDgpO1xuICAgIHRoaXMuZmV2ZXIgPSBNYXRoLm1heCgxMiwgdGhpcy5mZXZlciAtIDgpO1xuICAgIHRoaXMuc2NvcmUgKz0gNjA7XG4gICAgYmlvQXVkaW8ucGxheVN0YWJpbGl6ZSgpO1xuICAgIHRoaXMuYWRkRmxvYXRpbmdUZXh0KHBhbmVsLCAwLjUsIDAuNSwgJ1BBTkVMIFNUQUJJTElaRUQhJywgQ09MT1JTLmxpbWUpO1xuICB9XG5cbiAgcHJpdmF0ZSBlbGltaW5hdGVQYXRob2dlbihwOiBQYXRob2dlbiwgc291cmNlOiAnZW5ndWxmJyB8ICduZXQnIHwgJ2FudGlib2R5Jyk6IHZvaWQge1xuICAgIGNvbnN0IGlkeCA9IHRoaXMucGF0aG9nZW5zLmluZGV4T2YocCk7XG4gICAgaWYgKGlkeCA+PSAwKSB0aGlzLnBhdGhvZ2Vucy5zcGxpY2UoaWR4LCAxKTtcbiAgICB0aGlzLmNsZWFyZWRJbldhdmUrKztcbiAgICBjb25zdCBwdHMgPSBwLmtpbmQgPT09ICd2aXJ1cycgPyA0NSA6IDMwO1xuICAgIHRoaXMuc2NvcmUgKz0gcHRzO1xuICAgIHRoaXMuYXRwID0gTWF0aC5taW4oMTAwLCB0aGlzLmF0cCArIDQuNSk7XG4gICAgY29uc3QgY29sb3IgPSBzb3VyY2UgPT09ICdlbmd1bGYnID8gQ09MT1JTLmN5YW4gOiBzb3VyY2UgPT09ICduZXQnID8gQ09MT1JTLmFtYmVyIDogQ09MT1JTLm1hZ2VudGE7XG4gICAgdGhpcy5zcGF3bkJ1cnN0KHAucGFuZWwsIHAubngsIHAubnksIGNvbG9yLCAxMCwgZmFsc2UpO1xuICAgIGlmIChzb3VyY2UgPT09ICdlbmd1bGYnKSB7XG4gICAgICBiaW9BdWRpby5wbGF5RW5ndWxmKCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBjaGVja1dhdmVBbmRFbmRTdGF0ZSgpOiB2b2lkIHtcbiAgICBjb25zdCBhbGxOZWNyb3RpYyA9IChPYmplY3Qua2V5cyh0aGlzLnBhbmVscykgYXMgUGFuZWxJZFtdKS5ldmVyeSgoaWQpID0+IHRoaXMucGFuZWxzW2lkXS5uZWNyb3Npcyk7XG4gICAgaWYgKHRoaXMuaW50ZWdyaXR5IDw9IDAgfHwgYWxsTmVjcm90aWMpIHtcbiAgICAgIHRoaXMuaW50ZWdyaXR5ID0gMDtcbiAgICAgIHRoaXMuc2NyZWVuID0gJ2dhbWVvdmVyJztcbiAgICAgIHRoaXMuYmVzdFNjb3JlID0gTWF0aC5tYXgodGhpcy5iZXN0U2NvcmUsIHRoaXMuc2NvcmUpO1xuICAgICAgdGhpcy5jYWxsYmFja3Mub25HYW1lT3ZlcigpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGlmIChcbiAgICAgIHRoaXMud2F2ZVRyYW5zaXRpb25UaW1lciA8PSAwICYmXG4gICAgICB0aGlzLnNwYXduZWRJbldhdmUgPj0gdGhpcy53YXZlQ29uZmlnLnRvdGFsU3Bhd25zICYmXG4gICAgICB0aGlzLnBhdGhvZ2Vucy5sZW5ndGggPT09IDBcbiAgICApIHtcbiAgICAgIHRoaXMuc2NvcmUgKz0gMTUwICsgdGhpcy53YXZlICogNTA7XG4gICAgICB0aGlzLmludGVncml0eSA9IE1hdGgubWluKDEwMCwgdGhpcy5pbnRlZ3JpdHkgKyAxMik7XG4gICAgICB0aGlzLmZldmVyID0gTWF0aC5tYXgoMTQsIHRoaXMuZmV2ZXIgLSAxNik7XG4gICAgICB0aGlzLmF0cCA9IDEwMDtcbiAgICAgIGJpb0F1ZGlvLnBsYXlXYXZlQ2xlYXIoKTtcbiAgICAgIHRoaXMuY2FsbGJhY2tzLm9uV2F2ZUNsZWFyKHRoaXMud2F2ZSk7XG5cbiAgICAgIGlmICghdGhpcy5lbmRsZXNzICYmIHRoaXMud2F2ZSA+PSA1KSB7XG4gICAgICAgIHRoaXMuc2NyZWVuID0gJ3ZpY3RvcnknO1xuICAgICAgICB0aGlzLmJlc3RTY29yZSA9IE1hdGgubWF4KHRoaXMuYmVzdFNjb3JlLCB0aGlzLnNjb3JlKTtcbiAgICAgICAgdGhpcy5jYWxsYmFja3Mub25WaWN0b3J5KCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLndhdmVUcmFuc2l0aW9uVGltZXIgPSAyLjI7XG4gICAgICAgIHRoaXMuY2FsbGJhY2tzLm9uQmFubmVyKGBXYXZlICR7dGhpcy53YXZlfSBDbGVhcmVkISBQcmVwYXJpbmcgV2F2ZSAke3RoaXMud2F2ZSArIDF9Li4uYCk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVQYXJ0aWNsZXNBbmRUZXh0KGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBmb3IgKGxldCBpID0gdGhpcy5wYXJ0aWNsZXMubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IHB0ID0gdGhpcy5wYXJ0aWNsZXNbaV07XG4gICAgICBwdC5saWZlIC09IGR0O1xuICAgICAgaWYgKHB0LmxpZmUgPD0gMCkge1xuICAgICAgICB0aGlzLnBhcnRpY2xlcy5zcGxpY2UoaSwgMSk7XG4gICAgICAgIGNvbnRpbnVlO1xuICAgICAgfVxuICAgICAgcHQubnggKz0gcHQudnggKiBkdDtcbiAgICAgIHB0Lm55ICs9IHB0LnZ5ICogZHQ7XG4gICAgICBwdC52eCAqPSAwLjk2O1xuICAgICAgcHQudnkgKj0gMC45NjtcbiAgICB9XG5cbiAgICBmb3IgKGxldCBpID0gdGhpcy5mbG9hdGluZ1RleHRzLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCBmdCA9IHRoaXMuZmxvYXRpbmdUZXh0c1tpXTtcbiAgICAgIGZ0LmxpZmUgLT0gZHQ7XG4gICAgICBmdC5ueSAtPSAwLjA1NSAqIGR0O1xuICAgICAgaWYgKGZ0LmxpZmUgPD0gMCkge1xuICAgICAgICB0aGlzLmZsb2F0aW5nVGV4dHMuc3BsaWNlKGksIDEpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIC8vIC0tLSBQTEFZRVIgQUNUSU9OUyAtLS1cblxuICBwdWJsaWMgaGFuZGxlVGFwKHBhbmVsOiBQYW5lbElkLCBueDogbnVtYmVyLCBueTogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcblxuICAgIC8vIDEpIElmIHBhbmVsIGlzIGluIExvY2FsaXplZCBOZWNyb3NpcyAtPiBwdW1wIHN0YWJpbGl6YXRpb24gcHJvZ3Jlc3MhXG4gICAgaWYgKHRoaXMucGFuZWxzW3BhbmVsXS5uZWNyb3Npcykge1xuICAgICAgdGhpcy5wdW1wTmVjcm9zaXNTdGFiaWxpemF0aW9uKHBhbmVsLCBueCwgbnksIDAuMzQpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIC8vIDIpIFBhbmVsIDEgKFNraW4gJiBDb21wbGVtZW50KTogc2VhbCBuZWFyYnkgYnJlYWNoIG9yIHB1bHNlIGNvbXBsZW1lbnQgcmluZ1xuICAgIGlmIChwYW5lbCA9PT0gJ3NraW4nKSB7XG4gICAgICBjb25zdCBoaXRCcmVhY2ggPSB0aGlzLmJyZWFjaGVzLmZpbmQoKGIpID0+IE1hdGguaHlwb3QoYi5ueCAtIG54LCBiLm55IC0gbnkpIDwgMC4xNCk7XG4gICAgICBpZiAoaGl0QnJlYWNoKSB7XG4gICAgICAgIHRoaXMuc2VhbEJyZWFjaChoaXRCcmVhY2gpO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICAvLyBUcmlnZ2VyIGNvbXBsZW1lbnQgY2FzY2FkZSByaW5nIG9uIHRhcCBpbiBTa2luIHBhbmVsXG4gICAgICB0aGlzLnRyaWdnZXJDb21wbGVtZW50Q2FzY2FkZShueCwgbnkpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIC8vIDMpIFBhbmVsIDMgKEx5bXBoIE5vZGUgSHViKTogY2hlY2sgaWYgdGFwcGluZyBvbmUgb2YgdGhlIDMgZ2VvbWV0cmljIGFybW9yIHJlY2lwZSBodWJzXG4gICAgaWYgKHBhbmVsID09PSAnbHltcGgnKSB7XG4gICAgICBjb25zdCBub2RlUG9zaXRpb25zOiB7IHNoYXBlOiBBcm1vclNoYXBlOyB4OiBudW1iZXI7IHk6IG51bWJlciB9W10gPSBbXG4gICAgICAgIHsgc2hhcGU6ICd0cmlhbmdsZScsIHg6IDAuMjQsIHk6IDAuNjIgfSxcbiAgICAgICAgeyBzaGFwZTogJ2NpcmNsZScsIHg6IDAuNSwgeTogMC42MiB9LFxuICAgICAgICB7IHNoYXBlOiAnZGlhbW9uZCcsIHg6IDAuNzYsIHk6IDAuNjIgfSxcbiAgICAgIF07XG4gICAgICBmb3IgKGNvbnN0IG5vZGUgb2Ygbm9kZVBvc2l0aW9ucykge1xuICAgICAgICBpZiAoTWF0aC5oeXBvdChub2RlLnggLSBueCwgbm9kZS55IC0gbnkpIDwgMC4xNSkge1xuICAgICAgICAgIHRoaXMuc2VsZWN0QXJtb3JBbmREaXNwYXRjaChub2RlLnNoYXBlKTtcbiAgICAgICAgICByZXR1cm47XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICAgIC8vIE90aGVyd2lzZSBkZXBsb3kgYW50aWJvZHkgdm9sbGV5IHVzaW5nIGN1cnJlbnRseSBzZWxlY3RlZCBhcm1vclxuICAgICAgdGhpcy5zZWxlY3RBcm1vckFuZERpc3BhdGNoKHRoaXMuc2VsZWN0ZWRBcm1vcik7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgLy8gNCkgUGFuZWwgNCAoVHJlZyBTdG9ybSBDb250cm9sKTogdGFwcGluZyBhIGN5dG9raW5lIHdhdmUgY29vbHMgaXQgb3IgZGVwbG95cyBUcmVnXG4gICAgaWYgKHBhbmVsID09PSAndHJlZycpIHtcbiAgICAgIGNvbnN0IGhpdEN5dG8gPSB0aGlzLmN5dG9raW5lcy5maW5kKChjKSA9PiBNYXRoLmh5cG90KGMubnggLSBueCwgYy5ueSAtIG55KSA8IDAuMTMpO1xuICAgICAgaWYgKGhpdEN5dG8pIHtcbiAgICAgICAgdGhpcy5kZXBsb3lVbml0KCd0cmVnJywgJ3RyZWcnLCBueCwgbnkpO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICB0aGlzLmRlcGxveVVuaXQodGhpcy5zZWxlY3RlZFVuaXQgPT09ICd0cmVnJyA/ICd0cmVnJyA6ICd0cmVnJywgJ3RyZWcnLCBueCwgbnkpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIC8vIDUpIFBhbmVsIDIgKEZyb250bGluZSk6IGRlcGxveSBjdXJyZW50bHkgc2VsZWN0ZWQgdW5pdFxuICAgIHRoaXMuZGVwbG95VW5pdCh0aGlzLnNlbGVjdGVkVW5pdCwgcGFuZWwsIG54LCBueSk7XG4gIH1cblxuICBwdWJsaWMgaGFuZGxlR2VzdHVyZShwYW5lbDogUGFuZWxJZCwgdW5pdDogVW5pdFR5cGUsIG54OiBudW1iZXIsIG55OiBudW1iZXIsIGxhYmVsOiBzdHJpbmcpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuXG4gICAgLy8gRHJhd2luZyBvbiBhIG5lY3JvdGljIHBhbmVsIHB1bXBzIGV4dHJhIHN0YWJpbGl6YXRpb25cbiAgICBpZiAodGhpcy5wYW5lbHNbcGFuZWxdLm5lY3Jvc2lzKSB7XG4gICAgICB0aGlzLnB1bXBOZWNyb3Npc1N0YWJpbGl6YXRpb24ocGFuZWwsIG54LCBueSwgMC41Mik7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgdGhpcy5zZWxlY3RlZFVuaXQgPSB1bml0O1xuXG4gICAgLy8gSWYgcGxheWVyIGRyYXdzIGEgVHJlZyB3YXZlIGFueXdoZXJlLCByb3V0ZSBpdCB0byBUcmVnIGNoYW1iZXIgaWYgZHJhd24gb24gVHJlZyBvciBjb29sIGdsb2JhbGx5XG4gICAgaWYgKHVuaXQgPT09ICd0cmVnJykge1xuICAgICAgY29uc3QgdGFyZ2V0UGFuZWw6IFBhbmVsSWQgPSBwYW5lbCA9PT0gJ3RyZWcnID8gJ3RyZWcnIDogJ3RyZWcnO1xuICAgICAgdGhpcy5kZXBsb3lVbml0KCd0cmVnJywgdGFyZ2V0UGFuZWwsIHBhbmVsID09PSAndHJlZycgPyBueCA6IDAuMyArIE1hdGgucmFuZG9tKCkgKiAwLjQsIHBhbmVsID09PSAndHJlZycgPyBueSA6IDAuNTYsIGxhYmVsKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICAvLyBJZiBwbGF5ZXIgZHJhd3MgYW4gQW50aWJvZHkgdHJpYW5nbGUgb24gTHltcGggTm9kZSwgZGlzcGF0Y2ggdm9sbGV5IHRvIEZyb250bGluZVxuICAgIGlmICh1bml0ID09PSAnYW50aWJvZHknICYmIHBhbmVsID09PSAnbHltcGgnKSB7XG4gICAgICB0aGlzLnNlbGVjdEFybW9yQW5kRGlzcGF0Y2godGhpcy5zZWxlY3RlZEFybW9yKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICAvLyBJZiBwbGF5ZXIgZHJhd3MgQ2lyY2xlIG92ZXIgYSBTa2luIGJyZWFjaCwgc2VhbCBpdCArIHNwYXduIG1hY3JvcGhhZ2VcbiAgICBpZiAodW5pdCA9PT0gJ21hY3JvcGhhZ2UnICYmIHBhbmVsID09PSAnc2tpbicpIHtcbiAgICAgIGNvbnN0IGhpdEJyZWFjaCA9IHRoaXMuYnJlYWNoZXMuZmluZCgoYikgPT4gTWF0aC5oeXBvdChiLm54IC0gbngsIGIubnkgLSBueSkgPCAwLjE4KTtcbiAgICAgIGlmIChoaXRCcmVhY2gpIHtcbiAgICAgICAgdGhpcy5zZWFsQnJlYWNoKGhpdEJyZWFjaCk7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBEZWZhdWx0OiBkZXBsb3kgdW5pdCByaWdodCBpbiB0aGUgcGFuZWwgZHJhd24gKG9yIEZyb250bGluZSBpZiBkcmF3biBvbiBMeW1waC9UcmVnKVxuICAgIGNvbnN0IGRlcGxveVBhbmVsOiBQYW5lbElkID0gcGFuZWwgPT09ICdseW1waCcgfHwgcGFuZWwgPT09ICd0cmVnJyA/ICdmcm9udGxpbmUnIDogcGFuZWw7XG4gICAgY29uc3QgZHggPSBkZXBsb3lQYW5lbCA9PT0gcGFuZWwgPyBueCA6IDAuMyArIE1hdGgucmFuZG9tKCkgKiAwLjQ7XG4gICAgY29uc3QgZHkgPSBkZXBsb3lQYW5lbCA9PT0gcGFuZWwgPyBueSA6IDAuNCArIE1hdGgucmFuZG9tKCkgKiAwLjM1O1xuICAgIHRoaXMuZGVwbG95VW5pdCh1bml0LCBkZXBsb3lQYW5lbCwgZHgsIGR5LCBsYWJlbCk7XG4gIH1cblxuICBwdWJsaWMgc2VsZWN0QXJtb3JBbmREaXNwYXRjaChzaGFwZTogQXJtb3JTaGFwZSk6IHZvaWQge1xuICAgIHRoaXMuc2VsZWN0ZWRBcm1vciA9IHNoYXBlO1xuICAgIHRoaXMuc2VsZWN0ZWRVbml0ID0gJ2FudGlib2R5JztcbiAgICBiaW9BdWRpby5wbGF5VWlDbGljaygpO1xuXG4gICAgLy8gU3ludGhlc2l6ZSAmIGRpc3BhdGNoIG1hdGNoaW5nIGFudGlib2R5IHRvIEZyb250bGluZSAob3IgU2tpbiBpZiBhcm1vcmVkIHBhdGhvZ2VuIGlzIHRoZXJlKVxuICAgIGNvbnN0IGFybW9yZWRJblNraW4gPSB0aGlzLnBhdGhvZ2Vucy5zb21lKChwKSA9PiBwLnBhbmVsID09PSAnc2tpbicgJiYgcC5hcm1vciA9PT0gc2hhcGUpO1xuICAgIGNvbnN0IHRhcmdldFBhbmVsOiBQYW5lbElkID0gYXJtb3JlZEluU2tpbiA/ICdza2luJyA6ICdmcm9udGxpbmUnO1xuICAgIGNvbnN0IGRlcGxveWVkID0gdGhpcy5kZXBsb3lVbml0KFxuICAgICAgJ2FudGlib2R5JyxcbiAgICAgIHRhcmdldFBhbmVsLFxuICAgICAgMC4yMiArIE1hdGgucmFuZG9tKCkgKiAwLjU2LFxuICAgICAgMC40MiArIE1hdGgucmFuZG9tKCkgKiAwLjMyLFxuICAgICAgYEFiICR7c2hhcGUudG9VcHBlckNhc2UoKX1gLFxuICAgICk7XG4gICAgaWYgKGRlcGxveWVkKSB7XG4gICAgICB0aGlzLnBhbmVscy5seW1waC5iaW9sdW1QdWxzZSA9IDAuNTU7XG4gICAgICB0aGlzLnBhbmVscy5seW1waC5iaW9sdW1Db2xvciA9IEFSTU9SX0NPTE9SU1tzaGFwZV07XG4gICAgICB0aGlzLnNwYXduQnVyc3QoJ2x5bXBoJywgc2hhcGUgPT09ICd0cmlhbmdsZScgPyAwLjI0IDogc2hhcGUgPT09ICdjaXJjbGUnID8gMC41IDogMC43NiwgMC42MiwgQVJNT1JfQ09MT1JTW3NoYXBlXSwgMTAsIHRydWUpO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBkZXBsb3lVbml0KFxuICAgIHR5cGU6IFVuaXRUeXBlLFxuICAgIHBhbmVsOiBQYW5lbElkLFxuICAgIG54OiBudW1iZXIsXG4gICAgbnk6IG51bWJlcixcbiAgICBjYWxsb3V0Pzogc3RyaW5nLFxuICApOiBib29sZWFuIHtcbiAgICBpZiAodGhpcy5wYW5lbHNbcGFuZWxdLm5lY3Jvc2lzKSB7XG4gICAgICB0aGlzLnB1bXBOZWNyb3Npc1N0YWJpbGl6YXRpb24ocGFuZWwsIG54LCBueSwgMC4zNSk7XG4gICAgICByZXR1cm4gZmFsc2U7XG4gICAgfVxuXG4gICAgY29uc3QgY2ZnID0gVU5JVF9DT05GSUdbdHlwZV07XG4gICAgaWYgKHRoaXMudW5pdENvb2xkb3duc1t0eXBlXSA+IDApIHJldHVybiBmYWxzZTtcbiAgICBpZiAodGhpcy5hdHAgPCBjZmcuY29zdCkge1xuICAgICAgdGhpcy5hZGRGbG9hdGluZ1RleHQocGFuZWwsIG54LCBueSwgJ0xPVyBBVFAnLCBDT0xPUlMuY29yYWwpO1xuICAgICAgcmV0dXJuIGZhbHNlO1xuICAgIH1cblxuICAgIHRoaXMuYXRwIC09IGNmZy5jb3N0O1xuICAgIHRoaXMudW5pdENvb2xkb3duc1t0eXBlXSA9IGNmZy5jb29sZG93bjtcbiAgICB0aGlzLmZldmVyID0gTWF0aC5tYXgoOCwgTWF0aC5taW4oMTAwLCB0aGlzLmZldmVyICsgY2ZnLmZldmVyRGVsdGEpKTtcblxuICAgIGlmICh0eXBlID09PSAnbmV1dHJvcGhpbCcgJiYgdGhpcy5jeXRva2luZXMubGVuZ3RoIDwgNykge1xuICAgICAgdGhpcy5zcGF3bkN5dG9raW5lV2F2ZSgwLjk1KTtcbiAgICB9XG5cbiAgICB0aGlzLnNwYXduVW5pdEludGVybmFsKHBhbmVsLCB0eXBlLCBueCwgbnkpO1xuICAgIGJpb0F1ZGlvLnBsYXlVbml0U3VtbW9uKHR5cGUpO1xuICAgIHRoaXMuc3Bhd25CdXJzdChwYW5lbCwgbngsIG55LCBjZmcuY29sb3IsIDEyLCB0cnVlKTtcbiAgICB0aGlzLmFkZEZsb2F0aW5nVGV4dChwYW5lbCwgbngsIG55IC0gMC4wNSwgY2FsbG91dCA/PyBjZmcubmFtZS50b1VwcGVyQ2FzZSgpLCBjZmcuY29sb3IpO1xuICAgIHJldHVybiB0cnVlO1xuICB9XG5cbiAgcHJpdmF0ZSBzcGF3blVuaXRJbnRlcm5hbChwYW5lbDogUGFuZWxJZCwgdHlwZTogVW5pdFR5cGUsIG54OiBudW1iZXIsIG55OiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBjZmcgPSBVTklUX0NPTkZJR1t0eXBlXTtcbiAgICBjb25zdCByYWRpdXNNYXA6IFJlY29yZDxVbml0VHlwZSwgbnVtYmVyPiA9IHtcbiAgICAgIG1hY3JvcGhhZ2U6IDAuMDU2LFxuICAgICAgbmV1dHJvcGhpbDogMC4wNDQsXG4gICAgICBhbnRpYm9keTogMC4wMzQsXG4gICAgICB0cmVnOiAwLjA0OCxcbiAgICB9O1xuXG4gICAgY29uc3QgY291bnQgPSB0eXBlID09PSAnYW50aWJvZHknID8gMiA6IDE7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBjb3VudDsgaSsrKSB7XG4gICAgICB0aGlzLnVuaXRzLnB1c2goe1xuICAgICAgICBpZDogdGhpcy5uZXh0SWQrKyxcbiAgICAgICAgcGFuZWwsXG4gICAgICAgIHR5cGUsXG4gICAgICAgIG54OiBNYXRoLm1heCgwLjEsIE1hdGgubWluKDAuOSwgbnggKyAoaSA9PT0gMSA/IDAuMDUgOiAwKSkpLFxuICAgICAgICBueTogTWF0aC5tYXgoMC4yNCwgTWF0aC5taW4oMC44OCwgbnkgKyAoaSA9PT0gMSA/IC0wLjA0IDogMCkpKSxcbiAgICAgICAgdng6IDAsXG4gICAgICAgIHZ5OiAwLFxuICAgICAgICBsaWZlOiBjZmcubGlmZSxcbiAgICAgICAgbWF4TGlmZTogY2ZnLmxpZmUsXG4gICAgICAgIHJhZGl1czogcmFkaXVzTWFwW3R5cGVdLFxuICAgICAgICBhY3Rpb25Db29sZG93bjogMC4xMixcbiAgICAgICAgYXJtb3JNYXRjaDogdHlwZSA9PT0gJ2FudGlib2R5JyA/IHRoaXMuc2VsZWN0ZWRBcm1vciA6IHVuZGVmaW5lZCxcbiAgICAgICAgcHVsc2VQaGFzZTogTWF0aC5yYW5kb20oKSAqIE1hdGguUEkgKiAyLFxuICAgICAgICBlbmd1bGZDb3VudDogMCxcbiAgICAgIH0pO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgc2VhbEJyZWFjaChicmVhY2g6IFNraW5CcmVhY2gpOiB2b2lkIHtcbiAgICBjb25zdCBpZHggPSB0aGlzLmJyZWFjaGVzLmluZGV4T2YoYnJlYWNoKTtcbiAgICBpZiAoaWR4ID49IDApIHRoaXMuYnJlYWNoZXMuc3BsaWNlKGlkeCwgMSk7XG4gICAgdGhpcy5zY29yZSArPSA0MDtcbiAgICB0aGlzLmF0cCA9IE1hdGgubWluKDEwMCwgdGhpcy5hdHAgKyAxMCk7XG4gICAgdGhpcy5pbnRlZ3JpdHkgPSBNYXRoLm1pbigxMDAsIHRoaXMuaW50ZWdyaXR5ICsgMi41KTtcbiAgICB0aGlzLnRyaWdnZXJDb21wbGVtZW50Q2FzY2FkZShicmVhY2gubngsIGJyZWFjaC5ueSArIDAuMDUpO1xuICAgIHRoaXMuYWRkRmxvYXRpbmdUZXh0KCdza2luJywgYnJlYWNoLm54LCBicmVhY2gubnkgKyAwLjA2LCAnQlJFQUNIIFNFQUxFRCEgKzQwJywgQ09MT1JTLmxpbWUpO1xuICB9XG5cbiAgcHJpdmF0ZSB0cmlnZ2VyQ29tcGxlbWVudENhc2NhZGUobng6IG51bWJlciwgbnk6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMuY29tcGxlbWVudFJpbmdzLnB1c2goe1xuICAgICAgaWQ6IHRoaXMubmV4dElkKyssXG4gICAgICBueCxcbiAgICAgIG55OiBNYXRoLm1heCgwLjI4LCBueSksXG4gICAgICByYWRpdXM6IDAuMDMsXG4gICAgICBtYXhSYWRpdXM6IDAuMzQsXG4gICAgICBhbHBoYTogMSxcbiAgICB9KTtcbiAgICBiaW9BdWRpby5wbGF5Q29tcGxlbWVudFBvcCgpO1xuICAgIHRoaXMuc3Bhd25CdXJzdCgnc2tpbicsIG54LCBueSwgQ09MT1JTLmN5YW4sIDEwLCB0cnVlKTtcbiAgfVxuXG4gIHByaXZhdGUgcHVtcE5lY3Jvc2lzU3RhYmlsaXphdGlvbihwYW5lbDogUGFuZWxJZCwgbng6IG51bWJlciwgbnk6IG51bWJlciwgYW1vdW50OiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBzdCA9IHRoaXMucGFuZWxzW3BhbmVsXTtcbiAgICBzdC5zdGFiaWxpemVQcm9ncmVzcyA9IE1hdGgubWluKDEsIHN0LnN0YWJpbGl6ZVByb2dyZXNzICsgYW1vdW50KTtcbiAgICB0aGlzLnNwYXduQnVyc3QocGFuZWwsIG54LCBueSwgQ09MT1JTLmxpbWUsIDEwLCB0cnVlKTtcbiAgICBiaW9BdWRpby5wbGF5U3RhYmlsaXplKCk7XG4gICAgaWYgKHN0LnN0YWJpbGl6ZVByb2dyZXNzID49IDEpIHtcbiAgICAgIHRoaXMuY2xlYXJOZWNyb3NpcyhwYW5lbCk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuYWRkRmxvYXRpbmdUZXh0KHBhbmVsLCBueCwgbnkgLSAwLjA0LCBgU1RBQklMSVpJTkcgJHtNYXRoLnJvdW5kKHN0LnN0YWJpbGl6ZVByb2dyZXNzICogMTAwKX0lYCwgQ09MT1JTLmxpbWUpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgY2xhbXBUb1BhbmVsKHU6IEltbXVuZVVuaXQpOiB2b2lkIHtcbiAgICB1Lm54ID0gTWF0aC5tYXgoMC4wOCwgTWF0aC5taW4oMC45MiwgdS5ueCkpO1xuICAgIHUubnkgPSBNYXRoLm1heCgwLjI0LCBNYXRoLm1pbigwLjksIHUubnkpKTtcbiAgfVxuXG4gIHByaXZhdGUgc3Bhd25CdXJzdChcbiAgICBwYW5lbDogUGFuZWxJZCxcbiAgICBueDogbnVtYmVyLFxuICAgIG55OiBudW1iZXIsXG4gICAgY29sb3I6IHN0cmluZyxcbiAgICBjb3VudDogbnVtYmVyLFxuICAgIHdpdGhSaW5nOiBib29sZWFuLFxuICApOiB2b2lkIHtcbiAgICBpZiAod2l0aFJpbmcpIHtcbiAgICAgIHRoaXMucGFydGljbGVzLnB1c2goe1xuICAgICAgICBwYW5lbCxcbiAgICAgICAgbngsXG4gICAgICAgIG55LFxuICAgICAgICB2eDogMCxcbiAgICAgICAgdnk6IDAsXG4gICAgICAgIHJhZGl1czogMC4wMixcbiAgICAgICAgY29sb3IsXG4gICAgICAgIGxpZmU6IDAuNDIsXG4gICAgICAgIG1heExpZmU6IDAuNDIsXG4gICAgICAgIHJpbmc6IHRydWUsXG4gICAgICB9KTtcbiAgICB9XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBjb3VudDsgaSsrKSB7XG4gICAgICBjb25zdCBhID0gKE1hdGguUEkgKiAyICogaSkgLyBjb3VudCArIE1hdGgucmFuZG9tKCkgKiAwLjQ7XG4gICAgICBjb25zdCBzcGQgPSAwLjA4ICsgTWF0aC5yYW5kb20oKSAqIDAuMTY7XG4gICAgICB0aGlzLnBhcnRpY2xlcy5wdXNoKHtcbiAgICAgICAgcGFuZWwsXG4gICAgICAgIG54LFxuICAgICAgICBueSxcbiAgICAgICAgdng6IE1hdGguY29zKGEpICogc3BkLFxuICAgICAgICB2eTogTWF0aC5zaW4oYSkgKiBzcGQsXG4gICAgICAgIHJhZGl1czogMC4wMDcgKyBNYXRoLnJhbmRvbSgpICogMC4wMDgsXG4gICAgICAgIGNvbG9yLFxuICAgICAgICBsaWZlOiAwLjM1ICsgTWF0aC5yYW5kb20oKSAqIDAuMjUsXG4gICAgICAgIG1heExpZmU6IDAuNixcbiAgICAgIH0pO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgYWRkRmxvYXRpbmdUZXh0KHBhbmVsOiBQYW5lbElkLCBueDogbnVtYmVyLCBueTogbnVtYmVyLCB0ZXh0OiBzdHJpbmcsIGNvbG9yOiBzdHJpbmcpOiB2b2lkIHtcbiAgICB0aGlzLmZsb2F0aW5nVGV4dHMucHVzaCh7XG4gICAgICBwYW5lbCxcbiAgICAgIG54OiBNYXRoLm1heCgwLjE0LCBNYXRoLm1pbigwLjg2LCBueCkpLFxuICAgICAgbnk6IE1hdGgubWF4KDAuMjIsIE1hdGgubWluKDAuODgsIG55KSksXG4gICAgICB0ZXh0LFxuICAgICAgY29sb3IsXG4gICAgICBsaWZlOiAxLjA1LFxuICAgICAgbWF4TGlmZTogMS4wNSxcbiAgICB9KTtcbiAgfVxufVxuIiwgImltcG9ydCB7IGxvYWRTdGF0ZSwgc2F2ZVN0YXRlIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5pbXBvcnQgeyBiaW9BdWRpbyB9IGZyb20gJy4vYXVkaW8nO1xuaW1wb3J0IHsgQ09MT1JTLCBVTklUX0NPTkZJRyB9IGZyb20gJy4vY29uZmlnJztcbmltcG9ydCB7IGNsYXNzaWZ5R2VzdHVyZSB9IGZyb20gJy4vZ2VzdHVyZSc7XG5pbXBvcnQgeyBCaW9EYXNoYm9hcmRSZW5kZXJlciB9IGZyb20gJy4vcmVuZGVyZXInO1xuaW1wb3J0IHsgSW1tdW5lU2ltdWxhdGlvbiB9IGZyb20gJy4vc2ltdWxhdGlvbic7XG5pbXBvcnQgeyBHZXN0dXJlUG9pbnQsIFVuaXRUeXBlIH0gZnJvbSAnLi90eXBlcyc7XG5cbmNvbnN0IGNhbnZhcyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdnYW1lLWNhbnZhcycpIGFzIEhUTUxDYW52YXNFbGVtZW50O1xuY29uc3QgY2FudmFzV3JhcCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjYW52YXMtd3JhcCcpIGFzIEhUTUxEaXZFbGVtZW50O1xuY29uc3QgY3R4ID0gY2FudmFzLmdldENvbnRleHQoJzJkJykhO1xuXG4vLyBIVUQgRWxlbWVudHNcbmNvbnN0IGVsV2F2ZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtd2F2ZScpITtcbmNvbnN0IGVsQ2xlYXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWNsZWFyJykhO1xuY29uc3QgZWxJbnRlZ3JpdHlWYWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWludGVncml0eS12YWwnKSE7XG5jb25zdCBlbEludGVncml0eUZpbGwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWludGVncml0eS1maWxsJykgYXMgSFRNTERpdkVsZW1lbnQ7XG5jb25zdCBlbEZldmVyVmFsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1mZXZlci12YWwnKSE7XG5jb25zdCBlbEZldmVyRmlsbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtZmV2ZXItZmlsbCcpIGFzIEhUTUxEaXZFbGVtZW50O1xuY29uc3QgZWxTY29yZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtc2NvcmUnKSE7XG5jb25zdCBlbEF0cCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtYXRwJykhO1xuY29uc3QgZWxNdXRlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1tdXRlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5jb25zdCBlbEJhbm5lciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd3YXZlLWJhbm5lcicpIGFzIEhUTUxEaXZFbGVtZW50O1xuXG4vLyBPdmVybGF5c1xuY29uc3QgZWxUaXRsZU92ZXJsYXkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndGl0bGUtb3ZlcmxheScpIGFzIEhUTUxEaXZFbGVtZW50O1xuY29uc3QgZWxFbmRPdmVybGF5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2VuZC1vdmVybGF5JykgYXMgSFRNTERpdkVsZW1lbnQ7XG5jb25zdCBlbEVuZEV5ZWJyb3cgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZW5kLWV5ZWJyb3cnKSE7XG5jb25zdCBlbEVuZFRpdGxlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2VuZC10aXRsZScpITtcbmNvbnN0IGVsRW5kRGVzYyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdlbmQtZGVzYycpITtcbmNvbnN0IGVsRW5kU2NvcmUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZW5kLXNjb3JlJykhO1xuY29uc3QgZWxFbmRXYXZlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2VuZC13YXZlJykhO1xuY29uc3QgZWxFbmRCZXN0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2VuZC1iZXN0JykhO1xuY29uc3QgYnRuU3RhcnQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXN0YXJ0JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5jb25zdCBidG5SZXN0YXJ0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1yZXN0YXJ0JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5jb25zdCBidG5FbmRsZXNzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1lbmRsZXNzJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5jb25zdCB0aXRsZUhpbnQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndGl0bGUtaGludCcpITtcbmNvbnN0IHVuaXRCdXR0b25zID0gQXJyYXkuZnJvbShkb2N1bWVudC5xdWVyeVNlbGVjdG9yQWxsPEhUTUxCdXR0b25FbGVtZW50PignLnVuaXQtYnRuJykpO1xuXG5sZXQgYmFubmVyVGltZW91dDogbnVtYmVyIHwgbnVsbCA9IG51bGw7XG5mdW5jdGlvbiBzaG93QmFubmVyKHRleHQ6IHN0cmluZywgYWxlcnQgPSBmYWxzZSk6IHZvaWQge1xuICBlbEJhbm5lci50ZXh0Q29udGVudCA9IHRleHQ7XG4gIGVsQmFubmVyLmNsYXNzTGlzdC50b2dnbGUoJ2FsZXJ0JywgYWxlcnQpO1xuICBlbEJhbm5lci5jbGFzc0xpc3QuYWRkKCd2aXNpYmxlJyk7XG4gIGlmIChiYW5uZXJUaW1lb3V0ICE9PSBudWxsKSB3aW5kb3cuY2xlYXJUaW1lb3V0KGJhbm5lclRpbWVvdXQpO1xuICBiYW5uZXJUaW1lb3V0ID0gd2luZG93LnNldFRpbWVvdXQoKCkgPT4ge1xuICAgIGVsQmFubmVyLmNsYXNzTGlzdC5yZW1vdmUoJ3Zpc2libGUnKTtcbiAgfSwgMjYwMCk7XG59XG5cbmNvbnN0IHJlbmRlcmVyID0gbmV3IEJpb0Rhc2hib2FyZFJlbmRlcmVyKCk7XG5jb25zdCBzaW0gPSBuZXcgSW1tdW5lU2ltdWxhdGlvbih7XG4gIG9uQmFubmVyOiAodGV4dCwgYWxlcnQpID0+IHNob3dCYW5uZXIodGV4dCwgYWxlcnQpLFxuICBvbldhdmVDbGVhcjogKCkgPT4ge1xuICAgIHZvaWQgc2F2ZVN0YXRlKCdoaWdoX3Njb3JlJywgTWF0aC5tYXgoc2ltLmJlc3RTY29yZSwgc2ltLnNjb3JlKSk7XG4gIH0sXG4gIG9uVmljdG9yeTogKCkgPT4ge1xuICAgIHZvaWQgc2F2ZVN0YXRlKCdoaWdoX3Njb3JlJywgTWF0aC5tYXgoc2ltLmJlc3RTY29yZSwgc2ltLnNjb3JlKSk7XG4gICAgb3BlbkVuZE1vZGFsKHRydWUpO1xuICB9LFxuICBvbkdhbWVPdmVyOiAoKSA9PiB7XG4gICAgdm9pZCBzYXZlU3RhdGUoJ2hpZ2hfc2NvcmUnLCBNYXRoLm1heChzaW0uYmVzdFNjb3JlLCBzaW0uc2NvcmUpKTtcbiAgICBvcGVuRW5kTW9kYWwoZmFsc2UpO1xuICB9LFxufSk7XG5cbi8vIEh5ZHJhdGUgcGVyc2lzdGVudCBoaWdoIHNjb3JlXG5sb2FkU3RhdGU8bnVtYmVyPignaGlnaF9zY29yZScsIDApXG4gIC50aGVuKChiZXN0KSA9PiB7XG4gICAgaWYgKE51bWJlci5pc0Zpbml0ZShiZXN0KSAmJiBiZXN0ID4gMCkge1xuICAgICAgc2ltLmJlc3RTY29yZSA9IGJlc3Q7XG4gICAgfVxuICB9KVxuICAuY2F0Y2goKCkgPT4ge30pO1xuXG4vLyBEZXZpY2UtYXdhcmUgY29udHJvbCBoaW50XG5pZiAod2luZG93Lm1hdGNoTWVkaWEoJyhwb2ludGVyOiBjb2Fyc2UpJykubWF0Y2hlcykge1xuICB0aXRsZUhpbnQudGV4dENvbnRlbnQgPSAnRHJhdyBnZXN0dXJlcyBvbiBhbnkgcGFuZWwsIG9yIHRhcCBhIHVuaXQgYmVsb3cgJiB0YXAgdG8gZGVwbG95Jztcbn1cblxuZnVuY3Rpb24gb3BlbkVuZE1vZGFsKHZpY3Rvcnk6IGJvb2xlYW4pOiB2b2lkIHtcbiAgZWxFbmRPdmVybGF5LmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICBlbEVuZFNjb3JlLnRleHRDb250ZW50ID0gU3RyaW5nKHNpbS5zY29yZSk7XG4gIGVsRW5kV2F2ZS50ZXh0Q29udGVudCA9IFN0cmluZyhzaW0ud2F2ZSk7XG4gIGVsRW5kQmVzdC50ZXh0Q29udGVudCA9IFN0cmluZyhNYXRoLm1heChzaW0uYmVzdFNjb3JlLCBzaW0uc2NvcmUpKTtcblxuICBpZiAodmljdG9yeSkge1xuICAgIGVsRW5kRXllYnJvdy50ZXh0Q29udGVudCA9ICdPdXRicmVhayBOZXV0cmFsaXplZCc7XG4gICAgZWxFbmRUaXRsZS50ZXh0Q29udGVudCA9ICdIT1NUIFNVUlZJVkVEJztcbiAgICBlbEVuZFRpdGxlLmNsYXNzTGlzdC5yZW1vdmUoJ2RlZmVhdCcpO1xuICAgIGVsRW5kRGVzYy50ZXh0Q29udGVudCA9XG4gICAgICAnQWxsIGZpdmUgY28taW5mZWN0aW9uIHdhdmVzIGhhdmUgYmVlbiBjbGVhcmVkIHdpdGggc3lzdGVtaWMgaG9tZW9zdGFzaXMgcmVzdG9yZWQuIENvbnRpbnVlIGludG8gRW5kbGVzcyBTdXJnZSBvciBzdGFydCBhIGZyZXNoIGRlZmVuc2UuJztcbiAgICBidG5FbmRsZXNzLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICB9IGVsc2Uge1xuICAgIGVsRW5kRXllYnJvdy50ZXh0Q29udGVudCA9ICdTeXN0ZW1pYyBDb2xsYXBzZSc7XG4gICAgZWxFbmRUaXRsZS50ZXh0Q29udGVudCA9ICdJTU1VTkUgRkFJTFVSRSc7XG4gICAgZWxFbmRUaXRsZS5jbGFzc0xpc3QuYWRkKCdkZWZlYXQnKTtcbiAgICBlbEVuZERlc2MudGV4dENvbnRlbnQgPVxuICAgICAgJ1Rpc3N1ZSBuZWNyb3NpcyBvdmVyd2hlbG1lZCB0aGUgaG9zdCBkZWZlbnNlcy4gQmFsYW5jZSBNYWNyb3BoYWdlcywgTmV1dHJvcGhpbCBORVRzLCBMeW1waCBOb2RlIGFudGlib2RpZXMsIGFuZCBSZWd1bGF0b3J5IFQtQ2VsbHMgdG8gc3Vydml2ZS4nO1xuICAgIGJ0bkVuZGxlc3MuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gIH1cbn1cblxuZnVuY3Rpb24gc3RhcnRSdW4oKTogdm9pZCB7XG4gIGJpb0F1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gIGJpb0F1ZGlvLnBsYXlVaUNsaWNrKCk7XG4gIGVsVGl0bGVPdmVybGF5LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICBlbEVuZE92ZXJsYXkuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gIHNpbS5zdGFydE5ld0dhbWUoKTtcbiAgc3luY0h1ZCgpO1xufVxuXG5idG5TdGFydC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsIHN0YXJ0UnVuKTtcbmJ0blJlc3RhcnQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCBzdGFydFJ1bik7XG5idG5FbmRsZXNzLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICBiaW9BdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICBiaW9BdWRpby5wbGF5VWlDbGljaygpO1xuICBlbEVuZE92ZXJsYXkuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gIHNpbS5zdGFydEVuZGxlc3MoKTtcbiAgc3luY0h1ZCgpO1xufSk7XG5cbi8vIE11dGUgdG9nZ2xlXG5mdW5jdGlvbiB1cGRhdGVNdXRlQnV0dG9uKCk6IHZvaWQge1xuICBjb25zdCBtdXRlZCA9IGJpb0F1ZGlvLmlzTXV0ZWQoKTtcbiAgZWxNdXRlLnRleHRDb250ZW50ID0gbXV0ZWQgPyAnXHVEODNEXHVERDA3JyA6ICdcdUQ4M0RcdUREMEEnO1xuICBlbE11dGUuY2xhc3NMaXN0LnRvZ2dsZSgnbXV0ZWQnLCBtdXRlZCk7XG59XG5lbE11dGUuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gIGJpb0F1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgdXBkYXRlTXV0ZUJ1dHRvbigpO1xufSk7XG51cGRhdGVNdXRlQnV0dG9uKCk7XG5cbi8vIFVuaXQgdG9vbGJhciBzZWxlY3Rpb25cbmZ1bmN0aW9uIHNlbGVjdFVuaXQodW5pdDogVW5pdFR5cGUpOiB2b2lkIHtcbiAgc2ltLnNlbGVjdGVkVW5pdCA9IHVuaXQ7XG4gIGJpb0F1ZGlvLnBsYXlVaUNsaWNrKCk7XG4gIHN5bmNVbml0QnV0dG9ucygpO1xufVxuXG5mdW5jdGlvbiBzeW5jVW5pdEJ1dHRvbnMoKTogdm9pZCB7XG4gIGZvciAoY29uc3QgYnRuIG9mIHVuaXRCdXR0b25zKSB7XG4gICAgY29uc3QgdW5pdCA9IGJ0bi5kYXRhc2V0LnVuaXQgYXMgVW5pdFR5cGU7XG4gICAgYnRuLmNsYXNzTGlzdC50b2dnbGUoJ2FjdGl2ZScsIHNpbS5zZWxlY3RlZFVuaXQgPT09IHVuaXQpO1xuICAgIGJ0bi5jbGFzc0xpc3QudG9nZ2xlKCdvbi1jb29sZG93bicsIHNpbS51bml0Q29vbGRvd25zW3VuaXRdID4gMCB8fCBzaW0uYXRwIDwgVU5JVF9DT05GSUdbdW5pdF0uY29zdCk7XG4gIH1cbn1cblxuZm9yIChjb25zdCBidG4gb2YgdW5pdEJ1dHRvbnMpIHtcbiAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgIGJpb0F1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgY29uc3QgdW5pdCA9IGJ0bi5kYXRhc2V0LnVuaXQgYXMgVW5pdFR5cGU7XG4gICAgc2VsZWN0VW5pdCh1bml0KTtcbiAgfSk7XG59XG5cbi8vIEtleWJvYXJkIGhvdGtleXM6IDEtNCBzZWxlY3QgdW5pdCwgUS9XL0UgbWF0Y2ggbHltcGggbm9kZSBhbnRpYm9keSBhcm1vciwgTSBtdXRlXG53aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIChlKSA9PiB7XG4gIGlmIChlLmtleSA9PT0gJzEnKSBzZWxlY3RVbml0KCdtYWNyb3BoYWdlJyk7XG4gIGVsc2UgaWYgKGUua2V5ID09PSAnMicpIHNlbGVjdFVuaXQoJ25ldXRyb3BoaWwnKTtcbiAgZWxzZSBpZiAoZS5rZXkgPT09ICczJykgc2VsZWN0VW5pdCgnYW50aWJvZHknKTtcbiAgZWxzZSBpZiAoZS5rZXkgPT09ICc0Jykgc2VsZWN0VW5pdCgndHJlZycpO1xuICBlbHNlIGlmIChlLmtleS50b0xvd2VyQ2FzZSgpID09PSAncScgJiYgc2ltLnNjcmVlbiA9PT0gJ3BsYXlpbmcnKSBzaW0uc2VsZWN0QXJtb3JBbmREaXNwYXRjaCgndHJpYW5nbGUnKTtcbiAgZWxzZSBpZiAoZS5rZXkudG9Mb3dlckNhc2UoKSA9PT0gJ3cnICYmIHNpbS5zY3JlZW4gPT09ICdwbGF5aW5nJykgc2ltLnNlbGVjdEFybW9yQW5kRGlzcGF0Y2goJ2NpcmNsZScpO1xuICBlbHNlIGlmIChlLmtleS50b0xvd2VyQ2FzZSgpID09PSAnZScgJiYgc2ltLnNjcmVlbiA9PT0gJ3BsYXlpbmcnKSBzaW0uc2VsZWN0QXJtb3JBbmREaXNwYXRjaCgnZGlhbW9uZCcpO1xuICBlbHNlIGlmIChlLmtleS50b0xvd2VyQ2FzZSgpID09PSAnbScpIHtcbiAgICBiaW9BdWRpby50b2dnbGVNdXRlKCk7XG4gICAgdXBkYXRlTXV0ZUJ1dHRvbigpO1xuICB9IGVsc2UgaWYgKChlLmtleSA9PT0gJ0VudGVyJyB8fCBlLmtleSA9PT0gJyAnKSAmJiBzaW0uc2NyZWVuID09PSAndGl0bGUnKSB7XG4gICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgIHN0YXJ0UnVuKCk7XG4gIH1cbn0pO1xuXG4vLyAtLS0gR0VTVFVSRSBEUkFXSU5HICYgUE9JTlRFUiBJTlBVVCAtLS1cbmxldCBkcmF3aW5nID0gZmFsc2U7XG5sZXQgYWN0aXZlUG9pbnRlcklkOiBudW1iZXIgfCBudWxsID0gbnVsbDtcbmxldCBzdHJva2VQb2ludHM6IEdlc3R1cmVQb2ludFtdID0gW107XG5cbmZ1bmN0aW9uIGdldENhbnZhc1BvcyhlOiBQb2ludGVyRXZlbnQpOiB7IHg6IG51bWJlcjsgeTogbnVtYmVyIH0ge1xuICBjb25zdCByZWN0ID0gY2FudmFzLmdldEJvdW5kaW5nQ2xpZW50UmVjdCgpO1xuICByZXR1cm4ge1xuICAgIHg6IGUuY2xpZW50WCAtIHJlY3QubGVmdCxcbiAgICB5OiBlLmNsaWVudFkgLSByZWN0LnRvcCxcbiAgfTtcbn1cblxuY2FudmFzLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgKGUpID0+IHtcbiAgYmlvQXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgaWYgKHNpbS5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuICBpZiAoYWN0aXZlUG9pbnRlcklkICE9PSBudWxsKSByZXR1cm47XG4gIGFjdGl2ZVBvaW50ZXJJZCA9IGUucG9pbnRlcklkO1xuICBjYW52YXMuc2V0UG9pbnRlckNhcHR1cmUoZS5wb2ludGVySWQpO1xuICBkcmF3aW5nID0gdHJ1ZTtcbiAgY29uc3QgcG9zID0gZ2V0Q2FudmFzUG9zKGUpO1xuICBzdHJva2VQb2ludHMgPSBbeyB4OiBwb3MueCwgeTogcG9zLnksIHQ6IHBlcmZvcm1hbmNlLm5vdygpIH1dO1xufSk7XG5cbmNhbnZhcy5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVybW92ZScsIChlKSA9PiB7XG4gIGlmICghZHJhd2luZyB8fCBlLnBvaW50ZXJJZCAhPT0gYWN0aXZlUG9pbnRlcklkKSByZXR1cm47XG4gIGNvbnN0IHBvcyA9IGdldENhbnZhc1BvcyhlKTtcbiAgY29uc3QgbGFzdCA9IHN0cm9rZVBvaW50c1tzdHJva2VQb2ludHMubGVuZ3RoIC0gMV07XG4gIGNvbnN0IGRpc3QgPSBNYXRoLmh5cG90KHBvcy54IC0gbGFzdC54LCBwb3MueSAtIGxhc3QueSk7XG4gIGlmIChkaXN0ID49IDQpIHtcbiAgICBzdHJva2VQb2ludHMucHVzaCh7IHg6IHBvcy54LCB5OiBwb3MueSwgdDogcGVyZm9ybWFuY2Uubm93KCkgfSk7XG4gICAgYmlvQXVkaW8ucGxheUdlc3R1cmVIdW0oZGlzdCAvIDI0KTtcbiAgfVxufSk7XG5cbmZ1bmN0aW9uIGZpbmlzaFN0cm9rZShlOiBQb2ludGVyRXZlbnQpOiB2b2lkIHtcbiAgaWYgKCFkcmF3aW5nIHx8IGUucG9pbnRlcklkICE9PSBhY3RpdmVQb2ludGVySWQpIHJldHVybjtcbiAgZHJhd2luZyA9IGZhbHNlO1xuICBhY3RpdmVQb2ludGVySWQgPSBudWxsO1xuXG4gIGNvbnN0IHJlc3VsdCA9IGNsYXNzaWZ5R2VzdHVyZShzdHJva2VQb2ludHMpO1xuICBjb25zdCBoaXQgPSByZW5kZXJlci5oaXRUZXN0UGFuZWwocmVzdWx0LmNlbnRlclgsIHJlc3VsdC5jZW50ZXJZKTtcbiAgaWYgKGhpdCkge1xuICAgIGlmIChyZXN1bHQua2luZCA9PT0gJ3RhcCcgfHwgIXJlc3VsdC51bml0KSB7XG4gICAgICBzaW0uaGFuZGxlVGFwKGhpdC5wYW5lbC5pZCwgaGl0Lm54LCBoaXQubnkpO1xuICAgIH0gZWxzZSB7XG4gICAgICBzaW0uaGFuZGxlR2VzdHVyZShoaXQucGFuZWwuaWQsIHJlc3VsdC51bml0LCBoaXQubngsIGhpdC5ueSwgcmVzdWx0LmxhYmVsID8/IHJlc3VsdC51bml0KTtcbiAgICAgIHN5bmNVbml0QnV0dG9ucygpO1xuICAgIH1cbiAgfVxuICBzdHJva2VQb2ludHMgPSBbXTtcbn1cblxuY2FudmFzLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJ1cCcsIGZpbmlzaFN0cm9rZSk7XG5jYW52YXMuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmNhbmNlbCcsICgpID0+IHtcbiAgZHJhd2luZyA9IGZhbHNlO1xuICBhY3RpdmVQb2ludGVySWQgPSBudWxsO1xuICBzdHJva2VQb2ludHMgPSBbXTtcbn0pO1xuXG4vLyAtLS0gUkVTUE9OU0lWRSBSRVNJWklORyAtLS1cbmxldCBkcHIgPSAxO1xuZnVuY3Rpb24gaGFuZGxlUmVzaXplKCk6IHZvaWQge1xuICBjb25zdCB3ID0gY2FudmFzV3JhcC5jbGllbnRXaWR0aCB8fCB3aW5kb3cuaW5uZXJXaWR0aDtcbiAgY29uc3QgaCA9IGNhbnZhc1dyYXAuY2xpZW50SGVpZ2h0IHx8IE1hdGgubWF4KDI0MCwgd2luZG93LmlubmVySGVpZ2h0IC0gMTIwKTtcbiAgZHByID0gTWF0aC5taW4od2luZG93LmRldmljZVBpeGVsUmF0aW8gfHwgMSwgMik7XG4gIGNhbnZhcy53aWR0aCA9IE1hdGguZmxvb3IodyAqIGRwcik7XG4gIGNhbnZhcy5oZWlnaHQgPSBNYXRoLmZsb29yKGggKiBkcHIpO1xuICBjdHguc2V0VHJhbnNmb3JtKGRwciwgMCwgMCwgZHByLCAwLCAwKTtcbiAgcmVuZGVyZXIuY29tcHV0ZUxheW91dCh3LCBoKTtcbn1cblxud2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ3Jlc2l6ZScsIGhhbmRsZVJlc2l6ZSk7XG5oYW5kbGVSZXNpemUoKTtcblxuLy8gLS0tIEhVRCBTWU5DIC0tLVxuZnVuY3Rpb24gc3luY0h1ZCgpOiB2b2lkIHtcbiAgZWxXYXZlLnRleHRDb250ZW50ID0gc2ltLmVuZGxlc3MgPyBgJHtzaW0ud2F2ZX0gXHUyMjFFYCA6IGAke3NpbS53YXZlfSAvIDVgO1xuICBlbENsZWFyLnRleHRDb250ZW50ID0gYCR7c2ltLmdldENsZWFyYW5jZVBlcmNlbnQoKX0lYDtcbiAgZWxTY29yZS50ZXh0Q29udGVudCA9IFN0cmluZyhzaW0uc2NvcmUpO1xuICBlbEF0cC50ZXh0Q29udGVudCA9IFN0cmluZyhNYXRoLmZsb29yKHNpbS5hdHApKTtcblxuICBjb25zdCBpbnRlZ3JpdHlQY3QgPSBNYXRoLnJvdW5kKHNpbS5pbnRlZ3JpdHkpO1xuICBlbEludGVncml0eVZhbC50ZXh0Q29udGVudCA9IGAke2ludGVncml0eVBjdH0lYDtcbiAgZWxJbnRlZ3JpdHlGaWxsLnN0eWxlLndpZHRoID0gYCR7aW50ZWdyaXR5UGN0fSVgO1xuICBjb25zdCBpbnRDb2xvciA9XG4gICAgaW50ZWdyaXR5UGN0IDwgMzAgPyBDT0xPUlMuY29yYWwgOiBpbnRlZ3JpdHlQY3QgPCA2MCA/IENPTE9SUy5hbWJlciA6IENPTE9SUy5saW1lO1xuICBlbEludGVncml0eUZpbGwuc3R5bGUuYmFja2dyb3VuZENvbG9yID0gaW50Q29sb3I7XG4gIGVsSW50ZWdyaXR5RmlsbC5zdHlsZS5jb2xvciA9IGludENvbG9yO1xuICBlbEludGVncml0eVZhbC5zdHlsZS5jb2xvciA9IGludENvbG9yO1xuXG4gIGNvbnN0IGZldmVyUGN0ID0gTWF0aC5yb3VuZChzaW0uZmV2ZXIpO1xuICBlbEZldmVyVmFsLnRleHRDb250ZW50ID0gYCR7c2ltLmdldEZldmVyQ2Vsc2l1cygpLnRvRml4ZWQoMSl9XHUwMEIwQ2A7XG4gIGVsRmV2ZXJGaWxsLnN0eWxlLndpZHRoID0gYCR7ZmV2ZXJQY3R9JWA7XG4gIGNvbnN0IGZldmVyQ29sb3IgPVxuICAgIGZldmVyUGN0ID4gNzUgPyBDT0xPUlMuY29yYWwgOiBmZXZlclBjdCA+IDQ4ID8gQ09MT1JTLmFtYmVyIDogQ09MT1JTLmxpbWU7XG4gIGVsRmV2ZXJGaWxsLnN0eWxlLmJhY2tncm91bmRDb2xvciA9IGZldmVyQ29sb3I7XG4gIGVsRmV2ZXJGaWxsLnN0eWxlLmNvbG9yID0gZmV2ZXJDb2xvcjtcbiAgZWxGZXZlclZhbC5zdHlsZS5jb2xvciA9IGZldmVyQ29sb3I7XG5cbiAgc3luY1VuaXRCdXR0b25zKCk7XG59XG5cbi8vIC0tLSBNQUlOIExPT1AgJiBERVRFUk1JTklTVElDIFdJTkRPVy5HQU1FIEhBTkRMRSAtLS1cbmxldCBwYXVzZWQgPSBmYWxzZTtcbmxldCBsYXN0VHMgPSBwZXJmb3JtYW5jZS5ub3coKTtcblxuZnVuY3Rpb24gZnJhbWUobm93OiBudW1iZXIpOiB2b2lkIHtcbiAgY29uc3QgZHQgPSBNYXRoLm1pbigwLjA1LCBNYXRoLm1heCgwLjAwMSwgKG5vdyAtIGxhc3RUcykgLyAxMDAwKSk7XG4gIGxhc3RUcyA9IG5vdztcblxuICBpZiAoIXBhdXNlZCkge1xuICAgIHNpbS5zdGVwKGR0KTtcbiAgICBzeW5jSHVkKCk7XG4gIH1cblxuICBjb25zdCB0cmFpbENvbG9yID0gVU5JVF9DT05GSUdbc2ltLnNlbGVjdGVkVW5pdF0uY29sb3I7XG4gIHJlbmRlcmVyLnJlbmRlcihjdHgsIHNpbSwgc3Ryb2tlUG9pbnRzLCB0cmFpbENvbG9yKTtcbiAgcmVxdWVzdEFuaW1hdGlvbkZyYW1lKGZyYW1lKTtcbn1cblxuLy8gRXhwb3NlIHdpbmRvdy5nYW1lIGZvciBhdXRvbWF0ZWQgcGxheXRlc3RpbmcgJiBkZXRlcm1pbmlzdGljIHNpbXVsYXRpb24gc3RlcHBpbmdcbndpbmRvdy5nYW1lID0ge1xuICBnZXQgc3RhdGUoKSB7XG4gICAgcmV0dXJuIHtcbiAgICAgIHNjcmVlbjogc2ltLnNjcmVlbixcbiAgICAgIHNjb3JlOiBzaW0uc2NvcmUsXG4gICAgICBsaXZlczogTWF0aC5tYXgoMCwgNCAtIHNpbS5nZXROZWNyb3Npc1BhbmVscygpLmxlbmd0aCksXG4gICAgICB3YXZlOiBzaW0ud2F2ZSxcbiAgICAgIGludGVncml0eTogTWF0aC5yb3VuZChzaW0uaW50ZWdyaXR5KSxcbiAgICAgIGZldmVyOiBNYXRoLnJvdW5kKHNpbS5mZXZlciksXG4gICAgICBhdHA6IE1hdGgucm91bmQoc2ltLmF0cCksXG4gICAgICBjbGVhcmFuY2U6IHNpbS5nZXRDbGVhcmFuY2VQZXJjZW50KCksXG4gICAgICBzZWxlY3RlZFVuaXQ6IHNpbS5zZWxlY3RlZFVuaXQsXG4gICAgICBzZWxlY3RlZEFybW9yOiBzaW0uc2VsZWN0ZWRBcm1vcixcbiAgICAgIG5lY3Jvc2lzUGFuZWxzOiBzaW0uZ2V0TmVjcm9zaXNQYW5lbHMoKSxcbiAgICAgIHBsYXllcjogeyB4OiAwLjUsIHk6IDAuNSB9LFxuICAgIH07XG4gIH0sXG4gIHNpbShzZWNvbmRzOiBudW1iZXIpIHtcbiAgICBjb25zdCBzdGVwcyA9IE1hdGgubWF4KDEsIE1hdGguY2VpbChzZWNvbmRzIC8gKDEgLyA2MCkpKTtcbiAgICBjb25zdCBkdCA9IHNlY29uZHMgLyBzdGVwcztcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IHN0ZXBzOyBpKyspIHtcbiAgICAgIHNpbS5zdGVwKGR0KTtcbiAgICB9XG4gICAgc3luY0h1ZCgpO1xuICAgIHJlbmRlcmVyLnJlbmRlcihjdHgsIHNpbSwgc3Ryb2tlUG9pbnRzLCBVTklUX0NPTkZJR1tzaW0uc2VsZWN0ZWRVbml0XS5jb2xvcik7XG4gIH0sXG4gIHBhdXNlKCkge1xuICAgIHBhdXNlZCA9IHRydWU7XG4gIH0sXG4gIHJlc3VtZSgpIHtcbiAgICBwYXVzZWQgPSBmYWxzZTtcbiAgICBsYXN0VHMgPSBwZXJmb3JtYW5jZS5ub3coKTtcbiAgfSxcbiAgc3RhcnRHYW1lKCkge1xuICAgIHN0YXJ0UnVuKCk7XG4gIH0sXG59O1xuXG4vLyBXYWl0IGZvciBjdXN0b20gT0ZMIGZvbnRzIGJlZm9yZSBmaXJzdCBjYW52YXMgcmVuZGVyXG5kb2N1bWVudC5mb250cy5yZWFkeS5maW5hbGx5KCgpID0+IHtcbiAgaGFuZGxlUmVzaXplKCk7XG4gIHN5bmNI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YyxJQUFJO0FBQUEsUUFDbEIsZUFBZSxJQUFJO0FBQUEsUUFDbkIsZ0JBQWdCLElBQUksa0JBQWtCO0FBQUEsUUFDdEMsUUFBUSxFQUFFLEdBQUcsS0FBSyxHQUFHLElBQUk7QUFBQSxNQUMzQjtBQUFBLElBQ0Y7QUFBQSxJQUNBLElBQUksU0FBaUI7QUFDbkIsWUFBTSxRQUFRLEtBQUssSUFBSSxHQUFHLEtBQUssS0FBSyxXQUFXLElBQUksR0FBRyxDQUFDO0FBQ3ZELFlBQU0sS0FBSyxVQUFVO0FBQ3JCLGVBQVMsSUFBSSxHQUFHLElBQUksT0FBTyxLQUFLO0FBQzlCLFlBQUksS0FBSyxFQUFFO0FBQUEsTUFDYjtBQUNBLGNBQVE7QUFDUixlQUFTLE9BQU8sS0FBSyxLQUFLLGNBQWMsWUFBWSxJQUFJLFlBQVksRUFBRSxLQUFLO0FBQUEsSUFDN0U7QUFBQSxJQUNBLFFBQVE7QUFDTixlQUFTO0FBQUEsSUFDWDtBQUFBLElBQ0EsU0FBUztBQUNQLGVBQVM7QUFDVCxlQUFTLFlBQVksSUFBSTtBQUFBLElBQzNCO0FBQUEsSUFDQSxZQUFZO0FBQ1YsZUFBUztBQUFBLElBQ1g7QUFBQSxFQUNGO0FBR0EsV0FBUyxNQUFNLE1BQU0sUUFBUSxNQUFNO0FBQ2pDLGlCQUFhO0FBQ2IsWUFBUTtBQUNSLDBCQUFzQixLQUFLO0FBQUEsRUFDN0IsQ0FBQzsiLAogICJuYW1lcyI6IFsiY3R4IiwgImN0eCIsICJjdHgiLCAic2ltIiwgInN0cm9rZVBvaW50cyJdCn0K
