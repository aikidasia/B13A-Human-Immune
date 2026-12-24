import type {
  GameScreen,
  GameStateSnapshot,
  PhoneNotification,
  PulseKind,
  RecoveryActionId,
  SimEvent,
  SynapticPulse,
} from './types';

const NOTIFICATION_POOL: Array<{ title: string; subtitle: string }> = [
  { title: '99+ Unread Pings', subtitle: 'Draining Prefrontal Calm' },
  { title: 'Urgent Work Alert', subtitle: 'Cortisol Spike Active' },
  { title: 'Late-Night Email', subtitle: 'Tap to Silence Loop' },
  { title: 'Breaking News Feed', subtitle: 'Amygdala Triggered' },
  { title: 'Missed Deadline Ping', subtitle: 'Tap or Press X' },
];

export const ACTION_COOLDOWNS: Record<RecoveryActionId, number> = {
  sleep: 9.0,
  move: 7.5,
  social: 8.0,
};

export const BREATH_COOLDOWN = 5.5;

export class NeuralSimulation {
  screen: GameScreen = 'title';
  outcome: 'none' | 'win' | 'loss' = 'none';

  // Core balance values
  stress = 28; // 0..100 (left sympathetic pan)
  calm = 64; // 0..100 (right parasympathetic pan)
  chronicLoad = 0; // 0..40 (persistent cortisol loop multiplier)
  loopProgress = 0; // 0..100 (win at 100)
  resilience = 100; // 0..100 (loss at 0)
  score = 0;
  phase = 1;

  // Fulcrum physics
  beamAngle = -0.06; // radians: negative = tilted left (stress), positive = right (calm)
  beamVel = 0;

  // Player Focus Ring (-1..+1 horizontal)
  playerX = 0;
  readonly playerY = 0.68;

  // Special states
  brainFreeze = false;
  breathHold = 0; // 0..1 when clearing Brain Freeze
  breathCooldown = 0;
  caffeineTimer = 0;
  socialShieldTimer = 0;
  tunnelVision = 0; // 0..1
  freezePulseGrace = 0;

  // Cooldowns for on-demand recovery actions
  cooldowns: Record<RecoveryActionId, number> = {
    sleep: 0,
    move: 0,
    social: 0,
  };

  // Entities
  pulses: SynapticPulse[] = [];
  notifications: PhoneNotification[] = [];
  events: SimEvent[] = [];

  // Stats
  stats = {
    deflected: 0,
    recoveries: 0,
    notifsDismissed: 0,
    breaths: 0,
    elapsed: 0,
  };

  // Input state
  moveAxis = 0; // -1..+1 keyboard/gamepad
  pointerTargetX: number | null = null;
  breathHeld = false;

  // Internal timers & deterministic PRNG
  private nextId = 1;
  private spawnTimer = 0.7;
  private recoveryOrbTimer = 2.4;
  private notifTimer = 7.0;
  private rngState = 0x51a7c0de;

  reset(startPlaying: boolean): void {
    this.screen = startPlaying ? 'playing' : 'title';
    this.outcome = 'none';
    this.stress = 28;
    this.calm = 64;
    this.chronicLoad = 0;
    this.loopProgress = 0;
    this.resilience = 100;
    this.score = 0;
    this.phase = 1;
    this.beamAngle = 0.08;
    this.beamVel = 0;
    this.playerX = 0;
    this.brainFreeze = false;
    this.breathHold = 0;
    this.breathCooldown = 0;
    this.caffeineTimer = 0;
    this.socialShieldTimer = 0;
    this.tunnelVision = 0;
    this.freezePulseGrace = 0;
    this.cooldowns = { sleep: 0, move: 0, social: 0 };
    this.pulses = [];
    this.notifications = [];
    this.events = [];
    this.stats = {
      deflected: 0,
      recoveries: 0,
      notifsDismissed: 0,
      breaths: 0,
      elapsed: 0,
    };
    this.moveAxis = 0;
    this.pointerTargetX = null;
    this.breathHeld = false;
    this.spawnTimer = 0.85;
    this.recoveryOrbTimer = 2.0;
    this.notifTimer = 6.5;
    this.rngState = 0x51a7c0de;
  }

  private rand(): number {
    // Mulberry32 deterministic PRNG
    let t = (this.rngState += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  consumeEvents(): SimEvent[] {
    if (this.events.length === 0) return [];
    const out = this.events;
    this.events = [];
    return out;
  }

  triggerAction(action: RecoveryActionId): boolean {
    if (this.screen !== 'playing') return false;
    if (this.cooldowns[action] > 0) return false;

    this.cooldowns[action] = ACTION_COOLDOWNS[action];
    this.stats.recoveries += 1;

    if (action === 'sleep') {
      this.calm = Math.min(100, this.calm + 18);
      this.stress = Math.max(0, this.stress - 11);
      this.chronicLoad = Math.max(0, this.chronicLoad * 0.45 - 3);
      this.beamVel += 0.42;
      this.score += 120;
      this.events.push({ type: 'recovery_action', x: 0.55, y: 0.72, label: 'SLEEP · LOOP CLEARED', color: 'teal' });
    } else if (action === 'move') {
      this.calm = Math.min(100, this.calm + 13);
      this.stress = Math.max(0, this.stress - 16);
      this.caffeineTimer = 0;
      this.beamVel += 0.48;
      this.score += 120;
      this.events.push({ type: 'recovery_action', x: 0.55, y: 0.72, label: 'MOVEMENT · CORTISOL BURNED', color: 'teal' });
    } else if (action === 'social') {
      this.calm = Math.min(100, this.calm + 15);
      this.stress = Math.max(0, this.stress - 9);
      this.socialShieldTimer = 5.5;
      const cleared = this.notifications.length;
      if (cleared > 0) {
        this.notifications = [];
        this.stats.notifsDismissed += cleared;
        this.score += cleared * 75;
      }
      this.beamVel += 0.36;
      this.score += 120;
      this.events.push({ type: 'recovery_action', x: 0.55, y: 0.72, label: 'SOCIAL · CALM SHIELD', color: 'teal' });
    }

    return true;
  }

  dismissNotification(id?: number): boolean {
    if (this.screen !== 'playing' || this.notifications.length === 0) return false;
    const idx = id !== undefined ? this.notifications.findIndex((n) => n.id === id) : 0;
    if (idx < 0) return false;
    this.notifications.splice(idx, 1);
    this.stats.notifsDismissed += 1;
    this.calm = Math.min(100, this.calm + 4);
    this.score += 85;
    this.events.push({ type: 'notify_dismiss', x: 0.65, y: 0.25, label: 'PING SILENCED +85', color: 'teal' });
    return true;
  }

  triggerBreathTap(): void {
    if (this.screen !== 'playing') return;
    if (this.brainFreeze) {
      // Tapping also advances breath hold so both hold and tap feel responsive
      this.breathHold = Math.min(1, this.breathHold + 0.38);
      if (this.breathHold >= 1) {
        this.completeDeepBreath(true);
      }
    } else if (this.breathCooldown <= 0) {
      this.completeDeepBreath(false);
    }
  }

  private completeDeepBreath(fromFreeze: boolean): void {
    this.stats.breaths += 1;
    this.breathHold = 0;
    this.breathCooldown = BREATH_COOLDOWN;

    if (fromFreeze) {
      this.brainFreeze = false;
      this.freezePulseGrace = 2.0;
      this.stress = Math.max(20, this.stress - 32);
      this.calm = Math.min(100, this.calm + 16);
      this.chronicLoad = Math.max(0, this.chronicLoad - 6);
      this.score += 180;
    } else {
      this.stress = Math.max(0, this.stress - 16);
      this.calm = Math.min(100, this.calm + 11);
      this.chronicLoad = Math.max(0, this.chronicLoad - 3);
      this.score += 90;
    }

    // Push back & slow incoming threats slightly
    for (const p of this.pulses) {
      if (p.isThreat) {
        p.y = Math.max(0.05, p.y - 0.16);
      }
    }

    this.beamVel += 0.65;
    this.events.push({
      type: 'breath_release',
      x: 0,
      y: 0.72,
      label: fromFreeze ? 'DEEP BREATH · FREEZE CLEARED' : 'DEEP BREATH · STABILIZED',
      color: 'teal',
    });
  }

  step(dt: number): void {
    const clampedDt = Math.min(Math.max(dt, 0), 0.05);

    if (this.screen === 'title') {
      // Gentle living attract animation on the fulcrum
      this.stats.elapsed += clampedDt;
      this.beamAngle = Math.sin(this.stats.elapsed * 0.9) * 0.12;
      this.playerX = Math.sin(this.stats.elapsed * 0.65) * 0.35;
      return;
    }

    if (this.screen !== 'playing') {
      return;
    }

    this.stats.elapsed += clampedDt;

    // Cooldowns & timers
    this.cooldowns.sleep = Math.max(0, this.cooldowns.sleep - clampedDt);
    this.cooldowns.move = Math.max(0, this.cooldowns.move - clampedDt);
    this.cooldowns.social = Math.max(0, this.cooldowns.social - clampedDt);
    this.breathCooldown = Math.max(0, this.breathCooldown - clampedDt);
    this.caffeineTimer = Math.max(0, this.caffeineTimer - clampedDt);
    this.socialShieldTimer = Math.max(0, this.socialShieldTimer - clampedDt);
    this.freezePulseGrace = Math.max(0, this.freezePulseGrace - clampedDt);

    // Handle Deep Breath hold
    if (this.breathHeld) {
      if (this.brainFreeze) {
        this.breathHold = Math.min(1, this.breathHold + clampedDt / 0.95);
        if (this.breathHold >= 1) {
          this.completeDeepBreath(true);
        }
      } else if (this.breathCooldown <= 0) {
        this.completeDeepBreath(false);
      }
    } else if (this.brainFreeze) {
      this.breathHold = Math.max(0, this.breathHold - clampedDt * 0.45);
    }

    // Player Focus Ring movement (controls invert during Brain Freeze!)
    const invertSign = this.brainFreeze ? -1 : 1;
    const speed = 1.95;
    if (this.pointerTargetX !== null) {
      const target = this.pointerTargetX * invertSign;
      const diff = target - this.playerX;
      this.playerX += Math.sign(diff) * Math.min(Math.abs(diff), speed * 2.4 * clampedDt);
    } else if (Math.abs(this.moveAxis) > 0.04) {
      this.playerX += this.moveAxis * invertSign * speed * clampedDt;
    }
    this.playerX = Math.max(-0.88, Math.min(0.88, this.playerX));

    // Phase progression (1..3)
    const nextPhase = this.loopProgress >= 66 ? 3 : this.loopProgress >= 33 ? 2 : 1;
    if (nextPhase > this.phase) {
      this.phase = nextPhase;
      this.events.push({
        type: 'phase_up',
        x: 0,
        y: 0.35,
        label: this.phase === 2 ? 'PHASE 2 · CHRONIC LOOP' : 'PHASE 3 · DIGITAL OVERLOAD',
        color: 'amber',
      });
    }

    // Stress & calm continuous dynamics
    const caffeineMult = this.caffeineTimer > 0 ? 2.15 : 1.0;
    const notifCount = this.notifications.length;

    // Chronic cortisol feedback loop: high chronicLoad accelerates stress rise
    const chronicDrift = (0.9 + this.phase * 0.55 + this.chronicLoad * 0.16) * (this.caffeineTimer > 0 ? 1.35 : 1.0);
    const notifStress = notifCount * 1.85;
    const notifCalmDrain = notifCount * 2.6;

    // Natural calm decay (faster under caffeine or high stress)
    const calmDecay = (1.65 + (this.stress > 65 ? 1.3 : 0)) * caffeineMult + notifCalmDrain;

    // Slight executive self-regulation when calm dominates
    const selfRegulation = this.calm > 60 && !this.brainFreeze ? 1.15 : 0;

    this.stress = Math.max(0, Math.min(100, this.stress + (chronicDrift + notifStress - selfRegulation) * clampedDt));
    this.calm = Math.max(0, Math.min(100, this.calm - calmDecay * clampedDt));
    this.chronicLoad = Math.max(0, this.chronicLoad - 0.35 * clampedDt);

    // Check Brain Freeze trigger at max stress
    if (this.stress >= 99.5 && !this.brainFreeze && this.freezePulseGrace <= 0) {
      this.brainFreeze = true;
      this.breathHold = 0;
      this.events.push({
        type: 'brain_freeze',
        x: 0,
        y: 0.45,
        label: 'BRAIN FREEZE · CONTROLS INVERTED!',
        color: 'crimson',
      });
    }

    // Tunnel vision smoothly tracks high stress (> 52%)
    const targetTunnel = this.brainFreeze
      ? 0.92
      : Math.max(0, Math.min(0.85, (this.stress - 52) / 48));
    this.tunnelVision += (targetTunnel - this.tunnelVision) * Math.min(1, clampedDt * 5);

    // Spawn threats
    this.spawnTimer -= clampedDt;
    if (this.spawnTimer <= 0) {
      this.spawnThreatPulse();
      const baseInterval = this.phase === 1 ? 1.65 : this.phase === 2 ? 1.32 : 1.08;
      this.spawnTimer = baseInterval * (0.82 + this.rand() * 0.36);
    }

    // Spawn parasympathetic recovery orbs
    this.recoveryOrbTimer -= clampedDt;
    if (this.recoveryOrbTimer <= 0) {
      this.spawnRecoveryOrb();
      this.recoveryOrbTimer = (this.phase === 1 ? 2.8 : 2.55) * (0.85 + this.rand() * 0.3);
    }

    // Spawn phone notifications
    if (this.socialShieldTimer <= 0) {
      this.notifTimer -= clampedDt;
      if (this.notifTimer <= 0) {
        if (this.notifications.length < 2) {
          this.spawnNotification();
        }
        this.notifTimer = (this.phase === 1 ? 9.5 : this.phase === 2 ? 7.8 : 6.4) * (0.85 + this.rand() * 0.3);
      }
    }

    // Age notifications (auto-expire after 12s after draining calm)
    for (let i = this.notifications.length - 1; i >= 0; i--) {
      const n = this.notifications[i];
      n.age += clampedDt;
      if (n.age >= n.maxAge) {
        this.notifications.splice(i, 1);
      }
    }

    // Update synaptic pulses & check interception / pan impact
    const catchHalfWidth = 0.175;
    for (let i = this.pulses.length - 1; i >= 0; i--) {
      const p = this.pulses[i];
      p.age += clampedDt;
      p.y += p.vy * clampedDt;

      // Subtle sinusoidal neural drift for alarms/recovery orbs
      if (p.kind === 'alarm') {
        p.x += Math.sin(p.age * 4.5 + p.phaseOffset) * 0.18 * clampedDt;
      } else {
        p.x += p.vx * clampedDt;
      }
      p.x = Math.max(-0.88, Math.min(0.88, p.x));

      // Check interception by player Focus Ring
      if (Math.abs(p.y - this.playerY) < 0.068 && Math.abs(p.x - this.playerX) < catchHalfWidth) {
        if (p.isThreat) {
          this.handleThreatDeflect(p);
        } else {
          this.handleRecoveryCatch(p);
        }
        this.pulses.splice(i, 1);
        continue;
      }

      // Check impact on the Balance Scale pans
      if (p.y >= 0.84) {
        if (p.isThreat) {
          this.handleThreatImpact(p);
        }
        this.pulses.splice(i, 1);
      }
    }

    // Fulcrum beam physics (damped spring toward target tilt)
    // Negative angle = left pan (stress) drops down; Positive = right pan (calm) steady/favored
    const balanceDelta = (this.calm - this.stress) / 100; // -1..+1
    const targetAngle = Math.max(-0.36, Math.min(0.28, balanceDelta * 0.42));
    const springK = 22.0;
    const damping = 5.6;
    const accel = (targetAngle - this.beamAngle) * springK - this.beamVel * damping;
    this.beamVel += accel * clampedDt;
    this.beamAngle = Math.max(-0.44, Math.min(0.36, this.beamAngle + this.beamVel * clampedDt));

    // Loop-Break Equilibrium Progress & Resilience
    if (!this.brainFreeze && this.stress <= 52 && this.calm >= 42) {
      // Strong teal equilibrium zone!
      const rate = this.stress <= 36 && this.calm >= 60 ? 5.6 : 3.8;
      this.loopProgress = Math.min(100, this.loopProgress + rate * clampedDt);
      this.score += 24 * clampedDt;
    } else if (!this.brainFreeze && this.stress <= 66 && this.calm >= 28) {
      this.loopProgress = Math.min(100, this.loopProgress + 1.35 * clampedDt);
    }

    // Resilience drains when stress is critically high or Brain Freeze is unresolved
    if (this.brainFreeze) {
      this.resilience = Math.max(0, this.resilience - 8.5 * clampedDt);
    } else if (this.stress >= 90) {
      this.resilience = Math.max(0, this.resilience - 5.2 * clampedDt);
    } else if (this.stress <= 40 && this.calm >= 55) {
      this.resilience = Math.min(100, this.resilience + 2.2 * clampedDt);
    }

    // Win / Loss checks
    if (this.loopProgress >= 100) {
      this.screen = 'gameover';
      this.outcome = 'win';
      this.score += 500;
      this.events.push({ type: 'win', x: 0, y: 0.5, label: 'CORTISOL LOOP BROKEN!', color: 'teal' });
    } else if (this.resilience <= 0) {
      this.screen = 'gameover';
      this.outcome = 'loss';
      this.events.push({ type: 'loss', x: 0, y: 0.5, label: 'SYMPATHETIC BURNOUT', color: 'crimson' });
    }
  }

  private spawnThreatPulse(): void {
    const roll = this.rand();
    let kind: PulseKind = 'sabertooth';
    if (this.phase >= 2 && roll > 0.78) {
      kind = 'caffeine';
    } else if (roll > 0.42) {
      kind = 'alarm';
    }

    // Threats bias toward the left/center sympathetic pathways
    const x = -0.8 + this.rand() * 1.48;
    const speedBase =
      kind === 'sabertooth' ? 0.38 : kind === 'caffeine' ? 0.34 : 0.25;
    const phaseBoost = 1 + (this.phase - 1) * 0.14;

    this.pulses.push({
      id: this.nextId++,
      kind,
      isThreat: true,
      x,
      y: 0.06,
      vx: (this.rand() - 0.5) * 0.08,
      vy: speedBase * phaseBoost,
      radius: 0.055,
      age: 0,
      phaseOffset: this.rand() * Math.PI * 2,
    });
  }

  private spawnRecoveryOrb(): void {
    const kinds: PulseKind[] = ['sleep', 'move', 'social'];
    const kind = kinds[Math.floor(this.rand() * kinds.length)];
    // Recovery orbs bias slightly toward center/right prefrontal pathways
    const x = -0.62 + this.rand() * 1.42;
    this.pulses.push({
      id: this.nextId++,
      kind,
      isThreat: false,
      x,
      y: 0.06,
      vx: (this.rand() - 0.5) * 0.06,
      vy: 0.24 + this.rand() * 0.05,
      radius: 0.058,
      age: 0,
      phaseOffset: this.rand() * Math.PI * 2,
    });
  }

  private spawnNotification(): void {
    const tpl = NOTIFICATION_POOL[Math.floor(this.rand() * NOTIFICATION_POOL.length)];
    this.notifications.push({
      id: this.nextId++,
      title: tpl.title,
      subtitle: tpl.subtitle,
      age: 0,
      maxAge: 12,
    });
    this.events.push({
      type: 'notify_spawn',
      x: 0.72,
      y: 0.22,
      label: tpl.title,
      color: 'amber',
    });
  }

  private handleThreatDeflect(p: SynapticPulse): void {
    this.stats.deflected += 1;
    if (p.kind === 'sabertooth') {
      this.stress = Math.max(0, this.stress - 4);
      this.score += 110;
      this.loopProgress = Math.min(100, this.loopProgress + 1.8);
      this.events.push({ type: 'deflect', x: p.x, y: p.y, label: 'ACUTE SPIKE DEFLECTED', color: 'teal' });
    } else if (p.kind === 'alarm') {
      this.stress = Math.max(0, this.stress - 5);
      this.chronicLoad = Math.max(0, this.chronicLoad - 4);
      this.score += 150;
      this.loopProgress = Math.min(100, this.loopProgress + 2.8);
      this.events.push({ type: 'deflect', x: p.x, y: p.y, label: 'ALARM LOOP BROKEN', color: 'teal' });
    } else {
      this.score += 140;
      this.loopProgress = Math.min(100, this.loopProgress + 2.2);
      this.events.push({ type: 'deflect', x: p.x, y: p.y, label: 'CAFFEINE BLOCKED', color: 'teal' });
    }
    this.beamVel += 0.22;
  }

  private handleThreatImpact(p: SynapticPulse): void {
    if (p.kind === 'sabertooth') {
      this.stress = Math.min(100, this.stress + 15);
      this.calm = Math.max(0, this.calm - 5);
      this.beamVel -= 0.55;
      this.events.push({ type: 'stress_hit', x: -0.5, y: 0.78, label: 'ADRENALINE BURST +15', color: 'amber' });
    } else if (p.kind === 'alarm') {
      this.stress = Math.min(100, this.stress + 12);
      this.chronicLoad = Math.min(40, this.chronicLoad + 7);
      this.calm = Math.max(0, this.calm - 6);
      this.beamVel -= 0.48;
      this.events.push({ type: 'stress_hit', x: -0.5, y: 0.78, label: 'CHRONIC CORTISOL +LOOP', color: 'crimson' });
    } else if (p.kind === 'caffeine') {
      this.caffeineTimer = 5.5;
      this.stress = Math.min(100, this.stress + 9);
      this.beamVel -= 0.35;
      this.events.push({ type: 'caffeine_start', x: -0.35, y: 0.76, label: 'CAFFEINE SPIKE · FAST DECAY!', color: 'amber' });
    }
  }

  private handleRecoveryCatch(p: SynapticPulse): void {
    this.stats.recoveries += 1;
    this.score += 135;
    this.loopProgress = Math.min(100, this.loopProgress + 2.6);
    this.beamVel += 0.38;

    if (p.kind === 'sleep') {
      this.calm = Math.min(100, this.calm + 16);
      this.stress = Math.max(0, this.stress - 9);
      this.chronicLoad = Math.max(0, this.chronicLoad - 6);
      this.events.push({ type: 'recovery_catch', x: p.x, y: p.y, label: 'SLEEP · +CALM', color: 'teal' });
    } else if (p.kind === 'move') {
      this.calm = Math.min(100, this.calm + 13);
      this.stress = Math.max(0, this.stress - 13);
      this.caffeineTimer = Math.max(0, this.caffeineTimer - 3.5);
      this.events.push({ type: 'recovery_catch', x: p.x, y: p.y, label: 'MOVEMENT · -STRESS', color: 'teal' });
    } else {
      this.calm = Math.min(100, this.calm + 15);
      this.stress = Math.max(0, this.stress - 8);
      if (this.notifications.length > 0) {
        this.notifications.shift();
        this.stats.notifsDismissed += 1;
      }
      this.events.push({ type: 'recovery_catch', x: p.x, y: p.y, label: 'SOCIAL · HARMONY', color: 'teal' });
    }
  }

  getSnapshot(): GameStateSnapshot {
    return {
      screen: this.screen,
      outcome: this.outcome,
      score: Math.round(this.score),
      lives: Math.ceil((this.resilience / 100) * 3),
      stress: Math.round(this.stress),
      calm: Math.round(this.calm),
      chronicLoad: Math.round(this.chronicLoad),
      loopProgress: Math.round(this.loopProgress),
      resilience: Math.round(this.resilience),
      phase: this.phase,
      beamAngle: Number(this.beamAngle.toFixed(3)),
      brainFreeze: this.brainFreeze,
      controlsInverted: this.brainFreeze,
      breathHold: Number(this.breathHold.toFixed(2)),
      caffeineTimer: Number(this.caffeineTimer.toFixed(1)),
      socialShieldTimer: Number(this.socialShieldTimer.toFixed(1)),
      tunnelVision: Number(this.tunnelVision.toFixed(2)),
      activeNotifications: this.notifications.length,
      stats: { ...this.stats },
      player: {
        x: Number(this.playerX.toFixed(3)),
        y: this.playerY,
      },
    };
  }
}
