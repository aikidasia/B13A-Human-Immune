import { GATE_ANCHORS } from './nephronPath';
import type {
  GameScreen,
  GateId,
  GateLevel,
  NephronTelemetry,
  PhysioStateConfig,
  PhysioStateId,
  ReabsorbFlash,
  SimEvent,
  SoluteParticle,
  SoluteType,
  ToxicBlockage,
} from './types';

export const GATE_REABSORB_RATES: Record<GateLevel, number> = {
  0: 0.14, // LOW
  1: 0.58, // NORM
  2: 0.94, // HIGH
};

export const GATE_LEVEL_LABELS: Record<GateLevel, string> = {
  0: 'LOW',
  1: 'NORM',
  2: 'HIGH',
};

const PHYSIO_STATES: Record<PhysioStateId, PhysioStateConfig> = {
  BALANCED: {
    id: 'BALANCED',
    label: 'BALANCED HOMEOSTASIS',
    shortHint: 'Steady blood flow — keep Glucose HIGH, Water & Salt NORM.',
    accentColor: '#38e8ff',
    duration: 18,
    spawnWeights: { water: 0.40, glucose: 0.20, salt: 0.22, toxin: 0.18 },
    hydrationDrift: -0.65,
    pressureFactor: 1.0,
    toxinDrift: 1.35,
    phDrift: 0.0,
    flowMultiplier: 1.0,
  },
  DESERT_HIKE: {
    id: 'DESERT_HIKE',
    label: 'DESERT HIKE · DEHYDRATION',
    shortHint: 'Water scarce & pressure spikes fast — Water HIGH, lower Pressure!',
    accentColor: '#ff9638',
    duration: 24,
    spawnWeights: { water: 0.25, glucose: 0.20, salt: 0.28, toxin: 0.27 },
    hydrationDrift: -3.2,
    pressureFactor: 1.55,
    toxinDrift: 1.8,
    phDrift: -0.008,
    flowMultiplier: 0.92,
  },
  ELECTROLYTE_SPIKE: {
    id: 'ELECTROLYTE_SPIKE',
    label: 'ELECTROLYTE MINERAL SPIKE',
    shortHint: 'Mineral surge! Drop SALT GATE to LOW to protect Blood pH!',
    accentColor: '#3effa8',
    duration: 20,
    spawnWeights: { water: 0.26, glucose: 0.12, salt: 0.44, toxin: 0.18 },
    hydrationDrift: -1.1,
    pressureFactor: 1.15,
    toxinDrift: 1.5,
    phDrift: 0.018,
    flowMultiplier: 1.18,
  },
  HEAVY_WATER: {
    id: 'HEAVY_WATER',
    label: 'HEAVY WATER INTAKE',
    shortHint: 'Over-hydration risk! Drop WATER GATE to LOW & raise Pressure!',
    accentColor: '#4da8ff',
    duration: 24,
    spawnWeights: { water: 0.56, glucose: 0.14, salt: 0.14, toxin: 0.16 },
    hydrationDrift: 3.1,
    pressureFactor: 0.85,
    toxinDrift: 1.25,
    phDrift: -0.006,
    flowMultiplier: 1.28,
  },
};

const STATE_SEQUENCE: PhysioStateId[] = [
  'BALANCED',
  'DESERT_HIKE',
  'ELECTROLYTE_SPIKE',
  'HEAVY_WATER',
];

export class NephronSimulation {
  public screen: GameScreen = 'title';
  public paused = false;

  public score = 0;
  public highScore = 0;
  public timeSurvived = 0;
  public litersFiltered = 0;

  public bloodPH = 7.40;
  public hydration = 66;
  public toxinClearance = 82;
  public integrity = 100;

  public filtrationPressure = 0.52;
  public tubularPressure = 36;

  public gates: Record<GateId, GateLevel> = {
    glucose: 2,
    water: 1,
    salt: 1,
  };

  public flushCooldown = 0;
  public readonly flushMaxCooldown = 10;
  public flushWaveT = -1;
  public bypassFlash = 0;

  public particles: SoluteParticle[] = [];
  public blockages: ToxicBlockage[] = [];
  public flashes: ReabsorbFlash[] = [];

  public physioIndex = 0;
  public physioTimer = 0;
  public waveNumber = 1;
  public comboMultiplier = 1;
  public statusBanner = 'SYSTEMS NOMINAL';
  public statusTone: 'ok' | 'warn' | 'danger' = 'ok';
  public failReason = '';

  public capillaryPulse = 0;
  public bladderPulse = 0;

  private nextParticleId = 1;
  private nextBlockageId = 1;
  private spawnAccumulator = 0;
  private blockageSpawnCooldown = 12;
  private stableStreak = 0;
  private pendingEvents: SimEvent[] = [];

  constructor() {
    this.seedAmbientParticles();
  }

  public drainEvents(): SimEvent[] {
    if (this.pendingEvents.length === 0) return [];
    const out = this.pendingEvents;
    this.pendingEvents = [];
    return out;
  }

  private emit(ev: SimEvent): void {
    this.pendingEvents.push(ev);
  }

  private seedAmbientParticles(): void {
    this.particles = [];
    const types: SoluteType[] = ['water', 'glucose', 'salt', 'toxin'];
    for (let i = 0; i < 28; i++) {
      this.particles.push({
        id: this.nextParticleId++,
        type: types[i % types.length],
        t: (i / 28) * 0.96,
        lane: (Math.sin(i * 2.3) * 0.65),
        speedMul: 0.9 + (i % 5) * 0.05,
        checkedGates: 0,
        reabsorbing: false,
        reabsorbProgress: 0,
        reabsorbStartX: 0,
        reabsorbStartY: 0,
        reabsorbTargetX: 0,
        reabsorbTargetY: 0,
        trapped: false,
      });
    }
  }

  public start(): void {
    this.screen = 'playing';
    this.paused = false;
    this.score = 0;
    this.timeSurvived = 0;
    this.litersFiltered = 0;

    this.bloodPH = 7.40;
    this.hydration = 66;
    this.toxinClearance = 84;
    this.integrity = 100;

    this.filtrationPressure = 0.52;
    this.tubularPressure = 34;

    this.gates = {
      glucose: 2,
      water: 1,
      salt: 1,
    };

    this.flushCooldown = 0;
    this.flushWaveT = -1;
    this.bypassFlash = 0;

    this.blockages = [];
    this.flashes = [];
    this.physioIndex = 0;
    this.physioTimer = PHYSIO_STATES[STATE_SEQUENCE[0]].duration;
    this.waveNumber = 1;
    this.comboMultiplier = 1;
    this.stableStreak = 0;
    this.blockageSpawnCooldown = 14;
    this.statusBanner = 'HOMEOSTASIS STABLE';
    this.statusTone = 'ok';
    this.failReason = '';
    this.seedAmbientParticles();
  }

  public setPressure(val: number): void {
    this.filtrationPressure = Math.max(0.15, Math.min(1.0, val));
  }

  public nudgePressure(delta: number): void {
    this.setPressure(this.filtrationPressure + delta);
  }

  public setGate(gate: GateId, level: GateLevel): void {
    if (this.gates[gate] === level) return;
    this.gates[gate] = level;
    this.emit({ type: 'gate_change', gate, level });
  }

  public cycleGate(gate: GateId): GateLevel {
    const next = ((this.gates[gate] + 1) % 3) as GateLevel;
    this.setGate(gate, next);
    return next;
  }

  public triggerFlush(): boolean {
    if (this.screen !== 'playing' || this.paused) return false;
    if (this.flushCooldown > 0) return false;

    this.flushCooldown = this.flushMaxCooldown;
    this.flushWaveT = 0.0;
    this.emit({ type: 'flush' });
    return true;
  }

  public getCurrentPhysio(): PhysioStateConfig {
    return PHYSIO_STATES[STATE_SEQUENCE[this.physioIndex % STATE_SEQUENCE.length]];
  }

  public getNextPhysio(): PhysioStateConfig {
    return PHYSIO_STATES[STATE_SEQUENCE[(this.physioIndex + 1) % STATE_SEQUENCE.length]];
  }

  public step(rawDt: number): void {
    const dt = Math.min(0.05, Math.max(0, rawDt));
    if (dt <= 0) return;

    this.capillaryPulse = Math.max(0, this.capillaryPulse - dt * 2.2);
    this.bladderPulse = Math.max(0, this.bladderPulse - dt * 2.4);
    this.bypassFlash = Math.max(0, this.bypassFlash - dt * 1.4);

    // Update reabsorption flashes
    for (let i = this.flashes.length - 1; i >= 0; i--) {
      this.flashes[i].life -= dt;
      if (this.flashes[i].life <= 0) {
        this.flashes.splice(i, 1);
      }
    }

    // Demo mode on title screen
    if (this.screen === 'title') {
      this.stepDemoParticles(dt);
      return;
    }

    if (this.screen !== 'playing' || this.paused) return;

    const physio = this.getCurrentPhysio();
    const difficultyMul = 1 + (this.waveNumber - 1) * 0.14;

    this.timeSurvived += dt;
    this.litersFiltered += dt * (0.28 + this.filtrationPressure * 0.65);

    // Physiological state cycle timer
    this.physioTimer -= dt;
    if (this.physioTimer <= 0) {
      this.physioIndex = (this.physioIndex + 1) % STATE_SEQUENCE.length;
      if (this.physioIndex === 0) {
        this.waveNumber++;
      }
      const nextCfg = this.getCurrentPhysio();
      this.physioTimer = Math.max(13, nextCfg.duration - (this.waveNumber - 1) * 1.1);
      this.emit({ type: 'state_change', stateId: nextCfg.id });
    }

    // Flush cooldown & wave travel
    if (this.flushCooldown > 0) {
      this.flushCooldown = Math.max(0, this.flushCooldown - dt);
    }
    if (this.flushWaveT >= 0) {
      this.flushWaveT += dt * 1.35;
      // Clear blockages ahead of or hit by the flush wave
      for (let i = this.blockages.length - 1; i >= 0; i--) {
        if (this.flushWaveT >= this.blockages[i].t - 0.04) {
          this.blockages.splice(i, 1);
          this.toxinClearance = Math.min(100, this.toxinClearance + 7);
          this.score += Math.round(85 * this.comboMultiplier);
          this.emit({ type: 'blockage_clear' });
        }
      }
      // Sweep trapped or toxin particles forward rapidly
      for (const p of this.particles) {
        if (Math.abs(p.t - this.flushWaveT) < 0.12) {
          p.trapped = false;
          if (p.type === 'toxin') {
            p.t = Math.min(0.99, p.t + dt * 0.85);
          }
        }
      }
      // Relieve tubular pressure during flush
      this.tubularPressure = Math.max(18, this.tubularPressure - dt * 42);
      if (this.flushWaveT > 1.08) {
        this.flushWaveT = -1;
      }
    }

    // Blockage spawning in Distal Tubule
    this.blockageSpawnCooldown -= dt;
    if (this.blockageSpawnCooldown <= 0 && this.blockages.length < 2) {
      const lowFlowRisk = this.filtrationPressure < 0.42 ? 1.4 : 1.0;
      const toxinRisk = this.toxinClearance < 65 ? 1.3 : 1.0;
      if (Math.random() < 0.55 * lowFlowRisk * toxinRisk) {
        const tPos = 0.72 + Math.random() * 0.11;
        // Avoid spawning right on top of another blockage
        const tooClose = this.blockages.some((b) => Math.abs(b.t - tPos) < 0.06);
        if (!tooClose) {
          this.blockages.push({
            id: this.nextBlockageId++,
            t: tPos,
            severity: 0.45,
            pulsePhase: 0,
          });
          this.emit({ type: 'blockage_spawn' });
        }
      }
      this.blockageSpawnCooldown = Math.max(8, 16 - this.waveNumber * 1.2);
    }

    for (const b of this.blockages) {
      b.pulsePhase += dt * 4.5;
      b.severity = Math.min(1.0, b.severity + dt * 0.032 * difficultyMul);
    }

    // Tubular pressure physics
    const blockageResistance = this.blockages.reduce((acc, b) => acc + b.severity * 26, 0);
    const closedGateDrag =
      (this.gates.water === 2 ? 6 : 0) +
      (this.gates.salt === 2 ? 4 : 0);
    const targetPressure =
      (16 + this.filtrationPressure * 64) * physio.pressureFactor +
      blockageResistance +
      closedGateDrag;
    const pressureLerp = targetPressure > this.tubularPressure ? 1.55 : 2.1;
    this.tubularPressure += (targetPressure - this.tubularPressure) * Math.min(1, dt * pressureLerp);
    this.tubularPressure = Math.max(8, Math.min(104, this.tubularPressure));

    // Emergency bypass trigger when tubular pressure hits 100!
    if (this.tubularPressure >= 100) {
      this.tubularPressure = 44;
      this.bypassFlash = 1.0;
      this.hydration = Math.max(0, this.hydration - 16);
      this.integrity = Math.max(0, this.integrity - 10);
      this.bladderPulse = 1.0;
      this.stableStreak = 0;
      this.comboMultiplier = 1;
      this.emit({ type: 'bypass' });
    }

    // Passive physiological drift
    this.hydration += physio.hydrationDrift * dt * (0.9 + (difficultyMul - 1) * 0.5);
    this.toxinClearance -= physio.toxinDrift * dt * difficultyMul;
    // Slight natural homeostatic drift toward neutral + state bias
    this.bloodPH += (physio.phDrift + (7.40 - this.bloodPH) * 0.03) * dt;

    // Spawn new solutes at Glomerulus based on filtration pressure
    const spawnRate = (4.2 + this.filtrationPressure * 11.5) * physio.flowMultiplier;
    this.spawnAccumulator += spawnRate * dt;
    while (this.spawnAccumulator >= 1 && this.particles.length < 130) {
      this.spawnAccumulator -= 1;
      this.spawnSolute(physio.spawnWeights);
    }

    // Advance solutes along the tubule
    const baseSpeed = (0.095 + this.filtrationPressure * 0.175) * (1 - Math.min(0.45, blockageResistance * 0.01));
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      if (p.reabsorbing) {
        p.reabsorbProgress += dt * 3.4;
        if (p.reabsorbProgress >= 1) {
          this.particles.splice(i, 1);
        }
        continue;
      }

      // Check blockage trapping
      let blocked = false;
      for (const b of this.blockages) {
        if (p.t >= b.t - 0.025 && p.t <= b.t + 0.018 && p.type === 'toxin') {
          p.trapped = true;
          b.severity = Math.min(1.0, b.severity + dt * 0.08);
          blocked = true;
          break;
        }
      }
      if (!blocked) {
        p.trapped = false;
        p.t += baseSpeed * p.speedMul * dt;
      }

      // Selective Reabsorption Gates
      for (let gIdx = 0; gIdx < GATE_ANCHORS.length; gIdx++) {
        const mask = 1 << gIdx;
        if ((p.checkedGates & mask) !== 0) continue;
        const anchor = GATE_ANCHORS[gIdx];
        if (p.t >= anchor.t) {
          p.checkedGates |= mask;
          if (p.type === anchor.id) {
            const chance = GATE_REABSORB_RATES[this.gates[anchor.id]];
            if (Math.random() < chance) {
              p.reabsorbing = true;
              p.reabsorbProgress = 0;
              this.onSoluteReabsorbed(p.type);
              break;
            }
          }
        }
      }

      // Reached Bladder (Collecting Duct outlet)
      if (!p.reabsorbing && p.t >= 1.0) {
        this.onSoluteExcreted(p.type);
        this.particles.splice(i, 1);
      }
    }

    // Clamp vitals
    this.hydration = Math.max(0, Math.min(100, this.hydration));
    this.toxinClearance = Math.max(0, Math.min(100, this.toxinClearance));
    this.bloodPH = Math.max(7.00, Math.min(7.80, this.bloodPH));

    // Evaluate Homeostasis & Integrity
    const phOk = this.bloodPH >= 7.30 && this.bloodPH <= 7.50;
    const phDanger = this.bloodPH < 7.22 || this.bloodPH > 7.58;
    const hydroOk = this.hydration >= 44 && this.hydration <= 84;
    const hydroDanger = this.hydration < 26 || this.hydration > 94;
    const toxinOk = this.toxinClearance >= 46;
    const toxinDanger = this.toxinClearance < 24;

    let drain = 0;
    let warnMsg = 'HOMEOSTASIS STABLE';
    let tone: 'ok' | 'warn' | 'danger' = 'ok';
    let primaryCause = '';

    if (this.bypassFlash > 0.25) {
      warnMsg = 'EMERGENCY BYPASS FLOOD! LOWER PRESSURE!';
      tone = 'danger';
    } else if (this.blockages.length > 0 && this.tubularPressure > 78) {
      warnMsg = 'TUBULE CLOGGED — TRIGGER CHEMICAL FLUSH!';
      tone = 'danger';
    } else if (phDanger) {
      drain += 6.2;
      warnMsg = this.bloodPH < 7.22 ? 'CRITICAL ACIDOSIS (LOW pH)!' : 'CRITICAL ALKALOSIS (HIGH pH)!';
      primaryCause = this.bloodPH < 7.22 ? 'Severe Acidosis (Blood pH too low)' : 'Severe Alkalosis (Blood pH too high)';
      tone = 'danger';
    } else if (hydroDanger) {
      drain += 6.5;
      warnMsg = this.hydration < 26 ? 'SEVERE DEHYDRATION!' : 'CRITICAL OVER-HYDRATION!';
      primaryCause = this.hydration < 26 ? 'Severe Dehydration' : 'Critical Over-Hydration (Hyponatremia)';
      tone = 'danger';
    } else if (toxinDanger) {
      drain += 6.0;
      warnMsg = 'TOXIC UREMIA! BOOST FILTRATION!';
      primaryCause = 'Acute Toxic Buildup (Uremia)';
      tone = 'danger';
    } else if (!phOk || !hydroOk || !toxinOk || this.tubularPressure > 82 || this.blockages.length > 0) {
      if (!phOk) drain += 1.6;
      if (!hydroOk) drain += 1.8;
      if (!toxinOk) drain += 1.6;
      tone = 'warn';
      if (this.tubularPressure > 82) {
        warnMsg = 'HIGH TUBULAR PRESSURE — REDUCE FILTRATION';
      } else if (this.blockages.length > 0) {
        warnMsg = 'TOXIC CLOT IN DISTAL TUBULE — FLUSH READY';
      } else if (!hydroOk) {
        warnMsg = this.hydration < 44 ? 'LOW HYDRATION — RAISE WATER GATE' : 'HIGH HYDRATION — LOWER WATER GATE';
      } else if (!phOk) {
        warnMsg = this.bloodPH < 7.30 ? 'LOW pH — RAISE SALT & GLUCOSE GATES' : 'HIGH pH — DROP SALT GATE';
      } else {
        warnMsg = 'TOXINS RISING — INCREASE FILTRATION';
      }
    }

    this.statusBanner = warnMsg;
    this.statusTone = tone;

    if (drain > 0) {
      this.integrity = Math.max(0, this.integrity - drain * dt);
      if (tone === 'danger') {
        this.stableStreak = 0;
        this.comboMultiplier = 1;
        this.emit({ type: 'warning' });
      }
    } else {
      // All vitals green! Regenerate integrity & reward score
      this.integrity = Math.min(100, this.integrity + 3.2 * dt);
      this.stableStreak += dt;
      this.comboMultiplier = this.stableStreak > 16 ? 3 : this.stableStreak > 7 ? 2 : 1;
      this.score += 18 * this.comboMultiplier * dt;
    }

    if (this.integrity <= 0) {
      this.integrity = 0;
      this.screen = 'gameover';
      this.failReason = primaryCause || 'Homeostasis Collapse';
      if (Math.floor(this.score) > this.highScore) {
        this.highScore = Math.floor(this.score);
      }
      this.emit({ type: 'gameover' });
    }
  }

  private stepDemoParticles(dt: number): void {
    this.spawnAccumulator += 6.5 * dt;
    while (this.spawnAccumulator >= 1 && this.particles.length < 44) {
      this.spawnAccumulator -= 1;
      this.spawnSolute(PHYSIO_STATES.BALANCED.spawnWeights);
    }
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      if (p.reabsorbing) {
        p.reabsorbProgress += dt * 3.0;
        if (p.reabsorbProgress >= 1) this.particles.splice(i, 1);
        continue;
      }
      p.t += 0.14 * p.speedMul * dt;
      for (let gIdx = 0; gIdx < GATE_ANCHORS.length; gIdx++) {
        const mask = 1 << gIdx;
        if ((p.checkedGates & mask) !== 0) continue;
        const anchor = GATE_ANCHORS[gIdx];
        if (p.t >= anchor.t) {
          p.checkedGates |= mask;
          if (p.type === anchor.id && Math.random() < 0.7) {
            p.reabsorbing = true;
            p.reabsorbProgress = 0;
            this.capillaryPulse = Math.min(1, this.capillaryPulse + 0.15);
            break;
          }
        }
      }
      if (!p.reabsorbing && p.t >= 1.0) {
        this.particles.splice(i, 1);
      }
    }
  }

  private spawnSolute(weights: Record<SoluteType, number>): void {
    const r = Math.random();
    let acc = weights.water;
    let type: SoluteType = 'water';
    if (r < acc) {
      type = 'water';
    } else if (r < (acc += weights.glucose)) {
      type = 'glucose';
    } else if (r < (acc += weights.salt)) {
      type = 'salt';
    } else {
      type = 'toxin';
    }

    this.particles.push({
      id: this.nextParticleId++,
      type,
      t: 0.0,
      lane: (Math.random() * 2 - 1) * 0.62,
      speedMul: 0.88 + Math.random() * 0.24,
      checkedGates: 0,
      reabsorbing: false,
      reabsorbProgress: 0,
      reabsorbStartX: 0,
      reabsorbStartY: 0,
      reabsorbTargetX: 0,
      reabsorbTargetY: 0,
      trapped: false,
    });
  }

  private onSoluteReabsorbed(type: SoluteType): void {
    this.capillaryPulse = Math.min(1, this.capillaryPulse + 0.22);
    if (type === 'water') {
      this.hydration += 1.45;
      this.score += 3 * this.comboMultiplier;
    } else if (type === 'glucose') {
      // Glucose helps buffer pH gently toward 7.40 and awards bonus score
      this.bloodPH += (7.40 - this.bloodPH) * 0.08 + 0.004;
      this.score += 6 * this.comboMultiplier;
    } else if (type === 'salt') {
      // Salt raises pH / osmolarity
      this.bloodPH += 0.011;
      this.hydration += 0.22;
      this.score += 4 * this.comboMultiplier;
    }
    this.emit({ type: 'reabsorb', solute: type });
  }

  private onSoluteExcreted(type: SoluteType): void {
    this.bladderPulse = Math.min(1, this.bladderPulse + 0.16);
    if (type === 'toxin') {
      this.toxinClearance = Math.min(100, this.toxinClearance + 2.6);
      this.score += 12 * this.comboMultiplier;
    } else if (type === 'water') {
      this.hydration -= 0.72;
    } else if (type === 'salt') {
      // Excreting salt lowers pH slightly
      this.bloodPH -= 0.009;
    } else if (type === 'glucose') {
      // Losing glucose to urine gently drops pH
      this.bloodPH -= 0.006;
    }
  }

  public getTelemetry(): NephronTelemetry {
    const physio = this.getCurrentPhysio();
    const nextPhysio = this.getNextPhysio();
    return {
      screen: this.screen,
      score: Math.floor(this.score),
      highScore: Math.max(this.highScore, Math.floor(this.score)),
      timeSurvived: this.timeSurvived,
      litersFiltered: this.litersFiltered,
      bloodPH: this.bloodPH,
      hydration: this.hydration,
      toxinClearance: this.toxinClearance,
      integrity: this.integrity,
      filtrationPressure: this.filtrationPressure,
      tubularPressure: this.tubularPressure,
      gates: { ...this.gates },
      flushCooldown: this.flushCooldown,
      flushMaxCooldown: this.flushMaxCooldown,
      flushWaveT: this.flushWaveT,
      bypassFlash: this.bypassFlash,
      physioState: physio.id,
      physioLabel: physio.label,
      physioHint: physio.shortHint,
      physioAccent: physio.accentColor,
      physioTimeLeft: Math.max(0, this.physioTimer),
      nextPhysioLabel: nextPhysio.label,
      waveNumber: this.waveNumber,
      comboMultiplier: this.comboMultiplier,
      activeBlockages: this.blockages.length,
      statusBanner: this.statusBanner,
      statusTone: this.statusTone,
      failReason: this.failReason,
    };
  }
}
