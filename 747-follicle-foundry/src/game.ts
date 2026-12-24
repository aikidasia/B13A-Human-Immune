import { loadState, saveState } from '@pillowfort/web-kit/platform';
import { WorkshopAudio } from './audio';
import { bondTierLabel, createOrderForIndex, geometryLabel } from './orders';
import { computeLayout, WorkshopRenderer, type RenderSnapshot } from './renderer';
import type {
  ArmorOrder,
  BondMark,
  BondTier,
  ConveyorPacket,
  ExposedGameState,
  FloatingToast,
  FolliclePhase,
  GateMode,
  GeometryType,
  GlowPulseWave,
  LayoutMetrics,
  MatrixParticle,
  PacketKind,
  ScreenMode,
} from './types';

const INITIAL_FOSSIL_CLOCK = 90;
const TRANSITION_DURATION = 1.9;
const MAX_PARTICLES = 120;

export class FollicleFoundryGame {
  private readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D;
  private readonly renderer = new WorkshopRenderer();
  private readonly audio = new WorkshopAudio();

  private layout: LayoutMetrics;
  private dpr = 1;
  private rafId = 0;
  private lastTimestamp = 0;
  private paused = false;

  // Core state
  private screen: ScreenMode = 'title';
  private score = 0;
  private highScore = 0;
  private ordersCompleted = 0;
  private fossilClock = INITIAL_FOSSIL_CLOCK;
  private pressure = 0;
  private blowoutActive = false;
  private fatigue = 0;
  private phase: FolliclePhase = 'growth';
  private transitionTimer = 0;

  private geometry: GeometryType = 'circle';
  private geoMorph = { ovalness: 0, kidneyness: 0 };
  private bondTier: BondTier = 1;
  private gates: [GateMode, GateMode, GateMode] = ['feed', 'feed', 'vent'];
  private gateAnim: [number, number, number] = [0, 0, 1];

  private order: ArmorOrder = createOrderForIndex(0);
  private keratinCount = 0;
  private sulfurCount = 0;
  private bonds: BondMark[] = [];

  // Conveyor & effects
  private time = 0;
  private conveyorOffset = 0;
  private spawnTimer = 0;
  private nextPacketId = 1;
  private packets: ConveyorPacket[] = [];
  private glowPulses: GlowPulseWave[] = [];
  private particles: MatrixParticle[] = [];
  private toasts: FloatingToast[] = [];
  private chamberPulse = 0;
  private shakeAmount = 0;
  private hoveredGate = -1;

  // Hardware gamepad edge detection
  private prevGamepadButtons: boolean[] = [];

  // DOM references
  private readonly elHudLayer = document.getElementById('hud-layer')!;
  private readonly elScore = document.getElementById('hud-score')!;
  private readonly elOrders = document.getElementById('hud-orders')!;
  private readonly elBest = document.getElementById('hud-best')!;
  private readonly elClock = document.getElementById('hud-clock')!;
  private readonly elOrderName = document.getElementById('hud-order-name')!;
  private readonly elSpecGeo = document.getElementById('hud-spec-geo')!;
  private readonly elSpecBond = document.getElementById('hud-spec-bond')!;
  private readonly elSpecLen = document.getElementById('hud-spec-len')!;
  private readonly elBtnMute = document.getElementById('btn-mute')!;
  private readonly elBtnPhase = document.getElementById('btn-phase')!;
  private readonly elBtnPhaseLabel = document.getElementById('btn-phase-label')!;
  private readonly elBtnFlush = document.getElementById('btn-flush')!;
  private readonly elBtnFlushLabel = document.getElementById('btn-flush-label')!;
  private readonly elTitleOverlay = document.getElementById('title-overlay')!;
  private readonly elGameOverOverlay = document.getElementById('gameover-overlay')!;
  private readonly elGoScore = document.getElementById('go-score')!;
  private readonly elGoOrders = document.getElementById('go-orders')!;
  private readonly elGoBest = document.getElementById('go-best')!;

  private readonly geoButtons: Record<GeometryType, HTMLElement> = {
    circle: document.getElementById('btn-geo-circle')!,
    oval: document.getElementById('btn-geo-oval')!,
    kidney: document.getElementById('btn-geo-kidney')!,
  };

  private readonly bondButtons: Record<BondTier, HTMLElement> = {
    1: document.getElementById('btn-bond-1')!,
    2: document.getElementById('btn-bond-2')!,
    3: document.getElementById('btn-bond-3')!,
  };

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Could not acquire 2D canvas context');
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

  private async loadHighScore(): Promise<void> {
    const saved = await loadState<number>('follicle_foundry_high_score', 0);
    if (Number.isFinite(saved) && saved > this.highScore) {
      this.highScore = Math.floor(saved);
      this.syncHud();
    }
  }

  private persistHighScore(): void {
    if (this.score > this.highScore) {
      this.highScore = this.score;
      void saveState('follicle_foundry_high_score', this.highScore);
    }
  }

  private seedAmbientTitleWorkshop(): void {
    this.keratinCount = 3;
    this.sulfurCount = 2;
    this.bonds = [
      { t: 0.32, tier: 1, flash: 0 },
      { t: 0.68, tier: 1, flash: 0 },
    ];
    this.packets = [
      { id: 1, lane: 0, kind: 'keratin', progress: 0.25, routed: 'none', ventOffset: 0, rotation: 0, speed: 0.22, alive: true },
      { id: 2, lane: 1, kind: 'sulfur', progress: 0.58, routed: 'none', ventOffset: 0, rotation: 0, speed: 0.22, alive: true },
      { id: 3, lane: 2, kind: 'clump', progress: 0.42, routed: 'none', ventOffset: 0, rotation: 0, speed: 0.22, alive: true },
    ];
    this.nextPacketId = 10;
  }

  start(): void {
    this.lastTimestamp = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, (now - this.lastTimestamp) / 1000));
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

  dispose(): void {
    cancelAnimationFrame(this.rafId);
    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('keydown', this.onKeyDown);
    this.audio.dispose();
  }

  pause(): void {
    this.paused = true;
  }

  resume(): void {
    this.paused = false;
    this.lastTimestamp = performance.now();
  }

  startGame(): void {
    this.audio.unlockAndStartBgm();
    this.screen = 'playing';
    this.score = 0;
    this.ordersCompleted = 0;
    this.fossilClock = INITIAL_FOSSIL_CLOCK;
    this.pressure = 0;
    this.blowoutActive = false;
    this.fatigue = 0;
    this.phase = 'growth';
    this.transitionTimer = 0;

    this.order = createOrderForIndex(0);
    this.geometry = 'circle';
    this.bondTier = 1;
    this.gates = ['feed', 'feed', 'vent'];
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

    this.elHudLayer.classList.remove('hidden');
    this.elTitleOverlay.classList.add('hidden');
    this.elGameOverOverlay.classList.add('hidden');

    // Spawn initial inviting monomers right away
    this.spawnPacket(0, 'keratin');
    this.spawnPacket(1, 'sulfur');
    this.audio.playPhaseChange('growth');
    this.syncHud();
  }

  toggleGate(lane: 0 | 1 | 2): void {
    if (this.screen !== 'playing') return;
    this.audio.unlockAndStartBgm();
    this.gates[lane] = this.gates[lane] === 'feed' ? 'vent' : 'feed';
    this.audio.playGateSwitch(this.gates[lane] === 'feed');
    navigator.vibrate?.(10);
  }

  setGeometry(geo: GeometryType): void {
    if (this.screen !== 'playing') return;
    this.audio.unlockAndStartBgm();
    if (this.geometry === geo) return;
    this.geometry = geo;
    const step = geo === 'circle' ? 0 : geo === 'oval' ? 1 : 2;
    this.audio.playTuneClick(step);
    this.syncHud();
  }

  setBondTier(tier: BondTier): void {
    if (this.screen !== 'playing') return;
    this.audio.unlockAndStartBgm();
    if (this.bondTier === tier) return;
    this.bondTier = tier;
    this.audio.playTuneClick(tier + 2);
    this.syncHud();
  }

  toggleRest(): void {
    if (this.screen !== 'playing') return;
    this.audio.unlockAndStartBgm();
    if (this.phase === 'transition') return;
    if (this.phase === 'growth') {
      this.phase = 'rest';
      this.audio.playPhaseChange('rest');
      this.addToast(this.layout.chamberX, this.layout.chamberY - this.layout.chamberR - 34, 'REST CYCLE: COOLING', '#a78bfa');
    } else if (this.phase === 'rest') {
      this.phase = 'growth';
      this.audio.playPhaseChange('growth');
      this.addToast(this.layout.chamberX, this.layout.chamberY - this.layout.chamberR - 34, 'GROWTH RESUMED', '#38d9c0');
    }
    this.syncHud();
  }

  flushPressure(): void {
    if (this.screen !== 'playing') return;
    this.audio.unlockAndStartBgm();
    if (this.blowoutActive) {
      this.blowoutActive = false;
      this.pressure = 22;
      this.shakeAmount = 5;
      this.audio.playFlush();
      this.spawnMatrixParticles(this.layout.chamberX, this.layout.chamberY, '#f5b841', 14);
      this.addToast(this.layout.chamberX, this.layout.chamberY - 12, 'CLOG CLEARED!', '#4ade80');
      navigator.vibrate?.(20);
    } else if (this.pressure > 5) {
      this.pressure = Math.max(0, this.pressure - 34);
      this.audio.playFlush();
      this.spawnMatrixParticles(this.layout.chamberX - this.layout.chamberR * 0.7, this.layout.chamberY, '#38d9c0', 7);
      this.addToast(this.layout.chamberX, this.layout.chamberY - 12, 'PRESSURE VENTED', '#38d9c0');
    }
    this.syncHud();
  }

  /** Deterministic simulation advance (used by rAF loop and window.game.sim) */
  sim(seconds: number): void {
    const fixedDt = 1 / 60;
    let remaining = Math.max(0, seconds);
    while (remaining > 0.0001) {
      const dt = Math.min(fixedDt, remaining);
      this.step(dt);
      remaining -= dt;
    }
    this.render();
  }

  private step(dt: number): void {
    this.time += dt;
    this.conveyorOffset += dt * (this.blowoutActive ? 0.25 : 1.0);

    // Smoothly animate sorter gate blades
    for (let i = 0; i < 3; i++) {
      const target = this.gates[i] === 'feed' ? 0 : 1;
      this.gateAnim[i] += (target - this.gateAnim[i]) * Math.min(1, dt * 16);
    }

    // Smoothly morph cross-section geometry die
    const targetOval = this.geometry === 'oval' ? 1 : this.geometry === 'kidney' ? 0.55 : 0;
    const targetKidney = this.geometry === 'kidney' ? 1 : 0;
    this.geoMorph.ovalness += (targetOval - this.geoMorph.ovalness) * Math.min(1, dt * 10);
    this.geoMorph.kidneyness += (targetKidney - this.geoMorph.kidneyness) * Math.min(1, dt * 10);

    // Decay visual feedback pulses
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

    // On title screen, run gentle ambient conveyor preview
    if (this.screen === 'title') {
      for (const p of this.packets) {
        p.progress += p.speed * dt;
        p.rotation += dt * 0.8;
        if (p.progress > 1.35) {
          p.progress = 0;
          p.routed = 'none';
        } else if (p.progress >= 1 && p.routed === 'none') {
          p.routed = this.gates[p.lane];
        }
      }
      return;
    }

    if (this.screen !== 'playing') return;

    // 1. Fossil Clock countdown
    let clockRate = 1.0;
    if (this.blowoutActive) clockRate += 1.25;
    if (this.fatigue >= 95 && this.phase === 'growth') clockRate += 1.25;
    this.fossilClock = Math.max(0, this.fossilClock - dt * clockRate);

    if (this.fossilClock <= 0) {
      this.triggerDormancy();
      return;
    }

    // 2. Follicle Phase dynamics (Growth / Transition / Rest)
    if (this.phase === 'growth') {
      if (!this.blowoutActive) {
        // Fatigue builds gradually while actively weaving
        this.fatigue = Math.min(100, this.fatigue + dt * 4.2);
      }
      // Natural slow pressure bleed if not blown out
      if (!this.blowoutActive) {
        this.pressure = Math.max(0, this.pressure - dt * 2.4);
      }
    } else if (this.phase === 'rest') {
      // Rest phase rapidly cools fatigue and eases pressure
      this.fatigue = Math.max(0, this.fatigue - dt * 24);
      if (!this.blowoutActive) {
        this.pressure = Math.max(0, this.pressure - dt * 8);
      }
      if (this.fatigue <= 0.5) {
        this.fatigue = 0;
      }
    } else if (this.phase === 'transition') {
      this.transitionTimer += dt;
      this.fatigue = Math.max(0, this.fatigue - dt * 6);
      if (this.transitionTimer >= TRANSITION_DURATION) {
        this.finishOrderTransition();
      }
    }

    // 3. Packet Spawning
    const speedScale = 1 + Math.min(0.65, this.ordersCompleted * 0.06);
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      this.spawnNextWave();
      this.spawnTimer = Math.max(0.72, 1.38 / speedScale);
    }

    // 4. Advance Conveyor Packets
    for (let i = this.packets.length - 1; i >= 0; i--) {
      const p = this.packets[i];
      p.progress += p.speed * speedScale * dt;
      p.rotation += dt * (p.kind === 'clump' ? 1.8 : 0.7);

      if (p.routed === 'none' && p.progress >= 1) {
        const mode = this.gates[p.lane];
        p.routed = mode;
        if (mode === 'vent') {
          this.handlePacketVented(p);
        }
      }

      if (p.routed === 'feed' && p.progress >= 1.55) {
        this.handlePacketEnteredChamber(p);
        p.alive = false;
      } else if (p.routed === 'vent' && p.progress >= 1.38) {
        p.alive = false;
      }

      if (!p.alive) {
        this.packets.splice(i, 1);
      }
    }

    this.syncHud();
  }

  private spawnNextWave(): void {
    const lane = Math.floor(Math.random() * 3) as 0 | 1 | 2;
    const clumpChance = Math.min(0.32, 0.14 + this.ordersCompleted * 0.02);

    let kind: PacketKind;
    if (lane === 0) {
      kind = Math.random() < clumpChance * 0.7 ? 'clump' : 'keratin';
    } else if (lane === 1) {
      kind = Math.random() < clumpChance * 0.7 ? 'clump' : 'sulfur';
    } else {
      const r = Math.random();
      if (r < clumpChance + 0.14) kind = 'clump';
      else if (r < 0.65) kind = 'keratin';
      else kind = 'sulfur';
    }

    this.spawnPacket(lane, kind);
  }

  private spawnPacket(lane: 0 | 1 | 2, kind: PacketKind): void {
    // Avoid overlapping packets on the same lane near spawn
    const tooClose = this.packets.some((p) => p.lane === lane && p.progress < 0.24);
    if (tooClose) return;

    this.packets.push({
      id: this.nextPacketId++,
      lane,
      kind,
      progress: 0,
      routed: 'none',
      ventOffset: 0,
      rotation: Math.random() * Math.PI,
      speed: 0.28 + Math.random() * 0.04,
      alive: true,
    });
  }

  private handlePacketVented(p: ConveyorPacket): void {
    this.audio.playPacketVent();
    const gy = this.layout.laneYs[p.lane];
    if (p.kind === 'clump') {
      // Reward clean clog venting!
      this.score += 10;
      this.spawnMatrixParticles(this.layout.gateX + 18, gy + (p.lane === 0 ? -24 : 24), '#f5b841', 5);
    }
  }

  private handlePacketEnteredChamber(p: ConveyorPacket): void {
    const cx = this.layout.chamberX;
    const cy = this.layout.chamberY;

    // Clumps always spike pressure!
    if (p.kind === 'clump') {
      this.addPressure(28, 'CLOG INTAKE!');
      return;
    }

    // If blown out or resting, incoming feed clogs gates and raises pressure
    if (this.blowoutActive) {
      this.addPressure(15, 'GATE JAMMED!');
      return;
    }

    if (this.phase === 'rest') {
      this.addPressure(18, 'RESTING: VENT GATES');
      return;
    }

    if (this.phase === 'transition') {
      // Brief grace period during transition sealing
      this.addPressure(10, 'SEALING...');
      return;
    }

    // Active GROWTH weaving!
    const geoMatched = this.geometry === this.order.geometry;
    const bondMatched = this.bondTier === this.order.bondTier;

    if (p.kind === 'keratin') {
      if (this.keratinCount >= this.order.requiredKeratin) {
        this.addPressure(20, 'EXCESS KERATIN!');
        return;
      }
      if (!geoMatched) {
        // Wrong cross-section geometry creates slight back-pressure and warns engineer
        this.addPressure(14, `SET DIE: ${geometryLabel(this.order.geometry)}`);
        return;
      }

      const stepGain = this.fatigue >= 95 ? 0.5 : 1;
      this.keratinCount = Math.min(this.order.requiredKeratin, this.keratinCount + stepGain);
      this.score += 20;
      this.chamberPulse = 0.5;
      this.audio.playPacketIntake('keratin');
      this.spawnMatrixParticles(this.layout.strandStartX + 10, cy, '#38d9c0', 6);
      this.checkOrderReady();
    } else if (p.kind === 'sulfur') {
      if (this.sulfurCount >= this.order.requiredSulfur) {
        this.addPressure(20, 'EXCESS SULFUR!');
        return;
      }
      if (!bondMatched) {
        this.addPressure(14, `SET S-S: ${bondTierLabel(this.order.bondTier)}`);
        return;
      }

      this.sulfurCount += 1;
      this.score += 30;
      this.chamberPulse = 1.0;
      this.shakeAmount = Math.max(this.shakeAmount, 2.2);

      // Lock a visible sulfur disulfide bond along the braided keratin strand!
      const bondT = Math.max(
        0.12,
        Math.min(0.94, this.sulfurCount / (this.order.requiredSulfur + 0.35)),
      );
      this.bonds.push({
        t: bondT,
        tier: this.bondTier,
        flash: 1.0,
      });

      // Trigger GLOW PULSE along the strand
      this.glowPulses.push({
        pos: 0,
        color: this.bondTier === 3 ? '#f5b841' : this.bondTier === 2 ? '#a78bfa' : '#38d9c0',
        strength: 1.0,
      });

      // Trigger MATRIX SNAP geometric particles off the fresh bond
      const loomW = this.layout.strandEndX - this.layout.strandStartX;
      const snapX = this.layout.strandStartX + loomW * 0.92 * Math.max(0.15, this.getKeratinRatio()) * bondT;
      this.spawnMatrixParticles(snapX, cy, '#f5b841', 10);
      this.spawnMatrixParticles(snapX, cy, '#a78bfa', 5);

      // Trigger DEEP THRUM audio resonance
      this.audio.playBondLock(this.bondTier);
      navigator.vibrate?.(12);

      this.addToast(snapX, cy - 26, 'S-S BOND LOCKED', '#f5b841');
      this.checkOrderReady();
    }
  }

  private addPressure(amount: number, reason: string): void {
    this.pressure = Math.min(100, this.pressure + amount);
    this.shakeAmount = Math.max(this.shakeAmount, 3.2);
    this.addToast(this.layout.chamberX, this.layout.chamberY - 24, reason, '#f25f5c');

    if (this.pressure >= 100 && !this.blowoutActive) {
      this.blowoutActive = true;
      this.shakeAmount = 8;
      this.audio.playBlowout();
      this.spawnMatrixParticles(this.layout.chamberX, this.layout.chamberY, '#f25f5c', 18);
      navigator.vibrate?.([30, 40, 30]);
    } else {
      this.audio.playPressureWarn();
    }
  }

  private checkOrderReady(): void {
    if (
      this.keratinCount >= this.order.requiredKeratin &&
      this.sulfurCount >= this.order.requiredSulfur &&
      this.phase === 'growth'
    ) {
      // Enter TRANSITION (Catagen) phase to seal & detach the completed keratin armor!
      this.phase = 'transition';
      this.transitionTimer = 0;
      this.glowPulses.push({ pos: 0, color: '#ffffff', strength: 1.2 });
      this.audio.playOrderComplete();
      const midX = (this.layout.strandStartX + this.layout.strandEndX) * 0.5;
      this.spawnMatrixParticles(midX, this.layout.chamberY, '#38d9c0', 14);
      this.spawnMatrixParticles(midX, this.layout.chamberY, '#f5b841', 12);
      this.addToast(
        midX,
        this.layout.chamberY - 36,
        `${this.order.name} COMPLETE! +${this.order.scoreValue}`,
        '#4ade80',
      );
      this.syncHud();
    }
  }

  private finishOrderTransition(): void {
    this.ordersCompleted += 1;
    this.score += this.order.scoreValue;
    this.fossilClock = Math.min(120, this.fossilClock + this.order.timeBonus);
    this.persistHighScore();

    this.addToast(
      this.layout.chamberX,
      this.layout.chamberY - this.layout.chamberR - 36,
      `+${this.order.timeBonus}s FOSSIL CLOCK`,
      '#38d9c0',
    );

    // Advance to next armor order
    this.order = createOrderForIndex(this.ordersCompleted);
    this.keratinCount = 0;
    this.sulfurCount = 0;
    this.bonds = [];
    this.phase = 'growth';
    this.transitionTimer = 0;
    this.audio.playPhaseChange('growth');
    this.syncHud();
  }

  private triggerDormancy(): void {
    this.screen = 'gameover';
    this.persistHighScore();
    this.audio.playDormancy();
    this.elGoScore.textContent = String(this.score);
    this.elGoOrders.textContent = String(this.ordersCompleted);
    this.elGoBest.textContent = String(this.highScore);
    this.elHudLayer.classList.add('hidden');
    this.elGameOverOverlay.classList.remove('hidden');
    this.syncHud();
  }

  private spawnMatrixParticles(x: number, y: number, color: string, count: number): void {
    const shapes: MatrixParticle['shape'][] = ['diamond', 'triangle', 'hex', 'ring'];
    for (let i = 0; i < count; i++) {
      if (this.particles.length >= MAX_PARTICLES) {
        this.particles.shift();
      }
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.5;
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
        shape: shapes[i % shapes.length],
      });
    }
  }

  private stepParticles(dt: number): void {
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

  private addToast(x: number, y: number, text: string, color: string): void {
    if (this.toasts.length > 6) this.toasts.shift();
    this.toasts.push({
      x,
      y,
      vy: -26,
      text,
      color,
      life: 1.25,
      maxLife: 1.25,
    });
  }

  private stepToasts(dt: number): void {
    for (let i = this.toasts.length - 1; i >= 0; i--) {
      const t = this.toasts[i];
      t.y += t.vy * dt;
      t.life -= dt;
      if (t.life <= 0) {
        this.toasts.splice(i, 1);
      }
    }
  }

  private getKeratinRatio(): number {
    if (this.order.requiredKeratin <= 0) return 0;
    return Math.min(1, this.keratinCount / this.order.requiredKeratin);
  }

  private render(): void {
    const snap: RenderSnapshot = {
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
      hoveredGate: this.hoveredGate,
    };

    this.ctx.save();
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this.renderer.render(this.ctx, this.layout, snap);
    this.ctx.restore();
  }

  private syncHud(): void {
    this.elScore.textContent = String(this.score);
    this.elOrders.textContent = String(this.ordersCompleted);
    this.elBest.textContent = String(Math.max(this.highScore, this.score));

    this.elClock.textContent = `${this.fossilClock.toFixed(1)}s`;
    this.elClock.classList.remove('warn', 'crit');
    if (this.fossilClock <= 15) {
      this.elClock.classList.add('crit');
    } else if (this.fossilClock <= 30) {
      this.elClock.classList.add('warn');
    }

    this.elOrderName.textContent = this.order.name;

    const geoMatch = this.geometry === this.order.geometry;
    this.elSpecGeo.textContent = `DIE: ${geometryLabel(this.order.geometry)}`;
    this.elSpecGeo.className = `spec-pill ${geoMatch ? 'matched' : 'mismatch'}`;

    const bondMatch = this.bondTier === this.order.bondTier;
    this.elSpecBond.textContent = `S-S: ${bondTierLabel(this.order.bondTier)} (${this.sulfurCount}/${this.order.requiredSulfur})`;
    this.elSpecBond.className = `spec-pill ${bondMatch && this.sulfurCount >= this.order.requiredSulfur ? 'matched' : bondMatch ? '' : 'mismatch'}`;

    const lenPct = Math.round(this.getKeratinRatio() * 100);
    this.elSpecLen.textContent = `LEN: ${lenPct}%`;
    this.elSpecLen.className = `spec-pill ${lenPct >= 100 ? 'matched' : ''}`;

    // Console active states
    (Object.keys(this.geoButtons) as GeometryType[]).forEach((geo) => {
      this.geoButtons[geo].classList.toggle('active', this.geometry === geo);
    });
    ([1, 2, 3] as BondTier[]).forEach((tier) => {
      this.bondButtons[tier].classList.toggle('active-sulfur', this.bondTier === tier);
    });

    this.elBtnPhase.classList.toggle('active-rest', this.phase === 'rest');
    this.elBtnPhaseLabel.textContent = this.phase === 'rest' ? 'GROW' : 'REST';

    this.elBtnFlush.classList.toggle('alert-btn', this.blowoutActive || this.pressure >= 75);
    this.elBtnFlushLabel.textContent = this.blowoutActive ? 'UNCLOG!' : 'FLUSH';

    this.elBtnMute.textContent = this.audio.isMuted() ? 'SFX OFF' : 'SFX ON';
  }

  getExposedState(): ExposedGameState {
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
      gates: [...this.gates] as [GateMode, GateMode, GateMode],
      orderName: this.order.name,
      keratinProgress: Number(this.getKeratinRatio().toFixed(2)),
      sulfurProgress: Number(
        (this.order.requiredSulfur > 0 ? this.sulfurCount / this.order.requiredSulfur : 0).toFixed(2),
      ),
      player: {
        geometry: this.geometry,
        bondTier: this.bondTier,
        phase: this.phase,
      },
    };
  }

  private bindEvents(): void {
    window.addEventListener('resize', this.onResize);
    window.addEventListener('keydown', this.onKeyDown);

    // Touch-aware hint copy on title screen
    if (window.matchMedia('(pointer: coarse)').matches) {
      const hintGates = document.getElementById('hint-gates');
      if (hintGates) {
        hintGates.textContent = 'Tap gates on the left to FEED proteins or VENT clogs & prevent blowout.';
      }
    }

    // Start & Restart CTAs
    document.getElementById('btn-start')?.addEventListener('click', () => this.startGame());
    document.getElementById('btn-restart')?.addEventListener('click', () => this.startGame());

    // Mute toggle
    this.elBtnMute.addEventListener('click', () => {
      this.audio.toggleMute();
      this.syncHud();
    });

    // Geometry buttons
    (Object.keys(this.geoButtons) as GeometryType[]).forEach((geo) => {
      this.geoButtons[geo].addEventListener('click', () => this.setGeometry(geo));
    });

    // Sulfur bond strength buttons
    ([1, 2, 3] as BondTier[]).forEach((tier) => {
      this.bondButtons[tier].addEventListener('click', () => this.setBondTier(tier));
    });

    // Phase & Flush buttons
    this.elBtnPhase.addEventListener('click', () => this.toggleRest());
    this.elBtnFlush.addEventListener('click', () => this.flushPressure());

    // Direct canvas pointer interactions (gates & chamber)
    this.canvas.addEventListener('pointerdown', (e) => {
      const rect = this.canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      this.handleCanvasTap(x, y);
    });

    this.canvas.addEventListener('pointermove', (e) => {
      const rect = this.canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      this.hoveredGate = this.hitTestGate(x, y);
      this.canvas.style.cursor = this.hoveredGate >= 0 ? 'pointer' : 'default';
    });

    this.canvas.addEventListener('pointerleave', () => {
      this.hoveredGate = -1;
      this.canvas.style.cursor = 'default';
    });
  }

  private hitTestGate(x: number, y: number): number {
    for (let lane = 0; lane < 3; lane++) {
      const dx = x - this.layout.gateX;
      const dy = y - this.layout.laneYs[lane];
      if (Math.hypot(dx, dy) <= this.layout.gateHitRadius + 10) {
        return lane;
      }
    }
    return -1;
  }

  private handleCanvasTap(x: number, y: number): void {
    if (this.screen !== 'playing') return;

    const gateIdx = this.hitTestGate(x, y);
    if (gateIdx >= 0) {
      this.toggleGate(gateIdx as 0 | 1 | 2);
      return;
    }

    // Tapping the central chamber flushes blowout or cycles geometry
    const distChamber = Math.hypot(x - this.layout.chamberX, y - this.layout.chamberY);
    if (distChamber <= this.layout.chamberR + 18) {
      if (this.blowoutActive) {
        this.flushPressure();
      } else {
        const next: GeometryType =
          this.geometry === 'circle' ? 'oval' : this.geometry === 'oval' ? 'kidney' : 'circle';
        this.setGeometry(next);
      }
    }
  }

  private readonly onResize = (): void => {
    this.handleResize();
  };

  private handleResize(): void {
    const w = Math.max(320, window.innerWidth);
    const h = Math.max(240, window.innerHeight);
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.round(w * this.dpr);
    this.canvas.height = Math.round(h * this.dpr);
    this.layout = computeLayout(w, h);
    this.render();
  }

  private readonly onKeyDown = (e: KeyboardEvent): void => {
    if (e.repeat) return;
    const key = e.key.toLowerCase();

    if (this.screen !== 'playing') {
      if (key === 'enter' || key === ' ') {
        e.preventDefault();
        this.startGame();
      }
      return;
    }

    if (key === '1') this.toggleGate(0);
    else if (key === '2') this.toggleGate(1);
    else if (key === '3') this.toggleGate(2);
    else if (key === 'q' || key === 'a') this.setGeometry('circle');
    else if (key === 'w' || key === 's') this.setGeometry('oval');
    else if (key === 'e' || key === 'd') this.setGeometry('kidney');
    else if (key === 'z') this.setBondTier(1);
    else if (key === 'x') this.setBondTier(2);
    else if (key === 'c') this.setBondTier(3);
    else if (key === 'r') this.toggleRest();
    else if (key === ' ') {
      e.preventDefault();
      this.flushPressure();
    } else if (key === 'm') {
      this.audio.toggleMute();
      this.syncHud();
    }
  };

  /** Hardware gamepad support via navigator.getGamepads() */
  private pollGamepad(): void {
    if (typeof navigator.getGamepads !== 'function') return;
    const pads = navigator.getGamepads();
    const pad = pads?.[0];
    if (!pad) return;

    const pressed = pad.buttons.map((b) => b.pressed);
    const justPressed = (idx: number): boolean => Boolean(pressed[idx] && !this.prevGamepadButtons[idx]);

    if (this.screen !== 'playing') {
      if (justPressed(0) || justPressed(9)) this.startGame();
    } else {
      if (justPressed(0)) this.flushPressure(); // A -> Flush
      if (justPressed(1)) this.toggleRest(); // B -> Rest
      if (justPressed(2)) {
        // X -> cycle geometry
        const next: GeometryType =
          this.geometry === 'circle' ? 'oval' : this.geometry === 'oval' ? 'kidney' : 'circle';
        this.setGeometry(next);
      }
      if (justPressed(3)) {
        // Y -> cycle bond tier
        const next = ((this.bondTier % 3) + 1) as BondTier;
        this.setBondTier(next);
      }
      if (justPressed(12)) this.toggleGate(0); // D-pad Up -> Gate 1
      if (justPressed(14) || justPressed(15)) this.toggleGate(1); // D-pad Left/Right -> Gate 2
      if (justPressed(13)) this.toggleGate(2); // D-pad Down -> Gate 3
    }

    this.prevGamepadButtons = pressed;
  }
}
