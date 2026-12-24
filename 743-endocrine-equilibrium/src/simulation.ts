import {
  DANGER_MAX,
  DANGER_MIN,
  EVENT_META,
  LOOP_DEFS,
  PALETTE,
  SAFE_MAX,
  SAFE_MIN,
  SIM_CONFIG,
} from './config';
import {
  ActivePhysiologicalEvent,
  EventType,
  GameScreen,
  GameStateSnapshot,
  HormoneCapsule,
  HormoneLoopState,
  RhythmFeedback,
  SimEventCallbacks,
} from './types';

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function classifyZone(value: number): 'safe' | 'caution' | 'danger' {
  if (value >= SAFE_MIN && value <= SAFE_MAX) return 'safe';
  if (value <= DANGER_MIN || value >= DANGER_MAX) return 'danger';
  return 'caution';
}

export class EndocrineSimulation {
  public screen: GameScreen = 'title';
  public paused = false;

  public loops: HormoneLoopState[] = [];
  public capsules: HormoneCapsule[] = [];
  public activeEvent: ActivePhysiologicalEvent | null = null;

  public score = 0;
  public bestScore = 0;
  public shift = 1;
  public bestShift = 1;
  public elapsed = 0;
  public stability = 100;
  public pulsesDelivered = 0;

  public beatPhase = 0; // 0..1
  public beatPeriod = SIM_CONFIG.baseBeatPeriod;
  public rhythmStreak = 0;
  public rhythmSyncs = 0;
  public lastRhythmFeedback: RhythmFeedback = 'none';
  public rhythmFeedbackTimer = 0;
  public rhythmTapCooldown = 0;

  public gameOverCause = '';

  private nextCapsuleId = 1;
  private eventCooldown = 4.2;
  private eventSequenceIndex = 0;
  private warningTimer = 0;
  private demoPulseTimer = 1.1;
  private rngSeed = 1337;
  private callbacks: SimEventCallbacks;

  constructor(callbacks: SimEventCallbacks = {}) {
    this.callbacks = callbacks;
    this.reset('title');
  }

  public setCallbacks(callbacks: SimEventCallbacks): void {
    this.callbacks = callbacks;
  }

  public setRecords(bestScore: number, bestShift: number): void {
    if (Number.isFinite(bestScore) && bestScore > this.bestScore) {
      this.bestScore = Math.floor(bestScore);
    }
    if (Number.isFinite(bestShift) && bestShift > this.bestShift) {
      this.bestShift = Math.floor(bestShift);
    }
  }

  private rand(): number {
    // Deterministic LCG for reproducible window.game.sim() tests
    this.rngSeed = (this.rngSeed * 1664525 + 1013904223) >>> 0;
    return this.rngSeed / 0xffffffff;
  }

  public reset(screen: GameScreen = 'playing'): void {
    this.screen = screen;
    this.paused = false;
    this.score = 0;
    this.shift = 1;
    this.elapsed = 0;
    this.stability = 100;
    this.pulsesDelivered = 0;
    this.beatPhase = 0.25;
    this.beatPeriod = SIM_CONFIG.baseBeatPeriod;
    this.rhythmStreak = 0;
    this.rhythmSyncs = 0;
    this.lastRhythmFeedback = 'none';
    this.rhythmFeedbackTimer = 0;
    this.rhythmTapCooldown = 0;
    this.activeEvent = null;
    this.capsules = [];
    this.gameOverCause = '';
    this.eventCooldown = 3.8;
    this.eventSequenceIndex = 0;
    this.warningTimer = 0;
    this.demoPulseTimer = 0.7;
    this.rngSeed = 420743;

    this.loops = LOOP_DEFS.map((def, i) => ({
      id: def.id,
      value: 50 + (i === 0 ? 4 : i === 1 ? -3 : 2),
      velocity: 0,
      clampActive: false,
      clampEnergy: 1,
      clampLockout: 0,
      cooldownDown: 0,
      cooldownUp: 0,
      arrivalFlash: 0,
      arrivalColor: def.accentHex,
      dominoPush: 0,
      zone: 'safe',
    }));
  }

  public emitPulse(loopIndex: number, direction: -1 | 1): boolean {
    if (this.screen !== 'playing' || this.paused) return false;
    const loop = this.loops[loopIndex];
    const def = LOOP_DEFS[loopIndex];
    if (!loop || !def) return false;

    if (direction < 0 && loop.cooldownDown > 0) return false;
    if (direction > 0 && loop.cooldownUp > 0) return false;

    if (direction < 0) {
      loop.cooldownDown = SIM_CONFIG.pulseCooldownSeconds;
    } else {
      loop.cooldownUp = SIM_CONFIG.pulseCooldownSeconds;
    }

    const capsule: HormoneCapsule = {
      id: this.nextCapsuleId++,
      loopIndex,
      direction,
      impact: direction * SIM_CONFIG.capsuleDirectImpact,
      progress: 0,
      speed: SIM_CONFIG.capsuleTravelSpeed,
      colorHex: direction < 0 ? def.downHormone.colorHex : def.upHormone.colorHex,
      isDisturbance: false,
    };
    this.capsules.push(capsule);
    this.callbacks.onPulseSent?.(loopIndex, direction);
    return true;
  }

  public toggleClamp(loopIndex: number): boolean {
    if (this.screen !== 'playing' || this.paused) return false;
    const loop = this.loops[loopIndex];
    if (!loop) return false;

    if (!loop.clampActive) {
      if (loop.clampLockout > 0 || loop.clampEnergy < 0.16) return false;
      loop.clampActive = true;
      this.callbacks.onClampToggle?.(loopIndex, true);
      return true;
    } else {
      loop.clampActive = false;
      this.callbacks.onClampToggle?.(loopIndex, false);
      return true;
    }
  }

  public tapRhythm(): RhythmFeedback {
    if (this.screen !== 'playing' || this.paused) return 'none';
    if (this.rhythmTapCooldown > 0) return 'none';
    this.rhythmTapCooldown = 0.22;

    // Distance to beat peak (0.0 or 1.0)
    const dist = Math.min(this.beatPhase, 1 - this.beatPhase);
    let quality: RhythmFeedback = 'miss';

    if (dist <= SIM_CONFIG.rhythmPerfectWindow) {
      quality = 'perfect';
      this.rhythmStreak += 1;
      this.rhythmSyncs += 1;
      this.stability = clamp(this.stability + 4.8, 0, 100);
      this.score += Math.round(35 * (1 + Math.min(this.rhythmStreak, 8) * 0.2));
      // Calming homeostatic nudge & velocity damping across all 3 loops
      for (const loop of this.loops) {
        loop.velocity *= 0.45;
        loop.value += (50 - loop.value) * 0.1;
      }
    } else if (dist <= SIM_CONFIG.rhythmGoodWindow) {
      quality = 'good';
      this.rhythmStreak += 1;
      this.rhythmSyncs += 1;
      this.stability = clamp(this.stability + 2.4, 0, 100);
      this.score += Math.round(18 * (1 + Math.min(this.rhythmStreak, 8) * 0.15));
      for (const loop of this.loops) {
        loop.velocity *= 0.68;
        loop.value += (50 - loop.value) * 0.05;
      }
    } else {
      quality = 'miss';
      this.rhythmStreak = 0;
    }

    this.lastRhythmFeedback = quality;
    this.rhythmFeedbackTimer = 0.7;
    this.callbacks.onRhythmTap?.(quality, this.rhythmStreak);
    return quality;
  }

  public triggerEvent(type: EventType): void {
    const meta = EVENT_META[type];
    this.activeEvent = {
      type,
      title: meta.title,
      subtitle: meta.subtitle,
      elapsed: 0,
      duration: meta.duration,
      phase: 'active',
      accentHex: meta.accentHex,
      accentCss: meta.accentCss,
      pulseTimer: 0.15,
    };
    this.callbacks.onEventStart?.(this.activeEvent);
  }

  private spawnDisturbanceCapsule(loopIndex: number, impact: number, colorHex: number): void {
    this.capsules.push({
      id: this.nextCapsuleId++,
      loopIndex,
      direction: 0,
      impact,
      progress: 0,
      speed: 0.92,
      colorHex,
      isDisturbance: true,
    });
  }

  public step(dtSeconds: number): void {
    const dt = clamp(dtSeconds, 0, 0.1);
    if (this.paused) return;

    // Gentle living demo animation behind the Title screen
    if (this.screen === 'title') {
      this.stepTitleDemo(dt);
      return;
    }

    if (this.screen !== 'playing') return;

    this.elapsed += dt;

    // Escalating shifts
    const newShift = 1 + Math.floor(this.elapsed / SIM_CONFIG.shiftDurationSeconds);
    if (newShift > this.shift) {
      this.shift = newShift;
      if (this.shift > this.bestShift) this.bestShift = this.shift;
      this.callbacks.onShiftUp?.(this.shift);
    }

    // Rhythm beat clock (speeds up during Adrenaline spike!)
    const targetPeriod =
      this.activeEvent?.type === 'adrenaline_spike'
        ? SIM_CONFIG.adrenalineBeatPeriod
        : Math.max(1.16, SIM_CONFIG.baseBeatPeriod - (this.shift - 1) * 0.045);
    this.beatPeriod += (targetPeriod - this.beatPeriod) * Math.min(1, dt * 4);
    this.beatPhase = (this.beatPhase + dt / this.beatPeriod) % 1;

    if (this.rhythmFeedbackTimer > 0) {
      this.rhythmFeedbackTimer = Math.max(0, this.rhythmFeedbackTimer - dt);
      if (this.rhythmFeedbackTimer === 0) this.lastRhythmFeedback = 'none';
    }
    if (this.rhythmTapCooldown > 0) {
      this.rhythmTapCooldown = Math.max(0, this.rhythmTapCooldown - dt);
    }

    // Manage physiological events
    this.updateEvents(dt);

    // Update capsules traveling through bloodstream ("Slow-Mail")
    for (let i = this.capsules.length - 1; i >= 0; i--) {
      const c = this.capsules[i];
      const loop = this.loops[c.loopIndex];
      const speedMult = loop.clampActive ? SIM_CONFIG.clampSlowFactor : 1.0;
      c.progress += c.speed * speedMult * dt;

      if (c.progress >= 1) {
        // Deliver hormone or disturbance!
        const clampImpactMult = loop.clampActive ? 0.55 : 1.0;
        const applied = c.impact * clampImpactMult;
        loop.value = clamp(loop.value + applied, 0, 100);
        loop.velocity += Math.sign(applied) * SIM_CONFIG.capsuleVelocityImpulse * clampImpactMult * (c.isDisturbance ? 0.85 : 0.72);
        loop.arrivalFlash = 1.0;
        loop.arrivalColor = c.colorHex;
        if (!c.isDisturbance) {
          this.pulsesDelivered += 1;
        }
        this.callbacks.onCapsuleDelivered?.(c.loopIndex, c);
        this.capsules.splice(i, 1);
      }
    }

    // Compute domino cross-talk between hormone loops
    const glucose = this.loops[0];
    const calcium = this.loops[1];
    const metab = this.loops[2];
    glucose.dominoPush = 0;
    calcium.dominoPush = 0;
    metab.dominoPush = 0;

    // High glucose pushes metabolic rate up; crashing metabolism drags glucose down
    if (glucose.value > 74) {
      metab.dominoPush = 1;
      metab.velocity += 5.2 * dt;
    } else if (glucose.value < 26) {
      metab.dominoPush = -1;
      metab.velocity -= 4.8 * dt;
    }

    if (metab.value > 76) {
      glucose.dominoPush = -1;
      glucose.velocity -= 5.0 * dt;
    } else if (metab.value < 24) {
      glucose.dominoPush = -1;
      glucose.velocity -= 3.8 * dt;
    }

    // Low calcium creates metabolic excitability/jitter
    if (calcium.value < 24) {
      metab.dominoPush = metab.dominoPush === 0 ? 1 : metab.dominoPush;
      metab.velocity += Math.sin(this.elapsed * 9) * 9.5 * dt;
    }

    // Update each loop physics, clamp energy, natural organic drift, and stability
    const difficultyMult = 1 + (this.shift - 1) * 0.14;
    let safeCount = 0;
    let dangerCount = 0;
    let cautionCount = 0;
    let worstLoopIdx = 0;
    let worstDist = 0;

    for (let i = 0; i < this.loops.length; i++) {
      const loop = this.loops[i];
      loop.cooldownDown = Math.max(0, loop.cooldownDown - dt);
      loop.cooldownUp = Math.max(0, loop.cooldownUp - dt);
      loop.arrivalFlash = Math.max(0, loop.arrivalFlash - dt * 2.6);

      // Clamp energy & lockout
      if (loop.clampLockout > 0) {
        loop.clampLockout = Math.max(0, loop.clampLockout - dt);
        loop.clampActive = false;
      }
      if (loop.clampActive) {
        loop.clampEnergy = Math.max(0, loop.clampEnergy - SIM_CONFIG.clampDrainRate * dt);
        if (loop.clampEnergy <= 0) {
          loop.clampActive = false;
          loop.clampLockout = SIM_CONFIG.clampLockoutSeconds;
          this.callbacks.onClampToggle?.(i, false);
        }
      } else {
        loop.clampEnergy = Math.min(1, loop.clampEnergy + SIM_CONFIG.clampRechargeRate * dt);
      }

      // Gentle biological drift wave so board feels alive even between events
      const driftWave =
        Math.sin(this.elapsed * (0.55 + i * 0.21) + i * 2.1) * 4.4 * difficultyMult +
        Math.cos(this.elapsed * (0.29 + i * 0.14) + i) * 2.6 * difficultyMult;

      const eventForce = this.getEventForceForLoop(i) * difficultyMult;
      const clampForceMult = loop.clampActive ? 0.32 : 1.0;

      loop.velocity += (driftWave + eventForce) * clampForceMult * dt;

      // Damping (stronger when clamped)
      const damp = loop.clampActive ? SIM_CONFIG.clampVelocityDamp : SIM_CONFIG.naturalDamping;
      loop.velocity *= Math.exp(-damp * dt);
      loop.velocity = clamp(loop.velocity, -42, 42);

      loop.value = clamp(loop.value + loop.velocity * dt, 0, 100);
      loop.zone = classifyZone(loop.value);

      if (loop.zone === 'safe') safeCount += 1;
      else if (loop.zone === 'danger') dangerCount += 1;
      else cautionCount += 1;

      const dist = Math.abs(loop.value - 50);
      if (dist > worstDist) {
        worstDist = dist;
        worstLoopIdx = i;
      }
    }

    // Update Homeostasis Stability & Score
    if (dangerCount > 0) {
      this.stability = clamp(
        this.stability - dangerCount * SIM_CONFIG.stabilityDangerDrain * dt,
        0,
        100
      );
      this.warningTimer -= dt;
      if (this.warningTimer <= 0) {
        this.warningTimer = 0.85;
        this.callbacks.onDangerWarning?.();
      }
    } else if (cautionCount > 0) {
      this.stability = clamp(
        this.stability - cautionCount * SIM_CONFIG.stabilityCautionDrain * dt,
        0,
        100
      );
    } else if (safeCount === 3) {
      this.stability = clamp(this.stability + SIM_CONFIG.stabilityRecoveryRate * dt, 0, 100);
    }

    // Score accrual
    const streakMult = 1 + Math.min(this.rhythmStreak, 8) * 0.15;
    if (safeCount === 3) {
      this.score += 18 * this.shift * streakMult * dt;
    } else if (dangerCount === 0) {
      this.score += 7 * this.shift * dt;
    }
    if (Math.floor(this.score) > this.bestScore) {
      this.bestScore = Math.floor(this.score);
    }

    if (this.stability <= 0) {
      this.stability = 0;
      const def = LOOP_DEFS[worstLoopIdx];
      const highLow = this.loops[worstLoopIdx].value > 50 ? 'critically high' : 'critically low';
      this.gameOverCause = `${def.title} stayed ${highLow} — homeostasis lost`;
      this.screen = 'gameover';
      this.callbacks.onGameOver?.(this.gameOverCause);
    }
  }

  private stepTitleDemo(dt: number): void {
    this.elapsed += dt;
    this.beatPhase = (this.beatPhase + dt / SIM_CONFIG.baseBeatPeriod) % 1;
    this.demoPulseTimer -= dt;

    if (this.demoPulseTimer <= 0) {
      this.demoPulseTimer = 0.85;
      const idx = Math.floor(this.rand() * 3);
      const dir: -1 | 1 = this.loops[idx].value > 50 ? -1 : 1;
      const def = LOOP_DEFS[idx];
      this.capsules.push({
        id: this.nextCapsuleId++,
        loopIndex: idx,
        direction: dir,
        impact: dir * 6,
        progress: 0,
        speed: 0.9,
        colorHex: dir < 0 ? def.downHormone.colorHex : def.upHormone.colorHex,
        isDisturbance: false,
      });
    }

    for (let i = this.capsules.length - 1; i >= 0; i--) {
      const c = this.capsules[i];
      c.progress += c.speed * dt;
      if (c.progress >= 1) {
        const loop = this.loops[c.loopIndex];
        loop.value = clamp(loop.value + c.impact * 0.65, 36, 64);
        loop.arrivalFlash = 0.8;
        loop.arrivalColor = c.colorHex;
        this.capsules.splice(i, 1);
      }
    }

    for (let i = 0; i < this.loops.length; i++) {
      const loop = this.loops[i];
      loop.arrivalFlash = Math.max(0, loop.arrivalFlash - dt * 2.2);
      const target = 50 + Math.sin(this.elapsed * (0.9 + i * 0.3) + i * 1.7) * 11;
      loop.value += (target - loop.value) * Math.min(1, dt * 2.2);
      loop.zone = classifyZone(loop.value);
    }
  }

  private updateEvents(dt: number): void {
    if (this.activeEvent) {
      this.activeEvent.elapsed += dt;
      this.activeEvent.pulseTimer -= dt;

      // Adrenaline Spike transitions into Sudden Energy Crash at 4.0s!
      if (
        this.activeEvent.type === 'adrenaline_spike' &&
        this.activeEvent.phase === 'active' &&
        this.activeEvent.elapsed >= 4.0
      ) {
        this.activeEvent.phase = 'crash';
        this.activeEvent.title = 'SUDDEN ENERGY CRASH!';
        this.activeEvent.subtitle = 'Adrenaline wore off — Glucose & Metabolism plummeting!';
        this.activeEvent.accentHex = 0x5c7bd9;
        this.activeEvent.accentCss = '#4c6ac4';
        // Immediate crash shockwave
        this.spawnDisturbanceCapsule(0, -10, 0x5c7bd9);
        this.spawnDisturbanceCapsule(2, -11, 0x5c7bd9);
        this.callbacks.onEventPhaseChange?.(this.activeEvent);
      }

      // Periodically send visible disturbance capsules along vessels during active events
      if (this.activeEvent.pulseTimer <= 0) {
        this.activeEvent.pulseTimer = 1.65;
        if (this.activeEvent.type === 'post_feast') {
          this.spawnDisturbanceCapsule(0, 7.5, PALETTE.cautionAmber);
        } else if (this.activeEvent.type === 'marathon_drain') {
          this.spawnDisturbanceCapsule(0, -6.5, 0x639ce6);
          this.spawnDisturbanceCapsule(2, 6.0, PALETTE.dangerCoral);
        } else if (this.activeEvent.type === 'calcium_dip') {
          this.spawnDisturbanceCapsule(1, -7.8, PALETTE.rhythmLavender);
        } else if (this.activeEvent.type === 'adrenaline_spike') {
          if (this.activeEvent.phase === 'active') {
            this.spawnDisturbanceCapsule(0, 6.8, PALETTE.adrenalineRed);
            this.spawnDisturbanceCapsule(2, 8.2, PALETTE.adrenalineRed);
          } else {
            this.spawnDisturbanceCapsule(0, -7.2, 0x5c7bd9);
            this.spawnDisturbanceCapsule(2, -8.2, 0x5c7bd9);
          }
        }
      }

      if (this.activeEvent.elapsed >= this.activeEvent.duration) {
        this.activeEvent = null;
        this.eventCooldown = Math.max(2.6, 5.2 - (this.shift - 1) * 0.45);
      }
    } else {
      this.eventCooldown -= dt;
      if (this.eventCooldown <= 0) {
        // Curated first 4 events so every player experiences all mechanics including Adrenaline Crash
        const curated: EventType[] = [
          'post_feast',
          'calcium_dip',
          'adrenaline_spike',
          'marathon_drain',
        ];
        let nextType: EventType;
        if (this.eventSequenceIndex < curated.length) {
          nextType = curated[this.eventSequenceIndex++];
        } else {
          const idx = Math.floor(this.rand() * curated.length);
          nextType = curated[idx];
        }
        this.triggerEvent(nextType);
      }
    }
  }

  private getEventForceForLoop(loopIndex: number): number {
    if (!this.activeEvent) return 0;
    const { type, phase } = this.activeEvent;
    if (type === 'post_feast') {
      return loopIndex === 0 ? 13.5 : 0;
    }
    if (type === 'marathon_drain') {
      if (loopIndex === 0) return -11.5;
      if (loopIndex === 2) return 10.5;
      return 0;
    }
    if (type === 'calcium_dip') {
      return loopIndex === 1 ? -13.5 : 0;
    }
    if (type === 'adrenaline_spike') {
      if (phase === 'active') {
        if (loopIndex === 0) return 11.5;
        if (loopIndex === 1) return 4.5;
        if (loopIndex === 2) return 14.5;
      } else {
        // Sudden Energy Crash!
        if (loopIndex === 0) return -14.0;
        if (loopIndex === 1) return -5.0;
        if (loopIndex === 2) return -15.0;
      }
    }
    return 0;
  }

  public getSnapshot(): GameStateSnapshot {
    return {
      screen: this.screen,
      score: Math.floor(this.score),
      bestScore: Math.floor(this.bestScore),
      shift: this.shift,
      bestShift: this.bestShift,
      elapsed: Math.round(this.elapsed * 100) / 100,
      stability: Math.round(this.stability * 10) / 10,
      lives: Math.ceil(this.stability / 34),
      rhythmStreak: this.rhythmStreak,
      rhythmSyncs: this.rhythmSyncs,
      pulsesDelivered: this.pulsesDelivered,
      activeEvent: this.activeEvent ? this.activeEvent.title : null,
      activeEventPhase: this.activeEvent ? this.activeEvent.phase : null,
      player: {
        glucose: Math.round(this.loops[0]?.value ?? 50),
        calcium: Math.round(this.loops[1]?.value ?? 50),
        metabolism: Math.round(this.loops[2]?.value ?? 50),
        clamps: [
          Boolean(this.loops[0]?.clampActive),
          Boolean(this.loops[1]?.clampActive),
          Boolean(this.loops[2]?.clampActive),
        ],
      },
    };
  }
}
