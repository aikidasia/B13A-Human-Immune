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

  // src/audio.ts
  var SoundController = class {
    audio;
    bgmLoaded = false;
    bgmStarted = false;
    lastPlasmidMs = 0;
    lastLyseMs = 0;
    constructor() {
      this.audio = createAudio({
        bgmVolume: 0.32,
        sfxVolume: 0.65,
        muteStorageKey: "plasmid_panic_muted"
      });
    }
    async preload() {
      try {
        const res = await this.audio.load({ bgm: "assets/audio/bgm_lab.mp3" });
        this.bgmLoaded = res.loaded.includes("bgm");
      } catch {
        this.bgmLoaded = false;
      }
    }
    unlockAndStartBgm() {
      this.audio.unlock();
      if (!this.bgmStarted && this.bgmLoaded) {
        this.audio.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 600 });
        this.bgmStarted = true;
      }
    }
    toggleMute() {
      this.audio.toggleMute();
      return this.audio.isMuted();
    }
    isMuted() {
      return this.audio.isMuted();
    }
    withSfx(fn) {
      if (this.audio.isMuted()) return;
      const ctx = this.audio.context;
      const dest = this.audio.sfxGain;
      if (!ctx || !dest || ctx.state !== "running") return;
      fn(ctx, dest, ctx.currentTime);
    }
    playUiClick() {
      this.withSfx((ctx, dest, now) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(760, now);
        osc.frequency.exponentialRampToValueAtTime(420, now + 0.055);
        gain.gain.setValueAtTime(0.16, now);
        gain.gain.exponentialRampToValueAtTime(1e-3, now + 0.06);
        osc.connect(gain).connect(dest);
        osc.start(now);
        osc.stop(now + 0.065);
      });
    }
    playAntibioticStart(id) {
      const baseFreq = id === "amber" ? 440 : id === "magenta" ? 523.25 : 622.25;
      this.withSfx((ctx, dest, now) => {
        const bufferSize = Math.floor(ctx.sampleRate * 0.22);
        const buf = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
          data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
        }
        const noise = ctx.createBufferSource();
        noise.buffer = buf;
        const filter = ctx.createBiquadFilter();
        filter.type = "bandpass";
        filter.frequency.setValueAtTime(2200, now);
        filter.frequency.exponentialRampToValueAtTime(900, now + 0.22);
        filter.Q.value = 1.6;
        const nGain = ctx.createGain();
        nGain.gain.setValueAtTime(0.18, now);
        nGain.gain.exponentialRampToValueAtTime(1e-3, now + 0.22);
        noise.connect(filter).connect(nGain).connect(dest);
        noise.start(now);
        const osc = ctx.createOscillator();
        const oGain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(baseFreq, now);
        osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.25, now + 0.14);
        oGain.gain.setValueAtTime(0.14, now);
        oGain.gain.exponentialRampToValueAtTime(1e-3, now + 0.18);
        osc.connect(oGain).connect(dest);
        osc.start(now);
        osc.stop(now + 0.19);
      });
    }
    playAntibioticComplete() {
      this.withSfx((ctx, dest, now) => {
        const notes = [523.25, 659.25, 783.99];
        notes.forEach((freq, i) => {
          const t = now + i * 0.065;
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = "sine";
          osc.frequency.setValueAtTime(freq, t);
          gain.gain.setValueAtTime(0.14, t);
          gain.gain.exponentialRampToValueAtTime(1e-3, t + 0.24);
          osc.connect(gain).connect(dest);
          osc.start(t);
          osc.stop(t + 0.25);
        });
      });
    }
    playEvolutionTrap() {
      this.withSfx((ctx, dest, now) => {
        for (let i = 0; i < 2; i++) {
          const t = now + i * 0.14;
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = "sawtooth";
          osc.frequency.setValueAtTime(340 - i * 60, t);
          osc.frequency.exponentialRampToValueAtTime(160, t + 0.13);
          const filter = ctx.createBiquadFilter();
          filter.type = "lowpass";
          filter.frequency.value = 950;
          gain.gain.setValueAtTime(0.18, t);
          gain.gain.exponentialRampToValueAtTime(1e-3, t + 0.14);
          osc.connect(filter).connect(gain).connect(dest);
          osc.start(t);
          osc.stop(t + 0.15);
        }
      });
    }
    playPlasmidPing(id) {
      const nowMs = performance.now();
      if (nowMs - this.lastPlasmidMs < 130) return;
      this.lastPlasmidMs = nowMs;
      const base = id === "amber" ? 680 : id === "magenta" ? 840 : 980;
      this.withSfx((ctx, dest, now) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(base, now);
        osc.frequency.exponentialRampToValueAtTime(base * 1.45, now + 0.09);
        gain.gain.setValueAtTime(0.08, now);
        gain.gain.exponentialRampToValueAtTime(1e-3, now + 0.11);
        osc.connect(gain).connect(dest);
        osc.start(now);
        osc.stop(now + 0.12);
      });
    }
    playPhageDeploy() {
      this.withSfx((ctx, dest, now) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(920, now);
        osc.frequency.exponentialRampToValueAtTime(1560, now + 0.14);
        gain.gain.setValueAtTime(0.15, now);
        gain.gain.exponentialRampToValueAtTime(1e-3, now + 0.16);
        osc.connect(gain).connect(dest);
        osc.start(now);
        osc.stop(now + 0.17);
      });
    }
    playPhageLyse() {
      const nowMs = performance.now();
      if (nowMs - this.lastLyseMs < 85) return;
      this.lastLyseMs = nowMs;
      this.withSfx((ctx, dest, now) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(520, now);
        osc.frequency.exponentialRampToValueAtTime(180, now + 0.075);
        gain.gain.setValueAtTime(0.11, now);
        gain.gain.exponentialRampToValueAtTime(1e-3, now + 0.08);
        osc.connect(gain).connect(dest);
        osc.start(now);
        osc.stop(now + 0.085);
      });
    }
    playBufferActivate() {
      this.withSfx((ctx, dest, now) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(280, now);
        osc.frequency.exponentialRampToValueAtTime(540, now + 0.16);
        gain.gain.setValueAtTime(0.16, now);
        gain.gain.exponentialRampToValueAtTime(1e-3, now + 0.2);
        osc.connect(gain).connect(dest);
        osc.start(now);
        osc.stop(now + 0.21);
      });
    }
    playBufferShockwave() {
      this.withSfx((ctx, dest, now) => {
        const sub = ctx.createOscillator();
        const sGain = ctx.createGain();
        sub.type = "sine";
        sub.frequency.setValueAtTime(140, now);
        sub.frequency.exponentialRampToValueAtTime(38, now + 0.32);
        sGain.gain.setValueAtTime(0.32, now);
        sGain.gain.exponentialRampToValueAtTime(1e-3, now + 0.34);
        sub.connect(sGain).connect(dest);
        sub.start(now);
        sub.stop(now + 0.35);
        const chime = ctx.createOscillator();
        const cGain = ctx.createGain();
        chime.type = "triangle";
        chime.frequency.setValueAtTime(880, now);
        chime.frequency.exponentialRampToValueAtTime(1320, now + 0.24);
        cGain.gain.setValueAtTime(0.14, now);
        cGain.gain.exponentialRampToValueAtTime(1e-3, now + 0.26);
        chime.connect(cGain).connect(dest);
        chime.start(now);
        chime.stop(now + 0.28);
      });
    }
    playEmergencyFlush() {
      this.withSfx((ctx, dest, now) => {
        const bufferSize = Math.floor(ctx.sampleRate * 0.45);
        const buf = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
          data[i] = (Math.random() * 2 - 1) * Math.sin(i / bufferSize * Math.PI);
        }
        const noise = ctx.createBufferSource();
        noise.buffer = buf;
        const filter = ctx.createBiquadFilter();
        filter.type = "bandpass";
        filter.frequency.setValueAtTime(500, now);
        filter.frequency.exponentialRampToValueAtTime(2400, now + 0.22);
        filter.frequency.exponentialRampToValueAtTime(420, now + 0.45);
        filter.Q.value = 1.2;
        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.24, now);
        gain.gain.exponentialRampToValueAtTime(1e-3, now + 0.45);
        noise.connect(filter).connect(gain).connect(dest);
        noise.start(now);
      });
    }
    playFlareAlert() {
      this.withSfx((ctx, dest, now) => {
        [0, 0.14].forEach((offset) => {
          const t = now + offset;
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = "square";
          osc.frequency.setValueAtTime(740, t);
          const filter = ctx.createBiquadFilter();
          filter.type = "lowpass";
          filter.frequency.value = 1400;
          gain.gain.setValueAtTime(0.1, t);
          gain.gain.exponentialRampToValueAtTime(1e-3, t + 0.1);
          osc.connect(filter).connect(gain).connect(dest);
          osc.start(t);
          osc.stop(t + 0.11);
        });
      });
    }
    playEnvShift(env) {
      if (env === "normal") return;
      this.withSfx((ctx, dest, now) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        if (env === "nutrient_surge") {
          osc.frequency.setValueAtTime(320, now);
          osc.frequency.exponentialRampToValueAtTime(560, now + 0.28);
        } else {
          osc.frequency.setValueAtTime(640, now);
          osc.frequency.exponentialRampToValueAtTime(360, now + 0.28);
        }
        gain.gain.setValueAtTime(0.12, now);
        gain.gain.exponentialRampToValueAtTime(1e-3, now + 0.3);
        osc.connect(gain).connect(dest);
        osc.start(now);
        osc.stop(now + 0.31);
      });
    }
    playRoundClear() {
      this.withSfx((ctx, dest, now) => {
        const notes = [440, 554.37, 659.25, 880];
        notes.forEach((f, idx) => {
          const t = now + idx * 0.08;
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = "triangle";
          osc.frequency.setValueAtTime(f, t);
          gain.gain.setValueAtTime(0.16, t);
          gain.gain.exponentialRampToValueAtTime(1e-3, t + 0.3);
          osc.connect(gain).connect(dest);
          osc.start(t);
          osc.stop(t + 0.32);
        });
      });
    }
    playGameOver() {
      this.withSfx((ctx, dest, now) => {
        const notes = [330, 293.66, 246.94, 196];
        notes.forEach((f, idx) => {
          const t = now + idx * 0.14;
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = "sawtooth";
          osc.frequency.setValueAtTime(f, t);
          const filter = ctx.createBiquadFilter();
          filter.type = "lowpass";
          filter.frequency.value = 720;
          gain.gain.setValueAtTime(0.14, t);
          gain.gain.exponentialRampToValueAtTime(1e-3, t + 0.25);
          osc.connect(filter).connect(gain).connect(dest);
          osc.start(t);
          osc.stop(t + 0.26);
        });
      });
    }
  };

  // src/types.ts
  var ANTIBIOTIC_IDS = ["amber", "magenta", "violet"];
  var ANTIBIOTIC_COLORS = {
    amber: "#ffb020",
    magenta: "#ff2e93",
    violet: "#a855f7"
  };
  var ANTIBIOTIC_NAMES = {
    amber: "Amber",
    magenta: "Magenta",
    violet: "Violet"
  };
  var UPGRADE_CATALOG = [
    {
      id: "targeted_catalyst",
      tag: "Pharmacology",
      title: "Targeted Catalysts",
      description: "Antibiotic courses finish 25% faster and deal +35% Combination Therapy synergy damage."
    },
    {
      id: "shielded_agar",
      tag: "Containment",
      title: "Shielded Agar",
      description: "Sector Buffers last +50% longer, cost 30% less Bio-Cr, and shockwaves stun nearby superbugs."
    },
    {
      id: "deep_scan",
      tag: "Diagnostics",
      title: "Deep Scans",
      description: "Reveals Immune Flares 2s earlier, highlights imminent plasmid swaps, and slows transfer rate by 30%."
    },
    {
      id: "phage_cocktail",
      tag: "Virology",
      title: "Phage Pairing+",
      description: "Each Phage dose releases +4 faster bacteriophages with extended hunting lifespan."
    },
    {
      id: "bio_stabilizer",
      tag: "Patient Care",
      title: "Bio-Stabilizer",
      description: "Immediately restores +24% Patient Health and slows superbug decline rate by 25%."
    },
    {
      id: "flush_nozzle",
      tag: "Sterilization",
      title: "Pressurized Flush",
      description: "Emergency Flush clears +35% more surface bacteria and recharges 30% faster."
    }
  ];

  // src/simulation.ts
  var SECTOR_COUNT = 6;
  var MAX_BACTERIA = 135;
  var DISH_PLAY_RADIUS = 0.91;
  var Simulation = class {
    screen = "title";
    round = 1;
    roundTimer = 40;
    roundDuration = 40;
    health = 100;
    credits = 65;
    score = 0;
    highScore = 0;
    bestRound = 1;
    peakResistancePct = 0;
    time = 0;
    shakeTimer = 0;
    shakeIntensity = 0;
    envState = "normal";
    envTimer = 14;
    evolutionTrapTimer = 0;
    flareSpawnTimer = 9;
    phageCooldown = 0;
    phageMaxCooldown = 5.5;
    flushCooldown = 0;
    flushMaxCooldown = 9;
    hoveredSector = -1;
    selectedSector = 0;
    bacteria = [];
    phages = [];
    plasmidRings = [];
    particles = [];
    shockwaves = [];
    floatingTexts = [];
    flushWaves = [];
    sectors = [];
    courses;
    upgrades;
    offeredUpgrades = [];
    alert = { text: "", tone: "info", timer: 0 };
    nextEntityId = 1;
    sound;
    onStateChanged;
    onSaveMilestone;
    constructor(sound, callbacks) {
      this.sound = sound;
      this.onStateChanged = callbacks?.onStateChanged;
      this.onSaveMilestone = callbacks?.onSaveMilestone;
      this.courses = this.createInitialCourses();
      this.upgrades = this.createInitialUpgrades();
      this.sectors = this.createSectors();
      this.seedAmbientColony();
    }
    createInitialCourses() {
      return {
        amber: {
          id: "amber",
          active: false,
          progress: 0,
          duration: 7.5,
          cooldown: 0,
          maxCooldown: 4,
          cost: 18,
          suppressionTimer: 0
        },
        magenta: {
          id: "magenta",
          active: false,
          progress: 0,
          duration: 8,
          cooldown: 0,
          maxCooldown: 4.5,
          cost: 20,
          suppressionTimer: 0
        },
        violet: {
          id: "violet",
          active: false,
          progress: 0,
          duration: 8.5,
          cooldown: 0,
          maxCooldown: 5,
          cost: 22,
          suppressionTimer: 0
        }
      };
    }
    createInitialUpgrades() {
      return {
        targeted_catalyst: 0,
        shielded_agar: 0,
        deep_scan: 0,
        phage_cocktail: 0,
        bio_stabilizer: 0,
        flush_nozzle: 0
      };
    }
    createSectors() {
      const out = [];
      const step = Math.PI * 2 / SECTOR_COUNT;
      for (let i = 0; i < SECTOR_COUNT; i++) {
        out.push({
          index: i,
          startAngle: i * step - Math.PI / 2,
          endAngle: (i + 1) * step - Math.PI / 2,
          bufferTimer: 0,
          bufferMax: 5.5,
          flareTelegraph: 0,
          flareTelegraphMax: 3.4,
          flareActive: false,
          flareProgress: 0,
          flareBlocked: false,
          hoverAmount: 0
        });
      }
      return out;
    }
    seedAmbientColony() {
      this.bacteria = [];
      this.phages = [];
      this.plasmidRings = [];
      this.particles = [];
      this.shockwaves = [];
      this.floatingTexts = [];
      this.flushWaves = [];
      for (let i = 0; i < 24; i++) {
        const r = Math.sqrt(Math.random()) * 0.78;
        const theta = Math.random() * Math.PI * 2;
        const res = {};
        if (i < 3) res.amber = true;
        else if (i === 3) res.magenta = true;
        this.spawnBacterium(Math.cos(theta) * r, Math.sin(theta) * r, res);
      }
    }
    startNewGame() {
      this.screen = "playing";
      this.round = 1;
      this.health = 100;
      this.credits = 65;
      this.score = 0;
      this.peakResistancePct = 0;
      this.evolutionTrapTimer = 0;
      this.phageCooldown = 0;
      this.flushCooldown = 0;
      this.courses = this.createInitialCourses();
      this.upgrades = this.createInitialUpgrades();
      this.sectors = this.createSectors();
      this.startRound(1);
      this.setAlert("CONTAIN THE COLONY \xB7 FINISH FULL COURSES!", "info", 4);
      this.onStateChanged?.();
    }
    startRound(roundNum) {
      this.round = roundNum;
      this.roundDuration = Math.min(55, 36 + (roundNum - 1) * 4);
      this.roundTimer = this.roundDuration;
      this.envState = "normal";
      this.envTimer = 11 + Math.random() * 4;
      this.flareSpawnTimer = Math.max(5.5, 9.5 - roundNum * 0.6);
      this.evolutionTrapTimer = 0;
      this.phages = [];
      this.plasmidRings = [];
      this.shockwaves = [];
      this.flushWaves = [];
      for (const s of this.sectors) {
        s.bufferTimer = 0;
        s.flareTelegraph = 0;
        s.flareActive = false;
        s.flareProgress = 0;
        s.flareBlocked = false;
      }
      this.bacteria = [];
      const baseCount = Math.min(48, 22 + roundNum * 5);
      const resistantCount = Math.min(Math.floor(baseCount * 0.45), 3 + roundNum * 2);
      for (let i = 0; i < baseCount; i++) {
        const r = 0.14 + Math.sqrt(Math.random()) * 0.72;
        const theta = Math.random() * Math.PI * 2;
        const res = {};
        if (i < resistantCount) {
          const primary = ANTIBIOTIC_IDS[i % ANTIBIOTIC_IDS.length];
          res[primary] = true;
          if (roundNum >= 3 && i % 3 === 0) {
            res[ANTIBIOTIC_IDS[(i + 1) % ANTIBIOTIC_IDS.length]] = true;
          }
        }
        this.spawnBacterium(Math.cos(theta) * r, Math.sin(theta) * r, res);
      }
      this.credits = Math.min(140, this.credits + 20);
      this.screen = "playing";
      this.setAlert(`ROUND ${roundNum} \xB7 OBSERVE PLASMID SWAPS`, "info", 3.4);
      this.onStateChanged?.();
    }
    spawnBacterium(x, y, initialRes) {
      const shapes = ["bacillus", "coccus", "diplococcus"];
      const shape = shapes[Math.floor(Math.random() * shapes.length)];
      const angle = Math.random() * Math.PI * 2;
      const speed = 0.045 + Math.random() * 0.055;
      const res = {
        amber: Boolean(initialRes?.amber),
        magenta: Boolean(initialRes?.magenta),
        violet: Boolean(initialRes?.violet)
      };
      const resCount = this.countResistances(res);
      const maxHp = 100 + resCount * 28;
      const b = {
        id: this.nextEntityId++,
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        angle,
        spin: (Math.random() - 0.5) * 1.4,
        radius: shape === "bacillus" ? 0.032 : shape === "diplococcus" ? 0.03 : 0.026,
        shape,
        hp: maxHp,
        maxHp,
        resistances: res,
        divideTimer: 5.5 + Math.random() * 5,
        plasmidCooldown: 2.2 + Math.random() * 3,
        flashTimer: 0,
        damageFlash: 0,
        age: 0,
        sectorIndex: this.pointToSector(x, y),
        stunTimer: 0
      };
      this.bacteria.push(b);
      return b;
    }
    countResistances(res) {
      return (res.amber ? 1 : 0) + (res.magenta ? 1 : 0) + (res.violet ? 1 : 0);
    }
    getResistancePct() {
      if (this.bacteria.length === 0) return 0;
      let resistant = 0;
      for (const b of this.bacteria) {
        if (this.countResistances(b.resistances) > 0) resistant++;
      }
      return Math.round(resistant / this.bacteria.length * 100);
    }
    getResistantCount() {
      let resistant = 0;
      for (const b of this.bacteria) {
        if (this.countResistances(b.resistances) > 0) resistant++;
      }
      return resistant;
    }
    getActiveCourses() {
      return ANTIBIOTIC_IDS.filter((id) => this.courses[id].active);
    }
    getBufferCost() {
      return Math.max(7, Math.round(12 * Math.pow(0.75, this.upgrades.shielded_agar)));
    }
    pointToSector(x, y) {
      let angle = Math.atan2(y, x) + Math.PI / 2;
      if (angle < 0) angle += Math.PI * 2;
      const idx = Math.floor(angle / (Math.PI * 2) * SECTOR_COUNT) % SECTOR_COUNT;
      return idx;
    }
    setAlert(text, tone, duration = 3.2) {
      this.alert = { text, tone, timer: duration };
    }
    toggleAntibiotic(id) {
      if (this.screen !== "playing") return false;
      const course = this.courses[id];
      if (course.active) {
        const wasEarly = course.progress >= 0.08 && course.progress < 0.96;
        course.active = false;
        course.progress = 0;
        course.cooldown = 2;
        if (wasEarly) {
          this.triggerEvolutionTrap(id);
        } else {
          this.sound.playUiClick();
        }
        this.onStateChanged?.();
        return true;
      }
      if (course.cooldown > 0) return false;
      if (this.credits < course.cost) {
        this.setAlert("INSUFFICIENT BIO-CREDITS", "info", 1.8);
        return false;
      }
      this.credits -= course.cost;
      course.active = true;
      course.progress = 0;
      const speedBonus = Math.pow(0.8, this.upgrades.targeted_catalyst);
      course.duration = (id === "amber" ? 7.5 : id === "magenta" ? 8 : 8.5) * speedBonus;
      this.sound.playAntibioticStart(id);
      const activeNow = this.getActiveCourses();
      if (activeNow.length >= 2) {
        this.setAlert(`COMBO THERAPY ACTIVE (${activeNow.length}x SYNERGY)!`, "synergy", 3.4);
        this.addFloatingText(0, -0.18, "COMBO SYNERGY!", "#22e5b8");
      } else {
        this.setAlert(`${ANTIBIOTIC_NAMES[id].toUpperCase()} COURSE STARTED \xB7 DO NOT STOP EARLY`, "info", 2.8);
      }
      this.onStateChanged?.();
      return true;
    }
    triggerEvolutionTrap(id) {
      this.evolutionTrapTimer = 7.5;
      this.shakeTimer = 0.45;
      this.shakeIntensity = 0.018;
      this.sound.playEvolutionTrap();
      this.setAlert(
        `EVOLUTION TRAP! ${ANTIBIOTIC_NAMES[id].toUpperCase()} ABORTED \u2014 RESISTANT PLASMID SURGE!`,
        "danger",
        4.5
      );
      const candidates = this.bacteria.filter((b) => !b.resistances[id]);
      const mutateCount = Math.min(3, Math.max(1, Math.ceil(candidates.length * 0.14)));
      for (let i = 0; i < mutateCount && candidates.length > 0; i++) {
        const idx = Math.floor(Math.random() * candidates.length);
        const b = candidates.splice(idx, 1)[0];
        b.resistances[id] = true;
        b.maxHp += 28;
        b.hp = b.maxHp;
        b.flashTimer = 0.9;
        b.plasmidCooldown = 0.25;
        this.plasmidRings.push({
          x: b.x,
          y: b.y,
          radius: b.radius,
          maxRadius: 0.28,
          antibiotic: id,
          alpha: 1
        });
      }
      this.addFloatingText(0, 0, "EVOLUTION TRAP!", "#ff4d6d");
    }
    deployPhages() {
      if (this.screen !== "playing") return false;
      const cost = 24;
      if (this.phageCooldown > 0 || this.credits < cost) return false;
      this.credits -= cost;
      this.phageCooldown = this.phageMaxCooldown;
      const count = 6 + this.upgrades.phage_cocktail * 4;
      const lifespan = 9 + this.upgrades.phage_cocktail * 2.5;
      for (let i = 0; i < count; i++) {
        const angle = i / count * Math.PI * 2 + Math.random() * 0.3;
        this.phages.push({
          id: this.nextEntityId++,
          x: Math.cos(angle) * 0.12,
          y: Math.sin(angle) * 0.12,
          vx: Math.cos(angle) * 0.26,
          vy: Math.sin(angle) * 0.26,
          angle,
          targetId: null,
          life: lifespan,
          maxLife: lifespan
        });
      }
      this.sound.playPhageDeploy();
      this.setAlert("PHAGE PAIRING DEPLOYED \xB7 HUNTING RESISTANT STRAINS", "synergy", 2.8);
      this.addFloatingText(0, -0.05, `+${count} PHAGES`, "#38bdf8");
      this.onStateChanged?.();
      return true;
    }
    deployFlush() {
      if (this.screen !== "playing") return false;
      const cost = 28;
      if (this.flushCooldown > 0 || this.credits < cost) return false;
      this.credits -= cost;
      const cdScale = Math.pow(0.75, this.upgrades.flush_nozzle);
      this.flushCooldown = this.flushMaxCooldown * cdScale;
      this.flushWaves.push({
        radius: 0.04,
        maxRadius: 1,
        life: 0.75,
        maxLife: 0.75
      });
      const clearPower = 1 + this.upgrades.flush_nozzle * 0.35;
      let cleared = 0;
      const survivors = [];
      for (const b of this.bacteria) {
        const resCount = this.countResistances(b.resistances);
        const damage = (resCount === 0 ? 125 : resCount === 1 ? 82 : 55) * clearPower;
        b.hp -= damage;
        b.damageFlash = 0.35;
        if (b.hp <= 0) {
          cleared++;
          this.spawnBurst(b.x, b.y, "#34d399", 5);
        } else {
          const dist = Math.hypot(b.x, b.y) || 0.01;
          b.vx += b.x / dist * 0.18;
          b.vy += b.y / dist * 0.18;
          survivors.push(b);
        }
      }
      this.bacteria = survivors;
      this.score += cleared * 15;
      this.sound.playEmergencyFlush();
      this.shakeTimer = 0.25;
      this.shakeIntensity = 0.01;
      this.setAlert(`EMERGENCY FLUSH CLEARED ${cleared} SURFACE BACTERIA`, "info", 2.6);
      this.addFloatingText(0, 0.08, `FLUSH -${cleared}`, "#34d399");
      this.onStateChanged?.();
      return true;
    }
    bufferSector(sectorIndex) {
      if (this.screen !== "playing") return false;
      if (sectorIndex < 0 || sectorIndex >= SECTOR_COUNT) return false;
      const sector = this.sectors[sectorIndex];
      const cost = this.getBufferCost();
      if (this.credits < cost) {
        this.setAlert("LOW BIO-CREDITS FOR BUFFER", "info", 1.6);
        return false;
      }
      this.credits -= cost;
      const duration = 5.5 * (1 + this.upgrades.shielded_agar * 0.5);
      sector.bufferTimer = duration;
      sector.bufferMax = duration;
      this.selectedSector = sectorIndex;
      const mid = (sector.startAngle + sector.endAngle) / 2;
      this.addFloatingText(Math.cos(mid) * 0.58, Math.sin(mid) * 0.58, `S${sectorIndex + 1} BUFFERED`, "#34d399");
      this.sound.playBufferActivate();
      this.onStateChanged?.();
      return true;
    }
    triggerFlare(forcedSector) {
      const available = this.sectors.filter((s) => !s.flareActive && s.flareTelegraph <= 0);
      if (available.length === 0) return;
      const count = this.round >= 3 && available.length >= 2 && forcedSector === void 0 ? 2 : 1;
      const chosen = [];
      if (forcedSector !== void 0 && forcedSector >= 0 && forcedSector < SECTOR_COUNT) {
        chosen.push(this.sectors[forcedSector]);
      } else {
        for (let i = 0; i < count; i++) {
          const idx = Math.floor(Math.random() * available.length);
          chosen.push(available.splice(idx, 1)[0]);
        }
      }
      const telegraphDuration = 3.2 + this.upgrades.deep_scan * 1.8;
      const labels = [];
      for (const s of chosen) {
        s.flareTelegraph = telegraphDuration;
        s.flareTelegraphMax = telegraphDuration;
        s.flareActive = false;
        s.flareProgress = 0;
        s.flareBlocked = false;
        labels.push(`S${s.index + 1}`);
      }
      this.sound.playFlareAlert();
      this.setAlert(`IMMUNE FLARE INCOMING: ${labels.join(" & ")} \xB7 CLICK TO BUFFER!`, "danger", 3.6);
    }
    chooseUpgrade(id) {
      if (this.screen !== "upgrade") return;
      this.upgrades[id] = (this.upgrades[id] || 0) + 1;
      if (id === "bio_stabilizer") {
        this.health = Math.min(100, this.health + 24);
      }
      this.sound.playUiClick();
      this.startRound(this.round + 1);
    }
    openUpgradeShop(eradicated) {
      this.screen = "upgrade";
      this.bestRound = Math.max(this.bestRound, this.round + 1);
      if (eradicated) {
        this.score += 400 + this.round * 100;
        this.credits += 25;
        this.health = Math.min(100, this.health + 12);
      } else {
        this.score += 200 + this.round * 60;
        this.health = Math.min(100, this.health + 8);
      }
      this.highScore = Math.max(this.highScore, Math.round(this.score));
      if (this.round === 1) {
        this.offeredUpgrades = UPGRADE_CATALOG.slice(0, 3);
      } else {
        const pool = [...UPGRADE_CATALOG];
        this.offeredUpgrades = [];
        for (let i = 0; i < 3 && pool.length > 0; i++) {
          const idx = Math.floor(Math.random() * pool.length);
          this.offeredUpgrades.push(pool.splice(idx, 1)[0]);
        }
      }
      this.sound.playRoundClear();
      this.onSaveMilestone?.();
      this.onStateChanged?.();
    }
    step(dt) {
      const safeDt = Math.min(dt, 0.05);
      this.time += safeDt;
      if (this.shakeTimer > 0) {
        this.shakeTimer = Math.max(0, this.shakeTimer - safeDt);
      }
      if (this.alert.timer > 0) {
        this.alert.timer = Math.max(0, this.alert.timer - safeDt);
      }
      for (const s of this.sectors) {
        const target = s.index === this.hoveredSector ? 1 : 0;
        s.hoverAmount += (target - s.hoverAmount) * Math.min(1, safeDt * 12);
      }
      if (this.screen === "title") {
        this.stepAmbient(safeDt);
        return;
      }
      if (this.screen !== "playing") {
        this.stepVisualEffects(safeDt);
        return;
      }
      this.credits = Math.min(160, this.credits + safeDt * 5.2);
      if (this.phageCooldown > 0) this.phageCooldown = Math.max(0, this.phageCooldown - safeDt);
      if (this.flushCooldown > 0) this.flushCooldown = Math.max(0, this.flushCooldown - safeDt);
      if (this.evolutionTrapTimer > 0) this.evolutionTrapTimer = Math.max(0, this.evolutionTrapTimer - safeDt);
      this.stepEnvironment(safeDt);
      this.stepCourses(safeDt);
      this.stepSectorsAndFlares(safeDt);
      this.stepBacteria(safeDt);
      this.stepPhages(safeDt);
      this.stepVisualEffects(safeDt);
      this.stepPatientHealth(safeDt);
      this.roundTimer -= safeDt;
      const resistPct = this.getResistancePct();
      if (resistPct > this.peakResistancePct) this.peakResistancePct = resistPct;
      if (this.health <= 0) {
        this.health = 0;
        this.screen = "gameover";
        this.highScore = Math.max(this.highScore, Math.round(this.score));
        this.sound.playGameOver();
        this.onSaveMilestone?.();
        this.onStateChanged?.();
        return;
      }
      if (this.bacteria.length === 0) {
        this.openUpgradeShop(true);
        return;
      }
      if (this.roundTimer <= 0) {
        this.openUpgradeShop(false);
      }
    }
    stepAmbient(dt) {
      for (const b of this.bacteria) {
        b.age += dt;
        b.angle += b.spin * dt * 0.5;
        b.x += b.vx * dt * 0.65;
        b.y += b.vy * dt * 0.65;
        const dist = Math.hypot(b.x, b.y);
        if (dist > DISH_PLAY_RADIUS) {
          const nx = b.x / dist;
          const ny = b.y / dist;
          b.x = nx * DISH_PLAY_RADIUS;
          b.y = ny * DISH_PLAY_RADIUS;
          const dot = b.vx * nx + b.vy * ny;
          b.vx -= 2 * dot * nx;
          b.vy -= 2 * dot * ny;
        }
        b.plasmidCooldown -= dt;
        if (b.plasmidCooldown <= 0 && this.countResistances(b.resistances) > 0) {
          b.plasmidCooldown = 4.5 + Math.random() * 3.5;
          const ab = ANTIBIOTIC_IDS.find((id) => b.resistances[id]) || "amber";
          this.plasmidRings.push({
            x: b.x,
            y: b.y,
            radius: b.radius,
            maxRadius: 0.22,
            antibiotic: ab,
            alpha: 0.85
          });
        }
      }
      this.stepVisualEffects(dt);
    }
    stepEnvironment(dt) {
      this.envTimer -= dt;
      if (this.envTimer <= 0) {
        if (this.envState === "normal") {
          this.envState = Math.random() < 0.52 ? "nutrient_surge" : "temp_drop";
          this.envTimer = 9.5;
          this.sound.playEnvShift(this.envState);
          if (this.envState === "nutrient_surge") {
            this.setAlert("NUTRIENT SURGE! BACTERIAL GROWTH ACCELERATED", "info", 3.2);
          } else {
            this.setAlert("TEMPERATURE DROP (28\xB0C) \xB7 METABOLISM & MUTATION SLOWED", "info", 3.2);
          }
        } else {
          this.envState = "normal";
          this.envTimer = 11 + Math.random() * 4;
        }
      }
    }
    stepCourses(dt) {
      for (const id of ANTIBIOTIC_IDS) {
        const c = this.courses[id];
        if (c.cooldown > 0) c.cooldown = Math.max(0, c.cooldown - dt);
        if (c.suppressionTimer > 0) c.suppressionTimer = Math.max(0, c.suppressionTimer - dt);
        if (c.active) {
          c.progress += dt / c.duration;
          if (c.progress >= 1) {
            c.active = false;
            c.progress = 0;
            c.cooldown = c.maxCooldown;
            c.suppressionTimer = 4.5;
            this.onCourseCompleted(id);
          }
        }
      }
    }
    onCourseCompleted(id) {
      this.credits = Math.min(160, this.credits + 16);
      this.score += 140;
      this.sound.playAntibioticComplete();
      this.setAlert(`${ANTIBIOTIC_NAMES[id].toUpperCase()} FULL COURSE COMPLETE! +16 BIO-CR`, "synergy", 3.2);
      this.addFloatingText(0, -0.14, "FULL COURSE +16 CR", ANTIBIOTIC_COLORS[id]);
      for (const b of this.bacteria) {
        if (!b.resistances[id]) {
          b.hp -= 55;
          b.damageFlash = 0.4;
        } else if (this.countResistances(b.resistances) === 1) {
          b.hp -= 20;
          b.stunTimer = 1.4;
        }
      }
    }
    stepSectorsAndFlares(dt) {
      this.flareSpawnTimer -= dt;
      if (this.flareSpawnTimer <= 0) {
        this.triggerFlare();
        this.flareSpawnTimer = Math.max(7, 12.5 - this.round * 0.7);
      }
      for (const s of this.sectors) {
        if (s.bufferTimer > 0) {
          s.bufferTimer = Math.max(0, s.bufferTimer - dt);
        }
        if (s.flareTelegraph > 0) {
          s.flareTelegraph -= dt;
          if (s.flareTelegraph <= 0) {
            s.flareTelegraph = 0;
            s.flareActive = true;
            s.flareProgress = 0;
            s.flareBlocked = false;
          }
        }
        if (s.flareActive) {
          s.flareProgress += dt * 0.62;
          if (!s.flareBlocked && s.bufferTimer > 0 && s.flareProgress >= 0.22) {
            s.flareBlocked = true;
            s.flareActive = false;
            s.flareProgress = 0;
            this.onFlareBlocked(s);
            continue;
          }
          if (s.flareProgress >= 1) {
            s.flareActive = false;
            s.flareProgress = 0;
            if (!s.flareBlocked) {
              const tissueDamage = Math.max(4, 9.5 * Math.pow(0.82, this.upgrades.bio_stabilizer));
              this.health = Math.max(0, this.health - tissueDamage);
              this.shakeTimer = 0.35;
              this.shakeIntensity = 0.015;
              const mid = (s.startAngle + s.endAngle) / 2;
              this.addFloatingText(
                Math.cos(mid) * 0.55,
                Math.sin(mid) * 0.55,
                `INFLAMMATION -${Math.round(tissueDamage)}%`,
                "#ff4d6d"
              );
              this.setAlert(`SECTOR S${s.index + 1} UNBUFFERED! IMMUNE FLARE DAMAGED PATIENT`, "danger", 2.8);
            }
          }
        }
      }
    }
    onFlareBlocked(s) {
      this.credits = Math.min(160, this.credits + 15);
      this.score += 160;
      this.shakeTimer = 0.28;
      this.shakeIntensity = 0.012;
      this.sound.playBufferShockwave();
      this.shockwaves.push({
        sectorIndex: s.index,
        radius: 0.78,
        maxRadius: 1.08,
        color: "#34d399",
        life: 0.65,
        maxLife: 0.65,
        width: 9
      });
      this.shockwaves.push({
        sectorIndex: s.index,
        radius: 0.72,
        maxRadius: 0.14,
        color: "#6ee7b7",
        life: 0.55,
        maxLife: 0.55,
        width: 6
      });
      for (let i = 0; i < 16; i++) {
        const t = i / 15;
        const ang = s.startAngle + (s.endAngle - s.startAngle) * t;
        const px = Math.cos(ang) * 0.82;
        const py = Math.sin(ang) * 0.82;
        this.particles.push({
          x: px,
          y: py,
          vx: Math.cos(ang) * (0.15 + Math.random() * 0.25),
          vy: Math.sin(ang) * (0.15 + Math.random() * 0.25),
          radius: 0.012 + Math.random() * 0.01,
          color: i % 2 === 0 ? "#34d399" : "#e0f2fe",
          life: 0.55,
          maxLife: 0.55
        });
      }
      const stunDur = 1.6 + this.upgrades.shielded_agar * 1.4;
      for (const b of this.bacteria) {
        if (b.sectorIndex === s.index) {
          b.stunTimer = Math.max(b.stunTimer, stunDur);
          if (this.upgrades.shielded_agar > 0) {
            b.hp -= 35 * this.upgrades.shielded_agar;
            b.damageFlash = 0.35;
          }
        }
      }
      const mid = (s.startAngle + s.endAngle) / 2;
      this.addFloatingText(Math.cos(mid) * 0.52, Math.sin(mid) * 0.52, "WAVE BLOCKED! +15 CR", "#34d399");
      this.setAlert(`SECTOR S${s.index + 1} BUFFER BLOCKED IMMUNE WAVE!`, "synergy", 2.4);
    }
    stepBacteria(dt) {
      const activeCourses = this.getActiveCourses();
      const isCombo = activeCourses.length >= 2;
      const catalystBonus = 1 + this.upgrades.targeted_catalyst * 0.35;
      const envSpeed = this.envState === "temp_drop" ? 0.55 : this.envState === "nutrient_surge" ? 1.35 : 1;
      const envGrowth = this.envState === "temp_drop" ? 0.5 : this.envState === "nutrient_surge" ? 1.7 : 1;
      const trapMult = this.evolutionTrapTimer > 0 ? 2.6 : 1;
      const deepScanSlow = Math.pow(0.7, this.upgrades.deep_scan);
      const newlySpawned = [];
      const survivors = [];
      for (let i = 0; i < this.bacteria.length; i++) {
        const b = this.bacteria[i];
        b.age += dt;
        if (b.flashTimer > 0) b.flashTimer = Math.max(0, b.flashTimer - dt);
        if (b.damageFlash > 0) b.damageFlash = Math.max(0, b.damageFlash - dt);
        if (b.stunTimer > 0) b.stunTimer = Math.max(0, b.stunTimer - dt);
        const moveMult = (b.stunTimer > 0 ? 0.2 : 1) * envSpeed;
        b.angle += b.spin * dt * moveMult;
        b.x += b.vx * dt * moveMult;
        b.y += b.vy * dt * moveMult;
        b.vx += (Math.random() - 0.5) * 0.08 * dt;
        b.vy += (Math.random() - 0.5) * 0.08 * dt;
        const spd = Math.hypot(b.vx, b.vy);
        if (spd > 0.14) {
          b.vx = b.vx / spd * 0.14;
          b.vy = b.vy / spd * 0.14;
        }
        const dist = Math.hypot(b.x, b.y);
        if (dist > DISH_PLAY_RADIUS - b.radius) {
          const nx = b.x / (dist || 1);
          const ny = b.y / (dist || 1);
          b.x = nx * (DISH_PLAY_RADIUS - b.radius);
          b.y = ny * (DISH_PLAY_RADIUS - b.radius);
          const dot = b.vx * nx + b.vy * ny;
          if (dot > 0) {
            b.vx -= 1.8 * dot * nx;
            b.vy -= 1.8 * dot * ny;
          }
        }
        b.sectorIndex = this.pointToSector(b.x, b.y);
        if (activeCourses.length > 0) {
          let effectiveDrugs = 0;
          for (const ab of activeCourses) {
            if (!b.resistances[ab]) {
              effectiveDrugs++;
            }
          }
          if (effectiveDrugs > 0) {
            const baseDps = 28 * effectiveDrugs * (isCombo ? 1.35 * catalystBonus : 1);
            b.hp -= baseDps * dt;
            b.damageFlash = 0.15;
            const singleDrug = activeCourses.length === 1;
            const ab = activeCourses[0];
            const suppressed = this.courses[ab].suppressionTimer > 0;
            const mutRate = (singleDrug ? 0.032 : 8e-3) * (this.envState === "temp_drop" ? 0.45 : 1) * (suppressed ? 0.3 : 1) * (1 + (this.round - 1) * 0.12);
            if (Math.random() < mutRate * dt) {
              const targetAb = activeCourses[Math.floor(Math.random() * activeCourses.length)];
              if (!b.resistances[targetAb]) {
                b.resistances[targetAb] = true;
                b.maxHp += 28;
                b.hp = Math.min(b.maxHp, b.hp + 45);
                b.flashTimer = 0.7;
                this.plasmidRings.push({
                  x: b.x,
                  y: b.y,
                  radius: b.radius,
                  maxRadius: 0.18,
                  antibiotic: targetAb,
                  alpha: 0.9
                });
              }
            }
          }
        }
        if (b.hp <= 0) {
          const resCount2 = this.countResistances(b.resistances);
          this.score += 18 + resCount2 * 16;
          this.credits = Math.min(160, this.credits + (resCount2 > 0 ? 2 : 0.8));
          this.spawnBurst(b.x, b.y, resCount2 > 0 ? "#ffb020" : "#22e5b8", 5);
          continue;
        }
        const resCount = this.countResistances(b.resistances);
        const divRate = envGrowth * (resCount > 0 && this.evolutionTrapTimer > 0 ? 1.85 : 1);
        b.divideTimer -= dt * divRate;
        if (b.divideTimer <= 0 && this.bacteria.length + newlySpawned.length < MAX_BACTERIA) {
          b.divideTimer = Math.max(4.4, 8.2 - this.round * 0.35) + Math.random() * 2.8;
          const offsetAng = Math.random() * Math.PI * 2;
          const nx = b.x + Math.cos(offsetAng) * 0.04;
          const ny = b.y + Math.sin(offsetAng) * 0.04;
          if (Math.hypot(nx, ny) < DISH_PLAY_RADIUS - 0.04) {
            const child = this.createChildBacterium(b, nx, ny);
            newlySpawned.push(child);
          }
        }
        if (resCount > 0 && b.stunTimer <= 0) {
          b.plasmidCooldown -= dt * trapMult * deepScanSlow * (this.envState === "temp_drop" ? 0.6 : 1);
          if (b.plasmidCooldown <= 0) {
            b.plasmidCooldown = (3.4 + Math.random() * 2.5) / Math.min(2.2, 1 + (this.round - 1) * 0.12);
            this.attemptPlasmidTransfer(b);
          }
        }
        survivors.push(b);
      }
      for (let i = 0; i < survivors.length; i++) {
        const a = survivors[i];
        for (let j = i + 1; j < survivors.length; j++) {
          const b = survivors[j];
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const minDist = (a.radius + b.radius) * 1.18;
          const dSq = dx * dx + dy * dy;
          if (dSq > 1e-5 && dSq < minDist * minDist) {
            const d = Math.sqrt(dSq);
            const push = (minDist - d) * 0.35;
            const nx = dx / d;
            const ny = dy / d;
            a.x -= nx * push;
            a.y -= ny * push;
            b.x += nx * push;
            b.y += ny * push;
          }
        }
      }
      this.bacteria = survivors.concat(newlySpawned);
    }
    createChildBacterium(parent, x, y) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 0.045 + Math.random() * 0.05;
      const res = { ...parent.resistances };
      const resCount = this.countResistances(res);
      const maxHp = 100 + resCount * 28;
      return {
        id: this.nextEntityId++,
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        angle,
        spin: (Math.random() - 0.5) * 1.4,
        radius: parent.radius,
        shape: parent.shape,
        hp: maxHp,
        maxHp,
        resistances: res,
        divideTimer: 6.5 + Math.random() * 4,
        plasmidCooldown: 2.5 + Math.random() * 3,
        flashTimer: 0.25,
        damageFlash: 0,
        age: 0,
        sectorIndex: this.pointToSector(x, y),
        stunTimer: 0
      };
    }
    attemptPlasmidTransfer(donor) {
      const held = ANTIBIOTIC_IDS.filter((id) => donor.resistances[id]);
      if (held.length === 0) return;
      const plasmid = held[Math.floor(Math.random() * held.length)];
      const transferRadius = this.evolutionTrapTimer > 0 ? 0.26 : 0.19;
      let recipient = null;
      let bestDist = transferRadius;
      for (const other of this.bacteria) {
        if (other.id === donor.id || other.resistances[plasmid]) continue;
        const d = Math.hypot(other.x - donor.x, other.y - donor.y);
        if (d < bestDist) {
          bestDist = d;
          recipient = other;
        }
      }
      if (recipient) {
        recipient.resistances[plasmid] = true;
        recipient.maxHp += 28;
        recipient.hp = Math.min(recipient.maxHp, recipient.hp + 20);
        recipient.flashTimer = 0.65;
        this.plasmidRings.push({
          x: donor.x,
          y: donor.y,
          radius: donor.radius,
          maxRadius: Math.max(0.14, bestDist + 0.05),
          antibiotic: plasmid,
          alpha: 1,
          targetX: recipient.x,
          targetY: recipient.y
        });
        this.sound.playPlasmidPing(plasmid);
      }
    }
    stepPhages(dt) {
      const speed = 0.48 + this.upgrades.phage_cocktail * 0.08;
      const alive = [];
      for (const p of this.phages) {
        p.life -= dt;
        if (p.life <= 0) continue;
        let target = null;
        let bestScore = -Infinity;
        for (const b of this.bacteria) {
          const resCount = this.countResistances(b.resistances);
          if (resCount === 0) continue;
          const d = Math.hypot(b.x - p.x, b.y - p.y);
          const s = resCount * 1.4 - d * 2.2;
          if (s > bestScore) {
            bestScore = s;
            target = b;
          }
        }
        if (target) {
          const dx = target.x - p.x;
          const dy = target.y - p.y;
          const d = Math.hypot(dx, dy) || 1e-3;
          const desiredVx = dx / d * speed;
          const desiredVy = dy / d * speed;
          p.vx += (desiredVx - p.vx) * Math.min(1, dt * 8);
          p.vy += (desiredVy - p.vy) * Math.min(1, dt * 8);
          if (d < target.radius + 0.025) {
            target.hp -= 145;
            target.damageFlash = 0.45;
            this.spawnBurst(target.x, target.y, "#38bdf8", 7);
            this.sound.playPhageLyse();
            if (target.hp <= 0) {
              this.score += 45;
              this.credits = Math.min(160, this.credits + 4);
              this.addFloatingText(target.x, target.y, "LYSED!", "#38bdf8");
            }
            continue;
          }
        } else {
          const ang = Math.atan2(p.vy, p.vx) + dt * 1.5;
          p.vx = Math.cos(ang) * speed * 0.5;
          p.vy = Math.sin(ang) * speed * 0.5;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.angle = Math.atan2(p.vy, p.vx);
        const dist = Math.hypot(p.x, p.y);
        if (dist > DISH_PLAY_RADIUS) {
          p.x = p.x / dist * DISH_PLAY_RADIUS;
          p.y = p.y / dist * DISH_PLAY_RADIUS;
        }
        alive.push(p);
      }
      this.phages = alive;
    }
    stepPatientHealth(dt) {
      const total = this.bacteria.length;
      let resistant = 0;
      let superbugs = 0;
      for (const b of this.bacteria) {
        const r = this.countResistances(b.resistances);
        if (r >= 1) resistant++;
        if (r >= 2) superbugs++;
      }
      const stabMult = Math.pow(0.75, this.upgrades.bio_stabilizer);
      const loadPressure = Math.max(0, total - 38) * 0.085;
      const resistPressure = Math.max(0, resistant - 10) * 0.14 + superbugs * 0.26;
      const drain = (loadPressure + resistPressure) * stabMult;
      if (drain > 0.05) {
        this.health = Math.max(0, this.health - drain * dt);
      } else if (total < 16) {
        this.health = Math.min(100, this.health + 1.2 * dt);
      }
    }
    stepVisualEffects(dt) {
      const nextRings = [];
      for (const ring of this.plasmidRings) {
        ring.radius += (ring.maxRadius - ring.radius) * Math.min(1, dt * 6.5) + dt * 0.08;
        ring.alpha -= dt * 1.35;
        if (ring.alpha > 0.02) nextRings.push(ring);
      }
      this.plasmidRings = nextRings;
      const nextParticles = [];
      for (const p of this.particles) {
        p.life -= dt;
        if (p.life <= 0) continue;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= 0.94;
        p.vy *= 0.94;
        nextParticles.push(p);
      }
      this.particles = nextParticles;
      const nextWaves = [];
      for (const w of this.shockwaves) {
        w.life -= dt;
        if (w.life <= 0) continue;
        const t = 1 - w.life / w.maxLife;
        w.radius += (w.maxRadius - w.radius) * Math.min(1, dt * (5 + t * 4));
        nextWaves.push(w);
      }
      this.shockwaves = nextWaves;
      const nextFlush = [];
      for (const f of this.flushWaves) {
        f.life -= dt;
        if (f.life <= 0) continue;
        const t = 1 - f.life / f.maxLife;
        f.radius = 0.04 + (f.maxRadius - 0.04) * (1 - Math.pow(1 - t, 3));
        nextFlush.push(f);
      }
      this.flushWaves = nextFlush;
      const nextTexts = [];
      for (const ft of this.floatingTexts) {
        ft.life -= dt;
        if (ft.life <= 0) continue;
        ft.y += ft.vy * dt;
        nextTexts.push(ft);
      }
      this.floatingTexts = nextTexts;
    }
    spawnBurst(x, y, color, count) {
      for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 0.08 + Math.random() * 0.22;
        this.particles.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          radius: 8e-3 + Math.random() * 8e-3,
          color,
          life: 0.45 + Math.random() * 0.25,
          maxLife: 0.7
        });
      }
    }
    addFloatingText(x, y, text, color) {
      this.floatingTexts.push({
        x,
        y,
        vy: -0.12,
        text,
        color,
        life: 1.25,
        maxLife: 1.25
      });
    }
  };

  // src/renderer.ts
  var DishRenderer = class {
    canvas;
    ctx;
    dpr = 1;
    layout = { cx: 640, cy: 360, radius: 220, width: 1280, height: 720 };
    constructor(canvas) {
      this.canvas = canvas;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Could not acquire 2D canvas context");
      this.ctx = ctx;
      this.resize();
    }
    resize() {
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = window.innerWidth;
      const h = window.innerHeight;
      this.canvas.width = Math.floor(w * this.dpr);
      this.canvas.height = Math.floor(h * this.dpr);
      this.canvas.style.width = `${w}px`;
      this.canvas.style.height = `${h}px`;
      const topPad = h < 460 ? 58 : 88;
      const bottomPad = h < 460 ? 64 : 106;
      const availH = Math.max(120, h - topPad - bottomPad);
      const availW = Math.max(160, w - 32);
      const radius = Math.max(70, Math.min(availW, availH) * 0.47);
      this.layout = {
        cx: w * 0.5,
        cy: topPad + availH * 0.5,
        radius,
        width: w,
        height: h
      };
    }
    screenToDish(clientX, clientY) {
      const rect = this.canvas.getBoundingClientRect();
      const sx = clientX - rect.left;
      const sy = clientY - rect.top;
      const x = (sx - this.layout.cx) / this.layout.radius;
      const y = (sy - this.layout.cy) / this.layout.radius;
      return { x, y, dist: Math.hypot(x, y) };
    }
    render(sim) {
      const ctx = this.ctx;
      const { width, height, cx, cy, radius } = this.layout;
      ctx.save();
      ctx.scale(this.dpr, this.dpr);
      this.drawLabBackground(ctx, width, height, cx, cy, radius, sim.time);
      let shakeX = 0;
      let shakeY = 0;
      if (sim.shakeTimer > 0) {
        const mag = sim.shakeIntensity * radius * (sim.shakeTimer / 0.45);
        shakeX = (Math.random() - 0.5) * 2 * mag;
        shakeY = (Math.random() - 0.5) * 2 * mag;
      }
      ctx.save();
      ctx.translate(cx + shakeX, cy + shakeY);
      this.drawDishBase(ctx, radius, sim);
      this.drawSectors(ctx, radius, sim);
      this.drawActiveCourseTint(ctx, radius, sim);
      ctx.save();
      ctx.beginPath();
      ctx.arc(0, 0, radius * 0.96, 0, Math.PI * 2);
      ctx.clip();
      this.drawPlasmidRings(ctx, radius, sim);
      this.drawFlushWaves(ctx, radius, sim);
      this.drawBacteria(ctx, radius, sim);
      this.drawPhages(ctx, radius, sim);
      this.drawParticles(ctx, radius, sim);
      ctx.restore();
      this.drawShockwaves(ctx, radius, sim);
      this.drawDishRim(ctx, radius, sim);
      this.drawFloatingTexts(ctx, radius, sim);
      ctx.restore();
      ctx.restore();
    }
    drawLabBackground(ctx, w, h, cx, cy, radius, time) {
      const bgGrad = ctx.createRadialGradient(cx, cy, radius * 0.25, cx, cy, Math.max(w, h) * 0.78);
      bgGrad.addColorStop(0, "#0a1829");
      bgGrad.addColorStop(0.55, "#060e1a");
      bgGrad.addColorStop(1, "#03060c");
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, w, h);
      ctx.save();
      ctx.strokeStyle = "rgba(56, 189, 248, 0.055)";
      ctx.lineWidth = 1;
      const grid = 48;
      const offsetX = cx % grid;
      const offsetY = cy % grid;
      ctx.beginPath();
      for (let x = offsetX; x < w; x += grid) {
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
      }
      for (let y = offsetY; y < h; y += grid) {
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
      }
      ctx.stroke();
      ctx.strokeStyle = "rgba(34, 229, 184, 0.09)";
      ctx.setLineDash([4, 10]);
      ctx.beginPath();
      ctx.arc(cx, cy, radius * 1.13, time * 0.06, time * 0.06 + Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }
    drawDishBase(ctx, radius, sim) {
      const glowColor = sim.evolutionTrapTimer > 0 ? "rgba(255, 77, 109, 0.28)" : sim.envState === "nutrient_surge" ? "rgba(132, 204, 22, 0.24)" : sim.envState === "temp_drop" ? "rgba(56, 189, 248, 0.28)" : "rgba(34, 229, 184, 0.22)";
      const outerGlow = ctx.createRadialGradient(0, 0, radius * 0.85, 0, 0, radius * 1.18);
      outerGlow.addColorStop(0, glowColor);
      outerGlow.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = outerGlow;
      ctx.beginPath();
      ctx.arc(0, 0, radius * 1.18, 0, Math.PI * 2);
      ctx.fill();
      const agarGrad = ctx.createRadialGradient(0, -radius * 0.12, radius * 0.08, 0, 0, radius);
      if (sim.envState === "nutrient_surge") {
        agarGrad.addColorStop(0, "#0f2d27");
        agarGrad.addColorStop(0.65, "#0b221e");
        agarGrad.addColorStop(1, "#071717");
      } else if (sim.envState === "temp_drop") {
        agarGrad.addColorStop(0, "#0a253b");
        agarGrad.addColorStop(0.65, "#071b2d");
        agarGrad.addColorStop(1, "#051220");
      } else {
        agarGrad.addColorStop(0, "#0c2434");
        agarGrad.addColorStop(0.68, "#081927");
        agarGrad.addColorStop(1, "#05111b");
      }
      ctx.fillStyle = agarGrad;
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "rgba(56, 189, 248, 0.08)";
      ctx.lineWidth = 1;
      for (const frac of [0.32, 0.64]) {
        ctx.beginPath();
        ctx.arc(0, 0, radius * frac, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    drawSectors(ctx, radius, sim) {
      for (const s of sim.sectors) {
        if (s.hoverAmount > 0.02 && sim.screen === "playing") {
          ctx.fillStyle = `rgba(56, 189, 248, ${0.08 * s.hoverAmount})`;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.arc(0, 0, radius * 0.96, s.startAngle, s.endAngle);
          ctx.closePath();
          ctx.fill();
        }
        if (s.bufferTimer > 0) {
          const frac = Math.min(1, s.bufferTimer / s.bufferMax);
          const pulse = 0.85 + 0.15 * Math.sin(sim.time * 8 + s.index);
          ctx.save();
          ctx.fillStyle = `rgba(52, 211, 153, ${0.13 * frac * pulse})`;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.arc(0, 0, radius * 0.95, s.startAngle, s.endAngle);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = `rgba(110, 231, 183, ${0.55 + 0.4 * frac})`;
          ctx.lineWidth = 4.5;
          ctx.shadowColor = "#34d399";
          ctx.shadowBlur = 14;
          ctx.beginPath();
          ctx.arc(0, 0, radius * 0.92, s.startAngle + 0.04, s.endAngle - 0.04);
          ctx.stroke();
          ctx.restore();
        }
        if (s.flareTelegraph > 0) {
          const urgency = 1 - s.flareTelegraph / s.flareTelegraphMax;
          const blink = 0.5 + 0.5 * Math.sin(sim.time * (10 + urgency * 14));
          ctx.save();
          ctx.fillStyle = `rgba(255, 77, 109, ${0.1 + 0.16 * blink})`;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.arc(0, 0, radius * 0.96, s.startAngle, s.endAngle);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = `rgba(255, 77, 109, ${0.55 + 0.45 * blink})`;
          ctx.lineWidth = 4;
          ctx.setLineDash([8, 6]);
          ctx.beginPath();
          ctx.arc(0, 0, radius * 0.95, s.startAngle + 0.03, s.endAngle - 0.03);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.restore();
        }
        if (s.flareActive) {
          this.drawImmuneWave(ctx, radius, s, sim.time);
        }
        ctx.strokeStyle = "rgba(56, 189, 248, 0.16)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(s.startAngle) * radius, Math.sin(s.startAngle) * radius);
        ctx.stroke();
      }
    }
    drawImmuneWave(ctx, radius, s, time) {
      const waveR = radius * (0.98 - s.flareProgress * 0.86);
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.strokeStyle = "rgba(255, 107, 139, 0.85)";
      ctx.lineWidth = 7;
      ctx.shadowColor = "#ff4d6d";
      ctx.shadowBlur = 16;
      ctx.beginPath();
      ctx.arc(0, 0, Math.max(8, waveR), s.startAngle + 0.04, s.endAngle - 0.04);
      ctx.stroke();
      const wbcCount = 4;
      for (let i = 0; i < wbcCount; i++) {
        const t = (i + 0.5) / wbcCount;
        const ang = s.startAngle + (s.endAngle - s.startAngle) * t;
        const wx = Math.cos(ang) * waveR;
        const wy = Math.sin(ang) * waveR;
        const cellR = Math.max(7, radius * 0.055);
        ctx.fillStyle = "rgba(248, 250, 252, 0.88)";
        ctx.beginPath();
        const lobes = 7;
        for (let k = 0; k <= lobes; k++) {
          const la = k / lobes * Math.PI * 2 + time * 2.5 + i;
          const lr = cellR * (0.82 + 0.22 * Math.sin(k * 3 + time * 6));
          const px = wx + Math.cos(la) * lr;
          const py = wy + Math.sin(la) * lr;
          if (k === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = "rgba(255, 77, 109, 0.78)";
        ctx.beginPath();
        ctx.arc(wx - cellR * 0.2, wy, cellR * 0.28, 0, Math.PI * 2);
        ctx.arc(wx + cellR * 0.22, wy + cellR * 0.12, cellR * 0.24, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    drawActiveCourseTint(ctx, radius, sim) {
      const active = sim.getActiveCourses();
      if (active.length === 0) return;
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      for (const id of active) {
        const c = sim.courses[id];
        const pulse = 0.05 + 0.03 * Math.sin(sim.time * 5);
        const grad = ctx.createRadialGradient(0, 0, radius * 0.1, 0, 0, radius);
        grad.addColorStop(0, "rgba(0,0,0,0)");
        grad.addColorStop(1, this.hexToRgba(ANTIBIOTIC_COLORS[id], pulse + 0.05 * c.progress));
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(0, 0, radius * 0.96, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    drawPlasmidRings(ctx, radius, sim) {
      if (sim.plasmidRings.length === 0) return;
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      for (const ring of sim.plasmidRings) {
        const color = ANTIBIOTIC_COLORS[ring.antibiotic];
        const px = ring.x * radius;
        const py = ring.y * radius;
        const r = ring.radius * radius;
        ctx.strokeStyle = this.hexToRgba(color, ring.alpha * 0.9);
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.arc(px, py, r, 0, Math.PI * 2);
        ctx.stroke();
        if (r > 6) {
          ctx.strokeStyle = this.hexToRgba(color, ring.alpha * 0.4);
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.arc(px, py, r * 0.72, 0, Math.PI * 2);
          ctx.stroke();
        }
        if (ring.targetX !== void 0 && ring.targetY !== void 0 && ring.alpha > 0.35) {
          ctx.strokeStyle = this.hexToRgba(color, ring.alpha * 0.75);
          ctx.lineWidth = 1.6;
          ctx.setLineDash([4, 3]);
          ctx.beginPath();
          ctx.moveTo(px, py);
          ctx.lineTo(ring.targetX * radius, ring.targetY * radius);
          ctx.stroke();
          ctx.setLineDash([]);
        }
      }
      ctx.restore();
    }
    drawFlushWaves(ctx, radius, sim) {
      if (sim.flushWaves.length === 0) return;
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      for (const f of sim.flushWaves) {
        const alpha = f.life / f.maxLife;
        const r = f.radius * radius;
        ctx.strokeStyle = `rgba(52, 211, 153, ${alpha * 0.85})`;
        ctx.lineWidth = 10 * alpha + 2;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = `rgba(34, 229, 184, ${alpha * 0.14})`;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    drawBacteria(ctx, radius, sim) {
      const deepScan = sim.upgrades.deep_scan > 0;
      for (const b of sim.bacteria) {
        const px = b.x * radius;
        const py = b.y * radius;
        const br = Math.max(5.5, b.radius * radius);
        const held = ANTIBIOTIC_IDS.filter((id) => b.resistances[id]);
        const isSuperbug = held.length >= 2;
        ctx.save();
        ctx.translate(px, py);
        if (deepScan && held.length > 0 && b.plasmidCooldown < 1.1) {
          ctx.strokeStyle = "rgba(56, 189, 248, 0.65)";
          ctx.lineWidth = 1.2;
          ctx.setLineDash([3, 3]);
          ctx.beginPath();
          ctx.arc(0, 0, br * 1.9, sim.time * 3, sim.time * 3 + Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
        }
        if (held.length > 0) {
          ctx.save();
          ctx.globalCompositeOperation = "lighter";
          held.forEach((ab, idx) => {
            const ringR = br * (1.35 + idx * 0.3);
            ctx.strokeStyle = this.hexToRgba(ANTIBIOTIC_COLORS[ab], isSuperbug ? 0.92 : 0.78);
            ctx.lineWidth = isSuperbug ? 2.1 : 1.7;
            ctx.beginPath();
            ctx.arc(0, 0, ringR, 0, Math.PI * 2);
            ctx.stroke();
          });
          if (isSuperbug) {
            const pulse = 0.65 + 0.35 * Math.sin(sim.time * 9 + b.id);
            ctx.fillStyle = `rgba(255, 46, 147, ${0.18 * pulse})`;
            ctx.beginPath();
            ctx.arc(0, 0, br * 1.85, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }
        ctx.rotate(b.angle);
        const coreFill = held.length === 0 ? "#22e5b8" : held.length === 1 ? ANTIBIOTIC_COLORS[held[0]] : "#ff4d6d";
        const bodyAlpha = b.stunTimer > 0 ? 0.55 : 0.94;
        const hitPulse = b.damageFlash > 0 ? 0.45 + 0.55 * Math.sin(sim.time * 28 + b.id) : 0;
        ctx.fillStyle = this.hexToRgba(coreFill, bodyAlpha * (0.42 + hitPulse * 0.2));
        ctx.strokeStyle = hitPulse > 0.72 ? "rgba(255, 255, 255, 0.92)" : this.hexToRgba(coreFill, bodyAlpha);
        ctx.lineWidth = hitPulse > 0.72 ? 2.2 : 1.8;
        this.drawCellShape(ctx, b, br);
        if (held.length > 0) {
          held.forEach((ab, idx) => {
            const ox = (idx - (held.length - 1) * 0.5) * br * 0.55;
            ctx.strokeStyle = ANTIBIOTIC_COLORS[ab];
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.arc(ox, 0, Math.max(2, br * 0.25), 0, Math.PI * 2);
            ctx.stroke();
          });
        } else {
          ctx.fillStyle = "#a7f3d0";
          ctx.beginPath();
          ctx.arc(0, 0, Math.max(1.8, br * 0.24), 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
    }
    drawCellShape(ctx, b, br) {
      if (b.shape === "bacillus") {
        const len = br * 1.35;
        const rad = br * 0.62;
        ctx.beginPath();
        ctx.moveTo(-len * 0.5, -rad);
        ctx.lineTo(len * 0.5, -rad);
        ctx.arc(len * 0.5, 0, rad, -Math.PI / 2, Math.PI / 2);
        ctx.lineTo(-len * 0.5, rad);
        ctx.arc(-len * 0.5, 0, rad, Math.PI / 2, -Math.PI / 2);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (b.shape === "diplococcus") {
        const r = br * 0.65;
        ctx.beginPath();
        ctx.arc(-r * 0.68, 0, r, 0, Math.PI * 2);
        ctx.arc(r * 0.68, 0, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, br * 0.86, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }
    drawPhages(ctx, radius, sim) {
      if (sim.phages.length === 0) return;
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      for (const p of sim.phages) {
        const px = p.x * radius;
        const py = p.y * radius;
        const s = Math.max(5.5, radius * 0.028);
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(p.angle + Math.PI / 2);
        ctx.strokeStyle = "#38bdf8";
        ctx.fillStyle = "rgba(56, 189, 248, 0.35)";
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        for (let i = 0; i < 6; i++) {
          const a = i / 6 * Math.PI * 2 - Math.PI / 2;
          const hx = Math.cos(a) * s * 0.72;
          const hy = -s * 0.55 + Math.sin(a) * s * 0.72;
          if (i === 0) ctx.moveTo(hx, hy);
          else ctx.lineTo(hx, hy);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, s * 0.15);
        ctx.lineTo(0, s * 0.95);
        ctx.moveTo(0, s * 0.85);
        ctx.lineTo(-s * 0.75, s * 1.3);
        ctx.moveTo(0, s * 0.85);
        ctx.lineTo(s * 0.75, s * 1.3);
        ctx.stroke();
        ctx.restore();
      }
      ctx.restore();
    }
    drawParticles(ctx, radius, sim) {
      if (sim.particles.length === 0) return;
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      for (const p of sim.particles) {
        const alpha = Math.max(0, p.life / p.maxLife);
        ctx.fillStyle = this.hexToRgba(p.color, alpha);
        ctx.beginPath();
        ctx.arc(p.x * radius, p.y * radius, Math.max(1.5, p.radius * radius), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    drawShockwaves(ctx, radius, sim) {
      if (sim.shockwaves.length === 0) return;
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      for (const w of sim.shockwaves) {
        const s = sim.sectors[w.sectorIndex];
        const alpha = Math.max(0, w.life / w.maxLife);
        ctx.strokeStyle = this.hexToRgba(w.color, alpha);
        ctx.lineWidth = w.width * alpha + 1.5;
        ctx.shadowColor = w.color;
        ctx.shadowBlur = 18;
        ctx.beginPath();
        ctx.arc(0, 0, Math.max(6, w.radius * radius), s.startAngle, s.endAngle);
        ctx.stroke();
      }
      ctx.restore();
    }
    drawDishRim(ctx, radius, sim) {
      const rimColor = sim.evolutionTrapTimer > 0 ? "rgba(255, 77, 109, 0.8)" : sim.envState === "temp_drop" ? "rgba(125, 211, 252, 0.8)" : "rgba(56, 189, 248, 0.62)";
      ctx.save();
      ctx.strokeStyle = rimColor;
      ctx.lineWidth = 3.5;
      ctx.shadowColor = rimColor;
      ctx.shadowBlur = 14;
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      ctx.strokeStyle = "rgba(224, 242, 254, 0.25)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(0, 0, radius * 0.97, -Math.PI * 0.85, -Math.PI * 0.2);
      ctx.stroke();
      ctx.save();
      ctx.font = `700 ${Math.max(11, Math.round(radius * 0.055))}px "Space Mono", monospace`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      for (let i = 0; i < SECTOR_COUNT; i++) {
        const s = sim.sectors[i];
        const mid = (s.startAngle + s.endAngle) / 2;
        const lx = Math.cos(mid) * (radius + 17);
        const ly = Math.sin(mid) * (radius + 17);
        ctx.fillStyle = s.flareTelegraph > 0 || s.flareActive ? "#ff4d6d" : s.bufferTimer > 0 ? "#34d399" : "rgba(138, 180, 208, 0.82)";
        ctx.fillText(`S${i + 1}`, lx, ly);
      }
      ctx.restore();
    }
    drawFloatingTexts(ctx, radius, sim) {
      if (sim.floatingTexts.length === 0) return;
      ctx.save();
      ctx.font = `700 ${Math.max(12, Math.round(radius * 0.06))}px "Chakra Petch", sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      for (const ft of sim.floatingTexts) {
        const alpha = Math.min(1, ft.life / ft.maxLife * 1.4);
        const x = ft.x * radius;
        const y = ft.y * radius;
        ctx.fillStyle = `rgba(3, 8, 16, ${alpha * 0.78})`;
        ctx.fillText(ft.text, x + 1, y + 1.5);
        ctx.fillStyle = this.hexToRgba(ft.color, alpha);
        ctx.fillText(ft.text, x, y);
      }
      ctx.restore();
    }
    hexToRgba(hex, alpha) {
      const clean = hex.replace("#", "");
      if (clean.length !== 6) return hex;
      const r = parseInt(clean.slice(0, 2), 16);
      const g = parseInt(clean.slice(2, 4), 16);
      const b = parseInt(clean.slice(4, 6), 16);
      return `rgba(${r}, ${g}, ${b}, ${Math.max(0, Math.min(1, alpha))})`;
    }
  };

  // src/ui.ts
  var UIController = class {
    healthVal = document.getElementById("hud-health-val");
    healthBar = document.getElementById("hud-health-bar");
    resistVal = document.getElementById("hud-resist-val");
    resistBar = document.getElementById("hud-resist-bar");
    creditsVal = document.getElementById("hud-credits-val");
    roundVal = document.getElementById("hud-round-val");
    timerVal = document.getElementById("hud-timer-val");
    envChip = document.getElementById("hud-env-chip");
    alertBanner = document.getElementById("hud-alert-banner");
    scoreVal = document.getElementById("hud-score-val");
    tipStrip = document.getElementById("hud-tip-strip");
    btnMute = document.getElementById("btn-mute");
    btnPause = document.getElementById("btn-pause");
    btnStart = document.getElementById("btn-start");
    btnRestart = document.getElementById("btn-restart");
    btnPhage = document.getElementById("btn-phage");
    btnFlush = document.getElementById("btn-flush");
    hudLayer = document.getElementById("hud-layer");
    overlayTitle = document.getElementById("overlay-title");
    overlayUpgrade = document.getElementById("overlay-upgrade");
    overlayEnd = document.getElementById("overlay-end");
    upgradeBadge = document.getElementById("upgrade-badge");
    upgradeSummary = document.getElementById("upgrade-summary");
    upgradeGrid = document.getElementById("upgrade-grid");
    endBadge = document.getElementById("end-badge");
    endTitle = document.getElementById("end-title");
    endDesc = document.getElementById("end-desc");
    endScore = document.getElementById("end-score");
    endBest = document.getElementById("end-best");
    endRound = document.getElementById("end-round");
    endResist = document.getElementById("end-resist");
    abButtons;
    abStatus;
    abPct;
    abProg;
    phageProg = document.getElementById("prog-phage");
    flushProg = document.getElementById("prog-flush");
    phageStatus = document.getElementById("status-phage");
    flushStatus = document.getElementById("status-flush");
    callbacks;
    lastScreen = "";
    constructor(callbacks) {
      this.callbacks = callbacks;
      this.abButtons = {
        amber: document.getElementById("btn-ab-amber"),
        magenta: document.getElementById("btn-ab-magenta"),
        violet: document.getElementById("btn-ab-violet")
      };
      this.abStatus = {
        amber: document.getElementById("status-amber"),
        magenta: document.getElementById("status-magenta"),
        violet: document.getElementById("status-violet")
      };
      this.abPct = {
        amber: document.getElementById("pct-amber"),
        magenta: document.getElementById("pct-magenta"),
        violet: document.getElementById("pct-violet")
      };
      this.abProg = {
        amber: document.getElementById("prog-amber"),
        magenta: document.getElementById("prog-magenta"),
        violet: document.getElementById("prog-violet")
      };
      this.bindEvents();
      this.applyDeviceCopy();
    }
    applyDeviceCopy() {
      const coarse = window.matchMedia?.("(pointer: coarse)").matches;
      if (coarse) {
        this.tipStrip.textContent = "Tap any sector to deploy a Buffer Shield \xB7 Finish courses to avoid Evolution Trap";
      }
    }
    bindEvents() {
      this.btnStart.addEventListener("click", () => this.callbacks.onStart());
      this.btnRestart.addEventListener("click", () => this.callbacks.onRestart());
      this.btnPhage.addEventListener("click", () => this.callbacks.onDeployPhages());
      this.btnFlush.addEventListener("click", () => this.callbacks.onDeployFlush());
      this.btnPause.addEventListener("click", () => this.callbacks.onTogglePause());
      this.btnMute.addEventListener("click", () => {
        const muted = this.callbacks.onToggleMute();
        this.updateMuteIcon(muted);
      });
      for (const id of ANTIBIOTIC_IDS) {
        this.abButtons[id].addEventListener("click", () => this.callbacks.onToggleAntibiotic(id));
      }
    }
    updateMuteIcon(muted) {
      this.btnMute.textContent = muted ? "\u{1F507}" : "\u{1F50A}";
    }
    sync(sim) {
      const hp = Math.round(sim.health);
      this.healthVal.textContent = `${hp}%`;
      this.healthBar.style.width = `${hp}%`;
      this.healthBar.classList.toggle("low", hp <= 35);
      const resist = sim.getResistancePct();
      this.resistVal.textContent = `${resist}%`;
      this.resistBar.style.width = `${resist}%`;
      this.creditsVal.textContent = `${Math.floor(sim.credits)}`;
      this.scoreVal.textContent = `${Math.floor(sim.score)}`;
      this.roundVal.textContent = `Round ${sim.round}`;
      const secs = Math.max(0, Math.ceil(sim.roundTimer));
      const mm = String(Math.floor(secs / 60)).padStart(2, "0");
      const ss = String(secs % 60).padStart(2, "0");
      this.timerVal.textContent = `${mm}:${ss}`;
      this.envChip.className = "env-chip";
      if (sim.envState === "nutrient_surge") {
        this.envChip.classList.add("nutrient");
        this.envChip.textContent = "Nutrient Surge";
      } else if (sim.envState === "temp_drop") {
        this.envChip.classList.add("cold");
        this.envChip.textContent = "28\xB0C Temp Drop";
      } else {
        this.envChip.textContent = "37\xB0C Stable";
      }
      if (sim.alert.timer > 0 && sim.alert.text) {
        this.alertBanner.textContent = sim.alert.text;
        this.alertBanner.className = `alert-banner visible ${sim.alert.tone}`;
      } else {
        this.alertBanner.className = "alert-banner";
      }
      this.btnPause.innerHTML = sim.screen === "paused" ? '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><polygon points="6 4 20 12 6 20 6 4"></polygon></svg>' : '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4" width="4" height="16"></rect><rect x="14" y="4" width="4" height="16"></rect></svg>';
      const keys = { amber: "[Q]", magenta: "[W]", violet: "[E]" };
      for (const id of ANTIBIOTIC_IDS) {
        const c = sim.courses[id];
        const btn = this.abButtons[id];
        btn.classList.toggle("active", c.active);
        btn.disabled = sim.screen !== "playing" || !c.active && (c.cooldown > 0 || sim.credits < c.cost);
        if (c.active) {
          const pct = Math.round(c.progress * 100);
          this.abStatus[id].textContent = "STOP = TRAP!";
          this.abPct[id].textContent = `${pct}%`;
          this.abProg[id].style.width = `${pct}%`;
        } else if (c.cooldown > 0) {
          const cdPct = Math.round(c.cooldown / c.maxCooldown * 100);
          this.abStatus[id].textContent = `CD ${c.cooldown.toFixed(1)}s`;
          this.abPct[id].textContent = keys[id];
          this.abProg[id].style.width = `${cdPct}%`;
        } else {
          this.abStatus[id].textContent = "Start Course";
          this.abPct[id].textContent = keys[id];
          this.abProg[id].style.width = "0%";
        }
      }
      this.btnPhage.disabled = sim.screen !== "playing" || sim.phageCooldown > 0 || sim.credits < 24;
      if (sim.phageCooldown > 0) {
        this.phageStatus.textContent = `CD ${sim.phageCooldown.toFixed(1)}s`;
        this.phageProg.style.width = `${Math.round(sim.phageCooldown / sim.phageMaxCooldown * 100)}%`;
      } else {
        this.phageStatus.textContent = "Hunt Resistant";
        this.phageProg.style.width = "0%";
      }
      this.btnFlush.disabled = sim.screen !== "playing" || sim.flushCooldown > 0 || sim.credits < 28;
      if (sim.flushCooldown > 0) {
        this.flushStatus.textContent = `CD ${sim.flushCooldown.toFixed(1)}s`;
        this.flushProg.style.width = `${Math.round(sim.flushCooldown / sim.flushMaxCooldown * 100)}%`;
      } else {
        this.flushStatus.textContent = "Clear Surface";
        this.flushProg.style.width = "0%";
      }
      if (this.lastScreen !== sim.screen) {
        this.lastScreen = sim.screen;
        this.hudLayer.classList.toggle("hidden", sim.screen !== "playing");
        this.overlayTitle.classList.toggle("hidden", sim.screen !== "title");
        this.overlayUpgrade.classList.toggle("hidden", sim.screen !== "upgrade");
        this.overlayEnd.classList.toggle("hidden", sim.screen !== "gameover" && sim.screen !== "paused");
        if (sim.screen === "upgrade") {
          this.renderUpgradeModal(sim);
        } else if (sim.screen === "gameover") {
          this.endBadge.textContent = "Critical Decline";
          this.endTitle.textContent = "Superbug Takeover";
          this.endDesc.textContent = "Resistant plasmids overran the petri dish and patient vitals collapsed. Complete full courses and pair phages early!";
          this.endScore.textContent = `${Math.floor(sim.score)}`;
          this.endBest.textContent = `${Math.floor(sim.highScore)}`;
          this.endRound.textContent = `${sim.round}`;
          this.endResist.textContent = `${sim.peakResistancePct}%`;
          this.btnRestart.textContent = "Retry Containment";
        } else if (sim.screen === "paused") {
          this.endBadge.textContent = "Simulation Paused";
          this.endTitle.textContent = "Containment Hold";
          this.endDesc.textContent = "Petri dish simulation is paused. Resume when ready to continue treatment.";
          this.endScore.textContent = `${Math.floor(sim.score)}`;
          this.endBest.textContent = `${Math.floor(sim.highScore)}`;
          this.endRound.textContent = `${sim.round}`;
          this.endResist.textContent = `${sim.peakResistancePct}%`;
          this.btnRestart.textContent = "Resume Containment";
        }
      }
    }
    renderUpgradeModal(sim) {
      const eradicated = sim.bacteria.length === 0;
      this.upgradeBadge.textContent = eradicated ? `Round ${sim.round} \xB7 Colony Eradicated!` : `Round ${sim.round} Stabilized`;
      this.upgradeSummary.textContent = eradicated ? `Total eradication bonus awarded! Choose an upgrade before Round ${sim.round + 1}.` : `Patient stable at ${Math.round(sim.health)}%. Choose one lab upgrade before Round ${sim.round + 1}.`;
      this.upgradeGrid.innerHTML = "";
      for (const upg of sim.offeredUpgrades) {
        const level = sim.upgrades[upg.id] || 0;
        const card = document.createElement("button");
        card.className = "upgrade-card";
        card.innerHTML = `
        <div>
          <div class="upgrade-tag">${upg.tag}${level > 0 ? ` \xB7 LV ${level + 1}` : ""}</div>
          <div class="upgrade-title">${upg.title}</div>
        </div>
        <div class="upgrade-desc">${upg.description}</div>
        <div class="upgrade-pick">Install Upgrade \u2192</div>
      `;
        card.addEventListener("click", () => this.callbacks.onChooseUpgrade(upg.id));
        this.upgradeGrid.appendChild(card);
      }
    }
  };

  // src/main.ts
  var DEFAULT_SAVE = {
    schemaVersion: 1,
    highScore: 0,
    bestRound: 1
  };
  async function bootstrap() {
    if (document.fonts?.ready) {
      await document.fonts.ready;
    }
    const canvas = document.getElementById("game-canvas");
    const sound = new SoundController();
    void sound.preload();
    const renderer = new DishRenderer(canvas);
    const persistRecords = () => {
      void saveState("plasmid_panic_records", {
        schemaVersion: 1,
        highScore: Math.max(sim.highScore, Math.round(sim.score)),
        bestRound: Math.max(sim.bestRound, sim.round)
      });
    };
    let ui;
    const sim = new Simulation(sound, {
      onStateChanged: () => ui?.sync(sim),
      onSaveMilestone: persistRecords
    });
    const saved = await loadState("plasmid_panic_records", DEFAULT_SAVE);
    if (saved && typeof saved === "object") {
      sim.highScore = Number.isFinite(saved.highScore) ? saved.highScore : 0;
      sim.bestRound = Number.isFinite(saved.bestRound) ? saved.bestRound : 1;
    }
    registerAutoSave(
      () => ({
        plasmid_panic_records: {
          schemaVersion: 1,
          highScore: Math.max(sim.highScore, Math.round(sim.score)),
          bestRound: Math.max(sim.bestRound, sim.round)
        }
      }),
      { intervalMs: 15e3 }
    );
    const startOrResume = () => {
      sound.unlockAndStartBgm();
      sound.playUiClick();
      if (sim.screen === "paused") {
        sim.screen = "playing";
        ui.sync(sim);
      } else {
        sim.startNewGame();
      }
    };
    ui = new UIController({
      onStart: () => {
        sound.unlockAndStartBgm();
        sound.playUiClick();
        sim.startNewGame();
      },
      onRestart: startOrResume,
      onToggleAntibiotic: (id) => {
        sound.unlockAndStartBgm();
        sim.toggleAntibiotic(id);
      },
      onDeployPhages: () => {
        sound.unlockAndStartBgm();
        sim.deployPhages();
      },
      onDeployFlush: () => {
        sound.unlockAndStartBgm();
        sim.deployFlush();
      },
      onToggleMute: () => {
        sound.unlockAndStartBgm();
        return sound.toggleMute();
      },
      onTogglePause: () => {
        sound.unlockAndStartBgm();
        sound.playUiClick();
        if (sim.screen === "playing") {
          sim.screen = "paused";
          ui.sync(sim);
        } else if (sim.screen === "paused") {
          sim.screen = "playing";
          ui.sync(sim);
        }
      },
      onChooseUpgrade: (id) => {
        sound.unlockAndStartBgm();
        sim.chooseUpgrade(id);
      }
    });
    ui.updateMuteIcon(sound.isMuted());
    ui.sync(sim);
    canvas.addEventListener("pointermove", (e) => {
      const pt = renderer.screenToDish(e.clientX, e.clientY);
      if (pt.dist <= 1.05) {
        sim.hoveredSector = sim.pointToSector(pt.x, pt.y);
      } else {
        sim.hoveredSector = -1;
      }
    });
    canvas.addEventListener("pointerleave", () => {
      sim.hoveredSector = -1;
    });
    canvas.addEventListener("pointerdown", (e) => {
      sound.unlockAndStartBgm();
      if (sim.screen !== "playing") return;
      const pt = renderer.screenToDish(e.clientX, e.clientY);
      if (pt.dist <= 1.08) {
        const sector = sim.pointToSector(pt.x, pt.y);
        sim.bufferSector(sector);
      }
    });
    window.addEventListener("keydown", (e) => {
      if (e.repeat) return;
      const key = e.key.toLowerCase();
      if (sim.screen === "title" && (key === "enter" || key === " ")) {
        e.preventDefault();
        sound.unlockAndStartBgm();
        sim.startNewGame();
        return;
      }
      if (key === "p" || key === "escape") {
        if (sim.screen === "playing") {
          e.preventDefault();
          sim.screen = "paused";
          ui.sync(sim);
        } else if (sim.screen === "paused") {
          e.preventDefault();
          sim.screen = "playing";
          ui.sync(sim);
        }
        return;
      }
      if (sim.screen !== "playing") return;
      if (key === " ") {
        e.preventDefault();
        const flaring = sim.sectors.find((s) => (s.flareTelegraph > 0 || s.flareActive) && s.bufferTimer <= 0);
        sim.bufferSector(flaring ? flaring.index : sim.hoveredSector >= 0 ? sim.hoveredSector : sim.selectedSector);
      } else if (key === "q") sim.toggleAntibiotic("amber");
      else if (key === "w") sim.toggleAntibiotic("magenta");
      else if (key === "e") sim.toggleAntibiotic("violet");
      else if (key === "r") sim.deployPhages();
      else if (key === "f") sim.deployFlush();
      else if (key >= "1" && key <= "6") {
        sim.bufferSector(parseInt(key, 10) - 1);
      }
    });
    let prevButtons = [];
    const pollGamepad = () => {
      const pads = navigator.getGamepads?.();
      if (!pads) return;
      const pad = pads[0];
      if (!pad) return;
      const pressed = (idx) => Boolean(pad.buttons[idx]?.pressed && !prevButtons[idx]);
      if (sim.screen === "title" && (pressed(0) || pressed(9))) {
        sound.unlockAndStartBgm();
        sim.startNewGame();
      } else if (sim.screen === "playing") {
        const ax = pad.axes[0] || 0;
        const ay = pad.axes[1] || 0;
        if (Math.hypot(ax, ay) > 0.45) {
          sim.hoveredSector = sim.pointToSector(ax, ay);
          sim.selectedSector = sim.hoveredSector;
        }
        if (pressed(0)) sim.bufferSector(sim.selectedSector);
        if (pressed(2)) sim.toggleAntibiotic("amber");
        if (pressed(3)) sim.toggleAntibiotic("magenta");
        if (pressed(1)) sim.toggleAntibiotic("violet");
        if (pressed(4)) sim.deployPhages();
        if (pressed(5)) sim.deployFlush();
      } else if (sim.screen === "gameover" && (pressed(0) || pressed(9))) {
        sim.startNewGame();
      }
      prevButtons = pad.buttons.map((b) => Boolean(b?.pressed));
    };
    const onResize = () => renderer.resize();
    window.addEventListener("resize", onResize);
    const gameHandle = {
      get state() {
        return {
          screen: sim.screen,
          score: Math.floor(sim.score),
          lives: Math.ceil(sim.health / 34),
          health: Math.round(sim.health),
          resistancePct: sim.getResistancePct(),
          round: sim.round,
          credits: Math.floor(sim.credits),
          bacteriaCount: sim.bacteria.length,
          resistantCount: sim.getResistantCount(),
          envState: sim.envState,
          activeCourses: sim.getActiveCourses(),
          player: { x: renderer.layout.cx, y: renderer.layout.cy }
        };
      },
      sim(seconds) {
        const steps = Math.max(1, Math.round(seconds * 60));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          sim.step(dt);
        }
        renderer.render(sim);
        ui.sync(sim);
      },
      pause() {
        if (sim.screen === "playing") {
          sim.screen = "paused";
          ui.sync(sim);
        }
      },
      resume() {
        if (sim.screen === "paused") {
          sim.screen = "playing";
          ui.sync(sim);
        }
      },
      start() {
        sim.startNewGame();
        renderer.render(sim);
        ui.sync(sim);
      },
      restart() {
        sim.startNewGame();
        renderer.render(sim);
        ui.sync(sim);
      },
      toggleAntibiotic(id) {
        sim.toggleAntibiotic(id);
        renderer.render(sim);
        ui.sync(sim);
      },
      deployPhages() {
        sim.deployPhages();
        renderer.render(sim);
        ui.sync(sim);
      },
      deployFlush() {
        sim.deployFlush();
        renderer.render(sim);
        ui.sync(sim);
      },
      bufferSector(sectorIndex) {
        sim.bufferSector(sectorIndex);
        renderer.render(sim);
        ui.sync(sim);
      },
      triggerFlare(sectorIndex) {
        sim.triggerFlare(sectorIndex);
        renderer.render(sim);
        ui.sync(sim);
      },
      chooseUpgrade(id) {
        sim.chooseUpgrade(id);
        renderer.render(sim);
        ui.sync(sim);
      }
    };
    window.game = gameHandle;
    let lastTs = performance.now();
    let hudAccum = 0;
    const loop = (ts) => {
      const dt = Math.min(0.05, Math.max(0, (ts - lastTs) / 1e3));
      lastTs = ts;
      pollGamepad();
      sim.step(dt);
      renderer.render(sim);
      hudAccum += dt;
      if (hudAccum >= 0.08) {
        hudAccum = 0;
        ui.sync(sim);
      }
      requestAnimationFrame(loop);
    };
    renderer.render(sim);
    requestAnimationFrame(loop);
  }
  void bootstrap();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybS50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvLnRzIiwgIi4uL3NyYy9hdWRpby50cyIsICIuLi9zcmMvdHlwZXMudHMiLCAiLi4vc3JjL3NpbXVsYXRpb24udHMiLCAiLi4vc3JjL3JlbmRlcmVyLnRzIiwgIi4uL3NyYy91aS50cyIsICIuLi9zcmMvbWFpbi50cyJdLAogICJzb3VyY2VzQ29udGVudCI6IFsiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IFBsYXRmb3JtIHN0b3JhZ2UsIGF1dG8tc2F2ZSwgYW5kIHRvdWNoLWdhbWVwYWQgaGVscGVycyBmb3JcbiAqIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIFdyYXBzIGB3aW5kb3cucGlsbG93Zm9ydD8uc3RvcmFnZWAgKHdpdGggYSBzYWZlIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrIGZvclxuICogbG9jYWwgcGxheXRlc3RzIGFuZCBzdGFuZGFsb25lIHByZXZpZXdzKSBhbmQgYHdpbmRvdy5waWxsb3dmb3J0Py5nYW1lcGFkYFxuICogc28gZ2FtZXMgZG8gbm90IG5lZWQgdG8gcmUtaW1wbGVtZW50IHBlcnNpc3RlbmNlIHBsdW1iaW5nIG9yIHJlYWQgU0RLIGAuZC50c2BcbiAqIGZpbGVzIG9uIGV2ZXJ5IGJ1aWxkLlxuICovXG5cbi8qKiBBIHRvdWNoLWdhbWVwYWQgYnV0dG9uIHNwZWMgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCB0eXBlIEdhbWVwYWRCdXR0b24gPSB0cnVlIHwgc3RyaW5nIHwge2xhYmVsOiBzdHJpbmc7IGtleTogc3RyaW5nfTtcblxuLyoqIFRvdWNoLWdhbWVwYWQgY29udHJvbCBsYXlvdXQgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgR2FtZXBhZENvbnRyb2xzIHtcbiAgZHBhZD86IHRydWUgfCAnYXJyb3dzJyB8ICd3YXNkJztcbiAgYT86IEdhbWVwYWRCdXR0b247XG4gIGI/OiBHYW1lcGFkQnV0dG9uO1xuICB4PzogR2FtZXBhZEJ1dHRvbjtcbiAgeT86IEdhbWVwYWRCdXR0b247XG4gIGxvb2s/OiAoZHg6IG51bWJlciwgZHk6IG51bWJlcikgPT4gdm9pZDtcbiAgem9vbT86IHRydWU7XG59XG5cbi8qKiBPcHRpb25zIGZvciByZWdpc3RlckF1dG9TYXZlKCksIG1hdGNoaW5nIGBwaWxsb3dmb3J0L3N0b3JhZ2UuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1dG9TYXZlT3B0aW9ucyB7XG4gIC8qKiBQZXJpb2RpYyBzYXZlIGludGVydmFsIGluIG1zIChkZWZhdWx0IDEwMDAwLCBtaW4gMTAwMDsgMCBkaXNhYmxlcykuICovXG4gIGludGVydmFsTXM/OiBudW1iZXI7XG4gIC8qKiBXaGVuIHNldCwgcGVyc2lzdHMgdGhlIGNhbGxiYWNrJ3MgcmV0dXJuIHZhbHVlIHVuZGVyIHRoaXMgc2luZ2xlIGtleS4gKi9cbiAga2V5Pzogc3RyaW5nO1xufVxuXG4vKiogQ2FsbGJhY2sgcGFzc2VkIHRvIHJlZ2lzdGVyQXV0b1NhdmUoKS4gKi9cbmV4cG9ydCB0eXBlIEF1dG9TYXZlQ2FsbGJhY2sgPSAoXG4gIHJlYXNvbjogc3RyaW5nLFxuKSA9PlxuICB8IFJlY29yZDxzdHJpbmcsIHVua25vd24+XG4gIHwgdW5rbm93blxuICB8IHZvaWRcbiAgfCBQcm9taXNlPFJlY29yZDxzdHJpbmcsIHVua25vd24+IHwgdW5rbm93biB8IHZvaWQ+O1xuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydFN0b3JhZ2Uge1xuICBnZXQ8VCA9IHVua25vd24+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU/OiBUKTogUHJvbWlzZTxUIHwgbnVsbD47XG4gIHNldDxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+O1xuICBkZWxldGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+O1xuICBvbkF1dG9TYXZlKGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLCBvcHRpb25zPzogQXV0b1NhdmVPcHRpb25zKTogKCkgPT4gdm9pZDtcbn1cblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRHbG9iYWwge1xuICBzdG9yYWdlPzogUGlsbG93Zm9ydFN0b3JhZ2U7XG4gIGdhbWVwYWQ/OiB7XG4gICAgc2V0Q29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkO1xuICB9O1xufVxuXG4vKipcbiAqIE1heCB0aW1lIChtcykgdG8gd2FpdCBmb3IgdGhlIHBhcmVudC1mcmFtZSBzdG9yYWdlIGJyaWRnZSBiZWZvcmUgZmFsbGluZyBiYWNrXG4gKiB0byBgbG9jYWxTdG9yYWdlYC4gUHJldmVudHMgMTVzIGZyZWV6ZXMgd2hlbiBhIGdhbWUgaXMgZW1iZWRkZWQgaW4gYW4gaWZyYW1lXG4gKiB3aXRob3V0IFBpbGxvd2ZvcnQncyBzdG9yYWdlIGhvc3QgKGUuZy4gWmlwbGluZSBTeFMgb3IgQ3Jvd2RQaXgpLlxuICovXG5jb25zdCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyA9IDIwMDA7XG5cbi8qKiBTdG9yYWdlIGluc3RhbmNlcyB0aGF0IHRpbWVkIG91dCB3aXRoIG5vIGhvc3QgcmVzcG9uZGVyIChjaXJjdWl0IGJyZWFrZXIpLiAqL1xuY29uc3QgdGltZWRPdXRTdG9yYWdlcyA9IG5ldyBXZWFrU2V0PFBpbGxvd2ZvcnRTdG9yYWdlPigpO1xuXG5mdW5jdGlvbiBnZXRQaWxsb3dmb3J0KCk6IFBpbGxvd2ZvcnRHbG9iYWwgfCB1bmRlZmluZWQge1xuICByZXR1cm4gKGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfSkucGlsbG93Zm9ydDtcbn1cblxuZnVuY3Rpb24gY2FsbEhvc3RTdG9yYWdlPFQ+KFxuICBzdG9yYWdlOiBQaWxsb3dmb3J0U3RvcmFnZSxcbiAgZm46ICgpID0+IFByb21pc2U8VD4sXG4pOiBQcm9taXNlPFQ+IHtcbiAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIFByb21pc2UucmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgfVxuICByZXR1cm4gbmV3IFByb21pc2U8VD4oKHJlc29sdmUsIHJlamVjdCkgPT4ge1xuICAgIGxldCBzZXR0bGVkID0gZmFsc2U7XG4gICAgY29uc3QgdGltZXIgPSBzZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgIGlmIChzZXR0bGVkKSByZXR1cm47XG4gICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgIHRpbWVkT3V0U3RvcmFnZXMuYWRkKHN0b3JhZ2UpO1xuICAgICAgY29uc29sZS53YXJuKFxuICAgICAgICAnW3dlYi1raXRdIGhvc3Qgc3RvcmFnZSB0aW1lZCBvdXQ7IGZhbGxpbmcgYmFjayB0byBsb2NhbFN0b3JhZ2UgZm9yIHRoaXMgc2Vzc2lvbi4nLFxuICAgICAgKTtcbiAgICAgIHJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gICAgfSwgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMpO1xuXG4gICAgUHJvbWlzZS5yZXNvbHZlKClcbiAgICAgIC50aGVuKGZuKVxuICAgICAgLnRoZW4oXG4gICAgICAgICh2YWx1ZSkgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlc29sdmUodmFsdWUpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICAgKGVycikgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlamVjdChlcnIpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICk7XG4gIH0pO1xufVxuXG5mdW5jdGlvbiByZWFkTG9jYWxTdG9yYWdlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBUIHtcbiAgdHJ5IHtcbiAgICBjb25zdCByYXcgPSBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uZ2V0SXRlbShrZXkpO1xuICAgIGlmIChyYXcgPT09IG51bGwgfHwgcmF3ID09PSB1bmRlZmluZWQpIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gICAgcmV0dXJuIEpTT04ucGFyc2UocmF3KSBhcyBUO1xuICB9IGNhdGNoIHtcbiAgICByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICB9XG59XG5cbmZ1bmN0aW9uIHdyaXRlTG9jYWxTdG9yYWdlKGtleTogc3RyaW5nLCB2YWx1ZTogdW5rbm93bik6IHZvaWQge1xuICB0cnkge1xuICAgIGlmICh2YWx1ZSA9PT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCBzZXJpYWxpemVkID0gSlNPTi5zdHJpbmdpZnkodmFsdWUpO1xuICAgIGlmIChzZXJpYWxpemVkICE9PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5zZXRJdGVtKGtleSwgc2VyaWFsaXplZCk7XG4gICAgfVxuICB9IGNhdGNoIHtcbiAgICAvLyBPcGFxdWUgYmxvYjogaWZyYW1lcyBhbmQgcXVvdGEgZXJyb3JzIHRocm93OyBpZ25vcmUgc2FmZWx5LlxuICB9XG59XG5cbi8qKlxuICogUmVhZHMgcGVyc2lzdGVkIEpTT04gZm9yIGBrZXlgLCBmYWxsaW5nIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAgYW5kIHRoZW5cbiAqIGBkZWZhdWx0VmFsdWVgIHdoZW4gbWlzc2luZyBvciB1bnJlYWRhYmxlLlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gbG9hZFN0YXRlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmdldCkge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCB2YWx1ZSA9IGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PlxuICAgICAgICBzdG9yYWdlLmdldDxUPihrZXksIGRlZmF1bHRWYWx1ZSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHZhbHVlID09PSBudWxsIHx8IHZhbHVlID09PSB1bmRlZmluZWQgPyBkZWZhdWx0VmFsdWUgOiB2YWx1ZTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHJldHVybiByZWFkTG9jYWxTdG9yYWdlKGtleSwgZGVmYXVsdFZhbHVlKTtcbn1cblxuLyoqXG4gKiBQZXJzaXN0cyBKU09OLXNlcmlhbGl6YWJsZSBgdmFsdWVgIHVuZGVyIGBrZXlgIHZpYSBwbGF0Zm9ybSBzdG9yYWdlLCBmYWxsaW5nXG4gKiBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgLiBOZXZlciB0aHJvd3Mgb24gc3RvcmFnZSB1bmF2YWlsYWJpbGl0eS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHNhdmVTdGF0ZTxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LnNldCkge1xuICAgIHRyeSB7XG4gICAgICByZXR1cm4gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2Uuc2V0KGtleSwgdmFsdWUpKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHdyaXRlTG9jYWxTdG9yYWdlKGtleSwgdmFsdWUpO1xuICByZXR1cm4gdmFsdWU7XG59XG5cbi8qKiBEZWxldGVzIGBrZXlgIGZyb20gcGxhdGZvcm0gc3RvcmFnZSAob3IgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2spLiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGRlbGV0ZVN0YXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5kZWxldGUpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2UuZGVsZXRlKGtleSkpO1xuICAgICAgcmV0dXJuO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgdHJ5IHtcbiAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaW4gb3BhcXVlIGlmcmFtZXMuXG4gIH1cbn1cblxuZnVuY3Rpb24gbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogdm9pZCB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICB3cml0ZUxvY2FsU3RvcmFnZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgZm9yIChjb25zdCBbaywgdl0gb2YgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPikpIHtcbiAgICAgIGlmICh2ICE9PSB1bmRlZmluZWQpIHdyaXRlTG9jYWxTdG9yYWdlKGssIHYpO1xuICAgIH1cbiAgfVxufVxuXG5hc3luYyBmdW5jdGlvbiBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IFByb21pc2U8dm9pZD4ge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgYXdhaXQgc2F2ZVN0YXRlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pXG4gICAgICAgIC5maWx0ZXIoKFssIHZdKSA9PiB2ICE9PSB1bmRlZmluZWQpXG4gICAgICAgIC5tYXAoKFtrLCB2XSkgPT4gc2F2ZVN0YXRlKGssIHYpKSxcbiAgICApO1xuICB9XG59XG5cbi8qKlxuICogUmVnaXN0ZXJzIGFuIGF1dG8tc2F2ZSBjYWxsYmFjayB1c2luZyBgcGlsbG93Zm9ydC5zdG9yYWdlLm9uQXV0b1NhdmVgIHdoZW5cbiAqIGF2YWlsYWJsZSwgb3IgZmFsbHMgYmFjayB0byBgdmlzaWJpbGl0eWNoYW5nZWAsIGBwYWdlaGlkZWAsIGFuZCBhIHBlcmlvZGljXG4gKiB0aW1lciB3cml0aW5nIHRocm91Z2ggYHNhdmVTdGF0ZWAuIFJldHVybnMgYHVuc3Vic2NyaWJlKClgLlxuICovXG5leHBvcnQgZnVuY3Rpb24gcmVnaXN0ZXJBdXRvU2F2ZShcbiAgY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyA9IHt9LFxuKTogKCkgPT4gdm9pZCB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5vbkF1dG9TYXZlICYmICF0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBzdG9yYWdlLm9uQXV0b1NhdmUoYXN5bmMgKHJlYXNvbikgPT4ge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgICAgICByZXR1cm4gdW5kZWZpbmVkO1xuICAgICAgfVxuICAgICAgLy8gTWlycm9yIHRvIGxvY2FsU3RvcmFnZSAoY2F1Z2h0IG5vLW9wIGluIHJlYWwgUGlsbG93Zm9ydCBnYW1lIGlmcmFtZXMpXG4gICAgICAvLyBzbyBob3N0bGVzcyBpZnJhbWVzIHN0aWxsIHBlcnNpc3QgaWYgbm8gZWFybGllciByZWFkIHRpbWVkIG91dCwgd2hpbGVcbiAgICAgIC8vIHJldHVybmluZyBgZGF0YWAgcHJlc2VydmVzIHN0b3JhZ2UuanMncyBzZXRCYXRjaCArIGZsdXNoSW1tZWRpYXRlLlxuICAgICAgbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShkYXRhLCBvcHRpb25zKTtcbiAgICAgIHJldHVybiBkYXRhO1xuICAgIH0sIG9wdGlvbnMpO1xuICB9XG5cbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGNvbnN0IHJ1biA9IGFzeW5jIChyZWFzb246IHN0cmluZykgPT4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIHRyeSB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICB9IGNhdGNoIChlcnJvcikge1xuICAgICAgY29uc29sZS5lcnJvcignW3dlYi1raXRdIGF1dG8tc2F2ZTonLCBlcnJvcik7XG4gICAgfVxuICB9O1xuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCBsaXN0ZW5lck9wdHMgPSB7c2lnbmFsOiBhYm9ydC5zaWduYWx9O1xuICBjb25zdCBkb2MgPSAoZ2xvYmFsVGhpcyBhcyB7ZG9jdW1lbnQ/OiBEb2N1bWVudH0pLmRvY3VtZW50O1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBkb2M/LmFkZEV2ZW50TGlzdGVuZXIoXG4gICAgJ3Zpc2liaWxpdHljaGFuZ2UnLFxuICAgICgpID0+IHtcbiAgICAgIGlmIChkb2M/LnZpc2liaWxpdHlTdGF0ZSA9PT0gJ2hpZGRlbicpIHZvaWQgcnVuKCd2aXNpYmlsaXR5Y2hhbmdlJyk7XG4gICAgfSxcbiAgICBsaXN0ZW5lck9wdHMsXG4gICk7XG4gIHdpbj8uYWRkRXZlbnRMaXN0ZW5lcigncGFnZWhpZGUnLCAoKSA9PiB2b2lkIHJ1bigncGFnZWhpZGUnKSwgbGlzdGVuZXJPcHRzKTtcblxuICBjb25zdCByYXdJbnRlcnZhbCA9IG9wdGlvbnMuaW50ZXJ2YWxNcyA/PyAxMDAwMDtcbiAgbGV0IHRpbWVyOiBSZXR1cm5UeXBlPHR5cGVvZiBzZXRJbnRlcnZhbD4gfCBudWxsID0gbnVsbDtcbiAgaWYgKE51bWJlci5pc0Zpbml0ZShyYXdJbnRlcnZhbCkgJiYgcmF3SW50ZXJ2YWwgPiAwKSB7XG4gICAgY29uc3QgY2xhbXBlZE1zID0gTWF0aC5tYXgoMTAwMCwgcmF3SW50ZXJ2YWwpO1xuICAgIHRpbWVyID0gc2V0SW50ZXJ2YWwoKCkgPT4gdm9pZCBydW4oJ2ludGVydmFsJyksIGNsYW1wZWRNcyk7XG4gIH1cblxuICByZXR1cm4gKCkgPT4ge1xuICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICBhYm9ydC5hYm9ydCgpO1xuICAgIGlmICh0aW1lciAhPT0gbnVsbCkgY2xlYXJJbnRlcnZhbCh0aW1lcik7XG4gIH07XG59XG5cbi8qKlxuICogU2hvd3Mgb3IgdXBkYXRlcyB0b3VjaCBjb250cm9scyBvbiBwaG9uZXMsIG9yIGhpZGVzIHRoZW0gd2hlbiBgbnVsbGAuXG4gKiBTYWZlIG5vLW9wIHdoZW4gdGhlIHRvdWNoLWdhbWVwYWQgc2NyaXB0IGlzIG5vdCBsb2FkZWQuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBzZXRUb3VjaENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgKFxuICAgICAgZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9XG4gICAgKS5waWxsb3dmb3J0Py5nYW1lcGFkPy5zZXRDb250cm9scyhjb250cm9scyk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpZiB0b3VjaC1nYW1lcGFkIGhvc3Qgc2NyaXB0IGlzIHVuYXZhaWxhYmxlLlxuICB9XG59XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IEVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gcGx1bWJpbmcgZm9yIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIEhhbmRsZXMgZmlyc3QtZ2VzdHVyZSBBdWRpb0NvbnRleHQgdW5sb2NrLCBpZnJhbWUtc2FmZSBgZmV0Y2goc3RyaW5nKWAgYXVkaW9cbiAqIGxvYWRpbmcsIGxvb3BpbmcgQkdNIHdpdGggY3Jvc3NmYWRlL3N0b3AsIHJhdGUtbGltaXRlZCBvbmUtc2hvdCBTRlgsIHZvbHVtZVxuICogYnVzZXMsIGFuZCBvcHRpb25hbCBtdXRlIHBlcnNpc3RlbmNlLiBDb250YWlucyBubyBwcmVzZXQgc291bmRzOyBleHBvc2VzXG4gKiBgY29udGV4dGAgYW5kIGBzZnhHYWluYC9gYmdtR2FpbmAgc28gZ2FtZXMgd2l0aCBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocyBjYW5cbiAqIGNvbm5lY3QgaW50byB0aGUgc2FtZSB1bmxvY2tlZCwgbXV0ZS1hd2FyZSBidXMuXG4gKi9cblxuaW1wb3J0IHtsb2FkU3RhdGUsIHNhdmVTdGF0ZX0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5cbi8qKiBPcHRpb25zIGZvciBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb09wdGlvbnMge1xuICAvKiogSW5pdGlhbCBCR00gYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuNS4gKi9cbiAgYmdtVm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBTRlggYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuOC4gKi9cbiAgc2Z4Vm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBtdXRlIHN0YXRlIChvdmVycmlkZGVuIGlmIGBtdXRlU3RvcmFnZUtleWAgaGFzIGEgc2F2ZWQgdmFsdWUpLiAqL1xuICBtdXRlZD86IGJvb2xlYW47XG4gIC8qKiBXaGVuIHNldCwgbG9hZHMgYW5kIHBlcnNpc3RzIHRoZSBtdXRlIGJvb2xlYW4gdW5kZXIgdGhpcyBzdG9yYWdlIGtleS4gKi9cbiAgbXV0ZVN0b3JhZ2VLZXk/OiBzdHJpbmc7XG4gIC8qKiBEZWZhdWx0IG1pbmltdW0gbXMgYmV0d2VlbiBpZGVudGljYWwgU0ZYIHBsYXlzLiBEZWZhdWx0IDQwLiAqL1xuICBkZWZhdWx0U2Z4TWluR2FwTXM/OiBudW1iZXI7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHN1cHBseWluZyBhIGZha2UgQXVkaW9Db250ZXh0LiAqL1xuICBjcmVhdGVDb250ZXh0PzogKCkgPT4gQXVkaW9Db250ZXh0O1xuICAvKiogVGVzdCBob29rIGZvciB0aGUgbW9ub3RvbmljIGNsb2NrIChtcykuIERlZmF1bHRzIHRvIGBwZXJmb3JtYW5jZS5ub3dgLiAqL1xuICBub3c/OiAoKSA9PiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5QmdtKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEJnbVBsYXlPcHRpb25zIHtcbiAgbG9vcD86IGJvb2xlYW47XG4gIC8qKiBQZXItdHJhY2sgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBPcHRpb25hbCBmYWRlLWluL291dCBkdXJhdGlvbiBpbiBtcy4gRGVmYXVsdCAwLiAqL1xuICBmYWRlTXM/OiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5U2Z4KCkuICovXG5leHBvcnQgaW50ZXJmYWNlIFNmeFBsYXlPcHRpb25zIHtcbiAgLyoqIFBlci1wbGF5IGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogQmFzZSBwbGF5YmFjayByYXRlLiBEZWZhdWx0IDEuICovXG4gIHJhdGU/OiBudW1iZXI7XG4gIC8qKiBSYW5kb20gXHUwMEIxIHBsYXliYWNrIHJhdGUgc3ByZWFkIChlLmcuIDAuMDggXHUyMTkyIFtyYXRlLTAuMDgsIHJhdGUrMC4wOF0pLiAqL1xuICBqaXR0ZXI/OiBudW1iZXI7XG4gIC8qKiBNaW5pbXVtIG1zIGJldHdlZW4gcGxheXMgb2YgdGhlIHNhbWUga2V5LiBEZWZhdWx0cyB0byBgZGVmYXVsdFNmeE1pbkdhcE1zYC4gKi9cbiAgbWluR2FwTXM/OiBudW1iZXI7XG59XG5cbi8qKiBIYW5kbGUgcmV0dXJuZWQgYnkgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9NYW5hZ2VyIHtcbiAgLyoqIFVubG9ja2VkIEF1ZGlvQ29udGV4dCAobnVsbCBiZWZvcmUgZmlyc3QgdW5sb2NrIG9yIHdoZW4gdW5zdXBwb3J0ZWQpLiAqL1xuICByZWFkb25seSBjb250ZXh0OiBBdWRpb0NvbnRleHQgfCBudWxsO1xuICAvKiogQkdNIGdhaW4gYnVzIGZvciBjdXN0b20gcm91dGluZy4gKi9cbiAgcmVhZG9ubHkgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogU0ZYIGdhaW4gYnVzIGZvciBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocy4gKi9cbiAgcmVhZG9ubHkgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogTGF6aWx5IGNyZWF0ZXMgYW5kIHJlc3VtZXMgdGhlIEF1ZGlvQ29udGV4dDsgc2FmZSB0byBjYWxsIHJlcGVhdGVkbHkuICovXG4gIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+O1xuICAvKiogUHJlbG9hZHMgbmFtZWQgYXVkaW8gVVJMcyBpbiBwYXJhbGxlbDsgbmV2ZXIgcmVqZWN0cyBvbiBtaXNzaW5nIGZpbGVzLiAqL1xuICBsb2FkKFxuICAgIHRyYWNrczogUmVjb3JkPHN0cmluZywgc3RyaW5nIHwgVVJMPixcbiAgKTogUHJvbWlzZTx7bG9hZGVkOiBzdHJpbmdbXTsgZmFpbGVkOiBzdHJpbmdbXX0+O1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBsb29waW5nIEJHTS4gKi9cbiAgcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogQmdtUGxheU9wdGlvbnMpOiB2b2lkO1xuICAvKiogU3RvcHMgYWN0aXZlIEJHTSAod2l0aCBvcHRpb25hbCBmYWRlLW91dCBpbiBtcykuICovXG4gIHN0b3BCZ20oZmFkZU1zPzogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgYSBvbmUtc2hvdCBTRlguICovXG4gIHBsYXlTZngoa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IFNmeFBsYXlPcHRpb25zKTogdm9pZDtcbiAgc2V0TXV0ZWQobXV0ZWQ6IGJvb2xlYW4pOiB2b2lkO1xuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW47XG4gIGlzTXV0ZWQoKTogYm9vbGVhbjtcbiAgc2V0QmdtVm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgc2V0U2Z4Vm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFN0b3BzIGF1ZGlvLCByZW1vdmVzIGdlc3R1cmUgbGlzdGVuZXJzLCBhbmQgY2xvc2VzIHRoZSBBdWRpb0NvbnRleHQuICovXG4gIGRpc3Bvc2UoKTogdm9pZDtcbn1cblxuZnVuY3Rpb24gY2xhbXAwMSh2OiBudW1iZXIpOiBudW1iZXIge1xuICByZXR1cm4gTnVtYmVyLmlzRmluaXRlKHYpID8gTWF0aC5taW4oMSwgTWF0aC5tYXgoMCwgdikpIDogMDtcbn1cblxuYXN5bmMgZnVuY3Rpb24gcmVhZFNhdmVkTXV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8Ym9vbGVhbiB8IG51bGw+IHtcbiAgY29uc3QgdmFsID0gYXdhaXQgbG9hZFN0YXRlPGJvb2xlYW4gfCBudWxsPihrZXksIG51bGwpO1xuICByZXR1cm4gdHlwZW9mIHZhbCA9PT0gJ2Jvb2xlYW4nID8gdmFsIDogbnVsbDtcbn1cblxuZnVuY3Rpb24gd3JpdGVTYXZlZE11dGUoa2V5OiBzdHJpbmcsIG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gIHZvaWQgc2F2ZVN0YXRlKGtleSwgbXV0ZWQpO1xufVxuXG4vKiogQ3JlYXRlcyBhbiBlbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIG1hbmFnZXIgd2l0aCBhdXRvbWF0aWMgZ2VzdHVyZSB1bmxvY2suICovXG5leHBvcnQgZnVuY3Rpb24gY3JlYXRlQXVkaW8ob3B0aW9uczogQXVkaW9PcHRpb25zID0ge30pOiBBdWRpb01hbmFnZXIge1xuICBsZXQgYmdtVm9sdW1lID0gY2xhbXAwMShvcHRpb25zLmJnbVZvbHVtZSA/PyAwLjUpO1xuICBsZXQgc2Z4Vm9sdW1lID0gY2xhbXAwMShvcHRpb25zLnNmeFZvbHVtZSA/PyAwLjgpO1xuICBsZXQgbXV0ZWQgPSBCb29sZWFuKG9wdGlvbnMubXV0ZWQgPz8gZmFsc2UpO1xuICBjb25zdCBtdXRlU3RvcmFnZUtleSA9IG9wdGlvbnMubXV0ZVN0b3JhZ2VLZXk7XG4gIGNvbnN0IGRlZmF1bHRTZnhNaW5HYXBNcyA9IE1hdGgubWF4KDAsIG9wdGlvbnMuZGVmYXVsdFNmeE1pbkdhcE1zID8/IDQwKTtcbiAgY29uc3Qgbm93ID0gb3B0aW9ucy5ub3cgPz8gKCgpID0+IHBlcmZvcm1hbmNlLm5vdygpKTtcblxuICBsZXQgY3R4OiBBdWRpb0NvbnRleHQgfCBudWxsID0gbnVsbDtcbiAgbGV0IG1hc3RlckdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGxldCBtdXRlRXhwbGljaXRseVNldCA9IGZhbHNlO1xuXG4gIGNvbnN0IHJhd0J5dGVzID0gbmV3IE1hcDxzdHJpbmcsIEFycmF5QnVmZmVyPigpO1xuICBjb25zdCBkZWNvZGVkID0gbmV3IE1hcDxzdHJpbmcsIEF1ZGlvQnVmZmVyPigpO1xuICBjb25zdCBwZW5kaW5nTG9hZHMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTx2b2lkPj4oKTtcbiAgY29uc3QgcmVnaXN0ZXJlZEtleXMgPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgY29uc3QgcGVuZGluZ0RlY29kZXMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+PigpO1xuICBjb25zdCBsYXN0U2Z4QXQgPSBuZXcgTWFwPHN0cmluZywgbnVtYmVyPigpO1xuXG4gIGxldCBjdXJyZW50QmdtOiB7XG4gICAga2V5OiBzdHJpbmc7XG4gICAgc291cmNlOiBBdWRpb0J1ZmZlclNvdXJjZU5vZGU7XG4gICAgZ2FpbjogR2Fpbk5vZGU7XG4gIH0gfCBudWxsID0gbnVsbDtcbiAgbGV0IHBlbmRpbmdCZ206IHtrZXk6IHN0cmluZzsgb3B0czogQmdtUGxheU9wdGlvbnN9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBsb2FkaW5nQmdtS2V5OiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdlbmVyYXRpb24gPSAwO1xuXG4gIGlmIChtdXRlU3RvcmFnZUtleSkge1xuICAgIHZvaWQgcmVhZFNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSkudGhlbigoc2F2ZWQpID0+IHtcbiAgICAgIGlmICghZGlzcG9zZWQgJiYgIW11dGVFeHBsaWNpdGx5U2V0ICYmIHNhdmVkICE9PSBudWxsKSB7XG4gICAgICAgIG11dGVkID0gc2F2ZWQ7XG4gICAgICAgIHN5bmNHYWlucygpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gc3luY0dhaW5zKCk6IHZvaWQge1xuICAgIGlmIChtYXN0ZXJHYWluKSBtYXN0ZXJHYWluLmdhaW4udmFsdWUgPSBtdXRlZCA/IDAgOiAxO1xuICAgIGlmIChiZ21HYWluKSBiZ21HYWluLmdhaW4udmFsdWUgPSBiZ21Wb2x1bWU7XG4gICAgaWYgKHNmeEdhaW4pIHNmeEdhaW4uZ2Fpbi52YWx1ZSA9IHNmeFZvbHVtZTtcbiAgfVxuXG4gIGZ1bmN0aW9uIGVuc3VyZUNvbnRleHQoKTogQXVkaW9Db250ZXh0IHwgbnVsbCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBpZiAoY3R4KSByZXR1cm4gY3R4O1xuICAgIGNvbnN0IGN0b3IgPVxuICAgICAgb3B0aW9ucy5jcmVhdGVDb250ZXh0ID8/XG4gICAgICAoKCkgPT4ge1xuICAgICAgICBjb25zdCBBdWRpb0N0eCA9XG4gICAgICAgICAgZ2xvYmFsVGhpcy5BdWRpb0NvbnRleHQgPz9cbiAgICAgICAgICAoZ2xvYmFsVGhpcyBhcyB7d2Via2l0QXVkaW9Db250ZXh0PzogdHlwZW9mIEF1ZGlvQ29udGV4dH0pXG4gICAgICAgICAgICAud2Via2l0QXVkaW9Db250ZXh0O1xuICAgICAgICBpZiAoIUF1ZGlvQ3R4KSB0aHJvdyBuZXcgRXJyb3IoJ0F1ZGlvQ29udGV4dCB1bmF2YWlsYWJsZScpO1xuICAgICAgICByZXR1cm4gbmV3IEF1ZGlvQ3R4KCk7XG4gICAgICB9KTtcbiAgICB0cnkge1xuICAgICAgY3R4ID0gY3RvcigpO1xuICAgICAgbWFzdGVyR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIHNmeEdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgc2Z4R2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgbWFzdGVyR2Fpbi5jb25uZWN0KGN0eC5kZXN0aW5hdGlvbik7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSBjYXRjaCB7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gZmV0Y2hCeXRlcyh1cmw6IHN0cmluZyB8IFVSTCk6IFByb21pc2U8QXJyYXlCdWZmZXIgfCBudWxsPiB7XG4gICAgdHJ5IHtcbiAgICAgIC8vIFBsYWluIHN0cmluZyBmZXRjaCgpIHdvcmtzIGluc2lkZSB0aGUgYmxvYjogcHJldmlldyBpZnJhbWUgYnJpZGdlLlxuICAgICAgY29uc3QgcmVzID0gYXdhaXQgZmV0Y2goU3RyaW5nKHVybCkpO1xuICAgICAgaWYgKCFyZXMub2spIHJldHVybiBudWxsO1xuICAgICAgcmV0dXJuIGF3YWl0IHJlcy5hcnJheUJ1ZmZlcigpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gcmVzb2x2ZUJ1ZmZlcihrZXlPclVybDogc3RyaW5nKTogUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGNvbnN0IGNhY2hlZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoY2FjaGVkKSByZXR1cm4gY2FjaGVkO1xuICAgIGNvbnN0IGluZmxpZ2h0ID0gcGVuZGluZ0RlY29kZXMuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoaW5mbGlnaHQpIHJldHVybiBpbmZsaWdodDtcblxuICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgdHJ5IHtcbiAgICAgICAgY29uc3QgcGVuZGluZ0xvYWQgPSBwZW5kaW5nTG9hZHMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKHBlbmRpbmdMb2FkKSB7XG4gICAgICAgICAgYXdhaXQgcGVuZGluZ0xvYWQ7XG4gICAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBhZnRlckxvYWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgICAgICAgaWYgKGFmdGVyTG9hZCkgcmV0dXJuIGFmdGVyTG9hZDtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuIG51bGw7XG4gICAgICAgIGxldCBieXRlcyA9IHJhd0J5dGVzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmICghYnl0ZXMpIHtcbiAgICAgICAgICBpZiAocmVnaXN0ZXJlZEtleXMuaGFzKGtleU9yVXJsKSkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgZmV0Y2hlZCA9IGF3YWl0IGZldGNoQnl0ZXMoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmICghZmV0Y2hlZCB8fCBkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgYnl0ZXMgPSBmZXRjaGVkO1xuICAgICAgICB9XG4gICAgICAgIC8vIFNsaWNlIHNvIGRlY29kZUF1ZGlvRGF0YSBkZXRhY2hpbmcgdGhlIGJ1ZmZlciBkb2VzIG5vdCBjb3JydXB0IGNhY2hlLlxuICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBhdWRpb0N0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICBkZWNvZGVkLnNldChrZXlPclVybCwgYnVmKTtcbiAgICAgICAgcmV0dXJuIGJ1ZjtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgIH0gZmluYWxseSB7XG4gICAgICAgIHBlbmRpbmdEZWNvZGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICB9XG4gICAgfSkoKTtcbiAgICBwZW5kaW5nRGVjb2Rlcy5zZXQoa2V5T3JVcmwsIHRhc2spO1xuICAgIHJldHVybiB0YXNrO1xuICB9XG5cbiAgZnVuY3Rpb24gc3RvcEJnbShmYWRlTXMgPSAwKTogdm9pZCB7XG4gICAgYmdtR2VuZXJhdGlvbisrO1xuICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgIGlmICghY3VycmVudEJnbSkgcmV0dXJuO1xuICAgIGNvbnN0IGFjdGl2ZSA9IGN1cnJlbnRCZ207XG4gICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgdHJ5IHtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGN0eCAmJiBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uY2FuY2VsU2NoZWR1bGVkVmFsdWVzPy4odCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LihhY3RpdmUuZ2Fpbi5nYWluLnZhbHVlLCB0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCh0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AoKTtcbiAgICAgIH1cbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIFNvdXJjZSBtYXkgYWxyZWFkeSBoYXZlIGVuZGVkLlxuICAgIH1cbiAgfVxuXG4gIGZ1bmN0aW9uIHN0YXJ0QmdtTm93KGtleTogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucywgZ2VuOiBudW1iZXIpOiB2b2lkIHtcbiAgICBsb2FkaW5nQmdtS2V5ID0ga2V5O1xuICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXkpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgaWYgKGdlbiA9PT0gYmdtR2VuZXJhdGlvbiAmJiBsb2FkaW5nQmdtS2V5ID09PSBrZXkpIHtcbiAgICAgICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgICB9XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgZ2VuICE9PSBiZ21HZW5lcmF0aW9uIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhYmdtR2Fpbikge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAoY3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgICBwZW5kaW5nQmdtID0ge2tleSwgb3B0c307XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgY29uc3QgdGFyZ2V0Vm9sID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICBzb3VyY2UubG9vcCA9IG9wdHMubG9vcCA/PyB0cnVlO1xuICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3QoYmdtR2Fpbik7XG4gICAgICBjb25zdCBmYWRlTXMgPSBNYXRoLm1heCgwLCBvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LigwLCB0KTtcbiAgICAgICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKHRhcmdldFZvbCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gdGFyZ2V0Vm9sO1xuICAgICAgfVxuICAgICAgc291cmNlLm9uZW5kZWQgPSAoKSA9PiB7XG4gICAgICAgIGlmIChjdXJyZW50QmdtPy5zb3VyY2UgPT09IHNvdXJjZSkge1xuICAgICAgICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgICAgICB9XG4gICAgICB9O1xuICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICBjdXJyZW50QmdtID0ge2tleSwgc291cmNlLCBnYWlufTtcbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMgPSB7fSk6IHZvaWQge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGlmIChjdXJyZW50QmdtPy5rZXkgPT09IGtleU9yVXJsIHx8IGxvYWRpbmdCZ21LZXkgPT09IGtleU9yVXJsKSByZXR1cm47XG4gICAgc3RvcEJnbShvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICBjb25zdCBnZW4gPSArK2JnbUdlbmVyYXRpb247XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHBlbmRpbmdCZ20gPSB7a2V5OiBrZXlPclVybCwgb3B0c307XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHN0YXJ0QmdtTm93KGtleU9yVXJsLCBvcHRzLCBnZW4pO1xuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gdW5sb2NrKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHgpIHJldHVybjtcbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICB0cnkge1xuICAgICAgICBhd2FpdCBhdWRpb0N0eC5yZXN1bWUoKTtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgfVxuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3J1bm5pbmcnKSB7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgaWYgKHBlbmRpbmdCZ20gJiYgIWRpc3Bvc2VkKSB7XG4gICAgICAgIGNvbnN0IHtrZXksIG9wdHN9ID0gcGVuZGluZ0JnbTtcbiAgICAgICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgICAgIHN0YXJ0QmdtTm93KGtleSwgb3B0cywgYmdtR2VuZXJhdGlvbik7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGlmICh3aW4/LmFkZEV2ZW50TGlzdGVuZXIpIHtcbiAgICBjb25zdCBvbkdlc3R1cmUgPSAoKSA9PiB7XG4gICAgICB2b2lkIHVubG9jaygpO1xuICAgIH07XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gIH1cblxuICByZXR1cm4ge1xuICAgIGdldCBjb250ZXh0KCkge1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9LFxuICAgIGdldCBiZ21HYWluKCkge1xuICAgICAgcmV0dXJuIGJnbUdhaW47XG4gICAgfSxcbiAgICBnZXQgc2Z4R2FpbigpIHtcbiAgICAgIHJldHVybiBzZnhHYWluO1xuICAgIH0sXG4gICAgdW5sb2NrLFxuICAgIGFzeW5jIGxvYWQodHJhY2tzKSB7XG4gICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiB7bG9hZGVkOiBbXSwgZmFpbGVkOiBPYmplY3Qua2V5cyh0cmFja3MpfTtcbiAgICAgIGNvbnN0IGxvYWRlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGNvbnN0IGZhaWxlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgICBPYmplY3QuZW50cmllcyh0cmFja3MpLm1hcCgoW2tleSwgdXJsXSkgPT4ge1xuICAgICAgICAgIHJlZ2lzdGVyZWRLZXlzLmFkZChrZXkpO1xuICAgICAgICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgICAgICAgY29uc3QgYnl0ZXMgPSBhd2FpdCBmZXRjaEJ5dGVzKHVybCk7XG4gICAgICAgICAgICBpZiAoIWJ5dGVzIHx8IGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGlmIChjdHgpIHtcbiAgICAgICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBjdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgICAgICAgICBpZiAoZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIGRlY29kZWQuc2V0KGtleSwgYnVmKTtcbiAgICAgICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfSBjYXRjaCB7XG4gICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHJhd0J5dGVzLnNldChrZXksIGJ5dGVzKTtcbiAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgfSkoKTtcbiAgICAgICAgICBjb25zdCB0cmFja2VkID0gdGFzay5maW5hbGx5KCgpID0+IHtcbiAgICAgICAgICAgIGlmIChwZW5kaW5nTG9hZHMuZ2V0KGtleSkgPT09IHRyYWNrZWQpIHtcbiAgICAgICAgICAgICAgcGVuZGluZ0xvYWRzLmRlbGV0ZShrZXkpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH0pO1xuICAgICAgICAgIHBlbmRpbmdMb2Fkcy5zZXQoa2V5LCB0cmFja2VkKTtcbiAgICAgICAgICByZXR1cm4gdHJhY2tlZDtcbiAgICAgICAgfSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHtsb2FkZWQsIGZhaWxlZH07XG4gICAgfSxcbiAgICBwbGF5QmdtLFxuICAgIHN0b3BCZ20sXG4gICAgcGxheVNmeChrZXlPclVybCwgb3B0cyA9IHt9KSB7XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQpIHJldHVybjtcbiAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcgfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgIGNvbnN0IG1pbkdhcCA9IG9wdHMubWluR2FwTXMgPz8gZGVmYXVsdFNmeE1pbkdhcE1zO1xuICAgICAgY29uc3QgdCA9IG5vdygpO1xuICAgICAgY29uc3QgcHJldiA9IGxhc3RTZnhBdC5nZXQoa2V5T3JVcmwpO1xuICAgICAgaWYgKG1pbkdhcCA+IDAgJiYgcHJldiAhPT0gdW5kZWZpbmVkICYmIHQgLSBwcmV2IDwgbWluR2FwKSByZXR1cm47XG4gICAgICBsYXN0U2Z4QXQuc2V0KGtleU9yVXJsLCB0KTtcblxuICAgICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleU9yVXJsKS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgICBjb25zdCBiYXNlUmF0ZSA9IG9wdHMucmF0ZSA/PyAxO1xuICAgICAgICBjb25zdCBqaXR0ZXIgPSBvcHRzLmppdHRlciA/PyAwO1xuICAgICAgICBpZiAoc291cmNlLnBsYXliYWNrUmF0ZSkge1xuICAgICAgICAgIHNvdXJjZS5wbGF5YmFja1JhdGUudmFsdWUgPVxuICAgICAgICAgICAgaml0dGVyID4gMFxuICAgICAgICAgICAgICA/IE1hdGgubWF4KDAuMjUsIGJhc2VSYXRlICsgKE1hdGgucmFuZG9tKCkgKiAyIC0gMSkgKiBqaXR0ZXIpXG4gICAgICAgICAgICAgIDogYmFzZVJhdGU7XG4gICAgICAgIH1cbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICAgIGdhaW4uY29ubmVjdChzZnhHYWluKTtcbiAgICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICB9KTtcbiAgICB9LFxuICAgIHNldE11dGVkKG5leHQpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gQm9vbGVhbihuZXh0KTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgIH0sXG4gICAgdG9nZ2xlTXV0ZSgpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gIW11dGVkO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgICByZXR1cm4gbXV0ZWQ7XG4gICAgfSxcbiAgICBpc011dGVkOiAoKSA9PiBtdXRlZCxcbiAgICBzZXRCZ21Wb2x1bWUodm9sdW1lKSB7XG4gICAgICBiZ21Wb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIHNldFNmeFZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIHNmeFZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgZGlzcG9zZSgpIHtcbiAgICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICAgIHN0b3BCZ20oKTtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBjb25zdCB0b0Nsb3NlID0gY3R4O1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIG1hc3RlckdhaW4gPSBudWxsO1xuICAgICAgYmdtR2FpbiA9IG51bGw7XG4gICAgICBzZnhHYWluID0gbnVsbDtcbiAgICAgIHZvaWQgdG9DbG9zZT8uY2xvc2U/LigpLmNhdGNoKCgpID0+IHt9KTtcbiAgICB9LFxuICB9O1xufVxuIiwgImltcG9ydCB7IGNyZWF0ZUF1ZGlvLCB0eXBlIEF1ZGlvTWFuYWdlciB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvYXVkaW8nO1xuaW1wb3J0IHR5cGUgeyBBbnRpYmlvdGljSWQsIEVudlN0YXRlIH0gZnJvbSAnLi90eXBlcyc7XG5cbmV4cG9ydCBjbGFzcyBTb3VuZENvbnRyb2xsZXIge1xuICBwcml2YXRlIGF1ZGlvOiBBdWRpb01hbmFnZXI7XG4gIHByaXZhdGUgYmdtTG9hZGVkID0gZmFsc2U7XG4gIHByaXZhdGUgYmdtU3RhcnRlZCA9IGZhbHNlO1xuICBwcml2YXRlIGxhc3RQbGFzbWlkTXMgPSAwO1xuICBwcml2YXRlIGxhc3RMeXNlTXMgPSAwO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHRoaXMuYXVkaW8gPSBjcmVhdGVBdWRpbyh7XG4gICAgICBiZ21Wb2x1bWU6IDAuMzIsXG4gICAgICBzZnhWb2x1bWU6IDAuNjUsXG4gICAgICBtdXRlU3RvcmFnZUtleTogJ3BsYXNtaWRfcGFuaWNfbXV0ZWQnLFxuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIGFzeW5jIHByZWxvYWQoKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IHJlcyA9IGF3YWl0IHRoaXMuYXVkaW8ubG9hZCh7IGJnbTogJ2Fzc2V0cy9hdWRpby9iZ21fbGFiLm1wMycgfSk7XG4gICAgICB0aGlzLmJnbUxvYWRlZCA9IHJlcy5sb2FkZWQuaW5jbHVkZXMoJ2JnbScpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgdGhpcy5iZ21Mb2FkZWQgPSBmYWxzZTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgdW5sb2NrQW5kU3RhcnRCZ20oKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby51bmxvY2soKTtcbiAgICBpZiAoIXRoaXMuYmdtU3RhcnRlZCAmJiB0aGlzLmJnbUxvYWRlZCkge1xuICAgICAgdGhpcy5hdWRpby5wbGF5QmdtKCdiZ20nLCB7IGxvb3A6IHRydWUsIHZvbHVtZTogMC4zNCwgZmFkZU1zOiA2MDAgfSk7XG4gICAgICB0aGlzLmJnbVN0YXJ0ZWQgPSB0cnVlO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyB0b2dnbGVNdXRlKCk6IGJvb2xlYW4ge1xuICAgIHRoaXMuYXVkaW8udG9nZ2xlTXV0ZSgpO1xuICAgIHJldHVybiB0aGlzLmF1ZGlvLmlzTXV0ZWQoKTtcbiAgfVxuXG4gIHB1YmxpYyBpc011dGVkKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiB0aGlzLmF1ZGlvLmlzTXV0ZWQoKTtcbiAgfVxuXG4gIHByaXZhdGUgd2l0aFNmeChmbjogKGN0eDogQXVkaW9Db250ZXh0LCBkZXN0OiBHYWluTm9kZSwgbm93OiBudW1iZXIpID0+IHZvaWQpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5hdWRpby5pc011dGVkKCkpIHJldHVybjtcbiAgICBjb25zdCBjdHggPSB0aGlzLmF1ZGlvLmNvbnRleHQ7XG4gICAgY29uc3QgZGVzdCA9IHRoaXMuYXVkaW8uc2Z4R2FpbjtcbiAgICBpZiAoIWN0eCB8fCAhZGVzdCB8fCBjdHguc3RhdGUgIT09ICdydW5uaW5nJykgcmV0dXJuO1xuICAgIGZuKGN0eCwgZGVzdCwgY3R4LmN1cnJlbnRUaW1lKTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5VWlDbGljaygpOiB2b2lkIHtcbiAgICB0aGlzLndpdGhTZngoKGN0eCwgZGVzdCwgbm93KSA9PiB7XG4gICAgICBjb25zdCBvc2MgPSBjdHguY3JlYXRlT3NjaWxsYXRvcigpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBvc2MudHlwZSA9ICd0cmlhbmdsZSc7XG4gICAgICBvc2MuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKDc2MCwgbm93KTtcbiAgICAgIG9zYy5mcmVxdWVuY3kuZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSg0MjAsIG5vdyArIDAuMDU1KTtcbiAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZSgwLjE2LCBub3cpO1xuICAgICAgZ2Fpbi5nYWluLmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMC4wMDEsIG5vdyArIDAuMDYpO1xuICAgICAgb3NjLmNvbm5lY3QoZ2FpbikuY29ubmVjdChkZXN0KTtcbiAgICAgIG9zYy5zdGFydChub3cpO1xuICAgICAgb3NjLnN0b3Aobm93ICsgMC4wNjUpO1xuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIHBsYXlBbnRpYmlvdGljU3RhcnQoaWQ6IEFudGliaW90aWNJZCk6IHZvaWQge1xuICAgIGNvbnN0IGJhc2VGcmVxID0gaWQgPT09ICdhbWJlcicgPyA0NDAgOiBpZCA9PT0gJ21hZ2VudGEnID8gNTIzLjI1IDogNjIyLjI1O1xuICAgIHRoaXMud2l0aFNmeCgoY3R4LCBkZXN0LCBub3cpID0+IHtcbiAgICAgIC8vIFNvZnQgZmlsdGVyZWQgaGlzc1xuICAgICAgY29uc3QgYnVmZmVyU2l6ZSA9IE1hdGguZmxvb3IoY3R4LnNhbXBsZVJhdGUgKiAwLjIyKTtcbiAgICAgIGNvbnN0IGJ1ZiA9IGN0eC5jcmVhdGVCdWZmZXIoMSwgYnVmZmVyU2l6ZSwgY3R4LnNhbXBsZVJhdGUpO1xuICAgICAgY29uc3QgZGF0YSA9IGJ1Zi5nZXRDaGFubmVsRGF0YSgwKTtcbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgYnVmZmVyU2l6ZTsgaSsrKSB7XG4gICAgICAgIGRhdGFbaV0gPSAoTWF0aC5yYW5kb20oKSAqIDIgLSAxKSAqICgxIC0gaSAvIGJ1ZmZlclNpemUpO1xuICAgICAgfVxuICAgICAgY29uc3Qgbm9pc2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICBub2lzZS5idWZmZXIgPSBidWY7XG4gICAgICBjb25zdCBmaWx0ZXIgPSBjdHguY3JlYXRlQmlxdWFkRmlsdGVyKCk7XG4gICAgICBmaWx0ZXIudHlwZSA9ICdiYW5kcGFzcyc7XG4gICAgICBmaWx0ZXIuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKDIyMDAsIG5vdyk7XG4gICAgICBmaWx0ZXIuZnJlcXVlbmN5LmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoOTAwLCBub3cgKyAwLjIyKTtcbiAgICAgIGZpbHRlci5RLnZhbHVlID0gMS42O1xuICAgICAgY29uc3QgbkdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgbkdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZSgwLjE4LCBub3cpO1xuICAgICAgbkdhaW4uZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAxLCBub3cgKyAwLjIyKTtcbiAgICAgIG5vaXNlLmNvbm5lY3QoZmlsdGVyKS5jb25uZWN0KG5HYWluKS5jb25uZWN0KGRlc3QpO1xuICAgICAgbm9pc2Uuc3RhcnQobm93KTtcblxuICAgICAgLy8gVG9uYWwgY29uZmlybWF0aW9uXG4gICAgICBjb25zdCBvc2MgPSBjdHguY3JlYXRlT3NjaWxsYXRvcigpO1xuICAgICAgY29uc3Qgb0dhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgb3NjLnR5cGUgPSAnc2luZSc7XG4gICAgICBvc2MuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKGJhc2VGcmVxLCBub3cpO1xuICAgICAgb3NjLmZyZXF1ZW5jeS5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKGJhc2VGcmVxICogMS4yNSwgbm93ICsgMC4xNCk7XG4gICAgICBvR2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lKDAuMTQsIG5vdyk7XG4gICAgICBvR2Fpbi5nYWluLmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMC4wMDEsIG5vdyArIDAuMTgpO1xuICAgICAgb3NjLmNvbm5lY3Qob0dhaW4pLmNvbm5lY3QoZGVzdCk7XG4gICAgICBvc2Muc3RhcnQobm93KTtcbiAgICAgIG9zYy5zdG9wKG5vdyArIDAuMTkpO1xuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIHBsYXlBbnRpYmlvdGljQ29tcGxldGUoKTogdm9pZCB7XG4gICAgdGhpcy53aXRoU2Z4KChjdHgsIGRlc3QsIG5vdykgPT4ge1xuICAgICAgY29uc3Qgbm90ZXMgPSBbNTIzLjI1LCA2NTkuMjUsIDc4My45OV07XG4gICAgICBub3Rlcy5mb3JFYWNoKChmcmVxLCBpKSA9PiB7XG4gICAgICAgIGNvbnN0IHQgPSBub3cgKyBpICogMC4wNjU7XG4gICAgICAgIGNvbnN0IG9zYyA9IGN0eC5jcmVhdGVPc2NpbGxhdG9yKCk7XG4gICAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgICBvc2MudHlwZSA9ICdzaW5lJztcbiAgICAgICAgb3NjLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZShmcmVxLCB0KTtcbiAgICAgICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lKDAuMTQsIHQpO1xuICAgICAgICBnYWluLmdhaW4uZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgwLjAwMSwgdCArIDAuMjQpO1xuICAgICAgICBvc2MuY29ubmVjdChnYWluKS5jb25uZWN0KGRlc3QpO1xuICAgICAgICBvc2Muc3RhcnQodCk7XG4gICAgICAgIG9zYy5zdG9wKHQgKyAwLjI1KTtcbiAgICAgIH0pO1xuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIHBsYXlFdm9sdXRpb25UcmFwKCk6IHZvaWQge1xuICAgIHRoaXMud2l0aFNmeCgoY3R4LCBkZXN0LCBub3cpID0+IHtcbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgMjsgaSsrKSB7XG4gICAgICAgIGNvbnN0IHQgPSBub3cgKyBpICogMC4xNDtcbiAgICAgICAgY29uc3Qgb3NjID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICAgIG9zYy50eXBlID0gJ3Nhd3Rvb3RoJztcbiAgICAgICAgb3NjLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZSgzNDAgLSBpICogNjAsIHQpO1xuICAgICAgICBvc2MuZnJlcXVlbmN5LmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMTYwLCB0ICsgMC4xMyk7XG4gICAgICAgIGNvbnN0IGZpbHRlciA9IGN0eC5jcmVhdGVCaXF1YWRGaWx0ZXIoKTtcbiAgICAgICAgZmlsdGVyLnR5cGUgPSAnbG93cGFzcyc7XG4gICAgICAgIGZpbHRlci5mcmVxdWVuY3kudmFsdWUgPSA5NTA7XG4gICAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZSgwLjE4LCB0KTtcbiAgICAgICAgZ2Fpbi5nYWluLmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMC4wMDEsIHQgKyAwLjE0KTtcbiAgICAgICAgb3NjLmNvbm5lY3QoZmlsdGVyKS5jb25uZWN0KGdhaW4pLmNvbm5lY3QoZGVzdCk7XG4gICAgICAgIG9zYy5zdGFydCh0KTtcbiAgICAgICAgb3NjLnN0b3AodCArIDAuMTUpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIHBsYXlQbGFzbWlkUGluZyhpZDogQW50aWJpb3RpY0lkKTogdm9pZCB7XG4gICAgY29uc3Qgbm93TXMgPSBwZXJmb3JtYW5jZS5ub3coKTtcbiAgICBpZiAobm93TXMgLSB0aGlzLmxhc3RQbGFzbWlkTXMgPCAxMzApIHJldHVybjtcbiAgICB0aGlzLmxhc3RQbGFzbWlkTXMgPSBub3dNcztcblxuICAgIGNvbnN0IGJhc2UgPSBpZCA9PT0gJ2FtYmVyJyA/IDY4MCA6IGlkID09PSAnbWFnZW50YScgPyA4NDAgOiA5ODA7XG4gICAgdGhpcy53aXRoU2Z4KChjdHgsIGRlc3QsIG5vdykgPT4ge1xuICAgICAgY29uc3Qgb3NjID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgb3NjLnR5cGUgPSAnc2luZSc7XG4gICAgICBvc2MuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKGJhc2UsIG5vdyk7XG4gICAgICBvc2MuZnJlcXVlbmN5LmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoYmFzZSAqIDEuNDUsIG5vdyArIDAuMDkpO1xuICAgICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lKDAuMDgsIG5vdyk7XG4gICAgICBnYWluLmdhaW4uZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgwLjAwMSwgbm93ICsgMC4xMSk7XG4gICAgICBvc2MuY29ubmVjdChnYWluKS5jb25uZWN0KGRlc3QpO1xuICAgICAgb3NjLnN0YXJ0KG5vdyk7XG4gICAgICBvc2Muc3RvcChub3cgKyAwLjEyKTtcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5UGhhZ2VEZXBsb3koKTogdm9pZCB7XG4gICAgdGhpcy53aXRoU2Z4KChjdHgsIGRlc3QsIG5vdykgPT4ge1xuICAgICAgY29uc3Qgb3NjID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgb3NjLnR5cGUgPSAndHJpYW5nbGUnO1xuICAgICAgb3NjLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZSg5MjAsIG5vdyk7XG4gICAgICBvc2MuZnJlcXVlbmN5LmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMTU2MCwgbm93ICsgMC4xNCk7XG4gICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWUoMC4xNSwgbm93KTtcbiAgICAgIGdhaW4uZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAxLCBub3cgKyAwLjE2KTtcbiAgICAgIG9zYy5jb25uZWN0KGdhaW4pLmNvbm5lY3QoZGVzdCk7XG4gICAgICBvc2Muc3RhcnQobm93KTtcbiAgICAgIG9zYy5zdG9wKG5vdyArIDAuMTcpO1xuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIHBsYXlQaGFnZUx5c2UoKTogdm9pZCB7XG4gICAgY29uc3Qgbm93TXMgPSBwZXJmb3JtYW5jZS5ub3coKTtcbiAgICBpZiAobm93TXMgLSB0aGlzLmxhc3RMeXNlTXMgPCA4NSkgcmV0dXJuO1xuICAgIHRoaXMubGFzdEx5c2VNcyA9IG5vd01zO1xuXG4gICAgdGhpcy53aXRoU2Z4KChjdHgsIGRlc3QsIG5vdykgPT4ge1xuICAgICAgY29uc3Qgb3NjID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgb3NjLnR5cGUgPSAnc2luZSc7XG4gICAgICBvc2MuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKDUyMCwgbm93KTtcbiAgICAgIG9zYy5mcmVxdWVuY3kuZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgxODAsIG5vdyArIDAuMDc1KTtcbiAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZSgwLjExLCBub3cpO1xuICAgICAgZ2Fpbi5nYWluLmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMC4wMDEsIG5vdyArIDAuMDgpO1xuICAgICAgb3NjLmNvbm5lY3QoZ2FpbikuY29ubmVjdChkZXN0KTtcbiAgICAgIG9zYy5zdGFydChub3cpO1xuICAgICAgb3NjLnN0b3Aobm93ICsgMC4wODUpO1xuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIHBsYXlCdWZmZXJBY3RpdmF0ZSgpOiB2b2lkIHtcbiAgICB0aGlzLndpdGhTZngoKGN0eCwgZGVzdCwgbm93KSA9PiB7XG4gICAgICBjb25zdCBvc2MgPSBjdHguY3JlYXRlT3NjaWxsYXRvcigpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBvc2MudHlwZSA9ICdzaW5lJztcbiAgICAgIG9zYy5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoMjgwLCBub3cpO1xuICAgICAgb3NjLmZyZXF1ZW5jeS5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDU0MCwgbm93ICsgMC4xNik7XG4gICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWUoMC4xNiwgbm93KTtcbiAgICAgIGdhaW4uZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAxLCBub3cgKyAwLjIpO1xuICAgICAgb3NjLmNvbm5lY3QoZ2FpbikuY29ubmVjdChkZXN0KTtcbiAgICAgIG9zYy5zdGFydChub3cpO1xuICAgICAgb3NjLnN0b3Aobm93ICsgMC4yMSk7XG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgcGxheUJ1ZmZlclNob2Nrd2F2ZSgpOiB2b2lkIHtcbiAgICB0aGlzLndpdGhTZngoKGN0eCwgZGVzdCwgbm93KSA9PiB7XG4gICAgICAvLyBEZWVwIHN1Yi1iYXNzIHRodW1wXG4gICAgICBjb25zdCBzdWIgPSBjdHguY3JlYXRlT3NjaWxsYXRvcigpO1xuICAgICAgY29uc3Qgc0dhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgc3ViLnR5cGUgPSAnc2luZSc7XG4gICAgICBzdWIuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKDE0MCwgbm93KTtcbiAgICAgIHN1Yi5mcmVxdWVuY3kuZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgzOCwgbm93ICsgMC4zMik7XG4gICAgICBzR2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lKDAuMzIsIG5vdyk7XG4gICAgICBzR2Fpbi5nYWluLmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMC4wMDEsIG5vdyArIDAuMzQpO1xuICAgICAgc3ViLmNvbm5lY3Qoc0dhaW4pLmNvbm5lY3QoZGVzdCk7XG4gICAgICBzdWIuc3RhcnQobm93KTtcbiAgICAgIHN1Yi5zdG9wKG5vdyArIDAuMzUpO1xuXG4gICAgICAvLyBDcnlzdGFsbGluZSBzaGllbGQgY2hpbWVcbiAgICAgIGNvbnN0IGNoaW1lID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICAgIGNvbnN0IGNHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGNoaW1lLnR5cGUgPSAndHJpYW5nbGUnO1xuICAgICAgY2hpbWUuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKDg4MCwgbm93KTtcbiAgICAgIGNoaW1lLmZyZXF1ZW5jeS5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDEzMjAsIG5vdyArIDAuMjQpO1xuICAgICAgY0dhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZSgwLjE0LCBub3cpO1xuICAgICAgY0dhaW4uZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAxLCBub3cgKyAwLjI2KTtcbiAgICAgIGNoaW1lLmNvbm5lY3QoY0dhaW4pLmNvbm5lY3QoZGVzdCk7XG4gICAgICBjaGltZS5zdGFydChub3cpO1xuICAgICAgY2hpbWUuc3RvcChub3cgKyAwLjI4KTtcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5RW1lcmdlbmN5Rmx1c2goKTogdm9pZCB7XG4gICAgdGhpcy53aXRoU2Z4KChjdHgsIGRlc3QsIG5vdykgPT4ge1xuICAgICAgY29uc3QgYnVmZmVyU2l6ZSA9IE1hdGguZmxvb3IoY3R4LnNhbXBsZVJhdGUgKiAwLjQ1KTtcbiAgICAgIGNvbnN0IGJ1ZiA9IGN0eC5jcmVhdGVCdWZmZXIoMSwgYnVmZmVyU2l6ZSwgY3R4LnNhbXBsZVJhdGUpO1xuICAgICAgY29uc3QgZGF0YSA9IGJ1Zi5nZXRDaGFubmVsRGF0YSgwKTtcbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgYnVmZmVyU2l6ZTsgaSsrKSB7XG4gICAgICAgIGRhdGFbaV0gPSAoTWF0aC5yYW5kb20oKSAqIDIgLSAxKSAqIE1hdGguc2luKChpIC8gYnVmZmVyU2l6ZSkgKiBNYXRoLlBJKTtcbiAgICAgIH1cbiAgICAgIGNvbnN0IG5vaXNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgbm9pc2UuYnVmZmVyID0gYnVmO1xuICAgICAgY29uc3QgZmlsdGVyID0gY3R4LmNyZWF0ZUJpcXVhZEZpbHRlcigpO1xuICAgICAgZmlsdGVyLnR5cGUgPSAnYmFuZHBhc3MnO1xuICAgICAgZmlsdGVyLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZSg1MDAsIG5vdyk7XG4gICAgICBmaWx0ZXIuZnJlcXVlbmN5LmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMjQwMCwgbm93ICsgMC4yMik7XG4gICAgICBmaWx0ZXIuZnJlcXVlbmN5LmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoNDIwLCBub3cgKyAwLjQ1KTtcbiAgICAgIGZpbHRlci5RLnZhbHVlID0gMS4yO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWUoMC4yNCwgbm93KTtcbiAgICAgIGdhaW4uZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAxLCBub3cgKyAwLjQ1KTtcbiAgICAgIG5vaXNlLmNvbm5lY3QoZmlsdGVyKS5jb25uZWN0KGdhaW4pLmNvbm5lY3QoZGVzdCk7XG4gICAgICBub2lzZS5zdGFydChub3cpO1xuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIHBsYXlGbGFyZUFsZXJ0KCk6IHZvaWQge1xuICAgIHRoaXMud2l0aFNmeCgoY3R4LCBkZXN0LCBub3cpID0+IHtcbiAgICAgIFswLCAwLjE0XS5mb3JFYWNoKChvZmZzZXQpID0+IHtcbiAgICAgICAgY29uc3QgdCA9IG5vdyArIG9mZnNldDtcbiAgICAgICAgY29uc3Qgb3NjID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICAgIG9zYy50eXBlID0gJ3NxdWFyZSc7XG4gICAgICAgIG9zYy5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoNzQwLCB0KTtcbiAgICAgICAgY29uc3QgZmlsdGVyID0gY3R4LmNyZWF0ZUJpcXVhZEZpbHRlcigpO1xuICAgICAgICBmaWx0ZXIudHlwZSA9ICdsb3dwYXNzJztcbiAgICAgICAgZmlsdGVyLmZyZXF1ZW5jeS52YWx1ZSA9IDE0MDA7XG4gICAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZSgwLjEsIHQpO1xuICAgICAgICBnYWluLmdhaW4uZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgwLjAwMSwgdCArIDAuMSk7XG4gICAgICAgIG9zYy5jb25uZWN0KGZpbHRlcikuY29ubmVjdChnYWluKS5jb25uZWN0KGRlc3QpO1xuICAgICAgICBvc2Muc3RhcnQodCk7XG4gICAgICAgIG9zYy5zdG9wKHQgKyAwLjExKTtcbiAgICAgIH0pO1xuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIHBsYXlFbnZTaGlmdChlbnY6IEVudlN0YXRlKTogdm9pZCB7XG4gICAgaWYgKGVudiA9PT0gJ25vcm1hbCcpIHJldHVybjtcbiAgICB0aGlzLndpdGhTZngoKGN0eCwgZGVzdCwgbm93KSA9PiB7XG4gICAgICBjb25zdCBvc2MgPSBjdHguY3JlYXRlT3NjaWxsYXRvcigpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBvc2MudHlwZSA9ICdzaW5lJztcbiAgICAgIGlmIChlbnYgPT09ICdudXRyaWVudF9zdXJnZScpIHtcbiAgICAgICAgb3NjLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZSgzMjAsIG5vdyk7XG4gICAgICAgIG9zYy5mcmVxdWVuY3kuZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSg1NjAsIG5vdyArIDAuMjgpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgb3NjLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZSg2NDAsIG5vdyk7XG4gICAgICAgIG9zYy5mcmVxdWVuY3kuZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgzNjAsIG5vdyArIDAuMjgpO1xuICAgICAgfVxuICAgICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lKDAuMTIsIG5vdyk7XG4gICAgICBnYWluLmdhaW4uZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgwLjAwMSwgbm93ICsgMC4zKTtcbiAgICAgIG9zYy5jb25uZWN0KGdhaW4pLmNvbm5lY3QoZGVzdCk7XG4gICAgICBvc2Muc3RhcnQobm93KTtcbiAgICAgIG9zYy5zdG9wKG5vdyArIDAuMzEpO1xuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIHBsYXlSb3VuZENsZWFyKCk6IHZvaWQge1xuICAgIHRoaXMud2l0aFNmeCgoY3R4LCBkZXN0LCBub3cpID0+IHtcbiAgICAgIGNvbnN0IG5vdGVzID0gWzQ0MCwgNTU0LjM3LCA2NTkuMjUsIDg4MF07XG4gICAgICBub3Rlcy5mb3JFYWNoKChmLCBpZHgpID0+IHtcbiAgICAgICAgY29uc3QgdCA9IG5vdyArIGlkeCAqIDAuMDg7XG4gICAgICAgIGNvbnN0IG9zYyA9IGN0eC5jcmVhdGVPc2NpbGxhdG9yKCk7XG4gICAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgICBvc2MudHlwZSA9ICd0cmlhbmdsZSc7XG4gICAgICAgIG9zYy5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoZiwgdCk7XG4gICAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZSgwLjE2LCB0KTtcbiAgICAgICAgZ2Fpbi5nYWluLmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMC4wMDEsIHQgKyAwLjMpO1xuICAgICAgICBvc2MuY29ubmVjdChnYWluKS5jb25uZWN0KGRlc3QpO1xuICAgICAgICBvc2Muc3RhcnQodCk7XG4gICAgICAgIG9zYy5zdG9wKHQgKyAwLjMyKTtcbiAgICAgIH0pO1xuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIHBsYXlHYW1lT3ZlcigpOiB2b2lkIHtcbiAgICB0aGlzLndpdGhTZngoKGN0eCwgZGVzdCwgbm93KSA9PiB7XG4gICAgICBjb25zdCBub3RlcyA9IFszMzAsIDI5My42NiwgMjQ2Ljk0LCAxOTZdO1xuICAgICAgbm90ZXMuZm9yRWFjaCgoZiwgaWR4KSA9PiB7XG4gICAgICAgIGNvbnN0IHQgPSBub3cgKyBpZHggKiAwLjE0O1xuICAgICAgICBjb25zdCBvc2MgPSBjdHguY3JlYXRlT3NjaWxsYXRvcigpO1xuICAgICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgICAgb3NjLnR5cGUgPSAnc2F3dG9vdGgnO1xuICAgICAgICBvc2MuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKGYsIHQpO1xuICAgICAgICBjb25zdCBmaWx0ZXIgPSBjdHguY3JlYXRlQmlxdWFkRmlsdGVyKCk7XG4gICAgICAgIGZpbHRlci50eXBlID0gJ2xvd3Bhc3MnO1xuICAgICAgICBmaWx0ZXIuZnJlcXVlbmN5LnZhbHVlID0gNzIwO1xuICAgICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWUoMC4xNCwgdCk7XG4gICAgICAgIGdhaW4uZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAxLCB0ICsgMC4yNSk7XG4gICAgICAgIG9zYy5jb25uZWN0KGZpbHRlcikuY29ubmVjdChnYWluKS5jb25uZWN0KGRlc3QpO1xuICAgICAgICBvc2Muc3RhcnQodCk7XG4gICAgICAgIG9zYy5zdG9wKHQgKyAwLjI2KTtcbiAgICAgIH0pO1xuICAgIH0pO1xuICB9XG59XG4iLCAiZXhwb3J0IHR5cGUgU2NyZWVuU3RhdGUgPSAndGl0bGUnIHwgJ3BsYXlpbmcnIHwgJ3BhdXNlZCcgfCAndXBncmFkZScgfCAnZ2FtZW92ZXInO1xuXG5leHBvcnQgdHlwZSBBbnRpYmlvdGljSWQgPSAnYW1iZXInIHwgJ21hZ2VudGEnIHwgJ3Zpb2xldCc7XG5cbmV4cG9ydCB0eXBlIEVudlN0YXRlID0gJ25vcm1hbCcgfCAnbnV0cmllbnRfc3VyZ2UnIHwgJ3RlbXBfZHJvcCc7XG5cbmV4cG9ydCB0eXBlIEJhY3Rlcml1bVNoYXBlID0gJ2JhY2lsbHVzJyB8ICdjb2NjdXMnIHwgJ2RpcGxvY29jY3VzJztcblxuZXhwb3J0IHR5cGUgVXBncmFkZUlkID1cbiAgfCAndGFyZ2V0ZWRfY2F0YWx5c3QnXG4gIHwgJ3NoaWVsZGVkX2FnYXInXG4gIHwgJ2RlZXBfc2NhbidcbiAgfCAncGhhZ2VfY29ja3RhaWwnXG4gIHwgJ2Jpb19zdGFiaWxpemVyJ1xuICB8ICdmbHVzaF9ub3p6bGUnO1xuXG5leHBvcnQgaW50ZXJmYWNlIFVwZ3JhZGVEZWYge1xuICBpZDogVXBncmFkZUlkO1xuICB0YWc6IHN0cmluZztcbiAgdGl0bGU6IHN0cmluZztcbiAgZGVzY3JpcHRpb246IHN0cmluZztcbn1cblxuZXhwb3J0IGludGVyZmFjZSBCYWN0ZXJpdW0ge1xuICBpZDogbnVtYmVyO1xuICB4OiBudW1iZXI7IC8vIE5vcm1hbGl6ZWQgZGlzaCBjb29yZGluYXRlcyAoLTEuLjEpXG4gIHk6IG51bWJlcjtcbiAgdng6IG51bWJlcjtcbiAgdnk6IG51bWJlcjtcbiAgYW5nbGU6IG51bWJlcjtcbiAgc3BpbjogbnVtYmVyO1xuICByYWRpdXM6IG51bWJlcjtcbiAgc2hhcGU6IEJhY3Rlcml1bVNoYXBlO1xuICBocDogbnVtYmVyO1xuICBtYXhIcDogbnVtYmVyO1xuICByZXNpc3RhbmNlczogUmVjb3JkPEFudGliaW90aWNJZCwgYm9vbGVhbj47XG4gIGRpdmlkZVRpbWVyOiBudW1iZXI7XG4gIHBsYXNtaWRDb29sZG93bjogbnVtYmVyO1xuICBmbGFzaFRpbWVyOiBudW1iZXI7XG4gIGRhbWFnZUZsYXNoOiBudW1iZXI7XG4gIGFnZTogbnVtYmVyO1xuICBzZWN0b3JJbmRleDogbnVtYmVyO1xuICBzdHVuVGltZXI6IG51bWJlcjtcbn1cblxuZXhwb3J0IGludGVyZmFjZSBQaGFnZSB7XG4gIGlkOiBudW1iZXI7XG4gIHg6IG51bWJlcjtcbiAgeTogbnVtYmVyO1xuICB2eDogbnVtYmVyO1xuICB2eTogbnVtYmVyO1xuICBhbmdsZTogbnVtYmVyO1xuICB0YXJnZXRJZDogbnVtYmVyIHwgbnVsbDtcbiAgbGlmZTogbnVtYmVyO1xuICBtYXhMaWZlOiBudW1iZXI7XG59XG5cbmV4cG9ydCBpbnRlcmZhY2UgUGxhc21pZFJpbmcge1xuICB4OiBudW1iZXI7XG4gIHk6IG51bWJlcjtcbiAgcmFkaXVzOiBudW1iZXI7XG4gIG1heFJhZGl1czogbnVtYmVyO1xuICBhbnRpYmlvdGljOiBBbnRpYmlvdGljSWQ7XG4gIGFscGhhOiBudW1iZXI7XG4gIHRhcmdldFg/OiBudW1iZXI7XG4gIHRhcmdldFk/OiBudW1iZXI7XG59XG5cbmV4cG9ydCBpbnRlcmZhY2UgUGFydGljbGUge1xuICB4OiBudW1iZXI7XG4gIHk6IG51bWJlcjtcbiAgdng6IG51bWJlcjtcbiAgdnk6IG51bWJlcjtcbiAgcmFkaXVzOiBudW1iZXI7XG4gIGNvbG9yOiBzdHJpbmc7XG4gIGxpZmU6IG51bWJlcjtcbiAgbWF4TGlmZTogbnVtYmVyO1xufVxuXG5leHBvcnQgaW50ZXJmYWNlIFNob2Nrd2F2ZUFyYyB7XG4gIHNlY3RvckluZGV4OiBudW1iZXI7XG4gIHJhZGl1czogbnVtYmVyO1xuICBtYXhSYWRpdXM6IG51bWJlcjtcbiAgY29sb3I6IHN0cmluZztcbiAgbGlmZTogbnVtYmVyO1xuICBtYXhMaWZlOiBudW1iZXI7XG4gIHdpZHRoOiBudW1iZXI7XG59XG5cbmV4cG9ydCBpbnRlcmZhY2UgRmxvYXRpbmdUZXh0IHtcbiAgeDogbnVtYmVyO1xuICB5OiBudW1iZXI7XG4gIHZ5OiBudW1iZXI7XG4gIHRleHQ6IHN0cmluZztcbiAgY29sb3I6IHN0cmluZztcbiAgbGlmZTogbnVtYmVyO1xuICBtYXhMaWZlOiBudW1iZXI7XG59XG5cbmV4cG9ydCBpbnRlcmZhY2UgRmx1c2hXYXZlIHtcbiAgcmFkaXVzOiBudW1iZXI7XG4gIG1heFJhZGl1czogbnVtYmVyO1xuICBsaWZlOiBudW1iZXI7XG4gIG1heExpZmU6IG51bWJlcjtcbn1cblxuZXhwb3J0IGludGVyZmFjZSBBbnRpYmlvdGljQ291cnNlIHtcbiAgaWQ6IEFudGliaW90aWNJZDtcbiAgYWN0aXZlOiBib29sZWFuO1xuICBwcm9ncmVzczogbnVtYmVyOyAvLyAwLi4xXG4gIGR1cmF0aW9uOiBudW1iZXI7XG4gIGNvb2xkb3duOiBudW1iZXI7XG4gIG1heENvb2xkb3duOiBudW1iZXI7XG4gIGNvc3Q6IG51bWJlcjtcbiAgc3VwcHJlc3Npb25UaW1lcjogbnVtYmVyO1xufVxuXG5leHBvcnQgaW50ZXJmYWNlIFNlY3RvciB7XG4gIGluZGV4OiBudW1iZXI7XG4gIHN0YXJ0QW5nbGU6IG51bWJlcjtcbiAgZW5kQW5nbGU6IG51bWJlcjtcbiAgYnVmZmVyVGltZXI6IG51bWJlcjtcbiAgYnVmZmVyTWF4OiBudW1iZXI7XG4gIGZsYXJlVGVsZWdyYXBoOiBudW1iZXI7XG4gIGZsYXJlVGVsZWdyYXBoTWF4OiBudW1iZXI7XG4gIGZsYXJlQWN0aXZlOiBib29sZWFuO1xuICBmbGFyZVByb2dyZXNzOiBudW1iZXI7IC8vIDAuLjEgc3dlZXBzIGZyb20gcmltIGlud2FyZFxuICBmbGFyZUJsb2NrZWQ6IGJvb2xlYW47XG4gIGhvdmVyQW1vdW50OiBudW1iZXI7XG59XG5cbmV4cG9ydCBpbnRlcmZhY2UgQWxlcnRTdGF0ZSB7XG4gIHRleHQ6IHN0cmluZztcbiAgdG9uZTogJ2RhbmdlcicgfCAnc3luZXJneScgfCAnaW5mbyc7XG4gIHRpbWVyOiBudW1iZXI7XG59XG5cbmV4cG9ydCBpbnRlcmZhY2UgU2F2ZURhdGEge1xuICBzY2hlbWFWZXJzaW9uOiBudW1iZXI7XG4gIGhpZ2hTY29yZTogbnVtYmVyO1xuICBiZXN0Um91bmQ6IG51bWJlcjtcbn1cblxuZXhwb3J0IGNvbnN0IEFOVElCSU9USUNfSURTOiBBbnRpYmlvdGljSWRbXSA9IFsnYW1iZXInLCAnbWFnZW50YScsICd2aW9sZXQnXTtcblxuZXhwb3J0IGNvbnN0IEFOVElCSU9USUNfQ09MT1JTOiBSZWNvcmQ8QW50aWJpb3RpY0lkLCBzdHJpbmc+ID0ge1xuICBhbWJlcjogJyNmZmIwMjAnLFxuICBtYWdlbnRhOiAnI2ZmMmU5MycsXG4gIHZpb2xldDogJyNhODU1ZjcnLFxufTtcblxuZXhwb3J0IGNvbnN0IEFOVElCSU9USUNfTkFNRVM6IFJlY29yZDxBbnRpYmlvdGljSWQsIHN0cmluZz4gPSB7XG4gIGFtYmVyOiAnQW1iZXInLFxuICBtYWdlbnRhOiAnTWFnZW50YScsXG4gIHZpb2xldDogJ1Zpb2xldCcsXG59O1xuXG5leHBvcnQgY29uc3QgVVBHUkFERV9DQVRBTE9HOiBVcGdyYWRlRGVmW10gPSBbXG4gIHtcbiAgICBpZDogJ3RhcmdldGVkX2NhdGFseXN0JyxcbiAgICB0YWc6ICdQaGFybWFjb2xvZ3knLFxuICAgIHRpdGxlOiAnVGFyZ2V0ZWQgQ2F0YWx5c3RzJyxcbiAgICBkZXNjcmlwdGlvbjogJ0FudGliaW90aWMgY291cnNlcyBmaW5pc2ggMjUlIGZhc3RlciBhbmQgZGVhbCArMzUlIENvbWJpbmF0aW9uIFRoZXJhcHkgc3luZXJneSBkYW1hZ2UuJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnc2hpZWxkZWRfYWdhcicsXG4gICAgdGFnOiAnQ29udGFpbm1lbnQnLFxuICAgIHRpdGxlOiAnU2hpZWxkZWQgQWdhcicsXG4gICAgZGVzY3JpcHRpb246ICdTZWN0b3IgQnVmZmVycyBsYXN0ICs1MCUgbG9uZ2VyLCBjb3N0IDMwJSBsZXNzIEJpby1DciwgYW5kIHNob2Nrd2F2ZXMgc3R1biBuZWFyYnkgc3VwZXJidWdzLicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2RlZXBfc2NhbicsXG4gICAgdGFnOiAnRGlhZ25vc3RpY3MnLFxuICAgIHRpdGxlOiAnRGVlcCBTY2FucycsXG4gICAgZGVzY3JpcHRpb246ICdSZXZlYWxzIEltbXVuZSBGbGFyZXMgMnMgZWFybGllciwgaGlnaGxpZ2h0cyBpbW1pbmVudCBwbGFzbWlkIHN3YXBzLCBhbmQgc2xvd3MgdHJhbnNmZXIgcmF0ZSBieSAzMCUuJyxcbiAgfSxcbiAge1xuICAgIGlkOiAncGhhZ2VfY29ja3RhaWwnLFxuICAgIHRhZzogJ1Zpcm9sb2d5JyxcbiAgICB0aXRsZTogJ1BoYWdlIFBhaXJpbmcrJyxcbiAgICBkZXNjcmlwdGlvbjogJ0VhY2ggUGhhZ2UgZG9zZSByZWxlYXNlcyArNCBmYXN0ZXIgYmFjdGVyaW9waGFnZXMgd2l0aCBleHRlbmRlZCBodW50aW5nIGxpZmVzcGFuLicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2Jpb19zdGFiaWxpemVyJyxcbiAgICB0YWc6ICdQYXRpZW50IENhcmUnLFxuICAgIHRpdGxlOiAnQmlvLVN0YWJpbGl6ZXInLFxuICAgIGRlc2NyaXB0aW9uOiAnSW1tZWRpYXRlbHkgcmVzdG9yZXMgKzI0JSBQYXRpZW50IEhlYWx0aCBhbmQgc2xvd3Mgc3VwZXJidWcgZGVjbGluZSByYXRlIGJ5IDI1JS4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICdmbHVzaF9ub3p6bGUnLFxuICAgIHRhZzogJ1N0ZXJpbGl6YXRpb24nLFxuICAgIHRpdGxlOiAnUHJlc3N1cml6ZWQgRmx1c2gnLFxuICAgIGRlc2NyaXB0aW9uOiAnRW1lcmdlbmN5IEZsdXNoIGNsZWFycyArMzUlIG1vcmUgc3VyZmFjZSBiYWN0ZXJpYSBhbmQgcmVjaGFyZ2VzIDMwJSBmYXN0ZXIuJyxcbiAgfSxcbl07XG5cbmV4cG9ydCBpbnRlcmZhY2UgR2FtZUhhbmRsZSB7XG4gIHN0YXRlOiB7XG4gICAgc2NyZWVuOiBTY3JlZW5TdGF0ZTtcbiAgICBzY29yZTogbnVtYmVyO1xuICAgIGxpdmVzOiBudW1iZXI7XG4gICAgaGVhbHRoOiBudW1iZXI7XG4gICAgcmVzaXN0YW5jZVBjdDogbnVtYmVyO1xuICAgIHJvdW5kOiBudW1iZXI7XG4gICAgY3JlZGl0czogbnVtYmVyO1xuICAgIGJhY3RlcmlhQ291bnQ6IG51bWJlcjtcbiAgICByZXNpc3RhbnRDb3VudDogbnVtYmVyO1xuICAgIGVudlN0YXRlOiBFbnZTdGF0ZTtcbiAgICBhY3RpdmVDb3Vyc2VzOiBBbnRpYmlvdGljSWRbXTtcbiAgICBwbGF5ZXI6IHsgeDogbnVtYmVyOyB5OiBudW1iZXIgfTtcbiAgfTtcbiAgc2ltKHNlY29uZHM6IG51bWJlcik6IHZvaWQ7XG4gIHBhdXNlKCk6IHZvaWQ7XG4gIHJlc3VtZSgpOiB2b2lkO1xuICBzdGFydCgpOiB2b2lkO1xuICByZXN0YXJ0KCk6IHZvaWQ7XG4gIHRvZ2dsZUFudGliaW90aWMoaWQ6IEFudGliaW90aWNJZCk6IHZvaWQ7XG4gIGRlcGxveVBoYWdlcygpOiB2b2lkO1xuICBkZXBsb3lGbHVzaCgpOiB2b2lkO1xuICBidWZmZXJTZWN0b3Ioc2VjdG9ySW5kZXg6IG51bWJlcik6IHZvaWQ7XG4gIHRyaWdnZXJGbGFyZShzZWN0b3JJbmRleD86IG51bWJlcik6IHZvaWQ7XG4gIGNob29zZVVwZ3JhZGUoaWQ6IFVwZ3JhZGVJZCk6IHZvaWQ7XG59XG5cbmRlY2xhcmUgZ2xvYmFsIHtcbiAgaW50ZXJmYWNlIFdpbmRvdyB7XG4gICAgZ2FtZT86IEdhbWVIYW5kbGU7XG4gIH1cbn1cbiIsICJpbXBvcnQge1xuICBBTlRJQklPVElDX0NPTE9SUyxcbiAgQU5USUJJT1RJQ19JRFMsXG4gIEFOVElCSU9USUNfTkFNRVMsXG4gIFVQR1JBREVfQ0FUQUxPRyxcbiAgdHlwZSBBbGVydFN0YXRlLFxuICB0eXBlIEFudGliaW90aWNDb3Vyc2UsXG4gIHR5cGUgQW50aWJpb3RpY0lkLFxuICB0eXBlIEJhY3Rlcml1bSxcbiAgdHlwZSBCYWN0ZXJpdW1TaGFwZSxcbiAgdHlwZSBFbnZTdGF0ZSxcbiAgdHlwZSBGbG9hdGluZ1RleHQsXG4gIHR5cGUgRmx1c2hXYXZlLFxuICB0eXBlIFBhcnRpY2xlLFxuICB0eXBlIFBoYWdlLFxuICB0eXBlIFBsYXNtaWRSaW5nLFxuICB0eXBlIFNjcmVlblN0YXRlLFxuICB0eXBlIFNlY3RvcixcbiAgdHlwZSBTaG9ja3dhdmVBcmMsXG4gIHR5cGUgVXBncmFkZURlZixcbiAgdHlwZSBVcGdyYWRlSWQsXG59IGZyb20gJy4vdHlwZXMnO1xuaW1wb3J0IHR5cGUgeyBTb3VuZENvbnRyb2xsZXIgfSBmcm9tICcuL2F1ZGlvJztcblxuZXhwb3J0IGNvbnN0IFNFQ1RPUl9DT1VOVCA9IDY7XG5jb25zdCBNQVhfQkFDVEVSSUEgPSAxMzU7XG5jb25zdCBESVNIX1BMQVlfUkFESVVTID0gMC45MTtcblxuZXhwb3J0IGNsYXNzIFNpbXVsYXRpb24ge1xuICBwdWJsaWMgc2NyZWVuOiBTY3JlZW5TdGF0ZSA9ICd0aXRsZSc7XG4gIHB1YmxpYyByb3VuZCA9IDE7XG4gIHB1YmxpYyByb3VuZFRpbWVyID0gNDA7XG4gIHB1YmxpYyByb3VuZER1cmF0aW9uID0gNDA7XG4gIHB1YmxpYyBoZWFsdGggPSAxMDA7XG4gIHB1YmxpYyBjcmVkaXRzID0gNjU7XG4gIHB1YmxpYyBzY29yZSA9IDA7XG4gIHB1YmxpYyBoaWdoU2NvcmUgPSAwO1xuICBwdWJsaWMgYmVzdFJvdW5kID0gMTtcbiAgcHVibGljIHBlYWtSZXNpc3RhbmNlUGN0ID0gMDtcbiAgcHVibGljIHRpbWUgPSAwO1xuICBwdWJsaWMgc2hha2VUaW1lciA9IDA7XG4gIHB1YmxpYyBzaGFrZUludGVuc2l0eSA9IDA7XG5cbiAgcHVibGljIGVudlN0YXRlOiBFbnZTdGF0ZSA9ICdub3JtYWwnO1xuICBwdWJsaWMgZW52VGltZXIgPSAxNDtcbiAgcHVibGljIGV2b2x1dGlvblRyYXBUaW1lciA9IDA7XG4gIHB1YmxpYyBmbGFyZVNwYXduVGltZXIgPSA5O1xuXG4gIHB1YmxpYyBwaGFnZUNvb2xkb3duID0gMDtcbiAgcHVibGljIHBoYWdlTWF4Q29vbGRvd24gPSA1LjU7XG4gIHB1YmxpYyBmbHVzaENvb2xkb3duID0gMDtcbiAgcHVibGljIGZsdXNoTWF4Q29vbGRvd24gPSA5LjA7XG5cbiAgcHVibGljIGhvdmVyZWRTZWN0b3IgPSAtMTtcbiAgcHVibGljIHNlbGVjdGVkU2VjdG9yID0gMDtcblxuICBwdWJsaWMgYmFjdGVyaWE6IEJhY3Rlcml1bVtdID0gW107XG4gIHB1YmxpYyBwaGFnZXM6IFBoYWdlW10gPSBbXTtcbiAgcHVibGljIHBsYXNtaWRSaW5nczogUGxhc21pZFJpbmdbXSA9IFtdO1xuICBwdWJsaWMgcGFydGljbGVzOiBQYXJ0aWNsZVtdID0gW107XG4gIHB1YmxpYyBzaG9ja3dhdmVzOiBTaG9ja3dhdmVBcmNbXSA9IFtdO1xuICBwdWJsaWMgZmxvYXRpbmdUZXh0czogRmxvYXRpbmdUZXh0W10gPSBbXTtcbiAgcHVibGljIGZsdXNoV2F2ZXM6IEZsdXNoV2F2ZVtdID0gW107XG4gIHB1YmxpYyBzZWN0b3JzOiBTZWN0b3JbXSA9IFtdO1xuICBwdWJsaWMgY291cnNlczogUmVjb3JkPEFudGliaW90aWNJZCwgQW50aWJpb3RpY0NvdXJzZT47XG4gIHB1YmxpYyB1cGdyYWRlczogUmVjb3JkPFVwZ3JhZGVJZCwgbnVtYmVyPjtcbiAgcHVibGljIG9mZmVyZWRVcGdyYWRlczogVXBncmFkZURlZltdID0gW107XG4gIHB1YmxpYyBhbGVydDogQWxlcnRTdGF0ZSA9IHsgdGV4dDogJycsIHRvbmU6ICdpbmZvJywgdGltZXI6IDAgfTtcblxuICBwcml2YXRlIG5leHRFbnRpdHlJZCA9IDE7XG4gIHByaXZhdGUgc291bmQ6IFNvdW5kQ29udHJvbGxlcjtcbiAgcHJpdmF0ZSBvblN0YXRlQ2hhbmdlZD86ICgpID0+IHZvaWQ7XG4gIHByaXZhdGUgb25TYXZlTWlsZXN0b25lPzogKCkgPT4gdm9pZDtcblxuICBjb25zdHJ1Y3RvcihcbiAgICBzb3VuZDogU291bmRDb250cm9sbGVyLFxuICAgIGNhbGxiYWNrcz86IHsgb25TdGF0ZUNoYW5nZWQ/OiAoKSA9PiB2b2lkOyBvblNhdmVNaWxlc3RvbmU/OiAoKSA9PiB2b2lkIH1cbiAgKSB7XG4gICAgdGhpcy5zb3VuZCA9IHNvdW5kO1xuICAgIHRoaXMub25TdGF0ZUNoYW5nZWQgPSBjYWxsYmFja3M/Lm9uU3RhdGVDaGFuZ2VkO1xuICAgIHRoaXMub25TYXZlTWlsZXN0b25lID0gY2FsbGJhY2tzPy5vblNhdmVNaWxlc3RvbmU7XG5cbiAgICB0aGlzLmNvdXJzZXMgPSB0aGlzLmNyZWF0ZUluaXRpYWxDb3Vyc2VzKCk7XG4gICAgdGhpcy51cGdyYWRlcyA9IHRoaXMuY3JlYXRlSW5pdGlhbFVwZ3JhZGVzKCk7XG4gICAgdGhpcy5zZWN0b3JzID0gdGhpcy5jcmVhdGVTZWN0b3JzKCk7XG4gICAgdGhpcy5zZWVkQW1iaWVudENvbG9ueSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBjcmVhdGVJbml0aWFsQ291cnNlcygpOiBSZWNvcmQ8QW50aWJpb3RpY0lkLCBBbnRpYmlvdGljQ291cnNlPiB7XG4gICAgcmV0dXJuIHtcbiAgICAgIGFtYmVyOiB7XG4gICAgICAgIGlkOiAnYW1iZXInLFxuICAgICAgICBhY3RpdmU6IGZhbHNlLFxuICAgICAgICBwcm9ncmVzczogMCxcbiAgICAgICAgZHVyYXRpb246IDcuNSxcbiAgICAgICAgY29vbGRvd246IDAsXG4gICAgICAgIG1heENvb2xkb3duOiA0LjAsXG4gICAgICAgIGNvc3Q6IDE4LFxuICAgICAgICBzdXBwcmVzc2lvblRpbWVyOiAwLFxuICAgICAgfSxcbiAgICAgIG1hZ2VudGE6IHtcbiAgICAgICAgaWQ6ICdtYWdlbnRhJyxcbiAgICAgICAgYWN0aXZlOiBmYWxzZSxcbiAgICAgICAgcHJvZ3Jlc3M6IDAsXG4gICAgICAgIGR1cmF0aW9uOiA4LjAsXG4gICAgICAgIGNvb2xkb3duOiAwLFxuICAgICAgICBtYXhDb29sZG93bjogNC41LFxuICAgICAgICBjb3N0OiAyMCxcbiAgICAgICAgc3VwcHJlc3Npb25UaW1lcjogMCxcbiAgICAgIH0sXG4gICAgICB2aW9sZXQ6IHtcbiAgICAgICAgaWQ6ICd2aW9sZXQnLFxuICAgICAgICBhY3RpdmU6IGZhbHNlLFxuICAgICAgICBwcm9ncmVzczogMCxcbiAgICAgICAgZHVyYXRpb246IDguNSxcbiAgICAgICAgY29vbGRvd246IDAsXG4gICAgICAgIG1heENvb2xkb3duOiA1LjAsXG4gICAgICAgIGNvc3Q6IDIyLFxuICAgICAgICBzdXBwcmVzc2lvblRpbWVyOiAwLFxuICAgICAgfSxcbiAgICB9O1xuICB9XG5cbiAgcHJpdmF0ZSBjcmVhdGVJbml0aWFsVXBncmFkZXMoKTogUmVjb3JkPFVwZ3JhZGVJZCwgbnVtYmVyPiB7XG4gICAgcmV0dXJuIHtcbiAgICAgIHRhcmdldGVkX2NhdGFseXN0OiAwLFxuICAgICAgc2hpZWxkZWRfYWdhcjogMCxcbiAgICAgIGRlZXBfc2NhbjogMCxcbiAgICAgIHBoYWdlX2NvY2t0YWlsOiAwLFxuICAgICAgYmlvX3N0YWJpbGl6ZXI6IDAsXG4gICAgICBmbHVzaF9ub3p6bGU6IDAsXG4gICAgfTtcbiAgfVxuXG4gIHByaXZhdGUgY3JlYXRlU2VjdG9ycygpOiBTZWN0b3JbXSB7XG4gICAgY29uc3Qgb3V0OiBTZWN0b3JbXSA9IFtdO1xuICAgIGNvbnN0IHN0ZXAgPSAoTWF0aC5QSSAqIDIpIC8gU0VDVE9SX0NPVU5UO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgU0VDVE9SX0NPVU5UOyBpKyspIHtcbiAgICAgIG91dC5wdXNoKHtcbiAgICAgICAgaW5kZXg6IGksXG4gICAgICAgIHN0YXJ0QW5nbGU6IGkgKiBzdGVwIC0gTWF0aC5QSSAvIDIsXG4gICAgICAgIGVuZEFuZ2xlOiAoaSArIDEpICogc3RlcCAtIE1hdGguUEkgLyAyLFxuICAgICAgICBidWZmZXJUaW1lcjogMCxcbiAgICAgICAgYnVmZmVyTWF4OiA1LjUsXG4gICAgICAgIGZsYXJlVGVsZWdyYXBoOiAwLFxuICAgICAgICBmbGFyZVRlbGVncmFwaE1heDogMy40LFxuICAgICAgICBmbGFyZUFjdGl2ZTogZmFsc2UsXG4gICAgICAgIGZsYXJlUHJvZ3Jlc3M6IDAsXG4gICAgICAgIGZsYXJlQmxvY2tlZDogZmFsc2UsXG4gICAgICAgIGhvdmVyQW1vdW50OiAwLFxuICAgICAgfSk7XG4gICAgfVxuICAgIHJldHVybiBvdXQ7XG4gIH1cblxuICBwdWJsaWMgc2VlZEFtYmllbnRDb2xvbnkoKTogdm9pZCB7XG4gICAgdGhpcy5iYWN0ZXJpYSA9IFtdO1xuICAgIHRoaXMucGhhZ2VzID0gW107XG4gICAgdGhpcy5wbGFzbWlkUmluZ3MgPSBbXTtcbiAgICB0aGlzLnBhcnRpY2xlcyA9IFtdO1xuICAgIHRoaXMuc2hvY2t3YXZlcyA9IFtdO1xuICAgIHRoaXMuZmxvYXRpbmdUZXh0cyA9IFtdO1xuICAgIHRoaXMuZmx1c2hXYXZlcyA9IFtdO1xuXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCAyNDsgaSsrKSB7XG4gICAgICBjb25zdCByID0gTWF0aC5zcXJ0KE1hdGgucmFuZG9tKCkpICogMC43ODtcbiAgICAgIGNvbnN0IHRoZXRhID0gTWF0aC5yYW5kb20oKSAqIE1hdGguUEkgKiAyO1xuICAgICAgY29uc3QgcmVzOiBQYXJ0aWFsPFJlY29yZDxBbnRpYmlvdGljSWQsIGJvb2xlYW4+PiA9IHt9O1xuICAgICAgaWYgKGkgPCAzKSByZXMuYW1iZXIgPSB0cnVlO1xuICAgICAgZWxzZSBpZiAoaSA9PT0gMykgcmVzLm1hZ2VudGEgPSB0cnVlO1xuICAgICAgdGhpcy5zcGF3bkJhY3Rlcml1bShNYXRoLmNvcyh0aGV0YSkgKiByLCBNYXRoLnNpbih0aGV0YSkgKiByLCByZXMpO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBzdGFydE5ld0dhbWUoKTogdm9pZCB7XG4gICAgdGhpcy5zY3JlZW4gPSAncGxheWluZyc7XG4gICAgdGhpcy5yb3VuZCA9IDE7XG4gICAgdGhpcy5oZWFsdGggPSAxMDA7XG4gICAgdGhpcy5jcmVkaXRzID0gNjU7XG4gICAgdGhpcy5zY29yZSA9IDA7XG4gICAgdGhpcy5wZWFrUmVzaXN0YW5jZVBjdCA9IDA7XG4gICAgdGhpcy5ldm9sdXRpb25UcmFwVGltZXIgPSAwO1xuICAgIHRoaXMucGhhZ2VDb29sZG93biA9IDA7XG4gICAgdGhpcy5mbHVzaENvb2xkb3duID0gMDtcbiAgICB0aGlzLmNvdXJzZXMgPSB0aGlzLmNyZWF0ZUluaXRpYWxDb3Vyc2VzKCk7XG4gICAgdGhpcy51cGdyYWRlcyA9IHRoaXMuY3JlYXRlSW5pdGlhbFVwZ3JhZGVzKCk7XG4gICAgdGhpcy5zZWN0b3JzID0gdGhpcy5jcmVhdGVTZWN0b3JzKCk7XG4gICAgdGhpcy5zdGFydFJvdW5kKDEpO1xuICAgIHRoaXMuc2V0QWxlcnQoJ0NPTlRBSU4gVEhFIENPTE9OWSBcdTAwQjcgRklOSVNIIEZVTEwgQ09VUlNFUyEnLCAnaW5mbycsIDQuMCk7XG4gICAgdGhpcy5vblN0YXRlQ2hhbmdlZD8uKCk7XG4gIH1cblxuICBwdWJsaWMgc3RhcnRSb3VuZChyb3VuZE51bTogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5yb3VuZCA9IHJvdW5kTnVtO1xuICAgIHRoaXMucm91bmREdXJhdGlvbiA9IE1hdGgubWluKDU1LCAzNiArIChyb3VuZE51bSAtIDEpICogNCk7XG4gICAgdGhpcy5yb3VuZFRpbWVyID0gdGhpcy5yb3VuZER1cmF0aW9uO1xuICAgIHRoaXMuZW52U3RhdGUgPSAnbm9ybWFsJztcbiAgICB0aGlzLmVudlRpbWVyID0gMTEgKyBNYXRoLnJhbmRvbSgpICogNDtcbiAgICB0aGlzLmZsYXJlU3Bhd25UaW1lciA9IE1hdGgubWF4KDUuNSwgOS41IC0gcm91bmROdW0gKiAwLjYpO1xuICAgIHRoaXMuZXZvbHV0aW9uVHJhcFRpbWVyID0gMDtcbiAgICB0aGlzLnBoYWdlcyA9IFtdO1xuICAgIHRoaXMucGxhc21pZFJpbmdzID0gW107XG4gICAgdGhpcy5zaG9ja3dhdmVzID0gW107XG4gICAgdGhpcy5mbHVzaFdhdmVzID0gW107XG5cbiAgICBmb3IgKGNvbnN0IHMgb2YgdGhpcy5zZWN0b3JzKSB7XG4gICAgICBzLmJ1ZmZlclRpbWVyID0gMDtcbiAgICAgIHMuZmxhcmVUZWxlZ3JhcGggPSAwO1xuICAgICAgcy5mbGFyZUFjdGl2ZSA9IGZhbHNlO1xuICAgICAgcy5mbGFyZVByb2dyZXNzID0gMDtcbiAgICAgIHMuZmxhcmVCbG9ja2VkID0gZmFsc2U7XG4gICAgfVxuXG4gICAgLy8gUmVzZXQgYmFjdGVyaWEgY2xlYW5seSBwZXIgcm91bmQgd2l0aCBlc2NhbGF0aW5nIHJlc2lzdGFudCBzdHJhaW5zXG4gICAgdGhpcy5iYWN0ZXJpYSA9IFtdO1xuICAgIGNvbnN0IGJhc2VDb3VudCA9IE1hdGgubWluKDQ4LCAyMiArIHJvdW5kTnVtICogNSk7XG4gICAgY29uc3QgcmVzaXN0YW50Q291bnQgPSBNYXRoLm1pbihNYXRoLmZsb29yKGJhc2VDb3VudCAqIDAuNDUpLCAzICsgcm91bmROdW0gKiAyKTtcblxuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgYmFzZUNvdW50OyBpKyspIHtcbiAgICAgIGNvbnN0IHIgPSAwLjE0ICsgTWF0aC5zcXJ0KE1hdGgucmFuZG9tKCkpICogMC43MjtcbiAgICAgIGNvbnN0IHRoZXRhID0gTWF0aC5yYW5kb20oKSAqIE1hdGguUEkgKiAyO1xuICAgICAgY29uc3QgcmVzOiBQYXJ0aWFsPFJlY29yZDxBbnRpYmlvdGljSWQsIGJvb2xlYW4+PiA9IHt9O1xuICAgICAgaWYgKGkgPCByZXNpc3RhbnRDb3VudCkge1xuICAgICAgICBjb25zdCBwcmltYXJ5ID0gQU5USUJJT1RJQ19JRFNbaSAlIEFOVElCSU9USUNfSURTLmxlbmd0aF07XG4gICAgICAgIHJlc1twcmltYXJ5XSA9IHRydWU7XG4gICAgICAgIGlmIChyb3VuZE51bSA+PSAzICYmIGkgJSAzID09PSAwKSB7XG4gICAgICAgICAgcmVzW0FOVElCSU9USUNfSURTWyhpICsgMSkgJSBBTlRJQklPVElDX0lEUy5sZW5ndGhdXSA9IHRydWU7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICAgIHRoaXMuc3Bhd25CYWN0ZXJpdW0oTWF0aC5jb3ModGhldGEpICogciwgTWF0aC5zaW4odGhldGEpICogciwgcmVzKTtcbiAgICB9XG5cbiAgICB0aGlzLmNyZWRpdHMgPSBNYXRoLm1pbigxNDAsIHRoaXMuY3JlZGl0cyArIDIwKTtcbiAgICB0aGlzLnNjcmVlbiA9ICdwbGF5aW5nJztcbiAgICB0aGlzLnNldEFsZXJ0KGBST1VORCAke3JvdW5kTnVtfSBcdTAwQjcgT0JTRVJWRSBQTEFTTUlEIFNXQVBTYCwgJ2luZm8nLCAzLjQpO1xuICAgIHRoaXMub25TdGF0ZUNoYW5nZWQ/LigpO1xuICB9XG5cbiAgcHJpdmF0ZSBzcGF3bkJhY3Rlcml1bShcbiAgICB4OiBudW1iZXIsXG4gICAgeTogbnVtYmVyLFxuICAgIGluaXRpYWxSZXM/OiBQYXJ0aWFsPFJlY29yZDxBbnRpYmlvdGljSWQsIGJvb2xlYW4+PlxuICApOiBCYWN0ZXJpdW0ge1xuICAgIGNvbnN0IHNoYXBlczogQmFjdGVyaXVtU2hhcGVbXSA9IFsnYmFjaWxsdXMnLCAnY29jY3VzJywgJ2RpcGxvY29jY3VzJ107XG4gICAgY29uc3Qgc2hhcGUgPSBzaGFwZXNbTWF0aC5mbG9vcihNYXRoLnJhbmRvbSgpICogc2hhcGVzLmxlbmd0aCldO1xuICAgIGNvbnN0IGFuZ2xlID0gTWF0aC5yYW5kb20oKSAqIE1hdGguUEkgKiAyO1xuICAgIGNvbnN0IHNwZWVkID0gMC4wNDUgKyBNYXRoLnJhbmRvbSgpICogMC4wNTU7XG4gICAgY29uc3QgcmVzOiBSZWNvcmQ8QW50aWJpb3RpY0lkLCBib29sZWFuPiA9IHtcbiAgICAgIGFtYmVyOiBCb29sZWFuKGluaXRpYWxSZXM/LmFtYmVyKSxcbiAgICAgIG1hZ2VudGE6IEJvb2xlYW4oaW5pdGlhbFJlcz8ubWFnZW50YSksXG4gICAgICB2aW9sZXQ6IEJvb2xlYW4oaW5pdGlhbFJlcz8udmlvbGV0KSxcbiAgICB9O1xuICAgIGNvbnN0IHJlc0NvdW50ID0gdGhpcy5jb3VudFJlc2lzdGFuY2VzKHJlcyk7XG4gICAgY29uc3QgbWF4SHAgPSAxMDAgKyByZXNDb3VudCAqIDI4O1xuICAgIGNvbnN0IGI6IEJhY3Rlcml1bSA9IHtcbiAgICAgIGlkOiB0aGlzLm5leHRFbnRpdHlJZCsrLFxuICAgICAgeCxcbiAgICAgIHksXG4gICAgICB2eDogTWF0aC5jb3MoYW5nbGUpICogc3BlZWQsXG4gICAgICB2eTogTWF0aC5zaW4oYW5nbGUpICogc3BlZWQsXG4gICAgICBhbmdsZSxcbiAgICAgIHNwaW46IChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDEuNCxcbiAgICAgIHJhZGl1czogc2hhcGUgPT09ICdiYWNpbGx1cycgPyAwLjAzMiA6IHNoYXBlID09PSAnZGlwbG9jb2NjdXMnID8gMC4wMyA6IDAuMDI2LFxuICAgICAgc2hhcGUsXG4gICAgICBocDogbWF4SHAsXG4gICAgICBtYXhIcCxcbiAgICAgIHJlc2lzdGFuY2VzOiByZXMsXG4gICAgICBkaXZpZGVUaW1lcjogNS41ICsgTWF0aC5yYW5kb20oKSAqIDUuMCxcbiAgICAgIHBsYXNtaWRDb29sZG93bjogMi4yICsgTWF0aC5yYW5kb20oKSAqIDMuMCxcbiAgICAgIGZsYXNoVGltZXI6IDAsXG4gICAgICBkYW1hZ2VGbGFzaDogMCxcbiAgICAgIGFnZTogMCxcbiAgICAgIHNlY3RvckluZGV4OiB0aGlzLnBvaW50VG9TZWN0b3IoeCwgeSksXG4gICAgICBzdHVuVGltZXI6IDAsXG4gICAgfTtcbiAgICB0aGlzLmJhY3RlcmlhLnB1c2goYik7XG4gICAgcmV0dXJuIGI7XG4gIH1cblxuICBwdWJsaWMgY291bnRSZXNpc3RhbmNlcyhyZXM6IFJlY29yZDxBbnRpYmlvdGljSWQsIGJvb2xlYW4+KTogbnVtYmVyIHtcbiAgICByZXR1cm4gKHJlcy5hbWJlciA/IDEgOiAwKSArIChyZXMubWFnZW50YSA/IDEgOiAwKSArIChyZXMudmlvbGV0ID8gMSA6IDApO1xuICB9XG5cbiAgcHVibGljIGdldFJlc2lzdGFuY2VQY3QoKTogbnVtYmVyIHtcbiAgICBpZiAodGhpcy5iYWN0ZXJpYS5sZW5ndGggPT09IDApIHJldHVybiAwO1xuICAgIGxldCByZXNpc3RhbnQgPSAwO1xuICAgIGZvciAoY29uc3QgYiBvZiB0aGlzLmJhY3RlcmlhKSB7XG4gICAgICBpZiAodGhpcy5jb3VudFJlc2lzdGFuY2VzKGIucmVzaXN0YW5jZXMpID4gMCkgcmVzaXN0YW50Kys7XG4gICAgfVxuICAgIHJldHVybiBNYXRoLnJvdW5kKChyZXNpc3RhbnQgLyB0aGlzLmJhY3RlcmlhLmxlbmd0aCkgKiAxMDApO1xuICB9XG5cbiAgcHVibGljIGdldFJlc2lzdGFudENvdW50KCk6IG51bWJlciB7XG4gICAgbGV0IHJlc2lzdGFudCA9IDA7XG4gICAgZm9yIChjb25zdCBiIG9mIHRoaXMuYmFjdGVyaWEpIHtcbiAgICAgIGlmICh0aGlzLmNvdW50UmVzaXN0YW5jZXMoYi5yZXNpc3RhbmNlcykgPiAwKSByZXNpc3RhbnQrKztcbiAgICB9XG4gICAgcmV0dXJuIHJlc2lzdGFudDtcbiAgfVxuXG4gIHB1YmxpYyBnZXRBY3RpdmVDb3Vyc2VzKCk6IEFudGliaW90aWNJZFtdIHtcbiAgICByZXR1cm4gQU5USUJJT1RJQ19JRFMuZmlsdGVyKChpZCkgPT4gdGhpcy5jb3Vyc2VzW2lkXS5hY3RpdmUpO1xuICB9XG5cbiAgcHVibGljIGdldEJ1ZmZlckNvc3QoKTogbnVtYmVyIHtcbiAgICByZXR1cm4gTWF0aC5tYXgoNywgTWF0aC5yb3VuZCgxMiAqIE1hdGgucG93KDAuNzUsIHRoaXMudXBncmFkZXMuc2hpZWxkZWRfYWdhcikpKTtcbiAgfVxuXG4gIHB1YmxpYyBwb2ludFRvU2VjdG9yKHg6IG51bWJlciwgeTogbnVtYmVyKTogbnVtYmVyIHtcbiAgICBsZXQgYW5nbGUgPSBNYXRoLmF0YW4yKHksIHgpICsgTWF0aC5QSSAvIDI7XG4gICAgaWYgKGFuZ2xlIDwgMCkgYW5nbGUgKz0gTWF0aC5QSSAqIDI7XG4gICAgY29uc3QgaWR4ID0gTWF0aC5mbG9vcigoYW5nbGUgLyAoTWF0aC5QSSAqIDIpKSAqIFNFQ1RPUl9DT1VOVCkgJSBTRUNUT1JfQ09VTlQ7XG4gICAgcmV0dXJuIGlkeDtcbiAgfVxuXG4gIHB1YmxpYyBzZXRBbGVydCh0ZXh0OiBzdHJpbmcsIHRvbmU6ICdkYW5nZXInIHwgJ3N5bmVyZ3knIHwgJ2luZm8nLCBkdXJhdGlvbiA9IDMuMik6IHZvaWQge1xuICAgIHRoaXMuYWxlcnQgPSB7IHRleHQsIHRvbmUsIHRpbWVyOiBkdXJhdGlvbiB9O1xuICB9XG5cbiAgcHVibGljIHRvZ2dsZUFudGliaW90aWMoaWQ6IEFudGliaW90aWNJZCk6IGJvb2xlYW4ge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm4gZmFsc2U7XG4gICAgY29uc3QgY291cnNlID0gdGhpcy5jb3Vyc2VzW2lkXTtcblxuICAgIGlmIChjb3Vyc2UuYWN0aXZlKSB7XG4gICAgICAvLyBTVE9QUElORyBBIENPVVJTRSBIQUxGV0FZIC0+IEVWT0xVVElPTiBUUkFQIVxuICAgICAgY29uc3Qgd2FzRWFybHkgPSBjb3Vyc2UucHJvZ3Jlc3MgPj0gMC4wOCAmJiBjb3Vyc2UucHJvZ3Jlc3MgPCAwLjk2O1xuICAgICAgY291cnNlLmFjdGl2ZSA9IGZhbHNlO1xuICAgICAgY291cnNlLnByb2dyZXNzID0gMDtcbiAgICAgIGNvdXJzZS5jb29sZG93biA9IDIuMDtcblxuICAgICAgaWYgKHdhc0Vhcmx5KSB7XG4gICAgICAgIHRoaXMudHJpZ2dlckV2b2x1dGlvblRyYXAoaWQpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy5zb3VuZC5wbGF5VWlDbGljaygpO1xuICAgICAgfVxuICAgICAgdGhpcy5vblN0YXRlQ2hhbmdlZD8uKCk7XG4gICAgICByZXR1cm4gdHJ1ZTtcbiAgICB9XG5cbiAgICBpZiAoY291cnNlLmNvb2xkb3duID4gMCkgcmV0dXJuIGZhbHNlO1xuICAgIGlmICh0aGlzLmNyZWRpdHMgPCBjb3Vyc2UuY29zdCkge1xuICAgICAgdGhpcy5zZXRBbGVydCgnSU5TVUZGSUNJRU5UIEJJTy1DUkVESVRTJywgJ2luZm8nLCAxLjgpO1xuICAgICAgcmV0dXJuIGZhbHNlO1xuICAgIH1cblxuICAgIHRoaXMuY3JlZGl0cyAtPSBjb3Vyc2UuY29zdDtcbiAgICBjb3Vyc2UuYWN0aXZlID0gdHJ1ZTtcbiAgICBjb3Vyc2UucHJvZ3Jlc3MgPSAwO1xuICAgIGNvbnN0IHNwZWVkQm9udXMgPSBNYXRoLnBvdygwLjgsIHRoaXMudXBncmFkZXMudGFyZ2V0ZWRfY2F0YWx5c3QpO1xuICAgIGNvdXJzZS5kdXJhdGlvbiA9IChpZCA9PT0gJ2FtYmVyJyA/IDcuNSA6IGlkID09PSAnbWFnZW50YScgPyA4LjAgOiA4LjUpICogc3BlZWRCb251cztcbiAgICB0aGlzLnNvdW5kLnBsYXlBbnRpYmlvdGljU3RhcnQoaWQpO1xuXG4gICAgY29uc3QgYWN0aXZlTm93ID0gdGhpcy5nZXRBY3RpdmVDb3Vyc2VzKCk7XG4gICAgaWYgKGFjdGl2ZU5vdy5sZW5ndGggPj0gMikge1xuICAgICAgdGhpcy5zZXRBbGVydChgQ09NQk8gVEhFUkFQWSBBQ1RJVkUgKCR7YWN0aXZlTm93Lmxlbmd0aH14IFNZTkVSR1kpIWAsICdzeW5lcmd5JywgMy40KTtcbiAgICAgIHRoaXMuYWRkRmxvYXRpbmdUZXh0KDAsIC0wLjE4LCAnQ09NQk8gU1lORVJHWSEnLCAnIzIyZTViOCcpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnNldEFsZXJ0KGAke0FOVElCSU9USUNfTkFNRVNbaWRdLnRvVXBwZXJDYXNlKCl9IENPVVJTRSBTVEFSVEVEIFx1MDBCNyBETyBOT1QgU1RPUCBFQVJMWWAsICdpbmZvJywgMi44KTtcbiAgICB9XG5cbiAgICB0aGlzLm9uU3RhdGVDaGFuZ2VkPy4oKTtcbiAgICByZXR1cm4gdHJ1ZTtcbiAgfVxuXG4gIHByaXZhdGUgdHJpZ2dlckV2b2x1dGlvblRyYXAoaWQ6IEFudGliaW90aWNJZCk6IHZvaWQge1xuICAgIHRoaXMuZXZvbHV0aW9uVHJhcFRpbWVyID0gNy41O1xuICAgIHRoaXMuc2hha2VUaW1lciA9IDAuNDU7XG4gICAgdGhpcy5zaGFrZUludGVuc2l0eSA9IDAuMDE4O1xuICAgIHRoaXMuc291bmQucGxheUV2b2x1dGlvblRyYXAoKTtcbiAgICB0aGlzLnNldEFsZXJ0KFxuICAgICAgYEVWT0xVVElPTiBUUkFQISAke0FOVElCSU9USUNfTkFNRVNbaWRdLnRvVXBwZXJDYXNlKCl9IEFCT1JURUQgXHUyMDE0IFJFU0lTVEFOVCBQTEFTTUlEIFNVUkdFIWAsXG4gICAgICAnZGFuZ2VyJyxcbiAgICAgIDQuNVxuICAgICk7XG5cbiAgICAvLyBNdXRhdGUgdXAgdG8gMyBzdXJ2aXZpbmcgYmFjdGVyaWEgdG8gZ2FpbiByZXNpc3RhbmNlIGFuZCBpbW1lZGlhdGVseSBzaGFyZSBwbGFzbWlkcyFcbiAgICBjb25zdCBjYW5kaWRhdGVzID0gdGhpcy5iYWN0ZXJpYS5maWx0ZXIoKGIpID0+ICFiLnJlc2lzdGFuY2VzW2lkXSk7XG4gICAgY29uc3QgbXV0YXRlQ291bnQgPSBNYXRoLm1pbigzLCBNYXRoLm1heCgxLCBNYXRoLmNlaWwoY2FuZGlkYXRlcy5sZW5ndGggKiAwLjE0KSkpO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgbXV0YXRlQ291bnQgJiYgY2FuZGlkYXRlcy5sZW5ndGggPiAwOyBpKyspIHtcbiAgICAgIGNvbnN0IGlkeCA9IE1hdGguZmxvb3IoTWF0aC5yYW5kb20oKSAqIGNhbmRpZGF0ZXMubGVuZ3RoKTtcbiAgICAgIGNvbnN0IGIgPSBjYW5kaWRhdGVzLnNwbGljZShpZHgsIDEpWzBdO1xuICAgICAgYi5yZXNpc3RhbmNlc1tpZF0gPSB0cnVlO1xuICAgICAgYi5tYXhIcCArPSAyODtcbiAgICAgIGIuaHAgPSBiLm1heEhwO1xuICAgICAgYi5mbGFzaFRpbWVyID0gMC45O1xuICAgICAgYi5wbGFzbWlkQ29vbGRvd24gPSAwLjI1O1xuICAgICAgdGhpcy5wbGFzbWlkUmluZ3MucHVzaCh7XG4gICAgICAgIHg6IGIueCxcbiAgICAgICAgeTogYi55LFxuICAgICAgICByYWRpdXM6IGIucmFkaXVzLFxuICAgICAgICBtYXhSYWRpdXM6IDAuMjgsXG4gICAgICAgIGFudGliaW90aWM6IGlkLFxuICAgICAgICBhbHBoYTogMSxcbiAgICAgIH0pO1xuICAgIH1cblxuICAgIHRoaXMuYWRkRmxvYXRpbmdUZXh0KDAsIDAsICdFVk9MVVRJT04gVFJBUCEnLCAnI2ZmNGQ2ZCcpO1xuICB9XG5cbiAgcHVibGljIGRlcGxveVBoYWdlcygpOiBib29sZWFuIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuIGZhbHNlO1xuICAgIGNvbnN0IGNvc3QgPSAyNDtcbiAgICBpZiAodGhpcy5waGFnZUNvb2xkb3duID4gMCB8fCB0aGlzLmNyZWRpdHMgPCBjb3N0KSByZXR1cm4gZmFsc2U7XG5cbiAgICB0aGlzLmNyZWRpdHMgLT0gY29zdDtcbiAgICB0aGlzLnBoYWdlQ29vbGRvd24gPSB0aGlzLnBoYWdlTWF4Q29vbGRvd247XG4gICAgY29uc3QgY291bnQgPSA2ICsgdGhpcy51cGdyYWRlcy5waGFnZV9jb2NrdGFpbCAqIDQ7XG4gICAgY29uc3QgbGlmZXNwYW4gPSA5LjAgKyB0aGlzLnVwZ3JhZGVzLnBoYWdlX2NvY2t0YWlsICogMi41O1xuXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBjb3VudDsgaSsrKSB7XG4gICAgICBjb25zdCBhbmdsZSA9IChpIC8gY291bnQpICogTWF0aC5QSSAqIDIgKyBNYXRoLnJhbmRvbSgpICogMC4zO1xuICAgICAgdGhpcy5waGFnZXMucHVzaCh7XG4gICAgICAgIGlkOiB0aGlzLm5leHRFbnRpdHlJZCsrLFxuICAgICAgICB4OiBNYXRoLmNvcyhhbmdsZSkgKiAwLjEyLFxuICAgICAgICB5OiBNYXRoLnNpbihhbmdsZSkgKiAwLjEyLFxuICAgICAgICB2eDogTWF0aC5jb3MoYW5nbGUpICogMC4yNixcbiAgICAgICAgdnk6IE1hdGguc2luKGFuZ2xlKSAqIDAuMjYsXG4gICAgICAgIGFuZ2xlLFxuICAgICAgICB0YXJnZXRJZDogbnVsbCxcbiAgICAgICAgbGlmZTogbGlmZXNwYW4sXG4gICAgICAgIG1heExpZmU6IGxpZmVzcGFuLFxuICAgICAgfSk7XG4gICAgfVxuXG4gICAgdGhpcy5zb3VuZC5wbGF5UGhhZ2VEZXBsb3koKTtcbiAgICB0aGlzLnNldEFsZXJ0KCdQSEFHRSBQQUlSSU5HIERFUExPWUVEIFx1MDBCNyBIVU5USU5HIFJFU0lTVEFOVCBTVFJBSU5TJywgJ3N5bmVyZ3knLCAyLjgpO1xuICAgIHRoaXMuYWRkRmxvYXRpbmdUZXh0KDAsIC0wLjA1LCBgKyR7Y291bnR9IFBIQUdFU2AsICcjMzhiZGY4Jyk7XG4gICAgdGhpcy5vblN0YXRlQ2hhbmdlZD8uKCk7XG4gICAgcmV0dXJuIHRydWU7XG4gIH1cblxuICBwdWJsaWMgZGVwbG95Rmx1c2goKTogYm9vbGVhbiB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybiBmYWxzZTtcbiAgICBjb25zdCBjb3N0ID0gMjg7XG4gICAgaWYgKHRoaXMuZmx1c2hDb29sZG93biA+IDAgfHwgdGhpcy5jcmVkaXRzIDwgY29zdCkgcmV0dXJuIGZhbHNlO1xuXG4gICAgdGhpcy5jcmVkaXRzIC09IGNvc3Q7XG4gICAgY29uc3QgY2RTY2FsZSA9IE1hdGgucG93KDAuNzUsIHRoaXMudXBncmFkZXMuZmx1c2hfbm96emxlKTtcbiAgICB0aGlzLmZsdXNoQ29vbGRvd24gPSB0aGlzLmZsdXNoTWF4Q29vbGRvd24gKiBjZFNjYWxlO1xuXG4gICAgdGhpcy5mbHVzaFdhdmVzLnB1c2goe1xuICAgICAgcmFkaXVzOiAwLjA0LFxuICAgICAgbWF4UmFkaXVzOiAxLjAsXG4gICAgICBsaWZlOiAwLjc1LFxuICAgICAgbWF4TGlmZTogMC43NSxcbiAgICB9KTtcblxuICAgIGNvbnN0IGNsZWFyUG93ZXIgPSAxLjAgKyB0aGlzLnVwZ3JhZGVzLmZsdXNoX25venpsZSAqIDAuMzU7XG4gICAgbGV0IGNsZWFyZWQgPSAwO1xuICAgIGNvbnN0IHN1cnZpdm9yczogQmFjdGVyaXVtW10gPSBbXTtcblxuICAgIGZvciAoY29uc3QgYiBvZiB0aGlzLmJhY3RlcmlhKSB7XG4gICAgICBjb25zdCByZXNDb3VudCA9IHRoaXMuY291bnRSZXNpc3RhbmNlcyhiLnJlc2lzdGFuY2VzKTtcbiAgICAgIC8vIFN1cmZhY2UgYmFjdGVyaWEgKHN1c2NlcHRpYmxlIG9yIHNpbmdsZS1yZXNpc3RhbnQpIGdldCBoZWF2aWx5IHdhc2hlZCBvdXQ7IHN1cGVyYnVncyB0YWtlIGhlYXZ5IGRhbWFnZVxuICAgICAgY29uc3QgZGFtYWdlID0gKHJlc0NvdW50ID09PSAwID8gMTI1IDogcmVzQ291bnQgPT09IDEgPyA4MiA6IDU1KSAqIGNsZWFyUG93ZXI7XG4gICAgICBiLmhwIC09IGRhbWFnZTtcbiAgICAgIGIuZGFtYWdlRmxhc2ggPSAwLjM1O1xuICAgICAgaWYgKGIuaHAgPD0gMCkge1xuICAgICAgICBjbGVhcmVkKys7XG4gICAgICAgIHRoaXMuc3Bhd25CdXJzdChiLngsIGIueSwgJyMzNGQzOTknLCA1KTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIC8vIFB1c2ggb3V0d2FyZCBzbGlnaHRseVxuICAgICAgICBjb25zdCBkaXN0ID0gTWF0aC5oeXBvdChiLngsIGIueSkgfHwgMC4wMTtcbiAgICAgICAgYi52eCArPSAoYi54IC8gZGlzdCkgKiAwLjE4O1xuICAgICAgICBiLnZ5ICs9IChiLnkgLyBkaXN0KSAqIDAuMTg7XG4gICAgICAgIHN1cnZpdm9ycy5wdXNoKGIpO1xuICAgICAgfVxuICAgIH1cblxuICAgIHRoaXMuYmFjdGVyaWEgPSBzdXJ2aXZvcnM7XG4gICAgdGhpcy5zY29yZSArPSBjbGVhcmVkICogMTU7XG4gICAgdGhpcy5zb3VuZC5wbGF5RW1lcmdlbmN5Rmx1c2goKTtcbiAgICB0aGlzLnNoYWtlVGltZXIgPSAwLjI1O1xuICAgIHRoaXMuc2hha2VJbnRlbnNpdHkgPSAwLjAxO1xuICAgIHRoaXMuc2V0QWxlcnQoYEVNRVJHRU5DWSBGTFVTSCBDTEVBUkVEICR7Y2xlYXJlZH0gU1VSRkFDRSBCQUNURVJJQWAsICdpbmZvJywgMi42KTtcbiAgICB0aGlzLmFkZEZsb2F0aW5nVGV4dCgwLCAwLjA4LCBgRkxVU0ggLSR7Y2xlYXJlZH1gLCAnIzM0ZDM5OScpO1xuICAgIHRoaXMub25TdGF0ZUNoYW5nZWQ/LigpO1xuICAgIHJldHVybiB0cnVlO1xuICB9XG5cbiAgcHVibGljIGJ1ZmZlclNlY3RvcihzZWN0b3JJbmRleDogbnVtYmVyKTogYm9vbGVhbiB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybiBmYWxzZTtcbiAgICBpZiAoc2VjdG9ySW5kZXggPCAwIHx8IHNlY3RvckluZGV4ID49IFNFQ1RPUl9DT1VOVCkgcmV0dXJuIGZhbHNlO1xuICAgIGNvbnN0IHNlY3RvciA9IHRoaXMuc2VjdG9yc1tzZWN0b3JJbmRleF07XG4gICAgY29uc3QgY29zdCA9IHRoaXMuZ2V0QnVmZmVyQ29zdCgpO1xuICAgIGlmICh0aGlzLmNyZWRpdHMgPCBjb3N0KSB7XG4gICAgICB0aGlzLnNldEFsZXJ0KCdMT1cgQklPLUNSRURJVFMgRk9SIEJVRkZFUicsICdpbmZvJywgMS42KTtcbiAgICAgIHJldHVybiBmYWxzZTtcbiAgICB9XG5cbiAgICB0aGlzLmNyZWRpdHMgLT0gY29zdDtcbiAgICBjb25zdCBkdXJhdGlvbiA9IDUuNSAqICgxICsgdGhpcy51cGdyYWRlcy5zaGllbGRlZF9hZ2FyICogMC41KTtcbiAgICBzZWN0b3IuYnVmZmVyVGltZXIgPSBkdXJhdGlvbjtcbiAgICBzZWN0b3IuYnVmZmVyTWF4ID0gZHVyYXRpb247XG4gICAgdGhpcy5zZWxlY3RlZFNlY3RvciA9IHNlY3RvckluZGV4O1xuXG4gICAgY29uc3QgbWlkID0gKHNlY3Rvci5zdGFydEFuZ2xlICsgc2VjdG9yLmVuZEFuZ2xlKSAvIDI7XG4gICAgdGhpcy5hZGRGbG9hdGluZ1RleHQoTWF0aC5jb3MobWlkKSAqIDAuNTgsIE1hdGguc2luKG1pZCkgKiAwLjU4LCBgUyR7c2VjdG9ySW5kZXggKyAxfSBCVUZGRVJFRGAsICcjMzRkMzk5Jyk7XG4gICAgdGhpcy5zb3VuZC5wbGF5QnVmZmVyQWN0aXZhdGUoKTtcbiAgICB0aGlzLm9uU3RhdGVDaGFuZ2VkPy4oKTtcbiAgICByZXR1cm4gdHJ1ZTtcbiAgfVxuXG4gIHB1YmxpYyB0cmlnZ2VyRmxhcmUoZm9yY2VkU2VjdG9yPzogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgYXZhaWxhYmxlID0gdGhpcy5zZWN0b3JzLmZpbHRlcigocykgPT4gIXMuZmxhcmVBY3RpdmUgJiYgcy5mbGFyZVRlbGVncmFwaCA8PSAwKTtcbiAgICBpZiAoYXZhaWxhYmxlLmxlbmd0aCA9PT0gMCkgcmV0dXJuO1xuXG4gICAgY29uc3QgY291bnQgPSB0aGlzLnJvdW5kID49IDMgJiYgYXZhaWxhYmxlLmxlbmd0aCA+PSAyICYmIGZvcmNlZFNlY3RvciA9PT0gdW5kZWZpbmVkID8gMiA6IDE7XG4gICAgY29uc3QgY2hvc2VuOiBTZWN0b3JbXSA9IFtdO1xuXG4gICAgaWYgKGZvcmNlZFNlY3RvciAhPT0gdW5kZWZpbmVkICYmIGZvcmNlZFNlY3RvciA+PSAwICYmIGZvcmNlZFNlY3RvciA8IFNFQ1RPUl9DT1VOVCkge1xuICAgICAgY2hvc2VuLnB1c2godGhpcy5zZWN0b3JzW2ZvcmNlZFNlY3Rvcl0pO1xuICAgIH0gZWxzZSB7XG4gICAgICBmb3IgKGxldCBpID0gMDsgaSA8IGNvdW50OyBpKyspIHtcbiAgICAgICAgY29uc3QgaWR4ID0gTWF0aC5mbG9vcihNYXRoLnJhbmRvbSgpICogYXZhaWxhYmxlLmxlbmd0aCk7XG4gICAgICAgIGNob3Nlbi5wdXNoKGF2YWlsYWJsZS5zcGxpY2UoaWR4LCAxKVswXSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgY29uc3QgdGVsZWdyYXBoRHVyYXRpb24gPSAzLjIgKyB0aGlzLnVwZ3JhZGVzLmRlZXBfc2NhbiAqIDEuODtcbiAgICBjb25zdCBsYWJlbHM6IHN0cmluZ1tdID0gW107XG4gICAgZm9yIChjb25zdCBzIG9mIGNob3Nlbikge1xuICAgICAgcy5mbGFyZVRlbGVncmFwaCA9IHRlbGVncmFwaER1cmF0aW9uO1xuICAgICAgcy5mbGFyZVRlbGVncmFwaE1heCA9IHRlbGVncmFwaER1cmF0aW9uO1xuICAgICAgcy5mbGFyZUFjdGl2ZSA9IGZhbHNlO1xuICAgICAgcy5mbGFyZVByb2dyZXNzID0gMDtcbiAgICAgIHMuZmxhcmVCbG9ja2VkID0gZmFsc2U7XG4gICAgICBsYWJlbHMucHVzaChgUyR7cy5pbmRleCArIDF9YCk7XG4gICAgfVxuXG4gICAgdGhpcy5zb3VuZC5wbGF5RmxhcmVBbGVydCgpO1xuICAgIHRoaXMuc2V0QWxlcnQoYElNTVVORSBGTEFSRSBJTkNPTUlORzogJHtsYWJlbHMuam9pbignICYgJyl9IFx1MDBCNyBDTElDSyBUTyBCVUZGRVIhYCwgJ2RhbmdlcicsIDMuNik7XG4gIH1cblxuICBwdWJsaWMgY2hvb3NlVXBncmFkZShpZDogVXBncmFkZUlkKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAndXBncmFkZScpIHJldHVybjtcbiAgICB0aGlzLnVwZ3JhZGVzW2lkXSA9ICh0aGlzLnVwZ3JhZGVzW2lkXSB8fCAwKSArIDE7XG5cbiAgICBpZiAoaWQgPT09ICdiaW9fc3RhYmlsaXplcicpIHtcbiAgICAgIHRoaXMuaGVhbHRoID0gTWF0aC5taW4oMTAwLCB0aGlzLmhlYWx0aCArIDI0KTtcbiAgICB9XG5cbiAgICB0aGlzLnNvdW5kLnBsYXlVaUNsaWNrKCk7XG4gICAgdGhpcy5zdGFydFJvdW5kKHRoaXMucm91bmQgKyAxKTtcbiAgfVxuXG4gIHByaXZhdGUgb3BlblVwZ3JhZGVTaG9wKGVyYWRpY2F0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLnNjcmVlbiA9ICd1cGdyYWRlJztcbiAgICB0aGlzLmJlc3RSb3VuZCA9IE1hdGgubWF4KHRoaXMuYmVzdFJvdW5kLCB0aGlzLnJvdW5kICsgMSk7XG4gICAgaWYgKGVyYWRpY2F0ZWQpIHtcbiAgICAgIHRoaXMuc2NvcmUgKz0gNDAwICsgdGhpcy5yb3VuZCAqIDEwMDtcbiAgICAgIHRoaXMuY3JlZGl0cyArPSAyNTtcbiAgICAgIHRoaXMuaGVhbHRoID0gTWF0aC5taW4oMTAwLCB0aGlzLmhlYWx0aCArIDEyKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5zY29yZSArPSAyMDAgKyB0aGlzLnJvdW5kICogNjA7XG4gICAgICB0aGlzLmhlYWx0aCA9IE1hdGgubWluKDEwMCwgdGhpcy5oZWFsdGggKyA4KTtcbiAgICB9XG5cbiAgICB0aGlzLmhpZ2hTY29yZSA9IE1hdGgubWF4KHRoaXMuaGlnaFNjb3JlLCBNYXRoLnJvdW5kKHRoaXMuc2NvcmUpKTtcblxuICAgIC8vIFBpY2sgMyBkaXN0aW5jdCB1cGdyYWRlcywgcHJpb3JpdGl6aW5nIHNpZ25hdHVyZSB1cGdyYWRlcyBmaXJzdCBvbiBSb3VuZCAxXG4gICAgaWYgKHRoaXMucm91bmQgPT09IDEpIHtcbiAgICAgIHRoaXMub2ZmZXJlZFVwZ3JhZGVzID0gVVBHUkFERV9DQVRBTE9HLnNsaWNlKDAsIDMpO1xuICAgIH0gZWxzZSB7XG4gICAgICBjb25zdCBwb29sID0gWy4uLlVQR1JBREVfQ0FUQUxPR107XG4gICAgICB0aGlzLm9mZmVyZWRVcGdyYWRlcyA9IFtdO1xuICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCAzICYmIHBvb2wubGVuZ3RoID4gMDsgaSsrKSB7XG4gICAgICAgIGNvbnN0IGlkeCA9IE1hdGguZmxvb3IoTWF0aC5yYW5kb20oKSAqIHBvb2wubGVuZ3RoKTtcbiAgICAgICAgdGhpcy5vZmZlcmVkVXBncmFkZXMucHVzaChwb29sLnNwbGljZShpZHgsIDEpWzBdKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICB0aGlzLnNvdW5kLnBsYXlSb3VuZENsZWFyKCk7XG4gICAgdGhpcy5vblNhdmVNaWxlc3RvbmU/LigpO1xuICAgIHRoaXMub25TdGF0ZUNoYW5nZWQ/LigpO1xuICB9XG5cbiAgcHVibGljIHN0ZXAoZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IHNhZmVEdCA9IE1hdGgubWluKGR0LCAwLjA1KTtcbiAgICB0aGlzLnRpbWUgKz0gc2FmZUR0O1xuXG4gICAgaWYgKHRoaXMuc2hha2VUaW1lciA+IDApIHtcbiAgICAgIHRoaXMuc2hha2VUaW1lciA9IE1hdGgubWF4KDAsIHRoaXMuc2hha2VUaW1lciAtIHNhZmVEdCk7XG4gICAgfVxuXG4gICAgaWYgKHRoaXMuYWxlcnQudGltZXIgPiAwKSB7XG4gICAgICB0aGlzLmFsZXJ0LnRpbWVyID0gTWF0aC5tYXgoMCwgdGhpcy5hbGVydC50aW1lciAtIHNhZmVEdCk7XG4gICAgfVxuXG4gICAgLy8gSG92ZXIgc21vb3RoaW5nIGZvciBzZWN0b3JzXG4gICAgZm9yIChjb25zdCBzIG9mIHRoaXMuc2VjdG9ycykge1xuICAgICAgY29uc3QgdGFyZ2V0ID0gcy5pbmRleCA9PT0gdGhpcy5ob3ZlcmVkU2VjdG9yID8gMSA6IDA7XG4gICAgICBzLmhvdmVyQW1vdW50ICs9ICh0YXJnZXQgLSBzLmhvdmVyQW1vdW50KSAqIE1hdGgubWluKDEsIHNhZmVEdCAqIDEyKTtcbiAgICB9XG5cbiAgICBpZiAodGhpcy5zY3JlZW4gPT09ICd0aXRsZScpIHtcbiAgICAgIHRoaXMuc3RlcEFtYmllbnQoc2FmZUR0KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJykge1xuICAgICAgdGhpcy5zdGVwVmlzdWFsRWZmZWN0cyhzYWZlRHQpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIC8vIFBhc3NpdmUgQmlvLUNyZWRpdHMgcmVnZW5lcmF0aW9uXG4gICAgdGhpcy5jcmVkaXRzID0gTWF0aC5taW4oMTYwLCB0aGlzLmNyZWRpdHMgKyBzYWZlRHQgKiA1LjIpO1xuXG4gICAgLy8gQ29vbGRvd25zXG4gICAgaWYgKHRoaXMucGhhZ2VDb29sZG93biA+IDApIHRoaXMucGhhZ2VDb29sZG93biA9IE1hdGgubWF4KDAsIHRoaXMucGhhZ2VDb29sZG93biAtIHNhZmVEdCk7XG4gICAgaWYgKHRoaXMuZmx1c2hDb29sZG93biA+IDApIHRoaXMuZmx1c2hDb29sZG93biA9IE1hdGgubWF4KDAsIHRoaXMuZmx1c2hDb29sZG93biAtIHNhZmVEdCk7XG4gICAgaWYgKHRoaXMuZXZvbHV0aW9uVHJhcFRpbWVyID4gMCkgdGhpcy5ldm9sdXRpb25UcmFwVGltZXIgPSBNYXRoLm1heCgwLCB0aGlzLmV2b2x1dGlvblRyYXBUaW1lciAtIHNhZmVEdCk7XG5cbiAgICAvLyBFbnZpcm9ubWVudGFsIHNoaWZ0c1xuICAgIHRoaXMuc3RlcEVudmlyb25tZW50KHNhZmVEdCk7XG5cbiAgICAvLyBBbnRpYmlvdGljIGNvdXJzZXNcbiAgICB0aGlzLnN0ZXBDb3Vyc2VzKHNhZmVEdCk7XG5cbiAgICAvLyBJbW11bmUgZmxhcmVzICYgYnVmZmVyc1xuICAgIHRoaXMuc3RlcFNlY3RvcnNBbmRGbGFyZXMoc2FmZUR0KTtcblxuICAgIC8vIEJhY3RlcmlhIG1vdmVtZW50LCBkaXZpc2lvbiwgYW50aWJpb3RpYyBkYW1hZ2UsIGhvcml6b250YWwgcGxhc21pZCB0cmFuc2ZlclxuICAgIHRoaXMuc3RlcEJhY3RlcmlhKHNhZmVEdCk7XG5cbiAgICAvLyBQaGFnZXMgaHVudGluZyByZXNpc3RhbnQgc3RyYWluc1xuICAgIHRoaXMuc3RlcFBoYWdlcyhzYWZlRHQpO1xuXG4gICAgLy8gVmlzdWFsIGVmZmVjdHNcbiAgICB0aGlzLnN0ZXBWaXN1YWxFZmZlY3RzKHNhZmVEdCk7XG5cbiAgICAvLyBQYXRpZW50IGhlYWx0aCBkeW5hbWljc1xuICAgIHRoaXMuc3RlcFBhdGllbnRIZWFsdGgoc2FmZUR0KTtcblxuICAgIC8vIFJvdW5kIHRpbWVyICYgY29tcGxldGlvbiBjaGVja1xuICAgIHRoaXMucm91bmRUaW1lciAtPSBzYWZlRHQ7XG4gICAgY29uc3QgcmVzaXN0UGN0ID0gdGhpcy5nZXRSZXNpc3RhbmNlUGN0KCk7XG4gICAgaWYgKHJlc2lzdFBjdCA+IHRoaXMucGVha1Jlc2lzdGFuY2VQY3QpIHRoaXMucGVha1Jlc2lzdGFuY2VQY3QgPSByZXNpc3RQY3Q7XG5cbiAgICBpZiAodGhpcy5oZWFsdGggPD0gMCkge1xuICAgICAgdGhpcy5oZWFsdGggPSAwO1xuICAgICAgdGhpcy5zY3JlZW4gPSAnZ2FtZW92ZXInO1xuICAgICAgdGhpcy5oaWdoU2NvcmUgPSBNYXRoLm1heCh0aGlzLmhpZ2hTY29yZSwgTWF0aC5yb3VuZCh0aGlzLnNjb3JlKSk7XG4gICAgICB0aGlzLnNvdW5kLnBsYXlHYW1lT3ZlcigpO1xuICAgICAgdGhpcy5vblNhdmVNaWxlc3RvbmU/LigpO1xuICAgICAgdGhpcy5vblN0YXRlQ2hhbmdlZD8uKCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgaWYgKHRoaXMuYmFjdGVyaWEubGVuZ3RoID09PSAwKSB7XG4gICAgICB0aGlzLm9wZW5VcGdyYWRlU2hvcCh0cnVlKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBpZiAodGhpcy5yb3VuZFRpbWVyIDw9IDApIHtcbiAgICAgIHRoaXMub3BlblVwZ3JhZGVTaG9wKGZhbHNlKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHN0ZXBBbWJpZW50KGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBmb3IgKGNvbnN0IGIgb2YgdGhpcy5iYWN0ZXJpYSkge1xuICAgICAgYi5hZ2UgKz0gZHQ7XG4gICAgICBiLmFuZ2xlICs9IGIuc3BpbiAqIGR0ICogMC41O1xuICAgICAgYi54ICs9IGIudnggKiBkdCAqIDAuNjU7XG4gICAgICBiLnkgKz0gYi52eSAqIGR0ICogMC42NTtcbiAgICAgIGNvbnN0IGRpc3QgPSBNYXRoLmh5cG90KGIueCwgYi55KTtcbiAgICAgIGlmIChkaXN0ID4gRElTSF9QTEFZX1JBRElVUykge1xuICAgICAgICBjb25zdCBueCA9IGIueCAvIGRpc3Q7XG4gICAgICAgIGNvbnN0IG55ID0gYi55IC8gZGlzdDtcbiAgICAgICAgYi54ID0gbnggKiBESVNIX1BMQVlfUkFESVVTO1xuICAgICAgICBiLnkgPSBueSAqIERJU0hfUExBWV9SQURJVVM7XG4gICAgICAgIGNvbnN0IGRvdCA9IGIudnggKiBueCArIGIudnkgKiBueTtcbiAgICAgICAgYi52eCAtPSAyICogZG90ICogbng7XG4gICAgICAgIGIudnkgLT0gMiAqIGRvdCAqIG55O1xuICAgICAgfVxuICAgICAgYi5wbGFzbWlkQ29vbGRvd24gLT0gZHQ7XG4gICAgICBpZiAoYi5wbGFzbWlkQ29vbGRvd24gPD0gMCAmJiB0aGlzLmNvdW50UmVzaXN0YW5jZXMoYi5yZXNpc3RhbmNlcykgPiAwKSB7XG4gICAgICAgIGIucGxhc21pZENvb2xkb3duID0gNC41ICsgTWF0aC5yYW5kb20oKSAqIDMuNTtcbiAgICAgICAgY29uc3QgYWIgPSBBTlRJQklPVElDX0lEUy5maW5kKChpZCkgPT4gYi5yZXNpc3RhbmNlc1tpZF0pIHx8ICdhbWJlcic7XG4gICAgICAgIHRoaXMucGxhc21pZFJpbmdzLnB1c2goe1xuICAgICAgICAgIHg6IGIueCxcbiAgICAgICAgICB5OiBiLnksXG4gICAgICAgICAgcmFkaXVzOiBiLnJhZGl1cyxcbiAgICAgICAgICBtYXhSYWRpdXM6IDAuMjIsXG4gICAgICAgICAgYW50aWJpb3RpYzogYWIsXG4gICAgICAgICAgYWxwaGE6IDAuODUsXG4gICAgICAgIH0pO1xuICAgICAgfVxuICAgIH1cbiAgICB0aGlzLnN0ZXBWaXN1YWxFZmZlY3RzKGR0KTtcbiAgfVxuXG4gIHByaXZhdGUgc3RlcEVudmlyb25tZW50KGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLmVudlRpbWVyIC09IGR0O1xuICAgIGlmICh0aGlzLmVudlRpbWVyIDw9IDApIHtcbiAgICAgIGlmICh0aGlzLmVudlN0YXRlID09PSAnbm9ybWFsJykge1xuICAgICAgICB0aGlzLmVudlN0YXRlID0gTWF0aC5yYW5kb20oKSA8IDAuNTIgPyAnbnV0cmllbnRfc3VyZ2UnIDogJ3RlbXBfZHJvcCc7XG4gICAgICAgIHRoaXMuZW52VGltZXIgPSA5LjU7XG4gICAgICAgIHRoaXMuc291bmQucGxheUVudlNoaWZ0KHRoaXMuZW52U3RhdGUpO1xuICAgICAgICBpZiAodGhpcy5lbnZTdGF0ZSA9PT0gJ251dHJpZW50X3N1cmdlJykge1xuICAgICAgICAgIHRoaXMuc2V0QWxlcnQoJ05VVFJJRU5UIFNVUkdFISBCQUNURVJJQUwgR1JPV1RIIEFDQ0VMRVJBVEVEJywgJ2luZm8nLCAzLjIpO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIHRoaXMuc2V0QWxlcnQoJ1RFTVBFUkFUVVJFIERST1AgKDI4XHUwMEIwQykgXHUwMEI3IE1FVEFCT0xJU00gJiBNVVRBVElPTiBTTE9XRUQnLCAnaW5mbycsIDMuMik7XG4gICAgICAgIH1cbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMuZW52U3RhdGUgPSAnbm9ybWFsJztcbiAgICAgICAgdGhpcy5lbnZUaW1lciA9IDExICsgTWF0aC5yYW5kb20oKSAqIDQ7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBzdGVwQ291cnNlcyhkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgZm9yIChjb25zdCBpZCBvZiBBTlRJQklPVElDX0lEUykge1xuICAgICAgY29uc3QgYyA9IHRoaXMuY291cnNlc1tpZF07XG4gICAgICBpZiAoYy5jb29sZG93biA+IDApIGMuY29vbGRvd24gPSBNYXRoLm1heCgwLCBjLmNvb2xkb3duIC0gZHQpO1xuICAgICAgaWYgKGMuc3VwcHJlc3Npb25UaW1lciA+IDApIGMuc3VwcHJlc3Npb25UaW1lciA9IE1hdGgubWF4KDAsIGMuc3VwcHJlc3Npb25UaW1lciAtIGR0KTtcblxuICAgICAgaWYgKGMuYWN0aXZlKSB7XG4gICAgICAgIGMucHJvZ3Jlc3MgKz0gZHQgLyBjLmR1cmF0aW9uO1xuICAgICAgICBpZiAoYy5wcm9ncmVzcyA+PSAxKSB7XG4gICAgICAgICAgYy5hY3RpdmUgPSBmYWxzZTtcbiAgICAgICAgICBjLnByb2dyZXNzID0gMDtcbiAgICAgICAgICBjLmNvb2xkb3duID0gYy5tYXhDb29sZG93bjtcbiAgICAgICAgICBjLnN1cHByZXNzaW9uVGltZXIgPSA0LjU7XG4gICAgICAgICAgdGhpcy5vbkNvdXJzZUNvbXBsZXRlZChpZCk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIG9uQ291cnNlQ29tcGxldGVkKGlkOiBBbnRpYmlvdGljSWQpOiB2b2lkIHtcbiAgICB0aGlzLmNyZWRpdHMgPSBNYXRoLm1pbigxNjAsIHRoaXMuY3JlZGl0cyArIDE2KTtcbiAgICB0aGlzLnNjb3JlICs9IDE0MDtcbiAgICB0aGlzLnNvdW5kLnBsYXlBbnRpYmlvdGljQ29tcGxldGUoKTtcbiAgICB0aGlzLnNldEFsZXJ0KGAke0FOVElCSU9USUNfTkFNRVNbaWRdLnRvVXBwZXJDYXNlKCl9IEZVTEwgQ09VUlNFIENPTVBMRVRFISArMTYgQklPLUNSYCwgJ3N5bmVyZ3knLCAzLjIpO1xuICAgIHRoaXMuYWRkRmxvYXRpbmdUZXh0KDAsIC0wLjE0LCAnRlVMTCBDT1VSU0UgKzE2IENSJywgQU5USUJJT1RJQ19DT0xPUlNbaWRdKTtcblxuICAgIC8vIFN0ZXJpbGl6YXRpb24gc3VyZ2UgZGFtYWdlcyB3ZWFrZW5lZCBiYWN0ZXJpYVxuICAgIGZvciAoY29uc3QgYiBvZiB0aGlzLmJhY3RlcmlhKSB7XG4gICAgICBpZiAoIWIucmVzaXN0YW5jZXNbaWRdKSB7XG4gICAgICAgIGIuaHAgLT0gNTU7XG4gICAgICAgIGIuZGFtYWdlRmxhc2ggPSAwLjQ7XG4gICAgICB9IGVsc2UgaWYgKHRoaXMuY291bnRSZXNpc3RhbmNlcyhiLnJlc2lzdGFuY2VzKSA9PT0gMSkge1xuICAgICAgICBiLmhwIC09IDIwO1xuICAgICAgICBiLnN0dW5UaW1lciA9IDEuNDtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHN0ZXBTZWN0b3JzQW5kRmxhcmVzKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLmZsYXJlU3Bhd25UaW1lciAtPSBkdDtcbiAgICBpZiAodGhpcy5mbGFyZVNwYXduVGltZXIgPD0gMCkge1xuICAgICAgdGhpcy50cmlnZ2VyRmxhcmUoKTtcbiAgICAgIHRoaXMuZmxhcmVTcGF3blRpbWVyID0gTWF0aC5tYXgoNy4wLCAxMi41IC0gdGhpcy5yb3VuZCAqIDAuNyk7XG4gICAgfVxuXG4gICAgZm9yIChjb25zdCBzIG9mIHRoaXMuc2VjdG9ycykge1xuICAgICAgaWYgKHMuYnVmZmVyVGltZXIgPiAwKSB7XG4gICAgICAgIHMuYnVmZmVyVGltZXIgPSBNYXRoLm1heCgwLCBzLmJ1ZmZlclRpbWVyIC0gZHQpO1xuICAgICAgfVxuXG4gICAgICBpZiAocy5mbGFyZVRlbGVncmFwaCA+IDApIHtcbiAgICAgICAgcy5mbGFyZVRlbGVncmFwaCAtPSBkdDtcbiAgICAgICAgaWYgKHMuZmxhcmVUZWxlZ3JhcGggPD0gMCkge1xuICAgICAgICAgIHMuZmxhcmVUZWxlZ3JhcGggPSAwO1xuICAgICAgICAgIHMuZmxhcmVBY3RpdmUgPSB0cnVlO1xuICAgICAgICAgIHMuZmxhcmVQcm9ncmVzcyA9IDA7XG4gICAgICAgICAgcy5mbGFyZUJsb2NrZWQgPSBmYWxzZTtcbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICBpZiAocy5mbGFyZUFjdGl2ZSkge1xuICAgICAgICBzLmZsYXJlUHJvZ3Jlc3MgKz0gZHQgKiAwLjYyO1xuXG4gICAgICAgIC8vIENoZWNrIGNvbGxpc2lvbiB3aXRoIGFjdGl2ZSBzZWN0b3IgYnVmZmVyIVxuICAgICAgICBpZiAoIXMuZmxhcmVCbG9ja2VkICYmIHMuYnVmZmVyVGltZXIgPiAwICYmIHMuZmxhcmVQcm9ncmVzcyA+PSAwLjIyKSB7XG4gICAgICAgICAgcy5mbGFyZUJsb2NrZWQgPSB0cnVlO1xuICAgICAgICAgIHMuZmxhcmVBY3RpdmUgPSBmYWxzZTtcbiAgICAgICAgICBzLmZsYXJlUHJvZ3Jlc3MgPSAwO1xuICAgICAgICAgIHRoaXMub25GbGFyZUJsb2NrZWQocyk7XG4gICAgICAgICAgY29udGludWU7XG4gICAgICAgIH1cblxuICAgICAgICAvLyBVbmJ1ZmZlcmVkIHdhdmUgc3dlZXBzIHRocm91Z2ggYW5kIGRhbWFnZXMgcGF0aWVudCB0aXNzdWUgKyBjaHVybnMgYmFjdGVyaWFcbiAgICAgICAgaWYgKHMuZmxhcmVQcm9ncmVzcyA+PSAxLjApIHtcbiAgICAgICAgICBzLmZsYXJlQWN0aXZlID0gZmFsc2U7XG4gICAgICAgICAgcy5mbGFyZVByb2dyZXNzID0gMDtcbiAgICAgICAgICBpZiAoIXMuZmxhcmVCbG9ja2VkKSB7XG4gICAgICAgICAgICBjb25zdCB0aXNzdWVEYW1hZ2UgPSBNYXRoLm1heCg0LCA5LjUgKiBNYXRoLnBvdygwLjgyLCB0aGlzLnVwZ3JhZGVzLmJpb19zdGFiaWxpemVyKSk7XG4gICAgICAgICAgICB0aGlzLmhlYWx0aCA9IE1hdGgubWF4KDAsIHRoaXMuaGVhbHRoIC0gdGlzc3VlRGFtYWdlKTtcbiAgICAgICAgICAgIHRoaXMuc2hha2VUaW1lciA9IDAuMzU7XG4gICAgICAgICAgICB0aGlzLnNoYWtlSW50ZW5zaXR5ID0gMC4wMTU7XG4gICAgICAgICAgICBjb25zdCBtaWQgPSAocy5zdGFydEFuZ2xlICsgcy5lbmRBbmdsZSkgLyAyO1xuICAgICAgICAgICAgdGhpcy5hZGRGbG9hdGluZ1RleHQoXG4gICAgICAgICAgICAgIE1hdGguY29zKG1pZCkgKiAwLjU1LFxuICAgICAgICAgICAgICBNYXRoLnNpbihtaWQpICogMC41NSxcbiAgICAgICAgICAgICAgYElORkxBTU1BVElPTiAtJHtNYXRoLnJvdW5kKHRpc3N1ZURhbWFnZSl9JWAsXG4gICAgICAgICAgICAgICcjZmY0ZDZkJ1xuICAgICAgICAgICAgKTtcbiAgICAgICAgICAgIHRoaXMuc2V0QWxlcnQoYFNFQ1RPUiBTJHtzLmluZGV4ICsgMX0gVU5CVUZGRVJFRCEgSU1NVU5FIEZMQVJFIERBTUFHRUQgUEFUSUVOVGAsICdkYW5nZXInLCAyLjgpO1xuICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgb25GbGFyZUJsb2NrZWQoczogU2VjdG9yKTogdm9pZCB7XG4gICAgdGhpcy5jcmVkaXRzID0gTWF0aC5taW4oMTYwLCB0aGlzLmNyZWRpdHMgKyAxNSk7XG4gICAgdGhpcy5zY29yZSArPSAxNjA7XG4gICAgdGhpcy5zaGFrZVRpbWVyID0gMC4yODtcbiAgICB0aGlzLnNoYWtlSW50ZW5zaXR5ID0gMC4wMTI7XG4gICAgdGhpcy5zb3VuZC5wbGF5QnVmZmVyU2hvY2t3YXZlKCk7XG5cbiAgICAvLyBHbG93aW5nIHNob2Nrd2F2ZSBhcmNzIVxuICAgIHRoaXMuc2hvY2t3YXZlcy5wdXNoKHtcbiAgICAgIHNlY3RvckluZGV4OiBzLmluZGV4LFxuICAgICAgcmFkaXVzOiAwLjc4LFxuICAgICAgbWF4UmFkaXVzOiAxLjA4LFxuICAgICAgY29sb3I6ICcjMzRkMzk5JyxcbiAgICAgIGxpZmU6IDAuNjUsXG4gICAgICBtYXhMaWZlOiAwLjY1LFxuICAgICAgd2lkdGg6IDksXG4gICAgfSk7XG4gICAgdGhpcy5zaG9ja3dhdmVzLnB1c2goe1xuICAgICAgc2VjdG9ySW5kZXg6IHMuaW5kZXgsXG4gICAgICByYWRpdXM6IDAuNzIsXG4gICAgICBtYXhSYWRpdXM6IDAuMTQsXG4gICAgICBjb2xvcjogJyM2ZWU3YjcnLFxuICAgICAgbGlmZTogMC41NSxcbiAgICAgIG1heExpZmU6IDAuNTUsXG4gICAgICB3aWR0aDogNixcbiAgICB9KTtcblxuICAgIC8vIFNwYXJrIHBhcnRpY2xlcyBhbG9uZyB0aGUgc2VjdG9yIHJpbVxuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgMTY7IGkrKykge1xuICAgICAgY29uc3QgdCA9IGkgLyAxNTtcbiAgICAgIGNvbnN0IGFuZyA9IHMuc3RhcnRBbmdsZSArIChzLmVuZEFuZ2xlIC0gcy5zdGFydEFuZ2xlKSAqIHQ7XG4gICAgICBjb25zdCBweCA9IE1hdGguY29zKGFuZykgKiAwLjgyO1xuICAgICAgY29uc3QgcHkgPSBNYXRoLnNpbihhbmcpICogMC44MjtcbiAgICAgIHRoaXMucGFydGljbGVzLnB1c2goe1xuICAgICAgICB4OiBweCxcbiAgICAgICAgeTogcHksXG4gICAgICAgIHZ4OiBNYXRoLmNvcyhhbmcpICogKDAuMTUgKyBNYXRoLnJhbmRvbSgpICogMC4yNSksXG4gICAgICAgIHZ5OiBNYXRoLnNpbihhbmcpICogKDAuMTUgKyBNYXRoLnJhbmRvbSgpICogMC4yNSksXG4gICAgICAgIHJhZGl1czogMC4wMTIgKyBNYXRoLnJhbmRvbSgpICogMC4wMSxcbiAgICAgICAgY29sb3I6IGkgJSAyID09PSAwID8gJyMzNGQzOTknIDogJyNlMGYyZmUnLFxuICAgICAgICBsaWZlOiAwLjU1LFxuICAgICAgICBtYXhMaWZlOiAwLjU1LFxuICAgICAgfSk7XG4gICAgfVxuXG4gICAgLy8gU2hpZWxkZWQgQWdhciBzaG9ja3dhdmUgc3R1bnMgJiBkYW1hZ2VzIGJhY3RlcmlhIGluIHRoYXQgc2VjdG9yXG4gICAgY29uc3Qgc3R1bkR1ciA9IDEuNiArIHRoaXMudXBncmFkZXMuc2hpZWxkZWRfYWdhciAqIDEuNDtcbiAgICBmb3IgKGNvbnN0IGIgb2YgdGhpcy5iYWN0ZXJpYSkge1xuICAgICAgaWYgKGIuc2VjdG9ySW5kZXggPT09IHMuaW5kZXgpIHtcbiAgICAgICAgYi5zdHVuVGltZXIgPSBNYXRoLm1heChiLnN0dW5UaW1lciwgc3R1bkR1cik7XG4gICAgICAgIGlmICh0aGlzLnVwZ3JhZGVzLnNoaWVsZGVkX2FnYXIgPiAwKSB7XG4gICAgICAgICAgYi5ocCAtPSAzNSAqIHRoaXMudXBncmFkZXMuc2hpZWxkZWRfYWdhcjtcbiAgICAgICAgICBiLmRhbWFnZUZsYXNoID0gMC4zNTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cblxuICAgIGNvbnN0IG1pZCA9IChzLnN0YXJ0QW5nbGUgKyBzLmVuZEFuZ2xlKSAvIDI7XG4gICAgdGhpcy5hZGRGbG9hdGluZ1RleHQoTWF0aC5jb3MobWlkKSAqIDAuNTIsIE1hdGguc2luKG1pZCkgKiAwLjUyLCAnV0FWRSBCTE9DS0VEISArMTUgQ1InLCAnIzM0ZDM5OScpO1xuICAgIHRoaXMuc2V0QWxlcnQoYFNFQ1RPUiBTJHtzLmluZGV4ICsgMX0gQlVGRkVSIEJMT0NLRUQgSU1NVU5FIFdBVkUhYCwgJ3N5bmVyZ3knLCAyLjQpO1xuICB9XG5cbiAgcHJpdmF0ZSBzdGVwQmFjdGVyaWEoZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGFjdGl2ZUNvdXJzZXMgPSB0aGlzLmdldEFjdGl2ZUNvdXJzZXMoKTtcbiAgICBjb25zdCBpc0NvbWJvID0gYWN0aXZlQ291cnNlcy5sZW5ndGggPj0gMjtcbiAgICBjb25zdCBjYXRhbHlzdEJvbnVzID0gMSArIHRoaXMudXBncmFkZXMudGFyZ2V0ZWRfY2F0YWx5c3QgKiAwLjM1O1xuICAgIGNvbnN0IGVudlNwZWVkID0gdGhpcy5lbnZTdGF0ZSA9PT0gJ3RlbXBfZHJvcCcgPyAwLjU1IDogdGhpcy5lbnZTdGF0ZSA9PT0gJ251dHJpZW50X3N1cmdlJyA/IDEuMzUgOiAxLjA7XG4gICAgY29uc3QgZW52R3Jvd3RoID0gdGhpcy5lbnZTdGF0ZSA9PT0gJ3RlbXBfZHJvcCcgPyAwLjUgOiB0aGlzLmVudlN0YXRlID09PSAnbnV0cmllbnRfc3VyZ2UnID8gMS43IDogMS4wO1xuICAgIGNvbnN0IHRyYXBNdWx0ID0gdGhpcy5ldm9sdXRpb25UcmFwVGltZXIgPiAwID8gMi42IDogMS4wO1xuICAgIGNvbnN0IGRlZXBTY2FuU2xvdyA9IE1hdGgucG93KDAuNywgdGhpcy51cGdyYWRlcy5kZWVwX3NjYW4pO1xuXG4gICAgY29uc3QgbmV3bHlTcGF3bmVkOiBCYWN0ZXJpdW1bXSA9IFtdO1xuICAgIGNvbnN0IHN1cnZpdm9yczogQmFjdGVyaXVtW10gPSBbXTtcblxuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgdGhpcy5iYWN0ZXJpYS5sZW5ndGg7IGkrKykge1xuICAgICAgY29uc3QgYiA9IHRoaXMuYmFjdGVyaWFbaV07XG4gICAgICBiLmFnZSArPSBkdDtcbiAgICAgIGlmIChiLmZsYXNoVGltZXIgPiAwKSBiLmZsYXNoVGltZXIgPSBNYXRoLm1heCgwLCBiLmZsYXNoVGltZXIgLSBkdCk7XG4gICAgICBpZiAoYi5kYW1hZ2VGbGFzaCA+IDApIGIuZGFtYWdlRmxhc2ggPSBNYXRoLm1heCgwLCBiLmRhbWFnZUZsYXNoIC0gZHQpO1xuICAgICAgaWYgKGIuc3R1blRpbWVyID4gMCkgYi5zdHVuVGltZXIgPSBNYXRoLm1heCgwLCBiLnN0dW5UaW1lciAtIGR0KTtcblxuICAgICAgY29uc3QgbW92ZU11bHQgPSAoYi5zdHVuVGltZXIgPiAwID8gMC4yIDogMS4wKSAqIGVudlNwZWVkO1xuICAgICAgYi5hbmdsZSArPSBiLnNwaW4gKiBkdCAqIG1vdmVNdWx0O1xuICAgICAgYi54ICs9IGIudnggKiBkdCAqIG1vdmVNdWx0O1xuICAgICAgYi55ICs9IGIudnkgKiBkdCAqIG1vdmVNdWx0O1xuXG4gICAgICAvLyBHZW50bGUgQnJvd25pYW4gd2FuZGVyXG4gICAgICBiLnZ4ICs9IChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDAuMDggKiBkdDtcbiAgICAgIGIudnkgKz0gKE1hdGgucmFuZG9tKCkgLSAwLjUpICogMC4wOCAqIGR0O1xuICAgICAgY29uc3Qgc3BkID0gTWF0aC5oeXBvdChiLnZ4LCBiLnZ5KTtcbiAgICAgIGlmIChzcGQgPiAwLjE0KSB7XG4gICAgICAgIGIudnggPSAoYi52eCAvIHNwZCkgKiAwLjE0O1xuICAgICAgICBiLnZ5ID0gKGIudnkgLyBzcGQpICogMC4xNDtcbiAgICAgIH1cblxuICAgICAgLy8gU29mdCBkaXNoIGJvdW5kYXJ5IHJlZmxlY3Rpb25cbiAgICAgIGNvbnN0IGRpc3QgPSBNYXRoLmh5cG90KGIueCwgYi55KTtcbiAgICAgIGlmIChkaXN0ID4gRElTSF9QTEFZX1JBRElVUyAtIGIucmFkaXVzKSB7XG4gICAgICAgIGNvbnN0IG54ID0gYi54IC8gKGRpc3QgfHwgMSk7XG4gICAgICAgIGNvbnN0IG55ID0gYi55IC8gKGRpc3QgfHwgMSk7XG4gICAgICAgIGIueCA9IG54ICogKERJU0hfUExBWV9SQURJVVMgLSBiLnJhZGl1cyk7XG4gICAgICAgIGIueSA9IG55ICogKERJU0hfUExBWV9SQURJVVMgLSBiLnJhZGl1cyk7XG4gICAgICAgIGNvbnN0IGRvdCA9IGIudnggKiBueCArIGIudnkgKiBueTtcbiAgICAgICAgaWYgKGRvdCA+IDApIHtcbiAgICAgICAgICBiLnZ4IC09IDEuOCAqIGRvdCAqIG54O1xuICAgICAgICAgIGIudnkgLT0gMS44ICogZG90ICogbnk7XG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgYi5zZWN0b3JJbmRleCA9IHRoaXMucG9pbnRUb1NlY3RvcihiLngsIGIueSk7XG5cbiAgICAgIC8vIEFudGliaW90aWMgcHJlc3N1cmUgJiBtdXRhdGlvblxuICAgICAgaWYgKGFjdGl2ZUNvdXJzZXMubGVuZ3RoID4gMCkge1xuICAgICAgICBsZXQgZWZmZWN0aXZlRHJ1Z3MgPSAwO1xuICAgICAgICBmb3IgKGNvbnN0IGFiIG9mIGFjdGl2ZUNvdXJzZXMpIHtcbiAgICAgICAgICBpZiAoIWIucmVzaXN0YW5jZXNbYWJdKSB7XG4gICAgICAgICAgICBlZmZlY3RpdmVEcnVncysrO1xuICAgICAgICAgIH1cbiAgICAgICAgfVxuXG4gICAgICAgIGlmIChlZmZlY3RpdmVEcnVncyA+IDApIHtcbiAgICAgICAgICBjb25zdCBiYXNlRHBzID0gMjggKiBlZmZlY3RpdmVEcnVncyAqIChpc0NvbWJvID8gMS4zNSAqIGNhdGFseXN0Qm9udXMgOiAxLjApO1xuICAgICAgICAgIGIuaHAgLT0gYmFzZURwcyAqIGR0O1xuICAgICAgICAgIGIuZGFtYWdlRmxhc2ggPSAwLjE1O1xuXG4gICAgICAgICAgLy8gTmF0dXJhbCBzZWxlY3Rpb24gbXV0YXRpb24gY2hhbmNlIChtdWNoIGxvd2VyIHVuZGVyIENvbWJvIFRoZXJhcHkgb3IgVGVtcCBEcm9wKVxuICAgICAgICAgIGNvbnN0IHNpbmdsZURydWcgPSBhY3RpdmVDb3Vyc2VzLmxlbmd0aCA9PT0gMTtcbiAgICAgICAgICBjb25zdCBhYiA9IGFjdGl2ZUNvdXJzZXNbMF07XG4gICAgICAgICAgY29uc3Qgc3VwcHJlc3NlZCA9IHRoaXMuY291cnNlc1thYl0uc3VwcHJlc3Npb25UaW1lciA+IDA7XG4gICAgICAgICAgY29uc3QgbXV0UmF0ZSA9XG4gICAgICAgICAgICAoc2luZ2xlRHJ1ZyA/IDAuMDMyIDogMC4wMDgpICpcbiAgICAgICAgICAgICh0aGlzLmVudlN0YXRlID09PSAndGVtcF9kcm9wJyA/IDAuNDUgOiAxLjApICpcbiAgICAgICAgICAgIChzdXBwcmVzc2VkID8gMC4zIDogMS4wKSAqXG4gICAgICAgICAgICAoMSArICh0aGlzLnJvdW5kIC0gMSkgKiAwLjEyKTtcblxuICAgICAgICAgIGlmIChNYXRoLnJhbmRvbSgpIDwgbXV0UmF0ZSAqIGR0KSB7XG4gICAgICAgICAgICBjb25zdCB0YXJnZXRBYiA9IGFjdGl2ZUNvdXJzZXNbTWF0aC5mbG9vcihNYXRoLnJhbmRvbSgpICogYWN0aXZlQ291cnNlcy5sZW5ndGgpXTtcbiAgICAgICAgICAgIGlmICghYi5yZXNpc3RhbmNlc1t0YXJnZXRBYl0pIHtcbiAgICAgICAgICAgICAgYi5yZXNpc3RhbmNlc1t0YXJnZXRBYl0gPSB0cnVlO1xuICAgICAgICAgICAgICBiLm1heEhwICs9IDI4O1xuICAgICAgICAgICAgICBiLmhwID0gTWF0aC5taW4oYi5tYXhIcCwgYi5ocCArIDQ1KTtcbiAgICAgICAgICAgICAgYi5mbGFzaFRpbWVyID0gMC43O1xuICAgICAgICAgICAgICB0aGlzLnBsYXNtaWRSaW5ncy5wdXNoKHtcbiAgICAgICAgICAgICAgICB4OiBiLngsXG4gICAgICAgICAgICAgICAgeTogYi55LFxuICAgICAgICAgICAgICAgIHJhZGl1czogYi5yYWRpdXMsXG4gICAgICAgICAgICAgICAgbWF4UmFkaXVzOiAwLjE4LFxuICAgICAgICAgICAgICAgIGFudGliaW90aWM6IHRhcmdldEFiLFxuICAgICAgICAgICAgICAgIGFscGhhOiAwLjksXG4gICAgICAgICAgICAgIH0pO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICBpZiAoYi5ocCA8PSAwKSB7XG4gICAgICAgIGNvbnN0IHJlc0NvdW50ID0gdGhpcy5jb3VudFJlc2lzdGFuY2VzKGIucmVzaXN0YW5jZXMpO1xuICAgICAgICB0aGlzLnNjb3JlICs9IDE4ICsgcmVzQ291bnQgKiAxNjtcbiAgICAgICAgdGhpcy5jcmVkaXRzID0gTWF0aC5taW4oMTYwLCB0aGlzLmNyZWRpdHMgKyAocmVzQ291bnQgPiAwID8gMi4wIDogMC44KSk7XG4gICAgICAgIHRoaXMuc3Bhd25CdXJzdChiLngsIGIueSwgcmVzQ291bnQgPiAwID8gJyNmZmIwMjAnIDogJyMyMmU1YjgnLCA1KTtcbiAgICAgICAgY29udGludWU7XG4gICAgICB9XG5cbiAgICAgIC8vIERpdmlzaW9uXG4gICAgICBjb25zdCByZXNDb3VudCA9IHRoaXMuY291bnRSZXNpc3RhbmNlcyhiLnJlc2lzdGFuY2VzKTtcbiAgICAgIGNvbnN0IGRpdlJhdGUgPSBlbnZHcm93dGggKiAocmVzQ291bnQgPiAwICYmIHRoaXMuZXZvbHV0aW9uVHJhcFRpbWVyID4gMCA/IDEuODUgOiAxLjApO1xuICAgICAgYi5kaXZpZGVUaW1lciAtPSBkdCAqIGRpdlJhdGU7XG4gICAgICBpZiAoYi5kaXZpZGVUaW1lciA8PSAwICYmIHRoaXMuYmFjdGVyaWEubGVuZ3RoICsgbmV3bHlTcGF3bmVkLmxlbmd0aCA8IE1BWF9CQUNURVJJQSkge1xuICAgICAgICBiLmRpdmlkZVRpbWVyID0gTWF0aC5tYXgoNC40LCA4LjIgLSB0aGlzLnJvdW5kICogMC4zNSkgKyBNYXRoLnJhbmRvbSgpICogMi44O1xuICAgICAgICBjb25zdCBvZmZzZXRBbmcgPSBNYXRoLnJhbmRvbSgpICogTWF0aC5QSSAqIDI7XG4gICAgICAgIGNvbnN0IG54ID0gYi54ICsgTWF0aC5jb3Mob2Zmc2V0QW5nKSAqIDAuMDQ7XG4gICAgICAgIGNvbnN0IG55ID0gYi55ICsgTWF0aC5zaW4ob2Zmc2V0QW5nKSAqIDAuMDQ7XG4gICAgICAgIGlmIChNYXRoLmh5cG90KG54LCBueSkgPCBESVNIX1BMQVlfUkFESVVTIC0gMC4wNCkge1xuICAgICAgICAgIGNvbnN0IGNoaWxkID0gdGhpcy5jcmVhdGVDaGlsZEJhY3Rlcml1bShiLCBueCwgbnkpO1xuICAgICAgICAgIG5ld2x5U3Bhd25lZC5wdXNoKGNoaWxkKTtcbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICAvLyBIb3Jpem9udGFsIFBsYXNtaWQgVHJhbnNmZXIhXG4gICAgICBpZiAocmVzQ291bnQgPiAwICYmIGIuc3R1blRpbWVyIDw9IDApIHtcbiAgICAgICAgYi5wbGFzbWlkQ29vbGRvd24gLT0gZHQgKiB0cmFwTXVsdCAqIGRlZXBTY2FuU2xvdyAqICh0aGlzLmVudlN0YXRlID09PSAndGVtcF9kcm9wJyA/IDAuNiA6IDEuMCk7XG4gICAgICAgIGlmIChiLnBsYXNtaWRDb29sZG93biA8PSAwKSB7XG4gICAgICAgICAgYi5wbGFzbWlkQ29vbGRvd24gPSAoMy40ICsgTWF0aC5yYW5kb20oKSAqIDIuNSkgLyBNYXRoLm1pbigyLjIsIDEgKyAodGhpcy5yb3VuZCAtIDEpICogMC4xMik7XG4gICAgICAgICAgdGhpcy5hdHRlbXB0UGxhc21pZFRyYW5zZmVyKGIpO1xuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIHN1cnZpdm9ycy5wdXNoKGIpO1xuICAgIH1cblxuICAgIC8vIFNvZnQgcGFpciByZXB1bHNpb24gc28gYmFjdGVyaWEgZm9ybSBhbiBvcmdhbmljIHJlYWRhYmxlIGNvbG9ueVxuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgc3Vydml2b3JzLmxlbmd0aDsgaSsrKSB7XG4gICAgICBjb25zdCBhID0gc3Vydml2b3JzW2ldO1xuICAgICAgZm9yIChsZXQgaiA9IGkgKyAxOyBqIDwgc3Vydml2b3JzLmxlbmd0aDsgaisrKSB7XG4gICAgICAgIGNvbnN0IGIgPSBzdXJ2aXZvcnNbal07XG4gICAgICAgIGNvbnN0IGR4ID0gYi54IC0gYS54O1xuICAgICAgICBjb25zdCBkeSA9IGIueSAtIGEueTtcbiAgICAgICAgY29uc3QgbWluRGlzdCA9IChhLnJhZGl1cyArIGIucmFkaXVzKSAqIDEuMTg7XG4gICAgICAgIGNvbnN0IGRTcSA9IGR4ICogZHggKyBkeSAqIGR5O1xuICAgICAgICBpZiAoZFNxID4gMC4wMDAwMSAmJiBkU3EgPCBtaW5EaXN0ICogbWluRGlzdCkge1xuICAgICAgICAgIGNvbnN0IGQgPSBNYXRoLnNxcnQoZFNxKTtcbiAgICAgICAgICBjb25zdCBwdXNoID0gKG1pbkRpc3QgLSBkKSAqIDAuMzU7XG4gICAgICAgICAgY29uc3QgbnggPSBkeCAvIGQ7XG4gICAgICAgICAgY29uc3QgbnkgPSBkeSAvIGQ7XG4gICAgICAgICAgYS54IC09IG54ICogcHVzaDtcbiAgICAgICAgICBhLnkgLT0gbnkgKiBwdXNoO1xuICAgICAgICAgIGIueCArPSBueCAqIHB1c2g7XG4gICAgICAgICAgYi55ICs9IG55ICogcHVzaDtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cblxuICAgIHRoaXMuYmFjdGVyaWEgPSBzdXJ2aXZvcnMuY29uY2F0KG5ld2x5U3Bhd25lZCk7XG4gIH1cblxuICBwcml2YXRlIGNyZWF0ZUNoaWxkQmFjdGVyaXVtKHBhcmVudDogQmFjdGVyaXVtLCB4OiBudW1iZXIsIHk6IG51bWJlcik6IEJhY3Rlcml1bSB7XG4gICAgY29uc3QgYW5nbGUgPSBNYXRoLnJhbmRvbSgpICogTWF0aC5QSSAqIDI7XG4gICAgY29uc3Qgc3BlZWQgPSAwLjA0NSArIE1hdGgucmFuZG9tKCkgKiAwLjA1O1xuICAgIGNvbnN0IHJlczogUmVjb3JkPEFudGliaW90aWNJZCwgYm9vbGVhbj4gPSB7IC4uLnBhcmVudC5yZXNpc3RhbmNlcyB9O1xuICAgIGNvbnN0IHJlc0NvdW50ID0gdGhpcy5jb3VudFJlc2lzdGFuY2VzKHJlcyk7XG4gICAgY29uc3QgbWF4SHAgPSAxMDAgKyByZXNDb3VudCAqIDI4O1xuICAgIHJldHVybiB7XG4gICAgICBpZDogdGhpcy5uZXh0RW50aXR5SWQrKyxcbiAgICAgIHgsXG4gICAgICB5LFxuICAgICAgdng6IE1hdGguY29zKGFuZ2xlKSAqIHNwZWVkLFxuICAgICAgdnk6IE1hdGguc2luKGFuZ2xlKSAqIHNwZWVkLFxuICAgICAgYW5nbGUsXG4gICAgICBzcGluOiAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiAxLjQsXG4gICAgICByYWRpdXM6IHBhcmVudC5yYWRpdXMsXG4gICAgICBzaGFwZTogcGFyZW50LnNoYXBlLFxuICAgICAgaHA6IG1heEhwLFxuICAgICAgbWF4SHAsXG4gICAgICByZXNpc3RhbmNlczogcmVzLFxuICAgICAgZGl2aWRlVGltZXI6IDYuNSArIE1hdGgucmFuZG9tKCkgKiA0LjAsXG4gICAgICBwbGFzbWlkQ29vbGRvd246IDIuNSArIE1hdGgucmFuZG9tKCkgKiAzLjAsXG4gICAgICBmbGFzaFRpbWVyOiAwLjI1LFxuICAgICAgZGFtYWdlRmxhc2g6IDAsXG4gICAgICBhZ2U6IDAsXG4gICAgICBzZWN0b3JJbmRleDogdGhpcy5wb2ludFRvU2VjdG9yKHgsIHkpLFxuICAgICAgc3R1blRpbWVyOiAwLFxuICAgIH07XG4gIH1cblxuICBwcml2YXRlIGF0dGVtcHRQbGFzbWlkVHJhbnNmZXIoZG9ub3I6IEJhY3Rlcml1bSk6IHZvaWQge1xuICAgIGNvbnN0IGhlbGQgPSBBTlRJQklPVElDX0lEUy5maWx0ZXIoKGlkKSA9PiBkb25vci5yZXNpc3RhbmNlc1tpZF0pO1xuICAgIGlmIChoZWxkLmxlbmd0aCA9PT0gMCkgcmV0dXJuO1xuICAgIGNvbnN0IHBsYXNtaWQgPSBoZWxkW01hdGguZmxvb3IoTWF0aC5yYW5kb20oKSAqIGhlbGQubGVuZ3RoKV07XG5cbiAgICBjb25zdCB0cmFuc2ZlclJhZGl1cyA9IHRoaXMuZXZvbHV0aW9uVHJhcFRpbWVyID4gMCA/IDAuMjYgOiAwLjE5O1xuICAgIGxldCByZWNpcGllbnQ6IEJhY3Rlcml1bSB8IG51bGwgPSBudWxsO1xuICAgIGxldCBiZXN0RGlzdCA9IHRyYW5zZmVyUmFkaXVzO1xuXG4gICAgZm9yIChjb25zdCBvdGhlciBvZiB0aGlzLmJhY3RlcmlhKSB7XG4gICAgICBpZiAob3RoZXIuaWQgPT09IGRvbm9yLmlkIHx8IG90aGVyLnJlc2lzdGFuY2VzW3BsYXNtaWRdKSBjb250aW51ZTtcbiAgICAgIGNvbnN0IGQgPSBNYXRoLmh5cG90KG90aGVyLnggLSBkb25vci54LCBvdGhlci55IC0gZG9ub3IueSk7XG4gICAgICBpZiAoZCA8IGJlc3REaXN0KSB7XG4gICAgICAgIGJlc3REaXN0ID0gZDtcbiAgICAgICAgcmVjaXBpZW50ID0gb3RoZXI7XG4gICAgICB9XG4gICAgfVxuXG4gICAgaWYgKHJlY2lwaWVudCkge1xuICAgICAgcmVjaXBpZW50LnJlc2lzdGFuY2VzW3BsYXNtaWRdID0gdHJ1ZTtcbiAgICAgIHJlY2lwaWVudC5tYXhIcCArPSAyODtcbiAgICAgIHJlY2lwaWVudC5ocCA9IE1hdGgubWluKHJlY2lwaWVudC5tYXhIcCwgcmVjaXBpZW50LmhwICsgMjApO1xuICAgICAgcmVjaXBpZW50LmZsYXNoVGltZXIgPSAwLjY1O1xuXG4gICAgICB0aGlzLnBsYXNtaWRSaW5ncy5wdXNoKHtcbiAgICAgICAgeDogZG9ub3IueCxcbiAgICAgICAgeTogZG9ub3IueSxcbiAgICAgICAgcmFkaXVzOiBkb25vci5yYWRpdXMsXG4gICAgICAgIG1heFJhZGl1czogTWF0aC5tYXgoMC4xNCwgYmVzdERpc3QgKyAwLjA1KSxcbiAgICAgICAgYW50aWJpb3RpYzogcGxhc21pZCxcbiAgICAgICAgYWxwaGE6IDEuMCxcbiAgICAgICAgdGFyZ2V0WDogcmVjaXBpZW50LngsXG4gICAgICAgIHRhcmdldFk6IHJlY2lwaWVudC55LFxuICAgICAgfSk7XG5cbiAgICAgIHRoaXMuc291bmQucGxheVBsYXNtaWRQaW5nKHBsYXNtaWQpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgc3RlcFBoYWdlcyhkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3Qgc3BlZWQgPSAwLjQ4ICsgdGhpcy51cGdyYWRlcy5waGFnZV9jb2NrdGFpbCAqIDAuMDg7XG4gICAgY29uc3QgYWxpdmU6IFBoYWdlW10gPSBbXTtcblxuICAgIGZvciAoY29uc3QgcCBvZiB0aGlzLnBoYWdlcykge1xuICAgICAgcC5saWZlIC09IGR0O1xuICAgICAgaWYgKHAubGlmZSA8PSAwKSBjb250aW51ZTtcblxuICAgICAgLy8gRmluZCBiZXN0IHJlc2lzdGFudCB0YXJnZXQgKHByZWZlciBtdWx0aS1yZXNpc3RhbnQgc3VwZXJidWdzKVxuICAgICAgbGV0IHRhcmdldDogQmFjdGVyaXVtIHwgbnVsbCA9IG51bGw7XG4gICAgICBsZXQgYmVzdFNjb3JlID0gLUluZmluaXR5O1xuICAgICAgZm9yIChjb25zdCBiIG9mIHRoaXMuYmFjdGVyaWEpIHtcbiAgICAgICAgY29uc3QgcmVzQ291bnQgPSB0aGlzLmNvdW50UmVzaXN0YW5jZXMoYi5yZXNpc3RhbmNlcyk7XG4gICAgICAgIGlmIChyZXNDb3VudCA9PT0gMCkgY29udGludWU7XG4gICAgICAgIGNvbnN0IGQgPSBNYXRoLmh5cG90KGIueCAtIHAueCwgYi55IC0gcC55KTtcbiAgICAgICAgY29uc3QgcyA9IHJlc0NvdW50ICogMS40IC0gZCAqIDIuMjtcbiAgICAgICAgaWYgKHMgPiBiZXN0U2NvcmUpIHtcbiAgICAgICAgICBiZXN0U2NvcmUgPSBzO1xuICAgICAgICAgIHRhcmdldCA9IGI7XG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgaWYgKHRhcmdldCkge1xuICAgICAgICBjb25zdCBkeCA9IHRhcmdldC54IC0gcC54O1xuICAgICAgICBjb25zdCBkeSA9IHRhcmdldC55IC0gcC55O1xuICAgICAgICBjb25zdCBkID0gTWF0aC5oeXBvdChkeCwgZHkpIHx8IDAuMDAxO1xuICAgICAgICBjb25zdCBkZXNpcmVkVnggPSAoZHggLyBkKSAqIHNwZWVkO1xuICAgICAgICBjb25zdCBkZXNpcmVkVnkgPSAoZHkgLyBkKSAqIHNwZWVkO1xuICAgICAgICBwLnZ4ICs9IChkZXNpcmVkVnggLSBwLnZ4KSAqIE1hdGgubWluKDEsIGR0ICogOCk7XG4gICAgICAgIHAudnkgKz0gKGRlc2lyZWRWeSAtIHAudnkpICogTWF0aC5taW4oMSwgZHQgKiA4KTtcblxuICAgICAgICBpZiAoZCA8IHRhcmdldC5yYWRpdXMgKyAwLjAyNSkge1xuICAgICAgICAgIC8vIFBoYWdlIGx5c2lzIVxuICAgICAgICAgIHRhcmdldC5ocCAtPSAxNDU7XG4gICAgICAgICAgdGFyZ2V0LmRhbWFnZUZsYXNoID0gMC40NTtcbiAgICAgICAgICB0aGlzLnNwYXduQnVyc3QodGFyZ2V0LngsIHRhcmdldC55LCAnIzM4YmRmOCcsIDcpO1xuICAgICAgICAgIHRoaXMuc291bmQucGxheVBoYWdlTHlzZSgpO1xuICAgICAgICAgIGlmICh0YXJnZXQuaHAgPD0gMCkge1xuICAgICAgICAgICAgdGhpcy5zY29yZSArPSA0NTtcbiAgICAgICAgICAgIHRoaXMuY3JlZGl0cyA9IE1hdGgubWluKDE2MCwgdGhpcy5jcmVkaXRzICsgNCk7XG4gICAgICAgICAgICB0aGlzLmFkZEZsb2F0aW5nVGV4dCh0YXJnZXQueCwgdGFyZ2V0LnksICdMWVNFRCEnLCAnIzM4YmRmOCcpO1xuICAgICAgICAgIH1cbiAgICAgICAgICAvLyBQaGFnZSBpcyBjb25zdW1lZCBvbiBseXNpc1xuICAgICAgICAgIGNvbnRpbnVlO1xuICAgICAgICB9XG4gICAgICB9IGVsc2Uge1xuICAgICAgICAvLyBQYXRyb2wgc21vb3RobHkgYXJvdW5kIGRpc2hcbiAgICAgICAgY29uc3QgYW5nID0gTWF0aC5hdGFuMihwLnZ5LCBwLnZ4KSArIGR0ICogMS41O1xuICAgICAgICBwLnZ4ID0gTWF0aC5jb3MoYW5nKSAqIHNwZWVkICogMC41O1xuICAgICAgICBwLnZ5ID0gTWF0aC5zaW4oYW5nKSAqIHNwZWVkICogMC41O1xuICAgICAgfVxuXG4gICAgICBwLnggKz0gcC52eCAqIGR0O1xuICAgICAgcC55ICs9IHAudnkgKiBkdDtcbiAgICAgIHAuYW5nbGUgPSBNYXRoLmF0YW4yKHAudnksIHAudngpO1xuXG4gICAgICBjb25zdCBkaXN0ID0gTWF0aC5oeXBvdChwLngsIHAueSk7XG4gICAgICBpZiAoZGlzdCA+IERJU0hfUExBWV9SQURJVVMpIHtcbiAgICAgICAgcC54ID0gKHAueCAvIGRpc3QpICogRElTSF9QTEFZX1JBRElVUztcbiAgICAgICAgcC55ID0gKHAueSAvIGRpc3QpICogRElTSF9QTEFZX1JBRElVUztcbiAgICAgIH1cblxuICAgICAgYWxpdmUucHVzaChwKTtcbiAgICB9XG5cbiAgICB0aGlzLnBoYWdlcyA9IGFsaXZlO1xuICB9XG5cbiAgcHJpdmF0ZSBzdGVwUGF0aWVudEhlYWx0aChkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgdG90YWwgPSB0aGlzLmJhY3RlcmlhLmxlbmd0aDtcbiAgICBsZXQgcmVzaXN0YW50ID0gMDtcbiAgICBsZXQgc3VwZXJidWdzID0gMDtcbiAgICBmb3IgKGNvbnN0IGIgb2YgdGhpcy5iYWN0ZXJpYSkge1xuICAgICAgY29uc3QgciA9IHRoaXMuY291bnRSZXNpc3RhbmNlcyhiLnJlc2lzdGFuY2VzKTtcbiAgICAgIGlmIChyID49IDEpIHJlc2lzdGFudCsrO1xuICAgICAgaWYgKHIgPj0gMikgc3VwZXJidWdzKys7XG4gICAgfVxuXG4gICAgY29uc3Qgc3RhYk11bHQgPSBNYXRoLnBvdygwLjc1LCB0aGlzLnVwZ3JhZGVzLmJpb19zdGFiaWxpemVyKTtcblxuICAgIC8vIFN1cGVyYnVncyAmIGhpZ2ggYmFjdGVyaWFsIGxvYWQgZHJhaW4gcGF0aWVudCBoZWFsdGg7IGxvdyBsb2FkIGxldHMgcGF0aWVudCByZWNvdmVyIHNsaWdodGx5XG4gICAgY29uc3QgbG9hZFByZXNzdXJlID0gTWF0aC5tYXgoMCwgdG90YWwgLSAzOCkgKiAwLjA4NTtcbiAgICBjb25zdCByZXNpc3RQcmVzc3VyZSA9IE1hdGgubWF4KDAsIHJlc2lzdGFudCAtIDEwKSAqIDAuMTQgKyBzdXBlcmJ1Z3MgKiAwLjI2O1xuICAgIGNvbnN0IGRyYWluID0gKGxvYWRQcmVzc3VyZSArIHJlc2lzdFByZXNzdXJlKSAqIHN0YWJNdWx0O1xuXG4gICAgaWYgKGRyYWluID4gMC4wNSkge1xuICAgICAgdGhpcy5oZWFsdGggPSBNYXRoLm1heCgwLCB0aGlzLmhlYWx0aCAtIGRyYWluICogZHQpO1xuICAgIH0gZWxzZSBpZiAodG90YWwgPCAxNikge1xuICAgICAgdGhpcy5oZWFsdGggPSBNYXRoLm1pbigxMDAsIHRoaXMuaGVhbHRoICsgMS4yICogZHQpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgc3RlcFZpc3VhbEVmZmVjdHMoZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIC8vIFBsYXNtaWQgcmluZ3NcbiAgICBjb25zdCBuZXh0UmluZ3M6IFBsYXNtaWRSaW5nW10gPSBbXTtcbiAgICBmb3IgKGNvbnN0IHJpbmcgb2YgdGhpcy5wbGFzbWlkUmluZ3MpIHtcbiAgICAgIHJpbmcucmFkaXVzICs9IChyaW5nLm1heFJhZGl1cyAtIHJpbmcucmFkaXVzKSAqIE1hdGgubWluKDEsIGR0ICogNi41KSArIGR0ICogMC4wODtcbiAgICAgIHJpbmcuYWxwaGEgLT0gZHQgKiAxLjM1O1xuICAgICAgaWYgKHJpbmcuYWxwaGEgPiAwLjAyKSBuZXh0UmluZ3MucHVzaChyaW5nKTtcbiAgICB9XG4gICAgdGhpcy5wbGFzbWlkUmluZ3MgPSBuZXh0UmluZ3M7XG5cbiAgICAvLyBQYXJ0aWNsZXNcbiAgICBjb25zdCBuZXh0UGFydGljbGVzOiBQYXJ0aWNsZVtdID0gW107XG4gICAgZm9yIChjb25zdCBwIG9mIHRoaXMucGFydGljbGVzKSB7XG4gICAgICBwLmxpZmUgLT0gZHQ7XG4gICAgICBpZiAocC5saWZlIDw9IDApIGNvbnRpbnVlO1xuICAgICAgcC54ICs9IHAudnggKiBkdDtcbiAgICAgIHAueSArPSBwLnZ5ICogZHQ7XG4gICAgICBwLnZ4ICo9IDAuOTQ7XG4gICAgICBwLnZ5ICo9IDAuOTQ7XG4gICAgICBuZXh0UGFydGljbGVzLnB1c2gocCk7XG4gICAgfVxuICAgIHRoaXMucGFydGljbGVzID0gbmV4dFBhcnRpY2xlcztcblxuICAgIC8vIFNob2Nrd2F2ZXNcbiAgICBjb25zdCBuZXh0V2F2ZXM6IFNob2Nrd2F2ZUFyY1tdID0gW107XG4gICAgZm9yIChjb25zdCB3IG9mIHRoaXMuc2hvY2t3YXZlcykge1xuICAgICAgdy5saWZlIC09IGR0O1xuICAgICAgaWYgKHcubGlmZSA8PSAwKSBjb250aW51ZTtcbiAgICAgIGNvbnN0IHQgPSAxIC0gdy5saWZlIC8gdy5tYXhMaWZlO1xuICAgICAgdy5yYWRpdXMgKz0gKHcubWF4UmFkaXVzIC0gdy5yYWRpdXMpICogTWF0aC5taW4oMSwgZHQgKiAoNSArIHQgKiA0KSk7XG4gICAgICBuZXh0V2F2ZXMucHVzaCh3KTtcbiAgICB9XG4gICAgdGhpcy5zaG9ja3dhdmVzID0gbmV4dFdhdmVzO1xuXG4gICAgLy8gRmx1c2ggd2F2ZXNcbiAgICBjb25zdCBuZXh0Rmx1c2g6IEZsdXNoV2F2ZVtdID0gW107XG4gICAgZm9yIChjb25zdCBmIG9mIHRoaXMuZmx1c2hXYXZlcykge1xuICAgICAgZi5saWZlIC09IGR0O1xuICAgICAgaWYgKGYubGlmZSA8PSAwKSBjb250aW51ZTtcbiAgICAgIGNvbnN0IHQgPSAxIC0gZi5saWZlIC8gZi5tYXhMaWZlO1xuICAgICAgZi5yYWRpdXMgPSAwLjA0ICsgKGYubWF4UmFkaXVzIC0gMC4wNCkgKiAoMSAtIE1hdGgucG93KDEgLSB0LCAzKSk7XG4gICAgICBuZXh0Rmx1c2gucHVzaChmKTtcbiAgICB9XG4gICAgdGhpcy5mbHVzaFdhdmVzID0gbmV4dEZsdXNoO1xuXG4gICAgLy8gRmxvYXRpbmcgdGV4dHNcbiAgICBjb25zdCBuZXh0VGV4dHM6IEZsb2F0aW5nVGV4dFtdID0gW107XG4gICAgZm9yIChjb25zdCBmdCBvZiB0aGlzLmZsb2F0aW5nVGV4dHMpIHtcbiAgICAgIGZ0LmxpZmUgLT0gZHQ7XG4gICAgICBpZiAoZnQubGlmZSA8PSAwKSBjb250aW51ZTtcbiAgICAgIGZ0LnkgKz0gZnQudnkgKiBkdDtcbiAgICAgIG5leHRUZXh0cy5wdXNoKGZ0KTtcbiAgICB9XG4gICAgdGhpcy5mbG9hdGluZ1RleHRzID0gbmV4dFRleHRzO1xuICB9XG5cbiAgcHJpdmF0ZSBzcGF3bkJ1cnN0KHg6IG51bWJlciwgeTogbnVtYmVyLCBjb2xvcjogc3RyaW5nLCBjb3VudDogbnVtYmVyKTogdm9pZCB7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBjb3VudDsgaSsrKSB7XG4gICAgICBjb25zdCBhbmcgPSBNYXRoLnJhbmRvbSgpICogTWF0aC5QSSAqIDI7XG4gICAgICBjb25zdCBzcGQgPSAwLjA4ICsgTWF0aC5yYW5kb20oKSAqIDAuMjI7XG4gICAgICB0aGlzLnBhcnRpY2xlcy5wdXNoKHtcbiAgICAgICAgeCxcbiAgICAgICAgeSxcbiAgICAgICAgdng6IE1hdGguY29zKGFuZykgKiBzcGQsXG4gICAgICAgIHZ5OiBNYXRoLnNpbihhbmcpICogc3BkLFxuICAgICAgICByYWRpdXM6IDAuMDA4ICsgTWF0aC5yYW5kb20oKSAqIDAuMDA4LFxuICAgICAgICBjb2xvcixcbiAgICAgICAgbGlmZTogMC40NSArIE1hdGgucmFuZG9tKCkgKiAwLjI1LFxuICAgICAgICBtYXhMaWZlOiAwLjcsXG4gICAgICB9KTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGFkZEZsb2F0aW5nVGV4dCh4OiBudW1iZXIsIHk6IG51bWJlciwgdGV4dDogc3RyaW5nLCBjb2xvcjogc3RyaW5nKTogdm9pZCB7XG4gICAgdGhpcy5mbG9hdGluZ1RleHRzLnB1c2goe1xuICAgICAgeCxcbiAgICAgIHksXG4gICAgICB2eTogLTAuMTIsXG4gICAgICB0ZXh0LFxuICAgICAgY29sb3IsXG4gICAgICBsaWZlOiAxLjI1LFxuICAgICAgbWF4TGlmZTogMS4yNSxcbiAgICB9KTtcbiAgfVxufVxuIiwgImltcG9ydCB7IEFOVElCSU9USUNfQ09MT1JTLCBBTlRJQklPVElDX0lEUywgdHlwZSBCYWN0ZXJpdW0sIHR5cGUgU2VjdG9yIH0gZnJvbSAnLi90eXBlcyc7XG5pbXBvcnQgeyBTRUNUT1JfQ09VTlQsIHR5cGUgU2ltdWxhdGlvbiB9IGZyb20gJy4vc2ltdWxhdGlvbic7XG5cbmV4cG9ydCBpbnRlcmZhY2UgRGlzaExheW91dCB7XG4gIGN4OiBudW1iZXI7XG4gIGN5OiBudW1iZXI7XG4gIHJhZGl1czogbnVtYmVyO1xuICB3aWR0aDogbnVtYmVyO1xuICBoZWlnaHQ6IG51bWJlcjtcbn1cblxuZXhwb3J0IGNsYXNzIERpc2hSZW5kZXJlciB7XG4gIHByaXZhdGUgY2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudDtcbiAgcHJpdmF0ZSBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRDtcbiAgcHJpdmF0ZSBkcHIgPSAxO1xuICBwdWJsaWMgbGF5b3V0OiBEaXNoTGF5b3V0ID0geyBjeDogNjQwLCBjeTogMzYwLCByYWRpdXM6IDIyMCwgd2lkdGg6IDEyODAsIGhlaWdodDogNzIwIH07XG5cbiAgY29uc3RydWN0b3IoY2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudCkge1xuICAgIHRoaXMuY2FudmFzID0gY2FudmFzO1xuICAgIGNvbnN0IGN0eCA9IGNhbnZhcy5nZXRDb250ZXh0KCcyZCcpO1xuICAgIGlmICghY3R4KSB0aHJvdyBuZXcgRXJyb3IoJ0NvdWxkIG5vdCBhY3F1aXJlIDJEIGNhbnZhcyBjb250ZXh0Jyk7XG4gICAgdGhpcy5jdHggPSBjdHg7XG4gICAgdGhpcy5yZXNpemUoKTtcbiAgfVxuXG4gIHB1YmxpYyByZXNpemUoKTogdm9pZCB7XG4gICAgdGhpcy5kcHIgPSBNYXRoLm1pbih3aW5kb3cuZGV2aWNlUGl4ZWxSYXRpbyB8fCAxLCAyKTtcbiAgICBjb25zdCB3ID0gd2luZG93LmlubmVyV2lkdGg7XG4gICAgY29uc3QgaCA9IHdpbmRvdy5pbm5lckhlaWdodDtcbiAgICB0aGlzLmNhbnZhcy53aWR0aCA9IE1hdGguZmxvb3IodyAqIHRoaXMuZHByKTtcbiAgICB0aGlzLmNhbnZhcy5oZWlnaHQgPSBNYXRoLmZsb29yKGggKiB0aGlzLmRwcik7XG4gICAgdGhpcy5jYW52YXMuc3R5bGUud2lkdGggPSBgJHt3fXB4YDtcbiAgICB0aGlzLmNhbnZhcy5zdHlsZS5oZWlnaHQgPSBgJHtofXB4YDtcblxuICAgIC8vIFJlc2VydmUgdG9wICYgYm90dG9tIEhVRCBzYWZlIHNwYWNlIHNvIHRoZSBnbG93aW5nIHBldHJpIGRpc2ggc2l0cyBjbGVhbmx5IGNlbnRlcmVkXG4gICAgY29uc3QgdG9wUGFkID0gaCA8IDQ2MCA/IDU4IDogODg7XG4gICAgY29uc3QgYm90dG9tUGFkID0gaCA8IDQ2MCA/IDY0IDogMTA2O1xuICAgIGNvbnN0IGF2YWlsSCA9IE1hdGgubWF4KDEyMCwgaCAtIHRvcFBhZCAtIGJvdHRvbVBhZCk7XG4gICAgY29uc3QgYXZhaWxXID0gTWF0aC5tYXgoMTYwLCB3IC0gMzIpO1xuICAgIGNvbnN0IHJhZGl1cyA9IE1hdGgubWF4KDcwLCBNYXRoLm1pbihhdmFpbFcsIGF2YWlsSCkgKiAwLjQ3KTtcblxuICAgIHRoaXMubGF5b3V0ID0ge1xuICAgICAgY3g6IHcgKiAwLjUsXG4gICAgICBjeTogdG9wUGFkICsgYXZhaWxIICogMC41LFxuICAgICAgcmFkaXVzLFxuICAgICAgd2lkdGg6IHcsXG4gICAgICBoZWlnaHQ6IGgsXG4gICAgfTtcbiAgfVxuXG4gIHB1YmxpYyBzY3JlZW5Ub0Rpc2goY2xpZW50WDogbnVtYmVyLCBjbGllbnRZOiBudW1iZXIpOiB7IHg6IG51bWJlcjsgeTogbnVtYmVyOyBkaXN0OiBudW1iZXIgfSB7XG4gICAgY29uc3QgcmVjdCA9IHRoaXMuY2FudmFzLmdldEJvdW5kaW5nQ2xpZW50UmVjdCgpO1xuICAgIGNvbnN0IHN4ID0gY2xpZW50WCAtIHJlY3QubGVmdDtcbiAgICBjb25zdCBzeSA9IGNsaWVudFkgLSByZWN0LnRvcDtcbiAgICBjb25zdCB4ID0gKHN4IC0gdGhpcy5sYXlvdXQuY3gpIC8gdGhpcy5sYXlvdXQucmFkaXVzO1xuICAgIGNvbnN0IHkgPSAoc3kgLSB0aGlzLmxheW91dC5jeSkgLyB0aGlzLmxheW91dC5yYWRpdXM7XG4gICAgcmV0dXJuIHsgeCwgeSwgZGlzdDogTWF0aC5oeXBvdCh4LCB5KSB9O1xuICB9XG5cbiAgcHVibGljIHJlbmRlcihzaW06IFNpbXVsYXRpb24pOiB2b2lkIHtcbiAgICBjb25zdCBjdHggPSB0aGlzLmN0eDtcbiAgICBjb25zdCB7IHdpZHRoLCBoZWlnaHQsIGN4LCBjeSwgcmFkaXVzIH0gPSB0aGlzLmxheW91dDtcblxuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LnNjYWxlKHRoaXMuZHByLCB0aGlzLmRwcik7XG5cbiAgICAvLyAxLiBEYXJrIGxhYm9yYXRvcnkgYmFja2Ryb3BcbiAgICB0aGlzLmRyYXdMYWJCYWNrZ3JvdW5kKGN0eCwgd2lkdGgsIGhlaWdodCwgY3gsIGN5LCByYWRpdXMsIHNpbS50aW1lKTtcblxuICAgIC8vIENhbWVyYSBtaWNyby1zaGFrZSBvbiBzaG9ja3dhdmVzIC8gdHJhcHNcbiAgICBsZXQgc2hha2VYID0gMDtcbiAgICBsZXQgc2hha2VZID0gMDtcbiAgICBpZiAoc2ltLnNoYWtlVGltZXIgPiAwKSB7XG4gICAgICBjb25zdCBtYWcgPSBzaW0uc2hha2VJbnRlbnNpdHkgKiByYWRpdXMgKiAoc2ltLnNoYWtlVGltZXIgLyAwLjQ1KTtcbiAgICAgIHNoYWtlWCA9IChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDIgKiBtYWc7XG4gICAgICBzaGFrZVkgPSAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiAyICogbWFnO1xuICAgIH1cblxuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LnRyYW5zbGF0ZShjeCArIHNoYWtlWCwgY3kgKyBzaGFrZVkpO1xuXG4gICAgLy8gMi4gR2xvd2luZyBQZXRyaSBEaXNoIEFnYXIgQmFzZVxuICAgIHRoaXMuZHJhd0Rpc2hCYXNlKGN0eCwgcmFkaXVzLCBzaW0pO1xuXG4gICAgLy8gMy4gU2VjdG9yIG92ZXJsYXlzIChob3ZlciwgYnVmZmVyIHNoaWVsZHMsIGZsYXJlIHRlbGVncmFwaHMsIFdCQyB3YXZlcylcbiAgICB0aGlzLmRyYXdTZWN0b3JzKGN0eCwgcmFkaXVzLCBzaW0pO1xuXG4gICAgLy8gNC4gQWN0aXZlIEFudGliaW90aWMgV2FzaCBUaW50XG4gICAgdGhpcy5kcmF3QWN0aXZlQ291cnNlVGludChjdHgsIHJhZGl1cywgc2ltKTtcblxuICAgIC8vIENsaXAgaW5uZXIgZGlzaCBmb3IgYmFjdGVyaWEsIHBsYXNtaWRzLCBwaGFnZXMsIHdhdmVzXG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4LmFyYygwLCAwLCByYWRpdXMgKiAwLjk2LCAwLCBNYXRoLlBJICogMik7XG4gICAgY3R4LmNsaXAoKTtcblxuICAgIC8vIDUuIEhvcml6b250YWwgUGxhc21pZCBUcmFuc2ZlciBSaW5ncyAmIFBpbHVzIEJyaWRnZXNcbiAgICB0aGlzLmRyYXdQbGFzbWlkUmluZ3MoY3R4LCByYWRpdXMsIHNpbSk7XG5cbiAgICAvLyA2LiBFbWVyZ2VuY3kgRmx1c2ggV2F2ZXNcbiAgICB0aGlzLmRyYXdGbHVzaFdhdmVzKGN0eCwgcmFkaXVzLCBzaW0pO1xuXG4gICAgLy8gNy4gQmFjdGVyaWEgQ29sb255XG4gICAgdGhpcy5kcmF3QmFjdGVyaWEoY3R4LCByYWRpdXMsIHNpbSk7XG5cbiAgICAvLyA4LiBCYWN0ZXJpb3BoYWdlc1xuICAgIHRoaXMuZHJhd1BoYWdlcyhjdHgsIHJhZGl1cywgc2ltKTtcblxuICAgIC8vIDkuIFBhcnRpY2xlc1xuICAgIHRoaXMuZHJhd1BhcnRpY2xlcyhjdHgsIHJhZGl1cywgc2ltKTtcblxuICAgIGN0eC5yZXN0b3JlKCk7IC8vIGVuZCBkaXNoIGNsaXBcblxuICAgIC8vIDEwLiBTaG9ja3dhdmUgQXJjcyAob3ZlciByaW0gZm9yIG1heGltdW0gaW1wYWN0ISlcbiAgICB0aGlzLmRyYXdTaG9ja3dhdmVzKGN0eCwgcmFkaXVzLCBzaW0pO1xuXG4gICAgLy8gMTEuIEdsYXNzIFJpbSwgU3BlY3VsYXIgSGlnaGxpZ2h0cyAmIFNlY3RvciBMYWJlbHNcbiAgICB0aGlzLmRyYXdEaXNoUmltKGN0eCwgcmFkaXVzLCBzaW0pO1xuXG4gICAgLy8gMTIuIEZsb2F0aW5nIFdvcmxkIENhbGxvdXRzXG4gICAgdGhpcy5kcmF3RmxvYXRpbmdUZXh0cyhjdHgsIHJhZGl1cywgc2ltKTtcblxuICAgIGN0eC5yZXN0b3JlKCk7XG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd0xhYkJhY2tncm91bmQoXG4gICAgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsXG4gICAgdzogbnVtYmVyLFxuICAgIGg6IG51bWJlcixcbiAgICBjeDogbnVtYmVyLFxuICAgIGN5OiBudW1iZXIsXG4gICAgcmFkaXVzOiBudW1iZXIsXG4gICAgdGltZTogbnVtYmVyXG4gICk6IHZvaWQge1xuICAgIGNvbnN0IGJnR3JhZCA9IGN0eC5jcmVhdGVSYWRpYWxHcmFkaWVudChjeCwgY3ksIHJhZGl1cyAqIDAuMjUsIGN4LCBjeSwgTWF0aC5tYXgodywgaCkgKiAwLjc4KTtcbiAgICBiZ0dyYWQuYWRkQ29sb3JTdG9wKDAsICcjMGExODI5Jyk7XG4gICAgYmdHcmFkLmFkZENvbG9yU3RvcCgwLjU1LCAnIzA2MGUxYScpO1xuICAgIGJnR3JhZC5hZGRDb2xvclN0b3AoMSwgJyMwMzA2MGMnKTtcbiAgICBjdHguZmlsbFN0eWxlID0gYmdHcmFkO1xuICAgIGN0eC5maWxsUmVjdCgwLCAwLCB3LCBoKTtcblxuICAgIC8vIFN1YnRsZSBtaWNyb3Njb3BlIHJldGljbGUgZ3JpZFxuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoNTYsIDE4OSwgMjQ4LCAwLjA1NSknO1xuICAgIGN0eC5saW5lV2lkdGggPSAxO1xuICAgIGNvbnN0IGdyaWQgPSA0ODtcbiAgICBjb25zdCBvZmZzZXRYID0gY3ggJSBncmlkO1xuICAgIGNvbnN0IG9mZnNldFkgPSBjeSAlIGdyaWQ7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGZvciAobGV0IHggPSBvZmZzZXRYOyB4IDwgdzsgeCArPSBncmlkKSB7XG4gICAgICBjdHgubW92ZVRvKHgsIDApO1xuICAgICAgY3R4LmxpbmVUbyh4LCBoKTtcbiAgICB9XG4gICAgZm9yIChsZXQgeSA9IG9mZnNldFk7IHkgPCBoOyB5ICs9IGdyaWQpIHtcbiAgICAgIGN0eC5tb3ZlVG8oMCwgeSk7XG4gICAgICBjdHgubGluZVRvKHcsIHkpO1xuICAgIH1cbiAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAvLyBPdXRlciBjYWxpYnJhdGlvbiByaW5nc1xuICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDM0LCAyMjksIDE4NCwgMC4wOSknO1xuICAgIGN0eC5zZXRMaW5lRGFzaChbNCwgMTBdKTtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4LmFyYyhjeCwgY3ksIHJhZGl1cyAqIDEuMTMsIHRpbWUgKiAwLjA2LCB0aW1lICogMC4wNiArIE1hdGguUEkgKiAyKTtcbiAgICBjdHguc3Ryb2tlKCk7XG4gICAgY3R4LnNldExpbmVEYXNoKFtdKTtcbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3RGlzaEJhc2UoY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsIHJhZGl1czogbnVtYmVyLCBzaW06IFNpbXVsYXRpb24pOiB2b2lkIHtcbiAgICAvLyBPdXRlciBhbWJpZW50IGdsb3dcbiAgICBjb25zdCBnbG93Q29sb3IgPVxuICAgICAgc2ltLmV2b2x1dGlvblRyYXBUaW1lciA+IDBcbiAgICAgICAgPyAncmdiYSgyNTUsIDc3LCAxMDksIDAuMjgpJ1xuICAgICAgICA6IHNpbS5lbnZTdGF0ZSA9PT0gJ251dHJpZW50X3N1cmdlJ1xuICAgICAgICAgID8gJ3JnYmEoMTMyLCAyMDQsIDIyLCAwLjI0KSdcbiAgICAgICAgICA6IHNpbS5lbnZTdGF0ZSA9PT0gJ3RlbXBfZHJvcCdcbiAgICAgICAgICAgID8gJ3JnYmEoNTYsIDE4OSwgMjQ4LCAwLjI4KSdcbiAgICAgICAgICAgIDogJ3JnYmEoMzQsIDIyOSwgMTg0LCAwLjIyKSc7XG5cbiAgICBjb25zdCBvdXRlckdsb3cgPSBjdHguY3JlYXRlUmFkaWFsR3JhZGllbnQoMCwgMCwgcmFkaXVzICogMC44NSwgMCwgMCwgcmFkaXVzICogMS4xOCk7XG4gICAgb3V0ZXJHbG93LmFkZENvbG9yU3RvcCgwLCBnbG93Q29sb3IpO1xuICAgIG91dGVyR2xvdy5hZGRDb2xvclN0b3AoMSwgJ3JnYmEoMCwgMCwgMCwgMCknKTtcbiAgICBjdHguZmlsbFN0eWxlID0gb3V0ZXJHbG93O1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHguYXJjKDAsIDAsIHJhZGl1cyAqIDEuMTgsIDAsIE1hdGguUEkgKiAyKTtcbiAgICBjdHguZmlsbCgpO1xuXG4gICAgLy8gSW5uZXIgZ2xvd2luZyBhZ2FyIG1lZGl1bVxuICAgIGNvbnN0IGFnYXJHcmFkID0gY3R4LmNyZWF0ZVJhZGlhbEdyYWRpZW50KDAsIC1yYWRpdXMgKiAwLjEyLCByYWRpdXMgKiAwLjA4LCAwLCAwLCByYWRpdXMpO1xuICAgIGlmIChzaW0uZW52U3RhdGUgPT09ICdudXRyaWVudF9zdXJnZScpIHtcbiAgICAgIGFnYXJHcmFkLmFkZENvbG9yU3RvcCgwLCAnIzBmMmQyNycpO1xuICAgICAgYWdhckdyYWQuYWRkQ29sb3JTdG9wKDAuNjUsICcjMGIyMjFlJyk7XG4gICAgICBhZ2FyR3JhZC5hZGRDb2xvclN0b3AoMSwgJyMwNzE3MTcnKTtcbiAgICB9IGVsc2UgaWYgKHNpbS5lbnZTdGF0ZSA9PT0gJ3RlbXBfZHJvcCcpIHtcbiAgICAgIGFnYXJHcmFkLmFkZENvbG9yU3RvcCgwLCAnIzBhMjUzYicpO1xuICAgICAgYWdhckdyYWQuYWRkQ29sb3JTdG9wKDAuNjUsICcjMDcxYjJkJyk7XG4gICAgICBhZ2FyR3JhZC5hZGRDb2xvclN0b3AoMSwgJyMwNTEyMjAnKTtcbiAgICB9IGVsc2Uge1xuICAgICAgYWdhckdyYWQuYWRkQ29sb3JTdG9wKDAsICcjMGMyNDM0Jyk7XG4gICAgICBhZ2FyR3JhZC5hZGRDb2xvclN0b3AoMC42OCwgJyMwODE5MjcnKTtcbiAgICAgIGFnYXJHcmFkLmFkZENvbG9yU3RvcCgxLCAnIzA1MTExYicpO1xuICAgIH1cblxuICAgIGN0eC5maWxsU3R5bGUgPSBhZ2FyR3JhZDtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4LmFyYygwLCAwLCByYWRpdXMsIDAsIE1hdGguUEkgKiAyKTtcbiAgICBjdHguZmlsbCgpO1xuXG4gICAgLy8gU3VidGxlIGNvbmNlbnRyaWMgYWdhciByaW5nc1xuICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDU2LCAxODksIDI0OCwgMC4wOCknO1xuICAgIGN0eC5saW5lV2lkdGggPSAxO1xuICAgIGZvciAoY29uc3QgZnJhYyBvZiBbMC4zMiwgMC42NF0pIHtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMoMCwgMCwgcmFkaXVzICogZnJhYywgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZHJhd1NlY3RvcnMoY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsIHJhZGl1czogbnVtYmVyLCBzaW06IFNpbXVsYXRpb24pOiB2b2lkIHtcbiAgICBmb3IgKGNvbnN0IHMgb2Ygc2ltLnNlY3RvcnMpIHtcbiAgICAgIC8vIEhvdmVyIGhpZ2hsaWdodFxuICAgICAgaWYgKHMuaG92ZXJBbW91bnQgPiAwLjAyICYmIHNpbS5zY3JlZW4gPT09ICdwbGF5aW5nJykge1xuICAgICAgICBjdHguZmlsbFN0eWxlID0gYHJnYmEoNTYsIDE4OSwgMjQ4LCAkezAuMDggKiBzLmhvdmVyQW1vdW50fSlgO1xuICAgICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICAgIGN0eC5tb3ZlVG8oMCwgMCk7XG4gICAgICAgIGN0eC5hcmMoMCwgMCwgcmFkaXVzICogMC45Niwgcy5zdGFydEFuZ2xlLCBzLmVuZEFuZ2xlKTtcbiAgICAgICAgY3R4LmNsb3NlUGF0aCgpO1xuICAgICAgICBjdHguZmlsbCgpO1xuICAgICAgfVxuXG4gICAgICAvLyBBY3RpdmUgQnVmZmVyIFNoaWVsZFxuICAgICAgaWYgKHMuYnVmZmVyVGltZXIgPiAwKSB7XG4gICAgICAgIGNvbnN0IGZyYWMgPSBNYXRoLm1pbigxLCBzLmJ1ZmZlclRpbWVyIC8gcy5idWZmZXJNYXgpO1xuICAgICAgICBjb25zdCBwdWxzZSA9IDAuODUgKyAwLjE1ICogTWF0aC5zaW4oc2ltLnRpbWUgKiA4ICsgcy5pbmRleCk7XG4gICAgICAgIGN0eC5zYXZlKCk7XG4gICAgICAgIGN0eC5maWxsU3R5bGUgPSBgcmdiYSg1MiwgMjExLCAxNTMsICR7MC4xMyAqIGZyYWMgKiBwdWxzZX0pYDtcbiAgICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgICBjdHgubW92ZVRvKDAsIDApO1xuICAgICAgICBjdHguYXJjKDAsIDAsIHJhZGl1cyAqIDAuOTUsIHMuc3RhcnRBbmdsZSwgcy5lbmRBbmdsZSk7XG4gICAgICAgIGN0eC5jbG9zZVBhdGgoKTtcbiAgICAgICAgY3R4LmZpbGwoKTtcblxuICAgICAgICAvLyBDcmlzcCBnbG93aW5nIG91dGVyIGJ1ZmZlciBiYXJyaWVyIGFyY1xuICAgICAgICBjdHguc3Ryb2tlU3R5bGUgPSBgcmdiYSgxMTAsIDIzMSwgMTgzLCAkezAuNTUgKyAwLjQgKiBmcmFjfSlgO1xuICAgICAgICBjdHgubGluZVdpZHRoID0gNC41O1xuICAgICAgICBjdHguc2hhZG93Q29sb3IgPSAnIzM0ZDM5OSc7XG4gICAgICAgIGN0eC5zaGFkb3dCbHVyID0gMTQ7XG4gICAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgICAgY3R4LmFyYygwLCAwLCByYWRpdXMgKiAwLjkyLCBzLnN0YXJ0QW5nbGUgKyAwLjA0LCBzLmVuZEFuZ2xlIC0gMC4wNCk7XG4gICAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgICAgY3R4LnJlc3RvcmUoKTtcbiAgICAgIH1cblxuICAgICAgLy8gSW1tdW5lIEZsYXJlIFRlbGVncmFwaFxuICAgICAgaWYgKHMuZmxhcmVUZWxlZ3JhcGggPiAwKSB7XG4gICAgICAgIGNvbnN0IHVyZ2VuY3kgPSAxIC0gcy5mbGFyZVRlbGVncmFwaCAvIHMuZmxhcmVUZWxlZ3JhcGhNYXg7XG4gICAgICAgIGNvbnN0IGJsaW5rID0gMC41ICsgMC41ICogTWF0aC5zaW4oc2ltLnRpbWUgKiAoMTAgKyB1cmdlbmN5ICogMTQpKTtcbiAgICAgICAgY3R4LnNhdmUoKTtcbiAgICAgICAgY3R4LmZpbGxTdHlsZSA9IGByZ2JhKDI1NSwgNzcsIDEwOSwgJHswLjEgKyAwLjE2ICogYmxpbmt9KWA7XG4gICAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgICAgY3R4Lm1vdmVUbygwLCAwKTtcbiAgICAgICAgY3R4LmFyYygwLCAwLCByYWRpdXMgKiAwLjk2LCBzLnN0YXJ0QW5nbGUsIHMuZW5kQW5nbGUpO1xuICAgICAgICBjdHguY2xvc2VQYXRoKCk7XG4gICAgICAgIGN0eC5maWxsKCk7XG5cbiAgICAgICAgY3R4LnN0cm9rZVN0eWxlID0gYHJnYmEoMjU1LCA3NywgMTA5LCAkezAuNTUgKyAwLjQ1ICogYmxpbmt9KWA7XG4gICAgICAgIGN0eC5saW5lV2lkdGggPSA0O1xuICAgICAgICBjdHguc2V0TGluZURhc2goWzgsIDZdKTtcbiAgICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgICBjdHguYXJjKDAsIDAsIHJhZGl1cyAqIDAuOTUsIHMuc3RhcnRBbmdsZSArIDAuMDMsIHMuZW5kQW5nbGUgLSAwLjAzKTtcbiAgICAgICAgY3R4LnN0cm9rZSgpO1xuICAgICAgICBjdHguc2V0TGluZURhc2goW10pO1xuICAgICAgICBjdHgucmVzdG9yZSgpO1xuICAgICAgfVxuXG4gICAgICAvLyBBY3RpdmUgV2hpdGUgQmxvb2QgQ2VsbCBXYXZlIHN3ZWVwaW5nIGlud2FyZCFcbiAgICAgIGlmIChzLmZsYXJlQWN0aXZlKSB7XG4gICAgICAgIHRoaXMuZHJhd0ltbXVuZVdhdmUoY3R4LCByYWRpdXMsIHMsIHNpbS50aW1lKTtcbiAgICAgIH1cblxuICAgICAgLy8gU2VjdG9yIGRpdmlkZXIgcmFkaWFsIGxpbmVcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDU2LCAxODksIDI0OCwgMC4xNiknO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDE7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHgubW92ZVRvKDAsIDApO1xuICAgICAgY3R4LmxpbmVUbyhNYXRoLmNvcyhzLnN0YXJ0QW5nbGUpICogcmFkaXVzLCBNYXRoLnNpbihzLnN0YXJ0QW5nbGUpICogcmFkaXVzKTtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGRyYXdJbW11bmVXYXZlKGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELCByYWRpdXM6IG51bWJlciwgczogU2VjdG9yLCB0aW1lOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCB3YXZlUiA9IHJhZGl1cyAqICgwLjk4IC0gcy5mbGFyZVByb2dyZXNzICogMC44Nik7XG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHguZ2xvYmFsQ29tcG9zaXRlT3BlcmF0aW9uID0gJ2xpZ2h0ZXInO1xuXG4gICAgLy8gR2xvd2luZyBjcmltc29uLXdoaXRlIHdhdmUgZnJvbnQgYXJjXG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMjU1LCAxMDcsIDEzOSwgMC44NSknO1xuICAgIGN0eC5saW5lV2lkdGggPSA3O1xuICAgIGN0eC5zaGFkb3dDb2xvciA9ICcjZmY0ZDZkJztcbiAgICBjdHguc2hhZG93Qmx1ciA9IDE2O1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHguYXJjKDAsIDAsIE1hdGgubWF4KDgsIHdhdmVSKSwgcy5zdGFydEFuZ2xlICsgMC4wNCwgcy5lbmRBbmdsZSAtIDAuMDQpO1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIC8vIFRyYW5zbHVjZW50IFdoaXRlIEJsb29kIENlbGwgc2lsaG91ZXR0ZXMgcmlkaW5nIHRoZSB3YXZlXG4gICAgY29uc3Qgd2JjQ291bnQgPSA0O1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgd2JjQ291bnQ7IGkrKykge1xuICAgICAgY29uc3QgdCA9IChpICsgMC41KSAvIHdiY0NvdW50O1xuICAgICAgY29uc3QgYW5nID0gcy5zdGFydEFuZ2xlICsgKHMuZW5kQW5nbGUgLSBzLnN0YXJ0QW5nbGUpICogdDtcbiAgICAgIGNvbnN0IHd4ID0gTWF0aC5jb3MoYW5nKSAqIHdhdmVSO1xuICAgICAgY29uc3Qgd3kgPSBNYXRoLnNpbihhbmcpICogd2F2ZVI7XG4gICAgICBjb25zdCBjZWxsUiA9IE1hdGgubWF4KDcsIHJhZGl1cyAqIDAuMDU1KTtcblxuICAgICAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDI0OCwgMjUwLCAyNTIsIDAuODgpJztcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGNvbnN0IGxvYmVzID0gNztcbiAgICAgIGZvciAobGV0IGsgPSAwOyBrIDw9IGxvYmVzOyBrKyspIHtcbiAgICAgICAgY29uc3QgbGEgPSAoayAvIGxvYmVzKSAqIE1hdGguUEkgKiAyICsgdGltZSAqIDIuNSArIGk7XG4gICAgICAgIGNvbnN0IGxyID0gY2VsbFIgKiAoMC44MiArIDAuMjIgKiBNYXRoLnNpbihrICogMyArIHRpbWUgKiA2KSk7XG4gICAgICAgIGNvbnN0IHB4ID0gd3ggKyBNYXRoLmNvcyhsYSkgKiBscjtcbiAgICAgICAgY29uc3QgcHkgPSB3eSArIE1hdGguc2luKGxhKSAqIGxyO1xuICAgICAgICBpZiAoayA9PT0gMCkgY3R4Lm1vdmVUbyhweCwgcHkpO1xuICAgICAgICBlbHNlIGN0eC5saW5lVG8ocHgsIHB5KTtcbiAgICAgIH1cbiAgICAgIGN0eC5jbG9zZVBhdGgoKTtcbiAgICAgIGN0eC5maWxsKCk7XG5cbiAgICAgIC8vIE11bHRpLWxvYmVkIG51Y2xldXNcbiAgICAgIGN0eC5maWxsU3R5bGUgPSAncmdiYSgyNTUsIDc3LCAxMDksIDAuNzgpJztcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMod3ggLSBjZWxsUiAqIDAuMiwgd3ksIGNlbGxSICogMC4yOCwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LmFyYyh3eCArIGNlbGxSICogMC4yMiwgd3kgKyBjZWxsUiAqIDAuMTIsIGNlbGxSICogMC4yNCwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICB9XG5cbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3QWN0aXZlQ291cnNlVGludChjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCwgcmFkaXVzOiBudW1iZXIsIHNpbTogU2ltdWxhdGlvbik6IHZvaWQge1xuICAgIGNvbnN0IGFjdGl2ZSA9IHNpbS5nZXRBY3RpdmVDb3Vyc2VzKCk7XG4gICAgaWYgKGFjdGl2ZS5sZW5ndGggPT09IDApIHJldHVybjtcblxuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4Lmdsb2JhbENvbXBvc2l0ZU9wZXJhdGlvbiA9ICdsaWdodGVyJztcbiAgICBmb3IgKGNvbnN0IGlkIG9mIGFjdGl2ZSkge1xuICAgICAgY29uc3QgYyA9IHNpbS5jb3Vyc2VzW2lkXTtcbiAgICAgIGNvbnN0IHB1bHNlID0gMC4wNSArIDAuMDMgKiBNYXRoLnNpbihzaW0udGltZSAqIDUpO1xuICAgICAgY29uc3QgZ3JhZCA9IGN0eC5jcmVhdGVSYWRpYWxHcmFkaWVudCgwLCAwLCByYWRpdXMgKiAwLjEsIDAsIDAsIHJhZGl1cyk7XG4gICAgICBncmFkLmFkZENvbG9yU3RvcCgwLCAncmdiYSgwLDAsMCwwKScpO1xuICAgICAgZ3JhZC5hZGRDb2xvclN0b3AoMSwgdGhpcy5oZXhUb1JnYmEoQU5USUJJT1RJQ19DT0xPUlNbaWRdLCBwdWxzZSArIDAuMDUgKiBjLnByb2dyZXNzKSk7XG4gICAgICBjdHguZmlsbFN0eWxlID0gZ3JhZDtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMoMCwgMCwgcmFkaXVzICogMC45NiwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICB9XG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd1BsYXNtaWRSaW5ncyhjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCwgcmFkaXVzOiBudW1iZXIsIHNpbTogU2ltdWxhdGlvbik6IHZvaWQge1xuICAgIGlmIChzaW0ucGxhc21pZFJpbmdzLmxlbmd0aCA9PT0gMCkgcmV0dXJuO1xuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4Lmdsb2JhbENvbXBvc2l0ZU9wZXJhdGlvbiA9ICdsaWdodGVyJztcblxuICAgIGZvciAoY29uc3QgcmluZyBvZiBzaW0ucGxhc21pZFJpbmdzKSB7XG4gICAgICBjb25zdCBjb2xvciA9IEFOVElCSU9USUNfQ09MT1JTW3JpbmcuYW50aWJpb3RpY107XG4gICAgICBjb25zdCBweCA9IHJpbmcueCAqIHJhZGl1cztcbiAgICAgIGNvbnN0IHB5ID0gcmluZy55ICogcmFkaXVzO1xuICAgICAgY29uc3QgciA9IHJpbmcucmFkaXVzICogcmFkaXVzO1xuXG4gICAgICAvLyBFeHBhbmRpbmcgY29sb3ItY29kZWQgcGxhc21pZCB0cmFuc2ZlciByaW5nXG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSB0aGlzLmhleFRvUmdiYShjb2xvciwgcmluZy5hbHBoYSAqIDAuOSk7XG4gICAgICBjdHgubGluZVdpZHRoID0gMi42O1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYyhweCwgcHksIHIsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5zdHJva2UoKTtcblxuICAgICAgLy8gU2Vjb25kYXJ5IGlubmVyIGVjaG8gcmluZ1xuICAgICAgaWYgKHIgPiA2KSB7XG4gICAgICAgIGN0eC5zdHJva2VTdHlsZSA9IHRoaXMuaGV4VG9SZ2JhKGNvbG9yLCByaW5nLmFscGhhICogMC40KTtcbiAgICAgICAgY3R4LmxpbmVXaWR0aCA9IDEuMjtcbiAgICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgICBjdHguYXJjKHB4LCBweSwgciAqIDAuNzIsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgICAgY3R4LnN0cm9rZSgpO1xuICAgICAgfVxuXG4gICAgICAvLyBDb25qdWdhdGlvbiBwaWx1cyBicmlkZ2UgbGluZSB0byByZWNpcGllbnRcbiAgICAgIGlmIChyaW5nLnRhcmdldFggIT09IHVuZGVmaW5lZCAmJiByaW5nLnRhcmdldFkgIT09IHVuZGVmaW5lZCAmJiByaW5nLmFscGhhID4gMC4zNSkge1xuICAgICAgICBjdHguc3Ryb2tlU3R5bGUgPSB0aGlzLmhleFRvUmdiYShjb2xvciwgcmluZy5hbHBoYSAqIDAuNzUpO1xuICAgICAgICBjdHgubGluZVdpZHRoID0gMS42O1xuICAgICAgICBjdHguc2V0TGluZURhc2goWzQsIDNdKTtcbiAgICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgICBjdHgubW92ZVRvKHB4LCBweSk7XG4gICAgICAgIGN0eC5saW5lVG8ocmluZy50YXJnZXRYICogcmFkaXVzLCByaW5nLnRhcmdldFkgKiByYWRpdXMpO1xuICAgICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICAgIGN0eC5zZXRMaW5lRGFzaChbXSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd0ZsdXNoV2F2ZXMoY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsIHJhZGl1czogbnVtYmVyLCBzaW06IFNpbXVsYXRpb24pOiB2b2lkIHtcbiAgICBpZiAoc2ltLmZsdXNoV2F2ZXMubGVuZ3RoID09PSAwKSByZXR1cm47XG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHguZ2xvYmFsQ29tcG9zaXRlT3BlcmF0aW9uID0gJ2xpZ2h0ZXInO1xuICAgIGZvciAoY29uc3QgZiBvZiBzaW0uZmx1c2hXYXZlcykge1xuICAgICAgY29uc3QgYWxwaGEgPSBmLmxpZmUgLyBmLm1heExpZmU7XG4gICAgICBjb25zdCByID0gZi5yYWRpdXMgKiByYWRpdXM7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSBgcmdiYSg1MiwgMjExLCAxNTMsICR7YWxwaGEgKiAwLjg1fSlgO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDEwICogYWxwaGEgKyAyO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYygwLCAwLCByLCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAgIGN0eC5maWxsU3R5bGUgPSBgcmdiYSgzNCwgMjI5LCAxODQsICR7YWxwaGEgKiAwLjE0fSlgO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYygwLCAwLCByLCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguZmlsbCgpO1xuICAgIH1cbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3QmFjdGVyaWEoY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsIHJhZGl1czogbnVtYmVyLCBzaW06IFNpbXVsYXRpb24pOiB2b2lkIHtcbiAgICBjb25zdCBkZWVwU2NhbiA9IHNpbS51cGdyYWRlcy5kZWVwX3NjYW4gPiAwO1xuXG4gICAgZm9yIChjb25zdCBiIG9mIHNpbS5iYWN0ZXJpYSkge1xuICAgICAgY29uc3QgcHggPSBiLnggKiByYWRpdXM7XG4gICAgICBjb25zdCBweSA9IGIueSAqIHJhZGl1cztcbiAgICAgIGNvbnN0IGJyID0gTWF0aC5tYXgoNS41LCBiLnJhZGl1cyAqIHJhZGl1cyk7XG4gICAgICBjb25zdCBoZWxkID0gQU5USUJJT1RJQ19JRFMuZmlsdGVyKChpZCkgPT4gYi5yZXNpc3RhbmNlc1tpZF0pO1xuICAgICAgY29uc3QgaXNTdXBlcmJ1ZyA9IGhlbGQubGVuZ3RoID49IDI7XG5cbiAgICAgIGN0eC5zYXZlKCk7XG4gICAgICBjdHgudHJhbnNsYXRlKHB4LCBweSk7XG5cbiAgICAgIC8vIERlZXAgU2NhbiBpbW1pbmVudCBwbGFzbWlkIHN3YXAgcmV0aWNsZVxuICAgICAgaWYgKGRlZXBTY2FuICYmIGhlbGQubGVuZ3RoID4gMCAmJiBiLnBsYXNtaWRDb29sZG93biA8IDEuMSkge1xuICAgICAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSg1NiwgMTg5LCAyNDgsIDAuNjUpJztcbiAgICAgICAgY3R4LmxpbmVXaWR0aCA9IDEuMjtcbiAgICAgICAgY3R4LnNldExpbmVEYXNoKFszLCAzXSk7XG4gICAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgICAgY3R4LmFyYygwLCAwLCBiciAqIDEuOSwgc2ltLnRpbWUgKiAzLCBzaW0udGltZSAqIDMgKyBNYXRoLlBJICogMik7XG4gICAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgICAgY3R4LnNldExpbmVEYXNoKFtdKTtcbiAgICAgIH1cblxuICAgICAgLy8gUmVzaXN0YW5jZSBhdXJhIHJpbmdzIChjb2xvci1jb2RlZCBwZXIgYW50aWJpb3RpYyEpXG4gICAgICBpZiAoaGVsZC5sZW5ndGggPiAwKSB7XG4gICAgICAgIGN0eC5zYXZlKCk7XG4gICAgICAgIGN0eC5nbG9iYWxDb21wb3NpdGVPcGVyYXRpb24gPSAnbGlnaHRlcic7XG4gICAgICAgIGhlbGQuZm9yRWFjaCgoYWIsIGlkeCkgPT4ge1xuICAgICAgICAgIGNvbnN0IHJpbmdSID0gYnIgKiAoMS4zNSArIGlkeCAqIDAuMyk7XG4gICAgICAgICAgY3R4LnN0cm9rZVN0eWxlID0gdGhpcy5oZXhUb1JnYmEoQU5USUJJT1RJQ19DT0xPUlNbYWJdLCBpc1N1cGVyYnVnID8gMC45MiA6IDAuNzgpO1xuICAgICAgICAgIGN0eC5saW5lV2lkdGggPSBpc1N1cGVyYnVnID8gMi4xIDogMS43O1xuICAgICAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgICAgICBjdHguYXJjKDAsIDAsIHJpbmdSLCAwLCBNYXRoLlBJICogMik7XG4gICAgICAgICAgY3R4LnN0cm9rZSgpO1xuICAgICAgICB9KTtcblxuICAgICAgICAvLyBTdXBlcmJ1ZyBwdWxzaW5nIG91dGVyIHdhcm5pbmcgZ2xvd1xuICAgICAgICBpZiAoaXNTdXBlcmJ1Zykge1xuICAgICAgICAgIGNvbnN0IHB1bHNlID0gMC42NSArIDAuMzUgKiBNYXRoLnNpbihzaW0udGltZSAqIDkgKyBiLmlkKTtcbiAgICAgICAgICBjdHguZmlsbFN0eWxlID0gYHJnYmEoMjU1LCA0NiwgMTQ3LCAkezAuMTggKiBwdWxzZX0pYDtcbiAgICAgICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICAgICAgY3R4LmFyYygwLCAwLCBiciAqIDEuODUsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgICAgICBjdHguZmlsbCgpO1xuICAgICAgICB9XG4gICAgICAgIGN0eC5yZXN0b3JlKCk7XG4gICAgICB9XG5cbiAgICAgIC8vIENlbGwgYm9keSByb3RhdGVkIGJ5IGFuZ2xlXG4gICAgICBjdHgucm90YXRlKGIuYW5nbGUpO1xuXG4gICAgICBjb25zdCBjb3JlRmlsbCA9XG4gICAgICAgIGhlbGQubGVuZ3RoID09PSAwXG4gICAgICAgICAgPyAnIzIyZTViOCdcbiAgICAgICAgICA6IGhlbGQubGVuZ3RoID09PSAxXG4gICAgICAgICAgICA/IEFOVElCSU9USUNfQ09MT1JTW2hlbGRbMF1dXG4gICAgICAgICAgICA6ICcjZmY0ZDZkJztcblxuICAgICAgY29uc3QgYm9keUFscGhhID0gYi5zdHVuVGltZXIgPiAwID8gMC41NSA6IDAuOTQ7XG4gICAgICBjb25zdCBoaXRQdWxzZSA9IGIuZGFtYWdlRmxhc2ggPiAwID8gMC40NSArIDAuNTUgKiBNYXRoLnNpbihzaW0udGltZSAqIDI4ICsgYi5pZCkgOiAwO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9IHRoaXMuaGV4VG9SZ2JhKGNvcmVGaWxsLCBib2R5QWxwaGEgKiAoMC40MiArIGhpdFB1bHNlICogMC4yKSk7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPVxuICAgICAgICBoaXRQdWxzZSA+IDAuNzIgPyAncmdiYSgyNTUsIDI1NSwgMjU1LCAwLjkyKScgOiB0aGlzLmhleFRvUmdiYShjb3JlRmlsbCwgYm9keUFscGhhKTtcbiAgICAgIGN0eC5saW5lV2lkdGggPSBoaXRQdWxzZSA+IDAuNzIgPyAyLjIgOiAxLjg7XG5cbiAgICAgIHRoaXMuZHJhd0NlbGxTaGFwZShjdHgsIGIsIGJyKTtcblxuICAgICAgLy8gSW50ZXJuYWwgZ2xvd2luZyBwbGFzbWlkIG1pbmktcmluZ3MgaW5zaWRlIHRoZSBjZWxsXG4gICAgICBpZiAoaGVsZC5sZW5ndGggPiAwKSB7XG4gICAgICAgIGhlbGQuZm9yRWFjaCgoYWIsIGlkeCkgPT4ge1xuICAgICAgICAgIGNvbnN0IG94ID0gKGlkeCAtIChoZWxkLmxlbmd0aCAtIDEpICogMC41KSAqIGJyICogMC41NTtcbiAgICAgICAgICBjdHguc3Ryb2tlU3R5bGUgPSBBTlRJQklPVElDX0NPTE9SU1thYl07XG4gICAgICAgICAgY3R4LmxpbmVXaWR0aCA9IDEuNTtcbiAgICAgICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICAgICAgY3R4LmFyYyhveCwgMCwgTWF0aC5tYXgoMiwgYnIgKiAwLjI1KSwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgICAgfSk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICAvLyBTdXNjZXB0aWJsZSBudWNsZW9pZCBkb3RcbiAgICAgICAgY3R4LmZpbGxTdHlsZSA9ICcjYTdmM2QwJztcbiAgICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgICBjdHguYXJjKDAsIDAsIE1hdGgubWF4KDEuOCwgYnIgKiAwLjI0KSwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgICBjdHguZmlsbCgpO1xuICAgICAgfVxuXG4gICAgICBjdHgucmVzdG9yZSgpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZHJhd0NlbGxTaGFwZShjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCwgYjogQmFjdGVyaXVtLCBicjogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKGIuc2hhcGUgPT09ICdiYWNpbGx1cycpIHtcbiAgICAgIGNvbnN0IGxlbiA9IGJyICogMS4zNTtcbiAgICAgIGNvbnN0IHJhZCA9IGJyICogMC42MjtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5tb3ZlVG8oLWxlbiAqIDAuNSwgLXJhZCk7XG4gICAgICBjdHgubGluZVRvKGxlbiAqIDAuNSwgLXJhZCk7XG4gICAgICBjdHguYXJjKGxlbiAqIDAuNSwgMCwgcmFkLCAtTWF0aC5QSSAvIDIsIE1hdGguUEkgLyAyKTtcbiAgICAgIGN0eC5saW5lVG8oLWxlbiAqIDAuNSwgcmFkKTtcbiAgICAgIGN0eC5hcmMoLWxlbiAqIDAuNSwgMCwgcmFkLCBNYXRoLlBJIC8gMiwgLU1hdGguUEkgLyAyKTtcbiAgICAgIGN0eC5jbG9zZVBhdGgoKTtcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgfSBlbHNlIGlmIChiLnNoYXBlID09PSAnZGlwbG9jb2NjdXMnKSB7XG4gICAgICBjb25zdCByID0gYnIgKiAwLjY1O1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYygtciAqIDAuNjgsIDAsIHIsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5hcmMociAqIDAuNjgsIDAsIHIsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgfSBlbHNlIHtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMoMCwgMCwgYnIgKiAwLjg2LCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguZmlsbCgpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZHJhd1BoYWdlcyhjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCwgcmFkaXVzOiBudW1iZXIsIHNpbTogU2ltdWxhdGlvbik6IHZvaWQge1xuICAgIGlmIChzaW0ucGhhZ2VzLmxlbmd0aCA9PT0gMCkgcmV0dXJuO1xuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4Lmdsb2JhbENvbXBvc2l0ZU9wZXJhdGlvbiA9ICdsaWdodGVyJztcblxuICAgIGZvciAoY29uc3QgcCBvZiBzaW0ucGhhZ2VzKSB7XG4gICAgICBjb25zdCBweCA9IHAueCAqIHJhZGl1cztcbiAgICAgIGNvbnN0IHB5ID0gcC55ICogcmFkaXVzO1xuICAgICAgY29uc3QgcyA9IE1hdGgubWF4KDUuNSwgcmFkaXVzICogMC4wMjgpO1xuXG4gICAgICBjdHguc2F2ZSgpO1xuICAgICAgY3R4LnRyYW5zbGF0ZShweCwgcHkpO1xuICAgICAgY3R4LnJvdGF0ZShwLmFuZ2xlICsgTWF0aC5QSSAvIDIpO1xuXG4gICAgICAvLyBUNCBCYWN0ZXJpb3BoYWdlIHZlY3RvciBzaWxob3VldHRlXG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSAnIzM4YmRmOCc7XG4gICAgICBjdHguZmlsbFN0eWxlID0gJ3JnYmEoNTYsIDE4OSwgMjQ4LCAwLjM1KSc7XG4gICAgICBjdHgubGluZVdpZHRoID0gMS42O1xuXG4gICAgICAvLyBIZXhhZ29uYWwgY2Fwc2lkIGhlYWRcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgNjsgaSsrKSB7XG4gICAgICAgIGNvbnN0IGEgPSAoaSAvIDYpICogTWF0aC5QSSAqIDIgLSBNYXRoLlBJIC8gMjtcbiAgICAgICAgY29uc3QgaHggPSBNYXRoLmNvcyhhKSAqIHMgKiAwLjcyO1xuICAgICAgICBjb25zdCBoeSA9IC1zICogMC41NSArIE1hdGguc2luKGEpICogcyAqIDAuNzI7XG4gICAgICAgIGlmIChpID09PSAwKSBjdHgubW92ZVRvKGh4LCBoeSk7XG4gICAgICAgIGVsc2UgY3R4LmxpbmVUbyhoeCwgaHkpO1xuICAgICAgfVxuICAgICAgY3R4LmNsb3NlUGF0aCgpO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICAgIGN0eC5zdHJva2UoKTtcblxuICAgICAgLy8gVGFpbCBzaGVhdGggKyBsZWdzXG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHgubW92ZVRvKDAsIHMgKiAwLjE1KTtcbiAgICAgIGN0eC5saW5lVG8oMCwgcyAqIDAuOTUpO1xuICAgICAgY3R4Lm1vdmVUbygwLCBzICogMC44NSk7XG4gICAgICBjdHgubGluZVRvKC1zICogMC43NSwgcyAqIDEuMyk7XG4gICAgICBjdHgubW92ZVRvKDAsIHMgKiAwLjg1KTtcbiAgICAgIGN0eC5saW5lVG8ocyAqIDAuNzUsIHMgKiAxLjMpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgICBjdHgucmVzdG9yZSgpO1xuICAgIH1cblxuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdQYXJ0aWNsZXMoY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsIHJhZGl1czogbnVtYmVyLCBzaW06IFNpbXVsYXRpb24pOiB2b2lkIHtcbiAgICBpZiAoc2ltLnBhcnRpY2xlcy5sZW5ndGggPT09IDApIHJldHVybjtcbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC5nbG9iYWxDb21wb3NpdGVPcGVyYXRpb24gPSAnbGlnaHRlcic7XG4gICAgZm9yIChjb25zdCBwIG9mIHNpbS5wYXJ0aWNsZXMpIHtcbiAgICAgIGNvbnN0IGFscGhhID0gTWF0aC5tYXgoMCwgcC5saWZlIC8gcC5tYXhMaWZlKTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSB0aGlzLmhleFRvUmdiYShwLmNvbG9yLCBhbHBoYSk7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKHAueCAqIHJhZGl1cywgcC55ICogcmFkaXVzLCBNYXRoLm1heCgxLjUsIHAucmFkaXVzICogcmFkaXVzKSwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICB9XG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd1Nob2Nrd2F2ZXMoY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsIHJhZGl1czogbnVtYmVyLCBzaW06IFNpbXVsYXRpb24pOiB2b2lkIHtcbiAgICBpZiAoc2ltLnNob2Nrd2F2ZXMubGVuZ3RoID09PSAwKSByZXR1cm47XG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHguZ2xvYmFsQ29tcG9zaXRlT3BlcmF0aW9uID0gJ2xpZ2h0ZXInO1xuICAgIGZvciAoY29uc3QgdyBvZiBzaW0uc2hvY2t3YXZlcykge1xuICAgICAgY29uc3QgcyA9IHNpbS5zZWN0b3JzW3cuc2VjdG9ySW5kZXhdO1xuICAgICAgY29uc3QgYWxwaGEgPSBNYXRoLm1heCgwLCB3LmxpZmUgLyB3Lm1heExpZmUpO1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gdGhpcy5oZXhUb1JnYmEody5jb2xvciwgYWxwaGEpO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IHcud2lkdGggKiBhbHBoYSArIDEuNTtcbiAgICAgIGN0eC5zaGFkb3dDb2xvciA9IHcuY29sb3I7XG4gICAgICBjdHguc2hhZG93Qmx1ciA9IDE4O1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYygwLCAwLCBNYXRoLm1heCg2LCB3LnJhZGl1cyAqIHJhZGl1cyksIHMuc3RhcnRBbmdsZSwgcy5lbmRBbmdsZSk7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgfVxuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdEaXNoUmltKGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELCByYWRpdXM6IG51bWJlciwgc2ltOiBTaW11bGF0aW9uKTogdm9pZCB7XG4gICAgLy8gR2xhc3Mgb3V0ZXIgcmltXG4gICAgY29uc3QgcmltQ29sb3IgPVxuICAgICAgc2ltLmV2b2x1dGlvblRyYXBUaW1lciA+IDBcbiAgICAgICAgPyAncmdiYSgyNTUsIDc3LCAxMDksIDAuOCknXG4gICAgICAgIDogc2ltLmVudlN0YXRlID09PSAndGVtcF9kcm9wJ1xuICAgICAgICAgID8gJ3JnYmEoMTI1LCAyMTEsIDI1MiwgMC44KSdcbiAgICAgICAgICA6ICdyZ2JhKDU2LCAxODksIDI0OCwgMC42MiknO1xuXG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSByaW1Db2xvcjtcbiAgICBjdHgubGluZVdpZHRoID0gMy41O1xuICAgIGN0eC5zaGFkb3dDb2xvciA9IHJpbUNvbG9yO1xuICAgIGN0eC5zaGFkb3dCbHVyID0gMTQ7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5hcmMoMCwgMCwgcmFkaXVzLCAwLCBNYXRoLlBJICogMik7XG4gICAgY3R4LnN0cm9rZSgpO1xuICAgIGN0eC5yZXN0b3JlKCk7XG5cbiAgICAvLyBJbm5lciBnbGFzcyBiZXZlbCBoaWdobGlnaHRcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSgyMjQsIDI0MiwgMjU0LCAwLjI1KSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDEuNTtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4LmFyYygwLCAwLCByYWRpdXMgKiAwLjk3LCAtTWF0aC5QSSAqIDAuODUsIC1NYXRoLlBJICogMC4yKTtcbiAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAvLyBTZWN0b3IgbGFiZWxzIGFyb3VuZCBwZXJpbWV0ZXIgKFMxLi5TNilcbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC5mb250ID0gYDcwMCAke01hdGgubWF4KDExLCBNYXRoLnJvdW5kKHJhZGl1cyAqIDAuMDU1KSl9cHggXCJTcGFjZSBNb25vXCIsIG1vbm9zcGFjZWA7XG4gICAgY3R4LnRleHRBbGlnbiA9ICdjZW50ZXInO1xuICAgIGN0eC50ZXh0QmFzZWxpbmUgPSAnbWlkZGxlJztcblxuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgU0VDVE9SX0NPVU5UOyBpKyspIHtcbiAgICAgIGNvbnN0IHMgPSBzaW0uc2VjdG9yc1tpXTtcbiAgICAgIGNvbnN0IG1pZCA9IChzLnN0YXJ0QW5nbGUgKyBzLmVuZEFuZ2xlKSAvIDI7XG4gICAgICBjb25zdCBseCA9IE1hdGguY29zKG1pZCkgKiAocmFkaXVzICsgMTcpO1xuICAgICAgY29uc3QgbHkgPSBNYXRoLnNpbihtaWQpICogKHJhZGl1cyArIDE3KTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPVxuICAgICAgICBzLmZsYXJlVGVsZWdyYXBoID4gMCB8fCBzLmZsYXJlQWN0aXZlXG4gICAgICAgICAgPyAnI2ZmNGQ2ZCdcbiAgICAgICAgICA6IHMuYnVmZmVyVGltZXIgPiAwXG4gICAgICAgICAgICA/ICcjMzRkMzk5J1xuICAgICAgICAgICAgOiAncmdiYSgxMzgsIDE4MCwgMjA4LCAwLjgyKSc7XG4gICAgICBjdHguZmlsbFRleHQoYFMke2kgKyAxfWAsIGx4LCBseSk7XG4gICAgfVxuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdGbG9hdGluZ1RleHRzKGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELCByYWRpdXM6IG51bWJlciwgc2ltOiBTaW11bGF0aW9uKTogdm9pZCB7XG4gICAgaWYgKHNpbS5mbG9hdGluZ1RleHRzLmxlbmd0aCA9PT0gMCkgcmV0dXJuO1xuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LmZvbnQgPSBgNzAwICR7TWF0aC5tYXgoMTIsIE1hdGgucm91bmQocmFkaXVzICogMC4wNikpfXB4IFwiQ2hha3JhIFBldGNoXCIsIHNhbnMtc2VyaWZgO1xuICAgIGN0eC50ZXh0QWxpZ24gPSAnY2VudGVyJztcbiAgICBjdHgudGV4dEJhc2VsaW5lID0gJ21pZGRsZSc7XG5cbiAgICBmb3IgKGNvbnN0IGZ0IG9mIHNpbS5mbG9hdGluZ1RleHRzKSB7XG4gICAgICBjb25zdCBhbHBoYSA9IE1hdGgubWluKDEsIChmdC5saWZlIC8gZnQubWF4TGlmZSkgKiAxLjQpO1xuICAgICAgY29uc3QgeCA9IGZ0LnggKiByYWRpdXM7XG4gICAgICBjb25zdCB5ID0gZnQueSAqIHJhZGl1cztcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBgcmdiYSgzLCA4LCAxNiwgJHthbHBoYSAqIDAuNzh9KWA7XG4gICAgICBjdHguZmlsbFRleHQoZnQudGV4dCwgeCArIDEsIHkgKyAxLjUpO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9IHRoaXMuaGV4VG9SZ2JhKGZ0LmNvbG9yLCBhbHBoYSk7XG4gICAgICBjdHguZmlsbFRleHQoZnQudGV4dCwgeCwgeSk7XG4gICAgfVxuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIGhleFRvUmdiYShoZXg6IHN0cmluZywgYWxwaGE6IG51bWJlcik6IHN0cmluZyB7XG4gICAgY29uc3QgY2xlYW4gPSBoZXgucmVwbGFjZSgnIycsICcnKTtcbiAgICBpZiAoY2xlYW4ubGVuZ3RoICE9PSA2KSByZXR1cm4gaGV4O1xuICAgIGNvbnN0IHIgPSBwYXJzZUludChjbGVhbi5zbGljZSgwLCAyKSwgMTYpO1xuICAgIGNvbnN0IGcgPSBwYXJzZUludChjbGVhbi5zbGljZSgyLCA0KSwgMTYpO1xuICAgIGNvbnN0IGIgPSBwYXJzZUludChjbGVhbi5zbGljZSg0LCA2KSwgMTYpO1xuICAgIHJldHVybiBgcmdiYSgke3J9LCAke2d9LCAke2J9LCAke01hdGgubWF4KDAsIE1hdGgubWluKDEsIGFscGhhKSl9KWA7XG4gIH1cbn1cbiIsICJpbXBvcnQgeyBBTlRJQklPVElDX0lEUywgdHlwZSBBbnRpYmlvdGljSWQsIHR5cGUgVXBncmFkZUlkIH0gZnJvbSAnLi90eXBlcyc7XG5pbXBvcnQgdHlwZSB7IFNpbXVsYXRpb24gfSBmcm9tICcuL3NpbXVsYXRpb24nO1xuXG5leHBvcnQgaW50ZXJmYWNlIFVJQ2FsbGJhY2tzIHtcbiAgb25TdGFydDogKCkgPT4gdm9pZDtcbiAgb25SZXN0YXJ0OiAoKSA9PiB2b2lkO1xuICBvblRvZ2dsZUFudGliaW90aWM6IChpZDogQW50aWJpb3RpY0lkKSA9PiB2b2lkO1xuICBvbkRlcGxveVBoYWdlczogKCkgPT4gdm9pZDtcbiAgb25EZXBsb3lGbHVzaDogKCkgPT4gdm9pZDtcbiAgb25Ub2dnbGVNdXRlOiAoKSA9PiBib29sZWFuO1xuICBvblRvZ2dsZVBhdXNlOiAoKSA9PiB2b2lkO1xuICBvbkNob29zZVVwZ3JhZGU6IChpZDogVXBncmFkZUlkKSA9PiB2b2lkO1xufVxuXG5leHBvcnQgY2xhc3MgVUlDb250cm9sbGVyIHtcbiAgcHJpdmF0ZSBoZWFsdGhWYWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWhlYWx0aC12YWwnKSE7XG4gIHByaXZhdGUgaGVhbHRoQmFyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1oZWFsdGgtYmFyJykhO1xuICBwcml2YXRlIHJlc2lzdFZhbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtcmVzaXN0LXZhbCcpITtcbiAgcHJpdmF0ZSByZXNpc3RCYXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXJlc2lzdC1iYXInKSE7XG4gIHByaXZhdGUgY3JlZGl0c1ZhbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtY3JlZGl0cy12YWwnKSE7XG4gIHByaXZhdGUgcm91bmRWYWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXJvdW5kLXZhbCcpITtcbiAgcHJpdmF0ZSB0aW1lclZhbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtdGltZXItdmFsJykhO1xuICBwcml2YXRlIGVudkNoaXAgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWVudi1jaGlwJykhO1xuICBwcml2YXRlIGFsZXJ0QmFubmVyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1hbGVydC1iYW5uZXInKSE7XG4gIHByaXZhdGUgc2NvcmVWYWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXNjb3JlLXZhbCcpITtcbiAgcHJpdmF0ZSB0aXBTdHJpcCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtdGlwLXN0cmlwJykhO1xuXG4gIHByaXZhdGUgYnRuTXV0ZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tbXV0ZScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGJ0blBhdXNlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1wYXVzZScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGJ0blN0YXJ0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1zdGFydCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGJ0blJlc3RhcnQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXJlc3RhcnQnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5QaGFnZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tcGhhZ2UnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5GbHVzaCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tZmx1c2gnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcblxuICBwcml2YXRlIGh1ZExheWVyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1sYXllcicpITtcbiAgcHJpdmF0ZSBvdmVybGF5VGl0bGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnb3ZlcmxheS10aXRsZScpITtcbiAgcHJpdmF0ZSBvdmVybGF5VXBncmFkZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdvdmVybGF5LXVwZ3JhZGUnKSE7XG4gIHByaXZhdGUgb3ZlcmxheUVuZCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdvdmVybGF5LWVuZCcpITtcblxuICBwcml2YXRlIHVwZ3JhZGVCYWRnZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd1cGdyYWRlLWJhZGdlJykhO1xuICBwcml2YXRlIHVwZ3JhZGVTdW1tYXJ5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3VwZ3JhZGUtc3VtbWFyeScpITtcbiAgcHJpdmF0ZSB1cGdyYWRlR3JpZCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd1cGdyYWRlLWdyaWQnKSE7XG5cbiAgcHJpdmF0ZSBlbmRCYWRnZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdlbmQtYmFkZ2UnKSE7XG4gIHByaXZhdGUgZW5kVGl0bGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZW5kLXRpdGxlJykhO1xuICBwcml2YXRlIGVuZERlc2MgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZW5kLWRlc2MnKSE7XG4gIHByaXZhdGUgZW5kU2NvcmUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZW5kLXNjb3JlJykhO1xuICBwcml2YXRlIGVuZEJlc3QgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZW5kLWJlc3QnKSE7XG4gIHByaXZhdGUgZW5kUm91bmQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZW5kLXJvdW5kJykhO1xuICBwcml2YXRlIGVuZFJlc2lzdCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdlbmQtcmVzaXN0JykhO1xuXG4gIHByaXZhdGUgYWJCdXR0b25zOiBSZWNvcmQ8QW50aWJpb3RpY0lkLCBIVE1MQnV0dG9uRWxlbWVudD47XG4gIHByaXZhdGUgYWJTdGF0dXM6IFJlY29yZDxBbnRpYmlvdGljSWQsIEhUTUxFbGVtZW50PjtcbiAgcHJpdmF0ZSBhYlBjdDogUmVjb3JkPEFudGliaW90aWNJZCwgSFRNTEVsZW1lbnQ+O1xuICBwcml2YXRlIGFiUHJvZzogUmVjb3JkPEFudGliaW90aWNJZCwgSFRNTEVsZW1lbnQ+O1xuICBwcml2YXRlIHBoYWdlUHJvZyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdwcm9nLXBoYWdlJykhO1xuICBwcml2YXRlIGZsdXNoUHJvZyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdwcm9nLWZsdXNoJykhO1xuICBwcml2YXRlIHBoYWdlU3RhdHVzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N0YXR1cy1waGFnZScpITtcbiAgcHJpdmF0ZSBmbHVzaFN0YXR1cyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdGF0dXMtZmx1c2gnKSE7XG5cbiAgcHJpdmF0ZSBjYWxsYmFja3M6IFVJQ2FsbGJhY2tzO1xuICBwcml2YXRlIGxhc3RTY3JlZW4gPSAnJztcblxuICBjb25zdHJ1Y3RvcihjYWxsYmFja3M6IFVJQ2FsbGJhY2tzKSB7XG4gICAgdGhpcy5jYWxsYmFja3MgPSBjYWxsYmFja3M7XG5cbiAgICB0aGlzLmFiQnV0dG9ucyA9IHtcbiAgICAgIGFtYmVyOiBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWFiLWFtYmVyJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQsXG4gICAgICBtYWdlbnRhOiBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWFiLW1hZ2VudGEnKSBhcyBIVE1MQnV0dG9uRWxlbWVudCxcbiAgICAgIHZpb2xldDogZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1hYi12aW9sZXQnKSBhcyBIVE1MQnV0dG9uRWxlbWVudCxcbiAgICB9O1xuICAgIHRoaXMuYWJTdGF0dXMgPSB7XG4gICAgICBhbWJlcjogZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N0YXR1cy1hbWJlcicpISxcbiAgICAgIG1hZ2VudGE6IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdGF0dXMtbWFnZW50YScpISxcbiAgICAgIHZpb2xldDogZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N0YXR1cy12aW9sZXQnKSEsXG4gICAgfTtcbiAgICB0aGlzLmFiUGN0ID0ge1xuICAgICAgYW1iZXI6IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdwY3QtYW1iZXInKSEsXG4gICAgICBtYWdlbnRhOiBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncGN0LW1hZ2VudGEnKSEsXG4gICAgICB2aW9sZXQ6IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdwY3QtdmlvbGV0JykhLFxuICAgIH07XG4gICAgdGhpcy5hYlByb2cgPSB7XG4gICAgICBhbWJlcjogZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3Byb2ctYW1iZXInKSEsXG4gICAgICBtYWdlbnRhOiBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncHJvZy1tYWdlbnRhJykhLFxuICAgICAgdmlvbGV0OiBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncHJvZy12aW9sZXQnKSEsXG4gICAgfTtcblxuICAgIHRoaXMuYmluZEV2ZW50cygpO1xuICAgIHRoaXMuYXBwbHlEZXZpY2VDb3B5KCk7XG4gIH1cblxuICBwcml2YXRlIGFwcGx5RGV2aWNlQ29weSgpOiB2b2lkIHtcbiAgICBjb25zdCBjb2Fyc2UgPSB3aW5kb3cubWF0Y2hNZWRpYT8uKCcocG9pbnRlcjogY29hcnNlKScpLm1hdGNoZXM7XG4gICAgaWYgKGNvYXJzZSkge1xuICAgICAgdGhpcy50aXBTdHJpcC50ZXh0Q29udGVudCA9ICdUYXAgYW55IHNlY3RvciB0byBkZXBsb3kgYSBCdWZmZXIgU2hpZWxkIFx1MDBCNyBGaW5pc2ggY291cnNlcyB0byBhdm9pZCBFdm9sdXRpb24gVHJhcCc7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBiaW5kRXZlbnRzKCk6IHZvaWQge1xuICAgIHRoaXMuYnRuU3RhcnQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmNhbGxiYWNrcy5vblN0YXJ0KCkpO1xuICAgIHRoaXMuYnRuUmVzdGFydC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY2FsbGJhY2tzLm9uUmVzdGFydCgpKTtcbiAgICB0aGlzLmJ0blBoYWdlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5jYWxsYmFja3Mub25EZXBsb3lQaGFnZXMoKSk7XG4gICAgdGhpcy5idG5GbHVzaC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY2FsbGJhY2tzLm9uRGVwbG95Rmx1c2goKSk7XG4gICAgdGhpcy5idG5QYXVzZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY2FsbGJhY2tzLm9uVG9nZ2xlUGF1c2UoKSk7XG4gICAgdGhpcy5idG5NdXRlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgY29uc3QgbXV0ZWQgPSB0aGlzLmNhbGxiYWNrcy5vblRvZ2dsZU11dGUoKTtcbiAgICAgIHRoaXMudXBkYXRlTXV0ZUljb24obXV0ZWQpO1xuICAgIH0pO1xuXG4gICAgZm9yIChjb25zdCBpZCBvZiBBTlRJQklPVElDX0lEUykge1xuICAgICAgdGhpcy5hYkJ1dHRvbnNbaWRdLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5jYWxsYmFja3Mub25Ub2dnbGVBbnRpYmlvdGljKGlkKSk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHVwZGF0ZU11dGVJY29uKG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy5idG5NdXRlLnRleHRDb250ZW50ID0gbXV0ZWQgPyAnXHVEODNEXHVERDA3JyA6ICdcdUQ4M0RcdUREMEEnO1xuICB9XG5cbiAgcHVibGljIHN5bmMoc2ltOiBTaW11bGF0aW9uKTogdm9pZCB7XG4gICAgLy8gVml0YWxzXG4gICAgY29uc3QgaHAgPSBNYXRoLnJvdW5kKHNpbS5oZWFsdGgpO1xuICAgIHRoaXMuaGVhbHRoVmFsLnRleHRDb250ZW50ID0gYCR7aHB9JWA7XG4gICAgdGhpcy5oZWFsdGhCYXIuc3R5bGUud2lkdGggPSBgJHtocH0lYDtcbiAgICB0aGlzLmhlYWx0aEJhci5jbGFzc0xpc3QudG9nZ2xlKCdsb3cnLCBocCA8PSAzNSk7XG5cbiAgICBjb25zdCByZXNpc3QgPSBzaW0uZ2V0UmVzaXN0YW5jZVBjdCgpO1xuICAgIHRoaXMucmVzaXN0VmFsLnRleHRDb250ZW50ID0gYCR7cmVzaXN0fSVgO1xuICAgIHRoaXMucmVzaXN0QmFyLnN0eWxlLndpZHRoID0gYCR7cmVzaXN0fSVgO1xuXG4gICAgdGhpcy5jcmVkaXRzVmFsLnRleHRDb250ZW50ID0gYCR7TWF0aC5mbG9vcihzaW0uY3JlZGl0cyl9YDtcbiAgICB0aGlzLnNjb3JlVmFsLnRleHRDb250ZW50ID0gYCR7TWF0aC5mbG9vcihzaW0uc2NvcmUpfWA7XG4gICAgdGhpcy5yb3VuZFZhbC50ZXh0Q29udGVudCA9IGBSb3VuZCAke3NpbS5yb3VuZH1gO1xuXG4gICAgY29uc3Qgc2VjcyA9IE1hdGgubWF4KDAsIE1hdGguY2VpbChzaW0ucm91bmRUaW1lcikpO1xuICAgIGNvbnN0IG1tID0gU3RyaW5nKE1hdGguZmxvb3Ioc2VjcyAvIDYwKSkucGFkU3RhcnQoMiwgJzAnKTtcbiAgICBjb25zdCBzcyA9IFN0cmluZyhzZWNzICUgNjApLnBhZFN0YXJ0KDIsICcwJyk7XG4gICAgdGhpcy50aW1lclZhbC50ZXh0Q29udGVudCA9IGAke21tfToke3NzfWA7XG5cbiAgICAvLyBFbnZpcm9ubWVudCBDaGlwXG4gICAgdGhpcy5lbnZDaGlwLmNsYXNzTmFtZSA9ICdlbnYtY2hpcCc7XG4gICAgaWYgKHNpbS5lbnZTdGF0ZSA9PT0gJ251dHJpZW50X3N1cmdlJykge1xuICAgICAgdGhpcy5lbnZDaGlwLmNsYXNzTGlzdC5hZGQoJ251dHJpZW50Jyk7XG4gICAgICB0aGlzLmVudkNoaXAudGV4dENvbnRlbnQgPSAnTnV0cmllbnQgU3VyZ2UnO1xuICAgIH0gZWxzZSBpZiAoc2ltLmVudlN0YXRlID09PSAndGVtcF9kcm9wJykge1xuICAgICAgdGhpcy5lbnZDaGlwLmNsYXNzTGlzdC5hZGQoJ2NvbGQnKTtcbiAgICAgIHRoaXMuZW52Q2hpcC50ZXh0Q29udGVudCA9ICcyOFx1MDBCMEMgVGVtcCBEcm9wJztcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5lbnZDaGlwLnRleHRDb250ZW50ID0gJzM3XHUwMEIwQyBTdGFibGUnO1xuICAgIH1cblxuICAgIC8vIEFsZXJ0IEJhbm5lclxuICAgIGlmIChzaW0uYWxlcnQudGltZXIgPiAwICYmIHNpbS5hbGVydC50ZXh0KSB7XG4gICAgICB0aGlzLmFsZXJ0QmFubmVyLnRleHRDb250ZW50ID0gc2ltLmFsZXJ0LnRleHQ7XG4gICAgICB0aGlzLmFsZXJ0QmFubmVyLmNsYXNzTmFtZSA9IGBhbGVydC1iYW5uZXIgdmlzaWJsZSAke3NpbS5hbGVydC50b25lfWA7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuYWxlcnRCYW5uZXIuY2xhc3NOYW1lID0gJ2FsZXJ0LWJhbm5lcic7XG4gICAgfVxuXG4gICAgLy8gUGF1c2UgaWNvblxuICAgIHRoaXMuYnRuUGF1c2UuaW5uZXJIVE1MID1cbiAgICAgIHNpbS5zY3JlZW4gPT09ICdwYXVzZWQnXG4gICAgICAgID8gJzxzdmcgd2lkdGg9XCIxNlwiIGhlaWdodD1cIjE2XCIgdmlld0JveD1cIjAgMCAyNCAyNFwiIGZpbGw9XCJjdXJyZW50Q29sb3JcIj48cG9seWdvbiBwb2ludHM9XCI2IDQgMjAgMTIgNiAyMCA2IDRcIj48L3BvbHlnb24+PC9zdmc+J1xuICAgICAgICA6ICc8c3ZnIHdpZHRoPVwiMTZcIiBoZWlnaHQ9XCIxNlwiIHZpZXdCb3g9XCIwIDAgMjQgMjRcIiBmaWxsPVwiY3VycmVudENvbG9yXCI+PHJlY3QgeD1cIjZcIiB5PVwiNFwiIHdpZHRoPVwiNFwiIGhlaWdodD1cIjE2XCI+PC9yZWN0PjxyZWN0IHg9XCIxNFwiIHk9XCI0XCIgd2lkdGg9XCI0XCIgaGVpZ2h0PVwiMTZcIj48L3JlY3Q+PC9zdmc+JztcblxuICAgIC8vIEFudGliaW90aWMgRG9jayBCdXR0b25zXG4gICAgY29uc3Qga2V5czogUmVjb3JkPEFudGliaW90aWNJZCwgc3RyaW5nPiA9IHsgYW1iZXI6ICdbUV0nLCBtYWdlbnRhOiAnW1ddJywgdmlvbGV0OiAnW0VdJyB9O1xuICAgIGZvciAoY29uc3QgaWQgb2YgQU5USUJJT1RJQ19JRFMpIHtcbiAgICAgIGNvbnN0IGMgPSBzaW0uY291cnNlc1tpZF07XG4gICAgICBjb25zdCBidG4gPSB0aGlzLmFiQnV0dG9uc1tpZF07XG4gICAgICBidG4uY2xhc3NMaXN0LnRvZ2dsZSgnYWN0aXZlJywgYy5hY3RpdmUpO1xuICAgICAgYnRuLmRpc2FibGVkID0gc2ltLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8ICghYy5hY3RpdmUgJiYgKGMuY29vbGRvd24gPiAwIHx8IHNpbS5jcmVkaXRzIDwgYy5jb3N0KSk7XG5cbiAgICAgIGlmIChjLmFjdGl2ZSkge1xuICAgICAgICBjb25zdCBwY3QgPSBNYXRoLnJvdW5kKGMucHJvZ3Jlc3MgKiAxMDApO1xuICAgICAgICB0aGlzLmFiU3RhdHVzW2lkXS50ZXh0Q29udGVudCA9ICdTVE9QID0gVFJBUCEnO1xuICAgICAgICB0aGlzLmFiUGN0W2lkXS50ZXh0Q29udGVudCA9IGAke3BjdH0lYDtcbiAgICAgICAgdGhpcy5hYlByb2dbaWRdLnN0eWxlLndpZHRoID0gYCR7cGN0fSVgO1xuICAgICAgfSBlbHNlIGlmIChjLmNvb2xkb3duID4gMCkge1xuICAgICAgICBjb25zdCBjZFBjdCA9IE1hdGgucm91bmQoKGMuY29vbGRvd24gLyBjLm1heENvb2xkb3duKSAqIDEwMCk7XG4gICAgICAgIHRoaXMuYWJTdGF0dXNbaWRdLnRleHRDb250ZW50ID0gYENEICR7Yy5jb29sZG93bi50b0ZpeGVkKDEpfXNgO1xuICAgICAgICB0aGlzLmFiUGN0W2lkXS50ZXh0Q29udGVudCA9IGtleXNbaWRdO1xuICAgICAgICB0aGlzLmFiUHJvZ1tpZF0uc3R5bGUud2lkdGggPSBgJHtjZFBjdH0lYDtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMuYWJTdGF0dXNbaWRdLnRleHRDb250ZW50ID0gJ1N0YXJ0IENvdXJzZSc7XG4gICAgICAgIHRoaXMuYWJQY3RbaWRdLnRleHRDb250ZW50ID0ga2V5c1tpZF07XG4gICAgICAgIHRoaXMuYWJQcm9nW2lkXS5zdHlsZS53aWR0aCA9ICcwJSc7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gUGhhZ2UgJiBGbHVzaCBCdXR0b25zXG4gICAgdGhpcy5idG5QaGFnZS5kaXNhYmxlZCA9IHNpbS5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCBzaW0ucGhhZ2VDb29sZG93biA+IDAgfHwgc2ltLmNyZWRpdHMgPCAyNDtcbiAgICBpZiAoc2ltLnBoYWdlQ29vbGRvd24gPiAwKSB7XG4gICAgICB0aGlzLnBoYWdlU3RhdHVzLnRleHRDb250ZW50ID0gYENEICR7c2ltLnBoYWdlQ29vbGRvd24udG9GaXhlZCgxKX1zYDtcbiAgICAgIHRoaXMucGhhZ2VQcm9nLnN0eWxlLndpZHRoID0gYCR7TWF0aC5yb3VuZCgoc2ltLnBoYWdlQ29vbGRvd24gLyBzaW0ucGhhZ2VNYXhDb29sZG93bikgKiAxMDApfSVgO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnBoYWdlU3RhdHVzLnRleHRDb250ZW50ID0gJ0h1bnQgUmVzaXN0YW50JztcbiAgICAgIHRoaXMucGhhZ2VQcm9nLnN0eWxlLndpZHRoID0gJzAlJztcbiAgICB9XG5cbiAgICB0aGlzLmJ0bkZsdXNoLmRpc2FibGVkID0gc2ltLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHNpbS5mbHVzaENvb2xkb3duID4gMCB8fCBzaW0uY3JlZGl0cyA8IDI4O1xuICAgIGlmIChzaW0uZmx1c2hDb29sZG93biA+IDApIHtcbiAgICAgIHRoaXMuZmx1c2hTdGF0dXMudGV4dENvbnRlbnQgPSBgQ0QgJHtzaW0uZmx1c2hDb29sZG93bi50b0ZpeGVkKDEpfXNgO1xuICAgICAgdGhpcy5mbHVzaFByb2cuc3R5bGUud2lkdGggPSBgJHtNYXRoLnJvdW5kKChzaW0uZmx1c2hDb29sZG93biAvIHNpbS5mbHVzaE1heENvb2xkb3duKSAqIDEwMCl9JWA7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuZmx1c2hTdGF0dXMudGV4dENvbnRlbnQgPSAnQ2xlYXIgU3VyZmFjZSc7XG4gICAgICB0aGlzLmZsdXNoUHJvZy5zdHlsZS53aWR0aCA9ICcwJSc7XG4gICAgfVxuXG4gICAgLy8gU2NyZWVuIE92ZXJsYXkgVHJhbnNpdGlvbnNcbiAgICBpZiAodGhpcy5sYXN0U2NyZWVuICE9PSBzaW0uc2NyZWVuKSB7XG4gICAgICB0aGlzLmxhc3RTY3JlZW4gPSBzaW0uc2NyZWVuO1xuICAgICAgdGhpcy5odWRMYXllci5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCBzaW0uc2NyZWVuICE9PSAncGxheWluZycpO1xuICAgICAgdGhpcy5vdmVybGF5VGl0bGUuY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgc2ltLnNjcmVlbiAhPT0gJ3RpdGxlJyk7XG4gICAgICB0aGlzLm92ZXJsYXlVcGdyYWRlLmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsIHNpbS5zY3JlZW4gIT09ICd1cGdyYWRlJyk7XG4gICAgICB0aGlzLm92ZXJsYXlFbmQuY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgc2ltLnNjcmVlbiAhPT0gJ2dhbWVvdmVyJyAmJiBzaW0uc2NyZWVuICE9PSAncGF1c2VkJyk7XG5cbiAgICAgIGlmIChzaW0uc2NyZWVuID09PSAndXBncmFkZScpIHtcbiAgICAgICAgdGhpcy5yZW5kZXJVcGdyYWRlTW9kYWwoc2ltKTtcbiAgICAgIH0gZWxzZSBpZiAoc2ltLnNjcmVlbiA9PT0gJ2dhbWVvdmVyJykge1xuICAgICAgICB0aGlzLmVuZEJhZGdlLnRleHRDb250ZW50ID0gJ0NyaXRpY2FsIERlY2xpbmUnO1xuICAgICAgICB0aGlzLmVuZFRpdGxlLnRleHRDb250ZW50ID0gJ1N1cGVyYnVnIFRha2VvdmVyJztcbiAgICAgICAgdGhpcy5lbmREZXNjLnRleHRDb250ZW50ID1cbiAgICAgICAgICAnUmVzaXN0YW50IHBsYXNtaWRzIG92ZXJyYW4gdGhlIHBldHJpIGRpc2ggYW5kIHBhdGllbnQgdml0YWxzIGNvbGxhcHNlZC4gQ29tcGxldGUgZnVsbCBjb3Vyc2VzIGFuZCBwYWlyIHBoYWdlcyBlYXJseSEnO1xuICAgICAgICB0aGlzLmVuZFNjb3JlLnRleHRDb250ZW50ID0gYCR7TWF0aC5mbG9vcihzaW0uc2NvcmUpfWA7XG4gICAgICAgIHRoaXMuZW5kQmVzdC50ZXh0Q29udGVudCA9IGAke01hdGguZmxvb3Ioc2ltLmhpZ2hTY29yZSl9YDtcbiAgICAgICAgdGhpcy5lbmRSb3VuZC50ZXh0Q29udGVudCA9IGAke3NpbS5yb3VuZH1gO1xuICAgICAgICB0aGlzLmVuZFJlc2lzdC50ZXh0Q29udGVudCA9IGAke3NpbS5wZWFrUmVzaXN0YW5jZVBjdH0lYDtcbiAgICAgICAgdGhpcy5idG5SZXN0YXJ0LnRleHRDb250ZW50ID0gJ1JldHJ5IENvbnRhaW5tZW50JztcbiAgICAgIH0gZWxzZSBpZiAoc2ltLnNjcmVlbiA9PT0gJ3BhdXNlZCcpIHtcbiAgICAgICAgdGhpcy5lbmRCYWRnZS50ZXh0Q29udGVudCA9ICdTaW11bGF0aW9uIFBhdXNlZCc7XG4gICAgICAgIHRoaXMuZW5kVGl0bGUudGV4dENvbnRlbnQgPSAnQ29udGFpbm1lbnQgSG9sZCc7XG4gICAgICAgIHRoaXMuZW5kRGVzYy50ZXh0Q29udGVudCA9ICdQZXRyaSBkaXNoIHNpbXVsYXRpb24gaXMgcGF1c2VkLiBSZXN1bWUgd2hlbiByZWFkeSB0byBjb250aW51ZSB0cmVhdG1lbnQuJztcbiAgICAgICAgdGhpcy5lbmRTY29yZS50ZXh0Q29udGVudCA9IGAke01hdGguZmxvb3Ioc2ltLnNjb3JlKX1gO1xuICAgICAgICB0aGlzLmVuZEJlc3QudGV4dENvbnRlbnQgPSBgJHtNYXRoLmZsb29yKHNpbS5oaWdoU2NvcmUpfWA7XG4gICAgICAgIHRoaXMuZW5kUm91bmQudGV4dENvbnRlbnQgPSBgJHtzaW0ucm91bmR9YDtcbiAgICAgICAgdGhpcy5lbmRSZXNpc3QudGV4dENvbnRlbnQgPSBgJHtzaW0ucGVha1Jlc2lzdGFuY2VQY3R9JWA7XG4gICAgICAgIHRoaXMuYnRuUmVzdGFydC50ZXh0Q29udGVudCA9ICdSZXN1bWUgQ29udGFpbm1lbnQnO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyVXBncmFkZU1vZGFsKHNpbTogU2ltdWxhdGlvbik6IHZvaWQge1xuICAgIGNvbnN0IGVyYWRpY2F0ZWQgPSBzaW0uYmFjdGVyaWEubGVuZ3RoID09PSAwO1xuICAgIHRoaXMudXBncmFkZUJhZGdlLnRleHRDb250ZW50ID0gZXJhZGljYXRlZFxuICAgICAgPyBgUm91bmQgJHtzaW0ucm91bmR9IFx1MDBCNyBDb2xvbnkgRXJhZGljYXRlZCFgXG4gICAgICA6IGBSb3VuZCAke3NpbS5yb3VuZH0gU3RhYmlsaXplZGA7XG4gICAgdGhpcy51cGdyYWRlU3VtbWFyeS50ZXh0Q29udGVudCA9IGVyYWRpY2F0ZWRcbiAgICAgID8gYFRvdGFsIGVyYWRpY2F0aW9uIGJvbnVzIGF3YXJkZWQhIENob29zZSBhbiB1cGdyYWRlIGJlZm9yZSBSb3VuZCAke3NpbS5yb3VuZCArIDF9LmBcbiAgICAgIDogYFBhdGllbnQgc3RhYmxlIGF0ICR7TWF0aC5yb3VuZChzaW0uaGVhbHRoKX0lLiBDaG9vc2Ugb25lIGxhYiB1cGdyYWRlIGJlZm9yZSBSb3VuZCAke3NpbS5yb3VuZCArIDF9LmA7XG5cbiAgICB0aGlzLnVwZ3JhZGVHcmlkLmlubmVySFRNTCA9ICcnO1xuICAgIGZvciAoY29uc3QgdXBnIG9mIHNpbS5vZmZlcmVkVXBncmFkZXMpIHtcbiAgICAgIGNvbnN0IGxldmVsID0gc2ltLnVwZ3JhZGVzW3VwZy5pZF0gfHwgMDtcbiAgICAgIGNvbnN0IGNhcmQgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdidXR0b24nKTtcbiAgICAgIGNhcmQuY2xhc3NOYW1lID0gJ3VwZ3JhZGUtY2FyZCc7XG4gICAgICBjYXJkLmlubmVySFRNTCA9IGBcbiAgICAgICAgPGRpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwidXBncmFkZS10YWdcIj4ke3VwZy50YWd9JHtsZXZlbCA+IDAgPyBgIFx1MDBCNyBMViAke2xldmVsICsgMX1gIDogJyd9PC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cInVwZ3JhZGUtdGl0bGVcIj4ke3VwZy50aXRsZX08L2Rpdj5cbiAgICAgICAgPC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJ1cGdyYWRlLWRlc2NcIj4ke3VwZy5kZXNjcmlwdGlvbn08L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cInVwZ3JhZGUtcGlja1wiPkluc3RhbGwgVXBncmFkZSBcdTIxOTI8L2Rpdj5cbiAgICAgIGA7XG4gICAgICBjYXJkLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5jYWxsYmFja3Mub25DaG9vc2VVcGdyYWRlKHVwZy5pZCkpO1xuICAgICAgdGhpcy51cGdyYWRlR3JpZC5hcHBlbmRDaGlsZChjYXJkKTtcbiAgICB9XG4gIH1cbn1cbiIsICJpbXBvcnQgeyBsb2FkU3RhdGUsIHNhdmVTdGF0ZSwgcmVnaXN0ZXJBdXRvU2F2ZSB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuaW1wb3J0IHsgU291bmRDb250cm9sbGVyIH0gZnJvbSAnLi9hdWRpbyc7XG5pbXBvcnQgeyBEaXNoUmVuZGVyZXIgfSBmcm9tICcuL3JlbmRlcmVyJztcbmltcG9ydCB7IFNpbXVsYXRpb24gfSBmcm9tICcuL3NpbXVsYXRpb24nO1xuaW1wb3J0IHsgVUlDb250cm9sbGVyIH0gZnJvbSAnLi91aSc7XG5pbXBvcnQgdHlwZSB7IEFudGliaW90aWNJZCwgR2FtZUhhbmRsZSwgU2F2ZURhdGEsIFVwZ3JhZGVJZCB9IGZyb20gJy4vdHlwZXMnO1xuXG5jb25zdCBERUZBVUxUX1NBVkU6IFNhdmVEYXRhID0ge1xuICBzY2hlbWFWZXJzaW9uOiAxLFxuICBoaWdoU2NvcmU6IDAsXG4gIGJlc3RSb3VuZDogMSxcbn07XG5cbmFzeW5jIGZ1bmN0aW9uIGJvb3RzdHJhcCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgLy8gV2FpdCBmb3IgbG9jYWwgT0ZMIGZvbnRzIHRvIGxvYWQgYmVmb3JlIGNhbnZhcyB0ZXh0IHJlbmRlcmluZ1xuICBpZiAoZG9jdW1lbnQuZm9udHM/LnJlYWR5KSB7XG4gICAgYXdhaXQgZG9jdW1lbnQuZm9udHMucmVhZHk7XG4gIH1cblxuICBjb25zdCBjYW52YXMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZ2FtZS1jYW52YXMnKSBhcyBIVE1MQ2FudmFzRWxlbWVudDtcbiAgY29uc3Qgc291bmQgPSBuZXcgU291bmRDb250cm9sbGVyKCk7XG4gIHZvaWQgc291bmQucHJlbG9hZCgpO1xuXG4gIGNvbnN0IHJlbmRlcmVyID0gbmV3IERpc2hSZW5kZXJlcihjYW52YXMpO1xuXG4gIGNvbnN0IHBlcnNpc3RSZWNvcmRzID0gKCkgPT4ge1xuICAgIHZvaWQgc2F2ZVN0YXRlPFNhdmVEYXRhPigncGxhc21pZF9wYW5pY19yZWNvcmRzJywge1xuICAgICAgc2NoZW1hVmVyc2lvbjogMSxcbiAgICAgIGhpZ2hTY29yZTogTWF0aC5tYXgoc2ltLmhpZ2hTY29yZSwgTWF0aC5yb3VuZChzaW0uc2NvcmUpKSxcbiAgICAgIGJlc3RSb3VuZDogTWF0aC5tYXgoc2ltLmJlc3RSb3VuZCwgc2ltLnJvdW5kKSxcbiAgICB9KTtcbiAgfTtcblxuICBsZXQgdWk6IFVJQ29udHJvbGxlcjtcblxuICBjb25zdCBzaW0gPSBuZXcgU2ltdWxhdGlvbihzb3VuZCwge1xuICAgIG9uU3RhdGVDaGFuZ2VkOiAoKSA9PiB1aT8uc3luYyhzaW0pLFxuICAgIG9uU2F2ZU1pbGVzdG9uZTogcGVyc2lzdFJlY29yZHMsXG4gIH0pO1xuXG4gIC8vIExvYWQgcGVyc2lzdGVkIGhpZ2ggc2NvcmUgc2FmZWx5XG4gIGNvbnN0IHNhdmVkID0gYXdhaXQgbG9hZFN0YXRlPFNhdmVEYXRhPigncGxhc21pZF9wYW5pY19yZWNvcmRzJywgREVGQVVMVF9TQVZFKTtcbiAgaWYgKHNhdmVkICYmIHR5cGVvZiBzYXZlZCA9PT0gJ29iamVjdCcpIHtcbiAgICBzaW0uaGlnaFNjb3JlID0gTnVtYmVyLmlzRmluaXRlKHNhdmVkLmhpZ2hTY29yZSkgPyBzYXZlZC5oaWdoU2NvcmUgOiAwO1xuICAgIHNpbS5iZXN0Um91bmQgPSBOdW1iZXIuaXNGaW5pdGUoc2F2ZWQuYmVzdFJvdW5kKSA/IHNhdmVkLmJlc3RSb3VuZCA6IDE7XG4gIH1cblxuICByZWdpc3RlckF1dG9TYXZlKFxuICAgICgpID0+ICh7XG4gICAgICBwbGFzbWlkX3BhbmljX3JlY29yZHM6IHtcbiAgICAgICAgc2NoZW1hVmVyc2lvbjogMSxcbiAgICAgICAgaGlnaFNjb3JlOiBNYXRoLm1heChzaW0uaGlnaFNjb3JlLCBNYXRoLnJvdW5kKHNpbS5zY29yZSkpLFxuICAgICAgICBiZXN0Um91bmQ6IE1hdGgubWF4KHNpbS5iZXN0Um91bmQsIHNpbS5yb3VuZCksXG4gICAgICB9LFxuICAgIH0pLFxuICAgIHsgaW50ZXJ2YWxNczogMTUwMDAgfVxuICApO1xuXG4gIGNvbnN0IHN0YXJ0T3JSZXN1bWUgPSAoKSA9PiB7XG4gICAgc291bmQudW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICBzb3VuZC5wbGF5VWlDbGljaygpO1xuICAgIGlmIChzaW0uc2NyZWVuID09PSAncGF1c2VkJykge1xuICAgICAgc2ltLnNjcmVlbiA9ICdwbGF5aW5nJztcbiAgICAgIHVpLnN5bmMoc2ltKTtcbiAgICB9IGVsc2Uge1xuICAgICAgc2ltLnN0YXJ0TmV3R2FtZSgpO1xuICAgIH1cbiAgfTtcblxuICB1aSA9IG5ldyBVSUNvbnRyb2xsZXIoe1xuICAgIG9uU3RhcnQ6ICgpID0+IHtcbiAgICAgIHNvdW5kLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICBzb3VuZC5wbGF5VWlDbGljaygpO1xuICAgICAgc2ltLnN0YXJ0TmV3R2FtZSgpO1xuICAgIH0sXG4gICAgb25SZXN0YXJ0OiBzdGFydE9yUmVzdW1lLFxuICAgIG9uVG9nZ2xlQW50aWJpb3RpYzogKGlkOiBBbnRpYmlvdGljSWQpID0+IHtcbiAgICAgIHNvdW5kLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICBzaW0udG9nZ2xlQW50aWJpb3RpYyhpZCk7XG4gICAgfSxcbiAgICBvbkRlcGxveVBoYWdlczogKCkgPT4ge1xuICAgICAgc291bmQudW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIHNpbS5kZXBsb3lQaGFnZXMoKTtcbiAgICB9LFxuICAgIG9uRGVwbG95Rmx1c2g6ICgpID0+IHtcbiAgICAgIHNvdW5kLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICBzaW0uZGVwbG95Rmx1c2goKTtcbiAgICB9LFxuICAgIG9uVG9nZ2xlTXV0ZTogKCkgPT4ge1xuICAgICAgc291bmQudW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIHJldHVybiBzb3VuZC50b2dnbGVNdXRlKCk7XG4gICAgfSxcbiAgICBvblRvZ2dsZVBhdXNlOiAoKSA9PiB7XG4gICAgICBzb3VuZC51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgc291bmQucGxheVVpQ2xpY2soKTtcbiAgICAgIGlmIChzaW0uc2NyZWVuID09PSAncGxheWluZycpIHtcbiAgICAgICAgc2ltLnNjcmVlbiA9ICdwYXVzZWQnO1xuICAgICAgICB1aS5zeW5jKHNpbSk7XG4gICAgICB9IGVsc2UgaWYgKHNpbS5zY3JlZW4gPT09ICdwYXVzZWQnKSB7XG4gICAgICAgIHNpbS5zY3JlZW4gPSAncGxheWluZyc7XG4gICAgICAgIHVpLnN5bmMoc2ltKTtcbiAgICAgIH1cbiAgICB9LFxuICAgIG9uQ2hvb3NlVXBncmFkZTogKGlkOiBVcGdyYWRlSWQpID0+IHtcbiAgICAgIHNvdW5kLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICBzaW0uY2hvb3NlVXBncmFkZShpZCk7XG4gICAgfSxcbiAgfSk7XG5cbiAgdWkudXBkYXRlTXV0ZUljb24oc291bmQuaXNNdXRlZCgpKTtcbiAgdWkuc3luYyhzaW0pO1xuXG4gIC8vIFBvaW50ZXIgaW50ZXJhY3Rpb24gb24gUGV0cmkgRGlzaCAoSG92ZXIgJiBDbGljay9UYXAgU2VjdG9yIHRvIEJ1ZmZlcilcbiAgY2FudmFzLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJtb3ZlJywgKGU6IFBvaW50ZXJFdmVudCkgPT4ge1xuICAgIGNvbnN0IHB0ID0gcmVuZGVyZXIuc2NyZWVuVG9EaXNoKGUuY2xpZW50WCwgZS5jbGllbnRZKTtcbiAgICBpZiAocHQuZGlzdCA8PSAxLjA1KSB7XG4gICAgICBzaW0uaG92ZXJlZFNlY3RvciA9IHNpbS5wb2ludFRvU2VjdG9yKHB0LngsIHB0LnkpO1xuICAgIH0gZWxzZSB7XG4gICAgICBzaW0uaG92ZXJlZFNlY3RvciA9IC0xO1xuICAgIH1cbiAgfSk7XG5cbiAgY2FudmFzLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJsZWF2ZScsICgpID0+IHtcbiAgICBzaW0uaG92ZXJlZFNlY3RvciA9IC0xO1xuICB9KTtcblxuICBjYW52YXMuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCAoZTogUG9pbnRlckV2ZW50KSA9PiB7XG4gICAgc291bmQudW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICBpZiAoc2ltLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG4gICAgY29uc3QgcHQgPSByZW5kZXJlci5zY3JlZW5Ub0Rpc2goZS5jbGllbnRYLCBlLmNsaWVudFkpO1xuICAgIGlmIChwdC5kaXN0IDw9IDEuMDgpIHtcbiAgICAgIGNvbnN0IHNlY3RvciA9IHNpbS5wb2ludFRvU2VjdG9yKHB0LngsIHB0LnkpO1xuICAgICAgc2ltLmJ1ZmZlclNlY3RvcihzZWN0b3IpO1xuICAgIH1cbiAgfSk7XG5cbiAgLy8gS2V5Ym9hcmQgc2hvcnRjdXRzXG4gIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgKGU6IEtleWJvYXJkRXZlbnQpID0+IHtcbiAgICBpZiAoZS5yZXBlYXQpIHJldHVybjtcbiAgICBjb25zdCBrZXkgPSBlLmtleS50b0xvd2VyQ2FzZSgpO1xuXG4gICAgaWYgKHNpbS5zY3JlZW4gPT09ICd0aXRsZScgJiYgKGtleSA9PT0gJ2VudGVyJyB8fCBrZXkgPT09ICcgJykpIHtcbiAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgIHNvdW5kLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICBzaW0uc3RhcnROZXdHYW1lKCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgaWYgKGtleSA9PT0gJ3AnIHx8IGtleSA9PT0gJ2VzY2FwZScpIHtcbiAgICAgIGlmIChzaW0uc2NyZWVuID09PSAncGxheWluZycpIHtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICBzaW0uc2NyZWVuID0gJ3BhdXNlZCc7XG4gICAgICAgIHVpLnN5bmMoc2ltKTtcbiAgICAgIH0gZWxzZSBpZiAoc2ltLnNjcmVlbiA9PT0gJ3BhdXNlZCcpIHtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICBzaW0uc2NyZWVuID0gJ3BsYXlpbmcnO1xuICAgICAgICB1aS5zeW5jKHNpbSk7XG4gICAgICB9XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgaWYgKHNpbS5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuXG4gICAgaWYgKGtleSA9PT0gJyAnKSB7XG4gICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICBjb25zdCBmbGFyaW5nID0gc2ltLnNlY3RvcnMuZmluZCgocykgPT4gKHMuZmxhcmVUZWxlZ3JhcGggPiAwIHx8IHMuZmxhcmVBY3RpdmUpICYmIHMuYnVmZmVyVGltZXIgPD0gMCk7XG4gICAgICBzaW0uYnVmZmVyU2VjdG9yKGZsYXJpbmcgPyBmbGFyaW5nLmluZGV4IDogc2ltLmhvdmVyZWRTZWN0b3IgPj0gMCA/IHNpbS5ob3ZlcmVkU2VjdG9yIDogc2ltLnNlbGVjdGVkU2VjdG9yKTtcbiAgICB9IGVsc2UgaWYgKGtleSA9PT0gJ3EnKSBzaW0udG9nZ2xlQW50aWJpb3RpYygnYW1iZXInKTtcbiAgICBlbHNlIGlmIChrZXkgPT09ICd3Jykgc2ltLnRvZ2dsZUFudGliaW90aWMoJ21hZ2VudGEnKTtcbiAgICBlbHNlIGlmIChrZXkgPT09ICdlJykgc2ltLnRvZ2dsZUFudGliaW90aWMoJ3Zpb2xldCcpO1xuICAgIGVsc2UgaWYgKGtleSA9PT0gJ3InKSBzaW0uZGVwbG95UGhhZ2VzKCk7XG4gICAgZWxzZSBpZiAoa2V5ID09PSAnZicpIHNpbS5kZXBsb3lGbHVzaCgpO1xuICAgIGVsc2UgaWYgKGtleSA+PSAnMScgJiYga2V5IDw9ICc2Jykge1xuICAgICAgc2ltLmJ1ZmZlclNlY3RvcihwYXJzZUludChrZXksIDEwKSAtIDEpO1xuICAgIH1cbiAgfSk7XG5cbiAgLy8gSGFyZHdhcmUgR2FtZXBhZCBwb2xsaW5nXG4gIGxldCBwcmV2QnV0dG9uczogYm9vbGVhbltdID0gW107XG4gIGNvbnN0IHBvbGxHYW1lcGFkID0gKCkgPT4ge1xuICAgIGNvbnN0IHBhZHMgPSBuYXZpZ2F0b3IuZ2V0R2FtZXBhZHM/LigpO1xuICAgIGlmICghcGFkcykgcmV0dXJuO1xuICAgIGNvbnN0IHBhZCA9IHBhZHNbMF07XG4gICAgaWYgKCFwYWQpIHJldHVybjtcblxuICAgIGNvbnN0IHByZXNzZWQgPSAoaWR4OiBudW1iZXIpID0+IEJvb2xlYW4ocGFkLmJ1dHRvbnNbaWR4XT8ucHJlc3NlZCAmJiAhcHJldkJ1dHRvbnNbaWR4XSk7XG5cbiAgICBpZiAoc2ltLnNjcmVlbiA9PT0gJ3RpdGxlJyAmJiAocHJlc3NlZCgwKSB8fCBwcmVzc2VkKDkpKSkge1xuICAgICAgc291bmQudW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIHNpbS5zdGFydE5ld0dhbWUoKTtcbiAgICB9IGVsc2UgaWYgKHNpbS5zY3JlZW4gPT09ICdwbGF5aW5nJykge1xuICAgICAgY29uc3QgYXggPSBwYWQuYXhlc1swXSB8fCAwO1xuICAgICAgY29uc3QgYXkgPSBwYWQuYXhlc1sxXSB8fCAwO1xuICAgICAgaWYgKE1hdGguaHlwb3QoYXgsIGF5KSA+IDAuNDUpIHtcbiAgICAgICAgc2ltLmhvdmVyZWRTZWN0b3IgPSBzaW0ucG9pbnRUb1NlY3RvcihheCwgYXkpO1xuICAgICAgICBzaW0uc2VsZWN0ZWRTZWN0b3IgPSBzaW0uaG92ZXJlZFNlY3RvcjtcbiAgICAgIH1cbiAgICAgIGlmIChwcmVzc2VkKDApKSBzaW0uYnVmZmVyU2VjdG9yKHNpbS5zZWxlY3RlZFNlY3Rvcik7IC8vIEEgLT4gQnVmZmVyIHNlbGVjdGVkIHNlY3RvclxuICAgICAgaWYgKHByZXNzZWQoMikpIHNpbS50b2dnbGVBbnRpYmlvdGljKCdhbWJlcicpOyAvLyBYIC0+IEFtYmVyXG4gICAgICBpZiAocHJlc3NlZCgzKSkgc2ltLnRvZ2dsZUFudGliaW90aWMoJ21hZ2VudGEnKTsgLy8gWSAtPiBNYWdlbnRhXG4gICAgICBpZiAocHJlc3NlZCgxKSkgc2ltLnRvZ2dsZUFudGliaW90aWMoJ3Zpb2xldCcpOyAvLyBCIC0+IFZpb2xldFxuICAgICAgaWYgKHByZXNzZWQoNCkpIHNpbS5kZXBsb3lQaGFnZXMoKTsgLy8gTEIgLT4gUGhhZ2VzXG4gICAgICBpZiAocHJlc3NlZCg1KSkgc2ltLmRlcGxveUZsdXNoKCk7IC8vIFJCIC0+IEZsdXNoXG4gICAgfSBlbHNlIGlmIChzaW0uc2NyZWVuID09PSAnZ2FtZW92ZXInICYmIChwcmVzc2VkKDApIHx8IHByZXNzZWQoOSkpKSB7XG4gICAgICBzaW0uc3RhcnROZXdHYW1lKCk7XG4gICAgfVxuXG4gICAgcHJldkJ1dHRvbnMgPSBwYWQuYnV0dG9ucy5tYXAoKGIpID0+IEJvb2xlYW4oYj8ucHJlc3NlZCkpO1xuICB9O1xuXG4gIC8vIFJlc2l6ZSBoYW5kbGVyXG4gIGNvbnN0IG9uUmVzaXplID0gKCkgPT4gcmVuZGVyZXIucmVzaXplKCk7XG4gIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdyZXNpemUnLCBvblJlc2l6ZSk7XG5cbiAgLy8gRXhwb3NlIHR5cGVkIHdpbmRvdy5nYW1lIGhhbmRsZSBmb3IgZGV0ZXJtaW5pc3RpYyBpbnNwZWN0aW9uICYgcGxheXRlc3RpbmdcbiAgY29uc3QgZ2FtZUhhbmRsZTogR2FtZUhhbmRsZSA9IHtcbiAgICBnZXQgc3RhdGUoKSB7XG4gICAgICByZXR1cm4ge1xuICAgICAgICBzY3JlZW46IHNpbS5zY3JlZW4sXG4gICAgICAgIHNjb3JlOiBNYXRoLmZsb29yKHNpbS5zY29yZSksXG4gICAgICAgIGxpdmVzOiBNYXRoLmNlaWwoc2ltLmhlYWx0aCAvIDM0KSxcbiAgICAgICAgaGVhbHRoOiBNYXRoLnJvdW5kKHNpbS5oZWFsdGgpLFxuICAgICAgICByZXNpc3RhbmNlUGN0OiBzaW0uZ2V0UmVzaXN0YW5jZVBjdCgpLFxuICAgICAgICByb3VuZDogc2ltLnJvdW5kLFxuICAgICAgICBjcmVkaXRzOiBNYXRoLmZsb29yKHNpbS5jcmVkaXRzKSxcbiAgICAgICAgYmFjdGVyaWFDb3VudDogc2ltLmJhY3RlcmlhLmxlbmd0aCxcbiAgICAgICAgcmVzaXN0YW50Q291bnQ6IHNpbS5nZXRSZXNpc3RhbnRDb3VudCgpLFxuICAgICAgICBlbnZTdGF0ZTogc2ltLmVudlN0YXRlLFxuICAgICAgICBhY3RpdmVDb3Vyc2VzOiBzaW0uZ2V0QWN0aXZlQ291cnNlcygpLFxuICAgICAgICBwbGF5ZXI6IHsgeDogcmVuZGVyZXIubGF5b3V0LmN4LCB5OiByZW5kZXJlci5sYXlvdXQuY3kgfSxcbiAgICAgIH07XG4gICAgfSxcbiAgICBzaW0oc2Vjb25kczogbnVtYmVyKSB7XG4gICAgICBjb25zdCBzdGVwcyA9IE1hdGgubWF4KDEsIE1hdGgucm91bmQoc2Vjb25kcyAqIDYwKSk7XG4gICAgICBjb25zdCBkdCA9IHNlY29uZHMgLyBzdGVwcztcbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgc3RlcHM7IGkrKykge1xuICAgICAgICBzaW0uc3RlcChkdCk7XG4gICAgICB9XG4gICAgICByZW5kZXJlci5yZW5kZXIoc2ltKTtcbiAgICAgIHVpLnN5bmMoc2ltKTtcbiAgICB9LFxuICAgIHBhdXNlKCkge1xuICAgICAgaWYgKHNpbS5zY3JlZW4gPT09ICdwbGF5aW5nJykge1xuICAgICAgICBzaW0uc2NyZWVuID0gJ3BhdXNlZCc7XG4gICAgICAgIHVpLnN5bmMoc2ltKTtcbiAgICAgIH1cbiAgICB9LFxuICAgIHJlc3VtZSgpIHtcbiAgICAgIGlmIChzaW0uc2NyZWVuID09PSAncGF1c2VkJykge1xuICAgICAgICBzaW0uc2NyZWVuID0gJ3BsYXlpbmcnO1xuICAgICAgICB1aS5zeW5jKHNpbSk7XG4gICAgICB9XG4gICAgfSxcbiAgICBzdGFydCgpIHtcbiAgICAgIHNpbS5zdGFydE5ld0dhbWUoKTtcbiAgICAgIHJlbmRlcmVyLnJlbmRlcihzaW0pO1xuICAgICAgdWkuc3luYyhzaW0pO1xuICAgIH0sXG4gICAgcmVzdGFydCgpIHtcbiAgICAgIHNpbS5zdGFydE5ld0dhbWUoKTtcbiAgICAgIHJlbmRlcmVyLnJlbmRlcihzaW0pO1xuICAgICAgdWkuc3luYyhzaW0pO1xuICAgIH0sXG4gICAgdG9nZ2xlQW50aWJpb3RpYyhpZDogQW50aWJpb3RpY0lkKSB7XG4gICAgICBzaW0udG9nZ2xlQW50aWJpb3RpYyhpZCk7XG4gICAgICByZW5kZXJlci5yZW5kZXIoc2ltKTtcbiAgICAgIHVpLnN5bmMoc2ltKTtcbiAgICB9LFxuICAgIGRlcGxveVBoYWdlcygpIHtcbiAgICAgIHNpbS5kZXBsb3lQaGFnZXMoKTtcbiAgICAgIHJlbmRlcmVyLnJlbmRlcihzaW0pO1xuICAgICAgdWkuc3luYyhzaW0pO1xuICAgIH0sXG4gICAgZGVwbG95Rmx1c2goKSB7XG4gICAgICBzaW0uZGVwbG95Rmx1c2goKTtcbiAgICAgIHJlbmRlcmVyLnJlbmRlcihzaW0pO1xuICAgICAgdWkuc3luYyhzaW0pO1xuICAgIH0sXG4gICAgYnVmZmVyU2VjdG9yKHNlY3RvckluZGV4OiBudW1iZXIpIHtcbiAgICAgIHNpbS5idWZmZXJTZWN0b3Ioc2VjdG9ySW5kZXgpO1xuICAgICAgcmVuZGVyZXIucmVuZGVyKHNpbSk7XG4gICAgICB1aS5zeW5jKHNpbSk7XG4gICAgfSxcbiAgICB0cmlnZ2VyRmxhcmUoc2VjdG9ySW5kZXg/OiBudW1iZXIpIHtcbiAgICAgIHNpbS50cmlnZ2VyRmxhcmUoc2VjdG9ySW5kZXgpO1xuICAgICAgcmVuZGVyZXIucmVuZGVyKHNpbSk7XG4gICAgICB1aS5zeW5jKHNpbSk7XG4gICAgfSxcbiAgICBjaG9vc2VVcGdyYWRlKGlkOiBVcGdyYWRlSWQpIHtcbiAgICAgIHNpbS5jaG9vc2VVcGdyYWRlKGlkKTtcbiAgICAgIHJlbmRlcmVyLnJlbmRlcihzaW0pO1xuICAgICAgdWkuc3luYyhzaW0pO1xuICAgIH0sXG4gIH07XG4gIHdpbmRvdy5nYW1lID0gZ2FtZUhhbmRsZTtcblxuICAvLyBNYWluIGFuaW1hdGlvbiBsb29wXG4gIGxldCBsYXN0VHMgPSBwZXJmb3JtYW5jZS5ub3coKTtcbiAgbGV0IGh1ZEFjY3VtID0gMDtcblxuICBjb25zdCBsb29wID0gKHRzOiBudW1iZXIpID0+IHtcbiAgICBjb25zdCBkdCA9IE1hdGgubWluKDAuMDUsIE1hdGgubWF4KDAsICh0cyAtIGxhc3RUcykgLyAxMDAwKSk7XG4gICAgbGFzdFRzID0gdHM7XG5cbiAgICBwb2xsR2FtZXBhZCgpO1xuICAgIHNpbS5zdGVwKGR0KTtcbiAgICByZW5kZXJlci5yZW5kZXIoc2ltKTtcblxuICAgIGh1ZEFjY3VtICs9IGR0O1xuICAgIGlmIChodWRBY2N1bSA+PSAwLjA4KSB7XG4gICAgICBodWRBY2N1bSA9IDA7XG4gICAgICB1aS5zeW5jKHNpbSk7XG4gICAgfVxuXG4gICAgcmVxdWVzdEFuaW1hdGlvbkZyYW1lKGxvb3ApO1xuICB9O1xuXG4gIHJlbmRlcmVyLnJlbmRlcihzaW0pO1xuICByZXF1ZXN0QW5pbWF0aW9uRnJhbWUobG9vcCk7XG59XG5cbnZvaWQgYm9vdHN0cmFwKCk7XG4iXSwKICAibWFwcGluZ3MiOiAiOztBQTREQSxNQUFNLDBCQUEwQjtBQUdoQyxNQUFNLG1CQUFtQixvQkFBSSxRQUEyQjtBQUV4RCxXQUFTLGdCQUE4QztBQUNyRCxXQUFRLFdBQStDO0FBQUEsRUFDekQ7QUFFQSxXQUFTLGdCQUNQLFNBQ0EsSUFDWTtBQUNaLFFBQUksaUJBQWlCLElBQUksT0FBTyxHQUFHO0FBQ2pDLGFBQU8sUUFBUSxPQUFPLElBQUksTUFBTSx3QkFBd0IsQ0FBQztBQUFBLElBQzNEO0FBQ0EsV0FBTyxJQUFJLFFBQVcsQ0FBQyxTQUFTLFdBQVc7QUFDekMsVUFBSSxVQUFVO0FBQ2QsWUFBTSxRQUFRLFdBQVcsTUFBTTtBQUM3QixZQUFJLFFBQVM7QUFDYixrQkFBVTtBQUNWLHlCQUFpQixJQUFJLE9BQU87QUFDNUIsZ0JBQVE7QUFBQSxVQUNOO0FBQUEsUUFDRjtBQUNBLGVBQU8sSUFBSSxNQUFNLHdCQUF3QixDQUFDO0FBQUEsTUFDNUMsR0FBRyx1QkFBdUI7QUFFMUIsY0FBUSxRQUFRLEVBQ2IsS0FBSyxFQUFFLEVBQ1A7QUFBQSxRQUNDLENBQUMsVUFBVTtBQUNULHVCQUFhLEtBQUs7QUFDbEIsY0FBSSxDQUFDLFNBQVM7QUFDWixzQkFBVTtBQUNWLG9CQUFRLEtBQUs7QUFBQSxVQUNmO0FBQUEsUUFDRjtBQUFBLFFBQ0EsQ0FBQyxRQUFRO0FBQ1AsdUJBQWEsS0FBSztBQUNsQixjQUFJLENBQUMsU0FBUztBQUNaLHNCQUFVO0FBQ1YsbUJBQU8sR0FBRztBQUFBLFVBQ1o7QUFBQSxRQUNGO0FBQUEsTUFDRjtBQUFBLElBQ0osQ0FBQztBQUFBLEVBQ0g7QUFFQSxXQUFTLGlCQUFvQixLQUFhLGNBQW9CO0FBQzVELFFBQUk7QUFDRixZQUFNLE1BQU0sV0FBVyxjQUFjLFFBQVEsR0FBRztBQUNoRCxVQUFJLFFBQVEsUUFBUSxRQUFRLE9BQVcsUUFBTztBQUM5QyxhQUFPLEtBQUssTUFBTSxHQUFHO0FBQUEsSUFDdkIsUUFBUTtBQUNOLGFBQU87QUFBQSxJQUNUO0FBQUEsRUFDRjtBQUVBLFdBQVMsa0JBQWtCLEtBQWEsT0FBc0I7QUFDNUQsUUFBSTtBQUNGLFVBQUksVUFBVSxRQUFXO0FBQ3ZCLG1CQUFXLGNBQWMsV0FBVyxHQUFHO0FBQ3ZDO0FBQUEsTUFDRjtBQUNBLFlBQU0sYUFBYSxLQUFLLFVBQVUsS0FBSztBQUN2QyxVQUFJLGVBQWUsUUFBVztBQUM1QixtQkFBVyxjQUFjLFFBQVEsS0FBSyxVQUFVO0FBQUEsTUFDbEQ7QUFBQSxJQUNGLFFBQVE7QUFBQSxJQUVSO0FBQUEsRUFDRjtBQU1BLGlCQUFzQixVQUFhLEtBQWEsY0FBNkI7QUFDM0UsVUFBTSxVQUFVLGNBQWMsR0FBRztBQUNqQyxRQUFJLFNBQVMsS0FBSztBQUNoQixVQUFJO0FBQ0YsY0FBTSxRQUFRLE1BQU07QUFBQSxVQUFnQjtBQUFBLFVBQVMsTUFDM0MsUUFBUSxJQUFPLEtBQUssWUFBWTtBQUFBLFFBQ2xDO0FBQ0EsZUFBTyxVQUFVLFFBQVEsVUFBVSxTQUFZLGVBQWU7QUFBQSxNQUNoRSxRQUFRO0FBQUEsTUFFUjtBQUFBLElBQ0Y7QUFDQSxXQUFPLGlCQUFpQixLQUFLLFlBQVk7QUFBQSxFQUMzQztBQU1BLGlCQUFzQixVQUFhLEtBQWEsT0FBc0I7QUFDcEUsVUFBTSxVQUFVLGNBQWMsR0FBRztBQUNqQyxRQUFJLFNBQVMsS0FBSztBQUNoQixVQUFJO0FBQ0YsZUFBTyxNQUFNLGdCQUFnQixTQUFTLE1BQU0sUUFBUSxJQUFJLEtBQUssS0FBSyxDQUFDO0FBQUEsTUFDckUsUUFBUTtBQUFBLE1BRVI7QUFBQSxJQUNGO0FBQ0Esc0JBQWtCLEtBQUssS0FBSztBQUM1QixXQUFPO0FBQUEsRUFDVDtBQW9CQSxXQUFTLDZCQUNQLE1BQ0EsU0FDTTtBQUNOLFFBQUksU0FBUyxVQUFhLFNBQVMsS0FBTTtBQUN6QyxRQUFJLFFBQVEsS0FBSztBQUNmLHdCQUFrQixRQUFRLEtBQUssSUFBSTtBQUFBLElBQ3JDLFdBQVcsT0FBTyxTQUFTLFlBQVksQ0FBQyxNQUFNLFFBQVEsSUFBSSxHQUFHO0FBQzNELGlCQUFXLENBQUMsR0FBRyxDQUFDLEtBQUssT0FBTyxRQUFRLElBQStCLEdBQUc7QUFDcEUsWUFBSSxNQUFNLE9BQVcsbUJBQWtCLEdBQUcsQ0FBQztBQUFBLE1BQzdDO0FBQUEsSUFDRjtBQUFBLEVBQ0Y7QUFFQSxpQkFBZSxzQkFDYixNQUNBLFNBQ2U7QUFDZixRQUFJLFNBQVMsVUFBYSxTQUFTLEtBQU07QUFDekMsUUFBSSxRQUFRLEtBQUs7QUFDZixZQUFNLFVBQVUsUUFBUSxLQUFLLElBQUk7QUFBQSxJQUNuQyxXQUFXLE9BQU8sU0FBUyxZQUFZLENBQUMsTUFBTSxRQUFRLElBQUksR0FBRztBQUMzRCxZQUFNLFFBQVE7QUFBQSxRQUNaLE9BQU8sUUFBUSxJQUErQixFQUMzQyxPQUFPLENBQUMsQ0FBQyxFQUFFLENBQUMsTUFBTSxNQUFNLE1BQVMsRUFDakMsSUFBSSxDQUFDLENBQUMsR0FBRyxDQUFDLE1BQU0sVUFBVSxHQUFHLENBQUMsQ0FBQztBQUFBLE1BQ3BDO0FBQUEsSUFDRjtBQUFBLEVBQ0Y7QUFPTyxXQUFTLGlCQUNkLFVBQ0EsVUFBMkIsQ0FBQyxHQUNoQjtBQUNaLFVBQU0sVUFBVSxjQUFjLEdBQUc7QUFDakMsUUFBSSxTQUFTLGNBQWMsQ0FBQyxpQkFBaUIsSUFBSSxPQUFPLEdBQUc7QUFDekQsYUFBTyxRQUFRLFdBQVcsT0FBTyxXQUFXO0FBQzFDLGNBQU0sT0FBTyxNQUFNLFNBQVMsTUFBTTtBQUNsQyxZQUFJLGlCQUFpQixJQUFJLE9BQU8sR0FBRztBQUNqQyxnQkFBTSxzQkFBc0IsTUFBTSxPQUFPO0FBQ3pDLGlCQUFPO0FBQUEsUUFDVDtBQUlBLHFDQUE2QixNQUFNLE9BQU87QUFDMUMsZUFBTztBQUFBLE1BQ1QsR0FBRyxPQUFPO0FBQUEsSUFDWjtBQUVBLFFBQUksV0FBVztBQUNmLFVBQU0sTUFBTSxPQUFPLFdBQW1CO0FBQ3BDLFVBQUksU0FBVTtBQUNkLFVBQUk7QUFDRixjQUFNLE9BQU8sTUFBTSxTQUFTLE1BQU07QUFDbEMsY0FBTSxzQkFBc0IsTUFBTSxPQUFPO0FBQUEsTUFDM0MsU0FBUyxPQUFPO0FBQ2QsZ0JBQVEsTUFBTSx3QkFBd0IsS0FBSztBQUFBLE1BQzdDO0FBQUEsSUFDRjtBQUVBLFVBQU0sUUFBUSxJQUFJLGdCQUFnQjtBQUNsQyxVQUFNLGVBQWUsRUFBQyxRQUFRLE1BQU0sT0FBTTtBQUMxQyxVQUFNLE1BQU8sV0FBcUM7QUFDbEQsVUFBTSxNQUFPLFdBQWlDO0FBQzlDLFNBQUs7QUFBQSxNQUNIO0FBQUEsTUFDQSxNQUFNO0FBQ0osWUFBSSxLQUFLLG9CQUFvQixTQUFVLE1BQUssSUFBSSxrQkFBa0I7QUFBQSxNQUNwRTtBQUFBLE1BQ0E7QUFBQSxJQUNGO0FBQ0EsU0FBSyxpQkFBaUIsWUFBWSxNQUFNLEtBQUssSUFBSSxVQUFVLEdBQUcsWUFBWTtBQUUxRSxVQUFNLGNBQWMsUUFBUSxjQUFjO0FBQzFDLFFBQUksUUFBK0M7QUFDbkQsUUFBSSxPQUFPLFNBQVMsV0FBVyxLQUFLLGNBQWMsR0FBRztBQUNuRCxZQUFNLFlBQVksS0FBSyxJQUFJLEtBQU0sV0FBVztBQUM1QyxjQUFRLFlBQVksTUFBTSxLQUFLLElBQUksVUFBVSxHQUFHLFNBQVM7QUFBQSxJQUMzRDtBQUVBLFdBQU8sTUFBTTtBQUNYLGlCQUFXO0FBQ1gsWUFBTSxNQUFNO0FBQ1osVUFBSSxVQUFVLEtBQU0sZUFBYyxLQUFLO0FBQUEsSUFDekM7QUFBQSxFQUNGOzs7QUN2TUEsV0FBUyxRQUFRLEdBQW1CO0FBQ2xDLFdBQU8sT0FBTyxTQUFTLENBQUMsSUFBSSxLQUFLLElBQUksR0FBRyxLQUFLLElBQUksR0FBRyxDQUFDLENBQUMsSUFBSTtBQUFBLEVBQzVEO0FBRUEsaUJBQWUsY0FBYyxLQUFzQztBQUNqRSxVQUFNLE1BQU0sTUFBTSxVQUEwQixLQUFLLElBQUk7QUFDckQsV0FBTyxPQUFPLFFBQVEsWUFBWSxNQUFNO0FBQUEsRUFDMUM7QUFFQSxXQUFTLGVBQWUsS0FBYSxPQUFzQjtBQUN6RCxTQUFLLFVBQVUsS0FBSyxLQUFLO0FBQUEsRUFDM0I7QUFHTyxXQUFTLFlBQVksVUFBd0IsQ0FBQyxHQUFpQjtBQUNwRSxRQUFJLFlBQVksUUFBUSxRQUFRLGFBQWEsR0FBRztBQUNoRCxRQUFJLFlBQVksUUFBUSxRQUFRLGFBQWEsR0FBRztBQUNoRCxRQUFJLFFBQVEsUUFBUSxRQUFRLFNBQVMsS0FBSztBQUMxQyxVQUFNLGlCQUFpQixRQUFRO0FBQy9CLFVBQU0scUJBQXFCLEtBQUssSUFBSSxHQUFHLFFBQVEsc0JBQXNCLEVBQUU7QUFDdkUsVUFBTSxNQUFNLFFBQVEsUUFBUSxNQUFNLFlBQVksSUFBSTtBQUVsRCxRQUFJLE1BQTJCO0FBQy9CLFFBQUksYUFBOEI7QUFDbEMsUUFBSSxVQUEyQjtBQUMvQixRQUFJLFVBQTJCO0FBQy9CLFFBQUksV0FBVztBQUNmLFFBQUksb0JBQW9CO0FBRXhCLFVBQU0sV0FBVyxvQkFBSSxJQUF5QjtBQUM5QyxVQUFNLFVBQVUsb0JBQUksSUFBeUI7QUFDN0MsVUFBTSxlQUFlLG9CQUFJLElBQTJCO0FBQ3BELFVBQU0saUJBQWlCLG9CQUFJLElBQVk7QUFDdkMsVUFBTSxpQkFBaUIsb0JBQUksSUFBeUM7QUFDcEUsVUFBTSxZQUFZLG9CQUFJLElBQW9CO0FBRTFDLFFBQUksYUFJTztBQUNYLFFBQUksYUFBeUQ7QUFDN0QsUUFBSSxnQkFBK0I7QUFDbkMsUUFBSSxnQkFBZ0I7QUFFcEIsUUFBSSxnQkFBZ0I7QUFDbEIsV0FBSyxjQUFjLGNBQWMsRUFBRSxLQUFLLENBQUMsVUFBVTtBQUNqRCxZQUFJLENBQUMsWUFBWSxDQUFDLHFCQUFxQixVQUFVLE1BQU07QUFDckQsa0JBQVE7QUFDUixvQkFBVTtBQUFBLFFBQ1o7QUFBQSxNQUNGLENBQUM7QUFBQSxJQUNIO0FBRUEsYUFBUyxZQUFrQjtBQUN6QixVQUFJLFdBQVksWUFBVyxLQUFLLFFBQVEsUUFBUSxJQUFJO0FBQ3BELFVBQUksUUFBUyxTQUFRLEtBQUssUUFBUTtBQUNsQyxVQUFJLFFBQVMsU0FBUSxLQUFLLFFBQVE7QUFBQSxJQUNwQztBQUVBLGFBQVMsZ0JBQXFDO0FBQzVDLFVBQUksU0FBVSxRQUFPO0FBQ3JCLFVBQUksSUFBSyxRQUFPO0FBQ2hCLFlBQU0sT0FDSixRQUFRLGtCQUNQLE1BQU07QUFDTCxjQUFNLFdBQ0osV0FBVyxnQkFDVixXQUNFO0FBQ0wsWUFBSSxDQUFDLFNBQVUsT0FBTSxJQUFJLE1BQU0sMEJBQTBCO0FBQ3pELGVBQU8sSUFBSSxTQUFTO0FBQUEsTUFDdEI7QUFDRixVQUFJO0FBQ0YsY0FBTSxLQUFLO0FBQ1gscUJBQWEsSUFBSSxXQUFXO0FBQzVCLGtCQUFVLElBQUksV0FBVztBQUN6QixrQkFBVSxJQUFJLFdBQVc7QUFDekIsZ0JBQVEsUUFBUSxVQUFVO0FBQzFCLGdCQUFRLFFBQVEsVUFBVTtBQUMxQixtQkFBVyxRQUFRLElBQUksV0FBVztBQUNsQyxrQkFBVTtBQUNWLGVBQU87QUFBQSxNQUNULFFBQVE7QUFDTixjQUFNO0FBQ04sZUFBTztBQUFBLE1BQ1Q7QUFBQSxJQUNGO0FBRUEsbUJBQWUsV0FBVyxLQUFnRDtBQUN4RSxVQUFJO0FBRUYsY0FBTSxNQUFNLE1BQU0sTUFBTSxPQUFPLEdBQUcsQ0FBQztBQUNuQyxZQUFJLENBQUMsSUFBSSxHQUFJLFFBQU87QUFDcEIsZUFBTyxNQUFNLElBQUksWUFBWTtBQUFBLE1BQy9CLFFBQVE7QUFDTixlQUFPO0FBQUEsTUFDVDtBQUFBLElBQ0Y7QUFFQSxtQkFBZSxjQUFjLFVBQStDO0FBQzFFLFVBQUksU0FBVSxRQUFPO0FBQ3JCLFlBQU0sU0FBUyxRQUFRLElBQUksUUFBUTtBQUNuQyxVQUFJLE9BQVEsUUFBTztBQUNuQixZQUFNLFdBQVcsZUFBZSxJQUFJLFFBQVE7QUFDNUMsVUFBSSxTQUFVLFFBQU87QUFFckIsWUFBTSxRQUFRLFlBQVk7QUFDeEIsWUFBSTtBQUNGLGdCQUFNLGNBQWMsYUFBYSxJQUFJLFFBQVE7QUFDN0MsY0FBSSxhQUFhO0FBQ2Ysa0JBQU07QUFDTixnQkFBSSxTQUFVLFFBQU87QUFDckIsa0JBQU0sWUFBWSxRQUFRLElBQUksUUFBUTtBQUN0QyxnQkFBSSxVQUFXLFFBQU87QUFBQSxVQUN4QjtBQUNBLGdCQUFNLFdBQVcsY0FBYztBQUMvQixjQUFJLENBQUMsU0FBVSxRQUFPO0FBQ3RCLGNBQUksUUFBUSxTQUFTLElBQUksUUFBUTtBQUNqQyxjQUFJLENBQUMsT0FBTztBQUNWLGdCQUFJLGVBQWUsSUFBSSxRQUFRLEVBQUcsUUFBTztBQUN6QyxrQkFBTSxVQUFVLE1BQU0sV0FBVyxRQUFRO0FBQ3pDLGdCQUFJLENBQUMsV0FBVyxTQUFVLFFBQU87QUFDakMsb0JBQVE7QUFBQSxVQUNWO0FBRUEsZ0JBQU0sTUFBTSxNQUFNLFNBQVMsZ0JBQWdCLE1BQU0sTUFBTSxDQUFDLENBQUM7QUFDekQsY0FBSSxTQUFVLFFBQU87QUFDckIsbUJBQVMsT0FBTyxRQUFRO0FBQ3hCLGtCQUFRLElBQUksVUFBVSxHQUFHO0FBQ3pCLGlCQUFPO0FBQUEsUUFDVCxRQUFRO0FBQ04sbUJBQVMsT0FBTyxRQUFRO0FBQ3hCLGlCQUFPO0FBQUEsUUFDVCxVQUFFO0FBQ0EseUJBQWUsT0FBTyxRQUFRO0FBQUEsUUFDaEM7QUFBQSxNQUNGLEdBQUc7QUFDSCxxQkFBZSxJQUFJLFVBQVUsSUFBSTtBQUNqQyxhQUFPO0FBQUEsSUFDVDtBQUVBLGFBQVMsUUFBUSxTQUFTLEdBQVM7QUFDakM7QUFDQSxtQkFBYTtBQUNiLHNCQUFnQjtBQUNoQixVQUFJLENBQUMsV0FBWTtBQUNqQixZQUFNLFNBQVM7QUFDZixtQkFBYTtBQUNiLFVBQUk7QUFDRixZQUFJLFNBQVMsS0FBSyxPQUFPLE9BQU8sS0FBSyxLQUFLLHlCQUF5QjtBQUNqRSxnQkFBTSxJQUFJLElBQUk7QUFDZCxpQkFBTyxLQUFLLEtBQUssd0JBQXdCLENBQUM7QUFDMUMsaUJBQU8sS0FBSyxLQUFLLGlCQUFpQixPQUFPLEtBQUssS0FBSyxPQUFPLENBQUM7QUFDM0QsaUJBQU8sS0FBSyxLQUFLLHdCQUF3QixHQUFHLElBQUksU0FBUyxHQUFJO0FBQzdELGlCQUFPLE9BQU8sS0FBSyxJQUFJLFNBQVMsR0FBSTtBQUFBLFFBQ3RDLE9BQU87QUFDTCxpQkFBTyxPQUFPLEtBQUs7QUFBQSxRQUNyQjtBQUFBLE1BQ0YsUUFBUTtBQUFBLE1BRVI7QUFBQSxJQUNGO0FBRUEsYUFBUyxZQUFZLEtBQWEsTUFBc0IsS0FBbUI7QUFDekUsc0JBQWdCO0FBQ2hCLFdBQUssY0FBYyxHQUFHLEVBQUUsS0FBSyxDQUFDLFdBQVc7QUFDdkMsWUFBSSxRQUFRLGlCQUFpQixrQkFBa0IsS0FBSztBQUNsRCwwQkFBZ0I7QUFBQSxRQUNsQjtBQUNBLFlBQUksWUFBWSxRQUFRLGlCQUFpQixDQUFDLFVBQVUsQ0FBQyxPQUFPLENBQUMsU0FBUztBQUNwRTtBQUFBLFFBQ0Y7QUFDQSxZQUFJLElBQUksVUFBVSxhQUFhO0FBQzdCLHVCQUFhLEVBQUMsS0FBSyxLQUFJO0FBQ3ZCO0FBQUEsUUFDRjtBQUNBLGNBQU0sU0FBUyxJQUFJLG1CQUFtQjtBQUN0QyxjQUFNLE9BQU8sSUFBSSxXQUFXO0FBQzVCLGNBQU0sWUFBWSxRQUFRLEtBQUssVUFBVSxDQUFDO0FBQzFDLGVBQU8sU0FBUztBQUNoQixlQUFPLE9BQU8sS0FBSyxRQUFRO0FBQzNCLGVBQU8sUUFBUSxJQUFJO0FBQ25CLGFBQUssUUFBUSxPQUFPO0FBQ3BCLGNBQU0sU0FBUyxLQUFLLElBQUksR0FBRyxLQUFLLFVBQVUsQ0FBQztBQUMzQyxZQUFJLFNBQVMsS0FBSyxLQUFLLEtBQUsseUJBQXlCO0FBQ25ELGdCQUFNLElBQUksSUFBSTtBQUNkLGVBQUssS0FBSyxpQkFBaUIsR0FBRyxDQUFDO0FBQy9CLGVBQUssS0FBSyx3QkFBd0IsV0FBVyxJQUFJLFNBQVMsR0FBSTtBQUFBLFFBQ2hFLE9BQU87QUFDTCxlQUFLLEtBQUssUUFBUTtBQUFBLFFBQ3BCO0FBQ0EsZUFBTyxVQUFVLE1BQU07QUFDckIsY0FBSSxZQUFZLFdBQVcsUUFBUTtBQUNqQyx5QkFBYTtBQUFBLFVBQ2Y7QUFBQSxRQUNGO0FBQ0EsZUFBTyxNQUFNO0FBQ2IscUJBQWEsRUFBQyxLQUFLLFFBQVEsS0FBSTtBQUFBLE1BQ2pDLENBQUM7QUFBQSxJQUNIO0FBRUEsYUFBUyxRQUFRLFVBQWtCLE9BQXVCLENBQUMsR0FBUztBQUNsRSxVQUFJLFNBQVU7QUFDZCxVQUFJLFlBQVksUUFBUSxZQUFZLGtCQUFrQixTQUFVO0FBQ2hFLGNBQVEsS0FBSyxVQUFVLENBQUM7QUFDeEIsWUFBTSxNQUFNLEVBQUU7QUFDZCxZQUFNLFdBQVcsY0FBYztBQUMvQixVQUFJLENBQUMsWUFBWSxTQUFTLFVBQVUsYUFBYTtBQUMvQyxxQkFBYSxFQUFDLEtBQUssVUFBVSxLQUFJO0FBQ2pDO0FBQUEsTUFDRjtBQUNBLGtCQUFZLFVBQVUsTUFBTSxHQUFHO0FBQUEsSUFDakM7QUFFQSxtQkFBZSxTQUF3QjtBQUNyQyxVQUFJLFNBQVU7QUFDZCxZQUFNLFdBQVcsY0FBYztBQUMvQixVQUFJLENBQUMsU0FBVTtBQUNmLFVBQUksU0FBUyxVQUFVLGFBQWE7QUFDbEMsWUFBSTtBQUNGLGdCQUFNLFNBQVMsT0FBTztBQUFBLFFBQ3hCLFFBQVE7QUFDTjtBQUFBLFFBQ0Y7QUFBQSxNQUNGO0FBQ0EsVUFBSSxTQUFTLFVBQVUsV0FBVztBQUNoQyxjQUFNLE1BQU07QUFDWixZQUFJLGNBQWMsQ0FBQyxVQUFVO0FBQzNCLGdCQUFNLEVBQUMsS0FBSyxLQUFJLElBQUk7QUFDcEIsdUJBQWE7QUFDYixzQkFBWSxLQUFLLE1BQU0sYUFBYTtBQUFBLFFBQ3RDO0FBQUEsTUFDRjtBQUFBLElBQ0Y7QUFFQSxVQUFNLFFBQVEsSUFBSSxnQkFBZ0I7QUFDbEMsVUFBTSxNQUFPLFdBQWlDO0FBQzlDLFFBQUksS0FBSyxrQkFBa0I7QUFDekIsWUFBTSxZQUFZLE1BQU07QUFDdEIsYUFBSyxPQUFPO0FBQUEsTUFDZDtBQUNBLFVBQUksaUJBQWlCLGVBQWUsV0FBVyxFQUFDLFFBQVEsTUFBTSxPQUFNLENBQUM7QUFDckUsVUFBSSxpQkFBaUIsV0FBVyxXQUFXLEVBQUMsUUFBUSxNQUFNLE9BQU0sQ0FBQztBQUFBLElBQ25FO0FBRUEsV0FBTztBQUFBLE1BQ0wsSUFBSSxVQUFVO0FBQ1osZUFBTztBQUFBLE1BQ1Q7QUFBQSxNQUNBLElBQUksVUFBVTtBQUNaLGVBQU87QUFBQSxNQUNUO0FBQUEsTUFDQSxJQUFJLFVBQVU7QUFDWixlQUFPO0FBQUEsTUFDVDtBQUFBLE1BQ0E7QUFBQSxNQUNBLE1BQU0sS0FBSyxRQUFRO0FBQ2pCLFlBQUksU0FBVSxRQUFPLEVBQUMsUUFBUSxDQUFDLEdBQUcsUUFBUSxPQUFPLEtBQUssTUFBTSxFQUFDO0FBQzdELGNBQU0sU0FBbUIsQ0FBQztBQUMxQixjQUFNLFNBQW1CLENBQUM7QUFDMUIsY0FBTSxRQUFRO0FBQUEsVUFDWixPQUFPLFFBQVEsTUFBTSxFQUFFLElBQUksQ0FBQyxDQUFDLEtBQUssR0FBRyxNQUFNO0FBQ3pDLDJCQUFlLElBQUksR0FBRztBQUN0QixrQkFBTSxRQUFRLFlBQVk7QUFDeEIsb0JBQU0sUUFBUSxNQUFNLFdBQVcsR0FBRztBQUNsQyxrQkFBSSxDQUFDLFNBQVMsVUFBVTtBQUN0Qix1QkFBTyxLQUFLLEdBQUc7QUFDZjtBQUFBLGNBQ0Y7QUFDQSxrQkFBSSxLQUFLO0FBQ1Asb0JBQUk7QUFDRix3QkFBTSxNQUFNLE1BQU0sSUFBSSxnQkFBZ0IsTUFBTSxNQUFNLENBQUMsQ0FBQztBQUNwRCxzQkFBSSxVQUFVO0FBQ1osMkJBQU8sS0FBSyxHQUFHO0FBQ2Y7QUFBQSxrQkFDRjtBQUNBLDBCQUFRLElBQUksS0FBSyxHQUFHO0FBQ3BCLHlCQUFPLEtBQUssR0FBRztBQUNmO0FBQUEsZ0JBQ0YsUUFBUTtBQUNOLHlCQUFPLEtBQUssR0FBRztBQUNmO0FBQUEsZ0JBQ0Y7QUFBQSxjQUNGO0FBQ0EsdUJBQVMsSUFBSSxLQUFLLEtBQUs7QUFDdkIscUJBQU8sS0FBSyxHQUFHO0FBQUEsWUFDakIsR0FBRztBQUNILGtCQUFNLFVBQVUsS0FBSyxRQUFRLE1BQU07QUFDakMsa0JBQUksYUFBYSxJQUFJLEdBQUcsTUFBTSxTQUFTO0FBQ3JDLDZCQUFhLE9BQU8sR0FBRztBQUFBLGNBQ3pCO0FBQUEsWUFDRixDQUFDO0FBQ0QseUJBQWEsSUFBSSxLQUFLLE9BQU87QUFDN0IsbUJBQU87QUFBQSxVQUNULENBQUM7QUFBQSxRQUNIO0FBQ0EsZUFBTyxFQUFDLFFBQVEsT0FBTTtBQUFBLE1BQ3hCO0FBQUEsTUFDQTtBQUFBLE1BQ0E7QUFBQSxNQUNBLFFBQVEsVUFBVSxPQUFPLENBQUMsR0FBRztBQUMzQixZQUFJLFlBQVksTUFBTztBQUN2QixjQUFNLFdBQVcsY0FBYztBQUMvQixZQUFJLENBQUMsWUFBWSxTQUFTLFVBQVUsZUFBZSxDQUFDLFFBQVM7QUFDN0QsY0FBTSxTQUFTLEtBQUssWUFBWTtBQUNoQyxjQUFNLElBQUksSUFBSTtBQUNkLGNBQU0sT0FBTyxVQUFVLElBQUksUUFBUTtBQUNuQyxZQUFJLFNBQVMsS0FBSyxTQUFTLFVBQWEsSUFBSSxPQUFPLE9BQVE7QUFDM0Qsa0JBQVUsSUFBSSxVQUFVLENBQUM7QUFFekIsYUFBSyxjQUFjLFFBQVEsRUFBRSxLQUFLLENBQUMsV0FBVztBQUM1QyxjQUFJLFlBQVksU0FBUyxDQUFDLFVBQVUsQ0FBQyxPQUFPLENBQUMsUUFBUztBQUN0RCxnQkFBTSxTQUFTLElBQUksbUJBQW1CO0FBQ3RDLGdCQUFNLE9BQU8sSUFBSSxXQUFXO0FBQzVCLGlCQUFPLFNBQVM7QUFDaEIsZ0JBQU0sV0FBVyxLQUFLLFFBQVE7QUFDOUIsZ0JBQU0sU0FBUyxLQUFLLFVBQVU7QUFDOUIsY0FBSSxPQUFPLGNBQWM7QUFDdkIsbUJBQU8sYUFBYSxRQUNsQixTQUFTLElBQ0wsS0FBSyxJQUFJLE1BQU0sWUFBWSxLQUFLLE9BQU8sSUFBSSxJQUFJLEtBQUssTUFBTSxJQUMxRDtBQUFBLFVBQ1I7QUFDQSxlQUFLLEtBQUssUUFBUSxRQUFRLEtBQUssVUFBVSxDQUFDO0FBQzFDLGlCQUFPLFFBQVEsSUFBSTtBQUNuQixlQUFLLFFBQVEsT0FBTztBQUNwQixpQkFBTyxNQUFNO0FBQUEsUUFDZixDQUFDO0FBQUEsTUFDSDtBQUFBLE1BQ0EsU0FBUyxNQUFNO0FBQ2IsNEJBQW9CO0FBQ3BCLGdCQUFRLFFBQVEsSUFBSTtBQUNwQixrQkFBVTtBQUNWLFlBQUksZUFBZ0IsZ0JBQWUsZ0JBQWdCLEtBQUs7QUFBQSxNQUMxRDtBQUFBLE1BQ0EsYUFBYTtBQUNYLDRCQUFvQjtBQUNwQixnQkFBUSxDQUFDO0FBQ1Qsa0JBQVU7QUFDVixZQUFJLGVBQWdCLGdCQUFlLGdCQUFnQixLQUFLO0FBQ3hELGVBQU87QUFBQSxNQUNUO0FBQUEsTUFDQSxTQUFTLE1BQU07QUFBQSxNQUNmLGFBQWEsUUFBUTtBQUNuQixvQkFBWSxRQUFRLE1BQU07QUFDMUIsa0JBQVU7QUFBQSxNQUNaO0FBQUEsTUFDQSxhQUFhLFFBQVE7QUFDbkIsb0JBQVksUUFBUSxNQUFNO0FBQzFCLGtCQUFVO0FBQUEsTUFDWjtBQUFBLE1BQ0EsVUFBVTtBQUNSLG1CQUFXO0FBQ1gsZ0JBQVE7QUFDUixjQUFNLE1BQU07QUFDWixjQUFNLFVBQVU7QUFDaEIsY0FBTTtBQUNOLHFCQUFhO0FBQ2Isa0JBQVU7QUFDVixrQkFBVTtBQUNWLGFBQUssU0FBUyxRQUFRLEVBQUUsTUFBTSxNQUFNO0FBQUEsUUFBQyxDQUFDO0FBQUEsTUFDeEM7QUFBQSxJQUNGO0FBQUEsRUFDRjs7O0FDemJPLE1BQU0sa0JBQU4sTUFBc0I7QUFBQSxJQUNuQjtBQUFBLElBQ0EsWUFBWTtBQUFBLElBQ1osYUFBYTtBQUFBLElBQ2IsZ0JBQWdCO0FBQUEsSUFDaEIsYUFBYTtBQUFBLElBRXJCLGNBQWM7QUFDWixXQUFLLFFBQVEsWUFBWTtBQUFBLFFBQ3ZCLFdBQVc7QUFBQSxRQUNYLFdBQVc7QUFBQSxRQUNYLGdCQUFnQjtBQUFBLE1BQ2xCLENBQUM7QUFBQSxJQUNIO0FBQUEsSUFFQSxNQUFhLFVBQXlCO0FBQ3BDLFVBQUk7QUFDRixjQUFNLE1BQU0sTUFBTSxLQUFLLE1BQU0sS0FBSyxFQUFFLEtBQUssMkJBQTJCLENBQUM7QUFDckUsYUFBSyxZQUFZLElBQUksT0FBTyxTQUFTLEtBQUs7QUFBQSxNQUM1QyxRQUFRO0FBQ04sYUFBSyxZQUFZO0FBQUEsTUFDbkI7QUFBQSxJQUNGO0FBQUEsSUFFTyxvQkFBMEI7QUFDL0IsV0FBSyxNQUFNLE9BQU87QUFDbEIsVUFBSSxDQUFDLEtBQUssY0FBYyxLQUFLLFdBQVc7QUFDdEMsYUFBSyxNQUFNLFFBQVEsT0FBTyxFQUFFLE1BQU0sTUFBTSxRQUFRLE1BQU0sUUFBUSxJQUFJLENBQUM7QUFDbkUsYUFBSyxhQUFhO0FBQUEsTUFDcEI7QUFBQSxJQUNGO0FBQUEsSUFFTyxhQUFzQjtBQUMzQixXQUFLLE1BQU0sV0FBVztBQUN0QixhQUFPLEtBQUssTUFBTSxRQUFRO0FBQUEsSUFDNUI7QUFBQSxJQUVPLFVBQW1CO0FBQ3hCLGFBQU8sS0FBSyxNQUFNLFFBQVE7QUFBQSxJQUM1QjtBQUFBLElBRVEsUUFBUSxJQUFvRTtBQUNsRixVQUFJLEtBQUssTUFBTSxRQUFRLEVBQUc7QUFDMUIsWUFBTSxNQUFNLEtBQUssTUFBTTtBQUN2QixZQUFNLE9BQU8sS0FBSyxNQUFNO0FBQ3hCLFVBQUksQ0FBQyxPQUFPLENBQUMsUUFBUSxJQUFJLFVBQVUsVUFBVztBQUM5QyxTQUFHLEtBQUssTUFBTSxJQUFJLFdBQVc7QUFBQSxJQUMvQjtBQUFBLElBRU8sY0FBb0I7QUFDekIsV0FBSyxRQUFRLENBQUMsS0FBSyxNQUFNLFFBQVE7QUFDL0IsY0FBTSxNQUFNLElBQUksaUJBQWlCO0FBQ2pDLGNBQU0sT0FBTyxJQUFJLFdBQVc7QUFDNUIsWUFBSSxPQUFPO0FBQ1gsWUFBSSxVQUFVLGVBQWUsS0FBSyxHQUFHO0FBQ3JDLFlBQUksVUFBVSw2QkFBNkIsS0FBSyxNQUFNLEtBQUs7QUFDM0QsYUFBSyxLQUFLLGVBQWUsTUFBTSxHQUFHO0FBQ2xDLGFBQUssS0FBSyw2QkFBNkIsTUFBTyxNQUFNLElBQUk7QUFDeEQsWUFBSSxRQUFRLElBQUksRUFBRSxRQUFRLElBQUk7QUFDOUIsWUFBSSxNQUFNLEdBQUc7QUFDYixZQUFJLEtBQUssTUFBTSxLQUFLO0FBQUEsTUFDdEIsQ0FBQztBQUFBLElBQ0g7QUFBQSxJQUVPLG9CQUFvQixJQUF3QjtBQUNqRCxZQUFNLFdBQVcsT0FBTyxVQUFVLE1BQU0sT0FBTyxZQUFZLFNBQVM7QUFDcEUsV0FBSyxRQUFRLENBQUMsS0FBSyxNQUFNLFFBQVE7QUFFL0IsY0FBTSxhQUFhLEtBQUssTUFBTSxJQUFJLGFBQWEsSUFBSTtBQUNuRCxjQUFNLE1BQU0sSUFBSSxhQUFhLEdBQUcsWUFBWSxJQUFJLFVBQVU7QUFDMUQsY0FBTSxPQUFPLElBQUksZUFBZSxDQUFDO0FBQ2pDLGlCQUFTLElBQUksR0FBRyxJQUFJLFlBQVksS0FBSztBQUNuQyxlQUFLLENBQUMsS0FBSyxLQUFLLE9BQU8sSUFBSSxJQUFJLE1BQU0sSUFBSSxJQUFJO0FBQUEsUUFDL0M7QUFDQSxjQUFNLFFBQVEsSUFBSSxtQkFBbUI7QUFDckMsY0FBTSxTQUFTO0FBQ2YsY0FBTSxTQUFTLElBQUksbUJBQW1CO0FBQ3RDLGVBQU8sT0FBTztBQUNkLGVBQU8sVUFBVSxlQUFlLE1BQU0sR0FBRztBQUN6QyxlQUFPLFVBQVUsNkJBQTZCLEtBQUssTUFBTSxJQUFJO0FBQzdELGVBQU8sRUFBRSxRQUFRO0FBQ2pCLGNBQU0sUUFBUSxJQUFJLFdBQVc7QUFDN0IsY0FBTSxLQUFLLGVBQWUsTUFBTSxHQUFHO0FBQ25DLGNBQU0sS0FBSyw2QkFBNkIsTUFBTyxNQUFNLElBQUk7QUFDekQsY0FBTSxRQUFRLE1BQU0sRUFBRSxRQUFRLEtBQUssRUFBRSxRQUFRLElBQUk7QUFDakQsY0FBTSxNQUFNLEdBQUc7QUFHZixjQUFNLE1BQU0sSUFBSSxpQkFBaUI7QUFDakMsY0FBTSxRQUFRLElBQUksV0FBVztBQUM3QixZQUFJLE9BQU87QUFDWCxZQUFJLFVBQVUsZUFBZSxVQUFVLEdBQUc7QUFDMUMsWUFBSSxVQUFVLDZCQUE2QixXQUFXLE1BQU0sTUFBTSxJQUFJO0FBQ3RFLGNBQU0sS0FBSyxlQUFlLE1BQU0sR0FBRztBQUNuQyxjQUFNLEtBQUssNkJBQTZCLE1BQU8sTUFBTSxJQUFJO0FBQ3pELFlBQUksUUFBUSxLQUFLLEVBQUUsUUFBUSxJQUFJO0FBQy9CLFlBQUksTUFBTSxHQUFHO0FBQ2IsWUFBSSxLQUFLLE1BQU0sSUFBSTtBQUFBLE1BQ3JCLENBQUM7QUFBQSxJQUNIO0FBQUEsSUFFTyx5QkFBK0I7QUFDcEMsV0FBSyxRQUFRLENBQUMsS0FBSyxNQUFNLFFBQVE7QUFDL0IsY0FBTSxRQUFRLENBQUMsUUFBUSxRQUFRLE1BQU07QUFDckMsY0FBTSxRQUFRLENBQUMsTUFBTSxNQUFNO0FBQ3pCLGdCQUFNLElBQUksTUFBTSxJQUFJO0FBQ3BCLGdCQUFNLE1BQU0sSUFBSSxpQkFBaUI7QUFDakMsZ0JBQU0sT0FBTyxJQUFJLFdBQVc7QUFDNUIsY0FBSSxPQUFPO0FBQ1gsY0FBSSxVQUFVLGVBQWUsTUFBTSxDQUFDO0FBQ3BDLGVBQUssS0FBSyxlQUFlLE1BQU0sQ0FBQztBQUNoQyxlQUFLLEtBQUssNkJBQTZCLE1BQU8sSUFBSSxJQUFJO0FBQ3RELGNBQUksUUFBUSxJQUFJLEVBQUUsUUFBUSxJQUFJO0FBQzlCLGNBQUksTUFBTSxDQUFDO0FBQ1gsY0FBSSxLQUFLLElBQUksSUFBSTtBQUFBLFFBQ25CLENBQUM7QUFBQSxNQUNILENBQUM7QUFBQSxJQUNIO0FBQUEsSUFFTyxvQkFBMEI7QUFDL0IsV0FBSyxRQUFRLENBQUMsS0FBSyxNQUFNLFFBQVE7QUFDL0IsaUJBQVMsSUFBSSxHQUFHLElBQUksR0FBRyxLQUFLO0FBQzFCLGdCQUFNLElBQUksTUFBTSxJQUFJO0FBQ3BCLGdCQUFNLE1BQU0sSUFBSSxpQkFBaUI7QUFDakMsZ0JBQU0sT0FBTyxJQUFJLFdBQVc7QUFDNUIsY0FBSSxPQUFPO0FBQ1gsY0FBSSxVQUFVLGVBQWUsTUFBTSxJQUFJLElBQUksQ0FBQztBQUM1QyxjQUFJLFVBQVUsNkJBQTZCLEtBQUssSUFBSSxJQUFJO0FBQ3hELGdCQUFNLFNBQVMsSUFBSSxtQkFBbUI7QUFDdEMsaUJBQU8sT0FBTztBQUNkLGlCQUFPLFVBQVUsUUFBUTtBQUN6QixlQUFLLEtBQUssZUFBZSxNQUFNLENBQUM7QUFDaEMsZUFBSyxLQUFLLDZCQUE2QixNQUFPLElBQUksSUFBSTtBQUN0RCxjQUFJLFFBQVEsTUFBTSxFQUFFLFFBQVEsSUFBSSxFQUFFLFFBQVEsSUFBSTtBQUM5QyxjQUFJLE1BQU0sQ0FBQztBQUNYLGNBQUksS0FBSyxJQUFJLElBQUk7QUFBQSxRQUNuQjtBQUFBLE1BQ0YsQ0FBQztBQUFBLElBQ0g7QUFBQSxJQUVPLGdCQUFnQixJQUF3QjtBQUM3QyxZQUFNLFFBQVEsWUFBWSxJQUFJO0FBQzlCLFVBQUksUUFBUSxLQUFLLGdCQUFnQixJQUFLO0FBQ3RDLFdBQUssZ0JBQWdCO0FBRXJCLFlBQU0sT0FBTyxPQUFPLFVBQVUsTUFBTSxPQUFPLFlBQVksTUFBTTtBQUM3RCxXQUFLLFFBQVEsQ0FBQyxLQUFLLE1BQU0sUUFBUTtBQUMvQixjQUFNLE1BQU0sSUFBSSxpQkFBaUI7QUFDakMsY0FBTSxPQUFPLElBQUksV0FBVztBQUM1QixZQUFJLE9BQU87QUFDWCxZQUFJLFVBQVUsZUFBZSxNQUFNLEdBQUc7QUFDdEMsWUFBSSxVQUFVLDZCQUE2QixPQUFPLE1BQU0sTUFBTSxJQUFJO0FBQ2xFLGFBQUssS0FBSyxlQUFlLE1BQU0sR0FBRztBQUNsQyxhQUFLLEtBQUssNkJBQTZCLE1BQU8sTUFBTSxJQUFJO0FBQ3hELFlBQUksUUFBUSxJQUFJLEVBQUUsUUFBUSxJQUFJO0FBQzlCLFlBQUksTUFBTSxHQUFHO0FBQ2IsWUFBSSxLQUFLLE1BQU0sSUFBSTtBQUFBLE1BQ3JCLENBQUM7QUFBQSxJQUNIO0FBQUEsSUFFTyxrQkFBd0I7QUFDN0IsV0FBSyxRQUFRLENBQUMsS0FBSyxNQUFNLFFBQVE7QUFDL0IsY0FBTSxNQUFNLElBQUksaUJBQWlCO0FBQ2pDLGNBQU0sT0FBTyxJQUFJLFdBQVc7QUFDNUIsWUFBSSxPQUFPO0FBQ1gsWUFBSSxVQUFVLGVBQWUsS0FBSyxHQUFHO0FBQ3JDLFlBQUksVUFBVSw2QkFBNkIsTUFBTSxNQUFNLElBQUk7QUFDM0QsYUFBSyxLQUFLLGVBQWUsTUFBTSxHQUFHO0FBQ2xDLGFBQUssS0FBSyw2QkFBNkIsTUFBTyxNQUFNLElBQUk7QUFDeEQsWUFBSSxRQUFRLElBQUksRUFBRSxRQUFRLElBQUk7QUFDOUIsWUFBSSxNQUFNLEdBQUc7QUFDYixZQUFJLEtBQUssTUFBTSxJQUFJO0FBQUEsTUFDckIsQ0FBQztBQUFBLElBQ0g7QUFBQSxJQUVPLGdCQUFzQjtBQUMzQixZQUFNLFFBQVEsWUFBWSxJQUFJO0FBQzlCLFVBQUksUUFBUSxLQUFLLGFBQWEsR0FBSTtBQUNsQyxXQUFLLGFBQWE7QUFFbEIsV0FBSyxRQUFRLENBQUMsS0FBSyxNQUFNLFFBQVE7QUFDL0IsY0FBTSxNQUFNLElBQUksaUJBQWlCO0FBQ2pDLGNBQU0sT0FBTyxJQUFJLFdBQVc7QUFDNUIsWUFBSSxPQUFPO0FBQ1gsWUFBSSxVQUFVLGVBQWUsS0FBSyxHQUFHO0FBQ3JDLFlBQUksVUFBVSw2QkFBNkIsS0FBSyxNQUFNLEtBQUs7QUFDM0QsYUFBSyxLQUFLLGVBQWUsTUFBTSxHQUFHO0FBQ2xDLGFBQUssS0FBSyw2QkFBNkIsTUFBTyxNQUFNLElBQUk7QUFDeEQsWUFBSSxRQUFRLElBQUksRUFBRSxRQUFRLElBQUk7QUFDOUIsWUFBSSxNQUFNLEdBQUc7QUFDYixZQUFJLEtBQUssTUFBTSxLQUFLO0FBQUEsTUFDdEIsQ0FBQztBQUFBLElBQ0g7QUFBQSxJQUVPLHFCQUEyQjtBQUNoQyxXQUFLLFFBQVEsQ0FBQyxLQUFLLE1BQU0sUUFBUTtBQUMvQixjQUFNLE1BQU0sSUFBSSxpQkFBaUI7QUFDakMsY0FBTSxPQUFPLElBQUksV0FBVztBQUM1QixZQUFJLE9BQU87QUFDWCxZQUFJLFVBQVUsZUFBZSxLQUFLLEdBQUc7QUFDckMsWUFBSSxVQUFVLDZCQUE2QixLQUFLLE1BQU0sSUFBSTtBQUMxRCxhQUFLLEtBQUssZUFBZSxNQUFNLEdBQUc7QUFDbEMsYUFBSyxLQUFLLDZCQUE2QixNQUFPLE1BQU0sR0FBRztBQUN2RCxZQUFJLFFBQVEsSUFBSSxFQUFFLFFBQVEsSUFBSTtBQUM5QixZQUFJLE1BQU0sR0FBRztBQUNiLFlBQUksS0FBSyxNQUFNLElBQUk7QUFBQSxNQUNyQixDQUFDO0FBQUEsSUFDSDtBQUFBLElBRU8sc0JBQTRCO0FBQ2pDLFdBQUssUUFBUSxDQUFDLEtBQUssTUFBTSxRQUFRO0FBRS9CLGNBQU0sTUFBTSxJQUFJLGlCQUFpQjtBQUNqQyxjQUFNLFFBQVEsSUFBSSxXQUFXO0FBQzdCLFlBQUksT0FBTztBQUNYLFlBQUksVUFBVSxlQUFlLEtBQUssR0FBRztBQUNyQyxZQUFJLFVBQVUsNkJBQTZCLElBQUksTUFBTSxJQUFJO0FBQ3pELGNBQU0sS0FBSyxlQUFlLE1BQU0sR0FBRztBQUNuQyxjQUFNLEtBQUssNkJBQTZCLE1BQU8sTUFBTSxJQUFJO0FBQ3pELFlBQUksUUFBUSxLQUFLLEVBQUUsUUFBUSxJQUFJO0FBQy9CLFlBQUksTUFBTSxHQUFHO0FBQ2IsWUFBSSxLQUFLLE1BQU0sSUFBSTtBQUduQixjQUFNLFFBQVEsSUFBSSxpQkFBaUI7QUFDbkMsY0FBTSxRQUFRLElBQUksV0FBVztBQUM3QixjQUFNLE9BQU87QUFDYixjQUFNLFVBQVUsZUFBZSxLQUFLLEdBQUc7QUFDdkMsY0FBTSxVQUFVLDZCQUE2QixNQUFNLE1BQU0sSUFBSTtBQUM3RCxjQUFNLEtBQUssZUFBZSxNQUFNLEdBQUc7QUFDbkMsY0FBTSxLQUFLLDZCQUE2QixNQUFPLE1BQU0sSUFBSTtBQUN6RCxjQUFNLFFBQVEsS0FBSyxFQUFFLFFBQVEsSUFBSTtBQUNqQyxjQUFNLE1BQU0sR0FBRztBQUNmLGNBQU0sS0FBSyxNQUFNLElBQUk7QUFBQSxNQUN2QixDQUFDO0FBQUEsSUFDSDtBQUFBLElBRU8scUJBQTJCO0FBQ2hDLFdBQUssUUFBUSxDQUFDLEtBQUssTUFBTSxRQUFRO0FBQy9CLGNBQU0sYUFBYSxLQUFLLE1BQU0sSUFBSSxhQUFhLElBQUk7QUFDbkQsY0FBTSxNQUFNLElBQUksYUFBYSxHQUFHLFlBQVksSUFBSSxVQUFVO0FBQzFELGNBQU0sT0FBTyxJQUFJLGVBQWUsQ0FBQztBQUNqQyxpQkFBUyxJQUFJLEdBQUcsSUFBSSxZQUFZLEtBQUs7QUFDbkMsZUFBSyxDQUFDLEtBQUssS0FBSyxPQUFPLElBQUksSUFBSSxLQUFLLEtBQUssSUFBSyxJQUFJLGFBQWMsS0FBSyxFQUFFO0FBQUEsUUFDekU7QUFDQSxjQUFNLFFBQVEsSUFBSSxtQkFBbUI7QUFDckMsY0FBTSxTQUFTO0FBQ2YsY0FBTSxTQUFTLElBQUksbUJBQW1CO0FBQ3RDLGVBQU8sT0FBTztBQUNkLGVBQU8sVUFBVSxlQUFlLEtBQUssR0FBRztBQUN4QyxlQUFPLFVBQVUsNkJBQTZCLE1BQU0sTUFBTSxJQUFJO0FBQzlELGVBQU8sVUFBVSw2QkFBNkIsS0FBSyxNQUFNLElBQUk7QUFDN0QsZUFBTyxFQUFFLFFBQVE7QUFDakIsY0FBTSxPQUFPLElBQUksV0FBVztBQUM1QixhQUFLLEtBQUssZUFBZSxNQUFNLEdBQUc7QUFDbEMsYUFBSyxLQUFLLDZCQUE2QixNQUFPLE1BQU0sSUFBSTtBQUN4RCxjQUFNLFFBQVEsTUFBTSxFQUFFLFFBQVEsSUFBSSxFQUFFLFFBQVEsSUFBSTtBQUNoRCxjQUFNLE1BQU0sR0FBRztBQUFBLE1BQ2pCLENBQUM7QUFBQSxJQUNIO0FBQUEsSUFFTyxpQkFBdUI7QUFDNUIsV0FBSyxRQUFRLENBQUMsS0FBSyxNQUFNLFFBQVE7QUFDL0IsU0FBQyxHQUFHLElBQUksRUFBRSxRQUFRLENBQUMsV0FBVztBQUM1QixnQkFBTSxJQUFJLE1BQU07QUFDaEIsZ0JBQU0sTUFBTSxJQUFJLGlCQUFpQjtBQUNqQyxnQkFBTSxPQUFPLElBQUksV0FBVztBQUM1QixjQUFJLE9BQU87QUFDWCxjQUFJLFVBQVUsZUFBZSxLQUFLLENBQUM7QUFDbkMsZ0JBQU0sU0FBUyxJQUFJLG1CQUFtQjtBQUN0QyxpQkFBTyxPQUFPO0FBQ2QsaUJBQU8sVUFBVSxRQUFRO0FBQ3pCLGVBQUssS0FBSyxlQUFlLEtBQUssQ0FBQztBQUMvQixlQUFLLEtBQUssNkJBQTZCLE1BQU8sSUFBSSxHQUFHO0FBQ3JELGNBQUksUUFBUSxNQUFNLEVBQUUsUUFBUSxJQUFJLEVBQUUsUUFBUSxJQUFJO0FBQzlDLGNBQUksTUFBTSxDQUFDO0FBQ1gsY0FBSSxLQUFLLElBQUksSUFBSTtBQUFBLFFBQ25CLENBQUM7QUFBQSxNQUNILENBQUM7QUFBQSxJQUNIO0FBQUEsSUFFTyxhQUFhLEtBQXFCO0FBQ3ZDLFVBQUksUUFBUSxTQUFVO0FBQ3RCLFdBQUssUUFBUSxDQUFDLEtBQUssTUFBTSxRQUFRO0FBQy9CLGNBQU0sTUFBTSxJQUFJLGlCQUFpQjtBQUNqQyxjQUFNLE9BQU8sSUFBSSxXQUFXO0FBQzVCLFlBQUksT0FBTztBQUNYLFlBQUksUUFBUSxrQkFBa0I7QUFDNUIsY0FBSSxVQUFVLGVBQWUsS0FBSyxHQUFHO0FBQ3JDLGNBQUksVUFBVSw2QkFBNkIsS0FBSyxNQUFNLElBQUk7QUFBQSxRQUM1RCxPQUFPO0FBQ0wsY0FBSSxVQUFVLGVBQWUsS0FBSyxHQUFHO0FBQ3JDLGNBQUksVUFBVSw2QkFBNkIsS0FBSyxNQUFNLElBQUk7QUFBQSxRQUM1RDtBQUNBLGFBQUssS0FBSyxlQUFlLE1BQU0sR0FBRztBQUNsQyxhQUFLLEtBQUssNkJBQTZCLE1BQU8sTUFBTSxHQUFHO0FBQ3ZELFlBQUksUUFBUSxJQUFJLEVBQUUsUUFBUSxJQUFJO0FBQzlCLFlBQUksTUFBTSxHQUFHO0FBQ2IsWUFBSSxLQUFLLE1BQU0sSUFBSTtBQUFBLE1BQ3JCLENBQUM7QUFBQSxJQUNIO0FBQUEsSUFFTyxpQkFBdUI7QUFDNUIsV0FBSyxRQUFRLENBQUMsS0FBSyxNQUFNLFFBQVE7QUFDL0IsY0FBTSxRQUFRLENBQUMsS0FBSyxRQUFRLFFBQVEsR0FBRztBQUN2QyxjQUFNLFFBQVEsQ0FBQyxHQUFHLFFBQVE7QUFDeEIsZ0JBQU0sSUFBSSxNQUFNLE1BQU07QUFDdEIsZ0JBQU0sTUFBTSxJQUFJLGlCQUFpQjtBQUNqQyxnQkFBTSxPQUFPLElBQUksV0FBVztBQUM1QixjQUFJLE9BQU87QUFDWCxjQUFJLFVBQVUsZUFBZSxHQUFHLENBQUM7QUFDakMsZUFBSyxLQUFLLGVBQWUsTUFBTSxDQUFDO0FBQ2hDLGVBQUssS0FBSyw2QkFBNkIsTUFBTyxJQUFJLEdBQUc7QUFDckQsY0FBSSxRQUFRLElBQUksRUFBRSxRQUFRLElBQUk7QUFDOUIsY0FBSSxNQUFNLENBQUM7QUFDWCxjQUFJLEtBQUssSUFBSSxJQUFJO0FBQUEsUUFDbkIsQ0FBQztBQUFBLE1BQ0gsQ0FBQztBQUFBLElBQ0g7QUFBQSxJQUVPLGVBQXFCO0FBQzFCLFdBQUssUUFBUSxDQUFDLEtBQUssTUFBTSxRQUFRO0FBQy9CLGNBQU0sUUFBUSxDQUFDLEtBQUssUUFBUSxRQUFRLEdBQUc7QUFDdkMsY0FBTSxRQUFRLENBQUMsR0FBRyxRQUFRO0FBQ3hCLGdCQUFNLElBQUksTUFBTSxNQUFNO0FBQ3RCLGdCQUFNLE1BQU0sSUFBSSxpQkFBaUI7QUFDakMsZ0JBQU0sT0FBTyxJQUFJLFdBQVc7QUFDNUIsY0FBSSxPQUFPO0FBQ1gsY0FBSSxVQUFVLGVBQWUsR0FBRyxDQUFDO0FBQ2pDLGdCQUFNLFNBQVMsSUFBSSxtQkFBbUI7QUFDdEMsaUJBQU8sT0FBTztBQUNkLGlCQUFPLFVBQVUsUUFBUTtBQUN6QixlQUFLLEtBQUssZUFBZSxNQUFNLENBQUM7QUFDaEMsZUFBSyxLQUFLLDZCQUE2QixNQUFPLElBQUksSUFBSTtBQUN0RCxjQUFJLFFBQVEsTUFBTSxFQUFFLFFBQVEsSUFBSSxFQUFFLFFBQVEsSUFBSTtBQUM5QyxjQUFJLE1BQU0sQ0FBQztBQUNYLGNBQUksS0FBSyxJQUFJLElBQUk7QUFBQSxRQUNuQixDQUFDO0FBQUEsTUFDSCxDQUFDO0FBQUEsSUFDSDtBQUFBLEVBQ0Y7OztBQ3hNTyxNQUFNLGlCQUFpQyxDQUFDLFNBQVMsV0FBVyxRQUFRO0FBRXBFLE1BQU0sb0JBQWtEO0FBQUEsSUFDN0QsT0FBTztBQUFBLElBQ1AsU0FBUztBQUFBLElBQ1QsUUFBUTtBQUFBLEVBQ1Y7QUFFTyxNQUFNLG1CQUFpRDtBQUFBLElBQzVELE9BQU87QUFBQSxJQUNQLFNBQVM7QUFBQSxJQUNULFFBQVE7QUFBQSxFQUNWO0FBRU8sTUFBTSxrQkFBZ0M7QUFBQSxJQUMzQztBQUFBLE1BQ0UsSUFBSTtBQUFBLE1BQ0osS0FBSztBQUFBLE1BQ0wsT0FBTztBQUFBLE1BQ1AsYUFBYTtBQUFBLElBQ2Y7QUFBQSxJQUNBO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixLQUFLO0FBQUEsTUFDTCxPQUFPO0FBQUEsTUFDUCxhQUFhO0FBQUEsSUFDZjtBQUFBLElBQ0E7QUFBQSxNQUNFLElBQUk7QUFBQSxNQUNKLEtBQUs7QUFBQSxNQUNMLE9BQU87QUFBQSxNQUNQLGFBQWE7QUFBQSxJQUNmO0FBQUEsSUFDQTtBQUFBLE1BQ0UsSUFBSTtBQUFBLE1BQ0osS0FBSztBQUFBLE1BQ0wsT0FBTztBQUFBLE1BQ1AsYUFBYTtBQUFBLElBQ2Y7QUFBQSxJQUNBO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixLQUFLO0FBQUEsTUFDTCxPQUFPO0FBQUEsTUFDUCxhQUFhO0FBQUEsSUFDZjtBQUFBLElBQ0E7QUFBQSxNQUNFLElBQUk7QUFBQSxNQUNKLEtBQUs7QUFBQSxNQUNMLE9BQU87QUFBQSxNQUNQLGFBQWE7QUFBQSxJQUNmO0FBQUEsRUFDRjs7O0FDMUtPLE1BQU0sZUFBZTtBQUM1QixNQUFNLGVBQWU7QUFDckIsTUFBTSxtQkFBbUI7QUFFbEIsTUFBTSxhQUFOLE1BQWlCO0FBQUEsSUFDZixTQUFzQjtBQUFBLElBQ3RCLFFBQVE7QUFBQSxJQUNSLGFBQWE7QUFBQSxJQUNiLGdCQUFnQjtBQUFBLElBQ2hCLFNBQVM7QUFBQSxJQUNULFVBQVU7QUFBQSxJQUNWLFFBQVE7QUFBQSxJQUNSLFlBQVk7QUFBQSxJQUNaLFlBQVk7QUFBQSxJQUNaLG9CQUFvQjtBQUFBLElBQ3BCLE9BQU87QUFBQSxJQUNQLGFBQWE7QUFBQSxJQUNiLGlCQUFpQjtBQUFBLElBRWpCLFdBQXFCO0FBQUEsSUFDckIsV0FBVztBQUFBLElBQ1gscUJBQXFCO0FBQUEsSUFDckIsa0JBQWtCO0FBQUEsSUFFbEIsZ0JBQWdCO0FBQUEsSUFDaEIsbUJBQW1CO0FBQUEsSUFDbkIsZ0JBQWdCO0FBQUEsSUFDaEIsbUJBQW1CO0FBQUEsSUFFbkIsZ0JBQWdCO0FBQUEsSUFDaEIsaUJBQWlCO0FBQUEsSUFFakIsV0FBd0IsQ0FBQztBQUFBLElBQ3pCLFNBQWtCLENBQUM7QUFBQSxJQUNuQixlQUE4QixDQUFDO0FBQUEsSUFDL0IsWUFBd0IsQ0FBQztBQUFBLElBQ3pCLGFBQTZCLENBQUM7QUFBQSxJQUM5QixnQkFBZ0MsQ0FBQztBQUFBLElBQ2pDLGFBQTBCLENBQUM7QUFBQSxJQUMzQixVQUFvQixDQUFDO0FBQUEsSUFDckI7QUFBQSxJQUNBO0FBQUEsSUFDQSxrQkFBZ0MsQ0FBQztBQUFBLElBQ2pDLFFBQW9CLEVBQUUsTUFBTSxJQUFJLE1BQU0sUUFBUSxPQUFPLEVBQUU7QUFBQSxJQUV0RCxlQUFlO0FBQUEsSUFDZjtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFFUixZQUNFLE9BQ0EsV0FDQTtBQUNBLFdBQUssUUFBUTtBQUNiLFdBQUssaUJBQWlCLFdBQVc7QUFDakMsV0FBSyxrQkFBa0IsV0FBVztBQUVsQyxXQUFLLFVBQVUsS0FBSyxxQkFBcUI7QUFDekMsV0FBSyxXQUFXLEtBQUssc0JBQXNCO0FBQzNDLFdBQUssVUFBVSxLQUFLLGNBQWM7QUFDbEMsV0FBSyxrQkFBa0I7QUFBQSxJQUN6QjtBQUFBLElBRVEsdUJBQStEO0FBQ3JFLGFBQU87QUFBQSxRQUNMLE9BQU87QUFBQSxVQUNMLElBQUk7QUFBQSxVQUNKLFFBQVE7QUFBQSxVQUNSLFVBQVU7QUFBQSxVQUNWLFVBQVU7QUFBQSxVQUNWLFVBQVU7QUFBQSxVQUNWLGFBQWE7QUFBQSxVQUNiLE1BQU07QUFBQSxVQUNOLGtCQUFrQjtBQUFBLFFBQ3BCO0FBQUEsUUFDQSxTQUFTO0FBQUEsVUFDUCxJQUFJO0FBQUEsVUFDSixRQUFRO0FBQUEsVUFDUixVQUFVO0FBQUEsVUFDVixVQUFVO0FBQUEsVUFDVixVQUFVO0FBQUEsVUFDVixhQUFhO0FBQUEsVUFDYixNQUFNO0FBQUEsVUFDTixrQkFBa0I7QUFBQSxRQUNwQjtBQUFBLFFBQ0EsUUFBUTtBQUFBLFVBQ04sSUFBSTtBQUFBLFVBQ0osUUFBUTtBQUFBLFVBQ1IsVUFBVTtBQUFBLFVBQ1YsVUFBVTtBQUFBLFVBQ1YsVUFBVTtBQUFBLFVBQ1YsYUFBYTtBQUFBLFVBQ2IsTUFBTTtBQUFBLFVBQ04sa0JBQWtCO0FBQUEsUUFDcEI7QUFBQSxNQUNGO0FBQUEsSUFDRjtBQUFBLElBRVEsd0JBQW1EO0FBQ3pELGFBQU87QUFBQSxRQUNMLG1CQUFtQjtBQUFBLFFBQ25CLGVBQWU7QUFBQSxRQUNmLFdBQVc7QUFBQSxRQUNYLGdCQUFnQjtBQUFBLFFBQ2hCLGdCQUFnQjtBQUFBLFFBQ2hCLGNBQWM7QUFBQSxNQUNoQjtBQUFBLElBQ0Y7QUFBQSxJQUVRLGdCQUEwQjtBQUNoQyxZQUFNLE1BQWdCLENBQUM7QUFDdkIsWUFBTSxPQUFRLEtBQUssS0FBSyxJQUFLO0FBQzdCLGVBQVMsSUFBSSxHQUFHLElBQUksY0FBYyxLQUFLO0FBQ3JDLFlBQUksS0FBSztBQUFBLFVBQ1AsT0FBTztBQUFBLFVBQ1AsWUFBWSxJQUFJLE9BQU8sS0FBSyxLQUFLO0FBQUEsVUFDakMsV0FBVyxJQUFJLEtBQUssT0FBTyxLQUFLLEtBQUs7QUFBQSxVQUNyQyxhQUFhO0FBQUEsVUFDYixXQUFXO0FBQUEsVUFDWCxnQkFBZ0I7QUFBQSxVQUNoQixtQkFBbUI7QUFBQSxVQUNuQixhQUFhO0FBQUEsVUFDYixlQUFlO0FBQUEsVUFDZixjQUFjO0FBQUEsVUFDZCxhQUFhO0FBQUEsUUFDZixDQUFDO0FBQUEsTUFDSDtBQUNBLGFBQU87QUFBQSxJQUNUO0FBQUEsSUFFTyxvQkFBMEI7QUFDL0IsV0FBSyxXQUFXLENBQUM7QUFDakIsV0FBSyxTQUFTLENBQUM7QUFDZixXQUFLLGVBQWUsQ0FBQztBQUNyQixXQUFLLFlBQVksQ0FBQztBQUNsQixXQUFLLGFBQWEsQ0FBQztBQUNuQixXQUFLLGdCQUFnQixDQUFDO0FBQ3RCLFdBQUssYUFBYSxDQUFDO0FBRW5CLGVBQVMsSUFBSSxHQUFHLElBQUksSUFBSSxLQUFLO0FBQzNCLGNBQU0sSUFBSSxLQUFLLEtBQUssS0FBSyxPQUFPLENBQUMsSUFBSTtBQUNyQyxjQUFNLFFBQVEsS0FBSyxPQUFPLElBQUksS0FBSyxLQUFLO0FBQ3hDLGNBQU0sTUFBOEMsQ0FBQztBQUNyRCxZQUFJLElBQUksRUFBRyxLQUFJLFFBQVE7QUFBQSxpQkFDZCxNQUFNLEVBQUcsS0FBSSxVQUFVO0FBQ2hDLGFBQUssZUFBZSxLQUFLLElBQUksS0FBSyxJQUFJLEdBQUcsS0FBSyxJQUFJLEtBQUssSUFBSSxHQUFHLEdBQUc7QUFBQSxNQUNuRTtBQUFBLElBQ0Y7QUFBQSxJQUVPLGVBQXFCO0FBQzFCLFdBQUssU0FBUztBQUNkLFdBQUssUUFBUTtBQUNiLFdBQUssU0FBUztBQUNkLFdBQUssVUFBVTtBQUNmLFdBQUssUUFBUTtBQUNiLFdBQUssb0JBQW9CO0FBQ3pCLFdBQUsscUJBQXFCO0FBQzFCLFdBQUssZ0JBQWdCO0FBQ3JCLFdBQUssZ0JBQWdCO0FBQ3JCLFdBQUssVUFBVSxLQUFLLHFCQUFxQjtBQUN6QyxXQUFLLFdBQVcsS0FBSyxzQkFBc0I7QUFDM0MsV0FBSyxVQUFVLEtBQUssY0FBYztBQUNsQyxXQUFLLFdBQVcsQ0FBQztBQUNqQixXQUFLLFNBQVMsZ0RBQTZDLFFBQVEsQ0FBRztBQUN0RSxXQUFLLGlCQUFpQjtBQUFBLElBQ3hCO0FBQUEsSUFFTyxXQUFXLFVBQXdCO0FBQ3hDLFdBQUssUUFBUTtBQUNiLFdBQUssZ0JBQWdCLEtBQUssSUFBSSxJQUFJLE1BQU0sV0FBVyxLQUFLLENBQUM7QUFDekQsV0FBSyxhQUFhLEtBQUs7QUFDdkIsV0FBSyxXQUFXO0FBQ2hCLFdBQUssV0FBVyxLQUFLLEtBQUssT0FBTyxJQUFJO0FBQ3JDLFdBQUssa0JBQWtCLEtBQUssSUFBSSxLQUFLLE1BQU0sV0FBVyxHQUFHO0FBQ3pELFdBQUsscUJBQXFCO0FBQzFCLFdBQUssU0FBUyxDQUFDO0FBQ2YsV0FBSyxlQUFlLENBQUM7QUFDckIsV0FBSyxhQUFhLENBQUM7QUFDbkIsV0FBSyxhQUFhLENBQUM7QUFFbkIsaUJBQVcsS0FBSyxLQUFLLFNBQVM7QUFDNUIsVUFBRSxjQUFjO0FBQ2hCLFVBQUUsaUJBQWlCO0FBQ25CLFVBQUUsY0FBYztBQUNoQixVQUFFLGdCQUFnQjtBQUNsQixVQUFFLGVBQWU7QUFBQSxNQUNuQjtBQUdBLFdBQUssV0FBVyxDQUFDO0FBQ2pCLFlBQU0sWUFBWSxLQUFLLElBQUksSUFBSSxLQUFLLFdBQVcsQ0FBQztBQUNoRCxZQUFNLGlCQUFpQixLQUFLLElBQUksS0FBSyxNQUFNLFlBQVksSUFBSSxHQUFHLElBQUksV0FBVyxDQUFDO0FBRTlFLGVBQVMsSUFBSSxHQUFHLElBQUksV0FBVyxLQUFLO0FBQ2xDLGNBQU0sSUFBSSxPQUFPLEtBQUssS0FBSyxLQUFLLE9BQU8sQ0FBQyxJQUFJO0FBQzVDLGNBQU0sUUFBUSxLQUFLLE9BQU8sSUFBSSxLQUFLLEtBQUs7QUFDeEMsY0FBTSxNQUE4QyxDQUFDO0FBQ3JELFlBQUksSUFBSSxnQkFBZ0I7QUFDdEIsZ0JBQU0sVUFBVSxlQUFlLElBQUksZUFBZSxNQUFNO0FBQ3hELGNBQUksT0FBTyxJQUFJO0FBQ2YsY0FBSSxZQUFZLEtBQUssSUFBSSxNQUFNLEdBQUc7QUFDaEMsZ0JBQUksZ0JBQWdCLElBQUksS0FBSyxlQUFlLE1BQU0sQ0FBQyxJQUFJO0FBQUEsVUFDekQ7QUFBQSxRQUNGO0FBQ0EsYUFBSyxlQUFlLEtBQUssSUFBSSxLQUFLLElBQUksR0FBRyxLQUFLLElBQUksS0FBSyxJQUFJLEdBQUcsR0FBRztBQUFBLE1BQ25FO0FBRUEsV0FBSyxVQUFVLEtBQUssSUFBSSxLQUFLLEtBQUssVUFBVSxFQUFFO0FBQzlDLFdBQUssU0FBUztBQUNkLFdBQUssU0FBUyxTQUFTLFFBQVEsK0JBQTRCLFFBQVEsR0FBRztBQUN0RSxXQUFLLGlCQUFpQjtBQUFBLElBQ3hCO0FBQUEsSUFFUSxlQUNOLEdBQ0EsR0FDQSxZQUNXO0FBQ1gsWUFBTSxTQUEyQixDQUFDLFlBQVksVUFBVSxhQUFhO0FBQ3JFLFlBQU0sUUFBUSxPQUFPLEtBQUssTUFBTSxLQUFLLE9BQU8sSUFBSSxPQUFPLE1BQU0sQ0FBQztBQUM5RCxZQUFNLFFBQVEsS0FBSyxPQUFPLElBQUksS0FBSyxLQUFLO0FBQ3hDLFlBQU0sUUFBUSxRQUFRLEtBQUssT0FBTyxJQUFJO0FBQ3RDLFlBQU0sTUFBcUM7QUFBQSxRQUN6QyxPQUFPLFFBQVEsWUFBWSxLQUFLO0FBQUEsUUFDaEMsU0FBUyxRQUFRLFlBQVksT0FBTztBQUFBLFFBQ3BDLFFBQVEsUUFBUSxZQUFZLE1BQU07QUFBQSxNQUNwQztBQUNBLFlBQU0sV0FBVyxLQUFLLGlCQUFpQixHQUFHO0FBQzFDLFlBQU0sUUFBUSxNQUFNLFdBQVc7QUFDL0IsWUFBTSxJQUFlO0FBQUEsUUFDbkIsSUFBSSxLQUFLO0FBQUEsUUFDVDtBQUFBLFFBQ0E7QUFBQSxRQUNBLElBQUksS0FBSyxJQUFJLEtBQUssSUFBSTtBQUFBLFFBQ3RCLElBQUksS0FBSyxJQUFJLEtBQUssSUFBSTtBQUFBLFFBQ3RCO0FBQUEsUUFDQSxPQUFPLEtBQUssT0FBTyxJQUFJLE9BQU87QUFBQSxRQUM5QixRQUFRLFVBQVUsYUFBYSxRQUFRLFVBQVUsZ0JBQWdCLE9BQU87QUFBQSxRQUN4RTtBQUFBLFFBQ0EsSUFBSTtBQUFBLFFBQ0o7QUFBQSxRQUNBLGFBQWE7QUFBQSxRQUNiLGFBQWEsTUFBTSxLQUFLLE9BQU8sSUFBSTtBQUFBLFFBQ25DLGlCQUFpQixNQUFNLEtBQUssT0FBTyxJQUFJO0FBQUEsUUFDdkMsWUFBWTtBQUFBLFFBQ1osYUFBYTtBQUFBLFFBQ2IsS0FBSztBQUFBLFFBQ0wsYUFBYSxLQUFLLGNBQWMsR0FBRyxDQUFDO0FBQUEsUUFDcEMsV0FBVztBQUFBLE1BQ2I7QUFDQSxXQUFLLFNBQVMsS0FBSyxDQUFDO0FBQ3BCLGFBQU87QUFBQSxJQUNUO0FBQUEsSUFFTyxpQkFBaUIsS0FBNEM7QUFDbEUsY0FBUSxJQUFJLFFBQVEsSUFBSSxNQUFNLElBQUksVUFBVSxJQUFJLE1BQU0sSUFBSSxTQUFTLElBQUk7QUFBQSxJQUN6RTtBQUFBLElBRU8sbUJBQTJCO0FBQ2hDLFVBQUksS0FBSyxTQUFTLFdBQVcsRUFBRyxRQUFPO0FBQ3ZDLFVBQUksWUFBWTtBQUNoQixpQkFBVyxLQUFLLEtBQUssVUFBVTtBQUM3QixZQUFJLEtBQUssaUJBQWlCLEVBQUUsV0FBVyxJQUFJLEVBQUc7QUFBQSxNQUNoRDtBQUNBLGFBQU8sS0FBSyxNQUFPLFlBQVksS0FBSyxTQUFTLFNBQVUsR0FBRztBQUFBLElBQzVEO0FBQUEsSUFFTyxvQkFBNEI7QUFDakMsVUFBSSxZQUFZO0FBQ2hCLGlCQUFXLEtBQUssS0FBSyxVQUFVO0FBQzdCLFlBQUksS0FBSyxpQkFBaUIsRUFBRSxXQUFXLElBQUksRUFBRztBQUFBLE1BQ2hEO0FBQ0EsYUFBTztBQUFBLElBQ1Q7QUFBQSxJQUVPLG1CQUFtQztBQUN4QyxhQUFPLGVBQWUsT0FBTyxDQUFDLE9BQU8sS0FBSyxRQUFRLEVBQUUsRUFBRSxNQUFNO0FBQUEsSUFDOUQ7QUFBQSxJQUVPLGdCQUF3QjtBQUM3QixhQUFPLEtBQUssSUFBSSxHQUFHLEtBQUssTUFBTSxLQUFLLEtBQUssSUFBSSxNQUFNLEtBQUssU0FBUyxhQUFhLENBQUMsQ0FBQztBQUFBLElBQ2pGO0FBQUEsSUFFTyxjQUFjLEdBQVcsR0FBbUI7QUFDakQsVUFBSSxRQUFRLEtBQUssTUFBTSxHQUFHLENBQUMsSUFBSSxLQUFLLEtBQUs7QUFDekMsVUFBSSxRQUFRLEVBQUcsVUFBUyxLQUFLLEtBQUs7QUFDbEMsWUFBTSxNQUFNLEtBQUssTUFBTyxTQUFTLEtBQUssS0FBSyxLQUFNLFlBQVksSUFBSTtBQUNqRSxhQUFPO0FBQUEsSUFDVDtBQUFBLElBRU8sU0FBUyxNQUFjLE1BQXFDLFdBQVcsS0FBVztBQUN2RixXQUFLLFFBQVEsRUFBRSxNQUFNLE1BQU0sT0FBTyxTQUFTO0FBQUEsSUFDN0M7QUFBQSxJQUVPLGlCQUFpQixJQUEyQjtBQUNqRCxVQUFJLEtBQUssV0FBVyxVQUFXLFFBQU87QUFDdEMsWUFBTSxTQUFTLEtBQUssUUFBUSxFQUFFO0FBRTlCLFVBQUksT0FBTyxRQUFRO0FBRWpCLGNBQU0sV0FBVyxPQUFPLFlBQVksUUFBUSxPQUFPLFdBQVc7QUFDOUQsZUFBTyxTQUFTO0FBQ2hCLGVBQU8sV0FBVztBQUNsQixlQUFPLFdBQVc7QUFFbEIsWUFBSSxVQUFVO0FBQ1osZUFBSyxxQkFBcUIsRUFBRTtBQUFBLFFBQzlCLE9BQU87QUFDTCxlQUFLLE1BQU0sWUFBWTtBQUFBLFFBQ3pCO0FBQ0EsYUFBSyxpQkFBaUI7QUFDdEIsZUFBTztBQUFBLE1BQ1Q7QUFFQSxVQUFJLE9BQU8sV0FBVyxFQUFHLFFBQU87QUFDaEMsVUFBSSxLQUFLLFVBQVUsT0FBTyxNQUFNO0FBQzlCLGFBQUssU0FBUyw0QkFBNEIsUUFBUSxHQUFHO0FBQ3JELGVBQU87QUFBQSxNQUNUO0FBRUEsV0FBSyxXQUFXLE9BQU87QUFDdkIsYUFBTyxTQUFTO0FBQ2hCLGFBQU8sV0FBVztBQUNsQixZQUFNLGFBQWEsS0FBSyxJQUFJLEtBQUssS0FBSyxTQUFTLGlCQUFpQjtBQUNoRSxhQUFPLFlBQVksT0FBTyxVQUFVLE1BQU0sT0FBTyxZQUFZLElBQU0sT0FBTztBQUMxRSxXQUFLLE1BQU0sb0JBQW9CLEVBQUU7QUFFakMsWUFBTSxZQUFZLEtBQUssaUJBQWlCO0FBQ3hDLFVBQUksVUFBVSxVQUFVLEdBQUc7QUFDekIsYUFBSyxTQUFTLHlCQUF5QixVQUFVLE1BQU0sZUFBZSxXQUFXLEdBQUc7QUFDcEYsYUFBSyxnQkFBZ0IsR0FBRyxPQUFPLGtCQUFrQixTQUFTO0FBQUEsTUFDNUQsT0FBTztBQUNMLGFBQUssU0FBUyxHQUFHLGlCQUFpQixFQUFFLEVBQUUsWUFBWSxDQUFDLDBDQUF1QyxRQUFRLEdBQUc7QUFBQSxNQUN2RztBQUVBLFdBQUssaUJBQWlCO0FBQ3RCLGFBQU87QUFBQSxJQUNUO0FBQUEsSUFFUSxxQkFBcUIsSUFBd0I7QUFDbkQsV0FBSyxxQkFBcUI7QUFDMUIsV0FBSyxhQUFhO0FBQ2xCLFdBQUssaUJBQWlCO0FBQ3RCLFdBQUssTUFBTSxrQkFBa0I7QUFDN0IsV0FBSztBQUFBLFFBQ0gsbUJBQW1CLGlCQUFpQixFQUFFLEVBQUUsWUFBWSxDQUFDO0FBQUEsUUFDckQ7QUFBQSxRQUNBO0FBQUEsTUFDRjtBQUdBLFlBQU0sYUFBYSxLQUFLLFNBQVMsT0FBTyxDQUFDLE1BQU0sQ0FBQyxFQUFFLFlBQVksRUFBRSxDQUFDO0FBQ2pFLFlBQU0sY0FBYyxLQUFLLElBQUksR0FBRyxLQUFLLElBQUksR0FBRyxLQUFLLEtBQUssV0FBVyxTQUFTLElBQUksQ0FBQyxDQUFDO0FBQ2hGLGVBQVMsSUFBSSxHQUFHLElBQUksZUFBZSxXQUFXLFNBQVMsR0FBRyxLQUFLO0FBQzdELGNBQU0sTUFBTSxLQUFLLE1BQU0sS0FBSyxPQUFPLElBQUksV0FBVyxNQUFNO0FBQ3hELGNBQU0sSUFBSSxXQUFXLE9BQU8sS0FBSyxDQUFDLEVBQUUsQ0FBQztBQUNyQyxVQUFFLFlBQVksRUFBRSxJQUFJO0FBQ3BCLFVBQUUsU0FBUztBQUNYLFVBQUUsS0FBSyxFQUFFO0FBQ1QsVUFBRSxhQUFhO0FBQ2YsVUFBRSxrQkFBa0I7QUFDcEIsYUFBSyxhQUFhLEtBQUs7QUFBQSxVQUNyQixHQUFHLEVBQUU7QUFBQSxVQUNMLEdBQUcsRUFBRTtBQUFBLFVBQ0wsUUFBUSxFQUFFO0FBQUEsVUFDVixXQUFXO0FBQUEsVUFDWCxZQUFZO0FBQUEsVUFDWixPQUFPO0FBQUEsUUFDVCxDQUFDO0FBQUEsTUFDSDtBQUVBLFdBQUssZ0JBQWdCLEdBQUcsR0FBRyxtQkFBbUIsU0FBUztBQUFBLElBQ3pEO0FBQUEsSUFFTyxlQUF3QjtBQUM3QixVQUFJLEtBQUssV0FBVyxVQUFXLFFBQU87QUFDdEMsWUFBTSxPQUFPO0FBQ2IsVUFBSSxLQUFLLGdCQUFnQixLQUFLLEtBQUssVUFBVSxLQUFNLFFBQU87QUFFMUQsV0FBSyxXQUFXO0FBQ2hCLFdBQUssZ0JBQWdCLEtBQUs7QUFDMUIsWUFBTSxRQUFRLElBQUksS0FBSyxTQUFTLGlCQUFpQjtBQUNqRCxZQUFNLFdBQVcsSUFBTSxLQUFLLFNBQVMsaUJBQWlCO0FBRXRELGVBQVMsSUFBSSxHQUFHLElBQUksT0FBTyxLQUFLO0FBQzlCLGNBQU0sUUFBUyxJQUFJLFFBQVMsS0FBSyxLQUFLLElBQUksS0FBSyxPQUFPLElBQUk7QUFDMUQsYUFBSyxPQUFPLEtBQUs7QUFBQSxVQUNmLElBQUksS0FBSztBQUFBLFVBQ1QsR0FBRyxLQUFLLElBQUksS0FBSyxJQUFJO0FBQUEsVUFDckIsR0FBRyxLQUFLLElBQUksS0FBSyxJQUFJO0FBQUEsVUFDckIsSUFBSSxLQUFLLElBQUksS0FBSyxJQUFJO0FBQUEsVUFDdEIsSUFBSSxLQUFLLElBQUksS0FBSyxJQUFJO0FBQUEsVUFDdEI7QUFBQSxVQUNBLFVBQVU7QUFBQSxVQUNWLE1BQU07QUFBQSxVQUNOLFNBQVM7QUFBQSxRQUNYLENBQUM7QUFBQSxNQUNIO0FBRUEsV0FBSyxNQUFNLGdCQUFnQjtBQUMzQixXQUFLLFNBQVMseURBQXNELFdBQVcsR0FBRztBQUNsRixXQUFLLGdCQUFnQixHQUFHLE9BQU8sSUFBSSxLQUFLLFdBQVcsU0FBUztBQUM1RCxXQUFLLGlCQUFpQjtBQUN0QixhQUFPO0FBQUEsSUFDVDtBQUFBLElBRU8sY0FBdUI7QUFDNUIsVUFBSSxLQUFLLFdBQVcsVUFBVyxRQUFPO0FBQ3RDLFlBQU0sT0FBTztBQUNiLFVBQUksS0FBSyxnQkFBZ0IsS0FBSyxLQUFLLFVBQVUsS0FBTSxRQUFPO0FBRTFELFdBQUssV0FBVztBQUNoQixZQUFNLFVBQVUsS0FBSyxJQUFJLE1BQU0sS0FBSyxTQUFTLFlBQVk7QUFDekQsV0FBSyxnQkFBZ0IsS0FBSyxtQkFBbUI7QUFFN0MsV0FBSyxXQUFXLEtBQUs7QUFBQSxRQUNuQixRQUFRO0FBQUEsUUFDUixXQUFXO0FBQUEsUUFDWCxNQUFNO0FBQUEsUUFDTixTQUFTO0FBQUEsTUFDWCxDQUFDO0FBRUQsWUFBTSxhQUFhLElBQU0sS0FBSyxTQUFTLGVBQWU7QUFDdEQsVUFBSSxVQUFVO0FBQ2QsWUFBTSxZQUF5QixDQUFDO0FBRWhDLGlCQUFXLEtBQUssS0FBSyxVQUFVO0FBQzdCLGNBQU0sV0FBVyxLQUFLLGlCQUFpQixFQUFFLFdBQVc7QUFFcEQsY0FBTSxVQUFVLGFBQWEsSUFBSSxNQUFNLGFBQWEsSUFBSSxLQUFLLE1BQU07QUFDbkUsVUFBRSxNQUFNO0FBQ1IsVUFBRSxjQUFjO0FBQ2hCLFlBQUksRUFBRSxNQUFNLEdBQUc7QUFDYjtBQUNBLGVBQUssV0FBVyxFQUFFLEdBQUcsRUFBRSxHQUFHLFdBQVcsQ0FBQztBQUFBLFFBQ3hDLE9BQU87QUFFTCxnQkFBTSxPQUFPLEtBQUssTUFBTSxFQUFFLEdBQUcsRUFBRSxDQUFDLEtBQUs7QUFDckMsWUFBRSxNQUFPLEVBQUUsSUFBSSxPQUFRO0FBQ3ZCLFlBQUUsTUFBTyxFQUFFLElBQUksT0FBUTtBQUN2QixvQkFBVSxLQUFLLENBQUM7QUFBQSxRQUNsQjtBQUFBLE1BQ0Y7QUFFQSxXQUFLLFdBQVc7QUFDaEIsV0FBSyxTQUFTLFVBQVU7QUFDeEIsV0FBSyxNQUFNLG1CQUFtQjtBQUM5QixXQUFLLGFBQWE7QUFDbEIsV0FBSyxpQkFBaUI7QUFDdEIsV0FBSyxTQUFTLDJCQUEyQixPQUFPLHFCQUFxQixRQUFRLEdBQUc7QUFDaEYsV0FBSyxnQkFBZ0IsR0FBRyxNQUFNLFVBQVUsT0FBTyxJQUFJLFNBQVM7QUFDNUQsV0FBSyxpQkFBaUI7QUFDdEIsYUFBTztBQUFBLElBQ1Q7QUFBQSxJQUVPLGFBQWEsYUFBOEI7QUFDaEQsVUFBSSxLQUFLLFdBQVcsVUFBVyxRQUFPO0FBQ3RDLFVBQUksY0FBYyxLQUFLLGVBQWUsYUFBYyxRQUFPO0FBQzNELFlBQU0sU0FBUyxLQUFLLFFBQVEsV0FBVztBQUN2QyxZQUFNLE9BQU8sS0FBSyxjQUFjO0FBQ2hDLFVBQUksS0FBSyxVQUFVLE1BQU07QUFDdkIsYUFBSyxTQUFTLDhCQUE4QixRQUFRLEdBQUc7QUFDdkQsZUFBTztBQUFBLE1BQ1Q7QUFFQSxXQUFLLFdBQVc7QUFDaEIsWUFBTSxXQUFXLE9BQU8sSUFBSSxLQUFLLFNBQVMsZ0JBQWdCO0FBQzFELGFBQU8sY0FBYztBQUNyQixhQUFPLFlBQVk7QUFDbkIsV0FBSyxpQkFBaUI7QUFFdEIsWUFBTSxPQUFPLE9BQU8sYUFBYSxPQUFPLFlBQVk7QUFDcEQsV0FBSyxnQkFBZ0IsS0FBSyxJQUFJLEdBQUcsSUFBSSxNQUFNLEtBQUssSUFBSSxHQUFHLElBQUksTUFBTSxJQUFJLGNBQWMsQ0FBQyxhQUFhLFNBQVM7QUFDMUcsV0FBSyxNQUFNLG1CQUFtQjtBQUM5QixXQUFLLGlCQUFpQjtBQUN0QixhQUFPO0FBQUEsSUFDVDtBQUFBLElBRU8sYUFBYSxjQUE2QjtBQUMvQyxZQUFNLFlBQVksS0FBSyxRQUFRLE9BQU8sQ0FBQyxNQUFNLENBQUMsRUFBRSxlQUFlLEVBQUUsa0JBQWtCLENBQUM7QUFDcEYsVUFBSSxVQUFVLFdBQVcsRUFBRztBQUU1QixZQUFNLFFBQVEsS0FBSyxTQUFTLEtBQUssVUFBVSxVQUFVLEtBQUssaUJBQWlCLFNBQVksSUFBSTtBQUMzRixZQUFNLFNBQW1CLENBQUM7QUFFMUIsVUFBSSxpQkFBaUIsVUFBYSxnQkFBZ0IsS0FBSyxlQUFlLGNBQWM7QUFDbEYsZUFBTyxLQUFLLEtBQUssUUFBUSxZQUFZLENBQUM7QUFBQSxNQUN4QyxPQUFPO0FBQ0wsaUJBQVMsSUFBSSxHQUFHLElBQUksT0FBTyxLQUFLO0FBQzlCLGdCQUFNLE1BQU0sS0FBSyxNQUFNLEtBQUssT0FBTyxJQUFJLFVBQVUsTUFBTTtBQUN2RCxpQkFBTyxLQUFLLFVBQVUsT0FBTyxLQUFLLENBQUMsRUFBRSxDQUFDLENBQUM7QUFBQSxRQUN6QztBQUFBLE1BQ0Y7QUFFQSxZQUFNLG9CQUFvQixNQUFNLEtBQUssU0FBUyxZQUFZO0FBQzFELFlBQU0sU0FBbUIsQ0FBQztBQUMxQixpQkFBVyxLQUFLLFFBQVE7QUFDdEIsVUFBRSxpQkFBaUI7QUFDbkIsVUFBRSxvQkFBb0I7QUFDdEIsVUFBRSxjQUFjO0FBQ2hCLFVBQUUsZ0JBQWdCO0FBQ2xCLFVBQUUsZUFBZTtBQUNqQixlQUFPLEtBQUssSUFBSSxFQUFFLFFBQVEsQ0FBQyxFQUFFO0FBQUEsTUFDL0I7QUFFQSxXQUFLLE1BQU0sZUFBZTtBQUMxQixXQUFLLFNBQVMsMEJBQTBCLE9BQU8sS0FBSyxLQUFLLENBQUMsMEJBQXVCLFVBQVUsR0FBRztBQUFBLElBQ2hHO0FBQUEsSUFFTyxjQUFjLElBQXFCO0FBQ3hDLFVBQUksS0FBSyxXQUFXLFVBQVc7QUFDL0IsV0FBSyxTQUFTLEVBQUUsS0FBSyxLQUFLLFNBQVMsRUFBRSxLQUFLLEtBQUs7QUFFL0MsVUFBSSxPQUFPLGtCQUFrQjtBQUMzQixhQUFLLFNBQVMsS0FBSyxJQUFJLEtBQUssS0FBSyxTQUFTLEVBQUU7QUFBQSxNQUM5QztBQUVBLFdBQUssTUFBTSxZQUFZO0FBQ3ZCLFdBQUssV0FBVyxLQUFLLFFBQVEsQ0FBQztBQUFBLElBQ2hDO0FBQUEsSUFFUSxnQkFBZ0IsWUFBMkI7QUFDakQsV0FBSyxTQUFTO0FBQ2QsV0FBSyxZQUFZLEtBQUssSUFBSSxLQUFLLFdBQVcsS0FBSyxRQUFRLENBQUM7QUFDeEQsVUFBSSxZQUFZO0FBQ2QsYUFBSyxTQUFTLE1BQU0sS0FBSyxRQUFRO0FBQ2pDLGFBQUssV0FBVztBQUNoQixhQUFLLFNBQVMsS0FBSyxJQUFJLEtBQUssS0FBSyxTQUFTLEVBQUU7QUFBQSxNQUM5QyxPQUFPO0FBQ0wsYUFBSyxTQUFTLE1BQU0sS0FBSyxRQUFRO0FBQ2pDLGFBQUssU0FBUyxLQUFLLElBQUksS0FBSyxLQUFLLFNBQVMsQ0FBQztBQUFBLE1BQzdDO0FBRUEsV0FBSyxZQUFZLEtBQUssSUFBSSxLQUFLLFdBQVcsS0FBSyxNQUFNLEtBQUssS0FBSyxDQUFDO0FBR2hFLFVBQUksS0FBSyxVQUFVLEdBQUc7QUFDcEIsYUFBSyxrQkFBa0IsZ0JBQWdCLE1BQU0sR0FBRyxDQUFDO0FBQUEsTUFDbkQsT0FBTztBQUNMLGNBQU0sT0FBTyxDQUFDLEdBQUcsZUFBZTtBQUNoQyxhQUFLLGtCQUFrQixDQUFDO0FBQ3hCLGlCQUFTLElBQUksR0FBRyxJQUFJLEtBQUssS0FBSyxTQUFTLEdBQUcsS0FBSztBQUM3QyxnQkFBTSxNQUFNLEtBQUssTUFBTSxLQUFLLE9BQU8sSUFBSSxLQUFLLE1BQU07QUFDbEQsZUFBSyxnQkFBZ0IsS0FBSyxLQUFLLE9BQU8sS0FBSyxDQUFDLEVBQUUsQ0FBQyxDQUFDO0FBQUEsUUFDbEQ7QUFBQSxNQUNGO0FBRUEsV0FBSyxNQUFNLGVBQWU7QUFDMUIsV0FBSyxrQkFBa0I7QUFDdkIsV0FBSyxpQkFBaUI7QUFBQSxJQUN4QjtBQUFBLElBRU8sS0FBSyxJQUFrQjtBQUM1QixZQUFNLFNBQVMsS0FBSyxJQUFJLElBQUksSUFBSTtBQUNoQyxXQUFLLFFBQVE7QUFFYixVQUFJLEtBQUssYUFBYSxHQUFHO0FBQ3ZCLGFBQUssYUFBYSxLQUFLLElBQUksR0FBRyxLQUFLLGFBQWEsTUFBTTtBQUFBLE1BQ3hEO0FBRUEsVUFBSSxLQUFLLE1BQU0sUUFBUSxHQUFHO0FBQ3hCLGFBQUssTUFBTSxRQUFRLEtBQUssSUFBSSxHQUFHLEtBQUssTUFBTSxRQUFRLE1BQU07QUFBQSxNQUMxRDtBQUdBLGlCQUFXLEtBQUssS0FBSyxTQUFTO0FBQzVCLGNBQU0sU0FBUyxFQUFFLFVBQVUsS0FBSyxnQkFBZ0IsSUFBSTtBQUNwRCxVQUFFLGdCQUFnQixTQUFTLEVBQUUsZUFBZSxLQUFLLElBQUksR0FBRyxTQUFTLEVBQUU7QUFBQSxNQUNyRTtBQUVBLFVBQUksS0FBSyxXQUFXLFNBQVM7QUFDM0IsYUFBSyxZQUFZLE1BQU07QUFDdkI7QUFBQSxNQUNGO0FBRUEsVUFBSSxLQUFLLFdBQVcsV0FBVztBQUM3QixhQUFLLGtCQUFrQixNQUFNO0FBQzdCO0FBQUEsTUFDRjtBQUdBLFdBQUssVUFBVSxLQUFLLElBQUksS0FBSyxLQUFLLFVBQVUsU0FBUyxHQUFHO0FBR3hELFVBQUksS0FBSyxnQkFBZ0IsRUFBRyxNQUFLLGdCQUFnQixLQUFLLElBQUksR0FBRyxLQUFLLGdCQUFnQixNQUFNO0FBQ3hGLFVBQUksS0FBSyxnQkFBZ0IsRUFBRyxNQUFLLGdCQUFnQixLQUFLLElBQUksR0FBRyxLQUFLLGdCQUFnQixNQUFNO0FBQ3hGLFVBQUksS0FBSyxxQkFBcUIsRUFBRyxNQUFLLHFCQUFxQixLQUFLLElBQUksR0FBRyxLQUFLLHFCQUFxQixNQUFNO0FBR3ZHLFdBQUssZ0JBQWdCLE1BQU07QUFHM0IsV0FBSyxZQUFZLE1BQU07QUFHdkIsV0FBSyxxQkFBcUIsTUFBTTtBQUdoQyxXQUFLLGFBQWEsTUFBTTtBQUd4QixXQUFLLFdBQVcsTUFBTTtBQUd0QixXQUFLLGtCQUFrQixNQUFNO0FBRzdCLFdBQUssa0JBQWtCLE1BQU07QUFHN0IsV0FBSyxjQUFjO0FBQ25CLFlBQU0sWUFBWSxLQUFLLGlCQUFpQjtBQUN4QyxVQUFJLFlBQVksS0FBSyxrQkFBbUIsTUFBSyxvQkFBb0I7QUFFakUsVUFBSSxLQUFLLFVBQVUsR0FBRztBQUNwQixhQUFLLFNBQVM7QUFDZCxhQUFLLFNBQVM7QUFDZCxhQUFLLFlBQVksS0FBSyxJQUFJLEtBQUssV0FBVyxLQUFLLE1BQU0sS0FBSyxLQUFLLENBQUM7QUFDaEUsYUFBSyxNQUFNLGFBQWE7QUFDeEIsYUFBSyxrQkFBa0I7QUFDdkIsYUFBSyxpQkFBaUI7QUFDdEI7QUFBQSxNQUNGO0FBRUEsVUFBSSxLQUFLLFNBQVMsV0FBVyxHQUFHO0FBQzlCLGFBQUssZ0JBQWdCLElBQUk7QUFDekI7QUFBQSxNQUNGO0FBRUEsVUFBSSxLQUFLLGNBQWMsR0FBRztBQUN4QixhQUFLLGdCQUFnQixLQUFLO0FBQUEsTUFDNUI7QUFBQSxJQUNGO0FBQUEsSUFFUSxZQUFZLElBQWtCO0FBQ3BDLGlCQUFXLEtBQUssS0FBSyxVQUFVO0FBQzdCLFVBQUUsT0FBTztBQUNULFVBQUUsU0FBUyxFQUFFLE9BQU8sS0FBSztBQUN6QixVQUFFLEtBQUssRUFBRSxLQUFLLEtBQUs7QUFDbkIsVUFBRSxLQUFLLEVBQUUsS0FBSyxLQUFLO0FBQ25CLGNBQU0sT0FBTyxLQUFLLE1BQU0sRUFBRSxHQUFHLEVBQUUsQ0FBQztBQUNoQyxZQUFJLE9BQU8sa0JBQWtCO0FBQzNCLGdCQUFNLEtBQUssRUFBRSxJQUFJO0FBQ2pCLGdCQUFNLEtBQUssRUFBRSxJQUFJO0FBQ2pCLFlBQUUsSUFBSSxLQUFLO0FBQ1gsWUFBRSxJQUFJLEtBQUs7QUFDWCxnQkFBTSxNQUFNLEVBQUUsS0FBSyxLQUFLLEVBQUUsS0FBSztBQUMvQixZQUFFLE1BQU0sSUFBSSxNQUFNO0FBQ2xCLFlBQUUsTUFBTSxJQUFJLE1BQU07QUFBQSxRQUNwQjtBQUNBLFVBQUUsbUJBQW1CO0FBQ3JCLFlBQUksRUFBRSxtQkFBbUIsS0FBSyxLQUFLLGlCQUFpQixFQUFFLFdBQVcsSUFBSSxHQUFHO0FBQ3RFLFlBQUUsa0JBQWtCLE1BQU0sS0FBSyxPQUFPLElBQUk7QUFDMUMsZ0JBQU0sS0FBSyxlQUFlLEtBQUssQ0FBQyxPQUFPLEVBQUUsWUFBWSxFQUFFLENBQUMsS0FBSztBQUM3RCxlQUFLLGFBQWEsS0FBSztBQUFBLFlBQ3JCLEdBQUcsRUFBRTtBQUFBLFlBQ0wsR0FBRyxFQUFFO0FBQUEsWUFDTCxRQUFRLEVBQUU7QUFBQSxZQUNWLFdBQVc7QUFBQSxZQUNYLFlBQVk7QUFBQSxZQUNaLE9BQU87QUFBQSxVQUNULENBQUM7QUFBQSxRQUNIO0FBQUEsTUFDRjtBQUNBLFdBQUssa0JBQWtCLEVBQUU7QUFBQSxJQUMzQjtBQUFBLElBRVEsZ0JBQWdCLElBQWtCO0FBQ3hDLFdBQUssWUFBWTtBQUNqQixVQUFJLEtBQUssWUFBWSxHQUFHO0FBQ3RCLFlBQUksS0FBSyxhQUFhLFVBQVU7QUFDOUIsZUFBSyxXQUFXLEtBQUssT0FBTyxJQUFJLE9BQU8sbUJBQW1CO0FBQzFELGVBQUssV0FBVztBQUNoQixlQUFLLE1BQU0sYUFBYSxLQUFLLFFBQVE7QUFDckMsY0FBSSxLQUFLLGFBQWEsa0JBQWtCO0FBQ3RDLGlCQUFLLFNBQVMsZ0RBQWdELFFBQVEsR0FBRztBQUFBLFVBQzNFLE9BQU87QUFDTCxpQkFBSyxTQUFTLGdFQUEwRCxRQUFRLEdBQUc7QUFBQSxVQUNyRjtBQUFBLFFBQ0YsT0FBTztBQUNMLGVBQUssV0FBVztBQUNoQixlQUFLLFdBQVcsS0FBSyxLQUFLLE9BQU8sSUFBSTtBQUFBLFFBQ3ZDO0FBQUEsTUFDRjtBQUFBLElBQ0Y7QUFBQSxJQUVRLFlBQVksSUFBa0I7QUFDcEMsaUJBQVcsTUFBTSxnQkFBZ0I7QUFDL0IsY0FBTSxJQUFJLEtBQUssUUFBUSxFQUFFO0FBQ3pCLFlBQUksRUFBRSxXQUFXLEVBQUcsR0FBRSxXQUFXLEtBQUssSUFBSSxHQUFHLEVBQUUsV0FBVyxFQUFFO0FBQzVELFlBQUksRUFBRSxtQkFBbUIsRUFBRyxHQUFFLG1CQUFtQixLQUFLLElBQUksR0FBRyxFQUFFLG1CQUFtQixFQUFFO0FBRXBGLFlBQUksRUFBRSxRQUFRO0FBQ1osWUFBRSxZQUFZLEtBQUssRUFBRTtBQUNyQixjQUFJLEVBQUUsWUFBWSxHQUFHO0FBQ25CLGNBQUUsU0FBUztBQUNYLGNBQUUsV0FBVztBQUNiLGNBQUUsV0FBVyxFQUFFO0FBQ2YsY0FBRSxtQkFBbUI7QUFDckIsaUJBQUssa0JBQWtCLEVBQUU7QUFBQSxVQUMzQjtBQUFBLFFBQ0Y7QUFBQSxNQUNGO0FBQUEsSUFDRjtBQUFBLElBRVEsa0JBQWtCLElBQXdCO0FBQ2hELFdBQUssVUFBVSxLQUFLLElBQUksS0FBSyxLQUFLLFVBQVUsRUFBRTtBQUM5QyxXQUFLLFNBQVM7QUFDZCxXQUFLLE1BQU0sdUJBQXVCO0FBQ2xDLFdBQUssU0FBUyxHQUFHLGlCQUFpQixFQUFFLEVBQUUsWUFBWSxDQUFDLHFDQUFxQyxXQUFXLEdBQUc7QUFDdEcsV0FBSyxnQkFBZ0IsR0FBRyxPQUFPLHNCQUFzQixrQkFBa0IsRUFBRSxDQUFDO0FBRzFFLGlCQUFXLEtBQUssS0FBSyxVQUFVO0FBQzdCLFlBQUksQ0FBQyxFQUFFLFlBQVksRUFBRSxHQUFHO0FBQ3RCLFlBQUUsTUFBTTtBQUNSLFlBQUUsY0FBYztBQUFBLFFBQ2xCLFdBQVcsS0FBSyxpQkFBaUIsRUFBRSxXQUFXLE1BQU0sR0FBRztBQUNyRCxZQUFFLE1BQU07QUFDUixZQUFFLFlBQVk7QUFBQSxRQUNoQjtBQUFBLE1BQ0Y7QUFBQSxJQUNGO0FBQUEsSUFFUSxxQkFBcUIsSUFBa0I7QUFDN0MsV0FBSyxtQkFBbUI7QUFDeEIsVUFBSSxLQUFLLG1CQUFtQixHQUFHO0FBQzdCLGFBQUssYUFBYTtBQUNsQixhQUFLLGtCQUFrQixLQUFLLElBQUksR0FBSyxPQUFPLEtBQUssUUFBUSxHQUFHO0FBQUEsTUFDOUQ7QUFFQSxpQkFBVyxLQUFLLEtBQUssU0FBUztBQUM1QixZQUFJLEVBQUUsY0FBYyxHQUFHO0FBQ3JCLFlBQUUsY0FBYyxLQUFLLElBQUksR0FBRyxFQUFFLGNBQWMsRUFBRTtBQUFBLFFBQ2hEO0FBRUEsWUFBSSxFQUFFLGlCQUFpQixHQUFHO0FBQ3hCLFlBQUUsa0JBQWtCO0FBQ3BCLGNBQUksRUFBRSxrQkFBa0IsR0FBRztBQUN6QixjQUFFLGlCQUFpQjtBQUNuQixjQUFFLGNBQWM7QUFDaEIsY0FBRSxnQkFBZ0I7QUFDbEIsY0FBRSxlQUFlO0FBQUEsVUFDbkI7QUFBQSxRQUNGO0FBRUEsWUFBSSxFQUFFLGFBQWE7QUFDakIsWUFBRSxpQkFBaUIsS0FBSztBQUd4QixjQUFJLENBQUMsRUFBRSxnQkFBZ0IsRUFBRSxjQUFjLEtBQUssRUFBRSxpQkFBaUIsTUFBTTtBQUNuRSxjQUFFLGVBQWU7QUFDakIsY0FBRSxjQUFjO0FBQ2hCLGNBQUUsZ0JBQWdCO0FBQ2xCLGlCQUFLLGVBQWUsQ0FBQztBQUNyQjtBQUFBLFVBQ0Y7QUFHQSxjQUFJLEVBQUUsaUJBQWlCLEdBQUs7QUFDMUIsY0FBRSxjQUFjO0FBQ2hCLGNBQUUsZ0JBQWdCO0FBQ2xCLGdCQUFJLENBQUMsRUFBRSxjQUFjO0FBQ25CLG9CQUFNLGVBQWUsS0FBSyxJQUFJLEdBQUcsTUFBTSxLQUFLLElBQUksTUFBTSxLQUFLLFNBQVMsY0FBYyxDQUFDO0FBQ25GLG1CQUFLLFNBQVMsS0FBSyxJQUFJLEdBQUcsS0FBSyxTQUFTLFlBQVk7QUFDcEQsbUJBQUssYUFBYTtBQUNsQixtQkFBSyxpQkFBaUI7QUFDdEIsb0JBQU0sT0FBTyxFQUFFLGFBQWEsRUFBRSxZQUFZO0FBQzFDLG1CQUFLO0FBQUEsZ0JBQ0gsS0FBSyxJQUFJLEdBQUcsSUFBSTtBQUFBLGdCQUNoQixLQUFLLElBQUksR0FBRyxJQUFJO0FBQUEsZ0JBQ2hCLGlCQUFpQixLQUFLLE1BQU0sWUFBWSxDQUFDO0FBQUEsZ0JBQ3pDO0FBQUEsY0FDRjtBQUNBLG1CQUFLLFNBQVMsV0FBVyxFQUFFLFFBQVEsQ0FBQyw2Q0FBNkMsVUFBVSxHQUFHO0FBQUEsWUFDaEc7QUFBQSxVQUNGO0FBQUEsUUFDRjtBQUFBLE1BQ0Y7QUFBQSxJQUNGO0FBQUEsSUFFUSxlQUFlLEdBQWlCO0FBQ3RDLFdBQUssVUFBVSxLQUFLLElBQUksS0FBSyxLQUFLLFVBQVUsRUFBRTtBQUM5QyxXQUFLLFNBQVM7QUFDZCxXQUFLLGFBQWE7QUFDbEIsV0FBSyxpQkFBaUI7QUFDdEIsV0FBSyxNQUFNLG9CQUFvQjtBQUcvQixXQUFLLFdBQVcsS0FBSztBQUFBLFFBQ25CLGFBQWEsRUFBRTtBQUFBLFFBQ2YsUUFBUTtBQUFBLFFBQ1IsV0FBVztBQUFBLFFBQ1gsT0FBTztBQUFBLFFBQ1AsTUFBTTtBQUFBLFFBQ04sU0FBUztBQUFBLFFBQ1QsT0FBTztBQUFBLE1BQ1QsQ0FBQztBQUNELFdBQUssV0FBVyxLQUFLO0FBQUEsUUFDbkIsYUFBYSxFQUFFO0FBQUEsUUFDZixRQUFRO0FBQUEsUUFDUixXQUFXO0FBQUEsUUFDWCxPQUFPO0FBQUEsUUFDUCxNQUFNO0FBQUEsUUFDTixTQUFTO0FBQUEsUUFDVCxPQUFPO0FBQUEsTUFDVCxDQUFDO0FBR0QsZUFBUyxJQUFJLEdBQUcsSUFBSSxJQUFJLEtBQUs7QUFDM0IsY0FBTSxJQUFJLElBQUk7QUFDZCxjQUFNLE1BQU0sRUFBRSxjQUFjLEVBQUUsV0FBVyxFQUFFLGNBQWM7QUFDekQsY0FBTSxLQUFLLEtBQUssSUFBSSxHQUFHLElBQUk7QUFDM0IsY0FBTSxLQUFLLEtBQUssSUFBSSxHQUFHLElBQUk7QUFDM0IsYUFBSyxVQUFVLEtBQUs7QUFBQSxVQUNsQixHQUFHO0FBQUEsVUFDSCxHQUFHO0FBQUEsVUFDSCxJQUFJLEtBQUssSUFBSSxHQUFHLEtBQUssT0FBTyxLQUFLLE9BQU8sSUFBSTtBQUFBLFVBQzVDLElBQUksS0FBSyxJQUFJLEdBQUcsS0FBSyxPQUFPLEtBQUssT0FBTyxJQUFJO0FBQUEsVUFDNUMsUUFBUSxRQUFRLEtBQUssT0FBTyxJQUFJO0FBQUEsVUFDaEMsT0FBTyxJQUFJLE1BQU0sSUFBSSxZQUFZO0FBQUEsVUFDakMsTUFBTTtBQUFBLFVBQ04sU0FBUztBQUFBLFFBQ1gsQ0FBQztBQUFBLE1BQ0g7QUFHQSxZQUFNLFVBQVUsTUFBTSxLQUFLLFNBQVMsZ0JBQWdCO0FBQ3BELGlCQUFXLEtBQUssS0FBSyxVQUFVO0FBQzdCLFlBQUksRUFBRSxnQkFBZ0IsRUFBRSxPQUFPO0FBQzdCLFlBQUUsWUFBWSxLQUFLLElBQUksRUFBRSxXQUFXLE9BQU87QUFDM0MsY0FBSSxLQUFLLFNBQVMsZ0JBQWdCLEdBQUc7QUFDbkMsY0FBRSxNQUFNLEtBQUssS0FBSyxTQUFTO0FBQzNCLGNBQUUsY0FBYztBQUFBLFVBQ2xCO0FBQUEsUUFDRjtBQUFBLE1BQ0Y7QUFFQSxZQUFNLE9BQU8sRUFBRSxhQUFhLEVBQUUsWUFBWTtBQUMxQyxXQUFLLGdCQUFnQixLQUFLLElBQUksR0FBRyxJQUFJLE1BQU0sS0FBSyxJQUFJLEdBQUcsSUFBSSxNQUFNLHdCQUF3QixTQUFTO0FBQ2xHLFdBQUssU0FBUyxXQUFXLEVBQUUsUUFBUSxDQUFDLGdDQUFnQyxXQUFXLEdBQUc7QUFBQSxJQUNwRjtBQUFBLElBRVEsYUFBYSxJQUFrQjtBQUNyQyxZQUFNLGdCQUFnQixLQUFLLGlCQUFpQjtBQUM1QyxZQUFNLFVBQVUsY0FBYyxVQUFVO0FBQ3hDLFlBQU0sZ0JBQWdCLElBQUksS0FBSyxTQUFTLG9CQUFvQjtBQUM1RCxZQUFNLFdBQVcsS0FBSyxhQUFhLGNBQWMsT0FBTyxLQUFLLGFBQWEsbUJBQW1CLE9BQU87QUFDcEcsWUFBTSxZQUFZLEtBQUssYUFBYSxjQUFjLE1BQU0sS0FBSyxhQUFhLG1CQUFtQixNQUFNO0FBQ25HLFlBQU0sV0FBVyxLQUFLLHFCQUFxQixJQUFJLE1BQU07QUFDckQsWUFBTSxlQUFlLEtBQUssSUFBSSxLQUFLLEtBQUssU0FBUyxTQUFTO0FBRTFELFlBQU0sZUFBNEIsQ0FBQztBQUNuQyxZQUFNLFlBQXlCLENBQUM7QUFFaEMsZUFBUyxJQUFJLEdBQUcsSUFBSSxLQUFLLFNBQVMsUUFBUSxLQUFLO0FBQzdDLGNBQU0sSUFBSSxLQUFLLFNBQVMsQ0FBQztBQUN6QixVQUFFLE9BQU87QUFDVCxZQUFJLEVBQUUsYUFBYSxFQUFHLEdBQUUsYUFBYSxLQUFLLElBQUksR0FBRyxFQUFFLGFBQWEsRUFBRTtBQUNsRSxZQUFJLEVBQUUsY0FBYyxFQUFHLEdBQUUsY0FBYyxLQUFLLElBQUksR0FBRyxFQUFFLGNBQWMsRUFBRTtBQUNyRSxZQUFJLEVBQUUsWUFBWSxFQUFHLEdBQUUsWUFBWSxLQUFLLElBQUksR0FBRyxFQUFFLFlBQVksRUFBRTtBQUUvRCxjQUFNLFlBQVksRUFBRSxZQUFZLElBQUksTUFBTSxLQUFPO0FBQ2pELFVBQUUsU0FBUyxFQUFFLE9BQU8sS0FBSztBQUN6QixVQUFFLEtBQUssRUFBRSxLQUFLLEtBQUs7QUFDbkIsVUFBRSxLQUFLLEVBQUUsS0FBSyxLQUFLO0FBR25CLFVBQUUsT0FBTyxLQUFLLE9BQU8sSUFBSSxPQUFPLE9BQU87QUFDdkMsVUFBRSxPQUFPLEtBQUssT0FBTyxJQUFJLE9BQU8sT0FBTztBQUN2QyxjQUFNLE1BQU0sS0FBSyxNQUFNLEVBQUUsSUFBSSxFQUFFLEVBQUU7QUFDakMsWUFBSSxNQUFNLE1BQU07QUFDZCxZQUFFLEtBQU0sRUFBRSxLQUFLLE1BQU87QUFDdEIsWUFBRSxLQUFNLEVBQUUsS0FBSyxNQUFPO0FBQUEsUUFDeEI7QUFHQSxjQUFNLE9BQU8sS0FBSyxNQUFNLEVBQUUsR0FBRyxFQUFFLENBQUM7QUFDaEMsWUFBSSxPQUFPLG1CQUFtQixFQUFFLFFBQVE7QUFDdEMsZ0JBQU0sS0FBSyxFQUFFLEtBQUssUUFBUTtBQUMxQixnQkFBTSxLQUFLLEVBQUUsS0FBSyxRQUFRO0FBQzFCLFlBQUUsSUFBSSxNQUFNLG1CQUFtQixFQUFFO0FBQ2pDLFlBQUUsSUFBSSxNQUFNLG1CQUFtQixFQUFFO0FBQ2pDLGdCQUFNLE1BQU0sRUFBRSxLQUFLLEtBQUssRUFBRSxLQUFLO0FBQy9CLGNBQUksTUFBTSxHQUFHO0FBQ1gsY0FBRSxNQUFNLE1BQU0sTUFBTTtBQUNwQixjQUFFLE1BQU0sTUFBTSxNQUFNO0FBQUEsVUFDdEI7QUFBQSxRQUNGO0FBRUEsVUFBRSxjQUFjLEtBQUssY0FBYyxFQUFFLEdBQUcsRUFBRSxDQUFDO0FBRzNDLFlBQUksY0FBYyxTQUFTLEdBQUc7QUFDNUIsY0FBSSxpQkFBaUI7QUFDckIscUJBQVcsTUFBTSxlQUFlO0FBQzlCLGdCQUFJLENBQUMsRUFBRSxZQUFZLEVBQUUsR0FBRztBQUN0QjtBQUFBLFlBQ0Y7QUFBQSxVQUNGO0FBRUEsY0FBSSxpQkFBaUIsR0FBRztBQUN0QixrQkFBTSxVQUFVLEtBQUssa0JBQWtCLFVBQVUsT0FBTyxnQkFBZ0I7QUFDeEUsY0FBRSxNQUFNLFVBQVU7QUFDbEIsY0FBRSxjQUFjO0FBR2hCLGtCQUFNLGFBQWEsY0FBYyxXQUFXO0FBQzVDLGtCQUFNLEtBQUssY0FBYyxDQUFDO0FBQzFCLGtCQUFNLGFBQWEsS0FBSyxRQUFRLEVBQUUsRUFBRSxtQkFBbUI7QUFDdkQsa0JBQU0sV0FDSCxhQUFhLFFBQVEsU0FDckIsS0FBSyxhQUFhLGNBQWMsT0FBTyxNQUN2QyxhQUFhLE1BQU0sTUFDbkIsS0FBSyxLQUFLLFFBQVEsS0FBSztBQUUxQixnQkFBSSxLQUFLLE9BQU8sSUFBSSxVQUFVLElBQUk7QUFDaEMsb0JBQU0sV0FBVyxjQUFjLEtBQUssTUFBTSxLQUFLLE9BQU8sSUFBSSxjQUFjLE1BQU0sQ0FBQztBQUMvRSxrQkFBSSxDQUFDLEVBQUUsWUFBWSxRQUFRLEdBQUc7QUFDNUIsa0JBQUUsWUFBWSxRQUFRLElBQUk7QUFDMUIsa0JBQUUsU0FBUztBQUNYLGtCQUFFLEtBQUssS0FBSyxJQUFJLEVBQUUsT0FBTyxFQUFFLEtBQUssRUFBRTtBQUNsQyxrQkFBRSxhQUFhO0FBQ2YscUJBQUssYUFBYSxLQUFLO0FBQUEsa0JBQ3JCLEdBQUcsRUFBRTtBQUFBLGtCQUNMLEdBQUcsRUFBRTtBQUFBLGtCQUNMLFFBQVEsRUFBRTtBQUFBLGtCQUNWLFdBQVc7QUFBQSxrQkFDWCxZQUFZO0FBQUEsa0JBQ1osT0FBTztBQUFBLGdCQUNULENBQUM7QUFBQSxjQUNIO0FBQUEsWUFDRjtBQUFBLFVBQ0Y7QUFBQSxRQUNGO0FBRUEsWUFBSSxFQUFFLE1BQU0sR0FBRztBQUNiLGdCQUFNQSxZQUFXLEtBQUssaUJBQWlCLEVBQUUsV0FBVztBQUNwRCxlQUFLLFNBQVMsS0FBS0EsWUFBVztBQUM5QixlQUFLLFVBQVUsS0FBSyxJQUFJLEtBQUssS0FBSyxXQUFXQSxZQUFXLElBQUksSUFBTSxJQUFJO0FBQ3RFLGVBQUssV0FBVyxFQUFFLEdBQUcsRUFBRSxHQUFHQSxZQUFXLElBQUksWUFBWSxXQUFXLENBQUM7QUFDakU7QUFBQSxRQUNGO0FBR0EsY0FBTSxXQUFXLEtBQUssaUJBQWlCLEVBQUUsV0FBVztBQUNwRCxjQUFNLFVBQVUsYUFBYSxXQUFXLEtBQUssS0FBSyxxQkFBcUIsSUFBSSxPQUFPO0FBQ2xGLFVBQUUsZUFBZSxLQUFLO0FBQ3RCLFlBQUksRUFBRSxlQUFlLEtBQUssS0FBSyxTQUFTLFNBQVMsYUFBYSxTQUFTLGNBQWM7QUFDbkYsWUFBRSxjQUFjLEtBQUssSUFBSSxLQUFLLE1BQU0sS0FBSyxRQUFRLElBQUksSUFBSSxLQUFLLE9BQU8sSUFBSTtBQUN6RSxnQkFBTSxZQUFZLEtBQUssT0FBTyxJQUFJLEtBQUssS0FBSztBQUM1QyxnQkFBTSxLQUFLLEVBQUUsSUFBSSxLQUFLLElBQUksU0FBUyxJQUFJO0FBQ3ZDLGdCQUFNLEtBQUssRUFBRSxJQUFJLEtBQUssSUFBSSxTQUFTLElBQUk7QUFDdkMsY0FBSSxLQUFLLE1BQU0sSUFBSSxFQUFFLElBQUksbUJBQW1CLE1BQU07QUFDaEQsa0JBQU0sUUFBUSxLQUFLLHFCQUFxQixHQUFHLElBQUksRUFBRTtBQUNqRCx5QkFBYSxLQUFLLEtBQUs7QUFBQSxVQUN6QjtBQUFBLFFBQ0Y7QUFHQSxZQUFJLFdBQVcsS0FBSyxFQUFFLGFBQWEsR0FBRztBQUNwQyxZQUFFLG1CQUFtQixLQUFLLFdBQVcsZ0JBQWdCLEtBQUssYUFBYSxjQUFjLE1BQU07QUFDM0YsY0FBSSxFQUFFLG1CQUFtQixHQUFHO0FBQzFCLGNBQUUsbUJBQW1CLE1BQU0sS0FBSyxPQUFPLElBQUksT0FBTyxLQUFLLElBQUksS0FBSyxLQUFLLEtBQUssUUFBUSxLQUFLLElBQUk7QUFDM0YsaUJBQUssdUJBQXVCLENBQUM7QUFBQSxVQUMvQjtBQUFBLFFBQ0Y7QUFFQSxrQkFBVSxLQUFLLENBQUM7QUFBQSxNQUNsQjtBQUdBLGVBQVMsSUFBSSxHQUFHLElBQUksVUFBVSxRQUFRLEtBQUs7QUFDekMsY0FBTSxJQUFJLFVBQVUsQ0FBQztBQUNyQixpQkFBUyxJQUFJLElBQUksR0FBRyxJQUFJLFVBQVUsUUFBUSxLQUFLO0FBQzdDLGdCQUFNLElBQUksVUFBVSxDQUFDO0FBQ3JCLGdCQUFNLEtBQUssRUFBRSxJQUFJLEVBQUU7QUFDbkIsZ0JBQU0sS0FBSyxFQUFFLElBQUksRUFBRTtBQUNuQixnQkFBTSxXQUFXLEVBQUUsU0FBUyxFQUFFLFVBQVU7QUFDeEMsZ0JBQU0sTUFBTSxLQUFLLEtBQUssS0FBSztBQUMzQixjQUFJLE1BQU0sUUFBVyxNQUFNLFVBQVUsU0FBUztBQUM1QyxrQkFBTSxJQUFJLEtBQUssS0FBSyxHQUFHO0FBQ3ZCLGtCQUFNLFFBQVEsVUFBVSxLQUFLO0FBQzdCLGtCQUFNLEtBQUssS0FBSztBQUNoQixrQkFBTSxLQUFLLEtBQUs7QUFDaEIsY0FBRSxLQUFLLEtBQUs7QUFDWixjQUFFLEtBQUssS0FBSztBQUNaLGNBQUUsS0FBSyxLQUFLO0FBQ1osY0FBRSxLQUFLLEtBQUs7QUFBQSxVQUNkO0FBQUEsUUFDRjtBQUFBLE1BQ0Y7QUFFQSxXQUFLLFdBQVcsVUFBVSxPQUFPLFlBQVk7QUFBQSxJQUMvQztBQUFBLElBRVEscUJBQXFCLFFBQW1CLEdBQVcsR0FBc0I7QUFDL0UsWUFBTSxRQUFRLEtBQUssT0FBTyxJQUFJLEtBQUssS0FBSztBQUN4QyxZQUFNLFFBQVEsUUFBUSxLQUFLLE9BQU8sSUFBSTtBQUN0QyxZQUFNLE1BQXFDLEVBQUUsR0FBRyxPQUFPLFlBQVk7QUFDbkUsWUFBTSxXQUFXLEtBQUssaUJBQWlCLEdBQUc7QUFDMUMsWUFBTSxRQUFRLE1BQU0sV0FBVztBQUMvQixhQUFPO0FBQUEsUUFDTCxJQUFJLEtBQUs7QUFBQSxRQUNUO0FBQUEsUUFDQTtBQUFBLFFBQ0EsSUFBSSxLQUFLLElBQUksS0FBSyxJQUFJO0FBQUEsUUFDdEIsSUFBSSxLQUFLLElBQUksS0FBSyxJQUFJO0FBQUEsUUFDdEI7QUFBQSxRQUNBLE9BQU8sS0FBSyxPQUFPLElBQUksT0FBTztBQUFBLFFBQzlCLFFBQVEsT0FBTztBQUFBLFFBQ2YsT0FBTyxPQUFPO0FBQUEsUUFDZCxJQUFJO0FBQUEsUUFDSjtBQUFBLFFBQ0EsYUFBYTtBQUFBLFFBQ2IsYUFBYSxNQUFNLEtBQUssT0FBTyxJQUFJO0FBQUEsUUFDbkMsaUJBQWlCLE1BQU0sS0FBSyxPQUFPLElBQUk7QUFBQSxRQUN2QyxZQUFZO0FBQUEsUUFDWixhQUFhO0FBQUEsUUFDYixLQUFLO0FBQUEsUUFDTCxhQUFhLEtBQUssY0FBYyxHQUFHLENBQUM7QUFBQSxRQUNwQyxXQUFXO0FBQUEsTUFDYjtBQUFBLElBQ0Y7QUFBQSxJQUVRLHVCQUF1QixPQUF3QjtBQUNyRCxZQUFNLE9BQU8sZUFBZSxPQUFPLENBQUMsT0FBTyxNQUFNLFlBQVksRUFBRSxDQUFDO0FBQ2hFLFVBQUksS0FBSyxXQUFXLEVBQUc7QUFDdkIsWUFBTSxVQUFVLEtBQUssS0FBSyxNQUFNLEtBQUssT0FBTyxJQUFJLEtBQUssTUFBTSxDQUFDO0FBRTVELFlBQU0saUJBQWlCLEtBQUsscUJBQXFCLElBQUksT0FBTztBQUM1RCxVQUFJLFlBQThCO0FBQ2xDLFVBQUksV0FBVztBQUVmLGlCQUFXLFNBQVMsS0FBSyxVQUFVO0FBQ2pDLFlBQUksTUFBTSxPQUFPLE1BQU0sTUFBTSxNQUFNLFlBQVksT0FBTyxFQUFHO0FBQ3pELGNBQU0sSUFBSSxLQUFLLE1BQU0sTUFBTSxJQUFJLE1BQU0sR0FBRyxNQUFNLElBQUksTUFBTSxDQUFDO0FBQ3pELFlBQUksSUFBSSxVQUFVO0FBQ2hCLHFCQUFXO0FBQ1gsc0JBQVk7QUFBQSxRQUNkO0FBQUEsTUFDRjtBQUVBLFVBQUksV0FBVztBQUNiLGtCQUFVLFlBQVksT0FBTyxJQUFJO0FBQ2pDLGtCQUFVLFNBQVM7QUFDbkIsa0JBQVUsS0FBSyxLQUFLLElBQUksVUFBVSxPQUFPLFVBQVUsS0FBSyxFQUFFO0FBQzFELGtCQUFVLGFBQWE7QUFFdkIsYUFBSyxhQUFhLEtBQUs7QUFBQSxVQUNyQixHQUFHLE1BQU07QUFBQSxVQUNULEdBQUcsTUFBTTtBQUFBLFVBQ1QsUUFBUSxNQUFNO0FBQUEsVUFDZCxXQUFXLEtBQUssSUFBSSxNQUFNLFdBQVcsSUFBSTtBQUFBLFVBQ3pDLFlBQVk7QUFBQSxVQUNaLE9BQU87QUFBQSxVQUNQLFNBQVMsVUFBVTtBQUFBLFVBQ25CLFNBQVMsVUFBVTtBQUFBLFFBQ3JCLENBQUM7QUFFRCxhQUFLLE1BQU0sZ0JBQWdCLE9BQU87QUFBQSxNQUNwQztBQUFBLElBQ0Y7QUFBQSxJQUVRLFdBQVcsSUFBa0I7QUFDbkMsWUFBTSxRQUFRLE9BQU8sS0FBSyxTQUFTLGlCQUFpQjtBQUNwRCxZQUFNLFFBQWlCLENBQUM7QUFFeEIsaUJBQVcsS0FBSyxLQUFLLFFBQVE7QUFDM0IsVUFBRSxRQUFRO0FBQ1YsWUFBSSxFQUFFLFFBQVEsRUFBRztBQUdqQixZQUFJLFNBQTJCO0FBQy9CLFlBQUksWUFBWTtBQUNoQixtQkFBVyxLQUFLLEtBQUssVUFBVTtBQUM3QixnQkFBTSxXQUFXLEtBQUssaUJBQWlCLEVBQUUsV0FBVztBQUNwRCxjQUFJLGFBQWEsRUFBRztBQUNwQixnQkFBTSxJQUFJLEtBQUssTUFBTSxFQUFFLElBQUksRUFBRSxHQUFHLEVBQUUsSUFBSSxFQUFFLENBQUM7QUFDekMsZ0JBQU0sSUFBSSxXQUFXLE1BQU0sSUFBSTtBQUMvQixjQUFJLElBQUksV0FBVztBQUNqQix3QkFBWTtBQUNaLHFCQUFTO0FBQUEsVUFDWDtBQUFBLFFBQ0Y7QUFFQSxZQUFJLFFBQVE7QUFDVixnQkFBTSxLQUFLLE9BQU8sSUFBSSxFQUFFO0FBQ3hCLGdCQUFNLEtBQUssT0FBTyxJQUFJLEVBQUU7QUFDeEIsZ0JBQU0sSUFBSSxLQUFLLE1BQU0sSUFBSSxFQUFFLEtBQUs7QUFDaEMsZ0JBQU0sWUFBYSxLQUFLLElBQUs7QUFDN0IsZ0JBQU0sWUFBYSxLQUFLLElBQUs7QUFDN0IsWUFBRSxPQUFPLFlBQVksRUFBRSxNQUFNLEtBQUssSUFBSSxHQUFHLEtBQUssQ0FBQztBQUMvQyxZQUFFLE9BQU8sWUFBWSxFQUFFLE1BQU0sS0FBSyxJQUFJLEdBQUcsS0FBSyxDQUFDO0FBRS9DLGNBQUksSUFBSSxPQUFPLFNBQVMsT0FBTztBQUU3QixtQkFBTyxNQUFNO0FBQ2IsbUJBQU8sY0FBYztBQUNyQixpQkFBSyxXQUFXLE9BQU8sR0FBRyxPQUFPLEdBQUcsV0FBVyxDQUFDO0FBQ2hELGlCQUFLLE1BQU0sY0FBYztBQUN6QixnQkFBSSxPQUFPLE1BQU0sR0FBRztBQUNsQixtQkFBSyxTQUFTO0FBQ2QsbUJBQUssVUFBVSxLQUFLLElBQUksS0FBSyxLQUFLLFVBQVUsQ0FBQztBQUM3QyxtQkFBSyxnQkFBZ0IsT0FBTyxHQUFHLE9BQU8sR0FBRyxVQUFVLFNBQVM7QUFBQSxZQUM5RDtBQUVBO0FBQUEsVUFDRjtBQUFBLFFBQ0YsT0FBTztBQUVMLGdCQUFNLE1BQU0sS0FBSyxNQUFNLEVBQUUsSUFBSSxFQUFFLEVBQUUsSUFBSSxLQUFLO0FBQzFDLFlBQUUsS0FBSyxLQUFLLElBQUksR0FBRyxJQUFJLFFBQVE7QUFDL0IsWUFBRSxLQUFLLEtBQUssSUFBSSxHQUFHLElBQUksUUFBUTtBQUFBLFFBQ2pDO0FBRUEsVUFBRSxLQUFLLEVBQUUsS0FBSztBQUNkLFVBQUUsS0FBSyxFQUFFLEtBQUs7QUFDZCxVQUFFLFFBQVEsS0FBSyxNQUFNLEVBQUUsSUFBSSxFQUFFLEVBQUU7QUFFL0IsY0FBTSxPQUFPLEtBQUssTUFBTSxFQUFFLEdBQUcsRUFBRSxDQUFDO0FBQ2hDLFlBQUksT0FBTyxrQkFBa0I7QUFDM0IsWUFBRSxJQUFLLEVBQUUsSUFBSSxPQUFRO0FBQ3JCLFlBQUUsSUFBSyxFQUFFLElBQUksT0FBUTtBQUFBLFFBQ3ZCO0FBRUEsY0FBTSxLQUFLLENBQUM7QUFBQSxNQUNkO0FBRUEsV0FBSyxTQUFTO0FBQUEsSUFDaEI7QUFBQSxJQUVRLGtCQUFrQixJQUFrQjtBQUMxQyxZQUFNLFFBQVEsS0FBSyxTQUFTO0FBQzVCLFVBQUksWUFBWTtBQUNoQixVQUFJLFlBQVk7QUFDaEIsaUJBQVcsS0FBSyxLQUFLLFVBQVU7QUFDN0IsY0FBTSxJQUFJLEtBQUssaUJBQWlCLEVBQUUsV0FBVztBQUM3QyxZQUFJLEtBQUssRUFBRztBQUNaLFlBQUksS0FBSyxFQUFHO0FBQUEsTUFDZDtBQUVBLFlBQU0sV0FBVyxLQUFLLElBQUksTUFBTSxLQUFLLFNBQVMsY0FBYztBQUc1RCxZQUFNLGVBQWUsS0FBSyxJQUFJLEdBQUcsUUFBUSxFQUFFLElBQUk7QUFDL0MsWUFBTSxpQkFBaUIsS0FBSyxJQUFJLEdBQUcsWUFBWSxFQUFFLElBQUksT0FBTyxZQUFZO0FBQ3hFLFlBQU0sU0FBUyxlQUFlLGtCQUFrQjtBQUVoRCxVQUFJLFFBQVEsTUFBTTtBQUNoQixhQUFLLFNBQVMsS0FBSyxJQUFJLEdBQUcsS0FBSyxTQUFTLFFBQVEsRUFBRTtBQUFBLE1BQ3BELFdBQVcsUUFBUSxJQUFJO0FBQ3JCLGFBQUssU0FBUyxLQUFLLElBQUksS0FBSyxLQUFLLFNBQVMsTUFBTSxFQUFFO0FBQUEsTUFDcEQ7QUFBQSxJQUNGO0FBQUEsSUFFUSxrQkFBa0IsSUFBa0I7QUFFMUMsWUFBTSxZQUEyQixDQUFDO0FBQ2xDLGlCQUFXLFFBQVEsS0FBSyxjQUFjO0FBQ3BDLGFBQUssV0FBVyxLQUFLLFlBQVksS0FBSyxVQUFVLEtBQUssSUFBSSxHQUFHLEtBQUssR0FBRyxJQUFJLEtBQUs7QUFDN0UsYUFBSyxTQUFTLEtBQUs7QUFDbkIsWUFBSSxLQUFLLFFBQVEsS0FBTSxXQUFVLEtBQUssSUFBSTtBQUFBLE1BQzVDO0FBQ0EsV0FBSyxlQUFlO0FBR3BCLFlBQU0sZ0JBQTRCLENBQUM7QUFDbkMsaUJBQVcsS0FBSyxLQUFLLFdBQVc7QUFDOUIsVUFBRSxRQUFRO0FBQ1YsWUFBSSxFQUFFLFFBQVEsRUFBRztBQUNqQixVQUFFLEtBQUssRUFBRSxLQUFLO0FBQ2QsVUFBRSxLQUFLLEVBQUUsS0FBSztBQUNkLFVBQUUsTUFBTTtBQUNSLFVBQUUsTUFBTTtBQUNSLHNCQUFjLEtBQUssQ0FBQztBQUFBLE1BQ3RCO0FBQ0EsV0FBSyxZQUFZO0FBR2pCLFlBQU0sWUFBNEIsQ0FBQztBQUNuQyxpQkFBVyxLQUFLLEtBQUssWUFBWTtBQUMvQixVQUFFLFFBQVE7QUFDVixZQUFJLEVBQUUsUUFBUSxFQUFHO0FBQ2pCLGNBQU0sSUFBSSxJQUFJLEVBQUUsT0FBTyxFQUFFO0FBQ3pCLFVBQUUsV0FBVyxFQUFFLFlBQVksRUFBRSxVQUFVLEtBQUssSUFBSSxHQUFHLE1BQU0sSUFBSSxJQUFJLEVBQUU7QUFDbkUsa0JBQVUsS0FBSyxDQUFDO0FBQUEsTUFDbEI7QUFDQSxXQUFLLGFBQWE7QUFHbEIsWUFBTSxZQUF5QixDQUFDO0FBQ2hDLGlCQUFXLEtBQUssS0FBSyxZQUFZO0FBQy9CLFVBQUUsUUFBUTtBQUNWLFlBQUksRUFBRSxRQUFRLEVBQUc7QUFDakIsY0FBTSxJQUFJLElBQUksRUFBRSxPQUFPLEVBQUU7QUFDekIsVUFBRSxTQUFTLFFBQVEsRUFBRSxZQUFZLFNBQVMsSUFBSSxLQUFLLElBQUksSUFBSSxHQUFHLENBQUM7QUFDL0Qsa0JBQVUsS0FBSyxDQUFDO0FBQUEsTUFDbEI7QUFDQSxXQUFLLGFBQWE7QUFHbEIsWUFBTSxZQUE0QixDQUFDO0FBQ25DLGlCQUFXLE1BQU0sS0FBSyxlQUFlO0FBQ25DLFdBQUcsUUFBUTtBQUNYLFlBQUksR0FBRyxRQUFRLEVBQUc7QUFDbEIsV0FBRyxLQUFLLEdBQUcsS0FBSztBQUNoQixrQkFBVSxLQUFLLEVBQUU7QUFBQSxNQUNuQjtBQUNBLFdBQUssZ0JBQWdCO0FBQUEsSUFDdkI7QUFBQSxJQUVRLFdBQVcsR0FBVyxHQUFXLE9BQWUsT0FBcUI7QUFDM0UsZUFBUyxJQUFJLEdBQUcsSUFBSSxPQUFPLEtBQUs7QUFDOUIsY0FBTSxNQUFNLEtBQUssT0FBTyxJQUFJLEtBQUssS0FBSztBQUN0QyxjQUFNLE1BQU0sT0FBTyxLQUFLLE9BQU8sSUFBSTtBQUNuQyxhQUFLLFVBQVUsS0FBSztBQUFBLFVBQ2xCO0FBQUEsVUFDQTtBQUFBLFVBQ0EsSUFBSSxLQUFLLElBQUksR0FBRyxJQUFJO0FBQUEsVUFDcEIsSUFBSSxLQUFLLElBQUksR0FBRyxJQUFJO0FBQUEsVUFDcEIsUUFBUSxPQUFRLEtBQUssT0FBTyxJQUFJO0FBQUEsVUFDaEM7QUFBQSxVQUNBLE1BQU0sT0FBTyxLQUFLLE9BQU8sSUFBSTtBQUFBLFVBQzdCLFNBQVM7QUFBQSxRQUNYLENBQUM7QUFBQSxNQUNIO0FBQUEsSUFDRjtBQUFBLElBRVEsZ0JBQWdCLEdBQVcsR0FBVyxNQUFjLE9BQXFCO0FBQy9FLFdBQUssY0FBYyxLQUFLO0FBQUEsUUFDdEI7QUFBQSxRQUNBO0FBQUEsUUFDQSxJQUFJO0FBQUEsUUFDSjtBQUFBLFFBQ0E7QUFBQSxRQUNBLE1BQU07QUFBQSxRQUNOLFNBQVM7QUFBQSxNQUNYLENBQUM7QUFBQSxJQUNIO0FBQUEsRUFDRjs7O0FDdHVDTyxNQUFNLGVBQU4sTUFBbUI7QUFBQSxJQUNoQjtBQUFBLElBQ0E7QUFBQSxJQUNBLE1BQU07QUFBQSxJQUNQLFNBQXFCLEVBQUUsSUFBSSxLQUFLLElBQUksS0FBSyxRQUFRLEtBQUssT0FBTyxNQUFNLFFBQVEsSUFBSTtBQUFBLElBRXRGLFlBQVksUUFBMkI7QUFDckMsV0FBSyxTQUFTO0FBQ2QsWUFBTSxNQUFNLE9BQU8sV0FBVyxJQUFJO0FBQ2xDLFVBQUksQ0FBQyxJQUFLLE9BQU0sSUFBSSxNQUFNLHFDQUFxQztBQUMvRCxXQUFLLE1BQU07QUFDWCxXQUFLLE9BQU87QUFBQSxJQUNkO0FBQUEsSUFFTyxTQUFlO0FBQ3BCLFdBQUssTUFBTSxLQUFLLElBQUksT0FBTyxvQkFBb0IsR0FBRyxDQUFDO0FBQ25ELFlBQU0sSUFBSSxPQUFPO0FBQ2pCLFlBQU0sSUFBSSxPQUFPO0FBQ2pCLFdBQUssT0FBTyxRQUFRLEtBQUssTUFBTSxJQUFJLEtBQUssR0FBRztBQUMzQyxXQUFLLE9BQU8sU0FBUyxLQUFLLE1BQU0sSUFBSSxLQUFLLEdBQUc7QUFDNUMsV0FBSyxPQUFPLE1BQU0sUUFBUSxHQUFHLENBQUM7QUFDOUIsV0FBSyxPQUFPLE1BQU0sU0FBUyxHQUFHLENBQUM7QUFHL0IsWUFBTSxTQUFTLElBQUksTUFBTSxLQUFLO0FBQzlCLFlBQU0sWUFBWSxJQUFJLE1BQU0sS0FBSztBQUNqQyxZQUFNLFNBQVMsS0FBSyxJQUFJLEtBQUssSUFBSSxTQUFTLFNBQVM7QUFDbkQsWUFBTSxTQUFTLEtBQUssSUFBSSxLQUFLLElBQUksRUFBRTtBQUNuQyxZQUFNLFNBQVMsS0FBSyxJQUFJLElBQUksS0FBSyxJQUFJLFFBQVEsTUFBTSxJQUFJLElBQUk7QUFFM0QsV0FBSyxTQUFTO0FBQUEsUUFDWixJQUFJLElBQUk7QUFBQSxRQUNSLElBQUksU0FBUyxTQUFTO0FBQUEsUUFDdEI7QUFBQSxRQUNBLE9BQU87QUFBQSxRQUNQLFFBQVE7QUFBQSxNQUNWO0FBQUEsSUFDRjtBQUFBLElBRU8sYUFBYSxTQUFpQixTQUF5RDtBQUM1RixZQUFNLE9BQU8sS0FBSyxPQUFPLHNCQUFzQjtBQUMvQyxZQUFNLEtBQUssVUFBVSxLQUFLO0FBQzFCLFlBQU0sS0FBSyxVQUFVLEtBQUs7QUFDMUIsWUFBTSxLQUFLLEtBQUssS0FBSyxPQUFPLE1BQU0sS0FBSyxPQUFPO0FBQzlDLFlBQU0sS0FBSyxLQUFLLEtBQUssT0FBTyxNQUFNLEtBQUssT0FBTztBQUM5QyxhQUFPLEVBQUUsR0FBRyxHQUFHLE1BQU0sS0FBSyxNQUFNLEdBQUcsQ0FBQyxFQUFFO0FBQUEsSUFDeEM7QUFBQSxJQUVPLE9BQU8sS0FBdUI7QUFDbkMsWUFBTSxNQUFNLEtBQUs7QUFDakIsWUFBTSxFQUFFLE9BQU8sUUFBUSxJQUFJLElBQUksT0FBTyxJQUFJLEtBQUs7QUFFL0MsVUFBSSxLQUFLO0FBQ1QsVUFBSSxNQUFNLEtBQUssS0FBSyxLQUFLLEdBQUc7QUFHNUIsV0FBSyxrQkFBa0IsS0FBSyxPQUFPLFFBQVEsSUFBSSxJQUFJLFFBQVEsSUFBSSxJQUFJO0FBR25FLFVBQUksU0FBUztBQUNiLFVBQUksU0FBUztBQUNiLFVBQUksSUFBSSxhQUFhLEdBQUc7QUFDdEIsY0FBTSxNQUFNLElBQUksaUJBQWlCLFVBQVUsSUFBSSxhQUFhO0FBQzVELGtCQUFVLEtBQUssT0FBTyxJQUFJLE9BQU8sSUFBSTtBQUNyQyxrQkFBVSxLQUFLLE9BQU8sSUFBSSxPQUFPLElBQUk7QUFBQSxNQUN2QztBQUVBLFVBQUksS0FBSztBQUNULFVBQUksVUFBVSxLQUFLLFFBQVEsS0FBSyxNQUFNO0FBR3RDLFdBQUssYUFBYSxLQUFLLFFBQVEsR0FBRztBQUdsQyxXQUFLLFlBQVksS0FBSyxRQUFRLEdBQUc7QUFHakMsV0FBSyxxQkFBcUIsS0FBSyxRQUFRLEdBQUc7QUFHMUMsVUFBSSxLQUFLO0FBQ1QsVUFBSSxVQUFVO0FBQ2QsVUFBSSxJQUFJLEdBQUcsR0FBRyxTQUFTLE1BQU0sR0FBRyxLQUFLLEtBQUssQ0FBQztBQUMzQyxVQUFJLEtBQUs7QUFHVCxXQUFLLGlCQUFpQixLQUFLLFFBQVEsR0FBRztBQUd0QyxXQUFLLGVBQWUsS0FBSyxRQUFRLEdBQUc7QUFHcEMsV0FBSyxhQUFhLEtBQUssUUFBUSxHQUFHO0FBR2xDLFdBQUssV0FBVyxLQUFLLFFBQVEsR0FBRztBQUdoQyxXQUFLLGNBQWMsS0FBSyxRQUFRLEdBQUc7QUFFbkMsVUFBSSxRQUFRO0FBR1osV0FBSyxlQUFlLEtBQUssUUFBUSxHQUFHO0FBR3BDLFdBQUssWUFBWSxLQUFLLFFBQVEsR0FBRztBQUdqQyxXQUFLLGtCQUFrQixLQUFLLFFBQVEsR0FBRztBQUV2QyxVQUFJLFFBQVE7QUFDWixVQUFJLFFBQVE7QUFBQSxJQUNkO0FBQUEsSUFFUSxrQkFDTixLQUNBLEdBQ0EsR0FDQSxJQUNBLElBQ0EsUUFDQSxNQUNNO0FBQ04sWUFBTSxTQUFTLElBQUkscUJBQXFCLElBQUksSUFBSSxTQUFTLE1BQU0sSUFBSSxJQUFJLEtBQUssSUFBSSxHQUFHLENBQUMsSUFBSSxJQUFJO0FBQzVGLGFBQU8sYUFBYSxHQUFHLFNBQVM7QUFDaEMsYUFBTyxhQUFhLE1BQU0sU0FBUztBQUNuQyxhQUFPLGFBQWEsR0FBRyxTQUFTO0FBQ2hDLFVBQUksWUFBWTtBQUNoQixVQUFJLFNBQVMsR0FBRyxHQUFHLEdBQUcsQ0FBQztBQUd2QixVQUFJLEtBQUs7QUFDVCxVQUFJLGNBQWM7QUFDbEIsVUFBSSxZQUFZO0FBQ2hCLFlBQU0sT0FBTztBQUNiLFlBQU0sVUFBVSxLQUFLO0FBQ3JCLFlBQU0sVUFBVSxLQUFLO0FBQ3JCLFVBQUksVUFBVTtBQUNkLGVBQVMsSUFBSSxTQUFTLElBQUksR0FBRyxLQUFLLE1BQU07QUFDdEMsWUFBSSxPQUFPLEdBQUcsQ0FBQztBQUNmLFlBQUksT0FBTyxHQUFHLENBQUM7QUFBQSxNQUNqQjtBQUNBLGVBQVMsSUFBSSxTQUFTLElBQUksR0FBRyxLQUFLLE1BQU07QUFDdEMsWUFBSSxPQUFPLEdBQUcsQ0FBQztBQUNmLFlBQUksT0FBTyxHQUFHLENBQUM7QUFBQSxNQUNqQjtBQUNBLFVBQUksT0FBTztBQUdYLFVBQUksY0FBYztBQUNsQixVQUFJLFlBQVksQ0FBQyxHQUFHLEVBQUUsQ0FBQztBQUN2QixVQUFJLFVBQVU7QUFDZCxVQUFJLElBQUksSUFBSSxJQUFJLFNBQVMsTUFBTSxPQUFPLE1BQU0sT0FBTyxPQUFPLEtBQUssS0FBSyxDQUFDO0FBQ3JFLFVBQUksT0FBTztBQUNYLFVBQUksWUFBWSxDQUFDLENBQUM7QUFDbEIsVUFBSSxRQUFRO0FBQUEsSUFDZDtBQUFBLElBRVEsYUFBYSxLQUErQixRQUFnQixLQUF1QjtBQUV6RixZQUFNLFlBQ0osSUFBSSxxQkFBcUIsSUFDckIsNkJBQ0EsSUFBSSxhQUFhLG1CQUNmLDZCQUNBLElBQUksYUFBYSxjQUNmLDZCQUNBO0FBRVYsWUFBTSxZQUFZLElBQUkscUJBQXFCLEdBQUcsR0FBRyxTQUFTLE1BQU0sR0FBRyxHQUFHLFNBQVMsSUFBSTtBQUNuRixnQkFBVSxhQUFhLEdBQUcsU0FBUztBQUNuQyxnQkFBVSxhQUFhLEdBQUcsa0JBQWtCO0FBQzVDLFVBQUksWUFBWTtBQUNoQixVQUFJLFVBQVU7QUFDZCxVQUFJLElBQUksR0FBRyxHQUFHLFNBQVMsTUFBTSxHQUFHLEtBQUssS0FBSyxDQUFDO0FBQzNDLFVBQUksS0FBSztBQUdULFlBQU0sV0FBVyxJQUFJLHFCQUFxQixHQUFHLENBQUMsU0FBUyxNQUFNLFNBQVMsTUFBTSxHQUFHLEdBQUcsTUFBTTtBQUN4RixVQUFJLElBQUksYUFBYSxrQkFBa0I7QUFDckMsaUJBQVMsYUFBYSxHQUFHLFNBQVM7QUFDbEMsaUJBQVMsYUFBYSxNQUFNLFNBQVM7QUFDckMsaUJBQVMsYUFBYSxHQUFHLFNBQVM7QUFBQSxNQUNwQyxXQUFXLElBQUksYUFBYSxhQUFhO0FBQ3ZDLGlCQUFTLGFBQWEsR0FBRyxTQUFTO0FBQ2xDLGlCQUFTLGFBQWEsTUFBTSxTQUFTO0FBQ3JDLGlCQUFTLGFBQWEsR0FBRyxTQUFTO0FBQUEsTUFDcEMsT0FBTztBQUNMLGlCQUFTLGFBQWEsR0FBRyxTQUFTO0FBQ2xDLGlCQUFTLGFBQWEsTUFBTSxTQUFTO0FBQ3JDLGlCQUFTLGFBQWEsR0FBRyxTQUFTO0FBQUEsTUFDcEM7QUFFQSxVQUFJLFlBQVk7QUFDaEIsVUFBSSxVQUFVO0FBQ2QsVUFBSSxJQUFJLEdBQUcsR0FBRyxRQUFRLEdBQUcsS0FBSyxLQUFLLENBQUM7QUFDcEMsVUFBSSxLQUFLO0FBR1QsVUFBSSxjQUFjO0FBQ2xCLFVBQUksWUFBWTtBQUNoQixpQkFBVyxRQUFRLENBQUMsTUFBTSxJQUFJLEdBQUc7QUFDL0IsWUFBSSxVQUFVO0FBQ2QsWUFBSSxJQUFJLEdBQUcsR0FBRyxTQUFTLE1BQU0sR0FBRyxLQUFLLEtBQUssQ0FBQztBQUMzQyxZQUFJLE9BQU87QUFBQSxNQUNiO0FBQUEsSUFDRjtBQUFBLElBRVEsWUFBWSxLQUErQixRQUFnQixLQUF1QjtBQUN4RixpQkFBVyxLQUFLLElBQUksU0FBUztBQUUzQixZQUFJLEVBQUUsY0FBYyxRQUFRLElBQUksV0FBVyxXQUFXO0FBQ3BELGNBQUksWUFBWSxzQkFBc0IsT0FBTyxFQUFFLFdBQVc7QUFDMUQsY0FBSSxVQUFVO0FBQ2QsY0FBSSxPQUFPLEdBQUcsQ0FBQztBQUNmLGNBQUksSUFBSSxHQUFHLEdBQUcsU0FBUyxNQUFNLEVBQUUsWUFBWSxFQUFFLFFBQVE7QUFDckQsY0FBSSxVQUFVO0FBQ2QsY0FBSSxLQUFLO0FBQUEsUUFDWDtBQUdBLFlBQUksRUFBRSxjQUFjLEdBQUc7QUFDckIsZ0JBQU0sT0FBTyxLQUFLLElBQUksR0FBRyxFQUFFLGNBQWMsRUFBRSxTQUFTO0FBQ3BELGdCQUFNLFFBQVEsT0FBTyxPQUFPLEtBQUssSUFBSSxJQUFJLE9BQU8sSUFBSSxFQUFFLEtBQUs7QUFDM0QsY0FBSSxLQUFLO0FBQ1QsY0FBSSxZQUFZLHNCQUFzQixPQUFPLE9BQU8sS0FBSztBQUN6RCxjQUFJLFVBQVU7QUFDZCxjQUFJLE9BQU8sR0FBRyxDQUFDO0FBQ2YsY0FBSSxJQUFJLEdBQUcsR0FBRyxTQUFTLE1BQU0sRUFBRSxZQUFZLEVBQUUsUUFBUTtBQUNyRCxjQUFJLFVBQVU7QUFDZCxjQUFJLEtBQUs7QUFHVCxjQUFJLGNBQWMsdUJBQXVCLE9BQU8sTUFBTSxJQUFJO0FBQzFELGNBQUksWUFBWTtBQUNoQixjQUFJLGNBQWM7QUFDbEIsY0FBSSxhQUFhO0FBQ2pCLGNBQUksVUFBVTtBQUNkLGNBQUksSUFBSSxHQUFHLEdBQUcsU0FBUyxNQUFNLEVBQUUsYUFBYSxNQUFNLEVBQUUsV0FBVyxJQUFJO0FBQ25FLGNBQUksT0FBTztBQUNYLGNBQUksUUFBUTtBQUFBLFFBQ2Q7QUFHQSxZQUFJLEVBQUUsaUJBQWlCLEdBQUc7QUFDeEIsZ0JBQU0sVUFBVSxJQUFJLEVBQUUsaUJBQWlCLEVBQUU7QUFDekMsZ0JBQU0sUUFBUSxNQUFNLE1BQU0sS0FBSyxJQUFJLElBQUksUUFBUSxLQUFLLFVBQVUsR0FBRztBQUNqRSxjQUFJLEtBQUs7QUFDVCxjQUFJLFlBQVksc0JBQXNCLE1BQU0sT0FBTyxLQUFLO0FBQ3hELGNBQUksVUFBVTtBQUNkLGNBQUksT0FBTyxHQUFHLENBQUM7QUFDZixjQUFJLElBQUksR0FBRyxHQUFHLFNBQVMsTUFBTSxFQUFFLFlBQVksRUFBRSxRQUFRO0FBQ3JELGNBQUksVUFBVTtBQUNkLGNBQUksS0FBSztBQUVULGNBQUksY0FBYyxzQkFBc0IsT0FBTyxPQUFPLEtBQUs7QUFDM0QsY0FBSSxZQUFZO0FBQ2hCLGNBQUksWUFBWSxDQUFDLEdBQUcsQ0FBQyxDQUFDO0FBQ3RCLGNBQUksVUFBVTtBQUNkLGNBQUksSUFBSSxHQUFHLEdBQUcsU0FBUyxNQUFNLEVBQUUsYUFBYSxNQUFNLEVBQUUsV0FBVyxJQUFJO0FBQ25FLGNBQUksT0FBTztBQUNYLGNBQUksWUFBWSxDQUFDLENBQUM7QUFDbEIsY0FBSSxRQUFRO0FBQUEsUUFDZDtBQUdBLFlBQUksRUFBRSxhQUFhO0FBQ2pCLGVBQUssZUFBZSxLQUFLLFFBQVEsR0FBRyxJQUFJLElBQUk7QUFBQSxRQUM5QztBQUdBLFlBQUksY0FBYztBQUNsQixZQUFJLFlBQVk7QUFDaEIsWUFBSSxVQUFVO0FBQ2QsWUFBSSxPQUFPLEdBQUcsQ0FBQztBQUNmLFlBQUksT0FBTyxLQUFLLElBQUksRUFBRSxVQUFVLElBQUksUUFBUSxLQUFLLElBQUksRUFBRSxVQUFVLElBQUksTUFBTTtBQUMzRSxZQUFJLE9BQU87QUFBQSxNQUNiO0FBQUEsSUFDRjtBQUFBLElBRVEsZUFBZSxLQUErQixRQUFnQixHQUFXLE1BQW9CO0FBQ25HLFlBQU0sUUFBUSxVQUFVLE9BQU8sRUFBRSxnQkFBZ0I7QUFDakQsVUFBSSxLQUFLO0FBQ1QsVUFBSSwyQkFBMkI7QUFHL0IsVUFBSSxjQUFjO0FBQ2xCLFVBQUksWUFBWTtBQUNoQixVQUFJLGNBQWM7QUFDbEIsVUFBSSxhQUFhO0FBQ2pCLFVBQUksVUFBVTtBQUNkLFVBQUksSUFBSSxHQUFHLEdBQUcsS0FBSyxJQUFJLEdBQUcsS0FBSyxHQUFHLEVBQUUsYUFBYSxNQUFNLEVBQUUsV0FBVyxJQUFJO0FBQ3hFLFVBQUksT0FBTztBQUdYLFlBQU0sV0FBVztBQUNqQixlQUFTLElBQUksR0FBRyxJQUFJLFVBQVUsS0FBSztBQUNqQyxjQUFNLEtBQUssSUFBSSxPQUFPO0FBQ3RCLGNBQU0sTUFBTSxFQUFFLGNBQWMsRUFBRSxXQUFXLEVBQUUsY0FBYztBQUN6RCxjQUFNLEtBQUssS0FBSyxJQUFJLEdBQUcsSUFBSTtBQUMzQixjQUFNLEtBQUssS0FBSyxJQUFJLEdBQUcsSUFBSTtBQUMzQixjQUFNLFFBQVEsS0FBSyxJQUFJLEdBQUcsU0FBUyxLQUFLO0FBRXhDLFlBQUksWUFBWTtBQUNoQixZQUFJLFVBQVU7QUFDZCxjQUFNLFFBQVE7QUFDZCxpQkFBUyxJQUFJLEdBQUcsS0FBSyxPQUFPLEtBQUs7QUFDL0IsZ0JBQU0sS0FBTSxJQUFJLFFBQVMsS0FBSyxLQUFLLElBQUksT0FBTyxNQUFNO0FBQ3BELGdCQUFNLEtBQUssU0FBUyxPQUFPLE9BQU8sS0FBSyxJQUFJLElBQUksSUFBSSxPQUFPLENBQUM7QUFDM0QsZ0JBQU0sS0FBSyxLQUFLLEtBQUssSUFBSSxFQUFFLElBQUk7QUFDL0IsZ0JBQU0sS0FBSyxLQUFLLEtBQUssSUFBSSxFQUFFLElBQUk7QUFDL0IsY0FBSSxNQUFNLEVBQUcsS0FBSSxPQUFPLElBQUksRUFBRTtBQUFBLGNBQ3pCLEtBQUksT0FBTyxJQUFJLEVBQUU7QUFBQSxRQUN4QjtBQUNBLFlBQUksVUFBVTtBQUNkLFlBQUksS0FBSztBQUdULFlBQUksWUFBWTtBQUNoQixZQUFJLFVBQVU7QUFDZCxZQUFJLElBQUksS0FBSyxRQUFRLEtBQUssSUFBSSxRQUFRLE1BQU0sR0FBRyxLQUFLLEtBQUssQ0FBQztBQUMxRCxZQUFJLElBQUksS0FBSyxRQUFRLE1BQU0sS0FBSyxRQUFRLE1BQU0sUUFBUSxNQUFNLEdBQUcsS0FBSyxLQUFLLENBQUM7QUFDMUUsWUFBSSxLQUFLO0FBQUEsTUFDWDtBQUVBLFVBQUksUUFBUTtBQUFBLElBQ2Q7QUFBQSxJQUVRLHFCQUFxQixLQUErQixRQUFnQixLQUF1QjtBQUNqRyxZQUFNLFNBQVMsSUFBSSxpQkFBaUI7QUFDcEMsVUFBSSxPQUFPLFdBQVcsRUFBRztBQUV6QixVQUFJLEtBQUs7QUFDVCxVQUFJLDJCQUEyQjtBQUMvQixpQkFBVyxNQUFNLFFBQVE7QUFDdkIsY0FBTSxJQUFJLElBQUksUUFBUSxFQUFFO0FBQ3hCLGNBQU0sUUFBUSxPQUFPLE9BQU8sS0FBSyxJQUFJLElBQUksT0FBTyxDQUFDO0FBQ2pELGNBQU0sT0FBTyxJQUFJLHFCQUFxQixHQUFHLEdBQUcsU0FBUyxLQUFLLEdBQUcsR0FBRyxNQUFNO0FBQ3RFLGFBQUssYUFBYSxHQUFHLGVBQWU7QUFDcEMsYUFBSyxhQUFhLEdBQUcsS0FBSyxVQUFVLGtCQUFrQixFQUFFLEdBQUcsUUFBUSxPQUFPLEVBQUUsUUFBUSxDQUFDO0FBQ3JGLFlBQUksWUFBWTtBQUNoQixZQUFJLFVBQVU7QUFDZCxZQUFJLElBQUksR0FBRyxHQUFHLFNBQVMsTUFBTSxHQUFHLEtBQUssS0FBSyxDQUFDO0FBQzNDLFlBQUksS0FBSztBQUFBLE1BQ1g7QUFDQSxVQUFJLFFBQVE7QUFBQSxJQUNkO0FBQUEsSUFFUSxpQkFBaUIsS0FBK0IsUUFBZ0IsS0FBdUI7QUFDN0YsVUFBSSxJQUFJLGFBQWEsV0FBVyxFQUFHO0FBQ25DLFVBQUksS0FBSztBQUNULFVBQUksMkJBQTJCO0FBRS9CLGlCQUFXLFFBQVEsSUFBSSxjQUFjO0FBQ25DLGNBQU0sUUFBUSxrQkFBa0IsS0FBSyxVQUFVO0FBQy9DLGNBQU0sS0FBSyxLQUFLLElBQUk7QUFDcEIsY0FBTSxLQUFLLEtBQUssSUFBSTtBQUNwQixjQUFNLElBQUksS0FBSyxTQUFTO0FBR3hCLFlBQUksY0FBYyxLQUFLLFVBQVUsT0FBTyxLQUFLLFFBQVEsR0FBRztBQUN4RCxZQUFJLFlBQVk7QUFDaEIsWUFBSSxVQUFVO0FBQ2QsWUFBSSxJQUFJLElBQUksSUFBSSxHQUFHLEdBQUcsS0FBSyxLQUFLLENBQUM7QUFDakMsWUFBSSxPQUFPO0FBR1gsWUFBSSxJQUFJLEdBQUc7QUFDVCxjQUFJLGNBQWMsS0FBSyxVQUFVLE9BQU8sS0FBSyxRQUFRLEdBQUc7QUFDeEQsY0FBSSxZQUFZO0FBQ2hCLGNBQUksVUFBVTtBQUNkLGNBQUksSUFBSSxJQUFJLElBQUksSUFBSSxNQUFNLEdBQUcsS0FBSyxLQUFLLENBQUM7QUFDeEMsY0FBSSxPQUFPO0FBQUEsUUFDYjtBQUdBLFlBQUksS0FBSyxZQUFZLFVBQWEsS0FBSyxZQUFZLFVBQWEsS0FBSyxRQUFRLE1BQU07QUFDakYsY0FBSSxjQUFjLEtBQUssVUFBVSxPQUFPLEtBQUssUUFBUSxJQUFJO0FBQ3pELGNBQUksWUFBWTtBQUNoQixjQUFJLFlBQVksQ0FBQyxHQUFHLENBQUMsQ0FBQztBQUN0QixjQUFJLFVBQVU7QUFDZCxjQUFJLE9BQU8sSUFBSSxFQUFFO0FBQ2pCLGNBQUksT0FBTyxLQUFLLFVBQVUsUUFBUSxLQUFLLFVBQVUsTUFBTTtBQUN2RCxjQUFJLE9BQU87QUFDWCxjQUFJLFlBQVksQ0FBQyxDQUFDO0FBQUEsUUFDcEI7QUFBQSxNQUNGO0FBRUEsVUFBSSxRQUFRO0FBQUEsSUFDZDtBQUFBLElBRVEsZUFBZSxLQUErQixRQUFnQixLQUF1QjtBQUMzRixVQUFJLElBQUksV0FBVyxXQUFXLEVBQUc7QUFDakMsVUFBSSxLQUFLO0FBQ1QsVUFBSSwyQkFBMkI7QUFDL0IsaUJBQVcsS0FBSyxJQUFJLFlBQVk7QUFDOUIsY0FBTSxRQUFRLEVBQUUsT0FBTyxFQUFFO0FBQ3pCLGNBQU0sSUFBSSxFQUFFLFNBQVM7QUFDckIsWUFBSSxjQUFjLHNCQUFzQixRQUFRLElBQUk7QUFDcEQsWUFBSSxZQUFZLEtBQUssUUFBUTtBQUM3QixZQUFJLFVBQVU7QUFDZCxZQUFJLElBQUksR0FBRyxHQUFHLEdBQUcsR0FBRyxLQUFLLEtBQUssQ0FBQztBQUMvQixZQUFJLE9BQU87QUFFWCxZQUFJLFlBQVksc0JBQXNCLFFBQVEsSUFBSTtBQUNsRCxZQUFJLFVBQVU7QUFDZCxZQUFJLElBQUksR0FBRyxHQUFHLEdBQUcsR0FBRyxLQUFLLEtBQUssQ0FBQztBQUMvQixZQUFJLEtBQUs7QUFBQSxNQUNYO0FBQ0EsVUFBSSxRQUFRO0FBQUEsSUFDZDtBQUFBLElBRVEsYUFBYSxLQUErQixRQUFnQixLQUF1QjtBQUN6RixZQUFNLFdBQVcsSUFBSSxTQUFTLFlBQVk7QUFFMUMsaUJBQVcsS0FBSyxJQUFJLFVBQVU7QUFDNUIsY0FBTSxLQUFLLEVBQUUsSUFBSTtBQUNqQixjQUFNLEtBQUssRUFBRSxJQUFJO0FBQ2pCLGNBQU0sS0FBSyxLQUFLLElBQUksS0FBSyxFQUFFLFNBQVMsTUFBTTtBQUMxQyxjQUFNLE9BQU8sZUFBZSxPQUFPLENBQUMsT0FBTyxFQUFFLFlBQVksRUFBRSxDQUFDO0FBQzVELGNBQU0sYUFBYSxLQUFLLFVBQVU7QUFFbEMsWUFBSSxLQUFLO0FBQ1QsWUFBSSxVQUFVLElBQUksRUFBRTtBQUdwQixZQUFJLFlBQVksS0FBSyxTQUFTLEtBQUssRUFBRSxrQkFBa0IsS0FBSztBQUMxRCxjQUFJLGNBQWM7QUFDbEIsY0FBSSxZQUFZO0FBQ2hCLGNBQUksWUFBWSxDQUFDLEdBQUcsQ0FBQyxDQUFDO0FBQ3RCLGNBQUksVUFBVTtBQUNkLGNBQUksSUFBSSxHQUFHLEdBQUcsS0FBSyxLQUFLLElBQUksT0FBTyxHQUFHLElBQUksT0FBTyxJQUFJLEtBQUssS0FBSyxDQUFDO0FBQ2hFLGNBQUksT0FBTztBQUNYLGNBQUksWUFBWSxDQUFDLENBQUM7QUFBQSxRQUNwQjtBQUdBLFlBQUksS0FBSyxTQUFTLEdBQUc7QUFDbkIsY0FBSSxLQUFLO0FBQ1QsY0FBSSwyQkFBMkI7QUFDL0IsZUFBSyxRQUFRLENBQUMsSUFBSSxRQUFRO0FBQ3hCLGtCQUFNLFFBQVEsTUFBTSxPQUFPLE1BQU07QUFDakMsZ0JBQUksY0FBYyxLQUFLLFVBQVUsa0JBQWtCLEVBQUUsR0FBRyxhQUFhLE9BQU8sSUFBSTtBQUNoRixnQkFBSSxZQUFZLGFBQWEsTUFBTTtBQUNuQyxnQkFBSSxVQUFVO0FBQ2QsZ0JBQUksSUFBSSxHQUFHLEdBQUcsT0FBTyxHQUFHLEtBQUssS0FBSyxDQUFDO0FBQ25DLGdCQUFJLE9BQU87QUFBQSxVQUNiLENBQUM7QUFHRCxjQUFJLFlBQVk7QUFDZCxrQkFBTSxRQUFRLE9BQU8sT0FBTyxLQUFLLElBQUksSUFBSSxPQUFPLElBQUksRUFBRSxFQUFFO0FBQ3hELGdCQUFJLFlBQVksc0JBQXNCLE9BQU8sS0FBSztBQUNsRCxnQkFBSSxVQUFVO0FBQ2QsZ0JBQUksSUFBSSxHQUFHLEdBQUcsS0FBSyxNQUFNLEdBQUcsS0FBSyxLQUFLLENBQUM7QUFDdkMsZ0JBQUksS0FBSztBQUFBLFVBQ1g7QUFDQSxjQUFJLFFBQVE7QUFBQSxRQUNkO0FBR0EsWUFBSSxPQUFPLEVBQUUsS0FBSztBQUVsQixjQUFNLFdBQ0osS0FBSyxXQUFXLElBQ1osWUFDQSxLQUFLLFdBQVcsSUFDZCxrQkFBa0IsS0FBSyxDQUFDLENBQUMsSUFDekI7QUFFUixjQUFNLFlBQVksRUFBRSxZQUFZLElBQUksT0FBTztBQUMzQyxjQUFNLFdBQVcsRUFBRSxjQUFjLElBQUksT0FBTyxPQUFPLEtBQUssSUFBSSxJQUFJLE9BQU8sS0FBSyxFQUFFLEVBQUUsSUFBSTtBQUNwRixZQUFJLFlBQVksS0FBSyxVQUFVLFVBQVUsYUFBYSxPQUFPLFdBQVcsSUFBSTtBQUM1RSxZQUFJLGNBQ0YsV0FBVyxPQUFPLDhCQUE4QixLQUFLLFVBQVUsVUFBVSxTQUFTO0FBQ3BGLFlBQUksWUFBWSxXQUFXLE9BQU8sTUFBTTtBQUV4QyxhQUFLLGNBQWMsS0FBSyxHQUFHLEVBQUU7QUFHN0IsWUFBSSxLQUFLLFNBQVMsR0FBRztBQUNuQixlQUFLLFFBQVEsQ0FBQyxJQUFJLFFBQVE7QUFDeEIsa0JBQU0sTUFBTSxPQUFPLEtBQUssU0FBUyxLQUFLLE9BQU8sS0FBSztBQUNsRCxnQkFBSSxjQUFjLGtCQUFrQixFQUFFO0FBQ3RDLGdCQUFJLFlBQVk7QUFDaEIsZ0JBQUksVUFBVTtBQUNkLGdCQUFJLElBQUksSUFBSSxHQUFHLEtBQUssSUFBSSxHQUFHLEtBQUssSUFBSSxHQUFHLEdBQUcsS0FBSyxLQUFLLENBQUM7QUFDckQsZ0JBQUksT0FBTztBQUFBLFVBQ2IsQ0FBQztBQUFBLFFBQ0gsT0FBTztBQUVMLGNBQUksWUFBWTtBQUNoQixjQUFJLFVBQVU7QUFDZCxjQUFJLElBQUksR0FBRyxHQUFHLEtBQUssSUFBSSxLQUFLLEtBQUssSUFBSSxHQUFHLEdBQUcsS0FBSyxLQUFLLENBQUM7QUFDdEQsY0FBSSxLQUFLO0FBQUEsUUFDWDtBQUVBLFlBQUksUUFBUTtBQUFBLE1BQ2Q7QUFBQSxJQUNGO0FBQUEsSUFFUSxjQUFjLEtBQStCLEdBQWMsSUFBa0I7QUFDbkYsVUFBSSxFQUFFLFVBQVUsWUFBWTtBQUMxQixjQUFNLE1BQU0sS0FBSztBQUNqQixjQUFNLE1BQU0sS0FBSztBQUNqQixZQUFJLFVBQVU7QUFDZCxZQUFJLE9BQU8sQ0FBQyxNQUFNLEtBQUssQ0FBQyxHQUFHO0FBQzNCLFlBQUksT0FBTyxNQUFNLEtBQUssQ0FBQyxHQUFHO0FBQzFCLFlBQUksSUFBSSxNQUFNLEtBQUssR0FBRyxLQUFLLENBQUMsS0FBSyxLQUFLLEdBQUcsS0FBSyxLQUFLLENBQUM7QUFDcEQsWUFBSSxPQUFPLENBQUMsTUFBTSxLQUFLLEdBQUc7QUFDMUIsWUFBSSxJQUFJLENBQUMsTUFBTSxLQUFLLEdBQUcsS0FBSyxLQUFLLEtBQUssR0FBRyxDQUFDLEtBQUssS0FBSyxDQUFDO0FBQ3JELFlBQUksVUFBVTtBQUNkLFlBQUksS0FBSztBQUNULFlBQUksT0FBTztBQUFBLE1BQ2IsV0FBVyxFQUFFLFVBQVUsZUFBZTtBQUNwQyxjQUFNLElBQUksS0FBSztBQUNmLFlBQUksVUFBVTtBQUNkLFlBQUksSUFBSSxDQUFDLElBQUksTUFBTSxHQUFHLEdBQUcsR0FBRyxLQUFLLEtBQUssQ0FBQztBQUN2QyxZQUFJLElBQUksSUFBSSxNQUFNLEdBQUcsR0FBRyxHQUFHLEtBQUssS0FBSyxDQUFDO0FBQ3RDLFlBQUksS0FBSztBQUNULFlBQUksT0FBTztBQUFBLE1BQ2IsT0FBTztBQUNMLFlBQUksVUFBVTtBQUNkLFlBQUksSUFBSSxHQUFHLEdBQUcsS0FBSyxNQUFNLEdBQUcsS0FBSyxLQUFLLENBQUM7QUFDdkMsWUFBSSxLQUFLO0FBQ1QsWUFBSSxPQUFPO0FBQUEsTUFDYjtBQUFBLElBQ0Y7QUFBQSxJQUVRLFdBQVcsS0FBK0IsUUFBZ0IsS0FBdUI7QUFDdkYsVUFBSSxJQUFJLE9BQU8sV0FBVyxFQUFHO0FBQzdCLFVBQUksS0FBSztBQUNULFVBQUksMkJBQTJCO0FBRS9CLGlCQUFXLEtBQUssSUFBSSxRQUFRO0FBQzFCLGNBQU0sS0FBSyxFQUFFLElBQUk7QUFDakIsY0FBTSxLQUFLLEVBQUUsSUFBSTtBQUNqQixjQUFNLElBQUksS0FBSyxJQUFJLEtBQUssU0FBUyxLQUFLO0FBRXRDLFlBQUksS0FBSztBQUNULFlBQUksVUFBVSxJQUFJLEVBQUU7QUFDcEIsWUFBSSxPQUFPLEVBQUUsUUFBUSxLQUFLLEtBQUssQ0FBQztBQUdoQyxZQUFJLGNBQWM7QUFDbEIsWUFBSSxZQUFZO0FBQ2hCLFlBQUksWUFBWTtBQUdoQixZQUFJLFVBQVU7QUFDZCxpQkFBUyxJQUFJLEdBQUcsSUFBSSxHQUFHLEtBQUs7QUFDMUIsZ0JBQU0sSUFBSyxJQUFJLElBQUssS0FBSyxLQUFLLElBQUksS0FBSyxLQUFLO0FBQzVDLGdCQUFNLEtBQUssS0FBSyxJQUFJLENBQUMsSUFBSSxJQUFJO0FBQzdCLGdCQUFNLEtBQUssQ0FBQyxJQUFJLE9BQU8sS0FBSyxJQUFJLENBQUMsSUFBSSxJQUFJO0FBQ3pDLGNBQUksTUFBTSxFQUFHLEtBQUksT0FBTyxJQUFJLEVBQUU7QUFBQSxjQUN6QixLQUFJLE9BQU8sSUFBSSxFQUFFO0FBQUEsUUFDeEI7QUFDQSxZQUFJLFVBQVU7QUFDZCxZQUFJLEtBQUs7QUFDVCxZQUFJLE9BQU87QUFHWCxZQUFJLFVBQVU7QUFDZCxZQUFJLE9BQU8sR0FBRyxJQUFJLElBQUk7QUFDdEIsWUFBSSxPQUFPLEdBQUcsSUFBSSxJQUFJO0FBQ3RCLFlBQUksT0FBTyxHQUFHLElBQUksSUFBSTtBQUN0QixZQUFJLE9BQU8sQ0FBQyxJQUFJLE1BQU0sSUFBSSxHQUFHO0FBQzdCLFlBQUksT0FBTyxHQUFHLElBQUksSUFBSTtBQUN0QixZQUFJLE9BQU8sSUFBSSxNQUFNLElBQUksR0FBRztBQUM1QixZQUFJLE9BQU87QUFFWCxZQUFJLFFBQVE7QUFBQSxNQUNkO0FBRUEsVUFBSSxRQUFRO0FBQUEsSUFDZDtBQUFBLElBRVEsY0FBYyxLQUErQixRQUFnQixLQUF1QjtBQUMxRixVQUFJLElBQUksVUFBVSxXQUFXLEVBQUc7QUFDaEMsVUFBSSxLQUFLO0FBQ1QsVUFBSSwyQkFBMkI7QUFDL0IsaUJBQVcsS0FBSyxJQUFJLFdBQVc7QUFDN0IsY0FBTSxRQUFRLEtBQUssSUFBSSxHQUFHLEVBQUUsT0FBTyxFQUFFLE9BQU87QUFDNUMsWUFBSSxZQUFZLEtBQUssVUFBVSxFQUFFLE9BQU8sS0FBSztBQUM3QyxZQUFJLFVBQVU7QUFDZCxZQUFJLElBQUksRUFBRSxJQUFJLFFBQVEsRUFBRSxJQUFJLFFBQVEsS0FBSyxJQUFJLEtBQUssRUFBRSxTQUFTLE1BQU0sR0FBRyxHQUFHLEtBQUssS0FBSyxDQUFDO0FBQ3BGLFlBQUksS0FBSztBQUFBLE1BQ1g7QUFDQSxVQUFJLFFBQVE7QUFBQSxJQUNkO0FBQUEsSUFFUSxlQUFlLEtBQStCLFFBQWdCLEtBQXVCO0FBQzNGLFVBQUksSUFBSSxXQUFXLFdBQVcsRUFBRztBQUNqQyxVQUFJLEtBQUs7QUFDVCxVQUFJLDJCQUEyQjtBQUMvQixpQkFBVyxLQUFLLElBQUksWUFBWTtBQUM5QixjQUFNLElBQUksSUFBSSxRQUFRLEVBQUUsV0FBVztBQUNuQyxjQUFNLFFBQVEsS0FBSyxJQUFJLEdBQUcsRUFBRSxPQUFPLEVBQUUsT0FBTztBQUM1QyxZQUFJLGNBQWMsS0FBSyxVQUFVLEVBQUUsT0FBTyxLQUFLO0FBQy9DLFlBQUksWUFBWSxFQUFFLFFBQVEsUUFBUTtBQUNsQyxZQUFJLGNBQWMsRUFBRTtBQUNwQixZQUFJLGFBQWE7QUFDakIsWUFBSSxVQUFVO0FBQ2QsWUFBSSxJQUFJLEdBQUcsR0FBRyxLQUFLLElBQUksR0FBRyxFQUFFLFNBQVMsTUFBTSxHQUFHLEVBQUUsWUFBWSxFQUFFLFFBQVE7QUFDdEUsWUFBSSxPQUFPO0FBQUEsTUFDYjtBQUNBLFVBQUksUUFBUTtBQUFBLElBQ2Q7QUFBQSxJQUVRLFlBQVksS0FBK0IsUUFBZ0IsS0FBdUI7QUFFeEYsWUFBTSxXQUNKLElBQUkscUJBQXFCLElBQ3JCLDRCQUNBLElBQUksYUFBYSxjQUNmLDZCQUNBO0FBRVIsVUFBSSxLQUFLO0FBQ1QsVUFBSSxjQUFjO0FBQ2xCLFVBQUksWUFBWTtBQUNoQixVQUFJLGNBQWM7QUFDbEIsVUFBSSxhQUFhO0FBQ2pCLFVBQUksVUFBVTtBQUNkLFVBQUksSUFBSSxHQUFHLEdBQUcsUUFBUSxHQUFHLEtBQUssS0FBSyxDQUFDO0FBQ3BDLFVBQUksT0FBTztBQUNYLFVBQUksUUFBUTtBQUdaLFVBQUksY0FBYztBQUNsQixVQUFJLFlBQVk7QUFDaEIsVUFBSSxVQUFVO0FBQ2QsVUFBSSxJQUFJLEdBQUcsR0FBRyxTQUFTLE1BQU0sQ0FBQyxLQUFLLEtBQUssTUFBTSxDQUFDLEtBQUssS0FBSyxHQUFHO0FBQzVELFVBQUksT0FBTztBQUdYLFVBQUksS0FBSztBQUNULFVBQUksT0FBTyxPQUFPLEtBQUssSUFBSSxJQUFJLEtBQUssTUFBTSxTQUFTLEtBQUssQ0FBQyxDQUFDO0FBQzFELFVBQUksWUFBWTtBQUNoQixVQUFJLGVBQWU7QUFFbkIsZUFBUyxJQUFJLEdBQUcsSUFBSSxjQUFjLEtBQUs7QUFDckMsY0FBTSxJQUFJLElBQUksUUFBUSxDQUFDO0FBQ3ZCLGNBQU0sT0FBTyxFQUFFLGFBQWEsRUFBRSxZQUFZO0FBQzFDLGNBQU0sS0FBSyxLQUFLLElBQUksR0FBRyxLQUFLLFNBQVM7QUFDckMsY0FBTSxLQUFLLEtBQUssSUFBSSxHQUFHLEtBQUssU0FBUztBQUNyQyxZQUFJLFlBQ0YsRUFBRSxpQkFBaUIsS0FBSyxFQUFFLGNBQ3RCLFlBQ0EsRUFBRSxjQUFjLElBQ2QsWUFDQTtBQUNSLFlBQUksU0FBUyxJQUFJLElBQUksQ0FBQyxJQUFJLElBQUksRUFBRTtBQUFBLE1BQ2xDO0FBQ0EsVUFBSSxRQUFRO0FBQUEsSUFDZDtBQUFBLElBRVEsa0JBQWtCLEtBQStCLFFBQWdCLEtBQXVCO0FBQzlGLFVBQUksSUFBSSxjQUFjLFdBQVcsRUFBRztBQUNwQyxVQUFJLEtBQUs7QUFDVCxVQUFJLE9BQU8sT0FBTyxLQUFLLElBQUksSUFBSSxLQUFLLE1BQU0sU0FBUyxJQUFJLENBQUMsQ0FBQztBQUN6RCxVQUFJLFlBQVk7QUFDaEIsVUFBSSxlQUFlO0FBRW5CLGlCQUFXLE1BQU0sSUFBSSxlQUFlO0FBQ2xDLGNBQU0sUUFBUSxLQUFLLElBQUksR0FBSSxHQUFHLE9BQU8sR0FBRyxVQUFXLEdBQUc7QUFDdEQsY0FBTSxJQUFJLEdBQUcsSUFBSTtBQUNqQixjQUFNLElBQUksR0FBRyxJQUFJO0FBQ2pCLFlBQUksWUFBWSxrQkFBa0IsUUFBUSxJQUFJO0FBQzlDLFlBQUksU0FBUyxHQUFHLE1BQU0sSUFBSSxHQUFHLElBQUksR0FBRztBQUNwQyxZQUFJLFlBQVksS0FBSyxVQUFVLEdBQUcsT0FBTyxLQUFLO0FBQzlDLFlBQUksU0FBUyxHQUFHLE1BQU0sR0FBRyxDQUFDO0FBQUEsTUFDNUI7QUFDQSxVQUFJLFFBQVE7QUFBQSxJQUNkO0FBQUEsSUFFUSxVQUFVLEtBQWEsT0FBdUI7QUFDcEQsWUFBTSxRQUFRLElBQUksUUFBUSxLQUFLLEVBQUU7QUFDakMsVUFBSSxNQUFNLFdBQVcsRUFBRyxRQUFPO0FBQy9CLFlBQU0sSUFBSSxTQUFTLE1BQU0sTUFBTSxHQUFHLENBQUMsR0FBRyxFQUFFO0FBQ3hDLFlBQU0sSUFBSSxTQUFTLE1BQU0sTUFBTSxHQUFHLENBQUMsR0FBRyxFQUFFO0FBQ3hDLFlBQU0sSUFBSSxTQUFTLE1BQU0sTUFBTSxHQUFHLENBQUMsR0FBRyxFQUFFO0FBQ3hDLGFBQU8sUUFBUSxDQUFDLEtBQUssQ0FBQyxLQUFLLENBQUMsS0FBSyxLQUFLLElBQUksR0FBRyxLQUFLLElBQUksR0FBRyxLQUFLLENBQUMsQ0FBQztBQUFBLElBQ2xFO0FBQUEsRUFDRjs7O0FDMXFCTyxNQUFNLGVBQU4sTUFBbUI7QUFBQSxJQUNoQixZQUFZLFNBQVMsZUFBZSxnQkFBZ0I7QUFBQSxJQUNwRCxZQUFZLFNBQVMsZUFBZSxnQkFBZ0I7QUFBQSxJQUNwRCxZQUFZLFNBQVMsZUFBZSxnQkFBZ0I7QUFBQSxJQUNwRCxZQUFZLFNBQVMsZUFBZSxnQkFBZ0I7QUFBQSxJQUNwRCxhQUFhLFNBQVMsZUFBZSxpQkFBaUI7QUFBQSxJQUN0RCxXQUFXLFNBQVMsZUFBZSxlQUFlO0FBQUEsSUFDbEQsV0FBVyxTQUFTLGVBQWUsZUFBZTtBQUFBLElBQ2xELFVBQVUsU0FBUyxlQUFlLGNBQWM7QUFBQSxJQUNoRCxjQUFjLFNBQVMsZUFBZSxrQkFBa0I7QUFBQSxJQUN4RCxXQUFXLFNBQVMsZUFBZSxlQUFlO0FBQUEsSUFDbEQsV0FBVyxTQUFTLGVBQWUsZUFBZTtBQUFBLElBRWxELFVBQVUsU0FBUyxlQUFlLFVBQVU7QUFBQSxJQUM1QyxXQUFXLFNBQVMsZUFBZSxXQUFXO0FBQUEsSUFDOUMsV0FBVyxTQUFTLGVBQWUsV0FBVztBQUFBLElBQzlDLGFBQWEsU0FBUyxlQUFlLGFBQWE7QUFBQSxJQUNsRCxXQUFXLFNBQVMsZUFBZSxXQUFXO0FBQUEsSUFDOUMsV0FBVyxTQUFTLGVBQWUsV0FBVztBQUFBLElBRTlDLFdBQVcsU0FBUyxlQUFlLFdBQVc7QUFBQSxJQUM5QyxlQUFlLFNBQVMsZUFBZSxlQUFlO0FBQUEsSUFDdEQsaUJBQWlCLFNBQVMsZUFBZSxpQkFBaUI7QUFBQSxJQUMxRCxhQUFhLFNBQVMsZUFBZSxhQUFhO0FBQUEsSUFFbEQsZUFBZSxTQUFTLGVBQWUsZUFBZTtBQUFBLElBQ3RELGlCQUFpQixTQUFTLGVBQWUsaUJBQWlCO0FBQUEsSUFDMUQsY0FBYyxTQUFTLGVBQWUsY0FBYztBQUFBLElBRXBELFdBQVcsU0FBUyxlQUFlLFdBQVc7QUFBQSxJQUM5QyxXQUFXLFNBQVMsZUFBZSxXQUFXO0FBQUEsSUFDOUMsVUFBVSxTQUFTLGVBQWUsVUFBVTtBQUFBLElBQzVDLFdBQVcsU0FBUyxlQUFlLFdBQVc7QUFBQSxJQUM5QyxVQUFVLFNBQVMsZUFBZSxVQUFVO0FBQUEsSUFDNUMsV0FBVyxTQUFTLGVBQWUsV0FBVztBQUFBLElBQzlDLFlBQVksU0FBUyxlQUFlLFlBQVk7QUFBQSxJQUVoRDtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0EsWUFBWSxTQUFTLGVBQWUsWUFBWTtBQUFBLElBQ2hELFlBQVksU0FBUyxlQUFlLFlBQVk7QUFBQSxJQUNoRCxjQUFjLFNBQVMsZUFBZSxjQUFjO0FBQUEsSUFDcEQsY0FBYyxTQUFTLGVBQWUsY0FBYztBQUFBLElBRXBEO0FBQUEsSUFDQSxhQUFhO0FBQUEsSUFFckIsWUFBWSxXQUF3QjtBQUNsQyxXQUFLLFlBQVk7QUFFakIsV0FBSyxZQUFZO0FBQUEsUUFDZixPQUFPLFNBQVMsZUFBZSxjQUFjO0FBQUEsUUFDN0MsU0FBUyxTQUFTLGVBQWUsZ0JBQWdCO0FBQUEsUUFDakQsUUFBUSxTQUFTLGVBQWUsZUFBZTtBQUFBLE1BQ2pEO0FBQ0EsV0FBSyxXQUFXO0FBQUEsUUFDZCxPQUFPLFNBQVMsZUFBZSxjQUFjO0FBQUEsUUFDN0MsU0FBUyxTQUFTLGVBQWUsZ0JBQWdCO0FBQUEsUUFDakQsUUFBUSxTQUFTLGVBQWUsZUFBZTtBQUFBLE1BQ2pEO0FBQ0EsV0FBSyxRQUFRO0FBQUEsUUFDWCxPQUFPLFNBQVMsZUFBZSxXQUFXO0FBQUEsUUFDMUMsU0FBUyxTQUFTLGVBQWUsYUFBYTtBQUFBLFFBQzlDLFFBQVEsU0FBUyxlQUFlLFlBQVk7QUFBQSxNQUM5QztBQUNBLFdBQUssU0FBUztBQUFBLFFBQ1osT0FBTyxTQUFTLGVBQWUsWUFBWTtBQUFBLFFBQzNDLFNBQVMsU0FBUyxlQUFlLGNBQWM7QUFBQSxRQUMvQyxRQUFRLFNBQVMsZUFBZSxhQUFhO0FBQUEsTUFDL0M7QUFFQSxXQUFLLFdBQVc7QUFDaEIsV0FBSyxnQkFBZ0I7QUFBQSxJQUN2QjtBQUFBLElBRVEsa0JBQXdCO0FBQzlCLFlBQU0sU0FBUyxPQUFPLGFBQWEsbUJBQW1CLEVBQUU7QUFDeEQsVUFBSSxRQUFRO0FBQ1YsYUFBSyxTQUFTLGNBQWM7QUFBQSxNQUM5QjtBQUFBLElBQ0Y7QUFBQSxJQUVRLGFBQW1CO0FBQ3pCLFdBQUssU0FBUyxpQkFBaUIsU0FBUyxNQUFNLEtBQUssVUFBVSxRQUFRLENBQUM7QUFDdEUsV0FBSyxXQUFXLGlCQUFpQixTQUFTLE1BQU0sS0FBSyxVQUFVLFVBQVUsQ0FBQztBQUMxRSxXQUFLLFNBQVMsaUJBQWlCLFNBQVMsTUFBTSxLQUFLLFVBQVUsZUFBZSxDQUFDO0FBQzdFLFdBQUssU0FBUyxpQkFBaUIsU0FBUyxNQUFNLEtBQUssVUFBVSxjQUFjLENBQUM7QUFDNUUsV0FBSyxTQUFTLGlCQUFpQixTQUFTLE1BQU0sS0FBSyxVQUFVLGNBQWMsQ0FBQztBQUM1RSxXQUFLLFFBQVEsaUJBQWlCLFNBQVMsTUFBTTtBQUMzQyxjQUFNLFFBQVEsS0FBSyxVQUFVLGFBQWE7QUFDMUMsYUFBSyxlQUFlLEtBQUs7QUFBQSxNQUMzQixDQUFDO0FBRUQsaUJBQVcsTUFBTSxnQkFBZ0I7QUFDL0IsYUFBSyxVQUFVLEVBQUUsRUFBRSxpQkFBaUIsU0FBUyxNQUFNLEtBQUssVUFBVSxtQkFBbUIsRUFBRSxDQUFDO0FBQUEsTUFDMUY7QUFBQSxJQUNGO0FBQUEsSUFFTyxlQUFlLE9BQXNCO0FBQzFDLFdBQUssUUFBUSxjQUFjLFFBQVEsY0FBTztBQUFBLElBQzVDO0FBQUEsSUFFTyxLQUFLLEtBQXVCO0FBRWpDLFlBQU0sS0FBSyxLQUFLLE1BQU0sSUFBSSxNQUFNO0FBQ2hDLFdBQUssVUFBVSxjQUFjLEdBQUcsRUFBRTtBQUNsQyxXQUFLLFVBQVUsTUFBTSxRQUFRLEdBQUcsRUFBRTtBQUNsQyxXQUFLLFVBQVUsVUFBVSxPQUFPLE9BQU8sTUFBTSxFQUFFO0FBRS9DLFlBQU0sU0FBUyxJQUFJLGlCQUFpQjtBQUNwQyxXQUFLLFVBQVUsY0FBYyxHQUFHLE1BQU07QUFDdEMsV0FBSyxVQUFVLE1BQU0sUUFBUSxHQUFHLE1BQU07QUFFdEMsV0FBSyxXQUFXLGNBQWMsR0FBRyxLQUFLLE1BQU0sSUFBSSxPQUFPLENBQUM7QUFDeEQsV0FBSyxTQUFTLGNBQWMsR0FBRyxLQUFLLE1BQU0sSUFBSSxLQUFLLENBQUM7QUFDcEQsV0FBSyxTQUFTLGNBQWMsU0FBUyxJQUFJLEtBQUs7QUFFOUMsWUFBTSxPQUFPLEtBQUssSUFBSSxHQUFHLEtBQUssS0FBSyxJQUFJLFVBQVUsQ0FBQztBQUNsRCxZQUFNLEtBQUssT0FBTyxLQUFLLE1BQU0sT0FBTyxFQUFFLENBQUMsRUFBRSxTQUFTLEdBQUcsR0FBRztBQUN4RCxZQUFNLEtBQUssT0FBTyxPQUFPLEVBQUUsRUFBRSxTQUFTLEdBQUcsR0FBRztBQUM1QyxXQUFLLFNBQVMsY0FBYyxHQUFHLEVBQUUsSUFBSSxFQUFFO0FBR3ZDLFdBQUssUUFBUSxZQUFZO0FBQ3pCLFVBQUksSUFBSSxhQUFhLGtCQUFrQjtBQUNyQyxhQUFLLFFBQVEsVUFBVSxJQUFJLFVBQVU7QUFDckMsYUFBSyxRQUFRLGNBQWM7QUFBQSxNQUM3QixXQUFXLElBQUksYUFBYSxhQUFhO0FBQ3ZDLGFBQUssUUFBUSxVQUFVLElBQUksTUFBTTtBQUNqQyxhQUFLLFFBQVEsY0FBYztBQUFBLE1BQzdCLE9BQU87QUFDTCxhQUFLLFFBQVEsY0FBYztBQUFBLE1BQzdCO0FBR0EsVUFBSSxJQUFJLE1BQU0sUUFBUSxLQUFLLElBQUksTUFBTSxNQUFNO0FBQ3pDLGFBQUssWUFBWSxjQUFjLElBQUksTUFBTTtBQUN6QyxhQUFLLFlBQVksWUFBWSx3QkFBd0IsSUFBSSxNQUFNLElBQUk7QUFBQSxNQUNyRSxPQUFPO0FBQ0wsYUFBSyxZQUFZLFlBQVk7QUFBQSxNQUMvQjtBQUdBLFdBQUssU0FBUyxZQUNaLElBQUksV0FBVyxXQUNYLDhIQUNBO0FBR04sWUFBTSxPQUFxQyxFQUFFLE9BQU8sT0FBTyxTQUFTLE9BQU8sUUFBUSxNQUFNO0FBQ3pGLGlCQUFXLE1BQU0sZ0JBQWdCO0FBQy9CLGNBQU0sSUFBSSxJQUFJLFFBQVEsRUFBRTtBQUN4QixjQUFNLE1BQU0sS0FBSyxVQUFVLEVBQUU7QUFDN0IsWUFBSSxVQUFVLE9BQU8sVUFBVSxFQUFFLE1BQU07QUFDdkMsWUFBSSxXQUFXLElBQUksV0FBVyxhQUFjLENBQUMsRUFBRSxXQUFXLEVBQUUsV0FBVyxLQUFLLElBQUksVUFBVSxFQUFFO0FBRTVGLFlBQUksRUFBRSxRQUFRO0FBQ1osZ0JBQU0sTUFBTSxLQUFLLE1BQU0sRUFBRSxXQUFXLEdBQUc7QUFDdkMsZUFBSyxTQUFTLEVBQUUsRUFBRSxjQUFjO0FBQ2hDLGVBQUssTUFBTSxFQUFFLEVBQUUsY0FBYyxHQUFHLEdBQUc7QUFDbkMsZUFBSyxPQUFPLEVBQUUsRUFBRSxNQUFNLFFBQVEsR0FBRyxHQUFHO0FBQUEsUUFDdEMsV0FBVyxFQUFFLFdBQVcsR0FBRztBQUN6QixnQkFBTSxRQUFRLEtBQUssTUFBTyxFQUFFLFdBQVcsRUFBRSxjQUFlLEdBQUc7QUFDM0QsZUFBSyxTQUFTLEVBQUUsRUFBRSxjQUFjLE1BQU0sRUFBRSxTQUFTLFFBQVEsQ0FBQyxDQUFDO0FBQzNELGVBQUssTUFBTSxFQUFFLEVBQUUsY0FBYyxLQUFLLEVBQUU7QUFDcEMsZUFBSyxPQUFPLEVBQUUsRUFBRSxNQUFNLFFBQVEsR0FBRyxLQUFLO0FBQUEsUUFDeEMsT0FBTztBQUNMLGVBQUssU0FBUyxFQUFFLEVBQUUsY0FBYztBQUNoQyxlQUFLLE1BQU0sRUFBRSxFQUFFLGNBQWMsS0FBSyxFQUFFO0FBQ3BDLGVBQUssT0FBTyxFQUFFLEVBQUUsTUFBTSxRQUFRO0FBQUEsUUFDaEM7QUFBQSxNQUNGO0FBR0EsV0FBSyxTQUFTLFdBQVcsSUFBSSxXQUFXLGFBQWEsSUFBSSxnQkFBZ0IsS0FBSyxJQUFJLFVBQVU7QUFDNUYsVUFBSSxJQUFJLGdCQUFnQixHQUFHO0FBQ3pCLGFBQUssWUFBWSxjQUFjLE1BQU0sSUFBSSxjQUFjLFFBQVEsQ0FBQyxDQUFDO0FBQ2pFLGFBQUssVUFBVSxNQUFNLFFBQVEsR0FBRyxLQUFLLE1BQU8sSUFBSSxnQkFBZ0IsSUFBSSxtQkFBb0IsR0FBRyxDQUFDO0FBQUEsTUFDOUYsT0FBTztBQUNMLGFBQUssWUFBWSxjQUFjO0FBQy9CLGFBQUssVUFBVSxNQUFNLFFBQVE7QUFBQSxNQUMvQjtBQUVBLFdBQUssU0FBUyxXQUFXLElBQUksV0FBVyxhQUFhLElBQUksZ0JBQWdCLEtBQUssSUFBSSxVQUFVO0FBQzVGLFVBQUksSUFBSSxnQkFBZ0IsR0FBRztBQUN6QixhQUFLLFlBQVksY0FBYyxNQUFNLElBQUksY0FBYyxRQUFRLENBQUMsQ0FBQztBQUNqRSxhQUFLLFVBQVUsTUFBTSxRQUFRLEdBQUcsS0FBSyxNQUFPLElBQUksZ0JBQWdCLElBQUksbUJBQW9CLEdBQUcsQ0FBQztBQUFBLE1BQzlGLE9BQU87QUFDTCxhQUFLLFlBQVksY0FBYztBQUMvQixhQUFLLFVBQVUsTUFBTSxRQUFRO0FBQUEsTUFDL0I7QUFHQSxVQUFJLEtBQUssZUFBZSxJQUFJLFFBQVE7QUFDbEMsYUFBSyxhQUFhLElBQUk7QUFDdEIsYUFBSyxTQUFTLFVBQVUsT0FBTyxVQUFVLElBQUksV0FBVyxTQUFTO0FBQ2pFLGFBQUssYUFBYSxVQUFVLE9BQU8sVUFBVSxJQUFJLFdBQVcsT0FBTztBQUNuRSxhQUFLLGVBQWUsVUFBVSxPQUFPLFVBQVUsSUFBSSxXQUFXLFNBQVM7QUFDdkUsYUFBSyxXQUFXLFVBQVUsT0FBTyxVQUFVLElBQUksV0FBVyxjQUFjLElBQUksV0FBVyxRQUFRO0FBRS9GLFlBQUksSUFBSSxXQUFXLFdBQVc7QUFDNUIsZUFBSyxtQkFBbUIsR0FBRztBQUFBLFFBQzdCLFdBQVcsSUFBSSxXQUFXLFlBQVk7QUFDcEMsZUFBSyxTQUFTLGNBQWM7QUFDNUIsZUFBSyxTQUFTLGNBQWM7QUFDNUIsZUFBSyxRQUFRLGNBQ1g7QUFDRixlQUFLLFNBQVMsY0FBYyxHQUFHLEtBQUssTUFBTSxJQUFJLEtBQUssQ0FBQztBQUNwRCxlQUFLLFFBQVEsY0FBYyxHQUFHLEtBQUssTUFBTSxJQUFJLFNBQVMsQ0FBQztBQUN2RCxlQUFLLFNBQVMsY0FBYyxHQUFHLElBQUksS0FBSztBQUN4QyxlQUFLLFVBQVUsY0FBYyxHQUFHLElBQUksaUJBQWlCO0FBQ3JELGVBQUssV0FBVyxjQUFjO0FBQUEsUUFDaEMsV0FBVyxJQUFJLFdBQVcsVUFBVTtBQUNsQyxlQUFLLFNBQVMsY0FBYztBQUM1QixlQUFLLFNBQVMsY0FBYztBQUM1QixlQUFLLFFBQVEsY0FBYztBQUMzQixlQUFLLFNBQVMsY0FBYyxHQUFHLEtBQUssTUFBTSxJQUFJLEtBQUssQ0FBQztBQUNwRCxlQUFLLFFBQVEsY0FBYyxHQUFHLEtBQUssTUFBTSxJQUFJLFNBQVMsQ0FBQztBQUN2RCxlQUFLLFNBQVMsY0FBYyxHQUFHLElBQUksS0FBSztBQUN4QyxlQUFLLFVBQVUsY0FBYyxHQUFHLElBQUksaUJBQWlCO0FBQ3JELGVBQUssV0FBVyxjQUFjO0FBQUEsUUFDaEM7QUFBQSxNQUNGO0FBQUEsSUFDRjtBQUFBLElBRVEsbUJBQW1CLEtBQXVCO0FBQ2hELFlBQU0sYUFBYSxJQUFJLFNBQVMsV0FBVztBQUMzQyxXQUFLLGFBQWEsY0FBYyxhQUM1QixTQUFTLElBQUksS0FBSyw2QkFDbEIsU0FBUyxJQUFJLEtBQUs7QUFDdEIsV0FBSyxlQUFlLGNBQWMsYUFDOUIsbUVBQW1FLElBQUksUUFBUSxDQUFDLE1BQ2hGLHFCQUFxQixLQUFLLE1BQU0sSUFBSSxNQUFNLENBQUMsMENBQTBDLElBQUksUUFBUSxDQUFDO0FBRXRHLFdBQUssWUFBWSxZQUFZO0FBQzdCLGlCQUFXLE9BQU8sSUFBSSxpQkFBaUI7QUFDckMsY0FBTSxRQUFRLElBQUksU0FBUyxJQUFJLEVBQUUsS0FBSztBQUN0QyxjQUFNLE9BQU8sU0FBUyxjQUFjLFFBQVE7QUFDNUMsYUFBSyxZQUFZO0FBQ2pCLGFBQUssWUFBWTtBQUFBO0FBQUEscUNBRWMsSUFBSSxHQUFHLEdBQUcsUUFBUSxJQUFJLFlBQVMsUUFBUSxDQUFDLEtBQUssRUFBRTtBQUFBLHVDQUM3QyxJQUFJLEtBQUs7QUFBQTtBQUFBLG9DQUVaLElBQUksV0FBVztBQUFBO0FBQUE7QUFHN0MsYUFBSyxpQkFBaUIsU0FBUyxNQUFNLEtBQUssVUFBVSxnQkFBZ0IsSUFBSSxFQUFFLENBQUM7QUFDM0UsYUFBSyxZQUFZLFlBQVksSUFBSTtBQUFBLE1BQ25DO0FBQUEsSUFDRjtBQUFBLEVBQ0Y7OztBQ3BRQSxNQUFNLGVBQXlCO0FBQUEsSUFDN0IsZUFBZTtBQUFBLElBQ2YsV0FBVztBQUFBLElBQ1gsV0FBVztBQUFBLEVBQ2I7QUFFQSxpQkFBZSxZQUEyQjtBQUV4QyxRQUFJLFNBQVMsT0FBTyxPQUFPO0FBQ3pCLFlBQU0sU0FBUyxNQUFNO0FBQUEsSUFDdkI7QUFFQSxVQUFNLFNBQVMsU0FBUyxlQUFlLGFBQWE7QUFDcEQsVUFBTSxRQUFRLElBQUksZ0JBQWdCO0FBQ2xDLFNBQUssTUFBTSxRQUFRO0FBRW5CLFVBQU0sV0FBVyxJQUFJLGFBQWEsTUFBTTtBQUV4QyxVQUFNLGlCQUFpQixNQUFNO0FBQzNCLFdBQUssVUFBb0IseUJBQXlCO0FBQUEsUUFDaEQsZUFBZTtBQUFBLFFBQ2YsV0FBVyxLQUFLLElBQUksSUFBSSxXQUFXLEtBQUssTUFBTSxJQUFJLEtBQUssQ0FBQztBQUFBLFFBQ3hELFdBQVcsS0FBSyxJQUFJLElBQUksV0FBVyxJQUFJLEtBQUs7QUFBQSxNQUM5QyxDQUFDO0FBQUEsSUFDSDtBQUVBLFFBQUk7QUFFSixVQUFNLE1BQU0sSUFBSSxXQUFXLE9BQU87QUFBQSxNQUNoQyxnQkFBZ0IsTUFBTSxJQUFJLEtBQUssR0FBRztBQUFBLE1BQ2xDLGlCQUFpQjtBQUFBLElBQ25CLENBQUM7QUFHRCxVQUFNLFFBQVEsTUFBTSxVQUFvQix5QkFBeUIsWUFBWTtBQUM3RSxRQUFJLFNBQVMsT0FBTyxVQUFVLFVBQVU7QUFDdEMsVUFBSSxZQUFZLE9BQU8sU0FBUyxNQUFNLFNBQVMsSUFBSSxNQUFNLFlBQVk7QUFDckUsVUFBSSxZQUFZLE9BQU8sU0FBUyxNQUFNLFNBQVMsSUFBSSxNQUFNLFlBQVk7QUFBQSxJQUN2RTtBQUVBO0FBQUEsTUFDRSxPQUFPO0FBQUEsUUFDTCx1QkFBdUI7QUFBQSxVQUNyQixlQUFlO0FBQUEsVUFDZixXQUFXLEtBQUssSUFBSSxJQUFJLFdBQVcsS0FBSyxNQUFNLElBQUksS0FBSyxDQUFDO0FBQUEsVUFDeEQsV0FBVyxLQUFLLElBQUksSUFBSSxXQUFXLElBQUksS0FBSztBQUFBLFFBQzlDO0FBQUEsTUFDRjtBQUFBLE1BQ0EsRUFBRSxZQUFZLEtBQU07QUFBQSxJQUN0QjtBQUVBLFVBQU0sZ0JBQWdCLE1BQU07QUFDMUIsWUFBTSxrQkFBa0I7QUFDeEIsWUFBTSxZQUFZO0FBQ2xCLFVBQUksSUFBSSxXQUFXLFVBQVU7QUFDM0IsWUFBSSxTQUFTO0FBQ2IsV0FBRyxLQUFLLEdBQUc7QUFBQSxNQUNiLE9BQU87QUFDTCxZQUFJLGFBQWE7QUFBQSxNQUNuQjtBQUFBLElBQ0Y7QUFFQSxTQUFLLElBQUksYUFBYTtBQUFBLE1BQ3BCLFNBQVMsTUFBTTtBQUNiLGNBQU0sa0JBQWtCO0FBQ3hCLGNBQU0sWUFBWTtBQUNsQixZQUFJLGFBQWE7QUFBQSxNQUNuQjtBQUFBLE1BQ0EsV0FBVztBQUFBLE1BQ1gsb0JBQW9CLENBQUMsT0FBcUI7QUFDeEMsY0FBTSxrQkFBa0I7QUFDeEIsWUFBSSxpQkFBaUIsRUFBRTtBQUFBLE1BQ3pCO0FBQUEsTUFDQSxnQkFBZ0IsTUFBTTtBQUNwQixjQUFNLGtCQUFrQjtBQUN4QixZQUFJLGFBQWE7QUFBQSxNQUNuQjtBQUFBLE1BQ0EsZUFBZSxNQUFNO0FBQ25CLGNBQU0sa0JBQWtCO0FBQ3hCLFlBQUksWUFBWTtBQUFBLE1BQ2xCO0FBQUEsTUFDQSxjQUFjLE1BQU07QUFDbEIsY0FBTSxrQkFBa0I7QUFDeEIsZUFBTyxNQUFNLFdBQVc7QUFBQSxNQUMxQjtBQUFBLE1BQ0EsZUFBZSxNQUFNO0FBQ25CLGNBQU0sa0JBQWtCO0FBQ3hCLGNBQU0sWUFBWTtBQUNsQixZQUFJLElBQUksV0FBVyxXQUFXO0FBQzVCLGNBQUksU0FBUztBQUNiLGFBQUcsS0FBSyxHQUFHO0FBQUEsUUFDYixXQUFXLElBQUksV0FBVyxVQUFVO0FBQ2xDLGNBQUksU0FBUztBQUNiLGFBQUcsS0FBSyxHQUFHO0FBQUEsUUFDYjtBQUFBLE1BQ0Y7QUFBQSxNQUNBLGlCQUFpQixDQUFDLE9BQWtCO0FBQ2xDLGNBQU0sa0JBQWtCO0FBQ3hCLFlBQUksY0FBYyxFQUFFO0FBQUEsTUFDdEI7QUFBQSxJQUNGLENBQUM7QUFFRCxPQUFHLGVBQWUsTUFBTSxRQUFRLENBQUM7QUFDakMsT0FBRyxLQUFLLEdBQUc7QUFHWCxXQUFPLGlCQUFpQixlQUFlLENBQUMsTUFBb0I7QUFDMUQsWUFBTSxLQUFLLFNBQVMsYUFBYSxFQUFFLFNBQVMsRUFBRSxPQUFPO0FBQ3JELFVBQUksR0FBRyxRQUFRLE1BQU07QUFDbkIsWUFBSSxnQkFBZ0IsSUFBSSxjQUFjLEdBQUcsR0FBRyxHQUFHLENBQUM7QUFBQSxNQUNsRCxPQUFPO0FBQ0wsWUFBSSxnQkFBZ0I7QUFBQSxNQUN0QjtBQUFBLElBQ0YsQ0FBQztBQUVELFdBQU8saUJBQWlCLGdCQUFnQixNQUFNO0FBQzVDLFVBQUksZ0JBQWdCO0FBQUEsSUFDdEIsQ0FBQztBQUVELFdBQU8saUJBQWlCLGVBQWUsQ0FBQyxNQUFvQjtBQUMxRCxZQUFNLGtCQUFrQjtBQUN4QixVQUFJLElBQUksV0FBVyxVQUFXO0FBQzlCLFlBQU0sS0FBSyxTQUFTLGFBQWEsRUFBRSxTQUFTLEVBQUUsT0FBTztBQUNyRCxVQUFJLEdBQUcsUUFBUSxNQUFNO0FBQ25CLGNBQU0sU0FBUyxJQUFJLGNBQWMsR0FBRyxHQUFHLEdBQUcsQ0FBQztBQUMzQyxZQUFJLGFBQWEsTUFBTTtBQUFBLE1BQ3pCO0FBQUEsSUFDRixDQUFDO0FBR0QsV0FBTyxpQkFBaUIsV0FBVyxDQUFDLE1BQXFCO0FBQ3ZELFVBQUksRUFBRSxPQUFRO0FBQ2QsWUFBTSxNQUFNLEVBQUUsSUFBSSxZQUFZO0FBRTlCLFVBQUksSUFBSSxXQUFXLFlBQVksUUFBUSxXQUFXLFFBQVEsTUFBTTtBQUM5RCxVQUFFLGVBQWU7QUFDakIsY0FBTSxrQkFBa0I7QUFDeEIsWUFBSSxhQUFhO0FBQ2pCO0FBQUEsTUFDRjtBQUVBLFVBQUksUUFBUSxPQUFPLFFBQVEsVUFBVTtBQUNuQyxZQUFJLElBQUksV0FBVyxXQUFXO0FBQzVCLFlBQUUsZUFBZTtBQUNqQixjQUFJLFNBQVM7QUFDYixhQUFHLEtBQUssR0FBRztBQUFBLFFBQ2IsV0FBVyxJQUFJLFdBQVcsVUFBVTtBQUNsQyxZQUFFLGVBQWU7QUFDakIsY0FBSSxTQUFTO0FBQ2IsYUFBRyxLQUFLLEdBQUc7QUFBQSxRQUNiO0FBQ0E7QUFBQSxNQUNGO0FBRUEsVUFBSSxJQUFJLFdBQVcsVUFBVztBQUU5QixVQUFJLFFBQVEsS0FBSztBQUNmLFVBQUUsZUFBZTtBQUNqQixjQUFNLFVBQVUsSUFBSSxRQUFRLEtBQUssQ0FBQyxPQUFPLEVBQUUsaUJBQWlCLEtBQUssRUFBRSxnQkFBZ0IsRUFBRSxlQUFlLENBQUM7QUFDckcsWUFBSSxhQUFhLFVBQVUsUUFBUSxRQUFRLElBQUksaUJBQWlCLElBQUksSUFBSSxnQkFBZ0IsSUFBSSxjQUFjO0FBQUEsTUFDNUcsV0FBVyxRQUFRLElBQUssS0FBSSxpQkFBaUIsT0FBTztBQUFBLGVBQzNDLFFBQVEsSUFBSyxLQUFJLGlCQUFpQixTQUFTO0FBQUEsZUFDM0MsUUFBUSxJQUFLLEtBQUksaUJBQWlCLFFBQVE7QUFBQSxlQUMxQyxRQUFRLElBQUssS0FBSSxhQUFhO0FBQUEsZUFDOUIsUUFBUSxJQUFLLEtBQUksWUFBWTtBQUFBLGVBQzdCLE9BQU8sT0FBTyxPQUFPLEtBQUs7QUFDakMsWUFBSSxhQUFhLFNBQVMsS0FBSyxFQUFFLElBQUksQ0FBQztBQUFBLE1BQ3hDO0FBQUEsSUFDRixDQUFDO0FBR0QsUUFBSSxjQUF5QixDQUFDO0FBQzlCLFVBQU0sY0FBYyxNQUFNO0FBQ3hCLFlBQU0sT0FBTyxVQUFVLGNBQWM7QUFDckMsVUFBSSxDQUFDLEtBQU07QUFDWCxZQUFNLE1BQU0sS0FBSyxDQUFDO0FBQ2xCLFVBQUksQ0FBQyxJQUFLO0FBRVYsWUFBTSxVQUFVLENBQUMsUUFBZ0IsUUFBUSxJQUFJLFFBQVEsR0FBRyxHQUFHLFdBQVcsQ0FBQyxZQUFZLEdBQUcsQ0FBQztBQUV2RixVQUFJLElBQUksV0FBVyxZQUFZLFFBQVEsQ0FBQyxLQUFLLFFBQVEsQ0FBQyxJQUFJO0FBQ3hELGNBQU0sa0JBQWtCO0FBQ3hCLFlBQUksYUFBYTtBQUFBLE1BQ25CLFdBQVcsSUFBSSxXQUFXLFdBQVc7QUFDbkMsY0FBTSxLQUFLLElBQUksS0FBSyxDQUFDLEtBQUs7QUFDMUIsY0FBTSxLQUFLLElBQUksS0FBSyxDQUFDLEtBQUs7QUFDMUIsWUFBSSxLQUFLLE1BQU0sSUFBSSxFQUFFLElBQUksTUFBTTtBQUM3QixjQUFJLGdCQUFnQixJQUFJLGNBQWMsSUFBSSxFQUFFO0FBQzVDLGNBQUksaUJBQWlCLElBQUk7QUFBQSxRQUMzQjtBQUNBLFlBQUksUUFBUSxDQUFDLEVBQUcsS0FBSSxhQUFhLElBQUksY0FBYztBQUNuRCxZQUFJLFFBQVEsQ0FBQyxFQUFHLEtBQUksaUJBQWlCLE9BQU87QUFDNUMsWUFBSSxRQUFRLENBQUMsRUFBRyxLQUFJLGlCQUFpQixTQUFTO0FBQzlDLFlBQUksUUFBUSxDQUFDLEVBQUcsS0FBSSxpQkFBaUIsUUFBUTtBQUM3QyxZQUFJLFFBQVEsQ0FBQyxFQUFHLEtBQUksYUFBYTtBQUNqQyxZQUFJLFFBQVEsQ0FBQyxFQUFHLEtBQUksWUFBWTtBQUFBLE1BQ2xDLFdBQVcsSUFBSSxXQUFXLGVBQWUsUUFBUSxDQUFDLEtBQUssUUFBUSxDQUFDLElBQUk7QUFDbEUsWUFBSSxhQUFhO0FBQUEsTUFDbkI7QUFFQSxvQkFBYyxJQUFJLFFBQVEsSUFBSSxDQUFDLE1BQU0sUUFBUSxHQUFHLE9BQU8sQ0FBQztBQUFBLElBQzFEO0FBR0EsVUFBTSxXQUFXLE1BQU0sU0FBUyxPQUFPO0FBQ3ZDLFdBQU8saUJBQWlCLFVBQVUsUUFBUTtBQUcxQyxVQUFNLGFBQXlCO0FBQUEsTUFDN0IsSUFBSSxRQUFRO0FBQ1YsZUFBTztBQUFBLFVBQ0wsUUFBUSxJQUFJO0FBQUEsVUFDWixPQUFPLEtBQUssTUFBTSxJQUFJLEtBQUs7QUFBQSxVQUMzQixPQUFPLEtBQUssS0FBSyxJQUFJLFNBQVMsRUFBRTtBQUFBLFVBQ2hDLFFBQVEsS0FBSyxNQUFNLElBQUksTUFBTTtBQUFBLFVBQzdCLGVBQWUsSUFBSSxpQkFBaUI7QUFBQSxVQUNwQyxPQUFPLElBQUk7QUFBQSxVQUNYLFNBQVMsS0FBSyxNQUFNLElBQUksT0FBTztBQUFBLFVBQy9CLGVBQWUsSUFBSSxTQUFTO0FBQUEsVUFDNUIsZ0JBQWdCLElBQUksa0JBQWtCO0FBQUEsVUFDdEMsVUFBVSxJQUFJO0FBQUEsVUFDZCxlQUFlLElBQUksaUJBQWlCO0FBQUEsVUFDcEMsUUFBUSxFQUFFLEdBQUcsU0FBUyxPQUFPLElBQUksR0FBRyxTQUFTLE9BQU8sR0FBRztBQUFBLFFBQ3pEO0FBQUEsTUFDRjtBQUFBLE1BQ0EsSUFBSSxTQUFpQjtBQUNuQixjQUFNLFFBQVEsS0FBSyxJQUFJLEdBQUcsS0FBSyxNQUFNLFVBQVUsRUFBRSxDQUFDO0FBQ2xELGNBQU0sS0FBSyxVQUFVO0FBQ3JCLGlCQUFTLElBQUksR0FBRyxJQUFJLE9BQU8sS0FBSztBQUM5QixjQUFJLEtBQUssRUFBRTtBQUFBLFFBQ2I7QUFDQSxpQkFBUyxPQUFPLEdBQUc7QUFDbkIsV0FBRyxLQUFLLEdBQUc7QUFBQSxNQUNiO0FBQUEsTUFDQSxRQUFRO0FBQ04sWUFBSSxJQUFJLFdBQVcsV0FBVztBQUM1QixjQUFJLFNBQVM7QUFDYixhQUFHLEtBQUssR0FBRztBQUFBLFFBQ2I7QUFBQSxNQUNGO0FBQUEsTUFDQSxTQUFTO0FBQ1AsWUFBSSxJQUFJLFdBQVcsVUFBVTtBQUMzQixjQUFJLFNBQVM7QUFDYixhQUFHLEtBQUssR0FBRztBQUFBLFFBQ2I7QUFBQSxNQUNGO0FBQUEsTUFDQSxRQUFRO0FBQ04sWUFBSSxhQUFhO0FBQ2pCLGlCQUFTLE9BQU8sR0FBRztBQUNuQixXQUFHLEtBQUssR0FBRztBQUFBLE1BQ2I7QUFBQSxNQUNBLFVBQVU7QUFDUixZQUFJLGFBQWE7QUFDakIsaUJBQVMsT0FBTyxHQUFHO0FBQ25CLFdBQUcsS0FBSyxHQUFHO0FBQUEsTUFDYjtBQUFBLE1BQ0EsaUJBQWlCLElBQWtCO0FBQ2pDLFlBQUksaUJBQWlCLEVBQUU7QUFDdkIsaUJBQVMsT0FBTyxHQUFHO0FBQ25CLFdBQUcsS0FBSyxHQUFHO0FBQUEsTUFDYjtBQUFBLE1BQ0EsZUFBZTtBQUNiLFlBQUksYUFBYTtBQUNqQixpQkFBUyxPQUFPLEdBQUc7QUFDbkIsV0FBRyxLQUFLLEdBQUc7QUFBQSxNQUNiO0FBQUEsTUFDQSxjQUFjO0FBQ1osWUFBSSxZQUFZO0FBQ2hCLGlCQUFTLE9BQU8sR0FBRztBQUNuQixXQUFHLEtBQUssR0FBRztBQUFBLE1BQ2I7QUFBQSxNQUNBLGFBQWEsYUFBcUI7QUFDaEMsWUFBSSxhQUFhLFdBQVc7QUFDNUIsaUJBQVMsT0FBTyxHQUFHO0FBQ25CLFdBQUcsS0FBSyxHQUFHO0FBQUEsTUFDYjtBQUFBLE1BQ0EsYUFBYSxhQUFzQjtBQUNqQyxZQUFJLGFBQWEsV0FBVztBQUM1QixpQkFBUyxPQUFPLEdBQUc7QUFDbkIsV0FBRyxLQUFLLEdBQUc7QUFBQSxNQUNiO0FBQUEsTUFDQSxjQUFjLElBQWU7QUFDM0IsWUFBSSxjQUFjLEVBQUU7QUFDcEIsaUJBQVMsT0FBTyxHQUFHO0FBQ25CLFdBQUcsS0FBSyxHQUFHO0FBQUEsTUFDYjtBQUFBLElBQ0Y7QUFDQSxXQUFPLE9BQU87QUFHZCxRQUFJLFNBQVMsWUFBWSxJQUFJO0FBQzdCLFFBQUksV0FBVztBQUVmLFVBQU0sT0FBTyxDQUFDLE9BQWU7QUFDM0IsWUFBTSxLQUFLLEtBQUssSUFBSSxNQUFNLEtBQUssSUFBSSxJQUFJLEtBQUssVUFBVSxHQUFJLENBQUM7QUFDM0QsZUFBUztBQUVULGtCQUFZO0FBQ1osVUFBSSxLQUFLLEVBQUU7QUFDWCxlQUFTLE9BQU8sR0FBRztBQUVuQixrQkFBWTtBQUNaLFVBQUksWUFBWSxNQUFNO0FBQ3BCLG1CQUFXO0FBQ1gsV0FBRyxLQUFLLEdBQUc7QUFBQSxNQUNiO0FBRUEsNEJBQXNCLElBQUk7QUFBQSxJQUM1QjtBQUVBLGFBQVMsT0FBTyxHQUFHO0FBQ25CLDBCQUFzQixJQUFJO0FBQUEsRUFDNUI7QUFFQSxPQUFLLFVBQVU7IiwKICAibmFtZXMiOiBbInJlc0NvdW50Il0KfQo=
