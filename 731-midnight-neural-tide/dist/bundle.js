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

  // ../tmp/pf-build-phaser-shim-lO2YKk/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-lO2YKk/phaser-global-shim.cjs"(exports, module) {
      module.exports = globalThis.Phaser;
    }
  });

  // src/main.ts
  var import_phaser2 = __toESM(require_phaser_global_shim());

  // src/simulation.ts
  var HOURS_PER_REAL_SECOND = 0.4;
  var TOTAL_CYCLE_HOURS = 72;
  var NODE_CONNECTIONS = [
    [0, 1],
    [0, 2],
    [0, 5],
    [1, 3],
    [1, 5],
    [2, 4],
    [2, 5],
    [3, 5],
    [3, 6],
    [4, 5],
    [4, 6],
    [5, 6]
  ];
  function createInitialNodes() {
    return [
      { id: "prefrontal", name: "Prefrontal Hub", role: "study", nx: 0.28, ny: 0.3, waste: 12, engrams: 10, boostTimer: 0, pulsePhase: 0 },
      { id: "hippocampus", name: "Hippocampus", role: "memory", nx: 0.72, ny: 0.3, waste: 10, engrams: 14, boostTimer: 0, pulsePhase: 1.1 },
      { id: "sensory", name: "Sensory Cortex", role: "study", nx: 0.18, ny: 0.56, waste: 14, engrams: 8, boostTimer: 0, pulsePhase: 2.2 },
      { id: "motor", name: "Motor Reflex", role: "relay", nx: 0.82, ny: 0.56, waste: 11, engrams: 6, boostTimer: 0, pulsePhase: 3.1 },
      { id: "aqueduct", name: "Glymphatic Duct", role: "flush", nx: 0.32, ny: 0.74, waste: 8, engrams: 5, boostTimer: 0, pulsePhase: 4 },
      { id: "thalamus", name: "Thalamic Core", role: "relay", nx: 0.5, ny: 0.51, waste: 12, engrams: 12, boostTimer: 0, pulsePhase: 5 },
      { id: "visual", name: "Visual Cortex", role: "memory", nx: 0.68, ny: 0.74, waste: 10, engrams: 9, boostTimer: 0, pulsePhase: 5.8 }
    ];
  }
  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }
  var CircadianSim = class {
    state;
    miniGameRotation = ["plaque", "axon", "recall"];
    miniGameIndex = 0;
    constructor() {
      this.state = this.createInitialState();
    }
    createInitialState() {
      return {
        screen: "title",
        outcome: "none",
        collapseReason: "",
        mode: "study",
        speed: 1,
        hours: 0,
        focus: 96,
        waste: 12,
        stm: 14,
        ltm: 0,
        fatigue: 10,
        cellShrink: 0,
        caffeineCharges: 3,
        caffeineRemainingH: 0,
        caffeinePendingRebound: false,
        anchorCharges: 3,
        anchorRemainingH: 0,
        overloadCooldownH: 0,
        criticalWasteH: 0,
        miniGameActive: false,
        miniGamesCleared: 0,
        peakWaste: 12,
        score: 0,
        grade: "B",
        nodes: createInitialNodes(),
        lastDayIndex: 0
      };
    }
    reset(startPlaying = true) {
      this.state = this.createInitialState();
      this.state.screen = startPlaying ? "playing" : "title";
      this.miniGameIndex = 0;
    }
    getTimeOfDay() {
      const shifted = this.state.hours + 6;
      const day = Math.min(3, Math.floor(this.state.hours / 24) + 1);
      const clockHour = shifted % 24;
      const isNight = clockHour >= 21 || clockHour < 6;
      let label = "DAYLIGHT";
      if (clockHour >= 6 && clockHour < 12) label = "MORNING";
      else if (clockHour >= 12 && clockHour < 17) label = "AFTERNOON";
      else if (clockHour >= 17 && clockHour < 21) label = "EVENING";
      else label = "NIGHT";
      return { day, clockHour, isNight, label };
    }
    setMode(mode) {
      this.state.mode = mode;
    }
    setSpeed(speed) {
      this.state.speed = speed;
    }
    useCaffeine() {
      const s = this.state;
      if (s.screen !== "playing" || s.miniGameActive || s.caffeineCharges <= 0 || s.caffeineRemainingH > 0.5) {
        return false;
      }
      s.caffeineCharges -= 1;
      s.caffeineRemainingH = 6;
      s.caffeinePendingRebound = true;
      s.focus = clamp(s.focus + 22, 0, 100);
      s.fatigue = clamp(s.fatigue - 10, 0, 100);
      return true;
    }
    useAnchor() {
      const s = this.state;
      if (s.screen !== "playing" || s.miniGameActive || s.anchorCharges <= 0 || s.anchorRemainingH > 0.5) {
        return false;
      }
      s.anchorCharges -= 1;
      s.anchorRemainingH = 8;
      return true;
    }
    /** Direct player interaction when clicking/tapping one of the 7 cortical nodes */
    interactNode(nodeId) {
      const s = this.state;
      if (s.screen !== "playing" || s.miniGameActive) return null;
      const node = s.nodes.find((n) => n.id === nodeId);
      if (!node) return null;
      node.boostTimer = 2.6;
      if (s.mode === "study") {
        const focusFactor = 0.5 + s.focus / 100 * 0.7;
        const gain = +(5.5 * focusFactor * (node.role === "study" ? 1.25 : 1)).toFixed(1);
        s.stm = clamp(s.stm + gain, 0, 100);
        node.engrams = clamp(node.engrams + 22, 0, 100);
        node.waste = clamp(node.waste + 4.5, 0, 100);
        s.waste = clamp(s.waste + 1.8, 0, 100);
        s.fatigue = clamp(s.fatigue + 1.2, 0, 100);
        this.recomputeScore();
        return { label: `+${Math.round(gain)} STM`, color: "#fbbf24", effect: "study" };
      } else if (s.mode === "deep") {
        const flushMult = s.caffeineRemainingH > 0 ? 0.6 : 1;
        const cleared = +(6.5 * flushMult * (node.role === "flush" ? 1.35 : 1)).toFixed(1);
        node.waste = clamp(node.waste - cleared * 2.2, 0, 100);
        s.waste = clamp(s.waste - cleared * 0.55, 0, 100);
        s.fatigue = clamp(s.fatigue - 2.2 * flushMult, 0, 100);
        this.recomputeScore();
        return { label: `-${Math.round(cleared * 0.55)}% WASTE`, color: "#4de8ff", effect: "deep" };
      } else {
        const conv = Math.min(s.stm, 8 * (node.role === "memory" ? 1.35 : 1));
        if (conv > 0.5) {
          s.stm = clamp(s.stm - conv, 0, 100);
          s.ltm = +(s.ltm + conv * 1.15).toFixed(1);
          node.engrams = clamp(node.engrams - 25, 0, 100);
          s.focus = clamp(s.focus + 3, 0, 100);
          this.recomputeScore();
          return { label: `+${Math.round(conv * 1.15)} LTM`, color: "#c084fc", effect: "rem" };
        } else {
          s.focus = clamp(s.focus + 4, 0, 100);
          return { label: "+4% FOCUS", color: "#c084fc", effect: "rem" };
        }
      }
    }
    nextMiniGameType() {
      const t = this.miniGameRotation[this.miniGameIndex % this.miniGameRotation.length];
      this.miniGameIndex += 1;
      return t;
    }
    resolveMiniGame(success) {
      const s = this.state;
      s.miniGameActive = false;
      s.overloadCooldownH = 7.5;
      if (success) {
        s.miniGamesCleared += 1;
        s.waste = clamp(s.waste - 20, 0, 100);
        s.focus = clamp(s.focus + 15, 0, 100);
        s.ltm = +(s.ltm + 12).toFixed(1);
        for (const n of s.nodes) {
          n.waste = clamp(n.waste - 22, 0, 100);
        }
      } else {
        s.waste = clamp(s.waste + 7, 0, 100);
        s.focus = clamp(s.focus - 12, 0, 100);
      }
      this.recomputeScore();
    }
    recomputeScore() {
      const s = this.state;
      s.score = Math.round(s.ltm * 10 + s.focus * 2.5 + s.miniGamesCleared * 75);
      if (s.outcome === "collapse") {
        s.grade = "F";
      } else if (s.score >= 2200 && s.focus >= 65) {
        s.grade = "S";
      } else if (s.score >= 1500 && s.focus >= 45) {
        s.grade = "A";
      } else if (s.score >= 900) {
        s.grade = "B";
      } else {
        s.grade = "C";
      }
    }
    /** Advance simulation by dt real seconds */
    update(dtRealSeconds) {
      const events = [];
      const s = this.state;
      const targetShrink = s.screen === "playing" && s.mode === "deep" ? 1 : 0;
      s.cellShrink += (targetShrink - s.cellShrink) * Math.min(1, dtRealSeconds * 2.8);
      for (const node of s.nodes) {
        node.pulsePhase += dtRealSeconds * (s.mode === "study" ? 2.6 : s.mode === "deep" ? 1.1 : 1.9);
        if (node.boostTimer > 0) {
          node.boostTimer = Math.max(0, node.boostTimer - dtRealSeconds);
        }
      }
      if (s.screen !== "playing" || s.miniGameActive || s.speed === 0) {
        return events;
      }
      const dh = dtRealSeconds * HOURS_PER_REAL_SECOND * s.speed;
      s.hours = Math.min(TOTAL_CYCLE_HOURS, s.hours + dh);
      const dayIdx = Math.floor(s.hours / 24);
      if (dayIdx > s.lastDayIndex && dayIdx < 3) {
        s.lastDayIndex = dayIdx;
        s.caffeineCharges = Math.min(4, s.caffeineCharges + 1);
        s.anchorCharges = Math.min(4, s.anchorCharges + 1);
        events.push({
          type: "day_change",
          message: `Day ${dayIdx + 1} begins! +1 Caffeine Patch & +1 Memory Anchor`
        });
      }
      if (s.caffeineRemainingH > 0) {
        s.caffeineRemainingH = Math.max(0, s.caffeineRemainingH - dh);
        if (s.caffeineRemainingH === 0 && s.caffeinePendingRebound) {
          s.caffeinePendingRebound = false;
          s.waste = clamp(s.waste + 7.5, 0, 100);
          s.fatigue = clamp(s.fatigue + 6, 0, 100);
          events.push({
            type: "caffeine_rebound",
            message: "Caffeine Patch wore off: adenosine rebound (+Waste & +Fatigue)"
          });
        }
      }
      if (s.anchorRemainingH > 0) {
        s.anchorRemainingH = Math.max(0, s.anchorRemainingH - dh);
      }
      if (s.overloadCooldownH > 0) {
        s.overloadCooldownH = Math.max(0, s.overloadCooldownH - dh);
      }
      const { isNight } = this.getTimeOfDay();
      const caffeineActive = s.caffeineRemainingH > 0;
      const anchorActive = s.anchorRemainingH > 0;
      if (s.mode === "study") {
        const dayBonus = isNight ? 0.85 : 1.2;
        const focusFactor = 0.25 + s.focus / 100 * 0.95;
        const stmGain = 7.4 * dayBonus * focusFactor;
        const wasteGain = 5.4 * (caffeineActive ? 1.15 : 1);
        const fatigueGain = 5.2 * (caffeineActive ? 0.35 : 1);
        const focusDrain = (1.6 + s.waste / 100 * 4.4 + s.fatigue / 100 * 4) * (caffeineActive ? 0.3 : 1);
        s.stm = clamp(s.stm + stmGain * dh, 0, 100);
        s.waste = clamp(s.waste + wasteGain * dh, 0, 100);
        s.fatigue = clamp(s.fatigue + fatigueGain * dh, 0, 100);
        s.focus = clamp(s.focus - focusDrain * dh, 0, 100);
      } else if (s.mode === "deep") {
        const nightBonus = isNight ? 1.25 : 0.92;
        const cafPenalty = caffeineActive ? 0.55 : 1;
        const flushRate = 13.5 * nightBonus * cafPenalty;
        const fatigueRec = 11 * nightBonus * cafPenalty;
        const focusRec = 4.2 * nightBonus;
        s.waste = clamp(s.waste - flushRate * dh, 0, 100);
        s.fatigue = clamp(s.fatigue - fatigueRec * dh, 0, 100);
        s.focus = clamp(s.focus + focusRec * dh, 0, 100);
      } else {
        const nightBonus = isNight ? 1.22 : 0.95;
        const wastePenalty = s.waste > 65 ? 0.5 : 1;
        const anchorBonus = anchorActive ? 1.18 : 1;
        const convertRate = 11.5 * nightBonus * wastePenalty * anchorBonus;
        const actualConvert = Math.min(s.stm, convertRate * dh);
        s.stm = clamp(s.stm - actualConvert, 0, 100);
        s.ltm = +(s.ltm + actualConvert * 1.15).toFixed(2);
        s.focus = clamp(s.focus + 9.2 * nightBonus * dh, 0, 100);
        s.fatigue = clamp(s.fatigue - 5.2 * nightBonus * dh, 0, 100);
        s.waste = clamp(s.waste - 1.8 * dh, 0, 100);
      }
      if (!anchorActive && s.waste > 62 && s.stm > 0 && s.mode !== "rem") {
        const decayRate = (s.waste - 62) / 38 * 4.2;
        s.stm = clamp(s.stm - decayRate * dh, 0, 100);
      }
      for (const node of s.nodes) {
        const targetWaste = clamp(s.waste + Math.sin(node.pulsePhase * 0.5) * 8, 0, 100);
        node.waste += (targetWaste - node.waste) * Math.min(1, dh * 0.8);
        const targetEngram = clamp(s.stm * (node.role === "memory" ? 1.15 : 0.9), 0, 100);
        node.engrams += (targetEngram - node.engrams) * Math.min(1, dh * 0.9);
      }
      if (s.waste > s.peakWaste) {
        s.peakWaste = s.waste;
      }
      if (s.waste >= 74 && s.overloadCooldownH <= 0) {
        s.miniGameActive = true;
        const mg = this.nextMiniGameType();
        events.push({
          type: "overload_trigger",
          miniGame: mg,
          message: "Synaptic Overload! Clear the neural disruption to stabilize the cortex."
        });
      }
      if (s.waste >= 98.5) {
        s.criticalWasteH += dh;
      } else {
        s.criticalWasteH = Math.max(0, s.criticalWasteH - dh * 1.5);
      }
      if (s.focus <= 0.1) {
        s.focus = 0;
        s.screen = "gameover";
        s.outcome = "collapse";
        s.collapseReason = "Reaction speed and focus collapsed from extreme sleep deprivation.";
        this.recomputeScore();
        events.push({ type: "game_end", message: s.collapseReason });
        return events;
      }
      if (s.criticalWasteH >= 3.2) {
        s.screen = "gameover";
        s.outcome = "collapse";
        s.collapseReason = "Toxic beta-amyloid accumulation overwhelmed cortical synapses.";
        this.recomputeScore();
        events.push({ type: "game_end", message: s.collapseReason });
        return events;
      }
      if (s.hours >= TOTAL_CYCLE_HOURS) {
        s.hours = TOTAL_CYCLE_HOURS;
        s.screen = "gameover";
        s.outcome = "win";
        this.recomputeScore();
        events.push({ type: "game_end", message: "72-Hour Circadian Cycle Completed!" });
        return events;
      }
      this.recomputeScore();
      return events;
    }
  };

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
  var NeuralAudio = class {
    mgr;
    bgmStarted = false;
    lastWarnTime = 0;
    constructor() {
      this.mgr = createAudio({
        bgmVolume: 0.42,
        sfxVolume: 0.65,
        muteStorageKey: "midnight_neural_tide_muted"
      });
      void this.mgr.load({
        bgm: "assets/audio/ambient_neural.mp3"
      });
    }
    unlockAndStartBgm() {
      this.mgr.unlock();
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.mgr.playBgm("bgm", { loop: true, volume: 0.42, fadeMs: 900 });
      }
    }
    toggleMute() {
      this.mgr.unlock();
      const muted = this.mgr.toggleMute();
      if (!muted && !this.bgmStarted) {
        this.unlockAndStartBgm();
      }
      return muted;
    }
    isMuted() {
      return this.mgr.isMuted();
    }
    getBus() {
      if (this.mgr.isMuted()) return null;
      const ctx = this.mgr.context;
      const out = this.mgr.sfxGain;
      if (!ctx || !out || ctx.state === "suspended") return null;
      return { ctx, out };
    }
    playClick() {
      const bus = this.getBus();
      if (!bus) return;
      const { ctx, out } = bus;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(760, now + 0.06);
      gain.gain.setValueAtTime(0.16, now);
      gain.gain.exponentialRampToValueAtTime(1e-3, now + 0.08);
      osc.connect(gain);
      gain.connect(out);
      osc.start(now);
      osc.stop(now + 0.09);
    }
    playStudySpark() {
      const bus = this.getBus();
      if (!bus) return;
      const { ctx, out } = bus;
      const now = ctx.currentTime;
      [587.33, 880].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(freq, now + i * 0.035);
        gain.gain.setValueAtTime(0.12, now + i * 0.035);
        gain.gain.exponentialRampToValueAtTime(1e-3, now + i * 0.035 + 0.16);
        osc.connect(gain);
        gain.connect(out);
        osc.start(now + i * 0.035);
        osc.stop(now + i * 0.035 + 0.18);
      });
    }
    playFlushWhoosh() {
      const bus = this.getBus();
      if (!bus) return;
      const { ctx, out } = bus;
      const now = ctx.currentTime;
      const bufferSize = Math.floor(ctx.sampleRate * 0.36);
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.sin(i / bufferSize * Math.PI);
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;
      const filter = ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(280, now);
      filter.frequency.exponentialRampToValueAtTime(920, now + 0.16);
      filter.frequency.exponentialRampToValueAtTime(340, now + 0.35);
      filter.Q.value = 1.6;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.24, now);
      gain.gain.exponentialRampToValueAtTime(1e-3, now + 0.36);
      noise.connect(filter);
      filter.connect(gain);
      gain.connect(out);
      noise.start(now);
    }
    playRemChime() {
      const bus = this.getBus();
      if (!bus) return;
      const { ctx, out } = bus;
      const now = ctx.currentTime;
      const notes = [440, 554.37, 659.25];
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        const t = now + idx * 0.055;
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.11, t);
        gain.gain.exponentialRampToValueAtTime(1e-3, t + 0.34);
        osc.connect(gain);
        gain.connect(out);
        osc.start(t);
        osc.stop(t + 0.36);
      });
    }
    playToolUse(kind) {
      const bus = this.getBus();
      if (!bus) return;
      const { ctx, out } = bus;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      if (kind === "caffeine") {
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(260, now);
        osc.frequency.exponentialRampToValueAtTime(640, now + 0.18);
        gain.gain.setValueAtTime(0.1, now);
        gain.gain.exponentialRampToValueAtTime(1e-3, now + 0.22);
      } else {
        osc.type = "sine";
        osc.frequency.setValueAtTime(740, now);
        osc.frequency.exponentialRampToValueAtTime(370, now + 0.24);
        gain.gain.setValueAtTime(0.16, now);
        gain.gain.exponentialRampToValueAtTime(1e-3, now + 0.28);
      }
      osc.connect(gain);
      gain.connect(out);
      osc.start(now);
      osc.stop(now + 0.3);
    }
    playWarningPulse() {
      const bus = this.getBus();
      if (!bus) return;
      const { ctx, out } = bus;
      const now = ctx.currentTime;
      if (now - this.lastWarnTime < 1.1) return;
      this.lastWarnTime = now;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(145, now);
      osc.frequency.exponentialRampToValueAtTime(88, now + 0.26);
      gain.gain.setValueAtTime(0.2, now);
      gain.gain.exponentialRampToValueAtTime(1e-3, now + 0.28);
      osc.connect(gain);
      gain.connect(out);
      osc.start(now);
      osc.stop(now + 0.3);
    }
    playMiniGameTone(index) {
      const bus = this.getBus();
      if (!bus) return;
      const { ctx, out } = bus;
      const now = ctx.currentTime;
      const scale = [392, 493.88, 587.33, 739.99];
      const freq = scale[index % scale.length];
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.18, now);
      gain.gain.exponentialRampToValueAtTime(1e-3, now + 0.26);
      osc.connect(gain);
      gain.connect(out);
      osc.start(now);
      osc.stop(now + 0.28);
    }
    playPlaquePop() {
      const bus = this.getBus();
      if (!bus) return;
      const { ctx, out } = bus;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(320, now);
      osc.frequency.exponentialRampToValueAtTime(860, now + 0.08);
      gain.gain.setValueAtTime(0.18, now);
      gain.gain.exponentialRampToValueAtTime(1e-3, now + 0.1);
      osc.connect(gain);
      gain.connect(out);
      osc.start(now);
      osc.stop(now + 0.11);
    }
    playSuccess() {
      const bus = this.getBus();
      if (!bus) return;
      const { ctx, out } = bus;
      const now = ctx.currentTime;
      [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "triangle";
        const t = now + i * 0.07;
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.14, t);
        gain.gain.exponentialRampToValueAtTime(1e-3, t + 0.42);
        osc.connect(gain);
        gain.connect(out);
        osc.start(t);
        osc.stop(t + 0.45);
      });
    }
    playCollapse() {
      const bus = this.getBus();
      if (!bus) return;
      const { ctx, out } = bus;
      const now = ctx.currentTime;
      [311.13, 261.63, 196, 130.81].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sawtooth";
        const t = now + i * 0.11;
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.11, t);
        gain.gain.exponentialRampToValueAtTime(1e-3, t + 0.35);
        osc.connect(gain);
        gain.connect(out);
        osc.start(t);
        osc.stop(t + 0.38);
      });
    }
  };

  // src/minigames.ts
  var MiniGameController = class {
    modal;
    titleEl;
    instEl;
    timerEl;
    arenaEl;
    audio;
    active = false;
    timeLeft = 0;
    tickId = null;
    seqTimeouts = [];
    onComplete;
    constructor(audio) {
      this.audio = audio;
      this.modal = document.getElementById("minigame-modal");
      this.titleEl = document.getElementById("mg-title");
      this.instEl = document.getElementById("mg-inst");
      this.timerEl = document.getElementById("mg-timer");
      this.arenaEl = document.getElementById("mg-arena");
    }
    isActive() {
      return this.active;
    }
    start(type, onComplete) {
      this.cleanup();
      this.active = true;
      this.onComplete = onComplete;
      this.modal.classList.remove("hidden");
      this.audio.playWarningPulse();
      if (type === "axon") {
        this.startAxonSorting();
      } else if (type === "plaque") {
        this.startPlaqueClearing();
      } else {
        this.startMemoryRecall();
      }
      this.tickId = window.setInterval(() => {
        if (!this.active) return;
        this.timeLeft = Math.max(0, this.timeLeft - 0.1);
        this.timerEl.textContent = `${this.timeLeft.toFixed(1)}s`;
        if (this.timeLeft <= 0) {
          this.finish(false, "Synaptic overload timed out! (+Waste, -Focus)");
        }
      }, 100);
    }
    forceClose() {
      this.cleanup();
      this.modal.classList.add("hidden");
    }
    cleanup() {
      this.active = false;
      if (this.tickId !== null) {
        window.clearInterval(this.tickId);
        this.tickId = null;
      }
      for (const id of this.seqTimeouts) {
        window.clearTimeout(id);
      }
      this.seqTimeouts = [];
      this.arenaEl.innerHTML = "";
    }
    finish(success, summary) {
      if (!this.active) return;
      const cb = this.onComplete;
      this.cleanup();
      this.modal.classList.add("hidden");
      if (success) this.audio.playSuccess();
      else this.audio.playCollapse();
      if (cb) cb(success, summary);
    }
    /* 1. AXON SORTING: Connect 4 matching neural pathway pairs */
    startAxonSorting() {
      this.timeLeft = 18;
      this.titleEl.textContent = "Axon Sorting";
      this.instEl.textContent = "Tap a left terminal, then its matching right neurotransmitter pair.";
      this.timerEl.textContent = "18.0s";
      const pairs = [
        { key: "\u03B1", color: "#4de8ff" },
        { key: "\u03B2", color: "#c084fc" },
        { key: "\u03B3", color: "#fbbf24" },
        { key: "\u03B4", color: "#34d399" }
      ];
      const leftOrder = [...pairs].sort(() => Math.random() - 0.5);
      const rightOrder = [...pairs].sort(() => Math.random() - 0.5);
      const board = document.createElement("div");
      board.className = "axon-board";
      const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      svg.setAttribute("class", "axon-svg");
      board.appendChild(svg);
      const leftCol = document.createElement("div");
      leftCol.className = "axon-col";
      const rightCol = document.createElement("div");
      rightCol.className = "axon-col";
      let selectedLeft = null;
      let matchedCount = 0;
      const drawBridge = (btnA, btnB, color) => {
        const bRect = board.getBoundingClientRect();
        const aRect = btnA.getBoundingClientRect();
        const cRect = btnB.getBoundingClientRect();
        const x1 = aRect.right - bRect.left;
        const y1 = aRect.top + aRect.height / 2 - bRect.top;
        const x2 = cRect.left - bRect.left;
        const y2 = cRect.top + cRect.height / 2 - bRect.top;
        const line = document.createElementNS("http://www.w3.org/2000/svg", "path");
        const midX = (x1 + x2) / 2;
        line.setAttribute("d", `M ${x1} ${y1} C ${midX} ${y1}, ${midX} ${y2}, ${x2} ${y2}`);
        line.setAttribute("stroke", color);
        line.setAttribute("stroke-width", "4");
        line.setAttribute("fill", "none");
        line.setAttribute("stroke-linecap", "round");
        svg.appendChild(line);
      };
      leftOrder.forEach((p, idx) => {
        const btn = document.createElement("button");
        btn.className = "axon-node";
        btn.textContent = p.key;
        btn.style.borderColor = p.color;
        btn.style.color = p.color;
        btn.addEventListener("click", () => {
          if (btn.classList.contains("matched")) return;
          leftCol.querySelectorAll(".axon-node").forEach((el) => el.classList.remove("selected"));
          btn.classList.add("selected");
          selectedLeft = { key: p.key, color: p.color, btn };
          this.audio.playMiniGameTone(idx);
        });
        leftCol.appendChild(btn);
      });
      rightOrder.forEach((p, idx) => {
        const btn = document.createElement("button");
        btn.className = "axon-node";
        btn.textContent = p.key;
        btn.style.borderColor = p.color;
        btn.style.color = p.color;
        btn.addEventListener("click", () => {
          if (btn.classList.contains("matched") || !selectedLeft) return;
          if (selectedLeft.key === p.key) {
            selectedLeft.btn.classList.remove("selected");
            selectedLeft.btn.classList.add("matched");
            btn.classList.add("matched");
            drawBridge(selectedLeft.btn, btn, p.color);
            selectedLeft = null;
            matchedCount += 1;
            this.audio.playMiniGameTone(idx);
            if (matchedCount === pairs.length) {
              this.finish(true, "Axon pathways re-aligned! (-20% Waste, +15% Focus)");
            }
          } else {
            this.audio.playWarningPulse();
            selectedLeft.btn.classList.remove("selected");
            selectedLeft = null;
          }
        });
        rightCol.appendChild(btn);
      });
      board.appendChild(leftCol);
      board.appendChild(rightCol);
      this.arenaEl.appendChild(board);
    }
    /* 2. PLAQUE CLEARING: Tap or sweep away 9 toxic beta-amyloid clumps */
    startPlaqueClearing() {
      this.timeLeft = 14;
      this.titleEl.textContent = "Plaque Clearing";
      this.instEl.textContent = "Tap or sweep across all 9 beta-amyloid clumps to flush them away!";
      this.timerEl.textContent = "14.0s";
      const arena = document.createElement("div");
      arena.className = "plaque-arena";
      const total = 9;
      let remaining = total;
      const clearTarget = (btn) => {
        if (btn.classList.contains("cleared")) return;
        btn.classList.add("cleared");
        remaining -= 1;
        this.audio.playPlaquePop();
        if (remaining <= 0) {
          this.finish(true, "Beta-amyloid plaque flushed! (-20% Waste, +15% Focus)");
        }
      };
      for (let i = 0; i < total; i++) {
        const col = i % 3;
        const row = Math.floor(i / 3);
        const xPct = 18 + col * 32 + (Math.random() * 12 - 6);
        const yPct = 20 + row * 30 + (Math.random() * 10 - 5);
        const btn = document.createElement("button");
        btn.className = "plaque-target";
        btn.style.left = `${xPct}%`;
        btn.style.top = `${yPct}%`;
        btn.setAttribute("aria-label", "Clear Plaque Clump");
        const img = document.createElement("img");
        img.src = "assets/sprites/plaque_clump.png";
        img.alt = "";
        btn.appendChild(img);
        btn.addEventListener("pointerdown", (e) => {
          e.preventDefault();
          clearTarget(btn);
        });
        btn.addEventListener("pointerenter", (e) => {
          if (e.buttons > 0) clearTarget(btn);
        });
        arena.appendChild(btn);
      }
      arena.addEventListener("pointermove", (e) => {
        if (e.buttons === 0 && e.pointerType === "mouse") return;
        const el = document.elementFromPoint(e.clientX, e.clientY);
        if (el && el.classList.contains("plaque-target")) {
          clearTarget(el);
        }
      });
      this.arenaEl.appendChild(arena);
    }
    /* 3. MEMORY RECALL: Watch & repeat a 4-step neural flash sequence */
    startMemoryRecall() {
      this.timeLeft = 18;
      this.titleEl.textContent = "Memory Recall";
      this.instEl.textContent = "Watch the synaptic sequence, then repeat it in order.";
      this.timerEl.textContent = "18.0s";
      const wrap = document.createElement("div");
      wrap.className = "recall-wrap";
      const status = document.createElement("div");
      status.className = "recall-status";
      status.textContent = "Observing neural sequence...";
      const grid = document.createElement("div");
      grid.className = "recall-grid";
      const padSpecs = [
        { label: "THETA", color: "#4de8ff" },
        { label: "ALPHA", color: "#c084fc" },
        { label: "DELTA", color: "#34d399" },
        { label: "GAMMA", color: "#fbbf24" }
      ];
      const sequence = Array.from({ length: 4 }, () => Math.floor(Math.random() * 4));
      let acceptingInput = false;
      let stepIdx = 0;
      const pads = [];
      const flashPad = (index, durationMs = 380) => {
        const pad = pads[index];
        if (!pad) return;
        pad.classList.add("lit");
        this.audio.playMiniGameTone(index);
        const t = window.setTimeout(() => pad.classList.remove("lit"), durationMs);
        this.seqTimeouts.push(t);
      };
      const playSequence = () => {
        acceptingInput = false;
        stepIdx = 0;
        status.textContent = "Watch closely...";
        sequence.forEach((padIdx, i) => {
          const t = window.setTimeout(() => {
            flashPad(padIdx, 360);
            if (i === sequence.length - 1) {
              const readyT = window.setTimeout(() => {
                acceptingInput = true;
                status.textContent = "Your turn! Repeat the 4-step sequence.";
              }, 440);
              this.seqTimeouts.push(readyT);
            }
          }, 480 + i * 540);
          this.seqTimeouts.push(t);
        });
      };
      padSpecs.forEach((spec, idx) => {
        const btn = document.createElement("button");
        btn.className = "recall-pad";
        btn.textContent = spec.label;
        btn.style.borderColor = spec.color;
        btn.style.color = spec.color;
        btn.addEventListener("click", () => {
          if (!acceptingInput) return;
          flashPad(idx, 240);
          if (sequence[stepIdx] === idx) {
            stepIdx += 1;
            if (stepIdx >= sequence.length) {
              acceptingInput = false;
              this.finish(true, "Memory sequence stabilized! (-20% Waste, +15% Focus)");
            } else {
              status.textContent = `Correct! (${stepIdx}/${sequence.length})`;
            }
          } else {
            this.audio.playWarningPulse();
            status.textContent = "Mismatch \u2014 replaying sequence...";
            playSequence();
          }
        });
        pads.push(btn);
        grid.appendChild(btn);
      });
      wrap.appendChild(status);
      wrap.appendChild(grid);
      this.arenaEl.appendChild(wrap);
      playSequence();
    }
  };

  // src/ui.ts
  var UIManager = class {
    sim;
    audio;
    miniGames;
    hudEl;
    titleEl;
    helpEl;
    endgameEl;
    dangerVignette;
    dayEl;
    clockEl;
    timelineFill;
    valFocus;
    barFocus;
    subFocus;
    cardFocus;
    valWaste;
    barWaste;
    subWaste;
    cardWaste;
    valLtm;
    barStm;
    subStm;
    valFatigue;
    barFatigue;
    subFatigue;
    statusBanner;
    purgeBtn;
    pauseBtn;
    muteBtn;
    caffeineBtn;
    caffeineCount;
    caffeineDesc;
    anchorBtn;
    anchorCount;
    anchorDesc;
    modeButtons;
    speedButtons;
    bannerLockTimer = 0;
    prevSpeedBeforePause = 1;
    constructor(sim, audio, miniGames) {
      this.sim = sim;
      this.audio = audio;
      this.miniGames = miniGames;
      this.hudEl = document.getElementById("hud");
      this.titleEl = document.getElementById("title-overlay");
      this.helpEl = document.getElementById("help-modal");
      this.endgameEl = document.getElementById("endgame-modal");
      this.dangerVignette = document.getElementById("danger-vignette");
      this.dayEl = document.getElementById("hud-day");
      this.clockEl = document.getElementById("hud-clock");
      this.timelineFill = document.getElementById("hud-timeline-fill");
      this.valFocus = document.getElementById("val-focus");
      this.barFocus = document.getElementById("bar-focus");
      this.subFocus = document.getElementById("sub-focus");
      this.cardFocus = document.getElementById("card-focus");
      this.valWaste = document.getElementById("val-waste");
      this.barWaste = document.getElementById("bar-waste");
      this.subWaste = document.getElementById("sub-waste");
      this.cardWaste = document.getElementById("card-waste");
      this.valLtm = document.getElementById("val-ltm");
      this.barStm = document.getElementById("bar-stm");
      this.subStm = document.getElementById("sub-stm");
      this.valFatigue = document.getElementById("val-fatigue");
      this.barFatigue = document.getElementById("bar-fatigue");
      this.subFatigue = document.getElementById("sub-fatigue");
      this.statusBanner = document.getElementById("status-banner");
      this.purgeBtn = document.getElementById("btn-purge-alert");
      this.pauseBtn = document.getElementById("btn-pause");
      this.muteBtn = document.getElementById("btn-mute");
      this.caffeineBtn = document.getElementById("btn-caffeine");
      this.caffeineCount = document.getElementById("count-caffeine");
      this.caffeineDesc = document.getElementById("desc-caffeine");
      this.anchorBtn = document.getElementById("btn-anchor");
      this.anchorCount = document.getElementById("count-anchor");
      this.anchorDesc = document.getElementById("desc-anchor");
      this.modeButtons = document.querySelectorAll(".mode-btn");
      this.speedButtons = document.querySelectorAll("[data-speed]");
      this.bindControls();
      this.syncMuteIcon();
    }
    bindControls() {
      document.getElementById("btn-start").addEventListener("click", () => {
        this.startGame();
      });
      document.getElementById("btn-restart").addEventListener("click", () => {
        this.startGame();
      });
      document.getElementById("btn-help").addEventListener("click", () => {
        this.audio.playClick();
        this.helpEl.classList.remove("hidden");
        if (this.sim.state.speed !== 0) {
          this.prevSpeedBeforePause = this.sim.state.speed;
          this.sim.setSpeed(0);
        }
        this.render();
      });
      document.getElementById("btn-close-help").addEventListener("click", () => {
        this.audio.playClick();
        this.helpEl.classList.add("hidden");
        if (this.sim.state.screen === "playing" && this.sim.state.speed === 0) {
          this.sim.setSpeed(this.prevSpeedBeforePause);
        }
        this.render();
      });
      this.pauseBtn.addEventListener("click", () => this.togglePause());
      this.speedButtons.forEach((btn) => {
        btn.addEventListener("click", () => {
          const sp = Number(btn.dataset.speed);
          this.audio.playClick();
          this.prevSpeedBeforePause = sp;
          this.sim.setSpeed(sp);
          this.render();
        });
      });
      this.muteBtn.addEventListener("click", () => {
        this.audio.toggleMute();
        this.syncMuteIcon();
      });
      this.modeButtons.forEach((btn) => {
        btn.addEventListener("click", () => {
          const mode = btn.dataset.mode;
          this.selectMode(mode);
        });
      });
      this.caffeineBtn.addEventListener("click", () => {
        if (this.sim.useCaffeine()) {
          this.audio.playToolUse("caffeine");
          this.showBanner("Caffeine Patch applied! +Focus & slower fatigue (6h)", false, 3);
          this.render();
        }
      });
      this.anchorBtn.addEventListener("click", () => {
        if (this.sim.useAnchor()) {
          this.audio.playToolUse("anchor");
          this.showBanner("Memory Anchor locked! Short-Term Memories protected (8h)", false, 3);
          this.render();
        }
      });
      this.purgeBtn.addEventListener("click", () => {
        if (this.sim.state.screen === "playing" && !this.sim.state.miniGameActive) {
          this.launchMiniGame(this.sim.nextMiniGameType());
        }
      });
      window.addEventListener("keydown", (e) => {
        if (e.code === "KeyM") {
          this.audio.toggleMute();
          this.syncMuteIcon();
          return;
        }
        if (this.sim.state.screen === "title" && (e.code === "Enter" || e.code === "Space")) {
          e.preventDefault();
          this.startGame();
          return;
        }
        if (this.sim.state.screen !== "playing" || this.sim.state.miniGameActive) return;
        if (e.code === "Digit1") this.selectMode("study");
        else if (e.code === "Digit2") this.selectMode("deep");
        else if (e.code === "Digit3") this.selectMode("rem");
        else if (e.code === "KeyQ") this.caffeineBtn.click();
        else if (e.code === "KeyE") this.anchorBtn.click();
        else if (e.code === "Space") {
          e.preventDefault();
          this.togglePause();
        }
      });
    }
    startGame() {
      this.audio.unlockAndStartBgm();
      this.audio.playClick();
      this.miniGames.forceClose();
      this.sim.reset(true);
      this.titleEl.classList.add("hidden");
      this.endgameEl.classList.add("hidden");
      this.helpEl.classList.add("hidden");
      this.hudEl.classList.remove("hidden");
      this.showBanner("Day 1 Morning \xB7 Tap glowing cortical nodes or switch sleep modes anytime", false, 4);
      this.render();
    }
    selectMode(mode) {
      if (this.sim.state.screen !== "playing" || this.sim.state.miniGameActive) return;
      this.audio.unlockAndStartBgm();
      this.sim.setMode(mode);
      if (mode === "study") {
        this.audio.playClick();
        this.showBanner("Wakeful Study: Generating Short-Term Memories (+STM)", false, 2.5);
      } else if (mode === "deep") {
        this.audio.playFlushWhoosh();
        this.showBanner("Deep Sleep: Brain cells shrink \u2014 CSF waves flushing Beta-Amyloid!", false, 2.8);
      } else {
        this.audio.playRemChime();
        this.showBanner("REM Sleep: Consolidating Short-Term Memories into Long-Term Score", false, 2.8);
      }
      this.render();
    }
    togglePause() {
      if (this.sim.state.screen !== "playing" || this.sim.state.miniGameActive) return;
      this.audio.playClick();
      if (this.sim.state.speed === 0) {
        this.sim.setSpeed(this.prevSpeedBeforePause);
      } else {
        this.prevSpeedBeforePause = this.sim.state.speed;
        this.sim.setSpeed(0);
      }
      this.render();
    }
    launchMiniGame(type) {
      this.sim.state.miniGameActive = true;
      this.miniGames.start(type, (success, summary) => {
        this.sim.resolveMiniGame(success);
        this.showBanner(summary, !success, 3.8);
        this.render();
      });
    }
    showBanner(text, warning = false, duration = 2.5) {
      this.statusBanner.textContent = text;
      this.statusBanner.classList.toggle("warning", warning);
      this.bannerLockTimer = duration;
    }
    showEndgame() {
      const s = this.sim.state;
      this.miniGames.forceClose();
      this.endgameEl.classList.remove("hidden");
      const kicker = document.getElementById("end-kicker");
      const title = document.getElementById("end-title");
      const desc = document.getElementById("end-desc");
      if (s.outcome === "win") {
        this.audio.playSuccess();
        kicker.textContent = "72-Hour Cycle Complete";
        title.textContent = "CIRCADIAN HARMONY";
        desc.textContent = `You guided the cortex through all 72 hours with ${Math.round(s.ltm)} consolidated memories and ${Math.round(s.focus)}% final focus.`;
      } else {
        this.audio.playCollapse();
        kicker.textContent = `Neural Collapse at ${s.hours.toFixed(1)}h`;
        title.textContent = "SYNAPTIC COLLAPSE";
        desc.textContent = s.collapseReason || "Extreme sleep deprivation overwhelmed the cortex.";
      }
      document.getElementById("end-score").textContent = String(s.score);
      document.getElementById("end-grade").textContent = s.grade;
      document.getElementById("end-ltm").textContent = String(Math.round(s.ltm));
      document.getElementById("end-mg").textContent = String(s.miniGamesCleared);
    }
    syncMuteIcon() {
      const muted = this.audio.isMuted();
      this.muteBtn.textContent = muted ? "MUTE" : "SFX";
      this.muteBtn.classList.toggle("active", !muted);
    }
    render(dt = 0) {
      const s = this.sim.state;
      if (this.bannerLockTimer > 0) {
        this.bannerLockTimer = Math.max(0, this.bannerLockTimer - dt);
      }
      const tod = this.sim.getTimeOfDay();
      const hh = String(Math.floor(tod.clockHour)).padStart(2, "0");
      const mm = String(Math.floor(tod.clockHour % 1 * 60)).padStart(2, "0");
      this.dayEl.textContent = `DAY ${tod.day} \xB7 ${tod.label}`;
      this.clockEl.textContent = `${hh}:${mm} \xB7 ${s.hours.toFixed(1)}/72h`;
      this.timelineFill.style.width = `${s.hours / TOTAL_CYCLE_HOURS * 100}%`;
      const focusInt = Math.round(s.focus);
      this.valFocus.textContent = `${focusInt}%`;
      this.barFocus.style.width = `${focusInt}%`;
      this.subFocus.textContent = focusInt >= 70 ? "Sharp Reaction" : focusInt >= 35 ? "Sluggish" : "Near Collapse!";
      this.cardFocus.classList.toggle("danger", focusInt < 30);
      const wasteInt = Math.round(s.waste);
      this.valWaste.textContent = `${wasteInt}%`;
      this.barWaste.style.width = `${wasteInt}%`;
      this.subWaste.textContent = wasteInt >= 70 ? "CRITICAL PLAQUE!" : wasteInt >= 45 ? "Accumulating" : "Clear Cortex";
      this.cardWaste.classList.toggle("danger", wasteInt >= 65);
      if (s.screen === "playing" && s.waste >= 62) {
        const ratio = Math.min(1, (s.waste - 62) / 34);
        this.dangerVignette.style.opacity = String(0.35 + ratio * 0.65);
        if (s.waste >= 70 && !s.miniGameActive) {
          this.audio.playWarningPulse();
        }
      } else {
        this.dangerVignette.style.opacity = "0";
      }
      this.valLtm.textContent = `${Math.round(s.ltm)} LTM`;
      this.barStm.style.width = `${Math.round(s.stm)}%`;
      this.subStm.textContent = s.anchorRemainingH > 0 ? `STM: ${Math.round(s.stm)} (Anchored)` : `STM Buffer: ${Math.round(s.stm)}`;
      const fatInt = Math.round(s.fatigue);
      this.valFatigue.textContent = `${fatInt}%`;
      this.barFatigue.style.width = `${fatInt}%`;
      this.subFatigue.textContent = fatInt >= 75 ? "Exhausted" : fatInt >= 45 ? "Drowsy" : "Rested";
      if (this.bannerLockTimer <= 0 && s.screen === "playing") {
        if (s.waste >= 68) {
          this.statusBanner.textContent = "\u26A0 HIGH BETA-AMYLOID! Switch to Deep Sleep (2) or Purge Overload!";
          this.statusBanner.classList.add("warning");
        } else if (s.stm >= 60 && s.mode !== "rem") {
          this.statusBanner.textContent = "Short-Term Memory full \u2014 enter REM Sleep (3) to consolidate score!";
          this.statusBanner.classList.remove("warning");
        } else if (tod.isNight && s.mode === "study") {
          this.statusBanner.textContent = "Night Circadian Window: Deep Sleep & REM gain +25% bonus efficiency.";
          this.statusBanner.classList.remove("warning");
        } else {
          this.statusBanner.textContent = s.mode === "study" ? "Wakeful Study \xB7 Tap cortical nodes for instant +STM bursts" : s.mode === "deep" ? "Deep Sleep \xB7 Brain cells shrunk \u2014 CSF waves flushing metabolic waste" : "REM Sleep \xB7 Converting Short-Term Memories into permanent LTM score";
          this.statusBanner.classList.remove("warning");
        }
      }
      this.purgeBtn.style.display = s.screen === "playing" && !s.miniGameActive && s.waste >= 38 ? "inline-flex" : "none";
      this.modeButtons.forEach((btn) => {
        btn.classList.toggle("active", btn.dataset.mode === s.mode);
      });
      this.pauseBtn.classList.toggle("active", s.speed === 0);
      this.pauseBtn.textContent = s.speed === 0 ? "\u25B6" : "\u23F8";
      this.speedButtons.forEach((btn) => {
        btn.classList.toggle("active", Number(btn.dataset.speed) === s.speed);
      });
      this.caffeineCount.textContent = String(s.caffeineCharges);
      this.caffeineBtn.classList.toggle("active", s.caffeineRemainingH > 0);
      this.caffeineBtn.disabled = s.caffeineCharges <= 0 && s.caffeineRemainingH <= 0;
      this.caffeineDesc.textContent = s.caffeineRemainingH > 0 ? `Active ${s.caffeineRemainingH.toFixed(1)}h` : "+Focus \xB7 Delays Sleep";
      this.anchorCount.textContent = String(s.anchorCharges);
      this.anchorBtn.classList.toggle("active", s.anchorRemainingH > 0);
      this.anchorBtn.disabled = s.anchorCharges <= 0 && s.anchorRemainingH <= 0;
      this.anchorDesc.textContent = s.anchorRemainingH > 0 ? `Shield ${s.anchorRemainingH.toFixed(1)}h` : "Protects STM \xB7 +REM";
    }
  };

  // src/scenes/CortexScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());
  var CortexScene = class extends import_phaser.default.Scene {
    sim;
    audio;
    onNodeFeedback;
    onSimTick;
    bgImage;
    gridGfx;
    axonGfx;
    nodeVisuals = [];
    csfOrbs = [];
    elapsed = 0;
    constructor() {
      super({ key: "CortexScene" });
    }
    bindSystems(sim, audio, onSimTick, onNodeFeedback) {
      this.sim = sim;
      this.audio = audio;
      this.onSimTick = onSimTick;
      this.onNodeFeedback = onNodeFeedback;
    }
    preload() {
      this.load.image("cortex_bg", "assets/backgrounds/cortex_bg.png");
      this.load.image("neuron_node", "assets/sprites/neuron_node.png");
      this.load.image("plaque_clump", "assets/sprites/plaque_clump.png");
      this.load.image("csf_orb", "assets/sprites/csf_orb.png");
      this.load.image("memory_engram", "assets/sprites/memory_engram.png");
    }
    create() {
      this.nodeVisuals = [];
      this.csfOrbs = [];
      this.elapsed = 0;
      this.bgImage = this.add.image(0, 0, "cortex_bg").setOrigin(0.5, 0.5).setDepth(0);
      this.gridGfx = this.add.graphics().setDepth(1);
      this.axonGfx = this.add.graphics().setDepth(2);
      for (let i = 0; i < 14; i++) {
        const sprite = this.add.image(0, 0, "csf_orb").setDepth(3).setAlpha(0).setBlendMode(import_phaser.default.BlendModes.ADD);
        this.csfOrbs.push({
          sprite,
          speed: 85 + i % 5 * 28,
          baseY: 0.16 + i * 0.13 % 0.68,
          amp: 18 + i % 4 * 10,
          phase: i * 0.9
        });
      }
      const nodes = this.sim.state.nodes;
      for (const node of nodes) {
        const container = this.add.container(0, 0).setDepth(5);
        const ring = this.add.circle(0, 0, 48, 5105919, 0.08).setStrokeStyle(2, 5105919, 0.45);
        const soma = this.add.image(0, 0, "neuron_node").setScale(0.36);
        const engram = this.add.image(34, -26, "memory_engram").setScale(0.14).setAlpha(0);
        const plaques = [];
        const offsets = [
          [-28, -22, 0.15],
          [30, 18, 0.17],
          [-18, 30, 0.14]
        ];
        for (const [ox, oy, sc] of offsets) {
          const p = this.add.image(ox, oy, "plaque_clump").setScale(sc).setAlpha(0);
          plaques.push(p);
        }
        const label = this.add.text(0, 52, node.name, {
          fontFamily: "ChakraPetch, sans-serif",
          fontSize: "13px",
          fontStyle: "bold",
          color: "#cceeff",
          stroke: "#040c1e",
          strokeThickness: 4
        }).setOrigin(0.5, 0);
        const hitZone = this.add.zone(0, 0, 104, 104).setInteractive({ useHandCursor: true });
        hitZone.on("pointerdown", () => this.handleNodeTap(node, container));
        hitZone.on("pointerover", () => ring.setStrokeStyle(3, 10284799, 0.9));
        hitZone.on("pointerout", () => ring.setStrokeStyle(2, 5105919, 0.45));
        container.add([ring, soma, ...plaques, engram, label, hitZone]);
        this.nodeVisuals.push({
          id: node.id,
          container,
          soma,
          ring,
          engram,
          plaques,
          label,
          hitZone
        });
      }
      this.layout(this.scale.width, this.scale.height);
      this.scale.off("resize", this.handleResize, this);
      this.scale.on("resize", this.handleResize, this);
      this.events.once(import_phaser.default.Scenes.Events.SHUTDOWN, () => {
        this.scale.off("resize", this.handleResize, this);
      });
    }
    handleResize(gameSize) {
      if (!this.scene.isActive()) return;
      this.layout(gameSize.width, gameSize.height);
    }
    layout(width, height) {
      if (!this.bgImage) return;
      const cx = width * 0.5;
      const cy = height * 0.5;
      const scaleX = width / 2048;
      const scaleY = height / 1024;
      const coverScale = Math.max(scaleX, scaleY) * 1.04;
      this.bgImage.setPosition(cx, cy).setScale(coverScale);
      const topSafe = Math.min(138, height * 0.21);
      const botSafe = Math.min(108, height * 0.17);
      const sideSafe = Math.max(38, width * 0.06);
      const usableW = Math.max(220, width - sideSafe * 2);
      const usableH = Math.max(180, height - topSafe - botSafe);
      const nodeScaleFactor = import_phaser.default.Math.Clamp(Math.min(width, height) / 720, 0.68, 1.15);
      for (let i = 0; i < this.nodeVisuals.length; i++) {
        const nv = this.nodeVisuals[i];
        const node = this.sim.state.nodes[i];
        const px = sideSafe + node.nx * usableW;
        const py = topSafe + node.ny * usableH;
        nv.container.setPosition(px, py);
        nv.container.setScale(nodeScaleFactor);
      }
    }
    handleNodeTap(node, container) {
      this.audio.unlockAndStartBgm();
      const res = this.sim.interactNode(node.id);
      if (!res) return;
      if (res.effect === "study") this.audio.playStudySpark();
      else if (res.effect === "deep") this.audio.playFlushWhoosh();
      else this.audio.playRemChime();
      this.tweens.add({
        targets: container,
        scaleX: container.scaleX * 1.12,
        scaleY: container.scaleY * 1.12,
        duration: 90,
        yoyo: true,
        ease: "Sine.easeOut"
      });
      const pop = this.add.text(container.x, container.y - 26, res.label, {
        fontFamily: "ChakraPetch, sans-serif",
        fontSize: "16px",
        fontStyle: "bold",
        color: res.color,
        stroke: "#040c1e",
        strokeThickness: 4
      }).setOrigin(0.5).setDepth(20);
      this.tweens.add({
        targets: pop,
        y: pop.y - 44,
        alpha: 0,
        duration: 850,
        ease: "Cubic.easeOut",
        onComplete: () => pop.destroy()
      });
      if (this.onNodeFeedback) {
        this.onNodeFeedback(`${node.name}: ${res.label}`);
      }
    }
    update(_time, delta) {
      const dt = Math.min(delta / 1e3, 0.1);
      this.elapsed += dt;
      if (this.onSimTick) {
        this.onSimTick(dt);
      }
      this.renderVisuals(dt);
    }
    /** Called by window.game.sim() or update() to keep visual layer synchronized */
    renderVisuals(dt) {
      if (!this.gridGfx || !this.axonGfx || !this.sim) return;
      const s = this.sim.state;
      const w = this.scale.width;
      const h = this.scale.height;
      const wasteDanger = import_phaser.default.Math.Clamp((s.waste - 58) / 36, 0, 1);
      const redPulse = 0.55 + 0.45 * Math.sin(this.elapsed * 5.2);
      if (wasteDanger > 0.05) {
        const r = Math.round(import_phaser.default.Math.Linear(195, 255, wasteDanger));
        const g = Math.round(import_phaser.default.Math.Linear(225, 92, wasteDanger * redPulse));
        const b = Math.round(import_phaser.default.Math.Linear(255, 105, wasteDanger * redPulse));
        this.bgImage.setTint(import_phaser.default.Display.Color.GetColor(r, g, b));
      } else if (s.mode === "deep" && s.screen === "playing") {
        this.bgImage.setTint(10415871);
      } else if (s.mode === "rem" && s.screen === "playing") {
        this.bgImage.setTint(14140671);
      } else {
        this.bgImage.clearTint();
      }
      this.gridGfx.clear();
      const cell = Math.max(44, Math.round(Math.min(w, h) / 11));
      const gridColor = wasteDanger > 0.12 ? 16722767 : s.mode === "deep" ? 3729663 : s.mode === "rem" ? 12028922 : 2525385;
      const gridAlpha = wasteDanger > 0.12 ? 0.12 + wasteDanger * 0.34 * redPulse : 0.09 + 0.04 * Math.sin(this.elapsed * 1.4);
      this.gridGfx.lineStyle(wasteDanger > 0.25 ? 1.5 : 1, gridColor, gridAlpha);
      for (let x = this.elapsed * 6 % cell; x < w; x += cell) {
        this.gridGfx.beginPath();
        this.gridGfx.moveTo(x, 0);
        this.gridGfx.lineTo(x, h);
        this.gridGfx.strokePath();
      }
      for (let y = this.elapsed * 4 % cell; y < h; y += cell) {
        this.gridGfx.beginPath();
        this.gridGfx.moveTo(0, y);
        this.gridGfx.lineTo(w, y);
        this.gridGfx.strokePath();
      }
      if (wasteDanger > 0.22) {
        this.gridGfx.fillStyle(16719426, wasteDanger * 0.16 * redPulse);
        this.gridGfx.fillRect(0, 0, w, h);
      }
      this.axonGfx.clear();
      const modeColor = wasteDanger > 0.45 ? 16731501 : s.mode === "study" ? 16498468 : s.mode === "deep" ? 5105919 : 12616956;
      for (let c = 0; c < NODE_CONNECTIONS.length; c++) {
        const [aIdx, bIdx] = NODE_CONNECTIONS[c];
        const a = this.nodeVisuals[aIdx]?.container;
        const b = this.nodeVisuals[bIdx]?.container;
        if (!a || !b) continue;
        this.axonGfx.lineStyle(2.5, modeColor, 0.28);
        this.axonGfx.beginPath();
        this.axonGfx.moveTo(a.x, a.y);
        this.axonGfx.lineTo(b.x, b.y);
        this.axonGfx.strokePath();
        const speedMult = s.mode === "study" ? 0.55 : s.mode === "deep" ? 0.85 : 0.45;
        const t = (this.elapsed * speedMult + c * 0.27) % 1;
        const px = import_phaser.default.Math.Linear(a.x, b.x, t);
        const py = import_phaser.default.Math.Linear(a.y, b.y, t);
        this.axonGfx.fillStyle(modeColor, 0.85);
        this.axonGfx.fillCircle(px, py, s.mode === "deep" ? 4.5 : 3.5);
      }
      const csfAlphaTarget = s.screen === "playing" && s.mode === "deep" ? 0.52 : 0;
      for (let i = 0; i < this.csfOrbs.length; i++) {
        const orb = this.csfOrbs[i];
        orb.sprite.alpha = import_phaser.default.Math.Linear(orb.sprite.alpha, csfAlphaTarget, Math.min(1, dt * 3));
        if (orb.sprite.alpha > 0.01) {
          const x = (this.elapsed * orb.speed + i * 170) % (w + 180) - 90;
          const y = orb.baseY * h + Math.sin(this.elapsed * 2.1 + orb.phase) * orb.amp;
          orb.sprite.setPosition(x, y);
          const sc = 0.22 + 0.08 * Math.sin(this.elapsed * 2.8 + orb.phase);
          orb.sprite.setScale(sc);
          orb.sprite.rotation += dt * 0.6;
        }
      }
      for (let i = 0; i < this.nodeVisuals.length; i++) {
        const nv = this.nodeVisuals[i];
        const node = s.nodes[i];
        const shrinkScale = 1 - s.cellShrink * 0.22;
        const breathe = 1 + 0.045 * Math.sin(node.pulsePhase);
        const boostBump = node.boostTimer > 0 ? 1.1 : 1;
        nv.soma.setScale(0.36 * shrinkScale * breathe * boostBump);
        nv.soma.rotation = Math.sin(node.pulsePhase * 0.35) * 0.08;
        if (node.waste >= 70) {
          nv.soma.setTint(16748451);
        } else if (s.mode === "deep") {
          nv.soma.setTint(8319743);
        } else if (s.mode === "rem") {
          nv.soma.setTint(14202110);
        } else if (node.boostTimer > 0) {
          nv.soma.setTint(16769154);
        } else {
          nv.soma.clearTint();
        }
        const ringColor = node.waste >= 70 ? 16726876 : s.mode === "study" ? 16498468 : s.mode === "deep" ? 5105919 : 12616956;
        nv.ring.setFillStyle(ringColor, node.boostTimer > 0 ? 0.22 : 0.08);
        nv.ring.setScale(shrinkScale * (1 + 0.06 * Math.sin(node.pulsePhase)));
        const wasteNorm = node.waste / 100;
        for (let p = 0; p < nv.plaques.length; p++) {
          const threshold = 0.22 + p * 0.22;
          const pAlpha = import_phaser.default.Math.Clamp((wasteNorm - threshold) * 2.6, 0, 0.96);
          nv.plaques[p].setAlpha(pAlpha);
          nv.plaques[p].rotation += dt * (p % 2 === 0 ? 0.25 : -0.2);
        }
        const engramAlpha = import_phaser.default.Math.Clamp(node.engrams / 45, 0, 0.95);
        nv.engram.setAlpha(engramAlpha);
        const orbitAngle = this.elapsed * (s.mode === "rem" ? 2.4 : 1.1) + i;
        nv.engram.setPosition(Math.cos(orbitAngle) * 38, Math.sin(orbitAngle) * 38);
        nv.engram.setScale(0.11 + (s.anchorRemainingH > 0 ? 0.04 : 0));
      }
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
    const sim = new CircadianSim();
    const audio = new NeuralAudio();
    const miniGames = new MiniGameController(audio);
    const ui = new UIManager(sim, audio, miniGames);
    const cortexScene = new CortexScene();
    const processEvents = (dt) => {
      const events = sim.update(dt);
      for (const ev of events) {
        if (ev.type === "overload_trigger" && ev.miniGame) {
          ui.launchMiniGame(ev.miniGame);
        } else if (ev.type === "day_change" && ev.message) {
          audio.playRemChime();
          ui.showBanner(ev.message, false, 3.6);
        } else if (ev.type === "caffeine_rebound" && ev.message) {
          audio.playWarningPulse();
          ui.showBanner(ev.message, true, 3.5);
        } else if (ev.type === "game_end") {
          ui.showEndgame();
        }
      }
      ui.render(dt);
    };
    cortexScene.bindSystems(sim, audio, processEvents, (msg) => {
      ui.showBanner(msg, false, 1.8);
      ui.render(0);
    });
    const config = {
      type: import_phaser2.default.AUTO,
      parent: "game-container",
      backgroundColor: "#050c1d",
      scale: {
        mode: import_phaser2.default.Scale.RESIZE,
        width: window.innerWidth,
        height: window.innerHeight
      },
      render: {
        antialias: true,
        mipmapFilter: "LINEAR_MIPMAP_LINEAR"
      },
      scene: [cortexScene]
    };
    const phaserGame = new import_phaser2.default.Game(config);
    phaserGame.canvas?.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
    });
    window.game = {
      get state() {
        const s = sim.state;
        return {
          screen: s.screen,
          score: s.score,
          lives: s.outcome === "collapse" ? 0 : 1,
          player: {
            mode: s.mode,
            hours: Number(s.hours.toFixed(2)),
            focus: Number(s.focus.toFixed(1)),
            waste: Number(s.waste.toFixed(1)),
            stm: Number(s.stm.toFixed(1)),
            ltm: Number(s.ltm.toFixed(1)),
            fatigue: Number(s.fatigue.toFixed(1)),
            miniGameActive: s.miniGameActive
          }
        };
      },
      sim(seconds) {
        const step = 0.05;
        let rem = Math.max(0, seconds);
        while (rem > 0) {
          const dt = Math.min(step, rem);
          processEvents(dt);
          cortexScene.renderVisuals(dt);
          rem -= dt;
        }
      },
      pause() {
        sim.setSpeed(0);
        ui.render(0);
      },
      resume() {
        if (sim.state.speed === 0) sim.setSpeed(1);
        ui.render(0);
      },
      start() {
        ui.startGame();
      },
      setMode(mode) {
        ui.selectMode(mode);
      },
      useCaffeine() {
        const ok = sim.useCaffeine();
        ui.render(0);
        return ok;
      },
      useAnchor() {
        const ok = sim.useAnchor();
        ui.render(0);
        return ok;
      },
      triggerMiniGame(type) {
        ui.launchMiniGame(type ?? sim.nextMiniGameType());
      }
    };
    ui.render(0);
  }
  void boot();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLWxPMllLay9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uL3NyYy9tYWluLnRzIiwgIi4uL3NyYy9zaW11bGF0aW9uLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0udHMiLCAiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpby50cyIsICIuLi9zcmMvYXVkaW8udHMiLCAiLi4vc3JjL21pbmlnYW1lcy50cyIsICIuLi9zcmMvdWkudHMiLCAiLi4vc3JjL3NjZW5lcy9Db3J0ZXhTY2VuZS50cyJdLAogICJzb3VyY2VzQ29udGVudCI6IFsibW9kdWxlLmV4cG9ydHMgPSBnbG9iYWxUaGlzLlBoYXNlcjtcbiIsICJpbXBvcnQgUGhhc2VyIGZyb20gJ3BoYXNlcic7XG5pbXBvcnQgeyBDaXJjYWRpYW5TaW0gfSBmcm9tICcuL3NpbXVsYXRpb24nO1xuaW1wb3J0IHsgTmV1cmFsQXVkaW8gfSBmcm9tICcuL2F1ZGlvJztcbmltcG9ydCB7IE1pbmlHYW1lQ29udHJvbGxlciB9IGZyb20gJy4vbWluaWdhbWVzJztcbmltcG9ydCB7IFVJTWFuYWdlciB9IGZyb20gJy4vdWknO1xuaW1wb3J0IHsgQ29ydGV4U2NlbmUgfSBmcm9tICcuL3NjZW5lcy9Db3J0ZXhTY2VuZSc7XG5pbXBvcnQgeyB0eXBlIENpcmNhZGlhbk1vZGUsIHR5cGUgTWluaUdhbWVUeXBlIH0gZnJvbSAnLi90eXBlcyc7XG5cbmFzeW5jIGZ1bmN0aW9uIGJvb3QoKTogUHJvbWlzZTx2b2lkPiB7XG4gIGlmIChkb2N1bWVudC5mb250cyAmJiBkb2N1bWVudC5mb250cy5yZWFkeSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBkb2N1bWVudC5mb250cy5yZWFkeTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIENvbnRpbnVlIGV2ZW4gaWYgZm9udCByZWFkaW5lc3MgcmVqZWN0c1xuICAgIH1cbiAgfVxuXG4gIGNvbnN0IHNpbSA9IG5ldyBDaXJjYWRpYW5TaW0oKTtcbiAgY29uc3QgYXVkaW8gPSBuZXcgTmV1cmFsQXVkaW8oKTtcbiAgY29uc3QgbWluaUdhbWVzID0gbmV3IE1pbmlHYW1lQ29udHJvbGxlcihhdWRpbyk7XG4gIGNvbnN0IHVpID0gbmV3IFVJTWFuYWdlcihzaW0sIGF1ZGlvLCBtaW5pR2FtZXMpO1xuICBjb25zdCBjb3J0ZXhTY2VuZSA9IG5ldyBDb3J0ZXhTY2VuZSgpO1xuXG4gIGNvbnN0IHByb2Nlc3NFdmVudHMgPSAoZHQ6IG51bWJlcikgPT4ge1xuICAgIGNvbnN0IGV2ZW50cyA9IHNpbS51cGRhdGUoZHQpO1xuICAgIGZvciAoY29uc3QgZXYgb2YgZXZlbnRzKSB7XG4gICAgICBpZiAoZXYudHlwZSA9PT0gJ292ZXJsb2FkX3RyaWdnZXInICYmIGV2Lm1pbmlHYW1lKSB7XG4gICAgICAgIHVpLmxhdW5jaE1pbmlHYW1lKGV2Lm1pbmlHYW1lKTtcbiAgICAgIH0gZWxzZSBpZiAoZXYudHlwZSA9PT0gJ2RheV9jaGFuZ2UnICYmIGV2Lm1lc3NhZ2UpIHtcbiAgICAgICAgYXVkaW8ucGxheVJlbUNoaW1lKCk7XG4gICAgICAgIHVpLnNob3dCYW5uZXIoZXYubWVzc2FnZSwgZmFsc2UsIDMuNik7XG4gICAgICB9IGVsc2UgaWYgKGV2LnR5cGUgPT09ICdjYWZmZWluZV9yZWJvdW5kJyAmJiBldi5tZXNzYWdlKSB7XG4gICAgICAgIGF1ZGlvLnBsYXlXYXJuaW5nUHVsc2UoKTtcbiAgICAgICAgdWkuc2hvd0Jhbm5lcihldi5tZXNzYWdlLCB0cnVlLCAzLjUpO1xuICAgICAgfSBlbHNlIGlmIChldi50eXBlID09PSAnZ2FtZV9lbmQnKSB7XG4gICAgICAgIHVpLnNob3dFbmRnYW1lKCk7XG4gICAgICB9XG4gICAgfVxuICAgIHVpLnJlbmRlcihkdCk7XG4gIH07XG5cbiAgY29ydGV4U2NlbmUuYmluZFN5c3RlbXMoc2ltLCBhdWRpbywgcHJvY2Vzc0V2ZW50cywgKG1zZykgPT4ge1xuICAgIHVpLnNob3dCYW5uZXIobXNnLCBmYWxzZSwgMS44KTtcbiAgICB1aS5yZW5kZXIoMCk7XG4gIH0pO1xuXG4gIGNvbnN0IGNvbmZpZzogUGhhc2VyLlR5cGVzLkNvcmUuR2FtZUNvbmZpZyA9IHtcbiAgICB0eXBlOiBQaGFzZXIuQVVUTyxcbiAgICBwYXJlbnQ6ICdnYW1lLWNvbnRhaW5lcicsXG4gICAgYmFja2dyb3VuZENvbG9yOiAnIzA1MGMxZCcsXG4gICAgc2NhbGU6IHtcbiAgICAgIG1vZGU6IFBoYXNlci5TY2FsZS5SRVNJWkUsXG4gICAgICB3aWR0aDogd2luZG93LmlubmVyV2lkdGgsXG4gICAgICBoZWlnaHQ6IHdpbmRvdy5pbm5lckhlaWdodCxcbiAgICB9LFxuICAgIHJlbmRlcjoge1xuICAgICAgYW50aWFsaWFzOiB0cnVlLFxuICAgICAgbWlwbWFwRmlsdGVyOiAnTElORUFSX01JUE1BUF9MSU5FQVInLFxuICAgIH0sXG4gICAgc2NlbmU6IFtjb3J0ZXhTY2VuZV0sXG4gIH07XG5cbiAgY29uc3QgcGhhc2VyR2FtZSA9IG5ldyBQaGFzZXIuR2FtZShjb25maWcpO1xuXG4gIC8vIEhhbmRsZSBXZWJHTCBjb250ZXh0IGxvc3MgZ3JhY2VmdWxseVxuICBwaGFzZXJHYW1lLmNhbnZhcz8uYWRkRXZlbnRMaXN0ZW5lcignd2ViZ2xjb250ZXh0bG9zdCcsIChlKSA9PiB7XG4gICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICB9KTtcblxuICAvLyBFeHBvc2UgZGV0ZXJtaW5pc3RpYyB3aW5kb3cuZ2FtZSBoYW5kbGUgZm9yIHBsYXl0ZXN0aW5nICYgaW5zcGVjdGlvblxuICB3aW5kb3cuZ2FtZSA9IHtcbiAgICBnZXQgc3RhdGUoKSB7XG4gICAgICBjb25zdCBzID0gc2ltLnN0YXRlO1xuICAgICAgcmV0dXJuIHtcbiAgICAgICAgc2NyZWVuOiBzLnNjcmVlbixcbiAgICAgICAgc2NvcmU6IHMuc2NvcmUsXG4gICAgICAgIGxpdmVzOiBzLm91dGNvbWUgPT09ICdjb2xsYXBzZScgPyAwIDogMSxcbiAgICAgICAgcGxheWVyOiB7XG4gICAgICAgICAgbW9kZTogcy5tb2RlLFxuICAgICAgICAgIGhvdXJzOiBOdW1iZXIocy5ob3Vycy50b0ZpeGVkKDIpKSxcbiAgICAgICAgICBmb2N1czogTnVtYmVyKHMuZm9jdXMudG9GaXhlZCgxKSksXG4gICAgICAgICAgd2FzdGU6IE51bWJlcihzLndhc3RlLnRvRml4ZWQoMSkpLFxuICAgICAgICAgIHN0bTogTnVtYmVyKHMuc3RtLnRvRml4ZWQoMSkpLFxuICAgICAgICAgIGx0bTogTnVtYmVyKHMubHRtLnRvRml4ZWQoMSkpLFxuICAgICAgICAgIGZhdGlndWU6IE51bWJlcihzLmZhdGlndWUudG9GaXhlZCgxKSksXG4gICAgICAgICAgbWluaUdhbWVBY3RpdmU6IHMubWluaUdhbWVBY3RpdmUsXG4gICAgICAgIH0sXG4gICAgICB9O1xuICAgIH0sXG4gICAgc2ltKHNlY29uZHM6IG51bWJlcikge1xuICAgICAgY29uc3Qgc3RlcCA9IDAuMDU7XG4gICAgICBsZXQgcmVtID0gTWF0aC5tYXgoMCwgc2Vjb25kcyk7XG4gICAgICB3aGlsZSAocmVtID4gMCkge1xuICAgICAgICBjb25zdCBkdCA9IE1hdGgubWluKHN0ZXAsIHJlbSk7XG4gICAgICAgIHByb2Nlc3NFdmVudHMoZHQpO1xuICAgICAgICBjb3J0ZXhTY2VuZS5yZW5kZXJWaXN1YWxzKGR0KTtcbiAgICAgICAgcmVtIC09IGR0O1xuICAgICAgfVxuICAgIH0sXG4gICAgcGF1c2UoKSB7XG4gICAgICBzaW0uc2V0U3BlZWQoMCk7XG4gICAgICB1aS5yZW5kZXIoMCk7XG4gICAgfSxcbiAgICByZXN1bWUoKSB7XG4gICAgICBpZiAoc2ltLnN0YXRlLnNwZWVkID09PSAwKSBzaW0uc2V0U3BlZWQoMSk7XG4gICAgICB1aS5yZW5kZXIoMCk7XG4gICAgfSxcbiAgICBzdGFydCgpIHtcbiAgICAgIHVpLnN0YXJ0R2FtZSgpO1xuICAgIH0sXG4gICAgc2V0TW9kZShtb2RlOiBDaXJjYWRpYW5Nb2RlKSB7XG4gICAgICB1aS5zZWxlY3RNb2RlKG1vZGUpO1xuICAgIH0sXG4gICAgdXNlQ2FmZmVpbmUoKSB7XG4gICAgICBjb25zdCBvayA9IHNpbS51c2VDYWZmZWluZSgpO1xuICAgICAgdWkucmVuZGVyKDApO1xuICAgICAgcmV0dXJuIG9rO1xuICAgIH0sXG4gICAgdXNlQW5jaG9yKCkge1xuICAgICAgY29uc3Qgb2sgPSBzaW0udXNlQW5jaG9yKCk7XG4gICAgICB1aS5yZW5kZXIoMCk7XG4gICAgICByZXR1cm4gb2s7XG4gICAgfSxcbiAgICB0cmlnZ2VyTWluaUdhbWUodHlwZT86IE1pbmlHYW1lVHlwZSkge1xuICAgICAgdWkubGF1bmNoTWluaUdhbWUodHlwZSA/PyBzaW0ubmV4dE1pbmlHYW1lVHlwZSgpKTtcbiAgICB9LFxuICB9O1xuXG4gIHVpLnJlbmRlcigwKTtcbn1cblxudm9pZCBib290KCk7XG4iLCAiaW1wb3J0IHtcbiAgdHlwZSBCcmFpbk5vZGVTdGF0ZSxcbiAgdHlwZSBDaXJjYWRpYW5Nb2RlLFxuICB0eXBlIE1pbmlHYW1lVHlwZSxcbiAgdHlwZSBTaW1FdmVudCxcbiAgdHlwZSBTaW11bGF0aW9uU3RhdGUsXG59IGZyb20gJy4vdHlwZXMnO1xuXG4vKiogMS4wIHJlYWwgc2Vjb25kIGF0IDF4IHNwZWVkIGVxdWFscyAwLjQwIGdhbWUgaG91cnMgKDcyaCA9IDE4MHMgYXQgMXgsIDYwcyBhdCAzeCkgKi9cbmV4cG9ydCBjb25zdCBIT1VSU19QRVJfUkVBTF9TRUNPTkQgPSAwLjQ7XG5leHBvcnQgY29uc3QgVE9UQUxfQ1lDTEVfSE9VUlMgPSA3MjtcblxuZXhwb3J0IGNvbnN0IE5PREVfQ09OTkVDVElPTlM6IEFycmF5PFtudW1iZXIsIG51bWJlcl0+ID0gW1xuICBbMCwgMV0sXG4gIFswLCAyXSxcbiAgWzAsIDVdLFxuICBbMSwgM10sXG4gIFsxLCA1XSxcbiAgWzIsIDRdLFxuICBbMiwgNV0sXG4gIFszLCA1XSxcbiAgWzMsIDZdLFxuICBbNCwgNV0sXG4gIFs0LCA2XSxcbiAgWzUsIDZdLFxuXTtcblxuZnVuY3Rpb24gY3JlYXRlSW5pdGlhbE5vZGVzKCk6IEJyYWluTm9kZVN0YXRlW10ge1xuICByZXR1cm4gW1xuICAgIHsgaWQ6ICdwcmVmcm9udGFsJywgbmFtZTogJ1ByZWZyb250YWwgSHViJywgcm9sZTogJ3N0dWR5Jywgbng6IDAuMjgsIG55OiAwLjMwLCB3YXN0ZTogMTIsIGVuZ3JhbXM6IDEwLCBib29zdFRpbWVyOiAwLCBwdWxzZVBoYXNlOiAwLjAgfSxcbiAgICB7IGlkOiAnaGlwcG9jYW1wdXMnLCBuYW1lOiAnSGlwcG9jYW1wdXMnLCByb2xlOiAnbWVtb3J5Jywgbng6IDAuNzIsIG55OiAwLjMwLCB3YXN0ZTogMTAsIGVuZ3JhbXM6IDE0LCBib29zdFRpbWVyOiAwLCBwdWxzZVBoYXNlOiAxLjEgfSxcbiAgICB7IGlkOiAnc2Vuc29yeScsIG5hbWU6ICdTZW5zb3J5IENvcnRleCcsIHJvbGU6ICdzdHVkeScsIG54OiAwLjE4LCBueTogMC41Niwgd2FzdGU6IDE0LCBlbmdyYW1zOiA4LCBib29zdFRpbWVyOiAwLCBwdWxzZVBoYXNlOiAyLjIgfSxcbiAgICB7IGlkOiAnbW90b3InLCBuYW1lOiAnTW90b3IgUmVmbGV4Jywgcm9sZTogJ3JlbGF5Jywgbng6IDAuODIsIG55OiAwLjU2LCB3YXN0ZTogMTEsIGVuZ3JhbXM6IDYsIGJvb3N0VGltZXI6IDAsIHB1bHNlUGhhc2U6IDMuMSB9LFxuICAgIHsgaWQ6ICdhcXVlZHVjdCcsIG5hbWU6ICdHbHltcGhhdGljIER1Y3QnLCByb2xlOiAnZmx1c2gnLCBueDogMC4zMiwgbnk6IDAuNzQsIHdhc3RlOiA4LCBlbmdyYW1zOiA1LCBib29zdFRpbWVyOiAwLCBwdWxzZVBoYXNlOiA0LjAgfSxcbiAgICB7IGlkOiAndGhhbGFtdXMnLCBuYW1lOiAnVGhhbGFtaWMgQ29yZScsIHJvbGU6ICdyZWxheScsIG54OiAwLjUwLCBueTogMC41MSwgd2FzdGU6IDEyLCBlbmdyYW1zOiAxMiwgYm9vc3RUaW1lcjogMCwgcHVsc2VQaGFzZTogNS4wIH0sXG4gICAgeyBpZDogJ3Zpc3VhbCcsIG5hbWU6ICdWaXN1YWwgQ29ydGV4Jywgcm9sZTogJ21lbW9yeScsIG54OiAwLjY4LCBueTogMC43NCwgd2FzdGU6IDEwLCBlbmdyYW1zOiA5LCBib29zdFRpbWVyOiAwLCBwdWxzZVBoYXNlOiA1LjggfSxcbiAgXTtcbn1cblxuZnVuY3Rpb24gY2xhbXAodjogbnVtYmVyLCBtaW46IG51bWJlciwgbWF4OiBudW1iZXIpOiBudW1iZXIge1xuICByZXR1cm4gTWF0aC5tYXgobWluLCBNYXRoLm1pbihtYXgsIHYpKTtcbn1cblxuZXhwb3J0IGNsYXNzIENpcmNhZGlhblNpbSB7XG4gIHB1YmxpYyBzdGF0ZTogU2ltdWxhdGlvblN0YXRlO1xuICBwcml2YXRlIG1pbmlHYW1lUm90YXRpb246IE1pbmlHYW1lVHlwZVtdID0gWydwbGFxdWUnLCAnYXhvbicsICdyZWNhbGwnXTtcbiAgcHJpdmF0ZSBtaW5pR2FtZUluZGV4ID0gMDtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICB0aGlzLnN0YXRlID0gdGhpcy5jcmVhdGVJbml0aWFsU3RhdGUoKTtcbiAgfVxuXG4gIHByaXZhdGUgY3JlYXRlSW5pdGlhbFN0YXRlKCk6IFNpbXVsYXRpb25TdGF0ZSB7XG4gICAgcmV0dXJuIHtcbiAgICAgIHNjcmVlbjogJ3RpdGxlJyxcbiAgICAgIG91dGNvbWU6ICdub25lJyxcbiAgICAgIGNvbGxhcHNlUmVhc29uOiAnJyxcbiAgICAgIG1vZGU6ICdzdHVkeScsXG4gICAgICBzcGVlZDogMSxcbiAgICAgIGhvdXJzOiAwLFxuICAgICAgZm9jdXM6IDk2LFxuICAgICAgd2FzdGU6IDEyLFxuICAgICAgc3RtOiAxNCxcbiAgICAgIGx0bTogMCxcbiAgICAgIGZhdGlndWU6IDEwLFxuICAgICAgY2VsbFNocmluazogMCxcbiAgICAgIGNhZmZlaW5lQ2hhcmdlczogMyxcbiAgICAgIGNhZmZlaW5lUmVtYWluaW5nSDogMCxcbiAgICAgIGNhZmZlaW5lUGVuZGluZ1JlYm91bmQ6IGZhbHNlLFxuICAgICAgYW5jaG9yQ2hhcmdlczogMyxcbiAgICAgIGFuY2hvclJlbWFpbmluZ0g6IDAsXG4gICAgICBvdmVybG9hZENvb2xkb3duSDogMCxcbiAgICAgIGNyaXRpY2FsV2FzdGVIOiAwLFxuICAgICAgbWluaUdhbWVBY3RpdmU6IGZhbHNlLFxuICAgICAgbWluaUdhbWVzQ2xlYXJlZDogMCxcbiAgICAgIHBlYWtXYXN0ZTogMTIsXG4gICAgICBzY29yZTogMCxcbiAgICAgIGdyYWRlOiAnQicsXG4gICAgICBub2RlczogY3JlYXRlSW5pdGlhbE5vZGVzKCksXG4gICAgICBsYXN0RGF5SW5kZXg6IDAsXG4gICAgfTtcbiAgfVxuXG4gIHB1YmxpYyByZXNldChzdGFydFBsYXlpbmcgPSB0cnVlKTogdm9pZCB7XG4gICAgdGhpcy5zdGF0ZSA9IHRoaXMuY3JlYXRlSW5pdGlhbFN0YXRlKCk7XG4gICAgdGhpcy5zdGF0ZS5zY3JlZW4gPSBzdGFydFBsYXlpbmcgPyAncGxheWluZycgOiAndGl0bGUnO1xuICAgIHRoaXMubWluaUdhbWVJbmRleCA9IDA7XG4gIH1cblxuICBwdWJsaWMgZ2V0VGltZU9mRGF5KCk6IHsgZGF5OiBudW1iZXI7IGNsb2NrSG91cjogbnVtYmVyOyBpc05pZ2h0OiBib29sZWFuOyBsYWJlbDogc3RyaW5nIH0ge1xuICAgIC8vIEN5Y2xlIHN0YXJ0cyBhdCAwNjowMCBBTSBvbiBEYXkgMVxuICAgIGNvbnN0IHNoaWZ0ZWQgPSB0aGlzLnN0YXRlLmhvdXJzICsgNjtcbiAgICBjb25zdCBkYXkgPSBNYXRoLm1pbigzLCBNYXRoLmZsb29yKHRoaXMuc3RhdGUuaG91cnMgLyAyNCkgKyAxKTtcbiAgICBjb25zdCBjbG9ja0hvdXIgPSBzaGlmdGVkICUgMjQ7XG4gICAgY29uc3QgaXNOaWdodCA9IGNsb2NrSG91ciA+PSAyMSB8fCBjbG9ja0hvdXIgPCA2O1xuICAgIGxldCBsYWJlbCA9ICdEQVlMSUdIVCc7XG4gICAgaWYgKGNsb2NrSG91ciA+PSA2ICYmIGNsb2NrSG91ciA8IDEyKSBsYWJlbCA9ICdNT1JOSU5HJztcbiAgICBlbHNlIGlmIChjbG9ja0hvdXIgPj0gMTIgJiYgY2xvY2tIb3VyIDwgMTcpIGxhYmVsID0gJ0FGVEVSTk9PTic7XG4gICAgZWxzZSBpZiAoY2xvY2tIb3VyID49IDE3ICYmIGNsb2NrSG91ciA8IDIxKSBsYWJlbCA9ICdFVkVOSU5HJztcbiAgICBlbHNlIGxhYmVsID0gJ05JR0hUJztcbiAgICByZXR1cm4geyBkYXksIGNsb2NrSG91ciwgaXNOaWdodCwgbGFiZWwgfTtcbiAgfVxuXG4gIHB1YmxpYyBzZXRNb2RlKG1vZGU6IENpcmNhZGlhbk1vZGUpOiB2b2lkIHtcbiAgICB0aGlzLnN0YXRlLm1vZGUgPSBtb2RlO1xuICB9XG5cbiAgcHVibGljIHNldFNwZWVkKHNwZWVkOiAwIHwgMSB8IDIgfCAzKTogdm9pZCB7XG4gICAgdGhpcy5zdGF0ZS5zcGVlZCA9IHNwZWVkO1xuICB9XG5cbiAgcHVibGljIHVzZUNhZmZlaW5lKCk6IGJvb2xlYW4ge1xuICAgIGNvbnN0IHMgPSB0aGlzLnN0YXRlO1xuICAgIGlmIChzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHMubWluaUdhbWVBY3RpdmUgfHwgcy5jYWZmZWluZUNoYXJnZXMgPD0gMCB8fCBzLmNhZmZlaW5lUmVtYWluaW5nSCA+IDAuNSkge1xuICAgICAgcmV0dXJuIGZhbHNlO1xuICAgIH1cbiAgICBzLmNhZmZlaW5lQ2hhcmdlcyAtPSAxO1xuICAgIHMuY2FmZmVpbmVSZW1haW5pbmdIID0gNi4wO1xuICAgIHMuY2FmZmVpbmVQZW5kaW5nUmVib3VuZCA9IHRydWU7XG4gICAgcy5mb2N1cyA9IGNsYW1wKHMuZm9jdXMgKyAyMiwgMCwgMTAwKTtcbiAgICBzLmZhdGlndWUgPSBjbGFtcChzLmZhdGlndWUgLSAxMCwgMCwgMTAwKTtcbiAgICByZXR1cm4gdHJ1ZTtcbiAgfVxuXG4gIHB1YmxpYyB1c2VBbmNob3IoKTogYm9vbGVhbiB7XG4gICAgY29uc3QgcyA9IHRoaXMuc3RhdGU7XG4gICAgaWYgKHMuc2NyZWVuICE9PSAncGxheWluZycgfHwgcy5taW5pR2FtZUFjdGl2ZSB8fCBzLmFuY2hvckNoYXJnZXMgPD0gMCB8fCBzLmFuY2hvclJlbWFpbmluZ0ggPiAwLjUpIHtcbiAgICAgIHJldHVybiBmYWxzZTtcbiAgICB9XG4gICAgcy5hbmNob3JDaGFyZ2VzIC09IDE7XG4gICAgcy5hbmNob3JSZW1haW5pbmdIID0gOC4wO1xuICAgIHJldHVybiB0cnVlO1xuICB9XG5cbiAgLyoqIERpcmVjdCBwbGF5ZXIgaW50ZXJhY3Rpb24gd2hlbiBjbGlja2luZy90YXBwaW5nIG9uZSBvZiB0aGUgNyBjb3J0aWNhbCBub2RlcyAqL1xuICBwdWJsaWMgaW50ZXJhY3ROb2RlKG5vZGVJZDogc3RyaW5nKTogeyBsYWJlbDogc3RyaW5nOyBjb2xvcjogc3RyaW5nOyBlZmZlY3Q6ICdzdHVkeScgfCAnZGVlcCcgfCAncmVtJyB9IHwgbnVsbCB7XG4gICAgY29uc3QgcyA9IHRoaXMuc3RhdGU7XG4gICAgaWYgKHMuc2NyZWVuICE9PSAncGxheWluZycgfHwgcy5taW5pR2FtZUFjdGl2ZSkgcmV0dXJuIG51bGw7XG4gICAgY29uc3Qgbm9kZSA9IHMubm9kZXMuZmluZCgobikgPT4gbi5pZCA9PT0gbm9kZUlkKTtcbiAgICBpZiAoIW5vZGUpIHJldHVybiBudWxsO1xuXG4gICAgbm9kZS5ib29zdFRpbWVyID0gMi42O1xuICAgIGlmIChzLm1vZGUgPT09ICdzdHVkeScpIHtcbiAgICAgIGNvbnN0IGZvY3VzRmFjdG9yID0gMC41ICsgKHMuZm9jdXMgLyAxMDApICogMC43O1xuICAgICAgY29uc3QgZ2FpbiA9ICsoNS41ICogZm9jdXNGYWN0b3IgKiAobm9kZS5yb2xlID09PSAnc3R1ZHknID8gMS4yNSA6IDEuMCkpLnRvRml4ZWQoMSk7XG4gICAgICBzLnN0bSA9IGNsYW1wKHMuc3RtICsgZ2FpbiwgMCwgMTAwKTtcbiAgICAgIG5vZGUuZW5ncmFtcyA9IGNsYW1wKG5vZGUuZW5ncmFtcyArIDIyLCAwLCAxMDApO1xuICAgICAgbm9kZS53YXN0ZSA9IGNsYW1wKG5vZGUud2FzdGUgKyA0LjUsIDAsIDEwMCk7XG4gICAgICBzLndhc3RlID0gY2xhbXAocy53YXN0ZSArIDEuOCwgMCwgMTAwKTtcbiAgICAgIHMuZmF0aWd1ZSA9IGNsYW1wKHMuZmF0aWd1ZSArIDEuMiwgMCwgMTAwKTtcbiAgICAgIHRoaXMucmVjb21wdXRlU2NvcmUoKTtcbiAgICAgIHJldHVybiB7IGxhYmVsOiBgKyR7TWF0aC5yb3VuZChnYWluKX0gU1RNYCwgY29sb3I6ICcjZmJiZjI0JywgZWZmZWN0OiAnc3R1ZHknIH07XG4gICAgfSBlbHNlIGlmIChzLm1vZGUgPT09ICdkZWVwJykge1xuICAgICAgY29uc3QgZmx1c2hNdWx0ID0gcy5jYWZmZWluZVJlbWFpbmluZ0ggPiAwID8gMC42IDogMS4wO1xuICAgICAgY29uc3QgY2xlYXJlZCA9ICsoNi41ICogZmx1c2hNdWx0ICogKG5vZGUucm9sZSA9PT0gJ2ZsdXNoJyA/IDEuMzUgOiAxLjApKS50b0ZpeGVkKDEpO1xuICAgICAgbm9kZS53YXN0ZSA9IGNsYW1wKG5vZGUud2FzdGUgLSBjbGVhcmVkICogMi4yLCAwLCAxMDApO1xuICAgICAgcy53YXN0ZSA9IGNsYW1wKHMud2FzdGUgLSBjbGVhcmVkICogMC41NSwgMCwgMTAwKTtcbiAgICAgIHMuZmF0aWd1ZSA9IGNsYW1wKHMuZmF0aWd1ZSAtIDIuMiAqIGZsdXNoTXVsdCwgMCwgMTAwKTtcbiAgICAgIHRoaXMucmVjb21wdXRlU2NvcmUoKTtcbiAgICAgIHJldHVybiB7IGxhYmVsOiBgLSR7TWF0aC5yb3VuZChjbGVhcmVkICogMC41NSl9JSBXQVNURWAsIGNvbG9yOiAnIzRkZThmZicsIGVmZmVjdDogJ2RlZXAnIH07XG4gICAgfSBlbHNlIHtcbiAgICAgIGNvbnN0IGNvbnYgPSBNYXRoLm1pbihzLnN0bSwgOC4wICogKG5vZGUucm9sZSA9PT0gJ21lbW9yeScgPyAxLjM1IDogMS4wKSk7XG4gICAgICBpZiAoY29udiA+IDAuNSkge1xuICAgICAgICBzLnN0bSA9IGNsYW1wKHMuc3RtIC0gY29udiwgMCwgMTAwKTtcbiAgICAgICAgcy5sdG0gPSArKHMubHRtICsgY29udiAqIDEuMTUpLnRvRml4ZWQoMSk7XG4gICAgICAgIG5vZGUuZW5ncmFtcyA9IGNsYW1wKG5vZGUuZW5ncmFtcyAtIDI1LCAwLCAxMDApO1xuICAgICAgICBzLmZvY3VzID0gY2xhbXAocy5mb2N1cyArIDMuMCwgMCwgMTAwKTtcbiAgICAgICAgdGhpcy5yZWNvbXB1dGVTY29yZSgpO1xuICAgICAgICByZXR1cm4geyBsYWJlbDogYCske01hdGgucm91bmQoY29udiAqIDEuMTUpfSBMVE1gLCBjb2xvcjogJyNjMDg0ZmMnLCBlZmZlY3Q6ICdyZW0nIH07XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBzLmZvY3VzID0gY2xhbXAocy5mb2N1cyArIDQuMCwgMCwgMTAwKTtcbiAgICAgICAgcmV0dXJuIHsgbGFiZWw6ICcrNCUgRk9DVVMnLCBjb2xvcjogJyNjMDg0ZmMnLCBlZmZlY3Q6ICdyZW0nIH07XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHVibGljIG5leHRNaW5pR2FtZVR5cGUoKTogTWluaUdhbWVUeXBlIHtcbiAgICBjb25zdCB0ID0gdGhpcy5taW5pR2FtZVJvdGF0aW9uW3RoaXMubWluaUdhbWVJbmRleCAlIHRoaXMubWluaUdhbWVSb3RhdGlvbi5sZW5ndGhdO1xuICAgIHRoaXMubWluaUdhbWVJbmRleCArPSAxO1xuICAgIHJldHVybiB0O1xuICB9XG5cbiAgcHVibGljIHJlc29sdmVNaW5pR2FtZShzdWNjZXNzOiBib29sZWFuKTogdm9pZCB7XG4gICAgY29uc3QgcyA9IHRoaXMuc3RhdGU7XG4gICAgcy5taW5pR2FtZUFjdGl2ZSA9IGZhbHNlO1xuICAgIHMub3ZlcmxvYWRDb29sZG93bkggPSA3LjU7XG4gICAgaWYgKHN1Y2Nlc3MpIHtcbiAgICAgIHMubWluaUdhbWVzQ2xlYXJlZCArPSAxO1xuICAgICAgcy53YXN0ZSA9IGNsYW1wKHMud2FzdGUgLSAyMCwgMCwgMTAwKTtcbiAgICAgIHMuZm9jdXMgPSBjbGFtcChzLmZvY3VzICsgMTUsIDAsIDEwMCk7XG4gICAgICBzLmx0bSA9ICsocy5sdG0gKyAxMikudG9GaXhlZCgxKTtcbiAgICAgIGZvciAoY29uc3QgbiBvZiBzLm5vZGVzKSB7XG4gICAgICAgIG4ud2FzdGUgPSBjbGFtcChuLndhc3RlIC0gMjIsIDAsIDEwMCk7XG4gICAgICB9XG4gICAgfSBlbHNlIHtcbiAgICAgIHMud2FzdGUgPSBjbGFtcChzLndhc3RlICsgNywgMCwgMTAwKTtcbiAgICAgIHMuZm9jdXMgPSBjbGFtcChzLmZvY3VzIC0gMTIsIDAsIDEwMCk7XG4gICAgfVxuICAgIHRoaXMucmVjb21wdXRlU2NvcmUoKTtcbiAgfVxuXG4gIHB1YmxpYyByZWNvbXB1dGVTY29yZSgpOiB2b2lkIHtcbiAgICBjb25zdCBzID0gdGhpcy5zdGF0ZTtcbiAgICBzLnNjb3JlID0gTWF0aC5yb3VuZChzLmx0bSAqIDEwICsgcy5mb2N1cyAqIDIuNSArIHMubWluaUdhbWVzQ2xlYXJlZCAqIDc1KTtcbiAgICBpZiAocy5vdXRjb21lID09PSAnY29sbGFwc2UnKSB7XG4gICAgICBzLmdyYWRlID0gJ0YnO1xuICAgIH0gZWxzZSBpZiAocy5zY29yZSA+PSAyMjAwICYmIHMuZm9jdXMgPj0gNjUpIHtcbiAgICAgIHMuZ3JhZGUgPSAnUyc7XG4gICAgfSBlbHNlIGlmIChzLnNjb3JlID49IDE1MDAgJiYgcy5mb2N1cyA+PSA0NSkge1xuICAgICAgcy5ncmFkZSA9ICdBJztcbiAgICB9IGVsc2UgaWYgKHMuc2NvcmUgPj0gOTAwKSB7XG4gICAgICBzLmdyYWRlID0gJ0InO1xuICAgIH0gZWxzZSB7XG4gICAgICBzLmdyYWRlID0gJ0MnO1xuICAgIH1cbiAgfVxuXG4gIC8qKiBBZHZhbmNlIHNpbXVsYXRpb24gYnkgZHQgcmVhbCBzZWNvbmRzICovXG4gIHB1YmxpYyB1cGRhdGUoZHRSZWFsU2Vjb25kczogbnVtYmVyKTogU2ltRXZlbnRbXSB7XG4gICAgY29uc3QgZXZlbnRzOiBTaW1FdmVudFtdID0gW107XG4gICAgY29uc3QgcyA9IHRoaXMuc3RhdGU7XG5cbiAgICAvLyBTbW9vdGggdmlzdWFsIGNlbGxTaHJpbmsgaW50ZXJwb2xhdGlvbiBldmVuIHdoZW4gcGF1c2VkL3RpdGxlXG4gICAgY29uc3QgdGFyZ2V0U2hyaW5rID0gcy5zY3JlZW4gPT09ICdwbGF5aW5nJyAmJiBzLm1vZGUgPT09ICdkZWVwJyA/IDEgOiAwO1xuICAgIHMuY2VsbFNocmluayArPSAodGFyZ2V0U2hyaW5rIC0gcy5jZWxsU2hyaW5rKSAqIE1hdGgubWluKDEsIGR0UmVhbFNlY29uZHMgKiAyLjgpO1xuXG4gICAgLy8gVXBkYXRlIG5vZGUgcHVsc2UgdGltZXJzXG4gICAgZm9yIChjb25zdCBub2RlIG9mIHMubm9kZXMpIHtcbiAgICAgIG5vZGUucHVsc2VQaGFzZSArPSBkdFJlYWxTZWNvbmRzICogKHMubW9kZSA9PT0gJ3N0dWR5JyA/IDIuNiA6IHMubW9kZSA9PT0gJ2RlZXAnID8gMS4xIDogMS45KTtcbiAgICAgIGlmIChub2RlLmJvb3N0VGltZXIgPiAwKSB7XG4gICAgICAgIG5vZGUuYm9vc3RUaW1lciA9IE1hdGgubWF4KDAsIG5vZGUuYm9vc3RUaW1lciAtIGR0UmVhbFNlY29uZHMpO1xuICAgICAgfVxuICAgIH1cblxuICAgIGlmIChzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHMubWluaUdhbWVBY3RpdmUgfHwgcy5zcGVlZCA9PT0gMCkge1xuICAgICAgcmV0dXJuIGV2ZW50cztcbiAgICB9XG5cbiAgICBjb25zdCBkaCA9IGR0UmVhbFNlY29uZHMgKiBIT1VSU19QRVJfUkVBTF9TRUNPTkQgKiBzLnNwZWVkO1xuICAgIHMuaG91cnMgPSBNYXRoLm1pbihUT1RBTF9DWUNMRV9IT1VSUywgcy5ob3VycyArIGRoKTtcblxuICAgIC8vIERheSByb2xsb3ZlciBib251cyBjaGFyZ2VzXG4gICAgY29uc3QgZGF5SWR4ID0gTWF0aC5mbG9vcihzLmhvdXJzIC8gMjQpO1xuICAgIGlmIChkYXlJZHggPiBzLmxhc3REYXlJbmRleCAmJiBkYXlJZHggPCAzKSB7XG4gICAgICBzLmxhc3REYXlJbmRleCA9IGRheUlkeDtcbiAgICAgIHMuY2FmZmVpbmVDaGFyZ2VzID0gTWF0aC5taW4oNCwgcy5jYWZmZWluZUNoYXJnZXMgKyAxKTtcbiAgICAgIHMuYW5jaG9yQ2hhcmdlcyA9IE1hdGgubWluKDQsIHMuYW5jaG9yQ2hhcmdlcyArIDEpO1xuICAgICAgZXZlbnRzLnB1c2goe1xuICAgICAgICB0eXBlOiAnZGF5X2NoYW5nZScsXG4gICAgICAgIG1lc3NhZ2U6IGBEYXkgJHtkYXlJZHggKyAxfSBiZWdpbnMhICsxIENhZmZlaW5lIFBhdGNoICYgKzEgTWVtb3J5IEFuY2hvcmAsXG4gICAgICB9KTtcbiAgICB9XG5cbiAgICAvLyBUb29sIHRpbWVyc1xuICAgIGlmIChzLmNhZmZlaW5lUmVtYWluaW5nSCA+IDApIHtcbiAgICAgIHMuY2FmZmVpbmVSZW1haW5pbmdIID0gTWF0aC5tYXgoMCwgcy5jYWZmZWluZVJlbWFpbmluZ0ggLSBkaCk7XG4gICAgICBpZiAocy5jYWZmZWluZVJlbWFpbmluZ0ggPT09IDAgJiYgcy5jYWZmZWluZVBlbmRpbmdSZWJvdW5kKSB7XG4gICAgICAgIHMuY2FmZmVpbmVQZW5kaW5nUmVib3VuZCA9IGZhbHNlO1xuICAgICAgICBzLndhc3RlID0gY2xhbXAocy53YXN0ZSArIDcuNSwgMCwgMTAwKTtcbiAgICAgICAgcy5mYXRpZ3VlID0gY2xhbXAocy5mYXRpZ3VlICsgNiwgMCwgMTAwKTtcbiAgICAgICAgZXZlbnRzLnB1c2goe1xuICAgICAgICAgIHR5cGU6ICdjYWZmZWluZV9yZWJvdW5kJyxcbiAgICAgICAgICBtZXNzYWdlOiAnQ2FmZmVpbmUgUGF0Y2ggd29yZSBvZmY6IGFkZW5vc2luZSByZWJvdW5kICgrV2FzdGUgJiArRmF0aWd1ZSknLFxuICAgICAgICB9KTtcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKHMuYW5jaG9yUmVtYWluaW5nSCA+IDApIHtcbiAgICAgIHMuYW5jaG9yUmVtYWluaW5nSCA9IE1hdGgubWF4KDAsIHMuYW5jaG9yUmVtYWluaW5nSCAtIGRoKTtcbiAgICB9XG4gICAgaWYgKHMub3ZlcmxvYWRDb29sZG93bkggPiAwKSB7XG4gICAgICBzLm92ZXJsb2FkQ29vbGRvd25IID0gTWF0aC5tYXgoMCwgcy5vdmVybG9hZENvb2xkb3duSCAtIGRoKTtcbiAgICB9XG5cbiAgICBjb25zdCB7IGlzTmlnaHQgfSA9IHRoaXMuZ2V0VGltZU9mRGF5KCk7XG4gICAgY29uc3QgY2FmZmVpbmVBY3RpdmUgPSBzLmNhZmZlaW5lUmVtYWluaW5nSCA+IDA7XG4gICAgY29uc3QgYW5jaG9yQWN0aXZlID0gcy5hbmNob3JSZW1haW5pbmdIID4gMDtcblxuICAgIC8vIE1vZGUtZHJpdmVuIHJlc291cmNlIGR5bmFtaWNzIChwZXIgZ2FtZSBob3VyKVxuICAgIGlmIChzLm1vZGUgPT09ICdzdHVkeScpIHtcbiAgICAgIGNvbnN0IGRheUJvbnVzID0gaXNOaWdodCA/IDAuODUgOiAxLjI7XG4gICAgICBjb25zdCBmb2N1c0ZhY3RvciA9IDAuMjUgKyAocy5mb2N1cyAvIDEwMCkgKiAwLjk1O1xuICAgICAgY29uc3Qgc3RtR2FpbiA9IDcuNCAqIGRheUJvbnVzICogZm9jdXNGYWN0b3I7XG4gICAgICBjb25zdCB3YXN0ZUdhaW4gPSA1LjQgKiAoY2FmZmVpbmVBY3RpdmUgPyAxLjE1IDogMS4wKTtcbiAgICAgIGNvbnN0IGZhdGlndWVHYWluID0gNS4yICogKGNhZmZlaW5lQWN0aXZlID8gMC4zNSA6IDEuMCk7XG4gICAgICBjb25zdCBmb2N1c0RyYWluID0gKDEuNiArIChzLndhc3RlIC8gMTAwKSAqIDQuNCArIChzLmZhdGlndWUgLyAxMDApICogNC4wKSAqIChjYWZmZWluZUFjdGl2ZSA/IDAuMyA6IDEuMCk7XG5cbiAgICAgIHMuc3RtID0gY2xhbXAocy5zdG0gKyBzdG1HYWluICogZGgsIDAsIDEwMCk7XG4gICAgICBzLndhc3RlID0gY2xhbXAocy53YXN0ZSArIHdhc3RlR2FpbiAqIGRoLCAwLCAxMDApO1xuICAgICAgcy5mYXRpZ3VlID0gY2xhbXAocy5mYXRpZ3VlICsgZmF0aWd1ZUdhaW4gKiBkaCwgMCwgMTAwKTtcbiAgICAgIHMuZm9jdXMgPSBjbGFtcChzLmZvY3VzIC0gZm9jdXNEcmFpbiAqIGRoLCAwLCAxMDApO1xuICAgIH0gZWxzZSBpZiAocy5tb2RlID09PSAnZGVlcCcpIHtcbiAgICAgIGNvbnN0IG5pZ2h0Qm9udXMgPSBpc05pZ2h0ID8gMS4yNSA6IDAuOTI7XG4gICAgICBjb25zdCBjYWZQZW5hbHR5ID0gY2FmZmVpbmVBY3RpdmUgPyAwLjU1IDogMS4wO1xuICAgICAgY29uc3QgZmx1c2hSYXRlID0gMTMuNSAqIG5pZ2h0Qm9udXMgKiBjYWZQZW5hbHR5O1xuICAgICAgY29uc3QgZmF0aWd1ZVJlYyA9IDExLjAgKiBuaWdodEJvbnVzICogY2FmUGVuYWx0eTtcbiAgICAgIGNvbnN0IGZvY3VzUmVjID0gNC4yICogbmlnaHRCb251cztcblxuICAgICAgcy53YXN0ZSA9IGNsYW1wKHMud2FzdGUgLSBmbHVzaFJhdGUgKiBkaCwgMCwgMTAwKTtcbiAgICAgIHMuZmF0aWd1ZSA9IGNsYW1wKHMuZmF0aWd1ZSAtIGZhdGlndWVSZWMgKiBkaCwgMCwgMTAwKTtcbiAgICAgIHMuZm9jdXMgPSBjbGFtcChzLmZvY3VzICsgZm9jdXNSZWMgKiBkaCwgMCwgMTAwKTtcbiAgICB9IGVsc2Uge1xuICAgICAgLy8gUkVNIFNsZWVwXG4gICAgICBjb25zdCBuaWdodEJvbnVzID0gaXNOaWdodCA/IDEuMjIgOiAwLjk1O1xuICAgICAgY29uc3Qgd2FzdGVQZW5hbHR5ID0gcy53YXN0ZSA+IDY1ID8gMC41IDogMS4wO1xuICAgICAgY29uc3QgYW5jaG9yQm9udXMgPSBhbmNob3JBY3RpdmUgPyAxLjE4IDogMS4wO1xuICAgICAgY29uc3QgY29udmVydFJhdGUgPSAxMS41ICogbmlnaHRCb251cyAqIHdhc3RlUGVuYWx0eSAqIGFuY2hvckJvbnVzO1xuICAgICAgY29uc3QgYWN0dWFsQ29udmVydCA9IE1hdGgubWluKHMuc3RtLCBjb252ZXJ0UmF0ZSAqIGRoKTtcblxuICAgICAgcy5zdG0gPSBjbGFtcChzLnN0bSAtIGFjdHVhbENvbnZlcnQsIDAsIDEwMCk7XG4gICAgICBzLmx0bSA9ICsocy5sdG0gKyBhY3R1YWxDb252ZXJ0ICogMS4xNSkudG9GaXhlZCgyKTtcbiAgICAgIHMuZm9jdXMgPSBjbGFtcChzLmZvY3VzICsgOS4yICogbmlnaHRCb251cyAqIGRoLCAwLCAxMDApO1xuICAgICAgcy5mYXRpZ3VlID0gY2xhbXAocy5mYXRpZ3VlIC0gNS4yICogbmlnaHRCb251cyAqIGRoLCAwLCAxMDApO1xuICAgICAgLy8gU2xpZ2h0IGdlbnRsZSB3YXN0ZSBjbGVhcmluZyBkdXJpbmcgUkVNXG4gICAgICBzLndhc3RlID0gY2xhbXAocy53YXN0ZSAtIDEuOCAqIGRoLCAwLCAxMDApO1xuICAgIH1cblxuICAgIC8vIEhpZ2gtd2FzdGUgU1RNIGRlY2F5IHVubGVzcyBNZW1vcnkgQW5jaG9yIGlzIGFjdGl2ZVxuICAgIGlmICghYW5jaG9yQWN0aXZlICYmIHMud2FzdGUgPiA2MiAmJiBzLnN0bSA+IDAgJiYgcy5tb2RlICE9PSAncmVtJykge1xuICAgICAgY29uc3QgZGVjYXlSYXRlID0gKChzLndhc3RlIC0gNjIpIC8gMzgpICogNC4yO1xuICAgICAgcy5zdG0gPSBjbGFtcChzLnN0bSAtIGRlY2F5UmF0ZSAqIGRoLCAwLCAxMDApO1xuICAgIH1cblxuICAgIC8vIFN5bmMgbG9jYWwgbm9kZSB3YXN0ZSAmIGVuZ3JhbXMgc21vb3RobHkgdG93YXJkIGdsb2JhbCB0cmVuZHNcbiAgICBmb3IgKGNvbnN0IG5vZGUgb2Ygcy5ub2Rlcykge1xuICAgICAgY29uc3QgdGFyZ2V0V2FzdGUgPSBjbGFtcChzLndhc3RlICsgTWF0aC5zaW4obm9kZS5wdWxzZVBoYXNlICogMC41KSAqIDgsIDAsIDEwMCk7XG4gICAgICBub2RlLndhc3RlICs9ICh0YXJnZXRXYXN0ZSAtIG5vZGUud2FzdGUpICogTWF0aC5taW4oMSwgZGggKiAwLjgpO1xuICAgICAgY29uc3QgdGFyZ2V0RW5ncmFtID0gY2xhbXAocy5zdG0gKiAobm9kZS5yb2xlID09PSAnbWVtb3J5JyA/IDEuMTUgOiAwLjkpLCAwLCAxMDApO1xuICAgICAgbm9kZS5lbmdyYW1zICs9ICh0YXJnZXRFbmdyYW0gLSBub2RlLmVuZ3JhbXMpICogTWF0aC5taW4oMSwgZGggKiAwLjkpO1xuICAgIH1cblxuICAgIGlmIChzLndhc3RlID4gcy5wZWFrV2FzdGUpIHtcbiAgICAgIHMucGVha1dhc3RlID0gcy53YXN0ZTtcbiAgICB9XG5cbiAgICAvLyBTeW5hcHRpYyBPdmVybG9hZCBtaW5pLWdhbWUgdHJpZ2dlciB3aGVuIG1ldGFib2xpYyB3YXN0ZSBnZXRzIGRhbmdlcm91c2x5IGhpZ2hcbiAgICBpZiAocy53YXN0ZSA+PSA3NCAmJiBzLm92ZXJsb2FkQ29vbGRvd25IIDw9IDApIHtcbiAgICAgIHMubWluaUdhbWVBY3RpdmUgPSB0cnVlO1xuICAgICAgY29uc3QgbWcgPSB0aGlzLm5leHRNaW5pR2FtZVR5cGUoKTtcbiAgICAgIGV2ZW50cy5wdXNoKHtcbiAgICAgICAgdHlwZTogJ292ZXJsb2FkX3RyaWdnZXInLFxuICAgICAgICBtaW5pR2FtZTogbWcsXG4gICAgICAgIG1lc3NhZ2U6ICdTeW5hcHRpYyBPdmVybG9hZCEgQ2xlYXIgdGhlIG5ldXJhbCBkaXNydXB0aW9uIHRvIHN0YWJpbGl6ZSB0aGUgY29ydGV4LicsXG4gICAgICB9KTtcbiAgICB9XG5cbiAgICAvLyBDcml0aWNhbCBjb2xsYXBzZSBjaGVja1xuICAgIGlmIChzLndhc3RlID49IDk4LjUpIHtcbiAgICAgIHMuY3JpdGljYWxXYXN0ZUggKz0gZGg7XG4gICAgfSBlbHNlIHtcbiAgICAgIHMuY3JpdGljYWxXYXN0ZUggPSBNYXRoLm1heCgwLCBzLmNyaXRpY2FsV2FzdGVIIC0gZGggKiAxLjUpO1xuICAgIH1cblxuICAgIGlmIChzLmZvY3VzIDw9IDAuMSkge1xuICAgICAgcy5mb2N1cyA9IDA7XG4gICAgICBzLnNjcmVlbiA9ICdnYW1lb3Zlcic7XG4gICAgICBzLm91dGNvbWUgPSAnY29sbGFwc2UnO1xuICAgICAgcy5jb2xsYXBzZVJlYXNvbiA9ICdSZWFjdGlvbiBzcGVlZCBhbmQgZm9jdXMgY29sbGFwc2VkIGZyb20gZXh0cmVtZSBzbGVlcCBkZXByaXZhdGlvbi4nO1xuICAgICAgdGhpcy5yZWNvbXB1dGVTY29yZSgpO1xuICAgICAgZXZlbnRzLnB1c2goeyB0eXBlOiAnZ2FtZV9lbmQnLCBtZXNzYWdlOiBzLmNvbGxhcHNlUmVhc29uIH0pO1xuICAgICAgcmV0dXJuIGV2ZW50cztcbiAgICB9XG5cbiAgICBpZiAocy5jcml0aWNhbFdhc3RlSCA+PSAzLjIpIHtcbiAgICAgIHMuc2NyZWVuID0gJ2dhbWVvdmVyJztcbiAgICAgIHMub3V0Y29tZSA9ICdjb2xsYXBzZSc7XG4gICAgICBzLmNvbGxhcHNlUmVhc29uID0gJ1RveGljIGJldGEtYW15bG9pZCBhY2N1bXVsYXRpb24gb3ZlcndoZWxtZWQgY29ydGljYWwgc3luYXBzZXMuJztcbiAgICAgIHRoaXMucmVjb21wdXRlU2NvcmUoKTtcbiAgICAgIGV2ZW50cy5wdXNoKHsgdHlwZTogJ2dhbWVfZW5kJywgbWVzc2FnZTogcy5jb2xsYXBzZVJlYXNvbiB9KTtcbiAgICAgIHJldHVybiBldmVudHM7XG4gICAgfVxuXG4gICAgLy8gNzItSG91ciBWaWN0b3J5IGNoZWNrXG4gICAgaWYgKHMuaG91cnMgPj0gVE9UQUxfQ1lDTEVfSE9VUlMpIHtcbiAgICAgIHMuaG91cnMgPSBUT1RBTF9DWUNMRV9IT1VSUztcbiAgICAgIHMuc2NyZWVuID0gJ2dhbWVvdmVyJztcbiAgICAgIHMub3V0Y29tZSA9ICd3aW4nO1xuICAgICAgdGhpcy5yZWNvbXB1dGVTY29yZSgpO1xuICAgICAgZXZlbnRzLnB1c2goeyB0eXBlOiAnZ2FtZV9lbmQnLCBtZXNzYWdlOiAnNzItSG91ciBDaXJjYWRpYW4gQ3ljbGUgQ29tcGxldGVkIScgfSk7XG4gICAgICByZXR1cm4gZXZlbnRzO1xuICAgIH1cblxuICAgIHRoaXMucmVjb21wdXRlU2NvcmUoKTtcbiAgICByZXR1cm4gZXZlbnRzO1xuICB9XG59XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IFBsYXRmb3JtIHN0b3JhZ2UsIGF1dG8tc2F2ZSwgYW5kIHRvdWNoLWdhbWVwYWQgaGVscGVycyBmb3JcbiAqIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIFdyYXBzIGB3aW5kb3cucGlsbG93Zm9ydD8uc3RvcmFnZWAgKHdpdGggYSBzYWZlIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrIGZvclxuICogbG9jYWwgcGxheXRlc3RzIGFuZCBzdGFuZGFsb25lIHByZXZpZXdzKSBhbmQgYHdpbmRvdy5waWxsb3dmb3J0Py5nYW1lcGFkYFxuICogc28gZ2FtZXMgZG8gbm90IG5lZWQgdG8gcmUtaW1wbGVtZW50IHBlcnNpc3RlbmNlIHBsdW1iaW5nIG9yIHJlYWQgU0RLIGAuZC50c2BcbiAqIGZpbGVzIG9uIGV2ZXJ5IGJ1aWxkLlxuICovXG5cbi8qKiBBIHRvdWNoLWdhbWVwYWQgYnV0dG9uIHNwZWMgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCB0eXBlIEdhbWVwYWRCdXR0b24gPSB0cnVlIHwgc3RyaW5nIHwge2xhYmVsOiBzdHJpbmc7IGtleTogc3RyaW5nfTtcblxuLyoqIFRvdWNoLWdhbWVwYWQgY29udHJvbCBsYXlvdXQgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgR2FtZXBhZENvbnRyb2xzIHtcbiAgZHBhZD86IHRydWUgfCAnYXJyb3dzJyB8ICd3YXNkJztcbiAgYT86IEdhbWVwYWRCdXR0b247XG4gIGI/OiBHYW1lcGFkQnV0dG9uO1xuICB4PzogR2FtZXBhZEJ1dHRvbjtcbiAgeT86IEdhbWVwYWRCdXR0b247XG4gIGxvb2s/OiAoZHg6IG51bWJlciwgZHk6IG51bWJlcikgPT4gdm9pZDtcbiAgem9vbT86IHRydWU7XG59XG5cbi8qKiBPcHRpb25zIGZvciByZWdpc3RlckF1dG9TYXZlKCksIG1hdGNoaW5nIGBwaWxsb3dmb3J0L3N0b3JhZ2UuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1dG9TYXZlT3B0aW9ucyB7XG4gIC8qKiBQZXJpb2RpYyBzYXZlIGludGVydmFsIGluIG1zIChkZWZhdWx0IDEwMDAwLCBtaW4gMTAwMDsgMCBkaXNhYmxlcykuICovXG4gIGludGVydmFsTXM/OiBudW1iZXI7XG4gIC8qKiBXaGVuIHNldCwgcGVyc2lzdHMgdGhlIGNhbGxiYWNrJ3MgcmV0dXJuIHZhbHVlIHVuZGVyIHRoaXMgc2luZ2xlIGtleS4gKi9cbiAga2V5Pzogc3RyaW5nO1xufVxuXG4vKiogQ2FsbGJhY2sgcGFzc2VkIHRvIHJlZ2lzdGVyQXV0b1NhdmUoKS4gKi9cbmV4cG9ydCB0eXBlIEF1dG9TYXZlQ2FsbGJhY2sgPSAoXG4gIHJlYXNvbjogc3RyaW5nLFxuKSA9PlxuICB8IFJlY29yZDxzdHJpbmcsIHVua25vd24+XG4gIHwgdW5rbm93blxuICB8IHZvaWRcbiAgfCBQcm9taXNlPFJlY29yZDxzdHJpbmcsIHVua25vd24+IHwgdW5rbm93biB8IHZvaWQ+O1xuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydFN0b3JhZ2Uge1xuICBnZXQ8VCA9IHVua25vd24+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU/OiBUKTogUHJvbWlzZTxUIHwgbnVsbD47XG4gIHNldDxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+O1xuICBkZWxldGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+O1xuICBvbkF1dG9TYXZlKGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLCBvcHRpb25zPzogQXV0b1NhdmVPcHRpb25zKTogKCkgPT4gdm9pZDtcbn1cblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRHbG9iYWwge1xuICBzdG9yYWdlPzogUGlsbG93Zm9ydFN0b3JhZ2U7XG4gIGdhbWVwYWQ/OiB7XG4gICAgc2V0Q29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkO1xuICB9O1xufVxuXG4vKipcbiAqIE1heCB0aW1lIChtcykgdG8gd2FpdCBmb3IgdGhlIHBhcmVudC1mcmFtZSBzdG9yYWdlIGJyaWRnZSBiZWZvcmUgZmFsbGluZyBiYWNrXG4gKiB0byBgbG9jYWxTdG9yYWdlYC4gUHJldmVudHMgMTVzIGZyZWV6ZXMgd2hlbiBhIGdhbWUgaXMgZW1iZWRkZWQgaW4gYW4gaWZyYW1lXG4gKiB3aXRob3V0IFBpbGxvd2ZvcnQncyBzdG9yYWdlIGhvc3QgKGUuZy4gWmlwbGluZSBTeFMgb3IgQ3Jvd2RQaXgpLlxuICovXG5jb25zdCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyA9IDIwMDA7XG5cbi8qKiBTdG9yYWdlIGluc3RhbmNlcyB0aGF0IHRpbWVkIG91dCB3aXRoIG5vIGhvc3QgcmVzcG9uZGVyIChjaXJjdWl0IGJyZWFrZXIpLiAqL1xuY29uc3QgdGltZWRPdXRTdG9yYWdlcyA9IG5ldyBXZWFrU2V0PFBpbGxvd2ZvcnRTdG9yYWdlPigpO1xuXG5mdW5jdGlvbiBnZXRQaWxsb3dmb3J0KCk6IFBpbGxvd2ZvcnRHbG9iYWwgfCB1bmRlZmluZWQge1xuICByZXR1cm4gKGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfSkucGlsbG93Zm9ydDtcbn1cblxuZnVuY3Rpb24gY2FsbEhvc3RTdG9yYWdlPFQ+KFxuICBzdG9yYWdlOiBQaWxsb3dmb3J0U3RvcmFnZSxcbiAgZm46ICgpID0+IFByb21pc2U8VD4sXG4pOiBQcm9taXNlPFQ+IHtcbiAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIFByb21pc2UucmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgfVxuICByZXR1cm4gbmV3IFByb21pc2U8VD4oKHJlc29sdmUsIHJlamVjdCkgPT4ge1xuICAgIGxldCBzZXR0bGVkID0gZmFsc2U7XG4gICAgY29uc3QgdGltZXIgPSBzZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgIGlmIChzZXR0bGVkKSByZXR1cm47XG4gICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgIHRpbWVkT3V0U3RvcmFnZXMuYWRkKHN0b3JhZ2UpO1xuICAgICAgY29uc29sZS53YXJuKFxuICAgICAgICAnW3dlYi1raXRdIGhvc3Qgc3RvcmFnZSB0aW1lZCBvdXQ7IGZhbGxpbmcgYmFjayB0byBsb2NhbFN0b3JhZ2UgZm9yIHRoaXMgc2Vzc2lvbi4nLFxuICAgICAgKTtcbiAgICAgIHJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gICAgfSwgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMpO1xuXG4gICAgUHJvbWlzZS5yZXNvbHZlKClcbiAgICAgIC50aGVuKGZuKVxuICAgICAgLnRoZW4oXG4gICAgICAgICh2YWx1ZSkgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlc29sdmUodmFsdWUpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICAgKGVycikgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlamVjdChlcnIpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICk7XG4gIH0pO1xufVxuXG5mdW5jdGlvbiByZWFkTG9jYWxTdG9yYWdlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBUIHtcbiAgdHJ5IHtcbiAgICBjb25zdCByYXcgPSBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uZ2V0SXRlbShrZXkpO1xuICAgIGlmIChyYXcgPT09IG51bGwgfHwgcmF3ID09PSB1bmRlZmluZWQpIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gICAgcmV0dXJuIEpTT04ucGFyc2UocmF3KSBhcyBUO1xuICB9IGNhdGNoIHtcbiAgICByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICB9XG59XG5cbmZ1bmN0aW9uIHdyaXRlTG9jYWxTdG9yYWdlKGtleTogc3RyaW5nLCB2YWx1ZTogdW5rbm93bik6IHZvaWQge1xuICB0cnkge1xuICAgIGlmICh2YWx1ZSA9PT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCBzZXJpYWxpemVkID0gSlNPTi5zdHJpbmdpZnkodmFsdWUpO1xuICAgIGlmIChzZXJpYWxpemVkICE9PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5zZXRJdGVtKGtleSwgc2VyaWFsaXplZCk7XG4gICAgfVxuICB9IGNhdGNoIHtcbiAgICAvLyBPcGFxdWUgYmxvYjogaWZyYW1lcyBhbmQgcXVvdGEgZXJyb3JzIHRocm93OyBpZ25vcmUgc2FmZWx5LlxuICB9XG59XG5cbi8qKlxuICogUmVhZHMgcGVyc2lzdGVkIEpTT04gZm9yIGBrZXlgLCBmYWxsaW5nIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAgYW5kIHRoZW5cbiAqIGBkZWZhdWx0VmFsdWVgIHdoZW4gbWlzc2luZyBvciB1bnJlYWRhYmxlLlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gbG9hZFN0YXRlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmdldCkge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCB2YWx1ZSA9IGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PlxuICAgICAgICBzdG9yYWdlLmdldDxUPihrZXksIGRlZmF1bHRWYWx1ZSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHZhbHVlID09PSBudWxsIHx8IHZhbHVlID09PSB1bmRlZmluZWQgPyBkZWZhdWx0VmFsdWUgOiB2YWx1ZTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHJldHVybiByZWFkTG9jYWxTdG9yYWdlKGtleSwgZGVmYXVsdFZhbHVlKTtcbn1cblxuLyoqXG4gKiBQZXJzaXN0cyBKU09OLXNlcmlhbGl6YWJsZSBgdmFsdWVgIHVuZGVyIGBrZXlgIHZpYSBwbGF0Zm9ybSBzdG9yYWdlLCBmYWxsaW5nXG4gKiBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgLiBOZXZlciB0aHJvd3Mgb24gc3RvcmFnZSB1bmF2YWlsYWJpbGl0eS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHNhdmVTdGF0ZTxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LnNldCkge1xuICAgIHRyeSB7XG4gICAgICByZXR1cm4gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2Uuc2V0KGtleSwgdmFsdWUpKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHdyaXRlTG9jYWxTdG9yYWdlKGtleSwgdmFsdWUpO1xuICByZXR1cm4gdmFsdWU7XG59XG5cbi8qKiBEZWxldGVzIGBrZXlgIGZyb20gcGxhdGZvcm0gc3RvcmFnZSAob3IgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2spLiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGRlbGV0ZVN0YXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5kZWxldGUpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2UuZGVsZXRlKGtleSkpO1xuICAgICAgcmV0dXJuO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgdHJ5IHtcbiAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaW4gb3BhcXVlIGlmcmFtZXMuXG4gIH1cbn1cblxuZnVuY3Rpb24gbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogdm9pZCB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICB3cml0ZUxvY2FsU3RvcmFnZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgZm9yIChjb25zdCBbaywgdl0gb2YgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPikpIHtcbiAgICAgIGlmICh2ICE9PSB1bmRlZmluZWQpIHdyaXRlTG9jYWxTdG9yYWdlKGssIHYpO1xuICAgIH1cbiAgfVxufVxuXG5hc3luYyBmdW5jdGlvbiBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IFByb21pc2U8dm9pZD4ge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgYXdhaXQgc2F2ZVN0YXRlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pXG4gICAgICAgIC5maWx0ZXIoKFssIHZdKSA9PiB2ICE9PSB1bmRlZmluZWQpXG4gICAgICAgIC5tYXAoKFtrLCB2XSkgPT4gc2F2ZVN0YXRlKGssIHYpKSxcbiAgICApO1xuICB9XG59XG5cbi8qKlxuICogUmVnaXN0ZXJzIGFuIGF1dG8tc2F2ZSBjYWxsYmFjayB1c2luZyBgcGlsbG93Zm9ydC5zdG9yYWdlLm9uQXV0b1NhdmVgIHdoZW5cbiAqIGF2YWlsYWJsZSwgb3IgZmFsbHMgYmFjayB0byBgdmlzaWJpbGl0eWNoYW5nZWAsIGBwYWdlaGlkZWAsIGFuZCBhIHBlcmlvZGljXG4gKiB0aW1lciB3cml0aW5nIHRocm91Z2ggYHNhdmVTdGF0ZWAuIFJldHVybnMgYHVuc3Vic2NyaWJlKClgLlxuICovXG5leHBvcnQgZnVuY3Rpb24gcmVnaXN0ZXJBdXRvU2F2ZShcbiAgY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyA9IHt9LFxuKTogKCkgPT4gdm9pZCB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5vbkF1dG9TYXZlICYmICF0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBzdG9yYWdlLm9uQXV0b1NhdmUoYXN5bmMgKHJlYXNvbikgPT4ge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgICAgICByZXR1cm4gdW5kZWZpbmVkO1xuICAgICAgfVxuICAgICAgLy8gTWlycm9yIHRvIGxvY2FsU3RvcmFnZSAoY2F1Z2h0IG5vLW9wIGluIHJlYWwgUGlsbG93Zm9ydCBnYW1lIGlmcmFtZXMpXG4gICAgICAvLyBzbyBob3N0bGVzcyBpZnJhbWVzIHN0aWxsIHBlcnNpc3QgaWYgbm8gZWFybGllciByZWFkIHRpbWVkIG91dCwgd2hpbGVcbiAgICAgIC8vIHJldHVybmluZyBgZGF0YWAgcHJlc2VydmVzIHN0b3JhZ2UuanMncyBzZXRCYXRjaCArIGZsdXNoSW1tZWRpYXRlLlxuICAgICAgbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShkYXRhLCBvcHRpb25zKTtcbiAgICAgIHJldHVybiBkYXRhO1xuICAgIH0sIG9wdGlvbnMpO1xuICB9XG5cbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGNvbnN0IHJ1biA9IGFzeW5jIChyZWFzb246IHN0cmluZykgPT4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIHRyeSB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICB9IGNhdGNoIChlcnJvcikge1xuICAgICAgY29uc29sZS5lcnJvcignW3dlYi1raXRdIGF1dG8tc2F2ZTonLCBlcnJvcik7XG4gICAgfVxuICB9O1xuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCBsaXN0ZW5lck9wdHMgPSB7c2lnbmFsOiBhYm9ydC5zaWduYWx9O1xuICBjb25zdCBkb2MgPSAoZ2xvYmFsVGhpcyBhcyB7ZG9jdW1lbnQ/OiBEb2N1bWVudH0pLmRvY3VtZW50O1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBkb2M/LmFkZEV2ZW50TGlzdGVuZXIoXG4gICAgJ3Zpc2liaWxpdHljaGFuZ2UnLFxuICAgICgpID0+IHtcbiAgICAgIGlmIChkb2M/LnZpc2liaWxpdHlTdGF0ZSA9PT0gJ2hpZGRlbicpIHZvaWQgcnVuKCd2aXNpYmlsaXR5Y2hhbmdlJyk7XG4gICAgfSxcbiAgICBsaXN0ZW5lck9wdHMsXG4gICk7XG4gIHdpbj8uYWRkRXZlbnRMaXN0ZW5lcigncGFnZWhpZGUnLCAoKSA9PiB2b2lkIHJ1bigncGFnZWhpZGUnKSwgbGlzdGVuZXJPcHRzKTtcblxuICBjb25zdCByYXdJbnRlcnZhbCA9IG9wdGlvbnMuaW50ZXJ2YWxNcyA/PyAxMDAwMDtcbiAgbGV0IHRpbWVyOiBSZXR1cm5UeXBlPHR5cGVvZiBzZXRJbnRlcnZhbD4gfCBudWxsID0gbnVsbDtcbiAgaWYgKE51bWJlci5pc0Zpbml0ZShyYXdJbnRlcnZhbCkgJiYgcmF3SW50ZXJ2YWwgPiAwKSB7XG4gICAgY29uc3QgY2xhbXBlZE1zID0gTWF0aC5tYXgoMTAwMCwgcmF3SW50ZXJ2YWwpO1xuICAgIHRpbWVyID0gc2V0SW50ZXJ2YWwoKCkgPT4gdm9pZCBydW4oJ2ludGVydmFsJyksIGNsYW1wZWRNcyk7XG4gIH1cblxuICByZXR1cm4gKCkgPT4ge1xuICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICBhYm9ydC5hYm9ydCgpO1xuICAgIGlmICh0aW1lciAhPT0gbnVsbCkgY2xlYXJJbnRlcnZhbCh0aW1lcik7XG4gIH07XG59XG5cbi8qKlxuICogU2hvd3Mgb3IgdXBkYXRlcyB0b3VjaCBjb250cm9scyBvbiBwaG9uZXMsIG9yIGhpZGVzIHRoZW0gd2hlbiBgbnVsbGAuXG4gKiBTYWZlIG5vLW9wIHdoZW4gdGhlIHRvdWNoLWdhbWVwYWQgc2NyaXB0IGlzIG5vdCBsb2FkZWQuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBzZXRUb3VjaENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgKFxuICAgICAgZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9XG4gICAgKS5waWxsb3dmb3J0Py5nYW1lcGFkPy5zZXRDb250cm9scyhjb250cm9scyk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpZiB0b3VjaC1nYW1lcGFkIGhvc3Qgc2NyaXB0IGlzIHVuYXZhaWxhYmxlLlxuICB9XG59XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IEVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gcGx1bWJpbmcgZm9yIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIEhhbmRsZXMgZmlyc3QtZ2VzdHVyZSBBdWRpb0NvbnRleHQgdW5sb2NrLCBpZnJhbWUtc2FmZSBgZmV0Y2goc3RyaW5nKWAgYXVkaW9cbiAqIGxvYWRpbmcsIGxvb3BpbmcgQkdNIHdpdGggY3Jvc3NmYWRlL3N0b3AsIHJhdGUtbGltaXRlZCBvbmUtc2hvdCBTRlgsIHZvbHVtZVxuICogYnVzZXMsIGFuZCBvcHRpb25hbCBtdXRlIHBlcnNpc3RlbmNlLiBDb250YWlucyBubyBwcmVzZXQgc291bmRzOyBleHBvc2VzXG4gKiBgY29udGV4dGAgYW5kIGBzZnhHYWluYC9gYmdtR2FpbmAgc28gZ2FtZXMgd2l0aCBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocyBjYW5cbiAqIGNvbm5lY3QgaW50byB0aGUgc2FtZSB1bmxvY2tlZCwgbXV0ZS1hd2FyZSBidXMuXG4gKi9cblxuaW1wb3J0IHtsb2FkU3RhdGUsIHNhdmVTdGF0ZX0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5cbi8qKiBPcHRpb25zIGZvciBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb09wdGlvbnMge1xuICAvKiogSW5pdGlhbCBCR00gYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuNS4gKi9cbiAgYmdtVm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBTRlggYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuOC4gKi9cbiAgc2Z4Vm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBtdXRlIHN0YXRlIChvdmVycmlkZGVuIGlmIGBtdXRlU3RvcmFnZUtleWAgaGFzIGEgc2F2ZWQgdmFsdWUpLiAqL1xuICBtdXRlZD86IGJvb2xlYW47XG4gIC8qKiBXaGVuIHNldCwgbG9hZHMgYW5kIHBlcnNpc3RzIHRoZSBtdXRlIGJvb2xlYW4gdW5kZXIgdGhpcyBzdG9yYWdlIGtleS4gKi9cbiAgbXV0ZVN0b3JhZ2VLZXk/OiBzdHJpbmc7XG4gIC8qKiBEZWZhdWx0IG1pbmltdW0gbXMgYmV0d2VlbiBpZGVudGljYWwgU0ZYIHBsYXlzLiBEZWZhdWx0IDQwLiAqL1xuICBkZWZhdWx0U2Z4TWluR2FwTXM/OiBudW1iZXI7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHN1cHBseWluZyBhIGZha2UgQXVkaW9Db250ZXh0LiAqL1xuICBjcmVhdGVDb250ZXh0PzogKCkgPT4gQXVkaW9Db250ZXh0O1xuICAvKiogVGVzdCBob29rIGZvciB0aGUgbW9ub3RvbmljIGNsb2NrIChtcykuIERlZmF1bHRzIHRvIGBwZXJmb3JtYW5jZS5ub3dgLiAqL1xuICBub3c/OiAoKSA9PiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5QmdtKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEJnbVBsYXlPcHRpb25zIHtcbiAgbG9vcD86IGJvb2xlYW47XG4gIC8qKiBQZXItdHJhY2sgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBPcHRpb25hbCBmYWRlLWluL291dCBkdXJhdGlvbiBpbiBtcy4gRGVmYXVsdCAwLiAqL1xuICBmYWRlTXM/OiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5U2Z4KCkuICovXG5leHBvcnQgaW50ZXJmYWNlIFNmeFBsYXlPcHRpb25zIHtcbiAgLyoqIFBlci1wbGF5IGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogQmFzZSBwbGF5YmFjayByYXRlLiBEZWZhdWx0IDEuICovXG4gIHJhdGU/OiBudW1iZXI7XG4gIC8qKiBSYW5kb20gXHUwMEIxIHBsYXliYWNrIHJhdGUgc3ByZWFkIChlLmcuIDAuMDggXHUyMTkyIFtyYXRlLTAuMDgsIHJhdGUrMC4wOF0pLiAqL1xuICBqaXR0ZXI/OiBudW1iZXI7XG4gIC8qKiBNaW5pbXVtIG1zIGJldHdlZW4gcGxheXMgb2YgdGhlIHNhbWUga2V5LiBEZWZhdWx0cyB0byBgZGVmYXVsdFNmeE1pbkdhcE1zYC4gKi9cbiAgbWluR2FwTXM/OiBudW1iZXI7XG59XG5cbi8qKiBIYW5kbGUgcmV0dXJuZWQgYnkgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9NYW5hZ2VyIHtcbiAgLyoqIFVubG9ja2VkIEF1ZGlvQ29udGV4dCAobnVsbCBiZWZvcmUgZmlyc3QgdW5sb2NrIG9yIHdoZW4gdW5zdXBwb3J0ZWQpLiAqL1xuICByZWFkb25seSBjb250ZXh0OiBBdWRpb0NvbnRleHQgfCBudWxsO1xuICAvKiogQkdNIGdhaW4gYnVzIGZvciBjdXN0b20gcm91dGluZy4gKi9cbiAgcmVhZG9ubHkgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogU0ZYIGdhaW4gYnVzIGZvciBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocy4gKi9cbiAgcmVhZG9ubHkgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogTGF6aWx5IGNyZWF0ZXMgYW5kIHJlc3VtZXMgdGhlIEF1ZGlvQ29udGV4dDsgc2FmZSB0byBjYWxsIHJlcGVhdGVkbHkuICovXG4gIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+O1xuICAvKiogUHJlbG9hZHMgbmFtZWQgYXVkaW8gVVJMcyBpbiBwYXJhbGxlbDsgbmV2ZXIgcmVqZWN0cyBvbiBtaXNzaW5nIGZpbGVzLiAqL1xuICBsb2FkKFxuICAgIHRyYWNrczogUmVjb3JkPHN0cmluZywgc3RyaW5nIHwgVVJMPixcbiAgKTogUHJvbWlzZTx7bG9hZGVkOiBzdHJpbmdbXTsgZmFpbGVkOiBzdHJpbmdbXX0+O1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBsb29waW5nIEJHTS4gKi9cbiAgcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogQmdtUGxheU9wdGlvbnMpOiB2b2lkO1xuICAvKiogU3RvcHMgYWN0aXZlIEJHTSAod2l0aCBvcHRpb25hbCBmYWRlLW91dCBpbiBtcykuICovXG4gIHN0b3BCZ20oZmFkZU1zPzogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgYSBvbmUtc2hvdCBTRlguICovXG4gIHBsYXlTZngoa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IFNmeFBsYXlPcHRpb25zKTogdm9pZDtcbiAgc2V0TXV0ZWQobXV0ZWQ6IGJvb2xlYW4pOiB2b2lkO1xuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW47XG4gIGlzTXV0ZWQoKTogYm9vbGVhbjtcbiAgc2V0QmdtVm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgc2V0U2Z4Vm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFN0b3BzIGF1ZGlvLCByZW1vdmVzIGdlc3R1cmUgbGlzdGVuZXJzLCBhbmQgY2xvc2VzIHRoZSBBdWRpb0NvbnRleHQuICovXG4gIGRpc3Bvc2UoKTogdm9pZDtcbn1cblxuZnVuY3Rpb24gY2xhbXAwMSh2OiBudW1iZXIpOiBudW1iZXIge1xuICByZXR1cm4gTnVtYmVyLmlzRmluaXRlKHYpID8gTWF0aC5taW4oMSwgTWF0aC5tYXgoMCwgdikpIDogMDtcbn1cblxuYXN5bmMgZnVuY3Rpb24gcmVhZFNhdmVkTXV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8Ym9vbGVhbiB8IG51bGw+IHtcbiAgY29uc3QgdmFsID0gYXdhaXQgbG9hZFN0YXRlPGJvb2xlYW4gfCBudWxsPihrZXksIG51bGwpO1xuICByZXR1cm4gdHlwZW9mIHZhbCA9PT0gJ2Jvb2xlYW4nID8gdmFsIDogbnVsbDtcbn1cblxuZnVuY3Rpb24gd3JpdGVTYXZlZE11dGUoa2V5OiBzdHJpbmcsIG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gIHZvaWQgc2F2ZVN0YXRlKGtleSwgbXV0ZWQpO1xufVxuXG4vKiogQ3JlYXRlcyBhbiBlbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIG1hbmFnZXIgd2l0aCBhdXRvbWF0aWMgZ2VzdHVyZSB1bmxvY2suICovXG5leHBvcnQgZnVuY3Rpb24gY3JlYXRlQXVkaW8ob3B0aW9uczogQXVkaW9PcHRpb25zID0ge30pOiBBdWRpb01hbmFnZXIge1xuICBsZXQgYmdtVm9sdW1lID0gY2xhbXAwMShvcHRpb25zLmJnbVZvbHVtZSA/PyAwLjUpO1xuICBsZXQgc2Z4Vm9sdW1lID0gY2xhbXAwMShvcHRpb25zLnNmeFZvbHVtZSA/PyAwLjgpO1xuICBsZXQgbXV0ZWQgPSBCb29sZWFuKG9wdGlvbnMubXV0ZWQgPz8gZmFsc2UpO1xuICBjb25zdCBtdXRlU3RvcmFnZUtleSA9IG9wdGlvbnMubXV0ZVN0b3JhZ2VLZXk7XG4gIGNvbnN0IGRlZmF1bHRTZnhNaW5HYXBNcyA9IE1hdGgubWF4KDAsIG9wdGlvbnMuZGVmYXVsdFNmeE1pbkdhcE1zID8/IDQwKTtcbiAgY29uc3Qgbm93ID0gb3B0aW9ucy5ub3cgPz8gKCgpID0+IHBlcmZvcm1hbmNlLm5vdygpKTtcblxuICBsZXQgY3R4OiBBdWRpb0NvbnRleHQgfCBudWxsID0gbnVsbDtcbiAgbGV0IG1hc3RlckdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGxldCBtdXRlRXhwbGljaXRseVNldCA9IGZhbHNlO1xuXG4gIGNvbnN0IHJhd0J5dGVzID0gbmV3IE1hcDxzdHJpbmcsIEFycmF5QnVmZmVyPigpO1xuICBjb25zdCBkZWNvZGVkID0gbmV3IE1hcDxzdHJpbmcsIEF1ZGlvQnVmZmVyPigpO1xuICBjb25zdCBwZW5kaW5nTG9hZHMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTx2b2lkPj4oKTtcbiAgY29uc3QgcmVnaXN0ZXJlZEtleXMgPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgY29uc3QgcGVuZGluZ0RlY29kZXMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+PigpO1xuICBjb25zdCBsYXN0U2Z4QXQgPSBuZXcgTWFwPHN0cmluZywgbnVtYmVyPigpO1xuXG4gIGxldCBjdXJyZW50QmdtOiB7XG4gICAga2V5OiBzdHJpbmc7XG4gICAgc291cmNlOiBBdWRpb0J1ZmZlclNvdXJjZU5vZGU7XG4gICAgZ2FpbjogR2Fpbk5vZGU7XG4gIH0gfCBudWxsID0gbnVsbDtcbiAgbGV0IHBlbmRpbmdCZ206IHtrZXk6IHN0cmluZzsgb3B0czogQmdtUGxheU9wdGlvbnN9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBsb2FkaW5nQmdtS2V5OiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdlbmVyYXRpb24gPSAwO1xuXG4gIGlmIChtdXRlU3RvcmFnZUtleSkge1xuICAgIHZvaWQgcmVhZFNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSkudGhlbigoc2F2ZWQpID0+IHtcbiAgICAgIGlmICghZGlzcG9zZWQgJiYgIW11dGVFeHBsaWNpdGx5U2V0ICYmIHNhdmVkICE9PSBudWxsKSB7XG4gICAgICAgIG11dGVkID0gc2F2ZWQ7XG4gICAgICAgIHN5bmNHYWlucygpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gc3luY0dhaW5zKCk6IHZvaWQge1xuICAgIGlmIChtYXN0ZXJHYWluKSBtYXN0ZXJHYWluLmdhaW4udmFsdWUgPSBtdXRlZCA/IDAgOiAxO1xuICAgIGlmIChiZ21HYWluKSBiZ21HYWluLmdhaW4udmFsdWUgPSBiZ21Wb2x1bWU7XG4gICAgaWYgKHNmeEdhaW4pIHNmeEdhaW4uZ2Fpbi52YWx1ZSA9IHNmeFZvbHVtZTtcbiAgfVxuXG4gIGZ1bmN0aW9uIGVuc3VyZUNvbnRleHQoKTogQXVkaW9Db250ZXh0IHwgbnVsbCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBpZiAoY3R4KSByZXR1cm4gY3R4O1xuICAgIGNvbnN0IGN0b3IgPVxuICAgICAgb3B0aW9ucy5jcmVhdGVDb250ZXh0ID8/XG4gICAgICAoKCkgPT4ge1xuICAgICAgICBjb25zdCBBdWRpb0N0eCA9XG4gICAgICAgICAgZ2xvYmFsVGhpcy5BdWRpb0NvbnRleHQgPz9cbiAgICAgICAgICAoZ2xvYmFsVGhpcyBhcyB7d2Via2l0QXVkaW9Db250ZXh0PzogdHlwZW9mIEF1ZGlvQ29udGV4dH0pXG4gICAgICAgICAgICAud2Via2l0QXVkaW9Db250ZXh0O1xuICAgICAgICBpZiAoIUF1ZGlvQ3R4KSB0aHJvdyBuZXcgRXJyb3IoJ0F1ZGlvQ29udGV4dCB1bmF2YWlsYWJsZScpO1xuICAgICAgICByZXR1cm4gbmV3IEF1ZGlvQ3R4KCk7XG4gICAgICB9KTtcbiAgICB0cnkge1xuICAgICAgY3R4ID0gY3RvcigpO1xuICAgICAgbWFzdGVyR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIHNmeEdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgc2Z4R2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgbWFzdGVyR2Fpbi5jb25uZWN0KGN0eC5kZXN0aW5hdGlvbik7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSBjYXRjaCB7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gZmV0Y2hCeXRlcyh1cmw6IHN0cmluZyB8IFVSTCk6IFByb21pc2U8QXJyYXlCdWZmZXIgfCBudWxsPiB7XG4gICAgdHJ5IHtcbiAgICAgIC8vIFBsYWluIHN0cmluZyBmZXRjaCgpIHdvcmtzIGluc2lkZSB0aGUgYmxvYjogcHJldmlldyBpZnJhbWUgYnJpZGdlLlxuICAgICAgY29uc3QgcmVzID0gYXdhaXQgZmV0Y2goU3RyaW5nKHVybCkpO1xuICAgICAgaWYgKCFyZXMub2spIHJldHVybiBudWxsO1xuICAgICAgcmV0dXJuIGF3YWl0IHJlcy5hcnJheUJ1ZmZlcigpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gcmVzb2x2ZUJ1ZmZlcihrZXlPclVybDogc3RyaW5nKTogUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGNvbnN0IGNhY2hlZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoY2FjaGVkKSByZXR1cm4gY2FjaGVkO1xuICAgIGNvbnN0IGluZmxpZ2h0ID0gcGVuZGluZ0RlY29kZXMuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoaW5mbGlnaHQpIHJldHVybiBpbmZsaWdodDtcblxuICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgdHJ5IHtcbiAgICAgICAgY29uc3QgcGVuZGluZ0xvYWQgPSBwZW5kaW5nTG9hZHMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKHBlbmRpbmdMb2FkKSB7XG4gICAgICAgICAgYXdhaXQgcGVuZGluZ0xvYWQ7XG4gICAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBhZnRlckxvYWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgICAgICAgaWYgKGFmdGVyTG9hZCkgcmV0dXJuIGFmdGVyTG9hZDtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuIG51bGw7XG4gICAgICAgIGxldCBieXRlcyA9IHJhd0J5dGVzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmICghYnl0ZXMpIHtcbiAgICAgICAgICBpZiAocmVnaXN0ZXJlZEtleXMuaGFzKGtleU9yVXJsKSkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgZmV0Y2hlZCA9IGF3YWl0IGZldGNoQnl0ZXMoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmICghZmV0Y2hlZCB8fCBkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgYnl0ZXMgPSBmZXRjaGVkO1xuICAgICAgICB9XG4gICAgICAgIC8vIFNsaWNlIHNvIGRlY29kZUF1ZGlvRGF0YSBkZXRhY2hpbmcgdGhlIGJ1ZmZlciBkb2VzIG5vdCBjb3JydXB0IGNhY2hlLlxuICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBhdWRpb0N0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICBkZWNvZGVkLnNldChrZXlPclVybCwgYnVmKTtcbiAgICAgICAgcmV0dXJuIGJ1ZjtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgIH0gZmluYWxseSB7XG4gICAgICAgIHBlbmRpbmdEZWNvZGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICB9XG4gICAgfSkoKTtcbiAgICBwZW5kaW5nRGVjb2Rlcy5zZXQoa2V5T3JVcmwsIHRhc2spO1xuICAgIHJldHVybiB0YXNrO1xuICB9XG5cbiAgZnVuY3Rpb24gc3RvcEJnbShmYWRlTXMgPSAwKTogdm9pZCB7XG4gICAgYmdtR2VuZXJhdGlvbisrO1xuICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgIGlmICghY3VycmVudEJnbSkgcmV0dXJuO1xuICAgIGNvbnN0IGFjdGl2ZSA9IGN1cnJlbnRCZ207XG4gICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgdHJ5IHtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGN0eCAmJiBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uY2FuY2VsU2NoZWR1bGVkVmFsdWVzPy4odCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LihhY3RpdmUuZ2Fpbi5nYWluLnZhbHVlLCB0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCh0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AoKTtcbiAgICAgIH1cbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIFNvdXJjZSBtYXkgYWxyZWFkeSBoYXZlIGVuZGVkLlxuICAgIH1cbiAgfVxuXG4gIGZ1bmN0aW9uIHN0YXJ0QmdtTm93KGtleTogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucywgZ2VuOiBudW1iZXIpOiB2b2lkIHtcbiAgICBsb2FkaW5nQmdtS2V5ID0ga2V5O1xuICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXkpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgaWYgKGdlbiA9PT0gYmdtR2VuZXJhdGlvbiAmJiBsb2FkaW5nQmdtS2V5ID09PSBrZXkpIHtcbiAgICAgICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgICB9XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgZ2VuICE9PSBiZ21HZW5lcmF0aW9uIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhYmdtR2Fpbikge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAoY3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgICBwZW5kaW5nQmdtID0ge2tleSwgb3B0c307XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgY29uc3QgdGFyZ2V0Vm9sID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICBzb3VyY2UubG9vcCA9IG9wdHMubG9vcCA/PyB0cnVlO1xuICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3QoYmdtR2Fpbik7XG4gICAgICBjb25zdCBmYWRlTXMgPSBNYXRoLm1heCgwLCBvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LigwLCB0KTtcbiAgICAgICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKHRhcmdldFZvbCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gdGFyZ2V0Vm9sO1xuICAgICAgfVxuICAgICAgc291cmNlLm9uZW5kZWQgPSAoKSA9PiB7XG4gICAgICAgIGlmIChjdXJyZW50QmdtPy5zb3VyY2UgPT09IHNvdXJjZSkge1xuICAgICAgICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgICAgICB9XG4gICAgICB9O1xuICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICBjdXJyZW50QmdtID0ge2tleSwgc291cmNlLCBnYWlufTtcbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMgPSB7fSk6IHZvaWQge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGlmIChjdXJyZW50QmdtPy5rZXkgPT09IGtleU9yVXJsIHx8IGxvYWRpbmdCZ21LZXkgPT09IGtleU9yVXJsKSByZXR1cm47XG4gICAgc3RvcEJnbShvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICBjb25zdCBnZW4gPSArK2JnbUdlbmVyYXRpb247XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHBlbmRpbmdCZ20gPSB7a2V5OiBrZXlPclVybCwgb3B0c307XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHN0YXJ0QmdtTm93KGtleU9yVXJsLCBvcHRzLCBnZW4pO1xuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gdW5sb2NrKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHgpIHJldHVybjtcbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICB0cnkge1xuICAgICAgICBhd2FpdCBhdWRpb0N0eC5yZXN1bWUoKTtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgfVxuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3J1bm5pbmcnKSB7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgaWYgKHBlbmRpbmdCZ20gJiYgIWRpc3Bvc2VkKSB7XG4gICAgICAgIGNvbnN0IHtrZXksIG9wdHN9ID0gcGVuZGluZ0JnbTtcbiAgICAgICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgICAgIHN0YXJ0QmdtTm93KGtleSwgb3B0cywgYmdtR2VuZXJhdGlvbik7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGlmICh3aW4/LmFkZEV2ZW50TGlzdGVuZXIpIHtcbiAgICBjb25zdCBvbkdlc3R1cmUgPSAoKSA9PiB7XG4gICAgICB2b2lkIHVubG9jaygpO1xuICAgIH07XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gIH1cblxuICByZXR1cm4ge1xuICAgIGdldCBjb250ZXh0KCkge1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9LFxuICAgIGdldCBiZ21HYWluKCkge1xuICAgICAgcmV0dXJuIGJnbUdhaW47XG4gICAgfSxcbiAgICBnZXQgc2Z4R2FpbigpIHtcbiAgICAgIHJldHVybiBzZnhHYWluO1xuICAgIH0sXG4gICAgdW5sb2NrLFxuICAgIGFzeW5jIGxvYWQodHJhY2tzKSB7XG4gICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiB7bG9hZGVkOiBbXSwgZmFpbGVkOiBPYmplY3Qua2V5cyh0cmFja3MpfTtcbiAgICAgIGNvbnN0IGxvYWRlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGNvbnN0IGZhaWxlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgICBPYmplY3QuZW50cmllcyh0cmFja3MpLm1hcCgoW2tleSwgdXJsXSkgPT4ge1xuICAgICAgICAgIHJlZ2lzdGVyZWRLZXlzLmFkZChrZXkpO1xuICAgICAgICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgICAgICAgY29uc3QgYnl0ZXMgPSBhd2FpdCBmZXRjaEJ5dGVzKHVybCk7XG4gICAgICAgICAgICBpZiAoIWJ5dGVzIHx8IGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGlmIChjdHgpIHtcbiAgICAgICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBjdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgICAgICAgICBpZiAoZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIGRlY29kZWQuc2V0KGtleSwgYnVmKTtcbiAgICAgICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfSBjYXRjaCB7XG4gICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHJhd0J5dGVzLnNldChrZXksIGJ5dGVzKTtcbiAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgfSkoKTtcbiAgICAgICAgICBjb25zdCB0cmFja2VkID0gdGFzay5maW5hbGx5KCgpID0+IHtcbiAgICAgICAgICAgIGlmIChwZW5kaW5nTG9hZHMuZ2V0KGtleSkgPT09IHRyYWNrZWQpIHtcbiAgICAgICAgICAgICAgcGVuZGluZ0xvYWRzLmRlbGV0ZShrZXkpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH0pO1xuICAgICAgICAgIHBlbmRpbmdMb2Fkcy5zZXQoa2V5LCB0cmFja2VkKTtcbiAgICAgICAgICByZXR1cm4gdHJhY2tlZDtcbiAgICAgICAgfSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHtsb2FkZWQsIGZhaWxlZH07XG4gICAgfSxcbiAgICBwbGF5QmdtLFxuICAgIHN0b3BCZ20sXG4gICAgcGxheVNmeChrZXlPclVybCwgb3B0cyA9IHt9KSB7XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQpIHJldHVybjtcbiAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcgfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgIGNvbnN0IG1pbkdhcCA9IG9wdHMubWluR2FwTXMgPz8gZGVmYXVsdFNmeE1pbkdhcE1zO1xuICAgICAgY29uc3QgdCA9IG5vdygpO1xuICAgICAgY29uc3QgcHJldiA9IGxhc3RTZnhBdC5nZXQoa2V5T3JVcmwpO1xuICAgICAgaWYgKG1pbkdhcCA+IDAgJiYgcHJldiAhPT0gdW5kZWZpbmVkICYmIHQgLSBwcmV2IDwgbWluR2FwKSByZXR1cm47XG4gICAgICBsYXN0U2Z4QXQuc2V0KGtleU9yVXJsLCB0KTtcblxuICAgICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleU9yVXJsKS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgICBjb25zdCBiYXNlUmF0ZSA9IG9wdHMucmF0ZSA/PyAxO1xuICAgICAgICBjb25zdCBqaXR0ZXIgPSBvcHRzLmppdHRlciA/PyAwO1xuICAgICAgICBpZiAoc291cmNlLnBsYXliYWNrUmF0ZSkge1xuICAgICAgICAgIHNvdXJjZS5wbGF5YmFja1JhdGUudmFsdWUgPVxuICAgICAgICAgICAgaml0dGVyID4gMFxuICAgICAgICAgICAgICA/IE1hdGgubWF4KDAuMjUsIGJhc2VSYXRlICsgKE1hdGgucmFuZG9tKCkgKiAyIC0gMSkgKiBqaXR0ZXIpXG4gICAgICAgICAgICAgIDogYmFzZVJhdGU7XG4gICAgICAgIH1cbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICAgIGdhaW4uY29ubmVjdChzZnhHYWluKTtcbiAgICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICB9KTtcbiAgICB9LFxuICAgIHNldE11dGVkKG5leHQpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gQm9vbGVhbihuZXh0KTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgIH0sXG4gICAgdG9nZ2xlTXV0ZSgpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gIW11dGVkO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgICByZXR1cm4gbXV0ZWQ7XG4gICAgfSxcbiAgICBpc011dGVkOiAoKSA9PiBtdXRlZCxcbiAgICBzZXRCZ21Wb2x1bWUodm9sdW1lKSB7XG4gICAgICBiZ21Wb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIHNldFNmeFZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIHNmeFZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgZGlzcG9zZSgpIHtcbiAgICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICAgIHN0b3BCZ20oKTtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBjb25zdCB0b0Nsb3NlID0gY3R4O1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIG1hc3RlckdhaW4gPSBudWxsO1xuICAgICAgYmdtR2FpbiA9IG51bGw7XG4gICAgICBzZnhHYWluID0gbnVsbDtcbiAgICAgIHZvaWQgdG9DbG9zZT8uY2xvc2U/LigpLmNhdGNoKCgpID0+IHt9KTtcbiAgICB9LFxuICB9O1xufVxuIiwgImltcG9ydCB7IGNyZWF0ZUF1ZGlvLCB0eXBlIEF1ZGlvTWFuYWdlciB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvYXVkaW8nO1xuXG5leHBvcnQgY2xhc3MgTmV1cmFsQXVkaW8ge1xuICBwcml2YXRlIG1ncjogQXVkaW9NYW5hZ2VyO1xuICBwcml2YXRlIGJnbVN0YXJ0ZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBsYXN0V2FyblRpbWUgPSAwO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHRoaXMubWdyID0gY3JlYXRlQXVkaW8oe1xuICAgICAgYmdtVm9sdW1lOiAwLjQyLFxuICAgICAgc2Z4Vm9sdW1lOiAwLjY1LFxuICAgICAgbXV0ZVN0b3JhZ2VLZXk6ICdtaWRuaWdodF9uZXVyYWxfdGlkZV9tdXRlZCcsXG4gICAgfSk7XG4gICAgdm9pZCB0aGlzLm1nci5sb2FkKHtcbiAgICAgIGJnbTogJ2Fzc2V0cy9hdWRpby9hbWJpZW50X25ldXJhbC5tcDMnLFxuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIHVubG9ja0FuZFN0YXJ0QmdtKCk6IHZvaWQge1xuICAgIHRoaXMubWdyLnVubG9jaygpO1xuICAgIGlmICghdGhpcy5iZ21TdGFydGVkKSB7XG4gICAgICB0aGlzLmJnbVN0YXJ0ZWQgPSB0cnVlO1xuICAgICAgdGhpcy5tZ3IucGxheUJnbSgnYmdtJywgeyBsb29wOiB0cnVlLCB2b2x1bWU6IDAuNDIsIGZhZGVNczogOTAwIH0pO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyB0b2dnbGVNdXRlKCk6IGJvb2xlYW4ge1xuICAgIHRoaXMubWdyLnVubG9jaygpO1xuICAgIGNvbnN0IG11dGVkID0gdGhpcy5tZ3IudG9nZ2xlTXV0ZSgpO1xuICAgIGlmICghbXV0ZWQgJiYgIXRoaXMuYmdtU3RhcnRlZCkge1xuICAgICAgdGhpcy51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgIH1cbiAgICByZXR1cm4gbXV0ZWQ7XG4gIH1cblxuICBwdWJsaWMgaXNNdXRlZCgpOiBib29sZWFuIHtcbiAgICByZXR1cm4gdGhpcy5tZ3IuaXNNdXRlZCgpO1xuICB9XG5cbiAgcHJpdmF0ZSBnZXRCdXMoKTogeyBjdHg6IEF1ZGlvQ29udGV4dDsgb3V0OiBHYWluTm9kZSB9IHwgbnVsbCB7XG4gICAgaWYgKHRoaXMubWdyLmlzTXV0ZWQoKSkgcmV0dXJuIG51bGw7XG4gICAgY29uc3QgY3R4ID0gdGhpcy5tZ3IuY29udGV4dDtcbiAgICBjb25zdCBvdXQgPSB0aGlzLm1nci5zZnhHYWluO1xuICAgIGlmICghY3R4IHx8ICFvdXQgfHwgY3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykgcmV0dXJuIG51bGw7XG4gICAgcmV0dXJuIHsgY3R4LCBvdXQgfTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5Q2xpY2soKTogdm9pZCB7XG4gICAgY29uc3QgYnVzID0gdGhpcy5nZXRCdXMoKTtcbiAgICBpZiAoIWJ1cykgcmV0dXJuO1xuICAgIGNvbnN0IHsgY3R4LCBvdXQgfSA9IGJ1cztcbiAgICBjb25zdCBub3cgPSBjdHguY3VycmVudFRpbWU7XG4gICAgY29uc3Qgb3NjID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICBvc2MudHlwZSA9ICdzaW5lJztcbiAgICBvc2MuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKDUyMCwgbm93KTtcbiAgICBvc2MuZnJlcXVlbmN5LmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoNzYwLCBub3cgKyAwLjA2KTtcbiAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWUoMC4xNiwgbm93KTtcbiAgICBnYWluLmdhaW4uZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgwLjAwMSwgbm93ICsgMC4wOCk7XG4gICAgb3NjLmNvbm5lY3QoZ2Fpbik7XG4gICAgZ2Fpbi5jb25uZWN0KG91dCk7XG4gICAgb3NjLnN0YXJ0KG5vdyk7XG4gICAgb3NjLnN0b3Aobm93ICsgMC4wOSk7XG4gIH1cblxuICBwdWJsaWMgcGxheVN0dWR5U3BhcmsoKTogdm9pZCB7XG4gICAgY29uc3QgYnVzID0gdGhpcy5nZXRCdXMoKTtcbiAgICBpZiAoIWJ1cykgcmV0dXJuO1xuICAgIGNvbnN0IHsgY3R4LCBvdXQgfSA9IGJ1cztcbiAgICBjb25zdCBub3cgPSBjdHguY3VycmVudFRpbWU7XG4gICAgWzU4Ny4zMywgODgwXS5mb3JFYWNoKChmcmVxLCBpKSA9PiB7XG4gICAgICBjb25zdCBvc2MgPSBjdHguY3JlYXRlT3NjaWxsYXRvcigpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBvc2MudHlwZSA9ICd0cmlhbmdsZSc7XG4gICAgICBvc2MuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKGZyZXEsIG5vdyArIGkgKiAwLjAzNSk7XG4gICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWUoMC4xMiwgbm93ICsgaSAqIDAuMDM1KTtcbiAgICAgIGdhaW4uZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAxLCBub3cgKyBpICogMC4wMzUgKyAwLjE2KTtcbiAgICAgIG9zYy5jb25uZWN0KGdhaW4pO1xuICAgICAgZ2Fpbi5jb25uZWN0KG91dCk7XG4gICAgICBvc2Muc3RhcnQobm93ICsgaSAqIDAuMDM1KTtcbiAgICAgIG9zYy5zdG9wKG5vdyArIGkgKiAwLjAzNSArIDAuMTgpO1xuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIHBsYXlGbHVzaFdob29zaCgpOiB2b2lkIHtcbiAgICBjb25zdCBidXMgPSB0aGlzLmdldEJ1cygpO1xuICAgIGlmICghYnVzKSByZXR1cm47XG4gICAgY29uc3QgeyBjdHgsIG91dCB9ID0gYnVzO1xuICAgIGNvbnN0IG5vdyA9IGN0eC5jdXJyZW50VGltZTtcbiAgICBjb25zdCBidWZmZXJTaXplID0gTWF0aC5mbG9vcihjdHguc2FtcGxlUmF0ZSAqIDAuMzYpO1xuICAgIGNvbnN0IGJ1ZmZlciA9IGN0eC5jcmVhdGVCdWZmZXIoMSwgYnVmZmVyU2l6ZSwgY3R4LnNhbXBsZVJhdGUpO1xuICAgIGNvbnN0IGRhdGEgPSBidWZmZXIuZ2V0Q2hhbm5lbERhdGEoMCk7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBidWZmZXJTaXplOyBpKyspIHtcbiAgICAgIGRhdGFbaV0gPSAoTWF0aC5yYW5kb20oKSAqIDIgLSAxKSAqIE1hdGguc2luKChpIC8gYnVmZmVyU2l6ZSkgKiBNYXRoLlBJKTtcbiAgICB9XG4gICAgY29uc3Qgbm9pc2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgbm9pc2UuYnVmZmVyID0gYnVmZmVyO1xuXG4gICAgY29uc3QgZmlsdGVyID0gY3R4LmNyZWF0ZUJpcXVhZEZpbHRlcigpO1xuICAgIGZpbHRlci50eXBlID0gJ2JhbmRwYXNzJztcbiAgICBmaWx0ZXIuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKDI4MCwgbm93KTtcbiAgICBmaWx0ZXIuZnJlcXVlbmN5LmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoOTIwLCBub3cgKyAwLjE2KTtcbiAgICBmaWx0ZXIuZnJlcXVlbmN5LmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMzQwLCBub3cgKyAwLjM1KTtcbiAgICBmaWx0ZXIuUS52YWx1ZSA9IDEuNjtcblxuICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZSgwLjI0LCBub3cpO1xuICAgIGdhaW4uZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAxLCBub3cgKyAwLjM2KTtcblxuICAgIG5vaXNlLmNvbm5lY3QoZmlsdGVyKTtcbiAgICBmaWx0ZXIuY29ubmVjdChnYWluKTtcbiAgICBnYWluLmNvbm5lY3Qob3V0KTtcbiAgICBub2lzZS5zdGFydChub3cpO1xuICB9XG5cbiAgcHVibGljIHBsYXlSZW1DaGltZSgpOiB2b2lkIHtcbiAgICBjb25zdCBidXMgPSB0aGlzLmdldEJ1cygpO1xuICAgIGlmICghYnVzKSByZXR1cm47XG4gICAgY29uc3QgeyBjdHgsIG91dCB9ID0gYnVzO1xuICAgIGNvbnN0IG5vdyA9IGN0eC5jdXJyZW50VGltZTtcbiAgICBjb25zdCBub3RlcyA9IFs0NDAsIDU1NC4zNywgNjU5LjI1XTtcbiAgICBub3Rlcy5mb3JFYWNoKChmcmVxLCBpZHgpID0+IHtcbiAgICAgIGNvbnN0IG9zYyA9IGN0eC5jcmVhdGVPc2NpbGxhdG9yKCk7XG4gICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIG9zYy50eXBlID0gJ3NpbmUnO1xuICAgICAgY29uc3QgdCA9IG5vdyArIGlkeCAqIDAuMDU1O1xuICAgICAgb3NjLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZShmcmVxLCB0KTtcbiAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZSgwLjExLCB0KTtcbiAgICAgIGdhaW4uZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAxLCB0ICsgMC4zNCk7XG4gICAgICBvc2MuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChvdXQpO1xuICAgICAgb3NjLnN0YXJ0KHQpO1xuICAgICAgb3NjLnN0b3AodCArIDAuMzYpO1xuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIHBsYXlUb29sVXNlKGtpbmQ6ICdjYWZmZWluZScgfCAnYW5jaG9yJyk6IHZvaWQge1xuICAgIGNvbnN0IGJ1cyA9IHRoaXMuZ2V0QnVzKCk7XG4gICAgaWYgKCFidXMpIHJldHVybjtcbiAgICBjb25zdCB7IGN0eCwgb3V0IH0gPSBidXM7XG4gICAgY29uc3Qgbm93ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgIGNvbnN0IG9zYyA9IGN0eC5jcmVhdGVPc2NpbGxhdG9yKCk7XG4gICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgaWYgKGtpbmQgPT09ICdjYWZmZWluZScpIHtcbiAgICAgIG9zYy50eXBlID0gJ3Nhd3Rvb3RoJztcbiAgICAgIG9zYy5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoMjYwLCBub3cpO1xuICAgICAgb3NjLmZyZXF1ZW5jeS5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDY0MCwgbm93ICsgMC4xOCk7XG4gICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWUoMC4xLCBub3cpO1xuICAgICAgZ2Fpbi5nYWluLmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMC4wMDEsIG5vdyArIDAuMjIpO1xuICAgIH0gZWxzZSB7XG4gICAgICBvc2MudHlwZSA9ICdzaW5lJztcbiAgICAgIG9zYy5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoNzQwLCBub3cpO1xuICAgICAgb3NjLmZyZXF1ZW5jeS5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDM3MCwgbm93ICsgMC4yNCk7XG4gICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWUoMC4xNiwgbm93KTtcbiAgICAgIGdhaW4uZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAxLCBub3cgKyAwLjI4KTtcbiAgICB9XG4gICAgb3NjLmNvbm5lY3QoZ2Fpbik7XG4gICAgZ2Fpbi5jb25uZWN0KG91dCk7XG4gICAgb3NjLnN0YXJ0KG5vdyk7XG4gICAgb3NjLnN0b3Aobm93ICsgMC4zKTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5V2FybmluZ1B1bHNlKCk6IHZvaWQge1xuICAgIGNvbnN0IGJ1cyA9IHRoaXMuZ2V0QnVzKCk7XG4gICAgaWYgKCFidXMpIHJldHVybjtcbiAgICBjb25zdCB7IGN0eCwgb3V0IH0gPSBidXM7XG4gICAgY29uc3Qgbm93ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgIGlmIChub3cgLSB0aGlzLmxhc3RXYXJuVGltZSA8IDEuMSkgcmV0dXJuO1xuICAgIHRoaXMubGFzdFdhcm5UaW1lID0gbm93O1xuXG4gICAgY29uc3Qgb3NjID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICBvc2MudHlwZSA9ICd0cmlhbmdsZSc7XG4gICAgb3NjLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZSgxNDUsIG5vdyk7XG4gICAgb3NjLmZyZXF1ZW5jeS5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDg4LCBub3cgKyAwLjI2KTtcbiAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWUoMC4yLCBub3cpO1xuICAgIGdhaW4uZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAxLCBub3cgKyAwLjI4KTtcbiAgICBvc2MuY29ubmVjdChnYWluKTtcbiAgICBnYWluLmNvbm5lY3Qob3V0KTtcbiAgICBvc2Muc3RhcnQobm93KTtcbiAgICBvc2Muc3RvcChub3cgKyAwLjMpO1xuICB9XG5cbiAgcHVibGljIHBsYXlNaW5pR2FtZVRvbmUoaW5kZXg6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGJ1cyA9IHRoaXMuZ2V0QnVzKCk7XG4gICAgaWYgKCFidXMpIHJldHVybjtcbiAgICBjb25zdCB7IGN0eCwgb3V0IH0gPSBidXM7XG4gICAgY29uc3Qgbm93ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgIGNvbnN0IHNjYWxlID0gWzM5Mi4wLCA0OTMuODgsIDU4Ny4zMywgNzM5Ljk5XTtcbiAgICBjb25zdCBmcmVxID0gc2NhbGVbaW5kZXggJSBzY2FsZS5sZW5ndGhdO1xuICAgIGNvbnN0IG9zYyA9IGN0eC5jcmVhdGVPc2NpbGxhdG9yKCk7XG4gICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgb3NjLnR5cGUgPSAnc2luZSc7XG4gICAgb3NjLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZShmcmVxLCBub3cpO1xuICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZSgwLjE4LCBub3cpO1xuICAgIGdhaW4uZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAxLCBub3cgKyAwLjI2KTtcbiAgICBvc2MuY29ubmVjdChnYWluKTtcbiAgICBnYWluLmNvbm5lY3Qob3V0KTtcbiAgICBvc2Muc3RhcnQobm93KTtcbiAgICBvc2Muc3RvcChub3cgKyAwLjI4KTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5UGxhcXVlUG9wKCk6IHZvaWQge1xuICAgIGNvbnN0IGJ1cyA9IHRoaXMuZ2V0QnVzKCk7XG4gICAgaWYgKCFidXMpIHJldHVybjtcbiAgICBjb25zdCB7IGN0eCwgb3V0IH0gPSBidXM7XG4gICAgY29uc3Qgbm93ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgIGNvbnN0IG9zYyA9IGN0eC5jcmVhdGVPc2NpbGxhdG9yKCk7XG4gICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgb3NjLnR5cGUgPSAnc2luZSc7XG4gICAgb3NjLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZSgzMjAsIG5vdyk7XG4gICAgb3NjLmZyZXF1ZW5jeS5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDg2MCwgbm93ICsgMC4wOCk7XG4gICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lKDAuMTgsIG5vdyk7XG4gICAgZ2Fpbi5nYWluLmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMC4wMDEsIG5vdyArIDAuMSk7XG4gICAgb3NjLmNvbm5lY3QoZ2Fpbik7XG4gICAgZ2Fpbi5jb25uZWN0KG91dCk7XG4gICAgb3NjLnN0YXJ0KG5vdyk7XG4gICAgb3NjLnN0b3Aobm93ICsgMC4xMSk7XG4gIH1cblxuICBwdWJsaWMgcGxheVN1Y2Nlc3MoKTogdm9pZCB7XG4gICAgY29uc3QgYnVzID0gdGhpcy5nZXRCdXMoKTtcbiAgICBpZiAoIWJ1cykgcmV0dXJuO1xuICAgIGNvbnN0IHsgY3R4LCBvdXQgfSA9IGJ1cztcbiAgICBjb25zdCBub3cgPSBjdHguY3VycmVudFRpbWU7XG4gICAgWzUyMy4yNSwgNjU5LjI1LCA3ODMuOTksIDEwNDYuNV0uZm9yRWFjaCgoZnJlcSwgaSkgPT4ge1xuICAgICAgY29uc3Qgb3NjID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgb3NjLnR5cGUgPSAndHJpYW5nbGUnO1xuICAgICAgY29uc3QgdCA9IG5vdyArIGkgKiAwLjA3O1xuICAgICAgb3NjLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZShmcmVxLCB0KTtcbiAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZSgwLjE0LCB0KTtcbiAgICAgIGdhaW4uZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAxLCB0ICsgMC40Mik7XG4gICAgICBvc2MuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChvdXQpO1xuICAgICAgb3NjLnN0YXJ0KHQpO1xuICAgICAgb3NjLnN0b3AodCArIDAuNDUpO1xuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIHBsYXlDb2xsYXBzZSgpOiB2b2lkIHtcbiAgICBjb25zdCBidXMgPSB0aGlzLmdldEJ1cygpO1xuICAgIGlmICghYnVzKSByZXR1cm47XG4gICAgY29uc3QgeyBjdHgsIG91dCB9ID0gYnVzO1xuICAgIGNvbnN0IG5vdyA9IGN0eC5jdXJyZW50VGltZTtcbiAgICBbMzExLjEzLCAyNjEuNjMsIDE5Ni4wLCAxMzAuODFdLmZvckVhY2goKGZyZXEsIGkpID0+IHtcbiAgICAgIGNvbnN0IG9zYyA9IGN0eC5jcmVhdGVPc2NpbGxhdG9yKCk7XG4gICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIG9zYy50eXBlID0gJ3Nhd3Rvb3RoJztcbiAgICAgIGNvbnN0IHQgPSBub3cgKyBpICogMC4xMTtcbiAgICAgIG9zYy5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoZnJlcSwgdCk7XG4gICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWUoMC4xMSwgdCk7XG4gICAgICBnYWluLmdhaW4uZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgwLjAwMSwgdCArIDAuMzUpO1xuICAgICAgb3NjLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3Qob3V0KTtcbiAgICAgIG9zYy5zdGFydCh0KTtcbiAgICAgIG9zYy5zdG9wKHQgKyAwLjM4KTtcbiAgICB9KTtcbiAgfVxufVxuIiwgImltcG9ydCB7IE5ldXJhbEF1ZGlvIH0gZnJvbSAnLi9hdWRpbyc7XG5pbXBvcnQgeyB0eXBlIE1pbmlHYW1lVHlwZSB9IGZyb20gJy4vdHlwZXMnO1xuXG5leHBvcnQgY2xhc3MgTWluaUdhbWVDb250cm9sbGVyIHtcbiAgcHJpdmF0ZSBtb2RhbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgdGl0bGVFbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgaW5zdEVsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSB0aW1lckVsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBhcmVuYUVsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBhdWRpbzogTmV1cmFsQXVkaW87XG5cbiAgcHJpdmF0ZSBhY3RpdmUgPSBmYWxzZTtcbiAgcHJpdmF0ZSB0aW1lTGVmdCA9IDA7XG4gIHByaXZhdGUgdGlja0lkOiBudW1iZXIgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBzZXFUaW1lb3V0czogbnVtYmVyW10gPSBbXTtcbiAgcHJpdmF0ZSBvbkNvbXBsZXRlPzogKHN1Y2Nlc3M6IGJvb2xlYW4sIHN1bW1hcnk6IHN0cmluZykgPT4gdm9pZDtcblxuICBjb25zdHJ1Y3RvcihhdWRpbzogTmV1cmFsQXVkaW8pIHtcbiAgICB0aGlzLmF1ZGlvID0gYXVkaW87XG4gICAgdGhpcy5tb2RhbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdtaW5pZ2FtZS1tb2RhbCcpITtcbiAgICB0aGlzLnRpdGxlRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbWctdGl0bGUnKSE7XG4gICAgdGhpcy5pbnN0RWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbWctaW5zdCcpITtcbiAgICB0aGlzLnRpbWVyRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbWctdGltZXInKSE7XG4gICAgdGhpcy5hcmVuYUVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21nLWFyZW5hJykhO1xuICB9XG5cbiAgcHVibGljIGlzQWN0aXZlKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiB0aGlzLmFjdGl2ZTtcbiAgfVxuXG4gIHB1YmxpYyBzdGFydCh0eXBlOiBNaW5pR2FtZVR5cGUsIG9uQ29tcGxldGU6IChzdWNjZXNzOiBib29sZWFuLCBzdW1tYXJ5OiBzdHJpbmcpID0+IHZvaWQpOiB2b2lkIHtcbiAgICB0aGlzLmNsZWFudXAoKTtcbiAgICB0aGlzLmFjdGl2ZSA9IHRydWU7XG4gICAgdGhpcy5vbkNvbXBsZXRlID0gb25Db21wbGV0ZTtcbiAgICB0aGlzLm1vZGFsLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIHRoaXMuYXVkaW8ucGxheVdhcm5pbmdQdWxzZSgpO1xuXG4gICAgaWYgKHR5cGUgPT09ICdheG9uJykge1xuICAgICAgdGhpcy5zdGFydEF4b25Tb3J0aW5nKCk7XG4gICAgfSBlbHNlIGlmICh0eXBlID09PSAncGxhcXVlJykge1xuICAgICAgdGhpcy5zdGFydFBsYXF1ZUNsZWFyaW5nKCk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuc3RhcnRNZW1vcnlSZWNhbGwoKTtcbiAgICB9XG5cbiAgICB0aGlzLnRpY2tJZCA9IHdpbmRvdy5zZXRJbnRlcnZhbCgoKSA9PiB7XG4gICAgICBpZiAoIXRoaXMuYWN0aXZlKSByZXR1cm47XG4gICAgICB0aGlzLnRpbWVMZWZ0ID0gTWF0aC5tYXgoMCwgdGhpcy50aW1lTGVmdCAtIDAuMSk7XG4gICAgICB0aGlzLnRpbWVyRWwudGV4dENvbnRlbnQgPSBgJHt0aGlzLnRpbWVMZWZ0LnRvRml4ZWQoMSl9c2A7XG4gICAgICBpZiAodGhpcy50aW1lTGVmdCA8PSAwKSB7XG4gICAgICAgIHRoaXMuZmluaXNoKGZhbHNlLCAnU3luYXB0aWMgb3ZlcmxvYWQgdGltZWQgb3V0ISAoK1dhc3RlLCAtRm9jdXMpJyk7XG4gICAgICB9XG4gICAgfSwgMTAwKTtcbiAgfVxuXG4gIHB1YmxpYyBmb3JjZUNsb3NlKCk6IHZvaWQge1xuICAgIHRoaXMuY2xlYW51cCgpO1xuICAgIHRoaXMubW9kYWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gIH1cblxuICBwcml2YXRlIGNsZWFudXAoKTogdm9pZCB7XG4gICAgdGhpcy5hY3RpdmUgPSBmYWxzZTtcbiAgICBpZiAodGhpcy50aWNrSWQgIT09IG51bGwpIHtcbiAgICAgIHdpbmRvdy5jbGVhckludGVydmFsKHRoaXMudGlja0lkKTtcbiAgICAgIHRoaXMudGlja0lkID0gbnVsbDtcbiAgICB9XG4gICAgZm9yIChjb25zdCBpZCBvZiB0aGlzLnNlcVRpbWVvdXRzKSB7XG4gICAgICB3aW5kb3cuY2xlYXJUaW1lb3V0KGlkKTtcbiAgICB9XG4gICAgdGhpcy5zZXFUaW1lb3V0cyA9IFtdO1xuICAgIHRoaXMuYXJlbmFFbC5pbm5lckhUTUwgPSAnJztcbiAgfVxuXG4gIHByaXZhdGUgZmluaXNoKHN1Y2Nlc3M6IGJvb2xlYW4sIHN1bW1hcnk6IHN0cmluZyk6IHZvaWQge1xuICAgIGlmICghdGhpcy5hY3RpdmUpIHJldHVybjtcbiAgICBjb25zdCBjYiA9IHRoaXMub25Db21wbGV0ZTtcbiAgICB0aGlzLmNsZWFudXAoKTtcbiAgICB0aGlzLm1vZGFsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIGlmIChzdWNjZXNzKSB0aGlzLmF1ZGlvLnBsYXlTdWNjZXNzKCk7XG4gICAgZWxzZSB0aGlzLmF1ZGlvLnBsYXlDb2xsYXBzZSgpO1xuICAgIGlmIChjYikgY2Ioc3VjY2Vzcywgc3VtbWFyeSk7XG4gIH1cblxuICAvKiAxLiBBWE9OIFNPUlRJTkc6IENvbm5lY3QgNCBtYXRjaGluZyBuZXVyYWwgcGF0aHdheSBwYWlycyAqL1xuICBwcml2YXRlIHN0YXJ0QXhvblNvcnRpbmcoKTogdm9pZCB7XG4gICAgdGhpcy50aW1lTGVmdCA9IDE4LjA7XG4gICAgdGhpcy50aXRsZUVsLnRleHRDb250ZW50ID0gJ0F4b24gU29ydGluZyc7XG4gICAgdGhpcy5pbnN0RWwudGV4dENvbnRlbnQgPSAnVGFwIGEgbGVmdCB0ZXJtaW5hbCwgdGhlbiBpdHMgbWF0Y2hpbmcgcmlnaHQgbmV1cm90cmFuc21pdHRlciBwYWlyLic7XG4gICAgdGhpcy50aW1lckVsLnRleHRDb250ZW50ID0gJzE4LjBzJztcblxuICAgIGNvbnN0IHBhaXJzID0gW1xuICAgICAgeyBrZXk6ICdcdTAzQjEnLCBjb2xvcjogJyM0ZGU4ZmYnIH0sXG4gICAgICB7IGtleTogJ1x1MDNCMicsIGNvbG9yOiAnI2MwODRmYycgfSxcbiAgICAgIHsga2V5OiAnXHUwM0IzJywgY29sb3I6ICcjZmJiZjI0JyB9LFxuICAgICAgeyBrZXk6ICdcdTAzQjQnLCBjb2xvcjogJyMzNGQzOTknIH0sXG4gICAgXTtcbiAgICBjb25zdCBsZWZ0T3JkZXIgPSBbLi4ucGFpcnNdLnNvcnQoKCkgPT4gTWF0aC5yYW5kb20oKSAtIDAuNSk7XG4gICAgY29uc3QgcmlnaHRPcmRlciA9IFsuLi5wYWlyc10uc29ydCgoKSA9PiBNYXRoLnJhbmRvbSgpIC0gMC41KTtcblxuICAgIGNvbnN0IGJvYXJkID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgYm9hcmQuY2xhc3NOYW1lID0gJ2F4b24tYm9hcmQnO1xuXG4gICAgY29uc3Qgc3ZnID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudE5TKCdodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZycsICdzdmcnKTtcbiAgICBzdmcuc2V0QXR0cmlidXRlKCdjbGFzcycsICdheG9uLXN2ZycpO1xuICAgIGJvYXJkLmFwcGVuZENoaWxkKHN2Zyk7XG5cbiAgICBjb25zdCBsZWZ0Q29sID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgbGVmdENvbC5jbGFzc05hbWUgPSAnYXhvbi1jb2wnO1xuICAgIGNvbnN0IHJpZ2h0Q29sID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgcmlnaHRDb2wuY2xhc3NOYW1lID0gJ2F4b24tY29sJztcblxuICAgIGxldCBzZWxlY3RlZExlZnQ6IHsga2V5OiBzdHJpbmc7IGNvbG9yOiBzdHJpbmc7IGJ0bjogSFRNTEJ1dHRvbkVsZW1lbnQgfSB8IG51bGwgPSBudWxsO1xuICAgIGxldCBtYXRjaGVkQ291bnQgPSAwO1xuXG4gICAgY29uc3QgZHJhd0JyaWRnZSA9IChidG5BOiBIVE1MRWxlbWVudCwgYnRuQjogSFRNTEVsZW1lbnQsIGNvbG9yOiBzdHJpbmcpID0+IHtcbiAgICAgIGNvbnN0IGJSZWN0ID0gYm9hcmQuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XG4gICAgICBjb25zdCBhUmVjdCA9IGJ0bkEuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XG4gICAgICBjb25zdCBjUmVjdCA9IGJ0bkIuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XG4gICAgICBjb25zdCB4MSA9IGFSZWN0LnJpZ2h0IC0gYlJlY3QubGVmdDtcbiAgICAgIGNvbnN0IHkxID0gYVJlY3QudG9wICsgYVJlY3QuaGVpZ2h0IC8gMiAtIGJSZWN0LnRvcDtcbiAgICAgIGNvbnN0IHgyID0gY1JlY3QubGVmdCAtIGJSZWN0LmxlZnQ7XG4gICAgICBjb25zdCB5MiA9IGNSZWN0LnRvcCArIGNSZWN0LmhlaWdodCAvIDIgLSBiUmVjdC50b3A7XG4gICAgICBjb25zdCBsaW5lID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudE5TKCdodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZycsICdwYXRoJyk7XG4gICAgICBjb25zdCBtaWRYID0gKHgxICsgeDIpIC8gMjtcbiAgICAgIGxpbmUuc2V0QXR0cmlidXRlKCdkJywgYE0gJHt4MX0gJHt5MX0gQyAke21pZFh9ICR7eTF9LCAke21pZFh9ICR7eTJ9LCAke3gyfSAke3kyfWApO1xuICAgICAgbGluZS5zZXRBdHRyaWJ1dGUoJ3N0cm9rZScsIGNvbG9yKTtcbiAgICAgIGxpbmUuc2V0QXR0cmlidXRlKCdzdHJva2Utd2lkdGgnLCAnNCcpO1xuICAgICAgbGluZS5zZXRBdHRyaWJ1dGUoJ2ZpbGwnLCAnbm9uZScpO1xuICAgICAgbGluZS5zZXRBdHRyaWJ1dGUoJ3N0cm9rZS1saW5lY2FwJywgJ3JvdW5kJyk7XG4gICAgICBzdmcuYXBwZW5kQ2hpbGQobGluZSk7XG4gICAgfTtcblxuICAgIGxlZnRPcmRlci5mb3JFYWNoKChwLCBpZHgpID0+IHtcbiAgICAgIGNvbnN0IGJ0biA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2J1dHRvbicpO1xuICAgICAgYnRuLmNsYXNzTmFtZSA9ICdheG9uLW5vZGUnO1xuICAgICAgYnRuLnRleHRDb250ZW50ID0gcC5rZXk7XG4gICAgICBidG4uc3R5bGUuYm9yZGVyQ29sb3IgPSBwLmNvbG9yO1xuICAgICAgYnRuLnN0eWxlLmNvbG9yID0gcC5jb2xvcjtcbiAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgaWYgKGJ0bi5jbGFzc0xpc3QuY29udGFpbnMoJ21hdGNoZWQnKSkgcmV0dXJuO1xuICAgICAgICBsZWZ0Q29sLnF1ZXJ5U2VsZWN0b3JBbGwoJy5heG9uLW5vZGUnKS5mb3JFYWNoKChlbCkgPT4gZWwuY2xhc3NMaXN0LnJlbW92ZSgnc2VsZWN0ZWQnKSk7XG4gICAgICAgIGJ0bi5jbGFzc0xpc3QuYWRkKCdzZWxlY3RlZCcpO1xuICAgICAgICBzZWxlY3RlZExlZnQgPSB7IGtleTogcC5rZXksIGNvbG9yOiBwLmNvbG9yLCBidG4gfTtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5TWluaUdhbWVUb25lKGlkeCk7XG4gICAgICB9KTtcbiAgICAgIGxlZnRDb2wuYXBwZW5kQ2hpbGQoYnRuKTtcbiAgICB9KTtcblxuICAgIHJpZ2h0T3JkZXIuZm9yRWFjaCgocCwgaWR4KSA9PiB7XG4gICAgICBjb25zdCBidG4gPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdidXR0b24nKTtcbiAgICAgIGJ0bi5jbGFzc05hbWUgPSAnYXhvbi1ub2RlJztcbiAgICAgIGJ0bi50ZXh0Q29udGVudCA9IHAua2V5O1xuICAgICAgYnRuLnN0eWxlLmJvcmRlckNvbG9yID0gcC5jb2xvcjtcbiAgICAgIGJ0bi5zdHlsZS5jb2xvciA9IHAuY29sb3I7XG4gICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIGlmIChidG4uY2xhc3NMaXN0LmNvbnRhaW5zKCdtYXRjaGVkJykgfHwgIXNlbGVjdGVkTGVmdCkgcmV0dXJuO1xuICAgICAgICBpZiAoc2VsZWN0ZWRMZWZ0LmtleSA9PT0gcC5rZXkpIHtcbiAgICAgICAgICBzZWxlY3RlZExlZnQuYnRuLmNsYXNzTGlzdC5yZW1vdmUoJ3NlbGVjdGVkJyk7XG4gICAgICAgICAgc2VsZWN0ZWRMZWZ0LmJ0bi5jbGFzc0xpc3QuYWRkKCdtYXRjaGVkJyk7XG4gICAgICAgICAgYnRuLmNsYXNzTGlzdC5hZGQoJ21hdGNoZWQnKTtcbiAgICAgICAgICBkcmF3QnJpZGdlKHNlbGVjdGVkTGVmdC5idG4sIGJ0biwgcC5jb2xvcik7XG4gICAgICAgICAgc2VsZWN0ZWRMZWZ0ID0gbnVsbDtcbiAgICAgICAgICBtYXRjaGVkQ291bnQgKz0gMTtcbiAgICAgICAgICB0aGlzLmF1ZGlvLnBsYXlNaW5pR2FtZVRvbmUoaWR4KTtcbiAgICAgICAgICBpZiAobWF0Y2hlZENvdW50ID09PSBwYWlycy5sZW5ndGgpIHtcbiAgICAgICAgICAgIHRoaXMuZmluaXNoKHRydWUsICdBeG9uIHBhdGh3YXlzIHJlLWFsaWduZWQhICgtMjAlIFdhc3RlLCArMTUlIEZvY3VzKScpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICB0aGlzLmF1ZGlvLnBsYXlXYXJuaW5nUHVsc2UoKTtcbiAgICAgICAgICBzZWxlY3RlZExlZnQuYnRuLmNsYXNzTGlzdC5yZW1vdmUoJ3NlbGVjdGVkJyk7XG4gICAgICAgICAgc2VsZWN0ZWRMZWZ0ID0gbnVsbDtcbiAgICAgICAgfVxuICAgICAgfSk7XG4gICAgICByaWdodENvbC5hcHBlbmRDaGlsZChidG4pO1xuICAgIH0pO1xuXG4gICAgYm9hcmQuYXBwZW5kQ2hpbGQobGVmdENvbCk7XG4gICAgYm9hcmQuYXBwZW5kQ2hpbGQocmlnaHRDb2wpO1xuICAgIHRoaXMuYXJlbmFFbC5hcHBlbmRDaGlsZChib2FyZCk7XG4gIH1cblxuICAvKiAyLiBQTEFRVUUgQ0xFQVJJTkc6IFRhcCBvciBzd2VlcCBhd2F5IDkgdG94aWMgYmV0YS1hbXlsb2lkIGNsdW1wcyAqL1xuICBwcml2YXRlIHN0YXJ0UGxhcXVlQ2xlYXJpbmcoKTogdm9pZCB7XG4gICAgdGhpcy50aW1lTGVmdCA9IDE0LjA7XG4gICAgdGhpcy50aXRsZUVsLnRleHRDb250ZW50ID0gJ1BsYXF1ZSBDbGVhcmluZyc7XG4gICAgdGhpcy5pbnN0RWwudGV4dENvbnRlbnQgPSAnVGFwIG9yIHN3ZWVwIGFjcm9zcyBhbGwgOSBiZXRhLWFteWxvaWQgY2x1bXBzIHRvIGZsdXNoIHRoZW0gYXdheSEnO1xuICAgIHRoaXMudGltZXJFbC50ZXh0Q29udGVudCA9ICcxNC4wcyc7XG5cbiAgICBjb25zdCBhcmVuYSA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgIGFyZW5hLmNsYXNzTmFtZSA9ICdwbGFxdWUtYXJlbmEnO1xuXG4gICAgY29uc3QgdG90YWwgPSA5O1xuICAgIGxldCByZW1haW5pbmcgPSB0b3RhbDtcblxuICAgIGNvbnN0IGNsZWFyVGFyZ2V0ID0gKGJ0bjogSFRNTEJ1dHRvbkVsZW1lbnQpID0+IHtcbiAgICAgIGlmIChidG4uY2xhc3NMaXN0LmNvbnRhaW5zKCdjbGVhcmVkJykpIHJldHVybjtcbiAgICAgIGJ0bi5jbGFzc0xpc3QuYWRkKCdjbGVhcmVkJyk7XG4gICAgICByZW1haW5pbmcgLT0gMTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheVBsYXF1ZVBvcCgpO1xuICAgICAgaWYgKHJlbWFpbmluZyA8PSAwKSB7XG4gICAgICAgIHRoaXMuZmluaXNoKHRydWUsICdCZXRhLWFteWxvaWQgcGxhcXVlIGZsdXNoZWQhICgtMjAlIFdhc3RlLCArMTUlIEZvY3VzKScpO1xuICAgICAgfVxuICAgIH07XG5cbiAgICAvLyBQbGFjZSA5IGNsdW1wcyBpbiBhIGppdHRlcmVkIDN4MyBsYXlvdXQgc28gbm9uZSBvdmVybGFwIG9mZi1zY3JlZW5cbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IHRvdGFsOyBpKyspIHtcbiAgICAgIGNvbnN0IGNvbCA9IGkgJSAzO1xuICAgICAgY29uc3Qgcm93ID0gTWF0aC5mbG9vcihpIC8gMyk7XG4gICAgICBjb25zdCB4UGN0ID0gMTggKyBjb2wgKiAzMiArIChNYXRoLnJhbmRvbSgpICogMTIgLSA2KTtcbiAgICAgIGNvbnN0IHlQY3QgPSAyMCArIHJvdyAqIDMwICsgKE1hdGgucmFuZG9tKCkgKiAxMCAtIDUpO1xuXG4gICAgICBjb25zdCBidG4gPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdidXR0b24nKTtcbiAgICAgIGJ0bi5jbGFzc05hbWUgPSAncGxhcXVlLXRhcmdldCc7XG4gICAgICBidG4uc3R5bGUubGVmdCA9IGAke3hQY3R9JWA7XG4gICAgICBidG4uc3R5bGUudG9wID0gYCR7eVBjdH0lYDtcbiAgICAgIGJ0bi5zZXRBdHRyaWJ1dGUoJ2FyaWEtbGFiZWwnLCAnQ2xlYXIgUGxhcXVlIENsdW1wJyk7XG5cbiAgICAgIGNvbnN0IGltZyA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2ltZycpO1xuICAgICAgaW1nLnNyYyA9ICdhc3NldHMvc3ByaXRlcy9wbGFxdWVfY2x1bXAucG5nJztcbiAgICAgIGltZy5hbHQgPSAnJztcbiAgICAgIGJ0bi5hcHBlbmRDaGlsZChpbWcpO1xuXG4gICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCAoZSkgPT4ge1xuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIGNsZWFyVGFyZ2V0KGJ0bik7XG4gICAgICB9KTtcbiAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZW50ZXInLCAoZSkgPT4ge1xuICAgICAgICBpZiAoZS5idXR0b25zID4gMCkgY2xlYXJUYXJnZXQoYnRuKTtcbiAgICAgIH0pO1xuXG4gICAgICBhcmVuYS5hcHBlbmRDaGlsZChidG4pO1xuICAgIH1cblxuICAgIC8vIFRvdWNoIHN3ZWVwIHN1cHBvcnRcbiAgICBhcmVuYS5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVybW92ZScsIChlKSA9PiB7XG4gICAgICBpZiAoZS5idXR0b25zID09PSAwICYmIGUucG9pbnRlclR5cGUgPT09ICdtb3VzZScpIHJldHVybjtcbiAgICAgIGNvbnN0IGVsID0gZG9jdW1lbnQuZWxlbWVudEZyb21Qb2ludChlLmNsaWVudFgsIGUuY2xpZW50WSk7XG4gICAgICBpZiAoZWwgJiYgZWwuY2xhc3NMaXN0LmNvbnRhaW5zKCdwbGFxdWUtdGFyZ2V0JykpIHtcbiAgICAgICAgY2xlYXJUYXJnZXQoZWwgYXMgSFRNTEJ1dHRvbkVsZW1lbnQpO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgdGhpcy5hcmVuYUVsLmFwcGVuZENoaWxkKGFyZW5hKTtcbiAgfVxuXG4gIC8qIDMuIE1FTU9SWSBSRUNBTEw6IFdhdGNoICYgcmVwZWF0IGEgNC1zdGVwIG5ldXJhbCBmbGFzaCBzZXF1ZW5jZSAqL1xuICBwcml2YXRlIHN0YXJ0TWVtb3J5UmVjYWxsKCk6IHZvaWQge1xuICAgIHRoaXMudGltZUxlZnQgPSAxOC4wO1xuICAgIHRoaXMudGl0bGVFbC50ZXh0Q29udGVudCA9ICdNZW1vcnkgUmVjYWxsJztcbiAgICB0aGlzLmluc3RFbC50ZXh0Q29udGVudCA9ICdXYXRjaCB0aGUgc3luYXB0aWMgc2VxdWVuY2UsIHRoZW4gcmVwZWF0IGl0IGluIG9yZGVyLic7XG4gICAgdGhpcy50aW1lckVsLnRleHRDb250ZW50ID0gJzE4LjBzJztcblxuICAgIGNvbnN0IHdyYXAgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICB3cmFwLmNsYXNzTmFtZSA9ICdyZWNhbGwtd3JhcCc7XG5cbiAgICBjb25zdCBzdGF0dXMgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICBzdGF0dXMuY2xhc3NOYW1lID0gJ3JlY2FsbC1zdGF0dXMnO1xuICAgIHN0YXR1cy50ZXh0Q29udGVudCA9ICdPYnNlcnZpbmcgbmV1cmFsIHNlcXVlbmNlLi4uJztcblxuICAgIGNvbnN0IGdyaWQgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICBncmlkLmNsYXNzTmFtZSA9ICdyZWNhbGwtZ3JpZCc7XG5cbiAgICBjb25zdCBwYWRTcGVjcyA9IFtcbiAgICAgIHsgbGFiZWw6ICdUSEVUQScsIGNvbG9yOiAnIzRkZThmZicgfSxcbiAgICAgIHsgbGFiZWw6ICdBTFBIQScsIGNvbG9yOiAnI2MwODRmYycgfSxcbiAgICAgIHsgbGFiZWw6ICdERUxUQScsIGNvbG9yOiAnIzM0ZDM5OScgfSxcbiAgICAgIHsgbGFiZWw6ICdHQU1NQScsIGNvbG9yOiAnI2ZiYmYyNCcgfSxcbiAgICBdO1xuXG4gICAgY29uc3Qgc2VxdWVuY2UgPSBBcnJheS5mcm9tKHsgbGVuZ3RoOiA0IH0sICgpID0+IE1hdGguZmxvb3IoTWF0aC5yYW5kb20oKSAqIDQpKTtcbiAgICBsZXQgYWNjZXB0aW5nSW5wdXQgPSBmYWxzZTtcbiAgICBsZXQgc3RlcElkeCA9IDA7XG5cbiAgICBjb25zdCBwYWRzOiBIVE1MQnV0dG9uRWxlbWVudFtdID0gW107XG5cbiAgICBjb25zdCBmbGFzaFBhZCA9IChpbmRleDogbnVtYmVyLCBkdXJhdGlvbk1zID0gMzgwKSA9PiB7XG4gICAgICBjb25zdCBwYWQgPSBwYWRzW2luZGV4XTtcbiAgICAgIGlmICghcGFkKSByZXR1cm47XG4gICAgICBwYWQuY2xhc3NMaXN0LmFkZCgnbGl0Jyk7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlNaW5pR2FtZVRvbmUoaW5kZXgpO1xuICAgICAgY29uc3QgdCA9IHdpbmRvdy5zZXRUaW1lb3V0KCgpID0+IHBhZC5jbGFzc0xpc3QucmVtb3ZlKCdsaXQnKSwgZHVyYXRpb25Ncyk7XG4gICAgICB0aGlzLnNlcVRpbWVvdXRzLnB1c2godCk7XG4gICAgfTtcblxuICAgIGNvbnN0IHBsYXlTZXF1ZW5jZSA9ICgpID0+IHtcbiAgICAgIGFjY2VwdGluZ0lucHV0ID0gZmFsc2U7XG4gICAgICBzdGVwSWR4ID0gMDtcbiAgICAgIHN0YXR1cy50ZXh0Q29udGVudCA9ICdXYXRjaCBjbG9zZWx5Li4uJztcbiAgICAgIHNlcXVlbmNlLmZvckVhY2goKHBhZElkeCwgaSkgPT4ge1xuICAgICAgICBjb25zdCB0ID0gd2luZG93LnNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgICAgIGZsYXNoUGFkKHBhZElkeCwgMzYwKTtcbiAgICAgICAgICBpZiAoaSA9PT0gc2VxdWVuY2UubGVuZ3RoIC0gMSkge1xuICAgICAgICAgICAgY29uc3QgcmVhZHlUID0gd2luZG93LnNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgICAgICAgICBhY2NlcHRpbmdJbnB1dCA9IHRydWU7XG4gICAgICAgICAgICAgIHN0YXR1cy50ZXh0Q29udGVudCA9ICdZb3VyIHR1cm4hIFJlcGVhdCB0aGUgNC1zdGVwIHNlcXVlbmNlLic7XG4gICAgICAgICAgICB9LCA0NDApO1xuICAgICAgICAgICAgdGhpcy5zZXFUaW1lb3V0cy5wdXNoKHJlYWR5VCk7XG4gICAgICAgICAgfVxuICAgICAgICB9LCA0ODAgKyBpICogNTQwKTtcbiAgICAgICAgdGhpcy5zZXFUaW1lb3V0cy5wdXNoKHQpO1xuICAgICAgfSk7XG4gICAgfTtcblxuICAgIHBhZFNwZWNzLmZvckVhY2goKHNwZWMsIGlkeCkgPT4ge1xuICAgICAgY29uc3QgYnRuID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnYnV0dG9uJyk7XG4gICAgICBidG4uY2xhc3NOYW1lID0gJ3JlY2FsbC1wYWQnO1xuICAgICAgYnRuLnRleHRDb250ZW50ID0gc3BlYy5sYWJlbDtcbiAgICAgIGJ0bi5zdHlsZS5ib3JkZXJDb2xvciA9IHNwZWMuY29sb3I7XG4gICAgICBidG4uc3R5bGUuY29sb3IgPSBzcGVjLmNvbG9yO1xuICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICBpZiAoIWFjY2VwdGluZ0lucHV0KSByZXR1cm47XG4gICAgICAgIGZsYXNoUGFkKGlkeCwgMjQwKTtcbiAgICAgICAgaWYgKHNlcXVlbmNlW3N0ZXBJZHhdID09PSBpZHgpIHtcbiAgICAgICAgICBzdGVwSWR4ICs9IDE7XG4gICAgICAgICAgaWYgKHN0ZXBJZHggPj0gc2VxdWVuY2UubGVuZ3RoKSB7XG4gICAgICAgICAgICBhY2NlcHRpbmdJbnB1dCA9IGZhbHNlO1xuICAgICAgICAgICAgdGhpcy5maW5pc2godHJ1ZSwgJ01lbW9yeSBzZXF1ZW5jZSBzdGFiaWxpemVkISAoLTIwJSBXYXN0ZSwgKzE1JSBGb2N1cyknKTtcbiAgICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgc3RhdHVzLnRleHRDb250ZW50ID0gYENvcnJlY3QhICgke3N0ZXBJZHh9LyR7c2VxdWVuY2UubGVuZ3RofSlgO1xuICAgICAgICAgIH1cbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICB0aGlzLmF1ZGlvLnBsYXlXYXJuaW5nUHVsc2UoKTtcbiAgICAgICAgICBzdGF0dXMudGV4dENvbnRlbnQgPSAnTWlzbWF0Y2ggXHUyMDE0IHJlcGxheWluZyBzZXF1ZW5jZS4uLic7XG4gICAgICAgICAgcGxheVNlcXVlbmNlKCk7XG4gICAgICAgIH1cbiAgICAgIH0pO1xuICAgICAgcGFkcy5wdXNoKGJ0bik7XG4gICAgICBncmlkLmFwcGVuZENoaWxkKGJ0bik7XG4gICAgfSk7XG5cbiAgICB3cmFwLmFwcGVuZENoaWxkKHN0YXR1cyk7XG4gICAgd3JhcC5hcHBlbmRDaGlsZChncmlkKTtcbiAgICB0aGlzLmFyZW5hRWwuYXBwZW5kQ2hpbGQod3JhcCk7XG4gICAgcGxheVNlcXVlbmNlKCk7XG4gIH1cbn1cbiIsICJpbXBvcnQgeyBDaXJjYWRpYW5TaW0sIFRPVEFMX0NZQ0xFX0hPVVJTIH0gZnJvbSAnLi9zaW11bGF0aW9uJztcbmltcG9ydCB7IE5ldXJhbEF1ZGlvIH0gZnJvbSAnLi9hdWRpbyc7XG5pbXBvcnQgeyBNaW5pR2FtZUNvbnRyb2xsZXIgfSBmcm9tICcuL21pbmlnYW1lcyc7XG5pbXBvcnQgeyB0eXBlIENpcmNhZGlhbk1vZGUsIHR5cGUgTWluaUdhbWVUeXBlIH0gZnJvbSAnLi90eXBlcyc7XG5cbmV4cG9ydCBjbGFzcyBVSU1hbmFnZXIge1xuICBwcml2YXRlIHNpbTogQ2lyY2FkaWFuU2ltO1xuICBwcml2YXRlIGF1ZGlvOiBOZXVyYWxBdWRpbztcbiAgcHJpdmF0ZSBtaW5pR2FtZXM6IE1pbmlHYW1lQ29udHJvbGxlcjtcblxuICBwcml2YXRlIGh1ZEVsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSB0aXRsZUVsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBoZWxwRWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVuZGdhbWVFbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZGFuZ2VyVmlnbmV0dGU6IEhUTUxFbGVtZW50O1xuXG4gIHByaXZhdGUgZGF5RWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGNsb2NrRWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHRpbWVsaW5lRmlsbDogSFRNTEVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSB2YWxGb2N1czogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgYmFyRm9jdXM6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHN1YkZvY3VzOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBjYXJkRm9jdXM6IEhUTUxFbGVtZW50O1xuXG4gIHByaXZhdGUgdmFsV2FzdGU6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGJhcldhc3RlOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBzdWJXYXN0ZTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgY2FyZFdhc3RlOiBIVE1MRWxlbWVudDtcblxuICBwcml2YXRlIHZhbEx0bTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgYmFyU3RtOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBzdWJTdG06IEhUTUxFbGVtZW50O1xuXG4gIHByaXZhdGUgdmFsRmF0aWd1ZTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgYmFyRmF0aWd1ZTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgc3ViRmF0aWd1ZTogSFRNTEVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBzdGF0dXNCYW5uZXI6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHB1cmdlQnRuOiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBwYXVzZUJ0bjogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgbXV0ZUJ0bjogSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBjYWZmZWluZUJ0bjogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgY2FmZmVpbmVDb3VudDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgY2FmZmVpbmVEZXNjOiBIVE1MRWxlbWVudDtcblxuICBwcml2YXRlIGFuY2hvckJ0bjogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYW5jaG9yQ291bnQ6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGFuY2hvckRlc2M6IEhUTUxFbGVtZW50O1xuXG4gIHByaXZhdGUgbW9kZUJ1dHRvbnM6IE5vZGVMaXN0T2Y8SFRNTEJ1dHRvbkVsZW1lbnQ+O1xuICBwcml2YXRlIHNwZWVkQnV0dG9uczogTm9kZUxpc3RPZjxIVE1MQnV0dG9uRWxlbWVudD47XG5cbiAgcHJpdmF0ZSBiYW5uZXJMb2NrVGltZXIgPSAwO1xuICBwcml2YXRlIHByZXZTcGVlZEJlZm9yZVBhdXNlOiAxIHwgMiB8IDMgPSAxO1xuXG4gIGNvbnN0cnVjdG9yKHNpbTogQ2lyY2FkaWFuU2ltLCBhdWRpbzogTmV1cmFsQXVkaW8sIG1pbmlHYW1lczogTWluaUdhbWVDb250cm9sbGVyKSB7XG4gICAgdGhpcy5zaW0gPSBzaW07XG4gICAgdGhpcy5hdWRpbyA9IGF1ZGlvO1xuICAgIHRoaXMubWluaUdhbWVzID0gbWluaUdhbWVzO1xuXG4gICAgdGhpcy5odWRFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQnKSE7XG4gICAgdGhpcy50aXRsZUVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RpdGxlLW92ZXJsYXknKSE7XG4gICAgdGhpcy5oZWxwRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaGVscC1tb2RhbCcpITtcbiAgICB0aGlzLmVuZGdhbWVFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdlbmRnYW1lLW1vZGFsJykhO1xuICAgIHRoaXMuZGFuZ2VyVmlnbmV0dGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZGFuZ2VyLXZpZ25ldHRlJykhO1xuXG4gICAgdGhpcy5kYXlFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtZGF5JykhO1xuICAgIHRoaXMuY2xvY2tFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtY2xvY2snKSE7XG4gICAgdGhpcy50aW1lbGluZUZpbGwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXRpbWVsaW5lLWZpbGwnKSE7XG5cbiAgICB0aGlzLnZhbEZvY3VzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3ZhbC1mb2N1cycpITtcbiAgICB0aGlzLmJhckZvY3VzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2Jhci1mb2N1cycpITtcbiAgICB0aGlzLnN1YkZvY3VzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N1Yi1mb2N1cycpITtcbiAgICB0aGlzLmNhcmRGb2N1cyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjYXJkLWZvY3VzJykhO1xuXG4gICAgdGhpcy52YWxXYXN0ZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd2YWwtd2FzdGUnKSE7XG4gICAgdGhpcy5iYXJXYXN0ZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdiYXItd2FzdGUnKSE7XG4gICAgdGhpcy5zdWJXYXN0ZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdWItd2FzdGUnKSE7XG4gICAgdGhpcy5jYXJkV2FzdGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY2FyZC13YXN0ZScpITtcblxuICAgIHRoaXMudmFsTHRtID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3ZhbC1sdG0nKSE7XG4gICAgdGhpcy5iYXJTdG0gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYmFyLXN0bScpITtcbiAgICB0aGlzLnN1YlN0bSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdWItc3RtJykhO1xuXG4gICAgdGhpcy52YWxGYXRpZ3VlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3ZhbC1mYXRpZ3VlJykhO1xuICAgIHRoaXMuYmFyRmF0aWd1ZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdiYXItZmF0aWd1ZScpITtcbiAgICB0aGlzLnN1YkZhdGlndWUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3ViLWZhdGlndWUnKSE7XG5cbiAgICB0aGlzLnN0YXR1c0Jhbm5lciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdGF0dXMtYmFubmVyJykhO1xuICAgIHRoaXMucHVyZ2VCdG4gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXB1cmdlLWFsZXJ0JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gICAgdGhpcy5wYXVzZUJ0biA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tcGF1c2UnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgICB0aGlzLm11dGVCdG4gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLW11dGUnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcblxuICAgIHRoaXMuY2FmZmVpbmVCdG4gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWNhZmZlaW5lJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gICAgdGhpcy5jYWZmZWluZUNvdW50ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NvdW50LWNhZmZlaW5lJykhO1xuICAgIHRoaXMuY2FmZmVpbmVEZXNjID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2Rlc2MtY2FmZmVpbmUnKSE7XG5cbiAgICB0aGlzLmFuY2hvckJ0biA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tYW5jaG9yJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gICAgdGhpcy5hbmNob3JDb3VudCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjb3VudC1hbmNob3InKSE7XG4gICAgdGhpcy5hbmNob3JEZXNjID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2Rlc2MtYW5jaG9yJykhO1xuXG4gICAgdGhpcy5tb2RlQnV0dG9ucyA9IGRvY3VtZW50LnF1ZXJ5U2VsZWN0b3JBbGwoJy5tb2RlLWJ0bicpO1xuICAgIHRoaXMuc3BlZWRCdXR0b25zID0gZG9jdW1lbnQucXVlcnlTZWxlY3RvckFsbCgnW2RhdGEtc3BlZWRdJyk7XG5cbiAgICB0aGlzLmJpbmRDb250cm9scygpO1xuICAgIHRoaXMuc3luY011dGVJY29uKCk7XG4gIH1cblxuICBwcml2YXRlIGJpbmRDb250cm9scygpOiB2b2lkIHtcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXN0YXJ0JykhLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5zdGFydEdhbWUoKTtcbiAgICB9KTtcblxuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tcmVzdGFydCcpIS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuc3RhcnRHYW1lKCk7XG4gICAgfSk7XG5cbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWhlbHAnKSEuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlDbGljaygpO1xuICAgICAgdGhpcy5oZWxwRWwuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgICBpZiAodGhpcy5zaW0uc3RhdGUuc3BlZWQgIT09IDApIHtcbiAgICAgICAgdGhpcy5wcmV2U3BlZWRCZWZvcmVQYXVzZSA9IHRoaXMuc2ltLnN0YXRlLnNwZWVkO1xuICAgICAgICB0aGlzLnNpbS5zZXRTcGVlZCgwKTtcbiAgICAgIH1cbiAgICAgIHRoaXMucmVuZGVyKCk7XG4gICAgfSk7XG5cbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWNsb3NlLWhlbHAnKSEuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlDbGljaygpO1xuICAgICAgdGhpcy5oZWxwRWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICBpZiAodGhpcy5zaW0uc3RhdGUuc2NyZWVuID09PSAncGxheWluZycgJiYgdGhpcy5zaW0uc3RhdGUuc3BlZWQgPT09IDApIHtcbiAgICAgICAgdGhpcy5zaW0uc2V0U3BlZWQodGhpcy5wcmV2U3BlZWRCZWZvcmVQYXVzZSk7XG4gICAgICB9XG4gICAgICB0aGlzLnJlbmRlcigpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5wYXVzZUJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMudG9nZ2xlUGF1c2UoKSk7XG5cbiAgICB0aGlzLnNwZWVkQnV0dG9ucy5mb3JFYWNoKChidG4pID0+IHtcbiAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgY29uc3Qgc3AgPSBOdW1iZXIoYnRuLmRhdGFzZXQuc3BlZWQpIGFzIDEgfCAyIHwgMztcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5Q2xpY2soKTtcbiAgICAgICAgdGhpcy5wcmV2U3BlZWRCZWZvcmVQYXVzZSA9IHNwO1xuICAgICAgICB0aGlzLnNpbS5zZXRTcGVlZChzcCk7XG4gICAgICAgIHRoaXMucmVuZGVyKCk7XG4gICAgICB9KTtcbiAgICB9KTtcblxuICAgIHRoaXMubXV0ZUJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8udG9nZ2xlTXV0ZSgpO1xuICAgICAgdGhpcy5zeW5jTXV0ZUljb24oKTtcbiAgICB9KTtcblxuICAgIHRoaXMubW9kZUJ1dHRvbnMuZm9yRWFjaCgoYnRuKSA9PiB7XG4gICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIGNvbnN0IG1vZGUgPSBidG4uZGF0YXNldC5tb2RlIGFzIENpcmNhZGlhbk1vZGU7XG4gICAgICAgIHRoaXMuc2VsZWN0TW9kZShtb2RlKTtcbiAgICAgIH0pO1xuICAgIH0pO1xuXG4gICAgdGhpcy5jYWZmZWluZUJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIGlmICh0aGlzLnNpbS51c2VDYWZmZWluZSgpKSB7XG4gICAgICAgIHRoaXMuYXVkaW8ucGxheVRvb2xVc2UoJ2NhZmZlaW5lJyk7XG4gICAgICAgIHRoaXMuc2hvd0Jhbm5lcignQ2FmZmVpbmUgUGF0Y2ggYXBwbGllZCEgK0ZvY3VzICYgc2xvd2VyIGZhdGlndWUgKDZoKScsIGZhbHNlLCAzLjApO1xuICAgICAgICB0aGlzLnJlbmRlcigpO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgdGhpcy5hbmNob3JCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBpZiAodGhpcy5zaW0udXNlQW5jaG9yKCkpIHtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5VG9vbFVzZSgnYW5jaG9yJyk7XG4gICAgICAgIHRoaXMuc2hvd0Jhbm5lcignTWVtb3J5IEFuY2hvciBsb2NrZWQhIFNob3J0LVRlcm0gTWVtb3JpZXMgcHJvdGVjdGVkICg4aCknLCBmYWxzZSwgMy4wKTtcbiAgICAgICAgdGhpcy5yZW5kZXIoKTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIHRoaXMucHVyZ2VCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBpZiAodGhpcy5zaW0uc3RhdGUuc2NyZWVuID09PSAncGxheWluZycgJiYgIXRoaXMuc2ltLnN0YXRlLm1pbmlHYW1lQWN0aXZlKSB7XG4gICAgICAgIHRoaXMubGF1bmNoTWluaUdhbWUodGhpcy5zaW0ubmV4dE1pbmlHYW1lVHlwZSgpKTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIC8vIEtleWJvYXJkIHNob3J0Y3V0c1xuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgKGUpID0+IHtcbiAgICAgIGlmIChlLmNvZGUgPT09ICdLZXlNJykge1xuICAgICAgICB0aGlzLmF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgICAgICAgdGhpcy5zeW5jTXV0ZUljb24oKTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKHRoaXMuc2ltLnN0YXRlLnNjcmVlbiA9PT0gJ3RpdGxlJyAmJiAoZS5jb2RlID09PSAnRW50ZXInIHx8IGUuY29kZSA9PT0gJ1NwYWNlJykpIHtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICB0aGlzLnN0YXJ0R2FtZSgpO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAodGhpcy5zaW0uc3RhdGUuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5zaW0uc3RhdGUubWluaUdhbWVBY3RpdmUpIHJldHVybjtcblxuICAgICAgaWYgKGUuY29kZSA9PT0gJ0RpZ2l0MScpIHRoaXMuc2VsZWN0TW9kZSgnc3R1ZHknKTtcbiAgICAgIGVsc2UgaWYgKGUuY29kZSA9PT0gJ0RpZ2l0MicpIHRoaXMuc2VsZWN0TW9kZSgnZGVlcCcpO1xuICAgICAgZWxzZSBpZiAoZS5jb2RlID09PSAnRGlnaXQzJykgdGhpcy5zZWxlY3RNb2RlKCdyZW0nKTtcbiAgICAgIGVsc2UgaWYgKGUuY29kZSA9PT0gJ0tleVEnKSB0aGlzLmNhZmZlaW5lQnRuLmNsaWNrKCk7XG4gICAgICBlbHNlIGlmIChlLmNvZGUgPT09ICdLZXlFJykgdGhpcy5hbmNob3JCdG4uY2xpY2soKTtcbiAgICAgIGVsc2UgaWYgKGUuY29kZSA9PT0gJ1NwYWNlJykge1xuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIHRoaXMudG9nZ2xlUGF1c2UoKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyBzdGFydEdhbWUoKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgIHRoaXMuYXVkaW8ucGxheUNsaWNrKCk7XG4gICAgdGhpcy5taW5pR2FtZXMuZm9yY2VDbG9zZSgpO1xuICAgIHRoaXMuc2ltLnJlc2V0KHRydWUpO1xuICAgIHRoaXMudGl0bGVFbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLmVuZGdhbWVFbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLmhlbHBFbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLmh1ZEVsLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIHRoaXMuc2hvd0Jhbm5lcignRGF5IDEgTW9ybmluZyBcdTAwQjcgVGFwIGdsb3dpbmcgY29ydGljYWwgbm9kZXMgb3Igc3dpdGNoIHNsZWVwIG1vZGVzIGFueXRpbWUnLCBmYWxzZSwgNC4wKTtcbiAgICB0aGlzLnJlbmRlcigpO1xuICB9XG5cbiAgcHVibGljIHNlbGVjdE1vZGUobW9kZTogQ2lyY2FkaWFuTW9kZSk6IHZvaWQge1xuICAgIGlmICh0aGlzLnNpbS5zdGF0ZS5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLnNpbS5zdGF0ZS5taW5pR2FtZUFjdGl2ZSkgcmV0dXJuO1xuICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICB0aGlzLnNpbS5zZXRNb2RlKG1vZGUpO1xuICAgIGlmIChtb2RlID09PSAnc3R1ZHknKSB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlDbGljaygpO1xuICAgICAgdGhpcy5zaG93QmFubmVyKCdXYWtlZnVsIFN0dWR5OiBHZW5lcmF0aW5nIFNob3J0LVRlcm0gTWVtb3JpZXMgKCtTVE0pJywgZmFsc2UsIDIuNSk7XG4gICAgfSBlbHNlIGlmIChtb2RlID09PSAnZGVlcCcpIHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUZsdXNoV2hvb3NoKCk7XG4gICAgICB0aGlzLnNob3dCYW5uZXIoJ0RlZXAgU2xlZXA6IEJyYWluIGNlbGxzIHNocmluayBcdTIwMTQgQ1NGIHdhdmVzIGZsdXNoaW5nIEJldGEtQW15bG9pZCEnLCBmYWxzZSwgMi44KTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5hdWRpby5wbGF5UmVtQ2hpbWUoKTtcbiAgICAgIHRoaXMuc2hvd0Jhbm5lcignUkVNIFNsZWVwOiBDb25zb2xpZGF0aW5nIFNob3J0LVRlcm0gTWVtb3JpZXMgaW50byBMb25nLVRlcm0gU2NvcmUnLCBmYWxzZSwgMi44KTtcbiAgICB9XG4gICAgdGhpcy5yZW5kZXIoKTtcbiAgfVxuXG4gIHB1YmxpYyB0b2dnbGVQYXVzZSgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zaW0uc3RhdGUuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5zaW0uc3RhdGUubWluaUdhbWVBY3RpdmUpIHJldHVybjtcbiAgICB0aGlzLmF1ZGlvLnBsYXlDbGljaygpO1xuICAgIGlmICh0aGlzLnNpbS5zdGF0ZS5zcGVlZCA9PT0gMCkge1xuICAgICAgdGhpcy5zaW0uc2V0U3BlZWQodGhpcy5wcmV2U3BlZWRCZWZvcmVQYXVzZSk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMucHJldlNwZWVkQmVmb3JlUGF1c2UgPSB0aGlzLnNpbS5zdGF0ZS5zcGVlZDtcbiAgICAgIHRoaXMuc2ltLnNldFNwZWVkKDApO1xuICAgIH1cbiAgICB0aGlzLnJlbmRlcigpO1xuICB9XG5cbiAgcHVibGljIGxhdW5jaE1pbmlHYW1lKHR5cGU6IE1pbmlHYW1lVHlwZSk6IHZvaWQge1xuICAgIHRoaXMuc2ltLnN0YXRlLm1pbmlHYW1lQWN0aXZlID0gdHJ1ZTtcbiAgICB0aGlzLm1pbmlHYW1lcy5zdGFydCh0eXBlLCAoc3VjY2Vzcywgc3VtbWFyeSkgPT4ge1xuICAgICAgdGhpcy5zaW0ucmVzb2x2ZU1pbmlHYW1lKHN1Y2Nlc3MpO1xuICAgICAgdGhpcy5zaG93QmFubmVyKHN1bW1hcnksICFzdWNjZXNzLCAzLjgpO1xuICAgICAgdGhpcy5yZW5kZXIoKTtcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyBzaG93QmFubmVyKHRleHQ6IHN0cmluZywgd2FybmluZyA9IGZhbHNlLCBkdXJhdGlvbiA9IDIuNSk6IHZvaWQge1xuICAgIHRoaXMuc3RhdHVzQmFubmVyLnRleHRDb250ZW50ID0gdGV4dDtcbiAgICB0aGlzLnN0YXR1c0Jhbm5lci5jbGFzc0xpc3QudG9nZ2xlKCd3YXJuaW5nJywgd2FybmluZyk7XG4gICAgdGhpcy5iYW5uZXJMb2NrVGltZXIgPSBkdXJhdGlvbjtcbiAgfVxuXG4gIHB1YmxpYyBzaG93RW5kZ2FtZSgpOiB2b2lkIHtcbiAgICBjb25zdCBzID0gdGhpcy5zaW0uc3RhdGU7XG4gICAgdGhpcy5taW5pR2FtZXMuZm9yY2VDbG9zZSgpO1xuICAgIHRoaXMuZW5kZ2FtZUVsLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuXG4gICAgY29uc3Qga2lja2VyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2VuZC1raWNrZXInKSE7XG4gICAgY29uc3QgdGl0bGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZW5kLXRpdGxlJykhO1xuICAgIGNvbnN0IGRlc2MgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZW5kLWRlc2MnKSE7XG5cbiAgICBpZiAocy5vdXRjb21lID09PSAnd2luJykge1xuICAgICAgdGhpcy5hdWRpby5wbGF5U3VjY2VzcygpO1xuICAgICAga2lja2VyLnRleHRDb250ZW50ID0gJzcyLUhvdXIgQ3ljbGUgQ29tcGxldGUnO1xuICAgICAgdGl0bGUudGV4dENvbnRlbnQgPSAnQ0lSQ0FESUFOIEhBUk1PTlknO1xuICAgICAgZGVzYy50ZXh0Q29udGVudCA9IGBZb3UgZ3VpZGVkIHRoZSBjb3J0ZXggdGhyb3VnaCBhbGwgNzIgaG91cnMgd2l0aCAke01hdGgucm91bmQocy5sdG0pfSBjb25zb2xpZGF0ZWQgbWVtb3JpZXMgYW5kICR7TWF0aC5yb3VuZChzLmZvY3VzKX0lIGZpbmFsIGZvY3VzLmA7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUNvbGxhcHNlKCk7XG4gICAgICBraWNrZXIudGV4dENvbnRlbnQgPSBgTmV1cmFsIENvbGxhcHNlIGF0ICR7cy5ob3Vycy50b0ZpeGVkKDEpfWhgO1xuICAgICAgdGl0bGUudGV4dENvbnRlbnQgPSAnU1lOQVBUSUMgQ09MTEFQU0UnO1xuICAgICAgZGVzYy50ZXh0Q29udGVudCA9IHMuY29sbGFwc2VSZWFzb24gfHwgJ0V4dHJlbWUgc2xlZXAgZGVwcml2YXRpb24gb3ZlcndoZWxtZWQgdGhlIGNvcnRleC4nO1xuICAgIH1cblxuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdlbmQtc2NvcmUnKSEudGV4dENvbnRlbnQgPSBTdHJpbmcocy5zY29yZSk7XG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2VuZC1ncmFkZScpIS50ZXh0Q29udGVudCA9IHMuZ3JhZGU7XG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2VuZC1sdG0nKSEudGV4dENvbnRlbnQgPSBTdHJpbmcoTWF0aC5yb3VuZChzLmx0bSkpO1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdlbmQtbWcnKSEudGV4dENvbnRlbnQgPSBTdHJpbmcocy5taW5pR2FtZXNDbGVhcmVkKTtcbiAgfVxuXG4gIHByaXZhdGUgc3luY011dGVJY29uKCk6IHZvaWQge1xuICAgIGNvbnN0IG11dGVkID0gdGhpcy5hdWRpby5pc011dGVkKCk7XG4gICAgdGhpcy5tdXRlQnRuLnRleHRDb250ZW50ID0gbXV0ZWQgPyAnTVVURScgOiAnU0ZYJztcbiAgICB0aGlzLm11dGVCdG4uY2xhc3NMaXN0LnRvZ2dsZSgnYWN0aXZlJywgIW11dGVkKTtcbiAgfVxuXG4gIHB1YmxpYyByZW5kZXIoZHQgPSAwKTogdm9pZCB7XG4gICAgY29uc3QgcyA9IHRoaXMuc2ltLnN0YXRlO1xuICAgIGlmICh0aGlzLmJhbm5lckxvY2tUaW1lciA+IDApIHtcbiAgICAgIHRoaXMuYmFubmVyTG9ja1RpbWVyID0gTWF0aC5tYXgoMCwgdGhpcy5iYW5uZXJMb2NrVGltZXIgLSBkdCk7XG4gICAgfVxuXG4gICAgLy8gQ2xvY2sgJiB0aW1lbGluZVxuICAgIGNvbnN0IHRvZCA9IHRoaXMuc2ltLmdldFRpbWVPZkRheSgpO1xuICAgIGNvbnN0IGhoID0gU3RyaW5nKE1hdGguZmxvb3IodG9kLmNsb2NrSG91cikpLnBhZFN0YXJ0KDIsICcwJyk7XG4gICAgY29uc3QgbW0gPSBTdHJpbmcoTWF0aC5mbG9vcigodG9kLmNsb2NrSG91ciAlIDEpICogNjApKS5wYWRTdGFydCgyLCAnMCcpO1xuICAgIHRoaXMuZGF5RWwudGV4dENvbnRlbnQgPSBgREFZICR7dG9kLmRheX0gXHUwMEI3ICR7dG9kLmxhYmVsfWA7XG4gICAgdGhpcy5jbG9ja0VsLnRleHRDb250ZW50ID0gYCR7aGh9OiR7bW19IFx1MDBCNyAke3MuaG91cnMudG9GaXhlZCgxKX0vNzJoYDtcbiAgICB0aGlzLnRpbWVsaW5lRmlsbC5zdHlsZS53aWR0aCA9IGAkeyhzLmhvdXJzIC8gVE9UQUxfQ1lDTEVfSE9VUlMpICogMTAwfSVgO1xuXG4gICAgLy8gRm9jdXMgbWV0ZXJcbiAgICBjb25zdCBmb2N1c0ludCA9IE1hdGgucm91bmQocy5mb2N1cyk7XG4gICAgdGhpcy52YWxGb2N1cy50ZXh0Q29udGVudCA9IGAke2ZvY3VzSW50fSVgO1xuICAgIHRoaXMuYmFyRm9jdXMuc3R5bGUud2lkdGggPSBgJHtmb2N1c0ludH0lYDtcbiAgICB0aGlzLnN1YkZvY3VzLnRleHRDb250ZW50ID0gZm9jdXNJbnQgPj0gNzAgPyAnU2hhcnAgUmVhY3Rpb24nIDogZm9jdXNJbnQgPj0gMzUgPyAnU2x1Z2dpc2gnIDogJ05lYXIgQ29sbGFwc2UhJztcbiAgICB0aGlzLmNhcmRGb2N1cy5jbGFzc0xpc3QudG9nZ2xlKCdkYW5nZXInLCBmb2N1c0ludCA8IDMwKTtcblxuICAgIC8vIFdhc3RlIG1ldGVyXG4gICAgY29uc3Qgd2FzdGVJbnQgPSBNYXRoLnJvdW5kKHMud2FzdGUpO1xuICAgIHRoaXMudmFsV2FzdGUudGV4dENvbnRlbnQgPSBgJHt3YXN0ZUludH0lYDtcbiAgICB0aGlzLmJhcldhc3RlLnN0eWxlLndpZHRoID0gYCR7d2FzdGVJbnR9JWA7XG4gICAgdGhpcy5zdWJXYXN0ZS50ZXh0Q29udGVudCA9XG4gICAgICB3YXN0ZUludCA+PSA3MCA/ICdDUklUSUNBTCBQTEFRVUUhJyA6IHdhc3RlSW50ID49IDQ1ID8gJ0FjY3VtdWxhdGluZycgOiAnQ2xlYXIgQ29ydGV4JztcbiAgICB0aGlzLmNhcmRXYXN0ZS5jbGFzc0xpc3QudG9nZ2xlKCdkYW5nZXInLCB3YXN0ZUludCA+PSA2NSk7XG5cbiAgICAvLyBXYXJuaW5nIHJlZCB2aWduZXR0ZSArIHdhcm5pbmcgcHVsc2VcbiAgICBpZiAocy5zY3JlZW4gPT09ICdwbGF5aW5nJyAmJiBzLndhc3RlID49IDYyKSB7XG4gICAgICBjb25zdCByYXRpbyA9IE1hdGgubWluKDEsIChzLndhc3RlIC0gNjIpIC8gMzQpO1xuICAgICAgdGhpcy5kYW5nZXJWaWduZXR0ZS5zdHlsZS5vcGFjaXR5ID0gU3RyaW5nKDAuMzUgKyByYXRpbyAqIDAuNjUpO1xuICAgICAgaWYgKHMud2FzdGUgPj0gNzAgJiYgIXMubWluaUdhbWVBY3RpdmUpIHtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5V2FybmluZ1B1bHNlKCk7XG4gICAgICB9XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuZGFuZ2VyVmlnbmV0dGUuc3R5bGUub3BhY2l0eSA9ICcwJztcbiAgICB9XG5cbiAgICAvLyBNZW1vcnkgbWV0ZXJcbiAgICB0aGlzLnZhbEx0bS50ZXh0Q29udGVudCA9IGAke01hdGgucm91bmQocy5sdG0pfSBMVE1gO1xuICAgIHRoaXMuYmFyU3RtLnN0eWxlLndpZHRoID0gYCR7TWF0aC5yb3VuZChzLnN0bSl9JWA7XG4gICAgdGhpcy5zdWJTdG0udGV4dENvbnRlbnQgPVxuICAgICAgcy5hbmNob3JSZW1haW5pbmdIID4gMFxuICAgICAgICA/IGBTVE06ICR7TWF0aC5yb3VuZChzLnN0bSl9IChBbmNob3JlZClgXG4gICAgICAgIDogYFNUTSBCdWZmZXI6ICR7TWF0aC5yb3VuZChzLnN0bSl9YDtcblxuICAgIC8vIEZhdGlndWUgbWV0ZXJcbiAgICBjb25zdCBmYXRJbnQgPSBNYXRoLnJvdW5kKHMuZmF0aWd1ZSk7XG4gICAgdGhpcy52YWxGYXRpZ3VlLnRleHRDb250ZW50ID0gYCR7ZmF0SW50fSVgO1xuICAgIHRoaXMuYmFyRmF0aWd1ZS5zdHlsZS53aWR0aCA9IGAke2ZhdEludH0lYDtcbiAgICB0aGlzLnN1YkZhdGlndWUudGV4dENvbnRlbnQgPSBmYXRJbnQgPj0gNzUgPyAnRXhoYXVzdGVkJyA6IGZhdEludCA+PSA0NSA/ICdEcm93c3knIDogJ1Jlc3RlZCc7XG5cbiAgICAvLyBDb250ZXh0dWFsIHN0YXR1cyBiYW5uZXIgKHdoZW4gbm90IGxvY2tlZCBieSByZWNlbnQgdG9hc3QpXG4gICAgaWYgKHRoaXMuYmFubmVyTG9ja1RpbWVyIDw9IDAgJiYgcy5zY3JlZW4gPT09ICdwbGF5aW5nJykge1xuICAgICAgaWYgKHMud2FzdGUgPj0gNjgpIHtcbiAgICAgICAgdGhpcy5zdGF0dXNCYW5uZXIudGV4dENvbnRlbnQgPSAnXHUyNkEwIEhJR0ggQkVUQS1BTVlMT0lEISBTd2l0Y2ggdG8gRGVlcCBTbGVlcCAoMikgb3IgUHVyZ2UgT3ZlcmxvYWQhJztcbiAgICAgICAgdGhpcy5zdGF0dXNCYW5uZXIuY2xhc3NMaXN0LmFkZCgnd2FybmluZycpO1xuICAgICAgfSBlbHNlIGlmIChzLnN0bSA+PSA2MCAmJiBzLm1vZGUgIT09ICdyZW0nKSB7XG4gICAgICAgIHRoaXMuc3RhdHVzQmFubmVyLnRleHRDb250ZW50ID0gJ1Nob3J0LVRlcm0gTWVtb3J5IGZ1bGwgXHUyMDE0IGVudGVyIFJFTSBTbGVlcCAoMykgdG8gY29uc29saWRhdGUgc2NvcmUhJztcbiAgICAgICAgdGhpcy5zdGF0dXNCYW5uZXIuY2xhc3NMaXN0LnJlbW92ZSgnd2FybmluZycpO1xuICAgICAgfSBlbHNlIGlmICh0b2QuaXNOaWdodCAmJiBzLm1vZGUgPT09ICdzdHVkeScpIHtcbiAgICAgICAgdGhpcy5zdGF0dXNCYW5uZXIudGV4dENvbnRlbnQgPSAnTmlnaHQgQ2lyY2FkaWFuIFdpbmRvdzogRGVlcCBTbGVlcCAmIFJFTSBnYWluICsyNSUgYm9udXMgZWZmaWNpZW5jeS4nO1xuICAgICAgICB0aGlzLnN0YXR1c0Jhbm5lci5jbGFzc0xpc3QucmVtb3ZlKCd3YXJuaW5nJyk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLnN0YXR1c0Jhbm5lci50ZXh0Q29udGVudCA9XG4gICAgICAgICAgcy5tb2RlID09PSAnc3R1ZHknXG4gICAgICAgICAgICA/ICdXYWtlZnVsIFN0dWR5IFx1MDBCNyBUYXAgY29ydGljYWwgbm9kZXMgZm9yIGluc3RhbnQgK1NUTSBidXJzdHMnXG4gICAgICAgICAgICA6IHMubW9kZSA9PT0gJ2RlZXAnXG4gICAgICAgICAgICAgID8gJ0RlZXAgU2xlZXAgXHUwMEI3IEJyYWluIGNlbGxzIHNocnVuayBcdTIwMTQgQ1NGIHdhdmVzIGZsdXNoaW5nIG1ldGFib2xpYyB3YXN0ZSdcbiAgICAgICAgICAgICAgOiAnUkVNIFNsZWVwIFx1MDBCNyBDb252ZXJ0aW5nIFNob3J0LVRlcm0gTWVtb3JpZXMgaW50byBwZXJtYW5lbnQgTFRNIHNjb3JlJztcbiAgICAgICAgdGhpcy5zdGF0dXNCYW5uZXIuY2xhc3NMaXN0LnJlbW92ZSgnd2FybmluZycpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIE1hbnVhbCBQdXJnZSBidXR0b24gYXBwZWFycyB3aGVuIHdhc3RlID49IDM4JSBzbyBwbGF5ZXIgY2FuIHByb2FjdGl2ZWx5IHRyaWdnZXIgYSBtaW5pLWdhbWVcbiAgICB0aGlzLnB1cmdlQnRuLnN0eWxlLmRpc3BsYXkgPVxuICAgICAgcy5zY3JlZW4gPT09ICdwbGF5aW5nJyAmJiAhcy5taW5pR2FtZUFjdGl2ZSAmJiBzLndhc3RlID49IDM4ID8gJ2lubGluZS1mbGV4JyA6ICdub25lJztcblxuICAgIC8vIE1vZGUgJiBTcGVlZCBhY3RpdmUgc3RhdGVzXG4gICAgdGhpcy5tb2RlQnV0dG9ucy5mb3JFYWNoKChidG4pID0+IHtcbiAgICAgIGJ0bi5jbGFzc0xpc3QudG9nZ2xlKCdhY3RpdmUnLCBidG4uZGF0YXNldC5tb2RlID09PSBzLm1vZGUpO1xuICAgIH0pO1xuICAgIHRoaXMucGF1c2VCdG4uY2xhc3NMaXN0LnRvZ2dsZSgnYWN0aXZlJywgcy5zcGVlZCA9PT0gMCk7XG4gICAgdGhpcy5wYXVzZUJ0bi50ZXh0Q29udGVudCA9IHMuc3BlZWQgPT09IDAgPyAnXHUyNUI2JyA6ICdcdTIzRjgnO1xuICAgIHRoaXMuc3BlZWRCdXR0b25zLmZvckVhY2goKGJ0bikgPT4ge1xuICAgICAgYnRuLmNsYXNzTGlzdC50b2dnbGUoJ2FjdGl2ZScsIE51bWJlcihidG4uZGF0YXNldC5zcGVlZCkgPT09IHMuc3BlZWQpO1xuICAgIH0pO1xuXG4gICAgLy8gVG9vbHNcbiAgICB0aGlzLmNhZmZlaW5lQ291bnQudGV4dENvbnRlbnQgPSBTdHJpbmcocy5jYWZmZWluZUNoYXJnZXMpO1xuICAgIHRoaXMuY2FmZmVpbmVCdG4uY2xhc3NMaXN0LnRvZ2dsZSgnYWN0aXZlJywgcy5jYWZmZWluZVJlbWFpbmluZ0ggPiAwKTtcbiAgICB0aGlzLmNhZmZlaW5lQnRuLmRpc2FibGVkID0gcy5jYWZmZWluZUNoYXJnZXMgPD0gMCAmJiBzLmNhZmZlaW5lUmVtYWluaW5nSCA8PSAwO1xuICAgIHRoaXMuY2FmZmVpbmVEZXNjLnRleHRDb250ZW50ID1cbiAgICAgIHMuY2FmZmVpbmVSZW1haW5pbmdIID4gMCA/IGBBY3RpdmUgJHtzLmNhZmZlaW5lUmVtYWluaW5nSC50b0ZpeGVkKDEpfWhgIDogJytGb2N1cyBcdTAwQjcgRGVsYXlzIFNsZWVwJztcblxuICAgIHRoaXMuYW5jaG9yQ291bnQudGV4dENvbnRlbnQgPSBTdHJpbmcocy5hbmNob3JDaGFyZ2VzKTtcbiAgICB0aGlzLmFuY2hvckJ0bi5jbGFzc0xpc3QudG9nZ2xlKCdhY3RpdmUnLCBzLmFuY2hvclJlbWFpbmluZ0ggPiAwKTtcbiAgICB0aGlzLmFuY2hvckJ0bi5kaXNhYmxlZCA9IHMuYW5jaG9yQ2hhcmdlcyA8PSAwICYmIHMuYW5jaG9yUmVtYWluaW5nSCA8PSAwO1xuICAgIHRoaXMuYW5jaG9yRGVzYy50ZXh0Q29udGVudCA9XG4gICAgICBzLmFuY2hvclJlbWFpbmluZ0ggPiAwID8gYFNoaWVsZCAke3MuYW5jaG9yUmVtYWluaW5nSC50b0ZpeGVkKDEpfWhgIDogJ1Byb3RlY3RzIFNUTSBcdTAwQjcgK1JFTSc7XG4gIH1cbn1cbiIsICJpbXBvcnQgUGhhc2VyIGZyb20gJ3BoYXNlcic7XG5pbXBvcnQgeyBDaXJjYWRpYW5TaW0sIE5PREVfQ09OTkVDVElPTlMgfSBmcm9tICcuLi9zaW11bGF0aW9uJztcbmltcG9ydCB7IE5ldXJhbEF1ZGlvIH0gZnJvbSAnLi4vYXVkaW8nO1xuaW1wb3J0IHsgdHlwZSBCcmFpbk5vZGVTdGF0ZSB9IGZyb20gJy4uL3R5cGVzJztcblxuaW50ZXJmYWNlIE5vZGVWaXN1YWwge1xuICBpZDogc3RyaW5nO1xuICBjb250YWluZXI6IFBoYXNlci5HYW1lT2JqZWN0cy5Db250YWluZXI7XG4gIHNvbWE6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcmluZzogUGhhc2VyLkdhbWVPYmplY3RzLkFyYztcbiAgZW5ncmFtOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHBsYXF1ZXM6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZVtdO1xuICBsYWJlbDogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIGhpdFpvbmU6IFBoYXNlci5HYW1lT2JqZWN0cy5ab25lO1xufVxuXG5pbnRlcmZhY2UgQ3NmV2F2ZU9yYiB7XG4gIHNwcml0ZTogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBzcGVlZDogbnVtYmVyO1xuICBiYXNlWTogbnVtYmVyO1xuICBhbXA6IG51bWJlcjtcbiAgcGhhc2U6IG51bWJlcjtcbn1cblxuZXhwb3J0IGNsYXNzIENvcnRleFNjZW5lIGV4dGVuZHMgUGhhc2VyLlNjZW5lIHtcbiAgcHJpdmF0ZSBzaW0hOiBDaXJjYWRpYW5TaW07XG4gIHByaXZhdGUgYXVkaW8hOiBOZXVyYWxBdWRpbztcbiAgcHJpdmF0ZSBvbk5vZGVGZWVkYmFjaz86IChtc2c6IHN0cmluZykgPT4gdm9pZDtcbiAgcHJpdmF0ZSBvblNpbVRpY2s/OiAoZHQ6IG51bWJlcikgPT4gdm9pZDtcblxuICBwcml2YXRlIGJnSW1hZ2UhOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHByaXZhdGUgZ3JpZEdmeCE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBheG9uR2Z4ITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIG5vZGVWaXN1YWxzOiBOb2RlVmlzdWFsW10gPSBbXTtcbiAgcHJpdmF0ZSBjc2ZPcmJzOiBDc2ZXYXZlT3JiW10gPSBbXTtcbiAgcHJpdmF0ZSBlbGFwc2VkID0gMDtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICBzdXBlcih7IGtleTogJ0NvcnRleFNjZW5lJyB9KTtcbiAgfVxuXG4gIHB1YmxpYyBiaW5kU3lzdGVtcyhcbiAgICBzaW06IENpcmNhZGlhblNpbSxcbiAgICBhdWRpbzogTmV1cmFsQXVkaW8sXG4gICAgb25TaW1UaWNrOiAoZHQ6IG51bWJlcikgPT4gdm9pZCxcbiAgICBvbk5vZGVGZWVkYmFjazogKG1zZzogc3RyaW5nKSA9PiB2b2lkXG4gICk6IHZvaWQge1xuICAgIHRoaXMuc2ltID0gc2ltO1xuICAgIHRoaXMuYXVkaW8gPSBhdWRpbztcbiAgICB0aGlzLm9uU2ltVGljayA9IG9uU2ltVGljaztcbiAgICB0aGlzLm9uTm9kZUZlZWRiYWNrID0gb25Ob2RlRmVlZGJhY2s7XG4gIH1cblxuICBwdWJsaWMgcHJlbG9hZCgpOiB2b2lkIHtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2NvcnRleF9iZycsICdhc3NldHMvYmFja2dyb3VuZHMvY29ydGV4X2JnLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnbmV1cm9uX25vZGUnLCAnYXNzZXRzL3Nwcml0ZXMvbmV1cm9uX25vZGUucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdwbGFxdWVfY2x1bXAnLCAnYXNzZXRzL3Nwcml0ZXMvcGxhcXVlX2NsdW1wLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnY3NmX29yYicsICdhc3NldHMvc3ByaXRlcy9jc2Zfb3JiLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnbWVtb3J5X2VuZ3JhbScsICdhc3NldHMvc3ByaXRlcy9tZW1vcnlfZW5ncmFtLnBuZycpO1xuICB9XG5cbiAgcHVibGljIGNyZWF0ZSgpOiB2b2lkIHtcbiAgICB0aGlzLm5vZGVWaXN1YWxzID0gW107XG4gICAgdGhpcy5jc2ZPcmJzID0gW107XG4gICAgdGhpcy5lbGFwc2VkID0gMDtcblxuICAgIC8vIEZ1bGwtYmxlZWQgbWlkbmlnaHQgbmV1cmFsIGJhY2tkcm9wXG4gICAgdGhpcy5iZ0ltYWdlID0gdGhpcy5hZGQuaW1hZ2UoMCwgMCwgJ2NvcnRleF9iZycpLnNldE9yaWdpbigwLjUsIDAuNSkuc2V0RGVwdGgoMCk7XG5cbiAgICAvLyBCYWNrZ3JvdW5kIGNvcnRpY2FsIGdyaWQgJiB3YXJuaW5nLXJlZCBkYW5nZXIgZ3JpZCBsYXllclxuICAgIHRoaXMuZ3JpZEdmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoMSk7XG5cbiAgICAvLyBBeG9uYWwgY29ubmVjdGlvbnMgYW5kIHRyYXZlbGxpbmcgbmV1cmFsIHB1bHNlc1xuICAgIHRoaXMuYXhvbkdmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoMik7XG5cbiAgICAvLyBDZXJlYnJvc3BpbmFsIGZsdWlkIHdhdmUgb3JicyAodmlzaWJsZSAmIHN1cmdpbmcgZHVyaW5nIERlZXAgU2xlZXApXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCAxNDsgaSsrKSB7XG4gICAgICBjb25zdCBzcHJpdGUgPSB0aGlzLmFkZFxuICAgICAgICAuaW1hZ2UoMCwgMCwgJ2NzZl9vcmInKVxuICAgICAgICAuc2V0RGVwdGgoMylcbiAgICAgICAgLnNldEFscGhhKDApXG4gICAgICAgIC5zZXRCbGVuZE1vZGUoUGhhc2VyLkJsZW5kTW9kZXMuQUREKTtcbiAgICAgIHRoaXMuY3NmT3Jicy5wdXNoKHtcbiAgICAgICAgc3ByaXRlLFxuICAgICAgICBzcGVlZDogODUgKyAoaSAlIDUpICogMjgsXG4gICAgICAgIGJhc2VZOiAwLjE2ICsgKChpICogMC4xMykgJSAwLjY4KSxcbiAgICAgICAgYW1wOiAxOCArIChpICUgNCkgKiAxMCxcbiAgICAgICAgcGhhc2U6IGkgKiAwLjksXG4gICAgICB9KTtcbiAgICB9XG5cbiAgICAvLyBDcmVhdGUgdGhlIDcgaW50ZXJhY3RpdmUgY29ydGljYWwgbm9kZXNcbiAgICBjb25zdCBub2RlcyA9IHRoaXMuc2ltLnN0YXRlLm5vZGVzO1xuICAgIGZvciAoY29uc3Qgbm9kZSBvZiBub2Rlcykge1xuICAgICAgY29uc3QgY29udGFpbmVyID0gdGhpcy5hZGQuY29udGFpbmVyKDAsIDApLnNldERlcHRoKDUpO1xuXG4gICAgICBjb25zdCByaW5nID0gdGhpcy5hZGRcbiAgICAgICAgLmNpcmNsZSgwLCAwLCA0OCwgMHg0ZGU4ZmYsIDAuMDgpXG4gICAgICAgIC5zZXRTdHJva2VTdHlsZSgyLCAweDRkZThmZiwgMC40NSk7XG5cbiAgICAgIGNvbnN0IHNvbWEgPSB0aGlzLmFkZC5pbWFnZSgwLCAwLCAnbmV1cm9uX25vZGUnKS5zZXRTY2FsZSgwLjM2KTtcblxuICAgICAgLy8gT3JiaXRpbmcgbWVtb3J5IGVuZ3JhbSBjcnlzdGFsXG4gICAgICBjb25zdCBlbmdyYW0gPSB0aGlzLmFkZFxuICAgICAgICAuaW1hZ2UoMzQsIC0yNiwgJ21lbW9yeV9lbmdyYW0nKVxuICAgICAgICAuc2V0U2NhbGUoMC4xNClcbiAgICAgICAgLnNldEFscGhhKDApO1xuXG4gICAgICAvLyBVcCB0byAzIGJldGEtYW15bG9pZCBwbGFxdWUgY2x1bXBzIGFyb3VuZCB0aGUgc29tYVxuICAgICAgY29uc3QgcGxhcXVlczogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlW10gPSBbXTtcbiAgICAgIGNvbnN0IG9mZnNldHM6IEFycmF5PFtudW1iZXIsIG51bWJlciwgbnVtYmVyXT4gPSBbXG4gICAgICAgIFstMjgsIC0yMiwgMC4xNV0sXG4gICAgICAgIFszMCwgMTgsIDAuMTddLFxuICAgICAgICBbLTE4LCAzMCwgMC4xNF0sXG4gICAgICBdO1xuICAgICAgZm9yIChjb25zdCBbb3gsIG95LCBzY10gb2Ygb2Zmc2V0cykge1xuICAgICAgICBjb25zdCBwID0gdGhpcy5hZGQuaW1hZ2Uob3gsIG95LCAncGxhcXVlX2NsdW1wJykuc2V0U2NhbGUoc2MpLnNldEFscGhhKDApO1xuICAgICAgICBwbGFxdWVzLnB1c2gocCk7XG4gICAgICB9XG5cbiAgICAgIGNvbnN0IGxhYmVsID0gdGhpcy5hZGRcbiAgICAgICAgLnRleHQoMCwgNTIsIG5vZGUubmFtZSwge1xuICAgICAgICAgIGZvbnRGYW1pbHk6ICdDaGFrcmFQZXRjaCwgc2Fucy1zZXJpZicsXG4gICAgICAgICAgZm9udFNpemU6ICcxM3B4JyxcbiAgICAgICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgICAgICBjb2xvcjogJyNjY2VlZmYnLFxuICAgICAgICAgIHN0cm9rZTogJyMwNDBjMWUnLFxuICAgICAgICAgIHN0cm9rZVRoaWNrbmVzczogNCxcbiAgICAgICAgfSlcbiAgICAgICAgLnNldE9yaWdpbigwLjUsIDApO1xuXG4gICAgICBjb25zdCBoaXRab25lID0gdGhpcy5hZGRcbiAgICAgICAgLnpvbmUoMCwgMCwgMTA0LCAxMDQpXG4gICAgICAgIC5zZXRJbnRlcmFjdGl2ZSh7IHVzZUhhbmRDdXJzb3I6IHRydWUgfSk7XG5cbiAgICAgIGhpdFpvbmUub24oJ3BvaW50ZXJkb3duJywgKCkgPT4gdGhpcy5oYW5kbGVOb2RlVGFwKG5vZGUsIGNvbnRhaW5lcikpO1xuICAgICAgaGl0Wm9uZS5vbigncG9pbnRlcm92ZXInLCAoKSA9PiByaW5nLnNldFN0cm9rZVN0eWxlKDMsIDB4OWNlZWZmLCAwLjkpKTtcbiAgICAgIGhpdFpvbmUub24oJ3BvaW50ZXJvdXQnLCAoKSA9PiByaW5nLnNldFN0cm9rZVN0eWxlKDIsIDB4NGRlOGZmLCAwLjQ1KSk7XG5cbiAgICAgIGNvbnRhaW5lci5hZGQoW3JpbmcsIHNvbWEsIC4uLnBsYXF1ZXMsIGVuZ3JhbSwgbGFiZWwsIGhpdFpvbmVdKTtcbiAgICAgIHRoaXMubm9kZVZpc3VhbHMucHVzaCh7XG4gICAgICAgIGlkOiBub2RlLmlkLFxuICAgICAgICBjb250YWluZXIsXG4gICAgICAgIHNvbWEsXG4gICAgICAgIHJpbmcsXG4gICAgICAgIGVuZ3JhbSxcbiAgICAgICAgcGxhcXVlcyxcbiAgICAgICAgbGFiZWwsXG4gICAgICAgIGhpdFpvbmUsXG4gICAgICB9KTtcbiAgICB9XG5cbiAgICB0aGlzLmxheW91dCh0aGlzLnNjYWxlLndpZHRoLCB0aGlzLnNjYWxlLmhlaWdodCk7XG5cbiAgICB0aGlzLnNjYWxlLm9mZigncmVzaXplJywgdGhpcy5oYW5kbGVSZXNpemUsIHRoaXMpO1xuICAgIHRoaXMuc2NhbGUub24oJ3Jlc2l6ZScsIHRoaXMuaGFuZGxlUmVzaXplLCB0aGlzKTtcblxuICAgIHRoaXMuZXZlbnRzLm9uY2UoUGhhc2VyLlNjZW5lcy5FdmVudHMuU0hVVERPV04sICgpID0+IHtcbiAgICAgIHRoaXMuc2NhbGUub2ZmKCdyZXNpemUnLCB0aGlzLmhhbmRsZVJlc2l6ZSwgdGhpcyk7XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIGhhbmRsZVJlc2l6ZShnYW1lU2l6ZTogUGhhc2VyLlN0cnVjdHMuU2l6ZSk6IHZvaWQge1xuICAgIGlmICghdGhpcy5zY2VuZS5pc0FjdGl2ZSgpKSByZXR1cm47XG4gICAgdGhpcy5sYXlvdXQoZ2FtZVNpemUud2lkdGgsIGdhbWVTaXplLmhlaWdodCk7XG4gIH1cblxuICBwcml2YXRlIGxheW91dCh3aWR0aDogbnVtYmVyLCBoZWlnaHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGlmICghdGhpcy5iZ0ltYWdlKSByZXR1cm47XG4gICAgY29uc3QgY3ggPSB3aWR0aCAqIDAuNTtcbiAgICBjb25zdCBjeSA9IGhlaWdodCAqIDAuNTtcblxuICAgIC8vIENvdmVyIHZpZXdwb3J0IHdpdGggY29ydGV4X2JnICgyMDQ4eDEwMjQpXG4gICAgY29uc3Qgc2NhbGVYID0gd2lkdGggLyAyMDQ4O1xuICAgIGNvbnN0IHNjYWxlWSA9IGhlaWdodCAvIDEwMjQ7XG4gICAgY29uc3QgY292ZXJTY2FsZSA9IE1hdGgubWF4KHNjYWxlWCwgc2NhbGVZKSAqIDEuMDQ7XG4gICAgdGhpcy5iZ0ltYWdlLnNldFBvc2l0aW9uKGN4LCBjeSkuc2V0U2NhbGUoY292ZXJTY2FsZSk7XG5cbiAgICAvLyBTYWZlIGNlbnRyYWwgY29ydGV4IHBsYXlmaWVsZCBhdm9pZGluZyB0b3AgSFVEIGFuZCBib3R0b20gY29udHJvbCBkb2NrXG4gICAgY29uc3QgdG9wU2FmZSA9IE1hdGgubWluKDEzOCwgaGVpZ2h0ICogMC4yMSk7XG4gICAgY29uc3QgYm90U2FmZSA9IE1hdGgubWluKDEwOCwgaGVpZ2h0ICogMC4xNyk7XG4gICAgY29uc3Qgc2lkZVNhZmUgPSBNYXRoLm1heCgzOCwgd2lkdGggKiAwLjA2KTtcbiAgICBjb25zdCB1c2FibGVXID0gTWF0aC5tYXgoMjIwLCB3aWR0aCAtIHNpZGVTYWZlICogMik7XG4gICAgY29uc3QgdXNhYmxlSCA9IE1hdGgubWF4KDE4MCwgaGVpZ2h0IC0gdG9wU2FmZSAtIGJvdFNhZmUpO1xuXG4gICAgY29uc3Qgbm9kZVNjYWxlRmFjdG9yID0gUGhhc2VyLk1hdGguQ2xhbXAoTWF0aC5taW4od2lkdGgsIGhlaWdodCkgLyA3MjAsIDAuNjgsIDEuMTUpO1xuXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCB0aGlzLm5vZGVWaXN1YWxzLmxlbmd0aDsgaSsrKSB7XG4gICAgICBjb25zdCBudiA9IHRoaXMubm9kZVZpc3VhbHNbaV07XG4gICAgICBjb25zdCBub2RlID0gdGhpcy5zaW0uc3RhdGUubm9kZXNbaV07XG4gICAgICBjb25zdCBweCA9IHNpZGVTYWZlICsgbm9kZS5ueCAqIHVzYWJsZVc7XG4gICAgICBjb25zdCBweSA9IHRvcFNhZmUgKyBub2RlLm55ICogdXNhYmxlSDtcbiAgICAgIG52LmNvbnRhaW5lci5zZXRQb3NpdGlvbihweCwgcHkpO1xuICAgICAgbnYuY29udGFpbmVyLnNldFNjYWxlKG5vZGVTY2FsZUZhY3Rvcik7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBoYW5kbGVOb2RlVGFwKG5vZGU6IEJyYWluTm9kZVN0YXRlLCBjb250YWluZXI6IFBoYXNlci5HYW1lT2JqZWN0cy5Db250YWluZXIpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgY29uc3QgcmVzID0gdGhpcy5zaW0uaW50ZXJhY3ROb2RlKG5vZGUuaWQpO1xuICAgIGlmICghcmVzKSByZXR1cm47XG5cbiAgICBpZiAocmVzLmVmZmVjdCA9PT0gJ3N0dWR5JykgdGhpcy5hdWRpby5wbGF5U3R1ZHlTcGFyaygpO1xuICAgIGVsc2UgaWYgKHJlcy5lZmZlY3QgPT09ICdkZWVwJykgdGhpcy5hdWRpby5wbGF5Rmx1c2hXaG9vc2goKTtcbiAgICBlbHNlIHRoaXMuYXVkaW8ucGxheVJlbUNoaW1lKCk7XG5cbiAgICAvLyBQb3AgYW5pbWF0aW9uIG9uIG5vZGVcbiAgICB0aGlzLnR3ZWVucy5hZGQoe1xuICAgICAgdGFyZ2V0czogY29udGFpbmVyLFxuICAgICAgc2NhbGVYOiBjb250YWluZXIuc2NhbGVYICogMS4xMixcbiAgICAgIHNjYWxlWTogY29udGFpbmVyLnNjYWxlWSAqIDEuMTIsXG4gICAgICBkdXJhdGlvbjogOTAsXG4gICAgICB5b3lvOiB0cnVlLFxuICAgICAgZWFzZTogJ1NpbmUuZWFzZU91dCcsXG4gICAgfSk7XG5cbiAgICAvLyBGbG9hdGluZyBmZWVkYmFjayB0ZXh0XG4gICAgY29uc3QgcG9wID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KGNvbnRhaW5lci54LCBjb250YWluZXIueSAtIDI2LCByZXMubGFiZWwsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ0NoYWtyYVBldGNoLCBzYW5zLXNlcmlmJyxcbiAgICAgICAgZm9udFNpemU6ICcxNnB4JyxcbiAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICAgIGNvbG9yOiByZXMuY29sb3IsXG4gICAgICAgIHN0cm9rZTogJyMwNDBjMWUnLFxuICAgICAgICBzdHJva2VUaGlja25lc3M6IDQsXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUpXG4gICAgICAuc2V0RGVwdGgoMjApO1xuXG4gICAgdGhpcy50d2VlbnMuYWRkKHtcbiAgICAgIHRhcmdldHM6IHBvcCxcbiAgICAgIHk6IHBvcC55IC0gNDQsXG4gICAgICBhbHBoYTogMCxcbiAgICAgIGR1cmF0aW9uOiA4NTAsXG4gICAgICBlYXNlOiAnQ3ViaWMuZWFzZU91dCcsXG4gICAgICBvbkNvbXBsZXRlOiAoKSA9PiBwb3AuZGVzdHJveSgpLFxuICAgIH0pO1xuXG4gICAgaWYgKHRoaXMub25Ob2RlRmVlZGJhY2spIHtcbiAgICAgIHRoaXMub25Ob2RlRmVlZGJhY2soYCR7bm9kZS5uYW1lfTogJHtyZXMubGFiZWx9YCk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHVwZGF0ZShfdGltZTogbnVtYmVyLCBkZWx0YTogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgZHQgPSBNYXRoLm1pbihkZWx0YSAvIDEwMDAsIDAuMSk7XG4gICAgdGhpcy5lbGFwc2VkICs9IGR0O1xuXG4gICAgaWYgKHRoaXMub25TaW1UaWNrKSB7XG4gICAgICB0aGlzLm9uU2ltVGljayhkdCk7XG4gICAgfVxuXG4gICAgdGhpcy5yZW5kZXJWaXN1YWxzKGR0KTtcbiAgfVxuXG4gIC8qKiBDYWxsZWQgYnkgd2luZG93LmdhbWUuc2ltKCkgb3IgdXBkYXRlKCkgdG8ga2VlcCB2aXN1YWwgbGF5ZXIgc3luY2hyb25pemVkICovXG4gIHB1YmxpYyByZW5kZXJWaXN1YWxzKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMuZ3JpZEdmeCB8fCAhdGhpcy5heG9uR2Z4IHx8ICF0aGlzLnNpbSkgcmV0dXJuO1xuICAgIGNvbnN0IHMgPSB0aGlzLnNpbS5zdGF0ZTtcbiAgICBjb25zdCB3ID0gdGhpcy5zY2FsZS53aWR0aDtcbiAgICBjb25zdCBoID0gdGhpcy5zY2FsZS5oZWlnaHQ7XG5cbiAgICAvLyAxLiBCYWNrZ3JvdW5kIG1vb2QgJiBkYW5nZXItcmVkIHdhcm5pbmcgZ3JpZFxuICAgIGNvbnN0IHdhc3RlRGFuZ2VyID0gUGhhc2VyLk1hdGguQ2xhbXAoKHMud2FzdGUgLSA1OCkgLyAzNiwgMCwgMSk7XG4gICAgY29uc3QgcmVkUHVsc2UgPSAwLjU1ICsgMC40NSAqIE1hdGguc2luKHRoaXMuZWxhcHNlZCAqIDUuMik7XG5cbiAgICBpZiAod2FzdGVEYW5nZXIgPiAwLjA1KSB7XG4gICAgICBjb25zdCByID0gTWF0aC5yb3VuZChQaGFzZXIuTWF0aC5MaW5lYXIoMTk1LCAyNTUsIHdhc3RlRGFuZ2VyKSk7XG4gICAgICBjb25zdCBnID0gTWF0aC5yb3VuZChQaGFzZXIuTWF0aC5MaW5lYXIoMjI1LCA5Miwgd2FzdGVEYW5nZXIgKiByZWRQdWxzZSkpO1xuICAgICAgY29uc3QgYiA9IE1hdGgucm91bmQoUGhhc2VyLk1hdGguTGluZWFyKDI1NSwgMTA1LCB3YXN0ZURhbmdlciAqIHJlZFB1bHNlKSk7XG4gICAgICB0aGlzLmJnSW1hZ2Uuc2V0VGludChQaGFzZXIuRGlzcGxheS5Db2xvci5HZXRDb2xvcihyLCBnLCBiKSk7XG4gICAgfSBlbHNlIGlmIChzLm1vZGUgPT09ICdkZWVwJyAmJiBzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnKSB7XG4gICAgICB0aGlzLmJnSW1hZ2Uuc2V0VGludCgweDllZWVmZik7XG4gICAgfSBlbHNlIGlmIChzLm1vZGUgPT09ICdyZW0nICYmIHMuc2NyZWVuID09PSAncGxheWluZycpIHtcbiAgICAgIHRoaXMuYmdJbWFnZS5zZXRUaW50KDB4ZDdjNGZmKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5iZ0ltYWdlLmNsZWFyVGludCgpO1xuICAgIH1cblxuICAgIC8vIERyYXcgdG9wLWRvd24gbmV1cmFsIGNvb3JkaW5hdGUgZ3JpZCAoZ2xvd3MgaW50ZW5zZSB3YXJuaW5nIHJlZCB3aGVuIHdhc3RlIGlzIGhpZ2ghKVxuICAgIHRoaXMuZ3JpZEdmeC5jbGVhcigpO1xuICAgIGNvbnN0IGNlbGwgPSBNYXRoLm1heCg0NCwgTWF0aC5yb3VuZChNYXRoLm1pbih3LCBoKSAvIDExKSk7XG4gICAgY29uc3QgZ3JpZENvbG9yID0gd2FzdGVEYW5nZXIgPiAwLjEyID8gMHhmZjJiNGYgOiBzLm1vZGUgPT09ICdkZWVwJyA/IDB4MzhlOGZmIDogcy5tb2RlID09PSAncmVtJyA/IDB4Yjc4YmZhIDogMHgyNjg4Yzk7XG4gICAgY29uc3QgZ3JpZEFscGhhID1cbiAgICAgIHdhc3RlRGFuZ2VyID4gMC4xMlxuICAgICAgICA/IDAuMTIgKyB3YXN0ZURhbmdlciAqIDAuMzQgKiByZWRQdWxzZVxuICAgICAgICA6IDAuMDkgKyAwLjA0ICogTWF0aC5zaW4odGhpcy5lbGFwc2VkICogMS40KTtcblxuICAgIHRoaXMuZ3JpZEdmeC5saW5lU3R5bGUod2FzdGVEYW5nZXIgPiAwLjI1ID8gMS41IDogMSwgZ3JpZENvbG9yLCBncmlkQWxwaGEpO1xuICAgIGZvciAobGV0IHggPSAodGhpcy5lbGFwc2VkICogNikgJSBjZWxsOyB4IDwgdzsgeCArPSBjZWxsKSB7XG4gICAgICB0aGlzLmdyaWRHZnguYmVnaW5QYXRoKCk7XG4gICAgICB0aGlzLmdyaWRHZngubW92ZVRvKHgsIDApO1xuICAgICAgdGhpcy5ncmlkR2Z4LmxpbmVUbyh4LCBoKTtcbiAgICAgIHRoaXMuZ3JpZEdmeC5zdHJva2VQYXRoKCk7XG4gICAgfVxuICAgIGZvciAobGV0IHkgPSAodGhpcy5lbGFwc2VkICogNCkgJSBjZWxsOyB5IDwgaDsgeSArPSBjZWxsKSB7XG4gICAgICB0aGlzLmdyaWRHZnguYmVnaW5QYXRoKCk7XG4gICAgICB0aGlzLmdyaWRHZngubW92ZVRvKDAsIHkpO1xuICAgICAgdGhpcy5ncmlkR2Z4LmxpbmVUbyh3LCB5KTtcbiAgICAgIHRoaXMuZ3JpZEdmeC5zdHJva2VQYXRoKCk7XG4gICAgfVxuXG4gICAgLy8gU3VidGxlIHdhcm5pbmcgcmVkIHdhc2ggYWNyb3NzIHRoZSBncmlkIHdoZW4gd2FzdGUgPj0gNjglXG4gICAgaWYgKHdhc3RlRGFuZ2VyID4gMC4yMikge1xuICAgICAgdGhpcy5ncmlkR2Z4LmZpbGxTdHlsZSgweGZmMWU0Miwgd2FzdGVEYW5nZXIgKiAwLjE2ICogcmVkUHVsc2UpO1xuICAgICAgdGhpcy5ncmlkR2Z4LmZpbGxSZWN0KDAsIDAsIHcsIGgpO1xuICAgIH1cblxuICAgIC8vIDIuIEF4b25hbCBwYXRod2F5cyAmIGFuaW1hdGVkIHNpZ25hbCBwdWxzZXMgYmV0d2VlbiB0aGUgNyBicmFpbiBub2Rlc1xuICAgIHRoaXMuYXhvbkdmeC5jbGVhcigpO1xuICAgIGNvbnN0IG1vZGVDb2xvciA9XG4gICAgICB3YXN0ZURhbmdlciA+IDAuNDVcbiAgICAgICAgPyAweGZmNGQ2ZFxuICAgICAgICA6IHMubW9kZSA9PT0gJ3N0dWR5J1xuICAgICAgICAgID8gMHhmYmJmMjRcbiAgICAgICAgICA6IHMubW9kZSA9PT0gJ2RlZXAnXG4gICAgICAgICAgICA/IDB4NGRlOGZmXG4gICAgICAgICAgICA6IDB4YzA4NGZjO1xuXG4gICAgZm9yIChsZXQgYyA9IDA7IGMgPCBOT0RFX0NPTk5FQ1RJT05TLmxlbmd0aDsgYysrKSB7XG4gICAgICBjb25zdCBbYUlkeCwgYklkeF0gPSBOT0RFX0NPTk5FQ1RJT05TW2NdO1xuICAgICAgY29uc3QgYSA9IHRoaXMubm9kZVZpc3VhbHNbYUlkeF0/LmNvbnRhaW5lcjtcbiAgICAgIGNvbnN0IGIgPSB0aGlzLm5vZGVWaXN1YWxzW2JJZHhdPy5jb250YWluZXI7XG4gICAgICBpZiAoIWEgfHwgIWIpIGNvbnRpbnVlO1xuXG4gICAgICB0aGlzLmF4b25HZngubGluZVN0eWxlKDIuNSwgbW9kZUNvbG9yLCAwLjI4KTtcbiAgICAgIHRoaXMuYXhvbkdmeC5iZWdpblBhdGgoKTtcbiAgICAgIHRoaXMuYXhvbkdmeC5tb3ZlVG8oYS54LCBhLnkpO1xuICAgICAgdGhpcy5heG9uR2Z4LmxpbmVUbyhiLngsIGIueSk7XG4gICAgICB0aGlzLmF4b25HZnguc3Ryb2tlUGF0aCgpO1xuXG4gICAgICAvLyBUcmF2ZWxsaW5nIHN5bmFwdGljIGltcHVsc2UgLyBDU0Ygc3RyZWFtIGRvdFxuICAgICAgY29uc3Qgc3BlZWRNdWx0ID0gcy5tb2RlID09PSAnc3R1ZHknID8gMC41NSA6IHMubW9kZSA9PT0gJ2RlZXAnID8gMC44NSA6IDAuNDU7XG4gICAgICBjb25zdCB0ID0gKHRoaXMuZWxhcHNlZCAqIHNwZWVkTXVsdCArIGMgKiAwLjI3KSAlIDE7XG4gICAgICBjb25zdCBweCA9IFBoYXNlci5NYXRoLkxpbmVhcihhLngsIGIueCwgdCk7XG4gICAgICBjb25zdCBweSA9IFBoYXNlci5NYXRoLkxpbmVhcihhLnksIGIueSwgdCk7XG4gICAgICB0aGlzLmF4b25HZnguZmlsbFN0eWxlKG1vZGVDb2xvciwgMC44NSk7XG4gICAgICB0aGlzLmF4b25HZnguZmlsbENpcmNsZShweCwgcHksIHMubW9kZSA9PT0gJ2RlZXAnID8gNC41IDogMy41KTtcbiAgICB9XG5cbiAgICAvLyAzLiBDZXJlYnJvc3BpbmFsIGZsdWlkIHdhdmVzIHN3ZWVwaW5nIGFjcm9zcyB0aGUgY29ydGV4IGR1cmluZyBEZWVwIFNsZWVwXG4gICAgY29uc3QgY3NmQWxwaGFUYXJnZXQgPSBzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnICYmIHMubW9kZSA9PT0gJ2RlZXAnID8gMC41MiA6IDAuMDtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IHRoaXMuY3NmT3Jicy5sZW5ndGg7IGkrKykge1xuICAgICAgY29uc3Qgb3JiID0gdGhpcy5jc2ZPcmJzW2ldO1xuICAgICAgb3JiLnNwcml0ZS5hbHBoYSA9IFBoYXNlci5NYXRoLkxpbmVhcihvcmIuc3ByaXRlLmFscGhhLCBjc2ZBbHBoYVRhcmdldCwgTWF0aC5taW4oMSwgZHQgKiAzKSk7XG4gICAgICBpZiAob3JiLnNwcml0ZS5hbHBoYSA+IDAuMDEpIHtcbiAgICAgICAgY29uc3QgeCA9ICgodGhpcy5lbGFwc2VkICogb3JiLnNwZWVkICsgaSAqIDE3MCkgJSAodyArIDE4MCkpIC0gOTA7XG4gICAgICAgIGNvbnN0IHkgPSBvcmIuYmFzZVkgKiBoICsgTWF0aC5zaW4odGhpcy5lbGFwc2VkICogMi4xICsgb3JiLnBoYXNlKSAqIG9yYi5hbXA7XG4gICAgICAgIG9yYi5zcHJpdGUuc2V0UG9zaXRpb24oeCwgeSk7XG4gICAgICAgIGNvbnN0IHNjID0gMC4yMiArIDAuMDggKiBNYXRoLnNpbih0aGlzLmVsYXBzZWQgKiAyLjggKyBvcmIucGhhc2UpO1xuICAgICAgICBvcmIuc3ByaXRlLnNldFNjYWxlKHNjKTtcbiAgICAgICAgb3JiLnNwcml0ZS5yb3RhdGlvbiArPSBkdCAqIDAuNjtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyA0LiBVcGRhdGUgdGhlIDcgY29ydGljYWwgbm9kZSB2aXN1YWxzIChjZWxsIHNocmlua2FnZSwgcGxhcXVlIGJ1aWxkdXAsIGVuZ3JhbXMpXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCB0aGlzLm5vZGVWaXN1YWxzLmxlbmd0aDsgaSsrKSB7XG4gICAgICBjb25zdCBudiA9IHRoaXMubm9kZVZpc3VhbHNbaV07XG4gICAgICBjb25zdCBub2RlID0gcy5ub2Rlc1tpXTtcblxuICAgICAgLy8gQnJhaW4gY2VsbHMgcGh5c2ljYWxseSBzaHJpbmsgKH4yMiUpIGR1cmluZyBEZWVwIFNsZWVwIHRvIG9wZW4gZ2x5bXBoYXRpYyBjaGFubmVscyFcbiAgICAgIGNvbnN0IHNocmlua1NjYWxlID0gMSAtIHMuY2VsbFNocmluayAqIDAuMjI7XG4gICAgICBjb25zdCBicmVhdGhlID0gMSArIDAuMDQ1ICogTWF0aC5zaW4obm9kZS5wdWxzZVBoYXNlKTtcbiAgICAgIGNvbnN0IGJvb3N0QnVtcCA9IG5vZGUuYm9vc3RUaW1lciA+IDAgPyAxLjEgOiAxLjA7XG4gICAgICBudi5zb21hLnNldFNjYWxlKDAuMzYgKiBzaHJpbmtTY2FsZSAqIGJyZWF0aGUgKiBib29zdEJ1bXApO1xuICAgICAgbnYuc29tYS5yb3RhdGlvbiA9IE1hdGguc2luKG5vZGUucHVsc2VQaGFzZSAqIDAuMzUpICogMC4wODtcblxuICAgICAgLy8gU29tYSB0aW50IHJlZmxlY3RzIG1vZGUgJiB0b3hpY2l0eVxuICAgICAgaWYgKG5vZGUud2FzdGUgPj0gNzApIHtcbiAgICAgICAgbnYuc29tYS5zZXRUaW50KDB4ZmY4ZmEzKTtcbiAgICAgIH0gZWxzZSBpZiAocy5tb2RlID09PSAnZGVlcCcpIHtcbiAgICAgICAgbnYuc29tYS5zZXRUaW50KDB4N2VmMmZmKTtcbiAgICAgIH0gZWxzZSBpZiAocy5tb2RlID09PSAncmVtJykge1xuICAgICAgICBudi5zb21hLnNldFRpbnQoMHhkOGI0ZmUpO1xuICAgICAgfSBlbHNlIGlmIChub2RlLmJvb3N0VGltZXIgPiAwKSB7XG4gICAgICAgIG52LnNvbWEuc2V0VGludCgweGZmZTA4Mik7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBudi5zb21hLmNsZWFyVGludCgpO1xuICAgICAgfVxuXG4gICAgICAvLyBSaW5nIGNvbG9yICYgcmFkaXVzIHNocmluayB3aXRoIGNlbGxcbiAgICAgIGNvbnN0IHJpbmdDb2xvciA9XG4gICAgICAgIG5vZGUud2FzdGUgPj0gNzAgPyAweGZmM2I1YyA6IHMubW9kZSA9PT0gJ3N0dWR5JyA/IDB4ZmJiZjI0IDogcy5tb2RlID09PSAnZGVlcCcgPyAweDRkZThmZiA6IDB4YzA4NGZjO1xuICAgICAgbnYucmluZy5zZXRGaWxsU3R5bGUocmluZ0NvbG9yLCBub2RlLmJvb3N0VGltZXIgPiAwID8gMC4yMiA6IDAuMDgpO1xuICAgICAgbnYucmluZy5zZXRTY2FsZShzaHJpbmtTY2FsZSAqICgxICsgMC4wNiAqIE1hdGguc2luKG5vZGUucHVsc2VQaGFzZSkpKTtcblxuICAgICAgLy8gUGxhcXVlIGNsdW1wcyBmYWRlIGluIGFzIHdhc3RlIGNsaW1ic1xuICAgICAgY29uc3Qgd2FzdGVOb3JtID0gbm9kZS53YXN0ZSAvIDEwMDtcbiAgICAgIGZvciAobGV0IHAgPSAwOyBwIDwgbnYucGxhcXVlcy5sZW5ndGg7IHArKykge1xuICAgICAgICBjb25zdCB0aHJlc2hvbGQgPSAwLjIyICsgcCAqIDAuMjI7XG4gICAgICAgIGNvbnN0IHBBbHBoYSA9IFBoYXNlci5NYXRoLkNsYW1wKCh3YXN0ZU5vcm0gLSB0aHJlc2hvbGQpICogMi42LCAwLCAwLjk2KTtcbiAgICAgICAgbnYucGxhcXVlc1twXS5zZXRBbHBoYShwQWxwaGEpO1xuICAgICAgICBudi5wbGFxdWVzW3BdLnJvdGF0aW9uICs9IGR0ICogKHAgJSAyID09PSAwID8gMC4yNSA6IC0wLjIpO1xuICAgICAgfVxuXG4gICAgICAvLyBPcmJpdGluZyBtZW1vcnkgZW5ncmFtIGNyeXN0YWwgd2hlbiBTVE0gaXMgcHJlc2VudFxuICAgICAgY29uc3QgZW5ncmFtQWxwaGEgPSBQaGFzZXIuTWF0aC5DbGFtcChub2RlLmVuZ3JhbXMgLyA0NSwgMCwgMC45NSk7XG4gICAgICBudi5lbmdyYW0uc2V0QWxwaGEoZW5ncmFtQWxwaGEpO1xuICAgICAgY29uc3Qgb3JiaXRBbmdsZSA9IHRoaXMuZWxhcHNlZCAqIChzLm1vZGUgPT09ICdyZW0nID8gMi40IDogMS4xKSArIGk7XG4gICAgICBudi5lbmdyYW0uc2V0UG9zaXRpb24oTWF0aC5jb3Mob3JiaXRBbmdsZSkgKiAzOCwgTWF0aC5zaW4ob3JiaXRBbmdsZSkgKiAzOCk7XG4gICAgICBudi5lbmdyYW0uc2V0U2NhbGUoMC4xMSArIChzLmFuY2hvclJlbWFpbmluZ0ggPiAwID8gMC4wNCA6IDApKTtcbiAgICB9XG4gIH1cbn1cbiJdLAogICJtYXBwaW5ncyI6ICI7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7O0FBQUE7QUFBQTtBQUFBLGFBQU8sVUFBVSxXQUFXO0FBQUE7QUFBQTs7O0FDQTVCLE1BQUFBLGlCQUFtQjs7O0FDU1osTUFBTSx3QkFBd0I7QUFDOUIsTUFBTSxvQkFBb0I7QUFFMUIsTUFBTSxtQkFBNEM7QUFBQSxJQUN2RCxDQUFDLEdBQUcsQ0FBQztBQUFBLElBQ0wsQ0FBQyxHQUFHLENBQUM7QUFBQSxJQUNMLENBQUMsR0FBRyxDQUFDO0FBQUEsSUFDTCxDQUFDLEdBQUcsQ0FBQztBQUFBLElBQ0wsQ0FBQyxHQUFHLENBQUM7QUFBQSxJQUNMLENBQUMsR0FBRyxDQUFDO0FBQUEsSUFDTCxDQUFDLEdBQUcsQ0FBQztBQUFBLElBQ0wsQ0FBQyxHQUFHLENBQUM7QUFBQSxJQUNMLENBQUMsR0FBRyxDQUFDO0FBQUEsSUFDTCxDQUFDLEdBQUcsQ0FBQztBQUFBLElBQ0wsQ0FBQyxHQUFHLENBQUM7QUFBQSxJQUNMLENBQUMsR0FBRyxDQUFDO0FBQUEsRUFDUDtBQUVBLFdBQVMscUJBQXVDO0FBQzlDLFdBQU87QUFBQSxNQUNMLEVBQUUsSUFBSSxjQUFjLE1BQU0sa0JBQWtCLE1BQU0sU0FBUyxJQUFJLE1BQU0sSUFBSSxLQUFNLE9BQU8sSUFBSSxTQUFTLElBQUksWUFBWSxHQUFHLFlBQVksRUFBSTtBQUFBLE1BQ3RJLEVBQUUsSUFBSSxlQUFlLE1BQU0sZUFBZSxNQUFNLFVBQVUsSUFBSSxNQUFNLElBQUksS0FBTSxPQUFPLElBQUksU0FBUyxJQUFJLFlBQVksR0FBRyxZQUFZLElBQUk7QUFBQSxNQUNySSxFQUFFLElBQUksV0FBVyxNQUFNLGtCQUFrQixNQUFNLFNBQVMsSUFBSSxNQUFNLElBQUksTUFBTSxPQUFPLElBQUksU0FBUyxHQUFHLFlBQVksR0FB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QUMsTUFBTTtBQUM3RCxRQUFFLGVBQWU7QUFBQSxJQUNuQixDQUFDO0FBR0QsV0FBTyxPQUFPO0FBQUEsTUFDWixJQUFJLFFBQVE7QUFDVixjQUFNLElBQUksSUFBSTtBQUNkLGVBQU87QUFBQSxVQUNMLFFBQVEsRUFBRTtBQUFBLFVBQ1YsT0FBTyxFQUFFO0FBQUEsVUFDVCxPQUFPLEVBQUUsWUFBWSxhQUFhLElBQUk7QUFBQSxVQUN0QyxRQUFRO0FBQUEsWUFDTixNQUFNLEVBQUU7QUFBQSxZQUNSLE9BQU8sT0FBTyxFQUFFLE1BQU0sUUFBUSxDQUFDLENBQUM7QUFBQSxZQUNoQyxPQUFPLE9BQU8sRUFBRSxNQUFNLFFBQVEsQ0FBQyxDQUFDO0FBQUEsWUFDaEMsT0FBTyxPQUFPLEVBQUUsTUFBTSxRQUFRLENBQUMsQ0FBQztBQUFBLFlBQ2hDLEtBQUssT0FBTyxFQUFFLElBQUksUUFBUSxDQUFDLENBQUM7QUFBQSxZQUM1QixLQUFLLE9BQU8sRUFBRSxJQUFJLFFBQVEsQ0FBQyxDQUFDO0FBQUEsWUFDNUIsU0FBUyxPQUFPLEVBQUUsUUFBUSxRQUFRLENBQUMsQ0FBQztBQUFBLFlBQ3BDLGdCQUFnQixFQUFFO0FBQUEsVUFDcEI7QUFBQSxRQUNGO0FBQUEsTUFDRjtBQUFBLE1BQ0EsSUFBSSxTQUFpQjtBQUNuQixjQUFNLE9BQU87QUFDYixZQUFJLE1BQU0sS0FBSyxJQUFJLEdBQUcsT0FBTztBQUM3QixlQUFPLE1BQU0sR0FBRztBQUNkLGdCQUFNLEtBQUssS0FBSyxJQUFJLE1BQU0sR0FBRztBQUM3Qix3QkFBYyxFQUFFO0FBQ2hCLHNCQUFZLGNBQWMsRUFBRTtBQUM1QixpQkFBTztBQUFBLFFBQ1Q7QUFBQSxNQUNGO0FBQUEsTUFDQSxRQUFRO0FBQ04sWUFBSSxTQUFTLENBQUM7QUFDZCxXQUFHLE9BQU8sQ0FBQztBQUFBLE1BQ2I7QUFBQSxNQUNBLFNBQVM7QUFDUCxZQUFJLElBQUksTUFBTSxVQUFVLEVBQUcsS0FBSSxTQUFTLENBQUM7QUFDekMsV0FBRyxPQUFPLENBQUM7QUFBQSxNQUNiO0FBQUEsTUFDQSxRQUFRO0FBQ04sV0FBRyxVQUFVO0FBQUEsTUFDZjtBQUFBLE1BQ0EsUUFBUSxNQUFxQjtBQUMzQixXQUFHLFdBQVcsSUFBSTtBQUFBLE1BQ3BCO0FBQUEsTUFDQSxjQUFjO0FBQ1osY0FBTSxLQUFLLElBQUksWUFBWTtBQUMzQixXQUFHLE9BQU8sQ0FBQztBQUNYLGVBQU87QUFBQSxNQUNUO0FBQUEsTUFDQSxZQUFZO0FBQ1YsY0FBTSxLQUFLLElBQUksVUFBVTtBQUN6QixXQUFHLE9BQU8sQ0FBQztBQUNYLGVBQU87QUFBQSxNQUNUO0FBQUEsTUFDQSxnQkFBZ0IsTUFBcUI7QUFDbkMsV0FBRyxlQUFlLFFBQVEsSUFBSSxpQkFBaUIsQ0FBQztBQUFBLE1BQ2xEO0FBQUEsSUFDRjtBQUVBLE9BQUcsT0FBTyxDQUFDO0FBQUEsRUFDYjtBQUVBLE9BQUssS0FBSzsiLAogICJuYW1lcyI6IFsiaW1wb3J0X3BoYXNlciIsICJQaGFzZXIiLCAiUGhhc2VyIl0KfQo=
