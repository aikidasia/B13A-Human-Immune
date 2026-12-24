import EventEmitter from 'eventemitter3';
import {
  CORRIDOR_CONFIGS,
  DRIVE_CONFIG,
  HABITAT_CONFIGS,
  RELEASE_CONFIG,
  SIM_CONSTANTS,
} from '../data/ecosystem';
import {
  Corridor,
  DriveType,
  HabitatNode,
  InheritanceWave,
  OutcomeType,
  ReleaseRatio,
  SimAlert,
  SimMetrics,
} from '../types';

export interface EcoSimEvents {
  state: (metrics: SimMetrics) => void;
  generation: (generation: number) => void;
  wave: (wave: InheritanceWave) => void;
  alert: (alert: SimAlert) => void;
  outcome: (outcome: OutcomeType, metrics: SimMetrics) => void;
  deploy: (nodeId: string, driveType: DriveType) => void;
  quarantine: (nodeId: string, active: boolean) => void;
}

export class EcoSimEngine extends EventEmitter<EcoSimEvents> {
  public nodes: HabitatNode[] = [];
  public corridors: Corridor[] = [];
  public waves: InheritanceWave[] = [];
  public generation = 0;
  public credits = SIM_CONSTANTS.INITIAL_CREDITS;
  public stabilityHoldGens = 0;
  public outcome: OutcomeType = 'none';
  public outcomeReason = '';
  public paused = false;
  public speed: 1 | 2 | 4 = 1;
  public selectedNodeId = 'river_valley';
  public driveType: DriveType = 'crispr';
  public releaseRatio: ReleaseRatio = 'medium';

  private genAccumulator = 0;
  private waveIdCounter = 1;
  private alertIdCounter = 1;
  private initialMalariaPrevalence = 0;
  private rngState = 133742;

  constructor() {
    super();
    this.reset();
  }

  public reset(): void {
    this.nodes = HABITAT_CONFIGS.map((cfg) => ({
      ...cfg,
      wild: cfg.initialWild,
      crisprDrive: 0,
      daisyDrive: 0,
      daisyLinks: 0,
      resistant: 0,
      predators: cfg.initialPredators,
      quarantined: false,
      lastDeployPulse: 0,
      lastDeployType: 'crispr',
      selectionPressure: 0,
    }));
    this.corridors = CORRIDOR_CONFIGS.map((c) => ({ ...c }));
    this.waves = [];
    this.generation = 0;
    this.credits = SIM_CONSTANTS.INITIAL_CREDITS;
    this.stabilityHoldGens = 0;
    this.outcome = 'none';
    this.outcomeReason = '';
    this.genAccumulator = 0;
    this.paused = false;
    this.speed = 1;
    this.selectedNodeId = 'river_valley';
    this.rngState = 133742;
    this.initialMalariaPrevalence = this.computeRawMalariaPrevalence();
    this.emit('state', this.getMetrics());
  }

  private nextRandom(): number {
    // Deterministic LCG for reproducible simulations and playtests
    this.rngState = (this.rngState * 1664525 + 1013904223) >>> 0;
    return this.rngState / 4294967296;
  }

  public getNode(id: string): HabitatNode | undefined {
    return this.nodes.find((n) => n.id === id);
  }

  public getSelectedNode(): HabitatNode {
    return this.getNode(this.selectedNodeId) ?? this.nodes[0];
  }

  public selectNode(id: string): void {
    if (this.nodes.some((n) => n.id === id)) {
      this.selectedNodeId = id;
      this.emit('state', this.getMetrics());
    }
  }

  public setDriveType(drive: DriveType): void {
    this.driveType = drive;
    this.emit('state', this.getMetrics());
  }

  public setReleaseRatio(ratio: ReleaseRatio): void {
    this.releaseRatio = ratio;
    this.emit('state', this.getMetrics());
  }

  public setSpeed(speed: 1 | 2 | 4): void {
    this.speed = speed;
    this.emit('state', this.getMetrics());
  }

  public setPaused(paused: boolean): void {
    this.paused = paused;
    this.emit('state', this.getMetrics());
  }

  public togglePause(): boolean {
    this.paused = !this.paused;
    this.emit('state', this.getMetrics());
    return this.paused;
  }

  public deployDrive(
    nodeId = this.selectedNodeId,
    driveType = this.driveType,
    ratio = this.releaseRatio
  ): boolean {
    if (this.outcome !== 'none') return false;
    const node = this.getNode(nodeId);
    if (!node) return false;
    const rel = RELEASE_CONFIG[ratio];
    if (this.credits < rel.cost) {
      this.pushAlert(`Need ${rel.cost} Bio-Credits for ${rel.label} release.`, 'warn');
      return false;
    }

    this.credits -= rel.cost;
    const releaseAmount = node.carryingCapacity * rel.fraction;

    if (driveType === 'crispr') {
      node.crisprDrive = Math.min(node.carryingCapacity * 1.15, node.crisprDrive + releaseAmount);
      // Immediate partial competitive displacement
      node.wild = Math.max(0, node.wild - releaseAmount * 0.22);
      node.selectionPressure += rel.fraction * 0.45;
    } else {
      node.daisyDrive = Math.min(node.carryingCapacity * 1.15, node.daisyDrive + releaseAmount);
      node.daisyLinks = SIM_CONSTANTS.DAISY_MAX_LINKS;
      node.wild = Math.max(0, node.wild - releaseAmount * 0.18);
    }

    node.lastDeployPulse = 1.0;
    node.lastDeployType = driveType;

    const label =
      driveType === 'crispr'
        ? `CRISPR 99% (${rel.label}) deployed at ${node.name}`
        : `Daisy-Chain (${rel.label}, 5G) deployed at ${node.name}`;
    this.pushAlert(label, 'info');
    this.emit('deploy', node.id, driveType);
    this.emit('state', this.getMetrics());
    return true;
  }

  public toggleQuarantine(nodeId = this.selectedNodeId): boolean {
    if (this.outcome !== 'none') return false;
    const node = this.getNode(nodeId);
    if (!node) return false;

    if (!node.quarantined) {
      if (this.credits < SIM_CONSTANTS.QUARANTINE_ACTIVATION_COST) {
        this.pushAlert(
          `Need ${SIM_CONSTANTS.QUARANTINE_ACTIVATION_COST} Bio-Credits to activate Quarantine.`,
          'warn'
        );
        return false;
      }
      this.credits -= SIM_CONSTANTS.QUARANTINE_ACTIVATION_COST;
      node.quarantined = true;
      this.pushAlert(`Quarantine Zone active at ${node.name} (-90% dispersal).`, 'info');
      this.emit('quarantine', node.id, true);
    } else {
      node.quarantined = false;
      this.pushAlert(`Quarantine lifted at ${node.name}.`, 'info');
      this.emit('quarantine', node.id, false);
    }

    this.emit('state', this.getMetrics());
    return true;
  }

  public update(dtSeconds: number, allowAdvance = true): void {
    const dt = Math.max(0, Math.min(dtSeconds, 0.25));

    // Animate visual deploy pulses & traveling inheritance waves even when paused?
    // When paused, freeze waves so inspection is clear; when running, advance smoothly.
    const simDt = !this.paused && allowAdvance && this.outcome === 'none' ? dt * this.speed : 0;

    for (const node of this.nodes) {
      if (node.lastDeployPulse > 0) {
        node.lastDeployPulse = Math.max(0, node.lastDeployPulse - dt * 1.15);
      }
    }

    if (simDt > 0) {
      for (let i = this.waves.length - 1; i >= 0; i--) {
        this.waves[i].progress += this.waves[i].speed * simDt;
        if (this.waves[i].progress >= 1) {
          this.waves.splice(i, 1);
        }
      }

      this.genAccumulator += simDt;
      while (this.genAccumulator >= SIM_CONSTANTS.GENERATION_DURATION_SEC && this.outcome === 'none') {
        this.genAccumulator -= SIM_CONSTANTS.GENERATION_DURATION_SEC;
        this.stepGeneration();
      }
    }
  }

  public stepGeneration(): void {
    if (this.outcome !== 'none') return;
    this.generation += 1;

    // 1. Bio-credit income & quarantine upkeep
    const quarantinedNodes = this.nodes.filter((n) => n.quarantined);
    const totalUpkeep = quarantinedNodes.length * SIM_CONSTANTS.QUARANTINE_UPKEEP_PER_GEN;
    this.credits = Math.min(
      SIM_CONSTANTS.MAX_CREDITS,
      this.credits + SIM_CONSTANTS.CREDITS_PER_GEN - totalUpkeep
    );
    if (this.credits < 0) {
      this.credits = 0;
      for (const qn of quarantinedNodes) {
        qn.quarantined = false;
        this.emit('quarantine', qn.id, false);
      }
      if (quarantinedNodes.length > 0) {
        this.pushAlert('Bio-Credits depleted — Quarantine Zones disengaged!', 'warn');
      }
    }

    // 2. Local inheritance & population dynamics per node
    for (const node of this.nodes) {
      const cap = node.carryingCapacity;
      const total = Math.max(0.01, node.wild + node.crisprDrive + node.daisyDrive + node.resistant);

      const crisprFrac = node.crisprDrive / total;
      const daisyFrac = node.daisyDrive / total;

      // 2a. CRISPR 99% super-Mendelian homing conversion of wild-type
      if (node.crisprDrive > 0.5 && node.wild > 0.1) {
        const homingConvert = Math.min(
          node.wild,
          node.wild * crisprFrac * DRIVE_CONFIG.crispr.homingRate * 1.55 + node.crisprDrive * 0.14
        );
        node.wild -= homingConvert;
        node.crisprDrive += homingConvert * 0.88;
      }

      // 2b. Daisy-Chain self-limiting inheritance conversion
      if (node.daisyDrive > 0.5) {
        if (node.daisyLinks > 0 && node.wild > 0.1) {
          const linkFactor = 0.54 + (node.daisyLinks / SIM_CONSTANTS.DAISY_MAX_LINKS) * 0.34;
          const daisyConvert = Math.min(
            node.wild,
            node.wild * daisyFrac * linkFactor * 1.48 + node.daisyDrive * 0.12
          );
          node.wild -= daisyConvert;
          node.daisyDrive += daisyConvert * 0.96;
        }
        if (node.daisyLinks > 0) {
          node.daisyLinks = Math.max(0, node.daisyLinks - 1);
        } else if (node.wild > 0.4) {
          // Once daisy links fade to Mendelian 50/50, slight fitness drag lets wild-type gradually return if present
          const revert = Math.min(node.daisyDrive, node.daisyDrive * 0.08);
          node.daisyDrive -= revert;
          node.wild += revert * 0.85;
        }
      }

      // 2c. Quarantine localized containment (suppresses resistant strains & damps runaway CRISPR)
      if (node.quarantined) {
        node.resistant *= 0.72;
        node.crisprDrive *= 0.82;
        node.wild *= 0.94;
      }

      // 2d. Logistic growth & CRISPR biomass suppression load
      const currentTotal = node.wild + node.crisprDrive + node.daisyDrive + node.resistant;
      const effectiveCap =
        cap *
        (1 -
          crisprFrac * DRIVE_CONFIG.crispr.biomassSuppression * 1.65 -
          daisyFrac * DRIVE_CONFIG.daisy.biomassSuppression);
      const safeCap = Math.max(cap * 0.22, effectiveCap);

      // Wild-type & resistant grow rapidly toward carrying capacity if below cap
      const growthRoom = Math.max(-0.35, (safeCap - currentTotal) / cap);
      node.wild = Math.max(0, node.wild * (1 + growthRoom * 0.55));
      node.resistant = Math.max(0, node.resistant * (1 + Math.max(-0.2, (cap - currentTotal) / cap) * 0.62));
      node.crisprDrive = Math.max(
        0,
        node.crisprDrive * (1 + growthRoom * 0.42 - crisprFrac * 0.14)
      );
      node.daisyDrive = Math.max(0, node.daisyDrive * (1 + growthRoom * 0.48));

      // Trim near-zero ghosts
      if (node.wild < 0.25) node.wild = 0;
      if (node.crisprDrive < 0.25) node.crisprDrive = 0;
      if (node.daisyDrive < 0.25) {
        node.daisyDrive = 0;
        node.daisyLinks = 0;
      }
      if (node.resistant < 0.25) node.resistant = 0;

      // 2e. Selection pressure & spontaneous Resistant Strain emergence
      if (crisprFrac > 0.32 && !node.quarantined) {
        node.selectionPressure += crisprFrac * 0.28;
        const mutationChance = Math.min(0.32, Math.max(0, (node.selectionPressure - 0.55) * 0.22));
        if (node.resistant < 4 && this.nextRandom() < mutationChance) {
          node.resistant += cap * 0.14;
          node.selectionPressure = 0.1;
          this.pushAlert(`Resistant strain detected in ${node.name}! Activate Quarantine.`, 'warn');
        }
      } else {
        node.selectionPressure = Math.max(0, node.selectionPressure - 0.08);
      }

      // 2f. Predator bird & bat food-web response
      const postTotal = node.wild + node.crisprDrive + node.daisyDrive + node.resistant;
      const biomassRatio = postTotal / cap;
      const healthyFloor = 0.52;
      if (biomassRatio < healthyFloor) {
        const deficit = healthyFloor - biomassRatio;
        const loss = deficit * 26 * node.predatorSensitivity;
        node.predators = Math.max(0, node.predators - loss);
      } else {
        const recovery = Math.min(3.5, (biomassRatio - healthyFloor + 0.12) * 8);
        node.predators = Math.min(96, node.predators + recovery);
      }
    }

    // 3. Corridor dispersal & Inheritance-Wave spawning
    const deltaMap = new Map<
      string,
      { wild: number; crispr: number; daisy: number; resistant: number; daisyLinks: number }
    >();
    for (const n of this.nodes) {
      deltaMap.set(n.id, { wild: 0, crispr: 0, daisy: 0, resistant: 0, daisyLinks: 0 });
    }

    let emittedWaveThisGen = false;
    for (const c of this.corridors) {
      const a = this.getNode(c.from);
      const b = this.getNode(c.to);
      if (!a || !b) continue;

      const blocked = a.quarantined || b.quarantined;
      const rate = blocked ? c.flux * 0.1 : c.flux;

      const pairs: [HabitatNode, HabitatNode][] = [
        [a, b],
        [b, a],
      ];

      for (const [src, dst] of pairs) {
        const dSrc = deltaMap.get(src.id)!;
        const dDst = deltaMap.get(dst.id)!;

        const mWild = src.wild * rate;
        const mCrispr = src.crisprDrive * rate * 1.15;
        const mDaisy = src.daisyDrive * rate * 1.05;
        const mRes = src.resistant * rate * 1.1;

        dSrc.wild -= mWild;
        dDst.wild += mWild;
        dSrc.crispr -= mCrispr;
        dDst.crispr += mCrispr;
        dSrc.daisy -= mDaisy;
        dDst.daisy += mDaisy;
        dSrc.resistant -= mRes;
        dDst.resistant += mRes;

        if (mDaisy > 1.8 && src.daisyLinks > 1) {
          dDst.daisyLinks = Math.max(dDst.daisyLinks, src.daisyLinks - 1);
        }

        // Spawn glowing corridor inheritance wave if significant drive or resistance moves
        if (!blocked && this.waves.length < 18) {
          if (mRes > 1.9 && src.resistant > dst.resistant * 0.85) {
            this.spawnWave(src.id, dst.id, 'resistant', 'RES!');
            emittedWaveThisGen = true;
          } else if (mCrispr > 2.4 && src.crisprDrive > dst.crisprDrive * 0.9) {
            this.spawnWave(src.id, dst.id, 'crispr', '99%');
            emittedWaveThisGen = true;
          } else if (mDaisy > 2.4 && src.daisyLinks > 0 && src.daisyDrive > dst.daisyDrive * 0.9) {
            const pct = Math.round(54 + (src.daisyLinks / SIM_CONSTANTS.DAISY_MAX_LINKS) * 34);
            this.spawnWave(src.id, dst.id, 'daisy', `${pct}%·${src.daisyLinks}G`);
            emittedWaveThisGen = true;
          }
        }
      }
    }

    for (const n of this.nodes) {
      const d = deltaMap.get(n.id)!;
      n.wild = Math.max(0, n.wild + d.wild);
      n.crisprDrive = Math.max(0, n.crisprDrive + d.crispr);
      n.daisyDrive = Math.max(0, n.daisyDrive + d.daisy);
      n.resistant = Math.max(0, n.resistant + d.resistant);
      if (d.daisyLinks > n.daisyLinks) {
        n.daisyLinks = d.daisyLinks;
      }
    }

    if (emittedWaveThisGen && this.waves.length > 0) {
      this.emit('wave', this.waves[this.waves.length - 1]);
    }

    // 4. Evaluate Win / Loss & Stability Hold
    const metrics = this.getMetrics();
    if (
      metrics.malariaPrevalence < SIM_CONSTANTS.WIN_MALARIA_MAX_PCT &&
      metrics.predatorStability >= SIM_CONSTANTS.WIN_PREDATOR_MIN_PCT
    ) {
      this.stabilityHoldGens += 1;
      if (this.stabilityHoldGens === 1) {
        this.pushAlert('Target threshold reached! Hold ecological stability for 6 generations.', 'good');
      }
    } else {
      this.stabilityHoldGens = 0;
    }

    if (this.stabilityHoldGens >= SIM_CONSTANTS.WIN_HOLD_GENS) {
      this.outcome = 'victory';
      this.outcomeReason =
        'Regional malaria suppressed below 5% while preserving bird and bat food webs across 6 sustained generations.';
      this.emit('outcome', this.outcome, this.getMetrics());
    } else if (metrics.predatorStability < SIM_CONSTANTS.LOSS_PREDATOR_COLLAPSE_PCT) {
      this.outcome = 'collapse';
      this.outcomeReason =
        'Ecological collapse: Aggressive mosquito suppression starved regional bird and bat predator populations.';
      this.emit('outcome', this.outcome, this.getMetrics());
    } else if (metrics.resistantShare >= SIM_CONSTANTS.LOSS_RESISTANT_SHARE_PCT) {
      this.outcome = 'resistance';
      this.outcomeReason =
        'Runaway resistance: Drive-immune malaria mosquitoes overtook the regional ecosystem.';
      this.emit('outcome', this.outcome, this.getMetrics());
    }

    this.emit('generation', this.generation);
    this.emit('state', this.getMetrics());
  }

  private spawnWave(
    fromId: string,
    toId: string,
    kind: InheritanceWave['kind'],
    label: string
  ): void {
    const wave: InheritanceWave = {
      id: this.waveIdCounter++,
      fromId,
      toId,
      kind,
      label,
      progress: 0,
      speed: 0.62,
    };
    this.waves.push(wave);
  }

  private pushAlert(text: string, tone: SimAlert['tone']): void {
    this.emit('alert', { id: this.alertIdCounter++, text, tone });
  }

  private computeRawMalariaPrevalence(): number {
    let totalCap = 0;
    let totalMalaria = 0;
    for (const n of this.nodes) {
      totalCap += n.carryingCapacity;
      totalMalaria += n.wild + n.resistant;
    }
    return totalCap > 0 ? Math.min(100, (totalMalaria / totalCap) * 100) : 0;
  }

  public getMetrics(): SimMetrics {
    let totalCap = 0;
    let totalMosquitoes = 0;
    let totalMalaria = 0;
    let totalDrive = 0;
    let totalResistant = 0;
    let totalPredators = 0;

    for (const n of this.nodes) {
      totalCap += n.carryingCapacity;
      totalMalaria += n.wild + n.resistant;
      totalDrive += n.crisprDrive + n.daisyDrive;
      totalResistant += n.resistant;
      totalMosquitoes += n.wild + n.crisprDrive + n.daisyDrive + n.resistant;
      totalPredators += n.predators;
    }

    const malariaPrevalence = totalCap > 0 ? Math.min(100, (totalMalaria / totalCap) * 100) : 0;
    const predatorStability = this.nodes.length > 0 ? totalPredators / this.nodes.length : 0;
    const resistantShare = totalMosquitoes > 0 ? (totalResistant / totalMosquitoes) * 100 : 0;
    const driveCoverage = totalMosquitoes > 0 ? (totalDrive / totalMosquitoes) * 100 : 0;

    return {
      generation: this.generation,
      malariaPrevalence,
      initialMalariaPrevalence: this.initialMalariaPrevalence,
      predatorStability,
      resistantShare,
      driveCoverage,
      credits: Math.floor(this.credits),
      stabilityHoldGens: this.stabilityHoldGens,
      targetHoldGens: SIM_CONSTANTS.WIN_HOLD_GENS,
      outcome: this.outcome,
      outcomeReason: this.outcomeReason,
    };
  }
}
