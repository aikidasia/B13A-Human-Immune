import { CALIBRATION_CASES } from './cases';
import {
  CaseConfig,
  OpticsControls,
  OpticsMetrics,
  SimulationState,
} from './types';

export const LOCK_THRESHOLD = 90;
export const LOCK_DURATION = 1.5;

export interface SimulationEvents {
  onFlashWarn?: () => void;
  onFlashSpike?: () => void;
  onFocusLockTick?: () => void;
  onCaseComplete?: (caseIndex: number, bonus: number) => void;
}

export function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

export function createInitialState(bestScore = 0): SimulationState {
  const first = CALIBRATION_CASES[0];
  const state: SimulationState = {
    screen: 'title',
    caseIndex: 0,
    score: 0,
    bestScore,
    caseElapsed: 0,
    time: 0,
    controls: { ...first.initial },
    metrics: {
      focalError: 0,
      blurAmount: 0,
      retinalExposure: 1,
      focusScore: 0,
      exposureScore: 0,
      colorScore: 0,
      syncPercent: 0,
      perceivedRgb: { r: 1, g: 1, b: 1 },
      rodBoost: 0,
      blindSpotFill: 0,
    },
    hazards: {
      driftOffset: 0,
      driftDir: 1,
      strain: 0.12,
      flickerIntensity: 0,
      flashTimer: first.hazards.flashInterval,
      flashWarning: 0,
      flashBlindness: 0,
      stabilizeCooldown: 0,
      stabilizePulse: 0,
    },
    lockProgress: 0,
    isLocked: false,
    lastCaseBonus: 0,
    completedCases: 0,
    lives: 3,
  };
  recomputeMetrics(state);
  return state;
}

export function loadCase(state: SimulationState, index: number): void {
  const clampedIdx = clamp(index, 0, CALIBRATION_CASES.length - 1);
  const cfg = CALIBRATION_CASES[clampedIdx];
  state.caseIndex = clampedIdx;
  state.caseElapsed = 0;
  state.controls = { ...cfg.initial };
  state.hazards = {
    driftOffset: 0,
    driftDir: clampedIdx % 2 === 0 ? 1 : -1,
    strain: 0.1,
    flickerIntensity: 0,
    flashTimer: cfg.hazards.flashInterval * 0.72,
    flashWarning: 0,
    flashBlindness: 0,
    stabilizeCooldown: 0,
    stabilizePulse: 0,
  };
  state.lockProgress = 0;
  state.isLocked = false;
  state.lastCaseBonus = 0;
  recomputeMetrics(state);
}

export function getActiveCase(state: SimulationState): CaseConfig {
  return CALIBRATION_CASES[state.caseIndex] ?? CALIBRATION_CASES[0];
}

export function recomputeMetrics(state: SimulationState): void {
  const cfg = getActiveCase(state);
  const c = state.controls;
  const h = state.hazards;

  // Effective curvature includes active Blurry Drift
  const effectiveCurvature = clamp(c.curvature + h.driftOffset, 0, 1);

  // Ideal curvature cancels eyeAnatomyOffset:
  // target.curvature is already set around 0.5 - eyeAnatomyOffset
  // Negative focalError = converges in front of retina (myopic); positive = behind retina (hyperopic)
  const focalError = (cfg.target.curvature - effectiveCurvature) * 1.9;

  // Smaller iris aperture increases depth of field (reduces blur circle), wide aperture amplifies defocus blur
  const dofFactor = 0.48 + c.aperture * 0.92;
  const blurAmount = clamp(Math.abs(focalError) * dofFactor * 1.45, 0, 1);

  // Focus score 0..1 (generous sweet spot around exact focus)
  const focusErrNorm = Math.abs(effectiveCurvature - cfg.target.curvature);
  const focusScore = clamp(1 - focusErrNorm / 0.24, 0, 1);

  // Exposure & iris light intake
  const apertureErr = Math.abs(c.aperture - cfg.target.aperture);
  const exposureScore = clamp(1 - apertureErr / 0.34, 0, 1);
  const idealIntake = cfg.ambientLight * (0.28 + cfg.target.aperture * 1.05);
  const actualIntake = cfg.ambientLight * (0.28 + c.aperture * 1.05);
  const retinalExposure = clamp(actualIntake / Math.max(0.15, idealIntake), 0.15, 2.2);

  // Color constancy & RGB cone balance
  const dr = Math.abs(c.coneR - cfg.target.coneR);
  const dg = Math.abs(c.coneG - cfg.target.coneG);
  const db = Math.abs(c.coneB - cfg.target.coneB);
  const avgColorErr = (dr + dg + db) / 3;
  const colorScore = clamp(1 - avgColorErr / 0.32, 0, 1);

  // Perceived RGB relative to neutral white when controls match target
  const perceivedRgb = {
    r: clamp((cfg.ambientTint.r * (0.25 + c.coneR * 1.5)) / (cfg.ambientTint.r * (0.25 + cfg.target.coneR * 1.5)), 0.35, 1.8),
    g: clamp((cfg.ambientTint.g * (0.25 + c.coneG * 1.5)) / (cfg.ambientTint.g * (0.25 + cfg.target.coneG * 1.5)), 0.35, 1.8),
    b: clamp((cfg.ambientTint.b * (0.25 + c.coneB * 1.5)) / (cfg.ambientTint.b * (0.25 + cfg.target.coneB * 1.5)), 0.35, 1.8),
  };

  // Scotopic rod boost in dim scenes when aperture is open and B/G cones outweigh R
  const dimFactor = clamp((0.65 - cfg.ambientLight) / 0.45, 0, 1);
  const purkinjeRatio = clamp((c.coneB + c.coneG - c.coneR * 1.1) / 1.35, 0, 1);
  const rodBoost = dimFactor * c.aperture * purkinjeRatio;

  // Strain & flash penalties
  const strainPenalty = Math.max(0, h.strain - 0.52) * 0.42;
  const flashPenalty = h.flashBlindness * 0.55;

  const weighted =
    focusScore * cfg.weights.focus +
    exposureScore * cfg.weights.exposure +
    colorScore * cfg.weights.color;

  const syncPercent = clamp(Math.round((weighted - strainPenalty - flashPenalty) * 100), 0, 100);
  const blindSpotFill = clamp((syncPercent - 22) / 72, 0, 1);

  state.metrics = {
    focalError,
    blurAmount,
    retinalExposure,
    focusScore,
    exposureScore,
    colorScore,
    syncPercent,
    perceivedRgb,
    rodBoost,
    blindSpotFill,
  };
}

export function triggerStabilize(state: SimulationState): boolean {
  if (state.hazards.stabilizeCooldown > 0.01) return false;
  state.hazards.driftOffset = 0;
  state.hazards.strain = Math.max(0.05, state.hazards.strain - 0.52);
  state.hazards.flashBlindness = Math.max(0, state.hazards.flashBlindness - 0.55);
  state.hazards.stabilizeCooldown = 1.6;
  state.hazards.stabilizePulse = 1.0;
  recomputeMetrics(state);
  return true;
}

export function stepSimulation(
  state: SimulationState,
  dt: number,
  events?: SimulationEvents
): void {
  const safeDt = clamp(dt, 0, 0.1);
  state.time += safeDt;

  // On title screen, gently animate the living eye in demo mode
  if (state.screen === 'title') {
    const t = state.time;
    state.controls.curvature = 0.5 + Math.sin(t * 0.7) * 0.24;
    state.controls.aperture = 0.52 + Math.cos(t * 0.55) * 0.18;
    state.controls.coneR = 0.55 + Math.sin(t * 0.9) * 0.18;
    state.controls.coneG = 0.55 + Math.sin(t * 0.9 + 2.1) * 0.18;
    state.controls.coneB = 0.55 + Math.sin(t * 0.9 + 4.2) * 0.18;
    state.hazards.strain = 0.18 + Math.sin(t * 0.6) * 0.08;
    state.hazards.flickerIntensity = 0;
    state.hazards.flashBlindness = 0;
    recomputeMetrics(state);
    return;
  }

  if (state.screen !== 'playing') {
    state.hazards.stabilizePulse = Math.max(0, state.hazards.stabilizePulse - safeDt * 2.2);
    return;
  }

  const cfg = getActiveCase(state);
  const h = state.hazards;
  state.caseElapsed += safeDt;

  // Cooldowns & pulses
  h.stabilizeCooldown = Math.max(0, h.stabilizeCooldown - safeDt);
  h.stabilizePulse = Math.max(0, h.stabilizePulse - safeDt * 2.4);

  // 1. Blurry Drift hazard: gradually pulls focus off-center unless near lock
  if (!state.isLocked) {
    const driftSpeed = cfg.hazards.driftRate * (state.lockProgress > 0.25 ? 0.35 : 1.0);
    h.driftOffset += h.driftDir * driftSpeed * safeDt;
    if (Math.abs(h.driftOffset) > 0.22) {
      h.driftOffset = clamp(h.driftOffset, -0.22, 0.22);
      h.driftDir *= -1;
    }
  }

  // Recompute base metrics before strain update
  recomputeMetrics(state);

  // 2. Optical Strain & Cone Flicker hazard
  const mismatch =
    (1 - state.metrics.focusScore) * 0.45 +
    (1 - state.metrics.colorScore) * 0.4 +
    (1 - state.metrics.exposureScore) * 0.25;

  if (mismatch > 0.28 || h.flashBlindness > 0.2) {
    h.strain = clamp(
      h.strain + (mismatch * cfg.hazards.strainRate * 0.18 + h.flashBlindness * 0.25) * safeDt,
      0,
      1
    );
  } else {
    // Calm recovery when reasonably well aligned
    h.strain = clamp(h.strain - 0.14 * safeDt, 0, 1);
  }

  // Cone flicker triggers above 0.45 strain
  if (h.strain > 0.45) {
    const baseFlicker = (h.strain - 0.45) / 0.55;
    const shimmer = 0.55 + 0.45 * Math.sin(state.time * 26 + Math.sin(state.time * 7.3) * 3);
    h.flickerIntensity = clamp(baseFlicker * shimmer, 0, 1);
  } else {
    h.flickerIntensity = Math.max(0, h.flickerIntensity - safeDt * 4);
  }

  // 3. Pupil Dilation Spike hazard (Cases 3 & 5)
  if (cfg.hazards.flashEnabled && !state.isLocked) {
    if (h.flashWarning > 0) {
      h.flashWarning -= safeDt;
      if (h.flashWarning <= 0) {
        h.flashWarning = 0;
        // Wider iris = much stronger retinal flooding
        const vulnerability = 0.35 + state.controls.aperture * 0.72;
        h.flashBlindness = clamp(vulnerability, 0.35, 1.0);
        h.flashTimer = cfg.hazards.flashInterval;
        events?.onFlashSpike?.();
      }
    } else {
      h.flashTimer -= safeDt;
      if (h.flashTimer <= 0) {
        h.flashWarning = 1.85;
        events?.onFlashWarn?.();
      }
    }
  }

  // Flash blindness decays faster when iris is narrowed
  if (h.flashBlindness > 0) {
    const decayRate = 0.24 + (1 - state.controls.aperture) * 0.42;
    h.flashBlindness = Math.max(0, h.flashBlindness - decayRate * safeDt);
  }

  // Final metrics update with updated strain & flash
  recomputeMetrics(state);

  // 4. Calibration Lock progression
  if (state.metrics.syncPercent >= LOCK_THRESHOLD) {
    const prevBucket = Math.floor(state.lockProgress * 4);
    state.lockProgress = clamp(state.lockProgress + safeDt / LOCK_DURATION, 0, 1);
    const nextBucket = Math.floor(state.lockProgress * 4);
    if (nextBucket > prevBucket && state.lockProgress < 1) {
      events?.onFocusLockTick?.();
    }
    if (state.lockProgress >= 1 && !state.isLocked) {
      state.isLocked = true;
      const speedBonus = Math.max(0, Math.round((45 - state.caseElapsed) * 12));
      const strainBonus = Math.round((1 - h.strain) * 250);
      const caseBonus = 500 + speedBonus + strainBonus;
      state.lastCaseBonus = caseBonus;
      state.score += caseBonus;
      if (state.score > state.bestScore) {
        state.bestScore = state.score;
      }
      state.completedCases += 1;
      if (state.caseIndex >= CALIBRATION_CASES.length - 1) {
        state.screen = 'gameover';
      } else {
        state.screen = 'case_complete';
      }
      events?.onCaseComplete?.(state.caseIndex, caseBonus);
    }
  } else {
    state.lockProgress = Math.max(0, state.lockProgress - safeDt * 0.55);
  }
}

export function setControlValues(
  state: SimulationState,
  partial: Partial<OpticsControls>
): void {
  if (partial.aperture !== undefined) {
    state.controls.aperture = clamp(partial.aperture, 0, 1);
  }
  if (partial.curvature !== undefined) {
    state.controls.curvature = clamp(partial.curvature, 0, 1);
    // Manual lens adjustment slightly counters active drift
    state.hazards.driftOffset *= 0.92;
  }
  if (partial.coneR !== undefined) {
    state.controls.coneR = clamp(partial.coneR, 0, 1);
  }
  if (partial.coneG !== undefined) {
    state.controls.coneG = clamp(partial.coneG, 0, 1);
  }
  if (partial.coneB !== undefined) {
    state.controls.coneB = clamp(partial.coneB, 0, 1);
  }
  recomputeMetrics(state);
}
