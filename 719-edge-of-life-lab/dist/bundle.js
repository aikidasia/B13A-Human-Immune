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

  // ../tmp/pf-build-phaser-shim-DlTYk3/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-DlTYk3/phaser-global-shim.cjs"(exports, module) {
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
  var LabAudio = class {
    manager;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.manager = createAudio({
        bgmVolume: 0.34,
        sfxVolume: 0.75,
        muteStorageKey: "edge_of_life_lab_muted",
        defaultSfxMinGapMs: 40
      });
    }
    async initAndUnlock() {
      this.manager.unlock();
      if (!this.loaded) {
        this.loaded = true;
        await this.manager.load({
          bgm: "assets/audio/lab_theme.mp3",
          pipette: "assets/audio/pipette.wav",
          scan: "assets/audio/scan.wav",
          sort_good: "assets/audio/sort_good.wav",
          mutate: "assets/audio/mutate.wav",
          decontaminate: "assets/audio/decontaminate.wav",
          cheer: "assets/audio/cheer.wav",
          upgrade: "assets/audio/upgrade.wav",
          click: "assets/audio/click.wav"
        });
      }
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.manager.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 600 });
      }
    }
    playSfx(key, jitter = 0.04) {
      this.manager.unlock();
      this.manager.playSfx(key, { jitter });
    }
    toggleMute() {
      const next = this.manager.toggleMute();
      if (!next && !this.bgmStarted && this.loaded) {
        this.bgmStarted = true;
        this.manager.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 300 });
      }
      return next;
    }
    isMuted() {
      return this.manager.isMuted();
    }
    dispose() {
      this.manager.dispose();
    }
  };

  // src/scenes/LabScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());

  // src/data/specimens.ts
  var DIAGNOSTIC_TESTS = [
    {
      id: "metabolism",
      name: "Metabolism Test",
      shortName: "Metabolism",
      subtitle: "Checks for ATP energy",
      keyHint: "1",
      colorHex: "#e69d2c",
      colorNum: 15113516,
      symbol: "ATP"
    },
    {
      id: "ribosomes",
      name: "Ribosome Stain",
      shortName: "Ribosomes",
      subtitle: "Protein-making factories",
      keyHint: "2",
      colorHex: "#2aa376",
      colorNum: 2794358,
      symbol: "RIB"
    },
    {
      id: "shell",
      name: "DNA/RNA Shell Scan",
      shortName: "Shell & Genes",
      subtitle: "Capsid & genetic core",
      keyHint: "3",
      colorHex: "#7c5cbf",
      colorNum: 8150207,
      symbol: "DNA"
    },
    {
      id: "host",
      name: "Host Assay",
      shortName: "Host Assay",
      subtitle: "Alone vs. host-bound",
      keyHint: "4",
      colorHex: "#e56b6f",
      colorNum: 15035247,
      symbol: "HST"
    }
  ];
  var SPECTRUM_TRAYS = [
    {
      id: "chemistry",
      title: "Pure Chemistry / Viroid",
      shortDesc: "No capsid shell \xB7 bare RNA or protein",
      colorHex: "#e56b6f",
      colorNum: 15035247,
      keyHint: "Q"
    },
    {
      id: "virus",
      title: "Classic Virus / Virophage",
      shortDesc: "Compact capsid \xB7 no ribosomes \xB7 host-bound",
      colorHex: "#4b86d4",
      colorNum: 4949716,
      keyHint: "W"
    },
    {
      id: "giant",
      title: "Giant / Edge-of-Life",
      shortDesc: "Huge DNA + translation genes \xB7 no ribosomes",
      colorHex: "#7c5cbf",
      colorNum: 8150207,
      keyHint: "E"
    },
    {
      id: "living",
      title: "Cellular / Living",
      shortDesc: "Active ATP \xB7 ribosomes \xB7 independent cell",
      colorHex: "#2aa376",
      colorNum: 2794358,
      keyHint: "R"
    }
  ];
  var PIPETTE_UPGRADES = [
    {
      id: "metabolism",
      name: "Auto-Metabolism Pipette",
      description: "Automatically drops ATP reagent onto each new specimen.",
      cost: 30,
      colorHex: "#e69d2c",
      colorNum: 15113516,
      mountAngle: -Math.PI * 0.78
    },
    {
      id: "ribosomes",
      name: "Auto-Ribosome Scanner",
      description: "Automatically stains every arriving sample for ribosomes.",
      cost: 40,
      colorHex: "#2aa376",
      colorNum: 2794358,
      mountAngle: -Math.PI * 0.22
    },
    {
      id: "shell",
      name: "Auto-Shell Spectrograph",
      description: "Automatically scans DNA/RNA & protein capsids on arrival.",
      cost: 50,
      colorHex: "#7c5cbf",
      colorNum: 8150207,
      mountAngle: Math.PI * 0.22
    },
    {
      id: "host",
      name: "Auto-Host Assay Bot",
      description: "Automatically checks independent vs. host-dependent growth.",
      cost: 60,
      colorHex: "#e56b6f",
      colorNum: 15035247,
      mountAngle: Math.PI * 0.78
    }
  ];
  var SPECIMENS = [
    {
      id: "viroid",
      name: "Bare RNA Viroid",
      subtitle: "Naked circular RNA loop",
      textureKey: "spec_viroid",
      assetPath: "assets/sprites/spec_viroid.png",
      tray: "chemistry",
      rare: false,
      rewardRp: 15,
      displaySize: 132,
      bodyHeightPx: 245,
      traits: {
        metabolism: { badge: "NONE", tone: "neg", note: "No energy metabolism." },
        ribosomes: { badge: "ABSENT", tone: "neg", note: "No ribosomes at all." },
        shell: { badge: "BARE RNA", tone: "neg", note: "Naked RNA loop \u2014 no protein shell!" },
        host: { badge: "HOST-BOUND", tone: "neg", note: "Borrows plant enzymes to copy." }
      },
      cheerTitle: "Bare RNA Sorted!",
      cheerQuote: "Just a tiny naked loop of RNA\u2014not even a protein coat!",
      fact: "Viroids are smaller than any virus and have zero protein shell."
    },
    {
      id: "phage",
      name: "T4 Bacteriophage",
      subtitle: "Classic geometric virus",
      textureKey: "spec_phage",
      assetPath: "assets/sprites/spec_phage.png",
      tray: "virus",
      rare: false,
      rewardRp: 15,
      displaySize: 148,
      bodyHeightPx: 216,
      traits: {
        metabolism: { badge: "NONE", tone: "neg", note: "Inert outside a cell." },
        ribosomes: { badge: "ABSENT", tone: "neg", note: "No ribosomes inside." },
        shell: { badge: "DNA + CAPSID", tone: "mid", note: "Compact crystal head & tail." },
        host: { badge: "HOST-BOUND", tone: "neg", note: "Injects DNA into bacteria." }
      },
      cheerTitle: "Classic Phage!",
      cheerQuote: "A jewel-like crystal injector\u2014classic textbook virus!",
      fact: "Bacteriophages are the most abundant biological entities on Earth."
    },
    {
      id: "virophage",
      name: "Sputnik Virophage",
      subtitle: "Virus that infects giant viruses",
      textureKey: "spec_virophage",
      assetPath: "assets/sprites/spec_virophage.png",
      tray: "virus",
      rare: false,
      rewardRp: 18,
      displaySize: 122,
      bodyHeightPx: 207,
      traits: {
        metabolism: { badge: "NONE", tone: "neg", note: "No ATP engine." },
        ribosomes: { badge: "ABSENT", tone: "neg", note: "No protein factories." },
        shell: { badge: "TINY CAPSID", tone: "mid", note: "Compact icosahedral DNA shell." },
        host: { badge: "VIRUS-PARASITE", tone: "mid", note: "Infects OTHER giant viruses!" }
      },
      cheerTitle: "Virophage Caught!",
      cheerQuote: "A tiny virus that hijacks giant viruses\u2014wild!",
      fact: "Virophages cannot replicate alone; they parasitize giant virus factories."
    },
    {
      id: "mimivirus",
      name: "Mimivirus",
      subtitle: "Giant virus bigger than bacteria",
      textureKey: "spec_mimivirus",
      assetPath: "assets/sprites/spec_mimivirus.png",
      tray: "giant",
      rare: false,
      rewardRp: 20,
      displaySize: 164,
      bodyHeightPx: 263,
      traits: {
        metabolism: { badge: "NONE", tone: "neg", note: "No self-powered ATP cycle." },
        ribosomes: { badge: "ABSENT", tone: "neg", note: "No ribosomes\u2014yet has translation genes!" },
        shell: { badge: "GIANT DNA", tone: "mid", note: "Massive 1.2M bp DNA in fuzzy capsid." },
        host: { badge: "HOST-BOUND", tone: "neg", note: "Requires amoeba host to replicate." }
      },
      cheerTitle: "Giant Mimivirus!",
      cheerQuote: "Bigger than bacteria, yet right on the edge of life!",
      fact: "Mimivirus was first mistaken for a bacterium because of its huge size."
    },
    {
      id: "bacterium",
      name: "Classic Rod Bacterium",
      subtitle: "Independent cellular microbe",
      textureKey: "spec_bacterium",
      assetPath: "assets/sprites/spec_bacterium.png",
      tray: "living",
      rare: false,
      rewardRp: 15,
      displaySize: 148,
      bodyHeightPx: 250,
      traits: {
        metabolism: { badge: "ACTIVE ATP", tone: "pos", note: "Generates its own energy." },
        ribosomes: { badge: "PRESENT", tone: "pos", note: "Packed with 70S ribosomes." },
        shell: { badge: "CELL + DNA", tone: "pos", note: "Living membrane & circular DNA." },
        host: { badge: "INDEPENDENT", tone: "pos", note: "Divides freely on its own." }
      },
      cheerTitle: "Living Cell!",
      cheerQuote: "Full metabolism, ribosomes, and self-replication\u2014alive!",
      fact: "Bacteria are true living cells with full protein-making ribosomes."
    },
    {
      id: "pandoravirus",
      name: "Pandoravirus",
      subtitle: "Amphora-shaped mystery giant",
      textureKey: "spec_pandoravirus",
      assetPath: "assets/sprites/spec_pandoravirus.png",
      tray: "giant",
      rare: true,
      rewardRp: 35,
      displaySize: 168,
      bodyHeightPx: 320,
      traits: {
        metabolism: { badge: "NONE", tone: "neg", note: "Dormant until inside amoeba." },
        ribosomes: { badge: "ABSENT", tone: "neg", note: "No ribosomes; 90% mystery genes!" },
        shell: { badge: "GIANT AMPHORA", tone: "mid", note: "2.5M bp DNA in vase-like shell." },
        host: { badge: "HOST-BOUND", tone: "neg", note: "Reprograms amoeba host." }
      },
      cheerTitle: "RARE: Pandoravirus!",
      cheerQuote: "Eureka! Over 90% of its giant genome is unknown to science!",
      fact: "Pandoravirus carries more DNA than some microscopic eukaryotic parasites."
    },
    {
      id: "prion",
      name: "Misfolded Prion",
      subtitle: "Self-propagating protein knot",
      textureKey: "spec_prion",
      assetPath: "assets/sprites/spec_prion.png",
      tray: "chemistry",
      rare: true,
      rewardRp: 35,
      displaySize: 132,
      bodyHeightPx: 248,
      traits: {
        metabolism: { badge: "NONE", tone: "neg", note: "Purely chemical folding." },
        ribosomes: { badge: "ABSENT", tone: "neg", note: "No ribosomes." },
        shell: { badge: "PROTEIN ONLY", tone: "neg", note: "Zero DNA, zero RNA, no shell!" },
        host: { badge: "TEMPLATE", tone: "neg", note: "Refolds host proteins on contact." }
      },
      cheerTitle: "RARE: Misfolded Prion!",
      cheerQuote: "No DNA or RNA at all\u2014just origami protein chemistry!",
      fact: "Prions replicate their shape purely by refolding matching proteins."
    },
    {
      id: "magneto",
      name: "Magnetotactic Bacterium",
      subtitle: "Compass-bearing living spiral",
      textureKey: "spec_magneto",
      assetPath: "assets/sprites/spec_magneto.png",
      tray: "living",
      rare: true,
      rewardRp: 35,
      displaySize: 158,
      bodyHeightPx: 297,
      traits: {
        metabolism: { badge: "ACTIVE ATP", tone: "pos", note: "Self-powered respiration." },
        ribosomes: { badge: "PRESENT", tone: "pos", note: "Builds proteins & compasses." },
        shell: { badge: "CELL + MAGNETS", tone: "pos", note: "Living cell with iron crystal chain." },
        host: { badge: "INDEPENDENT", tone: "pos", note: "Navigates magnetic fields solo!" }
      },
      cheerTitle: "RARE: Compass Microbe!",
      cheerQuote: "A living bacterium with its own built-in magnetic compass!",
      fact: "Magnetotactic bacteria synthesize tiny magnetic crystals to orient along Earth\u2019s field."
    }
  ];
  var SPECIMEN_BY_ID = Object.fromEntries(
    SPECIMENS.map((s) => [s.id, s])
  );
  function buildRoundQueue(round) {
    const byId = (id) => SPECIMEN_BY_ID[id];
    if (round === 1) {
      return [
        byId("bacterium"),
        byId("phage"),
        byId("viroid"),
        byId("mimivirus"),
        byId("pandoravirus")
      ];
    }
    if (round === 2) {
      return [
        byId("virophage"),
        byId("prion"),
        byId("mimivirus"),
        byId("bacterium"),
        byId("magneto")
      ];
    }
    if (round === 3) {
      return [
        byId("viroid"),
        byId("pandoravirus"),
        byId("virophage"),
        byId("prion"),
        byId("magneto"),
        byId("phage")
      ];
    }
    const commons = SPECIMENS.filter((s) => !s.rare);
    const rares = SPECIMENS.filter((s) => s.rare);
    const pool = [];
    const count = 6;
    for (let i = 0; i < count - 2; i++) {
      pool.push(commons[(round * 3 + i * 2) % commons.length]);
    }
    pool.push(rares[round % rares.length]);
    pool.push(rares[(round + 1) % rares.length]);
    for (let i = pool.length - 1; i > 0; i--) {
      const j = (round * 7 + i * 5) % (i + 1);
      const tmp = pool[i];
      pool[i] = pool[j];
      pool[j] = tmp;
    }
    return pool;
  }
  function getMutationHint(specimen, wrongTray) {
    if (specimen.tray === "chemistry") {
      return `Sample mutated! ${specimen.name} has NO protein shell (${specimen.traits.shell.badge}) \u2014 check Pure Chemistry / Viroid!`;
    }
    if (specimen.tray === "giant") {
      if (wrongTray === "living") {
        return `Sample mutated! ${specimen.name} is huge, but has NO ribosomes or ATP \u2014 try Giant / Edge-of-Life!`;
      }
      return `Sample mutated! ${specimen.name} has a massive genome & translation genes \u2014 try Giant / Edge-of-Life!`;
    }
    if (specimen.tray === "virus") {
      return `Sample mutated! ${specimen.name} has a compact capsid and no ribosomes \u2014 try Classic Virus / Virophage!`;
    }
    return `Sample mutated! ${specimen.name} has active ATP metabolism & ribosomes \u2014 try Cellular / Living!`;
  }
  function getAdjacentTray(tray) {
    const order = ["chemistry", "virus", "giant", "living"];
    const idx = order.indexOf(tray);
    if (idx <= 0) return order[1];
    if (idx >= order.length - 1) return order[order.length - 2];
    return order[idx + 1];
  }

  // src/scenes/LabScene.ts
  var LabScene = class extends import_phaser.default.Scene {
    audio;
    ui;
    onSaveRequest;
    // Persistent progression
    screen = "title";
    round = 1;
    rp = 0;
    score = 0;
    totalSorted = 0;
    discoveredIds = /* @__PURE__ */ new Set();
    ownedPipettes = /* @__PURE__ */ new Set();
    // Round & active specimen state
    roundQueue = [];
    specimenIndex = 0;
    raresInRound = 0;
    activeSpecimen = null;
    revealedTraits = /* @__PURE__ */ new Set();
    disruptedTray = null;
    isTransitioning = false;
    isDragging = false;
    hoveredDragTray = null;
    autoTestEvents = [];
    // Visual layers
    bgImage;
    stageGfx;
    vfxGfx;
    motes = [];
    titleFloaters = [];
    activeSprite = null;
    nextPreviewSprite = null;
    pipetteSprites = /* @__PURE__ */ new Map();
    mascotSprite;
    mascotHideEvent = null;
    // Layout coordinates (updated on resize)
    stageX = 640;
    stageY = 340;
    reticleRadius = 115;
    simTime = 0;
    activeBaseScale = 0.5;
    boundResize;
    boundKeyDown;
    constructor() {
      super({ key: "LabScene" });
    }
    configure(audio, ui, initialSave, onSaveRequest) {
      this.audio = audio;
      this.ui = ui;
      this.onSaveRequest = onSaveRequest;
      this.round = Math.max(1, initialSave.round || 1);
      this.rp = Math.max(0, initialSave.rp || 0);
      this.score = Math.max(0, initialSave.score || 0);
      this.totalSorted = Math.max(0, initialSave.totalSorted || 0);
      this.discoveredIds = new Set(initialSave.discoveredIds || []);
      this.ownedPipettes = new Set(initialSave.ownedPipettes || []);
    }
    preload() {
      this.load.image("microscope_bench", "assets/backgrounds/microscope_bench.png");
      this.load.image("mascot_microbe", "assets/sprites/mascot_microbe.png");
      this.load.image("robotic_pipette", "assets/sprites/robotic_pipette.png");
      for (const s of SPECIMENS) {
        this.load.image(s.textureKey, s.assetPath);
      }
    }
    create() {
      this.screen = "title";
      this.isTransitioning = false;
      this.isDragging = false;
      this.hoveredDragTray = null;
      this.disruptedTray = null;
      this.activeSprite = null;
      this.nextPreviewSprite = null;
      this.activeSpecimen = null;
      this.mascotHideEvent = null;
      this.clearAutoTestTimers();
      this.bgImage = this.add.image(0, 0, "microscope_bench").setOrigin(0.5).setDepth(0);
      this.motes = [];
      const moteColors = [7327940, 10059995, 15907157, 15762825];
      for (let i = 0; i < 22; i++) {
        const arc = this.add.circle(
          import_phaser.default.Math.Between(40, Math.max(200, this.scale.width - 40)),
          import_phaser.default.Math.Between(40, Math.max(200, this.scale.height - 40)),
          import_phaser.default.Math.Between(3, 8),
          moteColors[i % moteColors.length],
          0.18
        ).setDepth(2);
        this.motes.push({
          gfx: arc,
          vx: import_phaser.default.Math.FloatBetween(-12, 12),
          vy: import_phaser.default.Math.FloatBetween(-10, 10),
          baseAlpha: import_phaser.default.Math.FloatBetween(0.12, 0.28),
          phase: import_phaser.default.Math.FloatBetween(0, Math.PI * 2)
        });
      }
      this.stageGfx = this.add.graphics().setDepth(4);
      this.vfxGfx = this.add.graphics().setDepth(20);
      this.createTitleFloaters();
      this.mascotSprite = this.add.image(this.scale.width - 110, this.scale.height + 160, "mascot_microbe").setDepth(30).setScale(0.32).setVisible(false);
      this.pipetteSprites.clear();
      for (const up of PIPETTE_UPGRADES) {
        const p = this.add.image(0, 0, "robotic_pipette").setDepth(16).setOrigin(0.5, 0.85).setVisible(false);
        this.pipetteSprites.set(up.id, p);
      }
      this.layoutScene();
      this.boundResize = () => this.layoutScene();
      this.scale.on("resize", this.boundResize);
      this.boundKeyDown = (ev) => this.handleKeyDown(ev);
      window.addEventListener("keydown", this.boundKeyDown);
      this.input.on("dragstart", (_pointer, gameObject) => {
        if (gameObject !== this.activeSprite || this.screen !== "playing" || this.isTransitioning) return;
        this.isDragging = true;
        this.audio.playSfx("click");
        this.tweens.killTweensOf(this.activeSprite);
        this.activeSprite.setScale(this.activeBaseScale * 1.08);
      });
      const getClientPos = (pointer) => {
        const ev = pointer.event;
        if ("changedTouches" in ev && ev.changedTouches.length > 0) {
          return { x: ev.changedTouches[0].clientX, y: ev.changedTouches[0].clientY };
        }
        if ("clientX" in ev) {
          return { x: ev.clientX, y: ev.clientY };
        }
        return { x: pointer.x, y: pointer.y };
      };
      this.input.on(
        "drag",
        (pointer, gameObject, dragX, dragY) => {
          if (gameObject !== this.activeSprite || !this.isDragging) return;
          this.activeSprite.setPosition(dragX, dragY);
          const pos = getClientPos(pointer);
          const tray = this.ui.hitTestTray(pos.x, pos.y);
          if (tray !== this.hoveredDragTray) {
            this.hoveredDragTray = tray;
            this.ui.highlightDragTray(tray);
          }
        }
      );
      this.input.on("dragend", (pointer, gameObject) => {
        if (gameObject !== this.activeSprite || !this.isDragging) return;
        this.isDragging = false;
        const pos = getClientPos(pointer);
        const tray = this.ui.hitTestTray(pos.x, pos.y);
        this.hoveredDragTray = null;
        this.ui.highlightDragTray(null);
        if (tray) {
          this.sortIntoTray(tray);
        } else {
          this.tweens.add({
            targets: this.activeSprite,
            x: this.stageX,
            y: this.stageY,
            scale: this.activeBaseScale,
            duration: 220,
            ease: "Back.easeOut"
          });
        }
      });
      this.events.once("shutdown", () => {
        this.scale.off("resize", this.boundResize);
        window.removeEventListener("keydown", this.boundKeyDown);
        this.clearAutoTestTimers();
      });
    }
    createTitleFloaters() {
      this.titleFloaters = [];
      const keys = ["spec_mimivirus", "spec_bacterium", "spec_viroid", "spec_phage", "spec_pandoravirus", "spec_magneto"];
      const w = this.scale.width;
      const h = this.scale.height;
      keys.forEach((key, idx) => {
        const angle = idx / keys.length * Math.PI * 2;
        const rx = Math.min(w * 0.36, 420);
        const ry = Math.min(h * 0.34, 240);
        const sp = this.add.image(w * 0.5 + Math.cos(angle) * rx, h * 0.5 + Math.sin(angle) * ry, key).setDepth(6).setScale(0.32).setAlpha(0.88);
        sp.setData("orbitAngle", angle);
        sp.setData("orbitSpeed", 0.14 + idx % 3 * 0.04);
        this.titleFloaters.push(sp);
      });
    }
    layoutScene() {
      const w = this.scale.width;
      const h = this.scale.height;
      if (this.bgImage) {
        const scaleX = w / this.bgImage.width;
        const scaleY = h / this.bgImage.height;
        const cover = Math.max(scaleX, scaleY);
        this.bgImage.setPosition(w * 0.5, h * 0.5).setScale(cover);
      }
      this.stageX = w * 0.5;
      this.stageY = h < 460 ? h * 0.44 : h * 0.45;
      this.reticleRadius = Math.max(66, Math.min(118, Math.min(w * 0.14, h * 0.175)));
      this.drawStageGraphics();
      if (this.activeSprite && !this.isDragging && !this.isTransitioning) {
        this.activeSprite.setPosition(this.stageX, this.stageY);
        if (this.activeSpecimen) {
          this.activeBaseScale = this.computeSpecimenScale(this.activeSpecimen);
          this.activeSprite.setScale(this.activeBaseScale);
        }
      }
      if (this.nextPreviewSprite) {
        this.nextPreviewSprite.setPosition(this.stageX - this.reticleRadius * 1.85, this.stageY);
      }
      this.layoutPipettes();
      if (this.mascotSprite && !this.mascotSprite.visible) {
        this.mascotSprite.setPosition(w - 110, h + 160);
      }
    }
    drawStageGraphics() {
      const g = this.stageGfx;
      g.clear();
      if (this.screen === "title") return;
      const r = this.reticleRadius;
      const w = this.scale.width;
      const trackH = r * 1.38;
      g.fillStyle(16777215, 0.34);
      g.fillRoundedRect(w * 0.18, this.stageY - trackH * 0.5, w * 0.64, trackH, 24);
      g.lineStyle(2, 2784640, 0.28);
      g.strokeRoundedRect(w * 0.18, this.stageY - trackH * 0.5, w * 0.64, trackH, 24);
      g.lineStyle(2, 1936010, 0.22);
      for (let i = -3; i <= -2; i++) {
        const cx = this.stageX + i * (r * 0.65);
        g.beginPath();
        g.moveTo(cx - 8, this.stageY - 12);
        g.lineTo(cx + 4, this.stageY);
        g.lineTo(cx - 8, this.stageY + 12);
        g.strokePath();
      }
      g.fillStyle(16776951, 0.72);
      g.fillCircle(this.stageX, this.stageY, r);
      g.lineStyle(4, 1936010, 0.55);
      g.strokeCircle(this.stageX, this.stageY, r);
      g.lineStyle(1.5, 1456962, 0.22);
      g.strokeCircle(this.stageX, this.stageY, r + 10);
      g.lineStyle(1.5, 1936010, 0.35);
      const tickIn = r - 12;
      const tickOut = r + 14;
      for (let a = 0; a < 4; a++) {
        const ang = a * Math.PI / 2;
        g.beginPath();
        g.moveTo(this.stageX + Math.cos(ang) * tickIn, this.stageY + Math.sin(ang) * tickIn);
        g.lineTo(this.stageX + Math.cos(ang) * tickOut, this.stageY + Math.sin(ang) * tickOut);
        g.strokePath();
      }
    }
    layoutPipettes() {
      const dist = this.reticleRadius + 34;
      const scale = Math.max(0.24, Math.min(0.38, this.reticleRadius / 280));
      for (const up of PIPETTE_UPGRADES) {
        const sp = this.pipetteSprites.get(up.id);
        if (!sp) continue;
        const owned = this.ownedPipettes.has(up.id) && this.screen !== "title";
        sp.setVisible(owned);
        const px = this.stageX + Math.cos(up.mountAngle) * dist;
        const py = this.stageY + Math.sin(up.mountAngle) * dist;
        sp.setPosition(px, py);
        sp.setScale(scale);
        sp.setRotation(up.mountAngle - Math.PI * 0.5);
        sp.setData("homeX", px);
        sp.setData("homeY", py);
      }
    }
    computeSpecimenScale(specimen) {
      const targetPx = Math.min(specimen.displaySize, this.reticleRadius * 1.48);
      return targetPx / Math.max(120, specimen.bodyHeightPx);
    }
    startLab() {
      if (this.screen !== "title") return;
      this.audio.initAndUnlock();
      this.audio.playSfx("click");
      for (const fl of this.titleFloaters) {
        this.tweens.add({
          targets: fl,
          alpha: 0,
          scale: 0.1,
          duration: 260,
          onComplete: () => fl.destroy()
        });
      }
      this.titleFloaters = [];
      this.screen = "playing";
      this.ui.showPlayingUI();
      this.ui.setMuteLabel(this.audio.isMuted());
      this.drawStageGraphics();
      this.layoutPipettes();
      this.startRound(this.round);
    }
    startRound(roundNum) {
      this.round = roundNum;
      this.roundQueue = buildRoundQueue(roundNum);
      this.specimenIndex = 0;
      this.raresInRound = 0;
      this.disruptedTray = null;
      this.ui.updateDisruptedTray(null);
      this.screen = "playing";
      this.spawnCurrentSpecimen();
    }
    spawnCurrentSpecimen() {
      this.clearAutoTestTimers();
      this.revealedTraits.clear();
      this.isTransitioning = false;
      this.isDragging = false;
      if (this.activeSprite) {
        this.activeSprite.destroy();
        this.activeSprite = null;
      }
      if (this.nextPreviewSprite) {
        this.nextPreviewSprite.destroy();
        this.nextPreviewSprite = null;
      }
      const specimen = this.roundQueue[this.specimenIndex];
      if (!specimen) {
        this.completeRound();
        return;
      }
      this.activeSpecimen = specimen;
      const nextSpec = this.roundQueue[this.specimenIndex + 1];
      if (nextSpec) {
        const previewScale = this.computeSpecimenScale(nextSpec) * 0.45;
        this.nextPreviewSprite = this.add.image(this.stageX - this.reticleRadius * 1.85, this.stageY, nextSpec.textureKey).setDepth(8).setScale(previewScale).setAlpha(0.55);
      }
      this.activeBaseScale = this.computeSpecimenScale(specimen);
      const startX = this.stageX - this.reticleRadius * 1.5;
      this.activeSprite = this.add.image(startX, this.stageY, specimen.textureKey).setDepth(12).setScale(this.activeBaseScale * 0.72).setAlpha(0.3).setInteractive({ useHandCursor: true, draggable: true });
      this.input.setDraggable(this.activeSprite);
      this.tweens.add({
        targets: this.activeSprite,
        x: this.stageX,
        scale: this.activeBaseScale,
        alpha: 1,
        duration: 380,
        ease: "Cubic.easeOut"
      });
      this.ui.updateHud(
        this.round,
        this.specimenIndex,
        this.roundQueue.length,
        this.rp,
        this.discoveredIds.size
      );
      this.ui.updateSpecimenPanel(
        specimen,
        this.totalSorted + 1,
        this.revealedTraits,
        this.ownedPipettes
      );
      let delayMs = 460;
      for (const up of PIPETTE_UPGRADES) {
        if (this.ownedPipettes.has(up.id)) {
          const traitId = up.id;
          const ev = this.time.delayedCall(delayMs, () => {
            if (this.screen === "playing" && this.activeSpecimen === specimen && !this.revealedTraits.has(traitId)) {
              this.runDiagnosticTest(traitId, true);
            }
          });
          this.autoTestEvents.push(ev);
          delayMs += 380;
        }
      }
    }
    runDiagnosticTest(trait, fromRobot = false) {
      if (this.screen !== "playing" || !this.activeSpecimen || this.isTransitioning) return;
      const alreadyRevealed = this.revealedTraits.has(trait);
      this.revealedTraits.add(trait);
      if (trait === "shell") {
        this.audio.playSfx("scan");
      } else {
        this.audio.playSfx("pipette");
      }
      const testDef = DIAGNOSTIC_TESTS.find((t) => t.id === trait);
      const color = testDef?.colorNum ?? 1936010;
      if (fromRobot) {
        const pip = this.pipetteSprites.get(trait);
        if (pip) {
          const hx = pip.getData("homeX") ?? pip.x;
          const hy = pip.getData("homeY") ?? pip.y;
          this.tweens.add({
            targets: pip,
            x: import_phaser.default.Math.Linear(hx, this.stageX, 0.34),
            y: import_phaser.default.Math.Linear(hy, this.stageY, 0.34),
            duration: 140,
            yoyo: true,
            ease: "Sine.easeInOut"
          });
        }
      }
      this.playDiagnosticVfx(trait, color, this.activeSpecimen.traits[trait].tone);
      if (!alreadyRevealed && this.activeSprite) {
        this.tweens.add({
          targets: this.activeSprite,
          scale: this.activeBaseScale * 1.1,
          duration: 120,
          yoyo: true,
          ease: "Sine.easeOut"
        });
      }
      this.ui.updateSpecimenPanel(
        this.activeSpecimen,
        this.totalSorted + 1,
        this.revealedTraits,
        this.ownedPipettes
      );
    }
    playDiagnosticVfx(trait, color, tone) {
      const cx = this.stageX;
      const cy = this.stageY;
      const r = this.reticleRadius * 0.88;
      if (trait === "metabolism" || trait === "ribosomes") {
        const ring = this.add.circle(cx, cy, 14, color, 0.25).setDepth(18).setStrokeStyle(3, color, 0.9);
        this.tweens.add({
          targets: ring,
          scale: r / 14,
          alpha: 0,
          duration: 420,
          ease: "Cubic.easeOut",
          onComplete: () => ring.destroy()
        });
        const dotCount = tone === "pos" ? 12 : 5;
        for (let i = 0; i < dotCount; i++) {
          const ang = i / dotCount * Math.PI * 2 + Math.random() * 0.3;
          const dist = import_phaser.default.Math.Between(18, Math.round(r * 0.72));
          const dot = this.add.circle(cx + Math.cos(ang) * dist, cy + Math.sin(ang) * dist, tone === "pos" ? 5 : 3, color, 0.9).setDepth(19);
          this.tweens.add({
            targets: dot,
            scale: 0,
            alpha: 0,
            duration: 460 + i * 20,
            ease: "Quad.easeOut",
            onComplete: () => dot.destroy()
          });
        }
      } else if (trait === "shell") {
        const beam = this.add.rectangle(cx, cy - r * 0.85, r * 1.7, 5, color, 0.85).setDepth(19);
        this.tweens.add({
          targets: beam,
          y: cy + r * 0.85,
          alpha: 0.15,
          duration: 380,
          ease: "Sine.easeInOut",
          onComplete: () => beam.destroy()
        });
      } else {
        for (let i = 0; i < 2; i++) {
          const ring = this.add.circle(cx, cy, 24 + i * 24).setDepth(18).setStrokeStyle(3, color, 0.85);
          this.tweens.add({
            targets: ring,
            scale: 2.1,
            alpha: 0,
            delay: i * 90,
            duration: 420,
            ease: "Sine.easeOut",
            onComplete: () => ring.destroy()
          });
        }
      }
    }
    sortIntoTray(tray) {
      if (this.screen !== "playing" || !this.activeSpecimen || this.isTransitioning) return;
      if (this.disruptedTray !== null) {
        this.audio.playSfx("mutate");
        this.ui.showToast("Decontaminate the bio-glitched tray first (1 tap)!", "mutate", 2600);
        return;
      }
      const specimen = this.activeSpecimen;
      if (specimen.tray === tray) {
        this.handleCorrectSort(specimen, tray);
      } else {
        this.handleWrongSort(specimen, tray);
      }
    }
    handleCorrectSort(specimen, tray) {
      this.isTransitioning = true;
      this.clearAutoTestTimers();
      const firstDiscovery = !this.discoveredIds.has(specimen.id);
      this.discoveredIds.add(specimen.id);
      this.totalSorted += 1;
      const bonus = firstDiscovery ? 10 : 0;
      const earned = specimen.rewardRp + bonus;
      this.rp += earned;
      this.score += earned * 10;
      if (specimen.rare) this.raresInRound += 1;
      this.audio.playSfx(specimen.rare || firstDiscovery ? "cheer" : "sort_good");
      const target = this.ui.getTrayCenter(tray) ?? { x: this.stageX, y: this.scale.height - 60 };
      if (this.activeSprite) {
        this.tweens.killTweensOf(this.activeSprite);
        this.activeSprite.clearTint().setTintMode(import_phaser.default.TintModes.MULTIPLY);
        this.activeSprite.setAngle(0);
        this.tweens.add({
          targets: this.activeSprite,
          x: target.x,
          y: target.y,
          scale: this.activeBaseScale * 0.28,
          alpha: 0,
          duration: 360,
          ease: "Back.easeIn"
        });
      }
      this.ui.updateHud(
        this.round,
        this.specimenIndex,
        this.roundQueue.length,
        this.rp,
        this.discoveredIds.size
      );
      this.spawnCelebrationBurst(this.stageX, this.stageY, specimen.rare ? 22 : 12);
      if (specimen.rare || firstDiscovery) {
        this.showMascotCelebration(specimen.cheerTitle, specimen.cheerQuote);
        this.ui.showToast(
          `${specimen.rare ? "\u2605 RARE DISCOVERY! " : "New Catalog Entry! "}${specimen.name} (+${earned} RP) \u2014 ${specimen.fact}`,
          specimen.rare ? "rare" : "good",
          4200
        );
      } else {
        this.ui.showToast(`Sorted ${specimen.name}! +${earned} RP`, "good", 2200);
      }
      this.persistProgress();
      this.time.delayedCall(460, () => {
        this.specimenIndex += 1;
        this.spawnCurrentSpecimen();
      });
    }
    handleWrongSort(specimen, wrongTray) {
      this.audio.playSfx("mutate");
      const disrupted = getAdjacentTray(wrongTray);
      this.disruptedTray = disrupted;
      this.ui.updateDisruptedTray(disrupted);
      if (this.activeSprite) {
        const sp = this.activeSprite;
        sp.setTint(14696699).setTintMode(import_phaser.default.TintModes.FILL);
        this.tweens.add({
          targets: sp,
          x: this.stageX,
          y: this.stageY,
          scaleX: this.activeBaseScale * 1.22,
          scaleY: this.activeBaseScale * 0.82,
          angle: 14,
          duration: 120,
          yoyo: true,
          repeat: 2,
          ease: "Sine.easeInOut",
          onComplete: () => {
            sp.clearTint().setTintMode(import_phaser.default.TintModes.MULTIPLY);
            sp.setAngle(0).setScale(this.activeBaseScale);
          }
        });
      }
      const mutColors = [14239471, 8702998, 16007006];
      for (let i = 0; i < 14; i++) {
        const ang = i / 14 * Math.PI * 2;
        const spark = this.add.star(this.stageX, this.stageY, 4, 3, 7, mutColors[i % mutColors.length], 0.95).setDepth(22);
        this.tweens.add({
          targets: spark,
          x: this.stageX + Math.cos(ang) * import_phaser.default.Math.Between(55, 115),
          y: this.stageY + Math.sin(ang) * import_phaser.default.Math.Between(55, 115),
          alpha: 0,
          angle: 180,
          duration: 460,
          ease: "Quad.easeOut",
          onComplete: () => spark.destroy()
        });
      }
      const hint = getMutationHint(specimen, wrongTray);
      this.ui.showToast(hint, "mutate", 4800);
    }
    decontaminateTray() {
      if (this.disruptedTray === null) return;
      const center = this.ui.getTrayCenter(this.disruptedTray);
      this.disruptedTray = null;
      this.ui.updateDisruptedTray(null);
      if (this.activeSprite) {
        this.tweens.killTweensOf(this.activeSprite);
        this.activeSprite.clearTint().setTintMode(import_phaser.default.TintModes.MULTIPLY);
        this.activeSprite.setAngle(0).setScale(this.activeBaseScale);
      }
      this.audio.playSfx("decontaminate");
      this.ui.showToast("Tray decontaminated! Ready to re-sort.", "info", 2e3);
      if (center) {
        for (let i = 0; i < 12; i++) {
          const puff = this.add.circle(
            center.x + import_phaser.default.Math.Between(-50, 50),
            center.y + import_phaser.default.Math.Between(-20, 20),
            import_phaser.default.Math.Between(6, 13),
            4510880,
            0.7
          ).setDepth(24);
          this.tweens.add({
            targets: puff,
            y: puff.y - import_phaser.default.Math.Between(24, 52),
            scale: 1.6,
            alpha: 0,
            duration: 380,
            ease: "Quad.easeOut",
            onComplete: () => puff.destroy()
          });
        }
      }
    }
    completeRound() {
      this.screen = "round_summary";
      const roundBonusRp = 25;
      this.rp += roundBonusRp;
      this.score += roundBonusRp * 10;
      this.audio.playSfx("cheer");
      this.showMascotCelebration(
        `Round ${this.round} Complete!`,
        `Splendid taxonomy! Spend your Research Points on robotic pipettes!`
      );
      this.spawnCelebrationBurst(this.stageX, this.stageY, 26);
      this.persistProgress();
      this.ui.updateHud(
        this.round,
        this.roundQueue.length - 1,
        this.roundQueue.length,
        this.rp,
        this.discoveredIds.size
      );
      this.ui.showRoundSummary(
        this.round,
        this.roundQueue.length,
        this.raresInRound,
        roundBonusRp,
        this.rp,
        this.ownedPipettes
      );
    }
    buyPipette(trait) {
      const up = PIPETTE_UPGRADES.find((u) => u.id === trait);
      if (!up || this.ownedPipettes.has(trait) || this.rp < up.cost) return;
      this.rp -= up.cost;
      this.ownedPipettes.add(trait);
      this.audio.playSfx("upgrade");
      this.layoutPipettes();
      this.ui.renderUpgrades(this.rp, this.ownedPipettes);
      this.ui.updateHud(
        this.round,
        Math.max(0, this.specimenIndex - 1),
        this.roundQueue.length || 5,
        this.rp,
        this.discoveredIds.size
      );
      this.persistProgress();
    }
    startNextRound() {
      this.audio.playSfx("click");
      this.startRound(this.round + 1);
    }
    showMascotCelebration(title, quote) {
      const w = this.scale.width;
      const h = this.scale.height;
      const targetX = Math.min(w - 280, this.stageX + this.reticleRadius + 78);
      const targetY = Math.min(h - 165, this.stageY + 56);
      if (this.mascotHideEvent) {
        this.mascotHideEvent.remove(false);
        this.mascotHideEvent = null;
      }
      this.tweens.killTweensOf(this.mascotSprite);
      this.mascotSprite.setVisible(true).setPosition(targetX, h + 120).setScale(Math.max(0.22, Math.min(0.3, w / 4100))).setAngle(-8);
      this.tweens.add({
        targets: this.mascotSprite,
        y: targetY,
        angle: 6,
        duration: 360,
        ease: "Back.easeOut",
        onComplete: () => {
          this.tweens.add({
            targets: this.mascotSprite,
            y: targetY - 10,
            angle: -6,
            duration: 320,
            yoyo: true,
            repeat: 3,
            ease: "Sine.easeInOut"
          });
        }
      });
      this.ui.showMascotBubble(title, quote, 3500);
      this.mascotHideEvent = this.time.delayedCall(3400, () => {
        this.tweens.add({
          targets: this.mascotSprite,
          y: this.scale.height + 150,
          duration: 320,
          ease: "Cubic.easeIn",
          onComplete: () => this.mascotSprite.setVisible(false)
        });
      });
    }
    spawnCelebrationBurst(cx, cy, count) {
      const palette = [2797734, 15113516, 10187494, 15035247, 4510880];
      for (let i = 0; i < count; i++) {
        const ang = i / count * Math.PI * 2 + Math.random() * 0.25;
        const dist = import_phaser.default.Math.Between(55, 165);
        const col = palette[i % palette.length];
        const gem = this.add.polygon(cx, cy, [0, -7, 6, 0, 0, 7, -6, 0], col, 0.95).setDepth(25);
        this.tweens.add({
          targets: gem,
          x: cx + Math.cos(ang) * dist,
          y: cy + Math.sin(ang) * dist,
          angle: import_phaser.default.Math.Between(-220, 220),
          scale: 0.2,
          alpha: 0,
          duration: import_phaser.default.Math.Between(520, 820),
          ease: "Cubic.easeOut",
          onComplete: () => gem.destroy()
        });
      }
    }
    handleKeyDown(ev) {
      if (this.screen === "title" && (ev.code === "Space" || ev.code === "Enter")) {
        ev.preventDefault();
        this.startLab();
        return;
      }
      if (this.screen !== "playing") return;
      if (ev.key === "1") this.runDiagnosticTest("metabolism");
      else if (ev.key === "2") this.runDiagnosticTest("ribosomes");
      else if (ev.key === "3") this.runDiagnosticTest("shell");
      else if (ev.key === "4") this.runDiagnosticTest("host");
      else if (ev.key.toLowerCase() === "q") this.sortIntoTray("chemistry");
      else if (ev.key.toLowerCase() === "w") this.sortIntoTray("virus");
      else if (ev.key.toLowerCase() === "e") this.sortIntoTray("giant");
      else if (ev.key.toLowerCase() === "r") this.sortIntoTray("living");
      else if (ev.code === "Space" && this.disruptedTray !== null) {
        ev.preventDefault();
        this.decontaminateTray();
      }
    }
    clearAutoTestTimers() {
      for (const ev of this.autoTestEvents) {
        ev.remove(false);
      }
      this.autoTestEvents = [];
    }
    persistProgress() {
      this.onSaveRequest(this.buildSaveData());
    }
    buildSaveData() {
      return {
        schemaVersion: 1,
        round: this.round,
        rp: this.rp,
        score: this.score,
        totalSorted: this.totalSorted,
        discoveredIds: Array.from(this.discoveredIds),
        ownedPipettes: Array.from(this.ownedPipettes)
      };
    }
    getStateSnapshot() {
      return {
        screen: this.screen,
        score: this.score,
        lives: 3,
        round: this.round,
        rp: this.rp,
        specimenIndex: this.specimenIndex,
        roundTotal: this.roundQueue.length,
        activeSpecimenId: this.activeSpecimen?.id ?? null,
        revealedTraits: Array.from(this.revealedTraits),
        disruptedTray: this.disruptedTray,
        ownedPipettes: Array.from(this.ownedPipettes),
        discoveredCount: this.discoveredIds.size,
        player: {
          x: Math.round(this.activeSprite?.x ?? this.stageX),
          y: Math.round(this.activeSprite?.y ?? this.stageY)
        }
      };
    }
    stepSim(dtSeconds) {
      this.simTime += dtSeconds;
      const w = this.scale.width;
      const h = this.scale.height;
      for (const m of this.motes) {
        m.gfx.x += m.vx * dtSeconds;
        m.gfx.y += m.vy * dtSeconds;
        if (m.gfx.x < -12) m.gfx.x = w + 12;
        if (m.gfx.x > w + 12) m.gfx.x = -12;
        if (m.gfx.y < -12) m.gfx.y = h + 12;
        if (m.gfx.y > h + 12) m.gfx.y = -12;
        m.gfx.setAlpha(m.baseAlpha * (0.7 + 0.3 * Math.sin(this.simTime * 1.6 + m.phase)));
      }
      if (this.screen === "title" && this.titleFloaters.length > 0) {
        const rx = Math.min(w * 0.38, 440);
        const ry = Math.min(h * 0.35, 240);
        for (const fl of this.titleFloaters) {
          const ang = (fl.getData("orbitAngle") || 0) + (fl.getData("orbitSpeed") || 0.15) * dtSeconds;
          fl.setData("orbitAngle", ang);
          fl.setPosition(w * 0.5 + Math.cos(ang) * rx, h * 0.5 + Math.sin(ang) * ry);
          fl.setRotation(Math.sin(this.simTime * 0.9 + ang) * 0.12);
        }
      }
      if (this.screen === "playing" && this.activeSprite && !this.isDragging && !this.isTransitioning) {
        const bobY = Math.sin(this.simTime * 2.1) * 5;
        this.activeSprite.y = this.stageY + bobY;
        this.activeSprite.rotation = Math.sin(this.simTime * 1.1) * 0.05;
      }
    }
    update(_time, delta) {
      this.stepSim(Math.min(delta, 50) / 1e3);
    }
  };

  // src/ui/LabUI.ts
  var LabUI = class {
    cb;
    titleOverlay;
    topHud;
    midPanels;
    spectrumDock;
    toastBanner;
    mascotBubble;
    roundModal;
    guideModal;
    hudRound;
    hudProgress;
    hudRp;
    hudCatalog;
    btnMute;
    testButtonsEl;
    readoutCodeEl;
    readoutRareEl;
    readoutRowsEl;
    sortHintEl;
    trayGridEl;
    roundModalTitle;
    modalRp;
    roundSummaryStrip;
    upgradeGrid;
    toastTimer = null;
    mascotTimer = null;
    constructor(callbacks) {
      this.cb = callbacks;
      this.titleOverlay = this.mustGet("title-overlay");
      this.topHud = this.mustGet("top-hud");
      this.midPanels = this.mustGet("mid-panels");
      this.spectrumDock = this.mustGet("spectrum-dock");
      this.toastBanner = this.mustGet("toast-banner");
      this.mascotBubble = this.mustGet("mascot-bubble");
      this.roundModal = this.mustGet("round-modal");
      this.guideModal = this.mustGet("guide-modal");
      this.hudRound = this.mustGet("hud-round");
      this.hudProgress = this.mustGet("hud-progress");
      this.hudRp = this.mustGet("hud-rp");
      this.hudCatalog = this.mustGet("hud-catalog");
      this.btnMute = this.mustGet("btn-mute");
      this.testButtonsEl = this.mustGet("test-buttons");
      this.readoutCodeEl = this.mustGet("readout-code");
      this.readoutRareEl = this.mustGet("readout-rare");
      this.readoutRowsEl = this.mustGet("readout-rows");
      this.sortHintEl = this.mustGet("sort-hint");
      this.trayGridEl = this.mustGet("tray-grid");
      this.roundModalTitle = this.mustGet("round-modal-title");
      this.modalRp = this.mustGet("modal-rp");
      this.roundSummaryStrip = this.mustGet("round-summary-strip");
      this.upgradeGrid = this.mustGet("upgrade-grid");
      this.bindStaticControls();
      this.buildTestButtons();
      this.buildTrayButtons();
    }
    mustGet(id) {
      const el = document.getElementById(id);
      if (!el) throw new Error(`Missing required UI element #${id}`);
      return el;
    }
    bindStaticControls() {
      const btnStart = this.mustGet("btn-start");
      btnStart.addEventListener("click", () => this.cb.onStart());
      const btnGuide = this.mustGet("btn-guide");
      const closeGuide = () => this.guideModal.classList.add("hidden");
      btnGuide.addEventListener("click", () => this.guideModal.classList.remove("hidden"));
      this.mustGet("btn-close-guide").addEventListener("click", closeGuide);
      this.mustGet("btn-close-guide-2").addEventListener("click", closeGuide);
      this.btnMute.addEventListener("click", () => {
        const muted = this.cb.onToggleMute();
        this.setMuteLabel(muted);
      });
      this.mustGet("btn-next-round").addEventListener("click", () => {
        this.roundModal.classList.add("hidden");
        this.cb.onNextRound();
      });
    }
    setMuteLabel(muted) {
      this.btnMute.textContent = muted ? "Muted" : "SFX On";
    }
    buildTestButtons() {
      this.testButtonsEl.innerHTML = "";
      const isCoarse = window.matchMedia?.("(pointer: coarse)").matches ?? false;
      for (const t of DIAGNOSTIC_TESTS) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "test-btn";
        btn.dataset.trait = t.id;
        btn.innerHTML = `
        <span class="test-dot" style="background:${t.colorHex}">${t.symbol}</span>
        <span class="test-info">
          <div class="test-name">${t.name}</div>
          <div class="test-sub">${t.subtitle}</div>
        </span>
        <span class="test-status">${isCoarse ? "TEST" : `[${t.keyHint}]`}</span>
      `;
        btn.addEventListener("click", () => this.cb.onRunTest(t.id));
        this.testButtonsEl.appendChild(btn);
      }
    }
    buildTrayButtons() {
      this.trayGridEl.innerHTML = "";
      for (const tray of SPECTRUM_TRAYS) {
        const card = document.createElement("div");
        card.className = "sort-tray";
        card.dataset.tray = tray.id;
        card.setAttribute("role", "button");
        card.setAttribute("tabindex", "0");
        card.innerHTML = `
        <div class="tray-bar" style="background:${tray.colorHex}"></div>
        <div class="tray-title">${tray.title}</div>
        <div class="tray-desc">${tray.shortDesc}</div>
        <div class="decon-overlay hidden">
          <div class="decon-label">BIO-MUTATION GLITCH</div>
          <button type="button" class="decon-btn">DECONTAMINATE</button>
        </div>
      `;
        card.addEventListener("click", (ev) => {
          const target = ev.target;
          if (target.closest(".decon-btn")) {
            ev.stopPropagation();
            this.cb.onDecontaminate();
            return;
          }
          if (card.classList.contains("disrupted")) {
            this.cb.onDecontaminate();
            return;
          }
          this.cb.onSortTray(tray.id);
        });
        this.trayGridEl.appendChild(card);
      }
    }
    showPlayingUI() {
      this.titleOverlay.classList.add("hidden");
      this.topHud.classList.remove("hidden");
      this.midPanels.classList.remove("hidden");
      this.spectrumDock.classList.remove("hidden");
    }
    updateHud(round, index, total, rp, discoveredCount) {
      this.hudRound.textContent = String(round);
      this.hudProgress.textContent = `${Math.min(index + 1, total)}/${total}`;
      this.hudRp.textContent = `${rp} RP`;
      this.hudCatalog.textContent = `${discoveredCount}/${SPECIMENS.length}`;
    }
    updateSpecimenPanel(specimen, sampleNumber, revealed, ownedPipettes) {
      if (!specimen) return;
      const allRevealed = revealed.size >= 4;
      this.readoutCodeEl.textContent = allRevealed ? specimen.name : `Mystery #${String(sampleNumber).padStart(2, "0")}`;
      this.readoutRareEl.classList.toggle("hidden", !specimen.rare);
      const isCoarse = window.matchMedia?.("(pointer: coarse)").matches ?? false;
      const buttons = this.testButtonsEl.querySelectorAll(".test-btn");
      buttons.forEach((btn) => {
        const trait = btn.dataset.trait;
        const done = revealed.has(trait);
        const auto = ownedPipettes.has(trait);
        btn.classList.toggle("tested", done);
        btn.classList.toggle("auto-owned", auto);
        const statusEl = btn.querySelector(".test-status");
        if (statusEl) {
          if (done) statusEl.textContent = auto ? "AUTO \u2713" : "DONE \u2713";
          else {
            const def = DIAGNOSTIC_TESTS.find((d) => d.id === trait);
            statusEl.textContent = isCoarse ? "TEST" : `[${def?.keyHint ?? ""}]`;
          }
        }
      });
      this.readoutRowsEl.innerHTML = "";
      for (const t of DIAGNOSTIC_TESTS) {
        const isRev = revealed.has(t.id);
        const res = specimen.traits[t.id];
        const row = document.createElement("div");
        row.className = `readout-row${isRev ? " revealed" : ""}`;
        row.innerHTML = `
        <div class="readout-top">
          <span class="readout-label">${t.shortName}</span>
          <span class="readout-val ${isRev ? res.tone : ""}">${isRev ? res.badge : "UNTESTED"}</span>
        </div>
        ${isRev ? `<div class="readout-note">${res.note}</div>` : ""}
      `;
        this.readoutRowsEl.appendChild(row);
      }
      if (revealed.size === 0) {
        this.sortHintEl.textContent = "Run lab tests on the left, then sort into a tray below.";
      } else if (revealed.size < 4) {
        this.sortHintEl.textContent = "Ready to sort? Tap a tray below or drag the specimen!";
      } else {
        this.sortHintEl.textContent = "Full profile ready! Place in the matching spectrum tray.";
      }
    }
    updateDisruptedTray(disruptedTray) {
      const cards = this.trayGridEl.querySelectorAll(".sort-tray");
      cards.forEach((card) => {
        const id = card.dataset.tray;
        const isDisrupted = disruptedTray === id;
        card.classList.toggle("disrupted", isDisrupted);
        const overlay = card.querySelector(".decon-overlay");
        if (overlay) {
          overlay.classList.toggle("hidden", !isDisrupted);
        }
      });
    }
    /** Returns which tray sits under viewport coordinates (clientX, clientY), if any */
    hitTestTray(clientX, clientY) {
      const cards = this.trayGridEl.querySelectorAll(".sort-tray");
      for (const card of cards) {
        const rect = card.getBoundingClientRect();
        if (clientX >= rect.left && clientX <= rect.right && clientY >= rect.top && clientY <= rect.bottom) {
          return card.dataset.tray;
        }
      }
      return null;
    }
    highlightDragTray(hoveredTray) {
      const cards = this.trayGridEl.querySelectorAll(".sort-tray");
      cards.forEach((card) => {
        card.classList.toggle("drag-over", card.dataset.tray === hoveredTray);
      });
    }
    getTrayCenter(tray) {
      const card = this.trayGridEl.querySelector(`.sort-tray[data-tray="${tray}"]`);
      if (!card) return null;
      const rect = card.getBoundingClientRect();
      return { x: rect.left + rect.width * 0.5, y: rect.top + rect.height * 0.5 };
    }
    showToast(message, kind = "info", durationMs = 3400) {
      this.toastBanner.textContent = message;
      this.toastBanner.className = "visible";
      if (kind === "good") this.toastBanner.classList.add("toast-good");
      if (kind === "mutate") this.toastBanner.classList.add("toast-mutate");
      if (kind === "rare") this.toastBanner.classList.add("toast-rare");
      if (this.toastTimer !== null) {
        window.clearTimeout(this.toastTimer);
      }
      this.toastTimer = window.setTimeout(() => {
        this.toastBanner.classList.remove("visible");
        this.toastTimer = null;
      }, durationMs);
    }
    showMascotBubble(title, quote, durationMs = 3600) {
      this.mascotBubble.innerHTML = `<strong>${title}</strong>${quote}`;
      this.mascotBubble.classList.remove("hidden");
      if (this.mascotTimer !== null) {
        window.clearTimeout(this.mascotTimer);
      }
      this.mascotTimer = window.setTimeout(() => {
        this.mascotBubble.classList.add("hidden");
        this.mascotTimer = null;
      }, durationMs);
    }
    showRoundSummary(round, sortedInRound, raresInRound, roundBonusRp, currentRp, ownedPipettes) {
      this.roundModalTitle.textContent = `Round ${round} Complete!`;
      this.modalRp.textContent = `${currentRp} RP`;
      this.roundSummaryStrip.innerHTML = `
      <span>Specimens Sorted: <strong>${sortedInRound}</strong></span>
      <span>Rare Discoveries: <strong>${raresInRound}</strong></span>
      <span>Round Bonus: <strong>+${roundBonusRp} RP</strong></span>
    `;
      this.renderUpgrades(currentRp, ownedPipettes);
      this.roundModal.classList.remove("hidden");
    }
    renderUpgrades(currentRp, ownedPipettes) {
      this.modalRp.textContent = `${currentRp} RP`;
      this.upgradeGrid.innerHTML = "";
      for (const up of PIPETTE_UPGRADES) {
        const owned = ownedPipettes.has(up.id);
        const canAfford = currentRp >= up.cost;
        const card = document.createElement("div");
        card.className = `upgrade-card${owned ? " owned" : ""}`;
        card.innerHTML = `
        <div>
          <div class="upgrade-name" style="color:${up.colorHex}">${up.name}</div>
          <div class="upgrade-desc">${up.description}</div>
        </div>
        <button type="button" class="upgrade-buy-btn${owned ? " installed" : ""}" ${owned || !canAfford ? "disabled" : ""}>
          ${owned ? "INSTALLED \u2713" : `HIRE \xB7 ${up.cost} RP`}
        </button>
      `;
        const btn = card.querySelector("button");
        if (btn && !owned) {
          btn.addEventListener("click", () => this.cb.onBuyPipette(up.id));
        }
        this.upgradeGrid.appendChild(card);
      }
    }
  };

  // src/main.ts
  var SAVE_KEY = "edge_of_life_lab_v1";
  var DEFAULT_SAVE = {
    schemaVersion: 1,
    round: 1,
    rp: 0,
    score: 0,
    totalSorted: 0,
    discoveredIds: [],
    ownedPipettes: []
  };
  async function hydrateSave() {
    try {
      const raw = await loadState(SAVE_KEY, DEFAULT_SAVE);
      return {
        ...DEFAULT_SAVE,
        ...raw,
        round: Number.isFinite(raw?.round) && (raw?.round ?? 0) >= 1 ? Math.floor(raw.round) : 1,
        rp: Number.isFinite(raw?.rp) && (raw?.rp ?? 0) >= 0 ? Math.floor(raw.rp) : 0,
        score: Number.isFinite(raw?.score) && (raw?.score ?? 0) >= 0 ? Math.floor(raw.score) : 0,
        totalSorted: Number.isFinite(raw?.totalSorted) && (raw?.totalSorted ?? 0) >= 0 ? Math.floor(raw.totalSorted) : 0,
        discoveredIds: Array.isArray(raw?.discoveredIds) ? raw.discoveredIds : [],
        ownedPipettes: Array.isArray(raw?.ownedPipettes) ? raw.ownedPipettes : []
      };
    } catch {
      return { ...DEFAULT_SAVE };
    }
  }
  async function boot() {
    if (document.fonts?.ready) {
      await document.fonts.ready.catch(() => void 0);
    }
    const initialSave = await hydrateSave();
    const audio = new LabAudio();
    const scene = new LabScene();
    const ui = new LabUI({
      onStart: () => scene.startLab(),
      onRunTest: (trait) => scene.runDiagnosticTest(trait, false),
      onSortTray: (tray) => scene.sortIntoTray(tray),
      onDecontaminate: () => scene.decontaminateTray(),
      onBuyPipette: (trait) => scene.buyPipette(trait),
      onNextRound: () => scene.startNextRound(),
      onToggleMute: () => audio.toggleMute()
    });
    ui.setMuteLabel(audio.isMuted());
    scene.configure(audio, ui, initialSave, (data) => {
      void saveState(SAVE_KEY, data);
    });
    const game = new import_phaser2.default.Game({
      type: import_phaser2.default.AUTO,
      parent: "game-container",
      backgroundColor: "#e9f5f0",
      scale: {
        mode: import_phaser2.default.Scale.RESIZE,
        width: window.innerWidth,
        height: window.innerHeight
      },
      render: {
        antialias: true,
        mipmapFilter: "LINEAR_MIPMAP_LINEAR"
      },
      scene: [scene]
    });
    game.canvas?.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
    });
    registerAutoSave(() => ({ [SAVE_KEY]: scene.buildSaveData() }), { intervalMs: 12e3 });
    window.game = {
      get state() {
        return scene.getStateSnapshot();
      },
      sim(seconds) {
        const steps = Math.max(1, Math.round(seconds * 60));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          scene.stepSim(dt);
        }
      },
      pause() {
        game.scene.pause("LabScene");
      },
      resume() {
        game.scene.resume("LabScene");
      },
      startLab() {
        scene.startLab();
      },
      runTest(trait) {
        scene.runDiagnosticTest(trait, false);
      },
      sortIntoTray(tray) {
        scene.sortIntoTray(tray);
      },
      decontaminateTray() {
        scene.decontaminateTray();
      }
    };
  }
  void boot();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLURsVFlrMy9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uL3NyYy9tYWluLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0udHMiLCAiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpby50cyIsICIuLi9zcmMvYXVkaW8udHMiLCAiLi4vc3JjL3NjZW5lcy9MYWJTY2VuZS50cyIsICIuLi9zcmMvZGF0YS9zcGVjaW1lbnMudHMiLCAiLi4vc3JjL3VpL0xhYlVJLnRzIl0sCiAgInNvdXJjZXNDb250ZW50IjogWyJtb2R1bGUuZXhwb3J0cyA9IGdsb2JhbFRoaXMuUGhhc2VyO1xuIiwgImltcG9ydCBQaGFzZXIgZnJvbSAncGhhc2VyJztcbmltcG9ydCB7IGxvYWRTdGF0ZSwgcmVnaXN0ZXJBdXRvU2F2ZSwgc2F2ZVN0YXRlIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5pbXBvcnQgeyBMYWJBdWRpbyB9IGZyb20gJy4vYXVkaW8nO1xuaW1wb3J0IHsgTGFiU2NlbmUgfSBmcm9tICcuL3NjZW5lcy9MYWJTY2VuZSc7XG5pbXBvcnQgeyBMYWJVSSB9IGZyb20gJy4vdWkvTGFiVUknO1xuaW1wb3J0IHsgU2F2ZURhdGEgfSBmcm9tICcuL3R5cGVzJztcblxuY29uc3QgU0FWRV9LRVkgPSAnZWRnZV9vZl9saWZlX2xhYl92MSc7XG5cbmNvbnN0IERFRkFVTFRfU0FWRTogU2F2ZURhdGEgPSB7XG4gIHNjaGVtYVZlcnNpb246IDEsXG4gIHJvdW5kOiAxLFxuICBycDogMCxcbiAgc2NvcmU6IDAsXG4gIHRvdGFsU29ydGVkOiAwLFxuICBkaXNjb3ZlcmVkSWRzOiBbXSxcbiAgb3duZWRQaXBldHRlczogW10sXG59O1xuXG5hc3luYyBmdW5jdGlvbiBoeWRyYXRlU2F2ZSgpOiBQcm9taXNlPFNhdmVEYXRhPiB7XG4gIHRyeSB7XG4gICAgY29uc3QgcmF3ID0gYXdhaXQgbG9hZFN0YXRlPFBhcnRpYWw8U2F2ZURhdGE+PihTQVZFX0tFWSwgREVGQVVMVF9TQVZFKTtcbiAgICByZXR1cm4ge1xuICAgICAgLi4uREVGQVVMVF9TQVZFLFxuICAgICAgLi4ucmF3LFxuICAgICAgcm91bmQ6IE51bWJlci5pc0Zpbml0ZShyYXc/LnJvdW5kKSAmJiAocmF3Py5yb3VuZCA/PyAwKSA+PSAxID8gTWF0aC5mbG9vcihyYXchLnJvdW5kISkgOiAxLFxuICAgICAgcnA6IE51bWJlci5pc0Zpbml0ZShyYXc/LnJwKSAmJiAocmF3Py5ycCA/PyAwKSA+PSAwID8gTWF0aC5mbG9vcihyYXchLnJwISkgOiAwLFxuICAgICAgc2NvcmU6IE51bWJlci5pc0Zpbml0ZShyYXc/LnNjb3JlKSAmJiAocmF3Py5zY29yZSA/PyAwKSA+PSAwID8gTWF0aC5mbG9vcihyYXchLnNjb3JlISkgOiAwLFxuICAgICAgdG90YWxTb3J0ZWQ6XG4gICAgICAgIE51bWJlci5pc0Zpbml0ZShyYXc/LnRvdGFsU29ydGVkKSAmJiAocmF3Py50b3RhbFNvcnRlZCA/PyAwKSA+PSAwXG4gICAgICAgICAgPyBNYXRoLmZsb29yKHJhdyEudG90YWxTb3J0ZWQhKVxuICAgICAgICAgIDogMCxcbiAgICAgIGRpc2NvdmVyZWRJZHM6IEFycmF5LmlzQXJyYXkocmF3Py5kaXNjb3ZlcmVkSWRzKSA/IHJhdy5kaXNjb3ZlcmVkSWRzIDogW10sXG4gICAgICBvd25lZFBpcGV0dGVzOiBBcnJheS5pc0FycmF5KHJhdz8ub3duZWRQaXBldHRlcykgPyByYXcub3duZWRQaXBldHRlcyA6IFtdLFxuICAgIH07XG4gIH0gY2F0Y2gge1xuICAgIHJldHVybiB7IC4uLkRFRkFVTFRfU0FWRSB9O1xuICB9XG59XG5cbmFzeW5jIGZ1bmN0aW9uIGJvb3QoKTogUHJvbWlzZTx2b2lkPiB7XG4gIGlmIChkb2N1bWVudC5mb250cz8ucmVhZHkpIHtcbiAgICBhd2FpdCBkb2N1bWVudC5mb250cy5yZWFkeS5jYXRjaCgoKSA9PiB1bmRlZmluZWQpO1xuICB9XG5cbiAgY29uc3QgaW5pdGlhbFNhdmUgPSBhd2FpdCBoeWRyYXRlU2F2ZSgpO1xuICBjb25zdCBhdWRpbyA9IG5ldyBMYWJBdWRpbygpO1xuICBjb25zdCBzY2VuZSA9IG5ldyBMYWJTY2VuZSgpO1xuXG4gIGNvbnN0IHVpID0gbmV3IExhYlVJKHtcbiAgICBvblN0YXJ0OiAoKSA9PiBzY2VuZS5zdGFydExhYigpLFxuICAgIG9uUnVuVGVzdDogKHRyYWl0KSA9PiBzY2VuZS5ydW5EaWFnbm9zdGljVGVzdCh0cmFpdCwgZmFsc2UpLFxuICAgIG9uU29ydFRyYXk6ICh0cmF5KSA9PiBzY2VuZS5zb3J0SW50b1RyYXkodHJheSksXG4gICAgb25EZWNvbnRhbWluYXRlOiAoKSA9PiBzY2VuZS5kZWNvbnRhbWluYXRlVHJheSgpLFxuICAgIG9uQnV5UGlwZXR0ZTogKHRyYWl0KSA9PiBzY2VuZS5idXlQaXBldHRlKHRyYWl0KSxcbiAgICBvbk5leHRSb3VuZDogKCkgPT4gc2NlbmUuc3RhcnROZXh0Um91bmQoKSxcbiAgICBvblRvZ2dsZU11dGU6ICgpID0+IGF1ZGlvLnRvZ2dsZU11dGUoKSxcbiAgfSk7XG5cbiAgdWkuc2V0TXV0ZUxhYmVsKGF1ZGlvLmlzTXV0ZWQoKSk7XG5cbiAgc2NlbmUuY29uZmlndXJlKGF1ZGlvLCB1aSwgaW5pdGlhbFNhdmUsIChkYXRhKSA9PiB7XG4gICAgdm9pZCBzYXZlU3RhdGUoU0FWRV9LRVksIGRhdGEpO1xuICB9KTtcblxuICBjb25zdCBnYW1lID0gbmV3IFBoYXNlci5HYW1lKHtcbiAgICB0eXBlOiBQaGFzZXIuQVVUTyxcbiAgICBwYXJlbnQ6ICdnYW1lLWNvbnRhaW5lcicsXG4gICAgYmFja2dyb3VuZENvbG9yOiAnI2U5ZjVmMCcsXG4gICAgc2NhbGU6IHtcbiAgICAgIG1vZGU6IFBoYXNlci5TY2FsZS5SRVNJWkUsXG4gICAgICB3aWR0aDogd2luZG93LmlubmVyV2lkdGgsXG4gICAgICBoZWlnaHQ6IHdpbmRvdy5pbm5lckhlaWdodCxcbiAgICB9LFxuICAgIHJlbmRlcjoge1xuICAgICAgYW50aWFsaWFzOiB0cnVlLFxuICAgICAgbWlwbWFwRmlsdGVyOiAnTElORUFSX01JUE1BUF9MSU5FQVInLFxuICAgIH0sXG4gICAgc2NlbmU6IFtzY2VuZV0sXG4gIH0pO1xuXG4gIC8vIEhhbmRsZSBXZWJHTCBjb250ZXh0IGxvc3MgZ3JhY2VmdWxseVxuICBnYW1lLmNhbnZhcz8uYWRkRXZlbnRMaXN0ZW5lcignd2ViZ2xjb250ZXh0bG9zdCcsIChlKSA9PiB7XG4gICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICB9KTtcblxuICAvLyBQZXJpb2RpYyAmIHRhYi1jbG9zZSBhdXRvLXNhdmVcbiAgcmVnaXN0ZXJBdXRvU2F2ZSgoKSA9PiAoeyBbU0FWRV9LRVldOiBzY2VuZS5idWlsZFNhdmVEYXRhKCkgfSksIHsgaW50ZXJ2YWxNczogMTIwMDAgfSk7XG5cbiAgLy8gRXhwb3NlIGRldGVybWluaXN0aWMgd2luZG93LmdhbWUgaGFuZGxlIGZvciBwbGF5dGVzdGluZ1xuICB3aW5kb3cuZ2FtZSA9IHtcbiAgICBnZXQgc3RhdGUoKSB7XG4gICAgICByZXR1cm4gc2NlbmUuZ2V0U3RhdGVTbmFwc2hvdCgpO1xuICAgIH0sXG4gICAgc2ltKHNlY29uZHM6IG51bWJlcikge1xuICAgICAgY29uc3Qgc3RlcHMgPSBNYXRoLm1heCgxLCBNYXRoLnJvdW5kKHNlY29uZHMgKiA2MCkpO1xuICAgICAgY29uc3QgZHQgPSBzZWNvbmRzIC8gc3RlcHM7XG4gICAgICBmb3IgKGxldCBpID0gMDsgaSA8IHN0ZXBzOyBpKyspIHtcbiAgICAgICAgc2NlbmUuc3RlcFNpbShkdCk7XG4gICAgICB9XG4gICAgfSxcbiAgICBwYXVzZSgpIHtcbiAgICAgIGdhbWUuc2NlbmUucGF1c2UoJ0xhYlNjZW5lJyk7XG4gICAgfSxcbiAgICByZXN1bWUoKSB7XG4gICAgICBnYW1lLnNjZW5lLnJlc3VtZSgnTGFiU2NlbmUnKTtcbiAgICB9LFxuICAgIHN0YXJ0TGFiKCkge1xuICAgICAgc2NlbmUuc3RhcnRMYWIoKTtcbiAgICB9LFxuICAgIHJ1blRlc3QodHJhaXQpIHtcbiAgICAgIHNjZW5lLnJ1bkRpYWdub3N0aWNUZXN0KHRyYWl0LCBmYWxzZSk7XG4gICAgfSxcbiAgICBzb3J0SW50b1RyYXkodHJheSkge1xuICAgICAgc2NlbmUuc29ydEludG9UcmF5KHRyYXkpO1xuICAgIH0sXG4gICAgZGVjb250YW1pbmF0ZVRyYXkoKSB7XG4gICAgICBzY2VuZS5kZWNvbnRhbWluYXRlVHJheSgpO1xuICAgIH0sXG4gIH07XG59XG5cbnZvaWQgYm9vdCgpO1xuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBQbGF0Zm9ybSBzdG9yYWdlLCBhdXRvLXNhdmUsIGFuZCB0b3VjaC1nYW1lcGFkIGhlbHBlcnMgZm9yXG4gKiBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBXcmFwcyBgd2luZG93LnBpbGxvd2ZvcnQ/LnN0b3JhZ2VgICh3aXRoIGEgc2FmZSBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjayBmb3JcbiAqIGxvY2FsIHBsYXl0ZXN0cyBhbmQgc3RhbmRhbG9uZSBwcmV2aWV3cykgYW5kIGB3aW5kb3cucGlsbG93Zm9ydD8uZ2FtZXBhZGBcbiAqIHNvIGdhbWVzIGRvIG5vdCBuZWVkIHRvIHJlLWltcGxlbWVudCBwZXJzaXN0ZW5jZSBwbHVtYmluZyBvciByZWFkIFNESyBgLmQudHNgXG4gKiBmaWxlcyBvbiBldmVyeSBidWlsZC5cbiAqL1xuXG4vKiogQSB0b3VjaC1nYW1lcGFkIGJ1dHRvbiBzcGVjIG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgdHlwZSBHYW1lcGFkQnV0dG9uID0gdHJ1ZSB8IHN0cmluZyB8IHtsYWJlbDogc3RyaW5nOyBrZXk6IHN0cmluZ307XG5cbi8qKiBUb3VjaC1nYW1lcGFkIGNvbnRyb2wgbGF5b3V0IG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEdhbWVwYWRDb250cm9scyB7XG4gIGRwYWQ/OiB0cnVlIHwgJ2Fycm93cycgfCAnd2FzZCc7XG4gIGE/OiBHYW1lcGFkQnV0dG9uO1xuICBiPzogR2FtZXBhZEJ1dHRvbjtcbiAgeD86IEdhbWVwYWRCdXR0b247XG4gIHk/OiBHYW1lcGFkQnV0dG9uO1xuICBsb29rPzogKGR4OiBudW1iZXIsIGR5OiBudW1iZXIpID0+IHZvaWQ7XG4gIHpvb20/OiB0cnVlO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcmVnaXN0ZXJBdXRvU2F2ZSgpLCBtYXRjaGluZyBgcGlsbG93Zm9ydC9zdG9yYWdlLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdXRvU2F2ZU9wdGlvbnMge1xuICAvKiogUGVyaW9kaWMgc2F2ZSBpbnRlcnZhbCBpbiBtcyAoZGVmYXVsdCAxMDAwMCwgbWluIDEwMDA7IDAgZGlzYWJsZXMpLiAqL1xuICBpbnRlcnZhbE1zPzogbnVtYmVyO1xuICAvKiogV2hlbiBzZXQsIHBlcnNpc3RzIHRoZSBjYWxsYmFjaydzIHJldHVybiB2YWx1ZSB1bmRlciB0aGlzIHNpbmdsZSBrZXkuICovXG4gIGtleT86IHN0cmluZztcbn1cblxuLyoqIENhbGxiYWNrIHBhc3NlZCB0byByZWdpc3RlckF1dG9TYXZlKCkuICovXG5leHBvcnQgdHlwZSBBdXRvU2F2ZUNhbGxiYWNrID0gKFxuICByZWFzb246IHN0cmluZyxcbikgPT5cbiAgfCBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPlxuICB8IHVua25vd25cbiAgfCB2b2lkXG4gIHwgUHJvbWlzZTxSZWNvcmQ8c3RyaW5nLCB1bmtub3duPiB8IHVua25vd24gfCB2b2lkPjtcblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRTdG9yYWdlIHtcbiAgZ2V0PFQgPSB1bmtub3duPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlPzogVCk6IFByb21pc2U8VCB8IG51bGw+O1xuICBzZXQ8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPjtcbiAgZGVsZXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPjtcbiAgb25BdXRvU2F2ZShjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjaywgb3B0aW9ucz86IEF1dG9TYXZlT3B0aW9ucyk6ICgpID0+IHZvaWQ7XG59XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0R2xvYmFsIHtcbiAgc3RvcmFnZT86IFBpbGxvd2ZvcnRTdG9yYWdlO1xuICBnYW1lcGFkPzoge1xuICAgIHNldENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZDtcbiAgfTtcbn1cblxuLyoqXG4gKiBNYXggdGltZSAobXMpIHRvIHdhaXQgZm9yIHRoZSBwYXJlbnQtZnJhbWUgc3RvcmFnZSBicmlkZ2UgYmVmb3JlIGZhbGxpbmcgYmFja1xuICogdG8gYGxvY2FsU3RvcmFnZWAuIFByZXZlbnRzIDE1cyBmcmVlemVzIHdoZW4gYSBnYW1lIGlzIGVtYmVkZGVkIGluIGFuIGlmcmFtZVxuICogd2l0aG91dCBQaWxsb3dmb3J0J3Mgc3RvcmFnZSBob3N0IChlLmcuIFppcGxpbmUgU3hTIG9yIENyb3dkUGl4KS5cbiAqL1xuY29uc3QgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMgPSAyMDAwO1xuXG4vKiogU3RvcmFnZSBpbnN0YW5jZXMgdGhhdCB0aW1lZCBvdXQgd2l0aCBubyBob3N0IHJlc3BvbmRlciAoY2lyY3VpdCBicmVha2VyKS4gKi9cbmNvbnN0IHRpbWVkT3V0U3RvcmFnZXMgPSBuZXcgV2Vha1NldDxQaWxsb3dmb3J0U3RvcmFnZT4oKTtcblxuZnVuY3Rpb24gZ2V0UGlsbG93Zm9ydCgpOiBQaWxsb3dmb3J0R2xvYmFsIHwgdW5kZWZpbmVkIHtcbiAgcmV0dXJuIChnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH0pLnBpbGxvd2ZvcnQ7XG59XG5cbmZ1bmN0aW9uIGNhbGxIb3N0U3RvcmFnZTxUPihcbiAgc3RvcmFnZTogUGlsbG93Zm9ydFN0b3JhZ2UsXG4gIGZuOiAoKSA9PiBQcm9taXNlPFQ+LFxuKTogUHJvbWlzZTxUPiB7XG4gIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBQcm9taXNlLnJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gIH1cbiAgcmV0dXJuIG5ldyBQcm9taXNlPFQ+KChyZXNvbHZlLCByZWplY3QpID0+IHtcbiAgICBsZXQgc2V0dGxlZCA9IGZhbHNlO1xuICAgIGNvbnN0IHRpbWVyID0gc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICBpZiAoc2V0dGxlZCkgcmV0dXJuO1xuICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICB0aW1lZE91dFN0b3JhZ2VzLmFkZChzdG9yYWdlKTtcbiAgICAgIGNvbnNvbGUud2FybihcbiAgICAgICAgJ1t3ZWIta2l0XSBob3N0IHN0b3JhZ2UgdGltZWQgb3V0OyBmYWxsaW5nIGJhY2sgdG8gbG9jYWxTdG9yYWdlIGZvciB0aGlzIHNlc3Npb24uJyxcbiAgICAgICk7XG4gICAgICByZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICAgIH0sIEhPU1RfU1RPUkFHRV9USU1FT1VUX01TKTtcblxuICAgIFByb21pc2UucmVzb2x2ZSgpXG4gICAgICAudGhlbihmbilcbiAgICAgIC50aGVuKFxuICAgICAgICAodmFsdWUpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZXNvbHZlKHZhbHVlKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICAgIChlcnIpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZWplY3QoZXJyKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICApO1xuICB9KTtcbn1cblxuZnVuY3Rpb24gcmVhZExvY2FsU3RvcmFnZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogVCB7XG4gIHRyeSB7XG4gICAgY29uc3QgcmF3ID0gZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LmdldEl0ZW0oa2V5KTtcbiAgICBpZiAocmF3ID09PSBudWxsIHx8IHJhdyA9PT0gdW5kZWZpbmVkKSByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICAgIHJldHVybiBKU09OLnBhcnNlKHJhdykgYXMgVDtcbiAgfSBjYXRjaCB7XG4gICAgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgfVxufVxuXG5mdW5jdGlvbiB3cml0ZUxvY2FsU3RvcmFnZShrZXk6IHN0cmluZywgdmFsdWU6IHVua25vd24pOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICBpZiAodmFsdWUgPT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgY29uc3Qgc2VyaWFsaXplZCA9IEpTT04uc3RyaW5naWZ5KHZhbHVlKTtcbiAgICBpZiAoc2VyaWFsaXplZCAhPT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uc2V0SXRlbShrZXksIHNlcmlhbGl6ZWQpO1xuICAgIH1cbiAgfSBjYXRjaCB7XG4gICAgLy8gT3BhcXVlIGJsb2I6IGlmcmFtZXMgYW5kIHF1b3RhIGVycm9ycyB0aHJvdzsgaWdub3JlIHNhZmVseS5cbiAgfVxufVxuXG4vKipcbiAqIFJlYWRzIHBlcnNpc3RlZCBKU09OIGZvciBga2V5YCwgZmFsbGluZyBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgIGFuZCB0aGVuXG4gKiBgZGVmYXVsdFZhbHVlYCB3aGVuIG1pc3Npbmcgb3IgdW5yZWFkYWJsZS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGxvYWRTdGF0ZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5nZXQpIHtcbiAgICB0cnkge1xuICAgICAgY29uc3QgdmFsdWUgPSBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT5cbiAgICAgICAgc3RvcmFnZS5nZXQ8VD4oa2V5LCBkZWZhdWx0VmFsdWUpLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB2YWx1ZSA9PT0gbnVsbCB8fCB2YWx1ZSA9PT0gdW5kZWZpbmVkID8gZGVmYXVsdFZhbHVlIDogdmFsdWU7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICByZXR1cm4gcmVhZExvY2FsU3RvcmFnZShrZXksIGRlZmF1bHRWYWx1ZSk7XG59XG5cbi8qKlxuICogUGVyc2lzdHMgSlNPTi1zZXJpYWxpemFibGUgYHZhbHVlYCB1bmRlciBga2V5YCB2aWEgcGxhdGZvcm0gc3RvcmFnZSwgZmFsbGluZ1xuICogYmFjayB0byBgbG9jYWxTdG9yYWdlYC4gTmV2ZXIgdGhyb3dzIG9uIHN0b3JhZ2UgdW5hdmFpbGFiaWxpdHkuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBzYXZlU3RhdGU8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5zZXQpIHtcbiAgICB0cnkge1xuICAgICAgcmV0dXJuIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLnNldChrZXksIHZhbHVlKSk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB3cml0ZUxvY2FsU3RvcmFnZShrZXksIHZhbHVlKTtcbiAgcmV0dXJuIHZhbHVlO1xufVxuXG4vKiogRGVsZXRlcyBga2V5YCBmcm9tIHBsYXRmb3JtIHN0b3JhZ2UgKG9yIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrKS4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBkZWxldGVTdGF0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZGVsZXRlKSB7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLmRlbGV0ZShrZXkpKTtcbiAgICAgIHJldHVybjtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHRyeSB7XG4gICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGluIG9wYXF1ZSBpZnJhbWVzLlxuICB9XG59XG5cbmZ1bmN0aW9uIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IHZvaWQge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgd3JpdGVMb2NhbFN0b3JhZ2Uob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGZvciAoY29uc3QgW2ssIHZdIG9mIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pKSB7XG4gICAgICBpZiAodiAhPT0gdW5kZWZpbmVkKSB3cml0ZUxvY2FsU3RvcmFnZShrLCB2KTtcbiAgICB9XG4gIH1cbn1cblxuYXN5bmMgZnVuY3Rpb24gcGVyc2lzdEF1dG9TYXZlUmVzdWx0KFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiBQcm9taXNlPHZvaWQ+IHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIGF3YWl0IHNhdmVTdGF0ZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KVxuICAgICAgICAuZmlsdGVyKChbLCB2XSkgPT4gdiAhPT0gdW5kZWZpbmVkKVxuICAgICAgICAubWFwKChbaywgdl0pID0+IHNhdmVTdGF0ZShrLCB2KSksXG4gICAgKTtcbiAgfVxufVxuXG4vKipcbiAqIFJlZ2lzdGVycyBhbiBhdXRvLXNhdmUgY2FsbGJhY2sgdXNpbmcgYHBpbGxvd2ZvcnQuc3RvcmFnZS5vbkF1dG9TYXZlYCB3aGVuXG4gKiBhdmFpbGFibGUsIG9yIGZhbGxzIGJhY2sgdG8gYHZpc2liaWxpdHljaGFuZ2VgLCBgcGFnZWhpZGVgLCBhbmQgYSBwZXJpb2RpY1xuICogdGltZXIgd3JpdGluZyB0aHJvdWdoIGBzYXZlU3RhdGVgLiBSZXR1cm5zIGB1bnN1YnNjcmliZSgpYC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHJlZ2lzdGVyQXV0b1NhdmUoXG4gIGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMgPSB7fSxcbik6ICgpID0+IHZvaWQge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8ub25BdXRvU2F2ZSAmJiAhdGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gc3RvcmFnZS5vbkF1dG9TYXZlKGFzeW5jIChyZWFzb24pID0+IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICAgICAgcmV0dXJuIHVuZGVmaW5lZDtcbiAgICAgIH1cbiAgICAgIC8vIE1pcnJvciB0byBsb2NhbFN0b3JhZ2UgKGNhdWdodCBuby1vcCBpbiByZWFsIFBpbGxvd2ZvcnQgZ2FtZSBpZnJhbWVzKVxuICAgICAgLy8gc28gaG9zdGxlc3MgaWZyYW1lcyBzdGlsbCBwZXJzaXN0IGlmIG5vIGVhcmxpZXIgcmVhZCB0aW1lZCBvdXQsIHdoaWxlXG4gICAgICAvLyByZXR1cm5pbmcgYGRhdGFgIHByZXNlcnZlcyBzdG9yYWdlLmpzJ3Mgc2V0QmF0Y2ggKyBmbHVzaEltbWVkaWF0ZS5cbiAgICAgIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoZGF0YSwgb3B0aW9ucyk7XG4gICAgICByZXR1cm4gZGF0YTtcbiAgICB9LCBvcHRpb25zKTtcbiAgfVxuXG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBjb25zdCBydW4gPSBhc3luYyAocmVhc29uOiBzdHJpbmcpID0+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICB0cnkge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgfSBjYXRjaCAoZXJyb3IpIHtcbiAgICAgIGNvbnNvbGUuZXJyb3IoJ1t3ZWIta2l0XSBhdXRvLXNhdmU6JywgZXJyb3IpO1xuICAgIH1cbiAgfTtcblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3QgbGlzdGVuZXJPcHRzID0ge3NpZ25hbDogYWJvcnQuc2lnbmFsfTtcbiAgY29uc3QgZG9jID0gKGdsb2JhbFRoaXMgYXMge2RvY3VtZW50PzogRG9jdW1lbnR9KS5kb2N1bWVudDtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgZG9jPy5hZGRFdmVudExpc3RlbmVyKFxuICAgICd2aXNpYmlsaXR5Y2hhbmdlJyxcbiAgICAoKSA9PiB7XG4gICAgICBpZiAoZG9jPy52aXNpYmlsaXR5U3RhdGUgPT09ICdoaWRkZW4nKSB2b2lkIHJ1bigndmlzaWJpbGl0eWNoYW5nZScpO1xuICAgIH0sXG4gICAgbGlzdGVuZXJPcHRzLFxuICApO1xuICB3aW4/LmFkZEV2ZW50TGlzdGVuZXIoJ3BhZ2VoaWRlJywgKCkgPT4gdm9pZCBydW4oJ3BhZ2VoaWRlJyksIGxpc3RlbmVyT3B0cyk7XG5cbiAgY29uc3QgcmF3SW50ZXJ2YWwgPSBvcHRpb25zLmludGVydmFsTXMgPz8gMTAwMDA7XG4gIGxldCB0aW1lcjogUmV0dXJuVHlwZTx0eXBlb2Ygc2V0SW50ZXJ2YWw+IHwgbnVsbCA9IG51bGw7XG4gIGlmIChOdW1iZXIuaXNGaW5pdGUocmF3SW50ZXJ2YWwpICYmIHJhd0ludGVydmFsID4gMCkge1xuICAgIGNvbnN0IGNsYW1wZWRNcyA9IE1hdGgubWF4KDEwMDAsIHJhd0ludGVydmFsKTtcbiAgICB0aW1lciA9IHNldEludGVydmFsKCgpID0+IHZvaWQgcnVuKCdpbnRlcnZhbCcpLCBjbGFtcGVkTXMpO1xuICB9XG5cbiAgcmV0dXJuICgpID0+IHtcbiAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgYWJvcnQuYWJvcnQoKTtcbiAgICBpZiAodGltZXIgIT09IG51bGwpIGNsZWFySW50ZXJ2YWwodGltZXIpO1xuICB9O1xufVxuXG4vKipcbiAqIFNob3dzIG9yIHVwZGF0ZXMgdG91Y2ggY29udHJvbHMgb24gcGhvbmVzLCBvciBoaWRlcyB0aGVtIHdoZW4gYG51bGxgLlxuICogU2FmZSBuby1vcCB3aGVuIHRoZSB0b3VjaC1nYW1lcGFkIHNjcmlwdCBpcyBub3QgbG9hZGVkLlxuICovXG5leHBvcnQgZnVuY3Rpb24gc2V0VG91Y2hDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQge1xuICB0cnkge1xuICAgIChcbiAgICAgIGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfVxuICAgICkucGlsbG93Zm9ydD8uZ2FtZXBhZD8uc2V0Q29udHJvbHMoY29udHJvbHMpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaWYgdG91Y2gtZ2FtZXBhZCBob3N0IHNjcmlwdCBpcyB1bmF2YWlsYWJsZS5cbiAgfVxufVxuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBFbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIHBsdW1iaW5nIGZvciBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBIYW5kbGVzIGZpcnN0LWdlc3R1cmUgQXVkaW9Db250ZXh0IHVubG9jaywgaWZyYW1lLXNhZmUgYGZldGNoKHN0cmluZylgIGF1ZGlvXG4gKiBsb2FkaW5nLCBsb29waW5nIEJHTSB3aXRoIGNyb3NzZmFkZS9zdG9wLCByYXRlLWxpbWl0ZWQgb25lLXNob3QgU0ZYLCB2b2x1bWVcbiAqIGJ1c2VzLCBhbmQgb3B0aW9uYWwgbXV0ZSBwZXJzaXN0ZW5jZS4gQ29udGFpbnMgbm8gcHJlc2V0IHNvdW5kczsgZXhwb3Nlc1xuICogYGNvbnRleHRgIGFuZCBgc2Z4R2FpbmAvYGJnbUdhaW5gIHNvIGdhbWVzIHdpdGggY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMgY2FuXG4gKiBjb25uZWN0IGludG8gdGhlIHNhbWUgdW5sb2NrZWQsIG11dGUtYXdhcmUgYnVzLlxuICovXG5cbmltcG9ydCB7bG9hZFN0YXRlLCBzYXZlU3RhdGV9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuXG4vKiogT3B0aW9ucyBmb3IgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9PcHRpb25zIHtcbiAgLyoqIEluaXRpYWwgQkdNIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjUuICovXG4gIGJnbVZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgU0ZYIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjguICovXG4gIHNmeFZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgbXV0ZSBzdGF0ZSAob3ZlcnJpZGRlbiBpZiBgbXV0ZVN0b3JhZ2VLZXlgIGhhcyBhIHNhdmVkIHZhbHVlKS4gKi9cbiAgbXV0ZWQ/OiBib29sZWFuO1xuICAvKiogV2hlbiBzZXQsIGxvYWRzIGFuZCBwZXJzaXN0cyB0aGUgbXV0ZSBib29sZWFuIHVuZGVyIHRoaXMgc3RvcmFnZSBrZXkuICovXG4gIG11dGVTdG9yYWdlS2V5Pzogc3RyaW5nO1xuICAvKiogRGVmYXVsdCBtaW5pbXVtIG1zIGJldHdlZW4gaWRlbnRpY2FsIFNGWCBwbGF5cy4gRGVmYXVsdCA0MC4gKi9cbiAgZGVmYXVsdFNmeE1pbkdhcE1zPzogbnVtYmVyO1xuICAvKiogVGVzdCBob29rIGZvciBzdXBwbHlpbmcgYSBmYWtlIEF1ZGlvQ29udGV4dC4gKi9cbiAgY3JlYXRlQ29udGV4dD86ICgpID0+IEF1ZGlvQ29udGV4dDtcbiAgLyoqIFRlc3QgaG9vayBmb3IgdGhlIG1vbm90b25pYyBjbG9jayAobXMpLiBEZWZhdWx0cyB0byBgcGVyZm9ybWFuY2Uubm93YC4gKi9cbiAgbm93PzogKCkgPT4gbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheUJnbSgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBCZ21QbGF5T3B0aW9ucyB7XG4gIGxvb3A/OiBib29sZWFuO1xuICAvKiogUGVyLXRyYWNrIGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogT3B0aW9uYWwgZmFkZS1pbi9vdXQgZHVyYXRpb24gaW4gbXMuIERlZmF1bHQgMC4gKi9cbiAgZmFkZU1zPzogbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheVNmeCgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBTZnhQbGF5T3B0aW9ucyB7XG4gIC8qKiBQZXItcGxheSBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEJhc2UgcGxheWJhY2sgcmF0ZS4gRGVmYXVsdCAxLiAqL1xuICByYXRlPzogbnVtYmVyO1xuICAvKiogUmFuZG9tIFx1MDBCMSBwbGF5YmFjayByYXRlIHNwcmVhZCAoZS5nLiAwLjA4IFx1MjE5MiBbcmF0ZS0wLjA4LCByYXRlKzAuMDhdKS4gKi9cbiAgaml0dGVyPzogbnVtYmVyO1xuICAvKiogTWluaW11bSBtcyBiZXR3ZWVuIHBsYXlzIG9mIHRoZSBzYW1lIGtleS4gRGVmYXVsdHMgdG8gYGRlZmF1bHRTZnhNaW5HYXBNc2AuICovXG4gIG1pbkdhcE1zPzogbnVtYmVyO1xufVxuXG4vKiogSGFuZGxlIHJldHVybmVkIGJ5IGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvTWFuYWdlciB7XG4gIC8qKiBVbmxvY2tlZCBBdWRpb0NvbnRleHQgKG51bGwgYmVmb3JlIGZpcnN0IHVubG9jayBvciB3aGVuIHVuc3VwcG9ydGVkKS4gKi9cbiAgcmVhZG9ubHkgY29udGV4dDogQXVkaW9Db250ZXh0IHwgbnVsbDtcbiAgLyoqIEJHTSBnYWluIGJ1cyBmb3IgY3VzdG9tIHJvdXRpbmcuICovXG4gIHJlYWRvbmx5IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIFNGWCBnYWluIGJ1cyBmb3IgY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMuICovXG4gIHJlYWRvbmx5IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIExhemlseSBjcmVhdGVzIGFuZCByZXN1bWVzIHRoZSBBdWRpb0NvbnRleHQ7IHNhZmUgdG8gY2FsbCByZXBlYXRlZGx5LiAqL1xuICB1bmxvY2soKTogUHJvbWlzZTx2b2lkPjtcbiAgLyoqIFByZWxvYWRzIG5hbWVkIGF1ZGlvIFVSTHMgaW4gcGFyYWxsZWw7IG5ldmVyIHJlamVjdHMgb24gbWlzc2luZyBmaWxlcy4gKi9cbiAgbG9hZChcbiAgICB0cmFja3M6IFJlY29yZDxzdHJpbmcsIHN0cmluZyB8IFVSTD4sXG4gICk6IFByb21pc2U8e2xvYWRlZDogc3RyaW5nW107IGZhaWxlZDogc3RyaW5nW119PjtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgbG9vcGluZyBCR00uICovXG4gIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IEJnbVBsYXlPcHRpb25zKTogdm9pZDtcbiAgLyoqIFN0b3BzIGFjdGl2ZSBCR00gKHdpdGggb3B0aW9uYWwgZmFkZS1vdXQgaW4gbXMpLiAqL1xuICBzdG9wQmdtKGZhZGVNcz86IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGEgb25lLXNob3QgU0ZYLiAqL1xuICBwbGF5U2Z4KGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBTZnhQbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIHNldE11dGVkKG11dGVkOiBib29sZWFuKTogdm9pZDtcbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuO1xuICBpc011dGVkKCk6IGJvb2xlYW47XG4gIHNldEJnbVZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIHNldFNmeFZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhdWRpbywgcmVtb3ZlcyBnZXN0dXJlIGxpc3RlbmVycywgYW5kIGNsb3NlcyB0aGUgQXVkaW9Db250ZXh0LiAqL1xuICBkaXNwb3NlKCk6IHZvaWQ7XG59XG5cbmZ1bmN0aW9uIGNsYW1wMDEodjogbnVtYmVyKTogbnVtYmVyIHtcbiAgcmV0dXJuIE51bWJlci5pc0Zpbml0ZSh2KSA/IE1hdGgubWluKDEsIE1hdGgubWF4KDAsIHYpKSA6IDA7XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHJlYWRTYXZlZE11dGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPGJvb2xlYW4gfCBudWxsPiB7XG4gIGNvbnN0IHZhbCA9IGF3YWl0IGxvYWRTdGF0ZTxib29sZWFuIHwgbnVsbD4oa2V5LCBudWxsKTtcbiAgcmV0dXJuIHR5cGVvZiB2YWwgPT09ICdib29sZWFuJyA/IHZhbCA6IG51bGw7XG59XG5cbmZ1bmN0aW9uIHdyaXRlU2F2ZWRNdXRlKGtleTogc3RyaW5nLCBtdXRlZDogYm9vbGVhbik6IHZvaWQge1xuICB2b2lkIHNhdmVTdGF0ZShrZXksIG11dGVkKTtcbn1cblxuLyoqIENyZWF0ZXMgYW4gZW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBtYW5hZ2VyIHdpdGggYXV0b21hdGljIGdlc3R1cmUgdW5sb2NrLiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGNyZWF0ZUF1ZGlvKG9wdGlvbnM6IEF1ZGlvT3B0aW9ucyA9IHt9KTogQXVkaW9NYW5hZ2VyIHtcbiAgbGV0IGJnbVZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5iZ21Wb2x1bWUgPz8gMC41KTtcbiAgbGV0IHNmeFZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5zZnhWb2x1bWUgPz8gMC44KTtcbiAgbGV0IG11dGVkID0gQm9vbGVhbihvcHRpb25zLm11dGVkID8/IGZhbHNlKTtcbiAgY29uc3QgbXV0ZVN0b3JhZ2VLZXkgPSBvcHRpb25zLm11dGVTdG9yYWdlS2V5O1xuICBjb25zdCBkZWZhdWx0U2Z4TWluR2FwTXMgPSBNYXRoLm1heCgwLCBvcHRpb25zLmRlZmF1bHRTZnhNaW5HYXBNcyA/PyA0MCk7XG4gIGNvbnN0IG5vdyA9IG9wdGlvbnMubm93ID8/ICgoKSA9PiBwZXJmb3JtYW5jZS5ub3coKSk7XG5cbiAgbGV0IGN0eDogQXVkaW9Db250ZXh0IHwgbnVsbCA9IG51bGw7XG4gIGxldCBtYXN0ZXJHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBsZXQgbXV0ZUV4cGxpY2l0bHlTZXQgPSBmYWxzZTtcblxuICBjb25zdCByYXdCeXRlcyA9IG5ldyBNYXA8c3RyaW5nLCBBcnJheUJ1ZmZlcj4oKTtcbiAgY29uc3QgZGVjb2RlZCA9IG5ldyBNYXA8c3RyaW5nLCBBdWRpb0J1ZmZlcj4oKTtcbiAgY29uc3QgcGVuZGluZ0xvYWRzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8dm9pZD4+KCk7XG4gIGNvbnN0IHJlZ2lzdGVyZWRLZXlzID0gbmV3IFNldDxzdHJpbmc+KCk7XG4gIGNvbnN0IHBlbmRpbmdEZWNvZGVzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPj4oKTtcbiAgY29uc3QgbGFzdFNmeEF0ID0gbmV3IE1hcDxzdHJpbmcsIG51bWJlcj4oKTtcblxuICBsZXQgY3VycmVudEJnbToge1xuICAgIGtleTogc3RyaW5nO1xuICAgIHNvdXJjZTogQXVkaW9CdWZmZXJTb3VyY2VOb2RlO1xuICAgIGdhaW46IEdhaW5Ob2RlO1xuICB9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBwZW5kaW5nQmdtOiB7a2V5OiBzdHJpbmc7IG9wdHM6IEJnbVBsYXlPcHRpb25zfSB8IG51bGwgPSBudWxsO1xuICBsZXQgbG9hZGluZ0JnbUtleTogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HZW5lcmF0aW9uID0gMDtcblxuICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHtcbiAgICB2b2lkIHJlYWRTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXkpLnRoZW4oKHNhdmVkKSA9PiB7XG4gICAgICBpZiAoIWRpc3Bvc2VkICYmICFtdXRlRXhwbGljaXRseVNldCAmJiBzYXZlZCAhPT0gbnVsbCkge1xuICAgICAgICBtdXRlZCA9IHNhdmVkO1xuICAgICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHN5bmNHYWlucygpOiB2b2lkIHtcbiAgICBpZiAobWFzdGVyR2FpbikgbWFzdGVyR2Fpbi5nYWluLnZhbHVlID0gbXV0ZWQgPyAwIDogMTtcbiAgICBpZiAoYmdtR2FpbikgYmdtR2Fpbi5nYWluLnZhbHVlID0gYmdtVm9sdW1lO1xuICAgIGlmIChzZnhHYWluKSBzZnhHYWluLmdhaW4udmFsdWUgPSBzZnhWb2x1bWU7XG4gIH1cblxuICBmdW5jdGlvbiBlbnN1cmVDb250ZXh0KCk6IEF1ZGlvQ29udGV4dCB8IG51bGwge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgaWYgKGN0eCkgcmV0dXJuIGN0eDtcbiAgICBjb25zdCBjdG9yID1cbiAgICAgIG9wdGlvbnMuY3JlYXRlQ29udGV4dCA/P1xuICAgICAgKCgpID0+IHtcbiAgICAgICAgY29uc3QgQXVkaW9DdHggPVxuICAgICAgICAgIGdsb2JhbFRoaXMuQXVkaW9Db250ZXh0ID8/XG4gICAgICAgICAgKGdsb2JhbFRoaXMgYXMge3dlYmtpdEF1ZGlvQ29udGV4dD86IHR5cGVvZiBBdWRpb0NvbnRleHR9KVxuICAgICAgICAgICAgLndlYmtpdEF1ZGlvQ29udGV4dDtcbiAgICAgICAgaWYgKCFBdWRpb0N0eCkgdGhyb3cgbmV3IEVycm9yKCdBdWRpb0NvbnRleHQgdW5hdmFpbGFibGUnKTtcbiAgICAgICAgcmV0dXJuIG5ldyBBdWRpb0N0eCgpO1xuICAgICAgfSk7XG4gICAgdHJ5IHtcbiAgICAgIGN0eCA9IGN0b3IoKTtcbiAgICAgIG1hc3RlckdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBzZnhHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIHNmeEdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIG1hc3RlckdhaW4uY29ubmVjdChjdHguZGVzdGluYXRpb24pO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0gY2F0Y2gge1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIGZldGNoQnl0ZXModXJsOiBzdHJpbmcgfCBVUkwpOiBQcm9taXNlPEFycmF5QnVmZmVyIHwgbnVsbD4ge1xuICAgIHRyeSB7XG4gICAgICAvLyBQbGFpbiBzdHJpbmcgZmV0Y2goKSB3b3JrcyBpbnNpZGUgdGhlIGJsb2I6IHByZXZpZXcgaWZyYW1lIGJyaWRnZS5cbiAgICAgIGNvbnN0IHJlcyA9IGF3YWl0IGZldGNoKFN0cmluZyh1cmwpKTtcbiAgICAgIGlmICghcmVzLm9rKSByZXR1cm4gbnVsbDtcbiAgICAgIHJldHVybiBhd2FpdCByZXMuYXJyYXlCdWZmZXIoKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHJlc29sdmVCdWZmZXIoa2V5T3JVcmw6IHN0cmluZyk6IFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBjb25zdCBjYWNoZWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgaWYgKGNhY2hlZCkgcmV0dXJuIGNhY2hlZDtcbiAgICBjb25zdCBpbmZsaWdodCA9IHBlbmRpbmdEZWNvZGVzLmdldChrZXlPclVybCk7XG4gICAgaWYgKGluZmxpZ2h0KSByZXR1cm4gaW5mbGlnaHQ7XG5cbiAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGNvbnN0IHBlbmRpbmdMb2FkID0gcGVuZGluZ0xvYWRzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmIChwZW5kaW5nTG9hZCkge1xuICAgICAgICAgIGF3YWl0IHBlbmRpbmdMb2FkO1xuICAgICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgYWZ0ZXJMb2FkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmIChhZnRlckxvYWQpIHJldHVybiBhZnRlckxvYWQ7XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICAgIGlmICghYXVkaW9DdHgpIHJldHVybiBudWxsO1xuICAgICAgICBsZXQgYnl0ZXMgPSByYXdCeXRlcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAoIWJ5dGVzKSB7XG4gICAgICAgICAgaWYgKHJlZ2lzdGVyZWRLZXlzLmhhcyhrZXlPclVybCkpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGZldGNoZWQgPSBhd2FpdCBmZXRjaEJ5dGVzKGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoIWZldGNoZWQgfHwgZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGJ5dGVzID0gZmV0Y2hlZDtcbiAgICAgICAgfVxuICAgICAgICAvLyBTbGljZSBzbyBkZWNvZGVBdWRpb0RhdGEgZGV0YWNoaW5nIHRoZSBidWZmZXIgZG9lcyBub3QgY29ycnVwdCBjYWNoZS5cbiAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgYXVkaW9DdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgZGVjb2RlZC5zZXQoa2V5T3JVcmwsIGJ1Zik7XG4gICAgICAgIHJldHVybiBidWY7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgICB9IGZpbmFsbHkge1xuICAgICAgICBwZW5kaW5nRGVjb2Rlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgfVxuICAgIH0pKCk7XG4gICAgcGVuZGluZ0RlY29kZXMuc2V0KGtleU9yVXJsLCB0YXNrKTtcbiAgICByZXR1cm4gdGFzaztcbiAgfVxuXG4gIGZ1bmN0aW9uIHN0b3BCZ20oZmFkZU1zID0gMCk6IHZvaWQge1xuICAgIGJnbUdlbmVyYXRpb24rKztcbiAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICBpZiAoIWN1cnJlbnRCZ20pIHJldHVybjtcbiAgICBjb25zdCBhY3RpdmUgPSBjdXJyZW50QmdtO1xuICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgIHRyeSB7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBjdHggJiYgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmNhbmNlbFNjaGVkdWxlZFZhbHVlcz8uKHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oYWN0aXZlLmdhaW4uZ2Fpbi52YWx1ZSwgdCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AodCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKCk7XG4gICAgICB9XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBTb3VyY2UgbWF5IGFscmVhZHkgaGF2ZSBlbmRlZC5cbiAgICB9XG4gIH1cblxuICBmdW5jdGlvbiBzdGFydEJnbU5vdyhrZXk6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMsIGdlbjogbnVtYmVyKTogdm9pZCB7XG4gICAgbG9hZGluZ0JnbUtleSA9IGtleTtcbiAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5KS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgIGlmIChnZW4gPT09IGJnbUdlbmVyYXRpb24gJiYgbG9hZGluZ0JnbUtleSA9PT0ga2V5KSB7XG4gICAgICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgICAgfVxuICAgICAgaWYgKGRpc3Bvc2VkIHx8IGdlbiAhPT0gYmdtR2VuZXJhdGlvbiB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIWJnbUdhaW4pIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKGN0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgICAgcGVuZGluZ0JnbSA9IHtrZXksIG9wdHN9O1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGNvbnN0IHRhcmdldFZvbCA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgc291cmNlLmxvb3AgPSBvcHRzLmxvb3AgPz8gdHJ1ZTtcbiAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgZ2Fpbi5jb25uZWN0KGJnbUdhaW4pO1xuICAgICAgY29uc3QgZmFkZU1zID0gTWF0aC5tYXgoMCwgb3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oMCwgdCk7XG4gICAgICAgIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSh0YXJnZXRWb2wsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IHRhcmdldFZvbDtcbiAgICAgIH1cbiAgICAgIHNvdXJjZS5vbmVuZGVkID0gKCkgPT4ge1xuICAgICAgICBpZiAoY3VycmVudEJnbT8uc291cmNlID09PSBzb3VyY2UpIHtcbiAgICAgICAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICAgICAgfVxuICAgICAgfTtcbiAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgY3VycmVudEJnbSA9IHtrZXksIHNvdXJjZSwgZ2Fpbn07XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zID0ge30pOiB2b2lkIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBpZiAoY3VycmVudEJnbT8ua2V5ID09PSBrZXlPclVybCB8fCBsb2FkaW5nQmdtS2V5ID09PSBrZXlPclVybCkgcmV0dXJuO1xuICAgIHN0b3BCZ20ob3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgY29uc3QgZ2VuID0gKytiZ21HZW5lcmF0aW9uO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICBwZW5kaW5nQmdtID0ge2tleToga2V5T3JVcmwsIG9wdHN9O1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBzdGFydEJnbU5vdyhrZXlPclVybCwgb3B0cywgZ2VuKTtcbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm47XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgdHJ5IHtcbiAgICAgICAgYXdhaXQgYXVkaW9DdHgucmVzdW1lKCk7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgIH1cbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdydW5uaW5nJykge1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGlmIChwZW5kaW5nQmdtICYmICFkaXNwb3NlZCkge1xuICAgICAgICBjb25zdCB7a2V5LCBvcHRzfSA9IHBlbmRpbmdCZ207XG4gICAgICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgICAgICBzdGFydEJnbU5vdyhrZXksIG9wdHMsIGJnbUdlbmVyYXRpb24pO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBpZiAod2luPy5hZGRFdmVudExpc3RlbmVyKSB7XG4gICAgY29uc3Qgb25HZXN0dXJlID0gKCkgPT4ge1xuICAgICAgdm9pZCB1bmxvY2soKTtcbiAgICB9O1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICB9XG5cbiAgcmV0dXJuIHtcbiAgICBnZXQgY29udGV4dCgpIHtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSxcbiAgICBnZXQgYmdtR2FpbigpIHtcbiAgICAgIHJldHVybiBiZ21HYWluO1xuICAgIH0sXG4gICAgZ2V0IHNmeEdhaW4oKSB7XG4gICAgICByZXR1cm4gc2Z4R2FpbjtcbiAgICB9LFxuICAgIHVubG9jayxcbiAgICBhc3luYyBsb2FkKHRyYWNrcykge1xuICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4ge2xvYWRlZDogW10sIGZhaWxlZDogT2JqZWN0LmtleXModHJhY2tzKX07XG4gICAgICBjb25zdCBsb2FkZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBjb25zdCBmYWlsZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgICAgT2JqZWN0LmVudHJpZXModHJhY2tzKS5tYXAoKFtrZXksIHVybF0pID0+IHtcbiAgICAgICAgICByZWdpc3RlcmVkS2V5cy5hZGQoa2V5KTtcbiAgICAgICAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgICAgICAgIGNvbnN0IGJ5dGVzID0gYXdhaXQgZmV0Y2hCeXRlcyh1cmwpO1xuICAgICAgICAgICAgaWYgKCFieXRlcyB8fCBkaXNwb3NlZCkge1xuICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBpZiAoY3R4KSB7XG4gICAgICAgICAgICAgIHRyeSB7XG4gICAgICAgICAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgY3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgICAgICAgICAgaWYgKGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICBkZWNvZGVkLnNldChrZXksIGJ1Zik7XG4gICAgICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH0gY2F0Y2gge1xuICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICByYXdCeXRlcy5zZXQoa2V5LCBieXRlcyk7XG4gICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgIH0pKCk7XG4gICAgICAgICAgY29uc3QgdHJhY2tlZCA9IHRhc2suZmluYWxseSgoKSA9PiB7XG4gICAgICAgICAgICBpZiAocGVuZGluZ0xvYWRzLmdldChrZXkpID09PSB0cmFja2VkKSB7XG4gICAgICAgICAgICAgIHBlbmRpbmdMb2Fkcy5kZWxldGUoa2V5KTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9KTtcbiAgICAgICAgICBwZW5kaW5nTG9hZHMuc2V0KGtleSwgdHJhY2tlZCk7XG4gICAgICAgICAgcmV0dXJuIHRyYWNrZWQ7XG4gICAgICAgIH0pLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB7bG9hZGVkLCBmYWlsZWR9O1xuICAgIH0sXG4gICAgcGxheUJnbSxcbiAgICBzdG9wQmdtLFxuICAgIHBsYXlTZngoa2V5T3JVcmwsIG9wdHMgPSB7fSkge1xuICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkKSByZXR1cm47XG4gICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnIHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICBjb25zdCBtaW5HYXAgPSBvcHRzLm1pbkdhcE1zID8/IGRlZmF1bHRTZnhNaW5HYXBNcztcbiAgICAgIGNvbnN0IHQgPSBub3coKTtcbiAgICAgIGNvbnN0IHByZXYgPSBsYXN0U2Z4QXQuZ2V0KGtleU9yVXJsKTtcbiAgICAgIGlmIChtaW5HYXAgPiAwICYmIHByZXYgIT09IHVuZGVmaW5lZCAmJiB0IC0gcHJldiA8IG1pbkdhcCkgcmV0dXJuO1xuICAgICAgbGFzdFNmeEF0LnNldChrZXlPclVybCwgdCk7XG5cbiAgICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXlPclVybCkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgICAgY29uc3QgYmFzZVJhdGUgPSBvcHRzLnJhdGUgPz8gMTtcbiAgICAgICAgY29uc3Qgaml0dGVyID0gb3B0cy5qaXR0ZXIgPz8gMDtcbiAgICAgICAgaWYgKHNvdXJjZS5wbGF5YmFja1JhdGUpIHtcbiAgICAgICAgICBzb3VyY2UucGxheWJhY2tSYXRlLnZhbHVlID1cbiAgICAgICAgICAgIGppdHRlciA+IDBcbiAgICAgICAgICAgICAgPyBNYXRoLm1heCgwLjI1LCBiYXNlUmF0ZSArIChNYXRoLnJhbmRvbSgpICogMiAtIDEpICogaml0dGVyKVxuICAgICAgICAgICAgICA6IGJhc2VSYXRlO1xuICAgICAgICB9XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgICBnYWluLmNvbm5lY3Qoc2Z4R2Fpbik7XG4gICAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgfSk7XG4gICAgfSxcbiAgICBzZXRNdXRlZChuZXh0KSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9IEJvb2xlYW4obmV4dCk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICB9LFxuICAgIHRvZ2dsZU11dGUoKSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9ICFtdXRlZDtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgICAgcmV0dXJuIG11dGVkO1xuICAgIH0sXG4gICAgaXNNdXRlZDogKCkgPT4gbXV0ZWQsXG4gICAgc2V0QmdtVm9sdW1lKHZvbHVtZSkge1xuICAgICAgYmdtVm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBzZXRTZnhWb2x1bWUodm9sdW1lKSB7XG4gICAgICBzZnhWb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIGRpc3Bvc2UoKSB7XG4gICAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgICBzdG9wQmdtKCk7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgY29uc3QgdG9DbG9zZSA9IGN0eDtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICBtYXN0ZXJHYWluID0gbnVsbDtcbiAgICAgIGJnbUdhaW4gPSBudWxsO1xuICAgICAgc2Z4R2FpbiA9IG51bGw7XG4gICAgICB2b2lkIHRvQ2xvc2U/LmNsb3NlPy4oKS5jYXRjaCgoKSA9PiB7fSk7XG4gICAgfSxcbiAgfTtcbn1cbiIsICJpbXBvcnQgeyBjcmVhdGVBdWRpbywgQXVkaW9NYW5hZ2VyIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpbyc7XG5cbmV4cG9ydCBjbGFzcyBMYWJBdWRpbyB7XG4gIHByaXZhdGUgbWFuYWdlcjogQXVkaW9NYW5hZ2VyO1xuICBwcml2YXRlIGxvYWRlZCA9IGZhbHNlO1xuICBwcml2YXRlIGJnbVN0YXJ0ZWQgPSBmYWxzZTtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICB0aGlzLm1hbmFnZXIgPSBjcmVhdGVBdWRpbyh7XG4gICAgICBiZ21Wb2x1bWU6IDAuMzQsXG4gICAgICBzZnhWb2x1bWU6IDAuNzUsXG4gICAgICBtdXRlU3RvcmFnZUtleTogJ2VkZ2Vfb2ZfbGlmZV9sYWJfbXV0ZWQnLFxuICAgICAgZGVmYXVsdFNmeE1pbkdhcE1zOiA0MCxcbiAgICB9KTtcbiAgfVxuXG4gIGFzeW5jIGluaXRBbmRVbmxvY2soKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgdGhpcy5tYW5hZ2VyLnVubG9jaygpO1xuICAgIGlmICghdGhpcy5sb2FkZWQpIHtcbiAgICAgIHRoaXMubG9hZGVkID0gdHJ1ZTtcbiAgICAgIGF3YWl0IHRoaXMubWFuYWdlci5sb2FkKHtcbiAgICAgICAgYmdtOiAnYXNzZXRzL2F1ZGlvL2xhYl90aGVtZS5tcDMnLFxuICAgICAgICBwaXBldHRlOiAnYXNzZXRzL2F1ZGlvL3BpcGV0dGUud2F2JyxcbiAgICAgICAgc2NhbjogJ2Fzc2V0cy9hdWRpby9zY2FuLndhdicsXG4gICAgICAgIHNvcnRfZ29vZDogJ2Fzc2V0cy9hdWRpby9zb3J0X2dvb2Qud2F2JyxcbiAgICAgICAgbXV0YXRlOiAnYXNzZXRzL2F1ZGlvL211dGF0ZS53YXYnLFxuICAgICAgICBkZWNvbnRhbWluYXRlOiAnYXNzZXRzL2F1ZGlvL2RlY29udGFtaW5hdGUud2F2JyxcbiAgICAgICAgY2hlZXI6ICdhc3NldHMvYXVkaW8vY2hlZXIud2F2JyxcbiAgICAgICAgdXBncmFkZTogJ2Fzc2V0cy9hdWRpby91cGdyYWRlLndhdicsXG4gICAgICAgIGNsaWNrOiAnYXNzZXRzL2F1ZGlvL2NsaWNrLndhdicsXG4gICAgICB9KTtcbiAgICB9XG4gICAgaWYgKCF0aGlzLmJnbVN0YXJ0ZWQpIHtcbiAgICAgIHRoaXMuYmdtU3RhcnRlZCA9IHRydWU7XG4gICAgICB0aGlzLm1hbmFnZXIucGxheUJnbSgnYmdtJywgeyBsb29wOiB0cnVlLCB2b2x1bWU6IDAuMzQsIGZhZGVNczogNjAwIH0pO1xuICAgIH1cbiAgfVxuXG4gIHBsYXlTZngoXG4gICAga2V5OiAncGlwZXR0ZScgfCAnc2NhbicgfCAnc29ydF9nb29kJyB8ICdtdXRhdGUnIHwgJ2RlY29udGFtaW5hdGUnIHwgJ2NoZWVyJyB8ICd1cGdyYWRlJyB8ICdjbGljaycsXG4gICAgaml0dGVyID0gMC4wNCxcbiAgKTogdm9pZCB7XG4gICAgdGhpcy5tYW5hZ2VyLnVubG9jaygpO1xuICAgIHRoaXMubWFuYWdlci5wbGF5U2Z4KGtleSwgeyBqaXR0ZXIgfSk7XG4gIH1cblxuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW4ge1xuICAgIGNvbnN0IG5leHQgPSB0aGlzLm1hbmFnZXIudG9nZ2xlTXV0ZSgpO1xuICAgIGlmICghbmV4dCAmJiAhdGhpcy5iZ21TdGFydGVkICYmIHRoaXMubG9hZGVkKSB7XG4gICAgICB0aGlzLmJnbVN0YXJ0ZWQgPSB0cnVlO1xuICAgICAgdGhpcy5tYW5hZ2VyLnBsYXlCZ20oJ2JnbScsIHsgbG9vcDogdHJ1ZSwgdm9sdW1lOiAwLjM0LCBmYWRlTXM6IDMwMCB9KTtcbiAgICB9XG4gICAgcmV0dXJuIG5leHQ7XG4gIH1cblxuICBpc011dGVkKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiB0aGlzLm1hbmFnZXIuaXNNdXRlZCgpO1xuICB9XG5cbiAgZGlzcG9zZSgpOiB2b2lkIHtcbiAgICB0aGlzLm1hbmFnZXIuZGlzcG9zZSgpO1xuICB9XG59XG4iLCAiaW1wb3J0IFBoYXNlciBmcm9tICdwaGFzZXInO1xuaW1wb3J0IHtcbiAgYnVpbGRSb3VuZFF1ZXVlLFxuICBESUFHTk9TVElDX1RFU1RTLFxuICBnZXRBZGphY2VudFRyYXksXG4gIGdldE11dGF0aW9uSGludCxcbiAgUElQRVRURV9VUEdSQURFUyxcbiAgU1BFQ0lNRU5TLFxufSBmcm9tICcuLi9kYXRhL3NwZWNpbWVucyc7XG5pbXBvcnQgeyBMYWJBdWRpbyB9IGZyb20gJy4uL2F1ZGlvJztcbmltcG9ydCB7IExhYlVJIH0gZnJvbSAnLi4vdWkvTGFiVUknO1xuaW1wb3J0IHtcbiAgR2FtZVN0YXRlU25hcHNob3QsXG4gIFNhdmVEYXRhLFxuICBTY3JlZW5TdGF0ZSxcbiAgU3BlY2ltZW5EZWYsXG4gIFRyYWl0SWQsXG4gIFRyYXlJZCxcbn0gZnJvbSAnLi4vdHlwZXMnO1xuXG5pbnRlcmZhY2UgRmxvYXRpbmdNb3RlIHtcbiAgZ2Z4OiBQaGFzZXIuR2FtZU9iamVjdHMuQXJjO1xuICB2eDogbnVtYmVyO1xuICB2eTogbnVtYmVyO1xuICBiYXNlQWxwaGE6IG51bWJlcjtcbiAgcGhhc2U6IG51bWJlcjtcbn1cblxuZXhwb3J0IGNsYXNzIExhYlNjZW5lIGV4dGVuZHMgUGhhc2VyLlNjZW5lIHtcbiAgcHJpdmF0ZSBhdWRpbyE6IExhYkF1ZGlvO1xuICBwcml2YXRlIHVpITogTGFiVUk7XG4gIHByaXZhdGUgb25TYXZlUmVxdWVzdCE6IChzYXZlOiBTYXZlRGF0YSkgPT4gdm9pZDtcblxuICAvLyBQZXJzaXN0ZW50IHByb2dyZXNzaW9uXG4gIHByaXZhdGUgc2NyZWVuOiBTY3JlZW5TdGF0ZSA9ICd0aXRsZSc7XG4gIHByaXZhdGUgcm91bmQgPSAxO1xuICBwcml2YXRlIHJwID0gMDtcbiAgcHJpdmF0ZSBzY29yZSA9IDA7XG4gIHByaXZhdGUgdG90YWxTb3J0ZWQgPSAwO1xuICBwcml2YXRlIGRpc2NvdmVyZWRJZHMgPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgcHJpdmF0ZSBvd25lZFBpcGV0dGVzID0gbmV3IFNldDxUcmFpdElkPigpO1xuXG4gIC8vIFJvdW5kICYgYWN0aXZlIHNwZWNpbWVuIHN0YXRlXG4gIHByaXZhdGUgcm91bmRRdWV1ZTogU3BlY2ltZW5EZWZbXSA9IFtdO1xuICBwcml2YXRlIHNwZWNpbWVuSW5kZXggPSAwO1xuICBwcml2YXRlIHJhcmVzSW5Sb3VuZCA9IDA7XG4gIHByaXZhdGUgYWN0aXZlU3BlY2ltZW46IFNwZWNpbWVuRGVmIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgcmV2ZWFsZWRUcmFpdHMgPSBuZXcgU2V0PFRyYWl0SWQ+KCk7XG4gIHByaXZhdGUgZGlzcnVwdGVkVHJheTogVHJheUlkIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgaXNUcmFuc2l0aW9uaW5nID0gZmFsc2U7XG4gIHByaXZhdGUgaXNEcmFnZ2luZyA9IGZhbHNlO1xuICBwcml2YXRlIGhvdmVyZWREcmFnVHJheTogVHJheUlkIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgYXV0b1Rlc3RFdmVudHM6IFBoYXNlci5UaW1lLlRpbWVyRXZlbnRbXSA9IFtdO1xuXG4gIC8vIFZpc3VhbCBsYXllcnNcbiAgcHJpdmF0ZSBiZ0ltYWdlITogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcml2YXRlIHN0YWdlR2Z4ITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIHZmeEdmeCE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBtb3RlczogRmxvYXRpbmdNb3RlW10gPSBbXTtcbiAgcHJpdmF0ZSB0aXRsZUZsb2F0ZXJzOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2VbXSA9IFtdO1xuXG4gIHByaXZhdGUgYWN0aXZlU3ByaXRlOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2UgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBuZXh0UHJldmlld1Nwcml0ZTogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgcGlwZXR0ZVNwcml0ZXMgPSBuZXcgTWFwPFRyYWl0SWQsIFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZT4oKTtcbiAgcHJpdmF0ZSBtYXNjb3RTcHJpdGUhOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHByaXZhdGUgbWFzY290SGlkZUV2ZW50OiBQaGFzZXIuVGltZS5UaW1lckV2ZW50IHwgbnVsbCA9IG51bGw7XG5cbiAgLy8gTGF5b3V0IGNvb3JkaW5hdGVzICh1cGRhdGVkIG9uIHJlc2l6ZSlcbiAgcHJpdmF0ZSBzdGFnZVggPSA2NDA7XG4gIHByaXZhdGUgc3RhZ2VZID0gMzQwO1xuICBwcml2YXRlIHJldGljbGVSYWRpdXMgPSAxMTU7XG4gIHByaXZhdGUgc2ltVGltZSA9IDA7XG4gIHByaXZhdGUgYWN0aXZlQmFzZVNjYWxlID0gMC41O1xuXG4gIHByaXZhdGUgYm91bmRSZXNpemUhOiAoKSA9PiB2b2lkO1xuICBwcml2YXRlIGJvdW5kS2V5RG93biE6IChldjogS2V5Ym9hcmRFdmVudCkgPT4gdm9pZDtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICBzdXBlcih7IGtleTogJ0xhYlNjZW5lJyB9KTtcbiAgfVxuXG4gIGNvbmZpZ3VyZShhdWRpbzogTGFiQXVkaW8sIHVpOiBMYWJVSSwgaW5pdGlhbFNhdmU6IFNhdmVEYXRhLCBvblNhdmVSZXF1ZXN0OiAoc2F2ZTogU2F2ZURhdGEpID0+IHZvaWQpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvID0gYXVkaW87XG4gICAgdGhpcy51aSA9IHVpO1xuICAgIHRoaXMub25TYXZlUmVxdWVzdCA9IG9uU2F2ZVJlcXVlc3Q7XG5cbiAgICB0aGlzLnJvdW5kID0gTWF0aC5tYXgoMSwgaW5pdGlhbFNhdmUucm91bmQgfHwgMSk7XG4gICAgdGhpcy5ycCA9IE1hdGgubWF4KDAsIGluaXRpYWxTYXZlLnJwIHx8IDApO1xuICAgIHRoaXMuc2NvcmUgPSBNYXRoLm1heCgwLCBpbml0aWFsU2F2ZS5zY29yZSB8fCAwKTtcbiAgICB0aGlzLnRvdGFsU29ydGVkID0gTWF0aC5tYXgoMCwgaW5pdGlhbFNhdmUudG90YWxTb3J0ZWQgfHwgMCk7XG4gICAgdGhpcy5kaXNjb3ZlcmVkSWRzID0gbmV3IFNldChpbml0aWFsU2F2ZS5kaXNjb3ZlcmVkSWRzIHx8IFtdKTtcbiAgICB0aGlzLm93bmVkUGlwZXR0ZXMgPSBuZXcgU2V0KGluaXRpYWxTYXZlLm93bmVkUGlwZXR0ZXMgfHwgW10pO1xuICB9XG5cbiAgcHJlbG9hZCgpOiB2b2lkIHtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ21pY3Jvc2NvcGVfYmVuY2gnLCAnYXNzZXRzL2JhY2tncm91bmRzL21pY3Jvc2NvcGVfYmVuY2gucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdtYXNjb3RfbWljcm9iZScsICdhc3NldHMvc3ByaXRlcy9tYXNjb3RfbWljcm9iZS5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ3JvYm90aWNfcGlwZXR0ZScsICdhc3NldHMvc3ByaXRlcy9yb2JvdGljX3BpcGV0dGUucG5nJyk7XG4gICAgZm9yIChjb25zdCBzIG9mIFNQRUNJTUVOUykge1xuICAgICAgdGhpcy5sb2FkLmltYWdlKHMudGV4dHVyZUtleSwgcy5hc3NldFBhdGgpO1xuICAgIH1cbiAgfVxuXG4gIGNyZWF0ZSgpOiB2b2lkIHtcbiAgICAvLyBSZXNldCBwZXItcnVuIGZsYWdzIGFuZCBHYW1lT2JqZWN0IHJlZmVyZW5jZXMgc2FmZWx5IG9uIHNjZW5lIGNyZWF0ZS9yZXN0YXJ0XG4gICAgdGhpcy5zY3JlZW4gPSAndGl0bGUnO1xuICAgIHRoaXMuaXNUcmFuc2l0aW9uaW5nID0gZmFsc2U7XG4gICAgdGhpcy5pc0RyYWdnaW5nID0gZmFsc2U7XG4gICAgdGhpcy5ob3ZlcmVkRHJhZ1RyYXkgPSBudWxsO1xuICAgIHRoaXMuZGlzcnVwdGVkVHJheSA9IG51bGw7XG4gICAgdGhpcy5hY3RpdmVTcHJpdGUgPSBudWxsO1xuICAgIHRoaXMubmV4dFByZXZpZXdTcHJpdGUgPSBudWxsO1xuICAgIHRoaXMuYWN0aXZlU3BlY2ltZW4gPSBudWxsO1xuICAgIHRoaXMubWFzY290SGlkZUV2ZW50ID0gbnVsbDtcbiAgICB0aGlzLmNsZWFyQXV0b1Rlc3RUaW1lcnMoKTtcblxuICAgIC8vIEJhY2tncm91bmQgaW1hZ2VcbiAgICB0aGlzLmJnSW1hZ2UgPSB0aGlzLmFkZC5pbWFnZSgwLCAwLCAnbWljcm9zY29wZV9iZW5jaCcpLnNldE9yaWdpbigwLjUpLnNldERlcHRoKDApO1xuXG4gICAgLy8gU3VidGxlIGZsb2F0aW5nIG9wdGljYWwgZHVzdCAvIG1pY3JvYmUgbW90ZXNcbiAgICB0aGlzLm1vdGVzID0gW107XG4gICAgY29uc3QgbW90ZUNvbG9ycyA9IFsweDZmZDBjNCwgMHg5OTgwZGIsIDB4ZjJiOTU1LCAweGYwODU4OV07XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCAyMjsgaSsrKSB7XG4gICAgICBjb25zdCBhcmMgPSB0aGlzLmFkZFxuICAgICAgICAuY2lyY2xlKFxuICAgICAgICAgIFBoYXNlci5NYXRoLkJldHdlZW4oNDAsIE1hdGgubWF4KDIwMCwgdGhpcy5zY2FsZS53aWR0aCAtIDQwKSksXG4gICAgICAgICAgUGhhc2VyLk1hdGguQmV0d2Vlbig0MCwgTWF0aC5tYXgoMjAwLCB0aGlzLnNjYWxlLmhlaWdodCAtIDQwKSksXG4gICAgICAgICAgUGhhc2VyLk1hdGguQmV0d2VlbigzLCA4KSxcbiAgICAgICAgICBtb3RlQ29sb3JzW2kgJSBtb3RlQ29sb3JzLmxlbmd0aF0sXG4gICAgICAgICAgMC4xOCxcbiAgICAgICAgKVxuICAgICAgICAuc2V0RGVwdGgoMik7XG4gICAgICB0aGlzLm1vdGVzLnB1c2goe1xuICAgICAgICBnZng6IGFyYyxcbiAgICAgICAgdng6IFBoYXNlci5NYXRoLkZsb2F0QmV0d2VlbigtMTIsIDEyKSxcbiAgICAgICAgdnk6IFBoYXNlci5NYXRoLkZsb2F0QmV0d2VlbigtMTAsIDEwKSxcbiAgICAgICAgYmFzZUFscGhhOiBQaGFzZXIuTWF0aC5GbG9hdEJldHdlZW4oMC4xMiwgMC4yOCksXG4gICAgICAgIHBoYXNlOiBQaGFzZXIuTWF0aC5GbG9hdEJldHdlZW4oMCwgTWF0aC5QSSAqIDIpLFxuICAgICAgfSk7XG4gICAgfVxuXG4gICAgLy8gQ29udmV5b3IgZ2xhc3Mgc2xpZGUgJiBtaWNyb3Njb3BlIHJldGljbGUgZ3JhcGhpY3NcbiAgICB0aGlzLnN0YWdlR2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCg0KTtcbiAgICB0aGlzLnZmeEdmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoMjApO1xuXG4gICAgLy8gTGl2ZSBhbmltYXRlZCBzcGVjaW1lbiBwYXJhZGUgYmVoaW5kIHRpdGxlIHNjcmVlblxuICAgIHRoaXMuY3JlYXRlVGl0bGVGbG9hdGVycygpO1xuXG4gICAgLy8gTWFzY290IG1pY3JvYmUgKHR1Y2tlZCBvZmYgYm90dG9tLXJpZ2h0IHVudGlsIGNlbGVicmF0aW5nISlcbiAgICB0aGlzLm1hc2NvdFNwcml0ZSA9IHRoaXMuYWRkXG4gICAgICAuaW1hZ2UodGhpcy5zY2FsZS53aWR0aCAtIDExMCwgdGhpcy5zY2FsZS5oZWlnaHQgKyAxNjAsICdtYXNjb3RfbWljcm9iZScpXG4gICAgICAuc2V0RGVwdGgoMzApXG4gICAgICAuc2V0U2NhbGUoMC4zMilcbiAgICAgIC5zZXRWaXNpYmxlKGZhbHNlKTtcblxuICAgIC8vIFJvYm90aWMgcGlwZXR0ZSBzcHJpdGVzIChzaG93biB3aGVuIG93bmVkKVxuICAgIHRoaXMucGlwZXR0ZVNwcml0ZXMuY2xlYXIoKTtcbiAgICBmb3IgKGNvbnN0IHVwIG9mIFBJUEVUVEVfVVBHUkFERVMpIHtcbiAgICAgIGNvbnN0IHAgPSB0aGlzLmFkZFxuICAgICAgICAuaW1hZ2UoMCwgMCwgJ3JvYm90aWNfcGlwZXR0ZScpXG4gICAgICAgIC5zZXREZXB0aCgxNilcbiAgICAgICAgLnNldE9yaWdpbigwLjUsIDAuODUpXG4gICAgICAgIC5zZXRWaXNpYmxlKGZhbHNlKTtcbiAgICAgIHRoaXMucGlwZXR0ZVNwcml0ZXMuc2V0KHVwLmlkLCBwKTtcbiAgICB9XG5cbiAgICAvLyBMYXlvdXQgJiByZXNpemUgbGlzdGVuZXJcbiAgICB0aGlzLmxheW91dFNjZW5lKCk7XG4gICAgdGhpcy5ib3VuZFJlc2l6ZSA9ICgpID0+IHRoaXMubGF5b3V0U2NlbmUoKTtcbiAgICB0aGlzLnNjYWxlLm9uKCdyZXNpemUnLCB0aGlzLmJvdW5kUmVzaXplKTtcblxuICAgIC8vIEtleWJvYXJkIHNob3J0Y3V0c1xuICAgIHRoaXMuYm91bmRLZXlEb3duID0gKGV2OiBLZXlib2FyZEV2ZW50KSA9PiB0aGlzLmhhbmRsZUtleURvd24oZXYpO1xuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgdGhpcy5ib3VuZEtleURvd24pO1xuXG4gICAgLy8gRHJhZyBldmVudHMgb24gUGhhc2VyIGlucHV0XG4gICAgdGhpcy5pbnB1dC5vbignZHJhZ3N0YXJ0JywgKF9wb2ludGVyOiBQaGFzZXIuSW5wdXQuUG9pbnRlciwgZ2FtZU9iamVjdDogUGhhc2VyLkdhbWVPYmplY3RzLkdhbWVPYmplY3QpID0+IHtcbiAgICAgIGlmIChnYW1lT2JqZWN0ICE9PSB0aGlzLmFjdGl2ZVNwcml0ZSB8fCB0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMuaXNUcmFuc2l0aW9uaW5nKSByZXR1cm47XG4gICAgICB0aGlzLmlzRHJhZ2dpbmcgPSB0cnVlO1xuICAgICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdjbGljaycpO1xuICAgICAgdGhpcy50d2VlbnMua2lsbFR3ZWVuc09mKHRoaXMuYWN0aXZlU3ByaXRlKTtcbiAgICAgIHRoaXMuYWN0aXZlU3ByaXRlLnNldFNjYWxlKHRoaXMuYWN0aXZlQmFzZVNjYWxlICogMS4wOCk7XG4gICAgfSk7XG5cbiAgICBjb25zdCBnZXRDbGllbnRQb3MgPSAocG9pbnRlcjogUGhhc2VyLklucHV0LlBvaW50ZXIpOiB7IHg6IG51bWJlcjsgeTogbnVtYmVyIH0gPT4ge1xuICAgICAgY29uc3QgZXYgPSBwb2ludGVyLmV2ZW50IGFzIE1vdXNlRXZlbnQgfCBUb3VjaEV2ZW50O1xuICAgICAgaWYgKCdjaGFuZ2VkVG91Y2hlcycgaW4gZXYgJiYgZXYuY2hhbmdlZFRvdWNoZXMubGVuZ3RoID4gMCkge1xuICAgICAgICByZXR1cm4geyB4OiBldi5jaGFuZ2VkVG91Y2hlc1swXS5jbGllbnRYLCB5OiBldi5jaGFuZ2VkVG91Y2hlc1swXS5jbGllbnRZIH07XG4gICAgICB9XG4gICAgICBpZiAoJ2NsaWVudFgnIGluIGV2KSB7XG4gICAgICAgIHJldHVybiB7IHg6IGV2LmNsaWVudFgsIHk6IGV2LmNsaWVudFkgfTtcbiAgICAgIH1cbiAgICAgIHJldHVybiB7IHg6IHBvaW50ZXIueCwgeTogcG9pbnRlci55IH07XG4gICAgfTtcblxuICAgIHRoaXMuaW5wdXQub24oXG4gICAgICAnZHJhZycsXG4gICAgICAocG9pbnRlcjogUGhhc2VyLklucHV0LlBvaW50ZXIsIGdhbWVPYmplY3Q6IFBoYXNlci5HYW1lT2JqZWN0cy5HYW1lT2JqZWN0LCBkcmFnWDogbnVtYmVyLCBkcmFnWTogbnVtYmVyKSA9PiB7XG4gICAgICAgIGlmIChnYW1lT2JqZWN0ICE9PSB0aGlzLmFjdGl2ZVNwcml0ZSB8fCAhdGhpcy5pc0RyYWdnaW5nKSByZXR1cm47XG4gICAgICAgIHRoaXMuYWN0aXZlU3ByaXRlLnNldFBvc2l0aW9uKGRyYWdYLCBkcmFnWSk7XG4gICAgICAgIGNvbnN0IHBvcyA9IGdldENsaWVudFBvcyhwb2ludGVyKTtcbiAgICAgICAgY29uc3QgdHJheSA9IHRoaXMudWkuaGl0VGVzdFRyYXkocG9zLngsIHBvcy55KTtcbiAgICAgICAgaWYgKHRyYXkgIT09IHRoaXMuaG92ZXJlZERyYWdUcmF5KSB7XG4gICAgICAgICAgdGhpcy5ob3ZlcmVkRHJhZ1RyYXkgPSB0cmF5O1xuICAgICAgICAgIHRoaXMudWkuaGlnaGxpZ2h0RHJhZ1RyYXkodHJheSk7XG4gICAgICAgIH1cbiAgICAgIH0sXG4gICAgKTtcblxuICAgIHRoaXMuaW5wdXQub24oJ2RyYWdlbmQnLCAocG9pbnRlcjogUGhhc2VyLklucHV0LlBvaW50ZXIsIGdhbWVPYmplY3Q6IFBoYXNlci5HYW1lT2JqZWN0cy5HYW1lT2JqZWN0KSA9PiB7XG4gICAgICBpZiAoZ2FtZU9iamVjdCAhPT0gdGhpcy5hY3RpdmVTcHJpdGUgfHwgIXRoaXMuaXNEcmFnZ2luZykgcmV0dXJuO1xuICAgICAgdGhpcy5pc0RyYWdnaW5nID0gZmFsc2U7XG4gICAgICBjb25zdCBwb3MgPSBnZXRDbGllbnRQb3MocG9pbnRlcik7XG4gICAgICBjb25zdCB0cmF5ID0gdGhpcy51aS5oaXRUZXN0VHJheShwb3MueCwgcG9zLnkpO1xuICAgICAgdGhpcy5ob3ZlcmVkRHJhZ1RyYXkgPSBudWxsO1xuICAgICAgdGhpcy51aS5oaWdobGlnaHREcmFnVHJheShudWxsKTtcblxuICAgICAgaWYgKHRyYXkpIHtcbiAgICAgICAgdGhpcy5zb3J0SW50b1RyYXkodHJheSk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICAvLyBTbmFwIGdlbnRseSBiYWNrIHRvIG1pY3Jvc2NvcGUgcmV0aWNsZVxuICAgICAgICB0aGlzLnR3ZWVucy5hZGQoe1xuICAgICAgICAgIHRhcmdldHM6IHRoaXMuYWN0aXZlU3ByaXRlLFxuICAgICAgICAgIHg6IHRoaXMuc3RhZ2VYLFxuICAgICAgICAgIHk6IHRoaXMuc3RhZ2VZLFxuICAgICAgICAgIHNjYWxlOiB0aGlzLmFjdGl2ZUJhc2VTY2FsZSxcbiAgICAgICAgICBkdXJhdGlvbjogMjIwLFxuICAgICAgICAgIGVhc2U6ICdCYWNrLmVhc2VPdXQnLFxuICAgICAgICB9KTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIHRoaXMuZXZlbnRzLm9uY2UoJ3NodXRkb3duJywgKCkgPT4ge1xuICAgICAgdGhpcy5zY2FsZS5vZmYoJ3Jlc2l6ZScsIHRoaXMuYm91bmRSZXNpemUpO1xuICAgICAgd2luZG93LnJlbW92ZUV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCB0aGlzLmJvdW5kS2V5RG93bik7XG4gICAgICB0aGlzLmNsZWFyQXV0b1Rlc3RUaW1lcnMoKTtcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgY3JlYXRlVGl0bGVGbG9hdGVycygpOiB2b2lkIHtcbiAgICB0aGlzLnRpdGxlRmxvYXRlcnMgPSBbXTtcbiAgICBjb25zdCBrZXlzID0gWydzcGVjX21pbWl2aXJ1cycsICdzcGVjX2JhY3Rlcml1bScsICdzcGVjX3Zpcm9pZCcsICdzcGVjX3BoYWdlJywgJ3NwZWNfcGFuZG9yYXZpcnVzJywgJ3NwZWNfbWFnbmV0byddO1xuICAgIGNvbnN0IHcgPSB0aGlzLnNjYWxlLndpZHRoO1xuICAgIGNvbnN0IGggPSB0aGlzLnNjYWxlLmhlaWdodDtcbiAgICBrZXlzLmZvckVhY2goKGtleSwgaWR4KSA9PiB7XG4gICAgICBjb25zdCBhbmdsZSA9IChpZHggLyBrZXlzLmxlbmd0aCkgKiBNYXRoLlBJICogMjtcbiAgICAgIGNvbnN0IHJ4ID0gTWF0aC5taW4odyAqIDAuMzYsIDQyMCk7XG4gICAgICBjb25zdCByeSA9IE1hdGgubWluKGggKiAwLjM0LCAyNDApO1xuICAgICAgY29uc3Qgc3AgPSB0aGlzLmFkZFxuICAgICAgICAuaW1hZ2UodyAqIDAuNSArIE1hdGguY29zKGFuZ2xlKSAqIHJ4LCBoICogMC41ICsgTWF0aC5zaW4oYW5nbGUpICogcnksIGtleSlcbiAgICAgICAgLnNldERlcHRoKDYpXG4gICAgICAgIC5zZXRTY2FsZSgwLjMyKVxuICAgICAgICAuc2V0QWxwaGEoMC44OCk7XG4gICAgICBzcC5zZXREYXRhKCdvcmJpdEFuZ2xlJywgYW5nbGUpO1xuICAgICAgc3Auc2V0RGF0YSgnb3JiaXRTcGVlZCcsIDAuMTQgKyAoaWR4ICUgMykgKiAwLjA0KTtcbiAgICAgIHRoaXMudGl0bGVGbG9hdGVycy5wdXNoKHNwKTtcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgbGF5b3V0U2NlbmUoKTogdm9pZCB7XG4gICAgY29uc3QgdyA9IHRoaXMuc2NhbGUud2lkdGg7XG4gICAgY29uc3QgaCA9IHRoaXMuc2NhbGUuaGVpZ2h0O1xuXG4gICAgLy8gQ292ZXItc2NhbGUgYmFja2dyb3VuZFxuICAgIGlmICh0aGlzLmJnSW1hZ2UpIHtcbiAgICAgIGNvbnN0IHNjYWxlWCA9IHcgLyB0aGlzLmJnSW1hZ2Uud2lkdGg7XG4gICAgICBjb25zdCBzY2FsZVkgPSBoIC8gdGhpcy5iZ0ltYWdlLmhlaWdodDtcbiAgICAgIGNvbnN0IGNvdmVyID0gTWF0aC5tYXgoc2NhbGVYLCBzY2FsZVkpO1xuICAgICAgdGhpcy5iZ0ltYWdlLnNldFBvc2l0aW9uKHcgKiAwLjUsIGggKiAwLjUpLnNldFNjYWxlKGNvdmVyKTtcbiAgICB9XG5cbiAgICAvLyBQb3NpdGlvbiBjZW50cmFsIG1pY3Jvc2NvcGUgc3RhZ2Ugc2xpZ2h0bHkgYWJvdmUgYm90dG9tIHNwZWN0cnVtIGRvY2tcbiAgICB0aGlzLnN0YWdlWCA9IHcgKiAwLjU7XG4gICAgdGhpcy5zdGFnZVkgPSBoIDwgNDYwID8gaCAqIDAuNDQgOiBoICogMC40NTtcbiAgICB0aGlzLnJldGljbGVSYWRpdXMgPSBNYXRoLm1heCg2NiwgTWF0aC5taW4oMTE4LCBNYXRoLm1pbih3ICogMC4xNCwgaCAqIDAuMTc1KSkpO1xuXG4gICAgdGhpcy5kcmF3U3RhZ2VHcmFwaGljcygpO1xuXG4gICAgaWYgKHRoaXMuYWN0aXZlU3ByaXRlICYmICF0aGlzLmlzRHJhZ2dpbmcgJiYgIXRoaXMuaXNUcmFuc2l0aW9uaW5nKSB7XG4gICAgICB0aGlzLmFjdGl2ZVNwcml0ZS5zZXRQb3NpdGlvbih0aGlzLnN0YWdlWCwgdGhpcy5zdGFnZVkpO1xuICAgICAgaWYgKHRoaXMuYWN0aXZlU3BlY2ltZW4pIHtcbiAgICAgICAgdGhpcy5hY3RpdmVCYXNlU2NhbGUgPSB0aGlzLmNvbXB1dGVTcGVjaW1lblNjYWxlKHRoaXMuYWN0aXZlU3BlY2ltZW4pO1xuICAgICAgICB0aGlzLmFjdGl2ZVNwcml0ZS5zZXRTY2FsZSh0aGlzLmFjdGl2ZUJhc2VTY2FsZSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgaWYgKHRoaXMubmV4dFByZXZpZXdTcHJpdGUpIHtcbiAgICAgIHRoaXMubmV4dFByZXZpZXdTcHJpdGUuc2V0UG9zaXRpb24odGhpcy5zdGFnZVggLSB0aGlzLnJldGljbGVSYWRpdXMgKiAxLjg1LCB0aGlzLnN0YWdlWSk7XG4gICAgfVxuXG4gICAgdGhpcy5sYXlvdXRQaXBldHRlcygpO1xuXG4gICAgaWYgKHRoaXMubWFzY290U3ByaXRlICYmICF0aGlzLm1hc2NvdFNwcml0ZS52aXNpYmxlKSB7XG4gICAgICB0aGlzLm1hc2NvdFNwcml0ZS5zZXRQb3NpdGlvbih3IC0gMTEwLCBoICsgMTYwKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGRyYXdTdGFnZUdyYXBoaWNzKCk6IHZvaWQge1xuICAgIGNvbnN0IGcgPSB0aGlzLnN0YWdlR2Z4O1xuICAgIGcuY2xlYXIoKTtcbiAgICBpZiAodGhpcy5zY3JlZW4gPT09ICd0aXRsZScpIHJldHVybjtcblxuICAgIGNvbnN0IHIgPSB0aGlzLnJldGljbGVSYWRpdXM7XG4gICAgY29uc3QgdyA9IHRoaXMuc2NhbGUud2lkdGg7XG5cbiAgICAvLyBTdWJ0bGUgZ2xhc3Mgc2xpZGUgY29udmV5b3IgdHJhY2sgYWNyb3NzIGNlbnRlclxuICAgIGNvbnN0IHRyYWNrSCA9IHIgKiAxLjM4O1xuICAgIGcuZmlsbFN0eWxlKDB4ZmZmZmZmLCAwLjM0KTtcbiAgICBnLmZpbGxSb3VuZGVkUmVjdCh3ICogMC4xOCwgdGhpcy5zdGFnZVkgLSB0cmFja0ggKiAwLjUsIHcgKiAwLjY0LCB0cmFja0gsIDI0KTtcbiAgICBnLmxpbmVTdHlsZSgyLCAweDJhN2Q4MCwgMC4yOCk7XG4gICAgZy5zdHJva2VSb3VuZGVkUmVjdCh3ICogMC4xOCwgdGhpcy5zdGFnZVkgLSB0cmFja0ggKiAwLjUsIHcgKiAwLjY0LCB0cmFja0gsIDI0KTtcblxuICAgIC8vIFN1YnRsZSBjb252ZXlvciBjaGV2cm9uIHRpY2tzIHBvaW50aW5nIHRvd2FyZCBpbnNwZWN0aW9uIHN0YWdlXG4gICAgZy5saW5lU3R5bGUoMiwgMHgxZDhhOGEsIDAuMjIpO1xuICAgIGZvciAobGV0IGkgPSAtMzsgaSA8PSAtMjsgaSsrKSB7XG4gICAgICBjb25zdCBjeCA9IHRoaXMuc3RhZ2VYICsgaSAqIChyICogMC42NSk7XG4gICAgICBnLmJlZ2luUGF0aCgpO1xuICAgICAgZy5tb3ZlVG8oY3ggLSA4LCB0aGlzLnN0YWdlWSAtIDEyKTtcbiAgICAgIGcubGluZVRvKGN4ICsgNCwgdGhpcy5zdGFnZVkpO1xuICAgICAgZy5saW5lVG8oY3ggLSA4LCB0aGlzLnN0YWdlWSArIDEyKTtcbiAgICAgIGcuc3Ryb2tlUGF0aCgpO1xuICAgIH1cblxuICAgIC8vIElsbHVtaW5hdGVkIGNlbnRyYWwgaW5zcGVjdGlvbiBwZXRyaSByZXRpY2xlXG4gICAgZy5maWxsU3R5bGUoMHhmZmZlZjcsIDAuNzIpO1xuICAgIGcuZmlsbENpcmNsZSh0aGlzLnN0YWdlWCwgdGhpcy5zdGFnZVksIHIpO1xuICAgIGcubGluZVN0eWxlKDQsIDB4MWQ4YThhLCAwLjU1KTtcbiAgICBnLnN0cm9rZUNpcmNsZSh0aGlzLnN0YWdlWCwgdGhpcy5zdGFnZVksIHIpO1xuICAgIGcubGluZVN0eWxlKDEuNSwgMHgxNjNiNDIsIDAuMjIpO1xuICAgIGcuc3Ryb2tlQ2lyY2xlKHRoaXMuc3RhZ2VYLCB0aGlzLnN0YWdlWSwgciArIDEwKTtcblxuICAgIC8vIE9wdGljYWwgY3Jvc3NoYWlyIHRpY2tzXG4gICAgZy5saW5lU3R5bGUoMS41LCAweDFkOGE4YSwgMC4zNSk7XG4gICAgY29uc3QgdGlja0luID0gciAtIDEyO1xuICAgIGNvbnN0IHRpY2tPdXQgPSByICsgMTQ7XG4gICAgZm9yIChsZXQgYSA9IDA7IGEgPCA0OyBhKyspIHtcbiAgICAgIGNvbnN0IGFuZyA9IChhICogTWF0aC5QSSkgLyAyO1xuICAgICAgZy5iZWdpblBhdGgoKTtcbiAgICAgIGcubW92ZVRvKHRoaXMuc3RhZ2VYICsgTWF0aC5jb3MoYW5nKSAqIHRpY2tJbiwgdGhpcy5zdGFnZVkgKyBNYXRoLnNpbihhbmcpICogdGlja0luKTtcbiAgICAgIGcubGluZVRvKHRoaXMuc3RhZ2VYICsgTWF0aC5jb3MoYW5nKSAqIHRpY2tPdXQsIHRoaXMuc3RhZ2VZICsgTWF0aC5zaW4oYW5nKSAqIHRpY2tPdXQpO1xuICAgICAgZy5zdHJva2VQYXRoKCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBsYXlvdXRQaXBldHRlcygpOiB2b2lkIHtcbiAgICBjb25zdCBkaXN0ID0gdGhpcy5yZXRpY2xlUmFkaXVzICsgMzQ7XG4gICAgY29uc3Qgc2NhbGUgPSBNYXRoLm1heCgwLjI0LCBNYXRoLm1pbigwLjM4LCB0aGlzLnJldGljbGVSYWRpdXMgLyAyODApKTtcbiAgICBmb3IgKGNvbnN0IHVwIG9mIFBJUEVUVEVfVVBHUkFERVMpIHtcbiAgICAgIGNvbnN0IHNwID0gdGhpcy5waXBldHRlU3ByaXRlcy5nZXQodXAuaWQpO1xuICAgICAgaWYgKCFzcCkgY29udGludWU7XG4gICAgICBjb25zdCBvd25lZCA9IHRoaXMub3duZWRQaXBldHRlcy5oYXModXAuaWQpICYmIHRoaXMuc2NyZWVuICE9PSAndGl0bGUnO1xuICAgICAgc3Auc2V0VmlzaWJsZShvd25lZCk7XG4gICAgICBjb25zdCBweCA9IHRoaXMuc3RhZ2VYICsgTWF0aC5jb3ModXAubW91bnRBbmdsZSkgKiBkaXN0O1xuICAgICAgY29uc3QgcHkgPSB0aGlzLnN0YWdlWSArIE1hdGguc2luKHVwLm1vdW50QW5nbGUpICogZGlzdDtcbiAgICAgIHNwLnNldFBvc2l0aW9uKHB4LCBweSk7XG4gICAgICBzcC5zZXRTY2FsZShzY2FsZSk7XG4gICAgICAvLyBQb2ludCBub3p6bGUgaW53YXJkIHRvd2FyZCBzdGFnZSBjZW50ZXJcbiAgICAgIHNwLnNldFJvdGF0aW9uKHVwLm1vdW50QW5nbGUgLSBNYXRoLlBJICogMC41KTtcbiAgICAgIHNwLnNldERhdGEoJ2hvbWVYJywgcHgpO1xuICAgICAgc3Auc2V0RGF0YSgnaG9tZVknLCBweSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBjb21wdXRlU3BlY2ltZW5TY2FsZShzcGVjaW1lbjogU3BlY2ltZW5EZWYpOiBudW1iZXIge1xuICAgIGNvbnN0IHRhcmdldFB4ID0gTWF0aC5taW4oc3BlY2ltZW4uZGlzcGxheVNpemUsIHRoaXMucmV0aWNsZVJhZGl1cyAqIDEuNDgpO1xuICAgIHJldHVybiB0YXJnZXRQeCAvIE1hdGgubWF4KDEyMCwgc3BlY2ltZW4uYm9keUhlaWdodFB4KTtcbiAgfVxuXG4gIHN0YXJ0TGFiKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3RpdGxlJykgcmV0dXJuO1xuICAgIHRoaXMuYXVkaW8uaW5pdEFuZFVubG9jaygpO1xuICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnY2xpY2snKTtcblxuICAgIC8vIEZhZGUgb3V0IHRpdGxlIGZsb2F0ZXJzXG4gICAgZm9yIChjb25zdCBmbCBvZiB0aGlzLnRpdGxlRmxvYXRlcnMpIHtcbiAgICAgIHRoaXMudHdlZW5zLmFkZCh7XG4gICAgICAgIHRhcmdldHM6IGZsLFxuICAgICAgICBhbHBoYTogMCxcbiAgICAgICAgc2NhbGU6IDAuMSxcbiAgICAgICAgZHVyYXRpb246IDI2MCxcbiAgICAgICAgb25Db21wbGV0ZTogKCkgPT4gZmwuZGVzdHJveSgpLFxuICAgICAgfSk7XG4gICAgfVxuICAgIHRoaXMudGl0bGVGbG9hdGVycyA9IFtdO1xuXG4gICAgdGhpcy5zY3JlZW4gPSAncGxheWluZyc7XG4gICAgdGhpcy51aS5zaG93UGxheWluZ1VJKCk7XG4gICAgdGhpcy51aS5zZXRNdXRlTGFiZWwodGhpcy5hdWRpby5pc011dGVkKCkpO1xuICAgIHRoaXMuZHJhd1N0YWdlR3JhcGhpY3MoKTtcbiAgICB0aGlzLmxheW91dFBpcGV0dGVzKCk7XG4gICAgdGhpcy5zdGFydFJvdW5kKHRoaXMucm91bmQpO1xuICB9XG5cbiAgcHJpdmF0ZSBzdGFydFJvdW5kKHJvdW5kTnVtOiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLnJvdW5kID0gcm91bmROdW07XG4gICAgdGhpcy5yb3VuZFF1ZXVlID0gYnVpbGRSb3VuZFF1ZXVlKHJvdW5kTnVtKTtcbiAgICB0aGlzLnNwZWNpbWVuSW5kZXggPSAwO1xuICAgIHRoaXMucmFyZXNJblJvdW5kID0gMDtcbiAgICB0aGlzLmRpc3J1cHRlZFRyYXkgPSBudWxsO1xuICAgIHRoaXMudWkudXBkYXRlRGlzcnVwdGVkVHJheShudWxsKTtcbiAgICB0aGlzLnNjcmVlbiA9ICdwbGF5aW5nJztcbiAgICB0aGlzLnNwYXduQ3VycmVudFNwZWNpbWVuKCk7XG4gIH1cblxuICBwcml2YXRlIHNwYXduQ3VycmVudFNwZWNpbWVuKCk6IHZvaWQge1xuICAgIHRoaXMuY2xlYXJBdXRvVGVzdFRpbWVycygpO1xuICAgIHRoaXMucmV2ZWFsZWRUcmFpdHMuY2xlYXIoKTtcbiAgICB0aGlzLmlzVHJhbnNpdGlvbmluZyA9IGZhbHNlO1xuICAgIHRoaXMuaXNEcmFnZ2luZyA9IGZhbHNlO1xuXG4gICAgaWYgKHRoaXMuYWN0aXZlU3ByaXRlKSB7XG4gICAgICB0aGlzLmFjdGl2ZVNwcml0ZS5kZXN0cm95KCk7XG4gICAgICB0aGlzLmFjdGl2ZVNwcml0ZSA9IG51bGw7XG4gICAgfVxuICAgIGlmICh0aGlzLm5leHRQcmV2aWV3U3ByaXRlKSB7XG4gICAgICB0aGlzLm5leHRQcmV2aWV3U3ByaXRlLmRlc3Ryb3koKTtcbiAgICAgIHRoaXMubmV4dFByZXZpZXdTcHJpdGUgPSBudWxsO1xuICAgIH1cblxuICAgIGNvbnN0IHNwZWNpbWVuID0gdGhpcy5yb3VuZFF1ZXVlW3RoaXMuc3BlY2ltZW5JbmRleF07XG4gICAgaWYgKCFzcGVjaW1lbikge1xuICAgICAgdGhpcy5jb21wbGV0ZVJvdW5kKCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHRoaXMuYWN0aXZlU3BlY2ltZW4gPSBzcGVjaW1lbjtcblxuICAgIC8vIE5leHQtdXAgc3VidGxlIHByZXZpZXcgb24gbGVmdCBjb252ZXlvciByYWlsXG4gICAgY29uc3QgbmV4dFNwZWMgPSB0aGlzLnJvdW5kUXVldWVbdGhpcy5zcGVjaW1lbkluZGV4ICsgMV07XG4gICAgaWYgKG5leHRTcGVjKSB7XG4gICAgICBjb25zdCBwcmV2aWV3U2NhbGUgPSB0aGlzLmNvbXB1dGVTcGVjaW1lblNjYWxlKG5leHRTcGVjKSAqIDAuNDU7XG4gICAgICB0aGlzLm5leHRQcmV2aWV3U3ByaXRlID0gdGhpcy5hZGRcbiAgICAgICAgLmltYWdlKHRoaXMuc3RhZ2VYIC0gdGhpcy5yZXRpY2xlUmFkaXVzICogMS44NSwgdGhpcy5zdGFnZVksIG5leHRTcGVjLnRleHR1cmVLZXkpXG4gICAgICAgIC5zZXREZXB0aCg4KVxuICAgICAgICAuc2V0U2NhbGUocHJldmlld1NjYWxlKVxuICAgICAgICAuc2V0QWxwaGEoMC41NSk7XG4gICAgfVxuXG4gICAgLy8gQWN0aXZlIHNwZWNpbWVuIGFycml2ZXMgZ2VudGx5IGZyb20gdGhlIGxlZnQgcmFpbCBvbnRvIHRoZSBpbnNwZWN0aW9uIHJldGljbGVcbiAgICB0aGlzLmFjdGl2ZUJhc2VTY2FsZSA9IHRoaXMuY29tcHV0ZVNwZWNpbWVuU2NhbGUoc3BlY2ltZW4pO1xuICAgIGNvbnN0IHN0YXJ0WCA9IHRoaXMuc3RhZ2VYIC0gdGhpcy5yZXRpY2xlUmFkaXVzICogMS41O1xuICAgIHRoaXMuYWN0aXZlU3ByaXRlID0gdGhpcy5hZGRcbiAgICAgIC5pbWFnZShzdGFydFgsIHRoaXMuc3RhZ2VZLCBzcGVjaW1lbi50ZXh0dXJlS2V5KVxuICAgICAgLnNldERlcHRoKDEyKVxuICAgICAgLnNldFNjYWxlKHRoaXMuYWN0aXZlQmFzZVNjYWxlICogMC43MilcbiAgICAgIC5zZXRBbHBoYSgwLjMpXG4gICAgICAuc2V0SW50ZXJhY3RpdmUoeyB1c2VIYW5kQ3Vyc29yOiB0cnVlLCBkcmFnZ2FibGU6IHRydWUgfSk7XG5cbiAgICB0aGlzLmlucHV0LnNldERyYWdnYWJsZSh0aGlzLmFjdGl2ZVNwcml0ZSk7XG5cbiAgICB0aGlzLnR3ZWVucy5hZGQoe1xuICAgICAgdGFyZ2V0czogdGhpcy5hY3RpdmVTcHJpdGUsXG4gICAgICB4OiB0aGlzLnN0YWdlWCxcbiAgICAgIHNjYWxlOiB0aGlzLmFjdGl2ZUJhc2VTY2FsZSxcbiAgICAgIGFscGhhOiAxLFxuICAgICAgZHVyYXRpb246IDM4MCxcbiAgICAgIGVhc2U6ICdDdWJpYy5lYXNlT3V0JyxcbiAgICB9KTtcblxuICAgIHRoaXMudWkudXBkYXRlSHVkKFxuICAgICAgdGhpcy5yb3VuZCxcbiAgICAgIHRoaXMuc3BlY2ltZW5JbmRleCxcbiAgICAgIHRoaXMucm91bmRRdWV1ZS5sZW5ndGgsXG4gICAgICB0aGlzLnJwLFxuICAgICAgdGhpcy5kaXNjb3ZlcmVkSWRzLnNpemUsXG4gICAgKTtcbiAgICB0aGlzLnVpLnVwZGF0ZVNwZWNpbWVuUGFuZWwoXG4gICAgICBzcGVjaW1lbixcbiAgICAgIHRoaXMudG90YWxTb3J0ZWQgKyAxLFxuICAgICAgdGhpcy5yZXZlYWxlZFRyYWl0cyxcbiAgICAgIHRoaXMub3duZWRQaXBldHRlcyxcbiAgICApO1xuXG4gICAgLy8gUXVldWUgYXV0b21hdGVkIHJvYm90aWMgcGlwZXR0ZXMgZm9yIGFueSBvd25lZCB1cGdyYWRlc1xuICAgIGxldCBkZWxheU1zID0gNDYwO1xuICAgIGZvciAoY29uc3QgdXAgb2YgUElQRVRURV9VUEdSQURFUykge1xuICAgICAgaWYgKHRoaXMub3duZWRQaXBldHRlcy5oYXModXAuaWQpKSB7XG4gICAgICAgIGNvbnN0IHRyYWl0SWQgPSB1cC5pZDtcbiAgICAgICAgY29uc3QgZXYgPSB0aGlzLnRpbWUuZGVsYXllZENhbGwoZGVsYXlNcywgKCkgPT4ge1xuICAgICAgICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnICYmIHRoaXMuYWN0aXZlU3BlY2ltZW4gPT09IHNwZWNpbWVuICYmICF0aGlzLnJldmVhbGVkVHJhaXRzLmhhcyh0cmFpdElkKSkge1xuICAgICAgICAgICAgdGhpcy5ydW5EaWFnbm9zdGljVGVzdCh0cmFpdElkLCB0cnVlKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0pO1xuICAgICAgICB0aGlzLmF1dG9UZXN0RXZlbnRzLnB1c2goZXYpO1xuICAgICAgICBkZWxheU1zICs9IDM4MDtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBydW5EaWFnbm9zdGljVGVzdCh0cmFpdDogVHJhaXRJZCwgZnJvbVJvYm90ID0gZmFsc2UpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCAhdGhpcy5hY3RpdmVTcGVjaW1lbiB8fCB0aGlzLmlzVHJhbnNpdGlvbmluZykgcmV0dXJuO1xuXG4gICAgY29uc3QgYWxyZWFkeVJldmVhbGVkID0gdGhpcy5yZXZlYWxlZFRyYWl0cy5oYXModHJhaXQpO1xuICAgIHRoaXMucmV2ZWFsZWRUcmFpdHMuYWRkKHRyYWl0KTtcblxuICAgIC8vIFNvdW5kICYgVkZYXG4gICAgaWYgKHRyYWl0ID09PSAnc2hlbGwnKSB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ3NjYW4nKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdwaXBldHRlJyk7XG4gICAgfVxuXG4gICAgY29uc3QgdGVzdERlZiA9IERJQUdOT1NUSUNfVEVTVFMuZmluZCgodCkgPT4gdC5pZCA9PT0gdHJhaXQpO1xuICAgIGNvbnN0IGNvbG9yID0gdGVzdERlZj8uY29sb3JOdW0gPz8gMHgxZDhhOGE7XG5cbiAgICAvLyBBbmltYXRlIHJvYm90aWMgcGlwZXR0ZSBkaXAgaWYgb3duZWQvYXV0b1xuICAgIGlmIChmcm9tUm9ib3QpIHtcbiAgICAgIGNvbnN0IHBpcCA9IHRoaXMucGlwZXR0ZVNwcml0ZXMuZ2V0KHRyYWl0KTtcbiAgICAgIGlmIChwaXApIHtcbiAgICAgICAgY29uc3QgaHggPSAocGlwLmdldERhdGEoJ2hvbWVYJykgYXMgbnVtYmVyKSA/PyBwaXAueDtcbiAgICAgICAgY29uc3QgaHkgPSAocGlwLmdldERhdGEoJ2hvbWVZJykgYXMgbnVtYmVyKSA/PyBwaXAueTtcbiAgICAgICAgdGhpcy50d2VlbnMuYWRkKHtcbiAgICAgICAgICB0YXJnZXRzOiBwaXAsXG4gICAgICAgICAgeDogUGhhc2VyLk1hdGguTGluZWFyKGh4LCB0aGlzLnN0YWdlWCwgMC4zNCksXG4gICAgICAgICAgeTogUGhhc2VyLk1hdGguTGluZWFyKGh5LCB0aGlzLnN0YWdlWSwgMC4zNCksXG4gICAgICAgICAgZHVyYXRpb246IDE0MCxcbiAgICAgICAgICB5b3lvOiB0cnVlLFxuICAgICAgICAgIGVhc2U6ICdTaW5lLmVhc2VJbk91dCcsXG4gICAgICAgIH0pO1xuICAgICAgfVxuICAgIH1cblxuICAgIHRoaXMucGxheURpYWdub3N0aWNWZngodHJhaXQsIGNvbG9yLCB0aGlzLmFjdGl2ZVNwZWNpbWVuLnRyYWl0c1t0cmFpdF0udG9uZSk7XG5cbiAgICBpZiAoIWFscmVhZHlSZXZlYWxlZCAmJiB0aGlzLmFjdGl2ZVNwcml0ZSkge1xuICAgICAgdGhpcy50d2VlbnMuYWRkKHtcbiAgICAgICAgdGFyZ2V0czogdGhpcy5hY3RpdmVTcHJpdGUsXG4gICAgICAgIHNjYWxlOiB0aGlzLmFjdGl2ZUJhc2VTY2FsZSAqIDEuMSxcbiAgICAgICAgZHVyYXRpb246IDEyMCxcbiAgICAgICAgeW95bzogdHJ1ZSxcbiAgICAgICAgZWFzZTogJ1NpbmUuZWFzZU91dCcsXG4gICAgICB9KTtcbiAgICB9XG5cbiAgICB0aGlzLnVpLnVwZGF0ZVNwZWNpbWVuUGFuZWwoXG4gICAgICB0aGlzLmFjdGl2ZVNwZWNpbWVuLFxuICAgICAgdGhpcy50b3RhbFNvcnRlZCArIDEsXG4gICAgICB0aGlzLnJldmVhbGVkVHJhaXRzLFxuICAgICAgdGhpcy5vd25lZFBpcGV0dGVzLFxuICAgICk7XG4gIH1cblxuICBwcml2YXRlIHBsYXlEaWFnbm9zdGljVmZ4KHRyYWl0OiBUcmFpdElkLCBjb2xvcjogbnVtYmVyLCB0b25lOiAncG9zJyB8ICdtaWQnIHwgJ25lZycpOiB2b2lkIHtcbiAgICBjb25zdCBjeCA9IHRoaXMuc3RhZ2VYO1xuICAgIGNvbnN0IGN5ID0gdGhpcy5zdGFnZVk7XG4gICAgY29uc3QgciA9IHRoaXMucmV0aWNsZVJhZGl1cyAqIDAuODg7XG5cbiAgICBpZiAodHJhaXQgPT09ICdtZXRhYm9saXNtJyB8fCB0cmFpdCA9PT0gJ3JpYm9zb21lcycpIHtcbiAgICAgIC8vIEV4cGFuZGluZyByZWFnZW50IHN0YWluIHJpcHBsZSArIHNwYXJrbGUgZG90cyBpZiBwb3NpdGl2ZVxuICAgICAgY29uc3QgcmluZyA9IHRoaXMuYWRkLmNpcmNsZShjeCwgY3ksIDE0LCBjb2xvciwgMC4yNSkuc2V0RGVwdGgoMTgpLnNldFN0cm9rZVN0eWxlKDMsIGNvbG9yLCAwLjkpO1xuICAgICAgdGhpcy50d2VlbnMuYWRkKHtcbiAgICAgICAgdGFyZ2V0czogcmluZyxcbiAgICAgICAgc2NhbGU6IHIgLyAxNCxcbiAgICAgICAgYWxwaGE6IDAsXG4gICAgICAgIGR1cmF0aW9uOiA0MjAsXG4gICAgICAgIGVhc2U6ICdDdWJpYy5lYXNlT3V0JyxcbiAgICAgICAgb25Db21wbGV0ZTogKCkgPT4gcmluZy5kZXN0cm95KCksXG4gICAgICB9KTtcblxuICAgICAgY29uc3QgZG90Q291bnQgPSB0b25lID09PSAncG9zJyA/IDEyIDogNTtcbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgZG90Q291bnQ7IGkrKykge1xuICAgICAgICBjb25zdCBhbmcgPSAoaSAvIGRvdENvdW50KSAqIE1hdGguUEkgKiAyICsgTWF0aC5yYW5kb20oKSAqIDAuMztcbiAgICAgICAgY29uc3QgZGlzdCA9IFBoYXNlci5NYXRoLkJldHdlZW4oMTgsIE1hdGgucm91bmQociAqIDAuNzIpKTtcbiAgICAgICAgY29uc3QgZG90ID0gdGhpcy5hZGRcbiAgICAgICAgICAuY2lyY2xlKGN4ICsgTWF0aC5jb3MoYW5nKSAqIGRpc3QsIGN5ICsgTWF0aC5zaW4oYW5nKSAqIGRpc3QsIHRvbmUgPT09ICdwb3MnID8gNSA6IDMsIGNvbG9yLCAwLjkpXG4gICAgICAgICAgLnNldERlcHRoKDE5KTtcbiAgICAgICAgdGhpcy50d2VlbnMuYWRkKHtcbiAgICAgICAgICB0YXJnZXRzOiBkb3QsXG4gICAgICAgICAgc2NhbGU6IDAsXG4gICAgICAgICAgYWxwaGE6IDAsXG4gICAgICAgICAgZHVyYXRpb246IDQ2MCArIGkgKiAyMCxcbiAgICAgICAgICBlYXNlOiAnUXVhZC5lYXNlT3V0JyxcbiAgICAgICAgICBvbkNvbXBsZXRlOiAoKSA9PiBkb3QuZGVzdHJveSgpLFxuICAgICAgICB9KTtcbiAgICAgIH1cbiAgICB9IGVsc2UgaWYgKHRyYWl0ID09PSAnc2hlbGwnKSB7XG4gICAgICAvLyBPcHRpY2FsIGxhc2VyIHNjYW4gYmVhbSBzd2VlcGluZyB2ZXJ0aWNhbGx5IGFjcm9zcyByZXRpY2xlXG4gICAgICBjb25zdCBiZWFtID0gdGhpcy5hZGQucmVjdGFuZ2xlKGN4LCBjeSAtIHIgKiAwLjg1LCByICogMS43LCA1LCBjb2xvciwgMC44NSkuc2V0RGVwdGgoMTkpO1xuICAgICAgdGhpcy50d2VlbnMuYWRkKHtcbiAgICAgICAgdGFyZ2V0czogYmVhbSxcbiAgICAgICAgeTogY3kgKyByICogMC44NSxcbiAgICAgICAgYWxwaGE6IDAuMTUsXG4gICAgICAgIGR1cmF0aW9uOiAzODAsXG4gICAgICAgIGVhc2U6ICdTaW5lLmVhc2VJbk91dCcsXG4gICAgICAgIG9uQ29tcGxldGU6ICgpID0+IGJlYW0uZGVzdHJveSgpLFxuICAgICAgfSk7XG4gICAgfSBlbHNlIHtcbiAgICAgIC8vIEhvc3QgYXNzYXkgcHVsc2luZyBjb25jZW50cmljIGFyY3NcbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgMjsgaSsrKSB7XG4gICAgICAgIGNvbnN0IHJpbmcgPSB0aGlzLmFkZC5jaXJjbGUoY3gsIGN5LCAyNCArIGkgKiAyNCkuc2V0RGVwdGgoMTgpLnNldFN0cm9rZVN0eWxlKDMsIGNvbG9yLCAwLjg1KTtcbiAgICAgICAgdGhpcy50d2VlbnMuYWRkKHtcbiAgICAgICAgICB0YXJnZXRzOiByaW5nLFxuICAgICAgICAgIHNjYWxlOiAyLjEsXG4gICAgICAgICAgYWxwaGE6IDAsXG4gICAgICAgICAgZGVsYXk6IGkgKiA5MCxcbiAgICAgICAgICBkdXJhdGlvbjogNDIwLFxuICAgICAgICAgIGVhc2U6ICdTaW5lLmVhc2VPdXQnLFxuICAgICAgICAgIG9uQ29tcGxldGU6ICgpID0+IHJpbmcuZGVzdHJveSgpLFxuICAgICAgICB9KTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBzb3J0SW50b1RyYXkodHJheTogVHJheUlkKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgIXRoaXMuYWN0aXZlU3BlY2ltZW4gfHwgdGhpcy5pc1RyYW5zaXRpb25pbmcpIHJldHVybjtcblxuICAgIGlmICh0aGlzLmRpc3J1cHRlZFRyYXkgIT09IG51bGwpIHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnbXV0YXRlJyk7XG4gICAgICB0aGlzLnVpLnNob3dUb2FzdCgnRGVjb250YW1pbmF0ZSB0aGUgYmlvLWdsaXRjaGVkIHRyYXkgZmlyc3QgKDEgdGFwKSEnLCAnbXV0YXRlJywgMjYwMCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgY29uc3Qgc3BlY2ltZW4gPSB0aGlzLmFjdGl2ZVNwZWNpbWVuO1xuICAgIGlmIChzcGVjaW1lbi50cmF5ID09PSB0cmF5KSB7XG4gICAgICB0aGlzLmhhbmRsZUNvcnJlY3RTb3J0KHNwZWNpbWVuLCB0cmF5KTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5oYW5kbGVXcm9uZ1NvcnQoc3BlY2ltZW4sIHRyYXkpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgaGFuZGxlQ29ycmVjdFNvcnQoc3BlY2ltZW46IFNwZWNpbWVuRGVmLCB0cmF5OiBUcmF5SWQpOiB2b2lkIHtcbiAgICB0aGlzLmlzVHJhbnNpdGlvbmluZyA9IHRydWU7XG4gICAgdGhpcy5jbGVhckF1dG9UZXN0VGltZXJzKCk7XG5cbiAgICBjb25zdCBmaXJzdERpc2NvdmVyeSA9ICF0aGlzLmRpc2NvdmVyZWRJZHMuaGFzKHNwZWNpbWVuLmlkKTtcbiAgICB0aGlzLmRpc2NvdmVyZWRJZHMuYWRkKHNwZWNpbWVuLmlkKTtcbiAgICB0aGlzLnRvdGFsU29ydGVkICs9IDE7XG5cbiAgICBjb25zdCBib251cyA9IGZpcnN0RGlzY292ZXJ5ID8gMTAgOiAwO1xuICAgIGNvbnN0IGVhcm5lZCA9IHNwZWNpbWVuLnJld2FyZFJwICsgYm9udXM7XG4gICAgdGhpcy5ycCArPSBlYXJuZWQ7XG4gICAgdGhpcy5zY29yZSArPSBlYXJuZWQgKiAxMDtcbiAgICBpZiAoc3BlY2ltZW4ucmFyZSkgdGhpcy5yYXJlc0luUm91bmQgKz0gMTtcblxuICAgIHRoaXMuYXVkaW8ucGxheVNmeChzcGVjaW1lbi5yYXJlIHx8IGZpcnN0RGlzY292ZXJ5ID8gJ2NoZWVyJyA6ICdzb3J0X2dvb2QnKTtcblxuICAgIC8vIEZseSBzcGVjaW1lbiBzbW9vdGhseSB0b3dhcmQgY2hvc2VuIHNvcnRpbmcgdHJheVxuICAgIGNvbnN0IHRhcmdldCA9IHRoaXMudWkuZ2V0VHJheUNlbnRlcih0cmF5KSA/PyB7IHg6IHRoaXMuc3RhZ2VYLCB5OiB0aGlzLnNjYWxlLmhlaWdodCAtIDYwIH07XG4gICAgaWYgKHRoaXMuYWN0aXZlU3ByaXRlKSB7XG4gICAgICB0aGlzLnR3ZWVucy5raWxsVHdlZW5zT2YodGhpcy5hY3RpdmVTcHJpdGUpO1xuICAgICAgdGhpcy5hY3RpdmVTcHJpdGUuY2xlYXJUaW50KCkuc2V0VGludE1vZGUoUGhhc2VyLlRpbnRNb2Rlcy5NVUxUSVBMWSk7XG4gICAgICB0aGlzLmFjdGl2ZVNwcml0ZS5zZXRBbmdsZSgwKTtcbiAgICAgIHRoaXMudHdlZW5zLmFkZCh7XG4gICAgICAgIHRhcmdldHM6IHRoaXMuYWN0aXZlU3ByaXRlLFxuICAgICAgICB4OiB0YXJnZXQueCxcbiAgICAgICAgeTogdGFyZ2V0LnksXG4gICAgICAgIHNjYWxlOiB0aGlzLmFjdGl2ZUJhc2VTY2FsZSAqIDAuMjgsXG4gICAgICAgIGFscGhhOiAwLFxuICAgICAgICBkdXJhdGlvbjogMzYwLFxuICAgICAgICBlYXNlOiAnQmFjay5lYXNlSW4nLFxuICAgICAgfSk7XG4gICAgfVxuXG4gICAgdGhpcy51aS51cGRhdGVIdWQoXG4gICAgICB0aGlzLnJvdW5kLFxuICAgICAgdGhpcy5zcGVjaW1lbkluZGV4LFxuICAgICAgdGhpcy5yb3VuZFF1ZXVlLmxlbmd0aCxcbiAgICAgIHRoaXMucnAsXG4gICAgICB0aGlzLmRpc2NvdmVyZWRJZHMuc2l6ZSxcbiAgICApO1xuXG4gICAgLy8gQ2VsZWJyYXRlIHdpdGggcGFzdGVsIGdlb21ldHJpYyBzcGFya2xlc1xuICAgIHRoaXMuc3Bhd25DZWxlYnJhdGlvbkJ1cnN0KHRoaXMuc3RhZ2VYLCB0aGlzLnN0YWdlWSwgc3BlY2ltZW4ucmFyZSA/IDIyIDogMTIpO1xuXG4gICAgaWYgKHNwZWNpbWVuLnJhcmUgfHwgZmlyc3REaXNjb3ZlcnkpIHtcbiAgICAgIHRoaXMuc2hvd01hc2NvdENlbGVicmF0aW9uKHNwZWNpbWVuLmNoZWVyVGl0bGUsIHNwZWNpbWVuLmNoZWVyUXVvdGUpO1xuICAgICAgdGhpcy51aS5zaG93VG9hc3QoXG4gICAgICAgIGAke3NwZWNpbWVuLnJhcmUgPyAnXHUyNjA1IFJBUkUgRElTQ09WRVJZISAnIDogJ05ldyBDYXRhbG9nIEVudHJ5ISAnfSR7c3BlY2ltZW4ubmFtZX0gKCske2Vhcm5lZH0gUlApIFx1MjAxNCAke3NwZWNpbWVuLmZhY3R9YCxcbiAgICAgICAgc3BlY2ltZW4ucmFyZSA/ICdyYXJlJyA6ICdnb29kJyxcbiAgICAgICAgNDIwMCxcbiAgICAgICk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMudWkuc2hvd1RvYXN0KGBTb3J0ZWQgJHtzcGVjaW1lbi5uYW1lfSEgKyR7ZWFybmVkfSBSUGAsICdnb29kJywgMjIwMCk7XG4gICAgfVxuXG4gICAgdGhpcy5wZXJzaXN0UHJvZ3Jlc3MoKTtcblxuICAgIHRoaXMudGltZS5kZWxheWVkQ2FsbCg0NjAsICgpID0+IHtcbiAgICAgIHRoaXMuc3BlY2ltZW5JbmRleCArPSAxO1xuICAgICAgdGhpcy5zcGF3bkN1cnJlbnRTcGVjaW1lbigpO1xuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBoYW5kbGVXcm9uZ1NvcnQoc3BlY2ltZW46IFNwZWNpbWVuRGVmLCB3cm9uZ1RyYXk6IFRyYXlJZCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnbXV0YXRlJyk7XG5cbiAgICAvLyBEaXNydXB0IGFuIGFkamFjZW50IHNvcnRpbmcgdHJheSB3aXRoIGEgMS1jbGljayBEZWNvbnRhbWluYXRlIGJpby1nbGl0Y2hcbiAgICBjb25zdCBkaXNydXB0ZWQgPSBnZXRBZGphY2VudFRyYXkod3JvbmdUcmF5KTtcbiAgICB0aGlzLmRpc3J1cHRlZFRyYXkgPSBkaXNydXB0ZWQ7XG4gICAgdGhpcy51aS51cGRhdGVEaXNydXB0ZWRUcmF5KGRpc3J1cHRlZCk7XG5cbiAgICAvLyBWaXN1YWwgbXV0YXRpb24gd2FycCArIG1hZ2VudGEvbGltZSBzcGFya3Mgb24gc3BlY2ltZW5cbiAgICBpZiAodGhpcy5hY3RpdmVTcHJpdGUpIHtcbiAgICAgIGNvbnN0IHNwID0gdGhpcy5hY3RpdmVTcHJpdGU7XG4gICAgICBzcC5zZXRUaW50KDB4ZTA0MGZiKS5zZXRUaW50TW9kZShQaGFzZXIuVGludE1vZGVzLkZJTEwpO1xuICAgICAgdGhpcy50d2VlbnMuYWRkKHtcbiAgICAgICAgdGFyZ2V0czogc3AsXG4gICAgICAgIHg6IHRoaXMuc3RhZ2VYLFxuICAgICAgICB5OiB0aGlzLnN0YWdlWSxcbiAgICAgICAgc2NhbGVYOiB0aGlzLmFjdGl2ZUJhc2VTY2FsZSAqIDEuMjIsXG4gICAgICAgIHNjYWxlWTogdGhpcy5hY3RpdmVCYXNlU2NhbGUgKiAwLjgyLFxuICAgICAgICBhbmdsZTogMTQsXG4gICAgICAgIGR1cmF0aW9uOiAxMjAsXG4gICAgICAgIHlveW86IHRydWUsXG4gICAgICAgIHJlcGVhdDogMixcbiAgICAgICAgZWFzZTogJ1NpbmUuZWFzZUluT3V0JyxcbiAgICAgICAgb25Db21wbGV0ZTogKCkgPT4ge1xuICAgICAgICAgIHNwLmNsZWFyVGludCgpLnNldFRpbnRNb2RlKFBoYXNlci5UaW50TW9kZXMuTVVMVElQTFkpO1xuICAgICAgICAgIHNwLnNldEFuZ2xlKDApLnNldFNjYWxlKHRoaXMuYWN0aXZlQmFzZVNjYWxlKTtcbiAgICAgICAgfSxcbiAgICAgIH0pO1xuICAgIH1cblxuICAgIC8vIFF1aXJreSBtdXRhdGlvbiBzcGFya3NcbiAgICBjb25zdCBtdXRDb2xvcnMgPSBbMHhkOTQ2ZWYsIDB4ODRjYzE2LCAweGY0M2Y1ZV07XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCAxNDsgaSsrKSB7XG4gICAgICBjb25zdCBhbmcgPSAoaSAvIDE0KSAqIE1hdGguUEkgKiAyO1xuICAgICAgY29uc3Qgc3BhcmsgPSB0aGlzLmFkZC5zdGFyKHRoaXMuc3RhZ2VYLCB0aGlzLnN0YWdlWSwgNCwgMywgNywgbXV0Q29sb3JzW2kgJSBtdXRDb2xvcnMubGVuZ3RoXSwgMC45NSkuc2V0RGVwdGgoMjIpO1xuICAgICAgdGhpcy50d2VlbnMuYWRkKHtcbiAgICAgICAgdGFyZ2V0czogc3BhcmssXG4gICAgICAgIHg6IHRoaXMuc3RhZ2VYICsgTWF0aC5jb3MoYW5nKSAqIFBoYXNlci5NYXRoLkJldHdlZW4oNTUsIDExNSksXG4gICAgICAgIHk6IHRoaXMuc3RhZ2VZICsgTWF0aC5zaW4oYW5nKSAqIFBoYXNlci5NYXRoLkJldHdlZW4oNTUsIDExNSksXG4gICAgICAgIGFscGhhOiAwLFxuICAgICAgICBhbmdsZTogMTgwLFxuICAgICAgICBkdXJhdGlvbjogNDYwLFxuICAgICAgICBlYXNlOiAnUXVhZC5lYXNlT3V0JyxcbiAgICAgICAgb25Db21wbGV0ZTogKCkgPT4gc3BhcmsuZGVzdHJveSgpLFxuICAgICAgfSk7XG4gICAgfVxuXG4gICAgY29uc3QgaGludCA9IGdldE11dGF0aW9uSGludChzcGVjaW1lbiwgd3JvbmdUcmF5KTtcbiAgICB0aGlzLnVpLnNob3dUb2FzdChoaW50LCAnbXV0YXRlJywgNDgwMCk7XG4gIH1cblxuICBkZWNvbnRhbWluYXRlVHJheSgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5kaXNydXB0ZWRUcmF5ID09PSBudWxsKSByZXR1cm47XG4gICAgY29uc3QgY2VudGVyID0gdGhpcy51aS5nZXRUcmF5Q2VudGVyKHRoaXMuZGlzcnVwdGVkVHJheSk7XG4gICAgdGhpcy5kaXNydXB0ZWRUcmF5ID0gbnVsbDtcbiAgICB0aGlzLnVpLnVwZGF0ZURpc3J1cHRlZFRyYXkobnVsbCk7XG4gICAgaWYgKHRoaXMuYWN0aXZlU3ByaXRlKSB7XG4gICAgICB0aGlzLnR3ZWVucy5raWxsVHdlZW5zT2YodGhpcy5hY3RpdmVTcHJpdGUpO1xuICAgICAgdGhpcy5hY3RpdmVTcHJpdGUuY2xlYXJUaW50KCkuc2V0VGludE1vZGUoUGhhc2VyLlRpbnRNb2Rlcy5NVUxUSVBMWSk7XG4gICAgICB0aGlzLmFjdGl2ZVNwcml0ZS5zZXRBbmdsZSgwKS5zZXRTY2FsZSh0aGlzLmFjdGl2ZUJhc2VTY2FsZSk7XG4gICAgfVxuICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnZGVjb250YW1pbmF0ZScpO1xuICAgIHRoaXMudWkuc2hvd1RvYXN0KCdUcmF5IGRlY29udGFtaW5hdGVkISBSZWFkeSB0byByZS1zb3J0LicsICdpbmZvJywgMjAwMCk7XG5cbiAgICAvLyBTcGFya2xpbmcgbWludCBzYW5pdGl6aW5nIG1pc3RcbiAgICBpZiAoY2VudGVyKSB7XG4gICAgICBmb3IgKGxldCBpID0gMDsgaSA8IDEyOyBpKyspIHtcbiAgICAgICAgY29uc3QgcHVmZiA9IHRoaXMuYWRkXG4gICAgICAgICAgLmNpcmNsZShcbiAgICAgICAgICAgIGNlbnRlci54ICsgUGhhc2VyLk1hdGguQmV0d2VlbigtNTAsIDUwKSxcbiAgICAgICAgICAgIGNlbnRlci55ICsgUGhhc2VyLk1hdGguQmV0d2VlbigtMjAsIDIwKSxcbiAgICAgICAgICAgIFBoYXNlci5NYXRoLkJldHdlZW4oNiwgMTMpLFxuICAgICAgICAgICAgMHg0NGQ0YTAsXG4gICAgICAgICAgICAwLjcsXG4gICAgICAgICAgKVxuICAgICAgICAgIC5zZXREZXB0aCgyNCk7XG4gICAgICAgIHRoaXMudHdlZW5zLmFkZCh7XG4gICAgICAgICAgdGFyZ2V0czogcHVmZixcbiAgICAgICAgICB5OiBwdWZmLnkgLSBQaGFzZXIuTWF0aC5CZXR3ZWVuKDI0LCA1MiksXG4gICAgICAgICAgc2NhbGU6IDEuNixcbiAgICAgICAgICBhbHBoYTogMCxcbiAgICAgICAgICBkdXJhdGlvbjogMzgwLFxuICAgICAgICAgIGVhc2U6ICdRdWFkLmVhc2VPdXQnLFxuICAgICAgICAgIG9uQ29tcGxldGU6ICgpID0+IHB1ZmYuZGVzdHJveSgpLFxuICAgICAgICB9KTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGNvbXBsZXRlUm91bmQoKTogdm9pZCB7XG4gICAgdGhpcy5zY3JlZW4gPSAncm91bmRfc3VtbWFyeSc7XG4gICAgY29uc3Qgcm91bmRCb251c1JwID0gMjU7XG4gICAgdGhpcy5ycCArPSByb3VuZEJvbnVzUnA7XG4gICAgdGhpcy5zY29yZSArPSByb3VuZEJvbnVzUnAgKiAxMDtcblxuICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnY2hlZXInKTtcbiAgICB0aGlzLnNob3dNYXNjb3RDZWxlYnJhdGlvbihcbiAgICAgIGBSb3VuZCAke3RoaXMucm91bmR9IENvbXBsZXRlIWAsXG4gICAgICBgU3BsZW5kaWQgdGF4b25vbXkhIFNwZW5kIHlvdXIgUmVzZWFyY2ggUG9pbnRzIG9uIHJvYm90aWMgcGlwZXR0ZXMhYCxcbiAgICApO1xuICAgIHRoaXMuc3Bhd25DZWxlYnJhdGlvbkJ1cnN0KHRoaXMuc3RhZ2VYLCB0aGlzLnN0YWdlWSwgMjYpO1xuICAgIHRoaXMucGVyc2lzdFByb2dyZXNzKCk7XG5cbiAgICB0aGlzLnVpLnVwZGF0ZUh1ZChcbiAgICAgIHRoaXMucm91bmQsXG4gICAgICB0aGlzLnJvdW5kUXVldWUubGVuZ3RoIC0gMSxcbiAgICAgIHRoaXMucm91bmRRdWV1ZS5sZW5ndGgsXG4gICAgICB0aGlzLnJwLFxuICAgICAgdGhpcy5kaXNjb3ZlcmVkSWRzLnNpemUsXG4gICAgKTtcbiAgICB0aGlzLnVpLnNob3dSb3VuZFN1bW1hcnkoXG4gICAgICB0aGlzLnJvdW5kLFxuICAgICAgdGhpcy5yb3VuZFF1ZXVlLmxlbmd0aCxcbiAgICAgIHRoaXMucmFyZXNJblJvdW5kLFxuICAgICAgcm91bmRCb251c1JwLFxuICAgICAgdGhpcy5ycCxcbiAgICAgIHRoaXMub3duZWRQaXBldHRlcyxcbiAgICApO1xuICB9XG5cbiAgYnV5UGlwZXR0ZSh0cmFpdDogVHJhaXRJZCk6IHZvaWQge1xuICAgIGNvbnN0IHVwID0gUElQRVRURV9VUEdSQURFUy5maW5kKCh1KSA9PiB1LmlkID09PSB0cmFpdCk7XG4gICAgaWYgKCF1cCB8fCB0aGlzLm93bmVkUGlwZXR0ZXMuaGFzKHRyYWl0KSB8fCB0aGlzLnJwIDwgdXAuY29zdCkgcmV0dXJuO1xuXG4gICAgdGhpcy5ycCAtPSB1cC5jb3N0O1xuICAgIHRoaXMub3duZWRQaXBldHRlcy5hZGQodHJhaXQpO1xuICAgIHRoaXMuYXVkaW8ucGxheVNmeCgndXBncmFkZScpO1xuICAgIHRoaXMubGF5b3V0UGlwZXR0ZXMoKTtcbiAgICB0aGlzLnVpLnJlbmRlclVwZ3JhZGVzKHRoaXMucnAsIHRoaXMub3duZWRQaXBldHRlcyk7XG4gICAgdGhpcy51aS51cGRhdGVIdWQoXG4gICAgICB0aGlzLnJvdW5kLFxuICAgICAgTWF0aC5tYXgoMCwgdGhpcy5zcGVjaW1lbkluZGV4IC0gMSksXG4gICAgICB0aGlzLnJvdW5kUXVldWUubGVuZ3RoIHx8IDUsXG4gICAgICB0aGlzLnJwLFxuICAgICAgdGhpcy5kaXNjb3ZlcmVkSWRzLnNpemUsXG4gICAgKTtcbiAgICB0aGlzLnBlcnNpc3RQcm9ncmVzcygpO1xuICB9XG5cbiAgc3RhcnROZXh0Um91bmQoKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdjbGljaycpO1xuICAgIHRoaXMuc3RhcnRSb3VuZCh0aGlzLnJvdW5kICsgMSk7XG4gIH1cblxuICBwcml2YXRlIHNob3dNYXNjb3RDZWxlYnJhdGlvbih0aXRsZTogc3RyaW5nLCBxdW90ZTogc3RyaW5nKTogdm9pZCB7XG4gICAgY29uc3QgdyA9IHRoaXMuc2NhbGUud2lkdGg7XG4gICAgY29uc3QgaCA9IHRoaXMuc2NhbGUuaGVpZ2h0O1xuICAgIGNvbnN0IHRhcmdldFggPSBNYXRoLm1pbih3IC0gMjgwLCB0aGlzLnN0YWdlWCArIHRoaXMucmV0aWNsZVJhZGl1cyArIDc4KTtcbiAgICBjb25zdCB0YXJnZXRZID0gTWF0aC5taW4oaCAtIDE2NSwgdGhpcy5zdGFnZVkgKyA1Nik7XG5cbiAgICBpZiAodGhpcy5tYXNjb3RIaWRlRXZlbnQpIHtcbiAgICAgIHRoaXMubWFzY290SGlkZUV2ZW50LnJlbW92ZShmYWxzZSk7XG4gICAgICB0aGlzLm1hc2NvdEhpZGVFdmVudCA9IG51bGw7XG4gICAgfVxuXG4gICAgdGhpcy50d2VlbnMua2lsbFR3ZWVuc09mKHRoaXMubWFzY290U3ByaXRlKTtcbiAgICB0aGlzLm1hc2NvdFNwcml0ZVxuICAgICAgLnNldFZpc2libGUodHJ1ZSlcbiAgICAgIC5zZXRQb3NpdGlvbih0YXJnZXRYLCBoICsgMTIwKVxuICAgICAgLnNldFNjYWxlKE1hdGgubWF4KDAuMjIsIE1hdGgubWluKDAuMywgdyAvIDQxMDApKSlcbiAgICAgIC5zZXRBbmdsZSgtOCk7XG5cbiAgICB0aGlzLnR3ZWVucy5hZGQoe1xuICAgICAgdGFyZ2V0czogdGhpcy5tYXNjb3RTcHJpdGUsXG4gICAgICB5OiB0YXJnZXRZLFxuICAgICAgYW5nbGU6IDYsXG4gICAgICBkdXJhdGlvbjogMzYwLFxuICAgICAgZWFzZTogJ0JhY2suZWFzZU91dCcsXG4gICAgICBvbkNvbXBsZXRlOiAoKSA9PiB7XG4gICAgICAgIHRoaXMudHdlZW5zLmFkZCh7XG4gICAgICAgICAgdGFyZ2V0czogdGhpcy5tYXNjb3RTcHJpdGUsXG4gICAgICAgICAgeTogdGFyZ2V0WSAtIDEwLFxuICAgICAgICAgIGFuZ2xlOiAtNixcbiAgICAgICAgICBkdXJhdGlvbjogMzIwLFxuICAgICAgICAgIHlveW86IHRydWUsXG4gICAgICAgICAgcmVwZWF0OiAzLFxuICAgICAgICAgIGVhc2U6ICdTaW5lLmVhc2VJbk91dCcsXG4gICAgICAgIH0pO1xuICAgICAgfSxcbiAgICB9KTtcblxuICAgIHRoaXMudWkuc2hvd01hc2NvdEJ1YmJsZSh0aXRsZSwgcXVvdGUsIDM1MDApO1xuXG4gICAgdGhpcy5tYXNjb3RIaWRlRXZlbnQgPSB0aGlzLnRpbWUuZGVsYXllZENhbGwoMzQwMCwgKCkgPT4ge1xuICAgICAgdGhpcy50d2VlbnMuYWRkKHtcbiAgICAgICAgdGFyZ2V0czogdGhpcy5tYXNjb3RTcHJpdGUsXG4gICAgICAgIHk6IHRoaXMuc2NhbGUuaGVpZ2h0ICsgMTUwLFxuICAgICAgICBkdXJhdGlvbjogMzIwLFxuICAgICAgICBlYXNlOiAnQ3ViaWMuZWFzZUluJyxcbiAgICAgICAgb25Db21wbGV0ZTogKCkgPT4gdGhpcy5tYXNjb3RTcHJpdGUuc2V0VmlzaWJsZShmYWxzZSksXG4gICAgICB9KTtcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgc3Bhd25DZWxlYnJhdGlvbkJ1cnN0KGN4OiBudW1iZXIsIGN5OiBudW1iZXIsIGNvdW50OiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBwYWxldHRlID0gWzB4MmFiMGE2LCAweGU2OWQyYywgMHg5YjcyZTYsIDB4ZTU2YjZmLCAweDQ0ZDRhMF07XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBjb3VudDsgaSsrKSB7XG4gICAgICBjb25zdCBhbmcgPSAoaSAvIGNvdW50KSAqIE1hdGguUEkgKiAyICsgTWF0aC5yYW5kb20oKSAqIDAuMjU7XG4gICAgICBjb25zdCBkaXN0ID0gUGhhc2VyLk1hdGguQmV0d2Vlbig1NSwgMTY1KTtcbiAgICAgIGNvbnN0IGNvbCA9IHBhbGV0dGVbaSAlIHBhbGV0dGUubGVuZ3RoXTtcbiAgICAgIGNvbnN0IGdlbSA9IHRoaXMuYWRkLnBvbHlnb24oY3gsIGN5LCBbMCwgLTcsIDYsIDAsIDAsIDcsIC02LCAwXSwgY29sLCAwLjk1KS5zZXREZXB0aCgyNSk7XG4gICAgICB0aGlzLnR3ZWVucy5hZGQoe1xuICAgICAgICB0YXJnZXRzOiBnZW0sXG4gICAgICAgIHg6IGN4ICsgTWF0aC5jb3MoYW5nKSAqIGRpc3QsXG4gICAgICAgIHk6IGN5ICsgTWF0aC5zaW4oYW5nKSAqIGRpc3QsXG4gICAgICAgIGFuZ2xlOiBQaGFzZXIuTWF0aC5CZXR3ZWVuKC0yMjAsIDIyMCksXG4gICAgICAgIHNjYWxlOiAwLjIsXG4gICAgICAgIGFscGhhOiAwLFxuICAgICAgICBkdXJhdGlvbjogUGhhc2VyLk1hdGguQmV0d2Vlbig1MjAsIDgyMCksXG4gICAgICAgIGVhc2U6ICdDdWJpYy5lYXNlT3V0JyxcbiAgICAgICAgb25Db21wbGV0ZTogKCkgPT4gZ2VtLmRlc3Ryb3koKSxcbiAgICAgIH0pO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgaGFuZGxlS2V5RG93bihldjogS2V5Ym9hcmRFdmVudCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3RpdGxlJyAmJiAoZXYuY29kZSA9PT0gJ1NwYWNlJyB8fCBldi5jb2RlID09PSAnRW50ZXInKSkge1xuICAgICAgZXYucHJldmVudERlZmF1bHQoKTtcbiAgICAgIHRoaXMuc3RhcnRMYWIoKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcblxuICAgIGlmIChldi5rZXkgPT09ICcxJykgdGhpcy5ydW5EaWFnbm9zdGljVGVzdCgnbWV0YWJvbGlzbScpO1xuICAgIGVsc2UgaWYgKGV2LmtleSA9PT0gJzInKSB0aGlzLnJ1bkRpYWdub3N0aWNUZXN0KCdyaWJvc29tZXMnKTtcbiAgICBlbHNlIGlmIChldi5rZXkgPT09ICczJykgdGhpcy5ydW5EaWFnbm9zdGljVGVzdCgnc2hlbGwnKTtcbiAgICBlbHNlIGlmIChldi5rZXkgPT09ICc0JykgdGhpcy5ydW5EaWFnbm9zdGljVGVzdCgnaG9zdCcpO1xuICAgIGVsc2UgaWYgKGV2LmtleS50b0xvd2VyQ2FzZSgpID09PSAncScpIHRoaXMuc29ydEludG9UcmF5KCdjaGVtaXN0cnknKTtcbiAgICBlbHNlIGlmIChldi5rZXkudG9Mb3dlckNhc2UoKSA9PT0gJ3cnKSB0aGlzLnNvcnRJbnRvVHJheSgndmlydXMnKTtcbiAgICBlbHNlIGlmIChldi5rZXkudG9Mb3dlckNhc2UoKSA9PT0gJ2UnKSB0aGlzLnNvcnRJbnRvVHJheSgnZ2lhbnQnKTtcbiAgICBlbHNlIGlmIChldi5rZXkudG9Mb3dlckNhc2UoKSA9PT0gJ3InKSB0aGlzLnNvcnRJbnRvVHJheSgnbGl2aW5nJyk7XG4gICAgZWxzZSBpZiAoZXYuY29kZSA9PT0gJ1NwYWNlJyAmJiB0aGlzLmRpc3J1cHRlZFRyYXkgIT09IG51bGwpIHtcbiAgICAgIGV2LnByZXZlbnREZWZhdWx0KCk7XG4gICAgICB0aGlzLmRlY29udGFtaW5hdGVUcmF5KCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBjbGVhckF1dG9UZXN0VGltZXJzKCk6IHZvaWQge1xuICAgIGZvciAoY29uc3QgZXYgb2YgdGhpcy5hdXRvVGVzdEV2ZW50cykge1xuICAgICAgZXYucmVtb3ZlKGZhbHNlKTtcbiAgICB9XG4gICAgdGhpcy5hdXRvVGVzdEV2ZW50cyA9IFtdO1xuICB9XG5cbiAgcHJpdmF0ZSBwZXJzaXN0UHJvZ3Jlc3MoKTogdm9pZCB7XG4gICAgdGhpcy5vblNhdmVSZXF1ZXN0KHRoaXMuYnVpbGRTYXZlRGF0YSgpKTtcbiAgfVxuXG4gIGJ1aWxkU2F2ZURhdGEoKTogU2F2ZURhdGEge1xuICAgIHJldHVybiB7XG4gICAgICBzY2hlbWFWZXJzaW9uOiAxLFxuICAgICAgcm91bmQ6IHRoaXMucm91bmQsXG4gICAgICBycDogdGhpcy5ycCxcbiAgICAgIHNjb3JlOiB0aGlzLnNjb3JlLFxuICAgICAgdG90YWxTb3J0ZWQ6IHRoaXMudG90YWxTb3J0ZWQsXG4gICAgICBkaXNjb3ZlcmVkSWRzOiBBcnJheS5mcm9tKHRoaXMuZGlzY292ZXJlZElkcyksXG4gICAgICBvd25lZFBpcGV0dGVzOiBBcnJheS5mcm9tKHRoaXMub3duZWRQaXBldHRlcyksXG4gICAgfTtcbiAgfVxuXG4gIGdldFN0YXRlU25hcHNob3QoKTogR2FtZVN0YXRlU25hcHNob3Qge1xuICAgIHJldHVybiB7XG4gICAgICBzY3JlZW46IHRoaXMuc2NyZWVuLFxuICAgICAgc2NvcmU6IHRoaXMuc2NvcmUsXG4gICAgICBsaXZlczogMyxcbiAgICAgIHJvdW5kOiB0aGlzLnJvdW5kLFxuICAgICAgcnA6IHRoaXMucnAsXG4gICAgICBzcGVjaW1lbkluZGV4OiB0aGlzLnNwZWNpbWVuSW5kZXgsXG4gICAgICByb3VuZFRvdGFsOiB0aGlzLnJvdW5kUXVldWUubGVuZ3RoLFxuICAgICAgYWN0aXZlU3BlY2ltZW5JZDogdGhpcy5hY3RpdmVTcGVjaW1lbj8uaWQgPz8gbnVsbCxcbiAgICAgIHJldmVhbGVkVHJhaXRzOiBBcnJheS5mcm9tKHRoaXMucmV2ZWFsZWRUcmFpdHMpLFxuICAgICAgZGlzcnVwdGVkVHJheTogdGhpcy5kaXNydXB0ZWRUcmF5LFxuICAgICAgb3duZWRQaXBldHRlczogQXJyYXkuZnJvbSh0aGlzLm93bmVkUGlwZXR0ZXMpLFxuICAgICAgZGlzY292ZXJlZENvdW50OiB0aGlzLmRpc2NvdmVyZWRJZHMuc2l6ZSxcbiAgICAgIHBsYXllcjoge1xuICAgICAgICB4OiBNYXRoLnJvdW5kKHRoaXMuYWN0aXZlU3ByaXRlPy54ID8/IHRoaXMuc3RhZ2VYKSxcbiAgICAgICAgeTogTWF0aC5yb3VuZCh0aGlzLmFjdGl2ZVNwcml0ZT8ueSA/PyB0aGlzLnN0YWdlWSksXG4gICAgICB9LFxuICAgIH07XG4gIH1cblxuICBzdGVwU2ltKGR0U2Vjb25kczogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5zaW1UaW1lICs9IGR0U2Vjb25kcztcbiAgICBjb25zdCB3ID0gdGhpcy5zY2FsZS53aWR0aDtcbiAgICBjb25zdCBoID0gdGhpcy5zY2FsZS5oZWlnaHQ7XG5cbiAgICAvLyBHZW50bGUgZmxvYXRpbmcgb3B0aWNhbCBtb3Rlc1xuICAgIGZvciAoY29uc3QgbSBvZiB0aGlzLm1vdGVzKSB7XG4gICAgICBtLmdmeC54ICs9IG0udnggKiBkdFNlY29uZHM7XG4gICAgICBtLmdmeC55ICs9IG0udnkgKiBkdFNlY29uZHM7XG4gICAgICBpZiAobS5nZngueCA8IC0xMikgbS5nZngueCA9IHcgKyAxMjtcbiAgICAgIGlmIChtLmdmeC54ID4gdyArIDEyKSBtLmdmeC54ID0gLTEyO1xuICAgICAgaWYgKG0uZ2Z4LnkgPCAtMTIpIG0uZ2Z4LnkgPSBoICsgMTI7XG4gICAgICBpZiAobS5nZngueSA+IGggKyAxMikgbS5nZngueSA9IC0xMjtcbiAgICAgIG0uZ2Z4LnNldEFscGhhKG0uYmFzZUFscGhhICogKDAuNyArIDAuMyAqIE1hdGguc2luKHRoaXMuc2ltVGltZSAqIDEuNiArIG0ucGhhc2UpKSk7XG4gICAgfVxuXG4gICAgLy8gT3JiaXRpbmcgc2hvd2Nhc2Ugc3BlY2ltZW5zIG9uIHRpdGxlIHNjcmVlblxuICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3RpdGxlJyAmJiB0aGlzLnRpdGxlRmxvYXRlcnMubGVuZ3RoID4gMCkge1xuICAgICAgY29uc3QgcnggPSBNYXRoLm1pbih3ICogMC4zOCwgNDQwKTtcbiAgICAgIGNvbnN0IHJ5ID0gTWF0aC5taW4oaCAqIDAuMzUsIDI0MCk7XG4gICAgICBmb3IgKGNvbnN0IGZsIG9mIHRoaXMudGl0bGVGbG9hdGVycykge1xuICAgICAgICBjb25zdCBhbmcgPSAoKGZsLmdldERhdGEoJ29yYml0QW5nbGUnKSBhcyBudW1iZXIpIHx8IDApICsgKChmbC5nZXREYXRhKCdvcmJpdFNwZWVkJykgYXMgbnVtYmVyKSB8fCAwLjE1KSAqIGR0U2Vjb25kcztcbiAgICAgICAgZmwuc2V0RGF0YSgnb3JiaXRBbmdsZScsIGFuZyk7XG4gICAgICAgIGZsLnNldFBvc2l0aW9uKHcgKiAwLjUgKyBNYXRoLmNvcyhhbmcpICogcngsIGggKiAwLjUgKyBNYXRoLnNpbihhbmcpICogcnkpO1xuICAgICAgICBmbC5zZXRSb3RhdGlvbihNYXRoLnNpbih0aGlzLnNpbVRpbWUgKiAwLjkgKyBhbmcpICogMC4xMik7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gQ2FsbSBsaXZpbmcgZmxvYXQgJiBicmVhdGhpbmcgcHVsc2Ugb24gYWN0aXZlIHNwZWNpbWVuXG4gICAgaWYgKHRoaXMuc2NyZWVuID09PSAncGxheWluZycgJiYgdGhpcy5hY3RpdmVTcHJpdGUgJiYgIXRoaXMuaXNEcmFnZ2luZyAmJiAhdGhpcy5pc1RyYW5zaXRpb25pbmcpIHtcbiAgICAgIGNvbnN0IGJvYlkgPSBNYXRoLnNpbih0aGlzLnNpbVRpbWUgKiAyLjEpICogNTtcbiAgICAgIHRoaXMuYWN0aXZlU3ByaXRlLnkgPSB0aGlzLnN0YWdlWSArIGJvYlk7XG4gICAgICB0aGlzLmFjdGl2ZVNwcml0ZS5yb3RhdGlvbiA9IE1hdGguc2luKHRoaXMuc2ltVGltZSAqIDEuMSkgKiAwLjA1O1xuICAgIH1cbiAgfVxuXG4gIHVwZGF0ZShfdGltZTogbnVtYmVyLCBkZWx0YTogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5zdGVwU2ltKE1hdGgubWluKGRlbHRhLCA1MCkgLyAxMDAwKTtcbiAgfVxufVxuIiwgImltcG9ydCB7XG4gIERpYWdub3N0aWNUZXN0RGVmLFxuICBQaXBldHRlVXBncmFkZURlZixcbiAgU3BlY2ltZW5EZWYsXG4gIFRyYWl0SWQsXG4gIFRyYXlEZWYsXG4gIFRyYXlJZCxcbn0gZnJvbSAnLi4vdHlwZXMnO1xuXG5leHBvcnQgY29uc3QgRElBR05PU1RJQ19URVNUUzogRGlhZ25vc3RpY1Rlc3REZWZbXSA9IFtcbiAge1xuICAgIGlkOiAnbWV0YWJvbGlzbScsXG4gICAgbmFtZTogJ01ldGFib2xpc20gVGVzdCcsXG4gICAgc2hvcnROYW1lOiAnTWV0YWJvbGlzbScsXG4gICAgc3VidGl0bGU6ICdDaGVja3MgZm9yIEFUUCBlbmVyZ3knLFxuICAgIGtleUhpbnQ6ICcxJyxcbiAgICBjb2xvckhleDogJyNlNjlkMmMnLFxuICAgIGNvbG9yTnVtOiAweGU2OWQyYyxcbiAgICBzeW1ib2w6ICdBVFAnLFxuICB9LFxuICB7XG4gICAgaWQ6ICdyaWJvc29tZXMnLFxuICAgIG5hbWU6ICdSaWJvc29tZSBTdGFpbicsXG4gICAgc2hvcnROYW1lOiAnUmlib3NvbWVzJyxcbiAgICBzdWJ0aXRsZTogJ1Byb3RlaW4tbWFraW5nIGZhY3RvcmllcycsXG4gICAga2V5SGludDogJzInLFxuICAgIGNvbG9ySGV4OiAnIzJhYTM3NicsXG4gICAgY29sb3JOdW06IDB4MmFhMzc2LFxuICAgIHN5bWJvbDogJ1JJQicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ3NoZWxsJyxcbiAgICBuYW1lOiAnRE5BL1JOQSBTaGVsbCBTY2FuJyxcbiAgICBzaG9ydE5hbWU6ICdTaGVsbCAmIEdlbmVzJyxcbiAgICBzdWJ0aXRsZTogJ0NhcHNpZCAmIGdlbmV0aWMgY29yZScsXG4gICAga2V5SGludDogJzMnLFxuICAgIGNvbG9ySGV4OiAnIzdjNWNiZicsXG4gICAgY29sb3JOdW06IDB4N2M1Y2JmLFxuICAgIHN5bWJvbDogJ0ROQScsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2hvc3QnLFxuICAgIG5hbWU6ICdIb3N0IEFzc2F5JyxcbiAgICBzaG9ydE5hbWU6ICdIb3N0IEFzc2F5JyxcbiAgICBzdWJ0aXRsZTogJ0Fsb25lIHZzLiBob3N0LWJvdW5kJyxcbiAgICBrZXlIaW50OiAnNCcsXG4gICAgY29sb3JIZXg6ICcjZTU2YjZmJyxcbiAgICBjb2xvck51bTogMHhlNTZiNmYsXG4gICAgc3ltYm9sOiAnSFNUJyxcbiAgfSxcbl07XG5cbmV4cG9ydCBjb25zdCBTUEVDVFJVTV9UUkFZUzogVHJheURlZltdID0gW1xuICB7XG4gICAgaWQ6ICdjaGVtaXN0cnknLFxuICAgIHRpdGxlOiAnUHVyZSBDaGVtaXN0cnkgLyBWaXJvaWQnLFxuICAgIHNob3J0RGVzYzogJ05vIGNhcHNpZCBzaGVsbCBcdTAwQjcgYmFyZSBSTkEgb3IgcHJvdGVpbicsXG4gICAgY29sb3JIZXg6ICcjZTU2YjZmJyxcbiAgICBjb2xvck51bTogMHhlNTZiNmYsXG4gICAga2V5SGludDogJ1EnLFxuICB9LFxuICB7XG4gICAgaWQ6ICd2aXJ1cycsXG4gICAgdGl0bGU6ICdDbGFzc2ljIFZpcnVzIC8gVmlyb3BoYWdlJyxcbiAgICBzaG9ydERlc2M6ICdDb21wYWN0IGNhcHNpZCBcdTAwQjcgbm8gcmlib3NvbWVzIFx1MDBCNyBob3N0LWJvdW5kJyxcbiAgICBjb2xvckhleDogJyM0Yjg2ZDQnLFxuICAgIGNvbG9yTnVtOiAweDRiODZkNCxcbiAgICBrZXlIaW50OiAnVycsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2dpYW50JyxcbiAgICB0aXRsZTogJ0dpYW50IC8gRWRnZS1vZi1MaWZlJyxcbiAgICBzaG9ydERlc2M6ICdIdWdlIEROQSArIHRyYW5zbGF0aW9uIGdlbmVzIFx1MDBCNyBubyByaWJvc29tZXMnLFxuICAgIGNvbG9ySGV4OiAnIzdjNWNiZicsXG4gICAgY29sb3JOdW06IDB4N2M1Y2JmLFxuICAgIGtleUhpbnQ6ICdFJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnbGl2aW5nJyxcbiAgICB0aXRsZTogJ0NlbGx1bGFyIC8gTGl2aW5nJyxcbiAgICBzaG9ydERlc2M6ICdBY3RpdmUgQVRQIFx1MDBCNyByaWJvc29tZXMgXHUwMEI3IGluZGVwZW5kZW50IGNlbGwnLFxuICAgIGNvbG9ySGV4OiAnIzJhYTM3NicsXG4gICAgY29sb3JOdW06IDB4MmFhMzc2LFxuICAgIGtleUhpbnQ6ICdSJyxcbiAgfSxcbl07XG5cbmV4cG9ydCBjb25zdCBQSVBFVFRFX1VQR1JBREVTOiBQaXBldHRlVXBncmFkZURlZltdID0gW1xuICB7XG4gICAgaWQ6ICdtZXRhYm9saXNtJyxcbiAgICBuYW1lOiAnQXV0by1NZXRhYm9saXNtIFBpcGV0dGUnLFxuICAgIGRlc2NyaXB0aW9uOiAnQXV0b21hdGljYWxseSBkcm9wcyBBVFAgcmVhZ2VudCBvbnRvIGVhY2ggbmV3IHNwZWNpbWVuLicsXG4gICAgY29zdDogMzAsXG4gICAgY29sb3JIZXg6ICcjZTY5ZDJjJyxcbiAgICBjb2xvck51bTogMHhlNjlkMmMsXG4gICAgbW91bnRBbmdsZTogLU1hdGguUEkgKiAwLjc4LFxuICB9LFxuICB7XG4gICAgaWQ6ICdyaWJvc29tZXMnLFxuICAgIG5hbWU6ICdBdXRvLVJpYm9zb21lIFNjYW5uZXInLFxuICAgIGRlc2NyaXB0aW9uOiAnQXV0b21hdGljYWxseSBzdGFpbnMgZXZlcnkgYXJyaXZpbmcgc2FtcGxlIGZvciByaWJvc29tZXMuJyxcbiAgICBjb3N0OiA0MCxcbiAgICBjb2xvckhleDogJyMyYWEzNzYnLFxuICAgIGNvbG9yTnVtOiAweDJhYTM3NixcbiAgICBtb3VudEFuZ2xlOiAtTWF0aC5QSSAqIDAuMjIsXG4gIH0sXG4gIHtcbiAgICBpZDogJ3NoZWxsJyxcbiAgICBuYW1lOiAnQXV0by1TaGVsbCBTcGVjdHJvZ3JhcGgnLFxuICAgIGRlc2NyaXB0aW9uOiAnQXV0b21hdGljYWxseSBzY2FucyBETkEvUk5BICYgcHJvdGVpbiBjYXBzaWRzIG9uIGFycml2YWwuJyxcbiAgICBjb3N0OiA1MCxcbiAgICBjb2xvckhleDogJyM3YzVjYmYnLFxuICAgIGNvbG9yTnVtOiAweDdjNWNiZixcbiAgICBtb3VudEFuZ2xlOiBNYXRoLlBJICogMC4yMixcbiAgfSxcbiAge1xuICAgIGlkOiAnaG9zdCcsXG4gICAgbmFtZTogJ0F1dG8tSG9zdCBBc3NheSBCb3QnLFxuICAgIGRlc2NyaXB0aW9uOiAnQXV0b21hdGljYWxseSBjaGVja3MgaW5kZXBlbmRlbnQgdnMuIGhvc3QtZGVwZW5kZW50IGdyb3d0aC4nLFxuICAgIGNvc3Q6IDYwLFxuICAgIGNvbG9ySGV4OiAnI2U1NmI2ZicsXG4gICAgY29sb3JOdW06IDB4ZTU2YjZmLFxuICAgIG1vdW50QW5nbGU6IE1hdGguUEkgKiAwLjc4LFxuICB9LFxuXTtcblxuZXhwb3J0IGNvbnN0IFNQRUNJTUVOUzogU3BlY2ltZW5EZWZbXSA9IFtcbiAge1xuICAgIGlkOiAndmlyb2lkJyxcbiAgICBuYW1lOiAnQmFyZSBSTkEgVmlyb2lkJyxcbiAgICBzdWJ0aXRsZTogJ05ha2VkIGNpcmN1bGFyIFJOQSBsb29wJyxcbiAgICB0ZXh0dXJlS2V5OiAnc3BlY192aXJvaWQnLFxuICAgIGFzc2V0UGF0aDogJ2Fzc2V0cy9zcHJpdGVzL3NwZWNfdmlyb2lkLnBuZycsXG4gICAgdHJheTogJ2NoZW1pc3RyeScsXG4gICAgcmFyZTogZmFsc2UsXG4gICAgcmV3YXJkUnA6IDE1LFxuICAgIGRpc3BsYXlTaXplOiAxMzIsXG4gICAgYm9keUhlaWdodFB4OiAyNDUsXG4gICAgdHJhaXRzOiB7XG4gICAgICBtZXRhYm9saXNtOiB7IGJhZGdlOiAnTk9ORScsIHRvbmU6ICduZWcnLCBub3RlOiAnTm8gZW5lcmd5IG1ldGFib2xpc20uJyB9LFxuICAgICAgcmlib3NvbWVzOiB7IGJhZGdlOiAnQUJTRU5UJywgdG9uZTogJ25lZycsIG5vdGU6ICdObyByaWJvc29tZXMgYXQgYWxsLicgfSxcbiAgICAgIHNoZWxsOiB7IGJhZGdlOiAnQkFSRSBSTkEnLCB0b25lOiAnbmVnJywgbm90ZTogJ05ha2VkIFJOQSBsb29wIFx1MjAxNCBubyBwcm90ZWluIHNoZWxsIScgfSxcbiAgICAgIGhvc3Q6IHsgYmFkZ2U6ICdIT1NULUJPVU5EJywgdG9uZTogJ25lZycsIG5vdGU6ICdCb3Jyb3dzIHBsYW50IGVuenltZXMgdG8gY29weS4nIH0sXG4gICAgfSxcbiAgICBjaGVlclRpdGxlOiAnQmFyZSBSTkEgU29ydGVkIScsXG4gICAgY2hlZXJRdW90ZTogJ0p1c3QgYSB0aW55IG5ha2VkIGxvb3Agb2YgUk5BXHUyMDE0bm90IGV2ZW4gYSBwcm90ZWluIGNvYXQhJyxcbiAgICBmYWN0OiAnVmlyb2lkcyBhcmUgc21hbGxlciB0aGFuIGFueSB2aXJ1cyBhbmQgaGF2ZSB6ZXJvIHByb3RlaW4gc2hlbGwuJyxcbiAgfSxcbiAge1xuICAgIGlkOiAncGhhZ2UnLFxuICAgIG5hbWU6ICdUNCBCYWN0ZXJpb3BoYWdlJyxcbiAgICBzdWJ0aXRsZTogJ0NsYXNzaWMgZ2VvbWV0cmljIHZpcnVzJyxcbiAgICB0ZXh0dXJlS2V5OiAnc3BlY19waGFnZScsXG4gICAgYXNzZXRQYXRoOiAnYXNzZXRzL3Nwcml0ZXMvc3BlY19waGFnZS5wbmcnLFxuICAgIHRyYXk6ICd2aXJ1cycsXG4gICAgcmFyZTogZmFsc2UsXG4gICAgcmV3YXJkUnA6IDE1LFxuICAgIGRpc3BsYXlTaXplOiAxNDgsXG4gICAgYm9keUhlaWdodFB4OiAyMTYsXG4gICAgdHJhaXRzOiB7XG4gICAgICBtZXRhYm9saXNtOiB7IGJhZGdlOiAnTk9ORScsIHRvbmU6ICduZWcnLCBub3RlOiAnSW5lcnQgb3V0c2lkZSBhIGNlbGwuJyB9LFxuICAgICAgcmlib3NvbWVzOiB7IGJhZGdlOiAnQUJTRU5UJywgdG9uZTogJ25lZycsIG5vdGU6ICdObyByaWJvc29tZXMgaW5zaWRlLicgfSxcbiAgICAgIHNoZWxsOiB7IGJhZGdlOiAnRE5BICsgQ0FQU0lEJywgdG9uZTogJ21pZCcsIG5vdGU6ICdDb21wYWN0IGNyeXN0YWwgaGVhZCAmIHRhaWwuJyB9LFxuICAgICAgaG9zdDogeyBiYWRnZTogJ0hPU1QtQk9VTkQnLCB0b25lOiAnbmVnJywgbm90ZTogJ0luamVjdHMgRE5BIGludG8gYmFjdGVyaWEuJyB9LFxuICAgIH0sXG4gICAgY2hlZXJUaXRsZTogJ0NsYXNzaWMgUGhhZ2UhJyxcbiAgICBjaGVlclF1b3RlOiAnQSBqZXdlbC1saWtlIGNyeXN0YWwgaW5qZWN0b3JcdTIwMTRjbGFzc2ljIHRleHRib29rIHZpcnVzIScsXG4gICAgZmFjdDogJ0JhY3RlcmlvcGhhZ2VzIGFyZSB0aGUgbW9zdCBhYnVuZGFudCBiaW9sb2dpY2FsIGVudGl0aWVzIG9uIEVhcnRoLicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ3Zpcm9waGFnZScsXG4gICAgbmFtZTogJ1NwdXRuaWsgVmlyb3BoYWdlJyxcbiAgICBzdWJ0aXRsZTogJ1ZpcnVzIHRoYXQgaW5mZWN0cyBnaWFudCB2aXJ1c2VzJyxcbiAgICB0ZXh0dXJlS2V5OiAnc3BlY192aXJvcGhhZ2UnLFxuICAgIGFzc2V0UGF0aDogJ2Fzc2V0cy9zcHJpdGVzL3NwZWNfdmlyb3BoYWdlLnBuZycsXG4gICAgdHJheTogJ3ZpcnVzJyxcbiAgICByYXJlOiBmYWxzZSxcbiAgICByZXdhcmRScDogMTgsXG4gICAgZGlzcGxheVNpemU6IDEyMixcbiAgICBib2R5SGVpZ2h0UHg6IDIwNyxcbiAgICB0cmFpdHM6IHtcbiAgICAgIG1ldGFib2xpc206IHsgYmFkZ2U6ICdOT05FJywgdG9uZTogJ25lZycsIG5vdGU6ICdObyBBVFAgZW5naW5lLicgfSxcbiAgICAgIHJpYm9zb21lczogeyBiYWRnZTogJ0FCU0VOVCcsIHRvbmU6ICduZWcnLCBub3RlOiAnTm8gcHJvdGVpbiBmYWN0b3JpZXMuJyB9LFxuICAgICAgc2hlbGw6IHsgYmFkZ2U6ICdUSU5ZIENBUFNJRCcsIHRvbmU6ICdtaWQnLCBub3RlOiAnQ29tcGFjdCBpY29zYWhlZHJhbCBETkEgc2hlbGwuJyB9LFxuICAgICAgaG9zdDogeyBiYWRnZTogJ1ZJUlVTLVBBUkFTSVRFJywgdG9uZTogJ21pZCcsIG5vdGU6ICdJbmZlY3RzIE9USEVSIGdpYW50IHZpcnVzZXMhJyB9LFxuICAgIH0sXG4gICAgY2hlZXJUaXRsZTogJ1Zpcm9waGFnZSBDYXVnaHQhJyxcbiAgICBjaGVlclF1b3RlOiAnQSB0aW55IHZpcnVzIHRoYXQgaGlqYWNrcyBnaWFudCB2aXJ1c2VzXHUyMDE0d2lsZCEnLFxuICAgIGZhY3Q6ICdWaXJvcGhhZ2VzIGNhbm5vdCByZXBsaWNhdGUgYWxvbmU7IHRoZXkgcGFyYXNpdGl6ZSBnaWFudCB2aXJ1cyBmYWN0b3JpZXMuJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnbWltaXZpcnVzJyxcbiAgICBuYW1lOiAnTWltaXZpcnVzJyxcbiAgICBzdWJ0aXRsZTogJ0dpYW50IHZpcnVzIGJpZ2dlciB0aGFuIGJhY3RlcmlhJyxcbiAgICB0ZXh0dXJlS2V5OiAnc3BlY19taW1pdmlydXMnLFxuICAgIGFzc2V0UGF0aDogJ2Fzc2V0cy9zcHJpdGVzL3NwZWNfbWltaXZpcnVzLnBuZycsXG4gICAgdHJheTogJ2dpYW50JyxcbiAgICByYXJlOiBmYWxzZSxcbiAgICByZXdhcmRScDogMjAsXG4gICAgZGlzcGxheVNpemU6IDE2NCxcbiAgICBib2R5SGVpZ2h0UHg6IDI2MyxcbiAgICB0cmFpdHM6IHtcbiAgICAgIG1ldGFib2xpc206IHsgYmFkZ2U6ICdOT05FJywgdG9uZTogJ25lZycsIG5vdGU6ICdObyBzZWxmLXBvd2VyZWQgQVRQIGN5Y2xlLicgfSxcbiAgICAgIHJpYm9zb21lczogeyBiYWRnZTogJ0FCU0VOVCcsIHRvbmU6ICduZWcnLCBub3RlOiAnTm8gcmlib3NvbWVzXHUyMDE0eWV0IGhhcyB0cmFuc2xhdGlvbiBnZW5lcyEnIH0sXG4gICAgICBzaGVsbDogeyBiYWRnZTogJ0dJQU5UIEROQScsIHRvbmU6ICdtaWQnLCBub3RlOiAnTWFzc2l2ZSAxLjJNIGJwIEROQSBpbiBmdXp6eSBjYXBzaWQuJyB9LFxuICAgICAgaG9zdDogeyBiYWRnZTogJ0hPU1QtQk9VTkQnLCB0b25lOiAnbmVnJywgbm90ZTogJ1JlcXVpcmVzIGFtb2ViYSBob3N0IHRvIHJlcGxpY2F0ZS4nIH0sXG4gICAgfSxcbiAgICBjaGVlclRpdGxlOiAnR2lhbnQgTWltaXZpcnVzIScsXG4gICAgY2hlZXJRdW90ZTogJ0JpZ2dlciB0aGFuIGJhY3RlcmlhLCB5ZXQgcmlnaHQgb24gdGhlIGVkZ2Ugb2YgbGlmZSEnLFxuICAgIGZhY3Q6ICdNaW1pdmlydXMgd2FzIGZpcnN0IG1pc3Rha2VuIGZvciBhIGJhY3Rlcml1bSBiZWNhdXNlIG9mIGl0cyBodWdlIHNpemUuJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnYmFjdGVyaXVtJyxcbiAgICBuYW1lOiAnQ2xhc3NpYyBSb2QgQmFjdGVyaXVtJyxcbiAgICBzdWJ0aXRsZTogJ0luZGVwZW5kZW50IGNlbGx1bGFyIG1pY3JvYmUnLFxuICAgIHRleHR1cmVLZXk6ICdzcGVjX2JhY3Rlcml1bScsXG4gICAgYXNzZXRQYXRoOiAnYXNzZXRzL3Nwcml0ZXMvc3BlY19iYWN0ZXJpdW0ucG5nJyxcbiAgICB0cmF5OiAnbGl2aW5nJyxcbiAgICByYXJlOiBmYWxzZSxcbiAgICByZXdhcmRScDogMTUsXG4gICAgZGlzcGxheVNpemU6IDE0OCxcbiAgICBib2R5SGVpZ2h0UHg6IDI1MCxcbiAgICB0cmFpdHM6IHtcbiAgICAgIG1ldGFib2xpc206IHsgYmFkZ2U6ICdBQ1RJVkUgQVRQJywgdG9uZTogJ3BvcycsIG5vdGU6ICdHZW5lcmF0ZXMgaXRzIG93biBlbmVyZ3kuJyB9LFxuICAgICAgcmlib3NvbWVzOiB7IGJhZGdlOiAnUFJFU0VOVCcsIHRvbmU6ICdwb3MnLCBub3RlOiAnUGFja2VkIHdpdGggNzBTIHJpYm9zb21lcy4nIH0sXG4gICAgICBzaGVsbDogeyBiYWRnZTogJ0NFTEwgKyBETkEnLCB0b25lOiAncG9zJywgbm90ZTogJ0xpdmluZyBtZW1icmFuZSAmIGNpcmN1bGFyIEROQS4nIH0sXG4gICAgICBob3N0OiB7IGJhZGdlOiAnSU5ERVBFTkRFTlQnLCB0b25lOiAncG9zJywgbm90ZTogJ0RpdmlkZXMgZnJlZWx5IG9uIGl0cyBvd24uJyB9LFxuICAgIH0sXG4gICAgY2hlZXJUaXRsZTogJ0xpdmluZyBDZWxsIScsXG4gICAgY2hlZXJRdW90ZTogJ0Z1bGwgbWV0YWJvbGlzbSwgcmlib3NvbWVzLCBhbmQgc2VsZi1yZXBsaWNhdGlvblx1MjAxNGFsaXZlIScsXG4gICAgZmFjdDogJ0JhY3RlcmlhIGFyZSB0cnVlIGxpdmluZyBjZWxscyB3aXRoIGZ1bGwgcHJvdGVpbi1tYWtpbmcgcmlib3NvbWVzLicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ3BhbmRvcmF2aXJ1cycsXG4gICAgbmFtZTogJ1BhbmRvcmF2aXJ1cycsXG4gICAgc3VidGl0bGU6ICdBbXBob3JhLXNoYXBlZCBteXN0ZXJ5IGdpYW50JyxcbiAgICB0ZXh0dXJlS2V5OiAnc3BlY19wYW5kb3JhdmlydXMnLFxuICAgIGFzc2V0UGF0aDogJ2Fzc2V0cy9zcHJpdGVzL3NwZWNfcGFuZG9yYXZpcnVzLnBuZycsXG4gICAgdHJheTogJ2dpYW50JyxcbiAgICByYXJlOiB0cnVlLFxuICAgIHJld2FyZFJwOiAzNSxcbiAgICBkaXNwbGF5U2l6ZTogMTY4LFxuICAgIGJvZHlIZWlnaHRQeDogMzIwLFxuICAgIHRyYWl0czoge1xuICAgICAgbWV0YWJvbGlzbTogeyBiYWRnZTogJ05PTkUnLCB0b25lOiAnbmVnJywgbm90ZTogJ0Rvcm1hbnQgdW50aWwgaW5zaWRlIGFtb2ViYS4nIH0sXG4gICAgICByaWJvc29tZXM6IHsgYmFkZ2U6ICdBQlNFTlQnLCB0b25lOiAnbmVnJywgbm90ZTogJ05vIHJpYm9zb21lczsgOTAlIG15c3RlcnkgZ2VuZXMhJyB9LFxuICAgICAgc2hlbGw6IHsgYmFkZ2U6ICdHSUFOVCBBTVBIT1JBJywgdG9uZTogJ21pZCcsIG5vdGU6ICcyLjVNIGJwIEROQSBpbiB2YXNlLWxpa2Ugc2hlbGwuJyB9LFxuICAgICAgaG9zdDogeyBiYWRnZTogJ0hPU1QtQk9VTkQnLCB0b25lOiAnbmVnJywgbm90ZTogJ1JlcHJvZ3JhbXMgYW1vZWJhIGhvc3QuJyB9LFxuICAgIH0sXG4gICAgY2hlZXJUaXRsZTogJ1JBUkU6IFBhbmRvcmF2aXJ1cyEnLFxuICAgIGNoZWVyUXVvdGU6ICdFdXJla2EhIE92ZXIgOTAlIG9mIGl0cyBnaWFudCBnZW5vbWUgaXMgdW5rbm93biB0byBzY2llbmNlIScsXG4gICAgZmFjdDogJ1BhbmRvcmF2aXJ1cyBjYXJyaWVzIG1vcmUgRE5BIHRoYW4gc29tZSBtaWNyb3Njb3BpYyBldWthcnlvdGljIHBhcmFzaXRlcy4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICdwcmlvbicsXG4gICAgbmFtZTogJ01pc2ZvbGRlZCBQcmlvbicsXG4gICAgc3VidGl0bGU6ICdTZWxmLXByb3BhZ2F0aW5nIHByb3RlaW4ga25vdCcsXG4gICAgdGV4dHVyZUtleTogJ3NwZWNfcHJpb24nLFxuICAgIGFzc2V0UGF0aDogJ2Fzc2V0cy9zcHJpdGVzL3NwZWNfcHJpb24ucG5nJyxcbiAgICB0cmF5OiAnY2hlbWlzdHJ5JyxcbiAgICByYXJlOiB0cnVlLFxuICAgIHJld2FyZFJwOiAzNSxcbiAgICBkaXNwbGF5U2l6ZTogMTMyLFxuICAgIGJvZHlIZWlnaHRQeDogMjQ4LFxuICAgIHRyYWl0czoge1xuICAgICAgbWV0YWJvbGlzbTogeyBiYWRnZTogJ05PTkUnLCB0b25lOiAnbmVnJywgbm90ZTogJ1B1cmVseSBjaGVtaWNhbCBmb2xkaW5nLicgfSxcbiAgICAgIHJpYm9zb21lczogeyBiYWRnZTogJ0FCU0VOVCcsIHRvbmU6ICduZWcnLCBub3RlOiAnTm8gcmlib3NvbWVzLicgfSxcbiAgICAgIHNoZWxsOiB7IGJhZGdlOiAnUFJPVEVJTiBPTkxZJywgdG9uZTogJ25lZycsIG5vdGU6ICdaZXJvIEROQSwgemVybyBSTkEsIG5vIHNoZWxsIScgfSxcbiAgICAgIGhvc3Q6IHsgYmFkZ2U6ICdURU1QTEFURScsIHRvbmU6ICduZWcnLCBub3RlOiAnUmVmb2xkcyBob3N0IHByb3RlaW5zIG9uIGNvbnRhY3QuJyB9LFxuICAgIH0sXG4gICAgY2hlZXJUaXRsZTogJ1JBUkU6IE1pc2ZvbGRlZCBQcmlvbiEnLFxuICAgIGNoZWVyUXVvdGU6ICdObyBETkEgb3IgUk5BIGF0IGFsbFx1MjAxNGp1c3Qgb3JpZ2FtaSBwcm90ZWluIGNoZW1pc3RyeSEnLFxuICAgIGZhY3Q6ICdQcmlvbnMgcmVwbGljYXRlIHRoZWlyIHNoYXBlIHB1cmVseSBieSByZWZvbGRpbmcgbWF0Y2hpbmcgcHJvdGVpbnMuJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnbWFnbmV0bycsXG4gICAgbmFtZTogJ01hZ25ldG90YWN0aWMgQmFjdGVyaXVtJyxcbiAgICBzdWJ0aXRsZTogJ0NvbXBhc3MtYmVhcmluZyBsaXZpbmcgc3BpcmFsJyxcbiAgICB0ZXh0dXJlS2V5OiAnc3BlY19tYWduZXRvJyxcbiAgICBhc3NldFBhdGg6ICdhc3NldHMvc3ByaXRlcy9zcGVjX21hZ25ldG8ucG5nJyxcbiAgICB0cmF5OiAnbGl2aW5nJyxcbiAgICByYXJlOiB0cnVlLFxuICAgIHJld2FyZFJwOiAzNSxcbiAgICBkaXNwbGF5U2l6ZTogMTU4LFxuICAgIGJvZHlIZWlnaHRQeDogMjk3LFxuICAgIHRyYWl0czoge1xuICAgICAgbWV0YWJvbGlzbTogeyBiYWRnZTogJ0FDVElWRSBBVFAnLCB0b25lOiAncG9zJywgbm90ZTogJ1NlbGYtcG93ZXJlZCByZXNwaXJhdGlvbi4nIH0sXG4gICAgICByaWJvc29tZXM6IHsgYmFkZ2U6ICdQUkVTRU5UJywgdG9uZTogJ3BvcycsIG5vdGU6ICdCdWlsZHMgcHJvdGVpbnMgJiBjb21wYXNzZXMuJyB9LFxuICAgICAgc2hlbGw6IHsgYmFkZ2U6ICdDRUxMICsgTUFHTkVUUycsIHRvbmU6ICdwb3MnLCBub3RlOiAnTGl2aW5nIGNlbGwgd2l0aCBpcm9uIGNyeXN0YWwgY2hhaW4uJyB9LFxuICAgICAgaG9zdDogeyBiYWRnZTogJ0lOREVQRU5ERU5UJywgdG9uZTogJ3BvcycsIG5vdGU6ICdOYXZpZ2F0ZXMgbWFnbmV0aWMgZmllbGRzIHNvbG8hJyB9LFxuICAgIH0sXG4gICAgY2hlZXJUaXRsZTogJ1JBUkU6IENvbXBhc3MgTWljcm9iZSEnLFxuICAgIGNoZWVyUXVvdGU6ICdBIGxpdmluZyBiYWN0ZXJpdW0gd2l0aCBpdHMgb3duIGJ1aWx0LWluIG1hZ25ldGljIGNvbXBhc3MhJyxcbiAgICBmYWN0OiAnTWFnbmV0b3RhY3RpYyBiYWN0ZXJpYSBzeW50aGVzaXplIHRpbnkgbWFnbmV0aWMgY3J5c3RhbHMgdG8gb3JpZW50IGFsb25nIEVhcnRoXHUyMDE5cyBmaWVsZC4nLFxuICB9LFxuXTtcblxuZXhwb3J0IGNvbnN0IFNQRUNJTUVOX0JZX0lEOiBSZWNvcmQ8c3RyaW5nLCBTcGVjaW1lbkRlZj4gPSBPYmplY3QuZnJvbUVudHJpZXMoXG4gIFNQRUNJTUVOUy5tYXAoKHMpID0+IFtzLmlkLCBzXSksXG4pO1xuXG4vKiogQ3VyYXRlZCByb3VuZCBxdWV1ZXMgaW50cm9kdWNpbmcgYml6YXJyZSBlZGdlIGNhc2VzIHNtb290aGx5ICovXG5leHBvcnQgZnVuY3Rpb24gYnVpbGRSb3VuZFF1ZXVlKHJvdW5kOiBudW1iZXIpOiBTcGVjaW1lbkRlZltdIHtcbiAgY29uc3QgYnlJZCA9IChpZDogc3RyaW5nKSA9PiBTUEVDSU1FTl9CWV9JRFtpZF07XG4gIGlmIChyb3VuZCA9PT0gMSkge1xuICAgIHJldHVybiBbXG4gICAgICBieUlkKCdiYWN0ZXJpdW0nKSxcbiAgICAgIGJ5SWQoJ3BoYWdlJyksXG4gICAgICBieUlkKCd2aXJvaWQnKSxcbiAgICAgIGJ5SWQoJ21pbWl2aXJ1cycpLFxuICAgICAgYnlJZCgncGFuZG9yYXZpcnVzJyksXG4gICAgXTtcbiAgfVxuICBpZiAocm91bmQgPT09IDIpIHtcbiAgICByZXR1cm4gW1xuICAgICAgYnlJZCgndmlyb3BoYWdlJyksXG4gICAgICBieUlkKCdwcmlvbicpLFxuICAgICAgYnlJZCgnbWltaXZpcnVzJyksXG4gICAgICBieUlkKCdiYWN0ZXJpdW0nKSxcbiAgICAgIGJ5SWQoJ21hZ25ldG8nKSxcbiAgICBdO1xuICB9XG4gIGlmIChyb3VuZCA9PT0gMykge1xuICAgIHJldHVybiBbXG4gICAgICBieUlkKCd2aXJvaWQnKSxcbiAgICAgIGJ5SWQoJ3BhbmRvcmF2aXJ1cycpLFxuICAgICAgYnlJZCgndmlyb3BoYWdlJyksXG4gICAgICBieUlkKCdwcmlvbicpLFxuICAgICAgYnlJZCgnbWFnbmV0bycpLFxuICAgICAgYnlJZCgncGhhZ2UnKSxcbiAgICBdO1xuICB9XG4gIC8vIFJvdW5kIDQrOiBjYWxtIHJhbmRvbWl6ZWQgYXNzb3J0bWVudCB3aXRoIGd1YXJhbnRlZWQgcmFyZSBteXN0ZXJ5IHNwZWNpbWVuXG4gIGNvbnN0IGNvbW1vbnMgPSBTUEVDSU1FTlMuZmlsdGVyKChzKSA9PiAhcy5yYXJlKTtcbiAgY29uc3QgcmFyZXMgPSBTUEVDSU1FTlMuZmlsdGVyKChzKSA9PiBzLnJhcmUpO1xuICBjb25zdCBwb29sOiBTcGVjaW1lbkRlZltdID0gW107XG4gIGNvbnN0IGNvdW50ID0gNjtcbiAgZm9yIChsZXQgaSA9IDA7IGkgPCBjb3VudCAtIDI7IGkrKykge1xuICAgIHBvb2wucHVzaChjb21tb25zWyhyb3VuZCAqIDMgKyBpICogMikgJSBjb21tb25zLmxlbmd0aF0pO1xuICB9XG4gIHBvb2wucHVzaChyYXJlc1tyb3VuZCAlIHJhcmVzLmxlbmd0aF0pO1xuICBwb29sLnB1c2gocmFyZXNbKHJvdW5kICsgMSkgJSByYXJlcy5sZW5ndGhdKTtcbiAgLy8gRGV0ZXJtaW5pc3RpYyBzaHVmZmxlIHBlciByb3VuZFxuICBmb3IgKGxldCBpID0gcG9vbC5sZW5ndGggLSAxOyBpID4gMDsgaS0tKSB7XG4gICAgY29uc3QgaiA9IChyb3VuZCAqIDcgKyBpICogNSkgJSAoaSArIDEpO1xuICAgIGNvbnN0IHRtcCA9IHBvb2xbaV07XG4gICAgcG9vbFtpXSA9IHBvb2xbal07XG4gICAgcG9vbFtqXSA9IHRtcDtcbiAgfVxuICByZXR1cm4gcG9vbDtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGdldE11dGF0aW9uSGludChzcGVjaW1lbjogU3BlY2ltZW5EZWYsIHdyb25nVHJheTogVHJheUlkKTogc3RyaW5nIHtcbiAgaWYgKHNwZWNpbWVuLnRyYXkgPT09ICdjaGVtaXN0cnknKSB7XG4gICAgcmV0dXJuIGBTYW1wbGUgbXV0YXRlZCEgJHtzcGVjaW1lbi5uYW1lfSBoYXMgTk8gcHJvdGVpbiBzaGVsbCAoJHtzcGVjaW1lbi50cmFpdHMuc2hlbGwuYmFkZ2V9KSBcdTIwMTQgY2hlY2sgUHVyZSBDaGVtaXN0cnkgLyBWaXJvaWQhYDtcbiAgfVxuICBpZiAoc3BlY2ltZW4udHJheSA9PT0gJ2dpYW50Jykge1xuICAgIGlmICh3cm9uZ1RyYXkgPT09ICdsaXZpbmcnKSB7XG4gICAgICByZXR1cm4gYFNhbXBsZSBtdXRhdGVkISAke3NwZWNpbWVuLm5hbWV9IGlzIGh1Z2UsIGJ1dCBoYXMgTk8gcmlib3NvbWVzIG9yIEFUUCBcdTIwMTQgdHJ5IEdpYW50IC8gRWRnZS1vZi1MaWZlIWA7XG4gICAgfVxuICAgIHJldHVybiBgU2FtcGxlIG11dGF0ZWQhICR7c3BlY2ltZW4ubmFtZX0gaGFzIGEgbWFzc2l2ZSBnZW5vbWUgJiB0cmFuc2xhdGlvbiBnZW5lcyBcdTIwMTQgdHJ5IEdpYW50IC8gRWRnZS1vZi1MaWZlIWA7XG4gIH1cbiAgaWYgKHNwZWNpbWVuLnRyYXkgPT09ICd2aXJ1cycpIHtcbiAgICByZXR1cm4gYFNhbXBsZSBtdXRhdGVkISAke3NwZWNpbWVuLm5hbWV9IGhhcyBhIGNvbXBhY3QgY2Fwc2lkIGFuZCBubyByaWJvc29tZXMgXHUyMDE0IHRyeSBDbGFzc2ljIFZpcnVzIC8gVmlyb3BoYWdlIWA7XG4gIH1cbiAgcmV0dXJuIGBTYW1wbGUgbXV0YXRlZCEgJHtzcGVjaW1lbi5uYW1lfSBoYXMgYWN0aXZlIEFUUCBtZXRhYm9saXNtICYgcmlib3NvbWVzIFx1MjAxNCB0cnkgQ2VsbHVsYXIgLyBMaXZpbmchYDtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGdldEFkamFjZW50VHJheSh0cmF5OiBUcmF5SWQpOiBUcmF5SWQge1xuICBjb25zdCBvcmRlcjogVHJheUlkW10gPSBbJ2NoZW1pc3RyeScsICd2aXJ1cycsICdnaWFudCcsICdsaXZpbmcnXTtcbiAgY29uc3QgaWR4ID0gb3JkZXIuaW5kZXhPZih0cmF5KTtcbiAgaWYgKGlkeCA8PSAwKSByZXR1cm4gb3JkZXJbMV07XG4gIGlmIChpZHggPj0gb3JkZXIubGVuZ3RoIC0gMSkgcmV0dXJuIG9yZGVyW29yZGVyLmxlbmd0aCAtIDJdO1xuICByZXR1cm4gb3JkZXJbaWR4ICsgMV07XG59XG4iLCAiaW1wb3J0IHtcbiAgRElBR05PU1RJQ19URVNUUyxcbiAgUElQRVRURV9VUEdSQURFUyxcbiAgU1BFQ0lNRU5TLFxuICBTUEVDVFJVTV9UUkFZUyxcbn0gZnJvbSAnLi4vZGF0YS9zcGVjaW1lbnMnO1xuaW1wb3J0IHsgU3BlY2ltZW5EZWYsIFRyYWl0SWQsIFRyYXlJZCB9IGZyb20gJy4uL3R5cGVzJztcblxuZXhwb3J0IGludGVyZmFjZSBMYWJVSUNhbGxiYWNrcyB7XG4gIG9uU3RhcnQ6ICgpID0+IHZvaWQ7XG4gIG9uUnVuVGVzdDogKHRyYWl0OiBUcmFpdElkKSA9PiB2b2lkO1xuICBvblNvcnRUcmF5OiAodHJheTogVHJheUlkKSA9PiB2b2lkO1xuICBvbkRlY29udGFtaW5hdGU6ICgpID0+IHZvaWQ7XG4gIG9uQnV5UGlwZXR0ZTogKHRyYWl0OiBUcmFpdElkKSA9PiB2b2lkO1xuICBvbk5leHRSb3VuZDogKCkgPT4gdm9pZDtcbiAgb25Ub2dnbGVNdXRlOiAoKSA9PiBib29sZWFuO1xufVxuXG5leHBvcnQgY2xhc3MgTGFiVUkge1xuICBwcml2YXRlIGNiOiBMYWJVSUNhbGxiYWNrcztcblxuICBwcml2YXRlIHRpdGxlT3ZlcmxheTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgdG9wSHVkOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBtaWRQYW5lbHM6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHNwZWN0cnVtRG9jazogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgdG9hc3RCYW5uZXI6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIG1hc2NvdEJ1YmJsZTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgcm91bmRNb2RhbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZ3VpZGVNb2RhbDogSFRNTEVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBodWRSb3VuZDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgaHVkUHJvZ3Jlc3M6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGh1ZFJwOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBodWRDYXRhbG9nOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5NdXRlOiBIVE1MQnV0dG9uRWxlbWVudDtcblxuICBwcml2YXRlIHRlc3RCdXR0b25zRWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHJlYWRvdXRDb2RlRWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHJlYWRvdXRSYXJlRWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHJlYWRvdXRSb3dzRWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHNvcnRIaW50RWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHRyYXlHcmlkRWw6IEhUTUxFbGVtZW50O1xuXG4gIHByaXZhdGUgcm91bmRNb2RhbFRpdGxlOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBtb2RhbFJwOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSByb3VuZFN1bW1hcnlTdHJpcDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgdXBncmFkZUdyaWQ6IEhUTUxFbGVtZW50O1xuXG4gIHByaXZhdGUgdG9hc3RUaW1lcjogbnVtYmVyIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgbWFzY290VGltZXI6IG51bWJlciB8IG51bGwgPSBudWxsO1xuXG4gIGNvbnN0cnVjdG9yKGNhbGxiYWNrczogTGFiVUlDYWxsYmFja3MpIHtcbiAgICB0aGlzLmNiID0gY2FsbGJhY2tzO1xuXG4gICAgdGhpcy50aXRsZU92ZXJsYXkgPSB0aGlzLm11c3RHZXQoJ3RpdGxlLW92ZXJsYXknKTtcbiAgICB0aGlzLnRvcEh1ZCA9IHRoaXMubXVzdEdldCgndG9wLWh1ZCcpO1xuICAgIHRoaXMubWlkUGFuZWxzID0gdGhpcy5tdXN0R2V0KCdtaWQtcGFuZWxzJyk7XG4gICAgdGhpcy5zcGVjdHJ1bURvY2sgPSB0aGlzLm11c3RHZXQoJ3NwZWN0cnVtLWRvY2snKTtcbiAgICB0aGlzLnRvYXN0QmFubmVyID0gdGhpcy5tdXN0R2V0KCd0b2FzdC1iYW5uZXInKTtcbiAgICB0aGlzLm1hc2NvdEJ1YmJsZSA9IHRoaXMubXVzdEdldCgnbWFzY290LWJ1YmJsZScpO1xuICAgIHRoaXMucm91bmRNb2RhbCA9IHRoaXMubXVzdEdldCgncm91bmQtbW9kYWwnKTtcbiAgICB0aGlzLmd1aWRlTW9kYWwgPSB0aGlzLm11c3RHZXQoJ2d1aWRlLW1vZGFsJyk7XG5cbiAgICB0aGlzLmh1ZFJvdW5kID0gdGhpcy5tdXN0R2V0KCdodWQtcm91bmQnKTtcbiAgICB0aGlzLmh1ZFByb2dyZXNzID0gdGhpcy5tdXN0R2V0KCdodWQtcHJvZ3Jlc3MnKTtcbiAgICB0aGlzLmh1ZFJwID0gdGhpcy5tdXN0R2V0KCdodWQtcnAnKTtcbiAgICB0aGlzLmh1ZENhdGFsb2cgPSB0aGlzLm11c3RHZXQoJ2h1ZC1jYXRhbG9nJyk7XG4gICAgdGhpcy5idG5NdXRlID0gdGhpcy5tdXN0R2V0KCdidG4tbXV0ZScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gICAgdGhpcy50ZXN0QnV0dG9uc0VsID0gdGhpcy5tdXN0R2V0KCd0ZXN0LWJ1dHRvbnMnKTtcbiAgICB0aGlzLnJlYWRvdXRDb2RlRWwgPSB0aGlzLm11c3RHZXQoJ3JlYWRvdXQtY29kZScpO1xuICAgIHRoaXMucmVhZG91dFJhcmVFbCA9IHRoaXMubXVzdEdldCgncmVhZG91dC1yYXJlJyk7XG4gICAgdGhpcy5yZWFkb3V0Um93c0VsID0gdGhpcy5tdXN0R2V0KCdyZWFkb3V0LXJvd3MnKTtcbiAgICB0aGlzLnNvcnRIaW50RWwgPSB0aGlzLm11c3RHZXQoJ3NvcnQtaGludCcpO1xuICAgIHRoaXMudHJheUdyaWRFbCA9IHRoaXMubXVzdEdldCgndHJheS1ncmlkJyk7XG5cbiAgICB0aGlzLnJvdW5kTW9kYWxUaXRsZSA9IHRoaXMubXVzdEdldCgncm91bmQtbW9kYWwtdGl0bGUnKTtcbiAgICB0aGlzLm1vZGFsUnAgPSB0aGlzLm11c3RHZXQoJ21vZGFsLXJwJyk7XG4gICAgdGhpcy5yb3VuZFN1bW1hcnlTdHJpcCA9IHRoaXMubXVzdEdldCgncm91bmQtc3VtbWFyeS1zdHJpcCcpO1xuICAgIHRoaXMudXBncmFkZUdyaWQgPSB0aGlzLm11c3RHZXQoJ3VwZ3JhZGUtZ3JpZCcpO1xuXG4gICAgdGhpcy5iaW5kU3RhdGljQ29udHJvbHMoKTtcbiAgICB0aGlzLmJ1aWxkVGVzdEJ1dHRvbnMoKTtcbiAgICB0aGlzLmJ1aWxkVHJheUJ1dHRvbnMoKTtcbiAgfVxuXG4gIHByaXZhdGUgbXVzdEdldChpZDogc3RyaW5nKTogSFRNTEVsZW1lbnQge1xuICAgIGNvbnN0IGVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoaWQpO1xuICAgIGlmICghZWwpIHRocm93IG5ldyBFcnJvcihgTWlzc2luZyByZXF1aXJlZCBVSSBlbGVtZW50ICMke2lkfWApO1xuICAgIHJldHVybiBlbDtcbiAgfVxuXG4gIHByaXZhdGUgYmluZFN0YXRpY0NvbnRyb2xzKCk6IHZvaWQge1xuICAgIGNvbnN0IGJ0blN0YXJ0ID0gdGhpcy5tdXN0R2V0KCdidG4tc3RhcnQnKTtcbiAgICBidG5TdGFydC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY2Iub25TdGFydCgpKTtcblxuICAgIGNvbnN0IGJ0bkd1aWRlID0gdGhpcy5tdXN0R2V0KCdidG4tZ3VpZGUnKTtcbiAgICBjb25zdCBjbG9zZUd1aWRlID0gKCkgPT4gdGhpcy5ndWlkZU1vZGFsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIGJ0bkd1aWRlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5ndWlkZU1vZGFsLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpKTtcbiAgICB0aGlzLm11c3RHZXQoJ2J0bi1jbG9zZS1ndWlkZScpLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgY2xvc2VHdWlkZSk7XG4gICAgdGhpcy5tdXN0R2V0KCdidG4tY2xvc2UtZ3VpZGUtMicpLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgY2xvc2VHdWlkZSk7XG5cbiAgICB0aGlzLmJ0bk11dGUuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBjb25zdCBtdXRlZCA9IHRoaXMuY2Iub25Ub2dnbGVNdXRlKCk7XG4gICAgICB0aGlzLnNldE11dGVMYWJlbChtdXRlZCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLm11c3RHZXQoJ2J0bi1uZXh0LXJvdW5kJykuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLnJvdW5kTW9kYWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICB0aGlzLmNiLm9uTmV4dFJvdW5kKCk7XG4gICAgfSk7XG4gIH1cblxuICBzZXRNdXRlTGFiZWwobXV0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLmJ0bk11dGUudGV4dENvbnRlbnQgPSBtdXRlZCA/ICdNdXRlZCcgOiAnU0ZYIE9uJztcbiAgfVxuXG4gIHByaXZhdGUgYnVpbGRUZXN0QnV0dG9ucygpOiB2b2lkIHtcbiAgICB0aGlzLnRlc3RCdXR0b25zRWwuaW5uZXJIVE1MID0gJyc7XG4gICAgY29uc3QgaXNDb2Fyc2UgPSB3aW5kb3cubWF0Y2hNZWRpYT8uKCcocG9pbnRlcjogY29hcnNlKScpLm1hdGNoZXMgPz8gZmFsc2U7XG5cbiAgICBmb3IgKGNvbnN0IHQgb2YgRElBR05PU1RJQ19URVNUUykge1xuICAgICAgY29uc3QgYnRuID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnYnV0dG9uJyk7XG4gICAgICBidG4udHlwZSA9ICdidXR0b24nO1xuICAgICAgYnRuLmNsYXNzTmFtZSA9ICd0ZXN0LWJ0bic7XG4gICAgICBidG4uZGF0YXNldC50cmFpdCA9IHQuaWQ7XG4gICAgICBidG4uaW5uZXJIVE1MID0gYFxuICAgICAgICA8c3BhbiBjbGFzcz1cInRlc3QtZG90XCIgc3R5bGU9XCJiYWNrZ3JvdW5kOiR7dC5jb2xvckhleH1cIj4ke3Quc3ltYm9sfTwvc3Bhbj5cbiAgICAgICAgPHNwYW4gY2xhc3M9XCJ0ZXN0LWluZm9cIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwidGVzdC1uYW1lXCI+JHt0Lm5hbWV9PC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cInRlc3Qtc3ViXCI+JHt0LnN1YnRpdGxlfTwvZGl2PlxuICAgICAgICA8L3NwYW4+XG4gICAgICAgIDxzcGFuIGNsYXNzPVwidGVzdC1zdGF0dXNcIj4ke2lzQ29hcnNlID8gJ1RFU1QnIDogYFske3Qua2V5SGludH1dYH08L3NwYW4+XG4gICAgICBgO1xuICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5jYi5vblJ1blRlc3QodC5pZCkpO1xuICAgICAgdGhpcy50ZXN0QnV0dG9uc0VsLmFwcGVuZENoaWxkKGJ0bik7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBidWlsZFRyYXlCdXR0b25zKCk6IHZvaWQge1xuICAgIHRoaXMudHJheUdyaWRFbC5pbm5lckhUTUwgPSAnJztcbiAgICBmb3IgKGNvbnN0IHRyYXkgb2YgU1BFQ1RSVU1fVFJBWVMpIHtcbiAgICAgIGNvbnN0IGNhcmQgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICAgIGNhcmQuY2xhc3NOYW1lID0gJ3NvcnQtdHJheSc7XG4gICAgICBjYXJkLmRhdGFzZXQudHJheSA9IHRyYXkuaWQ7XG4gICAgICBjYXJkLnNldEF0dHJpYnV0ZSgncm9sZScsICdidXR0b24nKTtcbiAgICAgIGNhcmQuc2V0QXR0cmlidXRlKCd0YWJpbmRleCcsICcwJyk7XG4gICAgICBjYXJkLmlubmVySFRNTCA9IGBcbiAgICAgICAgPGRpdiBjbGFzcz1cInRyYXktYmFyXCIgc3R5bGU9XCJiYWNrZ3JvdW5kOiR7dHJheS5jb2xvckhleH1cIj48L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cInRyYXktdGl0bGVcIj4ke3RyYXkudGl0bGV9PC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJ0cmF5LWRlc2NcIj4ke3RyYXkuc2hvcnREZXNjfTwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwiZGVjb24tb3ZlcmxheSBoaWRkZW5cIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiZGVjb24tbGFiZWxcIj5CSU8tTVVUQVRJT04gR0xJVENIPC9kaXY+XG4gICAgICAgICAgPGJ1dHRvbiB0eXBlPVwiYnV0dG9uXCIgY2xhc3M9XCJkZWNvbi1idG5cIj5ERUNPTlRBTUlOQVRFPC9idXR0b24+XG4gICAgICAgIDwvZGl2PlxuICAgICAgYDtcbiAgICAgIGNhcmQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoZXYpID0+IHtcbiAgICAgICAgY29uc3QgdGFyZ2V0ID0gZXYudGFyZ2V0IGFzIEhUTUxFbGVtZW50O1xuICAgICAgICBpZiAodGFyZ2V0LmNsb3Nlc3QoJy5kZWNvbi1idG4nKSkge1xuICAgICAgICAgIGV2LnN0b3BQcm9wYWdhdGlvbigpO1xuICAgICAgICAgIHRoaXMuY2Iub25EZWNvbnRhbWluYXRlKCk7XG4gICAgICAgICAgcmV0dXJuO1xuICAgICAgICB9XG4gICAgICAgIGlmIChjYXJkLmNsYXNzTGlzdC5jb250YWlucygnZGlzcnVwdGVkJykpIHtcbiAgICAgICAgICB0aGlzLmNiLm9uRGVjb250YW1pbmF0ZSgpO1xuICAgICAgICAgIHJldHVybjtcbiAgICAgICAgfVxuICAgICAgICB0aGlzLmNiLm9uU29ydFRyYXkodHJheS5pZCk7XG4gICAgICB9KTtcbiAgICAgIHRoaXMudHJheUdyaWRFbC5hcHBlbmRDaGlsZChjYXJkKTtcbiAgICB9XG4gIH1cblxuICBzaG93UGxheWluZ1VJKCk6IHZvaWQge1xuICAgIHRoaXMudGl0bGVPdmVybGF5LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMudG9wSHVkLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIHRoaXMubWlkUGFuZWxzLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIHRoaXMuc3BlY3RydW1Eb2NrLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICB9XG5cbiAgdXBkYXRlSHVkKHJvdW5kOiBudW1iZXIsIGluZGV4OiBudW1iZXIsIHRvdGFsOiBudW1iZXIsIHJwOiBudW1iZXIsIGRpc2NvdmVyZWRDb3VudDogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5odWRSb3VuZC50ZXh0Q29udGVudCA9IFN0cmluZyhyb3VuZCk7XG4gICAgdGhpcy5odWRQcm9ncmVzcy50ZXh0Q29udGVudCA9IGAke01hdGgubWluKGluZGV4ICsgMSwgdG90YWwpfS8ke3RvdGFsfWA7XG4gICAgdGhpcy5odWRScC50ZXh0Q29udGVudCA9IGAke3JwfSBSUGA7XG4gICAgdGhpcy5odWRDYXRhbG9nLnRleHRDb250ZW50ID0gYCR7ZGlzY292ZXJlZENvdW50fS8ke1NQRUNJTUVOUy5sZW5ndGh9YDtcbiAgfVxuXG4gIHVwZGF0ZVNwZWNpbWVuUGFuZWwoXG4gICAgc3BlY2ltZW46IFNwZWNpbWVuRGVmIHwgbnVsbCxcbiAgICBzYW1wbGVOdW1iZXI6IG51bWJlcixcbiAgICByZXZlYWxlZDogU2V0PFRyYWl0SWQ+LFxuICAgIG93bmVkUGlwZXR0ZXM6IFNldDxUcmFpdElkPixcbiAgKTogdm9pZCB7XG4gICAgaWYgKCFzcGVjaW1lbikgcmV0dXJuO1xuXG4gICAgY29uc3QgYWxsUmV2ZWFsZWQgPSByZXZlYWxlZC5zaXplID49IDQ7XG4gICAgdGhpcy5yZWFkb3V0Q29kZUVsLnRleHRDb250ZW50ID0gYWxsUmV2ZWFsZWRcbiAgICAgID8gc3BlY2ltZW4ubmFtZVxuICAgICAgOiBgTXlzdGVyeSAjJHtTdHJpbmcoc2FtcGxlTnVtYmVyKS5wYWRTdGFydCgyLCAnMCcpfWA7XG4gICAgdGhpcy5yZWFkb3V0UmFyZUVsLmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsICFzcGVjaW1lbi5yYXJlKTtcblxuICAgIC8vIFVwZGF0ZSBsZWZ0IHRlc3QgYnV0dG9uc1xuICAgIGNvbnN0IGlzQ29hcnNlID0gd2luZG93Lm1hdGNoTWVkaWE/LignKHBvaW50ZXI6IGNvYXJzZSknKS5tYXRjaGVzID8/IGZhbHNlO1xuICAgIGNvbnN0IGJ1dHRvbnMgPSB0aGlzLnRlc3RCdXR0b25zRWwucXVlcnlTZWxlY3RvckFsbDxIVE1MQnV0dG9uRWxlbWVudD4oJy50ZXN0LWJ0bicpO1xuICAgIGJ1dHRvbnMuZm9yRWFjaCgoYnRuKSA9PiB7XG4gICAgICBjb25zdCB0cmFpdCA9IGJ0bi5kYXRhc2V0LnRyYWl0IGFzIFRyYWl0SWQ7XG4gICAgICBjb25zdCBkb25lID0gcmV2ZWFsZWQuaGFzKHRyYWl0KTtcbiAgICAgIGNvbnN0IGF1dG8gPSBvd25lZFBpcGV0dGVzLmhhcyh0cmFpdCk7XG4gICAgICBidG4uY2xhc3NMaXN0LnRvZ2dsZSgndGVzdGVkJywgZG9uZSk7XG4gICAgICBidG4uY2xhc3NMaXN0LnRvZ2dsZSgnYXV0by1vd25lZCcsIGF1dG8pO1xuICAgICAgY29uc3Qgc3RhdHVzRWwgPSBidG4ucXVlcnlTZWxlY3RvcignLnRlc3Qtc3RhdHVzJyk7XG4gICAgICBpZiAoc3RhdHVzRWwpIHtcbiAgICAgICAgaWYgKGRvbmUpIHN0YXR1c0VsLnRleHRDb250ZW50ID0gYXV0byA/ICdBVVRPIFx1MjcxMycgOiAnRE9ORSBcdTI3MTMnO1xuICAgICAgICBlbHNlIHtcbiAgICAgICAgICBjb25zdCBkZWYgPSBESUFHTk9TVElDX1RFU1RTLmZpbmQoKGQpID0+IGQuaWQgPT09IHRyYWl0KTtcbiAgICAgICAgICBzdGF0dXNFbC50ZXh0Q29udGVudCA9IGlzQ29hcnNlID8gJ1RFU1QnIDogYFske2RlZj8ua2V5SGludCA/PyAnJ31dYDtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH0pO1xuXG4gICAgLy8gVXBkYXRlIHJpZ2h0IHJlYWRvdXQgcm93c1xuICAgIHRoaXMucmVhZG91dFJvd3NFbC5pbm5lckhUTUwgPSAnJztcbiAgICBmb3IgKGNvbnN0IHQgb2YgRElBR05PU1RJQ19URVNUUykge1xuICAgICAgY29uc3QgaXNSZXYgPSByZXZlYWxlZC5oYXModC5pZCk7XG4gICAgICBjb25zdCByZXMgPSBzcGVjaW1lbi50cmFpdHNbdC5pZF07XG4gICAgICBjb25zdCByb3cgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICAgIHJvdy5jbGFzc05hbWUgPSBgcmVhZG91dC1yb3cke2lzUmV2ID8gJyByZXZlYWxlZCcgOiAnJ31gO1xuICAgICAgcm93LmlubmVySFRNTCA9IGBcbiAgICAgICAgPGRpdiBjbGFzcz1cInJlYWRvdXQtdG9wXCI+XG4gICAgICAgICAgPHNwYW4gY2xhc3M9XCJyZWFkb3V0LWxhYmVsXCI+JHt0LnNob3J0TmFtZX08L3NwYW4+XG4gICAgICAgICAgPHNwYW4gY2xhc3M9XCJyZWFkb3V0LXZhbCAke2lzUmV2ID8gcmVzLnRvbmUgOiAnJ31cIj4ke2lzUmV2ID8gcmVzLmJhZGdlIDogJ1VOVEVTVEVEJ308L3NwYW4+XG4gICAgICAgIDwvZGl2PlxuICAgICAgICAke2lzUmV2ID8gYDxkaXYgY2xhc3M9XCJyZWFkb3V0LW5vdGVcIj4ke3Jlcy5ub3RlfTwvZGl2PmAgOiAnJ31cbiAgICAgIGA7XG4gICAgICB0aGlzLnJlYWRvdXRSb3dzRWwuYXBwZW5kQ2hpbGQocm93KTtcbiAgICB9XG5cbiAgICBpZiAocmV2ZWFsZWQuc2l6ZSA9PT0gMCkge1xuICAgICAgdGhpcy5zb3J0SGludEVsLnRleHRDb250ZW50ID0gJ1J1biBsYWIgdGVzdHMgb24gdGhlIGxlZnQsIHRoZW4gc29ydCBpbnRvIGEgdHJheSBiZWxvdy4nO1xuICAgIH0gZWxzZSBpZiAocmV2ZWFsZWQuc2l6ZSA8IDQpIHtcbiAgICAgIHRoaXMuc29ydEhpbnRFbC50ZXh0Q29udGVudCA9ICdSZWFkeSB0byBzb3J0PyBUYXAgYSB0cmF5IGJlbG93IG9yIGRyYWcgdGhlIHNwZWNpbWVuISc7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuc29ydEhpbnRFbC50ZXh0Q29udGVudCA9ICdGdWxsIHByb2ZpbGUgcmVhZHkhIFBsYWNlIGluIHRoZSBtYXRjaGluZyBzcGVjdHJ1bSB0cmF5Lic7XG4gICAgfVxuICB9XG5cbiAgdXBkYXRlRGlzcnVwdGVkVHJheShkaXNydXB0ZWRUcmF5OiBUcmF5SWQgfCBudWxsKTogdm9pZCB7XG4gICAgY29uc3QgY2FyZHMgPSB0aGlzLnRyYXlHcmlkRWwucXVlcnlTZWxlY3RvckFsbDxIVE1MRWxlbWVudD4oJy5zb3J0LXRyYXknKTtcbiAgICBjYXJkcy5mb3JFYWNoKChjYXJkKSA9PiB7XG4gICAgICBjb25zdCBpZCA9IGNhcmQuZGF0YXNldC50cmF5IGFzIFRyYXlJZDtcbiAgICAgIGNvbnN0IGlzRGlzcnVwdGVkID0gZGlzcnVwdGVkVHJheSA9PT0gaWQ7XG4gICAgICBjYXJkLmNsYXNzTGlzdC50b2dnbGUoJ2Rpc3J1cHRlZCcsIGlzRGlzcnVwdGVkKTtcbiAgICAgIGNvbnN0IG92ZXJsYXkgPSBjYXJkLnF1ZXJ5U2VsZWN0b3IoJy5kZWNvbi1vdmVybGF5Jyk7XG4gICAgICBpZiAob3ZlcmxheSkge1xuICAgICAgICBvdmVybGF5LmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsICFpc0Rpc3J1cHRlZCk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICAvKiogUmV0dXJucyB3aGljaCB0cmF5IHNpdHMgdW5kZXIgdmlld3BvcnQgY29vcmRpbmF0ZXMgKGNsaWVudFgsIGNsaWVudFkpLCBpZiBhbnkgKi9cbiAgaGl0VGVzdFRyYXkoY2xpZW50WDogbnVtYmVyLCBjbGllbnRZOiBudW1iZXIpOiBUcmF5SWQgfCBudWxsIHtcbiAgICBjb25zdCBjYXJkcyA9IHRoaXMudHJheUdyaWRFbC5xdWVyeVNlbGVjdG9yQWxsPEhUTUxFbGVtZW50PignLnNvcnQtdHJheScpO1xuICAgIGZvciAoY29uc3QgY2FyZCBvZiBjYXJkcykge1xuICAgICAgY29uc3QgcmVjdCA9IGNhcmQuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XG4gICAgICBpZiAoXG4gICAgICAgIGNsaWVudFggPj0gcmVjdC5sZWZ0ICYmXG4gICAgICAgIGNsaWVudFggPD0gcmVjdC5yaWdodCAmJlxuICAgICAgICBjbGllbnRZID49IHJlY3QudG9wICYmXG4gICAgICAgIGNsaWVudFkgPD0gcmVjdC5ib3R0b21cbiAgICAgICkge1xuICAgICAgICByZXR1cm4gY2FyZC5kYXRhc2V0LnRyYXkgYXMgVHJheUlkO1xuICAgICAgfVxuICAgIH1cbiAgICByZXR1cm4gbnVsbDtcbiAgfVxuXG4gIGhpZ2hsaWdodERyYWdUcmF5KGhvdmVyZWRUcmF5OiBUcmF5SWQgfCBudWxsKTogdm9pZCB7XG4gICAgY29uc3QgY2FyZHMgPSB0aGlzLnRyYXlHcmlkRWwucXVlcnlTZWxlY3RvckFsbDxIVE1MRWxlbWVudD4oJy5zb3J0LXRyYXknKTtcbiAgICBjYXJkcy5mb3JFYWNoKChjYXJkKSA9PiB7XG4gICAgICBjYXJkLmNsYXNzTGlzdC50b2dnbGUoJ2RyYWctb3ZlcicsIGNhcmQuZGF0YXNldC50cmF5ID09PSBob3ZlcmVkVHJheSk7XG4gICAgfSk7XG4gIH1cblxuICBnZXRUcmF5Q2VudGVyKHRyYXk6IFRyYXlJZCk6IHsgeDogbnVtYmVyOyB5OiBudW1iZXIgfSB8IG51bGwge1xuICAgIGNvbnN0IGNhcmQgPSB0aGlzLnRyYXlHcmlkRWwucXVlcnlTZWxlY3RvcjxIVE1MRWxlbWVudD4oYC5zb3J0LXRyYXlbZGF0YS10cmF5PVwiJHt0cmF5fVwiXWApO1xuICAgIGlmICghY2FyZCkgcmV0dXJuIG51bGw7XG4gICAgY29uc3QgcmVjdCA9IGNhcmQuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XG4gICAgcmV0dXJuIHsgeDogcmVjdC5sZWZ0ICsgcmVjdC53aWR0aCAqIDAuNSwgeTogcmVjdC50b3AgKyByZWN0LmhlaWdodCAqIDAuNSB9O1xuICB9XG5cbiAgc2hvd1RvYXN0KG1lc3NhZ2U6IHN0cmluZywga2luZDogJ2dvb2QnIHwgJ211dGF0ZScgfCAncmFyZScgfCAnaW5mbycgPSAnaW5mbycsIGR1cmF0aW9uTXMgPSAzNDAwKTogdm9pZCB7XG4gICAgdGhpcy50b2FzdEJhbm5lci50ZXh0Q29udGVudCA9IG1lc3NhZ2U7XG4gICAgdGhpcy50b2FzdEJhbm5lci5jbGFzc05hbWUgPSAndmlzaWJsZSc7XG4gICAgaWYgKGtpbmQgPT09ICdnb29kJykgdGhpcy50b2FzdEJhbm5lci5jbGFzc0xpc3QuYWRkKCd0b2FzdC1nb29kJyk7XG4gICAgaWYgKGtpbmQgPT09ICdtdXRhdGUnKSB0aGlzLnRvYXN0QmFubmVyLmNsYXNzTGlzdC5hZGQoJ3RvYXN0LW11dGF0ZScpO1xuICAgIGlmIChraW5kID09PSAncmFyZScpIHRoaXMudG9hc3RCYW5uZXIuY2xhc3NMaXN0LmFkZCgndG9hc3QtcmFyZScpO1xuXG4gICAgaWYgKHRoaXMudG9hc3RUaW1lciAhPT0gbnVsbCkge1xuICAgICAgd2luZG93LmNsZWFyVGltZW91dCh0aGlzLnRvYXN0VGltZXIpO1xuICAgIH1cbiAgICB0aGlzLnRvYXN0VGltZXIgPSB3aW5kb3cuc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICB0aGlzLnRvYXN0QmFubmVyLmNsYXNzTGlzdC5yZW1vdmUoJ3Zpc2libGUnKTtcbiAgICAgIHRoaXMudG9hc3RUaW1lciA9IG51bGw7XG4gICAgfSwgZHVyYXRpb25Ncyk7XG4gIH1cblxuICBzaG93TWFzY290QnViYmxlKHRpdGxlOiBzdHJpbmcsIHF1b3RlOiBzdHJpbmcsIGR1cmF0aW9uTXMgPSAzNjAwKTogdm9pZCB7XG4gICAgdGhpcy5tYXNjb3RCdWJibGUuaW5uZXJIVE1MID0gYDxzdHJvbmc+JHt0aXRsZX08L3N0cm9uZz4ke3F1b3RlfWA7XG4gICAgdGhpcy5tYXNjb3RCdWJibGUuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgaWYgKHRoaXMubWFzY290VGltZXIgIT09IG51bGwpIHtcbiAgICAgIHdpbmRvdy5jbGVhclRpbWVvdXQodGhpcy5tYXNjb3RUaW1lcik7XG4gICAgfVxuICAgIHRoaXMubWFzY290VGltZXIgPSB3aW5kb3cuc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICB0aGlzLm1hc2NvdEJ1YmJsZS5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMubWFzY290VGltZXIgPSBudWxsO1xuICAgIH0sIGR1cmF0aW9uTXMpO1xuICB9XG5cbiAgc2hvd1JvdW5kU3VtbWFyeShcbiAgICByb3VuZDogbnVtYmVyLFxuICAgIHNvcnRlZEluUm91bmQ6IG51bWJlcixcbiAgICByYXJlc0luUm91bmQ6IG51bWJlcixcbiAgICByb3VuZEJvbnVzUnA6IG51bWJlcixcbiAgICBjdXJyZW50UnA6IG51bWJlcixcbiAgICBvd25lZFBpcGV0dGVzOiBTZXQ8VHJhaXRJZD4sXG4gICk6IHZvaWQge1xuICAgIHRoaXMucm91bmRNb2RhbFRpdGxlLnRleHRDb250ZW50ID0gYFJvdW5kICR7cm91bmR9IENvbXBsZXRlIWA7XG4gICAgdGhpcy5tb2RhbFJwLnRleHRDb250ZW50ID0gYCR7Y3VycmVudFJwfSBSUGA7XG4gICAgdGhpcy5yb3VuZFN1bW1hcnlTdHJpcC5pbm5lckhUTUwgPSBgXG4gICAgICA8c3Bhbj5TcGVjaW1lbnMgU29ydGVkOiA8c3Ryb25nPiR7c29ydGVkSW5Sb3VuZH08L3N0cm9uZz48L3NwYW4+XG4gICAgICA8c3Bhbj5SYXJlIERpc2NvdmVyaWVzOiA8c3Ryb25nPiR7cmFyZXNJblJvdW5kfTwvc3Ryb25nPjwvc3Bhbj5cbiAgICAgIDxzcGFuPlJvdW5kIEJvbnVzOiA8c3Ryb25nPiske3JvdW5kQm9udXNScH0gUlA8L3N0cm9uZz48L3NwYW4+XG4gICAgYDtcbiAgICB0aGlzLnJlbmRlclVwZ3JhZGVzKGN1cnJlbnRScCwgb3duZWRQaXBldHRlcyk7XG4gICAgdGhpcy5yb3VuZE1vZGFsLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICB9XG5cbiAgcmVuZGVyVXBncmFkZXMoY3VycmVudFJwOiBudW1iZXIsIG93bmVkUGlwZXR0ZXM6IFNldDxUcmFpdElkPik6IHZvaWQge1xuICAgIHRoaXMubW9kYWxScC50ZXh0Q29udGVudCA9IGAke2N1cnJlbnRScH0gUlBgO1xuICAgIHRoaXMudXBncmFkZUdyaWQuaW5uZXJIVE1MID0gJyc7XG5cbiAgICBmb3IgKGNvbnN0IHVwIG9mIFBJUEVUVEVfVVBHUkFERVMpIHtcbiAgICAgIGNvbnN0IG93bmVkID0gb3duZWRQaXBldHRlcy5oYXModXAuaWQpO1xuICAgICAgY29uc3QgY2FuQWZmb3JkID0gY3VycmVudFJwID49IHVwLmNvc3Q7XG4gICAgICBjb25zdCBjYXJkID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgICBjYXJkLmNsYXNzTmFtZSA9IGB1cGdyYWRlLWNhcmQke293bmVkID8gJyBvd25lZCcgOiAnJ31gO1xuICAgICAgY2FyZC5pbm5lckhUTUwgPSBgXG4gICAgICAgIDxkaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cInVwZ3JhZGUtbmFtZVwiIHN0eWxlPVwiY29sb3I6JHt1cC5jb2xvckhleH1cIj4ke3VwLm5hbWV9PC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cInVwZ3JhZGUtZGVzY1wiPiR7dXAuZGVzY3JpcHRpb259PC9kaXY+XG4gICAgICAgIDwvZGl2PlxuICAgICAgICA8YnV0dG9uIHR5cGU9XCJidXR0b25cIiBjbGFzcz1cInVwZ3JhZGUtYnV5LWJ0biR7b3duZWQgPyAnIGluc3RhbGxlZCcgOiAnJ31cIiAke1xuICAgICAgICAgIG93bmVkIHx8ICFjYW5BZmZvcmQgPyAnZGlzYWJsZWQnIDogJydcbiAgICAgICAgfT5cbiAgICAgICAgICAke293bmVkID8gJ0lOU1RBTExFRCBcdTI3MTMnIDogYEhJUkUgXHUwMEI3ICR7dXAuY29zdH0gUlBgfVxuICAgICAgICA8L2J1dHRvbj5cbiAgICAgIGA7XG4gICAgICBjb25zdCBidG4gPSBjYXJkLnF1ZXJ5U2VsZWN0b3IoJ2J1dHRvbicpO1xuICAgICAgaWYgKGJ0biAmJiAhb3duZWQpIHtcbiAgICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5jYi5vbkJ1eVBpcGV0dGUodXAuaWQpKTtcbiAgICAgIH1cbiAgICAgIHRoaXMudXBncmFkZUdyaWQuYXBwZW5kQ2hpbGQoY2FyZCk7XG4gICAgfVxuICB9XG59XG4iXSwKICAibWFwcGluZ3MiOiAiOzs7Ozs7Ozs7Ozs7Ozs7Ozs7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Y0FBTSxLQUFLLFVBQVU7QUFDckIsaUJBQVMsSUFBSSxHQUFHLElBQUksT0FBTyxLQUFLO0FBQzlCLGdCQUFNLFFBQVEsRUFBRTtBQUFBLFFBQ2xCO0FBQUEsTUFDRjtBQUFBLE1BQ0EsUUFBUTtBQUNOLGFBQUssTUFBTSxNQUFNLFVBQVU7QUFBQSxNQUM3QjtBQUFBLE1BQ0EsU0FBUztBQUNQLGFBQUssTUFBTSxPQUFPLFVBQVU7QUFBQSxNQUM5QjtBQUFBLE1BQ0EsV0FBVztBQUNULGNBQU0sU0FBUztBQUFBLE1BQ2pCO0FBQUEsTUFDQSxRQUFRLE9BQU87QUFDYixjQUFNLGtCQUFrQixPQUFPLEtBQUs7QUFBQSxNQUN0QztBQUFBLE1BQ0EsYUFBYSxNQUFNO0FBQ2pCLGNBQU0sYUFBYSxJQUFJO0FBQUEsTUFDekI7QUFBQSxNQUNBLG9CQUFvQjtBQUNsQixjQUFNLGtCQUFrQjtBQUFBLE1BQzFCO0FBQUEsSUFDRjtBQUFBLEVBQ0Y7QUFFQSxPQUFLLEtBQUs7IiwKICAibmFtZXMiOiBbImltcG9ydF9waGFzZXIiLCAiUGhhc2VyIiwgIlBoYXNlciJdCn0K
