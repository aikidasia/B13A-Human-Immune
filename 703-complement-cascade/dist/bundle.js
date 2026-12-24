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

  // ../tmp/pf-build-phaser-shim-CkfntT/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-CkfntT/phaser-global-shim.cjs"(exports, module) {
      module.exports = globalThis.Phaser;
    }
  });

  // src/main.ts
  var import_phaser3 = __toESM(require_phaser_global_shim());

  // src/scenes/GameScene.ts
  var import_phaser2 = __toESM(require_phaser_global_shim());

  // src/config.ts
  var GRID_COLS = 11;
  var GRID_ROWS = 7;
  var STARTING_PLASMA = 115;
  var PASSIVE_TRICKLE_PER_SEC = 5.5;
  var STARTING_LIVES = 10;
  var OVERLOAD_MAX_CHARGE = 100;
  var OVERLOAD_PASSIVE_PER_SEC = 3.2;
  var OVERLOAD_POP_CHARGE = 5.5;
  var OVERLOAD_SIPHON_CHARGE = 4;
  var BOSS_SIPHON_RANGE_HEX = 2.6;
  var WIRE_MAX_HEX_DIST = 2;
  var NODE_CONFIGS = {
    c3b: {
      type: "c3b",
      label: "C3b Tag",
      cost: 25,
      rangeHex: 2.35,
      cooldown: 0.95,
      color: 5174015,
      hexColor: "#4ef2ff",
      texture: "node_c3b"
    },
    mac: {
      type: "mac",
      label: "MAC Ring",
      cost: 40,
      rangeHex: 2.55,
      cooldown: 0.62,
      color: 16760647,
      hexColor: "#ffbf47",
      texture: "node_mac"
    },
    snare: {
      type: "snare",
      label: "Snare",
      cost: 30,
      rangeHex: 2.15,
      cooldown: 0.45,
      color: 4388251,
      hexColor: "#42f59b",
      texture: "node_snare"
    }
  };
  var PATHOGEN_CONFIGS = {
    coccus: {
      type: "coccus",
      label: "Slippery Coccus",
      isBoss: false,
      hp: 42,
      speed: 0.72,
      radiusScale: 0.42,
      reward: 11,
      score: 100,
      tissueDamage: 1,
      texture: "bacterium_coccus",
      displayScale: 0.23
    },
    runner: {
      type: "runner",
      label: "Flagellated Runner",
      isBoss: false,
      hp: 30,
      speed: 1.32,
      radiusScale: 0.38,
      reward: 13,
      score: 140,
      tissueDamage: 1,
      texture: "bacterium_runner",
      displayScale: 0.28
    },
    armored: {
      type: "armored",
      label: "Armored Spore",
      isBoss: false,
      hp: 115,
      speed: 0.48,
      radiusScale: 0.5,
      reward: 20,
      score: 220,
      tissueDamage: 2,
      texture: "bacterium_armored",
      displayScale: 0.28
    },
    juggernaut: {
      type: "juggernaut",
      label: "Capsule Juggernaut",
      isBoss: true,
      hp: 520,
      speed: 0.25,
      radiusScale: 0.78,
      reward: 75,
      score: 1e3,
      tissueDamage: 4,
      texture: "boss_leviathan",
      displayScale: 0.34
    },
    leviathan: {
      type: "leviathan",
      label: "Apex Biofilm Leviathan",
      isBoss: true,
      hp: 960,
      speed: 0.22,
      radiusScale: 0.92,
      reward: 150,
      score: 2500,
      tissueDamage: 6,
      texture: "boss_leviathan",
      displayScale: 0.42
    }
  };
  var WAVES = [
    {
      wave: 1,
      name: "First Contact",
      subtitle: "Tag slippery cocci with C3b, then pop them with MAC rings",
      spawns: [
        { delay: 1, type: "coccus", lane: 1 },
        { delay: 2.8, type: "coccus", lane: 1 },
        { delay: 4.5, type: "coccus", lane: 0 },
        { delay: 6.2, type: "coccus", lane: 2 },
        { delay: 8, type: "coccus", lane: 1 },
        { delay: 9.4, type: "coccus", lane: 0 },
        { delay: 10.6, type: "coccus", lane: 2 },
        { delay: 12.2, type: "coccus", lane: 1 },
        { delay: 13.4, type: "coccus", lane: 1 }
      ]
    },
    {
      wave: 2,
      name: "Rapid Runners",
      subtitle: "Deploy Adhesive Snares to hold fast flagellated runners",
      spawns: [
        { delay: 0.8, type: "runner", lane: 0 },
        { delay: 2, type: "coccus", lane: 1 },
        { delay: 3.1, type: "runner", lane: 2 },
        { delay: 4.4, type: "coccus", lane: 0 },
        { delay: 5.5, type: "runner", lane: 1 },
        { delay: 6.6, type: "runner", lane: 1 },
        { delay: 8, type: "armored", lane: 1 },
        { delay: 9.2, type: "coccus", lane: 0 },
        { delay: 10.2, type: "coccus", lane: 2 },
        { delay: 11.4, type: "runner", lane: 0 },
        { delay: 12.2, type: "runner", lane: 2 },
        { delay: 13.5, type: "coccus", lane: 1 }
      ]
    },
    {
      wave: 3,
      name: "Capsule Juggernaut",
      subtitle: "Invasive Boss! Flip nearby nodes to siphon C3 plasma from it",
      spawns: [
        { delay: 0.8, type: "coccus", lane: 0 },
        { delay: 1.5, type: "coccus", lane: 2 },
        { delay: 2.5, type: "juggernaut", lane: 1 },
        { delay: 5, type: "runner", lane: 0 },
        { delay: 6.2, type: "runner", lane: 2 },
        { delay: 8, type: "coccus", lane: 1 },
        { delay: 9, type: "coccus", lane: 0 },
        { delay: 10, type: "coccus", lane: 2 },
        { delay: 12, type: "armored", lane: 0 },
        { delay: 13.4, type: "runner", lane: 2 },
        { delay: 14.8, type: "coccus", lane: 1 }
      ]
    },
    {
      wave: 4,
      name: "Biofilm Surge",
      subtitle: "Dense clusters incoming \u2014 unleash Overload Pulse when charged!",
      spawns: [
        { delay: 0.6, type: "armored", lane: 0 },
        { delay: 1.2, type: "coccus", lane: 0 },
        { delay: 1.8, type: "coccus", lane: 1 },
        { delay: 2.4, type: "coccus", lane: 2 },
        { delay: 3.2, type: "runner", lane: 1 },
        { delay: 4, type: "runner", lane: 0 },
        { delay: 4.8, type: "armored", lane: 2 },
        { delay: 6, type: "coccus", lane: 1 },
        { delay: 6.6, type: "coccus", lane: 1 },
        { delay: 7.4, type: "runner", lane: 2 },
        { delay: 8.4, type: "armored", lane: 1 },
        { delay: 9.6, type: "runner", lane: 0 },
        { delay: 10.4, type: "runner", lane: 2 },
        { delay: 11.4, type: "coccus", lane: 0 },
        { delay: 12, type: "coccus", lane: 1 },
        { delay: 12.6, type: "coccus", lane: 2 },
        { delay: 14, type: "armored", lane: 0 },
        { delay: 14.8, type: "armored", lane: 2 }
      ]
    },
    {
      wave: 5,
      name: "Apex Biofilm Leviathan",
      subtitle: "Final Boss! Siphon its membrane, wire MAC cascades, and pop it!",
      spawns: [
        { delay: 0.6, type: "runner", lane: 0 },
        { delay: 1, type: "runner", lane: 2 },
        { delay: 2.2, type: "leviathan", lane: 1 },
        { delay: 4.2, type: "armored", lane: 0 },
        { delay: 5, type: "armored", lane: 2 },
        { delay: 6.5, type: "coccus", lane: 1 },
        { delay: 7.2, type: "coccus", lane: 0 },
        { delay: 7.9, type: "coccus", lane: 2 },
        { delay: 9.5, type: "runner", lane: 0 },
        { delay: 10.1, type: "runner", lane: 1 },
        { delay: 10.7, type: "runner", lane: 2 },
        { delay: 12.5, type: "armored", lane: 1 },
        { delay: 13.8, type: "coccus", lane: 0 },
        { delay: 14.4, type: "coccus", lane: 2 },
        { delay: 15.8, type: "runner", lane: 0 },
        { delay: 16.4, type: "runner", lane: 2 }
      ]
    }
  ];

  // src/hexGrid.ts
  var import_phaser = __toESM(require_phaser_global_shim());
  var SQRT3 = Math.sqrt(3);
  var LANE_HEX_PATHS = [
    // Top Artery (lane 0)
    [
      { col: 0, row: 1 },
      { col: 1, row: 1 },
      { col: 2, row: 1 },
      { col: 3, row: 0 },
      { col: 4, row: 0 },
      { col: 5, row: 1 },
      { col: 6, row: 1 },
      { col: 7, row: 1 },
      { col: 8, row: 0 },
      { col: 9, row: 1 },
      { col: 10, row: 1 }
    ],
    // Central Artery (lane 1 - primary boss & swarm spine)
    [
      { col: 0, row: 3 },
      { col: 1, row: 3 },
      { col: 2, row: 3 },
      { col: 3, row: 3 },
      { col: 4, row: 3 },
      { col: 5, row: 3 },
      { col: 6, row: 3 },
      { col: 7, row: 3 },
      { col: 8, row: 3 },
      { col: 9, row: 3 },
      { col: 10, row: 3 }
    ],
    // Bottom Artery (lane 2)
    [
      { col: 0, row: 5 },
      { col: 1, row: 5 },
      { col: 2, row: 5 },
      { col: 3, row: 6 },
      { col: 4, row: 6 },
      { col: 5, row: 5 },
      { col: 6, row: 5 },
      { col: 7, row: 5 },
      { col: 8, row: 6 },
      { col: 9, row: 5 },
      { col: 10, row: 5 }
    ]
  ];
  var LANE_CELL_SET = /* @__PURE__ */ new Set();
  for (const path of LANE_HEX_PATHS) {
    for (const c of path) {
      LANE_CELL_SET.add(`${c.col},${c.row}`);
    }
  }
  function isLaneCell(col, row) {
    return LANE_CELL_SET.has(`${col},${row}`);
  }
  function isValidHex(col, row) {
    return col >= 0 && col < GRID_COLS && row >= 0 && row < GRID_ROWS;
  }
  function isBuildableSocket(col, row) {
    return isValidHex(col, row) && !isLaneCell(col, row);
  }
  function computeBoardLayout(viewW, viewH) {
    const isCompact = viewH < 460 || viewW < 720;
    const topSafe = isCompact ? 46 : 70;
    const bottomSafe = isCompact ? 62 : 96;
    const sideSafe = isCompact ? 18 : 34;
    const availW = Math.max(240, viewW - sideSafe * 2);
    const availH = Math.max(180, viewH - topSafe - bottomSafe);
    const widthFactor = SQRT3 * (GRID_COLS + 0.5);
    const heightFactor = 1.5 * (GRID_ROWS - 1) + 2;
    const hexSize = Math.max(18, Math.min(availW / widthFactor, availH / heightFactor, 52));
    const boardWidth = widthFactor * hexSize;
    const boardHeight = heightFactor * hexSize;
    const originX = (viewW - boardWidth) * 0.5 + SQRT3 * 0.5 * hexSize;
    const originY = topSafe + (availH - boardHeight) * 0.5 + hexSize;
    return { hexSize, originX, originY, boardWidth, boardHeight };
  }
  function hexToWorld(col, row, layout) {
    const offset = (row & 1) === 1 ? 0.5 : 0;
    const x = layout.originX + SQRT3 * layout.hexSize * (col + offset);
    const y = layout.originY + 1.5 * layout.hexSize * row;
    return { x, y };
  }
  function oddRToCube(col, row) {
    const q = col - (row - (row & 1) >> 1);
    const r = row;
    return { q, r, s: -q - r };
  }
  function hexDistance(a, b) {
    const ca = oddRToCube(a.col, a.row);
    const cb = oddRToCube(b.col, b.row);
    return Math.max(Math.abs(ca.q - cb.q), Math.abs(ca.r - cb.r), Math.abs(ca.s - cb.s));
  }
  function worldToNearestHex(wx, wy, layout) {
    let best = null;
    let bestDistSq = (layout.hexSize * 0.96) ** 2;
    for (let r = 0; r < GRID_ROWS; r++) {
      for (let c = 0; c < GRID_COLS; c++) {
        const p = hexToWorld(c, r, layout);
        const dx = wx - p.x;
        const dy = wy - p.y;
        const d2 = dx * dx + dy * dy;
        if (d2 < bestDistSq) {
          bestDistSq = d2;
          best = { col: c, row: r };
        }
      }
    }
    return best;
  }
  function getPointyHexPoints(cx, cy, radius) {
    const pts = [];
    for (let i = 0; i < 6; i++) {
      const angle = Math.PI / 180 * (60 * i - 30);
      pts.push(
        new import_phaser.default.Math.Vector2(
          cx + radius * Math.cos(angle),
          cy + radius * Math.sin(angle)
        )
      );
    }
    return pts;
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

  // src/audio.ts
  var soundBank = createAudio({
    bgmVolume: 0.36,
    sfxVolume: 0.72,
    defaultSfxMinGapMs: 35
  });
  var TRACKS = {
    bgm: "assets/audio/bgm_plasma.mp3",
    place: "assets/audio/sfx_place.wav",
    wire: "assets/audio/sfx_wire.wav",
    c3b: "assets/audio/sfx_c3b_tag.wav",
    mac_snap: "assets/audio/sfx_mac_snap.wav",
    pop: "assets/audio/sfx_pop.wav",
    snare: "assets/audio/sfx_snare.wav",
    overload: "assets/audio/sfx_overload.wav",
    flip: "assets/audio/sfx_flip.wav",
    siphon: "assets/audio/sfx_siphon.wav",
    breach: "assets/audio/sfx_breach.wav",
    victory: "assets/audio/sfx_victory.wav"
  };
  var loadPromise = null;
  var bgmStarted = false;
  function preloadAudio() {
    if (!loadPromise) {
      loadPromise = soundBank.load(TRACKS).then(() => void 0);
    }
    return loadPromise;
  }
  function unlockAndStartBgm() {
    soundBank.unlock();
    preloadAudio().then(() => {
      if (!bgmStarted) {
        bgmStarted = true;
        soundBank.playBgm("bgm", { loop: true, volume: 0.36, fadeMs: 600 });
      }
    });
  }
  function playSfx(key, opts) {
    soundBank.playSfx(key, opts);
  }
  function toggleMute() {
    return soundBank.toggleMute();
  }
  function isMuted() {
    return soundBank.isMuted();
  }

  // src/storage.ts
  var SAVE_KEY = "complement_cascade_records";
  var DEFAULT_SAVE = {
    schemaVersion: 1,
    highScore: 0,
    bestWave: 1,
    totalPops: 0
  };
  var cachedSave = { ...DEFAULT_SAVE };
  async function hydrateSave() {
    const raw = await loadState(SAVE_KEY, DEFAULT_SAVE);
    cachedSave = {
      schemaVersion: 1,
      highScore: Number.isFinite(raw?.highScore) ? Math.max(0, Number(raw.highScore)) : 0,
      bestWave: Number.isFinite(raw?.bestWave) ? Math.max(1, Number(raw.bestWave)) : 1,
      totalPops: Number.isFinite(raw?.totalPops) ? Math.max(0, Number(raw.totalPops)) : 0
    };
    return cachedSave;
  }
  function getSavedRecords() {
    return cachedSave;
  }
  async function recordRunStats(score, wave, pops) {
    cachedSave = {
      schemaVersion: 1,
      highScore: Math.max(cachedSave.highScore, Math.floor(score)),
      bestWave: Math.max(cachedSave.bestWave, wave),
      totalPops: cachedSave.totalPops + pops
    };
    await saveState(SAVE_KEY, cachedSave);
    return cachedSave;
  }

  // src/ui.ts
  var GameUI = class {
    hudTop;
    hudBottom;
    titleModal;
    endModal;
    plasmaEl;
    trickleEl;
    waveEl;
    livesEl;
    scoreEl;
    muteBtn;
    pauseBtn;
    overloadBtn;
    overloadLabel;
    overloadMeter;
    bossBarWrap;
    bossNameEl;
    bossFillEl;
    toastEl;
    endEyebrow;
    endTitle;
    endDesc;
    endScore;
    endPops;
    endBest;
    hintEl;
    toolBtns = /* @__PURE__ */ new Map();
    toastTimeout = null;
    constructor(handlers) {
      this.hudTop = document.getElementById("hud-top");
      this.hudBottom = document.getElementById("hud-bottom");
      this.titleModal = document.getElementById("title-modal");
      this.endModal = document.getElementById("end-modal");
      this.plasmaEl = document.getElementById("hud-plasma");
      this.trickleEl = document.getElementById("hud-trickle");
      this.waveEl = document.getElementById("hud-wave");
      this.livesEl = document.getElementById("hud-lives");
      this.scoreEl = document.getElementById("hud-score");
      this.muteBtn = document.getElementById("btn-mute");
      this.pauseBtn = document.getElementById("btn-pause");
      this.overloadBtn = document.getElementById("btn-overload");
      this.overloadLabel = document.getElementById("overload-label");
      this.overloadMeter = document.getElementById("overload-meter");
      this.bossBarWrap = document.getElementById("boss-bar-wrap");
      this.bossNameEl = document.getElementById("boss-name");
      this.bossFillEl = document.getElementById("boss-fill");
      this.toastEl = document.getElementById("toast-banner");
      this.endEyebrow = document.getElementById("end-eyebrow");
      this.endTitle = document.getElementById("end-title");
      this.endDesc = document.getElementById("end-desc");
      this.endScore = document.getElementById("end-score");
      this.endPops = document.getElementById("end-pops");
      this.endBest = document.getElementById("end-best");
      this.hintEl = document.getElementById("control-hint");
      const isCoarse = window.matchMedia?.("(pointer: coarse)").matches;
      if (isCoarse) {
        this.hintEl.textContent = "Tap hex socket to place \u2022 Drag between nodes to wire \u2022 Tap node near Boss to Flip & Siphon";
      }
      const startBtn = document.getElementById("btn-start");
      const restartBtn = document.getElementById("btn-restart");
      startBtn.addEventListener("click", () => handlers.onStart());
      restartBtn.addEventListener("click", () => handlers.onRestart());
      const tools = ["c3b", "mac", "snare", "flip"];
      for (const t of tools) {
        const btn = document.getElementById(`tool-${t}`);
        if (btn) {
          this.toolBtns.set(t, btn);
          btn.addEventListener("click", () => handlers.onSelectTool(t));
        }
      }
      this.overloadBtn.addEventListener("click", () => handlers.onTriggerOverload());
      this.pauseBtn.addEventListener("click", () => handlers.onTogglePause());
      this.muteBtn.addEventListener("click", () => {
        toggleMute();
        this.syncMuteButton();
      });
      this.syncMuteButton();
    }
    syncMuteButton() {
      this.muteBtn.textContent = isMuted() ? "SFX OFF" : "SFX ON";
    }
    setScreen(screen) {
      const playing = screen === "playing";
      this.hudTop.classList.toggle("visible", playing);
      this.hudBottom.classList.toggle("visible", playing);
      this.titleModal.classList.toggle("visible", screen === "title");
      this.endModal.classList.toggle("visible", screen === "gameover" || screen === "victory");
      if (!playing) {
        this.bossBarWrap.classList.remove("visible");
      }
    }
    showEndModal(victory, score, pops, bestScore, wave, totalWaves) {
      this.endEyebrow.textContent = victory ? "Bloodstream Sterilized" : "Tissue Barrier Breached";
      this.endTitle.textContent = victory ? "STERILE CLEARANCE" : "CASCADE OVERRUN";
      this.endDesc.textContent = victory ? `All ${totalWaves} waves neutralized! Your molecular circuit popped the Apex Biofilm Leviathan cleanly.` : `Pathogens breached vital tissue on Wave ${wave}. Rewire your C3b cascades and MAC rings to hold the vessel.`;
      this.endScore.textContent = String(Math.floor(score));
      this.endPops.textContent = String(pops);
      this.endBest.textContent = String(Math.floor(bestScore));
      this.setScreen(victory ? "victory" : "gameover");
    }
    updateHud(data) {
      this.plasmaEl.textContent = String(Math.floor(data.plasma));
      const rate = Math.round(data.trickleRate * 10) / 10;
      this.trickleEl.textContent = `+${rate.toFixed(rate % 1 === 0 ? 0 : 1)}/s`;
      this.waveEl.textContent = `${data.wave} / ${data.totalWaves}`;
      this.livesEl.textContent = String(Math.max(0, data.lives));
      this.scoreEl.textContent = String(Math.floor(data.score));
      this.pauseBtn.textContent = data.paused ? "RESUME" : "PAUSE";
      for (const [tool, btn] of this.toolBtns.entries()) {
        btn.classList.toggle("active", tool === data.selectedTool);
        if (tool !== "flip") {
          const cost = NODE_CONFIGS[tool].cost;
          btn.classList.toggle("cant-afford", data.plasma < cost);
        } else {
          btn.classList.toggle("boss-pulse", Boolean(data.boss));
        }
      }
      const pct = Math.min(100, Math.floor(data.overloadCharge / OVERLOAD_MAX_CHARGE * 100));
      const ready = data.overloadCharge >= OVERLOAD_MAX_CHARGE;
      this.overloadBtn.classList.toggle("ready", ready);
      this.overloadLabel.textContent = ready ? "FIRE PULSE!" : `${pct}%`;
      this.overloadMeter.style.width = `${pct}%`;
      if (data.boss) {
        this.bossBarWrap.classList.add("visible");
        this.bossNameEl.textContent = data.boss.name.toUpperCase();
        const ratio = Math.max(0, Math.min(1, data.boss.hp / Math.max(1, data.boss.maxHp)));
        this.bossFillEl.style.width = `${ratio * 100}%`;
      } else {
        this.bossBarWrap.classList.remove("visible");
      }
    }
    showToast(message, durationMs = 2800) {
      this.toastEl.textContent = message;
      this.toastEl.classList.add("visible");
      if (this.toastTimeout !== null) {
        window.clearTimeout(this.toastTimeout);
      }
      this.toastTimeout = window.setTimeout(() => {
        this.toastEl.classList.remove("visible");
        this.toastTimeout = null;
      }, durationMs);
    }
  };

  // src/scenes/GameScene.ts
  var GameScene = class extends import_phaser2.default.Scene {
    ui;
    layout;
    // Graphics & Display layers
    bgImage;
    ambientGfx;
    laneGfx;
    gridGfx;
    conduitGfx;
    fxGfx;
    overlayGfx;
    // Game state
    screen = "title";
    paused = false;
    plasma = STARTING_PLASMA;
    lives = STARTING_LIVES;
    score = 0;
    poppedCount = 0;
    overloadCharge = 35;
    selectedTool = "c3b";
    simTime = 0;
    // Wave progression
    currentWaveIndex = 0;
    waveElapsed = 0;
    spawnedIndices = /* @__PURE__ */ new Set();
    waveIntermission = 0;
    // Entities
    nextId = 1;
    nodes = [];
    pathogens = [];
    bolts = [];
    bursts = [];
    callouts = [];
    ambientCells = [];
    // Input interaction state
    hoveredHex = null;
    dragSourceNode = null;
    pointerWorld = { x: 0, y: 0 };
    // Bound resize listener reference for clean shutdown
    onResizeBound;
    onKeyDownBound;
    constructor() {
      super({ key: "GameScene" });
    }
    preload() {
      this.load.image("plasma_bg", "assets/backgrounds/plasma_bg.png");
      this.load.image("bacterium_coccus", "assets/sprites/bacterium_coccus.png");
      this.load.image("bacterium_runner", "assets/sprites/bacterium_runner.png");
      this.load.image("bacterium_armored", "assets/sprites/bacterium_armored.png");
      this.load.image("boss_leviathan", "assets/sprites/boss_leviathan.png");
      this.load.image("node_c3b", "assets/sprites/node_c3b.png");
      this.load.image("node_mac", "assets/sprites/node_mac.png");
      this.load.image("node_snare", "assets/sprites/node_snare.png");
    }
    create() {
      this.nodes = [];
      this.pathogens = [];
      this.bolts = [];
      this.bursts = [];
      this.callouts = [];
      this.spawnedIndices.clear();
      this.dragSourceNode = null;
      this.hoveredHex = null;
      this.layout = computeBoardLayout(this.scale.width, this.scale.height);
      this.bgImage = this.add.image(this.scale.width * 0.5, this.scale.height * 0.5, "plasma_bg").setDepth(0);
      this.ambientGfx = this.add.graphics().setDepth(1);
      this.laneGfx = this.add.graphics().setDepth(2);
      this.gridGfx = this.add.graphics().setDepth(3);
      this.conduitGfx = this.add.graphics().setDepth(4);
      this.fxGfx = this.add.graphics().setDepth(7);
      this.overlayGfx = this.add.graphics().setDepth(8);
      this.initAmbientCells();
      this.applyResponsiveLayout();
      this.ui = new GameUI({
        onStart: () => this.startGame(),
        onRestart: () => this.startGame(),
        onSelectTool: (tool) => this.selectTool(tool),
        onTriggerOverload: () => {
          this.triggerOverload();
        },
        onTogglePause: () => this.togglePause()
      });
      hydrateSave().catch(() => {
      });
      preloadAudio().catch(() => {
      });
      this.input.on("pointermove", (pointer) => {
        this.pointerWorld.x = pointer.x;
        this.pointerWorld.y = pointer.y;
        this.hoveredHex = worldToNearestHex(pointer.x, pointer.y, this.layout);
      });
      this.input.on("pointerdown", (pointer) => {
        if (this.screen !== "playing" || this.paused) return;
        unlockAndStartBgm();
        this.pointerWorld.x = pointer.x;
        this.pointerWorld.y = pointer.y;
        const hex = worldToNearestHex(pointer.x, pointer.y, this.layout);
        this.hoveredHex = hex;
        if (!hex) return;
        const existing = this.getNodeAt(hex.col, hex.row);
        if (existing) {
          if (this.selectedTool === "flip") {
            this.toggleNodeFlip(existing);
          } else {
            this.dragSourceNode = existing;
          }
          return;
        }
        if (this.selectedTool !== "flip" && isBuildableSocket(hex.col, hex.row)) {
          this.placeNodeAt(hex.col, hex.row, this.selectedTool);
        }
      });
      this.input.on("pointerup", (pointer) => {
        if (!this.dragSourceNode) return;
        const src = this.dragSourceNode;
        this.dragSourceNode = null;
        if (this.screen !== "playing" || this.paused) return;
        const hex = worldToNearestHex(pointer.x, pointer.y, this.layout);
        if (!hex) return;
        const dst = this.getNodeAt(hex.col, hex.row);
        if (dst && dst.id !== src.id) {
          this.wireNodes(src, dst);
        } else if (dst && dst.id === src.id) {
          this.toggleNodeFlip(src);
        }
      });
      this.onKeyDownBound = (e) => {
        if (this.screen === "title" && (e.code === "Space" || e.code === "Enter")) {
          e.preventDefault();
          this.startGame();
          return;
        }
        if (this.screen !== "playing") return;
        if (e.key === "1") this.selectTool("c3b");
        else if (e.key === "2") this.selectTool("mac");
        else if (e.key === "3") this.selectTool("snare");
        else if (e.key === "f" || e.key === "F") {
          const flipped = this.flipNodesNearBoss();
          if (flipped === 0) {
            this.selectTool("flip");
          }
        } else if (e.code === "Space") {
          e.preventDefault();
          this.triggerOverload();
        } else if (e.key === "p" || e.key === "P" || e.code === "Escape") {
          this.togglePause();
        }
      };
      window.addEventListener("keydown", this.onKeyDownBound);
      this.onResizeBound = () => {
        this.applyResponsiveLayout();
      };
      this.scale.on("resize", this.onResizeBound);
      this.events.once("shutdown", () => {
        this.scale.off("resize", this.onResizeBound);
        window.removeEventListener("keydown", this.onKeyDownBound);
      });
      this.setupTitleDemo();
      this.ui.setScreen("title");
      this.registerWindowHandle();
    }
    initAmbientCells() {
      this.ambientCells = [];
      for (let i = 0; i < 24; i++) {
        this.ambientCells.push({
          xNorm: Math.random(),
          yNorm: Math.random(),
          vx: 0.012 + Math.random() * 0.022,
          radius: 3 + Math.random() * 6,
          alpha: 0.08 + Math.random() * 0.14,
          phase: Math.random() * Math.PI * 2
        });
      }
    }
    setupTitleDemo() {
      this.clearEntities();
      this.screen = "title";
      this.spawnNodeInternal(3, 2, "c3b", true);
      this.spawnNodeInternal(4, 2, "mac", true);
      this.spawnNodeInternal(5, 4, "c3b", true);
      this.spawnNodeInternal(6, 4, "mac", true);
      this.spawnNodeInternal(4, 4, "snare", true);
      if (this.nodes.length >= 2) {
        this.nodes[0].manualLinks.push(this.nodes[1].id);
      }
      if (this.nodes.length >= 4) {
        this.nodes[2].manualLinks.push(this.nodes[3].id);
      }
      this.refreshAutoLinks();
    }
    startGame() {
      unlockAndStartBgm();
      this.clearEntities();
      this.screen = "playing";
      this.paused = false;
      this.plasma = STARTING_PLASMA;
      this.lives = STARTING_LIVES;
      this.score = 0;
      this.poppedCount = 0;
      this.overloadCharge = 45;
      this.selectedTool = "c3b";
      this.currentWaveIndex = 0;
      this.waveElapsed = 0;
      this.waveIntermission = 0;
      this.spawnedIndices.clear();
      const n1 = this.spawnNodeInternal(2, 2, "c3b", true);
      const n2 = this.spawnNodeInternal(3, 2, "mac", true);
      if (n1 && n2) {
        n1.manualLinks.push(n2.id);
      }
      this.refreshAutoLinks();
      this.ui.setScreen("playing");
      const w = WAVES[0];
      this.ui.showToast(`WAVE 1: ${w.name.toUpperCase()} \u2014 ${w.subtitle}`, 3600);
      this.syncHud();
      this.syncWindowState();
    }
    clearEntities() {
      for (const n of this.nodes) {
        n.sprite?.destroy();
      }
      for (const p of this.pathogens) {
        p.sprite?.destroy();
      }
      for (const c of this.callouts) {
        c.obj?.destroy();
      }
      this.nodes = [];
      this.pathogens = [];
      this.bolts = [];
      this.bursts = [];
      this.callouts = [];
      this.dragSourceNode = null;
    }
    applyResponsiveLayout() {
      const w = this.scale.width;
      const h = this.scale.height;
      this.layout = computeBoardLayout(w, h);
      if (this.bgImage) {
        this.bgImage.setPosition(w * 0.5, h * 0.5);
        const scaleX = w / this.bgImage.width;
        const scaleY = h / this.bgImage.height;
        this.bgImage.setScale(Math.max(scaleX, scaleY));
      }
      for (const node of this.nodes) {
        const pos = hexToWorld(node.col, node.row, this.layout);
        node.x = pos.x;
        node.y = pos.y;
        if (node.sprite) {
          node.sprite.setPosition(node.x, node.y);
          node.sprite.setDisplaySize(this.layout.hexSize * 1.82, this.layout.hexSize * 1.82);
        }
      }
      for (const p of this.pathogens) {
        const pos = this.evaluateLanePosition(p.laneIndex, p.pathT);
        p.x = pos.x;
        p.y = pos.y;
        p.angle = pos.angle;
        p.radius = this.layout.hexSize * PATHOGEN_CONFIGS[p.type].radiusScale;
        if (p.sprite) {
          p.sprite.setPosition(p.x, p.y);
          const s = this.layout.hexSize / 46 * PATHOGEN_CONFIGS[p.type].displayScale;
          p.sprite.setScale(s);
        }
      }
    }
    selectTool(tool) {
      this.selectedTool = tool;
      this.syncHud();
    }
    togglePause() {
      if (this.screen !== "playing") return;
      this.paused = !this.paused;
      this.syncHud();
      this.syncWindowState();
    }
    placeNodeAt(col, row, type = "c3b") {
      if (this.screen !== "playing") return false;
      if (!isBuildableSocket(col, row)) return false;
      if (this.getNodeAt(col, row)) return false;
      const cfg = NODE_CONFIGS[type];
      if (this.plasma < cfg.cost) {
        this.ui.showToast(`Need ${cfg.cost} Plasma C3 to build ${cfg.label}`, 1600);
        return false;
      }
      this.plasma -= cfg.cost;
      const node = this.spawnNodeInternal(col, row, type, false);
      if (!node) return false;
      playSfx("place", { volume: 0.75 });
      this.bursts.push({
        x: node.x,
        y: node.y,
        color: cfg.color,
        radius: this.layout.hexSize * 0.35,
        maxRadius: this.layout.hexSize * 1.35,
        life: 0.32,
        maxLife: 0.32,
        isHex: true
      });
      this.refreshAutoLinks();
      this.syncHud();
      this.syncWindowState();
      return true;
    }
    spawnNodeInternal(col, row, type, silent) {
      const pos = hexToWorld(col, row, this.layout);
      const cfg = NODE_CONFIGS[type];
      const sprite = this.add.image(pos.x, pos.y, cfg.texture).setDepth(5).setDisplaySize(this.layout.hexSize * 1.82, this.layout.hexSize * 1.82);
      const node = {
        id: this.nextId++,
        col,
        row,
        x: pos.x,
        y: pos.y,
        type,
        cooldown: silent ? 0 : 0.25,
        maxCooldown: cfg.cooldown,
        flipped: false,
        siphonTimer: 0,
        links: [],
        manualLinks: [],
        pulseGlow: 1,
        sprite
      };
      this.nodes.push(node);
      return node;
    }
    wireNodes(src, dst) {
      const dist = hexDistance({ col: src.col, row: src.row }, { col: dst.col, row: dst.row });
      if (dist > WIRE_MAX_HEX_DIST) {
        this.ui.showToast("Conduit link range is up to 2 hexes", 1600);
        return;
      }
      if (!src.manualLinks.includes(dst.id)) {
        if (src.manualLinks.length >= 2) {
          src.manualLinks.shift();
        }
        src.manualLinks.push(dst.id);
        src.pulseGlow = 1;
        dst.pulseGlow = 1;
        playSfx("wire", { volume: 0.8 });
        this.addFloatingText(
          (src.x + dst.x) * 0.5,
          (src.y + dst.y) * 0.5 - 8,
          "CONDUIT +35%",
          "#4ef2ff"
        );
        this.refreshAutoLinks();
      }
    }
    refreshAutoLinks() {
      for (const a of this.nodes) {
        const linkSet = new Set(a.manualLinks);
        for (const b of this.nodes) {
          if (a.id === b.id) continue;
          if (hexDistance({ col: a.col, row: a.row }, { col: b.col, row: b.row }) === 1) {
            linkSet.add(b.id);
          }
        }
        a.links = Array.from(linkSet);
      }
    }
    toggleNodeFlip(node) {
      node.flipped = !node.flipped;
      node.pulseGlow = 1;
      playSfx("flip", { volume: 0.8 });
      this.bursts.push({
        x: node.x,
        y: node.y,
        color: node.flipped ? 16731513 : NODE_CONFIGS[node.type].color,
        radius: this.layout.hexSize * 0.4,
        maxRadius: this.layout.hexSize * 1.45,
        life: 0.35,
        maxLife: 0.35,
        isHex: true
      });
      this.addFloatingText(
        node.x,
        node.y - 18,
        node.flipped ? "SIPHON MODE" : "CASCADE MODE",
        node.flipped ? "#ffbf47" : "#4ef2ff"
      );
      this.syncHud();
      this.syncWindowState();
    }
    flipNodesNearBoss() {
      const boss = this.getActiveBoss();
      if (!boss) return 0;
      const maxDistPx = BOSS_SIPHON_RANGE_HEX * this.layout.hexSize * 1.73;
      let count = 0;
      for (const n of this.nodes) {
        const d = Math.hypot(n.x - boss.x, n.y - boss.y);
        if (d <= maxDistPx && !n.flipped) {
          n.flipped = true;
          n.pulseGlow = 1;
          count++;
        }
      }
      if (count > 0) {
        playSfx("flip", { volume: 0.85 });
        this.ui.showToast(`Flipped ${count} node${count > 1 ? "s" : ""} to Siphon Boss!`, 2e3);
        this.syncHud();
      }
      return count;
    }
    triggerOverload() {
      if (this.screen !== "playing" || this.paused) return false;
      if (this.overloadCharge < OVERLOAD_MAX_CHARGE) return false;
      this.overloadCharge = 0;
      playSfx("overload", { volume: 0.9 });
      this.cameras.main.shake(220, 8e-3);
      let cx = this.scale.width * 0.5;
      let cy = this.scale.height * 0.5;
      if (this.pathogens.length > 0) {
        let bestP = this.pathogens[0];
        let bestCount = -1;
        const rad = this.layout.hexSize * 4.5;
        for (const p of this.pathogens) {
          let cnt = 0;
          for (const q of this.pathogens) {
            if (Math.hypot(p.x - q.x, p.y - q.y) <= rad) cnt++;
          }
          if (cnt > bestCount) {
            bestCount = cnt;
            bestP = p;
          }
        }
        cx = bestP.x;
        cy = bestP.y;
      }
      const blastRadius = this.layout.hexSize * 5.2;
      this.bursts.push({
        x: cx,
        y: cy,
        color: 5174015,
        radius: this.layout.hexSize * 0.5,
        maxRadius: blastRadius,
        life: 0.65,
        maxLife: 0.65,
        isHex: true
      });
      this.bursts.push({
        x: cx,
        y: cy,
        color: 16760647,
        radius: this.layout.hexSize * 0.3,
        maxRadius: blastRadius * 0.78,
        life: 0.52,
        maxLife: 0.52,
        isHex: true
      });
      const targets = [...this.pathogens];
      let hitCount = 0;
      for (const p of targets) {
        const dist = Math.hypot(p.x - cx, p.y - cy);
        if (dist <= blastRadius) {
          hitCount++;
          p.opsonizedTimer = Math.max(p.opsonizedTimer, 6.5);
          p.c3bStacks = Math.min(3, p.c3bStacks + 2);
          const dmg = p.isBoss ? 145 : 75;
          this.damagePathogen(p, dmg, true);
        }
      }
      this.addFloatingText(cx, cy - 24, `OVERLOAD PULSE! (${hitCount})`, "#4ef2ff");
      this.syncHud();
      this.syncWindowState();
      return true;
    }
    getNodeAt(col, row) {
      return this.nodes.find((n) => n.col === col && n.row === row);
    }
    getActiveBoss() {
      return this.pathogens.find((p) => p.isBoss && p.hp > 0);
    }
    evaluateLanePosition(laneIndex, pathT) {
      const lane = LANE_HEX_PATHS[laneIndex] ?? LANE_HEX_PATHS[1];
      const maxIdx = lane.length - 1;
      const clamped = Math.max(0, Math.min(maxIdx, pathT));
      const i0 = Math.min(maxIdx - 1, Math.floor(clamped));
      const i1 = i0 + 1;
      const frac = clamped - i0;
      const p0 = hexToWorld(lane[i0].col, lane[i0].row, this.layout);
      const p1 = hexToWorld(lane[i1].col, lane[i1].row, this.layout);
      const x = import_phaser2.default.Math.Linear(p0.x, p1.x, frac);
      const y = import_phaser2.default.Math.Linear(p0.y, p1.y, frac);
      const angle = Math.atan2(p1.y - p0.y, p1.x - p0.x);
      return { x, y, angle };
    }
    spawnPathogen(type, laneIndex) {
      const cfg = PATHOGEN_CONFIGS[type];
      const start = this.evaluateLanePosition(laneIndex, 0);
      const scale = this.layout.hexSize / 46 * cfg.displayScale;
      const sprite = this.add.image(start.x, start.y, cfg.texture).setDepth(6).setScale(scale);
      const p = {
        id: this.nextId++,
        type,
        isBoss: cfg.isBoss,
        laneIndex,
        pathT: 0,
        x: start.x,
        y: start.y,
        angle: start.angle,
        hp: cfg.hp,
        maxHp: cfg.hp,
        baseSpeed: cfg.speed,
        radius: this.layout.hexSize * cfg.radiusScale,
        reward: cfg.reward,
        scoreValue: cfg.score,
        damageToTissue: cfg.tissueDamage,
        opsonizedTimer: 0,
        c3bStacks: 0,
        snaredTimer: 0,
        snaredByNodeId: null,
        macSegments: 0,
        macSnapFlash: 0,
        siphonFlash: 0,
        hitFlash: 0,
        wobblePhase: Math.random() * Math.PI * 2,
        sprite
      };
      this.pathogens.push(p);
      if (cfg.isBoss) {
        playSfx("breach", { volume: 0.75, rate: 0.75 });
        this.ui.showToast(`BOSS ALERT: ${cfg.label} \u2014 Tap nearby nodes to FLIP & SIPHON!`, 4200);
      }
    }
    update(_time, delta) {
      const dt = Math.min(delta / 1e3, 0.05);
      this.stepSimulation(dt);
      this.renderFrame();
    }
    stepSimulation(dt) {
      this.simTime += dt;
      for (const c of this.ambientCells) {
        c.xNorm += c.vx * dt;
        if (c.xNorm > 1.08) {
          c.xNorm = -0.08;
          c.yNorm = Math.random();
        }
      }
      if (this.screen !== "playing" || this.paused) {
        return;
      }
      this.plasma += PASSIVE_TRICKLE_PER_SEC * dt;
      this.overloadCharge = Math.min(
        OVERLOAD_MAX_CHARGE,
        this.overloadCharge + OVERLOAD_PASSIVE_PER_SEC * dt
      );
      this.updateWaves(dt);
      this.updateNodes(dt);
      this.updatePathogens(dt);
      this.updateEffects(dt);
      this.syncHud();
      this.syncWindowState();
    }
    updateWaves(dt) {
      const waveDef = WAVES[this.currentWaveIndex];
      if (!waveDef) return;
      if (this.waveIntermission > 0) {
        this.waveIntermission -= dt;
        if (this.waveIntermission <= 0) {
          this.currentWaveIndex++;
          if (this.currentWaveIndex >= WAVES.length) {
            this.handleVictory();
            return;
          }
          this.waveElapsed = 0;
          this.spawnedIndices.clear();
          const nextWave = WAVES[this.currentWaveIndex];
          this.ui.showToast(
            `WAVE ${nextWave.wave}: ${nextWave.name.toUpperCase()} \u2014 ${nextWave.subtitle}`,
            3800
          );
        }
        return;
      }
      this.waveElapsed += dt;
      for (let i = 0; i < waveDef.spawns.length; i++) {
        if (this.spawnedIndices.has(i)) continue;
        const s = waveDef.spawns[i];
        if (this.waveElapsed >= s.delay) {
          this.spawnedIndices.add(i);
          this.spawnPathogen(s.type, s.lane);
        }
      }
      if (this.spawnedIndices.size === waveDef.spawns.length && this.pathogens.length === 0) {
        if (this.currentWaveIndex === WAVES.length - 1) {
          this.handleVictory();
        } else {
          this.plasma += 30;
          this.score += 250 * (this.currentWaveIndex + 1);
          playSfx("victory", { volume: 0.7 });
          this.ui.showToast(`Wave ${waveDef.wave} Cleared! +30 Plasma C3`, 2200);
          this.waveIntermission = 2.4;
        }
      }
    }
    updateNodes(dt) {
      const boss = this.getActiveBoss();
      const bossSiphonPx = BOSS_SIPHON_RANGE_HEX * this.layout.hexSize * 1.73;
      for (const node of this.nodes) {
        node.pulseGlow = Math.max(0, node.pulseGlow - dt * 1.8);
        if (node.sprite) {
          if (node.flipped) {
            node.sprite.setTint(16748451);
            node.sprite.rotation = Math.sin(this.simTime * 4 + node.id) * 0.14;
          } else {
            node.sprite.clearTint();
            node.sprite.rotation = 0;
          }
        }
        if (node.flipped) {
          node.siphonTimer -= dt;
          if (boss && Math.hypot(node.x - boss.x, node.y - boss.y) <= bossSiphonPx) {
            if (node.siphonTimer <= 0) {
              node.siphonTimer = 0.65;
              node.pulseGlow = 1;
              const gained = 7;
              this.plasma += gained;
              this.overloadCharge = Math.min(
                OVERLOAD_MAX_CHARGE,
                this.overloadCharge + OVERLOAD_SIPHON_CHARGE
              );
              boss.siphonFlash = 0.25;
              this.damagePathogen(boss, 18, false);
              this.bolts.push({
                x1: boss.x,
                y1: boss.y,
                x2: node.x,
                y2: node.y,
                color: 16760647,
                life: 0.28,
                maxLife: 0.28,
                width: 3.5
              });
              playSfx("siphon", { volume: 0.55, jitter: 0.12 });
              this.addFloatingText(node.x, node.y - 16, `+${gained} C3`, "#ffbf47");
            }
          }
          continue;
        }
        const hasConduitBoost = node.manualLinks.length > 0 || this.hasIncomingManualLink(node.id);
        const speedMult = hasConduitBoost ? 1.35 : 1;
        node.cooldown -= dt * speedMult;
        if (node.cooldown > 0) continue;
        const cfg = NODE_CONFIGS[node.type];
        const rangePx = cfg.rangeHex * this.layout.hexSize * 1.73;
        if (node.type === "c3b") {
          const target = this.pickTarget(node, rangePx, (a, b) => {
            const aUntagged = a.opsonizedTimer <= 0.5 ? 1 : 0;
            const bUntagged = b.opsonizedTimer <= 0.5 ? 1 : 0;
            if (aUntagged !== bUntagged) return bUntagged - aUntagged;
            return b.pathT - a.pathT;
          });
          if (target) {
            this.fireC3bCascade(node, target, hasConduitBoost);
            node.cooldown = cfg.cooldown;
            node.pulseGlow = 1;
          }
        } else if (node.type === "mac") {
          const target = this.pickTarget(node, rangePx, (a, b) => {
            const aTag = a.opsonizedTimer > 0 ? 1 : 0;
            const bTag = b.opsonizedTimer > 0 ? 1 : 0;
            if (aTag !== bTag) return bTag - aTag;
            if (a.macSegments !== b.macSegments) return b.macSegments - a.macSegments;
            return b.pathT - a.pathT;
          });
          if (target) {
            this.fireMacRingSnap(node, target, hasConduitBoost);
            node.cooldown = cfg.cooldown;
            node.pulseGlow = 1;
          }
        } else if (node.type === "snare") {
          const inRange = this.pathogens.filter((p) => p.hp > 0 && Math.hypot(p.x - node.x, p.y - node.y) <= rangePx).sort((a, b) => b.baseSpeed - a.baseSpeed || b.pathT - a.pathT);
          const maxTethers = hasConduitBoost ? 3 : 2;
          let latched = 0;
          for (const p of inRange) {
            if (latched >= maxTethers) break;
            p.snaredTimer = Math.max(p.snaredTimer, 1.35);
            p.snaredByNodeId = node.id;
            this.bolts.push({
              x1: node.x,
              y1: node.y,
              x2: p.x,
              y2: p.y,
              color: 4388251,
              life: 0.36,
              maxLife: 0.36,
              width: 2.6
            });
            latched++;
          }
          if (latched > 0) {
            playSfx("snare", { volume: 0.45, jitter: 0.12 });
            node.cooldown = cfg.cooldown;
            node.pulseGlow = 0.85;
          }
        }
      }
    }
    hasIncomingManualLink(nodeId) {
      return this.nodes.some((n) => n.manualLinks.includes(nodeId));
    }
    pickTarget(node, rangePx, comparator) {
      const candidates = this.pathogens.filter(
        (p) => p.hp > 0 && Math.hypot(p.x - node.x, p.y - node.y) <= rangePx
      );
      if (candidates.length === 0) return null;
      candidates.sort(comparator);
      return candidates[0];
    }
    fireC3bCascade(node, firstTarget, boosted) {
      const linkedC3bCount = node.links.filter((id) => {
        const n = this.nodes.find((x) => x.id === id);
        return n && n.type === "c3b" && !n.flipped;
      }).length;
      const maxBounces = 2 + linkedC3bCount + (boosted ? 1 : 0);
      const bounceRange = this.layout.hexSize * 3.1;
      const hitIds = /* @__PURE__ */ new Set();
      let prevX = node.x;
      let prevY = node.y;
      let current = firstTarget;
      playSfx("c3b", { volume: 0.55, jitter: 0.14 });
      for (let step = 0; step < maxBounces && current; step++) {
        hitIds.add(current.id);
        current.opsonizedTimer = 5.5;
        current.c3bStacks = Math.min(3, current.c3bStacks + 1);
        this.damagePathogen(current, 7 + linkedC3bCount * 2, false);
        this.bolts.push({
          x1: prevX,
          y1: prevY,
          x2: current.x,
          y2: current.y,
          color: 5174015,
          life: 0.24,
          maxLife: 0.24,
          width: step === 0 ? 3.2 : 2.2
        });
        prevX = current.x;
        prevY = current.y;
        let next = null;
        let bestDist = bounceRange;
        for (const candidate of this.pathogens) {
          if (candidate.hp <= 0 || hitIds.has(candidate.id)) continue;
          const d = Math.hypot(candidate.x - prevX, candidate.y - prevY);
          if (d < bestDist) {
            bestDist = d;
            next = candidate;
          }
        }
        current = next;
      }
    }
    fireMacRingSnap(node, target, boosted) {
      const isTagged = target.opsonizedTimer > 0;
      const linkedC3b = node.links.some((id) => {
        const n = this.nodes.find((x) => x.id === id);
        return n && n.type === "c3b" && !n.flipped;
      });
      this.bolts.push({
        x1: node.x,
        y1: node.y,
        x2: target.x,
        y2: target.y,
        color: 16760647,
        life: 0.2,
        maxLife: 0.2,
        width: isTagged ? 3.2 : 1.8
      });
      if (isTagged) {
        const segmentsAdded = boosted || linkedC3b ? 2 : 1;
        target.macSegments = Math.min(6, target.macSegments + segmentsAdded);
        target.macSnapFlash = 0.25;
        const snapRate = 0.85 + target.macSegments * 0.08;
        playSfx("mac_snap", { volume: 0.65, rate: snapRate });
        if (target.macSegments >= 6) {
          target.macSegments = 0;
          const poreDamage = target.isBoss ? 115 : target.type === "armored" ? 88 : 999;
          this.bursts.push({
            x: target.x,
            y: target.y,
            color: 16760647,
            radius: target.radius * 0.8,
            maxRadius: target.radius * 2.7,
            life: 0.42,
            maxLife: 0.42,
            isHex: true
          });
          this.damagePathogen(target, poreDamage, true);
        } else {
          this.damagePathogen(target, 10, false);
        }
      } else {
        playSfx("mac_snap", { volume: 0.3, rate: 0.7 });
        this.damagePathogen(target, 9, false);
      }
    }
    damagePathogen(p, amount, isMacPop) {
      if (p.hp <= 0) return;
      p.hp -= amount;
      p.hitFlash = 0.14;
      if (p.hp <= 0) {
        this.popPathogen(p, isMacPop);
      }
    }
    popPathogen(p, isMacPop) {
      p.hp = 0;
      this.poppedCount++;
      const bonusMult = isMacPop ? 1.25 : 1;
      const reward = Math.round(p.reward * bonusMult);
      const pts = Math.round(p.scoreValue * bonusMult);
      this.plasma += reward;
      this.score += pts;
      this.overloadCharge = Math.min(
        OVERLOAD_MAX_CHARGE,
        this.overloadCharge + (p.isBoss ? 30 : OVERLOAD_POP_CHARGE)
      );
      playSfx("pop", { volume: p.isBoss ? 0.95 : 0.72, rate: p.isBoss ? 0.72 : 1, jitter: 0.12 });
      if (p.isBoss) {
        this.cameras.main.shake(280, 0.011);
      }
      this.bursts.push({
        x: p.x,
        y: p.y,
        color: isMacPop ? 16760647 : 5174015,
        radius: p.radius * 0.5,
        maxRadius: p.radius * (p.isBoss ? 3.4 : 2.3),
        life: 0.45,
        maxLife: 0.45,
        isHex: true
      });
      this.bursts.push({
        x: p.x,
        y: p.y,
        color: 16735876,
        radius: p.radius * 0.3,
        maxRadius: p.radius * 1.9,
        life: 0.34,
        maxLife: 0.34,
        isHex: false
      });
      this.addFloatingText(
        p.x,
        p.y - 12,
        isMacPop ? `LYSED! +${reward}` : `+${reward} C3`,
        isMacPop ? "#ffbf47" : "#4ef2ff"
      );
      p.sprite?.destroy();
      this.pathogens = this.pathogens.filter((x) => x.id !== p.id);
    }
    updatePathogens(dt) {
      const survivors = [];
      for (const p of this.pathogens) {
        if (p.hp <= 0) continue;
        p.opsonizedTimer = Math.max(0, p.opsonizedTimer - dt);
        if (p.opsonizedTimer <= 0) {
          p.c3bStacks = 0;
        }
        p.snaredTimer = Math.max(0, p.snaredTimer - dt);
        if (p.snaredTimer <= 0) {
          p.snaredByNodeId = null;
        }
        p.macSnapFlash = Math.max(0, p.macSnapFlash - dt);
        p.siphonFlash = Math.max(0, p.siphonFlash - dt);
        p.hitFlash = Math.max(0, p.hitFlash - dt);
        p.wobblePhase += dt * (p.type === "runner" ? 12 : 6);
        let speedMult = 1;
        if (p.opsonizedTimer > 0) speedMult *= 0.55;
        if (p.snaredTimer > 0) speedMult *= p.isBoss ? 0.55 : 0.2;
        p.pathT += p.baseSpeed * speedMult * dt;
        const lane = LANE_HEX_PATHS[p.laneIndex] ?? LANE_HEX_PATHS[1];
        if (p.pathT >= lane.length - 1) {
          this.lives = Math.max(0, this.lives - p.damageToTissue);
          playSfx("breach", { volume: 0.85 });
          this.cameras.main.shake(180, 7e-3);
          this.addFloatingText(p.x - 16, p.y - 14, `-${p.damageToTissue} TISSUE`, "#ff4d79");
          p.sprite?.destroy();
          if (this.lives <= 0) {
            this.handleGameOver();
            return;
          }
          continue;
        }
        const pos = this.evaluateLanePosition(p.laneIndex, p.pathT);
        p.x = pos.x;
        p.y = pos.y + Math.sin(p.wobblePhase) * (p.isBoss ? 2.5 : 3.5);
        p.angle = pos.angle;
        if (p.sprite) {
          p.sprite.setPosition(p.x, p.y);
          p.sprite.setRotation(p.angle + Math.sin(p.wobblePhase * 0.7) * 0.08);
          if (p.hitFlash > 0) {
            p.sprite.setTint(16777215).setTintMode(import_phaser2.default.TintModes.FILL);
          } else if (p.siphonFlash > 0) {
            p.sprite.setTint(16769162).setTintMode(import_phaser2.default.TintModes.MULTIPLY);
          } else {
            p.sprite.clearTint().setTintMode(import_phaser2.default.TintModes.MULTIPLY);
          }
        }
        survivors.push(p);
      }
      this.pathogens = survivors;
    }
    updateEffects(dt) {
      for (let i = this.bolts.length - 1; i >= 0; i--) {
        this.bolts[i].life -= dt;
        if (this.bolts[i].life <= 0) this.bolts.splice(i, 1);
      }
      for (let i = this.bursts.length - 1; i >= 0; i--) {
        this.bursts[i].life -= dt;
        if (this.bursts[i].life <= 0) this.bursts.splice(i, 1);
      }
      for (let i = this.callouts.length - 1; i >= 0; i--) {
        const c = this.callouts[i];
        c.life -= dt;
        c.y += c.vy * dt;
        if (c.obj) {
          c.obj.setPosition(c.x, c.y);
          c.obj.setAlpha(Math.max(0, c.life / c.maxLife));
        }
        if (c.life <= 0) {
          c.obj?.destroy();
          this.callouts.splice(i, 1);
        }
      }
    }
    addFloatingText(x, y, text, color) {
      if (this.callouts.length > 22) return;
      const obj = this.add.text(x, y, text, {
        fontFamily: "ChakraPetch, sans-serif",
        fontSize: "13px",
        fontStyle: "bold",
        color,
        stroke: "#09040c",
        strokeThickness: 3
      }).setOrigin(0.5).setDepth(9);
      this.callouts.push({
        x,
        y,
        vy: -28,
        text,
        color,
        life: 0.9,
        maxLife: 0.9,
        obj
      });
    }
    handleVictory() {
      this.screen = "victory";
      playSfx("victory", { volume: 0.95 });
      const prevBest = getSavedRecords().highScore;
      const best = Math.max(prevBest, Math.floor(this.score));
      recordRunStats(this.score, WAVES.length, this.poppedCount).catch(() => {
      });
      this.ui.showEndModal(true, this.score, this.poppedCount, best, WAVES.length, WAVES.length);
      this.syncWindowState();
    }
    handleGameOver() {
      this.screen = "gameover";
      const prevBest = getSavedRecords().highScore;
      const best = Math.max(prevBest, Math.floor(this.score));
      recordRunStats(this.score, this.currentWaveIndex + 1, this.poppedCount).catch(() => {
      });
      this.ui.showEndModal(
        false,
        this.score,
        this.poppedCount,
        best,
        this.currentWaveIndex + 1,
        WAVES.length
      );
      this.syncWindowState();
    }
    renderFrame() {
      const w = this.scale.width;
      const h = this.scale.height;
      this.ambientGfx.clear();
      for (const c of this.ambientCells) {
        const cx = c.xNorm * w;
        const cy = c.yNorm * h + Math.sin(this.simTime * 1.3 + c.phase) * 8;
        this.ambientGfx.fillStyle(16731513, c.alpha);
        this.ambientGfx.fillCircle(cx, cy, c.radius);
        this.ambientGfx.lineStyle(1, 5174015, c.alpha * 0.55);
        this.ambientGfx.strokeCircle(cx, cy, c.radius * 1.45);
      }
      this.laneGfx.clear();
      for (let li = 0; li < LANE_HEX_PATHS.length; li++) {
        const lane = LANE_HEX_PATHS[li];
        const pts = lane.map((c) => hexToWorld(c.col, c.row, this.layout));
        this.laneGfx.lineStyle(this.layout.hexSize * 1.05, 5050405, 0.42);
        this.laneGfx.beginPath();
        this.laneGfx.moveTo(pts[0].x, pts[0].y);
        for (let i = 1; i < pts.length; i++) this.laneGfx.lineTo(pts[i].x, pts[i].y);
        this.laneGfx.strokePath();
        this.laneGfx.lineStyle(this.layout.hexSize * 0.42, 10362180, 0.28);
        this.laneGfx.beginPath();
        this.laneGfx.moveTo(pts[0].x, pts[0].y);
        for (let i = 1; i < pts.length; i++) this.laneGfx.lineTo(pts[i].x, pts[i].y);
        this.laneGfx.strokePath();
        const phase = (this.simTime * 0.9 + li * 0.33) % 1;
        for (let i = 0; i < pts.length - 1; i++) {
          const ax = import_phaser2.default.Math.Linear(pts[i].x, pts[i + 1].x, phase);
          const ay = import_phaser2.default.Math.Linear(pts[i].y, pts[i + 1].y, phase);
          const ang = Math.atan2(pts[i + 1].y - pts[i].y, pts[i + 1].x - pts[i].x);
          const sz = this.layout.hexSize * 0.18;
          this.laneGfx.lineStyle(1.6, 16743074, 0.34);
          this.laneGfx.beginPath();
          this.laneGfx.moveTo(ax - Math.cos(ang - 0.6) * sz, ay - Math.sin(ang - 0.6) * sz);
          this.laneGfx.lineTo(ax + Math.cos(ang) * sz * 0.4, ay + Math.sin(ang) * sz * 0.4);
          this.laneGfx.lineTo(ax - Math.cos(ang + 0.6) * sz, ay - Math.sin(ang + 0.6) * sz);
          this.laneGfx.strokePath();
        }
        const entry = pts[0];
        const exit = pts[pts.length - 1];
        this.laneGfx.fillStyle(16724838, 0.28);
        this.laneGfx.fillCircle(entry.x, entry.y, this.layout.hexSize * 0.55);
        this.laneGfx.lineStyle(2, 16735370, 0.72);
        this.laneGfx.strokeCircle(entry.x, entry.y, this.layout.hexSize * 0.55);
        this.laneGfx.fillStyle(5174015, 0.16);
        this.laneGfx.fillCircle(exit.x, exit.y, this.layout.hexSize * 0.55);
        this.laneGfx.lineStyle(2.2, 5174015, 0.75);
        this.laneGfx.strokeCircle(exit.x, exit.y, this.layout.hexSize * 0.55);
      }
      this.gridGfx.clear();
      const socketR = this.layout.hexSize * 0.88;
      for (let r = 0; r < GRID_ROWS; r++) {
        for (let c = 0; c < GRID_COLS; c++) {
          if (isLaneCell(c, r)) continue;
          const center = hexToWorld(c, r, this.layout);
          const corners = getPointyHexPoints(center.x, center.y, socketR);
          const occupied = Boolean(this.getNodeAt(c, r));
          const isHovered = this.screen === "playing" && this.hoveredHex?.col === c && this.hoveredHex?.row === r;
          this.gridGfx.fillStyle(occupied ? 1055789 : 856608, isHovered ? 0.68 : 0.42);
          this.gridGfx.fillPoints(corners, true);
          const borderCol = isHovered ? this.selectedTool === "flip" ? 16731513 : NODE_CONFIGS[this.selectedTool].color : 3898009;
          this.gridGfx.lineStyle(isHovered ? 2.4 : 1.1, borderCol, isHovered ? 0.92 : 0.34);
          this.gridGfx.strokePoints(corners, true);
        }
      }
      this.conduitGfx.clear();
      const drawnPairs = /* @__PURE__ */ new Set();
      for (const a of this.nodes) {
        for (const bId of a.links) {
          const b = this.nodes.find((n) => n.id === bId);
          if (!b) continue;
          const key = a.id < b.id ? `${a.id}-${b.id}` : `${b.id}-${a.id}`;
          const isManual = a.manualLinks.includes(b.id) || b.manualLinks.includes(a.id);
          if (drawnPairs.has(key)) continue;
          drawnPairs.add(key);
          const col = isManual ? 5174015 : 5679304;
          this.conduitGfx.lineStyle(isManual ? 4.2 : 2, col, isManual ? 0.55 : 0.28);
          this.conduitGfx.lineBetween(a.x, a.y, b.x, b.y);
          const t = (this.simTime * (isManual ? 1.4 : 0.75) + a.id * 0.21) % 1;
          const px = import_phaser2.default.Math.Linear(a.x, b.x, t);
          const py = import_phaser2.default.Math.Linear(a.y, b.y, t);
          this.conduitGfx.fillStyle(isManual ? 16760647 : 8320767, isManual ? 0.95 : 0.65);
          this.conduitGfx.fillCircle(px, py, isManual ? 3.8 : 2.3);
        }
      }
      if (this.dragSourceNode) {
        this.conduitGfx.lineStyle(3, 5174015, 0.85);
        this.conduitGfx.lineBetween(
          this.dragSourceNode.x,
          this.dragSourceNode.y,
          this.pointerWorld.x,
          this.pointerWorld.y
        );
      }
      this.fxGfx.clear();
      this.overlayGfx.clear();
      const activeBoss = this.getActiveBoss();
      const bossSiphonPx = BOSS_SIPHON_RANGE_HEX * this.layout.hexSize * 1.73;
      for (const node of this.nodes) {
        if (node.flipped) {
          const r = this.layout.hexSize * (0.94 + Math.sin(this.simTime * 7) * 0.07);
          const pts = getPointyHexPoints(node.x, node.y, r);
          this.fxGfx.lineStyle(2.8, 16760647, 0.9);
          this.fxGfx.strokePoints(pts, true);
        } else if (activeBoss && Math.hypot(node.x - activeBoss.x, node.y - activeBoss.y) <= bossSiphonPx) {
          const pulse = 0.55 + 0.45 * Math.sin(this.simTime * 8);
          const r = this.layout.hexSize * (0.98 + pulse * 0.12);
          const pts = getPointyHexPoints(node.x, node.y, r);
          this.fxGfx.lineStyle(2.4, 16731513, 0.45 + pulse * 0.5);
          this.fxGfx.strokePoints(pts, true);
        }
      }
      for (const p of this.pathogens) {
        if (p.opsonizedTimer > 0) {
          const haloR = p.radius * 1.28;
          this.fxGfx.lineStyle(2, 5174015, 0.72);
          this.fxGfx.strokeCircle(p.x, p.y, haloR);
          const tagCount = 3 + p.c3bStacks;
          for (let i = 0; i < tagCount; i++) {
            const a = this.simTime * 3.2 + i * Math.PI * 2 / tagCount;
            const tx = p.x + Math.cos(a) * haloR;
            const ty = p.y + Math.sin(a) * haloR;
            this.fxGfx.fillStyle(8320767, 0.95);
            this.fxGfx.fillCircle(tx, ty, 3.2);
          }
        }
        if (p.snaredTimer > 0 && p.snaredByNodeId !== null) {
          const snareNode = this.nodes.find((n) => n.id === p.snaredByNodeId);
          if (snareNode) {
            this.fxGfx.lineStyle(2.2, 4388251, 0.65);
            this.fxGfx.lineBetween(snareNode.x, snareNode.y, p.x, p.y);
          }
          this.fxGfx.lineStyle(2, 4388251, 0.8);
          this.fxGfx.strokeCircle(p.x, p.y, p.radius * 1.05);
        }
        if (p.macSegments > 0) {
          const hexR = p.radius * (p.macSnapFlash > 0 ? 1.52 : 1.38);
          const corners = getPointyHexPoints(p.x, p.y, hexR);
          this.fxGfx.lineStyle(p.macSnapFlash > 0 ? 5.2 : 3.6, 16760647, 0.98);
          for (let seg = 0; seg < p.macSegments; seg++) {
            const c0 = corners[seg % 6];
            const c1 = corners[(seg + 1) % 6];
            this.fxGfx.lineBetween(c0.x, c0.y, c1.x, c1.y);
            this.fxGfx.fillStyle(16777215, 0.95);
            this.fxGfx.fillCircle(c0.x, c0.y, 2.8);
          }
        }
        if (p.hp < p.maxHp || p.isBoss) {
          const barW = p.isBoss ? p.radius * 1.9 : p.radius * 1.55;
          const barH = p.isBoss ? 6 : 4;
          const bx = p.x - barW * 0.5;
          const by = p.y - p.radius - 10;
          const ratio = Math.max(0, p.hp / p.maxHp);
          this.overlayGfx.fillStyle(722192, 0.8);
          this.overlayGfx.fillRect(bx - 1, by - 1, barW + 2, barH + 2);
          this.overlayGfx.fillStyle(p.isBoss ? 16731513 : 4388251, 0.95);
          this.overlayGfx.fillRect(bx, by, barW * ratio, barH);
        }
      }
      for (const b of this.bolts) {
        const alpha = Math.max(0, b.life / b.maxLife);
        this.fxGfx.lineStyle(b.width, b.color, alpha);
        this.fxGfx.lineBetween(b.x1, b.y1, b.x2, b.y2);
      }
      for (const burst of this.bursts) {
        const progress = 1 - burst.life / burst.maxLife;
        const r = import_phaser2.default.Math.Linear(burst.radius, burst.maxRadius, progress);
        const alpha = Math.max(0, 1 - progress);
        this.fxGfx.lineStyle(3.5 * alpha + 1, burst.color, alpha);
        if (burst.isHex) {
          const pts = getPointyHexPoints(burst.x, burst.y, r);
          this.fxGfx.strokePoints(pts, true);
        } else {
          this.fxGfx.strokeCircle(burst.x, burst.y, r);
        }
      }
      if (this.screen === "playing" && !this.paused && this.hoveredHex && this.selectedTool !== "flip" && isBuildableSocket(this.hoveredHex.col, this.hoveredHex.row) && !this.getNodeAt(this.hoveredHex.col, this.hoveredHex.row)) {
        const pos = hexToWorld(this.hoveredHex.col, this.hoveredHex.row, this.layout);
        const cfg = NODE_CONFIGS[this.selectedTool];
        const rangePx = cfg.rangeHex * this.layout.hexSize * 1.73;
        this.overlayGfx.lineStyle(1.6, cfg.color, 0.36);
        this.overlayGfx.strokeCircle(pos.x, pos.y, rangePx);
        this.overlayGfx.fillStyle(cfg.color, 0.06);
        this.overlayGfx.fillCircle(pos.x, pos.y, rangePx);
      }
    }
    syncHud() {
      const boss = this.getActiveBoss();
      const flippedCount = this.nodes.filter((n) => n.flipped).length;
      const activeSiphonBonus = boss && flippedCount > 0 ? flippedCount * 9 : 0;
      this.ui.updateHud({
        plasma: this.plasma,
        trickleRate: PASSIVE_TRICKLE_PER_SEC + activeSiphonBonus,
        wave: Math.min(WAVES.length, this.currentWaveIndex + 1),
        totalWaves: WAVES.length,
        lives: this.lives,
        score: this.score,
        overloadCharge: this.overloadCharge,
        selectedTool: this.selectedTool,
        paused: this.paused,
        boss: boss ? {
          name: PATHOGEN_CONFIGS[boss.type].label,
          hp: boss.hp,
          maxHp: boss.maxHp
        } : null
      });
    }
    buildStateSnapshot() {
      const flippedNodes = this.nodes.filter((n) => n.flipped).length;
      return {
        screen: this.screen,
        score: Math.floor(this.score),
        lives: this.lives,
        plasma: Math.floor(this.plasma),
        wave: Math.min(WAVES.length, this.currentWaveIndex + 1),
        totalWaves: WAVES.length,
        overloadCharge: Math.floor(this.overloadCharge),
        selectedTool: this.selectedTool,
        nodeCount: this.nodes.length,
        pathogenCount: this.pathogens.length,
        poppedCount: this.poppedCount,
        bossActive: Boolean(this.getActiveBoss()),
        paused: this.paused,
        player: {
          x: Math.round(this.scale.width * 0.5),
          y: Math.round(this.scale.height * 0.5),
          nodes: this.nodes.length,
          flippedNodes
        }
      };
    }
    syncWindowState() {
      if (window.game) {
        window.game.state = this.buildStateSnapshot();
      }
    }
    registerWindowHandle() {
      window.game = {
        state: this.buildStateSnapshot(),
        sim: (seconds) => {
          const steps = Math.max(1, Math.round(seconds * 60));
          const dt = seconds / steps;
          for (let i = 0; i < steps; i++) {
            this.stepSimulation(dt);
          }
          this.renderFrame();
          this.syncWindowState();
        },
        pause: () => {
          this.paused = true;
          this.syncHud();
          this.syncWindowState();
        },
        resume: () => {
          this.paused = false;
          this.syncHud();
          this.syncWindowState();
        },
        startGame: () => this.startGame(),
        selectTool: (tool) => this.selectTool(tool),
        triggerOverload: () => this.triggerOverload(),
        placeNodeAt: (col, row, type) => this.placeNodeAt(col, row, type),
        flipNodesNearBoss: () => this.flipNodesNearBoss()
      };
    }
  };

  // src/main.ts
  async function boot() {
    try {
      await document.fonts.ready;
    } catch {
    }
    const container = document.getElementById("game-container") ?? void 0;
    const config = {
      type: import_phaser3.default.AUTO,
      parent: container,
      width: window.innerWidth,
      height: window.innerHeight,
      backgroundColor: "#12060d",
      scale: {
        mode: import_phaser3.default.Scale.RESIZE,
        autoCenter: import_phaser3.default.Scale.NO_CENTER
      },
      render: {
        antialias: true,
        mipmapFilter: "LINEAR_MIPMAP_LINEAR"
      },
      scene: [GameScene]
    };
    const game = new import_phaser3.default.Game(config);
    game.canvas?.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
    });
  }
  boot();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLUNrZm50VC9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uL3NyYy9tYWluLnRzIiwgIi4uL3NyYy9zY2VuZXMvR2FtZVNjZW5lLnRzIiwgIi4uL3NyYy9jb25maWcudHMiLCAiLi4vc3JjL2hleEdyaWQudHMiLCAiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybS50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvLnRzIiwgIi4uL3NyYy9hdWRpby50cyIsICIuLi9zcmMvc3RvcmFnZS50cyIsICIuLi9zcmMvdWkudHMiXSwKICAic291cmNlc0NvbnRlbnQiOiBbIm1vZHVsZS5leHBvcnRzID0gZ2xvYmFsVGhpcy5QaGFzZXI7XG4iLCAiaW1wb3J0IFBoYXNlciBmcm9tICdwaGFzZXInO1xuaW1wb3J0IHsgR2FtZVNjZW5lIH0gZnJvbSAnLi9zY2VuZXMvR2FtZVNjZW5lJztcblxuYXN5bmMgZnVuY3Rpb24gYm9vdCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgdHJ5IHtcbiAgICBhd2FpdCBkb2N1bWVudC5mb250cy5yZWFkeTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gUHJvY2VlZCBldmVuIGlmIEZvbnRGYWNlU2V0IHJlYWRpbmVzcyBpcyB1bmF2YWlsYWJsZVxuICB9XG5cbiAgY29uc3QgY29udGFpbmVyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2dhbWUtY29udGFpbmVyJykgPz8gdW5kZWZpbmVkO1xuXG4gIGNvbnN0IGNvbmZpZzogUGhhc2VyLlR5cGVzLkNvcmUuR2FtZUNvbmZpZyA9IHtcbiAgICB0eXBlOiBQaGFzZXIuQVVUTyxcbiAgICBwYXJlbnQ6IGNvbnRhaW5lcixcbiAgICB3aWR0aDogd2luZG93LmlubmVyV2lkdGgsXG4gICAgaGVpZ2h0OiB3aW5kb3cuaW5uZXJIZWlnaHQsXG4gICAgYmFja2dyb3VuZENvbG9yOiAnIzEyMDYwZCcsXG4gICAgc2NhbGU6IHtcbiAgICAgIG1vZGU6IFBoYXNlci5TY2FsZS5SRVNJWkUsXG4gICAgICBhdXRvQ2VudGVyOiBQaGFzZXIuU2NhbGUuTk9fQ0VOVEVSLFxuICAgIH0sXG4gICAgcmVuZGVyOiB7XG4gICAgICBhbnRpYWxpYXM6IHRydWUsXG4gICAgICBtaXBtYXBGaWx0ZXI6ICdMSU5FQVJfTUlQTUFQX0xJTkVBUicsXG4gICAgfSxcbiAgICBzY2VuZTogW0dhbWVTY2VuZV0sXG4gIH07XG5cbiAgY29uc3QgZ2FtZSA9IG5ldyBQaGFzZXIuR2FtZShjb25maWcpO1xuXG4gIC8vIEd1YXJkIFdlYkdMIGNvbnRleHQgbG9zcyBncmFjZWZ1bGx5XG4gIGdhbWUuY2FudmFzPy5hZGRFdmVudExpc3RlbmVyKCd3ZWJnbGNvbnRleHRsb3N0JywgKGUpID0+IHtcbiAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gIH0pO1xufVxuXG5ib290KCk7XG4iLCAiaW1wb3J0IFBoYXNlciBmcm9tICdwaGFzZXInO1xuaW1wb3J0IHtcbiAgQk9TU19TSVBIT05fUkFOR0VfSEVYLFxuICBHUklEX0NPTFMsXG4gIEdSSURfUk9XUyxcbiAgTk9ERV9DT05GSUdTLFxuICBPVkVSTE9BRF9NQVhfQ0hBUkdFLFxuICBPVkVSTE9BRF9QQVNTSVZFX1BFUl9TRUMsXG4gIE9WRVJMT0FEX1BPUF9DSEFSR0UsXG4gIE9WRVJMT0FEX1NJUEhPTl9DSEFSR0UsXG4gIFBBU1NJVkVfVFJJQ0tMRV9QRVJfU0VDLFxuICBQQVRIT0dFTl9DT05GSUdTLFxuICBTVEFSVElOR19MSVZFUyxcbiAgU1RBUlRJTkdfUExBU01BLFxuICBXQVZFUyxcbiAgV0lSRV9NQVhfSEVYX0RJU1QsXG59IGZyb20gJy4uL2NvbmZpZyc7XG5pbXBvcnQge1xuICBCb2FyZExheW91dCxcbiAgY29tcHV0ZUJvYXJkTGF5b3V0LFxuICBnZXRQb2ludHlIZXhQb2ludHMsXG4gIGhleERpc3RhbmNlLFxuICBoZXhUb1dvcmxkLFxuICBpc0J1aWxkYWJsZVNvY2tldCxcbiAgaXNMYW5lQ2VsbCxcbiAgTEFORV9IRVhfUEFUSFMsXG4gIHdvcmxkVG9OZWFyZXN0SGV4LFxufSBmcm9tICcuLi9oZXhHcmlkJztcbmltcG9ydCB7IHBsYXlTZngsIHByZWxvYWRBdWRpbywgdW5sb2NrQW5kU3RhcnRCZ20gfSBmcm9tICcuLi9hdWRpbyc7XG5pbXBvcnQgeyBnZXRTYXZlZFJlY29yZHMsIGh5ZHJhdGVTYXZlLCByZWNvcmRSdW5TdGF0cyB9IGZyb20gJy4uL3N0b3JhZ2UnO1xuaW1wb3J0IHtcbiAgQm9sdEVmZmVjdCxcbiAgQ2lyY3VpdE5vZGUsXG4gIEZsb2F0aW5nQ2FsbG91dCxcbiAgR2FtZVN0YXRlU25hcHNob3QsXG4gIEhleENvb3JkLFxuICBOb2RlVHlwZSxcbiAgUGF0aG9nZW4sXG4gIFBhdGhvZ2VuVHlwZSxcbiAgUG9wQnVyc3QsXG4gIFNjcmVlblN0YXRlLFxuICBUb29sVHlwZSxcbn0gZnJvbSAnLi4vdHlwZXMnO1xuaW1wb3J0IHsgR2FtZVVJIH0gZnJvbSAnLi4vdWknO1xuXG5pbnRlcmZhY2UgQW1iaWVudENlbGwge1xuICB4Tm9ybTogbnVtYmVyO1xuICB5Tm9ybTogbnVtYmVyO1xuICB2eDogbnVtYmVyO1xuICByYWRpdXM6IG51bWJlcjtcbiAgYWxwaGE6IG51bWJlcjtcbiAgcGhhc2U6IG51bWJlcjtcbn1cblxuZXhwb3J0IGNsYXNzIEdhbWVTY2VuZSBleHRlbmRzIFBoYXNlci5TY2VuZSB7XG4gIHByaXZhdGUgdWkhOiBHYW1lVUk7XG4gIHByaXZhdGUgbGF5b3V0ITogQm9hcmRMYXlvdXQ7XG5cbiAgLy8gR3JhcGhpY3MgJiBEaXNwbGF5IGxheWVyc1xuICBwcml2YXRlIGJnSW1hZ2UhOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHByaXZhdGUgYW1iaWVudEdmeCE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBsYW5lR2Z4ITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIGdyaWRHZnghOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgY29uZHVpdEdmeCE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBmeEdmeCE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBvdmVybGF5R2Z4ITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuXG4gIC8vIEdhbWUgc3RhdGVcbiAgcHJpdmF0ZSBzY3JlZW46IFNjcmVlblN0YXRlID0gJ3RpdGxlJztcbiAgcHJpdmF0ZSBwYXVzZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBwbGFzbWEgPSBTVEFSVElOR19QTEFTTUE7XG4gIHByaXZhdGUgbGl2ZXMgPSBTVEFSVElOR19MSVZFUztcbiAgcHJpdmF0ZSBzY29yZSA9IDA7XG4gIHByaXZhdGUgcG9wcGVkQ291bnQgPSAwO1xuICBwcml2YXRlIG92ZXJsb2FkQ2hhcmdlID0gMzU7XG4gIHByaXZhdGUgc2VsZWN0ZWRUb29sOiBUb29sVHlwZSA9ICdjM2InO1xuICBwcml2YXRlIHNpbVRpbWUgPSAwO1xuXG4gIC8vIFdhdmUgcHJvZ3Jlc3Npb25cbiAgcHJpdmF0ZSBjdXJyZW50V2F2ZUluZGV4ID0gMDtcbiAgcHJpdmF0ZSB3YXZlRWxhcHNlZCA9IDA7XG4gIHByaXZhdGUgc3Bhd25lZEluZGljZXM6IFNldDxudW1iZXI+ID0gbmV3IFNldCgpO1xuICBwcml2YXRlIHdhdmVJbnRlcm1pc3Npb24gPSAwO1xuXG4gIC8vIEVudGl0aWVzXG4gIHByaXZhdGUgbmV4dElkID0gMTtcbiAgcHJpdmF0ZSBub2RlczogQ2lyY3VpdE5vZGVbXSA9IFtdO1xuICBwcml2YXRlIHBhdGhvZ2VuczogUGF0aG9nZW5bXSA9IFtdO1xuICBwcml2YXRlIGJvbHRzOiBCb2x0RWZmZWN0W10gPSBbXTtcbiAgcHJpdmF0ZSBidXJzdHM6IFBvcEJ1cnN0W10gPSBbXTtcbiAgcHJpdmF0ZSBjYWxsb3V0czogRmxvYXRpbmdDYWxsb3V0W10gPSBbXTtcbiAgcHJpdmF0ZSBhbWJpZW50Q2VsbHM6IEFtYmllbnRDZWxsW10gPSBbXTtcblxuICAvLyBJbnB1dCBpbnRlcmFjdGlvbiBzdGF0ZVxuICBwcml2YXRlIGhvdmVyZWRIZXg6IEhleENvb3JkIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgZHJhZ1NvdXJjZU5vZGU6IENpcmN1aXROb2RlIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgcG9pbnRlcldvcmxkOiB7IHg6IG51bWJlcjsgeTogbnVtYmVyIH0gPSB7IHg6IDAsIHk6IDAgfTtcblxuICAvLyBCb3VuZCByZXNpemUgbGlzdGVuZXIgcmVmZXJlbmNlIGZvciBjbGVhbiBzaHV0ZG93blxuICBwcml2YXRlIG9uUmVzaXplQm91bmQhOiAoZ2FtZVNpemU6IFBoYXNlci5TdHJ1Y3RzLlNpemUpID0+IHZvaWQ7XG4gIHByaXZhdGUgb25LZXlEb3duQm91bmQhOiAoZTogS2V5Ym9hcmRFdmVudCkgPT4gdm9pZDtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICBzdXBlcih7IGtleTogJ0dhbWVTY2VuZScgfSk7XG4gIH1cblxuICBwcmVsb2FkKCk6IHZvaWQge1xuICAgIHRoaXMubG9hZC5pbWFnZSgncGxhc21hX2JnJywgJ2Fzc2V0cy9iYWNrZ3JvdW5kcy9wbGFzbWFfYmcucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdiYWN0ZXJpdW1fY29jY3VzJywgJ2Fzc2V0cy9zcHJpdGVzL2JhY3Rlcml1bV9jb2NjdXMucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdiYWN0ZXJpdW1fcnVubmVyJywgJ2Fzc2V0cy9zcHJpdGVzL2JhY3Rlcml1bV9ydW5uZXIucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdiYWN0ZXJpdW1fYXJtb3JlZCcsICdhc3NldHMvc3ByaXRlcy9iYWN0ZXJpdW1fYXJtb3JlZC5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2Jvc3NfbGV2aWF0aGFuJywgJ2Fzc2V0cy9zcHJpdGVzL2Jvc3NfbGV2aWF0aGFuLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnbm9kZV9jM2InLCAnYXNzZXRzL3Nwcml0ZXMvbm9kZV9jM2IucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdub2RlX21hYycsICdhc3NldHMvc3ByaXRlcy9ub2RlX21hYy5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ25vZGVfc25hcmUnLCAnYXNzZXRzL3Nwcml0ZXMvbm9kZV9zbmFyZS5wbmcnKTtcbiAgfVxuXG4gIGNyZWF0ZSgpOiB2b2lkIHtcbiAgICAvLyBSZXNldCBwZXItcnVuIGNvbGxlY3Rpb25zIGNsZWFubHkgKFBoYXNlciByZXVzZXMgU2NlbmUgaW5zdGFuY2VzKVxuICAgIHRoaXMubm9kZXMgPSBbXTtcbiAgICB0aGlzLnBhdGhvZ2VucyA9IFtdO1xuICAgIHRoaXMuYm9sdHMgPSBbXTtcbiAgICB0aGlzLmJ1cnN0cyA9IFtdO1xuICAgIHRoaXMuY2FsbG91dHMgPSBbXTtcbiAgICB0aGlzLnNwYXduZWRJbmRpY2VzLmNsZWFyKCk7XG4gICAgdGhpcy5kcmFnU291cmNlTm9kZSA9IG51bGw7XG4gICAgdGhpcy5ob3ZlcmVkSGV4ID0gbnVsbDtcblxuICAgIHRoaXMubGF5b3V0ID0gY29tcHV0ZUJvYXJkTGF5b3V0KHRoaXMuc2NhbGUud2lkdGgsIHRoaXMuc2NhbGUuaGVpZ2h0KTtcblxuICAgIC8vIExheWVyZWQgdmlzdWFsIHN0YWNrXG4gICAgdGhpcy5iZ0ltYWdlID0gdGhpcy5hZGQuaW1hZ2UodGhpcy5zY2FsZS53aWR0aCAqIDAuNSwgdGhpcy5zY2FsZS5oZWlnaHQgKiAwLjUsICdwbGFzbWFfYmcnKS5zZXREZXB0aCgwKTtcbiAgICB0aGlzLmFtYmllbnRHZnggPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDEpO1xuICAgIHRoaXMubGFuZUdmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoMik7XG4gICAgdGhpcy5ncmlkR2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCgzKTtcbiAgICB0aGlzLmNvbmR1aXRHZnggPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDQpO1xuICAgIC8vIE5vZGVzIHNwcml0ZXMgYXQgZGVwdGggNSwgUGF0aG9nZW5zIGF0IGRlcHRoIDZcbiAgICB0aGlzLmZ4R2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCg3KTtcbiAgICB0aGlzLm92ZXJsYXlHZnggPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDgpO1xuXG4gICAgdGhpcy5pbml0QW1iaWVudENlbGxzKCk7XG4gICAgdGhpcy5hcHBseVJlc3BvbnNpdmVMYXlvdXQoKTtcblxuICAgIC8vIEluaXRpYWxpemUgRE9NIFVJXG4gICAgdGhpcy51aSA9IG5ldyBHYW1lVUkoe1xuICAgICAgb25TdGFydDogKCkgPT4gdGhpcy5zdGFydEdhbWUoKSxcbiAgICAgIG9uUmVzdGFydDogKCkgPT4gdGhpcy5zdGFydEdhbWUoKSxcbiAgICAgIG9uU2VsZWN0VG9vbDogKHRvb2wpID0+IHRoaXMuc2VsZWN0VG9vbCh0b29sKSxcbiAgICAgIG9uVHJpZ2dlck92ZXJsb2FkOiAoKSA9PiB7XG4gICAgICAgIHRoaXMudHJpZ2dlck92ZXJsb2FkKCk7XG4gICAgICB9LFxuICAgICAgb25Ub2dnbGVQYXVzZTogKCkgPT4gdGhpcy50b2dnbGVQYXVzZSgpLFxuICAgIH0pO1xuXG4gICAgLy8gSHlkcmF0ZSBzYXZlZCByZWNvcmRzICYgcHJlbG9hZCBhdWRpb1xuICAgIGh5ZHJhdGVTYXZlKCkuY2F0Y2goKCkgPT4ge30pO1xuICAgIHByZWxvYWRBdWRpbygpLmNhdGNoKCgpID0+IHt9KTtcblxuICAgIC8vIElucHV0IGxpc3RlbmVyc1xuICAgIHRoaXMuaW5wdXQub24oJ3BvaW50ZXJtb3ZlJywgKHBvaW50ZXI6IFBoYXNlci5JbnB1dC5Qb2ludGVyKSA9PiB7XG4gICAgICB0aGlzLnBvaW50ZXJXb3JsZC54ID0gcG9pbnRlci54O1xuICAgICAgdGhpcy5wb2ludGVyV29ybGQueSA9IHBvaW50ZXIueTtcbiAgICAgIHRoaXMuaG92ZXJlZEhleCA9IHdvcmxkVG9OZWFyZXN0SGV4KHBvaW50ZXIueCwgcG9pbnRlci55LCB0aGlzLmxheW91dCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmlucHV0Lm9uKCdwb2ludGVyZG93bicsIChwb2ludGVyOiBQaGFzZXIuSW5wdXQuUG9pbnRlcikgPT4ge1xuICAgICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5wYXVzZWQpIHJldHVybjtcbiAgICAgIHVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICB0aGlzLnBvaW50ZXJXb3JsZC54ID0gcG9pbnRlci54O1xuICAgICAgdGhpcy5wb2ludGVyV29ybGQueSA9IHBvaW50ZXIueTtcbiAgICAgIGNvbnN0IGhleCA9IHdvcmxkVG9OZWFyZXN0SGV4KHBvaW50ZXIueCwgcG9pbnRlci55LCB0aGlzLmxheW91dCk7XG4gICAgICB0aGlzLmhvdmVyZWRIZXggPSBoZXg7XG4gICAgICBpZiAoIWhleCkgcmV0dXJuO1xuXG4gICAgICBjb25zdCBleGlzdGluZyA9IHRoaXMuZ2V0Tm9kZUF0KGhleC5jb2wsIGhleC5yb3cpO1xuICAgICAgaWYgKGV4aXN0aW5nKSB7XG4gICAgICAgIGlmICh0aGlzLnNlbGVjdGVkVG9vbCA9PT0gJ2ZsaXAnKSB7XG4gICAgICAgICAgdGhpcy50b2dnbGVOb2RlRmxpcChleGlzdGluZyk7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgLy8gQmVnaW4gcG90ZW50aWFsIGNvbmR1aXQgd2lyZSBkcmFnOyBpZiByZWxlYXNlZCBvbiBzYW1lIG5vZGUsIGZsaXAgaXQgaWYgbmVhciBib3NzXG4gICAgICAgICAgdGhpcy5kcmFnU291cmNlTm9kZSA9IGV4aXN0aW5nO1xuICAgICAgICB9XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cblxuICAgICAgaWYgKHRoaXMuc2VsZWN0ZWRUb29sICE9PSAnZmxpcCcgJiYgaXNCdWlsZGFibGVTb2NrZXQoaGV4LmNvbCwgaGV4LnJvdykpIHtcbiAgICAgICAgdGhpcy5wbGFjZU5vZGVBdChoZXguY29sLCBoZXgucm93LCB0aGlzLnNlbGVjdGVkVG9vbCk7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICB0aGlzLmlucHV0Lm9uKCdwb2ludGVydXAnLCAocG9pbnRlcjogUGhhc2VyLklucHV0LlBvaW50ZXIpID0+IHtcbiAgICAgIGlmICghdGhpcy5kcmFnU291cmNlTm9kZSkgcmV0dXJuO1xuICAgICAgY29uc3Qgc3JjID0gdGhpcy5kcmFnU291cmNlTm9kZTtcbiAgICAgIHRoaXMuZHJhZ1NvdXJjZU5vZGUgPSBudWxsO1xuICAgICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5wYXVzZWQpIHJldHVybjtcblxuICAgICAgY29uc3QgaGV4ID0gd29ybGRUb05lYXJlc3RIZXgocG9pbnRlci54LCBwb2ludGVyLnksIHRoaXMubGF5b3V0KTtcbiAgICAgIGlmICghaGV4KSByZXR1cm47XG5cbiAgICAgIGNvbnN0IGRzdCA9IHRoaXMuZ2V0Tm9kZUF0KGhleC5jb2wsIGhleC5yb3cpO1xuICAgICAgaWYgKGRzdCAmJiBkc3QuaWQgIT09IHNyYy5pZCkge1xuICAgICAgICB0aGlzLndpcmVOb2RlcyhzcmMsIGRzdCk7XG4gICAgICB9IGVsc2UgaWYgKGRzdCAmJiBkc3QuaWQgPT09IHNyYy5pZCkge1xuICAgICAgICAvLyBRdWljayB0YXAgb24gYW4gZXhpc3Rpbmcgbm9kZSBmbGlwcyBpdHMgcG9sYXJpdHkhXG4gICAgICAgIHRoaXMudG9nZ2xlTm9kZUZsaXAoc3JjKTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIC8vIEtleWJvYXJkIHNob3J0Y3V0c1xuICAgIHRoaXMub25LZXlEb3duQm91bmQgPSAoZTogS2V5Ym9hcmRFdmVudCkgPT4ge1xuICAgICAgaWYgKHRoaXMuc2NyZWVuID09PSAndGl0bGUnICYmIChlLmNvZGUgPT09ICdTcGFjZScgfHwgZS5jb2RlID09PSAnRW50ZXInKSkge1xuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIHRoaXMuc3RhcnRHYW1lKCk7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG4gICAgICBpZiAoZS5rZXkgPT09ICcxJykgdGhpcy5zZWxlY3RUb29sKCdjM2InKTtcbiAgICAgIGVsc2UgaWYgKGUua2V5ID09PSAnMicpIHRoaXMuc2VsZWN0VG9vbCgnbWFjJyk7XG4gICAgICBlbHNlIGlmIChlLmtleSA9PT0gJzMnKSB0aGlzLnNlbGVjdFRvb2woJ3NuYXJlJyk7XG4gICAgICBlbHNlIGlmIChlLmtleSA9PT0gJ2YnIHx8IGUua2V5ID09PSAnRicpIHtcbiAgICAgICAgY29uc3QgZmxpcHBlZCA9IHRoaXMuZmxpcE5vZGVzTmVhckJvc3MoKTtcbiAgICAgICAgaWYgKGZsaXBwZWQgPT09IDApIHtcbiAgICAgICAgICB0aGlzLnNlbGVjdFRvb2woJ2ZsaXAnKTtcbiAgICAgICAgfVxuICAgICAgfSBlbHNlIGlmIChlLmNvZGUgPT09ICdTcGFjZScpIHtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICB0aGlzLnRyaWdnZXJPdmVybG9hZCgpO1xuICAgICAgfSBlbHNlIGlmIChlLmtleSA9PT0gJ3AnIHx8IGUua2V5ID09PSAnUCcgfHwgZS5jb2RlID09PSAnRXNjYXBlJykge1xuICAgICAgICB0aGlzLnRvZ2dsZVBhdXNlKCk7XG4gICAgICB9XG4gICAgfTtcbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIHRoaXMub25LZXlEb3duQm91bmQpO1xuXG4gICAgLy8gUmVzaXplIGhhbmRsaW5nXG4gICAgdGhpcy5vblJlc2l6ZUJvdW5kID0gKCkgPT4ge1xuICAgICAgdGhpcy5hcHBseVJlc3BvbnNpdmVMYXlvdXQoKTtcbiAgICB9O1xuICAgIHRoaXMuc2NhbGUub24oJ3Jlc2l6ZScsIHRoaXMub25SZXNpemVCb3VuZCk7XG5cbiAgICB0aGlzLmV2ZW50cy5vbmNlKCdzaHV0ZG93bicsICgpID0+IHtcbiAgICAgIHRoaXMuc2NhbGUub2ZmKCdyZXNpemUnLCB0aGlzLm9uUmVzaXplQm91bmQpO1xuICAgICAgd2luZG93LnJlbW92ZUV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCB0aGlzLm9uS2V5RG93bkJvdW5kKTtcbiAgICB9KTtcblxuICAgIC8vIFNldHVwIGF0dHJhY3RpdmUgbGl2ZSBkZW1vIGNpcmN1aXQgb24gdGhlIHRpdGxlIHNjcmVlblxuICAgIHRoaXMuc2V0dXBUaXRsZURlbW8oKTtcbiAgICB0aGlzLnVpLnNldFNjcmVlbigndGl0bGUnKTtcbiAgICB0aGlzLnJlZ2lzdGVyV2luZG93SGFuZGxlKCk7XG4gIH1cblxuICBwcml2YXRlIGluaXRBbWJpZW50Q2VsbHMoKTogdm9pZCB7XG4gICAgdGhpcy5hbWJpZW50Q2VsbHMgPSBbXTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDI0OyBpKyspIHtcbiAgICAgIHRoaXMuYW1iaWVudENlbGxzLnB1c2goe1xuICAgICAgICB4Tm9ybTogTWF0aC5yYW5kb20oKSxcbiAgICAgICAgeU5vcm06IE1hdGgucmFuZG9tKCksXG4gICAgICAgIHZ4OiAwLjAxMiArIE1hdGgucmFuZG9tKCkgKiAwLjAyMixcbiAgICAgICAgcmFkaXVzOiAzICsgTWF0aC5yYW5kb20oKSAqIDYsXG4gICAgICAgIGFscGhhOiAwLjA4ICsgTWF0aC5yYW5kb20oKSAqIDAuMTQsXG4gICAgICAgIHBoYXNlOiBNYXRoLnJhbmRvbSgpICogTWF0aC5QSSAqIDIsXG4gICAgICB9KTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHNldHVwVGl0bGVEZW1vKCk6IHZvaWQge1xuICAgIHRoaXMuY2xlYXJFbnRpdGllcygpO1xuICAgIHRoaXMuc2NyZWVuID0gJ3RpdGxlJztcbiAgICAvLyBQbGFjZSBhbiBhdHRyYWN0aXZlIHN0YXJ0ZXIgZGVtb25zdHJhdGlvbiBjaXJjdWl0IG9uIHRoZSBsaXZlIGJhY2tncm91bmRcbiAgICB0aGlzLnNwYXduTm9kZUludGVybmFsKDMsIDIsICdjM2InLCB0cnVlKTtcbiAgICB0aGlzLnNwYXduTm9kZUludGVybmFsKDQsIDIsICdtYWMnLCB0cnVlKTtcbiAgICB0aGlzLnNwYXduTm9kZUludGVybmFsKDUsIDQsICdjM2InLCB0cnVlKTtcbiAgICB0aGlzLnNwYXduTm9kZUludGVybmFsKDYsIDQsICdtYWMnLCB0cnVlKTtcbiAgICB0aGlzLnNwYXduTm9kZUludGVybmFsKDQsIDQsICdzbmFyZScsIHRydWUpO1xuICAgIGlmICh0aGlzLm5vZGVzLmxlbmd0aCA+PSAyKSB7XG4gICAgICB0aGlzLm5vZGVzWzBdLm1hbnVhbExpbmtzLnB1c2godGhpcy5ub2Rlc1sxXS5pZCk7XG4gICAgfVxuICAgIGlmICh0aGlzLm5vZGVzLmxlbmd0aCA+PSA0KSB7XG4gICAgICB0aGlzLm5vZGVzWzJdLm1hbnVhbExpbmtzLnB1c2godGhpcy5ub2Rlc1szXS5pZCk7XG4gICAgfVxuICAgIHRoaXMucmVmcmVzaEF1dG9MaW5rcygpO1xuICB9XG5cbiAgcHVibGljIHN0YXJ0R2FtZSgpOiB2b2lkIHtcbiAgICB1bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgIHRoaXMuY2xlYXJFbnRpdGllcygpO1xuXG4gICAgdGhpcy5zY3JlZW4gPSAncGxheWluZyc7XG4gICAgdGhpcy5wYXVzZWQgPSBmYWxzZTtcbiAgICB0aGlzLnBsYXNtYSA9IFNUQVJUSU5HX1BMQVNNQTtcbiAgICB0aGlzLmxpdmVzID0gU1RBUlRJTkdfTElWRVM7XG4gICAgdGhpcy5zY29yZSA9IDA7XG4gICAgdGhpcy5wb3BwZWRDb3VudCA9IDA7XG4gICAgdGhpcy5vdmVybG9hZENoYXJnZSA9IDQ1O1xuICAgIHRoaXMuc2VsZWN0ZWRUb29sID0gJ2MzYic7XG4gICAgdGhpcy5jdXJyZW50V2F2ZUluZGV4ID0gMDtcbiAgICB0aGlzLndhdmVFbGFwc2VkID0gMDtcbiAgICB0aGlzLndhdmVJbnRlcm1pc3Npb24gPSAwO1xuICAgIHRoaXMuc3Bhd25lZEluZGljZXMuY2xlYXIoKTtcblxuICAgIC8vIFN0YXJ0ZXIgcHJlLXdpcmVkIHBhaXIgb24gY2VudHJhbCBhcnRlcnkgc28gdGhlIHBsYXllciBpbW1lZGlhdGVseSBzZWVzIEMzYiAtPiBNQUMgc3luZXJneSFcbiAgICBjb25zdCBuMSA9IHRoaXMuc3Bhd25Ob2RlSW50ZXJuYWwoMiwgMiwgJ2MzYicsIHRydWUpO1xuICAgIGNvbnN0IG4yID0gdGhpcy5zcGF3bk5vZGVJbnRlcm5hbCgzLCAyLCAnbWFjJywgdHJ1ZSk7XG4gICAgaWYgKG4xICYmIG4yKSB7XG4gICAgICBuMS5tYW51YWxMaW5rcy5wdXNoKG4yLmlkKTtcbiAgICB9XG4gICAgdGhpcy5yZWZyZXNoQXV0b0xpbmtzKCk7XG5cbiAgICB0aGlzLnVpLnNldFNjcmVlbigncGxheWluZycpO1xuICAgIGNvbnN0IHcgPSBXQVZFU1swXTtcbiAgICB0aGlzLnVpLnNob3dUb2FzdChgV0FWRSAxOiAke3cubmFtZS50b1VwcGVyQ2FzZSgpfSBcdTIwMTQgJHt3LnN1YnRpdGxlfWAsIDM2MDApO1xuICAgIHRoaXMuc3luY0h1ZCgpO1xuICAgIHRoaXMuc3luY1dpbmRvd1N0YXRlKCk7XG4gIH1cblxuICBwcml2YXRlIGNsZWFyRW50aXRpZXMoKTogdm9pZCB7XG4gICAgZm9yIChjb25zdCBuIG9mIHRoaXMubm9kZXMpIHtcbiAgICAgIG4uc3ByaXRlPy5kZXN0cm95KCk7XG4gICAgfVxuICAgIGZvciAoY29uc3QgcCBvZiB0aGlzLnBhdGhvZ2Vucykge1xuICAgICAgcC5zcHJpdGU/LmRlc3Ryb3koKTtcbiAgICB9XG4gICAgZm9yIChjb25zdCBjIG9mIHRoaXMuY2FsbG91dHMpIHtcbiAgICAgIGMub2JqPy5kZXN0cm95KCk7XG4gICAgfVxuICAgIHRoaXMubm9kZXMgPSBbXTtcbiAgICB0aGlzLnBhdGhvZ2VucyA9IFtdO1xuICAgIHRoaXMuYm9sdHMgPSBbXTtcbiAgICB0aGlzLmJ1cnN0cyA9IFtdO1xuICAgIHRoaXMuY2FsbG91dHMgPSBbXTtcbiAgICB0aGlzLmRyYWdTb3VyY2VOb2RlID0gbnVsbDtcbiAgfVxuXG4gIHByaXZhdGUgYXBwbHlSZXNwb25zaXZlTGF5b3V0KCk6IHZvaWQge1xuICAgIGNvbnN0IHcgPSB0aGlzLnNjYWxlLndpZHRoO1xuICAgIGNvbnN0IGggPSB0aGlzLnNjYWxlLmhlaWdodDtcbiAgICB0aGlzLmxheW91dCA9IGNvbXB1dGVCb2FyZExheW91dCh3LCBoKTtcblxuICAgIC8vIENvdmVyLXNjYWxlIGJhY2tncm91bmQgaW1hZ2VcbiAgICBpZiAodGhpcy5iZ0ltYWdlKSB7XG4gICAgICB0aGlzLmJnSW1hZ2Uuc2V0UG9zaXRpb24odyAqIDAuNSwgaCAqIDAuNSk7XG4gICAgICBjb25zdCBzY2FsZVggPSB3IC8gdGhpcy5iZ0ltYWdlLndpZHRoO1xuICAgICAgY29uc3Qgc2NhbGVZID0gaCAvIHRoaXMuYmdJbWFnZS5oZWlnaHQ7XG4gICAgICB0aGlzLmJnSW1hZ2Uuc2V0U2NhbGUoTWF0aC5tYXgoc2NhbGVYLCBzY2FsZVkpKTtcbiAgICB9XG5cbiAgICAvLyBSZXBvc2l0aW9uIGV4aXN0aW5nIG5vZGVzXG4gICAgZm9yIChjb25zdCBub2RlIG9mIHRoaXMubm9kZXMpIHtcbiAgICAgIGNvbnN0IHBvcyA9IGhleFRvV29ybGQobm9kZS5jb2wsIG5vZGUucm93LCB0aGlzLmxheW91dCk7XG4gICAgICBub2RlLnggPSBwb3MueDtcbiAgICAgIG5vZGUueSA9IHBvcy55O1xuICAgICAgaWYgKG5vZGUuc3ByaXRlKSB7XG4gICAgICAgIG5vZGUuc3ByaXRlLnNldFBvc2l0aW9uKG5vZGUueCwgbm9kZS55KTtcbiAgICAgICAgbm9kZS5zcHJpdGUuc2V0RGlzcGxheVNpemUodGhpcy5sYXlvdXQuaGV4U2l6ZSAqIDEuODIsIHRoaXMubGF5b3V0LmhleFNpemUgKiAxLjgyKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBSZXBvc2l0aW9uIGV4aXN0aW5nIHBhdGhvZ2Vuc1xuICAgIGZvciAoY29uc3QgcCBvZiB0aGlzLnBhdGhvZ2Vucykge1xuICAgICAgY29uc3QgcG9zID0gdGhpcy5ldmFsdWF0ZUxhbmVQb3NpdGlvbihwLmxhbmVJbmRleCwgcC5wYXRoVCk7XG4gICAgICBwLnggPSBwb3MueDtcbiAgICAgIHAueSA9IHBvcy55O1xuICAgICAgcC5hbmdsZSA9IHBvcy5hbmdsZTtcbiAgICAgIHAucmFkaXVzID0gdGhpcy5sYXlvdXQuaGV4U2l6ZSAqIFBBVEhPR0VOX0NPTkZJR1NbcC50eXBlXS5yYWRpdXNTY2FsZTtcbiAgICAgIGlmIChwLnNwcml0ZSkge1xuICAgICAgICBwLnNwcml0ZS5zZXRQb3NpdGlvbihwLngsIHAueSk7XG4gICAgICAgIGNvbnN0IHMgPSAodGhpcy5sYXlvdXQuaGV4U2l6ZSAvIDQ2KSAqIFBBVEhPR0VOX0NPTkZJR1NbcC50eXBlXS5kaXNwbGF5U2NhbGU7XG4gICAgICAgIHAuc3ByaXRlLnNldFNjYWxlKHMpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBzZWxlY3RUb29sKHRvb2w6IFRvb2xUeXBlKTogdm9pZCB7XG4gICAgdGhpcy5zZWxlY3RlZFRvb2wgPSB0b29sO1xuICAgIHRoaXMuc3luY0h1ZCgpO1xuICB9XG5cbiAgcHVibGljIHRvZ2dsZVBhdXNlKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG4gICAgdGhpcy5wYXVzZWQgPSAhdGhpcy5wYXVzZWQ7XG4gICAgdGhpcy5zeW5jSHVkKCk7XG4gICAgdGhpcy5zeW5jV2luZG93U3RhdGUoKTtcbiAgfVxuXG4gIHB1YmxpYyBwbGFjZU5vZGVBdChjb2w6IG51bWJlciwgcm93OiBudW1iZXIsIHR5cGU6IE5vZGVUeXBlID0gJ2MzYicpOiBib29sZWFuIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuIGZhbHNlO1xuICAgIGlmICghaXNCdWlsZGFibGVTb2NrZXQoY29sLCByb3cpKSByZXR1cm4gZmFsc2U7XG4gICAgaWYgKHRoaXMuZ2V0Tm9kZUF0KGNvbCwgcm93KSkgcmV0dXJuIGZhbHNlO1xuXG4gICAgY29uc3QgY2ZnID0gTk9ERV9DT05GSUdTW3R5cGVdO1xuICAgIGlmICh0aGlzLnBsYXNtYSA8IGNmZy5jb3N0KSB7XG4gICAgICB0aGlzLnVpLnNob3dUb2FzdChgTmVlZCAke2NmZy5jb3N0fSBQbGFzbWEgQzMgdG8gYnVpbGQgJHtjZmcubGFiZWx9YCwgMTYwMCk7XG4gICAgICByZXR1cm4gZmFsc2U7XG4gICAgfVxuXG4gICAgdGhpcy5wbGFzbWEgLT0gY2ZnLmNvc3Q7XG4gICAgY29uc3Qgbm9kZSA9IHRoaXMuc3Bhd25Ob2RlSW50ZXJuYWwoY29sLCByb3csIHR5cGUsIGZhbHNlKTtcbiAgICBpZiAoIW5vZGUpIHJldHVybiBmYWxzZTtcblxuICAgIHBsYXlTZngoJ3BsYWNlJywgeyB2b2x1bWU6IDAuNzUgfSk7XG4gICAgdGhpcy5idXJzdHMucHVzaCh7XG4gICAgICB4OiBub2RlLngsXG4gICAgICB5OiBub2RlLnksXG4gICAgICBjb2xvcjogY2ZnLmNvbG9yLFxuICAgICAgcmFkaXVzOiB0aGlzLmxheW91dC5oZXhTaXplICogMC4zNSxcbiAgICAgIG1heFJhZGl1czogdGhpcy5sYXlvdXQuaGV4U2l6ZSAqIDEuMzUsXG4gICAgICBsaWZlOiAwLjMyLFxuICAgICAgbWF4TGlmZTogMC4zMixcbiAgICAgIGlzSGV4OiB0cnVlLFxuICAgIH0pO1xuICAgIHRoaXMucmVmcmVzaEF1dG9MaW5rcygpO1xuICAgIHRoaXMuc3luY0h1ZCgpO1xuICAgIHRoaXMuc3luY1dpbmRvd1N0YXRlKCk7XG4gICAgcmV0dXJuIHRydWU7XG4gIH1cblxuICBwcml2YXRlIHNwYXduTm9kZUludGVybmFsKFxuICAgIGNvbDogbnVtYmVyLFxuICAgIHJvdzogbnVtYmVyLFxuICAgIHR5cGU6IE5vZGVUeXBlLFxuICAgIHNpbGVudDogYm9vbGVhblxuICApOiBDaXJjdWl0Tm9kZSB8IG51bGwge1xuICAgIGNvbnN0IHBvcyA9IGhleFRvV29ybGQoY29sLCByb3csIHRoaXMubGF5b3V0KTtcbiAgICBjb25zdCBjZmcgPSBOT0RFX0NPTkZJR1NbdHlwZV07XG4gICAgY29uc3Qgc3ByaXRlID0gdGhpcy5hZGRcbiAgICAgIC5pbWFnZShwb3MueCwgcG9zLnksIGNmZy50ZXh0dXJlKVxuICAgICAgLnNldERlcHRoKDUpXG4gICAgICAuc2V0RGlzcGxheVNpemUodGhpcy5sYXlvdXQuaGV4U2l6ZSAqIDEuODIsIHRoaXMubGF5b3V0LmhleFNpemUgKiAxLjgyKTtcblxuICAgIGNvbnN0IG5vZGU6IENpcmN1aXROb2RlID0ge1xuICAgICAgaWQ6IHRoaXMubmV4dElkKyssXG4gICAgICBjb2wsXG4gICAgICByb3csXG4gICAgICB4OiBwb3MueCxcbiAgICAgIHk6IHBvcy55LFxuICAgICAgdHlwZSxcbiAgICAgIGNvb2xkb3duOiBzaWxlbnQgPyAwIDogMC4yNSxcbiAgICAgIG1heENvb2xkb3duOiBjZmcuY29vbGRvd24sXG4gICAgICBmbGlwcGVkOiBmYWxzZSxcbiAgICAgIHNpcGhvblRpbWVyOiAwLFxuICAgICAgbGlua3M6IFtdLFxuICAgICAgbWFudWFsTGlua3M6IFtdLFxuICAgICAgcHVsc2VHbG93OiAxLjAsXG4gICAgICBzcHJpdGUsXG4gICAgfTtcbiAgICB0aGlzLm5vZGVzLnB1c2gobm9kZSk7XG4gICAgcmV0dXJuIG5vZGU7XG4gIH1cblxuICBwcml2YXRlIHdpcmVOb2RlcyhzcmM6IENpcmN1aXROb2RlLCBkc3Q6IENpcmN1aXROb2RlKTogdm9pZCB7XG4gICAgY29uc3QgZGlzdCA9IGhleERpc3RhbmNlKHsgY29sOiBzcmMuY29sLCByb3c6IHNyYy5yb3cgfSwgeyBjb2w6IGRzdC5jb2wsIHJvdzogZHN0LnJvdyB9KTtcbiAgICBpZiAoZGlzdCA+IFdJUkVfTUFYX0hFWF9ESVNUKSB7XG4gICAgICB0aGlzLnVpLnNob3dUb2FzdCgnQ29uZHVpdCBsaW5rIHJhbmdlIGlzIHVwIHRvIDIgaGV4ZXMnLCAxNjAwKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgaWYgKCFzcmMubWFudWFsTGlua3MuaW5jbHVkZXMoZHN0LmlkKSkge1xuICAgICAgaWYgKHNyYy5tYW51YWxMaW5rcy5sZW5ndGggPj0gMikge1xuICAgICAgICBzcmMubWFudWFsTGlua3Muc2hpZnQoKTtcbiAgICAgIH1cbiAgICAgIHNyYy5tYW51YWxMaW5rcy5wdXNoKGRzdC5pZCk7XG4gICAgICBzcmMucHVsc2VHbG93ID0gMTtcbiAgICAgIGRzdC5wdWxzZUdsb3cgPSAxO1xuICAgICAgcGxheVNmeCgnd2lyZScsIHsgdm9sdW1lOiAwLjggfSk7XG4gICAgICB0aGlzLmFkZEZsb2F0aW5nVGV4dChcbiAgICAgICAgKHNyYy54ICsgZHN0LngpICogMC41LFxuICAgICAgICAoc3JjLnkgKyBkc3QueSkgKiAwLjUgLSA4LFxuICAgICAgICAnQ09ORFVJVCArMzUlJyxcbiAgICAgICAgJyM0ZWYyZmYnXG4gICAgICApO1xuICAgICAgdGhpcy5yZWZyZXNoQXV0b0xpbmtzKCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSByZWZyZXNoQXV0b0xpbmtzKCk6IHZvaWQge1xuICAgIGZvciAoY29uc3QgYSBvZiB0aGlzLm5vZGVzKSB7XG4gICAgICBjb25zdCBsaW5rU2V0ID0gbmV3IFNldDxudW1iZXI+KGEubWFudWFsTGlua3MpO1xuICAgICAgZm9yIChjb25zdCBiIG9mIHRoaXMubm9kZXMpIHtcbiAgICAgICAgaWYgKGEuaWQgPT09IGIuaWQpIGNvbnRpbnVlO1xuICAgICAgICBpZiAoaGV4RGlzdGFuY2UoeyBjb2w6IGEuY29sLCByb3c6IGEucm93IH0sIHsgY29sOiBiLmNvbCwgcm93OiBiLnJvdyB9KSA9PT0gMSkge1xuICAgICAgICAgIGxpbmtTZXQuYWRkKGIuaWQpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgICBhLmxpbmtzID0gQXJyYXkuZnJvbShsaW5rU2V0KTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHRvZ2dsZU5vZGVGbGlwKG5vZGU6IENpcmN1aXROb2RlKTogdm9pZCB7XG4gICAgbm9kZS5mbGlwcGVkID0gIW5vZGUuZmxpcHBlZDtcbiAgICBub2RlLnB1bHNlR2xvdyA9IDEuMDtcbiAgICBwbGF5U2Z4KCdmbGlwJywgeyB2b2x1bWU6IDAuOCB9KTtcbiAgICB0aGlzLmJ1cnN0cy5wdXNoKHtcbiAgICAgIHg6IG5vZGUueCxcbiAgICAgIHk6IG5vZGUueSxcbiAgICAgIGNvbG9yOiBub2RlLmZsaXBwZWQgPyAweGZmNGQ3OSA6IE5PREVfQ09ORklHU1tub2RlLnR5cGVdLmNvbG9yLFxuICAgICAgcmFkaXVzOiB0aGlzLmxheW91dC5oZXhTaXplICogMC40LFxuICAgICAgbWF4UmFkaXVzOiB0aGlzLmxheW91dC5oZXhTaXplICogMS40NSxcbiAgICAgIGxpZmU6IDAuMzUsXG4gICAgICBtYXhMaWZlOiAwLjM1LFxuICAgICAgaXNIZXg6IHRydWUsXG4gICAgfSk7XG4gICAgdGhpcy5hZGRGbG9hdGluZ1RleHQoXG4gICAgICBub2RlLngsXG4gICAgICBub2RlLnkgLSAxOCxcbiAgICAgIG5vZGUuZmxpcHBlZCA/ICdTSVBIT04gTU9ERScgOiAnQ0FTQ0FERSBNT0RFJyxcbiAgICAgIG5vZGUuZmxpcHBlZCA/ICcjZmZiZjQ3JyA6ICcjNGVmMmZmJ1xuICAgICk7XG4gICAgdGhpcy5zeW5jSHVkKCk7XG4gICAgdGhpcy5zeW5jV2luZG93U3RhdGUoKTtcbiAgfVxuXG4gIHB1YmxpYyBmbGlwTm9kZXNOZWFyQm9zcygpOiBudW1iZXIge1xuICAgIGNvbnN0IGJvc3MgPSB0aGlzLmdldEFjdGl2ZUJvc3MoKTtcbiAgICBpZiAoIWJvc3MpIHJldHVybiAwO1xuICAgIGNvbnN0IG1heERpc3RQeCA9IEJPU1NfU0lQSE9OX1JBTkdFX0hFWCAqIHRoaXMubGF5b3V0LmhleFNpemUgKiAxLjczO1xuICAgIGxldCBjb3VudCA9IDA7XG4gICAgZm9yIChjb25zdCBuIG9mIHRoaXMubm9kZXMpIHtcbiAgICAgIGNvbnN0IGQgPSBNYXRoLmh5cG90KG4ueCAtIGJvc3MueCwgbi55IC0gYm9zcy55KTtcbiAgICAgIGlmIChkIDw9IG1heERpc3RQeCAmJiAhbi5mbGlwcGVkKSB7XG4gICAgICAgIG4uZmxpcHBlZCA9IHRydWU7XG4gICAgICAgIG4ucHVsc2VHbG93ID0gMTtcbiAgICAgICAgY291bnQrKztcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKGNvdW50ID4gMCkge1xuICAgICAgcGxheVNmeCgnZmxpcCcsIHsgdm9sdW1lOiAwLjg1IH0pO1xuICAgICAgdGhpcy51aS5zaG93VG9hc3QoYEZsaXBwZWQgJHtjb3VudH0gbm9kZSR7Y291bnQgPiAxID8gJ3MnIDogJyd9IHRvIFNpcGhvbiBCb3NzIWAsIDIwMDApO1xuICAgICAgdGhpcy5zeW5jSHVkKCk7XG4gICAgfVxuICAgIHJldHVybiBjb3VudDtcbiAgfVxuXG4gIHB1YmxpYyB0cmlnZ2VyT3ZlcmxvYWQoKTogYm9vbGVhbiB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5wYXVzZWQpIHJldHVybiBmYWxzZTtcbiAgICBpZiAodGhpcy5vdmVybG9hZENoYXJnZSA8IE9WRVJMT0FEX01BWF9DSEFSR0UpIHJldHVybiBmYWxzZTtcblxuICAgIHRoaXMub3ZlcmxvYWRDaGFyZ2UgPSAwO1xuICAgIHBsYXlTZngoJ292ZXJsb2FkJywgeyB2b2x1bWU6IDAuOSB9KTtcbiAgICB0aGlzLmNhbWVyYXMubWFpbi5zaGFrZSgyMjAsIDAuMDA4KTtcblxuICAgIC8vIENlbnRlciBzaG9ja3dhdmUgb24gZGVuc2VzdCBwYXRob2dlbiBjbHVzdGVyIG9yIGJvYXJkIGNlbnRlclxuICAgIGxldCBjeCA9IHRoaXMuc2NhbGUud2lkdGggKiAwLjU7XG4gICAgbGV0IGN5ID0gdGhpcy5zY2FsZS5oZWlnaHQgKiAwLjU7XG4gICAgaWYgKHRoaXMucGF0aG9nZW5zLmxlbmd0aCA+IDApIHtcbiAgICAgIGxldCBiZXN0UCA9IHRoaXMucGF0aG9nZW5zWzBdO1xuICAgICAgbGV0IGJlc3RDb3VudCA9IC0xO1xuICAgICAgY29uc3QgcmFkID0gdGhpcy5sYXlvdXQuaGV4U2l6ZSAqIDQuNTtcbiAgICAgIGZvciAoY29uc3QgcCBvZiB0aGlzLnBhdGhvZ2Vucykge1xuICAgICAgICBsZXQgY250ID0gMDtcbiAgICAgICAgZm9yIChjb25zdCBxIG9mIHRoaXMucGF0aG9nZW5zKSB7XG4gICAgICAgICAgaWYgKE1hdGguaHlwb3QocC54IC0gcS54LCBwLnkgLSBxLnkpIDw9IHJhZCkgY250Kys7XG4gICAgICAgIH1cbiAgICAgICAgaWYgKGNudCA+IGJlc3RDb3VudCkge1xuICAgICAgICAgIGJlc3RDb3VudCA9IGNudDtcbiAgICAgICAgICBiZXN0UCA9IHA7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICAgIGN4ID0gYmVzdFAueDtcbiAgICAgIGN5ID0gYmVzdFAueTtcbiAgICB9XG5cbiAgICBjb25zdCBibGFzdFJhZGl1cyA9IHRoaXMubGF5b3V0LmhleFNpemUgKiA1LjI7XG4gICAgdGhpcy5idXJzdHMucHVzaCh7XG4gICAgICB4OiBjeCxcbiAgICAgIHk6IGN5LFxuICAgICAgY29sb3I6IDB4NGVmMmZmLFxuICAgICAgcmFkaXVzOiB0aGlzLmxheW91dC5oZXhTaXplICogMC41LFxuICAgICAgbWF4UmFkaXVzOiBibGFzdFJhZGl1cyxcbiAgICAgIGxpZmU6IDAuNjUsXG4gICAgICBtYXhMaWZlOiAwLjY1LFxuICAgICAgaXNIZXg6IHRydWUsXG4gICAgfSk7XG4gICAgdGhpcy5idXJzdHMucHVzaCh7XG4gICAgICB4OiBjeCxcbiAgICAgIHk6IGN5LFxuICAgICAgY29sb3I6IDB4ZmZiZjQ3LFxuICAgICAgcmFkaXVzOiB0aGlzLmxheW91dC5oZXhTaXplICogMC4zLFxuICAgICAgbWF4UmFkaXVzOiBibGFzdFJhZGl1cyAqIDAuNzgsXG4gICAgICBsaWZlOiAwLjUyLFxuICAgICAgbWF4TGlmZTogMC41MixcbiAgICAgIGlzSGV4OiB0cnVlLFxuICAgIH0pO1xuXG4gICAgY29uc3QgdGFyZ2V0cyA9IFsuLi50aGlzLnBhdGhvZ2Vuc107XG4gICAgbGV0IGhpdENvdW50ID0gMDtcbiAgICBmb3IgKGNvbnN0IHAgb2YgdGFyZ2V0cykge1xuICAgICAgY29uc3QgZGlzdCA9IE1hdGguaHlwb3QocC54IC0gY3gsIHAueSAtIGN5KTtcbiAgICAgIGlmIChkaXN0IDw9IGJsYXN0UmFkaXVzKSB7XG4gICAgICAgIGhpdENvdW50Kys7XG4gICAgICAgIHAub3Bzb25pemVkVGltZXIgPSBNYXRoLm1heChwLm9wc29uaXplZFRpbWVyLCA2LjUpO1xuICAgICAgICBwLmMzYlN0YWNrcyA9IE1hdGgubWluKDMsIHAuYzNiU3RhY2tzICsgMik7XG4gICAgICAgIGNvbnN0IGRtZyA9IHAuaXNCb3NzID8gMTQ1IDogNzU7XG4gICAgICAgIHRoaXMuZGFtYWdlUGF0aG9nZW4ocCwgZG1nLCB0cnVlKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICB0aGlzLmFkZEZsb2F0aW5nVGV4dChjeCwgY3kgLSAyNCwgYE9WRVJMT0FEIFBVTFNFISAoJHtoaXRDb3VudH0pYCwgJyM0ZWYyZmYnKTtcbiAgICB0aGlzLnN5bmNIdWQoKTtcbiAgICB0aGlzLnN5bmNXaW5kb3dTdGF0ZSgpO1xuICAgIHJldHVybiB0cnVlO1xuICB9XG5cbiAgcHJpdmF0ZSBnZXROb2RlQXQoY29sOiBudW1iZXIsIHJvdzogbnVtYmVyKTogQ2lyY3VpdE5vZGUgfCB1bmRlZmluZWQge1xuICAgIHJldHVybiB0aGlzLm5vZGVzLmZpbmQoKG4pID0+IG4uY29sID09PSBjb2wgJiYgbi5yb3cgPT09IHJvdyk7XG4gIH1cblxuICBwcml2YXRlIGdldEFjdGl2ZUJvc3MoKTogUGF0aG9nZW4gfCB1bmRlZmluZWQge1xuICAgIHJldHVybiB0aGlzLnBhdGhvZ2Vucy5maW5kKChwKSA9PiBwLmlzQm9zcyAmJiBwLmhwID4gMCk7XG4gIH1cblxuICBwcml2YXRlIGV2YWx1YXRlTGFuZVBvc2l0aW9uKFxuICAgIGxhbmVJbmRleDogbnVtYmVyLFxuICAgIHBhdGhUOiBudW1iZXJcbiAgKTogeyB4OiBudW1iZXI7IHk6IG51bWJlcjsgYW5nbGU6IG51bWJlciB9IHtcbiAgICBjb25zdCBsYW5lID0gTEFORV9IRVhfUEFUSFNbbGFuZUluZGV4XSA/PyBMQU5FX0hFWF9QQVRIU1sxXTtcbiAgICBjb25zdCBtYXhJZHggPSBsYW5lLmxlbmd0aCAtIDE7XG4gICAgY29uc3QgY2xhbXBlZCA9IE1hdGgubWF4KDAsIE1hdGgubWluKG1heElkeCwgcGF0aFQpKTtcbiAgICBjb25zdCBpMCA9IE1hdGgubWluKG1heElkeCAtIDEsIE1hdGguZmxvb3IoY2xhbXBlZCkpO1xuICAgIGNvbnN0IGkxID0gaTAgKyAxO1xuICAgIGNvbnN0IGZyYWMgPSBjbGFtcGVkIC0gaTA7XG5cbiAgICBjb25zdCBwMCA9IGhleFRvV29ybGQobGFuZVtpMF0uY29sLCBsYW5lW2kwXS5yb3csIHRoaXMubGF5b3V0KTtcbiAgICBjb25zdCBwMSA9IGhleFRvV29ybGQobGFuZVtpMV0uY29sLCBsYW5lW2kxXS5yb3csIHRoaXMubGF5b3V0KTtcblxuICAgIC8vIFNtb290aCBlbnRyeSBmcm9tIHNsaWdodGx5IG9mZi1sZWZ0IGFuZCBleGl0IHNsaWdodGx5IG9mZi1yaWdodFxuICAgIGNvbnN0IHggPSBQaGFzZXIuTWF0aC5MaW5lYXIocDAueCwgcDEueCwgZnJhYyk7XG4gICAgY29uc3QgeSA9IFBoYXNlci5NYXRoLkxpbmVhcihwMC55LCBwMS55LCBmcmFjKTtcbiAgICBjb25zdCBhbmdsZSA9IE1hdGguYXRhbjIocDEueSAtIHAwLnksIHAxLnggLSBwMC54KTtcbiAgICByZXR1cm4geyB4LCB5LCBhbmdsZSB9O1xuICB9XG5cbiAgcHJpdmF0ZSBzcGF3blBhdGhvZ2VuKHR5cGU6IFBhdGhvZ2VuVHlwZSwgbGFuZUluZGV4OiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBjZmcgPSBQQVRIT0dFTl9DT05GSUdTW3R5cGVdO1xuICAgIGNvbnN0IHN0YXJ0ID0gdGhpcy5ldmFsdWF0ZUxhbmVQb3NpdGlvbihsYW5lSW5kZXgsIDApO1xuICAgIGNvbnN0IHNjYWxlID0gKHRoaXMubGF5b3V0LmhleFNpemUgLyA0NikgKiBjZmcuZGlzcGxheVNjYWxlO1xuICAgIGNvbnN0IHNwcml0ZSA9IHRoaXMuYWRkLmltYWdlKHN0YXJ0LngsIHN0YXJ0LnksIGNmZy50ZXh0dXJlKS5zZXREZXB0aCg2KS5zZXRTY2FsZShzY2FsZSk7XG5cbiAgICBjb25zdCBwOiBQYXRob2dlbiA9IHtcbiAgICAgIGlkOiB0aGlzLm5leHRJZCsrLFxuICAgICAgdHlwZSxcbiAgICAgIGlzQm9zczogY2ZnLmlzQm9zcyxcbiAgICAgIGxhbmVJbmRleCxcbiAgICAgIHBhdGhUOiAwLFxuICAgICAgeDogc3RhcnQueCxcbiAgICAgIHk6IHN0YXJ0LnksXG4gICAgICBhbmdsZTogc3RhcnQuYW5nbGUsXG4gICAgICBocDogY2ZnLmhwLFxuICAgICAgbWF4SHA6IGNmZy5ocCxcbiAgICAgIGJhc2VTcGVlZDogY2ZnLnNwZWVkLFxuICAgICAgcmFkaXVzOiB0aGlzLmxheW91dC5oZXhTaXplICogY2ZnLnJhZGl1c1NjYWxlLFxuICAgICAgcmV3YXJkOiBjZmcucmV3YXJkLFxuICAgICAgc2NvcmVWYWx1ZTogY2ZnLnNjb3JlLFxuICAgICAgZGFtYWdlVG9UaXNzdWU6IGNmZy50aXNzdWVEYW1hZ2UsXG4gICAgICBvcHNvbml6ZWRUaW1lcjogMCxcbiAgICAgIGMzYlN0YWNrczogMCxcbiAgICAgIHNuYXJlZFRpbWVyOiAwLFxuICAgICAgc25hcmVkQnlOb2RlSWQ6IG51bGwsXG4gICAgICBtYWNTZWdtZW50czogMCxcbiAgICAgIG1hY1NuYXBGbGFzaDogMCxcbiAgICAgIHNpcGhvbkZsYXNoOiAwLFxuICAgICAgaGl0Rmxhc2g6IDAsXG4gICAgICB3b2JibGVQaGFzZTogTWF0aC5yYW5kb20oKSAqIE1hdGguUEkgKiAyLFxuICAgICAgc3ByaXRlLFxuICAgIH07XG4gICAgdGhpcy5wYXRob2dlbnMucHVzaChwKTtcblxuICAgIGlmIChjZmcuaXNCb3NzKSB7XG4gICAgICBwbGF5U2Z4KCdicmVhY2gnLCB7IHZvbHVtZTogMC43NSwgcmF0ZTogMC43NSB9KTtcbiAgICAgIHRoaXMudWkuc2hvd1RvYXN0KGBCT1NTIEFMRVJUOiAke2NmZy5sYWJlbH0gXHUyMDE0IFRhcCBuZWFyYnkgbm9kZXMgdG8gRkxJUCAmIFNJUEhPTiFgLCA0MjAwKTtcbiAgICB9XG4gIH1cblxuICB1cGRhdGUoX3RpbWU6IG51bWJlciwgZGVsdGE6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGR0ID0gTWF0aC5taW4oZGVsdGEgLyAxMDAwLCAwLjA1KTtcbiAgICB0aGlzLnN0ZXBTaW11bGF0aW9uKGR0KTtcbiAgICB0aGlzLnJlbmRlckZyYW1lKCk7XG4gIH1cblxuICBwdWJsaWMgc3RlcFNpbXVsYXRpb24oZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMuc2ltVGltZSArPSBkdDtcblxuICAgIC8vIEFtYmllbnQgY2VsbHMgYWx3YXlzIGRyaWZ0IHNtb290aGx5XG4gICAgZm9yIChjb25zdCBjIG9mIHRoaXMuYW1iaWVudENlbGxzKSB7XG4gICAgICBjLnhOb3JtICs9IGMudnggKiBkdDtcbiAgICAgIGlmIChjLnhOb3JtID4gMS4wOCkge1xuICAgICAgICBjLnhOb3JtID0gLTAuMDg7XG4gICAgICAgIGMueU5vcm0gPSBNYXRoLnJhbmRvbSgpO1xuICAgICAgfVxuICAgIH1cblxuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMucGF1c2VkKSB7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgLy8gUGFzc2l2ZSBQbGFzbWEgQzMgdHJpY2tsZSAmIE92ZXJsb2FkIGNoYXJnZVxuICAgIHRoaXMucGxhc21hICs9IFBBU1NJVkVfVFJJQ0tMRV9QRVJfU0VDICogZHQ7XG4gICAgdGhpcy5vdmVybG9hZENoYXJnZSA9IE1hdGgubWluKFxuICAgICAgT1ZFUkxPQURfTUFYX0NIQVJHRSxcbiAgICAgIHRoaXMub3ZlcmxvYWRDaGFyZ2UgKyBPVkVSTE9BRF9QQVNTSVZFX1BFUl9TRUMgKiBkdFxuICAgICk7XG5cbiAgICAvLyBXYXZlIHNwYXduaW5nICYgcHJvZ3Jlc3Npb25cbiAgICB0aGlzLnVwZGF0ZVdhdmVzKGR0KTtcblxuICAgIC8vIFVwZGF0ZSBjaXJjdWl0IG5vZGVzXG4gICAgdGhpcy51cGRhdGVOb2RlcyhkdCk7XG5cbiAgICAvLyBVcGRhdGUgcGF0aG9nZW5zXG4gICAgdGhpcy51cGRhdGVQYXRob2dlbnMoZHQpO1xuXG4gICAgLy8gVXBkYXRlIHZpc3VhbCBlZmZlY3RzXG4gICAgdGhpcy51cGRhdGVFZmZlY3RzKGR0KTtcblxuICAgIHRoaXMuc3luY0h1ZCgpO1xuICAgIHRoaXMuc3luY1dpbmRvd1N0YXRlKCk7XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZVdhdmVzKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCB3YXZlRGVmID0gV0FWRVNbdGhpcy5jdXJyZW50V2F2ZUluZGV4XTtcbiAgICBpZiAoIXdhdmVEZWYpIHJldHVybjtcblxuICAgIGlmICh0aGlzLndhdmVJbnRlcm1pc3Npb24gPiAwKSB7XG4gICAgICB0aGlzLndhdmVJbnRlcm1pc3Npb24gLT0gZHQ7XG4gICAgICBpZiAodGhpcy53YXZlSW50ZXJtaXNzaW9uIDw9IDApIHtcbiAgICAgICAgdGhpcy5jdXJyZW50V2F2ZUluZGV4Kys7XG4gICAgICAgIGlmICh0aGlzLmN1cnJlbnRXYXZlSW5kZXggPj0gV0FWRVMubGVuZ3RoKSB7XG4gICAgICAgICAgdGhpcy5oYW5kbGVWaWN0b3J5KCk7XG4gICAgICAgICAgcmV0dXJuO1xuICAgICAgICB9XG4gICAgICAgIHRoaXMud2F2ZUVsYXBzZWQgPSAwO1xuICAgICAgICB0aGlzLnNwYXduZWRJbmRpY2VzLmNsZWFyKCk7XG4gICAgICAgIGNvbnN0IG5leHRXYXZlID0gV0FWRVNbdGhpcy5jdXJyZW50V2F2ZUluZGV4XTtcbiAgICAgICAgdGhpcy51aS5zaG93VG9hc3QoXG4gICAgICAgICAgYFdBVkUgJHtuZXh0V2F2ZS53YXZlfTogJHtuZXh0V2F2ZS5uYW1lLnRvVXBwZXJDYXNlKCl9IFx1MjAxNCAke25leHRXYXZlLnN1YnRpdGxlfWAsXG4gICAgICAgICAgMzgwMFxuICAgICAgICApO1xuICAgICAgfVxuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIHRoaXMud2F2ZUVsYXBzZWQgKz0gZHQ7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCB3YXZlRGVmLnNwYXducy5sZW5ndGg7IGkrKykge1xuICAgICAgaWYgKHRoaXMuc3Bhd25lZEluZGljZXMuaGFzKGkpKSBjb250aW51ZTtcbiAgICAgIGNvbnN0IHMgPSB3YXZlRGVmLnNwYXduc1tpXTtcbiAgICAgIGlmICh0aGlzLndhdmVFbGFwc2VkID49IHMuZGVsYXkpIHtcbiAgICAgICAgdGhpcy5zcGF3bmVkSW5kaWNlcy5hZGQoaSk7XG4gICAgICAgIHRoaXMuc3Bhd25QYXRob2dlbihzLnR5cGUsIHMubGFuZSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gQ2hlY2sgaWYgd2F2ZSBjbGVhcmVkXG4gICAgaWYgKHRoaXMuc3Bhd25lZEluZGljZXMuc2l6ZSA9PT0gd2F2ZURlZi5zcGF3bnMubGVuZ3RoICYmIHRoaXMucGF0aG9nZW5zLmxlbmd0aCA9PT0gMCkge1xuICAgICAgaWYgKHRoaXMuY3VycmVudFdhdmVJbmRleCA9PT0gV0FWRVMubGVuZ3RoIC0gMSkge1xuICAgICAgICB0aGlzLmhhbmRsZVZpY3RvcnkoKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMucGxhc21hICs9IDMwO1xuICAgICAgICB0aGlzLnNjb3JlICs9IDI1MCAqICh0aGlzLmN1cnJlbnRXYXZlSW5kZXggKyAxKTtcbiAgICAgICAgcGxheVNmeCgndmljdG9yeScsIHsgdm9sdW1lOiAwLjcgfSk7XG4gICAgICAgIHRoaXMudWkuc2hvd1RvYXN0KGBXYXZlICR7d2F2ZURlZi53YXZlfSBDbGVhcmVkISArMzAgUGxhc21hIEMzYCwgMjIwMCk7XG4gICAgICAgIHRoaXMud2F2ZUludGVybWlzc2lvbiA9IDIuNDtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZU5vZGVzKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBib3NzID0gdGhpcy5nZXRBY3RpdmVCb3NzKCk7XG4gICAgY29uc3QgYm9zc1NpcGhvblB4ID0gQk9TU19TSVBIT05fUkFOR0VfSEVYICogdGhpcy5sYXlvdXQuaGV4U2l6ZSAqIDEuNzM7XG5cbiAgICBmb3IgKGNvbnN0IG5vZGUgb2YgdGhpcy5ub2Rlcykge1xuICAgICAgbm9kZS5wdWxzZUdsb3cgPSBNYXRoLm1heCgwLCBub2RlLnB1bHNlR2xvdyAtIGR0ICogMS44KTtcblxuICAgICAgLy8gVmlzdWFsIHN0YXRlIGZvciBmbGlwcGVkIHZzIG5vcm1hbFxuICAgICAgaWYgKG5vZGUuc3ByaXRlKSB7XG4gICAgICAgIGlmIChub2RlLmZsaXBwZWQpIHtcbiAgICAgICAgICBub2RlLnNwcml0ZS5zZXRUaW50KDB4ZmY4ZmEzKTtcbiAgICAgICAgICBub2RlLnNwcml0ZS5yb3RhdGlvbiA9IE1hdGguc2luKHRoaXMuc2ltVGltZSAqIDQgKyBub2RlLmlkKSAqIDAuMTQ7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgbm9kZS5zcHJpdGUuY2xlYXJUaW50KCk7XG4gICAgICAgICAgbm9kZS5zcHJpdGUucm90YXRpb24gPSAwO1xuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIC8vIEZsaXBwZWQgU2lwaG9uL0ZlZWRlciBNb2RlOiBmZWVkcyBvbiBuZWFyYnkgaW52YXNpdmUgYm9zcyAmIGNvbnZlcnRzIHRvIFBsYXNtYSBDM1xuICAgICAgaWYgKG5vZGUuZmxpcHBlZCkge1xuICAgICAgICBub2RlLnNpcGhvblRpbWVyIC09IGR0O1xuICAgICAgICBpZiAoYm9zcyAmJiBNYXRoLmh5cG90KG5vZGUueCAtIGJvc3MueCwgbm9kZS55IC0gYm9zcy55KSA8PSBib3NzU2lwaG9uUHgpIHtcbiAgICAgICAgICBpZiAobm9kZS5zaXBob25UaW1lciA8PSAwKSB7XG4gICAgICAgICAgICBub2RlLnNpcGhvblRpbWVyID0gMC42NTtcbiAgICAgICAgICAgIG5vZGUucHVsc2VHbG93ID0gMTtcbiAgICAgICAgICAgIGNvbnN0IGdhaW5lZCA9IDc7XG4gICAgICAgICAgICB0aGlzLnBsYXNtYSArPSBnYWluZWQ7XG4gICAgICAgICAgICB0aGlzLm92ZXJsb2FkQ2hhcmdlID0gTWF0aC5taW4oXG4gICAgICAgICAgICAgIE9WRVJMT0FEX01BWF9DSEFSR0UsXG4gICAgICAgICAgICAgIHRoaXMub3ZlcmxvYWRDaGFyZ2UgKyBPVkVSTE9BRF9TSVBIT05fQ0hBUkdFXG4gICAgICAgICAgICApO1xuICAgICAgICAgICAgYm9zcy5zaXBob25GbGFzaCA9IDAuMjU7XG4gICAgICAgICAgICB0aGlzLmRhbWFnZVBhdGhvZ2VuKGJvc3MsIDE4LCBmYWxzZSk7XG4gICAgICAgICAgICB0aGlzLmJvbHRzLnB1c2goe1xuICAgICAgICAgICAgICB4MTogYm9zcy54LFxuICAgICAgICAgICAgICB5MTogYm9zcy55LFxuICAgICAgICAgICAgICB4Mjogbm9kZS54LFxuICAgICAgICAgICAgICB5Mjogbm9kZS55LFxuICAgICAgICAgICAgICBjb2xvcjogMHhmZmJmNDcsXG4gICAgICAgICAgICAgIGxpZmU6IDAuMjgsXG4gICAgICAgICAgICAgIG1heExpZmU6IDAuMjgsXG4gICAgICAgICAgICAgIHdpZHRoOiAzLjUsXG4gICAgICAgICAgICB9KTtcbiAgICAgICAgICAgIHBsYXlTZngoJ3NpcGhvbicsIHsgdm9sdW1lOiAwLjU1LCBqaXR0ZXI6IDAuMTIgfSk7XG4gICAgICAgICAgICB0aGlzLmFkZEZsb2F0aW5nVGV4dChub2RlLngsIG5vZGUueSAtIDE2LCBgKyR7Z2FpbmVkfSBDM2AsICcjZmZiZjQ3Jyk7XG4gICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICAgIGNvbnRpbnVlO1xuICAgICAgfVxuXG4gICAgICAvLyBOb3JtYWwgbW9sZWN1bGFyIGRlZmVuc2UgbW9kZVxuICAgICAgY29uc3QgaGFzQ29uZHVpdEJvb3N0ID0gbm9kZS5tYW51YWxMaW5rcy5sZW5ndGggPiAwIHx8IHRoaXMuaGFzSW5jb21pbmdNYW51YWxMaW5rKG5vZGUuaWQpO1xuICAgICAgY29uc3Qgc3BlZWRNdWx0ID0gaGFzQ29uZHVpdEJvb3N0ID8gMS4zNSA6IDEuMDtcbiAgICAgIG5vZGUuY29vbGRvd24gLT0gZHQgKiBzcGVlZE11bHQ7XG4gICAgICBpZiAobm9kZS5jb29sZG93biA+IDApIGNvbnRpbnVlO1xuXG4gICAgICBjb25zdCBjZmcgPSBOT0RFX0NPTkZJR1Nbbm9kZS50eXBlXTtcbiAgICAgIGNvbnN0IHJhbmdlUHggPSBjZmcucmFuZ2VIZXggKiB0aGlzLmxheW91dC5oZXhTaXplICogMS43MztcblxuICAgICAgaWYgKG5vZGUudHlwZSA9PT0gJ2MzYicpIHtcbiAgICAgICAgLy8gUHJpb3JpdGl6ZSB1bnRhZ2dlZCBvciBmdXJ0aGVzdC1hbG9uZyBwYXRob2dlbiBpbiByYW5nZVxuICAgICAgICBjb25zdCB0YXJnZXQgPSB0aGlzLnBpY2tUYXJnZXQobm9kZSwgcmFuZ2VQeCwgKGEsIGIpID0+IHtcbiAgICAgICAgICBjb25zdCBhVW50YWdnZWQgPSBhLm9wc29uaXplZFRpbWVyIDw9IDAuNSA/IDEgOiAwO1xuICAgICAgICAgIGNvbnN0IGJVbnRhZ2dlZCA9IGIub3Bzb25pemVkVGltZXIgPD0gMC41ID8gMSA6IDA7XG4gICAgICAgICAgaWYgKGFVbnRhZ2dlZCAhPT0gYlVudGFnZ2VkKSByZXR1cm4gYlVudGFnZ2VkIC0gYVVudGFnZ2VkO1xuICAgICAgICAgIHJldHVybiBiLnBhdGhUIC0gYS5wYXRoVDtcbiAgICAgICAgfSk7XG4gICAgICAgIGlmICh0YXJnZXQpIHtcbiAgICAgICAgICB0aGlzLmZpcmVDM2JDYXNjYWRlKG5vZGUsIHRhcmdldCwgaGFzQ29uZHVpdEJvb3N0KTtcbiAgICAgICAgICBub2RlLmNvb2xkb3duID0gY2ZnLmNvb2xkb3duO1xuICAgICAgICAgIG5vZGUucHVsc2VHbG93ID0gMTtcbiAgICAgICAgfVxuICAgICAgfSBlbHNlIGlmIChub2RlLnR5cGUgPT09ICdtYWMnKSB7XG4gICAgICAgIC8vIFByaW9yaXRpemUgQzNiLXRhZ2dlZCBwYXRob2dlbnMgKGVzcGVjaWFsbHkgY2xvc2VzdCB0byBwb3BwaW5nISlcbiAgICAgICAgY29uc3QgdGFyZ2V0ID0gdGhpcy5waWNrVGFyZ2V0KG5vZGUsIHJhbmdlUHgsIChhLCBiKSA9PiB7XG4gICAgICAgICAgY29uc3QgYVRhZyA9IGEub3Bzb25pemVkVGltZXIgPiAwID8gMSA6IDA7XG4gICAgICAgICAgY29uc3QgYlRhZyA9IGIub3Bzb25pemVkVGltZXIgPiAwID8gMSA6IDA7XG4gICAgICAgICAgaWYgKGFUYWcgIT09IGJUYWcpIHJldHVybiBiVGFnIC0gYVRhZztcbiAgICAgICAgICBpZiAoYS5tYWNTZWdtZW50cyAhPT0gYi5tYWNTZWdtZW50cykgcmV0dXJuIGIubWFjU2VnbWVudHMgLSBhLm1hY1NlZ21lbnRzO1xuICAgICAgICAgIHJldHVybiBiLnBhdGhUIC0gYS5wYXRoVDtcbiAgICAgICAgfSk7XG4gICAgICAgIGlmICh0YXJnZXQpIHtcbiAgICAgICAgICB0aGlzLmZpcmVNYWNSaW5nU25hcChub2RlLCB0YXJnZXQsIGhhc0NvbmR1aXRCb29zdCk7XG4gICAgICAgICAgbm9kZS5jb29sZG93biA9IGNmZy5jb29sZG93bjtcbiAgICAgICAgICBub2RlLnB1bHNlR2xvdyA9IDE7XG4gICAgICAgIH1cbiAgICAgIH0gZWxzZSBpZiAobm9kZS50eXBlID09PSAnc25hcmUnKSB7XG4gICAgICAgIC8vIExhdGNoIG9udG8gZmFzdCBvciB1bnNuYXJlZCBwYXRob2dlbnMgaW4gcmFuZ2UgKHVwIHRvIDIpXG4gICAgICAgIGNvbnN0IGluUmFuZ2UgPSB0aGlzLnBhdGhvZ2Vuc1xuICAgICAgICAgIC5maWx0ZXIoKHApID0+IHAuaHAgPiAwICYmIE1hdGguaHlwb3QocC54IC0gbm9kZS54LCBwLnkgLSBub2RlLnkpIDw9IHJhbmdlUHgpXG4gICAgICAgICAgLnNvcnQoKGEsIGIpID0+IGIuYmFzZVNwZWVkIC0gYS5iYXNlU3BlZWQgfHwgYi5wYXRoVCAtIGEucGF0aFQpO1xuXG4gICAgICAgIGNvbnN0IG1heFRldGhlcnMgPSBoYXNDb25kdWl0Qm9vc3QgPyAzIDogMjtcbiAgICAgICAgbGV0IGxhdGNoZWQgPSAwO1xuICAgICAgICBmb3IgKGNvbnN0IHAgb2YgaW5SYW5nZSkge1xuICAgICAgICAgIGlmIChsYXRjaGVkID49IG1heFRldGhlcnMpIGJyZWFrO1xuICAgICAgICAgIHAuc25hcmVkVGltZXIgPSBNYXRoLm1heChwLnNuYXJlZFRpbWVyLCAxLjM1KTtcbiAgICAgICAgICBwLnNuYXJlZEJ5Tm9kZUlkID0gbm9kZS5pZDtcbiAgICAgICAgICB0aGlzLmJvbHRzLnB1c2goe1xuICAgICAgICAgICAgeDE6IG5vZGUueCxcbiAgICAgICAgICAgIHkxOiBub2RlLnksXG4gICAgICAgICAgICB4MjogcC54LFxuICAgICAgICAgICAgeTI6IHAueSxcbiAgICAgICAgICAgIGNvbG9yOiAweDQyZjU5YixcbiAgICAgICAgICAgIGxpZmU6IDAuMzYsXG4gICAgICAgICAgICBtYXhMaWZlOiAwLjM2LFxuICAgICAgICAgICAgd2lkdGg6IDIuNixcbiAgICAgICAgICB9KTtcbiAgICAgICAgICBsYXRjaGVkKys7XG4gICAgICAgIH1cbiAgICAgICAgaWYgKGxhdGNoZWQgPiAwKSB7XG4gICAgICAgICAgcGxheVNmeCgnc25hcmUnLCB7IHZvbHVtZTogMC40NSwgaml0dGVyOiAwLjEyIH0pO1xuICAgICAgICAgIG5vZGUuY29vbGRvd24gPSBjZmcuY29vbGRvd247XG4gICAgICAgICAgbm9kZS5wdWxzZUdsb3cgPSAwLjg1O1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBoYXNJbmNvbWluZ01hbnVhbExpbmsobm9kZUlkOiBudW1iZXIpOiBib29sZWFuIHtcbiAgICByZXR1cm4gdGhpcy5ub2Rlcy5zb21lKChuKSA9PiBuLm1hbnVhbExpbmtzLmluY2x1ZGVzKG5vZGVJZCkpO1xuICB9XG5cbiAgcHJpdmF0ZSBwaWNrVGFyZ2V0KFxuICAgIG5vZGU6IENpcmN1aXROb2RlLFxuICAgIHJhbmdlUHg6IG51bWJlcixcbiAgICBjb21wYXJhdG9yOiAoYTogUGF0aG9nZW4sIGI6IFBhdGhvZ2VuKSA9PiBudW1iZXJcbiAgKTogUGF0aG9nZW4gfCBudWxsIHtcbiAgICBjb25zdCBjYW5kaWRhdGVzID0gdGhpcy5wYXRob2dlbnMuZmlsdGVyKFxuICAgICAgKHApID0+IHAuaHAgPiAwICYmIE1hdGguaHlwb3QocC54IC0gbm9kZS54LCBwLnkgLSBub2RlLnkpIDw9IHJhbmdlUHhcbiAgICApO1xuICAgIGlmIChjYW5kaWRhdGVzLmxlbmd0aCA9PT0gMCkgcmV0dXJuIG51bGw7XG4gICAgY2FuZGlkYXRlcy5zb3J0KGNvbXBhcmF0b3IpO1xuICAgIHJldHVybiBjYW5kaWRhdGVzWzBdO1xuICB9XG5cbiAgcHJpdmF0ZSBmaXJlQzNiQ2FzY2FkZShub2RlOiBDaXJjdWl0Tm9kZSwgZmlyc3RUYXJnZXQ6IFBhdGhvZ2VuLCBib29zdGVkOiBib29sZWFuKTogdm9pZCB7XG4gICAgLy8gQ291bnQgY29ubmVjdGVkIEMzYiBuZWlnaGJvcnMgZm9yIHNlbGYtYW1wbGlmeWluZyBjYXNjYWRlIGJvdW5jZXMhXG4gICAgY29uc3QgbGlua2VkQzNiQ291bnQgPSBub2RlLmxpbmtzLmZpbHRlcigoaWQpID0+IHtcbiAgICAgIGNvbnN0IG4gPSB0aGlzLm5vZGVzLmZpbmQoKHgpID0+IHguaWQgPT09IGlkKTtcbiAgICAgIHJldHVybiBuICYmIG4udHlwZSA9PT0gJ2MzYicgJiYgIW4uZmxpcHBlZDtcbiAgICB9KS5sZW5ndGg7XG5cbiAgICBjb25zdCBtYXhCb3VuY2VzID0gMiArIGxpbmtlZEMzYkNvdW50ICsgKGJvb3N0ZWQgPyAxIDogMCk7XG4gICAgY29uc3QgYm91bmNlUmFuZ2UgPSB0aGlzLmxheW91dC5oZXhTaXplICogMy4xO1xuXG4gICAgY29uc3QgaGl0SWRzID0gbmV3IFNldDxudW1iZXI+KCk7XG4gICAgbGV0IHByZXZYID0gbm9kZS54O1xuICAgIGxldCBwcmV2WSA9IG5vZGUueTtcbiAgICBsZXQgY3VycmVudDogUGF0aG9nZW4gfCBudWxsID0gZmlyc3RUYXJnZXQ7XG5cbiAgICBwbGF5U2Z4KCdjM2InLCB7IHZvbHVtZTogMC41NSwgaml0dGVyOiAwLjE0IH0pO1xuXG4gICAgZm9yIChsZXQgc3RlcCA9IDA7IHN0ZXAgPCBtYXhCb3VuY2VzICYmIGN1cnJlbnQ7IHN0ZXArKykge1xuICAgICAgaGl0SWRzLmFkZChjdXJyZW50LmlkKTtcbiAgICAgIGN1cnJlbnQub3Bzb25pemVkVGltZXIgPSA1LjU7XG4gICAgICBjdXJyZW50LmMzYlN0YWNrcyA9IE1hdGgubWluKDMsIGN1cnJlbnQuYzNiU3RhY2tzICsgMSk7XG4gICAgICB0aGlzLmRhbWFnZVBhdGhvZ2VuKGN1cnJlbnQsIDcgKyBsaW5rZWRDM2JDb3VudCAqIDIsIGZhbHNlKTtcblxuICAgICAgdGhpcy5ib2x0cy5wdXNoKHtcbiAgICAgICAgeDE6IHByZXZYLFxuICAgICAgICB5MTogcHJldlksXG4gICAgICAgIHgyOiBjdXJyZW50LngsXG4gICAgICAgIHkyOiBjdXJyZW50LnksXG4gICAgICAgIGNvbG9yOiAweDRlZjJmZixcbiAgICAgICAgbGlmZTogMC4yNCxcbiAgICAgICAgbWF4TGlmZTogMC4yNCxcbiAgICAgICAgd2lkdGg6IHN0ZXAgPT09IDAgPyAzLjIgOiAyLjIsXG4gICAgICB9KTtcblxuICAgICAgcHJldlggPSBjdXJyZW50Lng7XG4gICAgICBwcmV2WSA9IGN1cnJlbnQueTtcblxuICAgICAgLy8gRmluZCBuZXh0IG5lYXJlc3QgdW5oaXQgcGF0aG9nZW4gZm9yIGRvbWlubyBDM2IgY2FzY2FkZSFcbiAgICAgIGxldCBuZXh0OiBQYXRob2dlbiB8IG51bGwgPSBudWxsO1xuICAgICAgbGV0IGJlc3REaXN0ID0gYm91bmNlUmFuZ2U7XG4gICAgICBmb3IgKGNvbnN0IGNhbmRpZGF0ZSBvZiB0aGlzLnBhdGhvZ2Vucykge1xuICAgICAgICBpZiAoY2FuZGlkYXRlLmhwIDw9IDAgfHwgaGl0SWRzLmhhcyhjYW5kaWRhdGUuaWQpKSBjb250aW51ZTtcbiAgICAgICAgY29uc3QgZCA9IE1hdGguaHlwb3QoY2FuZGlkYXRlLnggLSBwcmV2WCwgY2FuZGlkYXRlLnkgLSBwcmV2WSk7XG4gICAgICAgIGlmIChkIDwgYmVzdERpc3QpIHtcbiAgICAgICAgICBiZXN0RGlzdCA9IGQ7XG4gICAgICAgICAgbmV4dCA9IGNhbmRpZGF0ZTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgICAgY3VycmVudCA9IG5leHQ7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBmaXJlTWFjUmluZ1NuYXAobm9kZTogQ2lyY3VpdE5vZGUsIHRhcmdldDogUGF0aG9nZW4sIGJvb3N0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICBjb25zdCBpc1RhZ2dlZCA9IHRhcmdldC5vcHNvbml6ZWRUaW1lciA+IDA7XG4gICAgY29uc3QgbGlua2VkQzNiID0gbm9kZS5saW5rcy5zb21lKChpZCkgPT4ge1xuICAgICAgY29uc3QgbiA9IHRoaXMubm9kZXMuZmluZCgoeCkgPT4geC5pZCA9PT0gaWQpO1xuICAgICAgcmV0dXJuIG4gJiYgbi50eXBlID09PSAnYzNiJyAmJiAhbi5mbGlwcGVkO1xuICAgIH0pO1xuXG4gICAgdGhpcy5ib2x0cy5wdXNoKHtcbiAgICAgIHgxOiBub2RlLngsXG4gICAgICB5MTogbm9kZS55LFxuICAgICAgeDI6IHRhcmdldC54LFxuICAgICAgeTI6IHRhcmdldC55LFxuICAgICAgY29sb3I6IDB4ZmZiZjQ3LFxuICAgICAgbGlmZTogMC4yLFxuICAgICAgbWF4TGlmZTogMC4yLFxuICAgICAgd2lkdGg6IGlzVGFnZ2VkID8gMy4yIDogMS44LFxuICAgIH0pO1xuXG4gICAgaWYgKGlzVGFnZ2VkKSB7XG4gICAgICAvLyBTbmFwIGhleGFnb25hbCBNQUMgcHJvdGVpbiByaW5nIHNlZ21lbnRzIG9udG8gdGhlIG9wc29uaXplZCBwYXRob2dlbiFcbiAgICAgIGNvbnN0IHNlZ21lbnRzQWRkZWQgPSAoYm9vc3RlZCB8fCBsaW5rZWRDM2IpID8gMiA6IDE7XG4gICAgICB0YXJnZXQubWFjU2VnbWVudHMgPSBNYXRoLm1pbig2LCB0YXJnZXQubWFjU2VnbWVudHMgKyBzZWdtZW50c0FkZGVkKTtcbiAgICAgIHRhcmdldC5tYWNTbmFwRmxhc2ggPSAwLjI1O1xuXG4gICAgICBjb25zdCBzbmFwUmF0ZSA9IDAuODUgKyB0YXJnZXQubWFjU2VnbWVudHMgKiAwLjA4O1xuICAgICAgcGxheVNmeCgnbWFjX3NuYXAnLCB7IHZvbHVtZTogMC42NSwgcmF0ZTogc25hcFJhdGUgfSk7XG5cbiAgICAgIGlmICh0YXJnZXQubWFjU2VnbWVudHMgPj0gNikge1xuICAgICAgICAvLyBDb21wbGV0ZSA2LXNlZ21lbnQgaGV4YWdvbmFsIE1BQyByaW5nIC0+IExFVEhBTCBQT1JFIExZU0lTIFBPUCFcbiAgICAgICAgdGFyZ2V0Lm1hY1NlZ21lbnRzID0gMDtcbiAgICAgICAgY29uc3QgcG9yZURhbWFnZSA9IHRhcmdldC5pc0Jvc3MgPyAxMTUgOiB0YXJnZXQudHlwZSA9PT0gJ2FybW9yZWQnID8gODggOiA5OTk7XG4gICAgICAgIHRoaXMuYnVyc3RzLnB1c2goe1xuICAgICAgICAgIHg6IHRhcmdldC54LFxuICAgICAgICAgIHk6IHRhcmdldC55LFxuICAgICAgICAgIGNvbG9yOiAweGZmYmY0NyxcbiAgICAgICAgICByYWRpdXM6IHRhcmdldC5yYWRpdXMgKiAwLjgsXG4gICAgICAgICAgbWF4UmFkaXVzOiB0YXJnZXQucmFkaXVzICogMi43LFxuICAgICAgICAgIGxpZmU6IDAuNDIsXG4gICAgICAgICAgbWF4TGlmZTogMC40MixcbiAgICAgICAgICBpc0hleDogdHJ1ZSxcbiAgICAgICAgfSk7XG4gICAgICAgIHRoaXMuZGFtYWdlUGF0aG9nZW4odGFyZ2V0LCBwb3JlRGFtYWdlLCB0cnVlKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMuZGFtYWdlUGF0aG9nZW4odGFyZ2V0LCAxMCwgZmFsc2UpO1xuICAgICAgfVxuICAgIH0gZWxzZSB7XG4gICAgICAvLyBVbnRhZ2dlZCBzbGlwcGVyeSBiYWN0ZXJpYSByZXNpc3QgTUFDIGFzc2VtYmx5IHNsaWdodGx5LCB0YWtpbmcgbWlub3IgZ3JhemluZyBkYW1hZ2VcbiAgICAgIHBsYXlTZngoJ21hY19zbmFwJywgeyB2b2x1bWU6IDAuMywgcmF0ZTogMC43IH0pO1xuICAgICAgdGhpcy5kYW1hZ2VQYXRob2dlbih0YXJnZXQsIDksIGZhbHNlKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGRhbWFnZVBhdGhvZ2VuKHA6IFBhdGhvZ2VuLCBhbW91bnQ6IG51bWJlciwgaXNNYWNQb3A6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICBpZiAocC5ocCA8PSAwKSByZXR1cm47XG4gICAgcC5ocCAtPSBhbW91bnQ7XG4gICAgcC5oaXRGbGFzaCA9IDAuMTQ7XG5cbiAgICBpZiAocC5ocCA8PSAwKSB7XG4gICAgICB0aGlzLnBvcFBhdGhvZ2VuKHAsIGlzTWFjUG9wKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHBvcFBhdGhvZ2VuKHA6IFBhdGhvZ2VuLCBpc01hY1BvcDogYm9vbGVhbik6IHZvaWQge1xuICAgIHAuaHAgPSAwO1xuICAgIHRoaXMucG9wcGVkQ291bnQrKztcbiAgICBjb25zdCBib251c011bHQgPSBpc01hY1BvcCA/IDEuMjUgOiAxLjA7XG4gICAgY29uc3QgcmV3YXJkID0gTWF0aC5yb3VuZChwLnJld2FyZCAqIGJvbnVzTXVsdCk7XG4gICAgY29uc3QgcHRzID0gTWF0aC5yb3VuZChwLnNjb3JlVmFsdWUgKiBib251c011bHQpO1xuXG4gICAgdGhpcy5wbGFzbWEgKz0gcmV3YXJkO1xuICAgIHRoaXMuc2NvcmUgKz0gcHRzO1xuICAgIHRoaXMub3ZlcmxvYWRDaGFyZ2UgPSBNYXRoLm1pbihcbiAgICAgIE9WRVJMT0FEX01BWF9DSEFSR0UsXG4gICAgICB0aGlzLm92ZXJsb2FkQ2hhcmdlICsgKHAuaXNCb3NzID8gMzAgOiBPVkVSTE9BRF9QT1BfQ0hBUkdFKVxuICAgICk7XG5cbiAgICBwbGF5U2Z4KCdwb3AnLCB7IHZvbHVtZTogcC5pc0Jvc3MgPyAwLjk1IDogMC43MiwgcmF0ZTogcC5pc0Jvc3MgPyAwLjcyIDogMS4wLCBqaXR0ZXI6IDAuMTIgfSk7XG4gICAgaWYgKHAuaXNCb3NzKSB7XG4gICAgICB0aGlzLmNhbWVyYXMubWFpbi5zaGFrZSgyODAsIDAuMDExKTtcbiAgICB9XG5cbiAgICAvLyBDcmlzcCBseXNpcyBwb3AgcmluZ3NcbiAgICB0aGlzLmJ1cnN0cy5wdXNoKHtcbiAgICAgIHg6IHAueCxcbiAgICAgIHk6IHAueSxcbiAgICAgIGNvbG9yOiBpc01hY1BvcCA/IDB4ZmZiZjQ3IDogMHg0ZWYyZmYsXG4gICAgICByYWRpdXM6IHAucmFkaXVzICogMC41LFxuICAgICAgbWF4UmFkaXVzOiBwLnJhZGl1cyAqIChwLmlzQm9zcyA/IDMuNCA6IDIuMyksXG4gICAgICBsaWZlOiAwLjQ1LFxuICAgICAgbWF4TGlmZTogMC40NSxcbiAgICAgIGlzSGV4OiB0cnVlLFxuICAgIH0pO1xuICAgIHRoaXMuYnVyc3RzLnB1c2goe1xuICAgICAgeDogcC54LFxuICAgICAgeTogcC55LFxuICAgICAgY29sb3I6IDB4ZmY1ZTg0LFxuICAgICAgcmFkaXVzOiBwLnJhZGl1cyAqIDAuMyxcbiAgICAgIG1heFJhZGl1czogcC5yYWRpdXMgKiAxLjksXG4gICAgICBsaWZlOiAwLjM0LFxuICAgICAgbWF4TGlmZTogMC4zNCxcbiAgICAgIGlzSGV4OiBmYWxzZSxcbiAgICB9KTtcblxuICAgIHRoaXMuYWRkRmxvYXRpbmdUZXh0KFxuICAgICAgcC54LFxuICAgICAgcC55IC0gMTIsXG4gICAgICBpc01hY1BvcCA/IGBMWVNFRCEgKyR7cmV3YXJkfWAgOiBgKyR7cmV3YXJkfSBDM2AsXG4gICAgICBpc01hY1BvcCA/ICcjZmZiZjQ3JyA6ICcjNGVmMmZmJ1xuICAgICk7XG5cbiAgICBwLnNwcml0ZT8uZGVzdHJveSgpO1xuICAgIHRoaXMucGF0aG9nZW5zID0gdGhpcy5wYXRob2dlbnMuZmlsdGVyKCh4KSA9PiB4LmlkICE9PSBwLmlkKTtcbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlUGF0aG9nZW5zKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBzdXJ2aXZvcnM6IFBhdGhvZ2VuW10gPSBbXTtcblxuICAgIGZvciAoY29uc3QgcCBvZiB0aGlzLnBhdGhvZ2Vucykge1xuICAgICAgaWYgKHAuaHAgPD0gMCkgY29udGludWU7XG5cbiAgICAgIHAub3Bzb25pemVkVGltZXIgPSBNYXRoLm1heCgwLCBwLm9wc29uaXplZFRpbWVyIC0gZHQpO1xuICAgICAgaWYgKHAub3Bzb25pemVkVGltZXIgPD0gMCkge1xuICAgICAgICBwLmMzYlN0YWNrcyA9IDA7XG4gICAgICB9XG4gICAgICBwLnNuYXJlZFRpbWVyID0gTWF0aC5tYXgoMCwgcC5zbmFyZWRUaW1lciAtIGR0KTtcbiAgICAgIGlmIChwLnNuYXJlZFRpbWVyIDw9IDApIHtcbiAgICAgICAgcC5zbmFyZWRCeU5vZGVJZCA9IG51bGw7XG4gICAgICB9XG4gICAgICBwLm1hY1NuYXBGbGFzaCA9IE1hdGgubWF4KDAsIHAubWFjU25hcEZsYXNoIC0gZHQpO1xuICAgICAgcC5zaXBob25GbGFzaCA9IE1hdGgubWF4KDAsIHAuc2lwaG9uRmxhc2ggLSBkdCk7XG4gICAgICBwLmhpdEZsYXNoID0gTWF0aC5tYXgoMCwgcC5oaXRGbGFzaCAtIGR0KTtcbiAgICAgIHAud29iYmxlUGhhc2UgKz0gZHQgKiAocC50eXBlID09PSAncnVubmVyJyA/IDEyIDogNik7XG5cbiAgICAgIC8vIENvbXB1dGUgZWZmZWN0aXZlIHNwZWVkIHdpdGggT3Bzb25pemF0aW9uIHNsb3cgKDQ1JSkgYW5kIEFkaGVzaXZlIFNuYXJlIGhvbGQgKDgwJSlcbiAgICAgIGxldCBzcGVlZE11bHQgPSAxLjA7XG4gICAgICBpZiAocC5vcHNvbml6ZWRUaW1lciA+IDApIHNwZWVkTXVsdCAqPSAwLjU1O1xuICAgICAgaWYgKHAuc25hcmVkVGltZXIgPiAwKSBzcGVlZE11bHQgKj0gcC5pc0Jvc3MgPyAwLjU1IDogMC4yO1xuXG4gICAgICBwLnBhdGhUICs9IHAuYmFzZVNwZWVkICogc3BlZWRNdWx0ICogZHQ7XG5cbiAgICAgIGNvbnN0IGxhbmUgPSBMQU5FX0hFWF9QQVRIU1twLmxhbmVJbmRleF0gPz8gTEFORV9IRVhfUEFUSFNbMV07XG4gICAgICBpZiAocC5wYXRoVCA+PSBsYW5lLmxlbmd0aCAtIDEpIHtcbiAgICAgICAgLy8gUGF0aG9nZW4gYnJlYWNoZWQgVml0YWwgVGlzc3VlIEJhcnJpZXIhXG4gICAgICAgIHRoaXMubGl2ZXMgPSBNYXRoLm1heCgwLCB0aGlzLmxpdmVzIC0gcC5kYW1hZ2VUb1Rpc3N1ZSk7XG4gICAgICAgIHBsYXlTZngoJ2JyZWFjaCcsIHsgdm9sdW1lOiAwLjg1IH0pO1xuICAgICAgICB0aGlzLmNhbWVyYXMubWFpbi5zaGFrZSgxODAsIDAuMDA3KTtcbiAgICAgICAgdGhpcy5hZGRGbG9hdGluZ1RleHQocC54IC0gMTYsIHAueSAtIDE0LCBgLSR7cC5kYW1hZ2VUb1Rpc3N1ZX0gVElTU1VFYCwgJyNmZjRkNzknKTtcbiAgICAgICAgcC5zcHJpdGU/LmRlc3Ryb3koKTtcblxuICAgICAgICBpZiAodGhpcy5saXZlcyA8PSAwKSB7XG4gICAgICAgICAgdGhpcy5oYW5kbGVHYW1lT3ZlcigpO1xuICAgICAgICAgIHJldHVybjtcbiAgICAgICAgfVxuICAgICAgICBjb250aW51ZTtcbiAgICAgIH1cblxuICAgICAgY29uc3QgcG9zID0gdGhpcy5ldmFsdWF0ZUxhbmVQb3NpdGlvbihwLmxhbmVJbmRleCwgcC5wYXRoVCk7XG4gICAgICBwLnggPSBwb3MueDtcbiAgICAgIHAueSA9IHBvcy55ICsgTWF0aC5zaW4ocC53b2JibGVQaGFzZSkgKiAocC5pc0Jvc3MgPyAyLjUgOiAzLjUpO1xuICAgICAgcC5hbmdsZSA9IHBvcy5hbmdsZTtcblxuICAgICAgaWYgKHAuc3ByaXRlKSB7XG4gICAgICAgIHAuc3ByaXRlLnNldFBvc2l0aW9uKHAueCwgcC55KTtcbiAgICAgICAgcC5zcHJpdGUuc2V0Um90YXRpb24ocC5hbmdsZSArIE1hdGguc2luKHAud29iYmxlUGhhc2UgKiAwLjcpICogMC4wOCk7XG4gICAgICAgIGlmIChwLmhpdEZsYXNoID4gMCkge1xuICAgICAgICAgIHAuc3ByaXRlLnNldFRpbnQoMHhmZmZmZmYpLnNldFRpbnRNb2RlKFBoYXNlci5UaW50TW9kZXMuRklMTCk7XG4gICAgICAgIH0gZWxzZSBpZiAocC5zaXBob25GbGFzaCA+IDApIHtcbiAgICAgICAgICBwLnNwcml0ZS5zZXRUaW50KDB4ZmZlMDhhKS5zZXRUaW50TW9kZShQaGFzZXIuVGludE1vZGVzLk1VTFRJUExZKTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICBwLnNwcml0ZS5jbGVhclRpbnQoKS5zZXRUaW50TW9kZShQaGFzZXIuVGludE1vZGVzLk1VTFRJUExZKTtcbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICBzdXJ2aXZvcnMucHVzaChwKTtcbiAgICB9XG5cbiAgICB0aGlzLnBhdGhvZ2VucyA9IHN1cnZpdm9ycztcbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlRWZmZWN0cyhkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgZm9yIChsZXQgaSA9IHRoaXMuYm9sdHMubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIHRoaXMuYm9sdHNbaV0ubGlmZSAtPSBkdDtcbiAgICAgIGlmICh0aGlzLmJvbHRzW2ldLmxpZmUgPD0gMCkgdGhpcy5ib2x0cy5zcGxpY2UoaSwgMSk7XG4gICAgfVxuICAgIGZvciAobGV0IGkgPSB0aGlzLmJ1cnN0cy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgdGhpcy5idXJzdHNbaV0ubGlmZSAtPSBkdDtcbiAgICAgIGlmICh0aGlzLmJ1cnN0c1tpXS5saWZlIDw9IDApIHRoaXMuYnVyc3RzLnNwbGljZShpLCAxKTtcbiAgICB9XG4gICAgZm9yIChsZXQgaSA9IHRoaXMuY2FsbG91dHMubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IGMgPSB0aGlzLmNhbGxvdXRzW2ldO1xuICAgICAgYy5saWZlIC09IGR0O1xuICAgICAgYy55ICs9IGMudnkgKiBkdDtcbiAgICAgIGlmIChjLm9iaikge1xuICAgICAgICBjLm9iai5zZXRQb3NpdGlvbihjLngsIGMueSk7XG4gICAgICAgIGMub2JqLnNldEFscGhhKE1hdGgubWF4KDAsIGMubGlmZSAvIGMubWF4TGlmZSkpO1xuICAgICAgfVxuICAgICAgaWYgKGMubGlmZSA8PSAwKSB7XG4gICAgICAgIGMub2JqPy5kZXN0cm95KCk7XG4gICAgICAgIHRoaXMuY2FsbG91dHMuc3BsaWNlKGksIDEpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgYWRkRmxvYXRpbmdUZXh0KHg6IG51bWJlciwgeTogbnVtYmVyLCB0ZXh0OiBzdHJpbmcsIGNvbG9yOiBzdHJpbmcpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5jYWxsb3V0cy5sZW5ndGggPiAyMikgcmV0dXJuO1xuICAgIGNvbnN0IG9iaiA9IHRoaXMuYWRkXG4gICAgICAudGV4dCh4LCB5LCB0ZXh0LCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdDaGFrcmFQZXRjaCwgc2Fucy1zZXJpZicsXG4gICAgICAgIGZvbnRTaXplOiAnMTNweCcsXG4gICAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgICBjb2xvcixcbiAgICAgICAgc3Ryb2tlOiAnIzA5MDQwYycsXG4gICAgICAgIHN0cm9rZVRoaWNrbmVzczogMyxcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAuNSlcbiAgICAgIC5zZXREZXB0aCg5KTtcblxuICAgIHRoaXMuY2FsbG91dHMucHVzaCh7XG4gICAgICB4LFxuICAgICAgeSxcbiAgICAgIHZ5OiAtMjgsXG4gICAgICB0ZXh0LFxuICAgICAgY29sb3IsXG4gICAgICBsaWZlOiAwLjksXG4gICAgICBtYXhMaWZlOiAwLjksXG4gICAgICBvYmosXG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIGhhbmRsZVZpY3RvcnkoKTogdm9pZCB7XG4gICAgdGhpcy5zY3JlZW4gPSAndmljdG9yeSc7XG4gICAgcGxheVNmeCgndmljdG9yeScsIHsgdm9sdW1lOiAwLjk1IH0pO1xuICAgIGNvbnN0IHByZXZCZXN0ID0gZ2V0U2F2ZWRSZWNvcmRzKCkuaGlnaFNjb3JlO1xuICAgIGNvbnN0IGJlc3QgPSBNYXRoLm1heChwcmV2QmVzdCwgTWF0aC5mbG9vcih0aGlzLnNjb3JlKSk7XG4gICAgcmVjb3JkUnVuU3RhdHModGhpcy5zY29yZSwgV0FWRVMubGVuZ3RoLCB0aGlzLnBvcHBlZENvdW50KS5jYXRjaCgoKSA9PiB7fSk7XG4gICAgdGhpcy51aS5zaG93RW5kTW9kYWwodHJ1ZSwgdGhpcy5zY29yZSwgdGhpcy5wb3BwZWRDb3VudCwgYmVzdCwgV0FWRVMubGVuZ3RoLCBXQVZFUy5sZW5ndGgpO1xuICAgIHRoaXMuc3luY1dpbmRvd1N0YXRlKCk7XG4gIH1cblxuICBwcml2YXRlIGhhbmRsZUdhbWVPdmVyKCk6IHZvaWQge1xuICAgIHRoaXMuc2NyZWVuID0gJ2dhbWVvdmVyJztcbiAgICBjb25zdCBwcmV2QmVzdCA9IGdldFNhdmVkUmVjb3JkcygpLmhpZ2hTY29yZTtcbiAgICBjb25zdCBiZXN0ID0gTWF0aC5tYXgocHJldkJlc3QsIE1hdGguZmxvb3IodGhpcy5zY29yZSkpO1xuICAgIHJlY29yZFJ1blN0YXRzKHRoaXMuc2NvcmUsIHRoaXMuY3VycmVudFdhdmVJbmRleCArIDEsIHRoaXMucG9wcGVkQ291bnQpLmNhdGNoKCgpID0+IHt9KTtcbiAgICB0aGlzLnVpLnNob3dFbmRNb2RhbChcbiAgICAgIGZhbHNlLFxuICAgICAgdGhpcy5zY29yZSxcbiAgICAgIHRoaXMucG9wcGVkQ291bnQsXG4gICAgICBiZXN0LFxuICAgICAgdGhpcy5jdXJyZW50V2F2ZUluZGV4ICsgMSxcbiAgICAgIFdBVkVTLmxlbmd0aFxuICAgICk7XG4gICAgdGhpcy5zeW5jV2luZG93U3RhdGUoKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyRnJhbWUoKTogdm9pZCB7XG4gICAgY29uc3QgdyA9IHRoaXMuc2NhbGUud2lkdGg7XG4gICAgY29uc3QgaCA9IHRoaXMuc2NhbGUuaGVpZ2h0O1xuXG4gICAgLy8gMS4gQW1iaWVudCBibG9vZCBwbGFzbWEgY29ycHVzY2xlc1xuICAgIHRoaXMuYW1iaWVudEdmeC5jbGVhcigpO1xuICAgIGZvciAoY29uc3QgYyBvZiB0aGlzLmFtYmllbnRDZWxscykge1xuICAgICAgY29uc3QgY3ggPSBjLnhOb3JtICogdztcbiAgICAgIGNvbnN0IGN5ID0gYy55Tm9ybSAqIGggKyBNYXRoLnNpbih0aGlzLnNpbVRpbWUgKiAxLjMgKyBjLnBoYXNlKSAqIDg7XG4gICAgICB0aGlzLmFtYmllbnRHZnguZmlsbFN0eWxlKDB4ZmY0ZDc5LCBjLmFscGhhKTtcbiAgICAgIHRoaXMuYW1iaWVudEdmeC5maWxsQ2lyY2xlKGN4LCBjeSwgYy5yYWRpdXMpO1xuICAgICAgdGhpcy5hbWJpZW50R2Z4LmxpbmVTdHlsZSgxLCAweDRlZjJmZiwgYy5hbHBoYSAqIDAuNTUpO1xuICAgICAgdGhpcy5hbWJpZW50R2Z4LnN0cm9rZUNpcmNsZShjeCwgY3ksIGMucmFkaXVzICogMS40NSk7XG4gICAgfVxuXG4gICAgLy8gMi4gVmFzY3VsYXIgUGxhc21hIEZsb3cgTGFuZXNcbiAgICB0aGlzLmxhbmVHZnguY2xlYXIoKTtcbiAgICBmb3IgKGxldCBsaSA9IDA7IGxpIDwgTEFORV9IRVhfUEFUSFMubGVuZ3RoOyBsaSsrKSB7XG4gICAgICBjb25zdCBsYW5lID0gTEFORV9IRVhfUEFUSFNbbGldO1xuICAgICAgY29uc3QgcHRzID0gbGFuZS5tYXAoKGMpID0+IGhleFRvV29ybGQoYy5jb2wsIGMucm93LCB0aGlzLmxheW91dCkpO1xuXG4gICAgICAvLyBPdXRlciBnbG93aW5nIHBsYXNtYSBjaGFubmVsXG4gICAgICB0aGlzLmxhbmVHZngubGluZVN0eWxlKHRoaXMubGF5b3V0LmhleFNpemUgKiAxLjA1LCAweDRkMTAyNSwgMC40Mik7XG4gICAgICB0aGlzLmxhbmVHZnguYmVnaW5QYXRoKCk7XG4gICAgICB0aGlzLmxhbmVHZngubW92ZVRvKHB0c1swXS54LCBwdHNbMF0ueSk7XG4gICAgICBmb3IgKGxldCBpID0gMTsgaSA8IHB0cy5sZW5ndGg7IGkrKykgdGhpcy5sYW5lR2Z4LmxpbmVUbyhwdHNbaV0ueCwgcHRzW2ldLnkpO1xuICAgICAgdGhpcy5sYW5lR2Z4LnN0cm9rZVBhdGgoKTtcblxuICAgICAgLy8gSW5uZXIgYnJpZ2h0IHBsYXNtYSBjdXJyZW50XG4gICAgICB0aGlzLmxhbmVHZngubGluZVN0eWxlKHRoaXMubGF5b3V0LmhleFNpemUgKiAwLjQyLCAweDllMWQ0NCwgMC4yOCk7XG4gICAgICB0aGlzLmxhbmVHZnguYmVnaW5QYXRoKCk7XG4gICAgICB0aGlzLmxhbmVHZngubW92ZVRvKHB0c1swXS54LCBwdHNbMF0ueSk7XG4gICAgICBmb3IgKGxldCBpID0gMTsgaSA8IHB0cy5sZW5ndGg7IGkrKykgdGhpcy5sYW5lR2Z4LmxpbmVUbyhwdHNbaV0ueCwgcHRzW2ldLnkpO1xuICAgICAgdGhpcy5sYW5lR2Z4LnN0cm9rZVBhdGgoKTtcblxuICAgICAgLy8gQW5pbWF0ZWQgZGlyZWN0aW9uYWwgZmxvdyBjaGV2cm9uc1xuICAgICAgY29uc3QgcGhhc2UgPSAodGhpcy5zaW1UaW1lICogMC45ICsgbGkgKiAwLjMzKSAlIDE7XG4gICAgICBmb3IgKGxldCBpID0gMDsgaSA8IHB0cy5sZW5ndGggLSAxOyBpKyspIHtcbiAgICAgICAgY29uc3QgYXggPSBQaGFzZXIuTWF0aC5MaW5lYXIocHRzW2ldLngsIHB0c1tpICsgMV0ueCwgcGhhc2UpO1xuICAgICAgICBjb25zdCBheSA9IFBoYXNlci5NYXRoLkxpbmVhcihwdHNbaV0ueSwgcHRzW2kgKyAxXS55LCBwaGFzZSk7XG4gICAgICAgIGNvbnN0IGFuZyA9IE1hdGguYXRhbjIocHRzW2kgKyAxXS55IC0gcHRzW2ldLnksIHB0c1tpICsgMV0ueCAtIHB0c1tpXS54KTtcbiAgICAgICAgY29uc3Qgc3ogPSB0aGlzLmxheW91dC5oZXhTaXplICogMC4xODtcbiAgICAgICAgdGhpcy5sYW5lR2Z4LmxpbmVTdHlsZSgxLjYsIDB4ZmY3YWEyLCAwLjM0KTtcbiAgICAgICAgdGhpcy5sYW5lR2Z4LmJlZ2luUGF0aCgpO1xuICAgICAgICB0aGlzLmxhbmVHZngubW92ZVRvKGF4IC0gTWF0aC5jb3MoYW5nIC0gMC42KSAqIHN6LCBheSAtIE1hdGguc2luKGFuZyAtIDAuNikgKiBzeik7XG4gICAgICAgIHRoaXMubGFuZUdmeC5saW5lVG8oYXggKyBNYXRoLmNvcyhhbmcpICogc3ogKiAwLjQsIGF5ICsgTWF0aC5zaW4oYW5nKSAqIHN6ICogMC40KTtcbiAgICAgICAgdGhpcy5sYW5lR2Z4LmxpbmVUbyhheCAtIE1hdGguY29zKGFuZyArIDAuNikgKiBzeiwgYXkgLSBNYXRoLnNpbihhbmcgKyAwLjYpICogc3opO1xuICAgICAgICB0aGlzLmxhbmVHZnguc3Ryb2tlUGF0aCgpO1xuICAgICAgfVxuXG4gICAgICAvLyBFbnRyeSBwb3J0YWwgKGxlZnQpICYgVml0YWwgVGlzc3VlIEJhcnJpZXIgKHJpZ2h0KVxuICAgICAgY29uc3QgZW50cnkgPSBwdHNbMF07XG4gICAgICBjb25zdCBleGl0ID0gcHRzW3B0cy5sZW5ndGggLSAxXTtcbiAgICAgIHRoaXMubGFuZUdmeC5maWxsU3R5bGUoMHhmZjMzNjYsIDAuMjgpO1xuICAgICAgdGhpcy5sYW5lR2Z4LmZpbGxDaXJjbGUoZW50cnkueCwgZW50cnkueSwgdGhpcy5sYXlvdXQuaGV4U2l6ZSAqIDAuNTUpO1xuICAgICAgdGhpcy5sYW5lR2Z4LmxpbmVTdHlsZSgyLCAweGZmNWM4YSwgMC43Mik7XG4gICAgICB0aGlzLmxhbmVHZnguc3Ryb2tlQ2lyY2xlKGVudHJ5LngsIGVudHJ5LnksIHRoaXMubGF5b3V0LmhleFNpemUgKiAwLjU1KTtcblxuICAgICAgdGhpcy5sYW5lR2Z4LmZpbGxTdHlsZSgweDRlZjJmZiwgMC4xNik7XG4gICAgICB0aGlzLmxhbmVHZnguZmlsbENpcmNsZShleGl0LngsIGV4aXQueSwgdGhpcy5sYXlvdXQuaGV4U2l6ZSAqIDAuNTUpO1xuICAgICAgdGhpcy5sYW5lR2Z4LmxpbmVTdHlsZSgyLjIsIDB4NGVmMmZmLCAwLjc1KTtcbiAgICAgIHRoaXMubGFuZUdmeC5zdHJva2VDaXJjbGUoZXhpdC54LCBleGl0LnksIHRoaXMubGF5b3V0LmhleFNpemUgKiAwLjU1KTtcbiAgICB9XG5cbiAgICAvLyAzLiBIZXhhZ29uYWwgQ2lyY3VpdCBTb2NrZXRzXG4gICAgdGhpcy5ncmlkR2Z4LmNsZWFyKCk7XG4gICAgY29uc3Qgc29ja2V0UiA9IHRoaXMubGF5b3V0LmhleFNpemUgKiAwLjg4O1xuICAgIGZvciAobGV0IHIgPSAwOyByIDwgR1JJRF9ST1dTOyByKyspIHtcbiAgICAgIGZvciAobGV0IGMgPSAwOyBjIDwgR1JJRF9DT0xTOyBjKyspIHtcbiAgICAgICAgaWYgKGlzTGFuZUNlbGwoYywgcikpIGNvbnRpbnVlO1xuICAgICAgICBjb25zdCBjZW50ZXIgPSBoZXhUb1dvcmxkKGMsIHIsIHRoaXMubGF5b3V0KTtcbiAgICAgICAgY29uc3QgY29ybmVycyA9IGdldFBvaW50eUhleFBvaW50cyhjZW50ZXIueCwgY2VudGVyLnksIHNvY2tldFIpO1xuICAgICAgICBjb25zdCBvY2N1cGllZCA9IEJvb2xlYW4odGhpcy5nZXROb2RlQXQoYywgcikpO1xuICAgICAgICBjb25zdCBpc0hvdmVyZWQgPVxuICAgICAgICAgIHRoaXMuc2NyZWVuID09PSAncGxheWluZycgJiZcbiAgICAgICAgICB0aGlzLmhvdmVyZWRIZXg/LmNvbCA9PT0gYyAmJlxuICAgICAgICAgIHRoaXMuaG92ZXJlZEhleD8ucm93ID09PSByO1xuXG4gICAgICAgIHRoaXMuZ3JpZEdmeC5maWxsU3R5bGUob2NjdXBpZWQgPyAweDEwMWMyZCA6IDB4MGQxMjIwLCBpc0hvdmVyZWQgPyAwLjY4IDogMC40Mik7XG4gICAgICAgIHRoaXMuZ3JpZEdmeC5maWxsUG9pbnRzKGNvcm5lcnMsIHRydWUpO1xuXG4gICAgICAgIGNvbnN0IGJvcmRlckNvbCA9IGlzSG92ZXJlZFxuICAgICAgICAgID8gdGhpcy5zZWxlY3RlZFRvb2wgPT09ICdmbGlwJ1xuICAgICAgICAgICAgPyAweGZmNGQ3OVxuICAgICAgICAgICAgOiBOT0RFX0NPTkZJR1NbdGhpcy5zZWxlY3RlZFRvb2xdLmNvbG9yXG4gICAgICAgICAgOiAweDNiN2E5OTtcbiAgICAgICAgdGhpcy5ncmlkR2Z4LmxpbmVTdHlsZShpc0hvdmVyZWQgPyAyLjQgOiAxLjEsIGJvcmRlckNvbCwgaXNIb3ZlcmVkID8gMC45MiA6IDAuMzQpO1xuICAgICAgICB0aGlzLmdyaWRHZnguc3Ryb2tlUG9pbnRzKGNvcm5lcnMsIHRydWUpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIDQuIEVuenltYXRpYyBQYXRod2F5IENvbmR1aXRzIGJldHdlZW4gbm9kZXNcbiAgICB0aGlzLmNvbmR1aXRHZnguY2xlYXIoKTtcbiAgICBjb25zdCBkcmF3blBhaXJzID0gbmV3IFNldDxzdHJpbmc+KCk7XG4gICAgZm9yIChjb25zdCBhIG9mIHRoaXMubm9kZXMpIHtcbiAgICAgIGZvciAoY29uc3QgYklkIG9mIGEubGlua3MpIHtcbiAgICAgICAgY29uc3QgYiA9IHRoaXMubm9kZXMuZmluZCgobikgPT4gbi5pZCA9PT0gYklkKTtcbiAgICAgICAgaWYgKCFiKSBjb250aW51ZTtcbiAgICAgICAgY29uc3Qga2V5ID0gYS5pZCA8IGIuaWQgPyBgJHthLmlkfS0ke2IuaWR9YCA6IGAke2IuaWR9LSR7YS5pZH1gO1xuICAgICAgICBjb25zdCBpc01hbnVhbCA9IGEubWFudWFsTGlua3MuaW5jbHVkZXMoYi5pZCkgfHwgYi5tYW51YWxMaW5rcy5pbmNsdWRlcyhhLmlkKTtcbiAgICAgICAgaWYgKGRyYXduUGFpcnMuaGFzKGtleSkpIGNvbnRpbnVlO1xuICAgICAgICBkcmF3blBhaXJzLmFkZChrZXkpO1xuXG4gICAgICAgIGNvbnN0IGNvbCA9IGlzTWFudWFsID8gMHg0ZWYyZmYgOiAweDU2YThjODtcbiAgICAgICAgdGhpcy5jb25kdWl0R2Z4LmxpbmVTdHlsZShpc01hbnVhbCA/IDQuMiA6IDIuMCwgY29sLCBpc01hbnVhbCA/IDAuNTUgOiAwLjI4KTtcbiAgICAgICAgdGhpcy5jb25kdWl0R2Z4LmxpbmVCZXR3ZWVuKGEueCwgYS55LCBiLngsIGIueSk7XG5cbiAgICAgICAgLy8gRmxvd2luZyBlbnp5bWF0aWMgcGFja2V0IHB1bHNlIGFsb25nIGNvbmR1aXRcbiAgICAgICAgY29uc3QgdCA9ICh0aGlzLnNpbVRpbWUgKiAoaXNNYW51YWwgPyAxLjQgOiAwLjc1KSArIChhLmlkICogMC4yMSkpICUgMTtcbiAgICAgICAgY29uc3QgcHggPSBQaGFzZXIuTWF0aC5MaW5lYXIoYS54LCBiLngsIHQpO1xuICAgICAgICBjb25zdCBweSA9IFBoYXNlci5NYXRoLkxpbmVhcihhLnksIGIueSwgdCk7XG4gICAgICAgIHRoaXMuY29uZHVpdEdmeC5maWxsU3R5bGUoaXNNYW51YWwgPyAweGZmYmY0NyA6IDB4N2VmNmZmLCBpc01hbnVhbCA/IDAuOTUgOiAwLjY1KTtcbiAgICAgICAgdGhpcy5jb25kdWl0R2Z4LmZpbGxDaXJjbGUocHgsIHB5LCBpc01hbnVhbCA/IDMuOCA6IDIuMyk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gRHJhZ2dpbmcgY29uZHVpdCBwcmV2aWV3IGxpbmVcbiAgICBpZiAodGhpcy5kcmFnU291cmNlTm9kZSkge1xuICAgICAgdGhpcy5jb25kdWl0R2Z4LmxpbmVTdHlsZSgzLCAweDRlZjJmZiwgMC44NSk7XG4gICAgICB0aGlzLmNvbmR1aXRHZngubGluZUJldHdlZW4oXG4gICAgICAgIHRoaXMuZHJhZ1NvdXJjZU5vZGUueCxcbiAgICAgICAgdGhpcy5kcmFnU291cmNlTm9kZS55LFxuICAgICAgICB0aGlzLnBvaW50ZXJXb3JsZC54LFxuICAgICAgICB0aGlzLnBvaW50ZXJXb3JsZC55XG4gICAgICApO1xuICAgIH1cblxuICAgIC8vIDUuIER5bmFtaWMgRlg6IE5vZGUgc2lwaG9uIHJpbmdzLCBCb3NzIEZsaXAgaGludHMsIFBhdGhvZ2VuIE9wc29uaXphdGlvbiBoYWxvcywgU25hcHBpbmcgTUFDIEhleCBSaW5ncywgQm9sdHMgJiBCdXJzdHNcbiAgICB0aGlzLmZ4R2Z4LmNsZWFyKCk7XG4gICAgdGhpcy5vdmVybGF5R2Z4LmNsZWFyKCk7XG5cbiAgICBjb25zdCBhY3RpdmVCb3NzID0gdGhpcy5nZXRBY3RpdmVCb3NzKCk7XG4gICAgY29uc3QgYm9zc1NpcGhvblB4ID0gQk9TU19TSVBIT05fUkFOR0VfSEVYICogdGhpcy5sYXlvdXQuaGV4U2l6ZSAqIDEuNzM7XG5cbiAgICBmb3IgKGNvbnN0IG5vZGUgb2YgdGhpcy5ub2Rlcykge1xuICAgICAgaWYgKG5vZGUuZmxpcHBlZCkge1xuICAgICAgICBjb25zdCByID0gdGhpcy5sYXlvdXQuaGV4U2l6ZSAqICgwLjk0ICsgTWF0aC5zaW4odGhpcy5zaW1UaW1lICogNykgKiAwLjA3KTtcbiAgICAgICAgY29uc3QgcHRzID0gZ2V0UG9pbnR5SGV4UG9pbnRzKG5vZGUueCwgbm9kZS55LCByKTtcbiAgICAgICAgdGhpcy5meEdmeC5saW5lU3R5bGUoMi44LCAweGZmYmY0NywgMC45KTtcbiAgICAgICAgdGhpcy5meEdmeC5zdHJva2VQb2ludHMocHRzLCB0cnVlKTtcbiAgICAgIH0gZWxzZSBpZiAoXG4gICAgICAgIGFjdGl2ZUJvc3MgJiZcbiAgICAgICAgTWF0aC5oeXBvdChub2RlLnggLSBhY3RpdmVCb3NzLngsIG5vZGUueSAtIGFjdGl2ZUJvc3MueSkgPD0gYm9zc1NpcGhvblB4XG4gICAgICApIHtcbiAgICAgICAgLy8gUHVsc2luZyByaW5nIGN1ZSBzaG93aW5nIHRoaXMgbm9kZSBjYW4gYmUgRkxJUFBFRCB0byBzaXBob24gdGhlIGJvc3MhXG4gICAgICAgIGNvbnN0IHB1bHNlID0gMC41NSArIDAuNDUgKiBNYXRoLnNpbih0aGlzLnNpbVRpbWUgKiA4KTtcbiAgICAgICAgY29uc3QgciA9IHRoaXMubGF5b3V0LmhleFNpemUgKiAoMC45OCArIHB1bHNlICogMC4xMik7XG4gICAgICAgIGNvbnN0IHB0cyA9IGdldFBvaW50eUhleFBvaW50cyhub2RlLngsIG5vZGUueSwgcik7XG4gICAgICAgIHRoaXMuZnhHZngubGluZVN0eWxlKDIuNCwgMHhmZjRkNzksIDAuNDUgKyBwdWxzZSAqIDAuNSk7XG4gICAgICAgIHRoaXMuZnhHZnguc3Ryb2tlUG9pbnRzKHB0cywgdHJ1ZSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gUGF0aG9nZW4gb3ZlcmxheXM6IEMzYiBPcHNvbml6YXRpb24gSGFsb3MsIEFkaGVzaXZlIFNuYXJlIFdlYnMsIFNuYXBwaW5nIEhleGFnb25hbCBNQUMgUmluZ3MsIEhQIEJhcnNcbiAgICBmb3IgKGNvbnN0IHAgb2YgdGhpcy5wYXRob2dlbnMpIHtcbiAgICAgIC8vIEMzYiBPcHNvbml6YXRpb24gSGFsbyAob3JiaXRpbmcgY3lhbiBwcm90ZWluIHRhZ3MpXG4gICAgICBpZiAocC5vcHNvbml6ZWRUaW1lciA+IDApIHtcbiAgICAgICAgY29uc3QgaGFsb1IgPSBwLnJhZGl1cyAqIDEuMjg7XG4gICAgICAgIHRoaXMuZnhHZngubGluZVN0eWxlKDIsIDB4NGVmMmZmLCAwLjcyKTtcbiAgICAgICAgdGhpcy5meEdmeC5zdHJva2VDaXJjbGUocC54LCBwLnksIGhhbG9SKTtcbiAgICAgICAgY29uc3QgdGFnQ291bnQgPSAzICsgcC5jM2JTdGFja3M7XG4gICAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgdGFnQ291bnQ7IGkrKykge1xuICAgICAgICAgIGNvbnN0IGEgPSB0aGlzLnNpbVRpbWUgKiAzLjIgKyAoaSAqIE1hdGguUEkgKiAyKSAvIHRhZ0NvdW50O1xuICAgICAgICAgIGNvbnN0IHR4ID0gcC54ICsgTWF0aC5jb3MoYSkgKiBoYWxvUjtcbiAgICAgICAgICBjb25zdCB0eSA9IHAueSArIE1hdGguc2luKGEpICogaGFsb1I7XG4gICAgICAgICAgdGhpcy5meEdmeC5maWxsU3R5bGUoMHg3ZWY2ZmYsIDAuOTUpO1xuICAgICAgICAgIHRoaXMuZnhHZnguZmlsbENpcmNsZSh0eCwgdHksIDMuMik7XG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgLy8gQWRoZXNpdmUgU25hcmUgdmlzdWFsIHRldGhlclxuICAgICAgaWYgKHAuc25hcmVkVGltZXIgPiAwICYmIHAuc25hcmVkQnlOb2RlSWQgIT09IG51bGwpIHtcbiAgICAgICAgY29uc3Qgc25hcmVOb2RlID0gdGhpcy5ub2Rlcy5maW5kKChuKSA9PiBuLmlkID09PSBwLnNuYXJlZEJ5Tm9kZUlkKTtcbiAgICAgICAgaWYgKHNuYXJlTm9kZSkge1xuICAgICAgICAgIHRoaXMuZnhHZngubGluZVN0eWxlKDIuMiwgMHg0MmY1OWIsIDAuNjUpO1xuICAgICAgICAgIHRoaXMuZnhHZngubGluZUJldHdlZW4oc25hcmVOb2RlLngsIHNuYXJlTm9kZS55LCBwLngsIHAueSk7XG4gICAgICAgIH1cbiAgICAgICAgdGhpcy5meEdmeC5saW5lU3R5bGUoMiwgMHg0MmY1OWIsIDAuOCk7XG4gICAgICAgIHRoaXMuZnhHZnguc3Ryb2tlQ2lyY2xlKHAueCwgcC55LCBwLnJhZGl1cyAqIDEuMDUpO1xuICAgICAgfVxuXG4gICAgICAvLyBTbmFwcGluZyBIZXhhZ29uYWwgTUFDIFByb3RlaW4gUmluZyAoMS4uNiBicmlnaHQgYW1iZXItZ29sZCBzZWdtZW50cyEpXG4gICAgICBpZiAocC5tYWNTZWdtZW50cyA+IDApIHtcbiAgICAgICAgY29uc3QgaGV4UiA9IHAucmFkaXVzICogKHAubWFjU25hcEZsYXNoID4gMCA/IDEuNTIgOiAxLjM4KTtcbiAgICAgICAgY29uc3QgY29ybmVycyA9IGdldFBvaW50eUhleFBvaW50cyhwLngsIHAueSwgaGV4Uik7XG4gICAgICAgIHRoaXMuZnhHZngubGluZVN0eWxlKHAubWFjU25hcEZsYXNoID4gMCA/IDUuMiA6IDMuNiwgMHhmZmJmNDcsIDAuOTgpO1xuICAgICAgICBmb3IgKGxldCBzZWcgPSAwOyBzZWcgPCBwLm1hY1NlZ21lbnRzOyBzZWcrKykge1xuICAgICAgICAgIGNvbnN0IGMwID0gY29ybmVyc1tzZWcgJSA2XTtcbiAgICAgICAgICBjb25zdCBjMSA9IGNvcm5lcnNbKHNlZyArIDEpICUgNl07XG4gICAgICAgICAgdGhpcy5meEdmeC5saW5lQmV0d2VlbihjMC54LCBjMC55LCBjMS54LCBjMS55KTtcbiAgICAgICAgICAvLyBCcmlnaHQgcHJvdGVpbiByaXZldCBqb2ludCBhdCBlYWNoIHZlcnRleFxuICAgICAgICAgIHRoaXMuZnhHZnguZmlsbFN0eWxlKDB4ZmZmZmZmLCAwLjk1KTtcbiAgICAgICAgICB0aGlzLmZ4R2Z4LmZpbGxDaXJjbGUoYzAueCwgYzAueSwgMi44KTtcbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICAvLyBDb21wYWN0IEhQIGJhciBmb3IgZGFtYWdlZCBub24tYm9zc2VzICYgYm9zc2VzXG4gICAgICBpZiAocC5ocCA8IHAubWF4SHAgfHwgcC5pc0Jvc3MpIHtcbiAgICAgICAgY29uc3QgYmFyVyA9IHAuaXNCb3NzID8gcC5yYWRpdXMgKiAxLjkgOiBwLnJhZGl1cyAqIDEuNTU7XG4gICAgICAgIGNvbnN0IGJhckggPSBwLmlzQm9zcyA/IDYgOiA0O1xuICAgICAgICBjb25zdCBieCA9IHAueCAtIGJhclcgKiAwLjU7XG4gICAgICAgIGNvbnN0IGJ5ID0gcC55IC0gcC5yYWRpdXMgLSAxMDtcbiAgICAgICAgY29uc3QgcmF0aW8gPSBNYXRoLm1heCgwLCBwLmhwIC8gcC5tYXhIcCk7XG4gICAgICAgIHRoaXMub3ZlcmxheUdmeC5maWxsU3R5bGUoMHgwYjA1MTAsIDAuOCk7XG4gICAgICAgIHRoaXMub3ZlcmxheUdmeC5maWxsUmVjdChieCAtIDEsIGJ5IC0gMSwgYmFyVyArIDIsIGJhckggKyAyKTtcbiAgICAgICAgdGhpcy5vdmVybGF5R2Z4LmZpbGxTdHlsZShwLmlzQm9zcyA/IDB4ZmY0ZDc5IDogMHg0MmY1OWIsIDAuOTUpO1xuICAgICAgICB0aGlzLm92ZXJsYXlHZnguZmlsbFJlY3QoYngsIGJ5LCBiYXJXICogcmF0aW8sIGJhckgpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIEJvbHRzXG4gICAgZm9yIChjb25zdCBiIG9mIHRoaXMuYm9sdHMpIHtcbiAgICAgIGNvbnN0IGFscGhhID0gTWF0aC5tYXgoMCwgYi5saWZlIC8gYi5tYXhMaWZlKTtcbiAgICAgIHRoaXMuZnhHZngubGluZVN0eWxlKGIud2lkdGgsIGIuY29sb3IsIGFscGhhKTtcbiAgICAgIHRoaXMuZnhHZngubGluZUJldHdlZW4oYi54MSwgYi55MSwgYi54MiwgYi55Mik7XG4gICAgfVxuXG4gICAgLy8gUG9wIGJ1cnN0cyAmIE92ZXJsb2FkIHNob2Nrd2F2ZXNcbiAgICBmb3IgKGNvbnN0IGJ1cnN0IG9mIHRoaXMuYnVyc3RzKSB7XG4gICAgICBjb25zdCBwcm9ncmVzcyA9IDEgLSBidXJzdC5saWZlIC8gYnVyc3QubWF4TGlmZTtcbiAgICAgIGNvbnN0IHIgPSBQaGFzZXIuTWF0aC5MaW5lYXIoYnVyc3QucmFkaXVzLCBidXJzdC5tYXhSYWRpdXMsIHByb2dyZXNzKTtcbiAgICAgIGNvbnN0IGFscGhhID0gTWF0aC5tYXgoMCwgMSAtIHByb2dyZXNzKTtcbiAgICAgIHRoaXMuZnhHZngubGluZVN0eWxlKDMuNSAqIGFscGhhICsgMSwgYnVyc3QuY29sb3IsIGFscGhhKTtcbiAgICAgIGlmIChidXJzdC5pc0hleCkge1xuICAgICAgICBjb25zdCBwdHMgPSBnZXRQb2ludHlIZXhQb2ludHMoYnVyc3QueCwgYnVyc3QueSwgcik7XG4gICAgICAgIHRoaXMuZnhHZnguc3Ryb2tlUG9pbnRzKHB0cywgdHJ1ZSk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLmZ4R2Z4LnN0cm9rZUNpcmNsZShidXJzdC54LCBidXJzdC55LCByKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBIb3ZlciByYW5nZSBwcmV2aWV3IHdoZW4gcGxhY2luZyBhIG5vZGVcbiAgICBpZiAoXG4gICAgICB0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnICYmXG4gICAgICAhdGhpcy5wYXVzZWQgJiZcbiAgICAgIHRoaXMuaG92ZXJlZEhleCAmJlxuICAgICAgdGhpcy5zZWxlY3RlZFRvb2wgIT09ICdmbGlwJyAmJlxuICAgICAgaXNCdWlsZGFibGVTb2NrZXQodGhpcy5ob3ZlcmVkSGV4LmNvbCwgdGhpcy5ob3ZlcmVkSGV4LnJvdykgJiZcbiAgICAgICF0aGlzLmdldE5vZGVBdCh0aGlzLmhvdmVyZWRIZXguY29sLCB0aGlzLmhvdmVyZWRIZXgucm93KVxuICAgICkge1xuICAgICAgY29uc3QgcG9zID0gaGV4VG9Xb3JsZCh0aGlzLmhvdmVyZWRIZXguY29sLCB0aGlzLmhvdmVyZWRIZXgucm93LCB0aGlzLmxheW91dCk7XG4gICAgICBjb25zdCBjZmcgPSBOT0RFX0NPTkZJR1NbdGhpcy5zZWxlY3RlZFRvb2xdO1xuICAgICAgY29uc3QgcmFuZ2VQeCA9IGNmZy5yYW5nZUhleCAqIHRoaXMubGF5b3V0LmhleFNpemUgKiAxLjczO1xuICAgICAgdGhpcy5vdmVybGF5R2Z4LmxpbmVTdHlsZSgxLjYsIGNmZy5jb2xvciwgMC4zNik7XG4gICAgICB0aGlzLm92ZXJsYXlHZnguc3Ryb2tlQ2lyY2xlKHBvcy54LCBwb3MueSwgcmFuZ2VQeCk7XG4gICAgICB0aGlzLm92ZXJsYXlHZnguZmlsbFN0eWxlKGNmZy5jb2xvciwgMC4wNik7XG4gICAgICB0aGlzLm92ZXJsYXlHZnguZmlsbENpcmNsZShwb3MueCwgcG9zLnksIHJhbmdlUHgpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgc3luY0h1ZCgpOiB2b2lkIHtcbiAgICBjb25zdCBib3NzID0gdGhpcy5nZXRBY3RpdmVCb3NzKCk7XG4gICAgY29uc3QgZmxpcHBlZENvdW50ID0gdGhpcy5ub2Rlcy5maWx0ZXIoKG4pID0+IG4uZmxpcHBlZCkubGVuZ3RoO1xuICAgIGNvbnN0IGFjdGl2ZVNpcGhvbkJvbnVzID1cbiAgICAgIGJvc3MgJiYgZmxpcHBlZENvdW50ID4gMCA/IGZsaXBwZWRDb3VudCAqIDkgOiAwO1xuXG4gICAgdGhpcy51aS51cGRhdGVIdWQoe1xuICAgICAgcGxhc21hOiB0aGlzLnBsYXNtYSxcbiAgICAgIHRyaWNrbGVSYXRlOiBQQVNTSVZFX1RSSUNLTEVfUEVSX1NFQyArIGFjdGl2ZVNpcGhvbkJvbnVzLFxuICAgICAgd2F2ZTogTWF0aC5taW4oV0FWRVMubGVuZ3RoLCB0aGlzLmN1cnJlbnRXYXZlSW5kZXggKyAxKSxcbiAgICAgIHRvdGFsV2F2ZXM6IFdBVkVTLmxlbmd0aCxcbiAgICAgIGxpdmVzOiB0aGlzLmxpdmVzLFxuICAgICAgc2NvcmU6IHRoaXMuc2NvcmUsXG4gICAgICBvdmVybG9hZENoYXJnZTogdGhpcy5vdmVybG9hZENoYXJnZSxcbiAgICAgIHNlbGVjdGVkVG9vbDogdGhpcy5zZWxlY3RlZFRvb2wsXG4gICAgICBwYXVzZWQ6IHRoaXMucGF1c2VkLFxuICAgICAgYm9zczogYm9zc1xuICAgICAgICA/IHtcbiAgICAgICAgICAgIG5hbWU6IFBBVEhPR0VOX0NPTkZJR1NbYm9zcy50eXBlXS5sYWJlbCxcbiAgICAgICAgICAgIGhwOiBib3NzLmhwLFxuICAgICAgICAgICAgbWF4SHA6IGJvc3MubWF4SHAsXG4gICAgICAgICAgfVxuICAgICAgICA6IG51bGwsXG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIGJ1aWxkU3RhdGVTbmFwc2hvdCgpOiBHYW1lU3RhdGVTbmFwc2hvdCB7XG4gICAgY29uc3QgZmxpcHBlZE5vZGVzID0gdGhpcy5ub2Rlcy5maWx0ZXIoKG4pID0+IG4uZmxpcHBlZCkubGVuZ3RoO1xuICAgIHJldHVybiB7XG4gICAgICBzY3JlZW46IHRoaXMuc2NyZWVuLFxuICAgICAgc2NvcmU6IE1hdGguZmxvb3IodGhpcy5zY29yZSksXG4gICAgICBsaXZlczogdGhpcy5saXZlcyxcbiAgICAgIHBsYXNtYTogTWF0aC5mbG9vcih0aGlzLnBsYXNtYSksXG4gICAgICB3YXZlOiBNYXRoLm1pbihXQVZFUy5sZW5ndGgsIHRoaXMuY3VycmVudFdhdmVJbmRleCArIDEpLFxuICAgICAgdG90YWxXYXZlczogV0FWRVMubGVuZ3RoLFxuICAgICAgb3ZlcmxvYWRDaGFyZ2U6IE1hdGguZmxvb3IodGhpcy5vdmVybG9hZENoYXJnZSksXG4gICAgICBzZWxlY3RlZFRvb2w6IHRoaXMuc2VsZWN0ZWRUb29sLFxuICAgICAgbm9kZUNvdW50OiB0aGlzLm5vZGVzLmxlbmd0aCxcbiAgICAgIHBhdGhvZ2VuQ291bnQ6IHRoaXMucGF0aG9nZW5zLmxlbmd0aCxcbiAgICAgIHBvcHBlZENvdW50OiB0aGlzLnBvcHBlZENvdW50LFxuICAgICAgYm9zc0FjdGl2ZTogQm9vbGVhbih0aGlzLmdldEFjdGl2ZUJvc3MoKSksXG4gICAgICBwYXVzZWQ6IHRoaXMucGF1c2VkLFxuICAgICAgcGxheWVyOiB7XG4gICAgICAgIHg6IE1hdGgucm91bmQodGhpcy5zY2FsZS53aWR0aCAqIDAuNSksXG4gICAgICAgIHk6IE1hdGgucm91bmQodGhpcy5zY2FsZS5oZWlnaHQgKiAwLjUpLFxuICAgICAgICBub2RlczogdGhpcy5ub2Rlcy5sZW5ndGgsXG4gICAgICAgIGZsaXBwZWROb2RlcyxcbiAgICAgIH0sXG4gICAgfTtcbiAgfVxuXG4gIHByaXZhdGUgc3luY1dpbmRvd1N0YXRlKCk6IHZvaWQge1xuICAgIGlmICh3aW5kb3cuZ2FtZSkge1xuICAgICAgd2luZG93LmdhbWUuc3RhdGUgPSB0aGlzLmJ1aWxkU3RhdGVTbmFwc2hvdCgpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgcmVnaXN0ZXJXaW5kb3dIYW5kbGUoKTogdm9pZCB7XG4gICAgd2luZG93LmdhbWUgPSB7XG4gICAgICBzdGF0ZTogdGhpcy5idWlsZFN0YXRlU25hcHNob3QoKSxcbiAgICAgIHNpbTogKHNlY29uZHM6IG51bWJlcikgPT4ge1xuICAgICAgICBjb25zdCBzdGVwcyA9IE1hdGgubWF4KDEsIE1hdGgucm91bmQoc2Vjb25kcyAqIDYwKSk7XG4gICAgICAgIGNvbnN0IGR0ID0gc2Vjb25kcyAvIHN0ZXBzO1xuICAgICAgICBmb3IgKGxldCBpID0gMDsgaSA8IHN0ZXBzOyBpKyspIHtcbiAgICAgICAgICB0aGlzLnN0ZXBTaW11bGF0aW9uKGR0KTtcbiAgICAgICAgfVxuICAgICAgICB0aGlzLnJlbmRlckZyYW1lKCk7XG4gICAgICAgIHRoaXMuc3luY1dpbmRvd1N0YXRlKCk7XG4gICAgICB9LFxuICAgICAgcGF1c2U6ICgpID0+IHtcbiAgICAgICAgdGhpcy5wYXVzZWQgPSB0cnVlO1xuICAgICAgICB0aGlzLnN5bmNIdWQoKTtcbiAgICAgICAgdGhpcy5zeW5jV2luZG93U3RhdGUoKTtcbiAgICAgIH0sXG4gICAgICByZXN1bWU6ICgpID0+IHtcbiAgICAgICAgdGhpcy5wYXVzZWQgPSBmYWxzZTtcbiAgICAgICAgdGhpcy5zeW5jSHVkKCk7XG4gICAgICAgIHRoaXMuc3luY1dpbmRvd1N0YXRlKCk7XG4gICAgICB9LFxuICAgICAgc3RhcnRHYW1lOiAoKSA9PiB0aGlzLnN0YXJ0R2FtZSgpLFxuICAgICAgc2VsZWN0VG9vbDogKHRvb2w6IFRvb2xUeXBlKSA9PiB0aGlzLnNlbGVjdFRvb2wodG9vbCksXG4gICAgICB0cmlnZ2VyT3ZlcmxvYWQ6ICgpID0+IHRoaXMudHJpZ2dlck92ZXJsb2FkKCksXG4gICAgICBwbGFjZU5vZGVBdDogKGNvbDogbnVtYmVyLCByb3c6IG51bWJlciwgdHlwZT86IE5vZGVUeXBlKSA9PlxuICAgICAgICB0aGlzLnBsYWNlTm9kZUF0KGNvbCwgcm93LCB0eXBlKSxcbiAgICAgIGZsaXBOb2Rlc05lYXJCb3NzOiAoKSA9PiB0aGlzLmZsaXBOb2Rlc05lYXJCb3NzKCksXG4gICAgfTtcbiAgfVxufVxuIiwgImltcG9ydCB7IE5vZGVUeXBlLCBQYXRob2dlblR5cGUsIFdhdmVEZWZpbml0aW9uIH0gZnJvbSAnLi90eXBlcyc7XG5cbmV4cG9ydCBjb25zdCBHUklEX0NPTFMgPSAxMTtcbmV4cG9ydCBjb25zdCBHUklEX1JPV1MgPSA3O1xuXG5leHBvcnQgY29uc3QgU1RBUlRJTkdfUExBU01BID0gMTE1O1xuZXhwb3J0IGNvbnN0IFBBU1NJVkVfVFJJQ0tMRV9QRVJfU0VDID0gNS41O1xuZXhwb3J0IGNvbnN0IFNUQVJUSU5HX0xJVkVTID0gMTA7XG5cbmV4cG9ydCBjb25zdCBPVkVSTE9BRF9NQVhfQ0hBUkdFID0gMTAwO1xuZXhwb3J0IGNvbnN0IE9WRVJMT0FEX1BBU1NJVkVfUEVSX1NFQyA9IDMuMjtcbmV4cG9ydCBjb25zdCBPVkVSTE9BRF9QT1BfQ0hBUkdFID0gNS41O1xuZXhwb3J0IGNvbnN0IE9WRVJMT0FEX1NJUEhPTl9DSEFSR0UgPSA0LjA7XG5cbmV4cG9ydCBjb25zdCBCT1NTX1NJUEhPTl9SQU5HRV9IRVggPSAyLjY7XG5leHBvcnQgY29uc3QgV0lSRV9NQVhfSEVYX0RJU1QgPSAyO1xuXG5leHBvcnQgaW50ZXJmYWNlIE5vZGVDb25maWcge1xuICB0eXBlOiBOb2RlVHlwZTtcbiAgbGFiZWw6IHN0cmluZztcbiAgY29zdDogbnVtYmVyO1xuICByYW5nZUhleDogbnVtYmVyO1xuICBjb29sZG93bjogbnVtYmVyO1xuICBjb2xvcjogbnVtYmVyO1xuICBoZXhDb2xvcjogc3RyaW5nO1xuICB0ZXh0dXJlOiBzdHJpbmc7XG59XG5cbmV4cG9ydCBjb25zdCBOT0RFX0NPTkZJR1M6IFJlY29yZDxOb2RlVHlwZSwgTm9kZUNvbmZpZz4gPSB7XG4gIGMzYjoge1xuICAgIHR5cGU6ICdjM2InLFxuICAgIGxhYmVsOiAnQzNiIFRhZycsXG4gICAgY29zdDogMjUsXG4gICAgcmFuZ2VIZXg6IDIuMzUsXG4gICAgY29vbGRvd246IDAuOTUsXG4gICAgY29sb3I6IDB4NGVmMmZmLFxuICAgIGhleENvbG9yOiAnIzRlZjJmZicsXG4gICAgdGV4dHVyZTogJ25vZGVfYzNiJyxcbiAgfSxcbiAgbWFjOiB7XG4gICAgdHlwZTogJ21hYycsXG4gICAgbGFiZWw6ICdNQUMgUmluZycsXG4gICAgY29zdDogNDAsXG4gICAgcmFuZ2VIZXg6IDIuNTUsXG4gICAgY29vbGRvd246IDAuNjIsXG4gICAgY29sb3I6IDB4ZmZiZjQ3LFxuICAgIGhleENvbG9yOiAnI2ZmYmY0NycsXG4gICAgdGV4dHVyZTogJ25vZGVfbWFjJyxcbiAgfSxcbiAgc25hcmU6IHtcbiAgICB0eXBlOiAnc25hcmUnLFxuICAgIGxhYmVsOiAnU25hcmUnLFxuICAgIGNvc3Q6IDMwLFxuICAgIHJhbmdlSGV4OiAyLjE1LFxuICAgIGNvb2xkb3duOiAwLjQ1LFxuICAgIGNvbG9yOiAweDQyZjU5YixcbiAgICBoZXhDb2xvcjogJyM0MmY1OWInLFxuICAgIHRleHR1cmU6ICdub2RlX3NuYXJlJyxcbiAgfSxcbn07XG5cbmV4cG9ydCBpbnRlcmZhY2UgUGF0aG9nZW5Db25maWcge1xuICB0eXBlOiBQYXRob2dlblR5cGU7XG4gIGxhYmVsOiBzdHJpbmc7XG4gIGlzQm9zczogYm9vbGVhbjtcbiAgaHA6IG51bWJlcjtcbiAgc3BlZWQ6IG51bWJlcjsgLy8gd2F5cG9pbnRzIHBlciBzZWNvbmRcbiAgcmFkaXVzU2NhbGU6IG51bWJlcjsgLy8gcmVsYXRpdmUgdG8gaGV4U2l6ZVxuICByZXdhcmQ6IG51bWJlcjtcbiAgc2NvcmU6IG51bWJlcjtcbiAgdGlzc3VlRGFtYWdlOiBudW1iZXI7XG4gIHRleHR1cmU6IHN0cmluZztcbiAgZGlzcGxheVNjYWxlOiBudW1iZXI7XG59XG5cbmV4cG9ydCBjb25zdCBQQVRIT0dFTl9DT05GSUdTOiBSZWNvcmQ8UGF0aG9nZW5UeXBlLCBQYXRob2dlbkNvbmZpZz4gPSB7XG4gIGNvY2N1czoge1xuICAgIHR5cGU6ICdjb2NjdXMnLFxuICAgIGxhYmVsOiAnU2xpcHBlcnkgQ29jY3VzJyxcbiAgICBpc0Jvc3M6IGZhbHNlLFxuICAgIGhwOiA0MixcbiAgICBzcGVlZDogMC43MixcbiAgICByYWRpdXNTY2FsZTogMC40MixcbiAgICByZXdhcmQ6IDExLFxuICAgIHNjb3JlOiAxMDAsXG4gICAgdGlzc3VlRGFtYWdlOiAxLFxuICAgIHRleHR1cmU6ICdiYWN0ZXJpdW1fY29jY3VzJyxcbiAgICBkaXNwbGF5U2NhbGU6IDAuMjMsXG4gIH0sXG4gIHJ1bm5lcjoge1xuICAgIHR5cGU6ICdydW5uZXInLFxuICAgIGxhYmVsOiAnRmxhZ2VsbGF0ZWQgUnVubmVyJyxcbiAgICBpc0Jvc3M6IGZhbHNlLFxuICAgIGhwOiAzMCxcbiAgICBzcGVlZDogMS4zMixcbiAgICByYWRpdXNTY2FsZTogMC4zOCxcbiAgICByZXdhcmQ6IDEzLFxuICAgIHNjb3JlOiAxNDAsXG4gICAgdGlzc3VlRGFtYWdlOiAxLFxuICAgIHRleHR1cmU6ICdiYWN0ZXJpdW1fcnVubmVyJyxcbiAgICBkaXNwbGF5U2NhbGU6IDAuMjgsXG4gIH0sXG4gIGFybW9yZWQ6IHtcbiAgICB0eXBlOiAnYXJtb3JlZCcsXG4gICAgbGFiZWw6ICdBcm1vcmVkIFNwb3JlJyxcbiAgICBpc0Jvc3M6IGZhbHNlLFxuICAgIGhwOiAxMTUsXG4gICAgc3BlZWQ6IDAuNDgsXG4gICAgcmFkaXVzU2NhbGU6IDAuNTAsXG4gICAgcmV3YXJkOiAyMCxcbiAgICBzY29yZTogMjIwLFxuICAgIHRpc3N1ZURhbWFnZTogMixcbiAgICB0ZXh0dXJlOiAnYmFjdGVyaXVtX2FybW9yZWQnLFxuICAgIGRpc3BsYXlTY2FsZTogMC4yOCxcbiAgfSxcbiAganVnZ2VybmF1dDoge1xuICAgIHR5cGU6ICdqdWdnZXJuYXV0JyxcbiAgICBsYWJlbDogJ0NhcHN1bGUgSnVnZ2VybmF1dCcsXG4gICAgaXNCb3NzOiB0cnVlLFxuICAgIGhwOiA1MjAsXG4gICAgc3BlZWQ6IDAuMjUsXG4gICAgcmFkaXVzU2NhbGU6IDAuNzgsXG4gICAgcmV3YXJkOiA3NSxcbiAgICBzY29yZTogMTAwMCxcbiAgICB0aXNzdWVEYW1hZ2U6IDQsXG4gICAgdGV4dHVyZTogJ2Jvc3NfbGV2aWF0aGFuJyxcbiAgICBkaXNwbGF5U2NhbGU6IDAuMzQsXG4gIH0sXG4gIGxldmlhdGhhbjoge1xuICAgIHR5cGU6ICdsZXZpYXRoYW4nLFxuICAgIGxhYmVsOiAnQXBleCBCaW9maWxtIExldmlhdGhhbicsXG4gICAgaXNCb3NzOiB0cnVlLFxuICAgIGhwOiA5NjAsXG4gICAgc3BlZWQ6IDAuMjIsXG4gICAgcmFkaXVzU2NhbGU6IDAuOTIsXG4gICAgcmV3YXJkOiAxNTAsXG4gICAgc2NvcmU6IDI1MDAsXG4gICAgdGlzc3VlRGFtYWdlOiA2LFxuICAgIHRleHR1cmU6ICdib3NzX2xldmlhdGhhbicsXG4gICAgZGlzcGxheVNjYWxlOiAwLjQyLFxuICB9LFxufTtcblxuZXhwb3J0IGNvbnN0IFdBVkVTOiBXYXZlRGVmaW5pdGlvbltdID0gW1xuICB7XG4gICAgd2F2ZTogMSxcbiAgICBuYW1lOiAnRmlyc3QgQ29udGFjdCcsXG4gICAgc3VidGl0bGU6ICdUYWcgc2xpcHBlcnkgY29jY2kgd2l0aCBDM2IsIHRoZW4gcG9wIHRoZW0gd2l0aCBNQUMgcmluZ3MnLFxuICAgIHNwYXduczogW1xuICAgICAgeyBkZWxheTogMS4wLCB0eXBlOiAnY29jY3VzJywgbGFuZTogMSB9LFxuICAgICAgeyBkZWxheTogMi44LCB0eXBlOiAnY29jY3VzJywgbGFuZTogMSB9LFxuICAgICAgeyBkZWxheTogNC41LCB0eXBlOiAnY29jY3VzJywgbGFuZTogMCB9LFxuICAgICAgeyBkZWxheTogNi4yLCB0eXBlOiAnY29jY3VzJywgbGFuZTogMiB9LFxuICAgICAgeyBkZWxheTogOC4wLCB0eXBlOiAnY29jY3VzJywgbGFuZTogMSB9LFxuICAgICAgeyBkZWxheTogOS40LCB0eXBlOiAnY29jY3VzJywgbGFuZTogMCB9LFxuICAgICAgeyBkZWxheTogMTAuNiwgdHlwZTogJ2NvY2N1cycsIGxhbmU6IDIgfSxcbiAgICAgIHsgZGVsYXk6IDEyLjIsIHR5cGU6ICdjb2NjdXMnLCBsYW5lOiAxIH0sXG4gICAgICB7IGRlbGF5OiAxMy40LCB0eXBlOiAnY29jY3VzJywgbGFuZTogMSB9LFxuICAgIF0sXG4gIH0sXG4gIHtcbiAgICB3YXZlOiAyLFxuICAgIG5hbWU6ICdSYXBpZCBSdW5uZXJzJyxcbiAgICBzdWJ0aXRsZTogJ0RlcGxveSBBZGhlc2l2ZSBTbmFyZXMgdG8gaG9sZCBmYXN0IGZsYWdlbGxhdGVkIHJ1bm5lcnMnLFxuICAgIHNwYXduczogW1xuICAgICAgeyBkZWxheTogMC44LCB0eXBlOiAncnVubmVyJywgbGFuZTogMCB9LFxuICAgICAgeyBkZWxheTogMi4wLCB0eXBlOiAnY29jY3VzJywgbGFuZTogMSB9LFxuICAgICAgeyBkZWxheTogMy4xLCB0eXBlOiAncnVubmVyJywgbGFuZTogMiB9LFxuICAgICAgeyBkZWxheTogNC40LCB0eXBlOiAnY29jY3VzJywgbGFuZTogMCB9LFxuICAgICAgeyBkZWxheTogNS41LCB0eXBlOiAncnVubmVyJywgbGFuZTogMSB9LFxuICAgICAgeyBkZWxheTogNi42LCB0eXBlOiAncnVubmVyJywgbGFuZTogMSB9LFxuICAgICAgeyBkZWxheTogOC4wLCB0eXBlOiAnYXJtb3JlZCcsIGxhbmU6IDEgfSxcbiAgICAgIHsgZGVsYXk6IDkuMiwgdHlwZTogJ2NvY2N1cycsIGxhbmU6IDAgfSxcbiAgICAgIHsgZGVsYXk6IDEwLjIsIHR5cGU6ICdjb2NjdXMnLCBsYW5lOiAyIH0sXG4gICAgICB7IGRlbGF5OiAxMS40LCB0eXBlOiAncnVubmVyJywgbGFuZTogMCB9LFxuICAgICAgeyBkZWxheTogMTIuMiwgdHlwZTogJ3J1bm5lcicsIGxhbmU6IDIgfSxcbiAgICAgIHsgZGVsYXk6IDEzLjUsIHR5cGU6ICdjb2NjdXMnLCBsYW5lOiAxIH0sXG4gICAgXSxcbiAgfSxcbiAge1xuICAgIHdhdmU6IDMsXG4gICAgbmFtZTogJ0NhcHN1bGUgSnVnZ2VybmF1dCcsXG4gICAgc3VidGl0bGU6ICdJbnZhc2l2ZSBCb3NzISBGbGlwIG5lYXJieSBub2RlcyB0byBzaXBob24gQzMgcGxhc21hIGZyb20gaXQnLFxuICAgIHNwYXduczogW1xuICAgICAgeyBkZWxheTogMC44LCB0eXBlOiAnY29jY3VzJywgbGFuZTogMCB9LFxuICAgICAgeyBkZWxheTogMS41LCB0eXBlOiAnY29jY3VzJywgbGFuZTogMiB9LFxuICAgICAgeyBkZWxheTogMi41LCB0eXBlOiAnanVnZ2VybmF1dCcsIGxhbmU6IDEgfSxcbiAgICAgIHsgZGVsYXk6IDUuMCwgdHlwZTogJ3J1bm5lcicsIGxhbmU6IDAgfSxcbiAgICAgIHsgZGVsYXk6IDYuMiwgdHlwZTogJ3J1bm5lcicsIGxhbmU6IDIgfSxcbiAgICAgIHsgZGVsYXk6IDguMCwgdHlwZTogJ2NvY2N1cycsIGxhbmU6IDEgfSxcbiAgICAgIHsgZGVsYXk6IDkuMCwgdHlwZTogJ2NvY2N1cycsIGxhbmU6IDAgfSxcbiAgICAgIHsgZGVsYXk6IDEwLjAsIHR5cGU6ICdjb2NjdXMnLCBsYW5lOiAyIH0sXG4gICAgICB7IGRlbGF5OiAxMi4wLCB0eXBlOiAnYXJtb3JlZCcsIGxhbmU6IDAgfSxcbiAgICAgIHsgZGVsYXk6IDEzLjQsIHR5cGU6ICdydW5uZXInLCBsYW5lOiAyIH0sXG4gICAgICB7IGRlbGF5OiAxNC44LCB0eXBlOiAnY29jY3VzJywgbGFuZTogMSB9LFxuICAgIF0sXG4gIH0sXG4gIHtcbiAgICB3YXZlOiA0LFxuICAgIG5hbWU6ICdCaW9maWxtIFN1cmdlJyxcbiAgICBzdWJ0aXRsZTogJ0RlbnNlIGNsdXN0ZXJzIGluY29taW5nIFx1MjAxNCB1bmxlYXNoIE92ZXJsb2FkIFB1bHNlIHdoZW4gY2hhcmdlZCEnLFxuICAgIHNwYXduczogW1xuICAgICAgeyBkZWxheTogMC42LCB0eXBlOiAnYXJtb3JlZCcsIGxhbmU6IDAgfSxcbiAgICAgIHsgZGVsYXk6IDEuMiwgdHlwZTogJ2NvY2N1cycsIGxhbmU6IDAgfSxcbiAgICAgIHsgZGVsYXk6IDEuOCwgdHlwZTogJ2NvY2N1cycsIGxhbmU6IDEgfSxcbiAgICAgIHsgZGVsYXk6IDIuNCwgdHlwZTogJ2NvY2N1cycsIGxhbmU6IDIgfSxcbiAgICAgIHsgZGVsYXk6IDMuMiwgdHlwZTogJ3J1bm5lcicsIGxhbmU6IDEgfSxcbiAgICAgIHsgZGVsYXk6IDQuMCwgdHlwZTogJ3J1bm5lcicsIGxhbmU6IDAgfSxcbiAgICAgIHsgZGVsYXk6IDQuOCwgdHlwZTogJ2FybW9yZWQnLCBsYW5lOiAyIH0sXG4gICAgICB7IGRlbGF5OiA2LjAsIHR5cGU6ICdjb2NjdXMnLCBsYW5lOiAxIH0sXG4gICAgICB7IGRlbGF5OiA2LjYsIHR5cGU6ICdjb2NjdXMnLCBsYW5lOiAxIH0sXG4gICAgICB7IGRlbGF5OiA3LjQsIHR5cGU6ICdydW5uZXInLCBsYW5lOiAyIH0sXG4gICAgICB7IGRlbGF5OiA4LjQsIHR5cGU6ICdhcm1vcmVkJywgbGFuZTogMSB9LFxuICAgICAgeyBkZWxheTogOS42LCB0eXBlOiAncnVubmVyJywgbGFuZTogMCB9LFxuICAgICAgeyBkZWxheTogMTAuNCwgdHlwZTogJ3J1bm5lcicsIGxhbmU6IDIgfSxcbiAgICAgIHsgZGVsYXk6IDExLjQsIHR5cGU6ICdjb2NjdXMnLCBsYW5lOiAwIH0sXG4gICAgICB7IGRlbGF5OiAxMi4wLCB0eXBlOiAnY29jY3VzJywgbGFuZTogMSB9LFxuICAgICAgeyBkZWxheTogMTIuNiwgdHlwZTogJ2NvY2N1cycsIGxhbmU6IDIgfSxcbiAgICAgIHsgZGVsYXk6IDE0LjAsIHR5cGU6ICdhcm1vcmVkJywgbGFuZTogMCB9LFxuICAgICAgeyBkZWxheTogMTQuOCwgdHlwZTogJ2FybW9yZWQnLCBsYW5lOiAyIH0sXG4gICAgXSxcbiAgfSxcbiAge1xuICAgIHdhdmU6IDUsXG4gICAgbmFtZTogJ0FwZXggQmlvZmlsbSBMZXZpYXRoYW4nLFxuICAgIHN1YnRpdGxlOiAnRmluYWwgQm9zcyEgU2lwaG9uIGl0cyBtZW1icmFuZSwgd2lyZSBNQUMgY2FzY2FkZXMsIGFuZCBwb3AgaXQhJyxcbiAgICBzcGF3bnM6IFtcbiAgICAgIHsgZGVsYXk6IDAuNiwgdHlwZTogJ3J1bm5lcicsIGxhbmU6IDAgfSxcbiAgICAgIHsgZGVsYXk6IDEuMCwgdHlwZTogJ3J1bm5lcicsIGxhbmU6IDIgfSxcbiAgICAgIHsgZGVsYXk6IDIuMiwgdHlwZTogJ2xldmlhdGhhbicsIGxhbmU6IDEgfSxcbiAgICAgIHsgZGVsYXk6IDQuMiwgdHlwZTogJ2FybW9yZWQnLCBsYW5lOiAwIH0sXG4gICAgICB7IGRlbGF5OiA1LjAsIHR5cGU6ICdhcm1vcmVkJywgbGFuZTogMiB9LFxuICAgICAgeyBkZWxheTogNi41LCB0eXBlOiAnY29jY3VzJywgbGFuZTogMSB9LFxuICAgICAgeyBkZWxheTogNy4yLCB0eXBlOiAnY29jY3VzJywgbGFuZTogMCB9LFxuICAgICAgeyBkZWxheTogNy45LCB0eXBlOiAnY29jY3VzJywgbGFuZTogMiB9LFxuICAgICAgeyBkZWxheTogOS41LCB0eXBlOiAncnVubmVyJywgbGFuZTogMCB9LFxuICAgICAgeyBkZWxheTogMTAuMSwgdHlwZTogJ3J1bm5lcicsIGxhbmU6IDEgfSxcbiAgICAgIHsgZGVsYXk6IDEwLjcsIHR5cGU6ICdydW5uZXInLCBsYW5lOiAyIH0sXG4gICAgICB7IGRlbGF5OiAxMi41LCB0eXBlOiAnYXJtb3JlZCcsIGxhbmU6IDEgfSxcbiAgICAgIHsgZGVsYXk6IDEzLjgsIHR5cGU6ICdjb2NjdXMnLCBsYW5lOiAwIH0sXG4gICAgICB7IGRlbGF5OiAxNC40LCB0eXBlOiAnY29jY3VzJywgbGFuZTogMiB9LFxuICAgICAgeyBkZWxheTogMTUuOCwgdHlwZTogJ3J1bm5lcicsIGxhbmU6IDAgfSxcbiAgICAgIHsgZGVsYXk6IDE2LjQsIHR5cGU6ICdydW5uZXInLCBsYW5lOiAyIH0sXG4gICAgXSxcbiAgfSxcbl07XG4iLCAiaW1wb3J0IFBoYXNlciBmcm9tICdwaGFzZXInO1xuaW1wb3J0IHsgR1JJRF9DT0xTLCBHUklEX1JPV1MgfSBmcm9tICcuL2NvbmZpZyc7XG5pbXBvcnQgeyBIZXhDb29yZCB9IGZyb20gJy4vdHlwZXMnO1xuXG5leHBvcnQgaW50ZXJmYWNlIEJvYXJkTGF5b3V0IHtcbiAgaGV4U2l6ZTogbnVtYmVyO1xuICBvcmlnaW5YOiBudW1iZXI7XG4gIG9yaWdpblk6IG51bWJlcjtcbiAgYm9hcmRXaWR0aDogbnVtYmVyO1xuICBib2FyZEhlaWdodDogbnVtYmVyO1xufVxuXG5jb25zdCBTUVJUMyA9IE1hdGguc3FydCgzKTtcblxuLyoqXG4gKiBUaHJlZSBhcnRlcmlhbCBwbGFzbWEgZmxvdyBsYW5lcyB0cmF2ZXJzaW5nIHRoZSAxMXg3IG9kZC1yIHBvaW50eS10b3AgaGV4IGdyaWRcbiAqIGZyb20gQXJ0ZXJpYWwgRW50cnkgKGxlZnQsIGNvbCAwKSB0byBWaXRhbCBUaXNzdWUgQmFycmllciAocmlnaHQsIGNvbCAxMCkuXG4gKi9cbmV4cG9ydCBjb25zdCBMQU5FX0hFWF9QQVRIUzogSGV4Q29vcmRbXVtdID0gW1xuICAvLyBUb3AgQXJ0ZXJ5IChsYW5lIDApXG4gIFtcbiAgICB7IGNvbDogMCwgcm93OiAxIH0sXG4gICAgeyBjb2w6IDEsIHJvdzogMSB9LFxuICAgIHsgY29sOiAyLCByb3c6IDEgfSxcbiAgICB7IGNvbDogMywgcm93OiAwIH0sXG4gICAgeyBjb2w6IDQsIHJvdzogMCB9LFxuICAgIHsgY29sOiA1LCByb3c6IDEgfSxcbiAgICB7IGNvbDogNiwgcm93OiAxIH0sXG4gICAgeyBjb2w6IDcsIHJvdzogMSB9LFxuICAgIHsgY29sOiA4LCByb3c6IDAgfSxcbiAgICB7IGNvbDogOSwgcm93OiAxIH0sXG4gICAgeyBjb2w6IDEwLCByb3c6IDEgfSxcbiAgXSxcbiAgLy8gQ2VudHJhbCBBcnRlcnkgKGxhbmUgMSAtIHByaW1hcnkgYm9zcyAmIHN3YXJtIHNwaW5lKVxuICBbXG4gICAgeyBjb2w6IDAsIHJvdzogMyB9LFxuICAgIHsgY29sOiAxLCByb3c6IDMgfSxcbiAgICB7IGNvbDogMiwgcm93OiAzIH0sXG4gICAgeyBjb2w6IDMsIHJvdzogMyB9LFxuICAgIHsgY29sOiA0LCByb3c6IDMgfSxcbiAgICB7IGNvbDogNSwgcm93OiAzIH0sXG4gICAgeyBjb2w6IDYsIHJvdzogMyB9LFxuICAgIHsgY29sOiA3LCByb3c6IDMgfSxcbiAgICB7IGNvbDogOCwgcm93OiAzIH0sXG4gICAgeyBjb2w6IDksIHJvdzogMyB9LFxuICAgIHsgY29sOiAxMCwgcm93OiAzIH0sXG4gIF0sXG4gIC8vIEJvdHRvbSBBcnRlcnkgKGxhbmUgMilcbiAgW1xuICAgIHsgY29sOiAwLCByb3c6IDUgfSxcbiAgICB7IGNvbDogMSwgcm93OiA1IH0sXG4gICAgeyBjb2w6IDIsIHJvdzogNSB9LFxuICAgIHsgY29sOiAzLCByb3c6IDYgfSxcbiAgICB7IGNvbDogNCwgcm93OiA2IH0sXG4gICAgeyBjb2w6IDUsIHJvdzogNSB9LFxuICAgIHsgY29sOiA2LCByb3c6IDUgfSxcbiAgICB7IGNvbDogNywgcm93OiA1IH0sXG4gICAgeyBjb2w6IDgsIHJvdzogNiB9LFxuICAgIHsgY29sOiA5LCByb3c6IDUgfSxcbiAgICB7IGNvbDogMTAsIHJvdzogNSB9LFxuICBdLFxuXTtcblxuY29uc3QgTEFORV9DRUxMX1NFVCA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuZm9yIChjb25zdCBwYXRoIG9mIExBTkVfSEVYX1BBVEhTKSB7XG4gIGZvciAoY29uc3QgYyBvZiBwYXRoKSB7XG4gICAgTEFORV9DRUxMX1NFVC5hZGQoYCR7Yy5jb2x9LCR7Yy5yb3d9YCk7XG4gIH1cbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGlzTGFuZUNlbGwoY29sOiBudW1iZXIsIHJvdzogbnVtYmVyKTogYm9vbGVhbiB7XG4gIHJldHVybiBMQU5FX0NFTExfU0VULmhhcyhgJHtjb2x9LCR7cm93fWApO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gaXNWYWxpZEhleChjb2w6IG51bWJlciwgcm93OiBudW1iZXIpOiBib29sZWFuIHtcbiAgcmV0dXJuIGNvbCA+PSAwICYmIGNvbCA8IEdSSURfQ09MUyAmJiByb3cgPj0gMCAmJiByb3cgPCBHUklEX1JPV1M7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBpc0J1aWxkYWJsZVNvY2tldChjb2w6IG51bWJlciwgcm93OiBudW1iZXIpOiBib29sZWFuIHtcbiAgcmV0dXJuIGlzVmFsaWRIZXgoY29sLCByb3cpICYmICFpc0xhbmVDZWxsKGNvbCwgcm93KTtcbn1cblxuLyoqXG4gKiBDb21wdXRlcyByZXNwb25zaXZlIGJvYXJkIGdlb21ldHJ5IHNvIHRoZSAxMXg3IHBvaW50eS10b3AgaGV4IGdyaWQgZml0c1xuICogY2xlYW5seSBpbnNpZGUgYW55IGRlc2t0b3AsIGVkaXRvci1wYW5lLCBvciBtb2JpbGUgdmlld3BvcnQgd2l0aCBIVUQgc2FmZSBtYXJnaW5zLlxuICovXG5leHBvcnQgZnVuY3Rpb24gY29tcHV0ZUJvYXJkTGF5b3V0KHZpZXdXOiBudW1iZXIsIHZpZXdIOiBudW1iZXIpOiBCb2FyZExheW91dCB7XG4gIGNvbnN0IGlzQ29tcGFjdCA9IHZpZXdIIDwgNDYwIHx8IHZpZXdXIDwgNzIwO1xuICBjb25zdCB0b3BTYWZlID0gaXNDb21wYWN0ID8gNDYgOiA3MDtcbiAgY29uc3QgYm90dG9tU2FmZSA9IGlzQ29tcGFjdCA/IDYyIDogOTY7XG4gIGNvbnN0IHNpZGVTYWZlID0gaXNDb21wYWN0ID8gMTggOiAzNDtcblxuICBjb25zdCBhdmFpbFcgPSBNYXRoLm1heCgyNDAsIHZpZXdXIC0gc2lkZVNhZmUgKiAyKTtcbiAgY29uc3QgYXZhaWxIID0gTWF0aC5tYXgoMTgwLCB2aWV3SCAtIHRvcFNhZmUgLSBib3R0b21TYWZlKTtcblxuICAvLyBUb3RhbCB3aWR0aCBvZiBvZGQtciBwb2ludHktdG9wIGdyaWQgPSBzcXJ0KDMpICogKENPTFMgKyAwLjUpICogc2l6ZVxuICAvLyBUb3RhbCBoZWlnaHQgPSAoMS41ICogKFJPV1MgLSAxKSArIDIpICogc2l6ZVxuICBjb25zdCB3aWR0aEZhY3RvciA9IFNRUlQzICogKEdSSURfQ09MUyArIDAuNSk7XG4gIGNvbnN0IGhlaWdodEZhY3RvciA9IDEuNSAqIChHUklEX1JPV1MgLSAxKSArIDI7XG5cbiAgY29uc3QgaGV4U2l6ZSA9IE1hdGgubWF4KDE4LCBNYXRoLm1pbihhdmFpbFcgLyB3aWR0aEZhY3RvciwgYXZhaWxIIC8gaGVpZ2h0RmFjdG9yLCA1MikpO1xuICBjb25zdCBib2FyZFdpZHRoID0gd2lkdGhGYWN0b3IgKiBoZXhTaXplO1xuICBjb25zdCBib2FyZEhlaWdodCA9IGhlaWdodEZhY3RvciAqIGhleFNpemU7XG5cbiAgY29uc3Qgb3JpZ2luWCA9ICh2aWV3VyAtIGJvYXJkV2lkdGgpICogMC41ICsgKFNRUlQzICogMC41KSAqIGhleFNpemU7XG4gIGNvbnN0IG9yaWdpblkgPSB0b3BTYWZlICsgKGF2YWlsSCAtIGJvYXJkSGVpZ2h0KSAqIDAuNSArIGhleFNpemU7XG5cbiAgcmV0dXJuIHsgaGV4U2l6ZSwgb3JpZ2luWCwgb3JpZ2luWSwgYm9hcmRXaWR0aCwgYm9hcmRIZWlnaHQgfTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGhleFRvV29ybGQoY29sOiBudW1iZXIsIHJvdzogbnVtYmVyLCBsYXlvdXQ6IEJvYXJkTGF5b3V0KTogeyB4OiBudW1iZXI7IHk6IG51bWJlciB9IHtcbiAgY29uc3Qgb2Zmc2V0ID0gKHJvdyAmIDEpID09PSAxID8gMC41IDogMDtcbiAgY29uc3QgeCA9IGxheW91dC5vcmlnaW5YICsgU1FSVDMgKiBsYXlvdXQuaGV4U2l6ZSAqIChjb2wgKyBvZmZzZXQpO1xuICBjb25zdCB5ID0gbGF5b3V0Lm9yaWdpblkgKyAxLjUgKiBsYXlvdXQuaGV4U2l6ZSAqIHJvdztcbiAgcmV0dXJuIHsgeCwgeSB9O1xufVxuXG5leHBvcnQgZnVuY3Rpb24gb2RkUlRvQ3ViZShjb2w6IG51bWJlciwgcm93OiBudW1iZXIpOiB7IHE6IG51bWJlcjsgcjogbnVtYmVyOyBzOiBudW1iZXIgfSB7XG4gIGNvbnN0IHEgPSBjb2wgLSAoKHJvdyAtIChyb3cgJiAxKSkgPj4gMSk7XG4gIGNvbnN0IHIgPSByb3c7XG4gIHJldHVybiB7IHEsIHIsIHM6IC1xIC0gciB9O1xufVxuXG5leHBvcnQgZnVuY3Rpb24gaGV4RGlzdGFuY2UoYTogSGV4Q29vcmQsIGI6IEhleENvb3JkKTogbnVtYmVyIHtcbiAgY29uc3QgY2EgPSBvZGRSVG9DdWJlKGEuY29sLCBhLnJvdyk7XG4gIGNvbnN0IGNiID0gb2RkUlRvQ3ViZShiLmNvbCwgYi5yb3cpO1xuICByZXR1cm4gTWF0aC5tYXgoTWF0aC5hYnMoY2EucSAtIGNiLnEpLCBNYXRoLmFicyhjYS5yIC0gY2IuciksIE1hdGguYWJzKGNhLnMgLSBjYi5zKSk7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiB3b3JsZFRvTmVhcmVzdEhleCh3eDogbnVtYmVyLCB3eTogbnVtYmVyLCBsYXlvdXQ6IEJvYXJkTGF5b3V0KTogSGV4Q29vcmQgfCBudWxsIHtcbiAgbGV0IGJlc3Q6IEhleENvb3JkIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZXN0RGlzdFNxID0gKGxheW91dC5oZXhTaXplICogMC45NikgKiogMjtcbiAgZm9yIChsZXQgciA9IDA7IHIgPCBHUklEX1JPV1M7IHIrKykge1xuICAgIGZvciAobGV0IGMgPSAwOyBjIDwgR1JJRF9DT0xTOyBjKyspIHtcbiAgICAgIGNvbnN0IHAgPSBoZXhUb1dvcmxkKGMsIHIsIGxheW91dCk7XG4gICAgICBjb25zdCBkeCA9IHd4IC0gcC54O1xuICAgICAgY29uc3QgZHkgPSB3eSAtIHAueTtcbiAgICAgIGNvbnN0IGQyID0gZHggKiBkeCArIGR5ICogZHk7XG4gICAgICBpZiAoZDIgPCBiZXN0RGlzdFNxKSB7XG4gICAgICAgIGJlc3REaXN0U3EgPSBkMjtcbiAgICAgICAgYmVzdCA9IHsgY29sOiBjLCByb3c6IHIgfTtcbiAgICAgIH1cbiAgICB9XG4gIH1cbiAgcmV0dXJuIGJlc3Q7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBnZXRQb2ludHlIZXhQb2ludHMoY3g6IG51bWJlciwgY3k6IG51bWJlciwgcmFkaXVzOiBudW1iZXIpOiBQaGFzZXIuTWF0aC5WZWN0b3IyW10ge1xuICBjb25zdCBwdHM6IFBoYXNlci5NYXRoLlZlY3RvcjJbXSA9IFtdO1xuICBmb3IgKGxldCBpID0gMDsgaSA8IDY7IGkrKykge1xuICAgIGNvbnN0IGFuZ2xlID0gKE1hdGguUEkgLyAxODApICogKDYwICogaSAtIDMwKTtcbiAgICBwdHMucHVzaChcbiAgICAgIG5ldyBQaGFzZXIuTWF0aC5WZWN0b3IyKFxuICAgICAgICBjeCArIHJhZGl1cyAqIE1hdGguY29zKGFuZ2xlKSxcbiAgICAgICAgY3kgKyByYWRpdXMgKiBNYXRoLnNpbihhbmdsZSlcbiAgICAgIClcbiAgICApO1xuICB9XG4gIHJldHVybiBwdHM7XG59XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IFBsYXRmb3JtIHN0b3JhZ2UsIGF1dG8tc2F2ZSwgYW5kIHRvdWNoLWdhbWVwYWQgaGVscGVycyBmb3JcbiAqIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIFdyYXBzIGB3aW5kb3cucGlsbG93Zm9ydD8uc3RvcmFnZWAgKHdpdGggYSBzYWZlIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrIGZvclxuICogbG9jYWwgcGxheXRlc3RzIGFuZCBzdGFuZGFsb25lIHByZXZpZXdzKSBhbmQgYHdpbmRvdy5waWxsb3dmb3J0Py5nYW1lcGFkYFxuICogc28gZ2FtZXMgZG8gbm90IG5lZWQgdG8gcmUtaW1wbGVtZW50IHBlcnNpc3RlbmNlIHBsdW1iaW5nIG9yIHJlYWQgU0RLIGAuZC50c2BcbiAqIGZpbGVzIG9uIGV2ZXJ5IGJ1aWxkLlxuICovXG5cbi8qKiBBIHRvdWNoLWdhbWVwYWQgYnV0dG9uIHNwZWMgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCB0eXBlIEdhbWVwYWRCdXR0b24gPSB0cnVlIHwgc3RyaW5nIHwge2xhYmVsOiBzdHJpbmc7IGtleTogc3RyaW5nfTtcblxuLyoqIFRvdWNoLWdhbWVwYWQgY29udHJvbCBsYXlvdXQgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgR2FtZXBhZENvbnRyb2xzIHtcbiAgZHBhZD86IHRydWUgfCAnYXJyb3dzJyB8ICd3YXNkJztcbiAgYT86IEdhbWVwYWRCdXR0b247XG4gIGI/OiBHYW1lcGFkQnV0dG9uO1xuICB4PzogR2FtZXBhZEJ1dHRvbjtcbiAgeT86IEdhbWVwYWRCdXR0b247XG4gIGxvb2s/OiAoZHg6IG51bWJlciwgZHk6IG51bWJlcikgPT4gdm9pZDtcbiAgem9vbT86IHRydWU7XG59XG5cbi8qKiBPcHRpb25zIGZvciByZWdpc3RlckF1dG9TYXZlKCksIG1hdGNoaW5nIGBwaWxsb3dmb3J0L3N0b3JhZ2UuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1dG9TYXZlT3B0aW9ucyB7XG4gIC8qKiBQZXJpb2RpYyBzYXZlIGludGVydmFsIGluIG1zIChkZWZhdWx0IDEwMDAwLCBtaW4gMTAwMDsgMCBkaXNhYmxlcykuICovXG4gIGludGVydmFsTXM/OiBudW1iZXI7XG4gIC8qKiBXaGVuIHNldCwgcGVyc2lzdHMgdGhlIGNhbGxiYWNrJ3MgcmV0dXJuIHZhbHVlIHVuZGVyIHRoaXMgc2luZ2xlIGtleS4gKi9cbiAga2V5Pzogc3RyaW5nO1xufVxuXG4vKiogQ2FsbGJhY2sgcGFzc2VkIHRvIHJlZ2lzdGVyQXV0b1NhdmUoKS4gKi9cbmV4cG9ydCB0eXBlIEF1dG9TYXZlQ2FsbGJhY2sgPSAoXG4gIHJlYXNvbjogc3RyaW5nLFxuKSA9PlxuICB8IFJlY29yZDxzdHJpbmcsIHVua25vd24+XG4gIHwgdW5rbm93blxuICB8IHZvaWRcbiAgfCBQcm9taXNlPFJlY29yZDxzdHJpbmcsIHVua25vd24+IHwgdW5rbm93biB8IHZvaWQ+O1xuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydFN0b3JhZ2Uge1xuICBnZXQ8VCA9IHVua25vd24+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU/OiBUKTogUHJvbWlzZTxUIHwgbnVsbD47XG4gIHNldDxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+O1xuICBkZWxldGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+O1xuICBvbkF1dG9TYXZlKGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLCBvcHRpb25zPzogQXV0b1NhdmVPcHRpb25zKTogKCkgPT4gdm9pZDtcbn1cblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRHbG9iYWwge1xuICBzdG9yYWdlPzogUGlsbG93Zm9ydFN0b3JhZ2U7XG4gIGdhbWVwYWQ/OiB7XG4gICAgc2V0Q29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkO1xuICB9O1xufVxuXG4vKipcbiAqIE1heCB0aW1lIChtcykgdG8gd2FpdCBmb3IgdGhlIHBhcmVudC1mcmFtZSBzdG9yYWdlIGJyaWRnZSBiZWZvcmUgZmFsbGluZyBiYWNrXG4gKiB0byBgbG9jYWxTdG9yYWdlYC4gUHJldmVudHMgMTVzIGZyZWV6ZXMgd2hlbiBhIGdhbWUgaXMgZW1iZWRkZWQgaW4gYW4gaWZyYW1lXG4gKiB3aXRob3V0IFBpbGxvd2ZvcnQncyBzdG9yYWdlIGhvc3QgKGUuZy4gWmlwbGluZSBTeFMgb3IgQ3Jvd2RQaXgpLlxuICovXG5jb25zdCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyA9IDIwMDA7XG5cbi8qKiBTdG9yYWdlIGluc3RhbmNlcyB0aGF0IHRpbWVkIG91dCB3aXRoIG5vIGhvc3QgcmVzcG9uZGVyIChjaXJjdWl0IGJyZWFrZXIpLiAqL1xuY29uc3QgdGltZWRPdXRTdG9yYWdlcyA9IG5ldyBXZWFrU2V0PFBpbGxvd2ZvcnRTdG9yYWdlPigpO1xuXG5mdW5jdGlvbiBnZXRQaWxsb3dmb3J0KCk6IFBpbGxvd2ZvcnRHbG9iYWwgfCB1bmRlZmluZWQge1xuICByZXR1cm4gKGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfSkucGlsbG93Zm9ydDtcbn1cblxuZnVuY3Rpb24gY2FsbEhvc3RTdG9yYWdlPFQ+KFxuICBzdG9yYWdlOiBQaWxsb3dmb3J0U3RvcmFnZSxcbiAgZm46ICgpID0+IFByb21pc2U8VD4sXG4pOiBQcm9taXNlPFQ+IHtcbiAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIFByb21pc2UucmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgfVxuICByZXR1cm4gbmV3IFByb21pc2U8VD4oKHJlc29sdmUsIHJlamVjdCkgPT4ge1xuICAgIGxldCBzZXR0bGVkID0gZmFsc2U7XG4gICAgY29uc3QgdGltZXIgPSBzZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgIGlmIChzZXR0bGVkKSByZXR1cm47XG4gICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgIHRpbWVkT3V0U3RvcmFnZXMuYWRkKHN0b3JhZ2UpO1xuICAgICAgY29uc29sZS53YXJuKFxuICAgICAgICAnW3dlYi1raXRdIGhvc3Qgc3RvcmFnZSB0aW1lZCBvdXQ7IGZhbGxpbmcgYmFjayB0byBsb2NhbFN0b3JhZ2UgZm9yIHRoaXMgc2Vzc2lvbi4nLFxuICAgICAgKTtcbiAgICAgIHJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gICAgfSwgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMpO1xuXG4gICAgUHJvbWlzZS5yZXNvbHZlKClcbiAgICAgIC50aGVuKGZuKVxuICAgICAgLnRoZW4oXG4gICAgICAgICh2YWx1ZSkgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlc29sdmUodmFsdWUpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICAgKGVycikgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlamVjdChlcnIpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICk7XG4gIH0pO1xufVxuXG5mdW5jdGlvbiByZWFkTG9jYWxTdG9yYWdlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBUIHtcbiAgdHJ5IHtcbiAgICBjb25zdCByYXcgPSBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uZ2V0SXRlbShrZXkpO1xuICAgIGlmIChyYXcgPT09IG51bGwgfHwgcmF3ID09PSB1bmRlZmluZWQpIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gICAgcmV0dXJuIEpTT04ucGFyc2UocmF3KSBhcyBUO1xuICB9IGNhdGNoIHtcbiAgICByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICB9XG59XG5cbmZ1bmN0aW9uIHdyaXRlTG9jYWxTdG9yYWdlKGtleTogc3RyaW5nLCB2YWx1ZTogdW5rbm93bik6IHZvaWQge1xuICB0cnkge1xuICAgIGlmICh2YWx1ZSA9PT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCBzZXJpYWxpemVkID0gSlNPTi5zdHJpbmdpZnkodmFsdWUpO1xuICAgIGlmIChzZXJpYWxpemVkICE9PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5zZXRJdGVtKGtleSwgc2VyaWFsaXplZCk7XG4gICAgfVxuICB9IGNhdGNoIHtcbiAgICAvLyBPcGFxdWUgYmxvYjogaWZyYW1lcyBhbmQgcXVvdGEgZXJyb3JzIHRocm93OyBpZ25vcmUgc2FmZWx5LlxuICB9XG59XG5cbi8qKlxuICogUmVhZHMgcGVyc2lzdGVkIEpTT04gZm9yIGBrZXlgLCBmYWxsaW5nIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAgYW5kIHRoZW5cbiAqIGBkZWZhdWx0VmFsdWVgIHdoZW4gbWlzc2luZyBvciB1bnJlYWRhYmxlLlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gbG9hZFN0YXRlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmdldCkge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCB2YWx1ZSA9IGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PlxuICAgICAgICBzdG9yYWdlLmdldDxUPihrZXksIGRlZmF1bHRWYWx1ZSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHZhbHVlID09PSBudWxsIHx8IHZhbHVlID09PSB1bmRlZmluZWQgPyBkZWZhdWx0VmFsdWUgOiB2YWx1ZTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHJldHVybiByZWFkTG9jYWxTdG9yYWdlKGtleSwgZGVmYXVsdFZhbHVlKTtcbn1cblxuLyoqXG4gKiBQZXJzaXN0cyBKU09OLXNlcmlhbGl6YWJsZSBgdmFsdWVgIHVuZGVyIGBrZXlgIHZpYSBwbGF0Zm9ybSBzdG9yYWdlLCBmYWxsaW5nXG4gKiBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgLiBOZXZlciB0aHJvd3Mgb24gc3RvcmFnZSB1bmF2YWlsYWJpbGl0eS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHNhdmVTdGF0ZTxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LnNldCkge1xuICAgIHRyeSB7XG4gICAgICByZXR1cm4gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2Uuc2V0KGtleSwgdmFsdWUpKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHdyaXRlTG9jYWxTdG9yYWdlKGtleSwgdmFsdWUpO1xuICByZXR1cm4gdmFsdWU7XG59XG5cbi8qKiBEZWxldGVzIGBrZXlgIGZyb20gcGxhdGZvcm0gc3RvcmFnZSAob3IgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2spLiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGRlbGV0ZVN0YXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5kZWxldGUpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2UuZGVsZXRlKGtleSkpO1xuICAgICAgcmV0dXJuO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgdHJ5IHtcbiAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaW4gb3BhcXVlIGlmcmFtZXMuXG4gIH1cbn1cblxuZnVuY3Rpb24gbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogdm9pZCB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICB3cml0ZUxvY2FsU3RvcmFnZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgZm9yIChjb25zdCBbaywgdl0gb2YgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPikpIHtcbiAgICAgIGlmICh2ICE9PSB1bmRlZmluZWQpIHdyaXRlTG9jYWxTdG9yYWdlKGssIHYpO1xuICAgIH1cbiAgfVxufVxuXG5hc3luYyBmdW5jdGlvbiBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IFByb21pc2U8dm9pZD4ge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgYXdhaXQgc2F2ZVN0YXRlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pXG4gICAgICAgIC5maWx0ZXIoKFssIHZdKSA9PiB2ICE9PSB1bmRlZmluZWQpXG4gICAgICAgIC5tYXAoKFtrLCB2XSkgPT4gc2F2ZVN0YXRlKGssIHYpKSxcbiAgICApO1xuICB9XG59XG5cbi8qKlxuICogUmVnaXN0ZXJzIGFuIGF1dG8tc2F2ZSBjYWxsYmFjayB1c2luZyBgcGlsbG93Zm9ydC5zdG9yYWdlLm9uQXV0b1NhdmVgIHdoZW5cbiAqIGF2YWlsYWJsZSwgb3IgZmFsbHMgYmFjayB0byBgdmlzaWJpbGl0eWNoYW5nZWAsIGBwYWdlaGlkZWAsIGFuZCBhIHBlcmlvZGljXG4gKiB0aW1lciB3cml0aW5nIHRocm91Z2ggYHNhdmVTdGF0ZWAuIFJldHVybnMgYHVuc3Vic2NyaWJlKClgLlxuICovXG5leHBvcnQgZnVuY3Rpb24gcmVnaXN0ZXJBdXRvU2F2ZShcbiAgY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyA9IHt9LFxuKTogKCkgPT4gdm9pZCB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5vbkF1dG9TYXZlICYmICF0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBzdG9yYWdlLm9uQXV0b1NhdmUoYXN5bmMgKHJlYXNvbikgPT4ge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgICAgICByZXR1cm4gdW5kZWZpbmVkO1xuICAgICAgfVxuICAgICAgLy8gTWlycm9yIHRvIGxvY2FsU3RvcmFnZSAoY2F1Z2h0IG5vLW9wIGluIHJlYWwgUGlsbG93Zm9ydCBnYW1lIGlmcmFtZXMpXG4gICAgICAvLyBzbyBob3N0bGVzcyBpZnJhbWVzIHN0aWxsIHBlcnNpc3QgaWYgbm8gZWFybGllciByZWFkIHRpbWVkIG91dCwgd2hpbGVcbiAgICAgIC8vIHJldHVybmluZyBgZGF0YWAgcHJlc2VydmVzIHN0b3JhZ2UuanMncyBzZXRCYXRjaCArIGZsdXNoSW1tZWRpYXRlLlxuICAgICAgbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShkYXRhLCBvcHRpb25zKTtcbiAgICAgIHJldHVybiBkYXRhO1xuICAgIH0sIG9wdGlvbnMpO1xuICB9XG5cbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGNvbnN0IHJ1biA9IGFzeW5jIChyZWFzb246IHN0cmluZykgPT4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIHRyeSB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICB9IGNhdGNoIChlcnJvcikge1xuICAgICAgY29uc29sZS5lcnJvcignW3dlYi1raXRdIGF1dG8tc2F2ZTonLCBlcnJvcik7XG4gICAgfVxuICB9O1xuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCBsaXN0ZW5lck9wdHMgPSB7c2lnbmFsOiBhYm9ydC5zaWduYWx9O1xuICBjb25zdCBkb2MgPSAoZ2xvYmFsVGhpcyBhcyB7ZG9jdW1lbnQ/OiBEb2N1bWVudH0pLmRvY3VtZW50O1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBkb2M/LmFkZEV2ZW50TGlzdGVuZXIoXG4gICAgJ3Zpc2liaWxpdHljaGFuZ2UnLFxuICAgICgpID0+IHtcbiAgICAgIGlmIChkb2M/LnZpc2liaWxpdHlTdGF0ZSA9PT0gJ2hpZGRlbicpIHZvaWQgcnVuKCd2aXNpYmlsaXR5Y2hhbmdlJyk7XG4gICAgfSxcbiAgICBsaXN0ZW5lck9wdHMsXG4gICk7XG4gIHdpbj8uYWRkRXZlbnRMaXN0ZW5lcigncGFnZWhpZGUnLCAoKSA9PiB2b2lkIHJ1bigncGFnZWhpZGUnKSwgbGlzdGVuZXJPcHRzKTtcblxuICBjb25zdCByYXdJbnRlcnZhbCA9IG9wdGlvbnMuaW50ZXJ2YWxNcyA/PyAxMDAwMDtcbiAgbGV0IHRpbWVyOiBSZXR1cm5UeXBlPHR5cGVvZiBzZXRJbnRlcnZhbD4gfCBudWxsID0gbnVsbDtcbiAgaWYgKE51bWJlci5pc0Zpbml0ZShyYXdJbnRlcnZhbCkgJiYgcmF3SW50ZXJ2YWwgPiAwKSB7XG4gICAgY29uc3QgY2xhbXBlZE1zID0gTWF0aC5tYXgoMTAwMCwgcmF3SW50ZXJ2YWwpO1xuICAgIHRpbWVyID0gc2V0SW50ZXJ2YWwoKCkgPT4gdm9pZCBydW4oJ2ludGVydmFsJyksIGNsYW1wZWRNcyk7XG4gIH1cblxuICByZXR1cm4gKCkgPT4ge1xuICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICBhYm9ydC5hYm9ydCgpO1xuICAgIGlmICh0aW1lciAhPT0gbnVsbCkgY2xlYXJJbnRlcnZhbCh0aW1lcik7XG4gIH07XG59XG5cbi8qKlxuICogU2hvd3Mgb3IgdXBkYXRlcyB0b3VjaCBjb250cm9scyBvbiBwaG9uZXMsIG9yIGhpZGVzIHRoZW0gd2hlbiBgbnVsbGAuXG4gKiBTYWZlIG5vLW9wIHdoZW4gdGhlIHRvdWNoLWdhbWVwYWQgc2NyaXB0IGlzIG5vdCBsb2FkZWQuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBzZXRUb3VjaENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgKFxuICAgICAgZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9XG4gICAgKS5waWxsb3dmb3J0Py5nYW1lcGFkPy5zZXRDb250cm9scyhjb250cm9scyk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpZiB0b3VjaC1nYW1lcGFkIGhvc3Qgc2NyaXB0IGlzIHVuYXZhaWxhYmxlLlxuICB9XG59XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IEVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gcGx1bWJpbmcgZm9yIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIEhhbmRsZXMgZmlyc3QtZ2VzdHVyZSBBdWRpb0NvbnRleHQgdW5sb2NrLCBpZnJhbWUtc2FmZSBgZmV0Y2goc3RyaW5nKWAgYXVkaW9cbiAqIGxvYWRpbmcsIGxvb3BpbmcgQkdNIHdpdGggY3Jvc3NmYWRlL3N0b3AsIHJhdGUtbGltaXRlZCBvbmUtc2hvdCBTRlgsIHZvbHVtZVxuICogYnVzZXMsIGFuZCBvcHRpb25hbCBtdXRlIHBlcnNpc3RlbmNlLiBDb250YWlucyBubyBwcmVzZXQgc291bmRzOyBleHBvc2VzXG4gKiBgY29udGV4dGAgYW5kIGBzZnhHYWluYC9gYmdtR2FpbmAgc28gZ2FtZXMgd2l0aCBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocyBjYW5cbiAqIGNvbm5lY3QgaW50byB0aGUgc2FtZSB1bmxvY2tlZCwgbXV0ZS1hd2FyZSBidXMuXG4gKi9cblxuaW1wb3J0IHtsb2FkU3RhdGUsIHNhdmVTdGF0ZX0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5cbi8qKiBPcHRpb25zIGZvciBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb09wdGlvbnMge1xuICAvKiogSW5pdGlhbCBCR00gYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuNS4gKi9cbiAgYmdtVm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBTRlggYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuOC4gKi9cbiAgc2Z4Vm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBtdXRlIHN0YXRlIChvdmVycmlkZGVuIGlmIGBtdXRlU3RvcmFnZUtleWAgaGFzIGEgc2F2ZWQgdmFsdWUpLiAqL1xuICBtdXRlZD86IGJvb2xlYW47XG4gIC8qKiBXaGVuIHNldCwgbG9hZHMgYW5kIHBlcnNpc3RzIHRoZSBtdXRlIGJvb2xlYW4gdW5kZXIgdGhpcyBzdG9yYWdlIGtleS4gKi9cbiAgbXV0ZVN0b3JhZ2VLZXk/OiBzdHJpbmc7XG4gIC8qKiBEZWZhdWx0IG1pbmltdW0gbXMgYmV0d2VlbiBpZGVudGljYWwgU0ZYIHBsYXlzLiBEZWZhdWx0IDQwLiAqL1xuICBkZWZhdWx0U2Z4TWluR2FwTXM/OiBudW1iZXI7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHN1cHBseWluZyBhIGZha2UgQXVkaW9Db250ZXh0LiAqL1xuICBjcmVhdGVDb250ZXh0PzogKCkgPT4gQXVkaW9Db250ZXh0O1xuICAvKiogVGVzdCBob29rIGZvciB0aGUgbW9ub3RvbmljIGNsb2NrIChtcykuIERlZmF1bHRzIHRvIGBwZXJmb3JtYW5jZS5ub3dgLiAqL1xuICBub3c/OiAoKSA9PiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5QmdtKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEJnbVBsYXlPcHRpb25zIHtcbiAgbG9vcD86IGJvb2xlYW47XG4gIC8qKiBQZXItdHJhY2sgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBPcHRpb25hbCBmYWRlLWluL291dCBkdXJhdGlvbiBpbiBtcy4gRGVmYXVsdCAwLiAqL1xuICBmYWRlTXM/OiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5U2Z4KCkuICovXG5leHBvcnQgaW50ZXJmYWNlIFNmeFBsYXlPcHRpb25zIHtcbiAgLyoqIFBlci1wbGF5IGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogQmFzZSBwbGF5YmFjayByYXRlLiBEZWZhdWx0IDEuICovXG4gIHJhdGU/OiBudW1iZXI7XG4gIC8qKiBSYW5kb20gXHUwMEIxIHBsYXliYWNrIHJhdGUgc3ByZWFkIChlLmcuIDAuMDggXHUyMTkyIFtyYXRlLTAuMDgsIHJhdGUrMC4wOF0pLiAqL1xuICBqaXR0ZXI/OiBudW1iZXI7XG4gIC8qKiBNaW5pbXVtIG1zIGJldHdlZW4gcGxheXMgb2YgdGhlIHNhbWUga2V5LiBEZWZhdWx0cyB0byBgZGVmYXVsdFNmeE1pbkdhcE1zYC4gKi9cbiAgbWluR2FwTXM/OiBudW1iZXI7XG59XG5cbi8qKiBIYW5kbGUgcmV0dXJuZWQgYnkgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9NYW5hZ2VyIHtcbiAgLyoqIFVubG9ja2VkIEF1ZGlvQ29udGV4dCAobnVsbCBiZWZvcmUgZmlyc3QgdW5sb2NrIG9yIHdoZW4gdW5zdXBwb3J0ZWQpLiAqL1xuICByZWFkb25seSBjb250ZXh0OiBBdWRpb0NvbnRleHQgfCBudWxsO1xuICAvKiogQkdNIGdhaW4gYnVzIGZvciBjdXN0b20gcm91dGluZy4gKi9cbiAgcmVhZG9ubHkgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogU0ZYIGdhaW4gYnVzIGZvciBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocy4gKi9cbiAgcmVhZG9ubHkgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogTGF6aWx5IGNyZWF0ZXMgYW5kIHJlc3VtZXMgdGhlIEF1ZGlvQ29udGV4dDsgc2FmZSB0byBjYWxsIHJlcGVhdGVkbHkuICovXG4gIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+O1xuICAvKiogUHJlbG9hZHMgbmFtZWQgYXVkaW8gVVJMcyBpbiBwYXJhbGxlbDsgbmV2ZXIgcmVqZWN0cyBvbiBtaXNzaW5nIGZpbGVzLiAqL1xuICBsb2FkKFxuICAgIHRyYWNrczogUmVjb3JkPHN0cmluZywgc3RyaW5nIHwgVVJMPixcbiAgKTogUHJvbWlzZTx7bG9hZGVkOiBzdHJpbmdbXTsgZmFpbGVkOiBzdHJpbmdbXX0+O1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBsb29waW5nIEJHTS4gKi9cbiAgcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogQmdtUGxheU9wdGlvbnMpOiB2b2lkO1xuICAvKiogU3RvcHMgYWN0aXZlIEJHTSAod2l0aCBvcHRpb25hbCBmYWRlLW91dCBpbiBtcykuICovXG4gIHN0b3BCZ20oZmFkZU1zPzogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgYSBvbmUtc2hvdCBTRlguICovXG4gIHBsYXlTZngoa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IFNmeFBsYXlPcHRpb25zKTogdm9pZDtcbiAgc2V0TXV0ZWQobXV0ZWQ6IGJvb2xlYW4pOiB2b2lkO1xuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW47XG4gIGlzTXV0ZWQoKTogYm9vbGVhbjtcbiAgc2V0QmdtVm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgc2V0U2Z4Vm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFN0b3BzIGF1ZGlvLCByZW1vdmVzIGdlc3R1cmUgbGlzdGVuZXJzLCBhbmQgY2xvc2VzIHRoZSBBdWRpb0NvbnRleHQuICovXG4gIGRpc3Bvc2UoKTogdm9pZDtcbn1cblxuZnVuY3Rpb24gY2xhbXAwMSh2OiBudW1iZXIpOiBudW1iZXIge1xuICByZXR1cm4gTnVtYmVyLmlzRmluaXRlKHYpID8gTWF0aC5taW4oMSwgTWF0aC5tYXgoMCwgdikpIDogMDtcbn1cblxuYXN5bmMgZnVuY3Rpb24gcmVhZFNhdmVkTXV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8Ym9vbGVhbiB8IG51bGw+IHtcbiAgY29uc3QgdmFsID0gYXdhaXQgbG9hZFN0YXRlPGJvb2xlYW4gfCBudWxsPihrZXksIG51bGwpO1xuICByZXR1cm4gdHlwZW9mIHZhbCA9PT0gJ2Jvb2xlYW4nID8gdmFsIDogbnVsbDtcbn1cblxuZnVuY3Rpb24gd3JpdGVTYXZlZE11dGUoa2V5OiBzdHJpbmcsIG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gIHZvaWQgc2F2ZVN0YXRlKGtleSwgbXV0ZWQpO1xufVxuXG4vKiogQ3JlYXRlcyBhbiBlbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIG1hbmFnZXIgd2l0aCBhdXRvbWF0aWMgZ2VzdHVyZSB1bmxvY2suICovXG5leHBvcnQgZnVuY3Rpb24gY3JlYXRlQXVkaW8ob3B0aW9uczogQXVkaW9PcHRpb25zID0ge30pOiBBdWRpb01hbmFnZXIge1xuICBsZXQgYmdtVm9sdW1lID0gY2xhbXAwMShvcHRpb25zLmJnbVZvbHVtZSA/PyAwLjUpO1xuICBsZXQgc2Z4Vm9sdW1lID0gY2xhbXAwMShvcHRpb25zLnNmeFZvbHVtZSA/PyAwLjgpO1xuICBsZXQgbXV0ZWQgPSBCb29sZWFuKG9wdGlvbnMubXV0ZWQgPz8gZmFsc2UpO1xuICBjb25zdCBtdXRlU3RvcmFnZUtleSA9IG9wdGlvbnMubXV0ZVN0b3JhZ2VLZXk7XG4gIGNvbnN0IGRlZmF1bHRTZnhNaW5HYXBNcyA9IE1hdGgubWF4KDAsIG9wdGlvbnMuZGVmYXVsdFNmeE1pbkdhcE1zID8/IDQwKTtcbiAgY29uc3Qgbm93ID0gb3B0aW9ucy5ub3cgPz8gKCgpID0+IHBlcmZvcm1hbmNlLm5vdygpKTtcblxuICBsZXQgY3R4OiBBdWRpb0NvbnRleHQgfCBudWxsID0gbnVsbDtcbiAgbGV0IG1hc3RlckdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGxldCBtdXRlRXhwbGljaXRseVNldCA9IGZhbHNlO1xuXG4gIGNvbnN0IHJhd0J5dGVzID0gbmV3IE1hcDxzdHJpbmcsIEFycmF5QnVmZmVyPigpO1xuICBjb25zdCBkZWNvZGVkID0gbmV3IE1hcDxzdHJpbmcsIEF1ZGlvQnVmZmVyPigpO1xuICBjb25zdCBwZW5kaW5nTG9hZHMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTx2b2lkPj4oKTtcbiAgY29uc3QgcmVnaXN0ZXJlZEtleXMgPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgY29uc3QgcGVuZGluZ0RlY29kZXMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+PigpO1xuICBjb25zdCBsYXN0U2Z4QXQgPSBuZXcgTWFwPHN0cmluZywgbnVtYmVyPigpO1xuXG4gIGxldCBjdXJyZW50QmdtOiB7XG4gICAga2V5OiBzdHJpbmc7XG4gICAgc291cmNlOiBBdWRpb0J1ZmZlclNvdXJjZU5vZGU7XG4gICAgZ2FpbjogR2Fpbk5vZGU7XG4gIH0gfCBudWxsID0gbnVsbDtcbiAgbGV0IHBlbmRpbmdCZ206IHtrZXk6IHN0cmluZzsgb3B0czogQmdtUGxheU9wdGlvbnN9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBsb2FkaW5nQmdtS2V5OiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdlbmVyYXRpb24gPSAwO1xuXG4gIGlmIChtdXRlU3RvcmFnZUtleSkge1xuICAgIHZvaWQgcmVhZFNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSkudGhlbigoc2F2ZWQpID0+IHtcbiAgICAgIGlmICghZGlzcG9zZWQgJiYgIW11dGVFeHBsaWNpdGx5U2V0ICYmIHNhdmVkICE9PSBudWxsKSB7XG4gICAgICAgIG11dGVkID0gc2F2ZWQ7XG4gICAgICAgIHN5bmNHYWlucygpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gc3luY0dhaW5zKCk6IHZvaWQge1xuICAgIGlmIChtYXN0ZXJHYWluKSBtYXN0ZXJHYWluLmdhaW4udmFsdWUgPSBtdXRlZCA/IDAgOiAxO1xuICAgIGlmIChiZ21HYWluKSBiZ21HYWluLmdhaW4udmFsdWUgPSBiZ21Wb2x1bWU7XG4gICAgaWYgKHNmeEdhaW4pIHNmeEdhaW4uZ2Fpbi52YWx1ZSA9IHNmeFZvbHVtZTtcbiAgfVxuXG4gIGZ1bmN0aW9uIGVuc3VyZUNvbnRleHQoKTogQXVkaW9Db250ZXh0IHwgbnVsbCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBpZiAoY3R4KSByZXR1cm4gY3R4O1xuICAgIGNvbnN0IGN0b3IgPVxuICAgICAgb3B0aW9ucy5jcmVhdGVDb250ZXh0ID8/XG4gICAgICAoKCkgPT4ge1xuICAgICAgICBjb25zdCBBdWRpb0N0eCA9XG4gICAgICAgICAgZ2xvYmFsVGhpcy5BdWRpb0NvbnRleHQgPz9cbiAgICAgICAgICAoZ2xvYmFsVGhpcyBhcyB7d2Via2l0QXVkaW9Db250ZXh0PzogdHlwZW9mIEF1ZGlvQ29udGV4dH0pXG4gICAgICAgICAgICAud2Via2l0QXVkaW9Db250ZXh0O1xuICAgICAgICBpZiAoIUF1ZGlvQ3R4KSB0aHJvdyBuZXcgRXJyb3IoJ0F1ZGlvQ29udGV4dCB1bmF2YWlsYWJsZScpO1xuICAgICAgICByZXR1cm4gbmV3IEF1ZGlvQ3R4KCk7XG4gICAgICB9KTtcbiAgICB0cnkge1xuICAgICAgY3R4ID0gY3RvcigpO1xuICAgICAgbWFzdGVyR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIHNmeEdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgc2Z4R2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgbWFzdGVyR2Fpbi5jb25uZWN0KGN0eC5kZXN0aW5hdGlvbik7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSBjYXRjaCB7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gZmV0Y2hCeXRlcyh1cmw6IHN0cmluZyB8IFVSTCk6IFByb21pc2U8QXJyYXlCdWZmZXIgfCBudWxsPiB7XG4gICAgdHJ5IHtcbiAgICAgIC8vIFBsYWluIHN0cmluZyBmZXRjaCgpIHdvcmtzIGluc2lkZSB0aGUgYmxvYjogcHJldmlldyBpZnJhbWUgYnJpZGdlLlxuICAgICAgY29uc3QgcmVzID0gYXdhaXQgZmV0Y2goU3RyaW5nKHVybCkpO1xuICAgICAgaWYgKCFyZXMub2spIHJldHVybiBudWxsO1xuICAgICAgcmV0dXJuIGF3YWl0IHJlcy5hcnJheUJ1ZmZlcigpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gcmVzb2x2ZUJ1ZmZlcihrZXlPclVybDogc3RyaW5nKTogUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGNvbnN0IGNhY2hlZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoY2FjaGVkKSByZXR1cm4gY2FjaGVkO1xuICAgIGNvbnN0IGluZmxpZ2h0ID0gcGVuZGluZ0RlY29kZXMuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoaW5mbGlnaHQpIHJldHVybiBpbmZsaWdodDtcblxuICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgdHJ5IHtcbiAgICAgICAgY29uc3QgcGVuZGluZ0xvYWQgPSBwZW5kaW5nTG9hZHMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKHBlbmRpbmdMb2FkKSB7XG4gICAgICAgICAgYXdhaXQgcGVuZGluZ0xvYWQ7XG4gICAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBhZnRlckxvYWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgICAgICAgaWYgKGFmdGVyTG9hZCkgcmV0dXJuIGFmdGVyTG9hZDtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuIG51bGw7XG4gICAgICAgIGxldCBieXRlcyA9IHJhd0J5dGVzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmICghYnl0ZXMpIHtcbiAgICAgICAgICBpZiAocmVnaXN0ZXJlZEtleXMuaGFzKGtleU9yVXJsKSkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgZmV0Y2hlZCA9IGF3YWl0IGZldGNoQnl0ZXMoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmICghZmV0Y2hlZCB8fCBkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgYnl0ZXMgPSBmZXRjaGVkO1xuICAgICAgICB9XG4gICAgICAgIC8vIFNsaWNlIHNvIGRlY29kZUF1ZGlvRGF0YSBkZXRhY2hpbmcgdGhlIGJ1ZmZlciBkb2VzIG5vdCBjb3JydXB0IGNhY2hlLlxuICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBhdWRpb0N0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICBkZWNvZGVkLnNldChrZXlPclVybCwgYnVmKTtcbiAgICAgICAgcmV0dXJuIGJ1ZjtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgIH0gZmluYWxseSB7XG4gICAgICAgIHBlbmRpbmdEZWNvZGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICB9XG4gICAgfSkoKTtcbiAgICBwZW5kaW5nRGVjb2Rlcy5zZXQoa2V5T3JVcmwsIHRhc2spO1xuICAgIHJldHVybiB0YXNrO1xuICB9XG5cbiAgZnVuY3Rpb24gc3RvcEJnbShmYWRlTXMgPSAwKTogdm9pZCB7XG4gICAgYmdtR2VuZXJhdGlvbisrO1xuICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgIGlmICghY3VycmVudEJnbSkgcmV0dXJuO1xuICAgIGNvbnN0IGFjdGl2ZSA9IGN1cnJlbnRCZ207XG4gICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgdHJ5IHtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGN0eCAmJiBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uY2FuY2VsU2NoZWR1bGVkVmFsdWVzPy4odCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LihhY3RpdmUuZ2Fpbi5nYWluLnZhbHVlLCB0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCh0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AoKTtcbiAgICAgIH1cbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIFNvdXJjZSBtYXkgYWxyZWFkeSBoYXZlIGVuZGVkLlxuICAgIH1cbiAgfVxuXG4gIGZ1bmN0aW9uIHN0YXJ0QmdtTm93KGtleTogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucywgZ2VuOiBudW1iZXIpOiB2b2lkIHtcbiAgICBsb2FkaW5nQmdtS2V5ID0ga2V5O1xuICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXkpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgaWYgKGdlbiA9PT0gYmdtR2VuZXJhdGlvbiAmJiBsb2FkaW5nQmdtS2V5ID09PSBrZXkpIHtcbiAgICAgICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgICB9XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgZ2VuICE9PSBiZ21HZW5lcmF0aW9uIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhYmdtR2Fpbikge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAoY3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgICBwZW5kaW5nQmdtID0ge2tleSwgb3B0c307XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgY29uc3QgdGFyZ2V0Vm9sID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICBzb3VyY2UubG9vcCA9IG9wdHMubG9vcCA/PyB0cnVlO1xuICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3QoYmdtR2Fpbik7XG4gICAgICBjb25zdCBmYWRlTXMgPSBNYXRoLm1heCgwLCBvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LigwLCB0KTtcbiAgICAgICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKHRhcmdldFZvbCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gdGFyZ2V0Vm9sO1xuICAgICAgfVxuICAgICAgc291cmNlLm9uZW5kZWQgPSAoKSA9PiB7XG4gICAgICAgIGlmIChjdXJyZW50QmdtPy5zb3VyY2UgPT09IHNvdXJjZSkge1xuICAgICAgICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgICAgICB9XG4gICAgICB9O1xuICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICBjdXJyZW50QmdtID0ge2tleSwgc291cmNlLCBnYWlufTtcbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMgPSB7fSk6IHZvaWQge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGlmIChjdXJyZW50QmdtPy5rZXkgPT09IGtleU9yVXJsIHx8IGxvYWRpbmdCZ21LZXkgPT09IGtleU9yVXJsKSByZXR1cm47XG4gICAgc3RvcEJnbShvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICBjb25zdCBnZW4gPSArK2JnbUdlbmVyYXRpb247XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHBlbmRpbmdCZ20gPSB7a2V5OiBrZXlPclVybCwgb3B0c307XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHN0YXJ0QmdtTm93KGtleU9yVXJsLCBvcHRzLCBnZW4pO1xuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gdW5sb2NrKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHgpIHJldHVybjtcbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICB0cnkge1xuICAgICAgICBhd2FpdCBhdWRpb0N0eC5yZXN1bWUoKTtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgfVxuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3J1bm5pbmcnKSB7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgaWYgKHBlbmRpbmdCZ20gJiYgIWRpc3Bvc2VkKSB7XG4gICAgICAgIGNvbnN0IHtrZXksIG9wdHN9ID0gcGVuZGluZ0JnbTtcbiAgICAgICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgICAgIHN0YXJ0QmdtTm93KGtleSwgb3B0cywgYmdtR2VuZXJhdGlvbik7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGlmICh3aW4/LmFkZEV2ZW50TGlzdGVuZXIpIHtcbiAgICBjb25zdCBvbkdlc3R1cmUgPSAoKSA9PiB7XG4gICAgICB2b2lkIHVubG9jaygpO1xuICAgIH07XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gIH1cblxuICByZXR1cm4ge1xuICAgIGdldCBjb250ZXh0KCkge1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9LFxuICAgIGdldCBiZ21HYWluKCkge1xuICAgICAgcmV0dXJuIGJnbUdhaW47XG4gICAgfSxcbiAgICBnZXQgc2Z4R2FpbigpIHtcbiAgICAgIHJldHVybiBzZnhHYWluO1xuICAgIH0sXG4gICAgdW5sb2NrLFxuICAgIGFzeW5jIGxvYWQodHJhY2tzKSB7XG4gICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiB7bG9hZGVkOiBbXSwgZmFpbGVkOiBPYmplY3Qua2V5cyh0cmFja3MpfTtcbiAgICAgIGNvbnN0IGxvYWRlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGNvbnN0IGZhaWxlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgICBPYmplY3QuZW50cmllcyh0cmFja3MpLm1hcCgoW2tleSwgdXJsXSkgPT4ge1xuICAgICAgICAgIHJlZ2lzdGVyZWRLZXlzLmFkZChrZXkpO1xuICAgICAgICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgICAgICAgY29uc3QgYnl0ZXMgPSBhd2FpdCBmZXRjaEJ5dGVzKHVybCk7XG4gICAgICAgICAgICBpZiAoIWJ5dGVzIHx8IGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGlmIChjdHgpIHtcbiAgICAgICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBjdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgICAgICAgICBpZiAoZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIGRlY29kZWQuc2V0KGtleSwgYnVmKTtcbiAgICAgICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfSBjYXRjaCB7XG4gICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHJhd0J5dGVzLnNldChrZXksIGJ5dGVzKTtcbiAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgfSkoKTtcbiAgICAgICAgICBjb25zdCB0cmFja2VkID0gdGFzay5maW5hbGx5KCgpID0+IHtcbiAgICAgICAgICAgIGlmIChwZW5kaW5nTG9hZHMuZ2V0KGtleSkgPT09IHRyYWNrZWQpIHtcbiAgICAgICAgICAgICAgcGVuZGluZ0xvYWRzLmRlbGV0ZShrZXkpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH0pO1xuICAgICAgICAgIHBlbmRpbmdMb2Fkcy5zZXQoa2V5LCB0cmFja2VkKTtcbiAgICAgICAgICByZXR1cm4gdHJhY2tlZDtcbiAgICAgICAgfSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHtsb2FkZWQsIGZhaWxlZH07XG4gICAgfSxcbiAgICBwbGF5QmdtLFxuICAgIHN0b3BCZ20sXG4gICAgcGxheVNmeChrZXlPclVybCwgb3B0cyA9IHt9KSB7XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQpIHJldHVybjtcbiAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcgfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgIGNvbnN0IG1pbkdhcCA9IG9wdHMubWluR2FwTXMgPz8gZGVmYXVsdFNmeE1pbkdhcE1zO1xuICAgICAgY29uc3QgdCA9IG5vdygpO1xuICAgICAgY29uc3QgcHJldiA9IGxhc3RTZnhBdC5nZXQoa2V5T3JVcmwpO1xuICAgICAgaWYgKG1pbkdhcCA+IDAgJiYgcHJldiAhPT0gdW5kZWZpbmVkICYmIHQgLSBwcmV2IDwgbWluR2FwKSByZXR1cm47XG4gICAgICBsYXN0U2Z4QXQuc2V0KGtleU9yVXJsLCB0KTtcblxuICAgICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleU9yVXJsKS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgICBjb25zdCBiYXNlUmF0ZSA9IG9wdHMucmF0ZSA/PyAxO1xuICAgICAgICBjb25zdCBqaXR0ZXIgPSBvcHRzLmppdHRlciA/PyAwO1xuICAgICAgICBpZiAoc291cmNlLnBsYXliYWNrUmF0ZSkge1xuICAgICAgICAgIHNvdXJjZS5wbGF5YmFja1JhdGUudmFsdWUgPVxuICAgICAgICAgICAgaml0dGVyID4gMFxuICAgICAgICAgICAgICA/IE1hdGgubWF4KDAuMjUsIGJhc2VSYXRlICsgKE1hdGgucmFuZG9tKCkgKiAyIC0gMSkgKiBqaXR0ZXIpXG4gICAgICAgICAgICAgIDogYmFzZVJhdGU7XG4gICAgICAgIH1cbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICAgIGdhaW4uY29ubmVjdChzZnhHYWluKTtcbiAgICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICB9KTtcbiAgICB9LFxuICAgIHNldE11dGVkKG5leHQpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gQm9vbGVhbihuZXh0KTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgIH0sXG4gICAgdG9nZ2xlTXV0ZSgpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gIW11dGVkO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgICByZXR1cm4gbXV0ZWQ7XG4gICAgfSxcbiAgICBpc011dGVkOiAoKSA9PiBtdXRlZCxcbiAgICBzZXRCZ21Wb2x1bWUodm9sdW1lKSB7XG4gICAgICBiZ21Wb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIHNldFNmeFZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIHNmeFZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgZGlzcG9zZSgpIHtcbiAgICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICAgIHN0b3BCZ20oKTtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBjb25zdCB0b0Nsb3NlID0gY3R4O1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIG1hc3RlckdhaW4gPSBudWxsO1xuICAgICAgYmdtR2FpbiA9IG51bGw7XG4gICAgICBzZnhHYWluID0gbnVsbDtcbiAgICAgIHZvaWQgdG9DbG9zZT8uY2xvc2U/LigpLmNhdGNoKCgpID0+IHt9KTtcbiAgICB9LFxuICB9O1xufVxuIiwgImltcG9ydCB7IGNyZWF0ZUF1ZGlvIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpbyc7XG5cbmV4cG9ydCBjb25zdCBzb3VuZEJhbmsgPSBjcmVhdGVBdWRpbyh7XG4gIGJnbVZvbHVtZTogMC4zNixcbiAgc2Z4Vm9sdW1lOiAwLjcyLFxuICBkZWZhdWx0U2Z4TWluR2FwTXM6IDM1LFxufSk7XG5cbmNvbnN0IFRSQUNLUzogUmVjb3JkPHN0cmluZywgc3RyaW5nPiA9IHtcbiAgYmdtOiAnYXNzZXRzL2F1ZGlvL2JnbV9wbGFzbWEubXAzJyxcbiAgcGxhY2U6ICdhc3NldHMvYXVkaW8vc2Z4X3BsYWNlLndhdicsXG4gIHdpcmU6ICdhc3NldHMvYXVkaW8vc2Z4X3dpcmUud2F2JyxcbiAgYzNiOiAnYXNzZXRzL2F1ZGlvL3NmeF9jM2JfdGFnLndhdicsXG4gIG1hY19zbmFwOiAnYXNzZXRzL2F1ZGlvL3NmeF9tYWNfc25hcC53YXYnLFxuICBwb3A6ICdhc3NldHMvYXVkaW8vc2Z4X3BvcC53YXYnLFxuICBzbmFyZTogJ2Fzc2V0cy9hdWRpby9zZnhfc25hcmUud2F2JyxcbiAgb3ZlcmxvYWQ6ICdhc3NldHMvYXVkaW8vc2Z4X292ZXJsb2FkLndhdicsXG4gIGZsaXA6ICdhc3NldHMvYXVkaW8vc2Z4X2ZsaXAud2F2JyxcbiAgc2lwaG9uOiAnYXNzZXRzL2F1ZGlvL3NmeF9zaXBob24ud2F2JyxcbiAgYnJlYWNoOiAnYXNzZXRzL2F1ZGlvL3NmeF9icmVhY2gud2F2JyxcbiAgdmljdG9yeTogJ2Fzc2V0cy9hdWRpby9zZnhfdmljdG9yeS53YXYnLFxufTtcblxubGV0IGxvYWRQcm9taXNlOiBQcm9taXNlPHZvaWQ+IHwgbnVsbCA9IG51bGw7XG5sZXQgYmdtU3RhcnRlZCA9IGZhbHNlO1xuXG5leHBvcnQgZnVuY3Rpb24gcHJlbG9hZEF1ZGlvKCk6IFByb21pc2U8dm9pZD4ge1xuICBpZiAoIWxvYWRQcm9taXNlKSB7XG4gICAgbG9hZFByb21pc2UgPSBzb3VuZEJhbmsubG9hZChUUkFDS1MpLnRoZW4oKCkgPT4gdW5kZWZpbmVkKTtcbiAgfVxuICByZXR1cm4gbG9hZFByb21pc2U7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiB1bmxvY2tBbmRTdGFydEJnbSgpOiB2b2lkIHtcbiAgc291bmRCYW5rLnVubG9jaygpO1xuICBwcmVsb2FkQXVkaW8oKS50aGVuKCgpID0+IHtcbiAgICBpZiAoIWJnbVN0YXJ0ZWQpIHtcbiAgICAgIGJnbVN0YXJ0ZWQgPSB0cnVlO1xuICAgICAgc291bmRCYW5rLnBsYXlCZ20oJ2JnbScsIHsgbG9vcDogdHJ1ZSwgdm9sdW1lOiAwLjM2LCBmYWRlTXM6IDYwMCB9KTtcbiAgICB9XG4gIH0pO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gcGxheVNmeChcbiAga2V5OiBrZXlvZiB0eXBlb2YgVFJBQ0tTLFxuICBvcHRzPzogeyB2b2x1bWU/OiBudW1iZXI7IHJhdGU/OiBudW1iZXI7IGppdHRlcj86IG51bWJlcjsgbWluR2FwTXM/OiBudW1iZXIgfVxuKTogdm9pZCB7XG4gIHNvdW5kQmFuay5wbGF5U2Z4KGtleSwgb3B0cyk7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiB0b2dnbGVNdXRlKCk6IGJvb2xlYW4ge1xuICByZXR1cm4gc291bmRCYW5rLnRvZ2dsZU11dGUoKTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGlzTXV0ZWQoKTogYm9vbGVhbiB7XG4gIHJldHVybiBzb3VuZEJhbmsuaXNNdXRlZCgpO1xufVxuIiwgImltcG9ydCB7IGxvYWRTdGF0ZSwgc2F2ZVN0YXRlIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5pbXBvcnQgeyBTYXZlRGF0YSB9IGZyb20gJy4vdHlwZXMnO1xuXG5jb25zdCBTQVZFX0tFWSA9ICdjb21wbGVtZW50X2Nhc2NhZGVfcmVjb3Jkcyc7XG5cbmNvbnN0IERFRkFVTFRfU0FWRTogU2F2ZURhdGEgPSB7XG4gIHNjaGVtYVZlcnNpb246IDEsXG4gIGhpZ2hTY29yZTogMCxcbiAgYmVzdFdhdmU6IDEsXG4gIHRvdGFsUG9wczogMCxcbn07XG5cbmxldCBjYWNoZWRTYXZlOiBTYXZlRGF0YSA9IHsgLi4uREVGQVVMVF9TQVZFIH07XG5cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBoeWRyYXRlU2F2ZSgpOiBQcm9taXNlPFNhdmVEYXRhPiB7XG4gIGNvbnN0IHJhdyA9IGF3YWl0IGxvYWRTdGF0ZTxQYXJ0aWFsPFNhdmVEYXRhPj4oU0FWRV9LRVksIERFRkFVTFRfU0FWRSk7XG4gIGNhY2hlZFNhdmUgPSB7XG4gICAgc2NoZW1hVmVyc2lvbjogMSxcbiAgICBoaWdoU2NvcmU6IE51bWJlci5pc0Zpbml0ZShyYXc/LmhpZ2hTY29yZSkgPyBNYXRoLm1heCgwLCBOdW1iZXIocmF3LmhpZ2hTY29yZSkpIDogMCxcbiAgICBiZXN0V2F2ZTogTnVtYmVyLmlzRmluaXRlKHJhdz8uYmVzdFdhdmUpID8gTWF0aC5tYXgoMSwgTnVtYmVyKHJhdy5iZXN0V2F2ZSkpIDogMSxcbiAgICB0b3RhbFBvcHM6IE51bWJlci5pc0Zpbml0ZShyYXc/LnRvdGFsUG9wcykgPyBNYXRoLm1heCgwLCBOdW1iZXIocmF3LnRvdGFsUG9wcykpIDogMCxcbiAgfTtcbiAgcmV0dXJuIGNhY2hlZFNhdmU7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBnZXRTYXZlZFJlY29yZHMoKTogU2F2ZURhdGEge1xuICByZXR1cm4gY2FjaGVkU2F2ZTtcbn1cblxuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHJlY29yZFJ1blN0YXRzKHNjb3JlOiBudW1iZXIsIHdhdmU6IG51bWJlciwgcG9wczogbnVtYmVyKTogUHJvbWlzZTxTYXZlRGF0YT4ge1xuICBjYWNoZWRTYXZlID0ge1xuICAgIHNjaGVtYVZlcnNpb246IDEsXG4gICAgaGlnaFNjb3JlOiBNYXRoLm1heChjYWNoZWRTYXZlLmhpZ2hTY29yZSwgTWF0aC5mbG9vcihzY29yZSkpLFxuICAgIGJlc3RXYXZlOiBNYXRoLm1heChjYWNoZWRTYXZlLmJlc3RXYXZlLCB3YXZlKSxcbiAgICB0b3RhbFBvcHM6IGNhY2hlZFNhdmUudG90YWxQb3BzICsgcG9wcyxcbiAgfTtcbiAgYXdhaXQgc2F2ZVN0YXRlKFNBVkVfS0VZLCBjYWNoZWRTYXZlKTtcbiAgcmV0dXJuIGNhY2hlZFNhdmU7XG59XG4iLCAiaW1wb3J0IHsgTk9ERV9DT05GSUdTLCBPVkVSTE9BRF9NQVhfQ0hBUkdFLCBQQVNTSVZFX1RSSUNLTEVfUEVSX1NFQyB9IGZyb20gJy4vY29uZmlnJztcbmltcG9ydCB7IGlzTXV0ZWQsIHRvZ2dsZU11dGUgfSBmcm9tICcuL2F1ZGlvJztcbmltcG9ydCB7IFNjcmVlblN0YXRlLCBUb29sVHlwZSB9IGZyb20gJy4vdHlwZXMnO1xuXG5leHBvcnQgaW50ZXJmYWNlIFVJSGFuZGxlcnMge1xuICBvblN0YXJ0OiAoKSA9PiB2b2lkO1xuICBvblJlc3RhcnQ6ICgpID0+IHZvaWQ7XG4gIG9uU2VsZWN0VG9vbDogKHRvb2w6IFRvb2xUeXBlKSA9PiB2b2lkO1xuICBvblRyaWdnZXJPdmVybG9hZDogKCkgPT4gdm9pZDtcbiAgb25Ub2dnbGVQYXVzZTogKCkgPT4gdm9pZDtcbn1cblxuZXhwb3J0IGNsYXNzIEdhbWVVSSB7XG4gIHByaXZhdGUgaHVkVG9wOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBodWRCb3R0b206IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHRpdGxlTW9kYWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVuZE1vZGFsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBwbGFzbWFFbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgdHJpY2tsZUVsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSB3YXZlRWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGxpdmVzRWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHNjb3JlRWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIG11dGVCdG46IEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIHBhdXNlQnRuOiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBvdmVybG9hZEJ0bjogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgb3ZlcmxvYWRMYWJlbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgb3ZlcmxvYWRNZXRlcjogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgYm9zc0JhcldyYXA6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGJvc3NOYW1lRWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGJvc3NGaWxsRWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHRvYXN0RWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVuZEV5ZWJyb3c6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVuZFRpdGxlOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbmREZXNjOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbmRTY29yZTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZW5kUG9wczogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZW5kQmVzdDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgaGludEVsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSB0b29sQnRuczogTWFwPFRvb2xUeXBlLCBIVE1MQnV0dG9uRWxlbWVudD4gPSBuZXcgTWFwKCk7XG4gIHByaXZhdGUgdG9hc3RUaW1lb3V0OiBudW1iZXIgfCBudWxsID0gbnVsbDtcblxuICBjb25zdHJ1Y3RvcihoYW5kbGVyczogVUlIYW5kbGVycykge1xuICAgIHRoaXMuaHVkVG9wID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC10b3AnKSE7XG4gICAgdGhpcy5odWRCb3R0b20gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWJvdHRvbScpITtcbiAgICB0aGlzLnRpdGxlTW9kYWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndGl0bGUtbW9kYWwnKSE7XG4gICAgdGhpcy5lbmRNb2RhbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdlbmQtbW9kYWwnKSE7XG4gICAgdGhpcy5wbGFzbWFFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtcGxhc21hJykhO1xuICAgIHRoaXMudHJpY2tsZUVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC10cmlja2xlJykhO1xuICAgIHRoaXMud2F2ZUVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC13YXZlJykhO1xuICAgIHRoaXMubGl2ZXNFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtbGl2ZXMnKSE7XG4gICAgdGhpcy5zY29yZUVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1zY29yZScpITtcbiAgICB0aGlzLm11dGVCdG4gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLW11dGUnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgICB0aGlzLnBhdXNlQnRuID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1wYXVzZScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICAgIHRoaXMub3ZlcmxvYWRCdG4gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLW92ZXJsb2FkJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gICAgdGhpcy5vdmVybG9hZExhYmVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ292ZXJsb2FkLWxhYmVsJykhO1xuICAgIHRoaXMub3ZlcmxvYWRNZXRlciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdvdmVybG9hZC1tZXRlcicpITtcbiAgICB0aGlzLmJvc3NCYXJXcmFwID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2Jvc3MtYmFyLXdyYXAnKSE7XG4gICAgdGhpcy5ib3NzTmFtZUVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2Jvc3MtbmFtZScpITtcbiAgICB0aGlzLmJvc3NGaWxsRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYm9zcy1maWxsJykhO1xuICAgIHRoaXMudG9hc3RFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0b2FzdC1iYW5uZXInKSE7XG4gICAgdGhpcy5lbmRFeWVicm93ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2VuZC1leWVicm93JykhO1xuICAgIHRoaXMuZW5kVGl0bGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZW5kLXRpdGxlJykhO1xuICAgIHRoaXMuZW5kRGVzYyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdlbmQtZGVzYycpITtcbiAgICB0aGlzLmVuZFNjb3JlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2VuZC1zY29yZScpITtcbiAgICB0aGlzLmVuZFBvcHMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZW5kLXBvcHMnKSE7XG4gICAgdGhpcy5lbmRCZXN0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2VuZC1iZXN0JykhO1xuICAgIHRoaXMuaGludEVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NvbnRyb2wtaGludCcpITtcblxuICAgIGNvbnN0IGlzQ29hcnNlID0gd2luZG93Lm1hdGNoTWVkaWE/LignKHBvaW50ZXI6IGNvYXJzZSknKS5tYXRjaGVzO1xuICAgIGlmIChpc0NvYXJzZSkge1xuICAgICAgdGhpcy5oaW50RWwudGV4dENvbnRlbnQgPVxuICAgICAgICAnVGFwIGhleCBzb2NrZXQgdG8gcGxhY2UgXHUyMDIyIERyYWcgYmV0d2VlbiBub2RlcyB0byB3aXJlIFx1MjAyMiBUYXAgbm9kZSBuZWFyIEJvc3MgdG8gRmxpcCAmIFNpcGhvbic7XG4gICAgfVxuXG4gICAgY29uc3Qgc3RhcnRCdG4gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXN0YXJ0JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gICAgY29uc3QgcmVzdGFydEJ0biA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tcmVzdGFydCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICAgIHN0YXJ0QnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gaGFuZGxlcnMub25TdGFydCgpKTtcbiAgICByZXN0YXJ0QnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gaGFuZGxlcnMub25SZXN0YXJ0KCkpO1xuXG4gICAgY29uc3QgdG9vbHM6IFRvb2xUeXBlW10gPSBbJ2MzYicsICdtYWMnLCAnc25hcmUnLCAnZmxpcCddO1xuICAgIGZvciAoY29uc3QgdCBvZiB0b29scykge1xuICAgICAgY29uc3QgYnRuID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoYHRvb2wtJHt0fWApIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICAgICAgaWYgKGJ0bikge1xuICAgICAgICB0aGlzLnRvb2xCdG5zLnNldCh0LCBidG4pO1xuICAgICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiBoYW5kbGVycy5vblNlbGVjdFRvb2wodCkpO1xuICAgICAgfVxuICAgIH1cblxuICAgIHRoaXMub3ZlcmxvYWRCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiBoYW5kbGVycy5vblRyaWdnZXJPdmVybG9hZCgpKTtcbiAgICB0aGlzLnBhdXNlQnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gaGFuZGxlcnMub25Ub2dnbGVQYXVzZSgpKTtcbiAgICB0aGlzLm11dGVCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0b2dnbGVNdXRlKCk7XG4gICAgICB0aGlzLnN5bmNNdXRlQnV0dG9uKCk7XG4gICAgfSk7XG4gICAgdGhpcy5zeW5jTXV0ZUJ1dHRvbigpO1xuICB9XG5cbiAgcHVibGljIHN5bmNNdXRlQnV0dG9uKCk6IHZvaWQge1xuICAgIHRoaXMubXV0ZUJ0bi50ZXh0Q29udGVudCA9IGlzTXV0ZWQoKSA/ICdTRlggT0ZGJyA6ICdTRlggT04nO1xuICB9XG5cbiAgcHVibGljIHNldFNjcmVlbihzY3JlZW46IFNjcmVlblN0YXRlKTogdm9pZCB7XG4gICAgY29uc3QgcGxheWluZyA9IHNjcmVlbiA9PT0gJ3BsYXlpbmcnO1xuICAgIHRoaXMuaHVkVG9wLmNsYXNzTGlzdC50b2dnbGUoJ3Zpc2libGUnLCBwbGF5aW5nKTtcbiAgICB0aGlzLmh1ZEJvdHRvbS5jbGFzc0xpc3QudG9nZ2xlKCd2aXNpYmxlJywgcGxheWluZyk7XG4gICAgdGhpcy50aXRsZU1vZGFsLmNsYXNzTGlzdC50b2dnbGUoJ3Zpc2libGUnLCBzY3JlZW4gPT09ICd0aXRsZScpO1xuICAgIHRoaXMuZW5kTW9kYWwuY2xhc3NMaXN0LnRvZ2dsZSgndmlzaWJsZScsIHNjcmVlbiA9PT0gJ2dhbWVvdmVyJyB8fCBzY3JlZW4gPT09ICd2aWN0b3J5Jyk7XG4gICAgaWYgKCFwbGF5aW5nKSB7XG4gICAgICB0aGlzLmJvc3NCYXJXcmFwLmNsYXNzTGlzdC5yZW1vdmUoJ3Zpc2libGUnKTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgc2hvd0VuZE1vZGFsKFxuICAgIHZpY3Rvcnk6IGJvb2xlYW4sXG4gICAgc2NvcmU6IG51bWJlcixcbiAgICBwb3BzOiBudW1iZXIsXG4gICAgYmVzdFNjb3JlOiBudW1iZXIsXG4gICAgd2F2ZTogbnVtYmVyLFxuICAgIHRvdGFsV2F2ZXM6IG51bWJlclxuICApOiB2b2lkIHtcbiAgICB0aGlzLmVuZEV5ZWJyb3cudGV4dENvbnRlbnQgPSB2aWN0b3J5ID8gJ0Jsb29kc3RyZWFtIFN0ZXJpbGl6ZWQnIDogJ1Rpc3N1ZSBCYXJyaWVyIEJyZWFjaGVkJztcbiAgICB0aGlzLmVuZFRpdGxlLnRleHRDb250ZW50ID0gdmljdG9yeSA/ICdTVEVSSUxFIENMRUFSQU5DRScgOiAnQ0FTQ0FERSBPVkVSUlVOJztcbiAgICB0aGlzLmVuZERlc2MudGV4dENvbnRlbnQgPSB2aWN0b3J5XG4gICAgICA/IGBBbGwgJHt0b3RhbFdhdmVzfSB3YXZlcyBuZXV0cmFsaXplZCEgWW91ciBtb2xlY3VsYXIgY2lyY3VpdCBwb3BwZWQgdGhlIEFwZXggQmlvZmlsbSBMZXZpYXRoYW4gY2xlYW5seS5gXG4gICAgICA6IGBQYXRob2dlbnMgYnJlYWNoZWQgdml0YWwgdGlzc3VlIG9uIFdhdmUgJHt3YXZlfS4gUmV3aXJlIHlvdXIgQzNiIGNhc2NhZGVzIGFuZCBNQUMgcmluZ3MgdG8gaG9sZCB0aGUgdmVzc2VsLmA7XG4gICAgdGhpcy5lbmRTY29yZS50ZXh0Q29udGVudCA9IFN0cmluZyhNYXRoLmZsb29yKHNjb3JlKSk7XG4gICAgdGhpcy5lbmRQb3BzLnRleHRDb250ZW50ID0gU3RyaW5nKHBvcHMpO1xuICAgIHRoaXMuZW5kQmVzdC50ZXh0Q29udGVudCA9IFN0cmluZyhNYXRoLmZsb29yKGJlc3RTY29yZSkpO1xuICAgIHRoaXMuc2V0U2NyZWVuKHZpY3RvcnkgPyAndmljdG9yeScgOiAnZ2FtZW92ZXInKTtcbiAgfVxuXG4gIHB1YmxpYyB1cGRhdGVIdWQoZGF0YToge1xuICAgIHBsYXNtYTogbnVtYmVyO1xuICAgIHRyaWNrbGVSYXRlOiBudW1iZXI7XG4gICAgd2F2ZTogbnVtYmVyO1xuICAgIHRvdGFsV2F2ZXM6IG51bWJlcjtcbiAgICBsaXZlczogbnVtYmVyO1xuICAgIHNjb3JlOiBudW1iZXI7XG4gICAgb3ZlcmxvYWRDaGFyZ2U6IG51bWJlcjtcbiAgICBzZWxlY3RlZFRvb2w6IFRvb2xUeXBlO1xuICAgIHBhdXNlZDogYm9vbGVhbjtcbiAgICBib3NzOiB7IG5hbWU6IHN0cmluZzsgaHA6IG51bWJlcjsgbWF4SHA6IG51bWJlciB9IHwgbnVsbDtcbiAgfSk6IHZvaWQge1xuICAgIHRoaXMucGxhc21hRWwudGV4dENvbnRlbnQgPSBTdHJpbmcoTWF0aC5mbG9vcihkYXRhLnBsYXNtYSkpO1xuICAgIGNvbnN0IHJhdGUgPSBNYXRoLnJvdW5kKGRhdGEudHJpY2tsZVJhdGUgKiAxMCkgLyAxMDtcbiAgICB0aGlzLnRyaWNrbGVFbC50ZXh0Q29udGVudCA9IGArJHtyYXRlLnRvRml4ZWQocmF0ZSAlIDEgPT09IDAgPyAwIDogMSl9L3NgO1xuICAgIHRoaXMud2F2ZUVsLnRleHRDb250ZW50ID0gYCR7ZGF0YS53YXZlfSAvICR7ZGF0YS50b3RhbFdhdmVzfWA7XG4gICAgdGhpcy5saXZlc0VsLnRleHRDb250ZW50ID0gU3RyaW5nKE1hdGgubWF4KDAsIGRhdGEubGl2ZXMpKTtcbiAgICB0aGlzLnNjb3JlRWwudGV4dENvbnRlbnQgPSBTdHJpbmcoTWF0aC5mbG9vcihkYXRhLnNjb3JlKSk7XG4gICAgdGhpcy5wYXVzZUJ0bi50ZXh0Q29udGVudCA9IGRhdGEucGF1c2VkID8gJ1JFU1VNRScgOiAnUEFVU0UnO1xuXG4gICAgLy8gVG9vbCBzZWxlY3Rpb24gJiBhZmZvcmRhYmlsaXR5XG4gICAgZm9yIChjb25zdCBbdG9vbCwgYnRuXSBvZiB0aGlzLnRvb2xCdG5zLmVudHJpZXMoKSkge1xuICAgICAgYnRuLmNsYXNzTGlzdC50b2dnbGUoJ2FjdGl2ZScsIHRvb2wgPT09IGRhdGEuc2VsZWN0ZWRUb29sKTtcbiAgICAgIGlmICh0b29sICE9PSAnZmxpcCcpIHtcbiAgICAgICAgY29uc3QgY29zdCA9IE5PREVfQ09ORklHU1t0b29sXS5jb3N0O1xuICAgICAgICBidG4uY2xhc3NMaXN0LnRvZ2dsZSgnY2FudC1hZmZvcmQnLCBkYXRhLnBsYXNtYSA8IGNvc3QpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgYnRuLmNsYXNzTGlzdC50b2dnbGUoJ2Jvc3MtcHVsc2UnLCBCb29sZWFuKGRhdGEuYm9zcykpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIE92ZXJsb2FkIG1ldGVyXG4gICAgY29uc3QgcGN0ID0gTWF0aC5taW4oMTAwLCBNYXRoLmZsb29yKChkYXRhLm92ZXJsb2FkQ2hhcmdlIC8gT1ZFUkxPQURfTUFYX0NIQVJHRSkgKiAxMDApKTtcbiAgICBjb25zdCByZWFkeSA9IGRhdGEub3ZlcmxvYWRDaGFyZ2UgPj0gT1ZFUkxPQURfTUFYX0NIQVJHRTtcbiAgICB0aGlzLm92ZXJsb2FkQnRuLmNsYXNzTGlzdC50b2dnbGUoJ3JlYWR5JywgcmVhZHkpO1xuICAgIHRoaXMub3ZlcmxvYWRMYWJlbC50ZXh0Q29udGVudCA9IHJlYWR5ID8gJ0ZJUkUgUFVMU0UhJyA6IGAke3BjdH0lYDtcbiAgICB0aGlzLm92ZXJsb2FkTWV0ZXIuc3R5bGUud2lkdGggPSBgJHtwY3R9JWA7XG5cbiAgICAvLyBCb3NzIGJhclxuICAgIGlmIChkYXRhLmJvc3MpIHtcbiAgICAgIHRoaXMuYm9zc0JhcldyYXAuY2xhc3NMaXN0LmFkZCgndmlzaWJsZScpO1xuICAgICAgdGhpcy5ib3NzTmFtZUVsLnRleHRDb250ZW50ID0gZGF0YS5ib3NzLm5hbWUudG9VcHBlckNhc2UoKTtcbiAgICAgIGNvbnN0IHJhdGlvID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oMSwgZGF0YS5ib3NzLmhwIC8gTWF0aC5tYXgoMSwgZGF0YS5ib3NzLm1heEhwKSkpO1xuICAgICAgdGhpcy5ib3NzRmlsbEVsLnN0eWxlLndpZHRoID0gYCR7cmF0aW8gKiAxMDB9JWA7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuYm9zc0JhcldyYXAuY2xhc3NMaXN0LnJlbW92ZSgndmlzaWJsZScpO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBzaG93VG9hc3QobWVzc2FnZTogc3RyaW5nLCBkdXJhdGlvbk1zID0gMjgwMCk6IHZvaWQge1xuICAgIHRoaXMudG9hc3RFbC50ZXh0Q29udGVudCA9IG1lc3NhZ2U7XG4gICAgdGhpcy50b2FzdEVsLmNsYXNzTGlzdC5hZGQoJ3Zpc2libGUnKTtcbiAgICBpZiAodGhpcy50b2FzdFRpbWVvdXQgIT09IG51bGwpIHtcbiAgICAgIHdpbmRvdy5jbGVhclRpbWVvdXQodGhpcy50b2FzdFRpbWVvdXQpO1xuICAgIH1cbiAgICB0aGlzLnRvYXN0VGltZW91dCA9IHdpbmRvdy5zZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgIHRoaXMudG9hc3RFbC5jbGFzc0xpc3QucmVtb3ZlKCd2aXNpYmxlJyk7XG4gICAgICB0aGlzLnRvYXN0VGltZW91dCA9IG51bGw7XG4gICAgfSwgZHVyYXRpb25Ncyk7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QWM7QUFBQSxJQUNoQjtBQUFBLEVBQ0Y7QUFFTyxNQUFNLFFBQTBCO0FBQUEsSUFDckM7QUFBQSxNQUNFLE1BQU07QUFBQSxNQUNOLE1BQU07QUFBQSxNQUNOLFVBQVU7QUFBQSxNQUNWLFFBQVE7QUFBQSxRQUNOLEVBQUUsT0FBTyxHQUFLLE1BQU0sVUFBVSxNQUFNLEVBQUU7QUFBQSxRQUN0QyxFQUFFLE9BQU8sS0FBSyxNQUFNLFVBQVUsTUFBTSxFQUFFO0FBQUEsUUFDdEMsRUFBRSxPQUFPLEtBQUssTUFBTSxVQUFVLE1BQU0sRUFBRTtBQUFBLFFBQ3RDLEVBQUUsT0FBTyxLQUFLLE1BQU0sVUFBVSxNQUFNLEVBQUU7QUFBQSxRQUN0QyxFQUFFLE9BQU8sR0FBSyxNQUFNLFVBQVUsTUFBTSxFQUFFO0FBQUEsUUFDdEMsRUFBRSxPQUFPLEtBQUssTUFBTSxVQUFVLE1BQU0sRUFBRTtBQUFBLFFBQ3RDLEVBQUUsT0FBTyxNQUFNLE1BQU0sVUFBVSxNQUFNLEVBQUU7QUFBQSxRQUN2QyxFQUFFLE9BQU8sTUFBTSxNQUFNLFVBQVUsTUFBTSxFQUFFO0FBQUEsUUFDdkMsRUFBRSxPQUFPLE1BQU0sTUFBTSxVQUFVLE1BQU0sRUFBRTtBQUFBLE1BQ3pDO0FBQUEsSUFDRjtBQUFBLElBQ0E7QUFBQSxNQUNFLE1BQU07QUFBQSxNQUNOLE1BQU07QUFBQSxNQUNOLFVBQVU7QUFBQSxNQUNWLFFBQVE7QUFBQSxRQUNOLEVBQUUsT0FBTyxLQUFLLE1BQU0sVUFBVSxNQUFNLEVBQUU7QUFBQSxRQUN0QyxFQUFFLE9BQU8sR0FBSyxNQUFNLFVBQVUsTUFBTSxFQUFFO0FBQUEsUUFDdEMsRUFBRSxPQUFPLEtBQUssTUFBTSxVQUFVLE1BQU0sRUFBRTtBQUFBLFFBQ3RDLEVBQUUsT0FBTyxLQUFLLE1BQU0sVUFBVSxNQUFNLEVBQUU7QUFBQSxRQUN0QyxFQUFFLE9BQU8sS0FBSyxNQUFNLFVBQVUsTUFBTSxFQUFFO0FBQUEsUUFDdEMsRUFBRSxPQUFPLEtBQUssTUFBTSxVQUFVLE1BQU0sRUFBRTtBQUFBLFFBQ3RDLEVBQUUsT0FBTyxHQUFLLE1BQU0sV0FBVyxNQUFNLEVBQUU7QUFBQSxRQUN2QyxFQUFFLE9BQU8sS0FBSyxNQUFNLFVBQVUsTUFBTSxFQUFFO0FBQUEsUUFDdEMsRUFBRSxPQUFPLE1BQU0sTUFBTSxVQUFVLE1BQU0sRUFBRTtBQUFBLFFBQ3ZDLEVBQUUsT0FBTyxNQUFNLE1BQU0sVUFBVSxNQUFNLEVBQUU7QUFBQSxRQUN2QyxFQUFFLE9BQU8sTUFBTSxNQUFNLFVBQVUsTUFBTSxFQUFFO0FBQUEsUUFDdkMsRUFBRSxPQUFPLE1BQU0sTUFBTSxVQUFVLE1BQU0sRUFBRTtBQUFBLE1BQ3pDO0FBQUEsSUFDRjtBQUFBLElBQ0E7QUFBQSxNQUNFLE1BQU07QUFBQSxNQUNOLE1BQU07QUFBQSxNQUNOLFVBQVU7QUFBQSxNQUNWLFFBQVE7QUFBQSxRQUNOLEVBQUUsT0FBTyxLQUFLLE1BQU0sVUFBVSxNQUFNLEVBQUU7QUFBQSxRQUN0QyxFQUFFLE9BQU8sS0FBSyxNQUFNLFVBQVUsTUFBTSxFQUFFO0FBQUEsUUFDdEMsRUFBRSxPQUFPLEtBQUssTUFBTSxjQUFjLE1BQU0sRUFBRTtBQUFBLFFBQzFDLEVBQUUsT0FBTyxHQUFLLE1BQU0sVUFBVSxNQUFNLEVBQUU7QUFBQSxRQUN0QyxFQUFFLE9BQU8sS0FBSyxNQUFNLFVBQVUsTUFBTSxFQUFFO0FBQUEsUUFDdEMsRUFBRSxPQUFPLEdBQUssTUFBTSxVQUFVLE1BQU0sRUFBRTtBQUFBLFFBQ3RDLEVBQUUsT0FBTyxHQUFLLE1BQU0sVUFBVSxNQUFNLEVBQUU7QUFBQSxRQUN0QyxFQUFFLE9BQU8sSUFBTSxNQUFNLFVBQVUsTUFBTSxFQUFFO0FBQUEsUUFDdkMsRUFBRSxPQUFPLElBQU0sTUFBTSxXQUFXLE1BQU0sRUFBRTtBQUFBLFFBQ3hDLEVBQUUsT0FBTyxNQUFNLE1BQU0sVUFBVSxNQUFNLEVBQUU7QUFBQSxRQUN2QyxFQUFFLE9BQU8sTUFBTSxNQUFNLFVBQVUsTUFBTSxFQUFFO0FBQUEsTUFDekM7QUFBQSxJQUNGO0FBQUEsSUFDQTtBQUFBLE1BQ0UsTUFBTTtBQUFBLE1BQ04sTUFBTTtBQUFBLE1BQ04sVUFBVTtBQUFBLE1BQ1YsUUFBUTtBQUFBLFFBQ04sRUFBRSxPQUFPLEtBQUssTUFBTSxXQUFXLE1BQU0sRUFBRTtBQUFBLFFBQ3ZDLEVBQUUsT0FBTyxLQUFLLE1BQU0sVUFBVSxNQUFNLEVBQUU7QUFBQSxRQUN0QyxFQUFFLE9BQU8sS0FBSyxNQUFNLFVBQVUsTUFBTSxFQUFFO0FBQUEsUUFDdEMsRUFBRSxPQUFPLEtBQUssTUFBTSxVQUFVLE1BQU0sRUFBRTtBQUFBLFFBQ3RDLEVBQUUsT0FBTyxLQUFLLE1BQU0sVUFBVSxNQUFNLEVBQUU7QUFBQSxRQUN0QyxFQUFFLE9BQU8sR0FBSyxNQUFNLFVBQVUsTUFBTSxFQUFFO0FBQUEsUUFDdEMsRUFBRSxPQUFPLEtBQUssTUFBTSxXQUFXLE1BQU0sRUFBRTtBQUFBLFFBQ3ZDLEVBQUUsT0FBTyxHQUFLLE1BQU0sVUFBVSxNQUFNLEVBQUU7QUFBQSxRQUN0QyxFQUFFLE9BQU8sS0FBSyxNQUFNLFVBQVUsTUFBTSxFQUFFO0FBQUEsUUFDdEMsRUFBRSxPQUFPLEtBQUssTUFBTSxVQUFVLE1BQU0sRUFBRTtBQUFBLFFBQ3RDLEVBQUUsT0FBTyxLQUFLLE1BQU0sV0FBVyxNQUFNLEVBQUU7QUFBQSxRQUN2QyxFQUFFLE9BQU8sS0FBSyxNQUFNLFVBQVUsTUFBTSxFQUFFO0FBQUEsUUFDdEMsRUFBRSxPQUFPLE1BQU0sTUFBTSxVQUFVLE1BQU0sRUFBRTtBQUFBLFFBQ3ZDLEVBQUUsT0FBTyxNQUFNLE1BQU0sVUFBVSxNQUFNLEVBQUU7QUFBQSxRQUN2QyxFQUFFLE9BQU8sSUFBTSxNQUFNLFVBQVUsTUFBTSxFQUFFO0FBQUEsUUFDdkMsRUFBRSxPQUFPLE1BQU0sTUFBTSxVQUFVLE1BQU0sRUFBRTtBQUFBLFFBQ3ZDLEVBQUUsT0FBTyxJQUFNLE1BQU0sV0FBVyxNQUFNLEVBQUU7QUFBQSxRQUN4QyxFQUFFLE9BQU8sTUFBTSxNQUFNLFdBQVcsTUFBTSxFQUFFO0FBQUEsTUFDMUM7QUFBQSxJQUNGO0FBQUEsSUFDQTtBQUFBLE1BQ0UsTUFBTTtBQUFBLE1BQ04sTUFBTTtBQUFBLE1BQ04sVUFBVTtBQUFBLE1BQ1YsUUFBUTtBQUFBLFFBQ04sRUFBRSxPQUFPLEtBQUssTUFBTSxVQUFVLE1BQU0sRUFBRTtBQUFBLFFBQ3RDLEVBQUUsT0FBTyxHQUFLLE1BQU0sVUFBVSxNQUFNLEVBQUU7QUFBQSxRQUN0QyxFQUFFLE9BQU8sS0FBSyxNQUFNLGFBQWEsTUFBTSxFQUFFO0FBQUEsUUFDekMsRUFBRSxPQUFPLEtBQUssTUFBTSxXQUFXLE1BQU0sRUFBRTtBQUFBLFFBQ3ZDLEVBQUUsT0FBTyxHQUFLLE1BQU0sV0FBVyxNQUFNLEVBQUU7QUFBQSxRQUN2QyxFQUFFLE9BQU8sS0FBSyxNQUFNLFVBQVUsTUFBTSxFQUFFO0FBQUEsUUFDdEMsRUFBRSxPQUFPLEtBQUssTUFBTSxVQUFVLE1BQU0sRUFBRTtBQUFBLFFBQ3RDLEVBQUUsT0FBTyxLQUFLLE1BQU0sVUFBVSxNQUFNLEVBQUU7QUFBQSxRQUN0QyxFQUFFLE9BQU8sS0FBSyxNQUFNLFVBQVUsTUFBTSxFQUFFO0FBQUEsUUFDdEMsRUFBRSxPQUFPLE1BQU0sTUFBTSxVQUFVLE1BQU0sRUFBRTtBQUFBLFFBQ3ZDLEVBQUUsT0FBTyxNQUFNLE1BQU0sVUFBVSxNQUFNLEVBQUU7QUFBQSxRQUN2QyxFQUFFLE9BQU8sTUFBTSxNQUFNLFdBQVcsTUFBTSxFQUFFO0FBQUEsUUFDeEMsRUFBRSxPQUFPLE1BQU0sTUFBTSxVQUFVLE1BQU0sRUFBRTtBQUFBLFFBQ3ZDLEVBQUUsT0FBTyxNQUFNLE1BQU0sVUFBVSxNQUFNLEVBQUU7QUFBQSxRQUN2QyxFQUFFLE9BQU8sTUFBTSxNQUFNLFVBQVUsTUFBTSxFQUFFO0FBQUEsUUFDdkMsRUFBRSxPQUFPLE1BQU0sTUFBTSxVQUFVLE1BQU0sRUFBRTtBQUFBLE1BQ3pDO0FBQUEsSUFDRjtBQUFBLEVBQ0Y7OztBQ3JQQSxzQkFBbUI7QUFZbkIsTUFBTSxRQUFRLEtBQUssS0FBSyxDQUFDO0FBTWxCLE1BQU0saUJBQStCO0FBQUE7QUFBQSxJQUUxQztBQUFBLE1BQ0UsRUFBRSxLQUFLLEdBQUcsS0FBSyxFQUFFO0FBQUEsTUFDakIsRUFBRSxLQUFLLEdBQUcsS0FBSyxFQUFFO0FBQUEsTUFDakIsRUFBRSxLQUFLLEdBQUcsS0FBSyxFQUFFO0FBQUEsTUFDakIsRUFBRSxLQUFLLEdBQUcsS0FBSyxFQUFFO0FBQUEsTUFDakIsRUFBRSxLQUFLLEdBQUcsS0FBSyxFQUFFO0FBQUEsTUFDakIsRUFBRSxLQUFLLEdBQUcsS0FBSyxFQUFFO0FBQUEsTUFDakIsRUFBRSxLQUFLLEdBQUcsS0FBSyxFQUFFO0FBQUEsTUFDakIsRUFBRSxLQUFLLEdBQUcsS0FBSyxFQUFFO0FBQUEsTUFDakIsRUFBRSxLQUFLLEdBQUcsS0FBSyxFQUFFO0FBQUEsTUFDakIsRUFBRSxLQUFLLEdBQUcsS0FBSyxFQUFFO0FBQUEsTUFDakIsRUFBRSxLQUFLLElBQUksS0FBSyxFQUFFO0FBQUEsSUFDcEI7QUFBQTtBQUFBLElBRUE7QUFBQSxNQUNFLEVBQUUsS0FBSyxHQUFHLEtBQUssRUFBRTtBQUFBLE1BQ2pCLEVBQUUsS0FBSyxHQUFHLEtBQUssRUFBRTtBQUFBLE1BQ2pCLEVBQUUsS0FBSyxHQUFHLEtBQUssRUFBRTtBQUFBLE1BQ2pCLEVBQUUsS0FBSyxHQUFHLEtBQUssRUFBRTtBQUFBLE1BQ2pCLEVBQUUsS0FBSyxHQUFHLEtBQUssRUFBRTtBQUFBLE1BQ2pCLEVBQUUsS0FBSyxHQUFHLEtBQUssRUFBRTtBQUFBLE1BQ2pCLEVBQUUsS0FBSyxHQUFHLEtBQUssRUFBRTtBQUFBLE1BQ2pCLEVBQUUsS0FBSyxHQUFHLEtBQUssRUFBRTtBQUFBLE1BQ2pCLEVBQUUsS0FBSyxHQUFHLEtBQUssRUFBRTtBQUFBLE1BQ2pCLEVBQUUsS0FBSyxHQUFHLEtBQUssRUFBRTtBQUFBLE1BQ2pCLEVBQUUsS0FBSyxJQUFJLEtBQUssRUFBRTtBQUFBLElBQ3BCO0FBQUE7QUFBQSxJQUVBO0FBQUEsTUFDRSxFQUFFLEtBQUssR0FBRyxLQUFLLEVBQUU7QUFBQSxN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QUNyQixtQkFBUyxJQUFJLEdBQUcsSUFBSSxPQUFPLEtBQUs7QUFDOUIsaUJBQUssZUFBZSxFQUFFO0FBQUEsVUFDeEI7QUFDQSxlQUFLLFlBQVk7QUFDakIsZUFBSyxnQkFBZ0I7QUFBQSxRQUN2QjtBQUFBLFFBQ0EsT0FBTyxNQUFNO0FBQ1gsZUFBSyxTQUFTO0FBQ2QsZUFBSyxRQUFRO0FBQ2IsZUFBSyxnQkFBZ0I7QUFBQSxRQUN2QjtBQUFBLFFBQ0EsUUFBUSxNQUFNO0FBQ1osZUFBSyxTQUFTO0FBQ2QsZUFBSyxRQUFRO0FBQ2IsZUFBSyxnQkFBZ0I7QUFBQSxRQUN2QjtBQUFBLFFBQ0EsV0FBVyxNQUFNLEtBQUssVUFBVTtBQUFBLFFBQ2hDLFlBQVksQ0FBQyxTQUFtQixLQUFLLFdBQVcsSUFBSTtBQUFBLFFBQ3BELGlCQUFpQixNQUFNLEtBQUssZ0JBQWdCO0FBQUEsUUFDNUMsYUFBYSxDQUFDLEtBQWEsS0FBYSxTQUN0QyxLQUFLLFlBQVksS0FBSyxLQUFLLElBQUk7QUFBQSxRQUNqQyxtQkFBbUIsTUFBTSxLQUFLLGtCQUFrQjtBQUFBLE1BQ2xEO0FBQUEsSUFDRjtBQUFBLEVBQ0Y7OztBRG5nREEsaUJBQWUsT0FBc0I7QUFDbkMsUUFBSTtBQUNGLFlBQU0sU0FBUyxNQUFNO0FBQUEsSUFDdkIsUUFBUTtBQUFBLElBRVI7QUFFQSxVQUFNLFlBQVksU0FBUyxlQUFlLGdCQUFnQixLQUFLO0FBRS9ELFVBQU0sU0FBdUM7QUFBQSxNQUMzQyxNQUFNLGVBQUFDLFFBQU87QUFBQSxNQUNiLFFBQVE7QUFBQSxNQUNSLE9BQU8sT0FBTztBQUFBLE1BQ2QsUUFBUSxPQUFPO0FBQUEsTUFDZixpQkFBaUI7QUFBQSxNQUNqQixPQUFPO0FBQUEsUUFDTCxNQUFNLGVBQUFBLFFBQU8sTUFBTTtBQUFBLFFBQ25CLFlBQVksZUFBQUEsUUFBTyxNQUFNO0FBQUEsTUFDM0I7QUFBQSxNQUNBLFFBQVE7QUFBQSxRQUNOLFdBQVc7QUFBQSxRQUNYLGNBQWM7QUFBQSxNQUNoQjtBQUFBLE1BQ0EsT0FBTyxDQUFDLFNBQVM7QUFBQSxJQUNuQjtBQUVBLFVBQU0sT0FBTyxJQUFJLGVBQUFBLFFBQU8sS0FBSyxNQUFNO0FBR25DLFNBQUssUUFBUSxpQkFBaUIsb0JBQW9CLENBQUMsTUFBTTtBQUN2RCxRQUFFLGVBQWU7QUFBQSxJQUNuQixDQUFDO0FBQUEsRUFDSDtBQUVBLE9BQUs7IiwKICAibmFtZXMiOiBbImltcG9ydF9waGFzZXIiLCAiaW1wb3J0X3BoYXNlciIsICJQaGFzZXIiLCAiUGhhc2VyIiwgIlBoYXNlciJdCn0K
