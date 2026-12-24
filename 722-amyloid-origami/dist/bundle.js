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

  // src/constants.ts
  var GRID_SIZE = 8;
  var INITIAL_ENERGY = 85;
  var MAX_ENERGY = 140;
  var INITIAL_PURGE_CHARGES = 2;
  var STABILITY_FAIL_THRESHOLD = 25;
  var TOOL_CONFIG = {
    chaperone: {
      name: "Chaperone",
      cost: 25,
      tipDesktop: "Chaperone (25 ATP): Shields 4 orthogonal neighbors, heals stressed folds & refolds adjacent prions.",
      tipTouch: "Tap a normal or stressed tile to place a Chaperone shield (+ heals adjacent folds).",
      color: "#34d399"
    },
    barrier: {
      name: "Barrier",
      cost: 15,
      tipDesktop: "Barrier (15 ATP): Rigid origami wall that blocks prion contagion and radial pressure waves.",
      tipTouch: "Tap a normal or stressed tile to lock a quarantine Barrier.",
      color: "#cbd5e1"
    },
    thermal: {
      name: "Thermal Pulse",
      cost: 35,
      tipDesktop: "Thermal Pulse (35 ATP, Space): Scatters ribbons in radius 2.5, resets stressed tiles & stuns prions.",
      tipTouch: "Tap anywhere on the grid to trigger a Thermal Pulse (stuns prions & calms stressed tiles).",
      color: "#f6ad55"
    },
    purge: {
      name: "Grid Purge",
      cost: 60,
      tipDesktop: "Emergency Grid Purge (60 ATP + 1 Charge): Vaporizes all amyloid clumps & prions in a 3\xD73 zone.",
      tipTouch: "Tap a cluster to unleash a 3\xD73 Emergency Grid Purge (clears indestructible amyloid).",
      color: "#f43f5e"
    }
  };
  var THERMAL_COOLDOWN_SECONDS = 7.5;
  var THERMAL_RADIUS_TILES = 2.55;
  var CHAPERONE_MAX_CHARGES = 4;
  var PALETTE = {
    bgTop: "#0b1118",
    bgBottom: "#121d29",
    gridBg: "rgba(13, 23, 34, 0.88)",
    gridBorder: "rgba(116, 178, 200, 0.28)",
    cellStroke: "rgba(116, 178, 200, 0.12)",
    normalLight: "#e6f3f7",
    normalMid: "#56c2c6",
    normalDark: "#266d85",
    stressedLight: "#fde68a",
    stressedMid: "#f59e0b",
    stressedDark: "#9a4a12",
    prionLight: "#fda4af",
    prionMid: "#f43f5e",
    prionDark: "#881337",
    prionAmber: "#fb923c",
    amyloidLight: "#6b182d",
    amyloidMid: "#360d19",
    amyloidDark: "#1c070e",
    amyloidEdge: "#ff4d6d",
    chaperoneLight: "#d1fae5",
    chaperoneMid: "#34d399",
    chaperoneDark: "#065f46",
    barrierLight: "#e2e8f0",
    barrierMid: "#94a3b8",
    barrierDark: "#475569"
  };

  // src/renderer.ts
  var OrigamiRenderer = class {
    canvas;
    ctx;
    landscapeCanvas;
    landscapeCtx;
    metrics = { originX: 0, originY: 0, boardPx: 400, cellPx: 50 };
    constructor(canvas2, landscapeCanvas2) {
      this.canvas = canvas2;
      const ctx = canvas2.getContext("2d");
      if (!ctx) throw new Error("Failed to acquire 2D canvas context");
      this.ctx = ctx;
      this.landscapeCanvas = landscapeCanvas2;
      this.landscapeCtx = landscapeCanvas2 ? landscapeCanvas2.getContext("2d") : null;
    }
    resize(width, height) {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.canvas.width = Math.max(1, Math.floor(width * dpr));
      this.canvas.height = Math.max(1, Math.floor(height * dpr));
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const isShortLandscape = height < 460;
      const topReserve = isShortLandscape ? 54 : 80;
      const bottomReserve = isShortLandscape ? 64 : 118;
      const sideReserve = 24;
      const availW = Math.max(180, width - sideReserve * 2);
      const availH = Math.max(180, height - topReserve - bottomReserve);
      const boardPx = Math.floor(Math.min(availW, availH, 600));
      const cellPx = boardPx / GRID_SIZE;
      const originX = Math.floor((width - boardPx) * 0.5);
      const originY = Math.floor(topReserve + (availH - boardPx) * 0.5);
      this.metrics = { originX, originY, boardPx, cellPx };
    }
    screenToCell(clientX, clientY) {
      const rect = this.canvas.getBoundingClientRect();
      const x = clientX - rect.left;
      const y = clientY - rect.top;
      const { originX, originY, cellPx } = this.metrics;
      const col = Math.floor((x - originX) / cellPx);
      const row = Math.floor((y - originY) / cellPx);
      if (row >= 0 && row < GRID_SIZE && col >= 0 && col < GRID_SIZE) {
        return { row, col };
      }
      return null;
    }
    render(sim2, viewW2, viewH2) {
      const ctx = this.ctx;
      ctx.save();
      const bgGrad = ctx.createLinearGradient(0, 0, 0, viewH2);
      bgGrad.addColorStop(0, PALETTE.bgTop);
      bgGrad.addColorStop(1, PALETTE.bgBottom);
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, viewW2, viewH2);
      this.drawBackgroundContours(ctx, viewW2, viewH2, sim2.time);
      if (sim2.screenShake > 1e-3) {
        const mag = sim2.screenShake * 7;
        ctx.translate(
          Math.sin(sim2.time * 62) * mag,
          Math.cos(sim2.time * 54) * mag * 0.7
        );
      }
      const { originX, originY, boardPx, cellPx } = this.metrics;
      ctx.save();
      ctx.fillStyle = PALETTE.gridBg;
      ctx.strokeStyle = PALETTE.gridBorder;
      ctx.lineWidth = 1.5;
      const pad = 8;
      const cut = 14;
      ctx.beginPath();
      ctx.moveTo(originX - pad, originY - pad);
      ctx.lineTo(originX + boardPx + pad - cut, originY - pad);
      ctx.lineTo(originX + boardPx + pad, originY - pad + cut);
      ctx.lineTo(originX + boardPx + pad, originY + boardPx + pad);
      ctx.lineTo(originX - pad + cut, originY + boardPx + pad);
      ctx.lineTo(originX - pad, originY + boardPx + pad - cut);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      for (let r = 0; r < GRID_SIZE; r++) {
        for (let c = 0; c < GRID_SIZE; c++) {
          const x = originX + c * cellPx;
          const y = originY + r * cellPx;
          ctx.strokeStyle = PALETTE.cellStroke;
          ctx.lineWidth = 1;
          ctx.strokeRect(x, y, cellPx, cellPx);
        }
      }
      for (let r = 0; r < GRID_SIZE; r++) {
        for (let c = 0; c < GRID_SIZE; c++) {
          if (sim2.grid[r][c].kind === "chaperone" && sim2.grid[r][c].charges > 0) {
            const dirs = [
              [-1, 0],
              [1, 0],
              [0, -1],
              [0, 1]
            ];
            for (const [dr, dc] of dirs) {
              const nr = r + dr;
              const nc = c + dc;
              if (nr >= 0 && nr < GRID_SIZE && nc >= 0 && nc < GRID_SIZE) {
                const x = originX + nc * cellPx;
                const y = originY + nr * cellPx;
                ctx.fillStyle = "rgba(52, 211, 153, 0.08)";
                ctx.fillRect(x + 1, y + 1, cellPx - 2, cellPx - 2);
              }
            }
          }
        }
      }
      for (let r = 0; r < GRID_SIZE; r++) {
        for (let c = 0; c < GRID_SIZE; c++) {
          this.drawTile(ctx, sim2.grid[r][c], sim2.time);
        }
      }
      this.drawTelegraphs(ctx, sim2);
      if (sim2.screen === "playing" && sim2.pointerOnGrid) {
        this.drawToolPreview(ctx, sim2);
      }
      for (const rp of sim2.ripples) {
        this.drawPolygonRipple(
          ctx,
          originX + rp.x * cellPx,
          originY + rp.y * cellPx,
          rp.radius * cellPx,
          rp.sides,
          rp.color,
          rp.alpha,
          rp.lineWidth
        );
      }
      for (const p of sim2.particles) {
        const alpha = Math.max(0, 1 - p.life / p.maxLife);
        const px = originX + p.x * cellPx;
        const py = originY + p.y * cellPx;
        const sz = p.size * cellPx;
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(p.angle);
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.moveTo(0, -sz);
        ctx.lineTo(sz * 0.85, sz * 0.65);
        ctx.lineTo(-sz * 0.85, sz * 0.45);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
      ctx.save();
      ctx.font = `700 ${Math.max(11, Math.round(cellPx * 0.22))}px "Chakra Petch", sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      for (const lb of sim2.labels) {
        const progress = lb.age / lb.duration;
        const lx = originX + (lb.col + 0.5) * cellPx;
        const ly = originY + (lb.row + 0.35 - progress * 0.55) * cellPx;
        ctx.globalAlpha = Math.max(0, 1 - Math.pow(progress, 1.8));
        ctx.fillStyle = "rgba(7, 12, 18, 0.82)";
        ctx.fillText(lb.text, lx + 1, ly + 1);
        ctx.fillStyle = lb.color;
        ctx.fillText(lb.text, lx, ly);
      }
      ctx.restore();
      if (sim2.screen === "playing" && sim2.bannerTimer > 0 && sim2.bannerText) {
        const alpha = Math.min(1, sim2.bannerTimer * 2.2);
        ctx.save();
        ctx.globalAlpha = alpha;
        const bw = Math.min(boardPx - 16, 360);
        const bh = 30;
        const bx = originX + (boardPx - bw) * 0.5;
        const by = originY + 10;
        ctx.fillStyle = "rgba(10, 18, 28, 0.9)";
        ctx.strokeStyle = "rgba(56, 217, 192, 0.55)";
        ctx.lineWidth = 1.2;
        ctx.fillRect(bx, by, bw, bh);
        ctx.strokeRect(bx, by, bw, bh);
        ctx.fillStyle = "#edf4f7";
        ctx.font = '700 13px "Chakra Petch", sans-serif';
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(sim2.bannerText, bx + bw * 0.5, by + bh * 0.5);
        ctx.restore();
      }
      ctx.restore();
      this.renderEnergyLandscape(sim2);
    }
    drawBackgroundContours(ctx, w, h, t) {
      ctx.save();
      ctx.strokeStyle = "rgba(99, 179, 237, 0.05)";
      ctx.lineWidth = 1;
      const cx = w * 0.5;
      const cy = h * 0.5;
      for (let i = 1; i <= 5; i++) {
        const r = i * Math.min(w, h) * 0.14 + Math.sin(t * 0.35 + i) * 6;
        ctx.beginPath();
        const sides = 6;
        for (let s = 0; s <= sides; s++) {
          const a = Math.PI * 2 * s / sides + t * 0.02 * (i % 2 === 0 ? 1 : -1);
          const px = cx + Math.cos(a) * r;
          const py = cy + Math.sin(a) * r;
          if (s === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
      }
      ctx.restore();
    }
    drawTile(ctx, tile, time) {
      const { originX, originY, cellPx } = this.metrics;
      const cx = originX + (tile.col + 0.5) * cellPx;
      const cy = originY + (tile.row + 0.5) * cellPx;
      const ease = 1 - Math.pow(1 - tile.foldAnim, 3);
      const scale = 0.72 + 0.28 * ease;
      const r = cellPx * 0.38 * scale;
      ctx.save();
      ctx.translate(cx, cy);
      if (tile.kind === "normal") {
        this.drawNormalRibbon(ctx, tile, r, time);
      } else if (tile.kind === "stressed") {
        this.drawStressedRibbon(ctx, tile, r, time);
      } else if (tile.kind === "prion") {
        this.drawPrionSpike(ctx, tile, r, time);
      } else if (tile.kind === "amyloid") {
        this.drawAmyloidClump(ctx, tile, r, time);
      } else if (tile.kind === "chaperone") {
        this.drawChaperoneOrigami(ctx, tile, r, time);
      } else if (tile.kind === "barrier") {
        this.drawBarrierFold(ctx, tile, r);
      }
      if (tile.flash > 0.02) {
        ctx.globalAlpha = tile.flash * 0.45;
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.9, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    drawNormalRibbon(ctx, tile, r, time) {
      const breathe = Math.sin(time * 1.9 + tile.phase) * 0.09;
      const tilt = tile.variant * Math.PI * 0.25 + Math.sin(time * 0.9 + tile.phase) * 0.14;
      ctx.rotate(tilt);
      const w = r * (0.95 + breathe);
      const h = r * (0.62 - breathe * 0.5);
      ctx.fillStyle = PALETTE.normalLight;
      ctx.beginPath();
      ctx.moveTo(-w, -h * 0.15);
      ctx.lineTo(0, -h);
      ctx.lineTo(w * 0.85, -h * 0.25);
      ctx.lineTo(-w * 0.1, h * 0.15);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = PALETTE.normalMid;
      ctx.beginPath();
      ctx.moveTo(-w * 0.1, h * 0.15);
      ctx.lineTo(w * 0.85, -h * 0.25);
      ctx.lineTo(w, h * 0.45);
      ctx.lineTo(0, h);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = PALETTE.normalDark;
      ctx.beginPath();
      ctx.moveTo(-w, -h * 0.15);
      ctx.lineTo(-w * 0.1, h * 0.15);
      ctx.lineTo(0, h);
      ctx.lineTo(-w * 0.65, h * 0.55);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "rgba(255, 255, 255, 0.45)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(-w * 0.1, h * 0.15);
      ctx.lineTo(w * 0.85, -h * 0.25);
      ctx.stroke();
    }
    drawStressedRibbon(ctx, tile, r, time) {
      const jitterX = Math.sin(time * 28 + tile.phase) * 1.4;
      const jitterY = Math.cos(time * 24 + tile.phase) * 1.4;
      ctx.translate(jitterX, jitterY);
      ctx.rotate(Math.sin(time * 4 + tile.phase) * 0.2);
      ctx.fillStyle = PALETTE.stressedLight;
      ctx.beginPath();
      ctx.moveTo(-r * 0.95, -r * 0.3);
      ctx.lineTo(r * 0.15, -r * 0.92);
      ctx.lineTo(r * 0.78, -r * 0.1);
      ctx.lineTo(-r * 0.1, r * 0.1);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = PALETTE.stressedMid;
      ctx.beginPath();
      ctx.moveTo(-r * 0.1, r * 0.1);
      ctx.lineTo(r * 0.78, -r * 0.1);
      ctx.lineTo(r * 0.95, r * 0.65);
      ctx.lineTo(-r * 0.25, r * 0.88);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = PALETTE.stressedDark;
      ctx.beginPath();
      ctx.moveTo(-r * 0.95, -r * 0.3);
      ctx.lineTo(-r * 0.1, r * 0.1);
      ctx.lineTo(-r * 0.25, r * 0.88);
      ctx.lineTo(-r * 0.85, r * 0.45);
      ctx.closePath();
      ctx.fill();
    }
    drawPrionSpike(ctx, tile, r, time) {
      const stunned = tile.stunTicks > 0;
      const pulse = stunned ? 0.92 : 1 + Math.sin(time * 7 + tile.phase) * 0.08;
      const spin = stunned ? 0.15 : time * 0.45 + tile.phase;
      ctx.scale(pulse, pulse);
      ctx.rotate(spin);
      const spikes = 4;
      for (let i = 0; i < spikes; i++) {
        const a0 = Math.PI * 2 * i / spikes;
        const aMid = a0 + Math.PI / spikes;
        const a1 = a0 + Math.PI * 2 / spikes;
        const tipX = Math.cos(a0) * r * 1.18;
        const tipY = Math.sin(a0) * r * 1.18;
        const valleyX = Math.cos(aMid) * r * 0.38;
        const valleyY = Math.sin(aMid) * r * 0.38;
        const prevValleyX = Math.cos(a0 - Math.PI / spikes) * r * 0.38;
        const prevValleyY = Math.sin(a0 - Math.PI / spikes) * r * 0.38;
        ctx.fillStyle = stunned ? "#fbbf24" : i % 2 === 0 ? PALETTE.prionMid : PALETTE.prionAmber;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(tipX, tipY);
        ctx.lineTo(valleyX, valleyY);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = stunned ? "#78350f" : PALETTE.prionDark;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(tipX, tipY);
        ctx.lineTo(prevValleyX, prevValleyY);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = stunned ? "#fef3c7" : PALETTE.prionLight;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(tipX, tipY);
        ctx.stroke();
        void a1;
      }
      ctx.fillStyle = stunned ? "#fef08a" : "#fff1f2";
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.24);
      ctx.lineTo(r * 0.24, 0);
      ctx.lineTo(0, r * 0.24);
      ctx.lineTo(-r * 0.24, 0);
      ctx.closePath();
      ctx.fill();
    }
    drawAmyloidClump(ctx, tile, r, time) {
      const s = r * 1.16;
      ctx.fillStyle = PALETTE.amyloidDark;
      ctx.beginPath();
      ctx.moveTo(-s, -s * 0.5);
      ctx.lineTo(-s * 0.5, -s);
      ctx.lineTo(s * 0.5, -s);
      ctx.lineTo(s, -s * 0.5);
      ctx.lineTo(s, s * 0.5);
      ctx.lineTo(s * 0.5, s);
      ctx.lineTo(-s * 0.5, s);
      ctx.lineTo(-s, s * 0.5);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = PALETTE.amyloidMid;
      ctx.beginPath();
      ctx.moveTo(-s * 0.72, -s * 0.72);
      ctx.lineTo(s * 0.72, -s * 0.72);
      ctx.lineTo(0, 0);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = PALETTE.amyloidLight;
      ctx.beginPath();
      ctx.moveTo(-s * 0.72, -s * 0.72);
      ctx.lineTo(0, 0);
      ctx.lineTo(-s * 0.72, s * 0.72);
      ctx.closePath();
      ctx.fill();
      const glow = 0.55 + Math.sin(time * 3.5 + tile.phase) * 0.35;
      ctx.strokeStyle = `rgba(255, 77, 109, ${glow.toFixed(2)})`;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-s * 0.65, -s * 0.65);
      ctx.lineTo(s * 0.65, s * 0.65);
      ctx.moveTo(s * 0.65, -s * 0.65);
      ctx.lineTo(-s * 0.65, s * 0.65);
      ctx.stroke();
      ctx.strokeStyle = "rgba(255, 130, 150, 0.45)";
      ctx.lineWidth = 1.2;
      ctx.strokeRect(-s * 0.85, -s * 0.85, s * 1.7, s * 1.7);
    }
    drawChaperoneOrigami(ctx, tile, r, time) {
      const hover = Math.sin(time * 3.2 + tile.phase) * 1.6;
      ctx.translate(0, hover);
      ctx.fillStyle = PALETTE.chaperoneLight;
      ctx.beginPath();
      ctx.moveTo(0, -r * 1.08);
      ctx.lineTo(0, 0);
      ctx.lineTo(-r * 1.02, -r * 0.08);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = PALETTE.chaperoneMid;
      ctx.beginPath();
      ctx.moveTo(0, -r * 1.08);
      ctx.lineTo(r * 1.02, -r * 0.08);
      ctx.lineTo(0, 0);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = PALETTE.chaperoneDark;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(r * 1.02, -r * 0.08);
      ctx.lineTo(0, r * 0.96);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#10b981";
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, r * 0.96);
      ctx.lineTo(-r * 1.02, -r * 0.08);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "#ecfdf5";
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(0, -r * 1.08);
      ctx.lineTo(0, r * 0.96);
      ctx.stroke();
      const pips = tile.charges;
      for (let i = 0; i < pips; i++) {
        const px = (i - (pips - 1) * 0.5) * 6;
        ctx.fillStyle = "#ecfdf5";
        ctx.fillRect(px - 1.8, r * 1.02, 3.6, 3.6);
      }
    }
    drawBarrierFold(ctx, _tile, r) {
      const s = r * 1.04;
      ctx.fillStyle = PALETTE.barrierDark;
      ctx.fillRect(-s, -s, s * 2, s * 2);
      ctx.fillStyle = PALETTE.barrierLight;
      ctx.beginPath();
      ctx.moveTo(-s, -s);
      ctx.lineTo(s, -s);
      ctx.lineTo(-s, s);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = PALETTE.barrierMid;
      ctx.beginPath();
      ctx.moveTo(0, -s * 0.72);
      ctx.lineTo(s * 0.72, 0);
      ctx.lineTo(0, s * 0.72);
      ctx.lineTo(-s * 0.72, 0);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "#f8fafc";
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }
    drawTelegraphs(ctx, sim2) {
      const { originX, originY, cellPx } = this.metrics;
      const urgency = sim2.screen === "playing" ? sim2.tickTimer / sim2.tickDuration : 0.45;
      const dashOffset = -sim2.time * 28;
      ctx.save();
      for (const edge of sim2.telegraphs) {
        const x1 = originX + (edge.fromCol + 0.5) * cellPx;
        const y1 = originY + (edge.fromRow + 0.5) * cellPx;
        const x2 = originX + (edge.toCol + 0.5) * cellPx;
        const y2 = originY + (edge.toRow + 0.5) * cellPx;
        const dx = x2 - x1;
        const dy = y2 - y1;
        const len = Math.hypot(dx, dy) || 1;
        const ux = dx / len;
        const uy = dy / len;
        const sx = x1 + ux * cellPx * 0.28;
        const sy = y1 + uy * cellPx * 0.28;
        const ex = x2 - ux * cellPx * 0.24;
        const ey = y2 - uy * cellPx * 0.24;
        ctx.strokeStyle = edge.blockedByChaperone ? "rgba(52, 211, 153, 0.75)" : `rgba(244, 63, 94, ${(0.45 + urgency * 0.5).toFixed(2)})`;
        ctx.lineWidth = edge.blockedByChaperone ? 1.8 : 2 + urgency * 1.4;
        ctx.setLineDash([5, 4]);
        ctx.lineDashOffset = dashOffset;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(ex, ey);
        ctx.stroke();
        ctx.setLineDash([]);
        const head = 6;
        const angle = Math.atan2(dy, dx);
        ctx.beginPath();
        ctx.moveTo(ex, ey);
        ctx.lineTo(ex - Math.cos(angle - 0.55) * head, ey - Math.sin(angle - 0.55) * head);
        ctx.moveTo(ex, ey);
        ctx.lineTo(ex - Math.cos(angle + 0.55) * head, ey - Math.sin(angle + 0.55) * head);
        ctx.stroke();
      }
      ctx.restore();
    }
    drawToolPreview(ctx, sim2) {
      const { originX, originY, cellPx } = this.metrics;
      const { hoverRow, hoverCol, selectedTool } = sim2;
      ctx.save();
      if (selectedTool === "chaperone") {
        const cells = [
          [hoverRow, hoverCol],
          [hoverRow - 1, hoverCol],
          [hoverRow + 1, hoverCol],
          [hoverRow, hoverCol - 1],
          [hoverRow, hoverCol + 1]
        ];
        for (let i = 0; i < cells.length; i++) {
          const [r, c] = cells[i];
          if (r < 0 || r >= GRID_SIZE || c < 0 || c >= GRID_SIZE) continue;
          ctx.fillStyle = i === 0 ? "rgba(52, 211, 153, 0.24)" : "rgba(52, 211, 153, 0.11)";
          ctx.strokeStyle = i === 0 ? "#34d399" : "rgba(52, 211, 153, 0.5)";
          ctx.lineWidth = i === 0 ? 2 : 1;
          ctx.fillRect(originX + c * cellPx + 1, originY + r * cellPx + 1, cellPx - 2, cellPx - 2);
          ctx.strokeRect(originX + c * cellPx + 1, originY + r * cellPx + 1, cellPx - 2, cellPx - 2);
        }
      } else if (selectedTool === "barrier") {
        const x = originX + hoverCol * cellPx;
        const y = originY + hoverRow * cellPx;
        ctx.fillStyle = "rgba(203, 213, 225, 0.22)";
        ctx.strokeStyle = "#e2e8f0";
        ctx.lineWidth = 2;
        ctx.fillRect(x + 1, y + 1, cellPx - 2, cellPx - 2);
        ctx.strokeRect(x + 1, y + 1, cellPx - 2, cellPx - 2);
      } else if (selectedTool === "thermal") {
        const cx = originX + (hoverCol + 0.5) * cellPx;
        const cy = originY + (hoverRow + 0.5) * cellPx;
        const rad = THERMAL_RADIUS_TILES * cellPx;
        ctx.fillStyle = "rgba(246, 173, 85, 0.11)";
        ctx.strokeStyle = "rgba(246, 173, 85, 0.85)";
        ctx.lineWidth = 2;
        ctx.setLineDash([7, 5]);
        ctx.beginPath();
        ctx.arc(cx, cy, rad, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.setLineDash([]);
      } else if (selectedTool === "purge") {
        for (let dr = -1; dr <= 1; dr++) {
          for (let dc = -1; dc <= 1; dc++) {
            const r = hoverRow + dr;
            const c = hoverCol + dc;
            if (r < 0 || r >= GRID_SIZE || c < 0 || c >= GRID_SIZE) continue;
            ctx.fillStyle = "rgba(244, 63, 94, 0.2)";
            ctx.strokeStyle = "#f43f5e";
            ctx.lineWidth = 1.6;
            ctx.fillRect(originX + c * cellPx + 1, originY + r * cellPx + 1, cellPx - 2, cellPx - 2);
            ctx.strokeRect(originX + c * cellPx + 1, originY + r * cellPx + 1, cellPx - 2, cellPx - 2);
          }
        }
      }
      ctx.restore();
    }
    drawPolygonRipple(ctx, cx, cy, radius, sides, color, alpha, lineWidth) {
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = color;
      ctx.lineWidth = lineWidth;
      ctx.beginPath();
      for (let i = 0; i <= sides; i++) {
        const a = Math.PI * 2 * i / sides + Math.PI / sides;
        const px = cx + Math.cos(a) * radius;
        const py = cy + Math.sin(a) * radius;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.restore();
    }
    renderEnergyLandscape(sim2) {
      if (!this.landscapeCtx || !this.landscapeCanvas) return;
      const lctx = this.landscapeCtx;
      const w = this.landscapeCanvas.width;
      const h = this.landscapeCanvas.height;
      lctx.clearRect(0, 0, w, h);
      const threshY = h - 25 / 100 * (h - 6) - 3;
      lctx.strokeStyle = "rgba(244, 63, 94, 0.4)";
      lctx.lineWidth = 1;
      lctx.beginPath();
      lctx.moveTo(0, threshY);
      lctx.lineTo(w, threshY);
      lctx.stroke();
      const hist = sim2.energyHistory;
      if (hist.length < 2) return;
      lctx.strokeStyle = sim2.stability >= 55 ? "#38d9c0" : sim2.stability >= 38 ? "#f6ad55" : "#f43f5e";
      lctx.lineWidth = 1.8;
      lctx.beginPath();
      for (let i = 0; i < hist.length; i++) {
        const x = i / (hist.length - 1) * (w - 4) + 2;
        const y = h - hist[i] / 100 * (h - 6) - 3;
        if (i === 0) lctx.moveTo(x, y);
        else lctx.lineTo(x, y);
      }
      lctx.stroke();
    }
  };

  // src/simulation.ts
  var ORTHO_DIRS = [
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1]
  ];
  var OrigamiSimulation = class {
    screen = "title";
    paused = false;
    grid = [];
    telegraphs = [];
    ripples = [];
    particles = [];
    labels = [];
    energyHistory = [];
    score = 0;
    bestScore = 0;
    wave = 1;
    waveTicksRemaining = 6;
    totalTicks = 0;
    energy = INITIAL_ENERGY;
    purgeCharges = INITIAL_PURGE_CHARGES;
    thermalCooldown = 0;
    selectedTool = "chaperone";
    refoldedCount = 0;
    stability = 100;
    gameOverReason = "";
    hoverRow = 3;
    hoverCol = 3;
    pointerOnGrid = false;
    time = 0;
    tickTimer = 0;
    tickDuration = 3.4;
    screenShake = 0;
    bannerText = "";
    bannerTimer = 0;
    rngState = 1337;
    onAudio;
    onStateChange;
    constructor(onAudio, onStateChange) {
      this.onAudio = onAudio;
      this.onStateChange = onStateChange;
      this.initTitleBoard();
    }
    nextRand() {
      this.rngState = this.rngState + 1831565813 | 0;
      let t = Math.imul(this.rngState ^ this.rngState >>> 15, 1 | this.rngState);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    }
    createFreshGrid() {
      const g = [];
      for (let r = 0; r < GRID_SIZE; r++) {
        const row = [];
        for (let c = 0; c < GRID_SIZE; c++) {
          row.push({
            row: r,
            col: c,
            kind: "normal",
            phase: (r * 0.65 + c * 0.85) % (Math.PI * 2),
            foldAnim: 1,
            stressTicks: 0,
            stunTicks: 0,
            healProgress: 0,
            prionAge: 0,
            charges: 0,
            flash: 0,
            variant: (r * 3 + c * 5) % 4
          });
        }
        g.push(row);
      }
      return g;
    }
    initTitleBoard() {
      this.screen = "title";
      this.paused = false;
      this.rngState = 7221;
      this.grid = this.createFreshGrid();
      this.setTileKind(this.grid[2][2], "prion", false);
      this.setTileKind(this.grid[2][3], "stressed", false);
      this.setTileKind(this.grid[5][5], "prion", false);
      this.setTileKind(this.grid[4][5], "chaperone", false);
      this.setTileKind(this.grid[3][4], "barrier", false);
      this.energyHistory = new Array(28).fill(86);
      this.recomputeTelegraphs();
      this.recomputeStability();
    }
    startNewGame() {
      this.screen = "playing";
      this.paused = false;
      this.rngState = Date.now() & 268435455 ^ 20903;
      this.grid = this.createFreshGrid();
      this.ripples = [];
      this.particles = [];
      this.labels = [];
      this.score = 0;
      this.wave = 1;
      this.waveTicksRemaining = 6;
      this.totalTicks = 0;
      this.energy = INITIAL_ENERGY;
      this.purgeCharges = INITIAL_PURGE_CHARGES;
      this.thermalCooldown = 0;
      this.selectedTool = "chaperone";
      this.refoldedCount = 0;
      this.tickDuration = 3.5;
      this.tickTimer = 0;
      this.screenShake = 0;
      this.gameOverReason = "";
      this.energyHistory = new Array(28).fill(95);
      this.seedPrions(2, true);
      this.recomputeTelegraphs();
      this.recomputeStability();
      this.showBanner("WAVE 01 \u2014 CONTAIN THE MISFOLD", 2.4);
      this.onAudio("paper_fold");
      this.onStateChange();
    }
    showBanner(text, duration = 2) {
      this.bannerText = text;
      this.bannerTimer = duration;
    }
    setTileKind(tile, kind, animate = true) {
      tile.kind = kind;
      tile.foldAnim = animate ? 0 : 1;
      tile.flash = animate ? 0.9 : 0;
      if (kind === "normal") {
        tile.stressTicks = 0;
        tile.stunTicks = 0;
        tile.healProgress = 0;
        tile.prionAge = 0;
        tile.charges = 0;
      } else if (kind === "stressed") {
        tile.stressTicks = 0;
        tile.stunTicks = 0;
        tile.healProgress = 0;
        tile.prionAge = 0;
      } else if (kind === "prion") {
        tile.stressTicks = 0;
        tile.stunTicks = 0;
        tile.healProgress = 0;
        tile.prionAge = 0;
      } else if (kind === "chaperone") {
        tile.charges = CHAPERONE_MAX_CHARGES;
        tile.stressTicks = 0;
        tile.healProgress = 0;
      } else if (kind === "barrier") {
        tile.stressTicks = 0;
        tile.charges = 0;
      } else if (kind === "amyloid") {
        tile.stunTicks = 0;
        tile.healProgress = 0;
      }
    }
    inBounds(r, c) {
      return r >= 0 && r < GRID_SIZE && c >= 0 && c < GRID_SIZE;
    }
    getNeighbors(r, c) {
      const out = [];
      for (const [dr, dc] of ORTHO_DIRS) {
        const nr = r + dr;
        const nc = c + dc;
        if (this.inBounds(nr, nc)) out.push(this.grid[nr][nc]);
      }
      return out;
    }
    isShieldedByChaperone(r, c) {
      for (const nb of this.getNeighbors(r, c)) {
        if (nb.kind === "chaperone" && nb.charges > 0) return nb;
      }
      return null;
    }
    seedPrions(count, keepCentral = false) {
      const candidates = [];
      for (let r = 0; r < GRID_SIZE; r++) {
        for (let c = 0; c < GRID_SIZE; c++) {
          const t = this.grid[r][c];
          if (t.kind !== "normal") continue;
          if (keepCentral && (r === 0 || r === GRID_SIZE - 1 || c === 0 || c === GRID_SIZE - 1)) {
            continue;
          }
          if (this.isShieldedByChaperone(r, c)) continue;
          candidates.push(t);
        }
      }
      if (candidates.length < count) {
        for (let r = 0; r < GRID_SIZE; r++) {
          for (let c = 0; c < GRID_SIZE; c++) {
            const t = this.grid[r][c];
            if (t.kind === "normal" && !candidates.includes(t)) candidates.push(t);
          }
        }
      }
      const picked = [];
      for (let i = 0; i < count && candidates.length > 0; i++) {
        let bestIdx = Math.floor(this.nextRand() * candidates.length);
        if (picked.length > 0) {
          let bestDist = -1;
          for (let k = 0; k < Math.min(8, candidates.length); k++) {
            const idx = Math.floor(this.nextRand() * candidates.length);
            const cand = candidates[idx];
            let minD = 999;
            for (const p of picked) {
              minD = Math.min(minD, Math.abs(p.row - cand.row) + Math.abs(p.col - cand.col));
            }
            if (minD > bestDist) {
              bestDist = minD;
              bestIdx = idx;
            }
          }
        }
        const chosen = candidates.splice(bestIdx, 1)[0];
        this.setTileKind(chosen, "prion", true);
        picked.push(chosen);
        this.spawnRipple(chosen.col + 0.5, chosen.row + 0.5, 1.35, "#f43f5e", 3, 2.2);
        this.spawnShards(chosen.col + 0.5, chosen.row + 0.5, "#f43f5e", 7);
      }
    }
    selectTool(tool) {
      if (this.selectedTool !== tool) {
        this.selectedTool = tool;
        this.onAudio("click");
        this.onStateChange();
      }
    }
    actAt(row, col) {
      if (this.screen !== "playing" || this.paused) return false;
      if (!this.inBounds(row, col)) return false;
      const tile = this.grid[row][col];
      const cfg = TOOL_CONFIG[this.selectedTool];
      if (this.selectedTool === "chaperone") {
        if (tile.kind !== "normal" && tile.kind !== "stressed" && tile.kind !== "barrier") {
          this.addLabel(row, col, "BLOCKED", "#f6ad55");
          return false;
        }
        if (this.energy < cfg.cost) {
          this.addLabel(row, col, "LOW ATP", "#f6ad55");
          return false;
        }
        this.energy -= cfg.cost;
        this.setTileKind(tile, "chaperone", true);
        this.spawnRipple(col + 0.5, row + 0.5, 1.65, "#34d399", 4, 2.5);
        this.spawnShards(col + 0.5, row + 0.5, "#6ee7b7", 10);
        this.addLabel(row, col, "CHAPERONE", "#34d399");
        this.onAudio("chaperone");
        this.recomputeTelegraphs();
        this.recomputeStability();
        this.onStateChange();
        return true;
      }
      if (this.selectedTool === "barrier") {
        if (tile.kind !== "normal" && tile.kind !== "stressed") {
          this.addLabel(row, col, "INVALID", "#94a3b8");
          return false;
        }
        if (this.energy < cfg.cost) {
          this.addLabel(row, col, "LOW ATP", "#f6ad55");
          return false;
        }
        this.energy -= cfg.cost;
        this.setTileKind(tile, "barrier", true);
        this.spawnRipple(col + 0.5, row + 0.5, 1.15, "#cbd5e1", 4, 2);
        this.spawnShards(col + 0.5, row + 0.5, "#cbd5e1", 8);
        this.addLabel(row, col, "ISOLATED", "#e2e8f0");
        this.onAudio("barrier");
        this.recomputeTelegraphs();
        this.recomputeStability();
        this.onStateChange();
        return true;
      }
      if (this.selectedTool === "thermal") {
        return this.triggerThermalPulse(row, col);
      }
      if (this.selectedTool === "purge") {
        return this.triggerGridPurge(row, col);
      }
      return false;
    }
    triggerThermalPulse(centerRow, centerCol) {
      if (this.screen !== "playing" || this.paused) return false;
      if (this.thermalCooldown > 0) {
        this.addLabel(centerRow, centerCol, `CD ${Math.ceil(this.thermalCooldown)}s`, "#f6ad55");
        return false;
      }
      const cost = TOOL_CONFIG.thermal.cost;
      if (this.energy < cost) {
        this.addLabel(centerRow, centerCol, "LOW ATP", "#f6ad55");
        return false;
      }
      this.energy -= cost;
      this.thermalCooldown = THERMAL_COOLDOWN_SECONDS;
      this.tickTimer = Math.max(0, this.tickTimer - 1.6);
      let affected = 0;
      for (let r = 0; r < GRID_SIZE; r++) {
        for (let c = 0; c < GRID_SIZE; c++) {
          const dist = Math.hypot(r - centerRow, c - centerCol);
          if (dist <= THERMAL_RADIUS_TILES) {
            const t = this.grid[r][c];
            t.flash = 1;
            if (t.kind === "stressed") {
              this.setTileKind(t, "normal", true);
              affected++;
              this.score += 15;
            } else if (t.kind === "prion") {
              t.stunTicks = Math.max(t.stunTicks, 2);
              t.healProgress += 1;
              affected++;
              this.score += 20;
              this.spawnShards(c + 0.5, r + 0.5, "#f6ad55", 6);
            }
          }
        }
      }
      this.spawnRipple(centerCol + 0.5, centerRow + 0.5, THERMAL_RADIUS_TILES + 0.5, "#f6ad55", 8, 3.5);
      this.spawnRipple(centerCol + 0.5, centerRow + 0.5, THERMAL_RADIUS_TILES * 0.7, "#38d9c0", 6, 2.2);
      this.screenShake = Math.max(this.screenShake, 0.25);
      this.addLabel(
        centerRow,
        centerCol,
        affected > 0 ? `SCATTER x${affected}` : "THERMAL PULSE",
        "#f6ad55"
      );
      this.onAudio("thermal");
      this.recomputeTelegraphs();
      this.recomputeStability();
      this.onStateChange();
      return true;
    }
    triggerThermalAtBestTarget() {
      if (this.pointerOnGrid) {
        return this.triggerThermalPulse(this.hoverRow, this.hoverCol);
      }
      let bestR = Math.floor(GRID_SIZE / 2);
      let bestC = Math.floor(GRID_SIZE / 2);
      let bestScore = -1;
      for (let r = 0; r < GRID_SIZE; r++) {
        for (let c = 0; c < GRID_SIZE; c++) {
          let s = 0;
          for (let rr = 0; rr < GRID_SIZE; rr++) {
            for (let cc = 0; cc < GRID_SIZE; cc++) {
              if (Math.hypot(rr - r, cc - c) <= THERMAL_RADIUS_TILES) {
                const k = this.grid[rr][cc].kind;
                if (k === "prion") s += 3;
                else if (k === "stressed") s += 1.5;
              }
            }
          }
          if (s > bestScore) {
            bestScore = s;
            bestR = r;
            bestC = c;
          }
        }
      }
      return this.triggerThermalPulse(bestR, bestC);
    }
    triggerGridPurge(centerRow, centerCol) {
      if (this.screen !== "playing" || this.paused) return false;
      if (this.purgeCharges <= 0) {
        this.addLabel(centerRow, centerCol, "NO CHARGES", "#f43f5e");
        return false;
      }
      const cost = TOOL_CONFIG.purge.cost;
      if (this.energy < cost) {
        this.addLabel(centerRow, centerCol, "LOW ATP", "#f6ad55");
        return false;
      }
      this.energy -= cost;
      this.purgeCharges -= 1;
      let cleared = 0;
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          const nr = centerRow + dr;
          const nc = centerCol + dc;
          if (!this.inBounds(nr, nc)) continue;
          const t = this.grid[nr][nc];
          if (t.kind === "amyloid" || t.kind === "prion" || t.kind === "stressed") {
            if (t.kind === "amyloid" || t.kind === "prion") {
              this.refoldedCount++;
            }
            this.setTileKind(t, "normal", true);
            cleared++;
            this.spawnShards(nc + 0.5, nr + 0.5, "#38d9c0", 8);
          }
        }
      }
      this.score += cleared * 35;
      this.spawnRipple(centerCol + 0.5, centerRow + 0.5, 2.8, "#f43f5e", 4, 4);
      this.spawnRipple(centerCol + 0.5, centerRow + 0.5, 2.1, "#edf4f7", 4, 2.4);
      this.screenShake = Math.max(this.screenShake, 0.55);
      this.addLabel(centerRow, centerCol, `PURGED ${cleared}`, "#38d9c0");
      this.onAudio("purge");
      this.recomputeTelegraphs();
      this.recomputeStability();
      this.checkWaveAdvance();
      this.onStateChange();
      return true;
    }
    recomputeTelegraphs() {
      const edges = [];
      for (let r = 0; r < GRID_SIZE; r++) {
        for (let c = 0; c < GRID_SIZE; c++) {
          const t = this.grid[r][c];
          if (t.kind !== "prion" || t.stunTicks > 0) continue;
          const neighbors = this.getNeighbors(r, c).filter(
            (nb) => nb.kind === "normal" || nb.kind === "stressed"
          );
          if (neighbors.length === 0) continue;
          neighbors.sort((a, b) => {
            const sa = (a.kind === "stressed" ? 4 : 0) + (this.isShieldedByChaperone(a.row, a.col) ? 0 : 2);
            const sb = (b.kind === "stressed" ? 4 : 0) + (this.isShieldedByChaperone(b.row, b.col) ? 0 : 2);
            if (sb !== sa) return sb - sa;
            return a.row * 7 + a.col * 13 - (b.row * 7 + b.col * 13);
          });
          const target = neighbors[0];
          edges.push({
            fromRow: r,
            fromCol: c,
            toRow: target.row,
            toCol: target.col,
            blockedByChaperone: this.isShieldedByChaperone(target.row, target.col) !== null
          });
        }
      }
      this.telegraphs = edges;
    }
    executeCascadeTick() {
      this.totalTicks++;
      this.waveTicksRemaining--;
      const chaperones = [];
      for (let r = 0; r < GRID_SIZE; r++) {
        for (let c = 0; c < GRID_SIZE; c++) {
          if (this.grid[r][c].kind === "chaperone") chaperones.push(this.grid[r][c]);
        }
      }
      for (const ch of chaperones) {
        if (ch.charges <= 0) continue;
        for (const nb of this.getNeighbors(ch.row, ch.col)) {
          if (nb.kind === "stressed") {
            this.setTileKind(nb, "normal", true);
            this.score += 10;
            this.spawnShards(nb.col + 0.5, nb.row + 0.5, "#34d399", 5);
          } else if (nb.kind === "prion") {
            nb.healProgress += 1;
            nb.flash = 0.9;
            if (nb.healProgress >= 2) {
              this.setTileKind(nb, "normal", true);
              this.refoldedCount++;
              this.score += 45;
              this.energy = Math.min(MAX_ENERGY, this.energy + 12);
              ch.charges = Math.max(0, ch.charges - 1);
              this.spawnRipple(nb.col + 0.5, nb.row + 0.5, 1.3, "#34d399", 6, 2.2);
              this.spawnShards(nb.col + 0.5, nb.row + 0.5, "#6ee7b7", 9);
              this.addLabel(nb.row, nb.col, "+45 REFOLD", "#34d399");
              this.onAudio("chaperone");
            }
          }
        }
      }
      const bumpCounts = /* @__PURE__ */ new Map();
      let anySpread = false;
      for (const edge of this.telegraphs) {
        const src = this.grid[edge.fromRow][edge.fromCol];
        const dst = this.grid[edge.toRow][edge.toCol];
        if (src.kind !== "prion" || src.stunTicks > 0) continue;
        if (dst.kind !== "normal" && dst.kind !== "stressed") continue;
        const shield = this.isShieldedByChaperone(dst.row, dst.col);
        if (shield) {
          shield.charges = Math.max(0, shield.charges - 1);
          shield.flash = 1;
          dst.flash = 0.8;
          this.score += 10;
          this.addLabel(dst.row, dst.col, "SHIELDED", "#34d399");
          if (shield.charges <= 0) {
            this.setTileKind(shield, "normal", true);
            this.addLabel(shield.row, shield.col, "SPENT", "#94a3b8");
          }
          continue;
        }
        const key = `${dst.row},${dst.col}`;
        bumpCounts.set(key, (bumpCounts.get(key) ?? 0) + 1);
      }
      for (const [key, count] of bumpCounts.entries()) {
        const [rStr, cStr] = key.split(",");
        const tile = this.grid[Number(rStr)][Number(cStr)];
        if (tile.kind === "stressed" || count >= 2) {
          this.setTileKind(tile, "prion", true);
          this.spawnShards(tile.col + 0.5, tile.row + 0.5, "#f43f5e", 7);
          anySpread = true;
        } else if (tile.kind === "normal") {
          this.setTileKind(tile, "stressed", true);
          this.spawnShards(tile.col + 0.5, tile.row + 0.5, "#f59e0b", 4);
          anySpread = true;
        }
      }
      if (anySpread) {
        this.onAudio("paper_fold");
      }
      const newlyClumped = [];
      for (let r = 0; r < GRID_SIZE; r++) {
        for (let c = 0; c < GRID_SIZE; c++) {
          const t = this.grid[r][c];
          if (t.kind === "stressed") {
            t.stressTicks++;
            if (t.stressTicks >= 3 && !this.isShieldedByChaperone(r, c)) {
              this.setTileKind(t, "prion", true);
              this.spawnShards(c + 0.5, r + 0.5, "#f43f5e", 6);
            }
          } else if (t.kind === "prion") {
            if (t.stunTicks > 0) {
              t.stunTicks--;
            } else {
              t.prionAge++;
              const adjBad = this.getNeighbors(r, c).filter(
                (nb) => nb.kind === "prion" || nb.kind === "amyloid"
              ).length;
              if (t.prionAge >= 3 && adjBad >= 1 || t.prionAge >= 5 && adjBad === 0) {
                newlyClumped.push(t);
              }
            }
          }
        }
      }
      for (const clump of newlyClumped) {
        this.setTileKind(clump, "amyloid", true);
        this.spawnRipple(clump.col + 0.5, clump.row + 0.5, 1.4, "#ff4d6d", 6, 2.5);
        this.spawnShards(clump.col + 0.5, clump.row + 0.5, "#ff4d6d", 8);
        this.addLabel(clump.row, clump.col, "CLUMP LOCK", "#ff4d6d");
      }
      if (newlyClumped.length > 0) {
        this.screenShake = Math.max(this.screenShake, 0.22);
        this.onAudio("clump");
      }
      if (this.totalTicks % 2 === 0) {
        this.emitAmyloidPressureWaves();
      }
      const counts = this.countTiles();
      const tickEnergy = Math.round(4 + counts.normal * 0.22);
      this.energy = Math.min(MAX_ENERGY, this.energy + tickEnergy);
      this.score += Math.round(counts.normal * 0.5);
      this.recomputeStability();
      this.energyHistory.push(this.stability);
      if (this.energyHistory.length > 28) this.energyHistory.shift();
      if (this.stability < STABILITY_FAIL_THRESHOLD || counts.amyloids + counts.prions >= GRID_SIZE * GRID_SIZE - 2) {
        this.triggerGameOver("Indestructible amyloid clumps locked the protein lattice.");
        return;
      }
      this.checkWaveAdvance();
      this.recomputeTelegraphs();
      this.onStateChange();
    }
    emitAmyloidPressureWaves() {
      const visited = /* @__PURE__ */ new Set();
      let waveFired = false;
      for (let r = 0; r < GRID_SIZE; r++) {
        for (let c = 0; c < GRID_SIZE; c++) {
          const key = `${r},${c}`;
          if (visited.has(key) || this.grid[r][c].kind !== "amyloid") continue;
          const cluster = [];
          const queue = [this.grid[r][c]];
          visited.add(key);
          while (queue.length > 0) {
            const cur = queue.shift();
            cluster.push(cur);
            for (const nb of this.getNeighbors(cur.row, cur.col)) {
              const nk = `${nb.row},${nb.col}`;
              if (!visited.has(nk) && nb.kind === "amyloid") {
                visited.add(nk);
                queue.push(nb);
              }
            }
          }
          if (cluster.length >= 3) {
            waveFired = true;
            let avgR = 0;
            let avgC = 0;
            for (const t of cluster) {
              avgR += t.row;
              avgC += t.col;
            }
            avgR /= cluster.length;
            avgC /= cluster.length;
            this.spawnRipple(avgC + 0.5, avgR + 0.5, 2.9, "#ff4d6d", 8, 3.2);
            this.addLabel(Math.round(avgR), Math.round(avgC), "PRESSURE WAVE", "#ff4d6d");
            for (let rr = 0; rr < GRID_SIZE; rr++) {
              for (let cc = 0; cc < GRID_SIZE; cc++) {
                const target = this.grid[rr][cc];
                if (target.kind !== "normal") continue;
                const d = Math.hypot(rr - avgR, cc - avgC);
                if (d <= 2.35 && !this.isShieldedByChaperone(rr, cc)) {
                  const hasBarrierCover = this.getNeighbors(rr, cc).some((n) => n.kind === "barrier");
                  if (!hasBarrierCover) {
                    this.setTileKind(target, "stressed", true);
                  }
                }
              }
            }
          }
        }
      }
      if (waveFired) {
        this.screenShake = Math.max(this.screenShake, 0.35);
        this.onAudio("pressure");
      }
    }
    checkWaveAdvance() {
      const counts = this.countTiles();
      const eradicated = counts.prions === 0;
      if (eradicated || this.waveTicksRemaining <= 0) {
        const clearBonus = (eradicated ? 140 : 75) + this.wave * 30;
        this.score += clearBonus;
        this.energy = Math.min(MAX_ENERGY, this.energy + 22);
        this.wave++;
        if (this.wave % 2 === 1) {
          this.purgeCharges = Math.min(4, this.purgeCharges + 1);
        }
        this.waveTicksRemaining = Math.min(9, 5 + Math.floor(this.wave * 0.7));
        this.tickDuration = Math.max(2.25, 3.55 - (this.wave - 1) * 0.14);
        const newSeeds = Math.min(5, 1 + Math.floor((this.wave + 1) * 0.65));
        this.seedPrions(newSeeds, false);
        this.showBanner(
          eradicated ? `WAVE ${String(this.wave).padStart(2, "0")} \u2014 OUTBREAK CLEARED (+${clearBonus})` : `WAVE ${String(this.wave).padStart(2, "0")} \u2014 NEW PRION SEEDS`,
          2.5
        );
        this.onAudio("clear");
      }
    }
    triggerGameOver(reason) {
      this.screen = "gameover";
      this.gameOverReason = reason;
      if (this.score > this.bestScore) {
        this.bestScore = this.score;
      }
      this.onAudio("gameover");
      this.onStateChange();
    }
    update(dt) {
      const clampedDt = Math.min(dt, 0.1);
      this.time += clampedDt;
      for (let r = 0; r < GRID_SIZE; r++) {
        for (let c = 0; c < GRID_SIZE; c++) {
          const t = this.grid[r][c];
          if (t.foldAnim < 1) {
            t.foldAnim = Math.min(1, t.foldAnim + clampedDt * 3.8);
          }
          if (t.flash > 0) {
            t.flash = Math.max(0, t.flash - clampedDt * 2.8);
          }
        }
      }
      for (let i = this.ripples.length - 1; i >= 0; i--) {
        const rp = this.ripples[i];
        rp.radius += clampedDt * 4.2;
        rp.alpha = Math.max(0, 1 - rp.radius / rp.maxRadius);
        if (rp.radius >= rp.maxRadius) this.ripples.splice(i, 1);
      }
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.life += clampedDt;
        p.x += p.vx * clampedDt;
        p.y += p.vy * clampedDt;
        p.vx *= 0.94;
        p.vy *= 0.94;
        p.angle += p.spin * clampedDt;
        if (p.life >= p.maxLife) this.particles.splice(i, 1);
      }
      for (let i = this.labels.length - 1; i >= 0; i--) {
        this.labels[i].age += clampedDt;
        if (this.labels[i].age >= this.labels[i].duration) this.labels.splice(i, 1);
      }
      if (this.screenShake > 0) {
        this.screenShake = Math.max(0, this.screenShake - clampedDt * 1.8);
      }
      if (this.bannerTimer > 0) {
        this.bannerTimer = Math.max(0, this.bannerTimer - clampedDt);
      }
      if (this.screen !== "playing" || this.paused) return;
      const counts = this.countTiles();
      const regenRate = 2.6 + counts.normal * 0.08 + counts.chaperones * 0.25;
      this.energy = Math.min(MAX_ENERGY, this.energy + regenRate * clampedDt);
      if (this.thermalCooldown > 0) {
        this.thermalCooldown = Math.max(0, this.thermalCooldown - clampedDt);
      }
      this.tickTimer += clampedDt;
      if (this.tickTimer >= this.tickDuration) {
        this.tickTimer -= this.tickDuration;
        this.executeCascadeTick();
      }
    }
    spawnRipple(x, y, maxRadius, color, sides, lineWidth) {
      this.ripples.push({ x, y, radius: 0.15, maxRadius, color, alpha: 1, lineWidth, sides });
    }
    spawnShards(x, y, color, count) {
      for (let i = 0; i < count; i++) {
        const a = Math.PI * 2 * i / count + (this.nextRand() - 0.5) * 0.5;
        const spd = 1.2 + this.nextRand() * 2.6;
        this.particles.push({
          x,
          y,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd,
          size: 0.08 + this.nextRand() * 0.11,
          angle: this.nextRand() * Math.PI * 2,
          spin: (this.nextRand() - 0.5) * 10,
          life: 0,
          maxLife: 0.45 + this.nextRand() * 0.35,
          color
        });
      }
    }
    addLabel(row, col, text, color) {
      this.labels.push({ row, col, text, color, age: 0, duration: 1.15 });
    }
    countTiles() {
      let normal = 0;
      let stressed = 0;
      let prions = 0;
      let amyloids = 0;
      let chaperones = 0;
      let barriers = 0;
      for (let r = 0; r < GRID_SIZE; r++) {
        for (let c = 0; c < GRID_SIZE; c++) {
          const k = this.grid[r][c].kind;
          if (k === "normal") normal++;
          else if (k === "stressed") stressed++;
          else if (k === "prion") prions++;
          else if (k === "amyloid") amyloids++;
          else if (k === "chaperone") chaperones++;
          else if (k === "barrier") barriers++;
        }
      }
      return { normal, stressed, prions, amyloids, chaperones, barriers };
    }
    recomputeStability() {
      const c = this.countTiles();
      const total = GRID_SIZE * GRID_SIZE;
      const healthyScore = c.normal + c.chaperones + c.barriers + c.stressed * 0.5;
      this.stability = Math.max(0, Math.min(100, Math.round(healthyScore / total * 100)));
    }
    getSnapshot() {
      const c = this.countTiles();
      return {
        screen: this.screen,
        score: Math.floor(this.score),
        bestScore: Math.floor(Math.max(this.bestScore, this.score)),
        wave: this.wave,
        stability: this.stability,
        energy: Math.floor(this.energy),
        maxEnergy: MAX_ENERGY,
        prions: c.prions,
        amyloids: c.amyloids,
        chaperones: c.chaperones,
        barriers: c.barriers,
        refoldedCount: this.refoldedCount,
        purgeCharges: this.purgeCharges,
        thermalCooldown: Number(this.thermalCooldown.toFixed(1)),
        selectedTool: this.selectedTool,
        paused: this.paused,
        lives: this.purgeCharges + 1,
        player: { row: this.hoverRow, col: this.hoverCol, tool: this.selectedTool }
      };
    }
  };

  // src/main.ts
  var STORAGE_KEY = "amyloid_origami_v1";
  var canvas = document.getElementById("game-canvas");
  var landscapeCanvas = document.getElementById("landscape-canvas");
  var hudEl = document.getElementById("hud");
  var titleOverlay = document.getElementById("title-overlay");
  var gameoverOverlay = document.getElementById("gameover-overlay");
  var hudWave = document.getElementById("hud-wave");
  var hudStability = document.getElementById("hud-stability");
  var hudEnergy = document.getElementById("hud-energy");
  var hudScore = document.getElementById("hud-score");
  var hudCycleFill = document.getElementById("hud-cycle-fill");
  var hudTip = document.getElementById("hud-tip");
  var cdThermal = document.getElementById("cd-thermal");
  var chargesPurge = document.getElementById("charges-purge");
  var btnStart = document.getElementById("btn-start");
  var btnRetry = document.getElementById("btn-retry");
  var btnPause = document.getElementById("btn-pause");
  var btnMute = document.getElementById("btn-mute");
  var btnRestart = document.getElementById("btn-restart");
  var titleHowLine = document.getElementById("title-how-line");
  var goScore = document.getElementById("go-score");
  var goWave = document.getElementById("go-wave");
  var goRefolded = document.getElementById("go-refolded");
  var goReason = document.getElementById("gameover-reason");
  var toolButtons = {
    chaperone: document.getElementById("tool-chaperone"),
    barrier: document.getElementById("tool-barrier"),
    thermal: document.getElementById("tool-thermal"),
    purge: document.getElementById("tool-purge")
  };
  var isCoarsePointer = window.matchMedia?.("(pointer: coarse)").matches ?? false;
  if (isCoarsePointer && titleHowLine) {
    titleHowLine.textContent = "Tap a tool below, then tap any protein tile to act";
  }
  var audio = createAudio({
    bgmVolume: 0.32,
    sfxVolume: 0.7,
    muteStorageKey: "amyloid_origami_muted",
    defaultSfxMinGapMs: 40
  });
  var audioLoaded = false;
  var bgmStarted = false;
  var AUDIO_TRACKS = {
    bgm: "assets/audio/bgm_origami.mp3",
    paper_fold: "assets/audio/sfx_paper_fold.wav",
    chaperone: "assets/audio/sfx_chaperone.wav",
    barrier: "assets/audio/sfx_barrier.wav",
    thermal: "assets/audio/sfx_thermal.wav",
    clump: "assets/audio/sfx_clump.wav",
    pressure: "assets/audio/sfx_pressure.wav",
    purge: "assets/audio/sfx_purge.wav",
    clear: "assets/audio/sfx_clear.wav",
    gameover: "assets/audio/sfx_gameover.wav",
    click: "assets/audio/sfx_click.wav"
  };
  function unlockAndStartAudio() {
    audio.unlock();
    if (!audioLoaded) {
      audioLoaded = true;
      audio.load(AUDIO_TRACKS).then(() => {
        if (!bgmStarted && !audio.isMuted()) {
          bgmStarted = true;
          audio.playBgm("bgm", { loop: true, fadeMs: 700 });
        }
      }).catch(() => {
      });
    } else if (!bgmStarted && !audio.isMuted()) {
      bgmStarted = true;
      audio.playBgm("bgm", { loop: true, fadeMs: 400 });
    }
  }
  function playCue(cue) {
    if (!audioLoaded || audio.isMuted()) return;
    audio.playSfx(cue, { jitter: 0.04 });
  }
  function updateMuteButton() {
    btnMute.textContent = audio.isMuted() ? "SFX OFF" : "SFX ON";
  }
  var renderer = new OrigamiRenderer(canvas, landscapeCanvas);
  var sim = new OrigamiSimulation(playCue, () => {
    syncHud();
    if (sim.screen === "gameover") {
      saveState(STORAGE_KEY, { bestScore: sim.bestScore }).catch(() => {
      });
    }
  });
  loadState(STORAGE_KEY, { bestScore: 0 }).then((saved) => {
    if (saved && typeof saved.bestScore === "number") {
      sim.bestScore = Math.max(sim.bestScore, saved.bestScore);
    }
  }).catch(() => {
  });
  function syncHud() {
    const snap = sim.getSnapshot();
    window.game.state = snap;
    if (snap.screen === "title") {
      titleOverlay.classList.remove("hidden");
      gameoverOverlay.classList.add("hidden");
      hudEl.classList.add("hidden");
    } else if (snap.screen === "playing") {
      titleOverlay.classList.add("hidden");
      gameoverOverlay.classList.add("hidden");
      hudEl.classList.remove("hidden");
    } else {
      titleOverlay.classList.add("hidden");
      gameoverOverlay.classList.remove("hidden");
      hudEl.classList.remove("hidden");
      goScore.textContent = String(snap.score);
      goWave.textContent = String(snap.wave);
      goRefolded.textContent = String(snap.refoldedCount);
      goReason.textContent = sim.gameOverReason;
    }
    hudWave.textContent = String(snap.wave).padStart(2, "0");
    hudStability.textContent = `${snap.stability}%`;
    hudStability.className = "stat-value " + (snap.stability >= 55 ? "teal" : snap.stability >= 35 ? "amber" : "crimson");
    hudEnergy.textContent = String(snap.energy);
    hudScore.textContent = String(snap.score);
    const cyclePct = Math.min(100, Math.max(0, sim.tickTimer / sim.tickDuration * 100));
    hudCycleFill.style.width = `${cyclePct.toFixed(1)}%`;
    btnPause.textContent = sim.paused ? "RESUME" : "PAUSE";
    const tools = ["chaperone", "barrier", "thermal", "purge"];
    for (const id of tools) {
      const btn = toolButtons[id];
      const cost = TOOL_CONFIG[id].cost;
      btn.classList.toggle("active", snap.selectedTool === id);
      const unavailable = snap.energy < cost || id === "thermal" && sim.thermalCooldown > 0 || id === "purge" && sim.purgeCharges <= 0;
      btn.classList.toggle("disabled", unavailable);
    }
    cdThermal.textContent = sim.thermalCooldown > 0 ? `${Math.ceil(sim.thermalCooldown)}s` : "READY";
    chargesPurge.textContent = `x${sim.purgeCharges}`;
    const cfg = TOOL_CONFIG[snap.selectedTool];
    hudTip.textContent = isCoarsePointer ? cfg.tipTouch : cfg.tipDesktop;
  }
  var viewW = window.innerWidth;
  var viewH = window.innerHeight;
  function handleResize() {
    viewW = window.innerWidth;
    viewH = window.innerHeight;
    renderer.resize(viewW, viewH);
  }
  window.addEventListener("resize", handleResize);
  handleResize();
  canvas.addEventListener("pointermove", (e) => {
    const cell = renderer.screenToCell(e.clientX, e.clientY);
    if (cell) {
      sim.hoverRow = cell.row;
      sim.hoverCol = cell.col;
      sim.pointerOnGrid = true;
    } else {
      sim.pointerOnGrid = false;
    }
  });
  canvas.addEventListener("pointerleave", () => {
    sim.pointerOnGrid = false;
  });
  canvas.addEventListener("pointerdown", (e) => {
    unlockAndStartAudio();
    if (sim.screen !== "playing") return;
    const cell = renderer.screenToCell(e.clientX, e.clientY);
    if (cell) {
      sim.hoverRow = cell.row;
      sim.hoverCol = cell.col;
      sim.pointerOnGrid = true;
      sim.actAt(cell.row, cell.col);
      if (isCoarsePointer && navigator.vibrate) {
        navigator.vibrate(12);
      }
    }
  });
  Object.keys(toolButtons).forEach((id) => {
    toolButtons[id].addEventListener("click", () => {
      unlockAndStartAudio();
      sim.selectTool(id);
    });
  });
  btnStart.addEventListener("click", () => {
    unlockAndStartAudio();
    sim.startNewGame();
  });
  btnRetry.addEventListener("click", () => {
    unlockAndStartAudio();
    sim.startNewGame();
  });
  btnPause.addEventListener("click", () => {
    unlockAndStartAudio();
    if (sim.screen === "playing") {
      sim.paused = !sim.paused;
      playCue("click");
      syncHud();
    }
  });
  btnMute.addEventListener("click", () => {
    unlockAndStartAudio();
    audio.toggleMute();
    if (!audio.isMuted() && !bgmStarted && audioLoaded) {
      bgmStarted = true;
      audio.playBgm("bgm", { loop: true, fadeMs: 300 });
    }
    updateMuteButton();
  });
  btnRestart.addEventListener("click", () => {
    unlockAndStartAudio();
    sim.startNewGame();
  });
  window.addEventListener("keydown", (e) => {
    unlockAndStartAudio();
    if (sim.screen === "title" && (e.code === "Enter" || e.code === "Space")) {
      e.preventDefault();
      sim.startNewGame();
      return;
    }
    if (sim.screen === "gameover" && (e.code === "Enter" || e.code === "KeyR")) {
      e.preventDefault();
      sim.startNewGame();
      return;
    }
    if (sim.screen !== "playing") return;
    if (e.code === "Digit1") sim.selectTool("chaperone");
    else if (e.code === "Digit2") sim.selectTool("barrier");
    else if (e.code === "Digit3") sim.selectTool("thermal");
    else if (e.code === "Digit4") sim.selectTool("purge");
    else if (e.code === "Space") {
      e.preventDefault();
      sim.triggerThermalAtBestTarget();
    } else if (e.code === "KeyR") {
      e.preventDefault();
      sim.startNewGame();
    } else if (e.code === "KeyP") {
      sim.paused = !sim.paused;
      syncHud();
    } else if (e.code === "KeyM") {
      audio.toggleMute();
      updateMuteButton();
    } else if (e.code === "ArrowUp" || e.code === "KeyW") {
      sim.pointerOnGrid = true;
      sim.hoverRow = (sim.hoverRow - 1 + GRID_SIZE) % GRID_SIZE;
    } else if (e.code === "ArrowDown" || e.code === "KeyS") {
      sim.pointerOnGrid = true;
      sim.hoverRow = (sim.hoverRow + 1) % GRID_SIZE;
    } else if (e.code === "ArrowLeft" || e.code === "KeyA") {
      sim.pointerOnGrid = true;
      sim.hoverCol = (sim.hoverCol - 1 + GRID_SIZE) % GRID_SIZE;
    } else if (e.code === "ArrowRight" || e.code === "KeyD") {
      sim.pointerOnGrid = true;
      sim.hoverCol = (sim.hoverCol + 1) % GRID_SIZE;
    } else if (e.code === "Enter") {
      sim.pointerOnGrid = true;
      sim.actAt(sim.hoverRow, sim.hoverCol);
    }
  });
  var gpCooldown = 0;
  function pollGamepad(dt) {
    if (gpCooldown > 0) {
      gpCooldown -= dt;
      return;
    }
    const pads = navigator.getGamepads?.();
    if (!pads) return;
    const gp = pads[0];
    if (!gp) return;
    const ax = gp.axes[0] ?? 0;
    const ay = gp.axes[1] ?? 0;
    if (Math.abs(ax) > 0.55 || Math.abs(ay) > 0.55) {
      sim.pointerOnGrid = true;
      if (ax > 0.55) sim.hoverCol = (sim.hoverCol + 1) % GRID_SIZE;
      else if (ax < -0.55) sim.hoverCol = (sim.hoverCol - 1 + GRID_SIZE) % GRID_SIZE;
      if (ay > 0.55) sim.hoverRow = (sim.hoverRow + 1) % GRID_SIZE;
      else if (ay < -0.55) sim.hoverRow = (sim.hoverRow - 1 + GRID_SIZE) % GRID_SIZE;
      gpCooldown = 0.16;
    }
    if (gp.buttons[0]?.pressed) {
      if (sim.screen === "title" || sim.screen === "gameover") sim.startNewGame();
      else sim.actAt(sim.hoverRow, sim.hoverCol);
      gpCooldown = 0.24;
    } else if (gp.buttons[1]?.pressed && sim.screen === "playing") {
      const order = ["chaperone", "barrier", "thermal", "purge"];
      const next = order[(order.indexOf(sim.selectedTool) + 1) % order.length];
      sim.selectTool(next);
      gpCooldown = 0.24;
    } else if (gp.buttons[2]?.pressed && sim.screen === "playing") {
      sim.triggerThermalAtBestTarget();
      gpCooldown = 0.3;
    }
  }
  window.game = {
    state: sim.getSnapshot(),
    sim(seconds) {
      const steps = Math.max(1, Math.round(seconds * 60));
      const dt = seconds / steps;
      for (let i = 0; i < steps; i++) {
        sim.update(dt);
      }
      syncHud();
      renderer.render(sim, viewW, viewH);
    },
    pause() {
      sim.paused = true;
      syncHud();
    },
    resume() {
      sim.paused = false;
      syncHud();
    },
    start() {
      sim.startNewGame();
      renderer.render(sim, viewW, viewH);
    },
    restart() {
      sim.startNewGame();
      renderer.render(sim, viewW, viewH);
    },
    selectTool(tool) {
      sim.selectTool(tool);
    },
    actAt(row, col) {
      const ok = sim.actAt(row, col);
      renderer.render(sim, viewW, viewH);
      return ok;
    }
  };
  updateMuteButton();
  syncHud();
  var lastTs = performance.now();
  var hudAccum = 0;
  function frame(now) {
    const dt = Math.min(0.05, Math.max(0, (now - lastTs) / 1e3));
    lastTs = now;
    pollGamepad(dt);
    sim.update(dt);
    renderer.render(sim, viewW, viewH);
    hudAccum += dt;
    if (hudAccum >= 0.08) {
      hudAccum = 0;
      syncHud();
    }
    requestAnimationFrame(frame);
  }
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => {
      renderer.render(sim, viewW, viewH);
    }).catch(() => {
    });
  }
  requestAnimationFrame(frame);
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybS50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvLnRzIiwgIi4uL3NyYy9jb25zdGFudHMudHMiLCAiLi4vc3JjL3JlbmRlcmVyLnRzIiwgIi4uL3NyYy9zaW11bGF0aW9uLnRzIiwgIi4uL3NyYy9tYWluLnRzIl0sCiAgInNvdXJjZXNDb250ZW50IjogWyIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgUGxhdGZvcm0gc3RvcmFnZSwgYXV0by1zYXZlLCBhbmQgdG91Y2gtZ2FtZXBhZCBoZWxwZXJzIGZvclxuICogUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogV3JhcHMgYHdpbmRvdy5waWxsb3dmb3J0Py5zdG9yYWdlYCAod2l0aCBhIHNhZmUgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2sgZm9yXG4gKiBsb2NhbCBwbGF5dGVzdHMgYW5kIHN0YW5kYWxvbmUgcHJldmlld3MpIGFuZCBgd2luZG93LnBpbGxvd2ZvcnQ/LmdhbWVwYWRgXG4gKiBzbyBnYW1lcyBkbyBub3QgbmVlZCB0byByZS1pbXBsZW1lbnQgcGVyc2lzdGVuY2UgcGx1bWJpbmcgb3IgcmVhZCBTREsgYC5kLnRzYFxuICogZmlsZXMgb24gZXZlcnkgYnVpbGQuXG4gKi9cblxuLyoqIEEgdG91Y2gtZ2FtZXBhZCBidXR0b24gc3BlYyBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IHR5cGUgR2FtZXBhZEJ1dHRvbiA9IHRydWUgfCBzdHJpbmcgfCB7bGFiZWw6IHN0cmluZzsga2V5OiBzdHJpbmd9O1xuXG4vKiogVG91Y2gtZ2FtZXBhZCBjb250cm9sIGxheW91dCBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBHYW1lcGFkQ29udHJvbHMge1xuICBkcGFkPzogdHJ1ZSB8ICdhcnJvd3MnIHwgJ3dhc2QnO1xuICBhPzogR2FtZXBhZEJ1dHRvbjtcbiAgYj86IEdhbWVwYWRCdXR0b247XG4gIHg/OiBHYW1lcGFkQnV0dG9uO1xuICB5PzogR2FtZXBhZEJ1dHRvbjtcbiAgbG9vaz86IChkeDogbnVtYmVyLCBkeTogbnVtYmVyKSA9PiB2b2lkO1xuICB6b29tPzogdHJ1ZTtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHJlZ2lzdGVyQXV0b1NhdmUoKSwgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvc3RvcmFnZS5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXV0b1NhdmVPcHRpb25zIHtcbiAgLyoqIFBlcmlvZGljIHNhdmUgaW50ZXJ2YWwgaW4gbXMgKGRlZmF1bHQgMTAwMDAsIG1pbiAxMDAwOyAwIGRpc2FibGVzKS4gKi9cbiAgaW50ZXJ2YWxNcz86IG51bWJlcjtcbiAgLyoqIFdoZW4gc2V0LCBwZXJzaXN0cyB0aGUgY2FsbGJhY2sncyByZXR1cm4gdmFsdWUgdW5kZXIgdGhpcyBzaW5nbGUga2V5LiAqL1xuICBrZXk/OiBzdHJpbmc7XG59XG5cbi8qKiBDYWxsYmFjayBwYXNzZWQgdG8gcmVnaXN0ZXJBdXRvU2F2ZSgpLiAqL1xuZXhwb3J0IHR5cGUgQXV0b1NhdmVDYWxsYmFjayA9IChcbiAgcmVhc29uOiBzdHJpbmcsXG4pID0+XG4gIHwgUmVjb3JkPHN0cmluZywgdW5rbm93bj5cbiAgfCB1bmtub3duXG4gIHwgdm9pZFxuICB8IFByb21pc2U8UmVjb3JkPHN0cmluZywgdW5rbm93bj4gfCB1bmtub3duIHwgdm9pZD47XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0U3RvcmFnZSB7XG4gIGdldDxUID0gdW5rbm93bj4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZT86IFQpOiBQcm9taXNlPFQgfCBudWxsPjtcbiAgc2V0PFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD47XG4gIGRlbGV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD47XG4gIG9uQXV0b1NhdmUoY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssIG9wdGlvbnM/OiBBdXRvU2F2ZU9wdGlvbnMpOiAoKSA9PiB2b2lkO1xufVxuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydEdsb2JhbCB7XG4gIHN0b3JhZ2U/OiBQaWxsb3dmb3J0U3RvcmFnZTtcbiAgZ2FtZXBhZD86IHtcbiAgICBzZXRDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQ7XG4gIH07XG59XG5cbi8qKlxuICogTWF4IHRpbWUgKG1zKSB0byB3YWl0IGZvciB0aGUgcGFyZW50LWZyYW1lIHN0b3JhZ2UgYnJpZGdlIGJlZm9yZSBmYWxsaW5nIGJhY2tcbiAqIHRvIGBsb2NhbFN0b3JhZ2VgLiBQcmV2ZW50cyAxNXMgZnJlZXplcyB3aGVuIGEgZ2FtZSBpcyBlbWJlZGRlZCBpbiBhbiBpZnJhbWVcbiAqIHdpdGhvdXQgUGlsbG93Zm9ydCdzIHN0b3JhZ2UgaG9zdCAoZS5nLiBaaXBsaW5lIFN4UyBvciBDcm93ZFBpeCkuXG4gKi9cbmNvbnN0IEhPU1RfU1RPUkFHRV9USU1FT1VUX01TID0gMjAwMDtcblxuLyoqIFN0b3JhZ2UgaW5zdGFuY2VzIHRoYXQgdGltZWQgb3V0IHdpdGggbm8gaG9zdCByZXNwb25kZXIgKGNpcmN1aXQgYnJlYWtlcikuICovXG5jb25zdCB0aW1lZE91dFN0b3JhZ2VzID0gbmV3IFdlYWtTZXQ8UGlsbG93Zm9ydFN0b3JhZ2U+KCk7XG5cbmZ1bmN0aW9uIGdldFBpbGxvd2ZvcnQoKTogUGlsbG93Zm9ydEdsb2JhbCB8IHVuZGVmaW5lZCB7XG4gIHJldHVybiAoZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9KS5waWxsb3dmb3J0O1xufVxuXG5mdW5jdGlvbiBjYWxsSG9zdFN0b3JhZ2U8VD4oXG4gIHN0b3JhZ2U6IFBpbGxvd2ZvcnRTdG9yYWdlLFxuICBmbjogKCkgPT4gUHJvbWlzZTxUPixcbik6IFByb21pc2U8VD4ge1xuICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gUHJvbWlzZS5yZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICB9XG4gIHJldHVybiBuZXcgUHJvbWlzZTxUPigocmVzb2x2ZSwgcmVqZWN0KSA9PiB7XG4gICAgbGV0IHNldHRsZWQgPSBmYWxzZTtcbiAgICBjb25zdCB0aW1lciA9IHNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgaWYgKHNldHRsZWQpIHJldHVybjtcbiAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgdGltZWRPdXRTdG9yYWdlcy5hZGQoc3RvcmFnZSk7XG4gICAgICBjb25zb2xlLndhcm4oXG4gICAgICAgICdbd2ViLWtpdF0gaG9zdCBzdG9yYWdlIHRpbWVkIG91dDsgZmFsbGluZyBiYWNrIHRvIGxvY2FsU3RvcmFnZSBmb3IgdGhpcyBzZXNzaW9uLicsXG4gICAgICApO1xuICAgICAgcmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgICB9LCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyk7XG5cbiAgICBQcm9taXNlLnJlc29sdmUoKVxuICAgICAgLnRoZW4oZm4pXG4gICAgICAudGhlbihcbiAgICAgICAgKHZhbHVlKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVzb2x2ZSh2YWx1ZSk7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgICAoZXJyKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVqZWN0KGVycik7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgKTtcbiAgfSk7XG59XG5cbmZ1bmN0aW9uIHJlYWRMb2NhbFN0b3JhZ2U8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFQge1xuICB0cnkge1xuICAgIGNvbnN0IHJhdyA9IGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5nZXRJdGVtKGtleSk7XG4gICAgaWYgKHJhdyA9PT0gbnVsbCB8fCByYXcgPT09IHVuZGVmaW5lZCkgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgICByZXR1cm4gSlNPTi5wYXJzZShyYXcpIGFzIFQ7XG4gIH0gY2F0Y2gge1xuICAgIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gIH1cbn1cblxuZnVuY3Rpb24gd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5OiBzdHJpbmcsIHZhbHVlOiB1bmtub3duKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgaWYgKHZhbHVlID09PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGNvbnN0IHNlcmlhbGl6ZWQgPSBKU09OLnN0cmluZ2lmeSh2YWx1ZSk7XG4gICAgaWYgKHNlcmlhbGl6ZWQgIT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnNldEl0ZW0oa2V5LCBzZXJpYWxpemVkKTtcbiAgICB9XG4gIH0gY2F0Y2gge1xuICAgIC8vIE9wYXF1ZSBibG9iOiBpZnJhbWVzIGFuZCBxdW90YSBlcnJvcnMgdGhyb3c7IGlnbm9yZSBzYWZlbHkuXG4gIH1cbn1cblxuLyoqXG4gKiBSZWFkcyBwZXJzaXN0ZWQgSlNPTiBmb3IgYGtleWAsIGZhbGxpbmcgYmFjayB0byBgbG9jYWxTdG9yYWdlYCBhbmQgdGhlblxuICogYGRlZmF1bHRWYWx1ZWAgd2hlbiBtaXNzaW5nIG9yIHVucmVhZGFibGUuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBsb2FkU3RhdGU8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZ2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IHZhbHVlID0gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+XG4gICAgICAgIHN0b3JhZ2UuZ2V0PFQ+KGtleSwgZGVmYXVsdFZhbHVlKSxcbiAgICAgICk7XG4gICAgICByZXR1cm4gdmFsdWUgPT09IG51bGwgfHwgdmFsdWUgPT09IHVuZGVmaW5lZCA/IGRlZmF1bHRWYWx1ZSA6IHZhbHVlO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgcmV0dXJuIHJlYWRMb2NhbFN0b3JhZ2Uoa2V5LCBkZWZhdWx0VmFsdWUpO1xufVxuXG4vKipcbiAqIFBlcnNpc3RzIEpTT04tc2VyaWFsaXphYmxlIGB2YWx1ZWAgdW5kZXIgYGtleWAgdmlhIHBsYXRmb3JtIHN0b3JhZ2UsIGZhbGxpbmdcbiAqIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAuIE5ldmVyIHRocm93cyBvbiBzdG9yYWdlIHVuYXZhaWxhYmlsaXR5LlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gc2F2ZVN0YXRlPFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uc2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIHJldHVybiBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5zZXQoa2V5LCB2YWx1ZSkpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5LCB2YWx1ZSk7XG4gIHJldHVybiB2YWx1ZTtcbn1cblxuLyoqIERlbGV0ZXMgYGtleWAgZnJvbSBwbGF0Zm9ybSBzdG9yYWdlIChvciBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjaykuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gZGVsZXRlU3RhdGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmRlbGV0ZSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5kZWxldGUoa2V5KSk7XG4gICAgICByZXR1cm47XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB0cnkge1xuICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpbiBvcGFxdWUgaWZyYW1lcy5cbiAgfVxufVxuXG5mdW5jdGlvbiBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiB2b2lkIHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIHdyaXRlTG9jYWxTdG9yYWdlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBmb3IgKGNvbnN0IFtrLCB2XSBvZiBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KSkge1xuICAgICAgaWYgKHYgIT09IHVuZGVmaW5lZCkgd3JpdGVMb2NhbFN0b3JhZ2Uoaywgdik7XG4gICAgfVxuICB9XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogUHJvbWlzZTx2b2lkPiB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICBhd2FpdCBzYXZlU3RhdGUob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPilcbiAgICAgICAgLmZpbHRlcigoWywgdl0pID0+IHYgIT09IHVuZGVmaW5lZClcbiAgICAgICAgLm1hcCgoW2ssIHZdKSA9PiBzYXZlU3RhdGUoaywgdikpLFxuICAgICk7XG4gIH1cbn1cblxuLyoqXG4gKiBSZWdpc3RlcnMgYW4gYXV0by1zYXZlIGNhbGxiYWNrIHVzaW5nIGBwaWxsb3dmb3J0LnN0b3JhZ2Uub25BdXRvU2F2ZWAgd2hlblxuICogYXZhaWxhYmxlLCBvciBmYWxscyBiYWNrIHRvIGB2aXNpYmlsaXR5Y2hhbmdlYCwgYHBhZ2VoaWRlYCwgYW5kIGEgcGVyaW9kaWNcbiAqIHRpbWVyIHdyaXRpbmcgdGhyb3VnaCBgc2F2ZVN0YXRlYC4gUmV0dXJucyBgdW5zdWJzY3JpYmUoKWAuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiByZWdpc3RlckF1dG9TYXZlKFxuICBjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjayxcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zID0ge30sXG4pOiAoKSA9PiB2b2lkIHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/Lm9uQXV0b1NhdmUgJiYgIXRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIHN0b3JhZ2Uub25BdXRvU2F2ZShhc3luYyAocmVhc29uKSA9PiB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgICAgIHJldHVybiB1bmRlZmluZWQ7XG4gICAgICB9XG4gICAgICAvLyBNaXJyb3IgdG8gbG9jYWxTdG9yYWdlIChjYXVnaHQgbm8tb3AgaW4gcmVhbCBQaWxsb3dmb3J0IGdhbWUgaWZyYW1lcylcbiAgICAgIC8vIHNvIGhvc3RsZXNzIGlmcmFtZXMgc3RpbGwgcGVyc2lzdCBpZiBubyBlYXJsaWVyIHJlYWQgdGltZWQgb3V0LCB3aGlsZVxuICAgICAgLy8gcmV0dXJuaW5nIGBkYXRhYCBwcmVzZXJ2ZXMgc3RvcmFnZS5qcydzIHNldEJhdGNoICsgZmx1c2hJbW1lZGlhdGUuXG4gICAgICBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKGRhdGEsIG9wdGlvbnMpO1xuICAgICAgcmV0dXJuIGRhdGE7XG4gICAgfSwgb3B0aW9ucyk7XG4gIH1cblxuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgY29uc3QgcnVuID0gYXN5bmMgKHJlYXNvbjogc3RyaW5nKSA9PiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgIH0gY2F0Y2ggKGVycm9yKSB7XG4gICAgICBjb25zb2xlLmVycm9yKCdbd2ViLWtpdF0gYXV0by1zYXZlOicsIGVycm9yKTtcbiAgICB9XG4gIH07XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IGxpc3RlbmVyT3B0cyA9IHtzaWduYWw6IGFib3J0LnNpZ25hbH07XG4gIGNvbnN0IGRvYyA9IChnbG9iYWxUaGlzIGFzIHtkb2N1bWVudD86IERvY3VtZW50fSkuZG9jdW1lbnQ7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGRvYz8uYWRkRXZlbnRMaXN0ZW5lcihcbiAgICAndmlzaWJpbGl0eWNoYW5nZScsXG4gICAgKCkgPT4ge1xuICAgICAgaWYgKGRvYz8udmlzaWJpbGl0eVN0YXRlID09PSAnaGlkZGVuJykgdm9pZCBydW4oJ3Zpc2liaWxpdHljaGFuZ2UnKTtcbiAgICB9LFxuICAgIGxpc3RlbmVyT3B0cyxcbiAgKTtcbiAgd2luPy5hZGRFdmVudExpc3RlbmVyKCdwYWdlaGlkZScsICgpID0+IHZvaWQgcnVuKCdwYWdlaGlkZScpLCBsaXN0ZW5lck9wdHMpO1xuXG4gIGNvbnN0IHJhd0ludGVydmFsID0gb3B0aW9ucy5pbnRlcnZhbE1zID8/IDEwMDAwO1xuICBsZXQgdGltZXI6IFJldHVyblR5cGU8dHlwZW9mIHNldEludGVydmFsPiB8IG51bGwgPSBudWxsO1xuICBpZiAoTnVtYmVyLmlzRmluaXRlKHJhd0ludGVydmFsKSAmJiByYXdJbnRlcnZhbCA+IDApIHtcbiAgICBjb25zdCBjbGFtcGVkTXMgPSBNYXRoLm1heCgxMDAwLCByYXdJbnRlcnZhbCk7XG4gICAgdGltZXIgPSBzZXRJbnRlcnZhbCgoKSA9PiB2b2lkIHJ1bignaW50ZXJ2YWwnKSwgY2xhbXBlZE1zKTtcbiAgfVxuXG4gIHJldHVybiAoKSA9PiB7XG4gICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgIGFib3J0LmFib3J0KCk7XG4gICAgaWYgKHRpbWVyICE9PSBudWxsKSBjbGVhckludGVydmFsKHRpbWVyKTtcbiAgfTtcbn1cblxuLyoqXG4gKiBTaG93cyBvciB1cGRhdGVzIHRvdWNoIGNvbnRyb2xzIG9uIHBob25lcywgb3IgaGlkZXMgdGhlbSB3aGVuIGBudWxsYC5cbiAqIFNhZmUgbm8tb3Agd2hlbiB0aGUgdG91Y2gtZ2FtZXBhZCBzY3JpcHQgaXMgbm90IGxvYWRlZC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHNldFRvdWNoQ29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICAoXG4gICAgICBnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH1cbiAgICApLnBpbGxvd2ZvcnQ/LmdhbWVwYWQ/LnNldENvbnRyb2xzKGNvbnRyb2xzKTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGlmIHRvdWNoLWdhbWVwYWQgaG9zdCBzY3JpcHQgaXMgdW5hdmFpbGFibGUuXG4gIH1cbn1cbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgRW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBwbHVtYmluZyBmb3IgUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogSGFuZGxlcyBmaXJzdC1nZXN0dXJlIEF1ZGlvQ29udGV4dCB1bmxvY2ssIGlmcmFtZS1zYWZlIGBmZXRjaChzdHJpbmcpYCBhdWRpb1xuICogbG9hZGluZywgbG9vcGluZyBCR00gd2l0aCBjcm9zc2ZhZGUvc3RvcCwgcmF0ZS1saW1pdGVkIG9uZS1zaG90IFNGWCwgdm9sdW1lXG4gKiBidXNlcywgYW5kIG9wdGlvbmFsIG11dGUgcGVyc2lzdGVuY2UuIENvbnRhaW5zIG5vIHByZXNldCBzb3VuZHM7IGV4cG9zZXNcbiAqIGBjb250ZXh0YCBhbmQgYHNmeEdhaW5gL2BiZ21HYWluYCBzbyBnYW1lcyB3aXRoIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzIGNhblxuICogY29ubmVjdCBpbnRvIHRoZSBzYW1lIHVubG9ja2VkLCBtdXRlLWF3YXJlIGJ1cy5cbiAqL1xuXG5pbXBvcnQge2xvYWRTdGF0ZSwgc2F2ZVN0YXRlfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcblxuLyoqIE9wdGlvbnMgZm9yIGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvT3B0aW9ucyB7XG4gIC8qKiBJbml0aWFsIEJHTSBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC41LiAqL1xuICBiZ21Wb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIFNGWCBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC44LiAqL1xuICBzZnhWb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIG11dGUgc3RhdGUgKG92ZXJyaWRkZW4gaWYgYG11dGVTdG9yYWdlS2V5YCBoYXMgYSBzYXZlZCB2YWx1ZSkuICovXG4gIG11dGVkPzogYm9vbGVhbjtcbiAgLyoqIFdoZW4gc2V0LCBsb2FkcyBhbmQgcGVyc2lzdHMgdGhlIG11dGUgYm9vbGVhbiB1bmRlciB0aGlzIHN0b3JhZ2Uga2V5LiAqL1xuICBtdXRlU3RvcmFnZUtleT86IHN0cmluZztcbiAgLyoqIERlZmF1bHQgbWluaW11bSBtcyBiZXR3ZWVuIGlkZW50aWNhbCBTRlggcGxheXMuIERlZmF1bHQgNDAuICovXG4gIGRlZmF1bHRTZnhNaW5HYXBNcz86IG51bWJlcjtcbiAgLyoqIFRlc3QgaG9vayBmb3Igc3VwcGx5aW5nIGEgZmFrZSBBdWRpb0NvbnRleHQuICovXG4gIGNyZWF0ZUNvbnRleHQ/OiAoKSA9PiBBdWRpb0NvbnRleHQ7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHRoZSBtb25vdG9uaWMgY2xvY2sgKG1zKS4gRGVmYXVsdHMgdG8gYHBlcmZvcm1hbmNlLm5vd2AuICovXG4gIG5vdz86ICgpID0+IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlCZ20oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQmdtUGxheU9wdGlvbnMge1xuICBsb29wPzogYm9vbGVhbjtcbiAgLyoqIFBlci10cmFjayBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIE9wdGlvbmFsIGZhZGUtaW4vb3V0IGR1cmF0aW9uIGluIG1zLiBEZWZhdWx0IDAuICovXG4gIGZhZGVNcz86IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlTZngoKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgU2Z4UGxheU9wdGlvbnMge1xuICAvKiogUGVyLXBsYXkgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBCYXNlIHBsYXliYWNrIHJhdGUuIERlZmF1bHQgMS4gKi9cbiAgcmF0ZT86IG51bWJlcjtcbiAgLyoqIFJhbmRvbSBcdTAwQjEgcGxheWJhY2sgcmF0ZSBzcHJlYWQgKGUuZy4gMC4wOCBcdTIxOTIgW3JhdGUtMC4wOCwgcmF0ZSswLjA4XSkuICovXG4gIGppdHRlcj86IG51bWJlcjtcbiAgLyoqIE1pbmltdW0gbXMgYmV0d2VlbiBwbGF5cyBvZiB0aGUgc2FtZSBrZXkuIERlZmF1bHRzIHRvIGBkZWZhdWx0U2Z4TWluR2FwTXNgLiAqL1xuICBtaW5HYXBNcz86IG51bWJlcjtcbn1cblxuLyoqIEhhbmRsZSByZXR1cm5lZCBieSBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb01hbmFnZXIge1xuICAvKiogVW5sb2NrZWQgQXVkaW9Db250ZXh0IChudWxsIGJlZm9yZSBmaXJzdCB1bmxvY2sgb3Igd2hlbiB1bnN1cHBvcnRlZCkuICovXG4gIHJlYWRvbmx5IGNvbnRleHQ6IEF1ZGlvQ29udGV4dCB8IG51bGw7XG4gIC8qKiBCR00gZ2FpbiBidXMgZm9yIGN1c3RvbSByb3V0aW5nLiAqL1xuICByZWFkb25seSBiZ21HYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBTRlggZ2FpbiBidXMgZm9yIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzLiAqL1xuICByZWFkb25seSBzZnhHYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBMYXppbHkgY3JlYXRlcyBhbmQgcmVzdW1lcyB0aGUgQXVkaW9Db250ZXh0OyBzYWZlIHRvIGNhbGwgcmVwZWF0ZWRseS4gKi9cbiAgdW5sb2NrKCk6IFByb21pc2U8dm9pZD47XG4gIC8qKiBQcmVsb2FkcyBuYW1lZCBhdWRpbyBVUkxzIGluIHBhcmFsbGVsOyBuZXZlciByZWplY3RzIG9uIG1pc3NpbmcgZmlsZXMuICovXG4gIGxvYWQoXG4gICAgdHJhY2tzOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmcgfCBVUkw+LFxuICApOiBQcm9taXNlPHtsb2FkZWQ6IHN0cmluZ1tdOyBmYWlsZWQ6IHN0cmluZ1tdfT47XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGxvb3BpbmcgQkdNLiAqL1xuICBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBCZ21QbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhY3RpdmUgQkdNICh3aXRoIG9wdGlvbmFsIGZhZGUtb3V0IGluIG1zKS4gKi9cbiAgc3RvcEJnbShmYWRlTXM/OiBudW1iZXIpOiB2b2lkO1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBhIG9uZS1zaG90IFNGWC4gKi9cbiAgcGxheVNmeChrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogU2Z4UGxheU9wdGlvbnMpOiB2b2lkO1xuICBzZXRNdXRlZChtdXRlZDogYm9vbGVhbik6IHZvaWQ7XG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbjtcbiAgaXNNdXRlZCgpOiBib29sZWFuO1xuICBzZXRCZ21Wb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICBzZXRTZnhWb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICAvKiogU3RvcHMgYXVkaW8sIHJlbW92ZXMgZ2VzdHVyZSBsaXN0ZW5lcnMsIGFuZCBjbG9zZXMgdGhlIEF1ZGlvQ29udGV4dC4gKi9cbiAgZGlzcG9zZSgpOiB2b2lkO1xufVxuXG5mdW5jdGlvbiBjbGFtcDAxKHY6IG51bWJlcik6IG51bWJlciB7XG4gIHJldHVybiBOdW1iZXIuaXNGaW5pdGUodikgPyBNYXRoLm1pbigxLCBNYXRoLm1heCgwLCB2KSkgOiAwO1xufVxuXG5hc3luYyBmdW5jdGlvbiByZWFkU2F2ZWRNdXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTxib29sZWFuIHwgbnVsbD4ge1xuICBjb25zdCB2YWwgPSBhd2FpdCBsb2FkU3RhdGU8Ym9vbGVhbiB8IG51bGw+KGtleSwgbnVsbCk7XG4gIHJldHVybiB0eXBlb2YgdmFsID09PSAnYm9vbGVhbicgPyB2YWwgOiBudWxsO1xufVxuXG5mdW5jdGlvbiB3cml0ZVNhdmVkTXV0ZShrZXk6IHN0cmluZywgbXV0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgdm9pZCBzYXZlU3RhdGUoa2V5LCBtdXRlZCk7XG59XG5cbi8qKiBDcmVhdGVzIGFuIGVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gbWFuYWdlciB3aXRoIGF1dG9tYXRpYyBnZXN0dXJlIHVubG9jay4gKi9cbmV4cG9ydCBmdW5jdGlvbiBjcmVhdGVBdWRpbyhvcHRpb25zOiBBdWRpb09wdGlvbnMgPSB7fSk6IEF1ZGlvTWFuYWdlciB7XG4gIGxldCBiZ21Wb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuYmdtVm9sdW1lID8/IDAuNSk7XG4gIGxldCBzZnhWb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuc2Z4Vm9sdW1lID8/IDAuOCk7XG4gIGxldCBtdXRlZCA9IEJvb2xlYW4ob3B0aW9ucy5tdXRlZCA/PyBmYWxzZSk7XG4gIGNvbnN0IG11dGVTdG9yYWdlS2V5ID0gb3B0aW9ucy5tdXRlU3RvcmFnZUtleTtcbiAgY29uc3QgZGVmYXVsdFNmeE1pbkdhcE1zID0gTWF0aC5tYXgoMCwgb3B0aW9ucy5kZWZhdWx0U2Z4TWluR2FwTXMgPz8gNDApO1xuICBjb25zdCBub3cgPSBvcHRpb25zLm5vdyA/PyAoKCkgPT4gcGVyZm9ybWFuY2Uubm93KCkpO1xuXG4gIGxldCBjdHg6IEF1ZGlvQ29udGV4dCB8IG51bGwgPSBudWxsO1xuICBsZXQgbWFzdGVyR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBzZnhHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgbGV0IG11dGVFeHBsaWNpdGx5U2V0ID0gZmFsc2U7XG5cbiAgY29uc3QgcmF3Qnl0ZXMgPSBuZXcgTWFwPHN0cmluZywgQXJyYXlCdWZmZXI+KCk7XG4gIGNvbnN0IGRlY29kZWQgPSBuZXcgTWFwPHN0cmluZywgQXVkaW9CdWZmZXI+KCk7XG4gIGNvbnN0IHBlbmRpbmdMb2FkcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPHZvaWQ+PigpO1xuICBjb25zdCByZWdpc3RlcmVkS2V5cyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICBjb25zdCBwZW5kaW5nRGVjb2RlcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4+KCk7XG4gIGNvbnN0IGxhc3RTZnhBdCA9IG5ldyBNYXA8c3RyaW5nLCBudW1iZXI+KCk7XG5cbiAgbGV0IGN1cnJlbnRCZ206IHtcbiAgICBrZXk6IHN0cmluZztcbiAgICBzb3VyY2U6IEF1ZGlvQnVmZmVyU291cmNlTm9kZTtcbiAgICBnYWluOiBHYWluTm9kZTtcbiAgfSB8IG51bGwgPSBudWxsO1xuICBsZXQgcGVuZGluZ0JnbToge2tleTogc3RyaW5nOyBvcHRzOiBCZ21QbGF5T3B0aW9uc30gfCBudWxsID0gbnVsbDtcbiAgbGV0IGxvYWRpbmdCZ21LZXk6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2VuZXJhdGlvbiA9IDA7XG5cbiAgaWYgKG11dGVTdG9yYWdlS2V5KSB7XG4gICAgdm9pZCByZWFkU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5KS50aGVuKChzYXZlZCkgPT4ge1xuICAgICAgaWYgKCFkaXNwb3NlZCAmJiAhbXV0ZUV4cGxpY2l0bHlTZXQgJiYgc2F2ZWQgIT09IG51bGwpIHtcbiAgICAgICAgbXV0ZWQgPSBzYXZlZDtcbiAgICAgICAgc3luY0dhaW5zKCk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBzeW5jR2FpbnMoKTogdm9pZCB7XG4gICAgaWYgKG1hc3RlckdhaW4pIG1hc3RlckdhaW4uZ2Fpbi52YWx1ZSA9IG11dGVkID8gMCA6IDE7XG4gICAgaWYgKGJnbUdhaW4pIGJnbUdhaW4uZ2Fpbi52YWx1ZSA9IGJnbVZvbHVtZTtcbiAgICBpZiAoc2Z4R2Fpbikgc2Z4R2Fpbi5nYWluLnZhbHVlID0gc2Z4Vm9sdW1lO1xuICB9XG5cbiAgZnVuY3Rpb24gZW5zdXJlQ29udGV4dCgpOiBBdWRpb0NvbnRleHQgfCBudWxsIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGlmIChjdHgpIHJldHVybiBjdHg7XG4gICAgY29uc3QgY3RvciA9XG4gICAgICBvcHRpb25zLmNyZWF0ZUNvbnRleHQgPz9cbiAgICAgICgoKSA9PiB7XG4gICAgICAgIGNvbnN0IEF1ZGlvQ3R4ID1cbiAgICAgICAgICBnbG9iYWxUaGlzLkF1ZGlvQ29udGV4dCA/P1xuICAgICAgICAgIChnbG9iYWxUaGlzIGFzIHt3ZWJraXRBdWRpb0NvbnRleHQ/OiB0eXBlb2YgQXVkaW9Db250ZXh0fSlcbiAgICAgICAgICAgIC53ZWJraXRBdWRpb0NvbnRleHQ7XG4gICAgICAgIGlmICghQXVkaW9DdHgpIHRocm93IG5ldyBFcnJvcignQXVkaW9Db250ZXh0IHVuYXZhaWxhYmxlJyk7XG4gICAgICAgIHJldHVybiBuZXcgQXVkaW9DdHgoKTtcbiAgICAgIH0pO1xuICAgIHRyeSB7XG4gICAgICBjdHggPSBjdG9yKCk7XG4gICAgICBtYXN0ZXJHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgc2Z4R2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBzZnhHYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBtYXN0ZXJHYWluLmNvbm5lY3QoY3R4LmRlc3RpbmF0aW9uKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9IGNhdGNoIHtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiBmZXRjaEJ5dGVzKHVybDogc3RyaW5nIHwgVVJMKTogUHJvbWlzZTxBcnJheUJ1ZmZlciB8IG51bGw+IHtcbiAgICB0cnkge1xuICAgICAgLy8gUGxhaW4gc3RyaW5nIGZldGNoKCkgd29ya3MgaW5zaWRlIHRoZSBibG9iOiBwcmV2aWV3IGlmcmFtZSBicmlkZ2UuXG4gICAgICBjb25zdCByZXMgPSBhd2FpdCBmZXRjaChTdHJpbmcodXJsKSk7XG4gICAgICBpZiAoIXJlcy5vaykgcmV0dXJuIG51bGw7XG4gICAgICByZXR1cm4gYXdhaXQgcmVzLmFycmF5QnVmZmVyKCk7XG4gICAgfSBjYXRjaCB7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiByZXNvbHZlQnVmZmVyKGtleU9yVXJsOiBzdHJpbmcpOiBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgY29uc3QgY2FjaGVkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChjYWNoZWQpIHJldHVybiBjYWNoZWQ7XG4gICAgY29uc3QgaW5mbGlnaHQgPSBwZW5kaW5nRGVjb2Rlcy5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChpbmZsaWdodCkgcmV0dXJuIGluZmxpZ2h0O1xuXG4gICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICB0cnkge1xuICAgICAgICBjb25zdCBwZW5kaW5nTG9hZCA9IHBlbmRpbmdMb2Fkcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAocGVuZGluZ0xvYWQpIHtcbiAgICAgICAgICBhd2FpdCBwZW5kaW5nTG9hZDtcbiAgICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGFmdGVyTG9hZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoYWZ0ZXJMb2FkKSByZXR1cm4gYWZ0ZXJMb2FkO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm4gbnVsbDtcbiAgICAgICAgbGV0IGJ5dGVzID0gcmF3Qnl0ZXMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKCFieXRlcykge1xuICAgICAgICAgIGlmIChyZWdpc3RlcmVkS2V5cy5oYXMoa2V5T3JVcmwpKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBmZXRjaGVkID0gYXdhaXQgZmV0Y2hCeXRlcyhrZXlPclVybCk7XG4gICAgICAgICAgaWYgKCFmZXRjaGVkIHx8IGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBieXRlcyA9IGZldGNoZWQ7XG4gICAgICAgIH1cbiAgICAgICAgLy8gU2xpY2Ugc28gZGVjb2RlQXVkaW9EYXRhIGRldGFjaGluZyB0aGUgYnVmZmVyIGRvZXMgbm90IGNvcnJ1cHQgY2FjaGUuXG4gICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGF1ZGlvQ3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIGRlY29kZWQuc2V0KGtleU9yVXJsLCBidWYpO1xuICAgICAgICByZXR1cm4gYnVmO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIHJldHVybiBudWxsO1xuICAgICAgfSBmaW5hbGx5IHtcbiAgICAgICAgcGVuZGluZ0RlY29kZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgIH1cbiAgICB9KSgpO1xuICAgIHBlbmRpbmdEZWNvZGVzLnNldChrZXlPclVybCwgdGFzayk7XG4gICAgcmV0dXJuIHRhc2s7XG4gIH1cblxuICBmdW5jdGlvbiBzdG9wQmdtKGZhZGVNcyA9IDApOiB2b2lkIHtcbiAgICBiZ21HZW5lcmF0aW9uKys7XG4gICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgaWYgKCFjdXJyZW50QmdtKSByZXR1cm47XG4gICAgY29uc3QgYWN0aXZlID0gY3VycmVudEJnbTtcbiAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICB0cnkge1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgY3R4ICYmIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5jYW5jZWxTY2hlZHVsZWRWYWx1ZXM/Lih0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKGFjdGl2ZS5nYWluLmdhaW4udmFsdWUsIHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCgpO1xuICAgICAgfVxuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gU291cmNlIG1heSBhbHJlYWR5IGhhdmUgZW5kZWQuXG4gICAgfVxuICB9XG5cbiAgZnVuY3Rpb24gc3RhcnRCZ21Ob3coa2V5OiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zLCBnZW46IG51bWJlcik6IHZvaWQge1xuICAgIGxvYWRpbmdCZ21LZXkgPSBrZXk7XG4gICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleSkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICBpZiAoZ2VuID09PSBiZ21HZW5lcmF0aW9uICYmIGxvYWRpbmdCZ21LZXkgPT09IGtleSkge1xuICAgICAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICAgIH1cbiAgICAgIGlmIChkaXNwb3NlZCB8fCBnZW4gIT09IGJnbUdlbmVyYXRpb24gfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFiZ21HYWluKSB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmIChjdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICAgIHBlbmRpbmdCZ20gPSB7a2V5LCBvcHRzfTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBjb25zdCB0YXJnZXRWb2wgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgIHNvdXJjZS5sb29wID0gb3B0cy5sb29wID8/IHRydWU7XG4gICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChiZ21HYWluKTtcbiAgICAgIGNvbnN0IGZhZGVNcyA9IE1hdGgubWF4KDAsIG9wdHMuZmFkZU1zID8/IDApO1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKDAsIHQpO1xuICAgICAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUodGFyZ2V0Vm9sLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSB0YXJnZXRWb2w7XG4gICAgICB9XG4gICAgICBzb3VyY2Uub25lbmRlZCA9ICgpID0+IHtcbiAgICAgICAgaWYgKGN1cnJlbnRCZ20/LnNvdXJjZSA9PT0gc291cmNlKSB7XG4gICAgICAgICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgICAgIH1cbiAgICAgIH07XG4gICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIGN1cnJlbnRCZ20gPSB7a2V5LCBzb3VyY2UsIGdhaW59O1xuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucyA9IHt9KTogdm9pZCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgaWYgKGN1cnJlbnRCZ20/LmtleSA9PT0ga2V5T3JVcmwgfHwgbG9hZGluZ0JnbUtleSA9PT0ga2V5T3JVcmwpIHJldHVybjtcbiAgICBzdG9wQmdtKG9wdHMuZmFkZU1zID8/IDApO1xuICAgIGNvbnN0IGdlbiA9ICsrYmdtR2VuZXJhdGlvbjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgcGVuZGluZ0JnbSA9IHtrZXk6IGtleU9yVXJsLCBvcHRzfTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgc3RhcnRCZ21Ob3coa2V5T3JVcmwsIG9wdHMsIGdlbik7XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiB1bmxvY2soKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuO1xuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGF3YWl0IGF1ZGlvQ3R4LnJlc3VtZSgpO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAncnVubmluZycpIHtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBpZiAocGVuZGluZ0JnbSAmJiAhZGlzcG9zZWQpIHtcbiAgICAgICAgY29uc3Qge2tleSwgb3B0c30gPSBwZW5kaW5nQmdtO1xuICAgICAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICAgICAgc3RhcnRCZ21Ob3coa2V5LCBvcHRzLCBiZ21HZW5lcmF0aW9uKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgaWYgKHdpbj8uYWRkRXZlbnRMaXN0ZW5lcikge1xuICAgIGNvbnN0IG9uR2VzdHVyZSA9ICgpID0+IHtcbiAgICAgIHZvaWQgdW5sb2NrKCk7XG4gICAgfTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgfVxuXG4gIHJldHVybiB7XG4gICAgZ2V0IGNvbnRleHQoKSB7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0sXG4gICAgZ2V0IGJnbUdhaW4oKSB7XG4gICAgICByZXR1cm4gYmdtR2FpbjtcbiAgICB9LFxuICAgIGdldCBzZnhHYWluKCkge1xuICAgICAgcmV0dXJuIHNmeEdhaW47XG4gICAgfSxcbiAgICB1bmxvY2ssXG4gICAgYXN5bmMgbG9hZCh0cmFja3MpIHtcbiAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIHtsb2FkZWQ6IFtdLCBmYWlsZWQ6IE9iamVjdC5rZXlzKHRyYWNrcyl9O1xuICAgICAgY29uc3QgbG9hZGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgY29uc3QgZmFpbGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICAgIE9iamVjdC5lbnRyaWVzKHRyYWNrcykubWFwKChba2V5LCB1cmxdKSA9PiB7XG4gICAgICAgICAgcmVnaXN0ZXJlZEtleXMuYWRkKGtleSk7XG4gICAgICAgICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICAgICAgICBjb25zdCBieXRlcyA9IGF3YWl0IGZldGNoQnl0ZXModXJsKTtcbiAgICAgICAgICAgIGlmICghYnl0ZXMgfHwgZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgaWYgKGN0eCkge1xuICAgICAgICAgICAgICB0cnkge1xuICAgICAgICAgICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGN0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICAgICAgICAgIGlmIChkaXNwb3NlZCkge1xuICAgICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgZGVjb2RlZC5zZXQoa2V5LCBidWYpO1xuICAgICAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9IGNhdGNoIHtcbiAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICAgICAgcmF3Qnl0ZXMuc2V0KGtleSwgYnl0ZXMpO1xuICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICB9KSgpO1xuICAgICAgICAgIGNvbnN0IHRyYWNrZWQgPSB0YXNrLmZpbmFsbHkoKCkgPT4ge1xuICAgICAgICAgICAgaWYgKHBlbmRpbmdMb2Fkcy5nZXQoa2V5KSA9PT0gdHJhY2tlZCkge1xuICAgICAgICAgICAgICBwZW5kaW5nTG9hZHMuZGVsZXRlKGtleSk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfSk7XG4gICAgICAgICAgcGVuZGluZ0xvYWRzLnNldChrZXksIHRyYWNrZWQpO1xuICAgICAgICAgIHJldHVybiB0cmFja2VkO1xuICAgICAgICB9KSxcbiAgICAgICk7XG4gICAgICByZXR1cm4ge2xvYWRlZCwgZmFpbGVkfTtcbiAgICB9LFxuICAgIHBsYXlCZ20sXG4gICAgc3RvcEJnbSxcbiAgICBwbGF5U2Z4KGtleU9yVXJsLCBvcHRzID0ge30pIHtcbiAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCkgcmV0dXJuO1xuICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJyB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgY29uc3QgbWluR2FwID0gb3B0cy5taW5HYXBNcyA/PyBkZWZhdWx0U2Z4TWluR2FwTXM7XG4gICAgICBjb25zdCB0ID0gbm93KCk7XG4gICAgICBjb25zdCBwcmV2ID0gbGFzdFNmeEF0LmdldChrZXlPclVybCk7XG4gICAgICBpZiAobWluR2FwID4gMCAmJiBwcmV2ICE9PSB1bmRlZmluZWQgJiYgdCAtIHByZXYgPCBtaW5HYXApIHJldHVybjtcbiAgICAgIGxhc3RTZnhBdC5zZXQoa2V5T3JVcmwsIHQpO1xuXG4gICAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5T3JVcmwpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQgfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICAgIGNvbnN0IGJhc2VSYXRlID0gb3B0cy5yYXRlID8/IDE7XG4gICAgICAgIGNvbnN0IGppdHRlciA9IG9wdHMuaml0dGVyID8/IDA7XG4gICAgICAgIGlmIChzb3VyY2UucGxheWJhY2tSYXRlKSB7XG4gICAgICAgICAgc291cmNlLnBsYXliYWNrUmF0ZS52YWx1ZSA9XG4gICAgICAgICAgICBqaXR0ZXIgPiAwXG4gICAgICAgICAgICAgID8gTWF0aC5tYXgoMC4yNSwgYmFzZVJhdGUgKyAoTWF0aC5yYW5kb20oKSAqIDIgLSAxKSAqIGppdHRlcilcbiAgICAgICAgICAgICAgOiBiYXNlUmF0ZTtcbiAgICAgICAgfVxuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgICAgZ2Fpbi5jb25uZWN0KHNmeEdhaW4pO1xuICAgICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIH0pO1xuICAgIH0sXG4gICAgc2V0TXV0ZWQobmV4dCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSBCb29sZWFuKG5leHQpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgfSxcbiAgICB0b2dnbGVNdXRlKCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSAhbXV0ZWQ7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICAgIHJldHVybiBtdXRlZDtcbiAgICB9LFxuICAgIGlzTXV0ZWQ6ICgpID0+IG11dGVkLFxuICAgIHNldEJnbVZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIGJnbVZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgc2V0U2Z4Vm9sdW1lKHZvbHVtZSkge1xuICAgICAgc2Z4Vm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBkaXNwb3NlKCkge1xuICAgICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgICAgc3RvcEJnbSgpO1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGNvbnN0IHRvQ2xvc2UgPSBjdHg7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgbWFzdGVyR2FpbiA9IG51bGw7XG4gICAgICBiZ21HYWluID0gbnVsbDtcbiAgICAgIHNmeEdhaW4gPSBudWxsO1xuICAgICAgdm9pZCB0b0Nsb3NlPy5jbG9zZT8uKCkuY2F0Y2goKCkgPT4ge30pO1xuICAgIH0sXG4gIH07XG59XG4iLCAiaW1wb3J0IHR5cGUgeyBUb29sSWQgfSBmcm9tICcuL3R5cGVzJztcblxuZXhwb3J0IGNvbnN0IEdSSURfU0laRSA9IDg7XG5cbmV4cG9ydCBjb25zdCBJTklUSUFMX0VORVJHWSA9IDg1O1xuZXhwb3J0IGNvbnN0IE1BWF9FTkVSR1kgPSAxNDA7XG5leHBvcnQgY29uc3QgSU5JVElBTF9QVVJHRV9DSEFSR0VTID0gMjtcblxuZXhwb3J0IGNvbnN0IFNUQUJJTElUWV9GQUlMX1RIUkVTSE9MRCA9IDI1OyAvLyAlIGJlbG93IHdoaWNoIGdyaWQgbG9ja3MgdXBcblxuZXhwb3J0IGNvbnN0IFRPT0xfQ09ORklHOiBSZWNvcmQ8XG4gIFRvb2xJZCxcbiAge1xuICAgIG5hbWU6IHN0cmluZztcbiAgICBjb3N0OiBudW1iZXI7XG4gICAgdGlwRGVza3RvcDogc3RyaW5nO1xuICAgIHRpcFRvdWNoOiBzdHJpbmc7XG4gICAgY29sb3I6IHN0cmluZztcbiAgfVxuPiA9IHtcbiAgY2hhcGVyb25lOiB7XG4gICAgbmFtZTogJ0NoYXBlcm9uZScsXG4gICAgY29zdDogMjUsXG4gICAgdGlwRGVza3RvcDogJ0NoYXBlcm9uZSAoMjUgQVRQKTogU2hpZWxkcyA0IG9ydGhvZ29uYWwgbmVpZ2hib3JzLCBoZWFscyBzdHJlc3NlZCBmb2xkcyAmIHJlZm9sZHMgYWRqYWNlbnQgcHJpb25zLicsXG4gICAgdGlwVG91Y2g6ICdUYXAgYSBub3JtYWwgb3Igc3RyZXNzZWQgdGlsZSB0byBwbGFjZSBhIENoYXBlcm9uZSBzaGllbGQgKCsgaGVhbHMgYWRqYWNlbnQgZm9sZHMpLicsXG4gICAgY29sb3I6ICcjMzRkMzk5JyxcbiAgfSxcbiAgYmFycmllcjoge1xuICAgIG5hbWU6ICdCYXJyaWVyJyxcbiAgICBjb3N0OiAxNSxcbiAgICB0aXBEZXNrdG9wOiAnQmFycmllciAoMTUgQVRQKTogUmlnaWQgb3JpZ2FtaSB3YWxsIHRoYXQgYmxvY2tzIHByaW9uIGNvbnRhZ2lvbiBhbmQgcmFkaWFsIHByZXNzdXJlIHdhdmVzLicsXG4gICAgdGlwVG91Y2g6ICdUYXAgYSBub3JtYWwgb3Igc3RyZXNzZWQgdGlsZSB0byBsb2NrIGEgcXVhcmFudGluZSBCYXJyaWVyLicsXG4gICAgY29sb3I6ICcjY2JkNWUxJyxcbiAgfSxcbiAgdGhlcm1hbDoge1xuICAgIG5hbWU6ICdUaGVybWFsIFB1bHNlJyxcbiAgICBjb3N0OiAzNSxcbiAgICB0aXBEZXNrdG9wOiAnVGhlcm1hbCBQdWxzZSAoMzUgQVRQLCBTcGFjZSk6IFNjYXR0ZXJzIHJpYmJvbnMgaW4gcmFkaXVzIDIuNSwgcmVzZXRzIHN0cmVzc2VkIHRpbGVzICYgc3R1bnMgcHJpb25zLicsXG4gICAgdGlwVG91Y2g6ICdUYXAgYW55d2hlcmUgb24gdGhlIGdyaWQgdG8gdHJpZ2dlciBhIFRoZXJtYWwgUHVsc2UgKHN0dW5zIHByaW9ucyAmIGNhbG1zIHN0cmVzc2VkIHRpbGVzKS4nLFxuICAgIGNvbG9yOiAnI2Y2YWQ1NScsXG4gIH0sXG4gIHB1cmdlOiB7XG4gICAgbmFtZTogJ0dyaWQgUHVyZ2UnLFxuICAgIGNvc3Q6IDYwLFxuICAgIHRpcERlc2t0b3A6ICdFbWVyZ2VuY3kgR3JpZCBQdXJnZSAoNjAgQVRQICsgMSBDaGFyZ2UpOiBWYXBvcml6ZXMgYWxsIGFteWxvaWQgY2x1bXBzICYgcHJpb25zIGluIGEgM1x1MDBENzMgem9uZS4nLFxuICAgIHRpcFRvdWNoOiAnVGFwIGEgY2x1c3RlciB0byB1bmxlYXNoIGEgM1x1MDBENzMgRW1lcmdlbmN5IEdyaWQgUHVyZ2UgKGNsZWFycyBpbmRlc3RydWN0aWJsZSBhbXlsb2lkKS4nLFxuICAgIGNvbG9yOiAnI2Y0M2Y1ZScsXG4gIH0sXG59O1xuXG5leHBvcnQgY29uc3QgVEhFUk1BTF9DT09MRE9XTl9TRUNPTkRTID0gNy41O1xuZXhwb3J0IGNvbnN0IFRIRVJNQUxfUkFESVVTX1RJTEVTID0gMi41NTtcbmV4cG9ydCBjb25zdCBDSEFQRVJPTkVfTUFYX0NIQVJHRVMgPSA0O1xuXG5leHBvcnQgY29uc3QgUEFMRVRURSA9IHtcbiAgYmdUb3A6ICcjMGIxMTE4JyxcbiAgYmdCb3R0b206ICcjMTIxZDI5JyxcbiAgZ3JpZEJnOiAncmdiYSgxMywgMjMsIDM0LCAwLjg4KScsXG4gIGdyaWRCb3JkZXI6ICdyZ2JhKDExNiwgMTc4LCAyMDAsIDAuMjgpJyxcbiAgY2VsbFN0cm9rZTogJ3JnYmEoMTE2LCAxNzgsIDIwMCwgMC4xMiknLFxuXG4gIG5vcm1hbExpZ2h0OiAnI2U2ZjNmNycsXG4gIG5vcm1hbE1pZDogJyM1NmMyYzYnLFxuICBub3JtYWxEYXJrOiAnIzI2NmQ4NScsXG5cbiAgc3RyZXNzZWRMaWdodDogJyNmZGU2OGEnLFxuICBzdHJlc3NlZE1pZDogJyNmNTllMGInLFxuICBzdHJlc3NlZERhcms6ICcjOWE0YTEyJyxcblxuICBwcmlvbkxpZ2h0OiAnI2ZkYTRhZicsXG4gIHByaW9uTWlkOiAnI2Y0M2Y1ZScsXG4gIHByaW9uRGFyazogJyM4ODEzMzcnLFxuICBwcmlvbkFtYmVyOiAnI2ZiOTIzYycsXG5cbiAgYW15bG9pZExpZ2h0OiAnIzZiMTgyZCcsXG4gIGFteWxvaWRNaWQ6ICcjMzYwZDE5JyxcbiAgYW15bG9pZERhcms6ICcjMWMwNzBlJyxcbiAgYW15bG9pZEVkZ2U6ICcjZmY0ZDZkJyxcblxuICBjaGFwZXJvbmVMaWdodDogJyNkMWZhZTUnLFxuICBjaGFwZXJvbmVNaWQ6ICcjMzRkMzk5JyxcbiAgY2hhcGVyb25lRGFyazogJyMwNjVmNDYnLFxuXG4gIGJhcnJpZXJMaWdodDogJyNlMmU4ZjAnLFxuICBiYXJyaWVyTWlkOiAnIzk0YTNiOCcsXG4gIGJhcnJpZXJEYXJrOiAnIzQ3NTU2OScsXG59O1xuIiwgImltcG9ydCB7IEdSSURfU0laRSwgUEFMRVRURSwgVEhFUk1BTF9SQURJVVNfVElMRVMgfSBmcm9tICcuL2NvbnN0YW50cyc7XG5pbXBvcnQgdHlwZSB7IE9yaWdhbWlTaW11bGF0aW9uIH0gZnJvbSAnLi9zaW11bGF0aW9uJztcbmltcG9ydCB0eXBlIHsgVGlsZSB9IGZyb20gJy4vdHlwZXMnO1xuXG5leHBvcnQgaW50ZXJmYWNlIEJvYXJkTWV0cmljcyB7XG4gIG9yaWdpblg6IG51bWJlcjtcbiAgb3JpZ2luWTogbnVtYmVyO1xuICBib2FyZFB4OiBudW1iZXI7XG4gIGNlbGxQeDogbnVtYmVyO1xufVxuXG5leHBvcnQgY2xhc3MgT3JpZ2FtaVJlbmRlcmVyIHtcbiAgcHJpdmF0ZSBjYW52YXM6IEhUTUxDYW52YXNFbGVtZW50O1xuICBwcml2YXRlIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJEO1xuICBwcml2YXRlIGxhbmRzY2FwZUNhbnZhczogSFRNTENhbnZhc0VsZW1lbnQgfCBudWxsO1xuICBwcml2YXRlIGxhbmRzY2FwZUN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJEIHwgbnVsbDtcbiAgcHVibGljIG1ldHJpY3M6IEJvYXJkTWV0cmljcyA9IHsgb3JpZ2luWDogMCwgb3JpZ2luWTogMCwgYm9hcmRQeDogNDAwLCBjZWxsUHg6IDUwIH07XG5cbiAgY29uc3RydWN0b3IoY2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudCwgbGFuZHNjYXBlQ2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudCB8IG51bGwpIHtcbiAgICB0aGlzLmNhbnZhcyA9IGNhbnZhcztcbiAgICBjb25zdCBjdHggPSBjYW52YXMuZ2V0Q29udGV4dCgnMmQnKTtcbiAgICBpZiAoIWN0eCkgdGhyb3cgbmV3IEVycm9yKCdGYWlsZWQgdG8gYWNxdWlyZSAyRCBjYW52YXMgY29udGV4dCcpO1xuICAgIHRoaXMuY3R4ID0gY3R4O1xuICAgIHRoaXMubGFuZHNjYXBlQ2FudmFzID0gbGFuZHNjYXBlQ2FudmFzO1xuICAgIHRoaXMubGFuZHNjYXBlQ3R4ID0gbGFuZHNjYXBlQ2FudmFzID8gbGFuZHNjYXBlQ2FudmFzLmdldENvbnRleHQoJzJkJykgOiBudWxsO1xuICB9XG5cbiAgcHVibGljIHJlc2l6ZSh3aWR0aDogbnVtYmVyLCBoZWlnaHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGRwciA9IE1hdGgubWluKHdpbmRvdy5kZXZpY2VQaXhlbFJhdGlvIHx8IDEsIDIpO1xuICAgIHRoaXMuY2FudmFzLndpZHRoID0gTWF0aC5tYXgoMSwgTWF0aC5mbG9vcih3aWR0aCAqIGRwcikpO1xuICAgIHRoaXMuY2FudmFzLmhlaWdodCA9IE1hdGgubWF4KDEsIE1hdGguZmxvb3IoaGVpZ2h0ICogZHByKSk7XG4gICAgdGhpcy5jdHguc2V0VHJhbnNmb3JtKGRwciwgMCwgMCwgZHByLCAwLCAwKTtcblxuICAgIC8vIFJlc2VydmUgc2FmZSB0b3AvYm90dG9tIG1hcmdpbnMgZm9yIEhVRFxuICAgIGNvbnN0IGlzU2hvcnRMYW5kc2NhcGUgPSBoZWlnaHQgPCA0NjA7XG4gICAgY29uc3QgdG9wUmVzZXJ2ZSA9IGlzU2hvcnRMYW5kc2NhcGUgPyA1NCA6IDgwO1xuICAgIGNvbnN0IGJvdHRvbVJlc2VydmUgPSBpc1Nob3J0TGFuZHNjYXBlID8gNjQgOiAxMTg7XG4gICAgY29uc3Qgc2lkZVJlc2VydmUgPSAyNDtcblxuICAgIGNvbnN0IGF2YWlsVyA9IE1hdGgubWF4KDE4MCwgd2lkdGggLSBzaWRlUmVzZXJ2ZSAqIDIpO1xuICAgIGNvbnN0IGF2YWlsSCA9IE1hdGgubWF4KDE4MCwgaGVpZ2h0IC0gdG9wUmVzZXJ2ZSAtIGJvdHRvbVJlc2VydmUpO1xuICAgIGNvbnN0IGJvYXJkUHggPSBNYXRoLmZsb29yKE1hdGgubWluKGF2YWlsVywgYXZhaWxILCA2MDApKTtcbiAgICBjb25zdCBjZWxsUHggPSBib2FyZFB4IC8gR1JJRF9TSVpFO1xuICAgIGNvbnN0IG9yaWdpblggPSBNYXRoLmZsb29yKCh3aWR0aCAtIGJvYXJkUHgpICogMC41KTtcbiAgICBjb25zdCBvcmlnaW5ZID0gTWF0aC5mbG9vcih0b3BSZXNlcnZlICsgKGF2YWlsSCAtIGJvYXJkUHgpICogMC41KTtcblxuICAgIHRoaXMubWV0cmljcyA9IHsgb3JpZ2luWCwgb3JpZ2luWSwgYm9hcmRQeCwgY2VsbFB4IH07XG4gIH1cblxuICBwdWJsaWMgc2NyZWVuVG9DZWxsKGNsaWVudFg6IG51bWJlciwgY2xpZW50WTogbnVtYmVyKTogeyByb3c6IG51bWJlcjsgY29sOiBudW1iZXIgfSB8IG51bGwge1xuICAgIGNvbnN0IHJlY3QgPSB0aGlzLmNhbnZhcy5nZXRCb3VuZGluZ0NsaWVudFJlY3QoKTtcbiAgICBjb25zdCB4ID0gY2xpZW50WCAtIHJlY3QubGVmdDtcbiAgICBjb25zdCB5ID0gY2xpZW50WSAtIHJlY3QudG9wO1xuICAgIGNvbnN0IHsgb3JpZ2luWCwgb3JpZ2luWSwgY2VsbFB4IH0gPSB0aGlzLm1ldHJpY3M7XG4gICAgY29uc3QgY29sID0gTWF0aC5mbG9vcigoeCAtIG9yaWdpblgpIC8gY2VsbFB4KTtcbiAgICBjb25zdCByb3cgPSBNYXRoLmZsb29yKCh5IC0gb3JpZ2luWSkgLyBjZWxsUHgpO1xuICAgIGlmIChyb3cgPj0gMCAmJiByb3cgPCBHUklEX1NJWkUgJiYgY29sID49IDAgJiYgY29sIDwgR1JJRF9TSVpFKSB7XG4gICAgICByZXR1cm4geyByb3csIGNvbCB9O1xuICAgIH1cbiAgICByZXR1cm4gbnVsbDtcbiAgfVxuXG4gIHB1YmxpYyByZW5kZXIoc2ltOiBPcmlnYW1pU2ltdWxhdGlvbiwgdmlld1c6IG51bWJlciwgdmlld0g6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGN0eCA9IHRoaXMuY3R4O1xuICAgIGN0eC5zYXZlKCk7XG5cbiAgICAvLyAxLiBNaW5pbWFsaXN0IGRyYWZ0aW5nLXBhcGVyIC8gZW5lcmd5LWNvbnRvdXIgYmFja2dyb3VuZFxuICAgIGNvbnN0IGJnR3JhZCA9IGN0eC5jcmVhdGVMaW5lYXJHcmFkaWVudCgwLCAwLCAwLCB2aWV3SCk7XG4gICAgYmdHcmFkLmFkZENvbG9yU3RvcCgwLCBQQUxFVFRFLmJnVG9wKTtcbiAgICBiZ0dyYWQuYWRkQ29sb3JTdG9wKDEsIFBBTEVUVEUuYmdCb3R0b20pO1xuICAgIGN0eC5maWxsU3R5bGUgPSBiZ0dyYWQ7XG4gICAgY3R4LmZpbGxSZWN0KDAsIDAsIHZpZXdXLCB2aWV3SCk7XG5cbiAgICB0aGlzLmRyYXdCYWNrZ3JvdW5kQ29udG91cnMoY3R4LCB2aWV3Vywgdmlld0gsIHNpbS50aW1lKTtcblxuICAgIC8vIFNjcmVlbiBzaGFrZSBvZmZzZXRcbiAgICBpZiAoc2ltLnNjcmVlblNoYWtlID4gMC4wMDEpIHtcbiAgICAgIGNvbnN0IG1hZyA9IHNpbS5zY3JlZW5TaGFrZSAqIDc7XG4gICAgICBjdHgudHJhbnNsYXRlKFxuICAgICAgICBNYXRoLnNpbihzaW0udGltZSAqIDYyKSAqIG1hZyxcbiAgICAgICAgTWF0aC5jb3Moc2ltLnRpbWUgKiA1NCkgKiBtYWcgKiAwLjdcbiAgICAgICk7XG4gICAgfVxuXG4gICAgY29uc3QgeyBvcmlnaW5YLCBvcmlnaW5ZLCBib2FyZFB4LCBjZWxsUHggfSA9IHRoaXMubWV0cmljcztcblxuICAgIC8vIDIuIE91dGVyIGdlb21ldHJpYyBsYXR0aWNlIHBsYXRlXG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHguZmlsbFN0eWxlID0gUEFMRVRURS5ncmlkQmc7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gUEFMRVRURS5ncmlkQm9yZGVyO1xuICAgIGN0eC5saW5lV2lkdGggPSAxLjU7XG4gICAgY29uc3QgcGFkID0gODtcbiAgICBjb25zdCBjdXQgPSAxNDtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbyhvcmlnaW5YIC0gcGFkLCBvcmlnaW5ZIC0gcGFkKTtcbiAgICBjdHgubGluZVRvKG9yaWdpblggKyBib2FyZFB4ICsgcGFkIC0gY3V0LCBvcmlnaW5ZIC0gcGFkKTtcbiAgICBjdHgubGluZVRvKG9yaWdpblggKyBib2FyZFB4ICsgcGFkLCBvcmlnaW5ZIC0gcGFkICsgY3V0KTtcbiAgICBjdHgubGluZVRvKG9yaWdpblggKyBib2FyZFB4ICsgcGFkLCBvcmlnaW5ZICsgYm9hcmRQeCArIHBhZCk7XG4gICAgY3R4LmxpbmVUbyhvcmlnaW5YIC0gcGFkICsgY3V0LCBvcmlnaW5ZICsgYm9hcmRQeCArIHBhZCk7XG4gICAgY3R4LmxpbmVUbyhvcmlnaW5YIC0gcGFkLCBvcmlnaW5ZICsgYm9hcmRQeCArIHBhZCAtIGN1dCk7XG4gICAgY3R4LmNsb3NlUGF0aCgpO1xuICAgIGN0eC5maWxsKCk7XG4gICAgY3R4LnN0cm9rZSgpO1xuICAgIGN0eC5yZXN0b3JlKCk7XG5cbiAgICAvLyAzLiBTdWJ0bGUgY2VsbCBncmlkICYgY2hhcGVyb25lIHByb3RlY3RpdmUgYXVyYSB0aWxlc1xuICAgIGZvciAobGV0IHIgPSAwOyByIDwgR1JJRF9TSVpFOyByKyspIHtcbiAgICAgIGZvciAobGV0IGMgPSAwOyBjIDwgR1JJRF9TSVpFOyBjKyspIHtcbiAgICAgICAgY29uc3QgeCA9IG9yaWdpblggKyBjICogY2VsbFB4O1xuICAgICAgICBjb25zdCB5ID0gb3JpZ2luWSArIHIgKiBjZWxsUHg7XG4gICAgICAgIGN0eC5zdHJva2VTdHlsZSA9IFBBTEVUVEUuY2VsbFN0cm9rZTtcbiAgICAgICAgY3R4LmxpbmVXaWR0aCA9IDE7XG4gICAgICAgIGN0eC5zdHJva2VSZWN0KHgsIHksIGNlbGxQeCwgY2VsbFB4KTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBIaWdobGlnaHQgdGlsZXMgc2hpZWxkZWQgYnkgYWN0aXZlIGNoYXBlcm9uZXNcbiAgICBmb3IgKGxldCByID0gMDsgciA8IEdSSURfU0laRTsgcisrKSB7XG4gICAgICBmb3IgKGxldCBjID0gMDsgYyA8IEdSSURfU0laRTsgYysrKSB7XG4gICAgICAgIGlmIChzaW0uZ3JpZFtyXVtjXS5raW5kID09PSAnY2hhcGVyb25lJyAmJiBzaW0uZ3JpZFtyXVtjXS5jaGFyZ2VzID4gMCkge1xuICAgICAgICAgIGNvbnN0IGRpcnMgPSBbXG4gICAgICAgICAgICBbLTEsIDBdLFxuICAgICAgICAgICAgWzEsIDBdLFxuICAgICAgICAgICAgWzAsIC0xXSxcbiAgICAgICAgICAgIFswLCAxXSxcbiAgICAgICAgICBdO1xuICAgICAgICAgIGZvciAoY29uc3QgW2RyLCBkY10gb2YgZGlycykge1xuICAgICAgICAgICAgY29uc3QgbnIgPSByICsgZHI7XG4gICAgICAgICAgICBjb25zdCBuYyA9IGMgKyBkYztcbiAgICAgICAgICAgIGlmIChuciA+PSAwICYmIG5yIDwgR1JJRF9TSVpFICYmIG5jID49IDAgJiYgbmMgPCBHUklEX1NJWkUpIHtcbiAgICAgICAgICAgICAgY29uc3QgeCA9IG9yaWdpblggKyBuYyAqIGNlbGxQeDtcbiAgICAgICAgICAgICAgY29uc3QgeSA9IG9yaWdpblkgKyBuciAqIGNlbGxQeDtcbiAgICAgICAgICAgICAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDUyLCAyMTEsIDE1MywgMC4wOCknO1xuICAgICAgICAgICAgICBjdHguZmlsbFJlY3QoeCArIDEsIHkgKyAxLCBjZWxsUHggLSAyLCBjZWxsUHggLSAyKTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyA0LiBEcmF3IGFsbCBvcmlnYW1pIHByb3RlaW4gdGlsZXNcbiAgICBmb3IgKGxldCByID0gMDsgciA8IEdSSURfU0laRTsgcisrKSB7XG4gICAgICBmb3IgKGxldCBjID0gMDsgYyA8IEdSSURfU0laRTsgYysrKSB7XG4gICAgICAgIHRoaXMuZHJhd1RpbGUoY3R4LCBzaW0uZ3JpZFtyXVtjXSwgc2ltLnRpbWUpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIDUuIFRlbGVncmFwaCBmb2xkaW5nIGxpbmVzIChpbmNvbWluZyBwcmlvbiBjb250YWdpb24gdmVjdG9ycylcbiAgICB0aGlzLmRyYXdUZWxlZ3JhcGhzKGN0eCwgc2ltKTtcblxuICAgIC8vIDYuIEhvdmVyIC8gYWN0aXZlIHRvb2wgZm9vdHByaW50IHByZXZpZXdcbiAgICBpZiAoc2ltLnNjcmVlbiA9PT0gJ3BsYXlpbmcnICYmIHNpbS5wb2ludGVyT25HcmlkKSB7XG4gICAgICB0aGlzLmRyYXdUb29sUHJldmlldyhjdHgsIHNpbSk7XG4gICAgfVxuXG4gICAgLy8gNy4gUmFkaWFsIHByZXNzdXJlICYgdGhlcm1hbCBwdWxzZSByaXBwbGVzXG4gICAgZm9yIChjb25zdCBycCBvZiBzaW0ucmlwcGxlcykge1xuICAgICAgdGhpcy5kcmF3UG9seWdvblJpcHBsZShcbiAgICAgICAgY3R4LFxuICAgICAgICBvcmlnaW5YICsgcnAueCAqIGNlbGxQeCxcbiAgICAgICAgb3JpZ2luWSArIHJwLnkgKiBjZWxsUHgsXG4gICAgICAgIHJwLnJhZGl1cyAqIGNlbGxQeCxcbiAgICAgICAgcnAuc2lkZXMsXG4gICAgICAgIHJwLmNvbG9yLFxuICAgICAgICBycC5hbHBoYSxcbiAgICAgICAgcnAubGluZVdpZHRoXG4gICAgICApO1xuICAgIH1cblxuICAgIC8vIDguIE9yaWdhbWkgdHJpYW5nbGUgc2hhcmQgcGFydGljbGVzXG4gICAgZm9yIChjb25zdCBwIG9mIHNpbS5wYXJ0aWNsZXMpIHtcbiAgICAgIGNvbnN0IGFscGhhID0gTWF0aC5tYXgoMCwgMSAtIHAubGlmZSAvIHAubWF4TGlmZSk7XG4gICAgICBjb25zdCBweCA9IG9yaWdpblggKyBwLnggKiBjZWxsUHg7XG4gICAgICBjb25zdCBweSA9IG9yaWdpblkgKyBwLnkgKiBjZWxsUHg7XG4gICAgICBjb25zdCBzeiA9IHAuc2l6ZSAqIGNlbGxQeDtcbiAgICAgIGN0eC5zYXZlKCk7XG4gICAgICBjdHgudHJhbnNsYXRlKHB4LCBweSk7XG4gICAgICBjdHgucm90YXRlKHAuYW5nbGUpO1xuICAgICAgY3R4Lmdsb2JhbEFscGhhID0gYWxwaGE7XG4gICAgICBjdHguZmlsbFN0eWxlID0gcC5jb2xvcjtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5tb3ZlVG8oMCwgLXN6KTtcbiAgICAgIGN0eC5saW5lVG8oc3ogKiAwLjg1LCBzeiAqIDAuNjUpO1xuICAgICAgY3R4LmxpbmVUbygtc3ogKiAwLjg1LCBzeiAqIDAuNDUpO1xuICAgICAgY3R4LmNsb3NlUGF0aCgpO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICAgIGN0eC5yZXN0b3JlKCk7XG4gICAgfVxuXG4gICAgLy8gOS4gRmxvYXRpbmcgc3RhdHVzIGxhYmVsc1xuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LmZvbnQgPSBgNzAwICR7TWF0aC5tYXgoMTEsIE1hdGgucm91bmQoY2VsbFB4ICogMC4yMikpfXB4IFwiQ2hha3JhIFBldGNoXCIsIHNhbnMtc2VyaWZgO1xuICAgIGN0eC50ZXh0QWxpZ24gPSAnY2VudGVyJztcbiAgICBjdHgudGV4dEJhc2VsaW5lID0gJ21pZGRsZSc7XG4gICAgZm9yIChjb25zdCBsYiBvZiBzaW0ubGFiZWxzKSB7XG4gICAgICBjb25zdCBwcm9ncmVzcyA9IGxiLmFnZSAvIGxiLmR1cmF0aW9uO1xuICAgICAgY29uc3QgbHggPSBvcmlnaW5YICsgKGxiLmNvbCArIDAuNSkgKiBjZWxsUHg7XG4gICAgICBjb25zdCBseSA9IG9yaWdpblkgKyAobGIucm93ICsgMC4zNSAtIHByb2dyZXNzICogMC41NSkgKiBjZWxsUHg7XG4gICAgICBjdHguZ2xvYmFsQWxwaGEgPSBNYXRoLm1heCgwLCAxIC0gTWF0aC5wb3cocHJvZ3Jlc3MsIDEuOCkpO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDcsIDEyLCAxOCwgMC44MiknO1xuICAgICAgY3R4LmZpbGxUZXh0KGxiLnRleHQsIGx4ICsgMSwgbHkgKyAxKTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBsYi5jb2xvcjtcbiAgICAgIGN0eC5maWxsVGV4dChsYi50ZXh0LCBseCwgbHkpO1xuICAgIH1cbiAgICBjdHgucmVzdG9yZSgpO1xuXG4gICAgLy8gMTAuIFdhdmUgLyBFdmVudCBCYW5uZXIgKGFuY2hvcmVkIGNsZWFubHkgb3ZlciB0b3Agb2YgYm9hcmQpXG4gICAgaWYgKHNpbS5zY3JlZW4gPT09ICdwbGF5aW5nJyAmJiBzaW0uYmFubmVyVGltZXIgPiAwICYmIHNpbS5iYW5uZXJUZXh0KSB7XG4gICAgICBjb25zdCBhbHBoYSA9IE1hdGgubWluKDEsIHNpbS5iYW5uZXJUaW1lciAqIDIuMik7XG4gICAgICBjdHguc2F2ZSgpO1xuICAgICAgY3R4Lmdsb2JhbEFscGhhID0gYWxwaGE7XG4gICAgICBjb25zdCBidyA9IE1hdGgubWluKGJvYXJkUHggLSAxNiwgMzYwKTtcbiAgICAgIGNvbnN0IGJoID0gMzA7XG4gICAgICBjb25zdCBieCA9IG9yaWdpblggKyAoYm9hcmRQeCAtIGJ3KSAqIDAuNTtcbiAgICAgIGNvbnN0IGJ5ID0gb3JpZ2luWSArIDEwO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDEwLCAxOCwgMjgsIDAuOSknO1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoNTYsIDIxNywgMTkyLCAwLjU1KSc7XG4gICAgICBjdHgubGluZVdpZHRoID0gMS4yO1xuICAgICAgY3R4LmZpbGxSZWN0KGJ4LCBieSwgYncsIGJoKTtcbiAgICAgIGN0eC5zdHJva2VSZWN0KGJ4LCBieSwgYncsIGJoKTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSAnI2VkZjRmNyc7XG4gICAgICBjdHguZm9udCA9ICc3MDAgMTNweCBcIkNoYWtyYSBQZXRjaFwiLCBzYW5zLXNlcmlmJztcbiAgICAgIGN0eC50ZXh0QWxpZ24gPSAnY2VudGVyJztcbiAgICAgIGN0eC50ZXh0QmFzZWxpbmUgPSAnbWlkZGxlJztcbiAgICAgIGN0eC5maWxsVGV4dChzaW0uYmFubmVyVGV4dCwgYnggKyBidyAqIDAuNSwgYnkgKyBiaCAqIDAuNSk7XG4gICAgICBjdHgucmVzdG9yZSgpO1xuICAgIH1cblxuICAgIGN0eC5yZXN0b3JlKCk7XG5cbiAgICAvLyAxMS4gRW5lcmd5IExhbmRzY2FwZSBtaW5pIHNwYXJrbGluZSBpbiBIVURcbiAgICB0aGlzLnJlbmRlckVuZXJneUxhbmRzY2FwZShzaW0pO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3QmFja2dyb3VuZENvbnRvdXJzKFxuICAgIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELFxuICAgIHc6IG51bWJlcixcbiAgICBoOiBudW1iZXIsXG4gICAgdDogbnVtYmVyXG4gICk6IHZvaWQge1xuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoOTksIDE3OSwgMjM3LCAwLjA1KSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDE7XG4gICAgY29uc3QgY3ggPSB3ICogMC41O1xuICAgIGNvbnN0IGN5ID0gaCAqIDAuNTtcbiAgICBmb3IgKGxldCBpID0gMTsgaSA8PSA1OyBpKyspIHtcbiAgICAgIGNvbnN0IHIgPSBpICogTWF0aC5taW4odywgaCkgKiAwLjE0ICsgTWF0aC5zaW4odCAqIDAuMzUgKyBpKSAqIDY7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjb25zdCBzaWRlcyA9IDY7XG4gICAgICBmb3IgKGxldCBzID0gMDsgcyA8PSBzaWRlczsgcysrKSB7XG4gICAgICAgIGNvbnN0IGEgPSAoTWF0aC5QSSAqIDIgKiBzKSAvIHNpZGVzICsgdCAqIDAuMDIgKiAoaSAlIDIgPT09IDAgPyAxIDogLTEpO1xuICAgICAgICBjb25zdCBweCA9IGN4ICsgTWF0aC5jb3MoYSkgKiByO1xuICAgICAgICBjb25zdCBweSA9IGN5ICsgTWF0aC5zaW4oYSkgKiByO1xuICAgICAgICBpZiAocyA9PT0gMCkgY3R4Lm1vdmVUbyhweCwgcHkpO1xuICAgICAgICBlbHNlIGN0eC5saW5lVG8ocHgsIHB5KTtcbiAgICAgIH1cbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICB9XG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd1RpbGUoY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsIHRpbGU6IFRpbGUsIHRpbWU6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IHsgb3JpZ2luWCwgb3JpZ2luWSwgY2VsbFB4IH0gPSB0aGlzLm1ldHJpY3M7XG4gICAgY29uc3QgY3ggPSBvcmlnaW5YICsgKHRpbGUuY29sICsgMC41KSAqIGNlbGxQeDtcbiAgICBjb25zdCBjeSA9IG9yaWdpblkgKyAodGlsZS5yb3cgKyAwLjUpICogY2VsbFB4O1xuXG4gICAgLy8gRWFzZS1vdXQgZm9sZCBwb3Agd2hlbiB0cmFuc2l0aW9uaW5nXG4gICAgY29uc3QgZWFzZSA9IDEgLSBNYXRoLnBvdygxIC0gdGlsZS5mb2xkQW5pbSwgMyk7XG4gICAgY29uc3Qgc2NhbGUgPSAwLjcyICsgMC4yOCAqIGVhc2U7XG4gICAgY29uc3QgciA9IGNlbGxQeCAqIDAuMzggKiBzY2FsZTtcblxuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LnRyYW5zbGF0ZShjeCwgY3kpO1xuXG4gICAgaWYgKHRpbGUua2luZCA9PT0gJ25vcm1hbCcpIHtcbiAgICAgIHRoaXMuZHJhd05vcm1hbFJpYmJvbihjdHgsIHRpbGUsIHIsIHRpbWUpO1xuICAgIH0gZWxzZSBpZiAodGlsZS5raW5kID09PSAnc3RyZXNzZWQnKSB7XG4gICAgICB0aGlzLmRyYXdTdHJlc3NlZFJpYmJvbihjdHgsIHRpbGUsIHIsIHRpbWUpO1xuICAgIH0gZWxzZSBpZiAodGlsZS5raW5kID09PSAncHJpb24nKSB7XG4gICAgICB0aGlzLmRyYXdQcmlvblNwaWtlKGN0eCwgdGlsZSwgciwgdGltZSk7XG4gICAgfSBlbHNlIGlmICh0aWxlLmtpbmQgPT09ICdhbXlsb2lkJykge1xuICAgICAgdGhpcy5kcmF3QW15bG9pZENsdW1wKGN0eCwgdGlsZSwgciwgdGltZSk7XG4gICAgfSBlbHNlIGlmICh0aWxlLmtpbmQgPT09ICdjaGFwZXJvbmUnKSB7XG4gICAgICB0aGlzLmRyYXdDaGFwZXJvbmVPcmlnYW1pKGN0eCwgdGlsZSwgciwgdGltZSk7XG4gICAgfSBlbHNlIGlmICh0aWxlLmtpbmQgPT09ICdiYXJyaWVyJykge1xuICAgICAgdGhpcy5kcmF3QmFycmllckZvbGQoY3R4LCB0aWxlLCByKTtcbiAgICB9XG5cbiAgICBpZiAodGlsZS5mbGFzaCA+IDAuMDIpIHtcbiAgICAgIGN0eC5nbG9iYWxBbHBoYSA9IHRpbGUuZmxhc2ggKiAwLjQ1O1xuICAgICAgY3R4LmZpbGxTdHlsZSA9ICcjZmZmZmZmJztcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMoMCwgMCwgciAqIDAuOSwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICB9XG5cbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3Tm9ybWFsUmliYm9uKFxuICAgIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELFxuICAgIHRpbGU6IFRpbGUsXG4gICAgcjogbnVtYmVyLFxuICAgIHRpbWU6IG51bWJlclxuICApOiB2b2lkIHtcbiAgICBjb25zdCBicmVhdGhlID0gTWF0aC5zaW4odGltZSAqIDEuOSArIHRpbGUucGhhc2UpICogMC4wOTtcbiAgICBjb25zdCB0aWx0ID0gKHRpbGUudmFyaWFudCAqIE1hdGguUEkpICogMC4yNSArIE1hdGguc2luKHRpbWUgKiAwLjkgKyB0aWxlLnBoYXNlKSAqIDAuMTQ7XG4gICAgY3R4LnJvdGF0ZSh0aWx0KTtcblxuICAgIGNvbnN0IHcgPSByICogKDAuOTUgKyBicmVhdGhlKTtcbiAgICBjb25zdCBoID0gciAqICgwLjYyIC0gYnJlYXRoZSAqIDAuNSk7XG5cbiAgICAvLyBVcHBlciBpdm9yeS9jb29sLWJsdWUgb3JpZ2FtaSByaWJib24gZmFjZXRcbiAgICBjdHguZmlsbFN0eWxlID0gUEFMRVRURS5ub3JtYWxMaWdodDtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbygtdywgLWggKiAwLjE1KTtcbiAgICBjdHgubGluZVRvKDAsIC1oKTtcbiAgICBjdHgubGluZVRvKHcgKiAwLjg1LCAtaCAqIDAuMjUpO1xuICAgIGN0eC5saW5lVG8oLXcgKiAwLjEsIGggKiAwLjE1KTtcbiAgICBjdHguY2xvc2VQYXRoKCk7XG4gICAgY3R4LmZpbGwoKTtcblxuICAgIC8vIE1pZCB0ZWFsIGZvbGRlZCByaWJib24gZmFjZXRcbiAgICBjdHguZmlsbFN0eWxlID0gUEFMRVRURS5ub3JtYWxNaWQ7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5tb3ZlVG8oLXcgKiAwLjEsIGggKiAwLjE1KTtcbiAgICBjdHgubGluZVRvKHcgKiAwLjg1LCAtaCAqIDAuMjUpO1xuICAgIGN0eC5saW5lVG8odywgaCAqIDAuNDUpO1xuICAgIGN0eC5saW5lVG8oMCwgaCk7XG4gICAgY3R4LmNsb3NlUGF0aCgpO1xuICAgIGN0eC5maWxsKCk7XG5cbiAgICAvLyBTaGFkb3cgdW5kZXItZm9sZCBmYWNldFxuICAgIGN0eC5maWxsU3R5bGUgPSBQQUxFVFRFLm5vcm1hbERhcms7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5tb3ZlVG8oLXcsIC1oICogMC4xNSk7XG4gICAgY3R4LmxpbmVUbygtdyAqIDAuMSwgaCAqIDAuMTUpO1xuICAgIGN0eC5saW5lVG8oMCwgaCk7XG4gICAgY3R4LmxpbmVUbygtdyAqIDAuNjUsIGggKiAwLjU1KTtcbiAgICBjdHguY2xvc2VQYXRoKCk7XG4gICAgY3R4LmZpbGwoKTtcblxuICAgIC8vIENyaXNwIHBhcGVyIGNyZWFzZSBoaWdobGlnaHRcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSgyNTUsIDI1NSwgMjU1LCAwLjQ1KSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDE7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5tb3ZlVG8oLXcgKiAwLjEsIGggKiAwLjE1KTtcbiAgICBjdHgubGluZVRvKHcgKiAwLjg1LCAtaCAqIDAuMjUpO1xuICAgIGN0eC5zdHJva2UoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd1N0cmVzc2VkUmliYm9uKFxuICAgIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELFxuICAgIHRpbGU6IFRpbGUsXG4gICAgcjogbnVtYmVyLFxuICAgIHRpbWU6IG51bWJlclxuICApOiB2b2lkIHtcbiAgICAvLyBUcmVtYmxpbmcgZGVmb3JtZWQgYW1iZXIgcmliYm9uXG4gICAgY29uc3Qgaml0dGVyWCA9IE1hdGguc2luKHRpbWUgKiAyOCArIHRpbGUucGhhc2UpICogMS40O1xuICAgIGNvbnN0IGppdHRlclkgPSBNYXRoLmNvcyh0aW1lICogMjQgKyB0aWxlLnBoYXNlKSAqIDEuNDtcbiAgICBjdHgudHJhbnNsYXRlKGppdHRlclgsIGppdHRlclkpO1xuICAgIGN0eC5yb3RhdGUoTWF0aC5zaW4odGltZSAqIDQgKyB0aWxlLnBoYXNlKSAqIDAuMik7XG5cbiAgICBjdHguZmlsbFN0eWxlID0gUEFMRVRURS5zdHJlc3NlZExpZ2h0O1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgubW92ZVRvKC1yICogMC45NSwgLXIgKiAwLjMpO1xuICAgIGN0eC5saW5lVG8ociAqIDAuMTUsIC1yICogMC45Mik7XG4gICAgY3R4LmxpbmVUbyhyICogMC43OCwgLXIgKiAwLjEpO1xuICAgIGN0eC5saW5lVG8oLXIgKiAwLjEsIHIgKiAwLjEpO1xuICAgIGN0eC5jbG9zZVBhdGgoKTtcbiAgICBjdHguZmlsbCgpO1xuXG4gICAgY3R4LmZpbGxTdHlsZSA9IFBBTEVUVEUuc3RyZXNzZWRNaWQ7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5tb3ZlVG8oLXIgKiAwLjEsIHIgKiAwLjEpO1xuICAgIGN0eC5saW5lVG8ociAqIDAuNzgsIC1yICogMC4xKTtcbiAgICBjdHgubGluZVRvKHIgKiAwLjk1LCByICogMC42NSk7XG4gICAgY3R4LmxpbmVUbygtciAqIDAuMjUsIHIgKiAwLjg4KTtcbiAgICBjdHguY2xvc2VQYXRoKCk7XG4gICAgY3R4LmZpbGwoKTtcblxuICAgIGN0eC5maWxsU3R5bGUgPSBQQUxFVFRFLnN0cmVzc2VkRGFyaztcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbygtciAqIDAuOTUsIC1yICogMC4zKTtcbiAgICBjdHgubGluZVRvKC1yICogMC4xLCByICogMC4xKTtcbiAgICBjdHgubGluZVRvKC1yICogMC4yNSwgciAqIDAuODgpO1xuICAgIGN0eC5saW5lVG8oLXIgKiAwLjg1LCByICogMC40NSk7XG4gICAgY3R4LmNsb3NlUGF0aCgpO1xuICAgIGN0eC5maWxsKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdQcmlvblNwaWtlKFxuICAgIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELFxuICAgIHRpbGU6IFRpbGUsXG4gICAgcjogbnVtYmVyLFxuICAgIHRpbWU6IG51bWJlclxuICApOiB2b2lkIHtcbiAgICBjb25zdCBzdHVubmVkID0gdGlsZS5zdHVuVGlja3MgPiAwO1xuICAgIGNvbnN0IHB1bHNlID0gc3R1bm5lZCA/IDAuOTIgOiAxICsgTWF0aC5zaW4odGltZSAqIDcgKyB0aWxlLnBoYXNlKSAqIDAuMDg7XG4gICAgY29uc3Qgc3BpbiA9IHN0dW5uZWQgPyAwLjE1IDogdGltZSAqIDAuNDUgKyB0aWxlLnBoYXNlO1xuICAgIGN0eC5zY2FsZShwdWxzZSwgcHVsc2UpO1xuICAgIGN0eC5yb3RhdGUoc3Bpbik7XG5cbiAgICAvLyA0LXBvaW50IHNoYXJwIGphZ2dlZCBvcmlnYW1pIHN0YXIvc3Bpa2Ugd2l0aCBmYWNldGVkIHNoYWRpbmdcbiAgICBjb25zdCBzcGlrZXMgPSA0O1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgc3Bpa2VzOyBpKyspIHtcbiAgICAgIGNvbnN0IGEwID0gKE1hdGguUEkgKiAyICogaSkgLyBzcGlrZXM7XG4gICAgICBjb25zdCBhTWlkID0gYTAgKyBNYXRoLlBJIC8gc3Bpa2VzO1xuICAgICAgY29uc3QgYTEgPSBhMCArIChNYXRoLlBJICogMikgLyBzcGlrZXM7XG5cbiAgICAgIGNvbnN0IHRpcFggPSBNYXRoLmNvcyhhMCkgKiByICogMS4xODtcbiAgICAgIGNvbnN0IHRpcFkgPSBNYXRoLnNpbihhMCkgKiByICogMS4xODtcbiAgICAgIGNvbnN0IHZhbGxleVggPSBNYXRoLmNvcyhhTWlkKSAqIHIgKiAwLjM4O1xuICAgICAgY29uc3QgdmFsbGV5WSA9IE1hdGguc2luKGFNaWQpICogciAqIDAuMzg7XG4gICAgICBjb25zdCBwcmV2VmFsbGV5WCA9IE1hdGguY29zKGEwIC0gTWF0aC5QSSAvIHNwaWtlcykgKiByICogMC4zODtcbiAgICAgIGNvbnN0IHByZXZWYWxsZXlZID0gTWF0aC5zaW4oYTAgLSBNYXRoLlBJIC8gc3Bpa2VzKSAqIHIgKiAwLjM4O1xuXG4gICAgICAvLyBMaWdodCBmYWNldFxuICAgICAgY3R4LmZpbGxTdHlsZSA9IHN0dW5uZWQgPyAnI2ZiYmYyNCcgOiBpICUgMiA9PT0gMCA/IFBBTEVUVEUucHJpb25NaWQgOiBQQUxFVFRFLnByaW9uQW1iZXI7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHgubW92ZVRvKDAsIDApO1xuICAgICAgY3R4LmxpbmVUbyh0aXBYLCB0aXBZKTtcbiAgICAgIGN0eC5saW5lVG8odmFsbGV5WCwgdmFsbGV5WSk7XG4gICAgICBjdHguY2xvc2VQYXRoKCk7XG4gICAgICBjdHguZmlsbCgpO1xuXG4gICAgICAvLyBEYXJrIGZhY2V0XG4gICAgICBjdHguZmlsbFN0eWxlID0gc3R1bm5lZCA/ICcjNzgzNTBmJyA6IFBBTEVUVEUucHJpb25EYXJrO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4Lm1vdmVUbygwLCAwKTtcbiAgICAgIGN0eC5saW5lVG8odGlwWCwgdGlwWSk7XG4gICAgICBjdHgubGluZVRvKHByZXZWYWxsZXlYLCBwcmV2VmFsbGV5WSk7XG4gICAgICBjdHguY2xvc2VQYXRoKCk7XG4gICAgICBjdHguZmlsbCgpO1xuXG4gICAgICAvLyBTcGVjdWxhciBjcmVhc2VcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9IHN0dW5uZWQgPyAnI2ZlZjNjNycgOiBQQUxFVFRFLnByaW9uTGlnaHQ7XG4gICAgICBjdHgubGluZVdpZHRoID0gMTtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5tb3ZlVG8oMCwgMCk7XG4gICAgICBjdHgubGluZVRvKHRpcFgsIHRpcFkpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgICB2b2lkIGExO1xuICAgIH1cblxuICAgIC8vIENlbnRlciBkaWFtb25kIGNvcmVcbiAgICBjdHguZmlsbFN0eWxlID0gc3R1bm5lZCA/ICcjZmVmMDhhJyA6ICcjZmZmMWYyJztcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbygwLCAtciAqIDAuMjQpO1xuICAgIGN0eC5saW5lVG8ociAqIDAuMjQsIDApO1xuICAgIGN0eC5saW5lVG8oMCwgciAqIDAuMjQpO1xuICAgIGN0eC5saW5lVG8oLXIgKiAwLjI0LCAwKTtcbiAgICBjdHguY2xvc2VQYXRoKCk7XG4gICAgY3R4LmZpbGwoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd0FteWxvaWRDbHVtcChcbiAgICBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCxcbiAgICB0aWxlOiBUaWxlLFxuICAgIHI6IG51bWJlcixcbiAgICB0aW1lOiBudW1iZXJcbiAgKTogdm9pZCB7XG4gICAgLy8gSGVhdnkgbG9ja2VkIG9jdGFnb25hbCBiZXRhLXNoZWV0IHNsYWJcbiAgICBjb25zdCBzID0gciAqIDEuMTY7XG4gICAgY3R4LmZpbGxTdHlsZSA9IFBBTEVUVEUuYW15bG9pZERhcms7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5tb3ZlVG8oLXMsIC1zICogMC41KTtcbiAgICBjdHgubGluZVRvKC1zICogMC41LCAtcyk7XG4gICAgY3R4LmxpbmVUbyhzICogMC41LCAtcyk7XG4gICAgY3R4LmxpbmVUbyhzLCAtcyAqIDAuNSk7XG4gICAgY3R4LmxpbmVUbyhzLCBzICogMC41KTtcbiAgICBjdHgubGluZVRvKHMgKiAwLjUsIHMpO1xuICAgIGN0eC5saW5lVG8oLXMgKiAwLjUsIHMpO1xuICAgIGN0eC5saW5lVG8oLXMsIHMgKiAwLjUpO1xuICAgIGN0eC5jbG9zZVBhdGgoKTtcbiAgICBjdHguZmlsbCgpO1xuXG4gICAgLy8gU2hhcnAgYmV2ZWxlZCBvYnNpZGlhbi1jcmltc29uIGZhY2V0c1xuICAgIGN0eC5maWxsU3R5bGUgPSBQQUxFVFRFLmFteWxvaWRNaWQ7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5tb3ZlVG8oLXMgKiAwLjcyLCAtcyAqIDAuNzIpO1xuICAgIGN0eC5saW5lVG8ocyAqIDAuNzIsIC1zICogMC43Mik7XG4gICAgY3R4LmxpbmVUbygwLCAwKTtcbiAgICBjdHguY2xvc2VQYXRoKCk7XG4gICAgY3R4LmZpbGwoKTtcblxuICAgIGN0eC5maWxsU3R5bGUgPSBQQUxFVFRFLmFteWxvaWRMaWdodDtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbygtcyAqIDAuNzIsIC1zICogMC43Mik7XG4gICAgY3R4LmxpbmVUbygwLCAwKTtcbiAgICBjdHgubGluZVRvKC1zICogMC43MiwgcyAqIDAuNzIpO1xuICAgIGN0eC5jbG9zZVBhdGgoKTtcbiAgICBjdHguZmlsbCgpO1xuXG4gICAgLy8gR2xvd2luZyBmcmFjdHVyZSBsaW5lc1xuICAgIGNvbnN0IGdsb3cgPSAwLjU1ICsgTWF0aC5zaW4odGltZSAqIDMuNSArIHRpbGUucGhhc2UpICogMC4zNTtcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSBgcmdiYSgyNTUsIDc3LCAxMDksICR7Z2xvdy50b0ZpeGVkKDIpfSlgO1xuICAgIGN0eC5saW5lV2lkdGggPSAxLjY7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5tb3ZlVG8oLXMgKiAwLjY1LCAtcyAqIDAuNjUpO1xuICAgIGN0eC5saW5lVG8ocyAqIDAuNjUsIHMgKiAwLjY1KTtcbiAgICBjdHgubW92ZVRvKHMgKiAwLjY1LCAtcyAqIDAuNjUpO1xuICAgIGN0eC5saW5lVG8oLXMgKiAwLjY1LCBzICogMC42NSk7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMjU1LCAxMzAsIDE1MCwgMC40NSknO1xuICAgIGN0eC5saW5lV2lkdGggPSAxLjI7XG4gICAgY3R4LnN0cm9rZVJlY3QoLXMgKiAwLjg1LCAtcyAqIDAuODUsIHMgKiAxLjcsIHMgKiAxLjcpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3Q2hhcGVyb25lT3JpZ2FtaShcbiAgICBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCxcbiAgICB0aWxlOiBUaWxlLFxuICAgIHI6IG51bWJlcixcbiAgICB0aW1lOiBudW1iZXJcbiAgKTogdm9pZCB7XG4gICAgY29uc3QgaG92ZXIgPSBNYXRoLnNpbih0aW1lICogMy4yICsgdGlsZS5waGFzZSkgKiAxLjY7XG4gICAgY3R4LnRyYW5zbGF0ZSgwLCBob3Zlcik7XG5cbiAgICAvLyBPcmlnYW1pIGNyYW5lL2RpYW1vbmQgc2hpZWxkIGZvbGRcbiAgICAvLyBUb3AtbGVmdCBsdW1pbm91cyBmYWNldFxuICAgIGN0eC5maWxsU3R5bGUgPSBQQUxFVFRFLmNoYXBlcm9uZUxpZ2h0O1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgubW92ZVRvKDAsIC1yICogMS4wOCk7XG4gICAgY3R4LmxpbmVUbygwLCAwKTtcbiAgICBjdHgubGluZVRvKC1yICogMS4wMiwgLXIgKiAwLjA4KTtcbiAgICBjdHguY2xvc2VQYXRoKCk7XG4gICAgY3R4LmZpbGwoKTtcblxuICAgIC8vIFRvcC1yaWdodCBlbWVyYWxkIGZhY2V0XG4gICAgY3R4LmZpbGxTdHlsZSA9IFBBTEVUVEUuY2hhcGVyb25lTWlkO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgubW92ZVRvKDAsIC1yICogMS4wOCk7XG4gICAgY3R4LmxpbmVUbyhyICogMS4wMiwgLXIgKiAwLjA4KTtcbiAgICBjdHgubGluZVRvKDAsIDApO1xuICAgIGN0eC5jbG9zZVBhdGgoKTtcbiAgICBjdHguZmlsbCgpO1xuXG4gICAgLy8gQm90dG9tLXJpZ2h0IGRlZXAgZW1lcmFsZCBmYWNldFxuICAgIGN0eC5maWxsU3R5bGUgPSBQQUxFVFRFLmNoYXBlcm9uZURhcms7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5tb3ZlVG8oMCwgMCk7XG4gICAgY3R4LmxpbmVUbyhyICogMS4wMiwgLXIgKiAwLjA4KTtcbiAgICBjdHgubGluZVRvKDAsIHIgKiAwLjk2KTtcbiAgICBjdHguY2xvc2VQYXRoKCk7XG4gICAgY3R4LmZpbGwoKTtcblxuICAgIC8vIEJvdHRvbS1sZWZ0IG1pZCBmYWNldFxuICAgIGN0eC5maWxsU3R5bGUgPSAnIzEwYjk4MSc7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5tb3ZlVG8oMCwgMCk7XG4gICAgY3R4LmxpbmVUbygwLCByICogMC45Nik7XG4gICAgY3R4LmxpbmVUbygtciAqIDEuMDIsIC1yICogMC4wOCk7XG4gICAgY3R4LmNsb3NlUGF0aCgpO1xuICAgIGN0eC5maWxsKCk7XG5cbiAgICAvLyBDcmlzcCBnb2xkLW1pbnQgY2VudGVyIHNwaW5lXG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJyNlY2ZkZjUnO1xuICAgIGN0eC5saW5lV2lkdGggPSAxLjM7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5tb3ZlVG8oMCwgLXIgKiAxLjA4KTtcbiAgICBjdHgubGluZVRvKDAsIHIgKiAwLjk2KTtcbiAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAvLyBTbWFsbCBjaGFyZ2UgcGlwcyBhdCBib3R0b21cbiAgICBjb25zdCBwaXBzID0gdGlsZS5jaGFyZ2VzO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgcGlwczsgaSsrKSB7XG4gICAgICBjb25zdCBweCA9IChpIC0gKHBpcHMgLSAxKSAqIDAuNSkgKiA2O1xuICAgICAgY3R4LmZpbGxTdHlsZSA9ICcjZWNmZGY1JztcbiAgICAgIGN0eC5maWxsUmVjdChweCAtIDEuOCwgciAqIDEuMDIsIDMuNiwgMy42KTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGRyYXdCYXJyaWVyRm9sZChjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCwgX3RpbGU6IFRpbGUsIHI6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IHMgPSByICogMS4wNDtcbiAgICAvLyBPdXRlciBzbGF0ZSBzcXVhcmVcbiAgICBjdHguZmlsbFN0eWxlID0gUEFMRVRURS5iYXJyaWVyRGFyaztcbiAgICBjdHguZmlsbFJlY3QoLXMsIC1zLCBzICogMiwgcyAqIDIpO1xuXG4gICAgLy8gVXBwZXItbGVmdCBicmlnaHQgbWV0YWxsaWMgcGFwZXIgYmV2ZWxcbiAgICBjdHguZmlsbFN0eWxlID0gUEFMRVRURS5iYXJyaWVyTGlnaHQ7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5tb3ZlVG8oLXMsIC1zKTtcbiAgICBjdHgubGluZVRvKHMsIC1zKTtcbiAgICBjdHgubGluZVRvKC1zLCBzKTtcbiAgICBjdHguY2xvc2VQYXRoKCk7XG4gICAgY3R4LmZpbGwoKTtcblxuICAgIC8vIElubmVyIHRpdGFuaXVtIGRpYW1vbmQgcGxhdGVcbiAgICBjdHguZmlsbFN0eWxlID0gUEFMRVRURS5iYXJyaWVyTWlkO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgubW92ZVRvKDAsIC1zICogMC43Mik7XG4gICAgY3R4LmxpbmVUbyhzICogMC43MiwgMCk7XG4gICAgY3R4LmxpbmVUbygwLCBzICogMC43Mik7XG4gICAgY3R4LmxpbmVUbygtcyAqIDAuNzIsIDApO1xuICAgIGN0eC5jbG9zZVBhdGgoKTtcbiAgICBjdHguZmlsbCgpO1xuXG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJyNmOGZhZmMnO1xuICAgIGN0eC5saW5lV2lkdGggPSAxLjI7XG4gICAgY3R4LnN0cm9rZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3VGVsZWdyYXBocyhjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCwgc2ltOiBPcmlnYW1pU2ltdWxhdGlvbik6IHZvaWQge1xuICAgIGNvbnN0IHsgb3JpZ2luWCwgb3JpZ2luWSwgY2VsbFB4IH0gPSB0aGlzLm1ldHJpY3M7XG4gICAgY29uc3QgdXJnZW5jeSA9IHNpbS5zY3JlZW4gPT09ICdwbGF5aW5nJyA/IHNpbS50aWNrVGltZXIgLyBzaW0udGlja0R1cmF0aW9uIDogMC40NTtcbiAgICBjb25zdCBkYXNoT2Zmc2V0ID0gLXNpbS50aW1lICogMjg7XG5cbiAgICBjdHguc2F2ZSgpO1xuICAgIGZvciAoY29uc3QgZWRnZSBvZiBzaW0udGVsZWdyYXBocykge1xuICAgICAgY29uc3QgeDEgPSBvcmlnaW5YICsgKGVkZ2UuZnJvbUNvbCArIDAuNSkgKiBjZWxsUHg7XG4gICAgICBjb25zdCB5MSA9IG9yaWdpblkgKyAoZWRnZS5mcm9tUm93ICsgMC41KSAqIGNlbGxQeDtcbiAgICAgIGNvbnN0IHgyID0gb3JpZ2luWCArIChlZGdlLnRvQ29sICsgMC41KSAqIGNlbGxQeDtcbiAgICAgIGNvbnN0IHkyID0gb3JpZ2luWSArIChlZGdlLnRvUm93ICsgMC41KSAqIGNlbGxQeDtcblxuICAgICAgY29uc3QgZHggPSB4MiAtIHgxO1xuICAgICAgY29uc3QgZHkgPSB5MiAtIHkxO1xuICAgICAgY29uc3QgbGVuID0gTWF0aC5oeXBvdChkeCwgZHkpIHx8IDE7XG4gICAgICBjb25zdCB1eCA9IGR4IC8gbGVuO1xuICAgICAgY29uc3QgdXkgPSBkeSAvIGxlbjtcblxuICAgICAgY29uc3Qgc3ggPSB4MSArIHV4ICogY2VsbFB4ICogMC4yODtcbiAgICAgIGNvbnN0IHN5ID0geTEgKyB1eSAqIGNlbGxQeCAqIDAuMjg7XG4gICAgICBjb25zdCBleCA9IHgyIC0gdXggKiBjZWxsUHggKiAwLjI0O1xuICAgICAgY29uc3QgZXkgPSB5MiAtIHV5ICogY2VsbFB4ICogMC4yNDtcblxuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gZWRnZS5ibG9ja2VkQnlDaGFwZXJvbmVcbiAgICAgICAgPyAncmdiYSg1MiwgMjExLCAxNTMsIDAuNzUpJ1xuICAgICAgICA6IGByZ2JhKDI0NCwgNjMsIDk0LCAkeygwLjQ1ICsgdXJnZW5jeSAqIDAuNSkudG9GaXhlZCgyKX0pYDtcbiAgICAgIGN0eC5saW5lV2lkdGggPSBlZGdlLmJsb2NrZWRCeUNoYXBlcm9uZSA/IDEuOCA6IDIgKyB1cmdlbmN5ICogMS40O1xuICAgICAgY3R4LnNldExpbmVEYXNoKFs1LCA0XSk7XG4gICAgICBjdHgubGluZURhc2hPZmZzZXQgPSBkYXNoT2Zmc2V0O1xuXG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHgubW92ZVRvKHN4LCBzeSk7XG4gICAgICBjdHgubGluZVRvKGV4LCBleSk7XG4gICAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAgIC8vIEFycm93IGNoZXZyb24gYXQgdGFyZ2V0XG4gICAgICBjdHguc2V0TGluZURhc2goW10pO1xuICAgICAgY29uc3QgaGVhZCA9IDY7XG4gICAgICBjb25zdCBhbmdsZSA9IE1hdGguYXRhbjIoZHksIGR4KTtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5tb3ZlVG8oZXgsIGV5KTtcbiAgICAgIGN0eC5saW5lVG8oZXggLSBNYXRoLmNvcyhhbmdsZSAtIDAuNTUpICogaGVhZCwgZXkgLSBNYXRoLnNpbihhbmdsZSAtIDAuNTUpICogaGVhZCk7XG4gICAgICBjdHgubW92ZVRvKGV4LCBleSk7XG4gICAgICBjdHgubGluZVRvKGV4IC0gTWF0aC5jb3MoYW5nbGUgKyAwLjU1KSAqIGhlYWQsIGV5IC0gTWF0aC5zaW4oYW5nbGUgKyAwLjU1KSAqIGhlYWQpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgIH1cbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3VG9vbFByZXZpZXcoY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsIHNpbTogT3JpZ2FtaVNpbXVsYXRpb24pOiB2b2lkIHtcbiAgICBjb25zdCB7IG9yaWdpblgsIG9yaWdpblksIGNlbGxQeCB9ID0gdGhpcy5tZXRyaWNzO1xuICAgIGNvbnN0IHsgaG92ZXJSb3csIGhvdmVyQ29sLCBzZWxlY3RlZFRvb2wgfSA9IHNpbTtcblxuICAgIGN0eC5zYXZlKCk7XG4gICAgaWYgKHNlbGVjdGVkVG9vbCA9PT0gJ2NoYXBlcm9uZScpIHtcbiAgICAgIGNvbnN0IGNlbGxzID0gW1xuICAgICAgICBbaG92ZXJSb3csIGhvdmVyQ29sXSxcbiAgICAgICAgW2hvdmVyUm93IC0gMSwgaG92ZXJDb2xdLFxuICAgICAgICBbaG92ZXJSb3cgKyAxLCBob3ZlckNvbF0sXG4gICAgICAgIFtob3ZlclJvdywgaG92ZXJDb2wgLSAxXSxcbiAgICAgICAgW2hvdmVyUm93LCBob3ZlckNvbCArIDFdLFxuICAgICAgXTtcbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgY2VsbHMubGVuZ3RoOyBpKyspIHtcbiAgICAgICAgY29uc3QgW3IsIGNdID0gY2VsbHNbaV07XG4gICAgICAgIGlmIChyIDwgMCB8fCByID49IEdSSURfU0laRSB8fCBjIDwgMCB8fCBjID49IEdSSURfU0laRSkgY29udGludWU7XG4gICAgICAgIGN0eC5maWxsU3R5bGUgPSBpID09PSAwID8gJ3JnYmEoNTIsIDIxMSwgMTUzLCAwLjI0KScgOiAncmdiYSg1MiwgMjExLCAxNTMsIDAuMTEpJztcbiAgICAgICAgY3R4LnN0cm9rZVN0eWxlID0gaSA9PT0gMCA/ICcjMzRkMzk5JyA6ICdyZ2JhKDUyLCAyMTEsIDE1MywgMC41KSc7XG4gICAgICAgIGN0eC5saW5lV2lkdGggPSBpID09PSAwID8gMiA6IDE7XG4gICAgICAgIGN0eC5maWxsUmVjdChvcmlnaW5YICsgYyAqIGNlbGxQeCArIDEsIG9yaWdpblkgKyByICogY2VsbFB4ICsgMSwgY2VsbFB4IC0gMiwgY2VsbFB4IC0gMik7XG4gICAgICAgIGN0eC5zdHJva2VSZWN0KG9yaWdpblggKyBjICogY2VsbFB4ICsgMSwgb3JpZ2luWSArIHIgKiBjZWxsUHggKyAxLCBjZWxsUHggLSAyLCBjZWxsUHggLSAyKTtcbiAgICAgIH1cbiAgICB9IGVsc2UgaWYgKHNlbGVjdGVkVG9vbCA9PT0gJ2JhcnJpZXInKSB7XG4gICAgICBjb25zdCB4ID0gb3JpZ2luWCArIGhvdmVyQ29sICogY2VsbFB4O1xuICAgICAgY29uc3QgeSA9IG9yaWdpblkgKyBob3ZlclJvdyAqIGNlbGxQeDtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSAncmdiYSgyMDMsIDIxMywgMjI1LCAwLjIyKSc7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSAnI2UyZThmMCc7XG4gICAgICBjdHgubGluZVdpZHRoID0gMjtcbiAgICAgIGN0eC5maWxsUmVjdCh4ICsgMSwgeSArIDEsIGNlbGxQeCAtIDIsIGNlbGxQeCAtIDIpO1xuICAgICAgY3R4LnN0cm9rZVJlY3QoeCArIDEsIHkgKyAxLCBjZWxsUHggLSAyLCBjZWxsUHggLSAyKTtcbiAgICB9IGVsc2UgaWYgKHNlbGVjdGVkVG9vbCA9PT0gJ3RoZXJtYWwnKSB7XG4gICAgICBjb25zdCBjeCA9IG9yaWdpblggKyAoaG92ZXJDb2wgKyAwLjUpICogY2VsbFB4O1xuICAgICAgY29uc3QgY3kgPSBvcmlnaW5ZICsgKGhvdmVyUm93ICsgMC41KSAqIGNlbGxQeDtcbiAgICAgIGNvbnN0IHJhZCA9IFRIRVJNQUxfUkFESVVTX1RJTEVTICogY2VsbFB4O1xuICAgICAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDI0NiwgMTczLCA4NSwgMC4xMSknO1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMjQ2LCAxNzMsIDg1LCAwLjg1KSc7XG4gICAgICBjdHgubGluZVdpZHRoID0gMjtcbiAgICAgIGN0eC5zZXRMaW5lRGFzaChbNywgNV0pO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYyhjeCwgY3ksIHJhZCwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgIGN0eC5zZXRMaW5lRGFzaChbXSk7XG4gICAgfSBlbHNlIGlmIChzZWxlY3RlZFRvb2wgPT09ICdwdXJnZScpIHtcbiAgICAgIGZvciAobGV0IGRyID0gLTE7IGRyIDw9IDE7IGRyKyspIHtcbiAgICAgICAgZm9yIChsZXQgZGMgPSAtMTsgZGMgPD0gMTsgZGMrKykge1xuICAgICAgICAgIGNvbnN0IHIgPSBob3ZlclJvdyArIGRyO1xuICAgICAgICAgIGNvbnN0IGMgPSBob3ZlckNvbCArIGRjO1xuICAgICAgICAgIGlmIChyIDwgMCB8fCByID49IEdSSURfU0laRSB8fCBjIDwgMCB8fCBjID49IEdSSURfU0laRSkgY29udGludWU7XG4gICAgICAgICAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDI0NCwgNjMsIDk0LCAwLjIpJztcbiAgICAgICAgICBjdHguc3Ryb2tlU3R5bGUgPSAnI2Y0M2Y1ZSc7XG4gICAgICAgICAgY3R4LmxpbmVXaWR0aCA9IDEuNjtcbiAgICAgICAgICBjdHguZmlsbFJlY3Qob3JpZ2luWCArIGMgKiBjZWxsUHggKyAxLCBvcmlnaW5ZICsgciAqIGNlbGxQeCArIDEsIGNlbGxQeCAtIDIsIGNlbGxQeCAtIDIpO1xuICAgICAgICAgIGN0eC5zdHJva2VSZWN0KG9yaWdpblggKyBjICogY2VsbFB4ICsgMSwgb3JpZ2luWSArIHIgKiBjZWxsUHggKyAxLCBjZWxsUHggLSAyLCBjZWxsUHggLSAyKTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3UG9seWdvblJpcHBsZShcbiAgICBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCxcbiAgICBjeDogbnVtYmVyLFxuICAgIGN5OiBudW1iZXIsXG4gICAgcmFkaXVzOiBudW1iZXIsXG4gICAgc2lkZXM6IG51bWJlcixcbiAgICBjb2xvcjogc3RyaW5nLFxuICAgIGFscGhhOiBudW1iZXIsXG4gICAgbGluZVdpZHRoOiBudW1iZXJcbiAgKTogdm9pZCB7XG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHguZ2xvYmFsQWxwaGEgPSBhbHBoYTtcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSBjb2xvcjtcbiAgICBjdHgubGluZVdpZHRoID0gbGluZVdpZHRoO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8PSBzaWRlczsgaSsrKSB7XG4gICAgICBjb25zdCBhID0gKE1hdGguUEkgKiAyICogaSkgLyBzaWRlcyArIE1hdGguUEkgLyBzaWRlcztcbiAgICAgIGNvbnN0IHB4ID0gY3ggKyBNYXRoLmNvcyhhKSAqIHJhZGl1cztcbiAgICAgIGNvbnN0IHB5ID0gY3kgKyBNYXRoLnNpbihhKSAqIHJhZGl1cztcbiAgICAgIGlmIChpID09PSAwKSBjdHgubW92ZVRvKHB4LCBweSk7XG4gICAgICBlbHNlIGN0eC5saW5lVG8ocHgsIHB5KTtcbiAgICB9XG4gICAgY3R4LnN0cm9rZSgpO1xuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlckVuZXJneUxhbmRzY2FwZShzaW06IE9yaWdhbWlTaW11bGF0aW9uKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLmxhbmRzY2FwZUN0eCB8fCAhdGhpcy5sYW5kc2NhcGVDYW52YXMpIHJldHVybjtcbiAgICBjb25zdCBsY3R4ID0gdGhpcy5sYW5kc2NhcGVDdHg7XG4gICAgY29uc3QgdyA9IHRoaXMubGFuZHNjYXBlQ2FudmFzLndpZHRoO1xuICAgIGNvbnN0IGggPSB0aGlzLmxhbmRzY2FwZUNhbnZhcy5oZWlnaHQ7XG4gICAgbGN0eC5jbGVhclJlY3QoMCwgMCwgdywgaCk7XG5cbiAgICAvLyBSZWZlcmVuY2UgdGhyZXNob2xkIGxpbmUgKDI1JSBzdGFiaWxpdHkpXG4gICAgY29uc3QgdGhyZXNoWSA9IGggLSAoMjUgLyAxMDApICogKGggLSA2KSAtIDM7XG4gICAgbGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDI0NCwgNjMsIDk0LCAwLjQpJztcbiAgICBsY3R4LmxpbmVXaWR0aCA9IDE7XG4gICAgbGN0eC5iZWdpblBhdGgoKTtcbiAgICBsY3R4Lm1vdmVUbygwLCB0aHJlc2hZKTtcbiAgICBsY3R4LmxpbmVUbyh3LCB0aHJlc2hZKTtcbiAgICBsY3R4LnN0cm9rZSgpO1xuXG4gICAgY29uc3QgaGlzdCA9IHNpbS5lbmVyZ3lIaXN0b3J5O1xuICAgIGlmIChoaXN0Lmxlbmd0aCA8IDIpIHJldHVybjtcblxuICAgIGxjdHguc3Ryb2tlU3R5bGUgPSBzaW0uc3RhYmlsaXR5ID49IDU1ID8gJyMzOGQ5YzAnIDogc2ltLnN0YWJpbGl0eSA+PSAzOCA/ICcjZjZhZDU1JyA6ICcjZjQzZjVlJztcbiAgICBsY3R4LmxpbmVXaWR0aCA9IDEuODtcbiAgICBsY3R4LmJlZ2luUGF0aCgpO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgaGlzdC5sZW5ndGg7IGkrKykge1xuICAgICAgY29uc3QgeCA9IChpIC8gKGhpc3QubGVuZ3RoIC0gMSkpICogKHcgLSA0KSArIDI7XG4gICAgICBjb25zdCB5ID0gaCAtIChoaXN0W2ldIC8gMTAwKSAqIChoIC0gNikgLSAzO1xuICAgICAgaWYgKGkgPT09IDApIGxjdHgubW92ZVRvKHgsIHkpO1xuICAgICAgZWxzZSBsY3R4LmxpbmVUbyh4LCB5KTtcbiAgICB9XG4gICAgbGN0eC5zdHJva2UoKTtcbiAgfVxufVxuIiwgImltcG9ydCB7XG4gIENIQVBFUk9ORV9NQVhfQ0hBUkdFUyxcbiAgR1JJRF9TSVpFLFxuICBJTklUSUFMX0VORVJHWSxcbiAgSU5JVElBTF9QVVJHRV9DSEFSR0VTLFxuICBNQVhfRU5FUkdZLFxuICBTVEFCSUxJVFlfRkFJTF9USFJFU0hPTEQsXG4gIFRIRVJNQUxfQ09PTERPV05fU0VDT05EUyxcbiAgVEhFUk1BTF9SQURJVVNfVElMRVMsXG4gIFRPT0xfQ09ORklHLFxufSBmcm9tICcuL2NvbnN0YW50cyc7XG5pbXBvcnQgdHlwZSB7XG4gIEF1ZGlvQ3VlLFxuICBGbG9hdGluZ0xhYmVsLFxuICBHYW1lU3RhdGVTbmFwc2hvdCxcbiAgUmlwcGxlVmZ4LFxuICBTY3JlZW5TdGF0ZSxcbiAgU2hhcmRQYXJ0aWNsZSxcbiAgVGVsZWdyYXBoRWRnZSxcbiAgVGlsZSxcbiAgVGlsZUtpbmQsXG4gIFRvb2xJZCxcbn0gZnJvbSAnLi90eXBlcyc7XG5cbmNvbnN0IE9SVEhPX0RJUlM6IFJlYWRvbmx5QXJyYXk8W251bWJlciwgbnVtYmVyXT4gPSBbXG4gIFstMSwgMF0sXG4gIFsxLCAwXSxcbiAgWzAsIC0xXSxcbiAgWzAsIDFdLFxuXTtcblxuZXhwb3J0IGNsYXNzIE9yaWdhbWlTaW11bGF0aW9uIHtcbiAgcHVibGljIHNjcmVlbjogU2NyZWVuU3RhdGUgPSAndGl0bGUnO1xuICBwdWJsaWMgcGF1c2VkID0gZmFsc2U7XG4gIHB1YmxpYyBncmlkOiBUaWxlW11bXSA9IFtdO1xuICBwdWJsaWMgdGVsZWdyYXBoczogVGVsZWdyYXBoRWRnZVtdID0gW107XG4gIHB1YmxpYyByaXBwbGVzOiBSaXBwbGVWZnhbXSA9IFtdO1xuICBwdWJsaWMgcGFydGljbGVzOiBTaGFyZFBhcnRpY2xlW10gPSBbXTtcbiAgcHVibGljIGxhYmVsczogRmxvYXRpbmdMYWJlbFtdID0gW107XG4gIHB1YmxpYyBlbmVyZ3lIaXN0b3J5OiBudW1iZXJbXSA9IFtdO1xuXG4gIHB1YmxpYyBzY29yZSA9IDA7XG4gIHB1YmxpYyBiZXN0U2NvcmUgPSAwO1xuICBwdWJsaWMgd2F2ZSA9IDE7XG4gIHB1YmxpYyB3YXZlVGlja3NSZW1haW5pbmcgPSA2O1xuICBwdWJsaWMgdG90YWxUaWNrcyA9IDA7XG4gIHB1YmxpYyBlbmVyZ3kgPSBJTklUSUFMX0VORVJHWTtcbiAgcHVibGljIHB1cmdlQ2hhcmdlcyA9IElOSVRJQUxfUFVSR0VfQ0hBUkdFUztcbiAgcHVibGljIHRoZXJtYWxDb29sZG93biA9IDA7XG4gIHB1YmxpYyBzZWxlY3RlZFRvb2w6IFRvb2xJZCA9ICdjaGFwZXJvbmUnO1xuICBwdWJsaWMgcmVmb2xkZWRDb3VudCA9IDA7XG4gIHB1YmxpYyBzdGFiaWxpdHkgPSAxMDA7XG4gIHB1YmxpYyBnYW1lT3ZlclJlYXNvbiA9ICcnO1xuXG4gIHB1YmxpYyBob3ZlclJvdyA9IDM7XG4gIHB1YmxpYyBob3ZlckNvbCA9IDM7XG4gIHB1YmxpYyBwb2ludGVyT25HcmlkID0gZmFsc2U7XG5cbiAgcHVibGljIHRpbWUgPSAwO1xuICBwdWJsaWMgdGlja1RpbWVyID0gMDtcbiAgcHVibGljIHRpY2tEdXJhdGlvbiA9IDMuNDtcbiAgcHVibGljIHNjcmVlblNoYWtlID0gMDtcbiAgcHVibGljIGJhbm5lclRleHQgPSAnJztcbiAgcHVibGljIGJhbm5lclRpbWVyID0gMDtcblxuICBwcml2YXRlIHJuZ1N0YXRlID0gMTMzNztcbiAgcHJpdmF0ZSBvbkF1ZGlvOiAoY3VlOiBBdWRpb0N1ZSkgPT4gdm9pZDtcbiAgcHJpdmF0ZSBvblN0YXRlQ2hhbmdlOiAoKSA9PiB2b2lkO1xuXG4gIGNvbnN0cnVjdG9yKG9uQXVkaW86IChjdWU6IEF1ZGlvQ3VlKSA9PiB2b2lkLCBvblN0YXRlQ2hhbmdlOiAoKSA9PiB2b2lkKSB7XG4gICAgdGhpcy5vbkF1ZGlvID0gb25BdWRpbztcbiAgICB0aGlzLm9uU3RhdGVDaGFuZ2UgPSBvblN0YXRlQ2hhbmdlO1xuICAgIHRoaXMuaW5pdFRpdGxlQm9hcmQoKTtcbiAgfVxuXG4gIHByaXZhdGUgbmV4dFJhbmQoKTogbnVtYmVyIHtcbiAgICAvLyBNdWxiZXJyeTMyIGRldGVybWluaXN0aWMgUFJOR1xuICAgIHRoaXMucm5nU3RhdGUgPSAodGhpcy5ybmdTdGF0ZSArIDB4NmQyYjc5ZjUpIHwgMDtcbiAgICBsZXQgdCA9IE1hdGguaW11bCh0aGlzLnJuZ1N0YXRlIF4gKHRoaXMucm5nU3RhdGUgPj4+IDE1KSwgMSB8IHRoaXMucm5nU3RhdGUpO1xuICAgIHQgPSAodCArIE1hdGguaW11bCh0IF4gKHQgPj4+IDcpLCA2MSB8IHQpKSBeIHQ7XG4gICAgcmV0dXJuICgodCBeICh0ID4+PiAxNCkpID4+PiAwKSAvIDQyOTQ5NjcyOTY7XG4gIH1cblxuICBwcml2YXRlIGNyZWF0ZUZyZXNoR3JpZCgpOiBUaWxlW11bXSB7XG4gICAgY29uc3QgZzogVGlsZVtdW10gPSBbXTtcbiAgICBmb3IgKGxldCByID0gMDsgciA8IEdSSURfU0laRTsgcisrKSB7XG4gICAgICBjb25zdCByb3c6IFRpbGVbXSA9IFtdO1xuICAgICAgZm9yIChsZXQgYyA9IDA7IGMgPCBHUklEX1NJWkU7IGMrKykge1xuICAgICAgICByb3cucHVzaCh7XG4gICAgICAgICAgcm93OiByLFxuICAgICAgICAgIGNvbDogYyxcbiAgICAgICAgICBraW5kOiAnbm9ybWFsJyxcbiAgICAgICAgICBwaGFzZTogKHIgKiAwLjY1ICsgYyAqIDAuODUpICUgKE1hdGguUEkgKiAyKSxcbiAgICAgICAgICBmb2xkQW5pbTogMSxcbiAgICAgICAgICBzdHJlc3NUaWNrczogMCxcbiAgICAgICAgICBzdHVuVGlja3M6IDAsXG4gICAgICAgICAgaGVhbFByb2dyZXNzOiAwLFxuICAgICAgICAgIHByaW9uQWdlOiAwLFxuICAgICAgICAgIGNoYXJnZXM6IDAsXG4gICAgICAgICAgZmxhc2g6IDAsXG4gICAgICAgICAgdmFyaWFudDogKHIgKiAzICsgYyAqIDUpICUgNCxcbiAgICAgICAgfSk7XG4gICAgICB9XG4gICAgICBnLnB1c2gocm93KTtcbiAgICB9XG4gICAgcmV0dXJuIGc7XG4gIH1cblxuICBwdWJsaWMgaW5pdFRpdGxlQm9hcmQoKTogdm9pZCB7XG4gICAgdGhpcy5zY3JlZW4gPSAndGl0bGUnO1xuICAgIHRoaXMucGF1c2VkID0gZmFsc2U7XG4gICAgdGhpcy5ybmdTdGF0ZSA9IDcyMjE7XG4gICAgdGhpcy5ncmlkID0gdGhpcy5jcmVhdGVGcmVzaEdyaWQoKTtcbiAgICAvLyBEZWNvcmF0aXZlIGxpdmUgb3JpZ2FtaSBjb21wb3NpdGlvbiBmb3IgdGhlIHRpdGxlIGJhY2tkcm9wXG4gICAgdGhpcy5zZXRUaWxlS2luZCh0aGlzLmdyaWRbMl1bMl0sICdwcmlvbicsIGZhbHNlKTtcbiAgICB0aGlzLnNldFRpbGVLaW5kKHRoaXMuZ3JpZFsyXVszXSwgJ3N0cmVzc2VkJywgZmFsc2UpO1xuICAgIHRoaXMuc2V0VGlsZUtpbmQodGhpcy5ncmlkWzVdWzVdLCAncHJpb24nLCBmYWxzZSk7XG4gICAgdGhpcy5zZXRUaWxlS2luZCh0aGlzLmdyaWRbNF1bNV0sICdjaGFwZXJvbmUnLCBmYWxzZSk7XG4gICAgdGhpcy5zZXRUaWxlS2luZCh0aGlzLmdyaWRbM11bNF0sICdiYXJyaWVyJywgZmFsc2UpO1xuICAgIHRoaXMuZW5lcmd5SGlzdG9yeSA9IG5ldyBBcnJheSgyOCkuZmlsbCg4Nik7XG4gICAgdGhpcy5yZWNvbXB1dGVUZWxlZ3JhcGhzKCk7XG4gICAgdGhpcy5yZWNvbXB1dGVTdGFiaWxpdHkoKTtcbiAgfVxuXG4gIHB1YmxpYyBzdGFydE5ld0dhbWUoKTogdm9pZCB7XG4gICAgdGhpcy5zY3JlZW4gPSAncGxheWluZyc7XG4gICAgdGhpcy5wYXVzZWQgPSBmYWxzZTtcbiAgICB0aGlzLnJuZ1N0YXRlID0gKERhdGUubm93KCkgJiAweGZmZmZmZmYpIF4gMHg1MWE3O1xuICAgIHRoaXMuZ3JpZCA9IHRoaXMuY3JlYXRlRnJlc2hHcmlkKCk7XG4gICAgdGhpcy5yaXBwbGVzID0gW107XG4gICAgdGhpcy5wYXJ0aWNsZXMgPSBbXTtcbiAgICB0aGlzLmxhYmVscyA9IFtdO1xuXG4gICAgdGhpcy5zY29yZSA9IDA7XG4gICAgdGhpcy53YXZlID0gMTtcbiAgICB0aGlzLndhdmVUaWNrc1JlbWFpbmluZyA9IDY7XG4gICAgdGhpcy50b3RhbFRpY2tzID0gMDtcbiAgICB0aGlzLmVuZXJneSA9IElOSVRJQUxfRU5FUkdZO1xuICAgIHRoaXMucHVyZ2VDaGFyZ2VzID0gSU5JVElBTF9QVVJHRV9DSEFSR0VTO1xuICAgIHRoaXMudGhlcm1hbENvb2xkb3duID0gMDtcbiAgICB0aGlzLnNlbGVjdGVkVG9vbCA9ICdjaGFwZXJvbmUnO1xuICAgIHRoaXMucmVmb2xkZWRDb3VudCA9IDA7XG4gICAgdGhpcy50aWNrRHVyYXRpb24gPSAzLjU7XG4gICAgdGhpcy50aWNrVGltZXIgPSAwO1xuICAgIHRoaXMuc2NyZWVuU2hha2UgPSAwO1xuICAgIHRoaXMuZ2FtZU92ZXJSZWFzb24gPSAnJztcbiAgICB0aGlzLmVuZXJneUhpc3RvcnkgPSBuZXcgQXJyYXkoMjgpLmZpbGwoOTUpO1xuXG4gICAgLy8gU2VlZCAyIHdlbGwtc3BhY2VkIGluaXRpYWwgcHJpb24gc2VlZHNcbiAgICB0aGlzLnNlZWRQcmlvbnMoMiwgdHJ1ZSk7XG4gICAgdGhpcy5yZWNvbXB1dGVUZWxlZ3JhcGhzKCk7XG4gICAgdGhpcy5yZWNvbXB1dGVTdGFiaWxpdHkoKTtcbiAgICB0aGlzLnNob3dCYW5uZXIoJ1dBVkUgMDEgXHUyMDE0IENPTlRBSU4gVEhFIE1JU0ZPTEQnLCAyLjQpO1xuICAgIHRoaXMub25BdWRpbygncGFwZXJfZm9sZCcpO1xuICAgIHRoaXMub25TdGF0ZUNoYW5nZSgpO1xuICB9XG5cbiAgcHVibGljIHNob3dCYW5uZXIodGV4dDogc3RyaW5nLCBkdXJhdGlvbiA9IDIuMCk6IHZvaWQge1xuICAgIHRoaXMuYmFubmVyVGV4dCA9IHRleHQ7XG4gICAgdGhpcy5iYW5uZXJUaW1lciA9IGR1cmF0aW9uO1xuICB9XG5cbiAgcHJpdmF0ZSBzZXRUaWxlS2luZCh0aWxlOiBUaWxlLCBraW5kOiBUaWxlS2luZCwgYW5pbWF0ZSA9IHRydWUpOiB2b2lkIHtcbiAgICB0aWxlLmtpbmQgPSBraW5kO1xuICAgIHRpbGUuZm9sZEFuaW0gPSBhbmltYXRlID8gMCA6IDE7XG4gICAgdGlsZS5mbGFzaCA9IGFuaW1hdGUgPyAwLjkgOiAwO1xuICAgIGlmIChraW5kID09PSAnbm9ybWFsJykge1xuICAgICAgdGlsZS5zdHJlc3NUaWNrcyA9IDA7XG4gICAgICB0aWxlLnN0dW5UaWNrcyA9IDA7XG4gICAgICB0aWxlLmhlYWxQcm9ncmVzcyA9IDA7XG4gICAgICB0aWxlLnByaW9uQWdlID0gMDtcbiAgICAgIHRpbGUuY2hhcmdlcyA9IDA7XG4gICAgfSBlbHNlIGlmIChraW5kID09PSAnc3RyZXNzZWQnKSB7XG4gICAgICB0aWxlLnN0cmVzc1RpY2tzID0gMDtcbiAgICAgIHRpbGUuc3R1blRpY2tzID0gMDtcbiAgICAgIHRpbGUuaGVhbFByb2dyZXNzID0gMDtcbiAgICAgIHRpbGUucHJpb25BZ2UgPSAwO1xuICAgIH0gZWxzZSBpZiAoa2luZCA9PT0gJ3ByaW9uJykge1xuICAgICAgdGlsZS5zdHJlc3NUaWNrcyA9IDA7XG4gICAgICB0aWxlLnN0dW5UaWNrcyA9IDA7XG4gICAgICB0aWxlLmhlYWxQcm9ncmVzcyA9IDA7XG4gICAgICB0aWxlLnByaW9uQWdlID0gMDtcbiAgICB9IGVsc2UgaWYgKGtpbmQgPT09ICdjaGFwZXJvbmUnKSB7XG4gICAgICB0aWxlLmNoYXJnZXMgPSBDSEFQRVJPTkVfTUFYX0NIQVJHRVM7XG4gICAgICB0aWxlLnN0cmVzc1RpY2tzID0gMDtcbiAgICAgIHRpbGUuaGVhbFByb2dyZXNzID0gMDtcbiAgICB9IGVsc2UgaWYgKGtpbmQgPT09ICdiYXJyaWVyJykge1xuICAgICAgdGlsZS5zdHJlc3NUaWNrcyA9IDA7XG4gICAgICB0aWxlLmNoYXJnZXMgPSAwO1xuICAgIH0gZWxzZSBpZiAoa2luZCA9PT0gJ2FteWxvaWQnKSB7XG4gICAgICB0aWxlLnN0dW5UaWNrcyA9IDA7XG4gICAgICB0aWxlLmhlYWxQcm9ncmVzcyA9IDA7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBpbkJvdW5kcyhyOiBudW1iZXIsIGM6IG51bWJlcik6IGJvb2xlYW4ge1xuICAgIHJldHVybiByID49IDAgJiYgciA8IEdSSURfU0laRSAmJiBjID49IDAgJiYgYyA8IEdSSURfU0laRTtcbiAgfVxuXG4gIHByaXZhdGUgZ2V0TmVpZ2hib3JzKHI6IG51bWJlciwgYzogbnVtYmVyKTogVGlsZVtdIHtcbiAgICBjb25zdCBvdXQ6IFRpbGVbXSA9IFtdO1xuICAgIGZvciAoY29uc3QgW2RyLCBkY10gb2YgT1JUSE9fRElSUykge1xuICAgICAgY29uc3QgbnIgPSByICsgZHI7XG4gICAgICBjb25zdCBuYyA9IGMgKyBkYztcbiAgICAgIGlmICh0aGlzLmluQm91bmRzKG5yLCBuYykpIG91dC5wdXNoKHRoaXMuZ3JpZFtucl1bbmNdKTtcbiAgICB9XG4gICAgcmV0dXJuIG91dDtcbiAgfVxuXG4gIHByaXZhdGUgaXNTaGllbGRlZEJ5Q2hhcGVyb25lKHI6IG51bWJlciwgYzogbnVtYmVyKTogVGlsZSB8IG51bGwge1xuICAgIGZvciAoY29uc3QgbmIgb2YgdGhpcy5nZXROZWlnaGJvcnMociwgYykpIHtcbiAgICAgIGlmIChuYi5raW5kID09PSAnY2hhcGVyb25lJyAmJiBuYi5jaGFyZ2VzID4gMCkgcmV0dXJuIG5iO1xuICAgIH1cbiAgICByZXR1cm4gbnVsbDtcbiAgfVxuXG4gIHByaXZhdGUgc2VlZFByaW9ucyhjb3VudDogbnVtYmVyLCBrZWVwQ2VudHJhbCA9IGZhbHNlKTogdm9pZCB7XG4gICAgY29uc3QgY2FuZGlkYXRlczogVGlsZVtdID0gW107XG4gICAgZm9yIChsZXQgciA9IDA7IHIgPCBHUklEX1NJWkU7IHIrKykge1xuICAgICAgZm9yIChsZXQgYyA9IDA7IGMgPCBHUklEX1NJWkU7IGMrKykge1xuICAgICAgICBjb25zdCB0ID0gdGhpcy5ncmlkW3JdW2NdO1xuICAgICAgICBpZiAodC5raW5kICE9PSAnbm9ybWFsJykgY29udGludWU7XG4gICAgICAgIGlmIChrZWVwQ2VudHJhbCAmJiAociA9PT0gMCB8fCByID09PSBHUklEX1NJWkUgLSAxIHx8IGMgPT09IDAgfHwgYyA9PT0gR1JJRF9TSVpFIC0gMSkpIHtcbiAgICAgICAgICBjb250aW51ZTtcbiAgICAgICAgfVxuICAgICAgICAvLyBBdm9pZCBzcGF3bmluZyBkaXJlY3RseSBuZXh0IHRvIGEgY2hhcGVyb25lIGlmIHBvc3NpYmxlXG4gICAgICAgIGlmICh0aGlzLmlzU2hpZWxkZWRCeUNoYXBlcm9uZShyLCBjKSkgY29udGludWU7XG4gICAgICAgIGNhbmRpZGF0ZXMucHVzaCh0KTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBGYWxsYmFjayB0byBhbnkgbm9ybWFsIHRpbGUgaWYgZmlsdGVyZWQgbGlzdCBpcyB0b28gc21hbGxcbiAgICBpZiAoY2FuZGlkYXRlcy5sZW5ndGggPCBjb3VudCkge1xuICAgICAgZm9yIChsZXQgciA9IDA7IHIgPCBHUklEX1NJWkU7IHIrKykge1xuICAgICAgICBmb3IgKGxldCBjID0gMDsgYyA8IEdSSURfU0laRTsgYysrKSB7XG4gICAgICAgICAgY29uc3QgdCA9IHRoaXMuZ3JpZFtyXVtjXTtcbiAgICAgICAgICBpZiAodC5raW5kID09PSAnbm9ybWFsJyAmJiAhY2FuZGlkYXRlcy5pbmNsdWRlcyh0KSkgY2FuZGlkYXRlcy5wdXNoKHQpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuXG4gICAgY29uc3QgcGlja2VkOiBUaWxlW10gPSBbXTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IGNvdW50ICYmIGNhbmRpZGF0ZXMubGVuZ3RoID4gMDsgaSsrKSB7XG4gICAgICAvLyBQaWNrIGNhbmRpZGF0ZSBmYXJ0aGVzdCBmcm9tIGFscmVhZHktcGlja2VkIHNlZWRzIGZvciBpbnRlcmVzdGluZyBzcHJlYWRcbiAgICAgIGxldCBiZXN0SWR4ID0gTWF0aC5mbG9vcih0aGlzLm5leHRSYW5kKCkgKiBjYW5kaWRhdGVzLmxlbmd0aCk7XG4gICAgICBpZiAocGlja2VkLmxlbmd0aCA+IDApIHtcbiAgICAgICAgbGV0IGJlc3REaXN0ID0gLTE7XG4gICAgICAgIGZvciAobGV0IGsgPSAwOyBrIDwgTWF0aC5taW4oOCwgY2FuZGlkYXRlcy5sZW5ndGgpOyBrKyspIHtcbiAgICAgICAgICBjb25zdCBpZHggPSBNYXRoLmZsb29yKHRoaXMubmV4dFJhbmQoKSAqIGNhbmRpZGF0ZXMubGVuZ3RoKTtcbiAgICAgICAgICBjb25zdCBjYW5kID0gY2FuZGlkYXRlc1tpZHhdO1xuICAgICAgICAgIGxldCBtaW5EID0gOTk5O1xuICAgICAgICAgIGZvciAoY29uc3QgcCBvZiBwaWNrZWQpIHtcbiAgICAgICAgICAgIG1pbkQgPSBNYXRoLm1pbihtaW5ELCBNYXRoLmFicyhwLnJvdyAtIGNhbmQucm93KSArIE1hdGguYWJzKHAuY29sIC0gY2FuZC5jb2wpKTtcbiAgICAgICAgICB9XG4gICAgICAgICAgaWYgKG1pbkQgPiBiZXN0RGlzdCkge1xuICAgICAgICAgICAgYmVzdERpc3QgPSBtaW5EO1xuICAgICAgICAgICAgYmVzdElkeCA9IGlkeDtcbiAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICAgIGNvbnN0IGNob3NlbiA9IGNhbmRpZGF0ZXMuc3BsaWNlKGJlc3RJZHgsIDEpWzBdO1xuICAgICAgdGhpcy5zZXRUaWxlS2luZChjaG9zZW4sICdwcmlvbicsIHRydWUpO1xuICAgICAgcGlja2VkLnB1c2goY2hvc2VuKTtcbiAgICAgIHRoaXMuc3Bhd25SaXBwbGUoY2hvc2VuLmNvbCArIDAuNSwgY2hvc2VuLnJvdyArIDAuNSwgMS4zNSwgJyNmNDNmNWUnLCAzLCAyLjIpO1xuICAgICAgdGhpcy5zcGF3blNoYXJkcyhjaG9zZW4uY29sICsgMC41LCBjaG9zZW4ucm93ICsgMC41LCAnI2Y0M2Y1ZScsIDcpO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBzZWxlY3RUb29sKHRvb2w6IFRvb2xJZCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnNlbGVjdGVkVG9vbCAhPT0gdG9vbCkge1xuICAgICAgdGhpcy5zZWxlY3RlZFRvb2wgPSB0b29sO1xuICAgICAgdGhpcy5vbkF1ZGlvKCdjbGljaycpO1xuICAgICAgdGhpcy5vblN0YXRlQ2hhbmdlKCk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIGFjdEF0KHJvdzogbnVtYmVyLCBjb2w6IG51bWJlcik6IGJvb2xlYW4ge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMucGF1c2VkKSByZXR1cm4gZmFsc2U7XG4gICAgaWYgKCF0aGlzLmluQm91bmRzKHJvdywgY29sKSkgcmV0dXJuIGZhbHNlO1xuXG4gICAgY29uc3QgdGlsZSA9IHRoaXMuZ3JpZFtyb3ddW2NvbF07XG4gICAgY29uc3QgY2ZnID0gVE9PTF9DT05GSUdbdGhpcy5zZWxlY3RlZFRvb2xdO1xuXG4gICAgaWYgKHRoaXMuc2VsZWN0ZWRUb29sID09PSAnY2hhcGVyb25lJykge1xuICAgICAgaWYgKHRpbGUua2luZCAhPT0gJ25vcm1hbCcgJiYgdGlsZS5raW5kICE9PSAnc3RyZXNzZWQnICYmIHRpbGUua2luZCAhPT0gJ2JhcnJpZXInKSB7XG4gICAgICAgIHRoaXMuYWRkTGFiZWwocm93LCBjb2wsICdCTE9DS0VEJywgJyNmNmFkNTUnKTtcbiAgICAgICAgcmV0dXJuIGZhbHNlO1xuICAgICAgfVxuICAgICAgaWYgKHRoaXMuZW5lcmd5IDwgY2ZnLmNvc3QpIHtcbiAgICAgICAgdGhpcy5hZGRMYWJlbChyb3csIGNvbCwgJ0xPVyBBVFAnLCAnI2Y2YWQ1NScpO1xuICAgICAgICByZXR1cm4gZmFsc2U7XG4gICAgICB9XG4gICAgICB0aGlzLmVuZXJneSAtPSBjZmcuY29zdDtcbiAgICAgIHRoaXMuc2V0VGlsZUtpbmQodGlsZSwgJ2NoYXBlcm9uZScsIHRydWUpO1xuICAgICAgdGhpcy5zcGF3blJpcHBsZShjb2wgKyAwLjUsIHJvdyArIDAuNSwgMS42NSwgJyMzNGQzOTknLCA0LCAyLjUpO1xuICAgICAgdGhpcy5zcGF3blNoYXJkcyhjb2wgKyAwLjUsIHJvdyArIDAuNSwgJyM2ZWU3YjcnLCAxMCk7XG4gICAgICB0aGlzLmFkZExhYmVsKHJvdywgY29sLCAnQ0hBUEVST05FJywgJyMzNGQzOTknKTtcbiAgICAgIHRoaXMub25BdWRpbygnY2hhcGVyb25lJyk7XG4gICAgICB0aGlzLnJlY29tcHV0ZVRlbGVncmFwaHMoKTtcbiAgICAgIHRoaXMucmVjb21wdXRlU3RhYmlsaXR5KCk7XG4gICAgICB0aGlzLm9uU3RhdGVDaGFuZ2UoKTtcbiAgICAgIHJldHVybiB0cnVlO1xuICAgIH1cblxuICAgIGlmICh0aGlzLnNlbGVjdGVkVG9vbCA9PT0gJ2JhcnJpZXInKSB7XG4gICAgICBpZiAodGlsZS5raW5kICE9PSAnbm9ybWFsJyAmJiB0aWxlLmtpbmQgIT09ICdzdHJlc3NlZCcpIHtcbiAgICAgICAgdGhpcy5hZGRMYWJlbChyb3csIGNvbCwgJ0lOVkFMSUQnLCAnIzk0YTNiOCcpO1xuICAgICAgICByZXR1cm4gZmFsc2U7XG4gICAgICB9XG4gICAgICBpZiAodGhpcy5lbmVyZ3kgPCBjZmcuY29zdCkge1xuICAgICAgICB0aGlzLmFkZExhYmVsKHJvdywgY29sLCAnTE9XIEFUUCcsICcjZjZhZDU1Jyk7XG4gICAgICAgIHJldHVybiBmYWxzZTtcbiAgICAgIH1cbiAgICAgIHRoaXMuZW5lcmd5IC09IGNmZy5jb3N0O1xuICAgICAgdGhpcy5zZXRUaWxlS2luZCh0aWxlLCAnYmFycmllcicsIHRydWUpO1xuICAgICAgdGhpcy5zcGF3blJpcHBsZShjb2wgKyAwLjUsIHJvdyArIDAuNSwgMS4xNSwgJyNjYmQ1ZTEnLCA0LCAyLjApO1xuICAgICAgdGhpcy5zcGF3blNoYXJkcyhjb2wgKyAwLjUsIHJvdyArIDAuNSwgJyNjYmQ1ZTEnLCA4KTtcbiAgICAgIHRoaXMuYWRkTGFiZWwocm93LCBjb2wsICdJU09MQVRFRCcsICcjZTJlOGYwJyk7XG4gICAgICB0aGlzLm9uQXVkaW8oJ2JhcnJpZXInKTtcbiAgICAgIHRoaXMucmVjb21wdXRlVGVsZWdyYXBocygpO1xuICAgICAgdGhpcy5yZWNvbXB1dGVTdGFiaWxpdHkoKTtcbiAgICAgIHRoaXMub25TdGF0ZUNoYW5nZSgpO1xuICAgICAgcmV0dXJuIHRydWU7XG4gICAgfVxuXG4gICAgaWYgKHRoaXMuc2VsZWN0ZWRUb29sID09PSAndGhlcm1hbCcpIHtcbiAgICAgIHJldHVybiB0aGlzLnRyaWdnZXJUaGVybWFsUHVsc2Uocm93LCBjb2wpO1xuICAgIH1cblxuICAgIGlmICh0aGlzLnNlbGVjdGVkVG9vbCA9PT0gJ3B1cmdlJykge1xuICAgICAgcmV0dXJuIHRoaXMudHJpZ2dlckdyaWRQdXJnZShyb3csIGNvbCk7XG4gICAgfVxuXG4gICAgcmV0dXJuIGZhbHNlO1xuICB9XG5cbiAgcHVibGljIHRyaWdnZXJUaGVybWFsUHVsc2UoY2VudGVyUm93OiBudW1iZXIsIGNlbnRlckNvbDogbnVtYmVyKTogYm9vbGVhbiB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5wYXVzZWQpIHJldHVybiBmYWxzZTtcbiAgICBpZiAodGhpcy50aGVybWFsQ29vbGRvd24gPiAwKSB7XG4gICAgICB0aGlzLmFkZExhYmVsKGNlbnRlclJvdywgY2VudGVyQ29sLCBgQ0QgJHtNYXRoLmNlaWwodGhpcy50aGVybWFsQ29vbGRvd24pfXNgLCAnI2Y2YWQ1NScpO1xuICAgICAgcmV0dXJuIGZhbHNlO1xuICAgIH1cbiAgICBjb25zdCBjb3N0ID0gVE9PTF9DT05GSUcudGhlcm1hbC5jb3N0O1xuICAgIGlmICh0aGlzLmVuZXJneSA8IGNvc3QpIHtcbiAgICAgIHRoaXMuYWRkTGFiZWwoY2VudGVyUm93LCBjZW50ZXJDb2wsICdMT1cgQVRQJywgJyNmNmFkNTUnKTtcbiAgICAgIHJldHVybiBmYWxzZTtcbiAgICB9XG5cbiAgICB0aGlzLmVuZXJneSAtPSBjb3N0O1xuICAgIHRoaXMudGhlcm1hbENvb2xkb3duID0gVEhFUk1BTF9DT09MRE9XTl9TRUNPTkRTO1xuICAgIC8vIFNsb3cgZG93biB0aGUgbmV4dCBmb2xkIGNhc2NhZGUgc2xpZ2h0bHlcbiAgICB0aGlzLnRpY2tUaW1lciA9IE1hdGgubWF4KDAsIHRoaXMudGlja1RpbWVyIC0gMS42KTtcblxuICAgIGxldCBhZmZlY3RlZCA9IDA7XG4gICAgZm9yIChsZXQgciA9IDA7IHIgPCBHUklEX1NJWkU7IHIrKykge1xuICAgICAgZm9yIChsZXQgYyA9IDA7IGMgPCBHUklEX1NJWkU7IGMrKykge1xuICAgICAgICBjb25zdCBkaXN0ID0gTWF0aC5oeXBvdChyIC0gY2VudGVyUm93LCBjIC0gY2VudGVyQ29sKTtcbiAgICAgICAgaWYgKGRpc3QgPD0gVEhFUk1BTF9SQURJVVNfVElMRVMpIHtcbiAgICAgICAgICBjb25zdCB0ID0gdGhpcy5ncmlkW3JdW2NdO1xuICAgICAgICAgIHQuZmxhc2ggPSAxO1xuICAgICAgICAgIGlmICh0LmtpbmQgPT09ICdzdHJlc3NlZCcpIHtcbiAgICAgICAgICAgIHRoaXMuc2V0VGlsZUtpbmQodCwgJ25vcm1hbCcsIHRydWUpO1xuICAgICAgICAgICAgYWZmZWN0ZWQrKztcbiAgICAgICAgICAgIHRoaXMuc2NvcmUgKz0gMTU7XG4gICAgICAgICAgfSBlbHNlIGlmICh0LmtpbmQgPT09ICdwcmlvbicpIHtcbiAgICAgICAgICAgIHQuc3R1blRpY2tzID0gTWF0aC5tYXgodC5zdHVuVGlja3MsIDIpO1xuICAgICAgICAgICAgdC5oZWFsUHJvZ3Jlc3MgKz0gMTtcbiAgICAgICAgICAgIGFmZmVjdGVkKys7XG4gICAgICAgICAgICB0aGlzLnNjb3JlICs9IDIwO1xuICAgICAgICAgICAgdGhpcy5zcGF3blNoYXJkcyhjICsgMC41LCByICsgMC41LCAnI2Y2YWQ1NScsIDYpO1xuICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cblxuICAgIHRoaXMuc3Bhd25SaXBwbGUoY2VudGVyQ29sICsgMC41LCBjZW50ZXJSb3cgKyAwLjUsIFRIRVJNQUxfUkFESVVTX1RJTEVTICsgMC41LCAnI2Y2YWQ1NScsIDgsIDMuNSk7XG4gICAgdGhpcy5zcGF3blJpcHBsZShjZW50ZXJDb2wgKyAwLjUsIGNlbnRlclJvdyArIDAuNSwgVEhFUk1BTF9SQURJVVNfVElMRVMgKiAwLjcsICcjMzhkOWMwJywgNiwgMi4yKTtcbiAgICB0aGlzLnNjcmVlblNoYWtlID0gTWF0aC5tYXgodGhpcy5zY3JlZW5TaGFrZSwgMC4yNSk7XG4gICAgdGhpcy5hZGRMYWJlbChcbiAgICAgIGNlbnRlclJvdyxcbiAgICAgIGNlbnRlckNvbCxcbiAgICAgIGFmZmVjdGVkID4gMCA/IGBTQ0FUVEVSIHgke2FmZmVjdGVkfWAgOiAnVEhFUk1BTCBQVUxTRScsXG4gICAgICAnI2Y2YWQ1NSdcbiAgICApO1xuICAgIHRoaXMub25BdWRpbygndGhlcm1hbCcpO1xuICAgIHRoaXMucmVjb21wdXRlVGVsZWdyYXBocygpO1xuICAgIHRoaXMucmVjb21wdXRlU3RhYmlsaXR5KCk7XG4gICAgdGhpcy5vblN0YXRlQ2hhbmdlKCk7XG4gICAgcmV0dXJuIHRydWU7XG4gIH1cblxuICBwdWJsaWMgdHJpZ2dlclRoZXJtYWxBdEJlc3RUYXJnZXQoKTogYm9vbGVhbiB7XG4gICAgaWYgKHRoaXMucG9pbnRlck9uR3JpZCkge1xuICAgICAgcmV0dXJuIHRoaXMudHJpZ2dlclRoZXJtYWxQdWxzZSh0aGlzLmhvdmVyUm93LCB0aGlzLmhvdmVyQ29sKTtcbiAgICB9XG4gICAgLy8gT3RoZXJ3aXNlIHRhcmdldCB0aGUgdGlsZSB3aXRoIHRoZSBtb3N0IG5lYXJieSBwcmlvbnMvc3RyZXNzZWQgdGlsZXNcbiAgICBsZXQgYmVzdFIgPSBNYXRoLmZsb29yKEdSSURfU0laRSAvIDIpO1xuICAgIGxldCBiZXN0QyA9IE1hdGguZmxvb3IoR1JJRF9TSVpFIC8gMik7XG4gICAgbGV0IGJlc3RTY29yZSA9IC0xO1xuICAgIGZvciAobGV0IHIgPSAwOyByIDwgR1JJRF9TSVpFOyByKyspIHtcbiAgICAgIGZvciAobGV0IGMgPSAwOyBjIDwgR1JJRF9TSVpFOyBjKyspIHtcbiAgICAgICAgbGV0IHMgPSAwO1xuICAgICAgICBmb3IgKGxldCByciA9IDA7IHJyIDwgR1JJRF9TSVpFOyBycisrKSB7XG4gICAgICAgICAgZm9yIChsZXQgY2MgPSAwOyBjYyA8IEdSSURfU0laRTsgY2MrKykge1xuICAgICAgICAgICAgaWYgKE1hdGguaHlwb3QocnIgLSByLCBjYyAtIGMpIDw9IFRIRVJNQUxfUkFESVVTX1RJTEVTKSB7XG4gICAgICAgICAgICAgIGNvbnN0IGsgPSB0aGlzLmdyaWRbcnJdW2NjXS5raW5kO1xuICAgICAgICAgICAgICBpZiAoayA9PT0gJ3ByaW9uJykgcyArPSAzO1xuICAgICAgICAgICAgICBlbHNlIGlmIChrID09PSAnc3RyZXNzZWQnKSBzICs9IDEuNTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgICAgaWYgKHMgPiBiZXN0U2NvcmUpIHtcbiAgICAgICAgICBiZXN0U2NvcmUgPSBzO1xuICAgICAgICAgIGJlc3RSID0gcjtcbiAgICAgICAgICBiZXN0QyA9IGM7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG4gICAgcmV0dXJuIHRoaXMudHJpZ2dlclRoZXJtYWxQdWxzZShiZXN0UiwgYmVzdEMpO1xuICB9XG5cbiAgcHVibGljIHRyaWdnZXJHcmlkUHVyZ2UoY2VudGVyUm93OiBudW1iZXIsIGNlbnRlckNvbDogbnVtYmVyKTogYm9vbGVhbiB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5wYXVzZWQpIHJldHVybiBmYWxzZTtcbiAgICBpZiAodGhpcy5wdXJnZUNoYXJnZXMgPD0gMCkge1xuICAgICAgdGhpcy5hZGRMYWJlbChjZW50ZXJSb3csIGNlbnRlckNvbCwgJ05PIENIQVJHRVMnLCAnI2Y0M2Y1ZScpO1xuICAgICAgcmV0dXJuIGZhbHNlO1xuICAgIH1cbiAgICBjb25zdCBjb3N0ID0gVE9PTF9DT05GSUcucHVyZ2UuY29zdDtcbiAgICBpZiAodGhpcy5lbmVyZ3kgPCBjb3N0KSB7XG4gICAgICB0aGlzLmFkZExhYmVsKGNlbnRlclJvdywgY2VudGVyQ29sLCAnTE9XIEFUUCcsICcjZjZhZDU1Jyk7XG4gICAgICByZXR1cm4gZmFsc2U7XG4gICAgfVxuXG4gICAgdGhpcy5lbmVyZ3kgLT0gY29zdDtcbiAgICB0aGlzLnB1cmdlQ2hhcmdlcyAtPSAxO1xuXG4gICAgbGV0IGNsZWFyZWQgPSAwO1xuICAgIGZvciAobGV0IGRyID0gLTE7IGRyIDw9IDE7IGRyKyspIHtcbiAgICAgIGZvciAobGV0IGRjID0gLTE7IGRjIDw9IDE7IGRjKyspIHtcbiAgICAgICAgY29uc3QgbnIgPSBjZW50ZXJSb3cgKyBkcjtcbiAgICAgICAgY29uc3QgbmMgPSBjZW50ZXJDb2wgKyBkYztcbiAgICAgICAgaWYgKCF0aGlzLmluQm91bmRzKG5yLCBuYykpIGNvbnRpbnVlO1xuICAgICAgICBjb25zdCB0ID0gdGhpcy5ncmlkW25yXVtuY107XG4gICAgICAgIGlmICh0LmtpbmQgPT09ICdhbXlsb2lkJyB8fCB0LmtpbmQgPT09ICdwcmlvbicgfHwgdC5raW5kID09PSAnc3RyZXNzZWQnKSB7XG4gICAgICAgICAgaWYgKHQua2luZCA9PT0gJ2FteWxvaWQnIHx8IHQua2luZCA9PT0gJ3ByaW9uJykge1xuICAgICAgICAgICAgdGhpcy5yZWZvbGRlZENvdW50Kys7XG4gICAgICAgICAgfVxuICAgICAgICAgIHRoaXMuc2V0VGlsZUtpbmQodCwgJ25vcm1hbCcsIHRydWUpO1xuICAgICAgICAgIGNsZWFyZWQrKztcbiAgICAgICAgICB0aGlzLnNwYXduU2hhcmRzKG5jICsgMC41LCBuciArIDAuNSwgJyMzOGQ5YzAnLCA4KTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cblxuICAgIHRoaXMuc2NvcmUgKz0gY2xlYXJlZCAqIDM1O1xuICAgIHRoaXMuc3Bhd25SaXBwbGUoY2VudGVyQ29sICsgMC41LCBjZW50ZXJSb3cgKyAwLjUsIDIuOCwgJyNmNDNmNWUnLCA0LCA0LjApO1xuICAgIHRoaXMuc3Bhd25SaXBwbGUoY2VudGVyQ29sICsgMC41LCBjZW50ZXJSb3cgKyAwLjUsIDIuMSwgJyNlZGY0ZjcnLCA0LCAyLjQpO1xuICAgIHRoaXMuc2NyZWVuU2hha2UgPSBNYXRoLm1heCh0aGlzLnNjcmVlblNoYWtlLCAwLjU1KTtcbiAgICB0aGlzLmFkZExhYmVsKGNlbnRlclJvdywgY2VudGVyQ29sLCBgUFVSR0VEICR7Y2xlYXJlZH1gLCAnIzM4ZDljMCcpO1xuICAgIHRoaXMub25BdWRpbygncHVyZ2UnKTtcbiAgICB0aGlzLnJlY29tcHV0ZVRlbGVncmFwaHMoKTtcbiAgICB0aGlzLnJlY29tcHV0ZVN0YWJpbGl0eSgpO1xuICAgIHRoaXMuY2hlY2tXYXZlQWR2YW5jZSgpO1xuICAgIHRoaXMub25TdGF0ZUNoYW5nZSgpO1xuICAgIHJldHVybiB0cnVlO1xuICB9XG5cbiAgcHVibGljIHJlY29tcHV0ZVRlbGVncmFwaHMoKTogdm9pZCB7XG4gICAgY29uc3QgZWRnZXM6IFRlbGVncmFwaEVkZ2VbXSA9IFtdO1xuICAgIGZvciAobGV0IHIgPSAwOyByIDwgR1JJRF9TSVpFOyByKyspIHtcbiAgICAgIGZvciAobGV0IGMgPSAwOyBjIDwgR1JJRF9TSVpFOyBjKyspIHtcbiAgICAgICAgY29uc3QgdCA9IHRoaXMuZ3JpZFtyXVtjXTtcbiAgICAgICAgaWYgKHQua2luZCAhPT0gJ3ByaW9uJyB8fCB0LnN0dW5UaWNrcyA+IDApIGNvbnRpbnVlO1xuXG4gICAgICAgIGNvbnN0IG5laWdoYm9ycyA9IHRoaXMuZ2V0TmVpZ2hib3JzKHIsIGMpLmZpbHRlcihcbiAgICAgICAgICAobmIpID0+IG5iLmtpbmQgPT09ICdub3JtYWwnIHx8IG5iLmtpbmQgPT09ICdzdHJlc3NlZCdcbiAgICAgICAgKTtcbiAgICAgICAgaWYgKG5laWdoYm9ycy5sZW5ndGggPT09IDApIGNvbnRpbnVlO1xuXG4gICAgICAgIC8vIFByaW9yaXRpemUgc3RyZXNzZWQgbmVpZ2hib3JzLCB0aGVuIHVuc2hpZWxkZWQgbm9ybWFsIG5laWdoYm9yc1xuICAgICAgICBuZWlnaGJvcnMuc29ydCgoYSwgYikgPT4ge1xuICAgICAgICAgIGNvbnN0IHNhID0gKGEua2luZCA9PT0gJ3N0cmVzc2VkJyA/IDQgOiAwKSArICh0aGlzLmlzU2hpZWxkZWRCeUNoYXBlcm9uZShhLnJvdywgYS5jb2wpID8gMCA6IDIpO1xuICAgICAgICAgIGNvbnN0IHNiID0gKGIua2luZCA9PT0gJ3N0cmVzc2VkJyA/IDQgOiAwKSArICh0aGlzLmlzU2hpZWxkZWRCeUNoYXBlcm9uZShiLnJvdywgYi5jb2wpID8gMCA6IDIpO1xuICAgICAgICAgIGlmIChzYiAhPT0gc2EpIHJldHVybiBzYiAtIHNhO1xuICAgICAgICAgIHJldHVybiAoYS5yb3cgKiA3ICsgYS5jb2wgKiAxMykgLSAoYi5yb3cgKiA3ICsgYi5jb2wgKiAxMyk7XG4gICAgICAgIH0pO1xuXG4gICAgICAgIGNvbnN0IHRhcmdldCA9IG5laWdoYm9yc1swXTtcbiAgICAgICAgZWRnZXMucHVzaCh7XG4gICAgICAgICAgZnJvbVJvdzogcixcbiAgICAgICAgICBmcm9tQ29sOiBjLFxuICAgICAgICAgIHRvUm93OiB0YXJnZXQucm93LFxuICAgICAgICAgIHRvQ29sOiB0YXJnZXQuY29sLFxuICAgICAgICAgIGJsb2NrZWRCeUNoYXBlcm9uZTogdGhpcy5pc1NoaWVsZGVkQnlDaGFwZXJvbmUodGFyZ2V0LnJvdywgdGFyZ2V0LmNvbCkgIT09IG51bGwsXG4gICAgICAgIH0pO1xuICAgICAgfVxuICAgIH1cbiAgICB0aGlzLnRlbGVncmFwaHMgPSBlZGdlcztcbiAgfVxuXG4gIHByaXZhdGUgZXhlY3V0ZUNhc2NhZGVUaWNrKCk6IHZvaWQge1xuICAgIHRoaXMudG90YWxUaWNrcysrO1xuICAgIHRoaXMud2F2ZVRpY2tzUmVtYWluaW5nLS07XG5cbiAgICAvLyAxLiBDaGFwZXJvbmUgaGVhbGluZyAmIHByaW9uIHJlZm9sZGluZ1xuICAgIGNvbnN0IGNoYXBlcm9uZXM6IFRpbGVbXSA9IFtdO1xuICAgIGZvciAobGV0IHIgPSAwOyByIDwgR1JJRF9TSVpFOyByKyspIHtcbiAgICAgIGZvciAobGV0IGMgPSAwOyBjIDwgR1JJRF9TSVpFOyBjKyspIHtcbiAgICAgICAgaWYgKHRoaXMuZ3JpZFtyXVtjXS5raW5kID09PSAnY2hhcGVyb25lJykgY2hhcGVyb25lcy5wdXNoKHRoaXMuZ3JpZFtyXVtjXSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgZm9yIChjb25zdCBjaCBvZiBjaGFwZXJvbmVzKSB7XG4gICAgICBpZiAoY2guY2hhcmdlcyA8PSAwKSBjb250aW51ZTtcbiAgICAgIGZvciAoY29uc3QgbmIgb2YgdGhpcy5nZXROZWlnaGJvcnMoY2gucm93LCBjaC5jb2wpKSB7XG4gICAgICAgIGlmIChuYi5raW5kID09PSAnc3RyZXNzZWQnKSB7XG4gICAgICAgICAgdGhpcy5zZXRUaWxlS2luZChuYiwgJ25vcm1hbCcsIHRydWUpO1xuICAgICAgICAgIHRoaXMuc2NvcmUgKz0gMTA7XG4gICAgICAgICAgdGhpcy5zcGF3blNoYXJkcyhuYi5jb2wgKyAwLjUsIG5iLnJvdyArIDAuNSwgJyMzNGQzOTknLCA1KTtcbiAgICAgICAgfSBlbHNlIGlmIChuYi5raW5kID09PSAncHJpb24nKSB7XG4gICAgICAgICAgbmIuaGVhbFByb2dyZXNzICs9IDE7XG4gICAgICAgICAgbmIuZmxhc2ggPSAwLjk7XG4gICAgICAgICAgaWYgKG5iLmhlYWxQcm9ncmVzcyA+PSAyKSB7XG4gICAgICAgICAgICB0aGlzLnNldFRpbGVLaW5kKG5iLCAnbm9ybWFsJywgdHJ1ZSk7XG4gICAgICAgICAgICB0aGlzLnJlZm9sZGVkQ291bnQrKztcbiAgICAgICAgICAgIHRoaXMuc2NvcmUgKz0gNDU7XG4gICAgICAgICAgICB0aGlzLmVuZXJneSA9IE1hdGgubWluKE1BWF9FTkVSR1ksIHRoaXMuZW5lcmd5ICsgMTIpO1xuICAgICAgICAgICAgY2guY2hhcmdlcyA9IE1hdGgubWF4KDAsIGNoLmNoYXJnZXMgLSAxKTtcbiAgICAgICAgICAgIHRoaXMuc3Bhd25SaXBwbGUobmIuY29sICsgMC41LCBuYi5yb3cgKyAwLjUsIDEuMywgJyMzNGQzOTknLCA2LCAyLjIpO1xuICAgICAgICAgICAgdGhpcy5zcGF3blNoYXJkcyhuYi5jb2wgKyAwLjUsIG5iLnJvdyArIDAuNSwgJyM2ZWU3YjcnLCA5KTtcbiAgICAgICAgICAgIHRoaXMuYWRkTGFiZWwobmIucm93LCBuYi5jb2wsICcrNDUgUkVGT0xEJywgJyMzNGQzOTknKTtcbiAgICAgICAgICAgIHRoaXMub25BdWRpbygnY2hhcGVyb25lJyk7XG4gICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gMi4gUHJpb24gY29udGFnaW9uIGJ1bXBzIGFsb25nIHRlbGVncmFwaGVkIGVkZ2VzXG4gICAgY29uc3QgYnVtcENvdW50cyA9IG5ldyBNYXA8c3RyaW5nLCBudW1iZXI+KCk7XG4gICAgbGV0IGFueVNwcmVhZCA9IGZhbHNlO1xuXG4gICAgZm9yIChjb25zdCBlZGdlIG9mIHRoaXMudGVsZWdyYXBocykge1xuICAgICAgY29uc3Qgc3JjID0gdGhpcy5ncmlkW2VkZ2UuZnJvbVJvd11bZWRnZS5mcm9tQ29sXTtcbiAgICAgIGNvbnN0IGRzdCA9IHRoaXMuZ3JpZFtlZGdlLnRvUm93XVtlZGdlLnRvQ29sXTtcbiAgICAgIGlmIChzcmMua2luZCAhPT0gJ3ByaW9uJyB8fCBzcmMuc3R1blRpY2tzID4gMCkgY29udGludWU7XG4gICAgICBpZiAoZHN0LmtpbmQgIT09ICdub3JtYWwnICYmIGRzdC5raW5kICE9PSAnc3RyZXNzZWQnKSBjb250aW51ZTtcblxuICAgICAgY29uc3Qgc2hpZWxkID0gdGhpcy5pc1NoaWVsZGVkQnlDaGFwZXJvbmUoZHN0LnJvdywgZHN0LmNvbCk7XG4gICAgICBpZiAoc2hpZWxkKSB7XG4gICAgICAgIHNoaWVsZC5jaGFyZ2VzID0gTWF0aC5tYXgoMCwgc2hpZWxkLmNoYXJnZXMgLSAxKTtcbiAgICAgICAgc2hpZWxkLmZsYXNoID0gMTtcbiAgICAgICAgZHN0LmZsYXNoID0gMC44O1xuICAgICAgICB0aGlzLnNjb3JlICs9IDEwO1xuICAgICAgICB0aGlzLmFkZExhYmVsKGRzdC5yb3csIGRzdC5jb2wsICdTSElFTERFRCcsICcjMzRkMzk5Jyk7XG4gICAgICAgIGlmIChzaGllbGQuY2hhcmdlcyA8PSAwKSB7XG4gICAgICAgICAgdGhpcy5zZXRUaWxlS2luZChzaGllbGQsICdub3JtYWwnLCB0cnVlKTtcbiAgICAgICAgICB0aGlzLmFkZExhYmVsKHNoaWVsZC5yb3csIHNoaWVsZC5jb2wsICdTUEVOVCcsICcjOTRhM2I4Jyk7XG4gICAgICAgIH1cbiAgICAgICAgY29udGludWU7XG4gICAgICB9XG5cbiAgICAgIGNvbnN0IGtleSA9IGAke2RzdC5yb3d9LCR7ZHN0LmNvbH1gO1xuICAgICAgYnVtcENvdW50cy5zZXQoa2V5LCAoYnVtcENvdW50cy5nZXQoa2V5KSA/PyAwKSArIDEpO1xuICAgIH1cblxuICAgIGZvciAoY29uc3QgW2tleSwgY291bnRdIG9mIGJ1bXBDb3VudHMuZW50cmllcygpKSB7XG4gICAgICBjb25zdCBbclN0ciwgY1N0cl0gPSBrZXkuc3BsaXQoJywnKTtcbiAgICAgIGNvbnN0IHRpbGUgPSB0aGlzLmdyaWRbTnVtYmVyKHJTdHIpXVtOdW1iZXIoY1N0cildO1xuICAgICAgaWYgKHRpbGUua2luZCA9PT0gJ3N0cmVzc2VkJyB8fCBjb3VudCA+PSAyKSB7XG4gICAgICAgIHRoaXMuc2V0VGlsZUtpbmQodGlsZSwgJ3ByaW9uJywgdHJ1ZSk7XG4gICAgICAgIHRoaXMuc3Bhd25TaGFyZHModGlsZS5jb2wgKyAwLjUsIHRpbGUucm93ICsgMC41LCAnI2Y0M2Y1ZScsIDcpO1xuICAgICAgICBhbnlTcHJlYWQgPSB0cnVlO1xuICAgICAgfSBlbHNlIGlmICh0aWxlLmtpbmQgPT09ICdub3JtYWwnKSB7XG4gICAgICAgIHRoaXMuc2V0VGlsZUtpbmQodGlsZSwgJ3N0cmVzc2VkJywgdHJ1ZSk7XG4gICAgICAgIHRoaXMuc3Bhd25TaGFyZHModGlsZS5jb2wgKyAwLjUsIHRpbGUucm93ICsgMC41LCAnI2Y1OWUwYicsIDQpO1xuICAgICAgICBhbnlTcHJlYWQgPSB0cnVlO1xuICAgICAgfVxuICAgIH1cblxuICAgIGlmIChhbnlTcHJlYWQpIHtcbiAgICAgIHRoaXMub25BdWRpbygncGFwZXJfZm9sZCcpO1xuICAgIH1cblxuICAgIC8vIDMuIEFkdmFuY2Ugc3RyZXNzZWQgZGVjYXkgJiBwcmlvbiBhZ2luZyAvIGFteWxvaWQgY2x1bXBpbmdcbiAgICBjb25zdCBuZXdseUNsdW1wZWQ6IFRpbGVbXSA9IFtdO1xuICAgIGZvciAobGV0IHIgPSAwOyByIDwgR1JJRF9TSVpFOyByKyspIHtcbiAgICAgIGZvciAobGV0IGMgPSAwOyBjIDwgR1JJRF9TSVpFOyBjKyspIHtcbiAgICAgICAgY29uc3QgdCA9IHRoaXMuZ3JpZFtyXVtjXTtcbiAgICAgICAgaWYgKHQua2luZCA9PT0gJ3N0cmVzc2VkJykge1xuICAgICAgICAgIHQuc3RyZXNzVGlja3MrKztcbiAgICAgICAgICBpZiAodC5zdHJlc3NUaWNrcyA+PSAzICYmICF0aGlzLmlzU2hpZWxkZWRCeUNoYXBlcm9uZShyLCBjKSkge1xuICAgICAgICAgICAgdGhpcy5zZXRUaWxlS2luZCh0LCAncHJpb24nLCB0cnVlKTtcbiAgICAgICAgICAgIHRoaXMuc3Bhd25TaGFyZHMoYyArIDAuNSwgciArIDAuNSwgJyNmNDNmNWUnLCA2KTtcbiAgICAgICAgICB9XG4gICAgICAgIH0gZWxzZSBpZiAodC5raW5kID09PSAncHJpb24nKSB7XG4gICAgICAgICAgaWYgKHQuc3R1blRpY2tzID4gMCkge1xuICAgICAgICAgICAgdC5zdHVuVGlja3MtLTtcbiAgICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgdC5wcmlvbkFnZSsrO1xuICAgICAgICAgICAgY29uc3QgYWRqQmFkID0gdGhpcy5nZXROZWlnaGJvcnMociwgYykuZmlsdGVyKFxuICAgICAgICAgICAgICAobmIpID0+IG5iLmtpbmQgPT09ICdwcmlvbicgfHwgbmIua2luZCA9PT0gJ2FteWxvaWQnXG4gICAgICAgICAgICApLmxlbmd0aDtcbiAgICAgICAgICAgIGlmICgodC5wcmlvbkFnZSA+PSAzICYmIGFkakJhZCA+PSAxKSB8fCAodC5wcmlvbkFnZSA+PSA1ICYmIGFkakJhZCA9PT0gMCkpIHtcbiAgICAgICAgICAgICAgbmV3bHlDbHVtcGVkLnB1c2godCk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuXG4gICAgZm9yIChjb25zdCBjbHVtcCBvZiBuZXdseUNsdW1wZWQpIHtcbiAgICAgIHRoaXMuc2V0VGlsZUtpbmQoY2x1bXAsICdhbXlsb2lkJywgdHJ1ZSk7XG4gICAgICB0aGlzLnNwYXduUmlwcGxlKGNsdW1wLmNvbCArIDAuNSwgY2x1bXAucm93ICsgMC41LCAxLjQsICcjZmY0ZDZkJywgNiwgMi41KTtcbiAgICAgIHRoaXMuc3Bhd25TaGFyZHMoY2x1bXAuY29sICsgMC41LCBjbHVtcC5yb3cgKyAwLjUsICcjZmY0ZDZkJywgOCk7XG4gICAgICB0aGlzLmFkZExhYmVsKGNsdW1wLnJvdywgY2x1bXAuY29sLCAnQ0xVTVAgTE9DSycsICcjZmY0ZDZkJyk7XG4gICAgfVxuICAgIGlmIChuZXdseUNsdW1wZWQubGVuZ3RoID4gMCkge1xuICAgICAgdGhpcy5zY3JlZW5TaGFrZSA9IE1hdGgubWF4KHRoaXMuc2NyZWVuU2hha2UsIDAuMjIpO1xuICAgICAgdGhpcy5vbkF1ZGlvKCdjbHVtcCcpO1xuICAgIH1cblxuICAgIC8vIDQuIFJhZGlhbCBQcmVzc3VyZSBXYXZlcyBmcm9tIGRlbnNlIGFteWxvaWQgY2x1c3RlcnMgKD49IDMgY29ubmVjdGVkKVxuICAgIGlmICh0aGlzLnRvdGFsVGlja3MgJSAyID09PSAwKSB7XG4gICAgICB0aGlzLmVtaXRBbXlsb2lkUHJlc3N1cmVXYXZlcygpO1xuICAgIH1cblxuICAgIC8vIDUuIFBhc3NpdmUgZW5lcmd5IGdhaW4gcGVyIHRpY2sgYmFzZWQgb24gaGVhbHRoeSByaWJib25zXG4gICAgY29uc3QgY291bnRzID0gdGhpcy5jb3VudFRpbGVzKCk7XG4gICAgY29uc3QgdGlja0VuZXJneSA9IE1hdGgucm91bmQoNCArIGNvdW50cy5ub3JtYWwgKiAwLjIyKTtcbiAgICB0aGlzLmVuZXJneSA9IE1hdGgubWluKE1BWF9FTkVSR1ksIHRoaXMuZW5lcmd5ICsgdGlja0VuZXJneSk7XG4gICAgdGhpcy5zY29yZSArPSBNYXRoLnJvdW5kKGNvdW50cy5ub3JtYWwgKiAwLjUpO1xuXG4gICAgdGhpcy5yZWNvbXB1dGVTdGFiaWxpdHkoKTtcbiAgICB0aGlzLmVuZXJneUhpc3RvcnkucHVzaCh0aGlzLnN0YWJpbGl0eSk7XG4gICAgaWYgKHRoaXMuZW5lcmd5SGlzdG9yeS5sZW5ndGggPiAyOCkgdGhpcy5lbmVyZ3lIaXN0b3J5LnNoaWZ0KCk7XG5cbiAgICAvLyA2LiBDaGVjayBsb3NzIG9yIHdhdmUgYWR2YW5jZVxuICAgIGlmIChcbiAgICAgIHRoaXMuc3RhYmlsaXR5IDwgU1RBQklMSVRZX0ZBSUxfVEhSRVNIT0xEIHx8XG4gICAgICBjb3VudHMuYW15bG9pZHMgKyBjb3VudHMucHJpb25zID49IEdSSURfU0laRSAqIEdSSURfU0laRSAtIDJcbiAgICApIHtcbiAgICAgIHRoaXMudHJpZ2dlckdhbWVPdmVyKCdJbmRlc3RydWN0aWJsZSBhbXlsb2lkIGNsdW1wcyBsb2NrZWQgdGhlIHByb3RlaW4gbGF0dGljZS4nKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICB0aGlzLmNoZWNrV2F2ZUFkdmFuY2UoKTtcbiAgICB0aGlzLnJlY29tcHV0ZVRlbGVncmFwaHMoKTtcbiAgICB0aGlzLm9uU3RhdGVDaGFuZ2UoKTtcbiAgfVxuXG4gIHByaXZhdGUgZW1pdEFteWxvaWRQcmVzc3VyZVdhdmVzKCk6IHZvaWQge1xuICAgIGNvbnN0IHZpc2l0ZWQgPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgICBsZXQgd2F2ZUZpcmVkID0gZmFsc2U7XG5cbiAgICBmb3IgKGxldCByID0gMDsgciA8IEdSSURfU0laRTsgcisrKSB7XG4gICAgICBmb3IgKGxldCBjID0gMDsgYyA8IEdSSURfU0laRTsgYysrKSB7XG4gICAgICAgIGNvbnN0IGtleSA9IGAke3J9LCR7Y31gO1xuICAgICAgICBpZiAodmlzaXRlZC5oYXMoa2V5KSB8fCB0aGlzLmdyaWRbcl1bY10ua2luZCAhPT0gJ2FteWxvaWQnKSBjb250aW51ZTtcblxuICAgICAgICAvLyBCRlMgY29ubmVjdGVkIGFteWxvaWQgY2x1c3RlclxuICAgICAgICBjb25zdCBjbHVzdGVyOiBUaWxlW10gPSBbXTtcbiAgICAgICAgY29uc3QgcXVldWU6IFRpbGVbXSA9IFt0aGlzLmdyaWRbcl1bY11dO1xuICAgICAgICB2aXNpdGVkLmFkZChrZXkpO1xuICAgICAgICB3aGlsZSAocXVldWUubGVuZ3RoID4gMCkge1xuICAgICAgICAgIGNvbnN0IGN1ciA9IHF1ZXVlLnNoaWZ0KCkhO1xuICAgICAgICAgIGNsdXN0ZXIucHVzaChjdXIpO1xuICAgICAgICAgIGZvciAoY29uc3QgbmIgb2YgdGhpcy5nZXROZWlnaGJvcnMoY3VyLnJvdywgY3VyLmNvbCkpIHtcbiAgICAgICAgICAgIGNvbnN0IG5rID0gYCR7bmIucm93fSwke25iLmNvbH1gO1xuICAgICAgICAgICAgaWYgKCF2aXNpdGVkLmhhcyhuaykgJiYgbmIua2luZCA9PT0gJ2FteWxvaWQnKSB7XG4gICAgICAgICAgICAgIHZpc2l0ZWQuYWRkKG5rKTtcbiAgICAgICAgICAgICAgcXVldWUucHVzaChuYik7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfVxuICAgICAgICB9XG5cbiAgICAgICAgaWYgKGNsdXN0ZXIubGVuZ3RoID49IDMpIHtcbiAgICAgICAgICB3YXZlRmlyZWQgPSB0cnVlO1xuICAgICAgICAgIGxldCBhdmdSID0gMDtcbiAgICAgICAgICBsZXQgYXZnQyA9IDA7XG4gICAgICAgICAgZm9yIChjb25zdCB0IG9mIGNsdXN0ZXIpIHtcbiAgICAgICAgICAgIGF2Z1IgKz0gdC5yb3c7XG4gICAgICAgICAgICBhdmdDICs9IHQuY29sO1xuICAgICAgICAgIH1cbiAgICAgICAgICBhdmdSIC89IGNsdXN0ZXIubGVuZ3RoO1xuICAgICAgICAgIGF2Z0MgLz0gY2x1c3Rlci5sZW5ndGg7XG5cbiAgICAgICAgICB0aGlzLnNwYXduUmlwcGxlKGF2Z0MgKyAwLjUsIGF2Z1IgKyAwLjUsIDIuOSwgJyNmZjRkNmQnLCA4LCAzLjIpO1xuICAgICAgICAgIHRoaXMuYWRkTGFiZWwoTWF0aC5yb3VuZChhdmdSKSwgTWF0aC5yb3VuZChhdmdDKSwgJ1BSRVNTVVJFIFdBVkUnLCAnI2ZmNGQ2ZCcpO1xuXG4gICAgICAgICAgLy8gU3RyZXNzIG5vcm1hbCB0aWxlcyB3aXRoaW4gZGlzdGFuY2UgMi4yIHVubGVzcyBzaGllbGRlZCBvciBhZGphY2VudCB0byBiYXJyaWVyXG4gICAgICAgICAgZm9yIChsZXQgcnIgPSAwOyByciA8IEdSSURfU0laRTsgcnIrKykge1xuICAgICAgICAgICAgZm9yIChsZXQgY2MgPSAwOyBjYyA8IEdSSURfU0laRTsgY2MrKykge1xuICAgICAgICAgICAgICBjb25zdCB0YXJnZXQgPSB0aGlzLmdyaWRbcnJdW2NjXTtcbiAgICAgICAgICAgICAgaWYgKHRhcmdldC5raW5kICE9PSAnbm9ybWFsJykgY29udGludWU7XG4gICAgICAgICAgICAgIGNvbnN0IGQgPSBNYXRoLmh5cG90KHJyIC0gYXZnUiwgY2MgLSBhdmdDKTtcbiAgICAgICAgICAgICAgaWYgKGQgPD0gMi4zNSAmJiAhdGhpcy5pc1NoaWVsZGVkQnlDaGFwZXJvbmUocnIsIGNjKSkge1xuICAgICAgICAgICAgICAgIC8vIEJhcnJpZXJzIGFkamFjZW50IHRvIHRhcmdldCBhYnNvcmIgcmFkaWFsIHdhdmVcbiAgICAgICAgICAgICAgICBjb25zdCBoYXNCYXJyaWVyQ292ZXIgPSB0aGlzLmdldE5laWdoYm9ycyhyciwgY2MpLnNvbWUoKG4pID0+IG4ua2luZCA9PT0gJ2JhcnJpZXInKTtcbiAgICAgICAgICAgICAgICBpZiAoIWhhc0JhcnJpZXJDb3Zlcikge1xuICAgICAgICAgICAgICAgICAgdGhpcy5zZXRUaWxlS2luZCh0YXJnZXQsICdzdHJlc3NlZCcsIHRydWUpO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cblxuICAgIGlmICh3YXZlRmlyZWQpIHtcbiAgICAgIHRoaXMuc2NyZWVuU2hha2UgPSBNYXRoLm1heCh0aGlzLnNjcmVlblNoYWtlLCAwLjM1KTtcbiAgICAgIHRoaXMub25BdWRpbygncHJlc3N1cmUnKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGNoZWNrV2F2ZUFkdmFuY2UoKTogdm9pZCB7XG4gICAgY29uc3QgY291bnRzID0gdGhpcy5jb3VudFRpbGVzKCk7XG4gICAgY29uc3QgZXJhZGljYXRlZCA9IGNvdW50cy5wcmlvbnMgPT09IDA7XG4gICAgaWYgKGVyYWRpY2F0ZWQgfHwgdGhpcy53YXZlVGlja3NSZW1haW5pbmcgPD0gMCkge1xuICAgICAgY29uc3QgY2xlYXJCb251cyA9IChlcmFkaWNhdGVkID8gMTQwIDogNzUpICsgdGhpcy53YXZlICogMzA7XG4gICAgICB0aGlzLnNjb3JlICs9IGNsZWFyQm9udXM7XG4gICAgICB0aGlzLmVuZXJneSA9IE1hdGgubWluKE1BWF9FTkVSR1ksIHRoaXMuZW5lcmd5ICsgMjIpO1xuICAgICAgdGhpcy53YXZlKys7XG4gICAgICBpZiAodGhpcy53YXZlICUgMiA9PT0gMSkge1xuICAgICAgICB0aGlzLnB1cmdlQ2hhcmdlcyA9IE1hdGgubWluKDQsIHRoaXMucHVyZ2VDaGFyZ2VzICsgMSk7XG4gICAgICB9XG4gICAgICB0aGlzLndhdmVUaWNrc1JlbWFpbmluZyA9IE1hdGgubWluKDksIDUgKyBNYXRoLmZsb29yKHRoaXMud2F2ZSAqIDAuNykpO1xuICAgICAgdGhpcy50aWNrRHVyYXRpb24gPSBNYXRoLm1heCgyLjI1LCAzLjU1IC0gKHRoaXMud2F2ZSAtIDEpICogMC4xNCk7XG5cbiAgICAgIGNvbnN0IG5ld1NlZWRzID0gTWF0aC5taW4oNSwgMSArIE1hdGguZmxvb3IoKHRoaXMud2F2ZSArIDEpICogMC42NSkpO1xuICAgICAgdGhpcy5zZWVkUHJpb25zKG5ld1NlZWRzLCBmYWxzZSk7XG4gICAgICB0aGlzLnNob3dCYW5uZXIoXG4gICAgICAgIGVyYWRpY2F0ZWRcbiAgICAgICAgICA/IGBXQVZFICR7U3RyaW5nKHRoaXMud2F2ZSkucGFkU3RhcnQoMiwgJzAnKX0gXHUyMDE0IE9VVEJSRUFLIENMRUFSRUQgKCske2NsZWFyQm9udXN9KWBcbiAgICAgICAgICA6IGBXQVZFICR7U3RyaW5nKHRoaXMud2F2ZSkucGFkU3RhcnQoMiwgJzAnKX0gXHUyMDE0IE5FVyBQUklPTiBTRUVEU2AsXG4gICAgICAgIDIuNVxuICAgICAgKTtcbiAgICAgIHRoaXMub25BdWRpbygnY2xlYXInKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHRyaWdnZXJHYW1lT3ZlcihyZWFzb246IHN0cmluZyk6IHZvaWQge1xuICAgIHRoaXMuc2NyZWVuID0gJ2dhbWVvdmVyJztcbiAgICB0aGlzLmdhbWVPdmVyUmVhc29uID0gcmVhc29uO1xuICAgIGlmICh0aGlzLnNjb3JlID4gdGhpcy5iZXN0U2NvcmUpIHtcbiAgICAgIHRoaXMuYmVzdFNjb3JlID0gdGhpcy5zY29yZTtcbiAgICB9XG4gICAgdGhpcy5vbkF1ZGlvKCdnYW1lb3ZlcicpO1xuICAgIHRoaXMub25TdGF0ZUNoYW5nZSgpO1xuICB9XG5cbiAgcHVibGljIHVwZGF0ZShkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgY2xhbXBlZER0ID0gTWF0aC5taW4oZHQsIDAuMSk7XG4gICAgdGhpcy50aW1lICs9IGNsYW1wZWREdDtcblxuICAgIC8vIFVwZGF0ZSB0aWxlIGZvbGQgJiBmbGFzaCBhbmltYXRpb25zXG4gICAgZm9yIChsZXQgciA9IDA7IHIgPCBHUklEX1NJWkU7IHIrKykge1xuICAgICAgZm9yIChsZXQgYyA9IDA7IGMgPCBHUklEX1NJWkU7IGMrKykge1xuICAgICAgICBjb25zdCB0ID0gdGhpcy5ncmlkW3JdW2NdO1xuICAgICAgICBpZiAodC5mb2xkQW5pbSA8IDEpIHtcbiAgICAgICAgICB0LmZvbGRBbmltID0gTWF0aC5taW4oMSwgdC5mb2xkQW5pbSArIGNsYW1wZWREdCAqIDMuOCk7XG4gICAgICAgIH1cbiAgICAgICAgaWYgKHQuZmxhc2ggPiAwKSB7XG4gICAgICAgICAgdC5mbGFzaCA9IE1hdGgubWF4KDAsIHQuZmxhc2ggLSBjbGFtcGVkRHQgKiAyLjgpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gVXBkYXRlIFZGWFxuICAgIGZvciAobGV0IGkgPSB0aGlzLnJpcHBsZXMubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IHJwID0gdGhpcy5yaXBwbGVzW2ldO1xuICAgICAgcnAucmFkaXVzICs9IGNsYW1wZWREdCAqIDQuMjtcbiAgICAgIHJwLmFscGhhID0gTWF0aC5tYXgoMCwgMSAtIHJwLnJhZGl1cyAvIHJwLm1heFJhZGl1cyk7XG4gICAgICBpZiAocnAucmFkaXVzID49IHJwLm1heFJhZGl1cykgdGhpcy5yaXBwbGVzLnNwbGljZShpLCAxKTtcbiAgICB9XG5cbiAgICBmb3IgKGxldCBpID0gdGhpcy5wYXJ0aWNsZXMubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IHAgPSB0aGlzLnBhcnRpY2xlc1tpXTtcbiAgICAgIHAubGlmZSArPSBjbGFtcGVkRHQ7XG4gICAgICBwLnggKz0gcC52eCAqIGNsYW1wZWREdDtcbiAgICAgIHAueSArPSBwLnZ5ICogY2xhbXBlZER0O1xuICAgICAgcC52eCAqPSAwLjk0O1xuICAgICAgcC52eSAqPSAwLjk0O1xuICAgICAgcC5hbmdsZSArPSBwLnNwaW4gKiBjbGFtcGVkRHQ7XG4gICAgICBpZiAocC5saWZlID49IHAubWF4TGlmZSkgdGhpcy5wYXJ0aWNsZXMuc3BsaWNlKGksIDEpO1xuICAgIH1cblxuICAgIGZvciAobGV0IGkgPSB0aGlzLmxhYmVscy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgdGhpcy5sYWJlbHNbaV0uYWdlICs9IGNsYW1wZWREdDtcbiAgICAgIGlmICh0aGlzLmxhYmVsc1tpXS5hZ2UgPj0gdGhpcy5sYWJlbHNbaV0uZHVyYXRpb24pIHRoaXMubGFiZWxzLnNwbGljZShpLCAxKTtcbiAgICB9XG5cbiAgICBpZiAodGhpcy5zY3JlZW5TaGFrZSA+IDApIHtcbiAgICAgIHRoaXMuc2NyZWVuU2hha2UgPSBNYXRoLm1heCgwLCB0aGlzLnNjcmVlblNoYWtlIC0gY2xhbXBlZER0ICogMS44KTtcbiAgICB9XG4gICAgaWYgKHRoaXMuYmFubmVyVGltZXIgPiAwKSB7XG4gICAgICB0aGlzLmJhbm5lclRpbWVyID0gTWF0aC5tYXgoMCwgdGhpcy5iYW5uZXJUaW1lciAtIGNsYW1wZWREdCk7XG4gICAgfVxuXG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5wYXVzZWQpIHJldHVybjtcblxuICAgIC8vIENvbnRpbnVvdXMgc21vb3RoIEFUUCByZWdlbmVyYXRpb25cbiAgICBjb25zdCBjb3VudHMgPSB0aGlzLmNvdW50VGlsZXMoKTtcbiAgICBjb25zdCByZWdlblJhdGUgPSAyLjYgKyBjb3VudHMubm9ybWFsICogMC4wOCArIGNvdW50cy5jaGFwZXJvbmVzICogMC4yNTtcbiAgICB0aGlzLmVuZXJneSA9IE1hdGgubWluKE1BWF9FTkVSR1ksIHRoaXMuZW5lcmd5ICsgcmVnZW5SYXRlICogY2xhbXBlZER0KTtcblxuICAgIGlmICh0aGlzLnRoZXJtYWxDb29sZG93biA+IDApIHtcbiAgICAgIHRoaXMudGhlcm1hbENvb2xkb3duID0gTWF0aC5tYXgoMCwgdGhpcy50aGVybWFsQ29vbGRvd24gLSBjbGFtcGVkRHQpO1xuICAgIH1cblxuICAgIHRoaXMudGlja1RpbWVyICs9IGNsYW1wZWREdDtcbiAgICBpZiAodGhpcy50aWNrVGltZXIgPj0gdGhpcy50aWNrRHVyYXRpb24pIHtcbiAgICAgIHRoaXMudGlja1RpbWVyIC09IHRoaXMudGlja0R1cmF0aW9uO1xuICAgICAgdGhpcy5leGVjdXRlQ2FzY2FkZVRpY2soKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHNwYXduUmlwcGxlKFxuICAgIHg6IG51bWJlcixcbiAgICB5OiBudW1iZXIsXG4gICAgbWF4UmFkaXVzOiBudW1iZXIsXG4gICAgY29sb3I6IHN0cmluZyxcbiAgICBzaWRlczogbnVtYmVyLFxuICAgIGxpbmVXaWR0aDogbnVtYmVyXG4gICk6IHZvaWQge1xuICAgIHRoaXMucmlwcGxlcy5wdXNoKHsgeCwgeSwgcmFkaXVzOiAwLjE1LCBtYXhSYWRpdXMsIGNvbG9yLCBhbHBoYTogMSwgbGluZVdpZHRoLCBzaWRlcyB9KTtcbiAgfVxuXG4gIHByaXZhdGUgc3Bhd25TaGFyZHMoeDogbnVtYmVyLCB5OiBudW1iZXIsIGNvbG9yOiBzdHJpbmcsIGNvdW50OiBudW1iZXIpOiB2b2lkIHtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IGNvdW50OyBpKyspIHtcbiAgICAgIGNvbnN0IGEgPSAoTWF0aC5QSSAqIDIgKiBpKSAvIGNvdW50ICsgKHRoaXMubmV4dFJhbmQoKSAtIDAuNSkgKiAwLjU7XG4gICAgICBjb25zdCBzcGQgPSAxLjIgKyB0aGlzLm5leHRSYW5kKCkgKiAyLjY7XG4gICAgICB0aGlzLnBhcnRpY2xlcy5wdXNoKHtcbiAgICAgICAgeCxcbiAgICAgICAgeSxcbiAgICAgICAgdng6IE1hdGguY29zKGEpICogc3BkLFxuICAgICAgICB2eTogTWF0aC5zaW4oYSkgKiBzcGQsXG4gICAgICAgIHNpemU6IDAuMDggKyB0aGlzLm5leHRSYW5kKCkgKiAwLjExLFxuICAgICAgICBhbmdsZTogdGhpcy5uZXh0UmFuZCgpICogTWF0aC5QSSAqIDIsXG4gICAgICAgIHNwaW46ICh0aGlzLm5leHRSYW5kKCkgLSAwLjUpICogMTAsXG4gICAgICAgIGxpZmU6IDAsXG4gICAgICAgIG1heExpZmU6IDAuNDUgKyB0aGlzLm5leHRSYW5kKCkgKiAwLjM1LFxuICAgICAgICBjb2xvcixcbiAgICAgIH0pO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgYWRkTGFiZWwocm93OiBudW1iZXIsIGNvbDogbnVtYmVyLCB0ZXh0OiBzdHJpbmcsIGNvbG9yOiBzdHJpbmcpOiB2b2lkIHtcbiAgICB0aGlzLmxhYmVscy5wdXNoKHsgcm93LCBjb2wsIHRleHQsIGNvbG9yLCBhZ2U6IDAsIGR1cmF0aW9uOiAxLjE1IH0pO1xuICB9XG5cbiAgcHVibGljIGNvdW50VGlsZXMoKToge1xuICAgIG5vcm1hbDogbnVtYmVyO1xuICAgIHN0cmVzc2VkOiBudW1iZXI7XG4gICAgcHJpb25zOiBudW1iZXI7XG4gICAgYW15bG9pZHM6IG51bWJlcjtcbiAgICBjaGFwZXJvbmVzOiBudW1iZXI7XG4gICAgYmFycmllcnM6IG51bWJlcjtcbiAgfSB7XG4gICAgbGV0IG5vcm1hbCA9IDA7XG4gICAgbGV0IHN0cmVzc2VkID0gMDtcbiAgICBsZXQgcHJpb25zID0gMDtcbiAgICBsZXQgYW15bG9pZHMgPSAwO1xuICAgIGxldCBjaGFwZXJvbmVzID0gMDtcbiAgICBsZXQgYmFycmllcnMgPSAwO1xuICAgIGZvciAobGV0IHIgPSAwOyByIDwgR1JJRF9TSVpFOyByKyspIHtcbiAgICAgIGZvciAobGV0IGMgPSAwOyBjIDwgR1JJRF9TSVpFOyBjKyspIHtcbiAgICAgICAgY29uc3QgayA9IHRoaXMuZ3JpZFtyXVtjXS5raW5kO1xuICAgICAgICBpZiAoayA9PT0gJ25vcm1hbCcpIG5vcm1hbCsrO1xuICAgICAgICBlbHNlIGlmIChrID09PSAnc3RyZXNzZWQnKSBzdHJlc3NlZCsrO1xuICAgICAgICBlbHNlIGlmIChrID09PSAncHJpb24nKSBwcmlvbnMrKztcbiAgICAgICAgZWxzZSBpZiAoayA9PT0gJ2FteWxvaWQnKSBhbXlsb2lkcysrO1xuICAgICAgICBlbHNlIGlmIChrID09PSAnY2hhcGVyb25lJykgY2hhcGVyb25lcysrO1xuICAgICAgICBlbHNlIGlmIChrID09PSAnYmFycmllcicpIGJhcnJpZXJzKys7XG4gICAgICB9XG4gICAgfVxuICAgIHJldHVybiB7IG5vcm1hbCwgc3RyZXNzZWQsIHByaW9ucywgYW15bG9pZHMsIGNoYXBlcm9uZXMsIGJhcnJpZXJzIH07XG4gIH1cblxuICBwcml2YXRlIHJlY29tcHV0ZVN0YWJpbGl0eSgpOiB2b2lkIHtcbiAgICBjb25zdCBjID0gdGhpcy5jb3VudFRpbGVzKCk7XG4gICAgY29uc3QgdG90YWwgPSBHUklEX1NJWkUgKiBHUklEX1NJWkU7XG4gICAgY29uc3QgaGVhbHRoeVNjb3JlID0gYy5ub3JtYWwgKyBjLmNoYXBlcm9uZXMgKyBjLmJhcnJpZXJzICsgYy5zdHJlc3NlZCAqIDAuNTtcbiAgICB0aGlzLnN0YWJpbGl0eSA9IE1hdGgubWF4KDAsIE1hdGgubWluKDEwMCwgTWF0aC5yb3VuZCgoaGVhbHRoeVNjb3JlIC8gdG90YWwpICogMTAwKSkpO1xuICB9XG5cbiAgcHVibGljIGdldFNuYXBzaG90KCk6IEdhbWVTdGF0ZVNuYXBzaG90IHtcbiAgICBjb25zdCBjID0gdGhpcy5jb3VudFRpbGVzKCk7XG4gICAgcmV0dXJuIHtcbiAgICAgIHNjcmVlbjogdGhpcy5zY3JlZW4sXG4gICAgICBzY29yZTogTWF0aC5mbG9vcih0aGlzLnNjb3JlKSxcbiAgICAgIGJlc3RTY29yZTogTWF0aC5mbG9vcihNYXRoLm1heCh0aGlzLmJlc3RTY29yZSwgdGhpcy5zY29yZSkpLFxuICAgICAgd2F2ZTogdGhpcy53YXZlLFxuICAgICAgc3RhYmlsaXR5OiB0aGlzLnN0YWJpbGl0eSxcbiAgICAgIGVuZXJneTogTWF0aC5mbG9vcih0aGlzLmVuZXJneSksXG4gICAgICBtYXhFbmVyZ3k6IE1BWF9FTkVSR1ksXG4gICAgICBwcmlvbnM6IGMucHJpb25zLFxuICAgICAgYW15bG9pZHM6IGMuYW15bG9pZHMsXG4gICAgICBjaGFwZXJvbmVzOiBjLmNoYXBlcm9uZXMsXG4gICAgICBiYXJyaWVyczogYy5iYXJyaWVycyxcbiAgICAgIHJlZm9sZGVkQ291bnQ6IHRoaXMucmVmb2xkZWRDb3VudCxcbiAgICAgIHB1cmdlQ2hhcmdlczogdGhpcy5wdXJnZUNoYXJnZXMsXG4gICAgICB0aGVybWFsQ29vbGRvd246IE51bWJlcih0aGlzLnRoZXJtYWxDb29sZG93bi50b0ZpeGVkKDEpKSxcbiAgICAgIHNlbGVjdGVkVG9vbDogdGhpcy5zZWxlY3RlZFRvb2wsXG4gICAgICBwYXVzZWQ6IHRoaXMucGF1c2VkLFxuICAgICAgbGl2ZXM6IHRoaXMucHVyZ2VDaGFyZ2VzICsgMSxcbiAgICAgIHBsYXllcjogeyByb3c6IHRoaXMuaG92ZXJSb3csIGNvbDogdGhpcy5ob3ZlckNvbCwgdG9vbDogdGhpcy5zZWxlY3RlZFRvb2wgfSxcbiAgICB9O1xuICB9XG59XG4iLCAiaW1wb3J0IHsgY3JlYXRlQXVkaW8gfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvJztcbmltcG9ydCB7IGxvYWRTdGF0ZSwgc2F2ZVN0YXRlIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5pbXBvcnQgeyBHUklEX1NJWkUsIFRPT0xfQ09ORklHIH0gZnJvbSAnLi9jb25zdGFudHMnO1xuaW1wb3J0IHsgT3JpZ2FtaVJlbmRlcmVyIH0gZnJvbSAnLi9yZW5kZXJlcic7XG5pbXBvcnQgeyBPcmlnYW1pU2ltdWxhdGlvbiB9IGZyb20gJy4vc2ltdWxhdGlvbic7XG5pbXBvcnQgdHlwZSB7IEF1ZGlvQ3VlLCBUb29sSWQgfSBmcm9tICcuL3R5cGVzJztcblxuY29uc3QgU1RPUkFHRV9LRVkgPSAnYW15bG9pZF9vcmlnYW1pX3YxJztcblxuaW50ZXJmYWNlIFNhdmVkUHJvZ3Jlc3Mge1xuICBiZXN0U2NvcmU6IG51bWJlcjtcbn1cblxuY29uc3QgY2FudmFzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2dhbWUtY2FudmFzJykgYXMgSFRNTENhbnZhc0VsZW1lbnQ7XG5jb25zdCBsYW5kc2NhcGVDYW52YXMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbGFuZHNjYXBlLWNhbnZhcycpIGFzIEhUTUxDYW52YXNFbGVtZW50IHwgbnVsbDtcbmNvbnN0IGh1ZEVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZCcpIGFzIEhUTUxEaXZFbGVtZW50O1xuY29uc3QgdGl0bGVPdmVybGF5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RpdGxlLW92ZXJsYXknKSBhcyBIVE1MRGl2RWxlbWVudDtcbmNvbnN0IGdhbWVvdmVyT3ZlcmxheSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdnYW1lb3Zlci1vdmVybGF5JykgYXMgSFRNTERpdkVsZW1lbnQ7XG5cbmNvbnN0IGh1ZFdhdmUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXdhdmUnKSBhcyBIVE1MU3BhbkVsZW1lbnQ7XG5jb25zdCBodWRTdGFiaWxpdHkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXN0YWJpbGl0eScpIGFzIEhUTUxTcGFuRWxlbWVudDtcbmNvbnN0IGh1ZEVuZXJneSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtZW5lcmd5JykgYXMgSFRNTFNwYW5FbGVtZW50O1xuY29uc3QgaHVkU2NvcmUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXNjb3JlJykgYXMgSFRNTFNwYW5FbGVtZW50O1xuY29uc3QgaHVkQ3ljbGVGaWxsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1jeWNsZS1maWxsJykgYXMgSFRNTERpdkVsZW1lbnQ7XG5jb25zdCBodWRUaXAgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXRpcCcpIGFzIEhUTUxEaXZFbGVtZW50O1xuXG5jb25zdCBjZFRoZXJtYWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY2QtdGhlcm1hbCcpIGFzIEhUTUxTcGFuRWxlbWVudDtcbmNvbnN0IGNoYXJnZXNQdXJnZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjaGFyZ2VzLXB1cmdlJykgYXMgSFRNTFNwYW5FbGVtZW50O1xuXG5jb25zdCBidG5TdGFydCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tc3RhcnQnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbmNvbnN0IGJ0blJldHJ5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1yZXRyeScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuY29uc3QgYnRuUGF1c2UgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXBhdXNlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5jb25zdCBidG5NdXRlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1tdXRlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5jb25zdCBidG5SZXN0YXJ0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1yZXN0YXJ0JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5jb25zdCB0aXRsZUhvd0xpbmUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndGl0bGUtaG93LWxpbmUnKSBhcyBIVE1MRGl2RWxlbWVudDtcblxuY29uc3QgZ29TY29yZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdnby1zY29yZScpIGFzIEhUTUxEaXZFbGVtZW50O1xuY29uc3QgZ29XYXZlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2dvLXdhdmUnKSBhcyBIVE1MRGl2RWxlbWVudDtcbmNvbnN0IGdvUmVmb2xkZWQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZ28tcmVmb2xkZWQnKSBhcyBIVE1MRGl2RWxlbWVudDtcbmNvbnN0IGdvUmVhc29uID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2dhbWVvdmVyLXJlYXNvbicpIGFzIEhUTUxQYXJhZ3JhcGhFbGVtZW50O1xuXG5jb25zdCB0b29sQnV0dG9uczogUmVjb3JkPFRvb2xJZCwgSFRNTEJ1dHRvbkVsZW1lbnQ+ID0ge1xuICBjaGFwZXJvbmU6IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0b29sLWNoYXBlcm9uZScpIGFzIEhUTUxCdXR0b25FbGVtZW50LFxuICBiYXJyaWVyOiBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndG9vbC1iYXJyaWVyJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQsXG4gIHRoZXJtYWw6IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0b29sLXRoZXJtYWwnKSBhcyBIVE1MQnV0dG9uRWxlbWVudCxcbiAgcHVyZ2U6IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0b29sLXB1cmdlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQsXG59O1xuXG5jb25zdCBpc0NvYXJzZVBvaW50ZXIgPSB3aW5kb3cubWF0Y2hNZWRpYT8uKCcocG9pbnRlcjogY29hcnNlKScpLm1hdGNoZXMgPz8gZmFsc2U7XG5pZiAoaXNDb2Fyc2VQb2ludGVyICYmIHRpdGxlSG93TGluZSkge1xuICB0aXRsZUhvd0xpbmUudGV4dENvbnRlbnQgPSAnVGFwIGEgdG9vbCBiZWxvdywgdGhlbiB0YXAgYW55IHByb3RlaW4gdGlsZSB0byBhY3QnO1xufVxuXG4vLyBBdWRpbyBzZXR1cCB2aWEgQHBpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpb1xuY29uc3QgYXVkaW8gPSBjcmVhdGVBdWRpbyh7XG4gIGJnbVZvbHVtZTogMC4zMixcbiAgc2Z4Vm9sdW1lOiAwLjcsXG4gIG11dGVTdG9yYWdlS2V5OiAnYW15bG9pZF9vcmlnYW1pX211dGVkJyxcbiAgZGVmYXVsdFNmeE1pbkdhcE1zOiA0MCxcbn0pO1xuXG5sZXQgYXVkaW9Mb2FkZWQgPSBmYWxzZTtcbmxldCBiZ21TdGFydGVkID0gZmFsc2U7XG5cbmNvbnN0IEFVRElPX1RSQUNLUzogUmVjb3JkPHN0cmluZywgc3RyaW5nPiA9IHtcbiAgYmdtOiAnYXNzZXRzL2F1ZGlvL2JnbV9vcmlnYW1pLm1wMycsXG4gIHBhcGVyX2ZvbGQ6ICdhc3NldHMvYXVkaW8vc2Z4X3BhcGVyX2ZvbGQud2F2JyxcbiAgY2hhcGVyb25lOiAnYXNzZXRzL2F1ZGlvL3NmeF9jaGFwZXJvbmUud2F2JyxcbiAgYmFycmllcjogJ2Fzc2V0cy9hdWRpby9zZnhfYmFycmllci53YXYnLFxuICB0aGVybWFsOiAnYXNzZXRzL2F1ZGlvL3NmeF90aGVybWFsLndhdicsXG4gIGNsdW1wOiAnYXNzZXRzL2F1ZGlvL3NmeF9jbHVtcC53YXYnLFxuICBwcmVzc3VyZTogJ2Fzc2V0cy9hdWRpby9zZnhfcHJlc3N1cmUud2F2JyxcbiAgcHVyZ2U6ICdhc3NldHMvYXVkaW8vc2Z4X3B1cmdlLndhdicsXG4gIGNsZWFyOiAnYXNzZXRzL2F1ZGlvL3NmeF9jbGVhci53YXYnLFxuICBnYW1lb3ZlcjogJ2Fzc2V0cy9hdWRpby9zZnhfZ2FtZW92ZXIud2F2JyxcbiAgY2xpY2s6ICdhc3NldHMvYXVkaW8vc2Z4X2NsaWNrLndhdicsXG59O1xuXG5mdW5jdGlvbiB1bmxvY2tBbmRTdGFydEF1ZGlvKCk6IHZvaWQge1xuICBhdWRpby51bmxvY2soKTtcbiAgaWYgKCFhdWRpb0xvYWRlZCkge1xuICAgIGF1ZGlvTG9hZGVkID0gdHJ1ZTtcbiAgICBhdWRpby5sb2FkKEFVRElPX1RSQUNLUykudGhlbigoKSA9PiB7XG4gICAgICBpZiAoIWJnbVN0YXJ0ZWQgJiYgIWF1ZGlvLmlzTXV0ZWQoKSkge1xuICAgICAgICBiZ21TdGFydGVkID0gdHJ1ZTtcbiAgICAgICAgYXVkaW8ucGxheUJnbSgnYmdtJywgeyBsb29wOiB0cnVlLCBmYWRlTXM6IDcwMCB9KTtcbiAgICAgIH1cbiAgICB9KS5jYXRjaCgoKSA9PiB7XG4gICAgICAvLyBJZ25vcmUgYXVkaW8gbG9hZCBlcnJvcnMgaW4gaGVhZGxlc3MgZW52aXJvbm1lbnRzXG4gICAgfSk7XG4gIH0gZWxzZSBpZiAoIWJnbVN0YXJ0ZWQgJiYgIWF1ZGlvLmlzTXV0ZWQoKSkge1xuICAgIGJnbVN0YXJ0ZWQgPSB0cnVlO1xuICAgIGF1ZGlvLnBsYXlCZ20oJ2JnbScsIHsgbG9vcDogdHJ1ZSwgZmFkZU1zOiA0MDAgfSk7XG4gIH1cbn1cblxuZnVuY3Rpb24gcGxheUN1ZShjdWU6IEF1ZGlvQ3VlKTogdm9pZCB7XG4gIGlmICghYXVkaW9Mb2FkZWQgfHwgYXVkaW8uaXNNdXRlZCgpKSByZXR1cm47XG4gIGF1ZGlvLnBsYXlTZngoY3VlLCB7IGppdHRlcjogMC4wNCB9KTtcbn1cblxuZnVuY3Rpb24gdXBkYXRlTXV0ZUJ1dHRvbigpOiB2b2lkIHtcbiAgYnRuTXV0ZS50ZXh0Q29udGVudCA9IGF1ZGlvLmlzTXV0ZWQoKSA/ICdTRlggT0ZGJyA6ICdTRlggT04nO1xufVxuXG5jb25zdCByZW5kZXJlciA9IG5ldyBPcmlnYW1pUmVuZGVyZXIoY2FudmFzLCBsYW5kc2NhcGVDYW52YXMpO1xuY29uc3Qgc2ltID0gbmV3IE9yaWdhbWlTaW11bGF0aW9uKHBsYXlDdWUsICgpID0+IHtcbiAgc3luY0h1ZCgpO1xuICBpZiAoc2ltLnNjcmVlbiA9PT0gJ2dhbWVvdmVyJykge1xuICAgIHNhdmVTdGF0ZTxTYXZlZFByb2dyZXNzPihTVE9SQUdFX0tFWSwgeyBiZXN0U2NvcmU6IHNpbS5iZXN0U2NvcmUgfSkuY2F0Y2goKCkgPT4ge30pO1xuICB9XG59KTtcblxuLy8gSHlkcmF0ZSBzYXZlZCBiZXN0IHNjb3JlXG5sb2FkU3RhdGU8U2F2ZWRQcm9ncmVzcz4oU1RPUkFHRV9LRVksIHsgYmVzdFNjb3JlOiAwIH0pXG4gIC50aGVuKChzYXZlZCkgPT4ge1xuICAgIGlmIChzYXZlZCAmJiB0eXBlb2Ygc2F2ZWQuYmVzdFNjb3JlID09PSAnbnVtYmVyJykge1xuICAgICAgc2ltLmJlc3RTY29yZSA9IE1hdGgubWF4KHNpbS5iZXN0U2NvcmUsIHNhdmVkLmJlc3RTY29yZSk7XG4gICAgfVxuICB9KVxuICAuY2F0Y2goKCkgPT4ge30pO1xuXG5mdW5jdGlvbiBzeW5jSHVkKCk6IHZvaWQge1xuICBjb25zdCBzbmFwID0gc2ltLmdldFNuYXBzaG90KCk7XG4gIHdpbmRvdy5nYW1lIS5zdGF0ZSA9IHNuYXA7XG5cbiAgaWYgKHNuYXAuc2NyZWVuID09PSAndGl0bGUnKSB7XG4gICAgdGl0bGVPdmVybGF5LmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIGdhbWVvdmVyT3ZlcmxheS5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICBodWRFbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgfSBlbHNlIGlmIChzbmFwLnNjcmVlbiA9PT0gJ3BsYXlpbmcnKSB7XG4gICAgdGl0bGVPdmVybGF5LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIGdhbWVvdmVyT3ZlcmxheS5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICBodWRFbC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgfSBlbHNlIHtcbiAgICB0aXRsZU92ZXJsYXkuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgZ2FtZW92ZXJPdmVybGF5LmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIGh1ZEVsLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIGdvU2NvcmUudGV4dENvbnRlbnQgPSBTdHJpbmcoc25hcC5zY29yZSk7XG4gICAgZ29XYXZlLnRleHRDb250ZW50ID0gU3RyaW5nKHNuYXAud2F2ZSk7XG4gICAgZ29SZWZvbGRlZC50ZXh0Q29udGVudCA9IFN0cmluZyhzbmFwLnJlZm9sZGVkQ291bnQpO1xuICAgIGdvUmVhc29uLnRleHRDb250ZW50ID0gc2ltLmdhbWVPdmVyUmVhc29uO1xuICB9XG5cbiAgaHVkV2F2ZS50ZXh0Q29udGVudCA9IFN0cmluZyhzbmFwLndhdmUpLnBhZFN0YXJ0KDIsICcwJyk7XG4gIGh1ZFN0YWJpbGl0eS50ZXh0Q29udGVudCA9IGAke3NuYXAuc3RhYmlsaXR5fSVgO1xuICBodWRTdGFiaWxpdHkuY2xhc3NOYW1lID1cbiAgICAnc3RhdC12YWx1ZSAnICsgKHNuYXAuc3RhYmlsaXR5ID49IDU1ID8gJ3RlYWwnIDogc25hcC5zdGFiaWxpdHkgPj0gMzUgPyAnYW1iZXInIDogJ2NyaW1zb24nKTtcbiAgaHVkRW5lcmd5LnRleHRDb250ZW50ID0gU3RyaW5nKHNuYXAuZW5lcmd5KTtcbiAgaHVkU2NvcmUudGV4dENvbnRlbnQgPSBTdHJpbmcoc25hcC5zY29yZSk7XG5cbiAgY29uc3QgY3ljbGVQY3QgPSBNYXRoLm1pbigxMDAsIE1hdGgubWF4KDAsIChzaW0udGlja1RpbWVyIC8gc2ltLnRpY2tEdXJhdGlvbikgKiAxMDApKTtcbiAgaHVkQ3ljbGVGaWxsLnN0eWxlLndpZHRoID0gYCR7Y3ljbGVQY3QudG9GaXhlZCgxKX0lYDtcblxuICBidG5QYXVzZS50ZXh0Q29udGVudCA9IHNpbS5wYXVzZWQgPyAnUkVTVU1FJyA6ICdQQVVTRSc7XG5cbiAgLy8gVG9vbCBzdGF0ZXNcbiAgY29uc3QgdG9vbHM6IFRvb2xJZFtdID0gWydjaGFwZXJvbmUnLCAnYmFycmllcicsICd0aGVybWFsJywgJ3B1cmdlJ107XG4gIGZvciAoY29uc3QgaWQgb2YgdG9vbHMpIHtcbiAgICBjb25zdCBidG4gPSB0b29sQnV0dG9uc1tpZF07XG4gICAgY29uc3QgY29zdCA9IFRPT0xfQ09ORklHW2lkXS5jb3N0O1xuICAgIGJ0bi5jbGFzc0xpc3QudG9nZ2xlKCdhY3RpdmUnLCBzbmFwLnNlbGVjdGVkVG9vbCA9PT0gaWQpO1xuICAgIGNvbnN0IHVuYXZhaWxhYmxlID1cbiAgICAgIHNuYXAuZW5lcmd5IDwgY29zdCB8fFxuICAgICAgKGlkID09PSAndGhlcm1hbCcgJiYgc2ltLnRoZXJtYWxDb29sZG93biA+IDApIHx8XG4gICAgICAoaWQgPT09ICdwdXJnZScgJiYgc2ltLnB1cmdlQ2hhcmdlcyA8PSAwKTtcbiAgICBidG4uY2xhc3NMaXN0LnRvZ2dsZSgnZGlzYWJsZWQnLCB1bmF2YWlsYWJsZSk7XG4gIH1cblxuICBjZFRoZXJtYWwudGV4dENvbnRlbnQgPVxuICAgIHNpbS50aGVybWFsQ29vbGRvd24gPiAwID8gYCR7TWF0aC5jZWlsKHNpbS50aGVybWFsQ29vbGRvd24pfXNgIDogJ1JFQURZJztcbiAgY2hhcmdlc1B1cmdlLnRleHRDb250ZW50ID0gYHgke3NpbS5wdXJnZUNoYXJnZXN9YDtcblxuICBjb25zdCBjZmcgPSBUT09MX0NPTkZJR1tzbmFwLnNlbGVjdGVkVG9vbF07XG4gIGh1ZFRpcC50ZXh0Q29udGVudCA9IGlzQ29hcnNlUG9pbnRlciA/IGNmZy50aXBUb3VjaCA6IGNmZy50aXBEZXNrdG9wO1xufVxuXG4vLyBWaWV3cG9ydCByZXNpemUgaGFuZGxpbmdcbmxldCB2aWV3VyA9IHdpbmRvdy5pbm5lcldpZHRoO1xubGV0IHZpZXdIID0gd2luZG93LmlubmVySGVpZ2h0O1xuXG5mdW5jdGlvbiBoYW5kbGVSZXNpemUoKTogdm9pZCB7XG4gIHZpZXdXID0gd2luZG93LmlubmVyV2lkdGg7XG4gIHZpZXdIID0gd2luZG93LmlubmVySGVpZ2h0O1xuICByZW5kZXJlci5yZXNpemUodmlld1csIHZpZXdIKTtcbn1cbndpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdyZXNpemUnLCBoYW5kbGVSZXNpemUpO1xuaGFuZGxlUmVzaXplKCk7XG5cbi8vIFBvaW50ZXIgaW5wdXQgb24gY2FudmFzXG5jYW52YXMuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcm1vdmUnLCAoZSkgPT4ge1xuICBjb25zdCBjZWxsID0gcmVuZGVyZXIuc2NyZWVuVG9DZWxsKGUuY2xpZW50WCwgZS5jbGllbnRZKTtcbiAgaWYgKGNlbGwpIHtcbiAgICBzaW0uaG92ZXJSb3cgPSBjZWxsLnJvdztcbiAgICBzaW0uaG92ZXJDb2wgPSBjZWxsLmNvbDtcbiAgICBzaW0ucG9pbnRlck9uR3JpZCA9IHRydWU7XG4gIH0gZWxzZSB7XG4gICAgc2ltLnBvaW50ZXJPbkdyaWQgPSBmYWxzZTtcbiAgfVxufSk7XG5cbmNhbnZhcy5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVybGVhdmUnLCAoKSA9PiB7XG4gIHNpbS5wb2ludGVyT25HcmlkID0gZmFsc2U7XG59KTtcblxuY2FudmFzLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgKGUpID0+IHtcbiAgdW5sb2NrQW5kU3RhcnRBdWRpbygpO1xuICBpZiAoc2ltLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG4gIGNvbnN0IGNlbGwgPSByZW5kZXJlci5zY3JlZW5Ub0NlbGwoZS5jbGllbnRYLCBlLmNsaWVudFkpO1xuICBpZiAoY2VsbCkge1xuICAgIHNpbS5ob3ZlclJvdyA9IGNlbGwucm93O1xuICAgIHNpbS5ob3ZlckNvbCA9IGNlbGwuY29sO1xuICAgIHNpbS5wb2ludGVyT25HcmlkID0gdHJ1ZTtcbiAgICBzaW0uYWN0QXQoY2VsbC5yb3csIGNlbGwuY29sKTtcbiAgICBpZiAoaXNDb2Fyc2VQb2ludGVyICYmIG5hdmlnYXRvci52aWJyYXRlKSB7XG4gICAgICBuYXZpZ2F0b3IudmlicmF0ZSgxMik7XG4gICAgfVxuICB9XG59KTtcblxuLy8gVG9vbCBkb2NrIGJ1dHRvbnNcbihPYmplY3Qua2V5cyh0b29sQnV0dG9ucykgYXMgVG9vbElkW10pLmZvckVhY2goKGlkKSA9PiB7XG4gIHRvb2xCdXR0b25zW2lkXS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICB1bmxvY2tBbmRTdGFydEF1ZGlvKCk7XG4gICAgc2ltLnNlbGVjdFRvb2woaWQpO1xuICB9KTtcbn0pO1xuXG5idG5TdGFydC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgdW5sb2NrQW5kU3RhcnRBdWRpbygpO1xuICBzaW0uc3RhcnROZXdHYW1lKCk7XG59KTtcblxuYnRuUmV0cnkuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gIHVubG9ja0FuZFN0YXJ0QXVkaW8oKTtcbiAgc2ltLnN0YXJ0TmV3R2FtZSgpO1xufSk7XG5cbmJ0blBhdXNlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICB1bmxvY2tBbmRTdGFydEF1ZGlvKCk7XG4gIGlmIChzaW0uc2NyZWVuID09PSAncGxheWluZycpIHtcbiAgICBzaW0ucGF1c2VkID0gIXNpbS5wYXVzZWQ7XG4gICAgcGxheUN1ZSgnY2xpY2snKTtcbiAgICBzeW5jSHVkKCk7XG4gIH1cbn0pO1xuXG5idG5NdXRlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICB1bmxvY2tBbmRTdGFydEF1ZGlvKCk7XG4gIGF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgaWYgKCFhdWRpby5pc011dGVkKCkgJiYgIWJnbVN0YXJ0ZWQgJiYgYXVkaW9Mb2FkZWQpIHtcbiAgICBiZ21TdGFydGVkID0gdHJ1ZTtcbiAgICBhdWRpby5wbGF5QmdtKCdiZ20nLCB7IGxvb3A6IHRydWUsIGZhZGVNczogMzAwIH0pO1xuICB9XG4gIHVwZGF0ZU11dGVCdXR0b24oKTtcbn0pO1xuXG5idG5SZXN0YXJ0LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICB1bmxvY2tBbmRTdGFydEF1ZGlvKCk7XG4gIHNpbS5zdGFydE5ld0dhbWUoKTtcbn0pO1xuXG4vLyBLZXlib2FyZCBzaG9ydGN1dHNcbndpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgKGUpID0+IHtcbiAgdW5sb2NrQW5kU3RhcnRBdWRpbygpO1xuICBpZiAoc2ltLnNjcmVlbiA9PT0gJ3RpdGxlJyAmJiAoZS5jb2RlID09PSAnRW50ZXInIHx8IGUuY29kZSA9PT0gJ1NwYWNlJykpIHtcbiAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgc2ltLnN0YXJ0TmV3R2FtZSgpO1xuICAgIHJldHVybjtcbiAgfVxuICBpZiAoc2ltLnNjcmVlbiA9PT0gJ2dhbWVvdmVyJyAmJiAoZS5jb2RlID09PSAnRW50ZXInIHx8IGUuY29kZSA9PT0gJ0tleVInKSkge1xuICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICBzaW0uc3RhcnROZXdHYW1lKCk7XG4gICAgcmV0dXJuO1xuICB9XG4gIGlmIChzaW0uc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcblxuICBpZiAoZS5jb2RlID09PSAnRGlnaXQxJykgc2ltLnNlbGVjdFRvb2woJ2NoYXBlcm9uZScpO1xuICBlbHNlIGlmIChlLmNvZGUgPT09ICdEaWdpdDInKSBzaW0uc2VsZWN0VG9vbCgnYmFycmllcicpO1xuICBlbHNlIGlmIChlLmNvZGUgPT09ICdEaWdpdDMnKSBzaW0uc2VsZWN0VG9vbCgndGhlcm1hbCcpO1xuICBlbHNlIGlmIChlLmNvZGUgPT09ICdEaWdpdDQnKSBzaW0uc2VsZWN0VG9vbCgncHVyZ2UnKTtcbiAgZWxzZSBpZiAoZS5jb2RlID09PSAnU3BhY2UnKSB7XG4gICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgIHNpbS50cmlnZ2VyVGhlcm1hbEF0QmVzdFRhcmdldCgpO1xuICB9IGVsc2UgaWYgKGUuY29kZSA9PT0gJ0tleVInKSB7XG4gICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgIHNpbS5zdGFydE5ld0dhbWUoKTtcbiAgfSBlbHNlIGlmIChlLmNvZGUgPT09ICdLZXlQJykge1xuICAgIHNpbS5wYXVzZWQgPSAhc2ltLnBhdXNlZDtcbiAgICBzeW5jSHVkKCk7XG4gIH0gZWxzZSBpZiAoZS5jb2RlID09PSAnS2V5TScpIHtcbiAgICBhdWRpby50b2dnbGVNdXRlKCk7XG4gICAgdXBkYXRlTXV0ZUJ1dHRvbigpO1xuICB9IGVsc2UgaWYgKGUuY29kZSA9PT0gJ0Fycm93VXAnIHx8IGUuY29kZSA9PT0gJ0tleVcnKSB7XG4gICAgc2ltLnBvaW50ZXJPbkdyaWQgPSB0cnVlO1xuICAgIHNpbS5ob3ZlclJvdyA9IChzaW0uaG92ZXJSb3cgLSAxICsgR1JJRF9TSVpFKSAlIEdSSURfU0laRTtcbiAgfSBlbHNlIGlmIChlLmNvZGUgPT09ICdBcnJvd0Rvd24nIHx8IGUuY29kZSA9PT0gJ0tleVMnKSB7XG4gICAgc2ltLnBvaW50ZXJPbkdyaWQgPSB0cnVlO1xuICAgIHNpbS5ob3ZlclJvdyA9IChzaW0uaG92ZXJSb3cgKyAxKSAlIEdSSURfU0laRTtcbiAgfSBlbHNlIGlmIChlLmNvZGUgPT09ICdBcnJvd0xlZnQnIHx8IGUuY29kZSA9PT0gJ0tleUEnKSB7XG4gICAgc2ltLnBvaW50ZXJPbkdyaWQgPSB0cnVlO1xuICAgIHNpbS5ob3ZlckNvbCA9IChzaW0uaG92ZXJDb2wgLSAxICsgR1JJRF9TSVpFKSAlIEdSSURfU0laRTtcbiAgfSBlbHNlIGlmIChlLmNvZGUgPT09ICdBcnJvd1JpZ2h0JyB8fCBlLmNvZGUgPT09ICdLZXlEJykge1xuICAgIHNpbS5wb2ludGVyT25HcmlkID0gdHJ1ZTtcbiAgICBzaW0uaG92ZXJDb2wgPSAoc2ltLmhvdmVyQ29sICsgMSkgJSBHUklEX1NJWkU7XG4gIH0gZWxzZSBpZiAoZS5jb2RlID09PSAnRW50ZXInKSB7XG4gICAgc2ltLnBvaW50ZXJPbkdyaWQgPSB0cnVlO1xuICAgIHNpbS5hY3RBdChzaW0uaG92ZXJSb3csIHNpbS5ob3ZlckNvbCk7XG4gIH1cbn0pO1xuXG4vLyBIYXJkd2FyZSBnYW1lcGFkIHBvbGxpbmcgKG9wdGlvbmFsIG5hdmlnYXRpb24gJiBhY3Rpb24pXG5sZXQgZ3BDb29sZG93biA9IDA7XG5mdW5jdGlvbiBwb2xsR2FtZXBhZChkdDogbnVtYmVyKTogdm9pZCB7XG4gIGlmIChncENvb2xkb3duID4gMCkge1xuICAgIGdwQ29vbGRvd24gLT0gZHQ7XG4gICAgcmV0dXJuO1xuICB9XG4gIGNvbnN0IHBhZHMgPSBuYXZpZ2F0b3IuZ2V0R2FtZXBhZHM/LigpO1xuICBpZiAoIXBhZHMpIHJldHVybjtcbiAgY29uc3QgZ3AgPSBwYWRzWzBdO1xuICBpZiAoIWdwKSByZXR1cm47XG5cbiAgY29uc3QgYXggPSBncC5heGVzWzBdID8/IDA7XG4gIGNvbnN0IGF5ID0gZ3AuYXhlc1sxXSA/PyAwO1xuICBpZiAoTWF0aC5hYnMoYXgpID4gMC41NSB8fCBNYXRoLmFicyhheSkgPiAwLjU1KSB7XG4gICAgc2ltLnBvaW50ZXJPbkdyaWQgPSB0cnVlO1xuICAgIGlmIChheCA+IDAuNTUpIHNpbS5ob3ZlckNvbCA9IChzaW0uaG92ZXJDb2wgKyAxKSAlIEdSSURfU0laRTtcbiAgICBlbHNlIGlmIChheCA8IC0wLjU1KSBzaW0uaG92ZXJDb2wgPSAoc2ltLmhvdmVyQ29sIC0gMSArIEdSSURfU0laRSkgJSBHUklEX1NJWkU7XG4gICAgaWYgKGF5ID4gMC41NSkgc2ltLmhvdmVyUm93ID0gKHNpbS5ob3ZlclJvdyArIDEpICUgR1JJRF9TSVpFO1xuICAgIGVsc2UgaWYgKGF5IDwgLTAuNTUpIHNpbS5ob3ZlclJvdyA9IChzaW0uaG92ZXJSb3cgLSAxICsgR1JJRF9TSVpFKSAlIEdSSURfU0laRTtcbiAgICBncENvb2xkb3duID0gMC4xNjtcbiAgfVxuICBpZiAoZ3AuYnV0dG9uc1swXT8ucHJlc3NlZCkge1xuICAgIGlmIChzaW0uc2NyZWVuID09PSAndGl0bGUnIHx8IHNpbS5zY3JlZW4gPT09ICdnYW1lb3ZlcicpIHNpbS5zdGFydE5ld0dhbWUoKTtcbiAgICBlbHNlIHNpbS5hY3RBdChzaW0uaG92ZXJSb3csIHNpbS5ob3ZlckNvbCk7XG4gICAgZ3BDb29sZG93biA9IDAuMjQ7XG4gIH0gZWxzZSBpZiAoZ3AuYnV0dG9uc1sxXT8ucHJlc3NlZCAmJiBzaW0uc2NyZWVuID09PSAncGxheWluZycpIHtcbiAgICBjb25zdCBvcmRlcjogVG9vbElkW10gPSBbJ2NoYXBlcm9uZScsICdiYXJyaWVyJywgJ3RoZXJtYWwnLCAncHVyZ2UnXTtcbiAgICBjb25zdCBuZXh0ID0gb3JkZXJbKG9yZGVyLmluZGV4T2Yoc2ltLnNlbGVjdGVkVG9vbCkgKyAxKSAlIG9yZGVyLmxlbmd0aF07XG4gICAgc2ltLnNlbGVjdFRvb2wobmV4dCk7XG4gICAgZ3BDb29sZG93biA9IDAuMjQ7XG4gIH0gZWxzZSBpZiAoZ3AuYnV0dG9uc1syXT8ucHJlc3NlZCAmJiBzaW0uc2NyZWVuID09PSAncGxheWluZycpIHtcbiAgICBzaW0udHJpZ2dlclRoZXJtYWxBdEJlc3RUYXJnZXQoKTtcbiAgICBncENvb2xkb3duID0gMC4zO1xuICB9XG59XG5cbi8vIEV4cG9zZSBkZXRlcm1pbmlzdGljIHdpbmRvdy5nYW1lIGhhbmRsZVxud2luZG93LmdhbWUgPSB7XG4gIHN0YXRlOiBzaW0uZ2V0U25hcHNob3QoKSxcbiAgc2ltKHNlY29uZHM6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IHN0ZXBzID0gTWF0aC5tYXgoMSwgTWF0aC5yb3VuZChzZWNvbmRzICogNjApKTtcbiAgICBjb25zdCBkdCA9IHNlY29uZHMgLyBzdGVwcztcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IHN0ZXBzOyBpKyspIHtcbiAgICAgIHNpbS51cGRhdGUoZHQpO1xuICAgIH1cbiAgICBzeW5jSHVkKCk7XG4gICAgcmVuZGVyZXIucmVuZGVyKHNpbSwgdmlld1csIHZpZXdIKTtcbiAgfSxcbiAgcGF1c2UoKTogdm9pZCB7XG4gICAgc2ltLnBhdXNlZCA9IHRydWU7XG4gICAgc3luY0h1ZCgpO1xuICB9LFxuICByZXN1bWUoKTogdm9pZCB7XG4gICAgc2ltLnBhdXNlZCA9IGZhbHNlO1xuICAgIHN5bmNIdWQoKTtcbiAgfSxcbiAgc3RhcnQoKTogdm9pZCB7XG4gICAgc2ltLnN0YXJ0TmV3R2FtZSgpO1xuICAgIHJlbmRlcmVyLnJlbmRlcihzaW0sIHZpZXdXLCB2aWV3SCk7XG4gIH0sXG4gIHJlc3RhcnQoKTogdm9pZCB7XG4gICAgc2ltLnN0YXJ0TmV3R2FtZSgpO1xuICAgIHJlbmRlcmVyLnJlbmRlcihzaW0sIHZpZXdXLCB2aWV3SCk7XG4gIH0sXG4gIHNlbGVjdFRvb2wodG9vbDogVG9vbElkKTogdm9pZCB7XG4gICAgc2ltLnNlbGVjdFRvb2wodG9vbCk7XG4gIH0sXG4gIGFjdEF0KHJvdzogbnVtYmVyLCBjb2w6IG51bWJlcik6IGJvb2xlYW4ge1xuICAgIGNvbnN0IG9rID0gc2ltLmFjdEF0KHJvdywgY29sKTtcbiAgICByZW5kZXJlci5yZW5kZXIoc2ltLCB2aWV3Vywgdmlld0gpO1xuICAgIHJldHVybiBvaztcbiAgfSxcbn07XG5cbnVwZGF0ZU11dGVCdXR0b24oKTtcbnN5bmNIdWQoKTtcblxuLy8gTWFpbiBSQUYgbG9vcFxubGV0IGxhc3RUcyA9IHBlcmZvcm1hbmNlLm5vdygpO1xubGV0IGh1ZEFjY3VtID0gMDtcblxuZnVuY3Rpb24gZnJhbWUobm93OiBudW1iZXIpOiB2b2lkIHtcbiAgY29uc3QgZHQgPSBNYXRoLm1pbigwLjA1LCBNYXRoLm1heCgwLCAobm93IC0gbGFzdFRzKSAvIDEwMDApKTtcbiAgbGFzdFRzID0gbm93O1xuXG4gIHBvbGxHYW1lcGFkKGR0KTtcbiAgc2ltLnVwZGF0ZShkdCk7XG4gIHJlbmRlcmVyLnJlbmRlcihzaW0sIHZpZXdXLCB2aWV3SCk7XG5cbiAgaHVkQWNjdW0gKz0gZHQ7XG4gIGlmIChodWRBY2N1bSA+PSAwLjA4KSB7XG4gICAgaHVkQWNjdW0gPSAwO1xuICAgIHN5bmNIdWQoKTtcbiAgfVxuXG4gIHJlcXVlc3RBbmltYXRpb25GcmFtZShmcmFtZSk7XG59XG5cbi8vIEVuc3VyZSBjdXN0b20gZm9udHMgYXJlIHJlYWR5IGJlZm9yZSBpbml0aWFsIGNyaXNwIGNhbnZhcyB0ZXh0IHJlbmRlclxuaWYgKGRvY3VtZW50LmZvbnRzICYmIGRvY3VtZW50LmZvbnRzLnJlYWR5KSB7XG4gIGRvY3VtZW50LmZvbnRzLnJlYWR5LnRoZW4oKCkgPT4ge1xuICAgIHJlbmRlcmVyLnJlbmRlcihzaW0sIHZpZXdXLCB2aWV3SCk7XG4gIH0pLmNhdGNoKCgpID0+IHt9KTtcbn1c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QSxJQUNBLE1BQU0sS0FBYSxLQUFzQjtBQUN2QyxZQUFNLEtBQUssSUFBSSxNQUFNLEtBQUssR0FBRztBQUM3QixlQUFTLE9BQU8sS0FBSyxPQUFPLEtBQUs7QUFDakMsYUFBTztBQUFBLElBQ1Q7QUFBQSxFQUNGO0FBRUEsbUJBQWlCO0FBQ2pCLFVBQVE7QUFHUixNQUFJLFNBQVMsWUFBWSxJQUFJO0FBQzdCLE1BQUksV0FBVztBQUVmLFdBQVMsTUFBTSxLQUFtQjtBQUNoQyxVQUFNLEtBQUssS0FBSyxJQUFJLE1BQU0sS0FBSyxJQUFJLElBQUksTUFBTSxVQUFVLEdBQUksQ0FBQztBQUM1RCxhQUFTO0FBRVQsZ0JBQVksRUFBRTtBQUNkLFFBQUksT0FBTyxFQUFFO0FBQ2IsYUFBUyxPQUFPLEtBQUssT0FBTyxLQUFLO0FBRWpDLGdCQUFZO0FBQ1osUUFBSSxZQUFZLE1BQU07QUFDcEIsaUJBQVc7QUFDWCxjQUFRO0FBQUEsSUFDVjtBQUVBLDBCQUFzQixLQUFLO0FBQUEsRUFDN0I7QUFHQSxNQUFJLFNBQVMsU0FBUyxTQUFTLE1BQU0sT0FBTztBQUMxQyxhQUFTLE1BQU0sTUFBTSxLQUFLLE1BQU07QUFDOUIsZUFBUyxPQUFPLEtBQUssT0FBTyxLQUFLO0FBQUEsSUFDbkMsQ0FBQyxFQUFFLE1BQU0sTUFBTTtBQUFBLElBQUMsQ0FBQztBQUFBLEVBQ25CO0FBRUEsd0JBQXNCLEtBQUs7IiwKICAibmFtZXMiOiBbImNhbnZhcyIsICJsYW5kc2NhcGVDYW52YXMiLCAic2ltIiwgInZpZXdXIiwgInZpZXdIIl0KfQo=
