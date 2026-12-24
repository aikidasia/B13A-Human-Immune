import {
  type BrainNodeState,
  type CircadianMode,
  type MiniGameType,
  type SimEvent,
  type SimulationState,
} from './types';

/** 1.0 real second at 1x speed equals 0.40 game hours (72h = 180s at 1x, 60s at 3x) */
export const HOURS_PER_REAL_SECOND = 0.4;
export const TOTAL_CYCLE_HOURS = 72;

export const NODE_CONNECTIONS: Array<[number, number]> = [
  [0, 1],
  [0, 2],
  [0, 5],
  [1, 3],
  [1, 5],
  [2, 4],
  [2, 5],
  [3, 5],
  [3, 6],
  [4, 5],
  [4, 6],
  [5, 6],
];

function createInitialNodes(): BrainNodeState[] {
  return [
    { id: 'prefrontal', name: 'Prefrontal Hub', role: 'study', nx: 0.28, ny: 0.30, waste: 12, engrams: 10, boostTimer: 0, pulsePhase: 0.0 },
    { id: 'hippocampus', name: 'Hippocampus', role: 'memory', nx: 0.72, ny: 0.30, waste: 10, engrams: 14, boostTimer: 0, pulsePhase: 1.1 },
    { id: 'sensory', name: 'Sensory Cortex', role: 'study', nx: 0.18, ny: 0.56, waste: 14, engrams: 8, boostTimer: 0, pulsePhase: 2.2 },
    { id: 'motor', name: 'Motor Reflex', role: 'relay', nx: 0.82, ny: 0.56, waste: 11, engrams: 6, boostTimer: 0, pulsePhase: 3.1 },
    { id: 'aqueduct', name: 'Glymphatic Duct', role: 'flush', nx: 0.32, ny: 0.74, waste: 8, engrams: 5, boostTimer: 0, pulsePhase: 4.0 },
    { id: 'thalamus', name: 'Thalamic Core', role: 'relay', nx: 0.50, ny: 0.51, waste: 12, engrams: 12, boostTimer: 0, pulsePhase: 5.0 },
    { id: 'visual', name: 'Visual Cortex', role: 'memory', nx: 0.68, ny: 0.74, waste: 10, engrams: 9, boostTimer: 0, pulsePhase: 5.8 },
  ];
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

export class CircadianSim {
  public state: SimulationState;
  private miniGameRotation: MiniGameType[] = ['plaque', 'axon', 'recall'];
  private miniGameIndex = 0;

  constructor() {
    this.state = this.createInitialState();
  }

  private createInitialState(): SimulationState {
    return {
      screen: 'title',
      outcome: 'none',
      collapseReason: '',
      mode: 'study',
      speed: 1,
      hours: 0,
      focus: 96,
      waste: 12,
      stm: 14,
      ltm: 0,
      fatigue: 10,
      cellShrink: 0,
      caffeineCharges: 3,
      caffeineRemainingH: 0,
      caffeinePendingRebound: false,
      anchorCharges: 3,
      anchorRemainingH: 0,
      overloadCooldownH: 0,
      criticalWasteH: 0,
      miniGameActive: false,
      miniGamesCleared: 0,
      peakWaste: 12,
      score: 0,
      grade: 'B',
      nodes: createInitialNodes(),
      lastDayIndex: 0,
    };
  }

  public reset(startPlaying = true): void {
    this.state = this.createInitialState();
    this.state.screen = startPlaying ? 'playing' : 'title';
    this.miniGameIndex = 0;
  }

  public getTimeOfDay(): { day: number; clockHour: number; isNight: boolean; label: string } {
    // Cycle starts at 06:00 AM on Day 1
    const shifted = this.state.hours + 6;
    const day = Math.min(3, Math.floor(this.state.hours / 24) + 1);
    const clockHour = shifted % 24;
    const isNight = clockHour >= 21 || clockHour < 6;
    let label = 'DAYLIGHT';
    if (clockHour >= 6 && clockHour < 12) label = 'MORNING';
    else if (clockHour >= 12 && clockHour < 17) label = 'AFTERNOON';
    else if (clockHour >= 17 && clockHour < 21) label = 'EVENING';
    else label = 'NIGHT';
    return { day, clockHour, isNight, label };
  }

  public setMode(mode: CircadianMode): void {
    this.state.mode = mode;
  }

  public setSpeed(speed: 0 | 1 | 2 | 3): void {
    this.state.speed = speed;
  }

  public useCaffeine(): boolean {
    const s = this.state;
    if (s.screen !== 'playing' || s.miniGameActive || s.caffeineCharges <= 0 || s.caffeineRemainingH > 0.5) {
      return false;
    }
    s.caffeineCharges -= 1;
    s.caffeineRemainingH = 6.0;
    s.caffeinePendingRebound = true;
    s.focus = clamp(s.focus + 22, 0, 100);
    s.fatigue = clamp(s.fatigue - 10, 0, 100);
    return true;
  }

  public useAnchor(): boolean {
    const s = this.state;
    if (s.screen !== 'playing' || s.miniGameActive || s.anchorCharges <= 0 || s.anchorRemainingH > 0.5) {
      return false;
    }
    s.anchorCharges -= 1;
    s.anchorRemainingH = 8.0;
    return true;
  }

  /** Direct player interaction when clicking/tapping one of the 7 cortical nodes */
  public interactNode(nodeId: string): { label: string; color: string; effect: 'study' | 'deep' | 'rem' } | null {
    const s = this.state;
    if (s.screen !== 'playing' || s.miniGameActive) return null;
    const node = s.nodes.find((n) => n.id === nodeId);
    if (!node) return null;

    node.boostTimer = 2.6;
    if (s.mode === 'study') {
      const focusFactor = 0.5 + (s.focus / 100) * 0.7;
      const gain = +(5.5 * focusFactor * (node.role === 'study' ? 1.25 : 1.0)).toFixed(1);
      s.stm = clamp(s.stm + gain, 0, 100);
      node.engrams = clamp(node.engrams + 22, 0, 100);
      node.waste = clamp(node.waste + 4.5, 0, 100);
      s.waste = clamp(s.waste + 1.8, 0, 100);
      s.fatigue = clamp(s.fatigue + 1.2, 0, 100);
      this.recomputeScore();
      return { label: `+${Math.round(gain)} STM`, color: '#fbbf24', effect: 'study' };
    } else if (s.mode === 'deep') {
      const flushMult = s.caffeineRemainingH > 0 ? 0.6 : 1.0;
      const cleared = +(6.5 * flushMult * (node.role === 'flush' ? 1.35 : 1.0)).toFixed(1);
      node.waste = clamp(node.waste - cleared * 2.2, 0, 100);
      s.waste = clamp(s.waste - cleared * 0.55, 0, 100);
      s.fatigue = clamp(s.fatigue - 2.2 * flushMult, 0, 100);
      this.recomputeScore();
      return { label: `-${Math.round(cleared * 0.55)}% WASTE`, color: '#4de8ff', effect: 'deep' };
    } else {
      const conv = Math.min(s.stm, 8.0 * (node.role === 'memory' ? 1.35 : 1.0));
      if (conv > 0.5) {
        s.stm = clamp(s.stm - conv, 0, 100);
        s.ltm = +(s.ltm + conv * 1.15).toFixed(1);
        node.engrams = clamp(node.engrams - 25, 0, 100);
        s.focus = clamp(s.focus + 3.0, 0, 100);
        this.recomputeScore();
        return { label: `+${Math.round(conv * 1.15)} LTM`, color: '#c084fc', effect: 'rem' };
      } else {
        s.focus = clamp(s.focus + 4.0, 0, 100);
        return { label: '+4% FOCUS', color: '#c084fc', effect: 'rem' };
      }
    }
  }

  public nextMiniGameType(): MiniGameType {
    const t = this.miniGameRotation[this.miniGameIndex % this.miniGameRotation.length];
    this.miniGameIndex += 1;
    return t;
  }

  public resolveMiniGame(success: boolean): void {
    const s = this.state;
    s.miniGameActive = false;
    s.overloadCooldownH = 7.5;
    if (success) {
      s.miniGamesCleared += 1;
      s.waste = clamp(s.waste - 20, 0, 100);
      s.focus = clamp(s.focus + 15, 0, 100);
      s.ltm = +(s.ltm + 12).toFixed(1);
      for (const n of s.nodes) {
        n.waste = clamp(n.waste - 22, 0, 100);
      }
    } else {
      s.waste = clamp(s.waste + 7, 0, 100);
      s.focus = clamp(s.focus - 12, 0, 100);
    }
    this.recomputeScore();
  }

  public recomputeScore(): void {
    const s = this.state;
    s.score = Math.round(s.ltm * 10 + s.focus * 2.5 + s.miniGamesCleared * 75);
    if (s.outcome === 'collapse') {
      s.grade = 'F';
    } else if (s.score >= 2200 && s.focus >= 65) {
      s.grade = 'S';
    } else if (s.score >= 1500 && s.focus >= 45) {
      s.grade = 'A';
    } else if (s.score >= 900) {
      s.grade = 'B';
    } else {
      s.grade = 'C';
    }
  }

  /** Advance simulation by dt real seconds */
  public update(dtRealSeconds: number): SimEvent[] {
    const events: SimEvent[] = [];
    const s = this.state;

    // Smooth visual cellShrink interpolation even when paused/title
    const targetShrink = s.screen === 'playing' && s.mode === 'deep' ? 1 : 0;
    s.cellShrink += (targetShrink - s.cellShrink) * Math.min(1, dtRealSeconds * 2.8);

    // Update node pulse timers
    for (const node of s.nodes) {
      node.pulsePhase += dtRealSeconds * (s.mode === 'study' ? 2.6 : s.mode === 'deep' ? 1.1 : 1.9);
      if (node.boostTimer > 0) {
        node.boostTimer = Math.max(0, node.boostTimer - dtRealSeconds);
      }
    }

    if (s.screen !== 'playing' || s.miniGameActive || s.speed === 0) {
      return events;
    }

    const dh = dtRealSeconds * HOURS_PER_REAL_SECOND * s.speed;
    s.hours = Math.min(TOTAL_CYCLE_HOURS, s.hours + dh);

    // Day rollover bonus charges
    const dayIdx = Math.floor(s.hours / 24);
    if (dayIdx > s.lastDayIndex && dayIdx < 3) {
      s.lastDayIndex = dayIdx;
      s.caffeineCharges = Math.min(4, s.caffeineCharges + 1);
      s.anchorCharges = Math.min(4, s.anchorCharges + 1);
      events.push({
        type: 'day_change',
        message: `Day ${dayIdx + 1} begins! +1 Caffeine Patch & +1 Memory Anchor`,
      });
    }

    // Tool timers
    if (s.caffeineRemainingH > 0) {
      s.caffeineRemainingH = Math.max(0, s.caffeineRemainingH - dh);
      if (s.caffeineRemainingH === 0 && s.caffeinePendingRebound) {
        s.caffeinePendingRebound = false;
        s.waste = clamp(s.waste + 7.5, 0, 100);
        s.fatigue = clamp(s.fatigue + 6, 0, 100);
        events.push({
          type: 'caffeine_rebound',
          message: 'Caffeine Patch wore off: adenosine rebound (+Waste & +Fatigue)',
        });
      }
    }
    if (s.anchorRemainingH > 0) {
      s.anchorRemainingH = Math.max(0, s.anchorRemainingH - dh);
    }
    if (s.overloadCooldownH > 0) {
      s.overloadCooldownH = Math.max(0, s.overloadCooldownH - dh);
    }

    const { isNight } = this.getTimeOfDay();
    const caffeineActive = s.caffeineRemainingH > 0;
    const anchorActive = s.anchorRemainingH > 0;

    // Mode-driven resource dynamics (per game hour)
    if (s.mode === 'study') {
      const dayBonus = isNight ? 0.85 : 1.2;
      const focusFactor = 0.25 + (s.focus / 100) * 0.95;
      const stmGain = 7.4 * dayBonus * focusFactor;
      const wasteGain = 5.4 * (caffeineActive ? 1.15 : 1.0);
      const fatigueGain = 5.2 * (caffeineActive ? 0.35 : 1.0);
      const focusDrain = (1.6 + (s.waste / 100) * 4.4 + (s.fatigue / 100) * 4.0) * (caffeineActive ? 0.3 : 1.0);

      s.stm = clamp(s.stm + stmGain * dh, 0, 100);
      s.waste = clamp(s.waste + wasteGain * dh, 0, 100);
      s.fatigue = clamp(s.fatigue + fatigueGain * dh, 0, 100);
      s.focus = clamp(s.focus - focusDrain * dh, 0, 100);
    } else if (s.mode === 'deep') {
      const nightBonus = isNight ? 1.25 : 0.92;
      const cafPenalty = caffeineActive ? 0.55 : 1.0;
      const flushRate = 13.5 * nightBonus * cafPenalty;
      const fatigueRec = 11.0 * nightBonus * cafPenalty;
      const focusRec = 4.2 * nightBonus;

      s.waste = clamp(s.waste - flushRate * dh, 0, 100);
      s.fatigue = clamp(s.fatigue - fatigueRec * dh, 0, 100);
      s.focus = clamp(s.focus + focusRec * dh, 0, 100);
    } else {
      // REM Sleep
      const nightBonus = isNight ? 1.22 : 0.95;
      const wastePenalty = s.waste > 65 ? 0.5 : 1.0;
      const anchorBonus = anchorActive ? 1.18 : 1.0;
      const convertRate = 11.5 * nightBonus * wastePenalty * anchorBonus;
      const actualConvert = Math.min(s.stm, convertRate * dh);

      s.stm = clamp(s.stm - actualConvert, 0, 100);
      s.ltm = +(s.ltm + actualConvert * 1.15).toFixed(2);
      s.focus = clamp(s.focus + 9.2 * nightBonus * dh, 0, 100);
      s.fatigue = clamp(s.fatigue - 5.2 * nightBonus * dh, 0, 100);
      // Slight gentle waste clearing during REM
      s.waste = clamp(s.waste - 1.8 * dh, 0, 100);
    }

    // High-waste STM decay unless Memory Anchor is active
    if (!anchorActive && s.waste > 62 && s.stm > 0 && s.mode !== 'rem') {
      const decayRate = ((s.waste - 62) / 38) * 4.2;
      s.stm = clamp(s.stm - decayRate * dh, 0, 100);
    }

    // Sync local node waste & engrams smoothly toward global trends
    for (const node of s.nodes) {
      const targetWaste = clamp(s.waste + Math.sin(node.pulsePhase * 0.5) * 8, 0, 100);
      node.waste += (targetWaste - node.waste) * Math.min(1, dh * 0.8);
      const targetEngram = clamp(s.stm * (node.role === 'memory' ? 1.15 : 0.9), 0, 100);
      node.engrams += (targetEngram - node.engrams) * Math.min(1, dh * 0.9);
    }

    if (s.waste > s.peakWaste) {
      s.peakWaste = s.waste;
    }

    // Synaptic Overload mini-game trigger when metabolic waste gets dangerously high
    if (s.waste >= 74 && s.overloadCooldownH <= 0) {
      s.miniGameActive = true;
      const mg = this.nextMiniGameType();
      events.push({
        type: 'overload_trigger',
        miniGame: mg,
        message: 'Synaptic Overload! Clear the neural disruption to stabilize the cortex.',
      });
    }

    // Critical collapse check
    if (s.waste >= 98.5) {
      s.criticalWasteH += dh;
    } else {
      s.criticalWasteH = Math.max(0, s.criticalWasteH - dh * 1.5);
    }

    if (s.focus <= 0.1) {
      s.focus = 0;
      s.screen = 'gameover';
      s.outcome = 'collapse';
      s.collapseReason = 'Reaction speed and focus collapsed from extreme sleep deprivation.';
      this.recomputeScore();
      events.push({ type: 'game_end', message: s.collapseReason });
      return events;
    }

    if (s.criticalWasteH >= 3.2) {
      s.screen = 'gameover';
      s.outcome = 'collapse';
      s.collapseReason = 'Toxic beta-amyloid accumulation overwhelmed cortical synapses.';
      this.recomputeScore();
      events.push({ type: 'game_end', message: s.collapseReason });
      return events;
    }

    // 72-Hour Victory check
    if (s.hours >= TOTAL_CYCLE_HOURS) {
      s.hours = TOTAL_CYCLE_HOURS;
      s.screen = 'gameover';
      s.outcome = 'win';
      this.recomputeScore();
      events.push({ type: 'game_end', message: '72-Hour Circadian Cycle Completed!' });
      return events;
    }

    this.recomputeScore();
    return events;
  }
}
