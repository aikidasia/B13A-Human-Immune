import EventEmitter from 'eventemitter3';
import {
  CYCLES,
  ECONOMY,
  STARTER_STRUTS,
  buildTrussNodes,
  buildValidEdges,
  edgeKey,
} from './config';
import type {
  CycleConfig,
  ForceSegment,
  GameScreen,
  HudSnapshot,
  Micrometeorite,
  ToolMode,
  TrussNode,
  TrussStrut,
} from './types';

export interface SimEvents {
  'strut-built': (payload: {
    a: number;
    b: number;
    level: number;
    aligned: boolean;
    cost: number;
  }) => void;
  'strut-dissolved': (payload: {
    a: number;
    b: number;
    reclaimed: number;
  }) => void;
  'workout-pulse': (payload: {
    kind: 'primary' | 'secondary' | 'vitd';
    environment: 'earth' | 'space';
    bonusCalcium: number;
    bonusDensity: number;
    supportedPct: number;
  }) => void;
  'meteor-intercepted': (payload: {
    id: number;
    nx: number;
    ny: number;
    calcium: number;
    vitD: number;
  }) => void;
  'cycle-changed': (cycle: CycleConfig) => void;
  'drought-changed': (active: boolean) => void;
  warning: (reason: 'low-density' | 'drought' | 'no-calcium' | 'no-vitd') => void;
  'screen-changed': (screen: GameScreen) => void;
}

export class BoneTrussSim extends EventEmitter<SimEvents> {
  readonly nodes: TrussNode[];
  readonly validEdges: Array<[number, number]>;
  readonly validEdgeSet: Set<string>;

  struts = new Map<string, TrussStrut>();
  activeSegments = new Map<string, ForceSegment>();
  meteorites: Micrometeorite[] = [];

  screen: GameScreen = 'title';
  tool: ToolMode = 'osteoblast';
  paused = false;

  density: number = ECONOMY.startDensity;
  peakDensity: number = ECONOMY.startDensity;
  calcium: number = ECONOMY.startCalcium;
  vitD: number = ECONOMY.startVitD;
  score = 0;
  highScore = 0;

  cycleIndex = 0;
  cycleElapsed = 0;
  droughtActive = false;
  vitDBoostRemaining = 0;
  resistStabilizeRemaining = 0;

  cdPrimary = 0;
  cdSecondary = 0;
  cdVitD = 0;

  strutsBuilt = 0;
  strutsDissolved = 0;
  meteorsIntercepted = 0;

  alertText = '';
  alertKind: 'info' | 'drought' | 'crit' = 'info';
  private alertTimer = 0;

  private meteorSpawnTimer = 0;
  private nextMeteorId = 1;
  private lowDensityWarnTimer = 0;
  private rngState = 133742;
  elapsedTotal = 0;

  constructor() {
    super();
    this.nodes = buildTrussNodes();
    this.validEdges = buildValidEdges(this.nodes);
    this.validEdgeSet = new Set(this.validEdges.map(([a, b]) => edgeKey(a, b)));
    this.resetWorld('title');
  }

  private rand(): number {
    // Deterministic Mulberry32 step for reproducible sim() runs
    let t = (this.rngState += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  get currentCycle(): CycleConfig {
    return CYCLES[Math.min(this.cycleIndex, CYCLES.length - 1)];
  }

  get currentStrutCost(): number {
    const mult = this.vitDBoostRemaining > 0 ? ECONOMY.vitDDiscountFactor : 1;
    return Math.round(ECONOMY.baseStrutCost * mult);
  }

  get currentReinforceCost(): number {
    const mult = this.vitDBoostRemaining > 0 ? ECONOMY.vitDDiscountFactor : 1;
    return Math.round(ECONOMY.baseReinforceCost * mult);
  }

  setHighScore(val: number): void {
    if (val > this.highScore) this.highScore = Math.floor(val);
  }

  resetWorld(targetScreen: GameScreen): void {
    this.struts.clear();
    this.meteorites = [];
    this.screen = targetScreen;
    this.tool = 'osteoblast';
    this.paused = false;

    this.density = ECONOMY.startDensity;
    this.peakDensity = ECONOMY.startDensity;
    this.calcium = ECONOMY.startCalcium;
    this.vitD = ECONOMY.startVitD;
    this.score = 0;

    this.cycleIndex = 0;
    this.cycleElapsed = 0;
    this.droughtActive = false;
    this.vitDBoostRemaining = 0;
    this.resistStabilizeRemaining = 0;

    this.cdPrimary = 0;
    this.cdSecondary = 0;
    this.cdVitD = 0;

    this.strutsBuilt = 0;
    this.strutsDissolved = 0;
    this.meteorsIntercepted = 0;

    this.meteorSpawnTimer = 2.0;
    this.lowDensityWarnTimer = 0;
    this.rngState = 133742;

    for (const [a, b] of STARTER_STRUTS) {
      const k = edgeKey(a, b);
      this.struts.set(k, {
        key: k,
        a: Math.min(a, b),
        b: Math.max(a, b),
        level: 1,
        integrity: 92,
        stress: 0.15,
        aligned: false,
        flashTimer: 0,
      });
    }

    this.rebuildActiveSegments();
    if (targetScreen === 'playing') {
      this.showAlert('CYCLE 1 • EARTH 1G — REINFORCE GLOWING FORCE VECTORS', 'info', 4.5);
    } else {
      this.alertText = '';
      this.alertTimer = 0;
    }
    this.emit('screen-changed', this.screen);
  }

  startGame(): void {
    this.resetWorld('playing');
  }

  setTool(tool: ToolMode): void {
    this.tool = tool;
  }

  showAlert(text: string, kind: 'info' | 'drought' | 'crit', duration = 3.5): void {
    this.alertText = text;
    this.alertKind = kind;
    this.alertTimer = duration;
  }

  private rebuildActiveSegments(): void {
    this.activeSegments.clear();
    const cycle = this.currentCycle;
    for (const path of cycle.paths) {
      for (let i = 0; i < path.nodes.length - 1; i++) {
        const a = path.nodes[i];
        const b = path.nodes[i + 1];
        const k = edgeKey(a, b);
        const existing = this.activeSegments.get(k);
        if (existing) {
          existing.loadWeight = Math.min(1.6, existing.loadWeight + path.loadWeight * 0.35);
        } else {
          this.activeSegments.set(k, {
            key: k,
            a: Math.min(a, b),
            b: Math.max(a, b),
            loadWeight: path.loadWeight,
            supportRatio: 0,
          });
        }
      }
    }

    for (const strut of this.struts.values()) {
      strut.aligned = this.activeSegments.has(strut.key);
    }
  }

  isValidEdge(a: number, b: number): boolean {
    if (a === b) return false;
    return this.validEdgeSet.has(edgeKey(a, b));
  }

  buildOrReinforceStrut(a: number, b: number): boolean {
    if (this.screen !== 'playing' || !this.isValidEdge(a, b)) return false;
    const k = edgeKey(a, b);
    const existing = this.struts.get(k);
    const aligned = this.activeSegments.has(k);

    if (existing) {
      if (existing.level >= 3 && existing.integrity >= 96) {
        return false;
      }
      const cost = this.currentReinforceCost;
      if (this.calcium < cost) {
        this.emit('warning', 'no-calcium');
        this.showAlert('LOW CALCIUM — DISSOLVE IDLE STRUTS OR TRIGGER WORKOUT', 'drought', 2.4);
        return false;
      }
      this.calcium -= cost;
      existing.level = Math.min(3, existing.level + 1);
      existing.integrity = 100;
      existing.aligned = aligned;
      existing.flashTimer = 0.55;
      this.strutsBuilt++;
      this.score += aligned ? 45 : 20;
      this.density = Math.min(100, this.density + (aligned ? 1.8 : 0.6));
      this.emit('strut-built', {
        a: existing.a,
        b: existing.b,
        level: existing.level,
        aligned,
        cost,
      });
      return true;
    }

    const cost = this.currentStrutCost;
    if (this.calcium < cost) {
      this.emit('warning', 'no-calcium');
      this.showAlert('LOW CALCIUM — USE OSTEOCLAST SWEEP TO RECLAIM Ca', 'drought', 2.4);
      return false;
    }

    this.calcium -= cost;
    const nA = Math.min(a, b);
    const nB = Math.max(a, b);
    this.struts.set(k, {
      key: k,
      a: nA,
      b: nB,
      level: 1,
      integrity: 100,
      stress: 0,
      aligned,
      flashTimer: 0.65,
    });
    this.strutsBuilt++;
    this.score += aligned ? 50 : 20;
    this.density = Math.min(100, this.density + (aligned ? 2.2 : 0.8));
    this.emit('strut-built', { a: nA, b: nB, level: 1, aligned, cost });
    return true;
  }

  dissolveStrut(a: number, b: number): boolean {
    if (this.screen !== 'playing') return false;
    const k = edgeKey(a, b);
    const existing = this.struts.get(k);
    if (!existing) return false;

    this.struts.delete(k);
    const invested = ECONOMY.baseStrutCost + (existing.level - 1) * ECONOMY.baseReinforceCost;
    const reclaimed = Math.max(6, Math.round(invested * ECONOMY.reclaimRatio));
    this.calcium = Math.min(ECONOMY.maxCalcium, this.calcium + reclaimed);
    this.strutsDissolved++;
    if (!existing.aligned) {
      this.score += 18;
    }
    this.emit('strut-dissolved', { a: existing.a, b: existing.b, reclaimed });
    return true;
  }

  getSupportedRatio(): number {
    if (this.activeSegments.size === 0) return 1;
    let total = 0;
    for (const seg of this.activeSegments.values()) {
      total += seg.supportRatio;
    }
    return total / this.activeSegments.size;
  }

  triggerPrimaryWorkout(): boolean {
    if (this.screen !== 'playing' || this.cdPrimary > 0) return false;
    const cycle = this.currentCycle;
    const supported = this.getSupportedRatio();
    const isSpace = cycle.environment === 'space';

    this.cdPrimary = isSpace ? ECONOMY.primaryCooldownSpace : ECONOMY.primaryCooldownEarth;

    // Wolff's law: mechanical loading on supported vectors rewards Calcium & Density
    const bonusCa = Math.round((isSpace ? 10 : 12) + supported * 12);
    const bonusDensity = Number((1.5 + supported * 3.8).toFixed(1));
    this.calcium = Math.min(ECONOMY.maxCalcium, this.calcium + bonusCa);
    this.vitD = Math.min(ECONOMY.maxVitD, this.vitD + (isSpace ? 4 : 7));
    this.density = Math.min(100, this.density + bonusDensity);
    this.score += Math.round(25 + supported * 40);

    if (isSpace) {
      this.resistStabilizeRemaining = ECONOMY.resistStabilizeSec;
      this.showAlert(`RESISTANCE HARNESS ACTIVE • 0G DECAY HALTED (+${bonusCa} Ca)`, 'info', 2.6);
    } else {
      this.showAlert(`WALK LOAD PULSE • WOLFF'S LAW (+${bonusCa} Ca, +${bonusDensity.toFixed(1)}% DENSITY)`, 'info', 2.4);
    }

    // Heal aligned struts slightly
    for (const strut of this.struts.values()) {
      if (strut.aligned) {
        strut.integrity = Math.min(100, strut.integrity + 12);
        strut.flashTimer = 0.45;
      }
    }

    this.emit('workout-pulse', {
      kind: 'primary',
      environment: cycle.environment,
      bonusCalcium: bonusCa,
      bonusDensity,
      supportedPct: Math.round(supported * 100),
    });
    return true;
  }

  triggerSecondaryWorkout(): boolean {
    if (this.screen !== 'playing' || this.cdSecondary > 0) return false;
    if (this.vitD < ECONOMY.secondaryCostVitD) {
      this.emit('warning', 'no-vitd');
      this.showAlert('NEED 6 VITAMIN-D FOR IMPACT PULSE', 'drought', 2.2);
      return false;
    }

    const cycle = this.currentCycle;
    const supported = this.getSupportedRatio();
    const isSpace = cycle.environment === 'space';

    this.vitD -= ECONOMY.secondaryCostVitD;
    this.cdSecondary = ECONOMY.secondaryCooldown;

    const bonusCa = Math.round(14 + supported * 18);
    const bonusDensity = supported >= 0.45 ? 3.2 + supported * 4.5 : -1.5;
    this.calcium = Math.min(ECONOMY.maxCalcium, this.calcium + bonusCa);
    this.density = Math.max(0, Math.min(100, this.density + bonusDensity));
    this.score += Math.round(40 + supported * 75);

    if (isSpace) {
      this.resistStabilizeRemaining = Math.max(this.resistStabilizeRemaining, 5.5);
      this.showAlert(`CENTRIFUGE SPIN • ARTIFICIAL 1G (+${bonusCa} Ca)`, 'info', 2.8);
    } else if (supported >= 0.45) {
      this.showAlert(`PLYOMETRIC IMPACT • STRONG TRUSS (+${bonusCa} Ca, +${bonusDensity.toFixed(1)}%)`, 'info', 2.8);
    } else {
      this.showAlert('UNDER-SUPPORTED IMPACT — REINFORCE AMBER VECTORS!', 'drought', 2.8);
    }

    for (const strut of this.struts.values()) {
      if (strut.aligned) {
        strut.integrity = Math.min(100, strut.integrity + 18);
        strut.flashTimer = 0.55;
      }
    }

    this.emit('workout-pulse', {
      kind: 'secondary',
      environment: cycle.environment,
      bonusCalcium: bonusCa,
      bonusDensity,
      supportedPct: Math.round(supported * 100),
    });
    return true;
  }

  triggerVitDBoost(): boolean {
    if (this.screen !== 'playing' || this.cdVitD > 0) return false;
    if (this.vitD < ECONOMY.vitDBoostCost) {
      this.emit('warning', 'no-vitd');
      this.showAlert('NEED 15 VITAMIN-D FOR MINERALIZATION SURGE', 'drought', 2.2);
      return false;
    }
    this.vitD -= ECONOMY.vitDBoostCost;
    this.cdVitD = ECONOMY.vitDCooldown;
    this.vitDBoostRemaining = ECONOMY.vitDBoostDuration;
    this.density = Math.min(100, this.density + 3.0);
    this.score += 35;

    this.showAlert('VITAMIN-D SURGE • -25% CALCIUM COST & AUTO-REPAIR (10s)', 'info', 3.0);
    this.emit('workout-pulse', {
      kind: 'vitd',
      environment: this.currentCycle.environment,
      bonusCalcium: 0,
      bonusDensity: 3.0,
      supportedPct: Math.round(this.getSupportedRatio() * 100),
    });
    return true;
  }

  interceptMeteorite(id: number): boolean {
    if (this.screen !== 'playing') return false;
    const idx = this.meteorites.findIndex((m) => m.id === id);
    if (idx === -1) return false;
    const m = this.meteorites[idx];
    this.meteorites.splice(idx, 1);

    this.calcium = Math.min(ECONOMY.maxCalcium, this.calcium + m.calciumReward);
    this.vitD = Math.min(ECONOMY.maxVitD, this.vitD + m.vitDReward);
    this.density = Math.min(100, this.density + 1.6);
    this.meteorsIntercepted++;
    this.score += 65;

    this.emit('meteor-intercepted', {
      id: m.id,
      nx: m.nx,
      ny: m.ny,
      calcium: m.calciumReward,
      vitD: m.vitDReward,
    });
    return true;
  }

  private spawnMeteorite(): void {
    const fromLeft = this.rand() < 0.5;
    const nx = fromLeft ? -0.05 : 1.05;
    const ny = 0.14 + this.rand() * 0.72;
    const speed = 0.085 + this.rand() * 0.045;
    const vx = fromLeft ? speed : -speed;
    const vy = (this.rand() - 0.5) * 0.028;

    this.meteorites.push({
      id: this.nextMeteorId++,
      nx,
      ny,
      vx,
      vy,
      calciumReward: 18,
      vitDReward: 14,
      life: 0,
      maxLife: 13.5,
      rotSpeed: (this.rand() < 0.5 ? -1 : 1) * (0.4 + this.rand() * 0.5),
    });
  }

  step(dt: number): void {
    const clampedDt = Math.min(Math.max(dt, 0), 0.1);
    this.elapsedTotal += clampedDt;

    if (this.paused) return;

    // Gentle live preview animation on Title screen
    if (this.screen !== 'playing') {
      for (const strut of this.struts.values()) {
        strut.aligned = this.activeSegments.has(strut.key);
        strut.stress = strut.aligned ? 0.25 + 0.15 * Math.sin(this.elapsedTotal * 2.5) : 0.08;
      }
      for (const seg of this.activeSegments.values()) {
        const st = this.struts.get(seg.key);
        seg.supportRatio = st ? 0.85 : 0.0;
      }
      return;
    }

    const cycle = this.currentCycle;
    this.cycleElapsed += clampedDt;

    // Cooldowns & buffs
    this.cdPrimary = Math.max(0, this.cdPrimary - clampedDt);
    this.cdSecondary = Math.max(0, this.cdSecondary - clampedDt);
    this.cdVitD = Math.max(0, this.cdVitD - clampedDt);
    this.vitDBoostRemaining = Math.max(0, this.vitDBoostRemaining - clampedDt);
    this.resistStabilizeRemaining = Math.max(0, this.resistStabilizeRemaining - clampedDt);

    if (this.alertTimer > 0) {
      this.alertTimer -= clampedDt;
      if (this.alertTimer <= 0 && !this.droughtActive) {
        this.alertText = '';
      }
    }

    // Acute Nutrient Drought check
    const shouldDrought =
      cycle.droughtStartSec !== null &&
      this.cycleElapsed >= cycle.droughtStartSec &&
      this.cycleElapsed < cycle.droughtStartSec + cycle.droughtDurationSec;
    if (shouldDrought !== this.droughtActive) {
      this.droughtActive = shouldDrought;
      this.emit('drought-changed', this.droughtActive);
      if (this.droughtActive) {
        this.emit('warning', 'drought');
        this.showAlert('ACUTE NUTRIENT DROUGHT — RECYCLE IDLE STRUTS WITH OSTEOCLASTS!', 'drought', 5.0);
      } else {
        this.showAlert('NUTRIENT SUPPLY RESTORED', 'info', 2.4);
      }
    }

    // Passive resource trickle (paused during acute drought)
    if (!this.droughtActive) {
      this.calcium = Math.min(ECONOMY.maxCalcium, this.calcium + cycle.calciumTrickle * clampedDt);
      this.vitD = Math.min(ECONOMY.maxVitD, this.vitD + cycle.vitDTrickle * clampedDt);
    }

    // Evaluate Force-Vector segment support & stress
    let unsupportedLoad = 0;
    let supportedLoad = 0;
    let totalWeight = 0;

    for (const seg of this.activeSegments.values()) {
      totalWeight += seg.loadWeight;
      const strut = this.struts.get(seg.key);
      if (!strut) {
        seg.supportRatio = 0;
        unsupportedLoad += seg.loadWeight;
      } else {
        // Aligned struts get +50% effective load capacity!
        const levelMult = 1 + (strut.level - 1) * 0.45;
        const capacity = (strut.integrity / 100) * levelMult * 1.5;
        seg.supportRatio = Math.min(1, capacity / seg.loadWeight);
        supportedLoad += seg.loadWeight * seg.supportRatio;
        unsupportedLoad += seg.loadWeight * (1 - seg.supportRatio);

        // Stress & erosion on aligned struts
        strut.aligned = true;
        strut.stress = Math.max(0.1, Math.min(1, seg.loadWeight / Math.max(0.4, capacity)));
        const microgravityErosion =
          cycle.environment === 'space' && this.resistStabilizeRemaining <= 0 ? 1.8 : 0.35;
        const repair = this.vitDBoostRemaining > 0 ? 4.5 : 0;
        strut.integrity = Math.max(
          15,
          Math.min(100, strut.integrity + (repair - microgravityErosion * strut.stress) * clampedDt)
        );
      }
    }

    // Idle / misaligned struts slowly atrophy (especially in 0G)
    let idleCount = 0;
    for (const strut of this.struts.values()) {
      if (strut.flashTimer > 0) strut.flashTimer = Math.max(0, strut.flashTimer - clampedDt);
      if (!this.activeSegments.has(strut.key)) {
        strut.aligned = false;
        strut.stress = 0.05;
        idleCount++;
        const atrophyRate = cycle.environment === 'space' ? 3.2 : 1.1;
        strut.integrity = Math.max(12, strut.integrity - atrophyRate * clampedDt);
      }
    }

    // Bone Density dynamics
    const coverage = totalWeight > 0 ? supportedLoad / totalWeight : 1;
    const gapPenalty = totalWeight > 0 ? (unsupportedLoad / totalWeight) * 2.45 : 0;
    const envDecay =
      cycle.environment === 'space' && this.resistStabilizeRemaining > 0
        ? cycle.baseDensityDecay * 0.15
        : cycle.baseDensityDecay;
    const vitDSupport = this.vitDBoostRemaining > 0 ? 1.25 : 0;
    const alignmentGain = coverage * (cycle.environment === 'space' ? 1.35 : 1.75);
    const clutterDrag = Math.max(0, idleCount - 5) * 0.12;

    const densityDelta = (alignmentGain + vitDSupport - envDecay - gapPenalty - clutterDrag) * clampedDt;
    this.density = Math.max(0, Math.min(100, this.density + densityDelta));
    if (this.density > this.peakDensity) this.peakDensity = this.density;

    // Score ticks up steadily when maintaining healthy bone density
    if (this.density >= 50) {
      this.score += Math.round((coverage * 12 + (this.density / 100) * 6) * clampedDt * 2);
    }

    // Low-density telemetry warning
    if (this.density < 42) {
      this.lowDensityWarnTimer -= clampedDt;
      if (this.lowDensityWarnTimer <= 0) {
        this.lowDensityWarnTimer = 3.2;
        this.emit('warning', 'low-density');
        if (!this.droughtActive) {
          this.showAlert('WARNING: CRITICAL BONE DENSITY — REINFORCE NOW!', 'crit', 2.4);
        }
      }
    }

    // Orbital Micrometeorite spawning & drift
    if (cycle.meteorIntervalSec > 0) {
      this.meteorSpawnTimer -= clampedDt;
      if (this.meteorSpawnTimer <= 0 && this.meteorites.length < 3) {
        this.spawnMeteorite();
        this.meteorSpawnTimer = cycle.meteorIntervalSec * (0.8 + this.rand() * 0.4);
      }
    }

    for (let i = this.meteorites.length - 1; i >= 0; i--) {
      const m = this.meteorites[i];
      m.life += clampedDt;
      m.nx += m.vx * clampedDt;
      m.ny += m.vy * clampedDt;
      if (m.ny < 0.12 || m.ny > 0.88) m.vy *= -1;
      if (m.life >= m.maxLife || m.nx < -0.12 || m.nx > 1.12) {
        this.meteorites.splice(i, 1);
      }
    }

    // Fracture check
    if (this.density < ECONOMY.criticalDensity) {
      this.screen = 'gameover';
      if (this.score > this.highScore) this.highScore = Math.floor(this.score);
      this.emit('screen-changed', 'gameover');
      return;
    }

    // Cycle progression check
    if (this.cycleElapsed >= cycle.durationSec) {
      this.cycleElapsed = 0;
      this.droughtActive = false;
      this.score += Math.round(180 + this.density * 2.5);

      if (this.cycleIndex + 1 >= CYCLES.length) {
        this.screen = 'victory';
        if (this.score > this.highScore) this.highScore = Math.floor(this.score);
        this.emit('screen-changed', 'victory');
        return;
      }

      this.cycleIndex++;
      const next = this.currentCycle;
      this.meteorites = [];
      this.meteorSpawnTimer = next.meteorIntervalSec > 0 ? 1.6 : 0;
      this.calcium = Math.min(ECONOMY.maxCalcium, this.calcium + 16);
      this.vitD = Math.min(ECONOMY.maxVitD, this.vitD + 10);
      this.rebuildActiveSegments();
      this.emit('cycle-changed', next);

      if (next.environment === 'space') {
        this.showAlert(
          `CYCLE ${next.index + 1} • ORBITAL 0G — TAP MICROMETEORITES & USE HARNESS!`,
          'drought',
          5.0
        );
      } else {
        this.showAlert(
          `CYCLE ${next.index + 1} • ${next.title.toUpperCase()} — FORCE VECTORS SHIFTED!`,
          'info',
          4.5
        );
      }
    }
  }

  getHudSnapshot(): HudSnapshot {
    const cycle = this.currentCycle;
    const primaryMax =
      cycle.environment === 'space'
        ? ECONOMY.primaryCooldownSpace
        : ECONOMY.primaryCooldownEarth;

    return {
      screen: this.screen,
      density: Math.round(this.density),
      peakDensity: Math.round(this.peakDensity),
      calcium: Math.floor(this.calcium),
      vitD: Math.floor(this.vitD),
      score: Math.floor(this.score),
      highScore: Math.floor(this.highScore),
      cycleIndex: this.cycleIndex,
      totalCycles: CYCLES.length,
      cycleTitle: cycle.title,
      cycleProgress: Math.min(1, this.cycleElapsed / cycle.durationSec),
      environment: cycle.environment,
      gravityLabel: cycle.gravityLabel,
      tool: this.tool,
      droughtActive: this.droughtActive,
      vitDBoostRemaining: this.vitDBoostRemaining,
      resistStabilizeRemaining: this.resistStabilizeRemaining,
      strutCost: this.currentStrutCost,
      reinforceCost: this.currentReinforceCost,
      cooldowns: {
        primary: this.cdPrimary,
        primaryMax,
        secondary: this.cdSecondary,
        secondaryMax: ECONOMY.secondaryCooldown,
        vitd: this.cdVitD,
        vitdMax: ECONOMY.vitDCooldown,
      },
      alertText: this.alertText,
      alertKind: this.alertKind,
      strutsBuilt: this.strutsBuilt,
      strutsDissolved: this.strutsDissolved,
      meteorsIntercepted: this.meteorsIntercepted,
    };
  }
}
