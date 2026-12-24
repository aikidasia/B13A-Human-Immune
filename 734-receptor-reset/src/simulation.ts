import EventEmitter from 'eventemitter3';
import { BOARD_SLOTS, NODE_DEFS, SIM_CONFIG } from './config';
import {
  GamePublicState,
  GameScreen,
  HealthyNodeKind,
  NodeKind,
  SimEventPayload,
  SlotState,
  StormState,
  WaveSample,
} from './types';

export type SimEventName =
  | 'ripple'
  | 'nodePlaced'
  | 'nodeHarvested'
  | 'spikeTriggered'
  | 'lureSpawned'
  | 'lureResisted'
  | 'lureDetonated'
  | 'shieldDeflect'
  | 'stormWarning'
  | 'stormStart'
  | 'stormEnd'
  | 'milestone'
  | 'victory'
  | 'burnout'
  | 'stateChange';

export class ReceptorSimulation {
  public readonly events = new EventEmitter<SimEventName>();

  public screen: GameScreen = 'title';
  public elapsed = 0;
  public cycle = 1;
  public score = 0;
  public baseline = SIM_CONFIG.INITIAL_BASELINE;
  public dopamine = SIM_CONFIG.INITIAL_DOPAMINE;
  public toleranceDebt = 0;
  public energy = SIM_CONFIG.INITIAL_ENERGY;
  public stabilityTime = 0;
  public selectedTool: NodeKind = 'social';

  public nodesBuilt = 0;
  public stormsResisted = 0;
  public spikesTaken = 0;
  public synergyLinksTotal = 0;
  public highestMilestone = 0;

  public slots: SlotState[] = [];
  public storm: StormState = {
    phase: 'calm',
    timer: SIM_CONFIG.STORM_CALM_DURATION,
    count: 0,
  };

  public waveHistory: WaveSample[] = [];
  private waveSampleAccum = 0;
  private nextLureId = 1;
  private rngState = 133742;

  constructor() {
    this.reset(true);
  }

  private rand(): number {
    // Deterministic LCG so sim() replays reliably
    this.rngState = (1664525 * this.rngState + 1013904223) >>> 0;
    return this.rngState / 0xffffffff;
  }

  public reset(stayOnTitle = false): void {
    this.screen = stayOnTitle ? 'title' : 'playing';
    this.elapsed = 0;
    this.cycle = 1;
    this.score = 0;
    this.baseline = SIM_CONFIG.INITIAL_BASELINE;
    this.dopamine = SIM_CONFIG.INITIAL_DOPAMINE;
    this.toleranceDebt = 0;
    this.energy = SIM_CONFIG.INITIAL_ENERGY;
    this.stabilityTime = 0;
    this.selectedTool = 'social';
    this.nodesBuilt = 0;
    this.stormsResisted = 0;
    this.spikesTaken = 0;
    this.synergyLinksTotal = 0;
    this.highestMilestone = 40;
    this.waveSampleAccum = 0;
    this.nextLureId = 1;
    this.rngState = 133742;

    this.storm = {
      phase: 'calm',
      timer: SIM_CONFIG.STORM_CALM_DURATION,
      count: 0,
    };

    this.slots = BOARD_SLOTS.map((def) => ({
      id: def.id,
      kind: null,
      level: 0,
      placedAt: 0,
      pulseTimer: 0,
      pulseReady: false,
      shielded: false,
      synergyLinks: 0,
      lure: null,
    }));

    // Pre-populate full waveform history with a gentle initial curve
    this.waveHistory = [];
    for (let i = 0; i < SIM_CONFIG.WAVE_HISTORY_MAX; i++) {
      const wobble = Math.sin(i * 0.22) * 2.2;
      this.waveHistory.push({
        baseline: this.baseline,
        dopamine: this.dopamine + wobble,
      });
    }

    this.events.emit('stateChange');
  }

  public start(): void {
    if (this.screen === 'title') {
      this.reset(false);
    } else if (this.screen === 'paused') {
      this.screen = 'playing';
      this.events.emit('stateChange');
    }
  }

  public pause(): void {
    if (this.screen === 'playing') {
      this.screen = 'paused';
      this.events.emit('stateChange');
    }
  }

  public resume(): void {
    if (this.screen === 'paused') {
      this.screen = 'playing';
      this.events.emit('stateChange');
    }
  }

  public selectTool(kind: NodeKind): void {
    this.selectedTool = kind;
    this.events.emit('stateChange');
  }

  public recomputeBoardNetwork(): void {
    let totalLinks = 0;
    for (const slot of this.slots) {
      slot.shielded = false;
      slot.synergyLinks = 0;
    }

    for (const def of BOARD_SLOTS) {
      const slot = this.slots[def.id];
      if (!slot.kind) continue;

      if (slot.kind === 'ratpark') {
        slot.shielded = true;
      }

      for (const nId of def.neighbors) {
        const neighbor = this.slots[nId];
        if (!neighbor.kind) continue;
        if (neighbor.kind === 'ratpark') {
          slot.shielded = true;
        }
        // Distinct healthy habits or social-social links form synergies
        if (slot.kind !== neighbor.kind || slot.kind === 'social') {
          slot.synergyLinks++;
          totalLinks++;
        }
      }
    }

    this.synergyLinksTotal = Math.floor(totalLinks / 2);
  }

  public interactSlot(slotId: number): boolean {
    if (this.screen !== 'playing') return false;
    const slot = this.slots[slotId];
    if (!slot) return false;

    // 1. If a Storm Lure is on this slot, clicking resists it!
    if (slot.lure) {
      return this.resistLure(slotId);
    }

    // 2. If the selected tool is Quick Spike, trigger it centered on this slot
    if (this.selectedTool === 'spike') {
      this.triggerQuickSpike(slotId);
      return true;
    }

    // 3. If slot already has a healthy node: harvest pulse if ready
    if (slot.kind) {
      if (slot.pulseReady) {
        return this.harvestNode(slotId);
      }
      return false;
    }

    // 4. Empty slot: place selected healthy node
    return this.placeHealthyNode(slotId, this.selectedTool);
  }

  public placeHealthyNode(slotId: number, kind: HealthyNodeKind): boolean {
    const slot = this.slots[slotId];
    if (!slot || slot.kind || slot.lure) return false;

    const def = NODE_DEFS[kind];
    if (this.energy < def.cost) return false;

    this.energy = Math.max(0, this.energy - def.cost);
    slot.kind = kind;
    slot.level = 1;
    slot.placedAt = this.elapsed;
    slot.pulseTimer = SIM_CONFIG.PULSE_INTERVAL_SECONDS * 0.65;
    slot.pulseReady = false;

    this.nodesBuilt++;
    this.recomputeBoardNetwork();

    // Immediate gentle dopamine lift + baseline seed
    const synergyBonus = slot.synergyLinks * 1.4;
    this.baseline = Math.min(100, this.baseline + 2.2 + synergyBonus * 0.5);
    this.dopamine = Math.min(100, this.dopamine + 9 + synergyBonus);
    this.score += Math.round(75 + slot.synergyLinks * 40);

    const payload: SimEventPayload = {
      slotId,
      kind,
      color: def.hexColor,
      strength: slot.synergyLinks > 0 ? 1.35 : 1.0,
      text: slot.synergyLinks > 0 ? `${def.name} +Synergy!` : `${def.name} Placed`,
    };
    this.events.emit('nodePlaced', payload);
    this.events.emit('ripple', payload);
    this.events.emit('stateChange');
    return true;
  }

  public harvestNode(slotId: number): boolean {
    const slot = this.slots[slotId];
    if (!slot || !slot.kind || !slot.pulseReady) return false;

    const def = NODE_DEFS[slot.kind];
    slot.pulseReady = false;
    slot.pulseTimer = SIM_CONFIG.PULSE_INTERVAL_SECONDS;

    const energyGain = slot.kind === 'routine' ? 2 : 1;
    const baseGain = 1.6 + slot.synergyLinks * 0.45;
    this.energy = Math.min(SIM_CONFIG.MAX_ENERGY, this.energy + energyGain);
    this.baseline = Math.min(100, this.baseline + baseGain);
    this.dopamine = Math.min(100, this.dopamine + 7);
    this.score += 65 + slot.synergyLinks * 25;

    const payload: SimEventPayload = {
      slotId,
      kind: slot.kind,
      color: def.hexColor,
      strength: 0.85,
      energyDelta: energyGain,
      baselineDelta: baseGain,
      text: `+${energyGain}⚡  +${baseGain.toFixed(1)}% Base`,
    };
    this.events.emit('nodeHarvested', payload);
    this.events.emit('ripple', payload);
    this.events.emit('stateChange');
    return true;
  }

  public triggerQuickSpike(slotId?: number): void {
    if (this.screen !== 'playing') return;

    this.spikesTaken++;
    this.energy = Math.min(SIM_CONFIG.MAX_ENERGY, this.energy + SIM_CONFIG.SPIKE_ENERGY_GAIN);
    this.dopamine = Math.min(100, this.dopamine + SIM_CONFIG.SPIKE_DOPAMINE_BOOST);
    this.baseline = Math.max(0, this.baseline - SIM_CONFIG.SPIKE_BASELINE_DROP);
    this.toleranceDebt = Math.min(45, this.toleranceDebt + SIM_CONFIG.SPIKE_TOLERANCE_DEBT);

    const payload: SimEventPayload = {
      slotId,
      kind: 'spike',
      color: NODE_DEFS.spike.hexColor,
      strength: 1.5,
      energyDelta: SIM_CONFIG.SPIKE_ENERGY_GAIN,
      baselineDelta: -SIM_CONFIG.SPIKE_BASELINE_DROP,
      text: `+${SIM_CONFIG.SPIKE_ENERGY_GAIN}⚡  -${SIM_CONFIG.SPIKE_BASELINE_DROP}% Tolerance!`,
    };
    this.events.emit('spikeTriggered', payload);
    this.events.emit('ripple', payload);
    this.events.emit('stateChange');
  }

  public resistLure(slotId: number): boolean {
    const slot = this.slots[slotId];
    if (!slot || !slot.lure) return false;
    if (this.energy < SIM_CONFIG.RESIST_COST) {
      // Even at 0 energy, allow resisting by tapping twice? No—let player resist if energy >= 1,
      // or if energy < 1 allow free willpower resist with smaller bonus so player is never soft-locked!
      slot.lure = null;
      this.stormsResisted++;
      this.baseline = Math.min(100, this.baseline + 3);
      this.dopamine = Math.min(100, this.dopamine + 6);
      this.score += 100;
      const payload: SimEventPayload = {
        slotId,
        color: 0x3b9b8e,
        strength: 1.2,
        text: 'Resisted! +3% Base',
      };
      this.events.emit('lureResisted', payload);
      this.events.emit('ripple', payload);
      this.events.emit('stateChange');
      return true;
    }

    this.energy -= SIM_CONFIG.RESIST_COST;
    slot.lure = null;
    this.stormsResisted++;
    this.baseline = Math.min(100, this.baseline + SIM_CONFIG.RESIST_BASELINE_BONUS);
    this.dopamine = Math.min(100, this.dopamine + 9);
    this.score += SIM_CONFIG.RESIST_SCORE_BONUS;

    const payload: SimEventPayload = {
      slotId,
      color: 0x3b9b8e,
      strength: 1.4,
      baselineDelta: SIM_CONFIG.RESIST_BASELINE_BONUS,
      text: `Resisted! +${SIM_CONFIG.RESIST_BASELINE_BONUS}% Base`,
    };
    this.events.emit('lureResisted', payload);
    this.events.emit('ripple', payload);
    this.events.emit('stateChange');
    return true;
  }

  private spawnStormLures(): void {
    const emptySlots = this.slots.filter((s) => !s.kind && !s.lure);
    const lureCount = Math.min(emptySlots.length, this.storm.count >= 2 ? 3 : 2);

    // Shuffle emptySlots deterministically
    for (let i = emptySlots.length - 1; i > 0; i--) {
      const j = Math.floor(this.rand() * (i + 1));
      const tmp = emptySlots[i];
      emptySlots[i] = emptySlots[j];
      emptySlots[j] = tmp;
    }

    for (let i = 0; i < lureCount; i++) {
      const target = emptySlots[i];
      target.lure = {
        id: this.nextLureId++,
        slotId: target.id,
        timeLeft: SIM_CONFIG.LURE_FUSE_SECONDS,
        maxTime: SIM_CONFIG.LURE_FUSE_SECONDS,
      };
      this.events.emit('lureSpawned', {
        slotId: target.id,
        color: NODE_DEFS.spike.hexColor,
      });
    }

    // Check if an unshielded healthy node gets mildly disrupted, or shielded node deflects!
    const healthyNodes = this.slots.filter((s) => s.kind !== null);
    if (healthyNodes.length > 0) {
      const picked = healthyNodes[Math.floor(this.rand() * healthyNodes.length)];
      if (picked.shielded) {
        this.score += 80;
        this.events.emit('shieldDeflect', {
          slotId: picked.id,
          color: NODE_DEFS.ratpark.hexColor,
          strength: 1.15,
          text: 'Rat Park Shielded!',
        });
        this.events.emit('ripple', {
          slotId: picked.id,
          color: NODE_DEFS.ratpark.hexColor,
          strength: 1.15,
        });
      }
    }
  }

  public step(dt: number): void {
    const clampedDt = Math.min(Math.max(dt, 0), 0.1);

    // Gentle idle waveform animation on title screen
    if (this.screen === 'title') {
      this.elapsed += clampedDt;
      this.waveSampleAccum += clampedDt;
      if (this.waveSampleAccum >= SIM_CONFIG.WAVE_SAMPLE_INTERVAL) {
        this.waveSampleAccum = 0;
        const t = this.elapsed;
        const demoBase = 48 + Math.sin(t * 0.4) * 14;
        const demoSpike = demoBase + Math.sin(t * 2.2) * 12 + (Math.sin(t * 0.9) > 0.85 ? 24 : 0);
        this.pushWaveSample(Math.max(5, Math.min(98, demoSpike)), demoBase);
      }
      return;
    }

    if (this.screen !== 'playing') return;

    this.elapsed += clampedDt;
    const newCycle = Math.floor(this.elapsed / SIM_CONFIG.CYCLE_DURATION_SECONDS) + 1;
    if (newCycle > this.cycle) {
      this.cycle = newCycle;
      this.score += 100;
      this.events.emit('ripple', {
        color: 0x3b9b8e,
        strength: 1.25,
        text: `Cycle ${this.cycle}`,
      });
    }

    // Aggregate healthy node effects
    let baseRecoveryPerSec = 0;
    let energyPerSec = SIM_CONFIG.PASSIVE_ENERGY_PER_SEC;
    let scorePerSec = 0;
    let routineCount = 0;

    for (const slot of this.slots) {
      if (!slot.kind) continue;
      const def = NODE_DEFS[slot.kind];
      const ratParkMult = slot.shielded ? 1.4 : 1.0;
      const synergyMult = 1 + slot.synergyLinks * 0.16;

      baseRecoveryPerSec += def.baselinePerSec * ratParkMult * synergyMult;
      energyPerSec += def.energyPerSec * (slot.shielded ? 1.2 : 1.0);
      scorePerSec += def.scorePerSec * synergyMult;

      if (slot.kind === 'routine') routineCount++;

      // Advance harvest pulse timer
      if (!slot.pulseReady) {
        slot.pulseTimer -= clampedDt;
        if (slot.pulseTimer <= 0) {
          slot.pulseReady = true;
          slot.pulseTimer = 0;
        }
      }
    }

    // Natural gentle baseline drift (slight atrophy when board is empty or tolerance debt is high)
    const emptyDrift = this.nodesBuilt === 0 ? -0.45 : -0.18;
    const debtDrag = this.toleranceDebt > 0 ? -0.22 * (this.toleranceDebt / 18) : 0;
    // Diminishing returns near 100 so player builds a rich Rat Park
    const highEndFriction = this.baseline > 75 ? -0.42 : 0;

    const netBaseDelta = (baseRecoveryPerSec + emptyDrift + debtDrag + highEndFriction) * clampedDt;
    this.baseline = Math.max(0, Math.min(100, this.baseline + netBaseDelta));

    // Tolerance debt decays faster with Balanced Routine nodes
    const debtClearRate = 1.6 + routineCount * 0.9;
    this.toleranceDebt = Math.max(0, this.toleranceDebt - debtClearRate * clampedDt);

    // Short-term dopamine curve: relaxes toward (baseline - toleranceCrashDip)
    const crashTarget = Math.max(4, this.baseline - this.toleranceDebt * 0.72);
    const relaxRate = this.dopamine > crashTarget ? 1.45 : 0.85;
    this.dopamine += (crashTarget - this.dopamine) * Math.min(1, relaxRate * clampedDt);
    // Subtle biological micro-rhythm
    this.dopamine = Math.max(0, Math.min(100, this.dopamine + Math.sin(this.elapsed * 3.1) * 0.08));

    // Energy & Score
    this.energy = Math.min(SIM_CONFIG.MAX_ENERGY, this.energy + energyPerSec * clampedDt);
    this.score += scorePerSec * clampedDt;

    // Milestones (60%, 75%)
    if (this.baseline >= 60 && this.highestMilestone < 60) {
      this.highestMilestone = 60;
      this.score += 200;
      this.events.emit('milestone', {
        color: 0x4fa881,
        strength: 1.6,
        text: 'Baseline 60% — Colors Returning!',
      });
      this.events.emit('ripple', { color: 0x4fa881, strength: 1.7 });
    } else if (this.baseline >= 80 && this.highestMilestone < 80) {
      this.highestMilestone = 80;
      this.score += 350;
      this.events.emit('milestone', {
        color: 0x3b9b8e,
        strength: 1.9,
        text: '80% Baseline! Hold to Lock Reset!',
      });
      this.events.emit('ripple', { color: 0x3b9b8e, strength: 1.9 });
    }

    // Update Dopamine Storm state machine
    this.updateStorm(clampedDt);

    // Update active Storm Lures
    for (const slot of this.slots) {
      if (!slot.lure) continue;
      slot.lure.timeLeft -= clampedDt;
      if (slot.lure.timeLeft <= 0) {
        // Lure detonates: hijacks dopamine & drops baseline
        slot.lure = null;
        this.dopamine = Math.min(100, this.dopamine + 34);
        this.baseline = Math.max(0, this.baseline - 9);
        this.toleranceDebt = Math.min(45, this.toleranceDebt + 14);
        const payload: SimEventPayload = {
          slotId: slot.id,
          color: NODE_DEFS.spike.hexColor,
          strength: 1.45,
          baselineDelta: -9,
          text: 'Hijacked! -9% Base',
        };
        this.events.emit('lureDetonated', payload);
        this.events.emit('ripple', payload);
      }
    }

    // Stability Lock progress (win condition)
    if (this.baseline >= SIM_CONFIG.TARGET_BASELINE) {
      this.stabilityTime = Math.min(
        SIM_CONFIG.STABILITY_GOAL_SECONDS,
        this.stabilityTime + clampedDt,
      );
      if (this.stabilityTime >= SIM_CONFIG.STABILITY_GOAL_SECONDS) {
        this.screen = 'victory';
        this.score += 1000;
        this.events.emit('victory');
        this.events.emit('stateChange');
        return;
      }
    } else {
      this.stabilityTime = Math.max(0, this.stabilityTime - clampedDt * 0.45);
    }

    // Burnout check (loss condition)
    if (this.baseline <= 0.5) {
      this.baseline = 0;
      this.screen = 'gameover';
      this.events.emit('burnout');
      this.events.emit('stateChange');
      return;
    }

    // Record dual-waveform sample
    this.waveSampleAccum += clampedDt;
    if (this.waveSampleAccum >= SIM_CONFIG.WAVE_SAMPLE_INTERVAL) {
      this.waveSampleAccum = 0;
      this.pushWaveSample(this.dopamine, this.baseline);
    }
  }

  private updateStorm(dt: number): void {
    this.storm.timer -= dt;
    if (this.storm.timer > 0) return;

    if (this.storm.phase === 'calm') {
      this.storm.phase = 'warning';
      this.storm.timer = SIM_CONFIG.STORM_WARNING_DURATION;
      this.events.emit('stormWarning');
    } else if (this.storm.phase === 'warning') {
      this.storm.phase = 'active';
      this.storm.count++;
      this.storm.timer = SIM_CONFIG.STORM_ACTIVE_DURATION;
      this.spawnStormLures();
      this.events.emit('stormStart');
    } else {
      this.storm.phase = 'calm';
      this.storm.timer = Math.max(14, SIM_CONFIG.STORM_CALM_DURATION - this.storm.count * 1.2);
      this.events.emit('stormEnd');
    }
  }

  private pushWaveSample(dopamine: number, baseline: number): void {
    this.waveHistory.push({ dopamine, baseline });
    if (this.waveHistory.length > SIM_CONFIG.WAVE_HISTORY_MAX) {
      this.waveHistory.shift();
    }
  }

  public getPublicState(): GamePublicState {
    const stabilityPct = Math.round(
      (this.stabilityTime / SIM_CONFIG.STABILITY_GOAL_SECONDS) * 100,
    );
    return {
      screen: this.screen,
      score: Math.round(this.score),
      lives: Math.max(0, Math.ceil(this.baseline / 20)),
      baseline: Math.round(this.baseline),
      dopamine: Math.round(this.dopamine),
      energy: Math.floor(this.energy),
      cycle: this.cycle,
      stabilityPct,
      stormPhase: this.storm.phase,
      nodesBuilt: this.nodesBuilt,
      stormsResisted: this.stormsResisted,
      spikesTaken: this.spikesTaken,
      selectedTool: this.selectedTool,
      player: { x: 0, y: 0 },
    };
  }
}
