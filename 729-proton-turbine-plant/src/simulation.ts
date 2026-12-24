import { computeEfficiencyGrade, getShiftConfig } from './shifts';
import type { GameScreen, PlantEvent, PlantSnapshot, RadicalSpark, TurbineState } from './types';

export const LOGICAL_W = 1280;
export const LOGICAL_H = 720;

export const NODE_POS = {
  glucose: { x: 160, y: 255 },
  oxygen: { x: 160, y: 495 },
  etcHub: { x: 350, y: 375 },
  turbines: [
    { x: 635, y: 195, label: 'TURBINE A', hotkey: 'Q' },
    { x: 635, y: 375, label: 'TURBINE B', hotkey: 'W' },
    { x: 635, y: 555, label: 'TURBINE C', hotkey: 'E' },
  ],
  steamValve: { x: 885, y: 195 },
  coolantPump: { x: 885, y: 555 },
  antioxidant: { x: 365, y: 575 },
  outputBus: { x: 895, y: 375 },
  storageCell: { x: 1095, y: 335 },
  divertSwitch: { x: 1095, y: 495 },
} as const;

const SPARK_SPOTS = [
  { x: 485, y: 220 },
  { x: 485, y: 520 },
  { x: 765, y: 270 },
  { x: 765, y: 480 },
  { x: 465, y: 375 },
  { x: 775, y: 375 },
];

function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

export class PlantSimulation {
  screen: GameScreen = 'title';
  score = 0;
  bestScore = 0;
  shift = 1;
  shiftElapsed = 0;

  integrity = 100;
  pressure = 22;
  temperature = 26;
  glucose = 62;
  oxygen = 62;
  protonGradient = 56;
  storageAtp = 35;
  divertStorage = false;

  atpOutput = 28;
  demand = 24;
  efficiency = 92;

  burstTimer = 0;
  coolantTimer = 0;
  steamCooldown = 0;
  coolantCooldown = 0;
  antioxidantCooldown = 0;

  spikeCountdown = 11;
  spikeWarningTimer = 0;
  spikeActiveTimer = 0;
  hazardTimer = 7.5;
  simTime = 0;

  gameoverReason = '';
  alertText = '';
  alertKind: 'none' | 'danger' | 'spike' | 'info' = 'none';
  alertHoldTimer = 0;

  turbines: TurbineState[] = [];
  sparks: RadicalSpark[] = [];
  events: PlantEvent[] = [];

  // Rolling oscilloscope history (60 samples)
  demandHistory: number[] = [];
  atpHistory: number[] = [];
  private historyAccum = 0;
  private nextSparkId = 1;
  private rngState = 1337;

  constructor(bestScore = 0) {
    this.bestScore = bestScore;
    this.resetRun('title');
  }

  private rand(): number {
    // Deterministic Lehmer PRNG for reproducible playtest simulations
    this.rngState = (this.rngState * 48271) % 2147483647;
    return (this.rngState - 1) / 2147483646;
  }

  resetRun(targetScreen: GameScreen = 'playing'): void {
    this.screen = targetScreen;
    this.score = 0;
    this.shift = 1;
    this.shiftElapsed = 0;
    this.integrity = 100;
    this.pressure = 22;
    this.temperature = 26;
    this.glucose = 65;
    this.oxygen = 65;
    this.protonGradient = 58;
    this.storageAtp = 40;
    this.divertStorage = false;
    this.atpOutput = 28;
    this.demand = 24;
    this.efficiency = 92;
    this.burstTimer = 0;
    this.coolantTimer = 0;
    this.steamCooldown = 0;
    this.coolantCooldown = 0;
    this.antioxidantCooldown = 0;
    this.spikeCountdown = 11;
    this.spikeWarningTimer = 0;
    this.spikeActiveTimer = 0;
    this.hazardTimer = 8;
    this.simTime = 0;
    this.gameoverReason = '';
    this.alertText = '';
    this.alertKind = 'none';
    this.alertHoldTimer = 0;
    this.sparks = [];
    this.events = [];
    this.nextSparkId = 1;
    this.rngState = 1337;

    this.turbines = NODE_POS.turbines.map((t, i) => ({
      id: i,
      label: t.label,
      hotkey: t.hotkey,
      enabled: true,
      rpm: 0.48,
      angle: i * 1.1,
      overdriveTimer: 0,
      atpOutput: 9,
      nx: t.x,
      ny: t.y,
    }));

    this.demandHistory = new Array(64).fill(24);
    this.atpHistory = new Array(64).fill(28);
    this.historyAccum = 0;
  }

  drainEvents(): PlantEvent[] {
    if (this.events.length === 0) return [];
    const out = this.events;
    this.events = [];
    return out;
  }

  private emit(ev: PlantEvent): void {
    this.events.push(ev);
  }

  private setBanner(text: string, kind: 'danger' | 'spike' | 'info', duration = 2.4): void {
    this.alertText = text;
    this.alertKind = kind;
    this.alertHoldTimer = duration;
  }

  // --- Player Interactive Actions ---

  feedGlucose(): boolean {
    if (this.screen !== 'playing') return false;
    this.glucose = clamp(this.glucose + 26, 0, 100);
    this.emit({
      type: 'fuel_glucose',
      nx: NODE_POS.glucose.x,
      ny: NODE_POS.glucose.y,
      text: '+GLUCOSE',
      color: '#ffbe2e',
    });
    return true;
  }

  feedOxygen(): boolean {
    if (this.screen !== 'playing') return false;
    this.oxygen = clamp(this.oxygen + 26, 0, 100);
    this.emit({
      type: 'fuel_oxygen',
      nx: NODE_POS.oxygen.x,
      ny: NODE_POS.oxygen.y,
      text: '+OXYGEN',
      color: '#2ce6ff',
    });
    return true;
  }

  boostTurbine(index: number): boolean {
    if (this.screen !== 'playing') return false;
    const t = this.turbines[index];
    if (!t) return false;
    if (!t.enabled) {
      t.enabled = true;
    }
    t.overdriveTimer = 4.6;
    this.pressure = clamp(this.pressure + 4.5, 0, 100);
    this.temperature = clamp(this.temperature + 3.5, 0, 100);
    this.emit({
      type: 'turbine_boost',
      nx: t.nx,
      ny: t.ny,
      text: 'OVERDRIVE!',
      color: '#ff7a18',
    });
    return true;
  }

  toggleTurbine(index: number): boolean {
    if (this.screen !== 'playing') return false;
    const t = this.turbines[index];
    if (!t) return false;
    t.enabled = !t.enabled;
    this.emit({
      type: 'turbine_toggle',
      nx: t.nx,
      ny: t.ny,
      text: t.enabled ? 'GATE OPEN' : 'GATE SHUT',
      color: t.enabled ? '#3ef2a8' : '#a9a4d4',
    });
    return true;
  }

  toggleDivertStorage(): boolean {
    if (this.screen !== 'playing') return false;
    this.divertStorage = !this.divertStorage;
    this.emit({
      type: 'turbine_toggle',
      nx: NODE_POS.divertSwitch.x,
      ny: NODE_POS.divertSwitch.y,
      text: this.divertStorage ? 'STORING ATP' : 'DIRECT BUS',
      color: '#2ce6ff',
    });
    return true;
  }

  triggerStorageBurst(): boolean {
    if (this.screen !== 'playing') return false;
    if (this.storageAtp < 18) {
      this.setBanner('LOW STORAGE CHARGE (NEED 18%)', 'info', 1.5);
      return false;
    }
    const spent = Math.min(this.storageAtp, 55);
    this.storageAtp = clamp(this.storageAtp - spent, 0, 100);
    this.burstTimer = Math.max(this.burstTimer, 2.4 + (spent / 55) * 1.4);
    this.emit({
      type: 'storage_burst',
      nx: NODE_POS.storageCell.x,
      ny: NODE_POS.storageCell.y,
      text: 'ATP BURST!',
      color: '#ffbe2e',
    });
    return true;
  }

  releaseSteamValve(): boolean {
    if (this.screen !== 'playing') return false;
    if (this.steamCooldown > 0) return false;
    const before = this.pressure;
    this.pressure = clamp(this.pressure - 38, 8, 100);
    this.steamCooldown = 1.6;
    if (before > 72) {
      this.score += 35;
    }
    this.emit({
      type: 'steam_vent',
      nx: NODE_POS.steamValve.x,
      ny: NODE_POS.steamValve.y,
      text: 'STEAM VENTED',
      color: '#e6f7ff',
    });
    return true;
  }

  cycleCoolant(): boolean {
    if (this.screen !== 'playing') return false;
    if (this.coolantCooldown > 0) return false;
    const before = this.temperature;
    this.coolantTimer = 3.2;
    this.coolantCooldown = 2.4;
    this.temperature = clamp(this.temperature - 16, 14, 100);
    if (before > 72) {
      this.score += 35;
    }
    this.emit({
      type: 'coolant_cycle',
      nx: NODE_POS.coolantPump.x,
      ny: NODE_POS.coolantPump.y,
      text: 'COOLANT FLOW',
      color: '#2ce6ff',
    });
    return true;
  }

  deployAntioxidant(specificSparkId?: number): boolean {
    if (this.screen !== 'playing') return false;
    if (specificSparkId !== undefined) {
      const idx = this.sparks.findIndex((s) => s.id === specificSparkId);
      if (idx >= 0) {
        const sp = this.sparks[idx];
        this.sparks.splice(idx, 1);
        this.score += 45;
        this.emit({
          type: 'antioxidant_quench',
          nx: sp.nx,
          ny: sp.ny,
          text: 'QUENCHED!',
          color: '#3ef2a8',
        });
        return true;
      }
      return false;
    }

    if (this.antioxidantCooldown > 0) return false;
    const count = this.sparks.length;
    this.sparks = [];
    this.antioxidantCooldown = 2.0;
    if (count > 0) {
      this.score += count * 45;
    }
    this.emit({
      type: 'antioxidant_quench',
      nx: NODE_POS.antioxidant.x,
      ny: NODE_POS.antioxidant.y,
      text: count > 0 ? `QUENCHED x${count}` : 'ANTIOXIDANT PULSE',
      color: '#3ef2a8',
    });
    return true;
  }

  private spawnSpark(): void {
    if (this.sparks.length >= 4) return;
    const occupied = new Set(this.sparks.map((s) => `${s.nx},${s.ny}`));
    const free = SPARK_SPOTS.filter((p) => !occupied.has(`${p.x},${p.y}`));
    const spot =
      free.length > 0
        ? free[Math.floor(this.rand() * free.length)]
        : SPARK_SPOTS[Math.floor(this.rand() * SPARK_SPOTS.length)];
    this.sparks.push({
      id: this.nextSparkId++,
      nx: spot.x,
      ny: spot.y,
      age: 0,
      intensity: 1,
    });
    this.emit({
      type: 'spark_spawn',
      nx: spot.x,
      ny: spot.y,
      text: 'ROS SPARK!',
      color: '#ff3366',
    });
  }

  // --- Deterministic Step ---

  step(dt: number): void {
    if (dt <= 0) return;
    const clampedDt = Math.min(dt, 0.1);
    this.simTime += clampedDt;

    // Idle animation on Title screen so the live mitochondrion looks alive
    if (this.screen === 'title') {
      for (const t of this.turbines) {
        t.rpm = 0.45 + 0.08 * Math.sin(this.simTime * 1.4 + t.id);
        t.angle += t.rpm * 5.2 * clampedDt;
      }
      return;
    }

    if (this.screen !== 'playing') return;

    const cfg = getShiftConfig(this.shift);

    // Cooldowns & timers
    this.steamCooldown = Math.max(0, this.steamCooldown - clampedDt);
    this.coolantCooldown = Math.max(0, this.coolantCooldown - clampedDt);
    this.antioxidantCooldown = Math.max(0, this.antioxidantCooldown - clampedDt);
    this.burstTimer = Math.max(0, this.burstTimer - clampedDt);
    this.coolantTimer = Math.max(0, this.coolantTimer - clampedDt);
    if (this.alertHoldTimer > 0) {
      this.alertHoldTimer = Math.max(0, this.alertHoldTimer - clampedDt);
    }

    // 1. Electron Transport Chain: combine Glucose + Oxygen -> Proton Gradient
    const fuelPair = Math.min(this.glucose, this.oxygen);
    const etcRate = fuelPair > 4 ? 10.5 + (fuelPair / 100) * 18.5 : fuelPair * 2.2;
    const fuelBurn = (etcRate * 0.42) * clampedDt;
    this.glucose = clamp(this.glucose - fuelBurn, 0, 100);
    this.oxygen = clamp(this.oxygen - fuelBurn * 0.96, 0, 100);

    // Passive gentle decay if idle
    this.glucose = clamp(this.glucose - 0.6 * clampedDt, 0, 100);
    this.oxygen = clamp(this.oxygen - 0.6 * clampedDt, 0, 100);

    // Pump protons across inner membrane
    const protonPumped = etcRate * 1.12 * clampedDt;
    this.protonGradient = clamp(this.protonGradient + protonPumped, 0, 100);

    // 2. ATP-Synthase Turbines consume Proton Gradient to spin and generate ATP
    let totalTurbineAtp = 0;
    let totalProtonDrain = 0;
    let overdrivenCount = 0;

    for (const t of this.turbines) {
      if (t.overdriveTimer > 0) {
        t.overdriveTimer = Math.max(0, t.overdriveTimer - clampedDt);
        overdrivenCount++;
      }
      if (!t.enabled) {
        t.rpm = Math.max(0, t.rpm - 1.8 * clampedDt);
        t.atpOutput = 0;
        t.angle += t.rpm * 7.5 * clampedDt;
        continue;
      }

      const boostMult = t.overdriveTimer > 0 ? 1.68 : 1.0;
      const targetRpm = clamp((this.protonGradient / 82) * boostMult, 0.04, 1.35);
      t.rpm += (targetRpm - t.rpm) * Math.min(1, 5.5 * clampedDt);
      t.angle += t.rpm * 7.6 * clampedDt;

      const atp = t.rpm * 19.5;
      t.atpOutput = atp;
      totalTurbineAtp += atp;
      totalProtonDrain += t.rpm * 5.8 * clampedDt;
    }

    this.protonGradient = clamp(this.protonGradient - totalProtonDrain, 0, 100);

    // 3. Muscle Energy Demand Wave & Telegraphed Spikes
    this.spikeCountdown -= clampedDt;
    if (this.spikeCountdown <= 2.6 && this.spikeWarningTimer <= 0 && this.spikeActiveTimer <= 0) {
      this.spikeWarningTimer = 2.6;
      this.emit({ type: 'muscle_spike_warn' });
      this.setBanner('INCOMING MUSCLE ENERGY SPIKE!', 'spike', 2.5);
    }
    if (this.spikeWarningTimer > 0) {
      this.spikeWarningTimer = Math.max(0, this.spikeWarningTimer - clampedDt);
    }
    if (this.spikeCountdown <= 0) {
      this.spikeActiveTimer = 5.0;
      this.spikeCountdown = cfg.spikeInterval;
      this.emit({ type: 'muscle_spike_hit' });
      this.setBanner('MUSCLE SPIKE ACTIVE — SURGE ATP!', 'spike', 2.6);
    }
    if (this.spikeActiveTimer > 0) {
      this.spikeActiveTimer = Math.max(0, this.spikeActiveTimer - clampedDt);
    }

    const waveRipple = Math.sin(this.simTime * 1.15) * 4.5 + Math.cos(this.simTime * 0.45) * 3.0;
    const spikePulse =
      this.spikeActiveTimer > 0
        ? cfg.spikeHeight * Math.sin(clamp((5.0 - this.spikeActiveTimer) / 5.0, 0, 1) * Math.PI)
        : 0;
    this.demand = Math.max(12, cfg.baseDemand + waveRipple + spikePulse);

    // 4. Storage Cell Charging & Instant Burst Discharge
    const burstBonus = this.burstTimer > 0 ? 52 : 0;
    let busAtp = totalTurbineAtp;

    if (this.divertStorage && this.burstTimer <= 0) {
      const diverted = busAtp * 0.38;
      busAtp -= diverted;
      this.storageAtp = clamp(this.storageAtp + diverted * 0.52 * clampedDt, 0, 100);
    }

    // Automatic surplus capture when output exceeds demand
    const rawTotal = busAtp + burstBonus;
    if (rawTotal > this.demand + 4 && this.burstTimer <= 0) {
      const surplus = rawTotal - this.demand;
      this.storageAtp = clamp(this.storageAtp + surplus * 0.35 * clampedDt, 0, 100);
    }
    this.atpOutput = rawTotal;

    // 5. Pressure, Temperature & Free-Radical Hazards
    const pressureGain =
      (this.protonGradient > 68 ? (this.protonGradient - 68) * 0.24 : 0) +
      overdrivenCount * 3.8 +
      (etcRate > 20 ? 1.8 : 0);
    const pressureDecay = 3.2;
    this.pressure = clamp(this.pressure + (pressureGain - pressureDecay) * clampedDt, 8, 100);

    const tempGain = (etcRate * 0.14) + overdrivenCount * 3.6 + this.sparks.length * 1.4;
    const tempCooling = this.coolantTimer > 0 ? 17.5 : 3.4;
    this.temperature = clamp(this.temperature + (tempGain - tempCooling) * clampedDt, 14, 100);

    // Scheduled hazard events (pressure spikes, heat surges, free-radical sparks)
    this.hazardTimer -= clampedDt * cfg.hazardRate;
    if (this.hazardTimer <= 0) {
      this.hazardTimer = 6.8 + this.rand() * 3.6;
      const roll = this.rand();
      if (roll < cfg.pressureSpikeChance) {
        this.pressure = clamp(this.pressure + 26, 0, 100);
        this.emit({ type: 'pressure_spike', nx: NODE_POS.steamValve.x, ny: NODE_POS.steamValve.y });
        this.setBanner('PRESSURE SPIKE — VENT STEAM VALVE!', 'danger', 2.8);
      } else if (roll < cfg.pressureSpikeChance + cfg.heatSurgeChance) {
        this.temperature = clamp(this.temperature + 26, 0, 100);
        this.emit({ type: 'heat_surge', nx: NODE_POS.coolantPump.x, ny: NODE_POS.coolantPump.y });
        this.setBanner('HEAT SURGE — CYCLE COOLANT!', 'danger', 2.8);
      } else {
        this.spawnSpark();
        this.setBanner('FREE-RADICAL SPARKS — DEPLOY ANTIOXIDANT!', 'danger', 2.8);
      }
    }

    // Imbalanced glucose (excess electrons without oxygen) or overheating spawns sparks
    const fuelImbalance = this.glucose - this.oxygen;
    if ((fuelImbalance > 32 || this.temperature > 78) && this.sparks.length < 4) {
      if (this.rand() < (0.28 + (this.temperature > 78 ? 0.25 : 0)) * clampedDt) {
        this.spawnSpark();
      }
    }

    // Update existing sparks
    for (const s of this.sparks) {
      s.age += clampedDt;
      s.intensity = 0.85 + 0.25 * Math.sin(s.age * 14);
    }

    // 6. Integrity, Efficiency, Score & Shift Progression
    let damagePerSec = 0;
    let damageCause = '';

    if (this.pressure >= 88) {
      const d = (this.pressure - 84) * 0.42;
      damagePerSec += d;
      damageCause = 'Membrane ruptured under extreme proton pressure.';
    }
    if (this.temperature >= 88) {
      const d = (this.temperature - 84) * 0.42;
      damagePerSec += d;
      damageCause = 'Thermal overload denatured the ATP-synthase membranes.';
    }
    if (this.sparks.length > 0) {
      const d = this.sparks.length * 2.45;
      damagePerSec += d;
      if (!damageCause) damageCause = 'Unquenched free-radical sparks corroded the inner membrane.';
    }

    const ratio = this.atpOutput / Math.max(1, this.demand);
    if (ratio >= 0.88) {
      // Meeting muscle demand!
      const effTarget = clamp(78 + Math.min(22, (ratio - 0.88) * 55) - this.sparks.length * 6, 0, 100);
      this.efficiency += (effTarget - this.efficiency) * Math.min(1, 0.9 * clampedDt);
      const rateScore = (18 + this.shift * 5) * (this.spikeActiveTimer > 0 ? 1.8 : 1.0);
      this.score += rateScore * clampedDt;
      // Slight integrity recovery when stable and safe
      if (damagePerSec === 0 && this.integrity < 100) {
        this.integrity = clamp(this.integrity + 1.2 * clampedDt, 0, 100);
      }
    } else if (ratio < 0.72) {
      // ATP deficit
      this.efficiency = clamp(this.efficiency - 9.5 * clampedDt, 0, 100);
      damagePerSec += (0.72 - ratio) * 7.2;
      if (!damageCause) damageCause = 'Sustained ATP deficit caused cellular energy collapse.';
    } else {
      this.score += (8 + this.shift * 2) * clampedDt;
    }

    if (damagePerSec > 0) {
      this.integrity = clamp(this.integrity - damagePerSec * clampedDt, 0, 100);
    }

    // Dynamic alert banner if nothing urgent is pinned
    if (this.alertHoldTimer <= 0) {
      if (this.pressure >= 78) {
        this.alertText = 'HIGH PRESSURE — RELEASE STEAM VALVE [3]';
        this.alertKind = 'danger';
      } else if (this.temperature >= 78) {
        this.alertText = 'OVERHEATING — CYCLE COOLANT [4]';
        this.alertKind = 'danger';
      } else if (this.sparks.length > 0) {
        this.alertText = `FREE-RADICAL SPARKS (${this.sparks.length}) — ANTIOXIDANT [5]`;
        this.alertKind = 'danger';
      } else if (ratio < 0.75) {
        this.alertText = 'LOW ATP OUTPUT — FEED FUEL [1]/[2] OR BOOST TURBINES';
        this.alertKind = 'spike';
      } else {
        this.alertText = '';
        this.alertKind = 'none';
      }
    }

    // Shift progression
    this.shiftElapsed += clampedDt;
    if (this.shiftElapsed >= cfg.duration) {
      this.shiftElapsed = 0;
      this.shift += 1;
      const shiftBonus = 150 + this.shift * 50;
      this.score += shiftBonus;
      this.integrity = clamp(this.integrity + 12, 0, 100);
      const nextCfg = getShiftConfig(this.shift);
      this.setBanner(`SHIFT ${this.shift}: ${nextCfg.name} (+${shiftBonus} PTS)`, 'info', 3.2);
      this.emit({ type: 'shift_clear', text: `SHIFT ${this.shift}` });
    }

    // Best score tracking
    const roundedScore = Math.floor(this.score);
    if (roundedScore > this.bestScore) {
      this.bestScore = roundedScore;
    }

    // Oscilloscope history sample every 0.12s
    this.historyAccum += clampedDt;
    if (this.historyAccum >= 0.12) {
      this.historyAccum -= 0.12;
      this.demandHistory.push(this.demand);
      this.atpHistory.push(this.atpOutput);
      if (this.demandHistory.length > 64) this.demandHistory.shift();
      if (this.atpHistory.length > 64) this.atpHistory.shift();
    }

    // Check failure state
    if (this.integrity <= 0) {
      this.integrity = 0;
      this.screen = 'gameover';
      this.gameoverReason = damageCause || 'Membrane integrity fell to critical levels.';
      this.emit({ type: 'gameover' });
    }
  }

  getSnapshot(): PlantSnapshot {
    const cfg = getShiftConfig(this.shift);
    const avgRpm =
      this.turbines.reduce((acc, t) => acc + t.rpm, 0) / Math.max(1, this.turbines.length);
    return {
      screen: this.screen,
      score: Math.floor(this.score),
      bestScore: Math.floor(this.bestScore),
      lives: Math.ceil(this.integrity / 34),
      shift: this.shift,
      shiftName: cfg.name,
      shiftProgress: clamp(this.shiftElapsed / cfg.duration, 0, 1),
      efficiency: Math.round(this.efficiency),
      grade: computeEfficiencyGrade(this.efficiency),
      integrity: Math.round(this.integrity),
      pressure: Math.round(this.pressure),
      temperature: Math.round(this.temperature),
      glucose: Math.round(this.glucose),
      oxygen: Math.round(this.oxygen),
      protonGradient: Math.round(this.protonGradient),
      atpOutput: Math.round(this.atpOutput),
      demand: Math.round(this.demand),
      storageAtp: Math.round(this.storageAtp),
      divertStorage: this.divertStorage,
      burstTimer: Number(this.burstTimer.toFixed(2)),
      coolantTimer: Number(this.coolantTimer.toFixed(2)),
      steamCooldown: Number(this.steamCooldown.toFixed(2)),
      coolantCooldown: Number(this.coolantCooldown.toFixed(2)),
      antioxidantCooldown: Number(this.antioxidantCooldown.toFixed(2)),
      spikeWarningTimer: Number(this.spikeWarningTimer.toFixed(2)),
      spikeActiveTimer: Number(this.spikeActiveTimer.toFixed(2)),
      sparksCount: this.sparks.length,
      avgRpm: Number(avgRpm.toFixed(2)),
      alertText: this.alertText,
      alertKind: this.alertKind,
      gameoverReason: this.gameoverReason,
      player: { x: NODE_POS.etcHub.x, y: NODE_POS.etcHub.y },
    };
  }
}
