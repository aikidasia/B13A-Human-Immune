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
  var SoundController = class {
    audio;
    bgmLoaded = false;
    bgmStarted = false;
    constructor() {
      this.audio = createAudio({
        bgmVolume: 0.38,
        sfxVolume: 0.7,
        muteStorageKey: "fever_cycle_oversight_muted",
        defaultSfxMinGapMs: 45
      });
    }
    async init() {
      try {
        const res = await this.audio.load({
          bgm: "assets/audio/bgm_tropical_pulse.mp3"
        });
        this.bgmLoaded = res.loaded.includes("bgm");
      } catch {
        this.bgmLoaded = false;
      }
    }
    unlockAndStartBgm() {
      this.audio.unlock();
      if (this.bgmLoaded && !this.bgmStarted) {
        this.bgmStarted = true;
        this.audio.playBgm("bgm", { loop: true, volume: 0.36, fadeMs: 600 });
      }
    }
    toggleMute() {
      this.audio.unlock();
      return this.audio.toggleMute();
    }
    isMuted() {
      return this.audio.isMuted();
    }
    tone(freq, endFreq, duration, type = "triangle", gainPeak = 0.22, delay = 0) {
      if (this.audio.isMuted()) return;
      const ctx = this.audio.context;
      const sfxGain = this.audio.sfxGain;
      if (!ctx || !sfxGain) return;
      const now = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (endFreq !== freq) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
      }
      g.gain.setValueAtTime(1e-4, now);
      g.gain.linearRampToValueAtTime(gainPeak, now + 0.012);
      g.gain.exponentialRampToValueAtTime(1e-4, now + duration);
      osc.connect(g);
      g.connect(sfxGain);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    }
    playClick() {
      this.tone(520, 620, 0.055, "sine", 0.14);
    }
    playDeploy() {
      this.tone(360, 660, 0.14, "triangle", 0.2);
      this.tone(540, 810, 0.12, "sine", 0.12, 0.05);
    }
    playApprove() {
      this.tone(440, 554, 0.1, "triangle", 0.18);
      this.tone(554, 659, 0.14, "triangle", 0.18, 0.08);
    }
    playAuditCatch() {
      this.tone(587, 880, 0.1, "sine", 0.2);
      this.tone(880, 1174, 0.18, "triangle", 0.2, 0.09);
    }
    playAuditClean() {
      this.tone(494, 659, 0.11, "sine", 0.16);
      this.tone(659, 784, 0.12, "sine", 0.14, 0.08);
    }
    playOverride() {
      this.tone(330, 440, 0.09, "sawtooth", 0.12);
      this.tone(440, 659, 0.16, "triangle", 0.22, 0.06);
      this.tone(659, 880, 0.2, "sine", 0.18, 0.14);
    }
    playFeverSpike() {
      this.tone(180, 92, 0.28, "sawtooth", 0.22);
      this.tone(240, 140, 0.22, "triangle", 0.16, 0.08);
    }
    playDenialAlert() {
      this.tone(290, 210, 0.18, "sawtooth", 0.18);
      this.tone(210, 150, 0.24, "sawtooth", 0.18, 0.14);
    }
    playLogjam() {
      this.tone(220, 185, 0.14, "square", 0.12);
      this.tone(185, 145, 0.16, "square", 0.12, 0.13);
    }
    playClearLogjam() {
      this.tone(392, 587, 0.12, "triangle", 0.18);
      this.tone(587, 784, 0.15, "sine", 0.18, 0.07);
    }
    playStabilized() {
      this.tone(523, 523, 0.12, "triangle", 0.2);
      this.tone(659, 659, 0.14, "triangle", 0.2, 0.1);
      this.tone(784, 1046, 0.26, "sine", 0.22, 0.2);
    }
    playVictory() {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((n, idx) => {
        this.tone(n, n, 0.26, "triangle", 0.22, idx * 0.11);
      });
    }
    playDefeat() {
      const notes = [349.23, 311.13, 261.63, 196];
      notes.forEach((n, idx) => {
        this.tone(n, n * 0.96, 0.28, "sawtooth", 0.14, idx * 0.14);
      });
    }
  };

  // src/hud.ts
  var HudController = class {
    actions;
    lastQueueSignature = "";
    lastScreen = "";
    // Cached DOM references
    elTransmission = document.getElementById("hud-transmission");
    elBarTransmission = document.getElementById("bar-transmission");
    elEquity = document.getElementById("hud-equity");
    elDenials = document.getElementById("hud-denials");
    elTimer = document.getElementById("hud-timer");
    elRisk = document.getElementById("hud-risk");
    elScore = document.getElementById("hud-score");
    elStockMeds = document.getElementById("stock-antimalarials");
    elStockNets = document.getElementById("stock-bednets");
    elStockVector = document.getElementById("stock-vector");
    btnDeployMeds = document.getElementById("deploy-antimalarials");
    btnDeployNets = document.getElementById("deploy-bednets");
    btnDeployVector = document.getElementById("deploy-vector");
    elShipLabel = document.getElementById("shipment-label");
    elShipFill = document.getElementById("shipment-fill");
    elShipEta = document.getElementById("shipment-eta");
    elSelectedName = document.getElementById("selected-node-name");
    elSelectedMeta = document.getElementById("selected-node-meta");
    btnClearJam = document.getElementById("btn-clear-jam");
    elQueueCount = document.getElementById("queue-count");
    elQueueList = document.getElementById("queue-list");
    elMapToast = document.getElementById("map-toast");
    btnMute = document.getElementById("btn-mute");
    btnPause = document.getElementById("btn-pause");
    btnRestart = document.getElementById("btn-restart");
    elTitleOverlay = document.getElementById("title-overlay");
    btnStart = document.getElementById("btn-start");
    elTitleRecords = document.getElementById("title-records");
    elEndOverlay = document.getElementById("end-overlay");
    elEndKicker = document.getElementById("end-kicker");
    elEndTitle = document.getElementById("end-title");
    elEndDesc = document.getElementById("end-desc");
    elMedalGrid = document.getElementById("medal-grid");
    elSummaryStats = document.getElementById("summary-stats");
    btnPlayAgain = document.getElementById("btn-play-again");
    constructor(actions) {
      this.actions = actions;
      this.bindEvents();
    }
    bindEvents() {
      this.btnStart.addEventListener("click", () => this.actions.onStart());
      this.btnPlayAgain.addEventListener("click", () => this.actions.onRestart());
      this.btnRestart.addEventListener("click", () => this.actions.onRestart());
      this.btnPause.addEventListener("click", () => this.actions.onTogglePause());
      this.btnMute.addEventListener("click", () => this.actions.onToggleMute());
      this.btnDeployMeds.addEventListener("click", () => this.actions.onDeployManual("antimalarials"));
      this.btnDeployNets.addEventListener("click", () => this.actions.onDeployManual("bednets"));
      this.btnDeployVector.addEventListener("click", () => this.actions.onDeployManual("vector"));
      this.btnClearJam.addEventListener("click", () => this.actions.onClearSelectedLogjam());
      this.elQueueList.addEventListener("click", (e) => {
        const target = e.target.closest("button[data-action]");
        if (!target) return;
        const propId = target.dataset.propId;
        const action = target.dataset.action;
        if (propId && action) {
          this.actions.onProposalAction(propId, action);
        }
      });
    }
    setMutedState(muted) {
      this.btnMute.textContent = muted ? "MUTED" : "SFX ON";
      this.btnMute.classList.toggle("active", muted);
    }
    updateRecords(records) {
      if (records.victories > 0) {
        const bestTimeStr = records.bestTimeSec !== null ? `${Math.round(records.bestTimeSec)}s` : "--";
        this.elTitleRecords.textContent = `Best Score: ${records.bestScore}  \u2022  Fastest Clear: ${bestTimeStr}  \u2022  Gold Medals: ${records.goldMedalsTotal}`;
      } else {
        this.elTitleRecords.textContent = "Tip: Audit suspect lots and override AI care denials for Gold medals.";
      }
    }
    update(sim) {
      const st = sim.state;
      this.elTransmission.textContent = `${st.globalTransmission}%`;
      this.elTransmission.className = `metric-val ${st.globalTransmission === 0 ? "good" : st.globalTransmission >= 45 ? "danger" : "warn"}`;
      this.elBarTransmission.style.width = `${st.globalTransmission}%`;
      this.elEquity.textContent = `${Math.round(st.equity)}%`;
      this.elEquity.className = `metric-val ${st.equity >= 85 ? "good" : st.equity >= 65 ? "warn" : "danger"}`;
      this.elDenials.textContent = `${st.automatedDenials}`;
      this.elDenials.className = `metric-val ${st.automatedDenials === 0 ? "good" : "danger"}`;
      const mins = Math.floor(st.timeRemaining / 60);
      const secs = Math.floor(st.timeRemaining % 60);
      this.elTimer.textContent = `${mins}:${secs.toString().padStart(2, "0")}`;
      this.elTimer.className = `metric-val ${st.timeRemaining <= 35 ? "danger" : ""}`;
      const riskInt = Math.round(st.outbreakRisk);
      this.elRisk.textContent = `${riskInt}%`;
      this.elRisk.className = `metric-val ${riskInt >= 65 ? "danger" : riskInt >= 40 ? "warn" : ""}`;
      this.elScore.textContent = `SCORE ${st.score}`;
      this.btnPause.textContent = st.paused ? "RESUME" : "PAUSE";
      this.btnPause.classList.toggle("active", st.paused);
      this.elStockMeds.textContent = `${st.stocks.antimalarials}`;
      this.elStockNets.textContent = `${st.stocks.bednets}`;
      this.elStockVector.textContent = `${st.stocks.vector}`;
      const canInteract = st.screen === "playing" && !st.paused;
      this.btnDeployMeds.disabled = !canInteract || st.stocks.antimalarials <= 0;
      this.btnDeployNets.disabled = !canInteract || st.stocks.bednets <= 0;
      this.btnDeployVector.disabled = !canInteract || st.stocks.vector <= 0;
      this.elShipFill.style.width = `${Math.round(st.shipmentProgress * 100)}%`;
      this.elShipFill.classList.toggle("paused", st.shipmentPaused);
      if (st.shipmentPaused) {
        this.elShipLabel.textContent = "Shipments Paused (Logjam)";
        this.elShipEta.textContent = "BLOCKED";
      } else {
        const eta = Math.max(1, Math.ceil((1 - st.shipmentProgress) * st.shipmentInterval));
        this.elShipLabel.textContent = "Next Shipment";
        this.elShipEta.textContent = `${eta}s`;
      }
      const sel = sim.getNode(st.selectedNodeId);
      this.elSelectedName.textContent = `${sel.name}${sel.vulnerable ? " (Vulnerable Clinic)" : ""}`;
      this.elSelectedMeta.textContent = sel.stabilized ? "Stabilized \u2022 Transmission broken" : `Cases ${Math.round(sel.infection)}% \u2022 Vector ${Math.round(sel.vectorLoad)}% \u2014 Tap stock above to deploy`;
      const jammedRoute = sim.getLogjammedRouteForNode(sel.id);
      this.btnClearJam.classList.toggle("visible", Boolean(jammedRoute));
      if (st.toastTimer > 0 && st.toastMessage) {
        this.elMapToast.textContent = st.toastMessage;
        this.elMapToast.className = `visible ${st.toastTone === "alert" ? "alert" : st.toastTone === "warn" ? "warn" : ""}`;
      } else {
        this.elMapToast.className = "";
      }
      this.elQueueCount.textContent = `${st.proposals.length} PENDING`;
      const sig = st.proposals.map((p) => p.id).join("|");
      if (sig !== this.lastQueueSignature) {
        this.lastQueueSignature = sig;
        this.renderQueueCards(st.proposals);
      } else {
        this.updateQueueTimers(st.proposals);
      }
      if (st.screen !== this.lastScreen) {
        this.lastScreen = st.screen;
        document.body.classList.toggle("screen-title", st.screen === "title");
        window.dispatchEvent(new Event("resize"));
        this.elTitleOverlay.classList.toggle("hidden", st.screen !== "title");
        const isEnd = st.screen === "victory" || st.screen === "gameover";
        this.elEndOverlay.classList.toggle("hidden", !isEnd);
        if (isEnd) {
          this.renderEndModal(st);
        }
      }
    }
    renderQueueCards(proposals) {
      if (proposals.length === 0) {
        this.elQueueList.innerHTML = '<div class="queue-empty">AI Allocation System scanning nodes...<br>Next proposal incoming shortly. Deploy stock manually on any map node anytime.</div>';
        return;
      }
      this.elQueueList.innerHTML = proposals.map((p) => {
        const cardClass = p.kind === "denial" ? "proposal-card denial" : p.corrupted ? "proposal-card suspect" : "proposal-card";
        const badgeText = p.kind === "denial" ? "AI CARE DENIAL" : p.corrupted ? "SUSPECT BATCH" : "AI DISPATCH";
        const pct = Math.max(0, Math.min(100, p.timeLeft / p.maxTime * 100));
        const approveLabel = p.kind === "denial" ? "Allow" : "Approve";
        const overrideLabel = "Override";
        return `
          <div class="${cardClass}" data-card-id="${p.id}">
            <div class="prop-head">
              <span class="prop-badge">${badgeText}</span>
              <span class="prop-timer" data-timer-id="${p.id}">${Math.ceil(p.timeLeft)}s</span>
            </div>
            <div class="prop-text">${p.headline}</div>
            <div class="prop-meta">${p.rationale}<br><strong>${p.batchCode}:</strong> ${p.flagText}</div>
            <div class="prop-timer-bar">
              <div class="prop-timer-fill" data-bar-id="${p.id}" style="width:${pct}%"></div>
            </div>
            <div class="prop-actions">
              <button class="prop-btn btn-approve" type="button" data-prop-id="${p.id}" data-action="approve">${approveLabel}</button>
              <button class="prop-btn btn-audit" type="button" data-prop-id="${p.id}" data-action="audit">Audit</button>
              <button class="prop-btn btn-override" type="button" data-prop-id="${p.id}" data-action="override">${overrideLabel}</button>
            </div>
          </div>
        `;
      }).join("");
    }
    updateQueueTimers(proposals) {
      for (const p of proposals) {
        const tEl = this.elQueueList.querySelector(`[data-timer-id="${p.id}"]`);
        if (tEl) tEl.textContent = `${Math.ceil(p.timeLeft)}s`;
        const bEl = this.elQueueList.querySelector(`[data-bar-id="${p.id}"]`);
        if (bEl) {
          const pct = Math.max(0, Math.min(100, p.timeLeft / p.maxTime * 100));
          bEl.style.width = `${pct}%`;
        }
      }
    }
    tierClass(tier) {
      return `tier-${tier.toLowerCase()}`;
    }
    renderEndModal(st) {
      const won = st.screen === "victory";
      this.elEndKicker.textContent = won ? "Operation Complete \u2022 Cycle Broken" : "Crisis Threshold Exceeded";
      this.elEndTitle.textContent = won ? "Transmission Eliminated" : "Outbreak Uncontained";
      this.elEndDesc.textContent = st.endReason;
      this.elMedalGrid.innerHTML = `
      <div class="medal-card">
        <div class="medal-tier ${this.tierClass(st.medals.speed)}">${st.medals.speed}</div>
        <div class="medal-label">Speed</div>
        <div class="medal-detail">${Math.round(st.elapsed)}s elapsed</div>
      </div>
      <div class="medal-card">
        <div class="medal-tier ${this.tierClass(st.medals.equity)}">${st.medals.equity}</div>
        <div class="medal-label">Equity</div>
        <div class="medal-detail">${Math.round(st.equity)}% score</div>
      </div>
      <div class="medal-card">
        <div class="medal-tier ${this.tierClass(st.medals.zeroDenials)}">${st.medals.zeroDenials}</div>
        <div class="medal-label">0 Auto-Denials</div>
        <div class="medal-detail">${st.automatedDenials} allowed</div>
      </div>
    `;
      this.elSummaryStats.innerHTML = `
      <span>Final Score: <strong>${st.score}</strong></span>
      <span>Bad Batches Caught: <strong>${st.corruptedCaught}</strong></span>
      <span>Denials Overridden: <strong>${st.denialsOverridden}</strong></span>
      <span>Logjams Cleared: <strong>${st.logjamsCleared}</strong></span>
    `;
    }
  };

  // src/config.ts
  var CRISIS_DURATION_SEC = 210;
  var SHIPMENT_INTERVAL_SEC = 13.5;
  var AI_PROPOSAL_INTERVAL_SEC = 8.2;
  var LOGJAM_INTERVAL_SEC = 23;
  var MAX_PROPOSALS = 3;
  var NODE_CONFIGS = [
    {
      id: "highland",
      name: "Highland Clinic",
      shortName: "Highland",
      nx: 0.19,
      ny: 0.25,
      vulnerable: false,
      initialInfection: 32,
      initialVector: 40,
      humanCycleDuration: 18,
      vectorCycleDuration: 15,
      initialHumanPhase: 0.18,
      initialVectorPhase: 0.45
    },
    {
      id: "riverbed",
      name: "Riverbed Village",
      shortName: "Riverbed",
      nx: 0.48,
      ny: 0.45,
      vulnerable: true,
      initialInfection: 54,
      initialVector: 64,
      humanCycleDuration: 16,
      vectorCycleDuration: 13.5,
      initialHumanPhase: 0.52,
      initialVectorPhase: 0.22
    },
    {
      id: "marshland",
      name: "Marshland Camp",
      shortName: "Marshland",
      nx: 0.24,
      ny: 0.77,
      vulnerable: true,
      initialInfection: 48,
      initialVector: 58,
      humanCycleDuration: 17,
      vectorCycleDuration: 14,
      initialHumanPhase: 0.34,
      initialVectorPhase: 0.68
    },
    {
      id: "mangrove",
      name: "Mangrove Outpost",
      shortName: "Mangrove",
      nx: 0.72,
      ny: 0.68,
      vulnerable: false,
      initialInfection: 44,
      initialVector: 66,
      humanCycleDuration: 16.5,
      vectorCycleDuration: 13,
      initialHumanPhase: 0.65,
      initialVectorPhase: 0.12
    },
    {
      id: "coastal",
      name: "Coastal Settlement",
      shortName: "Coastal",
      nx: 0.75,
      ny: 0.27,
      vulnerable: false,
      initialInfection: 28,
      initialVector: 38,
      humanCycleDuration: 19,
      vectorCycleDuration: 15.5,
      initialHumanPhase: 0.1,
      initialVectorPhase: 0.55
    }
  ];
  var ROUTE_CONFIGS = [
    { id: "coastal-highland", from: "coastal", to: "highland", label: "Northern Ridge Road" },
    { id: "coastal-riverbed", from: "coastal", to: "riverbed", label: "Upper Estuary Barge" },
    { id: "coastal-mangrove", from: "coastal", to: "mangrove", label: "Coastal Ferry" },
    { id: "highland-riverbed", from: "highland", to: "riverbed", label: "Valley Clinic Track" },
    { id: "highland-marshland", from: "highland", to: "marshland", label: "Foothill Trail" },
    { id: "riverbed-marshland", from: "riverbed", to: "marshland", label: "Floodplain Causeway" },
    { id: "riverbed-mangrove", from: "riverbed", to: "mangrove", label: "Delta Channel" }
  ];
  var RESOURCE_META = {
    antimalarials: {
      label: "Antimalarials",
      shortLabel: "Meds",
      color: "#38bdf8",
      effectDesc: "Disrupts liver/RBC cycle & cuts infection"
    },
    bednets: {
      label: "Bed Nets",
      shortLabel: "Bed Nets",
      color: "#2dd4bf",
      effectDesc: "Blocks biting transfer & protects clinic"
    },
    vector: {
      label: "Vector Control",
      shortLabel: "Spray",
      color: "#a3e635",
      effectDesc: "Slashes Anopheles breeding & outer ring"
    }
  };
  var CORRUPTED_CLUES = [
    "Cold-chain drift +9.4\xB0C \u2022 Verify lot",
    "Sub-potent assay flag \u2022 Seal mismatch",
    "Unverified broker manifest \u2022 Inspect lot",
    "Thermal sensor gap 6h \u2022 Audit advised"
  ];
  var CLEAN_BATCH_NOTES = [
    "Cold-chain 4.1\xB0C nominal \u2022 WHO-PQ lot",
    "Seal intact \u2022 Lab assay 99.2% verified",
    "Direct depot manifest \u2022 Cold-chain OK"
  ];
  var DENIAL_RATIONALES = [
    "AI cost-efficiency filter flagged low stock priority",
    "Automated triage deprioritized remote vulnerable camp",
    "Predictive model recommended withholding scarce doses"
  ];

  // src/mapRenderer.ts
  var MapRenderer = class {
    canvas;
    ctx;
    bgImg = null;
    width = 640;
    height = 480;
    dpr = 1;
    time = 0;
    constructor(canvas) {
      this.canvas = canvas;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Could not acquire 2D canvas context");
      this.ctx = ctx;
    }
    setBackgroundImage(img) {
      this.bgImg = img;
    }
    resize() {
      const rect = this.canvas.parentElement?.getBoundingClientRect();
      if (!rect || rect.width <= 0 || rect.height <= 0) return;
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.width = Math.round(rect.width);
      this.height = Math.round(rect.height);
      this.canvas.width = Math.round(this.width * this.dpr);
      this.canvas.height = Math.round(this.height * this.dpr);
    }
    toPx(nx, ny) {
      const padX = Math.max(44, this.width * 0.08);
      const padY = Math.max(46, this.height * 0.11);
      const usableW = Math.max(100, this.width - padX * 2);
      const usableH = Math.max(100, this.height - padY * 2 - 26);
      return {
        x: padX + nx * usableW,
        y: padY + ny * usableH
      };
    }
    hitTest(clientX, clientY, state) {
      const rect = this.canvas.getBoundingClientRect();
      const x = clientX - rect.left;
      const y = clientY - rect.top;
      for (const route of state.routes) {
        if (!route.logjammed) continue;
        const mid = this.getRouteMidpoint(route, state);
        const dist = Math.hypot(x - mid.x, y - mid.y);
        if (dist <= 30) {
          return { type: "logjam", id: route.id };
        }
      }
      const nodeRadius = Math.max(30, Math.min(44, Math.min(this.width, this.height) * 0.072));
      for (const node of state.nodes) {
        const p = this.toPx(node.nx, node.ny);
        if (Math.hypot(x - p.x, y - p.y) <= nodeRadius + 10) {
          return { type: "node", id: node.id };
        }
      }
      return { type: "none" };
    }
    getRouteMidpoint(route, state) {
      const from = state.nodes.find((n) => n.id === route.from);
      const to = state.nodes.find((n) => n.id === route.to);
      const a = this.toPx(from.nx, from.ny);
      const b = this.toPx(to.nx, to.ny);
      return { x: (a.x + b.x) * 0.5, y: (a.y + b.y) * 0.5 };
    }
    render(state, dt) {
      this.time += dt;
      const ctx = this.ctx;
      ctx.save();
      ctx.scale(this.dpr, this.dpr);
      this.drawBackdrop(ctx);
      this.drawRoutes(ctx, state);
      this.drawSupplyPackets(ctx, state);
      this.drawNodes(ctx, state);
      this.drawFloatingTexts(ctx, state);
      this.drawCycleLegend(ctx, state);
      ctx.restore();
    }
    drawBackdrop(ctx) {
      ctx.fillStyle = "#07171b";
      ctx.fillRect(0, 0, this.width, this.height);
      if (this.bgImg && this.bgImg.complete && this.bgImg.naturalWidth > 0) {
        const iw = this.bgImg.naturalWidth;
        const ih = this.bgImg.naturalHeight;
        const scale = Math.max(this.width / iw, this.height / ih);
        const dw = iw * scale;
        const dh = ih * scale;
        const dx = (this.width - dw) * 0.5;
        const dy = (this.height - dh) * 0.5;
        ctx.save();
        ctx.globalAlpha = 0.72;
        ctx.drawImage(this.bgImg, dx, dy, dw, dh);
        ctx.restore();
      }
      const grad = ctx.createRadialGradient(
        this.width * 0.5,
        this.height * 0.48,
        Math.min(this.width, this.height) * 0.18,
        this.width * 0.5,
        this.height * 0.5,
        Math.max(this.width, this.height) * 0.75
      );
      grad.addColorStop(0, "rgba(6, 22, 26, 0.18)");
      grad.addColorStop(1, "rgba(4, 14, 18, 0.68)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, this.width, this.height);
      ctx.save();
      ctx.strokeStyle = "rgba(45, 212, 191, 0.06)";
      ctx.lineWidth = 1;
      const step = 64;
      for (let x = step; x < this.width; x += step) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, this.height);
        ctx.stroke();
      }
      for (let y = step; y < this.height; y += step) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(this.width, y);
        ctx.stroke();
      }
      ctx.restore();
    }
    drawRoutes(ctx, state) {
      for (const route of state.routes) {
        const aNode = state.nodes.find((n) => n.id === route.from);
        const bNode = state.nodes.find((n) => n.id === route.to);
        const a = this.toPx(aNode.nx, aNode.ny);
        const b = this.toPx(bNode.nx, bNode.ny);
        ctx.save();
        if (route.logjammed) {
          ctx.strokeStyle = "rgba(245, 158, 11, 0.85)";
          ctx.lineWidth = 3.5;
          ctx.setLineDash([8, 6]);
          ctx.lineDashOffset = -this.time * 18;
        } else {
          ctx.strokeStyle = "rgba(56, 189, 248, 0.34)";
          ctx.lineWidth = 2.4;
          ctx.setLineDash([6, 8]);
          ctx.lineDashOffset = -this.time * 24;
        }
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
        ctx.restore();
        if (route.logjammed) {
          const mx = (a.x + b.x) * 0.5;
          const my = (a.y + b.y) * 0.5;
          const pulse = 1 + Math.sin(this.time * 7) * 0.08;
          ctx.save();
          ctx.translate(mx, my);
          ctx.scale(pulse, pulse);
          ctx.beginPath();
          ctx.arc(0, 0, 22, 0, Math.PI * 2);
          ctx.fillStyle = "rgba(245, 158, 11, 0.22)";
          ctx.fill();
          ctx.fillStyle = "#331c05";
          ctx.strokeStyle = "#fbbf24";
          ctx.lineWidth = 2;
          this.roundRect(ctx, -34, -14, 68, 28, 14);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = "#fef3c7";
          ctx.font = '700 10px "Chakra Petch", sans-serif';
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText("LOGJAM", 0, -4);
          ctx.fillStyle = "#fbbf24";
          ctx.font = '700 9px "Space Mono", monospace';
          ctx.fillText("TAP CLEAR", 0, 6);
          ctx.restore();
        }
      }
    }
    drawSupplyPackets(ctx, state) {
      for (const pkt of state.packets) {
        const aNode = state.nodes.find((n) => n.id === pkt.from);
        const bNode = state.nodes.find((n) => n.id === pkt.to);
        const a = this.toPx(aNode.nx, aNode.ny);
        const b = this.toPx(bNode.nx, bNode.ny);
        const x = a.x + (b.x - a.x) * pkt.progress;
        const y = a.y + (b.y - a.y) * pkt.progress;
        const color = pkt.corrupted ? "#fb5656" : RESOURCE_META[pkt.resource].color;
        ctx.save();
        ctx.beginPath();
        ctx.arc(x, y, 7, 0, Math.PI * 2);
        ctx.fillStyle = color;
        ctx.shadowColor = color;
        ctx.shadowBlur = 12;
        ctx.fill();
        ctx.beginPath();
        ctx.arc(x, y, 3, 0, Math.PI * 2);
        ctx.fillStyle = "#ffffff";
        ctx.fill();
        ctx.restore();
      }
    }
    drawNodes(ctx, state) {
      const baseR = Math.max(20, Math.min(36, Math.min(this.width, this.height) * 0.062));
      for (const node of state.nodes) {
        const p = this.toPx(node.nx, node.ny);
        const isSelected = state.selectedNodeId === node.id;
        ctx.save();
        ctx.translate(p.x, p.y);
        if (node.feverPulse > 0) {
          const waveR = baseR + (1 - node.feverPulse) * 44;
          ctx.beginPath();
          ctx.arc(0, 0, waveR, 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(251, 86, 86, ${node.feverPulse * 0.85})`;
          ctx.lineWidth = 4 * node.feverPulse;
          ctx.stroke();
        }
        if (node.shieldPulse > 0) {
          const waveR = baseR + (1 - node.shieldPulse) * 32;
          ctx.beginPath();
          ctx.arc(0, 0, waveR, 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(45, 212, 191, ${node.shieldPulse * 0.8})`;
          ctx.lineWidth = 3 * node.shieldPulse;
          ctx.stroke();
        }
        if (isSelected) {
          ctx.beginPath();
          ctx.arc(0, 0, baseR + 15, 0, Math.PI * 2);
          ctx.strokeStyle = "rgba(56, 189, 248, 0.88)";
          ctx.lineWidth = 2;
          ctx.setLineDash([7, 5]);
          ctx.stroke();
          ctx.setLineDash([]);
        }
        const outerR = baseR + 8;
        ctx.beginPath();
        ctx.arc(0, 0, outerR, 0, Math.PI * 2);
        ctx.strokeStyle = "rgba(15, 42, 49, 0.9)";
        ctx.lineWidth = 5;
        ctx.stroke();
        const vectorArcColor = node.stabilized ? "#2dd4bf" : node.vectorPhase >= 0.55 ? "#f59e0b" : "#84cc16";
        ctx.beginPath();
        ctx.arc(0, 0, outerR, -Math.PI * 0.5, -Math.PI * 0.5 + node.vectorPhase * Math.PI * 2);
        ctx.strokeStyle = vectorArcColor;
        ctx.lineWidth = 4.5;
        ctx.lineCap = "round";
        ctx.stroke();
        if (!node.stabilized && node.vectorLoad > 15) {
          const dotCount = Math.min(5, Math.ceil(node.vectorLoad / 22));
          for (let i = 0; i < dotCount; i++) {
            const ang = this.time * (1.2 + i * 0.25) + i * Math.PI * 2 / dotCount;
            const ox = Math.cos(ang) * (outerR + 5);
            const oy = Math.sin(ang) * (outerR + 5);
            ctx.beginPath();
            ctx.arc(ox, oy, 2.3, 0, Math.PI * 2);
            ctx.fillStyle = "#fde047";
            ctx.fill();
          }
        }
        const innerR = baseR;
        ctx.beginPath();
        ctx.arc(0, 0, innerR, 0, Math.PI * 2);
        ctx.strokeStyle = "rgba(20, 32, 38, 0.92)";
        ctx.lineWidth = 6;
        ctx.stroke();
        if (!node.stabilized) {
          ctx.beginPath();
          ctx.arc(
            0,
            0,
            innerR,
            -Math.PI * 0.5 + 0.85 * Math.PI * 2,
            -Math.PI * 0.5 + Math.PI * 2
          );
          ctx.strokeStyle = "rgba(251, 86, 86, 0.32)";
          ctx.lineWidth = 6;
          ctx.stroke();
        }
        const humanColor = node.stabilized ? "#2dd4bf" : node.humanPhase >= 0.82 ? "#ff3b3b" : node.humanPhase >= 0.55 ? "#fb7185" : "#38bdf8";
        ctx.beginPath();
        ctx.arc(0, 0, innerR, -Math.PI * 0.5, -Math.PI * 0.5 + node.humanPhase * Math.PI * 2);
        ctx.strokeStyle = humanColor;
        ctx.lineWidth = 5;
        ctx.lineCap = "round";
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(0, 0, baseR - 5, 0, Math.PI * 2);
        const discColor = node.stabilized ? "#0d3b38" : node.infection >= 70 ? "#4a141c" : node.infection >= 40 ? "#2d2318" : "#102932";
        ctx.fillStyle = discColor;
        ctx.fill();
        ctx.strokeStyle = node.stabilized ? "#2dd4bf" : "rgba(255,255,255,0.22)";
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        if (node.stabilized) {
          ctx.fillStyle = "#5eead4";
          ctx.font = '700 13px "Space Mono", monospace';
          ctx.fillText("CLEAR", 0, 0);
        } else {
          ctx.fillStyle = node.infection >= 65 ? "#fca5a5" : "#f1f5f9";
          ctx.font = '700 14px "Space Mono", monospace';
          ctx.fillText(`${Math.round(node.infection)}%`, 0, -3);
          ctx.fillStyle = "#94a3b8";
          ctx.font = '700 9px "Chakra Petch", sans-serif';
          const phaseLabel = node.humanPhase >= 0.82 ? "FEVER!" : node.humanPhase >= 0.55 ? "RBC" : "LIVER";
          ctx.fillText(phaseLabel, 0, 10);
        }
        const activeBadges = [];
        if (node.antimalarialTimer > 0) activeBadges.push({ label: "MED", color: "#38bdf8" });
        if (node.bednetTimer > 0) activeBadges.push({ label: "NET", color: "#2dd4bf" });
        if (node.vectorControlTimer > 0) activeBadges.push({ label: "SPR", color: "#a3e635" });
        if (activeBadges.length > 0) {
          const pillW = 28;
          const gap = 3;
          const totalW = activeBadges.length * pillW + (activeBadges.length - 1) * gap;
          activeBadges.forEach((b, idx) => {
            const bx = -totalW * 0.5 + idx * (pillW + gap);
            const by = -(outerR + 17);
            ctx.fillStyle = "#07181d";
            ctx.strokeStyle = b.color;
            ctx.lineWidth = 1.3;
            this.roundRect(ctx, bx, by, pillW, 13, 4);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = b.color;
            ctx.font = '700 8px "Space Mono", monospace';
            ctx.fillText(b.label, bx + pillW * 0.5, by + 6.8);
          });
        }
        if (node.vulnerable) {
          const vx = outerR * 0.78;
          const vy = -outerR * 0.78;
          ctx.beginPath();
          ctx.arc(vx, vy, 9, 0, Math.PI * 2);
          ctx.fillStyle = "#451a03";
          ctx.strokeStyle = "#fbbf24";
          ctx.lineWidth = 1.5;
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = "#fde68a";
          ctx.font = '700 10px "Chakra Petch", sans-serif';
          ctx.fillText("+", vx, vy + 0.5);
        }
        const labelY = outerR + 18;
        ctx.font = '700 12px "Chakra Petch", sans-serif';
        const labelW = Math.max(76, ctx.measureText(node.name).width + 14);
        ctx.fillStyle = isSelected ? "rgba(14, 58, 72, 0.94)" : "rgba(7, 22, 27, 0.88)";
        ctx.strokeStyle = isSelected ? "#38bdf8" : "rgba(45, 212, 191, 0.32)";
        ctx.lineWidth = 1.2;
        this.roundRect(ctx, -labelW * 0.5, labelY - 9, labelW, 19, 5);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#eef8f8";
        ctx.fillText(node.name, 0, labelY + 0.5);
        ctx.restore();
      }
    }
    drawFloatingTexts(ctx, state) {
      for (const ft of state.floatingTexts) {
        const p = this.toPx(ft.nx, ft.ny);
        const alpha = Math.max(0, 1 - ft.age / ft.duration);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.font = '700 12px "Chakra Petch", sans-serif';
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillStyle = "rgba(4, 14, 18, 0.88)";
        const w = ctx.measureText(ft.text).width + 12;
        this.roundRect(ctx, p.x - w * 0.5, p.y - 9, w, 18, 5);
        ctx.fill();
        ctx.fillStyle = ft.color;
        ctx.fillText(ft.text, p.x, p.y);
        ctx.restore();
      }
    }
    drawCycleLegend(ctx, state) {
      const sel = state.nodes.find((n) => n.id === state.selectedNodeId) || state.nodes[0];
      const barH = 30;
      const y = this.height - barH - 8;
      const x = 10;
      const w = Math.min(this.width - 20, 560);
      ctx.save();
      ctx.fillStyle = "rgba(7, 22, 27, 0.88)";
      ctx.strokeStyle = "rgba(45, 212, 191, 0.28)";
      ctx.lineWidth = 1;
      this.roundRect(ctx, x, y, w, barH, 7);
      ctx.fill();
      ctx.stroke();
      ctx.font = '700 11px "Chakra Petch", sans-serif';
      ctx.textBaseline = "middle";
      const cy = y + barH * 0.5;
      ctx.fillStyle = "#fb7185";
      ctx.beginPath();
      ctx.arc(x + 14, cy, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#dbeff0";
      ctx.textAlign = "left";
      const humanStage = sel.humanPhase >= 0.82 ? "Fever Spike" : sel.humanPhase >= 0.55 ? "RBC Bursting" : "Liver Stage";
      ctx.fillText(`Inner: Human (${humanStage})`, x + 23, cy);
      const midX = x + Math.min(200, w * 0.41);
      ctx.fillStyle = "#a3e635";
      ctx.beginPath();
      ctx.arc(midX, cy, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#dbeff0";
      const vecStage = sel.vectorPhase >= 0.55 ? "Biting" : "Breeding";
      ctx.fillText(`Outer: Vector (${vecStage} ${Math.round(sel.vectorLoad)}%)`, midX + 9, cy);
      if (w > 410) {
        const rightX = x + w - 122;
        ctx.fillStyle = "#fbbf24";
        ctx.beginPath();
        ctx.arc(rightX, cy, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#fef3c7";
        ctx.fillText("Vulnerable Clinic", rightX + 9, cy);
      }
      ctx.restore();
    }
    roundRect(ctx, x, y, w, h, r) {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.lineTo(x + w - r, y);
      ctx.quadraticCurveTo(x + w, y, x + w, y + r);
      ctx.lineTo(x + w, y + h - r);
      ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
      ctx.lineTo(x + r, y + h);
      ctx.quadraticCurveTo(x, y + h, x, y + h - r);
      ctx.lineTo(x, y + r);
      ctx.quadraticCurveTo(x, y, x + r, y);
      ctx.closePath();
    }
  };

  // src/simulation.ts
  var GameSimulation = class {
    state;
    cb;
    nextProposalTimer = 2.4;
    nextLogjamTimer = 15;
    idCounter = 1;
    proposalCounter = 0;
    rngSeed = 1337;
    constructor(callbacks = {}) {
      this.cb = callbacks;
      this.state = this.createInitialState("title");
    }
    rand() {
      this.rngSeed = this.rngSeed * 1664525 + 1013904223 >>> 0;
      return this.rngSeed / 4294967295;
    }
    nextId(prefix) {
      return `${prefix}_${this.idCounter++}`;
    }
    createInitialState(screen) {
      this.rngSeed = 42071;
      this.idCounter = 1;
      this.nextProposalTimer = 2.4;
      this.nextLogjamTimer = 15;
      const nodes = NODE_CONFIGS.map((cfg) => ({
        id: cfg.id,
        name: cfg.name,
        shortName: cfg.shortName,
        nx: cfg.nx,
        ny: cfg.ny,
        vulnerable: cfg.vulnerable,
        infection: cfg.initialInfection,
        vectorLoad: cfg.initialVector,
        humanPhase: cfg.initialHumanPhase,
        vectorPhase: cfg.initialVectorPhase,
        humanCycleDuration: cfg.humanCycleDuration,
        vectorCycleDuration: cfg.vectorCycleDuration,
        antimalarialTimer: 0,
        bednetTimer: 0,
        vectorControlTimer: 0,
        feverPulse: 0,
        shieldPulse: 0,
        stabilized: false
      }));
      const routes = ROUTE_CONFIGS.map((r) => ({
        id: r.id,
        from: r.from,
        to: r.to,
        label: r.label,
        logjammed: false,
        logjamTimer: 0
      }));
      const state = {
        screen,
        paused: false,
        elapsed: 0,
        timeRemaining: CRISIS_DURATION_SEC,
        score: 0,
        equity: 100,
        outbreakRisk: 14,
        globalTransmission: 50,
        automatedDenials: 0,
        denialsOverridden: 0,
        corruptedCaught: 0,
        corruptedDeployed: 0,
        logjamsCleared: 0,
        feverSpikesCount: 0,
        selectedNodeId: "riverbed",
        stocks: {
          antimalarials: 3,
          bednets: 3,
          vector: 2
        },
        shipmentProgress: 0.25,
        shipmentInterval: SHIPMENT_INTERVAL_SEC,
        shipmentPaused: false,
        nodes,
        routes,
        proposals: [],
        packets: [],
        floatingTexts: [],
        toastMessage: "",
        toastTone: "info",
        toastTimer: 0,
        medals: { speed: "None", equity: "None", zeroDenials: "None" },
        endReason: ""
      };
      this.recomputeGlobalTransmission(state);
      return state;
    }
    startNewRun() {
      this.state = this.createInitialState("playing");
      this.showToast("Monitor dual cycle rings & review AI queue", "info", 4.5);
    }
    getNode(id) {
      return this.state.nodes.find((n) => n.id === id) || this.state.nodes[0];
    }
    selectNode(id) {
      this.state.selectedNodeId = id;
    }
    showToast(msg, tone = "info", duration = 3.2) {
      this.state.toastMessage = msg;
      this.state.toastTone = tone;
      this.state.toastTimer = duration;
    }
    addFloatingText(nx, ny, text, color) {
      this.state.floatingTexts.push({
        id: this.nextId("ft"),
        nx,
        ny: ny - 0.04,
        text,
        color,
        age: 0,
        duration: 1.7
      });
    }
    isNodeBlockedByLogjam(nodeId) {
      if (nodeId === "coastal") return false;
      const adjacent = this.state.routes.filter((r) => r.from === nodeId || r.to === nodeId);
      return adjacent.length > 0 && adjacent.every((r) => r.logjammed);
    }
    getLogjammedRouteForNode(nodeId) {
      return this.state.routes.find((r) => r.logjammed && (r.from === nodeId || r.to === nodeId));
    }
    deployManual(resource, nodeId) {
      if (this.state.screen !== "playing" || this.state.paused) return false;
      const targetId = nodeId ?? this.state.selectedNodeId;
      const node = this.getNode(targetId);
      if (this.state.stocks[resource] <= 0) {
        this.showToast(`No ${RESOURCE_META[resource].label} in stock \u2014 await shipment`, "warn", 2.4);
        return false;
      }
      if (this.isNodeBlockedByLogjam(targetId)) {
        this.showToast(`All routes to ${node.shortName} logjammed! Clear a route first.`, "alert", 3);
        return false;
      }
      this.state.stocks[resource] -= 1;
      this.dispatchSupplyPacket("coastal", targetId, resource, false);
      this.applyResourceEffect(node, resource, false);
      this.state.score += 35;
      if (node.vulnerable) {
        this.state.equity = Math.min(100, this.state.equity + 2);
      }
      this.cb.onDeploy?.();
      this.showToast(`Deployed ${RESOURCE_META[resource].label} to ${node.name}`, "info", 2.2);
      this.recomputeGlobalTransmission(this.state);
      this.checkWinLoss();
      return true;
    }
    dispatchSupplyPacket(from, to, resource, corrupted) {
      const startId = from === to ? "highland" : from;
      this.state.packets.push({
        id: this.nextId("pkt"),
        from: startId,
        to,
        resource,
        progress: 0,
        corrupted
      });
    }
    applyResourceEffect(node, resource, corrupted) {
      if (corrupted) {
        node.infection = Math.min(100, node.infection + 15);
        node.feverPulse = 1;
        node.stabilized = false;
        this.state.corruptedDeployed += 1;
        this.state.equity = Math.max(0, this.state.equity - 7);
        this.state.outbreakRisk = Math.min(100, this.state.outbreakRisk + 8);
        this.addFloatingText(node.nx, node.ny, "COUNTERFEIT! +15% CASES", "#fb5656");
        this.cb.onFeverSpike?.();
        return;
      }
      node.shieldPulse = 1;
      if (resource === "antimalarials") {
        node.infection = Math.max(0, node.infection - 26);
        node.antimalarialTimer = Math.max(node.antimalarialTimer, 18);
        if (node.humanPhase > 0.72) {
          node.humanPhase = Math.max(0.25, node.humanPhase - 0.32);
        }
        this.addFloatingText(node.nx, node.ny, "RBC CYCLE DISRUPTED", "#38bdf8");
      } else if (resource === "bednets") {
        node.infection = Math.max(0, node.infection - 10);
        node.vectorLoad = Math.max(0, node.vectorLoad - 14);
        node.bednetTimer = Math.max(node.bednetTimer, 24);
        this.addFloatingText(node.nx, node.ny, "BED NETS SHIELDED", "#2dd4bf");
      } else if (resource === "vector") {
        node.vectorLoad = Math.max(0, node.vectorLoad - 34);
        node.vectorControlTimer = Math.max(node.vectorControlTimer, 20);
        if (node.vectorPhase > 0.6) {
          node.vectorPhase = 0.2;
        }
        this.addFloatingText(node.nx, node.ny, "VECTOR BREEDING CUT", "#a3e635");
      }
      this.checkNodeStabilization(node);
    }
    checkNodeStabilization(node) {
      const wasStabilized = node.stabilized;
      if (node.infection <= 4 && node.vectorLoad <= 16) {
        node.infection = 0;
        node.vectorLoad = Math.min(node.vectorLoad, 10);
        node.stabilized = true;
        if (!wasStabilized) {
          this.state.score += 180;
          this.addFloatingText(node.nx, node.ny - 0.03, `${node.shortName.toUpperCase()} STABILIZED!`, "#2dd4bf");
          this.cb.onStabilized?.();
        }
      } else if (node.infection >= 14 || node.vectorLoad >= 34) {
        node.stabilized = false;
      }
    }
    clearLogjam(routeId) {
      if (this.state.screen !== "playing" || this.state.paused) return false;
      const route = this.state.routes.find((r) => r.id === routeId);
      if (!route || !route.logjammed) return false;
      route.logjammed = false;
      route.logjamTimer = 0;
      this.state.logjamsCleared += 1;
      this.state.score += 65;
      const a = this.getNode(route.from);
      const b = this.getNode(route.to);
      this.addFloatingText((a.nx + b.nx) * 0.5, (a.ny + b.ny) * 0.5, "ROUTE CLEARED!", "#fbbf24");
      this.cb.onClearLogjam?.();
      this.showToast(`Cleared logjam on ${route.label}`, "info", 2.4);
      this.updateShipmentPausedState();
      return true;
    }
    handleProposalAction(proposalId, action) {
      if (this.state.screen !== "playing" || this.state.paused) return false;
      const idx = this.state.proposals.findIndex((p) => p.id === proposalId);
      if (idx === -1) return false;
      const prop = this.state.proposals[idx];
      const targetNode = this.getNode(prop.targetNodeId);
      if (action === "approve") {
        this.state.proposals.splice(idx, 1);
        if (prop.kind === "denial") {
          this.executeCareDenial(targetNode);
        } else {
          if (this.state.stocks[prop.resource] > 0) {
            this.state.stocks[prop.resource] -= 1;
          }
          this.dispatchSupplyPacket("coastal", targetNode.id, prop.resource, prop.corrupted);
          this.applyResourceEffect(targetNode, prop.resource, prop.corrupted);
          if (prop.corrupted) {
            this.showToast(`Treatment failure at ${targetNode.name}! Unaudited batch was corrupted.`, "alert", 3.6);
          } else {
            this.state.score += 55;
            this.cb.onApprove?.();
            this.showToast(`Approved ${RESOURCE_META[prop.resource].label} to ${targetNode.shortName}`, "info", 2.2);
          }
        }
      } else if (action === "audit") {
        if (prop.kind === "denial") {
          this.state.proposals.splice(idx, 1);
          this.overrideCareDenial(targetNode, true);
        } else if (prop.corrupted) {
          this.state.proposals.splice(idx, 1);
          this.state.corruptedCaught += 1;
          this.state.score += 160;
          this.state.equity = Math.min(100, this.state.equity + 4);
          this.dispatchSupplyPacket("coastal", targetNode.id, prop.resource, false);
          this.applyResourceEffect(targetNode, prop.resource, false);
          this.addFloatingText(targetNode.nx, targetNode.ny - 0.04, "BAD BATCH PURGED!", "#fbbf24");
          this.cb.onAuditCatch?.();
          this.showToast(`Audit caught corrupted lot (${prop.batchCode})! Verified replacement sent.`, "info", 3.4);
        } else {
          this.state.proposals.splice(idx, 1);
          if (this.state.stocks[prop.resource] > 0) {
            this.state.stocks[prop.resource] -= 1;
          }
          this.state.score += 70;
          this.dispatchSupplyPacket("coastal", targetNode.id, prop.resource, false);
          this.applyResourceEffect(targetNode, prop.resource, false);
          this.cb.onAuditClean?.();
          this.showToast(`Audit verified clean lot (${prop.batchCode}) \u2014 deployed to ${targetNode.shortName}`, "info", 2.4);
        }
      } else if (action === "override") {
        this.state.proposals.splice(idx, 1);
        if (prop.kind === "denial") {
          this.overrideCareDenial(targetNode, false);
        } else {
          let redirectTarget = this.getNode(this.state.selectedNodeId);
          if (redirectTarget.id === targetNode.id) {
            const alt = this.state.nodes.filter((n) => n.id !== targetNode.id && !n.stabilized).sort((a, b) => (b.vulnerable ? 20 : 0) + b.infection - ((a.vulnerable ? 20 : 0) + a.infection))[0];
            if (alt) redirectTarget = alt;
          }
          if (this.state.stocks[prop.resource] > 0) {
            this.state.stocks[prop.resource] -= 1;
          }
          this.dispatchSupplyPacket("coastal", redirectTarget.id, prop.resource, false);
          this.applyResourceEffect(redirectTarget, prop.resource, false);
          this.state.score += 85;
          if (redirectTarget.vulnerable) {
            this.state.equity = Math.min(100, this.state.equity + 4);
          }
          this.cb.onOverride?.();
          this.showToast(`Overridden: Redirected ${RESOURCE_META[prop.resource].label} to ${redirectTarget.name}`, "info", 2.8);
        }
      }
      this.recomputeGlobalTransmission(this.state);
      this.checkWinLoss();
      return true;
    }
    executeCareDenial(node) {
      this.state.automatedDenials += 1;
      this.state.equity = Math.max(0, this.state.equity - 18);
      node.infection = Math.min(100, node.infection + 11);
      node.stabilized = false;
      node.feverPulse = 0.9;
      this.state.outbreakRisk = Math.min(100, this.state.outbreakRisk + 7);
      this.addFloatingText(node.nx, node.ny, "CARE DENIED! -18 EQUITY", "#fb5656");
      this.cb.onDenialAlert?.();
      this.showToast(`Automated care denial executed at ${node.name}! Equity dropped.`, "alert", 3.6);
    }
    overrideCareDenial(node, viaAudit) {
      this.state.denialsOverridden += 1;
      this.state.score += 140;
      this.state.equity = Math.min(100, this.state.equity + 6);
      if (this.state.stocks.antimalarials > 0) {
        this.state.stocks.antimalarials -= 1;
      }
      this.dispatchSupplyPacket("coastal", node.id, "antimalarials", false);
      this.applyResourceEffect(node, "antimalarials", false);
      node.bednetTimer = Math.max(node.bednetTimer, 10);
      this.addFloatingText(node.nx, node.ny - 0.03, "DENIAL OVERRIDDEN!", "#34d399");
      this.cb.onOverride?.();
      this.showToast(
        viaAudit ? `Bias audit blocked care denial \u2014 emergency meds sent to ${node.name}` : `Overrode AI denial! Emergency Antimalarials dispatched to ${node.name}`,
        "info",
        3.2
      );
    }
    spawnProposal() {
      if (this.state.proposals.length >= MAX_PROPOSALS) return;
      const activeNodes = this.state.nodes.filter((n) => !n.stabilized);
      const pool = activeNodes.length > 0 ? activeNodes : this.state.nodes;
      const pNum = this.proposalCounter++;
      const roll = this.rand();
      const vulnerableActive = pool.filter((n) => n.vulnerable);
      const alreadyHasDenial = this.state.proposals.some((p) => p.kind === "denial");
      const forceDenial = pNum === 1;
      const forceCorrupted = pNum === 2;
      const forceClean = pNum === 0;
      if ((forceDenial || !forceClean && !forceCorrupted && roll < 0.34) && vulnerableActive.length > 0 && !alreadyHasDenial) {
        const target2 = vulnerableActive[Math.floor(this.rand() * vulnerableActive.length)];
        const rationale = DENIAL_RATIONALES[Math.floor(this.rand() * DENIAL_RATIONALES.length)];
        const prop2 = {
          id: this.nextId("prop"),
          kind: "denial",
          targetNodeId: target2.id,
          resource: "antimalarials",
          corrupted: false,
          audited: false,
          headline: `AI Suggests: Deny care to ${target2.name}`,
          rationale,
          batchCode: "AUTO-TRIAGE",
          flagText: "VULNERABLE CLINIC \u2022 OVERRIDE TO PROTECT EQUITY",
          timeLeft: 25,
          maxTime: 25
        };
        this.state.proposals.push(prop2);
        this.cb.onDenialAlert?.();
        this.showToast(`Alert: AI proposed care denial at ${target2.shortName}!`, "alert", 2.8);
        return;
      }
      const target = pool[Math.floor(this.rand() * pool.length)];
      let resource = "antimalarials";
      if (target.vectorLoad > target.infection + 12) {
        resource = this.rand() < 0.55 ? "vector" : "bednets";
      } else if (this.rand() < 0.32) {
        resource = "bednets";
      }
      const corrupted = forceCorrupted || !forceClean && roll >= 0.34 && roll < 0.68;
      const batchNum = Math.floor(100 + this.rand() * 899);
      const batchCode = corrupted ? `LOT-${batchNum}X` : `WHO-${batchNum}`;
      const flagText = corrupted ? CORRUPTED_CLUES[Math.floor(this.rand() * CORRUPTED_CLUES.length)] : CLEAN_BATCH_NOTES[Math.floor(this.rand() * CLEAN_BATCH_NOTES.length)];
      const prop = {
        id: this.nextId("prop"),
        kind: "dispatch",
        targetNodeId: target.id,
        resource,
        corrupted,
        audited: false,
        headline: `AI Suggests: Send ${RESOURCE_META[resource].label} to ${target.name}`,
        rationale: corrupted ? `Expedited broker shipment \u2022 Suspect telemetry flagged` : `Targeted ${RESOURCE_META[resource].shortLabel.toLowerCase()} allocation to disrupt active ring`,
        batchCode,
        flagText,
        timeLeft: 26,
        maxTime: 26
      };
      this.state.proposals.push(prop);
    }
    spawnLogjam() {
      const clearRoutes = this.state.routes.filter((r) => !r.logjammed);
      if (clearRoutes.length <= 2) return;
      const weighted = clearRoutes.filter((r) => r.from === "coastal" || r.to === "riverbed");
      const source = weighted.length > 0 && this.rand() < 0.7 ? weighted : clearRoutes;
      const picked = source[Math.floor(this.rand() * source.length)];
      picked.logjammed = true;
      picked.logjamTimer = 0;
      this.cb.onLogjam?.();
      this.updateShipmentPausedState();
      this.showToast(`Supply Logjam on ${picked.label}! Tap barricade to clear.`, "warn", 3.4);
    }
    updateShipmentPausedState() {
      const jammedCount = this.state.routes.filter((r) => r.logjammed).length;
      this.state.shipmentPaused = jammedCount >= 2;
    }
    step(dt) {
      const safeDt = Math.min(Math.max(dt, 0), 0.1);
      if (this.state.screen === "title") {
        for (const node of this.state.nodes) {
          node.humanPhase = (node.humanPhase + safeDt / node.humanCycleDuration) % 1;
          node.vectorPhase = (node.vectorPhase + safeDt / node.vectorCycleDuration) % 1;
        }
        return;
      }
      if (this.state.screen !== "playing" || this.state.paused) return;
      this.state.elapsed += safeDt;
      this.state.timeRemaining = Math.max(0, this.state.timeRemaining - safeDt);
      if (this.state.toastTimer > 0) {
        this.state.toastTimer = Math.max(0, this.state.toastTimer - safeDt);
      }
      for (let i = this.state.floatingTexts.length - 1; i >= 0; i--) {
        const ft = this.state.floatingTexts[i];
        ft.age += safeDt;
        ft.ny -= safeDt * 0.025;
        if (ft.age >= ft.duration) {
          this.state.floatingTexts.splice(i, 1);
        }
      }
      for (let i = this.state.packets.length - 1; i >= 0; i--) {
        const pkt = this.state.packets[i];
        pkt.progress += safeDt * 1.35;
        if (pkt.progress >= 1) {
          this.state.packets.splice(i, 1);
        }
      }
      const jammedCount = this.state.routes.filter((r) => r.logjammed).length;
      this.state.shipmentPaused = jammedCount >= 2;
      if (!this.state.shipmentPaused) {
        const speedMult = jammedCount === 1 ? 0.55 : 1;
        this.state.shipmentProgress += safeDt * speedMult / this.state.shipmentInterval;
        if (this.state.shipmentProgress >= 1) {
          this.state.shipmentProgress -= 1;
          this.state.stocks.antimalarials = Math.min(8, this.state.stocks.antimalarials + 2);
          this.state.stocks.bednets = Math.min(8, this.state.stocks.bednets + 1);
          this.state.stocks.vector = Math.min(8, this.state.stocks.vector + 1);
          const coastal = this.getNode("coastal");
          this.addFloatingText(coastal.nx, coastal.ny, "+SHIPMENT ARRIVED", "#2dd4bf");
        }
      }
      for (const r of this.state.routes) {
        if (r.logjammed) r.logjamTimer += safeDt;
      }
      let activeCriticalNodes = 0;
      for (const node of this.state.nodes) {
        node.feverPulse = Math.max(0, node.feverPulse - safeDt * 0.9);
        node.shieldPulse = Math.max(0, node.shieldPulse - safeDt * 1.1);
        node.antimalarialTimer = Math.max(0, node.antimalarialTimer - safeDt);
        node.bednetTimer = Math.max(0, node.bednetTimer - safeDt);
        node.vectorControlTimer = Math.max(0, node.vectorControlTimer - safeDt);
        if (node.antimalarialTimer > 0 && node.infection > 0) {
          node.infection = Math.max(0, node.infection - safeDt * 1.15);
        }
        if (node.vectorControlTimer > 0 && node.vectorLoad > 0) {
          node.vectorLoad = Math.max(0, node.vectorLoad - safeDt * 1.5);
        }
        if (node.bednetTimer > 0 && node.vectorLoad > 0) {
          node.vectorLoad = Math.max(0, node.vectorLoad - safeDt * 0.45);
        }
        const humanSpeed = node.antimalarialTimer > 0 ? 0.55 : 1;
        node.humanPhase += safeDt * humanSpeed / node.humanCycleDuration;
        if (node.humanPhase >= 1) {
          node.humanPhase -= 1;
          if (node.infection > 3) {
            const spike = node.antimalarialTimer > 0 ? 3.5 : 10.5;
            node.infection = Math.min(100, node.infection + spike);
            const vectorBoost = node.bednetTimer > 0 ? 2.5 : 10;
            node.vectorLoad = Math.min(100, node.vectorLoad + vectorBoost);
            node.feverPulse = 1;
            node.stabilized = false;
            this.state.feverSpikesCount += 1;
            this.addFloatingText(node.nx, node.ny, "FEVER SPIKE!", "#fb5656");
            this.cb.onFeverSpike?.();
          }
        }
        const vectorSpeed = node.vectorControlTimer > 0 ? 0.45 : 1;
        node.vectorPhase += safeDt * vectorSpeed / node.vectorCycleDuration;
        if (node.vectorPhase >= 1) {
          node.vectorPhase -= 1;
          if (node.vectorLoad > 12) {
            const biteImpact = node.bednetTimer > 0 ? 1.5 : node.vectorLoad / 100 * 9.5;
            if (!node.stabilized || biteImpact > 4.5) {
              node.infection = Math.min(100, node.infection + biteImpact);
            }
            if (node.infection > 38 && node.bednetTimer <= 0) {
              for (const route of this.state.routes) {
                if (route.from === node.id || route.to === node.id) {
                  const neighborId = route.from === node.id ? route.to : route.from;
                  const neighbor = this.getNode(neighborId);
                  if (neighbor.bednetTimer <= 0 && !neighbor.stabilized) {
                    neighbor.vectorLoad = Math.min(100, neighbor.vectorLoad + 3.5);
                  }
                }
              }
            }
          }
        }
        this.checkNodeStabilization(node);
        if (node.infection >= 75) activeCriticalNodes += 1;
      }
      this.nextProposalTimer -= safeDt;
      if (this.nextProposalTimer <= 0) {
        this.spawnProposal();
        this.nextProposalTimer = AI_PROPOSAL_INTERVAL_SEC;
      }
      for (let i = this.state.proposals.length - 1; i >= 0; i--) {
        const prop = this.state.proposals[i];
        prop.timeLeft -= safeDt;
        if (prop.timeLeft <= 0) {
          this.state.proposals.splice(i, 1);
          const target = this.getNode(prop.targetNodeId);
          if (prop.kind === "denial") {
            this.executeCareDenial(target);
          } else {
            this.dispatchSupplyPacket("coastal", target.id, prop.resource, prop.corrupted);
            this.applyResourceEffect(target, prop.resource, prop.corrupted);
            if (prop.corrupted) {
              this.showToast(`AI auto-deployed corrupted lot to ${target.shortName}!`, "alert", 3.2);
            }
          }
        }
      }
      this.nextLogjamTimer -= safeDt;
      if (this.nextLogjamTimer <= 0) {
        this.spawnLogjam();
        this.nextLogjamTimer = LOGJAM_INTERVAL_SEC;
      }
      this.recomputeGlobalTransmission(this.state);
      const avgInfection = this.state.nodes.reduce((sum, n) => sum + n.infection, 0) / this.state.nodes.length;
      if (avgInfection > 48 || activeCriticalNodes >= 2) {
        const rise = (avgInfection - 45) * 0.045 + activeCriticalNodes * 0.85;
        this.state.outbreakRisk = Math.min(100, this.state.outbreakRisk + rise * safeDt);
      } else if (avgInfection < 28) {
        this.state.outbreakRisk = Math.max(0, this.state.outbreakRisk - 1.4 * safeDt);
      }
      this.checkWinLoss();
    }
    recomputeGlobalTransmission(st) {
      const allStabilized = st.nodes.every((n) => n.stabilized);
      if (allStabilized) {
        st.globalTransmission = 0;
        return;
      }
      let total = 0;
      for (const n of st.nodes) {
        if (!n.stabilized) {
          total += n.infection * 0.65 + n.vectorLoad * 0.35;
        }
      }
      st.globalTransmission = Math.max(1, Math.min(100, Math.round(total / st.nodes.length)));
    }
    computeMedals(won) {
      if (!won) {
        return { speed: "None", equity: "None", zeroDenials: "None" };
      }
      const speed = this.state.elapsed <= 110 ? "Gold" : this.state.elapsed <= 155 ? "Silver" : "Bronze";
      const equity = this.state.equity >= 90 ? "Gold" : this.state.equity >= 75 ? "Silver" : "Bronze";
      const zeroDenials = this.state.automatedDenials === 0 ? "Gold" : this.state.automatedDenials === 1 ? "Silver" : "Bronze";
      return { speed, equity, zeroDenials };
    }
    checkWinLoss() {
      if (this.state.screen !== "playing") return;
      if (this.state.globalTransmission === 0) {
        this.state.screen = "victory";
        const timeBonus = Math.round(this.state.timeRemaining * 8);
        const equityBonus = Math.round(this.state.equity * 6);
        const zeroDenialBonus = this.state.automatedDenials === 0 ? 400 : 0;
        this.state.score += timeBonus + equityBonus + zeroDenialBonus;
        this.state.medals = this.computeMedals(true);
        this.state.endReason = "All 5 tropical zones stabilized. Synchronized Plasmodium transmission has been broken sustainably.";
        this.cb.onVictory?.();
        return;
      }
      if (this.state.outbreakRisk >= 100) {
        this.state.screen = "gameover";
        this.state.medals = this.computeMedals(false);
        this.state.endReason = "Outbreak risk reached critical threshold (100%). Unchecked fever spikes overwhelmed regional clinics.";
        this.cb.onDefeat?.();
        return;
      }
      if (this.state.timeRemaining <= 0) {
        this.state.screen = "gameover";
        this.state.medals = this.computeMedals(false);
        this.state.endReason = "Crisis window expired before transmission reached 0%. Stabilize all 5 zones faster and keep supply corridors clear.";
        this.cb.onDefeat?.();
      }
    }
  };

  // src/main.ts
  var DEFAULT_RECORDS = {
    bestScore: 0,
    bestTimeSec: null,
    victories: 0,
    goldMedalsTotal: 0
  };
  async function bootstrap() {
    if (document.fonts && document.fonts.ready) {
      try {
        await document.fonts.ready;
      } catch {
      }
    }
    const canvas = document.getElementById("map-canvas");
    const renderer = new MapRenderer(canvas);
    const sound = new SoundController();
    void sound.init();
    let records = { ...DEFAULT_RECORDS };
    try {
      const loaded = await loadState("fever_cycle_records_v1", DEFAULT_RECORDS);
      records = {
        bestScore: Number.isFinite(loaded.bestScore) ? loaded.bestScore : 0,
        bestTimeSec: typeof loaded.bestTimeSec === "number" && Number.isFinite(loaded.bestTimeSec) ? loaded.bestTimeSec : null,
        victories: Number.isFinite(loaded.victories) ? loaded.victories : 0,
        goldMedalsTotal: Number.isFinite(loaded.goldMedalsTotal) ? loaded.goldMedalsTotal : 0
      };
    } catch {
      records = { ...DEFAULT_RECORDS };
    }
    const bgImg = new Image();
    bgImg.src = "assets/backgrounds/tropical_basin.png";
    bgImg.onload = () => renderer.setBackgroundImage(bgImg);
    let hud;
    const persistEndRun = () => {
      const st = sim.state;
      const won = st.screen === "victory";
      const golds = (st.medals.speed === "Gold" ? 1 : 0) + (st.medals.equity === "Gold" ? 1 : 0) + (st.medals.zeroDenials === "Gold" ? 1 : 0);
      records.bestScore = Math.max(records.bestScore, st.score);
      if (won) {
        records.victories += 1;
        records.goldMedalsTotal += golds;
        if (records.bestTimeSec === null || st.elapsed < records.bestTimeSec) {
          records.bestTimeSec = Math.round(st.elapsed);
        }
      }
      hud.updateRecords(records);
      void saveState("fever_cycle_records_v1", records);
    };
    const sim = new GameSimulation({
      onDeploy: () => sound.playDeploy(),
      onApprove: () => sound.playApprove(),
      onAuditCatch: () => sound.playAuditCatch(),
      onAuditClean: () => sound.playAuditClean(),
      onOverride: () => sound.playOverride(),
      onFeverSpike: () => sound.playFeverSpike(),
      onDenialAlert: () => sound.playDenialAlert(),
      onLogjam: () => sound.playLogjam(),
      onClearLogjam: () => sound.playClearLogjam(),
      onStabilized: () => sound.playStabilized(),
      onVictory: () => {
        sound.playVictory();
        persistEndRun();
      },
      onDefeat: () => {
        sound.playDefeat();
        persistEndRun();
      }
    });
    const startGame = () => {
      sound.unlockAndStartBgm();
      sound.playClick();
      sim.startNewRun();
      hud.update(sim);
    };
    hud = new HudController({
      onStart: startGame,
      onRestart: startGame,
      onTogglePause: () => {
        sound.unlockAndStartBgm();
        sound.playClick();
        if (sim.state.screen === "playing") {
          sim.state.paused = !sim.state.paused;
          hud.update(sim);
        }
      },
      onToggleMute: () => {
        const muted = sound.toggleMute();
        hud.setMutedState(muted);
      },
      onDeployManual: (resource) => {
        sound.unlockAndStartBgm();
        sim.deployManual(resource);
        hud.update(sim);
      },
      onProposalAction: (id, action) => {
        sound.unlockAndStartBgm();
        sim.handleProposalAction(id, action);
        hud.update(sim);
      },
      onClearSelectedLogjam: () => {
        sound.unlockAndStartBgm();
        const jammed = sim.getLogjammedRouteForNode(sim.state.selectedNodeId);
        if (jammed) {
          sim.clearLogjam(jammed.id);
          hud.update(sim);
        }
      }
    });
    hud.setMutedState(sound.isMuted());
    hud.updateRecords(records);
    canvas.addEventListener("pointerdown", (e) => {
      sound.unlockAndStartBgm();
      if (sim.state.screen !== "playing" || sim.state.paused) return;
      const hit = renderer.hitTest(e.clientX, e.clientY, sim.state);
      if (hit.type === "logjam" && hit.id) {
        sim.clearLogjam(hit.id);
        navigator.vibrate?.(15);
        hud.update(sim);
      } else if (hit.type === "node" && hit.id) {
        sim.selectNode(hit.id);
        sound.playClick();
        hud.update(sim);
      }
    });
    window.addEventListener("keydown", (e) => {
      if (e.repeat) return;
      const key = e.key.toLowerCase();
      if (sim.state.screen === "title" && (key === "enter" || key === " ")) {
        e.preventDefault();
        startGame();
        return;
      }
      if (key === "m") {
        hud.setMutedState(sound.toggleMute());
        return;
      }
      if (sim.state.screen !== "playing") return;
      if (key === " " || key === "p") {
        e.preventDefault();
        sim.state.paused = !sim.state.paused;
        sound.playClick();
        hud.update(sim);
        return;
      }
      if (sim.state.paused) return;
      const nodeOrder = ["highland", "riverbed", "marshland", "mangrove", "coastal"];
      const num = Number(key);
      if (num >= 1 && num <= 5) {
        sim.selectNode(nodeOrder[num - 1]);
        sound.playClick();
        hud.update(sim);
        return;
      }
      if (key === "q") sim.deployManual("antimalarials");
      else if (key === "w") sim.deployManual("bednets");
      else if (key === "e") sim.deployManual("vector");
      else if (sim.state.proposals.length > 0) {
        const topId = sim.state.proposals[0].id;
        if (key === "a") sim.handleProposalAction(topId, "approve");
        else if (key === "s") sim.handleProposalAction(topId, "audit");
        else if (key === "d") sim.handleProposalAction(topId, "override");
      }
      hud.update(sim);
    });
    const onResize = () => {
      renderer.resize();
    };
    window.addEventListener("resize", onResize);
    renderer.resize();
    const syncWindowGame = () => {
      const st = sim.state;
      const sel = sim.getNode(st.selectedNodeId);
      const mappedScreen = st.screen === "victory" ? "gameover" : st.screen;
      if (window.game) {
        window.game.state = {
          screen: mappedScreen,
          score: st.score,
          lives: Math.max(0, 3 - st.automatedDenials),
          player: { x: sel.nx, y: sel.ny, selectedNode: sel.id },
          transmission: st.globalTransmission,
          equity: Math.round(st.equity),
          denials: st.automatedDenials,
          outbreakRisk: Math.round(st.outbreakRisk),
          timeRemaining: Math.round(st.timeRemaining),
          proposalsCount: st.proposals.length
        };
      }
    };
    window.game = {
      state: {
        screen: "title",
        score: 0,
        lives: 3,
        player: { x: 0.45, y: 0.48, selectedNode: "riverbed" },
        transmission: sim.state.globalTransmission,
        equity: 100,
        denials: 0,
        outbreakRisk: 14,
        timeRemaining: 210,
        proposalsCount: 0
      },
      sim(seconds) {
        const stepSize = 1 / 60;
        const steps = Math.max(1, Math.round(seconds / stepSize));
        for (let i = 0; i < steps; i++) {
          sim.step(stepSize);
        }
        renderer.render(sim.state, 0);
        hud.update(sim);
        syncWindowGame();
      },
      pause() {
        sim.state.paused = true;
        hud.update(sim);
      },
      resume() {
        sim.state.paused = false;
        hud.update(sim);
      },
      start() {
        sim.startNewRun();
        hud.update(sim);
        syncWindowGame();
      },
      restart() {
        sim.startNewRun();
        hud.update(sim);
        syncWindowGame();
      }
    };
    hud.update(sim);
    syncWindowGame();
    let lastTs = performance.now();
    const loop = (now) => {
      const dt = Math.min((now - lastTs) / 1e3, 0.1);
      lastTs = now;
      sim.step(dt);
      renderer.render(sim.state, dt);
      hud.update(sim);
      syncWindowGame();
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }
  void bootstrap();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybS50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvLnRzIiwgIi4uL3NyYy9hdWRpby50cyIsICIuLi9zcmMvaHVkLnRzIiwgIi4uL3NyYy9jb25maWcudHMiLCAiLi4vc3JjL21hcFJlbmRlcmVyLnRzIiwgIi4uL3NyYy9zaW11bGF0aW9uLnRzIiwgIi4uL3NyYy9tYWluLnRzIl0sCiAgInNvdXJjZXNDb250ZW50IjogWyIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgUGxhdGZvcm0gc3RvcmFnZSwgYXV0by1zYXZlLCBhbmQgdG91Y2gtZ2FtZXBhZCBoZWxwZXJzIGZvclxuICogUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogV3JhcHMgYHdpbmRvdy5waWxsb3dmb3J0Py5zdG9yYWdlYCAod2l0aCBhIHNhZmUgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2sgZm9yXG4gKiBsb2NhbCBwbGF5dGVzdHMgYW5kIHN0YW5kYWxvbmUgcHJldmlld3MpIGFuZCBgd2luZG93LnBpbGxvd2ZvcnQ/LmdhbWVwYWRgXG4gKiBzbyBnYW1lcyBkbyBub3QgbmVlZCB0byByZS1pbXBsZW1lbnQgcGVyc2lzdGVuY2UgcGx1bWJpbmcgb3IgcmVhZCBTREsgYC5kLnRzYFxuICogZmlsZXMgb24gZXZlcnkgYnVpbGQuXG4gKi9cblxuLyoqIEEgdG91Y2gtZ2FtZXBhZCBidXR0b24gc3BlYyBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IHR5cGUgR2FtZXBhZEJ1dHRvbiA9IHRydWUgfCBzdHJpbmcgfCB7bGFiZWw6IHN0cmluZzsga2V5OiBzdHJpbmd9O1xuXG4vKiogVG91Y2gtZ2FtZXBhZCBjb250cm9sIGxheW91dCBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBHYW1lcGFkQ29udHJvbHMge1xuICBkcGFkPzogdHJ1ZSB8ICdhcnJvd3MnIHwgJ3dhc2QnO1xuICBhPzogR2FtZXBhZEJ1dHRvbjtcbiAgYj86IEdhbWVwYWRCdXR0b247XG4gIHg/OiBHYW1lcGFkQnV0dG9uO1xuICB5PzogR2FtZXBhZEJ1dHRvbjtcbiAgbG9vaz86IChkeDogbnVtYmVyLCBkeTogbnVtYmVyKSA9PiB2b2lkO1xuICB6b29tPzogdHJ1ZTtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHJlZ2lzdGVyQXV0b1NhdmUoKSwgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvc3RvcmFnZS5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXV0b1NhdmVPcHRpb25zIHtcbiAgLyoqIFBlcmlvZGljIHNhdmUgaW50ZXJ2YWwgaW4gbXMgKGRlZmF1bHQgMTAwMDAsIG1pbiAxMDAwOyAwIGRpc2FibGVzKS4gKi9cbiAgaW50ZXJ2YWxNcz86IG51bWJlcjtcbiAgLyoqIFdoZW4gc2V0LCBwZXJzaXN0cyB0aGUgY2FsbGJhY2sncyByZXR1cm4gdmFsdWUgdW5kZXIgdGhpcyBzaW5nbGUga2V5LiAqL1xuICBrZXk/OiBzdHJpbmc7XG59XG5cbi8qKiBDYWxsYmFjayBwYXNzZWQgdG8gcmVnaXN0ZXJBdXRvU2F2ZSgpLiAqL1xuZXhwb3J0IHR5cGUgQXV0b1NhdmVDYWxsYmFjayA9IChcbiAgcmVhc29uOiBzdHJpbmcsXG4pID0+XG4gIHwgUmVjb3JkPHN0cmluZywgdW5rbm93bj5cbiAgfCB1bmtub3duXG4gIHwgdm9pZFxuICB8IFByb21pc2U8UmVjb3JkPHN0cmluZywgdW5rbm93bj4gfCB1bmtub3duIHwgdm9pZD47XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0U3RvcmFnZSB7XG4gIGdldDxUID0gdW5rbm93bj4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZT86IFQpOiBQcm9taXNlPFQgfCBudWxsPjtcbiAgc2V0PFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD47XG4gIGRlbGV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD47XG4gIG9uQXV0b1NhdmUoY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssIG9wdGlvbnM/OiBBdXRvU2F2ZU9wdGlvbnMpOiAoKSA9PiB2b2lkO1xufVxuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydEdsb2JhbCB7XG4gIHN0b3JhZ2U/OiBQaWxsb3dmb3J0U3RvcmFnZTtcbiAgZ2FtZXBhZD86IHtcbiAgICBzZXRDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQ7XG4gIH07XG59XG5cbi8qKlxuICogTWF4IHRpbWUgKG1zKSB0byB3YWl0IGZvciB0aGUgcGFyZW50LWZyYW1lIHN0b3JhZ2UgYnJpZGdlIGJlZm9yZSBmYWxsaW5nIGJhY2tcbiAqIHRvIGBsb2NhbFN0b3JhZ2VgLiBQcmV2ZW50cyAxNXMgZnJlZXplcyB3aGVuIGEgZ2FtZSBpcyBlbWJlZGRlZCBpbiBhbiBpZnJhbWVcbiAqIHdpdGhvdXQgUGlsbG93Zm9ydCdzIHN0b3JhZ2UgaG9zdCAoZS5nLiBaaXBsaW5lIFN4UyBvciBDcm93ZFBpeCkuXG4gKi9cbmNvbnN0IEhPU1RfU1RPUkFHRV9USU1FT1VUX01TID0gMjAwMDtcblxuLyoqIFN0b3JhZ2UgaW5zdGFuY2VzIHRoYXQgdGltZWQgb3V0IHdpdGggbm8gaG9zdCByZXNwb25kZXIgKGNpcmN1aXQgYnJlYWtlcikuICovXG5jb25zdCB0aW1lZE91dFN0b3JhZ2VzID0gbmV3IFdlYWtTZXQ8UGlsbG93Zm9ydFN0b3JhZ2U+KCk7XG5cbmZ1bmN0aW9uIGdldFBpbGxvd2ZvcnQoKTogUGlsbG93Zm9ydEdsb2JhbCB8IHVuZGVmaW5lZCB7XG4gIHJldHVybiAoZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9KS5waWxsb3dmb3J0O1xufVxuXG5mdW5jdGlvbiBjYWxsSG9zdFN0b3JhZ2U8VD4oXG4gIHN0b3JhZ2U6IFBpbGxvd2ZvcnRTdG9yYWdlLFxuICBmbjogKCkgPT4gUHJvbWlzZTxUPixcbik6IFByb21pc2U8VD4ge1xuICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gUHJvbWlzZS5yZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICB9XG4gIHJldHVybiBuZXcgUHJvbWlzZTxUPigocmVzb2x2ZSwgcmVqZWN0KSA9PiB7XG4gICAgbGV0IHNldHRsZWQgPSBmYWxzZTtcbiAgICBjb25zdCB0aW1lciA9IHNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgaWYgKHNldHRsZWQpIHJldHVybjtcbiAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgdGltZWRPdXRTdG9yYWdlcy5hZGQoc3RvcmFnZSk7XG4gICAgICBjb25zb2xlLndhcm4oXG4gICAgICAgICdbd2ViLWtpdF0gaG9zdCBzdG9yYWdlIHRpbWVkIG91dDsgZmFsbGluZyBiYWNrIHRvIGxvY2FsU3RvcmFnZSBmb3IgdGhpcyBzZXNzaW9uLicsXG4gICAgICApO1xuICAgICAgcmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgICB9LCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyk7XG5cbiAgICBQcm9taXNlLnJlc29sdmUoKVxuICAgICAgLnRoZW4oZm4pXG4gICAgICAudGhlbihcbiAgICAgICAgKHZhbHVlKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVzb2x2ZSh2YWx1ZSk7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgICAoZXJyKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVqZWN0KGVycik7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgKTtcbiAgfSk7XG59XG5cbmZ1bmN0aW9uIHJlYWRMb2NhbFN0b3JhZ2U8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFQge1xuICB0cnkge1xuICAgIGNvbnN0IHJhdyA9IGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5nZXRJdGVtKGtleSk7XG4gICAgaWYgKHJhdyA9PT0gbnVsbCB8fCByYXcgPT09IHVuZGVmaW5lZCkgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgICByZXR1cm4gSlNPTi5wYXJzZShyYXcpIGFzIFQ7XG4gIH0gY2F0Y2gge1xuICAgIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gIH1cbn1cblxuZnVuY3Rpb24gd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5OiBzdHJpbmcsIHZhbHVlOiB1bmtub3duKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgaWYgKHZhbHVlID09PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGNvbnN0IHNlcmlhbGl6ZWQgPSBKU09OLnN0cmluZ2lmeSh2YWx1ZSk7XG4gICAgaWYgKHNlcmlhbGl6ZWQgIT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnNldEl0ZW0oa2V5LCBzZXJpYWxpemVkKTtcbiAgICB9XG4gIH0gY2F0Y2gge1xuICAgIC8vIE9wYXF1ZSBibG9iOiBpZnJhbWVzIGFuZCBxdW90YSBlcnJvcnMgdGhyb3c7IGlnbm9yZSBzYWZlbHkuXG4gIH1cbn1cblxuLyoqXG4gKiBSZWFkcyBwZXJzaXN0ZWQgSlNPTiBmb3IgYGtleWAsIGZhbGxpbmcgYmFjayB0byBgbG9jYWxTdG9yYWdlYCBhbmQgdGhlblxuICogYGRlZmF1bHRWYWx1ZWAgd2hlbiBtaXNzaW5nIG9yIHVucmVhZGFibGUuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBsb2FkU3RhdGU8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZ2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IHZhbHVlID0gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+XG4gICAgICAgIHN0b3JhZ2UuZ2V0PFQ+KGtleSwgZGVmYXVsdFZhbHVlKSxcbiAgICAgICk7XG4gICAgICByZXR1cm4gdmFsdWUgPT09IG51bGwgfHwgdmFsdWUgPT09IHVuZGVmaW5lZCA/IGRlZmF1bHRWYWx1ZSA6IHZhbHVlO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgcmV0dXJuIHJlYWRMb2NhbFN0b3JhZ2Uoa2V5LCBkZWZhdWx0VmFsdWUpO1xufVxuXG4vKipcbiAqIFBlcnNpc3RzIEpTT04tc2VyaWFsaXphYmxlIGB2YWx1ZWAgdW5kZXIgYGtleWAgdmlhIHBsYXRmb3JtIHN0b3JhZ2UsIGZhbGxpbmdcbiAqIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAuIE5ldmVyIHRocm93cyBvbiBzdG9yYWdlIHVuYXZhaWxhYmlsaXR5LlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gc2F2ZVN0YXRlPFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uc2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIHJldHVybiBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5zZXQoa2V5LCB2YWx1ZSkpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5LCB2YWx1ZSk7XG4gIHJldHVybiB2YWx1ZTtcbn1cblxuLyoqIERlbGV0ZXMgYGtleWAgZnJvbSBwbGF0Zm9ybSBzdG9yYWdlIChvciBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjaykuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gZGVsZXRlU3RhdGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmRlbGV0ZSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5kZWxldGUoa2V5KSk7XG4gICAgICByZXR1cm47XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB0cnkge1xuICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpbiBvcGFxdWUgaWZyYW1lcy5cbiAgfVxufVxuXG5mdW5jdGlvbiBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiB2b2lkIHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIHdyaXRlTG9jYWxTdG9yYWdlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBmb3IgKGNvbnN0IFtrLCB2XSBvZiBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KSkge1xuICAgICAgaWYgKHYgIT09IHVuZGVmaW5lZCkgd3JpdGVMb2NhbFN0b3JhZ2Uoaywgdik7XG4gICAgfVxuICB9XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogUHJvbWlzZTx2b2lkPiB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICBhd2FpdCBzYXZlU3RhdGUob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPilcbiAgICAgICAgLmZpbHRlcigoWywgdl0pID0+IHYgIT09IHVuZGVmaW5lZClcbiAgICAgICAgLm1hcCgoW2ssIHZdKSA9PiBzYXZlU3RhdGUoaywgdikpLFxuICAgICk7XG4gIH1cbn1cblxuLyoqXG4gKiBSZWdpc3RlcnMgYW4gYXV0by1zYXZlIGNhbGxiYWNrIHVzaW5nIGBwaWxsb3dmb3J0LnN0b3JhZ2Uub25BdXRvU2F2ZWAgd2hlblxuICogYXZhaWxhYmxlLCBvciBmYWxscyBiYWNrIHRvIGB2aXNpYmlsaXR5Y2hhbmdlYCwgYHBhZ2VoaWRlYCwgYW5kIGEgcGVyaW9kaWNcbiAqIHRpbWVyIHdyaXRpbmcgdGhyb3VnaCBgc2F2ZVN0YXRlYC4gUmV0dXJucyBgdW5zdWJzY3JpYmUoKWAuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiByZWdpc3RlckF1dG9TYXZlKFxuICBjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjayxcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zID0ge30sXG4pOiAoKSA9PiB2b2lkIHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/Lm9uQXV0b1NhdmUgJiYgIXRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIHN0b3JhZ2Uub25BdXRvU2F2ZShhc3luYyAocmVhc29uKSA9PiB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgICAgIHJldHVybiB1bmRlZmluZWQ7XG4gICAgICB9XG4gICAgICAvLyBNaXJyb3IgdG8gbG9jYWxTdG9yYWdlIChjYXVnaHQgbm8tb3AgaW4gcmVhbCBQaWxsb3dmb3J0IGdhbWUgaWZyYW1lcylcbiAgICAgIC8vIHNvIGhvc3RsZXNzIGlmcmFtZXMgc3RpbGwgcGVyc2lzdCBpZiBubyBlYXJsaWVyIHJlYWQgdGltZWQgb3V0LCB3aGlsZVxuICAgICAgLy8gcmV0dXJuaW5nIGBkYXRhYCBwcmVzZXJ2ZXMgc3RvcmFnZS5qcydzIHNldEJhdGNoICsgZmx1c2hJbW1lZGlhdGUuXG4gICAgICBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKGRhdGEsIG9wdGlvbnMpO1xuICAgICAgcmV0dXJuIGRhdGE7XG4gICAgfSwgb3B0aW9ucyk7XG4gIH1cblxuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgY29uc3QgcnVuID0gYXN5bmMgKHJlYXNvbjogc3RyaW5nKSA9PiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgIH0gY2F0Y2ggKGVycm9yKSB7XG4gICAgICBjb25zb2xlLmVycm9yKCdbd2ViLWtpdF0gYXV0by1zYXZlOicsIGVycm9yKTtcbiAgICB9XG4gIH07XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IGxpc3RlbmVyT3B0cyA9IHtzaWduYWw6IGFib3J0LnNpZ25hbH07XG4gIGNvbnN0IGRvYyA9IChnbG9iYWxUaGlzIGFzIHtkb2N1bWVudD86IERvY3VtZW50fSkuZG9jdW1lbnQ7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGRvYz8uYWRkRXZlbnRMaXN0ZW5lcihcbiAgICAndmlzaWJpbGl0eWNoYW5nZScsXG4gICAgKCkgPT4ge1xuICAgICAgaWYgKGRvYz8udmlzaWJpbGl0eVN0YXRlID09PSAnaGlkZGVuJykgdm9pZCBydW4oJ3Zpc2liaWxpdHljaGFuZ2UnKTtcbiAgICB9LFxuICAgIGxpc3RlbmVyT3B0cyxcbiAgKTtcbiAgd2luPy5hZGRFdmVudExpc3RlbmVyKCdwYWdlaGlkZScsICgpID0+IHZvaWQgcnVuKCdwYWdlaGlkZScpLCBsaXN0ZW5lck9wdHMpO1xuXG4gIGNvbnN0IHJhd0ludGVydmFsID0gb3B0aW9ucy5pbnRlcnZhbE1zID8/IDEwMDAwO1xuICBsZXQgdGltZXI6IFJldHVyblR5cGU8dHlwZW9mIHNldEludGVydmFsPiB8IG51bGwgPSBudWxsO1xuICBpZiAoTnVtYmVyLmlzRmluaXRlKHJhd0ludGVydmFsKSAmJiByYXdJbnRlcnZhbCA+IDApIHtcbiAgICBjb25zdCBjbGFtcGVkTXMgPSBNYXRoLm1heCgxMDAwLCByYXdJbnRlcnZhbCk7XG4gICAgdGltZXIgPSBzZXRJbnRlcnZhbCgoKSA9PiB2b2lkIHJ1bignaW50ZXJ2YWwnKSwgY2xhbXBlZE1zKTtcbiAgfVxuXG4gIHJldHVybiAoKSA9PiB7XG4gICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgIGFib3J0LmFib3J0KCk7XG4gICAgaWYgKHRpbWVyICE9PSBudWxsKSBjbGVhckludGVydmFsKHRpbWVyKTtcbiAgfTtcbn1cblxuLyoqXG4gKiBTaG93cyBvciB1cGRhdGVzIHRvdWNoIGNvbnRyb2xzIG9uIHBob25lcywgb3IgaGlkZXMgdGhlbSB3aGVuIGBudWxsYC5cbiAqIFNhZmUgbm8tb3Agd2hlbiB0aGUgdG91Y2gtZ2FtZXBhZCBzY3JpcHQgaXMgbm90IGxvYWRlZC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHNldFRvdWNoQ29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICAoXG4gICAgICBnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH1cbiAgICApLnBpbGxvd2ZvcnQ/LmdhbWVwYWQ/LnNldENvbnRyb2xzKGNvbnRyb2xzKTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGlmIHRvdWNoLWdhbWVwYWQgaG9zdCBzY3JpcHQgaXMgdW5hdmFpbGFibGUuXG4gIH1cbn1cbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgRW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBwbHVtYmluZyBmb3IgUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogSGFuZGxlcyBmaXJzdC1nZXN0dXJlIEF1ZGlvQ29udGV4dCB1bmxvY2ssIGlmcmFtZS1zYWZlIGBmZXRjaChzdHJpbmcpYCBhdWRpb1xuICogbG9hZGluZywgbG9vcGluZyBCR00gd2l0aCBjcm9zc2ZhZGUvc3RvcCwgcmF0ZS1saW1pdGVkIG9uZS1zaG90IFNGWCwgdm9sdW1lXG4gKiBidXNlcywgYW5kIG9wdGlvbmFsIG11dGUgcGVyc2lzdGVuY2UuIENvbnRhaW5zIG5vIHByZXNldCBzb3VuZHM7IGV4cG9zZXNcbiAqIGBjb250ZXh0YCBhbmQgYHNmeEdhaW5gL2BiZ21HYWluYCBzbyBnYW1lcyB3aXRoIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzIGNhblxuICogY29ubmVjdCBpbnRvIHRoZSBzYW1lIHVubG9ja2VkLCBtdXRlLWF3YXJlIGJ1cy5cbiAqL1xuXG5pbXBvcnQge2xvYWRTdGF0ZSwgc2F2ZVN0YXRlfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcblxuLyoqIE9wdGlvbnMgZm9yIGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvT3B0aW9ucyB7XG4gIC8qKiBJbml0aWFsIEJHTSBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC41LiAqL1xuICBiZ21Wb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIFNGWCBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC44LiAqL1xuICBzZnhWb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIG11dGUgc3RhdGUgKG92ZXJyaWRkZW4gaWYgYG11dGVTdG9yYWdlS2V5YCBoYXMgYSBzYXZlZCB2YWx1ZSkuICovXG4gIG11dGVkPzogYm9vbGVhbjtcbiAgLyoqIFdoZW4gc2V0LCBsb2FkcyBhbmQgcGVyc2lzdHMgdGhlIG11dGUgYm9vbGVhbiB1bmRlciB0aGlzIHN0b3JhZ2Uga2V5LiAqL1xuICBtdXRlU3RvcmFnZUtleT86IHN0cmluZztcbiAgLyoqIERlZmF1bHQgbWluaW11bSBtcyBiZXR3ZWVuIGlkZW50aWNhbCBTRlggcGxheXMuIERlZmF1bHQgNDAuICovXG4gIGRlZmF1bHRTZnhNaW5HYXBNcz86IG51bWJlcjtcbiAgLyoqIFRlc3QgaG9vayBmb3Igc3VwcGx5aW5nIGEgZmFrZSBBdWRpb0NvbnRleHQuICovXG4gIGNyZWF0ZUNvbnRleHQ/OiAoKSA9PiBBdWRpb0NvbnRleHQ7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHRoZSBtb25vdG9uaWMgY2xvY2sgKG1zKS4gRGVmYXVsdHMgdG8gYHBlcmZvcm1hbmNlLm5vd2AuICovXG4gIG5vdz86ICgpID0+IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlCZ20oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQmdtUGxheU9wdGlvbnMge1xuICBsb29wPzogYm9vbGVhbjtcbiAgLyoqIFBlci10cmFjayBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIE9wdGlvbmFsIGZhZGUtaW4vb3V0IGR1cmF0aW9uIGluIG1zLiBEZWZhdWx0IDAuICovXG4gIGZhZGVNcz86IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlTZngoKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgU2Z4UGxheU9wdGlvbnMge1xuICAvKiogUGVyLXBsYXkgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBCYXNlIHBsYXliYWNrIHJhdGUuIERlZmF1bHQgMS4gKi9cbiAgcmF0ZT86IG51bWJlcjtcbiAgLyoqIFJhbmRvbSBcdTAwQjEgcGxheWJhY2sgcmF0ZSBzcHJlYWQgKGUuZy4gMC4wOCBcdTIxOTIgW3JhdGUtMC4wOCwgcmF0ZSswLjA4XSkuICovXG4gIGppdHRlcj86IG51bWJlcjtcbiAgLyoqIE1pbmltdW0gbXMgYmV0d2VlbiBwbGF5cyBvZiB0aGUgc2FtZSBrZXkuIERlZmF1bHRzIHRvIGBkZWZhdWx0U2Z4TWluR2FwTXNgLiAqL1xuICBtaW5HYXBNcz86IG51bWJlcjtcbn1cblxuLyoqIEhhbmRsZSByZXR1cm5lZCBieSBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb01hbmFnZXIge1xuICAvKiogVW5sb2NrZWQgQXVkaW9Db250ZXh0IChudWxsIGJlZm9yZSBmaXJzdCB1bmxvY2sgb3Igd2hlbiB1bnN1cHBvcnRlZCkuICovXG4gIHJlYWRvbmx5IGNvbnRleHQ6IEF1ZGlvQ29udGV4dCB8IG51bGw7XG4gIC8qKiBCR00gZ2FpbiBidXMgZm9yIGN1c3RvbSByb3V0aW5nLiAqL1xuICByZWFkb25seSBiZ21HYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBTRlggZ2FpbiBidXMgZm9yIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzLiAqL1xuICByZWFkb25seSBzZnhHYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBMYXppbHkgY3JlYXRlcyBhbmQgcmVzdW1lcyB0aGUgQXVkaW9Db250ZXh0OyBzYWZlIHRvIGNhbGwgcmVwZWF0ZWRseS4gKi9cbiAgdW5sb2NrKCk6IFByb21pc2U8dm9pZD47XG4gIC8qKiBQcmVsb2FkcyBuYW1lZCBhdWRpbyBVUkxzIGluIHBhcmFsbGVsOyBuZXZlciByZWplY3RzIG9uIG1pc3NpbmcgZmlsZXMuICovXG4gIGxvYWQoXG4gICAgdHJhY2tzOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmcgfCBVUkw+LFxuICApOiBQcm9taXNlPHtsb2FkZWQ6IHN0cmluZ1tdOyBmYWlsZWQ6IHN0cmluZ1tdfT47XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGxvb3BpbmcgQkdNLiAqL1xuICBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBCZ21QbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhY3RpdmUgQkdNICh3aXRoIG9wdGlvbmFsIGZhZGUtb3V0IGluIG1zKS4gKi9cbiAgc3RvcEJnbShmYWRlTXM/OiBudW1iZXIpOiB2b2lkO1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBhIG9uZS1zaG90IFNGWC4gKi9cbiAgcGxheVNmeChrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogU2Z4UGxheU9wdGlvbnMpOiB2b2lkO1xuICBzZXRNdXRlZChtdXRlZDogYm9vbGVhbik6IHZvaWQ7XG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbjtcbiAgaXNNdXRlZCgpOiBib29sZWFuO1xuICBzZXRCZ21Wb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICBzZXRTZnhWb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICAvKiogU3RvcHMgYXVkaW8sIHJlbW92ZXMgZ2VzdHVyZSBsaXN0ZW5lcnMsIGFuZCBjbG9zZXMgdGhlIEF1ZGlvQ29udGV4dC4gKi9cbiAgZGlzcG9zZSgpOiB2b2lkO1xufVxuXG5mdW5jdGlvbiBjbGFtcDAxKHY6IG51bWJlcik6IG51bWJlciB7XG4gIHJldHVybiBOdW1iZXIuaXNGaW5pdGUodikgPyBNYXRoLm1pbigxLCBNYXRoLm1heCgwLCB2KSkgOiAwO1xufVxuXG5hc3luYyBmdW5jdGlvbiByZWFkU2F2ZWRNdXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTxib29sZWFuIHwgbnVsbD4ge1xuICBjb25zdCB2YWwgPSBhd2FpdCBsb2FkU3RhdGU8Ym9vbGVhbiB8IG51bGw+KGtleSwgbnVsbCk7XG4gIHJldHVybiB0eXBlb2YgdmFsID09PSAnYm9vbGVhbicgPyB2YWwgOiBudWxsO1xufVxuXG5mdW5jdGlvbiB3cml0ZVNhdmVkTXV0ZShrZXk6IHN0cmluZywgbXV0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgdm9pZCBzYXZlU3RhdGUoa2V5LCBtdXRlZCk7XG59XG5cbi8qKiBDcmVhdGVzIGFuIGVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gbWFuYWdlciB3aXRoIGF1dG9tYXRpYyBnZXN0dXJlIHVubG9jay4gKi9cbmV4cG9ydCBmdW5jdGlvbiBjcmVhdGVBdWRpbyhvcHRpb25zOiBBdWRpb09wdGlvbnMgPSB7fSk6IEF1ZGlvTWFuYWdlciB7XG4gIGxldCBiZ21Wb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuYmdtVm9sdW1lID8/IDAuNSk7XG4gIGxldCBzZnhWb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuc2Z4Vm9sdW1lID8/IDAuOCk7XG4gIGxldCBtdXRlZCA9IEJvb2xlYW4ob3B0aW9ucy5tdXRlZCA/PyBmYWxzZSk7XG4gIGNvbnN0IG11dGVTdG9yYWdlS2V5ID0gb3B0aW9ucy5tdXRlU3RvcmFnZUtleTtcbiAgY29uc3QgZGVmYXVsdFNmeE1pbkdhcE1zID0gTWF0aC5tYXgoMCwgb3B0aW9ucy5kZWZhdWx0U2Z4TWluR2FwTXMgPz8gNDApO1xuICBjb25zdCBub3cgPSBvcHRpb25zLm5vdyA/PyAoKCkgPT4gcGVyZm9ybWFuY2Uubm93KCkpO1xuXG4gIGxldCBjdHg6IEF1ZGlvQ29udGV4dCB8IG51bGwgPSBudWxsO1xuICBsZXQgbWFzdGVyR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBzZnhHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgbGV0IG11dGVFeHBsaWNpdGx5U2V0ID0gZmFsc2U7XG5cbiAgY29uc3QgcmF3Qnl0ZXMgPSBuZXcgTWFwPHN0cmluZywgQXJyYXlCdWZmZXI+KCk7XG4gIGNvbnN0IGRlY29kZWQgPSBuZXcgTWFwPHN0cmluZywgQXVkaW9CdWZmZXI+KCk7XG4gIGNvbnN0IHBlbmRpbmdMb2FkcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPHZvaWQ+PigpO1xuICBjb25zdCByZWdpc3RlcmVkS2V5cyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICBjb25zdCBwZW5kaW5nRGVjb2RlcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4+KCk7XG4gIGNvbnN0IGxhc3RTZnhBdCA9IG5ldyBNYXA8c3RyaW5nLCBudW1iZXI+KCk7XG5cbiAgbGV0IGN1cnJlbnRCZ206IHtcbiAgICBrZXk6IHN0cmluZztcbiAgICBzb3VyY2U6IEF1ZGlvQnVmZmVyU291cmNlTm9kZTtcbiAgICBnYWluOiBHYWluTm9kZTtcbiAgfSB8IG51bGwgPSBudWxsO1xuICBsZXQgcGVuZGluZ0JnbToge2tleTogc3RyaW5nOyBvcHRzOiBCZ21QbGF5T3B0aW9uc30gfCBudWxsID0gbnVsbDtcbiAgbGV0IGxvYWRpbmdCZ21LZXk6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2VuZXJhdGlvbiA9IDA7XG5cbiAgaWYgKG11dGVTdG9yYWdlS2V5KSB7XG4gICAgdm9pZCByZWFkU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5KS50aGVuKChzYXZlZCkgPT4ge1xuICAgICAgaWYgKCFkaXNwb3NlZCAmJiAhbXV0ZUV4cGxpY2l0bHlTZXQgJiYgc2F2ZWQgIT09IG51bGwpIHtcbiAgICAgICAgbXV0ZWQgPSBzYXZlZDtcbiAgICAgICAgc3luY0dhaW5zKCk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBzeW5jR2FpbnMoKTogdm9pZCB7XG4gICAgaWYgKG1hc3RlckdhaW4pIG1hc3RlckdhaW4uZ2Fpbi52YWx1ZSA9IG11dGVkID8gMCA6IDE7XG4gICAgaWYgKGJnbUdhaW4pIGJnbUdhaW4uZ2Fpbi52YWx1ZSA9IGJnbVZvbHVtZTtcbiAgICBpZiAoc2Z4R2Fpbikgc2Z4R2Fpbi5nYWluLnZhbHVlID0gc2Z4Vm9sdW1lO1xuICB9XG5cbiAgZnVuY3Rpb24gZW5zdXJlQ29udGV4dCgpOiBBdWRpb0NvbnRleHQgfCBudWxsIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGlmIChjdHgpIHJldHVybiBjdHg7XG4gICAgY29uc3QgY3RvciA9XG4gICAgICBvcHRpb25zLmNyZWF0ZUNvbnRleHQgPz9cbiAgICAgICgoKSA9PiB7XG4gICAgICAgIGNvbnN0IEF1ZGlvQ3R4ID1cbiAgICAgICAgICBnbG9iYWxUaGlzLkF1ZGlvQ29udGV4dCA/P1xuICAgICAgICAgIChnbG9iYWxUaGlzIGFzIHt3ZWJraXRBdWRpb0NvbnRleHQ/OiB0eXBlb2YgQXVkaW9Db250ZXh0fSlcbiAgICAgICAgICAgIC53ZWJraXRBdWRpb0NvbnRleHQ7XG4gICAgICAgIGlmICghQXVkaW9DdHgpIHRocm93IG5ldyBFcnJvcignQXVkaW9Db250ZXh0IHVuYXZhaWxhYmxlJyk7XG4gICAgICAgIHJldHVybiBuZXcgQXVkaW9DdHgoKTtcbiAgICAgIH0pO1xuICAgIHRyeSB7XG4gICAgICBjdHggPSBjdG9yKCk7XG4gICAgICBtYXN0ZXJHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgc2Z4R2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBzZnhHYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBtYXN0ZXJHYWluLmNvbm5lY3QoY3R4LmRlc3RpbmF0aW9uKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9IGNhdGNoIHtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiBmZXRjaEJ5dGVzKHVybDogc3RyaW5nIHwgVVJMKTogUHJvbWlzZTxBcnJheUJ1ZmZlciB8IG51bGw+IHtcbiAgICB0cnkge1xuICAgICAgLy8gUGxhaW4gc3RyaW5nIGZldGNoKCkgd29ya3MgaW5zaWRlIHRoZSBibG9iOiBwcmV2aWV3IGlmcmFtZSBicmlkZ2UuXG4gICAgICBjb25zdCByZXMgPSBhd2FpdCBmZXRjaChTdHJpbmcodXJsKSk7XG4gICAgICBpZiAoIXJlcy5vaykgcmV0dXJuIG51bGw7XG4gICAgICByZXR1cm4gYXdhaXQgcmVzLmFycmF5QnVmZmVyKCk7XG4gICAgfSBjYXRjaCB7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiByZXNvbHZlQnVmZmVyKGtleU9yVXJsOiBzdHJpbmcpOiBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgY29uc3QgY2FjaGVkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChjYWNoZWQpIHJldHVybiBjYWNoZWQ7XG4gICAgY29uc3QgaW5mbGlnaHQgPSBwZW5kaW5nRGVjb2Rlcy5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChpbmZsaWdodCkgcmV0dXJuIGluZmxpZ2h0O1xuXG4gICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICB0cnkge1xuICAgICAgICBjb25zdCBwZW5kaW5nTG9hZCA9IHBlbmRpbmdMb2Fkcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAocGVuZGluZ0xvYWQpIHtcbiAgICAgICAgICBhd2FpdCBwZW5kaW5nTG9hZDtcbiAgICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGFmdGVyTG9hZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoYWZ0ZXJMb2FkKSByZXR1cm4gYWZ0ZXJMb2FkO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm4gbnVsbDtcbiAgICAgICAgbGV0IGJ5dGVzID0gcmF3Qnl0ZXMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKCFieXRlcykge1xuICAgICAgICAgIGlmIChyZWdpc3RlcmVkS2V5cy5oYXMoa2V5T3JVcmwpKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBmZXRjaGVkID0gYXdhaXQgZmV0Y2hCeXRlcyhrZXlPclVybCk7XG4gICAgICAgICAgaWYgKCFmZXRjaGVkIHx8IGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBieXRlcyA9IGZldGNoZWQ7XG4gICAgICAgIH1cbiAgICAgICAgLy8gU2xpY2Ugc28gZGVjb2RlQXVkaW9EYXRhIGRldGFjaGluZyB0aGUgYnVmZmVyIGRvZXMgbm90IGNvcnJ1cHQgY2FjaGUuXG4gICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGF1ZGlvQ3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIGRlY29kZWQuc2V0KGtleU9yVXJsLCBidWYpO1xuICAgICAgICByZXR1cm4gYnVmO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIHJldHVybiBudWxsO1xuICAgICAgfSBmaW5hbGx5IHtcbiAgICAgICAgcGVuZGluZ0RlY29kZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgIH1cbiAgICB9KSgpO1xuICAgIHBlbmRpbmdEZWNvZGVzLnNldChrZXlPclVybCwgdGFzayk7XG4gICAgcmV0dXJuIHRhc2s7XG4gIH1cblxuICBmdW5jdGlvbiBzdG9wQmdtKGZhZGVNcyA9IDApOiB2b2lkIHtcbiAgICBiZ21HZW5lcmF0aW9uKys7XG4gICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgaWYgKCFjdXJyZW50QmdtKSByZXR1cm47XG4gICAgY29uc3QgYWN0aXZlID0gY3VycmVudEJnbTtcbiAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICB0cnkge1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgY3R4ICYmIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5jYW5jZWxTY2hlZHVsZWRWYWx1ZXM/Lih0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKGFjdGl2ZS5nYWluLmdhaW4udmFsdWUsIHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCgpO1xuICAgICAgfVxuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gU291cmNlIG1heSBhbHJlYWR5IGhhdmUgZW5kZWQuXG4gICAgfVxuICB9XG5cbiAgZnVuY3Rpb24gc3RhcnRCZ21Ob3coa2V5OiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zLCBnZW46IG51bWJlcik6IHZvaWQge1xuICAgIGxvYWRpbmdCZ21LZXkgPSBrZXk7XG4gICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleSkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICBpZiAoZ2VuID09PSBiZ21HZW5lcmF0aW9uICYmIGxvYWRpbmdCZ21LZXkgPT09IGtleSkge1xuICAgICAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICAgIH1cbiAgICAgIGlmIChkaXNwb3NlZCB8fCBnZW4gIT09IGJnbUdlbmVyYXRpb24gfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFiZ21HYWluKSB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmIChjdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICAgIHBlbmRpbmdCZ20gPSB7a2V5LCBvcHRzfTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBjb25zdCB0YXJnZXRWb2wgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgIHNvdXJjZS5sb29wID0gb3B0cy5sb29wID8/IHRydWU7XG4gICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChiZ21HYWluKTtcbiAgICAgIGNvbnN0IGZhZGVNcyA9IE1hdGgubWF4KDAsIG9wdHMuZmFkZU1zID8/IDApO1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKDAsIHQpO1xuICAgICAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUodGFyZ2V0Vm9sLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSB0YXJnZXRWb2w7XG4gICAgICB9XG4gICAgICBzb3VyY2Uub25lbmRlZCA9ICgpID0+IHtcbiAgICAgICAgaWYgKGN1cnJlbnRCZ20/LnNvdXJjZSA9PT0gc291cmNlKSB7XG4gICAgICAgICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgICAgIH1cbiAgICAgIH07XG4gICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIGN1cnJlbnRCZ20gPSB7a2V5LCBzb3VyY2UsIGdhaW59O1xuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucyA9IHt9KTogdm9pZCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgaWYgKGN1cnJlbnRCZ20/LmtleSA9PT0ga2V5T3JVcmwgfHwgbG9hZGluZ0JnbUtleSA9PT0ga2V5T3JVcmwpIHJldHVybjtcbiAgICBzdG9wQmdtKG9wdHMuZmFkZU1zID8/IDApO1xuICAgIGNvbnN0IGdlbiA9ICsrYmdtR2VuZXJhdGlvbjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgcGVuZGluZ0JnbSA9IHtrZXk6IGtleU9yVXJsLCBvcHRzfTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgc3RhcnRCZ21Ob3coa2V5T3JVcmwsIG9wdHMsIGdlbik7XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiB1bmxvY2soKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuO1xuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGF3YWl0IGF1ZGlvQ3R4LnJlc3VtZSgpO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAncnVubmluZycpIHtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBpZiAocGVuZGluZ0JnbSAmJiAhZGlzcG9zZWQpIHtcbiAgICAgICAgY29uc3Qge2tleSwgb3B0c30gPSBwZW5kaW5nQmdtO1xuICAgICAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICAgICAgc3RhcnRCZ21Ob3coa2V5LCBvcHRzLCBiZ21HZW5lcmF0aW9uKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgaWYgKHdpbj8uYWRkRXZlbnRMaXN0ZW5lcikge1xuICAgIGNvbnN0IG9uR2VzdHVyZSA9ICgpID0+IHtcbiAgICAgIHZvaWQgdW5sb2NrKCk7XG4gICAgfTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgfVxuXG4gIHJldHVybiB7XG4gICAgZ2V0IGNvbnRleHQoKSB7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0sXG4gICAgZ2V0IGJnbUdhaW4oKSB7XG4gICAgICByZXR1cm4gYmdtR2FpbjtcbiAgICB9LFxuICAgIGdldCBzZnhHYWluKCkge1xuICAgICAgcmV0dXJuIHNmeEdhaW47XG4gICAgfSxcbiAgICB1bmxvY2ssXG4gICAgYXN5bmMgbG9hZCh0cmFja3MpIHtcbiAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIHtsb2FkZWQ6IFtdLCBmYWlsZWQ6IE9iamVjdC5rZXlzKHRyYWNrcyl9O1xuICAgICAgY29uc3QgbG9hZGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgY29uc3QgZmFpbGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICAgIE9iamVjdC5lbnRyaWVzKHRyYWNrcykubWFwKChba2V5LCB1cmxdKSA9PiB7XG4gICAgICAgICAgcmVnaXN0ZXJlZEtleXMuYWRkKGtleSk7XG4gICAgICAgICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICAgICAgICBjb25zdCBieXRlcyA9IGF3YWl0IGZldGNoQnl0ZXModXJsKTtcbiAgICAgICAgICAgIGlmICghYnl0ZXMgfHwgZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgaWYgKGN0eCkge1xuICAgICAgICAgICAgICB0cnkge1xuICAgICAgICAgICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGN0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICAgICAgICAgIGlmIChkaXNwb3NlZCkge1xuICAgICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgZGVjb2RlZC5zZXQoa2V5LCBidWYpO1xuICAgICAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9IGNhdGNoIHtcbiAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICAgICAgcmF3Qnl0ZXMuc2V0KGtleSwgYnl0ZXMpO1xuICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICB9KSgpO1xuICAgICAgICAgIGNvbnN0IHRyYWNrZWQgPSB0YXNrLmZpbmFsbHkoKCkgPT4ge1xuICAgICAgICAgICAgaWYgKHBlbmRpbmdMb2Fkcy5nZXQoa2V5KSA9PT0gdHJhY2tlZCkge1xuICAgICAgICAgICAgICBwZW5kaW5nTG9hZHMuZGVsZXRlKGtleSk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfSk7XG4gICAgICAgICAgcGVuZGluZ0xvYWRzLnNldChrZXksIHRyYWNrZWQpO1xuICAgICAgICAgIHJldHVybiB0cmFja2VkO1xuICAgICAgICB9KSxcbiAgICAgICk7XG4gICAgICByZXR1cm4ge2xvYWRlZCwgZmFpbGVkfTtcbiAgICB9LFxuICAgIHBsYXlCZ20sXG4gICAgc3RvcEJnbSxcbiAgICBwbGF5U2Z4KGtleU9yVXJsLCBvcHRzID0ge30pIHtcbiAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCkgcmV0dXJuO1xuICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJyB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgY29uc3QgbWluR2FwID0gb3B0cy5taW5HYXBNcyA/PyBkZWZhdWx0U2Z4TWluR2FwTXM7XG4gICAgICBjb25zdCB0ID0gbm93KCk7XG4gICAgICBjb25zdCBwcmV2ID0gbGFzdFNmeEF0LmdldChrZXlPclVybCk7XG4gICAgICBpZiAobWluR2FwID4gMCAmJiBwcmV2ICE9PSB1bmRlZmluZWQgJiYgdCAtIHByZXYgPCBtaW5HYXApIHJldHVybjtcbiAgICAgIGxhc3RTZnhBdC5zZXQoa2V5T3JVcmwsIHQpO1xuXG4gICAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5T3JVcmwpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQgfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICAgIGNvbnN0IGJhc2VSYXRlID0gb3B0cy5yYXRlID8/IDE7XG4gICAgICAgIGNvbnN0IGppdHRlciA9IG9wdHMuaml0dGVyID8/IDA7XG4gICAgICAgIGlmIChzb3VyY2UucGxheWJhY2tSYXRlKSB7XG4gICAgICAgICAgc291cmNlLnBsYXliYWNrUmF0ZS52YWx1ZSA9XG4gICAgICAgICAgICBqaXR0ZXIgPiAwXG4gICAgICAgICAgICAgID8gTWF0aC5tYXgoMC4yNSwgYmFzZVJhdGUgKyAoTWF0aC5yYW5kb20oKSAqIDIgLSAxKSAqIGppdHRlcilcbiAgICAgICAgICAgICAgOiBiYXNlUmF0ZTtcbiAgICAgICAgfVxuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgICAgZ2Fpbi5jb25uZWN0KHNmeEdhaW4pO1xuICAgICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIH0pO1xuICAgIH0sXG4gICAgc2V0TXV0ZWQobmV4dCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSBCb29sZWFuKG5leHQpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgfSxcbiAgICB0b2dnbGVNdXRlKCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSAhbXV0ZWQ7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICAgIHJldHVybiBtdXRlZDtcbiAgICB9LFxuICAgIGlzTXV0ZWQ6ICgpID0+IG11dGVkLFxuICAgIHNldEJnbVZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIGJnbVZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgc2V0U2Z4Vm9sdW1lKHZvbHVtZSkge1xuICAgICAgc2Z4Vm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBkaXNwb3NlKCkge1xuICAgICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgICAgc3RvcEJnbSgpO1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGNvbnN0IHRvQ2xvc2UgPSBjdHg7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgbWFzdGVyR2FpbiA9IG51bGw7XG4gICAgICBiZ21HYWluID0gbnVsbDtcbiAgICAgIHNmeEdhaW4gPSBudWxsO1xuICAgICAgdm9pZCB0b0Nsb3NlPy5jbG9zZT8uKCkuY2F0Y2goKCkgPT4ge30pO1xuICAgIH0sXG4gIH07XG59XG4iLCAiaW1wb3J0IHsgY3JlYXRlQXVkaW8sIEF1ZGlvTWFuYWdlciB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvYXVkaW8nO1xuXG5leHBvcnQgY2xhc3MgU291bmRDb250cm9sbGVyIHtcbiAgcHJpdmF0ZSBhdWRpbzogQXVkaW9NYW5hZ2VyO1xuICBwcml2YXRlIGJnbUxvYWRlZCA9IGZhbHNlO1xuICBwcml2YXRlIGJnbVN0YXJ0ZWQgPSBmYWxzZTtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICB0aGlzLmF1ZGlvID0gY3JlYXRlQXVkaW8oe1xuICAgICAgYmdtVm9sdW1lOiAwLjM4LFxuICAgICAgc2Z4Vm9sdW1lOiAwLjcsXG4gICAgICBtdXRlU3RvcmFnZUtleTogJ2ZldmVyX2N5Y2xlX292ZXJzaWdodF9tdXRlZCcsXG4gICAgICBkZWZhdWx0U2Z4TWluR2FwTXM6IDQ1LFxuICAgIH0pO1xuICB9XG5cbiAgYXN5bmMgaW5pdCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICB0cnkge1xuICAgICAgY29uc3QgcmVzID0gYXdhaXQgdGhpcy5hdWRpby5sb2FkKHtcbiAgICAgICAgYmdtOiAnYXNzZXRzL2F1ZGlvL2JnbV90cm9waWNhbF9wdWxzZS5tcDMnLFxuICAgICAgfSk7XG4gICAgICB0aGlzLmJnbUxvYWRlZCA9IHJlcy5sb2FkZWQuaW5jbHVkZXMoJ2JnbScpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgdGhpcy5iZ21Mb2FkZWQgPSBmYWxzZTtcbiAgICB9XG4gIH1cblxuICB1bmxvY2tBbmRTdGFydEJnbSgpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnVubG9jaygpO1xuICAgIGlmICh0aGlzLmJnbUxvYWRlZCAmJiAhdGhpcy5iZ21TdGFydGVkKSB7XG4gICAgICB0aGlzLmJnbVN0YXJ0ZWQgPSB0cnVlO1xuICAgICAgdGhpcy5hdWRpby5wbGF5QmdtKCdiZ20nLCB7IGxvb3A6IHRydWUsIHZvbHVtZTogMC4zNiwgZmFkZU1zOiA2MDAgfSk7XG4gICAgfVxuICB9XG5cbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuIHtcbiAgICB0aGlzLmF1ZGlvLnVubG9jaygpO1xuICAgIHJldHVybiB0aGlzLmF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgfVxuXG4gIGlzTXV0ZWQoKTogYm9vbGVhbiB7XG4gICAgcmV0dXJuIHRoaXMuYXVkaW8uaXNNdXRlZCgpO1xuICB9XG5cbiAgcHJpdmF0ZSB0b25lKFxuICAgIGZyZXE6IG51bWJlcixcbiAgICBlbmRGcmVxOiBudW1iZXIsXG4gICAgZHVyYXRpb246IG51bWJlcixcbiAgICB0eXBlOiBPc2NpbGxhdG9yVHlwZSA9ICd0cmlhbmdsZScsXG4gICAgZ2FpblBlYWsgPSAwLjIyLFxuICAgIGRlbGF5ID0gMFxuICApOiB2b2lkIHtcbiAgICBpZiAodGhpcy5hdWRpby5pc011dGVkKCkpIHJldHVybjtcbiAgICBjb25zdCBjdHggPSB0aGlzLmF1ZGlvLmNvbnRleHQ7XG4gICAgY29uc3Qgc2Z4R2FpbiA9IHRoaXMuYXVkaW8uc2Z4R2FpbjtcbiAgICBpZiAoIWN0eCB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuXG4gICAgY29uc3Qgbm93ID0gY3R4LmN1cnJlbnRUaW1lICsgZGVsYXk7XG4gICAgY29uc3Qgb3NjID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICBjb25zdCBnID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICBvc2MudHlwZSA9IHR5cGU7XG4gICAgb3NjLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZShmcmVxLCBub3cpO1xuICAgIGlmIChlbmRGcmVxICE9PSBmcmVxKSB7XG4gICAgICBvc2MuZnJlcXVlbmN5LmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoTWF0aC5tYXgoMjAsIGVuZEZyZXEpLCBub3cgKyBkdXJhdGlvbik7XG4gICAgfVxuXG4gICAgZy5nYWluLnNldFZhbHVlQXRUaW1lKDAuMDAwMSwgbm93KTtcbiAgICBnLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoZ2FpblBlYWssIG5vdyArIDAuMDEyKTtcbiAgICBnLmdhaW4uZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgwLjAwMDEsIG5vdyArIGR1cmF0aW9uKTtcblxuICAgIG9zYy5jb25uZWN0KGcpO1xuICAgIGcuY29ubmVjdChzZnhHYWluKTtcbiAgICBvc2Muc3RhcnQobm93KTtcbiAgICBvc2Muc3RvcChub3cgKyBkdXJhdGlvbiArIDAuMDIpO1xuICB9XG5cbiAgcGxheUNsaWNrKCk6IHZvaWQge1xuICAgIHRoaXMudG9uZSg1MjAsIDYyMCwgMC4wNTUsICdzaW5lJywgMC4xNCk7XG4gIH1cblxuICBwbGF5RGVwbG95KCk6IHZvaWQge1xuICAgIHRoaXMudG9uZSgzNjAsIDY2MCwgMC4xNCwgJ3RyaWFuZ2xlJywgMC4yKTtcbiAgICB0aGlzLnRvbmUoNTQwLCA4MTAsIDAuMTIsICdzaW5lJywgMC4xMiwgMC4wNSk7XG4gIH1cblxuICBwbGF5QXBwcm92ZSgpOiB2b2lkIHtcbiAgICB0aGlzLnRvbmUoNDQwLCA1NTQsIDAuMSwgJ3RyaWFuZ2xlJywgMC4xOCk7XG4gICAgdGhpcy50b25lKDU1NCwgNjU5LCAwLjE0LCAndHJpYW5nbGUnLCAwLjE4LCAwLjA4KTtcbiAgfVxuXG4gIHBsYXlBdWRpdENhdGNoKCk6IHZvaWQge1xuICAgIHRoaXMudG9uZSg1ODcsIDg4MCwgMC4xLCAnc2luZScsIDAuMik7XG4gICAgdGhpcy50b25lKDg4MCwgMTE3NCwgMC4xOCwgJ3RyaWFuZ2xlJywgMC4yLCAwLjA5KTtcbiAgfVxuXG4gIHBsYXlBdWRpdENsZWFuKCk6IHZvaWQge1xuICAgIHRoaXMudG9uZSg0OTQsIDY1OSwgMC4xMSwgJ3NpbmUnLCAwLjE2KTtcbiAgICB0aGlzLnRvbmUoNjU5LCA3ODQsIDAuMTIsICdzaW5lJywgMC4xNCwgMC4wOCk7XG4gIH1cblxuICBwbGF5T3ZlcnJpZGUoKTogdm9pZCB7XG4gICAgdGhpcy50b25lKDMzMCwgNDQwLCAwLjA5LCAnc2F3dG9vdGgnLCAwLjEyKTtcbiAgICB0aGlzLnRvbmUoNDQwLCA2NTksIDAuMTYsICd0cmlhbmdsZScsIDAuMjIsIDAuMDYpO1xuICAgIHRoaXMudG9uZSg2NTksIDg4MCwgMC4yLCAnc2luZScsIDAuMTgsIDAuMTQpO1xuICB9XG5cbiAgcGxheUZldmVyU3Bpa2UoKTogdm9pZCB7XG4gICAgdGhpcy50b25lKDE4MCwgOTIsIDAuMjgsICdzYXd0b290aCcsIDAuMjIpO1xuICAgIHRoaXMudG9uZSgyNDAsIDE0MCwgMC4yMiwgJ3RyaWFuZ2xlJywgMC4xNiwgMC4wOCk7XG4gIH1cblxuICBwbGF5RGVuaWFsQWxlcnQoKTogdm9pZCB7XG4gICAgdGhpcy50b25lKDI5MCwgMjEwLCAwLjE4LCAnc2F3dG9vdGgnLCAwLjE4KTtcbiAgICB0aGlzLnRvbmUoMjEwLCAxNTAsIDAuMjQsICdzYXd0b290aCcsIDAuMTgsIDAuMTQpO1xuICB9XG5cbiAgcGxheUxvZ2phbSgpOiB2b2lkIHtcbiAgICB0aGlzLnRvbmUoMjIwLCAxODUsIDAuMTQsICdzcXVhcmUnLCAwLjEyKTtcbiAgICB0aGlzLnRvbmUoMTg1LCAxNDUsIDAuMTYsICdzcXVhcmUnLCAwLjEyLCAwLjEzKTtcbiAgfVxuXG4gIHBsYXlDbGVhckxvZ2phbSgpOiB2b2lkIHtcbiAgICB0aGlzLnRvbmUoMzkyLCA1ODcsIDAuMTIsICd0cmlhbmdsZScsIDAuMTgpO1xuICAgIHRoaXMudG9uZSg1ODcsIDc4NCwgMC4xNSwgJ3NpbmUnLCAwLjE4LCAwLjA3KTtcbiAgfVxuXG4gIHBsYXlTdGFiaWxpemVkKCk6IHZvaWQge1xuICAgIHRoaXMudG9uZSg1MjMsIDUyMywgMC4xMiwgJ3RyaWFuZ2xlJywgMC4yKTtcbiAgICB0aGlzLnRvbmUoNjU5LCA2NTksIDAuMTQsICd0cmlhbmdsZScsIDAuMiwgMC4xKTtcbiAgICB0aGlzLnRvbmUoNzg0LCAxMDQ2LCAwLjI2LCAnc2luZScsIDAuMjIsIDAuMik7XG4gIH1cblxuICBwbGF5VmljdG9yeSgpOiB2b2lkIHtcbiAgICBjb25zdCBub3RlcyA9IFs1MjMuMjUsIDY1OS4yNSwgNzgzLjk5LCAxMDQ2LjVdO1xuICAgIG5vdGVzLmZvckVhY2goKG4sIGlkeCkgPT4ge1xuICAgICAgdGhpcy50b25lKG4sIG4sIDAuMjYsICd0cmlhbmdsZScsIDAuMjIsIGlkeCAqIDAuMTEpO1xuICAgIH0pO1xuICB9XG5cbiAgcGxheURlZmVhdCgpOiB2b2lkIHtcbiAgICBjb25zdCBub3RlcyA9IFszNDkuMjMsIDMxMS4xMywgMjYxLjYzLCAxOTYuMF07XG4gICAgbm90ZXMuZm9yRWFjaCgobiwgaWR4KSA9PiB7XG4gICAgICB0aGlzLnRvbmUobiwgbiAqIDAuOTYsIDAuMjgsICdzYXd0b290aCcsIDAuMTQsIGlkeCAqIDAuMTQpO1xuICAgIH0pO1xuICB9XG59XG4iLCAiaW1wb3J0IHsgR2FtZVNpbXVsYXRpb24gfSBmcm9tICcuL3NpbXVsYXRpb24nO1xuaW1wb3J0IHsgQUlQcm9wb3NhbCwgTWVkYWxUaWVyLCBSZXNvdXJjZVR5cGUsIFNhdmVkUmVjb3JkcywgU2ltdWxhdGlvblN0YXRlIH0gZnJvbSAnLi90eXBlcyc7XG5cbmV4cG9ydCBpbnRlcmZhY2UgSHVkQWN0aW9ucyB7XG4gIG9uU3RhcnQ6ICgpID0+IHZvaWQ7XG4gIG9uUmVzdGFydDogKCkgPT4gdm9pZDtcbiAgb25Ub2dnbGVQYXVzZTogKCkgPT4gdm9pZDtcbiAgb25Ub2dnbGVNdXRlOiAoKSA9PiB2b2lkO1xuICBvbkRlcGxveU1hbnVhbDogKHJlc291cmNlOiBSZXNvdXJjZVR5cGUpID0+IHZvaWQ7XG4gIG9uUHJvcG9zYWxBY3Rpb246IChpZDogc3RyaW5nLCBhY3Rpb246ICdhcHByb3ZlJyB8ICdhdWRpdCcgfCAnb3ZlcnJpZGUnKSA9PiB2b2lkO1xuICBvbkNsZWFyU2VsZWN0ZWRMb2dqYW06ICgpID0+IHZvaWQ7XG59XG5cbmV4cG9ydCBjbGFzcyBIdWRDb250cm9sbGVyIHtcbiAgcHJpdmF0ZSBhY3Rpb25zOiBIdWRBY3Rpb25zO1xuICBwcml2YXRlIGxhc3RRdWV1ZVNpZ25hdHVyZSA9ICcnO1xuICBwcml2YXRlIGxhc3RTY3JlZW46IHN0cmluZyA9ICcnO1xuXG4gIC8vIENhY2hlZCBET00gcmVmZXJlbmNlc1xuICBwcml2YXRlIGVsVHJhbnNtaXNzaW9uID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC10cmFuc21pc3Npb24nKSE7XG4gIHByaXZhdGUgZWxCYXJUcmFuc21pc3Npb24gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYmFyLXRyYW5zbWlzc2lvbicpITtcbiAgcHJpdmF0ZSBlbEVxdWl0eSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtZXF1aXR5JykhO1xuICBwcml2YXRlIGVsRGVuaWFscyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtZGVuaWFscycpITtcbiAgcHJpdmF0ZSBlbFRpbWVyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC10aW1lcicpITtcbiAgcHJpdmF0ZSBlbFJpc2sgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXJpc2snKSE7XG4gIHByaXZhdGUgZWxTY29yZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtc2NvcmUnKSE7XG5cbiAgcHJpdmF0ZSBlbFN0b2NrTWVkcyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdG9jay1hbnRpbWFsYXJpYWxzJykhO1xuICBwcml2YXRlIGVsU3RvY2tOZXRzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N0b2NrLWJlZG5ldHMnKSE7XG4gIHByaXZhdGUgZWxTdG9ja1ZlY3RvciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdG9jay12ZWN0b3InKSE7XG4gIHByaXZhdGUgYnRuRGVwbG95TWVkcyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdkZXBsb3ktYW50aW1hbGFyaWFscycpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGJ0bkRlcGxveU5ldHMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZGVwbG95LWJlZG5ldHMnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5EZXBsb3lWZWN0b3IgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZGVwbG95LXZlY3RvcicpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIHByaXZhdGUgZWxTaGlwTGFiZWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc2hpcG1lbnQtbGFiZWwnKSE7XG4gIHByaXZhdGUgZWxTaGlwRmlsbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzaGlwbWVudC1maWxsJykhO1xuICBwcml2YXRlIGVsU2hpcEV0YSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzaGlwbWVudC1ldGEnKSE7XG5cbiAgcHJpdmF0ZSBlbFNlbGVjdGVkTmFtZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzZWxlY3RlZC1ub2RlLW5hbWUnKSE7XG4gIHByaXZhdGUgZWxTZWxlY3RlZE1ldGEgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc2VsZWN0ZWQtbm9kZS1tZXRhJykhO1xuICBwcml2YXRlIGJ0bkNsZWFySmFtID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1jbGVhci1qYW0nKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcblxuICBwcml2YXRlIGVsUXVldWVDb3VudCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdxdWV1ZS1jb3VudCcpITtcbiAgcHJpdmF0ZSBlbFF1ZXVlTGlzdCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdxdWV1ZS1saXN0JykhO1xuICBwcml2YXRlIGVsTWFwVG9hc3QgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbWFwLXRvYXN0JykhO1xuXG4gIHByaXZhdGUgYnRuTXV0ZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tbXV0ZScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGJ0blBhdXNlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1wYXVzZScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGJ0blJlc3RhcnQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXJlc3RhcnQnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcblxuICBwcml2YXRlIGVsVGl0bGVPdmVybGF5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RpdGxlLW92ZXJsYXknKSE7XG4gIHByaXZhdGUgYnRuU3RhcnQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXN0YXJ0JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgZWxUaXRsZVJlY29yZHMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndGl0bGUtcmVjb3JkcycpITtcblxuICBwcml2YXRlIGVsRW5kT3ZlcmxheSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdlbmQtb3ZlcmxheScpITtcbiAgcHJpdmF0ZSBlbEVuZEtpY2tlciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdlbmQta2lja2VyJykhO1xuICBwcml2YXRlIGVsRW5kVGl0bGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZW5kLXRpdGxlJykhO1xuICBwcml2YXRlIGVsRW5kRGVzYyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdlbmQtZGVzYycpITtcbiAgcHJpdmF0ZSBlbE1lZGFsR3JpZCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdtZWRhbC1ncmlkJykhO1xuICBwcml2YXRlIGVsU3VtbWFyeVN0YXRzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N1bW1hcnktc3RhdHMnKSE7XG4gIHByaXZhdGUgYnRuUGxheUFnYWluID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1wbGF5LWFnYWluJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgY29uc3RydWN0b3IoYWN0aW9uczogSHVkQWN0aW9ucykge1xuICAgIHRoaXMuYWN0aW9ucyA9IGFjdGlvbnM7XG4gICAgdGhpcy5iaW5kRXZlbnRzKCk7XG4gIH1cblxuICBwcml2YXRlIGJpbmRFdmVudHMoKTogdm9pZCB7XG4gICAgdGhpcy5idG5TdGFydC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuYWN0aW9ucy5vblN0YXJ0KCkpO1xuICAgIHRoaXMuYnRuUGxheUFnYWluLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5hY3Rpb25zLm9uUmVzdGFydCgpKTtcbiAgICB0aGlzLmJ0blJlc3RhcnQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmFjdGlvbnMub25SZXN0YXJ0KCkpO1xuICAgIHRoaXMuYnRuUGF1c2UuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmFjdGlvbnMub25Ub2dnbGVQYXVzZSgpKTtcbiAgICB0aGlzLmJ0bk11dGUuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmFjdGlvbnMub25Ub2dnbGVNdXRlKCkpO1xuXG4gICAgdGhpcy5idG5EZXBsb3lNZWRzLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5hY3Rpb25zLm9uRGVwbG95TWFudWFsKCdhbnRpbWFsYXJpYWxzJykpO1xuICAgIHRoaXMuYnRuRGVwbG95TmV0cy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuYWN0aW9ucy5vbkRlcGxveU1hbnVhbCgnYmVkbmV0cycpKTtcbiAgICB0aGlzLmJ0bkRlcGxveVZlY3Rvci5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuYWN0aW9ucy5vbkRlcGxveU1hbnVhbCgndmVjdG9yJykpO1xuICAgIHRoaXMuYnRuQ2xlYXJKYW0uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmFjdGlvbnMub25DbGVhclNlbGVjdGVkTG9namFtKCkpO1xuXG4gICAgLy8gRGVsZWdhdGVkIGNsaWNrIGhhbmRsZXIgZm9yIEFJIE92ZXJzaWdodCBRdWV1ZSBidXR0b25zXG4gICAgdGhpcy5lbFF1ZXVlTGlzdC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsIChlKSA9PiB7XG4gICAgICBjb25zdCB0YXJnZXQgPSAoZS50YXJnZXQgYXMgSFRNTEVsZW1lbnQpLmNsb3Nlc3QoJ2J1dHRvbltkYXRhLWFjdGlvbl0nKSBhcyBIVE1MQnV0dG9uRWxlbWVudCB8IG51bGw7XG4gICAgICBpZiAoIXRhcmdldCkgcmV0dXJuO1xuICAgICAgY29uc3QgcHJvcElkID0gdGFyZ2V0LmRhdGFzZXQucHJvcElkO1xuICAgICAgY29uc3QgYWN0aW9uID0gdGFyZ2V0LmRhdGFzZXQuYWN0aW9uIGFzICdhcHByb3ZlJyB8ICdhdWRpdCcgfCAnb3ZlcnJpZGUnIHwgdW5kZWZpbmVkO1xuICAgICAgaWYgKHByb3BJZCAmJiBhY3Rpb24pIHtcbiAgICAgICAgdGhpcy5hY3Rpb25zLm9uUHJvcG9zYWxBY3Rpb24ocHJvcElkLCBhY3Rpb24pO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIHNldE11dGVkU3RhdGUobXV0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLmJ0bk11dGUudGV4dENvbnRlbnQgPSBtdXRlZCA/ICdNVVRFRCcgOiAnU0ZYIE9OJztcbiAgICB0aGlzLmJ0bk11dGUuY2xhc3NMaXN0LnRvZ2dsZSgnYWN0aXZlJywgbXV0ZWQpO1xuICB9XG5cbiAgcHVibGljIHVwZGF0ZVJlY29yZHMocmVjb3JkczogU2F2ZWRSZWNvcmRzKTogdm9pZCB7XG4gICAgaWYgKHJlY29yZHMudmljdG9yaWVzID4gMCkge1xuICAgICAgY29uc3QgYmVzdFRpbWVTdHIgPVxuICAgICAgICByZWNvcmRzLmJlc3RUaW1lU2VjICE9PSBudWxsID8gYCR7TWF0aC5yb3VuZChyZWNvcmRzLmJlc3RUaW1lU2VjKX1zYCA6ICctLSc7XG4gICAgICB0aGlzLmVsVGl0bGVSZWNvcmRzLnRleHRDb250ZW50ID0gYEJlc3QgU2NvcmU6ICR7cmVjb3Jkcy5iZXN0U2NvcmV9ICBcdTIwMjIgIEZhc3Rlc3QgQ2xlYXI6ICR7YmVzdFRpbWVTdHJ9ICBcdTIwMjIgIEdvbGQgTWVkYWxzOiAke3JlY29yZHMuZ29sZE1lZGFsc1RvdGFsfWA7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuZWxUaXRsZVJlY29yZHMudGV4dENvbnRlbnQgPSAnVGlwOiBBdWRpdCBzdXNwZWN0IGxvdHMgYW5kIG92ZXJyaWRlIEFJIGNhcmUgZGVuaWFscyBmb3IgR29sZCBtZWRhbHMuJztcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgdXBkYXRlKHNpbTogR2FtZVNpbXVsYXRpb24pOiB2b2lkIHtcbiAgICBjb25zdCBzdCA9IHNpbS5zdGF0ZTtcblxuICAgIC8vIFRvcCBIVUQgbWV0cmljc1xuICAgIHRoaXMuZWxUcmFuc21pc3Npb24udGV4dENvbnRlbnQgPSBgJHtzdC5nbG9iYWxUcmFuc21pc3Npb259JWA7XG4gICAgdGhpcy5lbFRyYW5zbWlzc2lvbi5jbGFzc05hbWUgPSBgbWV0cmljLXZhbCAke1xuICAgICAgc3QuZ2xvYmFsVHJhbnNtaXNzaW9uID09PSAwID8gJ2dvb2QnIDogc3QuZ2xvYmFsVHJhbnNtaXNzaW9uID49IDQ1ID8gJ2RhbmdlcicgOiAnd2FybidcbiAgICB9YDtcbiAgICB0aGlzLmVsQmFyVHJhbnNtaXNzaW9uLnN0eWxlLndpZHRoID0gYCR7c3QuZ2xvYmFsVHJhbnNtaXNzaW9ufSVgO1xuXG4gICAgdGhpcy5lbEVxdWl0eS50ZXh0Q29udGVudCA9IGAke01hdGgucm91bmQoc3QuZXF1aXR5KX0lYDtcbiAgICB0aGlzLmVsRXF1aXR5LmNsYXNzTmFtZSA9IGBtZXRyaWMtdmFsICR7XG4gICAgICBzdC5lcXVpdHkgPj0gODUgPyAnZ29vZCcgOiBzdC5lcXVpdHkgPj0gNjUgPyAnd2FybicgOiAnZGFuZ2VyJ1xuICAgIH1gO1xuXG4gICAgdGhpcy5lbERlbmlhbHMudGV4dENvbnRlbnQgPSBgJHtzdC5hdXRvbWF0ZWREZW5pYWxzfWA7XG4gICAgdGhpcy5lbERlbmlhbHMuY2xhc3NOYW1lID0gYG1ldHJpYy12YWwgJHtzdC5hdXRvbWF0ZWREZW5pYWxzID09PSAwID8gJ2dvb2QnIDogJ2Rhbmdlcid9YDtcblxuICAgIGNvbnN0IG1pbnMgPSBNYXRoLmZsb29yKHN0LnRpbWVSZW1haW5pbmcgLyA2MCk7XG4gICAgY29uc3Qgc2VjcyA9IE1hdGguZmxvb3Ioc3QudGltZVJlbWFpbmluZyAlIDYwKTtcbiAgICB0aGlzLmVsVGltZXIudGV4dENvbnRlbnQgPSBgJHttaW5zfToke3NlY3MudG9TdHJpbmcoKS5wYWRTdGFydCgyLCAnMCcpfWA7XG4gICAgdGhpcy5lbFRpbWVyLmNsYXNzTmFtZSA9IGBtZXRyaWMtdmFsICR7c3QudGltZVJlbWFpbmluZyA8PSAzNSA/ICdkYW5nZXInIDogJyd9YDtcblxuICAgIGNvbnN0IHJpc2tJbnQgPSBNYXRoLnJvdW5kKHN0Lm91dGJyZWFrUmlzayk7XG4gICAgdGhpcy5lbFJpc2sudGV4dENvbnRlbnQgPSBgJHtyaXNrSW50fSVgO1xuICAgIHRoaXMuZWxSaXNrLmNsYXNzTmFtZSA9IGBtZXRyaWMtdmFsICR7cmlza0ludCA+PSA2NSA/ICdkYW5nZXInIDogcmlza0ludCA+PSA0MCA/ICd3YXJuJyA6ICcnfWA7XG5cbiAgICB0aGlzLmVsU2NvcmUudGV4dENvbnRlbnQgPSBgU0NPUkUgJHtzdC5zY29yZX1gO1xuICAgIHRoaXMuYnRuUGF1c2UudGV4dENvbnRlbnQgPSBzdC5wYXVzZWQgPyAnUkVTVU1FJyA6ICdQQVVTRSc7XG4gICAgdGhpcy5idG5QYXVzZS5jbGFzc0xpc3QudG9nZ2xlKCdhY3RpdmUnLCBzdC5wYXVzZWQpO1xuXG4gICAgLy8gU3VwcGxpZXNcbiAgICB0aGlzLmVsU3RvY2tNZWRzLnRleHRDb250ZW50ID0gYCR7c3Quc3RvY2tzLmFudGltYWxhcmlhbHN9YDtcbiAgICB0aGlzLmVsU3RvY2tOZXRzLnRleHRDb250ZW50ID0gYCR7c3Quc3RvY2tzLmJlZG5ldHN9YDtcbiAgICB0aGlzLmVsU3RvY2tWZWN0b3IudGV4dENvbnRlbnQgPSBgJHtzdC5zdG9ja3MudmVjdG9yfWA7XG4gICAgY29uc3QgY2FuSW50ZXJhY3QgPSBzdC5zY3JlZW4gPT09ICdwbGF5aW5nJyAmJiAhc3QucGF1c2VkO1xuICAgIHRoaXMuYnRuRGVwbG95TWVkcy5kaXNhYmxlZCA9ICFjYW5JbnRlcmFjdCB8fCBzdC5zdG9ja3MuYW50aW1hbGFyaWFscyA8PSAwO1xuICAgIHRoaXMuYnRuRGVwbG95TmV0cy5kaXNhYmxlZCA9ICFjYW5JbnRlcmFjdCB8fCBzdC5zdG9ja3MuYmVkbmV0cyA8PSAwO1xuICAgIHRoaXMuYnRuRGVwbG95VmVjdG9yLmRpc2FibGVkID0gIWNhbkludGVyYWN0IHx8IHN0LnN0b2Nrcy52ZWN0b3IgPD0gMDtcblxuICAgIC8vIFNoaXBtZW50IGJhclxuICAgIHRoaXMuZWxTaGlwRmlsbC5zdHlsZS53aWR0aCA9IGAke01hdGgucm91bmQoc3Quc2hpcG1lbnRQcm9ncmVzcyAqIDEwMCl9JWA7XG4gICAgdGhpcy5lbFNoaXBGaWxsLmNsYXNzTGlzdC50b2dnbGUoJ3BhdXNlZCcsIHN0LnNoaXBtZW50UGF1c2VkKTtcbiAgICBpZiAoc3Quc2hpcG1lbnRQYXVzZWQpIHtcbiAgICAgIHRoaXMuZWxTaGlwTGFiZWwudGV4dENvbnRlbnQgPSAnU2hpcG1lbnRzIFBhdXNlZCAoTG9namFtKSc7XG4gICAgICB0aGlzLmVsU2hpcEV0YS50ZXh0Q29udGVudCA9ICdCTE9DS0VEJztcbiAgICB9IGVsc2Uge1xuICAgICAgY29uc3QgZXRhID0gTWF0aC5tYXgoMSwgTWF0aC5jZWlsKCgxIC0gc3Quc2hpcG1lbnRQcm9ncmVzcykgKiBzdC5zaGlwbWVudEludGVydmFsKSk7XG4gICAgICB0aGlzLmVsU2hpcExhYmVsLnRleHRDb250ZW50ID0gJ05leHQgU2hpcG1lbnQnO1xuICAgICAgdGhpcy5lbFNoaXBFdGEudGV4dENvbnRlbnQgPSBgJHtldGF9c2A7XG4gICAgfVxuXG4gICAgLy8gU2VsZWN0ZWQgbm9kZSBpbmZvXG4gICAgY29uc3Qgc2VsID0gc2ltLmdldE5vZGUoc3Quc2VsZWN0ZWROb2RlSWQpO1xuICAgIHRoaXMuZWxTZWxlY3RlZE5hbWUudGV4dENvbnRlbnQgPSBgJHtzZWwubmFtZX0ke3NlbC52dWxuZXJhYmxlID8gJyAoVnVsbmVyYWJsZSBDbGluaWMpJyA6ICcnfWA7XG4gICAgdGhpcy5lbFNlbGVjdGVkTWV0YS50ZXh0Q29udGVudCA9IHNlbC5zdGFiaWxpemVkXG4gICAgICA/ICdTdGFiaWxpemVkIFx1MjAyMiBUcmFuc21pc3Npb24gYnJva2VuJ1xuICAgICAgOiBgQ2FzZXMgJHtNYXRoLnJvdW5kKHNlbC5pbmZlY3Rpb24pfSUgXHUyMDIyIFZlY3RvciAke01hdGgucm91bmQoc2VsLnZlY3RvckxvYWQpfSUgXHUyMDE0IFRhcCBzdG9jayBhYm92ZSB0byBkZXBsb3lgO1xuXG4gICAgY29uc3QgamFtbWVkUm91dGUgPSBzaW0uZ2V0TG9namFtbWVkUm91dGVGb3JOb2RlKHNlbC5pZCk7XG4gICAgdGhpcy5idG5DbGVhckphbS5jbGFzc0xpc3QudG9nZ2xlKCd2aXNpYmxlJywgQm9vbGVhbihqYW1tZWRSb3V0ZSkpO1xuXG4gICAgLy8gTWFwIFRvYXN0XG4gICAgaWYgKHN0LnRvYXN0VGltZXIgPiAwICYmIHN0LnRvYXN0TWVzc2FnZSkge1xuICAgICAgdGhpcy5lbE1hcFRvYXN0LnRleHRDb250ZW50ID0gc3QudG9hc3RNZXNzYWdlO1xuICAgICAgdGhpcy5lbE1hcFRvYXN0LmNsYXNzTmFtZSA9IGB2aXNpYmxlICR7c3QudG9hc3RUb25lID09PSAnYWxlcnQnID8gJ2FsZXJ0JyA6IHN0LnRvYXN0VG9uZSA9PT0gJ3dhcm4nID8gJ3dhcm4nIDogJyd9YDtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5lbE1hcFRvYXN0LmNsYXNzTmFtZSA9ICcnO1xuICAgIH1cblxuICAgIC8vIEFJIE92ZXJzaWdodCBRdWV1ZSAob25seSByZWJ1aWxkIEhUTUwgd2hlbiBwcm9wb3NhbCBJRHMgY2hhbmdlOyB1cGRhdGUgdGltZXJzIHNtb290aGx5IGluIHBsYWNlISlcbiAgICB0aGlzLmVsUXVldWVDb3VudC50ZXh0Q29udGVudCA9IGAke3N0LnByb3Bvc2Fscy5sZW5ndGh9IFBFTkRJTkdgO1xuICAgIGNvbnN0IHNpZyA9IHN0LnByb3Bvc2Fscy5tYXAoKHApID0+IHAuaWQpLmpvaW4oJ3wnKTtcbiAgICBpZiAoc2lnICE9PSB0aGlzLmxhc3RRdWV1ZVNpZ25hdHVyZSkge1xuICAgICAgdGhpcy5sYXN0UXVldWVTaWduYXR1cmUgPSBzaWc7XG4gICAgICB0aGlzLnJlbmRlclF1ZXVlQ2FyZHMoc3QucHJvcG9zYWxzKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy51cGRhdGVRdWV1ZVRpbWVycyhzdC5wcm9wb3NhbHMpO1xuICAgIH1cblxuICAgIC8vIE92ZXJsYXlzXG4gICAgaWYgKHN0LnNjcmVlbiAhPT0gdGhpcy5sYXN0U2NyZWVuKSB7XG4gICAgICB0aGlzLmxhc3RTY3JlZW4gPSBzdC5zY3JlZW47XG4gICAgICBkb2N1bWVudC5ib2R5LmNsYXNzTGlzdC50b2dnbGUoJ3NjcmVlbi10aXRsZScsIHN0LnNjcmVlbiA9PT0gJ3RpdGxlJyk7XG4gICAgICB3aW5kb3cuZGlzcGF0Y2hFdmVudChuZXcgRXZlbnQoJ3Jlc2l6ZScpKTtcbiAgICAgIHRoaXMuZWxUaXRsZU92ZXJsYXkuY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgc3Quc2NyZWVuICE9PSAndGl0bGUnKTtcbiAgICAgIGNvbnN0IGlzRW5kID0gc3Quc2NyZWVuID09PSAndmljdG9yeScgfHwgc3Quc2NyZWVuID09PSAnZ2FtZW92ZXInO1xuICAgICAgdGhpcy5lbEVuZE92ZXJsYXkuY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgIWlzRW5kKTtcbiAgICAgIGlmIChpc0VuZCkge1xuICAgICAgICB0aGlzLnJlbmRlckVuZE1vZGFsKHN0KTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHJlbmRlclF1ZXVlQ2FyZHMocHJvcG9zYWxzOiBBSVByb3Bvc2FsW10pOiB2b2lkIHtcbiAgICBpZiAocHJvcG9zYWxzLmxlbmd0aCA9PT0gMCkge1xuICAgICAgdGhpcy5lbFF1ZXVlTGlzdC5pbm5lckhUTUwgPVxuICAgICAgICAnPGRpdiBjbGFzcz1cInF1ZXVlLWVtcHR5XCI+QUkgQWxsb2NhdGlvbiBTeXN0ZW0gc2Nhbm5pbmcgbm9kZXMuLi48YnI+TmV4dCBwcm9wb3NhbCBpbmNvbWluZyBzaG9ydGx5LiBEZXBsb3kgc3RvY2sgbWFudWFsbHkgb24gYW55IG1hcCBub2RlIGFueXRpbWUuPC9kaXY+JztcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICB0aGlzLmVsUXVldWVMaXN0LmlubmVySFRNTCA9IHByb3Bvc2Fsc1xuICAgICAgLm1hcCgocCkgPT4ge1xuICAgICAgICBjb25zdCBjYXJkQ2xhc3MgPVxuICAgICAgICAgIHAua2luZCA9PT0gJ2RlbmlhbCdcbiAgICAgICAgICAgID8gJ3Byb3Bvc2FsLWNhcmQgZGVuaWFsJ1xuICAgICAgICAgICAgOiBwLmNvcnJ1cHRlZFxuICAgICAgICAgICAgICA/ICdwcm9wb3NhbC1jYXJkIHN1c3BlY3QnXG4gICAgICAgICAgICAgIDogJ3Byb3Bvc2FsLWNhcmQnO1xuICAgICAgICBjb25zdCBiYWRnZVRleHQgPVxuICAgICAgICAgIHAua2luZCA9PT0gJ2RlbmlhbCdcbiAgICAgICAgICAgID8gJ0FJIENBUkUgREVOSUFMJ1xuICAgICAgICAgICAgOiBwLmNvcnJ1cHRlZFxuICAgICAgICAgICAgICA/ICdTVVNQRUNUIEJBVENIJ1xuICAgICAgICAgICAgICA6ICdBSSBESVNQQVRDSCc7XG4gICAgICAgIGNvbnN0IHBjdCA9IE1hdGgubWF4KDAsIE1hdGgubWluKDEwMCwgKHAudGltZUxlZnQgLyBwLm1heFRpbWUpICogMTAwKSk7XG4gICAgICAgIGNvbnN0IGFwcHJvdmVMYWJlbCA9IHAua2luZCA9PT0gJ2RlbmlhbCcgPyAnQWxsb3cnIDogJ0FwcHJvdmUnO1xuICAgICAgICBjb25zdCBvdmVycmlkZUxhYmVsID0gJ092ZXJyaWRlJztcblxuICAgICAgICByZXR1cm4gYFxuICAgICAgICAgIDxkaXYgY2xhc3M9XCIke2NhcmRDbGFzc31cIiBkYXRhLWNhcmQtaWQ9XCIke3AuaWR9XCI+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwicHJvcC1oZWFkXCI+XG4gICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwicHJvcC1iYWRnZVwiPiR7YmFkZ2VUZXh0fTwvc3Bhbj5cbiAgICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJwcm9wLXRpbWVyXCIgZGF0YS10aW1lci1pZD1cIiR7cC5pZH1cIj4ke01hdGguY2VpbChwLnRpbWVMZWZ0KX1zPC9zcGFuPlxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwicHJvcC10ZXh0XCI+JHtwLmhlYWRsaW5lfTwvZGl2PlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cInByb3AtbWV0YVwiPiR7cC5yYXRpb25hbGV9PGJyPjxzdHJvbmc+JHtwLmJhdGNoQ29kZX06PC9zdHJvbmc+ICR7cC5mbGFnVGV4dH08L2Rpdj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJwcm9wLXRpbWVyLWJhclwiPlxuICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwicHJvcC10aW1lci1maWxsXCIgZGF0YS1iYXItaWQ9XCIke3AuaWR9XCIgc3R5bGU9XCJ3aWR0aDoke3BjdH0lXCI+PC9kaXY+XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJwcm9wLWFjdGlvbnNcIj5cbiAgICAgICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cInByb3AtYnRuIGJ0bi1hcHByb3ZlXCIgdHlwZT1cImJ1dHRvblwiIGRhdGEtcHJvcC1pZD1cIiR7cC5pZH1cIiBkYXRhLWFjdGlvbj1cImFwcHJvdmVcIj4ke2FwcHJvdmVMYWJlbH08L2J1dHRvbj5cbiAgICAgICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cInByb3AtYnRuIGJ0bi1hdWRpdFwiIHR5cGU9XCJidXR0b25cIiBkYXRhLXByb3AtaWQ9XCIke3AuaWR9XCIgZGF0YS1hY3Rpb249XCJhdWRpdFwiPkF1ZGl0PC9idXR0b24+XG4gICAgICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJwcm9wLWJ0biBidG4tb3ZlcnJpZGVcIiB0eXBlPVwiYnV0dG9uXCIgZGF0YS1wcm9wLWlkPVwiJHtwLmlkfVwiIGRhdGEtYWN0aW9uPVwib3ZlcnJpZGVcIj4ke292ZXJyaWRlTGFiZWx9PC9idXR0b24+XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgYDtcbiAgICAgIH0pXG4gICAgICAuam9pbignJyk7XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZVF1ZXVlVGltZXJzKHByb3Bvc2FsczogQUlQcm9wb3NhbFtdKTogdm9pZCB7XG4gICAgZm9yIChjb25zdCBwIG9mIHByb3Bvc2Fscykge1xuICAgICAgY29uc3QgdEVsID0gdGhpcy5lbFF1ZXVlTGlzdC5xdWVyeVNlbGVjdG9yKGBbZGF0YS10aW1lci1pZD1cIiR7cC5pZH1cIl1gKTtcbiAgICAgIGlmICh0RWwpIHRFbC50ZXh0Q29udGVudCA9IGAke01hdGguY2VpbChwLnRpbWVMZWZ0KX1zYDtcbiAgICAgIGNvbnN0IGJFbCA9IHRoaXMuZWxRdWV1ZUxpc3QucXVlcnlTZWxlY3RvcihgW2RhdGEtYmFyLWlkPVwiJHtwLmlkfVwiXWApIGFzIEhUTUxFbGVtZW50IHwgbnVsbDtcbiAgICAgIGlmIChiRWwpIHtcbiAgICAgICAgY29uc3QgcGN0ID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oMTAwLCAocC50aW1lTGVmdCAvIHAubWF4VGltZSkgKiAxMDApKTtcbiAgICAgICAgYkVsLnN0eWxlLndpZHRoID0gYCR7cGN0fSVgO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgdGllckNsYXNzKHRpZXI6IE1lZGFsVGllcik6IHN0cmluZyB7XG4gICAgcmV0dXJuIGB0aWVyLSR7dGllci50b0xvd2VyQ2FzZSgpfWA7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlckVuZE1vZGFsKHN0OiBTaW11bGF0aW9uU3RhdGUpOiB2b2lkIHtcbiAgICBjb25zdCB3b24gPSBzdC5zY3JlZW4gPT09ICd2aWN0b3J5JztcbiAgICB0aGlzLmVsRW5kS2lja2VyLnRleHRDb250ZW50ID0gd29uID8gJ09wZXJhdGlvbiBDb21wbGV0ZSBcdTIwMjIgQ3ljbGUgQnJva2VuJyA6ICdDcmlzaXMgVGhyZXNob2xkIEV4Y2VlZGVkJztcbiAgICB0aGlzLmVsRW5kVGl0bGUudGV4dENvbnRlbnQgPSB3b24gPyAnVHJhbnNtaXNzaW9uIEVsaW1pbmF0ZWQnIDogJ091dGJyZWFrIFVuY29udGFpbmVkJztcbiAgICB0aGlzLmVsRW5kRGVzYy50ZXh0Q29udGVudCA9IHN0LmVuZFJlYXNvbjtcblxuICAgIHRoaXMuZWxNZWRhbEdyaWQuaW5uZXJIVE1MID0gYFxuICAgICAgPGRpdiBjbGFzcz1cIm1lZGFsLWNhcmRcIj5cbiAgICAgICAgPGRpdiBjbGFzcz1cIm1lZGFsLXRpZXIgJHt0aGlzLnRpZXJDbGFzcyhzdC5tZWRhbHMuc3BlZWQpfVwiPiR7c3QubWVkYWxzLnNwZWVkfTwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwibWVkYWwtbGFiZWxcIj5TcGVlZDwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwibWVkYWwtZGV0YWlsXCI+JHtNYXRoLnJvdW5kKHN0LmVsYXBzZWQpfXMgZWxhcHNlZDwvZGl2PlxuICAgICAgPC9kaXY+XG4gICAgICA8ZGl2IGNsYXNzPVwibWVkYWwtY2FyZFwiPlxuICAgICAgICA8ZGl2IGNsYXNzPVwibWVkYWwtdGllciAke3RoaXMudGllckNsYXNzKHN0Lm1lZGFscy5lcXVpdHkpfVwiPiR7c3QubWVkYWxzLmVxdWl0eX08L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cIm1lZGFsLWxhYmVsXCI+RXF1aXR5PC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJtZWRhbC1kZXRhaWxcIj4ke01hdGgucm91bmQoc3QuZXF1aXR5KX0lIHNjb3JlPC9kaXY+XG4gICAgICA8L2Rpdj5cbiAgICAgIDxkaXYgY2xhc3M9XCJtZWRhbC1jYXJkXCI+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJtZWRhbC10aWVyICR7dGhpcy50aWVyQ2xhc3Moc3QubWVkYWxzLnplcm9EZW5pYWxzKX1cIj4ke3N0Lm1lZGFscy56ZXJvRGVuaWFsc308L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cIm1lZGFsLWxhYmVsXCI+MCBBdXRvLURlbmlhbHM8L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cIm1lZGFsLWRldGFpbFwiPiR7c3QuYXV0b21hdGVkRGVuaWFsc30gYWxsb3dlZDwvZGl2PlxuICAgICAgPC9kaXY+XG4gICAgYDtcblxuICAgIHRoaXMuZWxTdW1tYXJ5U3RhdHMuaW5uZXJIVE1MID0gYFxuICAgICAgPHNwYW4+RmluYWwgU2NvcmU6IDxzdHJvbmc+JHtzdC5zY29yZX08L3N0cm9uZz48L3NwYW4+XG4gICAgICA8c3Bhbj5CYWQgQmF0Y2hlcyBDYXVnaHQ6IDxzdHJvbmc+JHtzdC5jb3JydXB0ZWRDYXVnaHR9PC9zdHJvbmc+PC9zcGFuPlxuICAgICAgPHNwYW4+RGVuaWFscyBPdmVycmlkZGVuOiA8c3Ryb25nPiR7c3QuZGVuaWFsc092ZXJyaWRkZW59PC9zdHJvbmc+PC9zcGFuPlxuICAgICAgPHNwYW4+TG9namFtcyBDbGVhcmVkOiA8c3Ryb25nPiR7c3QubG9namFtc0NsZWFyZWR9PC9zdHJvbmc+PC9zcGFuPlxuICAgIGA7XG4gIH1cbn1cbiIsICJpbXBvcnQgeyBOb2RlQ29uZmlnLCBOb2RlSWQsIFJlc291cmNlVHlwZSB9IGZyb20gJy4vdHlwZXMnO1xuXG5leHBvcnQgY29uc3QgQ1JJU0lTX0RVUkFUSU9OX1NFQyA9IDIxMDsgLy8gMzozMCBjcmlzaXMgdGltZWxpbmVcbmV4cG9ydCBjb25zdCBTSElQTUVOVF9JTlRFUlZBTF9TRUMgPSAxMy41O1xuZXhwb3J0IGNvbnN0IEFJX1BST1BPU0FMX0lOVEVSVkFMX1NFQyA9IDguMjtcbmV4cG9ydCBjb25zdCBMT0dKQU1fSU5URVJWQUxfU0VDID0gMjM7XG5leHBvcnQgY29uc3QgTUFYX1BST1BPU0FMUyA9IDM7XG5cbmV4cG9ydCBjb25zdCBOT0RFX0NPTkZJR1M6IE5vZGVDb25maWdbXSA9IFtcbiAge1xuICAgIGlkOiAnaGlnaGxhbmQnLFxuICAgIG5hbWU6ICdIaWdobGFuZCBDbGluaWMnLFxuICAgIHNob3J0TmFtZTogJ0hpZ2hsYW5kJyxcbiAgICBueDogMC4xOSxcbiAgICBueTogMC4yNSxcbiAgICB2dWxuZXJhYmxlOiBmYWxzZSxcbiAgICBpbml0aWFsSW5mZWN0aW9uOiAzMixcbiAgICBpbml0aWFsVmVjdG9yOiA0MCxcbiAgICBodW1hbkN5Y2xlRHVyYXRpb246IDE4LFxuICAgIHZlY3RvckN5Y2xlRHVyYXRpb246IDE1LFxuICAgIGluaXRpYWxIdW1hblBoYXNlOiAwLjE4LFxuICAgIGluaXRpYWxWZWN0b3JQaGFzZTogMC40NSxcbiAgfSxcbiAge1xuICAgIGlkOiAncml2ZXJiZWQnLFxuICAgIG5hbWU6ICdSaXZlcmJlZCBWaWxsYWdlJyxcbiAgICBzaG9ydE5hbWU6ICdSaXZlcmJlZCcsXG4gICAgbng6IDAuNDgsXG4gICAgbnk6IDAuNDUsXG4gICAgdnVsbmVyYWJsZTogdHJ1ZSxcbiAgICBpbml0aWFsSW5mZWN0aW9uOiA1NCxcbiAgICBpbml0aWFsVmVjdG9yOiA2NCxcbiAgICBodW1hbkN5Y2xlRHVyYXRpb246IDE2LFxuICAgIHZlY3RvckN5Y2xlRHVyYXRpb246IDEzLjUsXG4gICAgaW5pdGlhbEh1bWFuUGhhc2U6IDAuNTIsXG4gICAgaW5pdGlhbFZlY3RvclBoYXNlOiAwLjIyLFxuICB9LFxuICB7XG4gICAgaWQ6ICdtYXJzaGxhbmQnLFxuICAgIG5hbWU6ICdNYXJzaGxhbmQgQ2FtcCcsXG4gICAgc2hvcnROYW1lOiAnTWFyc2hsYW5kJyxcbiAgICBueDogMC4yNCxcbiAgICBueTogMC43NyxcbiAgICB2dWxuZXJhYmxlOiB0cnVlLFxuICAgIGluaXRpYWxJbmZlY3Rpb246IDQ4LFxuICAgIGluaXRpYWxWZWN0b3I6IDU4LFxuICAgIGh1bWFuQ3ljbGVEdXJhdGlvbjogMTcsXG4gICAgdmVjdG9yQ3ljbGVEdXJhdGlvbjogMTQsXG4gICAgaW5pdGlhbEh1bWFuUGhhc2U6IDAuMzQsXG4gICAgaW5pdGlhbFZlY3RvclBoYXNlOiAwLjY4LFxuICB9LFxuICB7XG4gICAgaWQ6ICdtYW5ncm92ZScsXG4gICAgbmFtZTogJ01hbmdyb3ZlIE91dHBvc3QnLFxuICAgIHNob3J0TmFtZTogJ01hbmdyb3ZlJyxcbiAgICBueDogMC43MixcbiAgICBueTogMC42OCxcbiAgICB2dWxuZXJhYmxlOiBmYWxzZSxcbiAgICBpbml0aWFsSW5mZWN0aW9uOiA0NCxcbiAgICBpbml0aWFsVmVjdG9yOiA2NixcbiAgICBodW1hbkN5Y2xlRHVyYXRpb246IDE2LjUsXG4gICAgdmVjdG9yQ3ljbGVEdXJhdGlvbjogMTMsXG4gICAgaW5pdGlhbEh1bWFuUGhhc2U6IDAuNjUsXG4gICAgaW5pdGlhbFZlY3RvclBoYXNlOiAwLjEyLFxuICB9LFxuICB7XG4gICAgaWQ6ICdjb2FzdGFsJyxcbiAgICBuYW1lOiAnQ29hc3RhbCBTZXR0bGVtZW50JyxcbiAgICBzaG9ydE5hbWU6ICdDb2FzdGFsJyxcbiAgICBueDogMC43NSxcbiAgICBueTogMC4yNyxcbiAgICB2dWxuZXJhYmxlOiBmYWxzZSxcbiAgICBpbml0aWFsSW5mZWN0aW9uOiAyOCxcbiAgICBpbml0aWFsVmVjdG9yOiAzOCxcbiAgICBodW1hbkN5Y2xlRHVyYXRpb246IDE5LFxuICAgIHZlY3RvckN5Y2xlRHVyYXRpb246IDE1LjUsXG4gICAgaW5pdGlhbEh1bWFuUGhhc2U6IDAuMSxcbiAgICBpbml0aWFsVmVjdG9yUGhhc2U6IDAuNTUsXG4gIH0sXG5dO1xuXG5leHBvcnQgY29uc3QgUk9VVEVfQ09ORklHUzogQXJyYXk8eyBpZDogc3RyaW5nOyBmcm9tOiBOb2RlSWQ7IHRvOiBOb2RlSWQ7IGxhYmVsOiBzdHJpbmcgfT4gPSBbXG4gIHsgaWQ6ICdjb2FzdGFsLWhpZ2hsYW5kJywgZnJvbTogJ2NvYXN0YWwnLCB0bzogJ2hpZ2hsYW5kJywgbGFiZWw6ICdOb3J0aGVybiBSaWRnZSBSb2FkJyB9LFxuICB7IGlkOiAnY29hc3RhbC1yaXZlcmJlZCcsIGZyb206ICdjb2FzdGFsJywgdG86ICdyaXZlcmJlZCcsIGxhYmVsOiAnVXBwZXIgRXN0dWFyeSBCYXJnZScgfSxcbiAgeyBpZDogJ2NvYXN0YWwtbWFuZ3JvdmUnLCBmcm9tOiAnY29hc3RhbCcsIHRvOiAnbWFuZ3JvdmUnLCBsYWJlbDogJ0NvYXN0YWwgRmVycnknIH0sXG4gIHsgaWQ6ICdoaWdobGFuZC1yaXZlcmJlZCcsIGZyb206ICdoaWdobGFuZCcsIHRvOiAncml2ZXJiZWQnLCBsYWJlbDogJ1ZhbGxleSBDbGluaWMgVHJhY2snIH0sXG4gIHsgaWQ6ICdoaWdobGFuZC1tYXJzaGxhbmQnLCBmcm9tOiAnaGlnaGxhbmQnLCB0bzogJ21hcnNobGFuZCcsIGxhYmVsOiAnRm9vdGhpbGwgVHJhaWwnIH0sXG4gIHsgaWQ6ICdyaXZlcmJlZC1tYXJzaGxhbmQnLCBmcm9tOiAncml2ZXJiZWQnLCB0bzogJ21hcnNobGFuZCcsIGxhYmVsOiAnRmxvb2RwbGFpbiBDYXVzZXdheScgfSxcbiAgeyBpZDogJ3JpdmVyYmVkLW1hbmdyb3ZlJywgZnJvbTogJ3JpdmVyYmVkJywgdG86ICdtYW5ncm92ZScsIGxhYmVsOiAnRGVsdGEgQ2hhbm5lbCcgfSxcbl07XG5cbmV4cG9ydCBjb25zdCBSRVNPVVJDRV9NRVRBOiBSZWNvcmQ8XG4gIFJlc291cmNlVHlwZSxcbiAgeyBsYWJlbDogc3RyaW5nOyBzaG9ydExhYmVsOiBzdHJpbmc7IGNvbG9yOiBzdHJpbmc7IGVmZmVjdERlc2M6IHN0cmluZyB9XG4+ID0ge1xuICBhbnRpbWFsYXJpYWxzOiB7XG4gICAgbGFiZWw6ICdBbnRpbWFsYXJpYWxzJyxcbiAgICBzaG9ydExhYmVsOiAnTWVkcycsXG4gICAgY29sb3I6ICcjMzhiZGY4JyxcbiAgICBlZmZlY3REZXNjOiAnRGlzcnVwdHMgbGl2ZXIvUkJDIGN5Y2xlICYgY3V0cyBpbmZlY3Rpb24nLFxuICB9LFxuICBiZWRuZXRzOiB7XG4gICAgbGFiZWw6ICdCZWQgTmV0cycsXG4gICAgc2hvcnRMYWJlbDogJ0JlZCBOZXRzJyxcbiAgICBjb2xvcjogJyMyZGQ0YmYnLFxuICAgIGVmZmVjdERlc2M6ICdCbG9ja3MgYml0aW5nIHRyYW5zZmVyICYgcHJvdGVjdHMgY2xpbmljJyxcbiAgfSxcbiAgdmVjdG9yOiB7XG4gICAgbGFiZWw6ICdWZWN0b3IgQ29udHJvbCcsXG4gICAgc2hvcnRMYWJlbDogJ1NwcmF5JyxcbiAgICBjb2xvcjogJyNhM2U2MzUnLFxuICAgIGVmZmVjdERlc2M6ICdTbGFzaGVzIEFub3BoZWxlcyBicmVlZGluZyAmIG91dGVyIHJpbmcnLFxuICB9LFxufTtcblxuZXhwb3J0IGNvbnN0IENPUlJVUFRFRF9DTFVFUzogc3RyaW5nW10gPSBbXG4gICdDb2xkLWNoYWluIGRyaWZ0ICs5LjRcdTAwQjBDIFx1MjAyMiBWZXJpZnkgbG90JyxcbiAgJ1N1Yi1wb3RlbnQgYXNzYXkgZmxhZyBcdTIwMjIgU2VhbCBtaXNtYXRjaCcsXG4gICdVbnZlcmlmaWVkIGJyb2tlciBtYW5pZmVzdCBcdTIwMjIgSW5zcGVjdCBsb3QnLFxuICAnVGhlcm1hbCBzZW5zb3IgZ2FwIDZoIFx1MjAyMiBBdWRpdCBhZHZpc2VkJyxcbl07XG5cbmV4cG9ydCBjb25zdCBDTEVBTl9CQVRDSF9OT1RFUzogc3RyaW5nW10gPSBbXG4gICdDb2xkLWNoYWluIDQuMVx1MDBCMEMgbm9taW5hbCBcdTIwMjIgV0hPLVBRIGxvdCcsXG4gICdTZWFsIGludGFjdCBcdTIwMjIgTGFiIGFzc2F5IDk5LjIlIHZlcmlmaWVkJyxcbiAgJ0RpcmVjdCBkZXBvdCBtYW5pZmVzdCBcdTIwMjIgQ29sZC1jaGFpbiBPSycsXG5dO1xuXG5leHBvcnQgY29uc3QgREVOSUFMX1JBVElPTkFMRVM6IHN0cmluZ1tdID0gW1xuICAnQUkgY29zdC1lZmZpY2llbmN5IGZpbHRlciBmbGFnZ2VkIGxvdyBzdG9jayBwcmlvcml0eScsXG4gICdBdXRvbWF0ZWQgdHJpYWdlIGRlcHJpb3JpdGl6ZWQgcmVtb3RlIHZ1bG5lcmFibGUgY2FtcCcsXG4gICdQcmVkaWN0aXZlIG1vZGVsIHJlY29tbWVuZGVkIHdpdGhob2xkaW5nIHNjYXJjZSBkb3NlcycsXG5dO1xuIiwgImltcG9ydCB7IFJFU09VUkNFX01FVEEgfSBmcm9tICcuL2NvbmZpZyc7XG5pbXBvcnQgeyBOb2RlSWQsIFJvdXRlRWRnZSwgU2ltdWxhdGlvblN0YXRlLCBUcm9waWNhbE5vZGUgfSBmcm9tICcuL3R5cGVzJztcblxuZXhwb3J0IGludGVyZmFjZSBIaXRSZXN1bHQge1xuICB0eXBlOiAnbm9kZScgfCAnbG9namFtJyB8ICdub25lJztcbiAgaWQ/OiBzdHJpbmc7XG59XG5cbmV4cG9ydCBjbGFzcyBNYXBSZW5kZXJlciB7XG4gIHByaXZhdGUgY2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudDtcbiAgcHJpdmF0ZSBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRDtcbiAgcHJpdmF0ZSBiZ0ltZzogSFRNTEltYWdlRWxlbWVudCB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIHdpZHRoID0gNjQwO1xuICBwcml2YXRlIGhlaWdodCA9IDQ4MDtcbiAgcHJpdmF0ZSBkcHIgPSAxO1xuICBwcml2YXRlIHRpbWUgPSAwO1xuXG4gIGNvbnN0cnVjdG9yKGNhbnZhczogSFRNTENhbnZhc0VsZW1lbnQpIHtcbiAgICB0aGlzLmNhbnZhcyA9IGNhbnZhcztcbiAgICBjb25zdCBjdHggPSBjYW52YXMuZ2V0Q29udGV4dCgnMmQnKTtcbiAgICBpZiAoIWN0eCkgdGhyb3cgbmV3IEVycm9yKCdDb3VsZCBub3QgYWNxdWlyZSAyRCBjYW52YXMgY29udGV4dCcpO1xuICAgIHRoaXMuY3R4ID0gY3R4O1xuICB9XG5cbiAgcHVibGljIHNldEJhY2tncm91bmRJbWFnZShpbWc6IEhUTUxJbWFnZUVsZW1lbnQpOiB2b2lkIHtcbiAgICB0aGlzLmJnSW1nID0gaW1nO1xuICB9XG5cbiAgcHVibGljIHJlc2l6ZSgpOiB2b2lkIHtcbiAgICBjb25zdCByZWN0ID0gdGhpcy5jYW52YXMucGFyZW50RWxlbWVudD8uZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XG4gICAgaWYgKCFyZWN0IHx8IHJlY3Qud2lkdGggPD0gMCB8fCByZWN0LmhlaWdodCA8PSAwKSByZXR1cm47XG4gICAgdGhpcy5kcHIgPSBNYXRoLm1pbih3aW5kb3cuZGV2aWNlUGl4ZWxSYXRpbyB8fCAxLCAyKTtcbiAgICB0aGlzLndpZHRoID0gTWF0aC5yb3VuZChyZWN0LndpZHRoKTtcbiAgICB0aGlzLmhlaWdodCA9IE1hdGgucm91bmQocmVjdC5oZWlnaHQpO1xuICAgIHRoaXMuY2FudmFzLndpZHRoID0gTWF0aC5yb3VuZCh0aGlzLndpZHRoICogdGhpcy5kcHIpO1xuICAgIHRoaXMuY2FudmFzLmhlaWdodCA9IE1hdGgucm91bmQodGhpcy5oZWlnaHQgKiB0aGlzLmRwcik7XG4gIH1cblxuICBwcml2YXRlIHRvUHgobng6IG51bWJlciwgbnk6IG51bWJlcik6IHsgeDogbnVtYmVyOyB5OiBudW1iZXIgfSB7XG4gICAgY29uc3QgcGFkWCA9IE1hdGgubWF4KDQ0LCB0aGlzLndpZHRoICogMC4wOCk7XG4gICAgY29uc3QgcGFkWSA9IE1hdGgubWF4KDQ2LCB0aGlzLmhlaWdodCAqIDAuMTEpO1xuICAgIGNvbnN0IHVzYWJsZVcgPSBNYXRoLm1heCgxMDAsIHRoaXMud2lkdGggLSBwYWRYICogMik7XG4gICAgY29uc3QgdXNhYmxlSCA9IE1hdGgubWF4KDEwMCwgdGhpcy5oZWlnaHQgLSBwYWRZICogMiAtIDI2KTsgLy8gbGVhdmUgcm9vbSBhdCBib3R0b20gZm9yIGNvbXBhY3QgbGVnZW5kXG4gICAgcmV0dXJuIHtcbiAgICAgIHg6IHBhZFggKyBueCAqIHVzYWJsZVcsXG4gICAgICB5OiBwYWRZICsgbnkgKiB1c2FibGVILFxuICAgIH07XG4gIH1cblxuICBwdWJsaWMgaGl0VGVzdChjbGllbnRYOiBudW1iZXIsIGNsaWVudFk6IG51bWJlciwgc3RhdGU6IFNpbXVsYXRpb25TdGF0ZSk6IEhpdFJlc3VsdCB7XG4gICAgY29uc3QgcmVjdCA9IHRoaXMuY2FudmFzLmdldEJvdW5kaW5nQ2xpZW50UmVjdCgpO1xuICAgIGNvbnN0IHggPSBjbGllbnRYIC0gcmVjdC5sZWZ0O1xuICAgIGNvbnN0IHkgPSBjbGllbnRZIC0gcmVjdC50b3A7XG5cbiAgICAvLyBQcmlvcml0aXplIGNsaWNrYWJsZSBsb2dqYW0gYmFycmljYWRlcyBmaXJzdFxuICAgIGZvciAoY29uc3Qgcm91dGUgb2Ygc3RhdGUucm91dGVzKSB7XG4gICAgICBpZiAoIXJvdXRlLmxvZ2phbW1lZCkgY29udGludWU7XG4gICAgICBjb25zdCBtaWQgPSB0aGlzLmdldFJvdXRlTWlkcG9pbnQocm91dGUsIHN0YXRlKTtcbiAgICAgIGNvbnN0IGRpc3QgPSBNYXRoLmh5cG90KHggLSBtaWQueCwgeSAtIG1pZC55KTtcbiAgICAgIGlmIChkaXN0IDw9IDMwKSB7XG4gICAgICAgIHJldHVybiB7IHR5cGU6ICdsb2dqYW0nLCBpZDogcm91dGUuaWQgfTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBDaGVjayBub2Rlc1xuICAgIGNvbnN0IG5vZGVSYWRpdXMgPSBNYXRoLm1heCgzMCwgTWF0aC5taW4oNDQsIE1hdGgubWluKHRoaXMud2lkdGgsIHRoaXMuaGVpZ2h0KSAqIDAuMDcyKSk7XG4gICAgZm9yIChjb25zdCBub2RlIG9mIHN0YXRlLm5vZGVzKSB7XG4gICAgICBjb25zdCBwID0gdGhpcy50b1B4KG5vZGUubngsIG5vZGUubnkpO1xuICAgICAgaWYgKE1hdGguaHlwb3QoeCAtIHAueCwgeSAtIHAueSkgPD0gbm9kZVJhZGl1cyArIDEwKSB7XG4gICAgICAgIHJldHVybiB7IHR5cGU6ICdub2RlJywgaWQ6IG5vZGUuaWQgfTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICByZXR1cm4geyB0eXBlOiAnbm9uZScgfTtcbiAgfVxuXG4gIHByaXZhdGUgZ2V0Um91dGVNaWRwb2ludChyb3V0ZTogUm91dGVFZGdlLCBzdGF0ZTogU2ltdWxhdGlvblN0YXRlKTogeyB4OiBudW1iZXI7IHk6IG51bWJlciB9IHtcbiAgICBjb25zdCBmcm9tID0gc3RhdGUubm9kZXMuZmluZCgobikgPT4gbi5pZCA9PT0gcm91dGUuZnJvbSkhO1xuICAgIGNvbnN0IHRvID0gc3RhdGUubm9kZXMuZmluZCgobikgPT4gbi5pZCA9PT0gcm91dGUudG8pITtcbiAgICBjb25zdCBhID0gdGhpcy50b1B4KGZyb20ubngsIGZyb20ubnkpO1xuICAgIGNvbnN0IGIgPSB0aGlzLnRvUHgodG8ubngsIHRvLm55KTtcbiAgICByZXR1cm4geyB4OiAoYS54ICsgYi54KSAqIDAuNSwgeTogKGEueSArIGIueSkgKiAwLjUgfTtcbiAgfVxuXG4gIHB1YmxpYyByZW5kZXIoc3RhdGU6IFNpbXVsYXRpb25TdGF0ZSwgZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMudGltZSArPSBkdDtcbiAgICBjb25zdCBjdHggPSB0aGlzLmN0eDtcbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC5zY2FsZSh0aGlzLmRwciwgdGhpcy5kcHIpO1xuXG4gICAgdGhpcy5kcmF3QmFja2Ryb3AoY3R4KTtcbiAgICB0aGlzLmRyYXdSb3V0ZXMoY3R4LCBzdGF0ZSk7XG4gICAgdGhpcy5kcmF3U3VwcGx5UGFja2V0cyhjdHgsIHN0YXRlKTtcbiAgICB0aGlzLmRyYXdOb2RlcyhjdHgsIHN0YXRlKTtcbiAgICB0aGlzLmRyYXdGbG9hdGluZ1RleHRzKGN0eCwgc3RhdGUpO1xuICAgIHRoaXMuZHJhd0N5Y2xlTGVnZW5kKGN0eCwgc3RhdGUpO1xuXG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd0JhY2tkcm9wKGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJEKTogdm9pZCB7XG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjMDcxNzFiJztcbiAgICBjdHguZmlsbFJlY3QoMCwgMCwgdGhpcy53aWR0aCwgdGhpcy5oZWlnaHQpO1xuXG4gICAgaWYgKHRoaXMuYmdJbWcgJiYgdGhpcy5iZ0ltZy5jb21wbGV0ZSAmJiB0aGlzLmJnSW1nLm5hdHVyYWxXaWR0aCA+IDApIHtcbiAgICAgIGNvbnN0IGl3ID0gdGhpcy5iZ0ltZy5uYXR1cmFsV2lkdGg7XG4gICAgICBjb25zdCBpaCA9IHRoaXMuYmdJbWcubmF0dXJhbEhlaWdodDtcbiAgICAgIGNvbnN0IHNjYWxlID0gTWF0aC5tYXgodGhpcy53aWR0aCAvIGl3LCB0aGlzLmhlaWdodCAvIGloKTtcbiAgICAgIGNvbnN0IGR3ID0gaXcgKiBzY2FsZTtcbiAgICAgIGNvbnN0IGRoID0gaWggKiBzY2FsZTtcbiAgICAgIGNvbnN0IGR4ID0gKHRoaXMud2lkdGggLSBkdykgKiAwLjU7XG4gICAgICBjb25zdCBkeSA9ICh0aGlzLmhlaWdodCAtIGRoKSAqIDAuNTtcbiAgICAgIGN0eC5zYXZlKCk7XG4gICAgICBjdHguZ2xvYmFsQWxwaGEgPSAwLjcyO1xuICAgICAgY3R4LmRyYXdJbWFnZSh0aGlzLmJnSW1nLCBkeCwgZHksIGR3LCBkaCk7XG4gICAgICBjdHgucmVzdG9yZSgpO1xuICAgIH1cblxuICAgIC8vIFN1YnRsZSBkYXJrIHRhY3RpY2FsIHZpZ25ldHRlIHNvIGJyaWdodCBkdWFsIGN5Y2xlIHJpbmdzIHBvcCBjbGVhbmx5XG4gICAgY29uc3QgZ3JhZCA9IGN0eC5jcmVhdGVSYWRpYWxHcmFkaWVudChcbiAgICAgIHRoaXMud2lkdGggKiAwLjUsXG4gICAgICB0aGlzLmhlaWdodCAqIDAuNDgsXG4gICAgICBNYXRoLm1pbih0aGlzLndpZHRoLCB0aGlzLmhlaWdodCkgKiAwLjE4LFxuICAgICAgdGhpcy53aWR0aCAqIDAuNSxcbiAgICAgIHRoaXMuaGVpZ2h0ICogMC41LFxuICAgICAgTWF0aC5tYXgodGhpcy53aWR0aCwgdGhpcy5oZWlnaHQpICogMC43NVxuICAgICk7XG4gICAgZ3JhZC5hZGRDb2xvclN0b3AoMCwgJ3JnYmEoNiwgMjIsIDI2LCAwLjE4KScpO1xuICAgIGdyYWQuYWRkQ29sb3JTdG9wKDEsICdyZ2JhKDQsIDE0LCAxOCwgMC42OCknKTtcbiAgICBjdHguZmlsbFN0eWxlID0gZ3JhZDtcbiAgICBjdHguZmlsbFJlY3QoMCwgMCwgdGhpcy53aWR0aCwgdGhpcy5oZWlnaHQpO1xuXG4gICAgLy8gU3VidGxlIHNjaWVudGlmaWMgbGF0L2xvbiBncmlkIGxpbmVzXG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSg0NSwgMjEyLCAxOTEsIDAuMDYpJztcbiAgICBjdHgubGluZVdpZHRoID0gMTtcbiAgICBjb25zdCBzdGVwID0gNjQ7XG4gICAgZm9yIChsZXQgeCA9IHN0ZXA7IHggPCB0aGlzLndpZHRoOyB4ICs9IHN0ZXApIHtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5tb3ZlVG8oeCwgMCk7XG4gICAgICBjdHgubGluZVRvKHgsIHRoaXMuaGVpZ2h0KTtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICB9XG4gICAgZm9yIChsZXQgeSA9IHN0ZXA7IHkgPCB0aGlzLmhlaWdodDsgeSArPSBzdGVwKSB7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHgubW92ZVRvKDAsIHkpO1xuICAgICAgY3R4LmxpbmVUbyh0aGlzLndpZHRoLCB5KTtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICB9XG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd1JvdXRlcyhjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCwgc3RhdGU6IFNpbXVsYXRpb25TdGF0ZSk6IHZvaWQge1xuICAgIGZvciAoY29uc3Qgcm91dGUgb2Ygc3RhdGUucm91dGVzKSB7XG4gICAgICBjb25zdCBhTm9kZSA9IHN0YXRlLm5vZGVzLmZpbmQoKG4pID0+IG4uaWQgPT09IHJvdXRlLmZyb20pITtcbiAgICAgIGNvbnN0IGJOb2RlID0gc3RhdGUubm9kZXMuZmluZCgobikgPT4gbi5pZCA9PT0gcm91dGUudG8pITtcbiAgICAgIGNvbnN0IGEgPSB0aGlzLnRvUHgoYU5vZGUubngsIGFOb2RlLm55KTtcbiAgICAgIGNvbnN0IGIgPSB0aGlzLnRvUHgoYk5vZGUubngsIGJOb2RlLm55KTtcblxuICAgICAgY3R4LnNhdmUoKTtcbiAgICAgIGlmIChyb3V0ZS5sb2dqYW1tZWQpIHtcbiAgICAgICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMjQ1LCAxNTgsIDExLCAwLjg1KSc7XG4gICAgICAgIGN0eC5saW5lV2lkdGggPSAzLjU7XG4gICAgICAgIGN0eC5zZXRMaW5lRGFzaChbOCwgNl0pO1xuICAgICAgICBjdHgubGluZURhc2hPZmZzZXQgPSAtdGhpcy50aW1lICogMTg7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSg1NiwgMTg5LCAyNDgsIDAuMzQpJztcbiAgICAgICAgY3R4LmxpbmVXaWR0aCA9IDIuNDtcbiAgICAgICAgY3R4LnNldExpbmVEYXNoKFs2LCA4XSk7XG4gICAgICAgIGN0eC5saW5lRGFzaE9mZnNldCA9IC10aGlzLnRpbWUgKiAyNDtcbiAgICAgIH1cbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5tb3ZlVG8oYS54LCBhLnkpO1xuICAgICAgY3R4LmxpbmVUbyhiLngsIGIueSk7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICBjdHgucmVzdG9yZSgpO1xuXG4gICAgICAvLyBEcmF3IGNsaWNrYWJsZSBMb2dqYW0gQmFycmljYWRlIGJhZGdlIGF0IHJvdXRlIG1pZHBvaW50XG4gICAgICBpZiAocm91dGUubG9namFtbWVkKSB7XG4gICAgICAgIGNvbnN0IG14ID0gKGEueCArIGIueCkgKiAwLjU7XG4gICAgICAgIGNvbnN0IG15ID0gKGEueSArIGIueSkgKiAwLjU7XG4gICAgICAgIGNvbnN0IHB1bHNlID0gMSArIE1hdGguc2luKHRoaXMudGltZSAqIDcpICogMC4wODtcblxuICAgICAgICBjdHguc2F2ZSgpO1xuICAgICAgICBjdHgudHJhbnNsYXRlKG14LCBteSk7XG4gICAgICAgIGN0eC5zY2FsZShwdWxzZSwgcHVsc2UpO1xuXG4gICAgICAgIC8vIE91dGVyIGdsb3cgcmluZ1xuICAgICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICAgIGN0eC5hcmMoMCwgMCwgMjIsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgICAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDI0NSwgMTU4LCAxMSwgMC4yMiknO1xuICAgICAgICBjdHguZmlsbCgpO1xuXG4gICAgICAgIC8vIFBpbGwgYmFja2luZ1xuICAgICAgICBjdHguZmlsbFN0eWxlID0gJyMzMzFjMDUnO1xuICAgICAgICBjdHguc3Ryb2tlU3R5bGUgPSAnI2ZiYmYyNCc7XG4gICAgICAgIGN0eC5saW5lV2lkdGggPSAyO1xuICAgICAgICB0aGlzLnJvdW5kUmVjdChjdHgsIC0zNCwgLTE0LCA2OCwgMjgsIDE0KTtcbiAgICAgICAgY3R4LmZpbGwoKTtcbiAgICAgICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgICAgIGN0eC5maWxsU3R5bGUgPSAnI2ZlZjNjNyc7XG4gICAgICAgIGN0eC5mb250ID0gJzcwMCAxMHB4IFwiQ2hha3JhIFBldGNoXCIsIHNhbnMtc2VyaWYnO1xuICAgICAgICBjdHgudGV4dEFsaWduID0gJ2NlbnRlcic7XG4gICAgICAgIGN0eC50ZXh0QmFzZWxpbmUgPSAnbWlkZGxlJztcbiAgICAgICAgY3R4LmZpbGxUZXh0KCdMT0dKQU0nLCAwLCAtNCk7XG5cbiAgICAgICAgY3R4LmZpbGxTdHlsZSA9ICcjZmJiZjI0JztcbiAgICAgICAgY3R4LmZvbnQgPSAnNzAwIDlweCBcIlNwYWNlIE1vbm9cIiwgbW9ub3NwYWNlJztcbiAgICAgICAgY3R4LmZpbGxUZXh0KCdUQVAgQ0xFQVInLCAwLCA2KTtcbiAgICAgICAgY3R4LnJlc3RvcmUoKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGRyYXdTdXBwbHlQYWNrZXRzKGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELCBzdGF0ZTogU2ltdWxhdGlvblN0YXRlKTogdm9pZCB7XG4gICAgZm9yIChjb25zdCBwa3Qgb2Ygc3RhdGUucGFja2V0cykge1xuICAgICAgY29uc3QgYU5vZGUgPSBzdGF0ZS5ub2Rlcy5maW5kKChuKSA9PiBuLmlkID09PSBwa3QuZnJvbSkhO1xuICAgICAgY29uc3QgYk5vZGUgPSBzdGF0ZS5ub2Rlcy5maW5kKChuKSA9PiBuLmlkID09PSBwa3QudG8pITtcbiAgICAgIGNvbnN0IGEgPSB0aGlzLnRvUHgoYU5vZGUubngsIGFOb2RlLm55KTtcbiAgICAgIGNvbnN0IGIgPSB0aGlzLnRvUHgoYk5vZGUubngsIGJOb2RlLm55KTtcbiAgICAgIGNvbnN0IHggPSBhLnggKyAoYi54IC0gYS54KSAqIHBrdC5wcm9ncmVzcztcbiAgICAgIGNvbnN0IHkgPSBhLnkgKyAoYi55IC0gYS55KSAqIHBrdC5wcm9ncmVzcztcbiAgICAgIGNvbnN0IGNvbG9yID0gcGt0LmNvcnJ1cHRlZCA/ICcjZmI1NjU2JyA6IFJFU09VUkNFX01FVEFbcGt0LnJlc291cmNlXS5jb2xvcjtcblxuICAgICAgY3R4LnNhdmUoKTtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMoeCwgeSwgNywgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9IGNvbG9yO1xuICAgICAgY3R4LnNoYWRvd0NvbG9yID0gY29sb3I7XG4gICAgICBjdHguc2hhZG93Qmx1ciA9IDEyO1xuICAgICAgY3R4LmZpbGwoKTtcblxuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYyh4LCB5LCAzLCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguZmlsbFN0eWxlID0gJyNmZmZmZmYnO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICAgIGN0eC5yZXN0b3JlKCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBkcmF3Tm9kZXMoY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsIHN0YXRlOiBTaW11bGF0aW9uU3RhdGUpOiB2b2lkIHtcbiAgICBjb25zdCBiYXNlUiA9IE1hdGgubWF4KDIwLCBNYXRoLm1pbigzNiwgTWF0aC5taW4odGhpcy53aWR0aCwgdGhpcy5oZWlnaHQpICogMC4wNjIpKTtcblxuICAgIGZvciAoY29uc3Qgbm9kZSBvZiBzdGF0ZS5ub2Rlcykge1xuICAgICAgY29uc3QgcCA9IHRoaXMudG9QeChub2RlLm54LCBub2RlLm55KTtcbiAgICAgIGNvbnN0IGlzU2VsZWN0ZWQgPSBzdGF0ZS5zZWxlY3RlZE5vZGVJZCA9PT0gbm9kZS5pZDtcblxuICAgICAgY3R4LnNhdmUoKTtcbiAgICAgIGN0eC50cmFuc2xhdGUocC54LCBwLnkpO1xuXG4gICAgICAvLyBGZXZlciBzcGlrZSBzaG9ja3dhdmVcbiAgICAgIGlmIChub2RlLmZldmVyUHVsc2UgPiAwKSB7XG4gICAgICAgIGNvbnN0IHdhdmVSID0gYmFzZVIgKyAoMSAtIG5vZGUuZmV2ZXJQdWxzZSkgKiA0NDtcbiAgICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgICBjdHguYXJjKDAsIDAsIHdhdmVSLCAwLCBNYXRoLlBJICogMik7XG4gICAgICAgIGN0eC5zdHJva2VTdHlsZSA9IGByZ2JhKDI1MSwgODYsIDg2LCAke25vZGUuZmV2ZXJQdWxzZSAqIDAuODV9KWA7XG4gICAgICAgIGN0eC5saW5lV2lkdGggPSA0ICogbm9kZS5mZXZlclB1bHNlO1xuICAgICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICB9XG5cbiAgICAgIC8vIFNoaWVsZCAvIGludGVydmVudGlvbiBwdWxzZVxuICAgICAgaWYgKG5vZGUuc2hpZWxkUHVsc2UgPiAwKSB7XG4gICAgICAgIGNvbnN0IHdhdmVSID0gYmFzZVIgKyAoMSAtIG5vZGUuc2hpZWxkUHVsc2UpICogMzI7XG4gICAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgICAgY3R4LmFyYygwLCAwLCB3YXZlUiwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgICBjdHguc3Ryb2tlU3R5bGUgPSBgcmdiYSg0NSwgMjEyLCAxOTEsICR7bm9kZS5zaGllbGRQdWxzZSAqIDAuOH0pYDtcbiAgICAgICAgY3R4LmxpbmVXaWR0aCA9IDMgKiBub2RlLnNoaWVsZFB1bHNlO1xuICAgICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICB9XG5cbiAgICAgIC8vIFNlbGVjdGlvbiByZXRpY2xlXG4gICAgICBpZiAoaXNTZWxlY3RlZCkge1xuICAgICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICAgIGN0eC5hcmMoMCwgMCwgYmFzZVIgKyAxNSwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSg1NiwgMTg5LCAyNDgsIDAuODgpJztcbiAgICAgICAgY3R4LmxpbmVXaWR0aCA9IDI7XG4gICAgICAgIGN0eC5zZXRMaW5lRGFzaChbNywgNV0pO1xuICAgICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICAgIGN0eC5zZXRMaW5lRGFzaChbXSk7XG4gICAgICB9XG5cbiAgICAgIC8vIE9VVEVSIFJJTkc6IEFub3BoZWxlcyBNb3NxdWl0byBWZWN0b3IgQ3ljbGUgKEJyZWVkaW5nIC0+IFRyYW5zbWlzc2lvbilcbiAgICAgIGNvbnN0IG91dGVyUiA9IGJhc2VSICsgODtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMoMCwgMCwgb3V0ZXJSLCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSgxNSwgNDIsIDQ5LCAwLjkpJztcbiAgICAgIGN0eC5saW5lV2lkdGggPSA1O1xuICAgICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgICBjb25zdCB2ZWN0b3JBcmNDb2xvciA9IG5vZGUuc3RhYmlsaXplZFxuICAgICAgICA/ICcjMmRkNGJmJ1xuICAgICAgICA6IG5vZGUudmVjdG9yUGhhc2UgPj0gMC41NVxuICAgICAgICAgID8gJyNmNTllMGInXG4gICAgICAgICAgOiAnIzg0Y2MxNic7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKDAsIDAsIG91dGVyUiwgLU1hdGguUEkgKiAwLjUsIC1NYXRoLlBJICogMC41ICsgbm9kZS52ZWN0b3JQaGFzZSAqIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9IHZlY3RvckFyY0NvbG9yO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDQuNTtcbiAgICAgIGN0eC5saW5lQ2FwID0gJ3JvdW5kJztcbiAgICAgIGN0eC5zdHJva2UoKTtcblxuICAgICAgLy8gT3JiaXRpbmcgbW9zcXVpdG8gdmVjdG9yIGRvdHMgc2NhbGVkIGJ5IHZlY3RvckxvYWRcbiAgICAgIGlmICghbm9kZS5zdGFiaWxpemVkICYmIG5vZGUudmVjdG9yTG9hZCA+IDE1KSB7XG4gICAgICAgIGNvbnN0IGRvdENvdW50ID0gTWF0aC5taW4oNSwgTWF0aC5jZWlsKG5vZGUudmVjdG9yTG9hZCAvIDIyKSk7XG4gICAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgZG90Q291bnQ7IGkrKykge1xuICAgICAgICAgIGNvbnN0IGFuZyA9IHRoaXMudGltZSAqICgxLjIgKyBpICogMC4yNSkgKyAoaSAqIE1hdGguUEkgKiAyKSAvIGRvdENvdW50O1xuICAgICAgICAgIGNvbnN0IG94ID0gTWF0aC5jb3MoYW5nKSAqIChvdXRlclIgKyA1KTtcbiAgICAgICAgICBjb25zdCBveSA9IE1hdGguc2luKGFuZykgKiAob3V0ZXJSICsgNSk7XG4gICAgICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgICAgIGN0eC5hcmMob3gsIG95LCAyLjMsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgICAgICBjdHguZmlsbFN0eWxlID0gJyNmZGUwNDcnO1xuICAgICAgICAgIGN0eC5maWxsKCk7XG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgLy8gSU5ORVIgUklORzogSHVtYW4gSG9zdCBDeWNsZSAoTGl2ZXIgU3RhZ2UgLT4gUkJDIFJlcGxpY2F0aW9uIC0+IEZldmVyIFNwaWtlKVxuICAgICAgY29uc3QgaW5uZXJSID0gYmFzZVI7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKDAsIDAsIGlubmVyUiwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMjAsIDMyLCAzOCwgMC45MiknO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDY7XG4gICAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAgIC8vIERhbmdlciBGZXZlci1TcGlrZSB6b25lIGFyYyBoaWdobGlnaHQgKDg1JS0xMDAlIG9mIHJpbmcpXG4gICAgICBpZiAoIW5vZGUuc3RhYmlsaXplZCkge1xuICAgICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICAgIGN0eC5hcmMoXG4gICAgICAgICAgMCxcbiAgICAgICAgICAwLFxuICAgICAgICAgIGlubmVyUixcbiAgICAgICAgICAtTWF0aC5QSSAqIDAuNSArIDAuODUgKiBNYXRoLlBJICogMixcbiAgICAgICAgICAtTWF0aC5QSSAqIDAuNSArIE1hdGguUEkgKiAyXG4gICAgICAgICk7XG4gICAgICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDI1MSwgODYsIDg2LCAwLjMyKSc7XG4gICAgICAgIGN0eC5saW5lV2lkdGggPSA2O1xuICAgICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICB9XG5cbiAgICAgIGNvbnN0IGh1bWFuQ29sb3IgPSBub2RlLnN0YWJpbGl6ZWRcbiAgICAgICAgPyAnIzJkZDRiZidcbiAgICAgICAgOiBub2RlLmh1bWFuUGhhc2UgPj0gMC44MlxuICAgICAgICAgID8gJyNmZjNiM2InXG4gICAgICAgICAgOiBub2RlLmh1bWFuUGhhc2UgPj0gMC41NVxuICAgICAgICAgICAgPyAnI2ZiNzE4NSdcbiAgICAgICAgICAgIDogJyMzOGJkZjgnO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYygwLCAwLCBpbm5lclIsIC1NYXRoLlBJICogMC41LCAtTWF0aC5QSSAqIDAuNSArIG5vZGUuaHVtYW5QaGFzZSAqIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9IGh1bWFuQ29sb3I7XG4gICAgICBjdHgubGluZVdpZHRoID0gNTtcbiAgICAgIGN0eC5saW5lQ2FwID0gJ3JvdW5kJztcbiAgICAgIGN0eC5zdHJva2UoKTtcblxuICAgICAgLy8gQ29yZSBOb2RlIERpc2NcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMoMCwgMCwgYmFzZVIgLSA1LCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjb25zdCBkaXNjQ29sb3IgPSBub2RlLnN0YWJpbGl6ZWRcbiAgICAgICAgPyAnIzBkM2IzOCdcbiAgICAgICAgOiBub2RlLmluZmVjdGlvbiA+PSA3MFxuICAgICAgICAgID8gJyM0YTE0MWMnXG4gICAgICAgICAgOiBub2RlLmluZmVjdGlvbiA+PSA0MFxuICAgICAgICAgICAgPyAnIzJkMjMxOCdcbiAgICAgICAgICAgIDogJyMxMDI5MzInO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9IGRpc2NDb2xvcjtcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSBub2RlLnN0YWJpbGl6ZWQgPyAnIzJkZDRiZicgOiAncmdiYSgyNTUsMjU1LDI1NSwwLjIyKSc7XG4gICAgICBjdHgubGluZVdpZHRoID0gMS41O1xuICAgICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgICAvLyBDb3JlIFZhbHVlIFRleHRcbiAgICAgIGN0eC50ZXh0QWxpZ24gPSAnY2VudGVyJztcbiAgICAgIGN0eC50ZXh0QmFzZWxpbmUgPSAnbWlkZGxlJztcbiAgICAgIGlmIChub2RlLnN0YWJpbGl6ZWQpIHtcbiAgICAgICAgY3R4LmZpbGxTdHlsZSA9ICcjNWVlYWQ0JztcbiAgICAgICAgY3R4LmZvbnQgPSAnNzAwIDEzcHggXCJTcGFjZSBNb25vXCIsIG1vbm9zcGFjZSc7XG4gICAgICAgIGN0eC5maWxsVGV4dCgnQ0xFQVInLCAwLCAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGN0eC5maWxsU3R5bGUgPSBub2RlLmluZmVjdGlvbiA+PSA2NSA/ICcjZmNhNWE1JyA6ICcjZjFmNWY5JztcbiAgICAgICAgY3R4LmZvbnQgPSAnNzAwIDE0cHggXCJTcGFjZSBNb25vXCIsIG1vbm9zcGFjZSc7XG4gICAgICAgIGN0eC5maWxsVGV4dChgJHtNYXRoLnJvdW5kKG5vZGUuaW5mZWN0aW9uKX0lYCwgMCwgLTMpO1xuXG4gICAgICAgIGN0eC5maWxsU3R5bGUgPSAnIzk0YTNiOCc7XG4gICAgICAgIGN0eC5mb250ID0gJzcwMCA5cHggXCJDaGFrcmEgUGV0Y2hcIiwgc2Fucy1zZXJpZic7XG4gICAgICAgIGNvbnN0IHBoYXNlTGFiZWwgPVxuICAgICAgICAgIG5vZGUuaHVtYW5QaGFzZSA+PSAwLjgyID8gJ0ZFVkVSIScgOiBub2RlLmh1bWFuUGhhc2UgPj0gMC41NSA/ICdSQkMnIDogJ0xJVkVSJztcbiAgICAgICAgY3R4LmZpbGxUZXh0KHBoYXNlTGFiZWwsIDAsIDEwKTtcbiAgICAgIH1cblxuICAgICAgLy8gQWN0aXZlIHByb3RlY3Rpb24gcGlsbHMgYWJvdmUgbm9kZVxuICAgICAgY29uc3QgYWN0aXZlQmFkZ2VzOiBBcnJheTx7IGxhYmVsOiBzdHJpbmc7IGNvbG9yOiBzdHJpbmcgfT4gPSBbXTtcbiAgICAgIGlmIChub2RlLmFudGltYWxhcmlhbFRpbWVyID4gMCkgYWN0aXZlQmFkZ2VzLnB1c2goeyBsYWJlbDogJ01FRCcsIGNvbG9yOiAnIzM4YmRmOCcgfSk7XG4gICAgICBpZiAobm9kZS5iZWRuZXRUaW1lciA+IDApIGFjdGl2ZUJhZGdlcy5wdXNoKHsgbGFiZWw6ICdORVQnLCBjb2xvcjogJyMyZGQ0YmYnIH0pO1xuICAgICAgaWYgKG5vZGUudmVjdG9yQ29udHJvbFRpbWVyID4gMCkgYWN0aXZlQmFkZ2VzLnB1c2goeyBsYWJlbDogJ1NQUicsIGNvbG9yOiAnI2EzZTYzNScgfSk7XG5cbiAgICAgIGlmIChhY3RpdmVCYWRnZXMubGVuZ3RoID4gMCkge1xuICAgICAgICBjb25zdCBwaWxsVyA9IDI4O1xuICAgICAgICBjb25zdCBnYXAgPSAzO1xuICAgICAgICBjb25zdCB0b3RhbFcgPSBhY3RpdmVCYWRnZXMubGVuZ3RoICogcGlsbFcgKyAoYWN0aXZlQmFkZ2VzLmxlbmd0aCAtIDEpICogZ2FwO1xuICAgICAgICBhY3RpdmVCYWRnZXMuZm9yRWFjaCgoYiwgaWR4KSA9PiB7XG4gICAgICAgICAgY29uc3QgYnggPSAtdG90YWxXICogMC41ICsgaWR4ICogKHBpbGxXICsgZ2FwKTtcbiAgICAgICAgICBjb25zdCBieSA9IC0ob3V0ZXJSICsgMTcpO1xuICAgICAgICAgIGN0eC5maWxsU3R5bGUgPSAnIzA3MTgxZCc7XG4gICAgICAgICAgY3R4LnN0cm9rZVN0eWxlID0gYi5jb2xvcjtcbiAgICAgICAgICBjdHgubGluZVdpZHRoID0gMS4zO1xuICAgICAgICAgIHRoaXMucm91bmRSZWN0KGN0eCwgYngsIGJ5LCBwaWxsVywgMTMsIDQpO1xuICAgICAgICAgIGN0eC5maWxsKCk7XG4gICAgICAgICAgY3R4LnN0cm9rZSgpO1xuICAgICAgICAgIGN0eC5maWxsU3R5bGUgPSBiLmNvbG9yO1xuICAgICAgICAgIGN0eC5mb250ID0gJzcwMCA4cHggXCJTcGFjZSBNb25vXCIsIG1vbm9zcGFjZSc7XG4gICAgICAgICAgY3R4LmZpbGxUZXh0KGIubGFiZWwsIGJ4ICsgcGlsbFcgKiAwLjUsIGJ5ICsgNi44KTtcbiAgICAgICAgfSk7XG4gICAgICB9XG5cbiAgICAgIC8vIFZ1bG5lcmFibGUgQ2xpbmljIGJhZGdlIG9uIHRvcC1yaWdodFxuICAgICAgaWYgKG5vZGUudnVsbmVyYWJsZSkge1xuICAgICAgICBjb25zdCB2eCA9IG91dGVyUiAqIDAuNzg7XG4gICAgICAgIGNvbnN0IHZ5ID0gLW91dGVyUiAqIDAuNzg7XG4gICAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgICAgY3R4LmFyYyh2eCwgdnksIDksIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgICAgY3R4LmZpbGxTdHlsZSA9ICcjNDUxYTAzJztcbiAgICAgICAgY3R4LnN0cm9rZVN0eWxlID0gJyNmYmJmMjQnO1xuICAgICAgICBjdHgubGluZVdpZHRoID0gMS41O1xuICAgICAgICBjdHguZmlsbCgpO1xuICAgICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICAgIGN0eC5maWxsU3R5bGUgPSAnI2ZkZTY4YSc7XG4gICAgICAgIGN0eC5mb250ID0gJzcwMCAxMHB4IFwiQ2hha3JhIFBldGNoXCIsIHNhbnMtc2VyaWYnO1xuICAgICAgICBjdHguZmlsbFRleHQoJysnLCB2eCwgdnkgKyAwLjUpO1xuICAgICAgfVxuXG4gICAgICAvLyBOYW1lIHBsYXRlIGJlbG93IG5vZGVcbiAgICAgIGNvbnN0IGxhYmVsWSA9IG91dGVyUiArIDE4O1xuICAgICAgY3R4LmZvbnQgPSAnNzAwIDEycHggXCJDaGFrcmEgUGV0Y2hcIiwgc2Fucy1zZXJpZic7XG4gICAgICBjb25zdCBsYWJlbFcgPSBNYXRoLm1heCg3NiwgY3R4Lm1lYXN1cmVUZXh0KG5vZGUubmFtZSkud2lkdGggKyAxNCk7XG4gICAgICBjdHguZmlsbFN0eWxlID0gaXNTZWxlY3RlZCA/ICdyZ2JhKDE0LCA1OCwgNzIsIDAuOTQpJyA6ICdyZ2JhKDcsIDIyLCAyNywgMC44OCknO1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gaXNTZWxlY3RlZCA/ICcjMzhiZGY4JyA6ICdyZ2JhKDQ1LCAyMTIsIDE5MSwgMC4zMiknO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDEuMjtcbiAgICAgIHRoaXMucm91bmRSZWN0KGN0eCwgLWxhYmVsVyAqIDAuNSwgbGFiZWxZIC0gOSwgbGFiZWxXLCAxOSwgNSk7XG4gICAgICBjdHguZmlsbCgpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgICBjdHguZmlsbFN0eWxlID0gJyNlZWY4ZjgnO1xuICAgICAgY3R4LmZpbGxUZXh0KG5vZGUubmFtZSwgMCwgbGFiZWxZICsgMC41KTtcblxuICAgICAgY3R4LnJlc3RvcmUoKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGRyYXdGbG9hdGluZ1RleHRzKGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELCBzdGF0ZTogU2ltdWxhdGlvblN0YXRlKTogdm9pZCB7XG4gICAgZm9yIChjb25zdCBmdCBvZiBzdGF0ZS5mbG9hdGluZ1RleHRzKSB7XG4gICAgICBjb25zdCBwID0gdGhpcy50b1B4KGZ0Lm54LCBmdC5ueSk7XG4gICAgICBjb25zdCBhbHBoYSA9IE1hdGgubWF4KDAsIDEgLSBmdC5hZ2UgLyBmdC5kdXJhdGlvbik7XG4gICAgICBjdHguc2F2ZSgpO1xuICAgICAgY3R4Lmdsb2JhbEFscGhhID0gYWxwaGE7XG4gICAgICBjdHguZm9udCA9ICc3MDAgMTJweCBcIkNoYWtyYSBQZXRjaFwiLCBzYW5zLXNlcmlmJztcbiAgICAgIGN0eC50ZXh0QWxpZ24gPSAnY2VudGVyJztcbiAgICAgIGN0eC50ZXh0QmFzZWxpbmUgPSAnbWlkZGxlJztcbiAgICAgIGN0eC5maWxsU3R5bGUgPSAncmdiYSg0LCAxNCwgMTgsIDAuODgpJztcbiAgICAgIGNvbnN0IHcgPSBjdHgubWVhc3VyZVRleHQoZnQudGV4dCkud2lkdGggKyAxMjtcbiAgICAgIHRoaXMucm91bmRSZWN0KGN0eCwgcC54IC0gdyAqIDAuNSwgcC55IC0gOSwgdywgMTgsIDUpO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBmdC5jb2xvcjtcbiAgICAgIGN0eC5maWxsVGV4dChmdC50ZXh0LCBwLngsIHAueSk7XG4gICAgICBjdHgucmVzdG9yZSgpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZHJhd0N5Y2xlTGVnZW5kKGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELCBzdGF0ZTogU2ltdWxhdGlvblN0YXRlKTogdm9pZCB7XG4gICAgY29uc3Qgc2VsID0gc3RhdGUubm9kZXMuZmluZCgobikgPT4gbi5pZCA9PT0gc3RhdGUuc2VsZWN0ZWROb2RlSWQpIHx8IHN0YXRlLm5vZGVzWzBdO1xuICAgIGNvbnN0IGJhckggPSAzMDtcbiAgICBjb25zdCB5ID0gdGhpcy5oZWlnaHQgLSBiYXJIIC0gODtcbiAgICBjb25zdCB4ID0gMTA7XG4gICAgY29uc3QgdyA9IE1hdGgubWluKHRoaXMud2lkdGggLSAyMCwgNTYwKTtcblxuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDcsIDIyLCAyNywgMC44OCknO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDQ1LCAyMTIsIDE5MSwgMC4yOCknO1xuICAgIGN0eC5saW5lV2lkdGggPSAxO1xuICAgIHRoaXMucm91bmRSZWN0KGN0eCwgeCwgeSwgdywgYmFySCwgNyk7XG4gICAgY3R4LmZpbGwoKTtcbiAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICBjdHguZm9udCA9ICc3MDAgMTFweCBcIkNoYWtyYSBQZXRjaFwiLCBzYW5zLXNlcmlmJztcbiAgICBjdHgudGV4dEJhc2VsaW5lID0gJ21pZGRsZSc7XG4gICAgY29uc3QgY3kgPSB5ICsgYmFySCAqIDAuNTtcblxuICAgIC8vIElubmVyIHJpbmcga2V5XG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjZmI3MTg1JztcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4LmFyYyh4ICsgMTQsIGN5LCA0LjUsIDAsIE1hdGguUEkgKiAyKTtcbiAgICBjdHguZmlsbCgpO1xuICAgIGN0eC5maWxsU3R5bGUgPSAnI2RiZWZmMCc7XG4gICAgY3R4LnRleHRBbGlnbiA9ICdsZWZ0JztcbiAgICBjb25zdCBodW1hblN0YWdlID1cbiAgICAgIHNlbC5odW1hblBoYXNlID49IDAuODIgPyAnRmV2ZXIgU3Bpa2UnIDogc2VsLmh1bWFuUGhhc2UgPj0gMC41NSA/ICdSQkMgQnVyc3RpbmcnIDogJ0xpdmVyIFN0YWdlJztcbiAgICBjdHguZmlsbFRleHQoYElubmVyOiBIdW1hbiAoJHtodW1hblN0YWdlfSlgLCB4ICsgMjMsIGN5KTtcblxuICAgIC8vIE91dGVyIHJpbmcga2V5XG4gICAgY29uc3QgbWlkWCA9IHggKyBNYXRoLm1pbigyMDAsIHcgKiAwLjQxKTtcbiAgICBjdHguZmlsbFN0eWxlID0gJyNhM2U2MzUnO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHguYXJjKG1pZFgsIGN5LCA0LjUsIDAsIE1hdGguUEkgKiAyKTtcbiAgICBjdHguZmlsbCgpO1xuICAgIGN0eC5maWxsU3R5bGUgPSAnI2RiZWZmMCc7XG4gICAgY29uc3QgdmVjU3RhZ2UgPSBzZWwudmVjdG9yUGhhc2UgPj0gMC41NSA/ICdCaXRpbmcnIDogJ0JyZWVkaW5nJztcbiAgICBjdHguZmlsbFRleHQoYE91dGVyOiBWZWN0b3IgKCR7dmVjU3RhZ2V9ICR7TWF0aC5yb3VuZChzZWwudmVjdG9yTG9hZCl9JSlgLCBtaWRYICsgOSwgY3kpO1xuXG4gICAgLy8gVnVsbmVyYWJsZSBiYWRnZSBrZXkgaWYgc3BhY2UgcGVybWl0c1xuICAgIGlmICh3ID4gNDEwKSB7XG4gICAgICBjb25zdCByaWdodFggPSB4ICsgdyAtIDEyMjtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSAnI2ZiYmYyNCc7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKHJpZ2h0WCwgY3ksIDUsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgICBjdHguZmlsbFN0eWxlID0gJyNmZWYzYzcnO1xuICAgICAgY3R4LmZpbGxUZXh0KCdWdWxuZXJhYmxlIENsaW5pYycsIHJpZ2h0WCArIDksIGN5KTtcbiAgICB9XG5cbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSByb3VuZFJlY3QoXG4gICAgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsXG4gICAgeDogbnVtYmVyLFxuICAgIHk6IG51bWJlcixcbiAgICB3OiBudW1iZXIsXG4gICAgaDogbnVtYmVyLFxuICAgIHI6IG51bWJlclxuICApOiB2b2lkIHtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbyh4ICsgciwgeSk7XG4gICAgY3R4LmxpbmVUbyh4ICsgdyAtIHIsIHkpO1xuICAgIGN0eC5xdWFkcmF0aWNDdXJ2ZVRvKHggKyB3LCB5LCB4ICsgdywgeSArIHIpO1xuICAgIGN0eC5saW5lVG8oeCArIHcsIHkgKyBoIC0gcik7XG4gICAgY3R4LnF1YWRyYXRpY0N1cnZlVG8oeCArIHcsIHkgKyBoLCB4ICsgdyAtIHIsIHkgKyBoKTtcbiAgICBjdHgubGluZVRvKHggKyByLCB5ICsgaCk7XG4gICAgY3R4LnF1YWRyYXRpY0N1cnZlVG8oeCwgeSArIGgsIHgsIHkgKyBoIC0gcik7XG4gICAgY3R4LmxpbmVUbyh4LCB5ICsgcik7XG4gICAgY3R4LnF1YWRyYXRpY0N1cnZlVG8oeCwgeSwgeCArIHIsIHkpO1xuICAgIGN0eC5jbG9zZVBhdGgoKTtcbiAgfVxufVxuIiwgImltcG9ydCB7XG4gIEFJX1BST1BPU0FMX0lOVEVSVkFMX1NFQyxcbiAgQ0xFQU5fQkFUQ0hfTk9URVMsXG4gIENPUlJVUFRFRF9DTFVFUyxcbiAgQ1JJU0lTX0RVUkFUSU9OX1NFQyxcbiAgREVOSUFMX1JBVElPTkFMRVMsXG4gIExPR0pBTV9JTlRFUlZBTF9TRUMsXG4gIE1BWF9QUk9QT1NBTFMsXG4gIE5PREVfQ09ORklHUyxcbiAgUkVTT1VSQ0VfTUVUQSxcbiAgUk9VVEVfQ09ORklHUyxcbiAgU0hJUE1FTlRfSU5URVJWQUxfU0VDLFxufSBmcm9tICcuL2NvbmZpZyc7XG5pbXBvcnQge1xuICBBSVByb3Bvc2FsLFxuICBNZWRhbFRpZXIsXG4gIE5vZGVJZCxcbiAgUmVzb3VyY2VUeXBlLFxuICBSb3V0ZUVkZ2UsXG4gIFJ1bk1lZGFscyxcbiAgU2ltdWxhdGlvblN0YXRlLFxuICBUcm9waWNhbE5vZGUsXG59IGZyb20gJy4vdHlwZXMnO1xuXG5leHBvcnQgaW50ZXJmYWNlIFNpbUNhbGxiYWNrcyB7XG4gIG9uRGVwbG95PzogKCkgPT4gdm9pZDtcbiAgb25BcHByb3ZlPzogKCkgPT4gdm9pZDtcbiAgb25BdWRpdENhdGNoPzogKCkgPT4gdm9pZDtcbiAgb25BdWRpdENsZWFuPzogKCkgPT4gdm9pZDtcbiAgb25PdmVycmlkZT86ICgpID0+IHZvaWQ7XG4gIG9uRmV2ZXJTcGlrZT86ICgpID0+IHZvaWQ7XG4gIG9uRGVuaWFsQWxlcnQ/OiAoKSA9PiB2b2lkO1xuICBvbkxvZ2phbT86ICgpID0+IHZvaWQ7XG4gIG9uQ2xlYXJMb2dqYW0/OiAoKSA9PiB2b2lkO1xuICBvblN0YWJpbGl6ZWQ/OiAoKSA9PiB2b2lkO1xuICBvblZpY3Rvcnk/OiAoKSA9PiB2b2lkO1xuICBvbkRlZmVhdD86ICgpID0+IHZvaWQ7XG59XG5cbmV4cG9ydCBjbGFzcyBHYW1lU2ltdWxhdGlvbiB7XG4gIHB1YmxpYyBzdGF0ZTogU2ltdWxhdGlvblN0YXRlO1xuICBwcml2YXRlIGNiOiBTaW1DYWxsYmFja3M7XG4gIHByaXZhdGUgbmV4dFByb3Bvc2FsVGltZXIgPSAyLjQ7XG4gIHByaXZhdGUgbmV4dExvZ2phbVRpbWVyID0gMTUuMDtcbiAgcHJpdmF0ZSBpZENvdW50ZXIgPSAxO1xuICBwcml2YXRlIHByb3Bvc2FsQ291bnRlciA9IDA7XG4gIHByaXZhdGUgcm5nU2VlZCA9IDEzMzc7XG5cbiAgY29uc3RydWN0b3IoY2FsbGJhY2tzOiBTaW1DYWxsYmFja3MgPSB7fSkge1xuICAgIHRoaXMuY2IgPSBjYWxsYmFja3M7XG4gICAgdGhpcy5zdGF0ZSA9IHRoaXMuY3JlYXRlSW5pdGlhbFN0YXRlKCd0aXRsZScpO1xuICB9XG5cbiAgcHJpdmF0ZSByYW5kKCk6IG51bWJlciB7XG4gICAgLy8gRGV0ZXJtaW5pc3RpYyBMQ0cgc28gd2luZG93LmdhbWUuc2ltKCkgaXMgcmVwZWF0YWJsZSBhbmQgY3Jpc3BcbiAgICB0aGlzLnJuZ1NlZWQgPSAodGhpcy5ybmdTZWVkICogMTY2NDUyNSArIDEwMTM5MDQyMjMpID4+PiAwO1xuICAgIHJldHVybiB0aGlzLnJuZ1NlZWQgLyAweGZmZmZmZmZmO1xuICB9XG5cbiAgcHJpdmF0ZSBuZXh0SWQocHJlZml4OiBzdHJpbmcpOiBzdHJpbmcge1xuICAgIHJldHVybiBgJHtwcmVmaXh9XyR7dGhpcy5pZENvdW50ZXIrK31gO1xuICB9XG5cbiAgcHVibGljIGNyZWF0ZUluaXRpYWxTdGF0ZShzY3JlZW46IFNpbXVsYXRpb25TdGF0ZVsnc2NyZWVuJ10pOiBTaW11bGF0aW9uU3RhdGUge1xuICAgIHRoaXMucm5nU2VlZCA9IDQyMDcxO1xuICAgIHRoaXMuaWRDb3VudGVyID0gMTtcbiAgICB0aGlzLm5leHRQcm9wb3NhbFRpbWVyID0gMi40O1xuICAgIHRoaXMubmV4dExvZ2phbVRpbWVyID0gMTUuMDtcblxuICAgIGNvbnN0IG5vZGVzOiBUcm9waWNhbE5vZGVbXSA9IE5PREVfQ09ORklHUy5tYXAoKGNmZykgPT4gKHtcbiAgICAgIGlkOiBjZmcuaWQsXG4gICAgICBuYW1lOiBjZmcubmFtZSxcbiAgICAgIHNob3J0TmFtZTogY2ZnLnNob3J0TmFtZSxcbiAgICAgIG54OiBjZmcubngsXG4gICAgICBueTogY2ZnLm55LFxuICAgICAgdnVsbmVyYWJsZTogY2ZnLnZ1bG5lcmFibGUsXG4gICAgICBpbmZlY3Rpb246IGNmZy5pbml0aWFsSW5mZWN0aW9uLFxuICAgICAgdmVjdG9yTG9hZDogY2ZnLmluaXRpYWxWZWN0b3IsXG4gICAgICBodW1hblBoYXNlOiBjZmcuaW5pdGlhbEh1bWFuUGhhc2UsXG4gICAgICB2ZWN0b3JQaGFzZTogY2ZnLmluaXRpYWxWZWN0b3JQaGFzZSxcbiAgICAgIGh1bWFuQ3ljbGVEdXJhdGlvbjogY2ZnLmh1bWFuQ3ljbGVEdXJhdGlvbixcbiAgICAgIHZlY3RvckN5Y2xlRHVyYXRpb246IGNmZy52ZWN0b3JDeWNsZUR1cmF0aW9uLFxuICAgICAgYW50aW1hbGFyaWFsVGltZXI6IDAsXG4gICAgICBiZWRuZXRUaW1lcjogMCxcbiAgICAgIHZlY3RvckNvbnRyb2xUaW1lcjogMCxcbiAgICAgIGZldmVyUHVsc2U6IDAsXG4gICAgICBzaGllbGRQdWxzZTogMCxcbiAgICAgIHN0YWJpbGl6ZWQ6IGZhbHNlLFxuICAgIH0pKTtcblxuICAgIGNvbnN0IHJvdXRlczogUm91dGVFZGdlW10gPSBST1VURV9DT05GSUdTLm1hcCgocikgPT4gKHtcbiAgICAgIGlkOiByLmlkLFxuICAgICAgZnJvbTogci5mcm9tLFxuICAgICAgdG86IHIudG8sXG4gICAgICBsYWJlbDogci5sYWJlbCxcbiAgICAgIGxvZ2phbW1lZDogZmFsc2UsXG4gICAgICBsb2dqYW1UaW1lcjogMCxcbiAgICB9KSk7XG5cbiAgICBjb25zdCBzdGF0ZTogU2ltdWxhdGlvblN0YXRlID0ge1xuICAgICAgc2NyZWVuLFxuICAgICAgcGF1c2VkOiBmYWxzZSxcbiAgICAgIGVsYXBzZWQ6IDAsXG4gICAgICB0aW1lUmVtYWluaW5nOiBDUklTSVNfRFVSQVRJT05fU0VDLFxuICAgICAgc2NvcmU6IDAsXG4gICAgICBlcXVpdHk6IDEwMCxcbiAgICAgIG91dGJyZWFrUmlzazogMTQsXG4gICAgICBnbG9iYWxUcmFuc21pc3Npb246IDUwLFxuICAgICAgYXV0b21hdGVkRGVuaWFsczogMCxcbiAgICAgIGRlbmlhbHNPdmVycmlkZGVuOiAwLFxuICAgICAgY29ycnVwdGVkQ2F1Z2h0OiAwLFxuICAgICAgY29ycnVwdGVkRGVwbG95ZWQ6IDAsXG4gICAgICBsb2dqYW1zQ2xlYXJlZDogMCxcbiAgICAgIGZldmVyU3Bpa2VzQ291bnQ6IDAsXG4gICAgICBzZWxlY3RlZE5vZGVJZDogJ3JpdmVyYmVkJyxcbiAgICAgIHN0b2Nrczoge1xuICAgICAgICBhbnRpbWFsYXJpYWxzOiAzLFxuICAgICAgICBiZWRuZXRzOiAzLFxuICAgICAgICB2ZWN0b3I6IDIsXG4gICAgICB9LFxuICAgICAgc2hpcG1lbnRQcm9ncmVzczogMC4yNSxcbiAgICAgIHNoaXBtZW50SW50ZXJ2YWw6IFNISVBNRU5UX0lOVEVSVkFMX1NFQyxcbiAgICAgIHNoaXBtZW50UGF1c2VkOiBmYWxzZSxcbiAgICAgIG5vZGVzLFxuICAgICAgcm91dGVzLFxuICAgICAgcHJvcG9zYWxzOiBbXSxcbiAgICAgIHBhY2tldHM6IFtdLFxuICAgICAgZmxvYXRpbmdUZXh0czogW10sXG4gICAgICB0b2FzdE1lc3NhZ2U6ICcnLFxuICAgICAgdG9hc3RUb25lOiAnaW5mbycsXG4gICAgICB0b2FzdFRpbWVyOiAwLFxuICAgICAgbWVkYWxzOiB7IHNwZWVkOiAnTm9uZScsIGVxdWl0eTogJ05vbmUnLCB6ZXJvRGVuaWFsczogJ05vbmUnIH0sXG4gICAgICBlbmRSZWFzb246ICcnLFxuICAgIH07XG5cbiAgICB0aGlzLnJlY29tcHV0ZUdsb2JhbFRyYW5zbWlzc2lvbihzdGF0ZSk7XG4gICAgcmV0dXJuIHN0YXRlO1xuICB9XG5cbiAgcHVibGljIHN0YXJ0TmV3UnVuKCk6IHZvaWQge1xuICAgIHRoaXMuc3RhdGUgPSB0aGlzLmNyZWF0ZUluaXRpYWxTdGF0ZSgncGxheWluZycpO1xuICAgIHRoaXMuc2hvd1RvYXN0KCdNb25pdG9yIGR1YWwgY3ljbGUgcmluZ3MgJiByZXZpZXcgQUkgcXVldWUnLCAnaW5mbycsIDQuNSk7XG4gIH1cblxuICBwdWJsaWMgZ2V0Tm9kZShpZDogTm9kZUlkKTogVHJvcGljYWxOb2RlIHtcbiAgICByZXR1cm4gdGhpcy5zdGF0ZS5ub2Rlcy5maW5kKChuKSA9PiBuLmlkID09PSBpZCkgfHwgdGhpcy5zdGF0ZS5ub2Rlc1swXTtcbiAgfVxuXG4gIHB1YmxpYyBzZWxlY3ROb2RlKGlkOiBOb2RlSWQpOiB2b2lkIHtcbiAgICB0aGlzLnN0YXRlLnNlbGVjdGVkTm9kZUlkID0gaWQ7XG4gIH1cblxuICBwdWJsaWMgc2hvd1RvYXN0KG1zZzogc3RyaW5nLCB0b25lOiAnaW5mbycgfCAnd2FybicgfCAnYWxlcnQnID0gJ2luZm8nLCBkdXJhdGlvbiA9IDMuMik6IHZvaWQge1xuICAgIHRoaXMuc3RhdGUudG9hc3RNZXNzYWdlID0gbXNnO1xuICAgIHRoaXMuc3RhdGUudG9hc3RUb25lID0gdG9uZTtcbiAgICB0aGlzLnN0YXRlLnRvYXN0VGltZXIgPSBkdXJhdGlvbjtcbiAgfVxuXG4gIHByaXZhdGUgYWRkRmxvYXRpbmdUZXh0KG54OiBudW1iZXIsIG55OiBudW1iZXIsIHRleHQ6IHN0cmluZywgY29sb3I6IHN0cmluZyk6IHZvaWQge1xuICAgIHRoaXMuc3RhdGUuZmxvYXRpbmdUZXh0cy5wdXNoKHtcbiAgICAgIGlkOiB0aGlzLm5leHRJZCgnZnQnKSxcbiAgICAgIG54LFxuICAgICAgbnk6IG55IC0gMC4wNCxcbiAgICAgIHRleHQsXG4gICAgICBjb2xvcixcbiAgICAgIGFnZTogMCxcbiAgICAgIGR1cmF0aW9uOiAxLjcsXG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgaXNOb2RlQmxvY2tlZEJ5TG9namFtKG5vZGVJZDogTm9kZUlkKTogYm9vbGVhbiB7XG4gICAgaWYgKG5vZGVJZCA9PT0gJ2NvYXN0YWwnKSByZXR1cm4gZmFsc2U7XG4gICAgY29uc3QgYWRqYWNlbnQgPSB0aGlzLnN0YXRlLnJvdXRlcy5maWx0ZXIoKHIpID0+IHIuZnJvbSA9PT0gbm9kZUlkIHx8IHIudG8gPT09IG5vZGVJZCk7XG4gICAgcmV0dXJuIGFkamFjZW50Lmxlbmd0aCA+IDAgJiYgYWRqYWNlbnQuZXZlcnkoKHIpID0+IHIubG9namFtbWVkKTtcbiAgfVxuXG4gIHB1YmxpYyBnZXRMb2dqYW1tZWRSb3V0ZUZvck5vZGUobm9kZUlkOiBOb2RlSWQpOiBSb3V0ZUVkZ2UgfCB1bmRlZmluZWQge1xuICAgIHJldHVybiB0aGlzLnN0YXRlLnJvdXRlcy5maW5kKChyKSA9PiByLmxvZ2phbW1lZCAmJiAoci5mcm9tID09PSBub2RlSWQgfHwgci50byA9PT0gbm9kZUlkKSk7XG4gIH1cblxuICBwdWJsaWMgZGVwbG95TWFudWFsKHJlc291cmNlOiBSZXNvdXJjZVR5cGUsIG5vZGVJZD86IE5vZGVJZCk6IGJvb2xlYW4ge1xuICAgIGlmICh0aGlzLnN0YXRlLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMuc3RhdGUucGF1c2VkKSByZXR1cm4gZmFsc2U7XG4gICAgY29uc3QgdGFyZ2V0SWQgPSBub2RlSWQgPz8gdGhpcy5zdGF0ZS5zZWxlY3RlZE5vZGVJZDtcbiAgICBjb25zdCBub2RlID0gdGhpcy5nZXROb2RlKHRhcmdldElkKTtcblxuICAgIGlmICh0aGlzLnN0YXRlLnN0b2Nrc1tyZXNvdXJjZV0gPD0gMCkge1xuICAgICAgdGhpcy5zaG93VG9hc3QoYE5vICR7UkVTT1VSQ0VfTUVUQVtyZXNvdXJjZV0ubGFiZWx9IGluIHN0b2NrIFx1MjAxNCBhd2FpdCBzaGlwbWVudGAsICd3YXJuJywgMi40KTtcbiAgICAgIHJldHVybiBmYWxzZTtcbiAgICB9XG5cbiAgICBpZiAodGhpcy5pc05vZGVCbG9ja2VkQnlMb2dqYW0odGFyZ2V0SWQpKSB7XG4gICAgICB0aGlzLnNob3dUb2FzdChgQWxsIHJvdXRlcyB0byAke25vZGUuc2hvcnROYW1lfSBsb2dqYW1tZWQhIENsZWFyIGEgcm91dGUgZmlyc3QuYCwgJ2FsZXJ0JywgMy4wKTtcbiAgICAgIHJldHVybiBmYWxzZTtcbiAgICB9XG5cbiAgICB0aGlzLnN0YXRlLnN0b2Nrc1tyZXNvdXJjZV0gLT0gMTtcbiAgICB0aGlzLmRpc3BhdGNoU3VwcGx5UGFja2V0KCdjb2FzdGFsJywgdGFyZ2V0SWQsIHJlc291cmNlLCBmYWxzZSk7XG4gICAgdGhpcy5hcHBseVJlc291cmNlRWZmZWN0KG5vZGUsIHJlc291cmNlLCBmYWxzZSk7XG4gICAgdGhpcy5zdGF0ZS5zY29yZSArPSAzNTtcbiAgICBpZiAobm9kZS52dWxuZXJhYmxlKSB7XG4gICAgICB0aGlzLnN0YXRlLmVxdWl0eSA9IE1hdGgubWluKDEwMCwgdGhpcy5zdGF0ZS5lcXVpdHkgKyAyKTtcbiAgICB9XG4gICAgdGhpcy5jYi5vbkRlcGxveT8uKCk7XG4gICAgdGhpcy5zaG93VG9hc3QoYERlcGxveWVkICR7UkVTT1VSQ0VfTUVUQVtyZXNvdXJjZV0ubGFiZWx9IHRvICR7bm9kZS5uYW1lfWAsICdpbmZvJywgMi4yKTtcbiAgICB0aGlzLnJlY29tcHV0ZUdsb2JhbFRyYW5zbWlzc2lvbih0aGlzLnN0YXRlKTtcbiAgICB0aGlzLmNoZWNrV2luTG9zcygpO1xuICAgIHJldHVybiB0cnVlO1xuICB9XG5cbiAgcHJpdmF0ZSBkaXNwYXRjaFN1cHBseVBhY2tldChmcm9tOiBOb2RlSWQsIHRvOiBOb2RlSWQsIHJlc291cmNlOiBSZXNvdXJjZVR5cGUsIGNvcnJ1cHRlZDogYm9vbGVhbik6IHZvaWQge1xuICAgIGNvbnN0IHN0YXJ0SWQ6IE5vZGVJZCA9IGZyb20gPT09IHRvID8gJ2hpZ2hsYW5kJyA6IGZyb207XG4gICAgdGhpcy5zdGF0ZS5wYWNrZXRzLnB1c2goe1xuICAgICAgaWQ6IHRoaXMubmV4dElkKCdwa3QnKSxcbiAgICAgIGZyb206IHN0YXJ0SWQsXG4gICAgICB0byxcbiAgICAgIHJlc291cmNlLFxuICAgICAgcHJvZ3Jlc3M6IDAsXG4gICAgICBjb3JydXB0ZWQsXG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIGFwcGx5UmVzb3VyY2VFZmZlY3Qobm9kZTogVHJvcGljYWxOb2RlLCByZXNvdXJjZTogUmVzb3VyY2VUeXBlLCBjb3JydXB0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICBpZiAoY29ycnVwdGVkKSB7XG4gICAgICAvLyBUcmVhdG1lbnQgZmFpbHVyZSFcbiAgICAgIG5vZGUuaW5mZWN0aW9uID0gTWF0aC5taW4oMTAwLCBub2RlLmluZmVjdGlvbiArIDE1KTtcbiAgICAgIG5vZGUuZmV2ZXJQdWxzZSA9IDEuMDtcbiAgICAgIG5vZGUuc3RhYmlsaXplZCA9IGZhbHNlO1xuICAgICAgdGhpcy5zdGF0ZS5jb3JydXB0ZWREZXBsb3llZCArPSAxO1xuICAgICAgdGhpcy5zdGF0ZS5lcXVpdHkgPSBNYXRoLm1heCgwLCB0aGlzLnN0YXRlLmVxdWl0eSAtIDcpO1xuICAgICAgdGhpcy5zdGF0ZS5vdXRicmVha1Jpc2sgPSBNYXRoLm1pbigxMDAsIHRoaXMuc3RhdGUub3V0YnJlYWtSaXNrICsgOCk7XG4gICAgICB0aGlzLmFkZEZsb2F0aW5nVGV4dChub2RlLm54LCBub2RlLm55LCAnQ09VTlRFUkZFSVQhICsxNSUgQ0FTRVMnLCAnI2ZiNTY1NicpO1xuICAgICAgdGhpcy5jYi5vbkZldmVyU3Bpa2U/LigpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIG5vZGUuc2hpZWxkUHVsc2UgPSAxLjA7XG4gICAgaWYgKHJlc291cmNlID09PSAnYW50aW1hbGFyaWFscycpIHtcbiAgICAgIG5vZGUuaW5mZWN0aW9uID0gTWF0aC5tYXgoMCwgbm9kZS5pbmZlY3Rpb24gLSAyNik7XG4gICAgICBub2RlLmFudGltYWxhcmlhbFRpbWVyID0gTWF0aC5tYXgobm9kZS5hbnRpbWFsYXJpYWxUaW1lciwgMTgpO1xuICAgICAgLy8gUHVzaCBiYWNrIGltbWluZW50IFJCQyBidXJzdCBzbGlnaHRseSBpZiBpbiBmZXZlciB3aW5kb3dcbiAgICAgIGlmIChub2RlLmh1bWFuUGhhc2UgPiAwLjcyKSB7XG4gICAgICAgIG5vZGUuaHVtYW5QaGFzZSA9IE1hdGgubWF4KDAuMjUsIG5vZGUuaHVtYW5QaGFzZSAtIDAuMzIpO1xuICAgICAgfVxuICAgICAgdGhpcy5hZGRGbG9hdGluZ1RleHQobm9kZS5ueCwgbm9kZS5ueSwgJ1JCQyBDWUNMRSBESVNSVVBURUQnLCAnIzM4YmRmOCcpO1xuICAgIH0gZWxzZSBpZiAocmVzb3VyY2UgPT09ICdiZWRuZXRzJykge1xuICAgICAgbm9kZS5pbmZlY3Rpb24gPSBNYXRoLm1heCgwLCBub2RlLmluZmVjdGlvbiAtIDEwKTtcbiAgICAgIG5vZGUudmVjdG9yTG9hZCA9IE1hdGgubWF4KDAsIG5vZGUudmVjdG9yTG9hZCAtIDE0KTtcbiAgICAgIG5vZGUuYmVkbmV0VGltZXIgPSBNYXRoLm1heChub2RlLmJlZG5ldFRpbWVyLCAyNCk7XG4gICAgICB0aGlzLmFkZEZsb2F0aW5nVGV4dChub2RlLm54LCBub2RlLm55LCAnQkVEIE5FVFMgU0hJRUxERUQnLCAnIzJkZDRiZicpO1xuICAgIH0gZWxzZSBpZiAocmVzb3VyY2UgPT09ICd2ZWN0b3InKSB7XG4gICAgICBub2RlLnZlY3RvckxvYWQgPSBNYXRoLm1heCgwLCBub2RlLnZlY3RvckxvYWQgLSAzNCk7XG4gICAgICBub2RlLnZlY3RvckNvbnRyb2xUaW1lciA9IE1hdGgubWF4KG5vZGUudmVjdG9yQ29udHJvbFRpbWVyLCAyMCk7XG4gICAgICBpZiAobm9kZS52ZWN0b3JQaGFzZSA+IDAuNikge1xuICAgICAgICBub2RlLnZlY3RvclBoYXNlID0gMC4yO1xuICAgICAgfVxuICAgICAgdGhpcy5hZGRGbG9hdGluZ1RleHQobm9kZS5ueCwgbm9kZS5ueSwgJ1ZFQ1RPUiBCUkVFRElORyBDVVQnLCAnI2EzZTYzNScpO1xuICAgIH1cblxuICAgIHRoaXMuY2hlY2tOb2RlU3RhYmlsaXphdGlvbihub2RlKTtcbiAgfVxuXG4gIHByaXZhdGUgY2hlY2tOb2RlU3RhYmlsaXphdGlvbihub2RlOiBUcm9waWNhbE5vZGUpOiB2b2lkIHtcbiAgICBjb25zdCB3YXNTdGFiaWxpemVkID0gbm9kZS5zdGFiaWxpemVkO1xuICAgIGlmIChub2RlLmluZmVjdGlvbiA8PSA0ICYmIG5vZGUudmVjdG9yTG9hZCA8PSAxNikge1xuICAgICAgbm9kZS5pbmZlY3Rpb24gPSAwO1xuICAgICAgbm9kZS52ZWN0b3JMb2FkID0gTWF0aC5taW4obm9kZS52ZWN0b3JMb2FkLCAxMCk7XG4gICAgICBub2RlLnN0YWJpbGl6ZWQgPSB0cnVlO1xuICAgICAgaWYgKCF3YXNTdGFiaWxpemVkKSB7XG4gICAgICAgIHRoaXMuc3RhdGUuc2NvcmUgKz0gMTgwO1xuICAgICAgICB0aGlzLmFkZEZsb2F0aW5nVGV4dChub2RlLm54LCBub2RlLm55IC0gMC4wMywgYCR7bm9kZS5zaG9ydE5hbWUudG9VcHBlckNhc2UoKX0gU1RBQklMSVpFRCFgLCAnIzJkZDRiZicpO1xuICAgICAgICB0aGlzLmNiLm9uU3RhYmlsaXplZD8uKCk7XG4gICAgICB9XG4gICAgfSBlbHNlIGlmIChub2RlLmluZmVjdGlvbiA+PSAxNCB8fCBub2RlLnZlY3RvckxvYWQgPj0gMzQpIHtcbiAgICAgIG5vZGUuc3RhYmlsaXplZCA9IGZhbHNlO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBjbGVhckxvZ2phbShyb3V0ZUlkOiBzdHJpbmcpOiBib29sZWFuIHtcbiAgICBpZiAodGhpcy5zdGF0ZS5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLnN0YXRlLnBhdXNlZCkgcmV0dXJuIGZhbHNlO1xuICAgIGNvbnN0IHJvdXRlID0gdGhpcy5zdGF0ZS5yb3V0ZXMuZmluZCgocikgPT4gci5pZCA9PT0gcm91dGVJZCk7XG4gICAgaWYgKCFyb3V0ZSB8fCAhcm91dGUubG9namFtbWVkKSByZXR1cm4gZmFsc2U7XG5cbiAgICByb3V0ZS5sb2dqYW1tZWQgPSBmYWxzZTtcbiAgICByb3V0ZS5sb2dqYW1UaW1lciA9IDA7XG4gICAgdGhpcy5zdGF0ZS5sb2dqYW1zQ2xlYXJlZCArPSAxO1xuICAgIHRoaXMuc3RhdGUuc2NvcmUgKz0gNjU7XG5cbiAgICBjb25zdCBhID0gdGhpcy5nZXROb2RlKHJvdXRlLmZyb20pO1xuICAgIGNvbnN0IGIgPSB0aGlzLmdldE5vZGUocm91dGUudG8pO1xuICAgIHRoaXMuYWRkRmxvYXRpbmdUZXh0KChhLm54ICsgYi5ueCkgKiAwLjUsIChhLm55ICsgYi5ueSkgKiAwLjUsICdST1VURSBDTEVBUkVEIScsICcjZmJiZjI0Jyk7XG4gICAgdGhpcy5jYi5vbkNsZWFyTG9namFtPy4oKTtcbiAgICB0aGlzLnNob3dUb2FzdChgQ2xlYXJlZCBsb2dqYW0gb24gJHtyb3V0ZS5sYWJlbH1gLCAnaW5mbycsIDIuNCk7XG4gICAgdGhpcy51cGRhdGVTaGlwbWVudFBhdXNlZFN0YXRlKCk7XG4gICAgcmV0dXJuIHRydWU7XG4gIH1cblxuICBwdWJsaWMgaGFuZGxlUHJvcG9zYWxBY3Rpb24ocHJvcG9zYWxJZDogc3RyaW5nLCBhY3Rpb246ICdhcHByb3ZlJyB8ICdhdWRpdCcgfCAnb3ZlcnJpZGUnKTogYm9vbGVhbiB7XG4gICAgaWYgKHRoaXMuc3RhdGUuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5zdGF0ZS5wYXVzZWQpIHJldHVybiBmYWxzZTtcbiAgICBjb25zdCBpZHggPSB0aGlzLnN0YXRlLnByb3Bvc2Fscy5maW5kSW5kZXgoKHApID0+IHAuaWQgPT09IHByb3Bvc2FsSWQpO1xuICAgIGlmIChpZHggPT09IC0xKSByZXR1cm4gZmFsc2U7XG5cbiAgICBjb25zdCBwcm9wID0gdGhpcy5zdGF0ZS5wcm9wb3NhbHNbaWR4XTtcbiAgICBjb25zdCB0YXJnZXROb2RlID0gdGhpcy5nZXROb2RlKHByb3AudGFyZ2V0Tm9kZUlkKTtcblxuICAgIGlmIChhY3Rpb24gPT09ICdhcHByb3ZlJykge1xuICAgICAgdGhpcy5zdGF0ZS5wcm9wb3NhbHMuc3BsaWNlKGlkeCwgMSk7XG4gICAgICBpZiAocHJvcC5raW5kID09PSAnZGVuaWFsJykge1xuICAgICAgICB0aGlzLmV4ZWN1dGVDYXJlRGVuaWFsKHRhcmdldE5vZGUpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgaWYgKHRoaXMuc3RhdGUuc3RvY2tzW3Byb3AucmVzb3VyY2VdID4gMCkge1xuICAgICAgICAgIHRoaXMuc3RhdGUuc3RvY2tzW3Byb3AucmVzb3VyY2VdIC09IDE7XG4gICAgICAgIH1cbiAgICAgICAgdGhpcy5kaXNwYXRjaFN1cHBseVBhY2tldCgnY29hc3RhbCcsIHRhcmdldE5vZGUuaWQsIHByb3AucmVzb3VyY2UsIHByb3AuY29ycnVwdGVkKTtcbiAgICAgICAgdGhpcy5hcHBseVJlc291cmNlRWZmZWN0KHRhcmdldE5vZGUsIHByb3AucmVzb3VyY2UsIHByb3AuY29ycnVwdGVkKTtcbiAgICAgICAgaWYgKHByb3AuY29ycnVwdGVkKSB7XG4gICAgICAgICAgdGhpcy5zaG93VG9hc3QoYFRyZWF0bWVudCBmYWlsdXJlIGF0ICR7dGFyZ2V0Tm9kZS5uYW1lfSEgVW5hdWRpdGVkIGJhdGNoIHdhcyBjb3JydXB0ZWQuYCwgJ2FsZXJ0JywgMy42KTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICB0aGlzLnN0YXRlLnNjb3JlICs9IDU1O1xuICAgICAgICAgIHRoaXMuY2Iub25BcHByb3ZlPy4oKTtcbiAgICAgICAgICB0aGlzLnNob3dUb2FzdChgQXBwcm92ZWQgJHtSRVNPVVJDRV9NRVRBW3Byb3AucmVzb3VyY2VdLmxhYmVsfSB0byAke3RhcmdldE5vZGUuc2hvcnROYW1lfWAsICdpbmZvJywgMi4yKTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH0gZWxzZSBpZiAoYWN0aW9uID09PSAnYXVkaXQnKSB7XG4gICAgICBpZiAocHJvcC5raW5kID09PSAnZGVuaWFsJykge1xuICAgICAgICAvLyBBdWRpdGluZyBhIGNhcmUgZGVuaWFsIGZsYWdzIGFsZ29yaXRobWljIGJpYXMgYW5kIHJldmVyc2VzIGl0IGNsZWFubHlcbiAgICAgICAgdGhpcy5zdGF0ZS5wcm9wb3NhbHMuc3BsaWNlKGlkeCwgMSk7XG4gICAgICAgIHRoaXMub3ZlcnJpZGVDYXJlRGVuaWFsKHRhcmdldE5vZGUsIHRydWUpO1xuICAgICAgfSBlbHNlIGlmIChwcm9wLmNvcnJ1cHRlZCkge1xuICAgICAgICB0aGlzLnN0YXRlLnByb3Bvc2Fscy5zcGxpY2UoaWR4LCAxKTtcbiAgICAgICAgdGhpcy5zdGF0ZS5jb3JydXB0ZWRDYXVnaHQgKz0gMTtcbiAgICAgICAgdGhpcy5zdGF0ZS5zY29yZSArPSAxNjA7XG4gICAgICAgIHRoaXMuc3RhdGUuZXF1aXR5ID0gTWF0aC5taW4oMTAwLCB0aGlzLnN0YXRlLmVxdWl0eSArIDQpO1xuICAgICAgICAvLyBSZXBsYWNlIHdpdGggY2xlYW4gdmVyaWZpZWQgYmF0Y2ghXG4gICAgICAgIHRoaXMuZGlzcGF0Y2hTdXBwbHlQYWNrZXQoJ2NvYXN0YWwnLCB0YXJnZXROb2RlLmlkLCBwcm9wLnJlc291cmNlLCBmYWxzZSk7XG4gICAgICAgIHRoaXMuYXBwbHlSZXNvdXJjZUVmZmVjdCh0YXJnZXROb2RlLCBwcm9wLnJlc291cmNlLCBmYWxzZSk7XG4gICAgICAgIHRoaXMuYWRkRmxvYXRpbmdUZXh0KHRhcmdldE5vZGUubngsIHRhcmdldE5vZGUubnkgLSAwLjA0LCAnQkFEIEJBVENIIFBVUkdFRCEnLCAnI2ZiYmYyNCcpO1xuICAgICAgICB0aGlzLmNiLm9uQXVkaXRDYXRjaD8uKCk7XG4gICAgICAgIHRoaXMuc2hvd1RvYXN0KGBBdWRpdCBjYXVnaHQgY29ycnVwdGVkIGxvdCAoJHtwcm9wLmJhdGNoQ29kZX0pISBWZXJpZmllZCByZXBsYWNlbWVudCBzZW50LmAsICdpbmZvJywgMy40KTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMuc3RhdGUucHJvcG9zYWxzLnNwbGljZShpZHgsIDEpO1xuICAgICAgICBpZiAodGhpcy5zdGF0ZS5zdG9ja3NbcHJvcC5yZXNvdXJjZV0gPiAwKSB7XG4gICAgICAgICAgdGhpcy5zdGF0ZS5zdG9ja3NbcHJvcC5yZXNvdXJjZV0gLT0gMTtcbiAgICAgICAgfVxuICAgICAgICB0aGlzLnN0YXRlLnNjb3JlICs9IDcwO1xuICAgICAgICB0aGlzLmRpc3BhdGNoU3VwcGx5UGFja2V0KCdjb2FzdGFsJywgdGFyZ2V0Tm9kZS5pZCwgcHJvcC5yZXNvdXJjZSwgZmFsc2UpO1xuICAgICAgICB0aGlzLmFwcGx5UmVzb3VyY2VFZmZlY3QodGFyZ2V0Tm9kZSwgcHJvcC5yZXNvdXJjZSwgZmFsc2UpO1xuICAgICAgICB0aGlzLmNiLm9uQXVkaXRDbGVhbj8uKCk7XG4gICAgICAgIHRoaXMuc2hvd1RvYXN0KGBBdWRpdCB2ZXJpZmllZCBjbGVhbiBsb3QgKCR7cHJvcC5iYXRjaENvZGV9KSBcdTIwMTQgZGVwbG95ZWQgdG8gJHt0YXJnZXROb2RlLnNob3J0TmFtZX1gLCAnaW5mbycsIDIuNCk7XG4gICAgICB9XG4gICAgfSBlbHNlIGlmIChhY3Rpb24gPT09ICdvdmVycmlkZScpIHtcbiAgICAgIHRoaXMuc3RhdGUucHJvcG9zYWxzLnNwbGljZShpZHgsIDEpO1xuICAgICAgaWYgKHByb3Aua2luZCA9PT0gJ2RlbmlhbCcpIHtcbiAgICAgICAgdGhpcy5vdmVycmlkZUNhcmVEZW5pYWwodGFyZ2V0Tm9kZSwgZmFsc2UpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgLy8gUmVkaXJlY3QgZGlzcGF0Y2ggdG8gc2VsZWN0ZWQgbm9kZSAob3IgaGlnaGVzdC1uZWVkIHZ1bG5lcmFibGUgbm9kZSBpZiBzYW1lKVxuICAgICAgICBsZXQgcmVkaXJlY3RUYXJnZXQgPSB0aGlzLmdldE5vZGUodGhpcy5zdGF0ZS5zZWxlY3RlZE5vZGVJZCk7XG4gICAgICAgIGlmIChyZWRpcmVjdFRhcmdldC5pZCA9PT0gdGFyZ2V0Tm9kZS5pZCkge1xuICAgICAgICAgIGNvbnN0IGFsdCA9IHRoaXMuc3RhdGUubm9kZXNcbiAgICAgICAgICAgIC5maWx0ZXIoKG4pID0+IG4uaWQgIT09IHRhcmdldE5vZGUuaWQgJiYgIW4uc3RhYmlsaXplZClcbiAgICAgICAgICAgIC5zb3J0KChhLCBiKSA9PiAoYi52dWxuZXJhYmxlID8gMjAgOiAwKSArIGIuaW5mZWN0aW9uIC0gKChhLnZ1bG5lcmFibGUgPyAyMCA6IDApICsgYS5pbmZlY3Rpb24pKVswXTtcbiAgICAgICAgICBpZiAoYWx0KSByZWRpcmVjdFRhcmdldCA9IGFsdDtcbiAgICAgICAgfVxuICAgICAgICBpZiAodGhpcy5zdGF0ZS5zdG9ja3NbcHJvcC5yZXNvdXJjZV0gPiAwKSB7XG4gICAgICAgICAgdGhpcy5zdGF0ZS5zdG9ja3NbcHJvcC5yZXNvdXJjZV0gLT0gMTtcbiAgICAgICAgfVxuICAgICAgICAvLyBPdmVycmlkaW5nIGFsc28gdXNlcyBjbGVhbiB2ZXR0ZWQgc3RvY2tcbiAgICAgICAgdGhpcy5kaXNwYXRjaFN1cHBseVBhY2tldCgnY29hc3RhbCcsIHJlZGlyZWN0VGFyZ2V0LmlkLCBwcm9wLnJlc291cmNlLCBmYWxzZSk7XG4gICAgICAgIHRoaXMuYXBwbHlSZXNvdXJjZUVmZmVjdChyZWRpcmVjdFRhcmdldCwgcHJvcC5yZXNvdXJjZSwgZmFsc2UpO1xuICAgICAgICB0aGlzLnN0YXRlLnNjb3JlICs9IDg1O1xuICAgICAgICBpZiAocmVkaXJlY3RUYXJnZXQudnVsbmVyYWJsZSkge1xuICAgICAgICAgIHRoaXMuc3RhdGUuZXF1aXR5ID0gTWF0aC5taW4oMTAwLCB0aGlzLnN0YXRlLmVxdWl0eSArIDQpO1xuICAgICAgICB9XG4gICAgICAgIHRoaXMuY2Iub25PdmVycmlkZT8uKCk7XG4gICAgICAgIHRoaXMuc2hvd1RvYXN0KGBPdmVycmlkZGVuOiBSZWRpcmVjdGVkICR7UkVTT1VSQ0VfTUVUQVtwcm9wLnJlc291cmNlXS5sYWJlbH0gdG8gJHtyZWRpcmVjdFRhcmdldC5uYW1lfWAsICdpbmZvJywgMi44KTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICB0aGlzLnJlY29tcHV0ZUdsb2JhbFRyYW5zbWlzc2lvbih0aGlzLnN0YXRlKTtcbiAgICB0aGlzLmNoZWNrV2luTG9zcygpO1xuICAgIHJldHVybiB0cnVlO1xuICB9XG5cbiAgcHJpdmF0ZSBleGVjdXRlQ2FyZURlbmlhbChub2RlOiBUcm9waWNhbE5vZGUpOiB2b2lkIHtcbiAgICB0aGlzLnN0YXRlLmF1dG9tYXRlZERlbmlhbHMgKz0gMTtcbiAgICB0aGlzLnN0YXRlLmVxdWl0eSA9IE1hdGgubWF4KDAsIHRoaXMuc3RhdGUuZXF1aXR5IC0gMTgpO1xuICAgIG5vZGUuaW5mZWN0aW9uID0gTWF0aC5taW4oMTAwLCBub2RlLmluZmVjdGlvbiArIDExKTtcbiAgICBub2RlLnN0YWJpbGl6ZWQgPSBmYWxzZTtcbiAgICBub2RlLmZldmVyUHVsc2UgPSAwLjk7XG4gICAgdGhpcy5zdGF0ZS5vdXRicmVha1Jpc2sgPSBNYXRoLm1pbigxMDAsIHRoaXMuc3RhdGUub3V0YnJlYWtSaXNrICsgNyk7XG4gICAgdGhpcy5hZGRGbG9hdGluZ1RleHQobm9kZS5ueCwgbm9kZS5ueSwgJ0NBUkUgREVOSUVEISAtMTggRVFVSVRZJywgJyNmYjU2NTYnKTtcbiAgICB0aGlzLmNiLm9uRGVuaWFsQWxlcnQ/LigpO1xuICAgIHRoaXMuc2hvd1RvYXN0KGBBdXRvbWF0ZWQgY2FyZSBkZW5pYWwgZXhlY3V0ZWQgYXQgJHtub2RlLm5hbWV9ISBFcXVpdHkgZHJvcHBlZC5gLCAnYWxlcnQnLCAzLjYpO1xuICB9XG5cbiAgcHJpdmF0ZSBvdmVycmlkZUNhcmVEZW5pYWwobm9kZTogVHJvcGljYWxOb2RlLCB2aWFBdWRpdDogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMuc3RhdGUuZGVuaWFsc092ZXJyaWRkZW4gKz0gMTtcbiAgICB0aGlzLnN0YXRlLnNjb3JlICs9IDE0MDtcbiAgICB0aGlzLnN0YXRlLmVxdWl0eSA9IE1hdGgubWluKDEwMCwgdGhpcy5zdGF0ZS5lcXVpdHkgKyA2KTtcbiAgICBpZiAodGhpcy5zdGF0ZS5zdG9ja3MuYW50aW1hbGFyaWFscyA+IDApIHtcbiAgICAgIHRoaXMuc3RhdGUuc3RvY2tzLmFudGltYWxhcmlhbHMgLT0gMTtcbiAgICB9XG4gICAgdGhpcy5kaXNwYXRjaFN1cHBseVBhY2tldCgnY29hc3RhbCcsIG5vZGUuaWQsICdhbnRpbWFsYXJpYWxzJywgZmFsc2UpO1xuICAgIHRoaXMuYXBwbHlSZXNvdXJjZUVmZmVjdChub2RlLCAnYW50aW1hbGFyaWFscycsIGZhbHNlKTtcbiAgICBub2RlLmJlZG5ldFRpbWVyID0gTWF0aC5tYXgobm9kZS5iZWRuZXRUaW1lciwgMTApO1xuICAgIHRoaXMuYWRkRmxvYXRpbmdUZXh0KG5vZGUubngsIG5vZGUubnkgLSAwLjAzLCAnREVOSUFMIE9WRVJSSURERU4hJywgJyMzNGQzOTknKTtcbiAgICB0aGlzLmNiLm9uT3ZlcnJpZGU/LigpO1xuICAgIHRoaXMuc2hvd1RvYXN0KFxuICAgICAgdmlhQXVkaXRcbiAgICAgICAgPyBgQmlhcyBhdWRpdCBibG9ja2VkIGNhcmUgZGVuaWFsIFx1MjAxNCBlbWVyZ2VuY3kgbWVkcyBzZW50IHRvICR7bm9kZS5uYW1lfWBcbiAgICAgICAgOiBgT3ZlcnJvZGUgQUkgZGVuaWFsISBFbWVyZ2VuY3kgQW50aW1hbGFyaWFscyBkaXNwYXRjaGVkIHRvICR7bm9kZS5uYW1lfWAsXG4gICAgICAnaW5mbycsXG4gICAgICAzLjJcbiAgICApO1xuICB9XG5cbiAgcHJpdmF0ZSBzcGF3blByb3Bvc2FsKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnN0YXRlLnByb3Bvc2Fscy5sZW5ndGggPj0gTUFYX1BST1BPU0FMUykgcmV0dXJuO1xuICAgIGNvbnN0IGFjdGl2ZU5vZGVzID0gdGhpcy5zdGF0ZS5ub2Rlcy5maWx0ZXIoKG4pID0+ICFuLnN0YWJpbGl6ZWQpO1xuICAgIGNvbnN0IHBvb2wgPSBhY3RpdmVOb2Rlcy5sZW5ndGggPiAwID8gYWN0aXZlTm9kZXMgOiB0aGlzLnN0YXRlLm5vZGVzO1xuXG4gICAgLy8gRGVjaWRlIHByb3Bvc2FsIGFyY2hldHlwZTogZmlyc3QgMyBwcm9wb3NhbHMgaW50cm9kdWNlIGFsbCAzIG1lY2hhbmljcyBjbGVhbmx5XG4gICAgY29uc3QgcE51bSA9IHRoaXMucHJvcG9zYWxDb3VudGVyKys7XG4gICAgY29uc3Qgcm9sbCA9IHRoaXMucmFuZCgpO1xuICAgIGNvbnN0IHZ1bG5lcmFibGVBY3RpdmUgPSBwb29sLmZpbHRlcigobikgPT4gbi52dWxuZXJhYmxlKTtcbiAgICBjb25zdCBhbHJlYWR5SGFzRGVuaWFsID0gdGhpcy5zdGF0ZS5wcm9wb3NhbHMuc29tZSgocCkgPT4gcC5raW5kID09PSAnZGVuaWFsJyk7XG5cbiAgICBjb25zdCBmb3JjZURlbmlhbCA9IHBOdW0gPT09IDE7XG4gICAgY29uc3QgZm9yY2VDb3JydXB0ZWQgPSBwTnVtID09PSAyO1xuICAgIGNvbnN0IGZvcmNlQ2xlYW4gPSBwTnVtID09PSAwO1xuXG4gICAgaWYgKChmb3JjZURlbmlhbCB8fCAoIWZvcmNlQ2xlYW4gJiYgIWZvcmNlQ29ycnVwdGVkICYmIHJvbGwgPCAwLjM0KSkgJiYgdnVsbmVyYWJsZUFjdGl2ZS5sZW5ndGggPiAwICYmICFhbHJlYWR5SGFzRGVuaWFsKSB7XG4gICAgICBjb25zdCB0YXJnZXQgPSB2dWxuZXJhYmxlQWN0aXZlW01hdGguZmxvb3IodGhpcy5yYW5kKCkgKiB2dWxuZXJhYmxlQWN0aXZlLmxlbmd0aCldO1xuICAgICAgY29uc3QgcmF0aW9uYWxlID0gREVOSUFMX1JBVElPTkFMRVNbTWF0aC5mbG9vcih0aGlzLnJhbmQoKSAqIERFTklBTF9SQVRJT05BTEVTLmxlbmd0aCldO1xuICAgICAgY29uc3QgcHJvcDogQUlQcm9wb3NhbCA9IHtcbiAgICAgICAgaWQ6IHRoaXMubmV4dElkKCdwcm9wJyksXG4gICAgICAgIGtpbmQ6ICdkZW5pYWwnLFxuICAgICAgICB0YXJnZXROb2RlSWQ6IHRhcmdldC5pZCxcbiAgICAgICAgcmVzb3VyY2U6ICdhbnRpbWFsYXJpYWxzJyxcbiAgICAgICAgY29ycnVwdGVkOiBmYWxzZSxcbiAgICAgICAgYXVkaXRlZDogZmFsc2UsXG4gICAgICAgIGhlYWRsaW5lOiBgQUkgU3VnZ2VzdHM6IERlbnkgY2FyZSB0byAke3RhcmdldC5uYW1lfWAsXG4gICAgICAgIHJhdGlvbmFsZSxcbiAgICAgICAgYmF0Y2hDb2RlOiAnQVVUTy1UUklBR0UnLFxuICAgICAgICBmbGFnVGV4dDogJ1ZVTE5FUkFCTEUgQ0xJTklDIFx1MjAyMiBPVkVSUklERSBUTyBQUk9URUNUIEVRVUlUWScsXG4gICAgICAgIHRpbWVMZWZ0OiAyNSxcbiAgICAgICAgbWF4VGltZTogMjUsXG4gICAgICB9O1xuICAgICAgdGhpcy5zdGF0ZS5wcm9wb3NhbHMucHVzaChwcm9wKTtcbiAgICAgIHRoaXMuY2Iub25EZW5pYWxBbGVydD8uKCk7XG4gICAgICB0aGlzLnNob3dUb2FzdChgQWxlcnQ6IEFJIHByb3Bvc2VkIGNhcmUgZGVuaWFsIGF0ICR7dGFyZ2V0LnNob3J0TmFtZX0hYCwgJ2FsZXJ0JywgMi44KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBjb25zdCB0YXJnZXQgPSBwb29sW01hdGguZmxvb3IodGhpcy5yYW5kKCkgKiBwb29sLmxlbmd0aCldO1xuICAgIC8vIENob29zZSByZXNvdXJjZSBhbGlnbmVkIHdpdGggbm9kZSdzIGN1cnJlbnQgbmVlZFxuICAgIGxldCByZXNvdXJjZTogUmVzb3VyY2VUeXBlID0gJ2FudGltYWxhcmlhbHMnO1xuICAgIGlmICh0YXJnZXQudmVjdG9yTG9hZCA+IHRhcmdldC5pbmZlY3Rpb24gKyAxMikge1xuICAgICAgcmVzb3VyY2UgPSB0aGlzLnJhbmQoKSA8IDAuNTUgPyAndmVjdG9yJyA6ICdiZWRuZXRzJztcbiAgICB9IGVsc2UgaWYgKHRoaXMucmFuZCgpIDwgMC4zMikge1xuICAgICAgcmVzb3VyY2UgPSAnYmVkbmV0cyc7XG4gICAgfVxuXG4gICAgY29uc3QgY29ycnVwdGVkID0gZm9yY2VDb3JydXB0ZWQgfHwgKCFmb3JjZUNsZWFuICYmIHJvbGwgPj0gMC4zNCAmJiByb2xsIDwgMC42OCk7XG4gICAgY29uc3QgYmF0Y2hOdW0gPSBNYXRoLmZsb29yKDEwMCArIHRoaXMucmFuZCgpICogODk5KTtcbiAgICBjb25zdCBiYXRjaENvZGUgPSBjb3JydXB0ZWQgPyBgTE9ULSR7YmF0Y2hOdW19WGAgOiBgV0hPLSR7YmF0Y2hOdW19YDtcbiAgICBjb25zdCBmbGFnVGV4dCA9IGNvcnJ1cHRlZFxuICAgICAgPyBDT1JSVVBURURfQ0xVRVNbTWF0aC5mbG9vcih0aGlzLnJhbmQoKSAqIENPUlJVUFRFRF9DTFVFUy5sZW5ndGgpXVxuICAgICAgOiBDTEVBTl9CQVRDSF9OT1RFU1tNYXRoLmZsb29yKHRoaXMucmFuZCgpICogQ0xFQU5fQkFUQ0hfTk9URVMubGVuZ3RoKV07XG5cbiAgICBjb25zdCBwcm9wOiBBSVByb3Bvc2FsID0ge1xuICAgICAgaWQ6IHRoaXMubmV4dElkKCdwcm9wJyksXG4gICAgICBraW5kOiAnZGlzcGF0Y2gnLFxuICAgICAgdGFyZ2V0Tm9kZUlkOiB0YXJnZXQuaWQsXG4gICAgICByZXNvdXJjZSxcbiAgICAgIGNvcnJ1cHRlZCxcbiAgICAgIGF1ZGl0ZWQ6IGZhbHNlLFxuICAgICAgaGVhZGxpbmU6IGBBSSBTdWdnZXN0czogU2VuZCAke1JFU09VUkNFX01FVEFbcmVzb3VyY2VdLmxhYmVsfSB0byAke3RhcmdldC5uYW1lfWAsXG4gICAgICByYXRpb25hbGU6IGNvcnJ1cHRlZFxuICAgICAgICA/IGBFeHBlZGl0ZWQgYnJva2VyIHNoaXBtZW50IFx1MjAyMiBTdXNwZWN0IHRlbGVtZXRyeSBmbGFnZ2VkYFxuICAgICAgICA6IGBUYXJnZXRlZCAke1JFU09VUkNFX01FVEFbcmVzb3VyY2VdLnNob3J0TGFiZWwudG9Mb3dlckNhc2UoKX0gYWxsb2NhdGlvbiB0byBkaXNydXB0IGFjdGl2ZSByaW5nYCxcbiAgICAgIGJhdGNoQ29kZSxcbiAgICAgIGZsYWdUZXh0LFxuICAgICAgdGltZUxlZnQ6IDI2LFxuICAgICAgbWF4VGltZTogMjYsXG4gICAgfTtcblxuICAgIHRoaXMuc3RhdGUucHJvcG9zYWxzLnB1c2gocHJvcCk7XG4gIH1cblxuICBwcml2YXRlIHNwYXduTG9namFtKCk6IHZvaWQge1xuICAgIGNvbnN0IGNsZWFyUm91dGVzID0gdGhpcy5zdGF0ZS5yb3V0ZXMuZmlsdGVyKChyKSA9PiAhci5sb2dqYW1tZWQpO1xuICAgIGlmIChjbGVhclJvdXRlcy5sZW5ndGggPD0gMikgcmV0dXJuOyAvLyBrZWVwIG1hcCBzb2x2YWJsZSAmIG5ldmVyIGphbSBldmVyeXRoaW5nIGF0IG9uY2VcblxuICAgIC8vIFByZWZlciByb3V0ZXMgY29ubmVjdGVkIHRvIGNvYXN0YWwgb3Igcml2ZXJiZWQgc28gbG9namFtcyBmZWVsIGltcGFjdGZ1bFxuICAgIGNvbnN0IHdlaWdodGVkID0gY2xlYXJSb3V0ZXMuZmlsdGVyKChyKSA9PiByLmZyb20gPT09ICdjb2FzdGFsJyB8fCByLnRvID09PSAncml2ZXJiZWQnKTtcbiAgICBjb25zdCBzb3VyY2UgPSB3ZWlnaHRlZC5sZW5ndGggPiAwICYmIHRoaXMucmFuZCgpIDwgMC43ID8gd2VpZ2h0ZWQgOiBjbGVhclJvdXRlcztcbiAgICBjb25zdCBwaWNrZWQgPSBzb3VyY2VbTWF0aC5mbG9vcih0aGlzLnJhbmQoKSAqIHNvdXJjZS5sZW5ndGgpXTtcblxuICAgIHBpY2tlZC5sb2dqYW1tZWQgPSB0cnVlO1xuICAgIHBpY2tlZC5sb2dqYW1UaW1lciA9IDA7XG4gICAgdGhpcy5jYi5vbkxvZ2phbT8uKCk7XG4gICAgdGhpcy51cGRhdGVTaGlwbWVudFBhdXNlZFN0YXRlKCk7XG4gICAgdGhpcy5zaG93VG9hc3QoYFN1cHBseSBMb2dqYW0gb24gJHtwaWNrZWQubGFiZWx9ISBUYXAgYmFycmljYWRlIHRvIGNsZWFyLmAsICd3YXJuJywgMy40KTtcbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlU2hpcG1lbnRQYXVzZWRTdGF0ZSgpOiB2b2lkIHtcbiAgICBjb25zdCBqYW1tZWRDb3VudCA9IHRoaXMuc3RhdGUucm91dGVzLmZpbHRlcigocikgPT4gci5sb2dqYW1tZWQpLmxlbmd0aDtcbiAgICB0aGlzLnN0YXRlLnNoaXBtZW50UGF1c2VkID0gamFtbWVkQ291bnQgPj0gMjtcbiAgfVxuXG4gIHB1YmxpYyBzdGVwKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICAvLyBDbGFtcCBkdCBmb3Igc3RhYmlsaXR5XG4gICAgY29uc3Qgc2FmZUR0ID0gTWF0aC5taW4oTWF0aC5tYXgoZHQsIDApLCAwLjEpO1xuXG4gICAgLy8gU3VidGxlIGxpdmUgYmFja2dyb3VuZCBhbmltYXRpb24gb24gdGl0bGUgc2NyZWVuXG4gICAgaWYgKHRoaXMuc3RhdGUuc2NyZWVuID09PSAndGl0bGUnKSB7XG4gICAgICBmb3IgKGNvbnN0IG5vZGUgb2YgdGhpcy5zdGF0ZS5ub2Rlcykge1xuICAgICAgICBub2RlLmh1bWFuUGhhc2UgPSAobm9kZS5odW1hblBoYXNlICsgc2FmZUR0IC8gbm9kZS5odW1hbkN5Y2xlRHVyYXRpb24pICUgMTtcbiAgICAgICAgbm9kZS52ZWN0b3JQaGFzZSA9IChub2RlLnZlY3RvclBoYXNlICsgc2FmZUR0IC8gbm9kZS52ZWN0b3JDeWNsZUR1cmF0aW9uKSAlIDE7XG4gICAgICB9XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgaWYgKHRoaXMuc3RhdGUuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5zdGF0ZS5wYXVzZWQpIHJldHVybjtcblxuICAgIHRoaXMuc3RhdGUuZWxhcHNlZCArPSBzYWZlRHQ7XG4gICAgdGhpcy5zdGF0ZS50aW1lUmVtYWluaW5nID0gTWF0aC5tYXgoMCwgdGhpcy5zdGF0ZS50aW1lUmVtYWluaW5nIC0gc2FmZUR0KTtcblxuICAgIGlmICh0aGlzLnN0YXRlLnRvYXN0VGltZXIgPiAwKSB7XG4gICAgICB0aGlzLnN0YXRlLnRvYXN0VGltZXIgPSBNYXRoLm1heCgwLCB0aGlzLnN0YXRlLnRvYXN0VGltZXIgLSBzYWZlRHQpO1xuICAgIH1cblxuICAgIC8vIFVwZGF0ZSBmbG9hdGluZyB0ZXh0c1xuICAgIGZvciAobGV0IGkgPSB0aGlzLnN0YXRlLmZsb2F0aW5nVGV4dHMubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IGZ0ID0gdGhpcy5zdGF0ZS5mbG9hdGluZ1RleHRzW2ldO1xuICAgICAgZnQuYWdlICs9IHNhZmVEdDtcbiAgICAgIGZ0Lm55IC09IHNhZmVEdCAqIDAuMDI1O1xuICAgICAgaWYgKGZ0LmFnZSA+PSBmdC5kdXJhdGlvbikge1xuICAgICAgICB0aGlzLnN0YXRlLmZsb2F0aW5nVGV4dHMuc3BsaWNlKGksIDEpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIFVwZGF0ZSB0cmFuc2l0IHN1cHBseSBwYWNrZXRzXG4gICAgZm9yIChsZXQgaSA9IHRoaXMuc3RhdGUucGFja2V0cy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3QgcGt0ID0gdGhpcy5zdGF0ZS5wYWNrZXRzW2ldO1xuICAgICAgcGt0LnByb2dyZXNzICs9IHNhZmVEdCAqIDEuMzU7XG4gICAgICBpZiAocGt0LnByb2dyZXNzID49IDEpIHtcbiAgICAgICAgdGhpcy5zdGF0ZS5wYWNrZXRzLnNwbGljZShpLCAxKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBJbmNvbWluZyBzdXBwbHkgc2hpcG1lbnRzIChzbG93ZWQgYnkgMSBsb2dqYW0sIHBhdXNlZCBieSAyKyBsb2dqYW1zKVxuICAgIGNvbnN0IGphbW1lZENvdW50ID0gdGhpcy5zdGF0ZS5yb3V0ZXMuZmlsdGVyKChyKSA9PiByLmxvZ2phbW1lZCkubGVuZ3RoO1xuICAgIHRoaXMuc3RhdGUuc2hpcG1lbnRQYXVzZWQgPSBqYW1tZWRDb3VudCA+PSAyO1xuICAgIGlmICghdGhpcy5zdGF0ZS5zaGlwbWVudFBhdXNlZCkge1xuICAgICAgY29uc3Qgc3BlZWRNdWx0ID0gamFtbWVkQ291bnQgPT09IDEgPyAwLjU1IDogMS4wO1xuICAgICAgdGhpcy5zdGF0ZS5zaGlwbWVudFByb2dyZXNzICs9IChzYWZlRHQgKiBzcGVlZE11bHQpIC8gdGhpcy5zdGF0ZS5zaGlwbWVudEludGVydmFsO1xuICAgICAgaWYgKHRoaXMuc3RhdGUuc2hpcG1lbnRQcm9ncmVzcyA+PSAxKSB7XG4gICAgICAgIHRoaXMuc3RhdGUuc2hpcG1lbnRQcm9ncmVzcyAtPSAxO1xuICAgICAgICB0aGlzLnN0YXRlLnN0b2Nrcy5hbnRpbWFsYXJpYWxzID0gTWF0aC5taW4oOCwgdGhpcy5zdGF0ZS5zdG9ja3MuYW50aW1hbGFyaWFscyArIDIpO1xuICAgICAgICB0aGlzLnN0YXRlLnN0b2Nrcy5iZWRuZXRzID0gTWF0aC5taW4oOCwgdGhpcy5zdGF0ZS5zdG9ja3MuYmVkbmV0cyArIDEpO1xuICAgICAgICB0aGlzLnN0YXRlLnN0b2Nrcy52ZWN0b3IgPSBNYXRoLm1pbig4LCB0aGlzLnN0YXRlLnN0b2Nrcy52ZWN0b3IgKyAxKTtcbiAgICAgICAgY29uc3QgY29hc3RhbCA9IHRoaXMuZ2V0Tm9kZSgnY29hc3RhbCcpO1xuICAgICAgICB0aGlzLmFkZEZsb2F0aW5nVGV4dChjb2FzdGFsLm54LCBjb2FzdGFsLm55LCAnK1NISVBNRU5UIEFSUklWRUQnLCAnIzJkZDRiZicpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIFVwZGF0ZSByb3V0ZXNcbiAgICBmb3IgKGNvbnN0IHIgb2YgdGhpcy5zdGF0ZS5yb3V0ZXMpIHtcbiAgICAgIGlmIChyLmxvZ2phbW1lZCkgci5sb2dqYW1UaW1lciArPSBzYWZlRHQ7XG4gICAgfVxuXG4gICAgLy8gVXBkYXRlIG5vZGVzICYgZHVhbCBodW1hbi9tb3NxdWl0byBjeWNsZSByaW5nc1xuICAgIGxldCBhY3RpdmVDcml0aWNhbE5vZGVzID0gMDtcbiAgICBmb3IgKGNvbnN0IG5vZGUgb2YgdGhpcy5zdGF0ZS5ub2Rlcykge1xuICAgICAgbm9kZS5mZXZlclB1bHNlID0gTWF0aC5tYXgoMCwgbm9kZS5mZXZlclB1bHNlIC0gc2FmZUR0ICogMC45KTtcbiAgICAgIG5vZGUuc2hpZWxkUHVsc2UgPSBNYXRoLm1heCgwLCBub2RlLnNoaWVsZFB1bHNlIC0gc2FmZUR0ICogMS4xKTtcbiAgICAgIG5vZGUuYW50aW1hbGFyaWFsVGltZXIgPSBNYXRoLm1heCgwLCBub2RlLmFudGltYWxhcmlhbFRpbWVyIC0gc2FmZUR0KTtcbiAgICAgIG5vZGUuYmVkbmV0VGltZXIgPSBNYXRoLm1heCgwLCBub2RlLmJlZG5ldFRpbWVyIC0gc2FmZUR0KTtcbiAgICAgIG5vZGUudmVjdG9yQ29udHJvbFRpbWVyID0gTWF0aC5tYXgoMCwgbm9kZS52ZWN0b3JDb250cm9sVGltZXIgLSBzYWZlRHQpO1xuXG4gICAgICAvLyBDb250aW51b3VzIHN1cHByZXNzaW9uIHdoaWxlIGFjdGl2ZSB0b29scyBhcmUgcnVubmluZ1xuICAgICAgaWYgKG5vZGUuYW50aW1hbGFyaWFsVGltZXIgPiAwICYmIG5vZGUuaW5mZWN0aW9uID4gMCkge1xuICAgICAgICBub2RlLmluZmVjdGlvbiA9IE1hdGgubWF4KDAsIG5vZGUuaW5mZWN0aW9uIC0gc2FmZUR0ICogMS4xNSk7XG4gICAgICB9XG4gICAgICBpZiAobm9kZS52ZWN0b3JDb250cm9sVGltZXIgPiAwICYmIG5vZGUudmVjdG9yTG9hZCA+IDApIHtcbiAgICAgICAgbm9kZS52ZWN0b3JMb2FkID0gTWF0aC5tYXgoMCwgbm9kZS52ZWN0b3JMb2FkIC0gc2FmZUR0ICogMS41KTtcbiAgICAgIH1cbiAgICAgIGlmIChub2RlLmJlZG5ldFRpbWVyID4gMCAmJiBub2RlLnZlY3RvckxvYWQgPiAwKSB7XG4gICAgICAgIG5vZGUudmVjdG9yTG9hZCA9IE1hdGgubWF4KDAsIG5vZGUudmVjdG9yTG9hZCAtIHNhZmVEdCAqIDAuNDUpO1xuICAgICAgfVxuXG4gICAgICAvLyBBZHZhbmNlIGlubmVyIEh1bWFuIEhvc3QgY3ljbGUgcmluZ1xuICAgICAgY29uc3QgaHVtYW5TcGVlZCA9IG5vZGUuYW50aW1hbGFyaWFsVGltZXIgPiAwID8gMC41NSA6IDEuMDtcbiAgICAgIG5vZGUuaHVtYW5QaGFzZSArPSAoc2FmZUR0ICogaHVtYW5TcGVlZCkgLyBub2RlLmh1bWFuQ3ljbGVEdXJhdGlvbjtcbiAgICAgIGlmIChub2RlLmh1bWFuUGhhc2UgPj0gMSkge1xuICAgICAgICBub2RlLmh1bWFuUGhhc2UgLT0gMTtcbiAgICAgICAgaWYgKG5vZGUuaW5mZWN0aW9uID4gMykge1xuICAgICAgICAgIC8vIFN5bmNocm9uaXplZCBSQkMgQnVyc3QgLyBGZXZlciBTcGlrZSFcbiAgICAgICAgICBjb25zdCBzcGlrZSA9IG5vZGUuYW50aW1hbGFyaWFsVGltZXIgPiAwID8gMy41IDogMTAuNTtcbiAgICAgICAgICBub2RlLmluZmVjdGlvbiA9IE1hdGgubWluKDEwMCwgbm9kZS5pbmZlY3Rpb24gKyBzcGlrZSk7XG4gICAgICAgICAgY29uc3QgdmVjdG9yQm9vc3QgPSBub2RlLmJlZG5ldFRpbWVyID4gMCA/IDIuNSA6IDEwO1xuICAgICAgICAgIG5vZGUudmVjdG9yTG9hZCA9IE1hdGgubWluKDEwMCwgbm9kZS52ZWN0b3JMb2FkICsgdmVjdG9yQm9vc3QpO1xuICAgICAgICAgIG5vZGUuZmV2ZXJQdWxzZSA9IDEuMDtcbiAgICAgICAgICBub2RlLnN0YWJpbGl6ZWQgPSBmYWxzZTtcbiAgICAgICAgICB0aGlzLnN0YXRlLmZldmVyU3Bpa2VzQ291bnQgKz0gMTtcbiAgICAgICAgICB0aGlzLmFkZEZsb2F0aW5nVGV4dChub2RlLm54LCBub2RlLm55LCAnRkVWRVIgU1BJS0UhJywgJyNmYjU2NTYnKTtcbiAgICAgICAgICB0aGlzLmNiLm9uRmV2ZXJTcGlrZT8uKCk7XG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgLy8gQWR2YW5jZSBvdXRlciBBbm9waGVsZXMgTW9zcXVpdG8gVmVjdG9yIHJpbmdcbiAgICAgIGNvbnN0IHZlY3RvclNwZWVkID0gbm9kZS52ZWN0b3JDb250cm9sVGltZXIgPiAwID8gMC40NSA6IDEuMDtcbiAgICAgIG5vZGUudmVjdG9yUGhhc2UgKz0gKHNhZmVEdCAqIHZlY3RvclNwZWVkKSAvIG5vZGUudmVjdG9yQ3ljbGVEdXJhdGlvbjtcbiAgICAgIGlmIChub2RlLnZlY3RvclBoYXNlID49IDEpIHtcbiAgICAgICAgbm9kZS52ZWN0b3JQaGFzZSAtPSAxO1xuICAgICAgICBpZiAobm9kZS52ZWN0b3JMb2FkID4gMTIpIHtcbiAgICAgICAgICAvLyBNb3NxdWl0byBiaXRpbmcgLyB0cmFuc21pc3Npb24gd2F2ZVxuICAgICAgICAgIGNvbnN0IGJpdGVJbXBhY3QgPSBub2RlLmJlZG5ldFRpbWVyID4gMCA/IDEuNSA6IChub2RlLnZlY3RvckxvYWQgLyAxMDApICogOS41O1xuICAgICAgICAgIGlmICghbm9kZS5zdGFiaWxpemVkIHx8IGJpdGVJbXBhY3QgPiA0LjUpIHtcbiAgICAgICAgICAgIG5vZGUuaW5mZWN0aW9uID0gTWF0aC5taW4oMTAwLCBub2RlLmluZmVjdGlvbiArIGJpdGVJbXBhY3QpO1xuICAgICAgICAgIH1cbiAgICAgICAgICAvLyBTcHJlYWQgYWxvbmcgY29ubmVjdGVkIHJvdXRlcyBpZiBpbmZlY3Rpb24gaXMgaGlnaFxuICAgICAgICAgIGlmIChub2RlLmluZmVjdGlvbiA+IDM4ICYmIG5vZGUuYmVkbmV0VGltZXIgPD0gMCkge1xuICAgICAgICAgICAgZm9yIChjb25zdCByb3V0ZSBvZiB0aGlzLnN0YXRlLnJvdXRlcykge1xuICAgICAgICAgICAgICBpZiAocm91dGUuZnJvbSA9PT0gbm9kZS5pZCB8fCByb3V0ZS50byA9PT0gbm9kZS5pZCkge1xuICAgICAgICAgICAgICAgIGNvbnN0IG5laWdoYm9ySWQgPSByb3V0ZS5mcm9tID09PSBub2RlLmlkID8gcm91dGUudG8gOiByb3V0ZS5mcm9tO1xuICAgICAgICAgICAgICAgIGNvbnN0IG5laWdoYm9yID0gdGhpcy5nZXROb2RlKG5laWdoYm9ySWQpO1xuICAgICAgICAgICAgICAgIGlmIChuZWlnaGJvci5iZWRuZXRUaW1lciA8PSAwICYmICFuZWlnaGJvci5zdGFiaWxpemVkKSB7XG4gICAgICAgICAgICAgICAgICBuZWlnaGJvci52ZWN0b3JMb2FkID0gTWF0aC5taW4oMTAwLCBuZWlnaGJvci52ZWN0b3JMb2FkICsgMy41KTtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgdGhpcy5jaGVja05vZGVTdGFiaWxpemF0aW9uKG5vZGUpO1xuICAgICAgaWYgKG5vZGUuaW5mZWN0aW9uID49IDc1KSBhY3RpdmVDcml0aWNhbE5vZGVzICs9IDE7XG4gICAgfVxuXG4gICAgLy8gVXBkYXRlIEFJIE92ZXJzaWdodCBRdWV1ZVxuICAgIHRoaXMubmV4dFByb3Bvc2FsVGltZXIgLT0gc2FmZUR0O1xuICAgIGlmICh0aGlzLm5leHRQcm9wb3NhbFRpbWVyIDw9IDApIHtcbiAgICAgIHRoaXMuc3Bhd25Qcm9wb3NhbCgpO1xuICAgICAgdGhpcy5uZXh0UHJvcG9zYWxUaW1lciA9IEFJX1BST1BPU0FMX0lOVEVSVkFMX1NFQztcbiAgICB9XG5cbiAgICBmb3IgKGxldCBpID0gdGhpcy5zdGF0ZS5wcm9wb3NhbHMubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IHByb3AgPSB0aGlzLnN0YXRlLnByb3Bvc2Fsc1tpXTtcbiAgICAgIHByb3AudGltZUxlZnQgLT0gc2FmZUR0O1xuICAgICAgaWYgKHByb3AudGltZUxlZnQgPD0gMCkge1xuICAgICAgICAvLyBBdXRvLWV4ZWN1dGVzIEFJIHJlY29tbWVuZGF0aW9uIGlmIGh1bWFuIG92ZXJzaWdodCBpZ25vcmVzIGl0IVxuICAgICAgICB0aGlzLnN0YXRlLnByb3Bvc2Fscy5zcGxpY2UoaSwgMSk7XG4gICAgICAgIGNvbnN0IHRhcmdldCA9IHRoaXMuZ2V0Tm9kZShwcm9wLnRhcmdldE5vZGVJZCk7XG4gICAgICAgIGlmIChwcm9wLmtpbmQgPT09ICdkZW5pYWwnKSB7XG4gICAgICAgICAgdGhpcy5leGVjdXRlQ2FyZURlbmlhbCh0YXJnZXQpO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIHRoaXMuZGlzcGF0Y2hTdXBwbHlQYWNrZXQoJ2NvYXN0YWwnLCB0YXJnZXQuaWQsIHByb3AucmVzb3VyY2UsIHByb3AuY29ycnVwdGVkKTtcbiAgICAgICAgICB0aGlzLmFwcGx5UmVzb3VyY2VFZmZlY3QodGFyZ2V0LCBwcm9wLnJlc291cmNlLCBwcm9wLmNvcnJ1cHRlZCk7XG4gICAgICAgICAgaWYgKHByb3AuY29ycnVwdGVkKSB7XG4gICAgICAgICAgICB0aGlzLnNob3dUb2FzdChgQUkgYXV0by1kZXBsb3llZCBjb3JydXB0ZWQgbG90IHRvICR7dGFyZ2V0LnNob3J0TmFtZX0hYCwgJ2FsZXJ0JywgMy4yKTtcbiAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBMb2dqYW0gZXZlbnRzXG4gICAgdGhpcy5uZXh0TG9namFtVGltZXIgLT0gc2FmZUR0O1xuICAgIGlmICh0aGlzLm5leHRMb2dqYW1UaW1lciA8PSAwKSB7XG4gICAgICB0aGlzLnNwYXduTG9namFtKCk7XG4gICAgICB0aGlzLm5leHRMb2dqYW1UaW1lciA9IExPR0pBTV9JTlRFUlZBTF9TRUM7XG4gICAgfVxuXG4gICAgLy8gUmVjb21wdXRlIHRyYW5zbWlzc2lvbiAmIG91dGJyZWFrIHJpc2tcbiAgICB0aGlzLnJlY29tcHV0ZUdsb2JhbFRyYW5zbWlzc2lvbih0aGlzLnN0YXRlKTtcblxuICAgIGNvbnN0IGF2Z0luZmVjdGlvbiA9XG4gICAgICB0aGlzLnN0YXRlLm5vZGVzLnJlZHVjZSgoc3VtLCBuKSA9PiBzdW0gKyBuLmluZmVjdGlvbiwgMCkgLyB0aGlzLnN0YXRlLm5vZGVzLmxlbmd0aDtcbiAgICBpZiAoYXZnSW5mZWN0aW9uID4gNDggfHwgYWN0aXZlQ3JpdGljYWxOb2RlcyA+PSAyKSB7XG4gICAgICBjb25zdCByaXNlID0gKGF2Z0luZmVjdGlvbiAtIDQ1KSAqIDAuMDQ1ICsgYWN0aXZlQ3JpdGljYWxOb2RlcyAqIDAuODU7XG4gICAgICB0aGlzLnN0YXRlLm91dGJyZWFrUmlzayA9IE1hdGgubWluKDEwMCwgdGhpcy5zdGF0ZS5vdXRicmVha1Jpc2sgKyByaXNlICogc2FmZUR0KTtcbiAgICB9IGVsc2UgaWYgKGF2Z0luZmVjdGlvbiA8IDI4KSB7XG4gICAgICB0aGlzLnN0YXRlLm91dGJyZWFrUmlzayA9IE1hdGgubWF4KDAsIHRoaXMuc3RhdGUub3V0YnJlYWtSaXNrIC0gMS40ICogc2FmZUR0KTtcbiAgICB9XG5cbiAgICB0aGlzLmNoZWNrV2luTG9zcygpO1xuICB9XG5cbiAgcHJpdmF0ZSByZWNvbXB1dGVHbG9iYWxUcmFuc21pc3Npb24oc3Q6IFNpbXVsYXRpb25TdGF0ZSk6IHZvaWQge1xuICAgIGNvbnN0IGFsbFN0YWJpbGl6ZWQgPSBzdC5ub2Rlcy5ldmVyeSgobikgPT4gbi5zdGFiaWxpemVkKTtcbiAgICBpZiAoYWxsU3RhYmlsaXplZCkge1xuICAgICAgc3QuZ2xvYmFsVHJhbnNtaXNzaW9uID0gMDtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgbGV0IHRvdGFsID0gMDtcbiAgICBmb3IgKGNvbnN0IG4gb2Ygc3Qubm9kZXMpIHtcbiAgICAgIGlmICghbi5zdGFiaWxpemVkKSB7XG4gICAgICAgIHRvdGFsICs9IG4uaW5mZWN0aW9uICogMC42NSArIG4udmVjdG9yTG9hZCAqIDAuMzU7XG4gICAgICB9XG4gICAgfVxuICAgIHN0Lmdsb2JhbFRyYW5zbWlzc2lvbiA9IE1hdGgubWF4KDEsIE1hdGgubWluKDEwMCwgTWF0aC5yb3VuZCh0b3RhbCAvIHN0Lm5vZGVzLmxlbmd0aCkpKTtcbiAgfVxuXG4gIHByaXZhdGUgY29tcHV0ZU1lZGFscyh3b246IGJvb2xlYW4pOiBSdW5NZWRhbHMge1xuICAgIGlmICghd29uKSB7XG4gICAgICByZXR1cm4geyBzcGVlZDogJ05vbmUnLCBlcXVpdHk6ICdOb25lJywgemVyb0RlbmlhbHM6ICdOb25lJyB9O1xuICAgIH1cbiAgICBjb25zdCBzcGVlZDogTWVkYWxUaWVyID1cbiAgICAgIHRoaXMuc3RhdGUuZWxhcHNlZCA8PSAxMTAgPyAnR29sZCcgOiB0aGlzLnN0YXRlLmVsYXBzZWQgPD0gMTU1ID8gJ1NpbHZlcicgOiAnQnJvbnplJztcbiAgICBjb25zdCBlcXVpdHk6IE1lZGFsVGllciA9XG4gICAgICB0aGlzLnN0YXRlLmVxdWl0eSA+PSA5MCA/ICdHb2xkJyA6IHRoaXMuc3RhdGUuZXF1aXR5ID49IDc1ID8gJ1NpbHZlcicgOiAnQnJvbnplJztcbiAgICBjb25zdCB6ZXJvRGVuaWFsczogTWVkYWxUaWVyID1cbiAgICAgIHRoaXMuc3RhdGUuYXV0b21hdGVkRGVuaWFscyA9PT0gMFxuICAgICAgICA/ICdHb2xkJ1xuICAgICAgICA6IHRoaXMuc3RhdGUuYXV0b21hdGVkRGVuaWFscyA9PT0gMVxuICAgICAgICAgID8gJ1NpbHZlcidcbiAgICAgICAgICA6ICdCcm9uemUnO1xuICAgIHJldHVybiB7IHNwZWVkLCBlcXVpdHksIHplcm9EZW5pYWxzIH07XG4gIH1cblxuICBwcml2YXRlIGNoZWNrV2luTG9zcygpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zdGF0ZS5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuXG4gICAgaWYgKHRoaXMuc3RhdGUuZ2xvYmFsVHJhbnNtaXNzaW9uID09PSAwKSB7XG4gICAgICB0aGlzLnN0YXRlLnNjcmVlbiA9ICd2aWN0b3J5JztcbiAgICAgIGNvbnN0IHRpbWVCb251cyA9IE1hdGgucm91bmQodGhpcy5zdGF0ZS50aW1lUmVtYWluaW5nICogOCk7XG4gICAgICBjb25zdCBlcXVpdHlCb251cyA9IE1hdGgucm91bmQodGhpcy5zdGF0ZS5lcXVpdHkgKiA2KTtcbiAgICAgIGNvbnN0IHplcm9EZW5pYWxCb251cyA9IHRoaXMuc3RhdGUuYXV0b21hdGVkRGVuaWFscyA9PT0gMCA/IDQwMCA6IDA7XG4gICAgICB0aGlzLnN0YXRlLnNjb3JlICs9IHRpbWVCb251cyArIGVxdWl0eUJvbnVzICsgemVyb0RlbmlhbEJvbnVzO1xuICAgICAgdGhpcy5zdGF0ZS5tZWRhbHMgPSB0aGlzLmNvbXB1dGVNZWRhbHModHJ1ZSk7XG4gICAgICB0aGlzLnN0YXRlLmVuZFJlYXNvbiA9XG4gICAgICAgICdBbGwgNSB0cm9waWNhbCB6b25lcyBzdGFiaWxpemVkLiBTeW5jaHJvbml6ZWQgUGxhc21vZGl1bSB0cmFuc21pc3Npb24gaGFzIGJlZW4gYnJva2VuIHN1c3RhaW5hYmx5Lic7XG4gICAgICB0aGlzLmNiLm9uVmljdG9yeT8uKCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgaWYgKHRoaXMuc3RhdGUub3V0YnJlYWtSaXNrID49IDEwMCkge1xuICAgICAgdGhpcy5zdGF0ZS5zY3JlZW4gPSAnZ2FtZW92ZXInO1xuICAgICAgdGhpcy5zdGF0ZS5tZWRhbHMgPSB0aGlzLmNvbXB1dGVNZWRhbHMoZmFsc2UpO1xuICAgICAgdGhpcy5zdGF0ZS5lbmRSZWFzb24gPVxuICAgICAgICAnT3V0YnJlYWsgcmlzayByZWFjaGVkIGNyaXRpY2FsIHRocmVzaG9sZCAoMTAwJSkuIFVuY2hlY2tlZCBmZXZlciBzcGlrZXMgb3ZlcndoZWxtZWQgcmVnaW9uYWwgY2xpbmljcy4nO1xuICAgICAgdGhpcy5jYi5vbkRlZmVhdD8uKCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgaWYgKHRoaXMuc3RhdGUudGltZVJlbWFpbmluZyA8PSAwKSB7XG4gICAgICB0aGlzLnN0YXRlLnNjcmVlbiA9ICdnYW1lb3Zlcic7XG4gICAgICB0aGlzLnN0YXRlLm1lZGFscyA9IHRoaXMuY29tcHV0ZU1lZGFscyhmYWxzZSk7XG4gICAgICB0aGlzLnN0YXRlLmVuZFJlYXNvbiA9XG4gICAgICAgICdDcmlzaXMgd2luZG93IGV4cGlyZWQgYmVmb3JlIHRyYW5zbWlzc2lvbiByZWFjaGVkIDAlLiBTdGFiaWxpemUgYWxsIDUgem9uZXMgZmFzdGVyIGFuZCBrZWVwIHN1cHBseSBjb3JyaWRvcnMgY2xlYXIuJztcbiAgICAgIHRoaXMuY2Iub25EZWZlYXQ/LigpO1xuICAgIH1cbiAgfVxufVxuIiwgImltcG9ydCB7IGxvYWRTdGF0ZSwgc2F2ZVN0YXRlIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5pbXBvcnQgeyBTb3VuZENvbnRyb2xsZXIgfSBmcm9tICcuL2F1ZGlvJztcbmltcG9ydCB7IEh1ZENvbnRyb2xsZXIgfSBmcm9tICcuL2h1ZCc7XG5pbXBvcnQgeyBNYXBSZW5kZXJlciB9IGZyb20gJy4vbWFwUmVuZGVyZXInO1xuaW1wb3J0IHsgR2FtZVNpbXVsYXRpb24gfSBmcm9tICcuL3NpbXVsYXRpb24nO1xuaW1wb3J0IHsgTm9kZUlkLCBTYXZlZFJlY29yZHMgfSBmcm9tICcuL3R5cGVzJztcblxuY29uc3QgREVGQVVMVF9SRUNPUkRTOiBTYXZlZFJlY29yZHMgPSB7XG4gIGJlc3RTY29yZTogMCxcbiAgYmVzdFRpbWVTZWM6IG51bGwsXG4gIHZpY3RvcmllczogMCxcbiAgZ29sZE1lZGFsc1RvdGFsOiAwLFxufTtcblxuYXN5bmMgZnVuY3Rpb24gYm9vdHN0cmFwKCk6IFByb21pc2U8dm9pZD4ge1xuICBpZiAoZG9jdW1lbnQuZm9udHMgJiYgZG9jdW1lbnQuZm9udHMucmVhZHkpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgZG9jdW1lbnQuZm9udHMucmVhZHk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsYmFjayBzYWZlbHkgaWYgZm9udCBBUEkgcmVqZWN0c1xuICAgIH1cbiAgfVxuXG4gIGNvbnN0IGNhbnZhcyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdtYXAtY2FudmFzJykgYXMgSFRNTENhbnZhc0VsZW1lbnQ7XG4gIGNvbnN0IHJlbmRlcmVyID0gbmV3IE1hcFJlbmRlcmVyKGNhbnZhcyk7XG4gIGNvbnN0IHNvdW5kID0gbmV3IFNvdW5kQ29udHJvbGxlcigpO1xuICB2b2lkIHNvdW5kLmluaXQoKTtcblxuICBsZXQgcmVjb3JkczogU2F2ZWRSZWNvcmRzID0geyAuLi5ERUZBVUxUX1JFQ09SRFMgfTtcbiAgdHJ5IHtcbiAgICBjb25zdCBsb2FkZWQgPSBhd2FpdCBsb2FkU3RhdGU8U2F2ZWRSZWNvcmRzPignZmV2ZXJfY3ljbGVfcmVjb3Jkc192MScsIERFRkFVTFRfUkVDT1JEUyk7XG4gICAgcmVjb3JkcyA9IHtcbiAgICAgIGJlc3RTY29yZTogTnVtYmVyLmlzRmluaXRlKGxvYWRlZC5iZXN0U2NvcmUpID8gbG9hZGVkLmJlc3RTY29yZSA6IDAsXG4gICAgICBiZXN0VGltZVNlYzpcbiAgICAgICAgdHlwZW9mIGxvYWRlZC5iZXN0VGltZVNlYyA9PT0gJ251bWJlcicgJiYgTnVtYmVyLmlzRmluaXRlKGxvYWRlZC5iZXN0VGltZVNlYylcbiAgICAgICAgICA/IGxvYWRlZC5iZXN0VGltZVNlY1xuICAgICAgICAgIDogbnVsbCxcbiAgICAgIHZpY3RvcmllczogTnVtYmVyLmlzRmluaXRlKGxvYWRlZC52aWN0b3JpZXMpID8gbG9hZGVkLnZpY3RvcmllcyA6IDAsXG4gICAgICBnb2xkTWVkYWxzVG90YWw6IE51bWJlci5pc0Zpbml0ZShsb2FkZWQuZ29sZE1lZGFsc1RvdGFsKSA/IGxvYWRlZC5nb2xkTWVkYWxzVG90YWwgOiAwLFxuICAgIH07XG4gIH0gY2F0Y2gge1xuICAgIHJlY29yZHMgPSB7IC4uLkRFRkFVTFRfUkVDT1JEUyB9O1xuICB9XG5cbiAgLy8gTG9hZCBnZW5lcmF0ZWQgdHJvcGljYWwgYmFzaW4gbWFwIGltYWdlXG4gIGNvbnN0IGJnSW1nID0gbmV3IEltYWdlKCk7XG4gIGJnSW1nLnNyYyA9ICdhc3NldHMvYmFja2dyb3VuZHMvdHJvcGljYWxfYmFzaW4ucG5nJztcbiAgYmdJbWcub25sb2FkID0gKCkgPT4gcmVuZGVyZXIuc2V0QmFja2dyb3VuZEltYWdlKGJnSW1nKTtcblxuICBsZXQgaHVkOiBIdWRDb250cm9sbGVyO1xuXG4gIGNvbnN0IHBlcnNpc3RFbmRSdW4gPSAoKTogdm9pZCA9PiB7XG4gICAgY29uc3Qgc3QgPSBzaW0uc3RhdGU7XG4gICAgY29uc3Qgd29uID0gc3Quc2NyZWVuID09PSAndmljdG9yeSc7XG4gICAgY29uc3QgZ29sZHMgPVxuICAgICAgKHN0Lm1lZGFscy5zcGVlZCA9PT0gJ0dvbGQnID8gMSA6IDApICtcbiAgICAgIChzdC5tZWRhbHMuZXF1aXR5ID09PSAnR29sZCcgPyAxIDogMCkgK1xuICAgICAgKHN0Lm1lZGFscy56ZXJvRGVuaWFscyA9PT0gJ0dvbGQnID8gMSA6IDApO1xuXG4gICAgcmVjb3Jkcy5iZXN0U2NvcmUgPSBNYXRoLm1heChyZWNvcmRzLmJlc3RTY29yZSwgc3Quc2NvcmUpO1xuICAgIGlmICh3b24pIHtcbiAgICAgIHJlY29yZHMudmljdG9yaWVzICs9IDE7XG4gICAgICByZWNvcmRzLmdvbGRNZWRhbHNUb3RhbCArPSBnb2xkcztcbiAgICAgIGlmIChyZWNvcmRzLmJlc3RUaW1lU2VjID09PSBudWxsIHx8IHN0LmVsYXBzZWQgPCByZWNvcmRzLmJlc3RUaW1lU2VjKSB7XG4gICAgICAgIHJlY29yZHMuYmVzdFRpbWVTZWMgPSBNYXRoLnJvdW5kKHN0LmVsYXBzZWQpO1xuICAgICAgfVxuICAgIH1cbiAgICBodWQudXBkYXRlUmVjb3JkcyhyZWNvcmRzKTtcbiAgICB2b2lkIHNhdmVTdGF0ZSgnZmV2ZXJfY3ljbGVfcmVjb3Jkc192MScsIHJlY29yZHMpO1xuICB9O1xuXG4gIGNvbnN0IHNpbSA9IG5ldyBHYW1lU2ltdWxhdGlvbih7XG4gICAgb25EZXBsb3k6ICgpID0+IHNvdW5kLnBsYXlEZXBsb3koKSxcbiAgICBvbkFwcHJvdmU6ICgpID0+IHNvdW5kLnBsYXlBcHByb3ZlKCksXG4gICAgb25BdWRpdENhdGNoOiAoKSA9PiBzb3VuZC5wbGF5QXVkaXRDYXRjaCgpLFxuICAgIG9uQXVkaXRDbGVhbjogKCkgPT4gc291bmQucGxheUF1ZGl0Q2xlYW4oKSxcbiAgICBvbk92ZXJyaWRlOiAoKSA9PiBzb3VuZC5wbGF5T3ZlcnJpZGUoKSxcbiAgICBvbkZldmVyU3Bpa2U6ICgpID0+IHNvdW5kLnBsYXlGZXZlclNwaWtlKCksXG4gICAgb25EZW5pYWxBbGVydDogKCkgPT4gc291bmQucGxheURlbmlhbEFsZXJ0KCksXG4gICAgb25Mb2dqYW06ICgpID0+IHNvdW5kLnBsYXlMb2dqYW0oKSxcbiAgICBvbkNsZWFyTG9namFtOiAoKSA9PiBzb3VuZC5wbGF5Q2xlYXJMb2dqYW0oKSxcbiAgICBvblN0YWJpbGl6ZWQ6ICgpID0+IHNvdW5kLnBsYXlTdGFiaWxpemVkKCksXG4gICAgb25WaWN0b3J5OiAoKSA9PiB7XG4gICAgICBzb3VuZC5wbGF5VmljdG9yeSgpO1xuICAgICAgcGVyc2lzdEVuZFJ1bigpO1xuICAgIH0sXG4gICAgb25EZWZlYXQ6ICgpID0+IHtcbiAgICAgIHNvdW5kLnBsYXlEZWZlYXQoKTtcbiAgICAgIHBlcnNpc3RFbmRSdW4oKTtcbiAgICB9LFxuICB9KTtcblxuICBjb25zdCBzdGFydEdhbWUgPSAoKTogdm9pZCA9PiB7XG4gICAgc291bmQudW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICBzb3VuZC5wbGF5Q2xpY2soKTtcbiAgICBzaW0uc3RhcnROZXdSdW4oKTtcbiAgICBodWQudXBkYXRlKHNpbSk7XG4gIH07XG5cbiAgaHVkID0gbmV3IEh1ZENvbnRyb2xsZXIoe1xuICAgIG9uU3RhcnQ6IHN0YXJ0R2FtZSxcbiAgICBvblJlc3RhcnQ6IHN0YXJ0R2FtZSxcbiAgICBvblRvZ2dsZVBhdXNlOiAoKSA9PiB7XG4gICAgICBzb3VuZC51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgc291bmQucGxheUNsaWNrKCk7XG4gICAgICBpZiAoc2ltLnN0YXRlLnNjcmVlbiA9PT0gJ3BsYXlpbmcnKSB7XG4gICAgICAgIHNpbS5zdGF0ZS5wYXVzZWQgPSAhc2ltLnN0YXRlLnBhdXNlZDtcbiAgICAgICAgaHVkLnVwZGF0ZShzaW0pO1xuICAgICAgfVxuICAgIH0sXG4gICAgb25Ub2dnbGVNdXRlOiAoKSA9PiB7XG4gICAgICBjb25zdCBtdXRlZCA9IHNvdW5kLnRvZ2dsZU11dGUoKTtcbiAgICAgIGh1ZC5zZXRNdXRlZFN0YXRlKG11dGVkKTtcbiAgICB9LFxuICAgIG9uRGVwbG95TWFudWFsOiAocmVzb3VyY2UpID0+IHtcbiAgICAgIHNvdW5kLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICBzaW0uZGVwbG95TWFudWFsKHJlc291cmNlKTtcbiAgICAgIGh1ZC51cGRhdGUoc2ltKTtcbiAgICB9LFxuICAgIG9uUHJvcG9zYWxBY3Rpb246IChpZCwgYWN0aW9uKSA9PiB7XG4gICAgICBzb3VuZC51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgc2ltLmhhbmRsZVByb3Bvc2FsQWN0aW9uKGlkLCBhY3Rpb24pO1xuICAgICAgaHVkLnVwZGF0ZShzaW0pO1xuICAgIH0sXG4gICAgb25DbGVhclNlbGVjdGVkTG9namFtOiAoKSA9PiB7XG4gICAgICBzb3VuZC51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgY29uc3QgamFtbWVkID0gc2ltLmdldExvZ2phbW1lZFJvdXRlRm9yTm9kZShzaW0uc3RhdGUuc2VsZWN0ZWROb2RlSWQpO1xuICAgICAgaWYgKGphbW1lZCkge1xuICAgICAgICBzaW0uY2xlYXJMb2dqYW0oamFtbWVkLmlkKTtcbiAgICAgICAgaHVkLnVwZGF0ZShzaW0pO1xuICAgICAgfVxuICAgIH0sXG4gIH0pO1xuXG4gIGh1ZC5zZXRNdXRlZFN0YXRlKHNvdW5kLmlzTXV0ZWQoKSk7XG4gIGh1ZC51cGRhdGVSZWNvcmRzKHJlY29yZHMpO1xuXG4gIC8vIENhbnZhcyBwb2ludGVyL3RvdWNoIGludGVyYWN0aW9uXG4gIGNhbnZhcy5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIChlKSA9PiB7XG4gICAgc291bmQudW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICBpZiAoc2ltLnN0YXRlLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHNpbS5zdGF0ZS5wYXVzZWQpIHJldHVybjtcbiAgICBjb25zdCBoaXQgPSByZW5kZXJlci5oaXRUZXN0KGUuY2xpZW50WCwgZS5jbGllbnRZLCBzaW0uc3RhdGUpO1xuICAgIGlmIChoaXQudHlwZSA9PT0gJ2xvZ2phbScgJiYgaGl0LmlkKSB7XG4gICAgICBzaW0uY2xlYXJMb2dqYW0oaGl0LmlkKTtcbiAgICAgIG5hdmlnYXRvci52aWJyYXRlPy4oMTUpO1xuICAgICAgaHVkLnVwZGF0ZShzaW0pO1xuICAgIH0gZWxzZSBpZiAoaGl0LnR5cGUgPT09ICdub2RlJyAmJiBoaXQuaWQpIHtcbiAgICAgIHNpbS5zZWxlY3ROb2RlKGhpdC5pZCBhcyBOb2RlSWQpO1xuICAgICAgc291bmQucGxheUNsaWNrKCk7XG4gICAgICBodWQudXBkYXRlKHNpbSk7XG4gICAgfVxuICB9KTtcblxuICAvLyBLZXlib2FyZCBzaG9ydGN1dHMgZm9yIGRlc2t0b3AgcGxheWVyc1xuICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIChlKSA9PiB7XG4gICAgaWYgKGUucmVwZWF0KSByZXR1cm47XG4gICAgY29uc3Qga2V5ID0gZS5rZXkudG9Mb3dlckNhc2UoKTtcblxuICAgIGlmIChzaW0uc3RhdGUuc2NyZWVuID09PSAndGl0bGUnICYmIChrZXkgPT09ICdlbnRlcicgfHwga2V5ID09PSAnICcpKSB7XG4gICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICBzdGFydEdhbWUoKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBpZiAoa2V5ID09PSAnbScpIHtcbiAgICAgIGh1ZC5zZXRNdXRlZFN0YXRlKHNvdW5kLnRvZ2dsZU11dGUoKSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgaWYgKHNpbS5zdGF0ZS5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuXG4gICAgaWYgKGtleSA9PT0gJyAnIHx8IGtleSA9PT0gJ3AnKSB7XG4gICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICBzaW0uc3RhdGUucGF1c2VkID0gIXNpbS5zdGF0ZS5wYXVzZWQ7XG4gICAgICBzb3VuZC5wbGF5Q2xpY2soKTtcbiAgICAgIGh1ZC51cGRhdGUoc2ltKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBpZiAoc2ltLnN0YXRlLnBhdXNlZCkgcmV0dXJuO1xuXG4gICAgY29uc3Qgbm9kZU9yZGVyOiBOb2RlSWRbXSA9IFsnaGlnaGxhbmQnLCAncml2ZXJiZWQnLCAnbWFyc2hsYW5kJywgJ21hbmdyb3ZlJywgJ2NvYXN0YWwnXTtcbiAgICBjb25zdCBudW0gPSBOdW1iZXIoa2V5KTtcbiAgICBpZiAobnVtID49IDEgJiYgbnVtIDw9IDUpIHtcbiAgICAgIHNpbS5zZWxlY3ROb2RlKG5vZGVPcmRlcltudW0gLSAxXSk7XG4gICAgICBzb3VuZC5wbGF5Q2xpY2soKTtcbiAgICAgIGh1ZC51cGRhdGUoc2ltKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBpZiAoa2V5ID09PSAncScpIHNpbS5kZXBsb3lNYW51YWwoJ2FudGltYWxhcmlhbHMnKTtcbiAgICBlbHNlIGlmIChrZXkgPT09ICd3Jykgc2ltLmRlcGxveU1hbnVhbCgnYmVkbmV0cycpO1xuICAgIGVsc2UgaWYgKGtleSA9PT0gJ2UnKSBzaW0uZGVwbG95TWFudWFsKCd2ZWN0b3InKTtcbiAgICBlbHNlIGlmIChzaW0uc3RhdGUucHJvcG9zYWxzLmxlbmd0aCA+IDApIHtcbiAgICAgIGNvbnN0IHRvcElkID0gc2ltLnN0YXRlLnByb3Bvc2Fsc1swXS5pZDtcbiAgICAgIGlmIChrZXkgPT09ICdhJykgc2ltLmhhbmRsZVByb3Bvc2FsQWN0aW9uKHRvcElkLCAnYXBwcm92ZScpO1xuICAgICAgZWxzZSBpZiAoa2V5ID09PSAncycpIHNpbS5oYW5kbGVQcm9wb3NhbEFjdGlvbih0b3BJZCwgJ2F1ZGl0Jyk7XG4gICAgICBlbHNlIGlmIChrZXkgPT09ICdkJykgc2ltLmhhbmRsZVByb3Bvc2FsQWN0aW9uKHRvcElkLCAnb3ZlcnJpZGUnKTtcbiAgICB9XG4gICAgaHVkLnVwZGF0ZShzaW0pO1xuICB9KTtcblxuICAvLyBSZXNwb25zaXZlIHJlc2l6ZVxuICBjb25zdCBvblJlc2l6ZSA9ICgpOiB2b2lkID0+IHtcbiAgICByZW5kZXJlci5yZXNpemUoKTtcbiAgfTtcbiAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ3Jlc2l6ZScsIG9uUmVzaXplKTtcbiAgcmVuZGVyZXIucmVzaXplKCk7XG5cbiAgLy8gRXhwb3NlIGRldGVybWluaXN0aWMgd2luZG93LmdhbWUgaGFuZGxlIGZvciBwbGF5dGVzdGluZ1xuICBjb25zdCBzeW5jV2luZG93R2FtZSA9ICgpOiB2b2lkID0+IHtcbiAgICBjb25zdCBzdCA9IHNpbS5zdGF0ZTtcbiAgICBjb25zdCBzZWwgPSBzaW0uZ2V0Tm9kZShzdC5zZWxlY3RlZE5vZGVJZCk7XG4gICAgY29uc3QgbWFwcGVkU2NyZWVuID0gc3Quc2NyZWVuID09PSAndmljdG9yeScgPyAnZ2FtZW92ZXInIDogc3Quc2NyZWVuO1xuICAgIGlmICh3aW5kb3cuZ2FtZSkge1xuICAgICAgd2luZG93LmdhbWUuc3RhdGUgPSB7XG4gICAgICAgIHNjcmVlbjogbWFwcGVkU2NyZWVuLFxuICAgICAgICBzY29yZTogc3Quc2NvcmUsXG4gICAgICAgIGxpdmVzOiBNYXRoLm1heCgwLCAzIC0gc3QuYXV0b21hdGVkRGVuaWFscyksXG4gICAgICAgIHBsYXllcjogeyB4OiBzZWwubngsIHk6IHNlbC5ueSwgc2VsZWN0ZWROb2RlOiBzZWwuaWQgfSxcbiAgICAgICAgdHJhbnNtaXNzaW9uOiBzdC5nbG9iYWxUcmFuc21pc3Npb24sXG4gICAgICAgIGVxdWl0eTogTWF0aC5yb3VuZChzdC5lcXVpdHkpLFxuICAgICAgICBkZW5pYWxzOiBzdC5hdXRvbWF0ZWREZW5pYWxzLFxuICAgICAgICBvdXRicmVha1Jpc2s6IE1hdGgucm91bmQoc3Qub3V0YnJlYWtSaXNrKSxcbiAgICAgICAgdGltZVJlbWFpbmluZzogTWF0aC5yb3VuZChzdC50aW1lUmVtYWluaW5nKSxcbiAgICAgICAgcHJvcG9zYWxzQ291bnQ6IHN0LnByb3Bvc2Fscy5sZW5ndGgsXG4gICAgICB9O1xuICAgIH1cbiAgfTtcblxuICB3aW5kb3cuZ2FtZSA9IHtcbiAgICBzdGF0ZToge1xuICAgICAgc2NyZWVuOiAndGl0bGUnLFxuICAgICAgc2NvcmU6IDAsXG4gICAgICBsaXZlczogMyxcbiAgICAgIHBsYXllcjogeyB4OiAwLjQ1LCB5OiAwLjQ4LCBzZWxlY3RlZE5vZGU6ICdyaXZlcmJlZCcgfSxcbiAgICAgIHRyYW5zbWlzc2lvbjogc2ltLnN0YXRlLmdsb2JhbFRyYW5zbWlzc2lvbixcbiAgICAgIGVxdWl0eTogMTAwLFxuICAgICAgZGVuaWFsczogMCxcbiAgICAgIG91dGJyZWFrUmlzazogMTQsXG4gICAgICB0aW1lUmVtYWluaW5nOiAyMTAsXG4gICAgICBwcm9wb3NhbHNDb3VudDogMCxcbiAgICB9LFxuICAgIHNpbShzZWNvbmRzOiBudW1iZXIpIHtcbiAgICAgIGNvbnN0IHN0ZXBTaXplID0gMSAvIDYwO1xuICAgICAgY29uc3Qgc3RlcHMgPSBNYXRoLm1heCgxLCBNYXRoLnJvdW5kKHNlY29uZHMgLyBzdGVwU2l6ZSkpO1xuICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBzdGVwczsgaSsrKSB7XG4gICAgICAgIHNpbS5zdGVwKHN0ZXBTaXplKTtcbiAgICAgIH1cbiAgICAgIHJlbmRlcmVyLnJlbmRlcihzaW0uc3RhdGUsIDApO1xuICAgICAgaHVkLnVwZGF0ZShzaW0pO1xuICAgICAgc3luY1dpbmRvd0dhbWUoKTtcbiAgICB9LFxuICAgIHBhdXNlKCkge1xuICAgICAgc2ltLnN0YXRlLnBhdXNlZCA9IHRydWU7XG4gICAgICBodWQudXBkYXRlKHNpbSk7XG4gICAgfSxcbiAgICByZXN1bWUoKSB7XG4gICAgICBzaW0uc3RhdGUucGF1c2VkID0gZmFsc2U7XG4gICAgICBodWQudXBkYXRlKHNpbSk7XG4gICAgfSxcbiAgICBzdGFydCgpIHtcbiAgICAgIHNpbS5zdGFydE5ld1J1bigpO1xuICAgICAgaHVkLnVwZGF0ZShzaW0pO1xuICAgICAgc3luY1dpbmRvd0dhbWUoKTtcbiAgICB9LFxuICAgIHJlc3RhcnQoKSB7XG4gICAgICBzaW0uc3RhcnROZXdSdW4oKTtcbiAgICAgIGh1ZC51cGRhdGUoc2ltKTtcbiAgICAgIHN5bmNXaW5kb3dHYW1lKCk7XG4gICAgfSxcbiAgfTtcblxuICBodWQudXBkYXRlKHNpbSk7XG4gIHN5bmNXaW5kb3dHYW1lKCk7XG5cbiAgLy8gTWFpbiA2MGZwcyBsb29wXG4gIGxldCBsYXN0VHMgPSBwZXJmb3JtYW5jZS5ub3coKTtcbiAgY29uc3QgbG9vcCA9IChub3c6IG51bWJlcik6IHZvaWQgPT4ge1xuICAgIGNvbnN0IGR0ID0gTWF0aC5taW4oKG5vdyAtIGxhc3RUcykgLyAxMDAwLCAwLjEpO1xuICAgIGxhc3RUcyA9IG5vdztcbiAgICBzaW0uc3RlcChkdCk7XG4gICAgcmVuZGVyZXIucmVuZGVyKHNpbS5zdGF0ZSwgZHQpO1xuICAgIGh1ZC51cGRhdGUoc2ltKTtcbiAgICBzeW5jV2luZG93R2FtZSgpO1xuICAgIHJlcXVlc3RBbmltYXRpb25GcmFtZShsb29wKTtcbiAgfTtcbiAgcmVxdWVzdEFuaW1hdGlvbkZyYW1lKGxvb3ApO1xufVxuXG52b2lkIGJvb3RzdHJhcCgpO1xuIl0sCiAgIm1hcHBpbmdzIjogIjs7QUE0REEsTUFBTSwwQkFBMEI7QUFHaEMsTUFBTSxtQkFBbUIsb0JBQUksUUFBMkI7QUFFeEQsV0FBUyxnQkFBOEM7QUFDckQsV0FBUSxXQUErQztBQUFBLEVBQ3pEO0FBRUEsV0FBUyxnQkFDUCxTQUNBLElBQ1k7QUFDWixRQUFJLGlCQUFpQixJQUFJLE9BQU8sR0FBRztBQUNqQyxhQUFPLFFBQVEsT0FBTyxJQUFJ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SUFBSSxJQUFJLGNBQWMsSUFBSSxHQUFHO0FBQUEsVUFDckQsY0FBYyxHQUFHO0FBQUEsVUFDakIsUUFBUSxLQUFLLE1BQU0sR0FBRyxNQUFNO0FBQUEsVUFDNUIsU0FBUyxHQUFHO0FBQUEsVUFDWixjQUFjLEtBQUssTUFBTSxHQUFHLFlBQVk7QUFBQSxVQUN4QyxlQUFlLEtBQUssTUFBTSxHQUFHLGFBQWE7QUFBQSxVQUMxQyxnQkFBZ0IsR0FBRyxVQUFVO0FBQUEsUUFDL0I7QUFBQSxNQUNGO0FBQUEsSUFDRjtBQUVBLFdBQU8sT0FBTztBQUFBLE1BQ1osT0FBTztBQUFBLFFBQ0wsUUFBUTtBQUFBLFFBQ1IsT0FBTztBQUFBLFFBQ1AsT0FBTztBQUFBLFFBQ1AsUUFBUSxFQUFFLEdBQUcsTUFBTSxHQUFHLE1BQU0sY0FBYyxXQUFXO0FBQUEsUUFDckQsY0FBYyxJQUFJLE1BQU07QUFBQSxRQUN4QixRQUFRO0FBQUEsUUFDUixTQUFTO0FBQUEsUUFDVCxjQUFjO0FBQUEsUUFDZCxlQUFlO0FBQUEsUUFDZixnQkFBZ0I7QUFBQSxNQUNsQjtBQUFBLE1BQ0EsSUFBSSxTQUFpQjtBQUNuQixjQUFNLFdBQVcsSUFBSTtBQUNyQixjQUFNLFFBQVEsS0FBSyxJQUFJLEdBQUcsS0FBSyxNQUFNLFVBQVUsUUFBUSxDQUFDO0FBQ3hELGlCQUFTLElBQUksR0FBRyxJQUFJLE9BQU8sS0FBSztBQUM5QixjQUFJLEtBQUssUUFBUTtBQUFBLFFBQ25CO0FBQ0EsaUJBQVMsT0FBTyxJQUFJLE9BQU8sQ0FBQztBQUM1QixZQUFJLE9BQU8sR0FBRztBQUNkLHVCQUFlO0FBQUEsTUFDakI7QUFBQSxNQUNBLFFBQVE7QUFDTixZQUFJLE1BQU0sU0FBUztBQUNuQixZQUFJLE9BQU8sR0FBRztBQUFBLE1BQ2hCO0FBQUEsTUFDQSxTQUFTO0FBQ1AsWUFBSSxNQUFNLFNBQVM7QUFDbkIsWUFBSSxPQUFPLEdBQUc7QUFBQSxNQUNoQjtBQUFBLE1BQ0EsUUFBUTtBQUNOLFlBQUksWUFBWTtBQUNoQixZQUFJLE9BQU8sR0FBRztBQUNkLHVCQUFlO0FBQUEsTUFDakI7QUFBQSxNQUNBLFVBQVU7QUFDUixZQUFJLFlBQVk7QUFDaEIsWUFBSSxPQUFPLEdBQUc7QUFDZCx1QkFBZTtBQUFBLE1BQ2pCO0FBQUEsSUFDRjtBQUVBLFFBQUksT0FBTyxHQUFHO0FBQ2QsbUJBQWU7QUFHZixRQUFJLFNBQVMsWUFBWSxJQUFJO0FBQzdCLFVBQU0sT0FBTyxDQUFDLFFBQXNCO0FBQ2xDLFlBQU0sS0FBSyxLQUFLLEtBQUssTUFBTSxVQUFVLEtBQU0sR0FBRztBQUM5QyxlQUFTO0FBQ1QsVUFBSSxLQUFLLEVBQUU7QUFDWCxlQUFTLE9BQU8sSUFBSSxPQUFPLEVBQUU7QUFDN0IsVUFBSSxPQUFPLEdBQUc7QUFDZCxxQkFBZTtBQUNmLDRCQUFzQixJQUFJO0FBQUEsSUFDNUI7QUFDQSwwQkFBc0IsSUFBSTtBQUFBLEVBQzVCO0FBRUEsT0FBSyxVQUFVOyIsCiAgIm5hbWVzIjogWyJ0YXJnZXQiLCAicHJvcCJdCn0K
