import EventEmitter from 'eventemitter3';
import { ControlInputs, FailureCause, GameScreen, SimSnapshot } from './types';
import { WAVES } from './waves';

export interface SimEvents {
  stateChange: (snap: SimSnapshot) => void;
  tregDeploy: (intensity: number) => void;
  boostPulse: (intensity: number) => void;
  flush: (clearedAmount: number) => void;
  surgePulse: (strength: number) => void;
  waveClear: (waveIndex: number, bonusReserve: number) => void;
  homeostasisTier: (multiplier: number) => void;
  o2Alert: (level: 1 | 2) => void;
  gameOver: (cause: FailureCause) => void;
  victory: () => void;
}

function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

export class CytokineSimulation extends EventEmitter<SimEvents> {
  public screen: GameScreen = 'title';
  public score = 0;
  public waveIndex = 0;
  public waveElapsed = 0;
  public elapsedSec = 0;

  public oxygen = 96;
  public viralLoad = 32;
  public inflammation = 36;
  public alveolarFluid = 10;

  public tregReserve = 75;
  public tregMaxReserve = 100;
  public homeostasisMeter = 0; // 0..100
  public homeostasisBonusReserve = 0; // 0..30 bonus reserve carried into next wave
  public homeostasisMultiplier = 1.0;
  public inHomeostasis = false;
  public fulcrumAngle = 0; // -1..+1

  public flushCooldown = 0;
  public readonly flushMaxCooldown = 8.0;

  public failureCause: FailureCause = 'none';
  public inputs: ControlInputs = { tregHold: false, boostHold: false };

  private surgeTimer = 0;
  private alertTimer = 0;
  private tregSfxTimer = 0;
  private boostSfxTimer = 0;
  private lastHomeostasisTier = 0;
  private viralDamageAccum = 0;
  private stormDamageAccum = 0;

  constructor() {
    super();
  }

  public startNewRun(): void {
    this.screen = 'playing';
    this.score = 0;
    this.waveIndex = 0;
    this.waveElapsed = 0;
    this.elapsedSec = 0;

    this.oxygen = 96;
    this.viralLoad = 34;
    this.inflammation = 36;
    this.alveolarFluid = 10;

    this.tregMaxReserve = 100;
    this.tregReserve = 75;
    this.homeostasisMeter = 0;
    this.homeostasisBonusReserve = 0;
    this.homeostasisMultiplier = 1.0;
    this.inHomeostasis = true;
    this.fulcrumAngle = 0;

    this.flushCooldown = 0;
    this.failureCause = 'none';
    this.inputs = { tregHold: false, boostHold: false };

    this.surgeTimer = 4.5;
    this.alertTimer = 0;
    this.tregSfxTimer = 0;
    this.boostSfxTimer = 0;
    this.lastHomeostasisTier = 0;
    this.viralDamageAccum = 0;
    this.stormDamageAccum = 0;

    this.emit('stateChange', this.getSnapshot());
  }

  public pause(): void {
    if (this.screen === 'playing') {
      this.screen = 'paused';
      this.inputs.tregHold = false;
      this.inputs.boostHold = false;
      this.emit('stateChange', this.getSnapshot());
    }
  }

  public resume(): void {
    if (this.screen === 'paused') {
      this.screen = 'playing';
      this.emit('stateChange', this.getSnapshot());
    }
  }

  public setControls(partial: Partial<ControlInputs>): void {
    if (partial.tregHold !== undefined) this.inputs.tregHold = partial.tregHold;
    if (partial.boostHold !== undefined) this.inputs.boostHold = partial.boostHold;
  }

  public triggerFlush(): boolean {
    if (this.screen !== 'playing') return false;
    if (this.flushCooldown > 0) return false;
    if (this.alveolarFluid < 6) return false;

    const cleared = Math.min(this.alveolarFluid, 46);
    this.alveolarFluid = clamp(this.alveolarFluid - cleared, 0, 100);
    // Emergency Flush clears fluid rapidly at the cost of a temporary O2 drop
    this.oxygen = clamp(this.oxygen - 14, 1, 100);
    this.flushCooldown = this.flushMaxCooldown;
    this.score += Math.round(cleared * 2.5);

    this.emit('flush', cleared);
    this.emit('stateChange', this.getSnapshot());
    return true;
  }

  public step(rawDt: number): void {
    const dt = clamp(rawDt, 0, 0.1);
    if (this.screen === 'title') {
      this.elapsedSec += dt;
      // Gentle living idle oscillation on title screen
      this.viralLoad = 32 + Math.sin(this.elapsedSec * 0.7) * 6;
      this.inflammation = 36 + Math.cos(this.elapsedSec * 0.65) * 7;
      this.alveolarFluid = 14 + Math.sin(this.elapsedSec * 0.45) * 4;
      this.fulcrumAngle = clamp((this.inflammation - this.viralLoad) / 48, -0.4, 0.4);
      return;
    }

    if (this.screen !== 'playing') return;

    const wave = WAVES[this.waveIndex] ?? WAVES[WAVES.length - 1];
    this.elapsedSec += dt;
    this.waveElapsed += dt;

    if (this.flushCooldown > 0) {
      this.flushCooldown = Math.max(0, this.flushCooldown - dt);
    }

    // Periodic viral surge pulse within the wave
    this.surgeTimer += dt;
    if (this.surgeTimer >= wave.surgePulseInterval) {
      this.surgeTimer = 0;
      this.viralLoad = clamp(this.viralLoad + wave.surgePulseStrength, 0, 100);
      this.emit('surgePulse', wave.surgePulseStrength);
    }

    // Player controls: Regulatory T-Cell brake vs Pro-Inflammatory signal boost
    const tregActive = this.inputs.tregHold && this.tregReserve > 1;
    const boostActive = this.inputs.boostHold;

    if (tregActive) {
      const drain = 22 * dt;
      const used = Math.min(this.tregReserve, drain);
      this.tregReserve = clamp(this.tregReserve - used, 0, this.tregMaxReserve);
      // T-Regs suppress inflammation directly & break the cytokine storm loop
      this.inflammation = clamp(this.inflammation - 38 * dt, 0, 100);
      this.tregSfxTimer -= dt;
      if (this.tregSfxTimer <= 0) {
        this.tregSfxTimer = 0.24;
        this.emit('tregDeploy', 1);
      }
    } else {
      // Passive T-Reg reserve regeneration (faster during homeostasis!)
      const regen = this.inHomeostasis ? 14.5 : 8.5;
      this.tregReserve = clamp(this.tregReserve + regen * dt, 0, this.tregMaxReserve);
      this.tregSfxTimer = 0;
    }

    if (boostActive) {
      this.inflammation = clamp(this.inflammation + 34 * dt, 0, 100);
      this.boostSfxTimer -= dt;
      if (this.boostSfxTimer <= 0) {
        this.boostSfxTimer = 0.24;
        this.emit('boostPulse', 1);
      }
    } else {
      this.boostSfxTimer = 0;
    }

    // 1. Viral Load dynamics: grows naturally, suppressed by immune inflammation
    // Equilibrium immune attack is ~38-45 depending on wave
    const viralGrowth = wave.viralGrowthRate * (0.45 + 0.55 * (1 - this.viralLoad / 115));
    const immuneSuppression = this.inflammation * 0.215;
    // Slight rebound penalty if inflammation is dangerously low (<18)
    const reboundPenalty = this.inflammation < 18 ? (18 - this.inflammation) * 0.22 : 0;
    const dVirus = (viralGrowth + reboundPenalty - immuneSuppression) * dt;
    this.viralLoad = clamp(this.viralLoad + dVirus, 2, 100);

    // 2. Cytokine Positive Feedback Loop:
    // High viral load triggers inflammatory signals; high inflammation self-amplifies (cytokine storm!)
    const viralTrigger = Math.max(0, this.viralLoad - 22) * wave.cytokineAmplification;
    const runawayLoop = this.inflammation > 56 ? (this.inflammation - 56) * (0.14 + wave.id * 0.025) : 0;
    const naturalDecay = 3.6;
    const dInflam = (viralTrigger + runawayLoop - naturalDecay) * dt;
    this.inflammation = clamp(this.inflammation + dInflam, 0, 100);

    // 3. Alveolar Fluid (Pulmonary Edema):
    // Excess inflammation (>52) summons immune cells that flood alveoli with fluid
    if (this.inflammation > 52) {
      const floodRate = (this.inflammation - 52) * wave.fluidAccumulationRate;
      this.alveolarFluid = clamp(this.alveolarFluid + floodRate * dt, 0, 100);
    } else {
      // Natural lymphatic drainage when inflammation is controlled
      const drainRate = (52 - this.inflammation) * 0.16 + 1.8;
      this.alveolarFluid = clamp(this.alveolarFluid - drainRate * dt, 0, 100);
    }

    // 4. Live Oxygen Saturation (SpO2):
    // Damaged by high viral load (>58) AND by alveolar fluid (>26)
    const viralO2Loss = this.viralLoad > 55 ? (this.viralLoad - 55) * 0.22 : 0;
    const fluidO2Loss = this.alveolarFluid > 24 ? (this.alveolarFluid - 24) * 0.28 : 0;
    this.viralDamageAccum += viralO2Loss * dt;
    this.stormDamageAccum += fluidO2Loss * dt;

    // Natural gas exchange recovery when lungs are reasonably clear
    const o2Recovery = this.alveolarFluid < 35 && this.viralLoad < 60
      ? 4.6 * (1 - this.alveolarFluid / 45)
      : 0.4;
    const dO2 = (o2Recovery - viralO2Loss - fluidO2Loss) * dt;
    this.oxygen = clamp(this.oxygen + dO2, 0, 100);

    // 5. Balance Scale Fulcrum Angle (-1 = Viral Rebound, 0 = Homeostasis, +1 = Cytokine Storm)
    const rawTilt = (this.inflammation - this.viralLoad) / 46;
    const stormBias = this.alveolarFluid > 55 ? (this.alveolarFluid - 55) / 110 : 0;
    const targetAngle = clamp(rawTilt + stormBias, -1, 1);
    this.fulcrumAngle += (targetAngle - this.fulcrumAngle) * Math.min(1, dt * 8);

    // 6. Homeostasis Bonus Zone:
    // Optimal balance: fulcrum near center, virus contained, inflammation below storm threshold, fluid controlled
    this.inHomeostasis =
      Math.abs(this.fulcrumAngle) < 0.36 &&
      this.viralLoad < 56 &&
      this.inflammation >= 22 &&
      this.inflammation <= 60 &&
      this.alveolarFluid < 42;

    if (this.inHomeostasis) {
      this.homeostasisMeter = clamp(this.homeostasisMeter + 12.5 * dt, 0, 100);
    } else {
      this.homeostasisMeter = clamp(this.homeostasisMeter - 7.0 * dt, 0, 100);
    }

    const tier = Math.floor(this.homeostasisMeter / 33.4); // 0, 1, 2, 3
    this.homeostasisMultiplier = Number((1 + tier * 0.5).toFixed(1));
    this.homeostasisBonusReserve = Math.round((this.homeostasisMeter / 100) * 30);

    if (tier > this.lastHomeostasisTier && tier > 0) {
      this.emit('homeostasisTier', this.homeostasisMultiplier);
    }
    this.lastHomeostasisTier = tier;

    // Score accrual
    const basePoints = this.inHomeostasis ? 28 : 10;
    this.score += basePoints * this.homeostasisMultiplier * dt;

    // Oxygen alert sound cadence
    const alertLevel = this.getO2AlertLevel();
    if (alertLevel === 1 || alertLevel === 2) {
      this.alertTimer -= dt;
      if (this.alertTimer <= 0) {
        this.alertTimer = alertLevel === 2 ? 0.95 : 1.9;
        this.emit('o2Alert', alertLevel);
      }
    } else {
      this.alertTimer = 0;
    }

    // Check loss condition: Respiratory Failure (SpO2 == 0%)
    if (this.oxygen <= 0) {
      this.oxygen = 0;
      this.screen = 'gameover';
      if (this.stormDamageAccum > this.viralDamageAccum * 1.25) {
        this.failureCause = 'cytokine_storm';
      } else if (this.viralDamageAccum > this.stormDamageAccum * 1.25) {
        this.failureCause = 'viral_rebound';
      } else {
        this.failureCause = 'combined';
      }
      this.emit('gameOver', this.failureCause);
      this.emit('stateChange', this.getSnapshot());
      return;
    }

    // Check wave completion
    if (this.waveElapsed >= wave.durationSec) {
      this.score += Math.round(350 * this.homeostasisMultiplier);
      const bonusReserve = Math.max(10, this.homeostasisBonusReserve);
      if (this.waveIndex + 1 >= WAVES.length) {
        this.screen = 'victory';
        this.score += Math.round(this.oxygen * 10);
        this.emit('victory');
        this.emit('stateChange', this.getSnapshot());
        return;
      } else {
        this.waveIndex += 1;
        this.waveElapsed = 0;
        this.surgeTimer = 3.0;
        // Homeostasis Bonus grants extra starting T-Reg reserve for the next surge wave!
        this.tregMaxReserve = clamp(100 + Math.round(bonusReserve * 0.5), 100, 130);
        this.tregReserve = clamp(this.tregReserve + bonusReserve, 0, this.tregMaxReserve);
        this.oxygen = clamp(this.oxygen + 8, 0, 100);
        this.emit('waveClear', this.waveIndex, bonusReserve);
      }
    }

    this.emit('stateChange', this.getSnapshot());
  }

  public getO2AlertLevel(): 0 | 1 | 2 {
    if (this.oxygen < 42) return 2;
    if (this.oxygen < 70) return 1;
    return 0;
  }

  public getSnapshot(): SimSnapshot {
    const wave = WAVES[this.waveIndex] ?? WAVES[WAVES.length - 1];
    return {
      screen: this.screen,
      score: Math.round(this.score),
      lives: this.oxygen > 0 ? 1 : 0,
      waveIndex: this.waveIndex + 1,
      totalWaves: WAVES.length,
      waveName: wave.name,
      waveProgress: clamp(this.waveElapsed / wave.durationSec, 0, 1),
      elapsedSec: Number(this.elapsedSec.toFixed(2)),
      oxygen: Number(this.oxygen.toFixed(1)),
      viralLoad: Number(this.viralLoad.toFixed(1)),
      inflammation: Number(this.inflammation.toFixed(1)),
      alveolarFluid: Number(this.alveolarFluid.toFixed(1)),
      tregReserve: Number(this.tregReserve.toFixed(1)),
      tregMaxReserve: this.tregMaxReserve,
      homeostasisMeter: Number(this.homeostasisMeter.toFixed(1)),
      homeostasisBonusReserve: this.homeostasisBonusReserve,
      homeostasisMultiplier: this.homeostasisMultiplier,
      inHomeostasis: this.inHomeostasis,
      fulcrumAngle: Number(this.fulcrumAngle.toFixed(3)),
      flushCooldown: Number(this.flushCooldown.toFixed(2)),
      flushMaxCooldown: this.flushMaxCooldown,
      o2AlertLevel: this.getO2AlertLevel(),
      failureCause: this.failureCause,
      player: {
        x: Number((this.fulcrumAngle * 100).toFixed(1)),
        y: Number(this.oxygen.toFixed(1)),
        tregActive: this.inputs.tregHold && this.tregReserve > 1,
        boostActive: this.inputs.boostHold,
      },
    };
  }
}
