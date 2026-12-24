import type {
  BloodParticle,
  ExertionPhaseConfig,
  FibrillationSpark,
  FloatingCue,
  GamePublicState,
  GameScreen,
  PulseRing,
  SimEvent,
  ValveState,
} from './types';

export const EXERTION_PHASES: ExertionPhaseConfig[] = [
  {
    id: 'resting',
    label: 'RESTING SLEEP',
    startBpm: 62,
    endBpm: 62,
    durationSec: 15,
    strokeBaseMl: 68,
    isRamp: false,
    hasFibrillation: false,
  },
  {
    id: 'ramp_walk',
    label: 'RAMP UP · WAKE',
    startBpm: 62,
    endBpm: 96,
    durationSec: 11,
    strokeBaseMl: 84,
    isRamp: true,
    hasFibrillation: false,
  },
  {
    id: 'walk',
    label: 'BRISK WALK',
    startBpm: 96,
    endBpm: 96,
    durationSec: 14,
    strokeBaseMl: 95,
    isRamp: false,
    hasFibrillation: false,
  },
  {
    id: 'ramp_sprint',
    label: 'SPRINT SURGE · MATCH BEAT',
    startBpm: 96,
    endBpm: 132,
    durationSec: 10,
    strokeBaseMl: 112,
    isRamp: true,
    hasFibrillation: false,
  },
  {
    id: 'sprint',
    label: 'FULL SPRINT · FIB ALERT',
    startBpm: 132,
    endBpm: 136,
    durationSec: 19,
    strokeBaseMl: 128,
    isRamp: false,
    hasFibrillation: true,
  },
  {
    id: 'cooldown',
    label: 'RECOVERY COOL-DOWN',
    startBpm: 132,
    endBpm: 66,
    durationSec: 9,
    strokeBaseMl: 80,
    isRamp: true,
    hasFibrillation: false,
  },
];

/** Physiological AV target offset inside a 0..1 cardiac cycle */
export const AV_TARGET_PHASE = 0.29;

export class CardiacSim {
  public screen: GameScreen = 'title';
  public stamina = 100;
  public score = 0;
  public highScore = 0;
  public streak = 0;
  public bestStreak = 0;
  public totalBeats = 0;
  public cycleNumber = 1;

  public phaseIndex = 0;
  public phaseElapsed = 0;
  public targetBpm = 62;
  public actualBpm = 62;
  public strokeVolume = 68;

  /** Beat phase in [0, 1); SA fires around 0.0, AV fires around AV_TARGET_PHASE */
  public beatPhase = 0.72;
  public saFiredThisCycle = false;
  public avFiredThisCycle = false;
  private saMissChecked = false;
  private avMissChecked = false;
  private lastSaTime = -1;
  public simTime = 0;

  /** Visual / physiological feedback timers */
  public atrialSqueeze = 0;
  public ventricularSqueeze = 0;
  public purkinjeGlow = 0;
  public backflowTimer = 0;
  public flowVelocity = 0.28;
  public alertText = '';
  public alertKind: 'info' | 'warn' | 'fib' | 'ramp' = 'info';
  public alertTimer = 0;
  public gameOverReason =
    'Valve backflow and arrhythmia drained systemic oxygen. Recalibrate the pacemaker and restart circulation.';

  public valves: Record<ValveState['id'], ValveState> = {
    tricuspid: { id: 'tricuspid', open: 0, targetOpen: 0, backflowFlash: 0 },
    pulmonary: { id: 'pulmonary', open: 0, targetOpen: 0, backflowFlash: 0 },
    mitral: { id: 'mitral', open: 0, targetOpen: 0, backflowFlash: 0 },
    aortic: { id: 'aortic', open: 0, targetOpen: 0, backflowFlash: 0 },
  };

  public rings: PulseRing[] = [];
  public fibSparks: FibrillationSpark[] = [];
  public cues: FloatingCue[] = [];
  public blood: BloodParticle[] = [];

  /** Real-time ECG oscilloscope buffer (120 samples in -1..1) */
  public ecgSamples: number[] = new Array(120).fill(0);
  private ecgAccum = 0;
  private ecgImpulseQueue = 0;
  private ecgPWave = 0;
  private ecgQrs = 0;
  private ecgTWave = 0;

  private nextId = 1;
  private fibCooldown = 2.4;
  private pendingEvents: SimEvent[] = [];

  constructor() {
    this.initBloodParticles();
  }

  private initBloodParticles(): void {
    this.blood = [];
    const perLoop = 42;
    for (let i = 0; i < perLoop; i++) {
      this.blood.push({
        loop: 'pulmonary',
        t: i / perLoop,
        laneOffset: ((i % 3) - 1) * 0.28,
        size: 3.5 + (i % 3) * 0.85,
        speedMul: 0.92 + (i % 4) * 0.05,
      });
      this.blood.push({
        loop: 'systemic',
        t: i / perLoop,
        laneOffset: ((i % 3) - 1) * 0.28,
        size: 3.8 + (i % 3) * 0.9,
        speedMul: 0.95 + (i % 4) * 0.05,
      });
    }
  }

  public get currentPhase(): ExertionPhaseConfig {
    return EXERTION_PHASES[this.phaseIndex] ?? EXERTION_PHASES[0];
  }

  public resetRun(): void {
    this.screen = 'playing';
    this.stamina = 100;
    this.score = 0;
    this.streak = 0;
    this.bestStreak = 0;
    this.totalBeats = 0;
    this.cycleNumber = 1;
    this.phaseIndex = 0;
    this.phaseElapsed = 0;
    this.targetBpm = EXERTION_PHASES[0].startBpm;
    this.actualBpm = this.targetBpm;
    this.strokeVolume = EXERTION_PHASES[0].strokeBaseMl;

    // Start beatPhase at 0.62 so the player gets a clean ~0.37s lead-in to the first SA beat
    this.beatPhase = 0.62;
    this.saFiredThisCycle = false;
    this.avFiredThisCycle = false;
    this.saMissChecked = false;
    this.avMissChecked = false;
    this.lastSaTime = -1;
    this.simTime = 0;

    this.atrialSqueeze = 0;
    this.ventricularSqueeze = 0;
    this.purkinjeGlow = 0;
    this.backflowTimer = 0;
    this.flowVelocity = 0.34;

    this.rings = [];
    this.fibSparks = [];
    this.cues = [];
    this.fibCooldown = 2.2;
    this.ecgSamples.fill(0);
    this.setAlert('SYNC SA -> AV ON THE CONVERGING RINGS', 'info', 3.0);

    for (const v of Object.values(this.valves)) {
      v.open = 0;
      v.targetOpen = 0;
      v.backflowFlash = 0;
    }
  }

  public setAlert(
    text: string,
    kind: 'info' | 'warn' | 'fib' | 'ramp',
    durationSec: number,
  ): void {
    this.alertText = text;
    this.alertKind = kind;
    this.alertTimer = durationSec;
  }

  public drainEvents(): SimEvent[] {
    if (this.pendingEvents.length === 0) return [];
    const copy = this.pendingEvents;
    this.pendingEvents = [];
    return copy;
  }

  private emit(ev: SimEvent): void {
    this.pendingEvents.push(ev);
  }

  private addCue(text: string, color: string, nx: number, ny: number): void {
    this.cues.push({
      id: this.nextId++,
      text,
      color,
      nx,
      ny,
      age: 0,
      maxAge: 0.85,
    });
  }

  public step(dtRaw: number): void {
    const dt = Math.min(Math.max(dtRaw, 0), 0.05);
    this.simTime += dt;

    // Title screen gentle ambient auto-beating preview
    if (this.screen === 'title') {
      this.stepTitleAmbient(dt);
      return;
    }

    if (this.screen === 'gameover') {
      this.stepVisualDecays(dt);
      this.stepEcg(dt, true);
      return;
    }

    // 1. Advance exertion phase & target BPM
    const phase = this.currentPhase;
    this.phaseElapsed += dt;
    const phaseT = Math.min(1, this.phaseElapsed / phase.durationSec);
    const cycleBpmBonus = Math.min(16, (this.cycleNumber - 1) * 6);
    const startBpm = phase.startBpm + (phase.id === 'sprint' ? cycleBpmBonus : 0);
    const endBpm = phase.endBpm + (phase.id === 'sprint' ? cycleBpmBonus : 0);
    this.targetBpm = startBpm + (endBpm - startBpm) * phaseT;

    const desiredStroke =
      phase.strokeBaseMl + (this.streak > 4 ? 8 : 0) - (this.backflowTimer > 0 ? 18 : 0);
    this.strokeVolume += (desiredStroke - this.strokeVolume) * Math.min(1, dt * 3.5);

    if (this.phaseElapsed >= phase.durationSec) {
      this.phaseElapsed = 0;
      this.phaseIndex = (this.phaseIndex + 1) % EXERTION_PHASES.length;
      if (this.phaseIndex === 0) {
        this.cycleNumber += 1;
      }
      const next = this.currentPhase;
      this.emit({ type: 'phase_change', label: next.label });
      if (next.hasFibrillation) {
        this.fibCooldown = 1.6;
        this.setAlert('FULL SPRINT · TAP ERRATIC FIBRILLATION SPARKS!', 'fib', 3.4);
      } else if (next.isRamp) {
        this.setAlert(`${next.label} · MATCH ACCELERATING BEAT`, 'ramp', 2.8);
      } else {
        this.setAlert(`${next.label} · ${Math.round(next.startBpm)} BPM`, 'info', 2.4);
      }
    }

    // 2. Advance cardiac cycle beat phase
    const periodSec = 60 / Math.max(40, this.targetBpm);
    const prevPhase = this.beatPhase;
    this.beatPhase += dt / periodSec;

    // Check missed SA window (passed 0.21 without firing SA)
    if (!this.saMissChecked && this.beatPhase > 0.21 && this.beatPhase < 0.55) {
      this.saMissChecked = true;
      if (!this.saFiredThisCycle) {
        this.handleMiss('MISSED SA', -0.26, -0.26);
      }
    }

    // Check missed AV window (passed AV_TARGET_PHASE + 0.22 without firing AV)
    if (!this.avMissChecked && this.beatPhase > AV_TARGET_PHASE + 0.22) {
      this.avMissChecked = true;
      if (!this.avFiredThisCycle) {
        this.handleMiss('MISSED AV', 0.02, -0.02);
      }
    }

    // Wrap cycle
    if (this.beatPhase >= 1) {
      this.beatPhase -= 1;
      // Preserve early SA fire if player hit just before wrap (handled in triggerSA)
      if (prevPhase < 0.82 || !this.saFiredThisCycle) {
        this.saFiredThisCycle = false;
      }
      this.avFiredThisCycle = false;
      this.saMissChecked = false;
      this.avMissChecked = false;
    }

    // 3. Fibrillation events during Full Sprint
    if (phase.hasFibrillation) {
      this.fibCooldown -= dt;
      if (this.fibCooldown <= 0 && this.fibSparks.length < 2) {
        this.spawnFibrillationSpark();
        this.fibCooldown = Math.max(1.8, 3.2 - this.cycleNumber * 0.25);
      }
    }

    for (let i = this.fibSparks.length - 1; i >= 0; i--) {
      const sp = this.fibSparks[i];
      sp.age += dt;
      sp.pulsePhase += dt * 16;
      if (sp.age >= sp.maxAge) {
        this.fibSparks.splice(i, 1);
        this.triggerBackflow('FIBRILLATION SURGE!', sp.nx, sp.ny, 11);
        this.emit({ type: 'fib_expire' });
      }
    }

    // 4. Stamina clamping & game over check
    if (this.backflowTimer > 0) {
      this.stamina = Math.max(0, this.stamina - dt * 5.2);
    }
    if (this.stamina <= 0) {
      this.stamina = 0;
      this.screen = 'gameover';
      this.highScore = Math.max(this.highScore, this.score);
      this.emit({ type: 'gameover' });
      return;
    }

    // 5. Visual decays, valves, blood particles, ECG
    this.stepVisualDecays(dt);
    this.stepEcg(dt, false);
  }

  private stepTitleAmbient(dt: number): void {
    const periodSec = 60 / 64;
    const prev = this.beatPhase;
    this.beatPhase = (this.beatPhase + dt / periodSec) % 1;
    if (prev > this.beatPhase) {
      this.atrialSqueeze = 1;
      this.valves.tricuspid.targetOpen = 0.9;
      this.valves.mitral.targetOpen = 0.9;
      this.rings.push({
        kind: 'sa',
        nx: -0.30,
        ny: -0.25,
        age: 0,
        maxAge: 0.65,
        maxRadius: 0.44,
      });
      this.ecgPWave = 1;
    }
    if (prev < AV_TARGET_PHASE && this.beatPhase >= AV_TARGET_PHASE) {
      this.ventricularSqueeze = 1;
      this.purkinjeGlow = 1;
      this.valves.tricuspid.targetOpen = 0;
      this.valves.mitral.targetOpen = 0;
      this.valves.pulmonary.targetOpen = 1;
      this.valves.aortic.targetOpen = 1;
      this.flowVelocity = 0.56;
      this.rings.push({
        kind: 'av',
        nx: -0.02,
        ny: -0.04,
        age: 0,
        maxAge: 0.7,
        maxRadius: 0.54,
      });
      this.ecgQrs = 1;
    }
    this.stepVisualDecays(dt);
    this.stepEcg(dt, false);
  }

  private stepVisualDecays(dt: number): void {
    this.atrialSqueeze = Math.max(0, this.atrialSqueeze - dt * 4.5);
    this.ventricularSqueeze = Math.max(0, this.ventricularSqueeze - dt * 3.8);
    this.purkinjeGlow = Math.max(0, this.purkinjeGlow - dt * 3.2);
    this.backflowTimer = Math.max(0, this.backflowTimer - dt);
    if (this.alertTimer > 0) {
      this.alertTimer = Math.max(0, this.alertTimer - dt);
    }

    // Smooth valves back toward neutral closed after impulse decays
    if (this.atrialSqueeze < 0.15 && this.backflowTimer <= 0) {
      this.valves.tricuspid.targetOpen = 0;
      this.valves.mitral.targetOpen = 0;
    }
    if (this.ventricularSqueeze < 0.15 && this.backflowTimer <= 0) {
      this.valves.pulmonary.targetOpen = 0;
      this.valves.aortic.targetOpen = 0;
    }

    for (const v of Object.values(this.valves)) {
      v.open += (v.targetOpen - v.open) * Math.min(1, dt * 16);
      v.backflowFlash = Math.max(0, v.backflowFlash - dt * 2.4);
    }

    // Blood velocity relaxes toward steady baseline (or reverses during backflow)
    const baseVel = 0.16 + (this.targetBpm / 140) * 0.22;
    const targetVel = this.backflowTimer > 0 ? -0.38 : baseVel;
    this.flowVelocity += (targetVel - this.flowVelocity) * Math.min(1, dt * 4.2);

    for (const p of this.blood) {
      p.t = (p.t + this.flowVelocity * p.speedMul * 0.52 * dt + 1) % 1;
    }

    for (let i = this.rings.length - 1; i >= 0; i--) {
      this.rings[i].age += dt;
      if (this.rings[i].age >= this.rings[i].maxAge) {
        this.rings.splice(i, 1);
      }
    }

    for (let i = this.cues.length - 1; i >= 0; i--) {
      this.cues[i].age += dt;
      if (this.cues[i].age >= this.cues[i].maxAge) {
        this.cues.splice(i, 1);
      }
    }
  }

  private stepEcg(dt: number, flatline: boolean): void {
    this.ecgAccum += dt;
    const sampleInterval = 1 / 60;
    while (this.ecgAccum >= sampleInterval) {
      this.ecgAccum -= sampleInterval;
      let val = 0;
      if (!flatline) {
        if (this.ecgPWave > 0) {
          val += Math.sin(this.ecgPWave * Math.PI) * 0.28;
          this.ecgPWave = Math.max(0, this.ecgPWave - 0.16);
        }
        if (this.ecgQrs > 0) {
          const phase = 1 - this.ecgQrs;
          if (phase < 0.2) val -= 0.22;
          else if (phase < 0.55) val += 0.98;
          else val -= 0.35;
          this.ecgQrs = Math.max(0, this.ecgQrs - 0.14);
          if (this.ecgQrs === 0) this.ecgTWave = 1;
        } else if (this.ecgTWave > 0) {
          val += Math.sin(this.ecgTWave * Math.PI) * 0.22;
          this.ecgTWave = Math.max(0, this.ecgTWave - 0.1);
        }
        if (this.fibSparks.length > 0) {
          val += (Math.sin(this.simTime * 54) * 0.24 + Math.cos(this.simTime * 83) * 0.18);
        }
        if (this.backflowTimer > 0) {
          val -= Math.sin(this.simTime * 36) * 0.28;
        }
        if (this.ecgImpulseQueue !== 0) {
          val += this.ecgImpulseQueue;
          this.ecgImpulseQueue = 0;
        }
      }
      this.ecgSamples.shift();
      this.ecgSamples.push(Math.max(-1, Math.min(1, val)));
    }
  }

  /** Player triggers SA Node (Atrial contraction) */
  public triggerSA(): void {
    if (this.screen !== 'playing') return;

    const periodSec = 60 / Math.max(40, this.targetBpm);
    // Signed distance to phase 0.0 (wrapped to [-0.5, 0.5])
    let phaseErr = this.beatPhase;
    if (phaseErr > 0.5) phaseErr -= 1;
    const dtErr = Math.abs(phaseErr * periodSec);

    // Prevent double-firing SA in the same cycle
    if (this.saFiredThisCycle && this.beatPhase < 0.72) {
      this.triggerBackflow('DOUBLE SA · BACKFLOW!', -0.26, -0.25, 6);
      return;
    }

    const perfectWin = 0.125;
    const goodWin = 0.235;

    if (dtErr <= goodWin) {
      const isPerfect = dtErr <= perfectWin;
      this.saFiredThisCycle = true;
      this.saMissChecked = true;
      this.atrialSqueeze = 1;
      this.ecgPWave = 1;

      // Update actual measured BPM from SA intervals
      if (this.lastSaTime > 0) {
        const delta = this.simTime - this.lastSaTime;
        if (delta > 0.25 && delta < 1.8) {
          const instBpm = 60 / delta;
          this.actualBpm = this.actualBpm * 0.65 + instBpm * 0.35;
        }
      }
      this.lastSaTime = this.simTime;

      // Open Tricuspid & Mitral valves cleanly to fill ventricles
      this.valves.tricuspid.targetOpen = 1;
      this.valves.mitral.targetOpen = 1;
      this.flowVelocity = Math.max(this.flowVelocity, 0.42);
      this.backflowTimer = Math.max(0, this.backflowTimer - 0.35);

      const pts = (isPerfect ? 100 : 60) * (1 + Math.min(2, Math.floor(this.streak / 5) * 0.25));
      this.score += Math.round(pts);
      this.stamina = Math.min(100, this.stamina + (isPerfect ? 1.8 : 0.9));

      this.rings.push({
        kind: 'sa',
        nx: -0.30,
        ny: -0.25,
        age: 0,
        maxAge: 0.58,
        maxRadius: 0.46,
      });
      this.addCue(isPerfect ? 'SA SYNC!' : 'SA GOOD', '#38bdf8', -0.28, -0.34);
      this.emit({ type: isPerfect ? 'sa_perfect' : 'sa_good' });
    } else {
      this.triggerBackflow('OFF-BEAT SA · BACKFLOW!', -0.26, -0.25, 7);
    }
  }

  /** Player triggers AV Node (Ventricular contraction) */
  public triggerAV(): void {
    if (this.screen !== 'playing') return;

    const periodSec = 60 / Math.max(40, this.targetBpm);
    let phaseErr = this.beatPhase - AV_TARGET_PHASE;
    if (phaseErr > 0.5) phaseErr -= 1;
    if (phaseErr < -0.5) phaseErr += 1;
    const dtErr = Math.abs(phaseErr * periodSec);

    if (this.avFiredThisCycle) {
      this.triggerBackflow('DOUBLE AV · BACKFLOW!', 0.04, -0.02, 6);
      return;
    }

    const perfectWin = 0.13;
    const goodWin = 0.24;

    if (dtErr <= goodWin) {
      const isPerfect = dtErr <= perfectWin && this.saFiredThisCycle;
      this.avFiredThisCycle = true;
      this.avMissChecked = true;
      this.ventricularSqueeze = 1;
      this.purkinjeGlow = 1;
      this.ecgQrs = 1;
      this.totalBeats += 1;

      // Snap Tricuspid & Mitral valves shut, blast Pulmonary & Aortic open!
      this.valves.tricuspid.targetOpen = 0;
      this.valves.mitral.targetOpen = 0;
      this.valves.pulmonary.targetOpen = 1;
      this.valves.aortic.targetOpen = 1;
      this.flowVelocity = 0.72 + (this.targetBpm / 140) * 0.26;
      this.backflowTimer = 0;

      this.streak += 1;
      this.bestStreak = Math.max(this.bestStreak, this.streak);

      const mult = 1 + Math.min(2.5, Math.floor(this.streak / 4) * 0.25);
      const pts = (isPerfect ? 130 : 80) * mult;
      this.score += Math.round(pts);
      this.highScore = Math.max(this.highScore, this.score);
      this.stamina = Math.min(100, this.stamina + (isPerfect ? 2.8 : 1.4));

      this.rings.push({
        kind: 'av',
        nx: -0.02,
        ny: -0.04,
        age: 0,
        maxAge: 0.64,
        maxRadius: 0.56,
      });
      this.addCue(
        isPerfect ? `PERFECT! ×${this.streak}` : 'AV PUMP',
        isPerfect ? '#fbbf24' : '#fb7185',
        0.14,
        -0.14,
      );
      this.emit({ type: isPerfect ? 'av_perfect' : 'av_good' });
    } else {
      this.triggerBackflow('VALVE BACKFLOW!', 0.04, -0.02, 8);
    }
  }

  /** Stabilize an active ectopic fibrillation spark (by ID or oldest spark) */
  public clearFibrillation(sparkId?: number): boolean {
    if (this.screen !== 'playing' || this.fibSparks.length === 0) return false;
    const idx =
      sparkId !== undefined
        ? this.fibSparks.findIndex((s) => s.id === sparkId)
        : 0;
    if (idx < 0) return false;

    const sp = this.fibSparks[idx];
    this.fibSparks.splice(idx, 1);

    this.score += 180;
    this.highScore = Math.max(this.highScore, this.score);
    this.stamina = Math.min(100, this.stamina + 3.5);
    this.rings.push({
      kind: 'fib',
      nx: sp.nx,
      ny: sp.ny,
      age: 0,
      maxAge: 0.5,
      maxRadius: 0.32,
    });
    this.addCue('STABILIZED +180', '#f472b6', sp.nx, sp.ny - 0.06);
    this.emit({ type: 'fib_clear' });
    return true;
  }

  private spawnFibrillationSpark(): void {
    // Ectopic foci on ventricular/atrial outer walls
    const spots: Array<[number, number]> = [
      [-0.32, 0.12],
      [0.30, 0.14],
      [0.24, -0.22],
      [-0.22, 0.28],
      [0.18, 0.30],
    ];
    const pick = spots[Math.floor(Math.random() * spots.length)];
    this.fibSparks.push({
      id: this.nextId++,
      nx: pick[0],
      ny: pick[1],
      age: 0,
      maxAge: 2.35,
      pulsePhase: 0,
    });
    this.setAlert('IRRITABLE FIBRILLATION · TAP SPARK OR PRESS F!', 'fib', 2.4);
    this.emit({ type: 'fib_spawn' });
  }

  private handleMiss(label: string, nx: number, ny: number): void {
    this.stamina = Math.max(0, this.stamina - 4.8);
    this.streak = 0;
    this.backflowTimer = Math.max(this.backflowTimer, 0.45);
    this.addCue(label, '#f97316', nx, ny);
    this.emit({ type: 'miss', label });
  }

  private triggerBackflow(
    reason: string,
    nx: number,
    ny: number,
    staminaCost: number,
  ): void {
    this.stamina = Math.max(0, this.stamina - staminaCost);
    this.streak = 0;
    this.backflowTimer = 0.75;
    this.flowVelocity = -0.46;
    this.ecgImpulseQueue = -0.65;

    // Valves buckle backward
    for (const v of Object.values(this.valves)) {
      v.targetOpen = -0.52;
      v.backflowFlash = 1;
    }

    this.rings.push({
      kind: 'backflow',
      nx,
      ny,
      age: 0,
      maxAge: 0.55,
      maxRadius: 0.45,
    });
    this.addCue(reason, '#fb7185', nx, ny - 0.04);
    this.setAlert(`${reason} · RECOVER SA -> AV RHYTHM`, 'warn', 1.8);
    this.emit({ type: 'backflow', label: reason });
  }

  /** Normalized convergence [0..1] for SA approach ring (1.0 right at beat 0) */
  public getSaApproach(): number {
    const dist = this.beatPhase > 0.5 ? 1 - this.beatPhase : 0;
    if (this.beatPhase < 0.16 && !this.saFiredThisCycle) return 1;
    if (dist > 0 && dist < 0.42) return 1 - dist / 0.42;
    return 0;
  }

  /** Normalized convergence [0..1] for AV approach ring (1.0 right at AV_TARGET_PHASE) */
  public getAvApproach(): number {
    const dist = AV_TARGET_PHASE - this.beatPhase;
    if (this.beatPhase >= AV_TARGET_PHASE && this.beatPhase < AV_TARGET_PHASE + 0.16 && !this.avFiredThisCycle) {
      return 1;
    }
    if (dist > 0 && dist < 0.34) return 1 - dist / 0.34;
    return 0;
  }

  public getPublicState(): GamePublicState {
    return {
      screen: this.screen,
      score: this.score,
      highScore: this.highScore,
      lives: Math.ceil(this.stamina / 25),
      stamina: Math.round(this.stamina * 10) / 10,
      streak: this.streak,
      bestStreak: this.bestStreak,
      actualBpm: Math.round(this.actualBpm),
      targetBpm: Math.round(this.targetBpm),
      strokeVolume: Math.round(this.strokeVolume),
      phase: this.currentPhase.id,
      phaseLabel: this.currentPhase.label,
      cycleNumber: this.cycleNumber,
      backflowActive: this.backflowTimer > 0,
      fibrillationCount: this.fibSparks.length,
      player: {
        x: 0,
        y: 0,
        streak: this.streak,
        stamina: Math.round(this.stamina),
      },
    };
  }
}
